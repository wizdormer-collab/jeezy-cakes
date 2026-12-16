#!/usr/bin/env python3
"""Jeezy Cakes v2 - prepare raw collage assets (spec section 1.1).

Reads raw/ (dunes.png, fruit.png, ingr.png, kit.png, cakes.png),
white-keys every sheet, splits it into individual cut-outs and writes
transparent WebP files into images/ plus images/assets.json.

  pip install pillow numpy

Sheet layouts (spec section 1):
  ingr: top row    -> i_flour, i_egg, i_butter, i_sugar
        bottom row -> i_cocoa, i_vanilla
  kit:  top row    -> bowl, bowlf, whisk
        bottom row -> pour, pan
  cakes: top row    -> cake_l, cake_m, cake_r
         middle row -> top_l, top_m, top_r
         bottom row -> p_m (short plinth), p_l (tall plinth); p_r = copy of p_l

Solo overrides: raw/gen-pour.png / raw/gen-pan.png (generated art on
white) replace the kit sheet's pour/pan cut-outs when present.
"""
import json
import os
import sys
from collections import deque

import numpy as np
from PIL import Image

try:                      # fast connected components
    from scipy import ndimage as _ndi
except ImportError:       # pure-python BFS fallback
    _ndi = None

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, "raw")
OUT = os.path.join(ROOT, "images")

# aspect (h/w) fallbacks so the page still lays out if a raw file is missing
FALLBACK = {
    "dunes": 0.464115, "fruit_l": 0.9, "fruit_r": 0.9,
    "i_flour": 1.0, "i_egg": 1.0, "i_butter": 0.7, "i_sugar": 1.0,
    "i_cocoa": 1.0, "i_vanilla": 0.5,
    "bowl": 0.74, "bowlf": 0.74, "whisk": 2.2, "pour": 1.232, "pan": 0.624,
    "cake_l": 1.1, "cake_m": 1.15, "cake_r": 1.0,
    "top_l": 0.893, "top_m": 0.603, "top_r": 1.098,
    "p_m": 0.74, "p_l": 1.5, "p_r": 1.5,
}
FALLBACK_CREST = 0.6327   # measured crest of raw/dunes.png after bbox crop

SHEET_ROWS = {            # file -> [(row label, [names...]), ...]
    "ingr":  [["top", ["i_flour", "i_egg", "i_butter", "i_sugar"]],
              ["bot", ["i_cocoa", "i_vanilla"]]],
    "kit":   [["top", ["bowl", "bowlf", "whisk"]],
              ["bot", ["pour", "pan"]]],
    "cakes": [["top", ["cake_l", "cake_m", "cake_r"]],
              ["mid", ["top_l", "top_m", "top_r"]],
              ["bot", ["p_m", "p_l"]]],
}


# ---------------------------------------------------------------- white key
def key_white(im):
    """Spec 1.1 white key: alpha = clamp((m - 14)/46), un-mix the white."""
    if im.mode in ("RGBA", "LA"):
        arr = np.asarray(im).astype(np.float32)
        if arr[..., -1].min() < 255:            # real transparency: keep as-is
            rgb = arr[..., :3]
            return rgb, arr[..., -1] / 255.0
    rgb = np.asarray(im.convert("RGB")).astype(np.float32)
    m = np.maximum.reduce([255 - rgb[..., 0], 255 - rgb[..., 1],
                           255 - rgb[..., 2]])
    alpha = np.clip((m - 14) / 46.0, 0.0, 1.0)
    a3 = alpha[..., None]
    safe = np.where(a3 > 0, a3, 1.0)
    unmix = 255.0 - (255.0 - rgb) / safe        # un-mix white where partial
    rgb = np.where((a3 > 0) & (a3 < 1), unmix, rgb)
    return np.clip(rgb, 0, 255), alpha


# --------------------------------------------------------- connected pieces
def cc(mask):
    """4-connected components of mask -> (lab, n); 0 = background."""
    if _ndi is not None:
        return _ndi.label(mask)
    lab = np.zeros(mask.shape, np.int32)
    n = 0
    h, w = mask.shape
    for y in range(h):
        row = mask[y]
        for x in range(w):
            if row[x] and lab[y, x] == 0:
                n += 1
                q = deque([(y, x)])
                lab[y, x] = n
                while q:
                    cy, cx = q.popleft()
                    for ny, nx in ((cy-1, cx), (cy+1, cx),
                                   (cy, cx-1), (cy, cx+1)):
                        if 0 <= ny < h and 0 <= nx < w and \
                                mask[ny, nx] and lab[ny, nx] == 0:
                            lab[ny, nx] = n
                            q.append((ny, nx))
    return lab, n


def label(alpha):
    return cc((alpha * 255) > 8)


def pieces(alpha, lab, n):
    """-> list of dicts with bbox/area; drops specks, merges crumbs into the
    big piece whose bbox contains them (spec: ignore tiny specks)."""
    objs = _ndi.find_objects(lab) if _ndi is not None else None
    out = []
    for i in range(1, n + 1):
        if objs is not None:
            sl = objs[i - 1]
        else:
            ys, xs = np.nonzero(lab == i)
            sl = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
        area = int((lab[sl] == i).sum())
        out.append({"i": i, "y0": sl[0].start, "y1": sl[0].stop,
                    "x0": sl[1].start, "x1": sl[1].stop, "area": area})
    keep, small = [], []
    for p in out:
        if p["area"] < 400:
            continue                          # speck: drop
        if p["area"] < 4000:
            small.append(p)
        else:
            keep.append(p)
    for p in small:                           # crumb: merge into container
        host = None
        for q in keep:
            if q["x0"] <= p["x0"] and q["x1"] >= p["x1"] and \
               q["y0"] <= p["y0"] and q["y1"] >= p["y1"]:
                host = q
                break
        if host is None:
            best, bd = None, 1e18
            for q in keep:
                dx = max(0, max(q["x0"] - p["x1"], p["x0"] - q["x1"]))
                dy = max(0, max(q["y0"] - p["y1"], p["y0"] - q["y1"]))
                if dx + dy < bd:
                    bd, best = dx + dy, q
            host = best
        if host is not None:
            host["x0"] = min(host["x0"], p["x0"])
            host["x1"] = max(host["x1"], p["x1"])
            host["y0"] = min(host["y0"], p["y0"])
            host["y1"] = max(host["y1"], p["y1"])
            host["area"] += p["area"]
        else:
            keep.append(p)
    return keep


def row_groups(pieces_, k):
    """k-means on y-centres (rows are given by the spec), then left->right."""
    cy = np.array([(p["y0"] + p["y1"]) / 2 for p in pieces_], float)
    cent = np.quantile(cy, np.linspace(0.1, 0.9, k))
    for _ in range(24):
        d = np.abs(cy[:, None] - cent[None, :])
        g = d.argmin(1)
        for j in range(k):
            if (g == j).any():
                cent[j] = cy[g == j].mean()
    rows = [[] for _ in range(k)]
    for idx, g in enumerate(g):
        rows[g].append(pieces_[idx])
    for r in rows:
        r.sort(key=lambda p: p["x0"])
    return rows


# ------------------------------------------------------------------ outputs
# The spec's global white key (m = 255 - min channel, alpha = (m-14)/46)
# also eats pale *interior* pixels of solid objects - white sugar, marble
# plinths, frosting and fruit highlights - which leaves lacy cut-outs with
# the backdrop showing through the food. Enclosed transparent regions of a
# cut-out are filled back to opaque with their preserved photo colour;
# border-connected transparency (the removed background, soft silhouette
# edges) is untouched. Exempt: the pieces whose interior transparency IS
# the drawing - the glass bowl (spec 309: see-through), the bowl with
# batter (its empty glass above the batter line), the balloon whisk
# (its wire gaps), and the pour composite (reference photo bowl+stream:
# every enclosed hole of gen-pour.png is the bowl's glass, measured -
# 42k px at src y14-315, only 296 px of glass-edge highlight below,
# zero in the stream).
SEE_THROUGH = {"bowl", "bowlf", "whisk", "pour"}


def fill_holes(a8, name):
    """uint8 alpha crop -> same crop with enclosed holes set to 255."""
    if name in SEE_THROUGH:
        return a8
    mask = a8 < 127
    if not mask.any():
        return a8
    lab, n = cc(mask)
    if n == 0:
        return a8
    border = set(lab[0].tolist()) | set(lab[-1].tolist()) | \
             set(lab[:, 0].tolist()) | set(lab[:, -1].tolist())
    b = np.zeros(n + 1, bool)
    b[list(border)] = True          # 0 (outside the cut-out) is in there
    inner = mask & ~b[lab]          # enclosed transparent pixels only
    cnt = int(inner.sum())
    if not cnt:
        return a8
    print("  %-10s filled %d interior transparent px" % (name, cnt))
    a8 = a8.copy()
    a8[inner] = 255
    return a8


def save(name, rgb, alpha, box=None, flip=False):
    x0, y0, x1, y1 = box
    r = np.clip(rgb[y0:y1, x0:x1], 0, 255).astype(np.uint8)
    a = np.clip(alpha[y0:y1, x0:x1] * 255, 0, 255).astype(np.uint8)
    a = fill_holes(a, name)
    if flip:
        r = r[:, ::-1].copy()
        a = a[:, ::-1].copy()
    img = Image.fromarray(np.dstack([r, a]), "RGBA")
    path = os.path.join(OUT, name + ".webp")
    img.save(path, "WEBP", quality=90, method=6)
    w, h = img.size
    rec = {"w": w, "h": h, "aspect": round(h / w, 6)}
    print("  %-10s %4dx%-4d aspect %.3f" % (name, w, h, h / w))
    return rec


def trim_top(name, rgb, alpha, box):
    """The heart and crown ship on a wooden pick in the raw sheet. The
    reference draws its toppers pick-less, and the spec anchors the
    topper's *bottom edge* 5% into the cake - which only works if the
    cut-out ends at the decoration. Cut the pick off: the heart keeps
    every strongly-red row (the tip), the crown keeps every row at least
    100px wide (its base band). Cherries (top_r) have no pick."""
    if name not in ("top_l", "top_m"):
        return box
    x0, y0, x1, y1 = box
    sub = rgb[y0:y1, x0:x1]
    suba = alpha[y0:y1, x0:x1]
    if name == "top_l":
        r = sub[..., 0].astype(int)
        g = sub[..., 1].astype(int)
        strong = (r > 100) & ((r - g) > 90) & (suba > 0.04)
        rows = np.nonzero(strong.any(axis=1))[0]
        cut = int(rows.max()) + 1 if len(rows) else suba.shape[0]
    else:
        n = (suba > 0.04).sum(axis=1)
        wide = np.nonzero(n >= 100)[0]
        cut = int(wide.max()) + 1 if len(wide) else suba.shape[0]
    if 0 < cut < suba.shape[0]:
        print("  %-10s pick trimmed: %d -> %d rows" %
              (name, suba.shape[0], cut))
        y1 = y0 + cut
    return (x0, y0, x1, y1)


def warn(msg):
    print("[jeezy] " + msg, file=sys.stderr)


def placeholder(name):
    a = FALLBACK.get(name, 1.0)
    print("  %-10s PLACEHOLDER (raw file missing)" % name, file=sys.stderr)
    return {"placeholder": True, "w": 400, "h": int(400 * a),
            "aspect": a}


def main():
    os.makedirs(OUT, exist_ok=True)
    assets = {}

    # ---- dunes: full width + crest ------------------------------------
    p = os.path.join(RAW, "dunes.png")
    if os.path.exists(p):
        rgb, alpha = key_white(Image.open(p))
        lab, n = label(alpha)
        ps = pieces(alpha, lab, n)
        big = max(ps, key=lambda q: q["area"])
        box = (0, big["y0"], rgb.shape[1], big["y1"])   # full width
        # crest = topmost row where alpha > .5 across the middle 60 %
        w0 = int(rgb.shape[1] * 0.2)
        strip = alpha[:, w0:rgb.shape[1] - w0] > 0.5
        rows = np.nonzero(strip.all(axis=1))[0]
        rec = save("dunes", rgb, alpha, box)
        # crest as a fraction of the SAVED image (crop trimmed the sky above)
        c = (rows[0] - box[1]) / float(box[3] - box[1]) if len(rows) else 0.0
        rec["crest"] = round(min(1.0, max(0.0, c)), 6)
        assets["dunes"] = rec
        print("  dunes crest = %.4f" % rec["crest"])
    else:
        warn("raw/dunes.png missing - showing labelled placeholder")
        assets["dunes"] = placeholder("dunes")
        assets["dunes"]["crest"] = FALLBACK_CREST

    # ---- fruit: both corners show the SAME cluster (REPORT item 14) -----
    # The two hero strawberries must be identical in size: crop the left
    # 45 % of raw/fruit.png once and mirror it for the right corner
    # (same precedent as p_r). The old right-edge crop had a different
    # aspect (1.948 vs 1.912), so the clusters rendered 1.9 % apart.
    p = os.path.join(RAW, "fruit.png")
    if os.path.exists(p):
        rgb, alpha = key_white(Image.open(p))
        W = rgb.shape[1]
        sl = (0, int(W * 0.45))
        sub_a = alpha[:, sl[0]:sl[1]]
        ys, xs = np.nonzero(sub_a > 0.03)
        box = (sl[0] + xs.min(), ys.min(), sl[0] + xs.max() + 1,
               ys.max() + 1)
        assets["fruit_l"] = save("fruit_l", rgb, alpha, box)
        assets["fruit_r"] = save("fruit_r", rgb, alpha, box, flip=True)
    else:
        warn("raw/fruit.png missing - showing labelled placeholders")
        for name in ("fruit_l", "fruit_r"):
            assets[name] = placeholder(name)

    # ---- sheets: ingr / kit / cakes ------------------------------------
    for sheet, rows_spec in SHEET_ROWS.items():
        p = os.path.join(RAW, sheet + ".png")
        if not os.path.exists(p):
            warn("raw/%s.png missing - showing labelled placeholders" % sheet)
            for _, names in rows_spec:
                for name in names:
                    assets[name] = placeholder(name)
            continue
        rgb, alpha = key_white(Image.open(p))
        lab, n = label(alpha)
        ps = pieces(alpha, lab, n)
        k = len(rows_spec)
        if len(ps) < k:
            warn("raw/%s.png: found %d pieces, expected %d - check the sheet"
                 % (sheet, len(ps), k))
        rows = row_groups(ps, k) if len(ps) >= k else [[q] for q in ps]
        for (row_label, names), group in zip(rows_spec, rows):
            if len(group) != len(names):
                warn("raw/%s.png row '%s': %d pieces for %d names"
                     % (sheet, row_label, len(group), len(names)))
            for name, q in zip(names, group):
                box = trim_top(name, rgb, alpha,
                               (q["x0"], q["y0"], q["x1"], q["y1"]))
                assets[name] = save(name, rgb, alpha, box)
            for name in names[len(group):]:
                assets[name] = placeholder(name)

    # ---- solo overrides: generated replacements (raw/gen-<name>.png) ----
    # If raw/gen-pour.png / raw/gen-pan.png exist (freshly generated art),
    # they replace the sheet-derived cut-outs of the same name; the kit
    # sheet stays the fallback when a gen file is absent.
    for name, fn in (("pour", "gen-pour.png"), ("pan", "gen-pan.png")):
        p = os.path.join(RAW, fn)
        if not os.path.exists(p):
            continue
        rgb, alpha = key_white(Image.open(p))
        lab, n = label(alpha)
        ps = [q for q in pieces(alpha, lab, n) if q["area"] >= 1500]
        if not ps:
            warn("%s: no usable piece - keeping sheet cut-out" % fn)
            continue
        box = (min(q["x0"] for q in ps), min(q["y0"] for q in ps),
               max(q["x1"] for q in ps), max(q["y1"] for q in ps))
        assets[name] = save(name, rgb, alpha, box)
        print("  %-10s from %s (overrides kit sheet)" % (name, fn))

    # ---- p_r = mirrored copy of p_l ------------------------------------
    if "p_l" in assets and not assets["p_l"].get("placeholder"):
        src = Image.open(os.path.join(OUT, "p_l.webp"))
        src.transpose(Image.FLIP_LEFT_RIGHT).save(
            os.path.join(OUT, "p_r.webp"), "WEBP", quality=90, method=6)
        assets["p_r"] = dict(assets["p_l"])
        print("  %-10s copy of p_l (mirrored)" % "p_r")
    else:
        assets["p_r"] = placeholder("p_r")

    # ---- assets.json ---------------------------------------------------
    with open(os.path.join(OUT, "assets.json"), "w") as f:
        json.dump(assets, f, indent=1, sort_keys=True)
    print("wrote images/assets.json (%d entries)" % len(assets))
    missing = [k for k, v in assets.items() if v.get("placeholder")]
    if missing:
        warn("placeholders active for: " + ", ".join(sorted(missing)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
