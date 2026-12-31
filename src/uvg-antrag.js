// Unterhaltsvorschuss aus der Haushaltsakte: je Kind ein Antrag beim Jugendamt (§ 9 Abs. 1 UVG). Auftrag David 25.12.2026.
// Fragen und Wortlaut am 25.12.2026 aus dem gemeinsamen Vordruck „EfA-Version“ gelesen (Niedersachsen; Januar 2026: Göppingen, Esslingen, Rosenheim).
// Füllen: AntragBogen.fuellen(P, pdf-lib, WohngeldAntrag, bytes, eintraege, UvgAntrag.FASSUNGEN), nie direkt (fehlende Schrift). Andere Vordrucke → datenblatt(). Felder: src/uvg-felder.js.
// Antworten: p.uvg = je Kind (Bereich u), a.uvg = antragstellender Elternteil (m), a.uvg.eltern[<u.elternteil>] = der andere Elternteil (e; einmal erfasst, auch für Geschwister).
//   u.status: beantragen | beziehe | nein. „Sofern bekannt“ und freiwillige Angaben dürfen offen bleiben → vonHand „offen:…“.
// STAND: Alles, was sich ändern kann (nicht in FEST), gilt nur im Kalendermonat der Bestätigung: a.uvg.stand, bestaetige(a, tag). Veraltet → eine Frage „stand“, bis dahin nichts davon eintragen.
// Grundsätze wie src/akte.js: nie raten, offene Frage nie „nein“, nie Unterschrift, ihr Datum oder Einwilligung. Rentennummer des anderen Elternteils nur von Hand.
var UvgAntrag = (function () {
  'use strict';
  /* global Akte, Gleich, AkteAnlagen, AntragBogen, UvgFelder, Gehoert, PersonenStand */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var B = typeof AntragBogen !== 'undefined' ? AntragBogen : node ? require('./antrag-bogen.js') : null, UF = typeof UvgFelder !== 'undefined' ? UvgFelder : node ? require('./uvg-felder.js') : null;
  var PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; }, GE = function () { return typeof Gehoert !== 'undefined' ? Gehoert : node ? require('./gehoert.js') : null; };
  var txt = B.txt, STATUS = ['beantragen', 'beziehe', 'nein'], WEISS = { ja: 'ja', nein: 'nein', weissnicht: 'weiß ich nicht' };
  var GRUPPEN = { person: 'Persönliche Angaben', uvgKind: 'Kind', uvgWohnen: 'Wo das Kind lebt', uvgLeistungen: 'Leistungen für das Kind', uvgIch: 'Antragstellender Elternteil', uvgFamilie: 'Familienstand', uvgKonto: 'Konto', uvgAnderer: 'Anderer Elternteil', uvgAndererGeld: 'Arbeit, Einkommen und Vermögen des anderen Elternteils',
    uvgVater: 'Elternschaft', uvgTitel: 'Unterhaltstitel', uvgZahlung: 'Unterhaltszahlungen', uvgBemuehen: 'Bemühungen um Unterhalt', uvgGeschwister: 'Weitere Kinder', hinweis: 'Bitte beachten' };

  // ---------- Fragen ----------
  var ist = function (o, id, v) { return function (c) { return c[o][id] === v; }; }, hat = function (o, id, v) { return function (c) { return Array.isArray(c[o][id]) && c[o][id].indexOf(v) >= 0; }; };
  var und = function () { var l = arguments; return function (c) { for (var i = 0; i < l.length; i++) if (!l[i](c)) return false; return true; }; }, oder = function (x, y) { return function (c) { return x(c) || y(c); }; };
  var bekannt = function (c) { return /^(bekannt|teilweise)$/.test(c.e.lage); }, teils = ist('e', 'lage', 'teilweise'), fam = function (re) { return function (c) { return re.test(c.ich.familienstand || ''); }; };
  var u = function (id, g, art, name, mehr) { return B.frage('u', id, g, art, name, mehr); }, m = function (id, g, art, name, mehr) { return B.frage('m', id, g, art, name, Object.assign({ vor: 'm_' }, mehr)); };
  var e = function (id, g, art, name, mehr) { mehr = Object.assign({ vor: 'et_' }, mehr); mehr.wenn = mehr.wenn ? und(bekannt, mehr.wenn) : bekannt; return B.frage('e', id, g, art, name, mehr); };
  var lebtNoch = function (c) { return c.e.tot !== 'ja' || c.e.lage === 'unbekannt'; }; // verstorben: Arbeit, neue Partnerschaft, Aufenthalt, Betreuung nicht fragen
  var el = function (id, g, art, name, mehr) { mehr = Object.assign({}, mehr); mehr.wenn = mehr.wenn ? und(lebtNoch, mehr.wenn) : lebtNoch; return e(id, g, art, name, mehr); }; // nur solange der andere Elternteil lebt
  var TITEL = { niederlassung: 'Niederlassungserlaubnis', titel: 'Aufenthaltstitel', anders: 'keins von beiden (z. B. EU, Aufenthaltsgestattung)' };
  var f = { frei: true }, F = function (wenn) { return { frei: true, wenn: wenn }; };
  // Zusammenleben mit dem anderen Elternteil: fragen, wenn eine Partnerin/ein Partner im Haushalt lebt oder ihr ein Paar seid; bei der Ehe folgt es aus ehe
  // Eine alte Antwort zählt nur, solange die Ehe besteht (nach der Scheidung nicht mehr)
  var eheMitEt = function (c) { return c.e.ehe === 'ja' && /^(verheiratet|getrennt|eingetragen)$/.test(c.ich.familienstand); };
  var zusammenOffen = function (c) { return lebtNoch(c) && !eheMitEt(c) && (c.e.paar === 'beziehung' || c.a.personen.some(function (p, i) { return i && p.rolle === 'partner'; })); };
  var vertreten = function (c) { return (c.u.vertretung || []).some(function (x) { return x !== 'keine'; }); }, ichVertreten = function (c) { return /^(vormund|betreuer)$/.test(c.m.vertreter); }, etVertreten = function (c) { return /^(vormund|betreuer)$/.test(c.e.vertreter); };
  var arbeitet = function (v) { return hat('e', 'arbeit', v); }, geld = function (v) { return hat('e', 'einkuenfte', v); }, bild = function (v) { return hat('e', 'ausbildung', v); }, verm = function (v) { return hat('e', 'vermoegen', v); };
  var andereAnschrift = function (c) { return /^(zukunft|andere)$/.test(c.m.post); }, titelPerson = und(ist('u', 'titel', 'ja'), ist('u', 'titelOrt', 'person')), tag7 = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  var SOZ = { sgb2: 'Grundsicherungsgeld/Bürgergeld (SGB II)', sgb12: 'Leistungen nach dem SGB XII', keine: 'keine davon' };
  var FRAGEN = [
    u('eigen', 'uvgKind', 'jn', 'Bist du Mutter oder Vater dieses Kindes (auch durch Adoption)?', { ohneKreuz: ['ja', 'nein'] }),
    u('frueher', 'uvgKind', 't', 'Frühere Familiennamen des Kindes', f), u('aufenthalt', 'uvgKind', 'w', 'Aufenthaltsrecht des Kindes', { wahl: TITEL, ohneKreuz: ['anders'], wenn: function (c) { return !!txt(c.p.staat) && !B.deutsch(c.p); } }),
    u('lebt', 'uvgWohnen', 'w', 'Das Kind lebt ganz oder überwiegend', { wahl: { mir: 'bei mir', anderer: 'beim anderen Elternteil', ausland: 'im Auslandsschuljahr', haft: 'in Haft', ausbildung: 'wegen Ausbildung oder Studium nicht im elterlichen Haushalt', heim: 'im Heim oder einer Pflegestelle', person: 'bei einer anderen Person' } }),
    u('lebtSeitAnderer', 'uvgWohnen', 'd', 'Beim anderen Elternteil seit', { wenn: ist('u', 'lebt', 'anderer') }), u('auslandVon', 'uvgWohnen', 'da', 'Auslandsschuljahr von', { wenn: ist('u', 'lebt', 'ausland') }), u('auslandBis', 'uvgWohnen', 'da', 'Auslandsschuljahr bis', { wenn: ist('u', 'lebt', 'ausland') }),
    u('haftSeit', 'uvgWohnen', 'd', 'In Haft seit', { wenn: ist('u', 'lebt', 'haft') }), u('heimBesuch', 'uvgWohnen', 'jn', 'Besucht das Kind Sie regelmäßig an normalen Wochentagen?', { wenn: ist('u', 'lebt', 'heim') }), u('personSeit', 'uvgWohnen', 'd', 'Bei einer anderen Person seit', { wenn: ist('u', 'lebt', 'person') }),
    u('betreut', 'uvgWohnen', 'jn', 'Beteiligt sich der andere Elternteil an der Betreuung?', { wenn: lebtNoch })
  ].concat(tag7.map(function (t, i) { return u('std' + (i + 1), 'uvgWohnen', 't', 'Betreuung durch den anderen Elternteil am ' + t + ' (Stunden)', { wenn: und(lebtNoch, ist('u', 'betreut', 'ja')) }); }), [
    u('ferien', 'uvgWohnen', 't', 'Bei wem verbringt das Kind die Ferien? Weitere Infos', { frei: true, wenn: und(lebtNoch, ist('u', 'betreut', 'ja')) }),
    // Der Vordruck stellt zwei Fragen mit einem Kreuz: „angedroht?“ und „deswegen geheim?“. geheim „ja“ hält die Anschrift immer leer; das Ja-Kreuz setzt SoLo nur, wenn auch geheimGrund „ja“ ist (Rechtsprüfung 26.12.2026, Nr. 1), sonst bleibt es offen → vonHand „geheimKreuz“
    u('geheim', 'uvgWohnen', 'jn', 'Muss der Aufenthaltsort des Kindes vor dem anderen Elternteil geheim bleiben?', { ohneKreuz: ['ja'] }),
    // Tatsache über den anderen Elternteil: dort einmal gespeichert, gilt für alle seine Kinder
    B.frage('e', 'geheimGrund', 'uvgWohnen', 'jn', 'Hat der andere Elternteil Gewalt, eine Entführung oder etwas Ähnliches angedroht oder getan?', { ohneKreuz: ['ja', 'nein'], wenn: ist('u', 'geheim', 'ja') }),
    u('vertretung', 'uvgKind', 'l', 'Rechtliche Vertretung des Kindes', { wahl: { beistand: 'Beistandschaft', vormund: 'Vormundschaft', pfleger: 'Amtspflegschaft', anwalt: 'anwaltliche Vertretung für Kindesunterhalt', keine: 'keine davon' }, ohneKreuz: ['keine'] }),
    u('beistandUnterhalt', 'uvgKind', 'jn', 'Beistandschaft für die Geltendmachung von Unterhalt?', { wenn: hat('u', 'vertretung', 'beistand') }),
    u('vtStelle', 'uvgKind', 't', 'Jugendamt und Ansprechperson', F(function (c) { return (c.u.vertretung || []).some(function (x) { return /^(beistand|vormund|pfleger)$/.test(x); }); })), u('vtAnwalt', 'uvgKind', 't', 'Name der anwaltlichen Vertretung', { wenn: hat('u', 'vertretung', 'anwalt') }),
    u('vtStr', 'uvgKind', 't', 'Vertretung: Straße und Hausnummer', F(vertreten)), u('vtOrt', 'uvgKind', 't', 'Vertretung: Postleitzahl und Ort', F(vertreten)), u('vtAz', 'uvgKind', 't', 'Vertretung: Aktenzeichen', F(vertreten)), u('vtTel', 'uvgKind', 't', 'Vertretung: Telefon', F(vertreten)), u('vtMail', 'uvgKind', 't', 'Vertretung: E-Mail', F(vertreten)),
    u('sozial', 'uvgLeistungen', 'l', 'Das Kind erhält', { wahl: SOZ, ohneKreuz: ['keine'] }),
    u('sozialB', 'uvgLeistungen', 'l', 'Für das Kind beantragt, aber noch nicht bewilligt', { wahl: SOZ, ohneKreuz: ['keine'], wenn: function (c) { return !(hat('u', 'sozial', 'sgb2')(c) && hat('u', 'sozial', 'sgb12')(c)); } }),
    u('jobcenter', 'uvgLeistungen', 't', 'Welches Jobcenter?', { wenn: oder(hat('u', 'sozial', 'sgb2'), hat('u', 'sozialB', 'sgb2')) }), u('bg', 'uvgLeistungen', 't', 'BG-Nummer', F(oder(hat('u', 'sozial', 'sgb2'), hat('u', 'sozialB', 'sgb2')))),
    u('amt', 'uvgLeistungen', 't', 'Welches Sozialamt?', { wenn: oder(hat('u', 'sozial', 'sgb12'), hat('u', 'sozialB', 'sgb12')) }), u('amtAz', 'uvgLeistungen', 't', 'Aktenzeichen des Sozialamts', F(oder(hat('u', 'sozial', 'sgb12'), hat('u', 'sozialB', 'sgb12')))),
    u('kindergeld', 'uvgLeistungen', 'jn', 'Wird für das Kind Kindergeld gezahlt?'), u('kgAntrag', 'uvgLeistungen', 'w', 'Wurde Kindergeld beantragt?', { wahl: { abgelehnt: 'ja, abgelehnt', offen: 'ja, noch kein Bescheid', nein: 'nein' }, wenn: ist('u', 'kindergeld', 'nein') }),
    u('kgAn', 'uvgLeistungen', 'w', 'An wen wird das Kindergeld gezahlt?', { wahl: { mir: 'an mich', anderer: 'an den anderen Elternteil', person: 'an eine andere Person' }, wenn: ist('u', 'kindergeld', 'ja') }), u('kgAusland', 'uvgLeistungen', 'jn', 'Kindergeld aus einem anderen Land?'),
    u('verstorben', 'uvgLeistungen', 'jn', 'Ist der andere Elternteil, ein Stiefelternteil oder der/die eingetragene Lebenspartner/in verstorben?'), u('waise', 'uvgLeistungen', 'jn', 'Bekommt das Kind Leistungen für Waisen?', { wenn: ist('u', 'verstorben', 'ja') }),
    u('waiseAntrag', 'uvgLeistungen', 'w', 'Leistungen für Waisen beantragt?', { wahl: { abgelehnt: 'ja, abgelehnt', offen: 'ja, noch kein Bescheid', nein: 'nein' }, wenn: und(ist('u', 'verstorben', 'ja'), ist('u', 'waise', 'nein')) }),
    u('schaden', 'uvgLeistungen', 'jn', 'Schadensersatz oder Abfindung wegen des Todes bekommen?', { wenn: function (c) { return !!c.u.verstorben; } }), // niemand verstorben → sicher nein (kontext)
    u('frueherUV', 'uvgLeistungen', 'jn', 'Früher schon einmal Unterhaltsvorschuss bekommen?'), u('fuvAmt', 'uvgLeistungen', 't', 'Früherer Unterhaltsvorschuss von welchem Jugendamt?', { wenn: ist('u', 'frueherUV', 'ja') }), u('fuvBis', 'uvgLeistungen', 't', 'Früherer Unterhaltsvorschuss bis wann?', { wenn: ist('u', 'frueherUV', 'ja') }),
    // Antragstellender Elternteil
    m('frueher', 'uvgIch', 't', 'Meine früheren Familiennamen', f), m('aufenthalt', 'uvgIch', 'w', 'Mein Aufenthaltsrecht', { wahl: TITEL, ohneKreuz: ['anders'], wenn: function (c) { return !!txt(c.ich.staat) && !B.deutsch(c.ich); } }),
    m('anrede', 'uvgIch', 'w', 'Gewünschte Anrede', { wahl: { frau: 'Sehr geehrte Frau', herr: 'Sehr geehrter Herr', tag: 'Guten Tag' } }), m('zusatz', 'uvgIch', 't', 'Zusätzliche Angaben (z. B. Name der Einrichtung)', f), m('mail', 'uvgIch', 't', 'E-Mail', f),
    m('post', 'uvgIch', 'w', 'Post senden an', { wahl: { melde: 'meine Meldeadresse', zukunft: 'meine zukünftige Adresse', andere: 'eine andere Adresse' } }), m('postStr', 'uvgIch', 't', 'Postanschrift: Straße und Hausnummer', { wenn: andereAnschrift }), m('postOrt', 'uvgIch', 't', 'Postanschrift: Postleitzahl und Ort', { wenn: andereAnschrift }),
    m('postZusatz', 'uvgIch', 't', 'Postanschrift: Zusatz', F(andereAnschrift)), m('postAb', 'uvgIch', 'da', 'Postanschrift gültig ab', { wenn: andereAnschrift }),
    m('vertreter', 'uvgIch', 'w', 'Haben Sie einen Vormund oder eine rechtliche Betreuung?', { wahl: { nein: 'nein', vormund: 'Vormund', betreuer: 'Betreuerin oder Betreuer' } }), m('bvStelle', 'uvgIch', 't', 'Jugendamt oder Verein, Ansprechperson', F(ichVertreten)), m('bvName', 'uvgIch', 't', 'Name der Betreuerin oder des Betreuers', F(ichVertreten)),
    m('bvStr', 'uvgIch', 't', 'Betreuung: Straße und Hausnummer', { wenn: ichVertreten }), m('bvOrt', 'uvgIch', 't', 'Betreuung: Postleitzahl und Ort', { wenn: ichVertreten }), m('bvAz', 'uvgIch', 't', 'Betreuung: Aktenzeichen', F(ichVertreten)), m('bvTel', 'uvgIch', 't', 'Betreuung: Telefon', F(ichVertreten)), m('bvMail', 'uvgIch', 't', 'Betreuung: E-Mail', F(ichVertreten)), m('bvZusatz', 'uvgIch', 't', 'Betreuung: zusätzliche Angaben', F(ichVertreten)),
    m('heirat', 'uvgFamilie', 'jn', 'Wollen Sie in den nächsten 12 Monaten heiraten?', { ohneKreuz: ['nein'], wenn: fam(/^ledig$/) }), m('heiratAm', 'uvgFamilie', 'dz', 'Geplante Heirat am', { frei: true, wenn: und(fam(/^ledig$/), ist('m', 'heirat', 'ja')) }),
    m('steuerklasse', 'uvgFamilie', 't', 'Steuerklasse', F(fam(/^(verheiratet|getrennt)$/))), m('lpGetrennt', 'uvgFamilie', 'jn', 'Leben Sie von Ihrer Lebenspartnerin/Ihrem Lebenspartner dauerhaft getrennt?', { ohneKreuz: ['nein'], wenn: fam(/^eingetragen$/) }),
    // Lebenspartnerschaft besteht weiter, aber getrennt: ein anderes Datum als „seit wann eingetragen“ (p.familienstandSeit), darum eine eigene Frage
    m('lpGetrenntSeit', 'uvgFamilie', 't', 'Getrennt von der Lebenspartnerin/dem Lebenspartner seit', { wenn: und(fam(/^eingetragen$/), ist('m', 'lpGetrennt', 'ja')) }),
    m('partnerHeim', 'uvgFamilie', 'jn', 'Lebt Ihre Ehe- oder Lebenspartnerin/Ihr Partner mindestens 6 Monate in einem Heim, einer Anstalt, im Krankenhaus oder in Haft?', { ohneKreuz: ['nein'], wenn: fam(/^(verheiratet|getrennt|eingetragen)$/) }),
    m('verwitwet', 'uvgFamilie', 'w', 'Verwitwet aus', { wahl: { ehe: 'Ehe', lp: 'eingetragener Lebenspartnerschaft' }, wenn: fam(/^verwitwet$/) }), m('verwitwetSeit', 'uvgFamilie', 'd', 'Verwitwet seit', { wenn: fam(/^verwitwet$/) }),
    // Anderer Elternteil
    B.frage('e', 'lage', 'uvgAnderer', 'w', 'Wissen Sie, wer der andere Elternteil ist?', { vor: 'et_', wahl: { bekannt: 'ja', teilweise: 'nur zum Teil', unbekannt: 'nein, unbekannt' }, ohneKreuz: ['bekannt', 'teilweise', 'unbekannt'] }),
    e('paar', 'uvgFamilie', 'w', 'Sie und der andere Elternteil', { wahl: { beziehung: 'führen eine Beziehung', getrennt: 'leben getrennt', nie: 'waren nie zusammen oder nichts davon' }, ohneKreuz: ['nie'], wenn: fam(/^ledig$/) }), e('trennung', 'uvgFamilie', 't', 'Nähere Angaben zur Trennung, z. B. seit wann', { wenn: und(fam(/^ledig$/), ist('e', 'paar', 'getrennt')) }),
    e('ehe', 'uvgFamilie', 'jn', 'Ist Ihre Ehe- oder Lebenspartnerin/Ihr Partner der andere Elternteil?', { ohneKreuz: ['nein'], wenn: fam(/^(verheiratet|getrennt|eingetragen)$/) }),
    e('zusammen', 'uvgFamilie', 'jn', 'Lebst du mit dem anderen Elternteil zusammen?', { ohneKreuz: ['ja', 'nein'], wenn: zusammenOffen }),
    e('vor', 'uvgAnderer', 't', 'Vorname', { frei: teils }), e('nach', 'uvgAnderer', 't', 'Familienname', { frei: teils }), e('geb', 'uvgAnderer', 'd', 'Geburtsdatum', f), e('tot', 'uvgAnderer', 'jn', 'Ist der andere Elternteil verstorben?', { ohneKreuz: ['ja', 'nein'] }), e('sterbe', 'uvgAnderer', 'd', 'Sterbedatum', { wenn: ist('e', 'tot', 'ja') }), e('letzterOrt', 'uvgAnderer', 't', 'Letzter Wohnort', { wenn: ist('e', 'tot', 'ja') }),
    e('staat', 'uvgAnderer', 't', 'Staatsangehörigkeit', { frei: teils }), e('aufenthalt', 'uvgAnderer', 'w', 'Aufenthaltsrecht', { wahl: TITEL, ohneKreuz: ['anders'], frei: true, wenn: function (c) { return !!txt(c.e.staat) && !B.deutsch(c.e); } }), e('frueher', 'uvgAnderer', 't', 'Frühere Familiennamen', f), e('gebort', 'uvgAnderer', 't', 'Geburtsort', f)
  ], [
    el('str', 'uvgAnderer', 't', 'Straße und Hausnummer', f), el('ort', 'uvgAnderer', 't', 'Postleitzahl und Ort', f), el('festnetz', 'uvgAnderer', 't', 'Telefon Festnetz', f), el('mobil', 'uvgAnderer', 't', 'Telefon Mobil', f), el('mail', 'uvgAnderer', 't', 'E-Mail', f), el('zusatz', 'uvgAnderer', 't', 'Zusätzliche Angaben', f), el('land', 'uvgAnderer', 't', 'Lebt im Ausland, in welchem Land', f),
    el('partner', 'uvgAnderer', 'w', 'Lebt mit neuer Partnerin/neuem Partner zusammen?', { wahl: WEISS }), el('anderswo', 'uvgAnderer', 'w', 'Hält sich regelmäßig an einem anderen Ort auf?', { wahl: WEISS, wenn: ist('e', 'partner', 'ja') }), el('famstand', 'uvgAnderer', 't', 'Familienstand', f), el('orte', 'uvgAnderer', 't', 'Orte, an denen der andere Elternteil sich häufig aufhält', f),
    el('arbeit', 'uvgAndererGeld', 'l', 'Arbeit', { wahl: { angestellt: 'angestellt', selbst: 'selbstständig', weissnicht: 'weiß ich nicht', keine: 'arbeitet nicht' }, ohneKreuz: ['keine'] }), el('netto', 'uvgAndererGeld', 'b', 'Nettolohn im Monat', F(arbeitet('angestellt'))), el('einsatz', 'uvgAndererGeld', 't', 'Einsatzort', F(arbeitet('angestellt'))), el('ag', 'uvgAndererGeld', 't', 'Name und Branche des Arbeitgebers', F(arbeitet('angestellt'))), el('agSitz', 'uvgAndererGeld', 't', 'Firmensitz des Arbeitgebers', F(arbeitet('angestellt'))),
    el('selbstNetto', 'uvgAndererGeld', 'b', 'Netto aus Selbstständigkeit im Monat', F(arbeitet('selbst'))), el('selbstArt', 'uvgAndererGeld', 't', 'Art der selbstständigen Tätigkeit', F(arbeitet('selbst'))), el('selbstOrt', 'uvgAndererGeld', 't', 'Ort der selbstständigen Tätigkeit', F(arbeitet('selbst'))),
    el('einkuenfte', 'uvgAndererGeld', 'l', 'Weitere Einkünfte', { frei: true, wahl: { alg: 'Arbeitslosengeld', bg: 'Grundsicherungsgeld/Bürgergeld', sozial: 'Sozialhilfe', rente: 'Rente', miete: 'Vermietung und Verpachtung', sonst: 'sonstige Einkünfte', unbekannt: 'nicht bekannt' } }),
    el('algVon', 'uvgAndererGeld', 't', 'Arbeitslosengeld von', F(geld('alg'))), el('bgVon', 'uvgAndererGeld', 't', 'Jobcenter', F(geld('bg'))), el('bgNr', 'uvgAndererGeld', 't', 'BG-Nummer', F(geld('bg'))), el('sozialVon', 'uvgAndererGeld', 't', 'Sozialhilfe von', F(geld('sozial'))), el('renteVon', 'uvgAndererGeld', 't', 'Rente von', F(geld('rente'))), el('mieteWas', 'uvgAndererGeld', 't', 'Vermietung: genauere Angaben', F(geld('miete'))), el('sonstWas', 'uvgAndererGeld', 't', 'Sonstige Einkünfte: genauere Angaben', F(geld('sonst'))),
    el('kasse', 'uvgAndererGeld', 't', 'Krankenkasse', f), el('kasseNr', 'uvgAndererGeld', 't', 'Versicherungsnummer der Krankenkasse', f),
    el('ausbildungBekannt', 'uvgAndererGeld', 'jn', 'Wissen Sie etwas zu Ausbildung oder Studium?'), el('ausbildung', 'uvgAndererGeld', 'l', 'Ausbildung und Studium', { wahl: { macht: 'macht gerade eine Ausbildung', fertig: 'hat eine abgeschlossene Ausbildung', studiert: 'studiert gerade', studiert2: 'hat ein abgeschlossenes Studium', keine: 'hat keine abgeschlossene Berufsausbildung' }, wenn: ist('e', 'ausbildungBekannt', 'ja') }),
    el('machtWas', 'uvgAndererGeld', 't', 'Welche Ausbildung (läuft)', F(und(ist('e', 'ausbildungBekannt', 'ja'), bild('macht')))), el('fertigWas', 'uvgAndererGeld', 't', 'Welche Ausbildung (abgeschlossen)', F(und(ist('e', 'ausbildungBekannt', 'ja'), bild('fertig')))), el('studiertWas', 'uvgAndererGeld', 't', 'Welcher Studiengang (läuft)', F(und(ist('e', 'ausbildungBekannt', 'ja'), bild('studiert')))), el('studiert2Was', 'uvgAndererGeld', 't', 'Welcher Studiengang (abgeschlossen)', F(und(ist('e', 'ausbildungBekannt', 'ja'), bild('studiert2')))),
    el('vermoegen', 'uvgAndererGeld', 'l', 'Vermögen', { frei: true, wahl: { grund: 'Grundbesitz', spar: 'Sparguthaben', wert: 'Wertpapiere', giro: 'Girokonto', leben: 'Kapital-Lebensversicherung', kfz: 'Kraftfahrzeug', unbekannt: 'nicht bekannt' } }),
    el('grundWas', 'uvgAndererGeld', 't', 'Grundbesitz: genauere Angaben', F(verm('grund'))), el('sparWas', 'uvgAndererGeld', 't', 'Sparguthaben: genauere Angaben', F(verm('spar'))), el('wertWas', 'uvgAndererGeld', 't', 'Wertpapiere: genauere Angaben', F(verm('wert'))), el('giroWas', 'uvgAndererGeld', 't', 'Girokonto bei', F(verm('giro'))), el('lebenWas', 'uvgAndererGeld', 't', 'Lebensversicherung bei', F(verm('leben'))), el('kfzWas', 'uvgAndererGeld', 't', 'Kfz-Kennzeichen', F(verm('kfz'))),
    el('hinweise', 'uvgAndererGeld', 't', 'Was spricht für oder gegen Unterhaltszahlungen?', f),
    el('vertreter', 'uvgAnderer', 'w', 'Vormund oder rechtliche Betreuung des anderen Elternteils?', { wahl: { vormund: 'Vormund', betreuer: 'Betreuerin oder Betreuer', nein: 'nein', weissnicht: 'weiß ich nicht' } }),
    el('bvStelle', 'uvgAnderer', 't', 'Vertreten durch Jugendamt oder Organisation', F(etVertreten)), el('bvName', 'uvgAnderer', 't', 'Vertreten durch (Name)', F(etVertreten)), el('bvStr', 'uvgAnderer', 't', 'Vertretung: Straße und Hausnummer', F(etVertreten)), el('bvOrt', 'uvgAnderer', 't', 'Vertretung: Postleitzahl und Ort', F(etVertreten)), el('bvAz', 'uvgAnderer', 't', 'Vertretung: Aktenzeichen', F(etVertreten)), el('bvTel', 'uvgAnderer', 't', 'Vertretung: Telefon', F(etVertreten)), el('bvMail', 'uvgAnderer', 't', 'Vertretung: E-Mail', F(etVertreten)), el('bvZusatz', 'uvgAnderer', 't', 'Vertretung: zusätzliche Angaben', F(etVertreten)),
    // Elternschaft, Titel, Zahlungen, Bemühungen
    u('ehelich', 'uvgVater', 'jn', 'Wurde das Kind in einer Ehe geboren?', { ohneKreuz: ['ja', 'nein'] }), u('vaterschaft', 'uvgVater', 'jn', 'Vaterschaft anerkannt oder gerichtlich festgestellt?', { wenn: ist('u', 'ehelich', 'nein') }), u('vaterAntrag', 'uvgVater', 'jn', 'Antrag auf Feststellung der Vaterschaft bei Gericht gestellt?', { wenn: und(ist('u', 'ehelich', 'nein'), ist('u', 'vaterschaft', 'nein')) }),
    u('vaterGericht', 'uvgVater', 't', 'Bei welchem Gericht?', { wenn: und(ist('u', 'ehelich', 'nein'), ist('u', 'vaterschaft', 'nein'), ist('u', 'vaterAntrag', 'ja')) }), u('vaterVor', 'uvgVater', 't', 'Leiblicher Vater: Vorname', F(und(ist('u', 'ehelich', 'nein'), ist('u', 'vaterschaft', 'nein')))), u('vaterNach', 'uvgVater', 't', 'Leiblicher Vater: Name', F(und(ist('u', 'ehelich', 'nein'), ist('u', 'vaterschaft', 'nein')))),
    u('titel', 'uvgTitel', 'jn', 'Gibt es einen Unterhaltstitel für das Kind?'), u('titelAntrag', 'uvgTitel', 'jn', 'Wurde ein Antrag auf Unterhaltsfestsetzung gestellt?', { wenn: ist('u', 'titel', 'nein') }), u('vergleich', 'uvgTitel', 'jn', 'Haben Sie den anderen Elternteil durch einen Vergleich von der Unterhaltspflicht befreit?'), u('vergleichArt', 'uvgTitel', 'w', 'Vergleich', { wahl: { gericht: 'gerichtlich', ausser: 'außergerichtlich' }, wenn: ist('u', 'vergleich', 'ja') }),
    u('titelOrt', 'uvgTitel', 'w', 'Wo ist der Unterhaltstitel?', { wahl: { mir: 'bei mir', vormund: 'beim Vormund', beistand: 'beim Beistand', pfleger: 'bei der Amtspflegschaft', anwalt: 'bei der anwaltlichen Vertretung', vollzieher: 'beim Gerichtsvollzieher/bei der Gerichtsvollzieherin', jobcenter: 'beim Jobcenter', sozialamt: 'beim Sozialamt', gericht: 'beim Vollstreckungsgericht', person: 'bei einer anderen Person' }, wenn: ist('u', 'titel', 'ja') }),
    u('tpVor', 'uvgTitel', 't', 'Titel bei: Vorname', { wenn: titelPerson }), u('tpNach', 'uvgTitel', 't', 'Titel bei: Familienname', { wenn: titelPerson }), u('tpStr', 'uvgTitel', 't', 'Titel bei: Straße und Hausnummer', { wenn: titelPerson }), u('tpOrt', 'uvgTitel', 't', 'Titel bei: Postleitzahl und Ort', { wenn: titelPerson }), u('tpZusatz', 'uvgTitel', 't', 'Titel bei: zusätzliche Angaben', F(titelPerson)), u('tpAusland', 'uvgTitel', 'jn', 'Lebt diese Person im Ausland?', { ohneKreuz: ['nein'], wenn: titelPerson }), u('tpLand', 'uvgTitel', 't', 'Titel bei: Land', { wenn: und(titelPerson, ist('u', 'tpAusland', 'ja')) }),
    u('gezahlt', 'uvgZahlung', 'jn', 'Hat der andere Elternteil schon einmal Unterhalt gezahlt?'), u('voraus', 'uvgZahlung', 'jn', 'Unterhalt für mehr als einen Monat im Voraus gezahlt?')
  ], [['vorausAm', 'd', 'Vorauszahlung gezahlt am'], ['vorausHoehe', 'b', 'Höhe der Vorauszahlung'], ['vorausVon', 'da', 'Vorauszahlung für die Zeit von'], ['vorausBis', 'da', 'Vorauszahlung für die Zeit bis']].map(function (x) { return u(x[0], 'uvgZahlung', x[1], x[2], { wenn: ist('u', 'voraus', 'ja') }); }), [
    u('bemueht', 'uvgBemuehen', 'l', 'Was haben Sie unternommen, damit das Kind Unterhalt bekommt?', { wahl: { mahnung: 'schriftliche Mahnung', beratung: 'Beratung im Jugendamt', anzeige: 'Strafanzeige', suche: 'Aufenthaltsort gesucht', andere: 'andere Bemühungen', keine: 'keine Bemühungen' } }),
    u('bemuehtWas', 'uvgBemuehen', 't', 'Genauere Angaben zu den Bemühungen', { frei: true, wenn: function (c) { return !hat('u', 'bemueht', 'keine')(c); } })
  ]);

  // Schlüssel → Feldnummer (Fassung Niedersachsen); alles Übrige rechnet src/uvg-felder.js um
  var NR = (function () {
    var n = {}, reihe = function (ab, liste) { liste.split(' ').forEach(function (k, i) { if (k !== '-') n[k] = ab + i; }); };
    reihe(92, 'vor nach geb staat aufenthalt_niederlassung aufenthalt_titel frueher gebort lebt_mir lebt_anderer lebtSeitAnderer lebt_ausland auslandVon auslandBis lebt_haft haftSeit lebt_ausbildung lebt_heim heimBesuch_ja heimBesuch_nein lebt_person personSeit betreut_ja betreut_nein std1 std2 std3 std4 std5 std6 std7 ferien');
    reihe(217, 'geheim_ja geheim_nein vertretung_beistand beistandUnterhalt_ja beistandUnterhalt_nein vertretung_vormund vertretung_pfleger vertretung_anwalt vtStelle vtAnwalt vtStr vtOrt vtAz vtTel vtMail sozial_sgb2 jobcenter bg sozial_sgb12 amt amtAz kindergeld_ja kindergeld_nein kgAntrag_ja kgAntrag_abgelehnt kgAntrag_offen kgAntrag_nein kgAn_mir kgAn_anderer kgAn_person kgAusland_ja kgAusland_nein verstorben_ja verstorben_nein waise_ja waise_nein waiseAntrag_abgelehnt waiseAntrag_offen waiseAntrag_nein schaden_ja schaden_nein');
    reihe(232, 'sozialB_sgb2 jobcenterB bgB sozialB_sgb12 amtB amtAzB');
    reihe(351, 'frueherUV_ja frueherUV_nein fuvAmt fuvBis m_vor m_nach m_geb m_staat m_aufenthalt_niederlassung m_aufenthalt_titel m_frueher m_gebort m_anrede_frau m_anrede_herr m_anrede_tag m_str m_ort m_festnetz m_mobil m_zusatz m_mail m_post_melde m_post_zukunft m_post_andere m_postStr m_postOrt m_postZusatz m_postAb m_vertreter_nein m_vertreter_vormund m_vertreter_betreuer m_bvStelle m_bvName m_bvStr m_bvOrt m_bvAz m_bvTel m_bvMail m_bvZusatz');
    reihe(482, 'fs_ledig m_heirat_ja m_heiratAm et_paar_beziehung et_paar_getrennt et_trennung fs_verheiratet m_steuerklasse fs_getrennt fs_heim fs_ehe fs_trennung fs_geschieden fs_geschiedenSeit fs_verwitwet fs_verwitwetSeit fs_eingetragen lp_getrennt lp_heim lp_ehe lp_trennung fs_aufgehoben fs_aufgehobenSeit lp_verwitwet lp_verwitwetSeit');
    reihe(529, 'bic kontoVor kontoNach');
    reihe(617, 'et_vor et_nach et_geb et_sterbe et_letzterOrt et_staat et_aufenthalt_niederlassung et_aufenthalt_titel et_frueher et_gebort et_str et_ort et_festnetz et_mobil et_mail et_zusatz et_land et_partner_ja et_partner_nein et_partner_weissnicht et_anderswo_ja et_anderswo_nein et_anderswo_weissnicht et_famstand et_orte et_arbeit_angestellt et_netto et_einsatz et_ag et_agSitz et_arbeit_selbst et_selbstNetto et_selbstArt et_selbstOrt et_arbeit_weissnicht');
    reihe(727, 'et_einkuenfte_alg et_algVon et_einkuenfte_bg et_bgVon et_bgNr et_einkuenfte_sozial et_sozialVon et_einkuenfte_rente et_renteVon - et_einkuenfte_miete et_mieteWas et_einkuenfte_sonst et_sonstWas et_einkuenfte_unbekannt et_kasse et_kasseNr et_ausbildungBekannt_ja et_ausbildungBekannt_nein et_ausbildung_macht et_machtWas et_ausbildung_fertig et_fertigWas et_ausbildung_studiert et_studiertWas et_ausbildung_studiert2 et_studiert2Was et_ausbildung_keine et_vermoegen_grund et_grundWas et_vermoegen_spar et_sparWas et_vermoegen_wert et_wertWas');
    reihe(836, 'et_vermoegen_giro et_giroWas et_vermoegen_leben et_lebenWas et_vermoegen_kfz et_kfzWas et_vermoegen_unbekannt');
    [0, 1, 2].forEach(function (i) { reihe(843 + 7 * i, 'a1 a2 a3 b1 t1 t2 t3'.replace(/(\w\d)/g, 'e' + (i + 1) + '$1')); reihe(1136 + 7 * i, 'a1 a2 a3 b1 t1 t2 t3'.replace(/(\w\d)/g, 'e' + (i + 4) + '$1')); reihe(999 + 2 * i, 'e' + (i + 7) + 'a1 e' + (i + 7) + 'b1'); });
    reihe(864, 'et_hinweise et_vertreter_vormund et_vertreter_betreuer et_vertreter_nein et_vertreter_weissnicht et_bvStelle et_bvName et_bvStr et_bvOrt et_bvAz et_bvTel et_bvMail et_bvZusatz');
    reihe(965, 'vaterschaft_ja vaterschaft_nein vaterAntrag_ja vaterAntrag_nein vaterGericht vaterVor vaterNach titel_ja titel_nein titelAntrag_ja titelAntrag_nein vergleich_ja vergleich_nein vergleichArt_gericht vergleichArt_ausser titelOrt_mir titelOrt_vormund titelOrt_beistand titelOrt_pfleger titelOrt_anwalt titelOrt_vollzieher titelOrt_jobcenter titelOrt_sozialamt titelOrt_gericht titelOrt_person tpVor tpNach tpStr tpOrt tpZusatz tpAusland_ja tpLand gezahlt_ja gezahlt_nein');
    reihe(1123, 'voraus_ja voraus_nein vorausAm vorausHoehe vorausVon vorausBis bemueht_mahnung bemueht_beratung bemueht_anzeige bemueht_suche bemueht_andere bemueht_keine bemuehtWas');
    return n;
  })();
  var NUR_2026 = ['sozialB_sgb2', 'jobcenterB', 'bgB', 'sozialB_sgb12', 'amtB', 'amtAzB'];

  // ---------- Haushalt ----------
  function kinder(a) { return (a.personen || []).map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return x.i && x.p.rolle === 'kind'; }); }
  function mit(a, status) { return kinder(a).filter(function (x) { return (x.p.uvg || {}).status === status; }); }
  // Gilt ohne neue Bestätigung weiter; alles andere ist veränderlich
  var FEST = { u: ['status', 'eigen', 'elternteil', 'fuer', 'frueher', 'ehelich', 'frueherUV', 'fuvAmt', 'fuvBis'], m: ['stand', 'frueher', 'anrede', 'eltern'], e: ['lage', 'vor', 'nach', 'geb', 'staat', 'frueher', 'gebort'] };
  // u.fuer: für welchen anderen Elternteil die Antworten in VOM_ELTERNTEIL gelten. Gewechselt → sie werden neu gefragt
  var VOM_ELTERNTEIL = ['geheim', 'lebtSeitAnderer', 'betreut', 'std1', 'std2', 'std3', 'std4', 'std5', 'std6', 'std7', 'ferien', 'kgAn', 'verstorben', 'waise', 'waiseAntrag', 'schaden', 'ehelich', 'vaterschaft', 'vaterAntrag', 'vaterGericht', 'vaterVor', 'vaterNach', 'titel', 'titelAntrag', 'vergleich', 'vergleichArt', 'titelOrt', 'tpVor', 'tpNach', 'tpStr', 'tpOrt', 'tpZusatz', 'tpAusland', 'tpLand', 'gezahlt', 'zahlungen', 'voraus', 'vorausAm', 'vorausHoehe', 'vorausVon', 'vorausBis', 'bemueht', 'bemuehtWas'];
  // „ja“ von vor einem Wechsel des Kindes oder der ersten Person: Der Ort bleibt verborgen, aber das Kreuz (Gewalt angedroht) steht erst nach neuer Antwort im Vordruck. Eine neue Antwort nimmt den Merker weg (Gehoert.neu)
  function geheimAlt(u) { return (((u.zu || {}).geheim || {}).f || [])[0] === 'alt'; }
  // Beim Wechsel wird nichts gelöscht: Die Antworten zu jedem Elternteil liegen geparkt in u.alt[id] und kommen beim Zurückwechseln wieder.
  // geheim: Ein „ja“ bleibt in jedem Fall stehen, bis die Person es selbst ändert; nur ein „nein“ gilt für den neuen Elternteil nicht
  function OG() { return typeof OrtGeheim !== 'undefined' ? OrtGeheim : require('./ort-geheim.js'); } // eine Regel für alle Stellen
  function gewechselt(u) { return OG().gewechselt(u); }
  function umstellen(u, von, nach) {
    var park = {}, da = (u.alt || {})[nach] || {}, ja = u.geheim === 'ja', gAlt = geheimAlt(u); u.alt = Object.assign({}, u.alt);
    VOM_ELTERNTEIL.forEach(function (k) { if (u[k] !== undefined) park[k] = u[k]; delete u[k]; if (da[k] !== undefined) u[k] = da[k]; }); if (ja) u.geheim = 'ja';
    // Merker, wozu eine Angabe gehört, wandern mit
    var z = Object.assign({}, u.zu), mit0 = {}; VOM_ELTERNTEIL.forEach(function (k) { if (z[k]) mit0[k] = z[k]; delete z[k]; if ((da.zu || {})[k]) z[k] = da.zu[k]; }); if (ja && gAlt) { z.geheim = mit0.geheim; delete mit0.geheim; } if (Object.keys(mit0).length) park.zu = mit0; if (Object.keys(z).length) u.zu = z; else delete u.zu;
    u.alt[von] = park; delete u.alt[nach]; u.fuer = nach; return u;
  }
  // Für die Oberfläche: Nur diese beiden Funktionen ändern die Akte. Den Elternteil immer über elternteilWaehlen setzen; wurde er direkt geändert, holt bestaetige() das nach
  function bestaetige(a, tag) { (a.uvg = a.uvg || {}).stand = tag; mit(a, 'beantragen').forEach(function (x) { var u = x.p.uvg; if (!u.elternteil) return; if (gewechselt(u)) umstellen(u, u.fuer, u.elternteil); else u.fuer = u.elternteil; }); }
  function elternteilWaehlen(a, person, id) { var p = a.personen[person], u = p.uvg = p.uvg || {}, von = u.fuer || u.elternteil; if (von && von !== id) umstellen(u, von, id); u.elternteil = id; u.fuer = id; if (id === 'keiner') u.nicht = aktive(a); else delete u.nicht; }
  // Elternteile, für deren Kinder ein Antrag gestellt wird. 'keiner' gilt nur für die, die bei der Antwort schon da waren (u.nicht); kommt einer dazu, wird neu gefragt
  function aktive(a) { return mit(a, 'beantragen').filter(function (x) { return x.p.uvg.eigen !== 'nein'; }).map(function (x) { return x.p.uvg.elternteil; }).filter(function (id, i, l) { return !!id && id !== 'keiner' && l.indexOf(id) === i; }); }
  // Name oder Geburtsdatum des anderen Elternteils überschrieben: vielleicht ein anderer Mensch. Bis zur Antwort gilt nichts, was zum alten gehört (kontext(): c.mensch). „Ja“: Der neue bekommt eine eigene Kennung wie bei „Jemand anderes“,
  // die Antworten zum alten liegen geparkt und kommen zurück, wenn er wieder gewählt wird (Fund 28.12.2026: Vorher blieb still alles vom alten stehen). Merker: x.zu.mensch, eine Angabe „mensch“ gibt es nicht
  function elternteilBezug(a, x, w) {
    return Object.assign({ id: 'gleich:elternteil', seite: 'uvgAnderer', o: x, fest: [], text: [x.vor, x.nach, A().datum(x.geb)], felder: ['mensch'], da: function () { return !!(txt(x.vor) || txt(x.nach)); }, weg: function () {
      var e = a.uvg.eltern, n = 1, t = ((x.zu || {}).mensch || {}).t || []; while (e['e' + n]) n++; var neu = e['e' + n] = { vor: x.vor, nach: x.nach, geb: x.geb }; ['lage', 'vor', 'nach', 'geb'].forEach(function (k) { if (neu[k] === undefined) delete neu[k]; }); if (x.lage) neu.lage = x.lage;
      ['vor', 'nach', 'geb'].forEach(function (k, i) { if (t[i] === '?') delete x[k]; /* Name ging bei der Weitergabe nicht mit (src/akte-auszug.js) */ else if (t[i]) x[k] = t[i]; }); kinder(a).forEach(function (y) { if ((y.p.uvg || {}).elternteil === w.elternteil) elternteilWaehlen(a, y.i, 'e' + n); });
    } }, w);
  }
  // Nennen zwei Angaben sicher verschiedene Menschen? Anderer Vorname oder anderes Geburtsdatum; Fehlendes sagt nichts
  function andererMensch(x, y) { var GL = typeof Gleich !== 'undefined' ? Gleich : require('./gleich.js'), g = [x, y].map(function (o) { return A().datum((o || {}).geb); }), v = [x, y].map(function (o) { return txt((o || {}).vor); }); return (!!v[0] && !!v[1] && !GL.name(v[0], v[1])) || (!!g[0] && !!g[1] && g[0] !== g[1]); }
  // Ist offen, ob beim anderen Elternteil jetzt jemand anderes steht? Dann sind Name und übrige Angaben vielleicht von zwei Menschen: nicht vorschlagen (src/fragen-bekannt.js)
  function elternteilOffen(a, id) { var x = ((a.uvg || {}).eltern || {})[id]; return !!x && GE().wartet(elternteilBezug(a, x, { bereich: 'elternteil', elternteil: id })).length > 0; }
  // Angaben, die zu einer anderen gehören (src/gehoert.js) → [{ id, seite, person | bereich, elternteil, o, … }]. Rein lesend
  function bezuege(a) {
    var l = [], m = a.uvg || null, e = (m || {}).eltern || {}, leute = a.personen || [], pa = leute.filter(function (p, i) { return i && p.rolle === 'partner'; })[0], wer = [pa ? pa.id || 'ohne Kennung' : 'keine', (leute[0] || {}).familienstand];
    var bv = ['bvStr', 'bvOrt', 'bvAz', 'bvTel', 'bvMail', 'bvZusatz'], dazu = function (o, x, id, seite, fest, text, felder) { l.push(Object.assign({ id: id, seite: seite, o: o, fest: fest, text: text, felder: felder }, x)); };
    if (m) { var ich = { bereich: 'ich' }; dazu(m, ich, '', 'uvgFamilie', wer, [], ['partnerHeim', 'lpGetrennt', 'lpGetrenntSeit', 'steuerklasse']); dazu(m, ich, '', 'uvgIch', [m.post], [], ['postStr', 'postOrt', 'postZusatz', 'postAb']); dazu(m, ich, 'gleich:betreuung', 'uvgIch', [m.vertreter], [m.bvStelle, m.bvName], bv); }
    Object.keys(e).forEach(function (id) { var x = e[id], w = { bereich: 'elternteil', elternteil: id }; l.push(elternteilBezug(a, x, w)); dazu(x, w, '', 'uvgFamilie', wer, [], ['ehe', 'zusammen', 'paar']); dazu(x, w, 'gleich:firma', 'uvgAndererGeld', [], [x.ag], ['agSitz']); dazu(x, w, 'gleich:jobcenter', 'uvgAndererGeld', [], [x.bgVon], ['bgNr']); dazu(x, w, 'gleich:kasse', 'uvgAndererGeld', [], [x.kasse], ['kasseNr']); dazu(x, w, 'gleich:betreuung', 'uvgAnderer', [x.vertreter], [x.bvStelle, x.bvName], bv); });
    kinder(a).forEach(function (y) { var u = y.p.uvg, w = { person: y.i }; if (!u) return; dazu(u, w, 'gleich:jobcenter', 'uvgLeistungen', [], [u.jobcenter], ['bg']); dazu(u, w, 'gleich:amt', 'uvgLeistungen', [], [u.amt], ['amtAz']); dazu(u, w, 'gleich:jugendamt', 'uvgLeistungen', [], [u.fuvAmt], ['fuvBis']);
      dazu(u, w, 'gleich:vertretung', 'uvgKind', [(Array.isArray(u.vertretung) ? u.vertretung : []).join('+')], [u.vtStelle, u.vtAnwalt], ['vtStr', 'vtOrt', 'vtAz', 'vtTel', 'vtMail']); dazu(u, w, 'gleich:titelPerson', 'uvgTitel', [u.titelOrt], [u.tpVor, u.tpNach], ['tpStr', 'tpOrt', 'tpZusatz', 'tpAusland', 'tpLand']); });
    return l;
  }
  // Andere Menschen auf denselben Karten (src/personen-stand.js). Anderes Kind: seine Angaben sind weg. Andere Person auf der ersten Karte: „Bist du Mutter oder Vater?“, „der andere Elternteil“, Unterhalt und Familie meinten
  // den alten Menschen, der jetzt selbst der andere Elternteil sein kann; es bleibt, was nur das Kind oder nur den Elternteil draußen beschreibt. Ein „ja“ zum geheimen Ort bleibt immer stehen, bis es jemand selbst ändert
  var VOM_PARTNER = ['partnerHeim', 'lpGetrennt', 'lpGetrenntSeit', 'steuerklasse'], ZU_MIR = ['paar', 'trennung', 'ehe', 'zusammen', 'gemeinsame', 'geheimGrund'];
  var BEREICHE = [{ bereich: 'uvg', alt: function (a) { return [a.uvg]; }, weg: function (a, w) {
    var neu = w.karten.indexOf(((a.personen || [])[0] || {}).id) >= 0, m = a.uvg, e = (m || {}).eltern || {}, raus = function (o, l) { l.forEach(function (f) { delete o[f]; if (o.zu) delete o.zu[f]; }); };
    (a.personen || []).forEach(function (p) { var u = p.uvg, k = u && w.karten.indexOf(p.id) >= 0; if (!u || !(k || neu)) return; var n = k ? {} : B.nur(u, ['frueher', 'aufenthalt']); if (u.geheim === 'ja') { n.geheim = 'ja'; n.zu = { geheim: { f: ['alt'], t: [] } }; } if (Object.keys(n).length) p.uvg = n; else delete p.uvg; });
    if (neu && m) { Object.keys(e).forEach(function (id) { raus(e[id], ZU_MIR); }); Object.keys(m).forEach(function (f) { if (f !== 'eltern') delete m[f]; }); }
    if (w.partner && m) { raus(m, VOM_PARTNER); Object.keys(e).forEach(function (id) { raus(e[id], ['ehe', 'zusammen', 'paar']); }); }
  } }];
  // Umzug: Jugendamt, Jobcenter und Nummern können andere sein → „Stimmen diese Angaben noch?“, gelöscht wird nichts
  function umzug(a) { return { id: '', seite: 'uvgStart', o: a.uvg, fest: [(typeof AkteAnlagen !== 'undefined' ? AkteAnlagen : require('./akte-anlagen.js')).ortMerker(a)], text: [], felder: ['stand'] }; }
  function aufraeumen(a) { PS().aufraeumen(a, BEREICHE); bezuege(a).concat(umzug(a)).forEach(GE().nachfuehren); return a; }
  function gueltige(a, nurSicher) { a = PS().passend(a, BEREICHE, nurSicher); if (!GE().gewechselt(umzug(a)).length) return a; var c = PS().kopie(a); delete c.uvg.stand; return c; }
  // tag mitgegeben: veraltete Angaben fallen weg. Ohne tag: alle Antworten (zum Fragen). 'keiner' heißt nur „nicht derselbe wie bei den beantragten Kindern“: nie eine Person, die sich zwei Kinder teilen
  function kontext(a, i, tag, nurSicher) {
    a = gueltige(a, nurSicher); var p = a.personen[i], u = Object.assign({}, p.uvg), mm = a.uvg || {}; if (u.elternteil === 'keiner') u.elternteil = u.fuer = ''; if (gewechselt(u)) umstellen(u, u.fuer, u.elternteil); // nur in der Kopie
    var et = (mm.eltern || {})[u.elternteil] || {}; if (et.lage === 'bekannt' && et.tot === 'ja' && !u.verstorben) u.verstorben = 'ja'; if (!txt(u.bg) && txt(a.bgNr) && hat('u', 'sozial', 'sgb2')({ u: u })) u.bg = a.bgNr; if (u.verstorben === 'nein') u.schaden = 'nein';
    var c = { a: a, p: p, i: i, u: u, m: mm, e: (mm.eltern || {})[u.elternteil] || {}, ich: a.personen[0] || {} };
    // Gehört eine Angabe vielleicht zu etwas anderem (Name geändert), gilt sie bis zur Antwort nicht: nichts eintragen, nicht als fehlend nennen (c.wartet), sondern einmal fragen
    c.wartet = { u: [], m: [], e: [] }; bezuege(a).forEach(function (r) { var o = r.person === i ? 'u' : r.bereich === 'ich' ? 'm' : r.bereich === 'elternteil' && r.elternteil === c.u.elternteil ? 'e' : '', w = o ? GE().wartet(r) : [], alle = o ? w.concat(GE().gewechselt(r)) : []; if (!alle.length) return; c[o] = Object.assign({}, c[o]); alle.forEach(function (f) { delete c[o][f]; }); c.wartet[o] = c.wartet[o].concat(w); });
    if (c.wartet.e.indexOf('mensch') >= 0) { c.mensch = true; c.e = B.nur(c.e, ['lage', 'vor', 'nach', 'geb']); c.u = Object.assign({}, c.u); VOM_ELTERNTEIL.forEach(function (k) { if (!(k === 'geheim' && c.u.geheim === 'ja')) delete c.u[k]; }); }
    if (tag !== undefined && !B.frisch(mm.stand, tag)) { c.alt = true; ['u', 'm', 'e'].forEach(function (o) { c[o] = B.nur(c[o], FEST[o]); }); }
    return c;
  }
  // Weitere gemeinsame Kinder: im Haushalt mit demselben anderen Elternteil, dazu e.gemeinsame (außerhalb; leere Liste = keine)
  function gleichesKind(x, y) { var n = function (k) { return txt(k.vor).toLowerCase() + '|' + (A().datum(k.geb) || ''); }; return !!txt(x.vor) && !!A().datum(x.geb) && n(x) === n(y); }
  function gemeinsame(c) {
    if (c.alt) return [];
    var l = kinder(c.a).filter(function (x) { return x.i !== c.i && c.u.elternteil && (x.p.uvg || {}).eigen !== 'nein' && (x.p.uvg || {}).elternteil === c.u.elternteil; }).map(function (x) { return { vor: x.p.vor, nach: x.p.nach, frueher: x.p.uvg.frueher, geb: x.p.geb, bei: x.p.uvg.lebt, i: x.i }; });
    (Array.isArray(c.e.gemeinsame) && c.e.lage !== 'unbekannt' ? c.e.gemeinsame : []).forEach(function (k) { if (!gleichesKind(k, c.p) && !l.some(function (y) { return gleichesKind(k, y); })) l.push(k); }); // im Haushalt schon erfasst: nicht doppelt
    return l;
  }
  function kindOk(k, tag) { return !!(txt(k.vor) && txt(k.nach) && A().datumLage(k.geb, 'vor', tag)); }
  function zahlungen(c, tag) { return (Array.isArray(c.u.zahlungen) ? c.u.zahlungen : []).map(function (z) { return { am: A().datumLage((z || {}).am, 'vor', tag), hoehe: A().betrag((z || {}).hoehe).replace(/^0,00$/, '') }; }); }
  function ohneWohnung(c) { return (c.ich.jn || {}).keinWohnsitz === 'ja'; }
  // Geplanter Umzug in der Vergangenheit: neu fragen
  function umzugVorbei(c, tag) { return c.m.post === 'zukunft' && !!A().datum(c.m.postAb) && !A().datumLage(c.m.postAb, 'nach', tag); }
  function vorTag(v, tag) { var g = A().datum(v); return !!g && !!tag && g.split('.').reverse().join('-') < tag; }
  // Heirat „in den nächsten 12 Monaten“ mit Datum vorbei oder später: passt nicht zusammen. Auslandsschuljahr, das schon zu Ende ist: Wohnen neu fragen
  function heiratPasstNicht(c, tag) { if (c.ich.familienstand !== 'ledig' || c.m.heirat !== 'ja' || !A().datum(c.m.heiratAm)) return false; var g = A().datumLage(c.m.heiratAm, 'nach', tag); return !g || g.split('.').reverse().join('-') > (+tag.slice(0, 4) + 1) + tag.slice(4); }
  function auslandVorbei(c, tag) { return c.u.lebt === 'ausland' && vorTag(c.u.auslandBis, tag); }
  // Geheimhaltung gilt für den ganzen Haushalt und auch bei veralteten Angaben. Offen oder ein „ja“ → keine Anschrift
  // Widerspruch nur zwischen Kindern, für die du selbst den Antrag stellst
  function eigeneKinder(a) { return mit(a, 'beantragen').filter(function (x) { return x.p.uvg.eigen !== 'nein'; }); }
  function geheim(a) { return OG().ja(a); }
  // Auch wenn die Frage nur bei einem Geschwister noch offen ist: Alle Blätter gehen zusammen ab, sonst verrät das eine, was das andere verschweigt (Prüferfund 26.12.2026)
  function ohneOrt(c) { return c.u.geheim !== 'nein' || !!OG().lage(c.a); }
  // Alles, was die Gegend verraten kann, auch Aktenzeichen und freie Texte (David/Koordination 25.12.2026: sichere Seite). Nicht dabei: Anschrift und Aufenthalt des anderen Elternteils (kennt er selbst, das Jugendamt braucht sie)
  var ORT = /^(m_(lpGetrenntSeit|str|ort|festnetz|mobil|mail|zusatz|post.*|bv.*)|vt(Stelle|Anwalt|Str|Ort|Az|Tel|Mail)|(jobcenter|bg|amt|amtAz)B?|fuvAmt|ferien|tp(Vor|Nach|Str|Ort|Zusatz|Land)|vaterGericht|bemuehtWas|et_(einsatz|ag|agSitz|selbstOrt|algVon|bgVon|bgNr|sozialVon|renteVon|trennung|hinweise|bv.*))$/;
  // Beantwortet, aber wegen Geheimhaltung nicht eingetragen → einzeln melden
  function geheimLeer(c, tag) { return ORTICH.filter(function (x) { return txt(c.ich[x[1]]); }).map(function (x) { return x[0]; }).concat(B.sammeln(FRAGEN, c, tag).filter(function (z) { return ORT.test(z.f.k) && z.lage === 'ok'; }).map(function (z) { return z.f.k; })); }
  var ORTICH = [['m_str', 'str'], ['m_ort', 'ort'], ['m_tel', 'tel']];
  // Mögliche Ausschlüsse und Voraussetzungen (§ 1 UVG): nie eine Sperre, das Jugendamt entscheidet
  var HINWEISE = {
    ausschlussEhe: 'Du bist verheiratet oder verpartnert und lebst nicht getrennt: Unterhaltsvorschuss ist möglicherweise ausgeschlossen. Bitte beim Jugendamt klären.',
    ausschlussZusammen: 'Du lebst mit dem anderen Elternteil zusammen: Unterhaltsvorschuss ist möglicherweise ausgeschlossen. Bitte beim Jugendamt klären.',
    ausschlussWohnen: 'Das Kind lebt nicht bei dir: Unterhaltsvorschuss ist möglicherweise ausgeschlossen. Bitte beim Jugendamt klären.',
    mitbetreuung: 'Der andere Elternteil betreut das Kind zu einem großen Teil: Unterhaltsvorschuss ist möglicherweise ausgeschlossen. Bitte beim Jugendamt klären.',
    ab12: 'Ab 12 Jahren gilt zusätzlich: Das Kind braucht keine Leistungen vom Jobcenter (SGB II), oder du hast ein eigenes Einkommen von mindestens 600 € brutto im Monat, ohne Kindergeld. Bitte beim Jugendamt klären.',
    geheim: 'Der Ort soll geheim bleiben: Anschrift, Telefon, E-Mail, Einrichtung, Postanschrift und alles andere, was die Gegend verraten kann, bleiben leer. Kläre vor dem Abgeben mit dem Jugendamt, wie es dich erreicht und was du ihm wie mitteilst. Auch Bescheide, Schreiben und andere Nachweise können deine Anschrift zeigen.',
    geheimAnderesKind: 'Bei einem anderen Kind im Haushalt steht, dass der Ort geheim bleiben muss. Darum bleiben die Ortsangaben auch hier leer. Stimmt das nicht mehr, ändere die Antwort bei diesem Kind.',
    geheimKonto: 'Zu Punkt 8 des Antrags: Mit der Unterschrift erlaubst du, dass deine Bankverbindung an den anderen Elternteil weitergegeben wird. Sprich vorher mit dem Jugendamt darüber.',
    andererAntrag: 'Du bist nicht Mutter oder Vater dieses Kindes. Den Antrag stellt der Elternteil, bei dem das Kind lebt, oder die gesetzliche Vertretung des Kindes (§ 9 Abs. 1 UVG).'
  };
  // „9“, „4,5 Std.“, „8 bis 18 Uhr“, „8:30-12:00“, „ganzer Tag“; '' = 0; sonst null
  function stunden(v) {
    var t = txt(v).toLowerCase(), m; if (!t || /^(-+|keine?|nie|gar nicht)$/.test(t)) return 0; if (/^(ganztags|den ganzen tag|ganzer tag)$/.test(t)) return 24;
    m = /^(?:ca\.? ?)?(\d{1,2})(?:[.,](\d+))? ?(?:h|std\.?|stunden?)?$/.exec(t); if (m) return +(m[1] + '.' + (m[2] || 0));
    m = /^(?:von )?(\d{1,2})(?:[:.](\d{2}))?(?: ?uhr)? ?(?:-|–|bis) ?(\d{1,2})(?:[:.](\d{2}))?(?: ?uhr)?$/.exec(t); if (!m) return null; var d = (+m[3] + (m[4] || 0) / 60) - (+m[1] + (m[2] || 0) / 60); return d < 0 ? d + 24 : d;
  }
  function hinweise(c, tag) {
    if (c.u.eigen === 'nein') return ['andererAntrag'];
    var aus = [], fs = c.ich.familienstand, paar = (fs === 'verheiratet' || (fs === 'eingetragen' && c.m.lpGetrennt !== 'ja')) && c.m.partnerHeim !== 'ja', mitEt = bekannt(c) && lebtNoch(c) && (eheMitEt(c) ? paar : zusammenOffen(c) && c.e.zusammen === 'ja'), alt = A().alter(c.p.geb, tag);
    if (mitEt) aus.push('ausschlussZusammen'); else if (paar) aus.push('ausschlussEhe'); if (c.u.lebt && c.u.lebt !== 'mir') aus.push('ausschlussWohnen');
    if (lebtNoch(c) && c.u.betreut === 'ja') { var std = [1, 2, 3, 4, 5, 6, 7].map(function (n) { return stunden(c.u['std' + n]); }); // Text, den SoLo nicht als Zahl lesen kann → lieber auch hinweisen
      if (std.some(function (x) { return x === null; }) || std.reduce(function (s, x) { return s + x; }, 0) >= 0.4 * 168) aus.push('mitbetreuung'); } // ab 40 % (BVerwG 12.12.2023, 5 C 9.22; src/rules.js)
    if (alt !== null && alt >= 12 && alt < 18) aus.push('ab12'); if (geheim(c.a)) { aus.push('geheim', 'geheimKonto'); if (c.u.geheim === 'nein' && !eigeneKinder(c.a).some(function (x) { return x.p.uvg.geheim === 'ja'; })) aus.push('geheimAnderesKind'); }
    return aus;
  }
  function minder(p, tag) { var x = A().alter(p.geb, tag); return x !== null && x < 18; }

  function stamm(p, i, tag, ich) { return ['vor', 'nach', 'geb', 'staat'].concat(ich ? ((p.jn || {}).keinWohnsitz === 'ja' || ich === 'geheim' ? [] : ['str', 'nr', 'plz', 'ort']) : ['geburtsort']).filter(function (k) { return k === 'geb' ? !A().datumLage(p.geb, 'vor', tag) : k === 'plz' ? !A().plz(p.plz) : !txt(p[k]); }).map(function (k) { return { id: k, seite: 'person', person: i }; }); }
  function voll18(p, tag) { var x = A().alter(p.geb, tag); return x !== null && x >= 18; } // erwachsene Kinder im Haushalt: nichts zu fragen
  function auswahl(a, tag) { return kinder(a).filter(function (x) { return !voll18(x.p, tag); }); } // Kinder, für die ein Antrag infrage kommt (auch ohne Geburtsdatum)
  function elternteilOk(a, u) { var id = (u || {}).elternteil, nicht = (u || {}).nicht || []; return id === 'keiner' ? aktive(a).every(function (x) { return nicht.indexOf(x) >= 0; }) : !!(id && ((a.uvg || {}).eltern || {})[id]); }
  // Enkel und andere fremde Kinder (eigen 'nein') sind keine gemeinsamen Kinder
  function geschwisterOffen(a, i) { return kinder(a).some(function (x) { var v = x.p.uvg || {}; return x.i !== i && v.eigen !== 'nein' && (!elternteilOk(a, v) || (v.status === 'beantragen' && v.elternteil === 'keiner')); }); }
  function fehlende(a, tag) {
    var aus = PS().offene(a, BEREICHE); a = gueltige(a, true); var K = A(), ich = (a.personen || [])[0] || {}, da = {}, dazu = function (x) { var k = JSON.stringify(x); if (!da[k]) { da[k] = 1; aus.push(x); } };
    stamm(ich, 0, tag, geheim(a) ? 'geheim' : true).forEach(dazu); if (K.FAM.indexOf(ich.familienstand) < 0) dazu({ id: 'familienstand', seite: 'familie', person: 0 }); else if (mit(a, 'beantragen').length && /^(getrennt|geschieden|aufgehoben)$/.test(ich.familienstand) && PS().seitFehlt(ich, tag)) dazu({ id: 'familienstandSeit', seite: 'familie', person: 0 });
    if (!kinder(a).length) dazu({ id: 'kind', seite: 'haushalt' });
    if (mit(a, 'beantragen').length && !B.frisch((a.uvg || {}).stand, tag)) dazu((a.uvg || {}).stand ? { id: 'stand', seite: 'uvgStart', grund: 'veraltet' } : { id: 'stand', seite: 'uvgStart' });
    kinder(a).forEach(function (x) { if (STATUS.indexOf((x.p.uvg || {}).status) < 0) { if (!voll18(x.p, tag)) dazu({ id: 'status', seite: 'uvgKind', person: x.i }); } else if (x.p.uvg.status === 'beantragen' && K.datum(x.p.geb) && !minder(x.p, tag)) dazu({ id: 'status', seite: 'uvgKind', person: x.i, grund: 'widerspruch' }); }); // nur bis zum 18. Geburtstag (§ 1 Abs. 1a UVG)
    // Jedes andere Kind im Haushalt, auch erwachsen oder ohne Antrag: „Hat es denselben anderen Elternteil?“ (elternteil = Kennung oder 'keiner')
    if (mit(a, 'beantragen').some(function (x) { return x.p.uvg.eigen !== 'nein'; })) kinder(a).forEach(function (x) { var v = x.p.uvg || {}; if (v.status !== 'beantragen' && v.eigen !== 'nein' && !elternteilOk(a, v)) dazu({ id: 'elternteil', seite: 'uvgGeschwister', person: x.i }); });
    mit(a, 'beantragen').forEach(function (x) {
      var c = kontext(a, x.i, undefined, true), wider = function (id, seite) { dazu({ id: id, seite: seite, person: x.i, grund: 'widerspruch' }); }; if (c.u.eigen === 'nein') return; // jemand anderes stellt den Antrag: nichts weiter fragen
      stamm(x.p, x.i, tag).forEach(dazu); if (!txt(c.u.elternteil)) dazu({ id: 'elternteil', seite: 'uvgAnderer', person: x.i });
      B.sammeln(FRAGEN, c, tag).forEach(function (z) { if (z.lage !== 'fehlt' || (c.mensch && (z.f.o === 'e' || (z.f.o === 'u' && VOM_ELTERNTEIL.indexOf(z.f.id) >= 0))) || c.wartet[z.f.o].indexOf(z.f.id) >= 0 || (geheim(a) && ORT.test(z.f.k)) || (z.f.o === 'e' && !txt(c.u.elternteil))) return; var o = z.f.o; dazu(o === 'u' ? { id: z.f.id, seite: z.f.gruppe, person: x.i } : o === 'm' ? { id: z.f.id, seite: z.f.gruppe, bereich: 'ich' } : { id: z.f.id, seite: z.f.gruppe, bereich: 'elternteil', elternteil: c.u.elternteil }); });
      bezuege(a).forEach(function (r) { if (!r.id || !GE().wartet(r).length || (c.mensch && r.bereich === 'elternteil' && r.id !== 'gleich:elternteil') || !(r.person === x.i || r.bereich === 'ich' || (r.bereich === 'elternteil' && r.elternteil === c.u.elternteil))) return; var q = { id: r.id, seite: r.seite }; if (r.person != null) q.person = r.person; if (r.bereich) q.bereich = r.bereich; if (r.elternteil) q.elternteil = r.elternteil; dazu(q); });
      if (geheimAlt(c.u)) dazu({ id: 'geheim', seite: 'uvgWohnen', person: x.i }); // noch einmal bestätigen
      if (c.u.gezahlt === 'ja') { var zl = zahlungen(c, tag); if (!zl.length || zl.some(function (z) { return !z.am || !z.hoehe; })) dazu({ id: 'zahlungen', seite: 'uvgZahlung', person: x.i }); }
      if (c.u.elternteil && !c.mensch) {
        gemeinsame(c).forEach(function (k) { if (k.i != null ? !c.a.personen[k.i].uvg.lebt || !kindOk(k, tag) : !kindOk(k, tag) || !/^(mir|anderer|person)$/.test(k.bei)) dazu(k.i != null ? { id: 'geschwister', seite: 'uvgGeschwister', person: k.i } : { id: 'gemeinsame', seite: 'uvgGeschwister', bereich: 'elternteil', elternteil: c.u.elternteil }); });
        if (!Array.isArray(c.e.gemeinsame) && c.e.lage !== 'unbekannt') dazu({ id: 'gemeinsame', seite: 'uvgGeschwister', bereich: 'elternteil', elternteil: c.u.elternteil }); // auch Kinder außerhalb des Haushalts
        (Array.isArray(c.e.weitere) ? c.e.weitere : []).forEach(function (k) { if (!txt(k.vor) || !txt(k.nach)) dazu({ id: 'weitere', seite: 'uvgGeschwister', bereich: 'elternteil', elternteil: c.u.elternteil }); });
      }
      if (c.u.voraus === 'ja' && c.u.gezahlt === 'nein') wider('gezahlt', 'uvgZahlung'); if (c.u.kindergeld === 'nein' && (x.p.kg || {}).status === 'beziehe') wider('kindergeld', 'uvgLeistungen');
      if (!geheim(a) && umzugVorbei(c, tag)) dazu({ id: 'postAb', seite: 'uvgIch', bereich: 'ich', grund: 'widerspruch' }); if (!geheim(a) && ohneWohnung(c) && c.m.post === 'melde') dazu({ id: 'post', seite: 'uvgIch', bereich: 'ich', grund: 'widerspruch' });
      if (heiratPasstNicht(c, tag)) dazu({ id: 'heiratAm', seite: 'uvgFamilie', bereich: 'ich', grund: 'widerspruch' }); if (auslandVorbei(c, tag)) { wider('lebt', 'uvgWohnen'); wider('auslandBis', 'uvgWohnen'); } // zurück oder verlängert: Eine der beiden Antworten zu ändern genügt
      if (c.u.geheim === 'nein') { var ja = eigeneKinder(a).filter(function (y) { return y.p.uvg.geheim === 'ja'; }); if (ja.length) dazu({ id: 'geheim', seite: 'uvgWohnen', person: x.i, grund: 'widerspruch', kind: ja[0].i, name: txt(ja[0].p.vor) }); } // kind, name: bei welchem Kind „ja“ steht
      if (c.e.lage === 'bekannt' && c.e.tot === 'ja' && c.u.verstorben === 'nein') wider('verstorben', 'uvgLeistungen');
      if (c.u.vorausVon && c.u.vorausBis && K.datum(c.u.vorausVon) && K.datum(c.u.vorausBis) && K.datum(c.u.vorausVon).split('.').reverse().join('') > K.datum(c.u.vorausBis).split('.').reverse().join('')) wider('vorausBis', 'uvgZahlung');
    });
    if (kinder(a).length && kinder(a).every(function (x) { return STATUS.indexOf((x.p.uvg || {}).status) >= 0 || voll18(x.p, tag); }) && !mit(a, 'beantragen').length) dazu(auswahl(a, tag).length ? { id: 'status', seite: 'uvgKind', grund: 'widerspruch' } : { id: 'keinKind', seite: 'uvgKind', grund: 'sperre' }); // kein Kind unter 18: erklären statt immer wieder fragen
    return aus;
  }

  // ---------- Einträge ----------
  function mobil(t) { return /^(\+49|0049|0)[\s\-/()]*1[567]/.test(txt(t)); }
  function ortLand(p) { var o = txt(p.geburtsort), l = txt(p.geburtsland); return o && l && !/^deutschland$/i.test(l) ? o + ', ' + l : o; }
  function privat0(a, privat) { return A().privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }; }
  function familie(c, tag) {
    var K = A(), ich = c.ich, fs = ich.familienstand, aus = [], x = function (k) { aus.push({ k: k }); }, t = function (k, v) { if (v) aus.push({ k: k, wert: v }); }, seit = PS().seit(ich, tag), ehe = bekannt(c) && eheMitEt(c);
    if (fs === 'ledig') x('fs_ledig');
    if (fs === 'verheiratet' || fs === 'getrennt') { x('fs_verheiratet'); if (fs === 'getrennt') { x('fs_getrennt'); t('fs_trennung', seit && 'getrennt seit ' + seit); } if (c.m.partnerHeim === 'ja') x('fs_heim'); if (ehe) x('fs_ehe'); } // Akte: „getrennt“ = verheiratet und dauernd getrennt
    if (fs === 'eingetragen') { x('fs_eingetragen'); if (c.m.lpGetrennt === 'ja') { x('lp_getrennt'); if (!ohneOrt(c)) t('lp_trennung', c.m.lpGetrenntSeit); } if (c.m.partnerHeim === 'ja') x('lp_heim'); if (ehe) x('lp_ehe'); }
    if (fs === 'geschieden') { x('fs_geschieden'); t('fs_geschiedenSeit', seit); } if (fs === 'aufgehoben') { x('fs_aufgehoben'); t('fs_aufgehobenSeit', seit); }
    if (fs === 'verwitwet' && /^(ehe|lp)$/.test(c.m.verwitwet)) { var v = c.m.verwitwet === 'lp' ? 'lp_' : 'fs_'; x(v + 'verwitwet'); t(v + 'verwitwetSeit', K.datumLage(c.m.verwitwetSeit, 'vor', tag)); }
    return aus;
  }
  var SELBST = /^(m_partnerHeim|m_lpGetrennt|m_verwitwet|m_verwitwetSeit|et_ehe)/; // setzt familie()
  // Angaben, die nur zusammen gelten: passt eine nicht ins Feld, bleiben alle leer
  var GRUPPE = [/^et_(vor|nach|geb)$/, /^et_(ag|agSitz)$/, /^et_bg(Von|Nr)$/, /^et_kasse(Nr)?$/, /^et_(str|ort)$/, /^et_bv/, /^vt/, /^m_bv/, /^(titelOrt_person|tp.*)$/, /^(iban|konto.*)$/, /^vater(Vor|Nach)$/, /^m_(str|ort)$/, /^m_post(Str|Ort|Zusatz|Ab|_zukunft|_andere)$/, /^voraus(Am|Hoehe|Von|Bis)$/, /^fuv/, /^jobcenterB?$|^bgB?$/, /^amt/];
  function eintraege(a, privat, tag, fo) {
    var c = kontext(a, fo.person, tag || ''), K = A(), aus = [], t = function (k, v) { v = txt(v); if (v) aus.push({ k: k, wert: v }); }, x = function (k) { aus.push({ k: k }); }; aus.art = 'UVG'; aus.blatt = /^(m_)?(vor|nach)$/; aus.gruppen = GRUPPE; if ((c.p.uvg || {}).status !== 'beantragen' || c.u.eigen !== 'ja') return aus;
    var person = function (v, p) { t(v + 'vor', p.vor); t(v + 'nach', p.nach); t(v + 'geb', K.datumLage(p.geb, 'vor', tag)); t(v + 'staat', p.staat); t(v + 'gebort', ortLand(p)); };
    person('', c.p); person('m_', c.ich); var an = B.anschrift(c.ich); var zu = ohneOrt(c); if (an.str && an.ort && !ohneWohnung(c) && !zu) { t('m_str', an.str); t('m_ort', an.ort); } if (!zu) t(mobil(c.ich.tel) ? 'm_mobil' : 'm_festnetz', c.ich.tel);
    var halberElternteil = c.e.lage === 'bekannt' && !(txt(c.e.vor) && txt(c.e.nach)); // erst mit ganzem Namen eintragen
    var erhaelt = function (v) { return hat('u', 'sozial', v)(c); }, l = B.eintraege(B.sammeln(FRAGEN, c, tag));
    l.forEach(function (z) {
      if ((zu && ORT.test(z.k)) || (/^m_heirat/.test(z.k) && heiratPasstNicht(c, tag)) || (/^(lebt_|ausland)/.test(z.k) && auslandVorbei(c, tag))) return;
      if (halberElternteil && /^et_/.test(z.k) || (z.k === 'm_postAb' && umzugVorbei(c, tag))) return;
      if (SELBST.test(z.k) || (/^sozialB_/.test(z.k) && erhaelt(z.k.slice(8)))) return;
      if (/^(jobcenter|bg)$/.test(z.k) && !erhaelt('sgb2') || /^(amt|amtAz)$/.test(z.k) && !erhaelt('sgb12')) z = { k: z.k + 'B', wert: z.wert }; // nur beantragt: diese Frage gibt es erst im Vordruck von 2026
      aus.push(z); if (/^kgAntrag_(abgelehnt|offen)$/.test(z.k)) x('kgAntrag_ja');
    });
    if (c.u.geheim === 'ja' && c.e.geheimGrund === 'ja' && !geheimAlt(c.u)) x('geheim_ja');
    familie(c, tag).forEach(function (z) { aus.push(z); });
    // Zeilen: Schlüssel e<Zeile>a1…, damit WohngeldAntrag.fuellen eine Zeile ganz oder gar nicht einträgt
    var zeile = function (z, k, kreuz) { var v = 'e' + z; t(v + 'a1', k.vor); t(v + 'a2', k.nach); t(v + 'a3', k.frueher); t(v + 'b1', K.datumLage(k.geb, 'vor', tag)); if (kreuz >= 0) x(v + 't' + (kreuz + 1)); };
    if (bekannt(c) && !halberElternteil) (Array.isArray(c.e.weitere) ? c.e.weitere : []).filter(function (k) { return txt(k.vor) && txt(k.nach); }).slice(0, 3).forEach(function (k, i) { zeile(i + 1, k, ['ja', 'nein', 'weissnicht'].indexOf(k.dort)); });
    gemeinsame(c).filter(function (k) { return kindOk(k, tag); }).slice(0, 3).forEach(function (k, i) { zeile(i + 4, k, ['mir', 'anderer', 'person'].indexOf(k.bei)); });
    if (c.u.gezahlt === 'ja') { var zl = zahlungen(c, tag); if (zl.length <= 3 && zl.every(function (z) { return z.am && z.hoehe; })) zl.forEach(function (z, i) { t('e' + (i + 7) + 'a1', z.am); t('e' + (i + 7) + 'b1', z.hoehe); }); }
    var ko = B.konto(a, privat0(a, privat)); if (ko && (ko.eigen || ko.inhaber)) { t('iban', ko.iban); if (ko.inhaber) { t('kontoVor', ko.inhaber.vor); t('kontoNach', ko.inhaber.nach); } }
    return aus;
  }
  function formulare(a) { return mit(a, 'beantragen').map(function (x) { return { vordruck: (x.p.uvg || {}).eigen === 'nein' ? '' : 'UVG', person: x.i, datenblatt: true }; }); }

  // Nachweise nach Punkt 7 des Vordrucks (die Nummern unterscheiden sich je Stand, darum Namen)
  function beilagen(c) {
    var u = c.u, aus = ['geburtsurkunde'], b = function (an, x) { if (an) aus.push(x); }, bm = function (v) { return hat('u', 'bemueht', v)(c); }, fs = c.ich.familienstand;
    b(['sgb2', 'sgb12'].some(function (v) { return hat('u', 'sozial', v)(c); }), 'leistungsbescheid'); b(u.kgAusland === 'ja', 'kindergeldAusland'); b(u.verstorben === 'ja' && (u.waise === 'ja' || u.waiseAntrag === 'abgelehnt'), 'waisenbescheid'); b(u.schaden === 'ja', 'schadensersatz');
    b([c.p, c.ich].some(function (p) { return txt(p.staat) && !B.deutsch(p); }), 'aufenthaltstitel'); b(/^(vormund|betreuer)$/.test(c.m.vertreter), 'betreuerausweis'); b(fs === 'getrennt' || (fs === 'eingetragen' && c.m.lpGetrennt === 'ja'), 'trennung'); b(/^(verheiratet|getrennt|eingetragen)$/.test(fs) && c.m.partnerHeim === 'ja', 'aufenthaltPartner');
    if (u.ehelich === 'nein') { b(u.vaterschaft === 'ja', 'vaterschaft'); b(u.vaterschaft === 'nein' && u.vaterAntrag === 'ja', 'vaterschaftsantrag'); } b(u.titel === 'nein' && u.titelAntrag === 'ja', 'titelantrag'); b(u.vergleich === 'ja', 'vergleich'); b(u.titel === 'ja' && u.titelOrt === 'mir', 'unterhaltstitel');
    b(bm('mahnung'), 'mahnung'); b(bm('beratung'), 'beratung'); b(bm('anzeige'), 'strafanzeige'); b(bm('suche'), 'suche'); b(bm('andere'), 'bemuehungen'); b(u.kindergeld === 'nein' && u.kgAntrag === 'abgelehnt', 'kindergeldAblehnung'); b(u.kindergeld === 'nein' && u.kgAntrag === 'offen', 'kindergeldAntrag');
    return aus.map(function (x) { return 'beilage:' + x; });
  }
  function vonHand(a, privat, tag, fo, ergebnis) {
    a = gueltige(a); var c = kontext(a, fo.person), aus = c.u.eigen === 'nein' ? ['hinweis:andererAntrag', 'datenblatt'] : ['unterschrift', 'stelle'], dazu = function (x) { if (aus.indexOf(x) < 0) aus.push(x); }, ko = B.konto(a, privat0(a, privat)), fs = c.ich.familienstand; if (c.u.eigen === 'nein') return aus;
    hinweise(c, tag).forEach(function (h) { dazu('hinweis:' + h); }); if (geheim(a)) { dazu('geheim'); if (c.u.geheim === 'ja' && (c.e.geheimGrund !== 'ja' || geheimAlt(c.u))) dazu('geheimKreuz'); geheimLeer(c, tag).forEach(function (k) { dazu('geheimLeer:' + k); }); } else if (ohneOrt(c)) dazu('geheimOffen');
    if (geschwisterOffen(a, c.i)) dazu('offen:geschwister');
    if (!ko || (!ko.eigen && !ko.inhaber)) dazu('konto'); dazu('bic'); if (!B.frisch(c.m.stand, tag)) dazu('stand'); if (ohneWohnung(c)) dazu('keinWohnsitz'); if (!txt(c.ich.tel) && !geheim(a)) dazu('offen:tel'); if (!txt(c.ich.geburtsort)) dazu('offen:m_gebort');
    if (c.e.lage === 'unbekannt') dazu('andererUnbekannt'); if (hat('e', 'einkuenfte', 'rente')(c) && bekannt(c)) dazu('offen:et_renteNr');
    if (/^(getrennt|geschieden|aufgehoben)$/.test(fs) && !PS().seit(c.ich, tag)) dazu('familienstandSeit');
    B.sammeln(FRAGEN, c, tag).forEach(function (z) { if (z.lage === 'offen' && !(geheim(a) && ORT.test(z.f.k))) dazu('offen:' + z.f.k); });
    if (bekannt(c) && !Array.isArray(c.e.weitere)) dazu('offen:weitere'); if (bekannt(c) && (c.e.weitere || []).some(function (k) { return !txt(k.vor) || !txt(k.nach) || !WEISS[k.dort] || !A().datumLage(k.geb, 'vor', tag); })) dazu('offen:weitereKinder'); if (bekannt(c) && (c.e.weitere || []).length > 3) dazu('mehrWeitere'); if (gemeinsame(c).length > 3) dazu('mehrGemeinsame'); if (c.u.gezahlt === 'ja' && zahlungen(c, tag).length > 3) dazu('mehrZahlungen');
    if (gemeinsame(c).some(function (k) { return /^(ausland|haft|ausbildung|heim)$/.test(k.bei); })) dazu('geschwisterWohnen');
    if (['aufenthalt'].some(function (k) { return c.u[k] === 'anders' || c.m[k] === 'anders'; })) dazu('aufenthaltAnders');
    beilagen(c).forEach(dazu);
    B.nachFuellen(ergebnis).forEach(dazu);
    return aus;
  }

  // Alles zum Abschreiben oder Beilegen: [{ gruppe, name, wert, fehlt?, offen? }]. Ohne person: alle beantragten Kinder nacheinander
  function datenblatt(a, privat, tag, person) {
    if (person == null) return mit(a, 'beantragen').reduce(function (l, x) { return l.concat(datenblatt(a, privat, tag, x.i).map(function (z) { z.wer = x.i; return z; })); }, []); // wer: zu welchem Kind die Zeile gehört (src/antrag-fertig.js jeKind)
    var c = kontext(a, person, tag || ''), K = A(), aus = [], ko = B.konto(a, privat0(a, privat)), wer = txt(txt(c.p.vor) + ' ' + txt(c.p.nach)), z = function (g, name, v, frei) { var x = { gruppe: g, name: name, wert: txt(v) }; if (!x.wert) x[frei ? 'offen' : 'fehlt'] = true; aus.push(x); }; if ((c.p.uvg || {}).status !== 'beantragen') return aus;
    var zu = ohneOrt(c);
    var leute = function (g, p, ich) { z(g, 'Vorname', p.vor); z(g, 'Familienname', p.nach); z(g, 'Geburtsdatum', K.datumLage(p.geb, 'vor', tag)); z(g, 'Geburtsort', ortLand(p), ich); z(g, 'Staatsangehörigkeit', p.staat); };
    var alle = B.sammeln(FRAGEN, c, tag), teil = function (g) { alle.filter(function (x) { return x.f.gruppe === g && x.f.k !== 'et_lage' && !(zu && ORT.test(x.f.k) && (x.lage !== 'ok' || !geheim(a))); }).forEach(function (x) { aus.push(zu && ORT.test(x.f.k) ? { gruppe: GRUPPEN[x.f.gruppe], name: x.f.name, wert: B.GEHEIM } : B.zeilen([x], GRUPPEN)[0]); if (x.f.o === 'e') aus[aus.length - 1].andererElternteil = true; }); };
    hinweise(c, tag).forEach(function (h) { z(GRUPPEN.hinweis, 'Hinweis', HINWEISE[h]); });
    if (c.u.eigen === 'nein') { leute(GRUPPEN.uvgKind + ': ' + wer, c.p); return aus; }
    if (c.alt) aus.push({ gruppe: GRUPPEN.uvgKind + ': ' + wer, name: 'Sind die Angaben noch aktuell? Bitte in SoLo bestätigen', wert: '', fehlt: true });
    var kk = GRUPPEN.uvgKind + ': ' + wer; leute(kk, c.p); teil('uvgKind'); teil('uvgWohnen'); teil('uvgLeistungen');
    var g = GRUPPEN.uvgIch, an = B.anschrift(c.ich); leute(g, c.ich, true); if (zu) z(g, 'Anschrift, Telefon, Einrichtung und Postanschrift', geheim(a) ? B.GEHEIM : ''); else if (ohneWohnung(c)) z(g, 'Anschrift', 'zurzeit ohne feste Wohnung'); else { z(g, 'Straße und Hausnummer', an.str); z(g, 'Postleitzahl und Ort', an.ort); } if (!zu) z(g, 'Telefon', c.ich.tel, true); teil('uvgIch');
    var FS = { ledig: 'ledig', verheiratet: 'verheiratet', getrennt: 'verheiratet, dauernd getrennt lebend', geschieden: 'geschieden', verwitwet: 'verwitwet', eingetragen: 'eingetragene Lebenspartnerschaft', aufgehoben: 'aufgehobene Lebenspartnerschaft' };
    g = GRUPPEN.uvgFamilie; z(g, 'Familienstand', FS[c.ich.familienstand]); if (/^(getrennt|geschieden|aufgehoben)$/.test(c.ich.familienstand)) z(g, 'seit', PS().seit(c.ich, tag)); teil('uvgFamilie');
    g = GRUPPEN.uvgKonto; z(g, 'IBAN', ko && ko.iban); if (ko) z(g, 'Kontoinhaber', ko.eigen ? txt(c.ich.vor) + ' ' + txt(c.ich.nach) : ko.name);
    if (c.e.lage === 'unbekannt') z(GRUPPEN.uvgAnderer, 'Anderer Elternteil', 'unbekannt'); else if (!c.e.lage) z(GRUPPEN.uvgAnderer, 'Anderer Elternteil', ''); teil('uvgAnderer'); teil('uvgAndererGeld'); teil('uvgVater'); teil('uvgTitel'); teil('uvgZahlung');
    if (c.u.gezahlt === 'ja') { var zl = zahlungen(c, tag); if (!zl.length) z(GRUPPEN.uvgZahlung, 'Letzte Zahlungen', ''); zl.forEach(function (x, i) { z(GRUPPEN.uvgZahlung, 'Zahlung ' + (i + 1), x.am && x.hoehe ? x.am + ': ' + x.hoehe + ' €' : ''); }); }
    teil('uvgBemuehen');
    var kind = function (k, wo) { return kindOk(k, tag) || (wo === 'w' && txt(k.vor) && txt(k.nach)) ? [txt(txt(k.vor) + ' ' + txt(k.nach)), txt(k.frueher) && 'früher ' + txt(k.frueher), K.datumLage(k.geb, 'vor', tag) && 'geb. ' + K.datumLage(k.geb, 'vor', tag), wo === 'w' ? WEISS[k.dort] && 'im Haushalt des anderen Elternteils: ' + WEISS[k.dort] : { mir: 'lebt bei mir', anderer: 'lebt beim anderen Elternteil', person: 'lebt bei anderer Person' }[k.bei]].filter(Boolean).join(', ') : ''; };
    if (geschwisterOffen(a, c.i)) z(GRUPPEN.uvgGeschwister, 'Haben die anderen Kinder im Haushalt denselben anderen Elternteil?', '');
    gemeinsame(c).forEach(function (k) { z(GRUPPEN.uvgGeschwister, 'Gemeinsames Kind', kind(k)); }); if (bekannt(c)) (Array.isArray(c.e.weitere) ? c.e.weitere : []).forEach(function (k) { z(GRUPPEN.uvgGeschwister, 'Weiteres Kind des anderen Elternteils', kind(k, 'w')); });
    return aus;
  }

  var FASSUNGEN = [
    { id: 'UVG-NI', art: 'UVG', name: 'Antrag auf Leistungen nach dem UVG (EfA-Version)', stand: 'Niedersachsen bis 12/2026, geladen 25.12.2026', pruef: [[351, 'a8031dc4c72cd']], felder: UF.felder(NR, NUR_2026, 'NI') },
    { id: 'UVG-BW-2026-01', art: 'UVG', name: 'Antrag auf Leistungen nach dem UVG (EfA-Version)', stand: 'Januar 2026 (Niedersachsen, Göppingen, Esslingen)', pruef: [[351, '5788e3585de7c']], vorbelegt: ['PDFOBJ92', 'PDFOBJ93'], felder: UF.felder(NR, NUR_2026, 'BW') },
    { id: 'UVG-BY-2026-01', art: 'UVG', name: 'Antrag auf Leistungen nach dem UVG (EfA-Version), Rosenheim', stand: 'Januar 2026', pruef: [[332, '43852d1ba45a4']], felder: UF.felder(NR, NUR_2026, 'BY') }
  ];
  return { elternteilOffen: elternteilOffen, andererMensch: andererMensch, FASSUNGEN: FASSUNGEN, FRAGEN: FRAGEN, GRUPPEN: GRUPPEN, NR: NR, STATUS: STATUS, FEST: FEST, VOM_ELTERNTEIL: VOM_ELTERNTEIL, ORT: ORT, geheim: geheim, HINWEISE: HINWEISE, elternteilWaehlen: elternteilWaehlen, elternteilOk: elternteilOk, bestaetige: bestaetige, bezuege: bezuege, kontext: kontext, aufraeumen: aufraeumen, kinder: kinder, auswahl: auswahl, formulare: formulare, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand, datenblatt: datenblatt };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = UvgAntrag;
