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

  return { STUFEN: STUFEN, lohnStelle: lohnStelle, variante: variante, leistungen: leistungen, betrag: betrag, moeglich: moeglich, rechne: rechne, ergebnis: ergebnis, inhalt: inhalt, feldGeaendert: feldGeaendert, zuruecksetzen: zuruecksetzen };
})();
if (typeof module !== 'undefined') module.exports = Mehrarbeit;
