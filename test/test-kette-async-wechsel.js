// [kette-async-wechsel] Fehlerart „spätes Ergebnis nach Vorgangswechsel“ (Fable-Fund B1 zu #374): Jeder asynchrone Weg in SoLo Start, dessen
// Ergebnis im Vorgang erscheint, wird gestartet, der Vorgang gewechselt (neuer Vorgang) und erst dann das Ergebnis geliefert. Es darf im neuen
// Vorgang nichts erscheinen (keine Felder, keine Bildvorschau, keine Buchungen, kein Brieftext), die Knöpfe sind wieder frei, und die Meldung
// zum Wechsel sagt „Einlesen abgebrochen“ (B2). Gegenprobe je Weg ohne Wechsel: das Ergebnis erscheint (sonst prüfte der Test nichts).
// Liste aller asynchronen Wege und warum die übrigen kein Ergebnis in einen anderen Vorgang tragen: docs/ASYNC-WEGE.md (der Test prüft, dass
// jeder Weg der Liste hier vorkommt). Aufruf: node test/test-kette-async-wechsel.js (vorher UMFANG=start node scripts/build.js)
'use strict';
const fs = require('fs'), path = require('path');
const H = require('./kette-bild/hilfe.js');
const T = require('./profi-testlizenz.js');
const { check, ende } = H.pruefer('[kette-async-wechsel]');
const { warte, bis } = H;

const FORMULAR = 'Antrag auf Wohngeld\nName, Vorname\nGeburtsdatum\nMonatliche Warmmiete in Euro\nBruttoeinkommen aller Haushaltsmitglieder\nIBAN\nOrt, Datum, Unterschrift';
const AUSZUG = '02.01.2026 Gutschrift Muster Logistik GmbH Lohn Dezember 1.850,00\n02.02.2026 Gutschrift Muster Logistik GmbH Lohn Januar 1.850,00\n03.01.2026 Dauerauftrag Hausverwaltung Beispiel Miete Januar -650,00';
const BRIEF = 'Jobcenter Musterstadt\nDatum: 01.12.2026\nBescheid über Leistungen zur Sicherung des Lebensunterhalts\nRegelbedarf 563,00 Euro\nKosten der Unterkunft 450,00 Euro\nRechtsbehelfsbelehrung: Gegen diesen Bescheid kann innerhalb eines Monats Widerspruch erhoben werden.';

// Steuerbare Stellvertreter: jede Antwort wartet, bis der Test sie freigibt (danach antworten sie sofort)
function steuerung() {
  const wartend = []; let los = false;
  const spaeter = (wert) => (los ? Promise.resolve(typeof wert === 'function' ? wert() : wert) : new Promise((res) => wartend.push(() => res(typeof wert === 'function' ? wert() : wert))));
  return { spaeter, frei: () => { los = true; wartend.splice(0).forEach((r) => r()); }, laeuft: () => wartend.length > 0 };
}
const ocrErgebnis = (text) => ({ data: { text, words: text.split(/\s+/).filter(Boolean).map((t) => ({ text: t, confidence: 95 })) } });
function texterkennung(w, st, text) {
  w.Tesseract = { createWorker: () => Promise.resolve({ recognize: () => st.spaeter(ocrErgebnis(text)), terminate: () => Promise.resolve() }) };
  w.fetch = () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new TextEncoder().encode('/*w*/return"string"==typeof t?t:t.data}/*e*/').buffer) });
}
function pdfjs(w, st, text) {
  const page = { getTextContent: () => st.spaeter({ items: text.split('\n').map((s) => ({ str: s, hasEOL: true, transform: [1, 0, 0, 1, 0, 0], width: 100 })) }), getViewport: () => ({ width: 600, height: 800 }), render: () => ({ promise: Promise.reject(new Error('kein Canvas')) }) };
  w.Response = class { arrayBuffer() { return Promise.resolve(new ArrayBuffer(4)); } }; // jsdom kennt Response nicht
  w.pdfjsLib = { getDocument: () => ({ promise: Promise.resolve({ numPages: 1, getPage: () => Promise.resolve(page), destroy: () => {} }) }) };
}
function datei(A, id, typ) {
  const fi = A.$(id); fi.click = () => {};
  Object.defineProperty(fi, 'files', { value: [new A.w.Blob(['x'], { type: typ })], configurable: true });
  fi.dispatchEvent(new A.w.Event('change', { bubbles: true }));
}
const formularDa = (A) => A.txt('sc-out') !== '';

// Weg: Name, Vorbereitung vor dem Laden, Start, Ergebnis im Vorgang sichtbar?, Knöpfe frei?
const WEGE = [
  { id: 'brief-foto', name: 'Brief prüfen: Foto (Texterkennung)',
    start: async (A, st) => { texterkennung(A.w, st, BRIEF); A.klick('goBriefe'); await warte(10); datei(A, 'elFile', 'image/jpeg'); },
    sichtbar: (A) => !!A.$('elJa') || A.txt('elErg') !== '', frei: (A) => !A.$('elScan').disabled },
  { id: 'brief-pdf', name: 'Brief prüfen: PDF',
    start: async (A, st) => { pdfjs(A.w, st, BRIEF); A.klick('goBriefe'); await warte(10); datei(A, 'elPdfFile', 'application/pdf'); },
    sichtbar: (A) => !!A.$('elJa') || A.txt('elErg') !== '', frei: (A) => !A.$('elScan').disabled && !A.$('elPdf').disabled },
  { id: 'formular-foto', name: 'Formular verstehen: Foto (Texterkennung)',
    start: async (A, st) => { texterkennung(A.w, st, FORMULAR); datei(A, 'sc-file', 'image/jpeg'); },
    sichtbar: (A) => formularDa(A), frei: (A) => !A.$('sc-local') || !A.$('sc-local').disabled },
  { id: 'formular-pdf', name: 'Formular verstehen: PDF',
    start: async (A, st) => { pdfjs(A.w, st, FORMULAR); datei(A, 'sc-pdf', 'application/pdf'); },
    sichtbar: (A) => formularDa(A), frei: (A) => !A.$('sc-local') || !A.$('sc-local').disabled },
  { id: 'formular-kamera', name: 'Formular verstehen: Kamera der App (Texterkennung des Geräts)',
    start: async (A, st) => {
      A.w.Capacitor = { Plugins: { Camera: { getPhoto: () => Promise.resolve({ path: 'file:///foto.jpg' }) }, TextRecognition: { recognize: () => st.spaeter({ lines: FORMULAR.split('\n') }) }, Filesystem: { deleteFile: () => Promise.resolve() } } };
      A.w.__solo.scanKamera(); // Knopf „Foto aufnehmen“ gibt es nur in der App
    },
    sichtbar: (A) => formularDa(A), frei: (A) => !A.$('sc-local') || !A.$('sc-local').disabled },
  { id: 'formular-claude', name: 'Formular verstehen: mit Claude auswerten',
    vorher: (w, st) => { w.claude = { use: () => Promise.resolve({ limits: () => Promise.resolve({ images: true }), json: () => st.spaeter([{ label: 'Geburtsdatum', id: 'geb', hint: '' }, { label: 'IBAN', id: 'iban', hint: '' }]) }) }; },
    start: async (A) => {
      await bis(() => A.$('sc-claudeBox') && !A.$('sc-claudeBox').hidden, 4000);
      const c = A.$('sc-consent'); c.checked = true; c.dispatchEvent(new A.w.Event('change', { bubbles: true }));
      Object.defineProperty(A.$('sc-file'), 'files', { value: [new A.w.Blob(['x'], { type: 'image/jpeg' })], configurable: true });
      A.klick('sc-claude');
    },
    sichtbar: (A) => formularDa(A), frei: (A) => !A.$('sc-local') || !A.$('sc-local').disabled },
  { id: 'weitergabe-rs-datei', name: 'An meine Beratungsstelle geben: SoLo-Datei (Verschlüsselung)', sofort: true,
    start: async (A) => {
      A.w.__solo.speichern(); await warte(20); // Kasten erscheint nur mit gespeicherten Angaben
      A.klick(A.d.querySelector('#appnav [data-ansicht="ordner"]')); await warte(20);
      const d = A.$('kwAus'); d.open = true; d.dispatchEvent(new A.w.Event('toggle')); await bis(() => !!A.$('kwAusCode'), 3000);
      A.aus.geteilt = null; A.klick('kwAusDateiBtn'); // Verschlüsseln läuft; der Wechsel kommt im selben Schritt
    },
    sichtbar: (A) => !!A.aus.geteilt, frei: () => true },
  { id: 'kontoauszug-bild', name: 'Kontoauszug: Bild (Texterkennung)',
    start: async (A, st) => { texterkennung(A.w, st, AUSZUG); A.w.Kontoauszug.oeffnen(); await warte(5); datei(A, 'kaBild', 'image/jpeg'); },
    nachWechsel: (A) => { A.w.Kontoauszug.oeffnen(); },
    sichtbar: (A) => A.d.querySelectorAll('#ka .ka-zeile').length > 0, frei: (A) => ![...A.d.querySelectorAll('#ka .ka-wege button')].some((b) => b.disabled) },
  { id: 'kontoauszug-pdf', name: 'Kontoauszug: PDF',
    start: async (A, st) => { pdfjs(A.w, st, AUSZUG); A.w.Kontoauszug.oeffnen(); await warte(5); datei(A, 'kaPdf', 'application/pdf'); },
    nachWechsel: (A) => { A.w.Kontoauszug.oeffnen(); },
    sichtbar: (A) => A.d.querySelectorAll('#ka .ka-zeile').length > 0, frei: (A) => ![...A.d.querySelectorAll('#ka .ka-wege button')].some((b) => b.disabled) },
  { id: 'antragsweg-vordruck', name: 'Antrag ausfüllen lassen: Vordruck lesen',
    start: async (A, st) => {
      const felder = JSON.parse(fs.readFileSync(path.join(__dirname, 'daten', 'pdf-feldnamen-ba.json'), 'utf8')).vordrucke.KDU.felder, w = A.w;
      const K = { T: class { getText() { return ''; } getMaxLength() { return 0; } }, C: class { isChecked() { return false; } }, R: class { getSelected() { return undefined; } } };
      const leer = () => class {};
      w.PDFLib = { PDFTextField: K.T, PDFCheckBox: K.C, PDFRadioGroup: K.R, PDFDropdown: leer(), PDFOptionList: leer(), PDFButton: leer(), PDFSignature: leer(),
        PDFDocument: { load: () => st.spaeter({ getForm: () => ({ getFields: () => felder.map(([name, art]) => Object.assign(new K[art](), { getName: () => name })) }) }) } };
      let k = null; w.AntragswegApp.oeffnen('ggeld'); await bis(() => w.AntragswegApp.offen(), 4000);
      const W = w.Antragsweg, auf = W.oeffnen; W.oeffnen = (box, c, s) => { k = c; return auf(box, c, s); }; w.AntragswegApp.schliessen(); w.AntragswegApp.oeffnen('ggeld'); W.oeffnen = auf;
      k.vordrucke(['KDU', 'HA'], () => {}); datei(A, 'awDateien', 'application/pdf');
    },
    nachWechsel: (A) => { A.w.AntragswegApp.oeffnen('ggeld'); },
    sichtbar: (A) => !!A.d.querySelector('#aw .aw-holen li.da'), frei: (A) => !A.w.AntragswegApp.liest() }
];

(async () => {
  // Jeder Weg der Liste docs/ASYNC-WEGE.md (Spalte „Test“ = kette-async-wechsel) kommt hier vor und umgekehrt
  const liste = fs.readFileSync(path.join(__dirname, '..', 'docs', 'ASYNC-WEGE.md'), 'utf8');
  const inListe = [...liste.matchAll(/`async:([a-z-]+)`/g)].map((m) => m[1]);
  // Jede Quelldatei mit asynchronem Code ist in der Liste genannt (neue Wege fallen auf)
  const ROOT = path.join(__dirname, '..');
  const quellen = ['src', 'src/pwa', 'erweiterungen'].flatMap((o) => fs.readdirSync(path.join(ROOT, o)).filter((f) => f.endsWith('.js')).map((f) => o + '/' + f));
  const ohne = quellen.filter((f) => /\.then\(|await |setTimeout\(|\.onload\s*=|new FileReader/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')) && !liste.includes(f));
  check('Jede Quelldatei mit asynchronem Code steht in docs/ASYNC-WEGE.md', ohne.length === 0, ohne);
  check('Liste docs/ASYNC-WEGE.md und Test passen zusammen', JSON.stringify([...new Set(inListe)].sort()) === JSON.stringify(WEGE.map((w) => w.id).sort()), [inListe, WEGE.map((w) => w.id)]);
  for (const weg of WEGE) {
    for (const wechsel of [true, false]) {
      const st = steuerung();
      const A = H.starte('solo-start.html', { crypto: T.webcrypto, vorher: weg.vorher ? (w) => weg.vorher(w, st) : null }); await warte(80);
      A.w.__solo.lang('de');
      A.w.__solo.set({ adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0, miete: 500, heizkosten: 80, bezug: {} }); await warte(20);
      await weg.start(A, st);
      if (!weg.sofort) { const lief = await bis(() => st.laeuft(), 4000); check(`${weg.name}: Einlesen läuft (Testaufbau)`, !!lief); }
      let meldung = '';
      if (wechsel) {
        A.w.__solo.vgAnlegen('Fall B'); await warte(60);
        meldung = A.txt('vgMsg') + ' ' + A.txt('vgMsgS');
        if (weg.nachWechsel) { weg.nachWechsel(A); await warte(5); }
      }
      st.frei();
      if (!wechsel) await bis(() => weg.sichtbar(A), 4000); else await warte(400);
      const da = weg.sichtbar(A);
      if (wechsel) {
        check(`${weg.name}: Vorgang gewechselt (Testaufbau)`, A.w.__solo.vgListe().length === 2, A.w.__solo.vgListe().map((v) => v.name));
        check(`${weg.name}: spätes Ergebnis erscheint nicht im neuen Vorgang`, !da, A.txt('sc-out').slice(0, 160) + ' | ' + A.txt('elErg').slice(0, 80));
        check(`${weg.name}: Knöpfe nach dem Wechsel frei`, weg.frei(A));
        if (!weg.sofort) check(`${weg.name}: Meldung zum Wechsel sagt „Einlesen abgebrochen“`, /Fall B/.test(meldung) && /Das Einlesen wurde abgebrochen/.test(meldung), meldung);
      } else {
        check(`${weg.name}: Gegenprobe ohne Wechsel: Ergebnis erscheint`, da, [A.txt('sc-msg'), A.txt('elMsg'), A.txt('kaMsg')]);
        check(`${weg.name}: Gegenprobe: Knöpfe danach frei`, weg.frei(A));
      }
      check(`${weg.name}: keine Skriptfehler`, !A.errors.length, A.errors);
      A.w.close();
    }
  }
  // „Alle Angaben löschen“ während eines Einlesens: das späte Ergebnis erscheint nicht, und „… weil ein anderer Vorgang geöffnet wurde“
  // hängt auch an keiner späteren Meldung (Prüferfund #376)
  {
    const st = steuerung();
    const A = H.starte('solo-start.html', { crypto: T.webcrypto }); await warte(80);
    A.w.__solo.lang('de');
    texterkennung(A.w, st, FORMULAR); datei(A, 'sc-file', 'image/jpeg');
    await bis(() => st.laeuft(), 4000);
    A.w.__solo.loeschen(false); await warte(30);
    st.frei(); await warte(400);
    check('„Alle Angaben löschen“ während des Einlesens: spätes Ergebnis erscheint nicht', !formularDa(A), A.txt('sc-out').slice(0, 120));
    A.w.__solo.vgAnlegen('Fall E'); await warte(60);
    const m = A.txt('vgMsg') + ' ' + A.txt('vgMsgS');
    check('„Alle Angaben löschen“ während des Einlesens: kein Hinweis „anderer Vorgang geöffnet“ an der nächsten Meldung', !/abgebrochen/.test(m), m);
    check('„Alle Angaben löschen“: keine Skriptfehler', !A.errors.length, A.errors);
    A.w.close();
  }
  // Kontoauszug: Blatt schließen während des Einlesens → das späte Ergebnis wird verworfen (nicht ins geschlossene Blatt gezeichnet)
  {
    const st = steuerung();
    const A = H.starte('solo-start.html', { crypto: T.webcrypto }); await warte(80);
    A.w.__solo.lang('de');
    texterkennung(A.w, st, AUSZUG); A.w.Kontoauszug.oeffnen(); await warte(5); datei(A, 'kaBild', 'image/jpeg');
    await bis(() => st.laeuft(), 4000);
    A.w.Kontoauszug.schliessen(); await warte(10);
    st.frei(); await warte(400);
    check('Kontoauszug: Blatt während des Einlesens geschlossen → keine Buchungen gezeichnet', A.d.querySelectorAll('#ka .ka-zeile').length === 0 && !A.w.Kontoauszug.beschaeftigt(), A.d.querySelectorAll('#ka .ka-zeile').length);
    check('Kontoauszug schließen: keine Skriptfehler', !A.errors.length, A.errors);
    A.w.close();
  }
  // „An meine Beratungsstelle geben“: (a) Zuklappen, während der QR-Code entsteht → nach dem Aufklappen kein alter QR mit altem Code;
  // (b) anderer Vorgang → neuer Weitergabe-Code (Prüferfund #376)
  {
    const A = H.starte('solo-start.html', { crypto: T.webcrypto }); await warte(80);
    A.w.__solo.lang('de');
    A.w.__solo.set({ adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0, miete: 500, heizkosten: 80, bezug: {} }); A.w.__solo.speichern(); await warte(20);
    A.klick(A.d.querySelector('#appnav [data-ansicht="ordner"]')); await warte(20);
    const auf = async (an) => { const d = A.$('kwAus'); d.open = an; d.dispatchEvent(new A.w.Event('toggle')); await warte(20); };
    await auf(true); await bis(() => !!A.$('kwAusCode'), 3000);
    const qrFrei = () => A.$('kwAusQrBtn') && A.$('kwAusQrBtn').getAttribute('aria-disabled') !== 'true';
    check('Weitergabe Ratsuchende (Testaufbau): QR-Code passt', await bis(qrFrei, 3000));
    // Ergebnis des QR-Auftrags: der QR-Code oder (im Test-DOM) die Meldung „zu viel für einen QR-Code“ – beides kommt erst nach dem Verschlüsseln
    const qrErgebnis = () => !!(A.$('kwAusQr') && A.$('kwAusQr').querySelector('svg')) || /QR-Code/.test(A.txt('kwAusMsg'));
    // Gegenprobe: ohne Zuklappen erscheint das Ergebnis
    A.klick('kwAusQrBtn'); await bis(qrErgebnis, 4000);
    check('Gegenprobe: Ergebnis des QR-Auftrags erscheint ohne Zuklappen', qrErgebnis(), A.txt('kwAusMsg'));
    await auf(false); await auf(true); await bis(() => !!A.$('kwAusCode'), 3000); await bis(qrFrei, 3000);
    const code1 = A.txt('kwAusCode');
    A.klick('kwAusQrBtn'); // QR entsteht (Verschlüsselung läuft); zu- und wieder aufklappen im selben Schritt
    { const d = A.$('kwAus'); d.open = false; d.dispatchEvent(new A.w.Event('toggle')); d.open = true; d.dispatchEvent(new A.w.Event('toggle')); }
    await warte(600);
    const qr = A.$('kwAusQr'), code2 = A.txt('kwAusCode');
    check('Zuklappen während der QR-Code entsteht: nach dem Aufklappen kein spätes Ergebnis (kein alter QR-Code, keine Meldung dazu)', !qrErgebnis(), [qr && qr.innerHTML.slice(0, 80), A.txt('kwAusMsg')]);
    check('Zuklappen: neuer Weitergabe-Code', !!code1 && !!code2 && code1 !== code2, [code1, code2]);
    // Prüfrunde 7 F4 [wg-code-neu]: „Neuer Code“, während der QR-Code entsteht → kein QR-Code mit dem alten Code
    await bis(qrFrei, 3000); A.klick('kwAusQrBtn'); A.klick('kwAusCodeNeu'); await warte(600);
    check('[wg-code-neu] Neuer Code während der QR-Code entsteht: kein spätes Ergebnis mit altem Code', !qrErgebnis() && A.txt('kwAusCode') !== code2, A.txt('kwAusMsg'));
    // zweiter Vorgang mit Angaben, dann zurück zum ersten; Kasten bleibt beim Wechsel aufgeklappt
    const erster = A.w.__solo.vgListe()[0].id;
    A.w.__solo.vgAnlegen('Fall F'); await warte(60);
    A.w.__solo.set({ adults: 2, kids: 0, kidsU6: 0, kids14: 0, young: 0, miete: 700, heizkosten: 90, bezug: {} }); A.w.__solo.speichern(); await warte(20);
    const zweiter = A.w.__solo.vgListe().find((v) => v.id !== erster).id;
    A.w.__solo.vgOeffnen(erster); await warte(60);
    A.klick(A.d.querySelector('#appnav [data-ansicht="ordner"]')); await warte(20);
    await auf(true); await bis(() => !!A.$('kwAusCode'), 3000);
    const code2b = A.txt('kwAusCode');
    A.w.__solo.vgOeffnen(zweiter); await warte(80);
    await bis(() => !!A.$('kwAusCode'), 3000);
    const code3 = A.txt('kwAusCode');
    check('Wechsel bei aufgeklapptem Kasten (Testaufbau): Kasten bleibt offen', A.$('kwAus').open && !!code3, [A.$('kwAus').open, code3]);
    check('Anderer Vorgang bei aufgeklapptem Kasten: neuer Weitergabe-Code', !!code3 && code3 !== code2b, [code2b, code3]);
    check('Weitergabe Ratsuchende: keine Skriptfehler', !A.errors.length, A.errors);
    A.w.close();
  }
  // Ohne laufendes Einlesen: kein Hinweis beim Wechsel
  {
    const A = H.starte('solo-start.html', { crypto: T.webcrypto }); await warte(80);
    A.w.__solo.lang('de');
    A.w.__solo.vgAnlegen('Fall C'); await warte(60);
    const m = A.txt('vgMsg') + ' ' + A.txt('vgMsgS');
    check('Wechsel ohne laufendes Einlesen: kein Hinweis „abgebrochen“', /Fall C/.test(m) && !/abgebrochen/.test(m), m);
    A.w.close();
  }
  ende();
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
