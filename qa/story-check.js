/* Scroll-story QA: screenshot P = 0, 0.5, 1..7 at both viewports. */
const { chromium } = require('playwright-core');

const BASE = 'http://localhost:8137/';
const OUT = require('path').join(__dirname, 'shots');
require('fs').mkdirSync(OUT, { recursive: true });
const PS = [0, 0.5, 1, 2, 3, 4, 5, 6, 7];
const VPS = [
  { tag: 'desk', width: 1440, height: 900 },
  { tag: 'port', width: 390, height: 844 },
];

(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const logs = [];
  for (const vp of VPS) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      reducedMotion: 'no-preference',
      deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    page.on('console', (m) => {
      if (m.type() === 'warning' || m.type() === 'error') {
        logs.push(`[${vp.tag}] ${m.type()}: ${m.text()}`);
      }
    });
    page.on('pageerror', (e) => logs.push(`[${vp.tag}] pageerror: ${e.message}`));

    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction('window.__JC_OK === true', null, { timeout: 5000 });
    // wait for the load fade to finish
    await page.waitForFunction(
      "getComputedStyle(document.querySelector('.nav')).opacity === '1'", null,
      { timeout: 5000 });
    await page.waitForTimeout(300);

    for (const p of PS) {
      await page.evaluate((v) => window.__JC_GOTO(v), p);
      // force a fresh compositor frame before capturing (headless quirk)
      await page.evaluate(() => new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r))));
      await page.waitForTimeout(120);
      const diag = await page.evaluate(() => ({
        P: window.__JC_P(),
        y: window.scrollY,
        cocoa: document.getElementById('i_cocoa').style.transform,
        nav: getComputedStyle(document.querySelector('.nav')).opacity,
      }));
      const name = `story-${vp.tag}-${String(p).replace('.', 'p')}.png`;
      await page.screenshot({ path: `${OUT}/${name}` });
      console.log(`${vp.tag} P=${p} -> P=${diag.P.toFixed(3)} y=${diag.y} nav=${diag.nav} ${diag.cocoa} ${name}`);
    }
    // acceptance probe at state 7: CTA / wordmark vs nav and cakes
    const overlap = await page.evaluate(() => {
      const r = (s) => { const el = document.querySelector(s);
        if (!el) return null; const b = el.getBoundingClientRect();
        return { s, x: b.x, y: b.y, r: b.right, b: b.bottom }; };
      const boxes = ['#nav', '#mark', '#tag', '#cta', '#cake_m', '#top_m',
                     '#cake_l', '#top_l', '#cake_r', '#top_r',
                     '#p_l', '#p_r', '#p_m'].map(r).filter(Boolean);
      const hits = [];
      const ov = (a, b) => a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
      for (let i = 0; i < boxes.length; i++)
        for (let j = i + 1; j < boxes.length; j++)
          if (ov(boxes[i], boxes[j])) hits.push(`${boxes[i].s}∩${boxes[j].s}`);
      return hits;
    });
    console.log(`${vp.tag} state-7 overlaps:`,
      overlap.length ? overlap.join(', ') : 'none');

    await ctx.close();
  }
  await browser.close();
  console.log('--- console warnings/errors ---');
  console.log(logs.length ? logs.join('\n') : '(none)');
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
