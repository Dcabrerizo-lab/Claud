// Kette „Leistungs-Check → Bescheid prüfen“: Einkommen aus dem Check kommt in jeder Bescheid-Prüfung an (Fable-Rechtsprüfung 13.12.2026).
// Fehlerart „Einkommensart aus dem Check fehlt in der Bescheid-Prüfung“ (Kettenfehler: Krankengeld fehlte beim Wohngeld still → falsches „zu wenig“):
//  [kette-einkommen]       Jede Einkommensart des Checks (als erstes und als zweites Einkommen einer Person) kommt in jeder Bescheid-Prüfung
//                          (Grundsicherungsgeld, Grundsicherung im Alter, Wohngeld, Kinderzuschlag) an: als Betrag in einem Feld oder als
//                          „Es fehlen noch: …“ mit Hinweis auf den Check (Brutto fehlt). „Kein Einkommen“ ist bewusst nicht anrechenbar.
//  [kette-einkommen-wfbm]  Wohngeld: Werkstatt-Lohn (WfbM) mit 0 % Pauschalabzug vorbelegt (§ 16 WoGG, WoGVwV Nr. 16.12 Abs. 3); korrekter
//                          Bescheid → kein „zu wenig“ (mit den früheren 10 % hätte SoLo einen Fehler behauptet).
//  [kette-einkommen-mini]  Wohngeld: Lohn bis zur Minijob-Grenze (Wert aus src/rules.js) 0 %, darüber 30 %.
//  [kette-einkommen-kg]    Wohngeld: Krankengeld mit Brutto übernommen, 10 % vorbelegt, Hinweis „bitte vergleichen“; Bescheid mit 10 % oder
//                          20 % passt, kein erfundenes „zu wenig“.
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

// Ist der Betrag angekommen? Feld mit dem Betrag (oder Summe mit dem ersten Einkommen) oder „Es fehlen noch“ mit Hinweis auf den Check
function angekommen(A, art, werte) {
  const felder = [...A.$(SEKTION[art]).querySelectorAll('input[type="number"]')].map((i) => +i.value).filter((v) => v > 0);
  const imFeld = werte.some((x) => felder.some((v) => Math.abs(v - x) < 0.005));
  const erg = A.txt(ERG[art]);
  const offen = /Es fehlen noch:/.test(erg) && /(aus deinem Check|zweites Einkommen)/.test(erg);
  return { ok: imFeld || offen, felder, erg: erg.slice(0, 300) };
}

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
        // Erwartete Werte: Betrag selbst, Brutto (Wohngeld rechnet mit Brutto) oder Summe mit dem ersten Lohn
        const werte = [BETRAG, 611, HAUPT_N + BETRAG];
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
    A.setze('kz-b1', 2600);
    check('[kette-einkommen] Kinderzuschlag: nach Eintrag des Bruttos kein Hinweis mehr', !/zweites Einkommen/.test(A.txt('kz-erg')), A.txt('kz-erg').slice(0, 300));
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
    check('[kette-einkommen-mini] Hinweis „Minijob meist 0 %. Lohn ohne Lohnsteuer 20 %. Bitte mit dem Bescheid vergleichen.“', /Minijob meist 0 %\. Lohn ohne Lohnsteuer 20 %\./.test(F.A.txt('p-wg')) && /Bitte mit dem Bescheid vergleichen\./.test(F.A.txt('p-wg')));
    const G = await wgFall({ ek1Art: 'lohn', ek1Brutto: 2000, ek1Netto: 1500 }, 'lohn');
    check('[kette-einkommen-mini] Wohngeld: Lohn über der Minijob-Grenze mit 30 % vorbelegt', G.zeilen.length === 1 && G.zeilen[0].abzug === '30', G.zeilen);
    // Grenze genau: Wert aus src/rules.js (je nach Jahr 2026/2027), nicht im Test erfunden
    const R = (regeln(F.A) || {}).RULES || {};
    const mj = new Date().getFullYear() >= 2027 && R.minijob2027 ? R.minijob2027 : R.minijob;
    if (mj) {
      const H = await wgFall({ ek1Art: 'lohn', ek1Brutto: mj, ek1Netto: mj }, 'grenze'), I = await wgFall({ ek1Art: 'lohn', ek1Brutto: mj + 1, ek1Netto: mj }, 'grenze+1');
      check(`[kette-einkommen-mini] Grenze ${mj} €: genau an der Grenze 0 %, einen Euro darüber 30 %`, H.zeilen[0].abzug === '0' && I.zeilen[0].abzug === '30', [H.zeilen, I.zeilen]);
    } else check('[kette-einkommen-mini] Minijob-Grenze aus den Regeln gelesen', false);
  }
  {
    const F = await wgFall({ ek1Art: 'kg', ek1Brutto: 1600, ek1Netto: 1400 }, 'kg');
    check('[kette-einkommen-kg] Wohngeld: Krankengeld mit Brutto als Krankengeld übernommen, 10 % vorbelegt', F.zeilen.length === 1 && F.zeilen[0].art === 'kg' && F.zeilen[0].brutto === '1600' && F.zeilen[0].abzug === '10', F.zeilen);
    check('[kette-einkommen-kg] Hinweis „bitte den Pauschalabzug vergleichen“ sichtbar', F.A.$('wg-kg-hinweis') && !F.A.$('wg-kg-hinweis').hidden);
    if (RULES_DA(F.A)) {
      for (const ab of [10, 20]) {
        const erg = F.bescheid(ab);
        check(`[kette-einkommen-kg] Bescheid mit ${ab} % Pauschalabzug passt, kein „zu wenig“`, !/zu wenig/i.test(erg) && /stimmt mit der allgemeinen Rechnung überein/.test(erg), erg.slice(0, 400));
      }
    }
    const K = await wgFall({ ek1Art: 'kg', ek1Netto: 1400 }, 'kg ohne brutto');
    check('[kette-einkommen-kg] Krankengeld ohne Brutto: Prüfung wartet auf den Bruttobetrag (nichts erfunden)', /Es fehlen noch:.*Bruttobetrag für Krankengeld aus deinem Check/.test(K.A.txt('wg-erg')) && K.zeilen[0].brutto === '', K.A.txt('wg-erg').slice(0, 300));
    check('[kette-einkommen-kg] keine Skriptfehler', F.A.errors.length === 0 && K.A.errors.length === 0, F.A.errors.concat(K.A.errors));
  }

  console.log(fehler ? `${fehler} von ${n} Prüfungen fehlgeschlagen` : `Alle ${n} Prüfungen bestanden [kette-einkommen]`);
  process.exit(fehler ? 1 : 0);
})();
