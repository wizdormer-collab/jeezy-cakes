# Jeezy Cakes — scroll-story one-pager (v2)

**Live:** https://wizdormer-collab.github.io/jeezy-cakes/ (GitHub Pages)

A single-page site for Jeezy Cakes (Nigerian cake business): a fixed
**scroll-story stage** with 8 states (dunes hero → ingredient grid →
gather → glass bowl over BAKES → whisk → pour/tin → three-cake
line-up), followed by the normal content sections (baker, menu, flavours,
custom orders, ordering steps, gallery, testimonials, FAQ, contact).

Plain HTML/CSS/JS — no build step, no framework, no GSAP, **no Lenis**:
native scroll + the reference engine's own frame lerp and settle
(`Pd += (Pt−Pd)·0.14`; after the wheel idles 140 ms the story settles to
the nearest state, 12 % threshold, `ease = sin(t·π/2)`). The page makes
**zero external requests**. Fonts (Italiana 400, Quicksand 500/600) are
self-hosted woff2 with `font-display: swap`.

## Run it

```bash
python3 -m http.server 8137
# then open http://127.0.0.1:8137/index.html
```

A server is required for `images/assets.json` to load (opening via
`file://` falls back to built-in placeholder aspects and still works).

## The scroll story

`#track` is `7·stepPx + vh` tall (`stepPx = max(320, vh)`); `#stage` is a
`position: sticky` viewport-height stage inside it. Scroll progress is

```
P = clamp((scrollY − trackTop) / stepPx, 0, 7)   // 8 states, P = 0…7
```

Every frame the engine lerps each layer's (x, y, w, r, o) between
`state[floor(P)]` and `state[floor(P)+1]` and writes a single
`transform: translate3d(…) …` (layers are only ever moved with
transforms). After the wheel/finger idles 140 ms the story *settles* to
the nearest state (12 % threshold, `ease = sin(t·π/2)`), unless P ≥ 7 —
from there the page scrolls normally into the content.

States: **0** hero dunes · **1** ingredient grid · **2** gather ·
**3** glass bowl over BAKES · **4** whisk / batter · **5** pour → cake
tin · **6** three-cake line-up rises · **7** product line-up + wordmark +
WhatsApp CTA. State ids, windows and z-order follow the reference
engine (`reference/jeezy-cakes-site.html`); the art is the v2 package's
photographic cut-outs (see `CREDITS.md`).

Layout is reference-driven: everything is positioned in "frame units" of
a 1440×900 (desktop) or 390×844 (phone) design frame scaled into the
viewport like `object-fit: contain`, with a horizontal `spread` on
phones. State geometry lives in `compute()` in `js/script.js`.

Keyboard: ↑/↓/PgUp/PgDn/Space step, Home/End jump — only while the
story is on screen. `prefers-reduced-motion` skips the load fade and
settle tweens (instant snaps) and shows content sections immediately,
while keeping the scroll-scrub.

## Files

| Path | Purpose |
|---|---|
| `index.html` | Head + failsafe, nav, the 8-state stage DOM (reference z-order), all content sections, footer |
| `css/styles.css` | `@font-face`, tokens, nav, stage/layers, `.L .ph` placeholder style, `.is-pourfb` pour fallback, content sections, reveal motion, reduced-motion overrides |
| `js/script.js` | Reference engine port: frame metrics, `compute()` (8 states + windows), asset loader (FALLBACK aspects, placeholder, pour fallback), renderer, rAF loop, settle/keys/resize, content wiring, QA hooks |
| `fonts/` | Italiana 400 + Quicksand 500/600 (SIL OFL) |
| `images/` | Stage cut-outs + content photos + `assets.json` + the logo pair (`logo-mark.png` nav mark, `mark.webp` finale wordmark — REPORT item 14) + `grain.png` film-grain tile (item 22) |
| `raw/` | The 5 source sheets (`dunes`, `fruit`, `ingr`, `kit`, `cakes`) + `ref-pour.png` (the owner-supplied state-5 reference photo) + `brand-flier.jpg` (the owner's brand flier the logo was cropped from) |
| `reference/jeezy-cakes-site.html` | Tested reference implementation the engine was ported from |
| `tools/prepare_assets.py` | Cuts `raw/` → transparent WebP cut-outs + `images/assets.json` |
| `tools/split_ref.py` | Cuts `raw/ref-pour.png` at row 847 → `raw/gen-pour.png` + `raw/gen-pan.png` (the state-5 composite, REPORT item 13) |
| `tools/crop_logo.py` | Crops `images/logo-mark.png` + `images/mark.webp` from `raw/brand-flier.jpg` (REPORT item 14) |
| `tools/make_grain.py` | Bakes `images/grain.png`, the 128px film-grain tile behind the `#grain` overlay (REPORT item 22) |
| `qa/` | Playwright QA: `shoot-v2.js` (24 screenshots), `shoot-focus.js` (pour-round focus shots), `qa-suite-v2.js` (29 checks), `qa-polish.js` (28 polish-round checks, REPORT item 22), probes |
| `REPORT.md` | Spec §8 final report: every file changed, every adjusted value, screenshots |
| `CREDITS.md` | Photo and font credits |

## Images and placeholders (spec §1.1)

The page never hotlinks and never draws cakes/ingredients with CSS or
SVG. Stage visuals come from `images/*.webp`, described by
`images/assets.json` (width, height, aspect, dune crest). All 23 stage
cut-outs are **real photographs** — 21 from the v2 package's `raw/`
sheets (the two hero strawberry clusters are one crop shown twice, the
right one mirrored so both corners match exactly — REPORT item 14),
plus `pour`/`pan`, the two halves of the owner-supplied
reference photo (`raw/ref-pour.png`). The logo pair
(`logo-mark.png`, `mark.webp`) is cropped from the owner's brand flier
(`raw/brand-flier.jpg`) and loaded directly, not via `assets.json`.
If any file is ever missing, it renders as a labelled placeholder
(`.L .ph`, the filename as its label) and `console.warn`s the missing
filename — the page is never blank. A missing `pour` file falls back to
a rounded vertical bar with a warm cream-yellow gradient
(`.L.is-pourfb`).

**To regenerate the cut-outs:** the source sheets live in `raw/`; run

```bash
pip install pillow numpy scipy
python3 tools/prepare_assets.py
```

The script applies the spec's white key (alpha from `m`, un-mix the
white), splits each sheet into pieces, trims the picks off the heart and
crown toppers, fills enclosed interior transparency on solid-food
cut-outs (glass bowl, bowl-with-batter, whisk and the `pour` piece are
exempt so the glass stays see-through), measures the dune crest, and
writes WebP + `assets.json`. Aspects are whatever the cut-outs measure
(recorded in `assets.json`); the page scales each layer by width. To
rebuild the state-5 composite first run `python3 tools/split_ref.py`
(cuts `raw/ref-pour.png` at row 847 into the `gen-pour`/`gen-pan`
overrides the pipeline picks up), and run `python3 tools/crop_logo.py`
to refresh the nav/finale logo pair from `raw/brand-flier.jpg`.

**Content photos** (menu, gallery, mascot) are plain `<img>` files in
`images/` — see `CREDITS.md` for sources and how to swap them.

## Preview / distribution

```bash
cd .. && zip -r dist/jeezy-cakes-v2.zip jeezy-cakes \
  -x 'jeezy-cakes/qa/*' 'jeezy-cakes/dist/*' 'jeezy-cakes/vendor/*'
```

(`dist/jeezy-cakes-v2.zip` — the site files. `build-preview.py` and the
`dist/*` zips from v1 are kept as history only.)

## QA

Run from `qa/` (the harness needs `qa/node_modules`):

```bash
node shoot-v2.js      # 24 screenshots: desk+port × P = 0…7 + 3.5/4.5/5.5
node qa-suite-v2.js   # 29 checks: images, console, network, state-7
                      # overlaps, off-screen products, overflow across
                      # 7 sizes, reduced motion, placeholder + pour fb
node qa-polish.js     # 28 checks: polish round (item 22) — drip,
                      # grain A/B, entrance, stickers, sticky bar,
                      # confetti, rail, skip/replay, magnetic, parallax,
                      # bounce; runs alongside (not inside) the 29
```

Latest run: **29/29 + 28/28 passed**, console clean, zero external
requests, screenshots in `qa/shots/v2-*.png` (see `REPORT.md`).
