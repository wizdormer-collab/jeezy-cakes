#!/usr/bin/env python3
"""Stage 1 (resumable): search + download + cut the story-2 rework picks.
All state lives under qa/rework/ (survives restarts). Skip-if-exists everywhere.
"""
import json
import os
import sys
import urllib.parse
import urllib.request

ROOT = "/home/wizdormer/Projects/jeezy-cakes/qa/rework"
CUT = os.path.join(ROOT, "cut")
OK_LIC = {"cc0", "pdm", "by"}
UA = {"User-Agent": "jeezy-cakes-build/1.0"}
os.makedirs(CUT, exist_ok=True)

QUERIES = {
    "cand-story2.json": {
        "creams": ["whipped cream", "whipped cream swirl", "buttercream swirl",
                   "piped whipped cream", "cream swirl white background",
                   "meringue peaks", "strawberry cream swirl", "chocolate whipped cream"],
        "bowl": ["glass mixing bowl", "glass bowl", "mixing bowl",
                 "glass bowl white background", "clear glass bowl", "bowl kitchen glass"],
        "stream": ["pouring cream", "pouring milk", "pouring batter", "milk pour",
                   "honey pour", "pouring liquid white background", "batter pouring bowl"],
    },
    "cand-story3.json": {
        "creams3": ["pink frosting swirl", "strawberry whipped cream", "buttercream rosette",
                    "cream dollop white background", "piped cream white background",
                    "whipped cream isolated", "chocolate frosting swirl"],
        "stream3": ["pouring cream black background", "milk splash black background",
                    "cream pour isolated", "pouring white liquid black background",
                    "milk stream black background", "pouring cream bowl"],
    },
}


def search(q, n=12):
    url = ("https://api.openverse.org/v1/images/?q=" + urllib.parse.quote(q) +
           f"&page_size={n}&mature=false&license_type=commercial")
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r).get("results", [])


def do_search():
    for jpath, groups in QUERIES.items():
        full = os.path.join(ROOT, jpath)
        if os.path.exists(full):
            print("search exists:", jpath, flush=True)
            continue
        out = {}
        for slot, qs in groups.items():
            out[slot] = {}
            for q in qs:
                try:
                    rows = []
                    for i in search(q):
                        lic = (i.get("license") or "").lower()
                        if lic in OK_LIC:
                            rows.append({"t": (i.get("title") or "")[:70],
                                         "u": i.get("url"), "lic": lic,
                                         "cr": (i.get("creator") or "")[:30],
                                         "page": i.get("foreign_landing_url"),
                                         "src": i.get("source")})
                    out[slot][q] = rows
                    print(f"  {slot}/{q}: {len(rows)}", flush=True)
                except Exception as e:
                    out[slot][q] = [{"t": "ERR " + str(e)}]
                    print(f"  {slot}/{q}: ERR {e}", flush=True)
        json.dump(out, open(full, "w"), indent=1)
        print("saved", jpath, flush=True)


def do_download():
    for jpath in QUERIES:
        data = json.load(open(os.path.join(ROOT, jpath)))
        outdir = os.path.join(ROOT, jpath.replace(".json", ""))
        os.makedirs(outdir, exist_ok=True)
        man_path = os.path.join(outdir, "manifest.json")
        man = json.load(open(man_path)) if os.path.exists(man_path) else {}
        new = 0
        for slot, qs in data.items():
            n = 0
            for q, rows in qs.items():
                for item in rows:
                    url = item.get("u")
                    if not url or str(item.get("t", "")).startswith("ERR"):
                        continue
                    if (item.get("lic") or "").lower() not in OK_LIC:
                        continue
                    name = f"{slot}-{n:02d}.jpg"
                    n += 1
                    path = os.path.join(outdir, name)
                    if os.path.exists(path):
                        continue
                    try:
                        req = urllib.request.Request(
                            url, headers={"User-Agent": "Mozilla/5.0 " + UA["User-Agent"]})
                        with urllib.request.urlopen(req, timeout=25) as r:
                            b = r.read()
                        open(path, "wb").write(b)
                        man[name] = {"slot": slot, "q": q, "title": item.get("t"),
                                     "creator": item.get("cr"), "license": item.get("lic"),
                                     "page": item.get("page"), "url": url,
                                     "src": item.get("src")}
                        new += 1
                    except Exception as e:
                        print(f"  ERR {name}: {e}", flush=True)
        json.dump(man, open(man_path, "w"), indent=1)
        print(f"download {jpath}: {new} new, {len(man)} total", flush=True)


def do_cut():
    import numpy as np
    from PIL import Image
    from rembg import remove, new_session

    D2 = os.path.join(ROOT, "cand-story2")
    D3 = os.path.join(ROOT, "cand-story3")
    JOBS = [
        ("cream_peak",   os.path.join(D2, "creams-34.jpg"),  None, "isnet"),
        ("cream_peak2",  os.path.join(D2, "creams-36.jpg"),  None, "isnet"),
        ("cream_tex",    os.path.join(D3, "creams3-06.jpg"), None, "isnet"),
        ("cream_ros",    os.path.join(D3, "creams3-17.jpg"), None, "u2net"),
        ("cream_pile",   os.path.join(D3, "creams3-24.jpg"), None, "u2net"),
        ("bowl_glass",   os.path.join(D2, "bowl-20.jpg"),    None, "u2net"),
        ("cream_swirl",  os.path.join(D2, "creams-11.jpg"),  (30, 380, 430, 768), "u2net"),
    ]
    # pour_stream: pure luminance key (rembg fails on white-on-light; this uses
    # stream-17's black background) — see preview banners in qa/rework/
    ps = os.path.join(CUT, "pour_stream.png")
    if not os.path.exists(ps):
        src = Image.open(os.path.join(D2, "stream-17.jpg")).convert("RGB")
        crop = src.crop((220, 90, 410, 500))
        a = np.asarray(crop).astype(np.float32)
        H, W = a.shape[:2]
        L = a.mean(axis=2)
        alpha = np.clip((L - 175) / 55.0, 0, 1)
        yy, xx = np.mgrid[0:H, 0:W]
        c = 110 - 65.0 * (yy / H)                    # stream centre drift
        keep = np.where(yy >= 140, np.abs(xx - c) <= 48, True)
        keep &= (yy <= 305)                          # cut coffee/foam below
        alpha = alpha * keep
        alpha[(yy >= 156) & (yy <= 186) & (xx <= 72)] = 0   # glass-rim dash
        from scipy import ndimage
        lab, n = ndimage.label(alpha > 0.15)
        if n:
            sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1))
            alpha = np.where(lab == 1 + int(np.argmax(sizes)), alpha, 0)
        out = Image.fromarray(np.dstack([a, alpha * 255]).astype(np.uint8))
        out.save(ps)
        print(f"ok pour_stream   thresh {out.size} bbox={out.getchannel('A').getbbox()}",
              flush=True)

    sessions = {"isnet": new_session("isnet-general-use"),
                "u2net": new_session("u2net")}
    for name, src, crop, model in JOBS:
        dst = os.path.join(CUT, name + ".png")
        if os.path.exists(dst):
            print("skip", name, flush=True)
            continue
        try:
            im = Image.open(src).convert("RGB")
            if crop:
                im = im.crop(crop)
            if max(im.size) > 1400:
                im.thumbnail((1400, 1400), Image.LANCZOS)
            out = remove(im, session=sessions[model])
            if name == "cream_ros":                  # mask "Happy Birthday" label
                arr = np.array(out)
                h, w = arr.shape[:2]
                arr[int(h * 0.72):, int(w * 0.80):, 3] = 0
                out = Image.fromarray(arr)
            out.save(dst)
            print(f"ok {name:14} {model:6} {out.size} "
                  f"bbox={out.getchannel('A').getbbox()}", flush=True)
        except Exception as e:
            print(f"ERR {name}: {e}", flush=True)


if __name__ == "__main__":
    print("== search ==", flush=True)
    do_search()
    print("== download ==", flush=True)
    do_download()
    print("== cut ==", flush=True)
    do_cut()
    print("STAGE1 DONE", flush=True)
