// Hilfsmodul (kein eigener Test): Barrierefreiheits-Prüfung einer geöffneten Seite, gemeinsam für test/a11y.js (Vollversion und
// Start-Version) und test/a11y-pflege.js (SoLo Pflege & Rente). axe-core mit WCAG 2.2 AA + Best Practice, dazu Tippflächen mind. 44 px
// (Apple HIG 44 pt, Material 48 dp; WCAG 2.5.5).
'use strict';
const axePfad = require.resolve('axe-core/axe.min.js');

async function pruefeSeite(p) {
  await p.addScriptTag({ path: axePfad });
  const r = await p.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
    return res.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, beispiel: v.nodes.slice(0, 2).map((x) => x.target.join(' ') + ' | ' + (x.failureSummary || '').split('\n').slice(1, 2).join('')) }));
  });
  // Tippflächen: jedes Bedienelement mind. 44 x 44 px; Häkchen zählen mit ihrer Beschriftung, Links im Fließtext sind ausgenommen
  const klein = await p.evaluate(() => [...document.querySelectorAll('button, a[href], input, select, summary')].filter((el) => {
    const cs = getComputedStyle(el); const rc = el.getBoundingClientRect();
    if (!rc.width || !rc.height || cs.visibility === 'hidden' || el.closest('[hidden]')) return false;
    if (el.type === 'checkbox' || el.type === 'radio') { const l = el.closest('label') || (el.id && document.querySelector('label[for="' + el.id + '"]')); if (l && l.getBoundingClientRect().height >= 44) return false; if (el.closest('.seg')) return false; }
    if (el.tagName === 'A' && cs.display === 'inline') return false;
    if (el.closest('#mappeBody')) return false; // Druckseiten
    return rc.height < 43.5;
  }).map((el) => (el.id || el.tagName) + ' ' + Math.round(el.getBoundingClientRect().height) + 'px'));
  if (klein.length) r.push({ id: 'tippflaeche-44', impact: 'serious', n: klein.length, beispiel: klein.slice(0, 5) });
  return r;
}

// Ausgabe und Rückgabewert: out = [{ name, r: [Verstöße] }]
function bericht(out, titel) {
  let fehler = 0;
  out.forEach((x) => {
    if (!x.r.length) { console.log('ok   ' + x.name); return; }
    fehler += x.r.length;
    console.log('FAIL ' + x.name); x.r.forEach((v) => console.log('     ' + v.id + ' (' + v.impact + ', ' + v.n + 'x): ' + v.beispiel.join(' || ')));
  });
  console.log(fehler ? '\n' + fehler + ' Barrierefreiheits-Probleme (' + titel + ')' : '\nBarrierefreiheit ' + titel + ' (WCAG 2.2 AA, Best Practice, Tippflächen 44 px, axe-core): keine Probleme gefunden');
  process.exit(fehler ? 1 : 0);
}

module.exports = { axePfad, pruefeSeite, bericht };
