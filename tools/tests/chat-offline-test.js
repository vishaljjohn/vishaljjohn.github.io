// Every suggested question (chip) must get a correct answer even when the AI is down:
// either a fun reply (joke, balloon, fact...) or the right offline answer from chat-fun.js.
// Run: node tools/tests/chat-offline-test.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../../assets/chat-fun.js'), 'utf8');
const win = {};
const doc = { head: { appendChild() {} }, createElement: () => ({ style: {} }), getElementById: () => null, querySelector: () => null };
vm.runInNewContext(src, { window: win, document: doc, sessionStorage: { getItem: () => null, setItem() {} }, localStorage: { getItem: () => null, setItem() {} }, Math, Date, JSON, String, RegExp, Array, Object });
const F = win.VJFun;
// what the answer to each chip question must mention
const expect = {
  "tell me a joke": 'fun:joke', "make me a balloon animal": 'fun:balloon', "tell me a fun fact about you": 'fun:fact', "surprise me": 'fun',
  "would you really be a hibachi chef?": 'fun:hibachi',
  "tell me about your kids' book": /Brave Little Immune Team/, "where can i buy your kids' book?": /amazon\.com/,
  "why did you write a children's book about the immune system?": /help kids/,
  "what coding projects have you built?": /Test Simulator.*AnkiMedRef/, "tell me about your coffee shop dream": /coffee shop/,
  "what research have you done?": /Koschmann/, "how can i contact you?": /contact\.html/,
  "where have you made balloon animals for people?": /health fair/, "what papers have you published?": /6 publications/,
  "tell me about your brain organoid project": /organoids/, "explain your brain tumor research like i'm 5": /kid version/,
  "what recipes are in your cookbook?": /khao soi/, "what is AnkiMedRef?": /122836299/, "what is your test simulator?": /block-sim/,
  "what is anki face control?": /head movements/, "what is QBank2Anki?": /AnKing/, "what is rock cancer?": /ages 4-25/,
  "how can i get involved with rock cancer?": /volunteer, donate/, "how does your white flag page work?": /National Weather Service/,
  "what is the atriflow device?": /three-band wearable/, "what is miRcore?": /nonprofit/, "what did you do in ishinomaki, japan?": /Ishinomaki Laboratory/,
  "can i leave you a note?": /guestbook\.html/,
};
const all = F.CHIPS.concat(...F.TOPICS.map(t => t.chips));
let fail = 0; const out = [];
all.forEach(c => {
  const want = expect[c.q];
  if (!want) { fail++; out.push('FAIL no expectation for chip: ' + c.q); return; }
  const fun = F.reply(c.q);
  let ok, got;
  if (typeof want === 'string') { ok = fun && (want === 'fun' || 'fun:' + fun.kind === want); got = fun ? 'fun:' + fun.kind : F.kb(c.q); }
  else { got = fun ? 'fun:' + fun.kind : F.kb(c.q); ok = !fun && want.test(got); }
  if (!ok) fail++;
  out.push((ok ? 'PASS ' : 'FAIL ') + c.q + (ok ? '' : '\n     got: ' + String(got).slice(0, 160)));
});
// every offline answer's links point at pages that exist
const root = path.join(__dirname, '../..');
const ans = new Set(); Object.keys(expect).forEach(q => ans.add(F.kb(q)));
ans.forEach(a => (a.match(/href='(\/[^']*)'/g) || []).forEach(h => {
  let u = h.slice(7, -1).replace(/#.*/, ''); if (u.endsWith('/')) u += 'index.html';
  const ok = fs.existsSync(path.join(root, u)); if (!ok) fail++;
  if (!ok) out.push('FAIL broken offline link ' + u);
}));
console.log(out.join('\n'));
console.log(fail ? fail + ' failed' : 'all ' + all.length + ' chip questions answered correctly offline');
process.exit(fail ? 1 : 0);
