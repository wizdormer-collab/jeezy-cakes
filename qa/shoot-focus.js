/* Focus shots for the 4->5->6 pour composite rounds: P = 4/4.5/5/5.5/6
   at 1440x900 and 390x844 -> shots/focus-<view>-p<P>.png.
   Same bootstrap as shoot-v2.js. Run from qa/. */
const { chromium } = require('playwright-core');
const fs = require('fs');

const PS = [4, 4.5, 5, 5.5, 6];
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
    await page.goto('http://localhost:8137/', { waitUntil: 'load' });
    await page.waitForFunction('window.__JC_OK === true', { timeout: 10000 });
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
    await page.waitForTimeout(300);
    for (const p of PS) {
      await page.evaluate((pp) => window.__JC_GOTO(pp), p);
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      );
      await page.waitForTimeout(350);
      const f = `shots/focus-${v.name}-p${String(p).replace('.', '_')}.png`;
      await page.screenshot({ path: f });
    }
    await ctx.close();
  }
  await browser.close();
  fs.writeFileSync('shots/focus-console.log', logs.join('\n') || '(clean)');
  console.log('console:', logs.length ? logs : 'clean');
})();
