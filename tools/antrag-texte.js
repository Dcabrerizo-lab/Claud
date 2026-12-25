'use strict';
// Alle deutschen Texte des Antragswegs aus dem Quelltext lesen (für die Übersetzung; docs/ANTRAGSFRAGEN.md, Abschnitt „Sprachen“).
// Zusammengesetzte Texte werden zu einem Muster mit Platzhaltern: 'Wohnt ' + kind(k) + ' bei dir?' → „Wohnt {1} bei dir?“
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
// Bildschirme und Fragen-Tabellen; dazu Rechenteile, deren Sätze auf dem Bildschirm erscheinen
const DATEIEN = ['antragsfragen.js', 'antragsweg.js', 'antragsweg-app.js', 'antrag-konto.js', 'personen-stand.js', 'antrag-bogen.js']
  .concat(fs.readdirSync(path.join(ROOT, 'src/fragen')).filter((d) => d.endsWith('.js')).sort().map((d) => 'fragen/' + d));
const LUECKE = '\u0001';
const MAX = 40; // Varianten je Ausdruck

function varianten(n) {
  if (!n) return [LUECKE];
  if (n.type === 'Literal') return [typeof n.value === 'string' ? n.value : LUECKE];
  if (n.type === 'TemplateLiteral') { let a = ['']; n.quasis.forEach((q, i) => { a = a.map((s) => s + q.value.cooked + (i < n.expressions.length ? LUECKE : '')); }); return a; }
  if (n.type === 'ConditionalExpression') return varianten(n.consequent).concat(varianten(n.alternate));
  if (n.type === 'LogicalExpression' && n.operator === '||') return varianten(n.left).concat(varianten(n.right));
  if (n.type === 'BinaryExpression' && n.operator === '+') {
    const l = varianten(n.left), r = varianten(n.right), aus = [];
    if (l.length * r.length > MAX) return [];
    l.forEach((a) => r.forEach((b) => aus.push(a + b)));
    return aus;
  }
  return [LUECKE];
}
function istText(s) {
  const t = s.replace(/\u0001|\{\w+\}/g, ' ').trim();
  if (!/[A-Za-zÄÖÜäöüß]{2}/.test(t)) return false;
  if (/^(use strict|https?:|aw-|#|\.|\[)|^[\w-]+\.(js|pdf)$|\[data-|querySelector|^[a-z0-9_.:/-]+$|^[a-z][A-Za-z0-9_:.-]*$/.test(t)) return false;
  if (/^[A-Z0-9_-]+$/.test(t) && !/^(IBAN|EU)$/.test(t)) return false;
  return true;
}
function muster(s) { // Platzhalter durchzählen; {n}, {name} aus dem Quelltext bleiben mit eigenem Namen
  let i = 0;
  return s.replace(/\u0001+/g, () => '{' + (++i) + '}').replace(/\s+/g, ' ').trim();
}
function lies(datei, auchKlein) {
  const acorn = require('acorn'), code = fs.readFileSync(path.join(ROOT, 'src', datei), 'utf8'), aus = new Map();
  const baum = acorn.parse(code, { ecmaVersion: 2022, locations: true });
  const dazu = (s, n) => { if (!istText(s) && !(auchKlein && /^[a-zäöüß]{4,}$/.test(s))) return; const m = muster(s); if (!aus.has(m)) aus.set(m, datei + ':' + n.loc.start.line); };
  (function geh(n, eltern) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { n.forEach((x) => geh(x, eltern)); return; }
    if (!n.type) return;
    if (n.type === 'Property' && !n.computed) { geh(n.value, n); return; }
    if (n.type === 'BinaryExpression' && /^[!=]==?$/.test(n.operator)) { [n.left, n.right].forEach((x) => { if (x.type !== 'Literal') geh(x, n); }); return; }
    if (n.type === 'Literal' || n.type === 'TemplateLiteral' || (n.type === 'BinaryExpression' && n.operator === '+')) {
      varianten(n).forEach((s) => dazu(s, n));
      if (n.type === 'BinaryExpression') (function innen(x) { // Texte in Aufrufen und Bedingungen innerhalb des Ausdrucks
        if (x.type === 'BinaryExpression' && x.operator === '+') { innen(x.left); innen(x.right); return; }
        if (x.type === 'Literal') return;
        geh(x, n);
      })(n);
      return;
    }
    Object.keys(n).forEach((k) => { if (k !== 'loc' && k !== 'start' && k !== 'end' && k !== 'type') geh(n[k], n); });
  })(baum, null);
  return aus;
}
function alle() { const aus = new Map(); DATEIEN.forEach((d) => lies(d).forEach((ort, s) => { if (!aus.has(s)) aus.set(s, ort); })); return aus; }
module.exports = { DATEIEN, alle, lies, ROOT };
if (require.main === module) {
  let n = 0, z = 0; DATEIEN.forEach((d) => { const l = lies(d); let c = 0; l.forEach((o, s) => { c += s.length; }); console.log(d, l.size, c); n += l.size; });
  const a = alle(); a.forEach((o, s) => { z += s.length; }); console.log('gesamt', n, 'verschieden', a.size, 'Zeichen', z);
}
