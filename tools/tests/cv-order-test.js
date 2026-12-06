// Every dated CV section must be newest first (reverse chronological), the standard CV order:
// ongoing items ("Present", "expected") first, then by end date, then by start date.
// Run: node tools/tests/cv-order-test.js
const cv = require('../../assets/cv.json');
const M = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
function points(d) {   // "Jul 2024 – May 2028 (expected)" -> [2024.07, 2028.05]
  const out = []; const re = /(?:([A-Za-z]{3})[a-z]*\.?\s+)?(\d{4})|Present/g; let m;
  while ((m = re.exec(d))) out.push(m[0] === 'Present' ? 9999 : +m[2] + (m[1] && M[m[1].toLowerCase()] ? M[m[1].toLowerCase()] / 100 : 0.12));
  return out;
}
let fail = 0;
cv.sections.forEach(s => {
  const items = (s.items || []).filter(it => it && it.dates);
  for (let i = 1; i < items.length; i++) {
    const a = points(items[i - 1].dates), b = points(items[i].dates);
    const ka = [Math.max(...a), a[0]], kb = [Math.max(...b), b[0]];
    if (kb[0] > ka[0] || (kb[0] === ka[0] && kb[1] > ka[1])) {
      fail++; console.log('FAIL ' + s.title + ': "' + (items[i].title || items[i].text).slice(0, 40) + '" (' + items[i].dates + ') should come before "' + (items[i - 1].title || items[i - 1].text).slice(0, 40) + '" (' + items[i - 1].dates + ')');
    }
  }
});
console.log(fail ? fail + ' out of order' : 'CV sections are newest first');
process.exit(fail ? 1 : 0);
