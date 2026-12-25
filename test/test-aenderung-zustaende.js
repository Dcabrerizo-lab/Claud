// [aend-zustaende] Prüfung 92f12314, F1: jeder Zustand Antrag × Folgeantrag × Antwort × Bescheid, der sich in „Meine Anträge“ durch Tippen erreichen lässt (Breitensuche über die echte Oberfläche).
//  Regeln: nie „nicht bewilligt“/„Bewilligt: nein“ ohne ausdrückliches „Nein“ auf eine Frage nach der Bewilligung; nach „Bescheid da“ zu einem offenen Antrag wird immer gefragt;
//  ein laufender neuer Antrag wird nie verschwiegen; ohne früheren Stand steht das offen da; gespeichert und neu geladen bleibt alles gleich; nie zwei Fragen auf einmal
'use strict';
const H = require('./kette-hilfe.js'), { ck, ende } = H.pruefer('aend-zustaende');
const CHECK = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, kidsAlter: true, young: 0, ek1Art: 'lohn', art1: 'lohn', brutto: 2000, netto: 1500, ek1Brutto: 2000, ek1Netto: 1500, miete: 480, vermoegen: 1000, unterhalt: 300, gebJahr: 1990, bezug: {}, plz: '80331', bundesland: 'BY', mietstufe: 6 };
const TIEFE = +(process.env.TIEFE || 4 /* 5: über 1.200 Schritte, am 25.12.2026 einmal ganz gelaufen */), NEIN = /nicht bewilligt|bewilligt: nein/i;
(async () => {
  const A = H.seite({ 'lotse.ack': '1', 'lotse.checkWeg': 'alles' }, { fassung: 'start' }); await H.bis(() => A.w.__solo && A.w.__solo.set && A.w.Antraege.daten()); const an = A.w.Antraege, S = A.w.__solo, id = 'wohngeld';
  S.set(CHECK); S.unterseite('ordner', 'antraege'); const heute = an.heute(), tag = (n) => { const d = new Date(heute + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const eintrag = () => an.daten().a[id], art = () => A.$('ant-' + id), setze = (e) => an.aendern((d) => { d.a = { [id]: JSON.parse(JSON.stringify(e)) }; });
  const stand = (s, t) => { const x = art(); if (!x.querySelector('form.ant-form')) x.querySelector('.ant-aendern-btn').click(); const r = A.$('antS-' + id + '-' + s); r.checked = true; H.fire(A, r, 'change'); A.$('antDatum-' + id).value = t || ''; H.submit(A, art().querySelector('form.ant-form')); };
  const zeig = () => (art().querySelector('.aend-zusatz') || { textContent: '' }).textContent, frage = () => { const f = art().querySelector('.aend-zusatz .aend-ja'); return f ? f.closest('.aend-frage').querySelector('.aend-frage-t').textContent : ''; };
  const TUN = [['ab', () => stand('ab')], ['ab rückdatiert', () => stand('ab', tag(-30))], ['bescheid', () => stand('bescheid', heute)], ['wid', () => stand('wid', heute)], ['ja', '.aend-ja'], ['nein', '.aend-nein'], ['ja, zum alten', '.aend-ja', 1], ['nein, zum alten', '.aend-nein', 1], ['weiss', '.aend-weiss'], ['ändern', '.aend-antwort .aend-aendern'], ['ab jetzt', '.aend-ohnebis .aend-aendern']];
  const start = { s: 'vor', ab: null, bescheid: null, wid: null }, gesehen = new Set(), fehler = {}; let mitWahl = 0, n = 0, mitFolge = 0, ohneStand = 0;
  const melde = (r, z, t) => { if (!fehler[r]) fehler[r] = { weg: z.weg.join(' → '), text: t, e: JSON.stringify(z.e).replace(/"f":\{.*?\},"erg/g, '"erg').slice(0, 260) }; };
  setze({ s: 'ab', ab: tag(-60), bescheid: null, wid: null, merk: A.w.Aenderung.merken({ angaben: CHECK }, id, tag(-60), 'abgeschickt') }); stand('bescheid', tag(-50)); art().querySelector('.aend-ja').click(); const laeuft = JSON.parse(JSON.stringify(eintrag())); delete laeuft.vorAntwort;
  let stufe = [{ e: start, neinDa: false, weg: [] }, { e: laeuft, neinDa: false, weg: ['(bewilligt)'] }];
  for (let t = 0; t < TIEFE; t++) {
    const naechste = [];
    for (const z of stufe) for (const [name, tun, zumAlten] of TUN) {
      setze(z.e); const vor = JSON.parse(JSON.stringify(eintrag())), fr = frage(); let neinDa = z.neinDa;
      if (typeof tun === 'string') { const b = [...art().querySelectorAll('.aend-zusatz ' + tun)].filter((x) => name !== 'ab jetzt' || /Ab jetzt/.test(x.textContent))[0]; if (!b) continue; if (/^nein/.test(name) && /bewilligt\?/i.test(fr)) neinDa = true; b.click(); const welcher = /Gehört der Bescheid/.test(frage()); if (zumAlten && !welcher) continue; if (welcher) { mitWahl++; art().querySelector(zumAlten ? '.aend-nein' : '.aend-ja').click(); } } else tun();
      const e = JSON.parse(JSON.stringify(eintrag())), x = { e, neinDa, weg: z.weg.concat(name) }, txt = zeig(), f = frage(), offen = (y) => (y.merkNeu && y.merkNeu.stand === 'abgeschickt') || (y.ohneStand && !y.ohneStand.erg) || (y.merk && y.merk.stand === 'abgeschickt'); n++;
      if (NEIN.test(txt) && !neinDa) melde('„nein“ ohne ausdrückliches Nein', x, txt);
      if (e.s === 'bescheid' && offen(e) && !f) melde('Bescheid zu offenem Antrag: keine Frage', x, txt);
      if (e.s === 'bescheid' && vor.s === 'wid' && !f) melde('Bescheid nach Widerspruch: keine Frage', x, txt);
      if (e.s === 'ab' && e.merk && e.merk.stand !== 'abgeschickt' && !f && !/(läuft|kein früherer Stand)/.test(txt)) melde('laufender neuer Antrag verschwiegen', x, txt);
      if (e.ohneStand && e.ohneStand.erg !== 'abgelehnt' && !f && !/kein früherer Stand gespeichert/.test(txt)) melde('kein früherer Stand: nicht gesagt', x, txt);
      if (e.ohneStand && !f && !/Melde Änderungen der Stelle selbst/.test(txt) && e.ohneStand.erg !== 'abgelehnt') melde('kein früherer Stand: ohne Hinweis aufs Melden', x, txt);
      if (e.neuAbgelehnt && !neinDa) melde('Ablehnung gemerkt ohne ausdrückliches Nein', x, txt);
      if (art().querySelectorAll('.aend-zusatz .aend-ja').length > 1) melde('zwei Fragen auf einmal', x, txt);
      if (/undefined|null|\{/.test(txt)) melde('Platzhalter im Text', x, txt);
      { const neu = JSON.stringify(A.w.Antraege.normiere(JSON.stringify({ v: 1, a: { [id]: e } })).a[id]); if (JSON.stringify(Object.entries(JSON.parse(neu)).sort()) !== JSON.stringify(Object.entries(e).sort())) melde('Speichern und Laden ändert den Eintrag', x, neu.slice(0, 200)); }
      if (e.merk && e.merk.stand === 'bewilligt' && e.ohneStand) mitFolge++; if (e.ohneStand) ohneStand++;
      const m = (y) => y && y.stand + y.tag, kurz = (y) => y && [y.s, y.ab, m(y.merk), m(y.merkNeu), y.neuFragen, y.damals, y.ohneStand, y.neuAbgelehnt, y.hatWid], k = JSON.stringify([kurz(e), kurz(e.vorAntwort), neinDa]); if (!gesehen.has(k)) { gesehen.add(k); naechste.push(x); }
    }
    stufe = naechste;
  }
  if (process.env.ZAHL) console.log(gesehen.size, n, mitFolge, ohneStand, mitWahl);
  ck('genug Zustände erreicht, auch mit Folgeantrag ohne früheren Stand', gesehen.size > 100 && mitFolge > 10 && ohneStand > 30 && mitWahl > 3, [gesehen.size, n, mitFolge, ohneStand]);
  for (const r of ['„nein“ ohne ausdrückliches Nein', 'Bescheid zu offenem Antrag: keine Frage', 'Bescheid nach Widerspruch: keine Frage', 'laufender neuer Antrag verschwiegen', 'kein früherer Stand: nicht gesagt', 'kein früherer Stand: ohne Hinweis aufs Melden', 'Ablehnung gemerkt ohne ausdrückliches Nein', 'zwei Fragen auf einmal', 'Platzhalter im Text', 'Speichern und Laden ändert den Eintrag']) ck(r + ' kommt nie vor', !fehler[r], fehler[r]);
  // F1 am Stück
  setze(start); stand('ab'); stand('bescheid', heute); art().querySelector('.aend-ja').click(); stand('ab', tag(-30)); art().querySelector('.aend-nein').click(); const d1 = tag(-30), de = +d1.slice(8) + '.' + +d1.slice(5, 7) + '.' + d1.slice(0, 4);
  ck('Folgeantrag ohne früheren Stand: läuft, richtiges Datum', zeig().includes('Neuer Antrag vom ' + de + ' läuft. Dafür ist kein früherer Stand gespeichert.') && /Früherer Bescheid: bewilligt: ja/.test(zeig()), zeig()); stand('bescheid', heute); ck('Bescheid dazu: fragt', /bewilligt\?/.test(frage()), zeig());
  art().querySelector('.aend-nein').click(); ck('ausdrückliches Nein: steht so da, mit richtigem Datum', zeig().includes('Neuer Antrag vom ' + de + ': nicht bewilligt') && eintrag().merk.stand === 'bewilligt', zeig()); ck('keine Skriptfehler', !A.errors.length, A.errors); ende();
})().catch((e) => { console.log('FAIL [aend-zustaende] Abbruch: ' + e.stack); process.exit(1); });
