/* ============================================================
   JEEZY CAKES v2 — scroll-story engine (no GSAP; one rAF loop)
   Ported from reference/jeezy-cakes-site.html (its numbers are
   the tested ones, per the build prompt), with every drawn
   symbol replaced by a real photo layer sized from
   images/assets.json, missing-file placeholders (spec 0) and
   the pour fallback bar (spec 1.1).
   P = clamp((scrollY - trackTop)/stepPx, 0, 7); 8 states.
   ============================================================ */
(function () {
  'use strict';

  var stage = document.getElementById('stage'),
      track = document.getElementById('track'),
      nav = document.getElementById('nav');
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  var LY = {};                 /* layer registry: {el, a, flip, txt, c} */
  var assets = {};             /* images/assets.json */
  var fetched = false;
  var warned = {};

  /* fallback aspects (mirror tools/prepare_assets.py) so the page
     still lays out before/without assets.json */
  var FALL = {
    dunes: 0.464115, fruit_l: 1.912, fruit_r: 1.912,
    i_flour: 1.226, i_egg: 0.971, i_butter: 0.924, i_sugar: 1.273,
    i_cocoa: 0.540, i_vanilla: 0.431,
    bowl: 0.732, bowlf: 0.762, whisk: 1.378, pour: 1.232, pan: 0.624,
    cake_l: 0.980, cake_m: 1.484, cake_r: 1.026,
    top_l: 0.893, top_r: 1.098,
    p_m: 0.739, p_l: 1.489, p_r: 1.489, mark: 0.15294
  };
  var FALL_CREST = 0.6327;     /* measured crest of raw/dunes.png */

  var PH = {                   /* placeholder colours [bg, fg] */
    dunes: ['#F8BFCB', '#6B0A12'], fruit_l: ['#D7263D', '#FFF5E8'],
    fruit_r: ['#D7263D', '#FFF5E8'],
    i_flour: ['#FFF5E8', '#B3121D'], i_egg: ['#FFF5E8', '#B3121D'],
    i_butter: ['#FFF5E8', '#B3121D'], i_sugar: ['#FFF5E8', '#B3121D'],
    i_cocoa: ['#FFF5E8', '#B3121D'], i_vanilla: ['#FFF5E8', '#B3121D'],
    bowl: ['rgba(255,245,232,.82)', '#4a0b11'],
    bowlf: ['rgba(255,245,232,.82)', '#4a0b11'],
    whisk: ['#C9CED6', '#4a0b11'], pan: ['#B8B8C0', '#4a0b11'],
    cake_l: ['#F4A6B8', '#6B0A12'], cake_m: ['#F4A6B8', '#6B0A12'],
    cake_r: ['#7a3a24', '#FFF5E8'],
    top_l: ['#D4A437', '#6B0A12'], top_r: ['#B3121D', '#FFF5E8'],
    p_m: ['#F6D9D2', '#6B0A12'], p_l: ['#F6D9D2', '#6B0A12'],
    p_r: ['#F6D9D2', '#6B0A12'], mark: ['#FFF5E8', '#B3121D']
  };

  /* layer id -> asset file name (spec 1.1 names) */
  var AM = {
    cocoa: 'i_cocoa', flour: 'i_flour', sugar: 'i_sugar',
    butter: 'i_butter', vanilla: 'i_vanilla', egg: 'i_egg',
    plinth_l: 'p_l', plinth_r: 'p_r', plinth_m: 'p_m',
    fl_l: 'fruit_l', fl_r: 'fruit_r'
  };
  function aname(id) { return AM[id] || id; }
  function aspect(id) {
    var a = assets[aname(id)];
    if (a && a.aspect) return a.aspect;
    var f = FALL[aname(id)];
    return (f == null) ? 1 : f;
  }
  function crest() {
    var d = assets.dunes;
    return (d && d.crest != null) ? d.crest : FALL_CREST;
  }

  /* ---------- placeholders / painting (spec 0) ---------- */
  function mkPlaceholder(name) {
    var d = document.createElement('div');
    var c = PH[name] || ['#6B0A12', '#FFF5E8'];
    d.className = 'ph';
    d.style.background = c[0];
    d.style.color = c[1];
    d.textContent = name;
    if (name === 'dunes') {
      /* clip at the crest so the hero headline stays readable */
      d.style.clipPath = 'inset(' + (crest() * 100).toFixed(2) + '% 0 0 0)';
    }
    return d;
  }
  function miss(id, name) {
    if (fetched && !warned[name]) {
      warned[name] = true;
      console.warn('[jeezy] missing image: images/' + name +
        '.webp — showing labelled placeholder');
    }
    var el = LY[id].el;
    el.innerHTML = '';
    el.classList.remove('is-pourfb');
    if (name === 'pour') {
      /* spec 1.1 exception: draw the stream as a rounded gradient bar */
      el.classList.add('is-pourfb');
      return;
    }
    el.appendChild(mkPlaceholder(name));
  }
  function paint(id) {
    var l = LY[id];
    if (!l) return;
    var name = aname(id), a = assets[name];
    if (name === 'mark') {
      /* brand wordmark cropped from the owner's flier (REPORT item 14) -
         not a sheet cut-out, so it has no assets.json entry */
      a = { url: 'images/mark.webp' };
    }
    l.el.classList.remove('is-pourfb');
    l.el.innerHTML = '';
    if (a && !a.placeholder) {
      var img = document.createElement('img');
      img.alt = '';
      img.decoding = 'async';
      img.src = a.url || ('images/' + name + '.webp');
      img.addEventListener('error', function () { miss(id, name); });
      l.el.appendChild(img);
    } else {
      miss(id, name);
    }
  }
  function paintAll() {
    for (var id in LY) if (LY.hasOwnProperty(id) && !LY[id].txt) paint(id);
  }
  function applyAspects() {
    for (var id in LY) if (LY.hasOwnProperty(id) && !LY[id].txt) {
      LY[id].a = aspect(id);
      LY[id].el.style.height = (400 * LY[id].a) + 'px';
    }
  }

  /* ---------- layers (reference ids kept) ---------- */
  function L(id, z, flip) {
    var d = document.createElement('div');
    d.className = 'L';
    d.style.zIndex = z;
    d.style.height = (400 * aspect(id)) + 'px';
    stage.appendChild(d);
    LY[id] = { el: d, a: aspect(id), flip: !!flip };
    paint(id);
  }
  function T(id, html, cls, z, c) {
    var e = document.createElement('div');
    e.className = 'T ' + cls;
    e.id = id;
    e.style.zIndex = z;
    e.innerHTML = html;
    stage.appendChild(e);
    LY[id] = { el: e, txt: 1, c: c };
  }

  /* layers, back to front (reference z-order) */
  var dun = document.createElement('div');
  dun.className = 'D';
  dun.id = 'dunes';
  dun.style.zIndex = 4;
  stage.appendChild(dun);
  LY.dunes = { el: dun, a: aspect('dunes'), dun: 1 };
  paint('dunes');

  T('headline', '<span>EVERY BITE</span><span>IS WORTH IT</span>', '', 3, 0);
  T('blends', 'BAKES', '', 3, 1);
  L('mark', 3);
  T('tag', 'for your satisfaction, always...', '', 3, 1);
  var ING = ['cocoa', 'flour', 'sugar', 'butter', 'vanilla', 'egg'],
      NAME = { cocoa: 'COCOA', flour: 'FLOUR', sugar: 'SUGAR',
               butter: 'BUTTER', vanilla: 'VANILLA', egg: 'EGGS' };
  ING.forEach(function (id) {
    L(id, 5);
    T('lb_' + id, NAME[id], 'lb', 5, 1);
  });
  L('pour', 6);
  L('bowl', 7);
  L('bowlf', 7);
  L('whisk', 8);
  L('pan', 10);
  L('plinth_l', 8);
  L('plinth_r', 8, 1);
  L('cake_l', 9);
  L('cake_r', 9);
  L('top_l', 9);
  L('top_r', 9);
  L('plinth_m', 10);
  L('cake_m', 11);
  L('fl_l', 12);
  L('fl_r', 12, 1);
  T('btn', '<a href="https://wa.me/2349136082194?text=Hello%20Jeezy%20Cakes%2C%20I%E2%80%99d%20like%20to%20place%20an%20order." target="_blank" rel="noopener">Order now</a>', '', 13, 1);
  T('phone', '<a href="tel:+2349136082194">+234 913 6082 194</a>', '', 13, 1);

  /* ---------- geometry / states ---------- */
  var W, H, u, ox, oy, K, spread, BELOW, ABOVE, vw, vh, stepPx,
      S, DN, GEO, WOB = 0, DA = FALL.dunes, CREST = FALL_CREST,
      trackTop = 0, navB = 0;
  /* topper insert: how far the topper's bottom edge lands below the
     cake's top edge, as a fraction of cake height. The prompt's plain
     rule is 5 % (no reference INS inset for real cut-outs) - but the
     real cake photos have a domed/swirled top edge that dips up to
     7.6 % of the cake height below the cut-out's top row right under
     the topper's base, so 5 % left the toppers hovering over sky
     (measured gaps: crown 9.6 px DESK, cherries 6.2 px - the crown
     itself was later removed entirely, REPORT item 14).
     Eye-adjusted per prompt line 20: 9 % grounds all three toppers at
     states 6/7 (min contact ~5 px) and still clears the phone by 37 px. */
  var TOP_INS = 0.09;
  function v(a, b) { return K ? b : a; }
  function sx(x) { return W / 2 + (x - W / 2) * spread; }

  function compute() {
    vw = innerWidth; vh = innerHeight;
    K = vw / vh < 0.9 ? 1 : 0; W = K ? 390 : 1440; H = K ? 844 : 900;
    u = Math.min(vw / W, vh / H); ox = (vw - W * u) / 2; oy = (vh - H * u) / 2;
    spread = K ? clamp((vw / u) / 390 * 0.92, 1, 1.55) : 1;
    BELOW = (vh - oy) / u; ABOVE = -oy / u;
    DA = aspect('dunes');
    CREST = clamp(crest(), 0, 0.95);

    /* hill: PEAK-CEILING line (frame units). The spec's 380/338 and our
       earlier crest-line 674/610 pinned the crest position instead, but
       Hd must grow with the raw viewport width (the dunes have to reach
       the left and right edges) and with a short-viewport bottom term —
       on wide/short windows that pulled the dunes' peak ceiling up into
       the headline (reproduced at 1280x720 and 1600x900: line 1 eaten
       by the tallest peaks). Pinning the ceiling keeps line 1 clear at
       every window size; Hd stays width-bound so the dunes always bleed
       edge to edge. __JC_HILL now overrides the ceiling (frame units).
       Eye-adjusted per spec line 20 — measured in-browser:
       DESK 265 -> line1 100 % / line2 ~29 % sunk; PORT 210 -> 100 % /
       ~17 % sunk. */
    var hillQ = (window.__JC_HILL != null) ? window.__JC_HILL : null;
    var dTopPx = oy + (hillQ != null ? hillQ : v(265, 210)) * u,
        Hd = Math.max(vw * DA, W * u * DA, vh - dTopPx + 2);
    if (K) Hd = Math.max(Hd, (vh - dTopPx) * 1.04);
    var dTop = dTopPx;
    GEO = { dw: Hd / DA, dh: Hd, dl: (vw - Hd / DA) / 2, dt: dTop };
    var down = BELOW - (dTop - oy) / u + 40;
    DN = [0, down, down, down, down, down, down, down];
    var fw = v(190, 84) * u, fh = fw * LY.fl_l.a;
    GEO.fw = fw; GEO.fh = fh; GEO.fy = vh - 0.86 * fh;
    GEO.fd = 0.86 * fh + 40 * u;

    S = [{}, {}, {}, {}, {}, {}, {}, {}];
    var D = {
      flour: { a: [[300, 560, 100, -8], [70, 450, 62, -8]],
               g: [[1, 0], [1, 0]], gw: [240, 146],
               c: [[10, -55, 165, 0], [6, -34, 100, 0]] },
      egg: { a: [[1035, 520, 92, 6], [300, 430, 58, 6]],
             g: [[2, 1], [1, 2]], gw: [236, 142],
             c: [[0, 25, 140, 4], [0, 15, 86, 4]] },
      cocoa: { a: [[585, 628, 96, -4], [180, 520, 62, -4]],
               g: [[0, 0], [0, 0]], gw: [230, 138],
               c: [[-120, -20, 150, -10], [-70, -12, 92, -10]] },
      sugar: { a: [[1215, 612, 104, 10], [330, 560, 64, 10]],
               g: [[2, 0], [0, 1]], gw: [228, 136],
               c: [[125, -5, 140, 12], [74, -3, 86, 12]] },
      butter: { a: [[860, 575, 104, -6], [120, 610, 66, -6]],
                g: [[0, 1], [1, 1]], gw: [240, 146],
                c: [[-55, 55, 150, -14], [-34, 34, 92, -14]] },
      vanilla: { a: [[430, 720, 78, 0], [250, 640, 50, 0]],
                 g: [[1, 1], [0, 2]], gw: [180, 110],
                 c: [[75, 58, 108, 8], [46, 36, 66, 8]] }
    };
    var GX = [[292, 720, 1150], [105, 285]],
        GY = [[355, 712], [232, 440, 648]],
        GL = [[188, 548], [140, 348, 556]],
        cx = v(720, 195), cy = v(175, 190);
    var bowlW = v(520, 300), bowlH = bowlW * LY.bowl.a,
        T3 = v(400, 380), T2 = v(640, 620), ic3 = T3 + bowlH * 0.45;
    var IN = {
      cocoa: [[-130, 20, 120, -10], [-70, 12, 70, -10]],
      flour: [[-10, -10, 130, 4], [-4, -8, 76, 4]],
      sugar: [[120, 18, 110, 8], [70, 10, 64, 8]],
      butter: [[-60, 70, 115, -12], [-36, 42, 68, -12]],
      vanilla: [[60, 64, 86, 6], [36, 38, 50, 6]],
      egg: [[0, 40, 108, 10], [0, 24, 62, 10]]
    };
    ING.forEach(function (id) {
      var d = D[id], a = d.a[K], g = d.g[K], gx = GX[K][g[0]],
          gy = GY[K][g[1]], ly = GL[K][g[1]], c = d.c[K], i;
      S[0][id] = { x: a[0], y: a[1], w: a[2], r: a[3], o: 1 };
      S[1][id] = { x: gx, y: gy, w: d.gw[K], r: 0, o: 1 };
      S[2][id] = { x: cx + c[0], y: cy + c[1], w: c[2], r: c[3], o: 1 };
      var nn = IN[id][K];
      S[3][id] = { x: W / 2 + nn[0], y: ic3 + nn[1], w: nn[2], r: nn[3], o: 1 };
      S[4][id] = { x: W / 2 + nn[0], y: ic3 + nn[1], w: nn[2] * 0.6,
                   r: nn[3], o: 0, win: [0.5, 1] };
      for (i = 5; i < 8; i++) {
        S[i][id] = { x: W / 2 + nn[0], y: ic3 + nn[1], w: nn[2] * 0.6,
                     r: nn[3], o: 0 };
      }
      S[0]['lb_' + id] = { x: gx, y: ly + 24, o: 0 };
      S[1]['lb_' + id] = { x: gx, y: ly, o: 1 };
      for (i = 2; i < 8; i++) S[i]['lb_' + id] = { x: gx, y: ly - 14, o: 0 };
    });

    /* headline */
    var hx = v(92, 22), hy = v(224, 262), i;
    for (i = 0; i < 8; i++) S[i].headline = { x: hx, y: hy + DN[i], o: 0.92 };

    /* reference composite (REPORT item 13): the user-supplied photo
       "Pouring Batter into Cake Pan" split at row 847 into pour =
       bowl+stream (676x833) and pan = tin (668x417). Both pieces are
       placed by ONE source-anchored affine
           design x = AX + srcX*S5,  design y = AY + srcY*S5
       with seam row 847 landing exactly on panTop5 - so the cut tiles
       pixel-exactly at every viewport and every scroll position (pour
       and pan share the same rise/exit windows, so the seam holds
       through 4->5 and 5->6 too). */
    var S5 = v(0.70, 0.4438),            /* source px -> design px */
        pW = 676 * S5,                   /* pour piece width = bowl width */
        panW = 668 * S5, panH = panW * LY.pan.a,   /* = 417*S5 */
        panTop5 = v(600, 560),
        AX = W / 2 - 652 * S5,           /* source x 652 (tin centre) at
                                             stage centre */
        AY = panTop5 - 847 * S5,         /* source row 847 at panTop5 */
        pourX = AX + 640 * S5, pourY = AY + 430.5 * S5,
        bowlX = AX + 639.5 * S5, bowlY = AY + 308.5 * S5,
        rise = BELOW + 40 - panTop5;     /* shared 4->5 rise: pour and
                                            pan move in lockstep */
    /* bowl / bowlf (same position always), whisk, pour, pan, BAKES */
    var cy3 = T3 + bowlH / 2,
        B0 = BELOW + 60 + bowlH / 2,
        bY = [B0, B0, T2 + bowlH / 2, cy3, cy3];
    /* bowlf only lives to crossfade into the photo bowl during 4->5
       (o 0 from state 5 on): it tips +12 deg - measured with one mask
       on both arts, the kit batter ellipse sits at -2.0 deg and the
       photo bowl's at +10.0 deg (a test rotation of r=15.8 moved the
       kit PCA by +16.2, so the engine's rotate sign matches the PCA
       convention) - and shrinks to the photo bowl's width while the
       composite rises with the tin on the shared window. Its win starts
       with the composite's on desktop (gap 27.3*(1-tt') px, <=14px at
       comp o=0.5) but later on mobile (v): the port pose starts 155px
       below the kit bowl, so holding bowlf until tt=0.6 keeps the
       mid-crossfade gap at -14px instead of -78px. Supersedes the
       item-12 lip shift: the composite's stream starts at the photo's
       own lip, connected by construction. */
    for (i = 0; i < 8; i++) {
      var st = i < 5 ? { x: W / 2, y: bY[i], w: bowlW, r: 0 }
             : { x: bowlX, y: bowlY, w: pW, r: 12 };
      var b1 = { x: st.x, y: st.y, w: st.w, r: st.r,
                 o: [1, 1, 1, 1, 0, 0, 0, 0][i] },
          b2 = { x: st.x, y: st.y, w: st.w, r: st.r,
                 o: [0, 0, 0, 0, 1, 0, 0, 0][i] };
      if (i === 4) { b1.win = [0.5, 1]; b2.win = [0.5, 1]; }
      if (i === 5) { b1.win = [0.3, 1]; b2.win = [v(0.3, 0.6), 1]; }
      S[i].bowl = b1;
      S[i].bowlf = b2;
    }
    var whW = v(110, 64), whH = whW * LY.whisk.a, whUp = ABOVE - whH,
        whY4 = cy3 + 0.15 * bowlH - whH / 2,
        wy = [whUp, whUp, whUp, whUp, whY4, whUp, whUp, whUp];
    WOB = v(26, 14);
    for (i = 0; i < 8; i++) {
      S[i].whisk = { x: W / 2, y: wy[i], w: whW, r: 0, o: 1 };
    }
    S[4].whisk.win = [0, 0.45];
    S[5].whisk.win = [0, 0.4];

    var fs = v(252, 84),
        yb = Math.max(v(1080, 960), BELOW + fs * 0.7),
        b3 = 250, bUp = b3 - v(420, 300);
    var by = [yb, yb, yb, b3, b3, bUp, bUp, bUp],
        bo = [0, 0, 1, 1, 1, 0, 0, 0];
    for (i = 0; i < 8; i++) S[i].blends = { x: W / 2, y: by[i], o: bo[i] };

    var bw = v(600, 330), bh = bw * LY.cake_m.a, bigTop = v(480, 470);
    /* pour+pan exit together at 5->6: same delta + same window keeps
       the seam closed while the whole scene sweeps up-right (the old
       bowlf fly-out motion); cake_m then rises in place from the tin's
       state-5 spot */
    var dx6 = v(520, 260), dy6 = v(520, 420);
    for (i = 0; i < 5; i++) {
      S[i].pan = { x: W / 2, y: BELOW + 40 + panH / 2, w: panW, r: 0, o: 1 };
    }
    S[5].pan = { x: W / 2, y: panTop5 + panH / 2, w: panW, r: 0, o: 1,
                 win: [0.3, 1] };
    S[6].pan = { x: W / 2 + dx6, y: panTop5 + panH / 2 - dy6, w: panW,
                 r: 0, o: 0, win: [0, 0.6] };
    S[7].pan = { x: W / 2 + dx6, y: panTop5 + panH / 2 - dy6, w: panW,
                 r: 0, o: 0 };

    /* pour: bowl+stream piece of the composite - enters on the shared
       rise window (seam exact at every t) and exits with pan */
    for (i = 0; i < 5; i++) {
      S[i].pour = { x: pourX, y: pourY + rise, w: pW, r: 0, o: 0 };
    }
    S[5].pour = { x: pourX, y: pourY, w: pW, r: 0, o: 1, win: [0.3, 1] };
    S[6].pour = { x: pourX + dx6, y: pourY - dy6, w: pW, r: 0, o: 0,
                  win: [0, 0.6] };
    S[7].pour = { x: pourX + dx6, y: pourY - dy6, w: pW, r: 0, o: 0 };

    /* products */
    var X = v([375, 720, 1065], [76, 195, 314]),
        PT = v([600, 765, 600], [620, 712, 620]),
        PW = v([340, 420, 340], [148, 184, 148]),
        /* spec table: 290/320/290 DESK. Our cake_m photo is much taller
           than the reference's drawn cake (aspect 1.484), so at width 320
           its top edge climbs to y296 and the CTA stack (button 260-306,
           phone 317-342) lands ON the cake - forbidden by spec lines
           311/20. Eye-adjusted middle width 320 -> 252: cake top drops
           to y397, button clears by ~72 px. PORT (140) is untouched: its
           geometry already clears. (The crown that used to ride up into
           the wordmark was removed entirely - REPORT item 14.) */
        CW = v([290, 252, 290], [120, 140, 120]);
    var rise = v(420, 300) + Math.max(0, BELOW - H),
        maxCW = Math.max.apply(null, CW),
        gone = BELOW - Math.min.apply(null, PT) + maxCW * LY.cake_m.a + 60,
        K3 = ['l', 'm', 'r'];
    for (var c = 0; c < 3; c++) {
      var k = K3[c], pa = LY['plinth_' + k].a, ca = LY['cake_' + k].a,
          ta = LY['top_' + k] ? LY['top_' + k].a : 0;
      var py = PT[c] + PW[c] * pa / 2, ch = CW[c] * ca,
          cyy = PT[c] + 6 - ch / 2, tw = CW[c] * 0.34,
          /* prompt override: plain rule, no reference INS inset (real
             cut-outs are cropped to their edges; INS was for the drawn
             cakes' empty head-room) - insert see TOP_INS */
          tyy = PT[c] + 6 - ch + ch * TOP_INS - tw * ta / 2;
      var P0 = { x: X[c], y: py, w: PW[c], r: 0, o: 1 },
          C0 = { x: X[c], y: cyy, w: CW[c], r: 0, o: 1 },
          Tp = { x: X[c], y: tyy, w: tw, r: 0, o: 1 };
      var sets = [['plinth_' + k, P0], ['cake_' + k, C0], ['top_' + k, Tp]];
      sets.forEach(function (p) {
        var id = p[0], oo = p[1];
        if (c === 1 && id !== 'plinth_m') return;
        for (var j = 0; j < 6; j++) {
          S[j][id] = { x: oo.x, y: oo.y + gone, w: oo.w, r: 0, o: 1 };
        }
        S[6][id] = { x: oo.x, y: oo.y + rise, w: oo.w, r: 0, o: 1 };
        S[7][id] = oo;
      });
    }

    /* middle cake morph (crown removed - REPORT item 14) */
    for (i = 0; i < 5; i++) {
      S[i].cake_m = { x: W / 2, y: BELOW + 40 + bh / 2, w: bw, r: 0, o: 0 };
    }
    S[5].cake_m = { x: W / 2, y: panTop5 + panH / 2, w: panW, r: 0, o: 0 };
    S[6].cake_m = { x: W / 2, y: bigTop + bh / 2, w: bw, r: 0, o: 1,
                    win: [0.3, 0.7] };
    var ckm = CW[1], ckh = ckm * LY.cake_m.a;
    S[7].cake_m = { x: X[1], y: PT[1] + 6 - ckh / 2, w: ckm, r: 0, o: 1 };

    /* wordmark + CTA (wordmark is the flier logo image, item 14: the
       old Italiana text measured 385x80 DESK / 260x54 PORT, so the
       image rides the same widths via wmW) */
    var fsM = v(80, 54),
        wmW = v(385, 260),
        wmY = Math.max(v(166, 215), (navB + 6 - oy) / u + fsM * 0.62),
        tagY = wmY + fsM * 0.62 + v(10, 6),
        btnY = tagY + v(58, 50), phY = btnY + v(46, 44);
    for (i = 0; i < 8; i++) {
      var on = i === 7 ? 1 : 0, e = i === 7 ? 0 : 18;
      S[i].mark = { x: W / 2, y: wmY - e, w: wmW, r: 0, o: on };
      S[i].tag = { x: W / 2, y: tagY - e, o: on };
      S[i].btn = { x: W / 2, y: btnY + e, o: on };
      S[i].phone = { x: W / 2, y: phY + e, o: on };
      S[i].field = (i >= 2 && i <= 4) ? 1 : 0;
      S[i].prod = i >= 5 ? 1 : 0;
    }
  }

  /* ---------- sizes ---------- */
  function sizes() {
    var m = Math.min(vw / 1440, vh / 900),
        pad = K ? Math.max(16, vw * 0.055) : Math.max(16, 78 * vw / 1440);
    nav.className = K ? 'p' : '';
    nav.style.padding = (K ? Math.max(14, 22 * u) : Math.max(12, 30 * m)) +
      'px ' + pad + 'px 0';
    nav.querySelector('.brand').style.fontSize =
      (K ? Math.max(18, 22 * u) : Math.max(18, 30 * m)) + 'px';
    var lf = K ? Math.max(11, 11 * u) : Math.max(11, 14 * m);
    Array.prototype.forEach.call(nav.querySelectorAll('li a'),
      function (a) { a.style.fontSize = lf + 'px'; });
    nav.querySelector('ul').style.gap = (K ? 8 : Math.max(14, 40 * m)) + 'px';
    var f = function (id, px) { LY[id].el.style.fontSize = px + 'px'; };
    f('headline', v(128, 46) * u);
    f('blends', v(252, 84) * u);
    f('tag', v(22, 13) * u);
    f('btn', v(18, 14) * u);
    f('phone', v(20, 15) * u);
    ING.forEach(function (id) {
      f('lb_' + id, Math.max(11, v(22, 14) * u));
    });
    var h = LY.headline.el, hx = v(92, 22), maxW = (W - hx - 16) * u;
    if (h.scrollWidth > maxW) {
      h.style.fontSize = parseFloat(h.style.fontSize) * maxW / h.scrollWidth +
        'px';
    }
    dun.style.width = GEO.dw + 'px';
    dun.style.height = GEO.dh + 'px';
    navB = nav.getBoundingClientRect().bottom;
  }

  /* ---------- render ---------- */
  function mix(a, b, t) { return Math.round(lerp(a, b, t)); }
  function render(P, now) {
    now = now || performance.now();
    if (ent0 !== null && P > 0.05) ent0 = null;   /* A5: once the story
                                     moves, the entrance is finished */
    /* D5: one bounce per entry into state 1 — and only after a real
       wheel/touch/key gesture, so spec screenshots stay pixel-exact */
    if (P < 0.75 || P > 1.45) { bncT = -1; bncArmed = true; }
    else if (bncArmed && userAct && !reduce) { bncT = now; bncArmed = false; }
    var i = Math.min(6, Math.floor(P)), t = P - i, A = S[i], B = S[i + 1],
        id, l, a, b, x, y, o, px, py, tt, wr,
        risePx = K ? 30 : 54;
    for (id in LY) {
      l = LY[id]; a = A[id]; b = B[id];
      if (!a || !b) continue;
      tt = b.win ? clamp((t - b.win[0]) / (b.win[1] - b.win[0]), 0, 1) : t;
      wr = 0;
      x = lerp(a.x, b.x, tt);
      y = lerp(a.y, b.y, tt);
      o = lerp(a.o, b.o, tt);
      /* whisk wobble (reference formula, scroll-driven) */
      if (id === 'whisk' && i === 3) {
        var env = clamp((t - 0.45) / 0.15, 0, 1);
        env = env * env * (3 - 2 * env);
        x += Math.sin(t * 31.4159) * env * WOB;
        wr = Math.cos(t * 31.4159) * env * 10;
      }
      px = ox + sx(x) * u;
      py = oy + y * u;
      /* D2 mouse parallax: small per-layer depth, smoothed in frame() */
      var dp = depth(id);
      px += parX * dp;
      py += parY * dp * 0.6;
      /* A5 hero-load choreography: staggered rise + fade after reveal()
         (clocks are ms: delay in ED is seconds -> x1000, ramp 600ms) */
      if (ent0 !== null) {
        var e = clamp((now - ent0 -
                       (ED[id] != null ? ED[id] : 0.22) * 1000) / 600,
                      0, 1),
            et = 1 - (1 - e) * (1 - e) * (1 - e);
        py += (1 - et) * risePx;
        o *= et;
      }
      /* D5 bounce: six ingredients + their labels pop on arrival */
      if (bncT > 0) {
        var gi = id.indexOf('lb_') === 0 ? ING.indexOf(id.slice(3))
                                         : ING.indexOf(id);
        if (gi >= 0) {
          var bt = clamp((now - bncT - gi * 45) / 600, 0, 1);
          if (bt < 1) py -= Math.sin(bt * Math.PI) * 16;
        }
      }
      if (l.txt) {
        l.el.style.transform = 'translate3d(' + px + 'px,' + py + 'px,0)' +
          (l.c ? ' translate(-50%,-50%)' : '');
      } else {
        var w = lerp(a.w, b.w, tt), r = lerp(a.r, b.r, tt) + wr,
            sy = lerp(a.sy == null ? 1 : a.sy, b.sy == null ? 1 : b.sy, tt);
        l.el.style.transform = 'translate3d(' + px + 'px,' + py +
          'px,0) translate(-50%,-50%) rotate(' + r + 'deg) scale(' +
          (w / 400 * u) + ',' + (w / 400 * u * sy) + ')' +
          (l.flip ? ' scaleX(-1)' : '');
      }
      l.el.style.opacity = o;
    }
    var dn = lerp(DN[i], DN[i + 1], t), dEnt = 1;
    if (ent0 !== null) {                    /* A5: dunes rise in too */
      var de = clamp((now - ent0 - 50) / 600, 0, 1);
      dEnt = 1 - (1 - de) * (1 - de) * (1 - de);
    }
    dun.style.transform = 'translate3d(' + (GEO.dl + parX * 5) + 'px,' +
      (GEO.dt + dn * u + (1 - dEnt) * risePx) + 'px,0)';
    var fd = dn > 0 ? GEO.fd * Math.min(1, dn / DN[1]) : 0,
        fs = GEO.fw / 400, cyy = GEO.fy + GEO.fh / 2 + fd;
    LY.fl_l.el.style.transform = 'translate3d(' +
      (-0.06 * GEO.fw + GEO.fw / 2) + 'px,' + cyy + 'px,0)' +
      ' translate(-50%,-50%) scale(' + fs + ')';
    LY.fl_r.el.style.transform = 'translate3d(' +
      (vw - 0.94 * GEO.fw + GEO.fw / 2) + 'px,' + cyy + 'px,0)' +
      ' translate(-50%,-50%) scale(' + fs + ',' + fs + ')';
    var fo = lerp(A.field, B.field, t), po = lerp(A.prod, B.prod, t);
    document.getElementById('bgField').style.opacity = fo;
    document.getElementById('bgProd').style.opacity = po;
    nav.style.color = 'rgb(' + mix(74, 255, fo) + ',' + mix(11, 245, fo) +
      ',' + mix(17, 232, fo) + ')';
    var on = P > 6.5 ? 'auto' : 'none';
    LY.btn.el.style.pointerEvents = on;
    LY.phone.el.style.pointerEvents = on;
  }

  /* ---------- scroll plumbing (reference) ---------- */
  function layout() {
    compute(); sizes(); compute();
    stepPx = Math.max(320, innerHeight);
    track.style.height = (7 * stepPx + innerHeight) + 'px';
    var tr = track.getBoundingClientRect();
    trackTop = tr.top + scrollY;
    stuck = tr.bottom > innerHeight - 2;
  }
  function getP() { return clamp((scrollY - trackTop) / stepPx, 0, 7); }
  var Pd = 0, lastY = 0, dir = 1, lastAt = 0, pend = false,
      touching = false, settle = null, hold = false;
  /* polish round (item 22) state — declared here so layout()/render()
     can read them the moment the IIFE runs */
  var stuck = false, userAct = false, ent0 = null, bncT = -1, bncArmed = true;
  function go(tg, dur) {
    var y1 = trackTop + tg * stepPx;
    if (reduce) { scrollTo(0, y1); return; }
    settle = { t0: performance.now(), y0: scrollY, y1: y1, d: dur * 1000 };
  }
  function ease(t) { return Math.sin(t * Math.PI / 2); }
  addEventListener('scroll', function () {
    /* "stuck" = the stage still owns the viewport. At exactly P=7 the
       track's bottom sits ON the viewport bottom, so the boundary is
       innerHeight-2 (state 7 must keep rail/replay/stickers alive). */
    stuck = track.getBoundingClientRect().bottom > innerHeight - 2;
    if (settle) return;
    var y = scrollY;
    if (y !== lastY) { dir = y > lastY ? 1 : -1; lastY = y; }
    lastAt = performance.now();
    pend = true;
  }, { passive: true });
  ['wheel', 'touchstart'].forEach(function (n) {
    addEventListener(n, function () {
      settle = null;
      hold = false;
      userAct = true;               /* D5: a real human is driving */
      if (n === 'touchstart') touching = true;
    }, { passive: true });
  });
  addEventListener('touchend', function () {
    touching = false;
    lastAt = performance.now();
  }, { passive: true });
  addEventListener('keydown', function (e) {
    userAct = true;                 /* D5: keyboard counts as intent too */
    var P = getP(), k = e.key, tg = null;
    if (scrollY > trackTop + 7 * stepPx - 2 ||
        e.metaKey || e.ctrlKey || e.altKey) return;
    if (k === 'ArrowDown' || k === 'PageDown' || k === ' ') {
      tg = Math.min(7, Math.floor(P + 0.001) + 1);
      if (tg === 7 && P >= 6.999) return;
    } else if (k === 'ArrowUp' || k === 'PageUp') {
      tg = Math.max(0, Math.ceil(P - 0.001) - 1);
    } else if (k === 'Home') tg = 0;
    else if (k === 'End') tg = 7;
    if (tg === null) return;
    e.preventDefault();
    go(tg, clamp(Math.abs(tg - P), 0.35, 1.6));
  });
  function frame(now) {
    var Pt = getP();
    Pd = reduce ? Pt : Pd + (Pt - Pd) * 0.14;
    if (Math.abs(Pt - Pd) < 0.0005) Pd = Pt;
    /* polish round (item 22): smoothing + chrome driven by one loop */
    if (reduce) { parX = parY = tparX = tparY = 0; }
    else {
      parX += (tparX - parX) * 0.075;
      parY += (tparY - parY) * 0.075;
    }
    if (dripI) dripI.style.width = (Pd / 7 * 100).toFixed(2) + '%';
    var pi = Math.round(clamp(Pd, 0, 7));
    if (pi !== lastPi) {                       /* D3 active dot */
      if (railDots[lastPi]) railDots[lastPi].classList.remove('on');
      if (railDots[pi]) railDots[pi].classList.add('on');
      lastPi = pi;
    }
    railEl.classList.toggle('on', stuck);
    skipEl.classList.toggle('on', stuck && Pd < 6.4);
    replayEl.classList.toggle('on', stuck && Pd >= 6.4);
    document.body.classList.toggle('stuck', stuck);
    if (Pd >= 6.4 && !cfOn && !reduce) spawnCf();       /* D1 confetti */
    else if (Pd < 6.2 && cfOn) {
      cfEl.classList.remove('go');
      cfEl.innerHTML = '';
      cfOn = false;
    }
    render(Pd, now);
    if (settle) {
      var kk = (now - settle.t0) / settle.d;
      if (kk >= 1) {
        scrollTo(0, settle.y1);
        settle = null; pend = false; lastY = scrollY;
      } else {
        scrollTo(0, settle.y0 + (settle.y1 - settle.y0) * ease(kk));
      }
    } else if (!hold && pend && !touching && now - lastAt > 140) {
      pend = false;
      var P = getP();
      if (P > 0.001 && P < 6.999) {
        var f = P - Math.floor(P),
            tg = dir > 0 ? (f > 0.12 ? Math.ceil(P) : Math.floor(P))
                         : (f < 0.88 ? Math.floor(P) : Math.ceil(P));
        if (Math.abs(tg - P) > 0.002) go(tg, Math.max(0.25, Math.abs(tg - P)));
      }
    }
    requestAnimationFrame(frame);
  }
  var lastW = innerWidth;
  addEventListener('resize', function () {
    if (innerWidth === lastW && Math.abs(innerHeight - vh) < 120) return;
    var P = getP();
    lastW = innerWidth;
    layout();
    scrollTo(0, trackTop + P * stepPx);
  });

  /* nav links -> smooth scroll (spec 3, no Lenis needed) */
  Array.prototype.forEach.call(
    document.querySelectorAll('#nav a[href^="#"]'), function (a) {
      a.addEventListener('click', function (e) {
        var id = a.getAttribute('href');
        if (!id || id === '#') return;
        var el = document.querySelector(id);
        if (!el) return;
        e.preventDefault();
        scrollTo({ top: el.getBoundingClientRect().top + scrollY,
                   behavior: reduce ? 'auto' : 'smooth' });
      });
    });

  /* ---------- polish round (REPORT item 22) ---------- */
  var dripI = document.querySelector('#drip i'),
      railEl = document.getElementById('rail'),
      skipEl = document.getElementById('skip'),
      replayEl = document.getElementById('replay'),
      cfEl = document.getElementById('cf'),
      railDots = [], lastPi = -1, cfOn = false;

  /* A5 entrance delays (seconds after reveal); default 0.22 for layers
     not listed — hero text first, CTA last */
  var ED = { dunes: 0.05, headline: 0, blends: 0.10, tag: 0.16,
             mark: 0.30, btn: 0.36, phone: 0.42 };
  /* D2 parallax depth per layer (px at full deflection) */
  var DEPTH = { dunes: 5, headline: 7, blends: 7, tag: 8, mark: 9,
                btn: 10, phone: 10, fl_l: 16, fl_r: 16, bowl: 14,
                bowlf: 14, whisk: 15, pour: 14, pan: 14, plinth_l: 20,
                plinth_r: 20, plinth_m: 22, cake_l: 20, cake_r: 20,
                cake_m: 22, top_l: 20, top_r: 20 };
  function depth(id) {
    if (DEPTH[id] != null) return DEPTH[id];
    if (id.indexOf('lb_') === 0) return 12;
    if (ING.indexOf(id) >= 0) return 13;
    return 10;
  }

  /* D1 confetti: paper scraps (rects, not food art) burst at state 7 */
  var CF = ['#FFF5E8', '#D4A437', '#FFE3DC', '#B3121D', '#FFFFFF', '#6B0A12'];
  function spawnCf() {
    var html = '', i;
    for (i = 0; i < 26; i++) {
      html += '<i class="cf" style="left:' + (Math.random() * 100).toFixed(1) +
        '%;width:' + (5 + Math.random() * 6).toFixed(1) +
        'px;height:' + (8 + Math.random() * 10).toFixed(1) +
        'px;background:' + CF[i % CF.length] + ';--dx:' +
        (Math.random() * 120 - 60).toFixed(0) + 'px;--dr:' +
        (180 + Math.random() * 540).toFixed(0) + 'deg;--d:' +
        (1.5 + Math.random() * 1.1).toFixed(2) + 's;--dl:' +
        (Math.random() * 0.5).toFixed(2) + 's"></i>';
    }
    cfEl.classList.remove('go');
    cfEl.innerHTML = html;
    void cfEl.offsetWidth;          /* reflow: (re)start the animation */
    cfEl.classList.add('go');
    cfOn = true;
  }

  /* D3 story rail: eight clickable dots, one per state */
  for (var ri = 0; ri < 8; ri++) {
    (function (n) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', 'Story stage ' + n);
      b.addEventListener('click', function () {
        hold = false; pend = false;
        go(n, clamp(Math.abs(n - Pd), 0.4, 1.4));
      });
      railEl.appendChild(b);
      railDots.push(b);
    })(ri);
  }

  /* D4 skip story -> first content section; replay -> back to the top */
  skipEl.addEventListener('click', function () {
    var el = document.getElementById('baker');
    if (!el) return;
    settle = null; pend = false; hold = false;
    scrollTo({ top: el.getBoundingClientRect().top + scrollY,
               behavior: reduce ? 'auto' : 'smooth' });
  });
  replayEl.addEventListener('click', function () {
    settle = null; pend = false; hold = false;
    go(0, 1.4);
  });

  /* A2 magnetic CTAs + D2 parallax share one pointer stream */
  var parX = 0, parY = 0, tparX = 0, tparY = 0,
      MAGS = Array.prototype.slice.call(
        document.querySelectorAll('#btn a, .ob')),
      fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  function magnetReset() {
    MAGS.forEach(function (el) {
      el.style.setProperty('--mx', '0px');
      el.style.setProperty('--my', '0px');
    });
  }
  addEventListener('pointermove', function (e) {
    if (reduce || e.pointerType === 'touch') return;
    tparX = (e.clientX / innerWidth - 0.5) * 2;
    tparY = (e.clientY / innerHeight - 0.5) * 2;
    if (!fine) return;
    for (var i = 0; i < MAGS.length; i++) {
      var el = MAGS[i], r = el.getBoundingClientRect(),
          dx = e.clientX - (r.left + r.width / 2),
          dy = e.clientY - (r.top + r.height / 2),
          d = Math.sqrt(dx * dx + dy * dy);
      if (d < 150) {
        el.style.setProperty('--mx', clamp(dx * 0.16, -9, 9).toFixed(1) + 'px');
        el.style.setProperty('--my', clamp(dy * 0.16, -7, 7).toFixed(1) + 'px');
      } else {
        el.style.setProperty('--mx', '0px');
        el.style.setProperty('--my', '0px');
      }
    }
  }, { passive: true });
  document.addEventListener('mouseleave', magnetReset);

  /* ---------- assets ---------- */
  function loadAssets() {
    if (!window.fetch) { fetched = true; return Promise.resolve(); }
    return fetch('images/assets.json', { cache: 'no-cache' })
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then(function (j) {
        var k;
        for (k in j) if (j.hasOwnProperty(k)) assets[k] = j[k];
        fetched = true;
        paintAll();
        applyAspects();
        layout();
      })
      .catch(function () {
        fetched = true;
        console.warn('[jeezy] images/assets.json not readable — ' +
          'using built-in placeholder aspects');
      });
  }
  function imgsReady() {
    var imgs = stage.querySelectorAll('img'), ps = [], i;
    for (i = 0; i < imgs.length; i++) {
      if (!imgs[i].complete) {
        ps.push(new Promise(function (res) {
          var im = this;
          im.addEventListener('load', res, { once: true });
          im.addEventListener('error', res, { once: true });
        }.bind(imgs[i])));
      }
    }
    return Promise.all(ps);
  }

  /* ---------- init ---------- */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  try { scrollTo(0, 0); } catch (e) { /* ignore */ }

  layout();
  render(0);
  requestAnimationFrame(frame);

  var assetsP = loadAssets(), revealed = false;
  function reveal() {
    if (revealed) return;
    revealed = true;
    if (!reduce) ent0 = performance.now();   /* A5 choreography clock */
    layout();
    render(getP());
    document.body.classList.add('go');
  }
  Promise.race([
    Promise.all([document.fonts.ready || Promise.resolve(),
                 assetsP.then(imgsReady)]),
    new Promise(function (r) { setTimeout(r, 2500); })   /* failsafe */
  ]).then(reveal, reveal);        /* a rejection must never leave the
                                      stage at opacity 0 forever */
  setTimeout(reveal, 4000);       /* timer belt: immune to promise
                                      failures of any kind */

  window.__JC_OK = true;

  /* QA hooks */
  window.__JC_P = function () { return Pd; };
  window.__JC_STATES = function () { return S; };
  window.__LY = LY;              /* QA: layer registry */
  window.__JC_M = function () {
    return { W: W, H: H, u: u, ox: ox, oy: oy, K: K, spread: spread,
             BELOW: BELOW, ABOVE: ABOVE, trackTop: trackTop,
             stepPx: stepPx, crest: CREST, dunesA: DA };
  };
  window.__JC_GOTO = function (p) {
    p = clamp(p, 0, 7);
    settle = null; pend = false; touching = false;
    hold = true;                 /* QA: freeze the idle-snap so
                                    fractional P holds still */
    var y = trackTop + p * stepPx;
    scrollTo(0, y);
    lastY = y; lastAt = performance.now();
    Pd = p;
    render(p);
  };
  window.__JC_LAYOUT = function () { layout(); render(getP()); };
  window.__JC_BOUNCE = function () { userAct = true; bncArmed = true;
                                     bncT = -1; };  /* QA: arm/restart D5 */
  window.__JC_ENT = function () { return { ent0: ent0, reduce: reduce,
                                           P: getP(), now: performance.now() }; };
})();

/* ============================================================
   Content sections: WhatsApp links, accordions, nav bar,
   scroll reveals (from the reference implementation).
   ============================================================ */
(function () {
  'use strict';
  Array.prototype.forEach.call(document.querySelectorAll('[data-q]'),
    function (a) {
      a.href = 'https://wa.me/2349136082194?text=' + encodeURIComponent(
        'Hello Jeezy Cakes, I’d like a quote for: ' + a.dataset.q + '.');
      a.target = '_blank';
      a.rel = 'noopener';
    });
  Array.prototype.forEach.call(document.querySelectorAll('.acc'),
    function (d, i) {
      var b = d.querySelector('button');
      function set(o) {
        d.classList.toggle('open', o);
        b.setAttribute('aria-expanded', o);
      }
      b.addEventListener('click', function () {
        set(!d.classList.contains('open'));
      });
      if (i === 0) set(true);
    });
  var nv = document.getElementById('nav'), tk = document.getElementById('track');
  function bar() {
    nv.classList.toggle('solid',
      tk.getBoundingClientRect().bottom <= innerHeight + 1);
  }
  addEventListener('scroll', bar, { passive: true });
  bar();
  if (!('IntersectionObserver' in window)) return;
  /* spec 5: sections are visible immediately when reduced motion applies
     (the reference arms the reveal unconditionally - the prompt's text
     wins here, it is an explicit requirement, not a number) */
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
    document.documentElement.classList.add('rvjs');
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12 });
  Array.prototype.forEach.call(document.querySelectorAll('.rv'),
    function (el) { io.observe(el); });
})();
