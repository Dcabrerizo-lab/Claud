// [kette-brief-foto] Bescheid aus einem Foto (erweiterungen/vorschau.js unsichereFelder über PruefpaketLesen.fuelle mit quelle.foto):
// welche gelesenen Werte „Bitte prüfen“ bekommen. Gebaute Start-Fassung (JSDOM). Qualitätstor Punkt 3, Vollerhebung vorschau.js (Issue #409).
// Fehlerart „ungeprüfter Wert gilt als bestätigt“ (Lesefehler im Foto führt zu falscher Zahl, ernst) und Gegenprobe (0 € ist ein gültiger Betrag):
//  - 0 € in Feldern, die 0 sein dürfen (Miete/Heizung im Bescheid, Mehrbedarf, Einkommen, Zahlbetrag, Vorauszahlung …): nicht unsicher
//  - Summenprobe Zahlbetrag = Bedarfe − Einkommen (Spielraum 1 €; beim Jobcenter Vielfache des Sofortzuschlags), Grundsicherung im Alter
//    ohne Sofortzuschlag, Einkommen über dem Bedarf
//  - vom Brieflesen als unsicher gemeldete Felder; von der Texterkennung als unsicher gemeldetes Datum
//  - unmögliches Datum (30.02.) im Bescheid und im Abrechnungszeitraum der Nebenkosten
// Aufruf: node test/test-kette-brief-foto.js
'use strict';
const K = require('./kette-hilfe.js');
const { ck, ende } = K.pruefer('kette-brief-foto');

(async () => {
  const mem = { 'lotse.ack': '1' };
  const s = K.seite(mem, { fassung: 'start' });
  await K.warte(80);
  const L = s.w.PruefpaketLesen;
  ck('PruefpaketLesen vorhanden', !!L && typeof L.fuelle === 'function');
  const FOTO = { foto: true, unsicher: [] };
  const lies = async (art, felder, extra, quelle) => { L.fuelle(art, Object.assign({ felder, unsicher: [] }, extra || {}), null, quelle || FOTO); await K.warte(10); };
  const unsicher = (ids) => ids.filter((id) => s.$(id) && s.$(id).classList.contains('pp-unsicher'));
  const keins = (ids) => unsicher(ids).length === 0;
  const RR = s.w.eval('Rules.RULES'), SZ = RR.sofortzuschlag;
  const JC = ['bs-b-regel', 'bs-b-kdu', 'bs-b-eink', 'bs-b-kg', 'bs-b-zahl'], GA = ['ga-b-regel', 'ga-b-kdu', 'ga-b-eink', 'ga-b-zahl'];

  // 1. Gegenprobe: 0 € in Feldern, die 0 sein dürfen
  await lies('jc', { 'bs-b-regel': 563, 'bs-b-kdu': 500, 'bs-b-eink': 0, 'bs-b-kg': 0, 'bs-b-zahl': 1063, 'bs-b-miete': 0, 'bs-b-heiz': 0 }, { datum: '2026-12-01' });
  ck('Jobcenter: Summe passt, 0 € bei Miete/Heizung/Einkommen: nichts unsicher', keins(JC.concat(['bs-b-miete', 'bs-b-heiz', 'bs-datum'])), unsicher(JC.concat(['bs-b-miete', 'bs-b-heiz', 'bs-datum'])));
  await lies('sa', { 'ga-b-regel': 563, 'ga-b-g': 0, 'ga-b-ww': 0, 'ga-b-kdu': 0, 'ga-b-eink': 0, 'ga-b-zahl': 563, 'ga-b-miete': 0, 'ga-b-heiz': 0 }, { datum: '2026-12-01' });
  const GA0 = ['ga-b-regel', 'ga-b-g', 'ga-b-ww', 'ga-b-kdu', 'ga-b-eink', 'ga-b-zahl', 'ga-b-miete', 'ga-b-heiz'];
  ck('Sozialamt: 0 € bei Mehrbedarf, Warmwasser, Unterkunft, Einkommen, Miete, Heizung: nichts unsicher', keins(GA0), unsicher(GA0));
  await lies('sa', { 'ga-b-regel': 563, 'ga-b-kdu': 400, 'ga-b-eink': 1200, 'ga-b-zahl': 0 }, { datum: '2026-12-01' });
  ck('Sozialamt: Einkommen über dem Bedarf, Zahlbetrag 0 €: nichts unsicher', keins(GA), unsicher(GA));
  await lies('vm', { 'nk-voraus': 0, 'nk-heiz': 0, 'nk-von': '2025-01-01', 'nk-bis': '2025-12-31' });
  ck('Nebenkosten: 0 € Vorauszahlung und Heizkosten, Zeitraum ein Jahr: nichts unsicher', keins(['nk-voraus', 'nk-heiz', 'nk-von', 'nk-bis']), unsicher(['nk-voraus', 'nk-heiz', 'nk-von', 'nk-bis']));
  // 2. Summenprobe
  await lies('jc', { 'bs-b-regel': 563, 'bs-b-kdu': 500, 'bs-b-eink': 100, 'bs-b-kg': 0, 'bs-b-zahl': 963.6 }, { datum: '2026-12-01' });
  ck('Jobcenter: 0,60 € mehr ausgezahlt: im Spielraum', keins(JC), unsicher(JC));
  await lies('jc', { 'bs-b-regel': 563, 'bs-b-kdu': 500, 'bs-b-eink': 100, 'bs-b-kg': 0, 'bs-b-zahl': 962.4 }, { datum: '2026-12-01' });
  ck('Jobcenter: 0,60 € weniger ausgezahlt: im Spielraum', keins(JC), unsicher(JC));
  await lies('jc', { 'bs-b-regel': 563, 'bs-b-kdu': 500, 'bs-b-eink': 100, 'bs-b-kg': 0, 'bs-b-zahl': 963 + 2 * SZ }, { datum: '2026-12-01' });
  ck('Jobcenter: zweimal Sofortzuschlag mehr: passt', keins(JC), unsicher(JC));
  await lies('jc', { 'bs-b-regel': 563, 'bs-b-kdu': 500, 'bs-b-eink': 100, 'bs-b-kg': 0, 'bs-b-zahl': 963 + 7 }, { datum: '2026-12-01' });
  ck('Jobcenter: 7 € zu viel: alle Beträge der Rechnung unsicher', unsicher(JC).length === JC.length, unsicher(JC));
  await lies('sa', { 'ga-b-regel': 563, 'ga-b-kdu': 400, 'ga-b-eink': 300, 'ga-b-zahl': 668.4 }, { datum: '2026-12-01' });
  ck('Sozialamt: 4,60 € zu viel (kein Sofortzuschlag): unsicher', unsicher(GA).length === GA.length, unsicher(GA));
  await lies('sa', { 'ga-b-regel': 563, 'ga-b-kdu': 400, 'ga-b-eink': 300, 'ga-b-zahl': 663.6 }, { datum: '2026-12-01' });
  ck('Sozialamt: 0,60 € zu viel: im Spielraum', keins(GA), unsicher(GA));
  await lies('sa', { 'ga-b-regel': 563, 'ga-b-kdu': 400, 'ga-b-eink': 300, 'ga-b-zahl': 662.4 }, { datum: '2026-12-01' });
  ck('Sozialamt: 0,60 € zu wenig: im Spielraum', keins(GA), unsicher(GA));
  await lies('sa', { 'ga-b-regel': 563, 'ga-b-kdu': 400, 'ga-b-eink': 1200, 'ga-b-zahl': 1.5 }, { datum: '2026-12-01' });
  ck('Sozialamt: Einkommen über dem Bedarf, trotzdem 1,50 € Zahlbetrag: unsicher', unsicher(GA).length === GA.length, unsicher(GA));
  // 3. Vom Brieflesen als unsicher gemeldet; von der Texterkennung als unsicher gemeldetes Datum
  await lies('jc', { 'bs-b-regel': 563, 'bs-b-kdu': 500, 'bs-b-eink': 0, 'bs-b-kg': 0, 'bs-b-zahl': 1063 }, { datum: '2026-12-01', unsicher: ['bs-b-kdu', 'bs-b-ae'] });
  ck('vom Brieflesen gemeldet: genau dieses Feld unsicher', unsicher(JC).join() === 'bs-b-kdu', unsicher(JC));
  await lies('jc', { 'bs-b-regel': 563, 'bs-b-kdu': 500, 'bs-b-eink': 0, 'bs-b-kg': 0, 'bs-b-zahl': 1063 }, { datum: '2026-12-01' }, { foto: true, unsicher: ['01.12.2026'] });
  ck('Texterkennung meldet das Datum als unsicher: Datum unsicher, Beträge nicht', unsicher(['bs-datum']).length === 1 && keins(JC), unsicher(JC.concat(['bs-datum'])));
  // 4. Unmögliches Datum
  await lies('jc', { 'bs-b-regel': 563, 'bs-b-kdu': 500, 'bs-b-eink': 0, 'bs-b-kg': 0, 'bs-b-zahl': 1063 }, { datum: '2026-02-30' });
  ck('Bescheid vom 30.02.: Datum unsicher', unsicher(['bs-datum']).length === 1);
  await lies('vm', { 'nk-voraus': 1200, 'nk-heiz': 600, 'nk-von': '2026-02-30', 'nk-bis': '2026-12-31' });
  ck('Nebenkosten ab 30.02.: Zeitraum unsicher', unsicher(['nk-von', 'nk-bis']).length === 2, unsicher(['nk-von', 'nk-bis']));
  ck('keine Skriptfehler', s.errors.length === 0, s.errors);
  ende();
})().catch((e) => { console.log('FAIL [kette-brief-foto] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
