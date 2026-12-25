// Kein Programmtext in den Fragen [fragen-klartext]: Frage, Hilfe, Antworten, Kurzname, Felder, Seitentitel, Gründe und Handliste jeder Tabelle, für „du“ und jede andere Person.
// Fund 25.12.2026: Beim Arbeitslosengeld stand als Antwort der Text einer Funktion statt „Ich habe selbst gekündigt“. Aufruf: node test/test-fragen-klartext.js
'use strict';
const fs = require('fs'), path = require('path'), A = require('../src/akte.js'), G = require('../src/fragen/gemeinsam.js'), V = require('../src/fragen/verzeichnis.js'), TAG = '2026-12-25';
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [fragen-klartext] ' + t + (info === undefined ? '' : ' – ' + JSON.stringify(info).slice(0, 900))); } };
const KAPUTT = /function\s*\w*\(|=>|undefined|\bnull\b|\bNaN\b|\[object/, PLATZ = /\{n\}/; // Platzhalter für den Namen: Fragen zu einer Person kommen nie ohne Person, Anlagen VE und HG nie zur antragstellenden Person
// Alle Texte in einem Wert, auch in Listen; eine übrig gebliebene Funktion zählt als ihr Programmtext, genau wie auf dem Bildschirm
const texte = (v) => (v === undefined || v === null || v === false || v === '' ? [] : Array.isArray(v) ? [].concat(...v.map(texte)) : [String(v)]);
const p = (rolle, vor, geb) => ({ rolle, jn: {}, vor, nach: 'Beispiel', geb, einnahmen: ['Kindergeld'], arbeit: 'ja' });
const akte = () => A.kennungen({ v: 1, autos: [], vermoegen: {}, wohnen: 'miete', personen: [Object.assign(p('ich', 'Mira', '04.05.1990'), { str: 'Weg', nr: '4', plz: '10115', ort: 'Berlin' }), p('partner', 'Jan', '01.02.1988'), p('kind', 'Leo', '14.03.2018'), p('andere', 'Oma', '01.01.1950')] });
const kontexte = (id) => [].concat(...[undefined, 0, 1, 2, 3].map((i) => [undefined, 'widerspruch', 'veraltet'].map((grund) => { const a = akte(), nm = (j) => (a.personen[j] || {}).vor || 'Diese Person'; return { a, privat: { personen: {} }, tag: TAG, land: 'BY', form: '', x: { id, person: i, grund, art: 'Kindergeld', seite: '' }, i: i === undefined ? null : i, p: i === undefined ? null : a.personen[i], name: i === undefined ? '' : nm(i), namen: nm }; })));
function funde(q, id) {
  const aus = {}, sieh = (feld, v) => { if (v === undefined || v === null) return; let da = 0; kontexte(id).forEach((k) => { let t; try { t = typeof v === 'function' ? v(k) : v; } catch (e) { return; } /* passt nicht zu dieser Person */ da++; texte(t).filter((x) => KAPUTT.test(x) || (k.p && PLATZ.test(x) && !(k.i === 0 && /^(VE|HG)_/.test(id)))).forEach((x) => { aus[feld + ': ' + x.slice(0, 90)] = true; }); }); if (!da) stumm.push(id + '.' + feld); };
  ['text', 'hilfe', 'wahl', 'kurz', 'neu'].forEach((f) => sieh(f, q[f])); Object.keys(q.felder || {}).forEach((f) => ['text', 'hilfe', 'wahl'].forEach((g) => sieh(f + '.' + g, q.felder[f][g]))); return Object.keys(aus);
}
let stumm = [], zahl = 0;
const tabellen = fs.readdirSync(path.join(__dirname, '../src/fragen')).map((f) => require('../src/fragen/' + f)).filter((t) => t.antrag).map((t) => V.tabelle(t));
[Object.assign({ antrag: 'gemeinsam' }, G)].concat(tabellen).forEach((T) => {
  const l = []; Object.keys(T.fragen || {}).forEach((id) => { zahl++; funde(T.fragen[id], id).forEach((x) => l.push(id + ' ' + x)); });
  ['seiten', 'gruende'].forEach((g) => Object.keys(T[g] || {}).forEach((id) => { const s = T[g][id]; funde(typeof s === 'object' ? { text: s.titel, hilfe: s.hilfe } : { text: s }, g + '.' + id).forEach((x) => l.push(g + '.' + id + ' ' + x)); }));
  Object.keys(T.hand || {}).forEach((id) => { if (typeof T.hand[id] !== 'function' && KAPUTT.test(String(T.hand[id]))) l.push('hand.' + id); });
  ck(T.antrag + ': überall Klartext', !l.length, l.slice(0, 6));
});
ck('alle Tabellen und Fragen dabei', tabellen.length >= 16 && zahl > 500, [tabellen.length, zahl]); ck('fast jeder Text ließ sich für mindestens eine Person bilden', stumm.length < zahl / 20, [stumm.length, stumm.slice(0, 30)]);
ck('Gegenprobe: Funktion als Antwort, „undefined“, Platzhalter fallen auf', funde({ wahl: [['ich', function (k) { return k.name; }]] }, 'x').length === 1 && funde({ text: 'Hallo undefined' }, 'x').length === 1 && funde({ hilfe: () => 'Gilt für {n}' }, 'x').length === 1 && !funde({ text: 'Wer lebt bei dir?' }, 'x').length);
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (fragen-klartext)' : 'Fragen in Klartext: alle ' + n + ' Prüfungen bestanden (' + zahl + ' Fragen)'); process.exit(rot ? 1 : 0);
