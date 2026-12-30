"""Draws the app icon (the citrus wheel with one segment pulled out) at every size needed. Run: python tools/make_icons.py"""
import math
from pathlib import Path
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent.parent
BACKGROUND, PEEL, PITH, JUICE, LOOSE = (28, 36, 10), (150, 178, 38), (243, 248, 230), (197, 224, 79), (255, 143, 74)
SEGMENTS, PULLED = 8, 1  # segment 1 points down and to the right


def wedge(center, turn, near, far, half_angle, push):
    """The outline of one segment, pushed outward from the middle of the wheel."""
    cx, cy = center[0] + push * math.cos(turn), center[1] + push * math.sin(turn)
    arc = [turn - half_angle + half_angle * 2 * i / 24 for i in range(25)]
    return [(cx + near * math.cos(turn), cy + near * math.sin(turn))] + [(cx + far * math.cos(a), cy + far * math.sin(a)) for a in arc]


def draw(size):
    scale = size * 4 / 100
    image = Image.new("RGB", (size * 4, size * 4), BACKGROUND)
    pen = ImageDraw.Draw(image)
    circle = lambda r, color: pen.ellipse([(50 - r) * scale, (50 - r) * scale, (50 + r) * scale, (50 + r) * scale], fill=color)
    circle(36, PEEL)
    circle(32.5, PITH)
    for i in range(SEGMENTS):
        loose = i == PULLED
        turn = math.radians(i * 360 / SEGMENTS)
        points = [(x * scale, y * scale) for x, y in wedge((50, 50), turn, 6, 28.5, math.radians(17.5), 9 if loose else 0)]
        pen.polygon(points, fill=LOOSE if loose else JUICE)
        pen.line(points + points[:2], fill=LOOSE if loose else JUICE, width=round(2.4 * scale), joint="curve")
    return image.resize((size, size), Image.LANCZOS)


for name, size in (("icon-192.png", 192), ("icon-512.png", 512), ("apple-touch-icon.png", 180)):
    draw(size).save(HERE / "icons" / name)
draw(256).save(HERE / "pith.ico", sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print("icons written")
