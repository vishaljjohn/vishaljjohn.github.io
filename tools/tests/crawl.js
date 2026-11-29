const { chromium } = require('playwright');
const fs=require('fs'), path=require('path');
const root=require('path').resolve(__dirname, '../..');
const pages=['index.html','index_classic.html','404.html',...fs.readdirSync(root+'/pages').filter(f=>f.endsWith('.html')).map(f=>'pages/'+f),...fs.readdirSync(root+'/pages/papers').map(f=>'pages/papers/'+f)];
(async()=>{const b=await chromium.launch(); const linkSet=new Map();
for (const [vw,vh,mob] of [[1280,800,false],[375,740,true],[320,620,true]]) {
 const ctx=await b.newContext({viewport:{width:vw,height:vh},isMobile:mob,hasTouch:mob});
 await ctx.addInitScript(()=>{try{sessionStorage.setItem('vj_answered','1')}catch(e){}});
 for (const pg of pages){ const p=await ctx.newPage(); const issues=[];
  p.on('pageerror',e=>issues.push('JSERR '+e.message.slice(0,150)));
  p.on('console',m=>{if(m.type()==='error')issues.push('CONSOLE '+m.text().slice(0,150))});
  p.on('response',r=>{const u=r.url(); if(u.startsWith('http://localhost')&&r.status()>=400)issues.push('HTTP'+r.status()+' '+u.replace('http://localhost:8765',''))});
  await p.goto('http://localhost:8765/'+pg,{waitUntil:'load'}).catch(e=>issues.push('NAV '+e.message));
  await p.evaluate(async()=>{for(let y=0;y<document.body.scrollHeight;y+=400){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0)}).catch(()=>{});
  await p.waitForTimeout(1200);
  const r=await p.evaluate(()=>{const ow=document.documentElement.scrollWidth-innerWidth; const wide=ow>0?[...document.querySelectorAll('body *')].filter(e=>{const b=e.getBoundingClientRect();return b.right>innerWidth+1&&b.width>0&&getComputedStyle(e).position!=='fixed'}).slice(0,4).map(e=>e.tagName+'.'+(e.className||'').toString().slice(0,30)+'#'+e.id):[];
   const broken=[...document.images].filter(i=>i.complete&&i.naturalWidth===0&&i.getAttribute('src')).map(i=>i.getAttribute('src'));
   const links=[...document.querySelectorAll('a[href]')].map(a=>a.href).filter(h=>h.startsWith('http://localhost'));
   const small=[...document.querySelectorAll('a,button')].filter(e=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&(b.height<24||b.width<24)&&getComputedStyle(e).visibility!=='hidden'}).length;
   return {ow,wide,broken,links,small}}).catch(e=>({err:e.message}));
  (r.links||[]).forEach(l=>{const k=l.split('#')[0].split('?')[0]; if(!linkSet.has(k))linkSet.set(k,pg)});
  if(r.ow>0||r.broken?.length||issues.length||r.err) console.log(vw,pg,JSON.stringify({ow:r.ow,wide:r.wide,broken:r.broken,err:r.err}),[...new Set(issues)].join(' | '));
  await p.close();}
 await ctx.close();}
console.log('--- internal links:',linkSet.size);
// links checked statically
await b.close();})();
