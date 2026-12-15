/* Quick re-shoot: P = 0, 0.5, 1 both viewports -> qa/shots-v2/ */
const { chromium } = require('playwright-core');
const OUT = require('path').join(__dirname, 'shots-v2');
require('fs').mkdirSync(OUT, { recursive: true });

(async () => {
  const b = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const logs = [];
  for (const vp of [{ t: 'desk', w: 1440, h: 900 }, { t: 'port', w: 390, h: 844 }]) {
    const ctx = await b.newContext({ viewport: { width: vp.w, height: vp.h } });
    const page = await ctx.newPage();
    page.on('console', (m) => {
      if (m.type() === 'warning' || m.type() === 'error') logs.push(m.text());
    });
    await page.goto('http://localhost:8137/', { waitUntil: 'load' });
    await page.waitForFunction('window.__JC_OK === true');
    for (const p of [0, 0.5, 1]) {
      await page.evaluate(`window.__JC_GOTO(${p})`);
      await page.evaluate(() => new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r))));
      await page.waitForTimeout(350);
      const got = await page.evaluate('window.__JC_P()');
      const f = `${OUT}/${vp.t}-${String(p).replace('.', 'p')}.png`;
      await page.screenshot({ path: f });
      console.log(`${vp.t} P=${p} -> readback ${got} ${f}`);
    }
    await ctx.close();
  }
  console.log('console issues:', logs.length ? logs.join(' | ') : 'none');
  await b.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
