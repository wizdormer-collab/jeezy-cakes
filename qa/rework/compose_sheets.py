#!/usr/bin/env python3
"""Compose the three REWORKED raw sheets (story-2 art swap):
  raw/dunes.png  = valley of creams (tiled cream-variant ridge)
  raw/funnel.png = glass mixing bowl on flat backdrop (prepare_assets.flat_key)
  raw/ingr.png   = existing ingredient row + new pour-stream cell (drop)

cakes/fruit sheets are untouched (their cut sources predate this rework).
Run:  python3 compose_sheets.py   (from anywhere)
"""
import os

import numpy as np
from PIL import Image, ImageOps

ROOT = "/home/wizdormer/Projects/jeezy-cakes"
CUT = os.path.join(ROOT, "qa", "rework", "cut")
RAW = os.path.join(ROOT, "raw")


def tight(im):
    bbox = im.getchannel("A").getbbox()
    return im.crop(bbox) if bbox else im


def load(name):
    return Image.open(os.path.join(CUT, name + ".png")).convert("RGBA")


# ---------------------------------------------------------------- dunes ----
def compose_dunes():
    """Tiled cream-variant ridge (replaces the chocolate pile).

    Each tile: one cream cut-out scaled to tile width (capped in height so the
    ridge keeps a sane profile), alternately mirrored, dropped on a jittered
    baseline. Columns below the bottom-most opaque pixel are filled solid so
    prepare_assets' crest detection reads a continuous mass.
    """
    DW, DH = 2400, 760
    # order = a "flow" of variants across the valley; None = available cuts
    order = ["cream_peak", "cream_ros", "cream_pile",
             "cream_peak2", "cream_tex", "cream_swirl"]
    variants = []
    for n in order:
        p = os.path.join(CUT, n + ".png")
        if os.path.exists(p):
            v = tight(load(n))
            # skip failed cuts: ghostly masks have low SOLID-alpha coverage
            # (solid = alpha > 200; real cut-outs sit at 0.6+, failed at <0.04)
            frac = (np.asarray(v)[..., 3] > 200).mean()
            if frac >= 0.25:
                variants.append(v)
            else:
                print(f"  skip {n}: solid={frac:.3f}")
    if not variants:
        raise SystemExit("no cream cut-outs in " + CUT)

    TW = int(DW / 4.5)          # nominal tile width (533)
    MAXH = 560                  # cap so peaks don't swallow the sheet
    jitter = [-10, -44, -18, -52, -6, -30]   # ridge undulation

    sheet = Image.new("RGBA", (DW, DH), (0, 0, 0, 0))
    x = -60
    i = 0
    while x < DW + TW:
        v = variants[i % len(variants)]
        w = TW
        h = max(8, int(round(v.size[1] * w / v.size[0])))
        if h > MAXH:                       # tall variant -> scale down
            h = MAXH
            w = max(8, int(round(v.size[0] * h / v.size[1])))
        tile = v.resize((w, h), Image.LANCZOS)
        if (i // len(variants)) % 2 == 1:  # mirror repeats for variety
            tile = ImageOps.mirror(tile)
        y = DH - h + jitter[i % len(jitter)]
        sheet.alpha_composite(tile, (x, y))
        x += int(w * 0.82)
        i += 1

    # fill below each column's bottom-most opaque pixel -> solid base band
    arr = np.array(sheet)
    op = arr[..., 3] > 128
    if op.any():
        idx = np.where(op.any(axis=0),
                       op.shape[0] - 1 - np.argmax(op[::-1], axis=0), -1)
        for cx in range(arr.shape[1]):
            r = int(idx[cx])
            if 0 <= r < arr.shape[0] - 1:
                arr[r + 1:, cx, :3] = arr[r, cx, :3]
                arr[r + 1:, cx, 3] = 255
    out = Image.fromarray(arr)
    p = os.path.join(RAW, "dunes.png")
    out.save(p)
    print(f"  dunes.png  {out.size[0]}x{out.size[1]}  ({len(variants)} variants, "
          f"{i} tiles)")


# --------------------------------------------------------------- funnel ----
def compose_funnel():
    """Glass mixing bowl recomposed on a FLAT backdrop for prepare_assets.flat_key."""
    b = tight(load("bowl_glass"))
    W, H = 900, 900
    bg = Image.new("RGBA", (W, H), (232, 232, 234, 255))   # corner patch = key
    fw = int(W * 0.90)
    fh = max(8, int(round(b.size[1] * fw / b.size[0])))
    b = b.resize((fw, fh), Image.LANCZOS)
    bg.alpha_composite(b, ((W - fw) // 2, (H - fh) // 2))
    p = os.path.join(RAW, "funnel.png")
    bg.save(p)
    print(f"  funnel.png {bg.size[0]}x{bg.size[1]}  (bowl art {fw}x{fh})")


# ----------------------------------------------------------------- ingr ----
DROP_ASPECT = 5.0        # stretched pour ribbon: h/w after padding


def compose_ingr():
    """Keep the existing ingredient cells pixel-for-pixel, replace the drop.

    The old drop cell (row 2, 3rd column) is erased and the stretched pour
    stream is pasted in its place; the sheet grows downward to fit it.
    """
    old_p = os.path.join(RAW, "ingr.png")
    old = Image.open(old_p).convert("RGBA")
    W, H = old.size                      # 1710 x 978 (row1 4 cells + row2)
    # old layout: cells 360 wide, gap 90; row1 y0..360; row2 y510..978
    CELL, GAP, ROW2_TOP = 360, 90, 510
    drop_x = 2 * (CELL + GAP)            # 900

    arr = np.array(old)
    arr[ROW2_TOP:H, drop_x:drop_x + CELL] = 0     # erase old drop cell

    # stretched stream: tight content -> exactly DROP_ASPECT tall
    s = tight(load("pour_stream"))
    sw, sh = s.size
    s = s.resize((sw, int(round(sw * DROP_ASPECT))), Image.LANCZOS)
    cw = 200
    ch = int(round(s.size[1] * cw / s.size[0]))
    s = s.resize((cw, ch), Image.LANCZOS)

    newH = max(H, ROW2_TOP + ch)
    if newH > H:
        grown = Image.new("RGBA", (W, newH), (0, 0, 0, 0))
        grown.paste(Image.fromarray(arr), (0, 0))
        arr = np.array(grown)
    # paste at the top of row 2 (the ribbon is taller than the old drop cell,
    # so it grows the sheet downward and must never reach into row 1)
    arr[ROW2_TOP:ROW2_TOP + ch, drop_x:drop_x + cw] = np.array(s)
    out = Image.fromarray(arr)
    out.save(old_p)
    print(f"  ingr.png   {out.size[0]}x{out.size[1]}  (drop cell = stretched "
          f"stream {cw}x{ch})")


if __name__ == "__main__":
    print("composing reworked raw sheets…")
    compose_dunes()
    compose_funnel()
    compose_ingr()
    print("done")
