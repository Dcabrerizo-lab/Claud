// [haushalt-derive] Fehlerart „Haushaltsgröße aus Eingabe statt aus derive“ (Prüfrunde 5 F3, ernst, 15.12.2026): „Baby ist da“ ohne Kinderzahl rechnete der
// Check mit 2 Personen (derive: das Baby zählt als Kind unter 6), Ausfüllhilfe (auch PDF-Feld numfUnterkunftAnzahlPersonen) und Bescheid-Prüfungen nur mit 1.
// Auftrag an den Test: „Finde Fehler“. Je Haushalt (Baby da, Zwillinge, Baby und ältere Kinder, Schwangerschaft, volljähriges Kind, Kind zieht ein/aus,
// Paar mit Baby) muss JEDER Verbraucher dieselbe Personen-/Kinderzahl haben wie der Check (Rules.derive):
//   Ausfüllhilfe (Wert „Personen im Haushalt“ und PDF-Feld), Antragsmappe (Anlagen und Unterlagen: Kind → Anlage KI/Geburtsurkunden),
//   Bescheid-Prüfungen Wohngeld (Personen), Grundsicherungsgeld (Zeilen), Kinderzuschlag (Kinder-Zeilen), Gegenprobe Schwangerschaft: kein Kind erfunden.
// Nachprüfung Fable PR #373: zusätzlich Sichtbarkeit der Kinder-Fragen im Check (Unterhalt fehlt, Unterhalt, Waisenrente), Wohngeld-Höchstbetrag
// (Personen), Kindergeld-Summe, Zeile „Haushalt“ der Briefe, WBS-Hilfe, Lohnannahmen (Mehrarbeit), Kontoauszug-Übernahme (Unterhaltsvorschuss);
// [haushalt-derive-quelle] Wächter: keine neuen direkten Zugriffe auf die eingegebene Kinderzahl (state.kids, s.kids …) außerhalb erlaubter Stellen.
// Aufruf: UMFANG=start node scripts/build.js && node test/test-haushalt-derive.js
'use strict';
const K = require('./kette-hilfe.js');
const R = require('../src/rules.js');
const AF = require('../src/ausfuellhilfe.js');
const F = require('../src/formulare.js');
global.Rules = R;
const KA = require('../src/kontoauszug.js');
const MA = require('../src/mehrarbeit.js');
const fs = require('fs'), path = require('path');
const { ck, ende } = K.pruefer('haushalt-derive');

const BASIS = { adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0, miete: 700, heizkosten: 80, mietstufe: '3', plz: '90419', vermoegen: 0, gebJahr: 1995, ek1Art: 'eg', ek1Netto: 900, egArt1: 'basis' };
const FAELLE = [
  ['Baby ist da, Kinder 0', { baby: 'da', egKinder: '' }, 2, 1],
  ['Zwillinge da, Kinder 0', { baby: 'da', egKinder: '2' }, 3, 2],
  ['Baby da und 2 Kinder eingetragen', { baby: 'da', egKinder: '', kids: 2, kidsU6: 1 }, 3, 2],
  // Nachprüfung Fable PR #373: Baby + älteres Kind mit Altersangabe (keins unter 6) → Baby zusätzlich; ohne Altersangabe nie doppelt
  ['Baby da, 1 älteres Kind (Alter angegeben, keins unter 6)', { baby: 'da', egKinder: '', kids: 1, kidsU6: 0, kids14: 0, kidsAlter: true }, 3, 2],
  ['Baby da, 1 Kind ohne Altersangabe (Baby kann mitgezählt sein)', { baby: 'da', egKinder: '', kids: 1 }, 2, 1],
  ['Paar mit Baby, Kinder 0', { adults: 2, baby: 'da', egKinder: '', ek2Art: 'lohn', ek2Brutto: 2400, ek2Netto: 1700 }, 3, 1],
  ['Schwangerschaft (Baby bald), Kinder 0', { baby: 'bald', ek1Art: 'lohn', ek1Brutto: 1800, ek1Netto: 1300 }, 1, 0],
  ['volljähriges Kind und 1 Kind', { kids: 1, young: 1, ek1Art: 'lohn', ek1Brutto: 2200, ek1Netto: 1550 }, 3, 1]
];

function einheit(name, s, n, kinder) {
  const h = R.derive(s), z = R.haushaltZahlen(s);
  ck(`[haushalt-derive] ${name}: Erwartung = derive (Personen ${n})`, h.persons === n && z.personen === n && z.kids === kinder, [h.persons, z]);
  const p = { name: 'Erika Muster', geb: '', strasse: '', ort: '', tel: '' };
  ck(`[haushalt-derive] ${name}: Ausfüllhilfe „Personen im Haushalt“ = ${n}`, AF.werte(s, p).personen === String(n), AF.werte(s, p).personen);
  for (const id of Object.keys(require('../src/ausfuellhilfe-daten.js').ANTRAEGE)) {
    const f = AF.pdfFelder(id, s, p).filter((x) => x.w === 'personen');
    f.forEach((x) => ck(`[haushalt-derive] ${name}: PDF-Feld ${x.feld} (${id}) = ${n}`, x.wert === String(n), x.wert));
  }
  const res = R.evaluate(s).results, plan = F.plan(s, p, res), txt = JSON.stringify(plan), unt = F.unterlagen(s).join(' | ');
  if (kinder > 0) {
    ck(`[haushalt-derive] ${name}: Unterlagen nennen Geburtsurkunden der Kinder`, /Geburtsurkunden/.test(unt), unt.slice(0, 200));
    if (plan.some((x) => x.id === 'ggeld')) ck(`[haushalt-derive] ${name}: Grundsicherungsgeld-Anlagen mit Anlage KI`, /Anlage KI/.test(txt));
  } else ck(`[haushalt-derive] ${name}: Gegenprobe kein Kind → keine Geburtsurkunden, keine Anlage KI`, !/Geburtsurkunden/.test(unt) && !/Anlage KI/.test(txt));
  const wbs = plan.find((x) => x.id === 'wbs');
  if (wbs) ck(`[haushalt-derive] ${name}: WBS-Hilfe nennt ${n} Person(en)`, new RegExp('laut deinen Angaben ' + n + (n === 1 ? ' Person\\b' : ' Personen')).test(JSON.stringify(wbs.hilfe)), JSON.stringify(wbs.hilfe).slice(0, 160));
  // Kontoauszug: Unterhaltsvorschuss braucht ein Kind im Haushalt
  const ka = KA.aenderungen([{ art: 'uvg', betrag: 230 }], s);
  ck(`[haushalt-derive] ${name}: Kontoauszug-Übernahme Unterhaltsvorschuss ${z.kids ? 'übernommen' : 'abgelehnt (kein Kind)'}`, z.kids ? !ka.nicht.some((x) => x.grund === 'nKinder') : ka.nicht.some((x) => x.grund === 'nKinder'), ka.nicht);
  // Lohnannahmen (Mehrarbeit): gleich, ob das Baby zusätzlich als Kind eingetragen ist (derive zählt es ohnehin)
  if (s.baby === 'da' && !(s.kids > 0)) {
    const mitLohn = Object.assign({}, s, { ek1Art: 'lohn', ek1Brutto: 2000, ek1Netto: '' }), mitKind = Object.assign({}, mitLohn, { kids: z.kids, kidsU6: z.kidsU6 });
    ck(`[haushalt-derive] ${name}: Mehrarbeit-Lohnannahmen wie mit eingetragenem Kind`, (() => { const o = (x) => { const v = MA.variante(x, 0, R); delete v.inp; return JSON.stringify(v); }; return o(mitLohn) === o(mitKind); })());
  }
}

const oeffne = (s, art) => { s.$('goBriefe').click(); s.$('brief-' + art).click(); s.$('elSelbst').click(); };
async function oberflaeche(name, s0, n, kinder, vorher) {
  const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start' });
  await K.warte(60);
  if (vorher) { s.w.__solo.set(Object.assign({}, BASIS, vorher)); await K.warte(10); }
  s.w.__solo.set(s0); await K.warte(10);
  oeffne(s, 'wg'); await K.warte(10);
  ck(`[haushalt-derive] ${name}: Wohngeld-Prüfung Personen = ${n}`, s.$('wg-n').value === String(n), s.$('wg-n').value);
  oeffne(s, 'jc'); await K.warte(10);
  ck(`[haushalt-derive] ${name}: Grundsicherungsgeld-Prüfung ${n} Personenzeilen`, s.$('bs-personen').children.length === n, s.$('bs-personen').children.length);
  oeffne(s, 'fk'); await K.warte(10);
  const kz = s.$('kz-kinder').children.length, soll = kinder + (s0.young | 0);
  ck(`[haushalt-derive] ${name}: Kinderzuschlag-Prüfung ${soll} Kinder-Zeilen`, soll === 0 ? true : kz === soll, kz);
  // Check selbst: Fragen zu Kindern sichtbar, Wohngeld-Höchstbetrag mit derselben Personenzahl, Kindergeld-Summe, Zeile „Haushalt“
  const kinderDa = kinder > 0, zei = s.w.__solo.haushaltZeile();
  ck(`[haushalt-derive] ${name}: Check zeigt „Unterhalt fehlt“/Unterhalt ${kinderDa ? 'an' : 'nicht'}`, s.$('unterhaltFehlt').closest('.cond-kids').hidden === !kinderDa && s.$('unterhalt').closest('.cond-kids').hidden === !kinderDa);
  ck(`[haushalt-derive] ${name}: Check zeigt Waisenrente ${kinder + (s0.young | 0) ? 'an' : 'nicht'}`, s.$('waisen').closest('.cond-kinder').hidden === !(kinder + (s0.young | 0)));
  ck(`[haushalt-derive] ${name}: Zeile „Haushalt“ der Briefe nennt ${kinder} Kinder unter 18`, zei.includes('Kinder unter 18 Jahren: ' + kinder), zei);
  const mg = s.$('mieteGrenze') ? s.$('mieteGrenze').textContent : '';
  if (mg) ck(`[haushalt-derive] ${name}: Wohngeld-Höchstbetrag für ${n} Person(en)`, mg.includes(n === 1 ? '1 Person)' : n + ' Personen'), mg.slice(0, 160));
  const kg = s.d.querySelector('[data-id="kindergeld"]'), kgT = kg ? kg.textContent.replace(/\s+/g, ' ') : '', proKind = /Für jedes Kind gibt es (\d+) €/.exec(kgT);
  if (proKind && /Wahrscheinlich/.test(kgT)) ck(`[haushalt-derive] ${name}: Kindergeld-Summe für ${kinder + (s0.young | 0)} Kinder`, kgT.includes((+proKind[1] * (kinder + (s0.young | 0))).toLocaleString('de-DE') + ' € im Monat'), kgT.slice(0, 120));
  ck(`[haushalt-derive] ${name}: keine Skriptfehler`, s.errors.length === 0, s.errors.slice(0, 2));
  s.w.close();
}

// [haushalt-derive-quelle] Wächter: Zugriffe auf die eingegebene Kinderzahl nur an erlaubten Stellen (Zähler im Check und im Schritt-Ablauf,
// Eingabe-Grenzen, Ersatzwege ohne Rules). Alles, was Personen oder Kinder zählt, nimmt Rules.haushaltZahlen/derive (hhZ im App-Code, kz in schritte.js).
// Neuer Zugriff → Zahl steigt → rot: dann hhZ()/kz() nehmen oder hier mit Begründung erlauben.
const ERLAUBT_DATEI = path.join(__dirname, 'haushalt-derive-erlaubt.json');
const ERLAUBT = require(ERLAUBT_DATEI);
// Ort statt nur Anzahl (Nachprüfung Fable PR #375): jede Zeile mit einem direkten Zugriff muss (ohne Kommentar, Leerraum vereinheitlicht) in der
// Liste stehen. Neue Liste schreiben (nach bewusster Prüfung jeder neuen Zeile): HH_WAECHTER_SCHREIBEN=1 node test/test-haushalt-derive.js
function quelle() {
  const RE = /\b(?:state|s|inp|hat)\.kids(?:U6|14)?\b/;
  const neu = { _hinweis: ERLAUBT._hinweis };
  for (const f of Object.keys(ERLAUBT).filter((k) => !k.startsWith('_'))) {
    const zeilen = fs.readFileSync(path.join(__dirname, '..', f), 'utf8').split('\n').map((z) => z.replace(/\/\/.*$/, '').replace(/\s+/g, ' ').trim()).filter((z) => RE.test(z));
    neu[f] = zeilen;
    if (process.env.HH_WAECHTER_SCHREIBEN) continue;
    const erlaubt = (ERLAUBT[f] || []).slice(), fremd = [];
    for (const z of zeilen) { const i = erlaubt.indexOf(z); if (i >= 0) erlaubt.splice(i, 1); else fremd.push(z); }
    ck(`[haushalt-derive-quelle] ${f}: nur erlaubte Stellen greifen direkt auf die eingegebene Kinderzahl zu (${zeilen.length} Zeilen)`, fremd.length === 0, fremd.map((z) => z.slice(0, 160)));
  }
  if (process.env.HH_WAECHTER_SCHREIBEN) { fs.writeFileSync(ERLAUBT_DATEI, JSON.stringify(neu, null, 1) + '\n'); console.log('Liste geschrieben: ' + ERLAUBT_DATEI); }
}

(async () => {
  for (const [name, x, n, kinder] of FAELLE) {
    const s = Object.assign({}, BASIS, x);
    einheit(name, s, n, kinder);
    await oberflaeche(name, s, n, kinder, null);
  }
  // Kind zieht aus / ein: zuerst 2 Kinder, dann 1 (bzw. 0 → Baby da) – keine Reste der alten Zahl
  await oberflaeche('Kind zieht aus (2 → 1)', Object.assign({}, BASIS, { kids: 1, kidsU6: 0, ek1Art: 'lohn', ek1Brutto: 2000, ek1Netto: 1450 }), 2, 1, { kids: 2, kidsU6: 1 });
  await oberflaeche('Kind kommt dazu (Baby da nach 0 Kindern)', Object.assign({}, BASIS, { baby: 'da', egKinder: '' }), 2, 1, { kids: 0 });
  quelle();
  ende();
})().catch((e) => { console.log('FAIL [haushalt-derive] Abbruch: ' + (e && e.stack)); process.exit(1); });
