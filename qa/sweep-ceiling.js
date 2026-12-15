/* sweep-ceiling.js — validate the peak-ceiling hill values.
   For each window: baseline (dunes off-screen) then each candidate;
   reports line1/line2 red visibility %, dunes edge + bottom coverage. */
const { chromium } = require('playwright-core');

const CASES = [
  { name: '1440x900', w: 1440, h: 900, cands: [251, 258, 265, 275] },
  { name: '1600x900', w: 1600, h: 900, cands: [251, 258, 265, 275] },
  { name: '1280x720', w: 1280, h: 720, cands: [251, 258, 265, 275] },
  { name: '390x844 ', w: 390, h: 844, port: true, cands: [190, 205, 210, 218] },
];

(async () => {
  const b = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  for (const c of CASES) {
    const ctx = await b.newContext({ viewport: { width: c.w, height: c.h }, reducedMotion: 'no-preference' });
    const p = await ctx.newPage();
    await p.goto('http://localhost:8137/', { waitUntil: 'load' });
    await p.waitForFunction(() => window.__JC_OK === true);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForFunction(
      () => +getComputedStyle(document.getElementById('stage')).opacity >= 0.999,
      { timeout: 8000 });
    await p.waitForTimeout(300);

    const shot = async (hill) => {
      await p.evaluate((h) => { window.__JC_HILL = h; window.__JC_LAYOUT(); }, hill);
      await p.evaluate(() => window.__JC_GOTO(0));
      await p.waitForTimeout(450);
      return await p.screenshot();
    };
    // baseline: dunes pushed far below the viewport
    const base = await shot(5000);
    const cand = [];
    for (const v of c.cands) cand.push([v, await shot(v)]);
    const m = await p.evaluate(() => ({ u: window.__JC_M().u, ox: null }));
    const res = await (async () => {
      // measure inside node with sharp? not available — use page-side canvas
      return null;
    })();
    // measure with a fresh page-side canvas via evaluate
    const measure = async (buf, u, ox, baseLine1, baseLine2) => {
      return await p.evaluate(async ({ b64, u, ox, port }) => {
        const img = new Image();
        img.src = 'data:image/png;base64,' + b64;
        await img.decode();
        const cv = document.createElement('canvas');
        cv.width = img.width; cv.height = img.height;
        const g = cv.getContext('2d');
        g.drawImage(img, 0, 0);
        const d = g.getImageData(0, 0, cv.width, cv.height).data;
        const red = (y0, y1, x0, x1) => {
          let n = 0;
          for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
            const i = (y * cv.width + x) * 4;
            if (d[i] > 140 && d[i + 1] < 90 && d[i + 2] < 90) n++;
          }
          return n;
        };
        const bgish = (y, x) => {
          const i = (y * cv.width + x) * 4;
          return Math.abs(d[i] - 255) + Math.abs(d[i + 1] - 233) + Math.abs(d[i + 2] - 223) < 40;
        };
        // frame bands (design units) -> screen
        const B = port ? [[262, 302, 22, 340], [302, 341, 22, 340]]
                       : [[224, 334, 92, 860], [334, 400, 92, 860]];
        const sx = (v) => Math.round(v * u + (cv.width - (port ? 390 : 1440) * u) / 2);
        const sy = (v) => Math.round(v * u + (cv.height - (port ? 844 : 900) * u) / 2);
        const l1 = red(sy(B[0][0]), sy(B[0][1]), sx(B[0][2]), sx(B[0][3]));
        const l2 = red(sy(B[1][0]), sy(B[1][1]), sx(B[1][2]), sx(B[1][3]));
        // coverage: left edge, right edge, bottom row (sampled)
        let left = 0, right = 0, bot = 0, botN = 0;
        for (let y = cv.height - 60; y < cv.height; y += 6) {
          if (!bgish(y, 0)) left++;
          if (!bgish(y, cv.width - 1)) right++;
        }
        for (let x = 0; x < cv.width; x += 4) { botN++; if (!bgish(cv.height - 2, x)) bot++; }
        return { l1, l2, left: left / 10, right: right / 10, bot: bot / botN };
      }, { b64: buf.toString('base64'), u: m.u, ox: m.ox, port: !!c.port });
    };

    const u = m.u;
    const mb = await measure(base, u, null, 0, 0);
    console.log('== ' + c.name + '  baseline l1=' + mb.l1 + ' l2=' + mb.l2 +
      ' edgeL=' + Math.round(mb.left * 100) + '% edgeR=' + Math.round(mb.right * 100) + '% bot=' + Math.round(mb.bot * 100) + '%');
    for (const [v, buf] of cand) {
      const r = await measure(buf, u, null, 0, 0);
      console.log('   ceiling ' + String(v).padEnd(4) +
        ' line1 ' + (100 * r.l1 / mb.l1).toFixed(1) + '%' +
        '  line2 ' + (100 * r.l2 / mb.l2).toFixed(1) + '% (buried ' +
        (100 - 100 * r.l2 / mb.l2).toFixed(1) + '%)' +
        '  edgeL=' + Math.round(r.left * 100) + '% edgeR=' + Math.round(r.right * 100) +
        '% bot=' + Math.round(r.bot * 100) + '%');
    }
    await ctx.close();
  }
  await b.close();
})();
