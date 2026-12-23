/* Vishal John — shared site behavior: tasteful scroll reveal */
(function () {
  "use strict";

  // Mobile menu button + footer year (shared by every classic page)
  function shell() {
    var btn = document.getElementById("hamburger"), list = document.querySelector("nav ul");
    function setMenu(open) {
      list.classList.toggle("open", open);
      btn.classList.toggle("open", open);
      document.documentElement.classList.toggle("menu-open", open);   // site.css hides the floating buttons meanwhile
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      if (open) { var first = list.querySelector("a"); if (first) first.focus(); }
    }
    if (btn && list) {
      btn.addEventListener("click", function (e) { e.stopPropagation(); setMenu(!list.classList.contains("open")); });
      document.addEventListener("click", function (e) { if (list.classList.contains("open") && (!list.contains(e.target) || e.target.tagName === "A")) setMenu(false); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && list.classList.contains("open")) { setMenu(false); btn.focus(); } });
    }
    // "Skip to content" link (first Tab stop) + a main landmark for screen readers
    var header = document.querySelector("body > header"), main = document.querySelector("main") || (header && header.nextElementSibling);
    if (main && !document.querySelector(".skip-link")) {
      if (main.tagName !== "MAIN") main.setAttribute("role", "main");
      if (!main.id) main.id = "main";
      main.setAttribute("tabindex", "-1");
      var skip = document.createElement("a");
      skip.className = "skip-link"; skip.href = "#" + main.id; skip.textContent = "Skip to content";
      document.body.insertBefore(skip, document.body.firstChild);
    }
    Array.prototype.forEach.call(document.querySelectorAll(".cur-year"), function (e) { e.textContent = new Date().getFullYear(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", shell); else shell();

  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) return; // leave content fully visible

  // Elements worth revealing on scroll
  var selectors = [
    ".main-content > h2",
    ".main-content > h3",
    ".main-content > p",
    ".project-item",
    ".publication-item",
    ".pub-section-label",
    "figure",
    ".character-card",
    ".flipbook",
    ".book-hero",
    ".spotify-section",
    ".contact-form",
    ".vibe-card",
    ".image-section",
    ".cv-actions"
  ];

  function init() {
    var nodes = [];
    selectors.forEach(function (sel) {
      Array.prototype.forEach.call(document.querySelectorAll(sel), function (el) {
        if (nodes.indexOf(el) === -1) nodes.push(el);
      });
    });
    if (!nodes.length) return;

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in-view");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -8% 0px" });

    nodes.forEach(function (el, i) {
      el.classList.add("reveal");
      // small stagger for grouped items
      el.style.transitionDelay = (Math.min(i % 6, 5) * 50) + "ms";
      io.observe(el);
    });

    // A fast flick (or jumping to an #anchor) can skip past an element
    // without it ever intersecting, which would leave it invisible.
    var pending = false;
    function catchUp() {
      pending = false;
      var vh = window.innerHeight;
      nodes.forEach(function (el) {
        if (!el.classList.contains("in-view") && el.getBoundingClientRect().top < vh) {
          el.classList.add("in-view");
          io.unobserve(el);
        }
      });
    }
    window.addEventListener("scroll", function () {
      if (!pending) { pending = true; requestAnimationFrame(catchUp); }
    }, { passive: true });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
