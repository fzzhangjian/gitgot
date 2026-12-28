from PIL import Image, ImageDraw, ImageFont, ImageFilter
import io, cairosvg
from pathlib import Path


def asset(pattern):
    return str(next(Path("assets").glob(pattern)))


def svg(src):
    return (
        Image.open(
            io.BytesIO(
                cairosvg.svg2png(
                    bytestring=src.encode(), output_width=2160, output_height=3840
                )
            )
        )
        .convert("RGBA")
        .resize((1080, 1920), 1)
    )


def layer(name, img, x=0, y=0):
    assert img.getchannel("A").getextrema() == (0, 255), name
    img.save(f"layers/{i}-{name}.png")
    canvas.alpha_composite(img, (x, y))


def lettering(name, y, size, runs):
    f = ImageFont.truetype("assets/NotoSansCJKsc-Bold.otf", size)
    im = Image.new("RGBA", canvas.size)
    d = ImageDraw.Draw(im)
    x = 540 - sum(f.getlength(s) for s, c in runs) / 2
    for s, c in runs:

        d.text((x, y), s, font=f, fill=c, anchor="ls")
        x += f.getlength(s)
    box = im.getbbox()
    assert box[0] > 30
    print(i, name, box)
    layer(name, im.crop(box), 540 - (box[2] - box[0]) // 2, y - (box[3] - box[1]) // 2)


def phone(w, y):
    pic = Image.open(asset("03*" if i == 2 else "07*")).convert("RGBA")
    h = round(w * 812 / 375)
    b = 20 if i != 1 else 26
    W, H = w + 2 * b, h + 2 * b
    r = round(w * 0.133)
    shell = Image.new("RGBA", (W + 20, H))
    d = ImageDraw.Draw(shell)
    for x, t, l in [
        (4, 0.17, 0.035),
        (4, 0.24, 0.067),
        (4, 0.32, 0.067),
        (W, 0.27, 0.107),
    ]:
        d.rounded_rectangle((x, H * t, x + 14, H * (t + l)), 6, "#454b48", "#a5aca7", 2)
    for offset, color in [
        (0, "#18231F"),
        (2, "#a9b2aa"),
        (4, "#525d57"),
        (7, "#18231F"),
        (9, "#070a08"),
    ]:
        d.rounded_rectangle(
            (10 + offset, offset, W + 9 - offset, H - 1 - offset), r + b - offset, color
        )
    mask = Image.new("L", (w * 3, h * 3))
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, w * 3 - 1, h * 3 - 1), 3 * r, 255)
    shell.paste(pic.resize((w, h), 1), (10 + b, b), mask.resize((w, h), 1))
    x = 540 - W // 2 - 10
    shadow = Image.new("L", canvas.size)
    shadow.paste(shell.getchannel("A"), (x, y + 30))
    shade = Image.new("RGBA", canvas.size, "#0D1511")
    shade.putalpha(
        shadow.filter(ImageFilter.GaussianBlur(36)).point(
            lambda v: v * (0.24 if i == 2 else 0.85)
        )
    )
    canvas.alpha_composite(shade)
    layer("phone", shell, x, y)
    print("phone bottom", y + H)


def tracks(cx, cy, angle, flip=False):
    parts = []
    for j in range(7):
        radius = 260 + j * 58
        parts.append(
            f'<rect x="{-1050-radius}" y="{-radius}" width="{2100+2*radius}" height="{radius*2}" rx="{radius}" stroke="{edge}" stroke-width="3"/>'
        )
    for a, z, t, width, c in [
        (-1100, 130, 318, 104, orange),
        (270, 760, 318, 104, lime),
        (-500, 410, 434, 26, mint),
        (580, 1050, 434, 26, orange),
    ]:
        parts.append(
            f'<path d="M{a} {t} H{z}" stroke="{c}" stroke-linecap="round" stroke-width="{width}"/>'
        )
    return svg(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920"><g fill="none" transform="translate({cx} {cy}) rotate({angle}) scale({-1 if flip else 1} 1)">{"".join(parts)}</g></svg>'
    )


for i in range(1, 5):
    dark = i in (1, 3)
    bg, ink, edge, orange, mint, lime = (
        ("#0D1511", "#F2F6F1", "#2D3B33", "#FF7655", "#57D5AD", "#C9F16C")
        if dark
        else ("#F5F6F2", "#18231F", "#E1E7DF", "#FF6847", "#10B88D", "#BCE863")
    )
    canvas = Image.new("RGBA", (1080, 1920), bg)
    if i == 1:
        layer("track", tracks(300, 965, -47))
        lettering("hook", 228, 116, [("想练总坚持不住？", ink)])
        lettering("answer", 399, 91, [("缺的是", ink), ("适合你的节奏", orange)])
        phone(910, 575)
    if i in (2, 3):
        layer("track", tracks(285, 697, -39, i == 3))
        if i == 2:
            lettering("title", 178, 105, [("智能定制", ink), ("计划", orange)])
            caption = "按目标和时间，排好每周训练"
        else:
            lettering("title", 178, 105, [("沉浸式", ink), ("跟练", orange)])
            caption = "跟着示范练，组间自动计时"
        phone(570, 312)
        lettering("caption", 1702, 54, [(caption, ink)])
    if i == 4:
        layer("upper", tracks(180, -300, -32))
        layer("lower", tracks(900, 2220, 148))
        logo = (
            Image.open(
                io.BytesIO(
                    cairosvg.svg2png(
                        url=asset("*.svg"), output_width=1440, output_height=1440
                    )
                )
            )
            .convert("RGBA")
            .resize((360, 360), 1)
        )
        layer("logo", logo, 369, 606)
        lettering("name", 1070, 123, [("轻燃 PulseFit", ink)])
        lettering("line", 1230, 64, [("按你的节奏，练起来", ink)])
    canvas.convert("RGB").save(f"keyframes/KF{i}.png")

ring = Image.new("RGBA", (160, 160))
draw = ImageDraw.Draw(ring)
draw.ellipse((5, 5, 154, 154), outline="#FF6847", width=10)
draw.ellipse((19, 19, 140, 140), outline="white", width=5)
ring.save("layers/tap.png")
