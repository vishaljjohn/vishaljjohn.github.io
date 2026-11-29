const { chromium } = require('playwright'); const fs=require('fs');
const R=require('path').resolve(__dirname, '../..');
const pages=['index.html','index_classic.html','404.html','owensborowhiteflag.html',...fs.readdirSync(R+'/pages').filter(f=>f.endsWith('.html')).map(f=>'pages/'+f)];
(async()=>{ const b=await chromium.launch(); const probs=[];
 for (const [vw,vh] of [[320,640],[1280,800]]) for (const pg of pages) {
  const ctx=await b.newContext({viewport:{width:vw,height:vh},hasTouch:vw<500});
  await ctx.addInitScript(()=>{try{sessionStorage.setItem('vj_answered','1')}catch(e){}});
  const p=await ctx.newPage(); const errs=[];
  p.on('pageerror',e=>errs.push('JS: '+e.message));
  p.on('console',m=>{ if(m.type()==='error' && !/ERR_TUNNEL|ERR_PROXY|Failed to load resource|net::/.test(m.text())) errs.push('console: '+m.text().slice(0,120)); });
  await p.route('**/vishal-chat.vishaljjohn.workers.dev/**', r=>r.abort());
  try {
   await p.goto('http://localhost:8765/'+pg,{waitUntil:'load',timeout:20000}); await p.waitForTimeout(600);
   const burger=await p.$('.nav-toggle, .menu-toggle, .hamburger, [aria-label*="menu" i]');
   if (burger && await burger.isVisible()) { await burger.click(); await p.waitForTimeout(300); await burger.click().catch(()=>{}); await p.waitForTimeout(200); }
   const th=await p.$('.theme-toggle, #themeToggle, [aria-label*="dark" i]');
   if (th && await th.isVisible()) { await th.click().catch(()=>{}); await p.waitForTimeout(200); }
   const l=await p.$('.vjw-launch');
   if (l && await l.isVisible()) { await l.click(); await p.waitForTimeout(1200); await p.fill('.vjw-field','tell me a joke'); await p.keyboard.press('Enter'); await p.waitForTimeout(2600);
     const n=await p.$$eval('.vjw-b.bot',a=>a.length); if(n<3) errs.push('chat replies '+n); await p.keyboard.press('Escape'); }
   const sw=await p.evaluate(()=>document.documentElement.scrollWidth); if (sw>vw+1) errs.push('overflow '+sw);
  } catch(e){ errs.push('nav: '+e.message.slice(0,100)); }
  if (errs.length) probs.push(vw+' '+pg+' '+JSON.stringify(errs));
  await ctx.close(); }
 console.log(probs.length? probs.join('\n') : 'ALL CLEAN ('+pages.length*2+' page loads)'); await b.close(); })();
