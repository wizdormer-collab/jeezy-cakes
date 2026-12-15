const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
  for (const vp of [{w:2560,h:1440},{w:320,h:568},{w:844,h:390}]) {
    const ctx = await b.newContext({ viewport: { width: vp.w, height: vp.h }, reducedMotion: 'no-preference' });
    const p = await ctx.newPage();
    await p.goto('http://localhost:8137/', { waitUntil: 'load' });
    await p.waitForFunction('window.__JC_OK === true');
    await p.waitForTimeout(400);
    const r = await p.evaluate(() => {
      const g = (id) => { const b = document.getElementById(id).getBoundingClientRect();
        return { x: Math.round(b.x), right: Math.round(b.right), y: Math.round(b.y),
                 bottom: Math.round(b.bottom) }; };
      return { fl_l: g('fl_l'), fl_r: g('fl_r'), vw: innerWidth, vh: innerHeight };
    });
    const okL = r.fl_l.x <= 0, okR = r.fl_r.right >= r.vw, okB = r.fl_l.bottom >= r.vh;
    console.log(`${vp.w}x${vp.h}: fl_l x=${r.fl_l.x} fl_r right=${r.fl_r.right} (vw ${r.vw}) ` +
      `fl_l bottom=${r.fl_l.bottom} (vh ${r.vh}) -> ${okL&&okR&&okB?'PASS':'FAIL'}`);
    await ctx.close();
  }
  await b.close();
})();
