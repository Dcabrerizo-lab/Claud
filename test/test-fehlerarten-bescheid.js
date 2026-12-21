// Fehlerarten aus Prüfrunde 4 (14.12.2026) – Test für die ganze Art, nicht nur den Einzelfall. Alle vier Bescheid-Prüfungen
// (Grundsicherungsgeld jc, Grundsicherung im Alter sa, Wohngeld wg, Kinderzuschlag fk), ausgelieferte Fassung SoLo (Start).
//  [fa-leer-betrag]    F4, Fehlerart „leeres Feld als 0“: Ohne Pflichtangaben (je Prüfung jedes Pflichtfeld einzeln leer) zeigt SoLo KEINEN Betrag,
//                      sondern „Es fehlen noch: …“. Ganz leeres Formular, nur Miete, eingelesener Widerspruchsbescheid. Gegenprobe: alles da → Ergebnis.
//  [fa-abzug-offen]    F5, Fehlerart „Pauschalabzug fest vorbelegt“ (§ 16 WoGG: 10 % für Steuern nur, wenn sie zu zahlen sind): jede offene
//                      Vorbelegung (Lohn 20/30 %, Rente 10/20 %, Azubi über der Minijob-Grenze 20/30 %, neue Zeile, Wechsel der Art) – korrekter
//                      Bescheid mit jeder zulässigen Variante „stimmt überein“, kein Widerspruchsgrund; zu kleiner Abzug wird weiter erkannt.
//                      Grundsicherungsgeld, Grundsicherung im Alter, Kinderzuschlag: korrekter Bescheid (unabhängig gerechnet) → kein Grund.
//  [fa-einkommensart]  F1, Fehlerart „Einkommensart aus dem Check fehlt in der Bescheid-Prüfung“: Azubi unter 25 (§ 11b Abs. 2b SGB II) im
//                      Grundsicherungsgeld; jede weitere Angabe des Checks (Unterhalt/Waisenrente/Einkommen der Kinder, Kapitalerträge, gezahlter
//                      Unterhalt, Zusatzrente, Eltern unter 25 in Ausbildung beim Kinderzuschlag) in jeder Prüfung: übernommen oder „nicht geprüft: …“,
//                      nie still ein Betrag; junge Erwachsene zählen mit. Gegenproben ohne diese Angaben.
//  Fable-Prüfung PR #366:
//  [fa-jahreswechsel]  Fehlerart „Wert nach heute statt nach Bescheidzeitraum“: alle vier Prüfungen liefern für denselben Bescheid am 10.12.2026 und am
//                      10.06.2027 dasselbe; Minijob-Grenze/Kindergeld nach dem Datum des Bescheids (Spanne über den Jahreswechsel), Datum aus der Oberfläche.
//  [fa-gesamtbewertung] Fehlerart „Ergebnisteil nicht in die Gesamtbewertung übernommen“: jedes Bescheid-Feld jeder Prüfung, falsch eingetragen, ergibt
//                      eine Abweichung (nie „stimmt überein“); Zahlbetrag 100 € zu niedrig in der Ansicht für Ratsuchende.
//  [fa-ausb-nein]      Check-Antwort „Nein“ zählt als nein; „bitte prüfen“ zeigt beide Werte („… oder …“) und die Frage, auch für Ratsuchende.
//  [fa-waisen]         Wohngeld: Waisenrente als eigene Art (0 %, 10 % passt), Hinweis.
//  [fa-abzug-person]   Wohngeld: Pauschalabzug je Person – Lohn und Rente einer Person teilen sich den Abzug (10 % bis 30 % passt).
//  [fa-texte-sprachen] Neue Texte der Bescheid-Prüfung in Deutsch, Einfacher Sprache, 12 Sprachen und Sie-Form; Anzeige auf Englisch.
//  [fa-wsb-abschnitt]  F6: Widerspruchsbescheid – Abschnitt „Widerspruch vorbereiten“ ganz weg (nur Datum und Klagefrist bleiben); normaler
//                      Bescheid danach → Abschnitt wieder da.
// Aufruf: UMFANG=start node scripts/build.js && node test/test-fehlerarten-bescheid.js
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const { testLizenzen, lizenzEinlesen, webcrypto } = require('./profi-testlizenz.js');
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
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, clear: () => { for (const k of Object.keys(mem)) delete mem[k]; }, key: (i) => Object.keys(mem)[i] || null, get length() { return Object.keys(mem).length; } }, configurable: true });
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      w.TextEncoder = globalThis.TextEncoder; w.TextDecoder = globalThis.TextDecoder;
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      w.addEventListener('error', (e) => errors.push(String((e.error && e.error.stack) || e.message)));
    }
  });
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
  const klick = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const feuer = (el) => { el.dispatchEvent(new w.Event('input', { bubbles: true })); el.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const setzeEl = (el, v) => { if (el.type === 'checkbox') el.checked = !!v; else el.value = v; feuer(el); };
  const setze = (id, v) => setzeEl($(id), v);
  const txt = (id) => ($(id) ? $(id).textContent.replace(/\s+/g, ' ').trim() : '');
  const oeffne = (art) => { klick($('goBriefe')); klick($('brief-' + art)); klick($('elSelbst')); };
  return { w, d, $, klick, setze, setzeEl, txt, oeffne, errors };
}
const ERG = { jc: 'bs-erg', sa: 'ga-erg', wg: 'wg-erg', fk: 'kz-erg' };
const TEIL = { jc: 'bs', sa: 'ga', wg: 'wg', fk: 'kz' };
const NAME = { jc: 'Grundsicherungsgeld', sa: 'Grundsicherung im Alter', wg: 'Wohngeld', fk: 'Kinderzuschlag' };
// Ein Betrag oder ein Urteil steht im Ergebnis (darf ohne Pflichtangaben nie erscheinen)
const BETRAG = /Nach SoLo|stimmt mit der allgemeinen Rechnung|Bei den eingetragenen Beträgen weicht|weicht dein Bescheid|Vermutlich|Keine (sichere )?Abweichung|Allgemeine Rechnung|Alles passt|Abweichung gefunden/;
const vis = (el) => { while (el) { if (el.hidden) return false; el = el.parentElement; } return true; };
const R = (A) => A.w.eval('Rules');
// Paket 1, Punkt 1 (21.12.2026): Fehlen Hauptbeträge des Bescheids, heißt es „Bei den eingetragenen Beträgen weicht … nicht ab“ (Test [p1-leer])
const STIMMT = { test: (e) => (/Betrag aus dem Bescheid fehlt/.test(e) ? /Bei den eingetragenen Beträgen weicht der Bescheid nicht von der allgemeinen Rechnung ab/.test(e) && !/stimmt mit der allgemeinen Rechnung überein/.test(e)
  : /stimmt mit der allgemeinen Rechnung überein/.test(e) && !/Bei den eingetragenen Beträgen weicht/.test(e)) }; // voll geprüft: „stimmt überein“, teilweise: nur der neue Satz
// erste Einkommenszeile Wohngeld (ohne Check gibt es noch keine: „Einkommen hinzufügen“)
const wgZ = (A) => { if (!A.$('wg-mitglieder').children.length) A.klick(A.$('wg-plus')); return A.$('wg-mitglieder').children[0]; };

(async () => {
  if (!fs.existsSync(DATEI)) { console.log('FEHLER dist fehlt: ' + DATEI + ' (vorher UMFANG=start node scripts/build.js)'); process.exit(1); }
  const html = fs.readFileSync(DATEI, 'utf8');
  const neu = async (art) => { const A = starte(html); await warte(30); A.oeffne(art); await warte(10); return A; };

  // ===================== [fa-leer-betrag] F4 =====================
  // Vollständige Eingaben je Prüfung (ohne Check, „Werte selbst eingeben“) und die Liste der Pflichtfelder; je Fall eines leer
  const AUFBAU = {
    jc: { voll: async (A) => {
      A.$('bs-personen').replaceChildren(); A.klick(A.$('bs-erw')); await warte(5);
      const i = A.$('bs-personen').lastElementChild.querySelectorAll('input'); A.setzeEl(i[0], 40); A.setzeEl(i[3], 0);
      A.setze('bs-miete', 500); A.setze('bs-heiz', 60); A.setze('bs-b-regel', R(A).RULES.regelbedarf.alleinstehend); A.setze('bs-b-kdu', 560); A.setze('bs-b-zahl', 900);
    }, leer: {
      Personen: (A) => { A.$('bs-personen').replaceChildren(); A.setze('bs-miete', 500); },
      Miete: (A) => A.setze('bs-miete', ''), Heizkosten: (A) => A.setze('bs-heiz', ''),
      Einkommen: (A) => A.setzeEl(A.$('bs-personen').lastElementChild.querySelectorAll('input')[3], ''),
      'Beträge aus dem Bescheid': (A) => { ['bs-b-regel', 'bs-b-kdu', 'bs-b-zahl'].forEach((id) => A.setze(id, '')); }
    } },
    sa: { voll: async (A) => { A.setze('ga-miete', 400); A.setze('ga-heiz', 60); A.setze('ga-rente1', 800); A.setze('ga-b-regel', R(A).RULES.regelbedarf.alleinstehend); A.setze('ga-b-zahl', 300); },
      leer: { Miete: (A) => A.setze('ga-miete', ''), Heizkosten: (A) => A.setze('ga-heiz', ''), Einkommen: (A) => A.setze('ga-rente1', ''),
        'Beträge aus dem Bescheid': (A) => { A.setze('ga-b-regel', ''); A.setze('ga-b-zahl', ''); } } },
    wg: { voll: async (A) => { A.setze('wg-n', 1); A.setze('wg-kalt', 500); A.setze('wg-stufe', '3'); A.setzeEl(wgZ(A).querySelector('input'), 900); },
      leer: { Personen: (A) => A.setze('wg-n', ''), Miete: (A) => A.setze('wg-kalt', ''), Mietenstufe: (A) => A.setze('wg-stufe', ''), Einkommen: (A) => A.setzeEl(wgZ(A).querySelector('input'), '') } },
    fk: { voll: async (A) => {
      A.$('kz-kinder').replaceChildren(); A.klick(A.$('kz-plus')); await warte(5);
      A.setzeEl(A.$('kz-kinder').lastElementChild.querySelector('input'), 5); A.setze('kz-zahl', '2'); A.setze('kz-wohn', 900); A.setze('kz-b1', 1800); A.setze('kz-n1', 1400); A.setze('kz-s2', 0); // Elternteil 2 ohne Einkommen: ausdrücklich 0 (Prüfrunde 9, Bescheid)
    }, leer: { 'Einkommen Elternteil 2': (A) => A.setze('kz-s2', ''),
      Eltern: (A) => A.setze('kz-zahl', ''), Kinder: (A) => { A.$('kz-kinder').replaceChildren(); A.setze('kz-wohn', 900); }, 'Alter des Kindes': (A) => A.setzeEl(A.$('kz-kinder').lastElementChild.querySelector('input'), ''),
      Wohnkosten: (A) => A.setze('kz-wohn', ''), Einkommen: (A) => { A.setze('kz-b1', ''); A.setze('kz-n1', ''); }
    } }
  };
  for (const art of ['jc', 'sa', 'wg', 'fk']) {
    // Ganz leer (Fund F4: Wohngeld zeigte „77,00 €“)
    { const A = await neu(art); const e = A.txt(ERG[art]);
      check(`[fa-leer-betrag] ${NAME[art]}: ganz leeres Formular → kein Betrag`, !BETRAG.test(e) && /Es fehlen noch|Bitte zuerst/.test(e), e.slice(0, 300)); }
    // Gegenprobe: alle Pflichtangaben → Ergebnis
    { const A = await neu(art); await AUFBAU[art].voll(A); await warte(5); const e = A.txt(ERG[art]);
      check(`[fa-leer-betrag] ${NAME[art]}: Gegenprobe alle Pflichtangaben → Ergebnis ohne „Es fehlen noch“`, BETRAG.test(e) && !/Es fehlen noch/.test(e), e.slice(0, 300)); }
    for (const [feld, leeren] of Object.entries(AUFBAU[art].leer)) {
      const A = await neu(art); await AUFBAU[art].voll(A); await warte(5); leeren(A); await warte(5);
      const e = A.txt(ERG[art]);
      check(`[fa-leer-betrag] ${NAME[art]}: Pflichtfeld „${feld}“ leer → kein Betrag, „Es fehlen noch“`, !BETRAG.test(e) && /Es fehlen noch|Bitte zuerst/.test(e), e.slice(0, 300));
      check(`[fa-leer-betrag] ${NAME[art]} „${feld}“ leer: keine Skriptfehler`, !A.errors.length, A.errors);
    }
  }
  // Wohngeld: nur Miete (Fund F4: „520,00 €“), Mietenstufe ohne Vorbelegung
  { const A = await neu('wg'); A.setze('wg-kalt', 600); const e = A.txt('wg-erg');
    check('[fa-leer-betrag] Wohngeld: nur Miete → kein Betrag', !BETRAG.test(e) && /Mietenstufe/.test(e) && /Einkommen im Haushalt/.test(e), e.slice(0, 300));
    check('[fa-leer-betrag] Wohngeld: Mietenstufe ohne Check nicht vorbelegt', A.$('wg-stufe').value === '', A.$('wg-stufe').value); }
  { const A = await neu('wg'); await AUFBAU.wg.voll(A); A.setze('wg-n', 0); const e = A.txt('wg-erg');
    check('[fa-leer-betrag] Wohngeld: Personen 0 → nicht still 1, „Es fehlen noch: Personen im Haushalt“', !BETRAG.test(e) && /Personen im Haushalt/.test(e), e.slice(0, 300)); }
  // „kein Einkommen“ ausdrücklich: Art „nur Unterhalt / kein Einkommen“ zählt als Angabe
  { const A = await neu('wg'); A.setze('wg-n', 1); A.setze('wg-kalt', 500); A.setze('wg-stufe', '2'); A.setzeEl(wgZ(A).querySelector('select'), 'ohne'); const e = A.txt('wg-erg');
    check('[fa-leer-betrag] Wohngeld: „kein Einkommen“ gewählt → Ergebnis', BETRAG.test(e) && !/Es fehlen noch/.test(e), e.slice(0, 300)); }
  // Eingelesener Widerspruchsbescheid (Wohngeld) ohne eigene Angaben → kein Betrag
  { const A = await neu('wg');
    A.w.PruefpaketLesen.fuelle('wg', { felder: { 'wg-b-wg': 120 }, unterart: 'wsb', datum: '2026-12-09' }, null); await warte(10);
    const e = A.txt('wg-erg');
    check('[fa-leer-betrag] Wohngeld: eingelesener Widerspruchsbescheid ohne eigene Angaben → kein Betrag', !BETRAG.test(e), e.slice(0, 300)); }
  // Aus dem Check mit „kein Einkommen“: ausdrücklich 0 → keine Sackgasse
  for (const art of ['jc', 'sa', 'wg', 'fk']) {
    const A = starte(html); await warte(30);
    A.w.__solo.set({ adults: 1, kids: 1, kidsU6: 1, kids14: 0, kidsAlter: true, miete: 800, heizkosten: 100, mietstufe: '3', vermoegen: 500, gebJahr: 1960, plz: '90419', ek1Art: 'ohne' });
    A.oeffne(art); await warte(10);
    const e = A.txt(ERG[art]);
    check(`[fa-leer-betrag] ${NAME[art]}: Check „kein Einkommen“ → Einkommen gilt als angegeben (kein „Einkommen … fehlt“)`, !/Einkommen( der| im)? (Personen|Haushalt|Eltern)? ?\(0|Rente oder anderes Einkommen \(0|Einkommen im Haushalt \(Art/.test(e), e.slice(0, 300));
  }

  // ===================== [fa-abzug-offen] F5 =====================
  const HHW = { adults: 1, kids: 0, kidsU6: 0, miete: 560, heizkosten: 60, mietstufe: '3', vermoegen: 100, plz: '90419', gebJahr: 1980 };
  const wgFall = async (s, A0) => {
    const A = A0 || starte(html); if (!A0) await warte(30);
    A.w.__solo.set(Object.assign({}, HHW, s)); A.oeffne('wg'); await warte(10);
    const zeilen = [...A.$('wg-mitglieder').children].map((tr) => ({ art: tr.querySelector('select').value, abzug: +tr.querySelectorAll('select')[1].value, brutto: +tr.querySelector('input').value, offen: tr.dataset.abzugOffen === '1' }));
    const amt = (abzug) => {
      const e = { personen: +A.$('wg-n').value || 1, stufe: +A.$('wg-stufe').value, bruttokalt: +A.$('wg-kalt').value, mitglieder: zeilen.map((z) => ({ art: z.art, brutto: z.brutto, abzug })) };
      const r = A.w.eval('BescheidWG').rechne(e, R(A));
      A.setze('wg-b-miete', r.miete); A.setze('wg-b-eink', r.einkommen); A.setze('wg-b-wg', r.wohngeld);
      return A.txt('wg-erg');
    };
    return { A, zeilen, amt };
  };
  const ABZUG_FAELLE = [
    ['Lohn über der Minijob-Grenze (Fund F5: 900/720 ohne Lohnsteuer)', { ek1Art: 'lohn', ek1Brutto: 900, ek1Netto: 720 }, 'lohn', 20],
    ['Lohn 1.100/860', { ek1Art: 'lohn', ek1Brutto: 1100, ek1Netto: 860 }, 'lohn', 20],
    ['Rente mit Brutto', { ek1Art: 'rente', ek1Brutto: 1000, ek1Netto: 890, gebJahr: 1955 }, 'rente', 10],
    ['Azubi über der Minijob-Grenze (Kennung bleibt)', { ek1Art: 'lohn', ek1Brutto: 1000, ek1Netto: 790, ausbildung: 'ich', babBetrieb: true, gebJahr: 2005 }, 'lohn', 20]
  ];
  for (const [name, s, art, basis] of ABZUG_FAELLE) {
    const F = await wgFall(s);
    check(`[fa-abzug-offen] Wohngeld ${name}: ${basis} % vorbelegt, offen (${basis + 10} % passt ebenfalls)`, F.zeilen.length === 1 && F.zeilen[0].art === art && F.zeilen[0].abzug === basis && F.zeilen[0].offen, F.zeilen);
    for (const ab of [basis, basis + 10]) {
      const e = F.amt(ab);
      check(`[fa-abzug-offen] Wohngeld ${name}: korrekter Bescheid mit ${ab} % stimmt überein, kein „zu wenig“`, STIMMT.test(e) && !/weicht|zu wenig/i.test(e), e.slice(0, 400));
    }
    const falsch = F.amt(basis - 10);
    check(`[fa-abzug-offen] Wohngeld ${name}: Gegenprobe Bescheid mit zu kleinem Abzug (${basis - 10} %) wird weiter erkannt`, /weicht/.test(falsch) && !STIMMT.test(falsch), falsch.slice(0, 400));
    check(`[fa-abzug-offen] Wohngeld ${name}: Abweichung zeigt beide möglichen Werte („… oder …“), nicht nur einen`, /Allgemeine Rechnung: [\d.,]+ € oder [\d.,]+ €/.test(falsch), falsch.slice(0, 400));
  }
  {
    const F = await wgFall({ ek1Art: 'lohn', ek1Brutto: 900, ek1Netto: 720 });
    check('[fa-abzug-offen] Wohngeld: Hinweis „Ob du Lohnsteuer zahlst, weiß SoLo nicht … 20 % … 30 % ebenfalls“ sichtbar', vis(F.A.$('wg-lohn-hinweis')) && /20 %.*30 % ebenfalls als passend/.test(F.A.txt('wg-lohn-hinweis')));
    F.A.setzeEl(F.A.$('wg-mitglieder').children[0].querySelectorAll('select')[1], '30');
    check('[fa-abzug-offen] Wohngeld: nach eigener Wahl des Abzugs kein „SoLo rechnet mit …“-Hinweis', !vis(F.A.$('wg-lohn-hinweis')));
  }
  // Neue, leere Zeile und Wechsel der Art (ohne Check): offen vorbelegt, nicht fest
  {
    const A = await neu('wg'); const tr = wgZ(A), s = tr.querySelectorAll('select');
    check('[fa-abzug-offen] Wohngeld: neue Zeile „Lohn“ 20 % offen (nicht fest 30 %)', s[0].value === 'lohn' && s[1].value === '20' && tr.dataset.abzugOffen === '1', [s[0].value, s[1].value, tr.dataset.abzugOffen]);
    A.setzeEl(s[0], 'rente');
    check('[fa-abzug-offen] Wohngeld: Art auf Rente gewechselt → 10 % offen', s[1].value === '10' && tr.dataset.abzugOffen === '1', [s[1].value, tr.dataset.abzugOffen]);
    A.setzeEl(s[0], 'kg');
    check('[fa-abzug-offen] Wohngeld: Art auf Krankengeld gewechselt → 10 % fest (WoGVwV 16.12 Abs. 6)', s[1].value === '10' && !tr.dataset.abzugOffen, [s[1].value, tr.dataset.abzugOffen]);
    A.setzeEl(s[1], '30'); A.setzeEl(s[0], 'lohn');
    check('[fa-abzug-offen] Wohngeld: selbst gewählter Abzug bleibt beim Wechsel der Art', s[1].value === '30' && !tr.dataset.abzugOffen, [s[1].value, tr.dataset.abzugOffen]);
  }
  // Profi: Widerspruch nennt nie „10 % für Steuern“ als sicheren Grund
  {
    const T = await testLizenzen();
    const A = starte(T.html(html)); await warte(300);
    await lizenzEinlesen(A.w, T.gueltig);
    for (let i = 0; i < 100 && !A.$('beratungBtn'); i++) await warte(20);
    if (A.$('beratungBtn')) A.klick(A.$('beratungBtn')); await warte(50);
    const F = await wgFall({ ek1Art: 'lohn', ek1Brutto: 900, ek1Netto: 720 }, A);
    let e = F.amt(30);
    A.setze('wg-datum', new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10)); A.setze('wg-name', 'Test');
    A.klick(A.$('wg-wid-mach')); await warte(20);
    let wid = A.$('wg-wid-text').value;
    check('[fa-abzug-offen] Profi: Bescheid mit 30 % (Lohnsteuer gezahlt) → keine Abweichung, Widerspruch ohne Pauschalabzug-Grund (Fund F5)', /Keine Abweichung/.test(e) && !/Pauschalabzug/.test(wid), [e.slice(0, 200), wid.slice(0, 600)]);
    e = F.amt(10); A.klick(A.$('wg-wid-mach')); await warte(20); wid = A.$('wg-wid-text').value;
    check('[fa-abzug-offen] Profi: Bescheid mit 10 % → Grund nennt den Abzug nur „soweit sie zu zahlen sind“', /zu wenig/.test(e) && /Pauschalabzugs nach § 16 WoGG \(je 10 % für Steuern, Kranken- und Pflegeversicherung, Rentenversicherung, soweit sie zu zahlen sind\)/.test(wid), [e.slice(0, 200), wid.slice(0, 900)]);
    check('[fa-abzug-offen] Profi: keine Skriptfehler', !A.errors.length, A.errors);
  }
  // Grundsicherungsgeld, Grundsicherung im Alter, Kinderzuschlag: korrekter Bescheid (unabhängig gerechnet) → kein erfundener Grund
  {
    const A = await neu('jc'); const RR = R(A).RULES;
    A.$('bs-personen').replaceChildren(); A.klick(A.$('bs-erw')); await warte(5);
    const i = A.$('bs-personen').lastElementChild.querySelectorAll('input'); A.setzeEl(i[0], 40); A.setzeEl(i[1], 900); A.setzeEl(i[2], 700);
    // § 11b Abs. 2, 3 SGB II: 100 € + 20 % von 100–520 € + 30 % von 520–900 € = 298 €; anzurechnen 700 − 298 = 402 €
    A.setze('bs-b-regel', RR.regelbedarf.alleinstehend); A.setze('bs-b-eink', 402);
    let e = A.txt('bs-erg');
    check('[fa-abzug-offen] Grundsicherungsgeld: korrekter Bescheid (Freibetrag 298 €) stimmt überein', STIMMT.test(e) && !/weicht dein Bescheid/.test(e), e.slice(0, 400));
    A.setze('bs-b-eink', 500); e = A.txt('bs-erg');
    check('[fa-abzug-offen] Grundsicherungsgeld: Gegenprobe zu hoch angerechnet → weicht ab', /weicht/.test(e), e.slice(0, 300));
  }
  {
    const A = await neu('sa'); const RR = R(A).RULES;
    A.setze('ga-miete', 400); A.setze('ga-heiz', 60); A.setze('ga-rente1', 800); A.setze('ga-lohn1', 300);
    const frei = Math.min(0.3 * 300, 0.5 * RR.regelbedarf.alleinstehend); // § 82 Abs. 3 SGB XII
    A.setze('ga-b-regel', RR.regelbedarf.alleinstehend); A.setze('ga-b-eink', Math.round((800 + 300 - frei) * 100) / 100);
    const e = A.txt('ga-erg');
    check('[fa-abzug-offen] Grundsicherung im Alter: korrekter Bescheid (30 % vom Lohn frei) stimmt überein', STIMMT.test(e) && !/weicht dein Bescheid/.test(e), e.slice(0, 400));
  }
  {
    const A = await neu('fk');
    A.$('kz-kinder').replaceChildren(); A.klick(A.$('kz-plus')); await warte(5);
    A.setzeEl(A.$('kz-kinder').lastElementChild.querySelector('input'), 5); A.setze('kz-zahl', '2'); A.setze('kz-wohn', 900); A.setze('kz-b1', 1800); A.setze('kz-n1', 1400);
    // § 11b SGB II mit Kind (Deckel 1.500 €): 100 + 84 + 144 + 50 = 378 €; anzurechnen 1.400 − 378 = 1.022 €
    A.setze('kz-b-eink', 1022);
    const e = A.txt('kz-erg');
    check('[fa-abzug-offen] Kinderzuschlag: korrekter Bescheid (Freibetrag 378 €) – Einkommen passt, kein Grund', !/Angerechnetes Einkommen der Eltern|Einkommen der Eltern.{0,40}weicht/.test(e) && !/zu wenig/.test(e), e.slice(0, 400));
  }

  // ===================== [fa-einkommensart] F1 =====================
  const AZ = { adults: 1, kids: 0, kidsU6: 0, miete: 500, heizkosten: 60, mietstufe: '3', vermoegen: 100, plz: '90419', ek1Art: 'lohn', ek1Brutto: 500, ek1Netto: 420, ausbildung: 'ich', babBetrieb: true, gebJahr: 2005 };
  const jcFall = async (s, bEink) => {
    const A = starte(html); await warte(30); A.w.__solo.set(s); A.oeffne('jc'); await warte(10);
    A.setze('bs-b-regel', R(A).RULES.regelbedarf.alleinstehend); A.setze('bs-b-eink', bEink); return A;
  };
  { const A = await jcFall(AZ, 240); const e = A.txt('bs-erg');
    check('[fa-einkommensart] Grundsicherungsgeld Azubi unter 25 (Fund F1): Bescheid mit normalem Freibetrag (240 €) → weicht ab, kein „stimmt“', /weicht/.test(e) && !STIMMT.test(e) && /§ 11b Abs\. 2b SGB II/.test(e), e.slice(0, 400)); }
  { const A = await jcFall(AZ, 0); const e = A.txt('bs-erg');
    check('[fa-einkommensart] Grundsicherungsgeld Azubi unter 25: korrekter Bescheid (0 €, bis Minijob-Grenze frei) stimmt überein', STIMMT.test(e), e.slice(0, 400)); }
  { const A = await jcFall(Object.assign({}, AZ, { ek1Brutto: 900, ek1Netto: 700 }), 0); const e = A.txt('bs-erg');
    // 603 € + 30 % von 520–900 € = 717 € frei ≥ 700 € netto → 0 € (§ 11b Abs. 2b, Abs. 3 Satz 4)
    check('[fa-einkommensart] Grundsicherungsgeld Azubi 900/700: 0 € angerechnet stimmt (Stufe 20 % entfällt, 30 % bleibt)', STIMMT.test(e), e.slice(0, 400)); }
  { const A = await jcFall(Object.assign({}, AZ, { gebJahr: 1990 }), 240); const e = A.txt('bs-erg');
    check('[fa-einkommensart] Gegenprobe Azubi über 25: normaler Freibetrag (240 €) stimmt, kein Hinweis § 11b Abs. 2b', STIMMT.test(e) && !A.$('bs-erg').querySelector('[data-t="pb.bs.2b"]'), e.slice(0, 400)); }
  { const s = Object.assign({}, AZ); delete s.gebJahr; const A = await jcFall(s, 240); const e = A.txt('bs-erg');
    check('[fa-einkommensart] Azubi ohne Geburtsjahr: erst das Alter (kein Betrag)', /Alter von Person 1/.test(e) && !BETRAG.test(e), e.slice(0, 300)); }
  { // ohne Angabe zur Ausbildung, unter 25 (Zeile selbst eingetragen): normaler Freibetrag ist nur „bitte prüfen“, nie „stimmt“
    const A = await neu('jc'); A.$('bs-personen').replaceChildren(); A.klick(A.$('bs-erw')); await warte(5);
    const i = A.$('bs-personen').lastElementChild.querySelectorAll('input'); A.setzeEl(i[0], 21); A.setzeEl(i[1], 500); A.setzeEl(i[2], 420);
    A.setze('bs-b-regel', R(A).RULES.regelbedarf.alleinstehend); A.setze('bs-b-eink', 240);
    const e = A.txt('bs-erg');
    check('[fa-einkommensart] unter 25, Ausbildung unbekannt: normaler Freibetrag → kein „stimmt“, Hinweis möglich', !STIMMT.test(e) && /weicht/.test(e), e.slice(0, 400));
    A.setze('bs-b-eink', 0);
    check('[fa-einkommensart] unter 25, Ausbildung unbekannt: 0 € (Abs. 2b) passt', STIMMT.test(A.txt('bs-erg')), A.txt('bs-erg').slice(0, 300));
  }
  // Weitere Angaben des Checks: je Prüfung übernommen oder „nicht geprüft: …“ (kein Betrag, bis der Haken gesetzt ist)
  const HHK = { adults: 1, kids: 1, kidsU6: 1, kids14: 0, kidsAlter: true, miete: 800, heizkosten: 100, mietstufe: '3', vermoegen: 500, gebJahr: 1985, plz: '90419', ek1Art: 'lohn', ek1Brutto: 2000, ek1Netto: 1500 };
  const WEITERE = [
    ['Unterhalt der Kinder, ein Kind (übernommen)', { unterhalt: 300 }, []],
    ['Unterhalt der Kinder, zwei Kinder', { unterhalt: 300, kids: 2, kidsU6: 2 }, ['jc', 'fk']],
    ['Waisenrente, ein Kind (übernommen)', { waisen: 200 }, []],
    ['Waisenrente, zwei Kinder', { waisen: 200, kids: 2, kidsU6: 2 }, ['jc', 'fk']],
    ['Einkommen der Kinder', { kindEink: 400 }, ['jc', 'wg', 'fk']],
    ['gezahlter Unterhalt', { uzBetrag: 150, uzAn: 'k1' }, ['jc', 'wg', 'fk']],
    ['Kapitalerträge', { kapErtrag: 1200 }, ['jc', 'sa', 'wg', 'fk']],
    ['Betriebs-/Privatrente', { ek1Art: 'rente', ek1Brutto: 1000, ek1Netto: 900, zusatzRente: 200, gebJahr: 1955, kids: 0, kidsU6: 0 }, []],
    ['Eltern unter 25 in Ausbildung (Kinderzuschlag)', { ausbildung: 'ich', babBetrieb: true, gebJahr: 2004, ek1Brutto: 1200, ek1Netto: 950 }, ['fk']],
    ['ohne weitere Angaben (Gegenprobe)', {}, []]
  ];
  for (const [name, extra, wo] of WEITERE) {
    for (const art of ['jc', 'sa', 'wg', 'fk']) {
      const A = starte(html); await warte(30); A.w.__solo.set(Object.assign({}, HHK, extra)); A.oeffne(art); await warte(10);
      const e = A.txt(ERG[art]), ok = A.$(TEIL[art] + '-ungepr-ok');
      if (wo.includes(art)) {
        check(`[fa-einkommensart] ${name} → ${NAME[art]}: „nicht geprüft: …“, kein Betrag`, /nicht geprüft: /.test(e) && !BETRAG.test(e) && !!ok, e.slice(0, 400));
        if (ok) { A.setzeEl(ok, true); await warte(5);
          const e2 = A.txt(ERG[art]);
          check(`[fa-einkommensart] ${name} → ${NAME[art]}: nach dem Haken nicht mehr in „Es fehlen noch“, Hinweis bleibt als „selbst eingetragen“ beim Ergebnis`, !/nicht geprüft: /.test(e2) && (!BETRAG.test(e2) || /Selbst eingetragen oder mit einer Beratung geklärt: [^.]*(Kinder|Unterhalt|Kapital|Rente|Ausbildung)/.test(e2)), e2.slice(0, 400)); }
      } else check(`[fa-einkommensart] ${name} → ${NAME[art]}: nichts „nicht geprüft“ (übernommen oder nicht anrechenbar)`, !/nicht geprüft: /.test(e) && !ok, e.slice(0, 300));
      check(`[fa-einkommensart] ${name} → ${NAME[art]}: keine Skriptfehler`, !A.errors.length, A.errors);
    }
  }
  { // Unterhalt bei genau einem Kind in dessen Zeile (Kinderzuschlag, Grundsicherungsgeld; Fable PR #366)
    const A = starte(html); await warte(30); A.w.__solo.set(Object.assign({}, HHK, { unterhalt: 300 })); A.oeffne('fk'); await warte(10);
    check('[fa-einkommensart] Kinderzuschlag: Unterhalt bei einem Kind in der Kind-Zeile', A.$('kz-kinder').children[0].querySelectorAll('input')[1].value === '300', A.$('kz-kinder').children[0].querySelectorAll('input')[1].value);
    const B = starte(html); await warte(30); B.w.__solo.set(Object.assign({}, HHK, { unterhalt: 300 })); B.oeffne('jc'); await warte(10);
    const kz = [...B.$('bs-personen').children].find((tr) => tr.dataset.rolle === 'kind');
    check('[fa-einkommensart] Grundsicherungsgeld: Unterhalt bei einem Kind als anderes Einkommen des Kindes', kz && kz.querySelectorAll('input')[3].value === '300');
    const C = starte(html); await warte(30); C.w.__solo.set(Object.assign({}, HHK, { adults: 2, ek2Art: 'lohn', ek2Brutto: 1000, ek2Netto: 780 })); C.oeffne('fk'); await warte(10);
    check('[fa-einkommensart] Kinderzuschlag: zweiter Elternteil mit Lohn → Hinweis § 11b Abs. 2b (nicht gefragt), kein Haken nötig', /zweite Elternteil unter 25/.test(C.txt('kz-erg')) && !C.$('kz-ungepr-ok'), C.txt('kz-erg').slice(0, 300));
  }
  { // Zusatzrente: seit der vierten Runde 9 übernommen und von der gesetzlichen Rente getrennt (vorher „nicht geprüft“), Brutto-Summe nie als gesetzliche Rente
    const A = starte(html); await warte(30); A.w.__solo.set(Object.assign({}, HHK, { ek1Art: 'rente', ek1Brutto: 1000, ek1Netto: 900, zusatzRente: 200, gebJahr: 1955, kids: 0, kidsU6: 0 })); A.oeffne('sa'); await warte(10);
    check('[fa-einkommensart] Grundsicherung im Alter: Betriebsrente 200 € getrennt von der gesetzlichen Rente 700 €', A.$('ga-rente1').value === '700' && A.$('ga-zus1').value === '200' && A.$('ga-brutto1').value === '', [A.$('ga-rente1').value, A.$('ga-zus1').value, A.$('ga-brutto1').value]);
  }
  { // Unterhalt der Kinder im Wohngeld übernommen (Zeile ohne Pauschalabzug)
    const A = starte(html); await warte(30); A.w.__solo.set(Object.assign({}, HHK, { unterhalt: 300 })); A.oeffne('wg'); await warte(10);
    check('[fa-einkommensart] Wohngeld: Unterhalt der Kinder als Zeile übernommen', [...A.$('wg-mitglieder').children].some((tr) => tr.querySelectorAll('input')[1].value === '300'));
  }
  { // junge Erwachsene im Haushalt zählen mit (Alter wird erfragt, nicht geraten)
    const A = starte(html); await warte(30); A.w.__solo.set(Object.assign({}, HHK, { young: 1 })); A.oeffne('wg'); await warte(10);
    check('[fa-einkommensart] Wohngeld: junge Erwachsene zählen bei den Personen mit', A.$('wg-n').value === '3', A.$('wg-n').value);
    const C = starte(html); await warte(30); C.w.__solo.set(HHK); C.oeffne('wg'); await warte(10);
    check('[fa-leer-betrag] Wohngeld: Personenzahl aus dem Check übernommen (vorher fest 1)', C.$('wg-n').value === '2', C.$('wg-n').value);
    const B = starte(html); await warte(30); B.w.__solo.set(Object.assign({}, HHK, { young: 1 })); B.oeffne('jc'); await warte(10);
    check('[fa-einkommensart] Grundsicherungsgeld: junger Erwachsener als Zeile, Alter wird erfragt', B.$('bs-personen').children.length === 3 && /Alter jedes Kindes/.test(B.txt('bs-erg')), [B.$('bs-personen').children.length, B.txt('bs-erg').slice(0, 200)]);
  }

  // ===================== Fable PR #366 =====================
  // Prüftag festlegen (Date im Fenster ersetzen), dann fn ausführen
  const amTag = (A, iso, fn) => {
    const D = A.w.Date, t = new D(iso + 'T12:00:00Z').getTime();
    class F extends D { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } }
    A.w.Date = F; try { return fn(); } finally { A.w.Date = D; }
  };
  // [fa-jahreswechsel] alle vier Prüfungen: gleicher Bescheid, Prüftag 2026 und 2027 → gleiches Ergebnis
  {
    const A = await neu('jc'); const RU = A.w.eval('Rules'), RR = RU.RULES;
    const S = A.w.eval('BescheidSGB2'), G = A.w.eval('BescheidGSA'), W = A.w.eval('BescheidWG'), K = A.w.eval('BescheidKiZ');
    const kurzR = (r) => JSON.stringify((r.posten || []).map((p) => [p.key, p.wirkung, p.erwartet, p.erwartetAlt || null]));
    const F = {
      sgb2: (datum) => S.pruefe({ datum, personen: [{ rolle: 'erw', alter: 20, ausb: 'ja', brutto: 1000, netto: 800 }, { rolle: 'kind', alter: 5 }], miete: { tatsaechlich: 500, heizung: 60 }, bescheid: { regel: RR.regelbedarf.alleinstehend, einkommen: 53, kindergeld: RR.kindergeld, zahlbetrag: 900 } }, RU),
      gsa: () => G.pruefe({ personen: [{ renteNetto: 900, renteBrutto: 1000, lohnNetto: 300 }], miete: { tatsaechlich: 400, heizung: 60 }, bescheid: { regel: RR.regelbedarf.alleinstehend, einkommen: 1110, zahlbetrag: 300 } }, RU),
      // mit Datum des Bescheids: ohne Datum zählt bei Wohngeld bewusst das heutige Datum (Wohngeldreform 2027, Nachprüfung Fable #373, [wg-reform27-check])
      wg: (datum) => W.pruefe({ datum, personen: 2, stufe: 3, bruttokalt: 600, mitglieder: [{ art: 'lohn', brutto: 620, abzug: 0, abzugOffen: true, minijob: true }], bescheid: { einkommen: 500, wohngeld: 300 } }, RU),
      kiz: (datum) => K.pruefe({ datum, eltern: [{ brutto: 1800, netto: 1400 }], kinder: [{ alter: 16, eigenes: 620 }], wohnkosten: 900, bescheid: { einkommen: 1022, kiz: 250 } }, RU)
    };
    for (const [name, f] of Object.entries(F)) for (const datum of ['2025-06-15', '2026-01-15', '2026-03-15', '2026-11-20', '2027-03-15', '2027-12-15']) {
      const a = kurzR(amTag(A, '2026-12-10', () => f(datum))), b = kurzR(amTag(A, '2027-06-10', () => f(datum)));
      check(`[fa-jahreswechsel] ${name}: Bescheid vom ${datum} – Ergebnis am 10.12.2026 und am 10.06.2027 gleich`, a === b, [a, b]);
    }
    // Grundsicherungsgeld Azubi 1.000/800: 2026er Bescheid (Grenze 603 €, 53 € anzurechnen) bleibt 2027 „passt“; 2027er Bescheid mit 633 € (23 €)
    const f603 = RU.sgb2Freibetrag2b(1000, false, RR.minijob), f633 = RU.sgb2Freibetrag2b(1000, false, RR.minijob2027);
    const ein = (datum, eink, heute) => amTag(A, heute, () => S.pruefe({ datum, personen: [{ rolle: 'erw', alter: 20, ausb: 'ja', brutto: 1000, netto: 800 }], miete: { tatsaechlich: 400, heizung: 50 }, bescheid: { regel: RR.regelbedarf.alleinstehend, einkommen: eink } }, RU).posten.find((p) => p.key === 'einkommen'));
    check('[fa-jahreswechsel] Bescheid Januar 2026 (603 €), geprüft 2027: passt (Fund Fable: vorher „höchstens 23 €“)', ein('2026-01-10', 800 - f603, '2027-02-01').wirkung === 'passt', ein('2026-01-10', 800 - f603, '2027-02-01'));
    // Fable-Nachprüfung: vor 02/2026 kein sicheres Urteil (2025 galten andere Werte); ab 02/2027 auch 603 € (rückwirkende Festsetzung für 2026)
    check('[fa-jahreswechsel] Bescheid Januar 2026, anderer Wert → nie zu wenig/zu viel (innerhalb der Spanne passt, sonst „bitte prüfen“)', ['passt', 'pruefen'].includes(ein('2026-01-10', 800 - f633, '2027-02-01').wirkung) && ein('2026-01-10', 300, '2027-02-01').wirkung === 'pruefen' && ein('2026-01-10', 5, '2027-02-01').wirkung === 'pruefen');
    check('[fa-jahreswechsel] Bescheid Juni 2025 (2025er Grenze 556 €) → nur „bitte prüfen“', ein('2025-06-10', 800 - Math.min(800, RU.sgb2Freibetrag2b(1000, false, 556)), '2026-12-10').wirkung !== 'zuWenig' && ein('2025-06-10', 300, '2026-12-10').wirkung === 'pruefen');
    check('[fa-jahreswechsel] Bescheid März 2027 (633 €), geprüft 2026: passt', ein('2027-03-01', 800 - f633, '2026-12-10').wirkung === 'passt');
    check('[fa-jahreswechsel] Bescheid März 2027 mit 603 € (rückwirkend für 2026): passt (Fable-Nachprüfung, vorher „zu wenig“)', ein('2027-03-01', 800 - f603, '2026-12-10').wirkung === 'passt');
    check('[fa-jahreswechsel] Bescheid Dezember 2027: 603 € und 633 € passen', ein('2027-12-01', 800 - f603, '2027-12-10').wirkung === 'passt' && ein('2027-12-01', 800 - f633, '2026-12-10').wirkung === 'passt');
    check('[fa-jahreswechsel] Bescheid 2028 → nur „bitte prüfen“', ein('2028-03-01', 300, '2026-12-10').wirkung === 'pruefen');
    // Alle vier Prüfungen: Bescheid 06/2025 und 01/2026 mit verfälschten Feldern → keine sichere Abweichung, kein „zu wenig im Monat“, Kennung jahrUnsicher
    const ALLE = {
      Grundsicherungsgeld: (datum) => S.pruefe({ datum, personen: [{ rolle: 'erw', alter: 40, brutto: 900, netto: 700 }, { rolle: 'kind', alter: 5 }], miete: { tatsaechlich: 500, heizung: 60 }, bescheid: { regel: 700, kindergeld: 300, einkommen: 600, zahlbetrag: 400 } }, RU),
      'Grundsicherung im Alter': (datum) => G.pruefe({ datum, personen: [{ renteNetto: 900 }], miete: { tatsaechlich: 400, heizung: 60 }, bescheid: { regel: 400, einkommen: 1100, zahlbetrag: 50 } }, RU),
      Wohngeld: (datum) => W.pruefe({ datum, personen: 2, stufe: 3, bruttokalt: 600, mitglieder: [{ art: 'lohn', brutto: 1600, abzug: 30 }], bescheid: { einkommen: 1500, wohngeld: 20 } }, RU),
      Kinderzuschlag: (datum) => K.pruefe({ datum, eltern: [{ brutto: 1800, netto: 1400 }], kinder: [{ alter: 5 }], wohnkosten: 900, bescheid: { einkommen: 1300, kiz: 50 } }, RU)
    };
    for (const [name, f] of Object.entries(ALLE)) {
      for (const datum of ['2025-06-15', '2026-01-15']) {
        const r = f(datum);
        check(`[fa-jahreswechsel] ${name}: Bescheid vom ${datum} (Werte unbekannt) → nur „bitte prüfen“, kein „zu wenig im Monat“, keine Begründung aus Zahlen`, r.jahrUnsicher === true && !r.posten.some((p) => p.wirkung === 'zuWenig' || p.wirkung === 'zuViel') && r.posten.some((p) => p.wirkung === 'pruefen') && !r.zuWenigImMonat && !r.gruende.some((g) => g.frageRs === 'jahr'), r.posten.map((p) => [p.key, p.wirkung]));
      }
      for (const datum of ['2026-06-15', '2027-03-15', '2027-12-15']) {
        const r0 = f(datum);
        // [wg-reform27] Wohngeldreform 2027 (Prüfrunde 5 O1, 15.12.2026): Ohne geltendes Gesetz (Schalter aus) Wohngeld-Bescheide ab 01/2027 nie sicher.
        // Mit Schalter (seit 19.12.2026 eingepflegt) rechnet die Prüfung mit den neuen Regeln und erkennt Abweichungen sicher (Zeile darunter, [wg-27]).
        if (name === 'Wohngeld' && datum >= '2027') {
          const an = RU.RULES.wogg2027; RU.RULES.wogg2027 = { verkuendet: false }; let r; try { r = f(datum); } finally { RU.RULES.wogg2027 = an; }
          check(`[wg-reform27] Wohngeld: Bescheid vom ${datum} → nur „bitte prüfen“ mit Hinweis Wohngeldreform, kein „zu wenig im Monat“`, r.wgReform === true && !r.posten.some((p) => p.wirkung === 'zuWenig' || p.wirkung === 'zuViel') && r.posten.some((p) => p.wirkung === 'pruefen' && p.frageRs === 'wgreform') && !r.zuWenigImMonat, r.posten.map((p) => [p.key, p.wirkung]));
        }
        const r = r0;
        check(`[fa-jahreswechsel] ${name}: Bescheid vom ${datum} (bekannter Zeitraum) → Abweichungen sicher erkannt`, !r.jahrUnsicher && !r.wgReform && r.posten.some((p) => p.wirkung === 'zuWenig' || p.wirkung === 'zuViel'), r.posten.map((p) => [p.key, p.wirkung]));
      }
      // Gegenprobe Wohngeld Dezember 2026 (alte Werte gelten sicher): weiter sichere Abweichung, kein Reform-Hinweis; passender Bescheid 2027 bleibt „passt“
      if (name === 'Wohngeld') {
        const r = f('2026-12-15');
        check('[wg-reform27] Gegenprobe: Wohngeld-Bescheid vom 2026-12-15 → Abweichung sicher, kein Reform-Hinweis', !r.wgReform && r.posten.some((p) => p.wirkung === 'zuWenig' || p.wirkung === 'zuViel'), r.posten.map((p) => [p.key, p.wirkung]));
        const soll = W.pruefe({ datum: '2026-12-15', personen: 2, stufe: 3, bruttokalt: 600, mitglieder: [{ art: 'lohn', brutto: 1600, abzug: 30 }], bescheid: {} }, RU).rechnung || {};
        const r2 = W.pruefe({ datum: '2027-02-01', personen: 2, stufe: 3, bruttokalt: 600, mitglieder: [{ art: 'lohn', brutto: 1600, abzug: 30 }], bescheid: { wohngeld: soll.wohngeld } }, RU);
        check('[wg-reform27] Gegenprobe: Wohngeld-Bescheid 2027 mit den alten Werten → kein erfundenes „zu wenig“', soll.wohngeld > 0 && !r2.posten.some((p) => p.wirkung === 'zuWenig' || p.wirkung === 'zuViel') && !r2.zuWenigImMonat, [soll.wohngeld, r2.posten.map((p) => [p.key, p.wirkung])]);
      }
    }
    check('[fa-jahreswechsel] Bescheid Juni 2026 (Monate 2026 und 2027): 603 € und 633 € passen', ein('2026-06-01', 800 - f603, '2027-02-01').wirkung === 'passt' && ein('2026-06-01', 800 - f633, '2026-07-01').wirkung === 'passt');
    // Kindergeld: Wert nach dem Bescheidzeitraum (2027er Wert nur, wenn verkündet; hier für den Test eingeschaltet)
    // Schalter „Recht geltend“ wie in test-faelle.js umschalten (Rules.kindergeldFuer liest ihn), danach zurück
    const kg = (datum, heute, wert) => { Object.assign(RR.estr2027, { verkuendet: true, fundstelle: 'BGBl. 2027 I Nr. 1' }); try { return amTag(A, heute, () => S.pruefe({ datum, personen: [{ rolle: 'erw', alter: 40 }, { rolle: 'kind', alter: 5 }], miete: { tatsaechlich: 400, heizung: 50 }, bescheid: { regel: RR.regelbedarf.alleinstehend, kindergeld: wert } }, RU).posten.find((p) => p.key === 'kindergeld')); } finally { RR.estr2027.verkuendet = false; delete RR.estr2027.fundstelle; } };
    check('[fa-jahreswechsel] Kindergeld 2026er Bescheid, geprüft 2027 (2027er Wert verkündet): 2026er Betrag passt', kg('2026-01-10', '2027-03-01', RR.kindergeld).wirkung === 'passt', kg('2026-01-10', '2027-03-01', RR.kindergeld));
    check('[fa-jahreswechsel] Kindergeld 2027er Bescheid, geprüft 2026: 2027er Betrag passt', kg('2027-03-10', '2026-12-10', RR.estr2027.kindergeld).wirkung === 'passt');
    // Datum kommt aus der Oberfläche (bs-datum)
    const B = starte(html); await warte(30); B.w.__solo.set(Object.assign({}, AZ, { ek1Brutto: 1000, ek1Netto: 800 })); B.oeffne('jc'); await warte(10);
    B.setze('bs-b-regel', RR.regelbedarf.alleinstehend); B.setze('bs-b-eink', Math.round((800 - f603) * 100) / 100);
    B.setze('bs-datum', '2027-03-01');
    check('[fa-jahreswechsel] Oberfläche: Datum 03/2027, Bescheid mit 603 € → stimmt (Spanne)', STIMMT.test(B.txt('bs-erg')), B.txt('bs-erg').slice(0, 300));
    B.setze('bs-b-eink', 300); B.setze('bs-datum', '2026-06-01');
    check('[fa-jahreswechsel] Oberfläche: Datum 06/2026, zu viel angerechnet → weicht ab, kein Jahreshinweis', /weicht/.test(B.txt('bs-erg')) && !B.$('bs-erg').querySelector('.pp-jahr'), B.txt('bs-erg').slice(0, 300));
    B.setze('bs-datum', '2025-06-01');
    const ej = B.txt('bs-erg');
    check('[fa-jahreswechsel] Oberfläche: Datum 06/2025 → Hinweis „kennt SoLo nicht alle Beträge sicher“ und Frage, Datum löst Neuberechnung aus', /nicht alle Beträge sicher/.test(ej) && /Welche Beträge galten im Zeitraum des Bescheids/.test(ej), ej.slice(0, 500));
    // Quelltext: keine Bescheid-Prüfung entscheidet einen Jahreswert nach new Date() ohne Bescheiddatum
    const quelle = (f) => fs.readFileSync(path.join(__dirname, '..', 'erweiterungen', f), 'utf8');
    ['bescheid-sgb2.js', 'bescheid-gsa.js', 'bescheid-wg.js', 'bescheid-kiz.js'].forEach((f) => {
      const q = quelle(f), stellen = (q.match(/new Date\(\)/g) || []).length, mitDatum = (q.match(/\.datum\b/g) || []).length;
      check(`[fa-jahreswechsel] ${f}: Jahreswerte (minijob2027, estr2027) nur mit Bescheiddatum`, !/minijob2027|estr2027/.test(q) || (mitDatum > 0 && stellen <= 1), [stellen, mitDatum]);
    });
    const vq = fs.readFileSync(path.join(__dirname, '..', 'erweiterungen', 'vorschau.js'), 'utf8');
    check('[fa-jahreswechsel] vorschau.js: Minijob-Grenze der Vorbelegung nach dem Datum des Bescheids', !/new Date\(\)\.getFullYear\(\) >= 2027/.test(vq) && /wgMjGrenze\(datB\)/.test(vq));
  }
  // [fa-gesamtbewertung] jedes Bescheid-Feld jeder Prüfung geht in die Bewertung ein
  {
    const A = await neu('jc'); const RU = A.w.eval('Rules');
    const S = A.w.eval('BescheidSGB2'), G = A.w.eval('BescheidGSA'), W = A.w.eval('BescheidWG'), K = A.w.eval('BescheidKiZ');
    const abw = (r) => r.posten.some((p) => p.wirkung === 'zuWenig' || p.wirkung === 'zuViel' || p.wirkung === 'pruefen');
    const FAELLE = [
      ['Grundsicherungsgeld', (b) => S.pruefe({ datum: '2026-05-01', warmwasserDezentral: true, personen: [{ rolle: 'erw', alter: 35, brutto: 900, netto: 700, schwanger: true }, { rolle: 'kind', alter: 4 }], miete: { tatsaechlich: 600, heizung: 80 }, bescheid: b }, RU),
        (r) => ({ regel: r.erwartet.regel, mehrAE: r.erwartet.mehrAE, mehrSchwanger: r.erwartet.mehrSchw, mehrWW: r.erwartet.mehrWW, kdu: 680, unterkunft: 600, heizung: 80, einkommen: r.erwartet.einkommen, kindergeld: r.erwartet.kindergeld, zahlbetrag: r.erwartet.zahlbetrag, sofortzuschlag: r.erwartet.sofortzuschlag })],
      ['Grundsicherung im Alter', (b) => G.pruefe({ warmwasserDezentral: true, personen: [{ renteNetto: 700, mzG: true }], miete: { tatsaechlich: 450, heizung: 70 }, bescheid: b }, RU),
        (r) => ({ regel: r.erwartet.regel, mehrG: r.erwartet.mehrG, mehrWW: r.erwartet.mehrWW, kdu: 520, unterkunft: 450, heizung: 70, einkommen: r.erwartet.einkommen, zahlbetrag: r.erwartet.zahlbetrag })],
      ['Wohngeld', (b) => W.pruefe({ personen: 2, stufe: 3, bruttokalt: 650, mitglieder: [{ art: 'lohn', brutto: 1600, abzug: 30 }], bescheid: b }, RU),
        (r) => ({ miete: r.rechnung.miete, einkommen: r.rechnung.einkommen, wohngeld: r.rechnung.wohngeld, bruttokalt: 650 })],
      ['Kinderzuschlag', (b) => K.pruefe({ datum: '2026-05-01', eltern: [{ brutto: 1800, netto: 1400 }], kinder: [{ alter: 5 }], wohnkosten: 900, bescheid: b }, RU),
        (r) => ({ bedarf: r.rechnung.bedarf, einkommen: r.rechnung.einkEltern, kiz: r.rechnung.kiz, wohnkosten: 900 })]
    ];
    for (const [name, pr, soll] of FAELLE) {
      const r0 = pr({}), b0 = soll(r0), r1 = pr(b0);
      check(`[fa-gesamtbewertung] ${name}: korrekter Bescheid (alle Felder) → keine Abweichung`, !abw(r1), r1.posten.filter((p) => p.wirkung !== 'passt').map((p) => [p.key, p.wirkung, p.erwartet, p.bescheid]));
      for (const k of Object.keys(b0)) for (const d of [-150, 150]) {
        const b = Object.assign({}, b0, { [k]: Math.max(0, +b0[k] + d) });
        if (+b[k] === +b0[k]) continue;
        const r = pr(b);
        check(`[fa-gesamtbewertung] ${name}: Feld „${k}“ um ${d} € falsch → Abweichung (geht in die Bewertung ein)`, abw(r), r.posten.map((p) => [p.key, p.wirkung]));
      }
    }
    // Ansicht für Ratsuchende: Zahlbetrag 100 € zu niedrig (Fund Fable, ernst 3)
    const B = starte(html); await warte(30); B.w.__solo.set({ adults: 1, kids: 0, kidsU6: 0, miete: 500, heizkosten: 60, mietstufe: '3', vermoegen: 100, plz: '90419', ek1Art: 'lohn', ek1Brutto: 500, ek1Netto: 420, gebJahr: 1985 }); B.oeffne('jc'); await warte(10);
    const rb = B.w.eval('Rules').RULES.regelbedarf.alleinstehend;
    B.setze('bs-b-regel', rb); B.setze('bs-b-kdu', 560); B.setze('bs-b-zahl', rb + 560 - 240 - 100);
    const e = B.txt('bs-erg');
    check('[fa-gesamtbewertung] Ratsuchende: Zahlbetrag 100 € zu niedrig → weicht ab (vorher „stimmt überein“)', /weicht/.test(e) && /Zahlbetrag/.test(e) && !STIMMT.test(e), e.slice(0, 400));
    B.setze('bs-b-zahl', rb + 560 - 240);
    check('[fa-gesamtbewertung] Gegenprobe: richtiger Zahlbetrag → stimmt', STIMMT.test(B.txt('bs-erg')), B.txt('bs-erg').slice(0, 300));
  }
  // [fa-ausb-nein] „Nein“ zählt als nein; „bitte prüfen“ mit beiden Werten und Frage für Ratsuchende
  {
    const A = await jcFall(Object.assign({}, AZ, { ausbildung: '', babBetrieb: false, gebJahr: 2004 }), 240);
    check('[fa-ausb-nein] Check „Nein“ (unter 25): Zeile „nein“, normaler Freibetrag stimmt', A.$('bs-personen').children[0].dataset.ausb === 'nein' && STIMMT.test(A.txt('bs-erg')), A.txt('bs-erg').slice(0, 300));
    const B = await jcFall(Object.assign({}, AZ, { ausbildung: 'kind', gebJahr: 2004 }), 240);
    check('[fa-ausb-nein] Check „ein Kind in Ausbildung“: Person 1 nicht in Ausbildung', B.$('bs-personen').children[0].dataset.ausb === 'nein' && STIMMT.test(B.txt('bs-erg')));
    const C = await neu('jc'); C.$('bs-personen').replaceChildren(); C.klick(C.$('bs-erw')); await warte(5);
    const i = C.$('bs-personen').lastElementChild.querySelectorAll('input'); C.setzeEl(i[0], 21); C.setzeEl(i[1], 500); C.setzeEl(i[2], 420);
    C.setze('bs-b-regel', R(C).RULES.regelbedarf.alleinstehend); C.setze('bs-b-eink', 240);
    const e = C.txt('bs-erg');
    check('[fa-ausb-nein] Ausbildung unbekannt: Ratsuchende sehen beide Werte („0,00 € oder 240,00 €“) und die Frage', /0,00 € oder 240,00 €/.test(e) && /Bist du unter 25/.test(e) && !STIMMT.test(e), e.slice(0, 500));
  }
  // [fa-waisen] Wohngeld: Waisenrente eigene Art, 0 % (10 % passt)
  {
    const F = await wgFall({ kids: 1, kidsU6: 1, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 1500, ek1Netto: 1150, waisen: 200 });
    const zw = F.zeilen.find((z) => z.art === 'waisen');
    check('[fa-waisen] Waisenrente aus dem Check als Zeile „Waisenrente“, 0 % offen, Hinweis', !!zw && zw.abzug === 0 && zw.offen && vis(F.A.$('wg-waisen-hinweis')), F.zeilen);
    check('[fa-waisen] Hinweis nennt § 237 SGB V und die Altersgrenze nach § 10 Abs. 2 SGB V (nicht „Familienversicherung“)', /§ 237 SGB V/.test(F.A.txt('wg-waisen-hinweis')) && /§ 10 Abs\. 2 SGB V/.test(F.A.txt('wg-waisen-hinweis')) && !/mitversichert|Familienversicherung/.test(F.A.txt('wg-waisen-hinweis')));
    const amtW = (abW) => {
      const e = { personen: +F.A.$('wg-n').value, stufe: 3, alleinerziehend: F.A.$('wg-ae').checked, bruttokalt: +F.A.$('wg-kalt').value, mitglieder: F.zeilen.map((z) => ({ art: z.art, brutto: z.brutto, abzug: z.art === 'waisen' ? abW : 20 })) };
      const r = F.A.w.eval('BescheidWG').rechne(e, R(F.A)); F.A.setze('wg-b-miete', r.miete); F.A.setze('wg-b-eink', r.einkommen); F.A.setze('wg-b-wg', r.wohngeld); return F.A.txt('wg-erg');
    };
    check('[fa-waisen] korrekter Bescheid, Waisenrente 0 % → stimmt (vorher „weicht ab“)', STIMMT.test(amtW(0)), amtW(0).slice(0, 300));
    check('[fa-waisen] Bescheid, Waisenrente 10 % → stimmt (möglich)', STIMMT.test(amtW(10)));
    const A = await neu('wg'); const tr = wgZ(A); A.setzeEl(tr.querySelector('select'), 'waisen');
    check('[fa-waisen] Art „Waisenrente“ von Hand: 0 % offen', tr.querySelectorAll('select')[1].value === '0' && tr.dataset.abzugOffen === '1');
  }
  // [fa-abzug-person] Lohn und Rente derselben Person teilen sich den Abzug
  {
    const F = await wgFall({ ek1Art: 'lohn', ek1Brutto: 1200, ek1Netto: 950, ek1bArt: 'rente', ek1bBetrag: 400, gebJahr: 1958 });
    const trs = [...F.A.$('wg-mitglieder').children];
    const rente = trs.find((tr) => tr.querySelector('select').value === 'rente'); if (rente) F.A.setzeEl(rente.querySelector('input'), 420);
    const z = [...F.A.$('wg-mitglieder').children].map((tr) => ({ art: tr.querySelector('select').value, abzug: +tr.querySelectorAll('select')[1].value, bis: tr.dataset.abzugBis, brutto: +tr.querySelector('input').value }));
    check('[fa-abzug-person] Lohn und Rente einer Person: beide 10 %, bis 30 % offen, Hinweis', z.length === 2 && z.every((x) => x.abzug === 10 && x.bis === '30') && vis(F.A.$('wg-person-hinweis')), z);
    const amtP = (ab) => { const e = { personen: 1, stufe: 3, bruttokalt: +F.A.$('wg-kalt').value, mitglieder: z.map((x) => ({ art: x.art, brutto: x.brutto, abzug: ab })) }; const r = F.A.w.eval('BescheidWG').rechne(e, R(F.A)); F.A.setze('wg-b-miete', r.miete); F.A.setze('wg-b-eink', r.einkommen); F.A.setze('wg-b-wg', r.wohngeld); return F.A.txt('wg-erg'); };
    for (const ab of [10, 20, 30]) check(`[fa-abzug-person] Bescheid mit ${ab} % auf beide Einkommen → stimmt`, STIMMT.test(amtP(ab)), amtP(ab).slice(0, 300));
    check('[fa-abzug-person] Gegenprobe 0 % → weicht ab', /weicht/.test(amtP(0)));
    // Lohn und Arbeitslosengeld derselben Person (Fable-Nachprüfung, optional): gemeinsame Spanne 0–30 %
    const L = await wgFall({ ek1Art: 'lohn', ek1Brutto: 1800, ek1Netto: 1350, ek1bArt: 'alg', ek1bBetrag: 300 });
    const zl = [...L.A.$('wg-mitglieder').children].map((tr) => ({ art: tr.querySelector('select').value, abzug: +tr.querySelectorAll('select')[1].value, bis: tr.dataset.abzugBis, brutto: +tr.querySelector('input').value }));
    check('[fa-abzug-person] Lohn + Arbeitslosengeld einer Person: gemeinsam 0 % bis 30 %', zl.length === 2 && zl.every((x) => x.abzug === 0 && x.bis === '30'), zl);
    const amtL = (ab) => { const e = { personen: 1, stufe: 3, bruttokalt: +L.A.$('wg-kalt').value, mitglieder: zl.map((x) => ({ art: x.art, brutto: x.brutto, abzug: ab })) }; const r = L.A.w.eval('BescheidWG').rechne(e, R(L.A)); L.A.setze('wg-b-miete', r.miete); L.A.setze('wg-b-eink', r.einkommen); L.A.setze('wg-b-wg', r.wohngeld); return L.A.txt('wg-erg'); };
    for (const ab of [20, 30]) check(`[fa-abzug-person] Lohn + Arbeitslosengeld, Bescheid ${ab} % auf beides → stimmt`, STIMMT.test(amtL(ab)), amtL(ab).slice(0, 300));
  }
  // [fa-texte-sprachen] neue Texte in allen Sprachen, Einfach und Sie
  {
    const L = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'lang', f), 'utf8'));
    const vq = fs.readFileSync(path.join(__dirname, '..', 'erweiterungen', 'vorschau.js'), 'utf8') + fs.readFileSync(path.join(__dirname, '..', 'erweiterungen', 'vorschau.html'), 'utf8');
    const KEYS = [...new Set((vq.match(/'(?:pf\.abw|pb\.wg\.reform27|pb\.(?:ug|f|frage|bs\.2b|wg\.(?:lohn|rente|waisen|person)\.h))[\w.]*'|"pb\.(?:wg\.(?:lohn|rente|waisen|person)\.h)"/g) || []).map((k) => k.slice(1, -1)))].filter((k) => !/\.$/.test(k));
    check('[fa-texte-sprachen] Schlüssel gefunden', KEYS.length >= 25, KEYS);
    const de = L('zusatz/de.json'), ein = L('einfach/zusatz.json'), ph = (x) => (String(x).match(/\{\w+\}/g) || []).sort().join();
    KEYS.forEach((k) => check('[fa-texte-sprachen] Deutsch und Einfach: ' + k, typeof de[k] === 'string' && typeof ein[k] === 'string' && ph(de[k]) === ph(ein[k]), [de[k], ein[k]]));
    ['en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa', 'fa-AF', 'ps', 'so'].forEach((l) => { const o = L('zusatz/' + l + '.json');
      KEYS.forEach((k) => check(`[fa-texte-sprachen] ${l}: ${k} übersetzt, Platzhalter gleich`, typeof o[k] === 'string' && o[k] !== de[k] && ph(o[k]) === ph(de[k]), o[k])); });
    const DU = { de: /\b(du|dein\w*|dich|dir)\b/i, einfach: /\b(du|dein\w*|dich|dir|trag|wähle|vergleiche)\b/i };
    for (const [l, re] of Object.entries(DU)) { const sie = L('sie/' + l + '.json'), basis = l === 'de' ? de : ein;
      KEYS.filter((k) => re.test(basis[k])).forEach((k) => check(`[fa-texte-sprachen] Sie-Form ${l}: ${k}`, typeof sie[k] === 'string' && !re.test(sie[k]), sie[k])); }
    // Anzeige auf Englisch
    const A = starte(html); await warte(30); A.w.__solo.lang('en'); await warte(20); A.oeffne('wg'); await warte(10);
    const e = A.txt('wg-erg');
    check('[fa-texte-sprachen] Englisch: „Still missing:“ und Mietenstufe-Text übersetzt', /Still missing:/.test(e) && /Rent level/.test(e) && !/Es fehlen noch/.test(e), e.slice(0, 300));
  }

  // ===================== [fa-wsb-abschnitt] F6 =====================
  const zwei = (x) => (x < 10 ? '0' : '') + x;
  const tag = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return zwei(d.getDate()) + '.' + zwei(d.getMonth() + 1) + '.' + d.getFullYear(); };
  const BRIEF = {
    wg: { wsb: `Landratsamt Musterkreis\nWohngeldstelle\nMusterstraße 1\n91052 Musterstadt\n\nMusterstadt, ${tag(-5)}\n\nWiderspruchsbescheid\n\nIhr Widerspruch vom 01.10.2026 gegen den Wohngeldbescheid vom 15.09.2026 wird zurückgewiesen.\n\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach seiner Bekanntgabe Klage beim Verwaltungsgericht erhoben werden.` },
    bs: { wsb: `Jobcenter Musterkreis\nWiderspruchsstelle\n\nDatum: ${tag(-5)}\n\nWiderspruchsbescheid\n\nDer Widerspruch vom 02.10.2026 gegen den Bescheid vom 20.09.2026 wird als unbegründet zurückgewiesen.\n\nRechtsbehelfsbelehrung\nGegen diesen Widerspruchsbescheid kann innerhalb eines Monats nach Bekanntgabe Klage beim Sozialgericht erhoben werden.`,
      normal: `Jobcenter Musterkreis\n\nDatum: ${tag(-5)}\n\nBescheid über Grundsicherungsgeld\n\nFür die Zeit vom 01.12.2026 bis 30.11.2027 werden Leistungen bewilligt.\n\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.` }
  };
  const lies = async (A, text) => {
    A.klick(A.$('goBriefe')); await warte(30);
    if (A.$('elPasteBox') && A.$('elPasteBox').hidden) A.klick(A.$('elPaste'));
    A.$('elText').value = text; A.klick(A.$('elLesen')); await warte(100);
    if (A.$('elJa')) A.klick(A.$('elJa')); await warte(150);
    for (const p of ['bs', 'wg']) { const u = A.$(p + '-erk-ok'); if (u && A.$(p + '-erk-unten') && !A.$(p + '-erk-unten').hidden) A.klick(u); }
    await warte(50);
  };
  const abschnitt = (A, p) => {
    const karte = A.$(p + '-wid-mach').closest('.card');
    const h2 = karte.querySelector('h2');
    return { h2: vis(h2), knopf: vis(A.$(p + '-wid-mach')), name: vis(A.$(p + '-name')), anschrift: vis(A.$(p + '-anschrift')), text: vis(A.$(p + '-wid-text').previousElementSibling), datum: vis(A.$(p + '-datum')), frist: vis(A.$(p + '-frist')), fristText: A.txt(p + '-frist') };
  };
  for (const p of ['wg', 'bs']) {
    const A = starte(html); await warte(300);
    await lies(A, BRIEF[p].wsb);
    const s = abschnitt(A, p);
    check(`[fa-wsb-abschnitt] ${p}: Widerspruchsbescheid → Abschnitt „Widerspruch vorbereiten“ weg (Überschrift, Knopf, Name, Anschrift, Textfeld)`, !s.h2 && !s.knopf && !s.name && !s.anschrift && !s.text, s);
    const klage = [...A.d.querySelectorAll('p, strong, div')].filter(vis).some((el) => /Klage bis \d/.test(el.textContent));
    check(`[fa-wsb-abschnitt] ${p}: Datum des Bescheids bleibt, Klagefrist sichtbar`, s.datum && klage, s);
    if (BRIEF[p].normal) {
      await lies(A, BRIEF[p].normal);
      const t = abschnitt(A, p);
      check(`[fa-wsb-abschnitt] ${p}: danach normaler Bescheid → Abschnitt wieder vollständig da`, t.h2 && t.knopf && t.name && t.anschrift && t.datum, t);
    }
    check(`[fa-wsb-abschnitt] ${p}: keine Skriptfehler`, !A.errors.length, A.errors);
  }

  console.log(fehler ? `${fehler} von ${n} Prüfungen fehlgeschlagen [fehlerarten-bescheid]` : `Alle ${n} Prüfungen bestanden [fehlerarten-bescheid]`);
  process.exit(fehler ? 1 : 0);
})();
