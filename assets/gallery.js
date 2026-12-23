/* Reusable 3D spin-carousel gallery (styles in assets/gallery.css).
   Auto-initialises every .spin-gallery on the page and adds, at runtime:
   prev/next arrows inside the stage, a "3 / 8" counter, thumbnails that jump to a photo,
   an enlarge button, a play/pause button for the slideshow, arrow keys, swipe, and a
   shared lightbox (prev/next, swipe, Esc, focus trap). Markup expected:
   <div class="spin-gallery">
     <div class="spin-stage"><div class="spin-ring">
        <div class="spin-card" data-caption="..."><img src="..." alt="..."></div> ...
     </div></div>          (tools/build.py swaps in smaller copies and adds data-full, the photo the lightbox opens)
     <div class="spin-caption"></div>
     <p class="spin-hint">...</p>   (hidden once enhanced)
     <div class="spin-controls">
        <button type="button" class="spin-btn spin-prev" aria-label="Previous">&#8249;</button>
        <button type="button" class="spin-btn spin-next" aria-label="Next">&#8250;</button>
     </div>
   </div>
*/
(function () {
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EASE = reduceMotion ? 'none' : 'transform 0.6s cubic-bezier(0.22, 0.61, 0.36, 1)';

  function icon(d) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" ' +
      'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>';
  }
  var ICONS = {
    prev: icon('<path d="M15 5l-7 7 7 7"/>'),
    next: icon('<path d="M9 5l7 7-7 7"/>'),
    zoom: icon('<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>'),
    pause: icon('<path d="M9 5v14M15 5v14"/>'),
    play: icon('<path d="M8 5l11 7-11 7z" fill="currentColor"/>')
  };

  /* ---------- Shared lightbox (one per page, used by every carousel) ---------- */
  var lb = null;
  function ensureLightbox() {
    if (lb) return lb;
    var overlay = document.createElement('div');
    overlay.className = 'spin-lightbox';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Photo viewer');
    overlay.innerHTML =
      '<button type="button" class="spin-lb-close" aria-label="Close photo viewer">&times;</button>' +
      '<div class="spin-lb-counter" aria-live="polite"></div>' +
      '<button type="button" class="spin-lb-nav spin-lb-prev" aria-label="Previous photo">&#8249;</button>' +
      '<img class="spin-lb-img" alt="">' +
      '<button type="button" class="spin-lb-nav spin-lb-next" aria-label="Next photo">&#8250;</button>' +
      '<div class="spin-lb-caption"></div>';
    document.body.appendChild(overlay);

    var img = overlay.querySelector('.spin-lb-img');
    var cap = overlay.querySelector('.spin-lb-caption');
    var counter = overlay.querySelector('.spin-lb-counter');
    var closeBtn = overlay.querySelector('.spin-lb-close');
    var prevB = overlay.querySelector('.spin-lb-prev');
    var nextB = overlay.querySelector('.spin-lb-next');

    var items = [], idx = 0, onClose = null, lastFocus = null, swapTimer = null;

    function preload(i) { var it = items[(i + items.length) % items.length]; if (it && it.src) (new Image()).src = it.src; }
    function render(animate) {
      var it = items[idx]; if (!it) return;
      function apply() {
        img.src = it.src;
        img.alt = it.alt || it.caption || '';
        img.classList.remove('is-swapping');
      }
      clearTimeout(swapTimer);
      if (animate && !reduceMotion) { img.classList.add('is-swapping'); swapTimer = setTimeout(apply, 150); } else apply();
      cap.textContent = it.caption || '';
      cap.style.display = it.caption ? '' : 'none';
      var many = items.length > 1;
      counter.textContent = many ? (idx + 1) + ' / ' + items.length : '';
      counter.style.display = many ? '' : 'none';
      prevB.style.display = many ? '' : 'none';
      nextB.style.display = many ? '' : 'none';
      if (many) { preload(idx + 1); preload(idx - 1); }
    }
    function go(d) { if (items.length < 2) return; idx = (idx + d + items.length) % items.length; render(true); }
    function close() {
      if (!overlay.classList.contains('open')) return;
      overlay.classList.remove('open');
      document.documentElement.style.overflow = '';
      if (onClose) onClose(idx);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }

    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    closeBtn.addEventListener('click', close);
    prevB.addEventListener('click', function (e) { e.stopPropagation(); go(-1); });
    nextB.addEventListener('click', function (e) { e.stopPropagation(); go(1); });
    document.addEventListener('keydown', function (e) {
      if (!overlay.classList.contains('open')) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Tab') {   // keep keyboard focus inside the open photo
        var f = [closeBtn, prevB, nextB].filter(function (b) { return b.style.display !== 'none'; });
        var at = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    });
    // Swipe on the enlarged image / overlay
    var sx = 0, sy = 0;
    overlay.addEventListener('touchstart', function (e) { var t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
    overlay.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    }, { passive: true });

    lb = {
      show: function (list, start, closeCb) {
        items = list || []; idx = Math.max(0, Math.min(start || 0, items.length - 1)); onClose = closeCb || null;
        render(false);
        lastFocus = document.activeElement;
        overlay.classList.add('open');
        document.documentElement.style.overflow = 'hidden';
        closeBtn.focus({ preventScroll: true });
      },
      isOpen: function () { return overlay.classList.contains('open'); }
    };
    return lb;
  }
  function lightboxOpen() { return !!(lb && lb.isOpen()); }

  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    return e;
  }

  /* ---------- A single carousel ---------- */
  function initGallery(gallery) {
    var stage = gallery.querySelector('.spin-stage');
    var ring = gallery.querySelector('.spin-ring');
    var captionEl = gallery.querySelector('.spin-caption');
    if (!stage || !ring) return;

    var cards = Array.prototype.slice.call(ring.querySelectorAll('.spin-card'));
    var n = cards.length;
    if (n < 1) return;

    gallery.classList.add('is-enhanced');
    if (n === 1) gallery.classList.add('is-single');
    gallery.setAttribute('role', 'region');
    gallery.setAttribute('aria-roledescription', 'carousel');
    if (!gallery.getAttribute('aria-label')) gallery.setAttribute('aria-label', n === 1 ? 'Photo' : 'Photo gallery, ' + n + ' photos');

    function captionOf(card) {
      return card.getAttribute('data-caption') || (card.querySelector('img') ? card.querySelector('img').alt : '') || '';
    }
    function buildItems() {
      return cards.map(function (c) {
        var im = c.querySelector('img');
        return { src: im ? (im.getAttribute('data-full') || im.currentSrc || im.src) : '', alt: im ? im.alt : '', caption: captionOf(c) };
      });
    }

    /* ----- Controls built at runtime ----- */
    var live = el('div', 'spin-sr');
    live.setAttribute('aria-live', 'polite');
    gallery.appendChild(live);

    var tools = el('div', 'spin-tools');
    var zoomBtn = el('button', 'spin-tool spin-zoom', ICONS.zoom);
    zoomBtn.type = 'button';
    zoomBtn.setAttribute('aria-label', 'Enlarge photo');
    zoomBtn.tabIndex = -1;   // the front photo is already a keyboard button; this one is for pointer and touch
    var playBtn = null;
    tools.appendChild(zoomBtn);
    stage.appendChild(tools);

    var prevBtn = gallery.querySelector('.spin-prev');
    var nextBtn = gallery.querySelector('.spin-next');
    var counter = null, thumbs = [];

    if (n > 1) {
      if (!prevBtn) { prevBtn = el('button', 'spin-btn spin-prev'); prevBtn.type = 'button'; }
      if (!nextBtn) { nextBtn = el('button', 'spin-btn spin-next'); nextBtn.type = 'button'; }
      prevBtn.innerHTML = ICONS.prev; prevBtn.setAttribute('aria-label', 'Previous photo');
      nextBtn.innerHTML = ICONS.next; nextBtn.setAttribute('aria-label', 'Next photo');
      stage.appendChild(prevBtn); stage.appendChild(nextBtn);

      counter = el('div', 'spin-counter');
      counter.setAttribute('aria-hidden', 'true');
      stage.appendChild(counter);

      if (!reduceMotion) {
        playBtn = el('button', 'spin-tool spin-play');
        playBtn.type = 'button';
        tools.insertBefore(playBtn, zoomBtn);
      }

      var strip = el('div', 'spin-thumbs');
      strip.setAttribute('role', 'group');
      strip.setAttribute('aria-label', 'Choose a photo');
      cards.forEach(function (c, i) {
        var b = el('button', 'spin-thumb');
        b.type = 'button';
        b.setAttribute('aria-label', 'Photo ' + (i + 1) + ' of ' + n + ': ' + (captionOf(c) || 'photo'));
        var ti = document.createElement('img');
        ti.alt = ''; ti.decoding = 'async';
        b.appendChild(ti);
        b.addEventListener('click', function () { userAct(); goTo(i, true); });
        strip.appendChild(b);
        thumbs.push(b);
      });
      if (captionEl && captionEl.nextSibling) gallery.insertBefore(strip, captionEl.nextSibling);
      else gallery.appendChild(strip);
    }
    var oldCtrls = gallery.querySelector('.spin-controls');
    if (oldCtrls && !oldCtrls.children.length) oldCtrls.parentNode.removeChild(oldCtrls);

    /* ----- Load every photo once the gallery gets near the screen -----
       The browser's own lazy loading (notably iPhone Safari) treats cards turned sideways
       in 3D as off-screen and never fetches them, so watch the flat stage instead. */
    var loaded = false;
    function loadAll() {
      if (loaded) return; loaded = true;
      cards.forEach(function (c, i) {
        var im = c.querySelector('img'); if (!im) return;
        var wasLazy = im.getAttribute('loading') === 'lazy';
        im.decoding = 'async';
        im.loading = 'eager'; im.removeAttribute('loading');
        if (wasLazy && !(im.complete && im.naturalWidth)) {
          var s = im.getAttribute('src');             // re-set src so engines that ignore the
          im.removeAttribute('src'); im.setAttribute('src', s);   // loading change still fetch it
        }
        if (thumbs[i]) thumbs[i].querySelector('img').src = im.getAttribute('src').replace('/images/gallery/', '/images/gallery/t/');
      });
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        if (entries.some(function (e) { return e.isIntersecting; })) { loadAll(); io.disconnect(); }
      }, { rootMargin: '900px 0px' });
      io.observe(stage);
    } else {
      loadAll();
    }

    // keyboard users: the front photo is a button (Enter or Space enlarges it)
    function makeKeyboard(card, i, front) {
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', 'Enlarge photo ' + (i + 1) + ': ' + (captionOf(card) || 'photo'));
      card.tabIndex = front ? 0 : -1;
      if (front) card.removeAttribute('aria-hidden'); else card.setAttribute('aria-hidden', 'true');
      if (!card._vjKeys) {
        card._vjKeys = true;
        card.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enlarge(i); }
        });
      }
    }

    var current = 0;
    function enlarge(i) {
      userAct();
      ensureLightbox().show(buildItems(), i, function (at) { if (at !== frontIndex()) goTo(at, false); });
    }
    zoomBtn.addEventListener('click', function () { enlarge(n === 1 ? 0 : frontIndex()); });

    // With a single image there is nothing to spin: show it flat but still clickable.
    if (n === 1) {
      cards[0].style.transform = 'none';
      ring.style.transform = 'none';
      if (captionEl) captionEl.textContent = captionOf(cards[0]);
      cards[0].addEventListener('click', function () { enlarge(0); });
      makeKeyboard(cards[0], 0, true);
      return;
    }

    var theta = 360 / n;
    var radius = 0;
    var angle = 0;
    var dragging = false, lastX = 0, downX = 0, downY = 0, axis = '', moved = false, startAngle = 0;
    var autoTimer = null, idleTimer = null;

    function layout() {
      var halfCard = (cards[0].offsetWidth || 340) / 2;
      radius = (n === 2) ? Math.round(halfCard * 1.1) : Math.round(halfCard / Math.tan(Math.PI / n)) + 40;
      cards.forEach(function (card, i) {
        card.style.transform = 'rotateY(' + (i * theta) + 'deg) translateZ(' + radius + 'px)';
      });
    }
    layout();

    cards.forEach(function (card, i) {
      card.addEventListener('click', function () {
        if (moved) return;            // was a drag, not a click
        if (i === frontIndex()) enlarge(i);   // front card -> enlarge
        else { userAct(); goTo(i, true); }    // side card -> bring to front
      });
    });

    function frontIndex() {
      var idx = Math.round(-angle / theta) % n;
      if (idx < 0) idx += n;
      return idx;
    }
    function update(announce) {
      ring.style.transform = 'translateZ(-' + radius + 'px) rotateY(' + angle + 'deg)';
      var fi = frontIndex();
      var hadFocus = cards.indexOf(document.activeElement) >= 0;
      cards.forEach(function (c, i) {
        var rel = ((i * theta + angle) % 360 + 540) % 360 - 180;   // angle from the front, -180..180
        c.classList.toggle('dim', i !== fi);
        c.classList.toggle('far', n >= 4 && Math.abs(rel) > 100);
        makeKeyboard(c, i, i === fi);
      });
      if (hadFocus) cards[fi].focus({ preventScroll: true });
      var cap = captionOf(cards[fi]);
      if (captionEl && captionEl.textContent !== cap) captionEl.textContent = cap;
      counter.textContent = (fi + 1) + ' / ' + n;
      if (fi !== current || announce) {
        var thumbFocus = thumbs.indexOf(document.activeElement) >= 0;
        thumbs.forEach(function (t, i) { t.setAttribute('aria-current', i === fi ? 'true' : 'false'); });
        var strip = thumbs[0].parentNode, t = thumbs[fi];
        if (strip.scrollWidth > strip.clientWidth) {
          strip.scrollLeft = t.offsetLeft - strip.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2;
        }
        if (thumbFocus) t.focus({ preventScroll: true });
        if (announce) live.textContent = 'Photo ' + (fi + 1) + ' of ' + n + (cap ? ': ' + cap : '');
        current = fi;
      }
    }
    function goTo(i, announce) {
      var d = ((i - frontIndex()) % n + n) % n;
      if (d > n / 2) d -= n;
      stopAuto();
      ring.style.transition = EASE;
      angle = Math.round(angle / theta) * theta - d * theta;
      update(announce);
    }
    function step(dir) { userAct(); goTo(frontIndex() + dir, true); }

    /* ----- Slideshow: on by default (as before), only while on screen and not reduced motion.
       WCAG 2.2.2: it pauses on hover or focus, stops for good once the visitor uses the
       gallery, and the pause/play button turns it off or back on. ----- */
    var inView = false, userStopped = reduceMotion, hovering = false, forcePlay = false;
    function userAct() { userStopped = true; forcePlay = false; stopAuto(); clearTimeout(idleTimer); syncPlay(); }
    function syncPlay() {
      if (!playBtn) return;
      var on = !userStopped;
      playBtn.innerHTML = on ? ICONS.pause : ICONS.play;
      playBtn.setAttribute('aria-label', on ? 'Pause slideshow' : 'Play slideshow');
    }
    gallery.addEventListener('mouseenter', function () { hovering = true; if (!forcePlay) stopAuto(); });
    gallery.addEventListener('mouseleave', function () { hovering = false; restartIdle(); });
    gallery.addEventListener('focusin', function (e) { if (e.target !== playBtn) userAct(); });
    function canAuto() { return inView && !document.hidden && !reduceMotion && !dragging && !userStopped && (forcePlay || !hovering); }
    function startAuto() {
      if (autoTimer || !canAuto()) return;
      autoTimer = setInterval(function () {
        if (!canAuto()) { stopAuto(); return; }
        if (lightboxOpen()) return;
        ring.style.transition = reduceMotion ? 'none' : 'transform 0.9s cubic-bezier(0.45, 0, 0.25, 1)';
        angle -= theta; update(false);
      }, 2600);
    }
    function stopAuto() { clearInterval(autoTimer); autoTimer = null; }
    function restartIdle() { clearTimeout(idleTimer); if (!userStopped) idleTimer = setTimeout(startAuto, 1500); }
    if (playBtn) {
      playBtn.addEventListener('click', function () {
        if (userStopped) {
          userStopped = false; forcePlay = true; syncPlay();
          ring.style.transition = EASE; angle -= theta; update(false);   // move right away so the click visibly works
          startAuto();
        } else userAct();
      });
      syncPlay();
    }

    /* ----- Arrow keys while anything in the gallery has focus ----- */
    gallery.addEventListener('keydown', function (e) {
      if (lightboxOpen()) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'Home') { e.preventDefault(); userAct(); goTo(0, true); }
      else if (e.key === 'End') { e.preventDefault(); userAct(); goTo(n - 1, true); }
    });

    /* ----- Drag (mouse) and swipe (touch) ----- */
    function onDown(e) {
      if (e.target.closest && e.target.closest('button:not(.spin-card)')) return;   // arrows and tools are plain buttons
      if (e.type === 'mousedown' && e.button !== 0) return;
      dragging = true; moved = false; axis = e.touches ? '' : 'x';   // mouse drags are always sideways
      startAngle = Math.round(angle / theta) * theta;
      downX = lastX = (e.touches ? e.touches[0].clientX : e.clientX);
      downY = (e.touches ? e.touches[0].clientY : e.clientY);
      ring.style.transition = 'none'; stopAuto(); stage.classList.add('grabbing');
    }
    function onMove(e) {
      if (!dragging) return;
      var x = (e.touches ? e.touches[0].clientX : e.clientX), y = (e.touches ? e.touches[0].clientY : e.clientY);
      // On touch screens, decide once whether this is a sideways swipe or a page scroll.
      if (!axis) {
        var ax = Math.abs(x - downX), ay = Math.abs(y - downY);
        if (ax < 8 && ay < 8) return;
        axis = ax > ay ? 'x' : 'y';
      }
      if (axis === 'y') return;
      var dx = x - lastX; lastX = x; if (Math.abs(x - downX) > 6) moved = true; angle += dx * 0.4; update(false);
    }
    function onCancel() { if (!dragging) return; dragging = false; stage.classList.remove('grabbing'); angle = startAngle; ring.style.transition = EASE; update(false); restartIdle(); }
    function onUp() {
      if (!dragging) return;
      if (axis === 'y' || !axis || !moved) { onCancel(); return; }   // a scroll or a tap, not a swipe
      dragging = false; stage.classList.remove('grabbing');
      userAct();
      // A deliberate swipe always moves at least one photo (with 2-3 photos a step is 120-180 degrees).
      var dist = lastX - downX, target = Math.round(angle / theta) * theta;
      ring.style.transition = EASE;
      if (target === startAngle && Math.abs(dist) > 40) angle = startAngle + (dist > 0 ? theta : -theta);
      else angle = target;
      update(true);
    }

    stage.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    stage.addEventListener('touchstart', onDown, { passive: true });
    stage.addEventListener('touchmove', onMove, { passive: true });
    stage.addEventListener('touchend', onUp);
    stage.addEventListener('touchcancel', onCancel);   // e.g. a notification interrupts the swipe

    prevBtn.addEventListener('click', function () { step(-1); });
    nextBtn.addEventListener('click', function () { step(1); });

    // Re-measure on resize / rotation (card sizes change at the phone breakpoints)
    var rt = null;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { var t = ring.style.transition; ring.style.transition = 'none'; layout(); update(false); ring.style.transition = t; }, 150);
    });

    // Pause when the tab is hidden; resume when it's back (if the gallery is on screen).
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { stopAuto(); clearTimeout(idleTimer); }
      else if (inView) restartIdle();
    });

    current = -1;
    update(false);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          inView = e.isIntersecting;
          if (inView) { clearTimeout(idleTimer); if (!userStopped) idleTimer = setTimeout(startAuto, 600); }   // start soon after it scrolls into view
          else { stopAuto(); clearTimeout(idleTimer); }
        });
      }, { threshold: 0.4 }).observe(stage);
    } else { inView = true; restartIdle(); }
  }

  function initAll() {
    var galleries = document.querySelectorAll('.spin-gallery');
    Array.prototype.forEach.call(galleries, initGallery);
  }

  if (document.readyState !== 'loading') initAll();
  else document.addEventListener('DOMContentLoaded', initAll);
})();
