// Fertiger Antrag ohne amtliches Formular: Brief + „Angaben zum Antrag“ + Liste der Unterlagen, eine PDF zum Unterschreiben und Abgeben (Entscheidung David 25.12.2026, 23:33).
// Rein, ohne DOM und Speicher. Stufen und Belege: docs/ANTRAGSFORM.md. Nie „gilt sicher als Antrag“; Datum und Unterschrift bleiben immer leer; Offenes heißt „wird nachgereicht“, nie „nein“.
//  A = reicht in der Regel · B = sichert den Anfang, das Formular kommt möglicherweise nach · C = nicht als Antrag anbieten (dann bleibt das Blatt zum Abschreiben)
//  bauen(o)  → [{ name, stufe, brief: { absender, empfaenger, betreff, absaetze, gruss, anlage }, gruppen: [{ titel, zeilen: [[Name, Wert | '']] }], frage, unterlagen, unterschriften, dateiname }] oder []
//  pdf(L, d, schrift) → Promise<Bytes>; Fehler mit code 'zeichen', wenn ein Zeichen in keiner Schrift steht (nie still weglassen)
// Test: test/test-antrag-fertig.js [antrag-fertig]
var AntragFertig = (function () {
  'use strict';
  /* global Akte */
  var node = typeof module !== 'undefined' && typeof require === 'function', K = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, NACH = 'wird nachgereicht', FRUEH = ' ab dem frühestmöglichen Zeitpunkt';
  var GEHEIM = 'vertraulich, bitte persönlich mit mir klären';
  var SATZ_AMT = 'Brauchen Sie die Angaben auf Ihrem Formular, schicken Sie es mir bitte zu. Bitte bestätigen Sie mir den Eingang dieses Antrags.';
  // Was SoLo der Person sagt (Wortlaut aus docs/ANTRAGSFORM.md)
  var ZAEHLT = ' Dann zählt der Tag, an dem er ankommt.', B1 = 'Unterschreib diesen Antrag und gib ihn gleich ab.', B2 = ' Möglicherweise schickt dir das Amt noch sein eigenes Formular. Füll es dann schnell aus, deine Angaben hast du hier schon. Heb einen Nachweis über die Abgabe auf.';
  var TEXT = { A: 'Dein Antrag ist fertig. Unterschreib ihn und gib ihn ab. Das Amt kann noch Unterlagen verlangen.', B: B1 + ZAEHLT + B2, OHNETAG: B1 + B2,
    BAFOEG: 'Mit diesem Brief ist BAföG beantragt. Das Geld gibt es frühestens ab diesem Monat. Die Formblätter musst du noch abgeben.', ALG: 'Hier hilft kein Brief. Melde dich online oder persönlich bei der Agentur für Arbeit arbeitslos, spätestens am ersten Tag ohne Arbeit.', WBSBB: 'Dafür gibt es ein festes Formular.', MONATE: 'Für einen Antrag ohne Formular fehlen noch die Lebensmonate, für die ihr Elterngeld möchtet.' };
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
    sozialhilfe: { betreff: 'Antrag auf Leistungen nach dem SGB XII', was: 'Grundsicherung im Alter und bei Erwerbsminderung, hilfsweise Hilfe zum Lebensunterhalt', ab: true, stelle: 'Sozialamt meiner Stadt oder meines Landkreises' },
    asylbewerberleistungen: { betreff: 'Antrag auf Leistungen nach dem Asylbewerberleistungsgesetz', was: 'Leistungen nach dem Asylbewerberleistungsgesetz', ab: true, stelle: 'Sozialamt oder Landratsamt' },
    weiterbewilligung: { betreff: 'Antrag auf Weiterbewilligung von Grundsicherungsgeld', was: 'die Weiterbewilligung der Leistungen zur Sicherung des Lebensunterhalts nach dem SGB II für mich und meine Bedarfsgemeinschaft', stelle: 'Jobcenter' }
  };
  // Zeilen, die der Person etwas sagen oder nur ins amtliche Formular gehören. Sie stehen nie im Antrag ans Amt
  var NUR_PERSON = /^(Zu diesem Blatt|Was du zuerst tust|Bitte beachten|Hinweise?|Musst du noch machen|Nur wenn es zutrifft)/, NIE = /einwillig|schweigepflicht|entbind|datenweitergabe|vollmacht erteil/i, STEUER = /steuer-?(id|identifikation)/i;
  var SEITEN = [[/^Angaben zu dir$|^Zur Person$/, 'Antragstellende Person'], [/^Dein(e)? /, ''], [/^Euer Zuhause$/, 'Wohnen'], [/^Wer lebt bei dir\?$|^Wer bei dir lebt$/, 'Personen im Haushalt'], [/^Wo wohn(st du|t ihr)\?$/, 'Anschrift'], [/ bei dir\?/, '?']];
  // Zwei Zeilen im Blatt zum Unterhaltsvorschuss sprechen die Person an
  var NAMEN = { 'Bist du Mutter oder Vater dieses Kindes (auch durch Adoption)?': 'Antragstellende Person ist Mutter oder Vater (auch durch Adoption)', 'Lebst du mit dem anderen Elternteil zusammen?': 'Lebt mit dem anderen Elternteil zusammen' };
  function gruppe(t) { t = txt(t); SEITEN.forEach(function (x) { t = t.replace(x[0], x[1]); }); return t || 'Weitere Angaben'; }

  function voll(p) { return txt(txt((p || {}).vor) + ' ' + txt((p || {}).nach)); }
  function und(l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1] : l[0] || ''; }
  function geheim(antrag, a) { return /^(unterhaltsvorschuss|bildung)$/.test(antrag) && (a.personen || []).some(function (p) { return (p.uvg || {}).geheim === 'ja'; }); }
  function art(antrag, a, i) { return antrag === 'bafoeg' ? ((((a.personen || [])[i || 0] || {}).baf || {}).will || 'bafoeg') : antrag; }
  // Stufe eines Antrags. o: { antrag, a, land, zeilen, offen (Zahl der offenen Pflichtangaben), person }
  function stufe(o) {
    var x = art(o.antrag, o.a, o.person); if (x === 'arbeitslosengeld') return { stufe: 'C', text: TEXT.ALG }; if (x === 'wbs' && o.land === 'BB') return { stufe: 'C', text: TEXT.WBSBB }; if (!Object.prototype.hasOwnProperty.call(LEISTUNG, x)) return { stufe: 'C', text: '' };
    if (x === 'elterngeld' && !monate(o.zeilen || [])) return { stufe: 'C', text: TEXT.MONATE }; if (x === 'bafoeg') return { stufe: 'B', text: TEXT.BAFOEG };
    // Kindergeld: nur, wenn alles da ist, was das amtliche Formular verlangt; sonst sichert der Brief den Tag
    if (x === 'kindergeld' && !o.offen && (o.zeilen || []).every(function (z) { return !!txt(z.wert); })) return { stufe: 'A', text: TEXT.A }; return { stufe: 'B', text: x === 'wbs' || x === 'ausweis' ? TEXT.OHNETAG : TEXT.B };
  }
  // Elterngeld gibt es nur für benannte Monate: Jede Person, die beantragt, braucht mindestens eine Zeile „…, Lebensmonate“
  function monate(z) {
    var g = {}; z.forEach(function (x) { if (/^Elterngeld und Elternzeit/.test(x.gruppe)) g[x.gruppe] = g[x.gruppe] || (/Lebensmonate/.test(x.name) && /\d/.test(x.wert)); }); var l = Object.keys(g); return l.length > 0 && l.every(function (k) { return g[k]; });
  }
  function drucken(antrag) { return 'Drucke den Antrag aus und unterschreibe ihn selbst. Schick ihn nicht per E-Mail.' + (antrag === 'kindergeld' ? ' Auch ein Scan oder ein Foto reicht nicht.' : ''); }

  function anschrift(ich) { var str = txt(txt(ich.str) + ' ' + (txt(ich.nr) === 'ohne' ? '' : txt(ich.nr))), ort = txt(txt(ich.plz) + ' ' + txt(ich.ort)); return (ich.jn || {}).keinWohnsitz === 'ja' ? ['zurzeit ohne feste Wohnung'] : str && ort ? [str, ort] : []; }
  // o: { antrag, a, tag, land, zeilen: [{ gruppe, name, wert, person? }], fragen (Zeilen sind Fragen), unterlagen: [{ h: Kürzel aus vonHand, t: Text }], stelle: { empfaenger, sicher } | null, vorab: { am } | null, personen: [Stelle in a.personen], zweite: 'Bezeichnung' }
  function bauen(o) {
    var L = LEISTUNG[art(o.antrag, o.a, (o.personen || [])[0])]; if (!L) return []; var wen = L.jePerson && (o.personen || []).length ? o.personen : [0];
    return wen.map(function (i) { return eins(o, i, wen.length > 1); }).filter(Boolean);
  }
  function eins(o, i, mehrere) {
    var a = o.a, x = art(o.antrag, a, i), L = LEISTUNG[x], ich = a.personen[0] || {}, p = a.personen[i] || ich, alter = K().alter(p.geb, o.tag), klein = i > 0 && alter !== null && alter < 18, vonMir = !i || klein, wer = vonMir ? ich : p, zu = geheim(o.antrag, a); if (!L) return null;
    var mein = o.zeilen.filter(function (z) { return z.person == null || !L.jePerson || z.person === i; }), st = stufe({ antrag: o.antrag, a: a, land: o.land, zeilen: mein, offen: o.offen, person: i }); if (st.stufe === 'C') return null;
    var kinder = L.kinder ? a.personen.filter(function (y, n) { return n && y.rolle === 'kind' && (y[L.kinder] || {}).status === 'beantragen' && voll(y) && !(L.kinder === 'uvg' && y.uvg.eigen === 'nein'); }).map(voll) : [], fuer = kinder.length ? ' für ' + und(kinder) : klein ? ' für ' + (p.rolle === 'kind' ? 'mein Kind ' : '') + voll(p) : '';
    if (x === 'unterhaltsvorschuss' && !kinder.length) return null; // nicht der eigene Elternteil oder kein Kind: Den Antrag stellt jemand anderes
    var ortDa = mein.some(function (z) { return z.name === 'Straße' && txt(z.wert); }), g = [], unter = (o.unterlagen || []).map(function (u) { return unterlage(u.h, u.t); }), kopien = [], da = {}; if (!L.nurBrief) mein.forEach(function (z) {
      if (o.fragen && /^Wo wohn(st du|t ihr)\?$/.test(z.name) && ortDa) return; if (NUR_PERSON.test(z.gruppe) || NIE.test(z.name) || (x === 'ausweis' && STEUER.test(z.name))) return; if (z.gruppe === 'Zum Abschicken') { if (/^Kopie beilegen/.test(z.name) && txt(z.wert)) kopien.push(txt(z.wert) + ' (Kopie)'); if (!/^Weitere/.test(z.name)) return; }
      var t = z.gruppe === 'Zum Abschicken' ? 'Wohnung' : gruppe(z.gruppe), w = txt(z.wert).replace(/^Weiß ich nicht$/, ''), y = g.filter(function (q) { return q.titel === t; })[0]; if (/^bleibt leer/.test(w)) w = /geheim/.test(w) && zu ? GEHEIM : ''; if (!y) g.push(y = { titel: t, zeilen: [] });
      var kenn = t + '|' + z.name + '|' + w; if (da[kenn] && w) return; da[kenn] = true; y.zeilen.push([(!o.fragen && Object.prototype.hasOwnProperty.call(NAMEN, txt(z.name)) && NAMEN[txt(z.name)]) || txt(z.name), w || NACH]);
    });
    var am = o.vorab && txt(o.vorab.am), nachreichen = !!o.vorab, kopfZ = anschrift(ich), abs = [voll(wer) || '______________________________'].concat(zu ? [] : kopfZ.length ? kopfZ : ['______________________________', '______________________________']);
    var los = nachreichen ? 'Zu meinem ' + L.betreff + ' vom ' + (am || '__________________') + ' reiche ich die Angaben nach.' : 'Hiermit beantrage ich ' + L.was + fuer + (L.ab ? FRUEH : '') + '.';
    if (/ Der Grund steht/.test(L.was)) los = los.replace(/\.\.$/, '.'); var ab = ['Sehr geehrte Damen und Herren,', los, 'Geburtsdatum: ' + (K().datumLage(wer.geb, 'vor', o.tag) || NACH) + (fuer && klein ? ', ' + voll(p) + ': ' + txt(p.geb) : '')];
    if (zu) ab.push('Meine Anschrift soll der andere Elternteil nicht erfahren. Bitte behandeln Sie sie vertraulich. Ich nenne sie Ihnen persönlich.');
    ab.push(L.nurBrief ? 'Die ausgefüllten Formblätter und Nachweise reiche ich nach.' : 'Meine Angaben stehen auf den folgenden Seiten. Was dort noch fehlt, reiche ich nach.');
    ab.push(L.nurBrief ? 'Bitte bestätigen Sie mir den Eingang dieses Antrags.' : SATZ_AMT); var s = o.stelle && o.stelle.sicher ? o.stelle.empfaenger : L.sicher || null, ohne = !s;
    var sign = ['Unterschrift']; if (x === 'elterngeld') sign.push('Unterschrift des anderen Elternteils (entfällt, wenn du allein sorgst)'.replace('wenn du allein sorgst', 'bei Alleinerziehenden')); else if (/^(bafoeg|bab|abg)$/.test(x) && alter !== null && alter < 18) sign.push('Unterschrift der gesetzlichen Vertretung'); else if (o.zweite) sign.push(o.zweite);
    if (nachreichen && L.nurBrief) return null;
    return { name: voll(p), mehrere: mehrere, stufe: st.stufe, text: st.text, hinweis: drucken(x), nurBrief: !!L.nurBrief, betreff: nachreichen ? 'Angaben zu meinem ' + L.betreff + (am ? ' vom ' + am : '') : L.betreff, ohneAnschrift: ohne,
      brief: { absender: abs, empfaenger: ohne ? [L.stelle, '______________________________', '______________________________'] : s, absaetze: ab, gruss: 'Mit freundlichen Grüßen' }, gruppen: g, frage: !!o.fragen,
      unterlagen: L.nurBrief ? [] : (kopien.length ? kopien.concat(unter.filter(function (u) { return u !== PAPIER.nachweisKopie; })) : unter).filter(function (u, n, l) { return u && l.indexOf(u) === n; }), unterschriften: sign, dateiname: L.betreff.replace(/ \(.*\)$/, '') + (mehrere ? ' ' + voll(p) : '') };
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
  function unterlage(h, t) { var o = function (k) { return Object.prototype.hasOwnProperty.call(PAPIER, k) ? PAPIER[k] : ''; }; return /^beilage:/.test(h) ? txt(t) : o(h) || o(h.replace(/:[AB]$/, '')); }
  function anlage(seiten) { return 'Anlage: Angaben zum Antrag, ' + seiten + (seiten === 1 ? ' Seite' : ' Seiten'); }
  var FRAGEN_SATZ = 'Links stehen die Fragen, wie sie mir gestellt wurden, rechts meine Antworten.', LISTE = 'Diese Unterlagen lege ich bei oder reiche sie nach:', OHNE_LISTE = 'Welche Unterlagen Sie brauchen, teilen Sie mir bitte mit. Ich reiche sie nach.', SCHLUSS = 'Diese Seiten gehören zu meinem Antrag.';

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
    var unterschrift = function () { platz(70 + 45 * d.unterschriften.length); luft(28); akt.push({ l: [LI, y, LI + 150] }); luft(3); text('Ort, Datum', { g: 9 }); d.unterschriften.forEach(function (u) { luft(30); akt.push({ l: [LI, y, LI + 260] }); luft(3); text(u, { g: 9 }); }); };
    // Angaben und Unterlagen
    if (!d.nurBrief) {
      neu(); text('Angaben zum Antrag', { g: 15, fett: true }); text(d.betreff + (d.brief.absender[0] ? ', ' + d.brief.absender[0] : ''), { g: 10 }); if (d.frage) { luft(4); text(FRAGEN_SATZ, { g: 10 }); }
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
  return { LEISTUNG: LEISTUNG, TEXT: TEXT, NACH: NACH, GEHEIM: GEHEIM, LISTE: LISTE, OHNE_LISTE: OHNE_LISTE, FRAGEN_SATZ: FRAGEN_SATZ, SCHLUSS: SCHLUSS, stufe: stufe, bauen: bauen, pdf: pdf, geheim: geheim, unterlage: unterlage };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = AntragFertig;
