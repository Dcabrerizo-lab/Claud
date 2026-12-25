// Elterngeld aus der Haushaltsakte (Auftrag David 25.12.2026). Reiner Rechenteil, ohne Oberfläche.
// Vordruck: „Bundeseinheitlicher Antrag auf Elterngeld für Geburten ab dem 01.04.2025“ (Antragsversion April 2025, 23 Seiten + Anlagen), Fassung des Landkreises Zwickau (SN), gelesen am 25.12.2026.
// Bayern und Baden-Württemberg haben eigene Vordrucke ohne ausfüllbare Hauptseiten (Bayern 01/2025 nennt dazu noch die alte Einkommensgrenze) → datenblatt(). Unbekannte Datei → fuellen() lehnt ab, dann ebenfalls datenblatt().
// Grundsätze wie src/akte.js: nie raten, offene Frage nie „nein“, nie Unterschrift, ihr Ort und Datum, nie Einwilligung (Datenabruf bei der Krankenkasse). Spalte A = antragstellende Person, B = anderer Elternteil.
// Angaben für den Antrag in a.eg: stand, kind (Kennung der Person in der Akte), mehrlinge (Zahl), frueh, errechnet, behinderung ja|nein, allein [getrennt, unmoeglich, gefaehrdung] oder ['nein'],
//   entlastung ja|nein (Steuerklasse II oder sonst Anspruch auf den Entlastungsbetrag, nur bei getrennt), mutter A|B|andere (wer ist die leibliche Mutter, nur bei Mutterschaftsleistungen; andere = klären),
//   anderer haushalt|aussen|unbekannt (immer gefragt), aussen { vor, nach, geb, familienstand, str, nr, plz, ort, eg }, wer beide|spaeter|schon|ich, kindBei ich|anderer|eigene, kindStr, kindNr, kindPlz, kindOrt,
//   gesamt unterFest|ueberFest|ueberVoraus|unterVoraus (zu versteuerndes Einkommen im Jahr vor der Geburt, Grenze 175.000 Euro), aufgenommen (Adoption),
//   mutterschaft [{ art: kasse|arbeitgeber|beamtin|tagegeld|ausland, von, bis }], mutterschaftKeine
// Je Elternteil in p.eg: inD geburt|seit|ausland, seit, ehe ja|nein (mit dem anderen Elternteil verheiratet oder verpartnert), staatArbeit (Staat) oder arbeitAusland nein, nato, diplomat ja|nein, kv pflicht|freiwillig|familie|privat|heilfuersorge|keine, vnr, kasseOrt,
//   betreut ja|nein, kindIst leiblich|adoptiv|ehegatte|verwandt, verwandt (Text), mindest ja|nein, max32 ja (Mindestbetrag heißt im Vordruck auch: höchstens 32 Stunden Arbeit pro Woche), gewinn nein|steuerfrei|ja, vorher [lohn, mini, midi, ausbildung, dienst, gewerbe, selbst, land] oder ['keine'], ausklammern [diesesKind, aelteresKind, egAelteres, egFrueh, krank, dienst] oder ['keine'],
//   abgaben [kirche, kvpv, rv, alv] oder ['keine'], ersatz, ersatzNach [alg, kranken, tagegeld, rente, elterngeld, andere, buergergeld, ausland, zwischenstaatlich] oder ['keine'], ersatzRente, ersatzAndere, nachRente, nachAndere,
//   monate { basis: [1, 2], plus: [], bonus: [] }, elternzeit [{ von, bis }], elternzeitKeine, neben [lohn, gewinn] oder ['keine'], ausbildung, urlaub ja|nein, urlaubTage, urlaubVon, urlaubBis, urlaubStunden, konto eigen|anderer|dritte
// Je weiterem Kind in p.eg: gdb20, adoptiert ja|nein, aufgenommen (Datum), leiblichA, leiblichB ja|nein
var ElterngeldAntrag = (function () {
  'use strict';
  /* global Akte, Gleich, PersonenStand, WohngeldAntrag */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; }, W = function () { return typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : node ? require('./wohngeld-antrag.js') : null; };
  var PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; };
  var GL = function () { return typeof Gleich !== 'undefined' ? Gleich : node ? require('./gleich.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; };
  var AB = '2025-04-01', EIGENE = ['BY', 'BW']; // Länder mit eigenem Vordruck
  var iso = function (d) { return d ? d.split('.').reverse().join('-') : ''; };
  // Mehrfachauswahl: null = offen, [] = ausdrücklich nichts davon
  function wahl(l, erlaubt, nichts) { if (!Array.isArray(l)) return null; var x = erlaubt.filter(function (k) { return l.indexOf(k) >= 0; }); return x.length ? x : l.indexOf(nichts || 'keine') >= 0 ? [] : null; }
  var KV = ['pflicht', 'freiwillig', 'familie', 'privat', 'heilfuersorge', 'keine'], KIND = ['leiblich', 'adoptiv', 'ehegatte', 'verwandt'], ALLEIN = ['getrennt', 'unmoeglich', 'gefaehrdung'], WER = ['beide', 'spaeter', 'schon', 'ich'], GESAMT = ['unterFest', 'ueberFest', 'ueberVoraus', 'unterVoraus'];
  var VORHER = ['lohn', 'mini', 'midi', 'ausbildung', 'dienst', 'gewerbe', 'selbst', 'land'], GEWINN = ['gewerbe', 'selbst', 'land'], KLAMMER = ['diesesKind', 'aelteresKind', 'egAelteres', 'egFrueh', 'krank', 'dienst'], ABGABEN = ['kirche', 'kvpv', 'rv', 'alv'], ERSATZ = ['alg', 'kranken', 'tagegeld', 'rente', 'elterngeld', 'andere', 'buergergeld'], NACH = ERSATZ.concat('ausland', 'zwischenstaatlich'), MUTTER = ['kasse', 'arbeitgeber', 'beamtin', 'tagegeld', 'ausland'];

  // STAND: Fast alles hier beschreibt die Lage jetzt oder bald. Es gilt im Kalendermonat der Bestätigung; danach eine Frage „noch aktuell?“, bis dahin nichts davon eintragen
  function frisch(stand, tag) { var a = String(stand || ''), b = String(tag || ''); return /^\d{4}-\d{2}-\d{2}$/.test(a) && /^\d{4}-\d{2}-\d{2}$/.test(b) && a <= b && a.slice(0, 7) === b.slice(0, 7); }
  function bestaetige(a, tag) { (a.eg = a.eg || {}).stand = tag; }
  function aktuell(a, tag) {
    if (frisch((a.eg || {}).stand, tag)) return a; var b = JSON.parse(JSON.stringify(a)), e = b.eg || {}; b.eg = {}; ['stand', 'kind', 'mehrlinge', 'frueh', 'errechnet', 'aufgenommen'].forEach(function (k) { if (e[k] !== undefined) b.eg[k] = e[k]; });
    (b.personen || []).forEach(function (p) { delete p.eg; }); return b;
  }

  // ---------- Zu wem gehören die Antworten? ----------
  // Anderes Kind: Alles zur Geburt, zu den Monaten und zu den Eltern dieses Kindes gilt nicht mehr, bei beiden Eltern. Bleiben: Angaben, die nur die Person selbst betreffen
  var EIGEN = ['inD', 'seit', 'staatArbeit', 'arbeitAusland', 'nato', 'diplomat', 'kv', 'vnr', 'kasseOrt', 'kasseOrtFuer'];
  function kindWeg(a) { var e = a.eg || {}; a.eg = {}; ['stand', 'kind'].forEach(function (k) { if (e[k] !== undefined) a.eg[k] = e[k]; }); (a.personen || []).forEach(function (p, i) { if (!p.eg) return; if (p.rolle === 'kind') { delete p.eg.leiblichB; return; } var g = p.eg; p.eg = {}; if (!i || p.rolle === 'partner') EIGEN.forEach(function (k) { if (g[k] !== undefined) p.eg[k] = g[k]; }); }); }
  // Der andere Elternteil ist jemand anderes (oder wohnt jetzt woanders)
  function elternteilWeg(a) { var e = a.eg || {}, ich = (a.personen || [])[0] || {}; ['wer', 'allein', 'entlastung', 'gesamt'].forEach(function (k) { delete e[k]; }); if (e.mutter !== 'A') delete e.mutter; if (e.kindBei === 'anderer') delete e.kindBei; if (ich.eg) delete ich.eg.ehe; (a.personen || []).forEach(function (p) { if (p.eg) delete p.eg.leiblichB; }); }
  var BEREICHE = function () { return [{ bereich: 'eg', zusatz: function (a) { var e = a.eg || {}; return { aussen: e.anderer === 'aussen' ? e.aussen : null }; }, weg: function (a, w) {
    var e = a.eg || {}; (a.personen || []).forEach(function (p) { if (w.karten.indexOf(p.id) >= 0) delete p.eg; }); if (e.kind && w.karten.indexOf(e.kind) >= 0) { kindWeg(a); return; }
    if (w.partner && e.anderer === 'haushalt') { delete e.anderer; elternteilWeg(a); }
    if (w.karten.indexOf('aussen') >= 0) { e.aussen = { vor: e.aussen.vor, nach: e.aussen.nach, geb: e.aussen.geb }; elternteilWeg(a); }
  } }]; };
  function anderesKind(a) { var e = a.eg || {}; return !!e.kindFuer && !!e.kind && e.kindFuer !== e.kind; }
  function kindStempel(a) { if (anderesKind(a)) kindWeg(a); if ((a.eg || {}).kind) a.eg.kindFuer = a.eg.kind; return a; }
  function kindWaehlen(a, id) { var e = a.eg = a.eg || {}; if (e.kind) e.kindFuer = e.kind; e.kind = id; return kindStempel(a); }
  // Einkommen, Abgaben und Leistungen vor der Geburt gelten für den Zeitraum, nach dem gefragt wurde. Er hängt an den Gründen in ausklammern und daran, ob es Gewinneinkünfte gab. zeitFuer { Frage: Zeitraum }
  function zeitraumVor(g) { return (Array.isArray(g.ausklammern) ? g.ausklammern.filter(function (x) { return x !== 'keine'; }).sort().join() : '') + '|' + (g.gewinn === 'ja' ? 'jahr' : 'monate'); }
  function zeitAlt(g) { return g ? ['vorher', 'abgaben', 'ersatz'].filter(function (k) { return g[k] !== undefined && (g.zeitFuer || {})[k] !== undefined && g.zeitFuer[k] !== zeitraumVor(g); }) : []; }
  function eltern2(a) { return [((a.personen || [])[0] || {}).eg, (partner(a) || {}).eg, ((a.eg || {}).aussen || {}).eg].filter(Boolean); }
  function zeitWeg(a) { eltern2(a).forEach(function (g) { zeitAlt(g).forEach(function (k) { (g.alt = g.alt || {})[k] = true; delete g[k]; }); }); return a; }
  function aufraeumen(a) { return zeitWeg(kindStempel(PS().aufraeumen(a, BEREICHE()))); }
  function passend(a) { a = PS().passend(a, BEREICHE()); if (anderesKind(a)) a = kindStempel(PS().kopie(a)); return eltern2(a).some(function (g) { return zeitAlt(g).length; }) ? zeitWeg(PS().kopie(a)) : a; }
  // Ort der Krankenkasse gilt nur für die Kasse, für die er angegeben wurde. Die Versichertennummer (Buchstabe und 9 Ziffern) bleibt beim Wechsel gleich (§ 290 SGB V)
  function kasseOrt(p) { var g = (p || {}).eg || {}; return g.kasseOrtFuer && txt(p.kasse) && !GL().name(g.kasseOrtFuer, p.kasse) ? '' : txt(g.kasseOrt); }
  // Kind im Ausland: jede Postleitzahl, dann mit Land
  function kindAdr(e) { var l = PS().fremd(e.kindLand); return txt(e.kindStr) && txt(e.kindNr) && (A().plz(e.kindPlz) || (l && txt(e.kindPlz))) && txt(e.kindOrt) ? { str: txt(e.kindStr), nr: PS().hausNr(e.kindNr), plz: txt(e.kindPlz), ort: txt(e.kindOrt) + (l ? ', ' + l : '') } : null; }

  function haus(a) { var p = (a.personen || [])[0] || {}; return (p.jn || {}).keinWohnsitz !== 'ja' ? adr(p) : null; }
  function adr(p) { return txt(p.str) && txt(p.nr) && A().plz(p.plz) && txt(p.ort) ? { str: txt(p.str), nr: PS().hausNr(p.nr), plz: A().plz(p.plz), ort: txt(p.ort) } : null; }
  function kindVon(a) { var id = (a.eg || {}).kind; return (a.personen || []).filter(function (p, i) { return i && id && p.id === id; })[0] || null; }
  function partner(a) { return (a.personen || []).filter(function (p, i) { return i && p.rolle === 'partner'; })[0] || null; }
  function andere(a) { var e = a.eg || {}; return e.anderer === 'haushalt' ? partner(a) : e.anderer === 'aussen' ? e.aussen || {} : null; }
  // 2.a „getrennt“ hat zwei Teile: getrennte Wohnungen UND Steuerklasse II oder Anspruch auf den Entlastungsbetrag. Beides muss gesagt sein; mit einer Partnerin oder einem Partner im Haushalt passt es nicht → Widerspruch, kein Kreuz
  function allein(a) { var e = a.eg || {}, l = wahl(e.allein, ALLEIN, 'nein'); return l && (partner(a) || e.anderer === 'haushalt' || e.entlastung !== 'ja') ? l.filter(function (k) { return k !== 'getrennt'; }) : l; }
  function brauchtB(a) { var l = allein(a); return !(l && l.length); } // Mit einem Kreuz in 2.a sind keine Angaben zum anderen Elternteil nötig
  function zaehlt(a, p) { var k = kindVon(a); return !(k && p.rolle === 'kind' && +(a.eg || {}).mehrlinge > 1 && A().datum(p.geb) === A().datum(k.geb)); } // Mehrlinge sind keine „weiteren“ Kinder
  function weitere(a) { var k = kindVon(a), pa = partner(a); return (a.personen || []).filter(function (p, i) { return i && p !== k && p !== pa && zaehlt(a, p); }); }
  // Gleiches Geburtsdatum wie das Kind, aber weniger Mehrlinge angegeben → Widerspruch
  function gleichAlt(a) { var k = kindVon(a); return !k || !A().datum(k.geb) ? 0 : (a.personen || []).filter(function (p) { return p.rolle === 'kind' && A().datum(p.geb) === A().datum(k.geb); }).length; }
  function mehrlingeOk(a) { return gleichAlt(a) <= +((a.eg || {}).mehrlinge || 1); }
  // Alles rechnet ab der Geburt, bei Adoption ab der Aufnahme in den Haushalt (§ 4 Abs. 1 BEEG). '' = Aufnahmetag fehlt
  function arten(a) { var b = andere(a); return [((a.personen || [])[0] || {}).eg, b && brauchtB(a) ? b.eg : null].map(function (g) { return (g || {}).kindIst || ''; }).filter(Boolean); }
  // Aufnahme zur Adoption: nie vor der Geburt (Tippfehler oder falsches Kind) → gilt als nicht angegeben, fehlende() meldet den Widerspruch
  function vorGeburt(p, v) { var g = iso(A().datum((p || {}).geb)), d = iso(A().datum(v)); return !!g && !!d && d < g; }
  function aufnahme(p, v, tag) { return vorGeburt(p, v) ? '' : A().datumLage(v, 'vor', tag); }
  function stichtag(a) { var k = kindVon(a), l = arten(a), auf = aufnahme(k, (a.eg || {}).aufgenommen); return l.indexOf('adoptiv') >= 0 ? auf : !l.length && auf ? auf : k ? A().datum(k.geb) : ''; }
  // 4.a: weitere Kinder unter 18 im Haushalt; null, wenn ein Alter fehlt oder die Zahl der Mehrlinge nicht passt
  function anzahl(a, tag) { var n = 0, offen = !mehrlingeOk(a); weitere(a).forEach(function (p) { var x = A().alter(p.geb, tag); if (x === null) offen = true; else if (x < 18) n++; }); return offen ? null : n; }
  // 4.b, § 2a BEEG: nur Kinder, die eine Bedingung erfüllen (unter 3; mindestens zwei unter 6; mit Behinderung unter 14), jüngste zuerst. Alter am Stichtag, damit niemand zu früh wegfällt. Angenommene Kinder unter 14: Zeit seit der Aufnahme statt Alter
  function bonusAlter(p, am) { var g = p.eg || {}, x = A().alter(p.geb, am); if (x === null || g.adoptiert !== 'ja' || x >= 14 || !aufnahme(p, g.aufgenommen)) return x; var y = A().alter(g.aufgenommen, am); return y === null ? 0 : y; }
  function geschwister(a) {
    var am = iso(stichtag(a)); if (!am || !mehrlingeOk(a)) return []; var l = weitere(a).filter(function (p) { return p.rolle === 'kind' && A().alter(p.geb, am) !== null; }).map(function (p) { return { p: p, x: bonusAlter(p, am), echt: A().alter(p.geb, am) }; }), zwei = l.filter(function (y) { return y.x < 6; }).length > 1;
    return l.filter(function (y) { return y.x < 3 || (zwei && y.x < 6) || (y.echt < 14 && (y.p.eg || {}).gdb20 === 'ja'); }).sort(function (y, z) { return iso(A().datum(z.p.geb)) < iso(A().datum(y.p.geb)) ? -1 : 1; }).map(function (y) { return y.p; });
  }
  function monate(g) { var m = g.monate || {}, r = {}; ['basis', 'plus', 'bonus'].forEach(function (k) { r[k] = (Array.isArray(m[k]) ? m[k] : []).filter(function (n) { return n >= 1 && n <= 32 && n === Math.floor(n); }); }); return r; }
  function ungueltig(g) { var m = g.monate || {}, r = monate(g); return ['basis', 'plus', 'bonus'].some(function (k) { return Array.isArray(m[k]) && m[k].length > r[k].length; }); } // Monate, die es im Vordruck nicht gibt: melden, nie still weglassen

  // ---------- Monate prüfen (§§ 4, 4b, 4c, 7 BEEG, gelesen am 25.12.2026) ----------
  // Erster Tag des n-ten Lebensmonats (jjjj-mm-tt), §§ 187 Abs. 2, 188 Abs. 2 und 3 BGB (für die Fable-Rechtsprüfung vorgemerkt): Der Geburtstag zählt mit, ein Monat endet mit dem Tag vor
  // demselben Kalendertag, gibt es diesen Tag nicht, mit dem Monatsletzten. Ebenso Richtlinien zum BEEG, Ziffer 4.1.2 (bmbfsfj.bund.de, richtlinien-zum-beeg-data.pdf, S. 203). Geburt am 31.10. → Monat 1 bis 30.11., Monat 2 ab 01.12.; Geburt am 30.01. → Monat 1 bis 28.02.
  function lebensmonatBeginn(st, n) { var t = iso(A().datum(st)).split('-'), letzter; if (t.length < 3) return ''; letzter = new Date(Date.UTC(+t[0], +t[1] - 1 + n, 0)).getUTCDate(); return new Date(Date.UTC(+t[0], +t[1] - 2 + n, Math.min(+t[2], letzter + 1))).toISOString().slice(0, 10); }
  // Lebensmonat, in dem ein Tag liegt (1 = ab dem Stichtag); 0 = davor
  function lebensmonat(st, tagIso) { var s = iso(A().datum(st)), n; if (!s || !tagIso || tagIso < s) return 0; n = Math.max(0, (+tagIso.slice(0, 4) - +s.slice(0, 4)) * 12 + (+tagIso.slice(5, 7) - +s.slice(5, 7)) - 1); while (lebensmonatBeginn(st, n + 1) <= tagIso) n++; return n; }
  // Früh geboren, volle Wochen vor dem errechneten Termin → Monatsbeträge Basiselterngeld (Abs. 5): ab 6 Wochen 13, ab 8: 14, ab 12: 15, ab 16: 16. Sonst 12. null = „früh“ gesagt, aber weniger als 6 Wochen
  function stufe(a) { var e = a.eg || {}, k = kindVon(a); if (e.frueh !== 'ja') return 12; if (!k || !A().datum(k.geb) || !A().datum(e.errechnet)) return null; var t = Math.round((Date.parse(iso(A().datum(e.errechnet))) - Date.parse(iso(A().datum(k.geb)))) / 864e5); return t >= 112 ? 16 : t >= 84 ? 15 : t >= 56 ? 14 : t >= 42 ? 13 : null; }
  function folge(l) { var x = l.slice().sort(function (y, z) { return y - z; }); return x.every(function (n, i) { return !i || n === x[i - 1] + 1; }); }
  // → { verstoss: [{ wer, grund }], hinweise: [Kürzel] }. Bei einem Verstoß trägt SoLo keine Monate ein. grund 'klaeren' = Rechtslage im Einzelfall nicht sicher: „bitte bei der Elterngeldstelle klären“, hält nie auf (weiter: true)
  function mutterMonate(e, st) { var mm = []; mutter(e).forEach(function (y) { var z = zeitraum(y, 'von', 'bis'); if (!z) return; for (var n = Math.max(1, lebensmonat(st, iso(z[0]))); n <= Math.min(32, lebensmonat(st, iso(z[1]))); n++) if (mm.indexOf(n) < 0) mm.push(n); }); return mm; }
  // [1, 2, 3, 5] → „1-3,5“
  function spanne(l) { var x = l.slice().sort(function (y, z) { return y - z; }).filter(function (n, i, y) { return !i || n !== y[i - 1]; }), t = []; x.forEach(function (n) { var z = t[t.length - 1]; if (z && z[1] === n - 1) z[1] = n; else t.push([n, n]); }); return t.map(function (z) { return z[0] === z[1] ? String(z[0]) : z[0] + '-' + z[1]; }).join(','); }
  function pruefeMonate(a, tag) {
    var e = a.eg || {}, v = [], h = [], beide = e.wer === 'beide', b = beide && brauchtB(a) ? andere(a) : null, solo = (allein(a) || []).length > 0, offenB = e.wer === 'spaeter' || e.wer === 'schon', S = stufe(a), st = stichtag(a), T = {}, dazu = function (wer, grund) { if (!v.some(function (x) { return x.wer === wer && x.grund === grund; })) v.push({ wer: wer, grund: grund }); }, hin = function (k) { if (h.indexOf(k) < 0) h.push(k); };
    T.A = monate(((a.personen || [])[0] || {}).eg || {}); if (b) T.B = monate(b.eg || {}); var wer = Object.keys(T);
    wer.forEach(function (w) { var gw = ((w === 'A' ? (a.personen || [])[0] : b) || {}).eg || {}; if (((gw.monate || {}).verdreht || []).length) dazu(w, 'bisVorVon'); else if (ungueltig(gw)) dazu(w, 'monatUngueltig'); else if (!T[w].basis.concat(T[w].plus, T[w].bonus).length) dazu(w, ''); }); if (v.length) return { verstoss: v, hinweise: h };
    if (!st || !S || WER.indexOf(e.wer) < 0) { dazu('A', 'angabenFehlen'); return { verstoss: v, hinweise: h }; } // Stichtag, Frühgeburt oder „Wer beantragt?“ offen
    var ein = function (x, y) { return x.filter(function (n) { return y.indexOf(n) >= 0; }); }, wert = function (m) { return m.basis.length + m.plus.length / 2; }, ende = S + 2, k = kindVon(a) || {}, ausnahme = +e.mehrlinge > 1 || e.frueh === 'ja' || e.behinderung === 'ja' || geschwister(a).some(function (p) { return (p.eg || {}).gdb20 === 'ja'; });
    if (arten(a).indexOf('adoptiv') >= 0) { if (arten(a).some(function (y) { return y !== 'adoptiv'; }) && st !== A().datum(k.geb)) dazu('A', 'klaeren'); if (A().alter(k.geb, iso(st)) >= 8) dazu('A', 'alter8'); } // Stiefkind-Adoption: ab Geburt oder ab Aufnahme? Sind beide Tage gleich, ist es egal. Anspruch endet mit dem 8. Geburtstag
    // Mengen und gleichzeitiger Bezug: eigene Funktion, weil Mutterschaftsmonate unten noch einmal mitgerechnet werden
    var mengen = function (M, melde) {
      Object.keys(M).forEach(function (w) { if (wert(M[w]) > (solo ? S + 2 : S)) melde(w, M[w].plus.length ? 'mengePlus' : 'basisJe'); });
      if (!M.B) return; if (wert(M.A) + wert(M.B) > S + 2) { melde('A', 'gemeinsam'); melde('B', 'gemeinsam'); }
      var g = ein(M.A.basis, M.B.basis); if (!ausnahme && (g.length > 1 || g.some(function (n) { return n > 12; }))) { melde('A', 'gleichzeitig'); melde('B', 'gleichzeitig'); }
    };
    var mm = mutterMonate(e, st), jetzt = lebensmonat(st, tag), zuSpaet = [];
    wer.forEach(function (w) {
      var m = T[w], alle = m.basis.concat(m.plus, m.bonus), o = m.bonus; if (alle.some(function (n, i) { return alle.indexOf(n) !== i; })) dazu(w, 'doppelt'); if (m.basis.some(function (n) { return n > ende; })) dazu(w, 'basisZuSpaet');
      if (m.basis.length + m.plus.length < 2) dazu(w, w === e.mutter && mm.some(function (n) { return alle.indexOf(n) < 0; }) && m.basis.concat(mm.filter(function (n) { return m.basis.indexOf(n) < 0; })).length + m.plus.length >= 2 ? 'mutterschaftAnkreuzen' : o.length >= 2 ? 'klaeren' : 'mindestens2'); // zählt der Partnerschaftsbonus für den Mindestbezug? nicht sicher
      if (!o.length) return; if (o.length < 2 || o.length > 4) dazu(w, 'bonusAnzahl'); if (!folge(o)) dazu(w, 'bonusFolge'); if (e.wer === 'ich' && !solo) dazu(w, 'bonusAllein'); if (offenB) hin('monateAbstimmen');
    });
    if (b && (ein(T.A.bonus, T.B.bonus).length !== T.A.bonus.length || T.A.bonus.length !== T.B.bonus.length)) { dazu('A', 'bonusGleichzeitig'); dazu('B', 'bonusGleichzeitig'); }
    mengen(T, dazu);
    // Nach dem letzten möglichen Basismonat ohne Lücke: jeden Monat mindestens ein Elternteil
    var spaet = []; wer.forEach(function (w) { T[w].plus.concat(T[w].bonus).forEach(function (n) { if (n > ende && spaet.indexOf(n) < 0) spaet.push(n); }); });
    if (spaet.length && (Math.min.apply(null, spaet) !== ende + 1 || !folge(spaet))) { if (offenB) hin('monateAbstimmen'); else wer.forEach(function (w) { if (T[w].plus.concat(T[w].bonus).some(function (n) { return n > ende; })) dazu(w, 'luecke'); }); }
    // Monate mit Mutterschaftsleistungen gelten bei der Mutter als Basiselterngeld (Abs. 4)
    if (mm.length && (e.mutter === 'A' || e.mutter === 'B')) {
      var x = T[e.mutter]; if (x && ein(x.plus.concat(x.bonus), mm).length) dazu(e.mutter, 'mutterschaft');
      if (x && ein(x.basis, mm).length < mm.length) hin('mutterschaftMonate');
      if (!v.length && !(solo && e.mutter === 'B')) { var M = { A: T.A, B: T.B }, alt = x || { basis: [], plus: [], bonus: [] }; M[e.mutter] = { basis: alt.basis.concat(mm.filter(function (n) { return alt.basis.indexOf(n) < 0; })), plus: alt.plus, bonus: alt.bonus }; if (!M.B) delete M.B; mengen(M, function (w) { dazu(T[w] ? w : 'A', 'klaeren'); }); }
    }
    // § 7 Abs. 1: nur die letzten drei Lebensmonate vor dem Monat des Antrags. Frühere gewählte Monate nennen; bleiben weniger als zwei zahlbare, ist es eine echte Rückfrage
    var spaetJe = {}; wer.forEach(function (w) { var l = T[w].basis.concat(T[w].plus, T[w].bonus), alt = l.filter(function (n) { return n < jetzt - 3; }); if (!alt.length) return; spaetJe[w] = spanne(alt); zuSpaet = zuSpaet.concat(alt); if (l.length - alt.length < 2) dazu(w, 'rueckwirkung'); }); if (zuSpaet.length) hin('rueckwirkung:' + spanne(zuSpaet));
    if (wer.reduce(function (n, w) { return n + wert(T[w]); }, 0) > S) hin('einkommenMindern'); // die zwei Partnermonate gibt es nur, wenn ein Elternteil in zwei Monaten weniger verdient (§ 4 Abs. 3, § 4c Abs. 1)
    return { verstoss: v, hinweise: h, rueckwirkung: spaetJe };
  }
  function verdreht(o, von, bis) { var v = A().datum(o[von]), b = A().datum(o[bis]); return !!v && !!b && iso(v) > iso(b); }
  function zeitraum(o, von, bis) { var v = A().datum(o[von]), b = A().datum(o[bis]); return v && b && iso(v) <= iso(b) ? [v, b] : null; }
  function stunden(g) { return /^\d{1,2}(,\d{1,2})?$/.test(txt(g.urlaubStunden)) ? txt(g.urlaubStunden) : ''; } // auch 38,5; ins Feld passen nur drei Zeichen, sonst von Hand
  function ezeit(g) { return (Array.isArray(g.elternzeit) ? g.elternzeit : []).filter(function (z) { return txt(z.von) || txt(z.bis); }); }
  function mutter(e) { return (Array.isArray(e.mutterschaft) ? e.mutterschaft : []).filter(function (m) { return MUTTER.indexOf(m.art) >= 0; }); }
  function passtVordruck(a) { var g = iso(stichtag(a)); return !g || g >= AB; } // gilt auch für Kinder, die ab dann zur Adoption aufgenommen wurden (§ 28 BEEG stellt auf Geburt oder Aufnahme ab)
  function formulare(a, land) { a = passend(a); return [{ vordruck: EIGENE.indexOf(land) >= 0 || !passtVordruck(a) ? 'EG-DB' : 'EG-BUND' }]; }

  // ---------- Was noch fehlt: [{ id, seite, wer?: 'A'|'B', person?, grund?, monate?, weiter? }]; weiter: true = nur Hinweis, die Oberfläche darf nicht aufhalten ----------
  // Gewinneinkünfte: Antwort 6.a und Auswahl 7.a müssen zusammenpassen, in beide Richtungen
  function gewinnOk(g, v) { var da = v.some(function (q) { return GEWINN.indexOf(q) >= 0; }); return !g.gewinn || (g.gewinn === 'nein') === !da; }
  function fehlende(a, tag) {
    a = passend(a);
    var aus = [], K = A(), e = a.eg || {}, ich = (a.personen || [])[0] || {}, k = kindVon(a), dazu = function (id, seite, mehr) { var x = { id: id, seite: seite }; Object.keys(mehr || {}).forEach(function (y) { x[y] = mehr[y]; }); aus.push(x); };
    if (!frisch(e.stand, tag)) dazu('stand', 'egStart', e.stand ? { grund: 'veraltet' } : null);
    if (!k) dazu('kind', 'egKind'); else { var i = a.personen.indexOf(k); ['vor', 'nach'].forEach(function (f) { if (!txt(k[f])) dazu(f, 'person', { person: i }); }); if (!K.datumLage(k.geb, 'vor', tag)) dazu('geb', 'person', K.datum(k.geb) ? { person: i, grund: 'ungeboren' } : { person: i }); } // Antrag erst nach der Geburt: Geburtsurkunde nötig
    if (!/^[1-9]$/.test(txt(e.mehrlinge))) dazu('mehrlinge', 'egKind'); ['frueh', 'behinderung'].forEach(function (f) { if (!jn(e[f])) dazu(f, 'egKind'); }); if (e.frueh === 'ja' && !K.datum(e.errechnet)) dazu('errechnet', 'egKind'); else if (e.frueh === 'ja' && k && K.datum(k.geb) && !stufe(a)) dazu('frueh', 'egKind', { grund: 'widerspruch' }); if (/^[1-9]$/.test(txt(e.mehrlinge)) && !mehrlingeOk(a)) dazu('mehrlinge', 'egKind', { grund: 'widerspruch' });
    if (!wahl(e.allein, ALLEIN, 'nein')) dazu('allein', 'egEltern'); else if (e.allein.indexOf('getrennt') >= 0) { if (partner(a) || e.anderer === 'haushalt' || e.entlastung === 'nein') dazu('allein', 'egEltern', { grund: 'widerspruch' }); else if (!jn(e.entlastung)) dazu('entlastung', 'egEltern'); }
    if (['haushalt', 'aussen', 'unbekannt'].indexOf(e.anderer) < 0) dazu('anderer', 'egEltern'); if (e.anderer === 'haushalt' && !partner(a)) dazu('anderer', 'egEltern', { grund: 'widerspruch' });
    if (WER.indexOf(e.wer) < 0) dazu('wer', 'egEltern'); else if (e.wer === 'beide' && (!brauchtB(a) || !andere(a))) dazu('wer', 'egEltern', { grund: 'widerspruch' });
    if (['ich', 'anderer', 'eigene'].indexOf(e.kindBei) < 0) dazu('kindBei', 'egEltern'); else if (e.kindBei === 'eigene' && !kindAdr(e)) dazu('kindAnschrift', 'egEltern'); if (passtVordruck(a) && GESAMT.indexOf(e.gesamt) < 0) dazu('gesamt', 'egEltern'); // davor galt eine andere Einkommensgrenze als 175.000 Euro → vonHand
    [['A', ich], ['B', andere(a)]].forEach(function (z) {
      var p = z[1], w = { wer: z[0] }; if (!p || (z[0] === 'B' && !brauchtB(a))) return; var g = p.eg || {}, voll = z[0] === 'A' || e.wer === 'beide', f = function (id, ok, seite, grund) { if (!ok) dazu(id, seite || 'egPerson', grund ? { wer: w.wer, grund: grund } : w); };
      f('vor', txt(p.vor), 'person'); f('nach', txt(p.nach), 'person'); f('geb', K.datumLage(p.geb, 'vor', tag) || (!voll && g.gebWeiss === true && !K.datum(p.geb)), 'person'); f('familienstand', K.FAM.indexOf(p.familienstand) >= 0 || (!voll && g.famWeiss === true), 'familie');
      if (z[0] === 'A' && /^(verheiratet|eingetragen)$/.test(p.familienstand)) { var an2 = andere(a); f('ehe', ehe(a)); if (ehe(a) === 'ja' && an2 && an2.familienstand && an2.familienstand !== p.familienstand) f('ehe', false, null, 'widerspruch'); }
      f('inD', ['geburt', 'seit', 'ausland'].indexOf(g.inD) >= 0); if (g.inD === 'seit') f('seit', K.datumLage(g.seit, 'vor', tag)); f('arbeitAusland', txt(g.staatArbeit) || g.arbeitAusland === 'nein');
      if (g.inD !== 'ausland') { if (z[0] === 'A') f('anschrift', haus(a) || (p.jn || {}).keinWohnsitz === 'ja', 'person'); else if (e.anderer === 'aussen') f('anschrift', adr(p) || p.anschriftUnbekannt === true); }
      if (!voll) return;
      f('staat', txt(p.staat), 'person'); ['nato', 'diplomat', 'betreut', 'mindest', 'urlaub'].forEach(function (q) { f(q, jn(g[q])); }); f('kv', KV.indexOf(g.kv) >= 0); if (/^(pflicht|freiwillig)$/.test(g.kv)) f('kasse', txt(p.kasse), 'kasse');
      f('kindIst', KIND.indexOf(g.kindIst) >= 0 && (g.kindIst !== 'verwandt' || txt(g.verwandt))); if (g.kindIst === 'adoptiv') f('aufgenommen', aufnahme(k, e.aufgenommen, tag), 'egKind', vorGeburt(k, e.aufgenommen) ? 'widerspruch' : ''); if (g.betreut === 'nein') dazu('betreut', 'egPerson', { wer: w.wer, grund: 'pruefen', weiter: true }); // ohne Betreuung im eigenen Haushalt in der Regel kein Anspruch
      if (g.mindest === 'ja') f('max32', g.max32 === 'ja', null, g.max32 === 'nein' ? 'widerspruch' : '');
      if (g.mindest === 'nein') {
        f('gewinn', ['nein', 'steuerfrei', 'ja'].indexOf(g.gewinn) >= 0, 'egVorher'); var v = wahl(g.vorher, VORHER), alt = function (q) { return (g.alt || {})[q] ? 'veraltet' : ''; }; f('ausklammern', wahl(g.ausklammern, KLAMMER), 'egVorher'); f('vorher', v, 'egVorher', alt('vorher')); if (v && !gewinnOk(g, v)) f('gewinn', false, 'egVorher', 'widerspruch');
        if (g.gewinn === 'ja') f('abgaben', wahl(g.abgaben, ABGABEN), 'egVorher', alt('abgaben')); var er = wahl(g.ersatz, ERSATZ); f('ersatz', er && (er.indexOf('rente') < 0 || txt(g.ersatzRente)) && (er.indexOf('andere') < 0 || txt(g.ersatzAndere)), 'egVorher', alt('ersatz'));
        f('neben', wahl(g.neben, ['lohn', 'gewinn']), 'egNachher'); var na = wahl(g.ersatzNach, NACH); f('ersatzNach', na && (na.indexOf('rente') < 0 || txt(g.nachRente)) && (na.indexOf('andere') < 0 || txt(g.nachAndere)), 'egNachher'); f('ausbildung', jn(g.ausbildung), 'egNachher');
      }
      var ez = ezeit(g); f('elternzeit', ez.length ? ez.every(function (y) { return zeitraum(y, 'von', 'bis'); }) : g.elternzeitKeine === true, 'egNachher', ez.some(function (y) { return verdreht(y, 'von', 'bis'); }) ? 'bisVorVon' : ''); if (ez.some(function (y) { return vorGeburt(k, y.von); })) f('elternzeit', false, 'egNachher', 'vorGeburt');
      if (g.urlaub === 'ja') { var u = zeitraum(g, 'urlaubVon', 'urlaubBis'); f('urlaubZeit', u && /^\d{1,2}$/.test(txt(g.urlaubTage)) && stunden(g), 'egNachher', verdreht(g, 'urlaubVon', 'urlaubBis') ? 'bisVorVon' : ''); if (u && iso(u[1]) < tag) f('urlaubZeit', false, 'egNachher', 'vergangen'); }
    });
    var m = mutter(e); if (!m.length && e.mutterschaftKeine !== true) dazu('mutterschaft', 'egMutter'); else if (m.some(function (y) { return !zeitraum(y, 'von', 'bis'); }) || (m.length && e.mutterschaftKeine === true)) dazu('mutterschaft', 'egMutter', m.length && e.mutterschaftKeine === true ? { grund: 'widerspruch' } : m.some(function (y) { return verdreht(y, 'von', 'bis'); }) ? { grund: 'bisVorVon' } : null);
    if (m.some(function (y) { return vorGeburt(k, y.bis) && !verdreht(y, 'von', 'bis'); })) dazu('mutterschaft', 'egMutter', { grund: 'vorGeburt' }); // Beginn vor der Geburt ist normal, Ende nicht
    if (m.length && ['A', 'B', 'andere'].indexOf(e.mutter) < 0) dazu('mutter', 'egMutter'); else if (m.length && e.mutter === 'andere') dazu('mutter', 'egMutter', { grund: 'mutterKlaeren', weiter: true }); var pm = pruefeMonate(a, tag); pm.verstoss.forEach(function (y) { if (y.grund !== 'angabenFehlen') dazu('monate', 'egMonate', !y.grund ? { wer: y.wer } : y.grund === 'klaeren' ? { wer: y.wer, grund: y.grund, weiter: true } : { wer: y.wer, grund: y.grund }); });
    Object.keys(pm.rueckwirkung || {}).forEach(function (w) { if (!pm.verstoss.some(function (y) { return y.wer === w && y.grund === 'rueckwirkung'; })) dazu('rueckwirkung', 'egMonate', { wer: w, monate: pm.rueckwirkung[w], grund: 'hinweis', weiter: true }); });
    weitere(a).forEach(function (p) { var n = a.personen.indexOf(p), am = iso(stichtag(a)); if (K.alter(p.geb, tag) === null) dazu('geb', 'person', { person: n }); else if (p.rolle === 'kind' && am && K.alter(p.geb, am) !== null && K.alter(p.geb, am) < 14) { var q = p.eg || {}; if (!jn(q.gdb20)) dazu('gdb20', 'egKinder', { person: n }); if (!jn(q.adoptiert)) dazu('adoptiert', 'egKinder', { person: n }); else if (q.adoptiert === 'ja' && !aufnahme(p, q.aufgenommen, tag)) dazu('geschwisterAufgenommen', 'egKinder', vorGeburt(p, q.aufgenommen) ? { person: n, grund: 'widerspruch' } : { person: n }); } });
    geschwister(a).slice(0, 3).forEach(function (p) { var g = p.eg || {}, n = a.personen.indexOf(p); if (!jn(g.leiblichA)) dazu('leiblichA', 'egKinder', { person: n }); if (brauchtB(a) && andere(a) && !jn(g.leiblichB)) dazu('leiblichB', 'egKinder', { person: n }); });
    if (!passtVordruck(a)) dazu('geb', 'egKind', { grund: 'andererVordruck', weiter: true }); // Datenblatt geht trotzdem
    if (!frisch(e.stand, tag) && e.stand) return aus.filter(function (x) { return x.id === 'stand' || x.seite === 'person'; }); // veraltet: erst die eine Frage
    return aus;
  }
  // Mit dem anderen Elternteil verheiratet oder verpartnert? Nur sicher, wenn beide in der Akte denselben Stand haben; sonst eigene Frage
  function ehe(a) { var ich = (a.personen || [])[0] || {}, b = (a.eg || {}).anderer === 'haushalt' ? partner(a) : null; if (!/^(verheiratet|eingetragen)$/.test(ich.familienstand)) return ''; return jn((ich.eg || {}).ehe) || (b && b.familienstand === ich.familienstand ? 'ja' : ''); }

  // ---------- Einträge ----------
  function eintraege(a, privat, tag, f) {
    var aus = []; aus.art = 'EG-BUND'; if (f && f.vordruck !== 'EG-BUND') return aus; a = aktuell(passend(a), tag); if (!passtVordruck(a)) return aus;
    var K = A(), e = a.eg || {}, k = kindVon(a), pr = K.privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }, ich = (a.personen || [])[0] || {}, b = andere(a), t = function (s, v) { v = txt(v); if (v) aus.push({ k: s, wert: v }); }, x = function (s, an) { if (an !== false) aus.push({ k: s }); };
    if (k) { t('k_vor', k.vor); t('k_nach', k.nach); t('k_geb', K.datumLage(k.geb, 'vor', tag)); } if (/^[2-9]$/.test(txt(e.mehrlinge))) t('k_anzahl', e.mehrlinge); if (e.frueh === 'ja' && stufe(a)) { x('frueh'); t('errechnet', K.datum(e.errechnet)); } x('behinderung', e.behinderung === 'ja');
    var konflikt = e.wer === 'beide' && !brauchtB(a), pm = pruefeMonate(a, tag); if (!konflikt) (allein(a) || []).forEach(function (y) { x('allein_' + y); }); if (WER.indexOf(e.wer) >= 0 && !konflikt && !(e.wer === 'beide' && !b)) x('wer_' + e.wer); // „allein“ und „beide Elternteile“ zugleich: nichts davon
    if (e.kindBei === 'ich' || (e.kindBei === 'anderer' && b)) x('kindBei_' + e.kindBei); var ka = kindAdr(e); if (e.kindBei === 'eigene' && ka) { x('kindBei_eigene'); t('ka_str', ka.str); t('ka_nr', ka.nr); t('ka_plz', ka.plz); t('ka_ort', ka.ort); }
    if (GESAMT.indexOf(e.gesamt) >= 0) x('gesamt_' + e.gesamt);
    elternteil('A', ich, true); if (b && brauchtB(a)) elternteil('B', b, e.wer === 'beide');
    function elternteil(s, p, voll) {
      var g = p.eg || {}, q = p.id ? (pr.personen || {})[p.id] || {} : {}, an = s === 'A' ? haus(a) : e.anderer === 'aussen' ? adr(p) : null, ja = function (id) { if (jn(g[id])) x(s + '_' + id + '_' + g[id]); }, viele = function (id, l, nichts) { if (!l) return; l.forEach(function (y) { x(s + '_' + id + '_' + y); }); if (!l.length && nichts) x(s + '_' + id + '_keine'); };
      t(s + 'n_vor', p.vor); t(s + 'n_nach', p.nach); t(s + 'n_geb', K.datumLage(p.geb, 'vor', tag)); if (/^[wmdk]$/.test(q.geschlecht || '')) x(s + '_g_' + q.geschlecht);
      if (/^(verheiratet|eingetragen|geschieden|verwitwet|ledig)$/.test(p.familienstand)) x(s + '_fs_' + p.familienstand); if (s === 'A' && ehe(a) && !(ehe(a) === 'ja' && b && b.familienstand && b.familienstand !== p.familienstand)) x('A_ehe_' + p.familienstand + '_' + ehe(a));
      if (g.inD === 'ausland') x(s + '_ausland'); else if (g.inD === 'geburt') { x(s + '_inD'); x(s + '_seitGeburt'); } else if (g.inD === 'seit' && K.datumLage(g.seit, 'vor', tag)) { x(s + '_inD'); x(s + '_seitDatum'); t(s + '_seit', K.datumLage(g.seit, 'vor', tag)); }
      if (g.inD !== 'ausland') { if (s === 'B' && e.anderer === 'haushalt') x('B_wieA', !!haus(a)); if (an) { t(s + 'a_str', an.str); t(s + 'a_nr', an.nr); t(s + 'a_plz', an.plz); t(s + 'a_ort', an.ort); } }
      t(s + '_staatArbeit', g.staatArbeit); var st = K.steuer(q.steuer); if (st && !K.doppelt(pr, 'steuer', p.id)) t(s + '_steuer', st);
      if (!voll) return;
      if (txt(p.staat)) x(s + '_staat_' + (/^deutsch/i.test(txt(p.staat)) && !/[,/]|\bund\b/.test(txt(p.staat)) ? 'deutsch' : 'andere')); ja('nato'); ja('diplomat'); if (KV.indexOf(g.kv) >= 0) x(s + '_kv_' + g.kv); if (/^(pflicht|freiwillig)$/.test(g.kv)) { t(s + '_vnr', g.vnr || (p.pg || {}).vnr); t(s + '_kasse', p.kasse); t(s + '_kasseOrt', kasseOrt(p)); }
      ja('betreut'); if (KIND.indexOf(g.kindIst) >= 0 && (g.kindIst !== 'verwandt' || txt(g.verwandt))) { x(s + 'b_' + g.kindIst); if (g.kindIst === 'verwandt') t(s + 'b_text', g.verwandt); } if (s === 'A' && g.kindIst === 'adoptiv' || (s === 'B' && g.kindIst === 'adoptiv' && (ich.eg || {}).kindIst !== 'adoptiv')) t('aufgenommen', aufnahme(k, e.aufgenommen, tag));
      x(s + '_mindest', g.mindest === 'ja' && g.max32 === 'ja');
      if (g.mindest === 'nein') {
        var v = wahl(g.vorher, VORHER), gut = !v || gewinnOk(g, v); if (['nein', 'steuerfrei', 'ja'].indexOf(g.gewinn) >= 0 && gut) x(s + '_gewinn_' + g.gewinn); if (v && gut) { viele('vorher', v); if (v.indexOf('lohn') < 0 && v.some(function (y) { return GEWINN.indexOf(y) < 0; })) x(s + '_vorher_lohn'); x(s + '_vorher_gewinne', v.some(function (y) { return GEWINN.indexOf(y) >= 0; })); }
        if (g.gewinn && gut) viele(g.gewinn === 'ja' ? 'k6b' : 'k6c', wahl(g.ausklammern, KLAMMER)); if (g.gewinn === 'ja' && gut) viele('abgaben', wahl(g.abgaben, ABGABEN), true);
        ersatz('ersatz', wahl(g.ersatz, ERSATZ), g.ersatzRente, g.ersatzAndere); viele('neben', wahl(g.neben, ['lohn', 'gewinn']), true); ersatz('nach', wahl(g.ersatzNach, NACH), g.nachRente, g.nachAndere); ja('ausbildung');
      }
      if (!pm.verstoss.length) { var m = monate(g); ['basis', 'plus', 'bonus'].forEach(function (y) { m[y].forEach(function (n) { x(s + '_' + y + n); }); }); }
      var ez = ezeit(g); if (ez.length <= 2 && ez.every(function (y) { return zeitraum(y, 'von', 'bis'); })) ez.forEach(function (y, n) { var r = zeitraum(y, 'von', 'bis'); t(s + 'z' + (n + 1) + '_von', r[0]); t(s + 'z' + (n + 1) + '_bis', r[1]); });
      var u = zeitraum(g, 'urlaubVon', 'urlaubBis'); if (g.urlaub === 'nein') x(s + '_urlaub_nein'); if (g.urlaub === 'ja' && u && iso(u[1]) >= tag && /^\d{1,2}$/.test(txt(g.urlaubTage)) && stunden(g)) { x(s + 'u_ja'); t(s + 'u_tage', g.urlaubTage); t(s + 'u_von', u[0]); t(s + 'u_bis', u[1]); if (stunden(g).length <= 3) t(s + 'u_stunden', stunden(g)); }
      if (s === 'A' && K.iban(pr.iban)) { var inh = txt(pr.inhaber).toLowerCase(), wort = function (y) { return y.toLowerCase().split(/[\s,]+/).filter(Boolean).sort().join(' '); }, passt = !inh || wort(inh) === wort(txt(p.vor) + ' ' + txt(p.nach)), zweiter = b && brauchtB(a) && txt(b.vor) && txt(b.nach) && inh && wort(inh) === wort(txt(b.vor) + ' ' + txt(b.nach)); if (passt || zweiter) { t('A_iban', K.iban(pr.iban)); x(passt ? 'A_konto_eigen' : 'A_konto_anderer'); } }
      if (s === 'B' && g.konto === 'anderer' && aus.some(function (y) { return y.k === 'A_iban'; })) x('B_kontoWieA'); // nur, wenn in Spalte A wirklich ein Konto steht
      if (s === 'A' || p.tel) t(s + '_tel', p.tel);
      function ersatz(id, l, rente, sonst) { if (!l || (l.indexOf('rente') >= 0 && !txt(rente)) || (l.indexOf('andere') >= 0 && !txt(sonst))) return; viele(id, l); if (l.indexOf('rente') >= 0) t(s + '_' + id + 'Rente', rente); if (l.indexOf('andere') >= 0) t(s + '_' + id + 'Andere', sonst); }
    }
    var n = anzahl(a, tag); if (k && n === 0) x('weitere_keine'); if (k && n) { x('weitere_ja'); t('weitere', n); }
    geschwister(a).slice(0, 3).forEach(function (p, i) { var s = 'g' + (i + 1) + '_', g = p.eg || {}; if (!txt(p.vor) || !txt(p.nach)) return; t(s + 'vor', p.vor); t(s + 'nach', p.nach); t(s + 'geb', K.datum(p.geb)); if (g.adoptiert === 'ja') t(s + 'auf', aufnahme(p, g.aufgenommen, tag)); x(s + 'gdb20', g.gdb20 === 'ja'); x(s + 'leiblichA', g.leiblichA === 'ja'); x(s + 'leiblichB', g.leiblichB === 'ja' && brauchtB(a) && !!b); });
    var mu = mutter(e); if (!mu.length && e.mutterschaftKeine === true) x('mutter_keine'); if (e.mutterschaftKeine !== true) mu.forEach(function (m, i) { var r = zeitraum(m, 'von', 'bis'); if (!r || mu.some(function (y, j) { return j < i && y.art === m.art; })) return; x('m' + m.art + '_an'); t('m' + m.art + '_von', r[0]); t('m' + m.art + '_bis', r[1]); });
    return aus;
  }

  // ---------- Was SoLo nicht einträgt (Kürzel für die Oberfläche); ergebnis = Rückgabe von fuellen() ----------
  function vonHand(a, privat, tag, f, ergebnis) {
    a = aktuell(passend(a), tag); var K = A(), e = a.eg || {}, aus = ['unterschrift', 'behoerde', 'geburtsurkunde', 'nachweise'], dazu = function (k) { if (aus.indexOf(k) < 0) aus.push(k); }, pr = K.privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }, b = andere(a), ich = (a.personen || [])[0] || {};
    pruefeMonate(a, tag).hinweise.forEach(dazu); if (pruefeMonate(a, tag).verstoss.some(function (y) { return y.grund; })) dazu('monate'); if (brauchtB(a)) { dazu('unterschriftB'); if (!b) dazu('andererElternteil'); } if (!haus(a)) dazu('anschrift'); if (geschwister(a).length > 3) dazu('mehrGeschwister'); if (weitere(a).some(function (p) { return K.alter(p.geb, tag) === 18; })) dazu('kind18');
    if (mutter(e).some(function (m) { return m.art === 'kasse'; })) dazu('datenabrufKrankenkasse'); if (mutter(e).some(function (m, i, l) { return l.some(function (y, j) { return j < i && y.art === m.art; }); })) dazu('mehrMutterschaft'); if (passtVordruck(a) && (e.gesamt === 'ueberFest' || e.gesamt === 'ueberVoraus')) dazu('einkommensgrenze'); if (!passtVordruck(a)) dazu('einkommensgrenzeFrueher');
    [['A', ich], ['B', brauchtB(a) ? b : null]].forEach(function (z) {
      var p = z[1], s = ':' + z[0]; if (!p) return; var g = p.eg || {}, q = p.id ? (pr.personen || {})[p.id] || {} : {}, voll = z[0] === 'A' || e.wer === 'beide', o = function (k, an) { if (an) dazu(k + s); };
      o('geschlecht', !/^[wmdk]$/.test(q.geschlecht || '')); o('steuer', !K.steuer(q.steuer) || K.doppelt(pr, 'steuer', p.id)); o('familienstand', /^(getrennt|aufgehoben)$/.test(p.familienstand)); o('angabenFehlen', (!K.datumLage(p.geb, 'vor', tag) && g.gebWeiss === true) || (!p.familienstand && g.famWeiss === true)); o('anlageWohnsitzAusland', g.inD === 'ausland'); o('anschrift', z[0] === 'B' && g.inD !== 'ausland' && e.anderer === 'aussen' && !adr(p)); if (!voll) return;
      o('anlageStaatsangehoerigkeit', txt(p.staat) && (!/^deutsch/i.test(txt(p.staat)) || /[,/]|\bund\b/.test(txt(p.staat)))); if (/^(pflicht|freiwillig)$/.test(g.kv)) { if (!txt(g.vnr || (p.pg || {}).vnr)) dazu('offen:vnr' + z[0]); if (!kasseOrt(p)) dazu('offen:kasseOrt' + z[0]); } o('anlageEinkuenfte', g.mindest === 'nein' && (wahl(g.neben, ['lohn', 'gewinn']) || []).length > 0); o('gewinnUnter35', g.mindest === 'nein' && g.gewinn === 'ja'); o('zeitraumVerschieben', g.mindest === 'nein' && (wahl(g.ausklammern, KLAMMER) || []).length > 0); o('monateAnrechnen', g.mindest === 'nein' && g.gewinn !== 'ja' && (wahl(g.ausklammern, KLAMMER) || []).length > 0);
      o('gewinnGeaendert', g.mindest === 'nein' && g.gewinn !== 'ja' && (wahl(g.ausklammern, KLAMMER) || []).length > 0); o('ohneEinkuenfte', g.mindest === 'nein' && (wahl(g.vorher, VORHER) || [1]).length === 0); o('mehrElternzeit', ezeit(g).length > 2); o('arbeitgeberbescheinigung', ezeit(g).length > 0); o('email', true); o('adresszusatz', z[0] === 'A' || e.anderer === 'aussen'); o('weitereLeistungArt', [g.ersatz, g.ersatzNach].some(function (y) { return (wahl(y, NACH) || []).some(function (w) { return w === 'rente' || w === 'andere'; }); })); o('telefon', !txt(p.tel)); o('mitteilung', true); o('bank', g.konto !== 'anderer' || z[0] === 'A'); o('partnerschaftsbonus', monate(g).bonus.length > 0); o('mindest32Stunden', g.mindest === 'ja'); o('urlaubStunden', g.urlaub === 'ja' && stunden(g).length > 3); o('ausbildungsvertrag', g.ausbildung === 'ja');
    });
    var l = eintraege(a, privat, tag, f || { vordruck: 'EG-BUND' }), ob = function (k) { return l.some(function (y) { return y.k === k; }); }; if (!ob('A_iban')) dazu('konto:A'); if (e.wer === 'beide' && b && brauchtB(a)) { if (!(b.eg || {}).konto) dazu('offen:kontoB'); if (!ob('B_kontoWieA')) dazu('konto:B'); }
    if (ergebnis) { (ergebnis.zuLang || []).forEach(function (k) { dazu('zuLang:' + k); }); (ergebnis.ohneFeld || []).forEach(function (k) { dazu('feld:' + k); }); }
    return aus;
  }

  // ---------- Datenblatt für alle Länder: { zeilen: [{ gruppe, name, wert }], fehlt } ----------
  var N = { getrennt: 'anderer Elternteil wohnt nicht mit mir und dem Kind zusammen', unmoeglich: 'dem anderen Elternteil ist die Betreuung unmöglich', gefaehrdung: 'Betreuung durch den anderen Elternteil würde das Kindeswohl gefährden', beide: 'beide Elternteile', spaeter: 'nur ich, der andere Elternteil entscheidet später', schon: 'nur ich, der andere Elternteil hat schon beantragt', ich: 'nur ich',
    unterFest: 'bis 175.000 Euro (steht fest)', ueberFest: 'über 175.000 Euro (steht fest)', ueberVoraus: 'voraussichtlich über 175.000 Euro', unterVoraus: 'voraussichtlich unter 175.000 Euro', pflicht: 'gesetzlich pflichtversichert', freiwillig: 'freiwillig gesetzlich versichert', familie: 'familienversichert', privat: 'privat versichert', heilfuersorge: 'freie Heilfürsorge', keine: 'nicht in Deutschland versichert',
    leiblich: 'leibliches Kind', adoptiv: 'Adoptivkind', ehegatte: 'Kind der Ehe- oder Lebenspartnerin, des Ehe- oder Lebenspartners', lohn: 'Lohn oder Gehalt', mini: 'Minijob', midi: 'Midijob', ausbildung: 'Ausbildung', dienst: 'Freiwilligendienst (FSJ, FÖJ, BFD)', wehrdienst: 'Wehrdienst oder Zivildienst', gewerbe: 'Gewerbebetrieb', selbst: 'selbständige Arbeit', land: 'Land- und Forstwirtschaft', gewinn: 'Gewinneinkünfte',
    kirche: 'Kirchensteuer', kvpv: 'Pflichtbeiträge Kranken- und Pflegeversicherung', rv: 'Pflichtbeiträge Rentenversicherung oder Versorgungswerk', alv: 'Pflichtbeiträge Arbeitslosenversicherung', alg: 'Arbeitslosengeld', kranken: 'Krankengeld', tagegeld: 'Krankentagegeld', rente: 'Rente', elterngeld: 'Elterngeld für ein älteres Kind', andere: 'andere Ersatzleistung', buergergeld: 'Bürgergeld oder Grundsicherungsgeld', ausland: 'Leistung aus dem Ausland', zwischenstaatlich: 'Leistung einer zwischenstaatlichen Organisation',
    diesesKind: 'Mutterschutz für dieses Kind', aelteresKind: 'Mutterschutz für ein älteres Kind', egAelteres: 'Elterngeld für ein älteres Kind (bis 14 Monate)', egFrueh: 'Elterngeld für ein älteres, früh geborenes Kind', krank: 'Erkrankung wegen der Schwangerschaft', kasse: 'Mutterschaftsgeld der Krankenkasse', arbeitgeber: 'Zuschuss des Arbeitgebers', beamtin: 'Bezüge als Beamtin oder Soldatin' };
  function datenblatt(a, privat, tag) {
    a = passend(a); var roh = a; a = aktuell(a, tag); var z = [], K = A(), e = a.eg || {}, k = kindVon(a), pr = K.privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }, b = andere(a), gruppe = '', t = function (n, v) { v = txt(v); if (v) z.push({ gruppe: gruppe, name: n, wert: v }); }, liste = function (n, l) { if (l) t(n, l.length ? l.map(function (y) { return N[y]; }).join(', ') : 'nichts davon'); }, an = function (y) { return y ? y.str + (y.nr ? ' ' + y.nr : '') + ', ' + y.plz + ' ' + y.ort : ''; };
    gruppe = 'Kind'; if (k) { t('Nachname', k.nach); t('Vorname', k.vor); t('Geburtsdatum', K.datumLage(k.geb, 'vor', tag)); } t('Kinder bei dieser Geburt', /^[1-9]$/.test(txt(e.mehrlinge)) ? e.mehrlinge : ''); t('Mindestens 6 Wochen zu früh', jn(e.frueh)); if (e.frueh === 'ja') t('Errechneter Termin', K.datum(e.errechnet)); t('Behinderung', jn(e.behinderung)); t('Im Haushalt aufgenommen am (Adoption)', aufnahme(k, e.aufgenommen, tag));
    gruppe = 'Antrag'; t('Wer beantragt', N[WER.indexOf(e.wer) >= 0 ? e.wer : '']); var al = allein(a); if (al) t('Alleinerziehend', al.length ? al.map(function (y) { return N[y]; }).join('; ') : (e.allein || []).indexOf('nein') >= 0 ? 'nein' : ''); if ((e.allein || []).indexOf('getrennt') >= 0) t('Steuerklasse II oder Entlastungsbetrag', jn(e.entlastung)); t('Anderer Elternteil', { haushalt: 'wohnt im selben Haushalt', aussen: 'wohnt nicht im Haushalt', unbekannt: 'keine Angaben möglich' }[e.anderer]);
    t('Anschrift des Kindes', { ich: 'wie ich', anderer: 'wie der andere Elternteil' }[e.kindBei] || (e.kindBei === 'eigene' ? an(kindAdr(e)) : '')); t('Zu versteuerndes Einkommen im Jahr vor der Geburt', passtVordruck(a) && GESAMT.indexOf(e.gesamt) >= 0 ? N[e.gesamt] : '');
    [['A', (a.personen || [])[0] || {}], ['B', brauchtB(a) ? b : null]].forEach(function (y) {
      var p = y[1]; if (!p) return; var g = p.eg || {}, q = p.id ? (pr.personen || {})[p.id] || {} : {}, voll = y[0] === 'A' || e.wer === 'beide', wer = y[0] === 'A' ? ' (ich)' : ' (anderer Elternteil)', m = monate(g); gruppe = 'Person' + wer;
      t('Nachname', p.nach); t('Vorname', p.vor); t('Geburtsdatum', K.datumLage(p.geb, 'vor', tag)); t('Geschlecht', { w: 'weiblich', m: 'männlich', d: 'divers', k: 'ohne Angabe' }[q.geschlecht]); t('Familienstand', { eingetragen: 'verpartnert', getrennt: 'verheiratet, getrennt lebend', aufgehoben: 'Lebenspartnerschaft aufgehoben' }[p.familienstand] || (K.FAM.indexOf(p.familienstand) >= 0 ? p.familienstand : '')); if (y[0] === 'A') t('Mit dem anderen Elternteil verheiratet oder verpartnert', ehe(a)); t('In Deutschland', { geburt: 'seit der Geburt', seit: K.datum(g.seit) ? 'seit ' + K.datum(g.seit) : '', ausland: 'nein, Wohnsitz im Ausland' }[g.inD]);
      t('Anschrift', an(y[0] === 'A' || e.anderer === 'haushalt' ? haus(a) : adr(p))); t('Arbeit im Ausland oder für ausländischen Arbeitgeber', txt(g.staatArbeit) || (g.arbeitAusland === 'nein' ? 'nein' : '')); if (K.steuer(q.steuer) && !K.doppelt(pr, 'steuer', p.id)) t('Steuer-Identifikationsnummer', K.steuer(q.steuer)); if (!voll) return;
      t('Staatsangehörigkeit', p.staat); t('Mitglied der NATO-Truppe', jn(g.nato)); t('Botschaft oder Konsulat', jn(g.diplomat)); if (KV.indexOf(g.kv) >= 0) t('Krankenversicherung', N[g.kv]); if (/^(pflicht|freiwillig)$/.test(g.kv)) { t('Krankenkasse', txt(p.kasse) + (kasseOrt(p) ? ', ' + kasseOrt(p) : '')); t('Versichertennummer', g.vnr || (p.pg || {}).vnr); } t('Telefon', p.tel); t('Kind lebt im Haushalt und wird betreut', jn(g.betreut)); if (KIND.indexOf(g.kindIst) >= 0) t('Das Kind ist', g.kindIst === 'verwandt' ? g.verwandt : N[g.kindIst]);
      gruppe = 'Einkommen vor der Geburt' + wer; t('Nur Mindestbetrag', jn(g.mindest)); if (g.mindest === 'ja') t('Arbeit höchstens 32 Stunden pro Woche', jn(g.max32)); if (g.mindest === 'nein') { t('Gewinneinkünfte', { nein: 'nein', steuerfrei: 'ja, alle steuerfrei', ja: 'ja' }[g.gewinn]); liste('Einkünfte', wahl(g.vorher, VORHER)); var kl = wahl(g.ausklammern, KLAMMER); liste('Zeiten mit weniger Einkommen', kl && kl.map(function (w) { return w === 'dienst' ? 'wehrdienst' : w; })); // „dienst“ heißt bei den Einkünften Freiwilligendienst, hier Wehr- oder Zivildienst
        if (g.gewinn === 'ja') liste('Steuern und Pflichtbeiträge', wahl(g.abgaben, ABGABEN)); liste('Leistungen', wahl(g.ersatz, ERSATZ)); t('Art der Rente', g.ersatzRente); t('Art der anderen Leistung', g.ersatzAndere); }
      gruppe = 'Elterngeld und Elternzeit' + wer; if (!pruefeMonate(a, tag).verstoss.length) [['basis', 'Basiselterngeld'], ['plus', 'ElterngeldPlus'], ['bonus', 'Partnerschaftsbonus']].forEach(function (w) { if (m[w[0]].length) t(w[1] + ', Lebensmonate', m[w[0]].join(', ')); }); ezeit(g).forEach(function (w, i) { var r = zeitraum(w, 'von', 'bis'); if (r) t('Elternzeit ' + (i + 1), r[0] + ' bis ' + r[1]); }); if (!ezeit(g).length && g.elternzeitKeine === true) t('Elternzeit', 'keine');
      if (g.mindest === 'nein') { liste('Einkünfte neben dem Elterngeld', wahl(g.neben, ['lohn', 'gewinn'])); liste('Leistungen neben dem Elterngeld', wahl(g.ersatzNach, NACH)); t('Art der Rente neben dem Elterngeld', g.nachRente); t('Art der anderen Leistung neben dem Elterngeld', g.nachAndere); t('Ausbildung während des Elterngelds', jn(g.ausbildung)); } var u = zeitraum(g, 'urlaubVon', 'urlaubBis'); t('Bezahlter Urlaub', g.urlaub === 'nein' ? 'nein' : g.urlaub === 'ja' && u && iso(u[1]) >= tag && txt(g.urlaubTage) ? txt(g.urlaubTage) + ' Tage, ' + u[0] + ' bis ' + u[1] + (stunden(g) ? ', vor der Geburt ' + stunden(g) + ' Stunden pro Woche' : '') : '');
      if (y[0] === 'B' && g.konto === 'anderer') t('Konto', 'dasselbe wie der andere Elternteil');
    });
    gruppe = 'Mutterschaftsleistungen'; if (mutter(e).length) t('Leibliche Mutter', { A: 'ich', B: 'anderer Elternteil', andere: 'jemand anderes' }[e.mutter]); mutter(e).forEach(function (m) { var r = zeitraum(m, 'von', 'bis'); if (r) t(m.art === 'tagegeld' ? 'Krankentagegeld' : N[m.art], r[0] + ' bis ' + r[1]); }); if (!mutter(e).length && e.mutterschaftKeine === true) t('Mutterschaftsleistungen', 'keine');
    gruppe = 'Weitere Kinder im Haushalt'; var n = anzahl(a, tag); if (k && n !== null) t('Anzahl unter 18 Jahren', n); geschwister(a).forEach(function (p, i) { t('Geschwisterkind ' + (i + 1), txt(p.vor) + ' ' + txt(p.nach) + ', geboren ' + K.datum(p.geb) + ((p.eg || {}).gdb20 === 'ja' ? ', Grad der Behinderung ab 20' : '') + ((p.eg || {}).adoptiert === 'ja' && K.datum(p.eg.aufgenommen) ? ', aufgenommen ' + K.datum(p.eg.aufgenommen) : '') + ((p.eg || {}).leiblichA === 'ja' ? ', mein leibliches Kind' : '') + ((p.eg || {}).leiblichB === 'ja' ? ', leibliches Kind des anderen Elternteils' : '')); });
    gruppe = 'Hinweise'; pruefeMonate(a, tag).hinweise.forEach(function (y) { if (/^rueckwirkung:/.test(y)) t('Lebensmonate ' + y.slice(13).replace(/,/g, ', '), 'zu weit zurück: Elterngeld gibt es nur für die letzten drei Lebensmonate vor dem Monat des Antrags'); if (y === 'mutterschaftMonate') t('Monate mit Mutterschaftsleistungen', 'gelten bei der Mutter als Basiselterngeld, auch wenn sie nicht angekreuzt sind'); if (y === 'einkommenMindern') t('Zwei Partnermonate', 'nur, wenn ein Elternteil in mindestens zwei Lebensmonaten weniger verdient als vorher'); });
    if (K.iban(pr.iban)) { gruppe = 'Konto'; t('Kontoinhaber', txt(pr.inhaber) || txt(txt(a.personen[0].vor) + ' ' + txt(a.personen[0].nach))); t('IBAN', K.iban(pr.iban)); }
    return { zeilen: z, fehlt: fehlende(roh, tag) };
  }

  // ---------- Felder (Kennungen im PDF passen oft nicht zur Frage: Zuordnung nach Lage und Seitenbild) ----------
  function felder() {
    var fs = '2b Familienstand ', f = { k_vor: '1a Vorname(n)', k_nach: '1a Nachname', k_anzahl: '1a Anzahl der Kinder', k_geb: '1b Geburtsdatum Jahr', frueh: '1b Früh geboren', errechnet: '1b Errechneter Geburtstermin Jahr', behinderung: '1b Behinderung', allein_getrennt: '2a Nicht zusammenlebend', allein_unmoeglich: '2a unmöglich', allein_gefaehrdung: '2a Kindeswohl',
      A_ehe_verheiratet_ja: fs + 2, A_ehe_verheiratet_nein: fs + 3, A_ehe_eingetragen_ja: fs + 5, A_ehe_eingetragen_nein: fs + 6, B_wieA: '2c Adr E2 wie AS', kindBei_ich: '2e Familienstand 23', kindBei_anderer: '2e Familienstand 24', kindBei_eigene: '2e Familienstand 25', ka_str: '2c Adr Kind Str', ka_nr: '2c Adr Kind Hausnr', ka_plz: '2c Adr Kind PLZ', ka_ort: '2c Adr Kind Ort',
      gesamt_unterFest: '2e Familienstand 26', gesamt_ueberFest: '2e Familienstand 27', gesamt_ueberVoraus: '2e Familienstand 28', gesamt_unterVoraus: '2e Familienstand 29', wer_beide: '2f Antragstellende 1', wer_spaeter: '2f Antragstellende 2', wer_schon: '2f Antragstellende 3', wer_ich: '2f Antragstellende 4', aufgenommen: '3c Aufnahmedatum Jahr', weitere_keine: '4a Anzahl 1', weitere_ja: '4a Anzahl 2', weitere: '4a weitere Kinder Anzahl',
      mutter_keine: '9 kein Anspruch', A_konto_eigen: '13a Bankverbindung 1', A_konto_anderer: '13a Bankverbindung 2', A_iban: '13a IBAN AS', B_kontoWieA: '13a Konto wie AS' };
    [['kasse', 'Mutterschaftsgeld', 'Mutterschaftsgeld KV'], ['arbeitgeber', 'Zuschuss AG', 'Zuschuss AG'], ['tagegeld', 'Krankentagegeld', 'Krankentagegeld'], ['ausland', 'Ausland', 'Ausland'], ['beamtin', '', 'Beamtin-Soldatin']].forEach(function (m) { f['m' + m[0] + '_an'] = m[1] ? '9 Anspruch ' + m[1] : '9 Beamtin-Soldatin'; f['m' + m[0] + '_von'] = '9 ' + m[2] + ' von Jahr'; f['m' + m[0] + '_bis'] = '9 ' + m[2] + ' bis Jahr'; });
    [1, 2, 3].forEach(function (i) { var g = 'g' + i + '_'; f[g + 'vor'] = '4b Vorname' + i; f[g + 'nach'] = '4b Nachname' + i; f[g + 'geb'] = '4b Geburtsdatum' + i + ' Jahr'; f[g + 'auf'] = '4b Aufnahmedatum' + i + ' Jahr'; f[g + 'gdb20'] = '4b Behinderung' + i; f[g + 'leiblichA'] = '4b Beziehung' + i + ' AS'; f[g + 'leiblichB'] = '4b Beziehung' + i + ' 2E'; });
    // s: Spalte; je Zeile die Nummer für A und B
    [['A', 'AS', 0], ['B', '2E', 1]].forEach(function (q) {
      var s = q[0], E = ' ' + q[1], n = q[2], w = function (k, name) { f[s + k] = name; }, z = function (k, vor, a, b) { f[s + k] = vor + (n ? b : a); };
      w('n_vor', '2b Vorname(n)' + E); w('n_nach', '2b Nachname' + E); w('n_geb', '2b Geburtsdatum' + E + ' Jahr'); [['w', 'weiblich'], ['m', 'm\u00c3\u00a4nnlich'], ['d', 'divers'], ['k', 'ohne Angaben']].forEach(function (y) { w('_g_' + y[0], ['2b Geschlecht' + E, y[1]]); }); // „männlich“ ist im PDF falsch kodiert
      [['verheiratet', 1, 10], ['eingetragen', 4, 11], ['geschieden', 7, 12], ['verwitwet', 8, 13], ['ledig', 9, 14]].forEach(function (y) { z('_fs_' + y[0], fs, y[1], y[2]); }); z('_inD', fs, 15, 19); z('_seitGeburt', fs, 16, 20); z('_seitDatum', fs, 17, 21); z('_ausland', fs, 18, 22);
      w('_seit', '2c' + E + ' in D seit Jahr'); w('a_str', '2c' + E + ' Str_1'); w('a_nr', '2c' + E + ' Hausnr'); w('a_plz', '2c' + E + (n ? ' PLZ 1' : ' PLZ')); w('a_ort', '2c' + E + ' Ort_1'); w('_staatArbeit', '2d' + E + ' Arbeit Ausland'); w('_steuer', '2d' + E + ' Steuer-ID');
      z('_staat_deutsch', '2g Staatsangehörigkeit ', 1, 3); z('_staat_andere', '2g Staatsangehörigkeit ', 2, 4); z('_nato_ja', '2h Nato ', 1, 5); z('_nato_nein', '2h Nato ', 2, 6); z('_diplomat_ja', '2h Nato ', 3, 7); z('_diplomat_nein', '2h Nato ', 4, 8); KV.forEach(function (y, i) { z('_kv_' + y, '2i Krankenversicherung ', i + 1, i + 7); });
      w('_vnr', '2i Versichertennummer' + E); w('_kasse', '2i Name KK' + E); w('_kasseOrt', '2i Ort KK' + E); z('_betreut_ja', '3a Betreuung ', 1, 3); z('_betreut_nein', '3a Betreuung ', 2, 4); [['leiblich', 1, 3], ['adoptiv', 2, 4], ['ehegatte', 5, 7], ['verwandt', 6, 8]].forEach(function (y) { z('b_' + y[0], '3b Eltern ', y[1], y[2]); }); w('b_text', '3b andere Beziehung' + E);
      w('_mindest', '5 Mindestbetrag' + E); z('_gewinn_nein', '6a Ihre ', 1, 4); z('_gewinn_steuerfrei', '6a Ihre ', 2, 5); z('_gewinn_ja', '6a Ihre ', 3, 6);
      ['6b', '6c'].forEach(function (y) { [['diesesKind', 'Mutterschutz dieses Kind'], ['aelteresKind', 'Mutterschutz älteres Kind'], ['egAelteres', 'Elterngeld älteres Kind'], ['egFrueh', 'Elterngeld älteres K Frühgeburt'], ['krank', 'Erkrankung'], ['dienst', 'Wehr- o Zivildienst']].forEach(function (v) { w('_k' + y + '_' + v[0], y + ' ' + v[1] + E); }); });
      [['lohn', 'Einkünfte nicht-selbständig'], ['mini', 'Mini-Job'], ['midi', 'Midi-Job'], ['ausbildung', 'Berufsausbildung'], ['dienst', 'Freiwilligendienst'], ['gewinne', 'Gewinneinkünfte'], ['gewerbe', 'Gewerbebetrieb'], ['selbst', 'selbstständige Arbeit'], ['land', 'Land-Forstwirtschaft']].forEach(function (y) { w('_vorher_' + y[0], '7a ' + y[1] + E); });
      w('_abgaben_kirche', (n ? '7b ' : '7b  ') + 'Kirchensteuer' + E); [['kvpv', 'KV PV'], ['rv', 'RV Versorgungswerk'], ['alv', 'ALV'], ['keine', 'keine Pflichtbeiträge']].forEach(function (y) { w('_abgaben_' + y[0], '7b ' + y[1] + E); });
      [['alg', 'Arbeitslosengeld'], ['kranken', 'Krankengeld'], ['tagegeld', 'Krankentagegeld'], ['rente', 'Rente'], ['elterngeld', 'Elterngeld f älteres Kind'], ['andere', 'Eink-Ersatzleistungen'], ['buergergeld', 'Bürgergeld']].forEach(function (y) { w('_ersatz_' + y[0], '8 ' + y[1] + E); }); w('_ersatzRente', '8 Rentenart1' + E); w('_ersatzAndere', '8 ArtErsatzleistung1' + E);
      [['alg', 'ALG'], ['kranken', 'Krankengeld'], ['tagegeld', 'Krankentagegeld'], ['rente', 'Rente'], ['elterngeld', 'Elterngelt älteres Kind'], ['andere', 'Ersatzleistungen'], ['buergergeld', 'Bürgergeld'], ['ausland', 'Leistungen Ausland'], ['zwischenstaatlich', 'Leistungen zwStaatl Org']].forEach(function (y) { w('_nach_' + y[0], '12b ' + y[1] + E); }); w('_nachRente', '12b Rentenart1' + E); w('_nachAndere', '12b Leistungsart1' + E);
      for (var i = 1; i <= 32; i++) { if (i <= 18) w('_basis' + i, '10 Basiselterngeld' + E + ' Monat ' + i); w('_plus' + i, '10 Elterngeld Plus' + E + ' Monat ' + i); w('_bonus' + i, '10 P-Bonus' + E + ' Monat ' + i); }
      [1, 2].forEach(function (y) { w('z' + y + '_von', '11 Anfang Elternzeit' + y + ' Jahr' + E); w('z' + y + '_bis', '11 Ende Elternzeit' + y + ' Jahr' + E); });
      z('_neben_lohn', '12a Einkünfte ', 1, 4); z('_neben_gewinn', '12a Einkünfte ', 2, 5); z('_neben_keine', '12a Einkünfte ', 3, 6); z('_ausbildung_ja', '12c Ausbildung Umschulung ', 1, 3); z('_ausbildung_nein', '12c Ausbildung Umschulung ', 2, 4); z('_urlaub_nein', '12d bez Urlaub ', 1, 3); z('u_ja', '12d bez Urlaub ', 2, 4);
      w('u_tage', '12c Anzahl Urlaubstage' + E); w('u_von', '12c Urlaub von Jahr' + E); w('u_bis', '12c Urlaub bis Jahr' + E); w('u_stunden', '12c Arbeitszeit' + E); w('_tel', '13b Telefon' + E);
    });
    return f;
  }
  var FASSUNGEN = [{ id: 'EG-BUND-2025-04', art: 'EG-BUND', name: 'Bundeseinheitlicher Antrag auf Elterngeld für Geburten ab dem 01.04.2025', stand: 'April 2025', pruef: [[692, '4de7d202d0834']], felder: felder() }];
  // Nie halbe Angaben: Passt ein Teil nicht, bleibt die ganze Gruppe leer. Passt der eigene Name oder der des Kindes nicht, bleibt das ganze Blatt leer (nameZuLang); beim anderen Elternteil seine ganze Spalte
  function gruppe(k) { var m = /^(g\d|[AB][nabu]|[AB]z\d|ka|m[a-z]+)_/.exec(k); return m ? m[1] : ''; }
  function fuellen(P, bytes, liste, zeichner) { // zeichner: src/schriftzug.js, für Buchstaben, die die Schrift des Vordrucks nicht kennt
    var noch = function (l) { l.art = liste.art; return W().fuellen(P, bytes, l, FASSUNGEN, zeichner); };
    return noch(liste.slice()).then(function (r) {
      var name = r.zuLang.some(function (k) { return /^(k|An)_(vor|nach)$/.test(k); }), b = r.zuLang.some(function (k) { return /^Bn_/.test(k); }), g = r.zuLang.map(gruppe).filter(Boolean); if (!name && !g.length) return r;
      var weg = [], rest = liste.filter(function (e) { if (!name && !(b && /^B/.test(e.k)) && g.indexOf(gruppe(e.k)) < 0) return true; weg.push(e.k); return false; });
      return noch(rest).then(function (s) { s.zuLang = s.zuLang.concat(weg); if (name) s.nameZuLang = true; return s; });
    });
  }
  return { aufraeumen: aufraeumen, kindWaehlen: kindWaehlen, elternteilWeg: elternteilWeg, zeitraumVor: zeitraumVor, zeitAlt: zeitAlt, kasseOrt: kasseOrt, kindVon: kindVon, andere: andere, brauchtB: brauchtB, allein: allein, stichtag: stichtag, stufe: stufe, FASSUNGEN: FASSUNGEN, AB: AB, formulare: formulare, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand, datenblatt: datenblatt, bestaetige: bestaetige, geschwister: geschwister, pruefeMonate: pruefeMonate, lebensmonat: lebensmonat, lebensmonatBeginn: lebensmonatBeginn, fuellen: fuellen };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ElterngeldAntrag;
