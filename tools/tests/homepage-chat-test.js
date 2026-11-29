const { chromium } = require('playwright');
const out = require('os').tmpdir() + '/';
(async () => {
  const b = await chromium.launch();
  for (const [name, w, h] of [['p320',320,640],['desk',1280,800]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500 });
    const p = await ctx.newPage(); const errs = []; await p.addInitScript(() => sessionStorage.setItem('vj_answered','1'));
    p.on('pageerror', e => errs.push(e.message));
    await p.route('**/vishal-chat.vishaljjohn.workers.dev/**', r => r.abort());
    await p.goto('http://localhost:8765/'); await p.waitForTimeout(1500); await p.waitForFunction(()=>document.querySelectorAll('#thread .bubble').length>=4,null,{timeout:20000}); await p.waitForTimeout(1000); if (await p.evaluate(()=>document.getElementById('chat').classList.contains('mini'))) await p.click('#chatPill'); await p.waitForTimeout(500);
    const chips = await p.$$eval('#thread .reply', a => a.map(x => x.textContent));
    await p.fill('#chatField', 'make me a balloon animal'); await p.keyboard.press('Enter');
    await p.waitForTimeout(3000);
    const last = await p.$$eval('.bubble:not(.me):not(#__typing)', a => a.slice(-2).map(x => x.textContent));
    await p.click('#thread .reply:has-text("Tell me a joke")'); await p.waitForTimeout(3000);
    const last2 = await p.$$eval('.bubble:not(.me):not(#__typing)', a => a.slice(-2).map(x => x.textContent));
    const sw = await p.evaluate(() => document.documentElement.scrollWidth);
    await p.screenshot({ path: out + 'hpfun-' + name + '.png' });
    console.log(name, JSON.stringify({ chips, last, last2, sw, errs }));
    await ctx.close();
  }
  await b.close();
})();
