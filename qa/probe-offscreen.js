/* §8 line 300 probe: no side cake/topper/plinth visible at rest states
   before state 6 (spec's linear lerp makes them rise during 5->6 — that
   transit is inherent to §6; the gate applies to states 0..5). Also checks
   state 6 = tops peek over the bottom edge, state 7 = full row. */
const { chromium } = require('playwright-core');

const SIDE = ['cake_l', 'cake_r', 'top_l', 'top_r', 'p_l', 'p_r', 'p_m'];

(async () => {
  const b = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  let fail = 0;
  for (const vp of [{ t: 'desk', w: 1440, h: 900 }, { t: 'port', w: 390, h: 844 }]) {
    const ctx = await b.newContext({ viewport: { width: vp.w, height: vp.h } });
    const page = await ctx.newPage();
    await page.goto('http://localhost:8137/', { waitUntil: 'load' });
    await page.waitForFunction('window.__JC_OK === true');
    const probe = async (p) => {
      await page.evaluate(`window.__JC_GOTO(${p})`);
      await page.evaluate(() => new Promise((r) =>
        requestAnimationFrame(() => requestAnimationFrame(r))));
      await page.waitForTimeout(250);
      return page.evaluate((side) => {
        const vh = window.innerHeight, vis = [];
        for (const id of side) {
          const el = document.getElementById(id);
          if (!el) continue;
          const r = el.getBoundingClientRect();
          if (r.bottom > 0 && r.top < vh && r.width > 0) {
            vis.push(`${id}[${r.top.toFixed(0)}..${r.bottom.toFixed(0)}]`);
          }
        }
        return vis;
      }, SIDE);
    };
    // hard gate: states 0..5 at rest
    for (const p of [0, 1, 2, 3, 4, 4.9, 5]) {
      const vis = await probe(p);
      const ok = vis.length === 0;
      if (!ok) fail++;
      console.log(`${vp.t} P=${p}: side=[${vis.join(', ')}] ${ok ? 'OK' : 'FAIL'}`);
    }
    // informational: transit 5->6 (spec-linear)
    for (const p of [5.5, 5.9]) {
      console.log(`${vp.t} P=${p}: side=[${(await probe(p)).join(', ')}] (transit)`);
    }
    // state 6: cakes/toppers peek, still no full lineup
    const v6 = await probe(6);
    const cakesPeek = v6.some((s) => s.startsWith('cake_'));
    const plinthsGone = !v6.some((s) => s.startsWith('p_'));
    const ok6 = cakesPeek && plinthsGone;
    if (!ok6) fail++;
    console.log(`${vp.t} P=6: side=[${v6.join(', ')}] cakesPeek=${cakesPeek} ` +
      `plinthsBelowEdge=${plinthsGone} ${ok6 ? 'OK' : 'FAIL'}`);
    // state 7: full row visible
    const v7 = await probe(7);
    const ok7 = v7.length === SIDE.length;
    if (!ok7) fail++;
    console.log(`${vp.t} P=7: side=[${v7.length}/${SIDE.length} visible] ` +
      `${ok7 ? 'OK' : 'FAIL'}`);
    await ctx.close();
  }
  console.log(fail === 0 ? 'PASS  no cake/topper/plinth before state 6 (rest states)' :
    `FAIL  ${fail} violations`);
  await b.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
