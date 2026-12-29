// [liste-angefangen] Eine angefangene Zeile in einer Listenfrage („+ Weiterer Zeitraum“, nur der Monat gewählt) geht nie still verloren (Fund 28.12.2026, Elterngeld).
//  Geprüft an JEDER Listenfrage aller Anträge auf dem echten Fragen-Bildschirm (src/antragsfragen.js). Der Rechenteil ist hier absichtlich mit einer Zeile zufrieden: So zeigt sich, ob der Bildschirm selbst aufpasst.
//  - „Weiter“: bleibt stehen, sagt es, markiert die Zeile, „Entfernen“ steht da – oder die Zeile steht vollständig gespeichert in der Akte. Nur ganz leere Zeilen dürfen ohne Hinweis wegfallen.
//  - „Zurück“, „Später“, Schließen und neu Öffnen: Das Angefangene steht wieder da, und der Antrag gilt nicht als fertig.
//  - Gegenproben: Eine vollständige Zeile hält nie auf; nach „Entfernen“ geht es weiter.
//  Einzeilige Listen (Anschrift, Zeitraum …): dasselbe mit der einen Zeile.
// Aufruf: node test/test-liste-angefangen.js
/* global document */
'use strict';
const fs = require('fs'), path = require('path'), { JSDOM } = require('jsdom'), SRC = path.join(__dirname, '..', 'src'), A = require(path.join(SRC, 'akte.js')), F = require(path.join(SRC, 'antragsfragen.js'));
const dom = new JSDOM('<!doctype html><html lang="de"><body><main id="w"></main></body></html>'); global.document = dom.window.document; global.window = dom.window; dom.window.scrollTo = () => {}; dom.window.HTMLElement.prototype.scrollIntoView = () => {};
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [liste-angefangen] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 400))); } };
const w = document.getElementById('w'), $$ = (s, in1) => [...(in1 || w).querySelectorAll(s)], klick = (e) => e.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })), TAG = '2026-12-28', knopf = (t, in1) => $$('button', in1).find((b) => b.textContent === t);
const tabellen = {}; fs.readdirSync(path.join(SRC, 'fragen')).filter((f) => /\.js$/.test(f) && !/^(gemeinsam|verzeichnis)\.js$/.test(f)).forEach((f) => { const t = require(path.join(SRC, 'fragen', f)); if (t && t.antrag) tabellen[t.antrag] = t; });
const haus = () => A.bestaetige ? fertig(A.kennungen({ v: 1, zaehler: 0, autos: [], vermoegen: {}, personen: [{ rolle: 'ich', jn: {}, vor: 'Mira', nach: 'Beispiel', geb: '04.05.1990', staat: 'deutsch', geburtsort: 'Fürth', familienstand: 'ledig', str: 'Musterweg', nr: '4', plz: '91054', ort: 'Erlangen', baf: { schonBeantragt: 'nein', bwzVon: '01.2027', bwzBis: '12.2027' } /* BAföG: Einnahmen gelten je Zeitraum */ }, { rolle: 'kind', jn: {}, vor: 'Leo', nach: 'Beispiel', geb: '01.11.2026', staat: 'deutsch', geburtsort: 'Fürth' }] })) : null;
function fertig(a) { A.bestaetige(a, TAG); return a; }
// Tabelle mit nur dieser einen Frage; offen ist sie nur, solange gar keine Zeile gespeichert ist
const eine = (T, id, x) => { const q = T.fragen[id], s = Object.keys(T.seiten)[0]; return Object.assign({}, T, { laender: null, lauf: () => {}, fragen: { [id]: Object.assign({}, q, { wenn: undefined }) }, /* wenn: hängt an anderen Antworten, die es hier nicht gibt */ buendeln: null, weg: { formulare: () => [], fuellen: () => Promise.resolve({}), vonHand: () => [], datenblatt: () => [], bestaetige: () => {}, angaben: () => [], fehlende: (e) => { const k = { a: e.a, privat: e.privat, tag: TAG, land: 'BY', i: x.person == null ? null : x.person, p: x.person == null ? null : e.a.personen[x.person], x: Object.assign({ id, seite: s }, x), form: '', name: 'Mira', namen: (j) => e.a.personen[j].vor }; const v = q.lies(k); return !immer && (v || []).some((z) => Object.keys(z || {}).some((f) => z[f] != null && z[f] !== '' && !(Array.isArray(z[f]) && !z[f].length))) ? [] : [Object.assign({ id, seite: s }, x)]; } } }); };
let immer = false, akte = null, gespeichert = null, T1 = null;
const auf = (a) => { akte = a; F.oeffnen(w, { akte: a, antraege: [T1], tabellen: Object.values(tabellen), tag: () => TAG, land: () => 'BY', form: (x) => (x === 'sozialhilfe' ? 'H' : ''), vorgang: () => 'A', speichern(b) { gespeichert = JSON.stringify(b); }, privat: null, speichernPrivat() {}, pdf: {} }); };
const zeile = (i) => $$('[data-af-zeile]')[i], leereFelder = (z) => $$('[data-af]', z).filter((f) => !f.classList.contains('aw-zeilen') && (f.tagName === 'FIELDSET' ? f.querySelector('.aw-chip') && !f.querySelector('[aria-pressed="true"]') : f.querySelector('input,textarea') && !f.querySelector('input,textarea').value && !f.querySelector('[aria-pressed="true"]')));
const fuelle = (f, nr) => { if (f.tagName === 'FIELDSET') { const b = $$('.aw-chip', f).filter((x) => !/^(Weiß ich nicht|Weitere anzeigen)/.test(x.textContent)); klick(b[Math.min(nr, b.length - 1)]); return; } const e = f.querySelector('input,textarea'); e.value = e.placeholder === 'TT.MM.JJJJ' ? '0' + (nr + 1) + '.12.2026' : e.placeholder === 'MM.JJJJ' ? '0' + (nr + 1) + '.2026' : e.getAttribute('inputmode') === 'decimal' ? '10' + nr + ',00' : e.getAttribute('inputmode') === 'numeric' ? '1' + nr : /\.Land$/.test(f.getAttribute('data-af')) ? 'Deutschland' /* im Ausland gibt es das Feld Postleitzahl nicht */ : 'Text ' + 'AB'[nr]; e.dispatchEvent(new dom.window.Event('input', { bubbles: true })); e.dispatchEvent(new dom.window.Event('change', { bubbles: true })); };
const voll = (i, nr) => { for (let r = 0; r < 30; r++) { const l = leereFelder(zeile(i)); if (!l.length) return; fuelle(l[0], nr); } };
const antwortIn = (i) => (zeile(i) ? $$('[aria-pressed="true"]', zeile(i)).map((b) => b.textContent).concat($$('input,textarea', zeile(i)).map((e) => e.value)).filter(Boolean).join('|') : ''), offen = () => { const s = F.antragStand(T1); return s.offen; };
const KONTEXTE = [{ person: 0 }, { person: 0, wer: 'A' }, { person: 0, bei: 'ich' }, { person: 1 }, {}, { person: 0, nr: 0 }, { person: 0, art: 'konto' }];
const bisAufEins = (i, nr, aus) => { let frei = null; for (let r = 0; r < 30; r++) { const l = leereFelder(zeile(i)).filter((f) => f.getAttribute('data-af') !== frei); if (!l.length) break; if (r === aus && !l[0].closest('[data-af-frei]')) { frei = l[0].getAttribute('data-af'); continue; } fuelle(l[0], nr); } return frei && leereFelder(zeile(i)).some((f) => f.getAttribute('data-af') === frei) ? frei.split('.').pop() : ''; };
let spaet = Promise.resolve(), mehrTeil = 0, beispiel = null; const listen = [], nicht = [], haelt = [];
for (const T of Object.values(tabellen)) for (const id of Object.keys(T.fragen || {})) { const q = T.fragen[id]; if (q && q.art === 'liste' && q.max !== 1 && q.lies && q.setz && !(T.antrag !== 'kindergeld' && q === ((tabellen.kindergeld || {}).fragen || {})[id])) listen.push([T, id, q]); }
for (const [T, id, q] of listen) {
  const wo = T.antrag + ' ' + id + ': '; let da = false;
  for (const x of KONTEXTE) { try { T1 = eine(T, id, x); auf(haus()); if (F.seite() === 'haushalt') klick(w.querySelector('.aw-weiter')); if (zeile(0)) { da = true; break; } } catch (e) { /* braucht einen anderen Zusammenhang */ } }
  if (!da) { nicht.push(T.antrag + ' ' + id); continue; }
  try {
    const a0 = JSON.stringify(akte), s0 = F.seite(), neu = () => $$('.aw-plus').find((b) => /^\+ /.test(b.textContent)); voll(0, 0); const plus = neu();
    if (!plus) { nicht.push(T.antrag + ' ' + id + ' (kein „+“)'); continue; }
    // vollständige Zeile hält nicht auf; leere zweite fällt ohne Hinweis weg
    klick(plus); klick(w.querySelector('.aw-weiter')); ck(wo + 'erste Zeile vollständig, zweite leer: weiter ohne Hinweis', !zeile(0), (w.querySelector('.aw-meldung') || {}).textContent);
    // zweite Zeile ganz ausgefüllt, nur ein Pflichtfeld nicht: nichts davon geht verloren
    for (let aus = 0; aus < 4; aus++) for (const weg of ['Weiter', 'Zurück']) {
      auf(JSON.parse(a0)); if (F.seite() === 'haushalt') klick(w.querySelector('.aw-weiter')); voll(0, 0); klick(neu()); const luecke = bisAufEins(1, 1, aus), hier = zahlIn(1); if (!luecke || !hier) continue; mehrTeil++; if (weg === 'Weiter') klick(w.querySelector('.aw-weiter')); else F.zurueck();
      if (weg === 'Weiter' && zeile(1)) { ck(wo + 'zweite Zeile ohne „' + luecke + '“, „Weiter“ hält auf: alles steht noch da', zahlIn(1) === hier, [hier, zahlIn(1)]); continue; }
      immer = true; auf(JSON.parse(gespeichert)); if (F.seite() === 'haushalt') klick(w.querySelector('.aw-weiter')); ck(wo + 'zweite Zeile ohne „' + luecke + '“, ' + weg + ', neu geöffnet: nichts verloren', zahlIn(1) >= hier, [hier, zahlIn(1), antwortIn(1), T.antrag]); immer = false;
    }
    // nur das erste Feld der zweiten Zeile
    for (const wie of ['erstes', 'alle bis auf eins']) {
      auf(JSON.parse(a0)); if (F.seite() === 'haushalt') klick(w.querySelector('.aw-weiter')); voll(0, 0); klick(neu()); if (wie === 'erstes') fuelle(leereFelder(zeile(1))[0], 1); else { for (let r = 0; r < 30 && leereFelder(zeile(1)).length > 1; r++) fuelle(leereFelder(zeile(1))[0], 1); }
      const teil = antwortIn(1), fehltNoch = leereFelder(zeile(1)).filter((f) => !f.hasAttribute('data-af-frei')).length; if (!teil || !fehltNoch) continue; const wann = wo + 'zweite Zeile angefangen (' + wie + '): ';
      klick(w.querySelector('.aw-weiter')); const steht = !!zeile(1) && F.seite() === s0, k = { a: akte, tag: TAG, i: 0 };
      if (steht) { haelt.push(T.antrag); if (!beispiel && T.antrag === 'elterngeld') beispiel = [T1, a0]; ck(wann + '„Weiter“ sagt, dass etwas fehlt, und markiert die Zeile', /fehl/.test(w.querySelector('.aw-meldung').textContent) && (zeile(1).matches('.fehlt') || !!zeile(1).querySelector('.fehlt') || !!zeile(1).closest('.fehlt')), k.a && w.querySelector('.aw-meldung').textContent); ck(wann + 'Antwort steht noch da, „Entfernen“ auch', antwortIn(1) === teil && !!knopf('Entfernen', zeile(1)), [teil, antwortIn(1)]); }
      else { auf(JSON.parse(gespeichert)); F.gehe('angaben:' + T.antrag); ck(wann + 'angenommen: dann steht die Zeile auch in der Akte', gespeichert.length > 0 && zeilenDa(q, JSON.parse(gespeichert)) >= 2, zeilenDa(q, JSON.parse(gespeichert))); continue; }
      // Später, Zurück und neu öffnen
      for (const weg of ['Später', 'Zurück', 'Schließen']) {
        auf(JSON.parse(a0)); if (F.seite() === 'haushalt') klick(w.querySelector('.aw-weiter')); voll(0, 0); klick(neu()); if (wie === 'erstes') fuelle(leereFelder(zeile(1))[0], 1); else for (let r = 0; r < 30 && leereFelder(zeile(1)).length > 1; r++) fuelle(leereFelder(zeile(1))[0], 1);
        if (weg === 'Später') klick(knopf('Später')); else if (weg === 'Zurück') F.zurueck(); else F.zuruecksetzen();
        if (weg !== 'Schließen') ck(wann + weg + ': gilt als offen', offen() > 0, offen()); auf(JSON.parse(gespeichert)); ck(wann + weg + ', neu geöffnet: gilt als offen', offen() > 0, offen());
        if (F.seite() === 'haushalt') klick(w.querySelector('.aw-weiter')); ck(wann + weg + ', neu geöffnet: das Angefangene steht wieder da', antwortIn(1) === teil, [teil, antwortIn(0), antwortIn(1), F.seite()]);
      }
      if (zeile(1)) { klick(knopf('Entfernen', zeile(1))); klick(w.querySelector('.aw-weiter')); ck(wann + 'nach „Entfernen“ geht es weiter und nichts bleibt offen', !zeile(0) && offen() === 0, [F.seite(), offen()]); }
    }
  } catch (e) { ck(wo + 'ohne Absturz', false, e.stack.split('\n').slice(0, 3)); }
}
// Einzeilig: nur das erste Feld, dann „Weiter“: aufgehalten oder gespeichert. Dann verlassen und neu öffnen: steht wieder da
let einzeln = 0, teilweise = 0; const einzelnNicht = [], ohneAnschrift = () => { const a = haus(); ['str', 'nr', 'plz', 'ort'].forEach((f) => delete a.personen[0][f]); return a; }, zuHaushaltVorbei = () => { if (F.seite() === 'haushalt') klick(w.querySelector('.aw-weiter')); };
for (const T of Object.values(tabellen)) for (const id of Object.keys(T.fragen || {})) {
  const q = T.fragen[id]; if (!q || q.art !== 'liste' || q.max !== 1 || !q.lies || !q.setz) continue; let da = false;
  for (const bau of [haus, ohneAnschrift]) for (const x of KONTEXTE) { if (da) break; try { T1 = eine(T, id, x); auf(bau()); zuHaushaltVorbei(); if (zeile(0) && leereFelder(zeile(0)).length) da = true; } catch (e) { /* braucht einen anderen Zusammenhang */ } }
  if (!da) { einzelnNicht.push(T.antrag + ' ' + id); continue; } einzeln++; const wo = T.antrag + ' ' + id + ' (einzeilig): ', a0 = JSON.stringify(akte);
  try {
    fuelle(leereFelder(zeile(0))[0], 0); const teil = antwortIn(0); if (!teil) continue; const s0 = F.seite(); klick(w.querySelector('.aw-weiter')); const steht = F.seite() === s0 && !!zeile(0); ck(wo + 'angefangen, „Weiter“: hält auf oder ist gespeichert', steht ? antwortIn(0) === teil && !!w.querySelector('.aw-meldung').textContent : zeilenDa(q, JSON.parse(gespeichert)) > 0, [steht, teil, steht ? antwortIn(0) : gespeichert.slice(0, 200)]);
    // Alles ausgefüllt, nur ein Pflichtfeld nicht (Name der Praxis, Straße …): Auch dann geht nichts verloren, weder mit „Weiter“ noch mit „Zurück“ (Fund 28.12.2026, Schwerbehindertenausweis)
    for (let aus = 0; aus < 4; aus++) for (const weg of ['Weiter', 'Zurück']) {
      auf(JSON.parse(a0)); zuHaushaltVorbei(); if (!zeile(0)) break; const frei = bisAufEins(0, 0, aus); if (!frei) continue; const hier = zahlIn(0); if (!hier) continue; teilweise++; if (weg === 'Weiter') klick(w.querySelector('.aw-weiter')); else F.zurueck(); const bleibt = weg === 'Weiter' && !!zeile(0);
      if (bleibt) { ck(wo + 'ohne „' + frei + '“, „Weiter“ hält auf: alles steht noch da', zahlIn(0) === hier, [hier, zahlIn(0)]); continue; }
      immer = true; auf(JSON.parse(gespeichert)); zuHaushaltVorbei(); ck(wo + 'ohne „' + frei + '“, ' + weg + ', neu geöffnet: nichts verloren', zahlIn(0) >= hier, [hier, zahlIn(0), antwortIn(0)]); immer = false;
    }
    if (!steht) continue; auf(JSON.parse(a0)); if (F.seite() === 'haushalt') klick(w.querySelector('.aw-weiter')); fuelle(leereFelder(zeile(0))[0], 0); F.zurueck(); auf(JSON.parse(gespeichert)); if (F.seite() === 'haushalt') klick(w.querySelector('.aw-weiter')); ck(wo + 'angefangen, Zurück, neu geöffnet: steht wieder da', antwortIn(0) === teil, [teil, antwortIn(0), F.seite()]);
  } catch (e) { ck(wo + 'ohne Absturz', false, e.stack.split('\n').slice(0, 3)); }
}
function zahlIn(i) { return antwortIn(i).split('|').filter(Boolean).length; }
function zeilenDa(q, a) { let best = 0; for (const x of KONTEXTE) { try { const v = q.lies({ a, privat: null, tag: TAG, land: 'BY', i: x.person == null ? null : x.person, p: x.person == null ? null : a.personen[x.person], x, form: '', name: 'Mira', namen: (j) => a.personen[j].vor }); if (Array.isArray(v)) best = Math.max(best, v.length); } catch (e) { /* anderer Zusammenhang */ } } return best; }
// „Formulare jetzt ansehen“ (src/formulare-seite.js): Antrag mit angefangener Zeile zählt als offen, mit vollständiger Zeile nicht
{ immer = false; global.Antragsfragen = F; const S = require(path.join(SRC, 'formulare-seite.js')), z = document.body.appendChild(document.createElement('div')); T1 = beispiel[0];
  const oeffneSeite = () => { z.textContent = ''; S.oeffnen(z, { ids: ['elterngeld'], moeglich: [], name: () => 'Elterngeld', tabelle: () => T1, hilfstabellen: [], umgebung: () => ({}), kiste: {}, fragen() {}, gilt: () => true, netz: 'aus' }); };
  const zeig = (teil) => { auf(JSON.parse(beispiel[1])); if (F.seite() === 'haushalt') klick(w.querySelector('.aw-weiter')); voll(0, 0); klick($$('.aw-plus').find((b) => /^\+ /.test(b.textContent))); if (teil) fuelle(leereFelder(zeile(1))[0], 1); else voll(1, 1); F.verlassen(); z.textContent = '';
    oeffneSeite(); return [...z.querySelectorAll('.fs-stand')].map((x) => x.textContent).join() + ' | ' + [...z.querySelectorAll('button')].map((b) => b.textContent).join(); };
  const teil = zeig(true), ganz = zeig(false); ck('Formulare-Seite: angefangene Zeile = Angabe offen, „Fehlendes ergänzen“', /Noch 1 Angabe offen/.test(teil) && /Fehlendes ergänzen \(1\)/.test(teil) && !/Alle Fragen beantwortet/.test(teil), teil); ck('Formulare-Seite, Gegenprobe: vollständige Zeilen = nichts offen', /Alle Fragen beantwortet/.test(ganz) && !/Fehlendes/.test(ganz), ganz);
  // „Formular ansehen“ und Speichern: Der Rechenteil kennt die angefangene Zeile nicht. Er darf den Antrag nicht für fertig halten, und die Frage steht auch am Formular als offen
  const FP = require(path.join(SRC, 'formulare-paket.js')), FA = require(path.join(SRC, 'formular-ansicht.js')); let nur = []; global.FormularePaket = Object.assign({}, FP, { rechnen: (o) => { nur.push(o.unbestaetigt); return { gesperrt: true, formulare: [], offen: [], spaeter: [] }; } }); const fertigGerechnet = () => new Promise((r) => setTimeout(r, 60));
  spaet = (async () => {
    for (const [teilweiseDa, soll] of [[true, 1], [false, 0]]) { nur = []; zeig(teilweiseDa); const entwurf = JSON.parse(gespeichert).fragenEntwurf;
      auf(JSON.parse(beispiel[1])); if (F.seite() === 'haushalt') klick(w.querySelector('.aw-weiter')); voll(0, 0); klick(w.querySelector('.aw-weiter')); const b = JSON.parse(gespeichert); b.fragenEntwurf = teilweiseDa ? entwurf : {}; auf(b); F.verlassen(); nur = []; oeffneSeite(); // eine Zeile gespeichert, die zweite nur angefangen
      const l = F.angefangene(T1), wo = teilweiseDa ? 'angefangene Zeile: ' : 'Gegenprobe vollständige Zeilen: '; ck(wo + 'zählt am Formular ' + soll, l.length === soll, l); await fertigGerechnet(); ck(wo + 'Formular ' + (soll ? 'nicht ' : '') + 'als fertig gerechnet', nur.length === 1 && nur[0] === !!soll, nur);
      const plan = FA.plan({ key: 'X', offen: l.map((x) => ({ x, felder: {} })), voll: [], felder: {}, widgets: [], hand: [], frage: (x) => F.eintragFuer(T1, x) }).filter((e) => e.art === 'frage' && !e.woanders); ck(wo + '„Fehlt noch“ am Formular', plan.length === soll && plan.every((e) => e.text && F.zeilen().some((y) => y.key === e.key && y.offen)), plan); }
    S.zuruecksetzen(); z.remove(); })(); }
spaet.catch((e) => ck('Formulare-Seite ohne Fehler', false, e.stack)).then(() => {
console.log('[liste-angefangen] ' + listen.length + ' Listenfragen, geprüft ' + (listen.length - nicht.length) + ', davon mit genau einem fehlenden Feld ' + mehrTeil + ' Wege, nicht erreichbar ' + nicht.length + (nicht.length ? ': ' + nicht.join(', ') : '') + ' · „Weiter“ hält auf bei: ' + [...new Set(haelt)].join(', '));
console.log('[liste-angefangen] einzeilige Listen: geprüft ' + einzeln + ', davon mit genau einem fehlenden Feld ' + teilweise + ' Wege, nicht erreichbar ' + einzelnNicht.length + (einzelnNicht.length ? ': ' + einzelnNicht.join(', ') : ''));
console.log(rot ? rot + ' von ' + n + ' Prüfungen rot' : 'OK [liste-angefangen] ' + n + ' Prüfungen'); process.exit(rot ? 1 : 0); });
