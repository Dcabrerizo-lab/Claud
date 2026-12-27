// PDF direkt ausfüllen (src/pdf-ausfuellen.js, Plan Punkt 10) mit selbst erzeugten Test-PDFs (pdf-lib, echte Feldnamen der
// BA-Vordrucke 10/2026 aus test/daten/pdf-feldnamen-ba.json; die amtlichen PDFs liegen nicht im Repo):
//  - Fassung erkannt (Fingerabdruck der Test-PDFs = gespeicherter Fingerabdruck), unbekannte Fassung → nichts eintragen
//  - Werte korrekt eingetragen, nur erlaubte Textfelder; Ankreuzfelder und Ja/Nein-Knöpfe bleiben unberührt; Original unverändert
//  - geschützte (verschlüsselte), kaputte und formularlose PDFs; Zeichen außerhalb von Helvetica; zu lange Werte; vorhandene Werte bleiben
//  - Kontrollansicht (JSDOM): Hinweis zur Prüfpflicht, jeder Wert änderbar/leer, neue Datei; Kinderzuschlag nur Hinweis
//  - Bau: nur in SoLo Start (Antrag ausfüllen lassen), als Modul bei Bedarf
// pdf-lib und fontkit aus app/node_modules (CI: npm ci in app/) oder PDFLIB_PFAD/FONTKIT_PFAD. Fehlen sie lokal: Test übersprungen, in CI rot.
// Aufruf: node test/test-pdf-ausfuellen.js
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
let fails = 0, n = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [pdf-ausfuellen] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 400))); } };
function lade(env, name) {
  for (const w of [process.env[env], path.join(ROOT, 'app', 'node_modules', name)].filter(Boolean)) { try { return require(w); } catch (e) { /* weiter */ } }
  return null;
}
const L = lade('PDFLIB_PFAD', 'pdf-lib'), fontkit = lade('FONTKIT_PFAD', '@pdf-lib/fontkit');
if (!L || !fontkit) {
  if (process.env.CI) { console.log('FAIL [pdf-ausfuellen] pdf-lib/fontkit fehlen (cd app && npm ci)'); process.exit(1); }
  console.log('PDF ausfüllen: ÜBERSPRUNGEN (pdf-lib fehlt: cd app && npm ci)'); process.exit(0);
}
const P = require(path.join(ROOT, 'src', 'pdf-ausfuellen.js'));
const A = require(path.join(ROOT, 'src', 'ausfuellhilfe.js'));
const FIX = JSON.parse(fs.readFileSync(path.join(ROOT, 'test', 'daten', 'pdf-feldnamen-ba.json'), 'utf8'));
const NOTO = fs.readFileSync(path.join(ROOT, 'app', 'pdf', 'schrift', 'NotoSans-Regular.ttf'));
const gleich = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

// Test-PDF mit den Feldern [[Name, Art]] (T Text mit Widget, C Ankreuzfeld, R Ja/Nein-Knöpfe mit Werten 0 und 1)
async function testPdf(felder, opt) {
  opt = opt || {};
  const doc = await L.PDFDocument.create(), page = doc.addPage([595, 842]), form = doc.getForm();
  let y = 800;
  for (const [name, art] of felder) {
    y = y < 40 ? 800 : y - 4;
    if (art === 'T') { const f = form.createTextField(name); if (opt.maxLen && opt.maxLen[name]) f.setMaxLength(opt.maxLen[name]); if (opt.vorher && opt.vorher[name]) f.setText(opt.vorher[name]); f.addToPage(page, { x: 20, y, width: 200, height: 3 }); }
    else if (art === 'C') form.createCheckBox(name).addToPage(page, { x: 230, y, width: 3, height: 3 });
    else if (art === 'R') { const r = form.createRadioGroup(name); r.addOptionToPage('0', page, { x: 240, y, width: 3, height: 3 }); r.addOptionToPage('1', page, { x: 250, y, width: 3, height: 3 }); }
    else throw new Error('Art ' + art);
  }
  if (opt.verschluesselt) doc.context.trailerInfo.Encrypt = doc.context.obj({ Filter: 'Standard' });
  return doc.save();
}
async function werteVon(bytes) {
  const doc = await L.PDFDocument.load(bytes), o = {};
  doc.getForm().getFields().forEach((f) => {
    if (f instanceof L.PDFTextField) o[f.getName()] = f.getText() || '';
    else if (f instanceof L.PDFCheckBox) o[f.getName()] = f.isChecked() ? 'X' : '';
    else if (f instanceof L.PDFRadioGroup) o[f.getName()] = f.getSelected() || '';
  });
  return o;
}
const STATE = { adults: 1, kids: 1, miete: 900, heizkosten: 110, autoWert: 3500, ek1Art: 'lohn', ek1Brutto: 1100 };
const PERSON = { name: 'Maria Muster', geb: '01.02.1980', strasse: 'Hauptstr. 1a', ort: '91054 Erlangen', tel: '09131 123456' };

(async () => {
  // ===== Fingerabdruck und Daten =====
  ck('vierzehn Fassungen (HA, KDU, EK, VM, KI, WEP, WBA, UH3, VE, HG, UH1, SV, UH2, BB), jede mit Quelle, Abrufdatum, Stand und nur Feldern aus der Feldliste', P.FASSUNGEN.length === 14 && P.FASSUNGEN.every((f) => {
    const fx = FIX.vordrucke[f.vordruck], namen = fx ? fx.felder.filter((x) => x[1] === 'T').map((x) => x[0]) : [];
    return (f.q ? A.DATEN.QUELLEN[f.q] : f.url === fx.url) && /^\d{2}\.\d{2}\.\d{4}$/.test(f.abgerufen) && f.stand === fx.stand && f.sicher.length && f.sicher.every((s) => namen.includes(s));
  }));
  ck('sicher: keine Ankreuzfelder, keine Unterschrift/Datum der Unterschrift, kein Konto, keine Steuer-ID', P.FASSUNGEN.every((f) => f.sicher.every((s) => /^(txtf|numf|date)/.test(s) && !/Unterschrift|IBAN|Konto|StID|RVNr/.test(s))));
  const pdfs = {};
  for (const f of P.FASSUNGEN) {
    pdfs[f.vordruck] = await testPdf(FIX.vordrucke[f.vordruck].felder);
    const r = await P.lesen(L, pdfs[f.vordruck]);
    const e = r.felder && P.erkennen(r.felder);
    ck('Fassung erkannt: ' + f.id, e && e.id === f.id, r.felder && P.fingerabdruck(r.felder));
  }
  // Reihenfolge der Felder spielt keine Rolle
  const umgedreht = await testPdf(FIX.vordrucke.HA.felder.slice().reverse());
  ck('Reihenfolge der Felder egal', (P.erkennen((await P.lesen(L, umgedreht)).felder) || {}).id === 'HA-2026-10');

  // ===== Unbekannte Fassung =====
  const ohneFeld = await testPdf(FIX.vordrucke.HA.felder.filter((x) => x[0] !== 'txtfPersonTel'));
  const mitFeld = await testPdf(FIX.vordrucke.HA.felder.concat([['txtfNeuesFeld', 'T']]));
  const andereArt = await testPdf(FIX.vordrucke.HA.felder.map((x) => (x[0] === 'chbxMaennlich' ? [x[0], 'T'] : x)));
  for (const [name, b] of [['ein Feld weniger', ohneFeld], ['ein Feld mehr', mitFeld], ['andere Feldart', andereArt]]) {
    const r = await P.lesen(L, b);
    ck('unbekannte Fassung (' + name + '): nicht erkannt', r.felder && P.erkennen(r.felder) === null);
  }
  let fe = null;
  try { await P.fuellen(L, ohneFeld, 'HA-2026-10', [{ feld: 'txtfPersonVorname', wert: 'Maria' }]); } catch (e) { fe = e; }
  ck('unbekannte Fassung: fuellen trägt nichts ein (Fehler „fassung“)', fe && fe.code === 'fassung');

  // ===== Vorschläge =====
  const rHA = await P.lesen(L, pdfs.HA), faHA = P.erkennen(rHA.felder);
  const vHA = P.vorschlag(faHA, rHA.felder, STATE, PERSON);
  const vo = Object.fromEntries(vHA.map((x) => [x.feld, x.wert]));
  ck('HA: Name, Geburtsdatum, Anschrift, Telefon aus dem Check', gleich(Object.keys(vo), ['txtfPersonVorname', 'txtfPersonNachname', 'datePersonGebDatum', 'txtfPersonStr', 'txtfPersonHausNr', 'txtfPersonPlz', 'txtfPersonOrt', 'txtfPersonTel']) &&
    vo.txtfPersonVorname === 'Maria' && vo.txtfPersonNachname === 'Muster' && vo.datePersonGebDatum === '01.02.1980' && vo.txtfPersonStr === 'Hauptstr.' && vo.txtfPersonHausNr === '1a' && vo.txtfPersonPlz === '91054' && vo.txtfPersonOrt === 'Erlangen' && vo.txtfPersonTel === '09131 123456', vo);
  const rKDU = await P.lesen(L, pdfs.KDU), vKDU = Object.fromEntries(P.vorschlag(P.erkennen(rKDU.felder), rKDU.felder, STATE, PERSON).map((x) => [x.feld, x.wert]));
  ck('KDU: nur Kopf und Anschrift der Unterkunft; keine Personenzahl, keine Heizkosten, keine Miete (Prüfung 03.12.2026)', vKDU.txtfPersonVorname === 'Maria' && vKDU.txtfPersonOrt === 'Erlangen' && Object.keys(vKDU).length === 7 && !Object.keys(vKDU).some((k) => /^numf/.test(k)), vKDU);
  const rVM = await P.lesen(L, pdfs.VM), vVM = Object.fromEntries(P.vorschlag(P.erkennen(rVM.felder), rVM.felder, STATE, PERSON).map((x) => [x.feld, x.wert]));
  ck('VM: nur Kopf, kein Wert des Autos (im Check nur ungefähr)', gleich(Object.keys(vVM), ['txtfPersonVorname', 'txtfPersonNachname', 'datePersonGebDatum']) && vVM.txtfPersonNachname === 'Muster', vVM);
  for (const [fa, feld] of [['KDU-2026-10', 'numfBedarfHeizkosten'], ['KDU-2026-10', 'numfUnterkunftAnzahlPersonen'], ['VM-2026-10', 'numfKfZWertZ1']]) {
    let e = null;
    try { await P.fuellen(L, pdfs[fa.split('-')[0]], fa, [{ feld, wert: '1' }]); } catch (x) { e = x; }
    ck('Betrag/Zahl wird abgelehnt: ' + feld, e && e.code === 'nichtErlaubt');
  }
  ck('sicher: in keiner Fassung ein Betrags- oder Zahlenfeld (nur Stammdaten)', P.FASSUNGEN.every((f) => f.sicher.every((s) => /^(txtfPerson|datePersonGebDatum$)/.test(s))));
  const namen = (name) => P.vorschlag(faHA, rHA.felder, STATE, Object.assign({}, PERSON, { name })).filter((x) => /Vorname|Nachname/.test(x.feld)).map((x) => x.wert).join('|');
  ck('Name nur bei eindeutiger Trennung: zwei Wörter oder „Nachname, Vorname“', namen('Maria Muster') === 'Maria|Muster' && namen('García López, Ana') === 'Ana|García López' && namen('Ana García López') === '' && namen('Anna von der Heide') === '' && namen('Muster') === '' && namen('a, b, c') === '');
  ck('Hinweise: Telefon freiwillig (HA), Adresse der Wohnung (KDU)', vHA.filter((x) => x.hinweis).map((x) => x.feld).join() === 'txtfPersonTel' && P.vorschlag(P.erkennen(rKDU.felder), rKDU.felder, STATE, PERSON).filter((x) => x.hinweis).map((x) => x.feld).join() === 'txtfPersonStr');
  const rEK = await P.lesen(L, pdfs.EK), vEK = P.vorschlag(P.erkennen(rEK.felder), rEK.felder, STATE, PERSON);
  ck('EK: nur Kopf (kein Lohn ins PDF)', gleich(vEK.map((x) => x.feld), ['txtfPersonVorname', 'txtfPersonNachname', 'datePersonGebDatum']));
  ck('Geburtsdatum in anderer Form wird nicht eingetragen', !P.vorschlag(faHA, rHA.felder, STATE, Object.assign({}, PERSON, { geb: '1.2.80' })).some((x) => x.feld === 'datePersonGebDatum'));
  ck('ohne Angaben: keine Vorschläge', P.vorschlag(faHA, rHA.felder, {}, {}).length === 0);
  ck('Prüfung der Feldformen', P.gueltig('numfX', '1.234,56') && P.gueltig('numfX', '3') && !P.gueltig('numfX', '12 €') && P.gueltig('txtfPersonPlz', '91054') && !P.gueltig('txtfPersonPlz', '9105') && !P.gueltig('dateX', '2026-01-01'));

  // ===== Eintragen =====
  const orig = new Uint8Array(pdfs.HA), sicherung = orig.slice();
  const neu = await P.fuellen(L, orig, 'HA-2026-10', vHA);
  ck('Original unverändert (Bytes gleich)', Buffer.compare(Buffer.from(orig), Buffer.from(sicherung)) === 0);
  ck('neue Datei ist eine andere Datei', Buffer.compare(Buffer.from(neu), Buffer.from(orig)) !== 0);
  const w = await werteVon(neu);
  ck('Werte korrekt eingetragen', vHA.every((x) => w[x.feld] === x.wert), w);
  const andere = Object.keys(w).filter((k) => !vHA.some((x) => x.feld === k));
  ck('alle anderen Felder leer: keine Ankreuzfelder, keine Ja/Nein-Knöpfe, kein Datum, kein Konto', andere.length > 100 && andere.every((k) => w[k] === ''), andere.filter((k) => w[k]));
  ck('neue Datei: Fassung weiter erkannt (Felder bleiben ausfüllbar)', (P.erkennen((await P.lesen(L, neu)).felder) || {}).id === 'HA-2026-10');
  const leer = await P.fuellen(L, neu, 'HA-2026-10', [{ feld: 'txtfPersonTel', wert: '' }, { feld: 'txtfPersonVorname', wert: 'Marie' }]);
  const wl = await werteVon(leer);
  ck('Wert ändern und leeren', wl.txtfPersonTel === '' && wl.txtfPersonVorname === 'Marie' && wl.txtfPersonNachname === 'Muster', wl);
  for (const feld of ['txtfKontoIBAN', 'chbxMaennlich', 'rbtnSchwanger', 'dateUnterschriftPerson']) {
    let e = null;
    try { await P.fuellen(L, orig, 'HA-2026-10', [{ feld, wert: 'X' }]); } catch (x) { e = x; }
    ck('nicht erlaubtes Feld wird abgelehnt: ' + feld, e && e.code === 'nichtErlaubt');
  }
  // Zeichen außerhalb von Helvetica (z. B. türkische Namen): nur mit eingebetteter Noto Sans
  let ez = null;
  try { await P.fuellen(L, orig, 'HA-2026-10', [{ feld: 'txtfPersonNachname', wert: 'Yılmaz' }]); } catch (x) { ez = x; }
  ck('Zeichen ohne Schrift: Fehler „zeichen“ statt falscher Buchstaben', ez && ez.code === 'zeichen');
  const tr = await P.fuellen(L, orig, 'HA-2026-10', [{ feld: 'txtfPersonNachname', wert: 'Yılmaz' }, { feld: 'txtfPersonVorname', wert: 'Ayşe' }], { fontkit, schrift: NOTO });
  const wtr = await werteVon(tr);
  ck('Zeichen mit Noto Sans eingetragen', wtr.txtfPersonNachname === 'Yılmaz' && wtr.txtfPersonVorname === 'Ayşe', wtr);
  // Länge
  const kurz = await testPdf(FIX.vordrucke.HA.felder, { maxLen: { txtfPersonPlz: 5 } });
  let el = null;
  try { await P.fuellen(L, kurz, 'HA-2026-10', [{ feld: 'txtfPersonPlz', wert: '910541' }]); } catch (x) { el = x; }
  ck('zu langer Wert: Fehler „zuLang“ mit Feld', el && el.code === 'zuLang' && el.feld === 'txtfPersonPlz');
  // Vorhandene Werte bleiben
  const vorher = await testPdf(FIX.vordrucke.HA.felder, { vorher: { txtfPersonNachname: 'Muster-Beispiel' } });
  const rv = await P.lesen(L, vorher), vv = P.vorschlag(P.erkennen(rv.felder), rv.felder, STATE, PERSON).filter((x) => x.feld === 'txtfPersonNachname')[0];
  ck('schon eingetragener Wert bleibt (Vorschlag nur angezeigt)', vv && vv.wert === 'Muster-Beispiel' && vv.vorschlag === 'Muster' && vv.alt === 'Muster-Beispiel', vv);

  // ===== Andere PDFs =====
  const versch = await testPdf(FIX.vordrucke.HA.felder, { verschluesselt: true });
  ck('verschlüsseltes PDF: Fehler „verschluesselt“', (await P.lesen(L, versch)).fehler === 'verschluesselt');
  ck('kein PDF: Fehler „kaputt“', (await P.lesen(L, new TextEncoder().encode('kein pdf'))).fehler === 'kaputt');
  const ohneForm = await (async () => { const d = await L.PDFDocument.create(); d.addPage(); return d.save(); })();
  ck('PDF ohne Felder: Fehler „keinFormular“', (await P.lesen(L, ohneForm)).fehler === 'keinFormular');
  ck('Dateiname der neuen Datei', P.neuerName('antrag-sgb2_ba042689.pdf') === 'antrag-sgb2_ba042689-ausgefuellt.pdf' && P.neuerName('../a b.PDF') === 'a-b-ausgefuellt.pdf' && P.neuerName('') === 'Formular-ausgefuellt.pdf');

  // ===== Kontrollansicht (JSDOM) =====
  const { JSDOM } = require('jsdom');
  const dom = new JSDOM('<!doctype html><html><body><div id="box"></div></body></html>', { pretendToBeVisual: true });
  global.document = dom.window.document; global.FileReader = dom.window.FileReader;
  const d = dom.window.document, box = d.getElementById('box');
  let geteilt = null;
  const ctx = (einfach) => ({ einfach: () => !!einfach, state: () => STATE, person: () => PERSON, started: () => true,
    pdf: { lib: () => Promise.resolve(L), schrift: () => Promise.resolve({ schrift: NOTO, fontkit }), download: true, ausgeben: (bytes, name, art) => { geteilt = { bytes, name, art }; return Promise.resolve(); } } });
  ck('ohne PDF-Möglichkeit (Browser-Fassung): keine Karte', P.karte(box, 'ggeld', { einfach: () => false }) === null && !box.children.length);
  ck('Wohngeld (kein bundesweites PDF): keine Karte', P.karte(box, 'wohngeld', ctx()) === null);
  const kiz = P.karte(box, 'kiz', ctx());
  ck('Kinderzuschlag: Hinweis „geschützt“, kein Öffnen-Knopf', kiz && /geschützt/.test(kiz.textContent) && !kiz.querySelector('[data-afh-pdf-oeffnen]'));
  box.textContent = '';
  const k = P.karte(box, 'ggeld', ctx());
  ck('Grundsicherungsgeld: Karte mit Öffnen-Knopf, Dateiauswahl nur PDF, Hinweis Original/Gerät', k && k.querySelector('[data-afh-pdf-oeffnen]') && k.querySelector('input[type=file]').accept === 'application/pdf,.pdf' && /Nichts verlässt dein Gerät/.test(k.textContent));
  const msg = k.querySelector('.afh-pdf-msg'), ziel = k.querySelector('.afh-pdf-kontrolle');
  // unbekannte Fassung
  await P.verarbeiten(ohneFeld, 'alt.pdf', 'ggeld', msg, ziel);
  ck('Kontrollansicht: unbekannte Fassung → Hinweis, keine Felder', /kennt SoLo nicht/.test(msg.textContent) && /nichts ein/.test(msg.textContent) && !ziel.querySelector('form'));
  await P.verarbeiten(versch, 'kiz.pdf', 'ggeld', msg, ziel);
  ck('Kontrollansicht: geschütztes PDF → Hinweis', /geschützt/.test(msg.textContent) && !ziel.querySelector('form'));
  // erkannte Fassung
  const kopieHA = new Uint8Array(pdfs.HA).slice();
  await P.verarbeiten(pdfs.HA, 'antrag-sgb2_ba042689.pdf', 'ggeld', msg, ziel);
  const form = ziel.querySelector('form');
  ck('Kontrollansicht: Fassung genannt, Prüfhinweis, alle Felder als Eingabe', form && form.getAttribute('data-afh-pdf-fassung') === 'HA-2026-10' && /Hauptantrag HA, 10\/2026/.test(form.textContent) &&
    form.querySelector('.afh-pdf-pruefen').textContent === 'Bitte alle Felder prüfen, du unterschreibst den Antrag.' && form.querySelectorAll('.afh-pdf-zeile input').length === vHA.length &&
    /Freiwillige Angabe/.test(form.querySelector('[data-afh-pdf-feld="txtfPersonTel"] .afh-pdf-hinweis').textContent) && /noch nicht fertig/.test(form.textContent));
  ck('Kontrollansicht: jede Eingabe mit Beschriftung', [...form.querySelectorAll('.afh-pdf-zeile')].every((z) => { const i = z.querySelector('input'), l = z.querySelector('label'); return l && l.htmlFor === i.id && l.textContent.trim(); }));
  const inp = (feld) => form.querySelector('[data-afh-pdf-feld="' + feld + '"] input');
  inp('txtfPersonVorname').value = 'Marianne'; inp('txtfPersonTel').value = '';
  form.querySelector('[data-afh-pdf-teilen]').click();
  for (let i = 0; i < 200 && !geteilt; i++) await new Promise((r) => setTimeout(r, 10));
  ck('Kontrollansicht: neue Datei geteilt, Name mit „-ausgefuellt“', geteilt && geteilt.name === 'antrag-sgb2_ba042689-ausgefuellt.pdf' && geteilt.art === 'teilen');
  const wk = geteilt ? await werteVon(geteilt.bytes) : {};
  ck('Kontrollansicht: geänderter Wert, geleerter Wert, übrige Werte eingetragen', wk.txtfPersonVorname === 'Marianne' && wk.txtfPersonTel === '' && wk.txtfPersonNachname === 'Muster' && wk.txtfPersonPlz === '91054', wk);
  ck('Kontrollansicht: Original unverändert', Buffer.compare(Buffer.from(pdfs.HA), Buffer.from(kopieHA)) === 0);
  ck('Kontrollansicht: Knopf „Downloads“ nur, wenn möglich (Android)', !!form.querySelector('[data-afh-pdf-download]'));
  // Fall gewechselt, während gelesen bzw. gefüllt wird (eingebauter Fehler: Prüfung weg → Angaben des alten Falls erscheinen)
  {
    let fall = 'A'; const cw = Object.assign(ctx(), { vorgang: () => fall }); box.textContent = '';
    const kw = P.karte(box, 'ggeld', cw), mw = kw.querySelector('.afh-pdf-msg'), zw = kw.querySelector('.afh-pdf-kontrolle');
    const lauf = P.verarbeiten(pdfs.HA, 'x.pdf', 'ggeld', mw, zw); fall = 'B'; await lauf;
    ck('Fall gewechselt beim Lesen: keine Kontrollansicht mit Angaben des alten Falls', !zw.querySelector('form'));
    await P.verarbeiten(pdfs.HA, 'x.pdf', 'ggeld', mw, zw); geteilt = null;
    zw.querySelector('[data-afh-pdf-teilen]').click(); fall = 'C';
    for (let i = 0; i < 100; i++) await new Promise((r) => setImmediate(r));
    await P.fuellen(L, pdfs.HA, 'HA-2026-10', []); // so lange wie das Füllen selbst
    ck('Fall gewechselt beim Füllen: keine Datei', geteilt === null);
    geteilt = null; zw.querySelector('[data-afh-pdf-teilen]').click();
    for (let i = 0; i < 200 && !geteilt; i++) await new Promise((r) => setTimeout(r, 10));
    ck('Gegenprobe ohne Wechsel: Datei kommt', !!geteilt);
  }
  // anderer Antrag / Einfache Sprache
  box.textContent = '';
  const ke = P.karte(box, 'ggeld', ctx(true));
  await P.verarbeiten(pdfs.KDU, 'kdu.pdf', 'ggeld', ke.querySelector('.afh-pdf-msg'), ke.querySelector('.afh-pdf-kontrolle'));
  const fe2 = ke.querySelector('form');
  ck('Einfache Sprache: Prüfhinweis in kurzen Sätzen', fe2 && fe2.querySelector('.afh-pdf-pruefen').textContent === 'Bitte alle Felder prüfen. Du unterschreibst den Antrag.');
  ck('Einfache Sprache: alle UI-Texte haben beide Fassungen', Object.keys(P.UI).every((x) => Array.isArray(P.UI[x]) && P.UI[x][0] && P.UI[x][1]));

  // ===== Bau =====
  const { render } = require(path.join(ROOT, 'scripts', 'build.js'));
  const voll = render({ umfang: 'voll' }), start = render({ umfang: 'start' }), pfl = render({ variante: 'pflege' });
  const app = render({ umfang: 'start', native: true });
  ck('Bau: nur in SoLo Start (Web und App), erst bei Bedarf geladen; nicht in Voll und Pflege', /var PdfAusfuellen = /.test(start.antragswegCode) && /var Akte = /.test(start.antragswegCode) && start.html.includes('id="solo-daten-antragsweg"') && app.html.includes('module/antragsweg.js') && !!app.codeDateien['antragsweg.js'] && [voll, pfl].every((r) => !r.antragswegCode && !/AntragswegApp = \(function/.test(r.html)) && [voll, start, pfl, app].every((r) => !/var (PdfAusfuellen|Akte) = /.test(r.html)));
  {
    const kann = JSON.parse((fs.readFileSync(path.join(ROOT, 'src', 'antragsweg-lader.js'), 'utf8').match(/var KANN = (\[[^\]]*\])/) || ['', '[]'])[1].replace(/'/g, '"'));
    const da = Object.keys(new Function(start.antragswegCode + '; return AntragswegApp;')().alle().reduce((o, x) => Object.assign(o, { [x]: 1 }), {})); // ohne Weiterbewilligung und Anlagen: keine eigene Leistung im Check
    ck('Antragsweg: Liste im Lader = Einträge im Modul', kann.length > 0 && JSON.stringify(kann.sort()) === JSON.stringify(da.sort()), [kann, da]);
  }
  {
    const block = (fs.readFileSync(path.join(ROOT, 'src', 'app.js'), 'utf8').match(/var AW_CDN = \{[\s\S]*?\n {2}\};/) || [''])[0], MODA = path.join(ROOT, 'app', 'node_modules');
    const teile = [...block.matchAll(/npm\/((?:@[^/]+\/)?[^/@]+)@(\d+\.\d+\.\d+)\/([^']+)', '(sha384-[^']+)'/g)];
    ck('[sri] Browser-Fassung: Prüfsummen von pdf-lib, fontkit und Schrift stimmen mit den Dateien des App-Pakets', teile.length === 3 && teile.every(([, paket, ver, datei, sri]) => JSON.parse(fs.readFileSync(path.join(MODA, paket, 'package.json'), 'utf8')).version === ver &&
      'sha384-' + require('crypto').createHash('sha384').update(fs.readFileSync(path.join(MODA, paket, datei))).digest('base64') === sri), teile.map((x) => x[1]));
  }
  ck('App-Modul pdf.js gibt pdf-lib und fontkit weiter', /pdfLib, fontkit/.test(fs.readFileSync(path.join(ROOT, 'app', 'pdf', 'pdf-entry.js'), 'utf8')));

  console.log(fails ? fails + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (pdf-ausfuellen)' : 'PDF ausfüllen: alle ' + n + ' Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL [pdf-ausfuellen] Abbruch: ' + (e && e.stack)); process.exit(1); });
