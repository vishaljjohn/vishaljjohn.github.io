/* Play buttons for the recently played lists. The Worker's /music sends an exact 30-second sample (Deezer, matched by
   the recording's ISRC) when it can; otherwise this looks the song up in Apple's free search API (Spotify no longer
   offers previews). Songs without a sample
   open on Spotify instead. Lookups run ahead of the tap because phones only
   allow audio and new tabs straight from a tap. */
(function () {
  var found = {};   // "name|artist" -> promise of a sample url ('' if none)
  var audio = null, playing = '';
  var subs = [];    // pages that want to know which sample is playing (spPreview.on)

  // lower-case, accents removed, any script kept (so non-English titles can still match)
  function norm(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim(); }
  // "Song (feat. X) - Remastered 2011" -> "Song"
  function title(s) { return String(s || '').replace(/\s*[(\[].*$/, '').replace(/\s+-\s+.*$/, ''); }
  function close(a, b) { a = norm(a); b = norm(b); return !!a && !!b && (a.indexOf(b) !== -1 || b.indexOf(a) !== -1); }

  function lookup(name, artist) {
    var key = name + '|' + artist;
    if (!found[key]) {
      found[key] = fetch('https://itunes.apple.com/search?entity=song&limit=10&country=US&term=' + encodeURIComponent(title(name) + ' ' + artist))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var hit = (d.results || []).filter(function (r) {
            return r.previewUrl && close(title(r.trackName), title(name)) && close(r.artistName, artist);
          })[0];
          return hit && /^https:\/\//.test(hit.previewUrl) ? hit.previewUrl : '';   // only ever play https audio
        })
        .catch(function () { return ''; });
    }
    return found[key];
  }

  function paint() {
    var btns = document.querySelectorAll('.sp-play');
    // the list was rebuilt without the song that's playing: stop it rather than leave it with no pause button
    if (playing && !Array.prototype.some.call(btns, function (b) { return b.dataset.key === playing; })) {
      if (audio) audio.pause();
      playing = '';
    }
    Array.prototype.forEach.call(btns, function (b) {
      var on = !!playing && b.dataset.key === playing;
      b.classList.toggle('on', on);
      b.querySelector('i').className = 'fas ' + (on ? 'fa-pause' : b.dataset.url ? 'fa-play' : 'fa-external-link-alt');
      b.setAttribute('aria-label', (on ? 'Pause ' : b.dataset.url ? 'Play a sample of ' : 'Open on Spotify: ') + b.dataset.label);
    });
    subs.forEach(function (fn) { try { fn(playing); } catch (e) { /* a listener's bug shouldn't stop the buttons */ } });
  }

  function stop() {
    if (audio) audio.pause();
    playing = '';
    paint();
  }

  function button(name, artist, spotifyUrl, preview) {
    var key = name + '|' + artist;
    if (!/^https:\/\//.test(preview || '')) preview = '';   // the sample link comes from the Worker: https only
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'sp-play';
    b.dataset.key = key; b.dataset.label = name + ' by ' + artist; b.dataset.url = '';
    b.innerHTML = '<i class="fas fa-play" aria-hidden="true"></i>';
    if (preview) b.dataset.url = preview;
    else lookup(name, artist).then(function (url) { b.dataset.url = url; paint(); });
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (!b.dataset.url) { window.open(spotifyUrl, '_blank', 'noopener'); return; }
      if (playing === key) { stop(); return; }
      if (!audio) { audio = new Audio(); audio.addEventListener('ended', stop); }
      audio.src = b.dataset.url;
      playing = key; paint();
      var p = audio.play();
      if (p && p.catch) p.catch(function () {
        if (playing === key) stop();
        // an old sample link can expire on a page left open for hours: swap in Apple's sample for next time
        if (preview && b.dataset.url === preview) lookup(name, artist).then(function (url) { b.dataset.url = url; paint(); });
      });
    });
    return b;
  }

  window.spPreview = {
    button: button, stop: stop, paint: paint,
    on: function (fn) { subs.push(fn); },              // fn(key of the playing sample, or '') after every repaint
    audio: function () { return audio; }               // the shared <audio>, for progress displays
  };
})();
