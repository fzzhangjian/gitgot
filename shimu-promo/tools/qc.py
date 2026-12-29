#!/usr/bin/env python3
"""
Automated post-render QC tool for dual-aspect (9:16 1080x1920 & 1:1 1080x1080)
30s (900f) UI product promo videos.
Checks video/audio technical specs, MP4 faststart atom order, EBU R128 loudness,
end-hold readability, cover dimensions, and outputs visual inspection sheets:
  - out/qc/<preset>/overview.jpg   (12 milestone frames, 4x3 grid)
  - out/qc/<preset>/cards.jpg      (9 card-breakout sequence frames, 3x3 grid)
  - out/qc/<preset>/frame510.png   (full-res breakout inspection frame)
  - out/qc/<preset>/report.json    (structured pass/fail report)
"""
import argparse
import json
import os
import re
import struct
import subprocess
import sys
from fractions import Fraction
from pathlib import Path


def run(cmd):
    return subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)


def check_faststart(mp4_path: Path):
    atoms = []
    with mp4_path.open("rb") as f:
        f.seek(0, 2)
        end = f.tell()
        f.seek(0)
        while f.tell() < end:
            off = f.tell()
            hdr = f.read(8)
            if len(hdr) < 8:
                break
            sz, typ = struct.unpack(">I4s", hdr)
            if sz == 1:
                sz = struct.unpack(">Q", f.read(8))[0]
            elif sz == 0:
                sz = end - off
            atoms.append({"type": typ.decode("latin1", errors="replace"), "offset": off, "size": sz})
            if sz <= 0:
                break
            f.seek(off + sz)
    names = [a["type"] for a in atoms]
    ok = "moov" in names and "mdat" in names and names.index("moov") < names.index("mdat")
    return ok, atoms


def probe_json(path: Path):
    r = run(["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", str(path)])
    if r.returncode != 0:
        raise RuntimeError(f"ffprobe failed: {r.stderr}")
    return json.loads(r.stdout)


def measure_loudness(mp4_path: Path):
    r = run(["ffmpeg", "-hide_banner", "-i", str(mp4_path), "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"])
    txt = r.stderr
    m_i = re.findall(r"I:\s*(-?\d+(?:\.\d+)?)\s*LUFS", txt)
    m_lra = re.findall(r"LRA:\s*(-?\d+(?:\.\d+)?)\s*LU", txt)
    m_tp = re.findall(r"Peak:\s*(-?\d+(?:\.\d+)?)\s*dBFS", txt)
    return {
        "integrated_lufs": float(m_i[-1]) if m_i else None,
        "lra_lu": float(m_lra[-1]) if m_lra else None,
        "true_peak_dbfs": float(m_tp[-1]) if m_tp else None,
    }


def extract_frame(mp4_path: Path, frame_idx: int, out_path: Path):
    out_path.unlink(missing_ok=True)
    r = run(["ffmpeg", "-y", "-v", "error", "-i", str(mp4_path), "-vf", f"select='eq(n,{frame_idx})'", "-vsync", "vfr", str(out_path)])
    if r.returncode != 0 or not out_path.is_file():
        raise RuntimeError(f"Failed to extract frame {frame_idx}: {r.stderr}")


def calc_ssim(img_a: Path, img_b: Path):
    r = run(["ffmpeg", "-v", "info", "-i", str(img_a), "-i", str(img_b), "-lavfi", "ssim", "-f", "null", "-"])
    m = re.search(r"All:([0-9.]+)", r.stderr)
    return float(m.group(1)) if m else None


def main():
    ap = argparse.ArgumentParser(description="QC validator for 9:16 and 1:1 UI product promo videos.")
    ap.add_argument("video", help="Path to rendered MP4")
    ap.add_argument("--preset", choices=["9x16", "1x1"], default=None, help="Aspect preset (sets default expected width/height & tile ratio)")
    ap.add_argument("--cover", default=None, help="Optional path to cover JPG")
    ap.add_argument("--out-dir", default="out/qc", help="Output directory for QC artifacts")
    ap.add_argument("--expected-frames", type=int, default=900)
    ap.add_argument("--expected-width", type=int, default=None)
    ap.add_argument("--expected-height", type=int, default=None)
    ap.add_argument("--expected-fps", default="30/1")
    ap.add_argument("--max-bytes", type=int, default=100_000_000)
    ap.add_argument("--breakout-frame", type=int, default=510)
    ap.add_argument("--end-hold-start", type=int, default=835)
    ap.add_argument("--end-hold-end", type=int, default=895)
    args = ap.parse_args()

    if args.preset == "1x1":
        exp_w = args.expected_width or 1080
        exp_h = args.expected_height or 1080
    else:
        exp_w = args.expected_width or 1080
        exp_h = args.expected_height or 1920
    args.expected_width = exp_w
    args.expected_height = exp_h
    tile_w = 360
    tile_h = round(tile_w * exp_h / exp_w)

    mp4 = Path(args.video).resolve()
    out_dir = Path(args.out_dir).resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    errors = []
    warnings = []

    if not mp4.is_file():
        print(f"ERROR: Video not found: {mp4}", file=sys.stderr)
        sys.exit(1)

    info = probe_json(mp4)
    fmt = info.get("format", {})
    streams = info.get("streams", [])
    v_streams = [s for s in streams if s.get("codec_type") == "video"]
    a_streams = [s for s in streams if s.get("codec_type") == "audio"]

    size_bytes = int(fmt.get("size", mp4.stat().st_size))
    if size_bytes >= args.max_bytes:
        errors.append(f"File too large: {size_bytes} >= {args.max_bytes}")

    faststart_ok, atoms = check_faststart(mp4)
    if not faststart_ok:
        errors.append("MP4 faststart failed (moov atom must precede mdat)")

    v_summary = {}
    if not v_streams:
        errors.append("No video stream found")
    else:
        vs = v_streams[0]
        v_summary = {
            "codec": vs.get("codec_name"),
            "profile": vs.get("profile"),
            "width": vs.get("width"),
            "height": vs.get("height"),
            "pix_fmt": vs.get("pix_fmt"),
            "r_frame_rate": vs.get("r_frame_rate"),
            "avg_frame_rate": vs.get("avg_frame_rate"),
            "nb_frames": int(vs.get("nb_frames", 0)),
            "duration": float(vs.get("duration", 0)),
            "color_space": vs.get("color_space"),
            "color_range": vs.get("color_range"),
            "bit_rate": int(vs.get("bit_rate", 0)),
        }
        if v_summary["width"] != args.expected_width or v_summary["height"] != args.expected_height:
            errors.append(f"Resolution mismatch: {v_summary['width']}x{v_summary['height']}")
        if v_summary["codec"] != "h264":
            errors.append(f"Video codec must be h264, got {v_summary['codec']}")
        if v_summary["pix_fmt"] != "yuv420p":
            errors.append(f"pix_fmt must be yuv420p, got {v_summary['pix_fmt']}")
        if v_summary["r_frame_rate"] != args.expected_fps or v_summary["avg_frame_rate"] != args.expected_fps:
            errors.append(f"Frame rate must be constant {args.expected_fps}, got r={v_summary['r_frame_rate']} avg={v_summary['avg_frame_rate']}")
        if v_summary["nb_frames"] != args.expected_frames:
            errors.append(f"Frame count mismatch: {v_summary['nb_frames']} != {args.expected_frames}")
        if v_summary["color_space"] != "bt709":
            warnings.append(f"color_space is {v_summary['color_space']} (recommended bt709)")
        if v_summary["color_range"] != "tv":
            warnings.append(f"color_range is {v_summary['color_range']} (recommended tv)")

    a_summary = {}
    loudness = {}
    if not a_streams:
        warnings.append("No audio stream found (silent video)")
    else:
        aus = a_streams[0]
        a_summary = {
            "codec": aus.get("codec_name"),
            "sample_rate": int(aus.get("sample_rate", 0)),
            "channels": int(aus.get("channels", 0)),
            "bit_rate": int(aus.get("bit_rate", 0)),
            "duration": float(aus.get("duration", 0)),
        }
        if a_summary["codec"] != "aac":
            errors.append(f"Audio codec must be aac, got {a_summary['codec']}")
        if a_summary["sample_rate"] != 48000:
            errors.append(f"Audio sample_rate must be 48000, got {a_summary['sample_rate']}")
        if a_summary["channels"] != 2:
            errors.append(f"Audio must be stereo (2ch), got {a_summary['channels']}")
        expected_duration = float(args.expected_frames / Fraction(args.expected_fps))
        if abs(a_summary["duration"] - expected_duration) > 0.001:
            errors.append(f"Audio duration mismatch: {a_summary['duration']:.3f}s != {expected_duration:.3f}s")
        loudness = measure_loudness(mp4)
        tp = loudness.get("true_peak_dbfs")
        if tp is not None and tp > -0.5:
            errors.append(f"Audio true peak too hot (risk clipping): {tp} dBFS")

    # Cover check
    cover_summary = None
    if args.cover:
        cp = Path(args.cover).resolve()
        if not cp.is_file():
            errors.append(f"Cover file not found: {cp}")
        else:
            cinfo = probe_json(cp)
            cs = cinfo["streams"][0]
            cover_summary = {"path": str(cp), "width": cs.get("width"), "height": cs.get("height"), "codec": cs.get("codec_name"), "bytes": cp.stat().st_size}
            if cover_summary["width"] != args.expected_width or cover_summary["height"] != args.expected_height:
                errors.append(f"Cover resolution mismatch: {cover_summary['width']}x{cover_summary['height']}")
            if cover_summary["codec"] != "mjpeg" or cp.suffix.lower() not in {".jpg", ".jpeg"}:
                errors.append(f"Cover must be JPEG, got {cover_summary['codec']} ({cp.suffix})")

    end_ssim = end_yavg = None
    artifacts = {}
    if v_summary:
        try:
            # Visual inspection artifacts
            overview_frames = [0, 75, 141, 177, 213, 278, 310, 398, 510, 581, 745, 877]
            sel_overview = "+".join(f"eq(n,{f})" for f in overview_frames)
            r1 = run(["ffmpeg", "-y", "-v", "error", "-i", str(mp4), "-vf", f"select='{sel_overview}',scale={tile_w}:{tile_h},tile=4x3", "-vsync", "vfr", "-q:v", "2", str(out_dir / "overview.jpg")])
            if r1.returncode != 0:
                errors.append(f"Failed generating overview.jpg: {r1.stderr}")

            card_frames = [438, 448, 456, 463, 480, 510, 525, 531, 537]
            sel_cards = "+".join(f"eq(n,{f})" for f in card_frames)
            r2 = run(["ffmpeg", "-y", "-v", "error", "-i", str(mp4), "-vf", f"select='{sel_cards}',scale={tile_w}:{tile_h},tile=3x3", "-vsync", "vfr", "-q:v", "2", str(out_dir / "cards.jpg")])
            if r2.returncode != 0:
                errors.append(f"Failed generating cards.jpg: {r2.stderr}")

            extract_frame(mp4, args.breakout_frame, out_dir / f"frame{args.breakout_frame}.png")

            # End-hold readability check (gentle ambient background drift is OK; catch major jump or black fadeout)
            f_a = out_dir / "_end_a.png"
            f_b = out_dir / "_end_b.png"
            extract_frame(mp4, args.end_hold_start, f_a)
            extract_frame(mp4, args.end_hold_end, f_b)
            end_ssim = calc_ssim(f_a, f_b)
            # Test the actual last frame separately from the end-hold comparison.
            last_frame = out_dir / "_last.png"
            extract_frame(mp4, v_summary["nb_frames"] - 1, last_frame)
            r_luma = run(["ffmpeg", "-v", "info", "-i", str(last_frame), "-vf", "signalstats,metadata=print:file=-", "-f", "null", "-"])
            m_luma = re.search(r"lavfi\.signalstats\.YAVG=([0-9.]+)", r_luma.stdout + "\n" + r_luma.stderr)
            end_yavg = float(m_luma.group(1)) if m_luma else None
            f_a.unlink(missing_ok=True)
            f_b.unlink(missing_ok=True)
            last_frame.unlink(missing_ok=True)
            if end_ssim is not None and end_ssim < 0.55:
                warnings.append(f"End hold frames {args.end_hold_start} vs {args.end_hold_end} moved heavily (SSIM={end_ssim:.4f})")
            if end_yavg is not None and end_yavg < 18.0:
                errors.append(f"End frame appears faded to black (YAVG={end_yavg:.1f} < 18)")
            artifacts = {
                "overview": str(out_dir / "overview.jpg"),
                "cards": str(out_dir / "cards.jpg"),
                "breakout_fullres": str(out_dir / f"frame{args.breakout_frame}.png"),
            }
        except RuntimeError as exc:
            errors.append(str(exc))

    report = {
        "status": "PASS" if not errors else "FAIL",
        "preset": args.preset or f"{exp_w}x{exp_h}",
        "video_path": str(mp4),
        "size_bytes": size_bytes,
        "faststart": faststart_ok,
        "video": v_summary,
        "audio": a_summary,
        "loudness": loudness,
        "cover": cover_summary,
        "end_hold_ssim": end_ssim,
        "end_frame_yavg": end_yavg,
        "artifacts": artifacts,
        "errors": errors,
        "warnings": warnings,
    }
    report_path = out_dir / "report.json"
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    sys.exit(0 if not errors else 1)


if __name__ == "__main__":
    main()
