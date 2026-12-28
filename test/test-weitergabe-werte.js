// Weitergabe: unmögliche Werte und neuere Fassungen (Prüfrunde 7 F2 und F3, 18.12.2026; nur SoLo Start).
// [wg-kappen] Fehlerart „fremder Wert umgeht die Grenzen der Eingabefelder“: Eine Datei mit −900 € Miete (Kinderzuschlag) oder unlesbarem Brutto
//   (Wohngeld) ergab ein falsches „ja“. Je Grenze: genau darauf (bleibt), knapp darüber (gekappt), unlesbar/negativ (leer), Ausgaben darüber (leer, sonst mehr Anspruch). Ganze Kette: Datei → Hinweis → Speichern → Laden.
//   Gegenprobe: erlaubte Angaben bleiben unverändert, ohne Hinweis.
// [wg-fv] Fehlerart „neuere Fassung wird als kaputt gemeldet“: höhere Version in Inhalt, Kode oder Datei → „Bitte SoLo aktualisieren“ statt „ungültig“.
// Aufruf: node test/test-weitergabe-werte.js
'use strict';
const { webcrypto } = require('crypto');
if (!globalThis.crypto) globalThis.crypto = webcrypto;
const W = require('../src/weitergabe.js');
const R = require('../src/rules.js');
const K = require('./kette-hilfe.js');
const TL = require('./profi-testlizenz.js');
const START = require('fs').readFileSync(require('path').join(__dirname, '..', 'dist', 'solo-start.html'), 'utf8');
const DE = require('../src/lang/klient/de.json');
let n = 0, fehl = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehl++; console.log('FAIL ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 300) : '')); } };
const J = JSON.stringify, JAHR = 2026;
const kapp = (s) => W.stateKappen(s, JAHR);

// ---------- [wg-kappen] Grenzen einzeln: [Angaben, Feld, Ergebnis, Bereich im Hinweis ('' = keiner)] ----------
const FAM = { adults: 2, kids: 3, kidsU6: 1, kids14: 1, young: 0 };
const GRENZEN = [
  [{ adults: 1 }, 'adults', 1, ''], [{ adults: 2 }, 'adults', 2, ''], [{ adults: '2' }, 'adults', 2, ''], [{ adults: 3 }, 'adults', 2, 'haus'], [{ adults: 0 }, 'adults', 1, 'haus'], [{ adults: 'x' }, 'adults', 1, 'haus'],
  [{ adults: 1, kids: 8 }, 'kids', 8, ''], [{ adults: 1, kids: 9 }, 'kids', 8, 'haus'], [{ kids: -1 }, 'kids', 0, 'haus'], [{ kids: 2.7 }, 'kids', 2, 'haus'], [{ kids: true }, 'kids', 0, 'haus'], [{ kids: 1e9 }, 'kids', 8, 'haus'],
  [{ adults: 2, kids: 2, young: 8 }, 'young', 8, ''], [{ adults: 2, kids: 3, young: 8 }, 'young', 7, 'haus'], [{ adults: 1, kids: 3, young: 8 }, 'young', 8, ''], [{ adults: 1, young: 9 }, 'young', 8, 'haus'],
  [{ ...FAM, kidsU6: 3, kids14: 0 }, 'kidsU6', 3, ''], [{ ...FAM, kidsU6: 4, kids14: 0 }, 'kidsU6', 3, 'haus'], [{ ...FAM, kids14: 2 }, 'kids14', 2, ''], [{ ...FAM, kids14: 3 }, 'kids14', 2, 'haus'],
  [{ gebJahr: 1900 }, 'gebJahr', 1900, ''], [{ gebJahr: 1899 }, 'gebJahr', '', 'haus'], [{ gebJahr: '2026' }, 'gebJahr', '2026', ''], [{ gebJahr: 2027 }, 'gebJahr', '', 'haus'], [{ gebJahr: '19x0' }, 'gebJahr', '', 'haus'],
  [{ mietstufe: '1' }, 'mietstufe', '1', ''], [{ mietstufe: 7 }, 'mietstufe', 7, ''], [{ mietstufe: '0' }, 'mietstufe', '', 'wohnen'], [{ mietstufe: '8' }, 'mietstufe', '', 'wohnen'],
  [{ plz: '91054' }, 'plz', '91054', ''], [{ plz: '910541' }, 'plz', '', 'wohnen'], [{ plz: 'abc' }, 'plz', '', 'wohnen'],
  [{ bhWeitere: '3' }, 'bhWeitere', '3', ''], [{ bhWeitere: '4' }, 'bhWeitere', '', 'gesund'], [{ bhWeitere: 0 }, 'bhWeitere', '', 'gesund']
];
GRENZEN.forEach(([s, feld, soll, teil]) => { const r = kapp(s); ck('[wg-kappen] ' + J(s) + ': ' + feld + ' = ' + J(soll), r.s[feld] === soll && r.teile.join() === teil, [r.s[feld], r.teile]); });
// Jeder Betrag: 0 und Höchstwert bleiben, darüber Höchstwert, negativ/unlesbar leer, gespeicherte Texte („780“, „780,5“) bleiben
const BETRAEGE = { haus: ['egVor', 'egNach'], arbeit: ['lohnVorher'], wohnen: ['miete', 'heizkosten'],
  geld: ['ek1Brutto', 'ek1Netto', 'ek1bBetrag', 'ek2Brutto', 'ek2Netto', 'ek2bBetrag', 'brutto', 'brutto2', 'netto', 'zusatzRente', 'unterhalt', 'waisen', 'kindEink', 'uzBetrag', 'vermoegen', 'autoWert'] };
Object.entries(BETRAEGE).forEach(([teil, felder]) => felder.forEach((f) => {
  const max = f === 'vermoegen' || f === 'autoWert' ? 1e8 : 1e6, zuHoch = ['miete', 'heizkosten', 'uzBetrag'].includes(f) ? '' : max;
  [[0, 0, ''], [950.5, 950.5, ''], ['780', '780', ''], ['780,5', '780,5', ''], [max, max, ''], [max + 0.01, zuHoch, teil], [1e308, zuHoch, teil], ['99999999999', zuHoch, teil], [-0.01, '', teil], ['-5', '', teil], ['abc', '', teil], [true, '', teil], ['', '', ''], [null, null, '']]
    .forEach(([ein, soll, t]) => { const r = kapp({ [f]: ein }); ck('[wg-kappen] ' + f + ' ' + J(ein) + ' → ' + J(soll), r.s[f] === soll && r.teile.join() === t, [r.s[f], r.teile]); });
}));
// Vollständig: jedes Betragsfeld der Fragen (euro) hat eine Grenze
{
  const quelle = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'schritte.js'), 'utf8');
  const euro = [...quelle.matchAll(/id: '(\w+)'[^\n]*euro: true/g)].map((m) => m[1]).filter((f) => f !== 'ek'); // 'ek' + i …: oben einzeln
  ck('[wg-kappen] jedes Betragsfeld aus src/schritte.js hat eine Grenze', euro.length >= 10 && euro.every((f) => kapp({ [f]: -1 }).s[f] === ''), euro.filter((f) => kapp({ [f]: -1 }).s[f] !== ''));
}
// Gegenprobe: übliche Angaben unverändert, Vorlage nie verändert, fehlende Felder nicht ergänzt, unbekannte Felder bleiben
const GUT = { adults: 2, kids: 2, kidsU6: 1, kids14: 0, young: 1, gebJahr: 1988, miete: 1100, mietstufe: '5', plz: '90542', ek1Art: 'lohn', ek1Brutto: 3200, ek1Netto: 2500, vermoegen: 2000000, pflegegrad: '2', bezug: { wg: true } };
{
  const vor = J(GUT), r = kapp(GUT);
  ck('[wg-kappen] Gegenprobe: erlaubte Angaben unverändert, kein Hinweis', J(r.s) === vor && !r.teile.length && J(GUT) === vor, r);
  const b = { miete: -1, kids: 99 }, vb = J(b); kapp(b);
  ck('[wg-kappen] Vorlage bleibt unverändert', J(b) === vb);
  ck('[wg-kappen] kein Objekt: unverändert', kapp(null).s === null && W.stateTextKappen('kaputt').v === 'kaputt');
}
// Wirkung: kein falsches „ja“ durch unmögliche Werte
{
  const basis = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, young: 0, miete: 900, mietstufe: '3', ek1Art: 'lohn', brutto: 1500, netto: 1200, vermoegen: 100, gebJahr: 1980, bezug: {} };
  const stufe = (s, id) => (R.evaluate(s).results.find((r) => r.id === id) || {}).level;
  [['miete', -900, 'kiz'], ['brutto', 'abc', 'wohngeld']].forEach(([f, v, id]) => {
    const s = { ...basis, [f]: v };
    ck('[wg-kappen] ' + f + ' ' + v + ': „' + id + '“ nicht mehr „ja“, sondern wie ohne Angabe', stufe(s, id) === 'ja' && stufe(kapp(s).s, id) === 'vielleicht', [stufe(s, id), stufe(kapp(s).s, id)]);
  });
  const reich = { ...basis, vermoegen: 1e300 };
  ck('[wg-kappen] riesiges Vermögen wird nicht zu „fehlt“', kapp(reich).s.vermoegen === 1e8 && ['ggeld', 'wohngeld'].every((id) => stufe(kapp(reich).s, id) !== 'ja'));
}

// ---------- [wg-fv] Neuere Fassung ----------
const art = (p) => p.then(() => 'ok', (e) => (e && e.art) || 'ausnahme');
const offen = (o) => 'SOLO:' + W.b64url(Uint8Array.from([1, 0, ...Buffer.from(J(o), 'utf8')]));
const vg = (s, extra) => ({ s: 1, typ: 'vorgang', name: 'Familie A', datum: '2026-12-14', daten: { 'lotse.state': J({ s, p: { name: 'Anna' } }) }, ...extra });
// Was FV 6 kennt (6: Kindergeldnummer im privaten Teil, 5: Merkmal og, Wohnort geheim). Wird hier etwas rot, hat sich das Format geändert: FV in src/weitergabe.js erhöhen und diese Liste anpassen.
const FORMAT_6 = { FELDER: ['lotse.state', 'lotse.einfach', 'lotse.pflegecheck', 'lotse.pfaendung', 'lotse.haushalt', 'lotse.haken', 'lotse.ausziehen', 'lotse.fristliste', 'lotse.schulden', 'lotse.antraege', 'lotse.schreiben', 'lotse.pruefung', 'lotse.akte', 'lotse.akte-privat'], SCHREIBEN_ARTEN: ['bs', 'ga', 'wg', 'kz', 'pf', 'pfh'], LANGS: ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'] };

(async () => {
  ck('[wg-fv] Wächter: Formatänderung nur mit höherer Formatversion (FV)', W.FV === 6 && Object.keys(FORMAT_6).every((k) => J(W[k]) === J(FORMAT_6[k])));
  for (const [name, o, soll] of [['ohne fv', vg(GUT), 'ok'], ['fv 1', vg(GUT, { fv: 1 }), 'ok'], ['fv 2', vg(GUT, { fv: 2 }), 'ok'], ['fv 3', vg(GUT, { fv: 3 }), 'ok'], ['fv 4', vg(GUT, { fv: 4 }), 'ok'], ['fv 5', vg(GUT, { fv: 5 }), 'ok'], ['fv 5 mit neuem Feld', vg(GUT, { fv: 5, neu: 1 }), 'schema'], ['fv 6', vg(GUT, { fv: 6 }), 'ok'], ['fv 7', vg(GUT, { fv: 7 }), 'neuer'], ['fv 7 mit neuem Feld', vg(GUT, { fv: 7, neu: 1 }), 'neuer'], ['s 2', { s: 2, typ: 'x' }, 'neuer'],
    ['fv 0', vg(GUT, { fv: 0 }), 'schema'], ['fv 1.5', vg(GUT, { fv: 1.5 }), 'schema'], ['fv als Text', vg(GUT, { fv: '2' }), 'schema'], ['neues Feld ohne fv', vg(GUT, { neu: 1 }), 'schema']]) {
    const ist = await art(W.auspacken(offen(o))); ck('[wg-fv] Inhalt ' + name + ' → ' + soll, ist === soll, ist);
  }
  { // Kindergeldnummer: ältere Fassungen lehnen das Feld ab → fv 6, damit sie „Bitte SoLo aktualisieren“ sagen; ohne sie bleibt die Datei für sie lesbar
    const roh = async (z, og) => { const o = vg(GUT, { von: 'rs', ...(og ? { og: 'ja' } : {}) }); o.daten['lotse.akte'] = J({ v: 1, personen: [{ id: 'p1', rolle: 'ich' }] }); o.daten['lotse.akte-privat'] = J({ personen: { p1: z } }); const c = W.codeVorschlag(), p = await W.packenProbe(o), b = Buffer.from(W.unb64url(p.slice(5)).subarray(2)); let t; try { t = require('zlib').inflateRawSync(b).toString(); } catch (_) { t = b.toString(); } const zur = await W.auspacken(await W.packen(o, c), c); return [JSON.parse(t).fv, JSON.parse(zur.daten['lotse.akte-privat']).personen.p1]; };
    const mit = await roh({ kgnr: '123FK456789' }), og = await roh({ kgnr: '123FK456789' }, true), ohne = await roh({ steuer: '12345678911' }); ck('[wg-kgnr] Kindergeldnummer: fv 6 und kommt an, ohne sie fv 4', mit[0] === 6 && mit[1].kgnr === '123FK456789' && og[0] === 6 && ohne[0] === 4, [mit, og, ohne]);
    const L = require('fs').readdirSync(require('path').join(__dirname, '../src/lang/klient')); ck('[wg-kgnr] Haken und Vorschau nennen die Kindergeldnummer in jeder Sprache', L.length === 13 && L.every((f) => { const l = require('../src/lang/klient/' + f); return ['kw.teil.nummern', 'kw.imp.nummern', 'kw.teil.akteT'].every((k) => /Kindergeld/.test(l[k])); })); }
  const cv = W.codeVorschlag(), kode = await W.packen(vg(GUT), cv), zur = await W.auspacken(kode, cv);
  ck('[wg-fv] Export bleibt für Fassungen ohne fv lesbar (fv nur, wenn der Inhalt sie braucht)', zur.fv === undefined && !Buffer.from(W.unb64url((await W.packenProbe(vg(GUT))).slice(5)).subarray(2)).toString('latin1').includes('"fv"'));
  { const mitH = vg(GUT); mitH.daten['lotse.schreiben'] = J({ v: 1, e: [{ art: 'pf', text: 'Widerspruch', datum: '2026-12-19' }, { art: 'pfh', text: 'Antrag auf Höherstufung', datum: '2026-12-19' }] });
    const p = await W.packenProbe(mitH), z = await W.auspacken(await W.packen(mitH, cv), cv), roh = Buffer.from(require('zlib').inflateRawSync(Buffer.from(W.unb64url(p.slice(5)).subarray(2)))).toString('utf8');
    ck('[wg-fv] Höherstufung (pfh): fv 2 steht im Inhalt, Hin- und Rückweg vollständig', /"fv":2/.test(roh) && JSON.parse(z.daten['lotse.schreiben']).e.length === 2, roh.slice(0, 80)); }
  const kopf = (v) => 'SOLO:' + W.b64url(Uint8Array.from([v, 0, 1]));
  ck('[wg-fv] Kode-Version 2 bis 15 → neuer, 0 und 16 → format', await art(W.auspacken(kopf(2))) === 'neuer' && await art(W.auspacken(kopf(15))) === 'neuer' && await art(W.auspacken(kopf(0))) === 'format' && await art(W.auspacken(kopf(16))) === 'format' && W.istNeuer(kopf(2)) && !W.istNeuer(kopf(16)) && !W.istNeuer(kode));
  const da = (o) => { try { W.ausDatei(J(o)); return 'ok'; } catch (e) { return e.art; } };
  ck('[wg-fv] Datei: Version 2 → neuer (auch mit neuem Feld), anderes Format → format', da({ format: 'solo', v: 2, code: kode, neu: 1 }) === 'neuer' && da({ format: 'pdf', v: 2, code: kode }) === 'format' && da({ format: 'solo', v: 1, code: kode }) === 'ok');

  // ---------- Ganze Kette in SoLo Start: Datei öffnen → Vorschau → speichern → öffnen ----------
  const oeffnen = async (P, text) => { await P.w.Weitergabe.ausDateiEin({ size: text.length, text: () => Promise.resolve(text) }); };
  for (const [name, s, teile] of [['unmögliche Werte', { ...GUT, kids: 500, miete: -900, mietstufe: '99' }, true], ['Gegenprobe erlaubte Werte', GUT, false]]) {
    const mem = { 'lotse.ack': '1', 'lotse-lang': 'de' }, P = K.seite(mem, { fassung: 'start' });
    await K.warte(60); K.nav(P, 'ordner'); await K.warte(30);
    await oeffnen(P, W.datei(await W.packen(vg(s), cv)));
    await K.bis(() => P.$('kwImpCode'), 4000); P.$('kwImpCode').value = cv; P.$('kwImpCodeOk').click();
    await K.bis(() => P.$('kwImpSpeichern'), 8000);
    const h = P.$('kwImpGekappt');
    ck('[wg-kappen] ' + name + ': Hinweis in der Vorschau ' + (teile ? 'mit Haushalt und Wohnen' : 'fehlt'), teile ? !!h && h.textContent === DE['kw.imp.gekappt'].replace('{teile}', 'Haushalt, Wohnen') : !h, h && h.textContent);
    if (teile) {
      const c = P.d.querySelector('#kwImpTeile input[data-ids~="lotse.state"]'), um = (an) => { c.checked = an; c.dispatchEvent(new P.w.Event('change', { bubbles: true })); };
      um(false); const weg = h.hidden; um(true);
      ck('[wg-kappen] Check abgewählt: Hinweis weg, wieder gewählt: Hinweis da', weg && !h.hidden);
    }
    P.$('kwImpSpeichern').click(); await K.bis(() => P.$('kwImpOk'), 4000);
    ck('[wg-kappen] ' + name + ': Hinweis nach dem Speichern', !!P.$('kwImpOkGekappt') === teile);
    P.$('kwImpOeffnen').click(); await K.warte(500);
    const g = JSON.parse(mem['lotse.state']).s;
    ck('[wg-kappen] ' + name + ': gespeichert und geladen nur mögliche Werte', teile ? g.kids === 8 && g.miete === '' && g.mietstufe === '' && g.ek1Brutto === 3200 : g.kids === 2 && g.miete === 1100 && g.mietstufe === '5', [g.kids, g.miete, g.mietstufe]);
    ck('[wg-kappen] ' + name + ': keine Skriptfehler', P.errors.length === 0, P.errors);
    P.w.close();
  }
  // Früher gespeicherter Stand (vor dieser Fassung importiert): beim Laden
  {
    const P = K.seite({ 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.state': J({ s: { ...GUT, mietstufe: '99', kids: 500 }, p: { name: 'Anna' }, e: true }) }, { fassung: 'start' });
    await K.warte(100);
    ck('[wg-kappen] alter Stand mit unmöglichen Werten: beim Laden bereinigt', P.$('kids').textContent === '8' && P.$('mietstufe').value !== '99' && P.$('miete').value === '1100', [P.$('kids').textContent, P.$('mietstufe').value]);
    P.w.close();
  }
  // Beratung: „Für Klient zusammenstellen“ für einen ANDEREN, früher importierten Vorgang rechnet mit denselben Grenzen (Prüfer-Fund PR #388)
  {
    const lic = await TL.testLizenzen(), P = K.seite({ 'lotse.ack': '1', 'lotse-lang': 'de' }, { fassung: 'start', html: lic.html(START) });
    await K.warte(80); await TL.lizenzEinlesen(P.w, lic.gueltig);
    K.nav(P, 'einst'); if (P.$('beratungBtn').getAttribute('aria-checked') !== 'true') P.$('beratungBtn').click();
    K.nav(P, 'ordner'); await K.warte(10);
    const fall = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 1500, ek1Netto: 1200, mietstufe: '3', vermoegen: 100, gebJahr: 1980, bezug: {} };
    for (const [name, s] of [['Roh', { ...fall, miete: -900 }], ['Leer', { ...fall, miete: '' }], ['Offen', { ...GUT }]]) { K.anlegen(P, name); await K.warte(30); P.w.__solo.set(s); await K.warte(500); }
    ck('[wg-kappen] Vorbedingung: Vorgang „Roh“ liegt mit −900 € im Speicher', JSON.stringify(P.mem).includes('-900'));
    K.nav(P, 'start'); P.$('goLeistungen').click(); await K.warte(30); P.$('kbOpen').click(); await K.warte(30);
    const blatt = (name) => { const sel = P.$('kbVorgang'), o = [...sel.options].find((y) => y.textContent.includes(name)); sel.value = o.value; sel.dispatchEvent(new P.w.Event('change', { bubbles: true })); return P.$('kbSeite').textContent.split(name).join(''); };
    const roh = blatt('Roh'), leer = blatt('Leer');
    ck('[wg-kappen] Klientenblatt eines anderen Vorgangs: −900 € Miete rechnet wie ohne Angabe', roh.length > 200 && /Kinderzuschlag/.test(roh) && roh === leer, [roh.length, leer.length]);
    // Prüfrunde 7 F4, Prüfer-Fund PR #388: Datei entsteht, Blatt wird geschlossen, gleich danach ein empfangenes Blatt geöffnet → alte Datei nie geteilt
    P.w.File = class { constructor(t, n2) { this.name = n2; } }; P.aus.geteilt = null;
    const lauf = P.w.Klient.dateiTeilen(); P.$('kbClose').click();
    const z = (k) => ({ art: 'h', k, de: null });
    const auf = P.w.Klient.zeigen({ l: 'de', rtl: false, zwei: false, titel: z('T'), kopf: z('K'), abschnitte: [{ teil: 'hilfen', h: z('H'), zeilen: [z('Z')] }] });
    ck('[wg-code-neu] Schließen und anderes Blatt öffnen, während die Datei entsteht: alte Datei nicht geteilt', auf === true && (await lauf) === false && P.aus.geteilt === null, [auf, !!P.aus.geteilt]);
    ck('[wg-kappen] Beratung: keine Skriptfehler', P.errors.length === 0, P.errors);
    P.w.close();
  }
  // Meldung „Bitte SoLo aktualisieren“ in der App: Datei, Kode und Inhalt; danach keine Vorschau
  {
    const P = K.seite({ 'lotse.ack': '1', 'lotse-lang': 'de' }, { fassung: 'start' });
    await K.warte(60); K.nav(P, 'ordner'); await K.warte(30);
    for (const [name, text] of [['Datei', J({ format: 'solo', v: 2, code: 'x' })], ['Kode', kopf(2)], ['Inhalt', offen(vg(GUT, { fv: 7 }))]]) {
      P.$('kwImpMsg').textContent = ''; await oeffnen(P, text);
      ck('[wg-fv] App, neuere ' + name + ': „Bitte SoLo aktualisieren“, keine Vorschau', await K.bis(() => P.$('kwImpMsg').textContent === DE['kw.imp.f.neuer'], 4000) !== false && P.$('kwImpMsg').textContent === DE['kw.imp.f.neuer'] && !P.$('kwImpTeile'), P.$('kwImpMsg').textContent);
    }
    // QR-Code vom Foto (Gerät mit BarcodeDetector)
    P.w.BarcodeDetector = function () { return { detect: () => Promise.resolve([{ rawValue: kopf(2) }]) }; }; P.w.createImageBitmap = () => Promise.resolve({});
    P.$('kwImpMsg').textContent = ''; await P.w.Weitergabe.ausBild({ size: 10, type: 'image/png' });
    ck('[wg-fv] App, neuerer QR-Code: „Bitte SoLo aktualisieren“ statt „kein Code erkannt“', P.$('kwImpMsg').textContent === DE['kw.imp.f.neuer'], P.$('kwImpMsg').textContent);
    ck('[wg-fv] keine Skriptfehler', P.errors.length === 0, P.errors);
    P.w.close();
  }
  console.log(fehl ? fehl + ' von ' + n + ' Prüfungen [wg-kappen]/[wg-fv] fehlgeschlagen' : 'OK [wg-kappen]/[wg-fv]: ' + n + ' Prüfungen');
  process.exit(fehl ? 1 : 0);
})().catch((e) => { console.log('FAIL [wg-kappen] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
