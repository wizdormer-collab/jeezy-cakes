#!/usr/bin/env python3
"""Split the user-supplied reference photo into the two solo overrides.

Source: "Pouring Batter into Cake Pan.png" (downloaded by the user, copied
here as raw/ref-pour.png so the package stays self-contained).  It is one
studio shot of bowl + stream + tin on white; prepare_assets.py keys white
anyway, so the only editorial decision is the cut row:

    Y1 = 847   first row where the tin's rim appears beside the stream
               (y846 = stream only, x637-697; y847 = rim pixel at x633,
               rim arc widening from y848; tin runs to y1261, no shadow).

    raw/gen-pour.png = rows 0..846   -> bowl + stream (one connected piece)
    raw/gen-pan.png  = rows 847..end -> tin + the stream's landing tail

Both pieces come from the same photo, so when the renderer places them
with one shared scale the seam at row 847 tiles pixel-exactly and the
scene reads as the reference itself (REPORT item 13).
"""
import os
import shutil

from PIL import Image

RAW = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "raw")
SRC_USER = os.path.expanduser("~/Downloads/Pouring Batter into Cake Pan.png")
Y1 = 847


def main():
    ref = os.path.join(RAW, "ref-pour.png")
    if not os.path.exists(ref):
        shutil.copyfile(SRC_USER, ref)
        print("copied reference -> %s" % ref)
    im = Image.open(ref).convert("RGB")
    w, h = im.size
    im.crop((0, 0, w, Y1)).save(os.path.join(RAW, "gen-pour.png"))
    im.crop((0, Y1, w, h)).save(os.path.join(RAW, "gen-pan.png"))
    print("gen-pour.png rows 0..%d, gen-pan.png rows %d..%d (%dx%d)"
          % (Y1 - 1, Y1, h - 1, w, h))


if __name__ == "__main__":
    main()
