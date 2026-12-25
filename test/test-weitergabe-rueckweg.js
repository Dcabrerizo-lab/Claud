// Weitergabe Ratsuchende → Beratungsstelle (2-W1) und große Vorgänge (2-W2), Entwurf David 13.12.2026, in den fertigen Web-Versionen (dist) mit JSDOM.
// Feste Testfälle (Katalog wg-rueckweg-*):
//  1. Vorgang auf Arabisch angelegt (arabischer Name, eigene Frist, Kostensenkungs-Frist) → Beratung auf Deutsch: identische Ergebnisse aller
//     Leistungen (Einstufung, Beträge), Hinweis „ausgefüllt auf Arabisch“ und genau die Stellen mit fremder Schrift; je Fassung (Voll, Start, Pflege).
//  2. Großer Vorgang (50 Fristen, langes Haushaltsbuch): QR-Vorprüfung „passt nicht“, Teile abwählen → passt; Datei geht; beide Richtungen;
//     Teil über der Prüfgrenze wird genannt statt angeboten.
//  3. Fremde und kaputte Inhalte für den neuen Weg (von, l, antraege, herkunft, Richtungszeichen, HTML im Namen).
//  4. Nie überschreiben: eigener Vorgang bleibt; gleicher Name zweimal → zwei Vorgänge.
// Aufruf: node test/test-weitergabe-rueckweg.js
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs');
const nodeCrypto = require('crypto');
const { testLizenzen, lizenzEinlesen } = require('./profi-testlizenz.js'); // Beratungsmodus nur mit gültiger Profi-Lizenz (13.12.2026)
// SoLo Pflege & Rente hat keinen Beratungsmodus (Entscheidung David 13.12.2026): die Beratung arbeitet dort mit SoLo (Start), Ratsuchende mit Pflege
const berF = (f) => (f === 'pflege' ? 'start' : f);
const W = require('../src/weitergabe.js');
let fails = 0;
const check = (n, c, x) => { if (!c) { fails++; console.log('FAIL', n, x === undefined ? '' : x); } else console.log('ok  ', n); };
const DIST = __dirname + '/../dist/';
const FASSUNG = { voll: ['sozialleistungslotse.html', 'i18n.js'], start: ['solo-start.html', 'i18n-start.js'], pflege: ['solo-pflege.html', 'i18n-pflege.js'] };
const HTML = {}, I18N = {};
Object.keys(FASSUNG).forEach((f) => { HTML[f] = fs.readFileSync(DIST + FASSUNG[f][0], 'utf8'); I18N[f] = require(DIST + FASSUNG[f][1]); });

class FakeFile { constructor(parts, name, o) { this.parts = parts; this.name = name; this.type = (o && o.type) || ''; this.size = parts.join('').length; } text() { return Promise.resolve(this.parts.join('')); } }
function app(fassung, store) {
  const errors = [], aus = { geteilt: null };
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + HTML[fassung] + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {};
      w.scrollTo = function () {};
      Object.defineProperty(w, 'crypto', { value: nodeCrypto.webcrypto, configurable: true });
      w.CompressionStream = globalThis.CompressionStream; w.DecompressionStream = globalThis.DecompressionStream;
      w.TextEncoder = globalThis.TextEncoder; w.TextDecoder = globalThis.TextDecoder;
      w.File = FakeFile;
      w.navigator.canShare = (o) => !!(o && o.files && o.files.length);
      w.navigator.share = (o) => { aus.geteilt = o; return Promise.resolve(); };
      w.confirm = () => true;
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
    }
  });
  const w = dom.window, d = w.document;
  return { dom, w, d, $: (id) => d.getElementById(id), errors, aus, store };
}
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const bis = async (fn, ms = 8000) => { const t0 = Date.now(); while (!fn()) { if (Date.now() - t0 > ms) return false; await warte(25); } return true; };
const fire = (w, el, type) => el.dispatchEvent(new w.Event(type, { bubbles: true }));
const dateiWaehlen = (w, input, text) => { Object.defineProperty(input, 'files', { value: [new FakeFile([text], 'x.solo', { type: 'text/plain' })], configurable: true }); fire(w, input, 'change'); };
const zuOrdner = (A) => { A.d.querySelector('#appnav [data-ansicht="ordner"]').click(); };
const zuCheck = (A) => { A.d.querySelector('#appnav [data-ansicht="start"]').click(); const g = A.$('goLeistungen'); if (g) g.click(); };
const ziffern = (s) => String(s || '').replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x6f0)).replace(/\D/g, '');
// Ergebnis ohne Sprache: je Karte Leistung, Einstufung (Klasse der Marke), Ziffern im Betrag
const fingerabdruck = (A) => [...A.d.querySelectorAll('#cards article.card:not(.startcard)')].map((c) => {
  const pill = c.querySelector('.pill'), h2 = c.querySelector('.head2');
  return c.getAttribute('data-id') + '|' + (pill ? [...pill.classList].filter((k) => k !== 'pill').sort().join('.') : '') + '|' + ziffern(h2 && h2.textContent.split('·')[0]);
}).sort();
// Vorgang so anlegen, wie ein Mensch es tut: Beispiel-Haushalt p3, Name/Ort eintippen, Fristen über die Fristen-Schnittstelle der App
async function befuellen(A, opt) {
  zuCheck(A); await warte(150); A.$('p3').click(); await warte(150);
  if (opt.name) [['p-name', opt.name], ['p-ort', opt.ort || '']].forEach(([id, v]) => { const e = A.$(id); e.value = v; fire(A.w, e, 'input'); fire(A.w, e, 'change'); });
  (opt.fristen || []).forEach((f) => A.w.FristenOrdner.hinzu(f));
  zuOrdner(A); await warte(250);
  check(`[wg-rueckweg] Angaben gespeichert (entprellt, ohne festes Warten)`, await gespeichert(A, (st) => !opt.name || (st.p && st.p.name === opt.name)), Object.keys(A.store));
}
const vgAnzahl = (A) => { try { return JSON.parse(A.store['lotse.vorgaenge']).klar.liste.length; } catch (e) { return 1; } };
// Die App speichert Eingaben entprellt (save(): 300 ms nach der letzten Änderung; sofort nur beim Verlassen der App, flush()). Ein Wechsel der
// Ansicht schreibt nicht sofort – unter Last (mehrere JSDOM-Fenster) kam der Zeitgeber nach einer festen Pause noch nicht dran (CI-Wackler
// 14.12.2026, „"undefined" is not valid JSON“). Darum warten, bis lotse.state geschrieben ist, die Bedingung erfüllt und der Wert über mehr als
// eine Entprell-Spanne unverändert bleibt. Wird nie gespeichert, schlägt der Test weiter fehl (echter Datenverlust bleibt sichtbar).
async function gespeichert(A, ok = () => true, ms = 8000) {
  const t0 = Date.now(); let vor = null, seit = 0;
  while (Date.now() - t0 < ms) {
    const roh = A.store['lotse.state']; let gut = false;
    try { gut = typeof roh === 'string' && ok(JSON.parse(roh)); } catch (e) { gut = false; }
    if (gut && roh === vor) { if (Date.now() - seit >= 400) return true; } else { vor = gut ? roh : null; seit = Date.now(); }
    await warte(25);
  }
  return false;
}
const kwAusAuf = async (A) => { const d = A.$('kwAus'); d.open = true; fire(A.w, d, 'toggle'); await bis(() => !!A.$('kwAusCode'), 3000); };

// Grundstand: Haushalt aus dem Beispiel p3 der Vollversion (Paar, ein Kind, Lohn, Miete)
async function grundStand() {
  const A = app('voll', { 'lotse.ack': '1', 'lotse-lang': 'de' });
  await warte(300); zuCheck(A); A.$('p3').click(); await warte(300);
  zuOrdner(A); await warte(200); await gespeichert(A, (st) => st.s && st.s.adults === 2); // entprellt gespeichert (save, 300 ms)
  const st = JSON.parse(A.store['lotse.state']);
  A.w.close();
  return st;
}
const AR_NAME = 'أحمد محمد', AR_ORT = 'نورنبرغ', AR_FRIST = 'موعد الطبيب';
function fristen(n, mitAr) {
  const e = [];
  if (mitAr) e.push({ art: 'eigen', titel: AR_FRIST, bis: '2027-01-15', quelle: 'hand' });
  e.push({ art: 'kostensenkung', datum: '2027-02-01', tk: 'el.ks.titel', nk: 'el.ks.tun.belege.t', quelle: 'brief' });
  for (let i = 0; e.length < n; i++) e.push({ art: 'eigen', titel: 'Frist Nummer ' + i + ' mit etwas Text', notiz: 'Notiz ' + i + ' ' + 'x'.repeat(150), bis: '2027-' + String(3 + Math.floor(i / 28)).padStart(2, '0') + '-' + String(1 + (i % 28)).padStart(2, '0'), quelle: 'hand' });
  return e;
}

(async () => {
  const TL = await testLizenzen(); Object.keys(HTML).forEach((f) => { HTML[f] = TL.html(HTML[f]); });
  const st0 = await grundStand();
  check('Grundstand: Beispiel-Haushalt gespeichert', st0 && st0.s && st0.s.adults === 2 && +st0.s.miete > 0, st0 && st0.s);

  // ================= 1. Arabisch → Deutsch, je Fassung =================
  for (const fassung of ['voll', 'start', 'pflege']) {
    const T = (l) => I18N[fassung][l];
    // Texte: Ratsuchende T(l), Beratung DEB (bei Pflege die SoLo-Start-App)
    const R = app(fassung, { 'lotse.ack': '1', 'lotse-lang': 'ar' });
    await warte(400); await befuellen(R, { name: AR_NAME, ort: AR_ORT, fristen: fristen(2, true) });
    const stA = JSON.parse(R.store['lotse.state']);
    check(`[wg-rueckweg] [${fassung}] Ratsuchende: Angaben, Name und Fristen gespeichert`, stA.p && stA.p.name === AR_NAME && JSON.parse(R.store['lotse.fristliste']).e.length === 2, R.store['lotse.fristliste']);
    const det = R.$('kwAus');
    check(`[wg-rueckweg] [${fassung}] Ratsuchende: Kasten „An meine Beratungsstelle geben“ sichtbar, in der Sprache der App`, det && !det.hidden && det.querySelector('summary').textContent === T('ar')['kw.aus.h'], det && det.querySelector('summary').textContent);
    await kwAusAuf(R);
    const teile = [...R.d.querySelectorAll('#kwAusT-Teile input[data-teil]')].map((x) => x.getAttribute('data-teil'));
    check(`[wg-rueckweg] [${fassung}] Teile wählbar, Name und Anschrift einzeln`, teile.includes('state') && teile.includes('p') && teile.includes('fristliste'), teile);
    const inh = R.w.Klient.rsInhalt();
    check(`[wg-rueckweg] [${fassung}] Inhalt: ganzer Vorgang von Ratsuchenden, Sprache nur als Hinweis (l), nur erlaubte Felder, nie lotse.herkunft`,
      inh.typ === 'vorgang' && inh.von === 'rs' && inh.l === 'ar' && Object.keys(inh.daten).every((k) => W.FELDER.includes(k)) && !('lotse.herkunft' in inh.daten), inh && Object.keys(inh.daten));
    const code = R.$('kwAusCode').textContent;
    check(`[wg-rueckweg] [${fassung}] Weitergabe-Code 12 Zeichen in drei Blöcken`, W.codeOk(code) && /^.{4}-.{4}-.{4}$/.test(code), code);
    // Fingerabdruck beim Ratsuchenden (arabisch)
    zuCheck(R); await warte(300);
    const fpR = fingerabdruck(R);
    zuOrdner(R); await warte(200); await kwAusAuf(R);
    R.aus.geteilt = null; R.$('kwAusDateiBtn').click();
    check(`[wg-rueckweg] [${fassung}] SoLo-Datei teilen: Teilen-Menü mit .solo`, await bis(() => R.aus.geteilt) && /\.solo$/.test(R.aus.geteilt.files[0].name));
    const datei = await R.aus.geteilt.files[0].text();
    check(`[wg-rueckweg] [${fassung}] Datei verschlüsselt mit Weitergabe-Code, kein Klartext (Name, Ort, Frist)`, W.geheimArt(W.ausDatei(datei)) === 'code' && ![AR_NAME, AR_ORT, AR_FRIST, 'miete'].some((x) => datei.includes(x)));
    // QR-Code: passt (kleiner Vorgang), Code steht nicht beim QR
    const passt = await R.w.Klient.rsPruefen();
    R.$('kwAusQrBtn').click();
    if (passt) check(`[wg-rueckweg] [${fassung}] QR-Code sichtbar, Code nicht beim QR`, await bis(() => R.$('kwAusQr') && R.$('kwAusQr').querySelector('svg')) && !R.$('kwAusQr').textContent.includes(code) && !R.$('kwAusQr').textContent.includes(code.replace(/-/g, '')), R.$('kwAusMsg') && R.$('kwAusMsg').textContent);
    else check(`[wg-rueckweg] [${fassung}] Zu groß für QR: Hinweis vorher sichtbar, nach Tippen verständliche Meldung statt Fehler`, !R.$('kwAusZuViel').hidden && await bis(() => R.$('kwAusMsg').textContent === T('ar')['kw.f.qrGross']), R.$('kwAusMsg').textContent);
    check(`[wg-rueckweg] [${fassung}] keine Skriptfehler beim Ratsuchenden`, R.errors.length === 0, R.errors);
    R.w.close();

    // Beratung (Deutsch): Beratungsmodus, eigener Vorgang vorhanden (bei Pflege: Beratung mit SoLo Start)
    const B = app(berF(fassung), { 'lotse.ack': '1', 'lotse-lang': 'de' });
    const DEB = I18N[berF(fassung)].de; // Texte der Beratungs-App
    await warte(400); zuCheck(B); await warte(100); B.$('p1').click(); await warte(100); zuOrdner(B); await warte(200);
    check(`[wg-rueckweg] [${fassung}] Beratung: eigener Vorgang gespeichert`, await gespeichert(B), Object.keys(B.store));
    const eigen = B.store['lotse.state'];
    zuCheck(B); await warte(100);
    await lizenzEinlesen(B.w, TL.gueltig); B.$('beratungBtn').click();
    zuOrdner(B); await warte(300);
    const imp = B.$('kwImport');
    check(`[wg-rueckweg] [${fassung}] Beratung: Kasten heißt „Von Ratsuchenden bekommen“, „An meine Beratungsstelle geben“ weg, kein Scan-Knopf ohne Kamera-Erkennung`,
      imp.querySelector('summary').textContent === DEB['kw.imp.h.rs'] && B.$('kwAus').hidden && B.$('kwScan').hidden, imp.querySelector('summary').textContent);
    imp.open = true;
    dateiWaehlen(B.w, B.$('kwDateiEin'), datei);
    await bis(() => B.$('kwImpPin'));
    B.$('kwImpPin').value = 'falsch'; fire(B.w, B.$('kwImpPin').form, 'submit');
    check(`[wg-rueckweg] [${fassung}] Falscher Code: Fehler am Feld`, await bis(() => !B.$('kwImpPinFehler').hidden));
    B.$('kwImpPin').value = code.toLowerCase().replace(/-/g, ' '); fire(B.w, B.$('kwImpPin').form, 'submit');
    check(`[wg-rueckweg] [${fassung}] Vorschau nach richtigem Code (Klein-/Leerschreibung egal)`, await bis(() => B.$('kwImpSpeichern')), B.$('kwImpMsg').textContent);
    const box = B.$('kwImpBox').textContent;
    check(`[wg-rueckweg] [${fassung}] Vorschau: „ausgefüllt auf Arabisch“`, B.$('kwImpFremdSprache') && B.$('kwImpFremdSprache').textContent === DEB['kw.imp.sprache'].replace('{sprache}', DEB['kw.sp.ar']), box);
    const fremdT = B.$('kwImpFremd') ? B.$('kwImpFremd').textContent : '';
    check(`[wg-rueckweg] [${fassung}] Hinweis fremde Schrift nennt Name/Anschrift und 1 Frist, zeigt aber nie den fremden Text`,
      fremdT.includes(DEB['kw.ft.p']) && fremdT.includes(DEB['kw.ft.fristliste'].replace('{n}', '1')) && ![AR_NAME, AR_ORT, AR_FRIST].some((x) => box.includes(x)), fremdT);
    check(`[wg-rueckweg] [${fassung}] Name vorgeschlagen mit Datum, Datenschutz-Satz`, B.$('kwImpName').value.startsWith(DEB['kw.imp.rsName'].split('{')[0].trim()) && B.$('kwImpDs') && B.$('kwImpDs').textContent === DEB['kw.imp.ds.rs'], B.$('kwImpName').value);
    const listeVor = vgAnzahl(B);
    B.$('kwImpSpeichern').click();
    check(`[wg-rueckweg] [${fassung}] Gespeichert als neuer Vorgang, Hinweis fremde Sprache`, await bis(() => B.$('kwImpOk')) && !!B.$('kwImpOkFremd'));
    check(`[wg-rueckweg] [${fassung}] Eigener Vorgang unverändert, Liste um einen länger`, await bis(() => vgAnzahl(B) === listeVor + 1, 3000) && JSON.stringify(JSON.parse(B.store['lotse.state']).s) === JSON.stringify(JSON.parse(eigen).s), [listeVor, vgAnzahl(B)]);
    B.$('kwImpOeffnen').click(); await warte(300);
    const hk = B.$('kwHerkunft');
    check(`[wg-rueckweg] [${fassung}] Im neuen Vorgang: Hinweis oben (von Ratsuchenden, Arabisch, fremde Stellen)`, hk && !hk.hidden && hk.textContent.includes(DEB['kw.sp.ar']) && hk.textContent.includes(DEB['kw.ft.p']), hk && hk.textContent);
    const stB = JSON.parse(B.store['lotse.state']);
    const abw = Object.keys(stA.s).filter((k) => JSON.stringify(stA.s[k]) !== JSON.stringify(stB.s[k]));
    check(`[wg-rueckweg] [${fassung}] Angaben 1:1 übernommen (alle Werte gleich, Name und Ort auch)`, !abw.length && stB.p && stB.p.name === AR_NAME, abw);
    const fl = JSON.parse(B.store['lotse.fristliste'] || '{"e":[]}');
    const ks = fl.e.find((x) => x.tk === 'el.ks.titel');
    check(`[wg-rueckweg] [${fassung}] Kostensenkungs-Frist sprachneutral angekommen (Schlüssel, kein Text)`, fassung === 'start' || !!ks && !ks.titel, fl.e);
    zuCheck(B); await warte(300);
    const fpB = fingerabdruck(B);
    check(`[wg-rueckweg] [${fassung}] Ergebnis beim Empfänger (Deutsch) identisch mit dem der Ratsuchenden (Arabisch): Einstufung und Beträge`, fpB.length > 0 && (fassung === 'pflege' ? fpR.every((x) => fpB.includes(x) || (/^rundfunk\|/.test(x) && !!B.d.querySelector('#cards .karte-rf'))) : JSON.stringify(fpB) === JSON.stringify(fpR)), // Pflege zeigt eine Teilmenge der Karten, Beratung nutzt SoLo Start
      { R: fpR, B: fpB });
    // Hinweis ausblenden: bleibt weg
    zuOrdner(B); await warte(200);
    B.$('kwHerkunftWeg').click(); await warte(100);
    check(`[wg-rueckweg] [${fassung}] „Hinweis ausblenden“: weg, gemerkt bleibt nur „von Ratsuchenden“ (für den Nummern-Haken)`, B.$('kwHerkunft').hidden && B.store['lotse.herkunft'] === '{"v":1,"von":"rs","weg":true}', B.store['lotse.herkunft']);
    // Gleiche Datei noch einmal: zweiter neuer Vorgang, nichts überschrieben
    imp.open = true; dateiWaehlen(B.w, B.$('kwDateiEin'), datei); await bis(() => B.$('kwImpPin'));
    B.$('kwImpPin').value = code; fire(B.w, B.$('kwImpPin').form, 'submit'); await bis(() => B.$('kwImpSpeichern'));
    const n2 = vgAnzahl(B);
    B.$('kwImpSpeichern').click(); await bis(() => B.$('kwImpOk'));
    check(`[wg-rueckweg] [${fassung}] Gleiche Datei zweimal → zwei Vorgänge, keiner überschrieben`, await bis(() => vgAnzahl(B) === n2 + 1, 3000), [n2, vgAnzahl(B)]);
    check(`[wg-rueckweg] [${fassung}] keine Skriptfehler bei der Beratung`, B.errors.length === 0, B.errors);
    B.w.close();
  }

  // ================= 2. Großer Vorgang =================
  {
    const buch = []; for (let i = 0; i < 1500; i++) buch.push({ d: '2026-11-' + String(1 + (i % 28)).padStart(2, '0'), b: 12.5 + i, k: 'essen', n: 'Einkauf ' + i });
    const G = app('voll', { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.haushalt': JSON.stringify({ v: 1, buch }) });
    await warte(400); await befuellen(G, { fristen: fristen(50, false) }); await kwAusAuf(G);
    const teile = [...G.d.querySelectorAll('#kwAusT-Teile input[data-teil]')].map((x) => x.getAttribute('data-teil'));
    check('[wg-gross] Haushaltsbuch mit 1500 Buchungen und 50 Fristen sind wählbar', teile.includes('haushalt') && teile.includes('fristliste'), teile);
    check('[wg-gross] Fristen mit Anzahl (50)', G.d.querySelector('#kwAusT-fristliste').parentNode.textContent.includes('(50)'));
    const passt1 = await G.w.Klient.rsPruefen();
    check('[wg-gross] QR-Vorprüfung: passt nicht → Hinweis oben, Datei zuerst, QR-Knopf als nicht verfügbar markiert',
      passt1 === false && !G.$('kwAusZuViel').hidden && G.$('kwAusDateiBtn').className === 'btn' && G.$('kwAusQrBtn').getAttribute('aria-disabled') === 'true' && G.$('kwAusDateiBtn').parentNode.firstChild === G.$('kwAusDateiBtn'));
    G.aus.geteilt = null; G.$('kwAusDateiBtn').click();
    check('[wg-gross] Datei geht trotzdem (verschlüsselt, mit dem Code lesbar, alles drin)', await bis(() => G.aus.geteilt));
    const gd = await G.aus.geteilt.files[0].text(), gc = G.$('kwAusCode').textContent;
    const gi = await W.auspacken(W.ausDatei(gd), gc);
    check('[wg-gross] Inhalt vollständig: 50 Fristen, 1500 Buchungen', JSON.parse(gi.daten['lotse.fristliste']).e.length === 50 && JSON.parse(gi.daten['lotse.haushalt']).buch.length === 1500);
    // Teile abwählen → passt
    ['haushalt', 'fristliste'].forEach((id) => { const c = G.$('kwAusT-' + id); c.checked = false; fire(G.w, c, 'change'); });
    const passt2 = await G.w.Klient.rsPruefen();
    check('[wg-gross] Haushaltsbuch und Fristen abgewählt → passt in den QR-Code, Hinweis weg, QR wieder Hauptknopf', passt2 === true && G.$('kwAusZuViel').hidden && G.$('kwAusQrBtn').className === 'btn');
    G.$('kwAusQrBtn').click();
    check('[wg-gross] QR-Code nach Abwählen sichtbar (Version ≤ 25)', await bis(() => G.$('kwAusQr').querySelector('svg')) && +G.$('kwAusQr').querySelector('svg').getAttribute('data-version') <= W.QR_MAX);
    check('[wg-gross] keine Skriptfehler', G.errors.length === 0, G.errors);
    // Richtung Beratung → Klient (ganzer Vorgang): dieselben Teile-Haken
    zuCheck(G); await warte(100); await lizenzEinlesen(G.w, TL.gueltig); G.$('beratungBtn').click(); await warte(100);
    G.$('kbOpen').click(); const rv = G.$('kwModus-vorgang'); rv.checked = true; fire(G.w, rv, 'change'); await warte(100);
    check('[wg-gross] Beratung → Klient: ganzer Vorgang mit Teile-Haken', !!G.$('kwV-Teile') && !!G.$('kwV-haushalt'));
    const p3 = await G.w.Klient.qrPruefen();
    check('[wg-gross] Beratung → Klient: zu groß erkannt (Hinweis vor dem Tippen)', p3 === false && !G.$('kwQrHinweis').hidden);
    ['haushalt', 'fristliste'].forEach((id) => { const c = G.$('kwV-' + id); c.checked = false; fire(G.w, c, 'change'); });
    await warte(50);
    const p4 = await G.w.Klient.qrPruefen();
    check('[wg-gross] Beratung → Klient: nach Abwählen passt es, Inhalt ohne die abgewählten Teile', p4 === true && !('lotse.haushalt' in G.w.Klient.inhaltFuerWeitergabe().daten) && !('lotse.fristliste' in G.w.Klient.inhaltFuerWeitergabe().daten));
    check('[wg-gross] Vorschau der Beratung nennt nur gewählte Teile', !G.$('kbSeite').textContent.includes(I18N.voll.de['kw.teil.haushalt']));
    G.w.close();
    // Über der Prüfgrenze: wird genannt statt angeboten
    const buch2 = []; for (let i = 0; i <= W.MAX_LISTE; i++) buch2.push({ d: '2026-11-01', b: 1, k: 'essen' });
    const H = app('voll', { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.haushalt': JSON.stringify({ v: 1, buch: buch2 }) });
    await warte(400); await befuellen(H, {}); await kwAusAuf(H);
    check(`[wg-gross] Haushaltsbuch mit ${W.MAX_LISTE + 1} Buchungen: nicht als Haken, sondern „zu groß, bleibt hier“`, !H.$('kwAusT-haushalt') && H.$('kwAusT-Gross') && H.$('kwAusT-Gross').textContent.includes(I18N.voll.de['kw.teil.haushalt']));
    check('[wg-gross] übriger Vorgang bleibt weitergebbar', !!H.$('kwAusT-state') && !!H.w.Klient.rsInhalt());
    H.w.close();
    check(`[wg-gross] Grenze: ${W.MAX_LISTE} Einträge gehen durch, ${W.MAX_LISTE + 1} nicht`,
      !!W.pruefen({ s: 1, typ: 'vorgang', daten: { 'lotse.haushalt': JSON.stringify({ buch: new Array(W.MAX_LISTE).fill(1) }) } }) && !W.pruefen({ s: 1, typ: 'vorgang', daten: { 'lotse.haushalt': JSON.stringify({ buch: new Array(W.MAX_LISTE + 1).fill(1) }) } }));
  }

  // ================= 2b. Widerspruch als Teil der Weitergabe (Beratung → Ratsuchende, je Fassung) =================
  for (const fassung of ['voll', 'start', 'pflege']) {
    const DE = I18N[fassung].de;
    const WID = 'Widerspruch gegen den Bescheid vom 01.12.2026\nAktenzeichen 123\nHiermit lege ich Widerspruch ein.\nDie Begründung reiche ich nach.';
    const B = app(berF(fassung), { 'lotse.ack': '1', 'lotse-lang': 'de' }); // Pflege: Beratung mit SoLo Start
    await warte(400); await befuellen(B, { name: 'Anna Muster' });
    zuCheck(B); await warte(100); await lizenzEinlesen(B.w, TL.gueltig); B.$('beratungBtn').click(); await warte(100);
    // Widerspruch erstellt (Textfeld aus „Brief prüfen“, erweiterungen/vorschau.js) → wird im Vorgang gemerkt
    const ta = B.$('bs-wid-text'); ta.value = WID; ta.hidden = false; fire(B.w, ta, 'input');
    check(`[wg-widerspruch] [${fassung}] Widerspruch wird im Vorgang gemerkt (lotse.schreiben, deutsch, unverändert)`, await bis(() => B.store['lotse.schreiben'] && JSON.parse(B.store['lotse.schreiben']).e[0].text === WID, 3000), B.store['lotse.schreiben']);
    zuOrdner(B); await warte(200);
    check(`[wg-widerspruch] [${fassung}] Mein Ordner: Zeile „Widersprüche“`, !!B.$('or-schreiben') && B.$('or-schreiben').textContent.includes(DE['kw.schreiben.h']));
    // Blatt: Widerspruch als Musterschreiben wählbar (Standard aus, weil Name und Anschrift drin stehen)
    zuCheck(B); await warte(100); B.$('kbOpen').click(); await warte(100);
    const cb = B.d.querySelector('#kbBriefe input[data-kb="b|wid-bs"]');
    check(`[wg-widerspruch] [${fassung}] Klientenblatt: Widerspruch als Teil wählbar, Standard aus`, !!cb && !cb.checked);
    if (cb) { cb.checked = true; fire(B.w, cb, 'change'); }
    const ib = B.w.Klient.inhaltFuerWeitergabe();
    const br = ib && ib.blatt.abschnitte.find((x) => x.teil === 'briefe');
    check(`[wg-widerspruch] [${fassung}] Blatt enthält den Widerspruch wörtlich (Deutsch, kein Übersetzen)`, !!br && br.zeilen.some((z) => z.art === 'pre' && z.k === WID && z.de === null));
    // Ganzer Vorgang: Teil „Widersprüche“
    const rv = B.$('kwModus-vorgang'); rv.checked = true; fire(B.w, rv, 'change'); await warte(50);
    check(`[wg-widerspruch] [${fassung}] Ganzer Vorgang: Haken „Widersprüche (1)“`, !!B.$('kwV-schreiben') && B.$('kwV-schreiben').parentNode.textContent.includes('(1)'));
    const iv = B.w.Klient.inhaltFuerWeitergabe();
    B.aus.geteilt = null; B.$('kwDateiBtn').click(); await bis(() => B.aus.geteilt);
    const datei = await B.aus.geteilt.files[0].text(), code = B.$('kwPin').textContent;
    check(`[wg-widerspruch] [${fassung}] Inhalt hat lotse.schreiben`, !!iv && 'lotse.schreiben' in iv.daten);
    check(`[wg-widerspruch] [${fassung}] keine Skriptfehler bei der Beratung`, B.errors.length === 0, B.errors);
    B.w.close();
    // Ratsuchende (Arabisch): öffnen, Widerspruch im Ordner, Text unverändert deutsch
    const R = app(fassung, { 'lotse.ack': '1', 'lotse-lang': 'ar' });
    await warte(400); zuOrdner(R); await warte(200);
    R.$('kwImport').open = true; dateiWaehlen(R.w, R.$('kwDateiEin'), datei); await bis(() => R.$('kwImpPin'));
    R.$('kwImpPin').value = code; fire(R.w, R.$('kwImpPin').form, 'submit'); await bis(() => R.$('kwImpSpeichern'));
    R.$('kwImpSpeichern').click(); await bis(() => R.$('kwImpOeffnen')); R.$('kwImpOeffnen').click(); await warte(300);
    const zr = R.$('or-schreiben');
    check(`[wg-widerspruch] [${fassung}] Ratsuchende: Zeile in ihrer Sprache`, !!zr && zr.textContent.includes(I18N[fassung].ar['kw.schreiben.h']));
    if (zr) { zr.click(); await warte(200); }
    const pre = [...R.d.querySelectorAll('#kbSeite pre')].map((x) => x.textContent);
    check(`[wg-widerspruch] [${fassung}] Ratsuchende: Widerspruch wörtlich auf Deutsch, drucken/teilen möglich`, pre.includes(WID) && !R.$('kbDruck').hidden, pre);
    check(`[wg-widerspruch] [${fassung}] keine Skriptfehler bei Ratsuchenden`, R.errors.length === 0, R.errors);
    R.w.close();
  }
  check('[wg-widerspruch] Prüfung: nur bekannte Arten, je Art einmal, Text begrenzt', !!W.schreibenOk({ v: 1, e: [{ art: 'bs', text: 'x', datum: '2026-12-13' }] }) && !W.schreibenOk({ v: 1, e: [{ art: 'xx', text: 'x' }] }) &&
    !W.schreibenOk({ v: 1, e: [{ art: 'bs', text: 'x' }, { art: 'bs', text: 'y' }] }) && !W.schreibenOk({ v: 1, e: [{ art: 'bs', text: 'x'.repeat(20001) }] }) && !W.schreibenOk({ v: 1, e: [{ art: 'bs', text: 'a‮b' }] }) && !W.schreibenOk({ v: 1, e: [{ art: 'bs', text: '' }] }));

  // ================= 3. Fremde und kaputte Inhalte (neuer Weg) =================
  {
    const ok = { s: 1, typ: 'vorgang', name: 'X', daten: { 'lotse.state': JSON.stringify({ s: { adults: 1 } }) } };
    const mit = (o) => Object.assign(JSON.parse(JSON.stringify(ok)), o);
    check('[wg-rs-boese] von nur „rs“', !!W.pruefen(mit({ von: 'rs' })) && !W.pruefen(mit({ von: 'beratung' })) && !W.pruefen(mit({ von: 1 })));
    check('[wg-rs-boese] l nur bekannte Sprachen', !!W.pruefen(mit({ l: 'fa-AF' })) && !W.pruefen(mit({ l: 'xx' })) && !W.pruefen(mit({ l: '__proto__' })));
    check('[wg-rs-boese] von/l beim Blatt verboten', !W.pruefen({ s: 1, typ: 'auswahl', von: 'rs', blatt: {} }));
    check('[wg-rs-boese] lotse.herkunft und Beratungs-Haken werden nicht angenommen', !W.pruefen(mit({ daten: { 'lotse.herkunft': '{}' } })) && !W.pruefen(mit({ daten: { 'lotse.beratung-haken': '{}' } })));
    const ant = (j) => W.pruefen(mit({ daten: { 'lotse.antraege': JSON.stringify(j) } }));
    const viele = {}; for (let i = 0; i < 81; i++) viele['l' + i] = {};
    check('[wg-rs-boese] Meine Anträge: nur { v: 1, a: { … } }', !!ant({ v: 1, a: { wohngeld: { s: 'ab' } } }) && !ant({ v: 2, a: {} }) && !ant({ v: 1, a: [] }) && !ant({ v: 1, a: { x: 1 } }) && !ant({ v: 1, a: viele }) && !ant({ v: 1, a: {}, b: 1 }));
    const fr = W.fremdStellen({ typ: 'vorgang', name: 'Отчёт', daten: { 'lotse.state': JSON.stringify({ s: { a: 'x' }, p: { name: 'Ölçek Şahin', ort: 'Київ' } }), 'lotse.fristliste': JSON.stringify({ v: 1, e: [{ titel: 'abc' }, { titel: 'ملاحظة', notiz: 'ملاحظة' }] }) } });
    check('[wg-rs-boese] fremde Schrift: Kyrillisch und Arabisch erkannt, Türkisch (lateinisch) nicht, Frist mit zwei fremden Texten zählt einmal',
      JSON.stringify(fr) === JSON.stringify([{ id: 'name', n: 1 }, { id: 'p', n: 1 }, { id: 'fristliste', n: 1 }]), fr);
    check('[wg-rs-boese] Richtungszeichen werden aus Namen entfernt', W.ohneRichtung('A⁧B‎C⁩') === 'ABC');
    // Herkunft mit fremden Werten: unbekannte Stellen und unsinnige Zahlen werden ignoriert, kein HTML
    const A = app('voll', { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.herkunft': JSON.stringify({ v: 1, von: 'rs', l: '<b>x</b>', datum: '2026-12-13', fremd: [{ id: '__proto__', n: 1 }, { id: 'p', n: 1e9 }, { id: 'fristliste', n: 2 }, { id: '<img>', n: 1 }] }) });
    await warte(400); await lizenzEinlesen(A.w, TL.gueltig); A.$('beratungBtn').click(); zuOrdner(A); await warte(300); // Hinweis „von Ratsuchenden“ nur im Beratungsmodus
    const hk = A.$('kwHerkunft');
    check('[wg-rs-boese] Herkunft: nur bekannte Stellen mit gültiger Anzahl, keine Sprache bei unbekanntem Code, kein HTML', !hk.hidden && !hk.querySelector('img') && !hk.innerHTML.includes('<b>x') && !A.$('kwHerkunftFremdSprache') && hk.textContent.includes(I18N.voll.de['kw.ft.fristliste'].replace('{n}', '2')) && !hk.textContent.includes(I18N.voll.de['kw.ft.p']), hk.textContent);
    // Name mit HTML und Richtungszeichen beim Empfang
    const code = W.codeVorschlag();
    check('[wg-rs-boese] Name mit Richtungs-Umkehr U+202E wird schon bei der Prüfung abgelehnt', !W.pruefen(mit({ name: 'A‮B' })));
    const datei2 = W.datei(await W.packen(mit({ von: 'rs', name: '<i>A⁧B</i>' }), code));
    imp(A); dateiWaehlen(A.w, A.$('kwDateiEin'), datei2); await bis(() => A.$('kwImpPin'));
    A.$('kwImpPin').value = code; fire(A.w, A.$('kwImpPin').form, 'submit'); await bis(() => A.$('kwImpSpeichern'));
    A.$('kwImpSpeichern').click(); await bis(() => A.$('kwImpOk'));
    check('[wg-rs-boese] HTML im Namen nur als Text, Richtungszeichen entfernt', !A.$('kwImpOk').querySelector('i') && A.$('kwImpOk').textContent.includes('<i>AB</i>'), A.$('kwImpOk').textContent);
    check('[wg-rs-boese] keine Skriptfehler', A.errors.length === 0, A.errors);
    A.w.close();
  }
  function imp(A) { A.$('kwImport').open = true; }

  console.log(fails ? `\n${fails} Fehler` : '\n[weitergabe-rueckweg] alle Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
