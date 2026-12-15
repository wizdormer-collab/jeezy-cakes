/* Probe: per-sprite render state (img natural size vs placeholder) + failed requests. */
const { chromium } = require('playwright-core');

(async () => {
  const b = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const bad = [];
  page.on('requestfailed', (r) =>
    bad.push('FAILED ' + r.url() + ' ' + ((r.failure() || {}).errorText || '')));
  page.on('response', (r) => {
    if (r.status() >= 400) bad.push(r.status() + ' ' + r.url());
  });
  page.on('console', (m) => {
    if (m.type() === 'warning' || m.type() === 'error') bad.push('console: ' + m.text());
  });

  await page.goto('http://localhost:8137/', { waitUntil: 'load' });
  await page.waitForFunction('window.__JC_OK === true', null, { timeout: 5000 });
  await page.waitForTimeout(1200);

  const report = await page.evaluate(() => {
    const names = ['dunes', 'fl_l', 'fl_r', 'i_cocoa', 'i_flour', 'i_sugar',
      'i_butter', 'i_vanilla', 'i_egg', 'drop', 'funnel', 'p_l', 'p_r', 'p_m',
      'cake_l', 'cake_m', 'cake_r', 'top_l', 'top_m', 'top_r'];
    return names.map((n) => {
      const el = document.getElementById(n);
      if (!el) return n + ': NO-ELEMENT';
      const img = el.querySelector('img');
      if (img) return n + ': IMG ' + img.naturalWidth + 'x' + img.naturalHeight +
        (img.naturalWidth === 0 ? ' (BROKEN)' : '');
      if (el.querySelector('.ph')) return n + ': PLACEHOLDER';
      return n + ': EMPTY';
    });
  });
  console.log(report.join('\n'));
  console.log('--- problems ---');
  console.log(bad.length ? bad.join('\n') : 'none');
  await b.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
