#!/usr/bin/env python3
"""Draws studio/og.png, the 1200x630 share image for studio.proveo.in."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2] / "studio"
FONT = str(ROOT / "assets/fonts/anek-latin.woff2")

def font(size, wght=700, wdth=112):
    f = ImageFont.truetype(FONT, size)
    try:
        axes = f.get_variation_axes()
        vals = []
        for a in axes:
            n = a.get("name", b"")
            n = n.decode() if isinstance(n, bytes) else n
            vals.append(wght if "eight" in n else wdth if "idth" in n else a["default"])
        f.set_variation_by_axes(vals)
    except Exception:
        pass
    return f

W, H = 1200, 630
img = Image.new("RGB", (W, H), "#07090e")
d = ImageDraw.Draw(img)
d.rectangle([0, 0, W, 10], fill="#3ee6a8")
# wordmark
x, y = 80, 80
f = font(64, 800)
d.text((x, y), "prove", font=f, fill="#ffffff")
w = d.textlength("prove", font=f)
bb = d.textbbox((x, y), "e", font=f)
r = (bb[3] - bb[1]) / 2 + 1
cx, cy = x + w + r + 8, (bb[1] + bb[3]) / 2
d.arc([cx - r, cy - r, cx + r, cy + r], 0, 360, fill="#2a3142", width=9)
d.arc([cx - r, cy - r, cx + r, cy + r], -90, 180, fill="#3ee6a8", width=9)
tag = font(26, 650, 100)
tx = cx + r + 22
d.rounded_rectangle([tx, y + 22, tx + 118, y + 64], radius=7, outline="#3ee6a8", width=3)
d.text((tx + 16, y + 26), "STUDIO", font=tag, fill="#3ee6a8")
# headline
h = font(74, 760)
lines = ["We build the part of your", "business people see first."]
for i, line in enumerate(lines):
    d.text((80, 230 + i * 84), line, font=h, fill="#ffffff")
s = font(34, 500, 100)
d.text((80, 430), "Clinic compliance pages  ·  Business websites  ·  Web apps  ·  Razorpay setup", font=s, fill="#8f98ab")
d.rectangle([80, 520, 80 + d.textlength("studio.proveo.in", font=font(34, 700, 100)) + 8, 556], fill="#d7ff45")
d.text((84, 516), "studio.proveo.in", font=font(34, 700, 100), fill="#000000")
img.save(ROOT / "og.png", optimize=True)
print("og.png", (ROOT / "og.png").stat().st_size)
