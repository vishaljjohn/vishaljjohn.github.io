/* "Recommend me a song": shared by index_classic.html and index.html (styles: assets/music-recs.css).
   Visitors search Spotify through the chat Worker (/music/search) and send one pick (/recs); the Worker adds it
   to Vishal's private playlist. All remote text goes in with textContent; only https images are used.
   musicRecs.attach({ button, host, compact, escape }) builds the card inside `host` the first time `button` opens it. */
(function () {
    const W = 'https://vishal-chat.vishaljjohn.workers.dev';
    const TEMPLATE = `
<div class="sp-rec" id="spRec" role="region" aria-labelledby="spRecH">
    <div class="sp-rec-head">
        <span class="sp-rec-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg></span>
        <div><h3 id="spRecH">Recommend me a song</h3><p>Know a song I'd love? Find it on Spotify and it goes straight into my playlist. Only I see who sent it.</p></div>
    </div>
    <div class="sp-rec-box">
        <form id="spRecForm" novalidate aria-labelledby="spRecH">
            <div id="spRecFind">
                <label class="sp-sr" for="spRecQ">Search Spotify for a song</label>
                <div class="sp-rec-field">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
                    <input id="spRecQ" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="spRecList" aria-describedby="spRecMsg" autocomplete="off" spellcheck="false" maxlength="80" placeholder="Search a song or artist">
                    <span class="sp-rec-spin" id="spRecSpin" aria-hidden="true" hidden></span>
                </div>
                <ul class="sp-rec-list" id="spRecList" role="listbox" aria-label="Songs found" hidden></ul>
            </div>
            <div id="spRecPick" hidden>
                <div class="sp-rec-chip"><span id="spRecArt"></span><div class="sp-rec-txt"><b id="spRecSong"></b><span id="spRecArtist"></span></div><button type="button" class="sp-rec-x" id="spRecChange">Change</button></div>
                <div class="sp-rec-grid">
                    <div><label for="spRecName">Your name <span>(optional)</span></label><input id="spRecName" maxlength="40" autocomplete="given-name" placeholder="So I know who to thank"></div>
                    <div><label for="spRecNote">Why should I listen? <span>(optional)</span></label><textarea id="spRecNote" maxlength="140" rows="2" placeholder="Best with coffee, on a night shift..." aria-describedby="spRecCount"></textarea><div class="sp-rec-count" id="spRecCount">0 / 140</div></div>
                </div>
                <div class="sp-rec-hp" aria-hidden="true"><label for="spRecWeb">Website</label><input id="spRecWeb" tabindex="-1" autocomplete="off"></div>
                <div class="sp-rec-actions"><button type="submit" class="sp-rec-send" id="spRecSend">Send to Vishal</button></div>
            </div>
            <p class="sp-rec-msg" id="spRecMsg" role="status" aria-live="polite"></p>
        </form>
        <div class="sp-rec-done" id="spRecDone" hidden tabindex="-1">
            <span class="sp-rec-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
            <p><b id="spRecDoneTxt"></b><span id="spRecDoneSong"></span></p>
            <button type="button" class="sp-rec-again" id="spRecAgain">Recommend another</button>
        </div>
    </div>
</div>`;

    function build(card) {
    const $ = id => card.querySelector('#' + id);
    const form = $('spRecForm');
    const q = $('spRecQ'), list = $('spRecList'), spin = $('spRecSpin'), find = $('spRecFind'), pick = $('spRecPick'), msg = $('spRecMsg'),
        nameIn = $('spRecName'), noteIn = $('spRecNote'), count = $('spRecCount'), send = $('spRecSend'), done = $('spRecDone');
    const https = u => (typeof u === 'string' && /^https:\/\/[^\s"'<>]+$/i.test(u)) ? u : '';
    const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
    const art = (u, cls) => { u = https(u); if (!u) return el('span', 'sp-rec-noart'); const im = new Image(); im.alt = ''; im.decoding = 'async'; im.src = u; if (cls) im.className = cls; im.onerror = () => im.replaceWith(el('span', 'sp-rec-noart')); return im; };
    let results = [], active = -1, chosen = null, timer = 0, seq = 0;
    const say = (t, err) => { msg.textContent = t || ''; msg.classList.toggle('err', !!err); };
    function close() { list.hidden = true; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); active = -1; }
    function setActive(i) {
        const opts = list.querySelectorAll('[role="option"]');
        if (!opts.length) return;
        active = (i + opts.length) % opts.length;
        opts.forEach((o, k) => o.setAttribute('aria-selected', k === active ? 'true' : 'false'));
        q.setAttribute('aria-activedescendant', opts[active].id);
        opts[active].scrollIntoView({ block: 'nearest' });
    }
    function show(items) {
        results = items; active = -1;
        if (!items.length) { list.replaceChildren(el('li', 'sp-rec-empty', 'No songs found. Try another spelling?')); }
        else list.replaceChildren(...items.map((t, i) => {
            const li = el('li', 'sp-rec-opt'); li.id = 'spRecOpt' + i; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false');
            const tx = el('span', 'sp-rec-txt'); tx.appendChild(el('b', '', t.name)); tx.appendChild(el('span', '', t.artist));
            li.appendChild(art(t.image)); li.appendChild(tx);
            li.addEventListener('mousedown', e => e.preventDefault());   // keep focus in the search box
            li.addEventListener('click', () => choose(i));
            return li;
        }));
        list.hidden = false; q.setAttribute('aria-expanded', 'true');
        say(items.length ? items.length + (items.length === 1 ? ' song' : ' songs') + ' found. Use the arrow keys to pick one.' : '');
    }
    function search() {
        const v = q.value.trim(), my = ++seq;
        if (v.length < 2) { close(); spin.hidden = true; say(''); return; }
        spin.hidden = false;
        fetch(W + '/music/search?q=' + encodeURIComponent(v.slice(0, 80)))
            .then(r => r.json().catch(() => ({})).then(d => ({ r, d })))
            .then(({ r, d }) => {
                if (my !== seq) return;
                spin.hidden = true;
                if (r.status === 429) { close(); say('Whoa, slow down a little! Try again in a moment.', true); return; }
                if (!r.ok) { close(); say(r.status === 503 ? "Spotify's napping. Please try again later." : "Search didn't work. Please try again.", true); return; }
                show((Array.isArray(d.results) ? d.results : []).filter(t => t && /^[A-Za-z0-9]{22}$/.test(t.id) && t.name).slice(0, 6)
                    .map(t => ({ id: t.id, name: String(t.name), artist: String(t.artist || ''), image: https(t.image), url: https(t.url) })));
            })
            .catch(() => { if (my === seq) { spin.hidden = true; close(); say("Can't reach Spotify right now. Please try again later.", true); } });
    }
    function choose(i) {
        const t = results[i]; if (!t) return;
        chosen = t; close();
        $('spRecArt').replaceChildren(art(t.image));
        $('spRecSong').textContent = t.name; $('spRecArtist').textContent = t.artist;
        find.hidden = true; pick.hidden = false; say('');
        nameIn.focus();
    }
    function reset(focus) {
        chosen = null; results = []; seq++;
        form.reset(); count.textContent = '0 / 140'; count.classList.remove('over');
        [nameIn, noteIn].forEach(x => x.classList.remove('bad'));
        list.replaceChildren(); close(); say('');
        done.hidden = true; form.hidden = false; pick.hidden = true; find.hidden = false;
        send.disabled = false;
        if (focus) q.focus();
    }
    q.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(search, 300); });
    q.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            if (list.hidden) { if (results.length) { list.hidden = false; q.setAttribute('aria-expanded', 'true'); } else return; }
            e.preventDefault(); setActive(active + (e.key === 'ArrowDown' ? 1 : -1));
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (!list.hidden && active >= 0) choose(active);
            else if (!list.hidden && results.length === 1) choose(0);
        } else if (e.key === 'Escape') {
            if (!list.hidden) { e.preventDefault(); e.stopPropagation(); close(); }
        }
    });
    q.addEventListener('blur', () => setTimeout(close, 150));
    q.addEventListener('focus', () => { if (results.length && q.value.trim().length >= 2) { list.hidden = false; q.setAttribute('aria-expanded', 'true'); } });
    $('spRecChange').addEventListener('click', () => { chosen = null; pick.hidden = true; find.hidden = false; say(''); q.focus(); if (results.length) { list.hidden = false; q.setAttribute('aria-expanded', 'true'); } });
    noteIn.addEventListener('input', () => { const n = noteIn.value.length; count.textContent = n + ' / 140'; count.classList.toggle('over', n > 140); });
    $('spRecAgain').addEventListener('click', () => reset(true));
    form.addEventListener('submit', e => {
        e.preventDefault();
        if (!chosen || send.disabled) return;
        [nameIn, noteIn].forEach(x => x.classList.remove('bad'));
        send.disabled = true; say('Sending...');
        const body = { id: chosen.id, name: nameIn.value.trim().slice(0, 40), note: noteIn.value.trim().slice(0, 140), website: $('spRecWeb').value };
        fetch(W + '/recs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
            .then(r => r.json().catch(() => ({})).then(d => ({ r, d })))
            .then(({ r, d }) => {
                send.disabled = false;
                const err = typeof d.error === 'string' ? d.error : '';
                if (r.ok && d.ok) {
                    $('spRecDoneTxt').textContent = d.added === false ? 'Sent to Vishal 🎧' : "Added to Vishal's playlist 🎧";
                    $('spRecDoneSong').textContent = chosen.name + ' · ' + chosen.artist;
                    form.hidden = true; done.hidden = false; done.focus(); return;
                }
                if (r.status === 429) { say(err || 'Whoa, slow down! Please try again later.', true); return; }
                if (r.status === 400) {
                    const f = d.field === 'name' ? nameIn : d.field === 'note' ? noteIn : null;
                    if (f) { f.classList.add('bad'); f.focus(); }
                    if (d.field === 'song') { chosen = null; pick.hidden = true; find.hidden = false; }
                    say(err || 'Please check that and try again.', true); return;
                }
                say(r.status === 503 ? "Spotify's napping. Please try again later." : "That didn't send. Please try again.", true);
            })
            .catch(() => { send.disabled = false; say("That didn't send. Check your connection and try again.", true); });
    });
        return { reset, focus: () => q.focus() };
    }

    function attach(o) {
        const button = o.button, host = o.host;
        if (!button || !host) return null;
        const wrap = document.createElement('div'); wrap.className = 'sp-rec-wrap'; wrap.id = 'spRecWrap';
        const clip = document.createElement('div'); clip.className = 'sp-rec-clip'; wrap.appendChild(clip);
        host.appendChild(wrap);
        button.setAttribute('aria-expanded', 'false'); button.setAttribute('aria-controls', 'spRecWrap');
        let api = null, isOpen = false;
        function open() {
            if (!api) {
                clip.innerHTML = TEMPLATE;   // static markup only: no remote text
                const card = clip.firstElementChild; if (o.compact) { card.classList.add('compact'); card.querySelector('#spRecQ').placeholder = 'Song or artist'; }   // the long hint is cut off there
                api = build(card);
                card.addEventListener('keydown', e => {
                    if (e.key !== 'Escape' || e.defaultPrevented || o.escape === false) return;
                    e.preventDefault(); e.stopPropagation(); close(true);
                });
            }
            isOpen = true; wrap.classList.add('open'); button.setAttribute('aria-expanded', 'true');
            if (o.onToggle) o.onToggle(true);
            setTimeout(() => { if (isOpen) api.focus(); }, 60);
        }
        function close(focusButton) {
            if (!isOpen) return;
            isOpen = false; wrap.classList.remove('open'); button.setAttribute('aria-expanded', 'false');
            if (o.onToggle) o.onToggle(false);
            if (focusButton) button.focus();
            setTimeout(() => { if (!isOpen && api) api.reset(false); }, 400);   // fresh form next time
        }
        button.addEventListener('click', e => { e.stopPropagation(); if (isOpen) close(false); else open(); });
        return { open, close, isOpen: () => isOpen };
    }
    window.musicRecs = { attach };
})();
