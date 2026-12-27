// Bayerisches Landespflegegeld aus der Haushaltsakte: je Person ein Antrag. Auftrag David 27.12.2026.
// Vordruck „Antrag auf Landespflegegeld“ des Landesamts für Pflege (46 Felder, Datei vom 03.09.2026), geladen 27.12.2026 von bestellen.bayern.de (Verweis auf lfp.bayern.de/landespflegegeld); lfp.bayern.de liefert dieselbe Datei.
// Recht, gelesen am 27.12.2026 (gesetze-bayern.de, BayLPflGG, Fassung ab 01.01.2026): Art. 2 Abs. 1 (alleinige Wohnung oder Hauptwohnung in Bayern, mindestens Pflegegrad 2 an einem Tag des Jahres; maßgeblich ist der 31.12.),
//   Abs. 3 (Pflegegrad von Pflegekasse, privater Pflegeversicherung oder Sozialamt festgestellt), Art. 3 Abs. 1 (Antrag in Textform bis drei Monate nach Ende des Jahres; wirkt für die folgenden Jahre fort), Abs. 2 (Formular soll verwendet werden).
// Wer unterschreibt: Hinweise C im Vordruck (Betreuung, Vollmacht; Kinder: ein Elternteil als abweichender Antragsteller, bei gemeinsamem Sorgerecht unterschreiben beide).
// Antworten: p.lpg = { antrag, bayern, schon, pflegegrad, seit, schreibt, vertreterIch, konto }, vertreter { vor, nach, str, nr, plz, ort, tel }. STAND: a.lpg.stand gilt im Kalendermonat.
// Nie: Unterschrift, Datum, Einwilligung zum KI-Training, Kreuze „Anlage liegt bei“. Falle im Vordruck: Das Feld für die E-Mail der vertretenden Person heißt wie die Einwilligung.
var LpgAntrag = (function () {
  'use strict';
  /* global Akte, AntragBogen */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var B = typeof AntragBogen !== 'undefined' ? AntragBogen : node ? require('./antrag-bogen.js') : null, txt = B.txt;
  var GRUPPEN = { lpgWer: 'Pflegebedürftige Person', lpgPflege: 'Pflegegrad', lpgSteller: 'Wer den Antrag stellt', lpgKonto: 'Konto' };
  var F = function (id, g, art, name, mehr) { return B.frage('l', id, g, art, name, mehr); }, passt = function (c) { return c.l.bayern === 'ja' && c.l.schon === 'nein' && /^[2-5]$/.test(c.l.pflegegrad); };
  var FRAGEN = [
    F('bayern', 'lpgWer', 'jn', 'Mit einziger Wohnung oder Hauptwohnung in Bayern gemeldet'), F('schon', 'lpgWer', 'jn', 'Landespflegegeld schon bewilligt', { wenn: function (c) { return c.l.bayern === 'ja'; } }),
    F('pflegegrad', 'lpgPflege', 'w', 'Pflegegrad', { wahl: { 2: '2', 3: '3', 4: '4', 5: '5', kein: '1 oder keiner' }, wenn: function (c) { return c.l.bayern === 'ja' && c.l.schon === 'nein'; } }), F('seit', 'lpgPflege', 'd', 'Diesen Pflegegrad seit', { wenn: passt }),
    F('schreibt', 'lpgSteller', 'w', 'Den Antrag stellt', { wahl: { selbst: 'die pflegebedürftige Person selbst', eltern: 'ein Elternteil', vormund: 'ein Vormund', bevollmaechtigt: 'eine Person mit Vollmacht', betreuer: 'die rechtliche Betreuung' }, wenn: passt }),
    F('vertreterIch', 'lpgSteller', 'jn', 'Du stellst den Antrag', { wenn: function (c) { return c.i > 0 && passt(c) && andere(c.l); } }),
    F('konto', 'lpgKonto', 'w', 'Das Geld geht', { wahl: { eigen: 'auf das Konto der pflegebedürftigen Person', anderes: 'auf das Konto einer anderen Person' }, wenn: passt })
  ];
  function andere(l) { return /^(eltern|vormund|bevollmaechtigt|betreuer)$/.test(l.schreibt); }
  function bestaetige(a, tag) { (a.lpg = a.lpg || {}).stand = tag; }
  function gewaehlt(a) { return (a.personen || []).map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return x.p.rolle !== 'kindAussen' && (x.p.lpg || {}).antrag === 'ja'; }); }
  function kontext(a, i, tag) { var p = a.personen[i] || {}, alt = !B.frisch((a.lpg || {}).stand, tag); return { a: a, i: i, p: p, alt: alt, l: alt ? B.nur(p.lpg, ['antrag', 'schreibt', 'vertreterIch', 'vertreter']) : p.lpg || {}, ich: a.personen[0] || {} }; }
  function ohneWohnung(ich) { return (ich.jn || {}).keinWohnsitz === 'ja'; }
  // Unter 18 stellt ein Elternteil oder Vormund den Antrag (Vordruck C 7 und 8), ab 18 die Person selbst, mit Vollmacht oder Betreuung
  function darf(l, alter) { return alter === null || (alter < 18 ? /^(eltern|vormund)$/ : /^(selbst|bevollmaechtigt|betreuer)$/).test(l.schreibt); }
  // Abweichende antragstellende Person: Person 1 nur, wenn ausdrücklich gesagt; sonst die eingetragene. null = die pflegebedürftige Person selbst
  function vertreter(c) {
    var K = A(), l = c.l; if (!andere(l)) return null; if (c.i && l.vertreterIch === 'ja') return { p: c.ich, ich: true, str: ohneWohnung(c.ich) ? '' : txt(c.ich.str), nr: ohneWohnung(c.ich) ? '' : txt(c.ich.nr), plz: ohneWohnung(c.ich) ? '' : K.plz(c.ich.plz), ort: ohneWohnung(c.ich) ? '' : txt(c.ich.ort) };
    var v = l.vertreter || {}; return { p: v, str: txt(v.str), nr: txt(v.nr), plz: K.plz(v.plz), ort: txt(v.ort) };
  }
  // tag mitgegeben: veraltete Angaben fallen weg, gefragt wird dann nur „stand“
  function fehlende(a, tag, land) {
    var K = A(), aus = [], ich = (a.personen || [])[0] || {}, l = gewaehlt(a), dazu = function (id, seite, i, grund) { var x = { id: id, seite: seite }; if (i != null) x.person = i; if (grund) x.grund = grund; if (!aus.some(function (y) { return JSON.stringify(y) === JSON.stringify(x); })) aus.push(x); };
    if (!l.length) return [{ id: 'antrag', seite: 'lpgWer' }]; if (!B.frisch((a.lpg || {}).stand, tag)) dazu('stand', 'lpgStart', null, (a.lpg || {}).stand ? 'veraltet' : '');
    var stamm = function (p, i) { ['vor', 'nach'].forEach(function (k) { if (!txt(p[k])) dazu(k, 'person', i); }); };
    l.forEach(function (x) {
      var c = { a: a, i: x.i, p: x.p, l: x.p.lpg, ich: ich }, alter = K.alter(x.p.geb, tag); stamm(x.p, x.i); if (!K.datumLage(x.p.geb, 'vor', tag)) dazu('geb', 'person', x.i);
      B.sammeln(FRAGEN, c, tag).forEach(function (z) { if (z.lage === 'fehlt') dazu(z.f.k, z.f.gruppe, x.i); });
      if (c.l.bayern === 'nein') { dazu('bayern', 'lpgWer', x.i, 'sperre'); return; } if (c.l.bayern === 'ja' && c.l.schon === 'ja') { dazu('schon', 'lpgWer', x.i, 'sperre'); return; } if (c.l.pflegegrad === 'kein' && c.l.bayern === 'ja' && c.l.schon === 'nein') { dazu('pflegegrad', 'lpgPflege', x.i, 'sperre'); return; }
      if (!ohneWohnung(ich)) ['str', 'nr', 'plz', 'ort'].forEach(function (k) { if (k === 'plz' ? !K.plz(ich.plz) : !txt(ich[k])) dazu(k, 'person', 0); });
      if (c.l.bayern === 'ja' && land && land !== 'BY' && K.plz(ich.plz) && !ohneWohnung(ich)) { dazu('plz', 'person', 0, 'widerspruch'); dazu('bayern', 'lpgWer', x.i, 'widerspruch'); } // Anschrift außerhalb Bayerns
      if (!passt(c)) return; if (c.l.schreibt && !darf(c.l, alter)) dazu('schreibt', 'lpgSteller', x.i, 'widerspruch');
      var v = vertreter(c); if (!v) return; if (v.ich) stamm(ich, 0); else if ((!x.i || c.l.vertreterIch === 'nein') && !(txt(v.p.vor) && txt(v.p.nach) && v.str && v.nr && v.plz && v.ort)) dazu('vertreter', 'lpgSteller', x.i);
    });
    return aus;
  }
  function formulare(a) { return gewaehlt(a).filter(function (x) { return passt({ l: x.p.lpg }); }).map(function (x) { return { vordruck: 'LPG', person: x.i }; }); }

  function privat0(a, privat) { return A().privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }; }
  // Konto aus „Konto und Nummern“ nur, wenn der Inhaber zur Antwort passt: „eigen“ = die pflegebedürftige Person, „anderes“ = jemand anderes aus der Akte. Sonst trägt die Person es selbst ein
  function konto(c, privat) {
    var k = B.konto(c.a, privat0(c.a, privat)); if (!k || !/^DE/.test(k.iban)) return null; var wem = k.eigen ? c.ich : k.inhaber; if (!wem || (c.l.konto === 'eigen') !== (wem === c.p) || !txt(wem.vor) || !txt(wem.nach)) return null; return { iban: k.iban, p: wem };
  }
  function eintraege(a, privat, tag, f) {
    var c = kontext(a, f.person, tag), K = A(), aus = [], t = function (k, w) { w = txt(w); if (w) aus.push({ k: k, wert: w }); }, x = function (k) { aus.push({ k: k }); }, l = c.l, datum = function (q, w) { var d = K.datumLage(w, 'vor', tag); if (d) d.split('.').forEach(function (y, i) { t(q + 'TMJ'[i], y); }); };
    aus.art = 'LPG'; aus.blatt = /^(nach|vor)$/; aus.gruppen = [/^(str|nr|plz|ort)$/, /^k(Nach|Vor|Iban)$/, /^v(Nach|Vor)$/, /^v(Str|Nr|Plz|Ort)$/]; if (l.antrag !== 'ja') return aus; // passt eine Angabe einer Gruppe nicht: ganze Gruppe von Hand
    t('nach', c.p.nach); t('vor', c.p.vor); datum('geb', c.p.geb); if (/^[2-5]$/.test(l.pflegegrad)) { t('pg', l.pflegegrad); datum('seit', l.seit); }
    if (!ohneWohnung(c.ich) && txt(c.ich.str) && txt(c.ich.nr) && K.plz(c.ich.plz) && txt(c.ich.ort)) { t('str', c.ich.str); t('nr', c.ich.nr); t('plz', K.plz(c.ich.plz)); t('ort', c.ich.ort); } t('tel', c.p.tel);
    if (!c.alt && passt(c)) { if (l.konto) x('konto_' + l.konto); var k = konto(c, privat); if (k) { t('kNach', k.p.nach); t('kVor', k.p.vor); t('kIban', k.iban); } }
    var v = vertreter(c); if (v && txt(v.p.vor) && txt(v.p.nach)) { t('vNach', v.p.nach); t('vVor', v.p.vor); if (v.str && v.nr && v.plz && v.ort) { t('vStr', v.str); t('vNr', v.nr); t('vPlz', v.plz); t('vOrt', v.ort); } t('vTel', v.p.tel); }
    return aus;
  }
  function vonHand(a, privat, tag, f, ergebnis) {
    var c = kontext(a, f.person, tag), aus = ['unterschrift', 'anrede', 'einwilligung', 'beilage:bescheid'], dazu = function (x) { if (aus.indexOf(x) < 0) aus.push(x); }, v = vertreter(c), ei = (c.p.lpg || {}).schreibt;
    if (c.alt) dazu('stand'); if (!txt(c.p.tel)) dazu('offen:tel'); dazu('email'); if (!konto(c, privat)) dazu('konto'); if (ohneWohnung(c.ich)) dazu('keinWohnsitz'); if (v) dazu(v.str ? 'landVertreter' : 'anschriftVertreter');
    if (ei === 'eltern') dazu('beideEltern'); if (ei === 'bevollmaechtigt') dazu('beilage:vollmacht'); if (ei === 'betreuer') dazu('beilage:betreuer'); if (ei === 'vormund') dazu('beilage:vormund');
    dazu('abschicken'); B.nachFuellen(ergebnis).forEach(dazu); return aus;
  }
  // Zum Abschreiben oder Vergleichen: [{ gruppe, name, wert, fehlt? }]
  function datenblatt(a, privat, tag, person) {
    return gewaehlt(a).filter(function (x) { return person == null || x.i === person; }).reduce(function (aus, x) {
      var c = kontext(a, x.i, tag), K = A(), l = c.l, wer = GRUPPEN.lpgWer + ': ' + txt(txt(x.p.vor) + ' ' + txt(x.p.nach)), z = function (g, n, w, frei) { var y = { gruppe: g, name: n, wert: txt(w), person: x.i }; if (!y.wert) y[frei ? 'offen' : 'fehlt'] = true; aus.push(y); }, an = B.anschrift(c.ich), alle = B.sammeln(FRAGEN, c, tag);
      var teil = function (g) { alle.filter(function (y) { return y.f.gruppe === g; }).forEach(function (y) { if (y.f.id !== 'vertreterIch') aus.push(Object.assign(B.zeilen([y], GRUPPEN)[0], { person: x.i })); }); };
      z(wer, 'Nachname', x.p.nach); z(wer, 'Vorname', x.p.vor); z(wer, 'Geburtsdatum', K.datumLage(x.p.geb, 'vor', tag)); if (ohneWohnung(c.ich)) z(wer, 'Anschrift', 'zurzeit ohne feste Wohnung'); else { z(wer, 'Straße und Hausnummer', an.str); z(wer, 'Postleitzahl und Ort', an.ort); } z(wer, 'Telefon', x.p.tel, true);
      teil('lpgWer'); teil('lpgPflege'); teil('lpgSteller'); var v = vertreter(c); if (v) { z(GRUPPEN.lpgSteller, 'Name', txt(txt(v.p.vor) + ' ' + txt(v.p.nach))); z(GRUPPEN.lpgSteller, 'Anschrift', v.str && v.ort ? v.str + ' ' + v.nr + ', ' + v.plz + ' ' + v.ort : ''); z(GRUPPEN.lpgSteller, 'Telefon', v.p.tel, true); }
      teil('lpgKonto'); var k = l.konto ? konto(c, privat) : null; if (k) { z(GRUPPEN.lpgKonto, 'Kontoinhaber', txt(k.p.vor) + ' ' + txt(k.p.nach)); z(GRUPPEN.lpgKonto, 'IBAN', k.iban); } return aus;
    }, []);
  }
  var IBAN = ['undefined_12', 'undefined_13', 'undefined_14', 'undefined_15', 'undefined_16', 'undefined_17'];
  var FASSUNGEN = [{ id: 'LPG-2026-09', art: 'LPG', name: 'Antrag auf Landespflegegeld, Bayerisches Landesamt für Pflege', stand: 'September 2026', pruef: [[46, '180608a78de886']], felder: {
    nach: 'Nachname', vor: 'Vorname', gebT: 'Gebutrstag', gebM: 'Geburtsmonat', gebJ: 'Geburtsjahr', pg: 'Pflegegrad', seitT: 'Tag', seitM: 'Monat', seitJ: 'Jahr', str: 'Straße', nr: 'Hausnummer', plz: 'Postleitzahl', ort: 'Wohnort', tel: 'Telefonnummer',
    konto_eigen: 'auf mein Konto Anspruchsberechtigter', konto_anderes: 'auf mein Konto abweichender Kontoinhaber', kNach: 'Kontoinhaber Nachname', kVor: 'Kontoinhaber Vorname', kIban: { felder: IBAN, teile: [4, 4, 4, 4, 4, 2] },
    vNach: 'Nachname_2', vVor: 'Vorname_2', vStr: 'Straße_2', vNr: 'Hausnummer_2', vPlz: 'Postleitzahl_2', vOrt: 'Wohnort_2', vTel: 'Telefonnummer_2' } }];
  return { FASSUNGEN: FASSUNGEN, FRAGEN: FRAGEN, GRUPPEN: GRUPPEN, gewaehlt: gewaehlt, vertreter: function (a, i, tag) { return vertreter(kontext(a, i, tag)); }, bestaetige: bestaetige, formulare: formulare, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand, datenblatt: datenblatt };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = LpgAntrag;
