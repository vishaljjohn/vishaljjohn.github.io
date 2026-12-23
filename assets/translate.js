/* Language button: a floating "文A" button that opens the current page in Google Translate
   (www-vishaljohn-com.translate.goog), which keeps translating as visitors click around.
   On a translated copy it also offers the English original. Machine translation only;
   the White Flag page has its own hand-made Spanish and doesn't load this file. */
(function () {
  var LANGS = [
    ["es", "Español"], ["ar", "العربية"], ["zh-CN", "中文"], ["fr", "Français"],
    ["hi", "हिन्दी"], ["ja", "日本語"], ["ko", "한국어"], ["ml", "മലയാളം"],
    ["ne", "नेपाली"], ["pt", "Português"], ["so", "Soomaali"], ["sw", "Kiswahili"],
    ["uk", "Українська"], ["vi", "Tiếng Việt"]
  ];
  var RTL = { ar: 1 };
  var SITE = "www.vishaljohn.com";
  var PROXY = SITE.replace(/-/g, "--").replace(/\./g, "-") + ".translate.goog";

  function onProxy() { return /\.translate\.goog$/.test(location.hostname); }
  // the page's own query string, minus Google's _x_tr_* parameters
  function ownQuery() {
    return location.search.replace(/^\?/, "").split("&").filter(function (p) { return p && p.indexOf("_x_tr_") !== 0; }).join("&");
  }
  function translatedUrl(code) {
    var q = ownQuery();
    return "https://" + PROXY + location.pathname + "?" + (q ? q + "&" : "") +
      "_x_tr_sl=en&_x_tr_tl=" + code + "&_x_tr_hl=" + code + "&_x_tr_pto=wapp" + location.hash;
  }
  function originalUrl() {
    var q = ownQuery();
    return "https://" + SITE + location.pathname + (q ? "?" + q : "") + location.hash;
  }
  // the page's own path/query/hash go into the menu's HTML, so escape them
  function attr(s) { return String(s).replace(/[&"<>]/g, function (c) { return { "&": "&amp;", '"': "&quot;", "<": "&lt;", ">": "&gt;" }[c]; }); }
  function currentLang() {
    var m = /[?&]_x_tr_tl=([^&]+)/.exec(location.search);
    return m ? decodeURIComponent(m[1]) : "";
  }

  var CSS =
    ".vj-lang{position:fixed;left:20px;bottom:76px;z-index:2147483000;font-family:inherit}" +
    ".vj-lang.solo{bottom:20px}" +
    ".vj-lang-toggle{width:46px;height:46px;border-radius:50%;border:none;cursor:pointer;background:#fff;color:#333;box-shadow:0 6px 18px rgba(0,0,0,.28);display:flex;align-items:center;justify-content:center;font-size:18px;line-height:1;transition:transform .15s}" +
    ".vj-lang-toggle small{font-size:12px;margin-left:1px;vertical-align:-3px;font-weight:700}" +
    ".vj-lang-toggle:hover{transform:scale(1.08)}" +
    ".vj-lang-toggle:focus-visible,.vj-lang-menu a:focus-visible{outline:3px solid #2b6cb0;outline-offset:2px}" +
    ".vj-lang-menu{position:absolute;left:0;bottom:56px;width:220px;max-height:min(70vh,460px);overflow-y:auto;background:#fff;color:#222;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,.3);padding:8px 0;text-align:left}" +
    ".vj-lang-menu[hidden]{display:none}" +
    ".vj-lang-head{margin:4px 16px 6px;font-size:13px;font-weight:700;color:#555}" +
    ".vj-lang-menu ul{list-style:none;margin:0;padding:0}" +
    ".vj-lang-menu a{display:block;padding:10px 16px;min-height:24px;font-size:16px;color:#1a1a1a;text-decoration:none}" +
    ".vj-lang-menu a[dir=rtl]{text-align:left}" +
    ".vj-lang-menu a:hover{background:#eef3fa}" +
    ".vj-lang-note{margin:6px 16px 4px;font-size:12px;line-height:1.35;color:#595959}" +
    "html.dark .vj-lang-toggle{background:#161a20;color:#e8ecf1;border:1px solid #3a4352}" +
    "html.dark .vj-lang-menu{background:#161a20;color:#e8ecf1;border:1px solid #3a4352}" +
    "html.dark .vj-lang-head,html.dark .vj-lang-note{color:#b5bfcc}" +
    "html.dark .vj-lang-menu a{color:#e8ecf1}" +
    "html.dark .vj-lang-menu a:hover{background:#232a35}" +
    "html.dark .vj-lang-toggle:focus-visible,html.dark .vj-lang-menu a:focus-visible{outline-color:#9cc9ff}" +
    "@media (max-width:480px),(max-height:500px){.vj-lang{left:56px;bottom:8px}.vj-lang.solo{left:8px;bottom:8px}.vj-lang-toggle{width:40px;height:40px;font-size:16px}.vj-lang-menu{bottom:48px;width:min(220px,calc(100vw - 64px))}}" +
    // video-call homepage: sits in the top bar beside the options button, menu drops down
    ".vj-lang.inbar{position:relative;left:auto;bottom:auto;z-index:30;margin-left:auto;margin-right:10px}" +
    ".vj-lang.inbar .vj-lang-toggle.topbtn{width:40px;height:40px;box-shadow:none;background:var(--panel);color:#fff;font-size:16px}" +
    ".vj-lang-open{z-index:21 !important}" +
    ".vj-lang.inbar .vj-lang-menu{top:50px;bottom:auto;left:auto;right:0}" +
    ".vj-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}" +
    // On a translated copy Google pins its own bar to the top (--vj-gt is its height, set below): keep
    // full-screen layers and the chat window out from under it
    "html.vj-gt .vjw-panel{max-height:calc(100vh - 120px - var(--vj-gt,0px))}" +
    // long translated words and project names must wrap instead of pushing the page sideways
    "html.vj-gt body{overflow-wrap:break-word}html.vj-gt .project-nav a{white-space:normal}" +
    "html.vj-gt .lightbox,html.vj-gt #lightbox,html.vj-gt .spin-lightbox,html.vj-gt .vj-code,html.vj-gt .germ-game.playing{top:var(--vj-gt,0px)!important;bottom:0!important;height:auto!important}" +
    "@media print{.vj-lang{display:none}}";

  function build() {
    if (document.querySelector(".vj-lang-toggle")) return;
    var st = document.createElement("style");
    st.textContent = CSS;
    document.head.appendChild(st);
    var wrap = document.createElement("div");
    wrap.className = "vj-lang";
    // translate="no": Google must not translate the button or the language names
    wrap.setAttribute("translate", "no");
    wrap.classList.add("notranslate");
    var optBtn = document.getElementById("optBtn");   // only on the video-call homepage
    if (optBtn) wrap.classList.add("inbar");
    else if (!window.VJ_THEME_TOGGLE) wrap.classList.add("solo");

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "vj-lang-toggle";
    btn.title = "Translate / Traducir";
    btn.setAttribute("aria-haspopup", "true");
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "vjLangMenu");
    btn.innerHTML = '<span aria-hidden="true">文<small>A</small></span><span class="vj-sr">Translate this page / Traducir esta página</span>';

    var menu = document.createElement("div");
    menu.className = "vj-lang-menu";
    menu.id = "vjLangMenu";
    menu.hidden = true;
    var cur = onProxy() ? currentLang() : "";
    var html = '<p class="vj-lang-head">Translate this page</p><ul>';
    if (onProxy()) html += '<li><a href="' + attr(originalUrl()) + '" lang="en">English (original)</a></li>';
    LANGS.forEach(function (l) {
      if (l[0] === cur) return;
      html += '<li><a href="' + attr(translatedUrl(l[0])) + '" lang="' + l[0] + '"' + (RTL[l[0]] ? ' dir="rtl"' : "") + ">" + l[1] + "</a></li>";
    });
    html += '</ul><p class="vj-lang-note">Automatic translation by Google. Some words may be off.</p>';
    menu.innerHTML = html;

    function setOpen(open) {
      menu.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      // homepage: lift the top bar above the camera tile and chat while the menu is open
      if (optBtn) wrap.parentNode.classList.toggle("vj-lang-open", open);
      if (open) { var first = menu.querySelector("a"); if (first) first.focus(); }
    }
    btn.addEventListener("click", function (e) { e.stopPropagation(); setOpen(menu.hidden); });
    document.addEventListener("click", function (e) { if (!menu.hidden && !wrap.contains(e.target)) setOpen(false); });
    // Tabbing out of the menu closes it, so it never sits open over the page with focus elsewhere
    wrap.addEventListener("focusout", function (e) { if (!menu.hidden && e.relatedTarget && !wrap.contains(e.relatedTarget)) setOpen(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !menu.hidden) { setOpen(false); btn.focus(); }
    });

    wrap.appendChild(menu);
    wrap.appendChild(btn);
    if (optBtn) {
      btn.classList.add("topbtn");
      optBtn.parentNode.insertBefore(wrap, optBtn);
    } else {
      document.body.appendChild(wrap);
    }
  }

  // Google's translated copy adds a fixed bar at the top and pushes <body> down with an inline margin
  // the same height. Mirror that height in --vj-gt (0 when the bar is collapsed) and the vj-gt class.
  function watchBar() {
    if (!onProxy() || !document.body) return;
    var root = document.documentElement, last = -1;
    function sync() {
      var f = document.getElementById("gt-nvframe");
      var h = f ? Math.max(0, Math.round(parseFloat(document.body.style.marginTop) || f.getBoundingClientRect().height || 0)) : 0;
      if (f && getComputedStyle(f).display === "none") h = 0;
      if (h === last) return;
      last = h;
      root.style.setProperty("--vj-gt", h + "px");
      root.classList.toggle("vj-gt", h > 0);
    }
    sync();
    if (window.MutationObserver) {
      new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["style"], childList: true });
    }
    window.addEventListener("resize", sync);
  }

  // "open the original page" links (contact/guestbook notes): Google rewrites links to stay on its copy
  function fixOriginalLinks() {
    if (!onProxy()) return;
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a.gt-orig");
      if (a) { e.preventDefault(); location.href = originalUrl().split("#")[0]; }
    });
  }

  function start() { build(); watchBar(); fixOriginalLinks(); }
  if (document.readyState !== "loading") start();
  else document.addEventListener("DOMContentLoaded", start);
})();
