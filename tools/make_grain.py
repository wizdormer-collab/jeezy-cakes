#!/usr/bin/env python3
"""Generate images/grain.png — the film-grain tile for the fixed grain
overlay (REPORT item 22, polish round: B1 grain overlay).

128x128 RGBA, pure black with per-pixel random alpha, so the CSS layer
(#grain, opacity ~.05) darkens each pixel by a random 0-12 % — a fine,
static, deterministic film grain. No external requests: the tile ships
in images/ and is referenced from css/styles.css as a background-image.
"""
import os
import random

from PIL import Image

W = H = 128
SEED = 20261217          # deterministic: same tile every build
OUT = os.path.join(os.path.dirname(__file__), '..', 'images', 'grain.png')


def main():
    random.seed(SEED)
    img = Image.new('RGBA', (W, H))
    px = img.load()
    for y in range(H):
        for x in range(W):
            px[x, y] = (0, 0, 0, random.randrange(256))
    img.save(OUT, 'PNG', optimize=True)
    size = os.path.getsize(OUT)
    print('wrote %s (%dx%d, %d bytes)' % (OUT, W, H, size))


if __name__ == '__main__':
    main()
