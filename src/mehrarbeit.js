// „Lohnt sich mehr Arbeit?“ (Ergebnis des Leistungs-Checks): Wie viel von zusätzlichem Brutto am Ende wirklich bleibt.
// Keine eigene Rechenlogik: Jede Stufe ist ein ganz normaler Check (Rules.evaluate) mit höherem Lohn. Das Netto kommt aus dem
// Netto-Rechner (Rules.nettoLohn, Programmablaufplan Lohnsteuer, Sozialversicherung inkl. Übergangsbereich), die Leistungen aus den
// Karten Wohngeld, Kinderzuschlag und Grundsicherungsgeld mit ihren Regeln (Freibeträge § 11b SGB II, § 14/§ 16 WoGG, Abschmelzen
// § 6a Abs. 6 BKGG) und den zwei Wegen (wegeAnwenden: Wohngeld/Kinderzuschlag oder Grundsicherungsgeld, nie beides zusammen).
// Weg je Stufe wie in der Ergebnisliste: „aVor“ → Wohngeld/Kinderzuschlag, „bUeblich“ → Grundsicherungsgeld, sonst der höhere Weg.
// Beträge sind die Schätzungen der Karten (bei Spannen die Mitte); fehlt einer Karte, die zählt, ein Betrag, ist die Stufe „unsicher“.
// Kindergeld, Unterhalt und andere Leistungen ändern sich durch mehr Lohn nicht und sind nicht enthalten.
// Reine Rechnung ohne Oberfläche läuft auch in Node (test/test-mehrarbeit.js, test/test-rechtsmatrix-mehrarbeit.js).
var Mehrarbeit = (function () {
  'use strict';
  /* global Rules */
  var STUFEN = [100, 300, 500];
  var LEIST = ['wohngeld', 'kiz', 'ggeld'];
  var leer = function (v) { return v === '' || v == null || (typeof v === 'string' && !v.trim()); };
  var zahl = function (v) { var x = Number(String(v == null ? '' : v).replace(',', '.')); return isFinite(x) ? x : 0; };
  var r2 = function (x) { return Math.round(x * 100) / 100; };

  // Wessen Lohn steigt: erste Person mit Lohn (Liste: Eintrag „lohn“; Summenfelder: art1/art2). null: niemand mit Lohn.
  function lohnStelle(inp) {
    if (Array.isArray(inp.einkommen)) {
      for (var i = 0; i < inp.einkommen.length; i++) {
        var x = inp.einkommen[i];
        if (x && x.art === 'lohn') return { liste: i, p: inp.adults === 2 && Number(x.p) === 2 ? 2 : 1, b: zahl(x.b) };
      }
      return null;
    }
    var art1 = inp.art1 || (inp.nichtArbeit ? 'rente' : 'lohn'), art2 = inp.art2 || (inp.nichtArbeit2 ? 'rente' : 'lohn');
    var b = zahl(inp.brutto), b2 = inp.adults === 2 ? Math.min(zahl(inp.brutto2), b) : 0;
    if (art1 === 'lohn' && (b - b2 > 0 || inp.adults !== 2 || art2 !== 'lohn')) return { liste: null, p: 1, b: b - b2 };
    if (inp.adults === 2 && art2 === 'lohn') return { liste: null, p: 2, b: b2 };
    return null;
  }
  // Annahmen des Netto-Rechners wie in der App (lohnOpts in src/app.js): Steuerklasse aus dem Haushalt oder die eingetragene, Kirchensteuer
  function lohnOpts(inp, p, R, heute) {
    var zwei = inp.adults === 2 && (Array.isArray(inp.einkommen)
      ? [1, 2].every(function (q) { return inp.einkommen.some(function (x) { return x && x.art === 'lohn' && (Number(x.p) === 2 ? 2 : 1) === q; }); })
      : (inp.art1 || 'lohn') === 'lohn' && (inp.art2 || 'lohn') === 'lohn' && zahl(inp.brutto2) > 0);
    var o = R.lohnAnnahmen({ adults: inp.adults === 2 ? 2 : 1, kids: R.haushaltZahlen ? R.haushaltZahlen(inp).kids : zahl(inp.kids), young: zahl(inp.young), zweiVerdiener: zwei, land: inp.bundesland, heute: heute, // Kinder wie derive (Prüfrunde 5 F3)
      hhAndere: inp.hhAndere === 'wg' || inp.hhAndere === 'verwandte' ? inp.hhAndere : '' }, p);
    if ([1, 2, 3, 4, 5, 6].indexOf(Number(inp['stkl' + p])) >= 0) o.stkl = Number(inp['stkl' + p]);
    o.kirche = inp['kirche' + p] ? (inp.bundesland === 'BY' || inp.bundesland === 'BW' ? 0.08 : 0.09) : 0;
    o.heute = heute;
    return o;
  }
  // Eingabe mit plus € mehr Brutto für die Person mit Lohn. Ist ein Netto eingetragen, steigt es um den Unterschied laut Netto-Rechner;
  // ohne Netto schätzt Rules.evaluate das Netto selbst (gleicher Rechner).
  function variante(inp, plus, R) {
    var st = lohnStelle(inp); if (!st) return null;
    var heute = R.derive(inp).heute;
    var o = lohnOpts(inp, st.p, R, heute);
    var d = r2(R.nettoLohn(st.b + plus, o).netto - R.nettoLohn(st.b, o).netto);
    var neu = Object.assign({}, inp);
    if (st.liste != null) {
      neu.einkommen = inp.einkommen.map(function (x, i) {
        if (i !== st.liste) return x;
        var y = Object.assign({}, x, { b: zahl(x.b) + plus });
        if (!leer(x.n)) y.n = r2(zahl(x.n) + d);
        return y;
      });
    } else {
      neu.brutto = zahl(inp.brutto) + plus;
      if (st.p === 2) neu.brutto2 = zahl(inp.brutto2) + plus;
      if (!leer(inp.netto) && zahl(inp.netto) > 0) neu.netto = r2(zahl(inp.netto) + d);
    }
    return { inp: neu, nettoPlus: d };
  }
  // Betrag einer Karte aus ihrer Schätzung: { lo, hi, ok } (ok = false: zählt, aber ohne festen Betrag)
  function betrag(r) {
    if (!r || (r.level !== 'ja' && r.level !== 'vielleicht')) return { lo: 0, hi: 0, ok: true, offen: false };
    if (r.hl === 'vorrang') return { lo: 0, hi: 0, ok: true, offen: false }; // Grundsicherungsgeld tritt hinter Wohngeld/Kinderzuschlag zurück
    var s = r.tx.filter(function (t) { return /^schaetz\.(eins|spanne|bis|mind)$/.test(t[0]); })[0];
    if (!s) return { lo: 0, hi: 0, ok: false, offen: true };
    var p = s[1];
    if (s[0] === 'schaetz.eins') return { lo: p.a.eur, hi: p.a.eur, ok: true, offen: true };
    if (s[0] === 'schaetz.spanne') return { lo: p.a.eur, hi: p.b.eur, ok: true, offen: true };
    if (s[0] === 'schaetz.bis') return { lo: 0, hi: p.b.eur, ok: false, offen: true };
    return { lo: p.a.eur, hi: p.a.eur, ok: false, offen: true };
  }
  var mitte = function (b) { return (b.lo + b.hi) / 2; };
  // Leistungen einer Rechnung: Summe des maßgeblichen Wegs, beteiligte Karten, unsicher, Wahl zwischen zwei Wegen
  function leistungen(out) {
    var g = {}; out.results.forEach(function (r) { g[r.id] = r; });
    var b = {}; LEIST.forEach(function (id) { b[id] = betrag(g[id]); });
    var summe = function (ids) {
      var lo = 0, hi = 0, ok = true;
      ids.forEach(function (id) { lo += b[id].lo; hi += b[id].hi; if (!b[id].ok) ok = false; });
      return { lo: lo, hi: hi, ok: ok, ids: ids };
    };
    var w = out.wege, ids, wahl = false;
    if (w && !w.rente) {
      var a = summe(w.a.filter(function (id) { return b[id] && b[id].offen; })), bb = summe(w.b.filter(function (id) { return b[id] && b[id].offen; }));
      if (w.lage === 'aVor') ids = a.ids;
      else if (w.lage === 'bUeblich') ids = bb.ids;
      else { wahl = true; ids = mitte(a) >= mitte(bb) ? a.ids : bb.ids; }
    } else ids = LEIST.filter(function (id) { return b[id].offen; });
    var s = summe(ids);
    return { lo: s.lo, hi: s.hi, wert: r2(mitte(s)), ok: s.ok, ids: ids, wahl: wahl };
  }
  // Ob die Frage sinnvoll ist: jemand mit Lohn, nicht im Rentenalter, und Wohngeld, Kinderzuschlag oder Grundsicherungsgeld kommen in Frage
  function moeglich(inp, R, out) {
    if (!lohnStelle(inp)) return false;
    out = out || R.evaluate(inp);
    if (out.h.alter || out.h.alterGrenz) return false;
    return out.results.some(function (r) { return LEIST.indexOf(r.id) >= 0 && (r.level === 'ja' || r.level === 'vielleicht'); });
  }
  // Rechnung für die Stufen: { basis: { netto, leist }, zeilen: [{ plus, nettoPlus, leist, leistPlus, bleibt, anteil, wechsel, unsicher, wahl }] }
  function rechne(inp, R, stufen) {
    if (!lohnStelle(inp)) return null;
    var o0 = R.evaluate(inp), l0 = leistungen(o0);
    var zeilen = (stufen || STUFEN).filter(function (p) { return p > 0; }).map(function (plus) {
      var v = variante(inp, plus, R), o = R.evaluate(v.inp), l = leistungen(o);
      var nettoPlus = r2(o.h.netto - o0.h.netto), leistPlus = r2(l.wert - l0.wert), bleibt = r2(nettoPlus + leistPlus);
      var wechsel = l.ids.join(',') !== l0.ids.join(',');
      return { plus: plus, nettoPlus: nettoPlus, leist: l, leistPlus: leistPlus, bleibt: bleibt, anteil: Math.round(bleibt / plus * 100),
        wechsel: wechsel, weg: l.ids, wegVorher: l0.ids, unsicher: !l.ok || !l0.ok, wahl: l.wahl || l0.wahl };
    });
    return { basis: { netto: o0.h.netto, leist: l0 }, zeilen: zeilen };
  }

  // ---------- „Was wäre, wenn …?“ (übernommen von David 25.12.2026) ----------
  // Verallgemeinert rechne(): zwei ganz normale Checks, vorher und nachher. aenderung (auch mehreres zugleich):
  //   lohn: ± € brutto im Monat (erste Person mit Lohn; ohne Lohn: neue Arbeit der ersten Person), miete: neue Warmmiete, unterhalt: neuer Unterhalt für die Kinder zusammen,
  //   person: 'partnerEin' (dazu partner: { art, brutto, netto, wer: 'neu' | 'ehe' | 'eltern' }) | 'partnerAus' | 'kindEin' | 'kindAus' (dazu alter in Jahren), ausbildung: true = das Kind ab 18, das einzieht, ist in Schule, Ausbildung oder Studium
  // Rechnet beide Seiten ohne die Haken „bekomme ich schon“ (sonst zeigt die Karte keinen Betrag). Ergebnis null: Änderung passt nicht (z. B. Partner zieht aus, aber niemand da).
  //   { angaben, netto, leist, kinder: je { vorher, nachher }, bleibt (Unterschied beim Geld im Monat insgesamt), bleibtNachMiete, wechsel, wege, unsicher, wahl, je: [{ id, vorher, nachher, diff, geaendert }], hinweise }
  //   leist: Summe der Leistungen zum Leben (summeWW): { bekannt, lo, hi, wert, ok, ids, wahl, enthalten, offen, ohneBetrag }. unsicher: Eine beteiligte Leistung hat keinen festen Betrag, passt nicht sicher zu einer anderen
  //   oder hängt an einem neuen Antrag (Unterhaltsvorschuss) → bleibt und bleibtNachMiete sind null. auchPruefen: andere Karten, die sich ändern und nicht in der Summe stehen
  //   Feste Zahl (bleibt) nur, wenn alle gezählten Karten „ja“ sind, sonst unsicher. schaetzung: Mittelwert, wenn nur das der Grund ist (nie als sicherer Betrag zeigen), sonst null.
  //   moeglich: diese Karten; wennBewilligt/wennNicht: { von, bis, nachMieteVon, nachMieteBis }, wenn dieselbe Leistung vorher und nachher nur möglich ist: beide Male bewilligt oder beide Male nicht. Die Ansicht zeigt dann diese zwei Fälle statt der breiten Spanne.
  //   pfade: null (nicht nötig) | [] (nicht genau berechenbar) | höchstens drei { vor, nach, kg, uvg, von, bis, nachMieteVon, nachMieteBis, genau, kuerzung }, wenn die Spanne breiter als 150 € ist oder fehlt (pfadeWW)
  //   bleibtVon/bleibtBis, bleibtNachMieteVon/bleibtNachMieteBis: „voraussichtlich zwischen … und …“ (Miete beim Amt nach Orientierung, keine Zusage), auch bei unsicher; null nur, wenn eine beteiligte Karte keine Ober- oder Untergrenze hat (ohne Betrag, „mindestens“, Angabe fehlt).
  //     „bis zu“ und nur mögliche Karten zählen von 0 bis zum Betrag. Die Spanne gilt für den üblichen Weg und ohne das, was die Hinweise ausnehmen (z. B. Elterngeld).
  //   ww.mieteAngemessen (Miete steigt) und ww.mieteGrenze (ohne Umzug): Das Amt (Grundsicherungsgeld, Grundsicherung, Hilfe zum Lebensunterhalt) erkennt die Miete vielleicht nicht ganz an → immer unsicher
  //   ww.kindAb18: Kindergeld ab 18 nur unter Bedingungen (§ 32 Abs. 4 EStG, https://www.gesetze-im-internet.de/estg/__32.html). Kinder ab 18, die schon im Haushalt stehen, sind im Check „in Ausbildung oder Studium“ eingetragen
  //     und zählen; nur mit angaben.ausbildungNein (Frage „Ist jemand in Ausbildung oder Studium?“ ausdrücklich „Nein“) zählen Kindergeld und Kinderzuschlag nur als möglich, ebenso beim Einzug ohne ausbildung: true
  //   ww.kindAuszug18: Zieht ein Kind ab 18 aus, bekommt das Kindergeld, wer ihm den höchsten Unterhalt zahlt (§ 64 Abs. 3 EStG, https://www.gesetze-im-internet.de/estg/__64.html): nie sicher, 0 bis volles Kindergeld weniger
  //   vorher/nachher: { stand: ja | vielleicht | nein | na | andererWeg | fehlt, lo, hi }; andererWeg = nur statt des üblichen Wegs. diff: Unterschied der Mitte oder null (kein Betrag oder nur statt des üblichen Wegs)
  // jungOffen: Zahl der Kinder ab 18 ohne Angabe zu Schule oder Ausbildung, ihr Kindergeld ist nur möglich (lo < hi)
  function zustand(out, R, jungOffen) {
    var h = out.h, w = out.wege, neben = !w ? [] : w.lage === 'aVor' ? w.b : w.lage === 'bUeblich' ? w.a : [], je = {};
    out.results.forEach(function (r) {
      var b = betrag(r), offen = r.level === 'ja' || r.level === 'vielleicht', stand = offen && r.hl === 'angabeFehlt' ? 'fehlt' : offen && (r.hl === 'vorrang' || neben.indexOf(r.id) >= 0) ? 'andererWeg' : r.level;
      var hat = offen && b.ok && b.offen; je[r.id] = { stand: stand, lo: hat || b.lo > 0 ? b.lo : null, hi: hat || (b.hi > 0 && b.lo === 0) ? b.hi : null };
    });
    // Karten ohne eigene Schätzung: Kindergeld je Kind, Unterhaltsvorschuss aus dem Regelkern
    if (/^(ja|vielleicht)$/.test(je.kindergeld.stand)) {
      var sicher = je.kindergeld.stand === 'ja' ? h.children - (jungOffen || 0) : 0, kg = R.kindergeldFuer(h.heute);
      je.kindergeld = { stand: sicher > 0 ? 'ja' : 'vielleicht', lo: kg * sicher, hi: kg * h.children };
    }
    if (/^(ja|vielleicht)$/.test(je.uvg.stand) && h.uvgEst + h.uvgOffen > 0) { je.uvg.lo = r2(h.uvgEst); je.uvg.hi = r2(h.uvgEst + h.uvgOffen); }
    return je;
  }
  // Summe der Leistungen zum Leben für „Was wäre, wenn“, anders als leistungen() auch mit Grundsicherung im Alter und bei Erwerbsminderung, Hilfe zum Lebensunterhalt und Asylbewerberleistungen
  // (Prüfung 25.12.2026, W1: bei Rentnern zählte das Wohngeld, obwohl die Grundsicherung der übliche Weg ist). Regeln:
  //  - Eine Karte, die nur statt des üblichen Wegs in Frage kommt (andererWeg), zählt nie.
  //  - Hilfe zum Lebensunterhalt ohne eigenen Betrag gilt nur in den belegten Fällen (hluEnthalten) als im Betrag der Grundsicherung enthalten, sonst ohne Betrag, also keine Summe (Nachprüfung 25.12.2026, W2).
  //  - Zusammengezählt werden nur Wohngeld und Kinderzuschlag. Stehen sonst mehrere nebeneinander: höherer Weg und wahl, wenn der Check sie als zwei Wege nennt (out.wege) oder es Wohngeld und Hilfe zum Lebensunterhalt sind (gibt es nur statt); sonst ok: false.
  //  - Eine beteiligte Karte ohne festen Betrag: ok: false. Bei ok: false gibt es keine Summe (wert null). offen: ja oder vielleicht, aber weder gezählt noch enthalten
  var LEBEN = ['wohngeld', 'kiz', 'ggeld', 'gsa', 'hlu', 'asylblg'], AMT = ['ggeld', 'gsa', 'hlu'];
  // Positivliste nach src/rules.js hilfeLebensunterhalt/grundsicherungAlter: Die Grundsicherung rechnet nur im eigenen Haushalt für alle (bei den Eltern und im Heim nur für die Person selbst), ohne Verwandte und Mitbewohner (§ 39 SGB XII).
  //  Kinder eines alleinstehenden Elternteils, wenn die Karte „wahrscheinlich“ sagt | Rentnerpaar ohne Kinder, Grundsicherung „wahrscheinlich“ | Erwerbsminderung auf Zeit, allein: dieselbe Rechnung, entweder oder
  function hluEnthalten(h, hlu, gsa) {
    var k = hlu.tx.map(function (t) { return t[0]; }).filter(function (x) { return /^hlu\./.test(x) && x !== 'hlu.unterhalt'; }).join();
    if (h.wohnform || h.hhAndere) return false;
    return (k === 'hlu.kinder' && h.adults === 1 && hlu.level === 'ja' && gsa.level === 'ja') || (k === 'hlu.partner' && h.adults === 2 && h.children === 0 && gsa.level === 'ja') || (k === 'hlu.emZeit' && h.persons === 1);
  }
  // Unter- und Obergrenze einer Karte für die Spanne, null: nicht bestimmbar. kuerz: Miete, die das Amt vielleicht nicht anerkennt; mehr: Miete, die die Karte schon weggelassen hat
  function grenzen(r, stand, miete, fest) {
    var s = r.tx.filter(function (t) { return /^schaetz\.(eins|spanne|bis|mind)$/.test(t[0]); })[0], b = betrag(r), amt = AMT.indexOf(r.id) >= 0;
    if (stand === 'fehlt' || !s || s[0] === 'schaetz.mind') return null;
    var k = amt ? miete.kuerz : 0, m = amt ? miete.mehr : 0; // Karten runden auf 10 €: die Spanne nach außen
    return { lo: r.level !== 'ja' && !fest ? 0 : k ? Math.max(0, Math.floor((b.lo - k) / 10) * 10) : b.lo, hi: m ? Math.ceil((b.hi + m) / 10) * 10 : b.hi };
  }
  function summeWW(out, z) {
    var g = {}, b = {}, w = out.wege, enthalten = []; out.results.forEach(function (r) { g[r.id] = r; }); LEBEN.forEach(function (id) { b[id] = betrag(g[id]); });
    var da = LEBEN.filter(function (id) { return b[id].offen && z[id].stand !== 'andererWeg'; }), hat = function (id) { return da.indexOf(id) >= 0; };
    if (hat('hlu') && hat('gsa') && !b.hlu.hi && b.gsa.ok && hluEnthalten(out.h, g.hlu, g.gsa)) { enthalten = ['hlu']; da = da.filter(function (id) { return id !== 'hlu'; }); }
    var ohneBetrag = da.filter(function (id) { return !b[id].ok; }), summe = function (ids) { var s = { lo: 0, hi: 0, ids: ids }; ids.forEach(function (id) { s.lo += b[id].lo; s.hi += b[id].hi; }); return s; };
    var wegeListe = [da.filter(function (id) { return id === 'wohngeld' || id === 'kiz'; })].concat(da.filter(function (id) { return id !== 'wohngeld' && id !== 'kiz'; }).map(function (id) { return [id]; })).filter(function (l) { return l.length; }).map(summe);
    var bekannt = wegeListe.length < 2 || (!!w && da.every(function (id) { return w.a.concat(w.b).indexOf(id) >= 0; })) || da.slice().sort().join() === 'hlu,wohngeld';
    var best = wegeListe.reduce(function (x, y) { return mitte(y) > mitte(x) ? y : x; }, wegeListe[0] || summe([])), ok = bekannt && !ohneBetrag.length;
    return { bekannt: bekannt, lo: ok ? best.lo : null, hi: ok ? best.hi : null, wert: ok ? r2(mitte(best)) : null, ok: ok, ids: ok ? best.ids : [], wahl: wegeListe.length > 1, enthalten: enthalten, offen: da.filter(function (id) { return !ok || best.ids.indexOf(id) < 0; }), ohneBetrag: ohneBetrag };
  }
  // Spanne einer Seite, l aus summeWW. Gibt es die Wege nur statt einander: der kleinste bis der größte; ist das offen, höchstens alle zusammen.
  // kizOffen: Kinderzuschlag vielleicht nicht (Kindergeld offen). fall { ids, ja }: diese nur möglichen Karten sind bewilligt oder abgelehnt
  function spanneWW(out, z, l, miete, kizOffen, fall) {
    var da = l.ids.concat(l.offen), gr = {}, zu = true;
    out.results.forEach(function (r) {
      if (da.indexOf(r.id) < 0) return;
      var f = fall && fall.ids.indexOf(r.id) >= 0, x = grenzen(r, z[r.id].stand, miete, f && fall.ja); if (!x) { zu = false; return; }
      gr[r.id] = f && !fall.ja ? { lo: 0, hi: 0 } : { lo: kizOffen && r.id === 'kiz' ? 0 : x.lo, hi: x.hi };
    });
    if (!zu) return null;
    var paar = da.filter(function (id) { return id === 'wohngeld' || id === 'kiz'; }), je = (paar.length ? [paar] : []).concat(da.filter(function (id) { return paar.indexOf(id) < 0; }).map(function (id) { return [id]; }));
    return !je.length ? { lo: 0, hi: 0 } : je.map(function (ids) { return ids.reduce(function (s, id) { return { lo: s.lo + gr[id].lo, hi: s.hi + gr[id].hi }; }, { lo: 0, hi: 0 }); })
      .reduce(function (x, y) { return { lo: Math.min(x.lo, y.lo), hi: l.bekannt ? Math.max(x.hi, y.hi) : x.hi + y.hi }; });
  }
  // Benannte Wege statt einer breiten Spanne (David 25.12.2026): höchstens drei, jeder nur unter seiner Bedingung richtig: vor = Leistungen heute, nach = Leistungen danach, beide bewilligt.
  //  Dieselbe Karte vorher und nachher: gleiche Annahme auf beiden Seiten (untere mit unterer, obere mit oberer Schätzung). Wohngeld und Kinderzuschlag zusammen, alle anderen nur statt einander.
  //  kg/uvg: 'mit' | 'ohne' offenes Kindergeld bzw. neuen Unterhaltsvorschuss. Beim Amt ist das Kindergeld Einkommen: fällt es weg, zahlt das Amt entsprechend mehr. Ohne Unterhaltsvorschuss ändern sich Wohngeld und Kinderzuschlag: nicht genau
  //  Miete beim Amt voll anerkannt; kuerzung = so viel weniger, wenn nur die Orientierung oder die alte Miete zählt. x: { fest, dm, kg0, kg1, kgBleibt, uvgMehr, uvgOffen, mb }
  var BREIT = 150;
  function pfadeWW(o0, z0, l0, o1, z1, l1, x) {
    var gruppen = function (l) { var da = l.ids.concat(l.offen), p = da.filter(function (id) { return id === 'wohngeld' || id === 'kiz'; }); return (p.length ? [p] : []).concat(da.filter(function (id) { return p.indexOf(id) < 0; }).map(function (id) { return [id]; })); };
    var wert = function (o, z, id, mehr) { return grenzen(o.results.filter(function (r) { return r.id === id; })[0], z[id].stand, { kuerz: 0, mehr: mehr }, true); };
    var amt = function (l) { return l.some(function (id) { return AMT.indexOf(id) >= 0; }); }, G0 = gruppen(l0), G1 = gruppen(l1), ist = function (z) { return function (g) { return g.some(function (id) { return z[id].stand === 'ja'; }); }; }, ja0 = G0.filter(ist(z0))[0], heute = l0.ids.length ? l0.ids : ja0 || G0[0] || [], ja1 = G1.some(function (g) { return g.some(function (id) { return z1[id].stand === 'ja'; }); });
    var kgDa = x.kg0 + x.kg1 + x.kgBleibt > 0.005, uvgDa = x.uvgMehr > 0.005 || Math.abs(x.uvgOffen) > 0.005;
    function weg(vor, nach, kg, uvg) {
      var lo = 0, hi = 0, gut = true, mit = kg !== 'ohne';
      // Ohne Kindergeld kein Kinderzuschlag für dieses Kind. Bekommen andere Kinder weiter Kindergeld, bleibt ein Teil: Betrag nicht genau
      if (kg === 'ohne') [[x.kg0, vor, z0], [x.kg1, nach, z1]].forEach(function (y) { if (y[0] && y[1].indexOf('kiz') >= 0 && y[2].kindergeld.lo > 0) gut = false; });
      if (kg === 'ohne' && gut) { if (x.kg0) vor = vor.filter(function (id) { return id !== 'kiz'; }); if (x.kg1) nach = nach.filter(function (id) { return id !== 'kiz'; }); }
      vor.concat(nach).filter(function (id, i, l) { return l.indexOf(id) === i; }).forEach(function (id) {
        var beide = vor.indexOf(id) >= 0 && nach.indexOf(id) >= 0, d = [];
        // Sehr hohe Miete: Die Karte rechnet nur einen Teil. Einmal wie die Karte, einmal mit der ganzen Miete, auf beiden Seiten gleich
        [false, true].forEach(function (ganz) {
          var v = vor.indexOf(id) >= 0 ? wert(o0, z0, id, ganz ? x.mb.vorher.mehr : 0) : { lo: 0, hi: 0 }, n = nach.indexOf(id) >= 0 ? wert(o1, z1, id, ganz ? x.mb.nachher.mehr : 0) : { lo: 0, hi: 0 };
          if (!v || !n) gut = false; else d.push(beide ? n.lo - v.lo : n.lo - v.hi, beide ? n.hi - v.hi : n.hi - v.lo);
        });
        if (gut) { lo += Math.min.apply(null, d); hi += Math.max.apply(null, d); }
      });
      var kgeld = (mit || amt(nach) ? x.kg1 : 0) + (mit && !amt(nach) ? x.kgBleibt : 0) - (mit || amt(vor) ? x.kg0 : 0), f = x.fest + kgeld + (uvg === 'mit' ? x.uvgOffen : 0); if (uvg === 'ohne' && !amt(nach)) gut = false; if (uvg === 'ohne' && amt(vor) !== amt(nach)) gut = false;
      var r = { vor: vor, nach: nach, kg: kg, uvg: uvg, von: null, bis: null, nachMieteVon: null, nachMieteBis: null, genau: false, kuerzung: amt(nach) ? r2(x.mb.nachher.kuerz) : 0 };
      if (gut) { r.von = r2(f + lo); r.bis = r2(f + hi); r.nachMieteVon = r2(r.von - x.dm); r.nachMieteBis = r2(r.bis - x.dm); r.genau = r.bis - r.von <= BREIT + 0.005; } return r;
    }
    function eng(a, b) { if (!a.genau || !b.genau || Math.max(a.bis, b.bis) - Math.min(a.von, b.von) > BREIT) return null; var r = Object.assign({}, a); ['von', 'nachMieteVon'].forEach(function (k) { r[k] = Math.min(a[k], b[k]); }); ['bis', 'nachMieteBis'].forEach(function (k) { r[k] = Math.max(a[k], b[k]); }); return r; }
    function liste(varianten) {
      var l = [], dazu = function (vor, nach) {
        var teile = kgDa ? ['mit', 'ohne'].map(function (k) { return weg(vor, nach, k, uvgDa ? 'mit' : ''); }) : uvgDa ? ['mit', 'ohne'].map(function (u) { return weg(vor, nach, '', u); }) : [weg(vor, nach, '', '')];
        if (teile.length === 2) { var zus = eng(teile[0], teile[1]); if (zus) { zus.kg = zus.uvg = ''; teile = [zus]; } } return teile;
      };
      G1.forEach(function (g) {
        var gleich = G0.filter(function (h) { return h.some(function (id) { return g.indexOf(id) >= 0; }); })[0], vor = gleich || heute, voll = dazu(vor, g), teil = null;
        // Wohngeld und Kinderzuschlag, einer davon nur möglich: auch ohne ihn. Liegt das eng beieinander, ein gemeinsamer Weg
        if (g.length === 2 && varianten) g.forEach(function (id) { var rest = g.filter(function (y) { return y !== id; }); if (teil || z1[id].stand === 'ja' || z1[rest[0]].stand !== 'ja' || (kgDa && id === 'kiz')) return; teil = dazu(gleich && z0[id].stand !== 'ja' ? vor.filter(function (y) { return y !== id; }) : vor, rest); });
        if (teil && teil.length === 1 && voll.length === 1 && eng(voll[0], teil[0])) { l.push(eng(voll[0], teil[0])); return; } l = l.concat(voll, teil || []);
      });
      // Danach nichts sicher: Bekommt jemand heute sicher eine Hilfe, fällt sie weg (Prüfung 25.12.2026, P1). Ganz ohne Hilfen auf beiden Seiten nur, wenn heute alles nur möglich ist
      if (!ja1 && heute.length && (ja0 || !G1.length)) l = l.concat(dazu(ja0 && !l0.ids.length ? ja0 : heute, [])); if (!ja1 && !ja0) l = l.concat(dazu([], [])); return l;
    }
    var l = liste(true); if (l.length > 3) l = liste(false); return l.length && l.length <= 3 && l.some(function (p) { return p.genau; }) ? l : [];
  }
  function kindZahl(inp, plus, alter, R) {
    // Ausgangszahl wie im Check (derive): ein Baby, das bei „Kinder“ nicht mitgezählt wurde, zählt mit
    var hz = R.haushaltZahlen(inp), a = alter == null || alter === '' ? NaN : Number(alter), n = Object.assign({}, inp, { kids: hz.kids, kidsU6: hz.kidsU6, kids14: hz.kids14, young: hz.young }), feld = a >= 18 ? 'young' : 'kids', get = function (k) { return zahl(n[k]) | 0; };
    if (!(a >= 0 && a < 25) || get(feld) + plus < 0) return null;
    var gruppe = a < 6 ? 'kidsU6' : a >= 14 && a < 18 ? 'kids14' : '';
    if (plus < 0 && ((gruppe && get(gruppe) < 1) || (feld === 'kids' && !gruppe && get('kids') - get('kidsU6') - get('kids14') < 1))) return null; // so ein Kind gibt es nicht
    n[feld] = get(feld) + plus; if (gruppe) n[gruppe] = get(gruppe) + plus;
    if (plus < 0 && inp.baby === 'da' && gruppe === 'kidsU6' && n.kidsU6 < hz.babyDa) n.baby = ''; // das Baby selbst ist weg
    if (plus > 0 && a >= 12 && a < 18) n.kinder12 = true;
    if (plus < 0 && a >= 12 && a < 18) n.kinder12 = get('kids14') > 0; // ob noch ein Kind 12 oder 13 ist, sagt der Check nicht: ohne Haken
    return n;
  }
  function mitLohn(inp, plus, R) {
    var st = lohnStelle(inp), n = Object.assign({}, inp);
    if (!st) { // neue Arbeit der ersten Person
      if (plus <= 0) return null;
      if (Array.isArray(inp.einkommen)) { n.einkommen = inp.einkommen.concat([{ art: 'lohn', b: plus, p: 1 }]); return liste(n, R); }
      if ((inp.art1 || (inp.nichtArbeit ? 'rente' : 'lohn')) !== 'ohne' && zahl(inp.brutto) - (inp.adults === 2 ? zahl(inp.brutto2) : 0) > 0) return null; // hat schon Rente, Arbeitslosengeld …: dafür gibt es nur ein Feld
      n.art1 = 'lohn'; delete n.nichtArbeit; n.brutto = zahl(inp.brutto) + plus;
      if (zahl(inp.netto) > 0) n.netto = r2(zahl(inp.netto) + R.nettoLohn(plus, lohnOpts(n, 1, R, R.derive(n).heute)).netto);
      return n;
    }
    return variante(inp, Math.max(plus, -st.b), R).inp;
  }
  // Liste (einfache Version): b ist ohne n der ausgezahlte Betrag. Neuer Lohn in brutto → Netto dazu aus dem Netto-Rechner
  function liste(n, R) { var x = n.einkommen[n.einkommen.length - 1]; if (x.art === 'lohn' && leer(x.n)) x.n = R.nettoLohn(x.b, lohnOpts(n, x.p, R, R.derive(n).heute)).netto; return n; }
  function mitPartner(inp, p, R) {
    if (inp.adults === 2) return null;
    p = p || {}; var art = p.art || (zahl(p.brutto) > 0 ? 'lohn' : 'ohne'), b = art === 'ohne' ? 0 : zahl(p.brutto), n = Object.assign({}, inp, { adults: 2, uvgPartner: p.wer || '' });
    if (Array.isArray(inp.einkommen)) { if (art === 'ohne') return n; n.einkommen = inp.einkommen.concat([Object.assign({ art: art, b: b, p: 2 }, leer(p.netto) ? {} : { n: zahl(p.netto) })]); return liste(n, R); }
    n.art2 = art; n.brutto2 = b; n.brutto = zahl(inp.brutto) + b;
    if (!leer(inp.netto) && zahl(inp.netto) > 0) n.netto = r2(zahl(inp.netto) + (!leer(p.netto) ? zahl(p.netto) : art === 'lohn' ? R.nettoLohn(b, lohnOpts(n, 2, R, R.derive(n).heute)).netto : art === 'rente' ? R.derive(Object.assign({}, inp, { einkommen: undefined, adults: 1, art1: 'rente', brutto: b, netto: '' })).netto : b));
    return n;
  }
  function ohnePartner(inp, R) {
    if (inp.adults !== 2) return null;
    var n = Object.assign({}, inp, { adults: 1 }); ['art2', 'brutto2', 'nichtArbeit2', 'stkl2', 'kirche2', 'egArt2', 'uvgPartner', 'paarAlter'].forEach(function (k) { delete n[k]; });
    if (Array.isArray(inp.einkommen)) { n.einkommen = inp.einkommen.filter(function (x) { return !(x && Number(x.p) === 2); }); return n; }
    var ges = zahl(inp.brutto), b2 = Math.min(zahl(inp.brutto2), ges); n.brutto = r2(ges - b2);
    if (!leer(inp.netto) && zahl(inp.netto) > 0 && b2 > 0) { // Netto des Haushalts aufteilen: nach dem Netto-Rechner je Lohn, ausgezahlte Beträge voll
      var heute = R.derive(inp).heute, teil = function (b, art, p) { return b > 0 && (art || 'lohn') === 'lohn' ? R.nettoLohn(b, lohnOpts(inp, p, R, heute)).netto : b; }, n1 = teil(ges - b2, inp.art1, 1), n2 = teil(b2, inp.art2, 2);
      n.netto = n1 + n2 > 0 ? r2(zahl(inp.netto) * n1 / (n1 + n2)) : 0; if (!(n.netto > 0)) n.netto = '';
    }
    return n;
  }
  // Miete beim Amt (§ 22 Abs. 1 SGB II, § 35 SGB XII, https://www.gesetze-im-internet.de/sgb_2/__22.html): nur angemessene Kosten; nach einem Umzug ohne Zusage vielleicht nur die alte Miete.
  // Umzug beim Sozialamt: vorherige Zustimmung, sonst nur angemessene Kosten (§ 35a Abs. 2 SGB XII, https://www.gesetze-im-internet.de/sgb_12/__35a.html). Unter 25 beim Jobcenter: ohne Zusicherung vor dem
  // Vertrag in der Regel gar keine Miete (§ 22 Abs. 5 SGB II), Hinweis ww.auszugU25 beim Auszug eines Kindes ab 18.
  // Die örtliche Grenze kennt die App nicht. Darum offen, sobald das Amt nachher Miete zahlt und sie steigt, weniger Personen da sind oder das Amt neu zahlt, auch unter der Orientierung.
  // Untergrenze der Spanne: Orientierung wie im Check (src/rules.js kduGrenze, kdu15). Gleiche Miete, gleich viele Personen und vorher schon beim Amt: kürzt es, dann vorher und nachher gleich.
  function mieteBeimAmt(o0, z0, o1, z1, R) {
    var zahlt = function (z) { return AMT.some(function (id) { return /^(ja|vielleicht|fehlt)$/.test(z[id].stand); }); }, a = [zahlt(z0), zahlt(z1)], h = [o0.h, o1.h];
    var gleich = a[0] && a[1] && h[0].miete === h[1].miete && h[0].persons === h[1].persons, steigt = h[1].miete > h[0].miete, offen = a[1] && h[1].wohnform !== 'heim' && h[1].miete > 0 && (steigt || h[1].persons < h[0].persons || !a[0]);
    var seite = h.map(function (x, i) {
      if (!a[i] || gleich || x.wohnform === 'heim' || !(x.miete > 0)) return { kuerz: 0, mehr: 0 };
      var cap = x.stufe && !x.eigentum && !x.wohnform ? R.wgCap(x.stufe, x.persons) * 1.1 : null, heiz = cap ? R.wgHeiz(x.persons) : 0;
      var genutzt = cap ? Math.min(x.miete, cap * 1.5 + heiz) : x.miete, an = x.wohnform ? x.miete : cap ? Math.min(x.miete, cap + heiz) : i && a[0] && h[1].persons >= h[0].persons ? h[0].miete : 0;
      if (i && steigt) an = Math.min(an, h[0].miete);
      if (an < x.miete) offen = true;
      return { kuerz: Math.max(0, genutzt - an), mehr: x.miete - genutzt };
    });
    return { offen: offen, steigt: steigt, beide: a[0] === a[1], vorher: seite[0], nachher: seite[1] };
  }
  function wasWaereWenn(angaben, aenderung, R) {
    R = R || Rules; var a = aenderung || {}, alt = Object.assign({}, angaben, { bezug: {} }), neu = alt, hin = [], P = { partnerEin: 1, partnerAus: 1, kindEin: 1, kindAus: 1 };
    if (a.person) {
      if (!P[a.person]) return null;
      neu = a.person === 'partnerEin' ? mitPartner(neu, a.partner, R) : a.person === 'partnerAus' ? ohnePartner(neu, R) : kindZahl(neu, a.person === 'kindEin' ? 1 : -1, a.alter, R);
      if (!neu) return null;
      if (/^partner/.test(a.person)) hin.push('ww.steuerklasse'); else if (neu.unterhalt && leer(a.unterhalt)) hin.push('ww.unterhaltPruefen');
      if (a.person === 'kindAus') hin.push('ww.selbstUnterhalt'); var baby = a.person === 'kindEin' && Number(a.alter) < 1;
      if (a.person === 'partnerEin' && !(a.partner || {}).wer && zahl(neu.kids) > 0) hin.push('ww.partnerWer');
      if (a.person === 'partnerAus' && leer(a.miete)) hin.push('ww.mietePruefen');
    }
    if (!leer(a.lohn) && zahl(a.lohn)) { neu = mitLohn(neu, zahl(a.lohn), R); if (!neu) return null; }
    if (!leer(a.miete)) { if (zahl(a.miete) < 0) return null; neu = Object.assign({}, neu, { miete: zahl(a.miete) }); if (zahl(neu.heizkosten) >= zahl(a.miete)) neu.heizkosten = ''; }
    if (!leer(a.unterhalt)) { if (zahl(a.unterhalt) < 0) return null; neu = Object.assign({}, neu, { unterhalt: zahl(a.unterhalt) }); }
    var o0 = R.evaluate(alt), o1 = R.evaluate(neu), ab18 = /^kind/.test(a.person || '') && Number(a.alter) >= 18, auszug = ab18 && a.person === 'kindAus', j0 = alt.ausbildungNein === true ? o0.h.young : 0,
      j1 = Math.min(j0, o1.h.young) + (ab18 && !auszug && a.ausbildung !== true ? 1 : 0), z0 = zustand(o0, R, j0), z1 = zustand(o1, R, j1), mb = mieteBeimAmt(o0, z0, o1, z1, R), l0 = summeWW(o0, z0), l1 = summeWW(o1, z1);
    if (o0.h.unterhaltOffen || o1.h.unterhaltOffen) hin.push('ww.unterhaltOffen');
    if (baby) { if ((o1.h.pers || []).some(function (x) { return x[0] === 'lohn' && x[1] > 0; })) hin.push('ww.baby'); else hin.push('ww.babyOhneLohn'); }
    if (mb.offen) { if (mb.steigt) hin.push('ww.mieteAngemessen'); else hin.push('ww.mieteGrenze'); }
    if (auszug) { hin.push('ww.kindAuszug18'); hin.push('ww.auszugU25'); } else if (j0 || j1) hin.push('ww.kindAb18');
    // Neuer oder höherer Unterhaltsvorschuss: Geld gibt es erst nach Antrag und Bewilligung
    var uvgNeu = o1.h.uvgEst + o1.h.uvgOffen > o0.h.uvgEst + o0.h.uvgOffen + 0.005; if (uvgNeu) hin.push('ww.uvgAntrag');
    // Geld der Kinder neben den Karten: sicheres Kindergeld, Unterhalt, Waisenrente, sicherer Unterhaltsvorschuss, eigener Verdienst
    var kinder = function (o, z) { return r2((z.kindergeld.lo || 0) + (o.h.kindZahl || 0) + (o.h.kindEink || 0)); }, k0 = kinder(o0, z0), k1 = kinder(o1, z1);
    // Offenes Kindergeld (nur möglich): vorher und nachher gleich viel fällt weg, außer das Amt zahlt nur auf einer Seite (dort rechnet es das Kindergeld an)
    var kgOffen = function (z) { return (z.kindergeld.hi || 0) - (z.kindergeld.lo || 0); }, kg0 = kgOffen(z0), kg1 = kgOffen(z1), gemeinsam = mb.beide ? Math.min(kg0, kg1) : 0, kgAnders = kg0 - gemeinsam > 0.005 || kg1 - gemeinsam > 0.005;
    // Kind ab 18 zieht aus: Das Kindergeld kann bleiben. War es vorher schon offen, bleibt es höchstens gleich
    var kgBleibt = 0; if (auszug && /^(ja|vielleicht)$/.test(z0.kindergeld.stand)) {
      var kgEins = R.kindergeldFuer(o1.h.heute), kn = z1.kindergeld; kgBleibt = j0 > j1 || z0.kindergeld.stand === 'vielleicht' ? 0 : kgEins;
      z1.kindergeld = { stand: kn.lo > 0 ? kn.stand : 'vielleicht', lo: kn.lo || 0, hi: (kn.hi || 0) + kgEins };
    }
    var uvgAnders = Math.abs(o0.h.uvgOffen - o1.h.uvgOffen) > 0.005, uvgMehr = Math.max(0, o1.h.uvgEst - o0.h.uvgEst);
    var mi = function (z) { return z.stand === 'nein' ? 0 : z.lo != null && z.hi != null ? (z.lo + z.hi) / 2 : null; };
    var je = o1.results.map(function (r) {
      var v = z0[r.id], n = z1[r.id], m0 = mi(v), m1 = mi(n), diff = v.stand === 'andererWeg' || n.stand === 'andererWeg' || m0 == null || m1 == null || (v.stand === 'nein' && n.stand === 'nein') || (v.lo == null && n.lo == null) || (r.id === 'kindergeld' && (kg0 || kg1 || auszug)) ? null : r2(m1 - m0);
      return { id: r.id, vorher: v, nachher: n, diff: diff, geaendert: v.stand !== n.stand || !!diff || v.lo !== n.lo || v.hi !== n.hi };
    });
    var nurMoeglich = function (z) { return function (id) { return z[id].stand !== 'ja'; }; }, ohneSumme = !l0.ok || !l1.ok || uvgNeu || uvgAnders || kgAnders || !!j0 || !!j1 || auszug || mb.offen, moegl = l0.ids.some(nurMoeglich(z0)) || l1.ids.some(nurMoeglich(z1));
    var mittel = ohneSumme ? null : r2(o1.h.netto - o0.h.netto + l1.wert - l0.wert + k1 - k0), unsicher = ohneSumme || moegl, bleibt = unsicher ? null : mittel;
    var fest = o1.h.netto - o0.h.netto + k1 - k0, dm = o1.h.miete - o0.h.miete, gleich = JSON.stringify(neu) === JSON.stringify(alt);
    var spanne = function (fall) {
      var s0 = spanneWW(o0, z0, l0, mb.vorher, kg0 > 0, fall), s1 = spanneWW(o1, z1, l1, mb.nachher, kg1 > 0, fall); if (!s0 || !s1) return null;
      var von = r2(fest + s1.lo - s0.hi - uvgMehr - (kg0 - gemeinsam) - (uvgAnders ? o0.h.uvgOffen : 0)), bis = r2(fest + s1.hi - s0.lo + (kg1 - gemeinsam) + kgBleibt + (uvgAnders ? o1.h.uvgOffen : 0));
      if (gleich) von = bis = 0;
      return { von: von, bis: bis, nachMieteVon: r2(von - dm), nachMieteBis: r2(bis - dm) };
    }, sp = spanne(null) || { von: null, bis: null, nachMieteVon: null, nachMieteBis: null };
    // Dieselbe Leistung vorher und nachher nur möglich: zwei Fälle statt einer breiten Spanne
    var beide = l0.ids.concat(l0.offen).filter(function (id) { return l1.ids.concat(l1.offen).indexOf(id) >= 0 && z0[id].stand === 'vielleicht' && z1[id].stand === 'vielleicht'; });
    // Zu breit für eine Aussage: benannte Wege. pfade: null = nicht nötig, [] = nicht genau berechenbar
    var breit = !unsicher || gleich ? false : sp.von == null || sp.bis - sp.von > BREIT, pfade = breit ? pfadeWW(o0, z0, l0, o1, z1, l1, { fest: fest, dm: dm, kg0: kg0 - gemeinsam, kg1: kg1 - gemeinsam, kgBleibt: kgBleibt, uvgMehr: uvgMehr, uvgOffen: uvgAnders ? o1.h.uvgOffen - o0.h.uvgOffen : 0, mb: mb }) : null;
    var auch = je.filter(function (x) { return x.geaendert && LEBEN.concat(['kindergeld', 'uvg']).indexOf(x.id) < 0 && (/^(ja|vielleicht)$/.test(x.vorher.stand) || /^(ja|vielleicht)$/.test(x.nachher.stand)); }).map(function (x) { return x.id; });
    return { angaben: neu, netto: { vorher: o0.h.netto, nachher: o1.h.netto }, leist: { vorher: l0, nachher: l1 }, kinder: { vorher: k0, nachher: k1 }, bleibt: bleibt, bleibtNachMiete: unsicher ? null : r2(bleibt - dm), schaetzung: !ohneSumme && moegl ? mittel : null, bleibtVon: sp.von, bleibtBis: sp.bis, bleibtNachMieteVon: sp.nachMieteVon, bleibtNachMieteBis: sp.nachMieteBis,
      pfade: pfade, moeglich: beide, wennBewilligt: beide.length ? spanne({ ids: beide, ja: true }) : null, wennNicht: beide.length ? spanne({ ids: beide, ja: false }) : null, wechsel: l0.ids.join(',') !== l1.ids.join(','), wege: { vorher: o0.wege, nachher: o1.wege },
      unsicher: unsicher, auchPruefen: auch, wahl: l0.wahl || l1.wahl, je: je, hinweise: hin };
  }
  // Vorschlag für die Texte der Hinweise; in src/lang kommen sie erst mit der Ansicht
  var WW_TEXTE = {
    'ww.steuerklasse': 'Die Steuerklasse kann sich ändern. Das ist hier nicht eingerechnet.', 'ww.unterhaltPruefen': 'Ändert sich auch der Unterhalt für die Kinder? Bitte trag ihn dann neu ein.',
    'ww.selbstUnterhalt': 'Zieht das Kind zum anderen Elternteil, musst du möglicherweise selbst Unterhalt zahlen. Das ist hier nicht eingerechnet.',
    'ww.uvgAntrag': 'Unterhaltsvorschuss gibt es nur, wenn du ihn beantragst und das Jugendamt ihn bewilligt. Rechne noch nicht fest damit.',
    'ww.baby': 'In der Elternzeit fällt Lohn weg, dafür gibt es möglicherweise Elterngeld. Beides ist hier nicht eingerechnet.',
    'ww.babyOhneLohn': 'Für das Baby gibt es möglicherweise Elterngeld. Das ist hier nicht eingerechnet.',
    'ww.mieteAngemessen': 'Das Amt zahlt nur eine angemessene Miete. Hol dir vor einem Umzug die Zusage, bevor du unterschreibst.',
    'ww.mieteGrenze': 'Das Amt zahlt nur eine angemessene Miete. Frag nach, welche Grenze an deinem Ort gilt.',
    'ww.kindAb18': 'Ab 18 gibt es Kindergeld nur unter Bedingungen, zum Beispiel in Schule oder Ausbildung.',
    'ww.kindAuszug18': 'Zieht dein Kind in eine eigene Wohnung, bekommt das Kindergeld der Elternteil, der dem Kind mehr Unterhalt zahlt. Frag bei der Familienkasse nach.',
    'ww.auszugU25': 'Ist dein Kind unter 25 und zieht aus? Ohne Zusage vom Jobcenter vor dem Mietvertrag zahlt es dem Kind in der Regel keine Miete.',
    'ww.etwa': 'Voraussichtlich etwa {von}.', 'ww.etwaMiete': 'Voraussichtlich etwa {von}, je nachdem, wie viel Miete das Amt anerkennt.',
    'ww.spanne': 'Voraussichtlich zwischen {von} und {bis}.', 'ww.wennBewilligt': 'Wenn du die mögliche Leistung bekommst: voraussichtlich zwischen {von} und {bis}.', 'ww.wennNicht': 'Wenn du sie nicht bekommst: voraussichtlich zwischen {von} und {bis}.',
    'ww.partnerWer': 'Ist die Person der andere Elternteil oder seid ihr verheiratet? Davon hängt der Unterhaltsvorschuss ab.', 'ww.mietePruefen': 'Ändert sich auch die Miete? Bitte trag sie dann neu ein.',
    'ww.unterhaltOffen': 'Der Unterhalt für die Kinder ist nicht angegeben. Gerechnet ist ohne Unterhalt und ohne Unterhaltsvorschuss, die Beträge können deshalb zu hoch sein.'
  };

  // ---------- Oberfläche (nur im Browser; ctx von src/app.js: t, esc, name(id), eur(x)) ----------
  var eigen = { betrag: '', std: '', lohn: '' };
  function eigeneStufe() {
    var b = zahl(eigen.betrag);
    if (b > 0) return Math.round(b);
    var s = zahl(eigen.std), l = zahl(eigen.lohn);
    return s > 0 && l > 0 ? Math.round(s * l * 52 / 12) : 0; // Wochenstunden × Stundenlohn × 52 Wochen / 12 Monate
  }
  function tabelle(res, ctx) {
    var t = ctx.t, esc = ctx.esc, eur = ctx.eur;
    var sig = function (x) { return (x > 0 ? '+' : x < 0 ? '−' : '') + eur(Math.abs(x)); };
    var zeilen = res.zeilen.map(function (z) {
      var w = Math.max(0, Math.min(100, z.anteil));
      return '<tr><th scope="row">' + esc(sig(z.plus)) + '</th><td class="z">' + esc(sig(z.nettoPlus)) + '</td><td class="z">' + esc(z.unsicher ? '?' : sig(z.leistPlus)) + '</td>' +
        '<td class="z"><strong>' + esc(z.unsicher ? '?' : sig(z.bleibt)) + '</strong>' + (z.unsicher ? '' : '<span class="ma-bar" aria-hidden="true"><span style="width:' + w + '%"></span></span><span class="small"> ' + esc(t('ma.anteil', { p: String(z.anteil) })) + '</span>') + '</td></tr>';
    }).join('');
    return '<div class="tablewrap ma-wrap" tabindex="0" role="region" aria-label="' + esc(t('ma.h')) + '"><table class="ma-tab"><thead><tr><th scope="col">' + esc(t('ma.sp.brutto')) + '</th><th scope="col" class="z">' + esc(t('ma.sp.netto')) +
      '</th><th scope="col" class="z">' + esc(t('ma.sp.leist')) + '</th><th scope="col" class="z">' + esc(t('ma.sp.bleibt')) + '</th></tr></thead><tbody>' + zeilen + '</tbody></table></div>';
  }
  function hinweise(res, ctx) {
    var t = ctx.t, esc = ctx.esc, out = [];
    var namen = function (ids) { return ids.length ? ids.map(ctx.name).join(' + ') : t('ma.keine'); };
    var w = res.zeilen.filter(function (z) { return z.wechsel; })[0];
    if (w) out.push(t('ma.wechsel', { plus: ctx.eur(w.plus), vorher: namen(w.wegVorher), nachher: namen(w.weg) }));
    if (res.zeilen.some(function (z) { return z.wahl; })) out.push(t('ma.wahl'));
    if (res.zeilen.some(function (z) { return z.unsicher; })) out.push(t('ma.unsicher'));
    if (res.zeilen.some(function (z) { return z.bleibt < 0 && !z.unsicher; })) out.push(t('ma.minus'));
    return out.map(function (s) { return '<p class="small">' + esc(s) + '</p>'; }).join('');
  }
  // Tabelle und Hinweise (wird bei jeder Eingabe in den Feldern neu gebaut; die Felder selbst bleiben stehen)
  function ergebnis(inp, R, ctx) {
    var e = eigeneStufe(), stufen = STUFEN.concat(e > 0 && STUFEN.indexOf(e) < 0 ? [e] : []).sort(function (a, b) { return a - b; });
    var res = rechne(inp, R, stufen);
    return res ? tabelle(res, ctx) + hinweise(res, ctx) : '';
  }
  // Inhalt des aufgeklappten Kastens
  function inhalt(inp, R, ctx) {
    var t = ctx.t, esc = ctx.esc;
    var feld = function (id, key, wert, step) { return '<div class="ma-feld"><label for="' + id + '">' + esc(t(key)) + '</label><input id="' + id + '" type="number" inputmode="decimal" min="0" step="' + step + '" value="' + esc(wert) + '"></div>'; };
    // Unterhalt nicht beantwortet: gerechnet ist ohne; die offene Frage steht vor den Beträgen (Prüfer #470, Test [unterhalt-bis])
    var offen = R.derive(inp).unterhaltOffen ? '<p class="note">' + esc(t('t.ohneUnterhalt') + ' ' + t('t.fehlt.unterhalt')) + '</p>' : '';
    return '<p>' + esc(t('ma.intro')) + '</p>' + offen + '<div id="maErg" aria-live="polite">' + ergebnis(inp, R, ctx) + '</div>' +
      '<details class="ma-eigen"' + (eigeneStufe() > 0 ? ' open' : '') + '><summary>' + esc(t('ma.eigen')) + '</summary>' +
      feld('maBetrag', 'ma.betrag', eigen.betrag, '10') + '<p class="small">' + esc(t('ma.oder')) + '</p>' + feld('maStd', 'ma.std', eigen.std, '0.5') + feld('maLohn', 'ma.lohn', eigen.lohn, '0.01') + '</details>' +
      '<details class="mehr"><summary>' + esc(t('ma.so')) + '</summary><ul>' + ['ma.so1', 'ma.so2', 'ma.so3'].map(function (k) { return '<li>' + esc(t(k)) + '</li>'; }).join('') + '</ul></details>' +
      '<p class="small muted">' + esc(t('ma.schaetzung')) + '</p>';
  }
  // Eingaben in den Feldern merken (nicht auf dem Gerät gespeichert: nur für diese Ansicht). Eigener Betrag geht vor Stunden × Lohn.
  function feldGeaendert(id, wert) {
    var k = { maBetrag: 'betrag', maStd: 'std', maLohn: 'lohn' }[id];
    if (!k) return false;
    eigen[k] = String(wert == null ? '' : wert).slice(0, 8);
    return true;
  }
  function zuruecksetzen() { eigen = { betrag: '', std: '', lohn: '' }; }

  return { STUFEN: STUFEN, lohnStelle: lohnStelle, variante: variante, leistungen: leistungen, betrag: betrag, moeglich: moeglich, rechne: rechne, wasWaereWenn: wasWaereWenn, WW_TEXTE: WW_TEXTE, ergebnis: ergebnis, inhalt: inhalt, feldGeaendert: feldGeaendert, zuruecksetzen: zuruecksetzen };
})();
if (typeof module !== 'undefined') module.exports = Mehrarbeit;
