/* Sweep the hill line: for each candidate, render P=0 with and without
   the dunes layer, so Python can measure headline glyph visibility. */
const { chromium } = require('playwright-core');
const fs = require('fs');

const CANDIDATES = {
  desk: { w: 1440, h: 900, hills: [380, 450, 500, 540, 580, 620, 674] },
  port: { w: 390, h: 844, hills: [338, 400, 450, 498, 550, 600] },
};

(async () => {
  fs.mkdirSync('/tmp/hill-sweep', { recursive: true });
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  for (const [name, cfg] of Object.entries(CANDIDATES)) {
    const ctx = await browser.newContext({
      viewport: { width: cfg.w, height: cfg.h },
      reducedMotion: 'no-preference',
      deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    await page.goto('http://localhost:8137/', { waitUntil: 'load' });
    await page.waitForFunction('window.__JC_OK === true');
    await page.waitForTimeout(700);
    for (const hill of cfg.hills) {
      await page.evaluate((h) => { window.__JC_HILL = h; window.__JC_LAYOUT(); }, hill);
      await page.evaluate(() => window.__JC_GOTO(0));
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      );
      await page.waitForTimeout(250);
      await page.screenshot({ path: `/tmp/hill-sweep/${name}-${hill}.png` });
      await page.evaluate(() => { window.__LY.dunes.el.style.display = 'none'; });
      await page.waitForTimeout(80);
      await page.screenshot({ path: `/tmp/hill-sweep/${name}-${hill}-mask.png` });
      await page.evaluate(() => { window.__LY.dunes.el.style.display = ''; });
    }
    await ctx.close();
  }
  await browser.close();
  console.log('sweep shots written');
})();
