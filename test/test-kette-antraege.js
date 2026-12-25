// [kette-antraege] Ganzer Ablauf des neuen Antragswegs am Stück (Qualitätstor, „Prozessketten“; Auftrag 25.12.2026), SoLo Start in JSDOM, Rollen privat und Beratung (Testlizenz):
// Check → Ergebnis → Antragsmappe → „Antrag ausfüllen lassen“ → Vordruck → „Meine Anträge“: abgeschickt → Bescheid da → Bescheid prüfen → Widerspruch (Beratung mit Begründung, privat neutral und
// fristwahrend). Jobcenter, Wohngeld, Kinderzuschlag, Sozialhilfe, Pflegegrad; je mit eingebauten Fehlern im Bescheid (Miete gekürzt, Einkommen zu hoch, Pflegegrad zu niedrig) und Gegenprobe.
// Aufruf: node test/test-kette-antraege.js [ggeld,wohngeld,kiz,gsa,pflege]   (vorher UMFANG=start node scripts/build.js). Bekannte, gemeldete App-Fehler: OFFEN unten, werden ausgegeben, nie verschwiegen.
'use strict';
const fs = require('fs'), path = require('path'), K = require('./kette-hilfe.js'), A = require('./kette-antraege-hilfe.js'), B = require('./kette-bescheid/briefe.js'), T = require('./profi-testlizenz.js'), PI = require('../erweiterungen/pflege-import.js'), P = require('../erweiterungen/pflege.js');
const { einschaetzen } = require('./kette-pflege-hilfe.js'), { ck, ende } = K.pruefer('kette-antraege'), { klick, knopf } = A, { warte, bis } = K;
const VERBOTEN = /zu deinen Lasten|Fehler|falsch berechnet|zu wenig|zu niedrig|zu viel|zu hoch|Vermutlich|rechtswidrig|steht dir zu/i;
const isoVor = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10), deVor = (n) => isoVor(n).split('-').reverse().join('.'); // testguete: ok (Tag vor heute, damit Fristen im Test laufen)
const GUTACHTEN = fs.readFileSync(path.join(__dirname, 'erweiterungen', 'muster', 'feste', 'pk-bescheid-gutachten-kette.txt'), 'utf8').replace(/\{BRIEFDATUM\}/g, deVor(9));
const txt = (s, id) => (s.$(id) ? s.$(id).textContent.replace(/\s+/g, ' ').trim() : ''), werte = (f) => JSON.stringify(f.map((x) => x.werte));
// Anschrift der Person mit dem Bescheid
const ALI = { str: 'Fürther Straße', nr: '12', plz: '90429', ort: 'Nürnberg' };
const FAELLE = {
  ggeld: { p: 'bs', state: { adults: 1, kids: 2, kidsU6: 1, kids14: 0, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 1000, ek1Netto: 800, miete: 850, heizkosten: 100, mietstufe: '3', vermoegen: 500, gebJahr: 1990, plz: '90419', bezug: {} },
    personen: [{ vor: 'Maria', nach: 'Beispiel', geb: '04.05.1990' }, { vor: 'Leo', nach: 'Beispiel', geb: '14.03.2018' }, { vor: 'Mia', nach: 'Beispiel', geb: '02.11.2022' }], antw: { grundmiete: '650', nebenkosten: '100', heizkosten: '100' }, vordruck: 'HA', im: ['650,00', 'Clarsbacher Straße', 'Leo'],
    richtig: B.jc({ regel: 1310, ae: 202.68, gm: 750, heiz: 100, eink: 472, kg: 518 }),
    fehler: [['Miete gekürzt', B.jc({ regel: 1310, ae: 202.68, gm: 650, heiz: 100, eink: 472, kg: 518 }), 'Unterkunft und Heizung', /anerkannt 650,00 €, tatsächlich 750,00 €/], ['Einkommen zu hoch', B.jc({ regel: 1310, ae: 202.68, gm: 750, heiz: 100, eink: 552, kg: 518 }), 'Angerechnetes Einkommen', /höchstens 472,00 € anzurechnen/]] },
  wohngeld: { p: 'wg', state: { adults: 2, kids: 1, kidsU6: 0, kids14: 0, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 2400, ek1Netto: 1800, ek2Art: 'ohne', miete: 900, heizkosten: 120, mietstufe: '3', vermoegen: 2000, gebJahr: 1985, plz: '90429', bezug: {} },
    personen: [{ vor: 'Ali', nach: 'Beispiel', geb: '04.05.1985' }, { vor: 'Aylin', nach: 'Beispiel', geb: '01.02.1986' }, { vor: 'Can', nach: 'Beispiel', geb: '14.03.2017' }], antw: Object.assign({ familienstand: 'verheiratet', gesamtmiete: '900' }, ALI), vordruck: 'WG-BY', im: ['900,00', 'Fürther Straße 12', 'Can'],
    richtig: B.wg({ kalt: 780, miete: 856.8, eink: 1608.25, wg: 413 }), fehler: [['Miete gekürzt', B.wg({ kalt: 520, miete: 690.2, eink: 1608.25, wg: 400 }), 'Miete ohne Heizung', /Miete ohne Heizkosten von 520,00 € angesetzt/], ['Einkommen zu hoch', B.wg({ kalt: 780, miete: 856.8, eink: 1990, wg: 250 }), 'inkommen', /1\.990,00/]] },
  kiz: { p: 'kz', state: { adults: 2, kids: 2, kidsU6: 1, kids14: 0, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 2500, ek1Netto: 1900, ek2Art: 'ohne', miete: 1000, heizkosten: 130, mietstufe: '3', vermoegen: 2000, gebJahr: 1988, plz: '90429', bezug: { kindergeld: true } },
    personen: [{ vor: 'Rosa', nach: 'Beispiel', geb: '04.05.1988' }, { vor: 'Emil', nach: 'Beispiel', geb: '01.02.1987' }, { vor: 'Leo', nach: 'Beispiel', geb: '14.03.2018' }, { vor: 'Mia', nach: 'Beispiel', geb: '02.11.2022' }], antw: Object.assign({ familienstand: 'verheiratet' }, ALI), vordruck: 'KIZ1', im: ['Beispiel, Rosa', 'Fürther Straße 12', 'Mia'],
    richtig: B.kz({ wohn: 1000, bedarf: 1722, eink: 1522, kiz: 594 }), fehler: [['Miete gekürzt', B.kz({ wohn: 900, bedarf: 1651, eink: 1522, kiz: 500 }), 'Wohnkosten', /900,00/], ['Einkommen zu hoch', B.kz({ wohn: 1000, bedarf: 1722, eink: 1900, kiz: 200 }), 'Einkommen der Eltern', /1\.900,00/]] },
  gsa: { p: 'ga', state: { adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 1000, ek1Netto: 900, miete: 600, heizkosten: 80, mietstufe: '3', vermoegen: 1000, gebJahr: 1944, alter: true, plz: '90429', bezug: {} },
    personen: [{ vor: 'Erna', nach: 'Beispiel', geb: '04.05.1944' }], antw: ALI, vordruck: '', im: ['Erna', 'Fürther Straße'],
    richtig: B.sa({ regel: 563, gm: 520, heiz: 80, eink: 900 }), fehler: [['Miete gekürzt', B.sa({ regel: 563, gm: 450, heiz: 60, eink: 900 }), 'Unterkunft und Heizung', /anerkannt 450,00 €, tatsächlich 520,00 €/], ['Einkommen zu hoch', B.sa({ regel: 563, gm: 520, heiz: 80, eink: 1000 }), 'inkommen', /900,00/]] },
  pflege: { p: 'pf', state: { adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 1100, ek1Netto: 1000, miete: 500, heizkosten: 60, mietstufe: '3', vermoegen: 1000, gebJahr: 1944, alter: true, pflegegrad: 'antrag', plz: '90429', bezug: {} }, personen: [{ vor: 'Erna', nach: 'Beispiel', geb: '04.05.1944' }], antw: ALI, vordruck: '', im: [] }
};
const NAME = (f) => f.personen[0].vor + ' ' + f.personen[0].nach;
function lies(s, text) { if (s.$('elPasteBox').hidden) klick(s, s.$('elPaste')); s.$('elText').value = text; klick(s, s.$('elLesen')); if (s.$('elJa')) klick(s, s.$('elJa')); }
function werteOk(s, p) {
  const u = s.$(p + '-erk-unten'); if (u && !u.hidden) klick(s, s.$(p + '-erk-ok'));
  if (p === 'bs') for (const tr of s.$('bs-personen').children) { const i = tr.querySelectorAll('input')[3]; if (tr.dataset.rolle === 'kind' && i.value === '') { i.value = '0'; K.fire(s, i, 'input'); } }
}
// „Meine Anträge“: Stand setzen wie eine Person
function stand(s, id, st, tag) {
  K.nav(s, 'ordner'); if (s.$('or-antraege')) klick(s, s.$('or-antraege')); const z = () => s.$('ant-' + id); if (!z()) return null;
  klick(s, z().querySelector('.ant-aendern-btn')); const r = s.$('antS-' + id + '-' + st); r.checked = true; K.fire(s, r, 'change'); if (tag) { const d = s.$('antDatum-' + id); d.value = tag; K.fire(s, d, 'input'); } klick(s, z().querySelector('form button[type="submit"]')); return z();
}
async function lauf(id, rolle, lic) {
  const f = FAELLE[id], tag = id + '/' + rolle, s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start', html: rolle === 'profi' ? lic.html(K.roh('start')) : undefined }); await A.vorbereiten(s);
  if (rolle === 'profi') { await bis(() => s.$('plCode')); s.$('plCode').value = lic.gueltig; klick(s, s.$('plEinlesen')); await bis(() => s.w.SoloProfi.frei()); await bis(() => s.$('beratungBtn')); klick(s, s.$('beratungBtn')); ck(tag + ': Lizenz gilt', s.w.SoloProfi.frei()); }
  await A.check(s, f.state);
  if (id === 'pflege') { // eigene Einschätzung: Pflegegrad 3, im Gutachten 2
    const G = PI.lies(GUTACHTEN, P); K.nav(s, 'start'); klick(s, s.$('goPflege')); await warte(30); klick(s, s.$('pu-schaetzen') || s.$('pu-schaetzen-knopf')); await warte(30);
    await einschaetzen(s, Object.assign({}, G.stufen, { '1.3': 2, '1.4': 2, '4.1': 1, '4.2': 1, '4.3': 3, '4.5': 2, '4.8': 1, '4.9': 1, '4.13': 0 }), { alter: 82, ink: 1, bk: false, m5: [] }); ck(tag + ': Einschätzung Pflegegrad 3', /Pflegegrad 3$/.test(s.$('pflegeAssist').querySelector('.pa-grad').textContent.trim()));
  }
  const auf = await A.ueberMappe(s, id); ck(tag + ': Check → Karte → Mappe → Antrag', auf === '', auf); if (auf) return;
  const r = id === 'ggeld' ? A.jobcenter(s, f.personen, f.antw) : A.fragen(s, f.personen, f.antw, 3); ck(tag + ': Antrag bis zum Schluss', id === 'ggeld' ? r.ende === 'Dein Antrag ist vorbereitet' && !r.spaeter.length : !r.fehler.length && !!r.ende, id === 'ggeld' ? r : [r.ende, r.fehler, r.spaeter]);
  const ergebnis = await A.fuellen(s, id === 'ggeld');
  if (f.vordruck) ck(tag + ': Vordruck gefüllt', ergebnis.dateien.some((x) => x.vordruck === f.vordruck), [ergebnis.knopf, ergebnis.dateien.map((x) => x.vordruck), A.blatt(s).textContent.slice(0, 300)]);
  const w = f.vordruck ? werte(ergebnis.dateien) : (klick(s, knopf(s, /^Antrag ansehen|Blatt zum Abschreiben|Brief ansehen/, A.blatt(s))), A.blatt(s).textContent); f.im.forEach((x) => ck(tag + ': „' + x + '“ steht im Antrag', w.includes(x), w.slice(0, 600))); ck(tag + ': nichts Kaputtes im Antrag', !/undefined|\[object|NaN/.test(w));
  s.w.AntragswegApp.schliessen(); ck(tag + ': Schließen führt zur Mappe', !s.$('mappe').hidden); klick(s, s.$('mappeClose'));
  // abgeschickt → kein „Heute schon Bescheid geben“ mehr; Bescheid da → prüfen
  let z = stand(s, id, 'ab', isoVor(40)); ck(tag + ': steht in „Meine Anträge“', !!z); if (!z) return; ck(tag + ': abgeschickt: noch kein „Bescheid prüfen“', !z.querySelector('.ant-bescheid') && /Abgeschickt/i.test(z.textContent), z.textContent.slice(0, 200));
  await A.direkt(s, id); await warte(5); { const k = s.d.querySelector('#aw .aw-vorab'); ck(tag + ': nach dem Abschicken kein „Heute schon Bescheid geben“', !k || k.hidden); } s.w.AntragswegApp.schliessen();
  z = stand(s, id, 'bescheid', B.DATUM.iso); const bp = z && z.querySelector('.ant-bescheid'); ck(tag + ': Knopf „Bescheid prüfen“', !!bp); if (!bp) return; klick(s, bp); ck(tag + ': richtige Prüfung mit Datum', s.$(f.p + '-datum').value === B.DATUM.iso && s.$(f.p + '-datum').getClientRects, s.$(f.p + '-datum').value);
  if (id === 'pflege') await pflege(s, tag, rolle); else {
    const pr = async (name, brief, stelle, grund) => {
      lies(s, brief); werteOk(s, f.p); await warte(10); const e = txt(s, f.p + '-erg'); if (rolle === 'privat') ck(tag + '/' + name + ': privat ohne Bewertung', !VERBOTEN.test(e), (e.match(VERBOTEN) || [])[0]);
      if (!grund) ck(tag + '/' + name + ': kein erfundener Grund', rolle === 'privat' ? /stimmt mit der allgemeinen Rechnung überein/.test(e) : !s.$(f.p + '-erg').querySelector('.abw'), e.slice(0, 500)); else ck(tag + '/' + name + ': Abweichung benannt', e.includes(stelle) && !/stimmt mit der allgemeinen Rechnung überein/.test(e) && (rolle === 'privat' || !!s.$(f.p + '-erg').querySelector('.abw')), e.slice(0, 500));
      klick(s, s.$(f.p + '-wid-mach')); const t = s.$(f.p + '-wid-text').value; ck(tag + '/' + name + ': Widerspruch zum Bescheid', /Widerspruch/.test(t) && t.includes(B.DATUM.de) && !/undefined|null/.test(t), t.slice(0, 300));
      ck(tag + '/' + name + ': Absender aus dem Antrag im Widerspruch', t.startsWith(NAME(f) + '\n') && t.includes((f.antw.str || A.FESTE.str) + ' ' + (f.antw.nr || A.FESTE.nr)), t.slice(0, 200));
      if (rolle === 'privat') ck(tag + '/' + name + ': privat nur fristwahrend', t.includes('Die Begründung reiche ich nach.') && !/Begründung:/.test(t)); else if (grund) ck(tag + '/' + name + ': Begründung nennt den Fehler', /Begründung:/.test(t) && grund.test(t), t.slice(250, 1500)); else ck(tag + '/' + name + ': Gegenprobe ohne Begründung', !/Begründung:/.test(t), t.slice(250, 900));
    };
    await pr('Gegenprobe', f.richtig); for (const x of f.fehler) await pr(...x); await pr('Gegenprobe danach', f.richtig);
  }
  ck(tag + ': keine Skriptfehler', !s.errors.length, s.errors.slice(0, 3)); s.w.close();
}
async function pflege(s, tag, rolle) {
  s.w.confirm = () => true; lies(s, GUTACHTEN); await bis(() => txt(s, 'pf-erg')); await warte(60); const x = s.$('pf-4.13'); const null413 = () => { const e = s.$('pf-4.13'); if (e && e.value === '') { e.value = '0'; K.fire(s, e, 'change'); } }; if (x) null413();
  const d = s.d.querySelector('#elErg .pp-datum-ok'); if (d) klick(s, d); if (s.$('pf-erk-ok')) klick(s, s.$('pf-erk-ok')); null413(); if (s.$('pf-m5-ok')) klick(s, s.$('pf-m5-ok')); await warte(60);
  const e = txt(s, 'pf-erg'); ck(tag + ': Pflegegrad 2 im Bescheid, eigene Einschätzung höher', /Pflegegrad 2/.test(e) && /In 2 von 6 Bereichen/.test(e), e.slice(0, 500)); if (rolle === 'privat') ck(tag + ': privat ohne Bewertung', !/rechtswidrig|falsch berechnet|steht dir zu/i.test(e));
  klick(s, s.$('pf-wid-mach')); const t = s.$('pf-wid-text').value; ck(tag + ': Absender aus dem Antrag im Widerspruch', t.startsWith('Erna Beispiel\nFürther Straße 12'), t.slice(0, 200));
  ck(tag + ': Widerspruch ' + rolle, t.includes('vom ' + deVor(9)) && (rolle === 'privat' ? /Die Begründung reiche ich nach\./.test(t) && !/Folgende Kriterien/.test(t) : /Folgende Kriterien/.test(t) && /Pflegegrad 3/.test(t)), t.slice(0, 1500));
}
// Miete im Antrag anders als im Check (800 + 120 + 90 statt 750 + 100): Der Bescheid mit der alten, niedrigeren Miete darf nicht als „stimmt überein“ gelten.
// Gemeldeter, noch nicht behobener Fund (ernst): wird bei jedem Lauf genannt; behoben → Test rot, dann hier als normale Prüfung eintragen
async function mieteAnders() {
  const f = FAELLE.ggeld, s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start' }); await A.vorbereiten(s); await A.check(s, f.state); await A.ueberMappe(s, 'ggeld'); A.jobcenter(s, f.personen, { grundmiete: '800', nebenkosten: '120', heizkosten: '90' }); ck('Miete anders: steht so im Antrag', /800,00/.test(werte((await A.fuellen(s, true)).dateien))); s.w.AntragswegApp.schliessen(); klick(s, s.$('mappeClose'));
  K.nav(s, 'start'); klick(s, s.$('goBriefe')); lies(s, f.richtig); werteOk(s, 'bs'); await warte(10); const e = txt(s, 'bs-erg'), ok = !/stimmt mit der allgemeinen Rechnung überein/.test(e);
  if (ok) ck('OFFEN ist behoben, bitte als normale Prüfung eintragen: Bescheid-Prüfung kennt die Miete aus dem Antrag', false, e.slice(0, 300)); else console.log('OFFEN (gemeldet 25.12.2026, ernst) Bescheid-Prüfung rechnet mit der Miete aus dem Check (' + s.$('bs-miete').value + ' + ' + s.$('bs-heiz').value + '), obwohl der Antrag 920 + 90 nennt, und sagt „stimmt überein“'); s.w.close();
}
(async () => {
  const lic = await T.testLizenzen(), nur = (process.argv[2] || Object.keys(FAELLE).join()).split(','), rollen = (process.argv[3] || 'privat,profi').split(',');
  for (const id of nur) for (const rolle of rollen) await lauf(id, rolle, lic).catch((e) => ck(id + '/' + rolle + ': Abbruch', false, e.stack));
  if (nur.includes('ggeld')) await mieteAnders().catch((e) => ck('Miete anders: Abbruch', false, e.stack)); ende();
})();
