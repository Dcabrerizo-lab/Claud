// Prozesskette „Brief prüfen“, jedes Eingabefeld der Bescheid-Prüfungen [brief-felder] (Qualitätstor Punkt 1, David 13.12.2026), Start-Version
// (einzige ausgelieferte Fassung), gebaute App (dist/solo-start.html) in JSDOM, nur Bedienung über die Oberfläche.
// Fehlerart „Feld ohne Wirkung oder falsch verdrahtet“: Für Grundsicherungsgeld (bs), Grundsicherung im Alter (ga), Wohngeld (wg),
// Kinderzuschlag (kz) und Nebenkosten (nk) wird jedes Feld einzeln geändert. Nach jeder Änderung muss die Vergleichstabelle der App
// („Alle Posten im Vergleich“: nach SoLo, im Bescheid) bzw. die Befunde genau dem entsprechen, was die Rechenmodule (erweiterungen/*.js,
// in Node unabhängig aufgerufen) aus denselben Angaben rechnen. Ein vertauschtes, vergessenes oder falsch gelesenes Feld fällt so auf.
// Dazu je Prüfung: Schreiben mit Absender (Name, Straße, Ort in dieser Reihenfolge), „Text kopieren“ übernimmt genau den Text, Liste für
// die Beratung (Privatansicht) mit Kopieren, Stellungnahme Kostensenkung kopieren. Rolle Berater: Testlizenz nur im Speicher dieses Tests.
// Gegenprobe: Bescheid passt → keine Abweichung, kein erfundener Grund.
// Aufruf: node test/test-kette-brief-felder.js
'use strict';
const K = require('./kette-hilfe.js');
const TL = require('./profi-testlizenz.js');
const Rules = require('../src/rules.js');
const SGB2 = require('../erweiterungen/bescheid-sgb2.js');
const GSA = require('../erweiterungen/bescheid-gsa.js');
const WG = require('../erweiterungen/bescheid-wg.js');
const KIZ = require('../erweiterungen/bescheid-kiz.js');
const NK = require('../erweiterungen/nebenkosten.js');
const { ck, ende } = K.pruefer('brief-felder');
const DE = require('../dist/i18n-start.js').de;
const eur = (x) => SGB2.eur(x);
const num = (v) => (v === '' || v == null ? null : +v);
const heute = () => { const d = new Date(), z = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; }; // Ortszeit wie die App
const sicht = (el) => !!el && !el.hidden && !el.closest('[hidden]');
const zuStart = async (s) => { K.nav(s, 'start'); await K.bis(() => s.w.__solo.nav().ansicht === 'start' && !s.$('v-start').hidden, 3000); await K.warte(150); };
let LIZ = null;
async function seite(rolle) {
  const mem = { 'lotse.ack': '1' };
  if (rolle !== 'berater') return K.seite(mem, { fassung: 'start', clip: 'ok', breite: 1280 });
  LIZ = LIZ || await TL.testLizenzen();
  const s = K.seite(mem, { html: LIZ.html(K.roh('start')), clip: 'ok', breite: 1280 });
  await K.warte(80);
  await TL.lizenzEinlesen(s.w, LIZ.gueltig);
  K.nav(s, 'einst'); if (s.$('beratungBtn').getAttribute('aria-checked') !== 'true') s.$('beratungBtn').click();
  await K.warte(30);
  return s;
}
// Absender wählen und „Werte selbst eingeben“ (bei Jobcenter unter „Mehr“)
async function panel(s, brief, teil) {
  await zuStart(s);
  s.$('goBriefe').click(); await K.bis(() => s.w.__solo.nav().ansicht === 'briefe', 3000); await K.warte(30);
  s.$('brief-' + brief).click(); await K.warte(40);
  if (sicht(s.$('elMehr')) && !sicht(s.$('elSelbst'))) s.$('elMehr').open = true;
  if (sicht(s.$('elSelbst'))) s.$('elSelbst').click();
  await K.warte(40);
  return sicht(s.$(teil));
}
function setze(s, id, v) {
  const el = s.$(id);
  if (!el) throw new Error('Feld fehlt: ' + id);
  if (el.type === 'checkbox' || el.type === 'radio') { el.checked = !!v; K.fire(s, el, 'change'); return; }
  el.value = v == null ? '' : String(v);
  if (el.tagName === 'SELECT') K.fire(s, el, 'change'); else K.fire(s, el, 'input');
}
const fuelle = (s, V) => Object.entries(V).forEach(([k, v]) => { if (!Array.isArray(v)) setze(s, k, v); });
// Vergleichstabelle der App und Soll aus dem Rechenmodul
function tabelle(s, p) {
  return [...s.d.querySelectorAll('#' + p + '-erg details table tbody tr')].map((tr) => { const td = tr.querySelectorAll('td'); return [td[0].firstChild.textContent, td[1].textContent, td[2].textContent].join(' | '); });
}
const sollTabelle = (r) => r.posten.map((p) => [p.name, p.eigen ? eur(p.erwartet) + ' (deine Angabe)' : p.erwartetAlt != null ? eur(p.erwartet) + ' oder ' + eur(p.erwartetAlt) : eur(p.erwartet), p.bescheid == null ? '–' : eur(p.bescheid)].join(' | '));
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Jedes Feld einzeln ändern; nach jeder Änderung Tabelle = Modul
async function jedesFeld(s, p, V, felder, soll, extra) {
  for (const [id, neu] of felder) {
    V[id] = neu; setze(s, id, neu); await K.warte(30);
    const ist = tabelle(s, p), sl = soll(V);
    ck('[brief-felder] ' + p + ': Feld „' + id + '“ = ' + JSON.stringify(neu) + ' wirkt wie im Rechenmodul', ist.length > 0 && gleich(ist, sl), { ist, soll: sl });
    if (extra) extra(id);
  }
}
// Felder des Schreibens je Prüfung ausdrücklich (Landkarte: jede id mit Test)
const SCHREIBEN = {
  ga: { name: 'ga-name', anschrift: 'ga-anschrift', ort: 'ga-ort', mach: 'ga-wid-mach', text: 'ga-wid-text', copy: 'ga-wid-copy' },
  wg: { name: 'wg-name', anschrift: 'wg-anschrift', ort: 'wg-ort', mach: 'wg-wid-mach', text: 'wg-wid-text', copy: 'wg-wid-copy' }
};
const BERATUNG = {
  bs: { mach: 'bs-ber-mach', text: 'bs-ber-text', copy: 'bs-ber-copy' }, ga: { mach: 'ga-ber-mach', text: 'ga-ber-text', copy: 'ga-ber-copy' },
  wg: { mach: 'wg-ber-mach', text: 'wg-ber-text', copy: 'wg-ber-copy' }, kz: { mach: 'kz-ber-mach', text: 'kz-ber-text', copy: 'kz-ber-copy' }
};
async function schreiben(s, p, titel) {
  const F = SCHREIBEN[p];
  setze(s, F.name, 'Erika Beispiel'); setze(s, F.anschrift, 'Lindenweg 3'); setze(s, F.ort, '90419 Nürnberg');
  s.$(F.mach).click(); await K.warte(30);
  const t = s.$(F.text).value;
  ck('[brief-felder] ' + p + ': ' + titel + ' mit Absender oben (Name, Straße, PLZ und Ort)', /^Erika Beispiel\nLindenweg 3\n90419 Nürnberg\n/.test(t), t.slice(0, 120));
  s.aus.clip = null; s.$(F.copy).click(); await K.bis(() => s.aus.clip != null, 1500);
  ck('[brief-felder] ' + p + ': „Text kopieren“ übernimmt genau das Schreiben', s.aus.clip === t && t.length > 100);
}
async function beratungsliste(s, p, namen) {
  const F = BERATUNG[p], m = s.$(F.mach);
  ck('[brief-felder] ' + p + ' privat: Knopf „Liste für die Beratung“ bei Abweichung', sicht(m));
  if (!m) return;
  m.click(); await K.warte(30);
  const t = s.$(F.text).value;
  ck('[brief-felder] ' + p + ' privat: Liste nennt die abweichenden Posten', !s.$(F.text).hidden && namen.every((n) => t.includes(n)), { namen, t: t.slice(0, 400) });
  s.aus.clip = null; s.$(F.copy).click(); await K.bis(() => s.aus.clip != null, 1500);
  ck('[brief-felder] ' + p + ' privat: „Text kopieren“ übernimmt genau die Liste', s.aus.clip === t);
}

// ---------- Grundsicherungsgeld (bs) ----------
const bsE = (V) => ({
  personen: V.personen.map((x) => ({ rolle: x.rolle, alter: x.alter, gruppe: '', brutto: +x.brutto || 0, netto: +x.netto || 0, sonstiges: +x.sonstiges || 0, schwanger: !!x.schwanger })), leereZeilen: 0,
  warmwasserDezentral: !!V['bs-ww'], miete: { tatsaechlich: num(V['bs-miete']), heizung: num(V['bs-heiz']) },
  bescheid: { regel: num(V['bs-b-regel']), mehrAE: num(V['bs-b-ae']), mehrSchwanger: num(V['bs-b-schw']), mehrWW: num(V['bs-b-ww']), kdu: num(V['bs-b-kdu']), unterkunft: num(V['bs-b-miete']), heizung: num(V['bs-b-heiz']), einkommen: num(V['bs-b-eink']), kindergeld: num(V['bs-b-kg']), zahlbetrag: num(V['bs-b-zahl']) } });
async function bsPersonen(s, personen) {
  while (s.$('bs-personen').children.length < personen.length) { s.$(personen[s.$('bs-personen').children.length].rolle === 'erw' ? 'bs-erw' : 'bs-kind').click(); await K.warte(10); }
  [...s.$('bs-personen').children].forEach((tr, i) => { const x = personen[i], inp = tr.querySelectorAll('input'); [x.alter, x.brutto, x.netto, x.sonstiges].forEach((v, j) => { inp[j].value = v == null ? '' : String(v); K.fire(s, inp[j], 'input'); }); inp[4].checked = !!x.schwanger; K.fire(s, inp[4], 'change'); });
  await K.warte(30);
}
async function bs(rolle) {
  const s = await seite(rolle);
  ck('[brief-felder] bs ' + rolle + ': Formular Grundsicherungsgeld offen', await panel(s, 'jc', 'bs-form'));
  const V = { personen: [{ rolle: 'erw', alter: 30, brutto: 600, netto: 480, sonstiges: 0, schwanger: true }, { rolle: 'kind', alter: 3 }],
    'bs-miete': 600, 'bs-heiz': 90, 'bs-ww': false, 'bs-b-regel': 563 + 390, 'bs-b-ae': 0, 'bs-b-schw': 0, 'bs-b-ww': 0, 'bs-b-kdu': 690, 'bs-b-miete': 600, 'bs-b-heiz': 90, 'bs-b-eink': 300, 'bs-b-kg': 259, 'bs-b-zahl': 900 };
  await bsPersonen(s, V.personen);
  fuelle(s, V); await K.warte(40);
  const soll = (v) => sollTabelle(SGB2.pruefe(bsE(v), Rules));
  if (rolle === 'berater') {
    ck('[brief-felder] bs: Vergleichstabelle = Rechenmodul (Grundstand)', gleich(tabelle(s, 'bs'), soll(V)) && tabelle(s, 'bs').length > 0, { ist: tabelle(s, 'bs'), soll: soll(V) });
    await jedesFeld(s, 'bs', V, [['bs-ww', true], ['bs-b-schw', 50], ['bs-b-ww', 20], ['bs-ww', false]], soll);
    // Haken „schwanger“ in der Personenzeile wirkt
    V.personen[0].schwanger = false; await bsPersonen(s, V.personen);
    ck('[brief-felder] bs: „schwanger“ abgewählt wirkt wie im Rechenmodul (Mehrbedarf entfällt)', gleich(tabelle(s, 'bs'), soll(V)), { ist: tabelle(s, 'bs'), soll: soll(V) });
  } else {
    // privat: Warmwasser in der Wohnung, im Bescheid kein Mehrbedarf → Abweichung genannt; Gegenprobe Bescheid passt → keine
    setze(s, 'bs-ww', true); await K.warte(30);
    const r = SGB2.pruefe(bsE(Object.assign({}, V, { 'bs-ww': true })), Rules);
    const ww = r.posten.find((p) => /Warmwasser/.test(p.name));
    ck('[brief-felder] bs privat: Warmwasser im Bescheid vergessen → Abweichung „Warmwasser“', !!ww && /Warmwasser/.test(s.$('bs-erg').textContent), s.$('bs-erg').textContent.slice(0, 300));
    await beratungsliste(s, 'bs', [ww ? ww.name : 'Warmwasser']);
    setze(s, 'bs-b-ww', ww ? ww.erwartet : 0); await K.warte(30);
    const lst = [...s.d.querySelectorAll('#bs-erg .pb-liste li strong')].map((x) => x.textContent);
    ck('[brief-felder] bs privat: Gegenprobe Warmwasser passt → nicht mehr genannt (kein erfundener Grund)', !lst.some((x) => /Warmwasser/.test(x)), lst);
  }
  ck('[brief-felder] bs ' + rolle + ': keine Skriptfehler', s.errors.length === 0, s.errors);
}

// ---------- Grundsicherung im Alter (ga) ----------
const gaE = (V) => {
  const person = (i) => ({ renteNetto: +V['ga-rente' + i] || 0, renteBrutto: +V['ga-brutto' + i] || 0, zusatzRente: +V['ga-zus' + i] || 0, lohnNetto: +V['ga-lohn' + i] || 0, lohnBrutto: +V['ga-lohnb' + i] || 0,
    sonstiges: +V['ga-sonst' + i] || 0, versicherungen: +V['ga-vers' + i] || 0, grundrente33: !!V['ga-gr' + i], mzG: !!V['ga-g' + i] });
  return { personen: V['ga-zahl'] === '2' ? [person(1), person(2)] : [person(1)], warmwasserDezentral: !!V['ga-ww'], miete: { tatsaechlich: num(V['ga-miete']), heizung: num(V['ga-heiz']) },
    bescheid: { regel: num(V['ga-b-regel']), mehrG: num(V['ga-b-g']), mehrWW: num(V['ga-b-ww']), kdu: num(V['ga-b-kdu']), unterkunft: num(V['ga-b-miete']), heizung: num(V['ga-b-heiz']), einkommen: num(V['ga-b-eink']), zahlbetrag: num(V['ga-b-zahl']) } };
};
async function ga(rolle) {
  const s = await seite(rolle);
  ck('[brief-felder] ga ' + rolle + ': Formular Grundsicherung im Alter offen', await panel(s, 'sa', 'ga-form'));
  const V = { 'ga-zahl': '2', 'ga-miete': 520, 'ga-heiz': 80, 'ga-ww': false, 'ga-rente1': 700, 'ga-brutto1': 790, 'ga-rente2': 300, 'ga-brutto2': 340,
    'ga-b-regel': 1012, 'ga-b-g': 0, 'ga-b-ww': 0, 'ga-b-kdu': 600, 'ga-b-miete': 520, 'ga-b-heiz': 80, 'ga-b-eink': 950, 'ga-b-zahl': 650 };
  fuelle(s, V); await K.warte(40);
  ck('[brief-felder] ga: Paar → Person 2 sichtbar', !s.$('ga-p2').hidden);
  const soll = (v) => sollTabelle(GSA.pruefe(gaE(v), Rules));
  if (rolle === 'berater') {
    ck('[brief-felder] ga: Vergleichstabelle = Rechenmodul (Grundstand)', gleich(tabelle(s, 'ga'), soll(V)) && tabelle(s, 'ga').length > 0, { ist: tabelle(s, 'ga'), soll: soll(V) });
    const zeile = () => { const r = GSA.pruefe(gaE(V), Rules); return `Nach SoLo: Bedarf ${eur(r.erwartet.bedarf)}, anzurechnendes Einkommen ${eur(r.erwartet.einkommen)}, Zahlbetrag ${eur(r.erwartet.zahlbetrag)}.`; };
    await jedesFeld(s, 'ga', V, [['ga-ww', true], ['ga-b-ww', 15], ['ga-sonst1', 60], ['ga-vers1', 25], ['ga-brutto2', 420], ['ga-zus2', 110], ['ga-lohn2', 200], ['ga-lohnb2', 260],
      ['ga-sonst2', 30], ['ga-vers2', 18], ['ga-gr2', true], ['ga-g2', true]], soll,
    (id) => { if (['ga-ww', 'ga-vers1', 'ga-lohnb2', 'ga-g2'].includes(id)) ck('[brief-felder] ga: nach „' + id + '“ Bedarf, Einkommen, Zahlbetrag wie im Rechenmodul', s.$('ga-erg').textContent.includes(zeile()), [zeile(), s.$('ga-erg').textContent.slice(0, 300)]); });
  } else {
    setze(s, 'ga-ww', true); await K.warte(30);
    const r = GSA.pruefe(gaE(Object.assign({}, V, { 'ga-ww': true })), Rules), ww = r.posten.find((p) => /Warmwasser/.test(p.name));
    ck('[brief-felder] ga privat: Warmwasser im Bescheid vergessen → Abweichung genannt', !!ww && ww.wirkung !== 'passt' && /Warmwasser/.test(s.$('ga-erg').textContent), s.$('ga-erg').textContent.slice(0, 300));
    await beratungsliste(s, 'ga', [ww ? ww.name : 'Warmwasser']);
    await schreiben(s, 'ga', 'Widerspruch');
  }
  ck('[brief-felder] ga ' + rolle + ': keine Skriptfehler', s.errors.length === 0, s.errors);
}

// ---------- Wohngeld (wg) ----------
const wgE = (V) => ({ personen: +V['wg-n'] || 1, stufe: +V['wg-stufe'], bruttokalt: +V['wg-kalt'] || 0, schwerbehindert: +V['wg-sb'] || 0, alleinerziehend: !!V['wg-ae'],
  mitglieder: V.mitglieder.map((m) => Object.assign({ art: m.art, abzug: +m.abzug, brutto: +m.brutto || 0, unterhalt: +m.unterhalt || 0 }, m.abzugOffen ? { abzugOffen: true } : {}, m.minijob ? { minijob: true } : {})),
  bescheid: { miete: num(V['wg-b-miete']), einkommen: num(V['wg-b-eink']), wohngeld: num(V['wg-b-wg']), bruttokalt: num(V['wg-b-kalt']) } });
async function wg(rolle) {
  const s = await seite(rolle);
  ck('[brief-felder] wg ' + rolle + ': Formular Wohngeld offen', await panel(s, 'wg', 'wg-form'));
  const V = { 'wg-n': 2, 'wg-stufe': '3', 'wg-kalt': 650, 'wg-sb': 0, 'wg-ae': false, mitglieder: [{ art: 'lohn', abzug: 30, brutto: 1900, unterhalt: 0 }],
    'wg-b-miete': 650, 'wg-b-eink': 1100, 'wg-b-wg': 150, 'wg-b-kalt': 650 };
  if (!s.$('wg-mitglieder').children.length) { s.$('wg-plus').click(); await K.warte(20); }
  ck('[brief-felder] wg: eine Einkommenszeile', s.$('wg-mitglieder').children.length === 1);
  const tr = s.$('wg-mitglieder').children[0], se = tr.querySelectorAll('select'), inp = tr.querySelectorAll('input');
  se[0].value = 'lohn'; K.fire(s, se[0], 'change'); se[1].value = '30'; K.fire(s, se[1], 'change'); inp[0].value = '1900'; K.fire(s, inp[0], 'input');
  fuelle(s, V); await K.warte(40);
  const soll = (v) => sollTabelle(WG.pruefe(wgE(v), Rules));
  if (rolle === 'berater') {
    ck('[brief-felder] wg: Vergleichstabelle = Rechenmodul (Grundstand)', gleich(tabelle(s, 'wg'), soll(V)) && tabelle(s, 'wg').length > 0, { ist: tabelle(s, 'wg'), soll: soll(V) });
    await jedesFeld(s, 'wg', V, [['wg-sb', 1], ['wg-ae', true], ['wg-sb', 0], ['wg-ae', false]], soll);
    // zweites Einkommen über „Einkommen hinzufügen“
    s.$('wg-plus').click(); await K.warte(20);
    const t2 = s.$('wg-mitglieder').children[1], i2 = t2.querySelectorAll('input'); i2[0].value = '450'; K.fire(s, i2[0], 'input'); await K.warte(30);
    // neue Zeile ohne eigene Wahl: 450 € ist ein Minijob → 0 %, 10 % passt, kein Pauschbetrag (§ 14 Abs. 1 Satz 3 WoGG; Prüfrunde 9, [r9-wglohn])
    V.mitglieder.push({ art: 'lohn', abzug: 0, abzugOffen: true, minijob: true, brutto: 450, unterhalt: 0 });
    ck('[brief-felder] wg: „Einkommen hinzufügen“ mit 450 € wirkt wie im Rechenmodul', gleich(tabelle(s, 'wg'), soll(V)), { ist: tabelle(s, 'wg'), soll: soll(V) });
  } else {
    await beratungsliste(s, 'wg', WG.pruefe(wgE(V), Rules).posten.filter((p) => ['zuWenig', 'zuViel', 'pruefen'].includes(p.wirkung)).map((p) => p.name));
    await schreiben(s, 'wg', 'Widerspruch');
  }
  ck('[brief-felder] wg ' + rolle + ': keine Skriptfehler', s.errors.length === 0, s.errors);
}

// ---------- Kinderzuschlag (kz) ----------
const kzE = (V) => ({ eltern: [{ brutto: +V['kz-b1'] || 0, netto: +V['kz-n1'] || 0 }].concat(V['kz-zahl'] === '2' ? [{ brutto: +V['kz-b2'] || 0, netto: +V['kz-n2'] || 0 }] : []),
  kinder: V.kinder.map((k) => ({ alter: k.alter, gruppe: '', unterhalt: +k.unterhalt || 0, eigenes: +k.eigenes || 0 })), wohnkosten: +V['kz-wohn'] || 0, datum: '',
  bescheid: { bedarf: num(V['kz-b-bedarf']), einkommen: num(V['kz-b-eink']), kiz: num(V['kz-b-kiz']), wohnkosten: num(V['kz-b-wohn']) } });
async function kzKinder(s, kinder) {
  while (s.$('kz-kinder').children.length < kinder.length) { s.$('kz-plus').click(); await K.warte(10); }
  [...s.$('kz-kinder').children].forEach((tr, i) => { const k = kinder[i], inp = tr.querySelectorAll('input'); [k.alter, k.unterhalt, k.eigenes].forEach((v, j) => { inp[j].value = v == null ? '' : String(v); K.fire(s, inp[j], 'input'); }); });
  await K.warte(30);
}
async function kz(rolle) {
  const s = await seite(rolle);
  ck('[brief-felder] kz ' + rolle + ': Formular Kinderzuschlag offen', await panel(s, 'fk', 'kz-form'));
  const V = { 'kz-zahl': '2', 'kz-wohn': 950, 'kz-b1': 2200, 'kz-n1': 1650, 'kz-b2': 0, 'kz-n2': 0, kinder: [{ alter: 4, unterhalt: 0, eigenes: 0 }],
    'kz-b-wohn': 950, 'kz-b-bedarf': 1700, 'kz-b-eink': 1500, 'kz-b-kiz': 200 };
  fuelle(s, V);
  ck('[brief-felder] kz: „Kind hinzufügen“ legt eine Zeile an', (s.$('kz-plus').click(), s.$('kz-kinder').children.length === 1));
  await kzKinder(s, V.kinder);
  const soll = (v) => sollTabelle(KIZ.pruefe(kzE(v), Rules));
  if (rolle === 'berater') {
    ck('[brief-felder] kz: Vergleichstabelle = Rechenmodul (Grundstand)', gleich(tabelle(s, 'kz'), soll(V)) && tabelle(s, 'kz').length > 0, { ist: tabelle(s, 'kz'), soll: soll(V) });
    await jedesFeld(s, 'kz', V, [['kz-b1', 2600], ['kz-n1', 1900], ['kz-n2', 300], ['kz-b2', 400]], soll);
    V.kinder.push({ alter: 9, unterhalt: 0, eigenes: 0 }); await kzKinder(s, V.kinder);
    ck('[brief-felder] kz: zweites Kind (9 Jahre) wirkt wie im Rechenmodul', gleich(tabelle(s, 'kz'), soll(V)), { ist: tabelle(s, 'kz'), soll: soll(V) });
  } else {
    await beratungsliste(s, 'kz', KIZ.pruefe(kzE(V), Rules).posten.filter((p) => ['zuWenig', 'zuViel', 'pruefen'].includes(p.wirkung)).map((p) => p.name));
    setze(s, 'kz-name', 'Erika Beispiel'); setze(s, 'kz-anschrift', 'Lindenweg 3'); setze(s, 'kz-ort', '90419 Nürnberg');
    s.$('kz-wid-mach').click(); await K.warte(30);
    const t = s.$('kz-wid-text').value;
    ck('[brief-felder] kz: Widerspruch mit Absender oben, an die Familienkasse', /^Erika Beispiel\nLindenweg 3\n90419 Nürnberg\n/.test(t) && t.includes('Familienkasse'), t.slice(0, 160));
    s.aus.clip = null; s.$('kz-wid-copy').click(); await K.bis(() => s.aus.clip != null, 1500);
    ck('[brief-felder] kz: „Text kopieren“ übernimmt genau das Schreiben', s.aus.clip === t);
  }
  ck('[brief-felder] kz ' + rolle + ': keine Skriptfehler', s.errors.length === 0, s.errors);
}

// ---------- Nebenkosten (nk) ----------
const nkA = (V) => ({ von: V['nk-von'], bis: V['nk-bis'], zugang: V['nk-zugang'], vorauszahlungen: +V['nk-voraus'] || 0, wohnflaeche: +V['nk-wfl'] || 0, gesamtflaeche: +V['nk-gfl'] || 0,
  posten: V.posten.map((p) => ({ bez: p.bez, gesamt: +p.gesamt || 0, anteil: +p.anteil || 0, flaeche: !!p.flaeche })),
  heiz: { anteil: +V['nk-heiz'] || 0, verbrauchProzent: String(V['nk-verbr'] == null ? '' : V['nk-verbr']) }, co2: { kosten: +V['nk-co2'] || 0, kgJeQm: String(V['nk-kg'] == null ? '' : V['nk-kg']), vermieterAbgezogen: !!V['nk-co2ab'] }, co2Fehlt: !!V['nk-co2fehlt'] });
async function nkPosten(s, posten) {
  while (s.$('nk-posten').children.length < posten.length) { s.$('nk-plus').click(); await K.warte(10); }
  [...s.$('nk-posten').children].forEach((tr, i) => { const p = posten[i], inp = tr.querySelectorAll('input'); [p.bez, p.gesamt, p.anteil].forEach((v, j) => { inp[j].value = v == null ? '' : String(v); K.fire(s, inp[j], 'input'); }); inp[3].checked = !!p.flaeche; K.fire(s, inp[3], 'change'); });
  await K.warte(30);
}
const befunde = (s) => [...s.d.querySelectorAll('#nk-erg ul li')].map((li) => li.textContent.replace(/^(prüfen lassen|Fehler|prüfen) /, ''));
async function nk(rolle) {
  const s = await seite(rolle);
  ck('[brief-felder] nk ' + rolle + ': Formular Nebenkosten offen', await panel(s, 'vm', 'nk-form'));
  const jahr = new Date().getFullYear() - 1;
  const V = { 'nk-von': jahr + '-01-01', 'nk-bis': jahr + '-12-31', 'nk-zugang': heute(), 'nk-voraus': 1800, 'nk-wfl': 60, 'nk-gfl': 600, 'nk-heiz': 900, 'nk-verbr': 70, 'nk-co2': 120, 'nk-kg': 30, 'nk-co2ab': false, 'nk-co2fehlt': false,
    posten: [{ bez: 'Grundsteuer', gesamt: 2400, anteil: 240, flaeche: true }] };
  await nkPosten(s, V.posten);
  ck('[brief-felder] nk: „Posten hinzufügen“ legt Zeilen an', (s.$('nk-plus').click(), s.$('nk-posten').children.length === 2));
  // eingebaute Fehler: zwei nicht umlagefähige Posten und ein unbekannter („bitte prüfen“)
  V.posten.push({ bez: 'Verwaltungskosten', gesamt: '', anteil: 180, flaeche: false }, { bez: 'Reparatur Haustür', gesamt: '', anteil: 95, flaeche: false }, { bez: 'Sonstige Betriebskosten', gesamt: '', anteil: 40, flaeche: false });
  await nkPosten(s, V.posten);
  fuelle(s, V); await K.warte(40);
  const sollB = (v) => { const r = NK.pruefe(nkA(v)); return rolle === 'berater' ? r.befunde.map((b) => b.text) : r.befunde.map((b) => b.neutral || b.text); };
  ck('[brief-felder] nk ' + rolle + ': Befunde = Rechenmodul (Grundstand: nicht umlagefähige Posten)', gleich(befunde(s), sollB(V)) && befunde(s).length > 0, { ist: befunde(s), soll: sollB(V) });
  for (const [id, neu] of [['nk-verbr', 40], ['nk-co2ab', true], ['nk-kg', 55], ['nk-co2', 300], ['nk-co2ab', false], ['nk-co2fehlt', true], ['nk-verbr', 70]]) {
    V[id] = neu; setze(s, id, neu); await K.warte(30);
    ck('[brief-felder] nk ' + rolle + ': Feld „' + id + '“ = ' + JSON.stringify(neu) + ' wirkt wie im Rechenmodul', gleich(befunde(s), sollB(V)), { ist: befunde(s), soll: sollB(V) });
  }
  // Leistungen für die Miete: Hinweis passend zur Stelle
  setze(s, 'nk-leist', 'gsa'); await K.warte(30);
  ck('[brief-felder] nk ' + rolle + ': „Grundsicherung im Alter“ → Hinweis nennt das Sozialamt', /Sozialamt/.test(s.$('nk-erg').textContent) && !/Jobcenter übernehmen/.test(s.$('nk-erg').textContent));
  setze(s, 'nk-leist', 'wohngeld'); await K.warte(30);
  ck('[brief-felder] nk ' + rolle + ': „Wohngeld“ → Hinweis Wohngeldstelle, kein Sozialamt/Jobcenter', /Wohngeldstelle/.test(s.$('nk-erg').textContent) && !/Sozialamt|Jobcenter/.test(s.$('nk-erg').textContent));
  // Schreiben an den Vermieter
  [['nk-name', 'Erika Beispiel'], ['nk-anschrift', 'Lindenweg 3'], ['nk-ort', '90419 Nürnberg'], ['nk-verm', 'Hausverwaltung Muster GmbH'], ['nk-stelle', 'Jobcenter Nürnberg-Stadt'], ['nk-faellig', heute()]].forEach(([k, v]) => setze(s, k, v));
  const abs = { name: 'Erika Beispiel', strasse: 'Lindenweg 3', ort: '90419 Nürnberg' }, r = NK.pruefe(nkA(V));
  if (rolle === 'berater') {
    setze(s, 'nk-mitpruefen', true);
    s.$('nk-ew-mach').click(); await K.warte(30);
    const soll = NK.einwendungen({ absender: abs, vermieter: { name: 'Hausverwaltung Muster GmbH' }, von: V['nk-von'], bis: V['nk-bis'], heute: heute(), pruefenMit: true }, r);
    ck('[brief-felder] nk: Einwände mit „bitte prüfen“-Posten = Rechenmodul (Absender, Vermieter, Zeitraum)', s.$('nk-text').value === soll && soll.startsWith('Erika Beispiel\nLindenweg 3\n90419 Nürnberg'), s.$('nk-text').value.slice(0, 300));
    setze(s, 'nk-mitpruefen', false); s.$('nk-ew-mach').click(); await K.warte(30);
    const ohne = NK.einwendungen({ absender: abs, vermieter: { name: 'Hausverwaltung Muster GmbH' }, von: V['nk-von'], bis: V['nk-bis'], heute: heute(), pruefenMit: false }, r);
    ck('[brief-felder] nk: Haken „bitte prüfen aufnehmen“ wirkt (ohne Haken anderer Text = Rechenmodul)', s.$('nk-text').value === ohne && ohne !== soll, [s.$('nk-text').value === soll, ohne === soll, r.befunde.map((b) => b.art)]);
  } else {
    s.$('nk-ew-mach').click(); await K.warte(30);
    const soll = NK.belegeinsicht({ absender: abs, vermieter: { name: 'Hausverwaltung Muster GmbH' }, von: V['nk-von'], bis: V['nk-bis'], heute: heute() });
    ck('[brief-felder] nk privat: Belege anfordern (keine Einwände) = Rechenmodul', s.$('nk-text').value === soll, s.$('nk-text').value.slice(0, 300));
  }
  setze(s, 'nk-leist', 'sgb2'); await K.warte(20);
  s.$('nk-au-mach').click(); await K.warte(30);
  const au = NK.antragUebernahme({ absender: abs, stelle: { name: 'Jobcenter Nürnberg-Stadt' }, von: V['nk-von'], bis: V['nk-bis'], heute: heute(), faellig: heute(), leistung: 'sgb2', ohneEinwendungen: rolle !== 'berater' }, r);
  ck('[brief-felder] nk ' + rolle + ': Antrag an das Jobcenter (Stelle, fällig am) = Rechenmodul', s.$('nk-text').value === au, s.$('nk-text').value.slice(0, 300));
  s.aus.clip = null; s.$('nk-copy').click(); await K.bis(() => s.aus.clip != null, 1500);
  ck('[brief-felder] nk ' + rolle + ': „Text kopieren“ übernimmt genau das Schreiben', s.aus.clip === s.$('nk-text').value);
  ck('[brief-felder] nk ' + rolle + ': keine Skriptfehler', s.errors.length === 0, s.errors);
}

// ---------- Kostensenkung: Stellungnahme kopieren ----------
async function kostensenkung() {
  const s = await seite('privat');
  await zuStart(s); s.$('goBriefe').click(); await K.bis(() => s.w.__solo.nav().ansicht === 'briefe', 3000);
  if (s.$('elPasteBox').hidden) s.$('elPaste').click();
  s.$('elText').value = 'Jobcenter Nürnberg-Stadt\nNürnberg, ' + new Date(Date.now() - 3 * 864e5).toLocaleDateString('de-DE') + '\nKostensenkungsaufforderung\nIhre Kosten der Unterkunft sind unangemessen hoch. Angemessen sind 520,00 Euro. Ihre tatsächlichen Kosten betragen 690,00 Euro. Bitte senken Sie Ihre Kosten bis zum ' + new Date(Date.now() + 180 * 864e5).toLocaleDateString('de-DE') + '. Danach übernehmen wir nur noch die angemessenen Kosten.\nMit freundlichen Grüßen';
  s.$('elLesen').click(); if (sicht(s.$('elJa'))) s.$('elJa').click();
  await K.bis(() => !!s.$('ks-copy'), 3000);
  const kc = s.$('ks-copy');
  ck('[brief-felder] Kostensenkung erkannt: Stellungnahme mit Knopf „Kopieren“', !!kc && !!s.$('ks-text'), s.$('elMsg').textContent);
  if (kc) {
    const antw = [...s.d.querySelectorAll('button')].find((b) => b.textContent === DE['el.ks.antwort.btn']);
    if (antw) { antw.click(); await K.warte(20); }
    const ta = s.$('ks-text'), t0 = ta.value;
    ck('[brief-felder] Kostensenkung: „Antwort vorbereiten“ zeigt den Entwurf', !!antw && !ta.hidden && t0.length > 100, t0.slice(0, 120));
    const g = s.$('ks-g-krank'); g.checked = true; K.fire(s, g, 'change'); await K.warte(20);
    ck('[brief-felder] Kostensenkung: Haken „krank“ ändert den Entwurf', ta.value !== t0);
    ta.value = ta.value + '\nNachtrag von Hand.'; K.fire(s, ta, 'input');
    s.aus.clip = null; kc.click(); await K.bis(() => s.aus.clip != null, 1500);
    ck('[brief-felder] Kostensenkung: „Kopieren“ übernimmt genau den Text mit eigener Bearbeitung', s.aus.clip === ta.value && /Nachtrag von Hand\.$/.test(s.aus.clip), String(s.aus.clip).slice(-80));
  }
  ck('[brief-felder] Kostensenkung: keine Skriptfehler', s.errors.length === 0, s.errors);
}

(async () => {
  const nur = process.env.BF_TEIL ? process.env.BF_TEIL.split(',') : null, teil = (n) => !nur || nur.includes(n);
  for (const rolle of ['berater', 'privat']) {
    if (teil('bs')) await bs(rolle);
    if (teil('ga')) await ga(rolle);
    if (teil('wg')) await wg(rolle);
    if (teil('kz')) await kz(rolle);
    if (teil('nk')) await nk(rolle);
  }
  if (teil('ks')) await kostensenkung();
  ende();
})().catch((e) => { console.log('FAIL [brief-felder] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
