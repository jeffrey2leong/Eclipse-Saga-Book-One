"""Puts a cut-out character on a background, as the first frame for tools/video_clip.py.

Usage:  python tools/compose_shot.py <background.png> <character_cut.png> <out.png> [width height char_height_share x_share glow]
  char_height_share: how tall the character is, as a share of the frame height (default 0.86)
  x_share: where the character's centre is, left to right (default 0.5)
  glow: a colour such as 255,215,90 for a soft light behind the character (default none)"""
import sys

from PIL import Image, ImageDraw, ImageFilter

bg_file, cut_file, out = sys.argv[1:4]
rest = sys.argv[4:]
width, height = int(rest[0]) if rest else 704, int(rest[1]) if len(rest) > 1 else 416
share, xs = float(rest[2]) if len(rest) > 2 else 0.86, float(rest[3]) if len(rest) > 3 else 0.5
glow = tuple(int(v) for v in rest[4].split(",")) if len(rest) > 4 else None

bg = Image.open(bg_file).convert("RGB")
s = max(width / bg.width, height / bg.height)
bg = bg.resize((round(bg.width * s), round(bg.height * s)), Image.LANCZOS)
left, top = (bg.width - width) // 2, bg.height - height
frame = bg.crop((left, top, left + width, top + height)).convert("RGBA")

cut = Image.open(cut_file).convert("RGBA")
h = round(height * share)
cut = cut.resize((round(cut.width * h / cut.height), h), Image.LANCZOS)
x, y = round(width * xs - cut.width / 2), height - h - round(height * 0.03)
if glow:
    light = Image.new("RGBA", frame.size, (0, 0, 0, 0))
    ImageDraw.Draw(light).ellipse((x - 30, y - 20, x + cut.width + 30, y + h + 10), fill=glow + (150,))
    frame = Image.alpha_composite(frame, light.filter(ImageFilter.GaussianBlur(38)))
frame.alpha_composite(cut, (x, y))
frame.convert("RGB").save(out)
print("SAVED", out, frame.size)
