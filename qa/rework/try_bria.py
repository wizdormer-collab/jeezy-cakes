#!/usr/bin/env python3
"""Try bria-rmbg on the meringue-pink cuts; trim cream_ros label sliver."""
import numpy as np
from PIL import Image
from rembg import remove, new_session

session = new_session("bria-rmbg")
for name, src in [("cream_peak", "cand-story2/creams-34.jpg"),
                  ("cream_peak2", "cand-story2/creams-36.jpg")]:
    im = Image.open(src).convert("RGB")
    if max(im.size) > 1400:
        im.thumbnail((1400, 1400), Image.LANCZOS)
    out = remove(im, session=session)
    frac = (np.array(out)[..., 3] > 8).mean()
    print(f"{name} bria opaque={frac:.2f} bbox={out.getchannel('A').getbbox()}",
          flush=True)
    if frac > 0.15:
        out.save(f"cut/{name}.png")
        print("  saved", flush=True)

p = "cut/cream_ros.png"
a = np.array(Image.open(p).convert("RGBA"))
a[150:420, 970:, 3] = 0          # right-edge label remnant
ys, xs = np.where(a[..., 3] > 8)
a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
Image.fromarray(a).save(p)
print("cream_ros trimmed ->", a.shape[1], "x", a.shape[0], flush=True)
print("DONE", flush=True)
