/* spec section 8 QA: images, console, network, state-7 overlaps,
   off-screen products, overflow across sizes, reduced motion,
   missing-asset placeholder + pour fallback. Run from qa/. */
const { chromium } = require('playwright-core');

const URL = 'http://localhost:8137/';
const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok });
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  [' + detail + ']' : ''));
};

async function gotoState(page, p) {
  await page.evaluate((pp) => window.__JC_GOTO(pp), p);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForTimeout(350);
}

async function layerRects(page) {
  return page.evaluate(() => {
    const ids = ['mark', 'tag', 'btn', 'phone', 'cake_l', 'cake_m', 'cake_r',
      'top_l', 'top_m', 'top_r', 'plinth_l', 'plinth_m', 'plinth_r'];
    const out = {};
    for (const id of ids) {
      const L = window.__LY[id];
      if (!L) { out[id] = 'MISSING'; continue; }
      const r = L.el.getBoundingClientRect();
      out[id] = {
        x: Math.round(r.x), y: Math.round(r.y),
        w: Math.round(r.width), h: Math.round(r.height),
        op: +getComputedStyle(L.el).opacity,
      };
    }
    const nav = document.querySelector('nav');
    if (nav) {
      const r = nav.getBoundingClientRect();
      out.nav = { x: Math.round(r.x), y: Math.round(r.y),
                  w: Math.round(r.width), h: Math.round(r.height) };
    }
    return out;
  });
}

const hit = (a, b) =>
  a && b && a !== 'MISSING' && b !== 'MISSING' &&
  a.x < b.x + b.w && b.x < a.x + a.w &&
  a.y < b.y + b.h && b.y < a.y + a.h;

(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  /* ---------- A. desktop: images / console / network ---------- */
  let ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference',
  });
  let page = await ctx.newPage();
  const logs = [], ext = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') logs.push(m.type() + ': ' + m.text());
  });
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith('http://localhost:8137') && !u.startsWith('data:')) ext.push(u);
  });
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction('window.__JC_OK === true');
  await page.waitForTimeout(800);

  const imgs = await page.evaluate(() =>
    Array.from(document.images).map((i) => ({
      src: (i.currentSrc || i.src).split('/').pop(), nw: i.naturalWidth })));
  const broken = imgs.filter((i) => !i.nw);
  check('A1 all <img> loaded (naturalWidth>0)',
    imgs.length > 0 && broken.length === 0,
    imgs.length + ' imgs' + (broken.length ? ' broken: ' + JSON.stringify(broken) : ''));

  check('A2 console clean (no errors/warnings)', logs.length === 0,
    logs.join(' | ') || 'clean');
  check('A3 zero external requests', ext.length === 0,
    ext.join(' | ') || 'none');

  const wa = await page.evaluate(() => {
    const b = document.querySelector('#cta a, a#wc, #cta');
    const a = document.querySelector('#cta a') || document.querySelector('a[href*="wa.me"]');
    return a ? a.href : (b ? 'NO-LINK' : 'MISSING');
  });
  check('A4 Order-now links to WhatsApp', /wa\.me\/2349136082194/.test(wa), wa);

  /* ---------- B. state 7 overlap matrix (spec line 311) ---------- */
  const TEXT = ['mark', 'tag', 'btn', 'phone'];
  const PROD = ['cake_l', 'cake_m', 'cake_r', 'top_l', 'top_m', 'top_r',
                'plinth_l', 'plinth_m', 'plinth_r'];

  for (const vp of [{ n: 'DESK', w: 1440, h: 900 }, { n: 'PORT', w: 390, h: 844 }]) {
    if (vp.n === 'PORT') {
      await ctx.close();
      ctx = await browser.newContext({
        viewport: { width: vp.w, height: vp.h }, reducedMotion: 'no-preference',
      });
      page = await ctx.newPage();
      await page.goto(URL, { waitUntil: 'load' });
      await page.waitForFunction('window.__JC_OK === true');
      await page.waitForTimeout(800);
    }
    await gotoState(page, 7);
    const R = await layerRects(page);
    const bad = [];
    for (const t of TEXT) {
      if (R[t] === 'MISSING') { bad.push(t + ' missing'); continue; }
      for (const q of TEXT) {
        if (t < q && hit(R[t], R[q])) bad.push(t + 'x' + q);
      }
      for (const q of PROD) {
        if (hit(R[t], R[q])) bad.push(t + 'x' + q);
      }
      if (R.nav && hit(R[t], R.nav)) bad.push(t + 'xnav');
    }
    check('B1 ' + vp.n + ' P=7 wordmark/CTA clear of nav, cakes, each other',
      bad.length === 0, bad.join(',') || 'no overlaps');
    const g = (id) => R[id] === 'MISSING' ? 'MISSING' :
      [R[id].x, R[id].y, R[id].w, R[id].h, 'op' + R[id].op].join(',');
    console.log('      rects: mark=' + g('mark') + ' tag=' + g('tag') +
      ' btn=' + g('btn') + ' phone=' + g('phone'));
    console.log('              cake_m=' + g('cake_m') + ' top_m=' + g('top_m') +
      ' cake_l=' + g('cake_l') + ' top_l=' + g('top_l') +
      ' cake_r=' + g('cake_r') + ' top_r=' + g('top_r'));
    /* crown clearance detail (DESK) */
    if (vp.n === 'DESK' && R.top_m !== 'MISSING' && R.phone !== 'MISSING') {
      const gap = R.top_m.y - (R.phone.y + R.phone.h);
      check('B2 DESK crown top clears phone bottom by >10px', gap > 10, gap + 'px');
    }
  }

  /* ---------- C. off-screen products before state 6 ---------- */
  for (const vp of [{ n: 'DESK', w: 1440, h: 900 }, { n: 'PORT', w: 390, h: 844 }]) {
    await ctx.close();
    ctx = await browser.newContext({
      viewport: { width: vp.w, height: vp.h }, reducedMotion: 'no-preference',
    });
    page = await ctx.newPage();
    await page.goto(URL, { waitUntil: 'load' });
    await page.waitForFunction('window.__JC_OK === true');
    await page.waitForTimeout(800);
    for (const p of [0, 1, 2, 3, 4, 5]) {
      await gotoState(page, p);
      const R = await layerRects(page);
      const vis = [];
      for (const id of PROD) {
        const r = R[id];
        if (!r || r === 'MISSING') continue;
        if (r.op < 0.01) continue;                     // faded out
        const below = r.y >= vp.h;                     // fully under fold
        const above = r.y + r.h <= 0;                  // fully above top
        if (!below && !above) vis.push(id + '@' + r.y + '..' + (r.y + r.h));
      }
      check('C1 ' + vp.n + ' P=' + p + ' no cake/topper/plinth on screen',
        vis.length === 0, vis.join(',') || 'hidden');
    }
  }

  /* ---------- D. horizontal overflow across sizes ---------- */
  const SIZES = [[320, 568], [390, 844], [844, 390], [768, 1024],
                 [1440, 900], [1920, 1080], [2560, 1440]];
  for (const [w, h] of SIZES) {
    await ctx.close();
    ctx = await browser.newContext({
      viewport: { width: w, height: h }, reducedMotion: 'no-preference',
    });
    page = await ctx.newPage();
    await page.goto(URL, { waitUntil: 'load' });
    await page.waitForFunction('window.__JC_OK === true');
    await page.waitForTimeout(500);
    const ov = [];
    for (const p of [0, 7]) {
      await gotoState(page, p);
      const m = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
        bw: document.body.scrollWidth,
      }));
      if (m.sw > m.cw + 1 || m.bw > m.cw + 1) ov.push('P' + p + ' ' + JSON.stringify(m));
    }
    check('D1 no h-overflow @' + w + 'x' + h, ov.length === 0, ov.join(' | ') || 'ok');
  }

  /* ---------- E. reduced motion renders ---------- */
  await ctx.close();
  ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce',
  });
  page = await ctx.newPage();
  const rmLogs = [];
  page.on('console', (m) => {
    if (m.type() === 'error') rmLogs.push(m.text());
  });
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction('window.__JC_OK === true');
  await page.waitForTimeout(600);
  const rm = await page.evaluate(() => {
    const L = window.__LY.headline;
    const r = L && L.el.getBoundingClientRect();
    const rv = Array.from(document.querySelectorAll('.rv')).slice(0, 6)
      .map((e) => +getComputedStyle(e).opacity);
    return {
      stage: !!document.querySelector('#stage'),
      headlineOp: L ? +getComputedStyle(L.el).opacity : -1,
      headlineRect: r ? [Math.round(r.x), Math.round(r.y)] : null,
      rvOps: rv,
      rvArmed: document.documentElement.classList.contains('rvjs'),
      anim: document.documentElement.classList.contains('no-anim') ||
            matchMedia('(prefers-reduced-motion: reduce)').matches,
    };
  });
  check('E1 reduced-motion: stage + headline visible, sections immediate, no errors',
    rm.stage && rm.headlineOp > 0.9 && rm.anim &&
    rm.rvOps.every((o) => o > 0.5) && !rm.rvArmed && rmLogs.length === 0,
    'stage=' + rm.stage + ' h1op=' + rm.headlineOp +
    ' rv=[' + rm.rvOps.join(',') + '] rvArmed=' + rm.rvArmed +
    ' errs=' + (rmLogs.join('|') || 'none'));

  /* ---------- F. missing-file placeholder + pour fallback ---------- */
  await ctx.close();
  ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference',
  });
  page = await ctx.newPage();
  const warns = [];
  page.on('console', (m) => { if (m.type() === 'warning') warns.push(m.text()); });
  await page.route('**/images/i_flour.webp', (r) => r.abort());
  await page.route('**/images/pour.webp', (r) => r.abort());
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction('window.__JC_OK === true');
  await page.waitForTimeout(800);
  const fb = await page.evaluate(() => {
    const ph = document.querySelectorAll('.L .ph');
    const pour = window.__LY.pour && window.__LY.pour.el;
    return {
      phCount: ph.length,
      phText: ph.length ? ph[0].textContent.trim().slice(0, 40) : '',
      pourFallback: !!(pour && pour.classList.contains('is-pourfb')),
      pourTag: pour ? pour.tagName : 'none',
    };
  });
  check('F1 missing i_flour -> labelled placeholder (.L .ph) + console.warn',
    fb.phCount >= 1 && warns.some((w) => /i_flour/.test(w)),
    'ph=' + fb.phCount + ' text="' + fb.phText + '" warns=' + warns.length);
  check('F2 missing pour -> .is-pourfb gradient bar (spec 1.1)',
    fb.pourFallback, 'class=' + fb.pourFallback);

  await browser.close();
  const fails = results.filter((r) => !r.ok);
  console.log('\n' + (results.length - fails.length) + '/' + results.length + ' passed');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
