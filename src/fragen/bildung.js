// Fragen-Tabelle Bildung und Teilhabe: Texte und Speicherorte zu allem, was ButAntrag.fehlende() nennt. Auftrag David 25.12.2026. Test: test/test-fragen-bildung.js
// Auswahl und Art jeder Frage kommen aus ButAntrag.FRAGEN (nicht doppelt pflegen); hier stehen nur Wortlaut und Ablage. src/but-antrag.js und src/fragen/unterhaltsvorschuss.js müssen vorher geladen sein.
// Antworten: p.but = je Kind. Platzhalter: {k} = Rufname des Kindes (sonst „dein Kind“), {d} = nach „von“, „bei“, „mit“ (sonst „deinem Kind“). Zusätze (freiwillig, grund) wie in src/fragen/unterhaltsvorschuss.js.
var FragenBildung = (function () {
  'use strict';
  /* global ButAntrag, Akte, FragenUnterhaltsvorschuss, Gehoert */
  var node = typeof require === 'function', M = function () { return typeof ButAntrag !== 'undefined' ? ButAntrag : node ? require('../but-antrag.js') : null; }, A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('../akte.js') : null; };
  var GE = function () { return typeof Gehoert !== 'undefined' ? Gehoert : node ? require('../gehoert.js') : null; };
  var UV = typeof FragenUnterhaltsvorschuss !== 'undefined' ? FragenUnterhaltsvorschuss : node ? require('./unterhaltsvorschuss.js') : null;
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, ART = { jn: 'jn', w: 'wahl', l: 'mehr', t: 'text', da: 'datum', b: 'betrag' };
  function setze(t, k) { var n = k.p ? txt(k.p.vor) : ''; return String(t || '').replace(/\{k\}/g, n || 'dein Kind').replace(/\{d\}/g, n || 'deinem Kind').replace(/^d/, 'D'); }

  // ---------- Wortlaut: [Frage, Hilfe, Beschriftungen] ----------
  var BEZUG = { bewilligt: ['Ja', 'Es gibt einen Bescheid.'], beantragt: ['Beantragt', 'Der Bescheid fehlt noch.'], nein: ['Nein'] };
  var T = {
    folge: ['Hast du für {k} schon einmal Leistungen für Bildung und Teilhabe bekommen?', 'Dann ist es ein Folgeantrag.', { nein: 'Nein, das ist der erste Antrag', ja: 'Ja, das ist ein Folgeantrag' }],
    anschrift: ['Wohnt {k} woanders als du? Trage die Anschrift ein.'],
    sgb2: ['Bekommt {k} Bürgergeld oder Grundsicherungsgeld vom Jobcenter?', 'Schau, ob das Kind im Bescheid mit aufgeführt ist.', BEZUG], sgb12: ['Bekommt {k} Sozialhilfe oder Grundsicherung vom Sozialamt?', 'Schau, ob das Kind im Bescheid mit aufgeführt ist.', BEZUG], asylblg: ['Bekommt {k} Leistungen für Asylbewerber?', 'Schau, ob das Kind im Bescheid mit aufgeführt ist.', BEZUG],
    wohngeld: ['Bekommt ihr Wohngeld, und zählt {k} dabei mit?', 'Schau, ob das Kind im Bescheid mit aufgeführt ist.', BEZUG], kiz: ['Bekommst du für {k} Kinderzuschlag?', 'Kinderzuschlag kommt von der Familienkasse, zusätzlich zum Kindergeld.', BEZUG],
    bezugNr: ['Welche Nummer steht auf dem Bescheid der Stelle, bei der du den Antrag stellst?', 'Zum Beispiel Aktenzeichen, Wohngeldnummer oder BG-Nummer.'],
    leistungen: ['Wofür brauchst du Geld für {k}?', 'Du kannst mehreres ankreuzen.', { schulbedarf: ['Schulsachen', 'Fester Betrag für Ranzen, Stifte, Hefte'], ausflug: ['Ausflug für einen Tag'], fahrt: ['Klassenfahrt oder Kitafahrt über mehrere Tage'], weg: ['Fahrkarte für den Schulweg'], lernen: ['Nachhilfe'], mittag: ['Mittagessen in Schule, Kita, Hort oder Tagespflege'], teilhabe: ['Verein, Musik, Kultur oder Ferienfreizeit', '15 Euro im Monat, bis zum 18. Geburtstag'] }],
    einrichtung: ['Wohin geht {k} zurzeit?', 'Geht das Kind in die Schule und danach in den Hort, wähle die Schule.', { schule: 'In eine Schule', kita: 'In eine Kita', tagespflege: 'Zu einer Tagesmutter oder einem Tagesvater', hort: 'In einen Hort', keine: 'Nichts davon' }],
    einrName: ['Wie heißt die Schule, die Kita, der Hort oder die Tagespflege?', 'Trage den ganzen Namen ein.'], einrAnschrift: ['Welche Anschrift hat sie?', 'Straße, Hausnummer, Postleitzahl und Ort.'], klasse: ['In welche Klasse oder Gruppe geht {k}?'],
    schulart: ['Welche Art von Schule besucht {k}?', '', { allgemein: ['Allgemeinbildende Schule', 'Zum Beispiel Grundschule, Mittelschule, Realschule, Gymnasium'], beruf: ['Berufliche Schule', 'Zum Beispiel Berufsschule, Berufsfachschule'] }], verguetung: ['Bekommt {k} Geld für eine Ausbildung?', 'Gemeint ist die Ausbildungsvergütung vom Betrieb.'],
    ausflugWas: ['Wohin geht der Ausflug?'], ausflugAm: ['Wann ist der Ausflug?'], ausflugKosten: ['Wie viel kostet der Ausflug für {k}?', 'Ohne Taschengeld.'],
    fahrtWas: ['Wohin geht die Fahrt?'], fahrtVon: ['Wann beginnt die Fahrt?'], fahrtBis: ['Wann endet die Fahrt?'], fahrtKosten: ['Wie viel kostet die Fahrt für {k}?', 'Ohne Taschengeld.'],
    wegKosten: ['Wie viel kostet die Fahrkarte für {k} im Monat?'], wegZuschuss: ['Zahlt jemand anderes etwas zum Schulweg dazu?', 'Zum Beispiel die Schule oder der Landkreis.'], wegBetrag: ['Wie viel wird im Monat zum Schulweg dazugezahlt?'],
    lernFach: ['In welchen Fächern braucht {k} Nachhilfe?'], lernAnbieter: ['Wer gibt die Nachhilfe?', 'Nur, wenn du es schon weißt.'], lernUmfang: ['Wie viele Stunden Nachhilfe sind geplant?', 'Zum Beispiel „2 Stunden in der Woche“.'], lernJugendamt: ['Hilft das Jugendamt {k} schon beim Lernen, oder bezahlt es dafür etwas?'],
    mittagOrt: ['Wo isst {k} zu Mittag?', '', { schule: 'In der Schule', kita: 'In der Kita', tagespflege: 'In der Tagespflege', hort: 'Im Hort' }], mittagAb: ['Ab wann isst {k} dort zu Mittag?', 'Das Datum darf auch in der Zukunft liegen.'], mittagBis: ['Bis wann isst {k} dort zu Mittag?', 'Nur, wenn das Ende schon feststeht.'],
    mittagZuschuss: ['Zahlt jemand anderes etwas zum Mittagessen dazu?'], mittagBetrag: ['Wie viel wird im Monat zum Mittagessen dazugezahlt?'],
    teilhabeArt: ['Was möchte {k} machen?', 'Du kannst mehreres ankreuzen.', { verein: ['Sport, Spiel, Kultur und Geselligkeit', 'Zum Beispiel Mitglied in einem Verein'], unterricht: ['Kurs in Musik oder Kunst', 'Zum Beispiel Musikschule'], kultur: ['Kultur mit Anleitung', 'Zum Beispiel ein Museumsbesuch mit Führung'], freizeit: ['Freizeit mit einer Gruppe', 'Zum Beispiel ein Ferienlager'] }],
    teilhabeWas: ['Welchen Verein, Kurs oder welches Angebot möchte {k} besuchen?', 'Zum Beispiel „Fußball“ oder „Gitarre“.'], teilhabeAnbieter: ['Wie heißt der Verein oder Anbieter, und wo ist er?', 'Name und Anschrift.'], teilhabeAb: ['Ab wann macht {k} mit?'], teilhabeBis: ['Bis wann macht {k} mit?', 'Nur, wenn das Ende schon feststeht.'], teilhabeKosten: ['Wie viel kostet der Verein, der Kurs oder das Angebot für {k}?'], teilhabeTurnus: ['Wie oft musst du diesen Betrag zahlen?', '', { monat: 'Jeden Monat', quartal: 'Alle drei Monate', halbjahr: 'Jedes halbe Jahr', jahr: 'Einmal im Jahr', einmal: 'Nur einmal' }]
  };
  function ort(k) { return (k.p.but = k.p.but || {}); }
  function wahl(id, w) { return Object.keys(w).map(function (x) { var b = ((T[id] || [])[2] || {})[x] || w[x]; return Array.isArray(b) ? [x].concat(b) : [x, b]; }); }
  function tagPlus(tag, tage) { return new Date(Date.parse(tag + 'T00:00:00Z') + tage * 864e5).toISOString().slice(0, 10).split('-').reverse().join('.'); }
  var fragen = {}, freiwillig = {};
  M().FRAGEN.forEach(function (q) {
    var t = T[q.id], f = { art: ART[q.art], text: function (k) { return setze(t[0], k); }, hilfe: function (k) { return setze(t[1], k); }, lies: function (k) { return ort(k)[q.id]; }, setz: function (k, v) { var o = ort(k); o[q.id] = v; GE().neu(o, q.id); } };
    if (q.wahl) f.wahl = wahl(q.id, q.wahl); if (q.art === 'da') f.zufall = function (k, z) { return tagPlus(k.tag, z.zahl(-60, 200)); };
    if (q.frei) { f.frei = true; freiwillig[q.k] = Object.assign({ seite: q.gruppe, bereich: '', id: q.id }, f); } fragen[q.id] = f;
  });
  // Ende nie vor dem Anfang (nur für den Test); im Betrieb fragt der Rechenteil bei vertauschten Tagen noch einmal
  [['fahrtBis', 'fahrtVon'], ['mittagBis', 'mittagAb'], ['teilhabeBis', 'teilhabeAb']].forEach(function (x) { var q = fragen[x[0]]; q.zufall = function (k, z) { var g = A().datum(ort(k)[x[1]]); return tagPlus(g ? g.split('.').reverse().join('-') : k.tag, z.zahl(0, 100)); }; q.grund = 'Das Ende liegt vor dem Anfang. Bitte prüfe das Datum.'; });
  fragen.leistungen.zufall = function (k, z) { var l = fragen.leistungen.wahl.map(function (x) { return x[0]; }), v = [z.aus(l)]; if (z() < 0.5) v.push(z.aus(l)); return l.filter(function (x) { return v.indexOf(x) >= 0; }); };
  // Warum die Auswahl nicht zusammenpasst: der erste zutreffende Grund, immer nur „möglicherweise“
  fragen.leistungen.grund = function (k) {
    var v = (k.p || {}).but || {}, l = Array.isArray(v.leistungen) ? v.leistungen : [], alt = k.p ? A().alter(k.p.geb, k.tag) : null, hat = function (re) { return l.some(function (x) { return re.test(x); }); };
    if (v.einrichtung && v.einrichtung !== 'schule' && hat(/^(schulbedarf|weg|lernen)$/)) return 'Schulsachen, Schulweg und Nachhilfe sind für Kinder in der Schule gedacht. Bitte prüfe die Auswahl.';
    if (alt !== null && alt >= 18 && hat(/^teilhabe$/)) return 'Geld für Verein, Musik und Freizeit gibt es möglicherweise nur bis zum 18. Geburtstag. Bitte prüfe die Auswahl.';
    return 'Mit Ausbildungsvergütung oder ab 25 Jahren gibt es Geld für Schulsachen, Fahrten, Schulweg und Nachhilfe möglicherweise nicht. Bitte prüfe die Auswahl.';
  };
  fragen.einrichtung.grund = 'Ausflüge, Fahrten und Mittagessen gibt es nur über Schule, Kita, Hort oder Tagespflege. Bitte prüfe die Antwort oder die Auswahl der Leistungen.';
  fragen.status = {
    art: 'wahl', text: function (k) { return k.p ? setze('Möchtest du für {k} Bildung und Teilhabe beantragen?', k) : 'Für welches Kind möchtest du Bildung und Teilhabe beantragen?'; }, hilfe: 'Das ist Geld für Schulsachen, Ausflüge, Nachhilfe, Mittagessen oder den Verein.',
    wahl: function (k) { return k.p ? [['beantragen', 'Ja'], ['nein', 'Nein']] : M().auswahl(k.a, k.tag).map(function (x) { return [String(x.i), txt(x.p.vor) || 'Kind ohne Namen']; }); },
    lies: function (k) { return k.p ? (k.p.but || {}).status : M().kinder(k.a).filter(function (x) { return (x.p.but || {}).status === 'beantragen'; }).map(function (x) { return String(x.i); })[0]; }, zurueckAnders: true, // ohne Person: die Antwort nennt das Kind
    setz: function (k, v) { var p = k.p || k.a.personen[+v]; if (!k.p && !v) return; (p.but = p.but || {}).status = k.p ? v : 'beantragen'; }, grund: function (k) { return k.p ? 'Ab 18 Jahren und ohne Schule, Kita, Hort oder Tagespflege kommt möglicherweise keine dieser Leistungen infrage. Stimmt das, wähle „Nein“.' : 'Bisher ist kein Kind für den Antrag ausgewählt.'; }
  };
  // Bewilligtes bei verschiedenen Stellen: Die Person wählt, SoLo nie
  var STELLE = { jobcenter: ['Beim Jobcenter', 'Für Bürgergeld oder Grundsicherungsgeld'], sozialamt: ['Beim Sozialamt', 'Für Sozialhilfe oder Grundsicherung'], asyl: ['Bei der Stelle, die die Leistungen für Asylbewerber zahlt'], kommune: ['Bei der Stadt, der Gemeinde oder dem Landkreis', 'Für Wohngeld oder Kinderzuschlag'] };
  fragen.stelleWahl = { art: 'wahl', text: function (k) { return setze('Wo möchtest du den Antrag für {k} stellen?', k); }, hilfe: 'Für die bewilligten Leistungen sind verschiedene Stellen zuständig. Frag im Zweifel dort nach.', wahl: function (k) { return M().stellen(ort(k)).map(function (x) { return [x].concat(STELLE[x]); }); }, lies: function (k) { return ort(k).stelleWahl; }, setz: function (k, v) { ort(k).stelleWahl = v; } };
  fragen.keinKind = { text: 'In deinem Haushalt ist kein Kind eingetragen, für das diese Leistungen infrage kommen.', hilfe: 'Fehlt ein Kind, oder stimmt ein Geburtsdatum nicht? Dann ändere es bei „Wer lebt bei dir?“.' }; // keine Antwort nötig: nur Erklärung
  // Offene Frage aus dem Unterhaltsvorschuss: solange sie offen ist, bleiben auch hier alle Ortsangaben leer
  fragen.geheim = UV.fragen.geheim;

  // ---------- „Stimmt das noch?“ ----------
  function zeigt(k) {
    var B = M(), a = JSON.parse(JSON.stringify(k.a)), aus = [], g = B.GRUPPEN, da = {}; (a.but = a.but || {}).stand = k.tag;
    B.kinder(a).forEach(function (x) {
      if ((x.p.but || {}).status !== 'beantragen') return; var n = txt(x.p.vor);
      B.datenblatt(a, null, k.tag, x.i).forEach(function (z) { if (!z.wert || /^(Antragstellende Person|Bitte beachten)$/.test(z.gruppe) || z.gruppe === g.butKonto || /^(Vorname|Familienname|Geburtsdatum)$/.test(z.name) || (z.name === 'Antrag geht an' && B.stellen(x.p.but).length < 2)) return; var l = (n ? n + ': ' : '') + z.name, s = l + '|' + z.wert; if (!da[s]) { da[s] = 1; aus.push([l, z.wert]); } });
    });
    return aus;
  }
  function aendern(k) {
    var B = M(), aus = []; B.kinder(k.a).forEach(function (y) { var b = y.p.but || {}, c = { a: k.a, p: y.p, b: b, ich: k.a.personen[0] || {} }; if (b.status !== 'beantragen') return;
      B.FRAGEN.forEach(function (q) { var v = b[q.id]; if (v == null || v === '' || (Array.isArray(v) && !v.length) || (q.wenn && !q.wenn(c))) return; aus.push({ id: q.id, seite: q.gruppe, person: y.i }); }); if (b.stelleWahl && B.stellen(b).length > 1) aus.push({ id: 'stelleWahl', seite: 'butBezug', person: y.i }); });
    return aus;
  }
  fragen.stand = { art: 'stand', text: 'Stimmen diese Angaben noch?', hilfe: 'Hat sich etwas geändert, ändere es zuerst.', ersteMalStill: true, zeigt: zeigt, lies: function (k) { return !!(k.a.but || {}).stand; }, setz: function (k) { M().bestaetige(k.a, k.tag); }, aendern: aendern };

  // ---------- Von Hand ----------
  var NAME = { tel: 'Deine Telefonnummer', str: 'Deine Straße und Hausnummer', ort: 'Deine Postleitzahl und dein Ort', name: 'Dein Name', iban: 'IBAN', kind: 'Name des Kindes', geb: 'Geburtsdatum des Kindes', kindAnschrift: 'Anschrift des Kindes', schule: 'Name und Anschrift der Schule', wegSchule: 'Name und Anschrift der Schule beim Schulweg', erst: 'Kreuz bei „Antrag“', folge: 'Kreuz bei „Folgeantrag“', wegZuschuss: 'Zuschuss zum Schulweg' };
  M().FRAGEN.forEach(function (q) { NAME[q.id] = NAME[q.id] || q.name; });
  var BEZUGNAME = { sgb2: 'Bürgergeld oder Grundsicherungsgeld (Jobcenter)', sgb12: 'Sozialhilfe oder Grundsicherung (Sozialamt)', asylblg: 'Leistungen für Asylbewerber', wohngeld: 'Wohngeld', kiz: 'Kinderzuschlag' };
  function heisst(k) { var s = txt(k), m = /^(bz|l|t|mittag|fahrt)_(\w+)$/.exec(s); if (NAME[s]) return NAME[s]; if (m && m[1] === 'bz') return 'Kreuz bei: ' + BEZUGNAME[m[2]]; if (m) { var q = { l: 'leistungen', t: 'teilhabeArt', mittag: 'mittagOrt', fahrt: 'einrichtung' }[m[1]], w = fragen[q].wahl.filter(function (x) { return x[0] === m[2]; })[0]; if (w) return 'Kreuz bei: ' + w[1]; } return 'Eine Angabe im Vordruck'; }
  var BEILAGE = { bescheid: 'Bescheid über die Leistung, die das Kind bekommt', schulbescheinigung: 'Schulbescheinigung', bestaetigungFahrt: 'Bestätigung der Schule oder Kita über Ausflug oder Fahrt mit den Kosten', fahrkosten: 'Nachweis über die Kosten der Fahrkarte', bestaetigungSchule: 'Bestätigung der Schule, dass Nachhilfe nötig ist', bestaetigungMittag: 'Bestätigung über das Mittagessen', nachweisTeilhabe: 'Nachweis vom Verein oder Anbieter mit den Kosten' };
  var HINWEIS = Object.assign({}, M().HINWEISE, { lernGesondert: 'Beim Jobcenter musst du die Nachhilfe (Lernförderung) extra beantragen.' }); // ohne Paragrafen
  var hand = {
    unterschrift: 'Datum und Unterschrift', bankname: 'Name der Bank', konto: 'Bankverbindung', stand: 'Bestätige zuerst in SoLo, dass deine Angaben noch stimmen. Bis dahin bleiben sie leer.', datenblatt: 'Lege das Datenblatt aus SoLo dazu.', beigefuegt: 'Kreuze bei „ist beigefügt“ an, welche Unterlagen du wirklich dazulegst.',
    stelle: function (r, k) { var i = (k || {}).i, p = i != null ? k.a.personen[i] : null, st = p ? M().stelle(p.but) : []; return st.length === 1 ? 'Name und Anschrift der Stelle. Zuständig ist möglicherweise: ' + M().STELLENTEXT[st[0]] : 'Name und Anschrift der Stelle, die für den Antrag zuständig ist'; },
    keinWohnsitz: 'Du hast zurzeit keine feste Wohnung. Kläre mit der Stelle, wie sie dich erreicht.', geheim: 'Euer Ort ist geheim: Die Angaben zu eurem Ort bleiben leer.', geheimOffen: 'Beantworte zuerst, ob euer Ort geheim bleiben muss. Bis dahin bleiben die Angaben zum Ort leer.',
    keinBezug: 'Diese Leistungen gibt es möglicherweise nur zusammen mit Bürgergeld, Sozialhilfe, Leistungen für Asylbewerber, Wohngeld oder Kinderzuschlag. Lass dich vorher beraten.', bescheidNachreichen: 'Reiche den Bescheid nach, sobald du ihn hast.', 'zu:einrichtung': 'Tagespflege: Der Vordruck hat dafür kein Kreuz. Schreibe es dazu.',
    geleert: 'In dieser Datei stand schon etwas. SoLo hat es entfernt. Prüfe diese Stelle.', druckPruefen: 'Prüfe im Ausdruck, ob alle Texte zu sehen sind.',
    'hinweis:': function (r) { return HINWEIS[r]; }, 'beilage:': function (r) { return BEILAGE[r]; }, 'offen:': function (r) { return heisst(r); }, 'geheimLeer:': function (r) { return heisst(r) + ' (bleibt leer, weil euer Ort geheim ist)'; }, 'zuLang:': function (r) { return heisst(r) + ' (zu lang für das Feld)'; }, 'feld:': function (r) { return heisst(r) + ' (dieser Vordruck hat dafür kein Feld)'; }
  };

  // „Etwas anderes oder nur anders geschrieben?“ (src/gehoert.js): eine Frage je Bezug, beide Schreibweisen stehen in der Hilfe
  function gleichFrage(id, text, ja, nein) {
    var bezug = function (k) { return M().bezuege(k.a).filter(function (r) { var x = k.x || {}; return r.id === id && r.person === (x.person == null ? undefined : x.person) && r.bereich === x.bereich && r.elternteil === x.elternteil; })[0]; };
    fragen[id] = { art: 'wahl', zurueckAnders: true, text: text, wahl: [['andere', ja, 'Dann fragt SoLo die Angaben dazu neu.'], ['gleich', nein]],
      hilfe: function (k) { var r = bezug(k), t = r ? 'Bisher: ' + (GE().bisher(r) || 'nicht mehr gespeichert') + '. Jetzt: ' + GE().txt(r.text.filter(Boolean).join(' ')) + '.' : ''; return t.length > 140 ? t.slice(0, 137) + '…' : t; },
      lies: function () { return undefined; }, setz: function (k, v) { var r = bezug(k); if (r && v) GE().antwort(r, v === 'andere'); } };
  }
  gleichFrage('gleich:schule', 'Hat das Kind die Schule, Kita oder andere Einrichtung gewechselt?', 'Ja, eine andere Einrichtung', 'Nein, der Name ist nur anders geschrieben');
  function lauf(a) {
    if (!Array.isArray(a.personen) || !a.personen.length) return; UV.lauf(a); // Zuordnung des anderen Elternteils in Ordnung bringen: davon hängt ab, ob der Ort geheim ist
    M().bezuege(a).forEach(GE().nachfuehren);
  }

  return {
    antrag: 'bildung', name: 'Bildung und Teilhabe', kurz: 'Geld für Schulsachen, Ausflüge, Nachhilfe, Mittagessen oder den Verein deines Kindes.', modul: M, laender: null,
    seiten: {
      butStart: { titel: 'Deine Angaben', hilfe: '' }, butKind: { titel: 'Zu diesem Kind', hilfe: '' }, uvgWohnen: UV.seiten.uvgWohnen, butBezug: { titel: 'Was das Kind schon bekommt', hilfe: 'Davon hängt ab, welche Stelle zuständig ist.' }, butLeistungen: { titel: 'Wofür du Geld brauchst', hilfe: '' }, butSchule: { titel: 'Schule oder Kita', hilfe: '' },
      butAusflug: { titel: 'Ausflug und Klassenfahrt', hilfe: '' }, butWeg: { titel: 'Schulweg', hilfe: '' }, butLernen: { titel: 'Nachhilfe', hilfe: '' }, butMittag: { titel: 'Mittagessen', hilfe: '' }, butTeilhabe: { titel: 'Sport, Musik und Freizeit', hilfe: '' }
    },
    fragen: fragen, freiwillig: freiwillig, hand: hand, gruende: { widerspruch: function (k) { var q = fragen[(k.x || {}).id] || {}, g = typeof q.grund === 'function' ? q.grund(k) : q.grund; return g || 'Das passt nicht zu einer anderen Antwort. Bitte prüfe es noch einmal.'; }, sperre: 'Bildung und Teilhabe gibt es möglicherweise nicht für erwachsene Kinder ohne Schule und ab 25 Jahren. Lass dich beraten, wenn du unsicher bist.', veraltet: 'Die Angaben sind aus einem früheren Monat. Bitte prüfe sie kurz.' },
    lauf: lauf
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenBildung;
