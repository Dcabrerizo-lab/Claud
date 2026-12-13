// Rechtssätze der Ausfüllhilfe nach der Fable-Prüfung 13.12.2026 (gelb), Marke [afh-recht-1312]. Je Satz Deutsch, Einfache Sprache, 12 Sprachen.
//  a) Pflege, Vollmacht: kein „gilt als nicht gestellt“ / „Sonst zählt der Antrag nicht“; Vollmacht beilegen, Pflegekasse kann sie verlangen
//  b) Unterschrift Grundsicherungsgeld: Kinder unter 15 → sorgeberechtigte Person, ab 15 selbst (§ 36 SGB I), nicht „Minderjährige“
//  c) Wohngeld: „in der Regel erst ab dem Monat, in dem du den Antrag stellst“ (kein „frühestens … eingeht“)
//  d) Grundsicherung im Alter: nach zwölf Monaten prüft das Sozialamt neu und verlangt aktuelle Nachweise (kein „neuer Antrag“)
// Aufruf: node test/test-ausfuellhilfe-recht.js
'use strict';
const fs = require('fs'), path = require('path');
const A = require('../src/ausfuellhilfe.js');
let n = 0, f = 0;
const ck = (name, c, x) => { n++; if (!c) { f++; console.log('FAIL [afh-recht-1312] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 300))); } };
const T = A.texte();
const de = (k) => T[k][0], ein = (k) => T[k][1] || '';
ck('a) Deutsch: Vollmacht beilegen, Pflegekasse kann sie verlangen, kein „gilt als nicht gestellt“', /Leg eine Kopie der Vollmacht bei\. Fehlt sie, kann die Pflegekasse sie verlangen und bearbeitet den Antrag oft erst danach\./.test(de('afh.pflege.antrag.vollmacht.was')) && !/nicht gestellt/.test(de('afh.pflege.antrag.vollmacht.was')));
ck('a) Einfach: kein „Sonst zählt der Antrag nicht“', !/zählt der Antrag nicht/.test(ein('afh.pflege.antrag.vollmacht.was')) && /Kopie der Vollmacht/.test(ein('afh.pflege.antrag.vollmacht.was')));
ck('b) Deutsch: unter 15 sorgeberechtigte Person, ab 15 selbst', /Bei Kindern unter 15 unterschreibt die sorgeberechtigte Person; ab 15 Jahren kann man selbst unterschreiben\./.test(de('afh.ggeld.h.unterschrift.was')) && !/Minderjährigen/.test(de('afh.ggeld.h.unterschrift.was')));
ck('b) Einfach: unter 15 / ab 15', /unter 15/.test(ein('afh.ggeld.h.unterschrift.was')) && /Ab 15 Jahren/.test(ein('afh.ggeld.h.unterschrift.was')));
ck('c) Deutsch und Einfach: ab dem Monat der Antragstellung, kein „frühestens … eingeht“', de('afh.wohngeld.jetzt.0') === 'Wohngeld gibt es in der Regel erst ab dem Monat, in dem du den Antrag stellst. Stell ihn deshalb bald.' && /in dem du den Antrag stellst/.test(ein('afh.wohngeld.jetzt.0')));
ck('d) Deutsch und Einfach: prüft neu, aktuelle Nachweise, kein „neuer Antrag“', /Danach prüft das Sozialamt neu und verlangt aktuelle Nachweise: rechtzeitig vor Ablauf kümmern\./.test(de('afh.gsa.jetzt.1')) && !/neuen Antrag/.test(de('afh.gsa.jetzt.1') + ein('afh.gsa.jetzt.1')));
const ALT = { 'afh.pflege.antrag.vollmacht.was': /not submitted|yapılmamış sayılır|غير مقدَّم|не поданным|неподаною|niezłożony|nedepusă|non déposée|ثبت‌نشده|نه ورکړل شوی|aan la gudbin/, 'afh.gsa.jetzt.1': /new application|yeni bir başvuru|طلبًا جديدًا|новое заявление|нову заяву|nowego wniosku|cerere nouă|nouvelle demande|درخواست جدید|نوی غوښتنلیک|codsi cusub/ };
['en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa', 'fa-AF', 'ps', 'so'].forEach((l) => {
  const o = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'lang', 'ausfuellhilfe', l + '.json'), 'utf8'));
  Object.keys(ALT).forEach((k) => ck(l + ': ' + k + ' ohne alte Aussage', !ALT[k].test(o[k]), o[k]));
  ck(l + ': b) zweimal „15“ (unter 15 / ab 15)', ((o['afh.ggeld.h.unterschrift.was'] || '').match(/15/g) || []).length === 2, o['afh.ggeld.h.unterschrift.was']);
  ck(l + ': c) Wohngeld-Satz neu (nicht wie vorher)', o['afh.wohngeld.jetzt.0'] && !/eingeht|arrives|received by|ankommt/i.test(o['afh.wohngeld.jetzt.0']), o['afh.wohngeld.jetzt.0']);
});
console.log(f ? 'afh-recht-1312: ' + f + ' von ' + n + ' FEHLGESCHLAGEN' : 'afh-recht-1312: alle ' + n + ' Prüfungen bestanden');
process.exit(f ? 1 : 0);
