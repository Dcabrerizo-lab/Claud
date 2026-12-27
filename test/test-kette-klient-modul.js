// [klient-modul] Klient-Blatt, Weitergabe und Gesprächsansicht (src/klient.js) für sich allein in einer kleinen Seite (JSDOM, ohne die ganze App):
// Auswahl, Vorgang wechseln, PIN-Antworten, Haken „Name und Anschrift“/„Widersprüche“, spätes Ergebnis nach einer Änderung, QR zu groß,
// fehlende Seitenteile, empfangenes Blatt als PDF, nichts ohne Beratungsmodus weitergeben, zwei Spalten gleich aufgeklappt.
// Weitergabe und App sind Platzhalter mit aufgezeichneten Aufrufen; das Zusammenspiel mit der echten App prüfen test-kette-klient.js,
// test-kette-bild-klient.js und test-weitergabe-*.js. Qualitätstor Punkt 3, Vollerhebung 19.12.2026 (Issue #390).
// Aufruf: node test/test-kette-klient-modul.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const QUELLE = fs.readFileSync(path.join(__dirname, '..', 'src', 'klient.js'), 'utf8');
let n = 0, fehler = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER [klient-modul] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 500) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
const SEITE = `<button id="kbOpen" hidden></button><details id="kwAus"><summary>x</summary><div id="kwAusBox"></div></details>
<section id="klientBlatt" hidden><h2 id="h-kb"></h2><p data-t="kb.intro"></p><div id="kbWahl"></div><p id="kbDs"></p><p id="kbS2"></p><div id="kbVorschauKopf"><button id="kbVorschau"></button></div>
<div id="kbSeite"></div><button id="kbDruck"></button><button id="kbTeilen"></button><p id="kbWegBlatt"></p><p id="kbMsg"></p><div id="kwBox"></div></section>`;
const heute = () => { const h = new Date(), z = (x) => String(x).padStart(2, '0'); return h.getFullYear() + '-' + z(h.getMonth() + 1) + '-' + z(h.getDate()); }; // testguete: ok die App schreibt bewusst den heutigen Tag, verglichen wird genau damit
const INHALT = () => ({ hilfen: [{ id: 'wg', name: 'Wohngeld', lvl: 'möglich', betrag: '–', stelle: 'Amt', schritt: 'Antrag' }], unterlagen: [{ id: 'wg', name: 'Wohngeld', items: ['Mietvertrag'] }], fristen: [{ id: 'f1', text: 'Frist 1' }], briefe: [{ id: 'b1', name: 'Brief', text: 'Text' }] });

function seite(opt) {
  const o = Object.assign({ beratung: true, lang: 'de', inhalt: INHALT(), teile: [{ id: 'check', ok: true, n: 0 }, { id: 'p', ok: true, n: 0 }, { id: 'schreiben', ok: true, n: 2 }], daten: { 'lotse.state': '{}' },
    vg: [{ id: 'a', name: 'Anna', aktiv: true }, { id: 'b', name: 'Bea' }, { id: 'c', name: '', gesperrt: true }] }, opt);
  const dom = new JSDOM('<!doctype html><body>' + SEITE + '</body>', { runScripts: 'outside-only', pretendToBeVisual: true }), w = dom.window, d = w.document;
  const fehl = []; w.addEventListener('error', (e) => { fehl.push(e.message); e.preventDefault(); });
  dom.virtualConsole.removeAllListeners('jsdomError'); dom.virtualConsole.on('jsdomError', (e) => fehl.push(e.message));
  const log = { packen: [], probe: 0, passt: [], blatt: [], daten: [], fokus: [], datei: [], code: 0 };
  const echt = w.HTMLElement.prototype.focus; w.HTMLElement.prototype.focus = function (x) { log.fokus.push([this.id, x && x.preventScroll]); return echt.call(this); };
  let sp = null;
  if (!o.ohneW) w.eval('globalThis').Weitergabe = { // Platzhalter: Aufrufe aufzeichnen, Antworten steuerbar
    codeVorschlag: () => 'CODE-' + (++log.code), vorgangBauen: (x, wahl, m) => (o.leer ? null : { s: 1, typ: 'vorgang', wahl: JSON.parse(JSON.stringify(wahl)), ...m }),
    vorgangTeile: () => o.teile, aufenthaltImCheck: () => false, teilAn: (id, w) => (id === 'pruefung' ? !!w && w.pruefung === true : !w || w[id] !== false), packen: (i, pin) => { log.packen.push([i, pin]); return o.packen ? o.packen() : Promise.resolve('GEPACKT'); },
    qrSvg: () => (o.keinSvg ? null : d.createElement('svg')), packenProbe: () => { log.probe++; return o.probe ? o.probe() : Promise.resolve('P'); }, qrMatrix: () => (o.gross ? null : [1]),
    qrPasst: (i) => { log.passt.push(i); return o.qrPasst ? o.qrPasst() : Promise.resolve(!o.gross); }, datei: (c) => 'DATEI:' + c
  };
  const ctx = { t: (k, p) => (sp || o.lang) + ':' + k + (p ? JSON.stringify(p) : ''), lang: () => o.lang, sprachen: () => [{ code: 'de', name: 'Deutsch' }, { code: 'tr', name: 'Türkçe' }, { code: 'ar', name: 'Arabisch' }],
    inSprache: (l, ein, f) => { const v = sp; sp = l; try { return f(); } finally { sp = v; } }, inhalt: (x) => { log.inhalt = x; return o.inhalt; }, beratung: () => o.beratung, vorgaenge: () => o.vg,
    daten: (id) => { log.daten.push(id); return { von: id }; }, oeffneGesperrt: (id, p) => o.pin(id, p), vorgangDaten: () => o.daten, datum: (x) => 'D' + (typeof x === 'string' ? x : ''), rtl: (l) => l === 'ar',
    native: () => true, nativDatei: (name, inhalt) => { log.datei.push([name, inhalt]); }, druckArt: () => 'teilen', pdf: (s) => { log.pdf = s; }, blatt: (an) => log.blatt.push(an) };
  w.eval(QUELLE.replace(/^if \(typeof module.*$/m, ''));
  if (o.liz !== undefined) w.SoloProfi = { nummer: () => o.liz };
  const K = w.Klient; if (!o.ohneInit) K.init(ctx);
  const $ = (id) => d.getElementById(id);
  const klick = (id) => $(id).dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const aendern = (e, v) => { if (typeof v === 'boolean') e.checked = v; else e.value = v; e.dispatchEvent(new w.Event('change', { bubbles: true })); };
  return { w, d, o, log, K, $, klick, aendern, fehl, ctx };
}
const fest = () => { let ja, nein; const p = new Promise((a, b) => { ja = a; nein = b; }); return { p, ja, nein }; };
const wert = async (p) => { try { return await p; } catch (e) { return 'Ausnahme ' + (e && e.message); } };

(async () => {
  // ---------- 1. Öffnen, Schließen, Sichtbarkeit ----------
  {
    const s = seite({ beratung: false }); s.K.oeffnen();
    ck('ohne Beratungsmodus: Zusammenstellen öffnet nicht', !s.K.offen() && s.$('klientBlatt').hidden);
    s.o.beratung = true; s.K.sichtbar();
    ck('ohne Ergebnis: Knopf unsichtbar', s.$('kbOpen').hidden); s.K.sichtbar(true); ck('mit Ergebnis: Knopf sichtbar', !s.$('kbOpen').hidden);
    s.K.oeffnen();
    ck('geöffnet: Blatt sichtbar, Überschrift fokussiert ohne Sprung', s.K.offen() && !s.$('klientBlatt').hidden && s.log.fokus.some((x) => x[0] === 'h-kb' && x[1] === true), s.log.fokus);
    const zu = () => s.$('kbSeite').classList.contains('kb-zu'); const v = [zu()]; s.klick('kbVorschau'); v.push(zu()); s.klick('kbVorschau'); v.push(zu());
    ck('Vorschau: zu, auf, wieder zu', v.join() === 'true,false,true', v);
    s.K.schliessen();
    ck('geschlossen: Zustand, Inhalte leer, Auswahl nicht versteckt', s.K.offen() === false && !s.$('kbWahl').hidden && s.$('kbSeite').textContent === '' && s.$('kbWahl').textContent === '' && s.$('kwBox').textContent === '' && s.log.blatt.join() === 'true,false');
    ck('keine Skriptfehler', !s.fehl.length, s.fehl);
  }
  {
    const s = seite({ ohneW: true }); const r = (() => { try { s.K.oeffnen(); return 'ok'; } catch (e) { return e.message; } })();
    ck('ohne Weitergabe-Modul: Blatt geht trotzdem, kein Weitergabe-Kasten', r === 'ok' && s.K.offen() && s.$('kwBox').hidden && !s.$('kwQrBtn') && !s.fehl.length, [r, s.fehl]);
  }
  // ---------- 2. Inhalt der Weitergabe: Name, Datum ----------
  {
    const s = seite(); s.K.oeffnen();
    const i = s.K.inhaltFuerWeitergabe();
    ck('Weitergabe: Name des geöffneten Vorgangs, heutiges Datum', i.name === 'Anna' && i.datum === heute(), [i.name, i.datum]);
    s.aendern(s.$('kbVorgang'), 'b');
    ck('anderer Vorgang gewählt: genau dessen Daten und Name', s.log.daten.join() === 'b' && s.log.inhalt && s.log.inhalt.von === 'b' && s.K.inhaltFuerWeitergabe().name === 'Bea', [s.log.daten, s.log.inhalt]);
    s.o.vg = [{ id: 'a', name: 'Geheim', aktiv: true, gesperrt: true }]; s.aendern; s.K.schliessen(); s.K.oeffnen();
    ck('gesperrter Vorgang: Name geht nicht mit', s.K.inhaltFuerWeitergabe().name === '');
    s.o.vg = []; ck('kein Vorgang: kein Name, kein Absturz', s.K.inhaltFuerWeitergabe().name === '' && s.K.rsInhalt().name === '');
  }
  // ---------- 3. Gesperrter Vorgang: PIN-Antworten ----------
  {
    const s = seite(); s.K.oeffnen(); const sel = () => s.$('kbVorgang');
    ck('PIN-Feld zuerst verborgen', sel().parentNode.querySelector('.kb-pin').hidden);
    for (const [was, antwort, soll] of [['falsch', () => Promise.reject({ falsch: true, warten: 0 }), 'kb.pinFalsch'], ['falsch, ab jetzt Wartezeit', () => Promise.reject({ falsch: true, warten: 30000 }), 'kb.pinFalsch'], ['Wartezeit', () => Promise.reject({ falsch: false, warten: 30000 }), 'vg.sperre.warten{"s":"30"}'], ['letzte Millisekunde', () => Promise.reject({ warten: 1 }), 'vg.sperre.warten{"s":"1"}'],
      ['Fehler ohne Angaben', () => Promise.reject({}), 'kb.pinFalsch'], ['leere Antwort', () => Promise.resolve(null), 'kb.pinFalsch'], ['unbrauchbare Antwort', () => Promise.resolve('text'), 'kb.pinFalsch']]) {
      s.o.pin = antwort; s.aendern(sel(), 'c'); s.$('kbPin').value = '1234'; s.klick('kbPinOk'); await warte(5);
      ck('PIN ' + was + ': passende Meldung, vorheriger Vorgang bleibt gewählt', s.$('kbVgMsg').textContent === 'de:' + soll && sel().value === 'a' && s.$('kbPin').value === '', [s.$('kbVgMsg').textContent, sel().value]);
    }
    s.o.pin = (id, p) => Promise.resolve({ von: id + p }); s.aendern(sel(), 'c'); s.$('kbPin').value = '1234'; s.klick('kbPinOk'); await warte(5);
    ck('richtige PIN: Angaben dieses Vorgangs, Name geht nicht mit', sel().value === 'c' && s.log.inhalt.von === 'c1234' && s.K.inhaltFuerWeitergabe().name === '', s.log.inhalt);
  }
  // ---------- 4. „Nichts vorhanden“ nur, wenn wirklich nichts da ist ----------
  for (const teil of ['hilfen', 'unterlagen', 'fristen', 'briefe', '']) {
    const leer = { hilfen: [], unterlagen: [], fristen: [], briefe: [] }; if (teil) leer[teil] = INHALT()[teil];
    const s = seite({ inhalt: leer }); s.K.oeffnen();
    ck('nur ' + (teil || 'nichts') + ' vorhanden: Hinweis „nichts“ ' + (teil ? 'fehlt' : 'steht da'), s.$('kbWahl').textContent.includes('kb.nichts') === !teil);
  }
  // ---------- 5. Ganzer Vorgang: Haken „Name und Anschrift“ und „Widersprüche“ ----------
  {
    const s = seite(); s.K.oeffnen(); s.aendern(s.$('kwModus-vorgang'), true);
    ck('Umschalten auf ganzen Vorgang: Fokus bleibt auf der Wahl, Werte stimmen', s.d.activeElement.id === 'kwModus-vorgang' && s.$('kwModus-vorgang').value === 'vorgang' && s.$('kwModus-blatt').value === 'blatt');
    ck('ganzer Vorgang: Blatt-Knöpfe und Blatt-Hinweis verborgen', s.$('kbWegBlatt').hidden && s.$('kbDruck').hidden);
    const P = () => s.$('kwV-p'), S = () => s.$('kwV-schreiben'), wahl = () => s.K.inhaltFuerWeitergabe().wahl;
    ck('zuerst alles angehakt, Hinweis verborgen', P().checked && S().checked && s.$('kwV-PS').hidden);
    s.aendern(P(), false);
    ck('Name ab → Widersprüche sichtbar ab und wirklich nicht dabei', !S().checked && wahl().schreiben === false && wahl().p === false && !s.$('kwV-PS').hidden, wahl());
    s.K.sprache();
    ck('neu gezeichnet: Haken bleiben ab', !P().checked && !S().checked && wahl().schreiben === false && !s.$('kwV-PS').hidden, wahl());
    s.aendern(S(), true); ck('Widersprüche an → Name wieder an', P().checked && wahl().p === true && wahl().schreiben === true, wahl());
    s.aendern(S(), false); ck('Widersprüche ab → Name bleibt an', P().checked && wahl().p === true && wahl().schreiben === false, wahl());
    s.aendern(P(), false); s.aendern(s.$('kwV-check'), false); ck('anderer Haken ändert beide nicht', !P().checked && !S().checked && wahl().check === false);
    s.aendern(S(), false); ck('Widersprüche bleiben ab → Name bleibt ab', !P().checked && wahl().p === false, wahl());
    s.o.teile = [{ id: 'p', ok: true, n: 0 }]; s.K.sprache(); s.aendern(P(), true);
    ck('ohne Widersprüche: Name umschalten geht ohne Fehler', wahl().p === true && !s.fehl.length, s.fehl);
  }
  {
    // Vorauswahl „Name ab“, während Widersprüche erst später dazukommen: beim Zeichnen sofort mit ab
    const s = seite({ teile: [{ id: 'p', ok: true, n: 0 }] }); s.K.oeffnen(); s.aendern(s.$('kwModus-vorgang'), true); s.aendern(s.$('kwV-p'), false);
    s.o.teile = [{ id: 'p', ok: true, n: 0 }, { id: 'schreiben', ok: true, n: 1 }]; s.K.sprache();
    ck('Widersprüche kommen dazu, Name ist ab: Haken ab und nicht dabei', !s.$('kwV-schreiben').checked && s.K.inhaltFuerWeitergabe().wahl.schreiben === false, s.K.inhaltFuerWeitergabe().wahl);
  }
  // ---------- 6. Weitergeben nur aus der geöffneten Zusammenstellung im Beratungsmodus ----------
  {
    const s = seite(); s.K.oeffnen();
    ck('QR-Code gezeigt', (await s.K.qrZeigen()) === true && !s.$('kwQr').hidden && s.log.packen.length === 1);
    ck('Datei geteilt', (await s.K.dateiTeilen()) === 'app' && s.log.datei[0][1] === 'DATEI:GEPACKT');
    s.log.packen.length = 0; s.o.beratung = false;
    ck('Beratungsmodus aus: nichts gepackt, klare Meldung', (await wert(s.K.dateiTeilen())) === false && !s.log.packen.length && s.$('kwMsg').textContent.includes('kw.f.technik'), s.$('kwMsg').textContent);
    s.o.beratung = true; s.K.schliessen();
    ck('geschlossen: nichts gepackt', (await wert(s.K.dateiTeilen())) === false && !s.log.packen.length);
    s.K.zeigen({ l: 'de', titel: { art: 'h', k: 'T' }, kopf: { art: 'p', k: 'K' }, abschnitte: [{ teil: 'hilfen', h: { art: 'h', k: 'H' }, zeilen: [] }] });
    ck('empfangenes Blatt: nicht weitergeben, Kasten leer', (await wert(s.K.dateiTeilen())) === false && !s.log.packen.length && s.$('kwBox').textContent === '' && s.$('kwBox').hidden);
    const p0 = s.log.probe; ck('empfangenes Blatt: keine QR-Probe', (await wert(s.K.qrPruefen())) === null && s.log.probe === p0);
  }
  {
    // spätes Ergebnis und später Fehler nach einer Änderung: immer false, keine Meldung
    for (const art of ['qrZeigen', 'dateiTeilen']) for (const gut of [true, false]) {
      const s = seite(); s.K.oeffnen(); const f = fest(); s.o.packen = () => f.p; const r = s.K[art]();
      s.aendern(s.$('kbDaneben') || s.$('kbSprache'), s.$('kbDaneben') ? false : 'tr'); if (gut) f.ja('X'); else f.nein({ art: 'zuGross' });
      ck(art + ', Auswahl inzwischen geändert (' + (gut ? 'fertig' : 'Fehler') + '): false, nichts gezeigt', (await wert(r)) === false && s.$('kwMsg').textContent === '' && s.$('kwQr').hidden && !s.log.datei.length, s.$('kwMsg').textContent);
    }
  }
  // ---------- 7. QR-Probe: gebündelt, zu groß, leer, fehlende Seitenteile ----------
  {
    const s = seite(); s.K.oeffnen(); for (let i = 0; i < 5; i++) s.aendern(s.$('kbDaneben'), i % 2 === 0); await warte(260);
    ck('fünf schnelle Änderungen: eine Probe', s.log.probe === 1, s.log.probe);
    s.o.gross = true; await s.K.qrPruefen(); const q = s.$('kwQrBtn');
    ck('zu groß: Datei zuerst, Hinweis', q.parentNode.firstChild.id === 'kwDateiBtn' && !s.$('kwQrHinweis').hidden);
    for (const c of s.$('kbWahl').querySelectorAll('input[data-kb]')) s.aendern(c, false);
    ck('nichts gewählt: kein „zu groß“-Hinweis, QR wieder zuerst', (await s.K.qrPruefen()) === null && s.$('kwQrHinweis').hidden && q.parentNode.firstChild === q);
    ck('nichts gewählt: QR-Code sagt „leer“', (await s.K.qrZeigen()) === false && s.$('kwMsg').textContent.includes('kb.leer'));
    s.K.schliessen(); const p0 = s.log.probe; ck('geschlossen: keine Probe', (await wert(s.K.qrPruefen())) === null && s.log.probe === p0);
    for (const id of ['kwQrBtn', 'kwDateiBtn', 'kwQrHinweis']) {
      s.K.oeffnen(); s.$(id).remove(); const vor = s.log.probe, r = await wert(s.K.qrPruefen());
      ck('Seitenteil ' + id + ' fehlt: kein Absturz', id === 'kwQrBtn' ? r === null && s.log.probe === vor : r === false || r === true, r); s.K.schliessen();
    }
  }
  // ---------- 8. Empfangenes Blatt ansehen; PDF ohne Schrift von rechts nach links ----------
  {
    const s = seite({ beratung: false });
    ck('unbrauchbares Blatt: false', s.K.zeigen(null) === false && s.K.zeigen({}) === false && !s.K.offen());
    const doc = { l: 'ar', rtl: true, titel: { art: 'h', k: 'AR-Titel', de: 'Titel' }, kopf: { art: 'p', k: 'AR-Kopf', de: 'Kopf' },
      abschnitte: [{ teil: 'hilfen', h: { art: 'h', k: 'AR-H', de: 'Hilfen' }, zeilen: [{ art: 'h3', k: 'AR-N', de: 'Name' }, { art: 'li', k: 'AR-ohne' }, { art: 'li', k: 'AR-L', de: 'Punkt' }] }, { teil: 'briefe', h: { art: 'h', k: 'AR-B' }, zeilen: [{ art: 'pre', k: 'Deutscher Brief' }] }] };
    ck('empfangenes Blatt: gezeigt, App umgeschaltet, Überschrift fokussiert ohne Sprung', s.K.zeigen(doc) === true && s.log.blatt.join() === 'true' && s.log.fokus.some((x) => x[0] === 'h-kb' && x[1] === true) && s.$('kbWahl').hidden, s.log);
    const b = s.K.pdfSeiten()[0].blocks.map((x) => x.t + '=' + x.text).join('|');
    ck('PDF arabisch: nur Deutsch, nur passende Zeilen', b === 'h=Titel|p=Kopf|h=Hilfen|h=Name|li=Punkt|h=|pre=Deutscher Brief', b);
    const b2 = (s.K.zeigen({ ...doc, titel: { art: 'h', k: 'AR' }, kopf: { art: 'p', k: 'AR' } }), s.K.pdfSeiten()[0].blocks.slice(0, 2).map((x) => x.t + '=' + x.text).join('|'));
    ck('PDF arabisch ohne deutschen Titel: neutraler Titel', b2 === 'h=SoLo|p=', b2);
  }
  {
    const s = seite(); s.K.oeffnen(); s.$('kbWahl').appendChild(s.d.createElement('i')); s.K.zeigen({ l: 'de', titel: { art: 'h', k: 'T' }, kopf: { art: 'p', k: 'K' }, abschnitte: [] });
    ck('empfangenes Blatt über offener Auswahl: Auswahl leer', s.$('kbWahl').childNodes.length === 0);
  }
  for (const liz of [undefined, 'L-7']) {
    const s = seite({ liz, lang: 'tr' }); s.K.oeffnen(); const k = s.K.dokument().kopf, b = s.K.pdfSeiten()[0].blocks;
    ck('Kopf zweisprachig ' + (liz ? 'mit' : 'ohne') + ' Lizenz', k.k.includes('kb.d.lizenz') === !!liz && k.de.includes('kb.d.lizenz') === !!liz, k);
    ck('PDF zweisprachig: deutsche Zeile klein darunter', b[0].text === 'tr:kb.d.titel' && b[1].t === 'small' && b[1].text === 'DE: de:kb.d.titel' && b.filter((x) => x.t === 'h3').length === 0, b.slice(0, 3));
  }
  // ---------- 9. „An meine Beratungsstelle geben“ ----------
  const aus = async (opt) => { const s = seite(Object.assign({ beratung: false }, opt)); s.$('kwAus').open = true; s.K.rsNeu(); return s; };
  {
    const s = await aus();
    ck('Kasten: Name des Vorgangs, Hinweis und QR zuerst verborgen', s.$('kwAusBox').querySelector('.kw-aus-vg').textContent.includes('Anna') && s.$('kwAusZuViel').hidden && s.$('kwAusQr').hidden);
    ck('Datum und Name', s.K.rsInhalt().datum === heute() && s.K.rsInhalt().name === 'Anna', s.K.rsInhalt());
    for (let i = 0; i < 4; i++) s.aendern(s.$('kwAusT-check'), i % 2 === 0); await warte(220);
    ck('schnelle Änderungen: eine Prüfung', s.log.passt.length === 1, s.log.passt.length);
    ck('QR gezeigt: true, Überschrift in den Blick geholt', (await s.K.rsQr()) === true && !s.$('kwAusQr').hidden && s.log.fokus.some((x) => x[0] === 'kwAusQrH' && x[1] === false), s.log.fokus);
    s.klick('kwAusFertig'); ck('Fertig: QR wieder weg', s.$('kwAusQr').hidden && s.$('kwAusQr').textContent === '' && s.d.activeElement.id === 'kwAusQrBtn');
    const q = s.$('kwAusQrBtn'); s.o.gross = true; await s.K.rsPruefen();
    ck('zu groß: Datei zuerst, Hinweis', q.parentNode.firstChild.id === 'kwAusDateiBtn' && !s.$('kwAusZuViel').hidden && q.className === 'btn ghost');
    s.o.gross = false; await s.K.rsPruefen(); ck('passt wieder: QR zuerst', q.parentNode.firstChild === q && s.$('kwAusZuViel').hidden && q.className === 'btn');
    // zwei Prüfungen gleichzeitig unterwegs: die ältere Antwort zählt nicht
    const f1 = fest(), f2 = fest(), reihe = [f1, f2]; s.o.qrPasst = () => reihe.shift().p;
    const r1 = s.K.rsPruefen(); await warte(180); const r2 = s.K.rsPruefen(); await warte(180); f2.ja(false); await warte(5); f1.ja(true); await warte(5);
    ck('ältere Prüfung antwortet später: Ergebnis der neuesten bleibt, beide warten nicht ewig', !s.$('kwAusZuViel').hidden && (await r1) === false && (await r2) === false); s.o.qrPasst = null;
    s.o.leer = true; s.K.rsPruefen(); await warte(180);
    ck('nichts ausgewählt: QR gesperrt, aber kein „zu groß“', q.getAttribute('aria-disabled') === 'true' && q.className === 'btn' && s.$('kwAusZuViel').hidden && q.parentNode.firstChild === q, q.className);
    ck('nichts ausgewählt: eigene Meldung', (await s.K.rsQr()) === false && s.$('kwAusMsg').textContent.includes('kw.imp.nichts'), s.$('kwAusMsg').textContent); s.o.leer = false;
    for (const [e, soll] of [[{ art: 'zuGross' }, 'kw.f.zuGross'], [{ art: 'schema' }, 'kw.f.schema'], [{ art: 'fremd' }, 'kw.f.technik'], [undefined, 'kw.f.technik'], [{}, 'kw.f.technik']]) {
      s.o.packen = () => Promise.reject(e); const r = [await wert(s.K.rsQr()), await wert(s.K.rsDatei())];
      ck('Fehler ' + JSON.stringify(e) + ': ' + soll, r.join() === 'false,false' && s.$('kwAusMsg').textContent === 'de:' + soll, [r, s.$('kwAusMsg').textContent]);
    }
    for (const art of ['rsQr', 'rsDatei']) for (const gut of [true, false]) {
      const f = fest(); s.o.packen = () => f.p; s.log.datei.length = 0; const r = s.K[art](); s.klick('kwAusCodeNeu'); if (gut) f.ja('X'); else f.nein({ art: 'schema' });
      ck(art + ', Code inzwischen neu (' + (gut ? 'fertig' : 'Fehler') + '): false, nichts gezeigt', (await wert(r)) === false && s.$('kwAusQr').hidden && s.$('kwAusMsg').textContent === '' && !s.log.datei.length, s.$('kwAusMsg').textContent);
    }
    s.o.packen = null; s.$('kwAusQr').remove(); ck('QR-Feld fehlt: false', (await wert(s.K.rsQr())) === false);
    for (const id of ['kwAusQrBtn', 'kwAusDateiBtn', 'kwAusZuViel']) { s.K.rsNeu(); s.$(id).remove(); ck('Seitenteil ' + id + ' fehlt: Prüfung antwortet trotzdem', (await Promise.race([wert(s.K.rsPruefen()), warte(400).then(() => 'offen')])) === true); }
    ck('keine Skriptfehler', !s.fehl.length, s.fehl);
    s.log.packen.length = 0; s.o.beratung = true;
    ck('im Beratungsmodus: nichts gepackt', (await wert(s.K.rsQr())) === false && !s.log.packen.length); s.K.rsNeu();
    ck('… Kasten verborgen, zugeklappt, leer', s.$('kwAus').hidden && !s.$('kwAus').open && s.$('kwAusBox').textContent === '');
  }
  {
    let s = await aus({ vg: [{ id: 'a', name: 'Geheim', aktiv: true, gesperrt: true }] });
    ck('gesperrter Vorgang: Kasten verborgen, Name nicht dabei', s.$('kwAus').hidden && s.K.rsInhalt().name === '');
    s = await aus({ teile: [] }); ck('nichts gespeichert: Kasten verborgen', s.$('kwAus').hidden);
    s = await aus({ vg: [{ id: 'a', name: '', aktiv: true }] }); ck('ohne Namen: keine Namenszeile', !s.$('kwAus').hidden && !s.$('kwAusBox').querySelector('.kw-aus-vg'));
    s = await aus({ vg: [] }); ck('kein Vorgang gemeldet: kein Absturz, keine Namenszeile', !s.$('kwAusBox').querySelector('.kw-aus-vg') && !s.fehl.length, s.fehl);
    for (const id of ['kwAusBox', 'kwAus']) { s = seite({ beratung: false }); if (id === 'kwAusBox') s.$(id).remove(); else { const b = s.$('kwAusBox'); s.d.body.appendChild(b); s.$(id).remove(); } const r = (() => { try { s.K.rsNeu(); return 'ok'; } catch (e) { return e.message; } })(); ck('Seitenteil ' + id + ' fehlt: kein Absturz', r === 'ok', r); }
  }
  // ---------- 10. App-Cache: Zählung und Voraussetzungen ----------
  {
    const s = seite(); let gelesen = 0; const lesen = async () => { gelesen++; return { files: ['a.solo', 'b.pdf'] }; };
    ck('Cache: gesperrte Datei zählt nicht', (await s.K.cacheAufraeumen({ readdir: lesen, deleteFile: async (x) => { if (x.path === 'a.solo') throw new Error('gesperrt'); } })) === 1); gelesen = 0;
    ck('ohne Löschfunktion: gar nicht erst lesen', (await s.K.cacheAufraeumen({ readdir: lesen })) === 0 && (await s.K.fotosAufraeumen({ readdir: lesen })) === 0 && gelesen === 0, gelesen);
  }
  // ---------- 11. Gesprächsansicht ----------
  {
    const s = seite(), G = s.w.Gespraech, auf = []; let an = true;
    const bau = (html) => { const b = s.d.createElement('div'); b.innerHTML = html; s.d.body.appendChild(b); return b; };
    const box0 = bau('<p>x</p>');
    ck('vor dem Start: false', G.zeigen(box0, () => {}) === false);
    G.init({ t: (k) => k, de: (k) => 'de:' + k, lang: () => 'tr', rtl: () => false, an: () => an, nachOeffnen: (d) => auf.push(d.id) });
    ck('ohne Behälter: false', G.zeigen(null, () => {}) === false); an = false; ck('ausgeschaltet: false', G.zeigen(box0, () => {}) === false); an = true;
    ck('deutsche Seite leer oder App-Seite leer: false, unverändert', G.zeigen(box0, () => {}) === false && G.zeigen(bau(''), (z) => { z.innerHTML = '<p>d</p>'; }) === false && box0.innerHTML === '<p>x</p>');
    const card = (x, o1, o2) => `<summary>${x ? 'Baslik' : 'Titel'}</summary><section><a href="#ziel">a</a><a href="#">b</a><a href="/w">c</a><details id="d1"${o1}><summary>s</summary>1</details><details id="d2"${o2}><summary>s</summary>2</details></section><p hidden>h</p><p>sichtbar</p>`;
    const b = bau(card(1, ' open', '')); auf.length = 0;
    ck('Ansicht an: true', G.zeigen(b, (z) => { z.innerHTML = card(0, '', ' open'); }) === true && b.classList.contains('zs-an'));
    const re = b.querySelectorAll('.zs-rechts'), de = [...b.querySelectorAll('.zs-rechts a')].map((a) => a.getAttribute('href'));
    ck('deutsche Seite: nur Sprungmarken bekommen die Vorsilbe', de.join() === '#zsde-ziel,#,/w', de);
    ck('Aufklapp-Stand rechts wie links, nur Geöffnetes nachgeladen', s.$('zsde-d1').open && !s.$('zsde-d2').open && auf.join() === 'zsde-d1', auf);
    ck('verborgene Karte: ganze Zeile verborgen, sichtbare nicht', [...b.querySelectorAll('.zs-zeile')].map((z) => z.hidden).join() === 'false,false,true,false' && re.length === 4);
    ck('Überschrift: Deutsch dahinter, wenn anders', b.querySelector('summary .zs-sum-de').textContent === 'Titel');
    const g = bau('<summary> Gleich&shy;er  Text </summary><p>x</p>'); G.zeigen(g, (z) => { z.innerHTML = '<summary>Gleicher Text</summary><p>y</p>'; });
    ck('Überschrift gleich: nicht doppelt', !g.querySelector('.zs-sum-de'));
    const l = bau('<summary>Baslik</summary><p>x</p>'); G.zeigen(l, (z) => { z.innerHTML = '<summary></summary><p>y</p>'; }); ck('deutsche Überschrift leer: nichts angehängt', !l.querySelector('.zs-sum-de'));
    const u = bau('<section><details open></details><details open></details></section>'); ck('verschieden viele Aufklapper je Seite: kein Absturz', (() => { try { return G.zeigen(u, (z) => { z.innerHTML = '<section><details></details></section>'; }); } catch (e) { return e.message; } })() === true && u.querySelector('.zs-rechts details').open);
    const ev = (d, offen) => { d.open = offen; d.dispatchEvent(new s.w.Event('toggle')); };
    await warte(10); auf.length = 0; ev(s.$('d2'), true);
    ck('links aufgeklappt: rechts folgt und lädt nach', s.$('zsde-d2').open && auf.join() === 'zsde-d2', auf); auf.length = 0; ev(s.$('zsde-d2'), false);
    ck('rechts zugeklappt: links folgt, nichts nachgeladen', !s.$('d2').open && auf.length === 0, auf);
    const fremd = bau('<details id="f1"></details><div class="zs-an"><details id="f2"></details></div>'); ev(s.$('f1'), true); ev(s.$('f2'), true); s.d.dispatchEvent(new s.w.Event('toggle')); s.$('d1').parentNode.dispatchEvent(new s.w.Event('toggle'));
    ck('Aufklappen außerhalb der Zeilen: kein Fehler', !!fremd && !s.fehl.length, s.fehl);
    G.init({ t: (k) => k, de: (k) => k, lang: () => 'tr', rtl: () => false, an: () => true }); const o = bau('<section><details open id="n1"></details></section>');
    const r = (() => { try { return G.zeigen(o, (z) => { z.innerHTML = '<section><details id="n1"></details></section>'; }); } catch (e) { return e.message; } })(); s.$('n1').open = false; ev(s.$('n1'), true);
    ck('ohne Nachlade-Funktion: kein Fehler', r === true && !s.fehl.length, [r, s.fehl]);
  }
  // ---------- Haken „Eingaben aus ‚Brief prüfen‘“: nur zusammen mit Name/Anschrift und Check, sichtbar in beide Richtungen ----------
  // Vollerhebung 22.12.2026 (Issue #427): sechs Überlebende. [kw-pruefung-haken]
  {
    const T = (...ids) => ids.map((id) => ({ id, ok: true, n: 0 })), auf = (teile) => { const s = seite({ teile }); s.K.oeffnen(); s.aendern(s.$('kwModus-vorgang'), true); const h = (id) => s.$('kwV-' + id); return { s, h, wahl: () => s.K.inhaltFuerWeitergabe().wahl, an: () => ['p', 'state', 'pruefung'].filter((id) => h(id) && h(id).checked).join() }; };
    const a = auf(T('state', 'p', 'pruefung'));
    ck('[kw-pruefung-haken] „Brief prüfen“ nicht vorgewählt', a.an() === 'p,state' && a.wahl().pruefung !== true, [a.an(), a.wahl()]);
    for (const id of ['p', 'state']) {
      a.s.aendern(a.h(id), false); ck('[kw-pruefung-haken] „' + id + '“ ab: bleibt ab, der andere bleibt an', a.an() === (id === 'p' ? 'state' : 'p') && a.wahl()[id] === false, [a.an(), a.wahl()]);
      a.s.aendern(a.h('pruefung'), true); ck('[kw-pruefung-haken] „Brief prüfen“ an: beide sichtbar und wirklich an', a.an() === 'p,state,pruefung' && a.wahl().p === true && a.wahl().state === true && a.wahl().pruefung === true, [a.an(), a.wahl()]);
      a.s.aendern(a.h(id), false); ck('[kw-pruefung-haken] „' + id + '“ wieder ab: „Brief prüfen“ sichtbar ab und nicht dabei', a.an() === (id === 'p' ? 'state' : 'p') && a.wahl().pruefung === false, [a.an(), a.wahl()]);
      a.s.aendern(a.h(id), true); ck('[kw-pruefung-haken] „' + id + '“ an: „Brief prüfen“ kommt nicht von selbst wieder', a.an() === 'p,state' && a.wahl().pruefung !== true, [a.an(), a.wahl()]);
    }
    for (const [fehlt, da] of [['state', 'p'], ['p', 'state']]) {
      const b = auf(T(da, 'pruefung')); b.s.aendern(b.h('pruefung'), true); b.s.aendern(b.h(da), false); b.s.aendern(b.h(da), true);
      ck('[kw-pruefung-haken] Teil „' + fehlt + '“ gibt es nicht: kein Fehler, Haken stimmen', !b.s.fehl.length && b.an() === da && b.wahl().pruefung === false && b.wahl()[da] === true, [b.s.fehl, b.an(), b.wahl()]);
    }
    const c = auf(T('state', 'p')); c.s.aendern(c.h('p'), false); c.s.aendern(c.h('state'), false); ck('[kw-pruefung-haken] ohne Teil „Brief prüfen“: kein Fehler', !c.s.fehl.length && c.an() === '', [c.s.fehl, c.an()]);
  }
  console.log((fehler ? 'FEHLER: ' : 'OK: ') + '[klient-modul] ' + (n - fehler) + ' von ' + n + ' Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
