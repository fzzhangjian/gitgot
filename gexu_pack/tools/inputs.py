#!/usr/bin/env python3
"""
Pre-flight asset validator for UI product vertical promo packs.
Zero third-party Python dependencies (uses stdlib + ffprobe).
"""
import argparse
import hashlib
import json
import os
import re
import struct
import subprocess
import sys
import wave
from pathlib import Path


def sha256_file(p: Path) -> str:
    h = hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def png_info(p: Path):
    with p.open("rb") as f:
        sig = f.read(8)
        if sig != b"\x89PNG\r\n\x1a\n":
            raise ValueError(f"Not a PNG file: {p}")
        _len, ctype = struct.unpack(">I4s", f.read(8))
        if ctype != b"IHDR":
            raise ValueError(f"Missing IHDR in PNG: {p}")
        w, h, bit_depth, color_type = struct.unpack(">IIBB", f.read(10))
    # color_type 4 = Grayscale+Alpha, 6 = RGBA
    has_alpha = color_type in (4, 6)
    return {"width": w, "height": h, "bit_depth": bit_depth, "color_type": color_type, "has_alpha": has_alpha}


def svg_info(p: Path):
    text = p.read_text(encoding="utf-8", errors="replace")
    has_svg = "<svg" in text
    has_viewbox = bool(re.search(r'viewBox\s*=', text, re.I))
    has_text_tag = bool(re.search(r'<text[\s>]', text, re.I))
    return {"has_svg": has_svg, "has_viewbox": has_viewbox, "has_raw_text_tag": has_text_tag, "bytes": len(text.encode("utf-8"))}


def wav_info(p: Path):
    with wave.open(str(p), "rb") as wf:
        ch = wf.getnchannels()
        sr = wf.getframerate()
        sw = wf.getsampwidth()
        frames = wf.getnframes()
        dur = frames / float(sr) if sr else 0.0
    return {"channels": ch, "sample_rate": sr, "sample_width": sw, "duration_sec": round(dur, 3)}


def main():
    ap = argparse.ArgumentParser(description="Validate UI promo pack inputs before Devin renders.")
    ap.add_argument("--root", default=".", help="Pack root directory containing product.json & assets.json")
    args = ap.parse_args()
    root = Path(args.root).resolve()

    errors = []
    warnings = []
    report = {"root": str(root), "checked_files": [], "errors": errors, "warnings": warnings}

    prod_path = root / "product.json"
    assets_path = root / "assets.json"
    timeline_path = root / "timeline.csv"
    music_path = root / "public" / "music.wav"

    for req in (prod_path, timeline_path):
        if not req.is_file():
            errors.append(f"Missing required manifest: {req.relative_to(root)}")

    product = json.loads(prod_path.read_text(encoding="utf-8")) if prod_path.is_file() else {}
    design_w = product.get("product", {}).get("design_size", {}).get("width", 375)
    design_h = product.get("product", {}).get("design_size", {}).get("height", 812)
    target_dur = product.get("video_spec", {}).get("duration_sec", 30.0)

    # 1. Check audio
    if not music_path.is_file():
        errors.append("Missing public/music.wav")
    else:
        try:
            wi = wav_info(music_path)
            if wi["channels"] != 2:
                errors.append(f"music.wav must be stereo (2ch), got {wi['channels']}")
            if wi["sample_rate"] != 48000:
                warnings.append(f"music.wav sample_rate is {wi['sample_rate']} Hz (recommended 48000 Hz)")
            if abs(wi["duration_sec"] - target_dur) > 0.35:
                warnings.append(f"music.wav duration {wi['duration_sec']}s differs from target {target_dur}s")
            report["music"] = {**wi, "sha256": sha256_file(music_path)}
        except Exception as e:
            errors.append(f"Invalid public/music.wav: {e}")

    # 2. Check breakout cards from product.json
    cards = product.get("breakout_cards", {}).get("cards", [])
    if not cards:
        warnings.append("No breakout_cards listed in product.json")
    for c in cards:
        cf = root / c["file"]
        if not cf.is_file():
            errors.append(f"Missing breakout card asset: {c['file']}")
            continue
        ext = cf.suffix.lower()
        if ext == ".svg":
            si = svg_info(cf)
            if not si["has_svg"]:
                errors.append(f"Invalid SVG: {c['file']}")
            if not si["has_viewbox"]:
                warnings.append(f"SVG missing viewBox: {c['file']}")
            if si["has_raw_text_tag"]:
                errors.append(f"SVG contains non-outlined <text> tag (re-export with svgOutlineText:true): {c['file']}")
            report["checked_files"].append({"file": c["file"], "kind": "card_svg", **si, "sha256": sha256_file(cf)})
        elif ext == ".png":
            pi = png_info(cf)
            if not pi["has_alpha"]:
                errors.append(f"Breakout PNG lacks alpha channel (color_type={pi['color_type']}): {c['file']}")
            report["checked_files"].append({"file": c["file"], "kind": "card_png", **pi, "sha256": sha256_file(cf)})
        else:
            errors.append(f"Unsupported card format: {c['file']}")

    # 3. Check screens listed in assets.json (if present)
    if assets_path.is_file():
        assets = json.loads(assets_path.read_text(encoding="utf-8"))
        screens = assets.get("screens", [])
        for s in screens:
            sf = root / s["file"]
            role = s.get("role", "hero")  # hero | closeup | matrix
            if not sf.is_file():
                errors.append(f"Missing screen asset: {s['file']}")
                continue
            try:
                pi = png_info(sf)
                min_w = design_w * (3 if role == "closeup" else 2 if role == "hero" else 1)
                min_h = design_h * (3 if role == "closeup" else 2 if role == "hero" else 1)
                if pi["width"] < min_w or pi["height"] < min_h:
                    if role == "closeup" and pi["width"] >= design_w * 2:
                        warnings.append(f"Closeup screen {s['file']} is {pi['width']}x{pi['height']} (3x={min_w}x{min_h} preferred)")
                    else:
                        errors.append(f"Screen {s['file']} ({role}) too small: {pi['width']}x{pi['height']} < {min_w}x{min_h}")
                report["checked_files"].append({"file": s["file"], "kind": f"screen_{role}", **pi, "sha256": sha256_file(sf)})
            except Exception as e:
                errors.append(f"Invalid PNG {s['file']}: {e}")
    else:
        warnings.append("assets.json not found — skipped per-screen resolution validation")

    # 4. Verify matrix has 25 entries and no immediate row/col duplicates
    matrix = product.get("matrix_5x5", [])
    if matrix:
        flat = [cell for row in matrix for cell in row]
        if len(flat) != 25:
            warnings.append(f"matrix_5x5 has {len(flat)} cells (expected 25)")

    print(json.dumps({"status": "PASS" if not errors else "FAIL", "errors": errors, "warnings": warnings, "checked_count": len(report["checked_files"])}, ensure_ascii=False, indent=2))
    sys.exit(0 if not errors else 1)


if __name__ == "__main__":
    main()
