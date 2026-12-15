const { chromium } = require('playwright-core');
const OUT = require('path').join(__dirname, 'shots-v3');
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const logs = [];
  for (const vp of [{ t: 'desk', w: 1440, h: 900 }, { t: 'port', w: 390, height: 844, h: 844 }]) {
    const ctx = await b.newContext({ viewport: { width: vp.w, height: vp.h } });
    const page = await ctx.newPage();
    page.on('console', (m) => { if (m.type() === 'warning' || m.type() === 'error') logs.push(m.text()); });
    await page.goto('http://localhost:8137/', { waitUntil: 'load' });
    await page.waitForFunction('window.__JC_OK === true');
    for (const p of [5, 6, 7]) {
      await page.evaluate(`window.__JC_GOTO(${p})`);
      await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      await page.waitForTimeout(350);
      const got = await page.evaluate('window.__JC_P()');
      await page.screenshot({ path: `${OUT}/${vp.t}-${p}.png` });
      console.log(`${vp.t} P=${p} -> ${got}`);
    }
    await ctx.close();
  }
  console.log('console:', logs.length ? logs.join(' | ') : 'none');
  await b.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
