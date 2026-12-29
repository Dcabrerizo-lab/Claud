// Themen links im Antrag (src/antragsfragen.js themen()), alle Anträge auf dem echten Fragen-Bildschirm (Funde 28.12.2026, test/test-klick-ziele.js):
//  [themen-namen] Nie zwei Themen mit demselben Namen in derselben Gruppe oder zwischen „Allgemein“ und „Du“.
//  [thema-tippen] Thema angetippt, bevor „Weiter“ gedrückt ist: Es öffnet sich, oder die Seite sagt, was fehlt. Nie passiert nichts, nie geht eine Antwort der offenen Seite verloren.
//  [ohne-namen] Ohne Vornamen steht „von dem Kind“ da, nicht „von das Kind“.
// Aufruf: node test/test-themen-links.js
/* global document */
'use strict';
const fs = require('fs'), path = require('path'), { JSDOM } = require('jsdom'), SRC = path.join(__dirname, '..', 'src'), A = require(path.join(SRC, 'akte.js')), F = require(path.join(SRC, 'antragsfragen.js'));
const dom = new JSDOM('<!doctype html><html lang="de"><body><main id="w"></main></body></html>'); global.document = dom.window.document; global.window = dom.window; dom.window.scrollTo = () => {}; dom.window.HTMLElement.prototype.scrollIntoView = () => {};
let n = 0, rot = 0; const ck = (m, t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [' + m + '] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 500))); } };
const w = document.getElementById('w'), $$ = (s, in1) => [...(in1 || w).querySelectorAll(s)], klick = (e) => e.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })), h2 = () => (w.querySelector('h2') || {}).textContent, glatt = (s) => String(s || '').replace(/\u00ad/g, '').trim();
const tabellen = {}; fs.readdirSync(path.join(SRC, 'fragen')).filter((f) => /\.js$/.test(f) && !/^(gemeinsam|verzeichnis)\.js$/.test(f)).forEach((f) => { const t = require(path.join(SRC, 'fragen', f)); if (t && t.antrag) tabellen[t.antrag] = t; });
const haus = () => A.kennungen({ v: 1, zaehler: 0, autos: [], vermoegen: {}, personen: [{ rolle: 'ich', jn: {}, vor: 'Mira', nach: 'Beispiel', geb: '04.05.1990', staat: 'deutsch', geburtsort: 'Fürth', familienstand: 'ledig', str: 'Musterweg', nr: '4', plz: '91054', ort: 'Erlangen' }, { rolle: 'kind', jn: {}, vor: 'Leo', nach: 'Beispiel', geb: '14.03.2018', staat: 'deutsch', geburtsort: 'Fürth' }] });
let akte = null; const oeffnen = (a, T, tag) => { akte = a; F.oeffnen(w, { akte: a, antraege: [T], tabellen: Object.values(tabellen), tag: () => tag, land: () => 'BE', form: (x) => (x === 'sozialhilfe' ? 'H' : ''), vorgang: () => 'A', speichern() {}, pdf: {} }); };
const themen = () => $$('.aw-themen > div').map((g) => $$('.aw-thema', g)), gedrueckt = () => $$('.aw-fragen [aria-pressed="true"]').map((b) => b.getAttribute('data-af-id')).filter(Boolean).sort().join(), bild = () => w.innerHTML.replace(/ (id|for|name|aria-(labelledby|describedby|controls))="[^"]*"/g, '');
const chips = () => $$('.aw-fragen fieldset[data-af]').filter((f) => !f.classList.contains('aw-zeilen') && f.querySelector('.aw-chip') && !f.querySelector('[aria-pressed="true"]')).map((f) => $$('.aw-chip', f).find((b) => !/^(Weiß ich nicht|Weitere anzeigen|Nichts davon)/.test(b.textContent))).filter(Boolean);
const weiterOderSpaeter = () => { const v = bild(); klick(w.querySelector('.aw-weiter')); if (bild() === v || $$('.aw-meldung').some((x) => x.textContent.trim())) { const s = $$('button').find((b) => b.textContent === 'Später'); if (s) klick(s); else return false; } return true; };
let seiten = 0, getippt = 0, hin = 0, gesagt = 0;
for (const T of Object.values(tabellen)) for (const spaeter of [false, true]) {
  // spaeter: Antrag im nächsten Monat wieder geöffnet, dann kommen die Rückfragen „Stimmt das noch?“ dazu
  let a = haus(); oeffnen(a, T, '2026-12-28'); if (spaeter) { for (let i = 0; i < 60 && !/^(angaben|schluss|liste|ende)/.test(F.seite()); i++) { chips().slice(0, 4).forEach(klick); if (!weiterOderSpaeter()) break; } a = JSON.parse(JSON.stringify(akte)); oeffnen(a, T, '2027-02-15'); }
  const probiert = new Set(), doppelt = new Set(), still = new Set(), verloren = new Set();
  for (let i = 0; i < 60 && !/^(angaben|schluss|liste|ende)/.test(F.seite()); i++) {
    seiten++; const g = themen(), alle = g.map((l) => l.map((b) => glatt(b.textContent)));
    alle.forEach((l) => l.forEach((t, k) => { if (l.indexOf(t) !== k) doppelt.add(t); })); if (alle.length > 1) alle[1].forEach((t) => { if (alle[0].includes(t) && glatt(($$('.aw-themen > div > p')[1] || {}).textContent) === 'Du') doppelt.add(t + ' (Allgemein und Du)'); });
    { const kopf = $$('.aw-themen > div > p').map((x) => glatt(x.textContent)), j = kopf.indexOf(T.name); if (j >= 0) alle[j].forEach((t) => { if (alle.some((l, k) => k !== j && l.includes(t))) doppelt.add(t + ' (allgemein und bei einer Person)'); }); }
    if (F.seite() !== 'haushalt') {
      chips().slice(0, 3).forEach((b) => { const x = $$('[data-af-id]').find((y) => y.getAttribute('data-af-id') === b.getAttribute('data-af-id')); if (x) klick(x); });
      const stand = JSON.stringify(akte), seite = F.seite(), titel = h2(), wahl0 = gedrueckt(), ziele = themen().flat().filter((b) => !b.hasAttribute('aria-current')).map((b) => glatt(b.textContent)).filter((t) => !probiert.has([seite, wahl0, t].join('|'))).slice(0, 2); ziele.forEach((t) => probiert.add([seite, wahl0, t].join('|'))); /* jede Lage einmal */
      for (const t of ziele) {
        const b = themen().flat().find((y) => glatt(y.textContent) === t && !y.hasAttribute('aria-current')); if (!b) continue; const wahl = gedrueckt(); klick(b); getippt++;
        const offenId = (x) => $$('.aw-fragen [data-af-id]').some((y) => y.getAttribute('data-af-id') === x && y.getAttribute('aria-pressed') === 'false'); /* zugeklappt mit „Ändern“ zählt als erhalten */ const da = F.seite() !== seite || h2() !== titel, sagt = $$('.aw-meldung').some((x) => x.textContent.trim()); if (da) hin++; else if (sagt) gesagt++; else still.add(titel + ' › ' + t); if (!da && wahl.split(',').some((x) => x && offenId(x))) verloren.add(titel + ' › ' + t);
        if (da) { F.zurueck(); const fehlt = wahl.split(',').filter((x) => x && offenId(x)); if (F.seite() === seite && h2() === titel && fehlt.length) verloren.add(titel + ' › ' + t + ': ' + fehlt.join()); }
        if (F.seite() !== seite || h2() !== titel) { oeffnen(JSON.parse(stand), T, spaeter ? '2027-02-15' : '2026-12-28'); break; }
      }
    }
    if (!weiterOderSpaeter()) break;
  }
  const wo = T.antrag + (spaeter ? ', später wieder geöffnet' : ''); ck('themen-namen', wo + ': kein Thema doppelt', !doppelt.size, [...doppelt]); ck('thema-tippen', wo + ': Tippen auf ein Thema tut immer etwas', !still.size, [...still]); ck('thema-tippen', wo + ': Antworten der offenen Seite bleiben', !verloren.size, [...verloren]);
}
// Der gemeldete Fall: Schwerbehindertenausweis, „Für mich“ gewählt, „Gesundheit“ angetippt
{ oeffnen(haus(), tabellen.ausweis, '2026-12-28'); for (let i = 0; i < 10 && !/sbWer/.test(F.seite()); i++) weiterOderSpaeter(); klick($$('.aw-chip').find((b) => b.textContent === 'Für mich')); const b = themen().flat().find((x) => glatt(x.textContent) === 'Gesundheit'); ck('thema-tippen', 'Ausweis: „Gesundheit“ steht links', !!b); if (b) { klick(b); ck('thema-tippen', 'Ausweis: „Gesundheit“ öffnet sich, „Für mich“ ist übernommen', glatt(h2()) === 'Gesundheit', [F.seite(), h2()]); } }
// [ohne-namen] Ohne Vornamen: „von dem Kind“, nicht „von das Kind“ – jede Frage jedes Antrags, wie sie auf dem Bildschirm steht
{ const falsch = new Set(), K = [{}, { person: 0 }, { person: 0, wer: 'B' }, { person: 1 }, { person: 1, wer: 'A' }]; let gesehen = 0; for (const T of Object.values(tabellen)) for (const id of Object.keys(T.fragen)) for (const x of K) { const a = haus(); a.eg = { anderer: 'aussen' }; delete a.personen[1].vor; if (x.person === undefined && x.wer) continue; let s = ''; try { s = F.frageWortlaut(T.fragen[id], a, Object.assign({ id }, x)); } catch (e) { continue; /* braucht einen anderen Zusammenhang */ } if (!s) continue; gesehen++; if (/\b(von|mit|bei|zu|aus) (das Kind|diese Person|der andere Elternteil)|für der andere|[a-zäöüß,] Diese Person/.test(s)) falsch.add(T.antrag + ' ' + id + ': ' + s); } ck('ohne-namen', 'kein „von das Kind“', !falsch.size, [...falsch]); ck('ohne-namen', 'genug geprüft', gesehen > 1000, gesehen); }
ck('thema-tippen', 'genug geprüft', seiten > 150 && getippt > 80 && hin > 40, [seiten, getippt, hin, gesagt]);
console.log('[themen-links] ' + seiten + ' Seiten, ' + getippt + ' Themen angetippt, ' + hin + '-mal geöffnet, ' + gesagt + '-mal gesagt, was fehlt'); console.log(rot ? rot + ' von ' + n + ' Prüfungen rot' : 'OK [themen-links] ' + n + ' Prüfungen'); process.exit(rot ? 1 : 0);
