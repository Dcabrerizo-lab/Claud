'use strict';
// Alle deutschen Texte des Antragswegs aus dem Quelltext lesen (für die Übersetzung; docs/ANTRAGSFRAGEN.md, Abschnitt „Sprachen“).
// Zusammengesetzte Texte werden zu einem Muster mit Platzhaltern: 'Wohnt ' + kind(k) + ' bei dir?' → „Wohnt {1} bei dir?“
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
// Von diesen Dateien stehen nur die genannten Listen auf dem Bildschirm
const NUR = { 'akte-anlagen.js': /^(HAND|ABSEHBAR)$/, 'sozialhilfe-antrag.js': /^(FRAGEN|TAGSUEBER|GELD|ABZUG|VERM|ENTHALTEN)$/, 'but-antrag.js': /^(FRAGEN|STELLENTEXT)$/, 'uvg-antrag.js': /^(FRAGEN|TITEL|tag7)$/, 'recht-antrag.js': /^FRAGETEXT$/, 'jcmeldung-antrag.js': /^leuteFelder$/, 'aenderung.js': /^TEXTE$/, 'aenderung-app.js': /^T$/ };
// Bildschirme und Fragen-Tabellen; dazu Rechenteile, deren Sätze auf dem Bildschirm erscheinen
const DATEIEN = ['antragsfragen.js', 'antragsweg.js', 'antragsweg-app.js', 'antrag-konto.js', 'formulare-seite.js', 'formular-ansicht.js', 'hauptantrag-fragen.js', 'personen-stand.js', 'antrag-bogen.js', 'wohngeld-eigentum-fragen.js', 'kiz-weitere-fragen.js', 'kindergeld-weitere-fragen.js', 'frage-bau.js', 'recht-fragen.js', 'akte-check.js', 'akte-check-app.js', 'belege.js', 'belege-seite.js', 'bescheid-abgleich.js', 'fragen-bekannt.js', 'leistungen-bekannt.js']
  .concat(Object.keys(NUR), fs.readdirSync(path.join(ROOT, 'src/fragen')).filter((d) => d.endsWith('.js')).sort().map((d) => 'fragen/' + d));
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
  if (/^(use strict|https?:|aw-|#|\.(?=\S)|\[)|^[\w-]+\.(js|pdf)$|\[data-|querySelector|^[a-z0-9_.:/-]+$|^[a-z][A-Za-z0-9_:.-]*$/.test(t)) return false;
  if (/^[A-Z0-9_-]+$/.test(t) && !/^(IBAN|EU)$/.test(t)) return false;
  if (/^\*:|^UH\d_\w+$/.test(t)) return false; // Orte in src/fragen-bekannt.js
  return true;
}
function muster(s) { // Platzhalter durchzählen: „Hat {n} …“ und 'Hat ' + name + ' …' werden derselbe Schlüssel „Hat {1} …“
  const da = {}; let i = 0;
  return s.replace(/\u0001+/g, () => '{_' + (++i) + '}').replace(/\{(\w+)\}/g, (x, n) => '{' + (da[n] = da[n] || Object.keys(da).length + 1) + '}').replace(/\s+/g, ' ').trim();
}
function lies(datei, auchKlein) {
  const acorn = require('acorn'), code = fs.readFileSync(path.join(ROOT, 'src', datei), 'utf8'), aus = new Map();
  const baum = acorn.parse(code, { ecmaVersion: 2022, locations: true });
  let drin = false;
  const dazu = (s, n) => { if (NUR[datei] && !drin) return; if (!istText(s) && !(auchKlein && /^[a-zäöüß]{4,}$/.test(s))) return; const m = muster(s); if (!aus.has(m)) aus.set(m, datei + ':' + n.loc.start.line); };
  (function geh(n, eltern) {
    if (!n || typeof n !== 'object') return;
    if (Array.isArray(n)) { n.forEach((x) => geh(x, eltern)); return; }
    if (!n.type) return;
    if (n.type === 'VariableDeclarator' && NUR[datei] && !drin) { if (NUR[datei].test(n.id.name)) { drin = true; geh(n.init, n); drin = false; } else if (/Function/.test((n.init || {}).type) || (n.init || {}).type === 'CallExpression') geh(n.init, n); return; }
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
const ZUSATZ = path.join(__dirname, 'antrag-texte-zusatz.json'); // Sätze der Rechenteile, die auf dem Bildschirm stehen; dazu die Texte aus src/antrag-leseblatt.js und src/antrag-sprache.js
const OHNE = path.join(__dirname, 'antrag-texte-ohne.json'); // nicht übersetzen: Bruchstücke, Bundesländer, Bezeichnungen nur für das deutsche Blatt
const ORT = path.join(ROOT, 'src', 'lang', 'antragsweg'), SPRACHEN = ['en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa', 'fa-AF', 'ps', 'so'];
const json = (d) => (fs.existsSync(d) ? JSON.parse(fs.readFileSync(d, 'utf8')) : null);
function alle() { const aus = new Map(); json(ZUSATZ).forEach((s) => aus.set(s, 'zusatz')); DATEIEN.forEach((d) => lies(d).forEach((ort, s) => { if (!aus.has(s)) aus.set(s, ort); })); json(OHNE).forEach((s) => aus.delete(s)); return aus; }
function schreibe(l, o) { fs.writeFileSync(path.join(ORT, l + '.json'), JSON.stringify(o, null, 0).replace(/","/g, '",\n"') + '\n'); }
const platz = (s) => (s.match(/\{\w+\}/g) || []).sort().join(), zahlen = (s) => [...new Set(s.replace(/\{\w+\}/g, '').match(/\d+/g) || [])].sort().join();
const BEGRIFF = /\b(Familienkasse|Jobcenter|Jugendamt|Sozialamt|BAföG|SGB|IBAN|Wohngeld|Kinderzuschlag|Kindergeld|Elterngeld|Unterhaltsvorschuss)\b/g;
// Übersetzte Datei einlesen: eine Zeile je Text in der Reihenfolge von --offen; die erste und jede zehnte Zeile beginnt mit „@Nummer “. „-“ = bleibt deutsch
function einlesen(l, datei, liste) {
  const nr = new Map(), o = json(path.join(ORT, l + '.json')) || {}, f = [], teile = []; liste.forEach((x, k) => nr.set(x[0], k));
  fs.readFileSync(datei, 'utf8').replace(/\n+$/, '').split('\n').forEach((z) => { const m = /^@(\d+) (.*)$/.exec(z); if (m) teile.push({ a: nr.get(+m[1]), n: +m[1], z: [m[2]] }); else if (teile.length) teile[teile.length - 1].z.push(z); });
  let neu = 0; teile.forEach((b, i) => { const c = teile[i + 1], soll = c ? c.a - b.a : null; if (b.a === undefined || (soll !== null && soll !== b.z.length)) { f.push('Block @' + b.n + ': ' + b.z.length + ' Zeilen statt ' + soll + ', nicht übernommen'); return; }
    b.z.forEach((t, j) => { t = t.trim(); if (!t || t === '-' || !liste[b.a + j]) return; const [n, d] = liste[b.a + j], m = (w) => f.push(n + ' ' + w + ': ' + d + ' → ' + t);
      if (platz(d) !== platz(t)) { m('Platzhalter'); return; } if (zahlen(d) !== zahlen(t)) m('Zahl'); if (/\?$/.test(d) !== /[?؟]$/.test(t)) m('Fragezeichen'); (d.match(BEGRIFF) || []).forEach((w) => { if (!t.includes(w)) m('Begriff ' + w); }); o[d] = t; neu++; }); });
  schreibe(l, o); console.log(l + ': ' + neu + ' übernommen, gesamt ' + Object.keys(o).length + (f.length ? '\nPrüfen:\n  ' + f.slice(0, 60).join('\n  ') : ', keine Auffälligkeit'));
}
module.exports = { DATEIEN, SPRACHEN, ORT, alle, lies, ROOT };
if (require.main === module) {
  const [was, l, x, y] = process.argv.slice(2), liste = [...alle().keys()].map((s, i) => [i + 1, s]);
  if (was === '--offen') { const o = json(path.join(ORT, l + '.json')) || {}, da = liste.filter((z) => !o[z[1]]).slice(0, +x || 400); console.log(da.map((z) => z[0] + ' ' + z[1]).join('\n')); }
  else if (was === '--einlesen') { const o = json(path.join(ORT, l + '.json')) || {}; einlesen(l, x, y === 'alle' ? liste : liste.filter((z) => !o[z[1]])); }
  else { // --luecken (Standard); --aufraeumen entfernt Übersetzungen, deren deutscher Text nicht mehr vorkommt
    SPRACHEN.forEach((s) => { const o = json(path.join(ORT, s + '.json')) || {}, k = new Set(liste.map((z) => z[1])), alt = Object.keys(o).filter((d) => !k.has(d)); if (was === '--aufraeumen') { alt.forEach((d) => { delete o[d]; }); schreibe(s, o); } console.log(s.padEnd(6) + ' übersetzt ' + String(liste.filter((z) => o[z[1]]).length).padStart(5) + ' von ' + liste.length + ', nicht mehr gebraucht ' + alt.length); });
  }
}
