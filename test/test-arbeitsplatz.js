// Arbeitsplatz für Beratungsstellen am PC [arbeitsplatz] (src/arbeitsplatz.js, Entwurf von David freigegeben 25.12.2026). Gebaute App SoLo Start mit Testlizenz. Auftrag: „Finde Fehler“.
//  - [sicht] Ohne Lizenz, ohne Beratungsmodus, in der Ansicht für Ratsuchende und unter 1024 px: #apKopf und #apFlaeche leer und versteckt.
//  - [reiter] Jeder Reiter öffnet die vorhandene Seite; zurück zu „Angaben“; Pfeiltasten.
//  - [angaben] Dieselbe Akte und dieselben Fragen: Haushalt zuerst, Antwort gilt erst mit „Weiter“, „Später“ macht nie ein „nein“, Entwurf bleibt beim Wechsel des Reiters.
//  - [antraege] Antrag aufnehmen, offene Fragen zählen, Blatt öffnen und zurück.
//  - [notiz] je Fall, nie in Weitergabe, Klientenblatt oder Akte; weg mit dem Fall.
//  - [wechsel] Fallwechsel: nichts vom vorigen Fall sichtbar.
// Aufruf: node test/test-arbeitsplatz.js (vorher UMFANG=start node scripts/build.js)
'use strict';
const K = require('./kette-hilfe.js'), TL = require('./profi-testlizenz.js'), W = require('../src/weitergabe.js'), V = require('../src/vorgaenge.js'), AP = require('../src/arbeitsplatz.js');
const { ck, ende } = K.pruefer('arbeitsplatz'); let LIZ = null;
const CHECK = JSON.stringify({ s: { adults: 1, kids: 1, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 900, ek1Netto: 750, miete: 620, bezug: {}, plz: '91054', bundesland: 'BY', mietstufe: '3' }, p: { ort: '91054 Musterstadt' } });
const faelle = () => { const l = [['a1', 'Fall Mira', { 'lotse.state': CHECK }], ['b2', 'Fall Okan', {}]].map(([id, name, daten]) => ({ id: id.padStart(12, '0'), name, erstellt: 1, geaendert: 1, daten })); const mem = { 'lotse.ack': '1', 'lotse.checkWeg': 'alles', 'lotse.vorgaenge': JSON.stringify({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: l[0].id, liste: l } }) }; Object.assign(mem, l[0].daten); return mem; };
async function berater(mem, breite, modus) {
  LIZ = LIZ || await TL.testLizenzen(); const s = K.seite(mem, { fassung: 'start', breite: breite || 1280, html: LIZ.html(K.roh('start')) }); await K.warte(80); if (!mem['lotse.profi']) await TL.lizenzEinlesen(s.w, LIZ.gueltig);
  K.nav(s, 'einst'); if (modus !== false && s.$('beratungBtn').getAttribute('aria-checked') !== 'true') s.$('beratungBtn').click(); await K.warte(30); K.nav(s, 'start'); await K.warte(20); return s;
}
const leer = (s) => ['apKopf', 'apFlaeche'].every((id) => s.$(id).hidden && !s.$(id).firstChild), flaeche = (s) => s.$('apFlaeche'), klick = (e) => { if (!e) throw new Error('Knopf fehlt'); e.click(); };
const fall = async (s, name) => { K.nav(s, 'start'); await K.warte(20); const z = [...s.$('bwStart').querySelectorAll('button')].find((b) => b.textContent.includes(name)); klick(z); await K.bis(() => s.$('apH') || /Wer lebt/.test(flaeche(s).textContent)); await K.warte(30); };
const weiter = (s) => klick(flaeche(s).querySelector('.aw-weiter')), titel = (s) => (flaeche(s).querySelector('.aw h2') || {}).textContent, taste = (s, key) => s.d.activeElement.dispatchEvent(new s.w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
const akte = (s) => JSON.parse(s.mem['lotse.akte'] || 'null');
(async () => {
  // ---------- sicht ----------
  { const s = K.seite(faelle(), { fassung: 'start', breite: 1280 }); await K.warte(80); for (const a of ['ordner', 'start']) { K.nav(s, a); await K.warte(20); ck('[sicht] ohne Lizenz nichts im DOM: ' + a, leer(s) && !s.$('app').classList.contains('ap-an')); } ck('[sicht] ohne Lizenz kein Skriptfehler', !s.errors.length, s.errors); s.w.close(); }
  { const s = await berater(faelle(), 1280, false); K.nav(s, 'ordner'); await K.warte(30); ck('[sicht] Lizenz ohne Beratungsmodus: nichts', leer(s)); s.w.close(); }
  { const s = await berater(faelle(), 390); await K.warte(150); K.nav(s, 'ordner'); await K.bis(() => !s.$('v-ordner').hidden); await K.warte(30); ck('[sicht] Handy: nichts, Mein Ordner wie bisher', leer(s) && !s.$('v-ordner').hidden); s.w.close(); }

  const s = await berater(faelle()); ck('[sicht] Startseite „Fälle“ ohne Fallkopf', leer(s)); await fall(s, 'Mira');
  ck('[sicht] Fallkopf mit Name, Haushalt, Frist', /Fall Fall Mira|Fall Mira/.test(s.$('apKopf').textContent) && /1 erwachsene Person, 1 Kind/.test(s.$('apKopf').textContent) && /keine Frist/.test(s.$('apKopf').textContent), s.$('apKopf').textContent);

  { let n = 0; const m = new s.w.MutationObserver((l) => { n += l.length; }); m.observe(s.$('app'), { attributes: true, subtree: true, childList: true }); await K.warte(200); m.disconnect(); ck('[sicht] steht still: kein ständiges Neuzeichnen', n === 0, n); }
  // ---------- angaben ----------
  ck('[angaben] zuerst der Haushalt, aus dem Check vorbereitet', titel(s) === 'Wer lebt bei dir?' && flaeche(s).querySelectorAll('.aw input').length >= 6, titel(s)); ck('[angaben] kein zweiter Kopf in der Fragen-Seite', !flaeche(s).querySelector('.aw-kopf, .aw-themen'));
  const inp = [...flaeche(s).querySelectorAll('.aw input')]; ['Mira', 'Beispiel', '04.05.1990', 'Leo', 'Beispiel', '14.03.2018'].forEach((v, i) => { inp[i].value = v; inp[i].dispatchEvent(new s.w.Event('input', { bubbles: true })); }); weiter(s); await K.warte(30);
  ck('[angaben] Haushalt gespeichert, Themen erscheinen', akte(s).personen.length === 2 && !!s.$('apT-konto') && !!s.$('apPersonen'), flaeche(s).textContent.slice(0, 200));

  // ---------- antraege ----------
  klick(s.$('apR-antraege')); await K.bis(() => /Anträge für diesen Fall/.test(flaeche(s).textContent)); ck('[antraege] Vorschläge aus dem Check', !!flaeche(s).querySelector('[id^="apN-"]'), flaeche(s).textContent.slice(0, 300)); ck('[antraege] Rechenweg-Platz leer und versteckt', s.$('apRechenweg').hidden && !s.$('apRechenweg').firstChild);
  const nimm = async (id) => { if (s.$('apN-' + id)) klick(s.$('apN-' + id)); else { s.$('apAnderer').value = id; klick(s.$('apAndererOk')); } await K.bis(() => s.$('apA-' + id)); }; await nimm('wohngeld'); await nimm('kiz');
  ck('[antraege] beide aufgenommen, mit Zahl der offenen Fragen', /Fragen offen/.test(s.$('apA-wohngeld').closest('tr').textContent) && /Fragen offen/.test(s.$('apA-kiz').closest('tr').textContent) && akte(s).fallAntraege.join() === 'wohngeld,kiz', akte(s).fallAntraege);
  klick(s.$('apA-wohngeld')); await K.bis(() => s.$('apT-einkommen')); ck('[angaben] Themen mit Zahl der offenen Fragen', /\d+ offen/.test(s.$('apT-einkommen').textContent) && /\d+ offen/.test(s.$('apT-wohnen').textContent), s.$('apT-einkommen').textContent);
  klick(s.$('apT-einkommen')); await K.warte(20); ck('[angaben] Tabelle und offene Frage zum Thema', flaeche(s).querySelectorAll('.pc-tabelle tbody tr').length > 1 && !!flaeche(s).querySelector('.aw .aw-weiter'), titel(s)); ck('[angaben] höchstens fünf Fragen', flaeche(s).querySelectorAll('.aw .aw-frage').length <= 5);
  let thema = '';
  { // Antwort gilt erst mit „Weiter“; Wechsel des Reiters: Entwurf bleibt, kein „nein“
    let jn = null; for (const t of ['wohnen', 'einkommen', 'lagen', 'antrag']) { if (jn || !s.$('apT-' + t)) continue; klick(s.$('apT-' + t)); await K.warte(20); jn = flaeche(s).querySelector('.aw .aw-fragen > .aw-frage .aw-reihe .aw-chip'); if (jn) thema = t; } const nein = () => (JSON.stringify(Object.assign({}, akte(s), { fragenEntwurf: 0 })).match(/"(nein|kein[a-z]*)"/g) || []).length, vor = nein(), ww = akte(s).warmwasser; klick(jn); await K.warte(10);
    ck('[angaben] vor „Weiter“ nur Entwurf', !!akte(s).fragenEntwurf && akte(s).warmwasser === ww && nein() === vor, akte(s).fragenEntwurf); klick(s.$('apR-fristen')); await K.warte(40); ck('[reiter] Fristen: vorhandene Seite, Fläche weg', !s.$('ordnerFristen').hidden && s.$('apFlaeche').hidden && s.$('apR-fristen').getAttribute('aria-current') === 'page' && !s.$('app').classList.contains('ap-flaeche'));
    ck('[angaben] Wechsel des Reiters: Angetipptes bleibt, kein stilles „nein“', nein() === vor && JSON.stringify(akte(s)).includes('zentral'), akte(s)); klick(s.$('apR-angaben')); await K.bis(() => s.$('apT-' + thema)); klick(s.$('apT-' + thema)); await K.warte(20); ck('[angaben] Angetipptes ist wieder zu sehen', /Zentral|Heizung/i.test(flaeche(s).textContent)); }
  { const spaeter = [...flaeche(s).querySelectorAll('.aw .aw-link')].find((b) => b.textContent === 'Später'), vor = titel(s); klick(spaeter); await K.warte(20); ck('[angaben] „Später“: weiter, nie dieselbe Seite in Schleife', titel(s) !== vor || /Verschoben|alles beantwortet/.test(flaeche(s).textContent), titel(s)); for (let i = 0; i < 12 && flaeche(s).querySelector('.aw .aw-weiter'); i++) { const b = [...flaeche(s).querySelectorAll('.aw .aw-link')].find((x) => x.textContent === 'Später'); if (!b) break; klick(b); await K.warte(10); }
    ck('[angaben] am Ende „Jetzt beantworten“ und nächstes Thema', !!s.$('apJetzt') && !!s.$('apWeiter'), flaeche(s).querySelector('.pc-mitte').textContent.slice(-200)); }
  { klick(s.$('apT-personen')); await K.warte(20); const b = flaeche(s).querySelector('.pc-tabelle button'); b.focus(); taste(s, 'ArrowDown'); ck('[tasten] Pfeil in der Tabelle: nächste Zeile, nur ein Tab-Halt', s.d.activeElement !== b && flaeche(s).querySelectorAll('.pc-tabelle button[tabindex="0"]').length === 1); s.$('apR-angaben').focus(); taste(s, 'ArrowRight'); ck('[tasten] Pfeil in den Reitern', s.d.activeElement.id === 'apR-ergebnis'); taste(s, 'End'); ck('[tasten] Ende', s.d.activeElement.id === 'apR-ordner'); }
  { const vorN = JSON.parse(s.mem['lotse.akte']).personen[0].nach; const z = [...flaeche(s).querySelectorAll('.pc-tabelle tbody tr')].find((t) => t.children[1].textContent === 'Nachname'); klick(z.querySelector('button')); await K.warte(10); const i = [...flaeche(s).querySelectorAll('.aw input')].find((x) => x.value === vorN); i.value = 'Musterfrau'; i.dispatchEvent(new s.w.Event('input', { bubbles: true })); weiter(s); await K.warte(20); ck('[angaben] Ändern über die Tabelle', akte(s).personen[0].nach === 'Musterfrau' && /Musterfrau/.test(flaeche(s).querySelector('.pc-tabelle').textContent), akte(s).personen[0].nach); }

  // ---------- reiter ----------
  for (const [r, id] of [['ergebnis', 'v-leistungen'], ['pflege', 'v-pflegestart'], ['briefe', 'v-briefe'], ['fristen', 'ordnerFristen'], ['ordner', 'ordnerHaupt']]) { klick(s.$('apR-' + r)); await K.warte(40); ck('[reiter] ' + r + ' öffnet ' + id, !s.$(id).hidden && s.$('apR-' + r).getAttribute('aria-current') === 'page' && s.$('apFlaeche').hidden && !s.$('apKopf').hidden, [s.$('app').getAttribute('data-ansicht')]); }

  // ---------- Blatt ----------
  klick(s.$('apR-antraege')); await K.bis(() => s.$('apA-kiz')); s.w.AntragswegApp.oeffnen('kiz'); await K.warte(40); ck('[antraege] Blatt offen, Angaben sind dieselben', !!s.$('aw') && !s.$('aw').hidden && s.$('app').classList.contains('pm')); s.w.AntragswegApp.schliessen(); await K.bis(() => s.$('apA-kiz') && !s.$('app').classList.contains('pm')); await K.warte(40); ck('[antraege] zu: Liste wieder da und bedienbar', !!s.$('apA-kiz') && akte(s).personen[0].nach === 'Musterfrau'); klick(s.$('apA-kiz')); await K.bis(() => s.$('apT-personen')); ck('[antraege] danach „Angaben“ weiter nutzbar', !!s.$('apT-personen'));

  // ---------- notiz und wechsel ----------
  s.$('apNotiz').value = 'Rückruf Vermieter GEHEIM'; s.$('apNotiz').dispatchEvent(new s.w.Event('input', { bubbles: true })); await K.warte(20); ck('[notiz] gespeichert, nicht in der Akte', s.mem['lotse.fallnotiz'] === 'Rückruf Vermieter GEHEIM' && !s.mem['lotse.akte'].includes('GEHEIM')); ck('[notiz] im Vorgang, nie in der Weitergabe', V.DATEN.includes('lotse.fallnotiz') && !JSON.stringify(W.FELDER || {}).includes('fallnotiz') && W.vorgangLeer({ 'lotse.fallnotiz': 'x' }) === false);
  await fall(s, 'Okan'); ck('[wechsel] nichts vom vorigen Fall', /Okan/.test(s.$('apKopf').textContent) && !/Mira|Musterfrau|GEHEIM/.test(s.$('apKopf').textContent + flaeche(s).textContent + s.$('apNotiz').value + [...flaeche(s).querySelectorAll('input')].map((x) => x.value).join()), flaeche(s).textContent.slice(0, 200)); await fall(s, 'Mira'); ck('[wechsel] zurück: Notiz und Angaben da', s.$('apNotiz').value.includes('GEHEIM') && akte(s).personen[0].nach === 'Musterfrau');

  // ---------- Ansicht für Ratsuchende ----------
  const mem2 = JSON.parse(JSON.stringify(s.mem)), v = JSON.parse(mem2['lotse.vorgaenge'] || '{}'); ck('[sicht] kein Skriptfehler', !s.errors.length, s.errors); s.w.close();
  if (v.klar) { v.klar.liste = v.klar.liste.filter((x) => x.id === v.klar.aktiv); mem2['lotse.vorgaenge'] = JSON.stringify(v); const r = await berater(mem2); await fall(r, 'Mira'); ck('[sicht] vorher: Notiz sichtbar (Gegenprobe)', r.$('apNotiz').value.includes('GEHEIM')); klick(r.$('apKlient')); await K.warte(60); for (const a of ['ordner', 'start', 'einst', 'ordner']) { K.nav(r, a); await K.warte(30); ck('[sicht] Ansicht für Ratsuchende: leer auf ' + a, leer(r) && !r.d.body.textContent.includes('GEHEIM')); } r.w.Arbeitsplatz.zeichnen(); r.w.Arbeitsplatz.neu(); await K.warte(30); ck('[sicht] auch direkt aufgerufen bleibt es leer', leer(r)); r.w.close(); }
  // Jede Seite der Fragen-Tabellen: Thema bekannt; Tippfehler in der Zuordnung fallen auf
  { const fs = require('fs'), path = require('path'), da = new Set(); fs.readdirSync(path.join(__dirname, '../src/fragen')).forEach((f) => { const t = require('../src/fragen/' + f); Object.keys(t.seiten || {}).forEach((x) => da.add(x)); }); const unbekannt = Object.values(AP.ZU).join(' ').split(' ').filter((x) => !da.has(x)); ck('[angaben] Zuordnung nennt nur Seiten, die es gibt', !unbekannt.length, unbekannt); }
  ende();
})().catch((e) => { ck(e.stack.split('\n').slice(0, 5).join(' | '), false); ende(); });
