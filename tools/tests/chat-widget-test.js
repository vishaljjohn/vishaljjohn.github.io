const { chromium } = require('playwright');
const out = require('os').tmpdir() + '/';
(async () => {
  const b = await chromium.launch();
  for (const [name, w, h] of [['p320',320,640],['p375',375,740],['desk',1280,800]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await p.route('**/vishal-chat.vishaljjohn.workers.dev/**', r => r.abort());
    await p.goto('http://localhost:8765/pages/about.html'); await p.waitForTimeout(800);
    await p.click('.vjw-launch'); await p.waitForTimeout(1500);
    const chips = await p.$$eval('.vjw-chip', a => a.map(x => x.textContent));
    await p.fill('.vjw-field', 'tell me a joke'); await p.keyboard.press('Enter');
    await p.waitForTimeout(800); const n1 = await p.$$eval('.vjw-b.bot', a => a.length);
    await p.waitForTimeout(2000); const n2 = await p.$$eval('.vjw-b.bot', a => a.length);
    const last = await p.$$eval('.vjw-b.bot', a => a.slice(-2).map(x => x.textContent));
    await p.click('.vjw-chip >> nth=0'); await p.waitForTimeout(3500);
    await p.fill('.vjw-field', 'what is your favorite planet'); await p.keyboard.press('Enter'); await p.waitForTimeout(2500);
    const fb = await p.$$eval('.vjw-b.bot', a => a[a.length-1].innerHTML);
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    const pw = await p.$eval('.vjw-panel', e => { const r = e.getBoundingClientRect(); return [r.left, r.right]; });
    await p.screenshot({ path: out + 'chatw-' + name + '.png' });
    // persistence across pages
    const before = await p.$$eval('.vjw-b', a => a.length);
    await p.goto('http://localhost:8765/pages/contact.html'); await p.waitForTimeout(800);
    await p.click('.vjw-launch'); await p.waitForTimeout(600);
    const after = await p.$$eval('.vjw-b', a => a.length);
    await p.click('.vjw-new'); await p.waitForTimeout(300);
    const afterNew = await p.$$eval('.vjw-b', a => a.length);
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    const focus = await p.evaluate(() => document.activeElement.className + ' ' + document.querySelector('.vjw-launch').getAttribute('aria-expanded'));
    // dark mode
    await p.evaluate(() => document.documentElement.classList.add('dark')); await p.click('.vjw-launch'); await p.waitForTimeout(500);
    await p.screenshot({ path: out + 'chatw-dark-' + name + '.png' });
    console.log(name, JSON.stringify({ chips, n1, n2, last, fb: fb.slice(0,60), sw, pw, before, after, afterNew, focus, errs }));
    // homepage
    const hp = await ctx.newPage(); const herr = [];
    hp.on('pageerror', e => herr.push(e.message));
    await hp.route('**/vishal-chat.vishaljjohn.workers.dev/**', r => r.abort());
    await hp.goto('http://localhost:8765/'); await hp.waitForTimeout(1500);
    const field = await hp.$('#chatField, .chat input, input[type=text]');
    const fid = await hp.evaluate(() => { const f = document.querySelector('.chat input[type=text], .chat textarea, #field'); return f ? (f.id || f.className) : null; });
    console.log(' homepage field', fid);
    await hp.close(); await ctx.close();
  }
  await b.close();
})();
