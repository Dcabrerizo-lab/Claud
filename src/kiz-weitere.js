// Weitere Vordrucke zum Kinderzuschlag, Teil von src/kinderzuschlag-antrag.js (dort eingebunden; H = Helfer von dort): Anlage zum erheblichen Vermögen (KiZ 6), Anlage zu Unterhalt und Unterhaltsvorschuss (KiZ 5c). Auftrag David 27.12.2026.
// Fragen und Wortlaut am 27.12.2026 aus den amtlichen PDFs gelesen (arbeitsagentur.de/datei: erklaerung-kiz6_ba034560 Stand September 2024, erklaerung-kiz5c_ba036530 Stand Februar 2026).
// WANN: KiZ 6 „Nur beizufügen, wenn erhebliches Vermögen vorhanden ist“ → nur bei a.kiz.vermoegen „ja“.
//   KiZ 5c „für jedes Kind, für das Sie Kinderzuschlag beantragen und mit dessen anderem leiblichen oder rechtlichen Elternteil Sie nicht in einem gemeinsamen Haushalt leben“, wenn weder Unterhalt noch Unterhaltsvorschuss kommt ('keiner', Punkte 1, 2, 4, 5)
//   oder weniger Unterhalt als 227/299/394 Euro ohne Unterhaltsvorschuss ('wenig', Punkte 1, 3, 4, 5). Verstorbener Elternteil oder nur Unterhaltsvorschuss: Vordruck nicht eindeutig → nicht anbieten, „pruefen:unterhalt“ bleibt.
//   Nicht eingebaut: KiZ 5a (Monatstabelle, fast alles von Hand), KiZ 5 (Arbeitgeber), KiZ 7 (Arzt).
// STAND: Beide meinen die Lage beim Antrag bzw. die 6 Monate davor. Antworten gelten nur im Kalendermonat, in dem sie gegeben wurden (vm.stand, uh.stand); setzen nur über setz().
// a.kiz.vm: arten: [Kürzel aus ARTEN] | ['Keine'], bargeld: [{ wem, betrag }], rente: ja | nein, renteWer: [{ wem, jahre }], renteWas, sonst: ja | nein, sonstWas: [{ was, wert }], schenkung: ja | nein, schenkungWas: [{ an, wert, zweck, zeit }], bargeldMehr | renteMehr | sonstMehr | schenkungMehr: ja | nein (alle Zeilen voll, es gibt noch mehr → Extrablatt)
// p.kiz.uh: wie: Kennung eines früheren Kindes mit demselben anderen Elternteil (dessen Antworten werden nur vorgeschlagen) | 'andere', warum: [Kürzel aus KEINER bzw. WENIG], adresse, vater, grund (Texte), schritte: [Kürzel aus SCHRITTE] | ['Keine'], am: { Kürzel: Datum | 'weiss' }, jugendamt, schrittText, vorschuss: abgelehnt | offen | kein | sonst, keinGrund: Kürzel aus KEINGRUND, vorschussText
var KizWeitere = (function () {
  'use strict';
  /* global Akte */
  var A = function () { return typeof Akte !== 'undefined' ? Akte : typeof require === 'function' ? require('./akte.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; };
  var ARTEN = ['giro', 'spar', 'bauspar', 'aktien', 'leben', 'bargeld', 'riester', 'kfz', 'immo'];
  var KEINER = ['leistung', 'adresse', 'vater', 'wechsel', 'solo', 'grund'], WENIG = ['leistung', 'grund'], SCHRITTE = ['anwalt', 'beistand', 'gericht', 'zwang', 'anderes'], VORSCHUSS = ['abgelehnt', 'offen', 'kein', 'sonst'];
  // Punkt 5 nennt diese drei Gründe selbst als Beispiele; im Vordruck stehen sie nach „weil“
  var KEINGRUND = { achtzehn: 'Das Kind ist 18 Jahre alt oder älter.', verheiratet: 'Ich bin mit der Person verheiratet, mit der ich in meinem Haushalt lebe.', solo: 'Es handelt sich um eine Solomutterschaft (registrierte Samenspende oder Alleinadoption).', anders: '' };

  function frisch(o, tag) { var s = txt((o || {}).stand); return /^\d{4}-\d{2}-\d{2}$/.test(s) && !!tag && s <= tag && s.slice(0, 7) === tag.slice(0, 7); }
  // Vermögen meint alle im Antrag: Die Antworten gelten nur für die Menschen, die bei der Antwort im Haushalt standen (vm.fuer, Kennungen)
  function leute(a) { return ((a || {}).personen || []).filter(function (p) { return p.rolle !== 'andere' && !p.lebtWoanders; }).map(function (p) { return p.id || '?'; }).sort().join(); }
  function gilt(h, name, tag) { var o = ((h || {}).kiz || {})[name]; return frisch(o, tag) && (name !== 'vm' || o.fuer === leute(h)); }
  function block(h, name, tag) { return gilt(h, name, tag) ? h.kiz[name] : {}; }
  // Antwort schreiben. Erste Antwort in einem neuen Monat: Das Alte wandert nach alt (Texte und Beträge werden wieder vorgeschlagen)
  function setz(h, name, tag, id, v) { var k = h.kiz = h.kiz || {}, o = k[name]; if (!gilt(h, name, tag)) { var alt = o ? JSON.parse(JSON.stringify(o)) : null; if (alt) { delete alt.alt; delete alt.stand; delete alt.fuer; } o = k[name] = { stand: tag }; if (name === 'vm') { A().kennungen(h); o.fuer = leute(h); } if (alt) o.alt = alt; } o[id] = v; return o; }
  function wahl(v, erlaubt, keine) { var l = Array.isArray(v) ? v : [], g = erlaubt.filter(function (x) { return l.indexOf(x) >= 0; }), k = keine && l.indexOf('Keine') >= 0; return g.length && k ? null : g.length ? g : k ? [] : null; }
  function wem(a, id) { return (a.personen || []).filter(function (p) { return p.id === id; })[0] || null; }
  function voll(p) { return p ? txt(txt(p.vor) + ' ' + txt(p.nach)) : ''; }
  function jahre(v) { return /^\d{1,2}$/.test(txt(v)) && +txt(v) > 0 ? txt(v) : ''; }
  // Zeilen: Nur ganze Zeilen zählen; eine halbe Zeile oder zu viele → null (offen)
  function zeilen(l, max, ganz) { return Array.isArray(l) && l.length && l.length <= max && l.every(ganz) ? l : null; }
  function bargeldGut(a) { return function (z) { return !!voll(wem(a, z.wem)) && !!A().betrag(z.betrag); }; }
  function renteGut(a) { return function (z) { return !!voll(wem(a, z.wem)) && !!jahre(z.jahre); }; }
  function sonstGut(z) { return !!txt(z.was) && !!A().betrag(z.wert); }
  function geschenkGut(z) { return !!txt(z.an) && !!A().betrag(z.wert) && !!txt(z.zeit); }

  // Alle Zeilen im Vordruck belegt? Dann wird gefragt, ob es noch mehr gibt
  var ZEILEN = { bargeld: [3, bargeldGut], sonstWas: [3, function () { return sonstGut; }], schenkungWas: [1, function () { return geschenkGut; }], renteWer: [3, renteGut] }, MEHR = { bargeld: 'bargeldMehr', sonstWas: 'sonstMehr', schenkungWas: 'schenkungMehr', renteWer: 'renteMehr' };
  function belegt(a, v, id) { var z = ZEILEN[id], l = zeilen(v[id], z[0], z[1](a)); return !!l && l.length === z[0]; }

  // ---------- Wann? ----------
  function vermoegen(a) { return (a.kiz || {}).vermoegen === 'ja'; }
  // 'keiner' | 'wenig' | '' (nicht nötig oder nicht sicher)
  function unterhalt(H, a, p, tag) {
    if (H.kz(p).status !== 'beantragen') return ''; var eigen = /^(leiblich|adoptiv)$/; if (!eigen.test(H.verh(p, 'zuMir')) && !(H.partner(a) && eigen.test(H.verh(p, 'zuPartner')))) return '';
    var u = H.anlageUnterhalt(a, p, tag); return u === 'keiner' || u === 'wenig' ? u : '';
  }
  function kinder(H, a, tag) { return H.anlagen(a, tag).map(function (x) { return { p: x.p, i: x.i, art: unterhalt(H, a, x.p, tag) }; }).filter(function (x) { return x.art; }); }
  // Frühere Kinder, deren Antworten zu Unterhalt aus diesem Monat auch hier passen könnten: gleiches Verhältnis zu den Erwachsenen im Haushalt → [Kennung]
  function vorbilder(H, a, i, tag) {
    var l = kinder(H, a, tag), x = l.filter(function (y) { return y.i === i; })[0]; if (!x) return []; var art = function (p) { return H.verh(p, 'zuMir') + '/' + H.verh(p, 'zuPartner'); };
    return l.filter(function (y) { return y.i < i && y.p.id && art(y.p) === art(x.p) && wahl(block(y.p, 'uh', tag).warum, y.art === 'keiner' ? KEINER : WENIG); }).map(function (y) { return y.p.id; });
  }
  function formulare(H, a, tag) { return kinder(H, a, tag).map(function (x) { return { vordruck: 'KIZ5C', person: x.i }; }).concat(vermoegen(a) ? [{ vordruck: 'KIZ6' }] : []); }

  // ---------- Was noch fehlt ----------
  function offen(H, a, tag) {
    var aus = [], dazu = function (id, seite, i, grund) { var e = { id: id, seite: seite }; if (i != null) e.person = i; if (grund) e.grund = grund; aus.push(e); };
    if (vermoegen(a)) {
      var v = block(a, 'vm', tag), alt = (a.kiz.vm || {}).stand && !frisch(a.kiz.vm, tag) ? 'veraltet' : '', w = wahl(v.arten, ARTEN, true), d = function (id, g) { dazu(id, 'kizVermoegenMehr', null, g || alt); };
      if (!w) d('vmArten'); else if (!w.length && v.sonst === 'nein') d('vmArten', 'widerspruch'); // „viel Vermögen“, aber gar keines genannt
      if (w && w.indexOf('bargeld') >= 0 && !zeilen(v.bargeld, 3, bargeldGut(a))) d('vmBargeld'); else if (w && w.indexOf('bargeld') >= 0 && belegt(a, v, 'bargeld') && !jn(v.bargeldMehr)) d('vmBargeldMehr');
      if (!jn(v.sonst)) d('vmSonst'); else if (v.sonst === 'ja') { if (!zeilen(v.sonstWas, 3, sonstGut)) d('vmSonstWas'); else if (belegt(a, v, 'sonstWas') && !jn(v.sonstMehr)) d('vmSonstMehr'); }
      if (!jn(v.schenkung)) d('vmSchenkung'); else if (v.schenkung === 'ja') { if (!zeilen(v.schenkungWas, 1, geschenkGut)) d('vmSchenkungWas'); else if (!jn(v.schenkungMehr)) d('vmSchenkungMehr'); }
      if (!jn(v.rente)) d('vmRente'); else if (v.rente === 'ja') { if (!zeilen(v.renteWer, 3, renteGut(a))) d('vmRenteWer'); else if (belegt(a, v, 'renteWer') && !jn(v.renteMehr)) d('vmRenteMehr'); if (!txt(v.renteWas)) d('vmRenteWas'); }
    }
    kinder(H, a, tag).forEach(function (x) {
      var o = block(x.p, 'uh', tag), alt2 = (x.p.kiz.uh || {}).stand && !frisch(x.p.kiz.uh, tag) ? 'veraltet' : '', f = function (id, g) { dazu(id, 'kizUnterhalt', x.i, g || alt2); }, w2 = wahl(o.warum, x.art === 'keiner' ? KEINER : WENIG), s = wahl(o.schritte, SCHRITTE, true), n = A().alter(x.p.geb, tag);
      var vb = vorbilder(H, a, x.i, tag); if (vb.length && o.wie !== 'andere' && vb.indexOf(o.wie) < 0) { f('uhWie'); return; } // zuerst: derselbe andere Elternteil wie bei einem Geschwisterkind?
      if (!w2) f(x.art === 'keiner' ? 'uhWarum' : 'uhWarumWenig'); else { if (w2.indexOf('adresse') >= 0 && !txt(o.adresse)) f('uhAdresse'); if (w2.indexOf('vater') >= 0 && !txt(o.vater)) f('uhVater'); if (w2.indexOf('grund') >= 0 && !txt(o.grund)) f('uhGrund'); }
      if (!s) f('uhSchritte'); else { if (s.indexOf('beistand') >= 0 && !txt(o.jugendamt)) f('uhJugendamt'); s.forEach(function (k) { if (k !== 'anderes' && (o.am || {})[k] !== 'weiss' && !A().datumLage((o.am || {})[k], 'vor', tag)) f(AM[k]); }); if (s.indexOf('anderes') >= 0 && !txt(o.schrittText)) f('uhSchrittText'); }
      if (VORSCHUSS.indexOf(o.vorschuss) < 0) f('uhVorschuss'); else if (o.vorschuss === 'sonst' && !txt(o.vorschussText)) f('uhVorschussText');
      else if (o.vorschuss === 'kein') { if (!Object.prototype.hasOwnProperty.call(KEINGRUND, o.keinGrund || '')) f('uhKeinGrund'); else if (keinStreit(H, a, x.p, o, n)) f('uhKeinGrund', 'widerspruch'); else if (o.keinGrund === 'anders' && !txt(o.vorschussText)) f('uhVorschussText'); }
    });
    return aus;
  }
  var AM = { anwalt: 'uhAmAnwalt', beistand: 'uhAmBeistand', gericht: 'uhAmGericht', zwang: 'uhAmZwang' };
  // Der Grund muss zu den übrigen Angaben passen (Geburtstag, Familienstand, Punkt 2)
  function keinPasst(H, a, p, o, grund, n) { return grund === 'achtzehn' ? n === null || n >= 18 : grund === 'verheiratet' ? !!H.partner(a) && /^(verheiratet|eingetragen)$/.test(H.ich(a).familienstand) : grund === 'solo' ? (o.warum || []).indexOf('solo') >= 0 : true; }
  function keinStreit(H, a, p, o, n) { return !keinPasst(H, a, p, o, o.keinGrund, n); }

  // ---------- Einträge ----------
  function eintraege(H, a, privat, tag, f) {
    var w = H.werkzeug(a, privat, f.vordruck), t = w.t, x = w.x, euro = function (v) { return A().betrag(v); };
    if (f.vordruck === 'KIZ6') {
      if (!vermoegen(a)) return w.aus; var v = block(a, 'vm', tag); t('kopf', H.name(H.ich(a))); t('kgnr', w.nummer(H.ich(a)));
      (wahl(v.arten, ARTEN, true) || []).forEach(function (k) { x('vm_' + k); }); if ((v.arten || []).indexOf('bargeld') >= 0) { var b = zeilen(v.bargeld, 3, bargeldGut(a)); if (b) t('bargeld', b.map(function (z) { return voll(wem(a, z.wem)) + ' ' + euro(z.betrag); }).join('; ')); }
      if (jn(v.rente)) x('rente_' + v.rente); if (v.rente === 'ja') { (zeilen(v.renteWer, 3, renteGut(a)) || []).forEach(function (z, i) { t('r' + (i + 1) + 'name', voll(wem(a, z.wem))); t('r' + (i + 1) + 'jahre', jahre(z.jahre)); }); t('renteWas', v.renteWas); }
      if (jn(v.sonst)) x('sonst_' + v.sonst); if (v.sonst === 'ja') (zeilen(v.sonstWas, 3, sonstGut) || []).forEach(function (z, i) { t('s' + (i + 1) + 'was', z.was); t('s' + (i + 1) + 'wert', euro(z.wert)); });
      if (jn(v.schenkung)) x('schenkung_' + v.schenkung); if (v.schenkung === 'ja') (zeilen(v.schenkungWas, 1, geschenkGut) || []).forEach(function (z) { t('g_an', z.an); t('g_wert', euro(z.wert)); t('g_zweck', z.zweck); t('g_zeit', z.zeit); });
      return w.aus;
    }
    var q = kinder(H, a, tag).filter(function (y) { return y.i === f.person; })[0]; if (!q) return w.aus;
    var p = q.p, o = block(p, 'uh', tag), l = wahl(o.warum, q.art === 'keiner' ? KEINER : WENIG) || [], s = wahl(o.schritte, SCHRITTE, true) || [], v2 = q.art === 'keiner' ? 'k_' : 'w_';
    t('kopf', H.name(H.kindergeldAn(a, p))); t('kgnr', w.nummer(H.kindergeldAn(a, p))); t('name', H.name(p)); t('geb', A().datumLage(p.geb, 'vor', tag));
    l.forEach(function (k) { x(v2 + k); }); if (l.indexOf('adresse') >= 0) t('k_adresseText', o.adresse); if (l.indexOf('vater') >= 0) t('k_vaterText', o.vater); if (l.indexOf('grund') >= 0) t(v2 + 'grundText', o.grund);
    s.forEach(function (k) { x('b_' + k); if (k === 'anderes') t('b_anderesText', o.schrittText); else t('b_' + k + 'Am', (o.am || {})[k] === 'weiss' ? '' : A().datumLage((o.am || {})[k], 'vor', tag)); if (k === 'beistand') t('b_jugendamt', o.jugendamt); });
    if (VORSCHUSS.indexOf(o.vorschuss) < 0 || (o.vorschuss === 'kein' && keinStreit(H, a, p, o, A().alter(p.geb, tag)))) return w.aus;
    x('v_' + o.vorschuss); if (o.vorschuss === 'sonst') t('v_sonstText', o.vorschussText); if (o.vorschuss === 'kein') t('v_keinText', KEINGRUND[o.keinGrund] || (o.keinGrund === 'anders' ? o.vorschussText : '')); return w.aus;
  }

  // ---------- Von Hand ----------
  function hand(H, a, tag, f) {
    var aus = ['unterschrift', 'datum', 'kindergeldnummer'], dazu = function (k) { if (aus.indexOf(k) < 0) aus.push(k); };
    if (f.vordruck === 'KIZ6') { var v = block(a, 'vm', tag); (wahl(v.arten, ARTEN, true) || []).forEach(function (k) { if (k !== 'bargeld') dazu('nachweis:vm_' + k); }); if (v.sonst === 'ja') dazu('nachweis:vm_sonst');
      if ((v.arten || []).indexOf('bargeld') >= 0 && belegt(a, v, 'bargeld') && v.bargeldMehr === 'ja') dazu('bargeldExtrablatt'); [['sonst', 'sonstWas'], ['schenkung', 'schenkungWas'], ['rente', 'renteWer']].forEach(function (z) { if (v[z[0]] === 'ja' && belegt(a, v, z[1]) && v[MEHR[z[1]]] === 'ja') dazu(z[0] + 'Extrablatt'); }); return aus; }
    var q = kinder(H, a, tag).filter(function (y) { return y.i === f.person; })[0]; if (!q) return aus; var o = block(q.p, 'uh', tag), s = wahl(o.schritte, SCHRITTE, true);
    if (H.vomPartner(a, q.p)) { aus[0] = 'unterschriftPartner'; aus[2] = 'kindergeldnummerPartner'; }
    if ((o.warum || []).indexOf('wechsel') >= 0) dazu('nachweis:uhVereinbarung'); if (s && s.length) { dazu('nachweis:uhSchritte'); if (s.some(function (k) { return (o.am || {})[k] === 'weiss'; })) dazu('uhDatum'); } else if (s) dazu('uhNichts'); if (o.vorschuss === 'abgelehnt') dazu('nachweis:uhAblehnung');
    return aus;
  }

  // ---------- Felder (am Seitenbild geprüft am 27.12.2026) ----------
  function kiz6() {
    var P = 'topmostSubform[0].Page', a = P + '1[0].Punkt-1[0].', b = P + '2[0].Punkt-2[0].', c = P + '2[0].Punkt-3[0].', d = P + '2[0].Punkt-4[0].', f = { kopf: P + '1[0].Kopfangaben[0].Name_Vorname_KGB[0]', kgnr: P + '1[0].Kopfangaben[0].KG-Nr[0]', vm_giro: a + 'Giro-Konto[0].Girokonto-ja[0]', vm_spar: a + 'Spar-Konto[0].Sparkonto-ja[0]', vm_bauspar: a + 'Bausparvertrag[0].Bauspar-ja[0]', vm_aktien: a + 'Aktien[0].Aktien-ja[0]',
      vm_leben: a + 'Lebensversicherung[0].Lebensversich-ja[0]', vm_bargeld: a + 'Bargelder[0].Bargeld-ja[0]', bargeld: a + 'Bargelder[0].Bargeld-Betrag[0]', vm_riester: a + 'Altersvorsorge[0].Riester-ja[0]', vm_kfz: a + 'Kfz[0].Auto-ja[0]', vm_immo: a + 'Immobilien[0].Eigenheim-ja[0]',
      rente_ja: b + 'Befreiung-RV[0].RV-befreit-ja[0]', rente_nein: b + 'Befreiung-RV[0].RV-befreit-nein[0]', renteWas: b + 'Alterssicherung[0]', sonst_ja: c + 'sonst-Vermögen[0].sonst-VM-ja[0]', sonst_nein: c + 'sonst-Vermögen[0].sonst-VM-nein[0]',
      schenkung_ja: d + 'Verschenkt[0].Schenkung-ja[0]', schenkung_nein: d + 'Verschenkt[0].Schenkung-nein[0]', g_an: d + 'Empfänger[0]', g_wert: d + 'Wert[0]', g_zweck: d + 'Zweck[0]', g_zeit: d + 'Zeitpunkt[0]' };
    for (var i = 1; i <= 3; i++) { var r = b + 'Tabelle-Pkt-2[0].Zeile' + i + '[0].Zelle', s = c + 'Tabelle-sonst-VM[0].Zeile' + i + '[0].Zelle'; f['r' + i + 'name'] = r + '1[0]'; f['r' + i + 'jahre'] = r + '2[0]'; f['s' + i + 'was'] = s + '1[0]'; f['s' + i + 'wert'] = s + '2[0]'; }
    return f;
  }
  function kiz5c() {
    var a = 'Formular1[0].Seite-1[0].', b = a + 'Punkt-2[0].', c = 'Formular1[0].#subform[1].Punkt-', d = c + '4[0].#area[', e = c + '5[0].';
    return { kopf: a + '#area[0].Name_Vorname_KGB_Kopf[0]', kgnr: a + '#area[0].KG-Nr[0]', name: a + 'Punkt-1[0].Name_Vorname_Kind[0]', geb: a + 'Punkt-1[0].Geburtsdatum[0]', k_leistung: b + 'nicht-leistungsfähig[0]', k_adresse: b + 'Adresse-unbekannt[0]', k_adresseText: b + 'Textfeld-Adresse[0]', k_vater: b + 'Vaterschaft[0]', k_vaterText: b + 'Textfeld-Vaterschaft[0]',
      k_wechsel: b + 'private-Vereinbarung[0]', k_solo: b + 'Solomutterschaft[0]', k_grund: b + '#area[7].sonstige-Gründe[0]', k_grundText: b + '#area[7].Textfeld-sonst-Gründe[0]', w_leistung: c + '3[0].nicht-leistbar[0]', w_grund: c + '3[0].mangelnde-Bereitschaft[0]', w_grundText: c + '3[0].Textfeld-Erläuterung[0]',
      b_anwalt: d + '2].UH-über-RA[0]', b_anwaltAm: d + '2].Datum-4\\.1[0]', b_beistand: d + '3].Jugendamt[0]', b_jugendamt: d + '3].Jugendamt-in[0]', b_beistandAm: d + '3].Datum-4\\.2[0]', b_gericht: d + '4].Familiengericht[0]', b_gerichtAm: d + '4].Datum-4\\.3[0]', b_zwang: d + '5].Zwangsvollstreckung[0]', b_zwangAm: d + '5].Datum-4\\.4[0]', b_anderes: d + '6].Sonstiges[0]', b_anderesText: d + '6].Sonstiges-Erläuterungen[0]',
      v_abgelehnt: e + 'Antrag-abgelehnt[0]', v_offen: e + 'noch-nicht-entschieden[0]', v_kein: e + 'kein-Antrag-gestellt[0]', v_keinText: e + 'Erläuterung-kein-Antrag[0]', v_sonst: e + '#area[8].sonst-Gründe[0]', v_sonstText: e + '#area[8].Erläuterung-sonst-Gründe[0]' };
  }
  var FASSUNGEN = [
    { id: 'KIZ5C-2026-02', xfa: true, art: 'KIZ5C', name: 'Anlage zu Unterhalt und Unterhaltsvorschuss (KiZ 5c)', stand: 'Februar 2026', pruef: [[34, '1fcaac08231cf8']], felder: kiz5c() },
    { id: 'KIZ6-2024-09', xfa: true, art: 'KIZ6', name: 'Anlage zum erheblichen Vermögen (KiZ 6)', stand: 'September 2024', pruef: [[36, '1a66fe362274c8']], felder: kiz6() }
  ];
  return { FASSUNGEN: FASSUNGEN, ARTEN: ARTEN, KEINER: KEINER, WENIG: WENIG, SCHRITTE: SCHRITTE, VORSCHUSS: VORSCHUSS, KEINGRUND: KEINGRUND, AM: AM, frisch: frisch, gilt: gilt, block: block, setz: setz, keinPasst: keinPasst, unterhalt: unterhalt, vorbilder: vorbilder, formulare: formulare, offen: offen, eintraege: eintraege, hand: hand };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = KizWeitere;
