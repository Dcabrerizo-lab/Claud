// Fragen-Tabelle Bayerisches Landespflegegeld (src/lpg-antrag.js). Form: docs/ANTRAGSFRAGEN.md. Nur Texte und Speicherorte, kein Rechnen. Test: test/test-lpg-antrag.js
// Wer den Pflegegrad-Antrag schon mit SoLo gemacht hat, bekommt die Angaben zur vertretenden Person von dort vorgeschlagen (p.pg) und bestätigt sie nur.
var FragenLandespflegegeld = (function () {
  'use strict';
  /* global LpgAntrag, FrageBau, FragenVerzeichnis */
  var node = typeof require === 'function', M = function () { return typeof LpgAntrag !== 'undefined' ? LpgAntrag : node ? require('../lpg-antrag.js') : null; }, FB = typeof FrageBau !== 'undefined' ? FrageBau : node ? require('../frage-bau.js') : null, V = function () { return typeof FragenVerzeichnis !== 'undefined' ? FragenVerzeichnis : node ? require('./verzeichnis.js') : null; }, txt = FB.txt;
  var ort = function (k) { return (k.p.lpg = k.p.lpg || {}); };
  var T = {
    bayern: ['Bist du in Bayern gemeldet?', 'Ist {n} in Bayern gemeldet?', 'Gemeint ist die einzige Wohnung oder die Hauptwohnung beim Einwohnermeldeamt.'],
    schon: ['Hat das Landesamt für Pflege dir schon einmal Landespflegegeld bewilligt?', 'Hat das Landesamt für Pflege {n} schon einmal Landespflegegeld bewilligt?', 'Es kommt einmal im Jahr, zusätzlich zum Pflegegeld der Pflegekasse.'],
    pflegegrad: ['Welchen Pflegegrad hast du?', 'Welchen Pflegegrad hat {n}?', 'Er steht im Bescheid der Pflegekasse.', { 2: 'Pflegegrad 2', 3: 'Pflegegrad 3', 4: 'Pflegegrad 4', 5: 'Pflegegrad 5', kein: 'Pflegegrad 1 oder keiner' }],
    seit: ['Seit wann hast du diesen Pflegegrad?', 'Seit wann hat {n} diesen Pflegegrad?', 'Das Datum steht im Bescheid der Pflegekasse.'],
    schreibt: ['Wer unterschreibt den Antrag für das Landespflegegeld?', '', 'Für Kinder unter 18 machen das die Eltern oder der Vormund.', { selbst: 'Die pflegebedürftige Person selbst', eltern: 'Ein Elternteil', vormund: ['Ein Vormund', 'Das Gericht hat statt der Eltern eine andere Person bestimmt.'], bevollmaechtigt: 'Jemand mit einer Vollmacht', betreuer: ['Die rechtliche Betreuung', 'Das Betreuungsgericht hat diese Person bestimmt.'] }],
    vertreterIch: ['Stellst du den Antrag?', 'Stellst du den Antrag für {n}?', 'Dann stehen dein Name und deine Anschrift im Antrag.'],
    konto: ['Auf welches Konto soll das Landespflegegeld?', '', '', { eigen: 'Auf das Konto der pflegebedürftigen Person', anderes: 'Auf das Konto einer anderen Person' }]
  };
  var b = FB.fragen(M(), T, ort), fragen = b.fragen, aus = function (id, k, v) { return v === undefined || v === '' ? ((k.p || {}).pg || {})[id] : v; };
  // Vorschlag aus dem Antrag auf einen Pflegegrad; „pflegeeltern“ gibt es hier nicht
  fragen.schreibt.lies = function (k) { var v = aus('schreibt', k, ort(k).schreibt); return v === 'pflegeeltern' ? undefined : v; }; fragen.vertreterIch.lies = function (k) { return aus('vertreterIch', k, ort(k).vertreterIch); };
  fragen.seit.zufall = function (k, z) { return '0' + z.zahl(1, 9) + '.0' + z.zahl(1, 9) + '.' + z.zahl(2018, 2025); };
  fragen.schreibt.zufall = function (k, z) { return z.aus(['selbst', 'eltern', 'vormund', 'bevollmaechtigt', 'betreuer']); };
  fragen.antrag = { art: 'mehr', text: 'Für wen möchtest du Landespflegegeld beantragen?', hilfe: 'Du kannst mehrere Personen auswählen. Jede bekommt einen eigenen Antrag.',
    wahl: function (k) { return (k.a.personen || []).map(function (p, i) { return p.rolle === 'kindAussen' ? null : [String(i), i ? k.namen(i) : 'Für mich']; }).filter(Boolean); }, lies: function (k) { return M().gewaehlt(k.a).map(function (x) { return String(x.i); }); },
    setz: function (k, v) { (k.a.personen || []).forEach(function (p, i) { var an = (v || []).indexOf(String(i)) >= 0; if (an || p.lpg) (p.lpg = p.lpg || {}).antrag = an ? 'ja' : 'nein'; }); }, zufall: function (k, z) { return [String(z.zahl(0, k.a.personen.length - 1))]; } };
  var plz = { art: 'text', text: 'Postleitzahl', kurz: true, ziffern: true, zufall: function () { return '90402'; } };
  var FELDER = { vor: { art: 'text', text: 'Vorname' }, nach: { art: 'text', text: 'Nachname' }, str: { art: 'text', text: 'Straße' }, nr: { art: 'text', text: 'Hausnummer', kurz: true }, plz: plz, ort: { art: 'text', text: 'Wohnort' }, tel: { art: 'text', text: 'Telefon', frei: true } };
  fragen.vertreter = { art: 'liste', max: 1, felder: FELDER, text: 'Wer stellt den Antrag?', hilfe: 'Name und Anschrift der Person, die unterschreibt.', lies: function (k) { var v = ort(k).vertreter || ((k.p || {}).pg || {}).vertreter; return v ? [Object.assign({}, v)] : []; }, setz: function (k, l) { ort(k).vertreter = Object.assign({}, (l || [])[0]); } };
  function wen(k) { return M().gewaehlt(k.a); }
  fragen.stand = FB.stand({ lies: function (k) { return (k.a.lpg || {}).stand; }, setz: function (k) { M().bestaetige(k.a, k.tag); },
    zeilen: function (k) { var a = JSON.parse(JSON.stringify(k.a)); (a.lpg = a.lpg || {}).stand = k.tag; var viele = wen(k).length > 1; return M().datenblatt(a, null, k.tag).filter(function (z) { return !/^(Vorname|Nachname|Geburtsdatum|Straße|Postleitzahl|Telefon|Anschrift$)/.test(z.name); }).map(function (z) { return { name: (viele ? (txt(a.personen[z.person].vor) || 'Person ' + (z.person + 1)) + ': ' : '') + z.name, wert: z.wert }; }); },
    aendern: function (k) { return wen(k).reduce(function (l, x) { return l.concat(M().FRAGEN.filter(function (q) { return txt((x.p.lpg || {})[q.id]) && (!q.wenn || q.wenn({ i: x.i, l: x.p.lpg })); }).map(function (q) { return { id: q.k, seite: q.gruppe, person: x.i }; })); }, []); } });

  var NAME = { nach: 'Nachname', vor: 'Vorname', str: 'Straße', nr: 'Hausnummer', plz: 'Postleitzahl', ort: 'Wohnort', tel: 'Telefonnummer', kNach: 'Nachname beim Konto', kVor: 'Vorname beim Konto', kIban: 'IBAN', vNach: 'Nachname der Person, die den Antrag stellt', vVor: 'Vorname der Person, die den Antrag stellt', vStr: 'Straße der Person, die den Antrag stellt', vNr: 'Hausnummer der Person, die den Antrag stellt', vPlz: 'Postleitzahl der Person, die den Antrag stellt', vOrt: 'Wohnort der Person, die den Antrag stellt', vTel: 'Telefonnummer der Person, die den Antrag stellt' };
  var heisst = FB.heisst(M(), NAME), BEILAGE = { bescheid: 'Kopie des Bescheids der Pflegekasse (oder des Sozialamts) über den Pflegegrad. Das Gutachten reicht nicht.', vollmacht: 'Kopie der Vollmacht', betreuer: 'Kopie des Betreuerausweises', vormund: 'Nachweis über die Vormundschaft' };
  var hand = {
    unterschrift: 'Datum und Unterschrift', anrede: 'Anrede und, falls vorhanden, Titel', email: 'E-Mail-Adresse (freiwillig)', konto: 'Bankverbindung: Name genau wie bei der Bank, und IBAN', stand: 'Bestätige zuerst in SoLo, dass deine Angaben noch stimmen. Bis dahin bleiben sie leer.',
    einwilligung: 'Kreuz zur Einwilligung, dass deine Daten zum Üben eines Computerprogramms genutzt werden. Das ist freiwillig. Ohne Kreuz hast du keine Nachteile.', keinWohnsitz: 'Deine Meldeanschrift. Du hast zurzeit keine feste Wohnung. Frag beim Landesamt für Pflege, was du eintragen sollst.', landVertreter: 'Land, nur wenn die Person, die den Antrag stellt, im Ausland wohnt', anschriftVertreter: 'Anschrift der Person, die den Antrag stellt',
    beideEltern: 'Habt ihr das Sorgerecht gemeinsam, unterschreiben beide Eltern. Hast du es allein, lege den Nachweis dazu.', abschicken: 'Schick den Antrag per Post, Fax oder E-Mail an das Landesamt für Pflege. Die Anschrift steht im Formular. Er muss spätestens drei Monate nach Ende des Jahres dort sein. Fehlt noch etwas, schick ihn trotzdem ab und reiche es nach.', // Art. 3 Abs. 1 Satz 1 BayLPflGG; unvollständig zur Fristwahrung: Vordruck B 2 und lfp.bayern.de, 27.12.2026
    'beilage:': function (r) { return BEILAGE[r]; }, 'offen:': function (r) { return heisst(r) + ' (freiwillig)'; }, 'zuLang:': function (r) { return heisst(r) + ' (zu lang für das Feld)'; }, 'feld:': function (r) { return heisst(r) + ' (dieser Vordruck hat dafür kein Feld)'; }, druckPruefen: 'Prüfe im Ausdruck, ob alle Texte zu sehen sind.'
  };
  var bogen = V().weg(M(), { stelle: 'beim Bayerischen Landesamt für Pflege', fehlende: function (e) { return M().fehlende(e.a, e.tag, e.land); }, fuellen: FB.fuellen(M()) });
  return {
    antrag: 'landespflegegeld', name: 'Bayerisches Landespflegegeld', kurz: 'Geld vom Land Bayern ab Pflegegrad 2, einmal im Jahr.', modul: M, laender: ['BY'], weg: bogen,
    seiten: { lpgStart: { titel: 'Deine Angaben', hilfe: '' }, lpgWer: { titel: 'Wer Landespflegegeld bekommt', hilfe: '' }, lpgPflege: { titel: 'Pflegegrad', hilfe: '' }, lpgSteller: { titel: 'Wer den Antrag stellt', hilfe: '' }, lpgKonto: { titel: 'Konto', hilfe: '' } },
    fragen: fragen, freiwillig: {}, hand: hand,
    ende: { bayern: 'Landespflegegeld vom Land Bayern gibt es nur mit einziger Wohnung oder Hauptwohnung in Bayern.', schon: 'Du brauchst keinen neuen Antrag. Der alte Antrag gilt auch für die folgenden Jahre. Hat sich etwas geändert, zum Beispiel Konto, Anschrift oder Pflegegrad, sag es dem Landesamt für Pflege sofort.', pflegegrad: 'Landespflegegeld gibt es ab Pflegegrad 2.' },
    gruende: { veraltet: 'Die Angaben sind aus einem früheren Monat. Bitte prüfe sie kurz.', sperre: 'So ist der Antrag im Moment nicht möglich.', widerspruch: function (k) { return (k.x || {}).id === 'schreibt' ? 'Das passt nicht zum Alter. Unter 18 unterschreiben Eltern oder Vormund, ab 18 die Person selbst, jemand mit Vollmacht oder die rechtliche Betreuung.' : 'Deine Anschrift liegt nicht in Bayern. Ändere die Postleitzahl oder die Antwort zur Meldung in Bayern.'; } }
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenLandespflegegeld;
