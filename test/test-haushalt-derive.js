// [haushalt-derive] Fehlerart „Haushaltsgröße aus Eingabe statt aus derive“ (Prüfrunde 5 F3, ernst, 15.12.2026): „Baby ist da“ ohne Kinderzahl rechnete der
// Check mit 2 Personen (derive: das Baby zählt als Kind unter 6), Ausfüllhilfe (auch PDF-Feld numfUnterkunftAnzahlPersonen) und Bescheid-Prüfungen nur mit 1.
// Auftrag an den Test: „Finde Fehler“. Je Haushalt (Baby da, Zwillinge, Baby und ältere Kinder, Schwangerschaft, volljähriges Kind, Kind zieht ein/aus,
// Paar mit Baby) muss JEDER Verbraucher dieselbe Personen-/Kinderzahl haben wie der Check (Rules.derive):
//   Ausfüllhilfe (Wert „Personen im Haushalt“ und PDF-Feld), Antragsmappe (Anlagen und Unterlagen: Kind → Anlage KI/Geburtsurkunden),
//   Bescheid-Prüfungen Wohngeld (Personen), Grundsicherungsgeld (Zeilen), Kinderzuschlag (Kinder-Zeilen), Gegenprobe Schwangerschaft: kein Kind erfunden.
// Aufruf: UMFANG=start node scripts/build.js && node test/test-haushalt-derive.js
'use strict';
const K = require('./kette-hilfe.js');
const R = require('../src/rules.js');
const AF = require('../src/ausfuellhilfe.js');
const F = require('../src/formulare.js');
const { ck, ende } = K.pruefer('haushalt-derive');

const BASIS = { adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0, miete: 700, heizkosten: 80, mietstufe: '3', plz: '90419', vermoegen: 0, gebJahr: 1995, ek1Art: 'eg', ek1Netto: 900, egArt1: 'basis' };
const FAELLE = [
  ['Baby ist da, Kinder 0', { baby: 'da', egKinder: '' }, 2, 1],
  ['Zwillinge da, Kinder 0', { baby: 'da', egKinder: '2' }, 3, 2],
  ['Baby da und 2 Kinder eingetragen', { baby: 'da', egKinder: '', kids: 2, kidsU6: 1 }, 3, 2],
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
  ck(`[haushalt-derive] ${name}: keine Skriptfehler`, s.errors.length === 0, s.errors.slice(0, 2));
  s.w.close();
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
  ende();
})().catch((e) => { console.log('FAIL [haushalt-derive] Abbruch: ' + (e && e.stack)); process.exit(1); });
