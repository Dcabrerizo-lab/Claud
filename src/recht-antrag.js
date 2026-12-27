// Beratungshilfe (Vordruck nach Anlage 1 BerHFV, Fassung Bayern) und Prozess- oder Verfahrenskostenhilfe (Erklärung nach der Anlage zur PKHFV, bundesweit) aus der Haushaltsakte. Auftrag David 27.12.2026.
// SCHALTER: GERICHT in src/antragsweg-app.js (false = beide Vordrucke sind weg). Die Anwaltsprüfung steht aus. SoLo sagt nur, wofür der Vordruck ist und wohin er gehört: nie, ob Hilfe bewilligt wird, nie etwas zu Erfolgsaussichten.
// Vordrucke (geladen 27.12.2026, docs/VORDRUCKE-LAENDER.md): Bayern 121 Felder, Datei vom 05.11.2026 (justiz.bayern.de, landesweit im BayernPortal); Erklärung 286 Felder, Datei vom 08.07.2026 (service.justiz.de).
// Recht, gelesen am 27.12.2026 (gesetze-im-internet.de): § 1 Nr. 1 BerHFV (schriftlich nur mit diesem Formular, sonst beim Amtsgericht zu Protokoll), § 2 BerHFV (laufende Leistungen zum Lebensunterhalt nach dem SGB XII mit gültigem Bescheid: C bis G entfallen;
//   Erklärung: dieselbe Regel im Vordruck für E bis J), § 6 Abs. 2 BerHG (nach dem ersten Gespräch bei einer Beratungsperson höchstens vier Wochen), § 12 Abs. 1 und 2 BerHG (Bremen und Hamburg: öffentliche Rechtsberatung; Berlin: Wahl),
//   § 114, § 117 Abs. 1, 2 und 4 ZPO (Antrag beim Gericht des Verfahrens, Erklärung mit Belegen, Formular ist Pflicht), § 1 PKHFV, § 113 Abs. 1 und 5 FamFG (Familiensachen: „Verfahrenskostenhilfe“).
//   Brutto und netto, Wohnkosten, Unterhalt nur durch Zahlung: Ausfüllhinweise C, D, E des amtlichen Hinweisblatts (AG Haßfurt, 2023; gelesen 27.12.2026).
// Antworten: a.recht (Person 1 und Haushalt), p.recht = { uh, uhEin, uhEinB, uhVerh } je Angehörigem; Miete, Anschrift, Familienstand aus der Akte. STAND: a.recht.stand gilt im Kalendermonat, für diesen Haushalt und diesen Familienstand. Woran jede Antwort sonst hängt: BINDUNG.
// Nie raten: Kreuze B 1 bis 4 (Beratungshilfe) nur nach ausdrücklicher Antwort; „Nein“ bei Einnahmen nur, wenn die Ankreuzliste beantwortet ist; Unterschrift, Ort und Datum, Belegnummern und Felder des Gerichts bleiben leer.
var RechtAntrag = (function () {
  'use strict';
  /* global Akte, AntragBogen, FrageBau, WohngeldAntrag */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; }, W = function () { return typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : node ? require('./wohngeld-antrag.js') : null; };
  var B = typeof AntragBogen !== 'undefined' ? AntragBogen : node ? require('./antrag-bogen.js') : null, txt = B.txt, FB = function () { return typeof FrageBau !== 'undefined' ? FrageBau : node ? require('./frage-bau.js') : null; };
  var BH = 'BH-BY', PKH = 'PKH';
  var GRUPPEN = { reSache: 'Worum es geht', reKosten: 'Wer die Kosten sonst trägt', rePerson: 'Zur Person', reGeld: 'Einnahmen', reAbzug: 'Abzüge', reWohnen: 'Wohnen', reFamilie: 'Unterhalt', reVermoegen: 'Vermögen', reLast: 'Zahlungen' };
  var ART = { arbeit: 'Lohn oder Gehalt', selbst: 'selbständige Arbeit', miete: 'Vermietung und Verpachtung', kapital: 'Kapitalvermögen (Zinsen)', kinder: 'Kindergeld und Kinderzuschlag', wohngeld: 'Wohngeld', unterhalt: 'Unterhalt', rente: 'Rente oder Pension', alg: 'Arbeitslosengeld', ggeld: 'Grundsicherungsgeld', krank: 'Krankengeld', eltern: 'Elterngeld', andere: 'andere Einnahmen', keine: 'keine' };
  var ABZUG = { steuer: 'Steuern', sv: 'Beiträge zur Sozialversicherung', vers: 'sonstige Versicherungen', fahrt: 'Fahrt zur Arbeit', werbung: 'andere Kosten für die Arbeit', keine: 'keine' };
  var HABEN = { konto: 'Konten', grund: 'Haus, Wohnung oder Grundstück', kfz: 'Kraftfahrzeuge', bar: 'Bargeld und Wertsachen', lv: 'Lebens- oder Rentenversicherung', sonst: 'sonstiges Vermögen' };
  // Felder der Listen: stehen auf dem Bildschirm (tools/antrag-texte.js liest FRAGETEXT)
  var FRAGETEXT = {
    geld: { neu: 'Weitere Einnahme', felder: { was: { art: 'text', text: 'Was ist das für Geld?' }, turnus: { art: 'wahl', text: 'Wie oft kommt das Geld?', wahl: [['monat', 'Jeden Monat'], ['jahr', 'Einmal im Jahr'], ['einmal', 'Nur einmal']] }, betrag: { art: 'betrag', text: 'Betrag vor allen Abzügen' } } },
    aussen: { neu: 'Weitere Person', felder: { name: { art: 'text', text: 'Nachname, Vorname' }, geb: { art: 'datum', text: 'Geburtsdatum' }, verh: { art: 'text', text: 'Verwandtschaft, zum Beispiel Kind' }, adresse: { art: 'text', text: 'Anschrift' }, betrag: { art: 'betrag', text: 'Wie viel zahlst du im Monat?' }, ein: { art: 'jn', text: 'Hat diese Person eigene Einnahmen?' }, einB: { art: 'betrag', text: 'Eigene Einnahmen netto im Monat', wenn: function (k) { return k.eintrag.ein === 'ja'; } } } },
    besitz: { neu: 'Weiterer Eintrag', felder: { was: { art: 'text', text: 'Bezeichnung' }, wem: { art: 'wahl', text: 'Wem gehört es?', wahl: [] }, wert: { art: 'betrag', text: 'Wert' } } },
    raten: { neu: 'Weiterer Kredit', felder: { was: { art: 'text', text: 'Art der Schulden, zum Beispiel Kredit' }, bei: { art: 'text', text: 'Bei wem?' }, zweck: { art: 'text', text: 'Wofür war das Geld?' }, bis: { art: 'datum', text: 'Letzte Rate am' }, rest: { art: 'betrag', text: 'Wie viel ist noch offen?' }, gesamt: { art: 'betrag', text: 'Rate im Monat insgesamt' }, ich: { art: 'betrag', text: 'Davon zahlst du selbst' } } },
    lasten: { neu: 'Weitere Belastung', felder: { was: { art: 'text', text: 'Welche Kosten, und warum sind sie nötig?' }, ich: { art: 'betrag', text: 'Wie viel von diesen Kosten zahlst du im Monat?' } } }
  };
  var FRAGEN = [], F = function (id, g, art, name, mehr) { var f = B.frage('r', id, g, art, name, mehr); FRAGEN.push(f); return f; };
  var ist = function (id, v) { return function (c) { return c.r[id] === v; }; }, hat = function (id, v) { return function (c) { return Array.isArray(c.r[id]) && c.r[id].indexOf(v) >= 0; }; }, und = function () { var l = arguments; return function (c) { return [].every.call(l, function (x) { return x(c); }); }; };
  var bh = function (c) { return c.v === BH; }, pkh = function (c) { return c.v === PKH; }, voll = function (c) { return c.r.sgb12 === 'nein'; }, ehe = function (c) { return c.ehe; }, eheKlar = function (c) { return !!eheKennung(c.a); }, // Das Vermögen und die Schulden beider Eheleute sind gefragt: erst der Familienstand
    geht = function (c) { return !bh(c) || ['rsv', 'andere', 'bisher', 'verfahren'].every(function (k) { return c.r[k] === 'nein'; }); };
  var mit = function () { return und.apply(null, [geht].concat([].slice.call(arguments))); };
  F('rsv', 'reSache', 'jn', 'Rechtsschutzversicherung zahlt in dieser Sache', { wenn: bh }); F('andere', 'reSache', 'jn', 'Andere Möglichkeit, sich kostenlos beraten und vertreten zu lassen', { wenn: bh }); F('bisher', 'reSache', 'jn', 'Beratungshilfe in dieser Sache schon bewilligt oder abgelehnt', { wenn: bh }); F('verfahren', 'reSache', 'jn', 'Gerichtsverfahren in dieser Sache', { wenn: bh });
  F('sache', 'reSache', 't', 'Angelegenheit', { wenn: mit(bh) }); F('schonBeraten', 'reSache', 'jn', 'Schon in dieser Sache anwaltlich beraten', { wenn: mit(bh) }); F('beratenAm', 'reSache', 'd', 'Erste Beratung am', { wenn: mit(bh, ist('schonBeraten', 'ja')) }); F('beratenVon', 'reSache', 't', 'Name und Anschrift der Beratungsperson', { wenn: mit(bh, ist('schonBeraten', 'ja')) });
  F('gericht', 'reSache', 't', 'Gericht und Geschäftsnummer', { wenn: pkh, frei: true });
  F('kosten', 'reKosten', 'jn', 'Versicherung oder andere Stelle trägt die Kosten', { wenn: pkh }); F('kostenHoehe', 'reKosten', 't', 'In welcher Höhe', { wenn: und(pkh, ist('kosten', 'ja')) }); F('verein', 'reKosten', 'jn', 'Versicherung oder Mitgliedschaft, die Kosten tragen oder eine Vertretung stellen könnte', { wenn: und(pkh, ist('kosten', 'nein')) }); F('vereinWer', 'reKosten', 't', 'Welche Versicherung oder Organisation', { wenn: und(pkh, ist('kosten', 'nein'), ist('verein', 'ja')) });
  F('beruf', 'rePerson', 't', 'Beruf, Erwerbstätigkeit', { wenn: geht }); F('sgb12', 'reGeld', 'jn', 'Laufende Leistungen zum Lebensunterhalt nach dem SGB XII (Sozialhilfe)', { wenn: geht });
  // Einnahmen: me = ich, pa = Ehe- oder Lebenspartner (nur verheiratet oder eingetragen und im Haushalt)
  [['ein', '', null], ['pein', 'Partner: ', ehe]].forEach(function (x) {
    var w = x[2] || function () { return true; }; F(x[0], 'reGeld', 'l', x[1] + 'Einnahmen', { wahl: ART, wenn: mit(voll, w) });
    Object.keys(ART).filter(function (k) { return !/^(andere|keine)$/.test(k); }).forEach(function (k) { F(x[0] + '_' + k, 'reGeld', 'b', x[1] + ART[k] + ' brutto im Monat', { wenn: mit(voll, w, hat(x[0], k)) }); });
    F(x[0] + 'Andere', 'reGeld', 'z', x[1] + 'andere Einnahmen', { wenn: mit(voll, w, hat(x[0], 'andere')), max: 2, neu: FRAGETEXT.geld.neu, felder: FRAGETEXT.geld.felder });
  });
  F('netto', 'reGeld', 'b', 'Einkünfte netto im Monat', { wenn: mit(bh, voll, function (c) { return Array.isArray(c.r.ein) && c.r.ein.length && c.r.ein[0] !== 'keine'; }) });
  F('pnetto', 'reGeld', 'b', 'Partner: Einkünfte netto im Monat', { wenn: mit(voll, ehe, function (c) { return Array.isArray(c.r.pein) && c.r.pein.length && c.r.pein[0] !== 'keine'; }) });
  [['abz', '', 'ein', null], ['pabz', 'Partner: ', 'pein', ehe]].forEach(function (x) {
    var w = und(pkh, voll, x[3] || function () { return true; }, function (c) { return Array.isArray(c.r[x[2]]) && c.r[x[2]].length && c.r[x[2]][0] !== 'keine'; }); F(x[0], 'reAbzug', 'l', x[1] + 'Abzüge', { wahl: ABZUG, wenn: w });
    Object.keys(ABZUG).filter(function (k) { return k !== 'keine'; }).forEach(function (k) { if (/^(vers|fahrt|werbung)$/.test(k)) F(x[0] + 'Was_' + k, 'reAbzug', 't', x[1] + ABZUG[k] + ', was genau', { wenn: und(w, hat(x[0], k)) }); F(x[0] + '_' + k, 'reAbzug', 'b', x[1] + ABZUG[k] + ' im Monat', { wenn: und(w, hat(x[0], k)) }); });
  });
  F('flaeche', 'reWohnen', 't', 'Wohnfläche in m²', { wenn: mit(voll) }); F('zimmer', 'reWohnen', 't', 'Zahl der Zimmer', { wenn: und(pkh, voll) });
  F('eigZins', 'reWohnen', 'b', 'Zinsen und Tilgung im Monat', { wenn: mit(voll, function (c) { return c.a.wohnen === 'eigentum'; }) }); F('eigHeiz', 'reWohnen', 'b', 'Heizkosten im Monat', { wenn: mit(voll, function (c) { return c.a.wohnen === 'eigentum'; }) }); F('eigNeben', 'reWohnen', 'b', 'Übrige Nebenkosten im Monat', { wenn: mit(voll, function (c) { return c.a.wohnen === 'eigentum'; }) });
  F('zahle', 'reWohnen', 'b', 'Davon zahle ich im Monat', { wenn: mit(voll, function (c) { return /^(miete|eigentum)$/.test(c.a.wohnen); }) });
  F('uhPflicht', 'reFamilie', 'jn', 'Jemand ist mir gegenüber zu Unterhalt verpflichtet', { wenn: pkh }); F('uhWer', 'reFamilie', 't', 'Name der unterhaltspflichtigen Person', { wenn: und(pkh, ist('uhPflicht', 'ja')) });
  F('uhAussen', 'reFamilie', 'jn', 'Unterhalt für Angehörige, die woanders wohnen', { wenn: function (c) { return pkh(c) || (geht(c) && voll(c)); } });
  F('aussen', 'reFamilie', 'z', 'Angehörige, die woanders wohnen', { wenn: function (c) { return c.r.uhAussen === 'ja' && (pkh(c) || (geht(c) && voll(c))); }, max: 3, neu: FRAGETEXT.aussen.neu, felder: FRAGETEXT.aussen.felder });
  Object.keys(HABEN).forEach(function (k) {
    F('v_' + k, 'reVermoegen', 'jn', HABEN[k], { wenn: mit(voll, eheKlar) });
    F('l_' + k, 'reVermoegen', 'z', HABEN[k] + ', Einzelheiten', { wenn: mit(voll, eheKlar, ist('v_' + k, 'ja')), max: 3, neu: FRAGETEXT.besitz.neu, felder: FRAGETEXT.besitz.felder });
  });
  F('schulden', 'reLast', 'jn', 'Kredite oder andere Schulden, die abgezahlt werden', { wenn: mit(voll, eheKlar) });
  F('raten', 'reLast', 'z', 'Kredite und Schulden', { wenn: mit(voll, eheKlar, ist('schulden', 'ja')), max: 3, neu: FRAGETEXT.raten.neu, felder: FRAGETEXT.raten.felder });
  F('belastung', 'reLast', 'jn', 'Besondere Belastungen', { wenn: mit(voll, eheKlar) }); F('lasten', 'reLast', 'z', 'Besondere Belastungen, Einzelheiten', { wenn: mit(voll, eheKlar, ist('belastung', 'ja')), max: 2, neu: FRAGETEXT.lasten.neu, felder: FRAGETEXT.lasten.felder });

  // ---------- Kontext ----------
  function bestaetige(a, tag) { var r = a.recht = a.recht || {}; r.stand = tag; r.standFuer = W().haushaltKennung(a); r.standFam = familienstand(a); if (!A().umzugOffen(a)) { A().wohnungBestaetigt(a); A().wohnungMerken(a); } bindung().aufraeumen(a, tag); }
  function frisch(a, tag) { var alt = (a.recht || {}).standFam || [], neu = familienstand(a); return W().standGut(a.recht, a, tag) && !a.wohnungPruefen && !alt.some(function (x, i) { return x && neu[i] && x !== neu[i]; }); }
  function familienstand(a) { var pa = partnerKarte(a); return [txt(((a.personen || [])[0] || {}).familienstand), pa ? txt(pa.familienstand) : '']; }
  function partnerKarte(a) { return (a.personen || []).filter(function (x, i) { return i && x.rolle === 'partner'; })[0] || null; }
  // Wer ist beim Vermögen mitgemeint? Kennung des Ehe- oder Lebenspartners, 'ohne' = niemand, '' = Familienstand noch offen
  function eheKennung(a) { var f = familienstand(a), pa = partnerKarte(a); return !f[0] ? '' : !pa || !/^(verheiratet|eingetragen)$/.test(f[0]) ? 'ohne' : !f[1] ? '' : partner(a) ? pa.id || 'partner' : 'ohne'; }
  // ---------- Woran hängt welche Antwort? (src/frage-bau.js, bindung; Test test/test-antwort-bezug.js) ----------
  // Rechtssache: der eingetippte Sachverhalt (Beratungshilfe) oder Gericht und Geschäftsnummer (Erklärung). Ändert sich der Text, fragt SoLo, ob es eine andere Sache ist
  var BINDUNG = {}, an = function (l, namen) { l.forEach(function (id) { BINDUNG[id] = ['Person', 'Monat', 'Haushalt'].concat(namen || []); }); };
  an(['sache', 'gericht', 'beruf', 'sgb12', 'ein', 'uhAussen', 'aussen']); an(['rsv', 'andere', 'bisher', 'verfahren', 'schonBeraten', 'beratenAm', 'beratenVon'], ['Rechtssache']); an(['kosten', 'kostenHoehe', 'verein', 'vereinWer'], ['Verfahren']); an(['uhPflicht', 'uhWer'], ['Familienstand']); an(['einAndere']); an(['netto'], ['Einnahmen', 'Einnahmebeträge', 'Abzugsbeträge']); an(['pein', 'peinAndere'], ['Ehe']); an(['pnetto'], ['Ehe', 'Einnahmen Partner', 'Einnahmebeträge Partner', 'Abzugsbeträge Partner']);
  FRAGEN.forEach(function (q) { if (/^ein_/.test(q.id)) an([q.id]); if (/^pein_/.test(q.id)) an([q.id], ['Ehe']); if (/^abz/.test(q.id)) an([q.id], ['Einnahmen'].concat(/^abz(_steuer|_sv)?$/.test(q.id) ? ['Einnahmebeträge'] : [])); if (/^pabz/.test(q.id)) an([q.id], ['Ehe', 'Einnahmen Partner'].concat(/^pabz(_steuer|_sv)?$/.test(q.id) ? ['Einnahmebeträge Partner'] : [])); if (/^[vl]_/.test(q.id)) an([q.id], ['Ehe']); }); an(['schulden', 'raten', 'belastung', 'lasten'], ['Ehe']);
  an(['flaeche', 'zimmer'], ['Anschrift']); an(['eigZins', 'eigHeiz', 'eigNeben'], ['Anschrift', 'Mieten oder Eigentum']); an(['zahle'], ['Anschrift', 'Mieten oder Eigentum', 'Wohnkosten']);
  var JE_PERSON = { uh: ['Person', 'Monat', 'Rolle', 'Ehe'], uhVerh: ['Person', 'Monat', 'Rolle', 'Ehe'], uhEin: ['Person', 'Monat', 'Rolle', 'Ehe'], uhEinB: ['Person', 'Monat', 'Rolle', 'Ehe'] }; Object.keys(JE_PERSON).forEach(function (k) { BINDUNG[k] = JE_PERSON[k]; });
  // Folgebeträge (Prüffund 27.12.2026): Der Eigenanteil folgt aus Wohnkosten und Personenzahl, das Netto aus Einnahmen und Abzügen, Steuern und Sozialbeiträge aus den Einnahmen. '' = noch nicht vollständig: Ergänzen ist kein Wechsel.
  // Eigenständig bleiben andere Versicherungen, Fahrt und Werbungskosten (eigene Rechnung, hängen nicht an der Höhe des Lohns). Vollständigkeit prüft test/test-antwort-bezug.js an jedem Betrag
  function betraege(r, w) {
    var l = r[w], zeile = function (z) { return [txt(z.was), z.turnus, cent(z.betrag)]; }, x = function (v, n) { return v === null || v === undefined ? null : n + ':' + v; }; if (!Array.isArray(l) || !l.length) return '';
    var aus = l.slice().sort().map(function (k) { return k === 'keine' ? 'keine' : k === 'andere' ? ((r[w + 'Andere'] || []).length && r[w + 'Andere'].every(function (z) { return z && z.turnus && cent(z.betrag) !== null; }) ? JSON.stringify(r[w + 'Andere'].map(zeile)) : null) : x(cent(r[w + '_' + k]), k); }); return aus.some(function (y) { return y === null; }) ? '' : aus.join(',');
  }
  function wohnkostenKennung(a) { var wk = wohnkosten({ a: a, r: a.recht || {} }); return wk && wk.ganz !== null ? String(wk.ganz) : ''; }
  // Ein Teil kann nicht größer sein als das Ganze: Eigenanteil über den Wohnkosten, Netto über dem Brutto → Widerspruch, nichts eintragen
  function zuHoch(c, id) { var teil = cent(c.r[id]), wk = id === 'zahle' ? wohnkosten(c) : null, ganz = id === 'zahle' ? (wk ? wk.ganz : null) : brutto(c, id === 'netto' ? 'ein' : 'pein'); return teil !== null && ganz !== null && teil > ganz; }
  // Nach Heirat zählt das Vermögen beider: alles neu fragen. Nach Trennung oder Tod bleibt, was mir allein (oder mit Dritten) gehört; Zeilen des früheren Ehepartners und gemeinsame fallen weg
  function eheWeg(r, f, ohne) {
    var m = /^[vl]_(.+)$/.exec(f), v = r[f]; if (ohne && m) { var l = (r['l_' + m[1]] || []), rest = l.filter(function (z) { return !/^(partner|beide)$/.test(z.wem); }); if (f.charAt(0) === 'v' && (v === 'nein' || rest.length)) return; if (f.charAt(0) === 'l' && rest.length) { r[f] = rest; return; } }
    if (ohne && /^(schulden|belastung)$/.test(f) && v === 'nein') return; delete r[f];
  }
  function partnerWeg(r) { Object.keys(BINDUNG).forEach(function (f) { if (r[f] !== undefined && BINDUNG[f].indexOf('Ehe') >= 0) eheWeg(r, f, false); }); }
  var bau = null; function bindung() {
    return (bau = bau || FB().bindung({ bereich: 'recht',
      weg: function (a, w) { var ich = (a.personen || [])[0] || {}, pa = partnerKarte(a), neu = function (id) { return w.karten.indexOf(id) >= 0; }; if (neu(ich.id)) { delete a.recht; a.personen.forEach(function (p) { delete p.recht; }); return; } a.personen.forEach(function (p) { if (neu(p.id)) delete p.recht; }); if (a.recht && pa && neu(pa.id)) partnerWeg(a.recht); },
      orte: function (a) {
        var r = a.recht || {}, ich = (a.personen || [])[0] || {}, liste = function (l) { return Array.isArray(l) ? l.slice().sort().join(',') : ''; }, haus = {}; Object.keys(BINDUNG).forEach(function (k) { if (!JE_PERSON[k]) haus[k] = BINDUNG[k]; });
        return [{ o: a.recht, felder: haus, fest: { Familienstand: [familienstand(a)[0]], Ehe: [eheKennung(a)], Einnahmen: [liste(r.ein)], 'Einnahmen Partner': [liste(r.pein)], 'Mieten oder Eigentum': [a.wohnen], Wohnkosten: [wohnkostenKennung(a), a.personenWohnung], Einnahmebeträge: [betraege(r, 'ein')], Abzugsbeträge: [betraege(r, 'abz')], 'Einnahmebeträge Partner': [betraege(r, 'pein')], 'Abzugsbeträge Partner': [betraege(r, 'pabz')] },
          text: { Anschrift: { id: 'umgezogen', seite: 'wohnen', werte: ohneWohnung(ich) ? ['', '', '', ''] : [ich.str, ich.nr, ich.plz, ich.ort], fragen: r.sgb12 === 'nein' && !ohneWohnung(ich) }, Rechtssache: { id: 'gleich:sache', seite: 'reSache', werte: [r.sache], waechst: true, fragen: true }, Verfahren: { id: 'gleich:gericht', seite: 'reSache', werte: [r.gericht], waechst: true, fragen: true } },
          weg: function (o, f, alt, neu) { if (BINDUNG[f].indexOf('Ehe') >= 0 && alt[0] !== neu[0]) eheWeg(o, f, neu[0] === 'ohne'); else delete o[f]; } }]
          .concat((a.personen || []).map(function (p, i) { return { o: i ? p.recht : null, person: i, felder: JE_PERSON, fest: { Rolle: [p.rolle], Ehe: [p !== partnerKarte(a) ? '' : !eheKennung(a) ? '' : partner(a) === p ? 'ehe' : 'ohne'] } }; }));
      } }));
  }
  function partner(a) { var ich = (a.personen || [])[0] || {}, p = (a.personen || []).filter(function (x, i) { return i && x.rolle === 'partner'; })[0]; return p && /^(verheiratet|eingetragen)$/.test(ich.familienstand) && p.familienstand === ich.familienstand ? p : null; } // wie ehe() in src/akte.js
  function kontext(a, v, tag) { var alt = tag !== undefined && !frisch(a, tag); return { a: a, v: v, alt: alt, r: alt ? {} : a.recht || {}, ehe: !!partner(a), ich: (a.personen || [])[0] || {} }; }
  function ohneWohnung(ich) { return (ich.jn || {}).keinWohnsitz === 'ja'; }
  function familie(a) { return (a.personen || []).map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return x.i && x.p.rolle !== 'kindAussen'; }); }
  function verh(a, p) { return p === partner(a) ? (p.familienstand === 'eingetragen' ? 'Lebenspartner' : 'Ehegatte') : p.rolle === 'kind' && p.beziehung === 'leiblich' ? 'Kind' : p.rolle === 'kind' && p.beziehung === 'partnerkind' ? 'Stiefkind' : txt((p.recht || {}).uhVerh); }
  function zeilen(c, id) { var q = FRAGEN.filter(function (x) { return x.id === id; })[0], v = c.r[id]; return (!q.wenn || q.wenn(c)) && Array.isArray(v) ? v.slice(0, q.max) : []; }
  // Zeile vollständig? Jedes Feld außer nicht zutreffenden muss gültig sein; „wem“ nur, wenn gefragt
  function zeileOk(q, z, tag) { var K = A(); return Object.keys(q.felder).every(function (f) { var u = q.felder[f], v = (z || {})[f]; if (u.wenn && !u.wenn({ eintrag: z || {} })) return true; return u.art === 'betrag' ? !!K.betrag(v) : u.art === 'datum' ? !!(f === 'geb' ? K.datumLage(v, 'vor', tag) : K.datum(v)) : !!txt(v); }); }
  function gueltig(q, c, tag) { var v = c.r[q.id]; return Array.isArray(v) && v.length > 0 && v.every(function (z) { return zeileOk(q, z, tag); }); }
  function lage(q, c, tag) { return q.art === 'z' ? (gueltig(q, c, tag) ? 'ok' : 'fehlt') : B.sammeln([Object.assign({}, q, { wenn: null })], c, tag)[0].lage; }
  function offen(c, tag) { return FRAGEN.filter(function (q) { return !q.wenn || q.wenn(c); }).filter(function (q) { return lage(q, c, tag) === 'fehlt' || (/^(flaeche|zimmer)$/.test(q.id) && !menge(c.r[q.id])); }); }
  function zahl(v) { var t = txt(v); return /^\d{1,3}$/.test(t) && +t > 0 ? String(+t) : ''; }
  function menge(v) { var t = txt(v).replace(/\s*(m²|qm)$/i, ''); return /^\d{1,3}(,\d{1,2})?$/.test(t) && parseFloat(t.replace(',', '.')) > 0 ? t : ''; }

  function fehlende(a0, tag, v, land) {
    var a = bindung().passend(a0, tag, true), K = A(), c = kontext(a, v), ich = c.ich, aus = bindung().offene(a0, tag).filter(function (x) { return x.id !== (v === BH ? 'gleich:gericht' : 'gleich:sache'); }), dazu = function (id, seite, i, grund) { var x = { id: id, seite: seite }; if (i != null) x.person = i; if (grund) x.grund = grund; if (!aus.some(function (y) { return y.id === id && y.person === x.person; })) aus.push(x); };
    if (v === BH && /^(HH|HB)$/.test(land)) return [{ id: 'anderesLand', seite: 'reSache', grund: 'sperre' }]; // § 12 Abs. 1 BerHG
    var ja = v === BH ? ['rsv', 'andere', 'bisher', 'verfahren'].filter(function (k) { return c.r[k] === 'ja'; })[0] : ''; if (ja) return [{ id: ja, seite: 'reSache', grund: 'sperre' }];
    offen(c, tag).forEach(function (q) { dazu(q.k, q.gruppe); }); FRAGEN.forEach(function (q) { if (/^(zahle|netto|pnetto)$/.test(q.id) && (!q.wenn || q.wenn(c)) && zuHoch(c, q.id)) dazu(q.k, q.gruppe, null, 'widerspruch'); }); if (!geht(c)) return aus;
    ['vor', 'nach'].forEach(function (k) { if (!txt(ich[k])) dazu(k, 'person', 0); }); if (!K.datumLage(ich.geb, 'vor', tag)) dazu('geb', 'person', 0); if (!ohneWohnung(ich)) ['str', 'nr', 'plz', 'ort'].forEach(function (k) { if (k === 'plz' ? !K.plz(ich.plz) : !txt(ich[k])) dazu(k, 'person', 0); });
    if (K.FAM.indexOf(ich.familienstand) < 0) dazu('familienstand', 'familie', 0); var pa = (a.personen || []).filter(function (p, i) { return i && p.rolle === 'partner'; })[0]; if (pa && /^(verheiratet|eingetragen)$/.test(ich.familienstand) && K.FAM.indexOf(pa.familienstand) < 0) dazu('familienstand', 'familie', a.personen.indexOf(pa));
    if (v === PKH || c.r.sgb12 === 'nein') familie(a).forEach(function (x) {
      var o = x.p.recht || {}, e = x.p === partner(a), fehlt = function (k) { dazu(k, 'reFamilie', x.i); }; ['vor', 'nach'].forEach(function (k) { if (!txt(x.p[k])) dazu(k, 'person', x.i); }); if (!/^(ja|nein)$/.test(o.uh)) { fehlt('uh'); return; } if (o.uh !== 'ja') return; if (!K.datumLage(x.p.geb, 'vor', tag)) dazu('geb', 'person', x.i);
      if (!verh(a, x.p)) fehlt('uhVerh'); if (e && c.r.sgb12 !== 'ja') return; if (!/^(ja|nein)$/.test(o.uhEin)) fehlt('uhEin'); else if (o.uhEin === 'ja' && !K.betrag(o.uhEinB)) fehlt('uhEinB'); // Ehe- oder Lebenspartner: Einnahmen stehen schon oben
    });
    if (c.r.sgb12 === 'nein' && !ohneWohnung(ich)) {
      if (K.umzugOffen(a)) dazu('umgezogen', 'wohnen'); if (!/^(miete|eigentum|keine)$/.test(a.wohnen)) dazu('wohnen', 'wohnen'); if (!zahl(a.personenWohnung)) dazu('personenWohnung', 'wohnen');
      if (a.wohnen === 'miete') { if (!/^(ja|nein)$/.test(a.pauschal)) dazu('pauschal', 'miete'); else (a.pauschal === 'ja' ? ['pauschalmiete'] : ['grundmiete', 'nebenkosten', 'heizkosten']).forEach(function (k) { if (!K.betrag(a[k])) dazu(k, 'miete'); }); }
    }
    if (!frisch(a, tag)) dazu('stand', 'reStart', null, (a.recht || {}).stand ? 'veraltet' : ''); return aus;
  }
  function gesperrt(a, v, land) { a = bindung().passend(a); return v === BH && (/^(HH|HB)$/.test(land) || ['rsv', 'andere', 'bisher', 'verfahren'].some(function (k) { return (a.recht || {})[k] === 'ja'; })); }
  // Beratungshilfe: Die Datei gilt für Bayern. Überall sonst Blatt; schriftlich nur mit dem amtlichen Formular, sonst beim Amtsgericht zu Protokoll (§ 1 Nr. 1 BerHFV)
  function formulare(a, v, land) { return gesperrt(a, v, land) ? [] : [{ vordruck: v === BH && land !== 'BY' ? '' : v }]; }

  // ---------- Rechnen: nur Summen bestätigter Beträge ----------
  function cent(v) { var t = A().betrag(v); return t ? Math.round(parseFloat(t.replace(/\./g, '').replace(',', '.')) * 100) : null; }
  function euro(n) { return n == null ? '' : A().betrag((n / 100).toFixed(2).replace('.', ',')); }
  function summe(l) { return l.some(function (x) { return x == null; }) ? null : l.reduce(function (s, x) { return s + x; }, 0); }
  // Brutto gesamt; unregelmäßiges Geld zählt mit einem Zwölftel des Jahres (Ausfüllhinweis C). Einmaliges: null = trägt die Person selbst ein
  function brutto(c, w) {
    var l = c.r[w]; if (!Array.isArray(l) || !l.length) return null; if (l[0] === 'keine') return 0; var andere = zeilen(c, w + 'Andere'); if (andere.some(function (z) { return z.turnus === 'einmal'; }) || (l.indexOf('andere') >= 0 && !andere.length)) return null;
    return summe(l.filter(function (k) { return k !== 'andere'; }).map(function (k) { return cent(c.r[w + '_' + k]); }).concat(andere.map(function (z) { var x = cent(z.betrag); return x == null ? null : z.turnus === 'jahr' ? Math.round(x / 12) : x; })));
  }
  function wohnkosten(c) {
    var a = c.a; if (a.wohnen === 'eigentum') return { art: 'eig', kalt: c.r.eigZins, heiz: c.r.eigHeiz, neben: c.r.eigNeben, ganz: summe([cent(c.r.eigZins), cent(c.r.eigHeiz), cent(c.r.eigNeben)]) };
    if (a.wohnen !== 'miete' || !A().wohnungGilt(a)) return null; return a.pauschal === 'ja' ? { art: 'miete', ganz: cent(a.pauschalmiete) } : a.pauschal === 'nein' ? { art: 'miete', kalt: a.grundmiete, heiz: a.heizkosten, neben: a.nebenkosten, ganz: summe([cent(a.grundmiete), cent(a.heizkosten), cent(a.nebenkosten)]) } : null;
  }
  // „Girokonto Sparkasse (Mira Müller)“: Beide Vordrucke fragen, wem es gehört
  function besitz(c, z) { var pa = partner(c.a), n = function (p) { return txt(txt(p.vor) + ' ' + txt(p.nach)); }; return txt(z.was) + ' (' + ({ ich: n(c.ich) + ' allein', partner: pa ? n(pa) + ' allein' : '', beide: 'beide gemeinsam', mit: n(c.ich) + ' gemeinsam mit anderen' }[z.wem] || '') + ')'; }
  function angehoerige(c) { // im Haushalt nie ein Betrag: Der Unterhalt wird dort nicht nur durch Zahlung gewährt (Ausfüllhinweis E)
    var a = c.a, K = A(), l = familie(a).filter(function (x) { return (x.p.recht || {}).uh === 'ja'; }).map(function (x) {
      var o = x.p.recht, e = x.p === partner(a) && c.r.sgb12 !== 'ja', keine = e && Array.isArray(c.r.pein) && c.r.pein[0] === 'keine'; return { name: txt(x.p.nach) + ', ' + txt(x.p.vor), geb: x.p.geb, verh: verh(a, x.p), betrag: '', ein: e ? (keine ? 'nein' : K.betrag(c.r.pnetto) ? 'ja' : '') : o.uhEin, einB: e ? c.r.pnetto : o.uhEinB };
    });
    return l.concat(zeilen(c, 'aussen').map(function (z) { return { name: txt(z.name) + ', ' + txt(z.adresse), geb: z.geb, verh: txt(z.verh), betrag: z.betrag, ein: z.ein, einB: z.einB }; }));
  }

  // ---------- Einträge ----------
  var FS = { ledig: 'ledig', verheiratet: 'verheiratet', getrennt: 'getrennt', geschieden: 'geschieden', verwitwet: 'verwitwet', eingetragen: 'verpartnert', aufgehoben: 'Partnerschaft aufgehoben' };
  function eintraege(a, tag, v) {
    a = bindung().passend(a, tag); var c = kontext(a, v, tag), K = A(), r = c.r, ich = c.ich, aus = [], t = function (k, w) { w = txt(w); if (w) aus.push({ k: k, wert: w }); }, x = function (k) { aus.push({ k: k }); }, jn = function (k, w) { if (/^(ja|nein)$/.test(w)) x(k + '_' + w); }, b = function (k, w) { t(k, K.betrag(w)); }, da = function (q) { if (/^(zahle|netto|pnetto)$/.test(q) && zuHoch(c, q)) return false; q = FRAGEN.filter(function (y) { return y.id === q; })[0]; return (!q.wenn || q.wenn(c)) && lage(q, c, tag) === 'ok'; };
    aus.art = v; aus.blatt = /^name$/; // Beratungshilfe: Die Felder für Restschuld und eigenen Anteil sind sehr schmal, passen sie nicht, bleiben die übrigen Angaben trotzdem stehen
    aus.gruppen = [/^uh\d_/, /^l_konto/, /^l_grund/, /^l_kfz/, /^l_bar/, /^l_lv/, /^l_sonst/, v === BH ? /^s\d_(was|bei|zweck)$/ : /^s\d_/, /^b\d_/, v === BH ? /^wGanz$/ : /^w(Kalt|Heiz|Neben|Ganz|Ich)$/, /^e(Kalt|Heiz|Neben|Ganz|Ich)$/]; if (gesperrt(a, v, '')) return aus;
    t('name', txt(ich.nach) && txt(ich.vor) ? txt(ich.nach) + ', ' + txt(ich.vor) + (txt(ich.geburtsname) && txt(ich.geburtsname) !== txt(ich.nach) ? ', geb. ' + txt(ich.geburtsname) : '') : ''); t('geb', K.datumLage(ich.geb, 'vor', tag)); t('fs', FS[ich.familienstand]); t('tel', ich.tel); var an = B.anschrift(ich); if (an.str && an.ort && !ohneWohnung(ich)) t('anschrift', an.str + ', ' + an.ort);
    if (c.alt) return aus; if (da('beruf')) t('beruf', r.beruf);
    if (v === BH) { ['rsv', 'andere', 'bisher', 'verfahren'].forEach(function (k) { if (r[k] === 'nein') x(k); }); if (geht(c)) { t('sache', r.sache); if (r.schonBeraten === 'ja' && da('beratenAm') && da('beratenVon')) { t('beratenAm', K.datum(r.beratenAm)); t('beratenVon', r.beratenVon); } } }
    else { t('gericht', r.gericht); jn('kosten', r.kosten); if (da('kostenHoehe')) t('kostenHoehe', r.kostenHoehe); if (da('verein')) jn('verein', r.verein); if (da('vereinWer')) t('vereinWer', r.vereinWer); jn('uhPflicht', r.uhPflicht); if (da('uhWer')) t('uhWer', r.uhWer); }
    if (!geht(c)) return aus; if (v === PKH || voll(c)) angehoerige(c).slice(0, v === BH ? 4 : 5).forEach(function (y, i) { var q = 'uh' + i + '_'; t(q + 'name', y.name); t(q + 'geb', K.datumLage(y.geb, 'vor', tag)); t(q + 'verh', y.verh); b(q + 'betrag', y.betrag); if (v === PKH) jn(q + 'ein', y.ein); else if (y.ein === 'nein') x(q + 'ein_nein'); if (y.ein === 'ja') b(q + 'einB', y.einB); });
    if (!voll(c)) return aus; // Sozialhilfe mit Bescheid: Die übrigen Abschnitte bleiben leer
    var wk = wohnkosten(c), ohne = ohneWohnung(ich), leute = zahl(a.personenWohnung);
    if (v === BH) {
      var br = brutto(c, 'ein'); if (br !== null) t('brutto', euro(br)); if (br === 0) t('netto', '0,00'); else if (da('netto')) b('netto', r.netto); if (c.ehe && Array.isArray(r.pein) && r.pein.length && r.pein[0] !== 'keine') { x('partner'); if (da('pnetto')) b('nettoP', r.pnetto); }
      if (!ohne) { t('flaeche', menge(r.flaeche)); if (wk && wk.ganz !== null) { t('wGanz', euro(wk.ganz)); if (da('zahle')) b('wIch', r.zahle); } if (leute === '1') x('allein'); else if (+leute > 1) { x('mit'); t('mitZahl', String(+leute - 1)); } }
    } else {
      [['ein', ''], ['pein', 'p']].forEach(function (y) {
        if (y[0] === 'pein' && !c.ehe) return; var l = r[y[0]]; if (!Array.isArray(l) || !l.length) return; Object.keys(ART).filter(function (k) { return k !== 'keine'; }).forEach(function (k) { jn(y[1] + 'e_' + k, l.indexOf(k) >= 0 ? 'ja' : 'nein'); if (k !== 'andere' && l.indexOf(k) >= 0) b(y[1] + 'eb_' + k, r[y[0] + '_' + k]); });
        zeilen(c, y[0] + 'Andere').forEach(function (z, i) { t(y[1] + 'ea' + i, txt(z.was) + ', ' + { monat: 'monatlich', jahr: 'jährlich', einmal: 'einmalig' }[z.turnus]); b(y[1] + 'eab' + i, z.betrag); });
      });
      [['abz', ''], ['pabz', 'p']].forEach(function (y) { if (!da(y[0])) return; r[y[0]].forEach(function (k) { if (k === 'keine') return; if (da(y[0] + '_' + k)) b(y[1] + 'a_' + k, r[y[0] + '_' + k]); t(y[1] + 'at_' + k, r[y[0] + 'Was_' + k]); }); });
      if (!ohne) { t('flaeche', menge(r.flaeche)); t('zimmer', menge(r.zimmer)); t('leute', leute); if (/^(miete|eigentum)$/.test(a.wohnen)) { jn('mieter', a.wohnen === 'miete' ? 'ja' : 'nein'); jn('eigner', a.wohnen === 'eigentum' ? 'ja' : 'nein'); }
        if (wk && wk.ganz !== null) { var p = wk.art === 'miete' ? 'w' : 'e'; b(p + 'Kalt', wk.kalt); b(p + 'Heiz', wk.heiz); b(p + 'Neben', wk.neben); t(p + 'Ganz', euro(wk.ganz)); if (da('zahle')) b(p + 'Ich', r.zahle); } }
    }
    var gruppen = v === BH ? { konto: ['konto'], grund: ['grund'], kfz: ['kfz'], sonst: ['bar', 'lv', 'sonst'] } : { konto: ['konto'], grund: ['grund'], kfz: ['kfz'], bar: ['bar'], lv: ['lv'], sonst: ['sonst'] };
    Object.keys(gruppen).forEach(function (g) { // „Nein“ nur, wenn jede dazugehörige Frage verneint ist
      var w = gruppen[g].map(function (k) { return r['v_' + k]; }), l = gruppen[g].reduce(function (s, k) { return s.concat(da('l_' + k) ? r['l_' + k].slice(0, 3) : []); }, []); jn('v_' + g, w.indexOf('ja') >= 0 ? 'ja' : w.every(function (y) { return y === 'nein'; }) ? 'nein' : ''); if (!l.length) return;
      if (v === BH && l.length > 3) return; // drei Fragen, ein Feld: dann ganz auf ein eigenes Blatt (vonHand)
      t('l_' + g + '_was', l.map(function (z) { return besitz(c, z); }).join('; ')); t('l_' + g + '_wert', l.map(function (z) { return K.betrag(z.wert); }).join('; ')); if (v === BH) ['ich', 'partner', 'beide'].forEach(function (y) { if (l.some(function (z) { return z.wem === y; })) x('l_' + g + '_' + y); });
    });
    if (v === BH) jn('schulden', r.schulden); if (da('raten')) zeilen(c, 'raten').forEach(function (z, i) { var q = 's' + i + '_'; if (v === BH) { t(q + 'was', z.was); t(q + 'bei', z.bei); t(q + 'zweck', z.zweck); b(q + 'rest', z.rest); b(q + 'ich', z.ich); } else { t(q + 'was', txt(z.was) + ', ' + txt(z.bei) + ', ' + txt(z.zweck) + ', bis ' + K.datum(z.bis)); b(q + 'rest', z.rest); b(q + 'gesamt', z.gesamt); b(q + 'ich', z.ich); } });
    if (v === BH) jn('belastung', r.belastung); if (da('lasten')) { if (v === BH) { t('b0_was', zeilen(c, 'lasten').map(function (z) { return txt(z.was); }).join('; ')); t('b0_ich', euro(summe(zeilen(c, 'lasten').map(function (z) { return cent(z.ich); })))); } else zeilen(c, 'lasten').forEach(function (z, i) { t('b' + i + '_was', z.was); b('b' + i + '_ich', z.ich); }); }
    return aus;
  }

  function vonHand(a, tag, v, f, ergebnis) {
    a = bindung().passend(a, tag); var c = kontext(a, v, tag), roh = kontext(a, v), r = roh.r, aus = ['unterschrift', 'belege'], dazu = function (x) { if (aus.indexOf(x) < 0) aus.push(x); }, da = !!(f && f.vordruck);
    if (c.alt) dazu('stand'); if (!txt(c.ich.tel)) dazu('offen:tel'); if (ohneWohnung(c.ich)) dazu('keinWohnsitz'); if (r.sgb12 === 'ja') dazu('beilage:sozialhilfe');
    if (v === BH) { dazu('amtsgericht'); if (!da) dazu('keinVordruck'); if (r.schonBeraten === 'ja') dazu('vierWochen'); if (r.sgb12 === 'nein' && brutto(roh, 'ein') === null && Array.isArray(r.ein)) dazu('brutto'); if (r.schulden === 'ja') dazu('ratenBis'); if (r.sgb12 === 'nein' && a.wohnen === 'keine' && !ohneWohnung(c.ich)) dazu('wohnkostenKeine'); if (r.schulden === 'ja' || r.belastung === 'ja') if (roh.ehe) dazu('partnerZahlt'); if (['bar', 'lv', 'sonst'].reduce(function (m, k) { return m + (r['v_' + k] === 'ja' && Array.isArray(r['l_' + k]) ? r['l_' + k].length : 0); }, 0) > 3) dazu('vermoegenBlatt'); }
    else { dazu('antragSelbst'); dazu('gesetzlicherVertreter'); if (!txt(r.gericht)) dazu('offen:gericht'); dazu('belegnummern'); if (r.sgb12 === 'nein' && r.schulden === 'ja') dazu('ratenSeit'); if (r.uhPflicht === 'ja') dazu('zweiteErklaerung'); if (['abz', 'pabz'].some(function (k) { return r.sgb12 === 'nein' && (k === 'abz' || roh.ehe) && /steuer|sv/.test((r[k] || []).join()); })) dazu('abzugArt'); if (a.wohnen === 'eigentum') dazu('kreditHaus'); if (a.wohnen === 'keine' && r.sgb12 === 'nein') dazu('wohnverhaeltnis'); if (r.sgb12 === 'nein' && ['ein', 'pein'].every(function (k) { return (k === 'pein' && !roh.ehe) || (r[k] || [])[0] === 'keine'; })) dazu('lebensunterhalt'); }
    if (/^(verheiratet|eingetragen|getrennt)$/.test(c.ich.familienstand) && !roh.ehe) dazu('ehegatte'); if (angehoerige(roh).length > (v === BH ? 4 : 5)) dazu('mehrAngehoerige');
    if (FRAGEN.some(function (q) { return q.art === 'z' && Array.isArray(r[q.id]) && r[q.id].length >= q.max && (!q.wenn || q.wenn(roh)); })) dazu('mehrZeilen'); if (Object.keys(HABEN).some(function (k) { return r['v_' + k] === 'ja' && (r['l_' + k] || []).some(function (z) { return z.wem === 'mit'; }); })) dazu('miteigentum');
    if (r.sgb12 === 'nein') { if ((r.ein || [])[0] !== 'keine') dazu('beilage:einkommen'); if (/^(miete|eigentum)$/.test(a.wohnen)) dazu('beilage:wohnkosten'); if (r.v_konto === 'ja') dazu('beilage:konto'); if (r.schulden === 'ja' || r.belastung === 'ja') dazu('beilage:zahlungen'); }
    B.nachFuellen(ergebnis).forEach(dazu); return aus;
  }

  // Zum Abschreiben: jede beantwortete Frage
  function datenblatt(a, tag, v) {
    a = bindung().passend(a, tag); var c = kontext(a, v, tag), K = A(), aus = [], ich = c.ich, z = function (g, n, w, frei) { var y = { gruppe: g, name: n, wert: txt(w) }; if (!y.wert) y[frei ? 'offen' : 'fehlt'] = true; aus.push(y); }, P = GRUPPEN.rePerson, an = B.anschrift(ich); if (gesperrt(a, v, '')) return aus;
    z(P, 'Nachname', ich.nach); z(P, 'Vorname', ich.vor); z(P, 'Geburtsname', ich.geburtsname, true); z(P, 'Geburtsdatum', K.datumLage(ich.geb, 'vor', tag)); z(P, 'Familienstand', FS[ich.familienstand]); z(P, 'Anschrift', ohneWohnung(ich) ? 'zurzeit ohne feste Wohnung' : an.str && an.ort ? an.str + ', ' + an.ort : ''); z(P, 'Telefon', ich.tel, true);
    if (c.alt) { z(P, 'Sind die Angaben noch aktuell? Bitte in SoLo bestätigen', ''); return aus; }
    var teil = function (g) { FRAGEN.filter(function (q) { return q.gruppe === g && (!q.wenn || q.wenn(c)); }).forEach(function (q) {
      if (q.art !== 'z') { aus.push(B.zeilen(B.sammeln([q], c, tag), GRUPPEN)[0]); return; }
      z(GRUPPEN[g], q.name, zeilen(c, q.id).map(function (y) { return /^l_/.test(q.id) ? besitz(c, y) + ': ' + K.betrag(y.wert) + ' €' : Object.keys(q.felder).map(function (f) { var u = q.felder[f]; return u.wenn && !u.wenn({ eintrag: y }) ? '' : u.art === 'betrag' ? K.betrag(y[f]) + ' €' : u.art === 'jn' ? 'eigene Einnahmen: ' + txt(y[f]) : u.wahl ? (u.wahl.filter(function (w) { return w[0] === y[f]; })[0] || [])[1] : txt(y[f]); }).filter(Boolean).join(', '); }).join('; '));
    }); };
    ['reSache', 'reKosten', 'rePerson', 'reFamilie'].forEach(teil);
    if (v === PKH || (geht(c) && voll(c))) familie(a).forEach(function (x) { var y = angehoerige(c).filter(function (q) { return q.name === txt(x.p.nach) + ', ' + txt(x.p.vor); })[0]; z(GRUPPEN.reFamilie, 'Unterhalt für ' + txt(txt(x.p.vor) + ' ' + txt(x.p.nach)), (x.p.recht || {}).uh === 'nein' ? 'nein' : y ? 'ja, geboren ' + K.datum(y.geb) + ', ' + y.verh + ', eigene Einnahmen: ' + (y.ein === 'ja' ? K.betrag(y.einB) + ' € netto im Monat' : y.ein) : ''); });
    teil('reGeld'); if (voll(c) && geht(c)) { var br = brutto(c, 'ein'); if (br !== null) z(GRUPPEN.reGeld, 'Einnahmen brutto im Monat zusammen', euro(br) + ' €'); } teil('reAbzug'); teil('reWohnen');
    if (voll(c) && geht(c) && !ohneWohnung(ich)) { var wk = wohnkosten(c); z(GRUPPEN.reWohnen, 'Personen in der Wohnung', zahl(a.personenWohnung)); if (wk) { if (wk.art === 'miete' && wk.kalt) { z(GRUPPEN.reWohnen, 'Miete ohne Nebenkosten', K.betrag(wk.kalt) + ' €'); z(GRUPPEN.reWohnen, 'Heizung', K.betrag(wk.heiz) + ' €'); z(GRUPPEN.reWohnen, 'Übrige Nebenkosten', K.betrag(wk.neben) + ' €'); } z(GRUPPEN.reWohnen, 'Wohnkosten im Monat zusammen', wk.ganz === null ? '' : euro(wk.ganz) + ' €'); } }
    teil('reVermoegen'); teil('reLast'); return aus;
  }
  return { BH: BH, PKH: PKH, FRAGEN: FRAGEN, BINDUNG: BINDUNG, bindung: bindung, GRUPPEN: GRUPPEN, ART: ART, HABEN: HABEN, partner: partner, familie: familie, verh: verh, kontext: kontext, gueltig: gueltig, brutto: function (a, w) { return brutto(kontext(a, PKH), w); }, bestaetige: bestaetige, formulare: formulare, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand, datenblatt: datenblatt, FASSUNGEN: FASSUNGEN() };

  // ---------- Felder ----------
  function FASSUNGEN() {
    var LV = 'Versicherung, Versicherungsnehmer, Datum des Vertrages/Handelt es sich um eine zusätzliche Altersvor'; // Feldnamen sind im Original nach 100 Zeichen abgeschnitten
    var f = { rsv: 'B-In der vorliegenden Angelegenheit tritt keine Rechtsschutzversicherung ein', andere: 'B2- In dieser Angelegenheit besteht fu\u0308r mich nach meiner Kenntnis keine andere Möglichkeit, kostenlose Beratung und Vertretung in Anspruch zu nehmen', bisher: 'B3-In dieser Angelegenheit ist mir bisher Beratungshilfe weder bewilligt noch versagt worden', verfahren: 'B4- In dieser Angelegenheit wird oder wurde von mir bisher kein gerichtliches Verfahren gefu\u0308hrt',
      name: 'Antragsteller (Name, Vorname ggf Geburtsname)', beruf: 'Beruf, Erwerbstätigkeit', geb: 'Geburtsdatum des Antragstellers', fs: 'Familienstand des Antragstellers', anschrift: 'Anschrift Straße,Hausnummer,Postleitzahl,Wohnort des Antragstellers', tel: 'Tagsüber Telefonisch erreichbar unter Nummer', sache: 'Ich beantrage Beratungshilfe in folgender Angelegenheit (bitte Sachverhalt kurz erläutern)',
      brutto: 'C1-Einkünfte, brutto', netto: 'C2-Einkünfte, netto', partner: 'C3-Einkünfte Partner', nettoP: 'C4-Einkünfte, Partner, netto', flaeche: 'D1-Wohnung', wGanz: 'D2-Wohnkosten', wIch: 'D3-Teilwohnkosten', allein: 'D4-Wohnung, alleine', mit: 'D5-Wohnung, gemeinsam', mitZahl: 'D6-Wonung, weitere Personen',
      v_konto_nein: 'F1-Konten1', v_konto_ja: 'F1-Konten2', l_konto_ich: 'F1-InhaberA', l_konto_partner: 'F2-InhaberB', l_konto_beide: 'F2-InhaberC', l_konto_was: 'F3-Bank1', l_konto_wert: 'F4-Kontostand', v_grund_nein: 'F5-Grundeigentum1', v_grund_ja: 'F5-Grundeigentum2', l_grund_ich: 'F6-EigentümerA', l_grund_partner: 'F6-EigentümerB', l_grund_beide: 'F6-EigentümerC', l_grund_was: 'F7-Nutzungsart', l_grund_wert: 'F8-Verkehrswert',
      v_kfz_nein: 'F9-Kraftfahrzeug1', v_kfz_ja: 'F9-Kraftfahrzeuge2', l_kfz_ich: 'F10-KraftfahrzeugeA', l_kfz_partner: 'F10-KraftfahrzeugB', l_kfz_beide: 'F10-KraftfahrzeugC', l_kfz_was: 'F11-Fahrzeugart', l_kfz_wert: 'F12-Verkehrswert', v_sonst_nein: 'F13-Vermögenswerte1', v_sonst_ja: 'F13-Vermögenswerte2', l_sonst_ich: 'F14-InhaberA', l_sonst_partner: 'F14-InhaberB', l_sonst_beide: 'F14-VermögenswerteC', l_sonst_was: 'F15-Bezeichnung', l_sonst_wert: 'F16-Rückkaufswert oder Verkehrswert in EUR',
      schulden_nein: 'G1-VerpflichtungenN', schulden_ja: 'G1-VerpflichtungenJ', belastung_nein: 'G9-Sonstige BelastungenN', belastung_ja: 'G9-Sonstige BelastungenJ', b0_was: 'G10-Belastungen', b0_ich: 'G11-Zahlung', beratenAm: 'Datum, Beratung', beratenVon: 'Beratungsperson' }, i, n;
    for (i = 0; i < 4; i++) { n = i ? String(i + 1) : ''; f['uh' + i + '_name'] = 'E1-Person' + (i + 1); f['uh' + i + '_geb'] = 'E2-Geburtsdatum' + n; f['uh' + i + '_verh'] = 'E3-Familienverhältnis' + n; f['uh' + i + '_betrag'] = 'E4-Zahlung' + (i + 1); f['uh' + i + '_ein_nein'] = 'E5-Einnahmen' + (i + 1); f['uh' + i + '_einB'] = 'E6-Betrag' + (i + 1); }
    for (i = 0; i < 3; i++) { n = i + 1; f['s' + i + '_was'] = 'G2-' + n; f['s' + i + '_bei'] = 'G3-' + n; f['s' + i + '_zweck'] = 'G4-Verwendungszweck' + n; f['s' + i + '_rest'] = 'G6-Restschuld' + n; f['s' + i + '_ich'] = 'G7-Zahlung' + n; }
    var g = { gericht: 'Bezeichnung, Ort und Geschäftsnummer des Gerichts', name: 'Name, Vorname, ggf. Geburtsname', beruf: 'Beruf, Erwerbstätigkeit', geb: 'Geburtsdatum', fs: 'Familienstand', anschrift: 'Anschrift (Straße, Hausnummer, Postleitzahl, Wohnort)', tel: 'Tagsüber erreichbar unter Nummer', kosten_nein: 'B1', kosten_ja: 'B2', kostenHoehe: 'Höhe der Kosten', verein_nein: 'B3', verein_ja: 'B4', vereinWer: 'Bezeichnung der Versicherung', uhPflicht_nein: 'C1', uhPflicht_ja: 'C2', uhWer: 'Name des Unterhaltspflichtigen',
      e_andere_nein: 'E25', e_andere_ja: 'E26', ea0: 'Andere Einnahmen 1', eab0: 'Bruttobezug 1', ea1: 'Andere Einnahmen 2', eab1: 'Bruttobezug 2', pe_andere_nein: 'E51', pe_andere_ja: 'E52', pea0: 'Andere Einnahmen Partner/Partnerin 1', peab0: 'Bruttobezug Partner/Partnerin 1', pea1: 'Andere Einnahmen Partner/Partnerin 2', peab1: 'Bruttobezug Partner/Partnerin 2',
      flaeche: '1. Gesamtgröße des Wohnraums, den Sie allein oder gemeinsam mit anderen Personen bewohnen', zimmer: '2. Zahl der Zimmer', leute: '3. \u0007Anzahl der Personen, die den Wohnraum insgesamt bewohnen', mieter_nein: 'H1', mieter_ja: 'H2', eigner_nein: 'H3', eigner_ja: 'H4',
      wKalt: 'Wohnkosten als Mieter/Mieterin - Miete ohne Nebenkosten', wHeiz: 'Wohnkosten als Mieter/Mieterin - Heizungskosten', wNeben: 'Wohnkosten als Mieter/Mieterin - übrige Nebenkosten', wGanz: 'Gesamtbetrag als Mieter/Mieterin', wIch: 'Ich allein zahle davon als Mieter/Mieterin', eKalt: 'Kosten als Eigentümer/Eigentümerin - Zinsen und Tilgung', eHeiz: 'Kosten als Eigentümer/Eigentümerin - Heizungskosten', eNeben: 'Kosten als Eigentümer/Eigentümerin - übrige Nebenkosten', eGanz: 'Gesamtbetrag als Eigentümer/Eigentümerin', eIch: 'Ich allein zahle davon als Eigentümer/Eigentümerin' };
    for (i = 0; i < 5; i++) { n = i + 1; g['uh' + i + '_name'] = 'Angehöriger Nr. ' + n; g['uh' + i + '_geb'] = 'Geburtsdatum ' + n; g['uh' + i + '_verh'] = 'Verhältnis ' + n; g['uh' + i + '_betrag'] = 'Monatsbetrag ' + n; g['uh' + i + '_ein_nein'] = 'D' + (2 * i + 1); g['uh' + i + '_ein_ja'] = 'D' + (2 * i + 2); g['uh' + i + '_einB'] = 'Betrag ' + n; }
    // [Art, Nummer des „Nein“ bei mir, beim Partner, Name des Betragsfelds]; „Ja“ ist die nächste Nummer
    var E1 = 'Monatliche Bruttoeinnahmen durch ', E2 = 'Monatliche Bruttoeinnahmen Partner/Partnerin durch ';
    [['arbeit', 1, 27, 'nichtselbständige Arbeit in Euro', ''], ['selbst', 3, 29, 'selbständige Arbeit/Gewerbebetrieb/Land- und Forstwirtschaft in Euro', ''], ['miete', 5, 31, 'Vermietung und Verpachtung in Euro', ''], ['kapital', 7, 33, 'Kapitalvermögen in Euro', ''], ['kinder', 9, 35, 'Kindergeld/Kinderzuschlag in Euro', ' '], ['wohngeld', 11, 37, 'Wohngeld in Euro', ''], ['unterhalt', 13, 39, 'Unterhalt in Euro', ' '], ['rente', 15, 41, 'Rente/Pension in Euro', ''], ['alg', 17, 43, 'Arbeitslosengeld in Euro', ' '], ['ggeld', 19, 45, 'Bürgergeld in Euro', ' '], ['krank', 21, 47, 'Krankengeld in Euro', ' '], ['eltern', 23, 49, 'Elterngeld in Euro', ' ']]
      .forEach(function (y) { g['e_' + y[0] + '_nein'] = 'E' + y[1]; g['e_' + y[0] + '_ja'] = 'E' + (y[1] + 1); g['pe_' + y[0] + '_nein'] = 'E' + y[2]; g['pe_' + y[0] + '_ja'] = 'E' + (y[2] + 1); g['eb_' + y[0]] = (E1 + y[3] + y[4]).slice(0, 100); g['peb_' + y[0]] = (E2 + y[3] + (y[0] === 'arbeit' ? '' : ' ')).slice(0, 100); });
    [['steuer', 'Steuern/Solidarzuschlag', 'Steuern/Solidaritätszuschlag'], ['sv', 'Sozialversicherungsbeiträge', 'Sozialversicherungsbeiträge'], ['vers', 'Sonstige Versicherungen', 'Sonstige Versicherungen'], ['fahrt', 'Fahrt zur Arbeit (Kosten für öffentliche Verkehrsmittel oder einfache Entfernung bei KFZ-Nutzung)', 'Fahrtkosten'], ['werbung', 'Sonstige Werbungskosten/Betriebsausgaben', 'Sonstige Werbungskosten/Betriebsausgaben']]
      .forEach(function (y) { if (!/^(steuer|sv)$/.test(y[0])) { g['at_' + y[0]] = y[1]; g['pat_' + y[0]] = (y[1] + ' Partner/Partnerin').slice(0, 100); } g['a_' + y[0]] = 'Monatliche Abzüge in Euro durch ' + y[2]; g['pa_' + y[0]] = 'Monatliche Abzüge in Euro durch ' + y[2] + ' Partner/Partnerin'; });
    [['konto', 1, 'Art des Kontos, Kontoinhaber, Kreditinstitut', 'Kontostand'], ['grund', 3, 'Größe, Anschrift/Grundbuchbezeichnung, Allein- oder Miteigentum, Zahl der Wohneinheiten ', 'Verkehrswert Grundeigentum'], ['kfz', 5, 'Marke, Typ, Baujahr, Anschaffungsjahr, Allein- oder Miteigentum, Kilometerstand ', 'Verkehrswert Kfz'], ['bar', 7, 'Bargeldbetrag in EUR, Bezeichnung der Wertgegenstände, Allein- oder Miteigentum ', 'Verkehrswert Bargeld'], ['lv', 9, '', 'Rückkaufswert '], ['sonst', 11, 'Bezeichnung, Allein- oder Miteigentum ', 'Verkehrswert sonstige Vermögenswerte']]
      .forEach(function (y) { g['v_' + y[0] + '_nein'] = 'G' + y[1]; g['v_' + y[0] + '_ja'] = 'G' + (y[1] + 1); g['l_' + y[0] + '_was'] = y[2] || LV; g['l_' + y[0] + '_wert'] = y[3]; });
    for (i = 0; i < 3; i++) { n = i + 1; g['s' + i + '_was'] = 'Sonstige Zahlungsverpflichtungen ' + n; g['s' + i + '_rest'] = 'Restschuld in Euro (sonstige Zahlungsverpflichtungen) ' + n; g['s' + i + '_gesamt'] = 'Gesamtbelastung mtl. ' + n; g['s' + i + '_ich'] = 'Ich allein zahle davon (sonstige Zahlungsverpflichtungen) ' + n; }
    for (i = 0; i < 2; i++) { g['b' + i + '_was'] = 'Besondere Belastungen ' + (i + 1); g['b' + i + '_ich'] = 'Ich allein zahle davon (besondere Belastungen) ' + (i + 1); }
    // Feste Schriftgröße: zwei Felder sind niedriger als ihre Schrift; mehrzeilige ohne Größe schreibt das PDF-Programm sonst größer, als hineinpasst
    var KLEIN = { 'C4-Einkünfte, Partner, netto': 7, 'Datum, Beratung': 6 }; ['sache', 'l_konto_was', 'l_konto_wert', 'l_grund_was', 'l_grund_wert', 'l_kfz_was', 'l_kfz_wert', 'l_sonst_was', 'l_sonst_wert', 'b0_was', 's0_was', 's0_bei', 's0_zweck', 's1_was', 's1_bei', 's1_zweck', 's2_was', 's2_bei', 's2_zweck'].forEach(function (k) { KLEIN[f[k]] = k === 'sache' ? 9 : 8; });
    return [{ id: 'BH-BY-2026-11', art: BH, name: 'Antrag auf Bewilligung von Beratungshilfe', stand: 'November 2026', pruef: [[121, '5897ff72f1d88']], kodierung: true, kleiner: KLEIN, felder: f }, { id: 'PKH-2026-07', art: PKH, name: 'Erklärung über die persönlichen und wirtschaftlichen Verhältnisse bei Prozess- oder Verfahrenskostenhilfe', stand: 'Juli 2026', pruef: [[284, '1436f920a39a07']], kodierung: true, felder: g }];
  }
})();
if (typeof module !== 'undefined' && module.exports) module.exports = RechtAntrag;
