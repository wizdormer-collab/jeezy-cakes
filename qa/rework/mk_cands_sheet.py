#!/usr/bin/env python3
"""Contact sheet of all pour/stream candidates -> review/cands-q4v7.png"""
import glob
import os

from PIL import Image, ImageDraw

BASE = os.path.dirname(os.path.abspath(__file__))
files = sorted(glob.glob(os.path.join(BASE, "cand-story2", "stream-*.jpg"))) + \
        sorted(glob.glob(os.path.join(BASE, "cand-story3", "stream3-*.jpg")))
TW, TH, COLS = 150, 150, 9
rows = (len(files) + COLS - 1) // COLS
sheet = Image.new("RGB", (COLS * TW + 10, rows * (TH + 18) + 70), "#111827")
d = ImageDraw.Draw(sheet)
d.rectangle([0, 0, sheet.width, 64], fill="#7c2d12")
d.text((14, 12), "STREAM CANDIDATES q4v7 - 10-DEC-26 - %d files" % len(files),
       fill="#fed7aa")
d.text((14, 38), "row-major, label = filename tail", fill="#fdba74")
for i, f in enumerate(files):
    im = Image.open(f).convert("RGB")
    im.thumbnail((TW, TH))
    x = (i % COLS) * TW + 5
    y = (i // COLS) * (TH + 18) + 70
    sheet.paste(im, (x, y))
    d.text((x + 2, y + TH + 2),
           os.path.basename(f).replace(".jpg", "").replace("stream", ""),
           fill="#fde68a")
out = os.path.join(BASE, "review", "cands-q4v7.png")
sheet.save(out)
print("saved", out, sheet.size, len(files), "files")
