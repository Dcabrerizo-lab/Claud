// Ganzer Ablauf „Leistungs-Check → Antragsmappe → Meine Anträge → Bescheid kommt (Brief prüfen) → Bescheid prüfen → Widerspruch“
// in der fertigen Web-Version (dist) mit JSDOM, für Grundsicherungsgeld, Wohngeld, Kinderzuschlag und Grundsicherung im Alter, in den Rollen
// privat (ohne Profi-Lizenz) und Beratung mit Profi-Lizenz (Testschlüssel nur im Test, test/profi-testlizenz.js), in Voll, Start und Pflege.
// Testbescheide mit eingebauten Abweichungen: test/kette-bescheid/briefe.js. Funde des Prozesstests 13.12.2026 (je eine Prüfung):
//  KB1 Eigene Angaben (Miete, Heizung, Kaltmiete, Wohnkosten) werden nie aus dem Bescheid gefüllt; beide Werte nebeneinander, Abweichung benannt.
//  KB2 „Meine Anträge“ (Bescheid da) → Knopf „Bescheid prüfen“ öffnet die passende Prüfung mit dem Datum.
//  KB3 Alter der Kinder: Altersgruppe aus dem Check reicht, wenn sie das Ergebnis nicht ändert; sonst Frage nach dem genauen Alter.
//  KB4 Prüffragen an die Beratung stehen nicht im Widerspruch, sondern als Hinweis darunter.
//  KB5 Ein neu eingelesener Brief löscht die Bescheid-Werte des vorigen (nichts Altes bleibt stehen).
//  KB6 Empfänger aus einem Briefkopf mit Anschrift in Kommas vollständig („Stadt Nürnberg - Sozialamt, Dietzstraße 4, 90443 Nürnberg“).
//  KB7 Einkommensart aus dem Check: Rente wird nicht als Lohn mit Freibetrag gerechnet (Grundsicherungsgeld) und bei der Grundsicherung im Alter übernommen.
// Aufruf: node test/test-kette-bescheid.js   Testmarke [kette-bescheid]
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const { testLizenzen, webcrypto } = require('./profi-testlizenz.js');
const B = require('./kette-bescheid/briefe.js');
const DIST = path.join(__dirname, '..', 'dist');
let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER [kette-bescheid] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 600) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
async function bis(fn, ms) { const ende = Date.now() + (ms || 3000); while (Date.now() < ende) { if (fn()) return true; await warte(20); } return !!fn(); }
// Bewertungswörter, die in der Privatansicht nicht vorkommen dürfen (wie test/test-profi-dom.js)
const VERBOTEN = /zu deinen Lasten|zu Ihren Lasten|Fehler|falsch berechnet|zu wenig|zu niedrig|zu viel|zu hoch|Vermutlich|rechtswidrig|steht (dir|Ihnen) zu/i;

function starte(html) {
  const errors = [], mem = { 'lotse.ack': '1' }, aus = { clip: null };
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: (t) => { aus.clip = t; return Promise.resolve(); } }, configurable: true });
      w.addEventListener('error', (e) => errors.push(e.message));
    }
  });
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
  const klick = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const setze = (id, v) => { $(id).value = v; $(id).dispatchEvent(new w.Event('input', { bubbles: true })); };
  const txt = (id) => ($(id) ? $(id).textContent.replace(/\s+/g, ' ').trim() : '');
  // Brief als Text einfügen und die vorgeschlagene Art bestätigen (wie „Text einfügen“ → „Lesen“ → „Ja“)
  const lies = (text, ohneStart) => {
    if (!ohneStart) klick($('goBriefe'));
    if ($('elPasteBox').hidden) klick($('elPaste'));
    $('elText').value = text; klick($('elLesen'));
    if ($('elJa')) klick($('elJa'));
  };
  const bestaetige = (p) => { const u = $(p + '-erk-unten'); if (u && !u.hidden) klick($(p + '-erk-ok')); };
  const profiAn = async (lic) => { $('plCode').value = lic; klick($('plEinlesen')); const ok = await bis(() => /Test-Beratungsstelle/.test(txt('plStatus'))); await bis(() => w.SoloProfi.frei()); klick($('beratungBtn')); return ok; }; // Beratungsmodus erst mit gültiger Lizenz (13.12.2026)
  return { w, d, $, klick, setze, txt, lies, bestaetige, profiAn, errors, mem, aus };
}

// Grundsicherungsgeld: Haushalt im Check und Bescheide (ohne Abweichung und mit eingebauten Abweichungen)
const JC_STATE = { adults: 1, kids: 2, kidsU6: 1, kids14: 0, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 1000, ek1Netto: 800, brutto: 1000, netto: 800, miete: 850, heizkosten: 100, mietstufe: '3', vermoegen: 500, gebJahr: 1990, plz: '90419' };
const JC_OK = { regel: 1310, ae: 202.68, gm: 750, heiz: 100, eink: 472, kg: 518 };
const JC_FAELLE = [
  { name: 'ohne Abweichung (Gegenprobe)', v: {}, privat: [], profi: [] },
  { name: 'Miete gekürzt', v: { gm: 650 }, privat: ['Unterkunft und Heizung'], profi: [['kdu', 'bitte prüfen']], begr: /Davon Miete mit Nebenkosten ohne Heizung: anerkannt 650,00 €, tatsächlich 750,00 €/, fragen: true },
  { name: 'Heizung gekürzt', v: { heiz: 50 }, privat: ['Unterkunft und Heizung'], profi: [['kdu', 'bitte prüfen']], begr: /Davon Heizkosten: anerkannt 50,00 €, tatsächlich 100,00 €/, fragen: true },
  { name: 'Einkommen zu hoch', v: { eink: 552 }, privat: ['Angerechnetes Einkommen'], profi: [['einkommen', 'zu deinen Lasten']], begr: /höchstens 472,00 € anzurechnen/ },
  { name: 'Regelbedarf falsch', v: { regel: 1250 }, privat: ['Regelbedarfe'], profi: [['regel', 'zu deinen Lasten']], begr: /Regelbedarfe von 1\.310,00 €/ },
  { name: 'Mehrbedarf vergessen', v: { ae: 0 }, privat: ['Mehrbedarf für Alleinerziehende'], profi: [['mehrAE', 'zu deinen Lasten']], begr: /Mehrbedarf von 202,68 €/ },
  { name: 'Kind fehlt', v: { regel: 920, kg: 259 }, privat: ['Regelbedarfe', 'Angerechnetes Kindergeld'], profi: [['regel', 'zu deinen Lasten']], begr: /Regelbedarfe von 1\.310,00 €/ },
  { name: 'mehrere zugleich', v: { heiz: 50, eink: 552, regel: 1250 }, privat: ['Regelbedarfe', 'Angerechnetes Einkommen', 'Unterkunft und Heizung'], profi: [['regel', 'zu deinen Lasten'], ['einkommen', 'zu deinen Lasten'], ['kdu', 'bitte prüfen']], begr: /Davon Heizkosten: anerkannt 50,00 €/, fragen: true }
];
const NAME = 'Maria Beispiel', STRASSE = 'Clarsbacher Straße 67', ORT = '90419 Nürnberg', JC_STELLE = 'Jobcenter Nürnberg-Stadt, Richard-Wagner-Platz 5, 90443 Nürnberg';

// Ganzer Ablauf Grundsicherungsgeld bis „Meine Anträge“ → „Bescheid prüfen“
async function bisBescheidPruefen(A, fassung) {
  const { $, d, klick, setze, txt } = A;
  A.w.__solo.set(JC_STATE);
  klick(d.querySelector('#appnav [data-ansicht="start"]')); klick($('goLeistungen'));
  const knopf = d.querySelector('[data-antrag="ggeld"]');
  check(`${fassung}: Leistungs-Check zeigt Antragsmappe für Grundsicherungsgeld`, !!knopf);
  if (!knopf) return false;
  klick(knopf);
  check(`${fassung}: Antragsmappe offen`, !$('mappe').hidden);
  setze('p-name', NAME); setze('p-strasse', STRASSE); setze('p-ort', ORT);
  klick($('mappeClose'));
  klick(d.querySelector('#appnav [data-ansicht="ordner"]')); klick($('or-antraege'));
  const art = () => $('ant-ggeld');
  check(`${fassung}: Antrag in „Meine Anträge“`, !!art());
  const stand = (s, datum) => {
    klick(art().querySelector('.ant-aendern-btn'));
    const r = $('antS-ggeld-' + s); r.checked = true; r.dispatchEvent(new A.w.Event('change', { bubbles: true }));
    if (datum) setze('antDatum-ggeld', datum);
    klick(art().querySelector('form button[type="submit"]'));
  };
  stand('ab', null);
  check(`${fassung}: Stand „Abgeschickt“ ohne Knopf „Bescheid prüfen“`, !art().querySelector('.ant-bescheid'), txt('ant-ggeld'));
  stand('bescheid', B.DATUM.iso);
  const bp = art().querySelector('.ant-bescheid');
  check(`[kb2] ${fassung}: „Bescheid da“: Knopf „Bescheid prüfen“ beim Antrag`, !!bp && /Bescheid prüfen/.test(bp.textContent), txt('ant-ggeld'));
  if (!bp) return false;
  klick(bp);
  check(`[kb2] ${fassung}: Knopf öffnet die Prüfung Grundsicherungsgeld mit dem Datum aus „Meine Anträge“`, !$('p-bescheid').hidden && !$('checkBox').hidden && $('bs-datum').value === B.DATUM.iso, [$('p-bescheid').hidden, $('bs-datum').value]);
  return true;
}

async function jcLauf(html, fassung, rolle, lic) {
  const A = starte(html); await warte(30);
  const { $, klick, txt, lies, bestaetige } = A;
  A.w.__solo.lang('de');
  if (rolle === 'profi') check(`${fassung}/${rolle}: Testlizenz gültig`, await A.profiAn(lic));
  const weiter = await bisBescheidPruefen(A, `${fassung}/${rolle}`);
  for (const [i, f] of JC_FAELLE.entries()) {
    const v = Object.assign({}, JC_OK, f.v);
    lies(B.jc(v), i === 0 && weiter);
    const tag = `${fassung}/${rolle}/${f.name}`;
    // KB1: eigene Angaben bleiben, Bescheid-Werte im Feld daneben
    check(`[kb1] ${tag}: eigene Miete und Heizung aus dem Check bleiben (750 / 100), Bescheid daneben (${v.gm} / ${v.heiz})`,
      $('bs-miete').value === '750' && $('bs-heiz').value === '100' && +$('bs-b-miete').value === v.gm && +$('bs-b-heiz').value === v.heiz,
      [$('bs-miete').value, $('bs-heiz').value, $('bs-b-miete').value, $('bs-b-heiz').value]);
    // KB5: kein Wert des vorigen Briefs (Mehrbedarf fehlt im Brief → Feld leer)
    check(`[kb5] ${tag}: Mehrbedarf nur, wenn er im Brief steht`, v.ae ? +$('bs-b-ae').value === v.ae : $('bs-b-ae').value === '', $('bs-b-ae').value);
    check(`${tag}: Personen aus dem Check (1 Erwachsene, 2 Kinder ohne geratenes Alter)`, $('bs-personen').children.length === 3 && [...$('bs-personen').querySelectorAll('tr[data-rolle="kind"] input[id^="bp-alter"]')].every((x) => x.value === ''));
    check(`${tag}: Absender und Empfänger übernommen`, $('bs-name').value === NAME && $('bs-anschrift').value === STRASSE && $('bs-ort').value === ORT && $('bs-jc').value === JC_STELLE && $('bs-bg').value === '73514//0012345', [$('bs-name').value, $('bs-jc').value]);
    check(`${tag}: vor „Werte stimmen“ kein Ergebnis`, /erkannten Werte prüfen/.test(txt('bs-erg')));
    bestaetige('bs');
    const erg = txt('bs-erg');
    // KB3: Kinder mit Altersgruppe aus dem Check, kein „Alter jedes Kindes“
    check(`[kb3] ${tag}: Kinderalter nicht neu abgefragt (Altersgruppe aus dem Check reicht)`, !/Alter jedes Kindes|genaues Alter/.test(erg) && !$('bs-alter-info').hidden, erg.slice(0, 200));
    if (rolle === 'privat') {
      const liste = [...$('bs-erg').querySelectorAll('.pb-liste li strong')].map((x) => x.textContent);
      check(`${tag}: Privat: genau die erwarteten Stellen genannt`, JSON.stringify(liste.sort()) === JSON.stringify(f.privat.slice().sort()), liste);
      if (!f.privat.length) check(`${tag}: Gegenprobe: „stimmt überein“`, /stimmt mit der allgemeinen Rechnung überein/.test(erg), erg.slice(0, 200));
      check(`${tag}: Privat: keine Bewertungswörter`, !VERBOTEN.test(erg), erg.match(VERBOTEN));
      const kdu = f.privat.includes('Unterkunft und Heizung');
      check(`[kb1] ${tag}: Privat: eigene Angabe neben dem Bescheid und neutraler Hinweis zur Beratung`, kdu === /Deine Angabe: 850,00 €/.test(erg) && kdu === !!$('bs-erg').querySelector('.pb-eigen'), erg.slice(0, 400));
      if (f.privat.length) {
        klick($('bs-ber-mach'));
        const bl = $('bs-ber-text').value;
        check(`${tag}: Liste für die Beratung: alle Stellen, eigene Angabe als „meine Angabe“`, f.privat.every((x) => bl.includes(x)) && (!kdu || /Unterkunft und Heizung: im Bescheid [\d.,]+ €, meine Angabe 850,00 €/.test(bl)), bl.slice(0, 500));
      }
    } else {
      const karten = [...$('bs-erg').querySelectorAll('.abw')].map((k) => [k.querySelector('strong').textContent, k.querySelector('.pill').textContent]);
      const erwartet = f.profi.map(([key, pill]) => [{ kdu: 'Unterkunft und Heizung', einkommen: 'Angerechnetes Einkommen', regel: 'Regelbedarfe', mehrAE: 'Mehrbedarf für Alleinerziehende' }[key], pill]);
      check(`${tag}: Profi: erwartete Abweichungen`, erwartet.every((e) => karten.some((k) => k[0] === e[0] && k[1] === e[1])) && (f.profi.length || /Keine sichere Abweichung/.test(erg)), [karten, erg.slice(0, 120)]);
      if (f.fragen) check(`[kb4] ${tag}: Profi: Prüffragen als Hinweis für die Beratung im Ergebnis`, !!$('bs-erg').querySelector('.pp-fragen') && /Aufforderung zur Senkung/.test($('bs-erg').querySelector('.pp-fragen').textContent));
    }
    // Widerspruch
    klick($('bs-wid-mach'));
    const wt = $('bs-wid-text').value;
    check(`${tag}: Widerspruch: Absender, Stelle, Datum, Nummer`, wt.startsWith(`${NAME}\n${STRASSE}\n${ORT}\n\n${JC_STELLE}\n`) && wt.includes(`vom ${B.DATUM.de}`) && wt.includes('Aktenzeichen: 73514//0012345') && wt.trim().endsWith(NAME), wt.slice(0, 300));
    check(`[kb4] ${tag}: keine Prüffragen im Widerspruch`, !/\?|Bitte prüfen/.test(wt), wt.match(/[^\n]*(\?|Bitte prüfen)[^\n]*/));
    if (rolle === 'privat') {
      check(`${tag}: Privat: fristwahrender Widerspruch ohne Begründung`, wt.includes('Die Begründung reiche ich nach.') && !/Begründung:/.test(wt) && !/richtiger Höhe/.test(wt));
      check(`${tag}: Privat: Frist-Hinweis mit Datum`, /Widerspruch bis \d\d\.\d\d\.\d{4}/.test(txt('bs-frist')), txt('bs-frist'));
    } else if (f.profi.length) {
      check(`${tag}: Profi: Begründung mit Zahlen`, /Begründung: Die Leistungen sind zu niedrig festgesetzt/.test(wt) && f.begr.test(wt), wt.slice(300, 1400));
      check(`[kb4] ${tag}: Profi: Prüffragen nur unter dem Schreiben`, !!f.fragen === !!$('bs-wid-fragen') && (!f.fragen || /Angemessenheitsgrenze/.test(txt('bs-wid-fragen'))), txt('bs-wid-fragen'));
    } else {
      check(`${tag}: Profi Gegenprobe: kein erfundener Grund`, !/Begründung:/.test(wt) && /keinen Grund gefunden/.test(txt('bs-frist')) && !$('bs-wid-fragen'), txt('bs-frist'));
    }
    if (i === 0) {
      klick($('bs-wid-copy'));
      check(`${tag}: Kopieren`, await bis(() => A.aus.clip === wt && /Kopiert/.test(txt('bs-copy-msg'))), txt('bs-copy-msg'));
      const mk = $('bs-fristbox') && $('bs-fristbox').querySelector('.fri-merken button');
      if (mk) klick(mk);
      check(`${tag}: Frist merken (oben bei der Frist)`, !!mk && /"wid"/.test(A.mem['lotse.fristliste'] || ''), A.mem['lotse.fristliste']);
    }
  }
  // KB3: genaues Alter nur, wenn die Gruppe das Ergebnis ändert (ein Kind 6–13 bei Alleinerziehenden: 6 → 36 %, 7–13 → 12 % Mehrbedarf)
  {
    const C = starte(html); await warte(30);
    if (rolle === 'profi') await C.profiAn(lic);
    C.w.__solo.set(Object.assign({}, JC_STATE, { kids: 1, kidsU6: 0 }));
    C.lies(B.jc({ regel: 563 + 390, ae: 67.56, gm: 750, heiz: 100, eink: 472, kg: 259 })); C.bestaetige('bs');
    check(`[kb3] ${fassung}/${rolle}: ein Kind 6–13 (Mehrbedarf hängt vom Alter ab): fragt nach dem genauen Alter`, /genaues Alter der Kinder/.test(C.txt('bs-erg')), C.txt('bs-erg').slice(0, 200));
    const kind = C.$('bs-personen').querySelector('tr[data-rolle="kind"] input[id^="bp-alter"]');
    check(`[kb3] ${fassung}/${rolle}: Feld zeigt die Gruppe 6–13 als Hinweis, kein geratenes Alter`, kind && kind.value === '' && kind.placeholder === '6–13');
    C.setze(kind.id, '9');
    check(`[kb3] ${fassung}/${rolle}: mit Alter 9 Ergebnis ohne Abweichung beim Mehrbedarf`, /Ergebnis/.test(C.txt('bs-erg')) && !/genaues Alter/.test(C.txt('bs-erg')) && !/Mehrbedarf für Alleinerziehende(zu deinen Lasten|Im Bescheid)/.test(C.txt('bs-erg')), C.txt('bs-erg').slice(0, 300));
    check(`${fassung}/${rolle}: keine Fehler (Altersfall)`, C.errors.length === 0, C.errors);
  }
  // KB7: Rente aus dem Check ist kein Lohn (kein Erwerbstätigenfreibetrag)
  {
    const C = starte(html); await warte(30);
    C.w.__solo.set(Object.assign({}, JC_STATE, { ek1Art: 'rente', ek1Brutto: 900, ek1Netto: 800 }));
    C.klick(C.$('goBriefe')); C.klick(C.$('brief-jc')); C.klick(C.$('elSelbst'));
    const z = C.$('bs-personen').querySelector('tr[data-rolle="erw"]').querySelectorAll('input');
    check(`[kb7] ${fassung}/${rolle}: Rente aus dem Check als „anderes Einkommen“, nicht als Lohn`, z[1].value === '' && z[2].value === '' && z[3].value === '800', [z[1].value, z[2].value, z[3].value]);
  }
  check(`${fassung}/${rolle}: keine Skriptfehler`, A.errors.length === 0, A.errors);
}

// Wohngeld, Kinderzuschlag, Grundsicherung im Alter: eigene Angabe bleibt, Abweichung benannt, Gegenprobe
async function andereLauf(html, fassung, rolle, lic) {
  const tagR = `${fassung}/${rolle}`;
  // Wohngeld (Check: Warmmiete 900, Heizung 120 → Miete ohne Heizung 780)
  {
    const A = starte(html); await warte(30);
    if (rolle === 'profi') await A.profiAn(lic);
    A.w.__solo.set({ adults: 2, kids: 1, kidsU6: 0, kids14: 0, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 2400, ek1Netto: 1800, brutto: 2400, netto: 1800, ek2Art: 'ohne', miete: 900, heizkosten: 120, mietstufe: '3', vermoegen: 2000, gebJahr: 1985 });
    A.lies(B.wg({ kalt: 780, miete: 856.8, eink: 1608.25, wg: 413 })); A.bestaetige('wg');
    check(`[kb6] ${tagR} Wohngeld: Empfänger aus dem Briefkopf vollständig`, A.$('wg-stelle').value === 'Stadt Nürnberg - Amt für Existenzsicherung - Wohngeldstelle, Dietzstraße 4, 90443 Nürnberg', A.$('wg-stelle').value);
    const ok = A.txt('wg-erg');
    check(`${tagR} Wohngeld Gegenprobe: keine Abweichung, kein erfundener Grund`, rolle === 'privat' ? /stimmt mit der allgemeinen Rechnung überein/.test(ok) : /Keine Abweichung zu deinen Lasten/.test(ok) && !A.$('wg-erg').querySelector('.abw'), ok.slice(0, 300));
    A.lies(B.wg({ kalt: 520, miete: 690.2, eink: 1608.25, wg: 400 })); A.bestaetige('wg');
    check(`[kb1] ${tagR} Wohngeld: eigene Kaltmiete 780 bleibt, Bescheid 520 daneben`, A.$('wg-kalt').value === '780' && A.$('wg-b-kalt').value === '520', [A.$('wg-kalt').value, A.$('wg-b-kalt').value]);
    const e = A.txt('wg-erg');
    check(`[kb1] ${tagR} Wohngeld: Abweichung der Kaltmiete benannt (Bescheid 520 · eigene Angabe 780)`, /Miete ohne Heizung \(Bruttokaltmiete\)/.test(e) && /Im Bescheid: 520,00 € · Deine Angabe: 780,00 €/.test(e), e.slice(0, 600));
    A.klick(A.$('wg-wid-mach'));
    const wt = A.$('wg-wid-text').value;
    check(`[kb4] ${tagR} Wohngeld: keine Prüffragen im Widerspruch`, !/\?|Bitte prüfen/.test(wt) && wt.includes('Stadt Nürnberg - Amt für Existenzsicherung - Wohngeldstelle'), wt.slice(0, 400));
    if (rolle === 'profi') check(`${tagR} Wohngeld: Begründung nennt die Kaltmiete, Fragen darunter`, /Bruttokaltmiete\) \(§ 9 WoGG\): Im Bescheid ist eine Miete ohne Heizkosten von 520,00 € angesetzt/.test(wt) && /Mietvertrag/.test(A.txt('wg-wid-fragen')), wt.slice(300, 1500));
    else check(`${tagR} Wohngeld: Privat fristwahrend`, wt.includes('Die Begründung reiche ich nach.') && !/Begründung:/.test(wt));
    check(`${tagR} Wohngeld: keine Skriptfehler`, A.errors.length === 0, A.errors);
  }
  // Kinderzuschlag (Check: Warmmiete 1000; Kinder 0–5 und 6–13 ohne genaues Alter)
  {
    const A = starte(html); await warte(30);
    if (rolle === 'profi') await A.profiAn(lic);
    A.w.__solo.set({ adults: 2, kids: 2, kidsU6: 1, kids14: 0, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 2500, ek1Netto: 1900, brutto: 2500, netto: 1900, ek2Art: 'ohne', miete: 1000, heizkosten: 130, mietstufe: '3', vermoegen: 2000, gebJahr: 1988 });
    A.lies(B.kz({ wohn: 1000, bedarf: 1722, eink: 1522, kiz: 594 })); A.bestaetige('kz');
    const ok = A.txt('kz-erg');
    check(`[kb3] ${tagR} Kinderzuschlag: Kinder aus dem Check, Alter nicht neu abgefragt`, A.$('kz-kinder').children.length === 2 && !/Alter jedes Kindes|genaues Alter/.test(ok) && !A.$('kz-alter-info').hidden, ok.slice(0, 200));
    check(`${tagR} Kinderzuschlag Gegenprobe: keine Abweichung`, rolle === 'privat' ? /stimmt mit der allgemeinen Rechnung überein/.test(ok) : /Keine Abweichung zu deinen Lasten/.test(ok), ok.slice(0, 300));
    A.lies(B.kz({ wohn: 900, bedarf: 1651, eink: 1700, kiz: 200 })); A.bestaetige('kz');
    check(`[kb1] ${tagR} Kinderzuschlag: eigene Wohnkosten 1000 bleiben, Bescheid 900 daneben`, A.$('kz-wohn').value === '1000' && A.$('kz-b-wohn').value === '900', [A.$('kz-wohn').value, A.$('kz-b-wohn').value]);
    const e = A.txt('kz-erg');
    check(`[kb1] ${tagR} Kinderzuschlag: Abweichung Wohnkosten und Einkommen benannt`, /Wohnkosten \(Miete mit Heizung\)/.test(e) && /Im Bescheid: 900,00 € · Deine Angabe: 1\.000,00 €/.test(e) && /Einkommen der Eltern/.test(e), e.slice(0, 600));
    A.klick(A.$('kz-wid-mach'));
    const wt = A.$('kz-wid-text').value;
    check(`[kb4] ${tagR} Kinderzuschlag: keine Prüffragen im Widerspruch, Empfänger Familienkasse`, !/\?|Bitte prüfen/.test(wt) && wt.includes('Familienkasse') && wt.includes('Kindergeldnummer: 123FK456789'), wt.slice(0, 400));
    check(`${tagR} Kinderzuschlag: keine Skriptfehler`, A.errors.length === 0, A.errors);
  }
  // Grundsicherung im Alter (Check: Rente 1150 netto, Warmmiete 600, Heizung 80)
  {
    const A = starte(html); await warte(30);
    if (rolle === 'profi') await A.profiAn(lic);
    A.w.__solo.set({ adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 1300, ek1Netto: 1150, brutto: 1300, netto: 1150, miete: 600, heizkosten: 80, mietstufe: '3', vermoegen: 5000, gebJahr: 1944 });
    A.lies(B.sa({ regel: 563, gm: 450, heiz: 60, eink: 1150 })); A.bestaetige('ga');
    check(`[kb6] ${tagR} Grundsicherung im Alter: Empfänger mit Amt und Anschrift`, A.$('ga-stelle').value === 'Stadt Nürnberg - Sozialamt, Dietzstraße 4, 90443 Nürnberg', A.$('ga-stelle').value);
    check(`[kb7] ${tagR} Grundsicherung im Alter: Rente aus dem Check übernommen`, A.$('ga-rente1').value === '1150' && A.$('ga-brutto1').value === '1300', [A.$('ga-rente1').value, A.$('ga-brutto1').value]);
    check(`[kb1] ${tagR} Grundsicherung im Alter: eigene Miete 520 / Heizung 80 bleiben, Bescheid 450 / 60 daneben`, A.$('ga-miete').value === '520' && A.$('ga-heiz').value === '80' && A.$('ga-b-miete').value === '450' && A.$('ga-b-heiz').value === '60', [A.$('ga-miete').value, A.$('ga-heiz').value, A.$('ga-b-miete').value, A.$('ga-b-heiz').value]);
    const e = A.txt('ga-erg');
    check(`[kb1] ${tagR} Grundsicherung im Alter: Kürzung der Unterkunft benannt (Bescheid 510 · eigene Angabe 600)`, /Unterkunft und Heizung/.test(e) && /Im Bescheid: 510,00 € · Deine Angabe: 600,00 €/.test(e), e.slice(0, 600));
    A.klick(A.$('ga-wid-mach'));
    const wt = A.$('ga-wid-text').value;
    check(`[kb4] ${tagR} Grundsicherung im Alter: keine Prüffragen im Widerspruch`, !/\?|Bitte prüfen/.test(wt), wt.match(/[^\n]*\?[^\n]*/));
    if (rolle === 'profi') check(`${tagR} Grundsicherung im Alter: Begründung mit Teilbeträgen, Fragen darunter`, /Davon Miete mit Nebenkosten ohne Heizung: anerkannt 450,00 €, tatsächlich 520,00 €\. Davon Heizkosten: anerkannt 60,00 €, tatsächlich 80,00 €/.test(wt) && /§ 35 Abs\. 2 SGB XII/.test(A.txt('ga-wid-fragen')), wt.slice(300, 1500));
    // Gegenprobe
    A.lies(B.sa({ regel: 563, gm: 520, heiz: 80, eink: 1150 })); A.bestaetige('ga');
    const ok = A.txt('ga-erg');
    check(`${tagR} Grundsicherung im Alter Gegenprobe: Unterkunft passt, kein Grund`, !/Deine Angabe/.test(ok) && !A.$('ga-erg').querySelector('.pp-fragen'), ok.slice(0, 400));
    check(`${tagR} Grundsicherung im Alter: keine Skriptfehler`, A.errors.length === 0, A.errors);
  }
}

// Pflege-Fassung (Sie-Form): Grundsicherung im Alter mit gekürzter Heizung, eigene Angabe „Ihre Angabe“
async function pflegeLauf(html, rolle, lic) {
  const A = starte(html); await warte(30);
  if (rolle === 'profi') await A.profiAn(lic);
  A.w.__solo.set({ adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 1300, ek1Netto: 1150, brutto: 1300, netto: 1150, miete: 600, heizkosten: 80, vermoegen: 5000, gebJahr: 1944, pflegegrad: '2' });
  A.lies(B.sa({ regel: 563, gm: 520, heiz: 50, eink: 1150 })); A.bestaetige('ga');
  await warte(20); // Sie-Ebene ersetzt Texte über einen MutationObserver (asynchron)
  const e = A.txt('ga-erg');
  check(`[kb1] Pflege/${rolle}: eigene Heizung 80 bleibt, Bescheid 50 daneben`, A.$('ga-heiz').value === '80' && A.$('ga-b-heiz').value === '50', [A.$('ga-heiz').value, A.$('ga-b-heiz').value]);
  check(`[kb1] Pflege/${rolle}: Sie-Form „Ihre Angabe“, keine Du-Anrede`, /Ihre Angabe: 600,00 €/.test(e) && !/\b(Deine|deine|dein|du)\b/.test(e.replace(/Nicht geprüft:.*$/, '')), e.slice(0, 500));
  if (rolle === 'privat') check(`Pflege/privat: neutraler Hinweis in Sie-Form`, /Nehmen Sie Ihre Unterlagen mit zur Beratung/.test(e), e.slice(0, 500));
  A.klick(A.$('ga-wid-mach'));
  check(`[kb4] Pflege/${rolle}: keine Prüffragen im Widerspruch`, !/\?|Bitte prüfen/.test(A.$('ga-wid-text').value));
  const hin = A.d.querySelector('#p-gsa .pp-eigen-hinweis');
  check(`Pflege: Hinweis an den eigenen Feldern in Sie-Form`, hin && /^Tragen Sie hier ein, was Sie wirklich zahlen/.test(hin.textContent.trim()), hin && hin.textContent);
  check(`Pflege/${rolle}: keine Skriptfehler`, A.errors.length === 0, A.errors);
}

(async () => {
  const T = await testLizenzen();
  const lese = (f) => fs.readFileSync(path.join(DIST, f), 'utf8');
  const VOLL = lese('sozialleistungslotse.html'), START = lese('solo-start.html'), PFLEGE = lese('solo-pflege.html');
  for (const [fassung, html] of [['Voll', VOLL], ['Start', START]]) {
    await jcLauf(html, fassung, 'privat');
    await jcLauf(T.html(html), fassung, 'profi', T.gueltig);
    await andereLauf(html, fassung, 'privat');
    await andereLauf(T.html(html), fassung, 'profi', T.gueltig);
  }
  await pflegeLauf(PFLEGE, 'privat');
  await pflegeLauf(T.html(PFLEGE), 'profi', T.gueltig);
  // Pflegeantrag: „Bescheid da“ → Knopf „Bescheid prüfen“ öffnet die Pflege-Prüfung mit dem Datum (Lücke zwischen Bescheid- und Pflege-Kette, 13.12.2026)
  for (const [fassung, html] of [['Voll', VOLL], ['Start', START]]) {
    const A = starte(html); await warte(30);
    const { $, d, klick, setze, txt } = A;
    A.w.__solo.set({ adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 1100, ek1Netto: 1000, miete: 500, heizkosten: 60, mietstufe: '3', vermoegen: 1000, gebJahr: 1948, pflegegrad: 'antrag', plz: '90419' });
    klick(d.querySelector('#appnav [data-ansicht="start"]')); klick($('goLeistungen'));
    const knopf = d.querySelector('[data-antrag="pflege"]');
    check(`[kb2-pflege] ${fassung}: Antragsmappe Pflege vorhanden`, !!knopf);
    if (knopf) {
      klick(knopf); klick($('mappeClose'));
      klick(d.querySelector('#appnav [data-ansicht="ordner"]')); klick($('or-antraege'));
      const art = $('ant-pflege');
      check(`[kb2-pflege] ${fassung}: Pflegeantrag in „Meine Anträge“`, !!art);
      if (art) {
        klick(art.querySelector('.ant-aendern-btn'));
        const r = $('antS-pflege-bescheid'); if (r) { r.checked = true; r.dispatchEvent(new A.w.Event('change', { bubbles: true })); }
        setze('antDatum-pflege', B.DATUM.iso); klick(art.querySelector('form button[type="submit"]'));
        const bp = $('ant-pflege').querySelector('.ant-bescheid');
        check(`[kb2-pflege] ${fassung}: Knopf „Bescheid prüfen“ beim Pflegeantrag`, !!bp, txt('ant-pflege'));
        if (bp) { klick(bp); check(`[kb2-pflege] ${fassung}: öffnet die Pflege-Prüfung mit dem Datum`, !$('p-pflege').hidden && $('pf-datum').value === B.DATUM.iso, [$('p-pflege').hidden, $('pf-datum').value]); }
      }
    }
    check(`[kb2-pflege] ${fassung}: keine Skriptfehler`, A.errors.length === 0, A.errors);
  }
  // Lizenzprüfung bleibt: eine fremd signierte Lizenz gibt keine Profi-Ansicht
  {
    const A = starte(T.html(VOLL)); await warte(30);
    A.klick(A.$('beratungBtn')); A.$('plCode').value = T.fremd; A.klick(A.$('plEinlesen')); await warte(300);
    A.w.__solo.set(JC_STATE); A.lies(B.jc(Object.assign({}, JC_OK, { heiz: 50 }))); A.bestaetige('bs'); A.klick(A.$('bs-wid-mach'));
    check('Fremde Lizenz: Privatansicht, fristwahrender Widerspruch', !/zu deinen Lasten/.test(A.txt('bs-erg')) && A.$('bs-wid-text').value.includes('Die Begründung reiche ich nach.'));
  }
  console.log(fehler ? `[kette-bescheid] ${fehler} von ${n} Prüfungen fehlgeschlagen` : `[kette-bescheid] alle ${n} Prüfungen bestanden`);
  process.exit(fehler ? 1 : 0);
})();
