// Bayerisches Landespflegegeld aus der Haushaltsakte: je Person ein Antrag. Auftrag David 27.12.2026.
// Vordruck „Antrag auf Landespflegegeld“ des Landesamts für Pflege (46 Felder, Datei vom 03.09.2026), geladen 27.12.2026 von bestellen.bayern.de (Verweis auf lfp.bayern.de/landespflegegeld); lfp.bayern.de liefert dieselbe Datei.
// Recht, Wortlaut gelesen am 27.12.2026 (gesetze-bayern.de, BayLPflGG, Text gilt ab 01.01.2026, zuletzt geändert am 23.12.2025, GVBl. S. 650; dazu FAQ des Landesamts, Stand 03.2026):
//   Art. 2 Abs. 1 Satz 1 Nr. 1 mit Satz 2: am 31. Dezember des Pflegegeldjahres mit alleiniger Wohnung oder Hauptwohnung in Bayern gemeldet; Nr. 2: an mindestens einem Tag des Jahres mindestens Pflegegrad 2; Abs. 2: Pflegegeldjahr = Kalenderjahr;
//   Abs. 3 (Pflegegrad von Pflegekasse, privater Pflegeversicherung oder Sozialamt festgestellt), Art. 3 Abs. 1 (Antrag in Textform bis drei Monate nach Ende des Jahres, auch schon vorher; wirkt fort, solange er nicht zurückgenommen wird), Abs. 2 (Formular soll verwendet werden).
//   FAQ 2.2: Läuft ein Widerspruch gegen den Pflegegrad, den Antrag unvollständig stellen, damit die Frist gewahrt ist. Deshalb: Sperre nur bei einem sicheren „Nein“, sonst Antrag mit Hinweis.
// Jahr: Von Januar bis März sind zwei Jahre möglich (das letzte und das laufende), dann wird gefragt; sonst gilt das laufende.
// Wer unterschreibt: Hinweise C im Vordruck (Betreuung, Vollmacht; Kinder: ein Elternteil als abweichender Antragsteller, bei gemeinsamem Sorgerecht unterschreiben beide).
// Antworten: p.lpg = { antrag, jahr, bayern, schon, pflegegrad, seit, frueher, pgJahr, seitJahr, meldeIch, melde: { str, nr, plz, ort }, schreibt, vertreterIch, vertreter: { vor, nach, str, nr, plz, ort, tel }, konto }. STAND: a.lpg.stand gilt im Kalendermonat.
// Nie: Unterschrift, Datum, Einwilligung zum KI-Training, Kreuze „Anlage liegt bei“. Falle im Vordruck: Das Feld für die E-Mail der vertretenden Person heißt wie die Einwilligung.
var LpgAntrag = (function () {
  'use strict';
  /* global Akte, AntragBogen, FrageBau, Gleich */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var B = typeof AntragBogen !== 'undefined' ? AntragBogen : node ? require('./antrag-bogen.js') : null, txt = B.txt;
  var FB = function () { return typeof FrageBau !== 'undefined' ? FrageBau : node ? require('./frage-bau.js') : null; }, GL = function () { return typeof Gleich !== 'undefined' ? Gleich : node ? require('./gleich.js') : null; };
  var GRUPPEN = { lpgWer: 'Pflegebedürftige Person', lpgPflege: 'Pflegegrad', lpgSteller: 'Wer den Antrag stellt', lpgKonto: 'Konto' };
  // ---------- Jahr ----------
  function zweiJahre(tag) { return /^\d{4}-0[1-3]-/.test(String(tag || '')); }
  function jahr(l, tag) { var j = +String(tag || '').slice(0, 4); return !j ? 0 : !zweiJahre(tag) ? j : (l || {}).jahr === 'vor' ? j - 1 : (l || {}).jahr === 'jetzt' ? j : 0; }
  // Pflegegrad 2 oder mehr an einem Tag des Jahres: 'ja' (jetziger Pflegegrad galt schon), sonst nach der Frage „frueher“: 'ja', 'offen' (Antrag oder Widerspruch läuft), 'nein', '' = noch nicht beantwortet
  function nachJahr(c, v) { var d = A().datum(v), j = jahr(c.l, c.tag); return !!d && !!j && +d.slice(6) > j; }
  function spaeter(c) { return nachJahr(c, c.l.seit); }
  function jetzt(c) { return /^[2-5]$/.test(c.l.pflegegrad) && !spaeter(c); }
  function grad(c) { return jetzt(c) ? 'ja' : /^([2-5]|kein)$/.test(c.l.pflegegrad) ? c.l.frueher || '' : ''; }
  function ort(c) { return /^(ja|weissnicht)$/.test(c.l.bayern) && /^(nein|vorbei)$/.test(c.l.schon); }
  function passt(c) { return ort(c) && /^(ja|offen)$/.test(grad(c)); }
  var F = function (id, g, art, name, mehr) { return B.frage('l', id, g, art, name, mehr); }, PG = { 2: '2', 3: '3', 4: '4', 5: '5' };
  var FRAGEN = [
    F('jahr', 'lpgWer', 'w', 'Jahr', { wahl: { vor: 'das letzte Jahr', jetzt: 'dieses Jahr' }, wenn: function (c) { return zweiJahre(c.tag); } }),
    F('bayern', 'lpgWer', 'w', 'Am 31. Dezember mit einziger Wohnung oder Hauptwohnung in Bayern gemeldet', { wahl: { ja: 'ja', nein: 'nein', weissnicht: 'steht noch nicht fest' }, wenn: function (c) { return !!jahr(c.l, c.tag); } }),
    F('schon', 'lpgWer', 'w', 'Landespflegegeld schon bewilligt', { wahl: { nein: 'nein', ja: 'ja', vorbei: 'ja, der Antrag gilt nicht mehr' }, wenn: function (c) { return /^(ja|weissnicht)$/.test(c.l.bayern); } }),
    F('pflegegrad', 'lpgPflege', 'w', 'Pflegegrad', { wahl: Object.assign({ kein: '1 oder keiner' }, PG), wenn: ort }), F('seit', 'lpgPflege', 'd', 'Diesen Pflegegrad seit', { wenn: function (c) { return ort(c) && /^[2-5]$/.test(c.l.pflegegrad); } }),
    F('frueher', 'lpgPflege', 'w', 'Im Jahr des Antrags an mindestens einem Tag Pflegegrad 2 oder mehr', { wahl: { ja: 'ja', offen: 'noch nicht entschieden', nein: 'nein' }, wenn: function (c) { return ort(c) && (c.l.pflegegrad === 'kein' || (/^[2-5]$/.test(c.l.pflegegrad) && spaeter(c))); } }),
    F('pgJahr', 'lpgPflege', 'w', 'Pflegegrad im Jahr des Antrags', { wahl: PG, wenn: damals }), F('seitJahr', 'lpgPflege', 'd', 'Pflegegrad im Jahr des Antrags seit', { wenn: damals }),
    F('meldeIch', 'lpgWer', 'jn', 'Unter deiner Anschrift gemeldet', { wenn: function (c) { return c.i > 0 && passt(c) && !ohneWohnung(c.ich); } }),
    F('schreibt', 'lpgSteller', 'w', 'Den Antrag stellt', { wahl: { selbst: 'die pflegebedürftige Person selbst', eltern: 'ein Elternteil', vormund: 'ein Vormund', bevollmaechtigt: 'eine Person mit Vollmacht', betreuer: 'die rechtliche Betreuung' }, wenn: passt }),
    F('vertreterIch', 'lpgSteller', 'jn', 'Du stellst den Antrag', { wenn: function (c) { return c.i > 0 && passt(c) && andere(c.l); } }),
    F('konto', 'lpgKonto', 'w', 'Das Geld geht', { wahl: { eigen: 'auf das Konto der pflegebedürftigen Person', anderes: 'auf das Konto einer anderen Person' }, wenn: passt })
  ];
  function andere(l) { return /^(eltern|vormund|bevollmaechtigt|betreuer)$/.test(l.schreibt); }
  function damals(c) { return ort(c) && !jetzt(c) && grad(c) === 'ja'; }
  // Woran hängt welche Antwort? (src/frage-bau.js, bindung; Test test/test-antwort-bezug.js)
  var BINDUNG = { antrag: ['Person'], jahr: ['Person', 'Monat'], bayern: ['Person', 'Monat', 'Jahr'], schon: ['Person', 'Monat'], pflegegrad: ['Person', 'Monat'], seit: ['Person', 'Monat', 'Pflegegrad'], frueher: ['Person', 'Monat', 'Jahr', 'Pflegegrad'], pgJahr: ['Person', 'Monat', 'Jahr'], seitJahr: ['Person', 'Monat', 'Jahr', 'Pflegegrad im Jahr'],
    meldeIch: ['Person', 'Anschrift'], melde: ['Person'], schreibt: ['Person'], vertreterIch: ['Person', 'Rolle'], vertreter: ['Person', 'Rolle'], konto: ['Person', 'Monat'] };
  var bau = null; function bindung() {
    return (bau = bau || FB().bindung({ bereich: 'lpg',
      weg: function (a, w) { var ich = (a.personen || [])[0] || {}; (a.personen || []).forEach(function (p) { if (w.karten.indexOf(p.id) >= 0) delete p.lpg; else if (p.lpg && w.karten.indexOf(ich.id) >= 0) { delete p.lpg.vertreterIch; delete p.lpg.meldeIch; } }); }, // „du“ ist jemand anderes
      orte: function (a, tag) { var ich = (a.personen || [])[0] || {}, G = GL(); return (a.personen || []).map(function (p, i) { var l = p.lpg || {}; return { o: p.lpg, person: i, felder: BINDUNG, fest: { Jahr: [jahr(l, tag) || ''], Pflegegrad: [l.pflegegrad], 'Pflegegrad im Jahr': [l.pgJahr], Rolle: [l.schreibt], Anschrift: [G.text(ich.str), G.text(ich.nr), G.text(ich.plz), G.text(ich.ort)] } }; }); } }));
  }
  function bestaetige(a, tag) { (a.lpg = a.lpg || {}).stand = tag; bindung().aufraeumen(a, tag); }
  function gewaehlt(a) { return (a.personen || []).map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return x.p.rolle !== 'kindAussen' && (x.p.lpg || {}).antrag === 'ja'; }); }
  function kontext(a, i, tag) { var p = a.personen[i] || {}, alt = !B.frisch((a.lpg || {}).stand, tag), c = fall(a, i, tag); c.alt = alt; if (alt) c.l = B.nur(p.lpg, ['antrag', 'schreibt', 'vertreterIch', 'vertreter', 'meldeIch', 'melde']); return c; }
  function fall(a, i, tag) { var p = a.personen[i] || {}; return { a: a, i: i, p: p, tag: tag, l: p.lpg || {}, ich: a.personen[0] || {} }; }
  function ohneWohnung(ich) { return (ich.jn || {}).keinWohnsitz === 'ja'; }
  // Meldeanschrift der pflegebedürftigen Person: die eigene; bei jemand anderem nur nach ausdrücklicher Antwort die von Person 1, sonst die eingetragene. null = noch offen oder ohne feste Wohnung
  function melde(c) { var K = A(), q = !c.i ? (ohneWohnung(c.ich) ? {} : c.ich) : meldeSelbst(c) ? c.l.melde || {} : c.l.meldeIch === 'ja' ? c.ich : {}; return txt(q.str) && txt(q.nr) && K.plz(q.plz) && txt(q.ort) ? { str: txt(q.str), nr: txt(q.nr), plz: K.plz(q.plz), ort: txt(q.ort) } : null; }
  function meldeSelbst(c) { return c.i > 0 && (ohneWohnung(c.ich) || c.l.meldeIch === 'nein'); }
  // Unter 18 stellt ein Elternteil oder Vormund den Antrag (Vordruck C 7 und 8), ab 18 die Person selbst, mit Vollmacht oder Betreuung
  function darf(l, alter) { return alter === null || (alter < 18 ? /^(eltern|vormund)$/ : /^(selbst|bevollmaechtigt|betreuer)$/).test(l.schreibt); }
  // Abweichende antragstellende Person: Person 1 nur, wenn ausdrücklich gesagt; sonst die eingetragene. null = die pflegebedürftige Person selbst
  function vertreter(c) {
    var K = A(), l = c.l; if (!andere(l)) return null; if (c.i && l.vertreterIch === 'ja') return { p: c.ich, ich: true, str: ohneWohnung(c.ich) ? '' : txt(c.ich.str), nr: ohneWohnung(c.ich) ? '' : txt(c.ich.nr), plz: ohneWohnung(c.ich) ? '' : K.plz(c.ich.plz), ort: ohneWohnung(c.ich) ? '' : txt(c.ich.ort) };
    var v = l.vertreter || {}; return { p: v, str: txt(v.str), nr: txt(v.nr), plz: K.plz(v.plz), ort: txt(v.ort) };
  }
  // tag mitgegeben: veraltete Angaben fallen weg, gefragt wird dann nur „stand“
  function fehlende(a0, tag) {
    var a = bindung().passend(a0, tag, true), K = A(), aus = bindung().offene(a0, tag), ich = (a.personen || [])[0] || {}, l = gewaehlt(a), dazu = function (id, seite, i, grund) { var x = { id: id, seite: seite }; if (i != null) x.person = i; if (grund) x.grund = grund; if (!aus.some(function (y) { return JSON.stringify(y) === JSON.stringify(x); })) aus.push(x); };
    if (!l.length) return aus.concat([{ id: 'antrag', seite: 'lpgWer' }]); if (!B.frisch((a.lpg || {}).stand, tag)) dazu('stand', 'lpgStart', null, (a.lpg || {}).stand ? 'veraltet' : '');
    var stamm = function (p, i) { ['vor', 'nach'].forEach(function (k) { if (!txt(p[k])) dazu(k, 'person', i); }); }, anschrift = function () { ['str', 'nr', 'plz', 'ort'].forEach(function (k) { if (k === 'plz' ? !K.plz(ich.plz) : !txt(ich[k])) dazu(k, 'person', 0); }); };
    l.forEach(function (x) {
      var c = fall(a, x.i, tag), alter = K.alter(x.p.geb, tag); stamm(x.p, x.i); if (!K.datumLage(x.p.geb, 'vor', tag)) dazu('geb', 'person', x.i);
      B.sammeln(FRAGEN, c, tag).forEach(function (z) { if (z.lage === 'fehlt') dazu(z.f.k, z.f.gruppe, x.i); });
      var nein = !zweiJahre(tag) || jahr(c.l, tag) ? c.l.bayern === 'nein' ? 'bayern' : ort(c) && grad(c) === 'nein' ? 'frueher' : c.l.schon === 'ja' && c.l.bayern ? 'schon' : '' : ''; if (nein && nein !== 'schon' && zweiJahre(tag) && c.l.jahr === 'vor') nein = 'jahr'; // für das letzte Jahr sicher nicht, für das laufende vielleicht: Weg zur Jahresfrage
      if (nein) { dazu(nein, nein === 'frueher' ? 'lpgPflege' : 'lpgWer', x.i, 'sperre'); return; } if (damals(c) && nachJahr(c, c.l.seitJahr)) dazu('seitJahr', 'lpgPflege', x.i, 'widerspruch');
      if (!passt(c)) return; if (meldeSelbst(c)) { if (!melde(c)) dazu('melde', 'lpgWer', x.i); } else if (!ohneWohnung(ich)) anschrift(); if (c.l.schreibt && !darf(c.l, alter)) dazu('schreibt', 'lpgSteller', x.i, 'widerspruch');
      var v = vertreter(c); if (!v) return; if (v.ich) { stamm(ich, 0); if (!ohneWohnung(ich)) anschrift(); } else if ((!x.i || c.l.vertreterIch === 'nein') && !(txt(v.p.vor) && txt(v.p.nach) && v.str && v.nr && v.plz && v.ort)) dazu('vertreter', 'lpgSteller', x.i);
    });
    return aus;
  }
  function formulare(a, tag) { a = bindung().passend(a, tag); return gewaehlt(a).filter(function (x) { return passt(fall(a, x.i, tag)); }).map(function (x) { return { vordruck: 'LPG', person: x.i }; }); }

  function privat0(a, privat) { return A().privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }; }
  // Konto aus „Konto und Nummern“ nur, wenn der Inhaber zur Antwort passt: „eigen“ = die pflegebedürftige Person, „anderes“ = jemand anderes aus der Akte. Sonst trägt die Person es selbst ein
  function konto(c, privat) {
    var k = B.konto(c.a, privat0(c.a, privat)); if (!k || !/^DE/.test(k.iban)) return null; var wem = k.eigen ? c.ich : k.inhaber; if (!wem || (c.l.konto === 'eigen') !== (wem === c.p) || !txt(wem.vor) || !txt(wem.nach)) return null; return { iban: k.iban, p: wem };
  }
  function eintraege(a, privat, tag, f) {
    a = bindung().passend(a, tag); var c = kontext(a, f.person, tag), K = A(), aus = [], t = function (k, w) { w = txt(w); if (w) aus.push({ k: k, wert: w }); }, x = function (k) { aus.push({ k: k }); }, l = c.l, datum = function (q, w) { var d = K.datumLage(w, 'vor', tag); if (d) d.split('.').forEach(function (y, i) { t(q + 'TMJ'[i], y); }); };
    aus.art = 'LPG'; aus.blatt = /^(nach|vor)$/; aus.gruppen = [/^(str|nr|plz|ort)$/, /^k(Nach|Vor|Iban)$/, /^v(Nach|Vor)$/, /^v(Str|Nr|Plz|Ort)$/]; if (l.antrag !== 'ja') return aus; // passt eine Angabe einer Gruppe nicht: ganze Gruppe von Hand
    t('nach', c.p.nach); t('vor', c.p.vor); datum('geb', c.p.geb); if (jetzt(c)) { t('pg', l.pflegegrad); datum('seit', l.seit); } else if (damals(c) && !nachJahr(c, l.seitJahr)) { t('pg', l.pgJahr); datum('seit', l.seitJahr); }
    var an = melde(c); if (an) { t('str', an.str); t('nr', an.nr); t('plz', an.plz); t('ort', an.ort); } t('tel', c.p.tel);
    if (!c.alt && passt(c)) { if (l.konto) x('konto_' + l.konto); var k = konto(c, privat); if (k) { t('kNach', k.p.nach); t('kVor', k.p.vor); t('kIban', k.iban); } }
    var v = vertreter(c); if (v && txt(v.p.vor) && txt(v.p.nach)) { t('vNach', v.p.nach); t('vVor', v.p.vor); if (v.str && v.nr && v.plz && v.ort) { t('vStr', v.str); t('vNr', v.nr); t('vPlz', v.plz); t('vOrt', v.ort); } t('vTel', v.p.tel); }
    return aus;
  }
  function vonHand(a, privat, tag, f, ergebnis) {
    a = bindung().passend(a, tag); var c = kontext(a, f.person, tag), aus = ['unterschrift', 'anrede', 'einwilligung', 'beilage:bescheid'], dazu = function (x) { if (aus.indexOf(x) < 0) aus.push(x); }, v = vertreter(c), ei = (c.p.lpg || {}).schreibt;
    if (c.alt) dazu('stand'); if (!txt(c.p.tel)) dazu('offen:tel'); dazu('email'); if (!konto(c, privat)) dazu('konto'); if (!c.i && ohneWohnung(c.ich)) dazu('keinWohnsitz'); else if (!melde(c)) dazu('meldeanschrift'); if (!c.alt && c.l.bayern === 'weissnicht') dazu('stichtag'); if (!c.alt && damals(c)) dazu('pgFrueher'); if (!c.alt && grad(c) === 'offen') dazu('pgOffen'); if (v) dazu(v.str ? 'landVertreter' : 'anschriftVertreter');
    if (ei === 'eltern') dazu('beideEltern'); if (ei === 'bevollmaechtigt') dazu('beilage:vollmacht'); if (ei === 'betreuer') dazu('beilage:betreuer'); if (ei === 'vormund') dazu('beilage:vormund');
    dazu('abschicken'); B.nachFuellen(ergebnis).forEach(dazu); return aus;
  }
  // Zum Abschreiben oder Vergleichen: [{ gruppe, name, wert, fehlt? }]
  function datenblatt(a, privat, tag, person) {
    a = bindung().passend(a, tag); return gewaehlt(a).filter(function (x) { return person == null || x.i === person; }).reduce(function (aus, x) {
      var c = kontext(a, x.i, tag), K = A(), l = c.l, wer = GRUPPEN.lpgWer + ': ' + txt(txt(x.p.vor) + ' ' + txt(x.p.nach)), z = function (g, n, w, frei) { var y = { gruppe: g, name: n, wert: txt(w), person: x.i }; if (!y.wert) y[frei ? 'offen' : 'fehlt'] = true; aus.push(y); }, an = melde(c), alle = B.sammeln(FRAGEN, c, tag);
      var teil = function (g) { alle.filter(function (y) { return y.f.gruppe === g; }).forEach(function (y) { if (!/^(vertreterIch|meldeIch)$/.test(y.f.id)) aus.push(Object.assign(B.zeilen([y], GRUPPEN)[0], { person: x.i })); }); };
      z(wer, 'Nachname', x.p.nach); z(wer, 'Vorname', x.p.vor); z(wer, 'Geburtsdatum', K.datumLage(x.p.geb, 'vor', tag)); if (!passt(c)) { /* noch offen, ob der Antrag passt */ } else if (!c.i && ohneWohnung(c.ich)) z(wer, 'Anschrift', 'zurzeit ohne feste Wohnung'); else { z(wer, 'Straße und Hausnummer', an ? an.str + ' ' + an.nr : ''); z(wer, 'Postleitzahl und Ort', an ? an.plz + ' ' + an.ort : ''); } z(wer, 'Telefon', x.p.tel, true);
      teil('lpgWer'); teil('lpgPflege'); teil('lpgSteller'); var v = passt(c) ? vertreter(c) : null; if (v) { z(GRUPPEN.lpgSteller, 'Name', txt(txt(v.p.vor) + ' ' + txt(v.p.nach))); z(GRUPPEN.lpgSteller, 'Anschrift', v.str && v.ort ? v.str + ' ' + v.nr + ', ' + v.plz + ' ' + v.ort : ''); z(GRUPPEN.lpgSteller, 'Telefon', v.p.tel, true); }
      teil('lpgKonto'); var k = l.konto ? konto(c, privat) : null; if (k) { z(GRUPPEN.lpgKonto, 'Kontoinhaber', txt(k.p.vor) + ' ' + txt(k.p.nach)); z(GRUPPEN.lpgKonto, 'IBAN', k.iban); } return aus;
    }, []);
  }
  var IBAN = ['undefined_12', 'undefined_13', 'undefined_14', 'undefined_15', 'undefined_16', 'undefined_17'];
  var FASSUNGEN = [{ id: 'LPG-2026-09', art: 'LPG', name: 'Antrag auf Landespflegegeld, Bayerisches Landesamt für Pflege', stand: 'September 2026', pruef: [[46, '180608a78de886']], felder: {
    nach: 'Nachname', vor: 'Vorname', gebT: 'Gebutrstag', gebM: 'Geburtsmonat', gebJ: 'Geburtsjahr', pg: 'Pflegegrad', seitT: 'Tag', seitM: 'Monat', seitJ: 'Jahr', str: 'Straße', nr: 'Hausnummer', plz: 'Postleitzahl', ort: 'Wohnort', tel: 'Telefonnummer',
    konto_eigen: 'auf mein Konto Anspruchsberechtigter', konto_anderes: 'auf mein Konto abweichender Kontoinhaber', kNach: 'Kontoinhaber Nachname', kVor: 'Kontoinhaber Vorname', kIban: { felder: IBAN, teile: [4, 4, 4, 4, 4, 2] },
    vNach: 'Nachname_2', vVor: 'Vorname_2', vStr: 'Straße_2', vNr: 'Hausnummer_2', vPlz: 'Postleitzahl_2', vOrt: 'Wohnort_2', vTel: 'Telefonnummer_2' } }];
  return { FASSUNGEN: FASSUNGEN, FRAGEN: FRAGEN, BINDUNG: BINDUNG, bindung: bindung, jahr: jahr, fall: fall, GRUPPEN: GRUPPEN, gewaehlt: gewaehlt, vertreter: function (a, i, tag) { return vertreter(kontext(a, i, tag)); }, bestaetige: bestaetige, formulare: formulare, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand, datenblatt: datenblatt };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = LpgAntrag;
