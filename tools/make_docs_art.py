"""Builds the README pictures from the game art: a title banner and one card per character.

Run with any Python that has Pillow:  python tools/make_docs_art.py
Output goes to docs/.
"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

GAME = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(GAME, "art")
DOCS = os.path.join(GAME, "docs")
os.makedirs(DOCS, exist_ok=True)


def font(size, bold=True):
    names = ["georgiab.ttf", "cambriab.ttf", "arialbd.ttf"] if bold else ["georgia.ttf", "arial.ttf"]
    for name in names:
        path = os.path.join(os.environ.get("WINDIR", "C:/Windows"), "Fonts", name)
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def cut(name, height):
    im = Image.open(os.path.join(ART, name + "_cut.png")).convert("RGBA")
    width = round(im.width * height / im.height)
    return im.resize((width, height), Image.LANCZOS)


def shadowed(canvas, sprite, x, y):
    """Paste a sprite with a soft dark glow behind it so it stands off the background."""
    alpha = sprite.split()[3]
    glow = Image.new("RGBA", sprite.size, (0, 0, 20, 0))
    glow.putalpha(alpha.point(lambda v: int(v * 0.6)))
    glow = glow.filter(ImageFilter.GaussianBlur(9))
    canvas.alpha_composite(glow, (x + 4, y + 8))
    canvas.alpha_composite(sprite, (x, y))


def banner():
    W, H = 1280, 460
    bg = Image.open(os.path.join(ART, "bg_ruins.png")).convert("RGBA")
    scale = W / bg.width
    bg = bg.resize((W, round(bg.height * scale)), Image.LANCZOS)
    top = (bg.height - H) // 2 - 40
    canvas = bg.crop((0, top, W, top + H))
    # darken the top and bottom so the title and the figures read clearly
    shade = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(shade)
    for y in range(H):
        t = y / H
        a = int(150 * max(0, 1 - t / 0.42)) + int(120 * max(0, (t - 0.72) / 0.28))
        d.line([(0, y), (W, y)], fill=(6, 8, 40, min(200, a)))
    canvas.alpha_composite(shade)
    base = H - 14
    for name, h, x in (("ren", 250, 40), ("lyra", 240, 190), ("kai2", 262, 330)):
        s = cut(name, h)
        shadowed(canvas, s, x, base - h)
    for name, h, x in (("gargoyle", 290, 720), ("drake", 240, 960)):
        s = cut(name, h)
        shadowed(canvas, s, x, base - h)
    d = ImageDraw.Draw(canvas)
    title, tf = "ECLIPSE SAGA", font(92)
    tw = d.textlength(title, font=tf)
    tx, ty = (W - tw) / 2, 26
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(glow).text((tx, ty), title, font=tf, fill=(255, 190, 40, 255))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(14)))
    d.text((tx, ty), title, font=tf, fill=(255, 236, 150), stroke_width=4, stroke_fill=(40, 20, 0))
    sub, sf = "A free turn-based RPG in the browser, built with AI", font(27, bold=False)
    sw = d.textlength(sub, font=sf)
    d.text(((W - sw) / 2, ty + 112), sub, font=sf, fill=(255, 255, 255), stroke_width=3, stroke_fill=(10, 14, 50))
    canvas.convert("RGB").save(os.path.join(DOCS, "banner.png"), optimize=True)


def card(name, out, tint):
    W, H = 300, 340
    canvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    grad = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(grad)
    for y in range(H):
        t = y / H
        d.line([(0, y), (W, y)], fill=(int(28 - 20 * t), int(48 - 34 * t), int(140 - 80 * t), 255))
    halo = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(halo).ellipse((40, 60, W - 40, H - 20), fill=tint + (110,))
    grad.alpha_composite(halo.filter(ImageFilter.GaussianBlur(40)))
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, W - 1, H - 1), radius=18, fill=255)
    canvas.paste(grad, (0, 0), mask)
    s = cut(name, 300)
    if s.width > W - 16:
        s = s.resize((W - 16, round(s.height * (W - 16) / s.width)), Image.LANCZOS)
    shadowed(canvas, s, (W - s.width) // 2, H - s.height - 14)
    ImageDraw.Draw(canvas).rounded_rectangle((1, 1, W - 2, H - 2), radius=18, outline=(223, 230, 255, 255), width=2)
    canvas.save(os.path.join(DOCS, out), optimize=True)


banner()
card("kai2", "cast-kai.png", (58, 160, 255))
card("lyra", "cast-lyra.png", (255, 90, 58))
card("ren", "cast-ren.png", (201, 209, 217))
card("drake", "cast-drake.png", (255, 90, 58))
card("gargoyle", "cast-gargoyle.png", (201, 147, 58))
print("docs art written to", DOCS)
