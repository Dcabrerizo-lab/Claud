// [kette-vorschau-raender] Bescheid-Prüfungen (erweiterungen/vorschau.js) an Rändern, die die Bild-Tests nicht sehen (Qualitätstor Punkt 3,
// Mutationstest Abläufe, Überlebende vorschau.js): Spaltennamen an Tabellenzellen (data-l, für schmale Bildschirme; im Bild ausgeblendet),
// „Wo steht das?“ an Bescheid-Feldern, Hinweise zum Begutachtungstermin der Pflege (gesetzlich/privat, Hausbesuch/Telefon), „Liste für die
// Beratung“ verschwindet bei neuer Rechnung, Miete/Heizung werden verlangt, sobald der Bescheid Unterkunftskosten nennt, Hinweise auf nicht
// geprüfte Angaben je Prüfung, Kinderzuschlag ohne eigene Wohnkosten, Rückforderung ab dem ersten Cent, Herkunftszeile unter gelesenen Werten,
// Antrag auf Übernahme einer Nebenkosten-Nachzahlung ab dem ersten Cent. SoLo Start (dist/solo-start.html), Ratsuchende.
// Aufruf: node test/test-kette-vorschau-raender.js
'use strict';
const H = require('./kette-bild/hilfe.js');
const B = require('./kette-bescheid/briefe.js');
const T = require('./profi-testlizenz.js');
const { check, ende } = H.pruefer('[kette-vorschau-raender]');
const { warte } = H;

const JC_STATE = { adults: 1, kids: 2, kidsU6: 1, kids14: 0, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 1000, ek1Netto: 800, brutto: 1000, netto: 800, miete: 850, heizkosten: 100, mietstufe: '3', vermoegen: 500, gebJahr: 1990, plz: '90419' };
const JC_OK = { regel: 1310, ae: 202.68, gm: 750, heiz: 100, eink: 472, kg: 518 };
const SA_STATE = { adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 1300, ek1Netto: 1150, brutto: 1300, netto: 1150, miete: 600, heizkosten: 80, mietstufe: '3', vermoegen: 5000, gebJahr: 1944 };
const KZ_STATE = { adults: 2, kids: 2, kidsU6: 1, kids14: 0, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 2500, ek1Netto: 1900, brutto: 2500, netto: 1900, ek2Art: 'ohne', miete: 1000, heizkosten: 130, mietstufe: '3', vermoegen: 2000, gebJahr: 1988 };
const KZ_OK = { wohn: 1000, bedarf: 1722, eink: 1522, kiz: 594 };

(async () => {
  const A = H.starte('solo-start.html', { crypto: T.webcrypto }); await warte(80);
  const { $ } = A;
  A.w.__solo.lang('de');
  const neu = async (state, brief, p) => { A.w.PruefpaketLeeren(); await warte(5); A.w.__solo.set(state); A.lies(brief); await warte(10); A.bestaetige(p); await warte(20); };

  // 1. Spaltennamen an jeder Tabellenzelle, auch für später neu gezeichnete Zeilen (MutationObserver, gebündelt)
  {
    const pruefe = () => { const t = $('bs-personen').closest('table'); const k = [...t.querySelectorAll('thead th')].map((x) => x.textContent); const z = [...t.querySelectorAll('tbody tr')]; return z.length > 0 && z.every((tr) => [...tr.children].every((td, i) => !k[i] || td.getAttribute('data-l') === k[i])); };
    await neu(JC_STATE, B.jc(JC_OK), 'bs'); await warte(20);
    check('Personentabelle: jede Zelle trägt den Spaltennamen (data-l)', pruefe());
    await neu(Object.assign({}, JC_STATE, { kids: 3, kidsU6: 2 }), B.jc(JC_OK), 'bs'); await warte(20);
    check('neu gezeichnete Zeilen (zweiter Brief): wieder jede Zelle mit Spaltennamen', pruefe(), $('bs-personen').innerHTML.slice(0, 200));
  }
  // 2. „Wo steht das?“ genau einmal an den Bescheid-Feldern
  for (const id of ['kz-b-bedarf', 'kz-b-eink', 'kz-b-kiz', 'kz-kgnr']) {
    check(`„Wo steht das?“ an ${id} genau einmal`, A.d.querySelectorAll('#' + id + '-hilfe').length === 1 && $(id).dataset.hilfe === '1');
  }
  // 3. Begutachtungstermin der Pflege: gesetzlich/privat × Hausbesuch/Telefon
  {
    const P = A.w.PruefpaketPflege;
    const FAELLE = [
      ['gesetzlich, Hausbesuch', 'Medizinischer Dienst Bayern. Wir kommen am 12.01.2027 um 10 Uhr zu Ihnen nach Hause, um den Pflegegrad zu begutachten.', false, false],
      ['gesetzlich, Telefon', 'Medizinischer Dienst Bayern. Die telefonische Begutachtung findet am 12.01.2027 zwischen 9 und 12 Uhr statt.', true, false],
      ['privat, Hausbesuch', 'Medicproof GmbH im Auftrag Ihrer privaten Pflegeversicherung. Wir kommen am 12.01.2027 um 10 Uhr zu Ihnen nach Hause.', false, true],
      ['ohne Text', null, false, false]
    ];
    for (const [name, text, tel, privat] of FAELLE) {
      const box = A.d.createElement('div'); let fe = null;
      try { P.termin(box, text); } catch (e) { fe = e; }
      const d = box.querySelector('.pp-pk-termin');
      check(`Pflege-Termin ${name}: Kasten ohne Fehler`, !fe && !!d, fe && fe.message);
      if (!d) continue;
      check(`Pflege-Termin ${name}: ${tel ? 'Telefon' : 'Hausbesuch'}, ${privat ? 'private Versicherung' : 'Pflegekasse'}`, d.classList.contains('pp-pk-telefon') === tel && d.classList.contains('pp-pk-privat') === privat, d.className);
      check(`Pflege-Termin ${name}: Liste mit Tipps (mehrere Punkte), Schlusssatz ${privat ? 'mit Medicproof' : 'ohne Medicproof'}`, d.querySelectorAll('li').length >= 2 && /Medicproof/.test(d.querySelector('p.small').textContent) === privat, d.textContent.slice(0, 200));
    }
  }
  // 4. „Liste für die Beratung“ verschwindet mit Text und Kopierknopf, sobald neu gerechnet wird
  {
    await neu(JC_STATE, B.jc(Object.assign({}, JC_OK, { gm: 650 })), 'bs');
    const mach = $('bs-ber-mach');
    check('Abweichung: Knopf „Liste für die Beratung“', !!mach);
    if (mach) {
      A.klick(mach); await warte(10);
      check('Liste für die Beratung offen: Kasten, Text, Kopierknopf sichtbar', !$('bs-ber').hidden && !$('bs-ber-text').hidden && $('bs-ber-text').value !== '' && !$('bs-ber-copy').hidden);
      A.setze('bs-b-kdu', '651'); await warte(20);
      check('neu gerechnet: Liste weg (Kasten, Text leer und verborgen, Kopierknopf, Meldung)', $('bs-ber').hidden && $('bs-ber-text').hidden && $('bs-ber-text').value === '' && $('bs-ber-copy').hidden && $('bs-ber-msg').textContent === '',
        [$('bs-ber').hidden, $('bs-ber-text').hidden, $('bs-ber-text').value.slice(0, 40), $('bs-ber-copy').hidden]);
    }
  }
  // 5. Nennt der Bescheid Unterkunftskosten (gesamt, Zahlbetrag, Miete oder Heizung), werden die eigene Miete und Heizung verlangt
  {
    const FELDER = ['bs-b-kdu', 'bs-b-zahl', 'bs-b-miete', 'bs-b-heiz'];
    for (const nur of FELDER.concat([null])) {
      await neu(JC_STATE, B.jc(JC_OK), 'bs');
      for (const f of FELDER) A.setze(f, f === nur ? '300' : '');
      A.setze('bs-miete', ''); A.setze('bs-heiz', ''); await warte(20);
      const t = A.txt('p-bescheid');
      if (nur) check(`nur ${nur} im Bescheid, eigene Miete leer: Miete und Heizkosten werden verlangt`, /Heizkosten \(0, wenn keine\)/.test(t), t.slice(0, 300));
      else check('Gegenprobe: keine Unterkunftskosten im Bescheid: Miete/Heizkosten nicht verlangt', !/Heizkosten \(0, wenn keine\)/.test(t));
    }
  }
  // 6. Nicht geprüfte Angaben aus dem Check: Einkommen der Kinder und gezahlter Unterhalt bei Grundsicherungsgeld, nicht bei Grundsicherung im Alter
  {
    const mehr = { kids: 1, kidsU6: 0, kidsAlter: true, kindEink: 200, uzBetrag: 150 };
    await neu(Object.assign({}, JC_STATE, mehr), B.jc(JC_OK), 'bs');
    const bs = A.txt('p-bescheid');
    check('Grundsicherungsgeld: Hinweis „eigenes Einkommen der Kinder“ und „Unterhalt, den du zahlst“', /eigenes Einkommen der Kinder aus deinem Check/.test(bs) && /Unterhalt, den du zahlst/.test(bs), bs.slice(0, 300));
    await neu(Object.assign({}, SA_STATE, mehr), B.sa({ regel: 563, gm: 520, heiz: 80, eink: 1150 }), 'ga');
    const ga = A.txt('p-gsa');
    check('Grundsicherung im Alter: diese beiden Hinweise nicht', !/eigenes Einkommen der Kinder aus deinem Check/.test(ga) && !/Unterhalt, den du zahlst/.test(ga), ga.slice(0, 300));
  }
  // 7. Kinderzuschlag ohne eigene Wohnkosten: keine Zeile „Wohnkosten (Miete mit Heizung)“ (nichts zu vergleichen); Gegenprobe mit Angabe
  {
    await neu(KZ_STATE, B.kz(KZ_OK), 'kz');
    A.setze('kz-wohn', '900'); await warte(20);
    check('Gegenprobe: eigene Wohnkosten 900 €, Bescheid 1.000 €: Zeile „Wohnkosten (Miete mit Heizung)“', /Wohnkosten \(Miete mit Heizung\)/.test(A.txt('p-kiz')));
    A.setze('kz-wohn', ''); await warte(20);
    check('ohne eigene Wohnkosten: keine Zeile „Wohnkosten (Miete mit Heizung)“, Angabe wird verlangt', !/Wohnkosten \(Miete mit Heizung\)/.test(A.txt('p-kiz')) && /Es fehlen noch: Miete mit Heizung/.test(A.txt('kz-erg')), A.txt('p-kiz').slice(0, 300));
  }
  // 8. Aufhebungs-/Rückforderungsbescheid: der zurückgeforderte Betrag steht oben ab dem ersten Cent; ohne Betrag der Hinweis, wo er steht
  for (const [betrag, soll] of [[0.5, true], [0, false]]) {
    A.w.PruefpaketLeeren(); await warte(5);
    A.w.PruefpaketLesen.fuelle('jc', { felder: { 'bs-b-regel': 563 }, datum: '2026-12-01', herkunft: {}, unterart: 'aufhebung', erstattung: betrag }, null, null); await warte(10);
    const b = A.d.querySelector('#bs-rf .pp-rf-betrag');
    check(`Rückforderung ${betrag} € im Brief: Ansicht Rückforderung, Betrag ${soll ? 'oben genannt' : 'fehlt (Hinweis, wo er steht)'}`, $('p-bescheid').classList.contains('pp-rf') && !!b === soll && (!soll || /0,50/.test(b.textContent)), A.txt('bs-rf').slice(0, 160));
  }
  // 9. Herkunftszeile „Im Brief gelesen“ unter einem gelesenen Wert
  {
    A.w.PruefpaketLeeren(); await warte(5);
    A.w.PruefpaketLesen.fuelle('jc', { felder: { 'bs-b-regel': 563 }, datum: '2026-12-01', herkunft: { 'bs-b-regel': 'Regelbedarf 563,00 Euro' } }, null, null); await warte(10);
    const hk = $('bs-b-regel').parentElement.querySelector('.pp-hk');
    check('gelesener Wert: Herkunftszeile mit der Zeile aus dem Brief', !!hk && /Regelbedarf 563,00 Euro/.test(hk.textContent), $('bs-b-regel').parentElement.innerHTML.slice(0, 300));
  }
  // 10. Nebenkosten: Antrag auf Übernahme – Nachzahlung ab dem ersten Cent „Bitte sofort abgeben“; ohne Nachzahlung der andere Satz
  for (const [anteil, nach] of [[100.5, true], [100, false]]) {
    A.w.PruefpaketLeeren(); await warte(5);
    const z = $('nk-posten').firstElementChild || null;
    if (!z && A.d.querySelector('#nk-plus')) A.klick('nk-plus');
    const zeile = $('nk-posten').firstElementChild;
    check('Nebenkosten (Testaufbau): eine Postenzeile', !!zeile);
    if (!zeile) continue;
    const i = zeile.querySelectorAll('input'); i[0].value = 'Wasser'; i[1].value = '1000'; i[2].value = String(anteil);
    A.setze('nk-voraus', '100'); A.setze('nk-von', '2025-01-01'); A.setze('nk-bis', '2025-12-31'); await warte(10);
    A.klick('nk-au-mach'); await warte(10);
    const tx = A.txt('nk-info'); // Hinweis unter dem Antrag
    check(`Nebenkosten-Nachzahlung ${(anteil - 100).toFixed(2)} €: ${nach ? '„Bitte sofort abgeben“' : 'Satz ohne Nachzahlung'}`, /Bitte sofort abgeben/.test(tx) === nach && /keine Nachzahlung/.test(tx) === !nach, tx.slice(-200));
  }
  check('keine Skriptfehler', !A.errors.length, A.errors);
  A.w.close();
  // 11. Beratung (Profi-Ansicht zeigt jede Zeile): Kinderzuschlag ohne eigene Wohnkosten –
  //     leeres Feld wird verlangt (kein Ersatzwert), 0 € rechnet
  {
    const lic = await T.testLizenzen();
    const P = H.starte('solo-start.html', { lizenz: lic, crypto: T.webcrypto }); await warte(80);
    P.w.__solo.lang('de');
    await H.bis(() => P.$('plCode'), 8000); P.$('plCode').value = lic.gueltig; P.klick(P.$('plEinlesen'));
    await H.bis(() => P.w.SoloProfi && P.w.SoloProfi.frei(), 8000); await H.bis(() => P.$('beratungBtn'), 8000); P.klick(P.$('beratungBtn')); await warte(20);
    P.w.PruefpaketLeeren(); await warte(5); P.w.__solo.set(KZ_STATE); P.lies(B.kz(KZ_OK)); await warte(10); P.bestaetige('kz'); await warte(20);
    P.setze('kz-wohn', '0'); await warte(20);
    const mitNull = P.txt('kz-erg') || P.txt('p-kiz');
    P.setze('kz-wohn', '0.004'); await warte(20);
    const fastNull = P.txt('kz-erg');
    const bedarf = (x) => (/Bedarf der Eltern ([\d.]+,\d\d €)/.exec(x) || [])[1];
    check('Beratung: Wohnkosten „0“ rechnet mit 0 € (Bedarf wie bei 0,004 €), ohne Vergleichszeile Wohnkosten', !!bedarf(mitNull) && bedarf(mitNull) === bedarf(fastNull) && !/Wohnkosten \(Miete mit Heizung\)/.test(mitNull), [bedarf(mitNull), bedarf(fastNull)]);
    P.setze('kz-wohn', ''); await warte(20);
    const leer = P.txt('kz-erg') || P.txt('p-kiz');
    check('Beratung: Kinderzuschlag ohne eigene Wohnkosten: keine Zeile „Wohnkosten (Miete mit Heizung)“', !/Wohnkosten \(Miete mit Heizung\)/.test(leer), leer.slice(0, 300));
    check('Beratung: leeres Feld wird verlangt („Es fehlen noch: Miete mit Heizung“), 0 € rechnet', /Es fehlen noch: Miete mit Heizung/.test(leer) && !/Es fehlen noch/.test(mitNull), [leer.slice(0, 200), mitNull.slice(0, 200)]);
    check('Beratung: keine Skriptfehler', !P.errors.length, P.errors);
    P.w.close();
  }
  ende();
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
