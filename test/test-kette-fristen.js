// Prozesskette „Fristen“ [kette-fristen] (Mutationstest Abläufe, Issue #357, 14.12.2026). Gebaute App SoLo Start (dist, JSDOM).
// A) Rechenkern gegen eine unabhängige Referenz im Test: jeder Tag 2024–2029 (Wochenende, die 9 bundesweiten Feiertage mit Ostern aus einer
//    Tabelle), Monatsende nach § 188 Abs. 2, 3 BGB / § 64 SGG, Bekanntgabe am 4. Tag (§ 37 Abs. 2 SGB X), Landesbehörde 3. Tag, Anhörung/
//    Mitwirkung ab Erhalt oder Briefdatum („ungefähr“), Mahn-/Vollstreckungsbescheid 2 Wochen ab Zustellung, fester Tag nie verschoben.
//    Fehlerart „falsche Frist“ [fri-rechnung] (Überlebende fristen.js:101 werktag, Feiertage).
// B) Erinnerungen auf dem Handy (pushTermine): 7, 2 und 0 Tage vorher um 9 Uhr, heute nur vor 9 Uhr, erledigte Fristen nie, Text je Anzahl
//    („eine Frist“/„{m} Fristen“, „Heute …“) [fri-push] (Überlebende fristen.js:723, :704).
// C) Titel und Notiz sprachneutral (tk/nk): Kostensenkungs-Frist zeigt den Titel in der App-Sprache, eigener Titel bleibt, Rechtsweg je Stelle
//    [fri-titel] (Überlebende fristen.js:301).
// D) Bedienung „Datum ändern“: auf/zu (aria-expanded), neues Datum → neu gerechnet [fri-aendern] (Überlebende fristen.js:515).
// Aufruf: node test/test-kette-fristen.js
'use strict';
const K = require('./kette-hilfe.js');
const I18N = require('../dist/i18n-start.js');
const { ck, ende } = K.pruefer('kette-fristen');
const DE = I18N.de;
const zwei = (x) => (x < 10 ? '0' : '') + x;
const isoU = (d) => d.getUTCFullYear() + '-' + zwei(d.getUTCMonth() + 1) + '-' + zwei(d.getUTCDate());
const tagU = (s) => { const a = s.split('-').map(Number); return new Date(Date.UTC(a[0], a[1] - 1, a[2])); };
const plus = (s, n) => { const d = tagU(s); d.setUTCDate(d.getUTCDate() + n); return isoU(d); };
// Ostersonntag (Tabelle, unabhängig von der Formel der App)
const OSTERN = { 2023: '2023-04-09', 2024: '2024-03-31', 2025: '2025-04-20', 2026: '2026-04-05', 2027: '2027-03-28', 2028: '2028-04-16', 2029: '2029-04-01', 2030: '2030-04-21', 2031: '2031-04-13' };
const feiertag = (s) => { const y = s.slice(0, 4), o = OSTERN[y]; return [y + '-01-01', plus(o, -2), plus(o, 1), y + '-05-01', plus(o, 39), plus(o, 50), y + '-10-03', y + '-12-25', y + '-12-26'].includes(s); };
const refWerktag = (s) => { let d = s; for (;;) { const w = tagU(d).getUTCDay(); if (w !== 0 && w !== 6 && !feiertag(d)) return d; d = plus(d, 1); } };
const refMonate = (s, n) => { const [y, m, d] = s.split('-').map(Number); const m0 = m - 1 + n, yy = y + Math.floor(m0 / 12), mm = ((m0 % 12) + 12) % 12; const letzter = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate(); return yy + '-' + zwei(mm + 1) + '-' + zwei(Math.min(d, letzter)); };
const refEnde = (bekannt, frist) => { const m = /^(\d+)([MWT])$/.exec(frist); const n = +m[1]; return refWerktag(m[2] === 'M' ? refMonate(bekannt, n) : plus(bekannt, m[2] === 'W' ? 7 * n : n)); };
// Rechnung je Art (Kommentar in src/fristen.js, Abruf der Quellen 20.11.2026)
function refRechne(e) {
  const b = e.basis || {};
  if (b.fest) return { bis: b.fest, wort: 'fest' };
  let z = null, frist = b.frist;
  if (e.art === 'wid' || e.art === 'klage') { z = b.zugang ? [b.zugang, 'gerechnet'] : b.datum ? [plus(b.datum, b.post === 3 ? 3 : 4), 'gerechnet'] : b.erhalten ? [b.erhalten, 'ungefaehr'] : null; frist = frist || '1M'; }
  else if (e.art === 'mb' || e.art === 'vb') { z = b.zugang ? [b.zugang, 'gerechnet'] : null; frist = '2W'; }
  else if (e.art === 'mit' || e.art === 'anh') z = b.abBrief ? (b.datum ? [b.datum, 'gerechnet'] : null) : b.erhalten ? [b.erhalten, 'gerechnet'] : b.datum ? [b.datum, 'ungefaehr'] : null;
  return z && frist ? { bis: refEnde(z[0], frist), wort: z[1], bekannt: z[0] } : { bis: null, wort: 'offen' };
}

(async () => {
  const mem = { 'lotse.ack': '1' };
  const s = K.seite(mem, { fassung: 'start' });
  await K.warte(80);
  const F = s.w.FristenOrdner;
  ck('Fristen-Modul in der Start-Fassung geladen', !!F && typeof F.rechne === 'function');

  // ---------- A) Rechenkern ----------
  let fehl = [], n = 0;
  const merk = (name, ist, soll) => { n++; if (ist !== soll && fehl.length < 12) fehl.push(name + ': ' + ist + ' statt ' + soll); };
  for (const y of Object.keys(OSTERN)) merk('Ostern ' + y, F.ostern(+y), OSTERN[y]);
  for (let d = '2024-01-01'; d <= '2029-12-31'; d = plus(d, 1)) {
    merk('werktag ' + d, F.werktag(d), refWerktag(d));
    merk('Feiertag ' + d, !!F.feiertage(+d.slice(0, 4))[d], feiertag(d));
    merk('Monat ' + d, F.endeMonat(d, 1), refEnde(d, '1M'));
    if (d.endsWith('1') || d.endsWith('9') || d >= d.slice(0, 8) + '28') {
      merk('2 Wochen ' + d, F.endeWochen(d, 2), refEnde(d, '2W'));
      merk('14 Tage ' + d, F.endeTage(d, 14), refEnde(d, '14T'));
      merk('3 Monate ' + d, F.plusMonate(d, 3), refMonate(d, 3));
      merk('12 Monate ' + d, F.plusMonate(d, 12), refMonate(d, 12));
    }
  }
  ck('[fri-rechnung] Werktage, Feiertage, Monats-/Wochen-/Tagesfristen an jedem Tag 2024–2029 (' + n + ' Werte)', fehl.length === 0, fehl);
  fehl = []; n = 0;
  const TAGE = ['2025-01-31', '2025-12-24', '2026-02-27', '2026-03-31', '2026-04-01', '2026-04-30', '2026-05-28', '2026-12-28', '2027-03-25', '2028-02-25'];
  for (const art of ['wid', 'klage', 'mit', 'anh', 'mb', 'vb', 'zahl', 'termin', 'frist', 'eigen']) for (const datum of [null, ...TAGE.slice(0, 5)]) for (const erhalten of [null, TAGE[5], TAGE[8]]) for (const zugang of [null, TAGE[6]])
    for (const extra of [{}, { post: 3 }, { abBrief: true }, { frist: '2W' }, { frist: '14T' }, { fest: TAGE[9] }]) {
      const e = { art, basis: Object.assign({ datum, erhalten, zugang }, extra) };
      const ist = F.rechne(e), soll = refRechne(e);
      merk('rechne ' + JSON.stringify(e), ist.bis + '|' + ist.wort, soll.bis + '|' + soll.wort);
      if (art === 'wid' && !extra.fest && !extra.abBrief && !extra.frist) { const wv = F.widerspruch(datum, zugang, erhalten, extra.post); merk('widerspruch ' + JSON.stringify(e), wv.bis + '|' + wv.wort, soll.bis + '|' + soll.wort); }
    }
  ck('[fri-rechnung] Rechnung je Art (Bescheid, Klage, Anhörung, Mitwirkung, Mahn-/Vollstreckungsbescheid, fester Tag) gegen die Referenz (' + n + ' Fälle)', fehl.length === 0, fehl);
  ck('[fri-rechnung] Frist-Dauer aus dem Brieftext', ['1 Monat', 'einem Monat', 'zwei Wochen', '14 Tagen', 'Monats', 'Woche', '3 Monaten', 'zwölf Tage', 'hundert Tage', '0 Tage', 'bald'].map((x) => F.dauerAusText(x)).join(',') === '1M,1M,2W,14T,1M,1W,3M,12T,,,'.split(',').map((x) => x || null).join(','), ['1 Monat', 'zwei Wochen', '0 Tage'].map((x) => F.dauerAusText(x)));

  // ---------- B) Erinnerungen auf dem Handy ----------
  const jetzt = (s0, h) => { const [y, m, d] = s0.split('-').map(Number); return new Date(y, m - 1, d, h, 0, 0); };
  const refPush = (enden, j) => {
    const h = j.getFullYear() + '-' + zwei(j.getMonth() + 1) + '-' + zwei(j.getDate()), tage = {};
    for (const bis of enden) for (const k of [7, 2, 0]) { const tg = plus(bis, -k); if (tg < h || (tg === h && j.getHours() >= 9)) continue; (tage[tg] = tage[tg] || {})[k] = (tage[tg][k] || 0) + 1; }
    const dat = (x) => { const [y, m, d] = x.split('-'); return d + '.' + m + '.' + y; };
    return Object.keys(tage).sort().slice(0, 60).map((tg) => {
      const t = Object.keys(tage[tg]).map(Number).sort((a, b) => a - b).map((k) => { const m = tage[tg][k]; if (k === 0) return m > 1 ? DE['fri.push.heuteMehr'].replace('{m}', m) : DE['fri.push.heute']; return (m > 1 ? DE['fri.push.inMehr'] : DE['fri.push.in']).replace('{n}', k).replace('{m}', m).replace('{datum}', dat(plus(tg, k))); });
      return { id: Number(tg.replace(/-/g, '')), tag: tg, body: t.join(' ') + ' ' + DE['fri.push.mehr'] };
    });
  };
  const datumSicht = (x) => { const [y, m, d] = x.split('-'); return d + '.' + m + '.' + y; };
  const pushFaelle = [
    [['2026-12-20'], '2026-12-13', 8], [['2026-12-20'], '2026-12-13', 10], [['2026-12-15'], '2026-12-14', 8], [['2026-12-14'], '2026-12-14', 8], [['2026-12-14'], '2026-12-14', 9],
    [['2026-12-20', '2026-12-20', '2026-12-22'], '2026-12-01', 12], [['2026-12-20', '2026-12-20', '2026-12-18', '2026-12-13', '2026-12-13'], '2026-12-13', 7], [['2026-12-01'], '2026-12-14', 8]
  ];
  let pf = [];
  for (const [enden, tg, h] of pushFaelle) {
    const ist = F.pushTermine(enden, jetzt(tg, h)), soll = refPush(enden, jetzt(tg, h));
    // Datum im Text in der Form der App (TT.MM.JJJJ oder mit Wochentag): nur Teile vergleichen, die sicher gleich sind
    const norm = (l) => JSON.stringify(l.map((x) => ({ id: x.id, tag: x.tag, body: x.body.replace(/\([^)]*\)/g, '()') })));
    if (norm(ist) !== norm(soll)) pf.push({ enden, tg, h, ist: ist.map((x) => x.tag + ': ' + x.body), soll: soll.map((x) => x.tag + ': ' + x.body) });
    for (const x of ist) for (const k of [7, 2]) if (x.body.includes(DE['fri.push.in'].split('{n}')[0] + k + ' ') && !x.body.includes(datumSicht(plus(x.tag, k)).slice(0, 5))) pf.push({ datumFehlt: x });
  }
  ck('[fri-push] Erinnerungen 7/2/0 Tage vorher, 9 Uhr, heute nur vorher, Text je Anzahl', pf.length === 0, pf.slice(0, 3));
  // Erledigte Fristen bekommen nie eine Erinnerung; alle Vorgänge des Geräts zählen, gesperrte mit ihren gemerkten Enddaten (pushEnden).
  // Fristen-Modul der gebauten App mit nachgestelltem Mitteilungs-Plugin der App (LocalNotifications) und Speicher (wie test-ansicht-rs-leck).
  {
    const { JSDOM } = require('jsdom');
    const roh = K.roh('start');
    const m = /var FristenOrdner = \(function \(\) \{[\s\S]*?\n\}\)\(\);/.exec(roh);
    const Fd = new JSDOM('<!doctype html><body><div id="friListe"></div><button id="friPushBtn" hidden></button><p id="friPushWeb"></p><p id="friPushMsg"></p></body>', { runScripts: 'outside-only' });
    Fd.window.eval(m[0] + '\n;window.FristenOrdner = FristenOrdner;');
    const abgesagt = [];
    const FO = Fd.window.FristenOrdner, roh2 = { 'lotse.fristPush': '1', 'lotse.fristPushTage': JSON.stringify({ zu: ['2099-01-20'] }) }, plan = [];
    const heute = isoU(new Date()), in10 = plus(heute, 10), in12 = plus(heute, 12), in15 = plus(heute, 15), in20 = plus(heute, 20);
    const liste = (e) => JSON.stringify({ v: 1, e });
    const vg = [
      { id: 'a', aktiv: true, fristliste: liste([]) },
      { id: 'b', aktiv: false, fristliste: liste([{ id: 'x1', art: 'eigen', titel: 'Offen', basis: { fest: in10 }, bis: in10, quelle: 'hand', neu: 2 }, { id: 'x2', art: 'eigen', titel: 'Erledigt', basis: { fest: in12 }, bis: in12, quelle: 'hand', neu: 1, erledigt: heute }]) },
      { id: 'c', aktiv: false, fristliste: liste([{ id: 'x3', art: 'mit', stelle: 'jc', basis: { frist: '2W' }, quelle: 'brief', neu: 1 }]) }, // offen ohne Tag: keine Erinnerung
      { id: 'zu', zu: true }
    ];
    FO.speicherOrt({ laden: (cb) => cb(liste([{ id: 'y1', art: 'eigen', titel: 'Aktiv', basis: { fest: in15 }, bis: in15, quelle: 'hand', neu: 1 }, { id: 'y2', art: 'eigen', titel: 'Aktiv erledigt', basis: { fest: in20 }, bis: in20, quelle: 'hand', neu: 1, erledigt: heute }])), schreiben: (t, cb) => cb(null) });
    FO.init({ t: (k, p) => k + (p ? JSON.stringify(p) : ''), lang: () => 'de', datum: () => '', roh: { get: (k, cb) => cb(roh2[k] == null ? null : roh2[k]), set: (k, v) => { roh2[k] = v; }, remove: (k) => { delete roh2[k]; } },
      geraetAlle: () => vg, alle: () => vg, mitteilung: () => ({ checkPermissions: () => Promise.resolve({ display: 'granted' }), requestPermissions: () => Promise.resolve({ display: 'granted' }), schedule: (o) => { plan.push(...o.notifications); return Promise.resolve(); }, cancel: (o) => { abgesagt.push(...((o && o.notifications) || []).map((x) => x.id)); return Promise.resolve(); }, getPending: () => Promise.resolve({ notifications: [{ id: 20990101 }, { id: 20990102 }] }), createChannel: () => Promise.resolve() }) });
    await K.bis(() => plan.length > 0, 3000); await K.warte(300);
    const tage = plan.map((x) => { const d = String(x.id); return d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6); });
    const soll = [in10, in15, '2099-01-20'].flatMap((b) => [7, 2, 0].map((k) => plus(b, -k))).filter((tg, i, a) => tg > heute && a.indexOf(tg) === i).sort();
    ck('[fri-push] App: Erinnerungen für offene Fristen aller Vorgänge (auch gesperrte), nie für erledigte', JSON.stringify(tage.slice().sort()) === JSON.stringify(soll), { tage, soll });
    ck('[fri-push] App: jede Mitteilung am Tag um 9:00:00 Uhr, Kanal „fristen“, Titel und Text gesetzt', plan.length > 0 && plan.every((x) => { const d = x.schedule && x.schedule.at; const tg = String(x.id); return d instanceof Fd.window.Date || d instanceof Date ? (d.getHours() === 9 && d.getMinutes() === 0 && d.getSeconds() === 0 && d.getFullYear() + zwei(d.getMonth() + 1) + zwei(d.getDate()) === tg && x.channelId === 'fristen' && x.title === 'fri.push.titel' && /fri\.push\.mehr/.test(x.body)) : false; }), plan.slice(0, 2).map((x) => [x.id, String(x.schedule && x.schedule.at), x.channelId]));
    ck('[fri-push] App: alte geplante Mitteilungen vorher abgesagt (alle, mit ihren Nummern)', JSON.stringify(abgesagt.slice(0, 2)) === '[20990101,20990102]', abgesagt);
    ck('[fri-push] App: ungenaue Zeit erlaubt (kein exakter Wecker), auch im Ruhezustand', plan.every((x) => x.isExactNotification === false && x.schedule.allowWhileIdle === true));
    ck('[fri-push] App: Enddaten offener Fristen je Vorgang gemerkt (ohne erledigte), gesperrter Vorgang behält seine', (() => { const c = JSON.parse(roh2['lotse.fristPushTage'] || '{}'); return JSON.stringify(c.b) === JSON.stringify([in10]) && JSON.stringify(c.zu) === JSON.stringify(['2099-01-20']) && JSON.stringify(c.c) === '[]'; })(), roh2['lotse.fristPushTage']);
    Fd.window.close();
  }

  // ---------- B2) Schnittstelle für andere Bereiche (Kurzform) [fri-kurzform] ----------
  {
    const liste = () => JSON.parse(mem['lotse.fristliste'] || '{"e":[]}').e;
    const D1 = '2027-05-31', D2 = '2027-06-15';
    ck('[fri-kurzform] Kurzform { art, datum }: neu, als fester Tag', F.hinzu({ art: 'zahl', datum: D1, stelle: 'vm' }) === 'neu' && liste().some((e) => e.art === 'zahl' && e.basis.fest === D1 && e.bis === D1));
    ck('[fri-kurzform] gleiche Frist noch einmal: „da“', F.hinzu({ art: 'zahl', datum: D1, stelle: 'vm' }) === 'da');
    ck('[fri-kurzform] unbekannte Art (z. B. Kostensenkung): als „Frist“ mit eigenem Schlüssel und Titel', F.hinzu({ art: 'kostensenkung', datum: D1, titel: 'Wohnkosten senken' }) === 'neu' && liste().some((e) => e.art === 'frist' && e.titel === 'Wohnkosten senken' && e.bis === D1));
    ck('[fri-kurzform] unbekannte Art ohne gültigen Tag: abgelehnt', F.hinzu({ art: 'kostensenkung', datum: '31.05.2027' }) === false && F.hinzu({ art: 'Böse Art', datum: D1 }) === false);
    ck('[fri-kurzform] ausdrücklicher Tag „bis“ geht vor „datum“', F.hinzu({ art: 'termin', bis: D2, datum: D1, stelle: 'jc' }) === 'neu' && liste().some((e) => e.art === 'termin' && e.bis === D2 && e.basis.fest === D2) && !liste().some((e) => e.art === 'termin' && e.bis === D1));
    ck('[fri-kurzform] eigener Schlüssel: zwei Einträge gleicher Art und gleichen Tags bleiben getrennt', F.hinzu({ art: 'ksfrist', datum: '2027-07-01', schluessel: 'ks-2027-07-01-a' }) === 'neu' && F.hinzu({ art: 'ksfrist', datum: '2027-07-01', schluessel: 'ks-2027-07-01-b' }) === 'neu' && F.hinzu({ art: 'ksfrist', datum: '2027-07-01', schluessel: 'ks-2027-07-01-a' }) === 'da');
    ck('[fri-kurzform] ohne eigenen Schlüssel: verschiedene unbekannte Arten am selben Tag bleiben getrennt', F.hinzu({ art: 'abc', datum: '2027-08-02' }) === 'neu' && F.hinzu({ art: 'xyz', datum: '2027-08-02' }) === 'neu' && F.hinzu({ art: 'q', datum: '2027-08-02' }) === 'neu');
    ck('[fri-kurzform] Grundlage zum Rechnen und „bis“: die Grundlage gilt (kein fester Tag)', F.hinzu({ art: 'wid', stelle: 'pk', basis: { datum: '2026-11-20' }, bis: '2026-12-24' }) === 'neu' && liste().some((e) => e.art === 'wid' && e.stelle === 'pk' && !e.basis.fest && e.basis.datum === '2026-11-20' && e.bis === refRechne({ art: 'wid', basis: { datum: '2026-11-20' } }).bis), liste().filter((e) => e.stelle === 'pk'));
    ck('[fri-kurzform] zwei Widersprüche gleicher Stelle mit verschiedenem Briefdatum: zwei Fristen; gleiches Datum: „da“', F.hinzu({ art: 'wid', stelle: 'wg', basis: { datum: '2026-11-02' } }) === 'neu' && F.hinzu({ art: 'wid', stelle: 'wg', basis: { datum: '2026-11-09' } }) === 'neu' && F.hinzu({ art: 'wid', stelle: 'wg', basis: { datum: '2026-11-02' } }) === 'da');
    ck('[fri-kurzform] mit Grundlage (zum Rechnen) wird „datum“ nicht zum festen Tag', F.hinzu({ art: 'wid', stelle: 'sa', basis: { datum: '2026-12-01' }, datum: D2 }) === 'neu' && liste().some((e) => e.art === 'wid' && e.stelle === 'sa' && e.bis === refRechne({ art: 'wid', basis: { datum: '2026-12-01' } }).bis && !e.basis.fest));
  }

  // ---------- C) Titel sprachneutral ----------
  const E1 = { art: 'frist', tk: 'el.ks.titel', titel: 'alter Text', basis: { fest: '2027-05-31' } };
  ck('[fri-titel] Kostensenkungs-Frist: Titel aus dem Schlüssel in der App-Sprache (nicht der gespeicherte Text)', F.titelVon(E1) === DE['el.ks.titel'], F.titelVon(E1));
  ck('[fri-titel] unbekannter Schlüssel: gespeicherter Titel', F.titelVon({ art: 'frist', tk: 'gibt.es.nicht', titel: 'Mein Titel' }) === 'Mein Titel');
  ck('[fri-titel] eigene Frist: eigener Titel, Schlüssel zählt dort nicht', F.titelVon({ art: 'eigen', tk: 'el.ks.titel', titel: 'Eigen' }) === 'Eigen');
  ck('[fri-titel] Widerspruch Jobcenter / Wohngeld / ohne Stelle: Rechtsweg je Stelle', F.titelVon({ art: 'wid', stelle: 'jc' }) === DE['fri.art.wid'].replace('{stelle}', DE['fri.stelle.jc']) && F.titelVon({ art: 'wid', stelle: 'wg' }) === DE['fri.art.wid.wg'].replace('{stelle}', DE['fri.stelle.wg']).trim() && F.titelVon({ art: 'wid' }) === DE['fri.art.wid.offen'].replace(/\s*\(\s*\{stelle\}\s*\)/, '').replace('{stelle}', DE['fri.stelle.andere']).trim(), [F.titelVon({ art: 'wid', stelle: 'jc' }), F.titelVon({ art: 'wid' })]);
  ck('[fri-titel] Notiz: Schlüssel vor Text, sonst Text, sonst leer', F.notizVon({ nk: 'el.ks.tun.belege.t', notiz: 'x' }) === DE['el.ks.tun.belege.t'] && F.notizVon({ nk: 'nix', notiz: 'x' }) === 'x' && F.notizVon({}) === '');

  // ---------- C2/D) Über die Oberfläche: Liste in „Mein Ordner“, Titel, „Datum ändern“ ----------
  {
    const heute = isoU(new Date());
    const mem3 = { 'lotse.ack': '1', 'lotse.fristliste': JSON.stringify({ v: 1, e: [
      { id: 'k1', art: 'frist', tk: 'el.ks.titel', titel: 'Request to lower your housing costs', basis: { fest: plus(heute, 40) }, quelle: 'kostensenkung', neu: 3 },
      { id: 'w1', art: 'wid', stelle: 'jc', basis: { datum: plus(heute, -3) }, quelle: 'bescheid', neu: 2 },
      { id: 'm1', art: 'mit', stelle: 'jc', basis: { datum: plus(heute, -3), frist: '2W' }, quelle: 'brief', neu: 1 }] }) };
    const s3 = K.seite(mem3, { fassung: 'start' });
    await K.warte(60);
    K.nav(s3, 'ordner'); await K.warte(30);
    const karte = s3.$('or-fristen'); if (karte) karte.click();
    await K.bis(() => s3.$('fri-k1') && s3.$('fri-w1'), 4000);
    const h3 = (id) => { const a = s3.$('fri-' + id); return a && a.querySelector('h3') ? a.querySelector('h3').textContent : ''; };
    ck('[fri-titel] Liste: Kostensenkungs-Frist zeigt den deutschen Titel, nicht den gespeicherten englischen', h3('k1').includes(DE['el.ks.titel']) && !h3('k1').includes('Request'), h3('k1'));
    const art = s3.$('fri-w1');
    const kn = art && K.knopf(art, DE['fri.aendern']);
    ck('[fri-aendern] Knopf „Datum ändern“ vorhanden, zu', !!kn && kn.getAttribute('aria-expanded') !== 'true');
    if (kn) {
      kn.click();
      ck('[fri-aendern] erstes Tippen: Formular auf, aria-expanded true, Feld mit dem Briefdatum', !!art.querySelector('form') && kn.getAttribute('aria-expanded') === 'true' && art.querySelector('input[type=date]').value === plus(heute, -3));
      kn.click();
      ck('[fri-aendern] zweites Tippen: Formular zu, aria-expanded false', !art.querySelector('form') && kn.getAttribute('aria-expanded') === 'false');
      kn.click();
      const f = art.querySelector('form'), i = f && f.querySelector('input');
      if (i) { i.value = plus(heute, -10); K.submit(s3, f); }
      await K.warte(50);
      const e = JSON.parse(mem3['lotse.fristliste']).e.find((x) => x.id === 'w1');
      ck('[fri-aendern] neues Briefdatum gespeichert und neu gerechnet (4. Tag + 1 Monat, Werktag)', e && e.basis.datum === plus(heute, -10) && e.bis === refRechne({ art: 'wid', basis: { datum: plus(heute, -10) } }).bis, e);
    }
    {
      // Mitwirkung, gerechnet ab Briefdatum („ungefähr“): „Datum ändern“ fragt „bekommen am“, Feld leer (nie das Enddatum vorbelegt)
      const am = s3.$('fri-m1'), km = am && K.knopf(am, DE['fri.aendern']);
      if (km) km.click();
      const fm = am && am.querySelector('form'), im = fm && fm.querySelector('input');
      ck('[fri-aendern] Mitwirkung ab Briefdatum: Feld „bekommen am“ leer, nicht das Enddatum', !!im && im.value === '' && fm.querySelector('label').textContent === DE['fri.feld.erhalten'], im && [im.value, fm.querySelector('label').textContent]);
      // Eigene Frist (fester Tag): Feld mit dem Tag vorbelegt
      const e0 = { id: 'e1', art: 'eigen', titel: 'Eigene', basis: {}, bis: plus(heute, 9) };
      const ok = s3.w.FristenOrdner.hinzu({ art: 'eigen', titel: 'Eigene Frist', basis: { fest: plus(heute, 9) }, quelle: 'hand' }); await K.warte(30);
      const ae = [...s3.d.querySelectorAll('#friListe article')].find((x) => /Eigene Frist/.test(x.textContent));
      const ke = ae && K.knopf(ae, DE['fri.aendern']); if (ke) ke.click();
      const ie = ae && ae.querySelector('form input');
      ck('[fri-aendern] eigene Frist: Feld mit dem festen Tag vorbelegt', ok === 'neu' && !!ie && ie.value === plus(heute, 9), [ok, ie && ie.value, e0.id]);
    }
    ck('[kette-fristen] keine Skriptfehler (Oberfläche)', s3.errors.length === 0, s3.errors);
    s3.w.close();
  }
  ck('[kette-fristen] keine Skriptfehler', s.errors.length === 0, s.errors);
  s.w.close();
  ende();
})().catch((e) => { console.log('FAIL [kette-fristen] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
