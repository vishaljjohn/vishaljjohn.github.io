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
  var recent = {};
  function fresh(name, list) {
    var seen = recent[name] || (recent[name] = []);
    var left = list.filter(function (x, i) { return seen.indexOf(i) < 0; });
    if (!left.length) { seen.length = 0; left = list; }
    var item = pick(left);
    seen.push(list.indexOf(item)); if (seen.length > Math.min(6, list.length - 1)) seen.shift();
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

  // Balloon animals: each name comes with a drawing ("art"), built from twisted-balloon segments
  var BALLOONS = [
    { n: "a wiener dog", a: "dog", long: 1 }, { n: "a giraffe with a slightly concerning neck", a: "giraffe" },
    { n: "a swan (it took four tries)", a: "swan" }, { n: "a sword, for your quests", a: "sword" },
    { n: "a flower, because you deserve nice things", a: "flower" }, { n: "a stethoscope (my specialty)", a: "stethoscope" },
    { n: "a poodle with an attitude", a: "dog", puff: 1 }, { n: "a little bumblebee", a: "bee" },
    { n: "a teddy bear", a: "bear" }, { n: "a dinosaur that is definitely a dog with a tail", a: "dog", dino: 1 }
  ];
  var COLORS = ["#e5484d", "#f76b15", "#ffc53d", "#30a46c", "#0090ff", "#8e4ec6", "#d6409f", "#12a594"];

  function shade(hex, f) {   // darker (f < 1) or lighter (f > 1) version of a colour, for outlines
    var n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(function (v) {
      return Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1))));
    });
    return "rgb(" + c.join(",") + ")";
  }
  // one twisted segment between two points: a long ellipse with a shine
  function seg(x1, y1, x2, y2, w, col) {
    var dx = x2 - x1, dy = y2 - y1, len = Math.sqrt(dx * dx + dy * dy), ang = Math.atan2(dy, dx) * 180 / Math.PI;
    var cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, rx = len / 2 + w * 0.32, ry = w / 2;
    return '<g transform="translate(' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ') rotate(' + ang.toFixed(1) + ')">' +
      '<ellipse rx="' + rx.toFixed(1) + '" ry="' + ry + '" fill="' + col + '" stroke="' + shade(col, 0.72) + '" stroke-width="1.5"/>' +
      '<ellipse cx="' + (-rx * 0.3).toFixed(1) + '" cy="' + (-ry * 0.42).toFixed(1) + '" rx="' + (rx * 0.42).toFixed(1) + '" ry="' + (ry * 0.22).toFixed(1) + '" fill="#fff" opacity=".5"/></g>';
  }
  function ball(x, y, r, col) {
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + col + '" stroke="' + shade(col, 0.72) + '" stroke-width="1.5"/>' +
      '<ellipse cx="' + (x - r * 0.35) + '" cy="' + (y - r * 0.4) + '" rx="' + (r * 0.35) + '" ry="' + (r * 0.2) + '" fill="#fff" opacity=".5"/>';
  }
  function eye(x, y) { return '<circle cx="' + x + '" cy="' + y + '" r="2.6" fill="#1a1d22"/><circle cx="' + (x + 0.9) + '" cy="' + (y - 0.9) + '" r=".9" fill="#fff"/>'; }

  function drawBalloon(b) {
    var c = pick(COLORS), c2 = pick(COLORS.filter(function (x) { return x !== c; })), g = "";
    if (b.a === "dog") {
      var L = b.long ? 34 : 0;
      g += seg(46 - L, 70, 74 + 18, 70, 16, c);                                 // tail end to chest
      g += b.dino ? seg(46 - L, 66, 18 - L / 2, 44, 12, c) + seg(18 - L / 2, 44, 8 - L / 2, 30, 9, c) : seg(44 - L, 64, 34 - L, 46, 10, c);
      g += seg(52 - L, 76, 50 - L, 104, 11, c) + seg(62 - L, 76, 64 - L, 104, 11, c);   // back legs
      g += seg(86, 76, 84, 104, 11, c) + seg(96, 76, 98, 104, 11, c);              // front legs
      g += seg(98, 62, 108, 40, 12, c);                                            // neck
      g += seg(108, 40, 134, 44, 13, c);                                           // snout
      g += seg(110, 36, 104, 16, 10, c) + seg(116, 36, 120, 15, 10, c);            // ears
      if (b.puff) g += ball(36, 58, 9, c) + ball(51, 106, 7, c) + ball(63, 106, 7, c) + ball(85, 106, 7, c) + ball(99, 106, 7, c) + ball(104, 14, 7, c);
      g += eye(118, 40) + '<circle cx="136" cy="44" r="4" fill="#1a1d22"/>';
    } else if (b.a === "giraffe") {
      g += seg(40, 78, 92, 78, 15, c) + seg(44, 84, 42, 116, 10, c) + seg(56, 84, 58, 116, 10, c) +
           seg(78, 84, 76, 116, 10, c) + seg(90, 84, 92, 116, 10, c) + seg(38, 74, 28, 92, 7, c);
      g += seg(90, 72, 104, 14, 12, c) + seg(104, 14, 126, 20, 12, c) + seg(104, 10, 100, 0, 7, c) + seg(110, 10, 112, 0, 7, c);
      g += [[58, 75, 4.5, 3], [74, 80, 4, 2.6], [97, 50, 3, 2.4], [101, 32, 2.6, 2]].map(function (p) {   // giraffe spots
        return '<ellipse cx="' + p[0] + '" cy="' + p[1] + '" rx="' + p[2] + '" ry="' + p[3] + '" fill="' + shade(c, 0.6) + '" opacity=".75"/>';
      }).join("");
      g += eye(110, 16);
    } else if (b.a === "swan") {
      g += seg(30, 86, 104, 86, 26, "#f4f6f9") + seg(40, 78, 22, 64, 12, "#f4f6f9");
      g += seg(98, 80, 106, 50, 11, "#f4f6f9") + seg(106, 50, 94, 26, 11, "#f4f6f9") + seg(94, 26, 106, 16, 11, "#f4f6f9");
      g += seg(110, 17, 126, 22, 7, "#f76b15") + eye(102, 17);
      g += '<path d="M14 112 Q 40 104 70 112 T 126 112" stroke="#0090ff" stroke-width="3" fill="none" opacity=".45" stroke-linecap="round"/>';
    } else if (b.a === "sword") {
      g += seg(70, 6, 70, 92, 14, "#c9d1da") + seg(44, 96, 96, 96, 12, c) + seg(70, 102, 70, 122, 12, c) + ball(70, 128, 6, c);
    } else if (b.a === "flower") {
      g += seg(70, 124, 70, 62, 9, "#30a46c") + seg(70, 104, 48, 92, 10, "#30a46c") + seg(70, 96, 92, 84, 10, "#30a46c");
      for (var i = 0; i < 6; i++) {
        var a = i * Math.PI / 3, x = 70 + Math.cos(a) * 20, y = 42 + Math.sin(a) * 20;
        g += seg(70 + Math.cos(a) * 8, 42 + Math.sin(a) * 8, x + Math.cos(a) * 6, y + Math.sin(a) * 6, 15, c);
      }
      g += ball(70, 42, 9, "#ffc53d");
    } else if (b.a === "stethoscope") {
      g += seg(48, 12, 62, 64, 9, c) + seg(92, 12, 78, 64, 9, c) + seg(62, 64, 70, 80, 9, c) + seg(78, 64, 70, 80, 9, c);
      g += seg(70, 80, 72, 108, 9, c) + seg(72, 108, 96, 112, 9, c) + seg(96, 112, 104, 88, 9, c);
      g += ball(48, 10, 6, c2) + ball(92, 10, 6, c2) + ball(106, 78, 12, "#c9d1da");
    } else if (b.a === "bee") {
      g += seg(36, 70, 98, 70, 34, "#ffc53d");
      g += '<path d="M54 54 v32 M70 53 v34 M86 55 v30" stroke="#1a1d22" stroke-width="7" stroke-linecap="round"/>';
      g += seg(62, 50, 50, 22, 18, "rgba(190,225,255,.85)") + seg(76, 50, 90, 22, 18, "rgba(190,225,255,.85)");
      g += ball(108, 66, 13, "#ffc53d") + eye(112, 62) + seg(112, 54, 118, 40, 4, "#1a1d22") + seg(26, 70, 18, 70, 5, "#1a1d22");
    } else {   // bear
      g += ball(70, 84, 26, c) + seg(48, 74, 30, 60, 11, c) + seg(92, 74, 110, 60, 11, c);
      g += seg(56, 104, 50, 122, 13, c) + seg(84, 104, 90, 122, 13, c);
      g += ball(50, 24, 9, c) + ball(90, 24, 9, c) + ball(70, 40, 22, c) + ball(70, 48, 8, shade(c, 1.45));
      g += eye(62, 36) + eye(78, 36) + '<circle cx="70" cy="46" r="3" fill="#1a1d22"/>';
    }
    var name = b.n.replace(/\s*\(.*\)|,.*$/g, "").replace(/^an? /, "");
    return '<svg class="vj-balloon" viewBox="0 -8 140 140" role="img" aria-label="balloon ' + name + '">' +
      '<title>balloon ' + name + '</title>' + g + '</svg>';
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
    else if (/\bcoffee (order|shop|dream)\b|\bfavorite coffee\b|\bhow do you take your coffee\b/.test(t)) kind = "coffee";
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
      { label: "anki face control?", q: "what is anki face control?" } ] },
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
    { re: /bluegrassbiodesign/, text: "hi! ask me about Bluegrass Biodesign and the device my team is working on." },
    { re: /guestbook/, text: "hi! leaving a note? ask me anything while you think of something nice to say." },
    { re: /contact/, text: "hi! the form above reaches the real me. in the meantime, ask me anything." }
  ];
  function greet(path) {
    path = String(path || "");
    for (var i = 0; i < PAGE_GREETS.length; i++) if (PAGE_GREETS[i].re.test(path)) return PAGE_GREETS[i].text;
    return null;
  }

  window.VJFun = { reply: reply, chips: chips, greet: greet, drawBalloon: drawBalloon, BALLOONS: BALLOONS };
})();
