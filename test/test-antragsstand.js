// Zustand der Anträge je Leistung (src/antragsstand.js), Prüfung 98fb5dba (F2) – ein Zustand statt vieler Merker.
//  [stand-durchlauf] jede Folge von Schritten bis zur Tiefe TIEFE gegen ein eigenes, einfaches Modell (letzte ausdrückliche Antwort je Antrag):
//    Anzeige widerspricht nie der letzten Antwort; nie abgelehnt/bewilligt ohne Antwort; Vergleich immer mit dem letzten bewilligten, sonst laufenden Antrag; nach „Bescheid da“ wird gefragt, nach der Antwort nicht noch einmal
//  [aend-bescheid] benannte Fälle: Folgeantrag, Widerspruch, zwei offene Anträge   [stand-ablage] Speichern und Laden, fremde Daten
'use strict';
const S = require('../src/antragsstand.js'), H = '2026-12-01', TIEFE = +(process.env.TIEFE || 7);
let n = 0, rot = 0; const ck = (t, ok, x) => { n++; if (!ok) { rot++; console.log('FAIL ' + t + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 900))); } };
let nr = 0; const st = (tag) => ({ v: 1, tag, stand: 'abgeschickt', f: { nr: ++nr }, erg: null, m: [] }), START = { s: 'vor', ab: null, bescheid: null, wid: null };
// Status setzen wie „Stand ändern“ (Antraege.ausFormular)
const setze = (alt, s, tag) => { const e = Object.assign({}, alt, { s }); if (s !== 'vor') e[s] = tag || null; if (s === 'wid' || (s === 'bescheid' && (alt.s === 'wid' || alt.hatWid))) e.hatWid = true; return S.ereignis(alt, e, { tag: H, stand: () => st(H) }); };
const text = (e) => S.lage(e).zeilen.map((z) => (z.frueher ? 'früher ' : '') + (S.lage(e).antr[z.nr].ab || '?') + ' ' + z.art).join(' | ');

{ // ---------- Durchlauf ----------
  const fehler = {}, melde = (r, z, e) => { if (!fehler[r]) fehler[r] = { weg: z.weg.join(' → '), text: text(e), antr: e.antr.map((a) => [a.id, a.ab, a.ergebnis, a.basis, a.widerspruch, a.dieser]) }; };
  let stufe = [{ e: START, m: {}, folge: 0, weg: [] }], schritte = 0; const gesehen = new Set();
  const schrittListe = (z) => {
    const e = z.e, x = S.lage(e), l = [['ab', () => setze(e, 'ab', H)], ['ab früher', () => setze(e, 'ab', '2026-11-01')], ['ab ohne Datum', () => setze(e, 'ab')], ['bescheid', () => setze(e, 'bescheid', H)], ['bescheid anderer Tag', () => setze(e, 'bescheid', '2026-11-20')], ['wid', () => setze(e, 'wid', H)], ['vor', () => setze(e, 'vor')]];
    x.kandidaten.forEach((i) => ['bewilligt', 'abgelehnt'].forEach((a) => l.push(['Antwort ' + a + ' zu ' + i, () => S.antwort(e, i, a), i, a])));
    x.zeilen.filter((y) => /bewilligt|abgelehnt/.test(y.art)).forEach((y) => ['bewilligt', 'abgelehnt'].forEach((a) => l.push(['ändern ' + a + ' zu ' + y.nr, () => S.antwort(e, y.nr, a), y.nr, a])));
    if (x.damals >= 0) l.push(['damals ja', () => S.damals(e, x.damals, true, st('2026-11-01'))], ['damals nein', () => S.damals(e, x.damals, false)]);
    x.zeilen.filter((y) => y.ohneStand).forEach((y) => l.push(['ab jetzt ' + y.nr, () => S.abJetzt(e, y.nr, st(H))])); x.zeilen.filter((y) => y.auch).forEach((y) => l.push(['auch dafür ' + y.nr, () => S.auchDafuer(e)])); return l;
  };
  for (let t = 0; t < TIEFE; t++) {
    const naechste = []; for (const z of stufe) for (const [name, tun, i, a] of schrittListe(z)) {
      schritte++; const alt = JSON.stringify(z.e), e = tun(), y = { e, folge: z.folge, weg: z.weg.concat(name) }, m = y.m = JSON.parse(JSON.stringify(z.m)); if (JSON.stringify(z.e) !== alt) melde('ändert den alten Eintrag', y, e);
      if (!e.antr) continue; e.antr.forEach((q) => { if (!q.id) q.id = ++y.folge; }); if (a) m[e.antr[i].id] = { a, wid: false }; if (name === 'wid' && z.e.s !== 'wid') { const d = (z.e.antr || []).findIndex((o) => o.dieser), dec = (z.e.antr || []).map((o, k) => (o.ergebnis !== 'offen' ? k : -1)).filter((k) => k >= 0).pop(), q = e.antr[d >= 0 ? d : dec !== undefined ? dec : e.antr.length - 1]; if (q) m[q.id] = Object.assign({ a: null }, m[q.id], { wid: true }); }
      const x = S.lage(e), mo = (q) => m[q.id] || { a: null, wid: false };
      e.antr.forEach((q) => { if (q.ergebnis !== (mo(q).a || 'offen')) melde('Ergebnis ohne oder gegen die letzte Antwort', y, e); });
      x.zeilen.forEach((q) => { const o = mo(e.antr[q.nr]), soll = o.wid ? 'widerspruch' : o.a || 'laeuft'; if (q.art !== soll) melde('Anzeige widerspricht der letzten Antwort', y, e); });
      if (a && !x.zeilen.some((q) => q.nr === i && q.art === a)) melde('letzte Antwort steht nicht da', y, e);
      const idx = e.antr.map((q, k) => k), bew = idx.filter((k) => mo(e.antr[k]).a === 'bewilligt').pop(), lauf = idx.filter((k) => !mo(e.antr[k]).a || mo(e.antr[k]).wid).pop(), soll = bew !== undefined ? bew : lauf !== undefined ? lauf : idx.length - 1; if (x.vergleich !== soll) melde('Vergleich mit dem falschen Antrag', y, e);
      if (/^bescheid/.test(name) && z.e.s !== 'bescheid' && !x.kandidaten.length) melde('neuer Bescheid: keine Frage', y, e);
      if (/^Antwort/.test(name) && x.kandidaten.length) melde('nach der Antwort gleich noch eine Frage', y, e);
      if (/^auch/.test(name) && !x.kandidaten.length) melde('„Auch dafür ist ein Bescheid da“ fragt nicht', y, e);
      if (e.s === 'bescheid' && !x.kandidaten.length) e.antr.forEach((q, k) => { if (!mo(q).a && !x.zeilen.some((o) => o.nr === k && o.auch)) melde('noch laufender Antrag ohne Knopf', y, e); });
      e.antr.forEach((q, k) => { if (!mo(q).a && !x.zeilen.some((o) => o.nr === k)) melde('laufender Antrag verschwiegen', y, e); });
      if (/^ab/.test(name) && !/jetzt/.test(name) && e.antr.filter((q) => mo(q).a === 'bewilligt' && !mo(q).wid).length > 1) melde('mehr als der letzte bewilligte aufgehoben', y, e);
      if (/^ab/.test(name) && !/jetzt/.test(name) && !e.antr.some((q) => q.ergebnis === 'offen')) melde('abgeschickt, aber kein laufender Antrag', y, e);
      if (e.antr.filter((q) => q.dieser).length > 1) melde('ein Bescheid zu zwei Anträgen', y, e);
      const v = S.fuerVergleich(e), va = e.antr[x.vergleich]; if (va && v && v.alt.merk && v.alt.merk.stand !== (va.ergebnis === 'bewilligt' ? 'bewilligt' : va.ergebnis === 'abgelehnt' && !va.widerspruch ? 'abgelehnt' : 'abgeschickt')) melde('Vergleich mit falschem Stand', y, e);
      if (va && (va.ergebnis !== 'abgelehnt' || va.widerspruch) && !v) melde('laufende Leistung ohne Vergleich', y, e); if (va && v && !v.alt.merk && x.damals < 0 && !x.zeilen.some((q) => q.ohneStand)) melde('nicht vergleichbar, aber nicht gesagt', y, e);
      const ohneId = (l) => l.map((q) => { const o = Object.assign({}, q); delete o.id; return o; }), lade = S.sauber(JSON.parse(JSON.stringify(e.antr)), (s) => s); if (JSON.stringify(ohneId(e.antr)) !== JSON.stringify(lade)) melde('Speichern und Laden ändert den Zustand', y, e);
      const k = JSON.stringify([e.s, e.hatWid, e.ab, e.bescheid, e.antr.map((q) => [q.ab, q.ergebnis, q.basis, q.widerspruch, q.dieser, q.stand && q.stand.tag])]); if (!gesehen.has(k)) { gesehen.add(k); naechste.push(y); }
    } stufe = naechste;
  }
  ck('[stand-durchlauf] genug Zustände', gesehen.size > 800 && schritte > 8000, [gesehen.size, schritte]);
  ['ändert den alten Eintrag', 'Ergebnis ohne oder gegen die letzte Antwort', 'Anzeige widerspricht der letzten Antwort', 'letzte Antwort steht nicht da', 'Vergleich mit dem falschen Antrag', 'Vergleich mit falschem Stand', 'laufende Leistung ohne Vergleich', 'nicht vergleichbar, aber nicht gesagt', 'neuer Bescheid: keine Frage', 'nach der Antwort gleich noch eine Frage', '„Auch dafür ist ein Bescheid da“ fragt nicht', 'noch laufender Antrag ohne Knopf', 'laufender Antrag verschwiegen', 'mehr als der letzte bewilligte aufgehoben', 'abgeschickt, aber kein laufender Antrag', 'ein Bescheid zu zwei Anträgen', 'Speichern und Laden ändert den Zustand'].forEach((r) => { ck('[stand-durchlauf] nie: ' + r, !fehler[r], fehler[r]); delete fehler[r]; });
  ck('[stand-durchlauf] jede Regel ist genannt', !Object.keys(fehler).length, fehler); if (process.env.ZAHL) console.log(gesehen.size + ' Zustände, ' + schritte + ' Schritte');
}
{ // ---------- [aend-bescheid] benannte Fälle ----------
  const bew = S.antwort(setze(setze(START, 'ab', H), 'bescheid', H), 0, 'bewilligt'), folge = setze(bew, 'ab', '2026-11-01'), nein = S.antwort(setze(S.damals(folge, 1, false), 'bescheid', H), 1, 'abgelehnt');
  ck('[aend-bescheid] Folgeantrag: Bewilligung bleibt, neuer Antrag läuft', text(folge) === 'früher 2026-12-01 bewilligt | 2026-11-01 laeuft' && S.lage(folge).neuer && S.lage(folge).damals === 1, text(folge));
  ck('[aend-bescheid] Folgeantrag abgelehnt: frühere Bewilligung gilt', text(nein) === 'früher 2026-12-01 bewilligt | 2026-11-01 abgelehnt' && S.lage(nein).vergleich === 0, text(nein));
  const wid = setze(nein, 'wid', H), da = setze(wid, 'bescheid', '2026-11-30'), ja = S.antwort(da, S.lage(da).kandidaten[0], 'bewilligt'); ck('[aend-bescheid] F2: Widerspruch gehört zum abgelehnten Folgeantrag, das Ja auch', S.lage(da).kandidaten.join() === '1' && text(ja) === 'früher 2026-12-01 bewilligt | 2026-11-01 bewilligt' && S.lage(ja).vergleich === 1, [text(wid), text(ja)]);
  const zwei = setze(setze(setze(setze(START, 'ab', '2026-12-01'), 'vor'), 'ab', H), 'bescheid', H), eins = S.antwort(zwei, 0, 'bewilligt'); ck('[aend-bescheid] zwei offene Anträge: erst zuordnen, danach „läuft noch“ mit Knopf, keine zweite Frage', S.lage(zwei).kandidaten.join() === '0,1' && !S.lage(eins).kandidaten.length && S.lage(eins).zeilen[1].auch && S.lage(S.auchDafuer(eins)).kandidaten.join() === '1', text(eins));
  ck('[aend-bescheid] Bewilligung nach Widerspruch: gilt bis zur Antwort weiter', S.fuerVergleich(setze(setze(bew, 'wid', H), 'bescheid', H)).alt.merk.stand === 'bewilligt'); const ab1 = S.antwort(setze(setze(START, 'ab', H), 'bescheid', H), 0, 'abgelehnt'), offen = setze(setze(ab1, 'wid', H), 'bescheid', H), v = S.fuerVergleich(offen).alt; ck('[aend-bescheid] abgelehnt, Widerspruch, neuer Bescheid: bis zur Antwort nicht als „läuft nichts“', v.s === 'bescheid' && v.merk.stand === 'abgeschickt', v);
  const mitBis = S.bis(bew, 0, '2027-05-31'); ck('[aend-bescheid] Enddatum am bewilligten Antrag, bei „Nein“ weg', S.fuerVergleich(mitBis).alt.merk.bis === '2027-05-31' && S.antwort(mitBis, 0, 'abgelehnt').antr[0].bis === null); const f2 = setze(mitBis, 'ab', H); ck('[aend-bescheid] neuer Antrag ist der zuletzt bekannte Stand', S.fuerVergleich(f2).seit.merk.f.nr === f2.antr[1].stand.f.nr && S.fuerVergleich(f2).alt.merk.bis === '2027-05-31');
}
// ---------- [stand-ablage] ----------
ck('[stand-ablage] Unsinn ergibt leere Liste', [null, 'x', {}, [null, 1, 'x', {}, { ergebnis: 'ja' }]].every((x) => !S.sauber(x).length)); ck('[stand-ablage] höchstens sechs, ein Bescheid nur zu einem Antrag', (() => { const l = S.sauber(Array.from({ length: 20 }, () => ({ ergebnis: 'bewilligt', dieser: true })), null); return l.length === 6 && l.filter((x) => x.dieser).length === 1; })());
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (antragsstand)' : 'Zustand der Anträge: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
