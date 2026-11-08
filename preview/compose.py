#!/usr/bin/env python3
"""Compose the gallery image from genuine native screenshot crops at 1x or 2x."""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--font", type=Path, default=Path("/Library/Fonts/SF-Pro-Display-Regular.otf"))
parser.add_argument("--bold-font", type=Path, default=Path("/Library/Fonts/SF-Pro-Display-Bold.otf"))
parser.add_argument("--scale", type=int, choices=(1, 2), default=2)
parser.add_argument("--output", type=Path)
args = parser.parse_args()
scale = args.scale
output = args.output or ROOT / "preview.png"
px = lambda values: tuple(value * scale for value in values)
font = lambda size, bold=False: ImageFont.truetype(str(args.bold_font if bold else args.font), size * scale)
# Horizontal linear gradient: current green at left, pure black at right.
width, height = px((1280, 640))
gradient = Image.new("RGB", (width, 1))
gradient.putdata([
    tuple(round(channel * (1 - x / (width - 1))) for channel in (25, 75, 54))
    for x in range(width)
])
im = gradient.resize((width, height))
draw = ImageDraw.Draw(im)
white, muted, accent = "#f0f7f1", "#b3c8ba", "#9addb0"
draw.text(px((56, 111)), "HERDR MOD", font=font(16, True), fill=accent)
draw.text(px((51, 206)), "Renamer", font=font(84, True), fill=white)
draw.multiline_text(px((56, 315)), "Turn agent titles\ninto useful tab names.", font=font(33), fill=muted, spacing=8 * scale)
draw.line(px((56, 490, 100, 490)), fill=accent, width=3 * scale)
draw.text(px((56, 516)), "Local tabs. No model calls.", font=font(19), fill=muted)
source = Image.open(ROOT / "preview/native-tabs.png").convert("RGB")
# No UI is painted by this script: each bar is a native screenshot crop.
for label, y, box in [
    ("BEFORE", 145, (8, 4, 728, 104)),
    ("AFTER RENAMER", 345, (8, 330, 728, 430)),
]:
    draw.text(px((574, y)), label, font=font(15, True), fill=accent if y > 200 else muted)
    shot = source.crop(box).resize(px((648, 95)), Image.Resampling.LANCZOS)
    # Rounded screenshot clipping, with antialiased edges and no outer border.
    supersample = 4
    mask = Image.new("L", (shot.width * supersample, shot.height * supersample), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        (0, 0, mask.width - 1, mask.height - 1), radius=16 * scale * supersample, fill=255
    )
    mask = mask.resize(shot.size, Image.Resampling.LANCZOS)
    shadow = Image.new("L", im.size, 0)
    shadow.paste(mask.point(lambda alpha: round(alpha * 0.24)), px((574, y + 48)))
    shadow = shadow.filter(ImageFilter.GaussianBlur(10 * scale))
    im.paste((0, 0, 0), (0, 0), shadow)
    im.paste(shot, px((574, y + 42)), mask)
draw.text(px((574, 528)), "Native Herdr tabs · synthetic demo titles", font=font(16), fill="#8fa99a")
im.save(output)
print(output)
