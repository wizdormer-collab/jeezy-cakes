/* v2 QA screenshots: P = 0–7 + 3.5/4.5/5.5 at 1440x900 and 390x844,
   reducedMotion 'no-preference', chromium at /usr/bin/chromium. */
const { chromium } = require('playwright-core');
const fs = require('fs');

const PS = [0, 0.5, 1, 2, 3, 3.5, 4, 4.5, 5, 5.5, 6, 7];
const VIEWS = [
  { name: 'desk', width: 1440, height: 900 },
  { name: 'port', width: 390, height: 844 },
];

(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const logs = [];
  const ext = [];
  for (const v of VIEWS) {
    const ctx = await browser.newContext({
      viewport: { width: v.width, height: v.height },
      reducedMotion: 'no-preference',
      deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    page.on('console', (m) => {
      if (m.type() === 'warning' || m.type() === 'error') {
        logs.push(`[${v.name}] ${m.type()}: ${m.text()}`);
      }
    });
    page.on('pageerror', (e) => logs.push(`[${v.name}] pageerror: ${e.message}`));
    page.on('request', (r) => {
      if (!r.url().startsWith('http://localhost:8137')) ext.push(r.url());
    });
    await page.goto('http://localhost:8137/', { waitUntil: 'load' });
    await page.waitForFunction('window.__JC_OK === true', { timeout: 10000 });
    /* race-free capture: fonts applied + the 1 s stage/nav load fade at
       full opacity (a mid-fade frame washes every colour toward cream
       and eats ~10 % of the headline's red pixels) */
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(
      () => {
        const o = (id) => {
          const e = document.getElementById(id);
          return !e || parseFloat(getComputedStyle(e).opacity) >= 0.999;
        };
        return o('stage') && o('nav');
      },
      { timeout: 6000 }
    ).catch(() => {});
    await page.waitForTimeout(300); /* settle */
    for (const p of PS) {
      await page.evaluate((pp) => window.__JC_GOTO(pp), p);
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      );
      await page.waitForTimeout(350);
      const f = `shots/v2-${v.name}-p${String(p).replace('.', '_')}.png`;
      await page.screenshot({ path: f });
    }
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync('shots/v2-console.log', logs.join('\n') || '(clean)');
  fs.writeFileSync('shots/v2-external.log', ext.join('\n') || '(none)');
  console.log('console:', logs.length ? logs : 'clean');
  console.log('external requests:', ext.length ? ext : 'none');
})();
