// Prozessketten der ausgelieferten Start-Version (SoLo, UMFANG=start; „Eine App“, David 13.12.2026) [kette-start], Qualitätstor Punkt 1 und 2.
// Gebaute App (dist/solo-start.html) in JSDOM, nur Bedienung über die Oberfläche. Auftrag „Finde Fehler“: je Ablauf eingebaute Fehler und
// eine Gegenprobe ohne Fehler (es darf nichts erfunden werden). Rollen: privat (ohne Lizenz), Berater (Testlizenz nur im Speicher dieses
// Tests, test/profi-testlizenz.js), Weitergabe (Ratsuchende → Beratung).
//  [ks-foto]      A05 Brief als Foto einlesen: Texterkennung lädt nicht / Foto unscharf → verständliche Meldung, kein Wortsalat, Knopf wieder frei;
//                 Gegenprobe lesbares Foto → Absender erkannt → „Werte prüfen“ springt zu den gelesenen Werten → Rechnen erst nach Bestätigung.
//  [ks-einfach]   A22 Einfache Sprache und Kurzer Check: Ergebnis → Teilen (Teilen-Menü, Kopieren, Kopieren scheitert → Text zum Markieren)
//                 → Antragsmappe.
//  [ks-antraege]  A25 Antrag → Meine Anträge → abgeschickt → Untätigkeit (Wohngeld: 3 Monate, § 75 VwGO; vorher keine Warnung) →
//                 Sachstandsanfrage mit eigenem Namen und richtiger Leistung → Drucken oder teilen.
//  [ks-daten]     A24 Alles löschen (Rückfrage „Nein“ lässt alles, „Ja“ leert die App, auch nach dem Neuladen).
//  [ks-code]      A07 Teil: Weitergabe-Code ändern macht den alten QR-Code und den alten Code ungültig; „Fertig“ schließt den QR-Code.
//  [ks-frist]     A04 Teil: Frist merken mit Datumsfeldern (Datum des Briefs prüfen, fester Tag änderbar): gerechnet wird nur mit dem Feld.
//  [ks-fach]      Berater, „Alles auf einer Seite“: Wohnort aus der PLZ ändern (Mietstufe), „Bekommt schon“ Wohngeld/Kinderzuschlag,
//                 Netto-Helfer für die zweite Person, „Zum Ergebnis“, Empfänger im Anschreiben ändern und zurücksetzen, Hell/Dunkel.
// Aufruf: node test/test-kette-start.js
'use strict';
const K = require('./kette-hilfe.js');
const B = require('./kette-bescheid/briefe.js');
const TL = require('./profi-testlizenz.js');
const I18N = require('../dist/i18n-start.js');
const RULES = require('../src/rules.js');
const DE = I18N.de;
// Texte in Einfacher Sprache (src/lang/einfach/*.json): mit „Einfache Sprache“ an gelten sie vor den deutschen Standardtexten
const fs = require('fs'), path = require('path');
const ES_DIR = path.join(__dirname, '..', 'src', 'lang', 'einfach');
const ES = Object.assign({}, ...fs.readdirSync(ES_DIR).filter((f) => f.endsWith('.json') && !f.startsWith('_')).map((f) => require(path.join(ES_DIR, f))));
const tE = (k) => (ES[k] != null && ES[k] !== '=' ? ES[k] : DE[k]); // „=“: wie der Standardtext (scripts/build.js einfachSource)
const { ck, ende } = K.pruefer('kette-start');
const TAG = 864e5;
const tagIn = (n) => new Date(Date.now() + n * TAG).toISOString().slice(0, 10);
const deD = (iso) => { const [y, m, d] = iso.split('-'); return +d + '.' + +m + '.' + y; };
const sicht = (el) => !!el && !el.hidden && !el.closest('[hidden]');
const kl = (el) => { if (el) el.click(); };
// Seitenwechsel über den Verlauf kommt verzögert an (history.go): erst Startseite abwarten, dann Kachel tippen und die Ansicht abwarten
const zuStart = async (s) => { K.nav(s, 'start'); await K.bis(() => s.w.__solo.nav().ansicht === 'start' && !s.$('v-start').hidden, 3000); await K.warte(150); };
const oeffne = async (s, kachel, ansicht) => { await zuStart(s); s.$(kachel).click(); await K.bis(() => s.w.__solo.nav().ansicht === ansicht && !s.$('v-' + ansicht).hidden, 3000); await K.warte(30); };
let LIZ = null;
async function berater(mem, opt) {
  LIZ = LIZ || await TL.testLizenzen();
  const s = K.seite(mem, Object.assign({ fassung: 'start' }, opt || {}, { html: LIZ.html(K.roh('start')) }));
  await K.warte(80);
  if (!mem['lotse.profi']) await TL.lizenzEinlesen(s.w, LIZ.gueltig);
  K.nav(s, 'einst');
  if (s.$('beratungBtn').getAttribute('aria-checked') !== 'true') s.$('beratungBtn').click();
  await K.warte(30);
  return s;
}

// ---------- [ks-foto] A05 ----------
function ocrAttrappe(s, z) {
  // Texterkennung (Tesseract) und ihre Dateien nachgebaut: liefert z.text; z.fehler = lädt nicht; z.unscharf = kaum erkennbare Wörter
  s.w.Tesseract = { createWorker: () => (z.fehler ? Promise.reject(new Error('Texterkennung nicht geladen')) : Promise.resolve({
    recognize: () => Promise.resolve({ data: { text: z.text, words: z.unscharf ? [{ text: 'Jcbc', confidence: 20 }] : z.text.split(/\s+/).filter(Boolean).map((t) => ({ text: t, confidence: 95 })) } }),
    terminate: () => Promise.resolve() })) };
  s.w.fetch = () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new TextEncoder().encode('/*w*/return"string"==typeof t?t:t.data}/*e*/').buffer) });
  s.w.URL.createObjectURL = () => 'blob:test';
}
async function fotoWaehlen(s) {
  let gewaehlt = 0;
  s.$('elFile').click = () => { gewaehlt++; };
  s.$('elScan').click();
  Object.defineProperty(s.$('elFile'), 'files', { value: [new s.w.Blob(['jpeg'], { type: 'image/jpeg' })], configurable: true });
  K.fire(s, s.$('elFile'), 'change');
  return gewaehlt;
}
async function foto() {
  const JC = { regel: 1310, ae: 202.68, gm: 750, heiz: 100, eink: 472, kg: 518 };
  const z = { text: B.jc(JC), fehler: true };
  const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start' });
  ocrAttrappe(s, z);
  await K.warte(80);
  K.nav(s, 'start'); s.$('goBriefe').click(); await K.warte(30);
  // Fehler 1: Texterkennung lädt nicht (kein Netz)
  ck('[ks-foto] „Foto vom Brief wählen“ öffnet die Dateiauswahl (elFile)', (await fotoWaehlen(s)) === 1);
  await K.bis(() => s.$('elMsg').textContent === DE['el.fehler'], 8000);
  ck('[ks-foto] Fehler: Texterkennung lädt nicht → verständliche Meldung, Knopf wieder frei, keine Werte', s.$('elMsg').textContent === DE['el.fehler'] && !s.$('elScan').disabled && s.$('bs-b-regel').value === '' && !s.$('elZuWerten'), s.$('elMsg').textContent);
  // Fehler 2: unscharfes Foto (kaum Text) → kein Wortsalat
  z.fehler = false; z.unscharf = true;
  await fotoWaehlen(s);
  await K.bis(() => s.$('elMsg').textContent === DE['el.fehler'] && !s.$('elScan').disabled, 8000);
  ck('[ks-foto] Fehler: unscharfes Foto → Bitte um neues Foto, kein Absender geraten, keine Werte', s.$('elMsg').textContent === DE['el.fehler'] && !sicht(s.$('elJa')) && s.$('bs-b-regel').value === '', s.$('elMsg').textContent);
  // Gegenprobe: lesbares Foto
  z.unscharf = false;
  await fotoWaehlen(s);
  ck('[ks-foto] lesbares Foto: Absender vorgeschlagen („Stimmt das?“)', await K.bis(() => sicht(s.$('elJa')), 8000));
  s.$('elJa').click(); await K.warte(60);
  ck('[ks-foto] Werte aus dem Foto eingetragen (Regelbedarf, Mehrbedarf, Heizung, Einkommen, Kindergeld)', s.$('bs-b-regel').value === '1310' && s.$('bs-b-ae').value === '202.68' && s.$('bs-b-heiz').value === '100' && s.$('bs-b-eink').value === '472' && s.$('bs-b-kg').value === '518',
    ['regel', 'ae', 'heiz', 'eink', 'kg'].map((k) => s.$('bs-b-' + k).value));
  const zw = s.$('elZuWerten');
  ck('[ks-foto] Meldung mit Knopf „Werte prüfen“', !!zw && zw.textContent === DE['el.zuWerten'], s.$('elMsg').textContent);
  if (zw) { zw.click(); ck('[ks-foto] „Werte prüfen“ setzt den Fokus in die gelesenen Werte', !!s.d.activeElement && !!s.d.activeElement.closest('#bs-erk, #bs-form'), s.d.activeElement && (s.d.activeElement.id || s.d.activeElement.tagName)); }
  // Fehlerart „mit ungeprüften Foto-Werten rechnen“: Widerspruch erst nach „Werte stimmen“
  ck('[ks-foto] vor der Bestätigung: Hinweis „gelesene Werte prüfen“ sichtbar', sicht(s.$('bs-erk-unten')));
  s.$('bs-wid-mach').click(); await K.warte(30);
  ck('[ks-foto] Widerspruch vor der Bestätigung: kein Text, Bitte um Prüfung', s.$('bs-wid-text').hidden && /prüfen/.test(s.$('bs-frist').textContent), s.$('bs-frist').textContent);
  s.$('bs-erk-ok').click(); await K.warte(30);
  s.$('bs-wid-mach').click(); await K.warte(30);
  ck('[ks-foto] nach „Werte stimmen“: Widerspruch erstellt (fristwahrend, ohne Bewertung)', !s.$('bs-wid-text').hidden && /Widerspruch/.test(s.$('bs-wid-text').value) && s.$('bs-wid-text').value.includes('Die Begründung reiche ich nach.'), s.$('bs-wid-text').value.slice(0, 200));
  ck('[ks-foto] keine Skriptfehler', s.errors.length === 0, s.errors);
}

// ---------- [ks-einfach] A22 ----------
async function esAntworten(s, liste) {
  for (const a of liste) {
    const q = s.$('es-q');
    if (a.startsWith('#')) { s.$('es-in').value = a.slice(1); s.$('es-weiter').click(); }
    else if (a.startsWith('mz:') || a.startsWith('schon:')) {
      const attr = a.startsWith('mz:') ? 'data-mz' : 'data-schon', l = a.slice(a.indexOf(':') + 1).split(',').filter(Boolean);
      for (const m of l) s.d.querySelector('[' + attr + '="' + m + '"]').click();
      s.$(l.length ? 'es-weiter' : (attr === 'data-mz' ? 'es-keine' : 'es-nichts')).click();
    } else { const k = s.d.querySelector('[data-es="' + a + '"]'); if (!k) return 'Antwort fehlt: ' + a + ' bei „' + (q && q.textContent) + '“'; k.click(); }
    if (!(await K.bis(() => !q || !q.isConnected, 4000))) return 'hängt bei „' + (q && q.textContent) + '“ (' + a + ')';
  }
  return '';
}
const FALL_A = ['#1990', 'eltern', 'nein', 'werkstatt', '#250', 'ja', 'unter20', 'nein', 'ja', '80', 'mz:G', 'ja', '2', 'schon:', 'wenig', '#93047'];
async function einfach() {
  const mem = { 'lotse.ack': '1' };
  const s = K.seite(mem, { fassung: 'start' });
  await K.warte(80);
  K.nav(s, 'einst'); s.d.querySelector('#einstListe .zeile[data-seite="anzeige"]').click(); await K.warte(20);
  s.$('einfacheSpracheBtn').click(); await K.warte(60);
  ck('[ks-einfach] Einfache Sprache an (Einstellungen → Anzeige)', s.$('einfacheSpracheBtn').getAttribute('aria-checked') === 'true');
  K.nav(s, 'start'); s.$('goLeistungen').click(); await K.warte(30);
  s.$('einfachBtn').click(); await K.warte(60);
  ck('[ks-einfach] Kurzer Check: erste Frage Geburtsjahr', /geboren/.test(s.$('es-q').textContent), s.$('es-q').textContent);
  // eingebauter Fehler: ungültiges Geburtsjahr bleibt auf der Frage
  s.$('es-in').value = '19'; s.$('es-weiter').click(); await K.warte(30);
  ck('[ks-einfach] Fehler: ungültiges Geburtsjahr → Hinweis, gleiche Frage', !!s.$('es-warn') && !s.$('es-warn').hidden && s.$('es-warn').textContent.length > 10 && /geboren/.test(s.$('es-q').textContent), [s.$('es-warn') && s.$('es-warn').outerHTML.slice(0, 200), s.$('es-q').textContent]);
  const r = await esAntworten(s, FALL_A);
  ck('[ks-einfach] Kurzer Check am Stück durchlaufen', r === '', r);
  const karten = [...s.d.querySelectorAll('#einfach .es-karte')].map((c) => ({ n: c.querySelector('h3').textContent, k: c.className, g: (c.querySelector('.es-geld') || {}).textContent || '' }));
  const karte = (n) => karten.find((x) => x.n.includes(n));
  ck('[ks-einfach] Ergebnis: Grundsicherung „Gute Chance“', karte('Grundsicherung') && /\bja\b/.test(karte('Grundsicherung').k), karten);
  ck('[ks-einfach] Pflegegeld mit Betrag aus den Regeln (Pflegegrad 2)', karte('Pflegegeld') && karte('Pflegegeld').g.replace(/\D/g, '').startsWith(String(RULES.RULES.pflege.geld[2])), karte('Pflegegeld'));
  ck('[ks-einfach] Gegenprobe: kein Wohngeld und kein Jobcenter (wohnt bei den Eltern ohne Miete)', !karte('Wohngeld') && !karte('Jobcenter'), karten.map((x) => x.n));
  // Teilen: Teilen-Menü
  s.$('es-teilen').click(); await K.warte(30);
  const geteilt = s.aus.geteilt && s.aus.geteilt.text;
  ck('[ks-einfach] Teilen: Text mit Ergebnis und Hinweis „Schätzung“', !!geteilt && /^SoLo: /.test(geteilt) && geteilt.includes('Grundsicherung') && geteilt.includes(DE['es.erg.hinweis']), geteilt);
  // ohne Teilen-Menü: Kopieren klappt
  await K.warte(300);
  const s2 = K.seite(mem, { fassung: 'start', ohneTeilen: true, clip: 'ok' });
  await K.warte(80); K.nav(s2, 'start'); s2.$('goLeistungen').click(); await K.warte(60);
  ck('[ks-einfach] Neuladen: Ergebnis des Kurzen Checks bleibt', !!s2.$('es-teilen'));
  s2.$('es-teilen').click(); await K.warte(30);
  ck('[ks-einfach] ohne Teilen-Menü: kopiert, Meldung „Kopiert“, kein Textfeld', s2.aus.clip === geteilt && s2.$('es-msg').textContent === tE('es.kopiert') && s2.$('es-text').hidden, [s2.$('es-msg').textContent, s2.aus.clip && s2.aus.clip.slice(0, 40)]);
  // eingebauter Fehler: Kopieren scheitert → Text zum Markieren (kein falsches „Kopiert“)
  const s3 = K.seite(mem, { fassung: 'start', ohneTeilen: true, clip: 'fehler' });
  await K.warte(80); K.nav(s3, 'start'); s3.$('goLeistungen').click(); await K.warte(60);
  s3.$('es-teilen').click(); await K.warte(30);
  ck('[ks-einfach] Fehler: Kopieren scheitert → Meldung „von Hand kopieren“, Textfeld mit dem ganzen Text', s3.$('es-msg').textContent === tE('f.copyFail') && !s3.$('es-text').hidden && s3.$('es-text').value === geteilt, [s3.$('es-msg').textContent, s3.$('es-text').hidden, (() => { const a = s3.$('es-text').value || '', b = geteilt || ''; let i = 0; while (i < a.length && a[i] === b[i]) i++; return [a.length, b.length, a.slice(i - 20, i + 40), b.slice(i - 20, i + 40)]; })()]);
  // Antragsmappe aus dem Kurzen Check
  s3.$('es-mappe').click(); await K.warte(60);
  ck('[ks-einfach] „Briefe vorbereiten“ öffnet die Antragsmappe mit Grundsicherung', sicht(s3.$('mappe')) && /Grundsicherung/.test(K.sichtbar(s3.$('mappe'))), K.sichtbar(s3.$('mappe')).slice(0, 200));
  ck('[ks-einfach] keine Skriptfehler', s.errors.length + s2.errors.length + s3.errors.length === 0, s.errors.concat(s2.errors, s3.errors));
}

// ---------- [ks-antraege] A25 und [ks-daten] A24 ----------
// Leistungs-Check Frage für Frage (wie test/test-kette-check.js): allein, Lohn 1800 brutto / 1350 netto, Miete 800 + Heizung 100, Erlangen
const ANTW = [
  [/allein oder mit Partner/i, 'Allein'], [/Trifft etwas davon zu/i, 'NICHTS'], [/Kinder unter 18/i, '0+'],
  [/Jahr .*geboren/i, '1990'], [/Miete/i, '800'], [/Heizkosten/i, '100'], [/Postleitzahl/i, '91054'], [/welchem Ort/i, 'Erlangen (Stadt'],
  [/Einkommen im Monat/i, 'Lohn'], [/vor Abzügen/i, '1800'], [/auf dem Konto an/i, '1350'], [/Erspartes/i, '500'], [/bekommt|bekommen Sie/i, 'NICHTS']
];
async function checkSchritte(s) {
  const frage = () => (sicht(s.$('sfFrage')) ? s.$('sfFrage').textContent.trim() : null);
  const opts = () => [...s.d.querySelectorAll('#v-leistungen [data-i]')].filter(sicht);
  if (sicht(s.$('sfWegSchritt'))) { s.$('sfWegSchritt').click(); await K.warte(20); }
  for (let i = 0; i < 45; i++) {
    await K.warte(5);
    if (sicht(s.$('sfErgebnis'))) { s.$('sfErgebnis').click(); await K.warte(80); return 'ok'; }
    const q = frage(); if (!q) return sicht(s.$('ergebnis')) ? 'ok' : 'ende';
    const a = (ANTW.find((x) => x[0].test(q)) || [])[1];
    if (a === 'NICHTS' && sicht(s.$('sfNichts'))) { kl(s.$('sfNichts')); await K.warte(5); kl(s.$('sfWeiter')); }
    else if (a && /^\d\+$/.test(a) && sicht(s.$('sfPlus'))) { for (let k = 0; k < +a[0]; k++) kl(s.$('sfPlus')); kl(s.$('sfWeiter')); }
    else if (a && /^\d+$/.test(a) && sicht(s.$('sfIn'))) { K.tippe(s, 'sfIn', a); kl(s.$('sfWeiter')); }
    else if (a && opts().some((b) => b.textContent.includes(a))) { opts().find((b) => b.textContent.includes(a)).click(); await K.warte(300); if (sicht(s.$('sfWeiter')) && frage() === q) s.$('sfWeiter').click(); }
    else if (sicht(s.$('sfSkip'))) s.$('sfSkip').click();
    else if (sicht(s.$('sfWeiter'))) s.$('sfWeiter').click();
    await K.warte(300);
    if (sicht(s.$('sfWarn')) && frage() === q) { if (sicht(s.$('sfSkip'))) s.$('sfSkip').click(); else s.$('sfWeiter').click(); await K.warte(300); }
  }
  return 'haengt';
}
async function antraegeUndLoeschen() {
  const mem = { 'lotse.ack': '1' };
  const s = K.seite(mem, { fassung: 'start' });
  await K.warte(80);
  K.nav(s, 'start'); s.$('goLeistungen').click(); await K.warte(60);
  const r = await checkSchritte(s);
  ck('[ks-antraege] Leistungs-Check Frage für Frage bis zum Ergebnis', r === 'ok', r);
  const wg = s.d.querySelector('[data-antrag="wohngeld"]');
  ck('[ks-antraege] Ergebnis: Antrag Wohngeld vorbereiten möglich', !!wg);
  if (!wg) return;
  wg.click(); await K.warte(60);
  K.tippe(s, 'p-name', 'Maria Muster'); // Name in der Antragsmappe (Absender der Briefe)
  // Die App speichert Eingaben 300 ms nach dem Tippen (save() in src/app.js): auf das Speichern warten, nicht auf eine feste Zeit
  // (Fund 19.12.2026: auf einem schnellen Rechner war der Name bei „Alles löschen“ → „Nein“ noch nicht gespeichert, Test zufällig rot)
  const nameGespeichert = () => { try { return JSON.parse(mem['lotse.state']).p.name === s.$('p-name').value; } catch (e) { return false; } };
  for (let i = 0; i < 100 && !nameGespeichert(); i++) await K.warte(50);
  ck('[ks-antraege] Name aus der Antragsmappe ist gespeichert', nameGespeichert());
  s.$('mappeClose').click(); await K.warte(30);
  K.nav(s, 'ordner'); s.$('or-antraege').click(); await K.warte(30);
  const art =() => s.$('ant-wohngeld');
  const stand = async (wert, datum) => {
    if (!s.$('antS-wohngeld-' + wert)) art().querySelector('.ant-aendern-btn').click();
    const r = s.$('antS-wohngeld-' + wert); r.checked = true; K.fire(s, r, 'change');
    s.$('antDatum-wohngeld').value = datum;
    art().querySelector('form button[type="submit"]').click(); await K.warte(30);
  };
  ck('[ks-antraege] Meine Anträge: Wohngeld ausgewählt (vorbereitet erst, wenn ein Formular erzeugt ist)', !!art() && /Ausgewählt/.test(art().textContent));
  // Gegenprobe: vor 2 Monaten abgeschickt → noch keine Warnung (Wohngeld: 3 Monate, § 75 VwGO)
  const d2 = tagIn(-60);
  await stand('ab', d2);
  ck('[ks-antraege] Gegenprobe: vor 2 Monaten abgeschickt → keine Untätigkeits-Warnung', /Abgeschickt am/.test(art().textContent) && !art().querySelector('.ant-ut-jetzt'), art().textContent.slice(0, 300));
  // eingebauter Fall: vor 4 Monaten → Warnung, Paragraf der richtigen Gerichtsbarkeit
  const d4 = tagIn(-122);
  await stand('ab', d4);
  const utDet = art().querySelector('.ant-ut-det') ? art().querySelector('.ant-ut-det').textContent : '';
  ck('[ks-antraege] vor 4 Monaten abgeschickt → „Schon lange keine Antwort“, Verwaltungsgericht nach 3 Monaten (nicht Sozialgericht, 6 Monate)', !!art().querySelector('.ant-ut-jetzt') && /Verwaltungsgericht/.test(utDet) && /3 Monate nach dem Antrag/.test(utDet) && !/§\s88|Sozialgericht|6 Monate/.test(utDet), utDet);
  const bd = art().querySelector('.ant-brief'); bd.open = true; K.fire(s, bd, 'toggle'); await K.warte(30);
  const ta = s.$('antBrief-wohngeld');
  const bt = ta ? ta.value : '';
  ck('[ks-antraege] Sachstandsanfrage: eigener Name, richtige Leistung und Datum, Hinweis auf die Klage', /^Maria Muster/.test(bt) && new RegExp('Sachstandsanfrage zu meinem Antrag auf Wohngeld vom 0?' + deD(d4).replace(/\./g, '\\.0?')).test(bt) && /§\s75 VwGO/.test(bt) && !/Grundsicherungsgeld|Kinderzuschlag/.test(bt), bt.slice(0, 400));
  const aus0 = s.aus.druck + (s.aus.geteilt ? 1 : 0);
  K.knopf(bd, DE['ant.ms.aus'] || 'Drucken oder teilen').click(); await K.warte(60);
  ck('[ks-antraege] „Drucken oder teilen“ gibt den Brief aus', s.aus.druck + (s.aus.geteilt ? 1 : 0) > aus0);
  // [ks-daten] Alles löschen
  K.nav(s, 'einst'); s.d.querySelector('#einstListe .zeile[data-seite="sicher"]').click(); await K.warte(20);
  s.$('vgAlle').click(); s.$('loeschNein').click(); await K.warte(30);
  ck('[ks-daten] „Alles löschen“ → „Nein“: Angaben und Anträge bleiben', /Maria Muster/.test(JSON.stringify(mem)) && /wohngeld/.test(mem['lotse.antraege'] || ''));
  s.$('vgAlle').click(); s.$('loeschJa').click(); await K.warte(150);
  ck('[ks-daten] „Ja“: App leer (keine Angaben, Anträge, Namen), Meldung', !/Maria Muster/.test(JSON.stringify(mem)) && !/wohngeld/.test(mem['lotse.antraege'] || '') && s.$('loeschMsg').textContent === DE['l.okAlle'], Object.keys(mem));
  await K.warte(300);
  const s2 = K.seite(mem, { fassung: 'start' });
  await K.warte(80); K.nav(s2, 'ordner'); s2.$('or-antraege').click(); await K.warte(30);
  ck('[ks-daten] nach dem Neuladen: keine Anträge, keine Angaben', !s2.$('ant-wohngeld') && s2.$('miete').value === '' && s2.$('p-name').value === '');
  ck('[ks-antraege] keine Skriptfehler', s.errors.length + s2.errors.length === 0, s.errors.concat(s2.errors));
}

// ---------- [ks-code] Weitergabe-Code ändern ----------
async function code() {
  const mem = { 'lotse.ack': '1' };
  const R = K.seite(mem, { fassung: 'start' });
  await K.warte(80);
  K.nav(R, 'start'); R.$('goLeistungen').click(); await K.warte(60); R.$('p3').click(); await K.warte(150);
  K.nav(R, 'ordner'); await K.warte(200);
  const det = R.$('kwAus'); det.open = true; K.fire(R, det, 'toggle');
  await K.bis(() => !!R.$('kwAusCode'), 3000);
  const c1 = R.$('kwAusCode').textContent;
  await R.w.Klient.rsPruefen();
  R.$('kwAusQrBtn').click();
  ck('[ks-code] QR-Code sichtbar mit Knopf „Fertig“', await K.bis(() => R.$('kwAusQr') && !R.$('kwAusQr').hidden && !!R.$('kwAusQr').querySelector('svg') && !!R.$('kwAusFertig')));
  // eingebauter Fehler: Code ändern, während der alte QR-Code noch zu sehen ist
  R.$('kwAusCodeNeu').click(); await K.warte(30);
  const c2 = R.$('kwAusCode').textContent;
  ck('[ks-code] „Neuen Code“: anderer Code, alter QR-Code weg (passt nicht mehr zum Code)', c2 !== c1 && /^.{4}-.{4}-.{4}$/.test(c2) && (!R.$('kwAusQr') || R.$('kwAusQr').hidden || !R.$('kwAusQr').querySelector('svg')), [c1, c2]);
  R.$('kwAusQrBtn').click();
  await K.bis(() => !!R.$('kwAusFertig'));
  R.$('kwAusFertig').click(); await K.warte(30);
  ck('[ks-code] „Fertig“ schließt den QR-Code, Fokus zurück auf „QR-Code zeigen“', (!R.$('kwAusQr').querySelector('svg') || R.$('kwAusQr').hidden) && R.d.activeElement === R.$('kwAusQrBtn'));
  R.aus.geteilt = null; R.$('kwAusDateiBtn').click();
  await K.bis(() => R.aus.geteilt);
  const datei = R.aus.geteilt ? await R.aus.geteilt.files[0].text() : '';
  // Beratung (Start, Testlizenz): alter Code geht nicht, neuer Code geht
  const Bm = { 'lotse.ack': '1' };
  const Bs = await berater(Bm);
  K.nav(Bs, 'ordner'); await K.warte(200);
  const imp = Bs.$('kwImport'); imp.open = true;
  const ein = Bs.$('kwDateiEin');
  Object.defineProperty(ein, 'files', { value: [{ name: 'x.solo', type: 'text/plain', size: datei.length, text: () => Promise.resolve(datei) }], configurable: true });
  K.fire(Bs, ein, 'change');
  await K.bis(() => Bs.$('kwImpCode'));
  Bs.$('kwImpCode').value = c1; K.fire(Bs, Bs.$('kwImpCode').form, 'submit');
  ck('[ks-code] Fehler: alter Code öffnet die Datei nicht', await K.bis(() => !Bs.$('kwImpCodeFehler').hidden) && !Bs.$('kwImpSpeichern'));
  Bs.$('kwImpCode').value = c2; K.fire(Bs, Bs.$('kwImpCode').form, 'submit');
  ck('[ks-code] Gegenprobe: neuer Code öffnet die Vorschau', await K.bis(() => !!Bs.$('kwImpSpeichern')), Bs.$('kwImpMsg') && Bs.$('kwImpMsg').textContent);
  ck('[ks-code] keine Skriptfehler', R.errors.length + Bs.errors.length === 0, R.errors.concat(Bs.errors));
}

// ---------- [ks-frist] Frist merken mit Datumsfeldern ----------
async function frist() {
  const mem = { 'lotse.ack': '1' };
  const s = K.seite(mem, { fassung: 'start' });
  await K.warte(80);
  const lies = async (text) => {
    await oeffne(s, 'goBriefe', 'briefe');
    if (s.$('elPasteBox').hidden) s.$('elPaste').click();
    s.$('elText').value = text; s.$('elLesen').click();
    if (sicht(s.$('elJa'))) s.$('elJa').click();
  };
  // Dauer: „innerhalb von zwei Wochen nach dem Datum dieses Schreibens“; Briefdatum steht vorausgefüllt zum Prüfen (friFeldD…)
  const briefTag = tagIn(-3);
  await lies('Jobcenter Nürnberg-Stadt\nNürnberg, ' + deD(briefTag) + '\nAnhörung nach § 24 SGB X\nSie erhalten Gelegenheit, sich innerhalb von zwei Wochen nach dem Datum dieses Schreibens zu äußern.\nMit freundlichen Grüßen');
  await K.warte(80);
  const fd = [...s.d.querySelectorAll('input.fri-datum')].find(sicht);
  ck('[ks-frist] Anhörung mit Dauer: Feld „Datum des Briefs“ vorausgefüllt zum Prüfen', !!fd && fd.id.startsWith('friFeldD') && /\d+$/.test(fd.id) && fd.value === briefTag, fd && [fd.id, fd.value]);
  if (fd) {
    // eingebauter Fehler: Datum falsch gelesen → Nutzer berichtigt; gerechnet wird mit dem berichtigten Tag
    const richtig = tagIn(-1);
    fd.value = richtig; K.fire(s, fd, 'input');
    fd.closest('.fri-merken').querySelector('.fri-merken-btn').click(); await K.warte(30);
    const e = JSON.parse(mem['lotse.fristliste'] || '{"e":[]}').e;
    const soll = new Date(Date.parse(richtig + 'T00:00:00Z') + 14 * TAG).toISOString().slice(0, 10);
    ck('[ks-frist] Frist aus dem berichtigten Briefdatum (+2 Wochen, Werktag), nicht aus dem gelesenen', e.length === 1 && e[0].bis >= soll && e[0].bis <= tagIn(16) && e[0].stelle === 'jc', e);
  }
  // Fester Tag („bis zum …“): Feld friFeld… vorausgefüllt und änderbar
  const fest = tagIn(20);
  await lies('Familienkasse Bayern Nord\nNürnberg, ' + deD(tagIn(-2)) + '\nMitwirkung\nBitte reichen Sie die fehlenden Unterlagen bis zum ' + deD(fest) + ' ein.\nMit freundlichen Grüßen');
  await K.warte(80);
  const ff = [...s.d.querySelectorAll('.fri-merken input[type="date"]:not(.fri-datum)')].find(sicht);
  ck('[ks-frist] fester Tag: Feld mit dem Tag aus dem Brief', !!ff && ff.id.startsWith('friFeld') && !ff.id.startsWith('friFeldD') && /\d+$/.test(ff.id) && ff.value === fest, ff ? [ff.id, ff.value, fest] : K.sichtbar(s.$('v-briefe')).slice(0, 600));
  if (ff) {
    const anders = tagIn(25);
    ff.value = anders; K.fire(s, ff, 'input');
    ff.closest('.fri-merken').querySelector('.fri-merken-btn').click(); await K.warte(30);
    const e = JSON.parse(mem['lotse.fristliste'] || '{"e":[]}').e;
    ck('[ks-frist] geänderter fester Tag wird gespeichert', e.some((x) => x.bis === anders) && !e.some((x) => x.bis === fest), e);
    // Gegenprobe: Feld geleert → keine Frist mit geratenem Tag
    await lies('Familienkasse Bayern Nord\nNürnberg, ' + deD(tagIn(-2)) + '\nMitwirkung\nBitte reichen Sie die fehlenden Unterlagen bis zum ' + deD(tagIn(30)) + ' ein.\nMit freundlichen Grüßen');
    await K.warte(80);
    const f2 = [...s.d.querySelectorAll('.fri-merken input[type="date"]:not(.fri-datum)')].find(sicht);
    const n0 = JSON.parse(mem['lotse.fristliste']).e.length;
    if (f2) { f2.value = ''; K.fire(s, f2, 'input'); f2.closest('.fri-merken').querySelector('.fri-merken-btn').click(); await K.warte(30); }
    ck('[ks-frist] fester Tag gelöscht: nichts gespeichert, Hinweis', !!f2 && JSON.parse(mem['lotse.fristliste']).e.length === n0 && f2.closest('.fri-merken').querySelector('.msg').textContent === DE['fri.feld.fest.fehlt']);
  }
  ck('[ks-frist] keine Skriptfehler', s.errors.length === 0, s.errors);
}

// ---------- [ks-fach] Berater, „Alles auf einer Seite“ ----------
const karteStufe = (s, id) => { const c = s.d.querySelector('#cards article.card[data-id="' + id + '"]'); const p = c && c.querySelector('.pill'); return p ? [...p.classList].filter((k) => k !== 'pill').join('.') : null; };
async function fach() {
  const mem = { 'lotse.ack': '1' };
  const s = await berater(mem, { breite: 1280 });
  // „Alles auf einer Seite“ (Für Fachkräfte)
  s.w.__solo.unterseite('einst', 'fach'); await K.warte(20);
  if (s.$('sfAllesBtn').getAttribute('aria-checked') !== 'true') s.$('sfAllesBtn').click();
  await K.warte(30);
  await oeffne(s, 'goLeistungen', 'leistungen');
  s.$('p3').click(); await K.warte(150);
  if (s.$('pcAngaben')) { s.$('pcAngaben').click(); await K.warte(30); } // PC: Der Fragebogen steht im Reiter „Ergebnis“ erst nach „Alle Fragen des Checks öffnen“
  ck('[ks-fach] Formular „Alles auf einer Seite“ an (Berater)', s.$('sfAllesBtn').getAttribute('aria-checked') === 'true' && !s.$('app').classList.contains('sf-an'), [s.$('sfAllesBtn').getAttribute('aria-checked'), s.$('app').className]);
  // Wohnort aus der PLZ: Mietstufe vorbelegt, „ändern“ öffnet das Feld; geänderte Stufe zählt
  K.tippe(s, 'plz', '90419'); await K.warte(80);
  const aend = s.$('plzAendern');
  ck('[ks-fach] PLZ eindeutig: Ort und Mietstufe vorbelegt, Knopf „ändern“', sicht(aend) && s.$('stufeField').hidden, s.$('plzOut') && s.$('plzOut').textContent);
  const stufeVor = s.$('mietstufe').value, wgVor = (s.d.querySelector('#cards article.card[data-id="wohngeld"] .head2') || {}).textContent;
  if (aend) {
    aend.click(); await K.warte(30);
    ck('[ks-fach] „ändern“: Feld Mietstufe sichtbar und im Fokus, Knopf weg', !s.$('stufeField').hidden && s.d.activeElement === s.$('mietstufe') && aend.hidden);
    const neu = stufeVor === '1' ? '6' : '1';
    s.$('mietstufe').value = neu; K.fire(s, s.$('mietstufe'), 'change'); await K.warte(80);
    const st = s.w.__solo.state();
    const wgNach = (s.d.querySelector('#cards article.card[data-id="wohngeld"] .head2') || {}).textContent;
    ck('[ks-fach] geänderte Mietstufe übernommen und im Wohngeld gerechnet (Betrag ändert sich)', String(st.mietstufe) === neu && wgNach !== wgVor, [stufeVor, neu, wgVor, wgNach]);
    s.$('mietstufe').value = stufeVor; K.fire(s, s.$('mietstufe'), 'change'); await K.warte(60);
  }
  // „Bekommt schon“: Wohngeld und Kinderzuschlag (Gegenprobe vorher: nicht „bekommt schon“)
  const wg0 = karteStufe(s, 'wohngeld'), kz0 = karteStufe(s, 'kiz');
  ck('[ks-fach] Gegenprobe: ohne Haken weder Wohngeld noch Kinderzuschlag als „bekommst du schon“', wg0 !== 'na' && kz0 !== 'na', [wg0, kz0]);
  s.$('b-wohngeld').click(); await K.warte(60);
  ck('[ks-fach] Haken „bekomme Wohngeld“: Karte Wohngeld „bekommst du schon“, gespeichert', karteStufe(s, 'wohngeld') === 'na' && (s.w.__solo.state().bezug || {}).wohngeld === true, karteStufe(s, 'wohngeld'));
  s.$('b-kiz').click(); await K.warte(60);
  ck('[ks-fach] Haken „bekomme Kinderzuschlag“: Karte Kinderzuschlag „bekommst du schon“', karteStufe(s, 'kiz') === 'na', karteStufe(s, 'kiz'));
  s.$('b-wohngeld').click(); s.$('b-kiz').click(); await K.warte(60);
  ck('[ks-fach] Haken weg: Karten wieder wie vorher', karteStufe(s, 'wohngeld') === wg0 && karteStufe(s, 'kiz') === kz0);
  // Empfänger im Anschreiben (Antragsmappe über „Antrag vorbereiten“ Wohngeld; Anschreiben haben die Leistungen mit Brief, z. B. Bildung und Teilhabe)
  const wgA = s.d.querySelector('[data-antrag="wohngeld"]');
  ck('[ks-fach] Ergebnis: „Antrag vorbereiten“ Wohngeld', !!wgA);
  if (wgA) {
    wgA.click(); await K.warte(80);
    const ta = [...s.$('mappe').querySelectorAll('textarea[id^="empf-"]')][0];
    const id = ta ? ta.getAttribute('data-empf') : '';
    ck('[ks-fach] Antragsmappe: Anschreiben mit Empfängerfeld (empf-…)', !!ta && ta.id === 'empf-' + id, [...s.$('mappe').querySelectorAll('[id^="empf-"]')].map((x) => x.id));
    if (ta) {
      const zeigen = s.d.querySelector('[data-empf-zeigen="' + id + '"]');
      const amtlich = zeigen && !zeigen.hidden ? zeigen.querySelector('pre').textContent : '';
      // nie ein unsicherer Empfänger: entweder amtliche Anschrift mit PLZ oder leeres Feld zum Eintragen
      ck('[ks-fach] Empfänger: amtliche Anschrift mit PLZ oder leeres Feld (nichts geraten)', amtlich ? /\b\d{5}\b/.test(amtlich) : ta.value.trim() === '' || !/\d{5}/.test(ta.value), [amtlich, ta.value]);
      const ae = s.d.querySelector('[data-empf-aendern="' + id + '"]'); if (ae && !ae.closest('[hidden]')) { ae.click(); await K.warte(20); }
      ta.value = 'Stadt Testhausen\nAmtsweg 1\n99999 Testhausen'; K.fire(s, ta, 'input'); await K.warte(80);
      ck('[ks-fach] geänderter Empfänger steht im Anschreiben', s.$('mappeText').value.includes('Stadt Testhausen\nAmtsweg 1\n99999 Testhausen'), s.$('mappeText').value.slice(0, 300));
      const zu = s.d.querySelector('[data-empf-reset="' + id + '"]'); if (zu) { zu.click(); await K.warte(60); }
      ck('[ks-fach] „Zurück zum Vorschlag“: eigene Änderung weg', !!zu && !s.$('mappeText').value.includes('Stadt Testhausen') && (!amtlich || s.$('mappeText').value.includes(amtlich.split('\n')[0])), s.$('mappeText').value.slice(0, 300));
    }
    s.$('mappeClose').click(); await K.warte(20);
  }
  // Netto-Helfer der zweiten Person: nur Person 2 ändert sich (Fehlerart „Person verwechselt“)
  s.$('ek2Art').value = 'lohn'; K.fire(s, s.$('ek2Art'), 'change'); await K.warte(30);
  K.tippe(s, 'ek2Brutto', '1200'); await K.warte(30);
  const n1 = s.$('ek1Netto').value;
  s.$('ek2NhBtn').click(); await K.warte(20);
  ck('[ks-fach] Netto-Helfer Person 2 geöffnet', s.$('ek2NhBtn').getAttribute('aria-expanded') === 'true' && sicht(s.$('ek2Nh')));
  s.d.querySelectorAll('#ek2Nh .wahl-liste button')[4].click(); await K.warte(20); // Steuerklasse V
  [...s.d.querySelectorAll('#ek2Nh .wahl-raster button')][1].click(); await K.warte(20); // keine Kirchensteuer
  const zahl = (s.d.querySelector('#ek2Nh .pf-zahl') || {}).textContent || '';
  const ueb = [...s.d.querySelectorAll('#ek2Nh .btns button')].find((b) => b.textContent === DE['nh.uebernehmen']);
  if (ueb) ueb.click(); await K.warte(30);
  ck('[ks-fach] Netto übernommen: Person 2 bekommt den geschätzten Betrag, Person 1 bleibt', s.$('ek2Netto').value === zahl.replace(/\D/g, '') && s.$('ek2Netto').value !== '' && s.$('ek1Netto').value === n1 && +s.$('ek2Netto').value < 1200, [zahl, s.$('ek2Netto').value, n1, s.$('ek1Netto').value]);
  // „Zum Ergebnis“
  s.$('jumpBtn').click();
  ck('[ks-fach] „Zum Ergebnis“ setzt den Fokus auf das Ergebnis', s.d.activeElement === s.$('ergebnis'));
  // Hell/Dunkel
  K.nav(s, 'einst'); s.d.querySelector('#einstListe .zeile[data-seite="anzeige"]').click(); await K.warte(20);
  s.$('thema-hell').click(); await K.warte(20);
  ck('[ks-fach] „Hell“: Seite hell, gespeichert', s.d.documentElement.getAttribute('data-theme') === 'light' && mem['lotse.thema'] === 'light');
  s.$('thema-dunkel').click(); await K.warte(20);
  ck('[ks-fach] „Dunkel“: Seite dunkel', s.d.documentElement.getAttribute('data-theme') === 'dark');
  s.$('thema-auto').click(); await K.warte(20);
  ck('[ks-fach] „Wie das Gerät“: kein festes Thema, gespeichert leer', !s.d.documentElement.hasAttribute('data-theme') && mem['lotse.thema'] === '');
  ck('[ks-fach] keine Skriptfehler', s.errors.length === 0, s.errors);
}

(async () => {
  const nur = process.env.KS_TEIL ? process.env.KS_TEIL.split(',') : null, teil = (n) => !nur || nur.includes(n);
  if (teil('foto')) await foto();
  if (teil('einfach')) await einfach();
  if (teil('antraege')) await antraegeUndLoeschen();
  if (teil('code')) await code();
  if (teil('frist')) await frist();
  if (teil('fach')) await fach();
  ende();
})().catch((e) => { console.log('FAIL [kette-start] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
