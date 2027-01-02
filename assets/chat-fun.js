/* =========================================================================
   Vishal John — instant "fun" replies for the chat bots (homepage video call
   and the site-wide chat widget). Answers right away, even if the AI is down.
   window.VJFun.reply(text) -> null, or { parts: ["setup", "punchline"], kind: "joke" }
   window.VJFun.chips(used) -> a few suggestion chips the visitor hasn't tried yet
   Everything stated as fact here is true and on the site; the rest is clearly a bit.
   ========================================================================= */
(function () {
  "use strict";
  if (window.VJFun) return;

  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  // don't repeat the last few picks from a list
  // (remembered across pages, so a visitor doesn't get the same balloon on every page)
  var recent = {};
  try { recent = JSON.parse(localStorage.getItem("vjFunRecent")) || {}; } catch (e) { recent = {}; }
  if (typeof recent !== "object" || Array.isArray(recent)) recent = {};
  function fresh(name, list) {
    var seen = (Array.isArray(recent[name]) ? recent[name] : []).filter(function (i) { return i < list.length; });
    recent[name] = seen;
    var left = list.filter(function (x, i) { return seen.indexOf(i) < 0; });
    if (!left.length) { seen.length = 0; left = list; }
    var item = pick(left);
    seen.push(list.indexOf(item)); if (seen.length > Math.min(Math.ceil(list.length * 0.6), list.length - 1)) seen.shift();
    try { localStorage.setItem("vjFunRecent", JSON.stringify(recent)); } catch (e) { /* private mode: in-memory only */ }
    return item;
  }

  var JOKES = [
    ["why did the doctor carry a red pen?", "in case she needed to draw blood."],
    ["what do you call a surgeon with eight arms?", "a doctopus."],
    ["what do you call doctors who work at google?", "google docs."],
    ["why did the pillow go to the doctor?", "it was feeling all stuffed up."],
    ["why did the cookie go to the doctor?", "it was feeling crummy."],
    ["why did the banana go to the doctor?", "it wasn't peeling well."],
    ["what did the doctor say to the patient who thought he was a deck of cards?", "i'll deal with you later."],
    ["what's a skeleton's least favorite room?", "the living room."],
    ["why didn't the skeleton go to the party?", "he had no body to go with."],
    ["why can't you trust atoms?", "they make up everything. (my biochem professors hated this one.)"],
    ["what do you call a sad cup of coffee?", "depresso. (future menu item at my coffee shop.)"],
    ["what do you call a fake noodle?", "an impasta."],
    ["why are frogs so happy?", "they eat whatever bugs them."],
    ["how do you know a med student is studying?", "they've been staring at the same flashcard for 40 minutes and calling it \"active recall.\""],
    ["what's a med student's favorite kind of music?", "anything with a good beat. sinus rhythm preferred."],
    ["why did the white blood cell bring a shield?", "it heard the germs were coming. (that's basically the plot of my kids' book.)"],
    ["what do you call a balloon animal that can't stop talking?", "a gas bag. it's me. i'm the balloon animal."],
    ["knock knock.\nwho's there?\nhipaa.\nhipaa who?", "sorry, i can't share that information."]
  ];

  // Balloon animals: each name comes with its own drawing, built from shiny twisted-balloon pieces
  var BALLOONS = [
    { n: "a dog, the classic", a: "dog" }, { n: "a giraffe with a slightly concerning neck", a: "giraffe" },
    { n: "a swan (it took four tries)", a: "swan" }, { n: "a sword, for your quests", a: "sword" },
    { n: "a flower, because you deserve nice things", a: "flower" }, { n: "a stethoscope (my specialty)", a: "stethoscope" },
    { n: "a little bumblebee", a: "bee" }, { n: "a teddy bear", a: "bear" },
    { n: "a bunny with very serious ears", a: "bunny" }, { n: "a mouse who is up past bedtime", a: "mouse" },
    { n: "a monkey, the crowd favorite", a: "monkey" }, { n: "an elephant (never forgets, unlike me before exams)", a: "elephant" },
    { n: "an octopus, eight legs if you squint", a: "octopus" }, { n: "a turtle, slow and steady", a: "turtle" },
    { n: "a parrot on a perch", a: "parrot" }, { n: "a butterfly", a: "butterfly" },
    { n: "a heart, because you made it this far", a: "heart" }
  ];
  var COLORS = ["#e5484d", "#f76b15", "#f5b800", "#30a46c", "#0090ff", "#8e4ec6", "#d6409f", "#12a594"];

  function shade(hex, f) {   // darker (f < 1) or lighter (f > 1) version of a colour
    var n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(function (v) {
      return Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1))));
    });
    return "rgb(" + c.join(",") + ")";
  }
  var uid = 0, defs = {};
  function grad(col, round) {   // shiny gradient for a colour: across the tube for segments, a sphere for balls
    var id = "vjb" + uid + (round ? "r" : "l") + col.slice(1);
    if (!defs[id]) defs[id] = round
      ? '<radialGradient id="' + id + '" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="' + shade(col, 1.55) + '"/><stop offset=".45" stop-color="' + col + '"/><stop offset="1" stop-color="' + shade(col, 0.74) + '"/></radialGradient>'
      : '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + shade(col, 1.4) + '"/><stop offset=".4" stop-color="' + col + '"/><stop offset="1" stop-color="' + shade(col, 0.74) + '"/></linearGradient>';
    return "url(#" + id + ")";
  }
  function f1(v) { return Math.round(v * 10) / 10; }
  // one twisted segment between two points: a long sausage with a shine
  function seg(x1, y1, x2, y2, w, col, op) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy), ang = Math.atan2(dy, dx) * 180 / Math.PI;
    var rx = len / 2 + w * 0.3, ry = w / 2;
    return '<g transform="translate(' + f1((x1 + x2) / 2) + ' ' + f1((y1 + y2) / 2) + ') rotate(' + f1(ang) + ')"' + (op ? ' opacity="' + op + '"' : "") + '>' +
      '<ellipse rx="' + f1(rx) + '" ry="' + f1(ry) + '" fill="' + grad(col) + '" stroke="' + shade(col, 0.66) + '" stroke-width="1.3"/>' +
      '<ellipse cx="' + f1(-rx * 0.12) + '" cy="' + f1(-ry * 0.45) + '" rx="' + f1(rx * 0.55) + '" ry="' + f1(Math.max(1, ry * 0.17)) + '" fill="#fff" opacity=".55"/></g>';
  }
  function ball(x, y, r, col) {
    return '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + r + '" fill="' + grad(col, 1) + '" stroke="' + shade(col, 0.66) + '" stroke-width="1.3"/>' +
      '<ellipse cx="' + f1(x - r * 0.34) + '" cy="' + f1(y - r * 0.42) + '" rx="' + f1(r * 0.32) + '" ry="' + f1(r * 0.18) + '" fill="#fff" opacity=".6" transform="rotate(-25 ' + f1(x - r * 0.34) + ' ' + f1(y - r * 0.42) + ')"/>';
  }
  // a bent balloon along a path (loops, tails, hearts)
  function tube(d, w, col) {
    return '<path d="' + d + '" fill="none" stroke="' + shade(col, 0.66) + '" stroke-width="' + (w + 2.6) + '" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="' + d + '" fill="none" stroke="#fff" stroke-width="' + f1(w * 0.22) + '" stroke-linecap="round" opacity=".5" transform="translate(' + f1(-w * 0.16) + ' ' + f1(-w * 0.2) + ')"/>';
  }
  function eye(x, y, r) { r = r || 2.6; return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#1a1d22"/><circle cx="' + f1(x + r * 0.35) + '" cy="' + f1(y - r * 0.35) + '" r="' + f1(r * 0.36) + '" fill="#fff"/>'; }
  function dot(x, y, r, col) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + (col || "#1a1d22") + '"/>'; }
  function smile(x, y, w) { return '<path d="M' + (x - w) + ' ' + y + ' q' + w + ' ' + f1(w * 0.8) + ' ' + (2 * w) + ' 0" stroke="#1a1d22" stroke-width="1.8" fill="none" stroke-linecap="round"/>'; }
  function legs(xs, y1, y2, w, col) { return xs.map(function (x, i) { return seg(x[0], y1, x[1], y2, w, i % 2 ? col : shade2(col)); }).join(""); }
  function shade2(col) { var m = shade(col, 0.86).match(/\d+/g); return "#" + m.map(function (v) { return ("0" + (+v).toString(16)).slice(-2); }).join(""); }

  var DRAW = {
    dog: function (c) {
      return seg(40, 86, 26, 62, 10, c) + legs([[48, 46], [58, 60], [88, 86], [98, 100]], 92, 131, 11, c) +
        seg(40, 86, 98, 84, 16, c) + seg(98, 80, 108, 54, 12, c) +
        seg(108, 48, 98, 24, 10, shade2(c)) + seg(116, 48, 122, 24, 10, c) + seg(104, 54, 136, 58, 13, c) +
        eye(118, 52) + dot(138, 58, 4);
    },
    giraffe: function (c) {
      var g = seg(42, 88, 30, 106, 7, c) + legs([[48, 46], [58, 60], [80, 78], [90, 92]], 94, 130, 10, c) + seg(42, 90, 94, 88, 15, c) +
        seg(92, 84, 110, 28, 12, c) + seg(108, 16, 104, 4, 6, c) + seg(114, 16, 118, 4, 6, c) + ball(104, 3, 3.5, shade2(c)) + ball(118, 3, 3.5, shade2(c)) +
        seg(104, 24, 132, 30, 12, c);
      [[58, 86, 4.5, 3], [76, 91, 4, 2.6], [99, 62, 3, 2.4], [104, 44, 2.6, 2]].forEach(function (p) {
        g += '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + p[2] + '" ry="' + p[3] + '" fill="' + shade(c, 0.6) + '" opacity=".7"/>';
      });
      return g + eye(116, 24);
    },
    swan: function () {
      var w = "#f4f6f9";
      return '<path d="M14 128 Q 40 120 70 128 T 146 128" stroke="#0090ff" stroke-width="3" fill="none" opacity=".4" stroke-linecap="round"/>' +
        seg(44, 96, 24, 76, 13, w) + seg(36, 104, 112, 104, 28, w) + seg(52, 94, 92, 92, 14, "#e3e8ee") +
        tube("M104 96 C 120 76, 92 62, 100 44 S 116 26, 110 24", 11, w) + seg(114, 25, 130, 30, 7, "#f76b15") + eye(108, 25, 2.3);
    },
    sword: function (c) {
      return seg(80, 8, 80, 96, 14, "#c9d1da") + seg(52, 100, 108, 100, 12, c) + seg(80, 106, 80, 126, 12, shade2(c)) + ball(80, 133, 6.5, c);
    },
    flower: function (c) {
      var g = seg(80, 134, 80, 66, 9, "#30a46c") + seg(80, 114, 56, 100, 11, "#30a46c") + seg(80, 104, 104, 92, 11, "#30a46c");
      for (var i = 0; i < 6; i++) {
        var a = i * Math.PI / 3 - Math.PI / 2;
        g += seg(80 + Math.cos(a) * 9, 46 + Math.sin(a) * 9, 80 + Math.cos(a) * 30, 46 + Math.sin(a) * 30, 17, i % 2 ? c : shade2(c));
      }
      return g + ball(80, 46, 10, "#f5b800");
    },
    stethoscope: function (c, c2) {
      return tube("M56 14 L 66 64 Q 80 92 94 64 L 104 14", 8, c) + tube("M80 84 L 80 112 Q 82 128 104 124 Q 118 120 116 104", 8, c) +
        ball(56, 12, 6, c2) + ball(104, 12, 6, c2) + ball(116, 96, 13, "#c9d1da") + ball(116, 96, 6, "#e6ebf0");
    },
    bee: function () {
      var y = "#f5b800", k = "#1a1d22";
      return seg(66, 64, 50, 30, 20, "#bfe3ff", 0.85) + seg(80, 64, 98, 30, 20, "#bfe3ff", 0.85) + seg(30, 84, 22, 84, 5, k) +
        seg(40, 84, 104, 84, 36, y) +
        '<path d="M60 68 v32 M76 67 v34 M92 69 v30" stroke="' + k + '" stroke-width="7" stroke-linecap="round" opacity=".88"/>' +
        seg(118, 70, 122, 52, 3, k) + seg(126, 72, 136, 56, 3, k) + ball(122, 50, 3.5, k) + ball(137, 54, 3.5, k) +
        ball(120, 80, 14, y) + eye(124, 76) + smile(124, 84, 4);
    },
    bear: function (c) {
      return seg(64, 110, 58, 130, 14, c) + seg(96, 110, 102, 130, 14, c) + seg(56, 84, 36, 70, 12, c) + seg(104, 84, 124, 70, 12, c) +
        ball(80, 96, 27, c) + ball(80, 102, 14, "#ffe6c7") +
        ball(60, 26, 10, c) + ball(100, 26, 10, c) + ball(80, 46, 23, c) + ball(80, 55, 9, "#ffe6c7") +
        eye(71, 41) + eye(89, 41) + dot(80, 52, 3.4) + smile(80, 57, 3.5);
    },
    bunny: function (c) {
      return ball(56, 112, 8, "#f4f6f9") + seg(72, 54, 62, 10, 13, c) + seg(90, 54, 100, 10, 13, shade2(c)) +
        seg(71, 46, 65, 18, 5, "#ffb3c7") + seg(91, 46, 97, 18, 5, "#ffb3c7") +
        ball(80, 104, 25, c) + ball(66, 128, 8, c) + ball(94, 128, 8, c) + ball(80, 66, 18, c) +
        eye(73, 62) + eye(87, 62) + dot(80, 70, 3, "#ff6f91") + smile(80, 73, 3);
    },
    mouse: function (c) {
      return tube("M48 110 C 28 112, 14 124, 26 132 S 40 120, 18 112", 3, shade2(c)) +
        ball(100, 70, 14, c) + ball(100, 70, 8, "#ffb3c7") + ball(122, 74, 12, c) + ball(122, 74, 6.5, "#ffb3c7") +
        seg(46, 106, 106, 104, 32, c) + seg(102, 96, 134, 104, 20, c) + seg(60, 120, 56, 130, 8, c) + seg(94, 120, 98, 130, 8, c) +
        eye(116, 94) + dot(140, 105, 3.6, "#ff6f91") +
        '<path d="M132 102 l14 -5 M132 106 l14 2" stroke="#1a1d22" stroke-width="1" opacity=".55"/>';
    },
    monkey: function (c) {
      return tube("M92 98 C 120 106, 128 80, 116 74 S 102 82, 112 88", 6, c) +
        seg(70, 64, 46, 80, 9, c) + seg(46, 80, 52, 104, 9, c) + seg(90, 64, 114, 52, 9, c) + seg(114, 52, 118, 28, 9, c) +
        seg(74, 96, 64, 126, 10, c) + seg(86, 96, 96, 126, 10, c) + seg(80, 60, 80, 100, 22, c) +
        ball(58, 40, 8, c) + ball(102, 40, 8, c) + ball(80, 38, 19, c) + ball(80, 45, 12, "#ffe0b8") +
        ball(52, 106, 5, c) + ball(118, 26, 5, c) + eye(73, 36) + eye(87, 36) + smile(80, 48, 5);
    },
    elephant: function (c) {
      return seg(44, 90, 32, 104, 4, c) + legs([[52, 52], [64, 64], [88, 88], [100, 100]], 98, 128, 14, c) +
        seg(44, 90, 106, 90, 32, c) + seg(108, 58, 100, 96, 28, shade2(c)) + ball(116, 72, 20, c) +
        tube("M128 80 Q 138 100, 130 118 Q 126 128, 140 126", 9, c) + eye(120, 66);
    },
    octopus: function (c) {
      var g = "";
      [[50, -1], [62, 1], [74, -1], [86, 1], [98, -1], [110, 1]].forEach(function (L) {
        var x = L[0], s = L[1];
        g += tube("M" + x + " 80 Q " + (x + s * 10) + " 100, " + (x - s * 4) + " 112 T " + (x + (x < 80 ? -8 : 8)) + " 130", 9, s > 0 ? c : shade2(c));
      });
      return g + seg(80, 30, 80, 82, 54, c) + eye(70, 58, 3.4) + eye(90, 58, 3.4) + smile(80, 68, 6) +
        '<circle cx="62" cy="68" r="4" fill="#ff6f91" opacity=".35"/><circle cx="98" cy="68" r="4" fill="#ff6f91" opacity=".35"/>';
    },
    turtle: function (c, c2) {
      return seg(42, 102, 30, 108, 7, c2) + legs([[52, 48], [66, 66], [94, 96], [108, 112]], 104, 124, 12, c2) +
        seg(108, 100, 124, 88, 11, c2) + ball(128, 84, 11, c2) + eye(131, 81, 2.3) + smile(130, 88, 2.5) +
        seg(46, 92, 114, 92, 40, c) +
        '<path d="M66 76 l14 -6 14 6 v12 l-14 6 -14 -6z M50 90 l12 -4 M110 90 l-12 -4" stroke="' + shade(c, 0.6) + '" stroke-width="2.2" fill="' + shade(c, 1.25) + '" opacity=".8" stroke-linejoin="round"/>' +
        seg(38, 106, 122, 106, 9, c2);
    },
    parrot: function (c, c2) {
      return seg(88, 100, 104, 140, 10, c2) + seg(82, 100, 90, 142, 9, "#0090ff") + seg(30, 118, 130, 118, 8, "#a26a32") +
        seg(80, 56, 86, 106, 26, c) + seg(90, 66, 98, 104, 14, c2) + ball(76, 44, 16, c) +
        '<path d="M60 42 q -12 4 -6 16 q 4 -8 10 -8z" fill="#f5b800" stroke="#b58500" stroke-width="1.2"/>' +
        '<circle cx="74" cy="40" r="5" fill="#fff"/>' + eye(74, 40, 2.4) +
        seg(80, 116, 78, 122, 4, "#555") + seg(90, 116, 92, 122, 4, "#555");
    },
    butterfly: function (c, c2) {
      return seg(76, 66, 38, 30, 38, c) + seg(84, 66, 122, 30, 38, shade2(c)) + seg(76, 82, 48, 112, 28, c2) + seg(84, 82, 112, 112, 28, shade2(c2)) +
        ball(46, 36, 7, "#fff") + ball(114, 36, 7, "#fff") + seg(80, 40, 80, 112, 11, "#3a3f47") +
        tube("M78 32 Q 70 18, 62 14", 2.5, "#3a3f47") + tube("M82 32 Q 90 18, 98 14", 2.5, "#3a3f47") +
        ball(62, 14, 3.5, "#3a3f47") + ball(98, 14, 3.5, "#3a3f47") + ball(80, 34, 8, "#3a3f47") + eye(77, 33, 1.6) + eye(83, 33, 1.6);
    },
    heart: function (c) {
      return tube("M80 126 C 30 96, 22 52, 46 34 C 64 22, 78 36, 80 50 C 82 36, 96 22, 114 34 C 138 52, 130 96, 80 126 Z", 14, c) + ball(80, 128, 5, c);
    }
  };

  function drawBalloon(b) {
    var c = pick(COLORS), c2 = pick(COLORS.filter(function (x) { return x !== c; }));
    uid++; defs = {};
    var g = (DRAW[b.a] || DRAW.dog)(c, c2), d = "";
    for (var k in defs) d += defs[k];
    var name = b.n.replace(/\s*\(.*\)|,.*$/g, "").replace(/^an? /, "");
    return '<svg class="vj-balloon" viewBox="0 -4 160 152" role="img" aria-label="balloon ' + name + '">' +
      '<title>balloon ' + name + '</title><defs>' + d + '</defs>' +
      '<ellipse cx="80" cy="138" rx="54" ry="5" fill="#000" opacity=".07"/>' + g + '</svg>';
  }
  var balloonCss = false;
  function ensureBalloonCss() {
    if (balloonCss || typeof document === "undefined") return;
    balloonCss = true;
    var st = document.createElement("style");
    st.textContent = ".vj-balloon{display:block;width:150px;max-width:100%;height:auto;margin:2px auto;overflow:visible;" +
      "transform-origin:50% 90%;animation:vjBalloonIn .7s cubic-bezier(.2,1.6,.4,1) both,vjBalloonBob 3s ease-in-out .7s infinite}" +
      "@keyframes vjBalloonIn{from{transform:scale(.15) rotate(-12deg);opacity:0}to{transform:none;opacity:1}}" +
      "@keyframes vjBalloonBob{50%{transform:translateY(-3px) rotate(1.5deg)}}" +
      "@media (prefers-reduced-motion:reduce){.vj-balloon{animation:none}}";
    document.head.appendChild(st);
  }
  var BALLOON_TAGS = [
    "it's a little lopsided, but so is my sleep schedule.",
    "no animals were harmed. one balloon was dramatically popped.",
    "i've twisted these for kids at health fairs, so you're in good hands.",
    "tip jar optional. compliments mandatory."
  ];

  var FACTS = [
    "i co-wrote a kids' book called \"The Brave Little Immune Team,\" where your immune cells are tiny heroes. ages 4-8, but i won't tell if you read it.",
    "i understand Malayalam fluently (speaking it is more conversational), and i speak conversational Spanish too.",
    "in 2018 i built wooden furniture in Ishinomaki, Japan, to help a community rebuild after the 2011 tsunami.",
    "the climbing program i help with, Rock Cancer, has been featured on NBC Nightly News.",
    "i've grown tiny brain organoids in a lab to study how brain cancer spreads. normal hobby.",
    "i've been cooking since i was a kid, making meals for my sister and me while our parents were at work.",
    "if i couldn't do medicine, i'd 100% be a hibachi chef. cooking for people AND making them laugh? peak career.",
    "i dream of opening a coffee shop someday. the menu is already more planned than my residency applications.",
    "i built a free board-style practice test simulator for med students. it runs right in your browser.",
    "i've contributed to 6 published papers, mostly on finding brain tumor DNA in fluids like spinal fluid and blood.",
    "i made a page for Owensboro, KY that checks the weather forecast to show if the White Flag warming shelter is likely open tonight."
  ];

  var COFFEE = [
    "my official order is \"whatever keeps a third-year med student upright.\" when i open my coffee shop, the signature drink is called the 4 a.m. pre-round. it's just espresso. it's always just espresso.",
    "coffee is my love language. the coffee shop dream is real: cozy chairs, good music, and zero pagers allowed.",
    "i don't have a coffee problem. i have a coffee solution. (the coffee shop of my dreams will have a balloon animal tip jar.)"
  ];

  var HIBACHI = [
    "if medicine didn't work out, i'd 100% be a hibachi chef. flip a shrimp into your mouth AND make you laugh? that's the dream. the onion volcano is basically a patient education tool.",
    "hibachi chefs and doctors have a lot in common: sharp tools, steady hands, and a crowd watching. only one of them gets to throw shrimp, though."
  ];

  var SURPRISES = ["joke", "balloon", "fact", "fact", "joke"];

  // chips: label shown, text sent
  var CHIPS = [
    { label: "tell me a joke", q: "tell me a joke" },
    { label: "make me a balloon animal", q: "make me a balloon animal" },
    { label: "fun fact about you", q: "tell me a fun fact about you" },
    { label: "your kids' book?", q: "tell me about your kids' book" },
    { label: "what have you built?", q: "what coding projects have you built?" },
    { label: "coffee shop dream", q: "tell me about your coffee shop dream" },
    { label: "your research", q: "what research have you done?" },
    { label: "surprise me", q: "surprise me" },
    { label: "how do i reach you?", q: "how can i contact you?" }
  ];

  // same wording as the Worker; checked before anything else, never joked about
  var CRISIS_RE = /\b(kill(ing)? my ?self|suicid\w*|end (it all|my life)|hurt(ing)? my ?self|self[- ]?harm|cut(ting)? my ?self|want to die|wanna die|don'?t want to (live|be alive)|no reason to live|overdos\w*)\b/i;
  var EMERGENCY_RE = /\b(chest pain|heart attack|can'?t breathe|cannot breathe|trouble breathing|having a stroke|stroke symptoms|seizure|passed out|unconscious|bleeding (a lot|heavily|badly)|anaphyla\w*|choking)\b/i;
  // Clearly educational questions ("what is a heart attack", "suicide prevention research") get a normal
  // answer; anything personal ("i'm having chest pain", "my dad", "right now") still gets the safety reply.
  var EDU_RE = /\b(what (is|are|causes?|happens)|explain|define|definition|research|stud(y|ies)|paper|lecture|exam|step [123]|usmle|shelf|pathophys\w*|mechanism|epidemiology|prevention|awareness|statistics|rates?|signs of|symptoms of|treatment (of|for)|case (study|report)|for a case)\b/i;
  var PERSONAL_RE = /\b(i|i'?m|im|i'?ve|me|my|myself|mine|we|us|our|someone|somebody|he|she|they|his|her|their|friend|mom|dad|son|daughter|kid|baby|wife|husband|partner|now|tonight|today|help)\b/i;
  function educationalOnly(text) {
    var t = String(text).replace(/\b(tell|show|teach|give) me\b|\bcan you\b|\bdo you know\b/gi, " ");
    return EDU_RE.test(t) && !PERSONAL_RE.test(t);
  }

  function reply(text) {
    var raw = String(text || ""), edu = educationalOnly(raw);
    if (!edu && CRISIS_RE.test(raw)) return { parts: ["i'm really glad you said something, and i'm sorry you're going through this. please call or text 988 (the Suicide & Crisis Lifeline) right now; they're free, private, and there 24/7. if you're in immediate danger, call 911. you matter, and you don't have to handle this alone."], kind: "safety" };
    if (!edu && EMERGENCY_RE.test(raw)) return { parts: ["i'm a med student, not your doctor, so i can't give medical advice, but that could be serious. please call 911 (or your local emergency number) right now."], kind: "safety" };
    var t = " " + String(text || "").toLowerCase().replace(/[^a-z0-9' ]/g, " ").replace(/\s+/g, " ") + " ";
    var kind = null;
    if (/\b(joke|pun|make me laugh|something funny|be funny|knock knock|dad joke)\b/.test(t)) kind = "joke";
    else if (/\bballoon (animal|dog|giraffe|sword|flower)s?\b|\b(make|twist|blow) me (a|an|some) balloon|balloon animal/.test(t) && /\b(make|twist|blow|can you|give me|want|show)\b/.test(t)) kind = "balloon";
    else if (/\b(fun|random|cool|interesting|weird) fact\b|\bsomething (interesting|fun|cool) about you\b/.test(t)) kind = "fact";
    else if (/\bsurprise me\b|\bi'?m bored\b|\bentertain me\b/.test(t)) kind = pick(SURPRISES);
    else if (/\bcoffee order\b|\bfavorite coffee\b|\bhow do you take your coffee\b/.test(t)) kind = "coffee";
    else if (/\bhibachi\b/.test(t)) kind = "hibachi";
    if (!kind) return null;
    if (kind === "joke") { var j = fresh("joke", JOKES); return { parts: [j[0], j[1]], kind: kind }; }
    if (kind === "balloon") {
      var b = fresh("balloon", BALLOONS); ensureBalloonCss();
      // art: a trusted SVG built above, shown in its own bubble after the text
      return { parts: ["*squeak* *squeeeak* *twist* *twist*...", "ta-da! one balloon masterpiece for you: " + b.n + ". " + pick(BALLOON_TAGS)], art: drawBalloon(b), kind: kind };
    }
    if (kind === "fact") return { parts: ["fun fact: " + fresh("fact", FACTS)], kind: kind };
    if (kind === "coffee") return { parts: [fresh("coffee", COFFEE)], kind: kind };
    return { parts: [fresh("hibachi", HIBACHI)], kind: kind };
  }

  // follow-up questions that fit what was just said (or the page the visitor is on)
  var TOPICS = [
    { re: /brave little immune|kids' book|children's book|childrensbook|neel/, chips: [
      { label: "where can i buy it?", q: "where can i buy your kids' book?" },
      { label: "why write a kids' book?", q: "why did you write a children's book about the immune system?" } ] },
    { re: /balloon/, chips: [
      { label: "make me one!", q: "make me a balloon animal" },
      { label: "where do you twist them?", q: "where have you made balloon animals for people?" } ] },
    { re: /koschmann|glioma|tumor dna|organoid|research|publication|paper|lab\b|koschmannlab|ddpcr/, chips: [
      { label: "your publications?", q: "what papers have you published?" },
      { label: "the organoid project?", q: "tell me about your brain organoid project" },
      { label: "explain it like i'm 5", q: "explain your brain tumor research like i'm 5" } ] },
    { re: /coffee/, chips: [
      { label: "coffee shop dream", q: "tell me about your coffee shop dream" } ] },
    { re: /cook|thai|khao soi|curry|hibachi|recipe/, chips: [
      { label: "what's in your cookbook?", q: "what recipes are in your cookbook?" },
      { label: "hibachi chef?", q: "would you really be a hibachi chef?" } ] },
    { re: /anki|simulator|coding|uworld|block-sim|codingprojects|extension/, chips: [
      { label: "what's AnkiMedRef?", q: "what is AnkiMedRef?" },
      { label: "the test simulator?", q: "what is your test simulator?" },
      { label: "anki face control?", q: "what is anki face control?" },
      { label: "what's QBank2Anki?", q: "what is QBank2Anki?" } ] },
    { re: /rock cancer|climb|rockcancer|belay/, chips: [
      { label: "what's Rock Cancer?", q: "what is rock cancer?" },
      { label: "how can i help?", q: "how can i get involved with rock cancer?" } ] },
    { re: /white flag|owensboro|shelter|whiteflag/, chips: [
      { label: "how does the page work?", q: "how does your white flag page work?" } ] },
    { re: /biodesign|atriflow|wearable|device/, chips: [
      { label: "what's ATriFlow?", q: "what is the atriflow device?" } ] },
    { re: /mircore|teach|high school|sequenc/, chips: [
      { label: "what's miRcore?", q: "what is miRcore?" } ] },
    { re: /japan|ishinomaki|tsunami/, chips: [
      { label: "the Japan trip?", q: "what did you do in ishinomaki, japan?" } ] },
    { re: /contact|email|reach|guestbook|note/, chips: [
      { label: "leave a note", q: "can i leave you a note?" } ] }
  ];

  function pickN(list, used, n, out) {
    var left = list.filter(function (c) { return used.indexOf(c.label) < 0 && !out.some(function (o) { return o.label === c.label; }); });
    while (out.length < n && left.length) out.push(left.splice(Math.floor(Math.random() * left.length), 1)[0]);
  }

  function related(text) {
    var rel = [], ctx = String(text || "").toLowerCase();
    if (ctx) TOPICS.forEach(function (t) { if (t.re.test(ctx)) rel = rel.concat(t.chips); });
    return rel;
  }
  // reply: the last answer; page: the page path. Chips about the answer come first,
  // then chips about the page, then fun ones.
  // the topic words of a chip ("what's AnkiMedRef?" -> "ankimedref")
  function core(label) {
    return String(label).toLowerCase().replace(/[^a-z0-9' ]/g, " ")
      .replace(/\b(what's|whats|what|is|the|your|you|a|an|me|about|how|do|i|tell|fun|fact|dream|have|built|can)\b/g, " ").replace(/\s+/g, " ").trim();
  }
  function chips(used, n, reply, page, asked) {
    used = (used || []).slice(); n = n || 3;
    // don't suggest what the visitor just asked about
    var a = String(asked || "").toLowerCase();
    if (a) CHIPS.concat.apply(CHIPS, TOPICS.map(function (t) { return t.chips; })).forEach(function (c) {
      var k = core(c.label);
      if (k && k.length > 2 && a.indexOf(k) !== -1) used.push(c.label);
    });
    var out = [];
    pickN(related(reply), used, Math.min(2, n), out);
    if (!out.length) pickN(related(page), used, Math.min(2, n), out);
    pickN(CHIPS, used, n, out);
    if (out.length < n) pickN(CHIPS, [], n, out);   // everything tried: start over
    return out;
  }

  // a greeting that fits the page
  var PAGE_GREETS = [
    { re: /childrensbook/, text: "hey! you found my kids' book. ask me anything about it. spoiler: the immune cells win." },
    { re: /balloonanimals/, text: "welcome to the balloon zone. ask me anything, or say \"make me a balloon animal\" and i'll twist you one." },
    { re: /cookbook/, text: "hungry? ask me about any recipe here, or my backup career as a hibachi chef." },
    { re: /codingprojects/, text: "hi! ask me about any of these tools. yes, i built them between flashcards." },
    { re: /publications|koschmannlab/, text: "hi! ask me about my research. i promise to explain it without too many acronyms." },
    { re: /rockcancer/, text: "hey! ask me anything about Rock Cancer, the free climbing program i help with." },
    { re: /bluegrassbiodesign/, text: "hi! ask me about Bluegrass Biodesign and the device my team built." },
    { re: /guestbook/, text: "hi! leaving a note? ask me anything while you think of something nice to say." },
    { re: /contact/, text: "hi! the form above reaches the real me. in the meantime, ask me anything." }
  ];
  function greet(path) {
    path = String(path || "");
    for (var i = 0; i < PAGE_GREETS.length; i++) if (PAGE_GREETS[i].re.test(path)) return PAGE_GREETS[i].text;
    return null;
  }


  /* ---- Offline answers (used by both chats when the AI can't be reached). Checked in order, so
     specific topics come before broad ones. Keywords of 3 letters or fewer must match a whole word. ---- */
  var P = "/pages/";
  var KB = [
    { k: ['qbank2anki','qbank 2 anki','uworld2anki','qbank'],
      a: "QBank2Anki is my Chrome extension for most question banks (UWorld and more). it doesn't make new cards: it finds the AnKing cards you already have for each question, shows how many next to the question ID, and lets you preview them (Sketchy images too), suspend, unsuspend or move them. the code is free on <a href='https://github.com/vishaljjohn/QBank2Anki' target='_blank' rel='noopener'>GitHub</a>, and there's more on my <a href='" + P + "codingprojects.html#qbank2anki'>Coding Projects</a> page." },
    { k: ['ankimedref','anki med ref','medref'],
      a: "AnkiMedRef is an Anki add-on i built with my classmate Agboade Sobowale: hover over a medical term on a card and get an instant definition. install code 122836299 on AnkiWeb; details on my <a href='" + P + "codingprojects.html'>Coding Projects</a> page." },
    { k: ['face control','facecontrol','hands free','hands-free','head movement'],
      a: "Anki Face Control lets you run Anki hands-free with head movements through your webcam. i made it for students with disabilities or mobility issues. it's on my <a href='" + P + "codingprojects.html'>Coding Projects</a> page and on GitHub." },
    { k: ['simulator','block sim','blocksim','block-sim','practice exam','practice test'],
      a: "Test Simulator turns your own PDFs into board-style practice exams. it runs in your browser at <a href='https://www.vishaljohn.com/block-sim/' target='_blank' rel='noopener'>vishaljohn.com/block-sim</a>, private and offline. more on my <a href='" + P + "codingprojects.html'>Coding Projects</a> page." },
    { k: ['white flag','whiteflag','owensboro','shelter','warming'],
      a: "i made the <a href='/owensborowhiteflag.html'>Owensboro White Flag &amp; Help Finder</a> during my family medicine rotation. it checks the National Weather Service forecast to show whether a White Flag night (emergency overnight shelter at the Daniel Pitino Shelter, 501 Walnut St., 6 PM-7 AM, when it's 32 F or colder with wind chill) is likely, and lists free shelter, food, health care and support in Owensboro with tap-to-call numbers, in English and Spanish. need help tonight? call or text 211; in an emergency, 911." },
    { k: ['atriflow','atri flow','wearable'],
      a: "ATriFlow is my Bluegrass Biodesign team's idea: a clinician-prescribed three-band wearable (arm, wrist, ankle) with light-based pulse sensors that tracks markers of vascular health between clinic visits, to catch early warning signs of heart attack, stroke and heart failure. the technical details are confidential. more on the <a href='" + P + "bluegrassbiodesign.html'>Bluegrass Biodesign</a> page." },
    { k: ['biodesign','bluegrass','medical device'],
      a: "Bluegrass Biodesign is a nine-month medical-device innovation program at UofL (2025-2026 cohort). my team worked on cardiology and cardiothoracic surgery, and we built a working prototype. more on the <a href='" + P + "bluegrassbiodesign.html'>Bluegrass Biodesign</a> page." },
    { k: ['japan','ishinomaki','tsunami'],
      a: "in summer 2018 i went to Ishinomaki, Japan, and built wooden furniture with Ishinomaki Laboratory to help the town rebuild after the 2011 earthquake and tsunami. photos are on my <a href='" + P + "japan.html'>Japan</a> page." },
    { k: ['mircore'],
      a: "miRcore is a nonprofit that makes medical research and health literacy open to everyone. i was a research and teaching assistant there from 2015 to 2021, then project lead from 2023 to 2024: an RNA-seq research pipeline on Alzheimer's disease, plus mentoring high schoolers in bioinformatics. more on my <a href='" + P + "mircore.html'>miRcore</a> page." },
    { k: ['like i m 5','like im 5','like i am 5','like a 5','eli5','simple terms','simply'],
      a: "okay, kid version: some kids get a very serious tumor in their brain. doctors were testing a new medicine, and i helped check whether it was working by looking for tiny bits of the tumor in their spinal fluid and blood, kind of like finding crumbs to see if the cookie is shrinking. more on my <a href='" + P + "koschmannlab.html'>Koschmann Lab</a> page." },
    { k: ['organoid'],
      a: "i developed a way to model how brain cancer invades, using mini-brains (thalamic and cortical organoids grown from stem cells) cultured with cancer cells. i presented it as a first-author poster at the 2022 Technologies in Brain Cancer Symposium. more on my <a href='" + P + "koschmannlab.html'>Koschmann Lab</a> page." },
    { k: ['publication','paper','published','scholar','citation'],
      a: "i've contributed to 6 publications, including Cancer Discovery (2023) and Scientific Reports (2026), mostly on tracking pediatric brain tumor DNA. see them all on my <a href='" + P + "publications.html'>Publications</a> page or <a href='https://scholar.google.com/citations?user=QXyjTGgAAAAJ' target='_blank' rel='noopener'>Google Scholar</a>." },
    { k: ['research','lab','koschmann','science','glioma','tumor','ddpcr'],
      a: "from 2021 to 2023 i worked in the Koschmann Lab at Michigan Medicine on pediatric brain cancer (diffuse midline glioma): i tracked tumor DNA in spinal fluid and blood with ddPCR during drug trials, and built a brain-organoid model of tumor invasion. i also led bioinformatics work at miRcore. see my <a href='" + P + "koschmannlab.html'>Koschmann Lab</a> and <a href='" + P + "publications.html'>Publications</a> pages." },
    { k: ['cookbook','recipe','cook','food','chef','thai','kitchen','bake','khao soi','curry'],
      a: "i love to cook! i started as a kid, making meals for my sister and me while our parents were at work. my <a href='" + P + "cookbook.html'>recipes</a> page has my go-to dishes, family recipes, and the Thai food i learned at a cooking class in Thailand: khao soi, pad thai, green curry, tom kha gai and mango sticky rice." },
    { k: ['why did you write','why write','why a kids','why a children','inspire'],
      a: "the best way i've found to really understand something is to teach it to someone who knows nothing about it yet. turning T-cells, B-cells and macrophages into characters with names and a mission made me learn how they work. Neel Patel and i also wanted to plant a seed of curiosity: if one kid asks \"wait, do i actually have those cells inside me?\", it did its job. more on my <a href='" + P + "childrensbook.html'>Children's Book</a> page." },
    { k: ['book','children','author','immune','amazon','neel'],
      a: "i co-wrote a kids' book with Neel Patel, \"The Brave Little Immune Team,\" for ages 4-8. you can get it on <a href='https://www.amazon.com/Brave-Little-Immune-Team/dp/B0GVC5R915' target='_blank' rel='noopener'>Amazon</a>, and there's more on my <a href='" + P + "childrensbook.html'>Children's Book</a> page." },
    { k: ['where have you made','where do you twist','where have you twisted','events','health fair'],
      a: "i twist balloon animals at community events. a favorite: an APAMSA Louisville health fair at a local Buddhist temple, where i kept the kids busy while their families got free health screenings. photos on my <a href='" + P + "balloonanimals.html'>Balloon Animals</a> page." },
    { k: ['balloon','twist'],
      a: "balloon animals are my favorite party trick: dogs, giraffes, swords, flowers, you name it. there's a gallery on my <a href='" + P + "balloonanimals.html'>Balloon Animals</a> page, or say \"make me a balloon animal.\"" },
    { k: ['coffee','cafe','espresso'],
      a: "one day i'd love to open a cozy little coffee shop. for now i'm just its most loyal future customer." },
    { k: ['get involved','volunteer with rock','help rock','donate','join rock','involved'],
      a: "Rock Cancer offers free adaptive climbing for young people (ages 4-25) who have or had cancer or other chronic conditions, in Ann Arbor at Planet Rock and in Louisville at RockSport. to volunteer, donate or sign up a climber, start at my <a href='" + P + "rockcancer.html'>Rock Cancer</a> page." },
    { k: ['rock cancer','rockcancer','climb','belay'],
      a: "Rock Cancer gives young people (ages 4-25) who have or had cancer or other chronic conditions free adaptive rock climbing. i'm on the board: i built the website and merch store, helped launch the Louisville program with Norton Children's Cancer Institute, and belay. more on my <a href='" + P + "rockcancer.html'>Rock Cancer</a> page." },
    { k: ['mexico','house call','vergara','concierge','clinical experience'],
      a: "over winter break of third year i went to Mexico City and did house calls with Dr. Kevin Vergara. i saw patients at home under supervision, including some whose physical disabilities kept them from getting to a clinic or hospital. it's on the CV on my <a href='" + P + "about.html'>About</a> page." },
    { k: ['help program','elder','hospital'],
      a: "i volunteered with the Hospital Elder Life Program (HELP) at Michigan Medicine from 2022 to 2024, helping older patients stay oriented, mobile and in good company, which helps prevent delirium. more on my <a href='" + P + "HELP.html'>HELP</a> page." },
    { k: ['breakfast','andrew','volunteer','service','community'],
      a: "in Ann Arbor i served at Saint Andrew's Breakfast Program (2021-2024) and volunteered with the Hospital Elder Life Program; now i'm on the board of Rock Cancer. see my <a href='" + P + "standrews.html'>Saint Andrew's</a> and <a href='" + P + "rockcancer.html'>Rock Cancer</a> pages." },
    { k: ['coding','code','program','tool','anki','extension','software','app','built','build'],
      a: "i build free study tools for med school: Test Simulator (board-style practice exams from your own PDFs), AnkiMedRef, Anki Face Control, and QBank2Anki. i also made VisView (a private, offline photo library app) and the Owensboro White Flag page. they're on my <a href='" + P + "codingprojects.html'>Coding Projects &amp; Tools</a> page." },
    { k: ['guestbook','guest book','sticky note','leave a note','leave you a note','sign your','pin a note','note'],
      a: "i'd love that! <a href='" + P + "guestbook.html'>leave me a note</a> on my sticky-note wall: where you're from, how we met, or just hi. i read every one." },
    { k: ['contact','email','reach','get in touch','hire','message','connect','collaborat'],
      a: "the best way to reach me is my <a href='" + P + "contact.html'>Contact</a> page. i'd love to hear from you." },
    { k: ['link','social','linkedin','github','online','find you'],
      a: "you can find me on <a href='https://www.linkedin.com/in/vishaljjohn/' target='_blank' rel='noopener'>LinkedIn</a>, <a href='https://github.com/vishaljjohn' target='_blank' rel='noopener'>GitHub</a>, and <a href='https://medium.com/@vishaljjohn' target='_blank' rel='noopener'>Medium</a>." },
    { k: ['newsletter','blog','medium','subscribe','essay'],
      a: "i write essays on Medium. catch up on my <a href='" + P + "blog.html'>Writing</a> page." },
    { k: ['music','spotify','listening','song'],
      a: "music's a big part of my life. on the homepage, tap the music pill at the top to see what i've been listening to." },
    { k: ['school','med school','medical school','student','uofl','louisville','michigan','m3','classes','college'],
      a: "i'm a third-year (M3) medical student at the University of Louisville School of Medicine (M.D. expected 2028). before that i studied at the University of Michigan." },
    { k: ['who are you','about you','yourself','introduce','your name','what do you do'],
      a: "i'm Vishal John, a third-year (M3) medical student at the University of Louisville. outside of class i co-wrote a children's book, twist balloon animals, build study tools, and daydream about opening a coffee shop." },
    { k: ['hello','hi','hey','yo','hiya','good morning','good evening','howdy','sup'],
      a: "hey! great to see you. ask me anything: the kids' book, balloon animals, my study tools, or how to get in touch." },
    { k: ['thank','thanks','appreciate','awesome'],
      a: "anytime! anything else you want to know?" },
    { k: ['bye','goodbye','see you','later','cya'],
      a: "take care, come back soon! go drink some water. that's the only medical advice i'm allowed to give." }
  ];
  var KB_MISS = "ooh, that one stumped me, and i've survived organic chemistry. ask me about my kids' book, balloon animals or study tools, or say \"tell me a joke.\" for anything else, the real me reads my <a href='" + P + "contact.html'>Contact</a> page.";

  // offline answer for a question: always returns trusted HTML
  function kb(text) {
    var q = " " + String(text || "").toLowerCase().replace(/[^a-z0-9.@ -]/g, " ").replace(/\s+/g, " ") + " ";
    for (var i = 0; i < KB.length; i++)
      for (var j = 0; j < KB[i].k.length; j++) {
        var w = KB[i].k[j];
        if (w.length <= 3 ? q.indexOf(" " + w + " ") !== -1 : q.indexOf(w) !== -1) return KB[i].a;
      }
    return KB_MISS;
  }

  window.VJFun = { reply: reply, chips: chips, greet: greet, drawBalloon: drawBalloon, BALLOONS: BALLOONS, kb: kb, CHIPS: CHIPS, TOPICS: TOPICS };
})();
