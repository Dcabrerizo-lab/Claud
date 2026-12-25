// Fragen-Bildschirm: Wer nur „Weiter“ tippt, darf nie im Kreis laufen (Fund 25.12.2026: Kinderzuschlag, „Leo kann nicht“ ↔ „kein Kind beantragt“), Marke [fragen-schleife].
//  - Kindergeld, Kinderzuschlag, Bildung und Teilhabe, Unterhaltsvorschuss mit Kindern, die passen, und Kindern, die nicht passen
//  - dieselbe Seite mit denselben Antworten höchstens zweimal; „Für welches Kind?“ bietet kein Kind an, das gleich wieder abgelehnt wird; die Schluss-Seite nennt Kind und Grund
'use strict';
const path = require('path'), { JSDOM } = require('jsdom'), SRC = path.join(__dirname, '..', 'src'), A = require(path.join(SRC, 'akte.js')), F = require(path.join(SRC, 'antragsfragen.js')), { zufall } = require('./fragen-lauf.js');
const dom = new JSDOM('<!doctype html><html lang="de"><body><main id="w"></main></body></html>'); global.document = dom.window.document; global.window = dom.window; dom.window.scrollTo = () => {}; dom.window.HTMLElement.prototype.scrollIntoView = () => {};
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [fragen-schleife] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 900))); } };
const w = dom.window.document.getElementById('w'), $$ = (s) => [...w.querySelectorAll(s)], klick = (e) => e.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })), titel = () => (w.querySelector('h2') || {}).textContent, TAG = '2026-12-25', knopf = (t) => $$('button').find((b) => b.textContent === t);
const T = { kiz: require(path.join(SRC, 'fragen/kinderzuschlag.js')), kg: require(path.join(SRC, 'fragen/kindergeld.js')), but: require(path.join(SRC, 'fragen/bildung.js')), uvg: require(path.join(SRC, 'fragen/unterhaltsvorschuss.js')) };
const kind = (vor, geb, mehr) => Object.assign({ rolle: 'kind', jn: {}, vor, nach: 'Beispiel', geb, staat: 'deutsch', geburtsort: 'Fürth' }, mehr);
const haus = (...kinder) => A.kennungen({ v: 1, zaehler: 0, autos: [], vermoegen: {}, personen: [{ rolle: 'ich', jn: {}, vor: 'Mira', nach: 'Beispiel', geb: '04.05.1970', staat: 'deutsch', geburtsort: 'Fürth', familienstand: 'ledig', str: 'Musterweg', nr: '4', plz: '91054', ort: 'Erlangen' }].concat(kinder) });
const ART = { enkel: () => kind('Leo', '14.03.2018', { kg: { zuMir: 'enkel' } }), alt: () => kind('Alt', '14.03.1999'), verheiratet: () => kind('Vera', '14.03.2006', { familienstand: 'verheiratet' }), ohneSchule: () => kind('Uwe', '14.03.2008', { but: { einrichtung: 'keine' } }), passt: () => kind('Mia', '14.03.2019', { kg: { zuMir: 'leiblich' } }) };
const LAGEN = [['enkel'], ['alt'], ['verheiratet'], ['ohneSchule'], ['enkel', 'alt'], ['enkel', 'passt'], ['verheiratet', 'ohneSchule', 'passt']];
// Eine Person, die ihre Stammdaten nie ändert, bei einem Widerspruch nur die gefragte Antwort wechselt und „Etwas ändern“ nimmt, solange es angeboten wird, sonst den Hauptknopf
function gang(tabelle, kinder, start, will) {
  const a = haus(...kinder.map((k) => ART[k]())), z = zufall(start), mal = {}, spur = []; let raus = false, grund = '';
  F.oeffnen(w, { akte: a, antraege: [tabelle], tag: () => TAG, land: () => 'BY', vorgang: () => 'A', speichern() {}, pdf: {}, andererAntrag: () => { raus = true; } });
  for (let i = 0; i < 90; i++) {
    const s = F.seite(); if (/^(angaben|schluss|liste)/.test(s)) return { ende: 'fertig', a, spur };
    const sig = s + '|' + titel() + '|' + JSON.stringify([a.personen.map((p) => [p.kg, p.kiz, p.but, p.uvg]), $$('[aria-pressed="true"]').map((x) => x.getAttribute('data-af-id'))]); mal[sig] = (mal[sig] || 0) + 1; spur.push(s + ' ' + titel()); if (mal[sig] > 2) return { ende: 'Schleife', spur: spur.slice(-6) };
    if (/^ende/.test(s)) { grund = w.textContent; klick(knopf('Etwas ändern') || w.querySelector('.aw-weiter')); if (raus) return { ende: 'passt nicht', a, spur, grund }; continue; }
    const wahl = $$('[data-af-id*="#status:"]'), je = {}; wahl.forEach((b) => { const k = b.getAttribute('data-af-id').replace(/:[^:]*$/, ''); (je[k] = je[k] || []).push(b); });
    Object.keys(je).forEach((k) => { // Status je Kind: erst „beantragen“ (oder zufällig), bei einem Widerspruch etwas anderes
      const jetzt = $$('[data-af-id*="#status:"]').filter((b) => b.getAttribute('data-af-id').replace(/:[^:]*$/, '') === k), an = jetzt.find((b) => b.getAttribute('aria-pressed') === 'true'), feld = jetzt[0] && jetzt[0].closest('.aw-frage'), warum = feld && feld.querySelector('.aw-warum'), nein = !!warum && !/trotzdem weitermachen/.test(warum.textContent), antrag = jetzt.find((b) => /:beantragen$/.test(b.getAttribute('data-af-id')));
      if (an && !nein) return; const l = nein && antrag ? jetzt.filter((b) => b !== antrag && b !== an) : antrag && will ? [antrag] : jetzt; if (l.length) klick(l[z.zahl(0, l.length - 1)]);
    });
    const spaeter = knopf('Später'); if (Object.keys(je).length || !spaeter) klick(w.querySelector('.aw-weiter')); else klick(spaeter); if (F.seite() === s && spaeter && knopf('Später') && !$$('.aw-warum').some((x) => !/trotzdem weitermachen/.test(x.textContent))) klick(knopf('Später'));
  }
  return { ende: 'zu lang', spur: spur.slice(-6) };
}
for (const t of Object.keys(T)) for (const l of LAGEN) for (let i = 1; i <= 6; i++) { const r = gang(T[t], l, i, i % 2 === 1); ck(t + ' mit ' + l.join('+') + ' (' + i + '): kein Kreis', /^(fertig|passt nicht)$/.test(r.ende), r); if (!/^(fertig|passt nicht)$/.test(r.ende)) break; }

// Kinderzuschlag, ein verheiratetes Kind: Grund mit Namen, Weg zur Ursache, danach geht es weiter
{ const r = gang(T.kiz, ['verheiratet'], 1, true); ck('verheiratetes Kind: ruhige Seite mit Namen und Grund', r.ende === 'passt nicht' && /Vera: Für ein verheiratetes Kind/.test(r.grund), r);
  F.oeffnen(w, { akte: r.a, antraege: [T.kiz], tag: () => TAG, land: () => 'BY', vorgang: () => 'A', speichern() {}, pdf: {}, andererAntrag() {} }); for (let i = 0; i < 9 && !/^ende/.test(F.seite()); i++) klick(knopf('Später') || w.querySelector('.aw-weiter'));
  ck('kein Knopf zu einer Auswahl, die nur Abgelehntes anbietet', /^ende/.test(F.seite()) && !knopf('Etwas ändern') && !!knopf('Angaben zu Vera ändern') && w.querySelector('.aw-weiter').textContent === 'Anderen Antrag wählen', titel()); klick(knopf('Angaben zu Vera ändern'));
  const id = (x) => $$('[data-af-id]').find((b) => b.getAttribute('data-af-id').endsWith(x)); ck('dort: Status und die auslösende Antwort, sonst nichts', !!id('#status:beantragen') && !!id('#familienstand:ledig') && !id('#geb') && $$('.aw-frage').length <= 3, $$('.aw-frage').map((x) => x.textContent.slice(0, 60)));
  klick(id('#status:beantragen')); ck('Widerspruch: beide Seiten umrandet, Hinweis auf die zweite', $$('.aw-streit').length === 2 && /Prüfe auch die umrandete Antwort/.test(w.querySelector('.aw-warum').textContent), $$('.aw-streit').length); klick(id('#familienstand:ledig')); ck('gelöst: Rahmen weg', !w.querySelector('.aw-streit')); klick(w.querySelector('.aw-weiter')); ck('danach geht der Antrag weiter', !/^ende/.test(F.seite()), titel()); }
// Enkelkind: Hinweis mit Rat, aber kein Abbruch
{ const a = haus(ART.enkel()); a.personen[1].kiz = { status: 'beantragen' }; let hinweis = ''; F.oeffnen(w, { akte: a, antraege: [T.kiz], tag: () => TAG, land: () => 'BY', vorgang: () => 'A', speichern() {}, pdf: {}, andererAntrag() {} }); for (let i = 0; i < 25 && !/^(ende|angaben|schluss)/.test(F.seite()); i++) { if (/Frag die Familienkasse, bevor/.test(w.textContent)) hinweis = w.textContent; klick(knopf('Später') || w.querySelector('.aw-weiter')); }
  ck('Enkelkind: Hinweis auf die Familienkasse, Antrag läuft weiter', !!hinweis && /in der Regel keinen Kinderzuschlag/.test(hinweis) && /^(angaben|schluss)/.test(F.seite()), [F.seite(), hinweis.slice(0, 200)]); }
// Zwei Kinder, eines passt: Auswahl nur mit dem passenden
{ const a = haus(ART.verheiratet(), ART.passt()); a.personen[1].kiz = { status: 'wohnt' }; a.personen[2].kiz = { status: 'wohnt' }; F.oeffnen(w, { akte: a, antraege: [T.kiz], tag: () => TAG, land: () => 'BY', vorgang: () => 'A', speichern() {}, pdf: {} }); for (let i = 0; i < 9 && !/^ende/.test(F.seite()); i++) klick(knopf('Später') || w.querySelector('.aw-weiter'));
  ck('ein Kind passt: „Etwas ändern“ bleibt', !!knopf('Etwas ändern'), titel()); if (knopf('Etwas ändern')) { klick(knopf('Etwas ändern')); const l = $$('[data-af-id*="#status:"]').map((b) => b.textContent); ck('„Für welches Kind?“ nur mit Mia, ohne fremde Fragen', l.length === 1 && /Mia/.test(l[0]) && $$('.aw-frage').length === 1, [l, $$('.aw-frage').length]); } }
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (fragen-schleife)' : 'Fragen ohne Schleife: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
