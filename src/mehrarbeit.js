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
  //   person: 'partnerEin' (dazu partner: { art, brutto, netto, wer: 'neu' | 'ehe' | 'eltern' }) | 'partnerAus' | 'kindEin' | 'kindAus' (dazu alter in Jahren)
  // Rechnet beide Seiten ohne die Haken „bekomme ich schon“ (sonst zeigt die Karte keinen Betrag). Ergebnis null: Änderung passt nicht (z. B. Partner zieht aus, aber niemand da).
  //   { angaben, netto, leist, kinder: je { vorher, nachher }, bleibt (Unterschied beim Geld im Monat insgesamt), bleibtNachMiete, wechsel, wege, unsicher, wahl, je: [{ id, vorher, nachher, diff, geaendert }], hinweise }
  //   vorher/nachher: { stand: ja | vielleicht | nein | na | andererWeg | fehlt, lo, hi }; andererWeg = nur statt des üblichen Wegs. diff: Unterschied der Mitte oder null (kein Betrag)
  function zustand(out, R) {
    var h = out.h, w = out.wege, neben = !w ? [] : w.lage === 'aVor' ? w.b : w.lage === 'bUeblich' ? w.a : [], je = {};
    out.results.forEach(function (r) {
      var b = betrag(r), offen = r.level === 'ja' || r.level === 'vielleicht', stand = offen && r.hl === 'angabeFehlt' ? 'fehlt' : offen && (r.hl === 'vorrang' || neben.indexOf(r.id) >= 0) ? 'andererWeg' : r.level;
      var hat = offen && b.ok && b.offen; je[r.id] = { stand: stand, lo: hat || b.lo > 0 ? b.lo : null, hi: hat || (b.hi > 0 && b.lo === 0) ? b.hi : null };
    });
    // Karten ohne eigene Schätzung: Kindergeld je Kind, Unterhaltsvorschuss aus dem Regelkern
    if (je.kindergeld.stand === 'ja') je.kindergeld.lo = je.kindergeld.hi = R.kindergeldFuer(h.heute) * h.children;
    if (/^(ja|vielleicht)$/.test(je.uvg.stand) && h.uvgEst + h.uvgOffen > 0) { je.uvg.lo = r2(h.uvgEst); je.uvg.hi = r2(h.uvgEst + h.uvgOffen); }
    return je;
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
  function wasWaereWenn(angaben, aenderung, R) {
    R = R || Rules; var a = aenderung || {}, alt = Object.assign({}, angaben, { bezug: {} }), neu = alt, hin = [], P = { partnerEin: 1, partnerAus: 1, kindEin: 1, kindAus: 1 };
    if (a.person) {
      if (!P[a.person]) return null;
      neu = a.person === 'partnerEin' ? mitPartner(neu, a.partner, R) : a.person === 'partnerAus' ? ohnePartner(neu, R) : kindZahl(neu, a.person === 'kindEin' ? 1 : -1, a.alter, R);
      if (!neu) return null;
      if (/^partner/.test(a.person)) hin.push('ww.steuerklasse'); else if (neu.unterhalt && leer(a.unterhalt)) hin.push('ww.unterhaltPruefen');
      if (a.person === 'partnerEin' && !(a.partner || {}).wer && zahl(neu.kids) > 0) hin.push('ww.partnerWer');
      if (a.person === 'partnerAus' && leer(a.miete)) hin.push('ww.mietePruefen');
    }
    if (!leer(a.lohn) && zahl(a.lohn)) { neu = mitLohn(neu, zahl(a.lohn), R); if (!neu) return null; }
    if (!leer(a.miete)) { if (zahl(a.miete) < 0) return null; neu = Object.assign({}, neu, { miete: zahl(a.miete) }); if (zahl(neu.heizkosten) >= zahl(a.miete)) neu.heizkosten = ''; }
    if (!leer(a.unterhalt)) { if (zahl(a.unterhalt) < 0) return null; neu = Object.assign({}, neu, { unterhalt: zahl(a.unterhalt) }); }
    var o0 = R.evaluate(alt), o1 = R.evaluate(neu), l0 = leistungen(o0), l1 = leistungen(o1), z0 = zustand(o0, R), z1 = zustand(o1, R);
    // Geld der Kinder neben den Karten: Kindergeld, Unterhalt, Waisenrente, sicherer Unterhaltsvorschuss, eigener Verdienst
    var kinder = function (o, z) { return r2((z.kindergeld.hi || 0) + (o.h.kindZahl || 0) + (o.h.kindEink || 0)); }, k0 = kinder(o0, z0), k1 = kinder(o1, z1);
    var mi = function (z) { return z.stand === 'nein' ? 0 : z.lo != null && z.hi != null ? (z.lo + z.hi) / 2 : null; };
    var je = o1.results.map(function (r) {
      var v = z0[r.id], n = z1[r.id], m0 = mi(v), m1 = mi(n), diff = m0 == null || m1 == null || (v.stand === 'nein' && n.stand === 'nein') || (v.lo == null && n.lo == null) ? null : r2(m1 - m0);
      return { id: r.id, vorher: v, nachher: n, diff: diff, geaendert: v.stand !== n.stand || !!diff || v.lo !== n.lo || v.hi !== n.hi };
    });
    var leistPlus = r2(l1.wert - l0.wert), nettoPlus = r2(o1.h.netto - o0.h.netto);
    return { angaben: neu, netto: { vorher: o0.h.netto, nachher: o1.h.netto }, leist: { vorher: l0, nachher: l1 }, kinder: { vorher: k0, nachher: k1 }, bleibt: r2(nettoPlus + leistPlus + k1 - k0), bleibtNachMiete: r2(nettoPlus + leistPlus + k1 - k0 - (o1.h.miete - o0.h.miete)), wechsel: l0.ids.join(',') !== l1.ids.join(','), wege: { vorher: o0.wege, nachher: o1.wege },
      unsicher: !l0.ok || !l1.ok || o0.h.uvgOffen !== o1.h.uvgOffen, wahl: l0.wahl || l1.wahl, je: je, hinweise: hin };
  }
  // Vorschlag für die Texte der Hinweise; in src/lang kommen sie erst mit der Ansicht
  var WW_TEXTE = {
    'ww.steuerklasse': 'Die Steuerklasse kann sich ändern. Das ist hier nicht eingerechnet.', 'ww.unterhaltPruefen': 'Ändert sich auch der Unterhalt für die Kinder? Bitte trag ihn dann neu ein.',
    'ww.partnerWer': 'Ist die Person der andere Elternteil oder seid ihr verheiratet? Davon hängt der Unterhaltsvorschuss ab.', 'ww.mietePruefen': 'Ändert sich auch die Miete? Bitte trag sie dann neu ein.'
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
    return '<p>' + esc(t('ma.intro')) + '</p><div id="maErg" aria-live="polite">' + ergebnis(inp, R, ctx) + '</div>' +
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
