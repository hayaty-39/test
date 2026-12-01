"""Cuts VOIDY out of the black-background render and removes the printed eyes.

Usage: python voidy_sprite.py <source.jpeg> <out_dir>
Writes voidy.webp (transparent), plus previews on dark and light backgrounds.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image

src, out_dir = Path(sys.argv[1]), Path(sys.argv[2])
out_dir.mkdir(parents=True, exist_ok=True)

rgb = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
h, w, _ = rgb.shape
lum = rgb.mean(axis=2)


def shift_or(mask, r):
    """Square dilation by r pixels."""
    out = mask.copy()
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            out |= np.roll(np.roll(mask, dy, 0), dx, 1)
    return out


def erode(mask, r):
    return ~shift_or(~mask, r)


# Mint fur stays green-tinted even deep in shadow; the backdrop is neutral grey.
# Scoring brightness plus that tint keeps shadowed fur (between the legs) as body.
tint = np.maximum(rgb[..., 1] - rgb[..., 0], 0)
score = lum + 2.5 * tint

# 1) Hard silhouette.
hard = score > 72

# 2) Background = everything not hard that is reachable from the border.
bg = np.zeros_like(hard)
bg[0, :] = bg[-1, :] = bg[:, 0] = bg[:, -1] = True
bg &= ~hard
while True:
    grown = shift_or(bg, 1) & ~hard
    if (grown == bg).all():
        break
    bg = grown
body = ~bg  # silhouette with interior holes (eyes, creases) filled

# 3) Soft alpha only in a thin band around the silhouette: fur wisps keep
#    their softness, the dark floor and stray shadows go fully transparent.
core = erode(body, 2)
band = shift_or(body, 5) & ~core
soft = np.clip((score - 40.0) / (115.0 - 40.0), 0.0, 1.0)
soft = soft * soft * (3 - 2 * soft)  # smoothstep
# A slightly steeper edge drops near-invisible speckles that read as grain on light pages.
alpha = np.where(core, 1.0, np.where(band, soft**1.6, 0.0)).astype(np.float32)

# 4) Decontaminate edges: undo the blend with the near-black background.
bg_color = np.array([6.0, 7.0, 9.0], dtype=np.float32)
a = np.maximum(alpha[..., None], 1e-3)
fg = np.where(alpha[..., None] > 0.02, (rgb - (1 - a) * bg_color) / a, rgb)
fg = np.clip(fg, 0, 255)

# Edge wisps take the colour of the nearest solid fur, so no dark or grey halo
# shows on light pages; only their opacity carries the soft edge.
inner = fg.copy()
known = core.copy()
for _ in range(8):
    acc = np.zeros_like(inner)
    cnt = np.zeros(known.shape, np.float32)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        k = np.roll(np.roll(known, dy, 0), dx, 1)
        acc += np.roll(np.roll(inner, dy, 0), dx, 1) * k[..., None]
        cnt += k
    new = (~known) & (cnt > 0)
    inner[new] = acc[new] / cnt[new][:, None]
    known |= new
fg = np.where(band[..., None], inner, fg)

# 5) Remove the printed eyes (harmonic fill + a touch of fur-like grain) so
#    the SVG face layer can move, blink and change them per state.
EYES = [(172.1, 341.2), (303.7, 343.4)]
yy, xx = np.mgrid[0:h, 0:w]
hole = np.zeros((h, w), bool)
for cx, cy in EYES:
    hole |= (xx - cx) ** 2 + (yy - cy) ** 2 <= 15 ** 2
fill = fg.copy()
ring = shift_or(hole, 3) & ~hole
fill[hole] = fg[ring].mean(axis=0)
for _ in range(600):
    avg = (np.roll(fill, 1, 0) + np.roll(fill, -1, 0) + np.roll(fill, 1, 1) + np.roll(fill, -1, 1)) / 4
    fill[hole] = avg[hole]
rng = np.random.default_rng(7)
grain = rng.normal(0, 5.0, size=fill.shape).astype(np.float32)
fill[hole] = np.clip(fill[hole] + grain[hole], 0, 255)
fg = fill

# 6) Crop to the figure with breathing room, then scale for 3x screens.
ys, xs = np.where(alpha > 0.05)
pad = 14
x0, y0 = max(xs.min() - pad, 0), max(ys.min() - pad, 0)
x1, y1 = min(xs.max() + pad, w - 1), min(ys.max() + pad, h - 1)
rgba = np.dstack([fg, alpha * 255]).astype(np.uint8)[y0 : y1 + 1, x0 : x1 + 1]
crop = Image.fromarray(rgba, "RGBA")
cw, ch = crop.size
OUT_H = 300
out_w = round(cw * OUT_H / ch)
sprite = crop.resize((out_w, OUT_H), Image.LANCZOS)
sprite.save(out_dir / "voidy.webp", "WEBP", quality=88, method=6, exact=False)

# Overlay coordinates in the sprite's own pixel space (used as the SVG viewBox).
k = OUT_H / ch
meta = {
    "width": out_w,
    "height": OUT_H,
    "eyes": [[round((cx - x0) * k, 2), round((cy - y0) * k, 2)] for cx, cy in EYES],
    "eyeRadius": round(9.6 * k, 2),
    "heart": [round((215 - x0) * k, 2), round((566 - y0) * k, 2)],
    "mouth": [round((228.2 - x0) * k, 2), round((386.7 - y0) * k, 2)],
}
(out_dir / "voidy.json").write_text(json.dumps(meta, indent=2))
print(json.dumps(meta))
print("webp bytes", (out_dir / "voidy.webp").stat().st_size)

for name, color in (("dark", (10, 10, 10)), ("light", (250, 250, 250))):
    canvas = Image.new("RGBA", sprite.size, color + (255,))
    canvas.alpha_composite(sprite)
    canvas.convert("RGB").resize((out_w * 2, OUT_H * 2), Image.LANCZOS).save(out_dir / f"preview-{name}.png")
