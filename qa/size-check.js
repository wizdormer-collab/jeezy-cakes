/* Size extremes + content section screenshots. */
const { chromium } = require('playwright-core');
const OUT = require('path').join(__dirname, 'shots');
require('fs').mkdirSync(OUT, { recursive: true });

const SIZES = [
  { tag: 'small', width: 320, height: 568 },
  { tag: 'huge', width: 2560, height: 1440 },
  { tag: 'land', width: 844, height: 390 },   // landscape phone -> DESK frame
];

(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  for (const s of SIZES) {
    const ctx = await browser.newContext({
      viewport: { width: s.width, height: s.height },
      reducedMotion: 'no-preference', deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto('http://localhost:8137/', { waitUntil: 'load' });
    await page.waitForFunction('window.__JC_OK === true');
    await page.waitForFunction(
      "getComputedStyle(document.querySelector('.nav')).opacity === '1'", null,
      { timeout: 5000 });
    await page.waitForTimeout(300);

    const m = await page.evaluate(() => ({
      mode: window.__JC_M().mode,
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      headlineFits: (() => {
        const h = document.getElementById('headline').getBoundingClientRect();
        return h.left >= 0 && h.right <= window.innerWidth;
      })(),
    }));

    for (const p of [0, 7]) {
      await page.evaluate((v) => window.__JC_GOTO(v), p);
      await page.evaluate(() => new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r))));
      await page.waitForTimeout(100);
      await page.screenshot({ path: `${OUT}/size-${s.tag}-p${p}.png` });
    }
    console.log(`${s.tag} ${s.width}x${s.height}: mode=${m.mode} ` +
      `overflowX=${m.overflowX} headlineFits=${m.headlineFits} ` +
      `errors=${errs.length ? errs.join('|') : 'none'}`);
    await ctx.close();
  }

  // content sections at desk
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
  const page = await ctx.newPage();
  await page.goto('http://localhost:8137/', { waitUntil: 'load' });
  await page.waitForFunction('window.__JC_OK === true');
  await page.waitForTimeout(1500);
  for (const id of ['baker', 'menu', 'flavours', 'how', 'contact']) {
    await page.evaluate((i) => {
      document.getElementById(i).scrollIntoView({ block: 'start' });
    }, id);
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/content-${id}.png` });
  }
  console.log('content shots done');
  await browser.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
