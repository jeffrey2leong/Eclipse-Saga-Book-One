"""Draws the game icon in red and white: an eclipse ring crossed by a sword. Writes icon.ico and docs/icon.png.

Run with any Python that has Pillow:  python tools/make_icon.py
"""
import os
from PIL import Image, ImageDraw

GAME = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RED, DEEP, WHITE = (200, 16, 46, 255), (150, 8, 30, 255), (255, 255, 255, 255)
S = 1024  # draw large, then shrink for smooth edges


def rotated(layer, angle):
    return layer.rotate(angle, resample=Image.BICUBIC, center=(S / 2, S / 2))


icon = Image.new('RGBA', (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(icon)
d.rounded_rectangle((0, 0, S - 1, S - 1), radius=200, fill=RED)
# darker lower half for a little depth
shade = Image.new('RGBA', (S, S), (0, 0, 0, 0))
ImageDraw.Draw(shade).rounded_rectangle((0, S // 2, S - 1, S - 1), radius=200, fill=DEEP)
mask = Image.new('L', (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, S - 1, S - 1), radius=200, fill=255)
fade = Image.linear_gradient('L').resize((S, S))
icon = Image.composite(Image.alpha_composite(icon, shade), icon, Image.eval(fade, lambda v: int(v * 0.55)))
icon.putalpha(mask)

d = ImageDraw.Draw(icon)
# the eclipse: a white ring with a thin gap of red inside, so it reads as a covered sun
cx, cy, r = S / 2, S / 2 - 10, 300
d.ellipse((cx - r, cy - r, cx + r, cy + r), outline=WHITE, width=58)
d.ellipse((cx - r + 96, cy - r + 96, cx + r - 96, cy + r - 96), outline=WHITE, width=10)

# the sword, drawn upright then turned
sword = Image.new('RGBA', (S, S), (0, 0, 0, 0))
sd = ImageDraw.Draw(sword)
bx = S / 2
sd.polygon([(bx, 70), (bx + 46, 170), (bx + 46, 690), (bx - 46, 690), (bx - 46, 170)], fill=WHITE)   # blade
sd.line([(bx, 150), (bx, 680)], fill=RED, width=10)                                                   # fuller
sd.rounded_rectangle((bx - 190, 690, bx + 190, 752), radius=30, fill=WHITE)                           # guard
sd.rounded_rectangle((bx - 30, 752, bx + 30, 900), radius=18, fill=WHITE)                             # grip
sd.ellipse((bx - 52, 880, bx + 52, 984), fill=WHITE)                                                  # pommel
# a red outline keeps the sword clear where it crosses the ring
edge = Image.new('RGBA', (S, S), (0, 0, 0, 0))
ed = ImageDraw.Draw(edge)
ed.polygon([(bx, 30), (bx + 76, 160), (bx + 76, 690), (bx - 76, 690), (bx - 76, 160)], fill=RED)
ed.rounded_rectangle((bx - 220, 664, bx + 220, 778), radius=44, fill=RED)
ed.rounded_rectangle((bx - 58, 752, bx + 58, 910), radius=28, fill=RED)
ed.ellipse((bx - 80, 852, bx + 80, 1012), fill=RED)
icon.alpha_composite(rotated(edge, -38))
icon.alpha_composite(rotated(sword, -38))
icon.putalpha(Image.composite(icon.split()[3], Image.new('L', (S, S), 0), mask))

os.makedirs(os.path.join(GAME, 'docs'), exist_ok=True)
icon.resize((256, 256), Image.LANCZOS).save(os.path.join(GAME, 'docs', 'icon.png'))
icon.resize((256, 256), Image.LANCZOS).save(os.path.join(GAME, 'icon.ico'), sizes=[(256, 256), (128, 128), (64, 64), (48, 48), (32, 32), (16, 16)])
print('icon written')
