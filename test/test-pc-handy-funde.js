// Funde beim Durchgehen von PC und Handy am 27.12.2026 (Auftrag David: „einige Fehler noch in der PC-Version gemerkt“). Gebaute App SoLo Start.
//  - [erg-zahl] „7 wahrscheinlich · 7 möglich“: Ergebnis, „Mein Ordner → Mein letztes Ergebnis“ und Startseite am PC nennen für jeden Haushalt dieselbe Zahl, und sie stimmt mit den Karten.
//    Fund: Ordner und Startseite zählten den Rundfunkbeitrag mit, der im Ergebnis nur eine Zeile in einer anderen Karte ist.
//  - [af-start] Seite „Antragsformular“: ein Hauptknopf „Antrag ausfüllen lassen“ (öffnet die Auswahl der Anträge), kein Knopf mit dem Namen der Seite, keine überholte Aussage
//    „SoLo erklärt keine einzelnen Felder“; in 13 Sprachen, Einfacher Sprache und Fachsprache.
//  - [bw-karte-frist] Fallliste am Handy: Fall ohne Frist zeigt „Nächste Frist: keine“, nicht nur „keine“.
//  - [spaeter-sprache] Texte aus src/spaeter.js und dem frischen Start (Knopf, Meldung, „Weitermachen“) nach jedem Sprachwechsel richtig, auch wenn der Knopf gerade umgehängt wird (Zufallsreise 31702).
// Aufruf: node test/test-pc-handy-funde.js (vorher node scripts/build.js)
'use strict';
const fs = require('fs'), path = require('path'), K = require('./kette-hilfe.js'), TL = require('./profi-testlizenz.js'), FACH = require('../src/lang/fach/de.json');
const { ck, ende } = K.pruefer('pc-handy-funde'), LANG = path.join(__dirname, '../src/lang'), lies = (f) => JSON.parse(fs.readFileSync(path.join(LANG, f), 'utf8'));
const G = { adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0, ek1Art: '', miete: 600, heizkosten: 80, plz: '90402', bundesland: 'BY', mietstufe: '5', gebJahr: 1985, vermoegen: 1000, bezug: {} }, H = (o) => Object.assign({}, G, o);
const HAUSHALTE = {
  paarRente: H({ adults: 2, kids: 2, kidsU6: 1, ek1Art: 'lohn', ek1Brutto: 2400, ek1Netto: 1750, ek2Art: 'rente', ek2Brutto: 700, ek2Netto: 640, miete: 850, gebJahr: 1962, pflegegrad: '2' }), // der gemeldete Fall
  ohneGeld: H({}), allein: H({ kids: 1, kidsU6: 1, ek1Art: 'lohn', ek1Brutto: 1100, ek1Netto: 900 }), rentner: H({ gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 800, ek1Netto: 720 }), rentnerpaar: H({ adults: 2, gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 640, ek2Art: 'rente', ek2Brutto: 500, ek2Netto: 460 }),
  student: H({ gebJahr: 2004, ausbildung: 'ich' }), behindert: H({ gdb: '80', gebJahr: 1970, ek1Art: 'rente', ek1Brutto: 900, ek1Netto: 800 }), pflege: H({ pflegegrad: '4', gebJahr: 1945, ek1Art: 'rente', ek1Brutto: 1400, ek1Netto: 1250 }), bezieht: H({ bezug: { grundsicherungsgeld: true } }), wohngeld: H({ kids: 3, kids14: 1, adults: 2, ek1Art: 'lohn', ek1Brutto: 3000, ek1Netto: 2200, bezug: { wohngeld: true } }),
  gut: H({ ek1Art: 'lohn', ek1Brutto: 9000, ek1Netto: 5200, vermoegen: 200000 }), offen: H({ vermoegen: '', miete: '' }), arbeitslos: H({ arbeitSit: 'arbeitslos', ek1Art: 'alg', ek1Netto: 900 }), eigentum: H({ wohnart: 'eigentum', gebJahr: 1948, ek1Art: 'rente', ek1Brutto: 600, ek1Netto: 540 })
};
const zahl = (x) => { const g = (r) => +((r.exec(x) || [])[1] || 0); return g(/(\d+) wahrscheinlich/) + '/' + g(/(\d+) möglich/); }, rein = (e) => String((e && e.textContent) || '').replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim();
const sicht = (e) => !!e && !e.closest('[hidden]'), DU = /(^|[^\wäöüß])([Dd]u|[Dd]ich|[Dd]ir|[Dd]ein(e[mnrs]?)?)(?![\wäöüß])/;
const formular = async (s) => { s.$('goBriefe').click(); await K.warte(10); s.$('brief-ab').click(); await K.warte(5); s.$('brief-af').click(); await K.warte(20); };

(async () => {
  // ---------- erg-zahl ----------
  { const s = K.seite({ 'lotse.ack': '1', 'lotse.checkWeg': 'alles' }, { breite: 1280 }); await K.warte(80); let gekoppelt = 0;
    for (const n of Object.keys(HAUSHALTE)) {
      K.nav(s, 'einst'); s.w.__solo.set(HAUSHALTE[n]); await K.warte(20); s.$('goLeistungen').click(); await K.warte(30); const erg = zahl(rein(s.$('count'))), k = (l) => s.d.querySelectorAll('#cards article.card .pill.' + l).length; if (s.d.querySelector('#cards .karte-rf')) gekoppelt++;
      K.nav(s, 'ordner'); await K.warte(30); const o = zahl(rein(s.$('or-ergebnis'))); K.nav(s, 'start'); await K.bis(() => /Ergebnis ansehen/.test(rein(s.$('pcStart'))), 3000); await K.warte(20); const st = zahl(rein(s.$('pcStart')));
      ck('[erg-zahl] ' + n + ': Karten, Ergebnis, Ordner und Startseite gleich', erg === k('ja') + '/' + k('vielleicht') && erg === o && erg === st, { karten: k('ja') + '/' + k('vielleicht'), ergebnis: erg, ordner: o, start: st });
    }
    ck('[erg-zahl] Gegenprobe: Haushalte mit und ohne Rundfunk-Zeile dabei', gekoppelt > 0 && gekoppelt < Object.keys(HAUSHALTE).length, gekoppelt); ck('[erg-zahl] kein Skriptfehler', !s.errors.length, s.errors); s.w.close(); }
  // ---------- af-start ----------
  for (const breite of [390, 1280]) {
    const s = K.seite({ 'lotse.ack': '1' }, { breite }), de = lies('de.json'); await K.warte(80); await formular(s); const a = s.$('afStart'), b = [...a.querySelectorAll('button')], wo = '[af-start] ' + breite + ' px: ';
    ck(wo + 'genau ein Hauptknopf „Antrag ausfüllen lassen“', sicht(a) && a.querySelectorAll('.btn.primary').length === 1 && rein(a.querySelector('.btn.primary')) === 'Antrag ausfüllen lassen', b.map(rein)); ck(wo + 'kein Knopf heißt wie die Seite, keiner doppelt', new Set(b.map(rein)).size === b.length && !b.some((x) => rein(x) === rein(s.$('h-briefe'))), b.map(rein));
    ck(wo + 'Text sagt, was SoLo wirklich tut', /füllt damit den Antrag aus/.test(rein(a)) && !/erklärt keine/.test(rein(a)) && rein(a.querySelector('[data-afh-einstieg]')) === de['af.start.selbst'], rein(a));
    const zahlH = require('../src/ausfuellhilfe-daten.js').REIHENFOLGE.length; ck(wo + 'Knopf „Selbst ausfüllen“ nennt, für wie viele Anträge es das gibt', zahlH > 1 && rein(a.querySelector('[data-afh-einstieg]')).includes('(' + zahlH + ' Anträge)'), [zahlH, rein(a.querySelector('[data-afh-einstieg]'))]);
    s.$('afAntrag').click(); ck(wo + 'Hauptknopf öffnet die Auswahl der Anträge', await K.bis(() => s.d.querySelector('[data-aw-wahl]'), 5000)); ck(wo + 'kein Skriptfehler', !s.errors.length, s.errors); s.w.close();
  }
  { const T = fs.readdirSync(LANG).filter((f) => /^[\w-]+\.json$/.test(f)), t = T.map((f) => [f, lies(f)]); ck('[af-start] 13 Sprachen', T.length === 13, T);
    for (const [f, o] of t) ck('[af-start] ' + f + ': eigene Texte, Knöpfe verschieden', ['af.start.t', 'af.start.antrag', 'af.start.selbst', 'af.start.finden'].every((k) => o[k] && (f === 'de.json' || o[k] !== lies('de.json')[k])) && new Set(['af.start.antrag', 'af.start.selbst', 'af.start.finden'].map((k) => o[k])).size === 3); }
  { const L = await TL.testLizenzen(), s = K.seite({ 'lotse.ack': '1', 'lotse.checkWeg': 'alles' }, { breite: 1280, html: L.html(K.roh('start')) }); await K.warte(80); await TL.lizenzEinlesen(s.w, L.gueltig); K.nav(s, 'einst'); if (s.$('beratungBtn').getAttribute('aria-checked') !== 'true') s.$('beratungBtn').click(); await K.warte(40);
    s.$('goBriefe').click(); await K.warte(20); await formular(s); const x = rein(s.$('afStart')); ck('[af-start] Beratung am PC: Fachsprache ohne „du“', x.includes(FACH['af.start.t']) && !DU.test(x), x); s.w.close(); }
  // ---------- bw-karte-frist ----------
  { const L = await TL.testLizenzen(), F = { 'lotse.vorgaenge': JSON.stringify({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: '0000000000a1', liste: [['0000000000a1', 'Fall Mira', { 'lotse.state': JSON.stringify({ s: HAUSHALTE.allein, p: {}, e: true }) }], ['0000000000b2', 'Fall Okan', { 'lotse.fristliste': JSON.stringify({ v: 1, e: [{ id: 'f1', art: 'eigen', titel: 'Unterlagen', basis: { fest: '2099-12-31' }, neu: 1 }] }) }]].map(([id, name, daten]) => ({ id, name, erstellt: 1, geaendert: 1, daten })) } }) }, s = K.seite(Object.assign({ 'lotse.ack': '1', 'lotse.checkWeg': 'alles' }, F), { breite: 390, html: L.html(K.roh('start')) }); await K.warte(80); await TL.lizenzEinlesen(s.w, L.gueltig); K.nav(s, 'einst'); if (s.$('beratungBtn').getAttribute('aria-checked') !== 'true') s.$('beratungBtn').click(); K.nav(s, 'start'); await K.bis(() => s.d.querySelector('.bw-c3'));
    const z = [...s.d.querySelectorAll('.bw-c3')], ohne = z.filter((c) => c.querySelector('.bw-f.keine')); ck('[bw-karte-frist] Fallkarte am Handy ohne Frist: „Nächste Frist: keine“ sichtbar beschriftet', ohne.length > 0 && ohne.length < z.length && ohne.every((c) => /^Nächste Frist: keine/.test(rein(c)) && !c.querySelector('.bw-lab.vh')), ohne.map(rein)); s.w.close(); }
  // ---------- spaeter-sprache ----------
  { const s = K.seite({ 'lotse.ack': '1', 'lotse.checkWeg': 'schritt' }, { breite: 390 }); await K.warte(80); const L = fs.readdirSync(LANG).filter((f) => /^[\w-]+\.json$/.test(f)).map((f) => f.slice(0, -5)), T = Object.fromEntries(L.map((l) => [l, lies(l + '.json')])), falsch = [], btn = s.$('spaeterBtn');
    const SEITEN = { check: () => s.$('goLeistungen').click(), brief: async () => { s.$('goBriefe').click(); await K.warte(10); s.$('brief-jc').click(); }, pflege: () => s.$('paStart').click() }, stelle = async (l) => { s.w.__solo.lang(l); await K.bis(() => s.d.documentElement.lang === l, 4000); await K.warte(15); };
    const soll = (wo, l) => { const x = [['spaeter.btn', btn]].concat(s.$('app').getAttribute('data-ansicht') === 'start' ? [['home.weiter', s.$('startWeiter')]] : []); x.forEach(([k, e]) => { if (rein(e) !== rein({ textContent: T[l][k] })) falsch.push([wo, l, k, rein(e)]); }); };
    for (const n of Object.keys(SEITEN)) for (const l of ['ar', 'de', 'tr', 'so', 'de']) {
      K.nav(s, 'start'); await K.warte(10); await SEITEN[n](); await K.warte(20); await stelle(l); soll(n + ', offene Seite', l);
      // Kopfzeile wird neu gezeichnet: Der Knopf hängt gerade nirgends, wenn die Sprache wechselt
      const k = btn.parentNode, m = l === 'de' ? 'ar' : 'de'; k.removeChild(btn); await stelle(m); s.w.Spaeter.melde(); await K.warte(5); if (btn.isConnected) soll(n + ', Kopfzeile neu', m); await stelle(l);
    }
    ck('[spaeter-sprache] „Später weitermachen“ und „Weitermachen“ nach jedem Sprachwechsel in der gewählten Sprache', !falsch.length, falsch.slice(0, 6)); falsch.length = 0;
    await stelle('de'); K.nav(s, 'start'); await K.warte(10); await SEITEN.check(); await K.warte(30); s.d.querySelector('#schritte .es-wahl .es-btn').click(); await K.warte(30); btn.click(); await K.bis(() => rein(s.$('spaeterOk')), 5000); ck('[spaeter-sprache] Meldung „Gespeichert.“ steht da', rein(s.$('spaeterOk')) === 'Gespeichert.', rein(s.$('spaeterOk')));
    for (const l of ['ar', 'tr', 'de']) { await stelle(l); soll('Startseite', l); if (/Gespeichert/.test(rein(s.$('spaeterOk'))) !== (l === 'de') || !rein(s.$('spaeterOk'))) falsch.push(['Meldung', l, rein(s.$('spaeterOk'))]); }
    ck('[spaeter-sprache] Startseite und Meldung wechseln die Sprache mit', !falsch.length, falsch); ck('[spaeter-sprache] kein Skriptfehler', !s.errors.length, s.errors); s.w.close(); }
  ende();
})().catch((e) => { ck(e.stack.split('\n').slice(0, 5).join(' | '), false); ende(); });
