// Funde beim Durchgang am Bildschirm vom Check bis zur PDF (27.12.2026).
//  [liste-fehlt] Fehlt in einer Gruppe von Feldern etwas, wird nur das rot, was wirklich fehlt: nie ein Feld mit „(freiwillig)“, nie eine schon beantwortete Auswahl.
//                Was „(freiwillig)“ heißt, darf nie aufhalten. Geprüft an allen Anträgen (jede Seite einmal leer weiter) und genau am anderen Elternteil beim Kindergeld.
'use strict';
const fs = require('fs'), path = require('path'), { JSDOM } = require('jsdom'), SRC = path.join(__dirname, '..', 'src'), A = require(path.join(SRC, 'akte.js')), F = require(path.join(SRC, 'antragsfragen.js'));
const dom = new JSDOM('<!doctype html><html lang="de"><body><main id="w"></main></body></html>'); const document = global.document = dom.window.document; global.window = dom.window; dom.window.scrollTo = () => {}; dom.window.HTMLElement.prototype.scrollIntoView = () => {};
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [liste-fehlt] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 700))); } };
const w = document.getElementById('w'), $$ = (s, in1) => [...(in1 || w).querySelectorAll(s)], klick = (e) => e.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })), TAG = '2027-01-15', name = (x) => ((x.querySelector('legend,label') || {}).textContent || '').trim();
const tabellen = {}; fs.readdirSync(path.join(SRC, 'fragen')).filter((f) => /\.js$/.test(f) && !/^(gemeinsam|verzeichnis)\.js$/.test(f)).forEach((f) => { const t = require(path.join(SRC, 'fragen', f)); if (t && t.antrag) tabellen[t.antrag] = t; });
const haus = () => A.kennungen({ v: 1, zaehler: 0, autos: [], vermoegen: {}, personen: [{ rolle: 'ich', jn: {}, vor: 'Mira', nach: 'Beispiel', geb: '04.05.1990', staat: 'deutsch', geburtsort: 'Fürth', familienstand: 'ledig', str: 'Musterweg', nr: '4', plz: '91054', ort: 'Erlangen' }, { rolle: 'kind', jn: {}, vor: 'Leo', nach: 'Beispiel', geb: '14.03.2018', staat: 'deutsch', geburtsort: 'Fürth' }] });
const oeffnen = (a, T, land) => F.oeffnen(w, { akte: a, antraege: [T], tabellen: Object.values(tabellen), tag: () => TAG, land: () => land, form: (x) => (x === 'sozialhilfe' ? 'H' : ''), vorgang: () => 'A', speichern() {}, pdf: {} });
// Rot am falschen Platz: Feld mit „(freiwillig)“ oder beantwortete Auswahl innerhalb einer Gruppe
const falschRot = () => $$('[data-af-zeile] [data-af]').filter((x) => { const an = x.matches('.fehlt') || !!x.closest('.fehlt') || !!x.querySelector('[aria-invalid]'); return an && (/\(freiwillig\)/.test(name(x)) || (x.tagName === 'FIELDSET' && !!x.querySelector('[aria-pressed="true"]'))); }).map(name);
let gruppen = 0;
for (const id of Object.keys(tabellen)) for (const land of ['BY', 'BE']) {
  oeffnen(haus(), tabellen[id], land); const mal = {}, falsch = [];
  for (let i = 0; i < 80 && !/^(angaben|schluss|liste|ende)/.test(F.seite()); i++) {
    const s = F.seite(), t = (w.querySelector('h2') || {}).textContent, k = s + t; if ((mal[k] = (mal[k] || 0) + 1) > 3) break;
    $$('[data-af-zeile]').forEach((z) => { const erste = z.querySelector('fieldset .aw-chip'); if (erste && !z.querySelector('[aria-pressed="true"]')) klick(erste); }); // eine Auswahl antippen, den Rest leer lassen
    if ($$('[data-af-zeile]').length) gruppen++;
    klick(w.querySelector('.aw-weiter')); falschRot().forEach((x) => falsch.push(t + ': ' + x));
    if (F.seite() === s && (w.querySelector('h2') || {}).textContent === t) { const sp = $$('button').find((b) => b.textContent === 'Später'); if (!sp) break; klick(sp); }
  }
  ck(id + ' ' + land + ': nur rot, was fehlt', !falsch.length, [...new Set(falsch)]);
}
ck('Gruppen wurden wirklich geprüft', gruppen > 15, gruppen);
// Kindergeld: anderer Elternteil
{
  const a = haus(); a.personen[1].kg = { status: 'beantragen', zuMir: 'leiblich', beiMir: 'ja' }; oeffnen(a, tabellen.kindergeld, 'BY');
  const gruppe = () => $$('[data-af]').find((x) => /#anderer$/.test(x.getAttribute('data-af'))), feld = (f) => $$('[data-af]').find((x) => new RegExp('#anderer\\.0\\.' + f + '$').test(x.getAttribute('data-af'))), tippe = (f, v) => { const e = feld(f).querySelector('input,textarea'); e.value = v; e.dispatchEvent(new dom.window.Event('input', { bubbles: true })); e.dispatchEvent(new dom.window.Event('change', { bubbles: true })); };
  const chip = (f, t) => klick($$('button', feld(f)).find((b) => b.textContent.includes(t))), rote = () => $$('.fehlt', gruppe()).map((x) => x.getAttribute('data-af').split('.').pop());
  for (let i = 0; i < 30 && !gruppe(); i++) { const s = $$('button').find((b) => b.textContent === 'Später'); klick(s || w.querySelector('.aw-weiter')); }
  ck('Seite zum anderen Elternteil gefunden', !!gruppe(), F.seite());
  if (gruppe()) {
    const s = F.seite(); chip('lage', 'Ich kenne die Person'); chip('zu', 'Leibliches Kind');
    ck('ohne Namen: beide Namen gelten nicht als freiwillig', !/freiwillig/.test(name(feld('vor')) + name(feld('nach'))) && /freiwillig/.test(name(feld('geb'))));
    klick(w.querySelector('.aw-weiter')); ck('ohne Namen: bleibt, rot sind nur die beiden Namen', F.seite() === s && !!gruppe() && rote().join() === 'vor,nach', gruppe() ? rote() : F.seite()); ck('Fokus im ersten Namen', gruppe() && document.activeElement === feld('vor').querySelector('input'));
    tippe('nach', 'Kern'); klick(w.querySelector('.aw-weiter')); ck('ein Name genügt, freiwillige Felder halten nicht auf', !gruppe() || !rote().length, gruppe() ? rote() : '');
  }
}
console.log(rot ? rot + ' von ' + n + ' Prüfungen rot' : 'OK [liste-fehlt] ' + n + ' Prüfungen, ' + gruppen + ' Gruppen');
process.exit(rot ? 1 : 0);
