// Jobcenter-Antrag: zufällig umziehen und bedienen, Marke [aw-umzug-zufall] (vom Prüfer übernommen, 25.12.2026). Anschrift im Antrag, in der Akte oder durch einen anderen Antrag
// geändert, mit und ohne Merker, mit und ohne Antwort. Prüfregeln: Solange die Angaben zur Wohnung nicht gelten, steht kein alter Betrag in HA, KDU, VM oder Weiterbewilligung und
// nichts wird gespeichert; danach führt immer ein Weg zum fertigen Paket. Fester Startwert. Aufruf: node test/test-antragsweg-umzug-zufall.js [Läufe, Standard 40]
'use strict';
const path = require('path'), { JSDOM } = require('jsdom'), SRC = path.join(__dirname, '..', 'src');
const dom = new JSDOM('<!doctype html><html lang="de"><body><main id="w"></main></body></html>'); global.document = dom.window.document; global.window = dom.window; dom.window.scrollTo = () => {}; dom.window.Element.prototype.scrollIntoView = () => {};
const A = require(path.join(SRC, 'akte.js')), W = require(path.join(SRC, 'antragsweg.js')), N = require(path.join(SRC, 'akte-anlagen.js')), V = require(path.join(SRC, 'fragen', 'verzeichnis.js')), KIZ = require(path.join(SRC, 'fragen', 'kinderzuschlag.js')), { zufall } = require('./fragen-lauf.js');
const w = dom.window.document.getElementById('w'), TAG = '2027-01-15', LAEUFE = +(process.argv[2] || 40), knopf = (t) => [...w.querySelectorAll('button')].find((b) => b.textContent === t);
const klick = (e) => e.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })), setzt = (e, v) => { e.value = v; e.dispatchEvent(new dom.window.Event('input', { bubbles: true })); };
const funde = {}, melde = (s) => { funde[s] = (funde[s] || 0) + 1; };
let n = 0, fails = 0; const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [aw-umzug-zufall] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 500))); } };
const mensch = (rolle, vor, geb, mehr) => Object.assign({ rolle, vor, nach: 'Beispiel', geb, jn: {} }, mehr);
const akte = (mehr) => A.kennungen(Object.assign({ v: 1, zaehler: 0, autos: [], vermoegen: {}, personen: [mensch('ich', 'Mira', '04.05.1990', { str: 'Musterweg', nr: '4', plz: '91054', ort: 'Musterstadt', staat: 'deutsch', geburtsort: 'X', familienstand: 'ledig' }), mensch('kind', 'Leo', '14.03.2018')],
  wohnen: 'miete', pauschal: 'nein', grundmiete: '551', nebenkosten: '552', heizkosten: '553', pauschalmiete: '554', sonstigeKosten: 'nein', personenWohnung: '3', warmwasser: 'zentral' }, mehr));
const ctx = (a, saves) => ({ akte: a, speichern() {}, privat: null, speichernPrivat() {}, tag: () => TAG, vorgang: () => 'A', pdf: { lib: () => Promise.resolve({}), schrift: () => Promise.resolve({}), vordruck: (v) => { saves.push(v); return Promise.resolve(null); }, ausgeben() {} } });
const altImAntrag = (a) => ['HA', 'KDU', 'VM'].filter((v) => /55[1-4],00/.test(JSON.stringify(A.eintraege(a, v, 0, TAG)))).concat(/55[1-4],00/.test(JSON.stringify(N.eintraege(a, 'WBA', 0, TAG))) ? ['WBA'] : []);
const ORTE = [['Musterweg', '4', '91054', 'Musterstadt'], ['Neuallee', '9', '60311', 'Neustadt'], ['Ringstr.', '1a', '10115', 'Berlin'], ['Neuallee', '', '60311', 'Neustadt'], ['Musterweg', '4', '', 'Musterstadt']];
const UEBER = 'Weiß ich gerade nicht, ich trage es später selbst ein';
let gesperrt = 0, frei = 0;
for (let i = 0; i < LAEUFE; i++) {
  const z = zufall(i * 917 + 5), a = akte({ wohnen: z.aus(['miete', 'miete', 'eigentum', 'keine']), pauschal: z.aus(['ja', 'nein']), personenWohnung: z.aus(['3', '7', '']) }); if (z() < 0.4) { a.personen.push(mensch('partner', 'Ayse', '01.02.1988')); A.kennungen(a); }
  N.hauptAufraeumen(a); W.SEITEN.forEach((s) => A.bestaetige(a, s[0], TAG)); if (i % 3 === 0) { delete a.wohnungFuer; a.gesehen.wohnen = '[["p1","ich"]]'; } // Akte aus der Zeit ohne Merker
  a.wba = { stand: TAG, wohnungStimmt: 'ja', haushaltStimmt: 'ja' }; const saves = [], x = ctx(a, saves);
  try {
    W.oeffnen(w, x);
    for (let r = 0; r < 3; r++) {
      const o = z.aus(ORTE), weg = z();
      if (weg < 0.4) { W.gehe('adresse'); ['str', 'nr', 'plz', 'ort'].forEach((f, k) => { const e = w.querySelector(`[data-aw="${f}"]`); if (e) setzt(e, o[k]); }); if (z() < 0.5) klick(w.querySelector('.aw-weiter')); }
      else if (weg < 0.6) { a.personen[0].jn.keinWohnsitz = z.aus(['ja', 'nein']); W.oeffnen(w, x); }
      else { Object.assign(a.personen[0], { str: o[0], nr: o[1], plz: o[2], ort: o[3] }); if (z() < 0.4 && A.umzugOffen(a)) V.umzug(a, KIZ, z.aus(['ja', 'nein']), TAG, () => {}); W.oeffnen(w, x); }
      const gilt = A.wohnungGilt(a); if (!gilt) altImAntrag(a).forEach((v) => melde('alte Miete in ' + v));
      W.gehe('paket');
      if (!gilt) { gesperrt++; const vor = saves.length; klick(w.querySelector('.aw-unten .aw-weiter')); if (saves.length > vor) melde('gespeichert, obwohl die Wohnung offen ist'); const j = knopf('Jetzt ansehen'); if (!j) { melde('gesperrt ohne „Jetzt ansehen“'); break; } klick(j); }
      let k = 0;
      for (; k < 40 && W.seite() !== 'paket'; k++) {
        const s = W.seite(), u = knopf('Ja, andere Wohnung'); if (u) klick(z() < 0.5 ? u : knopf('Nein, nur anders geschrieben')); klick(w.querySelector('.aw-weiter'));
        if (W.seite() === s) { const t = knopf(UEBER); if (t) klick(t); else if (s === 'wohnen' && A.umzugOffen(a)) melde('Umzugsfrage kommt wieder'); else klick(knopf('Später')); }
      }
      if (k === 40) melde('kein Ende auf ' + W.seite());
      if (!A.wohnungGilt(a) || A.fehlende(a, TAG).some((q) => q.grund === 'umzug')) melde('nach dem Durchlauf noch gesperrt'); else frei++;
    }
  } catch (e) { melde('Absturz ' + e.stack.split('\n').slice(0, 2).join(' ')); }
}
ck('keine Verstöße in ' + LAEUFE + ' Läufen', !Object.keys(funde).length, funde); ck('Läufe prüfen wirklich etwas', gesperrt > LAEUFE / 2 && frei > LAEUFE, [gesperrt, frei]);

// Akte ohne Merker: einmal bestätigen, danach nie wieder; spätere Umzüge fallen auf
{ const a = akte(); W.SEITEN.forEach((s) => A.bestaetige(a, s[0], TAG)); delete a.wohnungFuer; W.oeffnen(w, ctx(a, [])); W.gehe('wohnen'); ck('ohne Merker: zu bestätigen, Beträge sichtbar, nichts eingetragen', !A.wohnungGilt(a) && /jetzigen Wohnung/.test(w.textContent) && !/bisherigen/.test(w.textContent) && w.querySelector('[data-aw="grundmiete"]').value === '551' && !altImAntrag(a).length);
  klick(w.querySelector('.aw-weiter')); ck('ohne Merker: nach „Weiter“ gültig', A.wohnungGilt(a) && altImAntrag(a).includes('KDU')); W.oeffnen(w, ctx(a, [])); ck('nur einmal gefragt', A.wohnungGilt(a)); Object.assign(a.personen[0], { str: 'Neuallee', nr: '9' }); ck('späterer Umzug fällt auf', A.umzugOffen(a)); }
{ const a = akte(); Object.assign(a.personen[0], { ort: '', plz: '' }); W.oeffnen(w, ctx(a, [])); W.gehe('wohnen'); klick(w.querySelector('.aw-weiter')); W.oeffnen(w, ctx(a, [])); ck('unvollständige Anschrift: auch nur einmal', A.wohnungGilt(a)); }
// Lücke auf der Seite: „Weiter“ bestätigt noch nicht
{ const neu = () => { const a = akte(); W.SEITEN.forEach((s) => A.bestaetige(a, s[0], TAG)); Object.assign(a.personen[0], { str: 'Neuallee', nr: '9' }); W.oeffnen(w, ctx(a, [])); W.gehe('wohnen'); klick(knopf('Ja, andere Wohnung')); setzt(w.querySelector('[data-aw="heizkosten"]'), ''); klick(w.querySelector('.aw-weiter')); return a; };
  let a = neu(); ck('Heizkosten fehlen: Seite bleibt, Angaben gelten noch nicht', W.seite() === 'wohnen' && !A.wohnungGilt(a) && !altImAntrag(a).length && /^Eine Angabe fehlt/.test(w.querySelector('.aw-meldung').textContent), w.querySelector('.aw-meldung').textContent);
  setzt(w.querySelector('[data-aw="heizkosten"]'), '70'); klick(w.querySelector('.aw-weiter')); ck('ergänzt: gilt', A.wohnungGilt(a) && A.bestaetigt(a, 'wohnen', TAG)); a = neu(); klick(knopf(UEBER)); ck('bewusst offen gelassen: gilt, Lücke bleibt genannt', A.wohnungGilt(a) && A.fehlende(a, TAG).some((q) => q.id === 'heizkosten')); }
// Neue Miete zuerst in der Sozialhilfe eingetragen
{ const a = akte(); W.SEITEN.forEach((s) => A.bestaetige(a, s[0], TAG)); Object.assign(a.personen[0], { str: 'Neuallee', nr: '9' }); V.umzug(a, KIZ, 'ja', TAG, () => {}); A.wohnungNeu(a, true, TAG); W.oeffnen(w, ctx(a, [])); W.gehe('wohnen'); ck('noch nichts geändert: „bisherige Wohnung“', /bisherigen Wohnung/.test(w.textContent));
  require(path.join(SRC, 'fragen', 'gemeinsam.js')).fragen.grundmiete.setz({ a, tag: TAG }, '777'); W.gehe('wohnen'); ck('neue Miete schon in einem anderen Antrag eingetragen: nicht mehr „bisherige Wohnung“', !/bisherigen Wohnung/.test(w.textContent) && /neuen Wohnung/.test(w.textContent) && w.querySelector('[data-aw="grundmiete"]').value === '777' && !A.wohnungGilt(a)); }
console.log(fails ? fails + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (aw-umzug-zufall)' : 'Antragsweg, zufällig umziehen: alle ' + n + ' Prüfungen bestanden');
process.exit(fails ? 1 : 0);
