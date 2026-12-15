// Alter in den Prüfungen (Prüfrunde 5, 15.12.2026). Auftrag an den Test: „Finde Fehler“.
//  - [2b-alter] F6: § 11b Abs. 2b SGB II (unter 25 in Ausbildung) mit Alter nur aus dem Geburtsjahr: Jahr minus Geburtsjahr 24 oder 25 ist unscharf
//    (Geburtstag vor/nach dem Stichtag, 25. Geburtstag im Bewilligungszeitraum) → nie sicher „weicht ab“, sondern „bitte prüfen“ mit beiden Werten.
//    Mit Geburtsdatum genau gerechnet; selbst geändertes Alter gilt als genau. Gegenprobe: 30 Jahre / klar unter 24 → sicheres Urteil wie bisher.
//  - [pf-alter-abw] F5: Gutachten-Prüfung mit Alter einer früheren Person (82) und eigener Einschätzung eines Kindes (15 Monate): Hinweis am Feld
//    (Deutsch, Englisch); gleiches Alter → kein Hinweis; „Alles leeren“ (Vorgangswechsel) → Hinweis weg.
// Aufruf: UMFANG=start node scripts/build.js && node test/test-alter-pruefung.js
'use strict';
const K = require('./kette-hilfe.js');
const RU = require('../src/rules.js');
global.Rules = RU;
const S = require('../erweiterungen/bescheid-sgb2.js');
const { ck, ende } = K.pruefer('alter-pruefung');
const Y = new Date().getFullYear();

function einheit() {
  // Person 1 in Ausbildung, Lohn 900 € brutto / 700 € netto; Bescheid rechnet mit dem Freibetrag nach Abs. 2b
  const fall = (p, einkommen) => S.pruefe({ datum: Y + '-06-15', personen: [Object.assign({ rolle: 'erw', brutto: 900, netto: 700, ausb: 'ja' }, p)], miete: { tatsaechlich: 450, heizung: 60 }, bescheid: { einkommen } }, RU);
  const ohne = fall({ alter: 30 }, 99999).posten.find((x) => x.key === 'einkommen'), mit = fall({ alter: 22 }, 99999).posten.find((x) => x.key === 'einkommen');
  const eOhne = ohne ? ohne.erwartet : null, eMit = mit ? mit.erwartet : null;
  ck('[2b-alter] Vorbedingung: mit Abs. 2b weniger anzurechnen als ohne', eOhne != null && eMit != null && eMit < eOhne, [eOhne, eMit]);
  const wirk = (r) => (r.posten.find((x) => x.key === 'einkommen') || { wirkung: 'passt' }).wirkung;
  // Alter 25 nur aus dem Geburtsjahr (unscharf), Bescheid MIT Abs. 2b → nicht „weicht ab“
  ck('[2b-alter] Geburtsjahr-Alter 25 (offen), Bescheid mit Abs. 2b → kein sicheres „zu viel/zu wenig“', ['passt', 'pruefen'].includes(wirk(fall({ alter: 25, alterOffen: true }, eMit))), fall({ alter: 25, alterOffen: true }, eMit).posten);
  ck('[2b-alter] Geburtsjahr-Alter 25 (offen), Bescheid OHNE Abs. 2b → „bitte prüfen“ mit beiden Werten, kein „zu wenig“', (() => { const r = fall({ alter: 25, alterOffen: true }, eOhne), p = r.posten.find((x) => x.key === 'einkommen'); return p && p.wirkung === 'pruefen' && p.erwartetAlt != null && !r.zuWenigImMonat; })(), fall({ alter: 25, alterOffen: true }, eOhne).posten);
  ck('[2b-alter] Geburtsjahr-Alter 24 (offen, 25. Geburtstag im Zeitraum möglich), Bescheid ohne Abs. 2b → „bitte prüfen“', wirk(fall({ alter: 24, alterOffen: true }, eOhne)) === 'pruefen');
  ck('[2b-alter] Gegenprobe: Alter 30 sicher, Bescheid mit Abs. 2b → Abweichung bleibt sicher', !['passt', 'pruefen'].includes(wirk(fall({ alter: 30 }, eMit))), wirk(fall({ alter: 30 }, eMit)));
  // Genaues Geburtsdatum, gemessen am Bescheidmonat (Monatsprinzip; Nachprüfung Fable PR #373). Bescheid vom 15.06. des Jahres Y.
  const mitGeb = (geb, einkommen) => S.pruefe({ datum: Y + '-06-15', personen: [{ rolle: 'erw', brutto: 900, netto: 700, ausb: 'ja', alter: 24, geb }], miete: { tatsaechlich: 450, heizung: 60 }, bescheid: { einkommen } }, RU);
  ck('[2b-alter] Geburtsdatum: 25. Geburtstag 3 Monate nach dem Bescheidmonat → offen, Bescheid ohne Abs. 2b nur „bitte prüfen“', wirk(mitGeb((Y - 25) + '-09-10', eOhne)) === 'pruefen');
  ck('[2b-alter] Geburtsdatum: 25. Geburtstag im Bescheidmonat (15.06.) → Monat zählt noch unter 25, offen', wirk(mitGeb((Y - 25) + '-06-20', eOhne)) === 'pruefen');
  ck('[2b-alter] Geburtsdatum: 25. Geburtstag erst nach 2 Jahren → sicher unter 25, Bescheid ohne Abs. 2b sichere Abweichung', !['passt', 'pruefen'].includes(wirk(mitGeb((Y - 23) + '-03-10', eOhne))));
  ck('[2b-alter] Geburtsdatum: 25. Geburtstag vor 2 Jahren → sicher über 25, Bescheid mit Abs. 2b sichere Abweichung', !['passt', 'pruefen'].includes(wirk(mitGeb((Y - 27) + '-03-10', eMit))));
  ck('[2b-alter] Geburtsdatum am 1.: 25. Geburtstag am 01.06. (Bescheidmonat) → nicht sicher (Zeitraum kann früher beginnen), kein erfundener Grund', ['passt', 'pruefen'].includes(wirk(mitGeb((Y - 25) + '-06-01', eMit))));
  // Nachprüfung Fable PR #375 (ernst, erfundener Grund): Bewilligungszeitraum beginnt nicht immer im Bescheidmonat
  const fb = (geb, einkommen, datum) => S.pruefe({ datum, personen: [{ rolle: 'erw', brutto: 900, netto: 700, ausb: 'ja', alter: 24, geb }], miete: { tatsaechlich: 450, heizung: 60 }, bescheid: { einkommen } }, RU);
  const w2 = (r) => (r.posten.find((x) => x.key === 'einkommen') || { wirkung: 'passt' }).wirkung;
  const D = '2026-11-20';
  for (const [name, geb, eink] of [
    ['Weiterbewilligung (Bescheid 20.11.2026 für 01–12/2027), 25. Geburtstag 10.11.2027, Bescheid ohne Abs. 2b', '2002-11-10', eOhne],
    ['Weiterbewilligung, 25. Geburtstag 10.10.2027, Bescheid ohne Abs. 2b', '2002-10-10', eOhne],
    ['Erstantrag rückwirkend (§ 37 Abs. 2 Satz 2 SGB II, Zeitraum ab 09/2026), 25. Geburtstag 15.10.2026, Bescheid mit Abs. 2b', '2001-10-15', eMit],
    ['Änderungsbescheid für 01–12/2026, 25. Geburtstag 15.03.2026, Bescheid mit Abs. 2b', '2001-03-15', eMit],
    ['endgültige Festsetzung (§ 41a SGB II) für 2025, 25. Geburtstag 15.06.2025, Bescheid mit Abs. 2b', '2000-06-15', eMit]]) {
    const r = fb(geb, eink, D);
    ck(`[2b-alter] ${name} → kein sicheres „zu wenig/zu viel“, kein „zu wenig im Monat“`, ['passt', 'pruefen'].includes(w2(r)) && !r.zuWenigImMonat, w2(r));
  }
  ck('[2b-alter] Gegenprobe: 25. Geburtstag mehr als 2 Jahre vor dem Bescheidmonat → sicher über 25 (Bescheid mit Abs. 2b weicht ab)', !['passt', 'pruefen'].includes(w2(fb('1998-06-15', eMit, D))));
  ck('[2b-alter] Gegenprobe: 25. Geburtstag mindestens 14 Monate nach dem Bescheidmonat → sicher unter 25 (Bescheid ohne Abs. 2b weicht ab)', !['passt', 'pruefen'].includes(w2(fb('2003-02-15', eOhne, D))));
  ck('[2b-alter] Gegenprobe: Alter 22 sicher, Bescheid ohne Abs. 2b → sichere Abweichung (zu viel angerechnet)', !['passt', 'pruefen'].includes(wirk(fall({ alter: 22 }, eOhne))), wirk(fall({ alter: 22 }, eOhne)));
}

const oeffne = (s, art) => { s.$('goBriefe').click(); s.$('brief-' + art).click(); s.$('elSelbst').click(); };
async function oberflaeche() {
  const zeile = (s) => s.$('bs-personen').children[0];
  const fall = async (gebJahr, geb) => {
    const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start' }); await K.warte(60);
    s.w.__solo.set({ adults: 1, kids: 0, gebJahr, ausbildung: 'ich', ek1Art: 'lohn', ek1Brutto: 900, ek1Netto: 700, miete: 500, heizkosten: 60 }); await K.warte(10);
    if (geb) { K.tippe(s, 'p-geb', geb); await K.warte(10); }
    oeffne(s, 'jc'); await K.warte(10);
    return s;
  };
  for (const [x, offen] of [[25, true], [24, true], [30, false], [21, false]]) {
    const s = await fall(Y - x);
    const z = zeile(s);
    ck(`[2b-alter] Oberfläche: nur Geburtsjahr, Jahr minus Geburtsjahr ${x} → ${offen ? 'unscharf markiert' : 'genau'}`, !!z && (z.dataset.alterOffen != null) === offen && z.querySelector('input').value === String(x), z && [z.dataset.alterOffen, z.querySelector('input').value]);
    if (offen) { K.tippe(s, z.querySelector('input').id, String(x)); ck(`[2b-alter] Oberfläche: Alter ${x} unverändert bestätigt → bleibt unscharf`, z.dataset.alterOffen === z.querySelector('input').value); }
    s.w.close();
  }
  // Mit Geburtsdatum genau: 25. Geburtstag liegt in 6 Monaten → offen; 25. Geburtstag war vor 6 Monaten → genau 25
  const d = (mon) => { const t = new Date(); t.setDate(1); t.setMonth(t.getMonth() + mon); return '01.' + String(t.getMonth() + 1).padStart(2, '0') + '.' + (t.getFullYear() - 25); };
  const gj = (g) => +g.slice(6);
  const s1 = await fall(gj(d(6)), d(6)), z1 = zeile(s1);
  ck('[2b-alter] Geburtsdatum: 25. Geburtstag in 6 Monaten → Alter 24, unscharf (Bewilligungszeitraum)', z1 && z1.querySelector('input').value === '24' && z1.dataset.offen === '1' && /^\d{4}-\d{2}-01$/.test(z1.dataset.geb || ''), z1 && [z1.querySelector('input').value, z1.dataset.offen, z1.dataset.geb]);
  s1.w.close();
  const s2 = await fall(gj(d(-6)), d(-6)), z2 = zeile(s2);
  ck('[2b-alter] Geburtsdatum: 25. Geburtstag vor 6 Monaten → genau 25, nicht unscharf', z2 && z2.querySelector('input').value === '25' && z2.dataset.offen !== '1' && !!z2.dataset.geb, z2 && [z2.querySelector('input').value, z2.dataset.offen, z2.dataset.geb]);
  s2.w.close();
  // Selbst geändertes Alter gilt als genau
  const s3 = await fall(Y - 25), z3 = zeile(s3), inp = z3.querySelector('input');
  inp.value = '26'; K.fire(s3, inp, 'input'); await K.warte(5);
  ck('[2b-alter] selbst geändertes Alter (26) → genau (Marke passt nicht mehr zum Wert)', z3.dataset.alterOffen !== inp.value);
  s3.w.close();
}

async function pflege() {
  for (const l of ['de', 'en']) {
    const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start', lang: l === 'en' ? 'en-GB' : 'de-DE' }); await K.warte(80);
    oeffne(s, 'pk'); await K.warte(10);
    s.$('pf-beispiel').click(); await K.warte(10);
    ck(`[pf-alter-abw] ${l}: Vorbedingung Gutachten-Beispiel mit 82 Jahren`, s.$('pf-alter').value === '82', s.$('pf-alter').value);
    s.w.PruefpaketPflege.eigene({ alterJahre: '1', alterMonate: '15', stufen: {} }); await K.warte(5);
    const h = s.$('pf-alter-abw');
    ck(`[pf-alter-abw] ${l}: Einschätzung Kind 15 Monate gegen Gutachten 82 → Hinweis am Feld`, !!h && !h.hidden && /15/.test(h.textContent) && /82/.test(h.textContent) && (l === 'de' ? /selben Person/.test(h.textContent) : /same person/.test(h.textContent)), h && h.textContent);
    ck(`[pf-alter-abw] ${l}: Alter im Feld nicht still überschrieben`, s.$('pf-alter').value === '82');
    K.tippe(s, 'pf-alter', '1'); K.tippe(s, 'pf-monate', '15'); await K.warte(5);
    ck(`[pf-alter-abw] ${l}: Alter angeglichen → Hinweis weg`, !s.$('pf-alter-abw') || s.$('pf-alter-abw').hidden);
    s.w.PruefpaketPflege.eigene({ alterJahre: '82', stufen: {} }); K.tippe(s, 'pf-alter', '82'); await K.warte(5);
    ck(`[pf-alter-abw] ${l}: Gegenprobe gleiches Alter (82) → kein Hinweis`, !s.$('pf-alter-abw') || s.$('pf-alter-abw').hidden);
    s.w.PruefpaketPflege.eigene({ alterJahre: '1', alterMonate: '15', stufen: {} }); await K.warte(5);
    s.w.PruefpaketLeeren(); await K.warte(5);
    ck(`[pf-alter-abw] ${l}: Alles leeren (Vorgangswechsel) → Hinweis weg`, !s.$('pf-alter-abw') || s.$('pf-alter-abw').hidden || !s.$('pf-alter-abw').textContent);
    ck(`[pf-alter-abw] ${l}: keine Skriptfehler`, s.errors.length === 0, s.errors.slice(0, 2));
    s.w.close();
  }
}

(async () => {
  einheit();
  await oberflaeche();
  await pflege();
  ende();
})().catch((e) => { console.log('FAIL [alter-pruefung] Abbruch: ' + (e && e.stack)); process.exit(1); });
