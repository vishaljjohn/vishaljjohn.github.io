const { chromium, devices } = require('playwright');
const fs = require('fs');
const R = require('path').resolve(__dirname, '../..');
const U = 'http://localhost:8765/';
const results = [];
const check = (name, ok, detail) => results.push((ok ? 'PASS ' : 'FAIL ') + name + (detail ? '  (' + detail + ')' : ''));
(async () => {
  const b = await chromium.launch();
  const phone = devices['iPhone 13'], desk = { viewport: { width: 1280, height: 800 } };
  const answered = async ctx => ctx.addInitScript(() => { try { sessionStorage.setItem('vj_answered', '1'); sessionStorage.setItem('vj_calln', '265'); } catch (e) {} });

  // 1. Pipetting caption bigger
  { const ctx = await b.newContext(phone); const p = await ctx.newPage(); await p.goto(U + 'pages/publications.html');
    const fs_ = await p.evaluate(() => getComputedStyle(document.querySelector('.photo-caption')).fontSize); check('Pipetting caption enlarged', parseFloat(fs_) >= 18, fs_); await ctx.close(); }

  // 2-5. Video-call chat + filter tip, on phone and desktop
  for (const [n, o] of [['phone', phone], ['desktop', desk]]) {
    const ctx = await b.newContext(o); await answered(ctx); const p = await ctx.newPage(); await p.goto(U); if (n === 'desktop') await p.mouse.move(1270, 10);
    await p.waitForTimeout(2600);
    const tip = await p.evaluate(() => { const t = document.querySelector('.filter-hint'), bt = document.getElementById('cFilters'); const a = t.getBoundingClientRect(), c = bt.getBoundingClientRect(); return { shown: t.classList.contains('show'), gap: Math.round(c.top - a.bottom), centered: Math.abs((a.left + parseFloat(getComputedStyle(t).getPropertyValue('--arrow-x'))) - (c.left + c.width / 2)) < 3 }; });
    check(`[${n}] Filter tip sits right above the Filters button`, tip.shown && tip.gap >= 4 && tip.gap <= 16 && tip.centered, JSON.stringify(tip));
    await p.waitForTimeout(5500);
    check(`[${n}] Filter tip vanishes after 5 seconds`, !(await p.evaluate(() => document.querySelector('.filter-hint').classList.contains('show'))));
    await p.waitForFunction(() => document.getElementById('chat').classList.contains('mini'), null, { timeout: 15000 }).catch(() => {});
    check(`[${n}] Chat tucks into the pill after inactivity`, await p.evaluate(() => document.getElementById('chat').classList.contains('mini')));
    check(`[${n}] Small chat button removed from controls`, !(await p.$('#cChat')) && (await p.$$('.controls .ctrl')).length === 6);
    await p.click('#chatPill'); await p.waitForTimeout(400); if (n === 'desktop') await p.mouse.move(1270, 10);
    await p.fill('#chatField', 'hi'); await p.press('#chatField', 'Enter'); await p.evaluate(() => document.activeElement.blur());
    await p.waitForFunction(() => !document.getElementById('__typing'), null, { timeout: 30000 }); await p.waitForTimeout(8000);
    check(`[${n}] Chat stays open while chatting`, !(await p.evaluate(() => document.getElementById('chat').className.match(/mini|hidden/))));
    await p.click('#chatMin'); await p.waitForTimeout(1200);
    const pill = await p.evaluate(() => { const c = document.getElementById('chat'), r = document.getElementById('chatPill').getBoundingClientRect(); return c.classList.contains('mini') && r.width > 0 && getComputedStyle(c).opacity === '1'; });
    check(`[${n}] "Chat with Vishal" pill always available (minimize -> pill)`, pill);
    const barOk = await p.evaluate(() => [...document.querySelectorAll('.clockbox > *')].filter(e => getComputedStyle(e).display !== 'none' && e.tagName !== 'A').every(e => e.getBoundingClientRect().height <= 24));
    check(`[${n}] Bottom bar items on one line`, barOk);
    await ctx.close();
  }
  for (const d of ['iPhone 13 landscape', 'iPhone SE landscape', 'iPad Mini landscape']) {
    const ctx = await b.newContext(devices[d]); await answered(ctx); const p = await ctx.newPage(); await p.goto(U); await p.waitForTimeout(1200);
    const ok = await p.evaluate(() => { const cb = document.querySelector('.clockbox'); return [...cb.children].filter(e => getComputedStyle(e).display !== 'none' && e.tagName !== 'A').every(e => e.getBoundingClientRect().height <= 24) && cb.scrollWidth <= cb.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth; });
    check(`[${d}] Bottom bar fits, V-heart-J not broken`, ok); await ctx.close();
  }

  // 6. Galleries: load on all phones, auto-rotate when in view
  { const ctx = await b.newContext(phone); let lazy = 0, loaded = true, rot = true;
    for (const pg of ['balloonanimals', 'bluegrassbiodesign', 'japan', 'koschmannlab', 'mircore', 'rockcancer', 'standrews']) {
      const p = await ctx.newPage(); await p.goto(U + 'pages/' + pg + '.html');
      lazy += await p.evaluate(() => document.querySelectorAll('.spin-card img[loading="lazy"]').length);
      await p.$eval('.spin-gallery', e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); const c0 = await p.textContent('.spin-caption');
      await p.waitForTimeout(3800);
      loaded = loaded && await p.evaluate(() => [...document.querySelectorAll('.spin-card img')].every(i => i.complete && i.naturalWidth));
      rot = rot && (await p.textContent('.spin-caption')) !== c0; await p.close(); }
    check('Gallery photos load directly in every browser (no lazy loading)', lazy === 0 && loaded); check('Galleries auto-rotate once in view', rot); await ctx.close(); }

  // 7. Gallery order requests
  { const ctx = await b.newContext(desk); const p = await ctx.newPage();
    await p.goto(U + 'pages/standrews.html'); await p.waitForTimeout(400);
    check('St Andrews gallery starts on the mascot photo', (await p.textContent('.spin-caption')) === 'Our Team Mascot');
    await p.goto(U + 'pages/mircore.html'); await p.waitForTimeout(400);
    const m = await p.evaluate(() => ({ first: document.querySelector('.spin-card img').getAttribute('src'), n: document.querySelectorAll('.spin-card').length, dup: !!document.querySelector('img[src*="mircore-ashg3"]') }));
    check('miRcore gallery: Dr. Green photo first, duplicate removed', m.first.endsWith('mircore-ashg1.jpg') && !m.dup && m.n >= 5, JSON.stringify(m)); await ctx.close(); }

  // 8. About CV buttons aligned + Bluegrass button + logo link
  { const ctx = await b.newContext(phone); const p = await ctx.newPage(); await p.goto(U + 'pages/about.html'); await p.waitForTimeout(400);
    const a = await p.evaluate(() => { const x = document.querySelector('.cv-button').getBoundingClientRect(), y = document.querySelector('.cv-btn').getBoundingClientRect(), s = document.querySelector('.cv-section').getBoundingClientRect(); return { sameRow: Math.abs(x.top - y.top) < 1, centered: Math.abs((x.left - s.left) - (s.right - y.right)) < 2 }; });
    check('View My CV / Download PDF aligned and centered on phones', a.sameRow && a.centered, JSON.stringify(a));
    await p.goto(U + 'pages/bluegrassbiodesign.html');
    const bg = await p.evaluate(() => [...document.querySelectorAll('a.btn-red, a.btn-dark')].map(a => a.textContent.trim() + ' -> ' + a.href));
    check('Bluegrass: one blue "Read the News Article" button', bg.length === 1 && bg[0].includes('uoflnews.com'), bg.join(' | '));
    const logo = await p.evaluate(() => document.querySelector('header h1 a').getAttribute('href'));
    check('Logo goes to the classic homepage with projects', /index_classic\.html$/.test(logo), logo); await ctx.close(); }
  const logos = ['index_classic.html', '404.html', ...fs.readdirSync(R + '/pages').filter(f => f.endsWith('.html')).map(f => 'pages/' + f)]
    .filter(f => !/h1><a href="[./]*index_classic\.html"[^>]*>(<svg class="vj-mark"[\s\S]*?<\/svg>)?Vishal John/.test(fs.readFileSync(R + '/' + f, 'utf8')));
  check('Logo link correct on every page', logos.length === 0, logos.join(', '));

  // 9. SEO + efficiency + process
  const idx = fs.readFileSync(R + '/index.html', 'utf8');
  check('Homepage has ProfilePage + WebSite structured data', idx.includes('"ProfilePage"') && idx.includes('"WebSite"'));
  check('Sitemap has last-modified dates', /<lastmod>\d{4}-\d\d-\d\d<\/lastmod>/.test(fs.readFileSync(R + '/sitemap.xml', 'utf8')));
  check('Homepage video downloaded once (canvas backdrop)', idx.includes('<canvas id="feedBg"') && !idx.includes('<video id="feedBg"'));
  const yt = ['HELP', 'koschmannlab', 'mircore', 'rockcancer', 'standrews'].every(pg => (fs.readFileSync(R + '/pages/' + pg + '.html', 'utf8').match(/<iframe[^>]*>/g) || []).every(t => /loading="lazy"/.test(t) && /title="/.test(t)));
  check('YouTube embeds lazy-loaded and titled', yt);
  check('Project tiles use thumbnails', fs.existsSync(R + '/images/thumbs/balloon_clownnose1.jpg') && fs.readFileSync(R + '/index_classic.html', 'utf8').includes('images/thumbs/'));
  check('Project instructions say: push finished work to main', /push it straight to `main`/.test(fs.readFileSync(R + '/.claude/CLAUDE.md', 'utf8')));

  console.log(results.join('\n'));
  console.log('\n' + results.filter(r => r.startsWith('PASS')).length + ' / ' + results.length + ' passed');
  await b.close();
})();
