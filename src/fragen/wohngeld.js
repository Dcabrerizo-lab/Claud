// Fragen zum Wohngeldantrag (src/wohngeld-antrag.js): Bundesmuster, Bayern (BY), Sachsen-Anhalt (ST). Form der Tabelle: gemeinsamer Fragen-Bildschirm src/antragsfragen.js, geprüft mit test/fragen-lauf.js.
// Nur Texte und Speicherorte, kein Rechnen. Bedeutung je Frage aus den Vordrucken (gelesen am 25.12.2026, docs/VORDRUCKE-LAENDER.md).
// Vereinbarungen: liste mit max: 1 = ein Satz zusammengehöriger Felder. keine: { text, ist, setz } = „Keine Einnahmen“ ausdrücklich. setz mit [] oder '' = Antwort leeren, nie „nein“. wenn(k) an einer Frage: nur dann unter „ändern“ anbieten.
// buendel: Dasselbe Frage-Objekt steht bei mehreren Kürzeln und beantwortet alle auf einmal → nur einmal zeichnen. „Du“ = Person 1 der Akte.
var FragenWohngeld = (function () {
  'use strict';
  /* global WohngeldAntrag */
  var node = typeof require === 'function', M = function () { return typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : node ? require('../wohngeld-antrag.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, jnWert = function (v) { return v === 'ja' || v === 'nein' ? v : undefined; };
  var wg = function (k) { return (k.a.wg = k.a.wg || {}); }, by = function (k) { return k.land === 'BY'; }, st = function (k) { return k.land === 'ST'; };
  var leute = function (k) { return [(k.a.personen || [])[0] || {}].concat(M().mitglieder(k.a).map(function (x) { return x.p; })); };
  var streit = function (k) { return (k.x || {}).grund === 'widerspruch'; };
  function mitName(t, n) { return t.replace(/\{n\}/g, function (m, stelle) { return n === 'Diese Person' && stelle ? 'diese Person' : n; }); }
  function du(ich, andere) { return function (k) { return k.i ? mitName(andere, k.name) : ich; }; }
  function kurz(t) { return t.length > 140 ? t.slice(0, 137) + '…' : t; }
  // Angaben zur Wohnung: Anschrift mitspeichern, für die sie gelten
  function merke(k, id) { if (M().WOHNUNG.indexOf(id) >= 0) M().merkeWohnung(k.a, true); }
  function einfach(id, q) { q.lies = function (k) { return wg(k)[id]; }; q.setz = function (k, v) { wg(k); merke(k, id); wg(k)[id] = v; }; return q; }
  function jn(id, text, hilfe) { return einfach(id, { art: 'jn', text: text, hilfe: hilfe || '' }); }
  // Mehrere Ja/Nein-Fragen auf einer Seite: Angekreuztes ist „ja“, der Rest „nein“ (steht so in der Hilfe). punkte: [Kürzel, Text, Erklärung, Länder: BUND | BY]
  function buendel(text, punkte) {
    // Ist ein Teil schon beantwortet (anderer Vordruck), wird nur der offene Rest gezeigt: nichts Bekanntes überschreiben, nichts vorausgewählt, was noch nicht gespeichert ist
    var fuer = function (k) { var l = punkte.filter(function (y) { return !y[3] || y[3] === (by(k) ? 'BY' : 'BUND'); }), offen = l.filter(function (y) { return !jnWert(wg(k)[y[0]]); }); return offen.length ? offen : l; };
    return { art: 'mehr', buendel: 'haushalt', zurueckAnders: true, alle: punkte, text: text, hilfe: 'Kreuze alles an, was stimmt. Was du nicht ankreuzt, gilt als „nein“.',
      wahl: function (k) { return fuer(k).map(function (y) { return y.slice(0, 3); }).concat([['Keine', 'Nichts davon']]); },
      lies: function (k) { var l = fuer(k).map(function (y) { return y[0]; }), ja = l.filter(function (y) { return wg(k)[y] === 'ja'; }); return !l.every(function (y) { return jnWert(wg(k)[y]); }) ? undefined : ja.length ? ja : ['Keine']; },
      setz: function (k, v) { fuer(k).forEach(function (y) { if (v && v.length) wg(k)[y[0]] = v.indexOf(y[0]) >= 0 ? 'ja' : 'nein'; else delete wg(k)[y[0]]; }); },
      zufall: function (k, z) { var l = fuer(k).map(function (y) { return y[0]; }).filter(function () { return z() < 0.4; }); return l.length ? l : ['Keine']; } };
  }
  var AMT = 'Grundsicherungsgeld (früher Bürgergeld), Grundsicherung, Sozialhilfe, Asyl- oder Jugendhilfe, Mietzuschuss vom Jobcenter für Azubis.', SELTENES = 'Auch kein Verletztengeld, keine Kriegsopferhilfe und kein Vorschuss auf die Rente in Höhe von Grundsicherungsgeld.';
  var AENDERT = [['nein', 'Nein, sie bleibt gleich'], ['weniger', 'Ja, sie wird niedriger'], ['mehr', 'Ja, sie wird höher']];
  var zukunft = function (k, z) { return '0' + z.zahl(1, 9) + '.0' + z.zahl(1, 9) + '.' + (+String(k.tag).slice(0, 4) + 1); };
  var m2 = function (k, z) { return String(z.zahl(20, 140)) + z.aus(['', ',5']); }, cent2 = function (n) { return ',' + ('0' + n).slice(-2); };

  // ---------- Einnahmen je Person (p.brutto; auch WBS in BB und Datenblatt). Werte sind der Text, der im Vordruck steht ----------
  var ARTEN = [['Lohn', 'Lohn oder Gehalt', 'Auch Minijob oder Nebenjob'], ['Ausbildungsvergütung', 'Geld aus der Ausbildung'], ['Rente', 'Rente oder Pension'], ['Arbeitslosengeld', 'Arbeitslosengeld', 'Von der Agentur für Arbeit, nicht vom Jobcenter'], ['Krankengeld', 'Krankengeld'], ['Kurzarbeitergeld', 'Kurzarbeitergeld'],
    ['Elterngeld', 'Elterngeld'], ['Mutterschaftsgeld', 'Mutterschaftsgeld'], ['Unterhalt', 'Unterhalt'], ['Unterhaltsvorschuss', 'Unterhaltsvorschuss', 'Vom Jugendamt, wenn der andere Elternteil nicht zahlt'], ['BAföG oder BAB', 'BAföG oder Berufsausbildungsbeihilfe'], ['Selbständige Arbeit', 'Selbständige Arbeit oder Gewerbe', 'Hier zählt der Gewinn'],
    ['Weihnachts- oder Urlaubsgeld', 'Weihnachts- oder Urlaubsgeld'], ['Zinsen und Dividenden', 'Zinsen oder Dividenden'], ['Vermietung', 'Miete, die jemand an euch zahlt'], ['Geld von anderen Personen', 'Geld von Eltern, Großeltern oder Freunden'], ['Einnahmen aus dem Ausland', 'Einnahmen aus dem Ausland'], ['Sachleistungen', 'Sachleistungen', 'Zum Beispiel regelmäßig kostenloses Essen'], ['anders', 'Etwas anderes']];
  var kennt = function (v) { return ARTEN.some(function (y) { return y[0] === v && v !== 'anders'; }); };
  // Sachsen-Anhalt nimmt nur monatlich, täglich, jährlich. Einmaliges hat eine eigene Frage
  function turnus(k) { var l = [['monat', 'im Monat'], ['woche', 'in der Woche'], ['tag', 'am Tag'], ['jahr', 'im Jahr'], ['einmal', 'einmalig']], jetzt = (k.eintrag || {}).turnus; return l.filter(function (y) { return y[0] === jetzt || !(y[0] === 'einmal' || (y[0] === 'woche' && st(k))); }); }
  var EINNAHME = {
    art: { art: 'wahl', text: 'Welche Art von Einnahme?', wahl: ARTEN }, name: { art: 'text', text: 'Wie heißt diese Einnahme?', wenn: function (k) { return k.eintrag.art === 'anders'; } },
    betrag: { art: 'betrag', text: 'Wie hoch ist die Einnahme in Euro?', hilfe: kostenHilfe}, turnus: { art: 'wahl', text: 'Für welchen Zeitraum gilt der Betrag?', wahl: turnus }
  };
  // Betrag in der anderen Bedeutung (vor oder nach Abzug der Kosten, aus einem anderen Antrag): bleibt an der Zeile erhalten
  function anderer(x, nach) { var soll = M().kostenSoll(x.art, nach); if (!soll) return null; return x.kosten && x.kosten !== soll && txt(x.betrag) ? { kosten: x.kosten, betrag: x.betrag, turnus: x.turnus } : x.andere && x.andere.kosten !== soll ? x.andere : null; }
  function kostenHilfe(k) {
    var art = k.eintrag.art === 'anders' ? txt(k.eintrag.name) : k.eintrag.art, soll = M().kostenSoll(art, by(k)), miete = soll && M().kostenSoll(art, false) === 'vor', bekannt = k.eintrag.andere && !txt(k.eintrag.betrag) ? 'Für einen anderen Antrag hast du den Betrag ' + (k.eintrag.andere.kosten === 'vor' ? 'vor' : 'nach') + ' Abzug der Kosten angegeben. ' : '';
    if (soll === 'vor') return bekannt + (bekannt ? 'Hier zählen alle Mieteinnahmen.' : 'Alles, was ihr an Miete bekommt. Eure Kosten dafür kannst du der Wohngeldstelle nachweisen.');
    if (soll) return bekannt ? bekannt + 'Hier zählt der Betrag danach.' : miete ? 'Was nach Abzug der Kosten übrig bleibt. Es steht im Steuerbescheid.' : 'Der Gewinn: Einnahmen minus Ausgaben für den Betrieb, vor Steuern und Krankenkasse.';
    return 'Der Betrag vor allen Abzügen (brutto), auch wenn Steuern und Krankenkasse gleich abgehen.';
  }
  function kostenText(art, nach) { return { vor: ' vor Abzug der Kosten', nach: ' nach Abzug der Kosten' }[M().kostenSoll(art, nach)] || ''; }
  var ein = function (p) { return Array.isArray(p.brutto) ? p.brutto.filter(function (x) { return txt(x.art) || txt(x.betrag); }) : []; };
  var brutto = { art: 'liste', neu: 'Weitere Einnahme', max: 8, keine: { text: 'Keine Einnahmen', ist: function (k) { return k.p.bruttoKeine === true && !ein(k.p).length; }, setz: function (k, an) { if (an) { k.p.brutto = []; k.p.bruttoKeine = true; } else delete k.p.bruttoKeine; } }, felder: EINNAHME, text: du('Welche Einnahmen hast du?', 'Welche Einnahmen hat {n}?'),
    hilfe: function (k) { return streit(k) ? 'Hier steht „keine Einnahmen“, es sind aber auch Beträge eingetragen. Was stimmt?' : 'Trag alles ein, auch kleine Beträge, Minijobs und Hilfe von der Familie.'; },
    lies: function (k) { var l = ein(k.p); return l.length ? l.map(function (x) { var o = {}; if (txt(x.art)) o.art = kennt(x.art) ? x.art : 'anders'; if (o.art === 'anders') o.name = x.art; if (x.betrag !== undefined && (!M().kostenSoll(x.art, by(k)) || M().betragVon(x, by(k)))) o.betrag = M().kostenSoll(x.art, by(k)) ? M().betragVon(x, by(k)) : x.betrag; var zeit = M().turnusVon(x, by(k)); if (zeit) o.turnus = zeit; var fremd = anderer(x, by(k)); if (fremd) o.andere = fremd; return o; }) : k.p.bruttoKeine === true ? [] : undefined; },
    setz: function (k, l) { l = l || []; if (!l.length && ein(k.p).length) delete k.p.bruttoKeine; k.p.brutto = l.map(function (x) { var o = { art: x.art === 'anders' ? x.name : x.art, betrag: x.betrag, turnus: x.turnus }, soll = M().kostenSoll(o.art, by(k)); if (soll) { o.kosten = soll; if (x.andere && x.andere.kosten !== soll) o.andere = x.andere; } return o; }); if (l.length) k.p.bruttoKeine = false; },
    zufall: function (k, z) { var l = []; for (var n = z() < 0.3 ? 0 : z.zahl(1, 5); n; n--) { var o = { art: z.aus(ARTEN)[0] }; if (o.art === 'anders') o.name = 'Trinkgeld'; o.betrag = z.zahl(5, 2500) + cent2(z.zahl(0, 99)); o.turnus = z.aus(turnus(Object.assign({}, k, { eintrag: {} })))[0]; l.push(o); } if (!l.length) brutto.keine.setz(k, true); return l; } };

  // ---------- Was in der Miete steckt: fünf Fragen des Vordrucks auf einer Seite ----------
  var TEILE = [['heizung', 'Heizung'], ['warmwasser', 'Warmes Wasser'], ['strom', 'Strom oder Gas im Haushalt', 'Nur, wenn du es an den Vermieter zahlst'], ['garage', 'Garage oder Stellplatz'], ['service', 'Servicepauschale', 'Zum Beispiel für einen Notruf oder die Vermittlung von Pflege']];
  var TEILFELD = {}; TEILE.forEach(function (y) {
    TEILFELD[y[0]] = { art: 'wahl', text: y[1], hilfe: y[2] || '', wahl: [['nein', 'Nicht enthalten'], ['ja', 'Enthalten, der Betrag ist bekannt'], ['ohne', 'Enthalten, aber ohne eigenen Betrag', 'Im Mietvertrag steht dafür kein eigener Betrag.']] };
    TEILFELD[y[0] + 'Betrag'] = { art: 'betrag', text: 'Wie viel Euro im Monat?', wenn: function (k) { return k.eintrag[y[0]] === 'ja'; } };
  });
  var enthalten = { art: 'liste', max: 1, buendel: 'haushalt', text: 'Was ist in deiner Miete schon enthalten?', hilfe: 'Schau in den Mietvertrag oder in die letzte Mieterhöhung.', felder: TEILFELD,
    lies: function (k) { var o = {}, en = wg(k).enthalten || {}; TEILE.forEach(function (y) { var e = en[y[0]] || {}; if (e.da === 'nein') o[y[0]] = 'nein'; if (e.da === 'ja') { if (e.ohne === true) o[y[0]] = 'ohne'; else { o[y[0]] = 'ja'; if (e.betrag !== undefined) o[y[0] + 'Betrag'] = e.betrag; } } }); return [o]; },
    setz: function (k, l) { wg(k); merke(k, 'enthalten'); var o = (l || [])[0] || {}, en = (wg(k).enthalten = wg(k).enthalten || {}); TEILE.forEach(function (y) { var v = o[y[0]]; if (v === 'nein') en[y[0]] = { da: 'nein' }; else if (v === 'ohne') en[y[0]] = { da: 'ja', ohne: true }; else if (v === 'ja') en[y[0]] = { da: 'ja', betrag: o[y[0] + 'Betrag'] }; else delete en[y[0]]; }); },
    zufall: function (k, z) { var o = {}; TEILE.forEach(function (y) { o[y[0]] = z.aus(['nein', 'ja', 'ohne']); if (o[y[0]] === 'ja') o[y[0] + 'Betrag'] = z.zahl(5, 60) + ',50'; }); return [o]; } };

  var ABZUG = buendel('Was davon trifft auf dich oder jemanden in deinem Haushalt zu?', [
    ['werbungskosten', 'Hohe Kosten für die Arbeit', 'Zum Beispiel Fahrten: mehr als der jährliche Pauschbetrag vom Finanzamt. Beim Minijob: alle Ausgaben für die Arbeit.', 'BUND'], ['betreuungskosten', 'Wir bezahlen Kinderbetreuung', 'Zum Beispiel für den Kindergarten', 'BUND'],
    ['behinderungPflege', 'Schwerbehinderung oder Pflegegrad', 'Oder Opfer der Verfolgung in der Zeit des Nationalsozialismus', 'BUND']]);
  var SELTEN = buendel('Was davon trifft zu?', [
    ['wohngeldVor12', 'Ich habe in den letzten 12 Monaten schon Wohngeld beantragt oder bekommen', '', 'BY'], ['andereWohnung', 'Ich bekomme Wohngeld für eine andere Wohnung oder habe es dafür beantragt', '', 'BUND'], ['zweitwohnsitz', 'Ich habe noch eine zweite Wohnung'],
    ['mitgliedAndereWohnung', 'Jemand anderes aus dem Haushalt hat noch eine andere Wohnung', '', 'BY'], ['verstorben', 'Jemand aus dem Haushalt ist in den letzten 12 Monaten gestorben'], ['aufgefordert', 'Das Jobcenter oder Sozialamt hat uns aufgefordert, Wohngeld zu beantragen']]);

  var fragen = {
    brutto: brutto,
    schonDa: jn('schonDa', 'Wohnst du schon in der Wohnung, für die du Wohngeld möchtest?', 'Bei einem Umzug gilt der Antrag für die neue Wohnung.'),
    neueAnschrift: { art: 'wahl', zurueckAnders: true, text: 'Bist du in die neue Wohnung eingezogen, und ist das jetzt deine Anschrift?', hilfe: function (k) { return kurz('Neue Wohnung: ' + M().neueWohnung(k.a) + '.'); }, wahl: [['ja', 'Ja, das ist jetzt meine Anschrift', 'Sie gilt dann für alle Anträge.'], ['nein', 'Nein, ich wohne woanders', 'Dann bleibt die bisherige Anschrift. Du kannst sie ändern.']],
      lies: function () { return undefined; }, setz: function (k, v) { if (v === 'ja' || v === 'nein') M().eingezogen(k.a, v === 'ja'); } },
    imAusland: { art: 'wahl', text: function (k) { return (k.x || {}).grund === 'widerspruch' ? 'Welche Anschrift gilt zurzeit?' : 'Liegt deine jetzige Wohnung in Deutschland?'; }, wahl: function (k) { return (k.x || {}).grund === 'widerspruch' ? [['nein', M().inland(k.a) || 'Eine Anschrift in Deutschland', 'In Deutschland'], ['ja', txt(k.a.personen[0].auslandAnschrift) || 'Eine Anschrift im Ausland', 'Im Ausland']] : [['nein', 'Ja, in Deutschland', 'Dann brauchen wir die vollständige Anschrift.'], ['ja', 'Nein, im Ausland']]; },
      wenn: function (k) { return !!k.a.personen[0].imAusland; }, lies: function (k) { return k.a.personen[0].imAusland; }, setz: function (k, v) { M().auslandWahl(k.a, v); } },
    auslandAnschrift: { art: 'text', text: 'Wie ist deine jetzige Anschrift im Ausland?', hilfe: 'Alles in eine Zeile, so wie auf einem Brief, mit Land. Eine Postleitzahl ist nicht nötig.', wenn: function (k) { return k.a.personen[0].imAusland === 'ja'; }, lies: function (k) { return k.a.personen[0].auslandAnschrift; }, setz: function (k, v) { k.a.personen[0].auslandAnschrift = v; } },
    umgezogen: { art: 'wahl', zurueckAnders: true, text: function (k) { return wg(k).wohnung ? 'Hat sich deine Wohnung geändert?' : 'Gelten deine Angaben zur Wohnung für diese Anschrift?'; }, hilfe: function (k) { return !wg(k).wohnung ? kurz((M().wohnungJetzt(k.a) || 'Deine Anschrift fehlt noch') + '. Zum Beispiel Größe und Miete.') : kurz('Bisher: ' + (wg(k).wohnung || 'unbekannt') + '. Jetzt: ' + M().wohnungJetzt(k.a) + '.'); }, wahl: function (k) { return wg(k).wohnung ? [['ja', 'Ja, das ist eine andere Wohnung', 'Dann fragen wir alles zur Wohnung neu.'], ['nein', 'Nein, die Anschrift ist nur anders geschrieben']] : [['nein', 'Ja, sie gelten für diese Wohnung'], ['ja', 'Nein, sie sind für eine andere Wohnung', 'Dann fragen wir alles zur Wohnung neu.']]; },
      lies: function () { return undefined; }, setz: function (k, v) { if (v === 'ja' || v === 'nein') M().wohnungNeu(k.a, v === 'ja'); } },
    geschwisterArt: { art: 'wahl', text: function (k) { return mitName('Wie ist {n} mit dir verwandt?', k.name); }, wahl: [['geschwister', 'Mein Bruder oder meine Schwester'], ['neffe', 'Mein Neffe oder meine Nichte', 'Ein Kind meines Bruders oder meiner Schwester']], wenn: function (k) { return k.p.beziehung === 'geschwister'; }, lies: function (k) { return k.p.geschwisterArt; }, setz: function (k, v) { k.p.geschwisterArt = v; } },
    // Haushalt nach § 5 WoGG: mitwohnende Verwandte zählen, Mitbewohner und Untermieter nicht
    mitVerwandt: { art: 'wahl', text: function (k) { return mitName('Ist {n} mit dir oder mit deinem Partner oder deiner Partnerin verwandt?', k.name); }, hilfe: 'Verwandte, die bei dir leben, zählen beim Wohngeld zum Haushalt.', wenn: function (k) { return !!k.p && k.p.rolle === 'andere'; },
      wahl: [['eltern', 'Meine Mutter oder mein Vater'], ['partnereltern', 'Eltern meines Partners oder meiner Partnerin'], ['grosseltern', 'Meine Großeltern'], ['enkel', 'Mein Enkelkind'], ['geschwister', 'Mein Bruder oder meine Schwester'], ['nah', 'Anders nah verwandt, auch über Partner', 'Zum Beispiel Nichte, Neffe, Tante, Onkel, Schwager oder Schwiegerkind'], ['pflege', 'Pflegekind, Pflegemutter oder Pflegevater'], ['fern', 'Weiter entfernt verwandt', 'Zum Beispiel Cousin oder Cousine'], ['nein', 'Nicht verwandt', 'Zum Beispiel Mitbewohner, Untermieter oder Freunde']],
      lies: function (k) { return k.p.wgVerwandt; }, setz: function (k, v) { M().verwandtSetzen(k.a, k.p, v); } },
    neuStr: einfach('neuStr', { art: 'text', text: 'In welcher Straße liegt die neue Wohnung?' }), neuNr: einfach('neuNr', { art: 'text', text: 'Welche Hausnummer hat die neue Wohnung?' }),
    neuPlz: einfach('neuPlz', { art: 'text', text: 'Welche Postleitzahl hat die neue Wohnung?', zufall: function () { return '91054'; } }), neuOrt: einfach('neuOrt', { art: 'text', text: 'In welchem Ort liegt die neue Wohnung?' }),
    einzug: einfach('einzug', { art: 'datum', text: 'Wann ziehst du in die neue Wohnung ein?', hilfe: 'Der Tag muss noch kommen. Bist du schon eingezogen? Dann ändere die Antwort davor.', aendern: ['schonDa'], zufall: zukunft }),

    gefoerdert: jn('gefoerdert', 'Ist deine Wohnung eine Sozialwohnung mit einer begrenzten Miete?', 'Das heißt: Der Staat hat den Bau gefördert. Es steht im Mietvertrag, oder du fragst den Vermieter.'),
    dritterZahlt: einfach('dritterZahlt', { art: 'wahl', text: 'Hat jemand bei der Ausländerbehörde oder Botschaft unterschrieben, für dich oder andere im Haushalt zu bezahlen?', hilfe: 'Das Papier heißt „Verpflichtungserklärung“. Ein Beispiel: Verwandte haben sie für das Visum abgegeben.', wahl: [['ja', 'Ja, es gibt so eine Erklärung'], ['nein', 'Nein, es gibt keine']] }),
    nichtHaushalt: einfach('nichtHaushalt', { art: 'jn', text: 'Wohnen bei dir noch Menschen, die nicht zu deinem Haushalt gehören?', aendern: ['haushalt'],
      hilfe: function (k) { return streit(k) ? 'Du hast jemanden eingetragen, der nicht verwandt ist. Ist die Person ausgezogen, nimm sie bei „Wer lebt bei dir?“ heraus.' : 'Zum Beispiel Mitbewohner in einer WG oder Untermieter. Verwandte, die bei dir leben, gehören zum Haushalt.'; } }),
    anzahlAendert: jn('anzahlAendert', 'Zieht in den nächsten Monaten jemand ein oder aus, oder kommt ein Baby?', 'Gemeint ist auf Dauer, nicht nur zu Besuch.'),
    transfer: einfach('transfer', { art: 'wahl', text: 'Geht es bei jemandem von euch um Geld vom Amt zum Leben?', hilfe: AMT, wahl: [['ja', 'Ja', 'Wir bekommen es, haben es beantragt, es wurde in den letzten 2 Monaten abgelehnt, oder es fiel durch eine Sanktion ganz weg.'], ['nein', 'Nein', SELTENES]] }),
    transferBY: einfach('transferBY', { art: 'wahl', text: 'Geht es bei jemandem von euch um Geld vom Amt zum Leben?', hilfe: AMT, wahl: [['ja', 'Ja', 'Jemand von uns bekommt es oder hat es beantragt.'], ['nein', 'Nein', SELTENES]] }),
    ausgeschlossenAndere: jn('ausgeschlossenAndere', 'Kannst du selbst kein Wohngeld bekommen, beantragst es aber für andere im Haushalt?', 'Zum Beispiel, weil du Geld vom Jobcenter oder Sozialamt bekommst, deine Kinder aber nicht.'),
    leistungBY: jn('leistungBY', 'Bekommt jemand von euch eine andere Leistung, oder ist sie beantragt?', 'Rente, Kinderzuschlag, Unterhaltsvorschuss, BAföG, Berufsausbildungsbeihilfe, Ausbildungsgeld, Übergangsgeld, Verletztengeld oder Wohngeld.'),
    gesetzlicheBetreuung: jn('gesetzlicheBetreuung', 'Hat das Gericht für dich oder andere Erwachsene im Haushalt eine Betreuung bestellt?', 'Gemeint ist eine rechtliche Betreuung mit Ausweis, nicht Pflege oder Kinderbetreuung.'),
    betreuungGeteilt: jn('betreuungGeteilt', 'Lebt ein Elternteil getrennt und teilt ihr euch die Betreuung eines Kindes?', 'Beide kümmern sich zeitweise um das Kind, auch wenn es bei einem öfter ist. Das gilt auch für Pflegeeltern.'),

    unterhaltZahlen: { art: 'jn', text: 'Zahlst du oder jemand anderes aus deinem Haushalt Unterhalt?', hilfe: function (k) { return streit(k) ? 'Bei einer Person steht „zahlt Unterhalt“. Antwortest du „nein“, gilt das für alle und für alle Anträge.' : 'Zum Beispiel für ein Kind, das nicht bei euch wohnt.'; },
      // Dieselbe Tatsache steht je Person in der Akte: Das ausdrückliche „nein“ für alle löst den Widerspruch, sonst gäbe es keinen Ausweg
      lies: function (k) { return jnWert(wg(k).unterhaltZahlen); }, setz: function (k, v) { wg(k).unterhaltZahlen = v; if (streit(k) && v === 'nein') leute(k).forEach(function (p) { if ((p.jn || {}).zahltUnterhalt === 'ja') p.jn.zahltUnterhalt = 'nein'; }); } },
    unterhaltOffen: jn('unterhaltOffen', 'Müsste jemand an euch Unterhalt zahlen, zahlt aber nicht oder zu wenig?', 'Zum Beispiel der andere Elternteil. Gemeint ist Unterhalt, den ihr bisher nicht bekommen konntet.'),
    einmalig: jn('einmalig', 'Gab es in den letzten 12 Monaten einmalig Geld, oder kommt in den nächsten 12 Monaten welches?', 'Zum Beispiel eine Abfindung, eine Nachzahlung der Rente oder Geld von einer Versicherung. Es zählt für alle im Haushalt.'),
    einmalig3Jahre: jn('einmalig3Jahre', 'Gab es in den letzten 3 Jahren einmalig Geld, oder kommt in den nächsten 12 Monaten welches?', 'Zum Beispiel eine Abfindung, eine Nachzahlung der Rente oder Geld von einer Versicherung. Es zählt für alle im Haushalt.'),
    einmaligVor: jn('einmaligVor', 'Hat jemand von euch in den letzten 12 Monaten eine Abfindung oder Entschädigung bekommen?', 'Auch ähnliche einmalige Zahlungen zählen.'), einmaligNach: jn('einmaligNach', 'Bekommt jemand von euch in den nächsten 12 Monaten eine Abfindung oder Entschädigung?', 'Auch ähnliche einmalige Zahlungen zählen.'),
    sonderzahlung: jn('sonderzahlung', 'Bekommt jemand von euch Weihnachtsgeld, Urlaubsgeld oder andere Sonderzahlungen?', 'Zum Beispiel auch eine Prämie vom Arbeitgeber.'),
    // Die Grenze hängt an der Zahl der Personen: mitspeichern, ändert sie sich, wird neu gefragt
    vermoegenHoch: { art: 'wahl', text: function (k) { return leute(k).length > 1 ? 'Wie viel Vermögen habt ihr zusammen?' : 'Wie viel Vermögen hast du?'; }, wahl: function (k) { var g = (60 + 30 * (leute(k).length - 1)) + '.000 Euro'; return [['nein', 'Höchstens ' + g], ['ja', 'Mehr als ' + g]]; },
      lies: function (k) { return wg(k).vermoegenHoch; }, setz: function (k, v) { wg(k).vermoegenHoch = v; wg(k).vermoegenN = leute(k).length; }, hilfe: 'Vor allem zählen Geld, Aktien und Häuser oder Grundstücke, in denen ihr nicht selbst wohnt. Auch im Ausland.' },
    vermoegenBY: einfach('vermoegenBY', { art: 'wahl', text: 'Hat jemand von euch Vermögen, zum Beispiel Erspartes, ein Auto oder eine Lebensversicherung?', hilfe: 'Auch kleine Beträge zählen hier. Vermögen heißt nicht, dass es kein Wohngeld gibt.', wahl: [['ja', 'Ja, jemand von uns hat Vermögen'], ['nein', 'Nein, niemand von uns hat Vermögen']] }),
    kindergeld: jn('kindergeld', 'Bekommt jemand Kindergeld für ein Kind aus deinem Haushalt?', 'Auch, wenn der andere Elternteil es bekommt.'),
    einnahmenAendern: einfach('einnahmenAendern', { art: 'wahl', text: 'Ändern sich eure Einnahmen in den nächsten 12 Monaten?', hilfe: 'Zum Beispiel durch eine neue Arbeit, Rente oder das Ende vom Elterngeld.', wahl: [['nein', 'Nein'], ['weniger', 'Ja, es wird weniger'], ['mehr', 'Ja, es wird mehr']] }),

    ichBin: einfach('ichBin', { art: 'wahl', text: 'Wie wohnst du in dieser Wohnung?', wahl: [['haupt', 'Zur Miete', 'Der Mietvertrag ist mit dem Vermieter.'], ['unter', 'Zur Untermiete', 'Du mietest von jemandem, der selbst Mieter ist.'], ['heim', 'In einem Heim oder einer besonderen Wohnform'], ['eigenesMfh', 'Im eigenen Haus mit mehr als zwei Wohnungen', 'Bei höchstens zwei Wohnungen oder einer Eigentumswohnung passt ein anderer Antrag: der Lastenzuschuss.'], ['sonst', 'Anders', 'Zum Beispiel Genossenschaftswohnung oder Dauerwohnrecht']] }),
    vermieterVerwandt: jn('vermieterVerwandt', 'Bist du mit deinem Vermieter oder deiner Vermieterin verwandt?'), verwandtHaus: jn('verwandtHaus', 'Ist jemand aus deinem Haushalt mit dem Vermieter oder der Vermieterin verwandt?', 'Das gilt auch für dich selbst.'),
    flaeche: einfach('flaeche', { art: 'zahl', text: 'Wie viele Quadratmeter hat deine Wohnung?', hilfe: function (k) { return by(k) ? 'Bei Untermiete zählen nur die Räume, die du gemietet hast. Die Größe steht im Mietvertrag.' : 'Die Größe steht im Mietvertrag.'; }, zufall: m2 }),
    gesamtmiete: einfach('gesamtmiete', { art: 'betrag', text: 'Wie viel Miete zahlst du im Monat insgesamt?', aendern: ['enthalten:heizung'], zufall: function (k, z) { return z.zahl(310, 1500) + ',00'; },
      hilfe: function (k) { return streit(k) ? 'Die Beträge für Heizung und anderes sind zusammen höher als die ganze Miete. Prüfe beides.' : wg(k).ichBin === 'eigenesMfh' ? 'Im eigenen Haus zählt, was eine ähnliche Wohnung mit Nebenkosten kosten würde.' : 'Alles, was an den Vermieter geht, mit allen Nebenkosten.'; } }),
    'enthalten:anDritte': { art: 'liste', max: 1, text: 'Zahlst du Wohnkosten direkt an andere und nicht an den Vermieter?', hilfe: 'Zum Beispiel für Müll, Wasser oder den Kabelanschluss.', felder: { da: { art: 'jn', text: 'Zahlst du an andere?' }, betrag: { art: 'betrag', text: 'Wie viel Euro im Monat zusammen?', wenn: function (k) { return k.eintrag.da === 'ja'; } } },
      lies: function (k) { var e = (wg(k).enthalten || {}).anDritte || {}, o = {}; if (jnWert(e.da)) o.da = e.da; if (e.da === 'ja' && e.betrag !== undefined) o.betrag = e.betrag; return [o]; }, setz: function (k, l) { wg(k); merke(k, 'enthalten'); (wg(k).enthalten = wg(k).enthalten || {}).anDritte = Object.assign({}, (l || [])[0]); }, zufall: function (k, z) { return z() < 0.5 ? [{ da: 'nein' }] : [{ da: 'ja', betrag: z.zahl(5, 90) + ',00' }]; } },
    mieteGemindert: jn('mieteGemindert', 'Zahlst du zurzeit weniger Miete als vereinbart?', 'Zum Beispiel wegen Schimmel, oder weil der Vermieter die Miete gesenkt hat.'),
    mietzuschussAndere: jn('mietzuschussAndere', 'Bekommst du von jemandem oder einer Stelle einen Teil der Miete?', 'Zum Beispiel von den Eltern oder von einer Behörde.'), mietzuschussBY: jn('mietzuschussBY', 'Bekommst du einen Zuschuss zur Miete, oder ist einer beantragt?', 'Zum Beispiel von den Eltern, vom Arbeitgeber oder von einer Behörde.'),
    mieteAendert: einfach('mieteAendert', { art: 'wahl', text: 'Ändert sich deine Miete in den nächsten 12 Monaten?', wahl: AENDERT }),
    wohnrecht: jn('wohnrecht', 'Hat jemand von euch einen Vertrag vom Notar, nach dem er oder sie in einer Wohnung kostenlos wohnen darf?', 'Das heißt „Wohnrecht“. Man bekommt es zum Beispiel, wenn man sein Haus den Kindern überschreibt.')
  };
  ['werbungskosten', 'betreuungskosten', 'behinderungPflege'].forEach(function (id) { fragen[id] = ABZUG; });
  ['wohngeldVor12', 'andereWohnung', 'zweitwohnsitz', 'mitgliedAndereWohnung', 'verstorben', 'aufgefordert'].forEach(function (id) { fragen[id] = SELTEN; });
  TEILE.forEach(function (y) { fragen['enthalten:' + y[0]] = enthalten; });

  // ---------- „Stimmt das noch?“: alles, was nur im Monat der Bestätigung gilt, mit Beträgen. Je Zeile: [Name, Wert, Kürzel zum Ändern, Person] ----------
  function euro(v) { var m = /^(\d[\d.]*)(,(\d{1,2}))?(\s?€)?$/.exec(txt(v)); return m ? m[1].replace(/\./g, '').replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + ((m[3] || '') + '00').slice(0, 2) + ' Euro' : txt(v) || 'Betrag fehlt'; }
  var ERWERB = { an: 'Angestellt', be: 'Verbeamtet', se: 'Selbständig', az: 'Ausbildung oder Studium', re: 'Rente oder Pension', al: 'Arbeitslos', so: 'Nicht erwerbstätig' }, ZEIT = { monat: 'im Monat', woche: 'in der Woche', tag: 'am Tag', jahr: 'im Jahr', einmal: 'einmalig' };
  // Angaben zu einer anderen Wohnung stehen nicht dabei: danach wird eigens gefragt (umgezogen)
  function personText(p) { return [txt(txt(p.vor) + ' ' + txt(p.nach)), txt(p.geb) && 'geboren ' + txt(p.geb), txt(p.geburtsort), txt(p.geburtsland), txt(p.staat), txt(p.familienstand), txt(p.tel) && 'Telefon ' + txt(p.tel)].filter(Boolean).join(', '); }
  function zeigt(k) {
    var z = [], ab = M().wohnungAb(k.a), alles = wg(k), o = ab ? Object.keys(alles).reduce(function (n, f) { if (M().WOHNUNG.indexOf(f) < 0) n[f] = alles[f]; return n; }, {}) : alles, heim = !by(k) && o.ichBin === 'heim', t = function (n, v, id, i) { if (txt(v)) z.push(i == null ? [n, txt(v), id] : [n, txt(v), id, i]); };
    [{ p: (k.a.personen || [])[0] || {}, i: 0 }].concat(M().mitglieder(k.a)).forEach(function (x) {
      var p = x.p, n = x.i ? k.namen(x.i) : 'Du'; if (p.erwerb || p.arbeit) t(n + ': Beschäftigung', ERWERB[M().erwerb(p, k.tag, by(k) ? 'BY' : '')], 'erwerb', x.i);
      if (ein(p).length) ein(p).forEach(function (y) { t(n + ': ' + (txt(y.art) || 'Einnahme'), M().betragVon(y, by(k)) ? euro(M().betragVon(y, by(k))) + kostenText(y.art, by(k)) + ' ' + (ZEIT[M().turnusVon(y, by(k))] || '') : 'Betrag fehlt', 'brutto', x.i); }); else if (p.bruttoKeine === true) t(n + ': Einnahmen', 'Keine', 'brutto', x.i);
    });
    var fest = function (id) { var q = fragen[id], w = q.wahl || [['ja', 'Ja'], ['nein', 'Nein']], v = o[id]; if (id === 'flaeche') return txt(v) && txt(v) + ' m²'; return (w.filter(function (x) { return x[0] === v; })[0] || [])[1]; };
    ['ichBin', 'flaeche', 'gefoerdert', by(k) ? 'verwandtHaus' : 'vermieterVerwandt'].forEach(function (id) { t(fragen[id].text, fest(id), id); });
    if (!heim) {
      if (txt(o.gesamtmiete)) t('Miete insgesamt', euro(o.gesamtmiete) + ' im Monat', 'gesamtmiete');
      TEILE.forEach(function (y) { var e = (o.enthalten || {})[y[0]] || {}; t('In der Miete enthalten: ' + y[1], e.da === 'nein' ? 'Nein' : e.da !== 'ja' ? '' : e.ohne === true ? 'Ja, ohne eigenen Betrag' : euro(e.betrag) + ' im Monat', 'enthalten:' + y[0]); });
      // Bayern: Heizung und warmes Wasser stehen im Vordruck als Summe
      if (by(k)) { var hw = [(o.enthalten || {}).heizung || {}, (o.enthalten || {}).warmwasser || {}].map(function (y) { var m = /^(\d[\d.]*)(,(\d{1,2}))?$/.exec(txt(y.betrag)); return y.da === 'nein' ? 0 : y.da === 'ja' && y.ohne !== true && m ? +m[1].replace(/\./g, '') * 100 + +(((m[3] || '') + '00').slice(0, 2)) : null; }); if (hw[0] && hw[1]) t('Heizung und warmes Wasser zusammen', euro(((hw[0] + hw[1]) / 100).toFixed(2).replace('.', ',')) + ' im Monat', 'enthalten:heizung'); }
      if (!by(k)) { var d = (o.enthalten || {}).anDritte || {}; t('Wohnkosten direkt an andere', d.da === 'nein' ? 'Nein' : d.da === 'ja' ? euro(d.betrag) + ' im Monat' : '', 'enthalten:anDritte'); }
    }
    M().veraenderlich(k.a, k.tag, k.land).forEach(function (y) {
      if (ab && M().WOHNUNG.indexOf(y.id) >= 0) return;
      var q = fragen[y.id], w = typeof q.wahl === 'function' ? q.wahl(k) : q.wahl || [['ja', 'Ja'], ['nein', 'Nein']], b = q.art === 'mehr', text = b ? (q.alle.filter(function (x) { return x[0] === y.id; })[0] || [])[1] : typeof q.text === 'function' ? q.text(k) : q.text;
      if (['vermieterVerwandt', 'verwandtHaus', 'gefoerdert'].indexOf(y.id) < 0) t(text, b ? { ja: 'Ja', nein: 'Nein' }[y.wert] : (w.filter(function (x) { return x[0] === y.wert; })[0] || [])[1], y.id);
    });
    // Anschrift nur zusammen mit anderen Angaben, sonst wäre beim ersten Mal etwas zu bestätigen, was noch gar nicht gefragt ist
    if (z.length) { M().mitglieder(k.a).reverse().concat([{ p: (k.a.personen || [])[0] || {}, i: 0 }]).forEach(function (x) { var p = x.p, v = personText(p); if (v) z.unshift([x.i ? 'Weitere Person' : 'Du', v, 'vor', x.i]); }); }
    if (z.length) { var da = [], d = function (n, v, id, i) { if (txt(v)) da.push(i == null ? [n, v, id] : [n, v, id, i]); }; if (!M().einzugOffen(k.a)) d('Deine Anschrift', o.schonDa === 'nein' ? M().akteAnschrift(k.a) : M().inland(k.a), 'str', 0); d(fragen.schonDa.text, { ja: 'Ja', nein: 'Nein' }[o.schonDa], 'schonDa'); if (o.schonDa === 'nein') { d('Neue Wohnung', M().neueWohnung(k.a), 'neuStr'); d('Einzug', o.einzug, 'einzug'); } z = da.concat(z); }
    return z;
  }
  // Ändern lässt sich genau das, was gezeigt wird, bei der richtigen Person; ein Bündel nur einmal
  function aendern(k) {
    var da = [], bald = M().ART[by(k) ? 'BY' : st(k) ? 'ST' : 'BUND'], g1 = by(k) ? 14 : 12, g2 = by(k) ? 22 : 21;
    var SEITE = { brutto: 'brutto', erwerb: 'arbeit', vor: 'person', nach: 'person', geb: 'person', familienstand: 'familie', auslandAnschrift: 'wgWohnung', imAusland: 'wgWohnung', str: 'person', nr: 'person', plz: 'person', ort: 'person', schonDa: 'wgWohnung', neuStr: 'wgWohnung', neuNr: 'wgWohnung', neuPlz: 'wgWohnung', neuOrt: 'wgWohnung', einzug: 'wgWohnung', gefoerdert: 'wgHaushalt', dritterZahlt: 'wgHaushalt' };
    var alt = wg(k).schonDa, liste = []; zeigt(k).forEach(function (y) { (y[2] === 'vor' ? ['vor', 'nach', 'geb', 'familienstand'] : y[2] === 'str' && alt === 'nein' && M().imAusland(k.a) ? ['imAusland', 'auslandAnschrift'] : y[2] === 'str' ? ['str', 'nr', 'plz', 'ort'] : y[2] === 'neuStr' ? ['neuStr', 'neuNr', 'neuPlz', 'neuOrt'] : [y[2]]).forEach(function (id) { liste.push([y[0], y[1], id, y[3]]); }); });
    return liste.map(function (y) { var q = fragen[y[2]] || y[2], i = y[3], nr = bald.haus.concat(bald.aendert).filter(function (x) { return x[0] === y[2]; })[0]; if (da.some(function (x) { return x[0] === q && x[1] === i; })) return null; da.push([q, i]);
      return Object.assign({ id: y[2], seite: SEITE[y[2]] ? SEITE[y[2]] : !nr || nr[1] >= g2 ? 'wgMiete' : nr[1] < g1 ? 'wgHaushalt' : 'wgGeld' }, i == null ? {} : { person: i }); }).filter(Boolean);
  }
  // Still bestätigen nur, wenn noch gar nichts da ist: Einnahmen aus einem anderen Antrag können alt sein
  fragen.stand = { art: 'stand', ersteMalStill: function (k) { return !zeigt(k).length; }, text: 'Stimmen diese Angaben zu Wohnung, Geld und Haushalt noch?', hilfe: 'Sieh dir jeden Betrag an und ändere, was nicht mehr stimmt.', zeigt: zeigt, aendern: aendern, lies: function (k) { return wg(k).stand === k.tag; }, setz: function (k) { M().bestaetige(k.a, k.tag); } };

  // Schlüssel des Vordrucks in Worten, für „passt nicht ins Feld“
  var FELD = { nach: 'Familienname', vor: 'Vorname', name: 'Name', gebort: 'Geburtsort', gebgebort: 'Geburtsdatum und Geburtsort', geb: 'Geburtsdatum', staat: 'Staatsangehörigkeit', tel: 'Telefonnummer', str: 'Straße', hnr: 'Hausnummer', strnr: 'Straße und Hausnummer', ort: 'Ort', plz: 'Postleitzahl', anschrift: 'Anschrift', neu: 'neue Anschrift',
    jetztStr: 'jetzige Straße', jetztNr: 'jetzige Hausnummer', jetztStrnr: 'jetzige Straße und Hausnummer', jetztOrt: 'jetziger Ort', jetztPlz: 'jetzige Postleitzahl', einzug: 'Tag des Einzugs', fs: 'Familienstand', zu: 'Verhältnis zu dir', er: 'Beschäftigung', flaeche: 'Wohnfläche', miete: 'Miete', iban: 'IBAN' };
  function feldName(key, k) {
    var m = /^([he])(\d)(.*)$/.exec(key), l = m ? leute(k) : [], p = m ? l[m[1] === 'h' ? +m[2] : +m[2]] : null, wer = p && txt(p.vor), was = m ? (m[1] === 'e' ? 'Einnahmen' : FELD[m[3]]) : FELD[key];
    return (was || 'eine Angabe') + (wer ? ' von ' + wer : '');
  }
  var hand = {
    antragAb: 'Oben im Antrag: ab welchem Monat du Wohngeld möchtest', umzugGeplant: 'Falls ihr in den nächsten 12 Monaten umzieht: der geplante Tag', geburtsname: 'Geburtsname, wenn er anders ist als der heutige Name', abgaben: 'Bei jeder Person mit Einnahmen: ob Steuern, Krankenversicherung und Rentenversicherung bezahlt werden',
    behoerde: 'Oben im Antrag: Name und Anschrift deiner Wohngeldstelle. Im Formular steht sonst die Stelle der Stadt Dresden. SoLo hat das Feld geleert.',
    bank: 'Name der Bank', einwilligung: 'Ob die Wohngeldstelle deine Kontoauszüge behalten darf. Das entscheidest du selbst.', unterschrift: 'Ort, Datum und Unterschrift', taetigkeit: 'Welche Arbeit du und die anderen gerade machen, wenn der Platz dafür da ist', freibetraege: 'Schwerbehinderung, Pflegegrad oder Verfolgung in der Zeit des Nationalsozialismus, wenn das auf jemanden zutrifft',
    vermieter: 'Name und Anschrift des Vermieters', waermelieferung: 'Kosten für Wärme, wenn eine eigene Firma sie liefert', lebensmittelpunkt: 'In welcher Wohnung du hauptsächlich lebst', nutzung: 'Falls du untervermietest, jemand mitwohnt oder du dort beruflich arbeitest: Fläche und Einnahmen daraus',
    geschlecht: 'Das Geschlecht der Personen, bei denen es noch fehlt', familienstand: 'Familienstand: Eine aufgehobene Lebenspartnerschaft steht nicht zur Auswahl. Bitte bei der Wohngeldstelle nachfragen.', verhaeltnis: 'Wie die Person mit dir verwandt ist', konto: 'Konto, auf das das Wohngeld gehen soll. Gehört es jemand anderem, auch Name und Anschrift',
    weitereMitglieder: 'Mehr Personen als Platz im Vordruck: Schreib die übrigen mit allen Angaben und Einnahmen auf ein eigenes Blatt. Sonst werden sie nicht mitgerechnet.', weitereEinnahmen: 'Einnahmen der übrigen Personen auf einem eigenen Blatt', mehrEinnahmen: 'Einnahmen, für die der Platz oder die Auswahl im Vordruck nicht reicht: auf ein eigenes Blatt', anderePerson: 'Eine weitere Person wohnt bei dir. Kläre mit der Wohngeldstelle, ob sie zum Haushalt zählt', auslandAnschrift: 'Deine jetzige Anschrift im Ausland, bei der Frage nach der jetzigen Wohnung', mieteNull: 'Du hast 0 Euro Miete angegeben. Ohne Miete gibt es möglicherweise kein Wohngeld. Frag vorher bei der Wohngeldstelle.',
    heizungWarmwasser: 'Betrag für Heizung und warmes Wasser zusammen: Es ist nur einer der beiden Beträge bekannt',
    'zu:drittstaat': 'Wer die Verpflichtung unterschrieben hat, für wen und wie viel', 'zu:mitbewohner': 'Namen der anderen Menschen in der Wohnung', 'zu:verstorben': 'Wer gestorben ist, wann, und was sich seitdem geändert hat', 'zu:anzahl': 'Wann und warum sich die Zahl der Personen ändert', 'zu:transfer': 'Wer die Leistung vom Amt bekommt oder beantragt hat, welche es ist und seit wann',
    'zu:werbung': 'Wer Kosten für die Arbeit hat und wie viel im Monat', 'zu:betreuung': 'Für welches Kind ihr Betreuung bezahlt und wie viel im Monat, ohne Essen', 'zu:behinderung': 'Wer eine Schwerbehinderung oder einen Pflegegrad hat und wie hoch', 'zu:unterhalt': 'Wer Unterhalt zahlt, an wen und wie viel im Monat', 'zu:unterhaltOffen': 'Wer Unterhalt bekommen müsste und wie viel',
    'zu:einmalig': 'Wer einmalig Geld bekommen hat oder bekommt, wofür, wann und wie viel', 'zu:vermoegen': 'Welches Vermögen da ist und wie viel es ungefähr wert ist', 'zu:mieteAndere': 'Wer dir einen Teil der Miete zahlt, wie viel und für welche Zeit', 'zu:einnahmenAendern': 'Bei wem sich die Einnahmen ändern, wann, warum und auf welchen Betrag', 'zu:mieteAendert': 'Ab wann sich die Miete ändert, warum und wie hoch sie dann ist',
    'zu:zweitwohnsitz': 'Anschrift der zweiten Wohnung und ob es dafür Wohngeld gibt', 'zu:gesetzlicheBetreuung': 'Wer eine rechtliche Betreuung hat, mit Name und Anschrift der Betreuung', 'zu:mitgliedAndereWohnung': 'Wer noch eine andere Wohnung hat und wo sie liegt', 'zu:betreuungGeteilt': 'Welche Kinder ihr abwechselnd betreut, mit wem und zu welchem Anteil', 'zu:leistung': 'Wer die andere Leistung bekommt oder beantragt hat und welche es ist',
    'zu:sonderzahlung': 'Wer eine Sonderzahlung bekommt, wann und wie viel', 'zu:kindergeld': 'Für welches Kind es Kindergeld gibt und wer es bekommt', 'zu:mieteGemindert': 'Seit wann du weniger Miete zahlst und wie viel', 'zu:wohnrecht': 'Für welche Wohnung das Wohnrecht gilt', 'zu:ichBin': 'Wie du dort wohnst, zum Beispiel „Genossenschaftswohnung“',
    'zuLang:': function (r, k) { return 'Der Text ist zu lang für das Feld oder enthält besondere Buchstaben: ' + feldName(r, k) + '. Bitte mit der Hand eintragen.'; }, 'feld:': function (r, k) { return 'In diesem Vordruck konnte SoLo ein Feld nicht ausfüllen: ' + feldName(r, k) + '. Bitte mit der Hand eintragen.'; }
  };
  // Lange Auswahllisten: Das zeigt der Bildschirm zuerst, der Rest steht hinter „Weitere anzeigen“
  fragen.brutto.felder.art.oft = ['Lohn', 'Rente', 'Arbeitslosengeld', 'Ausbildungsvergütung', 'Unterhalt', 'Selbständige Arbeit']; fragen.mitVerwandt.oft = ['eltern', 'geschwister', 'enkel', 'grosseltern', 'nein'];
  return {
    antrag: 'wohngeld', name: 'Wohngeld', kurz: 'Ein Zuschuss zur Miete, wenn das Einkommen niedrig ist.', modul: M, laender: null,
    seiten: { person: { titel: 'Zur Person', hilfe: '' }, familie: { titel: 'Deine Familie', hilfe: '' }, wgWohnung: { titel: 'Deine Wohnung', hilfe: '' }, wgVerwandt: { titel: 'Wer gehört zum Haushalt?', hilfe: '' }, wgHaushalt: { titel: 'Dein Haushalt', hilfe: 'Zum Haushalt zählen dein Partner oder deine Partnerin, Kinder und andere Verwandte, die bei dir leben. Mitbewohner und Untermieter nicht.' }, arbeit: { titel: 'Arbeit und Ausbildung', hilfe: '' }, brutto: { titel: 'Einnahmen', hilfe: '' }, wgGeld: { titel: 'Weitere Fragen zum Geld', hilfe: 'Die Fragen gelten für alle in deinem Haushalt.' }, wgMiete: { titel: 'Deine Miete', hilfe: 'Leg am besten den Mietvertrag bereit.' }, wgStart: { titel: 'Stimmt das noch?', hilfe: '' } },
    fragen: fragen, hand: hand, gruende: { widerspruch: 'Zwei deiner Angaben passen nicht zusammen. Bitte prüfe sie noch einmal.', veraltet: 'Es ist ein neuer Monat, oder bei euch hat sich etwas geändert. Bitte prüfe diese Angaben.' }, lauf: function (a) { M().merkeWohnung(a); }
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenWohngeld;
