// Fragen-Tabelle Asylbewerberleistungen (AsylbLG). Rechenteil: src/asylblg-antrag.js. Form: docs/ANTRAGSFRAGEN.md. Nur Texte und Speicherorte, kein Rechnen.
// Bedeutung der Fragen am 25.12.2026 mit dem Antrag der Landeshauptstadt Dresden (Vdr. 50.539/1, Stand 10/2021) verglichen: test/fragen-wortlaut-familie.json.
// Aufenthalt ist heikel: nur die zwei Fragen des Vordrucks (Einreise, Status), nur an Erwachsene des Paares, immer mit „Weiß ich nicht“, nie mit einer Zusage oder Warnung.
var FragenAsylbewerberleistungen = (function () {
  'use strict';
  /* global Akte, AsylblgAntrag, PersonenStand */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('../akte.js') : null; }, M = function () { return typeof AsylblgAntrag !== 'undefined' ? AsylblgAntrag : node ? require('../asylblg-antrag.js') : null; };
  var PST = typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('../personen-stand.js') : null, txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  function asl(k) { return (k.p.asl = k.p.asl || {}); }
  function hh(k) { return (k.a.asl = k.a.asl || {}); }
  function name(p) { return txt((p || {}).vor) || 'diese Person'; }
  function je(du, sie) { return function (k) { return k.i ? sie.replace(/\{n\}/g, name(k.p)) : du; }; }
  function feld(id, q) { q.lies = q.lies || function (k) { return (k.p.asl || {})[id]; }; q.setz = q.setz || function (k, v) { asl(k)[id] = v; }; return q; }
  // „Weiß ich nicht“ und „Kein Beruf“ nehmen den alten Wert zurück: Er darf danach nirgends mehr stehen
  function mitWeiss(id, neben, q) { q.lies = function (k) { var o = k.p.asl || {}; return o[neben] === true ? 'weiss' : o[id]; }; q.setz = function (k, v) { var o = asl(k); if (v === 'weiss') { o[neben] = true; delete o[id]; return; } delete o[neben]; o[id] = v; }; return q; }
  var auto = function (k) { return k.eintrag.auto === 'ja'; }, plz = function () { return '10115'; };

  var fragen = {
    personGewechselt: PST.frage(),
    stand: { art: 'stand', ersteMalStill: true, text: 'Stimmen diese Angaben noch?', hilfe: 'Sie sind aus einem früheren Monat. Ändere, was nicht mehr stimmt.', zeigt: zeigt, aendern: function (k) { return zeigt(k).map(function (z) { return z[2]; }); }, lies: function (k) { return (k.a.asl || {}).stand; }, setz: function (k) { M().bestaetige(k.a, k.tag); } },
    wer: { art: 'wahl', text: 'Wer soll die Leistung bekommen?', hilfe: 'Der Antrag fragt trotzdem auch nach der anderen Person.', wenn: function (k) { return M().paar(k.a).length > 1; }, wahl: function (k) { var l = M().paar(k.a).slice().sort(function (x, y) { return x.i - y.i; }); return l.map(function (x) { return [x.p.id, x.i ? 'Nur ' + (txt(x.p.vor) || 'die andere Person') : 'Nur ich']; }).concat([['beide', 'Wir beide']]); }, lies: function (k) { return (k.a.asl || {}).wer; }, setz: function (k, v) { hh(k).wer = v; } },
    vertreter: { art: 'wahl', text: 'Wer stellt den Antrag?', hilfe: 'Zum Beispiel darf eine Betreuerin oder jemand mit einer Vollmacht den Antrag stellen.', wahl: [['nein', 'Wer die Leistung bekommt, selbst'], ['ja', 'Jemand anderes', 'Mit Vollmacht oder als rechtliche Betreuung']], lies: function (k) { return (k.a.asl || {}).vertreter; }, setz: function (k, v) { hh(k).vertreter = v; } },
    vertretung: { art: 'liste', max: 1, text: 'Wie heißt die Person, die den Antrag stellt, und wo wohnt sie?', hilfe: '', wenn: function (k) { return (k.a.asl || {}).vertreter === 'ja'; },
      felder: { vor: { art: 'text', text: 'Vorname' }, nach: { art: 'text', text: 'Nachname' }, str: { art: 'text', text: 'Straße' }, nr: { art: 'text', text: 'Hausnummer' }, plz: { art: 'text', text: 'Postleitzahl', zufall: plz }, ort: { art: 'text', text: 'Ort' }, tel: { art: 'text', text: 'Telefon', frei: true } },
      lies: function (k) { var v = (k.a.asl || {}).vertretung; return v ? [v] : undefined; }, setz: function (k, l) { if (l[0]) hh(k).vertretung = l[0]; else delete hh(k).vertretung; } },

    // ---------- Person ----------
    beruf: mitWeiss('beruf', 'berufKeiner', { art: 'text', weiss: 'Kein Beruf', text: je('Welchen Beruf hast du?', 'Welchen Beruf hat {n}?'), hilfe: 'Gelernt oder ausgeübt, auch im Herkunftsland.' }),
    einreise: mitWeiss('einreise', 'einreiseWeiss', { art: 'datum', weiss: true, text: je('Wann bist du zuletzt nach Deutschland eingereist?', 'Wann ist {n} zuletzt nach Deutschland eingereist?'), hilfe: 'Gemeint ist: Seit wann bist du ohne längere Ausreise hier? Das Datum steht oft im Ankunftsnachweis.', zufall: function (k, z) { return '0' + z.zahl(1, 9) + '.0' + z.zahl(1, 9) + '.' + z.zahl(2015, 2025); } }),
    status: mitWeiss('status', 'statusWeiss', { art: 'wahl', weiss: true, text: je('Welches Papier hast du für deinen Aufenthalt?', 'Welches Papier hat {n} für den Aufenthalt?'), hilfe: 'Der Name steht oben auf dem Papier. SoLo gibt diese Antwort nicht weiter. Sie steht auf deinem gedruckten Blatt.', zurueckAnders: true,
      zufall: function (k, z) { return z.aus(['gestattung', 'erlaubnis', 'duldung', 'sonst', 'ohne']); },
      wahl: [['gestattung', 'Aufenthaltsgestattung', 'Papier während des Asylverfahrens'], ['erlaubnis', 'Aufenthaltserlaubnis', 'Meist eine Plastikkarte'], ['duldung', 'Duldung', 'Darauf steht „Aussetzung der Abschiebung“'], ['sonst', 'Ein anderes Papier', 'Zum Beispiel Ankunftsnachweis oder Fiktionsbescheinigung'], ['ohne', 'Ich habe kein Papier', 'Sprich vor dem Antrag mit einer Beratungsstelle. Das Amt muss die Ausländerbehörde informieren.']] }),
    verwandt: feld('verwandt', { art: 'wahl', text: function (k) { return 'Wie ist ' + name(k.p) + ' mit dir verwandt?'; }, hilfe: function (k) { return name(k.p) + ' ist …'; }, wahl: function () { return Object.keys(M().VERWANDT).map(function (x) { var t = M().VERWANDT[x]; return [x, t.charAt(0).toUpperCase() + t.slice(1)]; }); } }),

    // ---------- Krankenkasse ----------
    kv: feld('kv', { art: 'wahl', text: je('Bist du Mitglied in einer Krankenversicherung?', 'Ist {n} Mitglied in einer Krankenversicherung?'), hilfe: 'Ein Behandlungsschein vom Amt zählt nicht als Krankenversicherung.',
      wahl: [['nein', 'Nein'], ['pflicht', 'Ja, gesetzlich, zum Beispiel über eine Arbeit'], ['freiwillig', 'Ja, gesetzlich, aber freiwillig', 'Den Beitrag zahlst du selbst.'], ['familie', 'Ja, über die Familie mitversichert'], ['privat', 'Ja, privat']] }),
    kvBeitrag: feld('kvBeitrag', { art: 'betrag', text: 'Wie hoch ist der Beitrag zur Krankenversicherung im Monat?', hilfe: '', wenn: function (k) { return /^(freiwillig|privat)$/.test((k.p.asl || {}).kv); } }),

    // ---------- Geld ----------
    antraege: feld('antraege', { art: 'jn', text: je('Hast du bei anderen Behörden Sozialleistungen beantragt?', 'Hat {n} bei anderen Behörden Sozialleistungen beantragt?'), hilfe: 'Zum Beispiel beim Jobcenter, bei der Wohngeldstelle oder in einer anderen Stadt.' }),
    antraegeBei: feld('antraegeBei', { art: 'text', text: 'Bei welcher Behörde hast du Sozialleistungen beantragt?', wenn: function (k) { return (k.p.asl || {}).antraege === 'ja'; } }),
    arbeit: feld('arbeit', { art: 'jn', text: je('Verdienst du zurzeit Geld mit Arbeit?', 'Verdient {n} zurzeit Geld mit Arbeit?'), hilfe: 'Auch Minijob, Ausbildung mit Lohn oder selbständige Arbeit.' }),
    ag: feld('ag', { art: 'text', text: 'Wie heißt der Arbeitgeber und welche Anschrift hat er?', hilfe: 'Name, Straße, Hausnummer, Postleitzahl und Ort. Bei selbständiger Arbeit: „selbständig“.', wenn: function (k) { return (k.p.asl || {}).arbeit === 'ja'; },
      lies: function (k) { var p = k.p, o = p.asl || {}; return o.ag !== undefined ? o.ag : p.arbeit === 'ja' && txt(p.ag) ? [p.ag, txt(txt(p.agStr) + ' ' + txt(p.agNr)), txt(txt(p.agPlz) + ' ' + txt(p.agOrt))].map(txt).filter(Boolean).join(', ') : undefined; } }), // schon in einem anderen Antrag genannt: Vorschlag
    gelder: { art: 'liste', neu: 'Weiteres Geld', max: 8, text: je('Welche anderen Gelder bekommst du?', 'Welche anderen Gelder bekommt {n}?'), hilfe: 'Zum Beispiel Kindergeld, Wohngeld, Unterhalt oder Berufsausbildungsbeihilfe. Lohn gehört nicht hierher.',
      felder: { art: { art: 'text', text: 'Welche Leistung oder Zahlung?' }, betrag: { art: 'betrag', text: 'Wie viel Euro im Monat?' } }, keine: { text: 'Keine anderen Gelder', ist: function (k) { return (k.p.asl || {}).gelderKeine === true; }, setz: function (k, an) { var o = asl(k); if (an) { o.gelderKeine = true; delete o.gelder; } else delete o.gelderKeine; } },
      lies: function (k) { return (k.p.asl || {}).gelder; }, setz: function (k, l) { var o = asl(k); if (l && l.length) { o.gelder = l; delete o.gelderKeine; } else delete o.gelder; } },

    // ---------- Vermögen: Antworten ausgeschrieben ----------
    verDe: feld('verDe', { art: 'wahl', text: je('Hast du Vermögen in Deutschland?', 'Hat {n} Vermögen in Deutschland?'), hilfe: 'Bargeld, Geld auf dem Konto, Erspartes oder ein Fahrzeug. Auch kleine Beträge angeben.', wahl: [['ja', 'Ja, in Deutschland gibt es Geld, Erspartes oder ein Fahrzeug'], ['nein', 'Nein, in Deutschland gibt es nichts davon']] }),
    verAus: feld('verAus', { art: 'wahl', text: je('Hast du Vermögen im Ausland?', 'Hat {n} Vermögen im Ausland?'), hilfe: 'Auch im Herkunftsland. Zum Beispiel Konto, Haus, Grundstück oder Fahrzeug.', wahl: [['ja', 'Ja, im Ausland gibt es Geld oder Besitz'], ['nein', 'Nein, im Ausland gibt es nichts davon']] }),
    vermoegen: { art: 'liste', max: 1, text: je('Wie viel Vermögen hast du?', 'Wie viel Vermögen hat {n}?'), hilfe: 'Trage ein, was es gibt. Den Rest lass leer. Ist gar nichts da, trage 0 ein.', wenn: function (k) { return M().hatVermoegen(k.p.asl || {}); },
      felder: { bar: { art: 'betrag', text: 'Bargeld in Euro', frei: true }, giro: { art: 'betrag', text: 'Geld auf dem Girokonto in Euro', frei: true }, andere: { art: 'betrag', text: 'Andere Guthaben in Euro', hilfe: 'Zum Beispiel ein Sparbuch.', frei: true }, ausland: { art: 'text', text: 'Was gibt es im Ausland und was ist es ungefähr wert?', wenn: function (k) { return ((k.p || {}).asl || {}).verAus === 'ja'; } }, auto: { art: 'jn', text: 'Gibt es ein Fahrzeug, zum Beispiel ein Auto oder Motorrad?' },
        autoArt: { art: 'text', text: 'Welches Fahrzeug?', wenn: auto }, autoKz: { art: 'text', text: 'Welches Kennzeichen hat das Fahrzeug?', wenn: auto, frei: true }, autoBaujahr: { art: 'text', text: 'Welches Baujahr hat das Fahrzeug?', wenn: auto, frei: true } },
      lies: function (k) { var v = (k.p.asl || {}).vermoegen; return v ? [v] : undefined; }, setz: function (k, l) { if (l[0]) asl(k).vermoegen = l[0]; else delete asl(k).vermoegen; } }
  };
  // Pflicht der Behörden: § 87 Abs. 2 Nr. 1 AufenthG (Rechtsprüfung 25.12.2026). Nicht bei einem anderen Papier (Ankunftsnachweis, Fiktionsbescheinigung) zeigen
  // „Kein Papier“ wird nicht gespeichert, nur „nicht bekannt“: Niemand soll es später in der Akte lesen können. Den Rat zur Beratung zeigt der Hinweis „beratung“
  var statusSetz = fragen.status.setz; fragen.status.setz = function (k, v) { statusSetz(k, v === 'ohne' ? 'weiss' : v); };
  function zeigt(k) { return !(k.a.asl || {}).stand ? [] : M().zeilen(k.a, null, k.tag, true).filter(function (z) { return z.q; }).map(function (z) { return [z.name, z.wert, z.q]; }); }

  return {
    antrag: 'asylbewerberleistungen', name: 'Asylbewerberleistungen', kurz: 'Hilfe zum Leben im Asylverfahren, mit Duldung oder in ähnlicher Lage.', modul: M, laender: null,
    seiten: { aslStart: { titel: 'Asylbewerberleistungen', hilfe: '' }, aslPerson: { titel: 'Beruf', hilfe: '' }, aslAufenthalt: { titel: 'Aufenthalt', hilfe: 'Das fragt das Amt im Antrag. Wenn du unsicher bist, frag zuerst eine Beratungsstelle.' }, aslKasse: { titel: 'Krankenversicherung', hilfe: '' }, aslGeld: { titel: 'Arbeit und Geld', hilfe: '' }, aslVermoegen: { titel: 'Vermögen', hilfe: '' }, aslWeitere: { titel: 'Weitere Personen im Haushalt', hilfe: '' } },
    fragen: fragen,
    hand: {
      formularStelle: 'Das Formular bekommst du meist beim Sozialamt der Stadt oder beim Landratsamt. Wohnst du in einer Unterkunft, frag dort. Jede Stelle hat ihr eigenes Formular, manche fragt auch nach Miete oder Unterkunft', unterschrift: 'Ort, Datum und Unterschrift. Lies vorher jede Erklärung im Formular und frag, wenn du etwas nicht verstehst',
      nachweisAusweis: 'Kopie vom Ausweis oder Pass beilegen, soweit vorhanden', nachweiseAsyl: 'Kopien vom Ausweis und vom Papier für den Aufenthalt beilegen, soweit vorhanden', 'offen:tel': 'Telefonnummer für Rückfragen (freiwillig)', konto: 'IBAN, wenn es ein Konto gibt', geschlecht: 'Geschlecht jeder Person', ohneWohnung: 'Du hast keine feste Wohnung angegeben. Frag beim Amt, welche Postanschrift du nennen kannst', status: 'Aufenthaltsstatus: auf dem Blatt bleibt die Zeile weg. Sprich zuerst mit einer Beratungsstelle',
      einreise: 'Datum der letzten Einreise nach Deutschland', versichertennummer: 'Anschrift der Krankenkasse und Versichertennummer', vollmacht: 'Vollmacht, Betreuerausweis oder Beschluss des Gerichts beilegen', belegeGeld: 'Belege zu Lohn, anderen Geldern und Vermögen beilegen, zum Beispiel Lohnabrechnung und Kontoauszug', bildung: 'Frag gleich nach Geld für Schule, Kita-Essen und Ausflüge der Kinder (Bildung und Teilhabe)'
    },
    gruende: { widerspruch: 'Auf dieser Karte steht jetzt ein anderer Vorname. Sag uns kurz, was stimmt. Bis dahin füllen wir nichts aus.', veraltet: 'Deine Angaben sind aus einem früheren Monat.', beratung: 'Hast du gar kein gültiges Papier für deinen Aufenthalt? Dann sprich vor dem Antrag mit einer Beratungsstelle. Das Amt muss die Ausländerbehörde informieren.', erlaubnis: 'Mit einer Aufenthaltserlaubnis ist möglicherweise das Jobcenter zuständig, nicht dieses Amt. Frag dort oder bei einer Beratungsstelle nach.', deutsch: 'Diese Leistungen gibt es nur für Menschen ohne deutsche Staatsangehörigkeit.' },
    lauf: function (a) { A().kennungen(a); M().aufraeumen(a); }
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenAsylbewerberleistungen;
