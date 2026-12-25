// „So hat SoLo gerechnet“ (Vorschlag aus dem Vergleich mit der Konkurrenz, von David übernommen 25.12.2026): je Leistung die einzelnen Rechenschritte als Zeilen.
// NUR der Rechenteil: rein, ohne Oberfläche, läuft in Node. Ansicht: src/rechenweg-app.js (nur für Beratungsstellen).
// Keine zweite Rechnung: Der Regelkern merkt sich zu jedem angezeigten Betrag die Zwischenwerte, mit denen er entstanden ist (Rules.rechenwerte, src/rules.js mitWeg). Dieses Modul
// schreibt sie nur als Zeilen auf. Deshalb passt der Rechenweg immer zu genau dem Betrag auf der Karte; zeigt eine Karte keinen Betrag und keinen Grund aus der Rechnung, gibt es keinen.
//
// fuer(out, leistung) → null oder { leistung, seiten: [{ seite, zeilen, genau, angezeigt }], schaetzung: true, hinweise: [{ key, text }] }
//   hinweise: Wohngeld mit Rechentag ab 2027, solange die Reform nicht verkündet ist (Rules.RULES.wogg2027, nur dort gepflegt): Die Links führen zur Gesetzesfassung von heute, gerechnet wird mit den beschlossenen Regeln
//   seite: eins (ein Betrag) | von | bis (Spanne; „bis“ auch allein) | mind (mindestens) | nein (Einkommen zu hoch) | offen (Karte ohne Betrag) | satz (Unterhaltsvorschuss je Altersgruppe)
//   zeile: { block, key, text, betrag, art, paragraf, quelle, schaetzung }
//   art: plus | abzug | summe (Zwischensumme des Blocks) | rundung (mit Vorzeichen) | ergebnis. Beträge in Euro auf den Cent; bei plus und abzug immer positiv.
//   Jeder Block beginnt bei 0 und geht auf den Cent auf; kleine Reste aus dem Runden der einzelnen Zeilen stehen offen als „rundung“ da.
//   genau: ungerundetes Ergebnis, angezeigt: Betrag auf der Karte (auf 10 € gerundet) oder null.
// Texte: Vorschlag auf Deutsch (TEXTE); in src/lang kommen sie erst mit der Ansicht. Paragrafen und Quellen wie in src/rules.js, dort mit Abrufdatum; nichts neu behauptet.
var Rechenweg = (function () {
  'use strict';
  /* global Rules */
  var R = function () { return typeof Rules !== 'undefined' ? Rules : require('./rules.js'); };
  var GII = 'https://www.gesetze-im-internet.de/';
  var Q = {
    regel2: ['§ 20, § 23 SGB II', 'sgb_2/__20.html'], kdu2: ['§ 22 SGB II', 'sgb_2/__22.html'], mehr2: ['§ 21 SGB II', 'sgb_2/__21.html'], eink2: ['§ 11 SGB II', 'sgb_2/__11.html'], frei2: ['§ 11b SGB II', 'sgb_2/__11b.html'], sofort: ['§ 72 SGB II', 'sgb_2/__72.html'], bed2: ['§ 19 SGB II', 'sgb_2/__19.html'],
    regel12: ['§ 27a, § 28 SGB XII', 'sgb_12/__27a.html'], kdu12: ['§ 35 SGB XII', 'sgb_12/__35.html'], kdu12g: ['§ 42a, § 35 SGB XII', 'sgb_12/__42a.html'], pausch: ['§ 11b Abs. 1 Nr. 3 SGB II, § 6 GrusiGV', 'algiiv_2008/__6.html'], // GrusiGV: Grundsicherungsgeld-Verordnung. Wortlaut: docs/gesetze-stand.json
    mehr12: ['§ 30 SGB XII', 'sgb_12/__30.html'], eink12: ['§ 82 SGB XII', 'sgb_12/__82.html'], grund12: ['§ 82a SGB XII', 'sgb_12/__82a.html'], bed12: ['§ 42 SGB XII', 'sgb_12/__42.html'], bed12h: ['§ 27 SGB XII', 'sgb_12/__27.html'],
    beeg: ['§ 10 BEEG', 'beeg/__10.html'], kg: ['§ 66 EStG', 'estg/__66.html'], kiz: ['§ 6a BKGG', 'bkgg_1996/__6a.html'],
    wg11: ['§ 11, § 12 WoGG', 'wogg/__12.html'], wg9: ['§ 9 Abs. 2 WoGG', 'wogg/__9.html'], wg13: ['§ 13 WoGG', 'wogg/__13.html'], wg14: ['§ 14 WoGG', 'wogg/__14.html'], wg16: ['§ 16 WoGG', 'wogg/__16.html'], wg17: ['§ 17 WoGG', 'wogg/__17.html'], wg17a: ['§ 17a WoGG', 'wogg/__17a.html'], wg18: ['§ 18 WoGG', 'wogg/__18.html'], wg19: ['§ 19 WoGG', 'wogg/__19.html'], wg21: ['§ 21 WoGG', 'wogg/__21.html'],
    uvg2: ['§ 2 UVG', 'uhvorschg/__2.html'], ohne: ['', '']
  };
  // Beschriftung: {n}, {p}, {q} werden ersetzt
  var TEXTE = {
    regelElt: 'Regelbedarf Erwachsene', regelKind: 'Regelbedarf Kinder', miete: 'Miete mit Heizung', mehrAE: 'Zuschlag für Alleinerziehende', mehrBeh: 'Zuschlag wegen Behinderung', schw: 'Zuschlag für Schwangere', ww: 'Zuschlag für Warmwasser', bedarf: 'So viel ist im Monat nötig',
    netto: 'Einkommen netto', frei: 'Freibetrag für Arbeit', eg: 'Freibetrag beim Elterngeld', pausch: 'Pauschale für Versicherungen', unterhalt: 'Unterhalt, den du zahlst', auf0: 'Einkommen kann nicht unter 0 € sinken', einkEltern: 'Einkommen der Erwachsenen, das zählt', kindergeld: 'Kindergeld', kinder: 'Weiteres Einkommen der Kinder, soweit es zählt', einkommen: 'Einkommen, das zählt',
    arbeit: 'Freibetrag für Arbeit', wfbm: 'Freibetrag Werkstattlohn', grund: 'Grundrenten-Freibetrag', vorsorge: 'Freibetrag für zusätzliche Rente',
    abEinkommen: 'Einkommen, das zählt', deckt: 'Das Einkommen reicht schon aus', sofort: 'Sofortzuschlag für Kinder', runden: 'Gerundet auf 10 €', cent: 'Rundung auf Cent', ergebnis: 'Geschätzter Betrag im Monat', rechnerisch: 'Unterschied laut Rechnung (kein Betrag auf der Karte)',
    warm: 'Warmmiete', heiz: 'Heizkosten', heizGesch: 'Heizkosten (geschätzt)', cap: 'Teil der Miete über dem Höchstbetrag', heizPlus: 'Pauschale für Heizkosten', mieteM: 'Miete, die zählt', mMin: 'Angehoben auf den Mindestwert',
    eink_lohn: 'Lohn brutto', eink_selbst: 'Gewinn', eink_rente: 'Rente', eink_alg: 'Arbeitslosengeld', eink_kg: 'Krankengeld', eink_eg: 'Elterngeld', eink_wfbm: 'Werkstattlohn', eink_unt: 'Unterhalt für dich', eink_ohne: 'Einkommen', wk: 'Pauschale für Werbungskosten', quote: 'Abzug von {q} % für Steuer und Beiträge',
    kindZahl: 'Unterhalt, Unterhaltsvorschuss und Waisenrente der Kinder', kap: 'Zinsen und Kapitalerträge', kindLohn: 'Eigenes Einkommen der Kinder', kindLohnFrei: 'Freibeträge für Kinder mit Einkommen', uvgOffen: 'Möglicher Unterhaltsvorschuss', freiHaus: 'Freibeträge für Behinderung und Alleinerziehende', freiMoegl: 'Weitere mögliche Freibeträge', einkY: 'Einkommen, das zählt', yMin: 'Angehoben auf den Mindestwert',
    abAnteil: 'Eigener Anteil an der Miete (Formel im Gesetz)', zuschlag15: 'Zuschlag von 15 % laut Formel', ueber12: 'Zuschlag ab der 13. Person', deckel: 'Höchstens die Miete, die zählt', unterMin: 'Unter dem kleinsten Betrag gibt es kein Wohngeld',
    mieteAnteil: 'Anteil der Eltern an der Miete ({q} %)', bedarfEltern: 'So viel ist für die Eltern nötig', abBedarf: 'Bedarf der Eltern', ueber: 'So viel liegt das Einkommen über dem Bedarf', nichtDrueber: 'Das Einkommen liegt nicht über dem Bedarf', andereVoll: 'Anderes Einkommen über dem Bedarf zählt voll', arbeit45: 'Einkommen aus Arbeit zählt zu {q} %', nur45: 'Davon zählen nur {q} %', minderung: 'Abzug wegen Einkommen der Eltern',
    kiLohn: 'Lohn der Kinder', kiFrei: 'Freibetrag für den Lohn der Kinder', kiMinderung: 'Abzug wegen Einkommen der Kinder', gmax: 'Höchster Kinderzuschlag für {n} Kinder', gmaxEins: 'Höchster Kinderzuschlag für 1 Kind', abEltern: 'Abzug wegen Einkommen der Eltern', abKinder: 'Abzug wegen Einkommen der Kinder', nichtUnter0: 'Der Betrag kann nicht unter 0 € sinken', hoechstens: 'Höchstens der ganze Kinderzuschlag wird abgezogen', kizMin: 'Angezeigt werden mindestens 10 €',
    mindestunterhalt: 'Mindestunterhalt für dieses Alter', abKindergeld: 'Kindergeld', uvgErgebnis: 'Unterhaltsvorschuss für ein Kind {p}', uvgGezahlt: 'Unterhalt und Waisenrente, die schon kommen', uvgKindLohn: 'Eigenes Einkommen des Kindes, soweit es zählt', uvgRest: 'So viel bleibt für dein Kind'
  };
  // {stand}: Stand aus Rules.RULES.wogg2027
  var HINWEISE = { reform27: 'SoLo rechnet hier mit den Wohngeld-Regeln ab 2027. Bundestag und Bundesrat haben sie beschlossen, im Bundesgesetzblatt standen sie am {stand} noch nicht. Die Links zeigen das Gesetz, wie es heute gilt.' };
  var cent = function (x) { return Math.round((x + (x < 0 ? -1e-9 : 1e-9)) * 100) / 100; };

  // Schreibt Zeilen; je Block laufende Summe (ungerundet und in Cent)
  function Blatt() {
    var z = [], block = '', roh = 0, inCent = 0;
    function zeile(key, betrag, art, q, o) {
      o = o || {}; var p = Q[q || 'ohne'], t = TEXTE[o.text || key] || key;
      ['n', 'p', 'q'].forEach(function (k) { if (o[k] != null) t = t.replace('{' + k + '}', String(o[k]).replace('.', ',')); });
      z.push({ block: block, key: key, text: t, betrag: cent(betrag), art: art, paragraf: p[0], quelle: p[1] ? GII + p[1] : '', schaetzung: !!o.schaetzung });
    }
    var b = {
      neu: function (name) { block = name; roh = 0; inCent = 0; return b; },
      plus: function (key, x, q, o) { if (Math.abs(x) < 0.0005) return b; if (x < 0) return b.minus(key, -x, q, o); zeile(key, x, 'plus', q, o); roh += x; inCent = cent(inCent + cent(x)); return b; },
      minus: function (key, x, q, o) { if (Math.abs(x) < 0.0005) return b; if (x < 0) return b.plus(key, -x, q, o); zeile(key, x, 'abzug', q, o); roh -= x; inCent = cent(inCent - cent(x)); return b; },
      // Zwischensumme; ein Rest aus dem Runden der einzelnen Zeilen steht als eigene Zeile da
      summe: function (key, q, o) { var d = cent(cent(roh) - inCent); if (d) { zeile('cent', d, 'rundung'); inCent = cent(inCent + d); } zeile(key, roh, 'summe', q, o); return b; },
      // Untergrenze 0: aus einem Minus wird mit einer eigenen Zeile 0
      mind0: function (key, q) { if (roh < 0) b.plus(key, -roh, q); return b; },
      wert: function () { return roh; },
      // Ende: genaues Ergebnis, dann die Rundung der Karte
      ende: function (angezeigt, o) { var g = roh; b.summe('ergebnisGenau', '', { text: angezeigt == null ? 'rechnerisch' : 'ergebnis', schaetzung: true }); if (angezeigt != null) { var d = cent(angezeigt - cent(g)); if (d) zeile(o && o.rund || 'runden', d, 'rundung'); zeile('ergebnis', angezeigt, 'ergebnis', '', { schaetzung: true }); } return { zeilen: z, genau: g, angezeigt: angezeigt == null ? null : angezeigt }; }
    };
    return b;
  }

  function bedarfBlock(b, w, s) {
    b.neu('bedarf').plus('regelElt', w.regelElt, s.regel).plus('regelKind', w.regelKind, s.regel).plus('miete', w.miete, s.kdu).plus('mehrAE', w.mehrAE, s.mehr).plus('mehrBeh', w.mehrBeh, s.mehr).plus('schw', w.schw, s.mehr).plus('ww', w.ww, s.mehr);
    var x = b.wert(); b.summe('bedarf', s.bed); return x;
  }
  function eltern2(b, w) { // bereinigtes Einkommen nach § 11b SGB II
    var e = w.eink; b.neu('einkEltern').plus('netto', e.netto, 'eink2', { schaetzung: !!w.h.nettoGeschaetzt }).minus('frei', e.frei, 'frei2').minus('eg', e.eg, 'beeg').minus('pausch', e.pausch, 'pausch').minus('unterhalt', e.unterhalt, 'frei2').mind0('auf0');
    var x = b.wert(); b.summe('einkEltern', 'frei2'); return x;
  }
  function luecke(b, w, bedarf, eink, angezeigt) {
    b.neu('ergebnis').plus('bedarf', bedarf).minus('abEinkommen', eink);
    if (b.wert() < 0) b.plus('deckt', -b.wert()); else b.plus('sofort', w.sofort || 0, 'sofort');
    return b.ende(angezeigt);
  }
  var SCHREIBE = {
    ggeld: function (w, angezeigt) {
      var b = Blatt(), bed = bedarfBlock(b, w, { regel: 'regel2', kdu: 'kdu2', mehr: 'mehr2', bed: 'bed2' }), el = eltern2(b, w);
      b.neu('einkommen').plus('einkEltern', el).plus('kindergeld', w.kindergeld, 'eink2').plus('kinder', w.kinder, 'eink2', { schaetzung: w.h.uvgEst > 0 });
      var e = b.wert(); b.summe('einkommen', 'eink2');
      return luecke(b, w, bed, e, angezeigt);
    },
    gsa: function (w, angezeigt, id) {
      var b = Blatt(), e = w.eink, bed = bedarfBlock(b, w, { regel: 'regel12', kdu: id === 'hlu' ? 'kdu12' : 'kdu12g', mehr: 'mehr12', bed: id === 'hlu' ? 'bed12h' : 'bed12' });
      b.neu('einkommen').plus('netto', e.netto, 'eink12', { schaetzung: !!w.h.nettoGeschaetzt }).minus('arbeit', e.arbeit, 'eink12', { schaetzung: true }).minus('wfbm', e.wfbm, 'eink12').minus('eg', e.eg, 'beeg').minus('grund', e.grund, 'grund12').minus('vorsorge', e.vorsorge, 'eink12').plus('kindergeld', w.kindergeld, 'eink12').plus('kinder', w.kinder, 'eink12', { schaetzung: w.h.uvgEst > 0 });
      var x = b.wert(); b.summe('einkommen', 'eink12');
      return luecke(b, w, bed, x, angezeigt);
    },
    wohngeld: function (w, angezeigt) {
      var b = Blatt(), h = w.h, r = R(), k = w.eink, hi = w.seite === 'hi', n = h.persons, heiz = h.heizkosten > 0 ? h.heizkosten : r.wgHeiz(n), kalt = Math.max(0, h.miete - heiz);
      b.neu('miete').plus('warm', h.miete, 'wg11').minus('heiz', h.miete - kalt, 'wg9', { text: h.heizkosten > 0 ? 'heiz' : 'heizGesch', schaetzung: !(h.heizkosten > 0) }).minus('cap', Math.max(0, kalt - r.wgCap(w.stufe, n)), 'wg11', { schaetzung: !h.stufe }).plus('heizPlus', r.wgHeiz(n), 'wg11').summe('mieteM', 'wg11');
      b.neu('einkommen');
      k.teile.forEach(function (t) { var s = hi ? t.hi : t.lo; b.plus('eink_' + t.art, t.b, 'wg14', { text: t.selbst ? 'eink_selbst' : 'eink_' + t.art }).minus('eg', s.eg, 'beeg').minus('wk', s.wk, 'wg14').minus('quote', t.b - s.eg - s.wk - s.y, 'wg16', { q: Math.round(s.quote * 100), schaetzung: true }); });
      b.plus('kindZahl', h.kindZahl || 0, 'wg14', { schaetzung: h.uvgEst > 0 }).plus('kap', h.kapWG || 0, 'wg14').minus('freiHaus', k.freib, 'wg17').minus('grund', k.grFrei, 'wg17a');
      if (hi) b.minus('freiMoegl', k.freibOpt, 'wg17', { schaetzung: true }); else b.plus('uvgOffen', h.uvgOffen || 0, 'wg14', { schaetzung: true });
      var ke = h.kindEink || 0; b.plus('kindLohn', ke, 'wg14').minus('kindLohnFrei', ke - (hi ? k.kindOpt : k.kindPess), 'wg17', { schaetzung: true });
      b.minus('unterhalt', (hi ? h.uzWGopt : h.uzWGpess) || 0, 'wg18', { schaetzung: true }).mind0('auf0').summe('einkY', 'wg13', { schaetzung: true });
      var f = r.wgFormel(n, w.M, w.y), min = r.wgMin(h.heute), c = r.wgUeber12(n, f.betrag, w.M), e = r.wgEnde(n, f.betrag, w.M, h.heute);
      b.neu('ergebnis').plus('mieteM', w.M, 'wg11').plus('mMin', f.M - w.M, 'wg19').minus('abAnteil', f.anteil, 'wg19', { schaetzung: true });
      b.plus('zuschlag15', f.betrag - (f.M - f.anteil), 'wg19');
      if (f.betrag < min.sicher) { if (b.wert() > 0) b.minus('unterMin', b.wert(), 'wg21'); else b.mind0('unterMin', 'wg21'); } else b.plus('ueber12', c - f.betrag, 'wg19').minus('deckel', c - e, 'wg19');
      return b.ende(angezeigt);
    },
    kiz: function (w, angezeigt) {
      var b = Blatt(), h = w.h, m = w.minderung, q = Math.round(w.quote * 100), k = w.kinder;
      b.neu('bedarf').plus('regelElt', w.regelElt, 'regel2').plus('mehrAE', w.mehrAE, 'mehr2', { schaetzung: w.seite === 'hi' }).plus('mehrBeh', w.mehrBeh, 'mehr2').plus('schw', w.schw, 'mehr2').plus('ww', w.ww, 'mehr2').plus('mieteAnteil', w.miete * w.anteil, 'kiz', { q: Math.round(w.anteil * 1000) / 10 }).summe('bedarfEltern', 'kiz');
      eltern2(b, w);
      b.neu('minderung');
      if (m.voll) { b.plus('andereVoll', m.andere - w.bedarf, 'kiz').plus('arbeit45', w.quote * m.arbeit, 'kiz', { q: q }); }
      else { b.plus('einkEltern', m.gesamt, 'frei2').minus('abBedarf', w.bedarf, 'kiz').mind0('nichtDrueber'); b.minus('nur45', b.wert() * (1 - w.quote), 'kiz', { q: q }); }
      var mi = b.wert(); b.summe('minderung', 'kiz');
      b.neu('kinder').plus('kindZahl', k.zahl, 'kiz', { schaetzung: h.uvgEst > 0 }).plus('kiLohn', k.lohn, 'kiz').minus('kiFrei', k.lohn - (k.anr - k.zahl), 'frei2', { schaetzung: k.lohn > 0 }); b.minus('nur45', b.wert() * (1 - w.quote), 'kiz', { q: q }).minus('hoechstens', Math.max(0, b.wert() - w.gmax), 'kiz');
      var ki = b.wert(); if (ki > 0) b.summe('kiMinderung', 'kiz');
      var n = h.children; b.neu('ergebnis').plus('gmax', w.gmax, 'kiz', { n: n, text: n === 1 ? 'gmaxEins' : 'gmax' }).minus('abEltern', mi, 'kiz').minus('abKinder', ki, 'kiz').mind0('nichtUnter0');
      return b.ende(angezeigt, { rund: angezeigt === 10 && b.wert() < 5 ? 'kizMin' : 'runden' });
    }
  };
  // Unterhaltsvorschuss: Die Karte nennt den Satz je Altersgruppe, keinen Gesamtbetrag. Je Altersgruppe im Haushalt ein Rechenweg; bei genau einem Kind mit dem, was schon gezahlt wird.
  function uvgSeiten(w, karte) {
    var h = w.h, mitte = h.kids - h.kidsU6 - h.kids14, g = [];
    if (h.kidsU6 > 0) g.push(['bis5', 'a', 'unter 6 Jahren']);
    if (mitte > (h.kinder12 && !h.kids14 ? 1 : 0)) g.push(['bis11', 'b', 'von 6 bis 11 Jahren']);
    if (h.kids14 > 0 || (mitte > 0 && h.kinder12)) g.push(['bis17', 'c', 'von 12 bis 17 Jahren']);
    return g.map(function (x) {
      var b = Blatt(), s = w.satz[x[0]], anr = (h.unterhalt || 0) + (h.waisen || 0);
      b.neu('satz').plus('mindestunterhalt', s + w.kindergeld, 'uvg2').minus('abKindergeld', w.kindergeld, 'uvg2').summe('uvgErgebnis', 'uvg2', { p: x[2] });
      var genau = b.wert(), rest = null;
      if (h.kids === 1 && (anr > 0 || h.uvgKindAnr > 0)) { b.neu('rest').plus('uvgErgebnis', s, 'uvg2', { p: x[2] }).minus('uvgGezahlt', anr, 'uvg2').minus('uvgKindLohn', h.uvgKindAnr || 0, 'uvg2').mind0('nichtUnter0').summe('uvgRest', 'uvg2', { schaetzung: true }); rest = b.wert(); }
      var e = b.ende(null); e.zeilen.pop(); // kein Betrag der Karte je Haushalt: endet mit der Zwischensumme
      return { seite: 'satz', gruppe: x[0], zeilen: e.zeilen, genau: genau, rest: rest, angezeigt: karte[x[1]].eur };
    });
  }

  // out: Ergebnis von Rules.evaluate
  function fuer(out, id) {
    var karte = out && out.results ? out.results.filter(function (r) { return r.id === id; })[0] : null, werte = R().rechenwerte; if (!karte) return null;
    var ab27 = false, seiten = [], dazu = function (seite, e, betrag) { var w = werte(e), f = w && SCHREIBE[w.art]; if (f) { if (w.art === 'wohngeld' && R().wg27(w.h.heute)) ab27 = true; var s = f(w, betrag, id); s.seite = seite; s.ohneStufe = w.art === 'wohngeld' && !w.h.stufe; seiten.push(s); } };
    var t = karte.tx.filter(function (x) { return /^schaetz\.(eins|spanne|bis|mind)$/.test(x[0]); })[0], ja = karte.tx.filter(function (x) { return x[0] === 'uvg.ja'; })[0];
    if (id === 'uvg') { var u = ja && werte(ja[1].a); if (u) seiten = uvgSeiten(u, ja[1]); } else if (t) {
      if (t[0] === 'schaetz.spanne') { dazu('von', t[1].a, t[1].a.eur); dazu('bis', t[1].b, t[1].b.eur); } else if (t[0] === 'schaetz.bis') dazu('bis', t[1].b, t[1].b.eur); else dazu(t[0] === 'schaetz.mind' ? 'mind' : 'eins', t[1].a, t[1].a.eur);
    } else karte.tx.some(function (x) { // Karte ohne Betrag: Grund aus der Rechnung (Einkommen zu hoch, knapp, anderer Weg)
      var e = werte(x) ? x : x[1] && x[1].bedarf && werte(x[1].bedarf) ? x[1].bedarf : karte.level === 'nein' && x[1] && x[1].hi && werte(x[1].hi) ? x[1].hi : null;
      if (e) dazu(karte.level === 'nein' ? 'nein' : 'offen', e, null); return !!e;
    });
    var reform = R().RULES.wogg2027, hin = ab27 && !reform.verkuendet ? [{ key: 'reform27', text: HINWEISE.reform27.replace('{stand}', reform.stand) }] : [];
    return seiten.length ? { leistung: id, seiten: seiten, schaetzung: true, hinweise: hin } : null;
  }

  return { fuer: fuer, TEXTE: TEXTE, HINWEISE: HINWEISE, QUELLEN: Q };
})();
if (typeof globalThis !== 'undefined') globalThis.Rechenweg = Rechenweg;
if (typeof module !== 'undefined') module.exports = Rechenweg;
