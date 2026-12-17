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
| A1 all 31 `<img>` load (`naturalWidth > 0`) | PASS |
| A2 console clean (no errors/warnings) · A3 zero external requests | PASS / PASS |
| A4 Order-now → `wa.me/2349136082194` | PASS |
| B1/B2 state 7: wordmark/tagline/CTA clear of nav, cakes, toppers, plinths, each other (DESK + PORT) | PASS (wordmark is now the flier logo image, 385×59 DESK / 260×40 PORT; B2 repurposed post-crown-removal: cake top clears phone by 55 px DESK — item 14) |
| C1 no cake/topper/plinth on screen at P = 0…5, both viewports (§310) | PASS |
| D1 no horizontal overflow @ 320×568, 390×844, 844×390, 768×1024, 1440×900, 1920×1080, 2560×1440 (§312) | PASS |
| E1 reduced motion: stage + headline visible, content sections immediate, no errors | PASS |
| F1 missing `i_flour` → labelled `.L .ph` placeholder + `console.warn`; F2 missing `pour` → `.is-pourfb` gradient bar (§1.1) | PASS / PASS |
| shoot — 24 shots, console clean, external requests none | PASS |
| `qa/qa-polish.js` — 29/29 (polish round, item 22) | PASS |
| A5 hero-load choreography · A5 under reduced motion | PASS (headline op 0.05 → 0.92, rise 51 px DESK / 53 px measured; reduce: op 0.92 and y final from frame one, Δ ≤ 1 px) |
| A4 progress drip · B1 grain overlay | PASS / PASS (drip 0 / 720 / 1440 px at P = 0 / 3.5 / 7; grain A/B sky patch σ 4.00 with vs 0.43 without, mean 236.4 vs 242.9) |
| B5 sticker badges · C1 sticky WhatsApp bar | PASS / PASS (stickers op 1 + rotated + in-viewport while stuck, op 0 over content; port bar 390×54 flush at the bottom, 432 px clear of the state-7 phone, skip/replay pills lifted 12 px clear of it, desk `display:none`) |
| D1 confetti · D3 story rail · D4 skip/replay | PASS / PASS / PASS (26 scraps burst at P = 7 and clear below 6.2; 8 dots, active tracks P, click → P = 6.000 at scrollY 5400/5400; skip → #baker y 7200/7200, replay → y 0) |
| D2 mouse parallax · A2 magnetic CTA · D5 ingredient bounce | PASS / PASS / PASS (headline Δ11.5 px vs cake_m Δ36.0 px left→right; CTA lean +8.0 px then back to 0.0; bounce max Δ15.9 px off settled (16 px envelope), idle drift 0.0 px) |
| §307 hero: headline line 1 100 % visible **at every window size swept**, lower line behind the crest — DESK buried 28.9 %, PORT 17.2 %; fruit corners bleed off both bottom corners | PASS |
| §308 grid: 3 columns DESK, 2 × 3 PORT | PASS (ink clusters 82–411 / 611–811 / 994–1261 DESK; 23–173 / 220–366 PORT) |
| §309 bowl see-through + whisk swing + pour growth | PASS (bowl/bowlf/whisk alpha kept; P = 3 bowl op 1; P = 4.5→5 the photo composite rises in — pour centre y 551 → 308 DESK, op 0.29 → 1, stream = the photo's own, seam exact) |
| §311 wordmark/CTA overlaps | PASS (state-7 rect matrix, both viewports) |
| §313 network: everything local | PASS (`v2-external.log` = none — see §C.3) |
| Consecutive-shot distinctness (changed px per spec P-pair, per-channel Δ > 10) | PASS — every pair differs; quietest is P3 → 3.5, the whisk-wobble beat (3 070 DESK / 1 310 PORT, all inside the whisk box x667–771); next-smallest 148 493 / 49 453 at P3.5 → 4 |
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
| `index.html` | page: story stage + reference content sections, local `@font-face`, QA hooks, no SVG symbols; polish chrome (drip, grain, stickers, sticky bar, rail, skip/replay, confetti host — item 22) |
| `css/styles.css` | reference stylesheet ported + font-face, `.L img`/`.D img`, scoped `.L .ph` placeholder, `.L.is-pourfb` pour bar, reduced-motion fallbacks, polish block (item 22: drip/grain/stickers/bar/rail/skip/confetti/magnetic/choreography) |
| `js/script.js` | reference engine ported (`compute()` 8 states/windows, windowed lerp, whisk wobble, settle), asset loader with FALLBACK aspects + placeholder + pour fallback, polish round (item 22: entrance, parallax, bounce, confetti, rail, skip/replay, drip, magnetic), QA hooks (`__JC_OK/__JC_P/__JC_GOTO/__JC_HILL/__LY/__JC_BOUNCE/__JC_ENT` …) |
| `tools/prepare_assets.py` | asset pipeline: spec §1.1 white key → sheet split → bbox crop → pick trim → interior hole fill → `images/assets.json` (23 entries, `dunes.crest = 0.632732`) |
| `images/*.webp` (23) + `images/assets.json` | generated stage cut-outs (`pour`/`pan` now the two pieces of the owner-supplied reference photo — item 13) |
| `images/logo-mark.png`, `images/mark.webp` | nav monogram + finale script wordmark, cropped from the owner's flier by `tools/crop_logo.py` (item 14) |
| `images/grain.png` | 128×128 deterministic film-grain tile (23 237 B) baked by `tools/make_grain.py` (item 22) |
| `fonts/italiana-400.woff2`, `fonts/quicksand-500.woff2`, `fonts/quicksand-600.woff2` | self-hosted (no CDN) |
| `raw/*.png` (8: 5 sheets + `ref-pour.png` + the `gen-pour`/`gen-pan` cuts) + `raw/brand-flier.jpg`, `reference/jeezy-cakes-site.html` | source inputs (`raw/funnel.png` is a v1 leftover the pipeline ignores — not in `SHEET_ROWS`; `gen-*` are cut from `ref-pour.png` by `tools/split_ref.py` — item 13; `brand-flier.jpg` is the owner's flier the logo pair is cropped from — item 14) |
| `tools/split_ref.py` | cuts the owner-supplied reference photo at row 847 into `raw/gen-pour.png` + `raw/gen-pan.png` (item 13) |
| `tools/crop_logo.py` | crops `images/logo-mark.png` + `images/mark.webp` from `raw/brand-flier.jpg` (item 14) |
| `tools/make_grain.py` | bakes `images/grain.png`, the grain-overlay tile (seed 20261217 — reproducible, item 22) |
| `qa/shoot-v2.js`, `qa/shoot-focus.js`, `qa/qa-suite-v2.js`, `qa/qa-polish.js`, `qa/probe-v2.js`, `qa/sweep-hill.js` | QA: screenshots, focus shots for the pour rounds, 29-check suite, 29-check polish suite (item 22), geometry probes, hill sweep |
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

5. **Hill: peak *ceiling* pinned at 265 DESK / 210 PORT (frame
   units) — replacing the spec's 380/338 crest line and our earlier
   crest-line 674/610.** Two rounds here. Round one: the spec's
   numbers were tuned for the reference's dune photo; our `dunes.png`
   has tall white peaks that swallowed the whole headline at 380
   (≈ 1 % of glyphs visible), so an empirical sweep moved the crest
   line to 674/610 (line 1 100 %, lower line 43 %/28 % buried).
   Round two (user review): the headline's top line was still eaten on
   non-1440×900 windows — pinning the *crest* lets the peak ceiling
   ride up whenever `Hd` grows, and `Hd` must grow with the raw
   viewport width (the dunes have to bleed edge to edge) and with a
   short-viewport bottom term; reproduced at 1280×720 and 1600×900.
   Pinning the ceiling instead makes line 1 **100 % visible at every
   window size** (swept 1440×900, 1600×900, 1280×720, 390×844), with
   dunes still 100 % covering left edge, right edge and bottom.
   Line 2 burial drops 44.6 → **28.9 %** (DESK) and 25.1 → **17.2 %**
   (PORT) — the user asked for less hill over the text. `Hd` stays
   width-bound (`max(vw·DA, W·u·DA, vh − dTop)`), so the "must reach
   both left and right" constraint holds by construction.
   `window.__JC_HILL` now overrides the ceiling; `qa/sweep-ceiling.js`
   is the measuring harness.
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
10. **Corner strawberries 300 → 255 DESK / 130 → 110 PORT** (`fw =
    v(255,110)·u`, −15 %; user review: "looking too big"). The anchor
    fractions are relative to `fw`, so the corner bleed survives the
    shrink: measured at state 0 — DESK left edge x = −15, right edge
    x → 1455 > 1440, bottom y → 969 > 900; same on PORT; §307's
    "fruit corners bleed off both bottom corners" still holds.
11. **Right strawberry un-mirrored at render time** (user review:
    "the image needs to be inverted"). `fruit_r.webp` is already a
    stored mirror of `fruit_l` (measured mean-abs-diff 58 mirrored vs
    93 straight), and the renderer applied a *second* mirror
    (`scale(−fs, fs)`) — the two cancelled, so both corners pointed
    the same way on screen. The render mirror is dropped, so the right
    corner now displays as the true mirror of the left (verified on
    the render: mirrored texture diff 62.5 < same-direction 77.8).

12. **State-5 pour + tin reworked** *(superseded by item 13 — the
     kit-sheet art below was replaced by the owner's reference photo;
     kept as the record of the round)* (user review: the stream "reads as
     honey/syrup", the tin "looks like a finished baked cake"). No
     image generation was available (every image model on the provider
     routes through the user's empty balance) and a commercial-use
     stock search (Openverse + Wikimedia Commons) found no usable
     candidates — wrong objects (mini-cube tray, square pan, kitchen
     scene) or unkeyable backgrounds — so both assets were reworked
     from the package's own kit sheet; no new external files, no
     licence changes.
     (a) **`pour`**: the old stream pinched then pooled (solid x-range
     116–421 → 1–477 top-to-bottom) with 3 093 semi-transparent px
     (the ghost rectangle above the tin) and a baked-in pool blob.
     Re-cropped from the same photo's clean straight neck (rows
     130–310, constant centre-x), resized to 80×360 with rounded top
     corners and colour-shifted to the bowlf batter mean →
     `raw/gen-pour.png`; the pipeline bbox-crops it to **71×360,
     aspect 5.070** (reference `s_pour` viewBox 20×100 = 5.0).
     Rendered mean RGB **(237,203,130)** vs bowlf (238,204,129);
     centre-x drift ≤ 2 px; `FALL.pour` 1.076 → 5.070.
     (b) **`pan`**: top surface was 57.6 % "brownish" at the rim
     (toasted). Warm pixels colour-transferred to the bowlf batter
     distribution (mean + std) then luminance-clamped to bowlf
     p3–p97 → surface mean (238,204,129), brownish 31 648 → **25 022
     px, vs bowlf's own 24 850** (raw batter is 22.1 % brownish too —
     dark streaks are correct); silver ring/wall untouched (rim band
     (173,167,169) → (174,168,168)); single 280 756 px component
     survives the ≥1500 pick → `raw/gen-pan.png`.
     (c) **Lip pin** (`cx5 = W/2 − v(95,62) − lipDX`): the spec's lip
     formula pins the stream to the bowl image's bbox *corner* — on
     the reference's drawn symbol that corner sits on the rim, but on
     the photo it is empty space, so the stream floated ~100 px clear
     of the bowl (measured rim screen x773 vs stream x687–754, 20 px
     background gap plus the flat top cut fully exposed). The bowl is
     shifted `v(95,62)` design px left so the real rim lands just
     outside the stream's left edge and the ribbon grows out from
     behind the pour lip (bowl z7 over pour z6), falling straight into
     the tin's centre. Design constraint ≥ 86.8 DESK / ≥ 57.3 PORT
     (rim offset + half stream width); margins 8.2 / 4.7 px.
     Junction verified on the render: **0 background pixels** between
     rim and stream on PORT; DESK has a 2×3 px sliver from the bowl
     photo's own rim-gap transparency (invisible at 100 %). Shots
     4.5/5/5.5 re-captured, QA **29/29**.

13. **State-5 pour scene rebuilt as a two-piece composite of the
     owner-supplied photo** (user review: supplied
     `~/Downloads/Pouring Batter into Cake Pan.png` — one studio shot,
     bowl + stream + tin on white — to be *the* pour scene; supersedes
     item 12 (a)–(c), whose kit-sheet pour/pan and lip pin are no longer
     on screen). Image generation was ruled out (billing blocked), so
     every pixel derives from the supplied photo: copied verbatim to
     `raw/ref-pour.png`, cut by `tools/split_ref.py` at the first rim
     row beside the stream (**row 847** — row 846 carries stream only,
     x637–697; tin runs to y1261, no shadow) into `raw/gen-pour.png`
     (rows 0–846 → 676×833, aspect **1.232249**) and `raw/gen-pan.png`
     (rows 847–1277 → 668×417, aspect **0.624251**) → `images/pour.webp`
     / `images/pan.webp`; `FALL.pour` 5.070 → **1.232**, `FALL.pan`
     0.673 → **0.624**. State 4 keeps the upright kit `bowlf` + whisk
     (the reference bowl is in pour pose, so it only appears inside the
     composite).
     (a) **Fill rule:** `pour` joins `SEE_THROUGH` — its 42 000
     enclosed fills all sit in the glass (src y14–315; only 296 px
     below, at the glass edge y308–395/415–435; **0 in the stream**),
     so filling it would opaque the bowl; `pan`'s 7 058 fills are
     metal/batter highlights → still filled. Measured, not assumed.
     (b) **Placement = one source-anchored affine** `screen = A + src·S`
     for both pieces: `S5 = v(0.70, 0.4438)`, `AX = W/2 − 652·S5` (tin
     centre on the stage centre), `AY = panTop5 − 847·S5` with
     `panTop5 = v(600, 560)`. Content maps as
     `W/2 + (src−652)·S·spread` horizontally and y is untransformed, so
     **the cut tiles pixel-exactly at every viewport and scroll
     position** — seam row 847 lands on the tin's top edge by
     construction. DESK bowl 473 px (91 % of bowlf → tight crossfade),
     tin 467.6×291.9; PORT bowl 300 = bowlf_m exactly, scene y190–745
     inside the 844 viewport.
     (c) **Choreography:** pour and pan enter on the *same* window
     (`[0.3,1]`, shared `rise = BELOW+40−panTop5` = 340/324) and exit on
     the same delta + window (`dx6/dy6 = v(520,260)/v(520,420)`,
     `[0,0.6]`), so the seam stays locked through 4→5 and 5→6 (the old
     pour `[0,0.25]` / pan `[0.3,0.7]` split, and the pan morph-to-cake
     `w:bw`, are gone; `cake_m` rises from the tin's state-5 spot on
     `[0.3,0.7]`). Measured rowdiff across the seam (rows ±1 of the
     cut): P4.5 **3.3/1.7** DESK (y843) · **3.6/2.3** PORT (y791); P5
     **1.2/3.5** (y600) · **3.0/5.5** (y560); P5.5 **0.6/0.6** (y250) ·
     **0.0/0.6** (y210) — anti-aliasing noise, no gap, no doubled
     content; stream colour continuous across the cut (DESK
     (254,239,174) either side of y600).
     (d) **bowlf handoff:** bowlf crossfades into the photo bowl *in
     place* (o `[0,0,0,0,1,0,0,0]`, w → pW, win `[v(0.3, 0.6), 1]`,
     r → **+12**). The tilt is measured with one mask on both arts:
     kit batter **−2.0°**, photo bowl **+10.0°**, and a test rotation
     `r=15.8` moved the kit PCA by **+16.2°** — the engine's rotate
     sign matches the PCA convention, so +12 lands the kit batter on
     the photo's. Tracking gap: DESK `27.3·(1−tt′)` px (≤14 px at comp
     o=0.5); PORT starts 155 px off, bowlf held to tt=0.6 → **−14 px**
     at o=0.5 instead of −78. The old lip pin (`cx5/lipDX/lipY5/…`) and
     the bowl fly-out are deleted: the stream now starts at the photo's
     own lip, connected by construction.
     Focus shots 4/4.5/5/5.5/6 + mid-crossfade 4.65 re-captured
     desk+port, seams checked numerically, QA **29/29**.

14. **Crown removed, logo added, hero strawberries equalised**
    *(user round: "take away the crown … the logo is missing …
    strawberries smaller and same size").*
    (a) **Crown gone.** The `top_m` layer (the jewelled gold crown that
    dropped onto the middle cake) is removed entirely: `L('top_m')`,
    all eight `S[i].top_m` state entries, the `0.34·LY.top_m.a` term in
    `gone` and the FALL/PH entries are deleted; the `ta` accessor is
    guarded (`LY['top_' + k] ? … : 0`). States 6/7 now show the plain
    middle cake — the gold "Happy Birthday" script is *baked into the
    `cake_m` photo itself* (5 336 gold px in its top 45 %) and was never
    a layer, so it stays; the heart (`top_l`) and cherries (`top_r`)
    are untouched. The art is archived, not deleted: `images/top_m.webp`
    still ships (CREDITS row annotated "no longer shown"). QA: B2
    repurposed from crown↔phone to **cake↔phone clearance = 55 px DESK**
    (was 37 px with the crown); B1 and C1 drop `top_m` from their id
    lists; `story-check.js`/`probe-assets.js` updated.
    (b) **Logo.** Cropped from the owner's flier (`raw/brand-flier.jpg`,
    now in the repo) by the new `tools/crop_logo.py`: `logo-mark.png`
    39×54 (red monogram, luminance key + <15 px speck drop) and
    `mark.webp` 510×78, h/w **0.15294** (the "JEEZY cakes" script).
    Nav: `<img class="logo">` inside `.brand`, `height:1.15em`,
    `gap:.32em` (measured gap 9.6 px — no collision with the "J").
    Finale: `mark` converted text→image layer (`L('mark', 3)` +
    `paint()` special-case, `FALL.mark`, `PH.mark`); states carry
    `w = v(385, 260)` to reproduce the old Italiana text's measured box
    (385×80 DESK / 260×54 PORT) — rendered rect now 385×59 / 260×40,
    B1 passes both viewports. A1 rises 30 → **31 imgs**.
    (c) **Strawberries.** `fruit_r` is regenerated as an exact mirror
    of the `fruit_l` crop (same `save(..., flip=True)` precedent as
    `p_r`), so both clusters are 397×759, aspect **1.911839** — the old
    right-edge crop measured 1.948, i.e. the pair rendered 1.9 % apart.
    Hero cluster width `v(255, 110)` → `v(190, 84)` (−25 %): measured
    state-0 rects **190×363 = 190×363 DESK, 84×161 = 84×161 PORT**
    (identical by construction, both bottom corners).

### C. Behaviour / structure

17. **No Lenis (spec §6/§313 mention the Lenis CDN).** The reference
    engine has no smoothing library: native scroll + the reference's
    own frame lerp (`Pd += (Pt−Pd)·0.14`) and custom settle (140 ms,
    12 % threshold, `ease = sin(t·π/2)`); nav clicks use plain smooth
    scroll. Result: **zero** external requests — a superset of §313's
    "everything else is local".
18. **Load fade = the reference's `body.go` 1 s stage/nav fade** (with
    the 2.5 s failsafe), not a per-element headline fade. The reveal
    call is wired as `.then(reveal, reveal)` plus a 4 s timer belt:
    without that, any rejection in the fonts/assets promise race (the
    original code had no `.catch`) would skip `body.go` and leave the
    stage at opacity 0 forever — reproduced by injecting a rejected
    `document.fonts.ready`. Typical reveal is ~2.1 s after navigation.
19. **Reduced motion (§5):** content sections are visible immediately —
    the reveal is not armed under `prefers-reduced-motion`. The
    reference arms it unconditionally; the spec's explicit requirement
    wins.
20. **QA-only hooks (no visual effect):** `__JC_GOTO` sets a `hold`
    flag so fractional P holds still for screenshots; `window.__JC_HILL`
    overrides the hill line for tuning.
21. **Placeholder hygiene:** `.ph` styles scoped to `.L .ph` (no
    collision with unrelated `.ph`); the portrait's placeholder caption
    removed because the real photo (`mascot-chef.jpg`) is present.
22. **Polish round (user-selected upgrades at "Balanced" intensity):
    A2, A4, A5, B1, B5, C1 + all of D.** Plain HTML/CSS/JS, no
    libraries, everything local — QA `qa/qa-polish.js` (29 checks).
    (a) **A4 progress drip:** `#drip` fixed 3 px hairline, width
    written as `P/7·100 %` from the same rAF loop — measured
    **0 / 720 / 1440 px** at P = 0 / 3.5 / 7.
    (b) **B1 grain:** `tools/make_grain.py` bakes a deterministic
    128×128 RGBA noise tile (`images/grain.png`, seed 20261217,
    23 237 B); `#grain` fixed overlay at opacity .05. Numeric A/B on a
    flat sky patch: **σ 4.00 with grain vs 0.43 without**, mean 236.4
    vs 242.9 — measured, not eyeballed.
    (c) **B5 sticker badges:** "Made with love in Lagos" (−8°) and
    "Order via WhatsApp" (+7°) dashed cream circles, visible only while
    `body.stuck` (the story owns the viewport). Portrait re-flow:
    Lagos `bottom:70px` clears the sticky bar, WhatsApp `top:92px`
    clears the wrapped two-row nav (a first pass left the sticker
    half-under the bar — caught by pixel scan of the port shot).
    (d) **C1 sticky WhatsApp bar:** portrait only
    (`max-aspect-ratio:9/10` — the same boundary as the engine's
    `K`), full-width red bar wired through `data-q` → wa.me; measured
    390×54 flush at the bottom, **432 px clear** of the state-7 phone;
    `footer.ft` gains bottom padding on portrait so no footer line
    hides behind it.
    (e) **A2 magnetic CTAs:** one `pointermove` stream sets `--mx/--my`
    (±9/±7 px, 150 px radius) on `#btn a` and `.ob`; measured lean
    **+8.0 px → back to 0.0**. The `.rvjs .rv.in.ob` rule exists
    because the reveal's `transform:none` (specificity 0-3-0) beat the
    plain `.ob` transform — the first implementation was inert on
    content CTAs.
    (f) **A5 hero-load choreography:** `reveal()` stamps `ent0`;
    `render()` applies a per-layer 600 ms ease-out rise (54 px DESK /
    30 px PORT) + fade, staggered dunes 50 ms → headline 0 → tagline
    160 ms → wordmark 300 ms → CTA 360 ms → phone 420 ms (rest 220 ms);
    nav links stagger in CSS. Force-finished the moment P > 0.05 so
    spec screenshots stay exact, and skipped entirely under reduced
    motion (E1 unchanged: op 0.92, y final from frame one).
    (g) **D1 confetti:** 26 paper-scrap rects (site token palette —
    decoration, not food art) burst inside `#cf` at P ≥ 6.4, cleared
    below 6.2 (hysteresis), never spawned under reduce; verified
    26 spawned / 26 visible / 0 after exit.
    (h) **D2 mouse parallax:** the same pointer stream, smoothed in
    `frame()` at 0.075 lerp, depth 5–22 px per layer; measured
    **Δ11.5 px headline vs Δ36.0 px cake_m** left→right; zero
    deflection until the pointer first moves, off for touch/reduce.
    (i) **D3 story rail:** 8 dots fixed at the right edge while stuck;
    the active dot tracks `round(Pd)` (gold, ×1.7); click → `go(n)`,
    measured landing P = 5.975…6.000 at scrollY 5400 = trackTop +
    6·stepPx.
    (j) **D4 skip/replay:** "Skip story ↓" while P < 6.4 smooth-scrolls
    to `#baker` (measured y 7200 = exact); "↺ Replay story" at
    P ≥ 6.4 runs `go(0, 1.4)` back to y 0; both hide once the stage
    unsticks.
    (k) **D5 ingredient bounce:** one 600 ms sine pop (16 px, 45 ms
    stagger per ingredient/label) on entering state 1 — armed only
    after a real wheel/touch/key gesture or `__JC_BOUNCE()`, so spec
    screenshots stay pixel-exact (idle drift measured 0.0 px);
    measured max pop Δ15.9 px off the settled y (the 16 px envelope's
    peak), sampled by re-arming the bounce deterministically after P
    settles — arming on arrival raced the `goto()` lerp and the QA
    sample could land after the envelope had finished (caught as a
    one-in-three flake, then fixed on both sides).
    Structural notes: the new "stage still owns the viewport" test is
    `track.bottom > innerHeight − 2` — at P = 7 the track's bottom
    sits **exactly** on the viewport bottom, so the obvious `+ 1`
    (copied from the nav's solid rule) made replay/stickers vanish at
    state 7 (caught by P10b); and the QA wait for skip now polls for a
    *stable* scrollY because Chromium's smooth scroll kept running
    after the target was within 40 px and overwrote the next
    `__JC_GOTO()` jump. Two more portrait collisions found by rect
    probes after the first bar build: the skip/replay pills sit at
    `bottom:26px` — inside the bar's 54 px band, **−28 px overlap**
    (fixed by a portrait `bottom:66px` override that had to be placed
    *after* the base rule: same specificity, document order decides —
    the first attempt sat in the earlier C1 media query and silently
    lost, caught by the new P11d check), and the Lagos sticker ran
    half-under the bar (fixed in the same pass as the nav wrap).

## Verification notes (numeric, not eyeballed)

- Headline burial counted as red glyph pixels per line band against the
  no-dunes mask (DESK 10588/7686, PORT 1170/1345).
- State-7 collisions probed from live `getBoundingClientRect()` +
  computed opacity at P = 6 and P = 7, both viewports (13 layers ×
  text/nav pairwise).
- Crown grounding: strict background-colour count in the band under
  each crown base — P = 7: **0** px (the only background beside the
  cake is the photo silhouette curving away under the crown's natural
  overhang); P = 6: 29/2652 (edge antialiasing). *(The crown layer was
  subsequently removed entirely — item 14; these numbers document the
  pre-removal build.)*
- Shot distinctness: changed pixels (sum-abs-diff > 24) per consecutive
  spec P-pair; every pair ≫ threshold on both viewports.
- Missing-file and pour-fallback paths simulated by aborting
  `images/i_flour.webp` and `images/pour.webp` in the browser.
- Polish round (item 22): every verdict numeric — grain A/B patch
  σ 4.00 → 0.43 (PIL over the screenshots), drip width 0/720/1440 px,
  entrance op 0.05 → 0.92 with a 51 px rise (Δ ≤ 1 px under reduce),
  parallax Δ11.5 px (headline) vs Δ36.0 px (cake_m), bounce max Δ15.9 px
  (16 px envelope) with 0.0 px idle drift, confetti 26/26/0, bar red-fraction 0.778
  (mean R−G 128) and 432 px phone clearance, sticker crops red 1480 /
  451 (DESK) and 294/294 (PORT, above the bar), rail gold dot 76 px —
  via `qa/qa-polish.js` (29 checks) plus PIL scans of the fresh shots.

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
