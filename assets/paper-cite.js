/* "Copy citation" button on paper pages: copies the citation stored in data-cite, shows "Copied!" */
(function () {
  var b = document.getElementById('copyCite');
  if (!b) return;
  function legacy(t) {
    return new Promise(function (res, rej) {
      var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0'; document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, t.length);
      try { document.execCommand('copy') ? res() : rej(); } catch (e) { rej(e); } finally { ta.remove(); }
    });
  }
  function copy(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).catch(function () { return legacy(t); });
    return legacy(t);
  }
  b.addEventListener('click', function () {
    copy(b.getAttribute('data-cite') || '')
      .then(function () { b.textContent = 'Copied!'; })
      .catch(function () { b.textContent = 'Copy failed'; })
      .then(function () { setTimeout(function () { b.textContent = 'Copy citation'; }, 1800); });
  });
})();
