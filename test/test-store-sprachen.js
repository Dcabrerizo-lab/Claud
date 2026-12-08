// Store-Texte in 13 Sprachen (docs/STORE-SPRACHEN.md): alle Sprachen der App vorhanden, Längengrenzen von Google Play und App Store,
// angegebene Zeichenzahl stimmt, Zahl der Leistungen wie in der App (test/karten.js), Pflege-Hinweis zu Paschtu und Somali,
// Quellenzeile (Pflicht bei Google Play für Apps mit staatlichen Informationen). Aufruf: node test/test-store-sprachen.js
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const LANGS = require(path.join(ROOT, 'scripts', 'build.js')).LANGS;
const N = require('./karten.js').length;
const md = fs.readFileSync(path.join(ROOT, 'docs', 'STORE-SPRACHEN.md'), 'utf8');

let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER ' + name + (info !== undefined ? ' – ' + String(info).slice(0, 200) : '')); } };

const FELDER = [['Kurzbeschreibung', 80], ['Beschreibung', 4000], ['Neuigkeiten', 500], ['Untertitel', 30], ['Schlüsselwörter', 100]];
const QUELLEN = ['gesetze-im-internet.de', 'arbeitsagentur.de', 'familienportal.de', 'bmas.de', 'deutsche-rentenversicherung.de'];
// Name von Paschtu in der jeweiligen Sprache: kommt in der Sprachliste und im Pflege-Hinweis vor (also mindestens zweimal)
const PASCHTU = { de: 'Paschtu', en: 'Pashto', tr: 'Peştuca', ar: 'البشتو', ru: 'пушту', uk: 'пушту', pl: 'paszto', ro: 'paștună', fr: 'pachto', 'fa-AF': 'پشتو', fa: 'پشتو', ps: 'پښتو', so: 'Bashtuu' };

const abschnitte = {};
md.split(/\n## /).slice(1).forEach((a) => { const m = a.match(/^[^\n]*\(`([\w-]+)`\)/); if (m) abschnitte[m[1]] = a; });
check('alle 13 Sprachen der App vorhanden', LANGS.every((l) => abschnitte[l]), LANGS.filter((l) => !abschnitte[l]).join(', '));
check('keine Sprache zu viel', Object.keys(abschnitte).every((l) => LANGS.includes(l)), Object.keys(abschnitte).join(', '));

const pflegeFehlt = ['ps', 'so'].filter((l) => !fs.existsSync(path.join(ROOT, 'src', 'lang', 'pflege', l + '.json')));
LANGS.forEach((l) => {
  const a = abschnitte[l]; if (!a) return;
  const feld = {};
  FELDER.forEach(([name, max]) => {
    const m = a.match(new RegExp('### [^\\n]*' + name + '[^\\n]*\\n\\n```\\n([\\s\\S]*?)\\n```\\n\\(([\\d.]+) Zeichen\\)'));
    check(l + ' ' + name + ' vorhanden', !!m);
    if (!m) return;
    const text = m[1], laenge = [...text].length;
    feld[name] = text;
    check(l + ' ' + name + ' höchstens ' + max + ' Zeichen', laenge <= max, laenge);
    check(l + ' ' + name + ': angegebene Zeichenzahl stimmt', Number(m[2].replace(/\./g, '')) === laenge, m[2] + ' statt ' + laenge);
    check(l + ' ' + name + ': kein Markdown', !/\*\*|^#/m.test(text));
  });
  if (!feld.Beschreibung) return;
  check(l + ': Kurzbeschreibung nennt ' + N + ' Leistungen', (feld.Kurzbeschreibung || '').includes(String(N)));
  check(l + ': Beschreibung nennt ' + N + ' Leistungen', feld.Beschreibung.includes(' ' + N + ' '));
  check(l + ': keine andere Leistungszahl (z. B. alte 30, 31)', !/\b(2\d|3[013-9])\b/.test(feld.Beschreibung.replace(/\b5\b/g, '')), feld.Beschreibung.match(/\b(2\d|3[013-9])\b/));
  check(l + ': Quellenzeile vollständig', QUELLEN.every((q) => feld.Beschreibung.includes(q)));
  check(l + ': Beschreibung endet mit dem Hinweis „keine App einer Behörde“ (letzte Zeile mit Quellen)', /\n[^\n]*deutsche-rentenversicherung\.de[^\n]*SoLo[^\n]*$/.test(feld.Beschreibung));
  check(l + ': 13 Sprachen genannt', feld.Beschreibung.includes('13 '));
  if (pflegeFehlt.length) {
    const k = (feld.Beschreibung.match(new RegExp(PASCHTU[l], 'g')) || []).length;
    check(l + ': Pflege-Hinweis zu Paschtu/Somali (Name Paschtu mindestens zweimal)', k >= 2, k);
  }
  check(l + ': kein Vorlesen mehr (Beschreibung, Neuigkeiten, Schlüsselwörter; entfernt 08.12.2026)', !/vorles|reads aloud|sesli okur|вслух|вголос|na głos|voce tare|voix haute|بصوت عال|بلند می|لوړ غږ|kor (ayuu u|ugu) akhriy/i.test(Object.values(feld).join(' ')));
  check(l + ': Schlüsselwörter ohne Leerzeichen nach Komma', !/,\s/.test(feld['Schlüsselwörter'] || ''));
});
if (pflegeFehlt.length) check('Deutsch: Pflege-Hinweis wörtlich', /Der Bereich Pflege ist auf Paschtu und Somali noch deutsch\./.test(abschnitte.de || ''));

console.log('Store-Sprachen-Test: ' + (n - fehler) + '/' + n + ' Prüfungen bestanden');
process.exit(fehler ? 1 : 0);
