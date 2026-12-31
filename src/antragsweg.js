// Geführter Antragsweg (Entscheidung David 25.12.2026, Entwurf „Antrag fast von allein“): ein Thema je Seite, nur was fehlt, jedes Thema einmal für alle.
// „Auf wen trifft das zu?“ mit Namen zum Antippen; „Weiter, sonst trifft nichts zu“ ist die ausdrückliche Antwort „nein“ für alle nicht angetippten Namen.
// Inhalt und Regeln: src/akte.js. Formulare: src/pdf-ausfuellen.js. Kein eigener Speicher, kein Netz: alles kommt über ctx:
//   { akte, speichern(akte), privat, kopf (true: Zurück-Knopf und Schließen kommen von src/antragsweg-app.js), vordrucke(namen, weiter) (holt fehlende PDFs, ruft dann weiter()), speichernPrivat(privat oder null), tag: () => 'jjjj-mm-tt', vorgang: () => id, pdf: { lib, schrift, vordruck(name) → Promise<Bytes|null>, ausgeben(bytes, name) } }
var Antragsweg = (function () {
  'use strict';
  /* global FormularePaket, FragenHauptantrag, Akte, AkteAnlagen, PdfAusfuellen, FragenVerzeichnis, FragenBekannt, BelegeSeite, PersonenStand, LeistungenBekannt */
  var node = typeof module !== 'undefined' && typeof require === 'function';
  var A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var P = function () { return typeof PdfAusfuellen !== 'undefined' ? PdfAusfuellen : node ? require('./pdf-ausfuellen.js') : null; };
  var BS = function () { return typeof BelegeSeite !== 'undefined' ? BelegeSeite : node ? require('./belege-seite.js') : null; };
  var c = null, box = null, einstieg = '', seite = '', lauf = 0, privat = null; // privat: Konto, Nummern, Geschlecht – eigener Speicherplatz (ctx.privat, ctx.speichernPrivat), nie in akte

  // ---------- Texte (Deutsch; Übersetzung folgt mit der Einbindung in die App) ----------
  var SEITEN = [
    ['haushalt', 'Wer gehört zum Haushalt?'], ['adresse', 'Wo wohnst du?'], ['herkunft', 'Geburtsort und Staatsangehörigkeit'], ['familie', 'Familienstand'],
    ['aufenthalt', 'Aufenthalt'], ['lage', 'Auf wen trifft das zu?'], ['gesundheit', 'Gesundheit: Auf wen trifft das zu?'], ['kasse', 'Krankenkasse'], ['arbeit', 'Arbeit'],
    ['einnahmen', 'Wer bekommt dieses Geld?'], ['frueher', 'Die letzten Jahre: Auf wen trifft das zu?'], ['wohnen', 'Wohnung und Kosten'], ['vermoegen', 'Was besitzt ihr zusammen?'], ['beginn', 'Ab wann?']
  ];
  var FRAGE = {
    keinWohnsitz: ['Hat keinen festen Wohnsitz'], betreuer: ['Hat eine rechtliche Betreuung, eine Bevollmächtigte oder einen Vormund'],
    aufenthalt: ['Hat einen gültigen Aufenthaltstitel'], asylblg: ['Bekommt Leistungen nach dem Asylbewerberleistungsgesetz'], kostenzusage: ['Jemand hat der Behörde zugesagt, alle Kosten zu zahlen', 'Verpflichtungserklärung'],
    erwerbsfaehig: ['Kann wegen der Gesundheit weniger als 3 Stunden am Tag arbeiten'], alleinerziehend: ['Ist alleinerziehend'], schwanger: ['Ist schwanger'],
    wechselmodell: ['Lebt regelmäßig abwechselnd auch beim anderen Elternteil'], elternteilAussen: ['Ein Elternteil lebt nicht im Haushalt'], schueler: ['Geht zur Schule, studiert oder macht eine Ausbildung'],
    andereLeistung: ['Hat andere Leistungen beantragt oder will sie beantragen', 'Zum Beispiel Wohngeld, Kindergeld, Rente'],
    ernaehrung: ['Braucht aus medizinischen Gründen teureres Essen'], behinderung: ['Hat eine Behinderung'], teilhabe: ['Bekommt Leistungen zur Teilhabe am Arbeitsleben oder Eingliederungshilfe'],
    merkzeichenG: ['Hat das Merkzeichen G im Schwerbehindertenausweis'], besondererBedarf: ['Hat besondere Kosten, die sich nicht vermeiden lassen', 'Zum Beispiel Fahrten zu einem Kind, das woanders lebt'], einrichtung: ['Ist oder kommt bald in ein Krankenhaus, Heim oder eine andere Einrichtung'],
    unfall: ['Wurde schon einmal durch andere verletzt', 'Zum Beispiel bei einem Verkehrs- oder Arbeitsunfall'],
    bezug3Jahre: ['Hat in den letzten 3 Jahren Bürgergeld, Grundsicherungsgeld oder Sozialhilfe beantragt oder bekommen'], angestellt5Jahre: ['War in den letzten 5 Jahren angestellt', 'Auch, wer es jetzt noch ist'],
    lohnOffen: ['Bekommt von einem Arbeitgeber noch Lohn, der nicht gezahlt wurde'], selbst5Jahre: ['War in den letzten 5 Jahren selbständig'],
    ersatzleistung5Jahre: ['Hat in den letzten 5 Jahren Krankengeld, Arbeitslosengeld, Übergangsgeld oder Elterngeld bekommen'], dienst5Jahre: ['Hat in den letzten 5 Jahren Wehrdienst oder einen Freiwilligendienst gemacht'],
    pflege5Jahre: ['Hat in den letzten 5 Jahren Angehörige gepflegt'], anspruchDritte: ['Hat Ansprüche gegen andere', 'Zum Beispiel Schadensersatz oder ein Erbe'],
    gesetzlich: ['Ist oder war zuletzt gesetzlich versichert', 'Familienversichert oder pflichtversichert'], nichtPflicht: ['Ist privat, freiwillig gesetzlich oder gar nicht versichert'],
    selbstJetzt: ['Ist selbständig'], ehrenamt: ['Bekommt Geld für ein Ehrenamt'], fahrtkosten: ['Hat Kosten für den Weg zur Arbeit'], arbeitsausgaben: ['Hat andere Kosten für die Arbeit, die der Arbeitgeber nicht zahlt', 'Zum Beispiel Arbeitskleidung'],
    zweiteStelle: ['Hat noch eine zweite Stelle'], kindAussen: ['Hat ein Kind unter 18, das woanders wohnt'], zahltUnterhalt: ['Zahlt Unterhalt'],
    eigenheim: ['Haus oder Wohnung, in der ihr selbst wohnt'], weitereImmobilie: ['Weitere Häuser oder Wohnungen'], grundstueck: ['Unbebautes Grundstück'], auto: ['Auto, Motorrad oder Wohnmobil'],
    schenkung10Jahre: ['In den letzten 10 Jahren etwas verschenkt oder übertragen', 'Geld oder Wertvolles'], bargeld: ['Bargeld'], konto: ['Konto', 'Auch Kreditkarte, PayPal oder Online-Konto'], sparen: ['Sparbuch, Sparkonto oder Tagesgeld'],
    wertpapiere: ['Aktien, Fonds oder Sparbriefe'], bausparen: ['Bausparvertrag'], altersvorsorge: ['Altersvorsorge', 'Zum Beispiel Riester-Rente'], versicherung: ['Versicherung, die später Geld auszahlt', 'Zum Beispiel Sterbegeldversicherung'],
    sonstigesVermoegen: ['Anderes Wertvolles', 'Zum Beispiel Schmuck, Gold, Kryptowährung'], selbstImHaushalt: ['Jemand ist oder war selbständig']
  };
  // Umgekehrt gefragt: angetippt = „nein“ im Vordruck. So heißt Vergessen nie „kann nicht arbeiten“ (HA Nr. 34, WEP Nr. 25)
  var UMGEKEHRT = { erwerbsfaehig: true };
  // Ein falsches „nein“ hätte schwere Folgen: je Person Ja oder Nein, nie über „Weiter, sonst trifft nichts zu“ (Prüfer-Fund E2, 25.12.2026)
  var AUSDRUECKLICH = { aufenthalt: 'Hat einen gültigen Aufenthaltstitel?' };
  var EIN = { Kindergeld: 'Kindergeld', Unterhalt: 'Unterhalt', Unterhaltsvorschuss: 'Unterhaltsvorschuss', Wohngeld: 'Wohngeld', Kinderzuschlag: 'Kinderzuschlag', Arbeitslosengeld: 'Arbeitslosengeld', Renten: 'Rente', Elterngeld: 'Elterngeld',
    Krankengeld: 'Krankengeld', BAfoeG: 'BAföG', BAB: 'Berufsausbildungsbeihilfe', Ausbildungsgeld: 'Ausbildungsgeld', Kurzarbeitergeld: 'Kurzarbeitergeld', 'Übergangsgeld': 'Übergangsgeld', Insolvenzgeld: 'Insolvenzgeld', Sozialhilfe: 'Sozialhilfe',
    Vermietung: 'Geld aus Vermietung', Sachbezuege: 'Kostenloses Essen oder andere Sachleistungen vom Arbeitgeber', Digital: 'Geld aus Online-Plattformen', Sonstige: 'Anderes Geld (Trinkgeld, Pflegegeld, Zinsen, Geschenke)' };
  var EIN_OFT = 8; // die ersten stehen offen, der Rest zum Aufklappen
  var FAMTEXT = { ledig: 'ledig', verheiratet: 'verheiratet', verwitwet: 'verwitwet', eingetragen: 'eingetragene Lebenspartnerschaft', getrennt: 'dauernd getrennt lebend', geschieden: 'geschieden', aufgehoben: 'Lebenspartnerschaft aufgehoben' };
  var ROLLE = { partner: 'Partnerin oder Partner', kind: 'Kind', andere: 'Andere Person' }, BEZ = { leiblich: 'Mein leibliches oder adoptiertes Kind', partnerkind: 'Kind meiner Partnerin oder meines Partners', geschwister: 'Mein Geschwister- oder Geschwisterkind', sonstig: 'Anderes' };
  var FELD = { vor: 'Vorname', nach: 'Nachname', geb: 'Geburtsdatum', str: 'Straße', nr: 'Hausnummer', plz: 'Postleitzahl', ort: 'Ort', tel: 'Telefon (freiwillig)', geburtsort: 'Geburtsort', geburtsland: 'Geburtsland', staat: 'Staatsangehörigkeit',
    kasse: 'Name der Krankenkasse', ag: 'Arbeitgeber', agStr: 'Straße', agNr: 'Hausnummer', agPlz: 'Postleitzahl', agOrt: 'Ort', getrenntSeit: 'Seit wann?', grundmiete: 'Grundmiete ohne Nebenkosten und Heizung', nebenkosten: 'Nebenkosten ohne Heizung',
    heizkosten: 'Heizkosten', pauschalmiete: 'Miete mit allen Kosten', sonstigerBetrag: 'Sonstige Wohnkosten', personenWohnung: 'Wie viele Personen wohnen in der Wohnung?', beginnAb: 'Ab welchem Tag?', flaeche: 'Größe der Wohnung in Quadratmetern (wenn du sie weißt)', geburtsname: 'Geburtsname, wenn er anders ist als der Nachname' };
  var HEIZT = { gas: 'Gas', fern: 'Fernwärme', oel: 'Öl', strom: 'Strom', wp: 'Wärmepumpe', holz: 'Holz', kohle: 'Kohle', sonst: 'Etwas anderes' };
  var FORMULAR = { HA: 'Hauptantrag', WEP: 'Anlage für', KI: 'Anlage Kind', KDU: 'Anlage Miete und Heizung', EK: 'Anlage Einkommen', VM: 'Anlage Vermögen' };
  var ZUSATZ = { VE: 'Anlage VE: zusammen wohnen ohne Ehe', UH1: 'Anlage UH1: Unterhalt nach Trennung', UH2: 'Anlage UH2: Unterhalt bei Schwangerschaft', UH3: 'Anlage UH3: Elternteil außerhalb des Haushalts', SV: 'Anlage SV: Versicherung', EKS: 'Anlage EKS: Selbständige',
    MEB: 'Anlage MEB: teureres Essen aus medizinischen Gründen', BB: 'Anlage BB: besonderer Bedarf', UF: 'Anlage UF: Unfall', HG: 'Anlage HG: Verwandte im Haushalt', '?': 'Frag das Jobcenter, welche Anlage nötig ist' };
  var HAND = { wohnungAlt: 'Alles zur Wohnung: Die Angaben sind noch nicht für die neue Anschrift bestätigt', konto: 'Kontoverbindung', nummern: 'Rentenversicherungsnummer und Steuer-ID', geschlecht: 'Geschlecht', postfach: 'Postfach, wenn deine Post dorthin kommen soll', kontoGrund: 'Nur ohne Konto: warum du kein Konto eröffnen kannst', auslaenderNummern: 'Falls vorhanden: Nummer im Ausländerzentralregister (AZR-Nummer) und persönliche Nummer aus dem Herkunftsland', mitbewohner: 'Mit wem du sonst noch zusammenwohnst', kindRest: 'Schulbedarf, Einnahmen und eine Schwangerschaft des Kindes', geburtsname: 'Früherer Name, falls es einen gibt', wohnhaftBei: 'Bei wem du gerade wohnst', einreise: 'Datum der Einreise nach Deutschland, falls vorher im Ausland gelebt',
    kindergeld: 'Ob jemand Kindergeld bekommt', lebensunterhalt: 'Wovon du in den letzten 5 Jahren gelebt hast', ausbildungsfoerderung: 'Ob BAföG oder Ähnliches für ein Kind vom Elterneinkommen abhängt', flaeche: 'Größe und Räume der Wohnung', raeume: 'Baujahr, Zahl der Räume und welche Flächen ihr selbst nutzt', heizartRest: 'Art der Heizung, wer den Brennstoff kauft und womit gekocht wird',
    heizart: 'Womit geheizt und gekocht wird', eigentum: 'Kosten des Eigenheims', warmwasserBrennstoff: 'Womit das Wasser warm wird', direktzahlung: 'Ob die Miete direkt an den Vermieter gehen soll', vermieter: 'Name und Anschrift des Vermieters', vermieterIban: 'IBAN des Vermieters (steht oft im Mietvertrag)', kontonummern: 'Kontonummern zu den Konten und Verträgen', versicherungen: 'Beiträge zu Versicherungen', mehrAutos: 'Weitere Fahrzeuge',
    unterschrift: 'Datum und Unterschrift', 'zu:konto': 'Konten mit Kontostand', 'zu:auto': 'Baujahr und Kilometerstand', 'zu:zweiteStelle': 'Zweiter Arbeitgeber', 'zu:fahrtkosten': 'Weg zur Arbeit', 'zu:sonstigeEinnahmen': 'Welches andere Geld' };

  // ---------- Bausteine ----------
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  var nr = 0;
  function rufname(i) { var p = c.akte.personen[i]; return String(p.vor || '').trim() || (i ? 'Person ' + (i + 1) : 'Du'); }
  function sichern() { if (seite === 'wohnen') A().wohnungMerken(c.akte); if (c.speichern) c.speichern(c.akte); }
  function feld(o, id, text, art) {
    var w = el('div', 'aw-feld' + (/^(nr|agNr|plz|agPlz)$/.test(id) ? ' kurz' : '')), l = el('label', '', text || FELD[id]), n = el('input'); n.id = 'aw' + (++nr); l.htmlFor = n.id; n.type = 'text'; n.setAttribute('autocomplete', 'off'); n.setAttribute('data-aw', id);
    if (art === 'datum') n.placeholder = 'TT.MM.JJJJ'; if (art === 'datum' || art === 'zahl') n.setAttribute('inputmode', art === 'zahl' ? 'numeric' : 'text'); if (art === 'betrag') n.setAttribute('inputmode', 'decimal');
    n.value = o[id] || ''; n.addEventListener('input', function () { o[id] = n.value; w.classList.remove('fehlt'); n.removeAttribute('aria-invalid'); sichern(); });
    w.appendChild(l); if (art === 'betrag') { var z = el('div', 'aw-euro'); z.appendChild(n); z.appendChild(el('span', '', '€ im Monat')); w.appendChild(z); } else w.appendChild(n);
    return w;
  }
  // „Schon angegeben“ (src/fragen-bekannt.js): Ein Wert steht im leeren Feld und gilt mit „Weiter“, alles andere übernimmt nur der Knopf. Wer das Feld ändert oder leert, sieht denselben Vorschlag nicht wieder, auch nicht auf der nächsten Seite oder nach dem Öffnen (a.vorschlagWeg)
  var vorbelegt = {};
  function LB() { return typeof LeistungenBekannt !== 'undefined' ? LeistungenBekannt : require('./leistungen-bekannt.js'); }
  function FB() { return typeof FragenBekannt !== 'undefined' ? FragenBekannt : node ? require('./fragen-bekannt.js') : null; }
  function bekannt(id, i) { var a = c.akte; return FB() ? FB().vorschlaege({ a: a, privat: privat, tag: tag(), land: '', i: i == null ? null : i, p: i == null ? null : a.personen[i], x: {} }, '*', id) : []; }
  function wegKey(id, i) { return '*:' + id + ':' + (i == null ? '' : c.akte.personen[i].id); }
  function schonDa(id, i, o) { var v = (o || c.akte)[id], l; if (v != null && String(v).trim() && !(Array.isArray(v) && !v.length)) return []; l = bekannt(id, i); return l.length && FB().istWeg(c.akte, wegKey(id, i), l) ? [] : l; }
  function schonDaBauen(l, zu, knoepfe) {
    var b = el('div', 'aw-bekannt'), r = el('div', 'aw-reihe'); b.appendChild(el('p', 'aw-klein', (zu ? zu + ': ' : '') + 'Schon angegeben bei „' + l.map(function (y) { return y.aus; }).filter(function (y, n, z) { return z.indexOf(y) === n; }).join(', ') + '“. Stimmt das noch?')); l.forEach(function (y) { if (y.fehlt) b.appendChild(el('p', 'aw-klein', 'Nicht vollständig: Angaben von ' + y.fehlt + ' fehlen noch.')); });
    knoepfe.forEach(function (y) { r.appendChild(knopf('aw-chip', 'Übernehmen: ' + y[0], function () { y[1](); sichern(); zeichnen('h'); })); }); if (knoepfe.length) b.appendChild(r); return b;
  }
  // bei: Objekt, in dem der Wert steht (sonst Akte oder Person); name und text: Schlüssel und Beschriftung dort
  function feldBekannt(k, id, art, i, bei, name, text) {
    if (i === undefined) i = null; name = name || id; var a = bei || (i == null ? c.akte : c.akte.personen[i]), key = id + ':' + i, alt = {}; alt[id] = a[name]; var l = schonDa(id, i, alt), w = feld(a, name, text, art), n = w.querySelector('input'), eins = l.length === 1 && !l[0].teile; k.appendChild(w);
    n.addEventListener('input', function () { delete vorbelegt[key]; var jetzt = bekannt(id, i); if (jetzt.length) { FB().merkeWeg(c.akte, wegKey(id, i), jetzt); sichern(); } });
    if (!l.length) { andersKarte(k, id, i, a, name, art); return; }
    if (eins) { n.value = l[0].wert; vorbelegt[key] = { o: a, id: name, wert: l[0].wert }; }
    w.insertBefore(schonDaBauen(l, '', eins ? [] : l.map(function (y) { return [y.wert + ' €' + (y.teile ? ' (' + y.teile + ')' : ''), function () { a[name] = y.wert; }]; })), w.firstChild.nextSibling);
  }
  // Eigene Angabe da, in einem anderen Antrag steht (inzwischen) etwas anderes, zum Beispiel eine neue Miete: zeigen, die Person entscheidet
  function andersKarte(k, id, i, o, name, art) {
    var l = FB() ? FB().anders(c.akte, wegKey(id, i), o[name], bekannt(id, i)) : []; if (!l.length) return; var b = el('div', 'aw-bekannt'), r = el('div', 'aw-reihe'), eh = art === 'betrag' ? ' €' : ''; b.setAttribute('data-aw-anders', id);
    b.appendChild(el('p', 'aw-klein', 'Bei „' + l.map(function (y) { return y.aus; }).filter(function (y, n, z) { return z.indexOf(y) === n; }).join(', ') + '“ steht etwas anderes. Welche Angabe stimmt?'));
    l.forEach(function (y) { r.appendChild(knopf('aw-chip', 'Übernehmen: ' + y.wert + eh + (y.teile ? ' (' + y.teile + ')' : ''), function () { o[name] = y.wert; sichern(); zeichnen('h'); })); });
    r.appendChild(knopf('aw-chip', 'Meine Angabe hier stimmt', function () { FB().merkeWeg(c.akte, wegKey(id, i), l); sichern(); zeichnen('h'); })); b.appendChild(r); k.appendChild(b);
  }
  // Vorangetippt, weil es in einem anderen Antrag steht: dazuschreiben, bei wem und woher
  function herkunft(w, id, liste) {
    var je = {}; liste.forEach(function (i) { A().vonAntrag(c.akte, id, i, tag()).forEach(function (x) { (je[x] = je[x] || []).push(i < 0 ? '' : rufname(i)); }); });
    Object.keys(je).forEach(function (x) { var wer = je[x].filter(Boolean).join(', '), p = el('p', 'aw-klein aw-bekannt', (wer && c.akte.personen.length > 1 ? wer + ': ' : '') + 'Schon angegeben bei „' + (FB() ? FB().name(x) : x) + '“. Stimmt das noch?'); p.setAttribute('data-aw-herkunft', id); w.appendChild(p); });
  }
  // Mehreres antippen: liste [[Wert, Text]], gespeichert als Liste
  function mehrere(frage, liste, l, setz, id) {
    var w = el('fieldset', 'aw-wer'), r = el('div', 'aw-reihe'); w.setAttribute('data-aw-mehr', id); w.appendChild(el('legend', '', frage)); liste.forEach(function (x) { var an = l.indexOf(x[0]) >= 0, b = knopf('aw-chip', x[1], function () { setz(an ? l.filter(function (y) { return y !== x[0]; }) : l.filter(function (y) { return y !== 'Keine'; }).concat(x[0])); sichern(); zeichnen(b.getAttribute('data-aw-id')); }); b.setAttribute('aria-pressed', String(an)); b.setAttribute('data-aw-id', id + ':' + x[0]); r.appendChild(b); }); w.appendChild(r); return w;
  }
  // Weg zur Arbeit (Anlage EK Nr. 25 bis 32)
  var FAHRT = [['kfz', 'Mit dem Auto oder Motorrad'], ['oeffis', 'Mit Bus oder Bahn'], ['sonst', 'Anders, zum Beispiel mit dem Fahrrad']], VERS = [['kfz', 'Haftpflicht für ein Auto oder Motorrad'], ['altersvorsorge', 'Geförderte Altersvorsorge, zum Beispiel Riester-Rente'], ['kinder', 'Private Versicherung für Kinder unter 18'], ['gesetzlich', 'Versicherung, die für den Beruf vorgeschrieben ist']];
  function namen(liste, l) { return l.map(function (z) { return liste.filter(function (q) { return q[0] === z; })[0][1]; }).join(', '); }
  // Die Antwort gilt überall: Arbeitsweg, Besitz, Konto und Nummern und die Fragen der anderen Anträge
  function menschAntwort(p, gleich, frage) { var S1 = typeof PersonenStand !== 'undefined' ? PersonenStand : typeof require === 'function' ? require('./personen-stand.js') : null; if (S1 && p.id) S1.entscheide(c.akte, p.id, gleich, null, frage); else if (gleich) A().menschGleich(p, frage); else A().menschNeu(c.akte, p); p.ekFuer = A().wer(p); }
  // Name und Geburtsdatum passen nicht mehr sicher zu dem Menschen, für den Arbeitsweg und Versicherungen eingetragen sind: fragen, nichts still löschen
  function ekFrage(b, i) {
    var p = c.akte.personen[i], k = karte(i, 'Weg zur Arbeit und Versicherungen von ' + rufname(i)); k.setAttribute('data-aw-ek', i); k.appendChild(el('p', '', 'Diese Angaben hast du eingetragen, als hier ein anderer Name oder ein anderes Geburtsdatum stand. Geht es um dieselbe Person?'));
    var r = el('div', 'aw-reihe'); [['Ja, dieselbe Person', true], ['Nein, eine andere Person', false]].forEach(function (x) { r.appendChild(knopf('aw-chip', x[0], function () { menschAntwort(p, x[1], p.ekFuer); sichern(); zeichnen('h'); })); }); k.appendChild(r); b.appendChild(k);
  }
  // Anderer Vorname auf derselben Karte: dieselbe Frage wie in allen Anträgen (PersonenStand.frage). Die Antwort gilt überall
  function PS() { return typeof PersonenStand !== 'undefined' ? PersonenStand : typeof require === 'function' ? require('./personen-stand.js') : null; }
  function AN() { return typeof AkteAnlagen !== 'undefined' ? AkteAnlagen : typeof require === 'function' ? require('./akte-anlagen.js') : null; }
  function wechselFrage(k, i) {
    var schon = !!PS() && PS().entschieden(c.akte, c.akte.personen[i].id); if (!PS() || !AN() || (!schon && !AN().hauptOffene(c.akte).some(function (x) { return x.person === i; }))) return; var q = PS().frage(), kk = { a: c.akte, p: c.akte.personen[i], i: i, x: { person: i } }, w = el('fieldset', 'aw-wer'), r = el('div', 'aw-reihe');
    w.setAttribute('data-aw-frage', 'personGewechselt'); w.appendChild(el('legend', '', q.text(kk))); if (q.hilfe(kk)) w.appendChild(el('p', 'aw-klein', q.hilfe(kk)));
    q.wahl(kk).forEach(function (x) { var an = knopf('aw-chip', x[1], function () { q.setz(kk, x[0]); kk.p = c.akte.personen[i]; kk.p.ekFuer = A().wer(kk.p); sichern(); zeichnen('h'); }); an.setAttribute('aria-pressed', String(schon && x[0] === 'ja')); r.appendChild(an); }); w.appendChild(r); k.appendChild(w);
  }
  function fahrtKarte(b, i) {
    var p = c.akte.personen[i], f = p.fahrt = p.fahrt || {}, k; p.ekFuer = p.ekFuer || A().wer(p); k = karte(i, 'Weg zur Arbeit von ' + rufname(i));
    k.appendChild(wahl(f, 'wo', 'Wo wird gearbeitet?', ['gleich', 'anders'], { gleich: 'An der Anschrift des Arbeitgebers', anders: 'An einem anderen Ort' }, i)); if (f.wo === 'anders') ['str', 'nr', 'plz', 'ort'].forEach(function (x) { k.appendChild(feld(f, x)); });
    feldBekannt(k, 'fahrtKm', 'zahl', i, f, 'km', 'Kilometer zur Arbeit, nur der Hinweg'); feldBekannt(k, 'fahrtTage', 'zahl', i, f, 'tage', 'An wie vielen Tagen in der Woche?');
    var l = Array.isArray(f.wie) ? f.wie : [], da = l.length ? [] : schonDa('fahrtWie', i, {}); if (da.length) k.appendChild(schonDaBauen(da, '', da.map(function (y) { return [namen(FAHRT, y.wert), function () { f.wie = y.wert.slice(); }]; })));
    k.appendChild(mehrere('Wie ist der Weg zur Arbeit?', FAHRT, l, function (n) { f.wie = n; }, 'fahrtWie:' + i)); if (l.indexOf('sonst') >= 0) k.appendChild(feld(f, 'sonst', 'Womit?')); k.appendChild(wahl(f, 'zuschuss', 'Zahlt jemand etwas zu den Fahrtkosten dazu?', ['nein', 'ja'], { nein: 'Nein', ja: 'Ja' }, i)); b.appendChild(k);
  }
  function versicherungen(b, i) {
    var p = c.akte.personen[i], l = Array.isArray(p.versicherungen) ? p.versicherungen : [], da = l.length ? [] : schonDa('versicherungen', i, {}), k = el('div', 'aw-karte'); if (da.length) k.appendChild(schonDaBauen(da, '', da.map(function (y) { return [namen(VERS, y.wert), function () { p.versicherungen = y.wert.slice(); }]; })));
    k.appendChild(mehrere(i ? 'Welche dieser Versicherungen zahlt ' + rufname(i) + '?' : 'Welche dieser Versicherungen zahlst du?', VERS, l, function (n) { p.versicherungen = n; }, 'versicherungen:' + i)); b.appendChild(k);
  }
  // Besitz mit Einzelheiten (Anlage VM): Titel der Karte, Frage nach der Bezeichnung, Betrag, Knopf für mehr
  var BESITZ = { bargeld: ['Bargeld', '', 'Betrag in Euro', '+ Bargeld einer weiteren Person'], konto: ['Konto', 'Welches Konto? Zum Beispiel Girokonto bei der Sparkasse', 'Kontostand in Euro', '+ Weiteres Konto'], sparen: ['Erspartes', 'Welches Konto? Zum Beispiel Sparbuch bei der Volksbank', 'Kontostand in Euro', '+ Weiteres Sparkonto'],
    wertpapiere: ['Wertpapiere', 'Was genau? Zum Beispiel Depot bei der Hausbank', 'Wert in Euro', '+ Weitere Wertpapiere'], bausparen: ['Bausparvertrag', 'Bei welcher Bausparkasse?', 'Guthaben in Euro', '+ Weiterer Bausparvertrag'], altersvorsorge: ['Altersvorsorge', 'Was genau? Zum Beispiel Riester-Rente', 'Wert in Euro', '+ Weitere Altersvorsorge'],
    versicherung: ['Versicherung', 'Welche Versicherung? Zum Beispiel Sterbegeldversicherung', 'Wert in Euro', '+ Weitere Versicherung'], sonstigesVermoegen: ['Anderes Wertvolles', 'Was genau? Zum Beispiel Goldschmuck', 'Wert in Euro', '+ Weiteres'] };
  // Bekanntes Geld aus anderen Anträgen, das hier bei der Person nicht angetippt ist
  function geldFehlt(i) { var hat = c.akte.personen[i].einnahmen || []; return bekannt('einnahmen', i).map(function (y) { return Object.assign({}, y, { wert: y.wert.filter(function (z) { return hat.indexOf(z) < 0; }) }); }).filter(function (y) { return y.wert.length; }); }
  function namenGeld(l) { return l.map(function (z) { return EIN[z]; }).join(', '); }
  function inBG() { return blaetter().map(function (x, i) { return x || x === null ? i : -1; }).filter(function (i) { return i >= 0; }); }
  function gehoert(z, i) { z.wem = c.akte.personen[i].id; z.fuer = A().wer(c.akte.personen[i]); }
  function besitzNeu() { var l = inBG(), z = {}; if (l.length === 1) gehoert(z, l[0]); return z; }
  function besitzText(z, mitName) { var y = A().besitzZeilen({ personen: c.akte.personen, besitz: { konto: [z] } }, 'konto', tag())[0]; return [mitName ? y.name : '', y.art, y.wert ? y.wert + ' €' : ''].filter(Boolean).join(', '); }
  function besitzKarten(b, art) {
    var B = BESITZ[art], a = c.akte, alle = a.besitz = a.besitz || {}, l = alle[art] = Array.isArray(alle[art]) ? alle[art] : [], leute = inBG(), viele = leute.length > 1, da = l.some(function (z) { return z.art || z.wert; }) ? [] : schonDa('besitz:' + art, null, {});
    if (!l.length) l.push(besitzNeu()); if (da.length) b.appendChild(schonDaBauen(da, B[0], da.map(function (y) { return [y.wert.map(function (z) { return besitzText(z, viele); }).join('; '), function () { alle[art] = y.wert; }]; })));
    var stand = A().besitzZeilen(a, art, tag()), texte = {}; leute.forEach(function (i) { texte[a.personen[i].id] = rufname(i); });
    l.forEach(function (z, n) {
      var k = karte(0, B[0] + (l.length > 1 ? ' ' + (n + 1) : '')); k.setAttribute('data-aw-besitz', art); if (viele || !stand[n].p) k.appendChild(wahl({ wem: stand[n].p ? z.wem : '' }, 'wem', 'Wem gehört es?', Object.keys(texte), texte, art + n, function (id) { gehoert(z, a.personen.map(function (p) { return p.id; }).indexOf(id)); }));
      if (B[1]) { var af = feld(z, 'art', B[1]); af.querySelector('input').maxLength = 36; k.appendChild(af); } k.appendChild(feld(z, 'wert', B[2])); if (l.length > 1) k.appendChild(knopf('aw-link', 'Entfernen', function () { l.splice(n, 1); sichern(); zeichnen('h'); })); b.appendChild(k);
    });
    if (l.length < A().BESITZLISTE[art][0] && (art !== 'bargeld' || leute.length > l.length)) b.appendChild(knopf('aw-plus', B[3], function () { l.push(besitzNeu()); sichern(); zeichnen('h'); }));
  }
  // Auswahl als große Knöpfe; danach Seite neu zeichnen, weil Folgefragen davon abhängen
  function wahl(o, id, frage, optionen, texte, wer, danach) {
    var w = el('fieldset', 'aw-wahl'); w.setAttribute('data-aw-wahl', id); if (frage) w.appendChild(el('legend', '', frage)); var r = el('div', 'aw-reihe');
    optionen.forEach(function (x) { var b = knopf('aw-chip', texte[x], function () { o[id] = x; if (danach) danach(x); sichern(); zeichnen(b.getAttribute('data-aw-id')); }); b.setAttribute('aria-pressed', String(o[id] === x)); b.setAttribute('data-aw-id', id + ':' + x + ':' + (wer == null ? c.akte.personen.indexOf(o) : wer)); r.appendChild(b); });
    w.appendChild(r); return w;
  }
  // Eine Frage für alle: Namen antippen. liste: Personen, die die Frage betrifft; lies/setz: Wert je Person
  function werTrifft(id, liste, lies, setz, text) {
    var t = text || FRAGE[id], w = el('fieldset', 'aw-wer'); w.setAttribute('data-aw-frage', id); var l = el('legend', '', t[0]); w.appendChild(l); if (t[1]) w.appendChild(el('p', 'aw-klein', t[1])); herkunft(w, id, liste);
    var r = el('div', 'aw-reihe');
    liste.forEach(function (i) {
      var b = knopf('aw-chip', i < 0 ? 'Ja' : rufname(i), function () { var an = !lies(i); setz(i, an); b.setAttribute('aria-pressed', String(an)); sichern(); if (box.querySelector('[data-aw-fakt]') || /^(behinderung|erwerbsfaehig|angestellt5Jahre|arbeit|auto|bargeld|konto|sparen|wertpapiere|bausparen|altersvorsorge|versicherung|sonstigesVermoegen|fahrtkosten|keinWohnsitz|alleinerziehend|wechselmodell|elternteilAussen|elternteilTot)$/.test(id)) zeichnen(b.getAttribute('data-aw-id')); });
      b.setAttribute('aria-pressed', String(!!lies(i))); b.setAttribute('data-aw-id', id + ':' + i); r.appendChild(b);
    });
    w.appendChild(r); return w;
  }
  var ja = function (o, id) { return (o || {})[id] === 'ja'; };

  // ---------- Welche Personen betrifft eine Frage ----------
  function tag() { return c.tag(); }
  function blaetter() { return c.akte.personen.map(function (p, i) { return A().blatt(p, i, tag()); }); }
  function betroffen(q) { var bl = blaetter(), sp = { HA: 2, WEP: 3, KI: 4 }; return c.akte.personen.map(function (p, i) { return i; }).filter(function (i) { return bl[i] && q[sp[bl[i]]] && (!q[6] || q[6](c.akte.personen[i], tag())); }); }
  function erwachsene() { var bl = blaetter(); return bl.map(function (b, i) { return b === 'HA' || b === 'WEP' ? i : -1; }).filter(function (i) { return i >= 0; }); }
  function jnListe(s) { return A().JN.filter(function (q) { return q[1] === s || (s === 'adresse' && q[1] === 'person'); }).map(function (q) { return { id: q[0], wer: betroffen(q) }; }).filter(function (x) { return x.wer.length; }); }
  function ekListe() { return A().EKJN.map(function (q) { return { id: q[0], wer: erwachsene().filter(function (i) { return !q[3] || q[3](c.akte.personen[i]); }) }; }).filter(function (x) { return x.wer.length; }); }
  function jnFrage(x) {
    if (!AUSDRUECKLICH[x.id]) return jnAntippen(x);
    var k = el('div', 'aw-karte'); x.wer.forEach(function (i) { var p = c.akte.personen[i]; p.jn = p.jn || {}; k.appendChild(wahl(p.jn, x.id, rufname(i) + ': ' + AUSDRUECKLICH[x.id], ['ja', 'nein'], { ja: 'Ja', nein: 'Nein' }, i)); }); return k;
  }
  function jnAntippen(x) { return werTrifft(x.id, x.wer, function (i) { return UMGEKEHRT[x.id] ? (c.akte.personen[i].jn || {})[x.id] === 'nein' : ja(c.akte.personen[i].jn, x.id); }, function (i, an) { var p = c.akte.personen[i]; (p.jn = p.jn || {})[x.id] = an !== !!UMGEKEHRT[x.id] ? 'ja' : 'nein'; }); }
  // Weiter = ausdrückliche Antwort: nicht angetippt heißt nein (steht so auf dem Knopf)
  // Nie für AUSDRUECKLICH: dort gilt nur eine eigene Antwort
  function restNein(liste) { liste.filter(function (x) { return !AUSDRUECKLICH[x.id]; }).forEach(function (x) { x.wer.forEach(function (i) { var p = c.akte.personen[i]; p.jn = p.jn || {}; if (p.jn[x.id] !== 'ja' && p.jn[x.id] !== 'nein') p.jn[x.id] = UMGEKEHRT[x.id] ? 'ja' : 'nein'; }); }); }

  // ---------- Seiten: zeigen(b) und fertig() ----------
  function jnSeite(s) { return { rest: true, da: function () { return jnListe(s).length > 0; }, zeigen: function (b) { jnListe(s).forEach(function (x) { b.appendChild(jnFrage(x)); }); }, fertig: function () { restNein(jnListe(s)); } }; }
  // Entfernte Person wieder einfügen (an ihrer Stelle, mit ihren Nummern); gilt, bis die Seite verlassen wird
  var weg = null;
  function zurueckholen() {
    if (!weg) return; var w = weg, a = c.akte; weg = null; A().haushaltGeaendert(a); a.personen.splice(Math.min(w.stelle, a.personen.length), 0, w.person); A().besitzZurueck(a, w.besitz);
    if (w.allein) { a.personen[0].jn = a.personen[0].jn || {}; a.personen[0].jn.alleinerziehend = w.allein; } if (w.zahl) a.personenWohnung = w.zahl;
    if (w.person.kindergeld === 'ja') A().kindergeldAntwort(a, a.personen.indexOf(w.person), 'ja', tag());
    if (w.privat) { privat = privat || { personen: {} }; privat.personen = privat.personen || {}; privat.personen[w.person.id] = w.privat; if (c.speichernPrivat) c.speichernPrivat(ablage()); }
    sichern(); zeichnen('h');
  }
  function dazu(rolle) { c.akte.personen.push({ rolle: rolle, jn: {} }); A().kennungen(c.akte); A().haushaltGeaendert(c.akte); sichern(); zeichnen('letzte'); }
  // „Im Check steht …“: Geändertes (Akte.checkHinweise) und Bekanntes, das hier noch bei niemandem steht (Akte.faktenOffen). Ersetzt wird nichts
  function faktText(x) { return x.was === 'geld' ? 'Vermögen' : x.art === 'ein' ? EIN[x.id] : x.art === 'arbeit' ? 'Arbeit bei einem Arbeitgeber' : (FRAGE[x.id] || [x.id])[0]; }
  function checkKarten(b) {
    var a = c.akte, g = { eigentum: 'Eigenes Haus oder eigene Wohnung', miete: 'Miete' }, T = { erwachsene: function (w) { return w === 2 ? '2 Erwachsene' : '1 Erwachsene oder 1 Erwachsener'; }, kinder: function (w) { return w === 1 ? '1 Kind' : w ? w + ' Kinder' : 'kein Kind'; },
      andere: function () { return 'Es wohnen noch andere Erwachsene mit in der Wohnung'; }, wohnen: function (w) { return g[w]; }, warmwasser: function () { return 'Warmes Wasser aus Boiler oder Durchlauferhitzer'; }, name: String, geb: String, anschrift: String };
    var hw = seite === 'haushalt' ? A().haushaltWeniger(a) : [], h = A().checkHinweise(a, seite, tag()).filter(function (x) { return !hw.some(function (y) { return y.was === x.k; }); });
    hw.forEach(function (x) { var k = el('div', 'aw-karte aw-check'), r = el('div', 'aw-reihe'); k.setAttribute('data-aw-weniger', x.was); k.appendChild(el('p', '', x.text)); r.appendChild(knopf('aw-chip', x.dazu, function () { weg = null; dazu(x.rolle); })); r.appendChild(knopf('aw-chip', 'Ja, stimmt so', function () { A().haushaltStimmt(a, x); sichern(); zeichnen('h'); })); k.appendChild(r); b.appendChild(k); });
    if (h.length) { var k = el('div', 'aw-karte aw-check'); h.forEach(function (x) { k.appendChild(el('p', '', x.k === 'weg' ? 'Im Check steht jetzt nicht mehr: ' + faktText(x.stand) + '.' : 'Im Check steht jetzt: ' + T[x.k](x.wert) + '.')); }); k.appendChild(el('p', 'aw-klein', 'SoLo hat hier nichts geändert. Prüfe, was stimmt.')); b.appendChild(k); }
    A().faktenOffen(a, tag()).filter(function (x) { return x.seite === seite; }).forEach(function (x) {
      var k = el('div', 'aw-karte aw-check'); k.setAttribute('data-aw-fakt', x.fakt); k.appendChild(el('p', '', 'Im Check steht: ' + faktText(x) + (x.kind ? ' (bei einem Kind)' : '') + '.'));
      var geld = x.art === 'ein' && x.kind, r2 = el('div', 'aw-reihe');
      k.appendChild(el('p', 'aw-klein', x.art === 'vm' ? 'Tippe unten an, was ihr besitzt.' : geld ? 'Für welches Kind? Bei Kindern unter 15 steht das Geld bei dem Elternteil, der es bekommt.' : 'Tippe unten an, auf wen das zutrifft.')); k.appendChild(r2);
      if (geld) x.kinder.filter(function (i) { return x.andere.indexOf(i) < 0; }).forEach(function (i) { r2.appendChild(knopf('aw-chip', 'Für ' + rufname(i), function () { var klar = A().kindGeld(a, x.fakt, i, tag()); sichern(); zeichnen('h'); if (!klar) box.querySelector('.aw-meldung').textContent = 'Tippe unten bei „' + EIN[x.id] + '“ an, wer es bekommt.'; })); });
      x.andere.forEach(function (i) { r2.appendChild(knopf('aw-chip', 'Gemeint ist ' + rufname(i), function () { A().stimmtNicht(a, x.fakt); sichern(); zeichnen('h'); })); });
      r2.appendChild(knopf('aw-chip', 'Stimmt nicht mehr', function () { A().stimmtNicht(a, x.fakt); sichern(); zeichnen('h'); })); b.appendChild(k);
    });
    // Leistung aus einem anderen Antrag, die hier bei niemandem steht (Akte.ausAnderen). Was unten schon „Übernehmen“ anbietet, nicht doppelt
    A().ausAnderen(a, tag()).filter(function (x) { return x.seite === seite && !(x.seite === 'einnahmen' && x.wer.some(function (i) { return geldFehlt(i).some(function (y) { return y.wert.indexOf(x.id) >= 0; }); })); }).forEach(function (x) {
      var k = el('div', 'aw-karte aw-check'), r2 = el('div', 'aw-reihe'); k.setAttribute('data-aw-fakt', x.bekannt.key); x.zeilen.forEach(function (z, n) { if (z.von !== null && a.personen.length > 1 && (!n || x.zeilen[n - 1].von !== z.von)) k.appendChild(el('h3', '', rufname(z.von))); k.appendChild(el('p', '', x.id === 'kindergeld' ? x.bekannt.text : z.kurz)); }); if (x.id !== 'kindergeld') k.appendChild(el('p', 'aw-klein', 'Tippe unten an, auf wen das zutrifft.')); k.appendChild(r2);
      r2.appendChild(knopf('aw-chip', x.beantwortet ? 'Meine Antwort hier stimmt' : 'Stimmt nicht mehr', function () { LB().bestaetigt(a, x.bekannt); sichern(); zeichnen('h'); })); b.appendChild(k);
    });
  }
  // Datum gehört zu genau diesem Familienstand (Akte.seit); ein Datum von früher nur mit ausdrücklichem „Stimmt“
  var SEIT = { getrennt: 'Seit wann getrennt?', geschieden: 'Seit wann geschieden?', aufgehoben: 'Seit wann aufgehoben?' };
  function seitFeld(k, p) {
    var s = p.familienstandSeit || {}, alt = A().seitAlt(p, tag()), w = feld({ getrenntSeit: s.stand === p.familienstand ? s.am : '' }, 'getrenntSeit', SEIT[p.familienstand], 'datum'), n = w.querySelector('input');
    n.addEventListener('input', function () { A().seitSetzen(p, n.value); sichern(); }); k.appendChild(w);
    if (alt) { k.appendChild(el('p', 'aw-klein aw-seit-alt', 'Bisher stand hier der ' + alt + '. Gilt dieses Datum auch für „' + FAMTEXT[p.familienstand] + '“?')); k.appendChild(knopf('aw-chip', 'Ja, dieses Datum stimmt', function () { A().seitSetzen(p, alt); sichern(); zeichnen('h'); })); }
  }
  function karte(i, titel) { var k = el('div', 'aw-karte'); k.appendChild(el('h3', '', titel || rufname(i))); return k; }
  var S = {
    haushalt: { zeigen: function (b) {
      c.akte.personen.forEach(function (p, i) {
        var k = karte(i, i ? ROLLE[p.rolle] : 'Du stellst den Antrag'); k.appendChild(feld(p, 'vor')); k.appendChild(feld(p, 'nach')); k.appendChild(feld(p, 'geb', null, 'datum')); wechselFrage(k, i); belegKnopf(k, 'ausweis', i);
        if (i) k.appendChild(knopf('aw-link', 'Entfernen', function () { weg = { person: p, stelle: i, allein: (c.akte.personen[0].jn || {}).alleinerziehend, zahl: c.akte.personenWohnung, privat: privat && privat.personen && privat.personen[p.id] ? JSON.parse(JSON.stringify(privat.personen[p.id])) : null }; c.akte.personen.splice(i, 1); weg.besitz = A().besitzWeg(c.akte, p); if (privat && privat.personen && privat.personen[p.id]) { delete privat.personen[p.id]; if (c.speichernPrivat) c.speichernPrivat(ablage()); } A().haushaltGeaendert(c.akte); sichern(); zeichnen('h'); })); b.appendChild(k);
      });
      if (weg) { var z = el('div', 'aw-karte aw-weg'); z.setAttribute('role', 'status'); z.appendChild(el('p', '', (String(weg.person.vor || '').trim() || 'Die Person') + ' ist aus dem Antrag entfernt.')); z.appendChild(knopf('aw-chip aw-rueck', 'Rückgängig', zurueckholen)); b.appendChild(z); }
      var r = el('div', 'aw-reihe aw-dazu');
      Object.keys(ROLLE).forEach(function (x) { if (x === 'partner' && c.akte.personen.some(function (p) { return p.rolle === 'partner'; })) return; r.appendChild(knopf('aw-plus', '+ ' + ROLLE[x], function () { weg = null; dazu(x); })); });
      b.appendChild(r);
    } },
    adresse: { rest: true, zeigen: function (b) {
      var p = c.akte.personen[0], k = el('div', 'aw-karte'); (ja(p.jn, 'keinWohnsitz') ? ['tel'] : ['str', 'nr', 'plz', 'ort', 'tel']).forEach(function (x) { k.appendChild(feld(p, x)); }); b.appendChild(k);
      jnListe('adresse').forEach(function (x) { b.appendChild(jnFrage(x)); });
    }, fertig: function () { restNein(jnListe('adresse')); } },
    herkunft: { zeigen: function (b) {
      var bl = blaetter(), offenD = c.akte.personen.filter(function (p, i) { return bl[i] && (!p.geburtsland || !p.staat); });
      if (offenD.length) b.appendChild(knopf('aw-chip', offenD.length > 1 ? 'Alle in Deutschland geboren und deutsch' : 'In Deutschland geboren und deutsch', function () { offenD.forEach(function (p) { p.geburtsland = p.geburtsland || 'Deutschland'; p.staat = p.staat || 'deutsch'; }); sichern(); zeichnen('h'); })); c.akte.personen.forEach(function (p, i) {
        if (!bl[i]) return; var k = karte(i); k.appendChild(feld(p, 'geburtsort')); k.appendChild(feld(p, 'geburtsland')); k.appendChild(feld(p, 'staat')); feldBekannt(k, 'geburtsname', null, i);
        if (i && c.akte.personen[0].geburtsland && !p.geburtsland) k.appendChild(knopf('aw-link', 'Land und Staatsangehörigkeit wie bei ' + rufname(0), function () { p.geburtsland = c.akte.personen[0].geburtsland; p.staat = c.akte.personen[0].staat; sichern(); zeichnen('h'); }));
        b.appendChild(k);
      });
    } },
    familie: { zeigen: function (b) {
      var ohne = c.akte.personen.filter(function (p) { var x = A().alter(p.geb, tag()); return p.rolle === 'kind' && x !== null && x < 25 && !p.beziehung; });
      if (ohne.length > 1) b.appendChild(knopf('aw-chip', 'Alle Kinder sind meine eigenen', function () { ohne.forEach(function (p) { p.beziehung = 'leiblich'; }); sichern(); zeichnen('h'); }));
      c.akte.personen.forEach(function (p, i) {
        var x = A().alter(p.geb, tag()), k = karte(i); if (p.rolle === 'andere') return;
        if (p.rolle !== 'kind' || (x !== null && x >= 15 && x < 25)) { k.appendChild(wahl(p, 'familienstand', 'Familienstand', A().FAM, FAMTEXT)); if (SEIT[p.familienstand]) seitFeld(k, p); }
        if (p.rolle === 'kind' && x !== null && x < 25) { var bz = schonDa('beziehung', i, p); if (bz.length) k.appendChild(schonDaBauen(bz, '', bz.map(function (y) { return [BEZ[y.wert], function () { p.beziehung = y.wert; }]; }))); k.appendChild(wahl(p, 'beziehung', 'Dieses Kind ist', Object.keys(BEZ), BEZ)); }
        if (k.childNodes.length > 1) b.appendChild(k);
      });
    } },
    aufenthalt: jnSeite('aufenthalt'), lage: { rest: true, da: function () { return jnListe('lage').length > 0; }, zeigen: function (b) {
      jnListe('lage').forEach(function (x) { b.appendChild(jnFrage(x)); if (x.id !== 'elternteilAussen') return;
        // Der andere Elternteil lebt sicher woanders (Akte.elternteilWoanders): „nein“ nur, wenn er gestorben ist
        var li = x.wer.filter(function (i) { var p = c.akte.personen[i]; return p.elternteilTot === 'ja' || A().elternteilWoanders(c.akte, p, i, tag()); });
        if (li.length) b.appendChild(werTrifft('elternteilTot', li, function (i) { return c.akte.personen[i].elternteilTot === 'ja'; }, function (i, an) { var p = c.akte.personen[i]; p.elternteilTot = an ? 'ja' : ''; p.jn.elternteilAussen = an ? 'nein' : 'ja'; }, ['Der andere Elternteil ist gestorben'])); });
    }, fertig: function () { restNein(jnListe('lage')); } }, gesundheit: jnSeite('gesundheit'), frueher: jnSeite('frueher'),
    kasse: { rest: true, zeigen: function (b) { belegKnopf(b, 'karte', 0);
      var bl = blaetter(), k = el('div', 'aw-karte'), ich = c.akte.personen[0]; c.akte.personen.forEach(function (p, i) { if (bl[i]) k.appendChild(feld(p, 'kasse', 'Krankenkasse von ' + rufname(i))); });
      if (c.akte.personen.length > 1) k.appendChild(knopf('aw-link', 'Alle wie ' + rufname(0), function () { c.akte.personen.forEach(function (p, i) { if (bl[i]) p.kasse = ich.kasse; }); sichern(); zeichnen('h'); }));
      b.appendChild(k); jnListe('kasse').forEach(function (x) { b.appendChild(jnFrage(x)); });
    }, fertig: function () { restNein(jnListe('kasse')); } },
    arbeit: { rest: true, zeigen: function (b) { belegKnopf(b, 'lohn', 0); c.akte.personen.forEach(function (p) { if (p.fahrt || p.versicherungen) A().ekPruefen(p); });
      erwachsene().forEach(function (i) { if (A().ekLage(c.akte.personen[i]) === 'unklar') ekFrage(b, i); });
      b.appendChild(werTrifft('arbeit', erwachsene(), function (i) { return c.akte.personen[i].arbeit === 'ja'; }, function (i, an) { c.akte.personen[i].arbeit = an ? 'ja' : 'nein'; }, ['Wer arbeitet gerade bei einem Arbeitgeber?', 'Auch Minijob, Ausbildung oder Ferienjob']));
      erwachsene().forEach(function (i) { var p = c.akte.personen[i]; if (p.arbeit !== 'ja') return; var k = karte(i, 'Arbeit von ' + rufname(i)); ['ag', 'agStr', 'agNr', 'agPlz', 'agOrt'].forEach(function (x) { k.appendChild(feld(p, x)); });
        k.appendChild(wahl(p, 'lohnMonat', 'Wann kommt der Lohn?', ['laufend', 'folge'], { laufend: 'Im selben Monat', folge: 'Erst im nächsten Monat' })); b.appendChild(k); });
      ekListe().forEach(function (x) { b.appendChild(jnFrage(x)); if (x.id === 'fahrtkosten') x.wer.forEach(function (i) { if (ja(c.akte.personen[i].jn, 'fahrtkosten') && A().ekLage(c.akte.personen[i]) !== 'unklar') fahrtKarte(b, i); }); });
      erwachsene().forEach(function (i) { if (A().ekLage(c.akte.personen[i]) !== 'unklar') versicherungen(b, i); });
    }, fertig: function () { erwachsene().forEach(function (i) { if (c.akte.personen[i].arbeit !== 'ja') c.akte.personen[i].arbeit = 'nein'; if (!(c.akte.personen[i].versicherungen || []).length && !schonDa('versicherungen', i, {}).length) c.akte.personen[i].versicherungen = ['Keine']; if (c.akte.personen[i].fahrt || c.akte.personen[i].versicherungen) A().ekPruefen(c.akte.personen[i]); }); restNein(ekListe()); } },
    einnahmen: { rest: true, zeigen: function (b) {
      // Kindergeld je Kind ausdrücklich, solange es weder im Check steht noch bei jemandem angetippt ist (oder schon beantwortet wurde)
      var du = A().elternVon(c.akte, tag()).length === 1, KG = { ja: 'Ja', aussen: du ? 'Nein, aber jemand außerhalb' : 'Ja, aber jemand außerhalb', nein: 'Nein', beantragt: 'Beantragt', unklar: 'Weiß ich nicht' }, kf = A().kindergeldFragen(c.akte, tag()).filter(function (i) { return c.akte.personen[i].kindergeld || !A().bekommtKindergeld(c.akte); });
      if (kf.length) { var kk = el('div', 'aw-karte'); kf.forEach(function (i) { kk.appendChild(wahl(c.akte.personen[i], 'kindergeld', (du ? 'Bekommst du Kindergeld für ' : 'Bekommt jemand bei euch im Haushalt Kindergeld für ') + rufname(i) + '?', A().KINDERGELD, KG, i, function (v) { A().kindergeldAntwort(c.akte, i, v, tag()); })); }); b.appendChild(kk); }
      kf.forEach(function (i) { var p = c.akte.personen[i], l = schonDa('kindergeld', i, p); if (l.length) b.appendChild(schonDaBauen(l, rufname(i) + ', Kindergeld', l.map(function (y) { return [KG[y.wert], function () { p.kindergeld = y.wert; A().kindergeldAntwort(c.akte, i, y.wert, tag()); }]; }))); });
      // Der Hinweis bleibt stehen, solange etwas Bekanntes nicht angetippt ist, auch nach „keine Einnahmen“ (Prüfer-Fund 27.12.2026)
      erwachsene().forEach(function (i) { var p = c.akte.personen[i], l = geldFehlt(i); if (!l.length) return; var k = schonDaBauen(l, rufname(i) + ', ' + l.map(function (y) { return namenGeld(y.wert); }).join(', '), l.map(function (y) { return [namenGeld(y.wert), function () { p.einnahmen = (p.einnahmen || []).filter(function (z) { return z !== 'Keine'; }).concat(y.wert); }]; })); k.setAttribute('data-aw-geld', i);
        var st = A().ausAnderen(c.akte, tag()).filter(function (x) { return x.seite === 'einnahmen' && x.wer.indexOf(i) >= 0; }), stimmt = function () { st.forEach(function (x) { LB().bestaetigt(c.akte, x.bekannt); }); };
        if ((p.einnahmen || []).length && st.length) k.lastChild.appendChild(knopf('aw-chip', 'Meine Antwort hier stimmt', function () { stimmt(); sichern(); zeichnen('h'); }));
        if (!(p.einnahmen || []).length) k.lastChild.appendChild(knopf('aw-chip', 'Stimmt nicht mehr, keine Einnahmen', function () { stimmt(); p.einnahmen = ['Keine']; sichern(); zeichnen('h'); })); b.appendChild(k); });
      var w = erwachsene(), m = el('details', 'aw-mehr'); m.appendChild(el('summary', '', 'Weitere Arten von Geld')); b.appendChild(el('p', 'aw-klein', 'Kindergeld und anderes Geld für Kinder unter 15 bei der Person antippen, die es bekommt.'));
      Object.keys(EIN).forEach(function (x, n) { var l = function (i) { var p = c.akte.personen[i]; return p.einnahmen || (p.einnahmen = []); };
        var f = werTrifft(x, w, function (i) { return l(i).indexOf(x) >= 0; }, function (i, an) { c.akte.personen[i].einnahmen = l(i).filter(function (y) { return y !== x && y !== 'Keine'; }).concat(an ? [x] : []); }, [EIN[x]]);
        if (n >= EIN_OFT && w.some(function (i) { return l(i).indexOf(x) >= 0; })) m.open = true; (n < EIN_OFT ? b : m).appendChild(f); });
      b.appendChild(m);
    }, fertig: function () { erwachsene().forEach(function (i) { var p = c.akte.personen[i]; if (!(p.einnahmen || []).length && !geldFehlt(i).length) p.einnahmen = ['Keine']; }); } }, // steht woanders ein „ja“, wird „Weiter“ nie zu „keine Einnahmen“, auch nicht beim zweiten Mal
    wohnen: { zeigen: function (b) {
      var a = c.akte;
      if (A().umzugOffen(a)) { // Anschrift geändert: erst klären, dann die Angaben zeigen
        var uk = el('div', 'aw-karte aw-umzug'); uk.appendChild(el('p', '', 'Bisher: ' + A().wohnortText(A().wohnungBisher(a)))); uk.appendChild(el('p', '', 'Jetzt: ' + A().wohnortText(A().wohnort(a))));
        uk.appendChild(wahl({}, 'umgezogen', 'Ist das eine andere Wohnung?', ['ja', 'nein'], { ja: 'Ja, andere Wohnung', nein: 'Nein, nur anders geschrieben' }, 0, function (v) { // eine Antwort für alle Anträge (src/fragen/verzeichnis.js)
          var setz = function () { A().wohnungNeu(a, v === 'ja', tag()); }, V = typeof FragenVerzeichnis !== 'undefined' ? FragenVerzeichnis : node ? require('./fragen/verzeichnis.js') : null; if (V) V.umzug(a, { modul: A }, v, tag(), setz); else setz(); })); b.appendChild(uk); return;
      }
      if (!a.wohnen || a.wohnen === 'miete') belegKnopf(b, 'miete', 0);
      if (a.wohnungPruefen) b.appendChild(el('p', 'aw-karte aw-umzug', { bisher: 'Das sind die Angaben zur bisherigen Wohnung. Ändere alles, was für die neue nicht stimmt.', teils: 'Prüfe, ob alle Angaben zur neuen Wohnung passen.', unklar: 'Prüfe, ob diese Angaben zu deiner jetzigen Wohnung passen.' }[A().wohnungAngaben(a)])); b.appendChild(wahl(a, 'wohnen', 'Wie wohnst du?', ['miete', 'eigentum', 'keine'], { miete: 'Zur Miete, im Wohnheim, in einer Unterkunft', eigentum: 'Im eigenen Haus oder in eigener Wohnung', keine: 'Ich habe keine Kosten' }, null, function () { delete a.wohnenVon; }));
      if (!a.wohnen) return;
      var k = el('div', 'aw-karte'); k.appendChild(feld(a, 'personenWohnung', null, 'zahl')); k.appendChild(el('p', 'aw-klein', 'Alle zählen mit, auch du und Mitbewohner.'));
      if (a.wohnen === 'miete') {
        k.appendChild(wahl(a, 'pauschal', 'Was steht im Mietvertrag?', ['nein', 'ja'], { nein: 'Miete, Nebenkosten und Heizung einzeln', ja: 'Ein Betrag für alles' }));
        if (a.pauschal === 'ja') feldBekannt(k, 'pauschalmiete', 'betrag');
        if (a.pauschal === 'nein') { ['grundmiete', 'nebenkosten', 'heizkosten'].forEach(function (x) { feldBekannt(k, x, 'betrag'); }); k.appendChild(wahl(a, 'sonstigeKosten', 'Gibt es weitere Wohnkosten?', ['nein', 'ja'], { nein: 'Nein', ja: 'Ja' })); if (a.sonstigeKosten === 'ja') k.appendChild(feld(a, 'sonstigerBetrag', null, 'betrag')); }
      }
      if (a.wohnen !== 'keine') k.appendChild(wahl(a, 'warmwasser', 'Woher kommt das warme Wasser?', ['zentral', 'dezentral'], { zentral: 'Über die Heizung im Haus', dezentral: 'Boiler oder Durchlauferhitzer in der Wohnung' }));
      if (a.wohnen === 'miete') { k.appendChild(wahl(a, 'mieteDirekt', 'Soll das Jobcenter die Miete direkt an deinen Vermieter überweisen?', ['nein', 'ja'], { nein: 'Nein, an mich', ja: 'Ja, direkt an den Vermieter' })); if (a.mieteDirekt === 'ja') { var vm = a.vermieter = a.vermieter || {}; k.appendChild(feld(vm, 'name', 'Name des Vermieters')); [['str', 'Straße des Vermieters'], ['nr', 'Hausnummer des Vermieters'], ['plz', 'Postleitzahl des Vermieters'], ['ort', 'Ort des Vermieters']].forEach(function (x) { k.appendChild(feld(vm, x[0], x[1])); }); } }
      if (a.wohnen !== 'keine') { feldBekannt(k, 'flaeche'); var hz = schonDa('heizart', null); if (hz.length) k.appendChild(schonDaBauen(hz, '', hz.map(function (y) { return [HEIZT[y.wert], function () { a.heizart = y.wert; }]; }))); k.appendChild(wahl(a, 'heizart', 'Womit wird geheizt? (wenn du es weißt)', Object.keys(HEIZT), HEIZT)); } b.appendChild(k);
    } },
    vermoegen: { rest: true, zeigen: function (b) {
      var v = c.akte.vermoegen = c.akte.vermoegen || {}; b.appendChild(el('p', 'aw-klein', 'Alles zählt, auch kleine Beträge und Vermögen im Ausland. Ob es angerechnet wird, prüft das Jobcenter.'));
      if (privat && A().iban(privat.iban) && A().passung(privat.fuer, c.akte.personen[0]) === 'gleich') { // IBAN eingetragen: gehört das Konto jemand anderem? Hier lösbar, nicht erst am Ende (Prüfer-Fund N1)
        var kk = el('div', 'aw-karte aw-konto'), fd = feld({ inhaber: privat.inhaber || '' }, 'inhaber', 'Das Konto gehört jemand anderem? Dann trage den Namen ein.'), ein = fd.querySelector('input'); kk.appendChild(el('p', '', 'Du hast eine IBAN eingetragen.')); kk.appendChild(fd); b.appendChild(kk);
        ein.addEventListener('input', function () { privat.inhaber = ein.value; privat.fuer = privat.fuer || A().wer(c.akte.personen[0]); if (c.speichernPrivat) c.speichernPrivat(ablage()); A().folgern(c.akte, tag(), privat); var kb = b.querySelector('[data-aw-frage="konto"] button'); if (kb) kb.setAttribute('aria-pressed', String(ja(v, 'konto'))); });
      }
      A().VMJN.forEach(function (q) { b.appendChild(werTrifft(q[0], [-1], function () { return ja(v, q[0]); }, function (i, an) { v[q[0]] = an ? 'ja' : 'nein'; if (q[0] === 'auto' && an && !c.akte.autos.length) c.akte.autos.push({}); }));
        if (q[0] === 'auto' && ja(v, 'auto')) { if (!c.akte.autos.length) c.akte.autos.push({}); var al = c.akte.autos.some(function (x) { return x.wem || x.modell || x.wert; }) ? [] : schonDa('autos', null, {}); if (al.length) b.appendChild(schonDaBauen(al, '', al.map(function (y) { return [y.wert.map(function (z) { return z.wem + ', ' + z.wert + ' €'; }).join('; '), function () { c.akte.autos = y.wert; }]; })));
          c.akte.autos.forEach(function (au, i) { var k = karte(0, 'Fahrzeug ' + (i + 1)); k.setAttribute('data-aw-besitz', 'auto'); k.appendChild(feld(au, 'wem', 'Wem gehört es?')); k.appendChild(feld(au, 'modell', 'Marke und Modell')); k.appendChild(feld(au, 'baujahr', 'Baujahr (wenn du es weißt)', 'zahl')); k.appendChild(feld(au, 'km', 'Kilometerstand (wenn du ihn weißt)', 'zahl')); k.appendChild(feld(au, 'wert', 'Wert in Euro (zum Beispiel aus einem Online-Rechner)')); if (i) k.appendChild(knopf('aw-link', 'Entfernen', function () { c.akte.autos.splice(i, 1); sichern(); zeichnen('h'); })); b.appendChild(k); });
          b.appendChild(knopf('aw-plus', '+ Weiteres Fahrzeug', function () { c.akte.autos.push({}); sichern(); zeichnen('h'); })); }
        if (BESITZ[q[0]] && ja(v, q[0])) besitzKarten(b, q[0]); });
    }, fertig: function () { var v = c.akte.vermoegen; A().VMJN.forEach(function (q) { if (v[q[0]] !== 'ja') v[q[0]] = 'nein'; }); } },
    beginn: { zeigen: function (b) {
      var a = c.akte; b.appendChild(wahl(a, 'beginn', 'Ab wann brauchst du das Geld?', ['sofort', 'spaeter'], { sofort: 'Ab sofort', spaeter: 'Ab einem späteren Tag' })); if (a.beginn === 'spaeter') b.appendChild(feld(a, 'beginnAb', null, 'datum'));
    } }
  };
  // Vom Papier übernehmen (src/belege-seite.js über ctx.beleg): Die Person bestätigt dort jeden Wert, hier wird nur geschrieben, was sie angehakt hat
  function belegKnopf(b, art, i) {
    if (!c.beleg || !c.beleg.kann(art)) return; var k = knopf('aw-chip aw-foto', BS().knopfText(art), function () {
      c.beleg.oeffnen(art, i, function (x, n) { return BS().ziele({ akte: c.akte, privat: function () { return privat; }, setzPrivat: setzPrivat }, x, n); }, function (tun, n) { if (!c) return; if (tun) tun(); sichern(); zeichnen('h'); if (tun) { var m = box.querySelector('.aw-meldung'); if (m) m.textContent = n ? (n === 1 ? 'Eine Angabe' : n + ' Angaben') + ' vom Papier übernommen.' : 'Es wurde nichts übernommen.'; } });
    }); k.setAttribute('data-aw-beleg', art + ':' + (i || 0)); b.appendChild(k);
  }
  function setzPrivat(p, feld1, wert1) { privat = privat || { personen: {} }; privat.personen = privat.personen || {}; if (A().passung((privat.personen[p.id] || {}).fuer, p) !== 'gleich') delete privat.personen[p.id]; var o = privat.personen[p.id] = privat.personen[p.id] || {}; o[feld1] = wert1; o.fuer = A().wer(p); if (c.speichernPrivat) c.speichernPrivat(ablage()); }
  // Seite für eine offene Angabe aus Akte.fehlende()
  function seiteVon(x) {
    if (x.seite === 'person') return /^(vor|nach|geb|personGewechselt)$/.test(x.id) ? 'haushalt' : /^geburts|^staat$/.test(x.id) ? 'herkunft' : 'adresse';
    return x.seite === 'miete' || x.seite === 'heizung' ? 'wohnen' : x.seite;
  }
  // Offen: Angaben, die fehlen, und Seiten, die noch niemand bestätigt hat (Akte.bestaetigt)
  function offen() { return A().fehlende(c.akte, tag(), privat).concat(besitzAngefangen()); }
  // Angefangenes Konto, Erspartes … (nur der Betrag, nur der Name oder „Wem gehört es?“ offen): nie still als beantwortet zählen. „Weiter“ sagt es, „ich trage es später selbst ein“ geht weiter (Fund 28.12.2026)
  function besitzAngefangen() {
    var a = c.akte, da = {}, da1 = function (v) { return !!String(v == null ? '' : v).trim(); }; sichtbar().forEach(function (s) { da[s[0]] = true; }); if (!da.vermoegen) return [];
    return Object.keys(BESITZ).filter(function (art) { var l = (a.besitz || {})[art]; if (!Array.isArray(l) || (a.vermoegen || {})[art] !== 'ja') return false; var z = A().besitzZeilen(a, art, tag()); return l.some(function (x, i) { return x && (da1(x.art) || da1(x.wert)) && (!z[i].p || !z[i].wert || (BESITZ[art][1] && !da1(x.art))); }); }).map(function (art) { return { id: 'besitz:' + art, seite: 'vermoegen' }; });
  }
  function ungesehen() { return sichtbar().map(function (s) { return s[0]; }).filter(function (s) { return !A().bestaetigt(c.akte, s, tag()) || (s === 'haushalt' && A().haushaltWeniger(c.akte).length > 0); }); }
  function offenAuf(s) { return offen().filter(function (x) { return seiteVon(x) === s; }); }
  function sichtbar() { return SEITEN.filter(function (s) { return !S[s[0]].da || S[s[0]].da(); }); }
  function streit() { return offen().filter(function (x) { return x.grund; }); }
  function naechste(nach, luecken) {
    A().folgern(c.akte, tag(), privat);
    var l = sichtbar().map(function (s) { return s[0]; }), o = {}; ungesehen().forEach(function (x) { o[x] = true; }); (luecken ? offen() : streit()).forEach(function (x) { o[seiteVon(x)] = true; });
    var ab = nach ? l.indexOf(nach) + 1 : 0; return l.slice(ab).concat(l.slice(0, ab)).filter(function (s) { return o[s]; })[0] || 'paket';
  }

  // ---------- Zeichnen ----------
  function zeichnen(fokus) {
    A().menschMerken(c.akte); // steht auf einer Karte jetzt sicher jemand anderes?
    if (seite !== 'haushalt' && AN()) AN().hauptAufraeumen(c.akte); // nicht, solange die Namen gerade getippt werden
    if (seite !== 'haushalt' && AN() && AN().hauptOffene(c.akte).length) seite = 'haushalt'; // erst die Frage, wer auf der Karte steht; vorher nichts auf die Karte schreiben
    A().folgern(c.akte, tag(), privat); A().wohnungMerken(c.akte); if (FB()) FB().merken(c.akte, tag()); if (seite !== 'haushalt') weg = null; vorbelegt = {};
    box.textContent = ''; box.className = 'aw';
    if (seite === 'paket') { aendern = false; paket(); return; } if (seite === 'auswahl') { auswahl(); return; }
    var l = sichtbar(), i = Math.max(0, l.map(function (s) { return s[0]; }).indexOf(seite)), s = S[seite], neu = ungesehen(), fertigN = l.filter(function (x) { return !offenAuf(x[0]).length && neu.indexOf(x[0]) < 0; }).length;
    var k = el('div', 'aw-kopf'); k.appendChild(knopf('aw-zurueck', '← Zurück', function () { if (aendern) { seite = 'auswahl'; zeichnen('h'); } else if (i) { seite = l[i - 1][0]; zeichnen('h'); } else if (c.schliessen) c.schliessen(); })); if (c.kopf || (!i && !c.schliessen)) k.firstChild.hidden = true;
    var f = el('div', 'aw-balken'); f.setAttribute('role', 'img'); f.setAttribute('aria-label', fertigN + ' von ' + l.length + ' Themen fertig'); var v = el('span'); v.style.width = Math.round(100 * fertigN / l.length) + '%'; f.appendChild(v); k.appendChild(f); k.appendChild(el('span', 'aw-klein', fertigN + ' von ' + l.length)); box.appendChild(k);
    var h = el('h2', '', l[i][1]); h.tabIndex = -1; box.appendChild(h); var b = el('div', 'aw-inhalt'); box.appendChild(b); checkKarten(b); s.zeigen(b);
    var m = el('p', 'aw-meldung'); m.setAttribute('role', 'alert'); box.appendChild(m); box.appendChild(el('div', 'aw-trotzdem'));
    var u = el('div', 'aw-unten' + (s.rest ? ' ende' : '')); u.appendChild(knopf('aw-weiter', s.rest ? 'Weiter, sonst trifft nichts zu' : 'Weiter', function () { weiter(m); })); u.appendChild(knopf('aw-link', 'Später', function () { seite = aendern ? 'auswahl' : l[i + 1] ? l[i + 1][0] : 'paket'; zeichnen('h'); })); box.appendChild(u);
    var z = fokus === 'h' ? h : fokus === 'letzte' ? [].slice.call(b.querySelectorAll('[data-aw="vor"]')).pop() : fokus ? [].slice.call(b.querySelectorAll('[data-aw-id]')).filter(function (x) { return x.getAttribute('data-aw-id') === fokus; })[0] : null;
    if (z) { try { z.focus({ preventScroll: fokus !== 'letzte' }); } catch (e) { z.focus(); } } if (fokus === 'h') { try { if (c.kopf) window.scrollTo(0, 0); else box.scrollIntoView({ block: 'start' }); } catch (e) { /* alte WebView */ } }
  }
  function bestaetigen() { if (seite === 'wohnen') A().wohnungBestaetigt(c.akte); A().bestaetige(c.akte, seite, tag()); sichern(); seite = naechste(seite); zeichnen('h'); }
  function weiter(m) {
    Object.keys(vorbelegt).forEach(function (x) { var y = vorbelegt[x]; if (!String(y.o[y.id] || '').trim()) y.o[y.id] = y.wert; }); vorbelegt = {}; A().folgern(c.akte, tag(), privat); if (S[seite].fertig) S[seite].fertig();
    sichern(); var o = offenAuf(seite).filter(function (x) { return x.id !== 'wohnungPruefen'; }); // bestätigt erst, wenn sonst nichts fehlt oder die Person die Lücke bewusst lässt
    var hw = seite === 'haushalt' ? box.querySelector('[data-aw-weniger] button') : null; if (hw && !o.length) { hw.closest('.aw-check').classList.add('fehlt'); m.textContent = 'Beantworte zuerst die Frage zum Check.'; hw.focus(); return; }
    if (!o.length) { bestaetigen(); return; }
    if (S[seite].fertig || o.some(function (x) { return x.id === 'personGewechselt'; })) zeichnen(); // Folgefragen können neu dazugekommen sein
    m = box.querySelector('.aw-meldung');
    var erstes = null; o.forEach(function (x) {
      var n = [].slice.call(box.querySelectorAll('[data-aw="' + x.id + '"]')), ziel = null;
      if (n.length === 1) ziel = n[0]; else n.forEach(function (y) { if (!ziel && !String(y.value).trim()) ziel = y; }); if (!ziel && n.length) ziel = n[Math.min(x.person || 0, n.length - 1)];
      if (!ziel) { var w = [].slice.call(box.querySelectorAll('[data-aw-wahl="' + x.id + '"]')); ziel = w.filter(function (y) { return !y.querySelector('[aria-pressed="true"]'); })[0] || null; if (ziel) ziel = ziel.querySelector('button'); }
      if (x.id === 'einnahmen' && !x.grund) ziel = box.querySelector('[data-aw-geld="' + x.person + '"] button') || ziel;
      if (x.grund && x.grund !== 'umzug') ziel = box.querySelector('[data-aw-frage="' + x.id + '"] button');
      if (x.fakt) ziel = [].slice.call(box.querySelectorAll('[data-aw-fakt]')).filter(function (y) { return y.getAttribute('data-aw-fakt') === x.fakt; }).map(function (y) { return y.querySelector('button'); })[0] || ziel;
      if (!ziel && x.id === 'autos') ziel = [].slice.call(box.querySelectorAll('[data-aw-besitz="auto"] input')).filter(function (y) { return !/^(baujahr|km)$/.test(y.getAttribute('data-aw')) && !y.value.trim(); })[0] || box.querySelector('[data-aw-besitz="auto"] [data-aw="wert"]');
      if (/^besitz:/.test(x.id)) [].slice.call(box.querySelectorAll('[data-aw-besitz="' + x.id.slice(7) + '"]')).forEach(function (k) { var i = [].slice.call(k.querySelectorAll('input')), w = k.querySelector('.aw-wahl'); if (ziel || !i.some(function (y) { return y.value.trim(); })) return; ziel = i.filter(function (y) { return !y.value.trim(); })[0] || (w && !w.querySelector('[aria-pressed="true"]') ? w.querySelector('button') : null); });
      if (ziel) { if (ziel.tagName === 'INPUT') ziel.setAttribute('aria-invalid', 'true'); var e = ziel.closest('.aw-feld, .aw-wahl, .aw-wer, .aw-check, .aw-bekannt'); if (e) e.classList.add('fehlt'); erstes = erstes || ziel; } 
    });
    if (o.some(function (x) { return x.grund; })) { m.textContent = o.some(function (x) { return x.id === 'personGewechselt'; }) ? 'Auf dieser Karte steht jetzt ein anderer Vorname. Sag uns kurz, was stimmt. Bis dahin füllen wir nichts aus.' : o.some(function (x) { return x.id === 'umgezogen'; }) ? 'Sag zuerst, ob das eine andere Wohnung ist.' : o.some(function (x) { return x.bekannt; }) ? 'In einem anderen Antrag steht etwas anderes. Tippe an, auf wen es zutrifft, oder „Meine Antwort hier stimmt“.' : o.some(function (x) { return x.fakt; }) ? 'Im Check steht etwas anderes. Tippe an, auf wen es zutrifft, oder „Stimmt nicht mehr“.' : o.some(function (x) { return x.grund && x.id === 'Kindergeld'; }) ? 'Tippe bei „Kindergeld“ an, wer es bekommt. Bekommt es jemand außerhalb, wähle das oben aus.' : o.some(function (x) { return x.grund && x.id === 'andereLeistung'; }) ? 'Kindergeld ist beantragt. Tippe bei „andere Leistungen“ an, wer es beantragt hat.' : o.some(function (x) { return x.grund && x.id === 'konto'; }) ? 'Du hast eine IBAN eingetragen. Dann gehört auch das Konto zum Vermögen. Ist es das Konto von jemand anderem, trage oben den Namen ein.' : 'Zwei Antworten passen nicht zusammen. Schau die markierte Stelle noch einmal an.'; if (erstes) erstes.focus(); return; }
    // Keine Sackgasse: Was man nicht weiß, bleibt leer und steht am Ende in der Liste. Widersprüche müssen weg, Name, Geburtsdatum und Wohnform müssen da sein (davon hängen die Formulare ab).
    var tr = box.querySelector('.aw-trotzdem'); tr.textContent = ''; if (seite !== 'haushalt' && !o.some(function (x) { return x.grund || x.id === 'wohnen'; })) tr.appendChild(knopf('aw-link', 'Weiß ich gerade nicht, ich trage es später selbst ein', bestaetigen));
    var geld = seite === 'einnahmen' ? o.filter(function (x) { return x.id === 'einnahmen' && geldFehlt(x.person).length; }) : []; if (geld.length) { m.textContent = rufname(geld[0].person) + ': In einem anderen Antrag steht schon Geld (' + namenGeld(geldFehlt(geld[0].person)[0].wert) + '). Übernimm es oder tippe auf „Stimmt nicht mehr, keine Einnahmen“.'; if (erstes) erstes.focus(); return; }
    m.textContent = o.length === 1 ? 'Eine Angabe fehlt noch oder stimmt nicht.' : o.length + ' Angaben fehlen noch oder stimmen nicht.'; if (erstes) erstes.focus();
  }
  function name(x) { var n = FORMULAR[x.vordruck], p = x.person ? ' ' + rufname(x.person) : ''; return x.vordruck === 'WEP' ? n + p : n + (x.vordruck === 'KI' ? ':' + p : x.vordruck === 'EK' ? ' von ' + rufname(x.person || 0) : ''); }
  var PRTEXT = { m: 'männlich', w: 'weiblich', d: 'divers', k: 'keine Angabe' };
  // ---------- Für Lese-Blatt und Blatt zum Abschreiben (src/antrag-leseblatt.js) ----------
  // „Nein“ steht dort nur, wenn es wirklich gesagt ist: gespeicherte Antwort auf einer bestätigten Seite. Alles andere heißt „Noch offen“
  // awId: data-aw-id des Knopfs („Frage:Person“, Person -1 = der ganze Haushalt) → true, wenn die Frage für diese Person beantwortet ist
  function gesagt(awId) {
    var t = awId.split(':'), id = t[0], i = +t[1], p = i < 0 ? null : c.akte.personen[i], jn = function (o) { return /^(ja|nein)$/.test((o || {})[id] || ''); }; if (!p) return jn(c.akte.vermoegen);
    if (id === 'arbeit') return /^(ja|nein)$/.test(p.arbeit || ''); if (id === 'versicherungen') return (p.versicherungen || []).length > 0; if (id === 'elternteilTot') return /^(ja|nein)$/.test((p.jn || {}).elternteilAussen || '');
    if (Object.prototype.hasOwnProperty.call(EIN, id)) return (p.einnahmen || []).length > 0 && !(id === 'Kindergeld' && A().kindergeldOffen(c.akte, tag())) && !geldFehlt(i).some(function (y) { return y.wert.indexOf(id) >= 0; }); return jn(p.jn);
  }
  function istVorschlag(id, w) { return Object.keys(vorbelegt).some(function (x) { var y = vorbelegt[x]; return y.id === id && y.wert === w && !String(y.o[y.id] || '').trim(); }); }
  function leseDaten() {
    var a = c.akte, bl = blaetter(), un = ungesehen(), nr1 = privat ? A().privatPassend(a, JSON.parse(JSON.stringify(privat))) : null, offenWort = function (v) { return String(v || '').trim() || 'Noch offen'; }, da = {}; streit().forEach(function (x) { var s = seiteVon(x); if (un.indexOf(s) < 0) un.push(s); });
    var geschlecht = a.personen.map(function (p, i) { return bl[i] ? ['Geschlecht (' + rufname(i) + ')', PRTEXT[(((nr1 || {}).personen || {})[p.id] || {}).geschlecht] || '', i] : null; }).filter(function (z) { if (z && z[1]) da[z[2]] = true; return z && z[1]; });
    var haushalt = []; a.personen.forEach(function (p, i) { var n = rufname(i); haushalt.push([n, i ? ROLLE[p.rolle] : 'Du stellst den Antrag']); ['vor', 'nach', 'geb'].forEach(function (f) { haushalt.push([FELD[f] + ' (' + n + ')', offenWort(p[f])]); }); });
    // Beim Abschreiben trägt SoLo nichts ein: Konto und Nummern immer nennen, auch wenn sie gespeichert sind
    var hand = A().formulare(a, tag()).filter(function (x) { return FORMULAR[x.vordruck]; }).map(function (x) { var i = x.person || 0; return { titel: name(x), punkte: A().vonHand(a, x.vordruck, x.person, tag(), null).filter(function (y) { return y !== 'geschlecht' || !da[i]; }).map(function (y) { return (/^(KDU|VM)$/.test(x.vordruck) ? '' : rufname(i) + ': ') + (HAND[y] || 'Einzelheiten zu: ' + (FRAGE[y.slice(3)] || [y])[0]); }) }; });
    return { unbestaetigt: un, haushalt: haushalt, geschlecht: geschlecht, hand: hand };
  }
  // Freiwillig am Ende: spart das Eintragen von Hand. Falsch getippte Nummern erkennt SoLo an der Prüfziffer
  function ablage() { return { inhaber: privat.inhaber, iban: privat.iban, fuer: privat.fuer, personen: privat.personen }; }
  function privatKarte() {
    var gesagt = {}, bl = blaetter(), k = el('details', 'aw-karte aw-privat'); k.appendChild(el('summary', '', 'Konto und Nummern auch eintragen lassen')); if (privat && privat.offen) k.open = true;
    k.addEventListener('toggle', function () { if (privat) privat.offen = k.open; });
    k.appendChild(el('p', 'aw-klein', 'SoLo merkt sie sich verschlüsselt in deinem Ordner auf diesem Gerät, damit du sie für den nächsten Antrag nicht neu eingibst. Was du nicht zur Hand hast, lässt du leer.'));
    privat = privat || { personen: {} }; privat.personen = privat.personen || {};
    var merken = function () { if (c.speichernPrivat) c.speichernPrivat(ablage()); };
    var vorher = JSON.stringify(ablage()); A().privatPassend(c.akte, privat, true); if (JSON.stringify(ablage()) !== vorher) merken();
    // → true: Es ist offen, ob die Nummern noch zu diesem Menschen gehören. Dann erst fragen, nichts zeigen
    var geaendert = function (o, p, weg1) { if (o.fuer && !(A().menschKennt(o.fuer, p) && A().passung(o.fuer, p) === 'gleich') && JSON.stringify(o.fuer) !== JSON.stringify(A().wer(p))) k.appendChild(el('p', 'aw-klein aw-pruefen', 'Name oder Geburtsdatum wurde geändert. Prüfe, ob das hier noch zu ' + (String(p.vor || '').trim() || 'dieser Person') + ' gehört.')); else return false;
      k.open = true; k.appendChild(knopf('aw-chip', 'Ja, gehört noch dazu', function () { var f0 = o.fuer; menschAntwort(p, true, f0); o.fuer = A().wer(p); sichern(); merken(); zeichnen('h'); }));
      if (A().passung(o.fuer, p) !== 'unklar') return false; k.appendChild(knopf('aw-chip', 'Nein, eine andere Person', function () { weg1(); menschAntwort(p, false); sichern(); merken(); zeichnen('h'); })); return true; };
    var ktoOffen = geaendert(privat, c.akte.personen[0], function () { delete privat.iban; delete privat.inhaber; delete privat.fuer; });
    var f = function (o, id, text, pruef, falsch, p) {
      var w = el('div', 'aw-feld'), l = el('label', '', text), n = el('input'), m = el('p', 'aw-klein aw-falsch'); n.id = 'aw' + (++nr); l.htmlFor = n.id; m.id = n.id + 'm'; n.type = 'text'; n.setAttribute('autocomplete', 'off'); n.setAttribute('data-aw-privat', id); n.value = o[id] || '';
      var zeig = function () { var schlecht = !!n.value.trim() && !!pruef && !pruef(n.value); w.classList.toggle('fehlt', schlecht); m.textContent = schlecht ? falsch : ''; if (schlecht) { n.setAttribute('aria-invalid', 'true'); n.setAttribute('aria-describedby', m.id); } else { n.removeAttribute('aria-invalid'); n.removeAttribute('aria-describedby'); } };
      n.addEventListener('input', function () { o[id] = n.value; o.fuer = o.fuer || A().wer(p); merken(); }); n.addEventListener('change', zeig); w.appendChild(l); w.appendChild(n); w.appendChild(m); if (n.value) zeig(); return w;
    };
    if (!ktoOffen) { k.appendChild(f(privat, 'inhaber', 'Konto gehört (leer lassen, wenn es dein eigenes ist)', null, '', c.akte.personen[0])); k.appendChild(f(privat, 'iban', 'IBAN', A().iban, 'Diese IBAN stimmt nicht. Vergleiche sie mit deiner Bankkarte.', c.akte.personen[0])); }
    c.akte.personen.forEach(function (p, i) {
      if (!bl[i]) return; var o = privat.personen[p.id] = privat.personen[p.id] || {}; k.appendChild(el('h3', '', rufname(i)));
      if (geaendert(o, p, function () { delete privat.personen[p.id]; })) return; var frei = function (art, pruef) { return function (v) { return pruef(v) && !A().doppelt(privat, art, p.id); }; };
      k.appendChild(f(o, 'steuer', 'Steuer-ID (11 Ziffern)', frei('steuer', A().steuer), 'Diese Steuer-ID stimmt nicht oder steht schon bei einer anderen Person. Du findest sie zum Beispiel auf der Lohnabrechnung.', p));
      k.appendChild(f(o, 'rv', 'Rentenversicherungsnummer', frei('rv', A().rente), 'Diese Nummer stimmt nicht oder steht schon bei einer anderen Person. Sie hat 12 Zeichen und einen Buchstaben in der Mitte.', p));
      var w = el('fieldset', 'aw-wahl'); w.setAttribute('data-aw-geschlecht', i); w.appendChild(el('legend', '', 'Geschlecht')); var r = el('div', 'aw-reihe');
      Object.keys(PRTEXT).forEach(function (x) { var b = knopf('aw-chip', PRTEXT[x], function () { o.geschlecht = o.geschlecht === x ? '' : x; o.fuer = o.fuer || A().wer(p); merken(); [].slice.call(r.children).forEach(function (y) { y.setAttribute('aria-pressed', 'false'); }); b.setAttribute('aria-pressed', String(o.geschlecht === x)); }); b.setAttribute('aria-pressed', String(o.geschlecht === x)); r.appendChild(b); });
      w.appendChild(r); k.appendChild(w);
    });
    k.appendChild(knopf('aw-chip', 'Übernehmen', function () {
      // Falsche Nummer: erst am Feld zeigen, der zweite Tipp klappt zu; ins Formular kommt sie nie (Laientest 31.12.2026, Test [konto-falsch])
      [].slice.call(k.querySelectorAll('input[data-aw-privat]')).forEach(function (y) { y.dispatchEvent(new window.Event('change')); }); var falsch = [].slice.call(k.querySelectorAll('.fehlt input')).filter(function (y) { return gesagt[y.id] !== y.value; })[0]; if (falsch) { gesagt[falsch.id] = falsch.value; falsch.focus(); return; }
      privat.offen = false; zeichnen('h'); }));
    k.appendChild(knopf('aw-link', 'Konto und Nummern löschen', function () { if (this.textContent !== 'Wirklich löschen?') { this.textContent = 'Wirklich löschen?'; return; } privat = null; if (c.speichernPrivat) c.speichernPrivat(null); zeichnen('h'); })); return k;
  }
  // „← Angaben ändern“ am Schluss: alle Themen zum Antippen. Vorher ging es immer auf die erste Seite, und „Weiter“ sprang gleich zurück zum Schluss: An die Miete kam man nur mit zehnmal „Später“
  // (Laientest 31.12.2026, Test [aendern-auswahl]). Nach „Weiter“ kommt nur noch, was durch die Änderung offen ist, sonst wieder der Schluss
  var aendern = false;
  function auswahl() {
    aendern = true; var h = el('h2', '', 'Meine Angaben'), b = el('div', 'aw-inhalt'), k = el('div', 'aw-karte'), u = el('div', 'aw-unten'); h.tabIndex = -1; box.appendChild(h); box.appendChild(b); k.appendChild(el('p', '', 'Was möchtest du ändern?')); b.appendChild(k);
    var ul = el('ul', 'aw-auswahl'); sichtbar().forEach(function (s) { var li = el('li'), a = knopf('aw-link aw-thema', s[1], function () { seite = s[0]; zeichnen('h'); }); a.setAttribute('data-aw-thema', s[0]); li.appendChild(a); ul.appendChild(li); }); k.appendChild(ul);
    u.appendChild(knopf('aw-weiter', 'Zurück zum Antrag', function () { seite = 'paket'; zeichnen('h'); })); box.appendChild(u); try { h.focus({ preventScroll: true }); if (c.kopf) window.scrollTo(0, 0); else box.scrollIntoView({ block: 'start' }); } catch (e) { /* alte WebView */ }
  }
  function paket() {
    A().folgern(c.akte, tag(), privat);
    var o = offen(), un = ungesehen(), a = c.akte, alle = A().formulare(a, tag()), kann = alle.filter(function (x) { return FORMULAR[x.vordruck]; }), mehr = alle.filter(function (x) { return !FORMULAR[x.vordruck]; }); if (typeof AkteAnlagen !== 'undefined') mehr = AkteAnlagen.uh2Liste(a, mehr, tag()); // Vater lebt hier: kein UH2, wie bei „Weitere Anlagen“
    streit().forEach(function (x) { var s = seiteVon(x); if (un.indexOf(s) < 0) un.push(s); });
    var k = el('div', 'aw-kopf'); k.appendChild(knopf('aw-zurueck', '← Angaben ändern', function () { seite = 'auswahl'; zeichnen('h'); })); box.appendChild(k);
    var h = el('h2', '', o.length || un.length ? 'Fast fertig' : 'Dein Antrag ist vorbereitet'); h.tabIndex = -1; box.appendChild(h); var b = el('div', 'aw-inhalt'); box.appendChild(b);
    if (o.length) { var g = el('div', 'aw-karte aw-offen'); g.appendChild(el('h3', '', o.length === 1 ? 'Eine Angabe fehlt noch' : o.length + ' Angaben fehlen noch')); g.appendChild(el('p', '', un.length ? 'Sieh dir die offenen Seiten einmal an. Was du nicht weißt, darfst du überspringen.' : 'Diese Stellen bleiben im Formular leer. Du kannst sie jetzt ergänzen oder später von Hand eintragen.')); if (un.length) g.appendChild(knopf('aw-chip', 'Jetzt ansehen', function () { seite = naechste(null, true); zeichnen('h'); }));
      else sichtbar().forEach(function (x) { var n = offenAuf(x[0]).length; if (n) g.appendChild(knopf('aw-chip aw-luecke', x[1] + (n > 1 ? ' (' + n + ')' : ''), function () { seite = x[0]; zeichnen('h'); })); }); b.appendChild(g); }
    else if (un.length) { var g2 = el('div', 'aw-karte aw-offen'); g2.appendChild(el('h3', '', un.length === 1 ? 'Eine Seite ist noch nicht bestätigt' : un.length + ' Seiten sind noch nicht bestätigt')); g2.appendChild(el('p', '', 'SoLo hat dort etwas vorausgefüllt oder etwas hat sich geändert. Schau kurz drüber.')); g2.appendChild(knopf('aw-chip', 'Jetzt ansehen', function () { seite = naechste(); zeichnen('h'); })); b.appendChild(g2); }
    var miete = FB() && !un.length ? FB().mieteAnders({ a: a, privat: privat, tag: tag(), land: '' }, '*') : []; // zum Ansehen auf die Seite „Wohnung und Kosten“, dort stehen beide Beträge
    if (miete.length) { var gm = el('div', 'aw-karte aw-offen'); gm.setAttribute('data-aw-miete', ''); gm.appendChild(el('h3', '', 'Welche Miete stimmt?')); gm.appendChild(el('p', '', 'In einem anderen Antrag steht eine andere Miete.')); gm.appendChild(knopf('aw-chip', 'Jetzt ansehen', function () { seite = 'wohnen'; zeichnen('h'); })); b.appendChild(gm); }
    var m = el('p', 'aw-meldung'); m.setAttribute('role', 'status');
    var f = el('div', 'aw-karte'); f.appendChild(el('h3', '', kann.length + ' Formulare')); kann.forEach(function (x) {
      var z = el('details', 'aw-form'); z.setAttribute('data-aw-form', x.vordruck + (x.person || '')); z.appendChild(el('summary', '', name(x))); z.appendChild(el('p', 'aw-klein', 'Das trägst du selbst ein:')); var ul = el('ul');
      A().vonHand(a, x.vordruck, x.person, tag(), privat).forEach(function (y) { ul.appendChild(el('li', '', HAND[y] || 'Einzelheiten zu: ' + (FRAGE[y.slice(3)] || [y])[0])); }); z.appendChild(ul); z.appendChild(knopf('aw-link', 'Nur dieses Formular speichern', function () { if (un.length) { m.textContent = 'Sieh dir zuerst die offenen Seiten an. Oben auf „Jetzt ansehen“ tippen.'; return; } speichern([x], m); })); f.appendChild(z);
    }); b.appendChild(f);
    if (mehr.length) { var z = el('div', 'aw-karte'); z.appendChild(el('h3', '', 'Diese Formulare brauchst du auch')); var geht = !!c.anlagen && mehr.some(function (x) { return /^(VE|UH1|UH2|UH3|SV|HG|BB)$/.test(x.vordruck); }); z.appendChild(el('p', 'aw-klein', geht ? 'Speichere zuerst die Formulare oben. Danach füllt SoLo auch diese Blätter aus, soweit es sie kennt.' : 'SoLo füllt sie noch nicht aus. Du bekommst sie beim Jobcenter.')); var ul = el('ul'); mehr.forEach(function (x) { ul.appendChild(el('li', '', x.mitbewohner ? 'Für Mitbewohner: Frag das Jobcenter, welche Anlage nötig ist' : ZUSATZ[x.vordruck] + ' (' + rufname(x.person || 0) + ')' + (x.vielleicht ? ', nur ' + x.vielleicht : ''))); }); z.appendChild(ul); if (geht) z.appendChild(knopf('aw-chip aw-anlagen', 'Weitere Anlagen ausfüllen', function () { c.anlagen(); })); b.appendChild(z); }
    var kontoStreit = streit().some(function (x) { return x.id === 'konto' && !x.fakt; }); if (kontoStreit) privat.offen = true;
    if (!un.length || kontoStreit) b.appendChild(privatKarte()); // bei diesem Widerspruch muss die IBAN erreichbar bleiben (Prüfer-Fund N1)
    b.appendChild(el('p', '', 'Lies alles einmal durch. Du unterschreibst den Antrag, nicht SoLo.'));
    var u = el('div', 'aw-unten'); u.appendChild(knopf('aw-weiter', 'Alles in einer Datei zum Drucken', function () { if (un.length) { m.textContent = 'Sieh dir zuerst die offenen Seiten an. Oben auf „Jetzt ansehen“ tippen.'; return; } speichern(kann, m, true); }));
    b.appendChild(knopf('aw-link', 'Lieber ' + kann.length + ' einzelne Dateien, die ich am Gerät weiter ausfüllen kann', function () { if (un.length) { m.textContent = 'Sieh dir zuerst die offenen Seiten an. Oben auf „Jetzt ansehen“ tippen.'; return; } speichern(kann, m); })); box.appendChild(m); box.appendChild(u); h.focus();
  }
  // Fehlende Vordrucke zuerst holen (src/antragsweg-app.js: Seite „Formulare vom Amt holen“), danach zurück aufs Paket und sofort weiter
  function speichern(liste, m, eine, geklaert) {
    A().folgern(c.akte, tag(), privat); // Konto und Nummern können eben erst eingetragen worden sein
    if (streit().length) { if (privat) privat.offen = false; zeichnen(); box.querySelector('.aw-meldung').textContent = 'Eine Frage ist noch offen oder zwei Antworten passen nicht zusammen. Tippe oben auf „Jetzt ansehen“.'; return null; }
    if (c.abgleich && !geklaert && c.abgleich(function () { seite = 'paket'; zeichnen(); speichern(liste, box.querySelector('.aw-meldung'), eine, true); })) return null; // Widerspruch zum Check zuerst klären (src/antragsweg-app.js)
    var ctx = c; if (!c.vordrucke) return fuellenAlle(liste, m, eine);
    return c.vordrucke(liste.map(function (x) { return x.vordruck; }), function () { if (ctx !== c) return null; seite = 'paket'; zeichnen(); return fuellenAlle(liste, box.querySelector('.aw-meldung'), eine); });
  }
  // Nacheinander füllen; Fall gewechselt → Rest verwerfen (docs/ASYNC-WEGE.md)
  function fuellenAlle(liste, m, eine) {
    var n = ++lauf, ctx = c, v = c.vorgang ? c.vorgang() : '', stand = JSON.parse(JSON.stringify(c.akte)), geheim = privat ? JSON.parse(JSON.stringify(privat)) : null, t = tag(), fertig = 0, gemacht = [], ohneSchrift = false, fehlt = [], stapel = [], luecken = offen().length;
    var gilt = function () { return n === lauf && ctx === c && v === (c.vorgang ? c.vorgang() : ''); };
    m.textContent = 'Formulare werden ausgefüllt …';
    var namen = {}; liste.forEach(function (x) { namen[x.vordruck + (x.person || '')] = name(x); });
    var fest = null, FP = typeof FormularePaket !== 'undefined' ? FormularePaket : node ? require('./formulare-paket.js') : null, H = typeof FragenHauptantrag !== 'undefined' ? FragenHauptantrag : node ? require('./hauptantrag-fragen.js') : null, HT = H && Object.assign({}, H, { lauf: function (y) { if (AN()) AN().hauptAufraeumen(y); } });
    // Fehlt noch etwas, kommt nur ins Formular, was feststeht (src/formulare-paket.js). Hier sind alle Seiten bestätigt, deshalb zählt auch, was SoLo vorausgefüllt hat
    var festes = function (x) { if (!fest) return A().eintraege(stand, x.vordruck, x.person || 0, t).concat(A().privatEintraege(stand, geheim, x.vordruck, x.person || 0, t)); var f = fest.gesperrt ? null : fest.formulare.filter(function (y) { return y.key === FP.formKey(x); })[0]; if (!f || f.unsicher) throw Object.assign(new Error('offen'), { code: 'offen' }); return f.liste; };
    return Promise.all([ctx.pdf.lib(), ctx.pdf.schrift ? ctx.pdf.schrift().catch(function () { ohneSchrift = true; return null; }) : null]).then(function (r) { return !luecken ? r : FP.langsam({ T: HT, e: { a: stand, privat: geheim || { personen: {} }, tag: t, land: '', form: '' }, tabellen: [] }, gilt, node).then(function (s) { fest = s; return r; }); }).then(function (r) {
      return liste.reduce(function (vor, x) { return vor.then(function () {
        if (!gilt()) return null; var fa = P().FASSUNGEN.filter(function (f) { return f.vordruck === x.vordruck; })[0], nm = namen[x.vordruck + (x.person || '')];
        return ctx.pdf.vordruck(x.vordruck).then(function (roh) { if (!roh) { fehlt.push(nm); return null; } return (ctx.pdf.fuellen || P().fuellen)(r[0], roh, fa.id, festes(x), r[1] || {}).then(function (b) { if (!gilt()) return null; fertig++; gemacht.push(x); if (eine) { stapel.push(b); return null; } return ctx.pdf.ausgeben(b, (nm.replace(/[ÄÖÜäöüß]/g, function (z) { return { 'Ä': 'Ae', 'Ö': 'Oe', 'Ü': 'Ue', 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss' }[z]; }).replace(/[^A-Za-z0-9]+/g, '-') + '.pdf')); }); })
          .catch(function (e) { fehlt.push(nm + (e && e.code === 'offen' ? ' (erst die offenen Fragen beantworten)' : e && e.code === 'zuLang' ? ' (zu lang: „' + String((A().eintraege(stand, x.vordruck, x.person || 0, t).filter(function (y) { return y.feld === e.feld; })[0] || {}).wert || '').slice(0, 40) + '“)' : e && e.code === 'zeichen' && ohneSchrift ? ' (besondere Buchstaben im Namen: SoLo kann sie gerade nicht eintragen)' : '')); });
      }); }, Promise.resolve()).then(function () { if (!eine || !stapel.length || !gilt()) return null; return P().zusammen(r[0], stapel).then(function (b) { return gilt() ? ctx.pdf.ausgeben(b, fehlt.length || luecken ? 'Antrag-unvollstaendig.pdf' : 'Antrag-komplett.pdf') : null; }); });
    }).then(function () { if (gilt() && c.erzeugt && gemacht.length) c.erzeugt(null, gemacht, { a: stand, privat: geheim, tag: t }); if (gilt()) m.textContent = (fertig ? fertig + (fertig === 1 ? ' Formular' : ' Formulare') + (eine ? ' in einer Datei gespeichert.' : ' gespeichert.') : '') + (fehlt.length ? ' Nicht geklappt: ' + fehlt.join(', ') + '.' : ''); }, function () { if (gilt()) m.textContent = 'Das hat nicht geklappt. Versuch es noch einmal.'; });
  }
  function oeffnen(ziel, ctx, s) { aendern = false; c = ctx; box = ziel; lauf++; privat = c.privat ? JSON.parse(JSON.stringify(c.privat)) : null; if (!c.akte.personen || !c.akte.personen.length) Object.assign(c.akte, A().leer()); A().kennungen(c.akte); if (c.check && !(AN() && AN().hauptOffene(c.akte).length)) A().ausCheck(c.akte, c.check.state, c.check.person, c.check.teile, tag()); A().wohnungOhneMerker(c.akte); weg = null; if (AN()) AN().hauptAufraeumen(c.akte); einstieg = seite = s || naechste(); zeichnen('h'); }
  // Eine Seite zurück; false auf der ersten Seite und auf dem Paket (dann schließt die App das Blatt)
  function zurueck() {
    if (!c || !box || seite === 'paket') return false; if (aendern && !(AN() && AN().hauptOffene(c.akte).length) /* erst klären, wer es ist: sonst käme immer dieselbe Seite, dann schließt „Zurück“ wie bisher */) { seite = seite === 'auswahl' ? 'paket' : 'auswahl'; zeichnen('h'); return true; }
    if (seite === einstieg) return false; // hier kam die Person herein: „Zurück“ führt dorthin, woher sie kam, nicht auf eine Seite davor, die sie nie offen hatte (Fund 28.12.2026)
    var l = sichtbar().map(function (s) { return s[0]; }), i = l.indexOf(seite); if (i < 1) return false;
    seite = l[i - 1]; zeichnen('h'); return true;
  }
  function privatNeu(p) { if (!c) return; var offen0 = privat && privat.offen; privat = p ? JSON.parse(JSON.stringify(p)) : null; if (privat && offen0) privat.offen = true; }
  function zuruecksetzen() { lauf++; aendern = false; privat = null; weg = null; if (box) box.textContent = ''; c = null; box = null; }
  return { privatNeu: privatNeu, oeffnen: oeffnen, zuruecksetzen: zuruecksetzen, zurueck: zurueck, gehe: function (s) { if (c && (s === 'paket' || s === 'auswahl' || S[s])) { aendern = false; seite = s; zeichnen('h'); } }, FRAGE: FRAGE, SEITEN: SEITEN, EIN: EIN, HAND: HAND, ZUSATZ: ZUSATZ, seite: function () { return seite; }, gesagt: gesagt, istVorschlag: istVorschlag, leseDaten: leseDaten, sichtbar: function () { return c ? sichtbar().map(function (s) { return s[0]; }) : []; } };
})();
if (typeof module !== 'undefined') module.exports = Antragsweg;
