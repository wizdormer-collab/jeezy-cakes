# QA harness

Headless-Chromium checks for the scroll story. Requires `playwright-core`
and `/usr/bin/chromium`, plus a local server:

```bash
# from the project root
python3 -m http.server 8137
# then, from qa/
node story-check.js    # 18 screenshots (desk/port × P=0,0.5,1..7) + P readback
                       # + state-7 overlap probe (wordmark/CTA vs nav & cakes)
node func-check.js     # settle, keyboard, nav links, content reveals,
                       # accordion, WhatsApp links, resize-keeps-P, reduced motion,
                       # "only local requests"
node size-check.js     # 320×568, 2560×1440, 844×390 landscape + content shots
node probe-fruit.js    # fruit corners hug the viewport at extreme sizes
```

Screenshots land in `qa/shots/` (story-*), next to the scripts for
size-*/content-*. The story run prints per-shot `P` readbacks and the
state-7 overlap list; only `#cta/#mark/#tag/#nav` intersections count
as failures — cake∩topper, cake∩plinth and the intentionally tight
PORT cluster are by design.

`node story-check.js` must be run with the reduced-motion preference
absent (the scripts set `reducedMotion: 'no-preference'` themselves).
After `__JC_GOTO(p)` the scripts await two rAFs before screenshotting;
without that, the compositor serves a stale frame while diagnostics
still read back correct values.
