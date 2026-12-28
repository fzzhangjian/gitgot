"""Inspect the exported stream, independent layers, and final still."""

import json
import subprocess
from PIL import Image, ImageChops
from render import CUTS, LAYERS, ROOT, frame

video = ROOT / "pulsefit_50s.mp4"
probe = json.loads(
    subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "stream=codec_type,codec_name,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_frames,duration",
            "-of",
            "json",
            str(video),
        ]
    )
)
print(json.dumps(probe, indent=2))
(stream,) = probe["streams"]
assert stream["codec_type"] == "video" and stream["codec_name"] == "h264"
assert (stream["width"], stream["height"], stream["pix_fmt"]) == (1080, 1920, "yuv420p")
assert stream["avg_frame_rate"] == stream["r_frame_rate"] == "30/1"
assert stream["nb_frames"] == "1500" and float(stream["duration"]) == 50

atoms = {}
with video.open("rb") as src:
    while header := src.read(8):
        size = int.from_bytes(header[:4], "big")
        assert size >= 8
        atoms[header[4:].decode()] = src.tell() - 8
        src.seek(size - 8, 1)
print(atoms)
assert atoms["moov"] < atoms["mdat"]

layers = sorted(LAYERS.glob("*.png"))
assert layers
for path in layers:
    with Image.open(path) as layer:
        assert layer.mode == "RGBA" and layer.getchannel("A").getextrema() == (
            0,
            255,
        ), path
print("RGBA", len(layers))
for start, _, first, last, caption in CUTS:
    assert len(caption) <= 16 and "\n" not in caption
    print(start, first + last, len(caption), caption)
still = Image.open(ROOT / "keyframes/KF4.png").convert("RGB")
for index in range(1410, 1500):
    assert ImageChops.difference(still, frame(index).convert("RGB")).getbbox() is None

# Decoded H.264 can have small quantization differences on static content.
cmd = [
    "ffmpeg",
    "-v",
    "error",
    "-ss",
    "47",
    "-i",
    str(video),
    "-pix_fmt",
    "gray",
    "-f",
    "rawvideo",
    "-",
]
with subprocess.Popen(cmd, stdout=subprocess.PIPE) as decoder:
    count = 0
    peak = 0
    while data := decoder.stdout.read(1080 * 1920):
        current = Image.frombytes("L", (1080, 1920), data)
        if count == 0:
            reference = current
        diff = ImageChops.difference(current, reference)
        peak = max(
            peak, sum(n * i for i, n in enumerate(diff.histogram())) / (1080 * 1920)
        )
        count += 1
    assert decoder.wait() == 0
print("Final frames", count, "peak mean luma difference", peak)
assert count == 90 and peak < 1
