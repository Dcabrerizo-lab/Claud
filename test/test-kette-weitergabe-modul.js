// [weitergabe-modul] Weitergabe (src/weitergabe.js) für sich allein: fremde Daten streng prüfen, unmögliche Werte kappen, Leer-Erkennung, Rückfall
// der Fristen-Arten, Vorschau beim Öffnen (alte Datei, Text in anderer Sprache, Name), spätes Ergebnis, fehlende Seitenteile, Datei direkt aus
// Android/iOS öffnen (doppelt gemeldet, Größe, Eingangsordner aufräumen). Qualitätstor Punkt 3, Vollerhebung 19.12.2026 (Issue #391).
// Das Zusammenspiel mit der App prüfen test-weitergabe-*.js und test-kette-weitergabe-*.js.
// Aufruf: node test/test-kette-weitergabe-modul.js
'use strict';
const { JSDOM } = require('jsdom');
const PFAD = require.resolve('../src/weitergabe.js');
let n = 0, fehler = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER [weitergabe-modul] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 500) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
const wert = async (f) => { try { return await (typeof f === 'function' ? f() : f); } catch (e) { return 'Fehler ' + (e.art || e.message); } };
const W0 = require(PFAD), J = JSON.stringify;
const VG = (daten, x) => Object.assign({ s: 1, typ: 'vorgang', name: 'Fall', datum: '2026-12-05', daten }, x);
const ST = (s, p) => J(p ? { s, p } : { s });
const BLATT = (k) => ({ l: 'de', rtl: false, zwei: false, titel: { art: 'h', k: 'T' }, kopf: { art: 'p', k: 'K' }, abschnitte: [{ teil: 'hilfen', h: { art: 'h', k: k || 'Hilfen' }, zeilen: [] }] });
const teile = (d) => W0.vorgangTeile(d).map((x) => x.id + (x.ok ? '' : '!')).join();

{ // Was in den Angaben für Anträge über den Check gemerkt ist, geht genau dann mit, wenn auch der Check mitgeht, egal an welcher Stelle er steht (Mutationstest 29.12.2026)
  const a = { v: 1, checkNeu: ['miete'], personen: [{ id: 'p1', rolle: 'ich', vor: 'Mira', nach: 'Beispiel' }] }, d = { 'lotse.akte': J(a), 'lotse.state': ST({ adults: 1, miete: 500 }, { name: 'Mira' }) };
  const mit = (w) => { const x = W0.vorgangBauen(d, w, { von: 'beratung', name: 'F', datum: '2026-12-25' }), y = x && x.daten && x.daten['lotse.akte']; return y ? 'checkNeu' in JSON.parse(y) : 'keine Akte'; };
  ck('Merker zum Check: mit Check dabei, ohne Check weg', mit({ akte: true, state: true, p: true, aufenthalt: true }) === true && mit({ akte: true, state: false, p: true, aufenthalt: true }) === false, [mit({ akte: true, state: true, p: true, aufenthalt: true }), mit({ akte: true, state: false, p: true, aufenthalt: true })]);
}
const SEITE = '<details id="kwImport"><summary>x</summary><p class="small"></p><button id="kwScan"></button><button id="kwDatei"></button><input id="kwDateiEin"><input id="kwFotoEin"><p id="kwImpMsg"></p><div id="kwImpBox" hidden></div></details><div id="her"></div>';
// Frisches Modul mit eigener Seite; ui zeichnet auf
function modul(opt) {
  const o = Object.assign({ beratung: false, seite: SEITE }, opt), dom = new JSDOM('<!doctype html><body>' + o.seite + '</body>', { pretendToBeVisual: true }), w = dom.window, d = w.document;
  global.document = d; delete require.cache[PFAD]; const W = require(PFAD), log = { imp: [], offen: [], hinweis: [], foto: 0, fokus: [] };
  const echt = w.HTMLElement.prototype.focus; w.HTMLElement.prototype.focus = function (x) { log.fokus.push([this.tagName, x && x.preventScroll]); return echt.call(this); };
  const ui = { t: (k, p) => k + (p ? J(p) : ''), bereit: () => true, importieren: (name, daten, m) => { log.imp.push({ name, daten, m }); return 'neu1'; }, oeffnen: (id) => log.offen.push(id), fristen: (f) => J(f), beratung: () => o.beratung, fotoWeg: () => { log.foto++; }, hinweis: (x) => log.hinweis.push(x), ...o.ui };
  if (!o.ohneInit) W.importInit(ui);
  const $ = (id) => d.getElementById(id), fehl = []; dom.virtualConsole.removeAllListeners('jsdomError'); dom.virtualConsole.on('jsdomError', (e) => fehl.push(e.message));
  return { W, w, d, $, ui, log, o, fehl, klick: (e) => (typeof e === 'string' ? $(e) : e).dispatchEvent(new w.MouseEvent('click', { bubbles: true })), msg: () => $('kwImpMsg').textContent, box: () => $('kwImpBox'), oeffnen: async (i) => W.importStart(await W.packenProbe(i)),
    senden: () => $('kwImpBox').querySelector('form').dispatchEvent(new w.Event('submit', { cancelable: true, bubbles: true })) };
}

(async () => {
  // ---------- 1. Fremde Daten: streng ----------
  {
    const p = (d, x) => !!W0.pruefen(VG(d, x));
    ck('Gegenprobe: normaler Vorgang gültig', p({ 'lotse.state': ST({ miete: 500 }) }) && p({ 'lotse.haushalt': J({ a: 1 }) }));
    ck('leerer Schlüssel, verbotener Schlüssel: ungültig', !p({ 'lotse.haushalt': '{"":1}' }) && !p({ 'lotse.haushalt': '{"constructor":1}' }));
    ck('unendliche Zahl: ungültig', !p({ 'lotse.state': '{"s":{"miete":1e999}}' }) && !p({ 'lotse.haushalt': '{"a":1e999}' }));
    ck('Funktion statt Daten: ungültig', W0.pruefen({ s: 1, typ: 'auswahl', blatt: BLATT(), fristen: { v: 1, e: [{ x: () => 1 }] } }) === null);
    ck('Widersprüche: unbekanntes Feld, keine Liste, leerer Wert ungültig', W0.schreibenOk({ v: 1, e: [] }) === true && W0.schreibenOk({ v: 1, e: [], x: 1 }) === false && (await wert(() => W0.schreibenOk(null))) === false && W0.schreibenOk([]) === false);
    const roh = (b) => W0.PREFIX + W0.b64url(Uint8Array.from([1, 0, ...b])), gut = Buffer.from(J(VG({ 'lotse.haushalt': '{"a":1}' }))), i = gut.indexOf('Fall'), kaputt = Buffer.from(gut); kaputt[i] = 0xff;
    ck('ungültige Zeichen-Bytes: „kaputt“ statt stillem Ersatzzeichen', (await wert(() => W0.auspacken(roh(gut), null))).name === 'Fall' && (await wert(() => W0.auspacken(roh(kaputt), null))) === 'Fehler kaputt');
    ck('Weitergabe-Code: erstes und letztes Zeichen geprüft', W0.codeNorm('K7QM-4XTR-9HCW') === 'K7QM4XTR9HCW' && W0.codeNorm('07QM-4XTR-9HCW') === null && W0.codeNorm('K7QM-4XTR-9HC0') === null);
  }
  // ---------- 2. Packen: wenn Komprimieren scheitert oder nichts bringt, unkomprimiert – und wieder lesbar ----------
  {
    const echt = [globalThis.CompressionStream, globalThis.DecompressionStream], i = VG({ 'lotse.haushalt': '{"a":1}' });
    const als = async (C, D) => { globalThis.CompressionStream = C; globalThis.DecompressionStream = D; let c, kann; try { c = await wert(() => W0.packenProbe(i)); kann = W0.kannKomprimieren(); } finally { [globalThis.CompressionStream, globalThis.DecompressionStream] = echt; } const r = await wert(() => W0.auspacken(c, null)); return [kann, W0.unb64url(c.slice(5))[1], r && r.name].join(); };
    ck('normal: komprimiert', (await als(...echt)) === 'true,1,Fall');
    ck('Komprimieren scheitert: unkomprimiert, lesbar', (await als(function () { return new TransformStream({ transform() { throw new Error('x'); } }); }, echt[1])) === 'true,0,Fall');
    ck('Komprimieren macht größer: unkomprimiert, lesbar', (await als(function () { return new TransformStream({ transform(x, c) { c.enqueue(x); c.enqueue(x); } }); }, echt[1])) === 'true,0,Fall');
    ck('nur eine der zwei Funktionen vorhanden: unkomprimiert', (await als(echt[0], undefined)) === 'false,0,Fall' && (await als(undefined, echt[1])) === 'false,0,Fall');
  }
  // ---------- 3. Unmögliche Werte kappen: Kinder passen zueinander ----------
  for (const [s, soll] of [[{ kidsU6: 3 }, { kidsU6: 0 }], [{ kids14: 2 }, { kids14: 0 }], [{ kids: 1, kids14: 5 }, { kids14: 1 }], [{ kids: 3, kidsU6: 2, kids14: 5 }, { kidsU6: 2, kids14: 1 }], [{ adults: 1, kids: 8, young: 8 }, { young: 3 }], [{ adults: 2, kids: 8, young: 8 }, { young: 2 }], [{ adults: 2, young: 9 }, { young: 8 }]]) {
    const r = W0.stateKappen(s, 2026); ck('kappen ' + J(s), Object.keys(soll).every((k) => r.s[k] === soll[k]) && r.teile.join() === 'haus', r);
  }
  // ---------- 4. Welche Teile hat ein Vorgang? Wann ist er leer? ----------
  {
    for (const v of [5, '', '{}', 'null', undefined]) ck('Haushalt = ' + J(v) + ': kein Teil', teile({ 'lotse.haushalt': v }) === '', teile({ 'lotse.haushalt': v }));
    ck('Pfändung: erster Schritt (0) gültig', teile({ 'lotse.pfaendung': J({ art: 'lohn', schritt: 0 }) }) === 'pfaendung' && teile({ 'lotse.pfaendung': J({ art: 'lohn', schritt: -1 }) }) === 'pfaendung!');
    for (const [x, da] of [[5, 1], [0, 1], [true, 1], ['ja', 1], [{ a: true }, 1], ['', 0], [false, 0], [null, 0], [{}, 0]]) ck('Einfache Fragen, Antwort ' + J(x) + (da ? ' zählt' : ' zählt nicht'), teile({ 'lotse.einfach': J({ es: { a: x } }) }) === (da ? 'einfach' : ''));
    const leer = (d) => W0.vorgangLeer(d);
    for (const [was, v, l] of [['nur leere Werte', { a: { b: '', c: null, d: false, e: [] } }, true], ['eine Null als Zahl', { a: { b: 0 } }, false], ['ein Text', { a: ['', 'x'] }, false], ['ein Häkchen', { a: { b: true } }, false], ['tief leer', { a: [{ b: [''] }] }, true]]) for (const k of ['lotse.haushalt', 'lotse.schulden', 'lotse.klient-blatt']) ck('Vorgang mit ' + k + ': ' + was, leer({ [k]: J(v) }) === l);
    ck('leer: gar nichts, nur Standardwerte', leer() && leer({}) && leer({ 'lotse.state': ST({ adults: 1, kids: 0 }, { name: ' ' }) }));
    ck('nicht leer: Check, Name, unlesbarer gesicherter Stand', !leer({ 'lotse.state': ST({ miete: 5 }) }) && !leer({ 'lotse.state': ST({}, { name: 'A' }) }) && !leer({ 'lotse.haushalt.defekt': '{kaputt' }) && leer({ 'lotse.haushalt.defekt': ' ' }));
  }
  // ---------- 5. Vorgang bauen ----------
  {
    const d = { 'lotse.state': ST({ miete: 500 }, { name: 'Erika' }), 'lotse.haushalt': '{"a":1}' }, b = (w, m) => W0.vorgangBauen(d, w, m);
    ck('alles: Name in den Angaben, Datum, Sprache, Herkunft', J(b({}, { name: 'N', datum: '2026-12-05', von: 'rs', l: 'de' })) === J({ s: 1, typ: 'vorgang', name: 'N', datum: '2026-12-05', daten: d, von: 'rs', l: 'de' }), b({}, { name: 'N', datum: '2026-12-05', von: 'rs', l: 'de' }));
    ck('unbekannte oder fehlende Sprache: weggelassen', b({}, { l: 'xx' }).l === undefined && b({}, {}).l === undefined && b({}, { l: 'so' }).l === 'so' && b({}, {}).datum === null);
    ck('Name abgewählt: nicht dabei', !/Erika/.test(J(b({ p: false }))) && /500/.test(J(b({ p: false }))));
    ck('nichts gewählt: null; nur Name: nur Name', b({ p: false, state: false, haushalt: false }) === null && b({ state: false, haushalt: false }).daten['lotse.state'] === '{"s":{},"p":{"name":"Erika"}}');
    ck('Passt in einen QR-Code: ja; ungültiger Inhalt: nein', (await W0.qrPasst(b({}))) === true && (await wert(() => W0.qrPasst({ quatsch: 1 }))) === false);
  }
  // ---------- 6. Neue Fristen-Arten gehen auf jedem Weg mit Rückfall mit; anderes bleibt, wie es ist ----------
  {
    const F = [{ id: 'a', art: 'ein', stelle: 'fk' }, { id: 'b', art: 'klagebe' }, { id: 'c', art: 'wid', stelle: 'jc' }], R = [{ id: 'a', art: 'wid', stelle: 'andere', art2: 'ein', stelle2: 'fk' }, { id: 'b', art: 'wid', stelle: 'andere', art2: 'klagebe' }, F[2]];
    const hin = async (i) => W0.auspacken(await W0.packenProbe(i), null), sort = (e) => e.map((x) => J(Object.fromEntries(Object.entries(x).sort()))).join();
    const f = J({ v: 1, e: F }), v = await hin(VG({ 'lotse.fristliste': f })), a = await hin({ s: 1, typ: 'auswahl', blatt: BLATT(), fristen: { v: 1, e: F } });
    ck('ganzer Vorgang: Rückfall', sort(JSON.parse(v.daten['lotse.fristliste']).e) === sort(R), v.daten); ck('Blatt mit Fristen: Rückfall', sort(a.fristen.e) === sort(R), a.fristen);
    ck('vorgangBauen: Rückfall, übrige Teile unverändert', sort(JSON.parse(W0.vorgangBauen({ 'lotse.fristliste': f, 'lotse.haushalt': '{ "a": 1 }' }).daten['lotse.fristliste']).e) === sort(R) && W0.vorgangBauen({ 'lotse.fristliste': f, 'lotse.haushalt': '{ "a": 1 }' }).daten['lotse.haushalt'] === '{ "a": 1 }');
    const alt = '{ "v": 1, "e": [ {"art":"wid"} ] }'; ck('nur alte Arten: Zeichen für Zeichen unverändert', (await hin(VG({ 'lotse.fristliste': alt }))).daten['lotse.fristliste'] === alt && W0.vorgangBauen({ 'lotse.fristliste': alt }).daten['lotse.fristliste'] === alt);
    ck('Eingabe selbst nicht verändert', J(F[0]) === J({ id: 'a', art: 'ein', stelle: 'fk' })); ck('Blatt ohne Fristen, Vorgang ohne Fristen: geht', (await hin({ s: 1, typ: 'auswahl', blatt: BLATT() })).fristen === undefined && (await hin(VG({ 'lotse.haushalt': '{"a":1}' }))).name === 'Fall');
    for (const x of [null, 5, { s: 1, typ: 'vorgang' }, { s: 1, typ: 'auswahl' }, VG({ 'lotse.fristliste': '{"v":1,"e":5}' }), VG({ 'lotse.fristliste': '5' }), VG({ 'lotse.fristliste': 5 })]) ck('unbrauchbar ' + J(x).slice(0, 50) + ': „schema“', (await wert(() => W0.packenProbe(x))) === 'Fehler schema');
    ck('Frist-Eintrag ohne Form: „schema“', (await wert(() => W0.packenProbe(VG({ 'lotse.fristliste': '{"v":1,"e":[null]}' })))) === 'Fehler schema');
  }
  // ---------- 7. QR-Code als Bild: jedes Modul an der richtigen Stelle ----------
  {
    const M = modul(), m = W0.qrMatrix('SOLO:test'), soll = []; for (let r = 0; r < m.n; r++) for (let c = 0; c < m.n; c++) if (m.dunkel(r, c)) soll.push('M' + (c + 4) + ' ' + (r + 4) + 'h1v1h-1z');
    const s = M.W.qrSvg(M.d, 'SOLO:test', 'Titel'); ck('QR-Bild stimmt mit der Matrix überein', s.querySelector('path').getAttribute('d') === soll.join('') && soll.length > 100 && soll[0] === 'M4 4h1v1h-1z');
    ck('Beschriftung nur, wenn angegeben', s.getAttribute('aria-label') === 'Titel' && !M.W.qrSvg(M.d, 'SOLO:test').hasAttribute('aria-label'));
  }
  // ---------- 8. Öffnen: Vorschau ----------
  const jetzt = new Date(), z2 = (x) => String(x).padStart(2, '0'), kurz = z2(jetzt.getDate()) + '.' + z2(jetzt.getMonth() + 1) + '.'; // testguete: ok der Vorschlag im Namen ist bewusst der heutige Tag
  {
    const s = modul(); ck('alte Datei ohne Code: geöffnet', (await s.oeffnen(VG({ 'lotse.state': ST({ miete: 5 }), 'lotse.haushalt': '{"a":1}', 'lotse.fristliste': J({ v: 1, e: [{ art: 'eigen', titel: 'a\u200fb\u2066c', notiz: 'n\u200e', stelleName: 5 }, {}] }) }))) === true);
    ck('… Warnung „nicht verschlüsselt“, Art und Datum richtig, Fokus ohne Sprung, Kasten sichtbar', !!s.$('kwImpOffen') && s.box().textContent.includes('kw.imp.typ.vorgang') && !s.box().hidden && s.$('kwImport').open && s.log.fokus.some((x) => x[0] === 'H3' && x[1] === true) && s.msg() === '', s.log.fokus);
    ck('… ohne Herkunft: kein Sprachhinweis, kein Datenschutz-Hinweis', !s.$('kwImpFremd') && !s.$('kwImpFremdSprache') && !s.$('kwImpDs') && s.box().querySelector('h3').className === '' && !s.box().querySelector('[class="undefined"]') && s.$('kwImpName').value === 'Fall');
    s.klick('kwImpSpeichern'); const f = s.log.imp[0];
    ck('… gespeichert; unsichtbare Richtungszeichen aus Fristen entfernt', f.name === 'Fall' && f.daten['lotse.fristliste'] === J({ v: 1, e: [{ art: 'eigen', titel: 'abc', notiz: 'n', stelleName: 5 }, {}] }) && f.daten['lotse.haushalt'] === '{"a":1}' && f.daten['lotse.herkunft'] === undefined && f.m.quelle === 'datei', f);
    s.klick('kwImpOeffnen'); ck('… öffnen', s.log.offen.join() === 'neu1' && s.box().hidden);
  }
  {
    const s = modul(); await s.oeffnen(VG({ 'lotse.haushalt': '{"a":1}' }, { name: '' })); ck('ohne Namen: leeres Feld, gespeichert mit Standardnamen', s.$('kwImpName').value === '' && (s.klick('kwImpSpeichern'), s.log.imp[0].name === 'kw.imp.standardName'));
    await s.oeffnen(VG({ 'lotse.haushalt': '{"a":1}' }, { name: 'Von\u200fAnna' })); s.$('kwImpName').value = ''; s.klick('kwImpSpeichern'); ck('Name gelöscht: Name aus der Datei', s.log.imp[1].name === 'VonAnna');
    await s.oeffnen(VG({ 'lotse.haushalt': '{"a":1}' })); s.$('kwImpName').remove(); s.klick('kwImpSpeichern'); ck('Namensfeld fehlt: Name aus der Datei', s.log.imp[2].name === 'Fall');
    ck('Blatt der Beratung: Art richtig', (await s.oeffnen({ s: 1, typ: 'auswahl', von: undefined, blatt: BLATT('Teil A'), fristen: { v: 1, e: [{ art: 'eigen' }] } })) === true && s.box().textContent.includes('kw.imp.typ.auswahl') && [...s.box().querySelectorAll('input[data-kwimp]')].map((x) => x.getAttribute('data-kwimp')).join() === 'a0,fristen');
  }
  for (const beratung of [true, false]) {
    const s = modul({ beratung }), rs = (x, y) => VG({ 'lotse.state': ST({ miete: 5 }, { name: 'A' }), ...x }, { von: 'rs', ...y });
    await s.oeffnen(rs({}, { l: 'tr' }));
    ck('von Ratsuchenden (Beratungsmodus ' + beratung + '): Art, Datum deutsch, Sprache, Hinweis auf lateinische Schrift', s.box().textContent.includes('kw.imp.typ.rs{"datum":"05.12.2026"}') && s.$('kwImpFremdSprache').textContent.includes('kw.sp.tr') && s.$('kwImpFremd').textContent.includes('kw.imp.fremd.latein') && !!s.$('kwImpDs') === beratung, s.box().textContent.slice(0, 200));
    s.klick('kwImpSpeichern'); ck('… Herkunft gemerkt', J(JSON.parse(s.log.imp[0].daten['lotse.herkunft'])) === J({ v: 1, von: 'rs', l: 'tr', datum: '2026-12-05', fremd: [] }));
    await s.oeffnen(rs({}, { l: 'de' })); ck('… auf Deutsch: kein Sprachhinweis', !s.$('kwImpFremdSprache') && !s.$('kwImpFremd'));
    await s.oeffnen(rs({}, { l: 'ar' })); ck('… Arabisch ohne fremden Text: nur Sprache genannt', !!s.$('kwImpFremdSprache') && !s.$('kwImpFremd'));
    await s.oeffnen(rs({ 'lotse.haushalt': J({ a: 'Мама' }) }, { l: 'ru', name: 'Анна' })); ck('… fremde Schrift: Stellen genannt, Name neutral mit Datum', s.$('kwImpFremd').textContent.includes('kw.imp.fremd.h') && /kw\.ft\.name.*kw\.ft\.haushalt/.test(s.$('kwImpFremd').textContent) && s.$('kwImpName').value === 'kw.imp.rsName' + J({ datum: kurz }).slice(0, 24) , [s.$('kwImpName').value, kurz]);
  }
  {
    const s = modul({ ui: { teilSichtbar: (k) => k !== 'lotse.haushalt' } }); await s.oeffnen(VG({ 'lotse.state': ST({ miete: 5 }), 'lotse.haushalt': '{"a":1}' }));
    ck('Teil, den diese Fassung nicht zeigt: genannt, ohne Haken, nicht übernommen', s.box().querySelector('[data-kwimp-aus="lotse.haushalt"]').textContent.includes('kw.imp.nichtSichtbar') && s.box().querySelectorAll('input[data-kwimp]').length === 1 && (s.klick('kwImpSpeichern'), !('lotse.haushalt' in s.log.imp[0].daten)));
  }
  // ---------- 9. Code-Abfrage ----------
  const CODE = 'K7QM-4XTR-9HCW', INH = VG({ 'lotse.haushalt': '{"a":1}' }), ZU = await W0.packen(INH, CODE), ALT = await W0._packenAlt(INH, '482913');
  {
    const s = modul(); ck('verschlüsselt: Code-Abfrage, Fehler zuerst verborgen', (await s.W.importStart(ZU)) === true && s.$('kwImpCode').type === 'text' && s.$('kwImpCodeFehler').hidden && !s.$('kwImpCodeZeigen') && !s.box().hidden);
    ck('Knopf heißt „Öffnen“, nicht wie die Meldung nach dem Speichern', s.$('kwImpCodeOk').textContent === 'kw.imp.codeOk'); for (const leer of ['', '   ']) { s.$('kwImpCode').value = leer; s.senden(); ck('leerer Code: Bitte am Feld, Abfrage bleibt stehen', !!s.$('kwImpCode') && !s.box().hidden && !s.$('kwImpCodeOk').disabled && s.$('kwImpCodeFehler').textContent === 'kw.imp.codeLeer' && !s.$('kwImpCodeFehler').hidden && s.$('kwImpCode').getAttribute('aria-invalid') === 'true' && s.msg() === ''); }
    const ok = s.$('kwImpCodeOk'); s.$('kwImpCode').value = 'AAAA-AAAA-AAAA'; s.senden(); ck('während der Prüfung: Knopf gesperrt', ok.disabled === true); for (let i = 0; i < 200 && ok.disabled; i++) await warte(10);
    ck('falscher Code: Meldung am Feld, Abfrage bleibt', !s.$('kwImpCodeFehler').hidden && s.$('kwImpCodeFehler').textContent === 'kw.imp.codeFalsch' && s.$('kwImpCode').getAttribute('aria-invalid') === 'true' && s.msg() === '' && !ok.disabled);
    s.$('kwImpCode').value = CODE; s.senden(); ck('neuer Versuch: alte Fehlermeldung sofort weg', s.$('kwImpCodeFehler').hidden && !s.$('kwImpCode').hasAttribute('aria-invalid')); for (let i = 0; i < 200 && !s.$('kwImpTeile'); i++) await warte(10);
    ck('richtiger Code: Vorschau ohne „nicht verschlüsselt“-Warnung', !!s.$('kwImpTeile') && !s.$('kwImpOffen'));
    await s.W.importStart(ALT); const i = s.$('kwImpCode'), z = s.$('kwImpCodeZeigen'), a = [i.type + z.getAttribute('aria-pressed')]; s.klick(z); a.push(i.type + z.getAttribute('aria-pressed')); s.klick(z); a.push(i.type + z.getAttribute('aria-pressed'));
    ck('alte Datei mit Ziffern-Code: verdeckt, zeigen, wieder verdeckt', a.join() === 'passwordfalse,texttrue,passwordfalse', a);
    i.value = '000000'; s.senden(); await warte(5); s.W.importLeeren(); await warte(400); ck('inzwischen geschlossen: späte Antwort zeigt nichts', s.box().hidden && s.box().textContent === '' && s.msg() === '');
  }
  {
    const s = modul(), neu = async (b) => s.W.importStart(W0.PREFIX + W0.b64url(Uint8Array.from([1, 0, ...Buffer.from(b)])));
    ck('unlesbarer Inhalt: false, Meldung, Kasten zu', (await neu('{kaputt')) === false && s.msg() === 'kw.imp.f.format' && s.box().hidden);
    const r = s.oeffnen(INH); await warte(0); const p = s.W.importStart(await W0.packenProbe(INH)); s.W.importLeeren(); ck('geschlossen, bevor der Inhalt gelesen ist: false, nichts gezeigt', (await p) === false && s.box().hidden); await r;
    const q = s.W.importStart(W0.PREFIX + W0.b64url(Uint8Array.from([1, 0, 1, 2]))); s.W.importLeeren(); ck('… ebenso bei einem Lesefehler', (await q) === false && s.msg() === '');
  }
  {
    // richtiger Code, aber der Inhalt lässt sich nicht entpacken: das ist kein falscher Code
    const s = modul(); await s.W.importStart(ZU); s.$('kwImpCode').value = CODE; const echt = globalThis.DecompressionStream; globalThis.DecompressionStream = undefined;
    try { s.senden(); for (let i = 0; i < 200 && s.msg() !== 'kw.f.technik'; i++) await warte(10); } finally { globalThis.DecompressionStream = echt; }
    ck('Code richtig, Gerät kann nicht entpacken: eigene Meldung, Abfrage zu', s.msg() === 'kw.f.technik' && s.box().hidden && !s.$('kwImpCode'), s.msg());
    const z = (a) => J(W0.fremdStellen({ typ: 'vorgang', name: 'x', daten: { 'lotse.haushalt': J(a) } })); ck('fremde Schrift in Listen: je Eintrag einmal gezählt', z({ a: ['Мама', { b: 'Папа', c: 'Дом' }, 'x'] }) === J([{ id: 'haushalt', n: 2 }]), z({ a: ['Мама', { b: 'Папа', c: 'Дом' }, 'x'] }));
  }
  // ---------- 10. Datei und Foto wählen ----------
  {
    const s = modul(), D = (t, size) => ({ size: size || 10, text: () => (t instanceof Promise ? t : Promise.resolve(t)) }), text = W0.datei(await W0.packenProbe(INH));
    ck('keine Datei: false', (await s.W.ausDateiEin(null)) === false && (await s.W.ausBild(null)) === false);
    ck('Datei gelesen: Vorschau', (await s.W.ausDateiEin(D(text))) === true && !!s.$('kwImpTeile'));
    ck('zu groß: false, alte Vorschau weg', (await s.W.ausDateiEin(D(text, W0.MAX_DATEI + 1))) === false && s.msg() === 'kw.imp.f.zuGross' && !s.$('kwImpTeile'));
    ck('fremde Datei, Lesefehler: false mit Meldung', (await s.W.ausDateiEin(D('hallo'))) === false && s.msg() === 'kw.imp.f.format' && (await s.W.ausDateiEin(D(Promise.reject(new Error('x'))))) === false && s.msg() === 'kw.imp.f.format');
    let ja; const p = s.W.ausDateiEin(D(new Promise((r) => { ja = r; }))); s.W.importLeeren(); ja(text); ck('geschlossen, bevor die Datei gelesen ist: false, nichts gezeigt', (await p) === false && s.box().hidden);
    s.$('kwDateiEin').value = 'x'; s.$('kwFotoEin').value = 'y'; s.W.importLeeren(); ck('Leeren: Dateiauswahl vergessen', s.$('kwDateiEin').value === '' && s.$('kwFotoEin').value === '');
    s.klick('kwScan'); ck('Scannen nicht möglich: Knopf weg, Hinweis beim Antippen', s.$('kwScan').hidden && s.msg() === 'kw.imp.keinScan');
    const fo = s.$('kwFotoEin'); Object.defineProperty(fo, 'files', { configurable: true, get: () => s.dateien }); s.dateien = undefined; fo.dispatchEvent(new s.w.Event('change')); s.dateien = []; fo.dispatchEvent(new s.w.Event('change')); await warte(2); ck('Fotoauswahl abgebrochen: nichts', s.log.foto === 0 && !s.fehl.length, s.fehl);
    s.dateien = [{ size: 5, type: 'text/plain' }]; fo.value = 'z'; fo.dispatchEvent(new s.w.Event('change')); await warte(2); ck('Foto gelesen: danach gelöscht, Feld leer', s.log.foto === 1 && fo.value === '' && s.msg() === 'kw.imp.keinCode', [s.log.foto, s.msg()]);
    let geklickt = 0; s.$('kwDateiEin').click = () => { geklickt++; }; s.$('kwDateiEin').value = 'alt'; s.klick('kwDatei'); ck('„Datei öffnen“: Auswahl geöffnet, Meldung weg', geklickt === 1 && s.$('kwDateiEin').value === '' && s.msg() === '');
    const ohne = modul({ ui: { fotoWeg: undefined } }); Object.defineProperty(ohne.$('kwFotoEin'), 'files', { get: () => [{ size: 5, type: 'text/plain' }] }); ohne.$('kwFotoEin').dispatchEvent(new ohne.w.Event('change')); await warte(2); ck('ohne Lösch-Funktion für Fotos: kein Fehler', !ohne.fehl.length && ohne.msg() === 'kw.imp.keinCode', ohne.fehl);
  }
  for (const id of ['kwScan', 'kwDatei', 'kwDateiEin', 'kwFotoEin', 'kwImpBox', 'kwImport', 'kwImpMsg']) {
    const d0 = new JSDOM('<body>' + SEITE + '</body>').window.document; const x = d0.getElementById(id); if (id === 'kwImport') x.replaceWith(...x.childNodes); else x.remove();
    let s = null; const r = await wert(() => { s = modul({ seite: d0.body.innerHTML }); ['kwScan', 'kwDatei'].forEach((k) => { if (s.$(k)) s.klick(k); }); s.W.importLeeren(); if (id === 'kwImport') return s.oeffnen(INH); return 'ok'; });
    ck('Seitenteil ' + id + ' fehlt: kein Absturz', (r === 'ok' || r === true) && !s.fehl.length, [r, s && s.fehl]);
  }
  // ---------- 11. Hinweis im gespeicherten Vorgang ----------
  {
    const H = (h, beratung) => { const s = modul({ beratung: beratung !== false }), b = s.$('her'); b.textContent = 'alt'; const r = s.W.herkunftHinweis(b, typeof h === 'string' ? h : J(h), () => s.log.offen.push('weg')); return { r, b, s, t: b.textContent }; };
    for (const [was, h] of [['kein Text', 'kaputt'], ['andere Version', { v: 2, von: 'rs' }], ['nichts zu sagen', { v: 1 }], ['unbekannte Angaben', { v: 1, l: 'xx', von: 'yy', fremd: 5 }], ['unbekannte Stellen', { v: 1, fremd: [{ id: 'quatsch', n: 1 }, { id: 'p', n: 0 }, { id: 'p', n: '1' }, null] }]]) { const x = H(h); ck('Herkunft, ' + was + ': false, leer, verborgen', x.r === false && x.t === '' && x.b.hidden, [x.r, x.t]); }
    const a = H({ v: 1, von: 'rs', datum: '2026-12-05', l: 'tr' }); ck('von Ratsuchenden: Überschrift mit Datum, Sprache', a.r === true && !a.b.hidden && a.t.includes('kw.herkunft.h{"datum":"05.12.2026"}') && a.t.includes('kw.imp.fremd.latein'), a.t);
    a.s.klick('kwHerkunftWeg'); ck('ausblenden', a.b.hidden && a.b.textContent === '' && a.s.log.offen.join() === 'weg'); ck('ohne Beratungsmodus: nichts', H({ v: 1, von: 'rs' }, false).r === false);
    const b = H({ v: 1, l: 'de' }, false); ck('nur Sprache Deutsch (erste der Liste), nicht von Ratsuchenden: ohne Überschrift', b.r === true && !b.t.includes('kw.herkunft.h') && !b.t.includes('kw.sp.'), b.t);
    for (const id of ['name', 'state', 'haushalt']) { const x = H({ v: 1, fremd: [{ id, n: 2 }] }, false); ck('fremde Schrift in ' + id + ': genannt', x.r === true && x.t.includes('kw.ft.' + id + '{"n":"2"}') && !x.t.includes('kw.herkunft.h'), x.t); }
    ck('ohne Datum: Strich', H({ v: 1, von: 'rs' }).t.includes('"datum":"–"')); const s = modul(), u = modul({ ohneInit: true }); ck('kein Kasten, Modul nicht gestartet: false', (await wert(() => s.W.herkunftHinweis(null, '{}'))) === false && (await wert(() => u.W.herkunftHinweis(u.$('her'), J({ v: 1, von: 'rs' })))) === false);
  }
  // ---------- 12. Datei direkt öffnen (Android/iOS) ----------
  const URLA = 'content://anbieter/1', URLB = 'content://anbieter/2', URLI = 'file:///var/mobile/Documents/Inbox/Mein%20Fall.solo', DATEI = W0.datei(await W0.packenProbe(INH));
  ck('erlaubte Adressen', W0.nativErlaubt(URLA) && !W0.nativErlaubt('') && !W0.nativErlaubt({}) && !W0.nativErlaubt(undefined) && !W0.nativErlaubt('content://a/' + 'x'.repeat(4096)) && W0.nativErlaubt('content://a/' + 'x'.repeat(4000)) && !W0.nativErlaubt('content://a/b c') && W0.nativErlaubt(URLI, true) && !W0.nativErlaubt('', true));
  ck('Eingangsordner von iOS: nur echte, kein „..“', W0.nativKopie(URLI) && !W0.nativKopie('../Documents/Inbox/x.solo') && !W0.nativKopie('file:///a/../Documents/Inbox/x.solo') && !W0.nativKopie('file:///Documents/x.solo'));
  const nat = (opt) => {
    const o = Object.assign({ ios: false, speicher: {}, dateien: [] }, opt), s = modul(o.modul), N = { gelesen: [], weg: [], verz: [], h: null };
    const fs = { readFile: async (x) => { N.gelesen.push(x); return o.lesen ? o.lesen(x) : { data: DATEI }; }, deleteFile: async (x) => { N.weg.push(x.path); }, readdir: async (x) => { N.verz.push(x.path); return { files: x.path === '' ? (o.oben || [{ name: 'Inbox', type: 'directory' }]) : o.dateien }; } };
    if (o.stat) fs.stat = async () => o.stat.wert; (o.ohne || []).forEach((k) => delete fs[k]);
    const n0 = { app: { addListener: (x, f) => { N.h = f; if (o.sofort) f({ url: o.sofort }); }, getLaunchUrl: async () => (o.start ? { url: o.start } : null) }, ios: o.ios, fs: o.keinFs ? null : fs, merker: o.ohneMerker ? null : { getItem: (k) => o.speicher[k] || null, setItem: (k, v) => { o.speicher[k] = v; } } };
    return { s, N, o, start: () => s.W.nativInit(n0), auf: (u, b) => s.W.nativOeffnen(u, b) };
  };
  {
    const x = nat(); ck('vor dem Start: false', (await wert(() => x.auf(URLA))) === false); await x.start(); ck('geöffnet: Vorschau, höchstens Grenze + 1 gelesen', (await x.auf(URLA)) === true && !!x.s.$('kwImpTeile') && x.N.gelesen[0].length === W0.MAX_DATEI + 1);
    ck('gleich noch einmal gemeldet: nicht doppelt; unerlaubte Adresse: false', (await x.auf(URLA)) === false && x.N.gelesen.length === 1 && (await x.auf('http://a/b')) === false);
    await x.auf(URLB); const echt = Date.now; let uhr = echt() + 60000; Date.now = () => uhr; // testguete: ok Uhr wird hier verstellt
    try {
      ck('nach einer anderen Datei, beim Start gemeldet: alte nicht wieder', (await x.auf(URLA, true)) === false); ck('später bewusst noch einmal geöffnet: geht', (await x.auf(URLA)) === true);
      uhr += 5000; ck('… und gleich danach nicht doppelt', (await x.auf(URLA)) === false); ck('gemerkt: je Adresse ein Eintrag', JSON.parse(x.o.speicher['solo.geoeffnet']).length === 2, x.o.speicher);
      uhr += 60000; const y = nat({ speicher: x.o.speicher, start: URLA }); await y.start(); ck('Neuladen der Seite: alte Startadresse nicht wieder geöffnet', y.N.gelesen.length === 0);
    } finally { Date.now = echt; }
    const z = nat({ ohneMerker: true }); await z.start(); const r = await Promise.all([z.auf(URLA), z.auf(URLA)]); ck('zweimal gleichzeitig ohne Sitzungsspeicher: einmal gelesen', r.join() === 'true,false' && z.N.gelesen.length === 1, r);
  }
  for (const [was, w, gelesen] of [['unbekannt (null)', null, 1], ['0', { size: 0 }, 1], ['als Text', { size: '99999999999' }, 1], ['negativ', { size: -1 }, 1], ['zu groß', { size: W0.MAX_DATEI + 1 }, 0]]) { const x = nat({ stat: { wert: w } }); await x.start(); const r = await wert(() => x.auf(URLA)); ck('Größe ' + was + ': ' + (gelesen ? 'lesen' : 'nicht lesen'), r === !!gelesen && x.N.gelesen.length === gelesen, [r, x.N.gelesen.length]); }
  for (const [was, antw] of [['leer', null], ['ohne Text', { data: 5 }]]) { const x = nat({ lesen: () => antw }); await x.start(); ck('Antwort ' + was + ': false mit Meldung', (await wert(() => x.auf(URLA))) === false && x.s.msg() === 'kw.imp.f.format', x.s.msg()); }
  for (const o of [{ keinFs: true }, { ohne: ['readFile'] }]) { const x = nat(o); await x.start(); ck('Lesen nicht möglich: false mit Meldung', (await wert(() => x.auf(URLA))) === false && x.s.msg() === 'kw.f.technik'); }
  {
    const x = nat({ ios: true, dateien: ['a.solo', { name: 'b.solo' }, { name: 'c.pdf' }, null, 5, { x: 1 }, '/d.solo', 'e/f.solo'] }); await x.start(); ck('iOS: nur eigene Reste gelöscht', x.N.weg.join() === 'Inbox/a.solo,Inbox/b.solo', x.N.weg);
    ck('iOS: Kopie nach dem Öffnen gelöscht, ohne Längengrenze gelesen', (await x.auf(URLI)) === true && x.N.weg.includes(URLI) && x.N.gelesen[0].length === undefined);
    let ja; const y = nat({ ios: true, sofort: URLI, lesen: () => new Promise((r) => { ja = r; }), dateien: ['Mein Fall.solo', 'Mein%20Fall.solo', 'rest.solo'] }); await y.start(); ck('iOS: gerade geöffnete Datei nicht weggeräumt', y.N.weg.join() === 'Inbox/rest.solo', y.N.weg); ja({ data: DATEI }); await warte(5);
    const z = nat({ ios: true, sofort: 'file:///Documents/Inbox/%E0%A4%A.solo', lesen: () => new Promise(() => {}), dateien: ['rest.solo'] }); await z.start(); ck('iOS: Name der offenen Datei unlesbar: lieber nichts löschen', z.N.weg.length === 0, z.N.weg);
    for (const [was, oben, da] of [['als Text', ['Inbox'], 1], ['ohne Art', [{ name: 'Inbox' }], 1], ['ist eine Datei', [{ name: 'Inbox', type: 'file' }], 0], ['fehlt', ['Andere', null], 0]]) { const q = nat({ ios: true, oben, dateien: ['r.solo'] }); await q.start(); ck('iOS: Eingangsordner ' + was, q.N.weg.length === da && q.N.verz.length === 1 + da, q.N); }
    const a = nat({ dateien: ['r.solo'] }); await a.start(); ck('Android: Eingangsordner nie angefasst', a.N.verz.length === 0); const k = nat({ ios: true, ohne: ['deleteFile'], dateien: ['r.solo'] }); await k.start(); ck('iOS ohne Löschen: gar nicht erst lesen', k.N.verz.length === 0);
    ck('iOS ohne Dateizugriff: Start klappt', (await wert(() => nat({ ios: true, keinFs: true }).start())) === undefined && (await wert(() => nat({ ios: true, ohne: ['readdir'] }).start())) === undefined);
  }
  // ---------- Auszug „Brief prüfen“ (lotse.pruefung) allein: was geht mit, was bleibt hier ----------
  // Vollerhebung 22.12.2026 (Lauf 51055680288). [wg-auszug]
  {
    const P = (x, n) => J(Object.assign({ v: 1 }, x, n === undefined ? {} : { n })), aus = (v, ohne) => { const r = W0.pruefungAuszug(v, ohne); return r === null ? null : JSON.parse(r); };
    const pf = (st) => ({ f: { 'pf-datum': ['2026-12-01', {}] }, st }), KARTEN = [{ id: 'hand', auto: false }, { id: 'ohne' }, { id: 'auto', auto: true }, { id: 'fest', fest: true }, { id: 'typ', typ: 'x' }];
    const ids = (o) => o && o.pf.st.pf.karten.map((k) => k.id).join();
    ck('[wg-auszug] nichts übrig: kein Auszug', aus(P({})) === null && aus(P({ bs: { f: {}, st: { fremd: true } } })) === null && aus(P({}, { eigen: 1 })) === null);
    ck('[wg-auszug] Angabe zum Namen (n) geht mit, sonst fehlt sie', J(aus(P({ bs: { f: {} } }, { eigen: true })).n) === '{"eigen":true}' && !('n' in aus(P({ bs: { f: {} } }))) && !('n' in aus(P({ bs: { f: {} } }, 'text'))) && !('n' in aus(P({ bs: { f: {} } }, null))));
    ck('[wg-auszug] mit Pflege-Einschätzung: alle Karten', ids(aus(P({ pf: pf({ pf: { eigen: { a: 1 }, karten: KARTEN } }) }), false)) === 'hand,ohne,auto,fest,typ');
    const o = aus(P({ pf: pf({ pf: { eigen: { a: 1 }, karten: KARTEN } }) }), true); ck('[wg-auszug] ohne Pflege-Einschätzung: nur selbst geschriebene Karten', ids(o) === 'hand,ohne' && !('eigen' in o.pf.st.pf), o);
    // Empfang: Teile abwählen
    const daten = { 'lotse.state': ST({ miete: 500 }), 'lotse.pruefung': P({ pf: pf({ pf: { eigen: { a: 1 }, karten: KARTEN } }) }) }, pc = J({ schaetzung: { pg: 2, punkte: 30 } });
    for (const [was, mit, ab, soll] of [['Einschätzung dabei und gewählt', true, false, 'hand,ohne,auto,fest,typ'], ['Einschätzung dabei, abgewählt', true, true, 'hand,ohne'], ['keine Einschätzung in der Datei', false, false, 'hand,ohne,auto,fest,typ']]) {
      const d = Object.assign({}, daten, mit ? { 'lotse.pflegecheck': pc } : {}), s = modul(); const ok = await s.oeffnen(VG(d)), hak = [...s.d.querySelectorAll('#kwImpTeile input[data-kwimp]')];
      hak.forEach((h) => { h.checked = !(ab && (h.getAttribute('data-ids') || h.getAttribute('data-kwimp')).split(' ').includes('lotse.pflegecheck')); });
      s.klick('kwImpSpeichern');
      const imp = s.log.imp[0]; ck('[wg-auszug] Empfang, ' + was, !!imp && ids(JSON.parse(imp.daten['lotse.pruefung'])) === soll, [ok, s.msg(), imp && imp.daten]);
    }
  }
  // ---------- Vollerhebung weitergabe.js, Rest (Lauf 51055680288, Issue #434). [wg-auszug2] ----------
  {
    const P = (x, n) => J(Object.assign({ v: 1 }, x, n === undefined ? {} : { n })), aus = (v, ohne) => { const r = W0.pruefungAuszug(v, ohne); return r === null ? null : JSON.parse(r); };
    let r;
    // Fremde Feldnamen in einem Teil fallen weg; Teil ohne Felder-Objekt: kein Absturz
    r = aus(P({ bs: { f: { 'bs-zahl': ['500', {}], 'ga-zahl': ['9', {}] } } }));
    ck('[wg-auszug2] Felder eines anderen Teils gehen nicht mit', !!r && J(Object.keys(r.bs.f)) === '["bs-zahl"]', r);
    r = await wert(() => aus(P({ bs: { z: [], st: {} } })));
    ck('[wg-auszug2] Teil ohne Felder: kein Absturz, Teil bleibt', !!r && typeof r === 'object' && 'bs' in r, r);
    // Pflege-Teil ohne Angaben zur Person: kein Absturz; andere Teile mit Pflege-Angaben werden nicht als Pflege behandelt
    r = await wert(() => aus(P({ pf: { f: { 'pf-datum': ['2026-12-01', {}] }, st: {} } }), true));
    ck('[wg-auszug2] Pflege ohne st.pf: kein Absturz', !!r && typeof r === 'object' && 'pf' in r, r);
    r = await wert(() => aus(P({ bs: { f: {}, st: { pf: { wer: { akt: 'A', eig: 'B' }, karten: [{ id: 'k', wer: 'X' }] } } } })));
    ck('[wg-auszug2] Bescheid-Teil mit „pf“-Feld: nicht als Pflege gekürzt', !!r && typeof r === 'object' && J(r.bs.st.pf.karten) === '[{"id":"k","wer":"X"}]', r);
    // Gleiche Personen: nur Paare zur offenen Person (zweiter Eintrag), kaputte Einträge fallen weg
    r = aus(P({ pf: { f: {}, st: { pf: { wer: { akt: 'A', eig: 'A', pers: [{ n: 'B' }], gleich: [['x', 'A'], ['A', 'y'], ['z', 'B'], 'kaputt', null] } } } } }));
    ck('[wg-auszug2] „gleich“: nur Paare mit der offenen Person an zweiter Stelle', !!r && J(r.pf.st.pf.wer.gleich) === '[["x","A"]]' && J(r.pf.st.pf.wer.pers) === '[]', r && r.pf.st.pf.wer);
    // Ohne Pflege-Einschätzung: aus dem Check übernommene Felder (ausCheck) richtig behandeln, kaputte Einträge ohne Absturz
    r = await wert(() => aus(P({ pf: { f: { 'pf-alter': ['70'], 'pf-monate': ['6', { ausCheck: '6' }] }, st: { pf: {} } } }), true));
    ck('[wg-auszug2] ohne Einschätzung: Feld ohne Zusatz bleibt, aus dem Check übernommenes fällt weg, kein Absturz', !!r && typeof r === 'object' && J(r.pf.f['pf-alter']) === '["70"]' && !('pf-monate' in r.pf.f), r);
    r = aus(P({ pf: { f: { 'pf-alter': ['71', { ausCheck: '70' }] }, st: { pf: {} } } }), true);
    ck('[wg-auszug2] ohne Einschätzung: selbst geändertes Feld bleibt ohne Check-Merker', !!r && J(r.pf.f['pf-alter']) === '["71",{}]', r);
    // Zusammenstellen: Prüf-Eingaben nur wegen „Angaben“, nicht wegen eines anderen ungültigen Teils abwählen; ohne Pflege-Einschätzung in den Daten bleiben alle Karten
    const pr = P({ pf: { f: { 'pf-datum': ['2026-12-01', {}] }, st: { pf: { karten: [{ id: 'hand' }, { id: 'auto', auto: true }] } } } });
    const dat = { 'lotse.state': ST({ miete: 500 }, { name: 'Mara Muster', strasse: 'Testweg 1', ort: '90402 Nürnberg' }), 'lotse.pruefung': pr, 'lotse.antraege': J({ a: { kaputt: 5 } }) };
    const teile = W0.vorgangTeile(dat), kaputt = teile.find((x) => x.id === 'antraege');
    ck('[wg-auszug2] Testaufbau: ein Teil ist ungültig, Angaben gültig', !!kaputt && kaputt.ok === false && teile.some((x) => x.id === 'state' && x.ok), teile);
    const bau = (wahl) => { const v = W0.vorgangBauen(dat, wahl); return v && v.daten && v.daten['lotse.pruefung'] ? JSON.parse(v.daten['lotse.pruefung']) : null; };
    const mit = bau({ p: true, state: true, pruefung: true, antraege: true });
    ck('[wg-auszug2] anderer ungültiger Teil: Prüf-Eingaben gehen trotzdem mit', !!mit, W0.vorgangBauen(dat, { p: true, state: true, pruefung: true }));
    ck('[wg-auszug2] keine Pflege-Einschätzung in den Daten, Haken dafür aus: alle Karten bleiben', !!mit && mit.pf.st.pf.karten.map((k) => k.id).join() === 'hand,auto' && (bau({ p: true, state: true, pruefung: true, pflegecheck: false }) || { pf: { st: { pf: { karten: [] } } } }).pf.st.pf.karten.length === 2);
    ck('[wg-auszug2] Gegenprobe: „Angaben“ ab → keine Prüf-Eingaben', bau({ p: true, state: false, pruefung: true }) === null);
    // Formatversion: nur mit Höherstufung (pfh) eine 2, sonst keine
    const fv = async (sch) => { const p = await W0.packenProbe(VG({ 'lotse.schreiben': J({ v: 1, e: sch }) })), b = Buffer.from(W0.unb64url(p.slice(5)).subarray(2)); let t; try { t = require('zlib').inflateRawSync(b).toString('utf8'); } catch (e) { t = b.toString('utf8'); } const m = /"fv":(\d+)/.exec(t); return m ? +m[1] : 0; };
    const WS = { art: 'pf', text: 'Widerspruch', datum: '2026-12-19' }, HS = { art: 'pfh', text: 'Antrag auf Höherstufung', datum: '2026-12-19' };
    ck('[wg-auszug2] Formatversion: ohne Höherstufung keine fv, mit Höherstufung fv 2', (await fv([WS])) === 0 && (await fv([WS, HS])) === 2, [await fv([WS]), await fv([WS, HS])]);
    // Empfang: Prüf-Eingaben ohne Namensangabe sind gültig, mit kaputter Namensangabe nicht
    const hin = async (i) => { try { return await W0.auspacken(await W0.packenProbe(i), null); } catch (e) { return 'Fehler ' + (e.art || e.message); } };
    const dP = (n) => VG({ 'lotse.state': ST({ miete: 500 }), 'lotse.pruefung': P({ bs: { f: { 'bs-zahl': ['500', {}] } } }, n) });
    const ohneN = await hin(dP()), mitN = await hin(dP({ eigen: true })), kaputtN = await hin(dP('text')), fremdN = await hin(dP({ eigen: true, name: 'Mara Muster' }));
    ck('[wg-auszug2] Empfang: Prüf-Eingaben ohne und mit gültiger Namensangabe kommen an', !!ohneN.daten && !!ohneN.daten['lotse.pruefung'] && !!mitN.daten && !!mitN.daten['lotse.pruefung'], [ohneN, mitN]);
    ck('[wg-auszug2] Empfang: kaputte Namensangabe wird abgewiesen', typeof kaputtN === 'string' || !kaputtN.daten || !kaputtN.daten['lotse.pruefung'], kaputtN);
    ck('[wg-auszug2] Empfang: Namensangabe mit fremdem Feld (z. B. Klarname) wird abgewiesen', typeof fremdN === 'string' || !fremdN.daten || !fremdN.daten['lotse.pruefung'], fremdN);
  }
  console.log((fehler ? 'FEHLER: ' : 'OK: ') + '[weitergabe-modul] ' + (n - fehler) + ' von ' + n + ' Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
