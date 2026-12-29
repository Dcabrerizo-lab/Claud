// Fertiger Antrag ohne amtliches Formular: Brief + „Angaben zum Antrag“ + Liste der Unterlagen, eine PDF zum Unterschreiben und Abgeben (Entscheidung David 25.12.2026, 23:33).
// Rein, ohne DOM und Speicher. Stufen und Belege: docs/ANTRAGSFORM.md. Nie „gilt sicher als Antrag“; Datum und Unterschrift bleiben immer leer; Offenes heißt „wird nachgereicht“, nie „nein“.
//  A = reicht in der Regel · B = sichert den Anfang, das Formular kommt möglicherweise nach · C = nicht als Antrag anbieten (dann bleibt das Blatt zum Abschreiben)
//  bauen(o)  → [{ name, stufe, brief: { absender, empfaenger, betreff, absaetze, gruss, anlage }, gruppen: [{ titel, zeilen: [[Name, Wert | '']] }], frage, unterlagen, unterschriften, dateiname }] oder []
//  pdf(L, d, schrift) → Promise<Bytes>; Fehler mit code 'zeichen', wenn ein Zeichen in keiner Schrift steht (nie still weglassen)
// Test: test/test-antrag-fertig.js [antrag-fertig]
var AntragFertig = (function () {
  'use strict';
  /* global Akte, OrtGeheim, WohngeldAntrag */
  var node = typeof module !== 'undefined' && typeof require === 'function', K = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, NACH = 'wird nachgereicht', FRUEH = ' ab dem frühestmöglichen Zeitpunkt';
  var OG = function () { return typeof OrtGeheim !== 'undefined' ? OrtGeheim : require('./ort-geheim.js'); }, WG = function () { return typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : node ? require('./wohngeld-antrag.js') : null; };
  var GEHEIM = 'vertraulich, teile ich gesondert mit';
  var SATZ_AMT = 'Brauchen Sie die Angaben auf Ihrem Formular, schicken Sie es mir bitte zu. Bitte bestätigen Sie mir den Eingang dieses Antrags.';
  // Was SoLo der Person sagt (Wortlaut aus docs/ANTRAGSFORM.md)
  var ZAEHLT = ' Dann zählt der Tag, an dem er ankommt.', B1 = 'Unterschreib diesen Antrag und gib ihn gleich ab.', B2 = ' Möglicherweise schickt dir das Amt noch sein eigenes Formular. Füll es dann schnell aus, deine Angaben hast du hier schon. Heb einen Nachweis über die Abgabe auf.';
  var TEXT = { A: 'Dein Antrag ist fertig. Unterschreib ihn und gib ihn ab. Die Familienkasse kann noch Unterlagen verlangen oder dich bitten, den Antrag online oder auf ihrem Formular zu stellen.', B: B1 + ZAEHLT + B2, OHNETAG: B1 + B2,
    BAFOEG: 'Unterschreib diesen Brief und gib ihn noch in diesem Monat ab. BAföG gibt es frühestens ab dem Monat, in dem er beim Amt ankommt. Die Formblätter musst du noch abgeben.', ALG: 'Hier hilft kein Brief. Melde dich online oder persönlich bei der Agentur für Arbeit arbeitslos, spätestens am ersten Tag ohne Arbeit.', WBSBB: 'Dafür gibt es ein festes Formular. Das Amt verlangt es.', MONATE: 'Für einen Antrag ohne Formular fehlen noch die Lebensmonate, für die ihr Elterngeld möchtet.' };
  // Je Fragen-Tabelle: betreff, was („Hiermit beantrage ich …“), stelle (Art der Stelle, wenn die Anschrift nicht sicher ist)
  var LEISTUNG = {
    kindergeld: { betreff: 'Antrag auf Kindergeld', was: 'Kindergeld', kinder: 'kg', ab: true, stelle: 'Familienkasse der Bundesagentur für Arbeit' },
    kinderzuschlag: { betreff: 'Antrag auf Kinderzuschlag', was: 'Kinderzuschlag', kinder: 'kiz', ab: true, stelle: 'Familienkasse der Bundesagentur für Arbeit' },
    wohngeld: { betreff: 'Antrag auf Wohngeld (Mietzuschuss)', was: 'Wohngeld (Mietzuschuss)', ab: true, stelle: 'Wohngeldstelle meiner Stadt, meiner Gemeinde oder meines Landkreises' },
    wbs: { betreff: 'Antrag auf einen Wohnberechtigungsschein', was: 'einen Wohnberechtigungsschein für meinen Haushalt', stelle: 'Wohnungsamt meiner Stadt, meiner Gemeinde oder meines Landkreises' },
    unterhaltsvorschuss: { betreff: 'Antrag auf Unterhaltsvorschuss', was: 'Unterhaltsvorschuss', kinder: 'uvg', ab: true, stelle: 'Jugendamt, Unterhaltsvorschusskasse' },
    bildung: { betreff: 'Antrag auf Leistungen für Bildung und Teilhabe', was: 'Leistungen für Bildung und Teilhabe', kinder: 'but', stelle: 'Stelle für Bildung und Teilhabe' },
    ausweis: { betreff: 'Antrag auf Feststellung einer Behinderung', was: 'die Feststellung einer Behinderung und des Grades der Behinderung sowie einen Schwerbehindertenausweis, wenn die Voraussetzungen vorliegen', jePerson: true, stelle: 'Versorgungsamt oder zuständige Stelle meines Landes' },
    elterngeld: { betreff: 'Antrag auf Elterngeld', was: 'Elterngeld für die angegebenen Lebensmonate', stelle: 'Elterngeldstelle' },
    rundfunk: { betreff: 'Antrag auf Befreiung vom Rundfunkbeitrag oder Ermäßigung', was: 'die Befreiung von der Rundfunkbeitragspflicht oder die Ermäßigung des Beitrags. Der Grund steht in den Angaben zum Antrag', stelle: 'ARD ZDF Deutschlandradio Beitragsservice', sicher: ['ARD ZDF Deutschlandradio Beitragsservice', '50656 Köln'] },
    bafoeg: { betreff: 'Antrag auf Ausbildungsförderung (BAföG)', was: 'Ausbildungsförderung nach dem BAföG', ab: true, jePerson: true, nurBrief: true, stelle: 'Amt für Ausbildungsförderung' },
    bab: { betreff: 'Antrag auf Berufsausbildungsbeihilfe', was: 'Berufsausbildungsbeihilfe', ab: true, jePerson: true, stelle: 'Agentur für Arbeit' },
    abg: { betreff: 'Antrag auf Ausbildungsgeld', was: 'Ausbildungsgeld', ab: true, jePerson: true, stelle: 'Agentur für Arbeit' },
    sozialhilfe: { betreff: 'Antrag auf Leistungen nach dem SGB XII', was: 'Grundsicherung im Alter und bei Erwerbsminderung, hilfsweise Hilfe zum Lebensunterhalt,', ab: true, stelle: 'Sozialamt meiner Stadt oder meines Landkreises' },
    asylbewerberleistungen: { betreff: 'Antrag auf Leistungen nach dem Asylbewerberleistungsgesetz', was: 'Leistungen nach dem Asylbewerberleistungsgesetz', ab: true, stelle: 'Sozialamt oder Landratsamt' },
    weiterbewilligung: { betreff: 'Antrag auf Weiterbewilligung von Grundsicherungsgeld', was: 'die Weiterbewilligung der Leistungen zur Sicherung des Lebensunterhalts nach dem SGB II für mich und meine Bedarfsgemeinschaft', stelle: 'Jobcenter' }
  };
  // Zeilen, die der Person etwas sagen oder nur ins amtliche Formular gehören. Sie stehen nie im Antrag ans Amt
  var NUR_PERSON = /^(Zu diesem Blatt|Was du zuerst tust|Bitte beachten|Hinweise?|Musst du noch machen|Nur wenn es zutrifft)/, NIE = /einwillig|schweigepflicht|entbind|datenweitergabe|vollmacht erteil/i, STEUER = /steuer-?(id|identifikation)/i;
  var SEITEN = [[/^Angaben zu dir$|^Zur Person$/, 'Antragstellende Person'], [/(^|: )Dein Haus oder deine Wohnung$/, '$1Haus oder Wohnung'], [/(^|: )Deine? /, '$1'], [/(^|: )Euer Zuhause$/, '$1Wohnen'], [/^Wer lebt bei dir\?$|^Wer bei dir lebt$/, 'Personen im Haushalt'], [/^Wo wohn(st du|t ihr)\?$/, 'Anschrift'], [/ bei dir\?/, '?']];
  // Zwei Zeilen im Blatt zum Unterhaltsvorschuss sprechen die Person an
  var NAMEN = { 'Bist du Mutter oder Vater dieses Kindes (auch durch Adoption)?': 'Antragstellende Person ist Mutter oder Vater (auch durch Adoption)', 'Lebst du mit dem anderen Elternteil zusammen?': 'Lebt mit dem anderen Elternteil zusammen' };
  // Anträge, deren Angaben aus den Fragen stammen: fürs Amt ein Stichwort statt der Du-Frage. Nur, wo der Sinn gleich bleibt; sonst bleibt die Frage stehen.
  // Kürzel der Frage → Stichwort oder [[Muster der Frage, Stichwort] …] (kein Muster passt: Frage bleibt). „jemand von euch“ meint je Antrag andere Personen und bleibt deshalb als Frage
  var ICH = 'der antragstellenden Person', NICHT_EUCH = /^(?!.*jemand von euch)/, STICHWORT = {
    '': { familienstand: 'Familienstand', familienstandSeit: 'Familienstand seit', getrenntSeit: 'Familienstand seit', beziehung: 'Verwandtschaft mit ' + ICH, wohnen: 'Wohnverhältnis', personenWohnung: 'Personen in der Wohnung', pauschal: 'Miete laut Mietvertrag', grundmiete: 'Miete im Monat ohne Nebenkosten und Heizung', nebenkosten: 'Nebenkosten im Monat ohne Heizung', heizkosten: 'Heizkosten im Monat', pauschalmiete: 'Miete im Monat mit allen Kosten', sonstigeKosten: 'Weitere Wohnkosten jeden Monat', sonstigerBetrag: 'Weitere Wohnkosten im Monat', warmwasser: 'Warmes Wasser', entbindung: 'Voraussichtlicher Geburtstermin', zuMir: 'Verhältnis zu ' + ICH, zuPartner: 'Verhältnis zur Partnerin oder zum Partner ' + ICH },
    kindergeld: { anderer: [[/über den anderen Elternteil/, 'Anderer Elternteil']], beiMir: 'Wohnt bei ' + ICH, status: [[/^Was gilt beim Kindergeld/, 'Kindergeld für dieses Kind']], vorher: [[NICHT_EUCH, 'Früher schon Kindergeld für dieses Kind beantragt oder bekommen']], arbeitAusland: [[NICHT_EUCH, 'Arbeit außerhalb von Deutschland in den letzten 5 Jahren']], auslandGeld: [[NICHT_EUCH, 'Anspruch auf Geld für dieses Kind von einer Behörde im Ausland oder von der EU in den letzten 5 Jahren']], oeffentlich: [[NICHT_EUCH, 'Arbeit im öffentlichen Dienst']], ba: [[/deine Arbeitsstelle/, 'Arbeitsstelle ist die Bundesagentur für Arbeit oder ein Jobcenter']], bund: [[/deine Arbeitsstelle/, 'Arbeitsstelle ist eine Einrichtung des Bundes']],
      entsandt: [[NICHT_EUCH, 'Arbeit in Deutschland im Auftrag eines Arbeitgebers mit Sitz im Ausland in den letzten 5 Jahren']], stelleAusland: [[NICHT_EUCH, 'Arbeit in Deutschland für einen anderen Staat oder Zugehörigkeit zu den NATO-Streitkräften in den letzten 5 Jahren']] },
    kinderzuschlag: { abwesend: 'Aufenthalt in der übrigen Zeit', ausbildung: 'Zurzeit in Schul- oder Berufsausbildung oder im Studium', aus: [[/in den letzten 6 Monaten vor dem Antragsmonat/, 'Ausgaben in den letzten 6 Monaten vor dem Antragsmonat'], [/in den 6 Monaten vor dem neuen Zeitraum/, 'Ausgaben in den 6 Monaten vor dem neuen Zeitraum']], ein: [[/in den letzten 6 Monaten vor dem Antragsmonat/, 'Einnahmen in den letzten 6 Monaten vor dem Antragsmonat'], [/in den 6 Monaten vor dem neuen Zeitraum/, 'Einnahmen in den 6 Monaten vor dem neuen Zeitraum']], ferienjob: 'Geht zur Schule und hat das Geld in den Schulferien verdient', anwesend: [[/^Wohnt .* ständig bei dir\?$/, 'Wohnt ständig bei ' + ICH]], schwanger: [[/^Geht es (?:um|bei (?!euch))/, 'Schwangerschaft']], belege: 'Beigelegte Nachweise zur Wohnung', einzug: 'Einzug am', elternteil: 'Der andere leibliche Elternteil lebt', ferienZeit: 'Zeitraum des Ferienjobs', frueher: [[/geboren\?$/, 'Bei der Geburt ein anderer Nachname'], [/früher/, 'Früher ein anderer Nachname']], frueherName: [[/bei der Geburt/, 'Nachname bei der Geburt'], [/früher/, 'Früherer Nachname']], kgAn: [[/Kindergeld/, 'Kindergeld für dieses Kind bekommt']], km: 'Kilometer mit dem Auto zur Arbeit', tage: 'Tage in der Woche mit dem Auto zur Arbeit', kurzDa: 'Einzug in diesem oder im letzten Jahr', laeuft: 'Zurzeit schon Kinderzuschlag', lohnNachweis: 'Nachweis über den Lohn',
      mehrbedarf: [[NICHT_EUCH, 'Mehrbedarf soll zählen']], staendig: 'Lebt immer bei ' + ICH, stationaer: 'Zurzeit in einer stationären Einrichtung', selbstNachweis: 'Weitere Nachweise zur selbständigen Arbeit liegen bei', verhMir: 'Verwandtschaft mit ' + ICH },
    wohngeld: { anzahlAendert: 'Einzug, Auszug oder Geburt in den nächsten Monaten', brutto: 'Einnahmen', einmalig: 'Einmalige Einnahmen in den letzten oder nächsten 12 Monaten', einnahmenAendern: 'Änderung der Einnahmen im Haushalt in den nächsten 12 Monaten', einzug: 'Einzug in die neue Wohnung am', erwerb: 'Zurzeit', flaeche: 'Wohnfläche in Quadratmetern', gefoerdert: 'Sozialwohnung mit begrenzter Miete', gesamtmiete: 'Miete im Monat insgesamt', geschwisterArt: 'Verwandtschaft mit ' + ICH + ', genauer', ichBin: 'Wohnverhältnis in dieser Wohnung', mieteAendert: 'Änderung der Miete in den nächsten 12 Monaten', mietzuschussAndere: 'Jemand oder eine Stelle zahlt einen Teil der Miete', mitVerwandt: 'Verwandt mit ' + ICH + ' oder deren Partnerin oder Partner', neuStr: 'Neue Wohnung: Straße', neuNr: 'Neue Wohnung: Hausnummer', neuPlz: 'Neue Wohnung: Postleitzahl', neuOrt: 'Neue Wohnung: Ort', nichtHaushalt: 'In der Wohnung leben Menschen, die nicht zum Haushalt gehören', schonDa: 'Wohnt schon in der Wohnung, für die Wohngeld beantragt wird', unterhaltOffen: 'Unterhalt für jemanden im Haushalt wird nicht oder zu wenig gezahlt', unterhaltZahlen: 'Jemand im Haushalt zahlt Unterhalt', vermieterVerwandt: 'Verwandt mit der Vermieterin oder dem Vermieter', vermoegenHoch: [[/habt ihr zusammen/, 'Vermögen des Haushalts zusammen'], [/hast du/, 'Vermögen']], 'enthalten:heizung': 'In der Miete enthalten', wohnArt: 'Miete oder Eigentum', eLage: 'Art des Eigentums', gefoerdertEigen: 'Haus oder Wohnung mit öffentlichem Geld gefördert', eAllein: 'Alleiniges Eigentum', eMit: 'Weitere Personen, denen das Haus oder die Wohnung gehört', eLast: 'Laufende Kosten für das Haus oder die Wohnung', eKredit: 'Kredit für das Haus oder die Wohnung wird abgezahlt', eKredite: 'Kredite', eErsetzt: 'Kredit durch einen anderen ersetzt', eErsatz: 'Alter Kredit beim Wechsel', eVers: 'Versicherung oder Bausparvertrag, um den Kredit zurückzuzahlen', eVersicherung: 'Versicherung oder Bausparvertrag für den Kredit',
      eAufwand: 'Weitere Kosten für das Haus oder die Wohnung', eGarage: 'Platz für das Auto', eAendert: 'Änderung der Kosten in den nächsten 12 Monaten', eAenderungen: 'Änderungen der Kosten', eNutzung: 'Andere Nutzung der Wohnfläche', eUeberWohnt: 'Überlassene Räume sind bewohnt', 'eAufwandB:grund': 'Grundsteuer', 'eAufwandB:verw': 'Kosten der Verwaltung', 'eAufwandB:erbb': 'Erbbauzins', 'eAufwandB:buerg': 'Kosten der Bürgschaft', 'eAufwandB:nutz': 'Nutzungsentgelt', 'eAufwandB:waerme': 'Kosten der Wärme von einer Firma', 'eAufwandB:rente': 'Rente oder regelmäßige Zahlung für das Eigentum', 'eGaragen:gg': 'Garagen', 'eGaragen:gs': 'Stellplätze',
      'eFlaechen:beruf': 'Quadratmeter nur für Beruf oder Gewerbe', 'eFlaechen:ueber': 'Quadratmeter, die anderen überlassen sind', 'eFlaechen:mit': 'Quadratmeter, die andere mitbewohnen', eEntgelt: 'Einnahmen für überlassene oder mitbewohnte Räume', 'enthalten:anDritte': 'Wohnkosten, die direkt an andere und nicht an den Vermieter gezahlt werden' },
    weiterbewilligung: { absehbar: 'Absehbare Änderungen', absehbarText: 'Andere absehbare Änderung', absetzung: 'Ausgaben für Arbeit oder Versicherungen geändert', absetzungen: 'Geänderte Ausgaben', aenderungen: 'Änderungen', ag: 'Arbeitgeber', andereArt: 'Andere Einnahmen', anspruchDritte: 'Ansprüche gegen andere', arbeit: 'Zurzeit angestellt', autos: 'Fahrzeuge', bgNr: 'Nummer der Bedarfsgemeinschaft', ehrenamt: 'Geld für ein Ehrenamt', ehrenaemter: 'Ehrenamt, für das es Geld gab', eigentum: 'Kosten für das eigene Haus oder die eigene Wohnung', einnahmen: 'Einnahmen außer Lohn', ende: 'Jetziger Bescheid gilt bis', kinderEinkommen: 'Eigenes Geld eines Kindes unter 15', kinderLeistungen: 'Leistungen der Kinder unter 15', kinderSozial: 'Weitere Leistungen für ein Kind unter 15', lohn: 'Lohn im Monat', selbstJetzt: 'Selbständig', unfall: 'Schon einmal durch andere verletzt', vergangen: 'Änderungen, die das Jobcenter noch nicht weiß', verhaeltnis: 'Verwandt oder verbunden mit ' + ICH, zweiteStelle: 'Zweite Arbeitsstelle' }
  };
  STICHWORT.weiterbewilligung.eigenheim = [[/^Was davon habt ihr zusammen/, 'Besitz der Bedarfsgemeinschaft'], [/^Was davon hast du/, 'Besitz']];
  // namen: Vornamen der übrigen Personen. Nennt die Frage jemanden und die Überschrift nicht, kommt der Name dazu
  function stichwort(antrag, z, namen) {
    var hat = function (o) { return !!o && Object.prototype.hasOwnProperty.call(o, z.id); }, s = !z.id ? null : hat(STICHWORT[antrag]) ? STICHWORT[antrag][z.id] : hat(STICHWORT['']) ? STICHWORT[''][z.id] : null, t = txt(z.name); var geld = /^(.+): Wer zahlt das Geld, und wie viel im Monat\?$/.exec(t); if (geld && !s) return geld[1] + ': Stelle und Betrag im Monat'; if (Array.isArray(s)) s = (s.filter(function (x) { return x[0].test(t); })[0] || [])[1]; if (!s) return t;
    var wer = namen.filter(function (n) { return n && t.indexOf(n) >= 0 && txt(z.gruppe).indexOf(n) < 0; }); return s + (wer.length ? ' (' + wer.join(', ') + ')' : '');
  }
  // Antworten und Schriftstücke, die die Person ansprechen: fürs Amt ohne „du“ und „ihr“
  var ANTWORT = [['Unterhalt für dich selbst', 'Unterhalt für die eigene Person'], ['Miete, die jemand an euch zahlt', 'Einnahmen aus Vermietung'], ['Bekommst du Geld für die Räume?', 'Geld für die Räume:'], ['Hast du eine feste Wohnung?', 'Feste Wohnung:'], ['Zahlst du an andere?', 'Zahlung an andere:'], ['Vermietest du eine Garage an andere?', 'Vermietung an andere:'], ['Vermietest du einen Stellplatz an andere?', 'Vermietung an andere:'], ['Hast du die Garage mit einem der Kredite bezahlt?', 'Mit einem der Kredite bezahlt:'], ['Hast du den Stellplatz mit einem der Kredite bezahlt?', 'Mit einem der Kredite bezahlt:'], ['mit dem du Unterhalt gefordert hast', 'mit dem ich Unterhalt gefordert habe']];
  function neutral(t) { ANTWORT.forEach(function (x) { t = t.split(x[0]).join(x[1]); }); return t; }
  function gruppe(t) { t = txt(t); SEITEN.forEach(function (x) { t = t.replace(x[0], x[1]); }); return t || 'Weitere Angaben'; }

  function voll(p) { return txt(txt((p || {}).vor) + ' ' + txt((p || {}).nach)); }
  // Kinder im Satz „für …“: Ein Kind ohne Namen fällt nie weg und lässt keine Lücke (Prüfung 7a71dbad, N1). Nur der Nachname zählt nicht als Name: „für Beispiel“ könnte jeder in der Familie sein
  function ganz(p) { return txt((p || {}).vor) ? voll(p) : ''; }
  function kinderText(l) { return l.some(ganz) ? neueKinder(l) : l.length === 1 ? 'mein Kind' : 'meine ' + l.length + ' Kinder'; }
  function neueKinder(l) { var n = l.map(ganz).filter(Boolean), o = l.length - n.length; return und(o ? n.concat(o === 1 ? 'ein weiteres Kind' : o + ' weitere Kinder') : n); }
  function und(l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1] : l[0] || ''; }
  // 'ja' | 'offen' | '', nur beim Unterhaltsvorschuss: gemeinsame Regel src/ort-geheim.js. Offen heißt wie geheim: keine Anschrift, kein Ort, nur ohne den Satz dazu
  function geheim(antrag, a) { return antrag === 'unterhaltsvorschuss' ? OG().lage(a) : ''; }
  // Wohngeld im eigenen Haus heißt Lastenzuschuss; solange das offen ist, nur „Wohngeld“
  function leistung(antrag, a, i) {
    var x = art(antrag, a, i), L = Object.prototype.hasOwnProperty.call(LEISTUNG, x) ? LEISTUNG[x] : null; if (x !== 'wohngeld' || !L || !WG()) return L; var w = WG().wohnArt(a), z = w === 'eigentum' ? ' (Lastenzuschuss)' : w === 'miete' || (a.wg || {}).ichBin ? ' (Mietzuschuss)' : '';
    return Object.assign({}, L, { betreff: 'Antrag auf Wohngeld' + z, was: 'Wohngeld' + z });
  }
  // Kinder, für die beantragt wird (nie eines, bei dem jemand anderes Mutter oder Vater ist)
  function fuerKinder(L, a) { return L.kinder ? a.personen.filter(function (y, n) { return n && y.rolle === 'kind' && (y[L.kinder] || {}).status === 'beantragen' && !(L.kinder === 'uvg' && y.uvg.eigen === 'nein'); }) : []; }
  // Schon mit einem kurzen Brief beantragt? Die Antwort gilt je Leistung und Person, höchstens drei Monate und nur für die Kinder von damals; sonst wird neu gefragt.
  // vorab[Antrag][Kennung der Person] = { gedruckt, ab, am, gefragt, kinder: [Kennungen bei der Antwort], drucke } → { frage, ab, am, kinder: [{ id, name }] im Brief }
  // drucke: [{ am, kinder }] je Druck des kurzen Briefs; nur daraus stammen die Namen im Satz „Meinen Antrag … halte ich aufrecht“ (Prüfung a13ca147, E2a)
  // Beides hängt am Menschen, nicht nur an der Karte (p.mensch, src/akte.js menschNeu): Steht jemand anderes darauf, gilt der Brief von vorher nicht
  function karte(p) { return p.id + (p.mensch ? '#' + p.mensch : ''); }
  function vorabVon(a, antrag, p) { var v = ((a.vorab || {})[antrag] || {})[p.id]; return v && typeof v === 'object' && (v.mensch || 0) === (p.mensch || 0) ? v : null; }
  function vorab(antrag, a, i, tag) {
    var p = (a.personen || [])[i || 0] || {}, v = vorabVon(a, antrag, p), L = leistung(antrag, a, i); if (!v || !L || L.nurBrief) return { frage: false, kinder: [], ab: '', am: '' };
    var am = v.ab === 'ja' ? K().datumLage(v.am, 'vor', tag) || '' : '', seit = am ? am.split('.').reverse().join('-') : v.gefragt || v.gedruckt || '', kinder = fuerKinder(L, a).map(karte), da = v.kinder || [];
    var gilt = !!seit && monate3(seit) >= tag && kinder.every(function (k) { return da.indexOf(k) >= 0; }); return { frage: true, kinder: v.ab === 'ja' && gilt ? imBrief(v, a, am, kinder) : [], ab: gilt ? v.ab || '' : '', am: gilt ? am : '', alt: v.ab === 'ja' && !!am && monate3(am.split('.').reverse().join('-')) < tag };
  }
  // Kinder, die im abgeschickten Brief standen. Nur, wenn es eindeutig ist: Brief nicht von SoLo, mehrere Drucke mit verschiedenen Kindern oder für ein Kind wird nicht mehr beantragt → keine Namen
  function imBrief(v, a, am, heute) {
    var iso = am ? am.split('.').reverse().join('-') : '', l = (Array.isArray(v.drucke) ? v.drucke : []).filter(function (d) { return !iso || d.am <= iso; }); if (!l.length || l.some(function (d) { return (d.kinder || []).join() !== (l[0].kinder || []).join(); })) return []; var ids = l[0].kinder || []; if (ids.some(function (id) { return heute.indexOf(id) < 0; })) return [];
    var n = ids.map(function (id) { return { id: id, name: ganz(a.personen.filter(function (p) { return karte(p) === id; })[0]) }; }); return n.every(function (x) { return x.name; }) ? n : [];
  }
  function monate3(iso) { var d = iso.split('-').map(Number), m = d[1] + 3, j = d[0] + (m > 12 ? 1 : 0); m = m > 12 ? m - 12 : m; return j + '-' + ('0' + m).slice(-2) + '-' + ('0' + d[2]).slice(-2); }
  function vorabSetzen(antrag, a, i, werte, tag) {
    var p = a.personen[i || 0], alle = a.vorab = a.vorab || {}, v = alle[antrag] = alle[antrag] || {}, L = leistung(antrag, a, i) || {}, war = vorab(antrag, a, i, tag); if (!p.id) K().kennungen(a);
    var bisher = vorabVon(a, antrag, p) || {}, ids = fuerKinder(L, a).map(karte), dr = (bisher.drucke || []).slice(); if (werte.gedruckt && !dr.some(function (d) { return d.am === tag && (d.kinder || []).join() === ids.join(); })) dr.push({ am: tag, kinder: ids });
    v[p.id] = Object.assign({}, bisher, p.mensch ? { mensch: p.mensch } : {}, war.ab ? {} : { ab: undefined, am: undefined }, werte, { gefragt: tag, kinder: ids, drucke: dr.slice(-12) }); return a;
  }
  function art(antrag, a, i) { return antrag === 'bafoeg' ? ((((a.personen || [])[i || 0] || {}).baf || {}).will || 'bafoeg') : antrag; }
  // Stufe eines Antrags. o: { antrag, a, land, zeilen, offen (Zahl der offenen Pflichtangaben), person }
  function stufe(o) {
    var x = art(o.antrag, o.a, o.person); if (x === 'arbeitslosengeld') return { stufe: 'C', text: TEXT.ALG }; if (x === 'wbs' && o.land === 'BB') return { stufe: 'C', text: TEXT.WBSBB }; if (!Object.prototype.hasOwnProperty.call(LEISTUNG, x)) return { stufe: 'C', text: '' };
    if (x === 'unterhaltsvorschuss' && !fuerKinder(LEISTUNG[x], o.a).length) return { stufe: 'C', text: '' }; // Den Antrag stellt jemand anderes
    if (x === 'elterngeld' && !monate(o.zeilen || [])) return { stufe: 'C', text: TEXT.MONATE }; if (x === 'bafoeg') return { stufe: 'B', text: TEXT.BAFOEG };
    // Kindergeld: nur, wenn alles da ist, was das amtliche Formular verlangt; sonst sichert der Brief den Tag. „Weiß ich nicht“, „bleibt leer“ und gar keine Angaben sind offen; Zeilen, die nur der Person etwas sagen, zählen nicht
    var echt = (o.zeilen || []).filter(function (z) { return !NUR_PERSON.test(z.gruppe) && z.gruppe !== 'Zum Abschicken'; }); if (x === 'kindergeld' && !o.offen && echt.length && !echt.some(function (z) { return offenWert(z.wert); })) return { stufe: 'A', text: TEXT.A }; return { stufe: 'B', text: x === 'wbs' || x === 'ausweis' ? TEXT.OHNETAG : TEXT.B };
  }
  // Elterngeld gibt es nur für benannte Monate: Jede Person, die beantragt, braucht mindestens eine Zeile „…, Lebensmonate“
  function monate(z) {
    var g = {}; z.forEach(function (x) { if (/^Elterngeld und Elternzeit/.test(x.gruppe)) g[x.gruppe] = g[x.gruppe] || (/Lebensmonate/.test(x.name) && /\d/.test(x.wert)); }); var l = Object.keys(g); return l.length > 0 && l.every(function (k) { return g[k]; });
  }
  function offenWert(w) { w = txt(w); return !w || /^(Weiß ich( gerade)? nicht|bleibt leer|fehlt noch|bitte selbst eintragen)/i.test(w); }
  function drucken(antrag) { return 'Drucke den Antrag aus und unterschreibe ihn selbst. Schick ihn nicht per E-Mail.' + (antrag === 'kindergeld' ? ' Auch ein Scan oder ein Foto reicht nicht.' : ''); }

  function anschrift(ich) { var str = txt(txt(ich.str) + ' ' + (txt(ich.nr) === 'ohne' ? '' : txt(ich.nr))), ort = txt(txt(ich.plz) + ' ' + txt(ich.ort)); return (ich.jn || {}).keinWohnsitz === 'ja' ? ['zurzeit ohne feste Wohnung'] : str && ort ? [str, ort] : []; }
  // Wo wohnt, wer unterschreibt? Ein anderer Erwachsener mit eigener Anschrift (BAföG: Wohnsitz „anders“) bekommt seine; lebt er woanders und sie fehlt, bleiben Lücken
  function wohnt(a, i, x, vonMir) { var ich = a.personen[0] || {}, p = a.personen[i] || ich, b = /^(bafoeg|bab|abg)$/.test(x) ? p.baf || {} : {}; return vonMir ? ich : b.wohnsitz === 'anders' ? b : p.lebtWoanders ? {} : ich; }
  // Unterhaltsvorschuss und Bildung schreiben ein Blatt je Kind hintereinander. Bei mehreren Kindern steht das Kind in jeder Überschrift, sonst liefen die Angaben unter „Wo das Kind lebt“ ineinander.
  // Ein Kind, für das jemand anderes den Antrag stellt, steht gar nicht darin. Angaben zur antragstellenden Person und zum Konto gelten für alle und stehen einmal da
  // Zu welchem Kind eine Zeile gehört, sagt das Blatt selbst (wer = Stelle in personen); nie aus den Überschriften raten (Prüferfund 26.12.2026: Nach einem Enkelkind fielen alle Angaben des eigenen Kindes weg)
  var FUER_ALLE = /^(Antragstellende|Familienstand$|Konto$)/;
  function jeKind(zeilen, a, feld) {
    var alle = a.personen.filter(function (p, n) { return n && p.rolle === 'kind'; }), eigen = function (p) { return !(feld === 'uvg' && (p.uvg || {}).eigen === 'nein'); }, l = alle.filter(function (p) { return (p[feld] || {}).status === 'beantragen' && eigen(p); }), viele = l.length > 1;
    return zeilen.map(function (z) { return { z: z, p: z.wer ? a.personen[z.wer] : null }; }).filter(function (x) { return !x.p || eigen(x.p); }).map(function (x) {
      var z = x.z, p = x.p, t = txt(z.gruppe); if (!p || NUR_PERSON.test(t)) return z; if (FUER_ALLE.test(t) && !(viele && z.andererElternteil)) return Object.assign({}, z, { gleich: true }); var kopf = /^Kind(:|$)/.test(t), wer = kindName(p, l.indexOf(p) >= 0 ? l : alle);
      return Object.assign({}, z, { gruppe: kopf && !ganz(p) ? wer : /^Kind:/.test(t) || (kopf && viele) ? 'Kind: ' + wer : viele ? wer + ': ' + t : t });
    });
  }
  // Ohne Namen gezählt, nur unter den Kindern im Antrag (neben einem Enkelkind ist das eigene „Kind“, nicht „2. Kind“); gleicher Name: Geburtsdatum dazu, sonst liefen zwei Kinder unter einer Überschrift zusammen
  function kindName(p, alle) {
    var n = ganz(p), nr = alle.indexOf(p) + 1 + '. Kind'; if (!n) return alle.length > 1 ? nr : 'Kind'; var gleich = alle.filter(function (q) { return ganz(q) === n; }); if (gleich.length < 2) return n;
    var g = K().datum(p.geb); return n + ' (' + (g && gleich.filter(function (q) { return K().datum(q.geb) === g; }).length === 1 ? 'geboren ' + g : nr) + ')';
  }
  // Blätter lassen eine leere Zeile weg. Fehlt bei einer Person der Name, steht das da
  function namenZeilen(l) {
    if (!l.some(function (q) { return q[0] === 'Geburtsdatum'; })) return; var hat = function (r) { return l.some(function (q) { return r.test(q[0]); }); };
    if (!hat(/^Name( |,|$)|^Nachname|^Familienname|^Vor- und/)) l.unshift(['Nachname', NACH]); if (!hat(/^Name( |,|$)|^Vorname|^Vor- und/)) l.unshift(['Vorname', NACH]);
  }
  // o: { antrag, a, tag, land, zeilen: [{ gruppe, name, wert, person? }], fragen (Zeilen sind Fragen), unterlagen: [{ h: Kürzel aus vonHand, t: Text }], stelle: { empfaenger, sicher } | null, personen: [Stelle in a.personen], zweite: 'Bezeichnung' }
  function bauen(o) {
    var L = leistung(o.antrag, o.a, (o.personen || [])[0]); if (!L) return []; var wen = L.jePerson && (o.personen || []).length ? o.personen : [0];
    return wen.map(function (i) { return eins(o, i, wen.length > 1); }).filter(Boolean);
  }
  function eins(o, i, mehrere) {
    var a = o.a, x = art(o.antrag, a, i), L = leistung(o.antrag, a, i), ich = a.personen[0] || {}, p = a.personen[i] || ich, alter = K().alter(p.geb, o.tag), klein = i > 0 && alter !== null && alter < 18, vonMir = !i || klein, wer = vonMir ? ich : p, zu = geheim(o.antrag, a), nurJa = zu === 'ja'; if (!L) return null;
    var mein = o.zeilen.filter(function (z) { return z.person == null || !L.jePerson || z.person === i; }), st = stufe({ antrag: o.antrag, a: a, land: o.land, zeilen: mein, offen: o.offen, person: i }); if (st.stufe === 'C') return null;
    var kinder = fuerKinder(L, a), fuer = kinder.length ? ' für ' + kinderText(kinder) : klein ? ' für ' + txt(p.rolle === 'kind' ? 'mein Kind ' + ganz(p) : ganz(p) || 'eine minderjährige Person') : '';
    if (x === 'unterhaltsvorschuss' && !kinder.length) return null; // nicht der eigene Elternteil oder kein Kind: Den Antrag stellt jemand anderes
    var namen = a.personen.slice(1).map(function (y) { return txt(y.vor); }), ortDa = mein.some(function (z) { return z.name === 'Straße' && txt(z.wert); }), g = [], unter = (o.unterlagen || []).map(function (u) { return unterlage(u.h, u.t); }), kopien = [], da = {}; if (!o.fragen && /^(unterhaltsvorschuss|bildung)$/.test(x)) mein = jeKind(mein, a, L.kinder); if (!L.nurBrief) mein.forEach(function (z) {
      if (zu === 'offen' && /^Muss der Aufenthaltsort des Kindes vor dem anderen Elternteil geheim bleiben\?$/.test(z.name)) return; // die Frage klärt die Person mit SoLo, nicht mit dem Amt
      if (o.fragen && /^Wo wohn(st du|t ihr)\?$/.test(z.name) && ortDa) return; if (NUR_PERSON.test(z.gruppe) || NIE.test(z.name) || (x === 'ausweis' && STEUER.test(z.name))) return; if (z.gruppe === 'Zum Abschicken') { if (/^Kopie beilegen/.test(z.name) && txt(z.wert)) kopien.push(txt(z.wert) + ' (Kopie)'); if (!/^Weitere/.test(z.name)) return; }
      var t = z.gruppe === 'Zum Abschicken' ? 'Wohnung' : gruppe(z.gruppe), w = /^bleibt leer/.test(txt(z.wert)) ? txt(z.wert) : offenWert(z.wert) ? '' : neutral(txt(z.wert)), y = g.filter(function (q) { return q.titel === t; })[0]; if (/^bleibt leer/.test(w)) w = /geheim/.test(w) && nurJa ? GEHEIM : ''; if (!y) g.push(y = { titel: t, zeilen: [] });
      var alt = txt(z.name), neu = o.fragen ? stichwort(x, z, namen) : alt; if (neu !== alt && y.zeilen.some(function (q) { return q[0] === neu && q[1] !== (w || NACH); })) neu = alt; // gleiches Stichwort, andere Antwort: Frage stehen lassen
      var kenn = t + '|' + neu + '|' + w; if (da[kenn] && (w || z.gleich)) return; da[kenn] = true; y.zeilen.push([(!o.fragen && Object.prototype.hasOwnProperty.call(NAMEN, alt) && NAMEN[alt]) || neu, w || NACH]);
    });
    if (!o.fragen) g.forEach(function (y) { namenZeilen(y.zeilen); });
    var vb = vorab(o.antrag, a, i, o.tag), kopfZ = anschrift(wohnt(a, i, x, vonMir)), LEER = '______________________________', abs = [voll(wer) || '______________________________'].concat(nurJa ? [] : zu || !kopfZ.length ? [LEER, LEER] : kopfZ);
    // Der Antrag steht immer drin, ohne Bedingung und für alle Kinder von heute, auch wenn der kurze Brief schon weg ist. Der frühere Antrag bleibt ausdrücklich stehen; neue Kinder bekommen einen eigenen Satz (Prüfungen 7b2325be E2, a13ca147 E2a, 47129b79)
    var satz = L.was.split('. '), was = satz[0], mehr = satz[1] ? ' ' + satz[1] + '.' : '', ende = L.ab ? FRUEH : '', los = 'Hiermit beantrage ich ', wen = fuer, dazu = '';
    if (vb.ab === 'ja') {
      var im = vb.kinder.map(function (k) { return k.id; }), neue = im.length ? fuerKinder(L, a).filter(function (k) { return im.indexOf(k.id) < 0; }) : [], alte = L.kinder ? (im.length ? ' für ' + und(vb.kinder.map(function (k) { return k.name; })) : '') : fuer;
      los = 'Meinen ' + L.betreff.replace(/ \(.*\)$/, '') + alte + (vb.am ? ' vom ' + vb.am : '') + ' halte ich aufrecht; er wird durch dieses Schreiben nicht ersetzt, und sein Eingangsdatum gilt weiter. Hier reiche ich die Angaben nach. Nur vorsorglich beantrage ich hiermit ';
      if (im.length) wen = alte; if (neue.length) dazu = ' Für ' + neueKinder(neue) + ' beantrage ich hiermit ' + was + ende + '.';
    }
    var ab = ['Sehr geehrte Damen und Herren,', los + (L.ab ? was : was.replace(/,$/, '')) + wen + ende + '.' + mehr + dazu, 'Geburtsdatum: ' + (K().datumLage(wer.geb, 'vor', o.tag) || NACH) + (fuer && klein ? ', ' + (ganz(p) || (p.rolle === 'kind' ? 'mein Kind' : 'minderjährige Person')) + ': ' + txt(p.geb) : '')];
    if (nurJa) ab.push(OG().TEXT.satz);
    ab.push(L.nurBrief ? 'Die ausgefüllten Formblätter und Nachweise reiche ich nach.' : 'Meine Angaben stehen auf den folgenden Seiten. Was dort noch fehlt, reiche ich nach.');
    if (!nurJa) ab.push(L.nurBrief ? 'Bitte bestätigen Sie mir den Eingang dieses Antrags.' : SATZ_AMT); // Wohnort geheim: keine Bitte um Post
    var s = zu ? [L.stelle] : o.stelle && o.stelle.sicher ? o.stelle.empfaenger : L.sicher || null, ohne = !s; // Wohnort geheim: auch der Ort der Stelle verrät die Gegend
    var sign = ['Unterschrift']; if (x === 'elterngeld') sign.push('Unterschrift des anderen Elternteils (entfällt bei Alleinerziehenden)'); else if (/^(bafoeg|bab|abg)$/.test(x) && alter !== null && alter < 18) sign.push('Unterschrift der gesetzlichen Vertretung'); else if (o.zweite) sign.push(o.zweite);
    return { name: voll(p), mehrere: mehrere, stufe: st.stufe, text: st.text, hinweis: drucken(x), nurBrief: !!L.nurBrief, betreff: L.betreff, ohneAnschrift: ohne, person: i, ortlos: !!zu, geheim: zu,
      brief: { absender: abs, empfaenger: ohne ? [L.stelle, LEER, LEER] : s, absaetze: ab, gruss: 'Mit freundlichen Grüßen' }, gruppen: g, frage: !!o.fragen && g.some(function (y) { return y.zeilen.some(function (q) { return /\?/.test(q[0]); }); }),
      unterlagen: L.nurBrief ? [] : (kopien.length ? kopien.concat(unter.filter(function (u) { return u !== PAPIER.nachweisKopie; })) : unter).filter(function (u, n, l) { return u && l.indexOf(u) === n; }), unterschriften: sign, dateiname: L.betreff.replace(/ \(.*\)$/, '') + (mehrere ? ' ' + (ganz(p) || 'Person ' + (i + 1)) : '') };
  }
  // Kürzel aus vonHand() → Name des Schriftstücks für die Liste ans Amt (die Sätze der Fragen-Tabellen sind Anweisungen an die Person). beilage:* heißt dort schon wie das Schriftstück
  var PAPIER = {
    nachweise: 'Nachweise zu den Angaben in diesem Antrag', nachweiseAsyl: 'Ausweis und Papier für den Aufenthalt (Kopien), soweit vorhanden', belegeGeld: 'Belege zu Lohn, anderen Einnahmen und Vermögen', vollmacht: 'Vollmacht, Betreuerausweis oder Beschluss des Gerichts (Kopie)', nachweisAusweis: 'Ausweis oder Pass (Kopie), soweit vorhanden', nachweisVertretung: 'Nachweis, wer die Person vertreten darf', betreuerausweis: 'Betreuerausweis (Kopie)', bestallungsurkunde: 'Urkunde über die Vormundschaft (Kopie)',
    geburtsurkunde: 'Geburtsurkunde für das Elterngeld (Original)', arbeitgeberbescheinigung: 'Bescheinigung des Arbeitgebers über Arbeitszeit und Lohn', ausbildungsvertrag: 'Ausbildungsvertrag oder Bescheinigung über die Ausbildung (Kopie)', annahmebeschluss: 'Beschluss des Familiengerichts über die Adoption (Kopie)', kontoauszuege: 'Kontoauszüge aller Konten der letzten drei Monate', nachweisKopie: 'Bescheid, Ausweis oder Bescheinigung (Kopie)', nachweisBedarf: 'Nachweise über Einkommen, Miete und Krankenkasse',
    'nachweis:mehrbedarf': 'Nachweis über den Mehrbedarf, zum Beispiel Mutterpass oder Schwerbehindertenausweis (Kopie)', 'nachweis:person': 'Nachweis über Ausbildung, stationäre Einrichtung oder Geld aus dem Ausland', 'nachweis:lohn': 'Lohn- oder Gehaltsabrechnungen der letzten 6 Monate', 'nachweis:lage': 'Nachweis über Schule, Studium, Wohnheim oder stationäre Einrichtung des Kindes',
    'nachweis:aufenthalt': 'Aufenthaltstitel oder Pass (Kopie)', 'nachweis:wohnung': 'Mietvertrag oder Meldebescheinigung (Kopie)', 'nachweis:krankenkasse': 'Bescheinigung der Krankenkasse', 'nachweis:sozialleistung': 'Unterlagen zu noch offenen Anträgen', 'nachweis:konkurrenz': 'Unterlagen zur anderen Förderung', 'nachweis:einnahmen': 'Nachweise über die Einnahmen', 'nachweis:vermoegen': 'Nachweise über Vermögen und Schulden', 'nachweis:sorge': 'Beschluss des Gerichts zum Sorgerecht (Kopie)', 'nachweis:werdegang': 'Zeugnisse und Nachweise zu Schule und Beruf (Kopien)',
    'nachweis:geburtsurkunde': 'Geburtsurkunden der Kinder (Kopien)', 'nachweis:ausbildung': 'Bescheinigung über die Ausbildung', 'nachweis:behinderung': 'Schwerbehindertenausweis oder Bescheid (Kopie)', 'nachweis:pflege': 'Nachweis über den Pflegegrad der gepflegten Person', 'nachweis:kinder': 'Nachweise zu den Kindern: Schulbescheinigung, Ausbildungsvertrag, Einnahmen', 'nachweis:steuerbescheid': 'Steuerbescheid, alle Seiten (Kopie)', 'nachweis:einkommen': 'Nachweise über das Einkommen, zum Beispiel die Lohnsteuerbescheinigung', 'nachweis:befreiung': 'Nachweis über die Befreiung von der Rentenversicherung', 'nachweis:einkommenEltern': 'Nachweise über das Einkommen der Eltern oder der Ehe- oder Lebenspartnerin', 'nachweis:wertmarke': 'Wertmarke (Kopie)', 'nachweis:riester': 'Nachweis über die Riester-Beiträge',
    'anlage:ausbildungsvertrag': 'Ausbildungsvertrag (Kopie)', 'anlage:verguetung': 'Bescheinigung über die Ausbildungsvergütung', 'anlage:wohnheim': 'Bescheinigung über die Kosten des Wohnheims', 'anlage:vollmacht': 'Vollmacht', 'anlage:immatrikulation': 'Bescheinigung der Hochschule über die Einschreibung'
  };
  function unterlage(h, t) { var o = function (k) { return Object.prototype.hasOwnProperty.call(PAPIER, k) ? PAPIER[k] : ''; }; return /^beilage:/.test(h) ? neutral(txt(t)) : o(h) || o(h.replace(/:[AB]$/, '')); }
  function anlage(seiten) { return 'Anlage: Angaben zum Antrag, ' + seiten + (seiten === 1 ? ' Seite' : ' Seiten'); }
  var FRAGEN_SATZ = 'Steht links eine Frage, wurde sie mir so gestellt. Rechts steht meine Antwort.', LISTE = 'Diese Unterlagen lege ich bei oder reiche sie nach:', OHNE_LISTE = 'Welche Unterlagen Sie brauchen, teilen Sie mir bitte mit. Ich reiche sie nach.', SCHLUSS = 'Diese Seiten gehören zu meinem Antrag.';

  // ---------- PDF ----------
  var B = 595.28, H = 841.89, LI = 68, RE = 51, OB = 56, UN = 62, BR = B - LI - RE;
  function pdf(L, d, schrift) {
    return L.PDFDocument.create().then(function (doc) {
      var alles = JSON.stringify(d), sonder = /[^\u0000-\u007e\u00a0-\u00ff€„“”‚‘’–—…•]/.test(alles.normalize('NFC')), eigen = sonder && schrift && schrift.schrift, fk = eigen ? schrift.fontkit.default || schrift.fontkit : null;
      if (sonder && !eigen) throw fehler('zeichen'); if (eigen) doc.registerFontkit(fk); // ganze Schrift einbetten: subset: true lässt beim Zeichnen Buchstaben weg (pdf-lib 1.17, gesehen 26.12.2026)
      return (eigen ? doc.embedFont(schrift.schrift, { subset: false }).then(function (f) { return [f, f, fk.create(schrift.schrift)]; }) : Promise.all([doc.embedFont(L.StandardFonts.Helvetica), doc.embedFont(L.StandardFonts.HelveticaBold)])).then(function (f) {
        if (f[2] && f[2].layout(alles.normalize('NFC').replace(/[\n\r\t]/g, ' ')).glyphs.some(function (x) { return x.id === 0; })) throw fehler('zeichen');
        doc.setTitle(d.betreff); doc.setLanguage('de-DE'); zeichnen(doc, d, f[0], f[1], !!eigen, L); return doc.save();
      });
    });
  }
  function fehler(c) { var e = new Error(c); e.code = c; return e; }
  function umbruch(font, t, g, platz) {
    var aus = [], akt = '', passt = function (s) { return font.widthOfTextAtSize(s, g) <= platz; };
    txt(t).normalize('NFC').split(' ').forEach(function (w) { var n = akt ? akt + ' ' + w : w; if (passt(n)) { akt = n; return; } if (akt) aus.push(akt); akt = ''; while (!passt(w)) { var k = w.length - 1; while (k > 1 && !passt(w.slice(0, k))) k--; aus.push(w.slice(0, k)); w = w.slice(k); } akt = w; }); aus.push(akt); return aus;
  }
  // Erst alles in Seiten legen (für die Seitenzahlen), dann zeichnen
  function zeichnen(doc, d, nf, ff, eigen, L) {
    var seiten = [], y = 0, akt = null, neu = function () { akt = []; seiten.push(akt); y = H - OB; }, platz = function (h) { if (y - h < UN) neu(); };
    var text = function (t, o) { o = o || {}; var g = o.g || 11, font = o.fett ? ff : nf; umbruch(font, t, g, o.breite || BR).forEach(function (z) { platz(g * 1.4); y -= g * 1.4; akt.push({ t: z, x: o.x || LI, y: y, g: g, f: font, fett: o.fett }); }); }, luft = function (h) { y -= h; };
    var unterschrift = function () { platz(70 + 45 * d.unterschriften.length); luft(28); akt.push({ l: [LI, y, LI + 150] }); luft(3); text(d.ortlos ? 'Datum' : 'Ort, Datum', { g: 9 }); d.unterschriften.forEach(function (u) { luft(30); akt.push({ l: [LI, y, LI + 260] }); luft(3); text(u, { g: 9 }); }); };
    // Angaben und Unterlagen
    if (!d.nurBrief) {
      neu(); text('Angaben zum Antrag', { g: 15, fett: true }); text(d.betreff + (d.brief.absender[0] && !/^_/.test(d.brief.absender[0]) ? ', ' + d.brief.absender[0] : ''), { g: 10 }); if (d.frage) { luft(4); text(FRAGEN_SATZ, { g: 10 }); }
      d.gruppen.forEach(function (gr) {
        var ersteH = gr.zeilen.length ? hoehe(gr.zeilen[0]) : 0; if (y - (34 + Math.min(ersteH, 200)) < UN) neu(); else luft(12); text(gr.titel, { g: 12, fett: true }); luft(3);
        gr.zeilen.forEach(function (z) {
          var l = umbruch(nf, z[0], 10, BR * 0.43), r = umbruch(ff, z[1], 10, BR * 0.52), n = Math.max(l.length, r.length); if (n * 14 + 6 < H - OB - UN) platz(n * 14 + 6); akt.push({ l: [LI, y - 1, B - RE], duenn: true }); luft(2);
          for (var i = 0; i < n; i++) { platz(14); y -= 14; if (l[i]) akt.push({ t: l[i], x: LI, y: y, g: 10, f: nf }); if (r[i]) akt.push({ t: r[i], x: LI + BR * 0.47, y: y, g: 10, f: z[1] === NACH ? nf : ff, fett: z[1] !== NACH }); } luft(4);
        });
      });
      if (y - 150 < UN) neu(); else luft(20); text('Unterlagen', { g: 15, fett: true }); luft(4); text(d.unterlagen.length ? LISTE : OHNE_LISTE); luft(4);
      d.unterlagen.forEach(function (u) { platz(18); var y0 = y; umbruch(nf, u, 11, BR - 20).forEach(function (z, i) { platz(16); y -= 15.4; if (!i) akt.push({ k: [LI, y - 1] }); akt.push({ t: z, x: LI + 20, y: y, g: 11, f: nf }); }); if (y0 !== y) luft(3); });
      luft(14); platz(160); text(SCHLUSS); unterschrift();
    }
    var anl = seiten, b = d.brief; seiten = []; neu();
    b.absender.forEach(function (t) { text(t); }); luft(30); b.empfaenger.forEach(function (t) { text(t); }); luft(34); text(d.betreff, { g: 12, fett: true }); luft(8); b.absaetze.forEach(function (t) { text(t); luft(7); }); luft(4); text(b.gruss); unterschrift(); if (anl.length) { luft(18); text(anlage(anl.length), { g: 10 }); }
    var alle = seiten.concat(anl), grau = L.rgb(0.6, 0.6, 0.6), schwarz = L.rgb(0, 0, 0);
    alle.forEach(function (s, i) {
      var pg = doc.addPage([B, H]); s.forEach(function (e) { if (e.t) { var fett = eigen && e.fett; if (fett) pg.pushOperators(L.pushGraphicsState(), L.setTextRenderingMode(L.TextRenderingMode.FillAndOutline), L.setLineWidth(e.g / 30)); pg.drawText(e.t, { x: e.x, y: e.y, size: e.g, font: e.f, color: schwarz }); if (fett) pg.pushOperators(L.popGraphicsState()); } else if (e.k) pg.drawRectangle({ x: e.k[0], y: e.k[1], width: 10, height: 10, borderWidth: 0.8, borderColor: schwarz }); else if (e.l) pg.drawLine({ start: { x: e.l[0], y: e.l[1] }, end: { x: e.l[2], y: e.l[1] }, thickness: e.duenn ? 0.4 : 0.8, color: e.duenn ? grau : schwarz }); });
      var fuss = umbruch(nf, d.betreff + (d.brief.absender[0] && !/^_/.test(d.brief.absender[0]) ? ', ' + d.brief.absender[0] : ''), 8, BR - 90)[0]; pg.drawText(fuss, { x: LI, y: 34, size: 8, font: nf, color: schwarz }); pg.drawText('Seite ' + (i + 1) + ' von ' + alle.length, { x: B - RE - 60, y: 34, size: 8, font: nf, color: schwarz });
    });
    function hoehe(z) { return Math.max(umbruch(nf, z[0], 10, BR * 0.43).length, umbruch(ff, z[1], 10, BR * 0.52).length) * 14 + 6; }
  }
  // Was in diesem Antrag „wird nachgereicht“ heißt → [Text]. Einzige Quelle für Bildschirm, Beiblatt und Zählung: dieselben Zeilen, die auch gedruckt werden (Laientest 29.12.2026, Test [laien-formulare])
  function offen(d) {
    var l = []; if (!d.nurBrief) (d.gruppen || []).forEach(function (g) { g.zeilen.forEach(function (z) { if (z[1] === NACH) l.push(g.titel + ': ' + z[0]); }); });
    if (((d.brief || {}).absaetze || []).some(function (t) { return t.indexOf('Geburtsdatum: ' + NACH) === 0; }) && !l.some(function (t) { return /: Geburtsdatum$/.test(t); })) l.unshift('Geburtsdatum'); return l;
  }
  return { LEISTUNG: LEISTUNG, TEXT: TEXT, NACH: NACH, offen: offen, GEHEIM: GEHEIM, LISTE: LISTE, OHNE_LISTE: OHNE_LISTE, FRAGEN_SATZ: FRAGEN_SATZ, SCHLUSS: SCHLUSS, stufe: stufe, bauen: bauen, pdf: pdf, geheim: geheim, unterlage: unterlage, vorab: vorab, vorabSetzen: vorabSetzen, STICHWORT: STICHWORT, stichwort: stichwort };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = AntragFertig;
