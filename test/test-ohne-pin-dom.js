// SoLo ohne PIN in der gebauten Seite (Entscheidung David 28.12.2026). Aufruf (nach node scripts/build.js): node test/test-ohne-pin-dom.js
//  [ohne-pin-seiten] Hilfe, Sicherheit und Daten, Mein Ordner, Fachkräfte: in allen 13 Sprachen, Einfacher Sprache nirgends „PIN“, nirgends ein Feld für eine PIN.
//  [ohne-pin-alt]    Speicherstände älterer Testfassungen mit PIN (test/daten/speicher-alt-pin.json, mit dem alten Code erzeugt): kein Absturz, nichts still gelöscht, verständliche
//                    Meldung, „Neu beginnen“ erst nach Tipp und Rückfrage; auch wenn die Ansicht für Ratsuchende gemerkt war.
//  [rs-rueckweg]     „Ansicht für Ratsuchende“: geht sofort an; Hinweis bei mehreren Fällen; Rückweg am Ende jeder Seite, nie gesperrt, auch nach Neustart; führt in den gezeigten Fall.
//  [fotos-schutz]    Bildschirmfoto- und Vorschau-Schutz ist ein eigener Schalter (hing früher an der PIN).
'use strict';
const fs = require('fs'), path = require('path'), K = require('./kette-hilfe.js'), TL = require('./profi-testlizenz.js'), V = require('../src/vorgaenge.js');
const { ck, ende } = K.pruefer('ohne-pin-dom'), ALT = JSON.parse(fs.readFileSync(path.join(__dirname, 'daten/speicher-alt-pin.json'), 'utf8'));
const PIN = /(?<![\p{L}\p{N}])(?:PIN|ПИН|ПІН|پین|پِن)(?![\p{L}\p{N}])/u, SPRACHEN = ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'];
const CHECK = (name) => JSON.stringify({ s: { adults: 1, kids: 1, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 900, ek1Netto: 750, miete: 620, bezug: {}, plz: '91054' }, p: { name }, e: true });
const fall = (id, name, daten) => ({ id: id.padStart(12, '0'), name, erstellt: 1, geaendert: 1, daten: daten || {} }), ID = (x) => x.padStart(12, '0'), kopie = (o) => JSON.parse(JSON.stringify(o));
const grund = (extra) => Object.assign({ 'lotse.ack': '1', 'lotse.checkWeg': 'alles' }, extra);
const faelle = (liste) => { const d = liste[0].daten, m = { 'lotse.vorgaenge': JSON.stringify({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: liste[0].id, liste: liste.map((v, i) => (i ? v : Object.assign({}, v, { daten: null }))) } }) }; Object.keys(d).forEach((k) => { m[k] = d[k]; }); return m; };
let LIZ = null;
async function start(mem, opt) {
  opt = opt || {}; const s = K.seite(mem, { fassung: 'start', breite: opt.breite || 390, confirm: opt.confirm, html: (opt.frisch ? '<script>window.__SOLO_FRISCH__ = true;</script>' : '') + (opt.vor || '') + LIZ.html(K.roh('start')) });
  await K.bis(() => s.w.__solo && s.w.SoloProfi && s.w.SoloProfi.geladen && s.w.SoloProfi.geladen()); await K.warte(80); return s;
}
const berater = (extra) => grund(Object.assign({ 'lotse.beratung': '1', 'lotse.profi': LIZ.gueltig }, extra)), ansicht = (s) => s.w.__solo.nav().ansicht;
(async () => {
  LIZ = await TL.testLizenzen();
  // ---------- [ohne-pin-seiten] ----------
  { const mem = berater(faelle([fall('a1', 'Fall Mira', { 'lotse.state': CHECK('Mira') }), fall('b2', 'Fall Zwei', { 'lotse.state': CHECK('Zwei') })])), s = await start(mem);
    const pruefe = async (wo) => { const text = () => { const k = s.d.body.cloneNode(true); k.querySelectorAll('script, style, template').forEach((e) => e.remove()); return k.textContent; }, i = text().search(PIN);
      ck('[ohne-pin-seiten] ' + wo + ': nirgends „PIN“', i < 0 || /Ausweis/.test(text().slice(i - 300, i)), i < 0 ? '' : text().slice(i - 80, i + 40)); };
    for (const l of SPRACHEN.concat('einfach')) {
      if (l === 'einfach') { K.sprache(s, 'de'); await K.warte(30); s.$('einfacheSpracheBtn').click(); } else { K.sprache(s, l); await K.bis(() => s.$('app').getAttribute('lang') === l); }
      for (const [a, u] of [['einst', 'sicher'], ['einst', 'fach'], ['ordner', ''], ['start', ''], ['leistungen', '']]) s.w.__solo.unterseite(a, u);
      s.w.Bausteine.hilfeOeffnen(); await K.warte(20); await pruefe(l); s.w.Bausteine.hilfeSchliessen(false);
      ck('[ohne-pin-seiten] ' + l + ': kein Feld für eine PIN', ![...s.d.querySelectorAll('input[type="password"], input[inputmode="numeric"][maxlength="12"]')].length);
      ck('[ohne-pin-seiten] ' + l + ': kein roher Textschlüssel', !/\b(?:vg\.|rs\.|sich\.|kw\.imp\.)[a-zA-Z.]+\b/.test(s.d.body.textContent.replace(/<[^>]*>/g, '')) || !/\b(?:vg|rs|sich)\.[a-z]+\.[a-z]/i.test([...s.d.querySelectorAll('main *')].filter((e) => !e.children.length && e.tagName !== 'SCRIPT').map((e) => e.textContent).join(' ')));
    }
    ck('[ohne-pin-seiten] keine Fehler', !s.errors.length, s.errors[0]); s.w.close(); }
  // ---------- [ohne-pin-alt] ganze Fassung mit App-PIN ----------
  for (const [was, extra] of [['Ratsuchende', {}], ['Beratung', null], ['Ansicht für Ratsuchende gemerkt', { 'lotse.rsAnsicht': '1' }]]) {
    const mem = extra && !extra['lotse.rsAnsicht'] ? grund(kopie(ALT.ganz)) : berater(Object.assign(kopie(ALT.ganz), extra || {})), vorher = mem['lotse.vorgaenge']; let ja = false;
    const s = await start(mem, { confirm: () => ja, frisch: true }), box = s.$('vgAlt');
    ck('[ohne-pin-alt] ' + was + ': verständliche Meldung statt Absturz', !!box && !box.hidden && /älteren Testfassung/.test(box.textContent) && /Gelöscht wurde nichts/.test(box.textContent) && !s.errors.length, s.errors[0] || (box && box.textContent));
    ck('[ohne-pin-alt] ' + was + ': dahinter nichts bedienbar, kein Eingabefeld', s.$('app').inert === true && !box.querySelector('input'));
    s.w.__solo.set({ adults: 2, kids: 0 }); s.w.__solo.speichern(); await K.warte(60);
    ck('[ohne-pin-alt] ' + was + ': alter Stand unverändert, nichts überschrieben', mem['lotse.vorgaenge'] === vorher && !('lotse.state' in mem));
    s.$('vgAltNeu').click(); await K.warte(40); ck('[ohne-pin-alt] ' + was + ': Rückfrage verneint: nichts gelöscht', mem['lotse.vorgaenge'] === vorher && !box.hidden);
    ja = true; s.$('vgAltNeu').click(); await K.warte(120);
    ck('[ohne-pin-alt] ' + was + ': „Neu beginnen“: Meldung weg, App bedienbar, alter Stand weg', box.hidden && !s.$('app').inert && !/"pin"/.test(mem['lotse.vorgaenge'] || ''), mem['lotse.vorgaenge']);
    ck('[ohne-pin-alt] ' + was + ': Lizenz für Fachkräfte bleibt, Ansicht für Ratsuchende endet', extra && !extra['lotse.rsAnsicht'] ? true : !!mem['lotse.profi'] && mem['lotse.rsAnsicht'] !== '1' && s.$('rsZurueckZeile').hidden);
    s.w.__solo.set({ adults: 2, kids: 0 }); s.w.__solo.speichern(); await s.w.__solo.fertig(); ck('[ohne-pin-alt] ' + was + ': danach wird wieder gespeichert', /"adults":2/.test(mem['lotse.state'] || '')); s.w.close();
    const t = await start(mem, { frisch: true }); ck('[ohne-pin-alt] ' + was + ': nächster Start ohne Meldung', !t.$('vgAlt') && !t.errors.length, t.errors[0]); t.w.close(); }
  { const mem = grund(Object.assign(kopie(ALT.ganz), { 'lotse-lang': 'ar', 'lotse.lang': 'ar' })), s = await start(mem); await K.bis(() => s.$('vgAlt') && s.$('vgAlt').getAttribute('lang') === 'ar');
    ck('[ohne-pin-alt] Meldung in der App-Sprache (Arabisch, von rechts nach links)', s.$('vgAlt').getAttribute('dir') === 'rtl' && /SoLo/.test(s.$('vgAlt').textContent) && !/Testfassung/.test(s.$('vgAlt').textContent)); s.w.close(); }
  // ---------- [ohne-pin-alt] einzelner Vorgang mit eigener PIN ----------
  for (const [was, stand] of [['geschlossen', ALT.einzeln], ['zuletzt geöffnet', ALT.einzelnOffen]]) {
    const mem = grund(kopie(stand)); let s = await start(mem); await s.w.__solo.fertig();
    ck('[ohne-pin-alt] einzeln, ' + was + ': der andere Vorgang ist da, mit seinen Angaben', s.w.__solo.vgListe().some((v) => v.name === 'Offener Fall') && s.w.__solo.vgListe().length === 1 && /Offen Muster/.test(JSON.stringify(s.w.__solo.vgDaten(s.w.__solo.vgListe()[0].id))), s.w.__solo.vgListe());
    K.nav(s, 'ordner'); await K.warte(40); ck('[ohne-pin-alt] einzeln, ' + was + ': Meldung in „Mein Ordner“', !!s.$('vgAlte') && /älteren Testfassung/.test(s.$('vgAlte').textContent));
    s.w.__solo.vgAnlegen('Neuer'); s.w.__solo.speichern(); await s.w.__solo.fertig(); const ct = JSON.parse(stand['lotse.vorgaenge']).klar.liste.filter((v) => v.sperre)[0].sperre.ct;
    ck('[ohne-pin-alt] einzeln, ' + was + ': der verschlüsselte Vorgang bleibt gespeichert', mem['lotse.vorgaenge'].includes(ct)); s.w.close();
    s = await start(mem); await s.w.__solo.fertig(); K.nav(s, 'ordner'); await K.warte(40); ck('[ohne-pin-alt] einzeln, ' + was + ': auch nach dem Neustart gemeldet und gespeichert', !!s.$('vgAlte') && mem['lotse.vorgaenge'].includes(ct));
    s.$('vgAlteWeg').click(); await K.warte(30); ck('[ohne-pin-alt] einzeln, ' + was + ': erst Rückfrage', !!s.$('loeschFrage') && mem['lotse.vorgaenge'].includes(ct)); [...s.$('loeschFrage').querySelectorAll('button')].pop().click(); await K.warte(60); await s.w.__solo.fertig();
    ck('[ohne-pin-alt] einzeln, ' + was + ': danach weg, die anderen bleiben', !mem['lotse.vorgaenge'].includes(ct) && !s.$('vgAlte') && s.w.__solo.vgListe().some((v) => v.name === 'Offener Fall') && !s.errors.length, s.errors[0]); s.w.close(); }
  // ---------- [rs-rueckweg] ----------
  const mira = () => fall('a1', 'Fall Mira', { 'lotse.state': CHECK('Mira Muster') }), zwei = () => fall('b2', 'Klient Zyxwq', { 'lotse.state': CHECK('Zyxwq') });
  for (const breite of [390, 1280]) {
    { const mem = berater(faelle([mira()])), s = await start(mem, { breite }); s.$('rsAnBand').click(); await K.warte(60);
      ck(breite + ' ein Fall: Ansicht sofort an, ohne Hinweis', mem['lotse.rsAnsicht'] === '1' && !s.$('rsHinweis')); ck(breite + ' … zeigt das Ergebnis des Falls', ansicht(s) === 'leistungen', ansicht(s)); s.w.close(); }
    const mem = berater(faelle([mira(), zwei()])); let s = await start(mem, { breite });
    for (const knopf of ['rsAnBand', 'rsAnBtn']) {
      if (knopf === 'rsAnBtn') s.w.__solo.unterseite('einst', 'fach'); s.$(knopf).click(); await K.warte(40); const h = s.$('rsHinweis');
      ck(breite + ' ' + knopf + ', mehrere Fälle: erst der Hinweis, noch nicht an', !!h && /nicht aus der Hand/.test(h.textContent) && mem['lotse.rsAnsicht'] !== '1' && !/Zyxwq/.test(h.textContent), h && h.textContent);
      s.$('rsHinweisAb').click(); ck(breite + ' ' + knopf + ': Abbrechen schließt ihn, Fokus zurück', !s.$('rsHinweis') && s.d.activeElement === s.$(knopf) && mem['lotse.rsAnsicht'] !== '1'); }
    s.$('rsAnBand').click(); { const hT = s.$('rsHinweisT'); ck(breite + ' Hinweis: Überschrift steht im Kasten', !!hT && s.$('rsHinweis').contains(hT) && hT.textContent.trim().length > 5, hT && hT.textContent); } s.$('rsHinweisJa').click(); await K.warte(60);
    ck(breite + ' mehrere Fälle: nach dem Hinweis an, Hinweis weg', mem['lotse.rsAnsicht'] === '1' && !s.$('rsHinweis'));
    for (const a of ['start', 'leistungen', 'briefe', 'ordner', 'einst']) { s.w.__solo.unterseite(a, ''); await K.warte(20); const z = s.$('rsZurueckZeile'), m = s.$('inhalt');
      ck(breite + ' ' + a + ': Rückweg sichtbar, ganz am Ende der Seite, genau einmal', !z.hidden && !z.closest('[hidden]') && m.lastElementChild === z && s.d.querySelectorAll('#rsZurueck').length === 1);
      ck(breite + ' ' + a + ': kein anderer Fall zu sehen', !/Zyxwq/.test(m.textContent)); }
    ck(breite + ' Suche: kein Treffer „Von der Beratung bekommen“, der Bereich ist hier ausgeblendet', s.$('kwImport').hidden && !s.w.Suche.erlaubt('o-import') && s.w.Suche.erlaubt('o-fristen'));
    s.$('rsZurueck').click(); await K.warte(60);
    ck(breite + ' Rückweg: ein Tipp, im gezeigten Fall, nicht in der Fallliste', mem['lotse.rsAnsicht'] === '0' && ansicht(s) === 'leistungen' && s.w.__solo.aktiv() === 'Fall Mira', [mem['lotse.rsAnsicht'], ansicht(s), s.w.__solo.aktiv()]);
    ck(breite + ' danach findet die Suche den Bereich wieder', s.w.Suche.erlaubt('o-import') && !s.$('kwImport').hidden);
    ck(breite + ' … dort kein Name eines anderen Falls', !/Zyxwq/.test(K.sichtbar(s.$('v-leistungen'))) && s.$('rsZurueckZeile').hidden && s.w.SoloBeratung.an());
    s.$('rsAnBand').click(); s.$('rsHinweisJa').click(); await K.warte(60); await s.w.__solo.fertig(); s.w.close();
    s = await start(mem, { breite, frisch: true }); ck(breite + ' Neustart: Ansicht bleibt an, kein anderer Fall zu sehen, Rückweg da', mem['lotse.rsAnsicht'] === '1' && !s.$('rsZurueckZeile').hidden && !/Zyxwq|Fall Mira/.test(s.$('inhalt').textContent));
    s.$('rsZurueck').click(); await K.warte(60); ck(breite + ' Neustart: Rückweg nie gesperrt, nicht in die Fallliste', mem['lotse.rsAnsicht'] === '0' && ansicht(s) === 'leistungen', ansicht(s));
    ck(breite + ' Neustart: zurück im gezeigten Fall, nicht in einem leeren (Liefer-Test 28.12.2026)', s.w.__solo.aktiv() === 'Fall Mira' && s.w.__solo.state().miete === 620, s.w.__solo.aktiv());
    ck(breite + ' Neustart: der leere Vorgang steht nicht in der Fallliste', s.w.__solo.vgListe().map((v) => v.name).sort().join() === 'Fall Mira,Klient Zyxwq', s.w.__solo.vgListe().map((v) => v.name));
    K.nav(s, 'start'); await K.warte(40); ck(breite + ' danach steht jeder Fall wieder in der Fallliste', /Fall Mira/.test(s.$('inhalt').textContent) && /Zyxwq/.test(s.$('inhalt').textContent)); ck(breite + ' keine Fehler', !s.errors.length, s.errors[0]); s.w.close(); }
  // Zweimal neu geöffnet; anderer Fall zuletzt geändert; Eingaben im leeren Vorgang gehen nicht verloren; gezeigter Fall inzwischen gelöscht
  { const neu = async (vor) => { const spaet = Object.assign(zwei(), { geaendert: 9e12 }), mem = berater(faelle([mira(), spaet])); let s = await start(mem); s.$('rsAnBand').click(); s.$('rsHinweisJa').click(); await K.warte(60); await s.w.__solo.fertig(); s.w.close(); for (let i = 0; i < 2; i++) { if (vor) vor(mem); s = await start(mem, { frisch: true }); if (!i) { await s.w.__solo.fertig(); s.w.close(); } } return { mem, s }; }, zu = async (s) => { s.$('rsZurueck').click(); await K.warte(60); await s.w.__solo.fertig(); };
    { const { s } = await neu(); await zu(s); ck('zweimal neu geöffnet, anderer Fall später geändert: zurück im gezeigten Fall', s.w.__solo.aktiv() === 'Fall Mira' && s.w.__solo.vgListe().length === 2, [s.w.__solo.aktiv(), s.w.__solo.vgListe().length]);
      s.w.__solo.vgOeffnen(ID('b2')); await K.warte(30); s.$('rsAnBand').click(); s.$('rsHinweisJa').click(); await K.warte(40); await zu(s); ck('danach ein anderer Fall gezeigt: zurück in diesem', s.w.__solo.aktiv() === 'Klient Zyxwq', s.w.__solo.aktiv()); s.w.close(); }
    { const { s } = await neu(); s.w.__solo.set({ adults: 2, kids: 0, miete: 333 }); s.w.__solo.speichern(); await zu(s); ck('im leeren Vorgang etwas eingetragen: bleibt offen, nichts verloren', s.w.__solo.aktiv() === '' && s.w.__solo.state().miete === 333 && s.w.__solo.vgListe().length === 3, [s.w.__solo.aktiv(), s.w.__solo.vgListe().length]); s.w.close(); }
    { const { s } = await neu((mem) => { const m = JSON.parse(mem['lotse.vorgaenge']); m.klar.liste = m.klar.liste.filter((v) => v.name !== 'Fall Mira'); if (!m.klar.liste.some((v) => v.id === m.klar.aktiv)) { m.klar.aktiv = m.klar.liste[0].id; m.klar.liste[0].daten = null; } mem['lotse.vorgaenge'] = JSON.stringify(m); }); await zu(s); ck('gezeigter Fall inzwischen weg: kein fremder Fall geöffnet, kein Fehler', s.w.__solo.aktiv() !== 'Klient Zyxwq' && !s.errors.length, [s.w.__solo.aktiv(), s.errors[0]]); s.w.close(); } }
  { const mem = grund(faelle([mira(), zwei()])), s = await start(mem); ck('ohne Lizenz: Rückweg und Hinweis nie sichtbar', s.$('rsZurueckZeile').hidden && !s.$('rsHinweis')); s.$('rsAnBtn').click(); await K.warte(30); ck('ohne Lizenz: Ansicht lässt sich nicht einschalten', mem['lotse.rsAnsicht'] !== '1' && !s.$('rsHinweis')); s.w.close(); }
  // ---------- [fotos-schutz] ----------
  { const vor = '<script>window.__schutz = []; window.Capacitor = { isNativePlatform: function () { return false; }, Plugins: { SoloSchutz: { setzen: function (o) { window.__schutz.push(o.an); return Promise.resolve(); } } } };</script>';
    const mem = grund({}); let s = await start(mem, { vor }); s.w.__solo.unterseite('einst', 'sicher'); await K.warte(40); const da = !!s.$('vgFotos');
    ck('[fotos-schutz] Schalter ohne PIN da, Voreinstellung wie bisher ohne PIN: erlaubt', da && s.$('vgFotos').getAttribute('aria-checked') === 'true' && s.w.__schutz.slice(-1)[0] !== true, [da, s.w.__schutz]);
    if (da) { s.$('vgFotos').click(); await K.warte(30); ck('[fotos-schutz] ausgeschaltet: Schutz an und gemerkt', s.w.__schutz.slice(-1)[0] === true && mem['lotse.fotosErlaubt'] === '0'); s.w.close(); s = await start(mem, { vor }); await K.warte(40); ck('[fotos-schutz] nach dem Neustart weiter geschützt', s.w.__schutz.slice(-1)[0] === true, s.w.__schutz); } s.w.close(); }
  // ---------- Tresor: Abfrage nach Vorgängen mit und ohne Inhalt bleibt streng (steuert den Hinweis) ----------
  ck('Schnittstelle des Tresors ohne PIN', ['pinSetzen', 'pinAus', 'pinPruefen', 'entsperren', 'gesperrt', 'gSperren', 'gOeffnen', 'oeffneGesperrt'].every((k) => !(k in V.tresor({ get: (k1, cb) => cb(null), set: () => {}, remove: () => {} }, {}))) && ID('a1').length === 12);
  ende();
})().catch((e) => { console.log('FAIL [ohne-pin-dom] Abbruch: ' + (e && e.stack)); process.exit(1); });
