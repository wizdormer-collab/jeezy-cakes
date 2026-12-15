/* Numeric probe: what does render(P) actually produce? */
const { chromium } = require('playwright-core');

(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto('http://localhost:8137/', { waitUntil: 'load' });
  await page.waitForFunction('window.__JC_OK === true');
  await page.waitForTimeout(700);

  for (const p of [0, 0.5, 1]) {
    await page.evaluate((pp) => window.__JC_GOTO(pp), p);
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    );
    await page.waitForTimeout(350);
    const out = await page.evaluate(() => {
      const S = window.__JC_STATES();
      const P = window.__JC_P();
      const i = Math.min(6, Math.floor(P));
      const t = { P: +P.toFixed(4), i, t: +(P - i).toFixed(4), layers: Object.keys(window.__LY).length };
      ['flour', 'cocoa', 'sugar', 'butter', 'vanilla', 'egg', 'headline'].forEach((id) => {
        const a = S[i][id], b = S[i + 1][id];
        const r = window.__LY[id] && window.__LY[id].el.getBoundingClientRect();
        t[id] = {
          S0: a ? [+a.x.toFixed(0), +a.y.toFixed(0), a.w] : 'MISSING',
          S1: b ? [+b.x.toFixed(0), +b.y.toFixed(0), b.w] : 'MISSING',
          rect: r ? [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] : 'NO-EL',
          op: window.__LY[id] ? window.__LY[id].el.style.opacity : null,
        };
      });
      return t;
    });
    console.log('P=' + p, JSON.stringify(out));
  }
  await browser.close();
})();
