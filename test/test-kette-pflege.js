// [kette-pflege] Ganzer Pflege-Ablauf am Stück in der fertigen Web-Version (dist) mit JSDOM, alle drei Fassungen:
// Pflegegrad selbst einschätzen (jede Frage über die Knöpfe, Zurück ohne Verlust, Ergebnis bleibt) → „Mit dem Gutachten vergleichen“ →
// Pflegebescheid mit Gutachten einlesen (Brief prüfen) → Abweichungen → Widerspruch (privat fristwahrend, Profi mit Begründung, durch Vertreter)
// → Frist merken, Kopieren, Drucken, Teilen. Drei Rollen: privat (SoLo voll und Start), Beraterin mit Profi-Lizenz (Testschlüssel nur im
// Speicher, test/profi-testlizenz.js), pflegender Angehöriger (SoLo Pflege & Rente, Sie-Form). Eingebaute Abweichungen: Pflegegrad zu niedrig,
// einzelne Module zu niedrig, Kriterium fehlt im Gutachten, telefonische Begutachtung; Gegenprobe ohne Abweichung (kein erfundener Grund).
// Funde Prozesstest 13.12.2026: [kette-pflege-ink] 4.11 bewertet → Haken gesetzt, kein „im Gutachten nicht angegeben“;
// [kette-pflege-kopf] Bescheiddatum, Pflegekasse, Versichertennummer im Schreiben; [kette-pflege-leer] nie leere Begründungsliste;
// [kette-pflege-summe] Modul-Punkte „berechnet aus den Einzelbewertungen“, abweichende Gesamtpunktzahl des Gutachtens genannt;
// [kette-pflege-summe-luecke] Satz zur Gesamtpunktzahl nur bei vollständigen, bestätigten Einzelbewertungen (Fable 13.12.2026);
// [kette-pflege-stille-luecke] Fehlerart „Rechnen mit stiller Lücke“ beim Einlesen und bei Handeingabe: kein Ergebnis, keine Gründe, fristwahrend;
// [kette-pflege-alt] keine alten (nicht mehr gefragten) Antworten als Abweichung.
// Lücke aus dem Mutationstest Abläufe (13.12.2026): [kette-pflege-rest] Kopf eines neuen Briefs ohne Pflegekasse/Versichertennummer/Datum: Reste des
// vorigen Briefs (gelb, noch nicht bestätigt) verschwinden, selbst eingetragene Werte bleiben und stehen im Schreiben (Start).
// Aufruf: node test/test-kette-pflege.js
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const P = require('../erweiterungen/pflege.js');
const W = require('../erweiterungen/widerspruch.js');
const PI = require('../erweiterungen/pflege-import.js');
const PA = (() => { global.Pflege = P; global.PflegeFragen = require('../erweiterungen/pflege-fragen.js'); return require('../erweiterungen/pflege-assistent.js'); })();
const T = require('./profi-testlizenz.js');
let fails = 0;
const check = (n, c, x) => { if (!c) { fails++; console.log('FAIL', n, x === undefined ? '' : String(x).slice(0, 1500)); } else console.log('ok  ', n); };
const DIST = path.join(__dirname, '..', 'dist');
const isoVor = (tage) => new Date(Date.now() - tage * 864e5).toISOString().slice(0, 10);
const deVor = (tage) => { const [y, m, d] = isoVor(tage).split('-'); return `${d}.${m}.${y}`; };
// Muster: Bescheid der Pflegekasse mit Gutachten (erfunden). Briefdatum vor 8 Tagen: Frist läuft noch.
const BRIEF = fs.readFileSync(path.join(__dirname, 'erweiterungen', 'muster', 'feste', 'pk-bescheid-gutachten-kette.txt'), 'utf8').replace(/\{BRIEFDATUM\}/g, deVor(8));
const TELEFON = BRIEF.replace('Anlage: Gutachten zur Feststellung der Pflegebedürftigkeit', 'Anlage: Gutachten zur Feststellung der Pflegebedürftigkeit\nDie Begutachtung wurde als telefonische Begutachtung (strukturiertes Telefoninterview) durchgeführt.');
// Gutachten wie gelesen; eigene Einschätzung: Module 1 und 4 höher (Pflegegrad 3), Harninkontinenz wie im Gutachten (4.11 gleich bewertet)
const GUT = PI.lies(BRIEF, P);
// Gleicher Bescheid ohne Kopfangaben (keine Pflegekasse mit Namen, keine Versichertennummer, kein Datum)
const OHNE_KOPF = BRIEF.replace(/^Versichertennummer .*\n/m, '').replace(/^Datum .*\n/m, '').replace(/Muster-Pflegekasse/g, 'Pflegekasse');
const EIGEN = Object.assign({}, GUT.stufen, { '1.3': 2, '1.4': 2, '4.1': 1, '4.2': 1, '4.3': 3, '4.5': 2, '4.8': 1, '4.9': 1, '4.13': 0 });
check('[kette-pflege-ink] Einlesen: 4.4.11 mit Hilfebedarf bewertet → Haken Harninkontinenz gesetzt; 4.4.12 „selbständig“ → kein Haken', GUT.stufen['4.11'] === 2 && GUT.inkontinenz.harn === true && GUT.stufen['4.12'] === 0 && GUT.inkontinenz.stuhl === false, JSON.stringify(GUT.inkontinenz));
{
  const ohne = PI.lies(BRIEF.replace(/4\.4\.11[^\n]*\n/, '').replace(/4\.4\.12[^\n]*\n/, ''), P);
  check('[kette-pflege-ink] Nicht gelesene Zeilen 4.4.11/4.4.12 setzen keinen Haken (nie aus einem nicht gelesenen Feld ableiten)', !ohne.inkontinenz.harn && !ohne.inkontinenz.stuhl && ohne.fehlend.includes('4.11'));
}
// Widerspruch.text: nie leere Liste (Profi ohne Punkte → fristwahrend)
{
  const t = W.text({ art: 'pflege', absender: {}, stelle: {}, bescheidDatum: isoVor(8), heute: isoVor(0), pflege: { pgBescheid: 2, pgZiel: 3, module: [{ modul: 1, name: 'Mobilität', gutachten: '5', eigen: '7,5' }] }, punkte: [], akteneinsicht: true });
  check('[kette-pflege-leer] Profi-Widerspruch ohne Punkte: keine Zeile „Folgende Kriterien …:“, keine Modul-Liste, fristwahrend', !/Folgende Kriterien/.test(t) && !/Zusammengefasst nach Modulen/.test(t) && !/Pflegegrad 3/.test(t) && /Die Begründung reiche ich nach\./.test(t), t);
  const t2 = W.text({ art: 'pflege', absender: {}, stelle: {}, bescheidDatum: isoVor(8), heute: isoVor(0), pflege: { pgBescheid: 2 }, punkte: ['  ', ''] });
  check('[kette-pflege-leer] Nur leere Punkte zählen nicht als Begründung', !/Folgende Kriterien/.test(t2) && /Die Begründung reiche ich nach\./.test(t2), t2);
}
// [kette-pflege-alt] Antworten, die nicht mehr gefragt werden, fallen aus der Eingabe
{
  const a = Object.assign(PA.neu(), { alterJahre: '80', vor: { 1: true, 2: true, 3: true, 4: true, 5: false, 6: true }, stufen: { '4.11': 3, '4.12': 2, '1.1': 2 }, inkontinenz: { harn: false, stuhl: false } });
  const g = PA.eingabe(a, null);
  check('[kette-pflege-alt] Inkontinenz später „Nein“: 4.11/4.12 nicht mehr in der Eingabe', g.stufen['4.11'] == null && g.stufen['4.12'] == null && g.stufen['1.1'] === 2);
  const b = Object.assign(PA.neu(), { alterJahre: '0', alterMonate: '10', vor: { 3: true, 4: true }, stufen: { '4.1': 3, '3.2': 3, '1.1': 2 }, inkontinenz: { harn: false, stuhl: false } });
  const gb = PA.eingabe(b, null);
  check('[kette-pflege-alt] Kind unter 18 Monaten: alte Antworten aus Bereich 1/4 fallen weg, Bereich 3 bleibt', gb.stufen['4.1'] == null && gb.stufen['1.1'] == null && gb.stufen['3.2'] === 3);
}
// [kette-pflege-vor-nein] Vorfrage „Nein“ = jede Bewertung des Bereichs „selbständig“ (0), nie leer: sonst sperrt die Gutachten-Prüfung nach
// „Höherstufung beantragen“ das Ergebnis wegen leerer Bewertungen (Sackgasse, CI 14.12.2026, e2e-pflege „#pf-vergleich“)
{
  const a = Object.assign(PA.neu(), { alterJahre: '84', vor: { 1: true, 2: false, 3: false, 4: true, 5: false, 6: false }, stufen: { '1.1': 2, '2.1': 3, '4.1': 2 }, inkontinenz: { harn: false, stuhl: false } });
  const g = PA.eingabe(a, 1), leer = P.KRITERIEN.filter((k) => !k.ink && k.m !== 1 && k.m !== 4 && g.stufen[k.id] == null);
  check('[kette-pflege-vor-nein] Bereiche 2, 3, 6 mit „Nein“: alle Bewertungen 0, alter Wert 2.1 fällt weg, Punkte unverändert', !leer.length && g.stufen['2.1'] === 0 && g.stufen['3.13'] === 0 && g.stufen['6.6'] === 0 && g.stufen['1.1'] === 2 && g.stufen['4.11'] == null && Object.keys(g.m5).length === 0 && P.rechne(g).gesamt === P.rechne(Object.assign({}, g, { stufen: { '1.1': 2, '4.1': 2 } })).gesamt, leer.map((k) => k.id));
  const b = Object.assign(PA.neu(), { alterJahre: '0', alterMonate: '10', vor: { 3: false, 4: false }, stufen: {}, inkontinenz: { harn: false, stuhl: false } });
  const gb = PA.eingabe(b, null);
  check('[kette-pflege-vor-nein] Kind unter 18 Monaten: nur Bereich 3 auf 0, Bereiche 1, 2, 4, 6 bleiben leer (zählen nicht)', gb.stufen['3.1'] === 0 && Object.keys(gb.stufen).every((id) => /^3\./.test(id)));
}

class FakeFile { constructor(parts, name) { this.parts = parts; this.name = name; } text() { return Promise.resolve(this.parts.join('')); } }
function app(datei, opt) {
  opt = opt || {};
  let html = fs.readFileSync(path.join(DIST, datei), 'utf8');
  if (opt.lizenz) html = opt.lizenz.html(html);
  const store = opt.store || {}, errors = [], aus = { kopiert: null, geteilt: null, gedruckt: 0 };
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      w.__SOLO_TEST__ = true;
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      w.print = () => { aus.gedruckt++; };
      Object.defineProperty(w, 'crypto', { value: T.webcrypto, configurable: true });
      w.TextEncoder = globalThis.TextEncoder; w.TextDecoder = globalThis.TextDecoder; w.File = FakeFile;
      Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: (t) => { aus.kopiert = t; return Promise.resolve(); } }, configurable: true });
      w.navigator.share = (o) => { aus.geteilt = o; return Promise.resolve(); };
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
    }
  });
  const w = dom.window, d = w.document;
  return { w, d, $: (id) => d.getElementById(id), errors, aus, store };
}
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const bis = async (fn, ms = 6000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) return false; await warte(25); } return true; };
const fire = (w, el, type) => el.dispatchEvent(new w.Event(type, { bubbles: true }));
const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

// Einschätzung über die Oberfläche beantworten. plan: { alter, monate, ink (0–3), bk (bool), m5 (Liste) }, stufen = Antwort je Kriterium
async function einschaetzen(A, stufen, plan) {
  const { w, $ } = A, box = () => $('pflegeAssist');
  const ant = Object.assign(PA.neu(), { alterJahre: String(plan.alter), alterMonate: plan.monate != null ? String(plan.monate) : '' });
  let schritte = 0, zurueckOk = null;
  for (let i = 0; i < 200; i++) {
    const s = PA.schritte(ant)[ant.pos];
    if (s.art === 'ergebnis') break;
    const b = box();
    if (s.art === 'alter') {
      b.querySelector('#pa-jahre').value = String(plan.alter); fire(w, b.querySelector('#pa-jahre'), 'input');
      if (plan.monate != null) b.querySelector('#pa-monate').value = String(plan.monate);
      b.querySelector('.es-weiter').click(); ant.pos++; schritte++; continue;
    }
    if (s.art === 'm5liste') {
      for (const id of plan.m5 || []) { const cb = b.querySelector(`input[data-m5="${id}"]`); cb.checked = true; fire(w, cb, 'change'); ant.m5Hilfe[id] = true; }
      b.querySelector('.es-weiter').click(); ant.pos++; schritte++; continue;
    }
    const knoepfe = [...b.querySelectorAll('.es-wahl .es-btn')];
    let i0;
    if (s.art === 'vor') { i0 = 0; ant.vor[s.m] = true; } else if (s.art === 'bk') { i0 = plan.bk ? 0 : 1; ant.bk = !!plan.bk; } else if (s.art === 'k4K') { i0 = 1; ant.k4K = false; } else if (s.art === 'ink') { i0 = plan.ink; ant.ink = i0; ant.inkontinenz = { harn: i0 === 1 || i0 === 3, stuhl: i0 === 2 || i0 === 3 }; } else if (s.art === 'm5') { i0 = 1; ant.m5Wahl[s.id] = 1; } else { i0 = stufen[s.id] != null ? stufen[s.id] : 0; ant.stufen[s.id] = i0; }
    if (!knoepfe[i0]) throw new Error('Kein Knopf ' + i0 + ' bei ' + JSON.stringify(s));
    knoepfe[i0].click(); ant.pos++; schritte++;
    // Zurück ohne Verlust: einmal mitten in Bereich 4 zurück, die gewählte Antwort ist markiert, dann weiter mit derselben Antwort
    if (zurueckOk == null && s.art === 'krit' && s.id === '4.3') {
      box().querySelector('.pa-zur').click();
      const an = [...box().querySelectorAll('.es-wahl .es-btn')].findIndex((x) => x.getAttribute('aria-pressed') === 'true');
      zurueckOk = an === i0 && /4 von 6/.test(txt(box().querySelector('.pa-wo')));
      box().querySelectorAll('.es-wahl .es-btn')[i0].click();
    }
  }
  return { schritte, zurueckOk };
}
const pgTitel = (A) => txt(A.$('pflegeAssist').querySelector('.pa-grad'));
// Brief über „Brief prüfen“ → Einfügen → Lesen → Ja einlesen
async function briefEinlesen(A, text) {
  const { $ } = A;
  $('elPaste').click(); $('elText').value = text; $('elLesen').click();
  await bis(() => $('elJa') && !$('elJa').closest('[hidden]'));
  $('elJa').click();
  await bis(() => $('pf-erg') && txt($('pf-erg')).length > 0);
  await warte(100);
}
// Restliche offene Stellen: 4.13 (im Muster ohne Kreuz) eintragen, Datum oben bestätigen, Bereich 5 bestätigen
function offeneStellen(A) {
  const { w, $, d } = A;
  const s = $('pf-4.13'); if (s && s.value === '') { s.value = '0'; fire(w, s, 'change'); }
  const ok = d.querySelector('#elErg .pp-datum-ok'); if (ok) ok.click();
  if ($('pf-erk-ok')) $('pf-erk-ok').click(); // „Werte stimmen“: gelesene Werte bestätigt
  const s2 = $('pf-4.13'); if (s2 && s2.value === '') { s2.value = '0'; fire(w, s2, 'change'); }
  if ($('pf-m5-ok')) $('pf-m5-ok').click();
}
const karten = (A) => [...A.$('pf-wid-liste').children].map((z) => z.dataset.id);

(async () => {
  const lic = await T.testLizenzen();
  const fassungen = [['sozialleistungslotse.html', 'voll'], ['solo-start.html', 'start'], ['solo-pflege.html', 'pflege']];
  for (const [datei, name] of fassungen) {
    const sie = name === 'pflege';
    // ================= Rolle 1: privat (SoLo voll/Start) bzw. pflegender Angehöriger (SoLo Pflege & Rente) =================
    const A = app(datei), { w, d, $ } = A;
    await warte(200);
    check(`[kette-pflege] ${name}: lädt ohne Skriptfehler`, A.errors.length === 0, A.errors.join('; '));
    if (sie) { $('goAngeh').click(); await warte(50); }
    $('goPflege').click(); await warte(50);
    const start = $('pu-schaetzen') || $('pu-schaetzen-knopf');
    check(`[kette-pflege] ${name}: Pflege → „Pflegegrad selbst einschätzen“ vorhanden`, !!start);
    start.click(); await warte(50);
    check(`[kette-pflege] ${name}: Einschätzung startet mit der Altersfrage`, !!$('pflegeAssist').querySelector('#pa-jahre'), txt($('pflegeAssist')).slice(0, 200));
    const e1 = await einschaetzen(A, EIGEN, { alter: 82, ink: 1, bk: false, m5: [] });
    const erwartet = P.rechne({ stufen: Object.fromEntries(Object.entries(EIGEN).filter(([k]) => k !== '4.12')), m5: { '5.16': 0 }, inkontinenz: { harn: true, stuhl: false }, alterJahre: '82' });
    check(`[kette-pflege] ${name}: alle Module beantwortet (${e1.schritte} Schritte), Zurück ohne Verlust`, e1.schritte > 50 && e1.zurueckOk === true, JSON.stringify(e1));
    check(`[kette-pflege] ${name}: Ergebnis „Wahrscheinlich Pflegegrad ${erwartet.pg}“ (${erwartet.gesamt} Punkte, pflege.js)`, erwartet.pg === 3 && new RegExp(`Pflegegrad ${erwartet.pg}$`).test(pgTitel(A)) && txt($('pflegeAssist')).includes(String(erwartet.gesamt).replace('.', ',') + ' von 100'), pgTitel(A));
    check(`[kette-pflege] ${name}: Sie-Form in SoLo Pflege & Rente, Du-Form sonst`, sie ? !/\bdeine?\b|\bdu\b/i.test(txt($('pflegeAssist').querySelector('.pa-hinweis')) + txt($('pflegeAssist').querySelector('.pa-links'))) : true, txt($('pflegeAssist')).slice(0, 400));
    // Ergebnis bleibt: Seite neu laden (gleicher Speicher), Einschätzung öffnen → Ergebnis direkt
    {
      const B = app(datei, { store: A.store }); await warte(200);
      if (sie) { B.$('goAngeh').click(); await warte(30); }
      B.$('goPflege').click(); await warte(30);
      const st = B.d.getElementById('pu-schaetzen') || B.d.getElementById('pu-schaetzen-knopf');
      if (st) st.click(); await warte(50);
      const t0 = txt(B.$('pflegeAssist')) + txt(B.d.getElementById('puInhalt'));
      check(`[kette-pflege] ${name}: Ergebnis bleibt nach Neuladen (gespeichert auf dem Gerät)`, /Pflegegrad 3/.test(t0), t0.slice(0, 300));
    }
    // Übernehmen: „Mit dem Gutachten vergleichen“ öffnet die Gutachten-Prüfung mit der eigenen Einschätzung
    const gk = $('pflegeAssist').querySelector('.pa-k-gutachten');
    check(`[kette-pflege] ${name}: Kachel „Mit dem Gutachten vergleichen“`, !!gk);
    gk.click(); await warte(80);
    check(`[kette-pflege] ${name}: eigene Einschätzung oben in der Gutachten-Prüfung (Pflegegrad 3)`, /Pflegegrad 3/.test(txt($('pf-eigen-oben'))), txt($('pf-eigen-oben')));
    // Bescheid mit Gutachten einlesen
    await briefEinlesen(A, BRIEF);
    check(`[kette-pflege-kopf] ${name}: Datum, Pflegekasse und Versichertennummer aus dem Brief eingetragen`, $('pf-datum').value === isoVor(8) && $('pf-kasse').value === 'Muster-Pflegekasse' && $('pf-vnr').value === 'X999999999', [$('pf-datum').value, $('pf-kasse').value, $('pf-vnr').value].join('|'));
    check(`[kette-pflege-ink] ${name}: Haken Harninkontinenz gesetzt (4.4.11 im Gutachten bewertet)`, $('pf-harn').checked === true && $('pf-4.11').value === '2');
    check(`[kette-pflege] ${name}: Pflegegrad aus dem Bescheid gelesen (2)`, $('pf-pgb').value === '2');
    check(`[kette-pflege] ${name}: fehlendes Kriterium (4.13) wird genannt, kein Ergebnis mit Lücke`, /4\.13/.test(txt($('pf-erg'))) && !/Ergebnis: das sagt das Gutachten/.test(txt($('pf-erg'))), txt($('pf-erg')).slice(0, 300));
    offeneStellen(A); await warte(80);
    const erg = txt($('pf-erg'));
    check(`[kette-pflege] ${name}: Ergebnis Gutachten Pflegegrad 2, Vergleich zeigt Module 1 und 4 niedriger`, /Pflegegrad 2/.test(erg) && /In 2 von 6 Bereichen/.test(erg) && d.querySelectorAll('#pf-vgl tr.pv-mehr[data-m]').length === 2, erg.slice(0, 600));
    check(`[kette-pflege-summe] ${name}: abweichende Gesamtpunktzahl des Gutachtens (38,75) wird genannt`, /Im Gutachten steht als Gesamtpunktzahl: 38,75/.test(erg));
    const ids = karten(A);
    check(`[kette-pflege-ink] ${name}: keine Karte „Harninkontinenz … nicht angegeben“, genau die 8 abweichenden Kriterien`, !ids.some((x) => /^ink-/.test(x)) && ids.sort().join() === ['1.3', '1.4', '4.1', '4.2', '4.3', '4.5', '4.8', '4.9'].sort().join() && !/nicht angegeben/.test(txt($('pf-wid-liste'))), ids.join());
    // [kette-pflege-stuhl] Haken „Stuhl: inkontinent oder Stoma“ (pf-stuhl): 4.12 zählt nur mit Haken (pflege.js, Anlage 1 zu § 15 SGB XI).
    // Fehlerart „Haken ohne Wirkung“ und Gegenprobe „kein erfundener Grund“ (eigene Einschätzung ohne Stuhlinkontinenz → keine Karte).
    {
      // Erklärung des Gutachtens (pf-erkl): Zeile zu 4.12 mit Punkten; ohne Haken „Zählt hier nicht … → 0 Punkte“
      const z412 = () => { const t = txt($('pf-erkl')), i = t.indexOf('Bei Stuhlinkontinenz sauber machen, Stoma versorgen'); if (i < 0) return ''; const p = (t.slice(Math.max(0, i - 14), i).match(/(\d+) Punkte?$/) || [])[1], rest = t.slice(i); const m = rest.slice(10).search(/\d+ Punkte?/); return 'Punkte ' + p + ': ' + (m < 0 ? rest : rest.slice(0, m + 10)); };
      const m4 = () => txt(d.querySelector('#pf-vgl tr[data-m="4"]'));
      const s412 = $('pf-4.12');
      check(`[kette-pflege-stuhl] ${name}: Kriterium 4.12 im Gutachten-Formular`, !!s412);
      if (s412) {
        const alt412 = s412.value, vorher = m4();
        s412.value = '3'; fire(w, s412, 'change'); await warte(40);
        const ohne = m4(), eOhne = z412();
        check(`[kette-pflege-stuhl] ${name}: ohne Haken zählt 4.12 nicht („Zählt hier nicht“, 0 Punkte, Bereich 4 unverändert)`, ohne === vorher && /Zählt hier nicht/.test(eOhne) && /^Punkte 0:/.test(eOhne), [vorher, ohne, eOhne]);
        $('pf-stuhl').checked = true; fire(w, $('pf-stuhl'), 'change'); await warte(40);
        const eMit = z412();
        check(`[kette-pflege-stuhl] ${name}: mit Haken zählt 4.12 (Punkte > 0), keine Karte „Stuhlinkontinenz“`, !/Zählt hier nicht/.test(eMit) && /^Punkte [1-9]\d*:/.test(eMit) && !karten(A).includes('ink-stuhl'), [eMit, karten(A).join()]);
        $('pf-stuhl').checked = false; fire(w, $('pf-stuhl'), 'change'); s412.value = alt412; fire(w, s412, 'change'); await warte(40);
        check(`[kette-pflege-stuhl] ${name}: Haken und 4.12 zurück: wie vorher`, m4() === vorher && karten(A).sort().join() === ids.slice().sort().join(), m4());
      }
    }
    // Widerspruch privat: fristwahrend, Kopf vollständig
    $('pf-art-w').checked = true; fire(w, $('pf-art-w'), 'change');
    // Absender (pf-name, pf-anschrift, pf-ort) oben im Schreiben, in dieser Reihenfolge (Fehlerart „Absender fehlt oder vertauscht“)
    $('pf-name').value = 'Erika Beispiel'; $('pf-anschrift').value = 'Lindenweg 3'; $('pf-ort').value = '90419 Nürnberg';
    $('pf-wid-mach').click(); await warte(30);
    const tw = $('pf-wid-text').value;
    check(`[kette-pflege-kopf] ${name}: Schreiben mit „vom ${deVor(8)}“, Pflegekasse und Versichertennummer, ohne Platzhalter „…“/[Stelle`, tw.includes('vom ' + deVor(8)) && tw.includes('Muster-Pflegekasse') && tw.includes('Versichertennummer: X999999999') && !/vom …|\[Stelle/.test(tw), tw);
    check(`[kette-pflege-kopf] ${name}: Absender oben: Name, Straße, PLZ und Ort`, /^Erika Beispiel\nLindenweg 3\n90419 Nürnberg\n/.test(tw), tw.slice(0, 120));
    check(`[kette-pflege] ${name}: privat nur fristwahrend (keine Begründung, kein Ziel-Pflegegrad)`, /Die Begründung reiche ich nach\./.test(tw) && !/Folgende Kriterien|Pflegegrad 3|nicht angegeben/.test(tw), tw);
    check(`[kette-pflege] ${name}: Frist „Widerspruch bis …“ beim Schreiben`, /Widerspruch bis \d\d\.\d\d\.\d{4}/.test(txt($('pf-frist'))), txt($('pf-frist')));
    // Liste für die Beratung (privat): Kriterien mit Gutachten und eigener Angabe
    if ($('pf-ber-mach') && !$('pf-ber-mach').hidden) {
      $('pf-ber-mach').click(); check(`[kette-pflege] ${name}: Liste für die Beratung mit den 8 Kriterien`, (($('pf-ber-text').value.match(/^\s*\d+\./gm)) || []).length >= 8 || /1\.3 Umsetzen/.test($('pf-ber-text').value), $('pf-ber-text').value.slice(0, 400));
      A.aus.kopiert = null; $('pf-ber-copy').click(); await bis(() => A.aus.kopiert != null, 1500);
      check(`[kette-pflege] ${name}: „Text kopieren“ (Liste für die Beratung) übernimmt genau die Liste`, A.aus.kopiert === $('pf-ber-text').value && A.aus.kopiert.length > 50);
    } else check(`[kette-pflege] ${name}: Knopf „Liste für die Beratung“ (privat)`, false);
    // Frist merken
    const merk = ($('pf-merken') && $('pf-merken').querySelector('button')) || [...d.querySelectorAll('#elErg button')].find((b) => /Frist merken|merken/i.test(b.textContent));
    check(`[kette-pflege] ${name}: Knopf „Frist merken“`, !!merk);
    if (merk) { if (process.env.DBG) console.log('MERK', merk.id, merk.outerHTML.slice(0,200)); merk.click(); await warte(100); if (process.env.DBG) console.log('STORE', Object.keys(A.store), txt(merk.parentElement).slice(-300)); check(`[kette-pflege] ${name}: Frist gemerkt (Fristenliste)`, /pk|Pflegekasse/i.test(A.store['lotse.fristliste'] || '') || /gemerkt|Gemerkt|Im Ordner/i.test(txt(merk.parentElement)), (A.store['lotse.fristliste'] || '').slice(0, 200) + ' | ' + txt(merk.parentElement)); }
    // Kopieren, Drucken, Teilen
    $('pf-wid-copy').click(); await bis(() => A.aus.kopiert != null, 1500);
    check(`[kette-pflege] ${name}: Kopieren übernimmt genau das Schreiben`, A.aus.kopiert === tw);
    const ausBox = $('pf-wid-copy').parentElement.parentElement.querySelector('.schreiben-aus') || d.querySelector('.schreiben-aus:not([hidden])');
    const druck = ausBox && ausBox.querySelector('[data-aus="drucken"]');
    if (druck) { druck.click(); check(`[kette-pflege] ${name}: Drucken druckt nur das Schreiben`, A.aus.gedruckt === 1 && $('druckBrief').textContent === tw); } else check(`[kette-pflege] ${name}: Knopf Drucken`, false);
    const teil = ausBox && [...ausBox.querySelectorAll('button')].find((b) => b.getAttribute('data-t') === 'f.share');
    if (teil) { teil.click(); await warte(20); check(`[kette-pflege] ${name}: Teilen gibt das Schreiben weiter`, A.aus.geteilt && A.aus.geteilt.text === tw); } else check(`[kette-pflege] ${name}: Knopf Teilen`, false);
    // Vertretung (Vollmacht/Betreuung)
    $('pf-wer-v').checked = true; fire(w, $('pf-wer-v'), 'change'); $('pf-gepflegt').value = 'Gisela Beispiel'; $('pf-name').value = 'Thomas Beispiel';
    $('pf-wid-mach').click();
    const tv = $('pf-wid-text').value;
    check(`[kette-pflege] ${name}: Vertretung: „Versicherte Person“, „im Namen“, Anlage Vollmacht, Unterschrift „für …“, Hinweis Vollmacht`, /Versicherte Person: Gisela Beispiel/.test(tv) && /im Namen/.test(tv) && /Anlage: Kopie der Vollmacht/.test(tv) && /für Gisela Beispiel/.test(tv) && /Vollmacht/.test(txt($('pf-frist'))), tv);
    $('pf-wer-s').checked = true; fire(w, $('pf-wer-s'), 'change');
    // Privat versichert: kein Widerspruch, kein Frist-merken
    $('pf-vers-p').checked = true; fire(w, $('pf-vers-p'), 'change');
    check(`[kette-pflege] ${name}: private Pflegeversicherung: kein Widerspruchs-Knopf, Hinweis Sozialgericht`, $('pf-wid-mach').hidden && /Sozialgericht/.test(txt($('pf-vorbei'))), txt($('pf-vorbei')));
    $('pf-vers-g').checked = true; fire(w, $('pf-vers-g'), 'change');
    check(`[kette-pflege] ${name}: zurück auf gesetzlich: Widerspruch wieder möglich`, !$('pf-wid-mach').hidden);
    // Höherstufung statt Widerspruch: keine Frist
    $('pf-art-h').checked = true; fire(w, $('pf-art-h'), 'change'); $('pf-wid-mach').click();
    check(`[kette-pflege] ${name}: Höherstufung: Antrag ohne Frist, keine Begründung (privat)`, /Antrag auf Höherstufung/.test($('pf-wid-text').value) && /Keine Frist/.test(txt($('pf-frist'))) && !/Folgendes hat sich verändert/.test($('pf-wid-text').value), $('pf-wid-text').value);
    $('pf-art-w').checked = true; fire(w, $('pf-art-w'), 'change');
    check(`[p4-pflege] ${name}: Wechsel der Art: Antrag auf Höherstufung und sein Fristtext sind weg`, $('pf-wid-text').hidden && !$('pf-wid-text').value && !/Keine Frist/.test(txt($('pf-frist'))), $('pf-wid-text').value.slice(0, 200));
    $('pf-wid-mach').click();
    // Große Schrift: Schalter in den Einstellungen setzt eine Klasse, Inhalte bleiben
    {
      const gross = d.getElementById('fontBig') || d.getElementById('grossSchrift') || d.querySelector('[data-schrift="gross"], #schriftGross, input[id*="chrift"]');
      if (gross) { gross.click(); fire(w, gross, 'change'); }
      check(`[kette-pflege] ${name}: große Schrift ändert nichts am Schreiben`, $('pf-wid-text').value.length > 0 && A.errors.length === 0, A.errors.join('; '));
    }
    // Telefonische Begutachtung: gleiche Auswertung, kein „Termin“-Hinweis, Frist bleibt
    await briefEinlesen(A, TELEFON); offeneStellen(A); await warte(60);
    check(`[kette-pflege] ${name}: Gutachten nach telefonischer Begutachtung: Ergebnis wie oben, Frist, kein Terminhinweis`, /Pflegegrad 2/.test(txt($('pf-erg'))) && !d.querySelector('#elErg .pp-pk-telefon') && /Widerspruch bis/.test(txt($('elErg'))), txt($('elErg')).slice(0, 300));
    check(`[kette-pflege] ${name}: keine Skriptfehler im Ablauf`, A.errors.length === 0, A.errors.join('; '));

    // ================= Gegenprobe: eigene Einschätzung = Gutachten → kein erfundener Grund =================
    {
      const G = app(datei); await warte(200);
      if (sie) { G.$('goAngeh').click(); await warte(30); }
      G.$('goPflege').click(); await warte(30); (G.$('pu-schaetzen') || G.$('pu-schaetzen-knopf')).click(); await warte(30);
      await einschaetzen(G, Object.assign({}, GUT.stufen, { '4.13': 0 }), { alter: 82, ink: 3, bk: false, m5: [] });
      G.$('pflegeAssist').querySelector('.pa-k-gutachten').click(); await warte(60);
      await briefEinlesen(G, BRIEF); offeneStellen(G); await warte(60);
      check(`[kette-pflege-ink] ${name}: Gegenprobe gleiche Einschätzung: keine Karte, „Bei keiner Frage …“`, karten(G).length === 0 && /Bei keiner Frage ist das Gutachten niedriger/.test(txt(G.$('pf-ab-info'))), karten(G).join() + ' | ' + txt(G.$('pf-ab-info')));
      G.$('pf-wid-mach').click();
      check(`[kette-pflege-ink] ${name}: Gegenprobe: Schreiben ohne Grund (fristwahrend), kein „nicht angegeben“`, /Die Begründung reiche ich nach\./.test(G.$('pf-wid-text').value) && !/nicht angegeben|Folgende Kriterien/.test(G.$('pf-wid-text').value), G.$('pf-wid-text').value);
    }
    // ================= [kette-pflege-rest] Kopf aus einem früheren Brief (nur die ausgelieferte Fassung Start, Entscheidung David 13.12.2026) =================
    if (name === 'start') {
      const R = app(datei); await warte(200);
      if (sie) { R.$('goAngeh').click(); await warte(30); }
      R.$('goPflege').click(); await warte(30);
      const kopf = () => [R.$('pf-kasse').value, R.$('pf-vnr').value, R.$('pf-datum').value].join('|');
      await briefEinlesen(R, BRIEF);
      check(`[kette-pflege-rest] ${name}: erster Brief: Pflegekasse, Versichertennummer, Datum eingetragen`, kopf() === ['Muster-Pflegekasse', 'X999999999', isoVor(8)].join('|'), kopf());
      await briefEinlesen(R, OHNE_KOPF);
      check(`[kette-pflege-rest] ${name}: neuer Brief ohne Kopfangaben: nichts vom vorigen Brief bleibt stehen (Felder leer)`, kopf() === '||', kopf());
      for (const [id, v] of [['pf-kasse', 'AOK Testland'], ['pf-vnr', 'A123456789'], ['pf-datum', isoVor(10)]]) { R.$(id).value = v; fire(R.w, R.$(id), 'input'); fire(R.w, R.$(id), 'change'); }
      await briefEinlesen(R, OHNE_KOPF);
      // Datum gehört zum Brief: ein neuer Brief ohne Datum leert es immer und bittet um Eintrag (nie ein Datum eines anderen Briefs)
      check(`[kette-pflege-rest] ${name}: selbst eingetragene Pflegekasse und Nummer bleiben beim Einlesen eines Briefs ohne diese Angaben; Datum leer`, kopf() === ['AOK Testland', 'A123456789', ''].join('|'), kopf());
      R.$('pf-datum').value = isoVor(10); fire(R.w, R.$('pf-datum'), 'input'); fire(R.w, R.$('pf-datum'), 'change');
      offeneStellen(R); await warte(40);
      R.$('pf-art-w').checked = true; fire(R.w, R.$('pf-art-w'), 'change'); R.$('pf-wid-mach').click();
      const tr = R.$('pf-wid-text').value;
      check(`[kette-pflege-rest] ${name}: Schreiben mit der eigenen Pflegekasse und Nummer, nichts vom ersten Brief`, tr.includes('AOK Testland') && tr.includes('Versichertennummer: A123456789') && !tr.includes('X999999999') && !tr.includes('Muster-Pflegekasse'), tr.slice(0, 600));
      await briefEinlesen(R, BRIEF);
      check(`[kette-pflege-rest] ${name}: Brief mit Kopfangaben trägt seine Werte ein`, kopf() === ['Muster-Pflegekasse', 'X999999999', isoVor(8)].join('|'), kopf());
      check(`[kette-pflege-rest] ${name}: keine Skriptfehler`, R.errors.length === 0, R.errors.join('; '));
    }
    // ================= Kinder unter 18 Monaten und Sonderregel Pflegegrad 5 (nur einmal in der Vollversion, Rechnung gleich in allen) =================
    if (name === 'voll' || name === 'pflege') {
      const K = app(datei); await warte(200);
      if (sie) { K.$('goAngeh').click(); await warte(30); }
      K.$('goPflege').click(); await warte(30); (K.$('pu-schaetzen') || K.$('pu-schaetzen-knopf')).click(); await warte(30);
      const ek = await einschaetzen(K, { '3.2': 3, '3.10': 3 }, { alter: 0, monate: 10, ink: 0, bk: true, m5: [] });
      const tk = txt(K.$('pflegeAssist'));
      check(`[kette-pflege] ${name}: Kind 10 Monate: keine Fragen zu Bereich 1, 2, 6; Sonderregel Pflegegrad 5 (Grenze 70 Punkte)`, ek.schritte < 40 && /Pflegegrad 5$/.test(pgTitel(K)) && /70 Punkten/.test(tk), pgTitel(K) + ' | ' + ek.schritte);
      // Zurück ohne Verlust vom Ergebnis: „Antworten ändern“ → letzte Frage mit markierter Antwort
      K.$('pflegeAssist').querySelector('.pa-aendern').click();
      check(`[kette-pflege] ${name}: „Antworten ändern“ führt zur letzten Frage, Antwort markiert`, !!K.$('pflegeAssist').querySelector('.es-btn[aria-pressed="true"]'));
    }

    // ================= Rolle 2: Beraterin mit Profi-Lizenz (nicht in SoLo Pflege & Rente: kein Beratungsmodus) =================
    if (!sie) {
      const B = app(datei, { lizenz: lic }); await warte(200);
      B.d.querySelector('#appnav [data-ansicht="einst"]').click(); await warte(30);
      B.$('plCode').value = lic.gueltig; B.$('plEinlesen').click();
      await bis(() => /Gültig/.test(txt(B.$('plStatus'))), 3000);
      await bis(() => B.w.SoloProfi.frei(), 3000); B.w.__solo.beratung(true); // Beratungsmodus erst mit gültiger Lizenz (13.12.2026)
      check(`[kette-pflege] ${name}: Profi-Lizenz (Test) gültig`, /Gültig/.test(txt(B.$('plStatus'))), txt(B.$('plStatus')));
      B.d.querySelector('#appnav [data-ansicht="start"]').click(); await warte(30);
      B.$('goPflege').click(); await warte(30); (B.$('pu-schaetzen') || B.$('pu-schaetzen-knopf')).click(); await warte(30);
      await einschaetzen(B, EIGEN, { alter: 82, ink: 1, bk: false, m5: [] });
      B.$('pflegeAssist').querySelector('.pa-k-gutachten').click(); await warte(60);
      await briefEinlesen(B, BRIEF); offeneStellen(B); await warte(60);
      B.$('pf-wid-mach').click();
      const tp = B.$('pf-wid-text').value;
      const punkte = (tp.match(/^\d+\. /gm) || []).length;
      check(`[kette-pflege] ${name} Profi: Begründung mit 8 Kriterien, Ziel Pflegegrad 3, Akteneinsicht, Kopf vollständig`, punkte === 8 && /Folgende Kriterien sind im Gutachten zu niedrig bewertet:\n\n1\. /.test(tp) && /Ich beantrage die Feststellung von Pflegegrad 3/.test(tp) && /Akteneinsicht/.test(tp) && tp.includes('vom ' + deVor(8)) && tp.includes('X999999999'), tp);
      if (name === 'start') check(`[kette-pflege-antrag] ${name} Profi: Pflege-Widerspruch beantragt erneute Begutachtung, nicht „in richtiger Höhe nachzuzahlen“ (Lücke Mutationstest 13.12.2026)`, tp.includes('Ich bitte um eine erneute Begutachtung') && !/nachzuzahlen|zurückzunehmen/.test(tp), tp.slice(-700));
      check(`[kette-pflege-ink] ${name} Profi: kein erfundener Grund (Harninkontinenz „nicht angegeben“)`, !/nicht angegeben|Harninkontinenz \(oder/.test(tp), tp);
      if (process.env.DBG) console.log('TP', tp.slice(-900));
      check(`[kette-pflege-summe] ${name} Profi: Modul-Punkte „berechnet aus den Einzelbewertungen“, Gesamtpunktzahl 38,75 vs. 45 genannt`, /berechnet aus den Einzelbewertungen im Gutachten/.test(tp) && /Modul 1 \(Mobilität\): 5 \/ 7,5/.test(tp) && /Gesamtpunktzahl von 38,75 angegeben\. Rechne ich die Einzelbewertungen des Gutachtens nach den Anlagen 1 und 2 zu § 15 SGB XI zusammen, komme ich auf 45 Punkte\. Ich bitte, die Berechnung zu prüfen und mir zu erläutern\./.test(tp) && !/ergeben sich nach Anlage 2/.test(tp), tp);
      // [kette-pflege-summe-luecke] Fable-Rechtsprüfung 13.12.2026 (Fehlerart „erfundener Grund“): Ist eine Einzelbewertung des Gutachtens leer
      // (lückenhaft gelesen oder gelöscht), steht der Satz zur Gesamtpunktzahl nicht im Schreiben; wieder vollständig → Satz wieder da.
      {
        const f = B.$('pf-1.1'), alt = f.value; f.value = ''; fire(B.w, f, 'change'); await warte(30);
        B.$('pf-wid-mach').click();
        const tlk = B.$('pf-wid-text').value;
        check(`[kette-pflege-summe-luecke] ${name} Profi: lückenhafte Einzelbewertungen → kein Satz zur Gesamtpunktzahl`, !/Gesamtpunktzahl von/.test(tlk) && !/komme ich auf/.test(tlk), tlk.slice(-900));
        // [kette-pflege-stille-luecke] Fund C (dritte Prüfrunde 13.12.2026): nie mit stiller Lücke rechnen – keine Modultabelle, keine Kriterien,
        // fristwahrend mit „Bitte vollständig eintragen“ (Einlesen)
        check(`[kette-pflege-stille-luecke] ${name} Profi, Einlesen mit Lücke: keine Modultabelle, keine Gründe, fristwahrend, „Bitte vollständig eintragen“`, !/Zusammengefasst nach Modulen/.test(tlk) && !/Folgende Kriterien/.test(tlk) && /Die Begründung reiche ich nach\./.test(tlk) && /Bitte vollständig eintragen/.test(txt(B.$('pf-frist'))), tlk.slice(-900) + ' | ' + txt(B.$('pf-frist')));
        f.value = alt; fire(B.w, f, 'change'); await warte(30);
        B.$('pf-wid-mach').click();
        check(`[kette-pflege-summe-luecke] ${name} Profi: wieder vollständig → Satz zur Gesamtpunktzahl wieder da`, /komme ich auf 45 Punkte/.test(B.$('pf-wid-text').value), B.$('pf-wid-text').value.slice(-900));
      }
      // [kette-pflege-stille-luecke] Handeingabe (ohne Brief): nur drei Bewertungen eingetragen → kein Ergebnis, „Es fehlen noch Bewertungen“,
      // keine Karten (auch keine Inkontinenz-Karte „nicht angegeben“), Schreiben fristwahrend
      {
        const H = app(datei, { lizenz: lic }); await warte(200);
        H.d.querySelector('#appnav [data-ansicht="einst"]').click(); await warte(30);
        H.$('plCode').value = lic.gueltig; H.$('plEinlesen').click();
        await bis(() => H.w.SoloProfi.frei(), 3000); H.w.__solo.beratung(true);
        H.d.querySelector('#appnav [data-ansicht="start"]').click(); await warte(30);
        H.$('goPflege').click(); await warte(30); (H.$('pu-schaetzen') || H.$('pu-schaetzen-knopf')).click(); await warte(30);
        await einschaetzen(H, EIGEN, { alter: 82, ink: 1, bk: false, m5: [] });
        H.$('pflegeAssist').querySelector('.pa-k-gutachten').click(); await warte(60);
        for (const [id, v] of [['1.3', '1'], ['4.1', '0'], ['4.3', '1']]) { const sl = H.$('pf-' + id); sl.value = v; fire(H.w, sl, 'change'); }
        if (H.$('pf-pgb')) { H.$('pf-pgb').value = '2'; fire(H.w, H.$('pf-pgb'), 'change'); }
        if (H.$('pf-datum')) { H.$('pf-datum').value = isoVor(5); fire(H.w, H.$('pf-datum'), 'input'); }
        await warte(80);
        const eh = txt(H.$('pf-erg'));
        check(`[kette-pflege-stille-luecke] ${name} Profi, Handeingabe lückenhaft: kein Ergebnis „0 von 100 Punkten“, sondern „Es fehlen noch Bewertungen“`, /Es fehlen noch Bewertungen/.test(eh) && !/von 100 Punkten/.test(eh), eh.slice(0, 300));
        check(`[kette-pflege-stille-luecke] ${name} Profi, Handeingabe lückenhaft: keine Karten (keine Inkontinenz „nicht angegeben“)`, karten(H).length === 0, karten(H).join(','));
        H.$('pf-wid-mach').click(); await warte(30);
        const th = H.$('pf-wid-text').value;
        check(`[kette-pflege-stille-luecke] ${name} Profi, Handeingabe lückenhaft: Schreiben fristwahrend ohne Modultabelle und ohne „nicht angegeben“`, /Die Begründung reiche ich nach\./.test(th) && !/Zusammengefasst nach Modulen/.test(th) && !/nicht angegeben/.test(th) && /Bitte vollständig eintragen/.test(txt(H.$('pf-frist'))), th.slice(-700));
        check(`[kette-pflege-stille-luecke] ${name} Profi, Handeingabe: keine Skriptfehler`, H.errors.length === 0, H.errors.join('; '));
      }
      // Alle Karten abwählen → nie leere Liste, fristwahrend
      B.d.querySelectorAll('#pf-wid-liste .pw-mit').forEach((c) => { c.checked = false; fire(B.w, c, 'change'); });
      B.$('pf-wid-mach').click();
      const tl = B.$('pf-wid-text').value;
      check(`[kette-pflege-leer] ${name} Profi: ohne gewählte Kriterien keine leere Liste, sondern fristwahrend mit Hinweis`, !/Folgende Kriterien/.test(tl) && /Die Begründung reiche ich nach\./.test(tl) && /noch keine Begründung/.test(txt(B.$('pf-frist'))), tl + ' | ' + txt(B.$('pf-frist')));
      // Eine Karte mit Alltagsbeschreibung
      const z = B.d.querySelector('#pf-wid-liste [data-id="1.3"]'); z.querySelector('.pw-mit').checked = true; z.querySelector('textarea').value = 'Sie kommt allein nicht vom Bett in den Rollstuhl.';
      B.$('pf-wid-mach').click();
      check(`[kette-pflege] ${name} Profi: eine Karte mit Alltag → genau ein Punkt mit dem eigenen Text`, (B.$('pf-wid-text').value.match(/^\d+\. /gm) || []).length === 1 && /Sie kommt allein nicht vom Bett/.test(B.$('pf-wid-text').value));
      // Vertretung im Profi-Schreiben
      B.$('pf-wer-v').checked = true; fire(B.w, B.$('pf-wer-v'), 'change'); B.$('pf-gepflegt').value = 'Gisela Beispiel'; B.$('pf-wid-mach').click();
      check(`[kette-pflege] ${name} Profi: Vertretung im begründeten Schreiben`, /Versicherte Person: Gisela Beispiel/.test(B.$('pf-wid-text').value) && /Anlage: Kopie der Vollmacht/.test(B.$('pf-wid-text').value));
      check(`[kette-pflege] ${name} Profi: keine Skriptfehler`, B.errors.length === 0, B.errors.join('; '));
    }
  }
  console.log(fails ? `\n${fails} Fehler` : '\nAlle Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL Abbruch', e && e.stack); process.exit(1); });
