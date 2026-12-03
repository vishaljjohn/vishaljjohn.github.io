/* Reusable 3D spin-carousel gallery.
   Auto-initialises every .spin-gallery on the page.
   Click any photo to enlarge it in a shared lightbox.
   Markup expected:
   <div class="spin-gallery">
     <div class="spin-stage"><div class="spin-ring">
        <div class="spin-card" data-caption="..."><img src="..." alt="..."></div> ...
     </div></div>
     <div class="spin-caption"></div>
     <p class="spin-hint">Drag to spin &middot; click a photo to enlarge</p>
     <div class="spin-controls">
        <button type="button" class="spin-btn spin-prev" aria-label="Previous">&#8249;</button>
        <button type="button" class="spin-btn spin-next" aria-label="Next">&#8250;</button>
     </div>
   </div>
*/
(function () {

  /* ---------- Shared lightbox (one per page, used by every carousel) ----------
     Navigable: prev/next buttons, "X of N" counter, arrow keys, and swipe. */
  var lb = null;
  function ensureLightbox() {
    if (lb) return lb;
    var overlay = document.createElement('div');
    overlay.className = 'spin-lightbox';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML =
      '<button type="button" class="spin-lb-close" aria-label="Close">&times;</button>' +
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

    var items = [], idx = 0;

    function render() {
      var it = items[idx]; if (!it) return;
      img.src = it.src;
      img.alt = it.alt || it.caption || '';
      cap.textContent = it.caption || '';
      cap.style.display = it.caption ? '' : 'none';
      var many = items.length > 1;
      counter.textContent = many ? (idx + 1) + ' of ' + items.length : '';
      counter.style.display = many ? '' : 'none';
      prevB.style.display = many ? '' : 'none';
      nextB.style.display = many ? '' : 'none';
    }
    function go(d) { if (!items.length) return; idx = (idx + d + items.length) % items.length; render(); }
    var lastFocus = null;
    function close() {
      overlay.classList.remove('open');
      document.documentElement.style.overflow = '';
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }

    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    closeBtn.addEventListener('click', close);
    prevB.addEventListener('click', function (e) { e.stopPropagation(); go(-1); });
    nextB.addEventListener('click', function (e) { e.stopPropagation(); go(1); });
    document.addEventListener('keydown', function (e) {
      if (!overlay.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'Tab') {   // keep keyboard focus inside the open photo
        var f = [closeBtn, prevB, nextB].filter(function (b) { return b.style.display !== 'none'; });
        var at = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowRight') go(1);
    });
    // Swipe on the enlarged image / overlay
    var sx = 0, sy = 0;
    overlay.addEventListener('touchstart', function (e) { var t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; }, { passive: true });
    overlay.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    }, { passive: true });

    lb = {
      show: function (list, start) {
        items = list || []; idx = Math.max(0, Math.min(start || 0, items.length - 1));
        render();
        overlay.classList.add('open');
        document.documentElement.style.overflow = 'hidden';
        lastFocus = document.activeElement;
        closeBtn.focus({ preventScroll: true });
      }
    };
    return lb;
  }

  /* ---------- A single carousel ---------- */
  function initGallery(gallery) {
    var stage = gallery.querySelector('.spin-stage');
    var ring = gallery.querySelector('.spin-ring');
    var captionEl = gallery.querySelector('.spin-caption');
    var prevBtn = gallery.querySelector('.spin-prev');
    var nextBtn = gallery.querySelector('.spin-next');
    if (!stage || !ring) return;

    var cards = Array.prototype.slice.call(ring.querySelectorAll('.spin-card'));
    var n = cards.length;
    if (n < 1) return;

    function captionOf(card) {
      return card.getAttribute('data-caption') || (card.querySelector('img') ? card.querySelector('img').alt : '') || '';
    }
    function buildItems() {
      return cards.map(function (c) {
        var im = c.querySelector('img');
        return { src: im ? (im.currentSrc || im.src) : '', alt: im ? im.alt : '', caption: captionOf(c) };
      });
    }
    function enlarge(i) { ensureLightbox().show(buildItems(), i); }

    // Load every photo in the carousel once it gets near the screen. The browser's own
    // lazy loading (notably iPhone Safari) treats the cards turned sideways in 3D as
    // off-screen and never fetches them, so the carousel showed blank cards until a
    // photo was opened in the lightbox. The stage itself is flat, so watch that instead.
    var loaded = false;
    function loadAll() {
      if (loaded) return; loaded = true;
      cards.forEach(function (c) {
        var im = c.querySelector('img'); if (!im) return;
        var wasLazy = im.getAttribute('loading') === 'lazy';
        im.loading = 'eager'; im.removeAttribute('loading');
        if (wasLazy && !(im.complete && im.naturalWidth)) {
          var s = im.getAttribute('src');             // re-set src so engines that ignore the
          im.removeAttribute('src'); im.setAttribute('src', s);   // loading change still fetch it
        }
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
      card.setAttribute('aria-label', 'Enlarge photo: ' + (captionOf(card) || 'photo ' + (i + 1)));
      card.tabIndex = front ? 0 : -1;
      if (front) card.removeAttribute('aria-hidden'); else card.setAttribute('aria-hidden', 'true');
      if (!card._vjKeys) {
        card._vjKeys = true;
        card.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enlarge(i); }
        });
      }
    }

    // With a single image there is nothing to spin: show it flat but still clickable.
    if (n === 1) {
      cards[0].style.transform = 'none';
      ring.style.transform = 'none';
      if (captionEl) captionEl.textContent = captionOf(cards[0]);
      var hint1 = gallery.querySelector('.spin-hint');
      var ctrls1 = gallery.querySelector('.spin-controls');
      if (hint1) hint1.textContent = (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches ? 'Tap' : 'Click') + ' the photo to enlarge';
      if (ctrls1) ctrls1.style.display = 'none';
      cards[0].addEventListener('click', function () { enlarge(0); });
      makeKeyboard(cards[0], 0, true);
      return;
    }

    // Touch screens: say "swipe/tap" instead of "drag/click"
    var hintEl = gallery.querySelector('.spin-hint');
    if (hintEl && window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches) {
      hintEl.textContent = hintEl.textContent.replace(/^Drag/, 'Swipe').replace(/click/g, 'tap');
    }

    var theta = 360 / n;
    var halfCard = (cards[0].offsetWidth || 340) / 2;
    var radius = (n === 2) ? 200 : Math.round(halfCard / Math.tan(Math.PI / n)) + 40;
    var angle = 0;
    var dragging = false, lastX = 0, downX = 0, downY = 0, axis = '', moved = false, startAngle = 0;
    var autoTimer = null, idleTimer = null;

    cards.forEach(function (card, i) {
      card.style.transform = 'rotateY(' + (i * theta) + 'deg) translateZ(' + radius + 'px)';
      card.addEventListener('click', function () {
        if (moved) return;            // was a drag, not a click
        var fi = frontIndex();
        userStopped = true;
        if (i === fi) enlarge(i);     // front card -> enlarge
        else { stopAuto(); ring.style.transition = 'transform 0.5s ease-out'; angle += (fi - i) * theta; update(); restartIdle(); } // side card -> bring to front
      });
    });

    function frontIndex() {
      var idx = Math.round(-angle / theta) % n;
      if (idx < 0) idx += n;
      return idx;
    }
    function update() {
      ring.style.transform = 'translateZ(-' + radius + 'px) rotateY(' + angle + 'deg)';
      var fi = frontIndex();
      var hadFocus = cards.indexOf(document.activeElement) >= 0;
      cards.forEach(function (c, i) { c.classList.toggle('dim', i !== fi); makeKeyboard(c, i, i === fi); });
      if (hadFocus) cards[fi].focus({ preventScroll: true });
      if (captionEl) captionEl.textContent = captionOf(cards[fi]);
    }
    function snap() { angle = Math.round(angle / theta) * theta; ring.style.transition = 'transform 0.5s ease-out'; update(); }
    function step(dir) { userStopped = true; stopAuto(); ring.style.transition = 'transform 0.5s ease-out'; angle += -dir * theta; update(); restartIdle(); }

    // Auto-rotate only while the gallery is on screen (it used to start 4s after page load,
    // so visitors scrolling down arrived mid-spin), and pause while a photo is enlarged.
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var inView = false;
    function lightboxOpen() { var o = document.querySelector('.spin-lightbox'); return !!(o && o.classList.contains('open')); }
    // WCAG 2.2.2: once the visitor uses the gallery (arrows, swipe, click) it stops spinning for good,
    // and it pauses while the pointer or keyboard focus is on it
    var userStopped = false, hovering = false;
    gallery.addEventListener('mouseenter', function () { hovering = true; stopAuto(); });
    gallery.addEventListener('mouseleave', function () { hovering = false; restartIdle(); });
    gallery.addEventListener('focusin', function () { userStopped = true; stopAuto(); });
    function canAuto() { return inView && !document.hidden && !reduceMotion && !dragging && !userStopped && !hovering; }
    function startAuto() {
      if (autoTimer || !canAuto()) return;
      autoTimer = setInterval(function () {
        if (!canAuto()) { stopAuto(); return; }
        if (lightboxOpen()) return;
        ring.style.transition = 'transform 0.9s linear'; angle -= theta; update();
      }, 2600);
    }
    function stopAuto() { clearInterval(autoTimer); autoTimer = null; }
    function restartIdle() { clearTimeout(idleTimer); idleTimer = setTimeout(startAuto, 4000); }

    function onDown(e) {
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
      // A vertical scroll over the gallery used to spin it (and could skip a photo).
      if (!axis) {
        var ax = Math.abs(x - downX), ay = Math.abs(y - downY);
        if (ax < 8 && ay < 8) return;
        axis = ax > ay ? 'x' : 'y';
      }
      if (axis === 'y') return;
      var dx = x - lastX; lastX = x; if (Math.abs(x - downX) > 6) moved = true; angle += dx * 0.4; update();
    }
    function onCancel() { if (!dragging) return; dragging = false; stage.classList.remove('grabbing'); angle = startAngle; ring.style.transition = 'transform 0.5s ease-out'; update(); restartIdle(); }
    function onUp() {
      if (!dragging) return;
      if (axis === 'y' || !axis) { onCancel(); return; }   // it was a scroll or a tap, not a swipe
      dragging = false; stage.classList.remove('grabbing');
      // A deliberate swipe always moves at least one photo. With only 2-3 photos each step is
      // 120-180 degrees, so a normal thumb swipe used to round back to the same photo.
      var dist = lastX - downX, target = Math.round(angle / theta) * theta;
      userStopped = true;
      if (target === startAngle && Math.abs(dist) > 40) { angle = startAngle + (dist > 0 ? theta : -theta); ring.style.transition = 'transform 0.5s ease-out'; update(); }
      else snap();
      restartIdle();
    }

    stage.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    stage.addEventListener('touchstart', onDown, { passive: true });
    stage.addEventListener('touchmove', onMove, { passive: true });
    stage.addEventListener('touchend', onUp);
    stage.addEventListener('touchcancel', onCancel);   // e.g. a notification interrupts the swipe

    if (prevBtn) prevBtn.addEventListener('click', function () { step(-1); });
    if (nextBtn) nextBtn.addEventListener('click', function () { step(1); });

    // Pause when the tab is hidden; resume when it's back (if the gallery is on screen).
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { stopAuto(); clearTimeout(idleTimer); }
      else if (inView) restartIdle();
    });

    update();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          inView = e.isIntersecting;
          if (inView) { clearTimeout(idleTimer); idleTimer = setTimeout(startAuto, 600); }   // start spinning soon after it scrolls into view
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
