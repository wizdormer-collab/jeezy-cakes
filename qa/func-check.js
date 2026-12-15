/* Functional QA: settle, keys, nav links, content, resize, reduced motion, network. */
const { chromium } = require('playwright-core');

const BASE = 'http://localhost:8137/';
const ok = (name, cond, extra) =>
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`);

(async () => {
  const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  // ---------- network: only local requests ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const external = [];
    page.on('request', (r) => {
      if (!r.url().startsWith('http://localhost:8137/')) external.push(r.url());
    });
    await page.goto(BASE, { waitUntil: 'networkidle' });
    await page.waitForFunction('window.__JC_OK === true');
    ok('only local requests', external.length === 0, external.join(', ') || 'all local');
    await ctx.close();
  }

  // ---------- settle: small wheel nudge springs back ----------
  {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
    const page = await ctx.newPage();
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction('window.__JC_OK === true');
    await page.waitForTimeout(2600); // let load fade finish so settle is armed

    await page.evaluate(() => window.__JC_GOTO(1));
    await page.waitForTimeout(200);
    await page.mouse.move(720, 450);
    await page.mouse.wheel(0, 200);          // ~22% into step 1
    await page.waitForTimeout(1600);         // settle should have fired
    const p1 = await page.evaluate(() => window.__JC_P());
    ok('wheel nudge settles to a state', Math.abs(p1 - Math.round(p1)) < 0.05,
       `P=${p1.toFixed(3)}`);

    // bigger nudge -> should go to next state (more than 12% in)
    await page.mouse.wheel(0, 700);
    await page.waitForTimeout(1800);
    const p2 = await page.evaluate(() => window.__JC_P());
    ok('larger nudge settles forward', Math.abs(p2 - (Math.round(p1) + 1)) < 0.05,
       `P=${p2.toFixed(3)}`);

    // keys
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(1400);
    const p3 = await page.evaluate(() => window.__JC_P());
    ok('ArrowDown -> next state', Math.abs(p3 - (Math.round(p2) + 1)) < 0.05,
       `P=${p3.toFixed(3)}`);
    await page.keyboard.press('End');
    await page.waitForTimeout(2200);
    const p4 = await page.evaluate(() => window.__JC_P());
    ok('End -> state 7', Math.abs(p4 - 7) < 0.05, `P=${p4.toFixed(3)}`);
    await page.keyboard.press('Home');
    await page.waitForTimeout(2200);
    const p5 = await page.evaluate(() => window.__JC_P());
    ok('Home -> state 0', Math.abs(p5 - 0) < 0.05, `P=${p5.toFixed(3)}`);

    // scroll past the story into content, then keys must NOT hijack
    await page.evaluate(() => window.__JC_GOTO(7));
    await page.waitForTimeout(200);
    await page.evaluate(() => document.getElementById('menu').scrollIntoView());
    await page.waitForTimeout(400);
    const before = await page.evaluate(() => window.scrollY);
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => window.scrollY);
    // native arrow scroll is fine; a hijack would yank back to the story (6300)
    ok('keys idle in content sections',
       after >= before && after - before < 120 && Math.abs(after - 6300) > 200,
       `scrollY ${before} -> ${after} (native step, no hijack)`);

    // content: reveals, accordion, WhatsApp links
    const revealed = await page.evaluate(() => {
      const vis = [...document.querySelectorAll('.reveal')].filter((e) => {
        const r = e.getBoundingClientRect();
        return r.top < innerHeight && r.bottom > 0;
      });
      return vis.length > 0 && vis.every((e) => e.classList.contains('is-in'));
    });
    ok('visible sections reveal', revealed);

    const acc = await page.evaluate(() => {
      const btn = document.querySelector('.menu-card__toggle');
      if (!btn) return { ok: false, why: 'no toggle' };
      btn.click();
      return { btn, id: btn.getAttribute('aria-controls') };
    });
    await page.waitForTimeout(150);
    const acc2 = await page.evaluate((id) => {
      const btn = document.querySelector('.menu-card__toggle');
      const panel = id && document.getElementById(id);
      return { ok: !!panel && !panel.hidden && panel.classList.contains('is-open'),
               expanded: btn && btn.getAttribute('aria-expanded') };
    }, acc.id);
    ok('menu accordion opens', acc2.ok, `aria-expanded=${acc2.expanded}`);

    const wa = await page.evaluate(() =>
      [...document.querySelectorAll('a[href*="wa.me/2349136082194"]')].length);
    ok('WhatsApp links present', wa >= 7, `${wa} links`);

    // resize keeps P
    await page.evaluate(() => window.__JC_GOTO(3));
    await page.waitForTimeout(250);
    await page.setViewportSize({ width: 1200, height: 800 });
    await page.waitForTimeout(600);
    const pr = await page.evaluate(() => ({ p: window.__JC_P(),
      mode: window.__JC_M().mode, y: window.scrollY }));
    ok('resize keeps P', Math.abs(pr.p - 3) < 0.02,
       `P=${pr.p.toFixed(3)} mode=${pr.mode}`);

    // nav link uses lenis scroll
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.click('.nav a[href="#menu"]');
    await page.waitForTimeout(1500);
    const atMenu = await page.evaluate(() => {
      const r = document.getElementById('menu').getBoundingClientRect();
      return Math.abs(r.top) < 120;
    });
    ok('nav link scrolls to section', atMenu);
    await ctx.close();
  }

  // ---------- reduced motion ----------
  {
    const ctx = await browser.newContext({
      viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction('window.__JC_OK === true');
    const navReady = await page.evaluate(() =>
      document.querySelector('.nav').classList.contains('is-ready'));
    ok('reduced: no load fade (nav ready instantly)', navReady);
    // reduced-motion CSS makes transitions 0.01ms — read after two frames
    await page.evaluate(() => new Promise((r) =>
      requestAnimationFrame(() => requestAnimationFrame(r))));
    const hp = await page.evaluate(() =>
      getComputedStyle(document.getElementById('headline')).opacity);
    ok('reduced: headline visible instantly', Number(hp) > 0.9, `opacity=${hp}`);
    await page.evaluate(() => window.__JC_GOTO(4));
    await page.waitForTimeout(150);
    const p = await page.evaluate(() => window.__JC_P());
    ok('reduced: story still scroll-scrubbed', Math.abs(p - 4) < 0.02, `P=${p}`);
    await ctx.close();
  }

  await browser.close();
})().catch((e) => { console.error('FAIL', e); process.exit(1); });
