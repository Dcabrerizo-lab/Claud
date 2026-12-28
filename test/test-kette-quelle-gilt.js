// [quelle-kette] Werte aus Check und Bescheid über mehrere Fälle in der gebauten App (Nachprüfung 28.12.2026: bis dahin nur gelesen, nie ausgeführt). Beratung mit Testlizenz, zwei Fälle:
// Fall Rosa mit Check, Akte und bestätigtem Jobcenter-Bescheid, Fall Jan ohne Bescheid. Geprüft wird über das echte Öffnen der Weiterbewilligung und des Wohngeldantrags: Fallwechsel, Schließen, Neuladen, anderer Name, Umzug,
// ältere Akte ohne Nachweis. Aufruf (nach node scripts/build.js): node test/test-kette-quelle-gilt.js
'use strict';
const K = require('./kette-hilfe.js'), TL = require('./profi-testlizenz.js'), H = require('./kette-antraege-hilfe.js'), { ck, ende } = K.pruefer('quelle-kette'), J = JSON.stringify;
const NR = '73514//0012345', JAHR = new Date().getFullYear() + 1, S = { adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 2500, ek1Netto: 1800, miete: 1010, heizkosten: 131, bezug: {}, plz: '91054', vermoegen: 0 }; // testguete: ok (Ende des Bescheids muss in der Zukunft liegen, die App liest das echte Datum)
const P = (name) => ({ name, geb: '04.05.1988', strasse: 'Musterweg 4', ort: '91054 Erlangen' }), BESCHEID = { v: 1, bs: { f: { 'bs-name': ['Rosa Beispiel'], 'bs-jc': ['Jobcenter Erlangen', { ausBrief: '1' }], 'bs-bg': [NR, { ausBrief: '1' }] }, st: { bz: { zeit: { von: (JAHR - 1) + '-11-01', bis: JAHR + '-10-31' } } } } };
const fall = (id, name, daten) => ({ id: id.padStart(12, '0'), name, erstellt: 1, geaendert: 1, daten });
let LIZ; const speicher = () => { const l = [fall('a1', 'Fall Rosa', { 'lotse.state': J({ s: S, p: P('Rosa Beispiel'), e: true }), 'lotse.pruefung': J(BESCHEID) }), fall('b2', 'Fall Jan', { 'lotse.state': J({ s: Object.assign({}, S, { miete: 640, heizkosten: 70, ek1Brutto: 1700 }), p: P('Jan Neumann'), e: true }) })]; return Object.assign({ 'lotse.ack': '1', 'lotse.checkWeg': 'alles', 'lotse.beratung': '1', 'lotse.profi': LIZ.gueltig, 'lotse.vorgaenge': J({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: l[0].id, liste: l } }) }, l[0].daten); };
async function start(mem) { const s = K.seite(mem, { fassung: 'start', breite: 1280, html: LIZ.html(K.roh('start')) }); await K.bis(() => s.w.__solo && s.w.SoloProfi && s.w.SoloProfi.geladen && s.w.SoloProfi.geladen() && s.w.__solo.vgListe); await H.vorbereiten(s); return s; }
const wechsle = async (s, id) => { s.w.__solo.vgOeffnen(id.padStart(12, '0')); await K.warte(80); }, oeffne = async (s, id) => { await H.direkt(s, id); return s.w.__awCtx.akte; };
// Was würde der Bildschirm jetzt anbieten? Mit den Werten, die die App selbst bereitgelegt hat
const biete = (s, a, T, id, i) => J(s.w.FragenBekannt.fuerFrage(s.w[T], { id }, { a, privat: null, tag: s.w.Antraege.heute(), land: 'BY', i: i == null ? null : i, p: i == null ? null : a.personen[i], x: {}, name: '', namen: () => '' }).map((y) => y.wert));
const nummer = (s, a) => biete(s, a, 'FragenWeiterbewilligung', 'bgNr'), miete = (s, a) => { const b = JSON.parse(J(a)); b.wg = Object.assign(b.wg || {}, { schonDa: 'ja' }); return biete(s, b, 'FragenWohngeld', 'gesamtmiete'); };
(async () => {
  LIZ = await TL.testLizenzen(); const mem = speicher(); let s = await start(mem), a;
  await wechsle(s, 'a1'); a = await oeffne(s, 'wba'); ck('Gegenprobe Fall Rosa: Nummer aus dem Bescheid', nummer(s, a).includes(NR), nummer(s, a)); ck('Gegenprobe Fall Rosa: Miete aus dem Check', /1\.010/.test(miete(s, a)), miete(s, a)); H.zu(s);
  ck('geschlossen: nichts mehr da', nummer(s, a) === '[]' && miete(s, a) === '[]');
  await wechsle(s, 'b2'); a = await oeffne(s, 'wba'); ck('Fall Jan: keine Nummer aus Rosas Bescheid', nummer(s, a) === '[]', nummer(s, a)); ck('Fall Jan: nur die eigene Miete', /640/.test(miete(s, a)) && !/1\.010/.test(miete(s, a)), miete(s, a)); H.zu(s);
  await wechsle(s, 'a1'); a = await oeffne(s, 'wba'); ck('zurück bei Rosa: beides wieder da', nummer(s, a).includes(NR) && /1\.010/.test(miete(s, a)), [nummer(s, a), miete(s, a)]);
  // Umzug auf der Karte, gespeichert, SoLo neu geöffnet
  a.personen[0].str = 'Ringstraße'; a.personen[0].nr = '9'; s.w.FragenBekannt.merken(a, s.w.Antraege.heute()); ck('andere Anschrift: weder Nummer noch Miete', nummer(s, a) === '[]' && miete(s, a) === '[]', [nummer(s, a), miete(s, a)]); s.w.__awCtx.speichern(a); H.zu(s); await s.w.__solo.fertig(); ck('keine Skriptfehler', !s.errors.length, s.errors); s.w.close();
  s = await start(mem); await wechsle(s, 'a1'); a = await oeffne(s, 'wba'); ck('neu geöffnet: Umzug gespeichert (Vorbedingung)', a.personen[0].str === 'Ringstraße', a.personen[0]); ck('neu geöffnet: weiter nichts von der alten Wohnung', nummer(s, a) === '[]' && miete(s, a) === '[]', [nummer(s, a), miete(s, a)]);
  // Andere Person auf der Karte
  Object.assign(a.personen[0], { vor: 'Jan', nach: 'Neumann', geb: '09.09.1990', str: 'Musterweg', nr: '4' }); s.w.PersonenStand.entscheide(a, a.personen[0].id, false); s.w.FragenBekannt.merken(a, s.w.Antraege.heute()); ck('andere Person bestätigt: weder Nummer noch Miete', nummer(s, a) === '[]' && miete(s, a) === '[]', [nummer(s, a), miete(s, a)]); s.w.close();
  // Ältere Akte ohne Nachweis
  { const m2 = speicher(); s = await start(m2); await wechsle(s, 'a1'); a = await oeffne(s, 'wba'); delete a.quelleFuer; s.w.__awCtx.speichern(a); H.zu(s); await s.w.__solo.fertig(); s.w.close(); s = await start(m2); await wechsle(s, 'a1'); a = await oeffne(s, 'wba'); ck('ältere Akte ohne Nachweis: kein Angebot', nummer(s, a) === '[]' && miete(s, a) === '[]', [nummer(s, a), miete(s, a)]); s.w.close(); }
  // Nach dem ersten Öffnen im Check eine Rente ergänzt: Der Antrag zeigt „Im Check steht: Rente“ und „Weiter“ speichert nicht still „Keine“ (Prüfer-Fund 28.12.2026)
  { const m3 = speicher(); s = await start(m3); await wechsle(s, 'a1'); a = await oeffne(s, 'ggeld'); s.w.__awCtx.speichern(a); H.zu(s); const st = JSON.parse(m3['lotse.state']); s.w.__solo.set(Object.assign({}, st.s, { ek1bArt: 'rente', ek1bBetrag: 300 })); s.w.__solo.speichern(); await s.w.__solo.fertig();
    a = await oeffne(s, 'ggeld'); const offen = s.w.Akte.faktenOffen(a, s.w.Antraege.heute()).map((x) => x.id); ck('Rente im Check ergänzt: wird im Antrag genannt', offen.includes('Renten'), offen);
    const b = JSON.parse(J(a)); b.personen[0].einnahmen = ['Keine']; ck('… und hält an, wenn „Keine“ dasteht', s.w.Akte.fehlende(b, s.w.Antraege.heute()).some((x) => /Renten/.test(x.fakt || ''))); s.w.close(); }
  ende();
})().catch((e) => { ck('Abbruch', false, e.stack); ende(); });
