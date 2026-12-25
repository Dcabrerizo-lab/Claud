// Fragen, die mehrere Anträge gleich stellen und deren Antwort in der Haushaltsakte selbst liegt (src/akte.js). Auftrag David 25.12.2026: einmal eingeben, überall genutzt.
// Gezeichnet von src/antragsfragen.js; Form der Fragen: Bauvorschrift in docs/ANTRAGSFRAGEN.md. Eine gleichnamige Frage in der Tabelle eines Antrags geht vor.
// Kein DOM, kein Speicher, nichts asynchron.
var FragenGemeinsam = (function () {
  'use strict';
  /* global Akte */
  var A = function () { return typeof Akte !== 'undefined' ? Akte : typeof require === 'function' ? require('../akte.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };

  // Wessen Stammdaten sind gemeint? person = Person der Akte; BAföG: stamm (person ist dort die auszubildende Person); Elterngeld: wer 'A' (ich) oder 'B' (anderer Elternteil, im Haushalt oder außerhalb)
  function index(k) {
    var x = k.x || {}, l = k.a.personen || []; if (x.stamm != null) return x.stamm; if (x.person != null) return x.person; if (x.wer === 'A') return 0;
    if (x.wer === 'B' && (k.a.eg || {}).anderer === 'haushalt') { for (var i = 1; i < l.length; i++) if (l[i].rolle === 'partner') return i; return -1; }
    return x.wer === 'B' ? -1 : k.i != null ? k.i : 0;
  }
  function wem(k) { var i = index(k), a = k.a; if (i >= 0) return a.personen[i] || {}; a.eg = a.eg || {}; return a.eg.aussen || (a.eg.aussen = {}); }
  function ich(k) { return index(k) === 0; }
  function name(k) { return txt(wem(k).vor) || (index(k) < 0 ? 'der andere Elternteil' : 'diese Person'); }
  // Satz je nachdem, ob es um einen selbst oder um jemand anderen geht
  function satz(du, sie) { return function (k) { return ich(k) ? du : sie.replace('{name}', name(k)); }; }

  function feld(id, art, text, mehr) { return Object.assign({ art: art, text: text, lies: function (k) { return wem(k)[id]; }, setz: function (k, v) { wem(k)[id] = v; } }, mehr); }
  // Angaben, die nur einmal je Haushalt da sind
  function haus(id, art, text, mehr) { return Object.assign({ art: art, text: text, lies: function (k) { return k.a[id]; }, setz: function (k, v) { k.a[id] = v; } }, mehr); }
  // Anschrift: alle Personen der Akte wohnen zusammen → steht bei der antragstellenden Person (außer beim Elternteil außerhalb)
  function wohnt(k) { return index(k) < 0 ? wem(k) : k.a.personen[0]; }
  function adresse(id, text, mehr) { return Object.assign({ art: 'text', text: text, lies: function (k) { return wohnt(k)[id]; }, setz: function (k, v) { wohnt(k)[id] = v; } }, mehr); }
  var plzZufall = function (k, z) { return String(z.zahl(10000, 99998)); }, geb = function (k, z) { return '0' + z.zahl(1, 9) + '.0' + z.zahl(1, 9) + '.' + z.zahl(1960, 2020); };

  var FAM = [['ledig', 'ledig', 'nie verheiratet'], ['verheiratet', 'verheiratet'], ['eingetragen', 'eingetragene Lebenspartnerschaft'], ['getrennt', 'getrennt lebend', 'noch verheiratet, aber dauerhaft getrennt'], ['geschieden', 'geschieden'], ['verwitwet', 'verwitwet'], ['aufgehoben', 'eingetragene Lebenspartnerschaft aufgehoben']];
  var TURNUS = [['monat', 'jeden Monat'], ['jahr', 'jedes Jahr'], ['woche', 'jede Woche'], ['tag', 'jeden Tag'], ['einmal', 'nur einmal']];
  var BETRAG = 'Zum Beispiel 450 oder 450,50. Der Betrag steht im Mietvertrag oder in der letzten Mieterhöhung.';

  var FRAGEN = {
    vor: feld('vor', 'text', 'Vorname', { hilfe: 'Alle Vornamen, wie sie im Ausweis stehen.' }), nach: feld('nach', 'text', 'Nachname'), geb: feld('geb', 'datum', 'Geburtsdatum', { zufall: geb }),
    geburtsort: feld('geburtsort', 'text', 'Geburtsort'), geburtsland: feld('geburtsland', 'text', 'Geburtsland', { hilfe: 'Zum Beispiel Deutschland.' }),
    staat: feld('staat', 'text', 'Staatsangehörigkeit', { hilfe: 'Zum Beispiel deutsch. Bei mehreren alle nennen.' }), geburtsname: feld('geburtsname', 'text', 'Früherer Nachname, zum Beispiel der Geburtsname', { hilfe: 'Nur, wenn er anders ist als heute.' }),
    str: adresse('str', 'Straße'), nr: adresse('nr', 'Hausnummer', { kurz: true }), plz: adresse('plz', 'Postleitzahl', { kurz: true, ziffern: true, zufall: plzZufall }), ort: adresse('ort', 'Wohnort'),
    tel: feld('tel', 'text', 'Telefonnummer', { hilfe: 'Freiwillig. Für Rückfragen des Amts.' }),
    // „anschrift“ fragen Pflegegrad, Schwerbehindertenausweis und Elterngeld in einem Kürzel. statt: Der Bildschirm fragt die vier Felder einzeln, damit nichts doppelt kommt
    anschrift: { art: 'liste', max: 1, text: 'Wo wohnst du?', statt: ['str', 'nr', 'plz', 'ort'], felder: { str: { art: 'text', text: 'Straße' }, nr: { art: 'text', text: 'Hausnummer', kurz: true }, plz: { art: 'text', text: 'Postleitzahl', kurz: true, ziffern: true, zufall: plzZufall }, ort: { art: 'text', text: 'Wohnort' } },
      zufall: function (k, z) { return [{ str: 'Musterweg', nr: '4', plz: plzZufall(k, z), ort: 'Musterstadt' }]; },
      lies: function (k) { var p = wohnt(k), o = {}; ['str', 'nr', 'plz', 'ort'].forEach(function (f) { if (txt(p[f])) o[f] = p[f]; }); return Object.keys(o).length ? [o] : []; }, setz: function (k, v) { var p = wohnt(k), o = (v || [])[0] || {}; ['str', 'nr', 'plz', 'ort'].forEach(function (f) { p[f] = o[f] || ''; }); } },

    familienstand: feld('familienstand', 'wahl', satz('Wie ist dein Familienstand?', 'Wie ist der Familienstand von {name}?'), { wahl: FAM }),
    getrenntSeit: feld('getrenntSeit', 'datum', function (k) {
      var f = wem(k).familienstand, t = { getrennt: ['Seit wann lebst du getrennt?', 'Seit wann lebt {name} getrennt?'], geschieden: ['Seit wann bist du geschieden?', 'Seit wann ist {name} geschieden?'] }[f] || ['Seit wann ist deine Lebenspartnerschaft aufgehoben?', 'Seit wann ist die Lebenspartnerschaft von {name} aufgehoben?'];
      return satz(t[0], t[1])(k);
    }, { hilfe: function (k) { return wem(k).familienstand === 'getrennt' ? 'Der Tag, ab dem ihr nicht mehr als Paar zusammengelebt habt.' : 'Der Tag, an dem die Entscheidung des Gerichts gültig wurde (rechtskräftig).'; }, zufall: function (k, z) { return '0' + z.zahl(1, 9) + '.0' + z.zahl(1, 9) + '.' + z.zahl(2010, 2025); } }),
    beziehung: feld('beziehung', 'wahl', function (k) { return 'Wie bist du mit ' + name(k) + ' verwandt?'; }, { wahl: [['leiblich', 'Mein leibliches oder adoptiertes Kind'], ['partnerkind', 'Kind meiner Partnerin oder meines Partners'], ['geschwister', 'Mein Bruder, meine Schwester oder deren Kind'], ['sonstig', 'Anders', 'zum Beispiel Enkel oder Pflegekind']] }),

    kind: { art: 'liste', neu: 'Weiteres Kind', max: 12, nurNeu: true, text: 'Welche Kinder leben bei dir?', felder: { vor: { art: 'text', text: 'Vorname' }, nach: { art: 'text', text: 'Nachname' }, geb: { art: 'datum', text: 'Geburtsdatum', zufall: geb } }, lies: kinderLies, setz: kinderSetz },

    wohnen: haus('wohnen', 'wahl', 'Wie wohnst du?', { wahl: [['miete', 'Zur Miete', 'auch im Wohnheim oder in einer Unterkunft'], ['eigentum', 'Im eigenen Haus oder in der eigenen Wohnung'], ['keine', 'Ich habe keine Kosten für das Wohnen']] }),
    personenWohnung: haus('personenWohnung', 'zahl', 'Wie viele Personen wohnen in der Wohnung?', { hilfe: 'Alle zählen mit, auch du, Kinder und Mitbewohner.', zufall: function (k, z) { return String((k.a.personen || []).length + z.zahl(0, 2)); } }),
    pauschal: haus('pauschal', 'wahl', 'Was steht im Mietvertrag?', { wahl: [['nein', 'Miete, Nebenkosten und Heizung einzeln'], ['ja', 'Ein Betrag für alles']] }),
    grundmiete: haus('grundmiete', 'betrag', 'Wie hoch ist die Miete im Monat ohne Nebenkosten und Heizung?', { hilfe: BETRAG }), nebenkosten: haus('nebenkosten', 'betrag', 'Wie hoch sind die Nebenkosten im Monat ohne Heizung?', { hilfe: 'Zum Beispiel Wasser, Müll und Hausreinigung.' }),
    heizkosten: haus('heizkosten', 'betrag', 'Wie viel zahlst du im Monat für die Heizung?'), pauschalmiete: haus('pauschalmiete', 'betrag', 'Wie hoch ist die Miete im Monat mit allen Kosten?', { hilfe: BETRAG }),
    sonstigeKosten: haus('sonstigeKosten', 'jn', 'Zahlst du jeden Monat noch etwas anderes für die Wohnung?', { hilfe: 'Zum Beispiel für eine Einbauküche, wenn es im Mietvertrag steht.' }), sonstigerBetrag: haus('sonstigerBetrag', 'betrag', 'Wie viel ist das im Monat?'),
    warmwasser: haus('warmwasser', 'wahl', 'Woher kommt das warme Wasser?', { wahl: [['zentral', 'Über die Heizung im Haus'], ['dezentral', 'Aus einem Gerät in der Wohnung', 'Boiler oder Durchlauferhitzer']] }),

    kasse: feld('kasse', 'text', satz('Bei welcher Krankenkasse bist du versichert?', 'Bei welcher Krankenkasse ist {name} versichert?'), { hilfe: 'Der Name steht auf der Gesundheitskarte.' }),
    // Wohngeld und Wohnberechtigungsschein; p.erwerb, p.brutto, p.bruttoKeine (src/wohngeld-antrag.js)
    erwerb: feld('erwerb', 'wahl', satz('Was trifft zurzeit auf dich zu?', 'Was trifft zurzeit auf {name} zu?'), { hilfe: 'Trifft mehreres zu, wähle, was den größten Teil der Zeit ausmacht.', wahl: [['an', 'Angestellt', 'auch Teilzeit oder Minijob'], ['be', 'Verbeamtet'], ['se', 'Selbständig'], ['az', 'In Ausbildung oder im Studium'], ['re', 'In Rente oder Pension'], ['al', 'Arbeitslos'], ['so', 'Nichts davon', 'zum Beispiel Schulkind oder Hausfrau, Hausmann']] }),
    brutto: { art: 'liste', neu: 'Weiteres Einkommen', max: 6, text: satz('Welches Geld bekommst du?', 'Welches Geld bekommt {name}?'), hilfe: 'Vor allen Abzügen (brutto). Zum Beispiel Lohn, Rente, Arbeitslosengeld, Unterhalt.',
      felder: { art: { art: 'text', text: 'Was ist es?' }, betrag: { art: 'betrag', text: 'Wie viel, vor allen Abzügen?' }, turnus: { art: 'wahl', text: 'Wie oft kommt das Geld?', wahl: TURNUS } },
      keine: { text: 'Kein eigenes Geld', ist: function (k) { return wem(k).bruttoKeine === true; }, setz: function (k, an) { var p = wem(k); if (an) { p.bruttoKeine = true; p.brutto = []; } else delete p.bruttoKeine; } },
      lies: function (k) { return Array.isArray(wem(k).brutto) ? wem(k).brutto : []; }, setz: function (k, v) { var p = wem(k); p.brutto = v || []; if (p.brutto.some(function (e) { return txt(e.art) || txt(e.betrag); })) delete p.bruttoKeine; } }
  };

  // Kinder als Zeilen. Fällt eine Zeile weg, verschwindet genau dieses Kind mit seinen Angaben, nie die Angaben eines anderen
  function kinderVon(a) { return (a.personen || []).filter(function (p, i) { return i && p.rolle === 'kind'; }); }
  function alsZeile(p) { var o = {}; ['vor', 'nach', 'geb'].forEach(function (f) { if (p[f] !== undefined) o[f] = p[f]; }); return o; }
  function kinderLies(k) { return kinderVon(k.a).map(alsZeile); }
  function kinderSetz(k, v) {
    var a = k.a, da = kinderVon(a), neu = (v || []).filter(function (o) { return txt(o.vor) || txt(o.nach) || txt(o.geb); }), n = 0;
    while (da.length > neu.length) { for (n = 0; n < neu.length && JSON.stringify(alsZeile(da[n])) === JSON.stringify(alsZeile(neu[n])); n++); a.personen.splice(a.personen.indexOf(da[n]), 1); da.splice(n, 1); }
    neu.forEach(function (o, i) { var p = da[i]; if (!p) { p = { rolle: 'kind', jn: {} }; a.personen.push(p); } ['vor', 'nach', 'geb'].forEach(function (f) { if (o[f] !== undefined) p[f] = o[f]; }); });
    A().kennungen(a); if (da.length !== neu.length) A().haushaltGeaendert(a);
  }

  // Reihenfolge = Reihenfolge auf dem Bildschirm, vor den Seiten der einzelnen Anträge
  var SEITEN = { haushalt: { titel: 'Wer lebt bei dir?' }, person: { titel: function (k) { return ich(k) ? 'Angaben zu dir' : 'Name und Herkunft'; } }, familie: { titel: function (k) { return ich(k) ? 'Dein Familienstand' : 'Familie'; } }, kasse: { titel: 'Krankenkasse' }, wohnen: { titel: 'Deine Wohnung' }, miete: { titel: 'Kosten der Wohnung' }, heizung: { titel: 'Warmes Wasser' },
    arbeit: { titel: 'Arbeit und Ausbildung' }, brutto: { titel: 'Einkommen' } };
  var HAND = {
    unterschrift: 'Datum und Unterschrift', datum: 'Datum', konto: 'Kontoverbindung (IBAN)', bank: 'Name der Bank', bankname: 'Name der Bank', bic: 'BIC der Bank, nur bei einem Konto im Ausland', geschlecht: 'Geschlecht', geburtsname: 'Früherer Name, falls es einen gibt', titel: 'Akademischer Titel, falls es einen gibt',
    telefon: 'Telefonnummer (freiwillig)', email: 'E-Mail-Adresse (freiwillig)', steuer: 'Steuer-ID (11 Ziffern)', steuerId: 'Steuer-ID (11 Ziffern)', familienstand: 'Familienstand', familienstandSeit: 'Seit wann der Familienstand gilt', anschrift: 'Anschrift', unterschriftPartner: 'Unterschrift deiner Partnerin oder deines Partners',
    beiblatt: 'Das Beiblatt ausdrucken und beilegen', datenblatt: 'Das Blatt zum Abschreiben ausdrucken und beilegen', druckPruefen: 'Prüfe nach dem Drucken, ob alle Einträge gut lesbar sind',
    // k.wert setzt der Bildschirm ein, wenn er ihn kennt
    'zuLang:': function (rest, k) { return (k || {}).wert ? 'Passt nicht in das Feld, bitte klein von Hand eintragen: ' + k.wert : 'Eine Angabe war zu lang für ihr Feld. Bitte trage sie klein von Hand ein.'; },
    'feld:': function (rest, k) { return (k || {}).wert ? 'Für diese Angabe gibt es in deinem Formular kein eigenes Feld: ' + k.wert : 'Eine Angabe hat in deinem Formular kein eigenes Feld. Vergleiche mit dem Blatt zum Abschreiben.'; }
  };
  var GRUENDE = { widerspruch: 'Hier passt etwas nicht zusammen. Bitte prüfe diese Antwort und die anderen dazu.', veraltet: 'Diese Angaben sind schon älter. Stimmen sie noch?', sperre: 'So ist der Antrag im Moment nicht möglich.', pruefen: 'Bitte kläre das zuerst mit dem Amt.', hinweis: '', klaeren: 'Bitte kläre das mit dem Amt.' };
  return { seiten: SEITEN, fragen: FRAGEN, hand: HAND, gruende: GRUENDE, index: index, wem: wem, name: name };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenGemeinsam;
