"""Deterministic PulseFit edit. Coordinates inside the phone use 375 x 812 units."""

from functools import lru_cache
from pathlib import Path
import io
import math
import subprocess
from tempfile import TemporaryDirectory

import cairosvg
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
LAYERS = ROOT / "layers"
FPS = 30
SIZE = (1080, 1920)
LIGHT, DARK = "#F5F6F2", "#0D1511"
INK, WHITE = "#18231F", "#F2F6F1"
CORAL, PEACH, MINT = "#FF6847", "#FF7655", "#57D5AD"
CARD = "#17211C"

# Start time, screenshot, two-tone heading, benefit.
CUTS = [
    (4, "03_goal_light", "智能定制", "计划", "按目标和时间，排好每周训练"),
    (11, "05_plan_dark", "一周", "课表", "每天练什么，一眼就知道"),
    (16, "04_home_light", "一键", "开练", "点一下，在家跟着练"),
    (20, "07_workout_dark", "沉浸式", "跟练", "跟着示范练，组间自动计时"),
    (25, "07_workout_dark", "组间", "休息", "休息倒计时，轻松接上下一组"),
    (29, "09_stats_light", "训练", "数据", "每周练几次，随时查看"),
    (33, "09_stats_light", "体重", "趋势", "用曲线看清体重变化"),
    (37, "09_stats_dark", "饮食与", "运动", "训练和饮食，一起记录"),
    (41, "09_stats_dark", "双主题", "切换", "明亮或深色，随心切换"),
    (44, "30_poster_light", "战绩", "分享", "把今天的努力，存成一张海报"),
]


@lru_cache(None)
def load(path):
    return Image.open(path).convert("RGBA")


@lru_cache(None)
def font(size):
    return ImageFont.truetype(str(ASSETS / "NotoSansCJKsc-Bold.otf"), size)


def label(image, center, size, runs):
    draw = ImageDraw.Draw(image)
    face = font(size)
    width = sum(face.getlength(text) for text, color in runs)
    x = center[0] - width / 2
    for text, color in runs:
        draw.text((x, center[1]), text, font=face, anchor="lm", fill=color)
        x += face.getlength(text)


def paste_center(image, part, x, y):
    image.alpha_composite(part, (x - part.width // 2, y - part.height // 2))


def clamp(x):
    return max(0, min(1, x))


def ease(x):
    return 1 - (1 - clamp(x)) ** 3


@lru_cache(None)
def device(name, wide=False):
    width = 910 if wide else 570
    height = round(width * 812 / 375)
    border = 26 if wide else 20
    if wide:
        shell = load(LAYERS / "1-phone.png").copy()
    else:
        theme = 3 if name.endswith("dark") else 2
        shell = load(LAYERS / f"{theme}-phone.png").copy()
    screen = load(ASSETS / (name + ".png")).resize(
        (width, height), Image.Resampling.LANCZOS
    )
    mask = Image.new("L", (width * 3, height * 3))
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, width * 3 - 1, height * 3 - 1), round(width * 0.133) * 3, 255
    )
    shell.paste(screen, (border + 10, border), mask.resize(screen.size, 1))
    return shell


@lru_cache(None)
def layout(start):
    _, name, first, last, caption = next(cut for cut in CUTS if cut[0] == start)
    dark = name.endswith("dark")
    theme = 3 if dark else 2
    ink, accent = (WHITE, PEACH) if dark else (INK, CORAL)
    base = Image.new("RGBA", SIZE, DARK if dark else LIGHT)
    base.alpha_composite(load(LAYERS / f"{theme}-track.png"))
    phone = device(name)
    shadow = Image.new("L", SIZE)
    shadow.paste(phone.getchannel("A"), (225, 342))
    base.paste(
        DARK,
        (0, 0, *SIZE),
        shadow.filter(ImageFilter.GaussianBlur(36)).point(
            lambda v: v * (0.85 if dark else 0.24)
        ),
    )
    if start in (4, 20):
        for key, y in [("title", 178), ("caption", 1702)]:
            paste_center(base, load(LAYERS / f"{theme}-{key}.png"), 540, y)
    else:
        label(base, (540, 168), 105, [(first, ink), (last, accent)])
        label(base, (540, 1697), 54, [(caption, ink)])
    if start >= 29:
        label(base, (540, 1790), 30, [("界面示例演示", ink)])
    base.alpha_composite(phone, (225, 312))
    return base


def point(x, y):
    return 255 + round(x * 1.52), 332 + round(y * 1.52)


def rect(x, y, right, bottom):
    return (*point(x, y), *point(right, bottom))


def press(image, t, start, box, radius=20):
    phase = (t - start) / 0.7
    if not 0 <= phase < 1:
        return
    x, y, right, bottom = rect(*box)
    strength = math.sin(math.pi * phase)
    overlay = Image.new("RGBA", image.size)
    draw = ImageDraw.Draw(overlay)
    inset = round(4 * strength)
    if inset and box[1] in (266, 730, 484):
        button = image.crop((x, y, right, bottom))
        mask = Image.new("L", button.size)
        ImageDraw.Draw(mask).rounded_rectangle(
            (0, 0, button.width - 1, button.height - 1), radius, 255
        )
        background = image.getpixel((x - 5, y))
        image.paste(background, (x, y, right, bottom), mask)
        size = (button.width - inset * 2, button.height - inset * 2)
        image.paste(
            button.resize(size, 1), (x + inset, y + inset), mask.resize(size, 1)
        )
    draw.rounded_rectangle(
        (x + inset, y + inset, right - inset, bottom - inset),
        radius,
        (255, 104, 71, round(76 * strength)),
        (255, 118, 85, round(255 * strength)),
        5,
    )
    image.alpha_composite(overlay)
    ring = load(LAYERS / "tap.png")
    size = round(32 + 115 * ease(phase))
    ring = ring.resize((size, size), 1)
    ring.putalpha(ring.getchannel("A").point(lambda v: v * math.sin(math.pi * phase)))
    paste_center(image, ring, (x + right) // 2, (y + bottom) // 2)


def timer(image, seconds, wide=False, rest=False, offset=0):
    scale = 910 / 375 if wide else 1.52
    top = 601 + offset if wide else 332
    center = (540, top + round(435 * scale))
    draw = ImageDraw.Draw(image)
    draw.rectangle(
        (
            540 - round(78 * scale),
            top + round(409 * scale),
            540 + round(78 * scale),
            top + round(461 * scale),
        ),
        CARD,
    )
    label(
        image,
        center,
        round(40 * scale),
        [(f"00:{seconds:02}", MINT if rest else WHITE)],
    )


def workout(image, t, rest):
    draw = ImageDraw.Draw(image)
    if rest:
        draw.rectangle(rect(36, 350, 339, 485), CARD)
        label(image, point(187, 368), 33, [("组间休息", WHITE)])
        label(image, point(187, 397), 19, [("下一动作 · 高抬腿冲刺", MINT)])
        label(image, point(187, 473), 17, [("休息倒计时", WHITE)])
        draw.rounded_rectangle(rect(88, 730, 359, 774), 20, PEACH)
        label(image, point(223, 751), 22, [("跳过休息", WHITE)])
    timer(image, math.ceil(30 - t) if rest else 32 + int(t), rest=rest)
    progress = 1 - t / 30 if rest else (32 + t) / 37
    draw.rounded_rectangle(rect(35, 487, 340, 491), 3, "#2D3B33")
    draw.rounded_rectangle(
        rect(35, 487, 35 + 305 * progress, 491), 3, MINT if rest else PEACH
    )
    if not rest:
        press(image, t, 4.3, (88, 730, 359, 774))


def stats(image, t):
    draw = ImageDraw.Draw(image)
    original = layout(29)
    for index in range(7):
        x = 238 + 16 * index
        height = round(46 * ease((t - index * 0.25) / 1.25))
        box = rect(x - 1, 177, x + 11, 224)
        bar = original.crop(box)
        draw.rectangle(box, "white")
        if height:
            h = round(height * 1.52)
            image.paste(bar.resize((bar.width, h), 1), (box[0], box[3] - h))
    reveal = ease((t - 4) / 3.6)
    if reveal < 1:
        draw.rectangle(rect(37 + reveal * 301, 439, 339, 505), "white")
        if reveal == 0:
            for y in (450, 472, 494):
                for x in range(38, 334, 6):
                    draw.line((*point(x, y), *point(x + 2, y)), fill="#E1E7DF", width=2)
    if t < 6.3:
        draw.rectangle(rect(275, 399, 347, 429), "white")
    press(image, t, 3.3, (16, 265, 97, 295))


def poster(image, t):
    box = rect(26, 110, 349, 580)
    card = image.crop(box)
    image.paste(LIGHT, box)
    if t < 0.5:
        phase = t / 0.5
        scale = 0.74 + 0.26 * ease(phase) + 0.055 * math.sin(math.pi * phase)
        card = card.resize(tuple(round(n * scale) for n in card.size), 1)
        paste_center(image, card, 540, 856 + round(135 * (1 - ease(phase))))
    else:
        image.paste(card, box)
    press(image, t, 2.15, (193, 730, 359, 774))


@lru_cache(None)
def end_card():
    image = Image.new("RGBA", SIZE, LIGHT)
    for key in ["upper", "lower"]:
        image.alpha_composite(load(LAYERS / f"4-{key}.png"))
    logo = cairosvg.svg2png(
        url=str(ASSETS / "PulseFit_Logo.svg"), output_width=1440, output_height=1440
    )
    image.alpha_composite(
        Image.open(io.BytesIO(logo)).resize((360, 360), 1), (369, 606)
    )
    for key, y in [("name", 1070), ("line", 1230)]:
        paste_center(image, load(LAYERS / f"4-{key}.png"), 540, y)
    return image


def frame(index):
    time = index / FPS
    if time >= 47:
        return end_card()
    if time < 4:
        image = Image.new("RGBA", SIZE, DARK)
        for key, y in [("track", 960), ("hook", 228), ("answer", 399)]:
            paste_center(image, load(LAYERS / f"1-{key}.png"), 540, y)
        phone = device("07_workout_dark", True).copy()
        # Keep the large timer locked to the moving device.
        top = 575 - round(time * 14)
        image.alpha_composite(phone, (49, top))
        timer(image, 32 + int(time), wide=True, offset=top - 575)
        return image
    start = next(c[0] for c in reversed(CUTS) if time >= c[0])
    t = time - start
    image = layout(start).copy()
    if start == 4:
        press(image, t, 1, (16, 173, 182, 296))
        press(image, t, 3.8, (134, 484, 242, 522))
        press(image, t, 6.3, (16, 730, 359, 774))
    elif start == 11:
        press(image, t, 1, (123, 114, 157, 164))
        press(image, t, 3.5, (16, 270, 359, 334))
    elif start == 16:
        press(image, t, 3.3, (32, 266, 120, 301), 28)
    elif start in (20, 25):
        workout(image, t, start == 25)
    elif start in (29, 33):
        stats(image, time - 29)
    elif start == 37:
        press(image, t, 2.4, (275, 52, 359, 80))
    elif start == 41:
        fraction = 1 - 0.5 * ease((t - 1.55) / 0.65) - 0.5 * ease(t / 0.5)
        split = round(630 * fraction)
        if split:
            light = device("09_stats_light")
            image.alpha_composite(light.crop((0, 0, split, light.height)), (225, 312))
        if 22 < split < 608:
            ImageDraw.Draw(image).line((225 + split, 332, 225 + split, 1566), PEACH, 4)
    elif start == 44:
        poster(image, t)
    return image


def encode(output):
    cmd = [
        "ffmpeg",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        "1080x1920",
        "-r",
        "30",
        "-i",
        "-",
        "-an",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "14",
        "-pix_fmt",
        "yuv420p",
        "-force_key_frames",
        "47",
        "-movflags",
        "+faststart",
        str(output),
    ]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as encoder:
        for index in range(FPS * 50):
            encoder.stdin.write(frame(index).convert("RGB").tobytes())
        encoder.stdin.close()
        if encoder.wait():
            raise RuntimeError("ffmpeg failed")


def render():
    destination = ROOT / "pulsefit_50s.mp4"
    with TemporaryDirectory(dir=ROOT) as directory:
        output = Path(directory) / destination.name
        encode(output)
        output.replace(destination)


if __name__ == "__main__":
    render()
