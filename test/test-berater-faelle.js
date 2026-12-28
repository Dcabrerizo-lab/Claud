// Berater-Startseite „Fälle“ [bw-faelle] (src/faelle.js; Entwurf 13.12.2026, von David freigegeben mit Änderungen). Gebaute App SoLo Start (dist) mit
// Testlizenz (test/profi-testlizenz.js). Auftrag an den Test: „Finde Fehler“ – Ablauf am Stück und eingebaute Fehler mit Gegenprobe:
//  - [bw-faelle-sicht] Ohne Lizenz, ohne Beratungsmodus, in der Ansicht für Ratsuchende: #bwStart leer und versteckt (nichts im DOM), Menü ohne Arbeitsplatz.
//  - [bw-faelle-0-1-50] 0 Fälle (Hinweis, keine Suche, Kurzzugriffe nur „Für die Stelle“), 1 Fall (Zeile „geöffnet“, Kurzzugriffe für ihn),
//    50 Fälle (20 Zeilen, „Weitere 30 Fälle anzeigen“, Sortierung: abgelaufen zuerst, dann nach Datum, ohne Frist nach letzter Änderung).
//  - [bw-faelle-neu] „Neuer Fall“: leerer Name = Fehler am Feld; Hinweis „Kürzel oder Aktenzeichen genügt“; der leere Standard-Vorgang wird benannt
//    (kein leerer Zusatzfall); zweiter Fall gleichen Namens bekommt „(2)“; Abbrechen.
//  - [bw-faelle-kette] „Von Ratsuchenden bekommen“ → SoLo-Datei einlesen → neuer Fall in der Übersicht (Status „Neu“, keine Frist) → Fall öffnen
//    → Brief einlesen → Frist merken → zurück zu Start: Zeile hat Datum und Art der Frist und rutscht nach oben; „Meine Anträge“: Schritt
//    „Abgeschickt“ → Status in der Zeile. Gegenprobe: andere Fälle behalten ihre Werte (keine Frist erfunden).
//  - [bw-faelle-gesperrt] Fall mit eigener PIN: Kurzname/„Gesperrter Fall“, Frist „erst entsperren“, Status „Gesperrt“, keine Frist und kein Name aus
//    seinen Angaben; zählt nicht bei „Fristen in 7 Tagen“; Antippen öffnet in „Mein Ordner“ das PIN-Feld.
//  - [bw-faelle-suche] Suche nach Namen (Groß/klein egal), keine Treffer → Hinweis, Esc und × leeren.
//  - [bw-faelle-kuerzel] Schalter „In der Fallübersicht nur Kürzel zeigen“ (Für Fachkräfte): Namen weg, Kürzel da; bleibt nach Neustart; „Alles löschen“ setzt zurück.
//  - [bw-faelle-werkzeuge] Kurzzugriffe öffnen Leistungs-Check, Brief prüfen, Pflege, Ausfüllhilfe (Antragsformular), Lizenz (Für Fachkräfte).
//  - [bw-faelle-nav] Menü „Hilfe“ öffnet die Hilfe; Hinweis im Kopf mit Stelle und „Ansicht für Ratsuchende zeigen“.
// Aufruf: node test/test-berater-faelle.js
'use strict';
const K = require('./kette-hilfe.js');
process.env.SOLO_EINZELPIN = '1'; // alter Weg: einzeln gesperrte Vorgänge lassen sich weiter öffnen (seit 26.12.2026 nicht mehr neu sperren)
const TL = require('./profi-testlizenz.js');
const W = require('../src/weitergabe.js');
const I18N = require('../dist/i18n-start.js');
const BW = require('../src/lang/faelle/de.json');
const ANT = require('../src/lang/antraege/de.json');
const FRI = require('../src/lang/fristen/de.json');
const DE = Object.assign({}, I18N.de, BW);
const { ck, ende } = K.pruefer('bw-faelle');
const tx = (k, p) => String(DE[k] || ANT[k] || FRI[k] || k).replace(/\{(\w+)\}/g, (m, n) => (p && p[n] != null ? p[n] : m));
let LIZ = null;

function tagIn(d) { const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() + d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }
function deD(s) { const a = s.split('-'); return a[2] + '.' + a[1] + '.' + a[0]; }
const NAMEN = ['Familie Yilmaz', 'Herr Petrov', 'Frau Haddad', 'M. Nowak', 'Familie Okafor', 'Frau Schulz', 'Herr Demir', 'A. Rahimi', 'Familie Kovac', 'Frau Ionescu'];
// 50 Fälle: Frist in FR[i] Tagen (null = keine), Status ST[i]
const FR = [3, 9, null, 21, null, 6, 40, null, 14, -2, 30, null, 12, 60, 11, null, 18, null, 25, 33, 45, null, 16, 27, null, 52, 19, 1, null, 38, 23, null, 13, 29, null, 70, 35, null, 48, 15, 26, null, 41, 0, 55, null, 31, 20, null, 64];
const ST = ['wid', 'bescheid', null, 'ab', null, 'vor'];
function vorgaenge(n) {
  const jetzt = Date.now(), liste = [];
  for (let i = 0; i < n; i++) {
    const d = {};
    if (FR[i] != null) d['lotse.fristliste'] = JSON.stringify({ v: 1, e: [{ id: 'f' + i, art: 'eigen', titel: 'Frist ' + i, basis: { fest: tagIn(FR[i]) }, neu: 1 }] });
    if (ST[i % 6]) d['lotse.antraege'] = JSON.stringify({ v: 1, a: i % 6 === 0 ? { wohngeld: { s: 'wid' }, kiz: { s: 'vor' } } : { wohngeld: { s: ST[i % 6] } } });
    liste.push({ id: ('00000000000' + i.toString(16)).slice(-12), name: NAMEN[i % 10] + (i >= 10 ? ' ' + (Math.floor(i / 10) + 1) : ''), erstellt: jetzt - i * 86400000, geaendert: jetzt - i * 3600000, daten: d });
  }
  const mem = { 'lotse.ack': '1', 'lotse.vorgaenge': JSON.stringify({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: liste[0].id, liste } }) };
  for (const k in liste[0].daten) mem[k] = liste[0].daten[k];
  return mem;
}
async function berater(mem, opt) {
  LIZ = LIZ || await TL.testLizenzen();
  const s = K.seite(mem, Object.assign({ fassung: 'start', breite: 1280 }, opt || {}, { html: LIZ.html(K.roh('start')) }));
  await K.warte(80);
  if (!mem['lotse.profi']) await TL.lizenzEinlesen(s.w, LIZ.gueltig);
  K.nav(s, 'einst');
  if (s.$('beratungBtn').getAttribute('aria-checked') !== 'true') s.$('beratungBtn').click();
  await K.warte(30);
  K.nav(s, 'start'); await K.warte(20);
  return s;
}
const bw = (s) => s.$('bwStart');
const sicht = (el) => !!el && !el.hidden && !el.closest('[hidden]');
const zeilenNamen = (s) => [...s.d.querySelectorAll('#bwTab tbody tr')].map((r) => r.querySelector('.bw-name').textContent);
const zeileVon = (s, name) => [...s.d.querySelectorAll('#bwTab tbody tr')].find((r) => r.querySelector('.bw-name').textContent === name);
const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');

// ---------- [bw-faelle-sicht] ----------
async function sichtTest() {
  // ohne Lizenz (Ratsuchende, Start): nichts
  const mem = vorgaenge(3);
  const s = K.seite(mem, { fassung: 'start', breite: 1280 });
  await K.warte(120);
  ck('[bw-faelle-sicht] ohne Lizenz: #bwStart leer und versteckt, kein Arbeitsplatz', bw(s).hidden && bw(s).childNodes.length === 0 && !s.d.documentElement.classList.contains('ber-an'));
  ck('[bw-faelle-sicht] ohne Lizenz: Start-Kacheln da, Menü ohne Hilfe-Eintrag im Arbeitsplatz', sicht(s.$('goLeistungen')) && !s.d.documentElement.classList.contains('ber-an'));
  ck('[bw-faelle-sicht] ohne Lizenz: kein fremder Name auf der Startseite', !K.sichtbar(s.$('v-start')).includes('Herr Petrov'));
  // Lizenz, Beratungsmodus aus
  const s2 = await berater(vorgaenge(3));
  ck('[bw-faelle-sicht] Lizenz + Beratungsmodus: Arbeitsplatz „Fälle“ da', sicht(bw(s2)) && text(s2.$('bwH')) === tx('bw.h') && s2.d.documentElement.classList.contains('ber-an'));
  ck('[bw-faelle-sicht] Startseite heißt jetzt „Fälle“ (aria-labelledby)', s2.$('v-start').getAttribute('aria-labelledby') === 'bwH');
  K.nav(s2, 'einst'); s2.$('beratungBtn').click(); await K.warte(30); K.nav(s2, 'start'); await K.warte(20);
  ck('[bw-faelle-sicht] Beratungsmodus aus: #bwStart leer und versteckt', bw(s2).hidden && bw(s2).childNodes.length === 0 && !s2.d.documentElement.classList.contains('ber-an'));
  // Ansicht für Ratsuchende (bei mehreren Vorgängen erst PIN, hier ein Vorgang: ohne PIN)
  const s3 = await berater(vorgaenge(1));
  s3.$('rsAnBand').click(); await K.warte(60);
  K.nav(s3, 'start'); await K.warte(20);
  ck('[bw-faelle-sicht] Ansicht für Ratsuchende: #bwStart leer, Kacheln zurück, kein Hinweis im Kopf', bw(s3).hidden && bw(s3).childNodes.length === 0 && s3.$('beratungBand').hidden && !s3.d.documentElement.classList.contains('ber-an'));
  ck('[bw-faelle-sicht] keine Skriptfehler', s.errors.length + s2.errors.length + s3.errors.length === 0, s.errors.concat(s2.errors, s3.errors));
}

// ---------- [bw-faelle-0-1-50] und [bw-faelle-neu] ----------
async function mengen() {
  const mem = { 'lotse.ack': '1' };
  const s = await berater(mem);
  ck('[bw-faelle-0-1-50] 0 Fälle: Hinweis „Noch keine Fälle“, keine Tabelle, keine Suche', !!s.$('bwLeer') && text(s.$('bwLeer')).includes(tx('bw.leer1')) && !s.$('bwTab') && !s.$('bwSuche'));
  ck('[bw-faelle-0-1-50] 0 Fälle: „Neuer Fall“ und „Von Ratsuchenden bekommen“ da', text(s.$('bwNeu')) === tx('bw.neu') && text(s.$('bwRs')) === tx('bw.rs'));
  ck('[bw-faelle-0-1-50] 0 Fälle: kein Fall geöffnet → Hinweis statt grauer Knöpfe; „Für die Stelle“ mit Lizenz, ohne Statistik (aus)', text(s.$('bwKzFallH')) === tx('bw.kz.los') && !s.$('bwWz-check') && !!s.$('bwSt-lizenz') && !s.$('bwSt-stat'));
  ck('[bw-faelle-0-1-50] Fuß: „Alle Fälle bleiben auf diesem Gerät …“', text(bw(s)).includes(tx('bw.fuss')));
  // Neuer Fall: Formular, eingebauter Fehler leerer Name
  s.$('bwNeu').click(); await K.warte(10);
  ck('[bw-faelle-neu] Formular mit Hinweis „Kürzel oder Aktenzeichen genügt.“', !!s.$('bwNeuName') && text(s.$('bwNeuHint')) === tx('bw.neu.hint') && s.$('bwNeu').getAttribute('aria-expanded') === 'true');
  K.submit(s, s.$('bwNeuForm')); await K.warte(10);
  ck('[bw-faelle-neu] Fehler: leerer Name → Fehler am Feld, kein Fall', s.$('bwNeuName').getAttribute('aria-invalid') === 'true' && !!s.$('bwLeer'));
  s.$('bwNeuAbbr').click(); await K.warte(10);
  ck('[bw-faelle-neu] Abbrechen: Formular zu, Fokus auf „Neuer Fall“', !s.$('bwNeuForm') && s.d.activeElement === s.$('bwNeu'));
  s.$('bwNeu').click(); s.$('bwNeuName').value = 'Fam K'; s.$('bwNeuOk').click(); await K.warte(30);
  const v1 = JSON.parse(mem['lotse.vorgaenge']).klar.liste;
  ck('[bw-faelle-neu] Anlegen: leerer Standard-Vorgang benannt (kein leerer Zusatzfall)', v1.length === 1 && v1[0].name === 'Fam K', v1.map((v) => v.name));
  ck('[bw-faelle-0-1-50] 1 Fall: eine Zeile, „geöffnet“, Status „Neu“, Frist „keine“, Meldung', zeilenNamen(s).join() === 'Fam K' && !!s.d.querySelector('#bwTab tr.offen .bw-off') &&
    text(s.d.querySelector('#bwTab .bw-st')) === tx('bw.st.neu') && text(s.d.querySelector('#bwTab tbody .bw-c3')).includes(tx('bw.keine')) && text(s.$('bwMsg')) === tx('vg.geoeffnet', { name: 'Fam K' }),
    [zeilenNamen(s), text(s.d.querySelector('#bwTab .bw-st')), text(s.d.querySelector('#bwTab .bw-c3')), text(s.$('bwMsg')), tx('vg.geoeffnet', { name: 'Fam K' })]);
  ck('[bw-faelle-0-1-50] 1 Fall: Suche da, keine „Weitere“-Zeile, Kurzzugriffe für „Fam K“', !!s.$('bwSuche') && !s.$('bwMehr') && text(s.$('bwKzFallH')) === tx('bw.kz.fall', { name: 'Fam K' }) &&
    ['check', 'brief', 'pflege', 'afh'].every((w) => !!s.$('bwWz-' + w)));
  s.$('bwNeu').click(); s.$('bwNeuName').value = 'Fam K'; s.$('bwNeuOk').click(); await K.warte(30);
  ck('[bw-faelle-neu] gleicher Name: zweiter Fall heißt „Fam K (2)“ und ist geöffnet', zeilenNamen(s).includes('Fam K (2)') && text(s.d.querySelector('#bwTab tr.offen .bw-name')) === 'Fam K (2)', zeilenNamen(s));
  ck('[bw-faelle-neu] Kopf: „2 Fälle“', text(s.d.querySelector('.bw-anz')).startsWith(tx('bw.anz', { n: '2' })));
  // „Mein Ordner“ im Beratungsmodus: gleicher Hinweis beim Anlegen
  K.nav(s, 'ordner'); await K.warte(10); s.$('vgPlus').click(); await K.warte(10);
  ck('[bw-faelle-neu] Mein Ordner (Beratung): Hinweis „Kürzel oder Aktenzeichen genügt.“', text(s.$('vgNameNeuH')).startsWith(tx('bw.neu.hint')));
  ck('[bw-faelle-neu] keine Skriptfehler', s.errors.length === 0, s.errors);

  // 50 Fälle
  const m50 = vorgaenge(50);
  const g = await berater(m50);
  const namen = zeilenNamen(g);
  ck('[bw-faelle-0-1-50] 50 Fälle: 20 Zeilen und „Weitere 30 Fälle anzeigen“', namen.length === 20 && text(g.$('bwMehr')) === tx('bw.mehr', { n: '30' }), [namen.length, text(g.$('bwMehr'))]);
  ck('[bw-faelle-0-1-50] Sortierung: abgelaufen zuerst (Frau Ionescu, seit 2 Tagen), dann heute, dann morgen', namen[0] === 'Frau Ionescu' && namen[1] === 'M. Nowak 5' && namen[2] === 'A. Rahimi 3', namen.slice(0, 4));
  ck('[bw-faelle-0-1-50] Frist-Texte: „seit 2 Tagen abgelaufen“, „heute“, „in 1 Tag“ mit Datum und Art', text(zeileVon(g, 'Frau Ionescu').querySelector('.bw-c3')).includes(deD(tagIn(-2)) + ' · ' + tx('bw.f.vorbei', { n: '2' })) &&
    text(zeileVon(g, 'M. Nowak 5').querySelector('.bw-c3')).includes(tx('bw.f.heute')) && text(zeileVon(g, 'A. Rahimi 3').querySelector('.bw-c3')).includes(tx('bw.f.in1')) && text(zeileVon(g, 'Frau Ionescu').querySelector('.bw-c3')).includes('Frist 9'));
  ck('[bw-faelle-0-1-50] Farbe nur mit Text: rot bis 3 Tage, ocker bis 14 Tage', zeileVon(g, 'Frau Ionescu').querySelector('.bw-f.rot') && zeileVon(g, 'Familie Yilmaz').querySelector('.bw-f.rot') && zeileVon(g, 'Herr Petrov').querySelector('.bw-f.gelb'));
  ck('[bw-faelle-0-1-50] „5 Fristen in den nächsten 7 Tagen“ (abgelaufen zählt mit, 9 Tage nicht)', text(g.d.querySelector('.bw-anz')) === tx('bw.anz', { n: '50' }) + ' · ' + tx('bw.bald', { n: '5' }), text(g.d.querySelector('.bw-anz')));
  ck('[bw-faelle-0-1-50] Status: weitester Schritt aus „Meine Anträge“ (+1 bei zwei Anträgen), ohne Antrag „Neu“',
    text(zeileVon(g, 'Familie Yilmaz').querySelector('.bw-c4')) === tx('ant.s.wid') + tx('bw.plus', { n: '1' }) && text(zeileVon(g, 'Herr Petrov').querySelector('.bw-st')) === tx('ant.s.bescheid') && text(zeileVon(g, 'Frau Schulz').querySelector('.bw-st')) === tx('ant.s.vor') && text(zeileVon(g, 'Frau Ionescu').querySelector('.bw-st')) === tx('ant.s.ab'));
  g.$('bwMehr').click(); await K.warte(10);
  const alle = zeilenNamen(g);
  ck('[bw-faelle-0-1-50] „Weitere anzeigen“: alle 50, Fokus auf Zeile 21', alle.length === 50 && !g.$('bwMehr') && g.d.activeElement === g.d.querySelectorAll('#bwTab tbody .bw-fall')[20]);
  const nOhne = FR.filter((x) => x == null).length, ohne = alle.slice(-nOhne);
  const idx = (n) => NAMEN.indexOf(n.replace(/ \d+$/, '')) + 10 * ((+(n.match(/ (\d+)$/) || [0, 1])[1]) - 1);
  ck('[bw-faelle-0-1-50] Fälle ohne Frist am Ende, neueste Änderung zuerst', ohne[0] === 'Frau Haddad' && ohne.every((n) => FR[idx(n)] == null) && ohne.every((n, i) => i === 0 || idx(ohne[i - 1]) < idx(n)), ohne);
  ck('[bw-faelle-0-1-50] geöffneter Fall markiert (Familie Yilmaz)', text(g.d.querySelector('#bwTab tr.offen .bw-name')) === 'Familie Yilmaz');
  // Fehlerart „Knopfname weicht vom sichtbaren Text ab“ (axe label-content-name-mismatch, Prüfbibliothek 14.12.2026): kein aria-label an den
  // Fall-Knöpfen; der Name entsteht aus dem Text, enthält Name und „geöffnet“ getrennt durch Leerzeichen, das Kürzel ist ausgeblendet.
  const fk = [...g.d.querySelectorAll('#bwTab tbody .bw-fall')], fo = g.d.querySelector('#bwTab tr.offen .bw-fall');
  const nameOhneKuerzel = (b) => [...b.childNodes].filter((n) => !(n.nodeType === 1 && n.getAttribute('aria-hidden') === 'true')).map((n) => n.textContent).join('').replace(/\s+/g, ' ').trim();
  ck('[bw-faelle-name] Fall-Knöpfe ohne aria-label, Name = „Fall öffnen: <Name>“ (+ „ geöffnet“)', fk.length > 0 && fk.every((b) => !b.hasAttribute('aria-label') && nameOhneKuerzel(b).startsWith('Fall öffnen: ' + text(b.querySelector('.bw-name')))) && nameOhneKuerzel(fo) === 'Fall öffnen: Familie Yilmaz geöffnet', nameOhneKuerzel(fo));
  // Suche
  g.$('bwSuche').focus(); K.tippe(g, 'bwSuche', 'haddad');
  ck('[bw-faelle-suche] „haddad“: nur Frau Haddad 1–5, Fokus bleibt im Feld', zeilenNamen(g).length === 5 && zeilenNamen(g).every((n) => n.startsWith('Frau Haddad')) && g.d.activeElement === g.$('bwSuche'), zeilenNamen(g));
  K.tippe(g, 'bwSuche', 'xyz');
  ck('[bw-faelle-suche] keine Treffer: Hinweis „Kein Fall passt zu „xyz““', text(g.$('bwNichts')) === tx('bw.such.nichts', { q: 'xyz' }) && !g.$('bwTab'));
  g.$('bwSucheLeeren').click(); await K.warte(10);
  ck('[bw-faelle-suche] × leert: alle Zeilen zurück, Fokus im Feld', zeilenNamen(g).length === 50 && g.$('bwSuche').value === '' && g.d.activeElement === g.$('bwSuche'));
  K.tippe(g, 'bwSuche', 'petrov');
  g.$('bwSuche').dispatchEvent(new g.w.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await K.warte(10);
  ck('[bw-faelle-suche] Esc leert die Suche', g.$('bwSuche').value === '' && zeilenNamen(g).length === 50);
  // Zeile antippen: Fall öffnen, „Mein Ordner“
  zeileVon(g, 'Herr Petrov').querySelector('.bw-fall').click(); await K.warte(30);
  ck('[bw-faelle-0-1-50] Zeile antippen: „Herr Petrov“ geöffnet, Mein Ordner', g.$('app').getAttribute('data-ansicht') === 'ordner' && K.offenName(g) === 'Herr Petrov', K.offenName(g));
  K.nav(g, 'start'); await K.warte(20);
  ck('[bw-faelle-0-1-50] zurück: „Herr Petrov“ ist jetzt der geöffnete Fall, Kurzzugriffe für ihn', text(g.d.querySelector('#bwTab tr.offen .bw-name')) === 'Herr Petrov' && text(g.$('bwKzFallH')) === tx('bw.kz.fall', { name: 'Herr Petrov' }));
  // [bw-faelle-kuerzel]
  K.nav(g, 'einst'); g.w.__solo.unterseite('einst', 'fach'); await K.warte(10);
  g.$('bwKzBtn').click(); await K.warte(10);
  K.nav(g, 'start'); await K.warte(20);
  const kz = zeilenNamen(g), kzDa = (l, x) => l.some((n) => n === x || n.startsWith(x + ' · ')); // gleiche Kürzel tragen den Tag des Anlegens
  ck('[bw-faelle-kuerzel] nur Kürzel: keine vollen Namen auf der Startseite, Kürzel „FI“, „HP“', kzDa(kz, 'FI') && kzDa(kz, 'HP') && new Set(kz).size === kz.length && !K.sichtbar(bw(g)).includes('Petrov') && !K.sichtbar(bw(g)).includes('Ionescu'), kz.slice(0, 5));
  ck('[bw-faelle-kuerzel] gespeichert (lotse.faelleKuerzel = 1)', m50['lotse.faelleKuerzel'] === '1');
  const g2 = await berater(m50);
  ck('[bw-faelle-kuerzel] bleibt nach Neustart', kzDa(zeilenNamen(g2), 'FI') && !K.sichtbar(bw(g2)).includes('Ionescu'));
  K.nav(g2, 'einst'); g2.d.querySelector('#einstListe .zeile[data-seite="sicher"]').click(); await K.warte(20);
  g2.$('vgAlle').click(); g2.$('loeschJa').click(); await K.warte(150);
  ck('[bw-faelle-kuerzel] „Alles löschen“: Einstellung weg', !('lotse.faelleKuerzel' in m50) && g2.$('bwKzBtn').getAttribute('aria-checked') === 'false');
  ck('[bw-faelle-0-1-50] keine Skriptfehler', g.errors.length + g2.errors.length === 0, g.errors.concat(g2.errors));
}

// ---------- [bw-faelle-kette] ----------
async function kette() {
  const mem = vorgaenge(3); // Familie Yilmaz (3 Tage), Herr Petrov (9 Tage), Frau Haddad (keine Frist)
  const s = await berater(mem);
  const vorher = {}; zeilenNamen(s).forEach((n) => { vorher[n] = text(zeileVon(s, n).querySelector('.bw-c3')) + '|' + text(zeileVon(s, n).querySelector('.bw-c4')); });
  s.$('bwRs').click(); await K.warte(30);
  ck('[bw-faelle-kette] „Von Ratsuchenden bekommen“: Mein Ordner, Kasten offen', s.$('app').getAttribute('data-ansicht') === 'ordner' && s.$('kwImport').open && sicht(s.$('kwImport')));
  const code = W.codeVorschlag();
  const datei = W.datei(await W.packen({ s: 1, typ: 'vorgang', von: 'rs', l: 'de', name: 'Erika', daten: { 'lotse.state': JSON.stringify({ s: { adults: 1, rent: 600 }, e: true }) } }, code));
  const ein = s.$('kwDateiEin');
  Object.defineProperty(ein, 'files', { value: [{ name: 'x.solo', type: 'text/plain', size: datei.length, text: () => Promise.resolve(datei) }], configurable: true });
  K.fire(s, ein, 'change');
  await K.bis(() => s.$('kwImpPin'));
  s.$('kwImpPin').value = code; K.fire(s, s.$('kwImpPin').form, 'submit');
  await K.bis(() => s.$('kwImpSpeichern'));
  s.$('kwImpSpeichern').click(); await K.bis(() => s.$('kwImpOk'));
  K.nav(s, 'start'); await K.warte(30);
  const neuName = zeilenNamen(s).find((n) => !(n in vorher));
  const z0 = neuName && zeileVon(s, neuName);
  ck('[bw-faelle-kette] neuer Fall „Erika“ in der Übersicht: Status „Neu“, Frist „keine“', neuName === 'Erika' && text(z0.querySelector('.bw-st')) === tx('bw.st.neu') && text(z0.querySelector('.bw-c3')).includes(tx('bw.keine')), [neuName, zeilenNamen(s)]);
  ck('[bw-faelle-kette] neuer Fall ohne Frist: nach den Fällen mit Frist, vor älteren ohne Frist', zeilenNamen(s).indexOf(neuName) === 2, zeilenNamen(s));
  z0.querySelector('.bw-fall').click(); await K.warte(30);
  ck('[bw-faelle-kette] Zeile antippen: „Erika“ geöffnet', K.offenName(s) === 'Erika');
  K.nav(s, 'start'); await K.warte(20);
  ck('[bw-faelle-kette] Kurzzugriffe gelten jetzt für „Erika“', text(s.$('bwKzFallH')) === tx('bw.kz.fall', { name: 'Erika' }));
  // Brief einlesen (Kurzzugriff) → Frist merken
  s.$('bwWz-brief').click(); await K.warte(30);
  ck('[bw-faelle-kette] Kurzzugriff „Brief einlesen“: Brief prüfen offen', s.$('app').getAttribute('data-ansicht') === 'briefe');
  if (s.$('elPasteBox').hidden) s.$('elPaste').click();
  const briefTag = tagIn(-1);
  s.$('elText').value = 'Jobcenter Nürnberg-Stadt\nNürnberg, ' + deD(briefTag) + '\nAnhörung nach § 24 SGB X\nSie erhalten Gelegenheit, sich innerhalb von zwei Wochen nach dem Datum dieses Schreibens zu äußern.\nMit freundlichen Grüßen';
  s.$('elLesen').click(); await K.warte(60);
  if (sicht(s.$('elJa'))) { s.$('elJa').click(); await K.warte(60); }
  const fd = [...s.d.querySelectorAll('input.fri-datum')].find(sicht);
  if (fd) fd.closest('.fri-merken').querySelector('.fri-merken-btn').click();
  await K.warte(40);
  K.nav(s, 'start'); await K.warte(30);
  const z1 = zeileVon(s, neuName), namen = zeilenNamen(s);
  ck('[bw-faelle-kette] Frist gemerkt: Zeile zeigt Datum und Rest in Tagen', !!fd && !!z1 && /\d{2}\.\d{2}\.\d{4} · /.test(text(z1.querySelector('.bw-f'))) && !text(z1.querySelector('.bw-c3')).includes(tx('bw.keine')), [!!fd, z1 && text(z1.querySelector('.bw-c3'))]);
  ck('[bw-faelle-kette] Zeile rutscht nach oben: hinter die 3-Tage-Frist, vor „Herr Petrov“ (9 Tage) oder danach je nach Datum, aber vor „Frau Haddad“', namen.indexOf(neuName) < namen.indexOf('Frau Haddad') && namen.indexOf(neuName) < 2 + 1 && namen.indexOf(neuName) >= 0, namen);
  ck('[bw-faelle-kette] Gegenprobe: andere Fälle unverändert (keine Frist und kein Status erfunden)', ['Familie Yilmaz', 'Herr Petrov', 'Frau Haddad'].every((n) => text(zeileVon(s, n).querySelector('.bw-c3')) + '|' + text(zeileVon(s, n).querySelector('.bw-c4')) === vorher[n]), vorher);
  // Meine Anträge: „Herr Petrov“ (Bescheid da) öffnen, Stand „Widerspruch“ setzen → Status in seiner Zeile; andere bleiben
  zeileVon(s, 'Herr Petrov').querySelector('.bw-fall').click(); await K.warte(30);
  s.$('or-antraege').click(); await K.warte(30);
  const art = s.$('ant-wohngeld');
  if (art) {
    if (!s.$('antS-wohngeld-wid')) art.querySelector('.ant-aendern-btn').click();
    const r = s.$('antS-wohngeld-wid'); r.checked = true; K.fire(s, r, 'change');
    s.$('antDatum-wohngeld').value = tagIn(-1);
    art.querySelector('form button[type="submit"]').click(); await K.warte(30);
  }
  K.nav(s, 'start'); await K.warte(30);
  ck('[bw-faelle-kette] Meine Anträge „Widerspruch“ → Status in der Zeile „Herr Petrov“', !!art && text(zeileVon(s, 'Herr Petrov').querySelector('.bw-st')) === tx('ant.s.wid'), art ? text(zeileVon(s, 'Herr Petrov').querySelector('.bw-c4')) : 'kein Antrag');
  ck('[bw-faelle-kette] „Erika“ hat jetzt eine gemerkte Frist: nicht mehr „Neu“, sondern „In Arbeit“; kein Antragsstand erfunden (28.12.2026)', text(zeileVon(s, 'Erika').querySelector('.bw-st')) === tx('bw.st.arbeit'));
  ck('[bw-faelle-kette] keine Skriptfehler', s.errors.length === 0, s.errors);
}

// ---------- [bw-faelle-gesperrt] ----------
async function gesperrt() {
  const mem = vorgaenge(3);
  const s = await berater(mem);
  K.nav(s, 'ordner'); await K.warte(10);
  // Herr Petrov (9 Tage, bescheid) sperren
  K.bearbeiten(s, true);
  K.knopf(K.zeile(s, 'Herr Petrov'), DE['vgp.sperren']).click();
  s.$('vgGPin').value = '482913'; s.$('vgGPin2').value = '482913';
  if (s.$('vgGKurz')) s.$('vgGKurz').value = '';
  K.submit(s, s.$('vgGForm'));
  await K.bis(() => !s.$('vgGForm'), 40000);
  K.bearbeiten(s, false);
  K.nav(s, 'start'); await K.warte(30);
  const z = s.d.querySelector('#bwTab tr.zu');
  ck('[bw-faelle-gesperrt] gesperrter Fall: „Gesperrter Fall“, Frist „erst entsperren“, Status „Gesperrt“', !!z && text(z.querySelector('.bw-name')) === tx('bw.gespName') && text(z.querySelector('.bw-c3')).includes(tx('bw.gesp')) && text(z.querySelector('.bw-st')) === tx('bw.st.gesp'), z && text(z));
  ck('[bw-faelle-gesperrt] sein Name und seine Frist nirgends auf der Startseite', !K.sichtbar(bw(s)).includes('Petrov') && !K.sichtbar(bw(s)).includes('Frist 1'));
  ck('[bw-faelle-gesperrt] zählt nicht bei „Fristen in 7 Tagen“ (nur Familie Yilmaz)', text(s.d.querySelector('.bw-anz')) === tx('bw.anz', { n: '3' }) + ' · ' + tx('bw.bald1'), text(s.d.querySelector('.bw-anz')));
  z.querySelector('.bw-fall').click(); await K.bis(() => !!s.$('vgGPin'), 3000);
  ck('[bw-faelle-gesperrt] Antippen: Mein Ordner mit PIN-Feld des Falls', s.$('app').getAttribute('data-ansicht') === 'ordner' && !!s.$('vgGForm') && !!s.$('vgGPin'));
  ck('[bw-faelle-gesperrt] keine Skriptfehler', s.errors.length === 0, s.errors);
}

// ---------- [bw-faelle-werkzeuge] und [bw-faelle-nav] ----------
async function werkzeuge() {
  const s = await berater(vorgaenge(2));
  const pruef = async (id, fn, name) => { K.nav(s, 'start'); await K.warte(20); const b = s.$(id); if (!b) { ck('[bw-faelle-werkzeuge] ' + name + ': Knopf fehlt', false); return; } b.click(); await K.bis(fn, 3000); ck('[bw-faelle-werkzeuge] ' + name, fn(), s.$('app').getAttribute('data-ansicht')); };
  await pruef('bwWz-check', () => s.$('app').getAttribute('data-ansicht') === 'leistungen', 'Leistungs-Check');
  await pruef('bwWz-brief', () => s.$('app').getAttribute('data-ansicht') === 'briefe', 'Brief einlesen');
  await pruef('bwWz-pflege', () => s.$('app').getAttribute('data-ansicht') === 'pflegestart', 'Pflege');
  await pruef('bwWz-afh', () => s.$('app').getAttribute('data-ansicht') === 'briefe' && sicht(s.$('afStart')), 'Ausfüllhilfe (Antragsformular)');
  await pruef('bwSt-lizenz', () => s.$('app').getAttribute('data-ansicht') === 'einst' && sicht(s.$('es-fach')), 'Lizenz (Für Fachkräfte)');
  // Statistik nur, wenn eingeschaltet
  s.$('stAnBtn').click(); await K.warte(20);
  await pruef('bwSt-stat', () => sicht(s.$('es-fach')) && s.$('stBereich').open, 'Statistik (eingeschaltet)');
  // Menü „Hilfe“, Hinweis im Kopf
  s.$('navHilfe').click(); await K.bis(() => !!s.$('hilfeFenster') && !s.$('hilfeFenster').hidden, 3000);
  ck('[bw-faelle-nav] Menü „Hilfe“ öffnet die Hilfe', !!s.$('hilfeFenster') && !s.$('hilfeFenster').hidden);
  if (s.w.Bausteine) s.w.Bausteine.hilfeSchliessen(false);
  ck('[bw-faelle-nav] Hinweis im Kopf: „Beratungsmodus · Test-Beratungsstelle“ mit „Ansicht für Ratsuchende zeigen“, vor dem Kopf der Seite', text(s.$('beratungBandT')) === 'Beratungsmodus · Test-Beratungsstelle' && sicht(s.$('rsAnBand')) && s.$('beratungBand').nextElementSibling === s.d.querySelector('header.top'));
  // Skizze A (14.12.2026): Seitenleiste am PC zeigt Fälle (start), Fristen, Suche, Statistik (nur eingeschaltet), Einstellungen, Hilfe; „Mein Ordner“ nur Handy/Tablet (CSS)
  ck('[bw-faelle-nav] Menü: Start/Fälle, Mein Ordner, Fristen, Suche, Statistik, Sprache, Hilfe, Einstellungen', [...s.d.querySelectorAll('#appnav button')].map((b) => b.getAttribute('data-ansicht') || b.id).join() === 'start,ordner,navFristen,navSuche,navStat,navSprache,navHilfe,einst');
  ck('[bw-faelle-werkzeuge] keine Skriptfehler', s.errors.length === 0, s.errors);
}

(async () => {
  await sichtTest();
  await mengen();
  await kette();
  await gesperrt();
  await werkzeuge();
  ende();
})().catch((e) => { console.log('FAIL [bw-faelle] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
