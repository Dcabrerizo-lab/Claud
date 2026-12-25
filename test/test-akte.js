// Haushaltsakte (src/akte.js) → amtliche PDF-Formulare (src/pdf-ausfuellen.js), Marke [akte]. Test-PDFs mit den echten Feldnamen 10/2026.
// Ganzer Haushalt: nur fragen, was fehlt; richtige Formulare; jeder Wert im richtigen Feld; Fallen (Arbeitgeber im Hauptantrag, Heizkosten aus dem Check).
// Aufruf: node test/test-akte.js (pdf-lib aus app/node_modules; fehlt es lokal, laufen nur die Prüfungen ohne PDF, in CI rot)
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const A = require(path.join(ROOT, 'src', 'akte.js')), P = require(path.join(ROOT, 'src', 'pdf-ausfuellen.js'));
const FIX = JSON.parse(fs.readFileSync(path.join(ROOT, 'test', 'daten', 'pdf-feldnamen-ba.json'), 'utf8')).vordrucke;
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [akte] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 500))); } };
const TAG = '2027-01-15';
const voll = () => ({ v: 1, bgNr: '12345BG0001234', familienstand: 'verheiratet', geburtsort: 'Bamberg', geburtsland: 'Deutschland', staat: 'deutsch', beginn: 'sofort', krankenkasse: 'Musterkasse',
  wohnen: 'miete', personenWohnung: '5', pauschal: 'nein', grundmiete: '530', nebenkosten: '120,5', heizkosten: '90 €', warmwasser: 'dezentral',
  personen: [
    { rolle: 'ich', vor: 'Ana María', nach: 'von der Heide', geb: '1.2.1990', str: 'Musterweg', nr: '4', plz: '91054', ort: 'Erlangen', arbeit: 'ja', ag: 'Bäckerei Beispiel', agStr: 'Marktplatz', agNr: '1', agPlz: '91054', agOrt: 'Erlangen', lohnMonat: 'folge' },
    { rolle: 'partner', vor: 'Ali', nach: 'Beispiel', geb: '03.04.1988', arbeit: 'nein' },
    { rolle: 'kind', vor: 'Leo', nach: 'Beispiel', geb: '16.01.2012' },
    { rolle: 'kind', vor: 'Mia', nach: 'Beispiel', geb: '15.01.2012', arbeit: 'nein' }],
  autos: [{ wem: 'Ali Beispiel', modell: 'Kleinwagen', wert: '3.500' }] });
const o = (l) => Object.fromEntries(l.map((e) => [e.feld, e.kreuz ? 'X' : e.wert]));
const arten = (v) => Object.fromEntries(FIX[v].felder);

// Schreibweisen: nie raten
ck('Betrag: übliche Schreibweisen', A.betrag('530') === '530,00' && A.betrag('1.250,5') === '1.250,50' && A.betrag('1250') === '1.250,00' && A.betrag('90 €') === '90,00');
ck('Betrag: mehrdeutig oder falsch → leer', ['1.25', '12,345', '-5', 'abc', '1,250.00', ''].every((x) => A.betrag(x) === ''));
ck('Datum: Form ergänzt, unmögliche Tage abgelehnt', A.datum('1.2.1990') === '01.02.1990' && ['31.02.2020', '1990-02-01', '1.2.90', '0.1.2000'].every((x) => A.datum(x) === ''));
ck('Alter genau am Geburtstag', A.alter('15.01.2012', TAG) === 15 && A.alter('16.01.2012', TAG) === 14 && A.alter('16.01.2027', TAG) === null);

// Nur fragen, was fehlt und was gilt
ck('vollständig: nichts fehlt', A.fehlende(voll(), TAG).length === 0, A.fehlende(voll(), TAG));
const fl = A.fehlende(A.leer(), TAG).map((x) => x.id);
ck('leer: keine Miete und kein Trennungsdatum fragen, solange nicht nötig', !fl.includes('grundmiete') && !fl.includes('getrenntSeit') && !fl.includes('beginnAb') && fl.includes('wohnen'), fl);
const mit = (k, v) => { const a = voll(); a[k] = v; return a; };
ck('eine Angabe weg: genau diese fehlt', ['geburtsort', 'krankenkasse', 'grundmiete', 'warmwasser', 'personenWohnung'].every((k) => { const f = A.fehlende(mit(k, ''), TAG); return f.length === 1 && f[0].id === k; }));
ck('geschieden: Datum wird gefragt', A.fehlende(mit('familienstand', 'geschieden'), TAG).map((x) => x.id).join() === 'getrenntSeit');
ck('Pauschalmiete: nur der eine Betrag', A.fehlende(mit('pauschal', 'ja'), TAG).map((x) => x.id).join() === 'pauschalmiete');
ck('Kind unter 15: keine Frage nach Arbeit', !A.fehlende(voll(), TAG).some((x) => x.person === 2));

// Welche Formulare
const fo = A.formulare(voll(), TAG).map((x) => x.vordruck + (x.person || ''));
ck('Formulare des Haushalts (Kind 14: KI, Kind 15: WEP und EK)', fo.join() === 'HA,WEP1,KI2,WEP3,KDU,EK,EK1,EK3,VM', fo);
ck('geschieden: Anlage UH1 dabei', A.formulare(mit('familienstand', 'geschieden'), TAG).some((x) => x.vordruck === 'UH1'));
ck('ohne Wohnkosten: keine Anlage KDU', !A.formulare(mit('wohnen', 'keine'), TAG).some((x) => x.vordruck === 'KDU'));

// Werte im richtigen Feld
const ha = o(A.eintraege(voll(), 'HA', 0, TAG)), kdu = o(A.eintraege(voll(), 'KDU', 0, TAG)), ek0 = o(A.eintraege(voll(), 'EK', 0, TAG)), ek1 = o(A.eintraege(voll(), 'EK', 1, TAG)), vm = o(A.eintraege(voll(), 'VM', 0, TAG));
ck('HA: Name getrennt erfasst, kein Raten', ha.txtfPersonVorname === 'Ana María' && ha.txtfPersonNachname === 'von der Heide' && ha.datePersonGebDatum === '01.02.1990');
ck('HA: genau ein Familienstand, Beginn sofort, Partner und Kind unter 15', Object.keys(ha).filter((k) => /FamStand/.test(k)).join() === 'chbxFamStandVerheiratet' && ha.chbxBUEGSofort === 'X' && !ha.chbxBUEGSpaeter && ha.chbxWohnenEhegatte === 'X' && ha.chbxWohnenKindU15 === 'X', ha);
ck('HA: der jetzige Arbeitgeber steht NIE im Feld für offenen Lohn (Nr. 62 bis 66)', !Object.keys(ha).some((k) => /^txtfAG/.test(k)));
ck('KDU: Beträge mit Kreuz, Personenzahl aus der eigenen Antwort (5, nicht 4)', kdu.numfBedarfGrundmiete === '530,00' && kdu.numfBedarfNebenkosten === '120,50' && kdu.numfBedarfHeizkosten === '90,00' && kdu.chbxBedarfHeizkosten === 'X' && kdu.numfUnterkunftAnzahlPersonen === '5' && kdu.chbxWasserDezentral === 'X' && !kdu.chbxWasserZentral, kdu);
const kp = o(A.eintraege(Object.assign(mit('pauschal', 'ja'), { pauschalmiete: '700' }), 'KDU', 0, TAG));
ck('KDU: Pauschalmiete verdrängt alte Einzelbeträge', kp.numfBedarfPauschalmiete === '700,00' && !kp.numfBedarfGrundmiete && !kp.chbxBedarfHeizkosten, kp);
const ke = o(A.eintraege(mit('wohnen', 'eigentum'), 'KDU', 0, TAG));
ck('KDU: Eigentum → keine Mietbeträge', ke.chbxWohnenEigentum === 'X' && !ke.chbxWohnenMiete && !Object.keys(ke).some((k) => /Bedarf/.test(k)), ke);
ck('KDU: 0 € → kein Kreuz und kein Betrag', !o(A.eintraege(mit('nebenkosten', '0'), 'KDU', 0, TAG)).chbxBedarfNebenkosten);
ck('EK antragstellende Person: Zeilen 5 bis 7 leer, Arbeitgeber da', !ek0.txtfBGVorname && ek0.txtfAGName === 'Bäckerei Beispiel' && ek0.chbxEinkommenFolgemonat === 'X' && !ek0.chbxEinkommenMonat);
ck('EK Partner: eigene Person, kein Arbeitgeber der anderen', ek1.txtfPersonNachname === 'von der Heide' && ek1.txtfBGVorname === 'Ali' && !ek1.txtfAGName && !ek1.chbxEinkommenFolgemonat, ek1);
ck('VM: Auto mit eigenem Wert', vm.txtfKfZNameZ1 === 'Ali Beispiel' && vm.numfKfZWertZ1 === '3.500,00');
['HA', 'KDU', 'EK', 'VM'].forEach((v) => {
  const fa = P.FASSUNGEN.find((x) => x.vordruck === v), a = arten(v);
  ck(v + ': freigegebene Felder gibt es im Vordruck, richtige Art, nichts Verbotenes', fa.akte.every((x) => a[x] === 'T') && fa.kreuze.every((x) => a[x] === 'C') && !fa.akte.concat(fa.kreuze).some((x) => /IBAN|Konto|StID|RVNr|Unterschrift|^rbtn/.test(x)));
  ck(v + ': jeder Eintrag ist freigegeben', A.eintraege(voll(), v, 0, TAG).every((e) => (e.kreuz ? fa.kreuze : fa.sicher.concat(fa.akte)).includes(e.feld)));
  ck(v + ': Unterschrift immer von Hand', A.vonHand(voll(), v, 0, TAG).includes('unterschrift'));
});

(async () => {
  let L = null;
  for (const w of [process.env.PDFLIB_PFAD, path.join(ROOT, 'app', 'node_modules', 'pdf-lib')].filter(Boolean)) { try { L = L || require(w); } catch (e) { /* weiter */ } }
  if (!L && process.env.CI) ck('pdf-lib vorhanden (cd app && npm ci)', false);
  if (!L) console.log('Haushaltsakte: Prüfungen am PDF übersprungen (cd app && npm ci)');
  else {
    const pdf = async (v) => {
      const doc = await L.PDFDocument.create(), pg = doc.addPage([595, 842]), form = doc.getForm(); let y = 800;
      for (const [name, art] of FIX[v].felder) {
        y = y < 40 ? 800 : y - 4;
        if (art === 'T') form.createTextField(name).addToPage(pg, { x: 20, y, width: 200, height: 3 });
        else if (art === 'C') form.createCheckBox(name).addToPage(pg, { x: 230, y, width: 3, height: 3 });
        else { const r = form.createRadioGroup(name); r.addOptionToPage('0', pg, { x: 240, y, width: 3, height: 3 }); r.addOptionToPage('1', pg, { x: 250, y, width: 3, height: 3 }); }
      }
      return doc.save();
    };
    const lies = async (b) => Object.fromEntries((await L.PDFDocument.load(b)).getForm().getFields().map((f) => [f.getName(), f instanceof L.PDFTextField ? f.getText() || '' : f instanceof L.PDFCheckBox ? (f.isChecked() ? 'X' : '') : f.getSelected() || '']));
    for (const v of ['HA', 'KDU', 'EK', 'VM']) {
      const fa = P.FASSUNGEN.find((x) => x.vordruck === v), leer = await pdf(v), e = A.eintraege(voll(), v, 0, TAG), soll = o(e);
      const ist = await lies(await P.fuellen(L, leer, fa.id, e));
      ck(v + ': im PDF steht genau das, sonst nichts', Object.keys(ist).every((k) => ist[k] === (soll[k] || '')), Object.keys(ist).filter((k) => ist[k] !== (soll[k] || '')));
    }
    const kduPdf = await pdf('KDU'), code = async (e) => { try { await P.fuellen(L, kduPdf, 'KDU-2026-10', [e]); return ''; } catch (x) { return x.code; } };
    ck('Betrag ohne Antwort aus der Akte bleibt gesperrt (Check-Wert)', await code({ feld: 'numfBedarfHeizkosten', wert: '90,00' }) === 'nichtErlaubt');
    ck('Kreuz ohne Antwort aus der Akte bleibt gesperrt', await code({ feld: 'chbxWohnenMiete', kreuz: true }) === 'nichtErlaubt');
    ck('Ja/Nein-Knopf, IBAN und Unterschrift auch mit Akte gesperrt', await code({ feld: 'rbtnMieteDirekt', kreuz: true, aus: 'akte' }) === 'nichtErlaubt' && await code({ feld: 'txtfVermieterIBAN', wert: 'DE00', aus: 'akte' }) === 'nichtErlaubt' && await code({ feld: 'dateUnterschriftPerson', wert: '01.01.2027', aus: 'akte' }) === 'nichtErlaubt');
    ck('ungültiger Betrag aus der Akte wird abgelehnt', await code({ feld: 'numfBedarfHeizkosten', wert: '90 Euro', aus: 'akte' }) === 'ungueltig');
  }
  console.log(fails ? fails + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (akte)' : 'Haushaltsakte: alle ' + n + ' Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL [akte] Abbruch: ' + (e && e.stack)); process.exit(1); });
