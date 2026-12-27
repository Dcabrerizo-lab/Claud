// Fragen-Tabelle Arbeitslosengeld (SGB III). Rechenteil: src/alg-antrag.js (dort Quellen und Grenzen). Form: docs/ANTRAGSFRAGEN.md. Nur Texte und Speicherorte, kein Rechnen.
// Es gibt keinen Vordruck zum Vergleichen: Jede Frage hat in test/fragen-wortlaut-familie.json die Stelle der Anleitung oder das Gesetz, aus dem sie folgt.
var FragenArbeitslosengeld = (function () {
  'use strict';
  /* global Akte, AlgAntrag, PersonenStand */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('../akte.js') : null; }, M = function () { return typeof AlgAntrag !== 'undefined' ? AlgAntrag : node ? require('../alg-antrag.js') : null; };
  var PST = typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('../personen-stand.js') : null, txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  function al(k) { return (k.p.al = k.p.al || {}); }
  function name(p) { return txt((p || {}).vor) || 'diese Person'; }
  // Für mich „du“, sonst mit Namen
  function je(du, sie) { return function (k) { return k.i ? sie.replace(/\{n\}/g, name(k.p)) : du; }; }
  function feld(id, q) { q.lies = q.lies || function (k) { return (k.p.al || {})[id]; }; q.setz = q.setz || function (k, v) { al(k)[id] = v; }; return q; }
  function wahl(L, mehr) { return Object.keys(L).map(function (x) { return [x].concat(mehr[x]); }); }
  function tag(z, von, bis) { return '0' + z.zahl(1, 9) + '.0' + z.zahl(1, 9) + '.' + z.zahl(von, bis); }
  var arbeit = function (k) { return k.eintrag.art === 'arbeit'; }, neben = function (k) { return al(k).neben === 'ja'; };

  var fragen = {
    personGewechselt: PST.frage(),
    wer: { art: 'wahl', text: 'Für wen ist das Arbeitslosengeld?', hilfe: 'Jede Person stellt ihren eigenen Antrag.', wahl: function (k) { return M().erwachsene(k.a, k.tag).map(function (x) { return [x.p.id, x.i ? txt(x.p.vor) || 'Person ohne Namen' : 'Für mich']; }); },
      lies: function (k) { return (k.a.al || {}).wer; }, setz: function (k, v) { (k.a.al = k.a.al || {}).wer = v; } },
    stand: { art: 'stand', ersteMalStill: true, text: 'Stimmen diese Angaben noch?', hilfe: 'Sie sind aus einem früheren Monat. Ändere, was nicht mehr stimmt.', zeigt: zeigt, aendern: function (k) { return zeigt(k).map(function (z) { return z[2]; }); }, lies: function (k) { return ((k.p || {}).al || {}).stand; }, setz: function (k) { M().bestaetige(k.a, k.tag, k.i); } },

    // ---------- Ende der Arbeit ----------
    zuletzt: feld('zuletzt', { art: 'wahl', text: je('Was endet gerade oder ist zuletzt zu Ende gegangen?', 'Was endet bei {n} gerade oder ist zuletzt zu Ende gegangen?'), hilfe: 'Wir zeigen dir danach, bis wann du dich melden musst.',
      wahl: wahl(M().ZULETZT, { arbeit: ['Eine Arbeit'], betrieb: ['Eine Ausbildung in einem Betrieb', 'Mit Ausbildungsvertrag bei einer Firma'], schule: ['Eine andere Ausbildung', 'Zum Beispiel nur in einer Schule'], keine: ['Nichts davon', 'Zum Beispiel nach Krankengeld, Elternzeit oder Selbständigkeit'] }) }),
    ende: feld('ende', { art: 'datum', text: je('Was ist dein letzter Tag im Vertrag?', 'Was ist der letzte Tag im Vertrag von {n}?'), hilfe: 'Er steht in der Kündigung oder im Vertrag. Auch ein Tag in der Zukunft ist richtig.', zufall: function (k, z) { return tag(z, 2025, 2027); } }),
    kuendigung: feld('kuendigung', { art: 'wahl', text: 'Wie ist die Arbeit oder Ausbildung zu Ende gegangen?', hilfe: 'Antworte so, wie es in den Unterlagen steht. Dein früherer Arbeitgeber gibt den Grund ebenfalls an.',
      wahl: function (k) { return wahl(M().ENDE, { arbeitgeber: ['Der Arbeitgeber hat gekündigt'], ich: [je('Ich habe selbst gekündigt', '{n} hat selbst gekündigt')(k), 'Dann prüft die Agentur, ob es dafür einen wichtigen Grund gab.'], aufhebung: ['Beide haben einen Aufhebungsvertrag unterschrieben', 'Auch dann prüft die Agentur den Grund.'], befristet: ['Der Vertrag hatte ein festes Ende'], anders: ['Etwas anderes'] }); } }),
    gemeldet: feld('gemeldet', { art: 'jn', text: je('Hast du der Agentur für Arbeit schon gemeldet, dass deine Arbeit oder Ausbildung endet?', 'Hat {n} der Agentur für Arbeit schon gemeldet, dass die Arbeit oder Ausbildung endet?'), hilfe: 'Diese erste Meldung heißt „arbeitsuchend melden“. Sie kommt vor der Arbeitslosmeldung.' }),
    kenntnis: feld('kenntnis', { art: 'datum', text: je('Wann hast du erfahren, an welchem Tag die Arbeit oder Ausbildung endet?', 'Wann hat {n} erfahren, an welchem Tag die Arbeit oder Ausbildung endet?'), hilfe: 'Zum Beispiel der Tag, an dem die Kündigung kam. Davon hängt ab, bis wann die Meldung nötig ist.', wenn: function (k) { return M().kenntnisNoetig(k.p.al || {}, k.tag); }, zufall: function (k, z) { return tag(z, 2025, 2026); } }),
    alo: feld('alo', { art: 'jn', text: je('Hast du dich schon arbeitslos gemeldet?', 'Hat sich {n} schon arbeitslos gemeldet?'), hilfe: 'Das ist die zweite Meldung. Sie geht persönlich oder online mit Ausweis und PIN. Ein Brief reicht nicht.' }),

    // ---------- Werdegang ----------
    zeiten: { art: 'liste', neu: 'Weiterer Abschnitt', max: 15, text: je('Was hast du in den letzten Jahren gemacht?', 'Was hat {n} in den letzten Jahren gemacht?'), hilfe: 'Möglichst die letzten 5 Jahre ohne Lücke. Auch Ausbildung, Krankengeld, Kinder oder Zeiten ohne Arbeit.',
      felder: {
        art: { art: 'wahl', text: 'Was war in dieser Zeit?', wahl: wahl(M().ZEIT, { arbeit: ['Arbeit'], ausbildung: ['Ausbildung oder Studium'], selbst: ['Selbständig'], krank: ['Krankengeld oder Reha'], kind: ['Kind betreut'], pflege: ['Angehörige gepflegt'], dienst: ['Wehrdienst oder Freiwilligendienst'], ohne: ['Ohne Arbeit'], sonst: ['Etwas anderes'] }) },
        was: { art: 'text', text: 'Wie heißt der Arbeitgeber?', wenn: arbeit }, adr: { art: 'text', text: 'Welche Anschrift hat der Arbeitgeber?', hilfe: 'Damit kann die Agentur die Arbeitsbescheinigung dort anfordern.', wenn: arbeit, frei: true },
        land: { art: 'text', text: 'In welchem Land? Nur ausfüllen, wenn außerhalb von Deutschland', frei: true }, von: { art: 'datum', text: 'Erster Tag', zufall: function (k, z) { return tag(z, 2020, 2023); } },
        laeuft: { art: 'jn', text: 'Dauert diese Zeit noch an?' }, bis: { art: 'datum', text: 'Letzter Tag', wenn: function (k) { return k.eintrag.laeuft === 'nein'; }, zufall: function (k, z) { return tag(z, 2023, 2026); } }
      }, lies: function (k) { return (k.p.al || {}).zeiten; }, setz: function (k, l) { al(k).zeiten = l; } },

    // ---------- Arbeit jetzt ----------
    kann: feld('kann', { art: 'wahl', text: je('Kannst du mindestens 15 Stunden in der Woche arbeiten?', 'Kann {n} mindestens 15 Stunden in der Woche arbeiten?'), hilfe: 'Arbeitslosengeld gibt es in der Regel nur, wenn das geht und du eine passende Arbeit annehmen würdest.', wahl: [['ja', 'Ja, das geht'], ['nein', 'Nein, zurzeit geht das nicht', 'Zum Beispiel wegen Krankheit oder weil die Betreuung für ein Kind fehlt.']] }),
    neben: feld('neben', { art: 'jn', text: je('Arbeitest du neben dem Arbeitslosengeld weiter, zum Beispiel in einem Minijob?', 'Arbeitet {n} neben dem Arbeitslosengeld weiter, zum Beispiel in einem Minijob?'), hilfe: 'Auch selbständig oder als Hilfe im Betrieb der Familie.' }),
    nebenStunden: feld('nebenStunden', { art: 'zahl', wenn: neben, text: 'Wie viele Stunden in der Woche sind alle Nebenjobs zusammen?', hilfe: 'Ab 15 Stunden in der Woche gilt man in der Regel nicht als arbeitslos.' }),
    nebenArt: feld('nebenArt', { art: 'wahl', wenn: neben, text: 'Ist der Nebenjob angestellt oder selbständig?', wahl: [['lohn', 'Angestellt', 'Auch Minijob'], ['selbst', 'Selbständig', 'Auch Hilfe im Betrieb der Familie']] }),
    nebenLohn: feld('nebenLohn', { art: 'betrag', wenn: function (k) { return neben(k) && al(k).nebenArt === 'lohn'; }, text: 'Wie viel Lohn aus dem Nebenjob bleibt im Monat nach allen Abzügen?', hilfe: 'Steuern und Sozialabgaben sind schon abgezogen. Schwankt der Lohn, nimm einen üblichen Monat.' }),
    nebenEin: feld('nebenEin', { art: 'betrag', wenn: function (k) { return neben(k) && al(k).nebenArt === 'selbst'; }, text: 'Wie viel nimmst du mit der selbständigen Arbeit im Monat ein, bevor Kosten abgehen?', hilfe: 'Alle Einnahmen, noch nicht der Gewinn.' }),
    nebenKosten: feld('nebenKosten', { art: 'betrag', wenn: function (k) { return neben(k) && al(k).nebenArt === 'selbst'; }, text: 'Wie hoch sind die Kosten der selbständigen Arbeit im Monat?', hilfe: 'Zum Beispiel Material oder Fahrten. Ohne Kosten: 0. Die Agentur zieht mindestens 30 Prozent der Einnahmen ab.' }),

    // ---------- Kind, Steuer, andere Leistungen ----------
    kindergeldKind: feld('kind', { art: 'jn', text: je('Hast du ein Kind, für das es Kindergeld gibt?', 'Hat {n} ein Kind, für das es Kindergeld gibt?'), hilfe: 'Auch ein Kind nur von Ehefrau, Ehemann oder Lebenspartner, solange ihr nicht dauernd getrennt lebt. Es muss nicht bei dir wohnen.' }),
    klasse: feld('klasse', { art: 'wahl', weiss: true, text: je('Welche Steuerklasse hast du?', 'Welche Steuerklasse hat {n}?'), hilfe: 'Sie steht auf der Lohnabrechnung. Wichtig ist die Klasse am 1. Januar des Jahres, in dem die Arbeitslosigkeit beginnt.', wahl: wahl(M().KLASSE, { 1: ['1'], 2: ['2'], 3: ['3'], 4: ['4'], '4f': ['4 mit Faktor', 'Nur, wenn auf der Abrechnung ein Faktor steht.'], 5: ['5'], 6: ['6'] }),
      lies: function (k) { var o = k.p.al || {}; return o.klasseWeiss === true ? 'weiss' : o.klasse; }, setz: function (k, v) { var o = al(k); if (v === 'weiss') { o.klasseWeiss = true; delete o.klasse; return; } delete o.klasseWeiss; o.klasse = v; } }), // „Weiß ich nicht“ nimmt den alten Wert zurück
    leistungen: feld('leistungen', { art: 'mehr', text: je('Welche dieser Leistungen bekommst du zurzeit?', 'Welche dieser Leistungen bekommt {n} zurzeit?'), hilfe: 'Neben vielen davon gibt es kein Arbeitslosengeld. Die Agentur prüft das.',
      wahl: wahl(M().LEISTUNG, { krankengeld: ['Krankengeld'], verletztengeld: ['Verletztengeld', 'Nach einem Arbeitsunfall'], mutterschaft: ['Mutterschaftsgeld'], uebergang: ['Übergangsgeld', 'Während einer Reha oder Umschulung'], bab: ['Berufsausbildungsbeihilfe'], volleEm: ['Rente wegen voller Erwerbsminderung'], teilEm: ['Rente wegen teilweiser Erwerbsminderung'], altersrente: ['Altersrente'] }).concat([['Keine', 'Nichts davon']]) })
  };
  // „Stimmt das noch?“ zeigt alles, was auf das Blatt kommt, aus denselben Zeilen. Noch nie bestätigt: nichts zu zeigen
  function zeigt(k) { return !((k.p || {}).al || {}).stand ? [] : M().zeilen(k.a, null, k.tag, true).filter(function (z) { return z.q; }).map(function (z) { return [z.name, z.wert, z.q]; }); }

  // Gleich nach den Fragen zum Ende der Arbeit, nicht erst am Schluss: bis wann melden?
  function fristen(k) { var l = M().schritte(k.a, k.tag).filter(function (s) { return s.art !== 'antrag'; }).map(function (s) { return M().schrittText(s, k.tag); }); return (l.length ? 'Wichtig: ' + l.join(' ') + ' ' : '') + 'Jetzt fehlt noch, was du vorher gemacht hast. Der Online-Antrag nennt das „Werdegang“.'; }

  return {
    antrag: 'arbeitslosengeld', name: 'Arbeitslosengeld', kurz: 'Geld nach dem Ende einer Arbeit. Du musst dich dafür rechtzeitig melden.', modul: M, laender: null,
    seiten: { alStart: { titel: 'Arbeitslosengeld', hilfe: '' }, alEnde: { titel: 'Ende der Arbeit', hilfe: '' }, alZeit: { titel: 'Werdegang', hilfe: fristen }, alArbeit: { titel: 'Arbeit neben dem Arbeitslosengeld', hilfe: '' }, alGeld: { titel: 'Kind, Steuer und andere Leistungen', hilfe: '' } },
    fragen: fragen,
    hand: {
      onlineKonto: 'Für den Antrag brauchst du ein Online-Konto auf www.arbeitsagentur.de. Hilfe am Telefon: 0800 4 5555 00, kostenlos', reihenfolge: 'Der Online-Antrag führt dich Schritt für Schritt. Er kann mehr fragen, als auf dem Blatt steht, und in anderer Reihenfolge',
      arbeitsbescheinigung: 'Arbeitsbescheinigung: Im Punkt „Werdegang“ kannst du beim Arbeitgeber wählen, dass die Agentur sie dort anfordert', nachweise: 'Nachweise fotografieren und im Online-Antrag hochladen. Bitte auch die Kündigung oder den Vertrag bereitlegen',
      'offen:tel': 'Telefonnummer für Rückfragen (freiwillig)', konto: 'IBAN des Kontos für das Arbeitslosengeld', klasse: 'Steuerklasse: steht auf der Lohnabrechnung', ohneWohnung: 'Du hast keine feste Wohnung angegeben. Frag bei der Agentur für Arbeit, welche Postanschrift du nennen kannst', wohntAusland: 'Du wohnst im Ausland. Frag die Agentur für Arbeit, ob du dort oder in deinem Wohnland Geld bekommst',
      zeitAusland: 'Für Zeiten im Ausland: Frag die Agentur für Arbeit, welche Nachweise sie braucht', grundEnde: 'Du hast selbst gekündigt oder einen Aufhebungsvertrag unterschrieben. Schreibe auf, warum, und lege Belege bereit. Ohne wichtigen Grund gibt es meist eine Zeit lang kein Geld'
    },
    gruende: {
      widerspruch: function (k) { var id = (k.x || {}).id; return id === 'personGewechselt' ? 'Auf dieser Karte steht jetzt ein anderer Vorname. Sag uns kurz, was stimmt. Bis dahin füllen wir nichts aus.' : id === 'zeiten' ? 'Bei einem Abschnitt liegt der letzte Tag vor dem ersten. Bitte berichtige die Daten.' : 'Hier ist „Nichts davon“ und zugleich eine Leistung gewählt.'; },
      veraltet: 'Deine Angaben sind aus einem früheren Monat.', alter: 'Ab der Altersgrenze für die normale Rente gibt es kein Arbeitslosengeld mehr. Frag bei der Rentenversicherung nach der Altersrente.',
      lange: 'Deine Arbeit ist schon länger zu Ende. Möglicherweise reichen deine Zeiten für Arbeitslosengeld nicht mehr. Frag bei der Agentur für Arbeit nach.', stunden: 'Ab 15 Stunden Arbeit in der Woche gibt es in der Regel kein Arbeitslosengeld. Frag bei der Agentur für Arbeit nach.', kannNicht: 'Weniger als 15 Stunden: Oft gibt es dann kein Arbeitslosengeld. Bei langer Krankheit gibt es Ausnahmen. Frag bei der Agentur für Arbeit nach.'
    },
    lauf: function (a) { A().kennungen(a); M().aufraeumen(a); }
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenArbeitslosengeld;
