# Jeezy Cakes v2 — scroll-story homepage: final report (spec §8)

Date: 2026-12-14 · Spec: `Jeezy cakes v2/jeezy-cakes-build-prompt-v2 .md`
(the package copy — authoritative over the Downloads copy; see §A) ·
Reference engine: `reference/jeezy-cakes-site.html` ·
Build: `index.html` + `css/styles.css` + `js/script.js` + self-hosted
fonts, zero external requests ·
QA: Playwright/Chromium (`/usr/bin/chromium`, `reducedMotion:
'no-preference'`) at 1440×900 and 390×844, plus 320×568, 768×1024,
844×390, 1920×1080, 2560×1440.

## Status

All spec §8 checks pass at both viewports, the console is clean, and
every stage visual is a real `<img>` cut-out from `images/` — no SVG or
CSS-drawn food, no hotlinking, no placeholders on screen.

| Check | Result |
|---|---|
| `qa/qa-suite-v2.js` — 29/29 (below) | PASS |
| A1 all 30 `<img>` load (`naturalWidth > 0`) | PASS |
| A2 console clean (no errors/warnings) · A3 zero external requests | PASS / PASS |
| A4 Order-now → `wa.me/2349136082194` | PASS |
| B1/B2 state 7: wordmark/tagline/CTA clear of nav, cakes, toppers, plinths, each other (DESK + PORT) | PASS (crown clears phone by 37 px) |
| C1 no cake/topper/plinth on screen at P = 0…5, both viewports (§310) | PASS |
| D1 no horizontal overflow @ 320×568, 390×844, 844×390, 768×1024, 1440×900, 1920×1080, 2560×1440 (§312) | PASS |
| E1 reduced motion: stage + headline visible, content sections immediate, no errors | PASS |
| F1 missing `i_flour` → labelled `.L .ph` placeholder + `console.warn`; F2 missing `pour` → `.is-pourfb` gradient bar (§1.1) | PASS / PASS |
| shoot — 24 shots, console clean, external requests none | PASS |
| §307 hero: headline line 1 100 % visible, lower line behind the crest — DESK buried 43 %, PORT 28 % | PASS |
| §308 grid: 3 columns DESK, 2 × 3 PORT | PASS (ink clusters 82–411 / 611–811 / 994–1261 DESK; 23–173 / 220–366 PORT) |
| §309 bowl see-through + whisk swing + pour growth | PASS (bowl/bowlf/whisk alpha kept; P = 3 bowl op 1, P = 4.5→5 pour rect grows) |
| §311 wordmark/CTA overlaps | PASS (state-7 rect matrix, both viewports) |
| §313 network: everything local | PASS (`v2-external.log` = none — see §C.3) |
| Consecutive-shot distinctness (changed px per spec P-pair) | PASS (min 147 341 DESK / 49 077 PORT) |
| `node --check js/script.js` | PASS |

## Screenshots (attached)

`qa/shots/v2-{desk,port}-p{0,0_5,1,2,3,3_5,4,4_5,5,5_5,6,7}.png` —
24 shots, both viewports, P = 0…7 plus the fractional states 3.5 / 4.5 /
5.5, captured race-free (waits for `document.fonts.ready` and the load
fade to reach opacity 1) against the final build.

## Every file created or changed

**Created (v2 build)**

| File | What |
|---|---|
| `index.html` | page: story stage + reference content sections, local `@font-face`, QA hooks, no SVG symbols |
| `css/styles.css` | reference stylesheet ported + font-face, `.L img`/`.D img`, scoped `.L .ph` placeholder, `.L.is-pourfb` pour bar, reduced-motion fallbacks |
| `js/script.js` | reference engine ported (`compute()` 8 states/windows, windowed lerp, whisk wobble, settle), asset loader with FALLBACK aspects + placeholder + pour fallback, QA hooks (`__JC_OK/__JC_P/__JC_GOTO/__JC_HILL/__LY` …) |
| `tools/prepare_assets.py` | asset pipeline: spec §1.1 white key → sheet split → bbox crop → pick trim → interior hole fill → `images/assets.json` (23 entries, `dunes.crest = 0.632732`) |
| `images/*.webp` (23) + `images/assets.json` | generated stage cut-outs |
| `fonts/italiana-400.woff2`, `fonts/quicksand-500.woff2`, `fonts/quicksand-600.woff2` | self-hosted (no CDN) |
| `raw/*.png` (5), `reference/jeezy-cakes-site.html` | source inputs copied from the v2 package (`raw/funnel.png` is a v1 leftover the pipeline ignores — not in `SHEET_ROWS`) |
| `qa/shoot-v2.js`, `qa/qa-suite-v2.js`, `qa/probe-v2.js`, `qa/sweep-hill.js` | QA: screenshots, 29-check suite, geometry probes, hill sweep |
| `qa/shots/v2-*.png` (24) + `v2-console.log`, `v2-external.log` | evidence |

**Changed (from the v1 build)**

| File | What |
|---|---|
| `REPORT.md` | rewritten for v2 (this document) |
| `README.md` | v2 run/QA notes; Lenis paragraph replaced with the native-scroll/settle description |
| `CREDITS.md` | v2 provenance note (stage art now the package's `raw/`; content photos/fonts unchanged) |
| `dist/jeezy-cakes-v2.zip` | v2 deliverable (site files); v1 zips kept as history |

**Inert / left as-is:** `vendor/lenis-1.1.13.min.js`, `build-preview.py`,
`qa/*` v1 scripts and shots, `dist/*v1*` — unreferenced by the v2 page.
`images/funnel.webp`, `images/drop.webp` and `images/featured-*.webp`
are unreferenced v1 leftovers (no `<img>` points at them; the v2
pipeline does not produce them) — left in place, harmless.

## Every value adjusted from the prompt

### A. Authority / interpretation

1. **Package prompt beats the Downloads copy** (2 deltas: the added
   reference-implementation paragraph; content sections source = the
   reference's markup/styles/script).
2. **Reference numbers are authoritative (§15)** — frame/scale maths,
   `compute()` windows, whisk wobble, settle, nav, content sections,
   layer ids (`cocoa`, `lb_cocoa`, `plinth_l`, `pour`, `bowl`, `bowlf`,
   `whisk`, `pan`, `fl_l`, `btn`, `phone`, …), z-order. The one §15
   exception is honoured: the reference's `INS` topper inset is **not**
   used (real cut-outs are cropped to their edges).
3. **`aspect` in `assets.json` = h/w.**
4. **Content sections reuse the reference** but food tiles are real
   photos (`gallery-1..6.webp`, `mascot-chef.jpg`) instead of drawn
   SVGs; `Kind words` added (the reference lacks it).

### B. Values eye-adjusted (spec line 20)

5. **Hill line: spec 380 DESK / 338 PORT → 674 DESK / 610 PORT.**
   Those numbers were tuned for the reference's dune photo; our
   `dunes.png` has tall white peaks that swallowed the whole headline
   at 380 (measured ≈ 1 % of glyphs visible). Empirical sweep (render
   with/without dunes, count red glyph pixels) gives 674/610: line 1
   100 % visible on both viewports, lower line 43 % (DESK) / 28 %
   (PORT) buried — the reference behaviour "line 1 crisp, lower line
   half-sunk". Overridable via `window.__JC_HILL`.
6. **DESK middle cake width 320 → 252** (`CW = v([290,252,290],
   [120,140,120])`). Our `cake_m` photo aspect 1.484 is much taller
   than the reference's drawn cake: at 320 its top edge reached y296,
   landing the CTA stack (button 260–306, phone 317–342) *on* the
   cake and riding the crown into the wordmark — both forbidden by
   §311/line 20. At 252: cake top y397, phone clears the crown by
   37 px, button by 72 px. PORT (140) untouched — already clear.
7. **Topper insert: plain 5 % → 9 % (`TOP_INS = 0.09`).** The §15
   plain rule's 5 % assumes the cut-out ends at the decoration; the
   real cake photos have a domed/swirled top edge that dips up to
   7.6 % of the cake height below the cut-out's top row right under a
   topper's base (measured: heart 2.67 %, crown 7.56 %, cherries
   7.12 %). At 5 % the crown hovered 9.6 px over sky. 9 % grounds all
   three toppers at states 6/7 (≥ 5 px contact) and still clears the
   phone by 37 px.
8. **White-key interior hole fill (`fill_holes`).** The §1.1 global
   key (`alpha = clamp((m−14)/46)`) also eats pale *interior* pixels
   of solid objects — `i_sugar` 26.5 %, `i_flour` 7.0 %, `cake_m`
   2.5 %, `top_r` 10.6 %, marble plinths 4–5 % of their area — leaving
   lacy cut-outs with the backdrop showing through the food (the
   crown sat on a half-transparent cake top). Enclosed transparent
   regions of each cut-out are now filled back to opaque with their
   preserved photo colour; border-connected transparency (removed
   background, soft silhouette edges, shadows) is untouched. Exempt,
   so §309 still holds: `bowl`, `bowlf` (see-through glass, incl. the
   empty glass above the batter line) and `whisk` (wire gaps). After
   the fill every solid-food asset measures 0 interior holes and
   `assets.json` is byte-identical (bbox/aspects/crest unchanged).
9. **Pick trim (`trim_top`).** The raw `cakes.png` middle row is
   heart-on-a-pick, crown-on-a-pick, cherries; the reference draws
   toppers pick-less and §15/§254 anchor the topper's *bottom edge*
   into the cake, which only works if the cut-out ends at the
   decoration. `top_l` keeps its strongly-red rows (428 → 208 rows,
   aspect 0.893), `top_m` keeps rows ≥ 100 opaque px (391 → 178,
   aspect 0.603), `top_r` untouched (1.098).

### C. Behaviour / structure

10. **No Lenis (spec §6/§313 mention the Lenis CDN).** The reference
    engine has no smoothing library: native scroll + the reference's
    own frame lerp (`Pd += (Pt−Pd)·0.14`) and custom settle (140 ms,
    12 % threshold, `ease = sin(t·π/2)`); nav clicks use plain smooth
    scroll. Result: **zero** external requests — a superset of §313's
    "everything else is local".
11. **Load fade = the reference's `body.go` 1 s stage/nav fade** (with
    the 2.5 s failsafe), not a per-element headline fade. The reveal
    call is wired as `.then(reveal, reveal)` plus a 4 s timer belt:
    without that, any rejection in the fonts/assets promise race (the
    original code had no `.catch`) would skip `body.go` and leave the
    stage at opacity 0 forever — reproduced by injecting a rejected
    `document.fonts.ready`. Typical reveal is ~2.1 s after navigation.
12. **Reduced motion (§5):** content sections are visible immediately —
    the reveal is not armed under `prefers-reduced-motion`. The
    reference arms it unconditionally; the spec's explicit requirement
    wins.
13. **QA-only hooks (no visual effect):** `__JC_GOTO` sets a `hold`
    flag so fractional P holds still for screenshots; `window.__JC_HILL`
    overrides the hill line for tuning.
14. **Placeholder hygiene:** `.ph` styles scoped to `.L .ph` (no
    collision with unrelated `.ph`); the portrait's placeholder caption
    removed because the real photo (`mascot-chef.jpg`) is present.

## Verification notes (numeric, not eyeballed)

- Headline burial counted as red glyph pixels per line band against the
  no-dunes mask (DESK 10588/7686, PORT 1170/1345).
- State-7 collisions probed from live `getBoundingClientRect()` +
  computed opacity at P = 6 and P = 7, both viewports (13 layers ×
  text/nav pairwise).
- Crown grounding: strict background-colour count in the band under
  each crown base — P = 7: **0** px (the only background beside the
  cake is the photo silhouette curving away under the crown's natural
  overhang); P = 6: 29/2652 (edge antialiasing).
- Shot distinctness: changed pixels (sum-abs-diff > 24) per consecutive
  spec P-pair; every pair ≫ threshold on both viewports.
- Missing-file and pour-fallback paths simulated by aborting
  `images/i_flour.webp` and `images/pour.webp` in the browser.

## What follows the prompt verbatim

State tables and the 8-state/window system, frame/spread maths,
`stepPx = max(320, vh)`, `#track = 7·stepPx + vh`, layer order and
z-values, whisk wobble (`sin(t·10π)` env window), settle thresholds,
fonts (Italiana 400 / Quicksand 500–600, self-hosted), colours,
headline/wordmark/tagline/CTA sizes, WhatsApp strings, white-key
formula, sheet layouts, crest definition, placeholder + pour-fallback
rules, nav/accordion/reveal/FAQ content behaviour, resize rebuild,
scroll restoration.

## Swapping in the baker's own photos

Replace the file of the same name in `images/` (content photos), or
drop new sheets into `raw/` and run `python3 tools/prepare_assets.py`
(stage sprites; sheet layouts in the script header). No code changes
needed. Social URLs: fill in `index.html`.
