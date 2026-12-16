#!/usr/bin/env python3
"""Crop the two logo assets out of the owner's brand flier.

Source : raw/brand-flier.jpg (1024x1280, owner-supplied - see CREDITS.md)
Outputs: images/logo-mark.png  the red monogram mark (nav icon)
         images/mark.webp      the "JEEZY cakes" script wordmark (state 7)

The flier is a flat-colour JPEG, so the key is luminance-based: ink is
dark against a pale-pink ground. Bounding boxes are fixed (the flier is
a fixed asset, like the row-847 cut in split_ref.py); after keying we
drop connected specks < 15 px (JPEG noise) and trim to the final alpha
bbox.  Reproducible: python3 tools/crop_logo.py
"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage

RAW = os.path.join(os.path.dirname(__file__), "..", "raw")
OUT = os.path.join(os.path.dirname(__file__), "..", "images")

# ink bounding boxes measured on raw/brand-flier.jpg (x0, x1, y0, y1)
BOX_MARK = (491, 529, 88, 140)
BOX_WORD = (160, 669, 188, 261)


def key(box, out, pad=4, minpx=15):
    x0, x1, y0, y1 = box
    x0 -= pad
    x1 += pad + 1
    y0 -= pad
    y1 += pad + 1
    im = Image.open(os.path.join(RAW, "brand-flier.jpg")).convert("RGB")
    a = np.asarray(im).astype(float)
    lum = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
    sub = lum[y0:y1, x0:x1]
    alpha = np.clip((225.0 - sub) / 60.0, 0, 1)
    m = alpha > 0.5
    lab, n = ndimage.label(m)
    keep = np.zeros(n + 1, bool)
    for i in range(1, n + 1):
        keep[i] = (lab == i).sum() >= minpx
    alpha = np.where(keep[lab], alpha, 0)
    rgb = a[y0:y1, x0:x1].astype(np.uint8)
    img = Image.fromarray(
        np.dstack([rgb, (alpha * 255).astype(np.uint8)]), "RGBA")
    img = img.crop(img.getbbox())
    path = os.path.join(OUT, out)
    if out.endswith(".webp"):
        img.save(path, "WEBP", quality=92, method=6)
    else:
        img.save(path, "PNG")
    w, h = img.size
    print("  %-16s %4dx%-4d aspect %.5f" % (out, w, h, h / w))


if __name__ == "__main__":
    key(BOX_MARK, "logo-mark.png")
    key(BOX_WORD, "mark.webp")
