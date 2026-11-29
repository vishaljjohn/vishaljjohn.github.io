const { chromium, devices } = require('playwright');
const fs = require('fs');
const S = process.argv[2];
const axeSrc = fs.readFileSync(process.env.AXE || '/tmp/axe/node_modules/axe-core/axe.min.js', 'utf8');
const root = require('path').resolve(__dirname, '../..');
const pages = ['index.html', 'index_classic.html', '404.html',
  ...fs.readdirSync(root + '/pages').filter(f => f.endsWith('.html')).map(f => 'pages/' + f),
  'pages/papers/' + fs.readdirSync(root + '/pages/papers')[0]];
(async () => {
  const b = await chromium.launch();
  const agg = {};
  for (const [mode, dark] of [['light', false], ['dark', true]]) {
    const ctx = await b.newContext({ ...devices['iPhone 13'] });
    await ctx.addInitScript(d => { try { sessionStorage.setItem('vj_answered', '1'); if (d) localStorage.setItem('vj-theme', 'dark'); } catch (e) {} }, dark);
    for (const pg of pages) {
      if (dark && pg === 'index.html') continue;   // homepage is always dark
      const p = await ctx.newPage();
      await p.goto('http://localhost:8765/' + pg, { waitUntil: 'load' });
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } scrollTo(0, 0); });
      await p.waitForTimeout(1500);
      await p.addScriptTag({ content: axeSrc });
      const res = await p.evaluate(async () => {
        const r = await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'], resultTypes: ['violations'] });
        return r.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, ex: v.nodes.slice(0, 3).map(x => x.target.join(' ') + ' :: ' + (x.failureSummary || '').split('\n').slice(1, 2).join('').slice(0, 110)) }));
      });
      for (const v of res) {
        const k = mode + ' ' + v.id;
        (agg[k] = agg[k] || []).push(pg.replace('pages/', '') + '(' + v.n + ')');
        if (!agg[k + ' ex']) agg[k + ' ex'] = v.ex;
      }
      await p.close();
    }
    await ctx.close();
  }
  for (const k of Object.keys(agg).filter(k => !k.endsWith(' ex'))) {
    console.log('\n## ' + k + ' -> ' + agg[k].join(', '));
    agg[k + ' ex'].forEach(e => console.log('   ' + e));
  }
  await b.close();
})();
