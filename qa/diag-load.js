/* diag-load.js — why is the first paint late? Instruments DCL, body.go,
   stage opacity 0.999, long tasks and slow resources in a cold process. */
const { chromium } = require('playwright-core');

(async () => {
  const b = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await p.addInitScript(() => {
    window.__T = { start: 0, dcl: 0, go: 0, vis: 0, long: [], slow: [] };
    const t0 = performance.now();
    window.__T.start = t0;
    document.addEventListener('DOMContentLoaded', () => {
      window.__T.dcl = performance.now() - t0;
    });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__T.long.push(Math.round(e.duration));
    }).observe({ entryTypes: ['longtask'] });
    const iv = setInterval(() => {
      const s = document.getElementById('stage');
      if (document.body.classList.contains('go') && !window.__T.go)
        window.__T.go = performance.now() - t0;
      if (s && +getComputedStyle(s).opacity >= 0.999 && !window.__T.vis) {
        window.__T.vis = performance.now() - t0;
        clearInterval(iv);
      }
    }, 50);
  });
  const t0 = Date.now();
  await p.goto('http://localhost:8137/', { waitUntil: 'load', timeout: 40000 });
  const r = await p.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    const slow = performance.getEntriesByType('resource')
      .filter((x) => x.duration > 300)
      .map((x) => x.name.split('/').pop() + ':' + Math.round(x.duration));
    return { ...window.__T, navLoad: Math.round(nav.loadEventEnd), slow };
  });
  // wait until fully visible (or give up), then re-read the fresh state
  if (!r.vis) {
    try {
      await p.waitForFunction(() => window.__T.vis > 0, { timeout: 30000 });
    } catch (e) { /* fall through with vis=0 */ }
  }
  const f = await p.evaluate(() => ({ ...window.__T }));
  console.log('wall=' + (Date.now() - t0) + 'ms  dcl=' + Math.round(f.dcl) +
    'ms  go=' + Math.round(f.go) + 'ms  vis=' + Math.round(f.vis) + 'ms' +
    (f.vis ? '' : ' (vis NEVER)'));
  console.log('navLoad=' + r.navLoad + 'ms');
  console.log('longtasks(>50ms): ' + (f.long.length ? f.long.join(',') : 'none'));
  console.log('slow resources: ' + (r.slow.length ? r.slow.join(' ') : 'none'));
  await b.close();
})();
