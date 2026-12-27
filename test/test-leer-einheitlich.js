// [leer-einheitlich] Fehlerart „Leer-Erkennung nur am Check“ (Prüfrunde 5, 15.12.2026; F1 ernst: „Neuer Fall“ benannte einen Fall MIT Frist/Bescheid um,
// statt einen neuen leeren anzulegen – die Daten des unbekannten Ratsuchenden landeten im neuen Fall; F2 klein: Farbmarke „Check“ bei leerem Check-Stand;
// F4 klein: Kennzahl „Fristen in 7 Tagen“ rot auch bei 0). Auftrag an den Test: „Finde Fehler“.
//  - [leer-einheitlich-einheit] Weitergabe.vorgangLeer (gemeinsame Leer-Prüfung für Umbenennen, Fallliste, Farbmarken, Weitergabe): JEDER Schlüssel aus
//    Vorgaenge.DATEN hat hier einen Fall mit echter Angabe (→ nicht leer) – ein neuer Speicherschlüssel ohne Eintrag lässt den Test rot werden;
//    Gegenprobe: Standardwerte (1 Erwachsener, 0 Kinder, leere Listen, {}) → leer.
//  - [leer-einheitlich-privat] / [leer-einheitlich-berater] je Datenart: ein unbenannter Vorgang mit dieser Angabe → „Neuer Vorgang“/„Neuer Fall“ → 2 Vorgänge,
//    die Angabe bleibt im unbenannten, der neue ist leer. Gegenprobe: ganz leer bzw. nur leerer Check-Stand → nur benannt (1 Vorgang).
//    Dazu nicht gespeicherte Eingaben in der Bescheid-Prüfung (Feld getippt) → 2 Vorgänge.
//  - [leer-einheitlich-felder] Nachprüfung Fable PR #373: Leer-Prüfung über die Felder selbst (programmatisch/Foto/„Beispiel laden“ gefüllt,
//    eingefügter Text, laufende Pflege-Einschätzung) mit Gegenproben (nur geöffnet, Sprachwechsel, leere Dateiauswahl).
//  - [leer-einheitlich-marke] Farbmarke „Check“ nur bei echten Check-Angaben (F2). [leer-einheitlich-kpi] Kennzahl rot nur bei > 0 (F4).
// Aufruf: UMFANG=start node scripts/build.js && node test/test-leer-einheitlich.js
'use strict';
const K = require('./kette-hilfe.js');
const TL = require('./profi-testlizenz.js');
const W = require('../src/weitergabe.js');
const V = require('../src/vorgaenge.js');
const { ck, ende } = K.pruefer('leer-einheitlich');
const J = JSON.stringify;
const tagIn = (d) => { const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); };
const LEER_S = { adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0, ek1Art: '', miete: '', uvgWechsel: false, autoBraucht: false, bezug: {} };

// Je Speicherschlüssel: echte Angabe (voll) und Standard ohne Angabe (leer, null = kein eigener Leerwert)
const ARTEN = {
  'lotse.state': [J({ s: Object.assign({}, LEER_S, { miete: '700' }), p: {}, e: true }), J({ s: LEER_S, p: { name: '' }, e: true })],
  'lotse.state#person': [J({ s: LEER_S, p: { name: 'Frau X' }, e: false }), null],
  'lotse.state#kontoauszug': [J({ s: Object.assign({}, LEER_S, { ek1Art: 'alg', ek1Netto: '800' }), p: {}, e: true }), null],
  'lotse.einfach': [J({ es: { arbeit: 'ja' } }), J({ es: { arbeit: '' } })],
  'lotse.pflegecheck': [J({ antworten: { m1: 2 }, schaetzung: null }), J({ antworten: null, schaetzung: null })],
  'lotse.pfaendung': [J({ art: 'pkonto', netto: '1500' }), J({ art: '', netto: '' })],
  'lotse.haushalt': [J({ v: 1, e: [{ b: 50 }] }), J({})],
  'lotse.haken': [J({ wohngeld: true }), J({})],
  'lotse.ausziehen': [J({ h: { k1: true } }), J({})],
  'lotse.fristliste': [J({ v: 1, e: [{ id: 'f1', art: 'eigen', titel: 'Widerspruch', basis: { fest: tagIn(20) }, neu: 1 }] }), J({ v: 1, e: [] })],
  'lotse.schulden': [J({ v: 1, e: [{ g: 'X', b: 100 }] }), J({})],
  'lotse.beratung-haken': [J({ a: true }), J({})],
  'lotse.klient-blatt': [J({ v: 1, abschnitte: [{ t: 'x' }] }), null],
  'lotse.antraege': [J({ v: 1, a: { wohngeld: { s: 'ab' } } }), J({ v: 1, a: {} })],
  'lotse.herkunft': [J({ l: 'ar' }), null],
  'lotse.schreiben': [J({ v: 1, e: [{ art: 'wg', text: 'Widerspruch …' }] }), J({ v: 1, e: [] })],
  'lotse.haushalt.defekt': ['{kaputt', null],
  'lotse.schulden.defekt': ['{kaputt', null],
  'lotse.ausziehen.defekt': ['{kaputt', null],
  // Eingaben der Bescheid-Prüfung im Fall (F7, 20.12.2026; Test [pruefung-fall]): wird nur mit Angaben gespeichert, sonst entfernt
  'lotse.pruefung': [J({ v: 1, wg: { f: { 'wg-b-kalt': ['512'] }, z: [], st: {} } }), null],
  'lotse.pruefung.defekt': ['{kaputt', null],
  // Antrag ausfüllen lassen (src/antragsweg-app.js, 25.12.2026): wird erst bei der ersten Eingabe gespeichert; ein angefangener Antrag allein zählt als Angabe
  'lotse.akte': [J({ v: 1, zaehler: 1, personen: [{ id: 'p1', rolle: 'ich', vor: 'Mira', jn: {} }], autos: [], vermoegen: {} }), null],
  'lotse.akte-privat': [J({ iban: 'DE89370400440532013000', personen: {} }), J({ personen: {} })],
  // Merker „auch für den Check nutzen?“ (src/akte-check-app.js, 25.12.2026): gibt es nur zusammen mit einem Antrag
  'lotse.akte-check': [J({ v: 1, gesehen: { miete: 'x' }, entschieden: { miete: 'x' } }), null],
  'lotse.fallnotiz': ['Rückruf am Montag', null],
  'lotse.akte.defekt': ['{kaputt', null],
  'lotse.akte-privat.defekt': ['{kaputt', null]
};
const schl = (k) => k.split('#')[0];

function einheit() {
  ck('[leer-einheitlich-einheit] letzter Ort (lotse.ort, src/spaeter.js) ist keine Angabe → leer', W.vorgangLeer({ 'lotse.ort': 'briefe/jc' }) === true);
  V.DATEN.filter((k) => k !== 'lotse.ort').forEach((k) => ck('[leer-einheitlich-einheit] Speicherschlüssel ' + k + ' hat einen Fall im Test (neue Datenart? hier und in vorgangLeer eintragen)', Object.keys(ARTEN).some((a) => schl(a) === k)));
  for (const [a, [voll, leer]] of Object.entries(ARTEN)) {
    ck('[leer-einheitlich-einheit] ' + a + ' mit Angabe → nicht leer', W.vorgangLeer({ [schl(a)]: voll }) === false, voll);
    if (leer != null) ck('[leer-einheitlich-einheit] ' + a + ' nur Standardwerte → leer', W.vorgangLeer({ [schl(a)]: leer }) === true, leer);
  }
  const salz = 'a1'.repeat(16); // Zufallswert für die Prüfzahlen der Formulare (src/antragsweg-app.js salzNeu)
  ck('[leer-einheitlich-einheit] Nummern-Ablage nur mit Zufallswert → leer', W.vorgangLeer({ 'lotse.akte-privat': J({ personen: {}, salz }) }) === true);
  ck('[leer-einheitlich-einheit] Nummern-Ablage mit Konto und Zufallswert → nicht leer', W.vorgangLeer({ 'lotse.akte-privat': J({ iban: 'DE89370400440532013000', personen: {}, salz }) }) === false);
  ck('[leer-einheitlich-einheit] ganz ohne Angaben → leer', W.vorgangLeer({}) === true && W.vorgangLeer(null) === true);
  ck('[leer-einheitlich-einheit] Check-Marke: Standard-Check (1 Erwachsener) ist keine Angabe, Miete schon', !W.stateBefuellt(JSON.parse(ARTEN['lotse.state'][1])) && W.stateBefuellt(JSON.parse(ARTEN['lotse.state'][0])));
}

function speicher(daten, name) {
  const jetzt = Date.now(), v = { id: 'a00000000001', name: name || '', erstellt: jetzt, geaendert: jetzt, daten };
  const mem = { 'lotse.ack': '1', 'lotse.vorgaenge': J({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: v.id, liste: [v] } }) };
  for (const k in daten) mem[k] = daten[k];
  return mem;
}
const liste = (s) => s.w.__solo ? JSON.parse(s.mem['lotse.vorgaenge']).klar.liste : [];
let LIZ = null;
async function berater(mem) {
  LIZ = LIZ || await TL.testLizenzen();
  const s = K.seite(mem, { fassung: 'start', breite: 1280, html: LIZ.html(K.roh('start')) });
  await K.warte(80);
  await TL.lizenzEinlesen(s.w, LIZ.gueltig);
  K.nav(s, 'einst'); if (s.$('beratungBtn').getAttribute('aria-checked') !== 'true') s.$('beratungBtn').click();
  await K.warte(30); K.nav(s, 'start'); await K.warte(20);
  return s;
}
async function neuerFall(s, rolle, name) {
  if (rolle === 'berater') { s.$('bwNeu').click(); await K.warte(5); s.$('bwNeuName').value = name; s.$('bwNeuOk').click(); }
  else s.w.__solo.vgAnlegen(name);
  await K.warte(40);
}
function pruefeZwei(s, rolle, art, wert, marke) {
  const tag = marke || 'leer-einheitlich-' + rolle;
  const l = liste(s), neu = l.find((v) => v.name === 'Familie B'), alt = l.find((v) => v.name === '');
  ck(`[${tag}] ${art}: Neuer Fall → 2 Vorgänge (kein Umbenennen)`, l.length === 2 && !!neu && !!alt, l.map((v) => v.name));
  // lotse.state schreibt die App beim Wechsel neu (mit allen Feldern): inhaltlich vergleichen
  const gleich = (x) => (schl(art) === 'lotse.state' ? !W.vorgangLeer({ 'lotse.state': x }) && (art !== 'lotse.state#person' || JSON.parse(x).p.name === 'Frau X') : x === wert);
  if (alt && wert != null) ck(`[${tag}] ${art}: Angabe bleibt im unbenannten Vorgang`, alt.daten && gleich(alt.daten[schl(art)]), alt && alt.daten && alt.daten[schl(art)]);
  if (neu) ck(`[${tag}] ${art}: neuer Fall ohne diese Angabe`, W.vorgangLeer(Object.assign({}, neu.daten)), Object.keys(neu.daten || {}));
  ck(`[${tag}] ${art}: keine Skriptfehler`, s.errors.length === 0, s.errors.slice(0, 2));
}

async function oberflaeche() {
  // Datenarten, die in der Start-Fassung vorkommen (Haushalt/Schulden/Ausziehen/Pfändung nur Vollversion; Klient-Blatt nur Berater-Weitergabe)
  const ARTEN_UI = ['lotse.state', 'lotse.state#person', 'lotse.state#kontoauszug', 'lotse.einfach', 'lotse.pflegecheck', 'lotse.haken', 'lotse.fristliste', 'lotse.antraege', 'lotse.schreiben', 'lotse.herkunft', 'lotse.klient-blatt', 'lotse.beratung-haken'];
  for (const rolle of ['privat', 'berater']) {
    for (const art of ARTEN_UI) {
      const wert = ARTEN[art][0], mem = speicher({ [schl(art)]: wert });
      const s = rolle === 'berater' ? await berater(mem) : K.seite(mem, { fassung: 'start' });
      if (rolle === 'privat') await K.warte(80);
      await neuerFall(s, rolle, 'Familie B');
      pruefeZwei(s, rolle, art, wert);
      s.w.close();
    }
    // nicht gespeicherte Eingabe in der Bescheid-Prüfung (Wohngeld: Miete im Bescheid getippt)
    {
      const mem = speicher({});
      const s = rolle === 'berater' ? await berater(mem) : K.seite(mem, { fassung: 'start' });
      if (rolle === 'privat') await K.warte(80);
      K.tippe(s, 'wg-b-kalt', '512');
      await neuerFall(s, rolle, 'Familie B');
      pruefeZwei(s, rolle, 'Eingabe Bescheid-Prüfung (nicht gespeichert)', null);
      s.w.close();
    }
    // Nachprüfung Fable PR #373 (ernst): Prüf-Felder OHNE input/change gefüllt (programmatisch, Foto-Ergebnis, „Beispiel laden“), eingefügter Text,
    // laufende Pflege-Einschätzung (Alter getippt, noch nicht „Weiter“) → zählen als Angaben
    const klick = (s, el) => el && el.dispatchEvent(new s.w.MouseEvent('click', { bubbles: true, cancelable: true }));
    const oeffne = (s, art) => { klick(s, s.$('goBriefe')); klick(s, s.$('brief-' + art)); klick(s, s.$('elSelbst')); };
    const FUELLEN = [
      ['Bescheid-Feld programmatisch (ohne Ereignis)', (s) => { s.$('wg-b-kalt').value = '512'; }],
      ['Foto-Ergebnis in der Wohngeld-Prüfung', (s) => { oeffne(s, 'wg'); s.w.PruefpaketLesen.fuelle('wg', { felder: { 'wg-b-wg': '120' } }, null, { foto: true }); }],
      ['„Beispiel laden“ Wohngeld', (s) => { oeffne(s, 'wg'); klick(s, s.$('wg-beispiel')); }],
      ['„Beispiel laden“ Gutachten', (s) => { oeffne(s, 'pk'); klick(s, s.$('pf-beispiel')); }],
      ['Text im Antragsformular eingefügt (ohne Ereignis)', (s) => { s.$('sc-text').value = 'Antrag auf Wohngeld Name Muster'; }],
      ['laufende Pflege-Einschätzung (Alter getippt)', (s) => { if (rolle === 'berater') K.nav(s, 'start'); klick(s, s.$('goLeistungen')); klick(s, s.$('paStart')); const j = s.$('pa-jahre'); if (j) j.value = '80'; return !!j; }]
    ];
    for (const [art, fn] of FUELLEN) {
      const mem = speicher({});
      const s = rolle === 'berater' ? await berater(mem) : K.seite(mem, { fassung: 'start' });
      if (rolle === 'privat') await K.warte(80);
      const ok = fn(s); await K.warte(20);
      if (ok === false) { ck(`[leer-einheitlich-felder] ${art} (${rolle}): Vorbedingung (Feld da)`, false); s.w.close(); continue; }
      await neuerFall(s, rolle, 'Familie B');
      pruefeZwei(s, rolle, art + ' (' + rolle + ')', null, 'leer-einheitlich-felder');
      s.w.close();
    }
    // Nachprüfung Fable PR #375, A2 (ernst, Daten im falschen Fall): laufendes Einlesen gehört zu diesem Vorgang → nicht umbenennen.
    // Texterkennung wartet (Tesseract-Ersatz), dann „Neuer Fall“; danach kommt das Ergebnis und darf nicht im neuen Fall erscheinen.
    for (const [art, start] of [
      ['Kontoauszug wird gelesen', (s) => { klick(s, s.d.querySelector('[data-ka-einstieg]')); const fi = s.$('kaBild'); Object.defineProperty(fi, 'files', { value: [new s.w.Blob(['jpeg'], { type: 'image/jpeg' })], configurable: true }); fi.dispatchEvent(new s.w.Event('change', { bubbles: true })); }],
      ['Brief wird gelesen (Bild)', (s) => { oeffne(s, 'wg'); const fi = s.$('elFile'); Object.defineProperty(fi, 'files', { value: [new s.w.File(['jpeg'], 'brief.jpg', { type: 'image/jpeg' })], configurable: true }); fi.dispatchEvent(new s.w.Event('change', { bubbles: true })); }]]) {
      const mem = speicher({});
      const s = rolle === 'berater' ? await berater(mem) : K.seite(mem, { fassung: 'start' });
      if (rolle === 'privat') await K.warte(80);
      const text = '02.01.2026 Gutschrift Muster Logistik GmbH Lohn Dezember 1.850,00';
      const erg = { data: { text, words: text.split(/\s+/).map((t) => ({ text: t, confidence: 95 })) } }, wartend = [];
      s.w.Tesseract = { createWorker: () => Promise.resolve({ recognize: () => new Promise((r) => wartend.push(r)), terminate: () => Promise.resolve() }) };
      const wc = require('crypto').webcrypto; Object.defineProperty(s.w, 'crypto', { value: { subtle: wc.subtle, getRandomValues: (x) => wc.getRandomValues(x) }, configurable: true });
      s.w.URL.createObjectURL = () => 'blob:test'; s.w.URL.revokeObjectURL = () => {};
      s.w.fetch = () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new TextEncoder().encode('/*w*/return"string"==typeof t?t:t.data}/*e*/').buffer) });
      start(s);
      for (let i = 0; i < 200 && !wartend.length; i++) await K.warte(10);
      ck(`[leer-einheitlich-felder] ${art} (${rolle}): Vorbedingung Texterkennung läuft`, wartend.length > 0);
      await neuerFall(s, rolle, 'Familie B');
      pruefeZwei(s, rolle, art + ' (' + rolle + ')', null, 'leer-einheitlich-felder');
      wartend.splice(0).forEach((r) => r(erg)); await K.warte(60);
      ck(`[leer-einheitlich-felder] ${art} (${rolle}): spätes Ergebnis erscheint nicht im neuen Fall`, !/Muster Logistik/.test((s.$('ka') || {}).textContent || '') && !/Muster Logistik/.test(s.$('elText') ? s.$('elText').value : ''));
      s.w.close();
    }
    // Kürzel im Ergebnisblatt getippt → Angabe
    {
      const mem = speicher({});
      const s = rolle === 'berater' ? await berater(mem) : K.seite(mem, { fassung: 'start' });
      if (rolle === 'privat') await K.warte(80);
      s.$('ebKuerzel').value = 'A.B.';
      await neuerFall(s, rolle, 'Familie B');
      pruefeZwei(s, rolle, 'Kürzel im Ergebnisblatt (' + rolle + ')', null, 'leer-einheitlich-felder');
      s.w.close();
    }
    // Gegenproben: nur geöffnet, nichts eingegeben (alle Brief-Arten), Sprachwechsel, leere Dateiauswahl, nur Art des Briefs gewählt → weiter nur benennen
    for (const [art, fn] of [['alle Brief-Arten nur geöffnet', (s) => { for (const a of ['wg', 'jc', 'sa', 'fk', 'pk', 'vm']) oeffne(s, a); }], ['Sprache gewechselt', (s) => K.sprache(s, 'en')], ['leere Dateiauswahl (change)', (s) => K.fire(s, s.$('sc-file'), 'change')],
      ['nur Art des Briefs gewählt (Radio)', (s) => { oeffne(s, 'jc'); const r = [...s.d.querySelectorAll('[name="bs-briefart"]')].find((e) => !e.checked); if (r) r.checked = true; }]]) {
      const mem = speicher({});
      const s = rolle === 'berater' ? await berater(mem) : K.seite(mem, { fassung: 'start' });
      if (rolle === 'privat') await K.warte(80);
      fn(s); await K.warte(20);
      await neuerFall(s, rolle, 'Familie B');
      const l = liste(s);
      ck(`[leer-einheitlich-felder] Gegenprobe ${art} (${rolle}): nur benannt (1 Vorgang)`, l.length === 1 && l[0].name === 'Familie B', l.map((v) => v.name));
      s.w.close();
    }
    // Gegenproben: ganz leer und nur leerer Check-Stand → nur benennen
    for (const [art, daten] of [['ganz leer', {}], ['nur leerer Check-Stand', { 'lotse.state': ARTEN['lotse.state'][1] }], ['leere Fristliste', { 'lotse.fristliste': ARTEN['lotse.fristliste'][1] }]]) {
      const mem = speicher(daten);
      const s = rolle === 'berater' ? await berater(mem) : K.seite(mem, { fassung: 'start' });
      if (rolle === 'privat') await K.warte(80);
      await neuerFall(s, rolle, 'Familie B');
      const l = liste(s);
      ck(`[leer-einheitlich-${rolle}] Gegenprobe ${art}: der leere Standard-Vorgang wird nur benannt (1 Vorgang)`, l.length === 1 && l[0].name === 'Familie B', l.map((v) => v.name));
      s.w.close();
    }
  }
}

// Kette wie im Befund: Berater, 0 Fälle, Frist ohne Fall (über die Oberfläche gemerkt) → Neuer Fall → 2 Zeilen in der Fallliste
async function ketteFallliste() {
  const mem = speicher({ 'lotse.fristliste': ARTEN['lotse.fristliste'][0] });
  const s = await berater(mem);
  const zeilen = () => [...s.d.querySelectorAll('#bwTab tbody .bw-fall')].map((z) => z.closest('tr'));
  ck('[leer-einheitlich-berater] Kette: Fall ohne Namen mit Frist steht in der Fallliste', zeilen().length === 1);
  await neuerFall(s, 'berater', 'Familie B'); K.nav(s, 'start'); await K.warte(20);
  const t = zeilen().map((z) => z.textContent.replace(/\s+/g, ' '));
  ck('[leer-einheitlich-berater] Kette: danach 2 Zeilen – „Familie B“ ohne Frist, der Fall ohne Namen behält die Frist', t.length === 2 && t.some((x) => /Familie B/.test(x)) && !t.find((x) => /Familie B/.test(x)).includes(tagIn(20).split('-').reverse().join('.')), t);
  s.w.close();
}

// F2 Farbmarke, F4 Kennzahl
async function markeKpi() {
  const jetzt = Date.now();
  const mk = (id, name, d) => ({ id, name, erstellt: jetzt, geaendert: jetzt, daten: d });
  const l = [mk('b00000000001', 'Familie A', { 'lotse.state': ARTEN['lotse.state'][1], 'lotse.fristliste': J({ v: 1, e: [{ id: 'f', art: 'eigen', titel: 'X', basis: { fest: tagIn(40) }, neu: 1 }] }) }),
    mk('b00000000002', 'Herr B', { 'lotse.state': ARTEN['lotse.state'][1] }),
    mk('b00000000003', 'Frau C', { 'lotse.state': ARTEN['lotse.state'][0] })];
  const mem = { 'lotse.ack': '1', 'lotse.vorgaenge': J({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: l[0].id, liste: l } }) };
  for (const k in l[0].daten) mem[k] = l[0].daten[k];
  const s = await berater(mem);
  const zeile = (n) => { const z = [...s.d.querySelectorAll('#bwTab tbody .bw-fall')].find((x) => x.textContent.includes(n)); return z ? z.closest('tr') : null; };
  ck('[leer-einheitlich-marke] „Familie A“ (nur Frist, leerer Check-Stand): keine Marke „Check“', zeile('Familie A') && !zeile('Familie A').querySelector('.bw-m-check'));
  ck('[leer-einheitlich-marke] „Herr B“ (nur leerer Check-Stand): keine Marke „Check“', zeile('Herr B') && !zeile('Herr B').querySelector('.bw-m-check'));
  ck('[leer-einheitlich-marke] Gegenprobe „Frau C“ (Miete im Check): Marke „Check“', zeile('Frau C') && !!zeile('Frau C').querySelector('.bw-m-check'));
  ck('[leer-einheitlich-kpi] 0 Fristen in 7 Tagen: Kennzahl nicht rot', s.$('bwKpiFristen') && s.$('bwKpiFristen').textContent.trim().startsWith('0') && !s.$('bwKpiFristen').classList.contains('bw-kpi-frist'));
  s.w.close();
  l[1].daten['lotse.fristliste'] = J({ v: 1, e: [{ id: 'g', art: 'eigen', titel: 'Y', basis: { fest: tagIn(3) }, neu: 1 }] });
  const mem2 = { 'lotse.ack': '1', 'lotse.vorgaenge': J({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: l[0].id, liste: l } }) };
  for (const k in l[0].daten) mem2[k] = l[0].daten[k];
  const s2 = await berater(mem2);
  ck('[leer-einheitlich-kpi] Gegenprobe 1 Frist in 7 Tagen: Kennzahl rot', s2.$('bwKpiFristen') && s2.$('bwKpiFristen').classList.contains('bw-kpi-frist'));
  s2.w.close();
}

(async () => {
  einheit();
  await oberflaeche();
  await ketteFallliste();
  await markeKpi();
  ende();
})().catch((e) => { console.log('FAIL [leer-einheitlich] Abbruch: ' + (e && e.stack)); process.exit(1); });
