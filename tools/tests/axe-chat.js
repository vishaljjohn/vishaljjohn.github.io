const { chromium } = require('playwright'); const fs = require('fs');
const axe = fs.readFileSync(process.env.AXE || '/tmp/axe/node_modules/axe-core/axe.min.js','utf8');
(async()=>{ const b = await chromium.launch();
 for (const dark of [false,true]) { const p = await b.newPage({viewport:{width:375,height:740}});
  await p.route('**/vishal-chat.vishaljjohn.workers.dev/**', r => r.abort());
  await p.goto('http://localhost:8765/pages/about.html'); if (dark) await p.evaluate(()=>document.documentElement.classList.add('dark'));
  await p.click('.vjw-launch'); await p.waitForTimeout(1500);
  await p.fill('.vjw-field','tell me a joke'); await p.keyboard.press('Enter'); await p.waitForTimeout(3000);
  await p.addScriptTag({content: axe});
  const r = await p.evaluate(()=>axe.run(document.querySelector('.vjw-panel')).then(r=>r.violations.map(v=>v.id+': '+v.nodes.map(n=>n.target.join(' ')).slice(0,3).join(' | '))));
  console.log(dark?'dark':'light', r.length? r : 'clean'); await p.close(); }
 await b.close(); })();
