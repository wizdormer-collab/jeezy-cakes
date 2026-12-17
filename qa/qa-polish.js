/* Polish round QA (REPORT item 22): numeric checks for A2 magnetic
   CTAs, A4 progress drip, A5 hero choreography, B1 grain overlay,
   B5 sticker badges, C1 sticky WhatsApp bar, D1 confetti, D2 mouse
   parallax, D3 story rail, D4 skip/replay, D5 ingredient bounce.
   Separate from qa-suite-v2.js (the 29 checks) — run: node qa-polish.js */
const { chromium } = require('playwright-core');
const zlib = require('zlib');

const URL = 'http://localhost:8137/';
const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok });
  console.log((ok ? 'PASS  ' : 'FAIL  ') + name + (detail ? '  [' + detail + ']' : ''));
};

async function newPage(browser, opts = {}) {
  const ctx = await browser.newContext({
    viewport: opts.vp || { width: 1440, height: 900 },
    reducedMotion: opts.reduce ? 'reduce' : 'no-preference',
  });
  const page = await ctx.newPage();
  page.logs = [];
  page.ext = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') page.logs.push(m.type() + ': ' + m.text());
  });
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith('http://localhost:8137') && !u.startsWith('data:')) page.ext.push(u);
  });
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction('window.__JC_OK === true');
  page.close = () => ctx.close();
  return page;
}

async function gotoState(page, p) {
  await page.evaluate((pp) => window.__JC_GOTO(pp), p);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForTimeout(350);
}

/* minimal PNG reader (8-bit RGB/RGBA, filters 0-4) for numeric
   screenshot verdicts — no image libraries in this repo */
function readPNG(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a png');
  let off = 8, w, h, ctype, idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off), type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      w = data.readUInt32BE(0); h = data.readUInt32BE(4);
      if (data[8] !== 8) throw new Error('bit depth ' + data[8]);
      ctype = data[9];
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  const ch = ctype === 6 ? 4 : ctype === 2 ? 3 : null;
  if (!ch) throw new Error('color type ' + ctype);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * ch, out = Buffer.alloc(stride * h);
  const paeth = (a, b, c) => {
    const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], rs = y * stride, ps = rs - stride;
    for (let i = 0; i < stride; i++) {
      const x = raw[y * (stride + 1) + 1 + i];
      const a = i >= ch ? out[rs + i - ch] : 0;
      const b = y > 0 ? out[ps + i] : 0;
      const c = (i >= ch && y > 0) ? out[ps + i - ch] : 0;
      let v;
      if (f === 0) v = x;
      else if (f === 1) v = x + a;
      else if (f === 2) v = x + b;
      else if (f === 3) v = x + ((a + b) >> 1);
      else v = x + paeth(a, b, c);
      out[rs + i] = v & 255;
    }
  }
  return { w, h, ch, data: out };
}

function patchStats(png, x, y, w, h) {
  let n = 0, sum = 0, sum2 = 0;
  for (let j = y; j < y + h; j++) {
    for (let i = x; i < x + w; i++) {
      const o = (j * png.w + i) * png.ch;
      const lum = 0.299 * png.data[o] + 0.587 * png.data[o + 1] + 0.114 * png.data[o + 2];
      n++; sum += lum; sum2 += lum * lum;
    }
  }
  const mean = sum / n;
  return { mean, std: Math.sqrt(Math.max(0, sum2 / n - mean * mean)) };
}

(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  /* ---------- P1 hygiene: console / network / images ---------- */
  let page = await newPage(browser);
  await page.waitForTimeout(800);
  const imgs = await page.evaluate(() =>
    Array.from(document.images).map((i) => ({ src: (i.currentSrc || i.src).split('/').pop(), nw: i.naturalWidth })));
  const broken = imgs.filter((i) => !i.nw);
  check('P1a all <img> loaded incl. new chrome', imgs.length > 0 && broken.length === 0,
    imgs.length + ' imgs' + (broken.length ? ' broken: ' + JSON.stringify(broken) : ''));
  check('P1b console clean on polish build', page.logs.length === 0, page.logs.join(' | ') || 'clean');
  check('P1c zero external requests', page.ext.length === 0, page.ext.join(' | ') || 'none');
  const cta = await page.evaluate(() => ({
    stage: document.querySelector('#btn a').href,
    bar: document.querySelector('#waBar').href,
  }));
  check('P1d stage CTA + sticky bar both wa.me/2349136082194',
    /wa\.me\/2349136082194/.test(cta.stage) && /wa\.me\/2349136082194/.test(cta.bar),
    'stage=' + cta.stage.slice(0, 60));

  /* ---------- P2 A4 progress drip: width tracks P/7 ---------- */
  const dripW = async (p) => {
    await gotoState(page, p);
    return page.evaluate(() => document.querySelector('#drip i').getBoundingClientRect().width);
  };
  const d0 = await dripW(0), d35 = await dripW(3.5), d7 = await dripW(7);
  check('P2 drip width 0% -> 50% -> 100% across the story',
    d0 <= 1 && Math.abs(d35 - 1440 * 0.5) <= 8 && Math.abs(d7 - 1440) <= 3,
    `P0=${d0.toFixed(1)} P3.5=${d35.toFixed(1)} P7=${d7.toFixed(1)} (target 0/720/1440)`);

  /* ---------- P3 B1 grain: A/B screenshot noise proof ---------- */
  await gotoState(page, 0);
  await page.waitForTimeout(200);
  const clip = { x: 600, y: 150, width: 60, height: 60 };
  const shotA = await page.screenshot({ clip });
  const gr = await page.evaluate(() => {
    const el = document.getElementById('grain');
    const cs = getComputedStyle(el);
    return { bg: cs.backgroundImage, op: cs.opacity, size: cs.backgroundSize };
  });
  await page.evaluate(() => { document.getElementById('grain').style.display = 'none'; });
  await page.waitForTimeout(120);
  const shotB = await page.screenshot({ clip });
  await page.evaluate(() => { document.getElementById('grain').style.display = ''; });
  const sA = patchStats(readPNG(shotA), 0, 0, 60, 60);
  const sB = patchStats(readPNG(shotB), 0, 0, 60, 60);
  check('P3a grain tile wired (bg-image + 128px + opacity .05)',
    /grain\.png/.test(gr.bg) && gr.size === '128px 128px' &&
    Math.abs(parseFloat(gr.op) - 0.05) < 0.001,
    `bg=${gr.bg.slice(0, 60)} size=${gr.size} op=${gr.op}`);
  check('P3b grain adds measurable pixel noise (A/B patch stddev/mean)',
    sA.std >= 1.5 && sA.std - sB.std >= 0.5 && sA.mean <= sB.mean - 0.3,
    `with grain: std=${sA.std.toFixed(2)} mean=${sA.mean.toFixed(2)} | without: std=${sB.std.toFixed(2)} mean=${sB.mean.toFixed(2)}`);

  await page.close();

  /* ---------- P4 A5 hero-load choreography ---------- */
  page = await newPage(browser);
  await page.waitForFunction("document.body.classList.contains('go')");
  const early = await page.evaluate(() => {
    const L = window.__LY.headline;
    return { op: +getComputedStyle(L.el).opacity, y: L.el.getBoundingClientRect().y };
  });
  await page.waitForTimeout(1500);
  const late = await page.evaluate(() => {
    const L = window.__LY.headline;
    return { op: +getComputedStyle(L.el).opacity, y: L.el.getBoundingClientRect().y };
  });
  check('P4 headline enters low+late, settles visible at final y',
    early.op < 0.5 && late.op >= 0.9 && early.y - late.y >= 15,
    `op ${early.op.toFixed(2)} -> ${late.op.toFixed(2)}, y ${early.y.toFixed(0)} -> ${late.y.toFixed(0)} (rise ${(early.y - late.y).toFixed(0)}px)`);
  check('P4b console clean through the entrance', page.logs.length === 0,
    page.logs.join(' | ') || 'clean');
  await page.close();

  /* ---------- P5 A5 reduced motion: no entrance offsets ---------- */
  page = await newPage(browser, { reduce: true });
  await page.waitForFunction("document.body.classList.contains('go')");
  const rEarly = await page.evaluate(() => {
    const L = window.__LY.headline;
    return { op: +getComputedStyle(L.el).opacity, y: L.el.getBoundingClientRect().y };
  });
  await page.waitForTimeout(1200);
  const rLate = await page.evaluate(() => {
    const L = window.__LY.headline;
    return { op: +getComputedStyle(L.el).opacity, y: L.el.getBoundingClientRect().y };
  });
  check('P5 reduce: headline final from frame one (no rise/fade)',
    rEarly.op >= 0.9 && Math.abs(rEarly.y - rLate.y) <= 1,
    `op=${rEarly.op.toFixed(2)} y ${rEarly.y.toFixed(1)} -> ${rLate.y.toFixed(1)}`);
  await page.close();

  /* ---------- P6 D5 ingredient bounce (armed) vs idle stability ---------- */
  page = await newPage(browser);
  await page.waitForTimeout(600);
  await gotoState(page, 1);
  await page.waitForTimeout(700);            /* let P settle at 1 first */
  /* restart the bounce deterministically: arming on arrival raced the
     goto() lerp, so the envelope could finish before the first sample */
  const settled = await page.evaluate(() =>
    window.__LY.cocoa.el.getBoundingClientRect().y);
  await page.evaluate(() => window.__JC_BOUNCE());
  let peak = 0;                              /* max |y - settled| while flying */
  for (let i = 0; i < 10; i++) {
    await page.waitForTimeout(100);
    const y = await page.evaluate(() =>
      window.__LY.cocoa.el.getBoundingClientRect().y);
    peak = Math.max(peak, Math.abs(y - settled));
  }
  await page.waitForTimeout(600);            /* bounce finished */
  const b2 = await page.evaluate(() => window.__LY.cocoa.el.getBoundingClientRect().y);
  await page.waitForTimeout(300);
  const b3 = await page.evaluate(() => window.__LY.cocoa.el.getBoundingClientRect().y);
  check('P6a bounce pops cocoa ~8px on arrival (user gesture)',
    peak >= 6, `max Δ${peak.toFixed(1)}px off the settled y=${settled.toFixed(1)}`);
  check('P6b idle at P=1 stays spec-exact (no drift after bounce)',
    Math.abs(b3 - b2) <= 1.5, `y ${b2.toFixed(1)} -> ${b3.toFixed(1)}`);

  /* ---------- P7 D1 confetti at state 7, cleared on exit ---------- */
  await gotoState(page, 7);
  await page.waitForTimeout(900);
  const cf1 = await page.evaluate(() => {
    const els = Array.from(document.querySelectorAll('#cf .cf'));
    const vh = innerHeight;
    return {
      n: els.length,
      vis: els.filter((e) => +getComputedStyle(e).opacity > 0.5 &&
        (() => { const r = e.getBoundingClientRect(); return r.y > -40 && r.y < vh; })()).length,
      go: document.getElementById('cf').classList.contains('go'),
    };
  });
  await gotoState(page, 5.5);
  await page.waitForTimeout(150);
  const cf2 = await page.evaluate(() => document.querySelectorAll('#cf .cf').length);
  check('P7a confetti bursts at P=7 (>=20 scraps, >=12 visible in stage)',
    cf1.go && cf1.n >= 20 && cf1.vis >= 12,
    `n=${cf1.n} visible=${cf1.vis} go=${cf1.go}`);
  check('P7b confetti clears when the story leaves state 7', cf2 === 0, 'n=' + cf2);

  /* ---------- P8 B5 stickers: on while stuck, off over content ---------- */
  await gotoState(page, 0);
  await page.waitForTimeout(700);
  const stOn = await page.evaluate(() => {
    const out = {};
    for (const id of ['stkLagos', 'stkWa']) {
      const el = document.getElementById(id), r = el.getBoundingClientRect(),
            cs = getComputedStyle(el);
      out[id] = { op: +cs.opacity, tf: cs.transform,
                  inside: r.x >= 0 && r.y >= 0 &&
                         r.right <= innerWidth && r.bottom <= innerHeight };
    }
    out.stuck = document.body.classList.contains('stuck');
    return out;
  });
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(800);
  const stOff = await page.evaluate(() => ({
    op: +getComputedStyle(document.getElementById('stkLagos')).opacity,
    stuck: document.body.classList.contains('stuck'),
  }));
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(400);
  const rotated = (m) => m && m !== 'none' && m !== 'matrix(1, 0, 0, 1, 0, 0)';
  check('P8a stickers visible + rotated + inside viewport while stuck',
    stOn.stuck && stOn.stkLagos.op > 0.95 && stOn.stkWa.op > 0.95 &&
    stOn.stkLagos.inside && stOn.stkWa.inside &&
    rotated(stOn.stkLagos.tf) && rotated(stOn.stkWa.tf),
    `lagos op=${stOn.stkLagos.op} inside=${stOn.stkLagos.inside} tf=${stOn.stkLagos.tf.slice(0, 28)} | wa op=${stOn.stkWa.op} inside=${stOn.stkWa.inside}`);
  check('P8b stickers fade out over the content sections',
    !stOff.stuck && stOff.op <= 0.05, `stuck=${stOff.stuck} op=${stOff.op}`);

  /* ---------- P9 D3 story rail: 8 dots, active tracks P, click navigates ---------- */
  await gotoState(page, 3);
  await page.waitForTimeout(450);
  const rail3 = await page.evaluate(() => {
    const dots = Array.from(document.querySelectorAll('#rail button'));
    const rail = document.getElementById('rail');
    return {
      n: dots.length,
      on: dots.map((d, i) => (d.classList.contains('on') ? i : -1)).filter((i) => i >= 0),
      visible: getComputedStyle(rail).visibility === 'visible' &&
               +getComputedStyle(rail).opacity > 0.9,
    };
  });
  await page.evaluate(() => document.querySelectorAll('#rail button')[6].click());
  const t0 = Date.now();
  let p6 = -1;
  while (Date.now() - t0 < 5000) {
    p6 = await page.evaluate(() => window.__JC_P());
    if (Math.abs(p6 - 6) < 0.05) break;
    await page.waitForTimeout(100);
  }
  const at6 = await page.evaluate(() => {
    const m = window.__JC_M();
    return { y: scrollY, want: m.trackTop + 6 * m.stepPx };
  });
  check('P9a rail shows 8 dots, dot 4 active at P=3, rail visible',
    rail3.n === 8 && rail3.on.length === 1 && rail3.on[0] === 3 && rail3.visible,
    `n=${rail3.n} on=[${rail3.on}] visible=${rail3.visible}`);
  check('P9b clicking dot 7 lands on state 6 (P≈6, scrollY exact)',
    Math.abs(p6 - 6) < 0.08 && Math.abs(at6.y - at6.want) <= 12,
    `P=${p6.toFixed(3)} scrollY=${at6.y.toFixed(0)} want=${at6.want.toFixed(0)}`);

  /* ---------- P10 D4 skip story / replay story ---------- */
  await gotoState(page, 1);
  const vis1 = await page.evaluate(() => ({
    skip: document.getElementById('skip').classList.contains('on'),
    replay: document.getElementById('replay').classList.contains('on'),
  }));
  await page.evaluate(() => document.getElementById('skip').click());
  const bakeTop = await page.evaluate(() => {
    const el = document.getElementById('baker');
    return el.getBoundingClientRect().top + scrollY;
  });
  /* wait for the smooth scroll to actually finish (position stable),
     not just to come within 40px — a still-running smooth scroll
     would overwrite the next goto()'s instant jump */
  {
    const t0 = Date.now();
    let last = -1, stable = 0, y = -1;
    while (stable < 3 && Date.now() - t0 < 12000) {
      y = await page.evaluate(() => scrollY);
      if (y === last) stable++; else { stable = 0; last = y; }
      await page.waitForTimeout(150);
    }
  }
  const afterSkip = await page.evaluate(() => ({
    y: scrollY, stuck: document.body.classList.contains('stuck'),
    skip: document.getElementById('skip').classList.contains('on'),
  }));
  await gotoState(page, 7);
  await page.waitForTimeout(450);
  const vis7 = await page.evaluate(() => ({
    skip: document.getElementById('skip').classList.contains('on'),
    replay: document.getElementById('replay').classList.contains('on'),
  }));
  await page.evaluate(() => document.getElementById('replay').click());
  await page.waitForFunction(() => scrollY < 8, null, { timeout: 9000 }).catch(() => {});
  await page.waitForTimeout(250);        /* let the settle land exactly */
  const afterRep = await page.evaluate(() => ({ y: scrollY, stuck: document.body.classList.contains('stuck') }));
  check('P10a skip button shows mid-story, jumps to #baker, hides after',
    vis1.skip && !vis1.replay && Math.abs(afterSkip.y - bakeTop) < 40 &&
    !afterSkip.stuck && !afterSkip.skip,
    `atP1 skip=${vis1.skip} | landed y=${afterSkip.y.toFixed(0)} want=${bakeTop.toFixed(0)} stuck=${afterSkip.stuck}`);
  check('P10b replay appears at state 7, returns to the very top',
    !vis7.skip && vis7.replay && afterRep.y < 8 && afterRep.stuck,
    `atP7 replay=${vis7.replay} skip=${vis7.skip} | final y=${afterRep.y} stuck=${afterRep.stuck}`);
  check('P10c console clean through bounce/confetti/stickers/rail/skip',
    page.logs.length === 0, page.logs.join(' | ') || 'clean');

  await page.close();

  /* ---------- P11 C1 sticky WhatsApp bar ---------- */
  page = await newPage(browser, { vp: { width: 390, height: 844 } });
  await page.waitForTimeout(700);
  const barP = await page.evaluate(() => {
    const el = document.getElementById('waBar'), r = el.getBoundingClientRect(),
          cs = getComputedStyle(el);
    return { disp: cs.display, x: Math.round(r.x), y: Math.round(r.y),
             w: Math.round(r.width), h: Math.round(r.height),
             bottomGap: Math.round(innerHeight - r.bottom),
             txt: el.textContent.trim(), href: el.href };
  });
  const gaps = await (async () => {
    await gotoState(page, 7);
    const g7 = await page.evaluate(() => {
      const ph = window.__LY.phone.el.getBoundingClientRect();
      const bar = document.getElementById('waBar').getBoundingClientRect();
      const rp = document.getElementById('replay').getBoundingClientRect();
      return { phone: Math.round(bar.top - ph.bottom),
               replay: Math.round(bar.top - rp.bottom) };
    });
    await gotoState(page, 1);
    await page.waitForTimeout(450);
    const g1 = await page.evaluate(() => {
      const bar = document.getElementById('waBar').getBoundingClientRect();
      const sk = document.getElementById('skip').getBoundingClientRect();
      return Math.round(bar.top - sk.bottom);
    });
    return { phone: g7.phone, replay: g7.replay, skip: g1 };
  })();
  const phoneGap = gaps.phone;
  await page.close();
  const pageD = await newPage(browser);
  const barD = await pageD.evaluate(() => getComputedStyle(document.getElementById('waBar')).display);
  await pageD.close();
  check('P11a PORT: bar fixed full-width at the bottom, wa.me link',
    barP.disp === 'flex' && barP.x === 0 && barP.w === 390 && barP.bottomGap <= 2 &&
    /Order via WhatsApp/.test(barP.txt) && /wa\.me\/2349136082194/.test(barP.href),
    `disp=${barP.disp} x=${barP.x} w=${barP.w} h=${barP.h} gap=${barP.bottomGap} txt="${barP.txt}"`);
  check('P11b PORT P=7: bar clears the phone number by >40px', phoneGap > 40, phoneGap + 'px');
  check('P11c DESK: bar hidden', barD === 'none', 'display=' + barD);
  check('P11d PORT: skip + replay pills lift clear of the bar (≥8px)',
    gaps.skip >= 8 && gaps.replay >= 8,
    `skipGap=${gaps.skip}px replayGap=${gaps.replay}px`);

  /* ---------- P12 A2 magnetic CTAs ---------- */
  page = await newPage(browser);
  await page.waitForTimeout(600);
  const mag = await page.evaluate(() => {
    const el = document.querySelector('#custom a.ob');
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  await page.waitForTimeout(300);
  const mag0 = await page.evaluate(() =>
    document.querySelector('#custom a.ob').getBoundingClientRect().x);
  await page.mouse.move(mag.x + mag.w / 2 + 50, mag.y + mag.h / 2 + 30);
  await page.waitForTimeout(450);
  const mag1 = await page.evaluate(() =>
    document.querySelector('#custom a.ob').getBoundingClientRect().x);
  await page.mouse.move(10, 10);
  await page.waitForTimeout(450);
  const mag2 = await page.evaluate(() =>
    document.querySelector('#custom a.ob').getBoundingClientRect().x);
  check('P12 CTA leans toward the cursor and springs back',
    mag1 - mag0 >= 2 && Math.abs(mag2 - mag0) <= 1.5,
    `x ${mag0.toFixed(1)} -> ${mag1.toFixed(1)} (lean +${(mag1 - mag0).toFixed(1)}) -> ${mag2.toFixed(1)} (back)`);

  /* ---------- P13 D2 mouse parallax: depth-scaled shift ---------- */
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(500);
  const px = async () => page.evaluate(() => ({
    h: window.__LY.headline.el.getBoundingClientRect().x,
    c: window.__LY.cake_m.el.getBoundingClientRect().x,
  }));
  await page.mouse.move(30, 300);
  await page.waitForTimeout(800);
  const pL = await px();
  await page.mouse.move(1410, 300);
  await page.waitForTimeout(800);
  const pR = await px();
  const dH = Math.abs(pR.h - pL.h), dC = Math.abs(pR.c - pL.c);
  check('P13 parallax: layers shift with the pointer, deeper layers move more',
    dH >= 5 && dC > dH + 5,
    `headline Δ${dH.toFixed(1)}px, cake_m Δ${dC.toFixed(1)}px (left->right)`);

  check('P14 console clean on the parallax/magnetic page',
    page.logs.length === 0, page.logs.join(' | ') || 'clean');
  check('P14b no external requests on the parallax/magnetic page',
    page.ext.length === 0, page.ext.join(' | ') || 'none');

  await browser.close();
  const fails = results.filter((r) => !r.ok);
  console.log('\n' + (results.length - fails.length) + '/' + results.length + ' passed');
  process.exit(fails.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
