// Fragen zur Befreiung vom Rundfunkbeitrag (src/rundfunk-antrag.js), bundesweit. Form der Tabelle: gemeinsamer Fragen-Bildschirm src/antragsfragen.js, geprüft mit test/fragen-lauf.js. Nur Texte und Speicherorte, kein Rechnen.
// Der Grund wird ausdrücklich gewählt und nur mit vorliegendem Bescheid; Wohngeld und Kinderzuschlag befreien nicht. Hinweise zu Mitbewohnern und Eltern nie als Zusage.
// grund 'sperre' (k.x.grund): So ist kein Antrag möglich. Warum, steht dann in der Hilfe der Frage. Vierter Wert einer Auswahl (wahl) = Überschrift, unter der sie steht. „Du“ = Person 1 der Akte.
var FragenRundfunk = (function () {
  'use strict';
  /* global PersonenStand, RundfunkAntrag */
  var node = typeof require === 'function', M = function () { return typeof RundfunkAntrag !== 'undefined' ? RundfunkAntrag : node ? require('../rundfunk-antrag.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, rf = function (k) { return (k.a.rf = k.a.rf || {}); }, sperre = function (k) { return (k.x || {}).grund === 'sperre'; };
  // Wer beantragt (wie wer() im Rechenteil): allein ist es klar, sonst die gewählte Person; −1 = noch offen
  function hier(p) { return p.rolle !== 'kindAussen'; } // Kind, das nicht hier lebt (src/fragen/verzeichnis.js)
  function wer(k) { var l = k.a.personen || []; return l.filter(hier).length === 1 && (!rf(k).wer || rf(k).wer === l[0].id) ? 0 : rf(k).wer ? l.map(function (p) { return hier(p) ? p.id : null; }).indexOf(rf(k).wer) : -1; }
  function mitName(t, n) { return t.replace(/\{n\}/g, function (m, stelle) { return n === 'Diese Person' && stelle ? 'diese Person' : n; }); }
  function du(ich, andere) { return function (k) { var i = wer(k); return i > 0 ? mitName(andere, k.namen(i)) : ich; }; }
  function frage(id, art, text, hilfe, gesperrt, mehr) {
    return Object.assign({ art: art, text: text, hilfe: gesperrt ? function (k) { return sperre(k) ? gesperrt : hilfe || ''; } : hilfe || '', lies: function (k) { return rf(k)[id]; }, setz: function (k, v) { rf(k)[id] = v; } }, mehr || {});
  }
  var grundIst = function (l) { return function (k) { return l.indexOf(rf(k).grund) >= 0; }; }, ELTERN = ['bafoeg', 'bab', 'ausbildungsgeld'];
  function alter(p, tag) { var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(txt((p || {}).geb)), t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(tag || '')); return m && t ? +t[1] - +m[3] - ((+t[2] * 100 + +t[3]) < (+m[2] * 100 + +m[1]) ? 1 : 0) : null; }

  var AMT = 'Geld vom Amt', AUSBILDUNG = 'Ausbildung und Studium', PFLEGE = 'Pflege und Jugendhilfe', KOERPER = 'Behinderung', HAERTE = 'Besondere Fälle';
  var GRUENDE = [
    ['ggeld', 'Grundsicherungsgeld (früher Bürgergeld)', 'Vom Jobcenter', AMT], ['gsa', 'Grundsicherung im Alter oder bei Erwerbsminderung', 'Vom Sozialamt', AMT], ['hlu', 'Sozialhilfe (Hilfe zum Lebensunterhalt)', 'Vom Sozialamt', AMT], ['asylblg', 'Asylbewerberleistungen', '', AMT],
    ['bafoeg', 'BAföG', 'Nur, wenn man nicht bei den Eltern wohnt', AUSBILDUNG], ['bab', 'Berufsausbildungsbeihilfe (BAB)', 'Nur, wenn man nicht bei den Eltern wohnt', AUSBILDUNG], ['ausbildungsgeld', 'Ausbildungsgeld', 'Für Menschen mit Behinderung. Nur, wenn man nicht bei den Eltern wohnt', AUSBILDUNG], ['studium', 'Studium ohne Anspruch auf BAföG', 'Nur bei sehr wenig Geld', AUSBILDUNG],
    ['hilfePflege', 'Hilfe zur Pflege', 'Vom Sozialamt, nicht das Pflegegeld der Pflegekasse', PFLEGE], ['landespflegegeld', 'Pflegegeld oder Teilhabegeld nach Landesrecht', 'Nicht das Pflegegeld der Pflegekasse', PFLEGE], ['jugendhilfe', 'Kinder- und Jugendhilfe', 'Nur beim Leben in einer Einrichtung, zum Beispiel einer Wohngruppe', PFLEGE],
    ['lag', 'Pflegezulage nach dem Lastenausgleichsgesetz', 'Sehr selten', PFLEGE], ['lagFreibetrag', 'Freibetrag wegen Pflege nach dem Lastenausgleichsgesetz', 'Sehr selten', PFLEGE],
    ['blind60', 'Blind oder stark sehbehindert, mit Merkzeichen RF', 'Grad der Behinderung mindestens 60. Der Beitrag wird kleiner, fällt aber nicht weg.', KOERPER], ['gehoerlos', 'Gehörlos oder stark hörbehindert, mit Merkzeichen RF', 'Der Beitrag wird kleiner, fällt aber nicht weg.', KOERPER], ['gdb80', 'Grad der Behinderung mindestens 80, mit Merkzeichen RF', 'Der Beitrag wird kleiner, fällt aber nicht weg.', KOERPER],
    ['taubblind', 'Taubblind', '', KOERPER], ['blindenhilfe', 'Blindenhilfe', 'Vom Sozialamt', KOERPER], ['sonderfuersorge', 'Sonderfürsorgeberechtigt', 'Selten. Genau dieses Wort steht dann im Bescheid.', KOERPER],
    ['knapp', 'Leistung abgelehnt, weil das Einkommen knapp zu hoch ist', 'Das Einkommen liegt um weniger als den Rundfunkbeitrag über der Grenze.', HAERTE], ['verzicht', 'Leistung bewilligt, aber darauf verzichtet', 'Der Verzicht wurde der Behörde schriftlich erklärt.', HAERTE]
  ];
  var name = function (id) { return (GRUENDE.filter(function (g) { return g[0] === id; })[0] || [])[1] || ''; };
  var STUDIUM = [['zweitstudium', 'Zweites Studium'], ['fachwechsel', 'Studienfach gewechselt'], ['alter', 'Zu alt für BAföG'], ['dauer', 'Zu lange studiert', 'Die Zeit, in der es BAföG gibt, ist vorbei.'], ['leistung', 'Leistungsnachweis fehlt', 'Das Amt wollte einen Nachweis über Prüfungen, und es gab ihn nicht.']];
  var werId = { art: 'person', text: 'Auf welchen Namen ist der Bescheid ausgestellt?', wenn: function (k) { return (k.a.personen || []).filter(hier).length > 1 || wer(k) < 0; },
    hilfe: function (k) { return sperre(k) ? 'Unter 18 geht kein Antrag. Minderjährige müssen selbst keinen Rundfunkbeitrag bezahlen.' : 'Diese Person stellt den Antrag. Sie muss mindestens 18 Jahre alt sein. Stehen mehrere im Bescheid, wähle eine davon.'; },
    wahl: function (k) { var l = k.a.personen || []; return l.map(function (p, i) { return [p.id, i ? k.namen(i) : 'Auf meinen Namen', '', '', alter(p, k.tag), hier(p)]; }).filter(function (x) { return x[5]; }).filter(function (x) { return x[4] === null || x[4] >= 18; }).map(function (x) { return x.slice(0, 2); }); },
    lies: function (k) { return rf(k).wer; }, setz: function (k, v) { rf(k); M().wechsle(k.a, 'wer', v); } };
  var inWohnung = frage('inWohnung', 'jn', du('Wohnst du selbst in der Wohnung, um die es geht?', 'Wohnt {n} selbst in der Wohnung, um die es geht?'), 'Gemeint ist die Wohnung, für die der Rundfunkbeitrag bezahlt wird.', 'Der Beitrag gehört zur Wohnung. Wer dort nicht wohnt, kann dafür keine Befreiung beantragen.');

  var fragen = {
    grund: frage('grund', 'wahl', 'Welcher Bescheid oder Ausweis liegt schon vor?', 'Nur mit dem fertigen Bescheid geht der Antrag. Wohngeld und Kinderzuschlag befreien nicht vom Rundfunkbeitrag.', '', { wahl: GRUENDE, setz: function (k, v) { rf(k); M().wechsle(k.a, 'grund', v); } }),
    wer: werId, minderjaehrig: werId,
    nachweis: frage('nachweis', 'jn', 'Hast du den Bescheid oder Ausweis schon in der Hand?', 'Du brauchst davon eine Kopie. Ein Antrag, der noch läuft, reicht nicht.', 'Warte, bis der Bescheid da ist. Die Befreiung geht bis zu 3 Jahre zurück, wenn der Bescheid so weit zurückreicht.'),
    inWohnung: inWohnung, nichtInWohnung: inWohnung,
    keineWohnung: { art: 'jn', text: 'Hast du inzwischen eine feste Wohnung?', hilfe: 'Früher hast du „kein fester Wohnsitz“ angegeben. Ohne Wohnung musst du keinen Rundfunkbeitrag bezahlen.',
      lies: function (k) { return { ja: 'nein', nein: 'ja' }[((k.a.personen[0] || {}).jn || {}).keinWohnsitz]; }, setz: function (k, v) { var p = k.a.personen[0]; (p.jn = p.jn || {}).keinWohnsitz = { ja: 'nein', nein: 'ja' }[v]; } },
    beiEltern: frage('beiEltern', 'jn', du('Wohnst du bei deinen Eltern?', 'Wohnt {n} bei den Eltern?'), 'Auch die Wohnung von nur einem Elternteil zählt.', 'Wer bei den Eltern wohnt, bekommt mit dieser Leistung keine eigene Befreiung.', { wenn: function (k) { return grundIst(ELTERN)(k) || (rf(k).grund === 'verzicht' && ELTERN.indexOf(rf(k).leistung) >= 0); } }),
    knapp: frage('knapp', 'jn', 'Lag das Einkommen nur ganz knapp über der Grenze?', 'Knapp heißt: um weniger als den Rundfunkbeitrag für einen Monat. Die Beträge stehen im Bescheid.', 'Der Antrag geht nur, wenn das Einkommen um weniger als den Rundfunkbeitrag über der Grenze liegt.', { wenn: grundIst(['knapp']) }),
    stationaer45: frage('stationaer45', 'jn', du('Wohnst du in einer Einrichtung der Jugendhilfe?', 'Wohnt {n} in einer Einrichtung der Jugendhilfe?'), 'Zum Beispiel in einer Wohngruppe. Hilfe, die nach Hause kommt, zählt nicht.', 'Jugendhilfe befreit nur, wenn man in einer solchen Einrichtung wohnt.', { wenn: grundIst(['jugendhilfe']) }),
    leistung: frage('leistung', 'wahl', du('Auf welche Leistung hast du verzichtet?', 'Auf welche Leistung hat {n} verzichtet?'), 'Es muss eine Leistung sein, die vom Rundfunkbeitrag befreien würde.', '', { wenn: grundIst(['verzicht']), wahl: function () { return GRUENDE.filter(function (g) { return !!M().LEISTUNG[g[0]]; }); } }),
    verzicht: frage('verzicht', 'jn', du('Hast du der Behörde schriftlich erklärt, dass du auf das Geld verzichtest?', 'Hat {n} der Behörde schriftlich erklärt, auf das Geld zu verzichten?'), 'Du brauchst eine Kopie davon. Überleg den Verzicht gut und lass dich vorher beraten.', 'Ohne schriftlichen Verzicht geht dieser Weg nicht. Wer die Leistung bekommt, wählt oben die Leistung selbst.', { wenn: grundIst(['verzicht']) }),
    studGrund: frage('studGrund', 'wahl', du('Warum bekommst du kein BAföG?', 'Warum bekommt {n} kein BAföG?'), 'Der Grund steht im Bescheid vom Amt für Ausbildungsförderung.', '', { wenn: grundIst(['studium']), wahl: STUDIUM }),
    beduerftig: frage('beduerftig', 'jn', du('Bleibt dir nach Miete und Krankenkasse weniger als der Regelsatz der Sozialhilfe?', 'Bleibt {n} nach Miete und Krankenkasse weniger als der Regelsatz der Sozialhilfe?'), 'Der Regelsatz ist der Betrag fürs tägliche Leben. „Ja“ gilt auch, wenn es um weniger als den Rundfunkbeitrag mehr ist.', 'Dieser Weg geht nur, wenn sehr wenig Geld übrig bleibt. Bitte bei der Sozialberatung der Hochschule klären.', { wenn: grundIst(['studium']) }),
    angemeldet: frage('angemeldet', 'jn', du('Bist du schon beim Beitragsservice angemeldet?', 'Ist {n} schon beim Beitragsservice angemeldet?'), 'Der Beitragsservice schickt die Briefe zum Rundfunkbeitrag. Angemeldet ist, wer dort eine Beitragsnummer hat.'),
    beitragsnummer: frage('beitragsnummer', 'text', du('Wie ist deine Beitragsnummer?', 'Welche Beitragsnummer hat {n}?'), 'Sie hat 9 Ziffern und steht auf Briefen vom Beitragsservice. Das längere Aktenzeichen ist etwas anderes.', '', { weiss: true, lies: function (k) { return rf(k).nummerUnbekannt === true ? 'weiss' : rf(k).beitragsnummer; }, setz: function (k, v) { var r = rf(k); if (v === 'weiss') r.nummerUnbekannt = true; else if (r.nummerUnbekannt === true && !txt(v)) delete r.nummerUnbekannt; else { delete r.nummerUnbekannt; r.beitragsnummer = v; } }, wenn: function (k) { return rf(k).angemeldet === 'ja'; }, zufall: function (k, z) { return z() < 0.2 ? 'weiss' : z.zahl(100, 999) + ' ' + z.zahl(100, 999) + ' ' + z.zahl(100, 999); } }),
    stand: { art: 'stand', ersteMalStill: true, text: 'Stimmen deine Angaben zum Rundfunkbeitrag noch?', hilfe: 'Sie sind aus einem früheren Monat. Der Bescheid muss noch gelten.', aendern: function (k) { var da = {}, fest = ['grund', 'wer', 'nachweis', 'inWohnung', 'beiEltern', 'knapp', 'stationaer45', 'leistung', 'verzicht', 'studGrund', 'beduerftig', 'angemeldet', 'beitragsnummer'].map(function (id) { return { id: id, seite: /^(angemeldet|beitragsnummer)$/.test(id) ? 'rfKonto' : 'rfGrund' }; }), i = wer(k);
        return fest.concat([{ id: 'geb', seite: 'person', person: i < 0 ? 0 : i }], ['str', 'nr', 'plz', 'ort'].map(function (id) { return { id: id, seite: 'person', person: 0 }; })).filter(function (y) { var s = y.id + (y.person || ''); if (da[s]) return false; da[s] = true; return true; }); },
      // Dritter Wert je Zeile: Kürzel der Frage, mit der man die Zeile ändert
      zeigt: function (k) {
        var r = rf(k), i = wer(k), z = [], t = function (n, v, id) { if (txt(v)) z.push([n, txt(v), id]); }, j = function (n, id) { if (fragen[id].wenn && !fragen[id].wenn(k)) return; t(n, r[id] === 'ja' ? 'Ja' : r[id] === 'nein' ? 'Nein' : '', id); };
        t('Bescheid oder Ausweis', name(r.grund), 'grund'); if (grundIst(['verzicht'])(k)) t('Verzicht auf', name(r.leistung), 'leistung'); if (grundIst(['studium'])(k)) t('Kein BAföG, weil', (STUDIUM.filter(function (y) { return y[0] === r.studGrund; })[0] || [])[1], 'studGrund'); if (i >= 0) t('Ausgestellt auf', i ? k.namen(i) : 'dich', 'wer');
        j('Bescheid oder Ausweis liegt vor', 'nachweis'); j('Wohnt selbst in der Wohnung', 'inWohnung'); j('Wohnt bei den Eltern', 'beiEltern'); j('Einkommen nur knapp über der Grenze', 'knapp'); j('Wohnt in einer Einrichtung der Jugendhilfe', 'stationaer45'); j('Schriftlich verzichtet', 'verzicht'); j('Sehr wenig Geld nach Miete und Krankenkasse', 'beduerftig'); j('Beim Beitragsservice angemeldet', 'angemeldet'); if (r.angemeldet === 'ja') t('Beitragsnummer', r.nummerUnbekannt === true ? 'nicht bekannt' : txt(r.beitragsnummer).replace(/\s/g, ''), 'beitragsnummer');
        // Alles, was sonst noch in den Antrag kommt. Vierter Wert: Person
        if (z.length) { var pp = k.a.personen || [], p = pp[i >= 0 ? i : 0] || {}, h = ((pp[0] || {}).jn || {}).keinWohnsitz === 'ja' ? {} : pp[0] || {}, x = function (n, v, id, j) { if (txt(v)) z.push([n, txt(v), id, j]); }; if (i >= 0) { x('Name', txt(p.vor) + ' ' + txt(p.nach), 'vor', i); x('Geburtsdatum', p.geb, 'geb', i); }
          x('Anschrift', txt(txt(h.str) + ' ' + txt(h.nr)) + (txt(h.plz) || txt(h.ort) ? ', ' : '') + txt(txt(h.plz) + ' ' + txt(h.ort)), 'str', 0); x('Adresszusatz', r.zusatz, 'str', 0); pp.forEach(function (y, j) { var u = alter(y, k.tag); if (j !== i && hier(y) && u !== null && u >= 18) x('Weitere erwachsene Person in der Wohnung', txt(y.vor) + ' ' + txt(y.nach), 'vor', j); }); }
        return z;
      }, lies: function (k) { return rf(k).stand === k.tag; }, setz: function (k) { M().bestaetige(k.a, k.tag); } }
  };
  var HINWEIS = {
    rueckwirkend: 'Die Befreiung geht möglicherweise bis zu 3 Jahre zurück, wenn der Bescheid so weit zurückreicht.', einJahr: 'Diese Befreiung gilt für ein Jahr. Danach brauchst du einen neuen Antrag.',
    nichtFuerEltern: 'Die Befreiung gilt möglicherweise nicht für die Eltern in der Wohnung. Bitte beim Beitragsservice klären, wer den Beitrag weiter bezahlen muss.',
    nichtFuerMitbewohner: 'Die Befreiung gilt möglicherweise nicht für alle Erwachsenen in der Wohnung. Bitte beim Beitragsservice klären, zum Beispiel für unverheiratete Paare, Kinder ab 25 und Mitbewohner.'
  };
  // Lange Auswahllisten: Das zeigt der Bildschirm zuerst, der Rest steht hinter „Weitere anzeigen“
  ['grund', 'leistung'].forEach(function (id) { fragen[id].oft = ['ggeld', 'gsa', 'hlu', 'asylblg', 'bafoeg', 'bab']; });
  fragen.personGewechselt = (typeof PersonenStand !== 'undefined' ? PersonenStand : require('../personen-stand.js')).frage(); // anderer Vorname auf derselben Karte: nie still löschen, fragen
  return {
    antrag: 'rundfunk', name: 'Befreiung vom Rundfunkbeitrag', kurz: 'Mit bestimmten Bescheiden zahlst du keinen Rundfunkbeitrag oder weniger.', modul: M, laender: null,
    seiten: { rfGrund: { titel: 'Dein Bescheid', hilfe: 'Der Antrag geht erst, wenn der Bescheid da ist.' }, person: { titel: 'Zur Person', hilfe: '' }, rfKonto: { titel: 'Beitragsservice', hilfe: '' } },
    fragen: fragen,
    hand: {
      onlineFormular: 'Die Angaben auf rundfunkbeitrag.de in das Formular eintragen und es ausdrucken', schreiben: 'Den Brief ausdrucken. Für diesen Fall gibt es kein Online-Formular.', unterschrift: 'Datum und Unterschrift', nachweisKopie: 'Eine Kopie vom Bescheid oder Ausweis dazulegen, nicht das Original',
      beitragsnummer: 'Beitragsnummer eintragen. Sie steht auf Briefen vom Beitragsservice und auf dem Kontoauszug bei der Zahlung.',
      nachweisBedarf: 'Nachweise über Einkommen, Miete und Krankenkasse dazulegen', anrede: 'Im Formular die Anrede wählen', familienstand: 'Familienstand, freiwillig', mitbewohner: 'Namen der anderen Erwachsenen in der Wohnung dazuschreiben. SoLo kennt nicht alle.',
      'hinweis:': function (r) { return HINWEIS[r]; }
    },
    gruende: { widerspruch: 'Auf dieser Karte steht jetzt ein anderer Vorname. Sag uns kurz, was stimmt. Bis dahin füllen wir nichts aus.', sperre: 'So ist kein Antrag möglich.', veraltet: 'Diese Angaben sind aus einem früheren Monat.' }, lauf: function (a) { M().ausgezogen(a); M().aufraeumen(a); }
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenRundfunk;
