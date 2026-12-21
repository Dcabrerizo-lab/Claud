// Kette „Leistungs-Check → Bescheid prüfen“: Einkommen aus dem Check kommt in jeder Bescheid-Prüfung an (Fable-Rechtsprüfung 13.12.2026).
// Fehlerart „Einkommensart aus dem Check fehlt in der Bescheid-Prüfung“ (Kettenfehler: Krankengeld fehlte beim Wohngeld still → falsches „zu wenig“):
//  [kette-einkommen]       Jede Einkommensart des Checks (als erstes und als zweites Einkommen einer Person) kommt in jeder Bescheid-Prüfung
//                          (Grundsicherungsgeld, Grundsicherung im Alter, Wohngeld, Kinderzuschlag) an: als Betrag in einem Feld oder als
//                          „Es fehlen noch: …“ mit Hinweis auf den Check (Brutto fehlt). „Kein Einkommen“ ist bewusst nicht anrechenbar.
//  [kette-einkommen-wfbm]  Wohngeld: Werkstatt-Lohn (WfbM) mit 0 % Pauschalabzug vorbelegt (§ 16 WoGG, WoGVwV Nr. 16.12 Abs. 3); korrekter
//                          Bescheid → kein „zu wenig“ (mit den früheren 10 % hätte SoLo einen Fehler behauptet).
//  [kette-einkommen-mini]  Wohngeld: Lohn bis zur Minijob-Grenze (Wert aus src/rules.js) 0 %, 10 % ebenfalls passend (Befreiung unbekannt), darüber 20 %, 30 % ebenfalls passend
//                          (§ 16 WoGG: Steuern nur, wenn zu zahlen; Prüfrunde 4, F5 – vorher fest 30 %).
//  [kette-einkommen-azubi] Wohngeld: Ausbildungsvergütung unter der Minijob-Grenze ist kein Minijob (20 %, 30 % passt; bis zur Geringverdienergrenze 325 €
//                          0 %, 10 % passt), Gegenproben Studium/über Grenze; Hinweise „SoLo rechnet mit …“ nur bei offenem Abzug.
//  [kette-einkommen-kg]    Wohngeld: Krankengeld mit Brutto übernommen, 10 % (WoGVwV Nr. 16.12 Abs. 6), Hinweis; 20 % passt nicht.
//  [kette-elterngeld]     Fehlerart „Elterngeld-Freibetrag“ (§ 10 Abs. 5 BEEG): Grundsicherungsgeld, Grundsicherung im Alter, Kinderzuschlag mit
//                          offenem Freibetrag nur „möglich“, mit Netto vor der Geburt sicher; Wohngeld eigene Regel; zwei Beträge einer Person zusammen.
//  [kette-leer]            Fehlerart „leeres Feld als 0“: leeres Bescheid-Feld ist keine Angabe (keine erfundene Abweichung „Im Bescheid: 0,00 €“).
//  [recht-datenschutz-netz] keine Netzaufrufe an fremde Server ohne eigene Aktion (Start, Bescheid-Prüfungen).
// Ausgeliefert wird nur SoLo (Start): Test in dist/solo-start.html (vorher UMFANG=start node scripts/build.js).
// Aufruf: node test/test-kette-einkommen.js   Testmarke [kette-einkommen]
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const DATEI = path.join(__dirname, '..', 'dist', process.env.SOLO_DATEI || 'solo-start.html');
let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 700) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));

function starte(html) {
  const errors = [], mem = { 'lotse.ack': '1' };
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      w.addEventListener('error', (e) => errors.push(e.message));
    }
  });
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
  const klick = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const setze = (id, v) => { $(id).value = v; $(id).dispatchEvent(new w.Event('input', { bubbles: true })); };
  const txt = (id) => ($(id) ? $(id).textContent.replace(/\s+/g, ' ').trim() : '');
  // Bescheid-Prüfung ohne Brief öffnen („Selbst eintragen“): übernimmt den Haushalt aus dem Check
  const oeffne = (art) => { klick($('goBriefe')); klick($('brief-' + art)); klick($('elSelbst')); };
  return { w, d, $, klick, setze, txt, oeffne, errors };
}
// Rechenregeln (src/rules.js, im Skript als const Rules)
const regeln = (A) => A.w.eval('typeof Rules !== "undefined" ? Rules : null');
const SEKTION = { jc: 'p-bescheid', sa: 'p-gsa', wg: 'p-wg', fk: 'p-kiz' };
const ERG = { jc: 'bs-erg', sa: 'ga-erg', wg: 'wg-erg', fk: 'kz-erg' };
const NAME = { jc: 'Grundsicherungsgeld', sa: 'Grundsicherung im Alter', wg: 'Wohngeld', fk: 'Kinderzuschlag' };
const HH = { adults: 1, kids: 1, kidsU6: 1, kids14: 0, kidsAlter: true, miete: 800, heizkosten: 100, mietstufe: '3', vermoegen: 500, gebJahr: 1960, plz: '90419' };
const BETRAG = 437, HAUPT_N = 1500, HAUPT_B = 2000;
// Einkommensarten des Checks (src/rules.js derive ARTEN, dazu selbst); „ohne“ und Asylbewerberleistungen sind kein anrechenbares Einkommen hier
const ARTEN = ['lohn', 'selbst', 'wfbm', 'rente', 'alg', 'kg', 'eg', 'unt'];
const MIT_BRUTTO = ['lohn', 'selbst', 'rente']; // fragt der Check mit Brutto

// Ist der Betrag angekommen? Nur ein Feld mit dem Betrag bzw. der richtigen Summe zählt (dritte Prüfrunde 13.12.2026, Fund A: „Es fehlen noch“
// allein zählt NICHT). Wohngeld ohne Brutto: Zeile der richtigen Art mit dem ausgezahlten Betrag (data-ausbezahlt), Brutto wird erfragt.
function angekommen(A, art, werte) {
  const felder = [...A.$(SEKTION[art]).querySelectorAll('input[type="number"]')].map((i) => +i.value).filter((v) => v > 0);
  const imFeld = werte.some((x) => felder.some((v) => Math.abs(v - x) < 0.005));
  const ausbezahlt = art === 'wg' && [...A.$('wg-mitglieder').children].some((tr) => werte.some((x) => Math.abs(+tr.dataset.ausbezahlt - x) < 0.005));
  return { ok: imFeld || ausbezahlt, felder, erg: A.txt(ERG[art]).slice(0, 300) };
}
const ERWERB = ['lohn', 'selbst', 'wfbm'];

(async () => {
  if (!fs.existsSync(DATEI)) { console.log('FEHLER dist fehlt: ' + DATEI + ' (vorher UMFANG=start node scripts/build.js)'); process.exit(1); }
  const html = fs.readFileSync(DATEI, 'utf8');

  // ===== [kette-einkommen] jede Art als erstes Einkommen und als zweites Einkommen, in jeder Bescheid-Prüfung =====
  for (const ea of ARTEN) {
    for (const rolle of ['erstes', 'zweites']) {
      for (const art of ['jc', 'sa', 'wg', 'fk']) {
        const A = starte(html); await warte(30);
        const s = Object.assign({}, HH);
        if (rolle === 'erstes') Object.assign(s, { ek1Art: ea, ek1Netto: BETRAG }, MIT_BRUTTO.includes(ea) ? { ek1Brutto: 611 } : {});
        else Object.assign(s, { ek1Art: 'lohn', ek1Brutto: HAUPT_B, ek1Netto: HAUPT_N, ek1bArt: ea, ek1bBetrag: BETRAG });
        A.w.__solo.set(s);
        A.oeffne(art); await warte(10);
        // Erwartete Werte: erstes Einkommen: Betrag oder Brutto (Wohngeld rechnet mit Brutto). Zweites Einkommen: Lohn → Summe mit dem ersten Lohn
        // (Grundsicherungsgeld, Grundsicherung im Alter, Kinderzuschlag), beim Wohngeld eigene Zeile; sonst der Betrag im eigenen Feld.
        const werte = rolle === 'erstes' ? [BETRAG, 611] : ERWERB.includes(ea) && art !== 'wg' ? [HAUPT_N + BETRAG] : [BETRAG];
        const r = angekommen(A, art, werte);
        check(`[kette-einkommen] ${NAME[art]}: ${ea} als ${rolle} Einkommen kommt an (Feld oder „Es fehlen noch“)`, r.ok, r);
        if (rolle === 'zweites') {
          const erst = [...A.$(SEKTION[art]).querySelectorAll('input[type="number"]')].map((i) => +i.value);
          check(`[kette-einkommen] ${NAME[art]}: erstes Einkommen (Lohn) bleibt neben dem zweiten (${ea})`, erst.some((v) => v === HAUPT_B || v === HAUPT_N || v === HAUPT_N + BETRAG), erst);
        }
        check(`[kette-einkommen] ${NAME[art]}: ${ea}/${rolle}: keine Skriptfehler`, A.errors.length === 0, A.errors);
      }
    }
  }
  // Gegenprobe: kein Einkommen → nichts erfunden (keine Einkommenszeile beim Wohngeld, kein „Es fehlen noch“ zum Check)
  {
    const A = starte(html); await warte(30);
    A.w.__solo.set(Object.assign({}, HH, { ek1Art: 'ohne' }));
    A.oeffne('wg'); await warte(10);
    const zeilen = [...A.$('wg-mitglieder').querySelectorAll('input[type="number"]')].filter((i) => i.value !== '');
    check('[kette-einkommen] Gegenprobe „kein Einkommen“: keine erfundene Einkommenszeile, kein Hinweis auf den Check', zeilen.length === 0 && !/aus deinem Check/.test(A.txt('wg-erg')), A.txt('wg-erg').slice(0, 300));
  }
  // Kinderzuschlag: anderes Einkommen der Eltern im eigenen Feld (kz-s1 / kz-s2), voll angerechnet (§ 6a Abs. 6 BKGG)
  {
    const A = starte(html); await warte(30);
    A.w.__solo.set(Object.assign({}, HH, { adults: 2, ek1Art: 'kg', ek1Netto: 900, ek2Art: 'rente', ek2Brutto: 350, ek2Netto: 300 }));
    A.oeffne('fk'); await warte(10);
    check('[kette-einkommen] Kinderzuschlag: Krankengeld Elternteil 1 in „Anderes Einkommen“ (kz-s1), Rente Elternteil 2 (kz-s2), nicht als Lohn', A.$('kz-s1').value === '900' && A.$('kz-s2').value === '300' && A.$('kz-b1').value === '' && A.$('kz-n2').value === '', ['kz-s1', 'kz-s2', 'kz-b1', 'kz-n2'].map((id) => A.$(id).value));
  }
  // Fehlt-Hinweis verschwindet, sobald das Brutto eingetragen ist (kein Sackgassen-Hinweis)
  {
    const A = starte(html); await warte(30);
    A.w.__solo.set(Object.assign({}, HH, { ek1Art: 'lohn', ek1Brutto: HAUPT_B, ek1Netto: HAUPT_N, ek1bArt: 'lohn', ek1bBetrag: BETRAG }));
    A.oeffne('fk'); await warte(10);
    check('[kette-einkommen] Kinderzuschlag: zweiter Lohn → „Es fehlen noch“ Brutto', /Es fehlen noch:.*zweites Einkommen/.test(A.txt('kz-erg')), A.txt('kz-erg').slice(0, 300));
    check('[kette-einkommen] Kinderzuschlag: zweiter Lohn zum Netto dazugezählt (Fund A, vorher fehlte er still)', A.$('kz-n1').value === String(HAUPT_N + BETRAG), A.$('kz-n1').value);
    A.setze('kz-b1', 2600);
    check('[kette-einkommen] Kinderzuschlag: nach Eintrag des Bruttos kein Hinweis mehr, Netto bleibt die Summe', !/zweites Einkommen/.test(A.txt('kz-erg')) && A.$('kz-n1').value === String(HAUPT_N + BETRAG), A.txt('kz-erg').slice(0, 300));
    const G = starte(html); await warte(30);
    G.w.__solo.set(Object.assign({}, HH, { ek1Art: 'lohn', ek1Brutto: HAUPT_B, ek1Netto: HAUPT_N, ek1bArt: 'wfbm', ek1bBetrag: 200 }));
    G.oeffne('sa'); await warte(10);
    check('[kette-einkommen] Grundsicherung im Alter: Werkstattlohn als zweites Einkommen zum Lohn dazugezählt (Fund A)', G.$('ga-lohn1').value === String(HAUPT_N + 200), G.$('ga-lohn1').value);
  }

  // ===== Wohngeld: Pauschalabzug nach § 16 WoGG vorbelegt =====
  const wgFall = async (s, name) => {
    const A = starte(html); await warte(30);
    A.w.__solo.set(Object.assign({}, HH, { kids: 0, kidsU6: 0 }, s));
    A.oeffne('wg'); await warte(10);
    const zeilen = [...A.$('wg-mitglieder').children].map((tr) => ({ art: tr.querySelector('select').value, abzug: tr.querySelectorAll('select')[1].value, brutto: tr.querySelector('input').value }));
    // Bescheid wie vom Amt mit dem passenden Abzug (Rechnung SoLo: BescheidWG.rechne)
    const bescheid = (abzug) => {
      const e = { personen: +A.$('wg-n').value || 1, stufe: +A.$('wg-stufe').value, bruttokalt: +A.$('wg-kalt').value, mitglieder: zeilen.map((z) => ({ art: z.art, brutto: +z.brutto, abzug })) };
      const r = A.w.eval('BescheidWG').rechne(e, regeln(A));
      A.setze('wg-b-miete', r.miete); A.setze('wg-b-eink', r.einkommen); A.setze('wg-b-wg', r.wohngeld);
      return A.txt('wg-erg');
    };
    return { A, zeilen, bescheid, name };
  };
  const RULES_DA = (A) => !!regeln(A);
  {
    const F = await wgFall({ ek1Art: 'wfbm', ek1Brutto: 400, ek1Netto: 400 }, 'wfbm');
    check('[kette-einkommen-wfbm] Wohngeld: Werkstatt-Lohn mit 0 % Pauschalabzug vorbelegt', F.zeilen.length === 1 && F.zeilen[0].abzug === '0' && F.zeilen[0].brutto === '400', F.zeilen);
    check('[kette-einkommen-wfbm] Hinweis unter der Tabelle nennt die Werkstatt', /Werkstatt für behinderte Menschen: meist 0 %, weil die Werkstatt die Beiträge zahlt\./.test(F.A.txt('p-wg')));
    if (RULES_DA(F.A)) {
      const erg = F.bescheid(0);
      check('[kette-einkommen-wfbm] korrekter Bescheid (0 %) → kein „zu wenig“, stimmt überein', !/zu wenig/i.test(erg) && /stimmt mit der allgemeinen Rechnung überein/.test(erg), erg.slice(0, 400));
    } else check('[kette-einkommen-wfbm] Rechenregeln im Fenster gefunden', false);
  }
  {
    const F = await wgFall({ ek1Art: 'lohn', ek1Brutto: 500, ek1Netto: 500 }, 'mini');
    check('[kette-einkommen-mini] Wohngeld: Lohn bis zur Minijob-Grenze mit 0 % vorbelegt', F.zeilen.length === 1 && F.zeilen[0].abzug === '0', F.zeilen);
    check('[kette-einkommen-mini] Hinweis Minijob 0 % ohne / 10 % mit eigenen Rentenbeiträgen', /Minijob: 0 %, wenn du keine eigenen Rentenbeiträge zahlst \(von der Rentenversicherung befreit\)\. Zahlst du eigene Rentenbeiträge: 10 %\./.test(F.A.txt('p-wg')) && F.A.$('wg-mini-hinweis') && !F.A.$('wg-mini-hinweis').hidden);
    if (RULES_DA(F.A)) {
      // Befreiung unbekannt: Bescheid mit 0 % oder 10 % passt („möglich“), nie ein sicheres „zu wenig“ aus der Vorbelegung
      for (const ab of [0, 10]) {
        const erg = F.bescheid(ab);
        check(`[kette-einkommen-mini] Minijob, Bescheid mit ${ab} % passt (Befreiung unbekannt)`, !/zu wenig/i.test(erg) && /stimmt mit der allgemeinen Rechnung überein/.test(erg), erg.slice(0, 400));
      }
    }
    const G = await wgFall({ ek1Art: 'lohn', ek1Brutto: 2000, ek1Netto: 1500 }, 'lohn');
    check('[kette-einkommen-mini] Wohngeld: Lohn über der Minijob-Grenze mit 20 % vorbelegt (30 % passt, Prüfrunde 4 F5), Lohn-Hinweis, kein Minijob-Hinweis', G.zeilen.length === 1 && G.zeilen[0].abzug === '20' && G.A.$('wg-mini-hinweis').hidden && !G.A.$('wg-lohn-hinweis').hidden, G.zeilen);
    // Grenze genau: Wert aus src/rules.js (je nach Jahr 2026/2027), nicht im Test erfunden
    const R = (regeln(F.A) || {}).RULES || {};
    const mj = new Date().getFullYear() >= 2027 && R.minijob2027 ? R.minijob2027 : R.minijob;
    if (mj) {
      const H = await wgFall({ ek1Art: 'lohn', ek1Brutto: mj, ek1Netto: mj }, 'grenze'), I = await wgFall({ ek1Art: 'lohn', ek1Brutto: mj + 1, ek1Netto: mj }, 'grenze+1');
      check(`[kette-einkommen-mini] Grenze ${mj} €: genau an der Grenze 0 %, einen Euro darüber 20 % (30 % passt)`, H.zeilen[0].abzug === '0' && I.zeilen[0].abzug === '20', [H.zeilen, I.zeilen]);
    } else check('[kette-einkommen-mini] Minijob-Grenze aus den Regeln gelesen', false);
  }
  // ===== [kette-einkommen-azubi] Fehlerart „Lohn unter der Minijob-Grenze ist immer Minijob“ (Fable-Rechtsprüfung 14.12.2026, F3/F4) =====
  // Ausbildungsvergütung ist kein Minijob (versicherungspflichtig; § 14 Abs. 1 S. 3, § 16 WoGG; WoGVwV 14.108 Abs. 3, 16.12): 20 % vorbelegt, 30 % passt auch,
  // Werbungskosten-Pauschale wie bei jedem Lohn. Gegenprobe: Schule/Studium mit Nebenjob (ohne Berufsausbildung) bleibt Minijob.
  {
    const AZ = { ek1Art: 'lohn', ek1Brutto: 500, ek1Netto: 500, ausbildung: 'ich', babBetrieb: true, gebJahr: 2005 };
    const F = await wgFall(AZ, 'azubi');
    check('[kette-einkommen-azubi] Wohngeld: Ausbildungsvergütung unter der Minijob-Grenze nicht als Minijob, 20 % vorbelegt', F.zeilen.length === 1 && F.zeilen[0].abzug === '20' && F.zeilen[0].art === 'lohn', F.zeilen);
    const tr = F.A.$('wg-mitglieder').children[0];
    check('[kette-einkommen-azubi] Zeile ohne Minijob-Kennung, mit Ausbildungs-Kennung', tr && !tr.dataset.minijob && tr.dataset.azubi === '1' && tr.dataset.abzugOffen === '1', tr && Object.assign({}, tr.dataset));
    check('[kette-einkommen-azubi] Hinweis „Ausbildung … kein Minijob“ sichtbar, Minijob-Hinweis verborgen', !F.A.$('wg-azubi-hinweis').hidden && F.A.$('wg-mini-hinweis').hidden
      && /Ausbildung: Die Ausbildungsvergütung ist kein Minijob/.test(F.A.$('wg-azubi-hinweis').textContent));
    if (RULES_DA(F.A)) {
      const e = (abzug, minijob) => ({ personen: +F.A.$('wg-n').value || 1, stufe: +F.A.$('wg-stufe').value, bruttokalt: +F.A.$('wg-kalt').value, mitglieder: [{ art: 'lohn', brutto: 500, abzug, minijob }] });
      const amt = (abzug, minijob) => { const r = F.A.w.eval('BescheidWG').rechne(e(abzug, minijob), regeln(F.A)); F.A.setze('wg-b-miete', r.miete); F.A.setze('wg-b-eink', r.einkommen); F.A.setze('wg-b-wg', r.wohngeld); return F.A.txt('wg-erg'); };
      for (const ab of [20, 30]) {
        const erg = amt(ab, false);
        check(`[kette-einkommen-azubi] Bescheid mit ${ab} % (mit Werbungskosten-Pauschale) passt, kein „zu wenig“`, !/zu wenig/i.test(erg) && /stimmt mit der allgemeinen Rechnung überein/.test(erg), erg.slice(0, 400));
      }
      const falsch = amt(0, true);
      check('[kette-einkommen-azubi] Bescheid, der die Ausbildungsvergütung wie einen Minijob rechnet (0 %, ohne Pauschale), passt NICHT', !/stimmt mit der allgemeinen Rechnung überein/.test(falsch), falsch.slice(0, 400));
    } else check('[kette-einkommen-azubi] Rechenregeln im Fenster gefunden', false);
    // Gegenprobe: in Ausbildung „ich selbst“, aber keine Berufsausbildung im Betrieb (Schule/Studium mit Nebenjob) → Minijob wie bisher
    const G = await wgFall(Object.assign({}, AZ, { babBetrieb: false }), 'studium');
    check('[kette-einkommen-azubi] Gegenprobe Schule/Studium mit Nebenjob: weiter Minijob (0 %), Minijob-Hinweis sichtbar, kein Ausbildungs-Hinweis', G.zeilen[0].abzug === '0' && !G.A.$('wg-mini-hinweis').hidden && G.A.$('wg-azubi-hinweis').hidden, G.zeilen);
    // Azubi über der Minijob-Grenze: Kennung bleibt (20 %, 30 % passt; Prüfrunde 4, F5 – vorher fest 30 % ohne Kennung)
    const H = await wgFall(Object.assign({}, AZ, { ek1Brutto: 1100, ek1Netto: 850 }), 'azubi-hoch');
    check('[kette-einkommen-azubi] Azubi über der Minijob-Grenze: 20 %, Ausbildungs-Hinweis, kein Minijob-Hinweis', H.zeilen[0].abzug === '20' && !H.A.$('wg-azubi-hinweis').hidden && H.A.$('wg-mini-hinweis').hidden, H.zeilen);
    // F4 + Ausweg: Minijob-Hinweis spricht von „glaubhaft machen“ (§ 14 Abs. 1 S. 3 WoGG), nicht „nachgewiesen“, und nennt den Weg bei „kein Minijob“
    const mh = G.A.$('wg-mini-hinweis').textContent;
    check('[kette-einkommen-azubi] Minijob-Hinweis: „Kosten, die du glaubhaft machst“ und „Kein Minijob (zum Beispiel Ausbildung oder duales Studium, auch beim Partner)? Dann Abzug selbst wählen.“', /zieht nur Kosten ab, die du glaubhaft machst \(zum Beispiel Fahrten zur Arbeit\)/.test(mh) && /Kein Minijob \(zum Beispiel Ausbildung oder duales Studium, auch beim Partner\)\? Dann Abzug selbst wählen\./.test(mh) && !/nachgewiesen/.test(mh), mh);
    // D (Fable-Nachprüfung 14.12.2026): Hinweise „SoLo rechnet mit …“ nur, solange der Abzug offen ist; nach eigener Wahl des Abzugs weg
    {
      const ab = G.A.$('wg-mitglieder').children[0].querySelectorAll('select')[1];
      ab.value = '10'; ab.dispatchEvent(new G.A.w.Event('change', { bubbles: true })); G.A.setze('wg-b-wg', 1); await warte(5);
      check('[kette-einkommen-azubi] Minijob: nach eigener Wahl des Abzugs kein Hinweis „SoLo rechnet mit 0 %“ mehr', G.A.$('wg-mini-hinweis').hidden, G.A.$('wg-mini-hinweis').textContent);
      const ab2 = tr.querySelectorAll('select')[1];
      ab2.value = '30'; ab2.dispatchEvent(new F.A.w.Event('change', { bubbles: true })); F.A.setze('wg-b-wg', 1); await warte(5);
      check('[kette-einkommen-azubi] Ausbildung: nach eigener Wahl des Abzugs kein Hinweis „SoLo rechnet mit 20 %“ mehr', F.A.$('wg-azubi-hinweis').hidden);
    }
    // B (Fable-Nachprüfung 14.12.2026, ernst): bis zur Geringverdienergrenze (Regeln: geringverdiener, § 20 Abs. 3 S. 1 Nr. 1 SGB IV) trägt der Betrieb die
    // Beiträge allein → 0 % (10 % passt auch), keine Minijob-Kennung, Werbungskosten-Pauschale bleibt; Grenzwerte 325 / 325,01
    {
      const RR = (regeln(F.A) || {}).RULES || {}, gv = RR.geringverdiener;
      check('[kette-einkommen-azubi] Geringverdienergrenze in den Regeln: 325 €', gv === 325, gv);
      const hinweisGV = F.A.$('wg-azubi-gv-hinweis') ? F.A.$('wg-azubi-gv-hinweis').textContent : '';
      check('[kette-einkommen-azubi] Hinweis nennt die Grenze aus den Regeln', hinweisGV.includes('Bis ' + gv + ' € zahlt der Betrieb die Beiträge allein; SoLo rechnet mit 0 %. Bitte mit dem Bescheid vergleichen.'), hinweisGV);
      for (const [b, soll] of [[gv, '0'], [gv + 0.01, '20'], [100, '0']]) {
        const Z = await wgFall(Object.assign({}, AZ, { ek1Brutto: b, ek1Netto: b }), 'gv' + b);
        const zr = Z.A.$('wg-mitglieder').children[0];
        check(`[kette-einkommen-azubi] Ausbildungsvergütung ${b} €: ${soll} % vorbelegt, keine Minijob-Kennung, Abzug offen`, Z.zeilen[0].abzug === soll && !zr.dataset.minijob && zr.dataset.abzugOffen === '1', [Z.zeilen, Object.assign({}, zr.dataset)]);
        check(`[kette-einkommen-azubi] Ausbildungsvergütung ${b} €: passender Hinweis (${soll === '0' ? 'Betrieb zahlt allein' : '20 %'})`, soll === '0' ? !Z.A.$('wg-azubi-gv-hinweis').hidden && Z.A.$('wg-azubi-hinweis').hidden && Z.A.$('wg-mini-hinweis').hidden
          : Z.A.$('wg-azubi-gv-hinweis').hidden && !Z.A.$('wg-azubi-hinweis').hidden);
        if (soll === '0' && RULES_DA(Z.A)) {
          const e = (abzug, minijob) => ({ personen: +Z.A.$('wg-n').value || 1, stufe: +Z.A.$('wg-stufe').value, bruttokalt: +Z.A.$('wg-kalt').value, mitglieder: [{ art: 'lohn', brutto: b, abzug, minijob }] });
          const amt = (abzug, minijob) => { const r = Z.A.w.eval('BescheidWG').rechne(e(abzug, minijob), regeln(Z.A)); Z.A.setze('wg-b-miete', r.miete); Z.A.setze('wg-b-eink', r.einkommen); Z.A.setze('wg-b-wg', r.wohngeld); return Z.A.txt('wg-erg'); };
          const gut = amt(0, false);
          check(`[kette-einkommen-azubi] ${b} €: Bescheid mit 0 % und Werbungskosten-Pauschale passt`, !/zu wenig/i.test(gut) && /stimmt mit der allgemeinen Rechnung überein/.test(gut), gut.slice(0, 400));
          const falsch = amt(20, false); // bei 100 € frisst die Werbungskosten-Pauschale alles auf: dort ändert der Abzug nichts
          if (b > 200) check(`[kette-einkommen-azubi] ${b} €: Bescheid mit 20 % passt nicht (Betrieb zahlt die Beiträge allein)`, !/stimmt mit der allgemeinen Rechnung überein/.test(falsch), falsch.slice(0, 400));
        }
      }
    }
    // Selbst gewählter Abzug: Art geändert → Kennung weg (kein falscher Hinweis)
    const sel = tr.querySelector('select'); sel.value = 'rente'; sel.dispatchEvent(new F.A.w.Event('change', { bubbles: true }));
    check('[kette-einkommen-azubi] Art geändert → Ausbildungs-Kennung entfernt', !tr.dataset.azubi);
  }
  {
    const F = await wgFall({ ek1Art: 'kg', ek1Brutto: 1600, ek1Netto: 1400 }, 'kg');
    check('[kette-einkommen-kg] Wohngeld: Krankengeld mit Brutto als Krankengeld übernommen, 10 % vorbelegt', F.zeilen.length === 1 && F.zeilen[0].art === 'kg' && F.zeilen[0].brutto === '1600' && F.zeilen[0].abzug === '10', F.zeilen);
    check('[kette-einkommen-kg] Hinweis „Pauschalabzug 10 % (nur Rentenversicherung …)“ sichtbar', F.A.$('wg-kg-hinweis') && !F.A.$('wg-kg-hinweis').hidden && /Krankengeld: Pauschalabzug 10 % \(nur Rentenversicherung; Krankengeld ist steuerfrei, die Krankenversicherung beitragsfrei\)\. Bitte mit dem Bescheid vergleichen\./.test(F.A.txt('wg-kg-hinweis')));
    if (RULES_DA(F.A)) {
      const erg = F.bescheid(10);
      check('[kette-einkommen-kg] Bescheid mit 10 % passt, kein „zu wenig“', !/zu wenig/i.test(erg) && /stimmt mit der allgemeinen Rechnung überein/.test(erg), erg.slice(0, 400));
      const erg20 = F.bescheid(20);
      check('[kette-einkommen-kg] Bescheid mit 20 % passt NICHT mehr (WoGVwV Nr. 16.12 Abs. 6, keine Toleranz)', !/stimmt mit der allgemeinen Rechnung überein/.test(erg20), erg20.slice(0, 400));
    }
    const K = await wgFall({ ek1Art: 'kg', ek1Netto: 1400 }, 'kg ohne brutto');
    check('[kette-einkommen-kg] Krankengeld ohne Brutto: Prüfung wartet auf den Bruttobetrag (nichts erfunden)', /Es fehlen noch:.*Bruttobetrag für Krankengeld aus deinem Check/.test(K.A.txt('wg-erg')) && K.zeilen[0].brutto === '', K.A.txt('wg-erg').slice(0, 300));
    check('[kette-einkommen-kg] keine Skriptfehler', F.A.errors.length === 0 && K.A.errors.length === 0, F.A.errors.concat(K.A.errors));
  }

  // ===== [kette-elterngeld] Fehlerart „Elterngeld-Freibetrag“ (§ 10 Abs. 5 BEEG; Fable-Nachprüfung 13.12.2026) =====
  // Elterngeld 300 € (Basiselterngeld, Mindestbetrag): ohne Angabe zum Einkommen vor der Geburt ist offen, ob 300 € frei bleiben. Bescheid mit
  // und ohne Freibetrag passt („möglich“, Hinweis), nie ein sicheres „zu wenig“/„zu viel“. Mit Netto vor der Geburt: Freibetrag sicher, Bescheid
  // ohne Freibetrag → Abweichung. Wohngeld: eigene Regel (Elterngeld-Zeile, Freibetrag ohne Bedingung).
  const EGF = { jc: { feld: 'bs-b-eink', ohne: 270, mit: 0, hin: 'bs-eg-hinweis' }, sa: { feld: 'ga-b-eink', ohne: 300, mit: 0, hin: 'ga-eg-hinweis' }, fk: { feld: 'kz-b-eink', ohne: 270, mit: 0, hin: 'kz-eg-hinweis' } };
  for (const art of ['jc', 'sa', 'fk']) {
    const c = EGF[art];
    for (const [fall, vor] of [['ohne Angabe vor der Geburt', ''], ['mit Netto vor der Geburt', 1500]]) {
      for (const [wie, wert] of [['ohne Freibetrag', c.ohne], ['mit Freibetrag', c.mit]]) {
        const A = starte(html); await warte(30);
        A.w.__solo.set(Object.assign({}, HH, { ek1Art: 'eg', ek1Netto: 300, egArt1: 'basis', baby: 'da', egKinder: 1, egVor: vor }));
        A.oeffne(art); await warte(10);
        A.setze(c.feld, wert); await warte(5);
        // Der Test trägt nur das Einkommen des Bescheids ein. Seit Paket 1, Punkt 1 (PR #420) heißt das ehrlich „Bei den eingetragenen Beträgen weicht … nicht ab“
        // und nennt die nicht geprüften Felder; gefordert ist genau diese Liste (nicht mehr, nicht weniger) und keine Abweichung
        const LEER = { jc: 'Regelbedarfe, Unterkunft und Heizung, Zahlbetrag im Monat', sa: 'Regelbedarf, Unterkunft und Heizung, Zahlbetrag im Monat', fk: 'Bedarf der Eltern, Kinderzuschlag im Monat (alle Kinder)' }[art];
        const erg = A.txt(ERG[art]), teil = erg.includes('Nicht geprüft, weil der Betrag aus dem Bescheid fehlt: ' + LEER + '.') && /Bei den eingetragenen Beträgen weicht der Bescheid nicht von der allgemeinen Rechnung ab/.test(erg) && !/weicht dein Bescheid/.test(erg);
        const passt = (/stimmt mit der allgemeinen Rechnung überein/.test(erg) || teil) && !/zu wenig/i.test(erg);
        if (vor === '') {
          check(`[kette-elterngeld] ${NAME[art]}: ${fall}, Bescheid ${wie} → passt, Hinweis „möglich“`, passt && /Ob das zutrifft, weiß SoLo nicht sicher/.test(erg), erg.slice(0, 500));
          if (wie === 'ohne Freibetrag') check(`[kette-elterngeld] ${NAME[art]}: Hinweis am Feld „Hast du vor der Geburt gearbeitet …“`, A.$(c.hin) && !A.$(c.hin).hidden && /Elterngeld: Hast du vor der Geburt gearbeitet, bleiben bis zu 300 € frei \(ElterngeldPlus 150 €\)\./.test(A.txt(c.hin)));
        } else {
          check(`[kette-elterngeld] ${NAME[art]}: ${fall}, Bescheid ${wie} → ${wie === 'mit Freibetrag' ? 'passt' : 'Abweichung'}`, wie === 'mit Freibetrag' ? passt : !passt, erg.slice(0, 500));
        }
        check(`[kette-elterngeld] ${NAME[art]}: keine Skriptfehler`, A.errors.length === 0, A.errors);
      }
    }
  }
  {
    const A = starte(html); await warte(30);
    A.w.__solo.set(Object.assign({}, HH, { ek1Art: 'eg', ek1Netto: 300, egArt1: 'basis', baby: 'da', egKinder: 1 }));
    A.oeffne('wg'); await warte(10);
    const tr = A.$('wg-mitglieder').children[0];
    check('[kette-elterngeld] Wohngeld: Elterngeld als eigene Art (Freibetrag nach § 14 Abs. 2 Nr. 6 WoGG mit § 10 BEEG), nicht als Lohn', tr && tr.querySelector('select').value === 'eg' && tr.querySelector('input').value === '300');
    // Zwei Elterngeld-Beträge derselben Person werden zusammengezählt (Fund D)
    const B = starte(html); await warte(30);
    B.w.__solo.set(Object.assign({}, HH, { ek1Art: 'eg', ek1Netto: 900, ek1bArt: 'eg', ek1bBetrag: 300, egArt1: 'basis' }));
    B.oeffne('wg'); await warte(10);
    const eg = [...B.$('wg-mitglieder').children].filter((t) => t.querySelector('select').value === 'eg').map((t) => t.querySelector('input').value);
    check('[kette-elterngeld] Zwei Elterngeld-Beträge einer Person: zusammen 1.200 € (Fund D)', eg.length === 1 && eg[0] === '1200', eg);
    B.oeffne('fk'); await warte(10);
    check('[kette-elterngeld] Kinderzuschlag: zwei Elterngeld-Beträge zusammen im Feld „Anderes Einkommen“', B.$('kz-s1').value === '1200', B.$('kz-s1').value);
  }

  // ===== [kette-leer] Fehlerart „leeres Feld als 0“ (dritte Prüfrunde 13.12.2026, Fund B): leeres Bescheid-Feld ist keine Angabe =====
  for (const [art, nur] of [['jc', ['bs-b-kdu', 800]], ['sa', ['ga-b-zahl', 500]], ['wg', ['wg-b-wg', 200]], ['fk', ['kz-b-kiz', 297]]]) {
    const A = starte(html); await warte(30);
    A.w.__solo.set(Object.assign({}, HH, { ek1Art: 'rente', ek1Brutto: 800, ek1Netto: 700 }));
    A.oeffne(art); await warte(10);
    const leer = A.txt(ERG[art]);
    check(`[kette-leer] ${NAME[art]}: ohne Bescheidwerte keine Abweichung, kein „Im Bescheid: 0,00 €“`, !/Im Bescheid: 0,00 €/.test(leer) && !/weicht|zu deinen Lasten/.test(leer), leer.slice(0, 300));
    A.setze(nur[0], nur[1]); await warte(5);
    const e1 = A.txt(ERG[art]);
    check(`[kette-leer] ${NAME[art]}: nur ${nur[0]} eingetragen → Einkommen nicht als 0 verglichen`, !/Im Bescheid: 0,00 €/.test(e1) && !/(Angerechnetes Einkommen|Einkommen der Eltern|Gesamteinkommen)[^.]{0,80}0,00 €/.test(e1), e1.slice(0, 500));
    check(`[kette-leer] ${NAME[art]}: keine Skriptfehler`, A.errors.length === 0, A.errors);
  }
  {
    const A = starte(html); await warte(30);
    A.w.__solo.set(Object.assign({}, HH, { ek1Art: 'rente', ek1Brutto: 800, ek1Netto: 700 }));
    A.oeffne('sa'); await warte(10);
    check('[kette-leer] Grundsicherung im Alter: ganz ohne Bescheidwerte „Es fehlen noch: Beträge aus dem Bescheid“', /Es fehlen noch: .*Beträge aus dem Bescheid/.test(A.txt('ga-erg')), A.txt('ga-erg').slice(0, 300));
  }

  // ===== [recht-datenschutz-netz] keine Netzaufrufe ohne eigene Aktion (Datenschutz „Daten verlassen das Gerät nur …“, Fable-Nachprüfung 13.12.2026) =====
  {
    const netz = [];
    const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
      beforeParse(w) {
        w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
        const mem = { 'lotse.ack': '1' };
        Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
        const fremd = (u) => { try { return new URL(String(u), 'https://solo.test/').host !== 'solo.test'; } catch (e) { return true; } };
        w.fetch = (u) => { if (fremd(u && u.url ? u.url : u)) netz.push('fetch ' + u); return Promise.reject(new Error('kein Netz im Test')); };
        const XO = w.XMLHttpRequest.prototype.open; w.XMLHttpRequest.prototype.open = function (m, u) { if (fremd(u)) netz.push('xhr ' + u); return XO.apply(this, arguments); };
        w.navigator.sendBeacon = (u) => { netz.push('beacon ' + u); return true; };
        w.WebSocket = function (u) { netz.push('ws ' + u); throw new Error('kein Netz'); };
      } });
    const w = dom.window, $ = (id) => w.document.getElementById(id);
    const klick = (el) => el && el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
    await warte(50);
    w.__solo.set(Object.assign({}, HH, { ek1Art: 'lohn', ek1Brutto: 2000, ek1Netto: 1500 }));
    for (const art of ['jc', 'sa', 'wg', 'fk']) { klick($('goBriefe')); klick($('brief-' + art)); klick($('elSelbst')); await warte(5); }
    check('[recht-datenschutz-netz] Start und Bedienen der Bescheid-Prüfungen ohne eigene Aktion: kein Aufruf an einen fremden Server', netz.length === 0, netz);
  }

  console.log(fehler ? `${fehler} von ${n} Prüfungen fehlgeschlagen` : `Alle ${n} Prüfungen bestanden [kette-einkommen]`);
  process.exit(fehler ? 1 : 0);
})();
