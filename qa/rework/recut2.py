#!/usr/bin/env python3
"""Stage-2 recut (story rework polish):

1. bowl_glass: BINARY black-key — flat_key re-derives alpha from backdrop
   distance only, so opaque black studio background inside the glass survives
   as black blobs. Kill every dark pixel (max-channel < THR) -> the flat
   backdrop shows through -> flat_key removes it. Must be binary: partial
   alphas get composited over the backdrop and stolen back by flat_key.
2. pour_stream: re-crop stream-17 between pitcher spout and glass rim /
   splash star (which read as a hook + kink in the shots), kill the back-rim
   segment, fade the tail.

Backups keep the previous cuts (*.pre2.png).
Run:  python3 recut2.py     (from qa/rework)
"""
import os

import numpy as np
from PIL import Image, ImageFilter

BASE = os.path.dirname(os.path.abspath(__file__))
CUT = os.path.join(BASE, "cut")
CAND = os.path.join(BASE, "cand-story2")

BOWL_THR = 45          # max-channel below this = black studio bg


def backup(name):
    src = os.path.join(CUT, name + ".png")
    dst = os.path.join(CUT, name + ".pre2.png")
    if not os.path.exists(dst):
        Image.open(src).save(dst)
        print(f"  backed up {name} -> {os.path.basename(dst)}")
    return Image.open(dst).convert("RGBA") if os.path.exists(dst) else None


def recut_bowl():
    prev = backup("bowl_glass")
    im = prev if prev else Image.open(os.path.join(CUT, "bowl_glass.png"))
    im = im.convert("RGBA")
    a = np.array(im)
    mx = a[..., :3].max(axis=-1).astype(np.int32)
    solid = a[..., 3] > 128
    dark = (mx < BOWL_THR) & solid
    print(f"  bowl: {im.size} solid={solid.mean():.2f} "
          f"dark-kill={dark.mean():.2f} of frame")
    a[..., 3] = np.where(dark, 0, a[..., 3])
    out = Image.fromarray(a)
    out.save(os.path.join(CUT, "bowl_glass.png"))
    # diagnostics: coverage + row-width profile after key
    al = np.array(out)[..., 3]
    rows = (al > 32).sum(axis=1)
    nz = np.nonzero(rows)[0]
    h = out.size[1]
    prof = [int(rows[int(h * f)]) for f in (0.05, 0.25, 0.5, 0.75, 0.95)]
    print(f"  bowl after: coverage={(al > 32).mean():.2f} "
          f"bbox rows {nz.min()}..{nz.max()} profile {prof}")


def recut_stream():
    prev = backup("pour_stream")
    orig = Image.open(os.path.join(CAND, "stream-17.jpg")).convert("RGB")
    print(f"  stream orig {orig.size}")

    # diagnostics on the ORIGINAL: where are pitcher / rim / splash?
    o = np.array(orig).astype(np.int32)
    L = (0.299 * o[..., 0] + 0.587 * o[..., 1] + 0.114 * o[..., 2])
    bright = L > 175
    counts = bright.sum(axis=1)
    # report rows in the candidate range with wide bright spans (rim lines)
    wide = [(y, int(counts[y])) for y in range(140, 340, 10)]
    print("  bright-count by row:", wide)

    # planned crop: below pitcher (~y155), above rim/splash (~y300)
    x0, y0, x1, y1 = 220, 150, 410, 300
    c = orig.crop((x0, y0, x1, y1))
    ca = np.array(c).astype(np.float32)
    cl = 0.299 * ca[..., 0] + 0.587 * ca[..., 1] + 0.114 * ca[..., 2]
    alpha = np.clip((cl - 175) / 55.0, 0, 1)

    # crop starts below the pitcher spout: rows 0+ are clean ribbon
    # (verified: bright runs at y150-170 are the ribbon itself)

    # rim band: the glass rim line (orig y250-280) crosses the ribbon at
    # rows 109..128 only - rows 86..108 and 129..136 are ribbon-only.
    # The ribbon's true edges at the clean brackets lean smoothly
    # (row104: 86..105 -> row129: 81..93), so interpolate them across the
    # band with a 1px margin and kill everything outside: every rim segment
    # (which reaches cols 7..65 left and ~114 right) dies, the ribbon - even
    # where it merges with the glare - is never cut.
    def ribbon_run(rr, thr=0.5):
        xs = np.where(alpha[rr] > thr)[0]
        if not len(xs):
            return None
        runs, s, prev = [], xs[0], xs[0]
        for x in xs[1:]:
            if x != prev + 1:
                runs.append((s, prev))
                s = x
            prev = x
        runs.append((s, prev))
        return max(runs, key=lambda ab: ab[1] - ab[0])

    e104, e129 = ribbon_run(104), ribbon_run(129)
    if e104 and e129:
        for r in range(109, 129):
            t = (r - 104) / 25.0
            lo = int(round((1 - t) * e104[0] + t * e129[0])) - 1
            hi = int(round((1 - t) * e104[1] + t * e129[1])) + 1
            keep = np.zeros(alpha.shape[1])
            keep[max(0, lo):min(alpha.shape[1], hi + 1)] = 1
            alpha[r] *= keep
        print(f"  rim band rows 109..128 windowed from clean brackets "
              f"{e104} / {e129}")
    else:
        print("  rim band: bracket run not found - band left as keyed")

    # firm up the ribbon: the luminance key leaves the core at ~0.8 alpha,
    # which tints pink over the red field. Lift the core to solid, keep the
    # edge falloff soft.
    alpha = np.clip((alpha - 0.15) / 0.6, 0, 1)

    # natural fade on the free tail
    for r in range(138, 150):
        alpha[r] *= (149 - r) / 12.0

    # row-wise envelope: keep only the strong ribbon run (+3px halo) per row;
    # kills faint wide rim glare without touching the ribbon itself
    for r in range(alpha.shape[0]):
        strong = np.where(alpha[r] > 0.5)[0]
        if not len(strong):
            continue
        lo = max(0, strong.min() - 3)
        hi = min(alpha.shape[1] - 1, strong.max() + 3)
        keep = np.zeros(alpha.shape[1])
        keep[lo:hi + 1] = 1
        alpha[r] *= keep

    # keep only the largest connected blob (the ribbon) - drops stray glass
    # highlight specks that survive the luminance key
    from collections import deque
    vis = np.zeros(alpha.shape, dtype=bool)
    counts = (alpha > 0.32).sum(axis=1)
    if counts.max() > 0:
        r = int(np.argmax(counts))          # ribbon-densest row, not a speck
        row = alpha[r] > 0.32
        # seed = brightest pixel of the LONGEST contiguous run (the ribbon
        # core; median-of-all-cols can land on a marginal edge island)
        runs, i = [], 0
        while i < len(row):
            if row[i]:
                j = i
                while j + 1 < len(row) and row[j + 1]:
                    j += 1
                runs.append((i, j))
                i = j + 1
            else:
                i += 1
        if runs:
            aa, bb = max(runs, key=lambda ab: ab[1] - ab[0])
            seg = alpha[r, aa:bb + 1]
            s = (r, aa + int(np.argmax(seg)))
            vis[s] = True
            q = deque([s])
            while q:
                y, x = q.popleft()
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = y + dy, x + dx
                    if (0 <= ny < alpha.shape[0] and 0 <= nx < alpha.shape[1]
                            and not vis[ny, nx] and alpha[ny, nx] > 0.15):
                        vis[ny, nx] = True
                        q.append((ny, nx))
        dropped = int(((alpha > 0) & ~vis).sum())
        alpha[~vis] = 0
        print(f"  component filter: seed {s}, flood {int(vis.sum())} px, "
              f"dropped {dropped} px outside ribbon")

    out = np.dstack([ca.astype(np.uint8),
                     (alpha * 255).astype(np.uint8)])
    im = Image.fromarray(out, "RGBA")
    bbox = im.getchannel("A").getbbox()
    im = im.crop(bbox)
    im.save(os.path.join(CUT, "pour_stream.png"))
    al = np.array(im)[..., 3]
    rows = (al > 32).sum(axis=1)
    print(f"  stream after: {im.size} coverage={(al > 32).mean():.2f} "
          f"row-width profile "
          f"{[int(rows[int(im.size[1] * f)]) for f in (0.05, 0.3, 0.6, 0.9)]}")


if __name__ == "__main__":
    recut_bowl()
    recut_stream()
    print("recut2 done")
