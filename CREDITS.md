# Photo credits

## v2 provenance

The **stage art** (dunes, ingredients, cakes, toppers, plinths, glass
bowl, whisk, pour, tin) is cut from the five sheets in `raw/`
(`dunes.png`, `fruit.png`, `ingr.png`, `kit.png`, `cakes.png`) that
**came supplied with the v2 build package**; no license metadata
accompanied them, so confirm their provenance with the package author
before commercial deployment. `tools/prepare_assets.py` turns them into
`images/*.webp` (white key → sheet split → pick trim → interior hole
fill) + `images/assets.json`. If those sheets were composed from the
stock photos listed under *Stage sprites (v1 sourcing)* below, those
attributions still apply.

The state-5 **pour composite** (`images/pour.webp` = bowl + stream,
`images/pan.webp` = tin) is the two halves of *Pouring Batter into Cake
Pan*, a studio photograph **supplied by the site owner** and kept
verbatim as `raw/ref-pour.png` (split by `tools/split_ref.py`,
REPORT item 13). It replaces the kit-sheet pour/pan art; as a
client-supplied asset it carries no external licence — confirm ownership
with the client before commercial deployment, like the brand photos
below.

The **logo pair** — `images/logo-mark.png` (the red monogram in the
nav) and `images/mark.webp` (the "JEEZY cakes" script wordmark at
state 7) — is cropped from the owner's brand flier, kept verbatim as
`raw/brand-flier.jpg` (crop by `tools/crop_logo.py`, REPORT item 14).
Also a client-supplied asset with no external licence.

The **content photos** (gallery, mascot) were downloaded (never
hotlinked) from free commercial-use sources and are unchanged from the
v1 build. Only **CC0 / public domain / CC BY / Pixabay** photos are
used (no ND/SA variants).

**To swap in real content photos:** replace the file of the same name in
`images/`. No other code changes are needed.

## Stage sprites (v1 sourcing, retained as attribution)

The v1 build composed its collage from stock cut-outs: candidates were
fetched with the Openverse API (`license_type=commercial`, filtered to
cc0/pdm/by), background-removed with `rembg` (u2net), composed into
v1's sheets, and processed into `images/*.webp`. (v1's `funnel` and
`drop` sprites survive as unreferenced files in `images/`, as do
`featured-*.webp`; the v2 page loads none of them — its stage comes
from the package's `raw/` sheets and its content tiles are the six
`gallery-*.webp` below plus `mascot-chef.jpg`.) The label placeholder
rectangles (spec §1.1) only appear if a file is missing.

| Sprite | Photo | Photographer | Source | License |
|---|---|---|---|---|
| `dunes` (ridge tile 1) | buttercream rosette ("3") | samanthacaudle | [flickr.com](https://www.flickr.com/photos/128228183@N07/15863000398) | CC BY |
| `dunes` (ridge tile 2) | whipped cream peaks (#thanksgiving) | Peter Alfred Hess | [flickr.com](https://www.flickr.com/photos/22799676@N03/8208480907) | CC BY |
| `dunes` (ridge tile 3) | cream swirls (ice-cream flavours) | Happy Tummy | [flickr.com](https://www.flickr.com/photos/29198474@N05/3031381336) | CC BY |
| `fruit_l` | Fresh strawberries white background | — | [rawpixel.com](https://www.rawpixel.com/image/6017767/photo-image-background-public-domain-plant) | CC0 1.0 |
| `fruit_r` | mirror of `fruit_l` (both hero clusters identical — REPORT item 14; was a separate raspberries crop) | — | [rawpixel.com](https://www.rawpixel.com/image/6017767/photo-image-background-public-domain-plant) | CC0 1.0 |
| `i_flour` | Flour powder bowl | — | [rawpixel.com](https://www.rawpixel.com/image/6025888/photo-image-public-domain-free) | CC0 |
| `i_egg` | Chicken Egg Isolated On White Background | personalgraphic.official | [flickr.com](https://www.flickr.com/photos/198895458@N04/53097625440) | CC0 1.0 |
| `i_butter` | butter | Joanna Bourne | [flickr.com](https://www.flickr.com/photos/66992990@N00/4819375090) | CC BY 2.0 |
| `i_sugar` | Free white sugar cube background | — | [rawpixel.com](https://www.rawpixel.com/image/5904051/photo-image-background-public-domain-kidcore) | CC0 |
| `i_cocoa` | Freshly made cocoa powder | — | [rawpixel.com](https://www.rawpixel.com/image/5974861/freshly-made-cocoa-powder) | CC0 |
| `i_vanilla` | vanilla-beans-bundles-2x | Augustine Fou | [flickr.com](https://www.flickr.com/photos/37334066@N00/3189690364) | CC BY 2.0 |
| `cake_l` | Pink Starry Fondant Cake | Ken's Oven | [flickr.com](https://www.flickr.com/photos/35323150@N02/3314315654) | CC BY 2.0 |
| `cake_m` | Fondant Cake decorated with flowers | Alicia | [commons.wikimedia.org](https://commons.wikimedia.org/w/index.php?curid=68736182) | CC0 1.0 |
| `cake_r` | Chocolate cupcake catering | — | [rawpixel.com](https://www.rawpixel.com/image/3303684/free-photo-image-dessert-cupcake-bake) | CC0 |
| `top_l` | Pink roses cake topper | Mina Magiska Bakverk (My Magic Bake) | [flickr.com](https://www.flickr.com/photos/51226001@N03/15506124702) | CC BY 2.0 |
| `top_m` | Happy birthday candles cake — art still in the package but **no longer shown** (crown removed from the stage, REPORT item 14) | — | [rawpixel.com](https://www.rawpixel.com/image/5803540/photo-image-background-public-domain-celebration) | CC0 1.0 |
| `top_r` | Pretty Pastel doily cupcake toppers | GlitterandFrills | [flickr.com](https://www.flickr.com/photos/33334577@N06/5434531020) | CC BY 2.0 |
| `p_l` / `p_r` | Gift box (`p_r` is a mirror of `p_l`) | — | [rawpixel.com](https://www.rawpixel.com/image/3305305/free-photo-image-gift-box) | CC0 |
| `p_m` | French macarons white gift box | — | [rawpixel.com](https://www.rawpixel.com/image/3284268/free-photo-image-macaron-box-dessert-gift) | CC0 |
| `funnel` (glass mixing bowl) | cut glass bowl | Muffet | [flickr.com](https://www.flickr.com/photos/53133240@N00/2079024304) | CC BY |
| `drop` (pour stream) | milk poured into glass | John Beans | [flickr.com](https://www.flickr.com/photos/147592390@N06/46899928994) | CC BY |

## Content photos (used by the v2 page)

| File | Shows | Photographer | Source | License |
|---|---|---|---|---|
| `images/gallery-1.webp` | Red velvet layer cake with cream cheese frosting | MartinL21 | [Pixabay](https://pixabay.com/photos/red-velvet-cake-cake-dessert-4917734/) | Pixabay Content License |
| `images/gallery-2.webp` | Chocolate cake topped with fresh berries | PixelPerfectMom | [Pixabay](https://pixabay.com/photos/cake-berries-dessert-sweet-8233676/) | Pixabay Content License |
| `images/gallery-3.webp` | Strawberry and blackberry parfait in glass cups | RitaE | [Pixabay](https://pixabay.com/photos/strawberry-dessert-strawberries-2191973/) | Pixabay Content License |
| `images/gallery-4.webp` | Rainbow sprinkle layer cake, slice cut out | Pexels | [Pixabay](https://pixabay.com/photos/cake-colorful-colourful-dessert-1835448/) | Pixabay Content License |
| `images/gallery-5.webp` | Pink frosted cupcakes with heart sprinkles | Jacob-Medien | [Pixabay](https://pixabay.com/photos/cakes-dessert-sugar-muffin-cupcake-3257019/) | Pixabay Content License |
| `images/gallery-6.webp` | Chocolate birthday cake with lit Happy Birthday candles | Pexels | [Pixabay](https://pixabay.com/photos/birthday-cake-candles-birthday-cake-1835443/) | Pixabay Content License |

## Other assets

| File | Origin |
|---|---|
| `images/mascot-chef.jpg` | Crop of the Jeezy Cakes brand flier (client-owned) |
| `images/favicon.png` | Traced from the Jeezy Cakes brand flier (client-owned) |
| `images/grain.png` | Film-grain noise tile generated by `tools/make_grain.py` (seed 20261217) — procedural, no third-party art |
| Art | All food/story visuals are photographic `<img>` cut-outs — no SVG or CSS-drawn food (spec §1); the v2 page contains no inline SVG at all |
| Fonts | [Italiana](https://fonts.google.com/specimen/Italiana) & [Quicksand](https://fonts.google.com/specimen/Quicksand) — SIL Open Font License, self-hosted in `fonts/` |
| Libraries | None at runtime — all story motion is a hand-rolled rAF loop with native scroll (`vendor/lenis-1.1.13.min.js` is a v1 leftover and is not loaded) |

## License notes

- **Pixabay Content License:** free for commercial use; no attribution
  required. Credits are given here as good practice, and they make it easy
  to replace each photo 1:1 later.
- **CC BY 2.0 / CC BY:** attribution required — the table above is the
  attribution; keep it alongside the site (do not strip `CREDITS.md` when
  deploying).
- **CC0 / public domain:** no conditions; credited above as good practice.
- All photos were fetched and stored locally — the site makes **no requests
  to image CDNs** at runtime (in fact, no external requests at all).
