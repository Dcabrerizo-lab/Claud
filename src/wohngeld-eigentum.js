// Lastenzuschuss: Wohngeld für Menschen im eigenen Haus oder in der eigenen Wohnung (§ 3 Abs. 2 WoGG). Auftrag David 25.12.2026. Teil von src/wohngeld-antrag.js: Fragen 1 bis 20 des Vordrucks sind dieselben
// wie beim Mietzuschuss und stehen dort; hier nur 21 bis 33. Rein, ohne Oberfläche, ohne Speicher. Bedeutung gelesen am 25.12.2026 im Bundesmuster „Wohngeldantrag für den Lastenzuschuss“ (14 Seiten; docs/VORDRUCKE-LAENDER.md).
// Antworten in a.wg (gelten für eine Wohnung, WOHNUNG in src/wohngeld-antrag.js):
//   eLage wohnung|haus|landwirt|dauer|erbbau (21), eAllein ja|nein (23), eMit [{ wer: Kennung im Haushalt | 'andere', vor, nach, anschrift }], eLast ja|nein (24)
//   eKredit ja|nein, eKredite [{ zweck, zweckText, geber, ur, rest, rate, ende }] (25). zweck 'reparatur' zählt laut Vordruck nicht und wird nie eingetragen. ur, rest, ende dürfen fehlen → von Hand
//   eErsetzt, eErsatz { rest, rate } (26), eVers, eVersicherung { fuer, betrag } (27), eAufwand [Kürzel] | ['Keine'], eAufwandB { Kürzel: { betrag, zeit, art } } (28; der Vordruck will den Betrag im Monat, SoLo teilt)
//   eZuschuss, eZuschuesse { von, betrag } (29; ohne Betrag = noch nicht bekannt), eGarage ['gg', 'gs'] | ['Keine'], eGaragen { gg | gs: { anzahl, kredit, vermietet, vAnzahl, vBetrag } } (30), eAendert nein|weniger|mehr, eAenderungen [{ art, ab, grund, betrag }] (31)
//   eNutzung ['beruf', 'ueber', 'mit'] | ['Keine'], eFlaechen { Kürzel: m² } (32), eEntgelt { da, betrag, hz, hzB, st, stB, ga, gaB } (33)
var WohngeldEigentum = (function () {
  'use strict';
  /* global Akte */
  var A = function () { return typeof Akte !== 'undefined' ? Akte : typeof require === 'function' ? require('./akte.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; }, ob = function (v) { return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; }, liste = function (v) { return Array.isArray(v) ? v : []; };
  var LAGE = ['wohnung', 'haus', 'landwirt', 'dauer', 'erbbau'], ZEIT = { monat: 1, viertel: 3, halb: 6, jahr: 12 };
  var ZWECK = { kauf: 'Kauf', bau: 'Bau', modern: 'Modernisierung', anschluss: 'Erschließung oder Anschluss', kaufpreis: 'Gestundeter Kaufpreis', anders: '', reparatur: '' };
  var AUFWAND = ['grund', 'verw', 'erbb', 'buerg', 'nutz', 'waerme', 'rente'], NUTZUNG = ['beruf', 'ueber', 'mit'], GARAGE = ['gg', 'gs'], DRIN = ['hz', 'st', 'ga'];
  var KEYS = ['gefoerdertEigen', 'eLage', 'eAllein', 'eMit', 'eLast', 'eKredit', 'eKredite', 'eErsetzt', 'eErsatz', 'eVers', 'eVersicherung', 'eAufwand', 'eAufwandB', 'eZuschuss', 'eZuschuesse', 'eGarage', 'eGaragen', 'eAendert', 'eAenderungen', 'eNutzung', 'eFlaechen', 'eEntgelt', 'eUeberWohnt'], FEST = ['gefoerdertEigen', 'eLage', 'eAllein', 'eMit'];
  var cent = function (v) { var b = A().betrag(v); return b ? Math.round(+b.replace(/\./g, '').replace(',', '.') * 100) : null; }, euro = function (c) { return A().betrag((c / 100).toFixed(2).replace('.', ',')); }, zahl = function (v) { return /^[1-9]\d?$/.test(txt(v)) ? txt(v) : ''; };
  function flaeche(v) { var t = txt(v).replace(/\s*(m²|qm)$/i, ''); return /^\d{1,3}(,\d{1,2})?$/.test(t) && parseFloat(t.replace(',', '.')) > 0 ? t : ''; }
  var qm = function (v) { return parseFloat(flaeche(v).replace(',', '.')) || 0; };
  // Laufzeitende: Monat und Jahr reichen
  function ende(v) { var t = txt(v), m = /^(\d{1,2})\.(\d{4})$/.exec(t); return m && +m[1] >= 1 && +m[1] <= 12 ? ('0' + m[1]).slice(-2) + '.' + m[2] : A().datum(t); }
  // Auswahl mit mehreren: undefined = offen, [] = ausdrücklich nichts davon
  function wahl(v, erlaubt) { var l = liste(v); if (!l.length) return null; return l.filter(function (x) { return erlaubt.indexOf(x) >= 0; }); }
  function aufwand(w) { return wahl(w.eAufwand, AUFWAND.filter(function (k) { return k !== 'waerme' || w.eLage === 'wohnung'; })); } // Wärmelieferung: laut Vordruck nur bei Eigentumswohnungen
  function imMonat(x) { var c = cent(x.betrag), z = ZEIT[x.zeit]; return c === null || !z ? '' : euro(c / z); }
  function kredite(w) { return w.eKredit === 'ja' ? liste(w.eKredite).filter(function (k) { return k.zweck !== 'reparatur'; }) : []; }
  // Zahlt jemand einen Kredit ab, der zählt? 'ja' | 'nein' | '' (offen). Nur Kredite für Reparaturen: wie kein Kredit (Frage 25: keine Fremdmittel)
  function zaehlt(w) { return w.eKredit === 'ja' && liste(w.eKredite).length && liste(w.eKredite).every(function (k) { return k.zweck === 'reparatur'; }) ? 'nein' : jn(w.eKredit); }
  function zweck(k) { return k.zweck === 'anders' ? txt(k.zweckText) : ZWECK[k.zweck] || ''; }
  function miteigentuemer(a) {
    var p0 = (a.personen || [])[0] || {}, hier = [[p0.str, p0.nr], [p0.plz, p0.ort]].map(function (x) { return txt(txt(x[0]) + ' ' + txt(x[1])); }), an = (p0.jn || {}).keinWohnsitz !== 'ja' && txt(p0.str) && txt(p0.nr) && A().plz(p0.plz) && txt(p0.ort) ? hier.join(', ') : '';
    return liste((a.wg || {}).eMit).filter(function (m, i, l) { return m.wer === 'andere' || l.findIndex(function (y) { return y.wer === m.wer; }) === i; }).map(function (m) { if (m.wer === 'andere') return { nach: txt(m.nach), vor: txt(m.vor), an: txt(m.anschrift) }; var p = (a.personen || []).filter(function (x, i) { return i && x.id && x.id === m.wer; })[0]; return p ? { nach: txt(p.nach), vor: txt(p.vor), an: an, haushalt: p.rolle !== 'andere' } : null; });
  }
  function kreditOk(k) { return k.zweck === 'reparatur' || (!!zweck(k) && !!txt(k.geber) && cent(k.rate) !== null && (!txt(k.ur) || cent(k.ur) !== null) && (!txt(k.rest) || cent(k.rest) !== null) && (!txt(k.ende) || !!ende(k.ende))); }
  function garageOk(g, kredit) { return !!zahl(g.anzahl) && (!kredit || !!jn(g.kredit)) && !!jn(g.vermietet) && (g.vermietet !== 'ja' || (!!zahl(g.vAnzahl) && +g.vAnzahl <= +g.anzahl && cent(g.vBetrag) !== null)); }
  function entgeltOk(e) { return e.da === 'nein' || (e.da === 'ja' && cent(e.betrag) !== null && DRIN.every(function (k) { return jn(e[k]) && (e[k] !== 'ja' || !txt(e[k + 'B']) || cent(e[k + 'B']) !== null); })); }

  // Frage 7 und 32 passen nicht zusammen: „niemand außerhalb des Haushalts“, aber Räume überlassen oder mitbewohnt. Überlassene Räume können leer oder ein Büro sein → fragen (eUeberWohnt), nie selbst „ja“ daraus machen
  function fremdOffen(w) { var nu = wahl(w.eNutzung, NUTZUNG) || []; return w.nichtHaushalt === 'nein' && (nu.indexOf('mit') >= 0 || (nu.indexOf('ueber') >= 0 && w.eUeberWohnt !== 'nein')); }
  // ---------- Was noch fehlt; dazu(id, seite, grund) ----------
  // Immer alles Offene melden, auch wenn vorher etwas fehlt: Wer eine Frage auf „Später“ stellt, muss die übrigen trotzdem bekommen
  function fehlende(a, tag, dazu) {
    var w = a.wg || {}, ja = function (id, seite) { if (!jn(w[id])) dazu(id, seite); return w[id] === 'ja'; };
    if (LAGE.indexOf(w.eLage) < 0) dazu('eLage', 'wgEigen'); ja('gefoerdertEigen', 'wgEigen');
    if (!ja('eAllein', 'wgEigen') && w.eAllein === 'nein') { var m = miteigentuemer(a); if (!m.length || m.some(function (x) { return !x || (!x.haushalt && (!x.nach || !x.vor)); })) dazu('eMit', 'wgEigen'); } // Name im eigenen Haushalt fehlt: danach fragt schon die Seite zur Person
    if (ja('eLast', 'wgEigen')) {
      if (ja('eKredit', 'wgKredit')) {
        var l = liste(w.eKredite); if (!l.length || !l.every(kreditOk)) dazu('eKredite', 'wgKredit');
        if (zaehlt(w) === 'ja' && ja('eErsetzt', 'wgKredit') && (cent(ob(w.eErsatz).rest) === null || cent(ob(w.eErsatz).rate) === null)) dazu('eErsatz', 'wgKredit');
        if (zaehlt(w) === 'ja' && ja('eVers', 'wgKredit') && (!txt(ob(w.eVersicherung).fuer) || cent(ob(w.eVersicherung).betrag) === null)) dazu('eVersicherung', 'wgKredit');
      }
      var au = aufwand(w); if (!au) dazu('eAufwand', 'wgKosten'); else au.forEach(function (k) { var x = ob(ob(w.eAufwandB)[k]); if (!imMonat(x) || (k === 'rente' && !txt(x.art))) dazu('eAufwandB:' + k, 'wgKosten'); });
      if (ja('eZuschuss', 'wgKosten')) { var z = ob(w.eZuschuesse); if (!txt(z.von) || (txt(z.betrag) && cent(z.betrag) === null)) dazu('eZuschuesse', 'wgKosten'); }
      var ga = wahl(w.eGarage, GARAGE); if (!ga) dazu('eGarage', 'wgKosten'); else ga.forEach(function (k) { if (!garageOk(ob(ob(w.eGaragen)[k]), zaehlt(w) === 'ja')) dazu('eGaragen:' + k, 'wgKosten'); });
    }
    if (['nein', 'weniger', 'mehr'].indexOf(w.eAendert) < 0) dazu('eAendert', 'wgAendert'); else if (w.eAendert !== 'nein') { var v = liste(w.eAenderungen); if (!v.length || !v.every(function (x) { return txt(x.art) && ende(x.ab) && txt(x.grund) && cent(x.betrag) !== null; })) dazu('eAenderungen', 'wgAendert'); }
    var nu = wahl(w.eNutzung, NUTZUNG); if (!nu) { dazu('eNutzung', 'wgNutzung'); return; }
    var alleDa = !nu.filter(function (k) { if (flaeche(ob(w.eFlaechen)[k])) return false; dazu('eFlaechen:' + k, 'wgNutzung'); return true; }).length;
    if ((nu.length && alleDa && flaeche(w.flaeche) && nu.reduce(function (s, k) { return s + qm(w.eFlaechen[k]); }, 0) > qm(w.flaeche)) || (nu.indexOf('mit') >= 0 && w.nichtHaushalt === 'nein')) dazu('eNutzung', 'wgNutzung', 'widerspruch');
    if (nu.indexOf('ueber') >= 0 && nu.indexOf('mit') < 0 && fremdOffen(w)) dazu('eUeberWohnt', 'wgNutzung');
    if (nu.indexOf('ueber') >= 0 || nu.indexOf('mit') >= 0) { var e = ob(w.eEntgelt); if (!entgeltOk(e)) dazu('eEntgelt', 'wgNutzung'); else if (e.da === 'ja' && DRIN.reduce(function (s, k) { return s + (e[k] === 'ja' ? cent(e[k + 'B']) || 0 : 0); }, 0) > cent(e.betrag)) dazu('eEntgelt', 'wgNutzung', 'widerspruch'); }
  }

  // ---------- Einträge; t(Schlüssel, Text), x(Schlüssel) = Kreuz ----------
  function eintraege(a, t, x) {
    var w = a.wg || {}, K = A(), ja = function (k, v) { if (jn(v)) x(k + (v === 'ja' ? 'j' : 'n')); };
    if (LAGE.indexOf(w.eLage) >= 0) x('lb_' + w.eLage); ja('f23', w.eAllein); if (w.eAllein === 'nein') miteigentuemer(a).slice(0, 2).forEach(function (m, i) { if (!m || !m.nach || !m.vor) return; t('m' + (i + 1) + 'nach', m.nach); t('m' + (i + 1) + 'vor', m.vor); t('m' + (i + 1) + 'an', m.an); });
    ja('f24', w.eLast);
    if (w.eLast === 'ja') {
      kredite(w).slice(0, 3).forEach(function (k, i) { var v = 'k' + (i + 1); if (!kreditOk(k)) return; t(v + 'zweck', zweck(k)); t(v + 'geber', k.geber); t(v + 'ur', K.betrag(k.ur)); t(v + 'rest', K.betrag(k.rest)); t(v + 'rate', K.betrag(k.rate)); t(v + 'ende', ende(k.ende)); });
      // Ohne laufenden Kredit gibt es nichts Umgeschuldetes und nichts, wofür eine Versicherung zurückzahlt: ausdrücklich „keinen Kredit“ beantwortet
      ja('f26', zaehlt(w) === 'nein' ? 'nein' : zaehlt(w) === 'ja' ? w.eErsetzt : ''); if (zaehlt(w) === 'ja' && w.eErsetzt === 'ja') { t('ersRest', K.betrag(ob(w.eErsatz).rest)); t('ersRate', K.betrag(ob(w.eErsatz).rate)); }
      ja('f27', zaehlt(w) === 'nein' ? 'nein' : zaehlt(w) === 'ja' ? w.eVers : ''); if (zaehlt(w) === 'ja' && w.eVers === 'ja') { t('vsFuer', ob(w.eVersicherung).fuer); t('vsB', K.betrag(ob(w.eVersicherung).betrag)); }
      (aufwand(w) || []).forEach(function (k) { var y = ob(ob(w.eAufwandB)[k]), m = imMonat(y); if (!m || (k === 'rente' && !txt(y.art))) return; x('a_' + k); if (k === 'rente') t('a_renteArt', y.art); t('a_' + k + 'B', m); });
      ja('f29', w.eZuschuss); if (w.eZuschuss === 'ja') { t('zuVon', ob(w.eZuschuesse).von); t('zuB', K.betrag(ob(w.eZuschuesse).betrag)); }
      var ga = wahl(w.eGarage, GARAGE); if (ga) x(ga.length ? 'f30j' : 'f30n');
      (ga || []).forEach(function (k) { var g = ob(ob(w.eGaragen)[k]); if (!garageOk(g, zaehlt(w) === 'ja')) return; t(k + 'Anz', zahl(g.anzahl)); ja(k + 'K', zaehlt(w) === 'nein' ? 'nein' : g.kredit); ja(k + 'V', g.vermietet); if (g.vermietet === 'ja') { t(k + 'VAnz', zahl(g.vAnzahl)); t(k + 'VB', K.betrag(g.vBetrag)); } });
    }
    var v = { nein: 'n', weniger: 'w', mehr: 'm' }[w.eAendert]; if (v) x('f31' + v); if (v && v !== 'n') liste(w.eAenderungen).slice(0, 2).forEach(function (y, i) { var s = 'v' + (i + 1); t(s + 'art', y.art); t(s + 'ab', ende(y.ab)); t(s + 'grund', y.grund); t(s + 'B', K.betrag(y.betrag)); });
    var nu = wahl(w.eNutzung, NUTZUNG) || []; nu.forEach(function (k) { var f = flaeche(ob(w.eFlaechen)[k]); if (!f) return; x('nu_' + k); t('nu_' + k + 'M', f); });
    var e = ob(w.eEntgelt); if ((nu.indexOf('ueber') >= 0 || nu.indexOf('mit') >= 0) && entgeltOk(e)) { t('en', e.da === 'nein' ? '0,00' : K.betrag(e.betrag)); if (e.da === 'ja') DRIN.forEach(function (k) { if (e[k] !== 'ja') return; x('en_' + k); t('en_' + k + 'B', K.betrag(e[k + 'B'])); }); }
  }

  // ---------- Von Hand und Unterlagen (Hinweise des Vordrucks vor Frage 21 und nach 26, 29, 31, 32) ----------
  function vonHand(a) {
    var w = a.wg || {}, aus = [], k = kredite(w), last = w.eLast === 'ja', nu = wahl(w.eNutzung, NUTZUNG) || [], au = last ? aufwand(w) || [] : [];
    if (last) {
      if (k.length > 3) aus.push('weitereKredite'); if (k.some(function (y) { return !txt(y.ur) || !txt(y.rest) || !txt(y.ende); })) aus.push('kreditLuecke');
      if (w.eKredit === 'ja' && liste(w.eKredite).some(function (y) { return y.zweck === 'reparatur'; })) aus.push(k.length ? 'hinweis:reparatur' : 'hinweis:nurReparatur');
      if (w.eZuschuss === 'ja' && !txt(ob(w.eZuschuesse).betrag)) aus.push('zuschussOffen');
    }
    if (w.eAllein === 'nein') { var m = miteigentuemer(a); if (m.length > 2) aus.push('weitereMiteigentuemer'); if (m.some(function (y) { return y && !y.an; })) aus.push('mitAnschrift'); }
    if (w.eEntgelt && w.eEntgelt.da === 'ja' && nu.length && DRIN.some(function (y) { return w.eEntgelt[y] === 'ja' && !txt(w.eEntgelt[y + 'B']); })) aus.push('entgeltTeil');
    aus.push('beilage:eigentum', 'beilage:flaeche'); if (last && k.length) aus.push('beilage:kredit', 'beilage:bank'); if (au.indexOf('grund') >= 0) aus.push('beilage:grundsteuer'); if (au.some(function (y) { return y !== 'grund'; })) aus.push('beilage:kosten');
    if (last && zaehlt(w) === 'ja' && w.eErsetzt === 'ja') aus.push('beilage:umschuldung'); if (last && zaehlt(w) === 'ja' && w.eVers === 'ja') aus.push('beilage:versicherung'); if (last && w.eZuschuss === 'ja') aus.push('beilage:zuschuss');
    if (w.eAendert === 'weniger' || w.eAendert === 'mehr') aus.push('beilage:aenderung'); if (nu.indexOf('ueber') >= 0 || nu.indexOf('mit') >= 0 || (last && GARAGE.some(function (g) { return liste(w.eGarage).indexOf(g) >= 0 && ob(ob(w.eGaragen)[g]).vermietet === 'ja'; }))) aus.push('beilage:vermietung');
    return aus;
  }
  return { fremdOffen: fremdOffen, zaehlt: zaehlt, KEYS: KEYS, FEST: FEST, LAGE: LAGE, ZWECK: ZWECK, ZEIT: ZEIT, AUFWAND: AUFWAND, NUTZUNG: NUTZUNG, GARAGE: GARAGE, DRIN: DRIN, wahl: wahl, aufwand: aufwand, imMonat: imMonat, kredite: kredite, zweck: zweck, miteigentuemer: miteigentuemer, ende: ende, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = WohngeldEigentum;
