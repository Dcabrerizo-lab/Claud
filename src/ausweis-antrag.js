// Feststellung einer Behinderung und Schwerbehindertenausweis (§ 152 SGB IX) aus der Haushaltsakte (Auftrag David 25.12.2026). Reiner Rechenteil, ohne Oberfläche.
// Kein bundesweites Muster, jedes Land hat einen eigenen Vordruck. Ausfüllbar: Bayern, Berlin, Brandenburg, Hessen, Niedersachsen; für alle Länder datenblatt(). Texte gelesen am 25.12.2026
// (Quellen: docs/VORDRUCKE-LAENDER.md). Füllen: WohngeldAntrag.fuellen (pdf.js), davor nimmt fuellen() hier halbe Zeilen heraus.
// Grundsätze wie src/akte.js: nie raten, offene Frage nie „nein“, nie Unterschrift und ihr Datum. Dazu hier:
//  - Gesundheitsangaben nur aus p.sb (für diesen Antrag eingegeben), nie aus der Akte oder der Pflege-Einschätzung.
//  - Nie Schweigepflicht-Entbindung oder Einwilligung. Die Steuer-ID bleibt leer: Sie einzutragen heißt in diesen Vordrucken, der Übermittlung an das Finanzamt zuzustimmen → von Hand.
// Angaben je Person in p.sb: stand (Tag der letzten Bestätigung), antrag ja|nein, art erst|aenderung|merkzeichen (nur Brandenburg: allein Merkzeichen), frueher ja|nein, behoerde, az, ausweis ja|nein, erwerb ja|nein, diabetes ja|nein|entfaellt,
//   merk [G, aG, B, H, Bl, RF, Gl, TBl] oder ['keine'] (beantragte Merkzeichen), lage [G, aG1, aG2, B, H, Bl, RF1, Gl, TBl, RF2] oder ['keine'] (nur Bayern: dort kreuzt man an, was zutrifft),
//   stoerungen [{ id: 's1' (feste Kennung, siehe kennungen()), text, neu: neu|verschlimmert, ursache: 01|02|04|05|06|07|09|10 (Ziffern Bayern) }],
//   hausarzt { nach, vor, praxis, str, plz, ort } oder { keiner: true }, aerzte [{ …, fach, besuch, nr: [1], beimHausarzt: ja|nein }], aerzteKeine, kliniken [{ praxis, str, plz, ort, station, zeit, art: ambulant|stationaer,
//   nr, beimHausarzt, reha: true, traeger, vnr }], klinikenKeine, pflege { stand: kein|sozialamt|laeuft|abgelehnt|bewilligt, grad, ab, am, untersuchung, kasse, vnr, gutachten }, rente { stand: kein|laeuft|abgelehnt|bewilligt, ab, am,
//   untersuchung, traeger, vnr } (nur Rente wegen Erwerbsminderung), vertretung { art: keine|eltern|vormund|bevollmaechtigt|betreuung|anders (jemand anderes, mit dem Amt zu klären: nichts eintragen), ich: ja|nein (Vormund, Vollmacht, Betreuung für eine andere Person der Akte: ist es Person 1?), sorge: gemeinsam|allein, nach, vor, str, nr, plz, ort, tel }, vertretung2 { … }
//   „str“ bei Ärzten und Kliniken enthält die Hausnummer. nr: Kennungen der Krankheiten (['s1']); ältere Akten: Zeilennummern ([1]). anschriftUnbekannt: true → nur der Name wird eingetragen, vonHand meldet 'anschriftPraxis'
var AusweisAntrag = (function () {
  'use strict';
  /* global Akte, PersonenStand, WohngeldAntrag */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; }, W = function () { return typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : node ? require('./wohngeld-antrag.js') : null; };
  var PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; };
  var MERK = ['G', 'aG', 'B', 'H', 'Bl', 'RF', 'Gl', 'TBl'], LAGE = ['G', 'aG1', 'aG2', 'B', 'H', 'Bl', 'RF1', 'Gl', 'TBl', 'RF2'], URSACHE = { '01': 'angeboren', '02': 'Arbeitsunfall oder Berufskrankheit', '04': 'Verkehrsunfall', '05': 'häuslicher Unfall', '06': 'sonstiger Unfall', '07': 'Kriegs-, Wehr- oder Zivildienst, Gewalttat', '09': 'sonstige Krankheit', '10': 'sonstige Ursache' };
  // Was der Vordruck fragt (fehlende) und wie viele Zeilen er hat. DB = Datenblatt für alle übrigen Länder
  var LAND = {
    BY: { lage: 1, ursache: 1, rente: 1, ausweis: 1, diabetes: 1, s: 8, a: 4, k: 3 }, BE: { merk: 1, neu: 1, diabetes: 1, sorge: 1, s: 4 }, BB: { merk: 1, rente: 1, ausweis: 1, frueher: 1, erwerb: 1, s: 6, a: 3, k: 3, r: 1 },
    HE: { merk: 1, neu: 1, diabetes: 1, frueher: 1, erwerb: 1, s: 8, a: 6, k: 6 }, NI: { merk: 1, neu: 1, ursache: 1, rente: 1, erwerb: 1, sorge: 1, s: 5 }, DB: { merk: 1, neu: 1, ursache: 1, rente: 1, ausweis: 1, frueher: 1, erwerb: 1, sorge: 1 }
  };
  function form(land) { return LAND[land] ? land : 'DB'; }
  function formulare(a, land) { return (a.personen || []).map(function (p, i) { return { vordruck: 'SB-' + form(land), person: i }; }).filter(function (f) { return (a.personen[f.person].sb || {}).antrag === 'ja'; }); }

  // ---------- Bausteine ----------
  function haus(a) { var p = (a.personen || [])[0] || {}; return (p.jn || {}).keinWohnsitz !== 'ja' && txt(p.str) && txt(p.nr) && A().plz(p.plz) && txt(p.ort) ? { str: txt(p.str), nr: txt(p.nr), plz: A().plz(p.plz), ort: txt(p.ort) } : null; }
  function wo(o) { return txt(o.str) && A().plz(o.plz) && txt(o.ort) ? txt(o.str) + ', ' + A().plz(o.plz) + ' ' + txt(o.ort) : ''; } // Arzt, Klinik
  function heisst(o) { return txt(o.praxis) || txt(txt(o.vor) + ' ' + txt(o.nach)); }
  function voll(o) { return !heisst(o) ? '' : wo(o) ? heisst(o) + ', ' + wo(o) : o.anschriftUnbekannt === true ? heisst(o) : ''; }
  function stoer(g) { return (Array.isArray(g.stoerungen) ? g.stoerungen : []).filter(function (x) { return txt(x.text); }); }
  // Kennung → heutige Zeilennummer (0 = gibt es nicht mehr); Zahlen aus älteren Akten bleiben
  function nummern(o, g) { var s = stoer(g); return (Array.isArray(o.nr) ? o.nr : []).map(function (x) { return typeof x === 'number' ? (x >= 1 && x <= s.length ? x : 0) : s.map(function (y) { return y.id || ''; }).indexOf(x || '-') + 1; }); }
  function nrOk(o, g) { var n = nummern(o, g); return n.length > 0 && n.every(Boolean); }
  // Vergibt jeder Krankheit eine feste, nie wiederverwendete Kennung und stellt Zeilennummern älterer Akten darauf um. Vor jedem Ändern der Liste aufrufen
  function kennungen(g) {
    var l = Array.isArray(g.stoerungen) ? g.stoerungen : [], s; l.forEach(function (x) { g.sZaehler = Math.max(g.sZaehler || 0, +String(x.id || '').slice(1) || 0); }); l.forEach(function (x) { if (!x.id) { g.sZaehler = (g.sZaehler || 0) + 1; x.id = 's' + g.sZaehler; } }); s = stoer(g);
    [].concat(g.aerzte || [], g.kliniken || []).forEach(function (o) { if (Array.isArray(o.nr)) o.nr = o.nr.map(function (x) { return typeof x === 'number' ? (s[x - 1] || {}).id : x; }).filter(Boolean); }); return g;
  }
  function zeilen(l) { return Array.isArray(l) ? l.filter(function (o) { return heisst(o) || txt(o.str) || txt(o.ort); }) : []; }
  function gut(l, g) { return zeilen(l).filter(function (o) { return voll(o) && nrOk(o, g); }).map(function (o) { return Object.assign({}, o, { nr: nummern(o, g).sort(function (x, y) { return x - y; }) }); }); }
  function wahl(l, erlaubt) { var x = Array.isArray(l) ? erlaubt.filter(function (k) { return l.indexOf(k) >= 0; }) : []; return x.length ? x : Array.isArray(l) && l.indexOf('keine') >= 0 ? ['keine'] : []; }
  // Erwerbstätig: angestellt oder selbständig; „nein“ nur, wenn beides verneint ist
  function erwerb(p) { var g = p.sb || {}, s = jn((p.jn || {}).selbstJetzt); return jn(g.erwerb) || (p.arbeit === 'ja' || s === 'ja' ? 'ja' : p.arbeit === 'nein' && s === 'nein' ? 'nein' : ''); }
  // Eltern: ohne eigene Angaben die antragstellende Person, wenn das Kind in der Akte ihr eigenes ist
  function vertretung(a, i) {
    var p = a.personen[i], v = (p.sb || {}).vertretung || {}, ich = a.personen[0]; if (['eltern', 'vormund', 'bevollmaechtigt', 'betreuung'].indexOf(v.art) < 0) return null;
    var q = v; if (i && v.art !== 'eltern' && v.ich === 'ja') { q = haus(a) || {}; q.nach = ich.nach; q.vor = ich.vor; q.tel = ich.tel; } else if (v.art === 'eltern' && i && p.rolle === 'kind' && p.beziehung === 'leiblich' && !txt(v.nach) && !txt(v.vor) && haus(a)) { q = haus(a); q.nach = ich.nach; q.vor = ich.vor; q.tel = ich.tel; }
    return { art: v.art, sorge: v.art === 'eltern' && /^(gemeinsam|allein)$/.test(v.sorge) ? v.sorge : '', p: q, ok: vertreterOk(q) };
  }
  function vertreterOk(q) { return !!(txt(q.nach) && txt(q.vor) && txt(q.str) && txt(q.nr) && A().plz(q.plz) && txt(q.ort)); }
  function vertreterText(q) { return txt(q.nach) + ', ' + txt(q.vor) + ', ' + txt(q.str) + ' ' + txt(q.nr) + ', ' + A().plz(q.plz) + ' ' + txt(q.ort); }
  function tagMonat(v) { return A().datum(v) || (/^(0?[1-9]|1[0-2])\/(19|20)\d\d$/.test(txt(v)) ? txt(v) : ''); }
  var PSTAND = ['kein', 'sozialamt', 'laeuft', 'abgelehnt', 'bewilligt'], RSTAND = ['kein', 'laeuft', 'abgelehnt', 'bewilligt'];
  function stand(o, liste) { o = o || {}; return liste.indexOf(o.stand) >= 0 ? o.stand : ''; }

  // STAND: Behandlungen, Pflege, Rente, Erwerbstätigkeit und Lage ändern sich. Sie gelten im Kalendermonat ihrer Bestätigung (bestaetige()); danach eine Frage „noch aktuell?“ (id 'stand'), bis dahin nichts davon eintragen
  function frisch(stand, tag) { var a = String(stand || ''), b = String(tag || ''); return /^\d{4}-\d{2}-\d{2}$/.test(a) && /^\d{4}-\d{2}-\d{2}$/.test(b) && a <= b && a.slice(0, 7) === b.slice(0, 7); }
  function bestaetige(a, i, tag) { var p = (a.personen || [])[i]; if (p) (p.sb = p.sb || {}).stand = tag; }
  function aktuell(a, tag) {
    if (formulare(a, 'DB').every(function (f) { return frisch(a.personen[f.person].sb.stand, tag); })) return a; var b = JSON.parse(JSON.stringify(a));
    formulare(b, 'DB').forEach(function (f) { var p = b.personen[f.person]; if (frisch(p.sb.stand, tag)) return; ['lage', 'diabetes', 'erwerb', 'hausarzt', 'aerzte', 'aerzteKeine', 'kliniken', 'klinikenKeine', 'pflege', 'rente', 'vertretung', 'vertretung2'].forEach(function (k) { delete p.sb[k]; }); delete p.arbeit; if (p.jn) delete p.jn.selbstJetzt; }); return b;
  }
  // Anderer Mensch auf derselben Karte: seine Gesundheitsangaben sind weg. Andere Person auf der ersten Karte: „Bist du der Vormund?“ und das Sorgerecht der Eltern ohne eigenen Namen meinten den alten Menschen
  var BEREICHE = [{ bereich: 'sb', alt: function (a) { return (a.personen || []).map(function (p) { return p.sb; }); }, weg: function (a, w) {
    var ich = (a.personen || [])[0] || {}, neu = w.karten.indexOf(ich.id) >= 0;
    (a.personen || []).forEach(function (p) { var v = (p.sb || {}).vertretung; if (w.karten.indexOf(p.id) >= 0) delete p.sb; else if (neu && v) { delete v.ich; if (v.art === 'eltern' && !txt(v.nach) && !txt(v.vor)) { delete v.sorge; delete p.sb.vertretung2; } } });
  } }];
  function aufraeumen(a) { return PS().aufraeumen(a, BEREICHE); }
  function gueltige(a, tag) { return aktuell(PS().passend(a, BEREICHE), tag); }
  function ohneWohnung(a) { return (((a.personen || [])[0] || {}).jn || {}).keinWohnsitz === 'ja'; }

  function artOk(g, land) { return g.art === 'erst' || g.art === 'aenderung' || (g.art === 'merkzeichen' && land === 'BB'); }

  // ---------- Was noch fehlt: [{ id, seite, person, grund? }] ----------
  function fehlende(a, tag, land) {
    var aus = PS().offene(a, BEREICHE); a = PS().passend(a, BEREICHE, true); var F = LAND[form(land)], K = A(), l = formulare(a, land); if (!l.length) return aus.concat({ id: 'antrag', seite: 'sbWer' });
    l.forEach(function (f) {
      var i = f.person, p = a.personen[i], g = p.sb, x = K.alter(p.geb, tag), dazu = function (id, seite, grund) { var y = { id: id, seite: seite, person: i }; if (grund) y.grund = grund; aus.push(y); };
      ['nach', 'vor', 'staat'].forEach(function (k) { if (!txt(p[k])) dazu(k, 'person'); }); if (!K.datumLage(p.geb, 'vor', tag)) dazu('geb', 'person'); if (!haus(a) && !ohneWohnung(a)) dazu('anschrift', 'person'); if (!frisch(g.stand, tag)) dazu('stand', 'sbAntrag', g.stand ? 'veraltet' : '');
      if (!artOk(g, land)) dazu('art', 'sbAntrag'); if (F.frueher && !jn(g.frueher)) dazu('frueher', 'sbAntrag'); if (F.frueher && /^(aenderung|merkzeichen)$/.test(g.art) && g.frueher === 'nein') { dazu('frueher', 'sbAntrag', 'widerspruch'); dazu('art', 'sbAntrag', 'widerspruch'); } // beide Seiten zeigen
      if (F.ausweis && !jn(g.ausweis)) dazu('ausweis', 'sbAntrag'); if (F.erwerb && !erwerb(p) && !(x !== null && x < 15)) dazu('erwerb', 'sbAntrag');
      if (F.merk && !wahl(g.merk, MERK).length) dazu('merk', 'sbMerkzeichen'); if (F.lage && !wahl(g.lage, LAGE).length) dazu('lage', 'sbMerkzeichen');
      var s = stoer(g); if (!s.length) dazu('stoerungen', 'sbGesundheit'); if (F.diabetes && ['ja', 'nein', 'entfaellt'].indexOf(g.diabetes) < 0) dazu('diabetes', 'sbGesundheit');
      if (F.neu && g.art === 'aenderung' && s.some(function (y) { return y.neu !== 'neu' && y.neu !== 'verschlimmert'; })) dazu('neu', 'sbGesundheit'); if (F.ursache && s.some(function (y) { return !URSACHE[y.ursache]; })) dazu('ursache', 'sbGesundheit');
      var h = g.hausarzt || {}; if (h.keiner !== true && !voll(h)) dazu('hausarzt', 'sbAerzte');
      ['aerzte', 'kliniken'].forEach(function (k) { var z = zeilen(g[k]); if (z.length ? z.some(function (y) { return !(voll(y) && nrOk(y, g)); }) : g[k + 'Keine'] !== true) dazu(k, 'sbAerzte'); else if (z.length && g[k + 'Keine'] === true) dazu(k, 'sbAerzte', 'widerspruch'); });
      var ps = stand(g.pflege, PSTAND); if (!ps || (ps === 'bewilligt' && !/^[1-5]$/.test(txt(g.pflege.grad)))) dazu('pflege', 'sbStellen'); if (F.rente && !stand(g.rente, RSTAND) && !(x !== null && x < 15)) dazu('rente', 'sbStellen'); // Rente wegen Erwerbsminderung gibt es für Kinder nicht
      var va = (g.vertretung || {}).art, v = vertretung(a, i); if (!v && va !== 'keine' && va !== 'anders') dazu('vertretung', 'sbVertretung'); var u = g.vertretung || {}; if (v && i && v.art !== 'eltern' && u.ich !== 'ja' && u.ich !== 'nein' && !txt(u.nach) && !txt(u.vor)) dazu('vertretungIch', 'sbVertretung'); else if (v && u.ich === 'ja' && i) ['nach', 'vor'].forEach(function (k) { if (!txt(a.personen[0][k])) aus.push({ id: k, seite: 'person', person: 0 }); }); else if (v && !v.ok && !(ohneWohnung(a) && txt(v.p.nach) && txt(v.p.vor))) dazu('vertretungPerson', 'sbVertretung'); if (v && F.sorge && v.art === 'eltern' && !v.sorge) dazu('sorge', 'sbVertretung');
      if (x !== null && va && (x < 18) !== /^(eltern|vormund|anders)$/.test(va)) dazu('vertretung', 'sbVertretung', 'widerspruch'); // unter 18: Eltern oder Vormund; Erwachsene nie. Pflegeeltern und selbst ab 15: nicht geklärt → 'anders'
    });
    return aus;
  }

  // ---------- Einträge: { k, wert } Text, { k } Kreuz ----------
  // Zusammengehöriges trägt denselben Kopf vor „_“ (a1_, k1_, h_, v_ …): Passt ein Teil nicht, lässt fuellen() die ganze Gruppe leer
  function eintraege(a, privat, tag, land, i) {
    a = gueltige(a, tag);
    var L = form(land), F = LAND[L], K = A(), aus = [], p = (a.personen || [])[i], g = (p || {}).sb || {}; aus.art = 'SB-' + L; if (!p || g.antrag !== 'ja' || L === 'DB') return aus;
    var t = function (k, v) { v = txt(v); if (v) aus.push({ k: k, wert: v }); }, x = function (k, an) { if (an !== false) aus.push({ k: k }); }, ja = function (k, v) { if (jn(v)) x(k + (v === 'ja' ? 'j' : 'n')); };
    var pr = K.privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }, q = (pr.personen || {})[p.id] || {}, an = haus(a), erst = g.art === 'erst', aend = g.art === 'aenderung', s = stoer(g);
    x('erst', erst); x('aend', aend); if (aend || g.frueher === 'ja') { t('behoerde', g.behoerde); t('az', g.az); } ja('fr', g.frueher);
    t('nach', p.nach); t('vor', p.vor); t('name', txt(p.nach) && txt(p.vor) ? (L === 'NI' ? txt(p.nach) + ', ' + txt(p.vor) : txt(p.vor) + ' ' + txt(p.nach)) : ''); t('gebname', p.geburtsname); t('geb', K.datumLage(p.geb, 'vor', tag)); if ('wmdk'.indexOf(q.geschlecht || '-') >= 0) x('g_' + q.geschlecht); t('staat', p.staat); t('tel', p.tel);
    if (an) { t('str', an.str); t('nr', an.nr); t('plz', an.plz); t('ort', an.ort); t('strnr', an.str + ' ' + an.nr); t('plzort', an.plz + ' ' + an.ort); t('anschrift', an.str + ' ' + an.nr + ', ' + an.plz + ' ' + an.ort); }
    ja('erw', erwerb(p)); x('abhaengig', p.arbeit === 'ja' && !!txt(p.ag) && !/landesamt für gesundheit|lageso|auswärtig/i.test(p.ag) && jn((p.jn || {}).selbstJetzt) !== 'ja');
    var v = vertretung(a, i); if (v && v.ok) {
      var gv = v.art === 'eltern' || v.art === 'vormund', kopf = L === 'BY' && gv ? 'e_' : 'v_', o = v.p; if (v.sorge) x('sorge_' + v.sorge);
      if (L === 'BE') t(v.art === 'eltern' ? 'e_voll' : 'v_voll', vertreterText(o)); else { t(kopf + 'nach', o.nach); t(kopf + 'vor', o.vor); t(kopf + 'nachvor', txt(o.nach) + ', ' + txt(o.vor)); t(kopf + 'str', o.str); t(kopf + 'nr', o.nr); t(kopf + 'plz', o.plz); t(kopf + 'ort', o.ort); t(kopf + 'strnr', txt(o.str) + ' ' + txt(o.nr)); t(kopf + 'plzort', o.plz + ' ' + txt(o.ort)); t(kopf + 'tel', o.tel); }
      if (!(L === 'BY' && gv) && !(L === 'BE' && v.art === 'eltern')) x(kopf + 'art_' + v.art);
      if (L === 'BE' && v.sorge === 'gemeinsam' && vertreterOk(g.vertretung2 || {})) t('e2_voll', vertreterText(g.vertretung2));
    }
    // Bayern: Neben den Feldern für die Unterschrift steht, wer unterschreibt. „Ich selbst“ ist beantwortet → Kreuz; Unterschrift und Datum bleiben leer (Zweitprüfung 28.12.2026)
    if (L === 'BY' && (g.vertretung || {}).art === 'keine' && K.alter(p.geb, tag) >= 18) { // Minderjährige unterschreiben nicht selbst
      x('un_ich'); x('un_ich2'); }
    (F.lage ? wahl(g.lage, LAGE) : wahl(g.merk, MERK)).forEach(function (m) { if (m !== 'keine') x('mk_' + m); }); x('awj', g.ausweis === 'ja'); x('awn', g.ausweis === 'nein'); if (jn(g.diabetes)) ja('db', g.diabetes);
    s.slice(0, F.s).forEach(function (y, n) { var z = 's' + (n + 1) + '_'; t((L === 'BB' ? (erst ? 'e' : aend ? 'n' : '') : '') + z + 'text', L === 'BB' && !erst && !aend ? '' : y.text); x(z + 'neu', y.neu === 'neu'); x(z + 'schlimmer', y.neu === 'verschlimmert'); if (URSACHE[y.ursache]) t(z + 'ursache', y.ursache); });
    var h = g.hausarzt || {}; if (voll(h)) person('h_', h); if (voll(h)) t('h_besuch', h.besuch);
    function person(z, y) { t(z + 'voll', voll(y)); t(z + 'nach', txt(y.nach) || heisst(y)); if (txt(y.nach)) t(z + 'vor', y.vor); t(z + 'name', heisst(y)); if (!wo(y)) return; t(z + 'adr', wo(y)); t(z + 'str', y.str); t(z + 'plzort', A().plz(y.plz) + ' ' + txt(y.ort)); }
    function rest(z, y) { var st = txt(y.station), m2 = st && (L === 'BE' || L === 'BY') ? { praxis: heisst(y) + ', ' + (/^\w{1,3}$/.test(st) ? 'Station ' : '') + st, str: y.str, plz: y.plz, ort: y.ort, anschriftUnbekannt: y.anschriftUnbekannt } : y; person(z, m2); t(z + 'fach', y.fach); t(z + 'besuch', y.besuch); t(z + 'station', y.station); t(z + 'zeit', y.zeit); if (L !== 'BY' || y.nr.length === 1) t(z + 'nr', y.nr.join(', ')); y.nr.forEach(function (m) { x(z + 'zu' + m); }); ja(z + 'h', y.beimHausarzt); x(z + 'amb', y.art === 'ambulant'); x(z + 'sta', y.art === 'stationaer'); if (y.art === 'ambulant' || y.art === 'stationaer') t(z + 'art', y.art === 'ambulant' ? 'ambulant' : 'stationär'); if (y.reha === true) { t(z + 'traeger', y.traeger); t(z + 'vnr', y.vnr); } }
    var ae = gut(g.aerzte, g), kl = gut(g.kliniken, g), reha = kl.filter(function (y) { return y.reha === true; }), kh = kl.filter(function (y) { return y.reha !== true; }), fuer = function (l, n) { return l.filter(function (y) { return y.nr.indexOf(n) >= 0; }); };
    if (L === 'BE') s.slice(0, F.s).forEach(function (y, n) { [['a', ae], ['k', kh], ['r', reha]].forEach(function (w) { var e = fuer(w[1], n + 1)[0]; if (e) rest('p' + (n + 1) + w[0] + '_', e); }); });
    else if (L === 'NI') s.slice(0, F.s).forEach(function (y, n) { t('s' + (n + 1) + '_bei', fuer(ae.concat(kl), n + 1).map(function (e) { return voll(e); }).join('; ')); });
    else { ae.slice(0, F.a).forEach(function (y, n) { rest('a' + (n + 1) + '_', y); }); (F.r ? kh : kl).slice(0, F.k).forEach(function (y, n) { rest('k' + (n + 1) + '_', y); }); if (F.r && reha.length === 1) rest('r1_', reha[0]); if (L === 'BY' && reha.length === 1 && kl.indexOf(reha[0]) < F.k) { t('traeger', reha[0].traeger); t('traegerNr', reha[0].vnr); } }
    var pf = g.pflege || {}, ps = stand(pf, PSTAND), beiKasse = /^(laeuft|abgelehnt|bewilligt)$/.test(ps); if (ps && ps !== 'sozialamt') x('pf_' + ps); x('pf_ja', beiKasse || ps === 'sozialamt'); x('pf_antrag', beiKasse);
    if (beiKasse) { if (L !== 'BE' || ps === 'laeuft') t('pf_am', K.datum(pf.am)); // Berlin: Datum gehört nur zu „noch keinen Pflegegrad, aber beantragt“
       t('pf_kasse', pf.kasse || p.kasse); t('pf_vnr', pf.vnr || (p.pg || {}).vnr); if (ps === 'laeuft') t('pf_untersuchung', K.datum(pf.untersuchung)); if (ps === 'bewilligt' && (L !== 'BE' || pf.gutachten === 'ja')) { if (/^[1-5]$/.test(txt(pf.grad))) { t('pf_grad', pf.grad); // Berlin: Grad und Datum gehören zum Kästchen „Ich habe ein Pflegegutachten“, nie ohne dieses Kreuz
      x('pf_grad' + txt(pf.grad)); if (pf.gutachten === 'ja') x('pf_gutachten'); } t('pf_ab', tagMonat(pf.ab)); } }
    var r = g.rente || {}, rs = stand(r, RSTAND); if (rs) x('rt_' + rs); x('rt_antrag', !!rs && rs !== 'kein'); if (rs && rs !== 'kein') { t('rt_am', K.datum(r.am)); t('rt_traeger', r.traeger); t('rt_vnr', r.vnr); if (rs === 'laeuft') t('rt_untersuchung', K.datum(r.untersuchung)); if (rs === 'bewilligt') t('rt_ab', tagMonat(r.ab)); }
    var nicht = FASSUNGEN.filter(function (y) { return y.art === aus.art; })[0].nicht, neu = aus.filter(function (e) { return !nicht.test(e.k); }); neu.art = aus.art; return neu;
  }

  // ---------- Was SoLo nicht einträgt (Kürzel für die Oberfläche); ergebnis = Rückgabe von fuellen() ----------
  var IMMER = { BY: ['gdbErwartung', 'gehhilfen', 'schmerztagebuch', 'hoertest', 'blindengeld', 'behandlungGeplant', 'grenzarbeit', 'passfoto', 'erwerbFreiwillig', 'einschraenkungAuskunft'], BE: ['schweigepflichtVerfahren', 'kontaktmoeglichkeit', 'arbeitgeber', 'sonderfahrdienst', 'gutachtenAndere', 'kenntnisnahme'],
    BB: ['aktenzeichen', 'titel', 'email', 'informationsmaterial', 'beigefuegt', 'einschraenkungAuskunft'], HE: ['einschraenkungErklaerung', 'email', 'bemerkungen', 'amtWaehlen', 'tagebuecher', 'sehhilfe', 'blindengeld', 'beigefuegt', 'datenweitergabe'], NI: ['weitereStoerungen', 'blindengeld', 'tagebuecher', 'unterlagenHausarzt', 'beigefuegt', 'datenweitergabe', 'einschraenkungAuskunft'], DB: [] };
  function v0(a, i) { var v = vertretung(a, i); return !!v && !v.ok; }
  function vonHand(a, privat, tag, land, i, ergebnis) {
    a = gueltige(a, tag); var L = form(land), F = LAND[L], p = a.personen[i], g = p.sb || {}, aus = ['unterschrift', 'schweigepflicht', 'steuerId', 'rueckwirkend', 'ausschluss', 'andereStellen'].concat(IMMER[L]), l = eintraege(a, privat, tag, land, i), K = A(), dazu = function (k) { if (aus.indexOf(k) < 0) aus.push(k); };
    var pr = K.privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || {}; if (!/^[wmdk]$/.test(((pr.personen || {})[p.id] || {}).geschlecht || '') ) dazu('geschlecht'); if (!haus(a)) dazu('anschrift'); if (v0(a, i)) dazu('vertretungPerson'); if (!txt(p.geburtsname)) dazu('geburtsname'); if (!txt(p.tel)) dazu('telefon');
    if (txt(p.staat) && !/^deutsch/i.test(txt(p.staat))) dazu('aufenthaltstitel'); if (/^(aenderung|merkzeichen)$/.test(g.art) || g.frueher === 'ja') { if (!txt(g.behoerde) && L !== 'BY') dazu('offen:behoerde'); if (!txt(g.az)) dazu('offen:az'); } if (L === 'HE' && (/^(aenderung|merkzeichen)$/.test(g.art) || g.frueher === 'ja')) dazu('bisherigerGdb');
    if ((g.vertretung || {}).art === 'anders') dazu('vertretungKlaeren'); if (g.art === 'merkzeichen') dazu('merkzeichenNur');
    var v = vertretung(a, i); if (L === 'NI' && (/^(aenderung|merkzeichen)$/.test(g.art) || g.frueher === 'ja')) dazu('anschriftFruehereBehoerde');
    if (v) { dazu('nachweisVertretung'); if (L === 'BY' && v.art === 'betreuung') dazu('betreuerBis'); if (L === 'BB' || L === 'HE') dazu('emailVertretung'); if (L === 'BB') dazu('titelVertretung'); if (L === 'NI' && v.art === 'bevollmaechtigt') dazu('schweigepflichtPersoenlich'); // Punkt 9: nicht von Bevollmächtigten zu unterschreiben
      if (L !== 'BE' && L !== 'NI') dazu('geschlechtVertretung'); if (v.sorge === 'gemeinsam') { dazu('unterschriftEltern'); if (L !== 'BE' && L !== 'DB') dazu('zweiterElternteil'); else if (!vertreterOk(g.vertretung2 || {})) dazu('offen:vertretung2'); } if (v.art === 'eltern') dazu('sorgeErklaerung'); }
    var s = stoer(g), ae = gut(g.aerzte, g), kl = gut(g.kliniken, g), reha = kl.filter(function (y) { return y.reha === true; }), kh = kl.length - reha.length; if (F.s && s.length > F.s) dazu('mehrStoerungen');
    if (F.a && (ae.length > F.a || (F.r ? kh : kl.length) > F.k)) dazu('mehrBehandlungen'); if ((L === 'BB' || L === 'BY') && reha.length > 1) dazu('reha'); if (L === 'BY' && ae.concat(kl).some(function (y) { return y.nr.length > 1; })) dazu('zuNummer');
    if (L === 'BE' && s.some(function (y, n) { return [ae, reha, kl.filter(function (z) { return z.reha !== true; })].some(function (w) { return w.filter(function (z) { return z.nr.indexOf(n + 1) >= 0; }).length > 1; }); })) dazu('mehrBehandlungen');
    if (ae.concat(kl, g.hausarzt && g.hausarzt.keiner !== true && heisst(g.hausarzt) ? [g.hausarzt] : []).some(function (y) { return !wo(y); })) dazu('anschriftPraxis');
    if (ae.length < zeilen(g.aerzte).length || kl.length < zeilen(g.kliniken).length || (g.hausarzt && g.hausarzt.keiner !== true && !voll(g.hausarzt)) || ae.some(function (y) { return !txt(y.fach) || !txt(y.besuch) || !jn(y.beimHausarzt); }) || kl.some(function (y) { return !txt(y.zeit) || !jn(y.beimHausarzt) || (L !== 'BY' && y.reha !== true && !txt(y.station)) || (y.reha === true && !(txt(y.traeger) && txt(y.vnr))); })) dazu('behandlungRest');
    var pf = g.pflege || {}, ps = stand(pf, PSTAND); if (ps === 'sozialamt') dazu('pflegeSozialamt'); else if (ps && ps !== 'kein') { if (!txt(pf.vnr || (p.pg || {}).vnr) || (ps === 'bewilligt' && !tagMonat(pf.ab)) || (ps === 'laeuft' && !K.datum(pf.untersuchung)) || !K.datum(pf.am) || L === 'HE') dazu('pflegeRest'); dazu('anschriftPflegekasse'); if (L === 'BE' && (ps === 'abgelehnt' || (ps === 'bewilligt' && pf.gutachten !== 'ja'))) dazu('pflegegutachten'); }
    if (F.rente && stand(g.rente, RSTAND) && g.rente.stand !== 'kein' && !(txt(g.rente.traeger) && txt(g.rente.vnr) && (K.datum(g.rente.am) || g.rente.stand !== 'laeuft') && (g.rente.stand !== 'bewilligt' || tagMonat(g.rente.ab)))) dazu('renteRest'); if (L === 'NI') { if (stand(g.rente, RSTAND) && g.rente.stand !== 'kein') dazu('begutachtungRente'); }
    if (L !== 'DB') { var alleF = FASSUNGEN.filter(function (y) { return y.art === 'SB-' + L; }), fa = alleF.filter(function (y) { return ergebnis && y.id === ergebnis.fassung; })[0] || alleF[0], wa = nach('SB-' + L).ziel; l.forEach(function (e) { if (!fa.felder[e.k] && (fa.wiederholt || []).indexOf(e.k) < 0 && !wa(e)) dazu('feld:' + e.k); }); }
    if (ergebnis) { (ergebnis.zuLang || []).forEach(function (k) { dazu('zuLang:' + k); }); (ergebnis.ohneFeld || []).forEach(function (k) { dazu('feld:' + k); }); }
    return aus;
  }

  // ---------- Datenblatt für alle Länder: { zeilen: [{ gruppe, name, wert }], fehlt } ----------
  function datenblatt(a, privat, tag, land) {
    var roh = a; a = gueltige(a, tag); var z = [], K = A(), pr = K.privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }, an = haus(a), gruppe = '', t = function (n, v) { v = txt(v); if (v) z.push({ gruppe: gruppe, name: n, wert: v }); }, alleF = formulare(a, 'DB');
    alleF.forEach(function (f) {
      var p = a.personen[f.person], g = p.sb, zu = alleF.length > 1 ? ' (' + txt(txt(p.vor) + ' ' + txt(p.nach)) + ')' : '', q = (pr.personen || {})[p.id] || {}, v = vertretung(a, f.person), m = wahl(g.merk, MERK);
      gruppe = 'Antragstellende Person' + zu; t('Nachname', p.nach); t('Vorname', p.vor); t('Geburtsname', p.geburtsname); t('Geburtsdatum', K.datumLage(p.geb, 'vor', tag)); t('Geschlecht', { w: 'weiblich', m: 'männlich', d: 'divers', k: 'keine Angabe' }[q.geschlecht]); t('Staatsangehörigkeit', p.staat); if (an) t('Anschrift', an.str + ' ' + an.nr + ', ' + an.plz + ' ' + an.ort); t('Telefon', p.tel); t('Erwerbstätig', erwerb(p));
      gruppe = 'Antrag' + zu; t('Art', { erst: 'erste Feststellung', aenderung: 'Änderung (verschlimmert oder neu hinzugekommen)', merkzeichen: 'nur Merkzeichen' }[g.art]); t('Früherer Antrag', jn(g.frueher)); if (/^(aenderung|merkzeichen)$/.test(g.art) || g.frueher === 'ja') { t('Frühere Behörde', g.behoerde); t('Aktenzeichen', g.az); } t('Schwerbehindertenausweis gewünscht', jn(g.ausweis)); if (m.length) t('Beantragte Merkzeichen', m.join(', '));
      if (v && v.ok) { gruppe = 'Vertretung' + zu; t('Art', { eltern: 'Eltern', vormund: 'Vormundschaft', bevollmaechtigt: 'Vollmacht', betreuung: 'rechtliche Betreuung' }[v.art]); t('Sorgerecht', { gemeinsam: 'gemeinsam', allein: 'allein' }[v.sorge]); t('Name und Anschrift', vertreterText(v.p)); t('Telefon', v.p.tel); if (v.sorge === 'gemeinsam' && vertreterOk(g.vertretung2 || {})) t('Zweiter Elternteil', vertreterText(g.vertretung2)); }
      gruppe = 'Gesundheitsstörungen' + zu; stoer(g).forEach(function (y, n) { t('Nr. ' + (n + 1), txt(y.text) + (URSACHE[y.ursache] ? ' – Ursache: ' + URSACHE[y.ursache] : '') + (y.neu === 'neu' || y.neu === 'verschlimmert' ? ' – ' + y.neu : '')); }); t('Blutzucker-Tagebuch', jn(g.diabetes));
      gruppe = 'Ärztliche Behandlung' + zu; var h = g.hausarzt || {}; t('Hausarztpraxis', h.keiner === true ? 'keine' : voll(h));
      gut(g.aerzte, g).forEach(function (y, n) { t('Ärztin oder Arzt ' + (n + 1), voll(y) + (txt(y.fach) ? ' – ' + txt(y.fach) : '') + (txt(y.besuch) ? ' – letzter Besuch: ' + txt(y.besuch) : '') + ' – zu Nr. ' + y.nr.join(', ') + (jn(y.beimHausarzt) ? ' – Unterlagen beim Hausarzt: ' + y.beimHausarzt : '')); }); if (!zeilen(g.aerzte).length && g.aerzteKeine === true) t('Weitere Ärztinnen und Ärzte', 'keine');
      gut(g.kliniken, g).forEach(function (y, n) { t((y.reha === true ? 'Reha oder Kur ' : 'Krankenhaus ') + (n + 1), voll(y) + (txt(y.station) ? ' – ' + txt(y.station) : '') + (txt(y.zeit) ? ' – ' + txt(y.zeit) : '') + ({ ambulant: ' – ambulant', stationaer: ' – stationär' }[y.art] || '') + ' – zu Nr. ' + y.nr.join(', ') + (jn(y.beimHausarzt) ? ' – Unterlagen beim Hausarzt: ' + y.beimHausarzt : '') + (y.reha === true && txt(y.traeger) ? ' – Kostenträger: ' + txt(y.traeger) + (txt(y.vnr) ? ', Nummer ' + txt(y.vnr) : '') : '')); }); if (!zeilen(g.kliniken).length && g.klinikenKeine === true) t('Krankenhaus und Reha', 'keine');
      var S = { kein: 'kein Antrag gestellt', sozialamt: 'Pflegegeld vom Sozialamt', laeuft: 'Antrag läuft', abgelehnt: 'abgelehnt', bewilligt: 'bewilligt' }, pf = g.pflege || {}, ps = stand(pf, PSTAND), r = g.rente || {}, rs = stand(r, RSTAND);
      gruppe = 'Andere Stellen' + zu; t('Pflegekasse', S[ps]); if (ps && ps !== 'kein' && ps !== 'sozialamt') { t('Name der Pflegekasse', pf.kasse || p.kasse); t('Versichertennummer', pf.vnr || (p.pg || {}).vnr); t('Pflegegrad beantragt am', K.datum(pf.am)); if (ps === 'bewilligt') { t('Pflegegrad', /^[1-5]$/.test(txt(pf.grad)) ? pf.grad : ''); t('Pflegegrad ab', tagMonat(pf.ab)); } }
      t('Rente wegen Erwerbsminderung', S[rs]); if (rs && rs !== 'kein') { t('Rentenversicherungsträger', r.traeger); t('Rentenversicherungsnummer', r.vnr); t('Rente beantragt am', K.datum(r.am)); if (rs === 'bewilligt') t('Rente ab', tagMonat(r.ab)); }
    });
    return { zeilen: z, fehlt: fehlende(roh, tag, land) };
  }

  // ---------- Felder ----------
  function je(f, von, bis, m) { for (var i = von; i <= bis; i++) { var o = m(i); Object.keys(o).forEach(function (k) { f[k] = o[k]; }); } return f; }
  function ohne(f, weg) { weg.forEach(function (k) { delete f[k]; }); return f; }
  function by() {
    var f = { nach: 'A1_Name_surname_nom', vor: 'A1_Vorname_first_name_prénom', geb: 'A1_Geburtsdatum', gebname: 'A1_Geburtsname_abweichend', g_w: 'A2_Geschlecht_weiblich', g_m: 'A2_Geschlecht_männlich', g_d: 'A2_Geschlecht_divers', g_k: 'A2_Geschlecht_kA', tel: 'A2_Telefon_tagsüber', strnr: 'A2_Straße_Hausnummer', plzort: 'A2_PLZ_Ort', staat: 'A3_Staatsangehörigkeit',
      v_art_bevollmaechtigt: 'A7_Art_Vertretung_1', v_art_betreuung: 'A7_Art_Vertretung_2', mk_G: 'B2_Beeinträchtigung_G', mk_aG1: 'B2_Beeinträchtigung_aG_1', mk_aG2: 'B2_Beeinträchtigung_aG_2', mk_B: 'B2_Beeinträchtigung_B', mk_H: 'B2_Beeinträchtigung_H', mk_Bl: 'B2_Beeinträchtigung_BI', mk_RF1: 'B2_Beeinträchtigung_RF_1', mk_Gl: 'B2_Beeinträchtigung_GI', mk_TBl: 'B2_Beeinträchtigung_TBI', mk_RF2: 'B2_Beeinträchtigung_RF_2',
      dbj: 'E_ja_1', dbn: 'E_nein_1', h_voll: 'F1_Name_Anschrift_Arzt', traeger: 'F2_Kostenträger_Rehabehandlung', traegerNr: 'F2_Versicherungsnummer_Anschrift', awn: 'Verzicht auf Schwerbehindertenausweis', un_ich: 'Unterschrift_Antragsteller', un_ich2: 'Unterschrift_Antragsteller_2', name: 'Vor-Nachname', anschrift: 'Anschrift',
      rt_kein: 'G1_RV_kein_Antrag', rt_laeuft: 'G1_RV_läuft', rt_abgelehnt: 'G1_RV_abgelehnt', rt_bewilligt: 'G1_RV_bewilligt', rt_untersuchung: 'G1_RV_Text_1', rt_ab: 'G1_RV_Text_2', rt_traeger: 'G1_RVträger_Name', rt_vnr: 'G1_RV_Versicherungsnummer',
      pf_kein: 'G1_PK_kein_Antrag', pf_laeuft: 'G1_PK_läuft', pf_abgelehnt: 'G1_PK_abgelehnt', pf_bewilligt: 'G1_PK_Pflegegrad', pf_untersuchung: 'G1_PK_Text_1', pf_grad: 'G1_PK_Text_2', pf_ab: 'G1_PK_Text_3', pf_kasse: 'G1_PK_Name', pf_vnr: 'G1_PK_Versicherungsnummer' };
    [['e_', 'A6_'], ['v_', 'A7_']].forEach(function (q) { f[q[0] + 'nach'] = q[1] + 'Name_Vertreter'; f[q[0] + 'vor'] = q[1] + 'Vorname_Vertreter'; f[q[0] + 'tel'] = q[1] + 'Telefon_tagsüber_Vertreter'; f[q[0] + 'strnr'] = q[1] + 'Straße_Hausnummer_Vertreter'; f[q[0] + 'plzort'] = q[1] + 'PLZ_Ort_Vertreter'; });
    je(f, 1, 8, function (i) { var o = {}; o['s' + i + '_text'] = 'Nr ' + i; o['s' + i + '_ursache'] = 'BehinderungUrsache' + i; return o; });
    je(f, 1, 4, function (i) { var o = {}, z = 'a' + i + '_'; o[z + 'name'] = 'F1_N' + i; o[z + 'adr'] = 'F1_A' + i; o[z + 'fach'] = 'FachgebietF1_' + i; o[z + 'nr'] = 'F1_nr_' + i; o[z + 'besuch'] = 'F1_LB_' + i; o[z + 'hj'] = 'F1_ja_' + i; o[z + 'hn'] = 'F1_nein_' + i; return o; });
    return je(f, 1, 3, function (i) { var o = {}, z = 'k' + i + '_'; o[z + 'name'] = 'F2_N' + i; o[z + 'adr'] = 'F2_A' + i; o[z + 'nr'] = 'F2_NR_' + i; o[z + 'zeit'] = 'F2_Datum_' + i; o[z + 'art'] = 'F2_Aufnahme_' + i; o[z + 'hj'] = 'F2_ja_' + i; o[z + 'hn'] = 'F2_nein_' + i; return o; });
  }
  function be() {
    var f = { erst: ['Auswahl1', 'Erstfeststellungsantrag'], aend: ['Auswahl1', 'Neufeststellungsantrag (Ich habe bereits eine Feststellung einer Behörde)'], behoerde: 'Behörde', az: 'Geschäftszeichen', nach: 'Name', vor: 'Vorname', gebname: 'Geburtsname', geb: 'Geburtsdatum', anschrift: 'Meldeadresse Straße Hausnummer Postleitzahl und Ort',
      g_w: ['Auswahl2', 'weiblich'], g_m: ['Auswahl2', 'männlich'], g_d: ['Auswahl2', 'divers'], g_k: ['Auswahl2', 'ohne Angabe'], staat: 'Staatsangehörigkeit', tel: 'Kontaktmöglichkeit freiwillige Angaben wie Telefon oder EMail', abhaengig: ['Auswahl3', 'Ich bin abhängig beschäftigt oder angestellt (keine Selbständigkeit)'],
      v_art_bevollmaechtigt: ['Auswahl4', 'Bevollmächtigung'], v_art_betreuung: ['Auswahl4', 'Rechtliche Betreuung'], v_art_vormund: ['Auswahl4', 'Vormundschaft'], v_voll: 'Name und Anschrift meiner Vertretung:', sorge_gemeinsam: ['Auswahl5', 'Gemeinsames Sorgerecht'], sorge_allein: ['Auswahl5', 'Alleiniges Sorgerecht'],
      e_voll: 'Elternteil 1 Name Vorname und Anschrift gleichzeitig Meldeadresse des Kindes', e2_voll: 'Elternteil 2 Name Vorname und Anschrift', h_voll: 'Hausärztlich in Behandlung bei:', h_besuch: 'letzte Behandlung am', dbj: ['Auswahl8', 'ja'], dbn: ['Auswahl8', 'nein'],
      pf_gutachten: ['Auswahl34', 'Ich habe ein Pflegegutachten mit Pflegegrad'], pf_grad: 'Pflegegrad', pf_ab: 'seit', pf_laeuft: ['Auswahl34', 'Ich habe noch keinen Pflegegrad aber einen beantragt'], pf_am: 'beantragt', pf_kasse: 'Name der Krankenkasse', pf_vnr: 'Meine Versicherungsnummer lautet_5' };
    [['G', 'G  erhebliche Gehbehinderung'], ['aG', 'aG  außergewöhnliche Gehbehinderung'], ['B', 'B  Begleitperson'], ['H', 'H  Hilflosigkeit'], ['Bl', 'Bl  Blindheit'], ['Gl', 'Gl  Gehörlosigkeit'], ['TBl', 'TBl  Taubblindheit'], ['RF', 'RF Ermäßigung von der Rundfunkbeitragspflicht']].forEach(function (q) { f['mk_' + q[0]] = q[1]; });
    return je(f, 1, 4, function (i) {
      var o = {}, h = i > 1 ? '_' + i : '', w = 'Auswahl', b = 3 + 6 * i, g = (i === 1 ? 'Gesundheitsstörung ' : 'Gesundheitstörung ') + i + ' ', z = 'p' + i, zeit = function (n) { return 'Behandlungszeitraum' + (n > 1 ? '_' + n : ''); };
      o['s' + i + '_text'] = 'Gesundheitsstörung Bitte Gesundheitsstörung benennen und für jede eine Seite ausfüllen' + h; o['s' + i + '_neu'] = [w + b, i === 4 ? 'ja' : 'neu']; o['s' + i + '_schlimmer'] = [w + b, i === 4 ? 'nein' : 'verschlimmert']; // Seite 4: Werte heißen dort ja/nein
      o[z + 'a_voll'] = g + 'Hausärztlich in Behandlung bei:'; o[z + 'a_fach'] = 'Fachgebiet' + h; o[z + 'a_besuch'] = 'letzte Behandlung am_' + (i + 1); o[z + 'a_hj'] = [w + (b + 1), 'Ja'];
      o[z + 'k_voll'] = g + 'Krankenhausbehandlung bei'; o[z + 'k_zeit'] = zeit(2 * i - 1); o[z + 'k_amb'] = [w + (b + 3), 'ambulant']; o[z + 'k_sta'] = [w + (b + 3), 'stationär'];
      o[z + 'r_voll'] = g + 'Kurbehandlung oder Reha-Maßnahme bei'; o[z + 'r_zeit'] = zeit(2 * i); o[z + 'r_traeger'] = i === 3 ? 'Name und Anschrift des KostentGesundheitstörung 3 rägers der Kurbehandlung oder Reha-Maßnahme' : g + 'Name und Anschrift des Kostenträgers der Kurbehandlung oder Reha-Maßnahme'; o[z + 'r_vnr'] = 'Meine Versicherungsnummer lautet' + h; return o;
    });
  }
  // FALLE Brandenburg 3.5: Die Felder für Antragsdatum, Pflegegrad und „ab“ zeigen nur leere Kästchen statt Text (Schrift im PDF defekt, am Bild geprüft) → von Hand
  function bb() {
    var k = 'Kontrollkästchen', T = 'Name ohne T te  z B Dr', B = 'Angegebene-Beeinträchtigung-', f = { erst: k + 1, aend: k + 2, awj: k + 12, nach: 'Name', vor: 'Vorname', gebname: 'Geburtsname', geb: 'Geburtsdatum', g_w: k + 66, g_m: k + 67, g_d: k + 68, str: 'Straße', nr: 'Hausnr', plz: 'PLZ', ort: 'Wohnort', tel: 'Telefon Angabe freiwillig', erwj: k + 70, erwn: k + 69, staat: 'Staatsangehörigkeit',
      v_art_eltern: k + 74, v_art_vormund: k + 74, v_art_betreuung: k + 73, v_art_bevollmaechtigt: k + 72, v_nach: 'Name_2', v_vor: 'Vorname_2', v_str: 'Straße_2', v_nr: 'Hausnr_2', v_plz: 'PLZ Wohnort', v_ort: 'Wohnort-2', v_tel: 'Telefon Angabe freiwillig_2', frj: 'Schwerbehindertenrecht-Antrag', behoerde: 'Bei folgender Verwaltungsbehörde',
      h_nach: T, h_vor: 'Vorname_3', h_str: 'Straße HausNr', h_plzort: 'PLZ Praxisort', r1_zeit: 'von  bisRow1_2', r1_voll: 'der Kureinr chtung', r1_nr: 'Wegen der Be einträcht gung  fd Nr Pkt 2der Kureinr chtung', r1_hj: 'Hausarzt-4', r1_traeger: 'des die KurRehaMaßnahme bew genden Le stungsträ gers z B Rentenvers che rungsträger Krankenkasse oder Unfa kasse', r1_vnr: 'Vers cherungsNr',
      pf_kein: 'antrag-abgelehnt-4', pf_antrag: 'antrag-abgelehnt-3', pf_abgelehnt: 'antrag-abgelehnt-2', pf_bewilligt: 'antrag-bewilligt', pf_laeuft: 'antrag-keine-entscheidung', pf_kasse: 'ft', pf_vnr: 'cherungsNr',
      rt_kein: 'Rente-nein-antrag', rt_bewilligt: 'rente-ja-ab', rt_ab: 'Nein der Antrag wurde abgelehnt', rt_abgelehnt: 'rente-antrag-abgelehnt', rt_laeuft: 'rente-entscheidung', rt_traeger: 'Name und Anschr ft des Rentenvers cherungsträgers', rt_vnr: 'Vers cherungsNr_2' };
    [['G', 4], ['Bl', 5], ['H', 6], ['B', 7], ['Gl', 8], ['TBl', 9], ['aG', 10], ['RF', 11]].forEach(function (q) { f['mk_' + q[0]] = k + q[1]; });
    je(f, 1, 6, function (i) { var o = {}; o['es' + i + '_text'] = 'D e nachfolgenden körper chen geistigen undoder seel schen Beeinträchtigungen die m ndestens 6 Monate andauern werden von m r geltend gemacht B tte geben S e nur die Beeinträcht gungen an d e bei der Feststel ung berücks chtigt werden sol en' + i;
      o['ns' + i + '_text'] = 'D e nachfolgenden körper chen geistigen undoder seel schen Beeinträcht gungen haben s ch seit der etzten Feststel ung wesent ch verschlimmert undoder sind neu hinzugetreten B tte geben S e nur die Beeinträcht gungen an d e bei der Feststel ung berücks chtigt werden sol en' + i; return o; });
    [[T + '_2', 'Vorname_4', 'Straße HausNr_2', 'PLZ Praxisort_2', 'Fachr chtung', ['1', '2', '3', '4', '5', '6'], 'Arzt'], [T + '_3', 'Vorname_5', 'Straße HausNr_3', 'PLZ Praxisort_3', 'Fachr chtung_2', ['1-2', '2-2', '3-3', '4-4', '5-5', '6-6'], 'Arzt-2'], ['z B Dr', 'Vorname_6', 'HausNr', 'Praxisort', 'chtung', ['1-3', '2-3', '3-3-4', '4-3', '5-3', '6-3'], 'Arzt-3']]
      .forEach(function (q, n) { var z = 'a' + (n + 1) + '_'; ['nach', 'vor', 'str', 'plzort', 'fach'].forEach(function (y, m) { f[z + y] = q[m]; }); q[5].forEach(function (y, m) { f[z + 'zu' + (m + 1)] = B + y; }); f[z + 'hj'] = B + q[6]; });
    return je(f, 1, 3, function (i) { var o = {}, z = 'k' + i + '_'; o[z + 'zeit'] = 'von  bisRow' + i; o[z + 'voll'] = 'Name und Anschr ft des KrankenhausesRow' + i; o[z + 'station'] = 'Abtei ung StationRow' + i; o[z + 'nr'] = 'Wegen der Be einträcht gung  fd Nr Pkt 2Row' + i; o[z + 'hj'] = 'Hausarzt-' + i; return o; });
  }
  function he(mehr) {
    var A1 = ' Antragsteller', V = ' Vertretung', f = { frj: ['Antrag bereits gestellt', 'ja, Antrag bereits gestellt'], frn: ['Antrag bereits gestellt', 'nein, kein Antrag gestellt'], behoerde: 'Versorgungsamt', az: 'Geschäftszeichen', nach: 'Nachname' + A1, vor: 'Vorname' + A1, geb: 'Geburtsdatum' + A1, gebname: 'Geburtsname' + A1, g_m: ['Geschlecht' + A1, 'm'], g_w: ['Geschlecht' + A1, 'w'], g_d: ['Geschlecht' + A1, 'd'],
      plz: 'PLZ' + A1, ort: 'Wohnort' + A1, staat: 'Staatsangehörigkeit' + A1, erwj: ['Erwerbstätig', 'ja'], erwn: ['Erwerbstätig', 'nein'], v_art_eltern: ['Angaben zur Vertretung', 'bei Minderjährigen'], v_art_bevollmaechtigt: ['Angaben zur Vertretung', 'Bevollmächtigte/r'], v_art_vormund: ['Angaben zur Vertretung', 'Vormund'], v_art_betreuung: ['Angaben zur Vertretung', 'Vormund'],
      v_nach: 'Nachname' + V, v_vor: 'Vorname' + V, v_strnr: 'Straße Hausnummer' + V, v_plz: 'PLZ' + V, v_ort: 'Wohnort' + V, v_tel: 'Telefon' + V, dbj: ['Diabetes mellitus', 'ja'], dbn: ['Diabetes mellitus', 'nein'], h_voll: 'Hausarzt/ärztin Name und Anschrift', pf_kein: 'Leistungen Pflegekasse - nein', pf_ja: 'Leistung Pflegekasse - ja', pf_kasse: 'Pflegekasse/versicherung, Anschrift', pf_vnr: 'Geschäftszeichen andere Stellen' };
    Object.keys(mehr).forEach(function (k) { f[k] = mehr[k]; }); MERK.forEach(function (m) { f['mk_' + m] = 'Merkzeichen - ' + m; }); je(f, 1, 5, function (i) { var o = {}; o['pf_grad' + i] = ['Pflegegrad', String(i)]; return o; });
    je(f, 1, 8, function (i) { var o = {}, z = 's' + i + '_'; o[z + 'text'] = 'Gesundheitsstörung - ' + i; o[z + 'neu'] = 'Gesundheitsstörung ' + i + ' - neu'; o[z + 'schlimmer'] = 'Gesundheitsstörung ' + i + ' - verschlimmert'; return o; });
    return je(f, 1, 6, function (i) { var o = {}, z = 'a' + i + '_', k = 'k' + i + '_', F = 'Facharzt/ärztin '; o[z + 'voll'] = F + 'Name und Anschrift ' + i; o[z + 'fach'] = F + 'Fachrichtung ' + i; o[z + 'besuch'] = F + 'letzte Behandlung ' + i; o[z + 'nr'] = F + 'wg Nr ' + i; o[k + 'voll'] = 'Krankenhaus / Klinik ' + i; o[k + 'station'] = 'Station ' + i; o[k + 'zeit'] = 'Zeitraum ' + i; o[k + 'nr'] = 'Klinik wg Nr ' + i; return o; });
  }
  function ni() {
    var V = ' der Vertretung', R = 'Rentenversicherungsträger', f = { erst: 'Erstantrag', aend: 'Änderungsantrag', behoerde: 'Name der Behörde', az: 'Früheres Aktenzeichen', nach: 'Name', vor: 'Vorname', gebname: 'Geburtsname', strnr: 'Ihre Straße und Hausnummer', plzort: 'Ihre Postleitzahl und Wohnort', tel: 'Ihre Telefonnummer', staat: 'Staatsangehörigkeit', name: 'Ihr Name und Vorname',
      sorge_gemeinsam: 'Gemeinsames Sorgerecht', sorge_allein: 'alleiniges Sorgerecht', v_nachvor: 'Name und Vorname' + V, v_strnr: 'Straße und Hausnummer' + V, v_plzort: 'Postleitzahl und Wohnort' + V, h_voll: 'Name und Anschrift Ihres Hausarztes', pf_antrag: 'Pflegekasse oder Krankenkasse', pf_am: 'Pflegekasse/Krankenkasse beantragt am_af_date', pf_kasse: 'Name und Anschrift Pflegekasse oder Krankenkasse', pf_vnr: 'Aktenzeichen oder Versicherungsnummer Pflegekasse/Krankenkasse',
      rt_antrag: R, rt_traeger: 'Name und Anschrift ' + R, rt_vnr: 'Aktenzeichen oder Versicherungsnummer ' + R };
    MERK.forEach(function (m) { f['mk_' + m] = 'Merkzeichen ' + m; });
    return je(f, 1, 5, function (i) { var o = {}; o['s' + i + '_text'] = i + '. Gesundheitsstörung'; o['s' + i + '_bei'] = i + '. Anschrift Fachärztin/Arzt, Krankenhaus, Reha oder Kurklinik'; return o; });
  }
  // nicht: Schlüssel, nach denen dieser Vordruck nicht fragt (oder die er in anderer Form hat). Alles Übrige ohne Feld meldet vonHand() als „feld:…“
  // wiederholt: Schlüssel ohne eigenes Feld, deren Angabe trotzdem dasteht (nicht als „von Hand“ melden)
  var NICHT_BY = /^(erst|aend|behoerde|fr[jn]|str|nr|plz|ort|erw[jn]|abhaengig|sorge_.*|awj|[ev]_(nachvor|str|nr|plz|ort)|s\d_(neu|schlimmer)|h_(nach|vor|name|adr|str|plzort|besuch)|[ak]\d_(voll|nach|vor|str|plzort|station|zu\d|amb|sta|traeger|vnr)|pf_(ja|antrag|am|grad\d|gutachten)|rt_(antrag|am))$/;
  var NICHT_HE = /^(erst|aend|str|nr|plzort|anschrift|name|abhaengig|sorge_.*|aw[jn]|v_(nachvor|str|nr|plzort)|s\d_ursache|h_(nach|vor|name|adr|str|plzort|besuch)|[ak]\d_(nach|vor|name|adr|str|plzort|zu\d|hj|hn|amb|sta|art|traeger|vnr)|pf_(antrag|laeuft|abgelehnt|bewilligt|am|grad|ab|untersuchung|gutachten)|rt_.*)$/;
  var FASSUNGEN = [
    { id: 'SB-BY-2026-06', art: 'SB-BY', name: 'Antrag auf Feststellung einer Behinderung (ZBFS Nr. 1700)', stand: 'Juni 2026', pruef: [[187, '3c2f373643edd']], felder: by(), nicht: NICHT_BY },
    // Barrierefreie Fassung, dieselben Fragen. Seite 5 hat keine eigenen Felder für Name und Anschrift, sondern wiederholt die von Seite 1 (Name, Vorname, Straße, Ort)
    { id: 'SB-BY-2026-06-BF', art: 'SB-BY', name: 'Antrag auf Feststellung einer Behinderung (ZBFS Nr. 1700)', stand: 'Juni 2026, barrierefreie Datei', pruef: [[189, '1e9db392ee7a12']], felder: ohne(by(), ['name', 'anschrift']), nicht: NICHT_BY, wiederholt: ['name', 'anschrift'], mehrfach: { A1_Name_surname_nom: 2, 'A1_Vorname_first_name_prénom': 2, 'A2_Straße_Hausnummer': 2, A2_PLZ_Ort: 2 } },
    { id: 'SB-BE-2026-02', art: 'SB-BE', name: 'Antrag auf Feststellung einer Behinderung (LAGeSo Berlin)', stand: 'Februar 2026', pruef: [[173, '378217c414db0']], felder: be(), nicht: /^(fr[jn]|str|nr|plz|ort|strnr|plzort|name|erw[jn]|aw[jn]|s\d_ursache|h_(nach|vor|name|adr|str|plzort)|p\d[akr]_(nach|vor|name|adr|str|plzort|nr|zu\d|hn|art)|p\d[akr]_station|p\da_zeit|p\d[kr]_(hj|besuch|fach)|p\dr_(amb|sta)|pf_(kein|ja|antrag|abgelehnt|bewilligt|untersuchung|grad\d)|rt_.*)$/ },
    { id: 'SB-BB-2024-09', art: 'SB-BB', name: 'Antrag nach § 152 SGB IX (LASV Brandenburg)', stand: 'September 2024', pruef: [[174, '6449f1f8ccc6d']], felder: bb(), nicht: /^(frn|strnr|plzort|anschrift|name|abhaengig|sorge_.*|awn|db[jn]|v_(nachvor|strnr|plzort)|s\d_(neu|schlimmer|ursache)|h_(voll|name|adr|besuch)|a\d_(voll|name|adr|besuch|nr|hn)|[kr]\d_(nach|vor|name|adr|str|plzort|zu\d|hn|amb|sta|art)|r1_station|pf_(ja|grad\d|gutachten|untersuchung)|rt_(antrag|am|untersuchung))$/ },
    // Die erste Fassung einer Art ist die, auf die die Adresse in src/antragsweg-app.js zeigt. Bis April 2025 hießen Straße und Telefon im PDF gleich → dort beides von Hand
    { id: 'SB-HE-2026-03', art: 'SB-HE', name: 'Erstfeststellungs-/Änderungsantrag (Hessische Ämter für Versorgung und Soziales)', stand: 'März 2026', pruef: [[189, '1839661599d6ea']], felder: he({ strnr: 'Straße Hausnummer Antragsteller', tel: 'Telefonnummer Antragsteller' }), nicht: NICHT_HE },
    { id: 'SB-HE-2025-04', art: 'SB-HE', name: 'Erstfeststellungs-/Änderungsantrag (Hessische Ämter für Versorgung und Soziales)', stand: 'April 2025', pruef: [[189, '178eadb74cc420']], felder: he({}), nicht: NICHT_HE },
    { id: 'SB-NI-2026-01', art: 'SB-NI', name: 'Antrag nach dem SGB IX (Niedersächsisches Landesamt für Soziales, Jugend und Familie)', stand: 'Januar 2026', pruef: [[84, '157d99d89eb447']], felder: ni(), nicht: /^(fr[jn]|str|nr|plz|ort|anschrift|abhaengig|aw[jn]|db[jn]|v_(nach|vor|str|nr|plz|ort|tel)|h_(nach|vor|name|adr|str|plzort|besuch)|pf_(kein|ja|laeuft|abgelehnt|bewilligt|ab|untersuchung|gutachten|grad\d)|rt_(kein|laeuft|abgelehnt|bewilligt|ab|untersuchung))$/ }
  ];

  // ---------- Füllen: WohngeldAntrag.fuellen, dazu was nur diese Dateien brauchen ----------
  // ziel(e) → [Feldname, Wert]: Auswahllisten (Niedersachsen) und ein Feld, das mehrmals vorkommt und überall dasselbe meint. leeren: amtliche Vorbelegung, die die Person selbst entscheiden muss.
  // Nicht dabei: Felder gleichen Namens mit verschiedener Bedeutung (Hessen Straße/Telefon bis April 2025, Brandenburg Aktenzeichen, Niedersachsen „beantragt am“ bei Rente)
  var URSACHE_NI = { '01': '3 angeborenes Leiden', '02': '1 Arbeitsunfall oder Berufskrankheit', '04': '5 Verkehrsunfall (nicht Arbeitsunfall)', '05': '6 häuslicher Unfall', '06': '7 sonstige oder mehrere Ursachen', '09': '2 Krankheit', '10': '7 sonstige oder mehrere Ursachen' }; // 07 meint in Bayern auch Gewalttaten: von Hand
  // FALLE: „Geschlecht“ und „Erwerbstätigkeit“ zeigen nach dem Füllen den neuen Text, der gespeicherte Wert bleibt aber „bitte auswählen“ (Aufbau der Datei) → von Hand
  var WAHL_NI = { v_art_eltern: ['Ihre Vertretung', 'gesetzliche Vertreter/in'], v_art_vormund: ['Ihre Vertretung', 'gesetzliche Vertreter/in'], v_art_bevollmaechtigt: ['Ihre Vertretung', 'Bevollmächtigte/r'], v_art_betreuung: ['Ihre Vertretung', 'Betreuer/in (gerichtlich bestellt)'] };
  function nach(art) {
    if (art === 'SB-BY') return { ziel: function (e) { return e.k === 'az' && e.wert.length <= 25 ? ['Aktenzeichen', e.wert] : null; }, leeren: [] };
    if (art !== 'SB-NI') return { ziel: function () { return null; }, leeren: [] };
    return { leeren: ['Einverständnis zusätzliche Beeinträchtigungen'], ziel: function (e) {
      if (e.k === 'geb') return ['Ihr Geburtsdatum_af_date', e.wert]; if (e.k === 'pf_grad') return ['Pflegegrad', e.wert]; if (WAHL_NI[e.k]) return WAHL_NI[e.k];
      var m = /^s([1-5])_(neu|schlimmer|ursache)$/.exec(e.k); return !m ? null : m[2] !== 'ursache' ? ['neu oder verschlechtert ' + m[1], m[2] === 'neu' ? 'neu' : 'verschlechtert'] : URSACHE_NI[e.wert] ? ['Ursache ' + m[1], URSACHE_NI[e.wert]] : null; } };
  }
  function zusatz(P, r, ziele, leeren) {
    if (!ziele.length && !leeren.length) return Promise.resolve(r);
    return P.getDocument({ data: new Uint8Array(r.bytes).slice(), isEvalSupported: false, verbosity: 0 }).promise.then(function (doc) {
      var n = [], l = [], i, zu = function () { try { doc.destroy(); } catch (e) { /* schon zu */ } }; for (i = 1; i <= doc.numPages; i++) n.push(i);
      return n.reduce(function (p, x) { return p.then(function () { return doc.getPage(x); }).then(function (g) { return g.getAnnotations(); }).then(function (z) { l = l.concat(z.filter(function (w) { return w.subtype === 'Widget'; })); }); }, Promise.resolve()).then(function () {
        ziele.forEach(function (z) { var t = l.filter(function (w) { return w.fieldName === z[0]; }); if (!t.length || t.some(function (w) { return w.fieldType === 'Ch' && !w.options.some(function (o) { return o.exportValue === z[1]; }); })) throw new Error('feld: ' + z[0]); t.forEach(function (w) { doc.annotationStorage.setValue(w.id, { value: z[1] }); }); });
        l.forEach(function (w) { if (leeren.indexOf(w.fieldName) >= 0) doc.annotationStorage.setValue(w.id, { value: '' }); });
        return doc.saveDocument();
      }).then(function (b) { zu(); r.bytes = b; return r; }, function (e) { zu(); throw e; });
    });
  }
  // Nie halbe Zeilen: Passt ein Teil einer Gruppe nicht ins Feld, bleibt die ganze Gruppe leer und steht in zuLang. Passt der Name der Person nicht, bleibt das ganze Blatt leer (nameZuLang)
  function gruppe(k) { var m = /^(?:[en]?(s\d)|(pf|rt|[akr]\d|p\d[akr]|h|v|e|e2))_/.exec(k); return m ? m[1] || m[2] : /^(str|nr|plz|ort|strnr|plzort|anschrift)$/.test(k) ? 'adr' : ''; }
  function fuellen(P, bytes, liste, zeichner) { // zeichner: src/schriftzug.js, für Buchstaben, die die Schrift des Vordrucks nicht kennt
    var extra = nach(liste.art), teil = function (l) { l.art = liste.art; return l; }, erste = liste.filter(function (e) { return !extra.ziel(e); }), los = function (weg) {
      var name = weg === true, raus = function (e) { return name || weg.indexOf(gruppe(e.k)) >= 0; }, zu = liste.filter(raus).map(function (e) { return e.k; });
      return W().fuellen(P, bytes, teil(erste.filter(function (e) { return !raus(e); })), FASSUNGEN, zeichner).then(function (r) { var fa = FASSUNGEN.filter(function (y) { return y.id === r.fassung; })[0]; r.ohneFeld = r.ohneFeld.filter(function (k) { return (fa.wiederholt || []).indexOf(k) < 0; }); r.zuLang = r.zuLang.concat(zu); if (name) r.nameZuLang = true; return zusatz(P, r, liste.filter(function (e) { return !raus(e) && extra.ziel(e); }).map(extra.ziel), extra.leeren); });
    };
    return W().fuellen(P, bytes, teil(erste), FASSUNGEN, zeichner).then(function (r) {
      if (r.zuLang.some(function (k) { return k === 'nach' || k === 'vor'; })) return los(true);
      var raus = r.zuLang.map(gruppe).filter(Boolean); raus.forEach(function (g) { if (/^s\d$/.test(g)) ['a', 'k', 'r'].forEach(function (x) { raus.push('p' + g.charAt(1) + x); }); }); // Berlin: Behandlung steht auf der Seite der Gesundheitsstörung
      return los(raus);
    });
  }
  return { FASSUNGEN: FASSUNGEN, LAND: LAND, MERK: MERK, LAGE: LAGE, URSACHE: URSACHE, formulare: formulare, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand, datenblatt: datenblatt, gueltige: gueltige, aufraeumen: aufraeumen, bestaetige: bestaetige, kennungen: kennungen, fuellen: fuellen, sonderziel: function (art, e) { return nach(art).ziel(e); } };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = AusweisAntrag;
