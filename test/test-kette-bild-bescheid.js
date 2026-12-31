// [kette-bild-bescheid] Bescheid-Prüfungen (erweiterungen/vorschau.js: Grundsicherungsgeld, Grundsicherung im Alter, Wohngeld, Kinderzuschlag)
// modulweit in SoLo Start (dist/solo-start.html) mit festem Bild je Schritt (test/kette-bild/hilfe.js) und ausdrücklichen Regeln.
// Qualitätstor Punkt 3, Issue #357. Rollen privat und Beratung (Profi-Testlizenz). Je Art: Gegenprobe ohne Abweichung (kein erfundener Grund),
// eingebaute Fehler (Miete/Heizung gekürzt, Einkommen zu hoch, Regelbedarf falsch, Mehrbedarf vergessen, Kaltmiete/Wohnkosten zu niedrig),
// Widerspruch, Liste für die Beratung, Frist vorbei → Überprüfung beantragen, später eingetragener Zugang, Werte von Hand ändern, Leeren.
// Testbescheide: test/kette-bescheid/briefe.js (erfundene Daten). Aufruf: node test/test-kette-bild-bescheid.js (Referenz neu: BILD_NEU=1)
'use strict';
const H = require('./kette-bild/hilfe.js');
const B = require('./kette-bescheid/briefe.js');
const T = require('./profi-testlizenz.js');
const { check, ende } = H.pruefer('[kette-bild-bescheid]');
const { warte, bis, bild } = H;
const isoVor = (tage) => new Date(Date.now() - tage * 864e5).toLocaleDateString('sv-SE');
const deVon = (iso) => iso.split('-').reverse().join('.');
// Brief mit anderem Datum (Frist vorbei): Datum des Musters ersetzen
const mitDatum = (text, tage) => text.split(B.DATUM.de).join(deVon(isoVor(tage)));

const JC_STATE = { adults: 1, kids: 2, kidsU6: 1, kids14: 0, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 1000, ek1Netto: 800, brutto: 1000, netto: 800, miete: 850, heizkosten: 100, mietstufe: '3', vermoegen: 500, gebJahr: 1990, plz: '90419' };
const JC_OK = { regel: 1310, ae: 202.68, gm: 750, heiz: 100, eink: 472, kg: 518 };
const SA_STATE = { adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 1300, ek1Netto: 1150, brutto: 1300, netto: 1150, miete: 600, heizkosten: 80, mietstufe: '3', vermoegen: 5000, gebJahr: 1944 };
const WG_STATE = { adults: 2, kids: 1, kidsU6: 0, kids14: 0, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 2400, ek1Netto: 1800, brutto: 2400, netto: 1800, ek2Art: 'ohne', miete: 900, heizkosten: 120, mietstufe: '3', vermoegen: 2000, gebJahr: 1985 };
const KZ_STATE = { adults: 2, kids: 2, kidsU6: 1, kids14: 0, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 2500, ek1Netto: 1900, brutto: 2500, netto: 1900, ek2Art: 'ohne', miete: 1000, heizkosten: 130, mietstufe: '3', vermoegen: 2000, gebJahr: 1988 };
// Teil: Kürzel, Abschnitt, Zustand im Check, Gegenprobe, Fehlerfälle [Name, Brief, Regel für das Ergebnis (privat, profi)]
const TEILE = [
  { p: 'bs', sec: 'p-bescheid', name: 'Grundsicherungsgeld', state: JC_STATE, ok: B.jc(JC_OK), fehler: [
    ['Miete gekürzt', B.jc(Object.assign({}, JC_OK, { gm: 650 })), /Unterkunft und Heizung/],
    ['Einkommen zu hoch', B.jc(Object.assign({}, JC_OK, { eink: 552 })), /Angerechnetes Einkommen/],
    ['Mehrbedarf vergessen und Regelbedarf falsch', B.jc(Object.assign({}, JC_OK, { ae: 0, regel: 1250 })), /Mehrbedarf für Alleinerziehende/]] },
  { p: 'ga', sec: 'p-gsa', name: 'Grundsicherung im Alter', state: SA_STATE, ok: B.sa({ regel: 563, gm: 520, heiz: 80, eink: 1150 }), fehler: [
    ['Miete und Heizung gekürzt', B.sa({ regel: 563, gm: 450, heiz: 60, eink: 1150 }), /Unterkunft und Heizung/],
    ['Regelbedarf zu niedrig', B.sa({ regel: 500, gm: 520, heiz: 80, eink: 1150 }), /Regelbedarf/]] },
  { p: 'wg', sec: 'p-wg', name: 'Wohngeld', state: WG_STATE, ok: B.wg({ kalt: 780, miete: 856.8, eink: 1608.25, wg: 413 }), fehler: [
    ['Kaltmiete zu niedrig', B.wg({ kalt: 520, miete: 690.2, eink: 1608.25, wg: 400 }), /Bruttokaltmiete/],
    ['Einkommen zu hoch', B.wg({ kalt: 780, miete: 856.8, eink: 2100, wg: 250 }), /Einkommen/]] },
  { p: 'kz', sec: 'p-kiz', name: 'Kinderzuschlag', state: KZ_STATE, ok: B.kz({ wohn: 1000, bedarf: 1722, eink: 1522, kiz: 594 }), fehler: [
    ['Wohnkosten zu niedrig, Einkommen zu hoch', B.kz({ wohn: 900, bedarf: 1651, eink: 1700, kiz: 200 }), /Wohnkosten \(Miete mit Heizung\)/]] }
];
const VERBOTEN = /zu deinen Lasten|falsch berechnet|zu wenig|zu niedrig|zu viel|zu hoch|Vermutlich|rechtswidrig|steht dir zu/i;

async function profiAn(A, lic) {
  const { $ } = A;
  await bis(() => $('plCode'), 8000); $('plCode').value = lic.gueltig; A.klick($('plEinlesen'));
  const ok = await bis(() => /Test-Beratungsstelle/.test(A.txt('plStatus')), 8000);
  await bis(() => A.w.SoloProfi && A.w.SoloProfi.frei(), 8000); await bis(() => $('beratungBtn'), 8000); A.klick($('beratungBtn'));
  return ok;
}

async function lauf(ref, lic, rolle, t) {
  const A = H.starte('solo-start.html', rolle === 'profi' ? { lizenz: lic, crypto: T.webcrypto } : { crypto: T.webcrypto }); await warte(60);
  const { $ } = A, p = t.p, tag = `${rolle}/${t.name}`;
  A.w.__solo.lang('de');
  if (rolle === 'profi') check(`[kette-bild-bescheid] ${tag}: Testlizenz gültig`, await profiAn(A, lic));
  A.w.__solo.set(t.state);
  const sb = () => bild($(t.sec));
  const erg = () => A.txt(p + '-erg');
  const wid = () => { A.klick($(p + '-wid-mach')); return $(p + '-wid-text').value; };
  // Gegenprobe
  A.lies(t.ok); await warte(20);
  ref.schritt(`${tag} 1: Gegenprobe eingelesen`, sb());
  check(`[kette-bild-bescheid] ${tag}: vor „Werte stimmen“ kein Ergebnis`, /erkannten Werte prüfen/.test(erg()), erg().slice(0, 200));
  A.bestaetige(p); await warte(10);
  // Kinderzuschlag: Der Brief gilt für Dezember 2026 bis Mai 2027. Das liest SoLo nicht, die Person wählt es (Test [kiz-monate])
  if (p === 'kz') { check(`[kette-bild-bescheid] ${tag}: ohne Auswahl der Monate „noch nicht sicher“`, /noch nicht sicher|Noch nicht sicher/.test(erg()), erg().slice(0, 300)); const m = $('kz-b-jahre'); m.value = 'beide'; m.dispatchEvent(new A.w.Event('input', { bubbles: true })); m.dispatchEvent(new A.w.Event('change', { bubbles: true })); }
  // Alleinerziehende ohne Angabe zum Unterhalt: Frage nach Unterhaltsvorschuss mit 0 beantwortet (offen: test-runde9.js [r9-uvg])
  if (p === 'bs') for (const tr of $('bs-personen').children) { const i = tr.querySelectorAll('input')[3]; if (tr.dataset.rolle === 'kind' && i.value === '') { i.value = '0'; i.dispatchEvent(new A.w.Event('input', { bubbles: true })); } }
  ref.schritt(`${tag} 2: Gegenprobe bestätigt`, sb());
  check(`[kette-bild-bescheid] ${tag}: Gegenprobe ohne Abweichung, kein Grund`, rolle === 'privat' ? /stimmt mit der allgemeinen Rechnung überein|Keine Abweichung/.test(erg()) && !/Deine Angabe/.test(erg()) : !$(p + '-erg').querySelector('.abw') && !/Deine Angabe/.test(erg()), erg().slice(0, 400));
  let w0 = wid(); await warte(10);
  ref.schritt(`${tag} 3: Widerspruch zur Gegenprobe`, sb());
  check(`[kette-bild-bescheid] ${tag}: Widerspruch zur Gegenprobe ohne erfundenen Grund (fristwahrend)`, /Die Begründung reiche ich nach/.test(w0) && !/Begründung:/.test(w0), w0.slice(0, 600));
  // eingebaute Fehler
  for (const [i, [fname, brief, regel]] of t.fehler.entries()) {
    A.lies(brief, true); await warte(10); A.bestaetige(p); await warte(10);
    ref.schritt(`${tag} 4.${i}: ${fname}`, sb());
    check(`[kette-bild-bescheid] ${tag} ${fname}: Abweichung benannt`, regel.test(erg()), erg().slice(0, 600));
    if (rolle === 'privat') check(`[kette-bild-bescheid] ${tag} ${fname}: privat ohne Bewertung`, !VERBOTEN.test(erg()), (erg().match(VERBOTEN) || [])[0]);
    w0 = wid(); await warte(10);
    ref.schritt(`${tag} 5.${i}: Widerspruch ${fname}`, sb());
    if (rolle === 'profi') check(`[kette-bild-bescheid] ${tag} ${fname}: Profi-Widerspruch mit Begründung`, /Begründung/.test(w0) && !/Die Begründung reiche ich nach/.test(w0), w0.slice(0, 600));
    else check(`[kette-bild-bescheid] ${tag} ${fname}: privat fristwahrend ohne Begründung`, /Die Begründung reiche ich nach/.test(w0) && !/Begründung:/.test(w0), w0.slice(0, 600));
    check(`[kette-bild-bescheid] ${tag} ${fname}: Frist genannt`, /Widerspruch bis \d\d\.\d\d\.\d{4}/.test(A.txt(p + '-frist')), A.txt(p + '-frist'));
    if (rolle === 'privat' && $(p + '-ber-mach') && !$(p + '-ber-mach').hidden) { A.klick($(p + '-ber-mach')); await warte(10); ref.schritt(`${tag} 6.${i}: Liste für die Beratung`, sb()); check(`[kette-bild-bescheid] ${tag} ${fname}: Liste für die Beratung gefüllt`, $(p + '-ber-text').value.length > 40, $(p + '-ber-text').value); }
  }
  // Werte von Hand ändern: jedes Zahlenfeld des Bescheids um 1 € erhöhen → Ergebnis rechnet neu (Bild), dann zurück
  const felder = [...$(t.sec).querySelectorAll(`input[id^="${p}-b-"]`)].filter((x) => x.type !== 'checkbox' && x.type !== 'date' && x.value !== '' && !x.closest('[hidden]'));
  for (const f of felder.slice(0, 6)) {
    const alt = f.value; A.setze(f, String(Math.round((+alt + 1) * 100) / 100)); await warte(5);
    ref.schritt(`${tag} 7: ${f.id} + 1`, bild($(p + '-erg')));
    A.setze(f, alt); await warte(5);
  }
  // Frist vorbei → Überprüfung, Zugang später → Frist läuft
  A.lies(mitDatum(t.fehler[0][1], 70), true); await warte(10); A.bestaetige(p); await warte(10);
  const ok = A.d.querySelector(`#${t.sec} .pp-datum-ok`) || A.d.querySelector('#elErg .pp-datum-ok'); if (ok) { A.klick(ok); await warte(10); }
  ref.schritt(`${tag} 8: Frist vorbei`, sb());
  check(`[kette-bild-bescheid] ${tag}: Frist vorbei → Kasten „Überprüfung beantragen“`, !!$(p + '-ue-mach'), A.txt(t.sec).slice(0, 300));
  if ($(p + '-ue-mach')) {
    A.klick($(p + '-ue-mach')); await warte(10);
    ref.schritt(`${tag} 9: Überprüfungsantrag`, sb());
    check(`[kette-bild-bescheid] ${tag}: Überprüfungsantrag nach § 44 SGB X, ohne „hilfsweise“`, /44 SGB X/.test($(p + '-wid-text').value) && !/hilfsweise/.test($(p + '-wid-text').value), $(p + '-wid-text').value.slice(0, 500));
    w0 = wid();
    check(`[kette-bild-bescheid] ${tag}: „Trotzdem Widerspruch“ mit hilfsweise Überprüfung`, /hilfsweise/.test(w0), w0.slice(0, 500));
    if ($(p + '-zugang')) {
      A.setze(p + '-zugang', isoVor(10)); await warte(10); w0 = wid();
      ref.schritt(`${tag} 10: Zugang vor 10 Tagen`, sb());
      check(`[kette-bild-bescheid] ${tag}: späterer Zugang → reiner Widerspruch, Frist läuft`, !/hilfsweise/.test(w0) && /Widerspruch bis/.test(A.txt(p + '-frist')), A.txt(p + '-frist'));
    }
  }
  check(`[kette-bild-bescheid] ${tag}: keine Skriptfehler`, !A.errors.length, A.errors);
  A.w.close();
}

// Weitere Briefe (echte Muster, erfundene Daten): Nebenkostenabrechnung, Bescheide aus anderen Städten, Anhörung, Widerspruchsbescheid,
// Merkblatt, private Pflegeversicherung; dazu „Brief prüfen“ in Einfacher Sprache (Schalter in den Einstellungen)
const fs = require('fs'), path = require('path');
const MU = path.join(__dirname, 'erweiterungen', 'muster');
const muster = (f) => fs.readFileSync(path.join(MU, f), 'utf8').replace(/\{BRIEFDATUM\}/g, '01.12.2026');
async function weitere(ref, lic, rolle) {
  const A = H.starte('solo-start.html', rolle === 'profi' ? { lizenz: lic, crypto: T.webcrypto } : { crypto: T.webcrypto }); await warte(60);
  const { $ } = A;
  A.w.__solo.lang('de');
  if (rolle === 'profi') await profiAn(A, lic);
  A.w.__solo.set(JC_STATE);
  const sichtbar = () => [...A.d.querySelectorAll('section[id^="p-"]')].filter((x) => !x.hidden && !x.closest('[hidden]'));
  for (const f of ['vm-verbraucherzentrale.txt', 'vm-docutain.txt', 'jc-buergergeld-nuernberg.txt', 'sa-frankfurt.txt', 'wg-frankfurt.txt', 'fk-merkblatt-beispiel.txt', 'pk-bri-formular.txt', 'feste/drv-anhoerung.txt', 'feste/drv-rentenbescheid.txt', 'feste/drv-widerspruchsbescheid.txt', 'feste/sa-widerspruchsbescheid.txt']) {
    A.lies(muster(f)); await warte(20);
    for (const sec of sichtbar()) { const p = { 'p-bescheid': 'bs', 'p-gsa': 'ga', 'p-wg': 'wg', 'p-kiz': 'kz', 'p-nk': 'nk', 'p-pflege': 'pf' }[sec.id]; if (p) A.bestaetige(p); }
    const ok = A.d.querySelector('#elErg .pp-datum-ok'); if (ok) A.klick(ok);
    await warte(10);
    ref.schritt(`${rolle} Muster ${f}`, bild($('elErg')) + '\n' + sichtbar().map((x) => bild(x)).join('\n'), 'muster');
    const mach = sichtbar().map((x) => x.querySelector('[id$="-wid-mach"], #nk-ew-mach')).find((b) => b && !b.hidden);
    if (mach) { A.klick(mach); await warte(10); ref.schritt(`${rolle} Muster ${f}: Schreiben`, sichtbar().map((x) => bild(x)).join('\n'), 'muster'); }
  }
  check(`[kette-bild-bescheid] ${rolle} Muster: keine Skriptfehler`, !A.errors.length, A.errors);
  // Einfache Sprache: Grundsicherungsgeld mit gekürzter Miete
  if ($('einfacheSpracheBtn')) {
    A.klick($('einfacheSpracheBtn')); await warte(20);
    A.lies(B.jc(Object.assign({}, JC_OK, { gm: 650 }))); await warte(10); A.bestaetige('bs'); await warte(10);
    ref.schritt(`${rolle} Einfache Sprache: Bescheid`, bild($('p-bescheid')), 'einfach');
    check(`[kette-bild-bescheid] ${rolle} Einfache Sprache: Wörter im Bescheid einfach erklärt`, $('p-bescheid').textContent.includes(require('../src/lang/einfach/zusatz.json')['bp.w.bz']), A.txt('p-bescheid').slice(0, 200));
    A.klick($('bs-wid-mach')); await warte(10);
    ref.schritt(`${rolle} Einfache Sprache: Widerspruch`, bild($('p-bescheid')), 'einfach');
    A.klick($('einfacheSpracheBtn')); await warte(20);
    ref.schritt(`${rolle} Einfache Sprache aus`, bild($('p-bescheid')), 'einfach');
    check(`[kette-bild-bescheid] ${rolle} Einfache Sprache aus: Standardtext zurück`, !$('p-bescheid').textContent.includes(require('../src/lang/einfach/zusatz.json')['bp.w.bz']));
  }
  check(`[kette-bild-bescheid] ${rolle} weitere: keine Skriptfehler`, !A.errors.length, A.errors);
  A.w.close();
}

// Elterngeld-Freibetrag (§ 10 Abs. 5 BEEG, vorschau.js mitEgFrei): Einkommen vor der Geburt unbekannt / 0 / 1.200 €, Basis- oder ElterngeldPlus,
// Bescheid rechnet 0, 120 oder 270 € Elterngeld an (300 € minus 30 € Pauschale; mit vollem Freibetrag 0, mit halbem 120). Bild des Ergebnisses je Fall; Regel: unbekannt → nie ein sicherer Grund, Hinweis „möglich“.
async function elterngeld(ref) {
  const A = H.starte('solo-start.html', { crypto: T.webcrypto }); await warte(60);
  const { $ } = A;
  A.w.__solo.lang('de');
  // Elterngeld 300 € im Check, Versicherungspauschale 30 €. Richtig angerechnet: Basis mit Arbeit vor der Geburt 0 € (300 € frei), ohne Arbeit
  // 270 €; ElterngeldPlus 120 € (150 € frei; 300 € Plus entsteht nie ohne Arbeit vor der Geburt). „vor“ unbekannt bei Basis: 0 bis 270 € passt.
  // „vor 0 €“ ist eine Angabe (kein Freibetrag), nicht „weiß nicht“ (Fund 15.12.2026). Bescheid außerhalb: Abweichung zum näheren Wert.
  const SOLL = { 'basis|': [0, 270], 'basis|0': [270, 270], 'basis|1200': [0, 0], 'plus|1200': [120, 120], 'plus|': [120, 120] };
  const geld = (x) => x.toFixed(2).replace('.', ',') + ' €';
  for (const [vor, art] of [['', 'basis'], ['0', 'basis'], ['1200', 'basis'], ['1200', 'plus'], ['', 'plus']]) {
    for (const eink of [0, 120, 270, 400]) {
      A.w.PruefpaketLeeren(); await warte(5); // Personenzeilen aus dem Check neu (sonst bleiben die des vorigen Falls stehen)
      A.w.__solo.set(Object.assign({}, JC_STATE, { ek1Art: 'eg', ek1Netto: 300, ek1Brutto: 300, brutto: 300, netto: 300, egArt1: art, baby: 'da', egKinder: 1, egVor: vor }));
      A.lies(B.jc(Object.assign({}, JC_OK, { eink, ae: 202.68 }))); await warte(10); A.bestaetige('bs'); await warte(10);
      const erg = A.txt('bs-erg');
      ref.schritt(`elterngeld vor ${vor || 'unbekannt'} ${art}, Bescheid ${eink} €`, bild($('bs-erg')), 'eg');
      const [lo, hi] = SOLL[art + '|' + vor], passt = eink >= lo && eink <= hi, naeher = Math.abs(eink - lo) <= Math.abs(eink - hi) ? lo : hi;
      const fall = `Elterngeld vor ${vor || 'unbekannt'} (${art}), Bescheid ${eink} €`;
      if (passt) check(`[kette-bild-bescheid-eg] ${fall}: passt, keine Abweichung beim Einkommen`, !/Angerechnetes Einkommen/.test(erg) && !/zu wenig/i.test(erg), erg.slice(0, 400));
      else check(`[kette-bild-bescheid-eg] ${fall}: Abweichung beim Einkommen, Rechnung ${geld(naeher)}`, new RegExp('Angerechnetes EinkommenIm Bescheid: ' + geld(eink).replace('.', '\\.') + ' · Allgemeine Rechnung: ' + geld(naeher)).test(erg), erg.slice(0, 400));
      const hinweis = lo !== hi;
      check(`[kette-bild-bescheid-eg] ${fall}: Hinweis „Ob das zutrifft, weiß SoLo nicht sicher … bis zu 300,00 €“ nur bei offener Spanne`, /Ob das zutrifft, weiß SoLo nicht sicher\. Beim Einkommen ist deshalb ein Unterschied von bis zu 300,00 €/.test(erg) === hinweis, erg.slice(0, 300));
    }
  }
  check('[kette-bild-bescheid] Elterngeld: keine Skriptfehler', !A.errors.length, A.errors);
  A.w.close();
}

// Elterngeld-Spanne modulweit (vorschau.js egSpanne/egMarke, § 10 Abs. 5 BEEG: bis 300 € frei, soweit vor der Geburt Erwerbseinkommen war,
// höchstens dieses Einkommen nach Werbungskosten-Pauschbetrag 1.230 €/12; ElterngeldPlus die Hälfte; https://www.gesetze-im-internet.de/beeg/__10.html,
// abgerufen 13.12.2026). Erwartete Werte je Fall von Hand gerechnet (Mindestbetrag 300 €, Geschwisterbonus mind. 75 €, Mehrlingszuschlag 300 €,
// Höchstbetrag 1.800 €). Ohne „vor der Geburt“: Elterngeld bis zum Betrag, der auch ohne Arbeit entsteht → kleinster Freibetrag 0 €.
// Für Grundsicherungsgeld (bs-personen), Grundsicherung im Alter (ga-sonst1) und Kinderzuschlag (kz-s1) gleich.
async function egTabelle(ref) {
  const A = H.starte('solo-start.html', { crypto: T.webcrypto }); await warte(60);
  const { $ } = A;
  A.w.__solo.lang('de');
  const eg = (betrag, kinder, vor, plus) => ({ betrag, kinder, vor, plus });
  // [Name, eg, Kinder unter 6, erwartet { lo, hi, vorFehlt } oder null]
  const FAELLE = [
    ['Basis 300 € ohne „vor“: kann ohne Arbeit entstehen', eg(300, 1, '', false), 1, { lo: 0, hi: 300, vorFehlt: true }],
    ['Basis 301 € ohne „vor“: nur mit Arbeit', eg(301, 1, '', false), 1, { lo: 300, hi: 300, vorFehlt: true }],
    ['Plus 150 € ohne „vor“: Hälfte des Mindestbetrags', eg(150, 1, '', true), 1, { lo: 0, hi: 150, vorFehlt: true }],
    ['Plus 151 € ohne „vor“', eg(151, 1, '', true), 1, { lo: 150, hi: 150, vorFehlt: true }],
    ['Basis 375 € mit Geschwisterbonus möglich (2 Kinder unter 6)', eg(375, 1, '', false), 2, { lo: 0, hi: 300, vorFehlt: true }],
    ['Basis 376 € mit Geschwisterbonus möglich', eg(376, 1, '', false), 2, { lo: 300, hi: 300, vorFehlt: true }],
    ['Basis 375 € ohne Geschwisterbonus (1 Kind unter 6)', eg(375, 1, '', false), 1, { lo: 300, hi: 300, vorFehlt: true }],
    // § 2a Abs. 2 BEEG: Kind mit Behinderung bis 14, angenommene Kinder (Alter ab Aufnahme) → bei Kind von 6 bis 13 oder ohne bekanntes Alter Bonus möglich
    ['Basis 375 € mit Geschwisterkind 6 bis 13 (Behinderung/Annahme möglich)', eg(375, 1, '', false), ['u6', '6bis13'], { lo: 0, hi: 300, vorFehlt: true }],
    ['Basis 375 € mit Geschwisterkind ohne bekanntes Alter', eg(375, 1, '', false), ['u6', ''], { lo: 0, hi: 300, vorFehlt: true }],
    ['Basis 375 € mit Geschwisterkind 10 Jahre', eg(375, 1, '', false), [['u6', ''], ['', 10]], { lo: 0, hi: 300, vorFehlt: true }],
    ['Basis 375 € nur mit Geschwisterkind ab 14', eg(375, 1, '', false), ['u6', '14plus'], { lo: 300, hi: 300, vorFehlt: true }],
    ['Basis 375 € nur mit Geschwisterkind 15 Jahre (Alter bekannt)', eg(375, 1, '', false), [['u6', ''], ['', 15]], { lo: 300, hi: 300, vorFehlt: true }],
    ['Zwillinge Basis 600 €', eg(600, 2, '', false), 1, { lo: 0, hi: 300, vorFehlt: true }],
    ['Zwillinge Basis 601 €', eg(601, 2, '', false), 1, { lo: 300, hi: 300, vorFehlt: true }],
    ['Vierlinge zählen wie Drillinge: Basis 900 €', eg(900, 4, '', false), 1, { lo: 0, hi: 300, vorFehlt: true }],
    ['Vierlinge zählen wie Drillinge: Basis 901 €', eg(901, 4, '', false), 1, { lo: 300, hi: 300, vorFehlt: true }],
    ['Kinderzahl 0 zählt als 1: Basis 301 €', eg(301, 0, '', false), 1, { lo: 300, hi: 300, vorFehlt: true }],
    ['vor 1.200 €: voller Freibetrag', eg(1000, 1, 1200, false), 1, { lo: 300, hi: 300, vorFehlt: false }],
    ['vor 300 €: höchstens 300 − 102,50', eg(1000, 1, 300, false), 1, { lo: 197.5, hi: 197.5, vorFehlt: false }],
    ['vor 300 € ElterngeldPlus: Hälfte', eg(600, 1, 300, true), 1, { lo: 98.75, hi: 98.75, vorFehlt: false }],
    ['vor 0 €: kein Freibetrag', eg(1000, 1, 0, false), 1, { lo: 0, hi: 0, vorFehlt: false }],
    ['vor 100 € (unter Pauschbetrag): kein Freibetrag', eg(1000, 1, 100, false), 1, { lo: 0, hi: 0, vorFehlt: false }],
    ['Plus 100 € mit vor 1.200 €: höchstens das Elterngeld', eg(100, 1, 1200, true), 1, { lo: 100, hi: 100, vorFehlt: false }],
    ['Art offen, 200 € (unter 300): sicher Plus', eg(200, 1, '', null), 1, { lo: 150, hi: 150, vorFehlt: true }],
    ['Art offen, 299 €: sicher Plus', eg(299, 1, '', null), 1, { lo: 150, hi: 150, vorFehlt: true }],
    ['Art offen, 300 €: Plus oder Basis', eg(300, 1, '', null), 1, { lo: 0, hi: 300, vorFehlt: true }],
    ['Art offen, 500 €: Plus oder Basis', eg(500, 1, '', null), 1, { lo: 150, hi: 300, vorFehlt: true }],
    ['Art offen, 990 € (höchstes Plus): Plus oder Basis', eg(990, 1, '', null), 1, { lo: 150, hi: 300, vorFehlt: true }],
    ['Art offen, 991 €: sicher Basis', eg(991, 1, '', null), 1, { lo: 300, hi: 300, vorFehlt: true }],
    ['Art offen, Zwillinge 599 €: sicher Plus', eg(599, 2, '', null), 1, { lo: 150, hi: 150, vorFehlt: true }],
    ['Art offen, Zwillinge 600 €: Plus oder Basis, Basis ohne Arbeit möglich', eg(600, 2, '', null), 1, { lo: 0, hi: 300, vorFehlt: true }],
    ['Art offen, Zwillinge 1.140 € (höchstes Plus): Plus oder Basis', eg(1140, 2, '', null), 1, { lo: 150, hi: 300, vorFehlt: true }],
    ['Art offen, Zwillinge 1.141 €: sicher Basis', eg(1141, 2, '', null), 1, { lo: 300, hi: 300, vorFehlt: true }],
    ['Art offen, Bonus möglich, 250 €: sicher Plus, ohne Arbeit bis 187,50', eg(250, 1, '', null), 2, { lo: 150, hi: 150, vorFehlt: true }],
    ['Art offen, Bonus möglich, 187 €: sicher Plus, ohne Arbeit möglich', eg(187, 1, '', null), 2, { lo: 0, hi: 150, vorFehlt: true }],
    ['Art offen, vor 300 €, 500 €: Plus oder Basis', eg(500, 1, 300, null), 1, { lo: 98.75, hi: 197.5, vorFehlt: false }],
    ['Elterngeld 0 €: keine Spanne', eg(0, 1, '', false), 1, null]
  ];
  const ZIEL = { jc: () => $('bs-personen').firstElementChild, sa: () => $('ga-sonst1'), fk: () => $('kz-s1') };
  for (const [name, e, u6, soll] of FAELLE) {
    const zeile = [];
    for (const art of ['jc', 'sa', 'fk']) {
      A.w.PruefpaketLeeren(); await warte(2);
      const hh = { erwachsene: [{ alter: 30, brutto: '', netto: e.betrag, art: 'eg', eg: e }], kinder: Array.isArray(u6) ? u6.map((g) => (Array.isArray(g) ? { gruppe: g[0], alter: g[1] } : { alter: '', gruppe: g })) : [...Array(Math.max(1, u6))].map((_, i) => ({ alter: '', gruppe: i < u6 ? 'u6' : '6bis13' })), weitere: {} };
      A.w.PruefpaketLesen.fuelle(art, null, hh); await warte(2);
      const el = ZIEL[art](), ds = (el && el.dataset) || {};
      const ist = ds.egBetrag ? { lo: +ds.egLo, hi: +ds.egHi, vorFehlt: ds.egVorFehlt === '1' } : null;
      check(`[kette-bild-bescheid-eg] ${name} (${art})`, JSON.stringify(ist) === JSON.stringify(soll) && (!ist || +ds.egBetrag === e.betrag), [ist, soll]);
      if (art === 'jc') check(`[kette-bild-bescheid-eg] ${name}: Hinweis „vor der Geburt gearbeitet“ nur ohne Angabe`, !!($('bs-eg-hinweis') && !$('bs-eg-hinweis').hidden) === !!(soll && soll.vorFehlt), $('bs-eg-hinweis') && $('bs-eg-hinweis').hidden);
      zeile.push(art + ' ' + (ist ? `${ist.lo}–${ist.hi}${ist.vorFehlt ? ' (vor fehlt)' : ''}` : 'keine'));
    }
    ref.schritt('eg-spanne ' + name, zeile.join(' | '), 'eg');
  }
  check('[kette-bild-bescheid-eg] keine Skriptfehler', !A.errors.length, A.errors);
  A.w.close();
}

// Plausibilität bei Werten aus einem Foto (vorschau.js unsichereFelder): außerhalb üblicher Spannen, Summe passt nicht (Grundsicherungsgeld:
// Vielfache des Sofortzuschlags 25 € gelten als passend), Wörter, die die Texterkennung als unsicher meldet, Datum in der Zukunft oder älter als
// 3 Jahre, Nebenkostenzeitraum über 12 Monate → Feld „Schwer zu lesen“. Gegenprobe: stimmige Werte → nichts markiert. Uhr 14.12.2026.
async function plausibel(ref) {
  const A = H.starte('solo-start.html', { crypto: T.webcrypto }); await warte(60);
  const { $ } = A;
  A.w.__solo.lang('de');
  const markiert = (sec) => [...$(sec).querySelectorAll('.pp-unsicher')].map((x) => x.id).sort();
  const JC = { 'bs-b-regel': 1310, 'bs-b-ae': 202.68, 'bs-b-kdu': 850, 'bs-b-eink': 472, 'bs-b-kg': 518 };
  const zahl = (f) => Math.round((f['bs-b-regel'] + f['bs-b-ae'] + f['bs-b-kdu'] - f['bs-b-eink'] - f['bs-b-kg']) * 100) / 100;
  const jc = (anders, plus, datum, unsicher) => { const f = Object.assign({}, JC, anders); f['bs-b-zahl'] = zahl(f) + (plus || 0); return [{ felder: f, datum: datum || '2026-12-01', herkunft: {} }, { foto: true, unsicher: unsicher || [] }]; };
  const SUMME = ['bs-b-ae', 'bs-b-eink', 'bs-b-kdu', 'bs-b-kg', 'bs-b-regel', 'bs-b-zahl'];
  const FAELLE = [
    ['stimmig', jc({}), []],
    ['Sofortzuschlag 2 × 25 € im Zahlbetrag', jc({}, 50), []],
    ['Zahlbetrag 30 € daneben', jc({}, 30), SUMME],
    ['Zahlbetrag 1 € daneben (Spielraum)', jc({}, 1), []],
    ['Zahlbetrag 11 × 25 € (mehr als 10 Kinder)', jc({}, 275), SUMME],
    ['Regelbedarf 50 € (unter 100)', jc({ 'bs-b-regel': 50 }), ['bs-b-regel']],
    ['Unterkunft 7.000 € (über 6.000)', jc({ 'bs-b-kdu': 7000 }), ['bs-b-kdu']],
    ['Unterkunft 6.000 € (Grenze)', jc({ 'bs-b-kdu': 6000 }), []],
    ['unsicheres Wort „1.310,00“', jc({}, 0, null, ['1.310,00']), ['bs-b-regel']],
    ['unsicheres Wort mit 2 Ziffern „85“ zählt nicht', jc({}, 0, null, ['85']), []],
    ['Datum in der Zukunft', jc({}, 0, '2026-12-20'), ['bs-datum']],
    ['Datum älter als 3 Jahre', jc({}, 0, '2023-12-13'), ['bs-datum']],
    ['Datum genau 3 Jahre', jc({}, 0, '2023-12-14'), []]
  ];
  for (const [name, [r, q], soll] of FAELLE) {
    A.w.PruefpaketLeeren(); await warte(5);
    A.w.PruefpaketLesen.fuelle('jc', r, null, q); await warte(5);
    const ist = markiert('p-bescheid');
    ref.schritt('plausibel jc: ' + name, ist.join(', ') || '(nichts markiert)', 'plaus');
    check(`[kette-bild-bescheid-plaus] Grundsicherungsgeld ${name}: markiert ${soll.join(', ') || 'nichts'}`, JSON.stringify(ist) === JSON.stringify(soll.slice().sort()), ist);
  }
  // Fehlerart „Rest des vorigen Briefs“: Markierungen und Briefzeilen verschwinden beim Leeren (Vorgangswechsel) und bei einem neuen Brief
  {
    const reste = (sec) => [...$(sec).querySelectorAll('.pp-unsicher, .pp-unsicher-t, .pp-hk, .pp-hk-knopf, .pp-pruefen')].length + (/Regelbedarf 50,00/.test(A.txt(sec)) ? 100 : 0);
    const [r, q] = jc({ 'bs-b-regel': 50 }); r.herkunft = { 'bs-b-regel': 'Regelbedarf 50,00' };
    A.w.PruefpaketLeeren(); A.w.PruefpaketLesen.fuelle('jc', r, null, q); await warte(5);
    check('[kette-bild-bescheid-rest] vorher: Feld markiert, Briefzeile sichtbar', reste('p-bescheid') > 100, reste('p-bescheid'));
    A.w.PruefpaketLeeren(); await warte(5);
    check('[kette-bild-bescheid-rest] nach „Alles leeren“: keine Markierung, keine Zeile aus dem vorigen Brief', reste('p-bescheid') === 0, [reste('p-bescheid'), markiert('p-bescheid')]);
    A.w.PruefpaketLesen.fuelle('jc', r, null, q); await warte(5);
    A.w.PruefpaketLesen.fuelle('jc', { felder: { 'bs-b-kdu': 700 }, datum: '2026-12-02', herkunft: {} }, null, null); await warte(5);
    check('[kette-bild-bescheid-rest] neuer Brief ohne Leeren: alte Markierung und Briefzeile weg', reste('p-bescheid') === 0, [reste('p-bescheid'), markiert('p-bescheid')]);
  }
  // Grundsicherung im Alter: kein Sofortzuschlag → 50 € daneben ist eine Abweichung
  {
    const f = { 'ga-b-regel': 563, 'ga-b-kdu': 600, 'ga-b-eink': 300 }; f['ga-b-zahl'] = 863 + 50;
    A.w.PruefpaketLeeren(); A.w.PruefpaketLesen.fuelle('sa', { felder: f, datum: '2026-12-01', herkunft: {} }, null, { foto: true }); await warte(5);
    const ist = markiert('p-gsa');
    check('[kette-bild-bescheid-plaus] Grundsicherung im Alter: 50 € daneben → Summenfelder markiert (kein Sofortzuschlag)', ['ga-b-eink', 'ga-b-kdu', 'ga-b-regel', 'ga-b-zahl'].every((x) => ist.includes(x)), ist);
  }
  // Nebenkosten: Zeitraum über 12 Monate oder Ende vor Beginn → beide Tage markiert
  for (const [von, bis, soll] of [['2025-01-01', '2025-12-31', false], ['2025-01-01', '2026-03-01', true], ['2025-06-01', '2025-01-01', true], ['2025-01-01', '2026-01-02', false], ['2025-01-01', '2026-01-03', true], ['2025-01-01', '2025-01-02', false], ['2025-01-01', '2025-01-01', true]]) {
    A.w.PruefpaketLeeren(); A.w.PruefpaketLesen.fuelle('vm', { felder: { 'nk-von': von, 'nk-bis': bis, 'nk-voraus': 1200 }, herkunft: {} }, null, { foto: true }); await warte(5);
    const ist = markiert('p-nk');
    check(`[kette-bild-bescheid-plaus] Nebenkosten ${von} bis ${bis}: ${soll ? 'beide Tage markiert' : 'nichts markiert'}`, soll ? ist.includes('nk-von') && ist.includes('nk-bis') : !ist.includes('nk-von') && !ist.includes('nk-bis'), ist);
  }
  for (const id of ['nk-von', 'nk-bis']) { // nur ein Tag gelesen: genau der wird markiert, das leere Feld nicht
    A.w.PruefpaketLeeren(); A.w.PruefpaketLesen.fuelle('vm', { felder: { [id]: '2025-01-01', 'nk-voraus': 1200 }, herkunft: {} }, null, { foto: true }); await warte(5); const ist = markiert('p-nk'), andere = id === 'nk-von' ? 'nk-bis' : 'nk-von';
    check('[kette-bild-bescheid-plaus] Nebenkosten: nur ' + id + ' gelesen', ist.includes(id) && !ist.includes(andere), ist);
  }
  check('[kette-bild-bescheid-plaus] keine Skriptfehler', !A.errors.length, A.errors);
  A.w.close();
}

// Alter der Kinder aus der Altersgruppe des Checks (vorschau.js gruppenAlter): reicht die Gruppe (Ergebnis gleich für jedes Alter der Gruppe),
// steht der Hinweis „rechnet mit der Altersgruppe“; hängt ein Betrag am genauen Alter (Alleinerziehende, Kind 6–13: Mehrbedarf ändert sich mit 7),
// fragt SoLo nach dem genauen Alter und zeigt den Hinweis nicht (nie beides zugleich, nie ein geratenes Alter).
async function altersgruppe(ref) {
  for (const [name, state, reicht] of [
    ['Kind unter 6 (Gruppe reicht)', Object.assign({}, JC_STATE, { kids: 1, kidsU6: 1, kids14: 0 }), true],
    ['Kind 6–13, alleinerziehend (genaues Alter nötig)', Object.assign({}, JC_STATE, { kids: 1, kidsU6: 0, kids14: 0 }), false]]) {
    const A = H.starte('solo-start.html', { crypto: T.webcrypto }); await warte(60);
    const { $ } = A;
    A.w.__solo.lang('de'); A.w.__solo.set(state);
    A.lies(B.jc(JC_OK)); await warte(10); A.bestaetige('bs'); await warte(10);
    ref.schritt('altersgruppe: ' + name, bild($('bs-alter-info')) + '\n' + bild($('bs-erg')), 'alter');
    const frage = /genaues Alter/.test(A.txt('bs-erg')) || /genaues Alter/.test(A.txt('p-bescheid').replace(A.txt('bs-alter-info'), ''));
    const info = !$('bs-alter-info').hidden;
    check(`[kette-bild-bescheid] Altersgruppe ${name}: ${reicht ? 'Hinweis „rechnet mit der Altersgruppe“, keine Frage' : 'Frage nach dem genauen Alter, kein Hinweis'}`, reicht ? info && !frage : !info && frage, [info, frage]);
    check(`[kette-bild-bescheid] Altersgruppe ${name}: kein geratenes Alter im Feld`, [...$('bs-personen').querySelectorAll('tr[data-rolle="kind"] input[id^="bp-alter"]')].every((x) => x.value === ''));
    A.w.close();
  }
}

// Fehlerart „ungeprüfter Wert gilt als bestätigt“ (Prüfer #371): Brief A (Grundsicherungsgeld) eingelesen, Werte noch nicht bestätigt → Brief B
// (Grundsicherung im Alter) eingelesen → A bleibt unbestätigt: kein Ergebnis, Knopf „Werte stimmen“ da, Datum nicht als geprüft markiert.
// Dazu: Hinweis „Datum nicht sicher erkannt“ verschwindet beim nächsten Brief mit Datum.
async function bestaetigung(ref) {
  const A = H.starte('solo-start.html', { crypto: T.webcrypto }); await warte(60);
  const { $ } = A;
  A.w.__solo.lang('de'); A.w.__solo.set(JC_STATE);
  A.lies(B.jc(Object.assign({}, JC_OK, { gm: 650 }))); await warte(10);
  const offen = () => !$('bs-erk-unten').hidden && /erkannten Werte prüfen/.test(A.txt('bs-erg')) && $('bs-datum').dataset.ok !== '1';
  check('[kette-bild-bescheid-bestaetigt] Brief A eingelesen: Werte offen', offen(), [A.txt('bs-erg').slice(0, 120), $('bs-datum').dataset.ok]);
  A.lies(B.sa({ regel: 563, gm: 450, heiz: 60, eink: 1150 }), true); await warte(10);
  ref.schritt('bestätigung: nach Brief B', bild($('p-bescheid')), 'best');
  check('[kette-bild-bescheid-bestaetigt] nach Brief B (andere Prüfung): Brief A weiter unbestätigt, kein Ergebnis, Datum nicht „geprüft“', offen(), [A.txt('bs-erg').slice(0, 200), $('bs-datum').dataset.ok, $('bs-erk-unten').hidden]);
  A.bestaetige('bs'); await warte(10);
  check('[kette-bild-bescheid-bestaetigt] erst „Werte stimmen“ gibt das Ergebnis frei', !/erkannten Werte prüfen/.test(A.txt('bs-erg')) && /Ergebnis/.test(A.txt('bs-erg')), A.txt('bs-erg').slice(0, 120));
  // Datum: erst ein Brief ohne Datum (Hinweis), dann einer mit Datum (Hinweis weg)
  A.w.PruefpaketLeeren(); await warte(5);
  A.w.PruefpaketLesen.fuelle('jc', { felder: { 'bs-b-kdu': 700 }, herkunft: {} }, null, null); await warte(5);
  const hinweis = () => !!$('bs-datum-fehlt') && !$('bs-datum-fehlt').hidden;
  check('[kette-bild-bescheid-rest] Brief ohne Datum: Hinweis „Datum nicht sicher erkannt“', hinweis() && $('bs-datum').classList.contains('pp-fehlt'));
  A.w.PruefpaketLesen.fuelle('jc', { felder: { 'bs-b-kdu': 710 }, datum: '2026-12-02', herkunft: {} }, null, null); await warte(5);
  check('[kette-bild-bescheid-rest] nächster Brief mit Datum: Hinweis und Markierung „fehlt“ weg', !hinweis() && !$('bs-datum').classList.contains('pp-fehlt') && $('bs-datum').value === '2026-12-02', [hinweis(), $('bs-datum').className]);
  check('[kette-bild-bescheid-bestaetigt] keine Skriptfehler', !A.errors.length, A.errors);
  A.w.close();
}

// Fehlerart „Daten anderer Vorgänge sichtbar“ (Prüfer #371): Texterkennung eines Fotos läuft, die Beratung wechselt den Vorgang → das Ergebnis
// darf nicht im neuen Vorgang landen. Gegenprobe ohne Wechsel: der Brief wird eingelesen.
async function ocrWechsel(ref, lic) {
  for (const wechsel of [true, false]) {
    const A = H.starte('solo-start.html', { lizenz: lic, crypto: T.webcrypto }); await warte(80);
    const { $ } = A;
    A.w.__solo.lang('de');
    await profiAn(A, lic);
    const nav = (a) => A.klick(A.d.querySelector('#appnav [data-ansicht="' + a + '"]'));
    nav('ordner'); await warte(10);
    const anlegen = (name) => { if (!$('vgNameNeu')) A.klick($('vgPlus')); $('vgNameNeu').value = name; $('vgNeuForm').dispatchEvent(new A.w.Event('submit', { bubbles: true, cancelable: true })); };
    anlegen('Fall A'); await warte(30); anlegen('Fall B'); await warte(30);
    const oeffne = (name) => { const z = A.d.querySelector('#setHaushalte [data-vg-name="' + name + '"]'); if (z) A.klick(z); };
    oeffne('Fall A'); await warte(30);
    const text = B.jc(Object.assign({}, JC_OK, { gm: 650 }));
    const ergebnis = { data: { text, words: text.split(/\s+/).filter(Boolean).map((t) => ({ text: t, confidence: 95 })) } };
    const wartend = []; let frei = false;
    const fertig = () => { frei = true; wartend.splice(0).forEach((r) => r(ergebnis)); };
    A.w.Tesseract = { createWorker: () => Promise.resolve({ recognize: () => (frei ? Promise.resolve(ergebnis) : new Promise((res) => { wartend.push(res); })), terminate: () => Promise.resolve() }) };
    A.w.fetch = () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new TextEncoder().encode('/*w*/return"string"==typeof t?t:t.data}/*e*/').buffer) });
    nav('start'); A.klick($('goBriefe')); await warte(10);
    $('elFile').click = () => {};
    Object.defineProperty($('elFile'), 'files', { value: [new A.w.Blob(['jpeg'], { type: 'image/jpeg' })], configurable: true });
    $('elFile').dispatchEvent(new A.w.Event('change', { bubbles: true }));
    await H.bis(() => wartend.length > 0, 4000);
    if (wechsel) { nav('ordner'); await warte(10); oeffne('Fall B'); await warte(50); nav('start'); A.klick($('goBriefe')); await warte(10); }
    fertig();
    await H.bis(() => !$('elScan').disabled && !/wird gelesen/.test(A.txt('elMsg')), 4000); await warte(50);
    if (!wechsel) await H.bis(() => !!$('elJa'), 8000); else await warte(300);
    const ja = !!$('elJa') && A.txt('elErg') !== '';
    if (ja) { A.klick($('elJa')); await warte(50); }
    if (wechsel) check('[kette-bild-bescheid-ocr] Vorgangswechsel: keine Rückfrage zum Brief des vorigen Vorgangs, Ergebnis leer', !ja && A.txt('elErg') === '', A.txt('elErg').slice(0, 100));
    const drin = $('bs-b-regel').value !== '' || /1\.310|Regelbedarf/.test(A.txt('elErg'));
    ref.schritt('ocr ' + (wechsel ? 'mit Vorgangswechsel' : 'ohne Wechsel'), 'bs-b-regel=' + $('bs-b-regel').value + ' | elErg leer=' + (A.txt('elErg') === '') + ' | Scan-Knopf frei=' + !$('elScan').disabled, 'ocr');
    if (wechsel) check('[kette-bild-bescheid-ocr] Vorgangswechsel während der Texterkennung: Brief landet nicht im neuen Vorgang, Knopf wieder frei', !drin && !$('elScan').disabled, [$('bs-b-regel').value, A.txt('elErg').slice(0, 100)]);
    else check('[kette-bild-bescheid-ocr] Gegenprobe ohne Wechsel: Brief aus dem Foto eingelesen', drin, [$('bs-b-regel').value, A.txt('elMsg')]);
    check('[kette-bild-bescheid-ocr] keine Skriptfehler', !A.errors.length, A.errors);
    A.w.close();
  }
}

// Fehlerart „Daten anderer Vorgänge sichtbar“, Merker der Texterkennung (Prüfer #372): Lauf 1 (Fall A) liest „1.310,00“ unsicher, die
// Beratung wechselt zu Fall B und liest dort denselben Bescheid sicher (Lauf 2). Lauf 1 endet nach dem Start von Lauf 2 → seine unsicheren
// Wörter dürfen nicht an Lauf 2 hängen (früher gemeinsamer Merker ocrUnsicher). Gegenprobe: unsicher im eigenen Lauf → Feld markiert.
// Zusätzlich: Hinweis „Einlesen abgebrochen“ beim Wechsel; ohne laufendes Einlesen kein Hinweis.
async function ocrMerker(ref, lic) {
  for (const wechsel of [true, false]) {
    const A = H.starte('solo-start.html', { lizenz: lic, crypto: T.webcrypto }); await warte(80);
    const { $ } = A;
    A.w.__solo.lang('de');
    await profiAn(A, lic);
    const nav = (a) => A.klick(A.d.querySelector('#appnav [data-ansicht="' + a + '"]'));
    nav('ordner'); await warte(10);
    const anlegen = (name) => { if (!$('vgNameNeu')) A.klick($('vgPlus')); $('vgNameNeu').value = name; $('vgNeuForm').dispatchEvent(new A.w.Event('submit', { bubbles: true, cancelable: true })); };
    anlegen('Fall A'); await warte(30); anlegen('Fall B'); await warte(30);
    const oeffne = (name) => { const z = A.d.querySelector('#setHaushalte [data-vg-name="' + name + '"]'); if (z) A.klick(z); };
    oeffne('Fall A'); await warte(30);
    const meldungVorher = A.txt('vgMsg');
    const text = B.jc(JC_OK);
    const ergebnis = (unsicher) => ({ data: { text, words: text.split(/\s+/).filter(Boolean).map((t) => ({ text: t, confidence: unsicher && /^1\.310/.test(t) ? 40 : 95 })) } });
    let lauf = 1; const wartend = { 1: [], 2: [] }, los = {};
    const frei = (n) => { los[n] = true; wartend[n].splice(0).forEach((r) => r()); };
    // Lauf 1 liest unsicher, Lauf 2 sicher (mit Wechsel); ohne Wechsel liest der eine Lauf unsicher (Gegenprobe)
    A.w.Tesseract = { createWorker: () => { const n = lauf; return Promise.resolve({ recognize: () => (los[n] ? Promise.resolve(ergebnis(n === 1)) : new Promise((res) => { wartend[n].push(() => res(ergebnis(n === 1))); })), terminate: () => Promise.resolve() }); } };
    A.w.fetch = () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new TextEncoder().encode('/*w*/return"string"==typeof t?t:t.data}/*e*/').buffer) });
    const foto = () => {
      $('elFile').click = () => {};
      Object.defineProperty($('elFile'), 'files', { value: [new A.w.Blob(['jpeg'], { type: 'image/jpeg' })], configurable: true });
      $('elFile').dispatchEvent(new A.w.Event('change', { bubbles: true }));
    };
    nav('start'); A.klick($('goBriefe')); await warte(10);
    foto(); await H.bis(() => wartend[1].length > 0, 4000);
    let hinweis = '';
    if (wechsel) {
      nav('ordner'); await warte(10); oeffne('Fall B'); await warte(50); hinweis = A.txt('vgMsg');
      nav('start'); A.klick($('goBriefe')); await warte(10);
      lauf = 2; foto(); await H.bis(() => wartend[2].length > 0, 4000);
      frei(1); await warte(100); // alter Lauf endet nach dem Start des neuen
      frei(2);
    } else frei(1);
    await H.bis(() => !!$('elJa'), 8000); await warte(20);
    if ($('elJa')) A.klick($('elJa')); await warte(50);
    const markiert = $('bs-b-regel').classList.contains('pp-unsicher');
    ref.schritt('ocr-merker ' + (wechsel ? 'mit Vorgangswechsel' : 'ohne Wechsel'), 'bs-b-regel=' + $('bs-b-regel').value + ' | unsicher markiert=' + markiert + ' | Meldung=' + hinweis, 'ocr');
    check('[kette-bild-bescheid-ocr] Merker: Brief eingelesen', $('bs-b-regel').value !== '', [$('bs-b-regel').value, A.txt('elMsg')]);
    if (wechsel) {
      check('[kette-bild-bescheid-ocr] Merker: unsichere Wörter des alten Laufs hängen nicht am neuen Brief', !markiert, $('bs-b-regel').className);
      check('[kette-bild-bescheid-ocr] Wechsel während des Einlesens: Hinweis „Einlesen abgebrochen“ in der Meldung', /Fall B/.test(hinweis) && /Einlesen wurde abgebrochen/.test(hinweis), hinweis);
      nav('ordner'); await warte(10); oeffne('Fall A'); await warte(50);
      check('[kette-bild-bescheid-ocr] Wechsel ohne laufendes Einlesen: kein Hinweis', /Fall A/.test(A.txt('vgMsg')) && !/abgebrochen/.test(A.txt('vgMsg')), A.txt('vgMsg'));
    } else {
      check('[kette-bild-bescheid-ocr] Gegenprobe: unsicher im eigenen Lauf → Feld markiert', markiert, $('bs-b-regel').className);
      check('[kette-bild-bescheid-ocr] Gegenprobe: vor dem Einlesen kein Hinweis', !/abgebrochen/.test(meldungVorher), meldungVorher);
    }
    check('[kette-bild-bescheid-ocr] keine Skriptfehler', !A.errors.length, A.errors);
    A.w.close();
  }
}

// Fehlerart „Leeren des Scan-Ordners“ (Prüfer #372): Ein älterer Scan des Dokument-Scanners (App) liest noch, ein neuerer hat begonnen →
// der ältere darf den ganzen Scan-Ordner (aufraeumen) nicht leeren; seine eigenen Seiten löscht er. Gegenprobe: einzelner Scan räumt auf.
async function scanAufraeumen() {
  const A = H.starte('solo-start.html', { crypto: T.webcrypto }); await warte(60);
  const api = A.w.__solo;
  if (!A.w.Capacitor) A.w.Capacitor = { Plugins: {} };
  const plugins = A.w.Capacitor.Plugins;
  check('[kette-bild-bescheid-scan] Schnittstelle für den Test da', !!(api && api.fotoText), Object.keys(api || {}));
  if (!api || !api.fotoText) { A.w.close(); return; }
  const log = []; const recWarten = []; let nr = 0;
  plugins.DokumentScanner = { scannen: () => Promise.resolve({ seiten: ['s' + (++nr)] }), aufraeumen: () => { log.push('aufraeumen'); return Promise.resolve(); } };
  plugins.TextRecognition = { recognize: (o) => new Promise((res) => recWarten.push(() => res({ text: 'Seite ' + o.path }))) };
  plugins.Filesystem = { deleteFile: (o) => { log.push('weg ' + o.path); return Promise.resolve(); } };
  const p1 = api.fotoText(); await H.bis(() => recWarten.length === 1, 2000);
  const p2 = api.fotoText(); await H.bis(() => recWarten.length === 2, 2000);
  recWarten[0](); await p1; await warte(5);
  check('[kette-bild-bescheid-scan] älterer Scan endet nach Start eines neueren: löscht nur seine Seite, leert den Ordner nicht', log.includes('weg s1') && !log.includes('aufraeumen'), log);
  recWarten[1](); await p2; await warte(5);
  check('[kette-bild-bescheid-scan] Gegenprobe: neuester Scan löscht seine Seite und räumt den Ordner auf', log.includes('weg s2') && log.filter((x) => x === 'aufraeumen').length === 1, log);
  check('[kette-bild-bescheid-scan] keine Skriptfehler', !A.errors.length, A.errors);
  A.w.close();
}

// Fehlerart „Rest des vorigen Briefs“ → falscher Rechtsbehelf (Prüfer #364): Bescheid A ist ein Widerspruchsbescheid (Klage) → Vorgang
// wechseln (die App leert dabei alles: PruefpaketLeeren) → Bescheid B kommt über „Meine Anträge“ nur mit Datum (PruefpaketLesen.datum) →
// SoLo muss „Widerspruch bis …“ zeigen, nicht die Klage aus Bescheid A.
async function rechtsbehelf(ref, lic) {
  const A = H.starte('solo-start.html', { crypto: T.webcrypto }); await warte(60);
  const { $ } = A;
  A.w.__solo.lang('de'); A.w.__solo.set(SA_STATE);
  A.lies(muster('feste/sa-widerspruchsbescheid.txt')); await warte(10); A.bestaetige('ga');
  const ok = A.d.querySelector('#elErg .pp-datum-ok'); if (ok) A.klick(ok);
  await warte(10);
  ref.schritt('rechtsbehelf 1: Widerspruchsbescheid (Klage)', bild($('p-gsa')), 'rb');
  check('[kette-bild-bescheid-rb] Widerspruchsbescheid: kein Knopf „Widerspruch“', !$('ga-wid-mach') || $('ga-wid-mach').hidden, A.txt('p-gsa').slice(0, 200));
  A.w.PruefpaketLeeren(); await warte(10);
  A.klick($('goBriefe')); if ($('brief-sa')) A.klick($('brief-sa')); if ($('elSelbst')) A.klick($('elSelbst'));
  const gesetzt = A.w.PruefpaketLesen.datum('sa', '2026-12-10'); await warte(10);
  A.setze('ga-b-miete', '450'); A.setze('ga-b-heiz', '60'); await warte(10);
  if ($('ga-wid-mach')) A.klick($('ga-wid-mach')); await warte(10);
  ref.schritt('rechtsbehelf 2: neuer Bescheid über „Meine Anträge“ (nur Datum)', bild($('p-gsa')), 'rb');
  const t = A.txt('p-gsa'), w = $('ga-wid-text') ? $('ga-wid-text').value : '';
  check('[kette-bild-bescheid-rb] nach dem Wechsel: „Widerspruch bis …“, Knopf da, Schreiben ist ein Widerspruch, keine Klage vom vorigen Brief', gesetzt === true && $('ga-wid-mach') && !$('ga-wid-mach').hidden && /Widerspruch bis \d\d\.\d\d\.\d{4}/.test(t) && /Widerspruch/.test(w) && !/Klage/.test(t + w), [gesetzt, t.slice(0, 400)]);
  check('[kette-bild-bescheid-rb] keine Skriptfehler', !A.errors.length, A.errors);
  A.w.close();
}

(async () => {
  const lic = await T.testLizenzen();
  const ref = H.referenz('bescheid');
  for (const rolle of ['privat', 'profi']) for (const t of TEILE) await lauf(ref, lic, rolle, t);
  for (const rolle of ['privat', 'profi']) await weitere(ref, lic, rolle);
  await rechtsbehelf(ref, lic);
  await elterngeld(ref);
  await egTabelle(ref);
  await plausibel(ref);
  await altersgruppe(ref);
  await bestaetigung(ref);
  await ocrWechsel(ref, lic);
  await ocrMerker(ref, lic);
  await scanAufraeumen();
  ref.pruefe(check);
  ende();
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
