/* Probe: dunes/headline geometry at P=0 (DESK + PORT). */
const { chromium } = require('playwright-core');

(async () => {
  const b = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  for (const vp of [{ t: 'desk', w: 1440, h: 900 }, { t: 'port', w: 390, h: 844 }]) {
    const ctx = await b.newContext({ viewport: { width: vp.w, height: vp.h } });
    const page = await ctx.newPage();
    await page.goto('http://localhost:8137/', { waitUntil: 'load' });
    await page.waitForFunction('window.__JC_OK === true');
    await page.evaluate('window.__JC_GOTO(0)');
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      const g = (id) => {
        const el = document.getElementById(id);
        if (!el) return id + ': missing';
        const b = el.getBoundingClientRect();
        const img = el.querySelector('img');
        const cs = getComputedStyle(el);
        let s = `${id}: x=${b.x.toFixed(1)} y=${b.y.toFixed(1)} w=${b.width.toFixed(1)} h=${b.height.toFixed(1)}`;
        if (img) {
          const ib = img.getBoundingClientRect();
          s += ` | img ${ib.x.toFixed(1)},${ib.y.toFixed(1)} ${ib.width.toFixed(1)}x${ib.height.toFixed(1)} nat=${img.naturalWidth}x${img.naturalHeight}`;
        }
        s += ` | tf=${cs.transform} pos=${cs.position}`;
        return s;
      };
      const a = window.__JC_M && window.__JC_M();
      return [
        'M=' + JSON.stringify(a),
        'dunes.crest=' + ((window.__JC_ASSETS && window.__JC_ASSETS().dunes) || {}).crest,
        g('dunes'), g('headline'), g('fl_l'), g('fl_r'),
      ].join('\n');
    });
    console.log(`===== ${vp.t} ${vp.w}x${vp.h} =====`);
    console.log(r);
    await ctx.close();
  }
  await b.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
