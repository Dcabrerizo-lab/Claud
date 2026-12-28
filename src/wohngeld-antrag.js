// Wohngeld (Mietzuschuss) aus der Haushaltsakte: Angaben einmal erfasst, in den Vordruck jedes Landes eingetragen (Auftrag David 25.12.2026).
// Teil 1 (hier): Fragen, die nur das Wohngeld braucht, fehlende(), widersprueche(), eintraege() mit neutralen Schlüsseln, vonHand(). Ohne Oberfläche, ohne Speicher.
// Teil 2: src/wohngeld-felder.js (Schlüssel → Feld je Fassung) und fuellen() mit pdf.js: Die meisten Vordrucke sind verschlüsselt gespeichert, erlauben
// das Ausfüllen aber ausdrücklich; pdf-lib kann sie nicht öffnen, pdf.js füllt sie und lässt die Sperren bestehen.
// Bedeutung der Fragen: Bundesmuster „Wohngeldantrag für den Mietzuschuss“ (11 Seiten, Fragen 1 bis 31), gelesen am 25.12.2026 (docs/VORDRUCKE-LAENDER.md).
// Grundsätze wie src/akte.js: nie raten; „nein“ nur, wenn die Person „nein“ gesagt hat; nie Unterschrift, ihr Datum oder die Einwilligung (Frage 31);
// unbekannte Datei → nichts eintragen. Eigenes Haus oder eigene Wohnung: a.wg.art = 'eigentum' → Vordruck „Lastenzuschuss“ (Form LAST, alle Länder): Fragen 1 bis 20 dieselben, ab 21 src/wohngeld-eigentum.js. Bei „ja“ mit Einzelheiten setzt SoLo das Kreuz und nennt die Stelle in vonHand().
var WohngeldAntrag = (function () {
  'use strict';
  /* global Akte, Gleich, LeistungenBekannt, PersonenStand, WohngeldEigentum, WohngeldFelder */
  var node = typeof require === 'function';
  var A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var GL = function () { return typeof Gleich !== 'undefined' ? Gleich : node ? require('./gleich.js') : null; };
  var PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; };
  var F = function () { return typeof WohngeldFelder !== 'undefined' ? WohngeldFelder : node ? require('./wohngeld-felder.js') : null; };
  var E = function () { return typeof WohngeldEigentum !== 'undefined' ? WohngeldEigentum : node ? require('./wohngeld-eigentum.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  var jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; };

  // ---------- Fragen für den ganzen Haushalt: [id, Frage im Vordruck, Kreuz-Schlüssel, Rest von Hand bei „ja“] ----------
  // Antworten in a.wg[id]. Texte für die Oberfläche folgen mit der Einbindung
  var HAUS = [
    ['gefoerdert', 3, 'f3'], ['andereWohnung', 4, 'f4'], ['zweitwohnsitz', 5, 'f5'], ['dritterZahlt', 6, 'f6', 'drittstaat'], ['nichtHaushalt', 7, 'f7', 'mitbewohner'],
    ['verstorben', 8, 'f8', 'verstorben'], ['anzahlAendert', 9, 'f9', 'anzahl'], ['transfer', 10, 'f10', 'transfer'], ['aufgefordert', 11, 'f11'], ['werbungskosten', 13, 'f13', 'werbung'], ['betreuungskosten', 14, 'f14', 'betreuung'],
    ['behinderungPflege', 15, 'f15', 'behinderung'], ['unterhaltZahlen', 16, 'f16', 'unterhalt'], ['unterhaltOffen', 17, 'f17', 'unterhaltOffen'], ['einmalig', 18, 'f18', 'einmalig'], ['vermoegenHoch', 20, 'f20', 'vermoegen'],
    ['vermieterVerwandt', 21, 'f21v'], ['mietzuschussAndere', 26, 'f26', 'mieteAndere']
  ];
  var AENDERT = [['einnahmenAendern', 19, 'f19', 'einnahmenAendern'], ['mieteAendert', 27, 'f27', 'mieteAendert']]; // nein | weniger | mehr
  // Frage 24, 25: in der Miete enthalten. a.wg.enthalten[id] = { da: ja|nein, betrag, ohne: true = „Höhe nicht gesondert vereinbart“ }
  var ENTHALTEN = [['heizung', 'hz'], ['warmwasser', 'ww'], ['garage', 'ga'], ['service', 'sv'], ['strom', 'st'], ['anDritte', 'dr']];
  // Bayern (eigener Vordruck, Stand Januar 2023, Fragen 1 bis 32). Gleiche Kennung nur, wenn die Frage dasselbe meint. Anders als im Bundesmuster:
  // 11 zählt auch Jugendhilfe und keine abgelehnten Anträge, 17 fragt nach jedem Vermögen, 23 nach Verwandtschaft aller Haushaltsmitglieder, 29 auch nach beantragten Zuschüssen
  var HAUS_BY = [
    ['wohngeldVor12', 2, 'b2'], ['zweitwohnsitz', 3, 'b3z', 'zweitwohnsitz'], ['anzahlAendert', 5, 'b5', 'anzahl'], ['gesetzlicheBetreuung', 6, 'b6', 'gesetzlicheBetreuung'], ['mitgliedAndereWohnung', 7, 'b7', 'mitgliedAndereWohnung'],
    ['nichtHaushalt', 8, 'b8', 'mitbewohner'], ['betreuungGeteilt', 9, 'b9', 'betreuungGeteilt'], ['verstorben', 10, 'b10', 'verstorben'], ['transferBY', 11, 'b11', 'transfer'], ['aufgefordert', 11, 'b11a'], ['ausgeschlossenAndere', 11, 'b11b'], ['leistungBY', 12, 'b12', 'leistung'],
    ['einmaligVor', 14, 'b14', 'einmalig'], ['einmaligNach', 14, 'b14k', 'einmalig'], ['sonderzahlung', 15, 'b15', 'sonderzahlung'], ['vermoegenBY', 17, 'b17', 'vermoegen'], ['unterhaltOffen', 18, 'b18', 'unterhaltOffen'], ['kindergeld', 20, 'b20', 'kindergeld'],
    ['unterhaltZahlen', 21, 'b21', 'unterhalt'], ['verwandtHaus', 23, 'b23'], ['mieteGemindert', 26, 'b26', 'mieteGemindert'], ['gefoerdert', 28, 'b28'], ['mietzuschussBY', 29, 'b29', 'mieteAndere'], ['wohnrecht', 30, 'b30', 'wohnrecht'], ['dritterZahlt', 31, 'b31', 'drittstaat']
  ];
  var AENDERT_BY = [['einnahmenAendern', 16, 'b16', 'einnahmenAendern']];
  // Sachsen-Anhalt (Vordruck 251 001): Fragen wie im Bundesmuster, nur Frage 18 meint die letzten 3 Jahre statt 12 Monate
  var HAUS_ST = HAUS.map(function (q) { return q[0] === 'einmalig' ? ['einmalig3Jahre', 18, 'f18', 'einmalig'] : q; }), TURNUS_ST = { monat: 'M', jahr: 'J', tag: 'T' };
  // Lastenzuschuss: 1 bis 20 wie im Bundesmuster; Frage 3 meint bei Eigentum die Förderung von Bau oder Kauf, nicht eine Sozialwohnung → eigene Kennung. Mietfragen (21, 26, 27) gibt es nicht
  var HAUS_LAST = HAUS.filter(function (q) { return q[1] < 21; }).map(function (q) { return q[0] === 'gefoerdert' ? ['gefoerdertEigen', 3, 'f3'] : q; });
  var ART = { LAST: { haus: HAUS_LAST, aendert: [AENDERT[0], ['eAendert', 31, 'f31']], mitglieder: 4 }, ST: { haus: HAUS_ST, aendert: AENDERT, mitglieder: 5 }, BUND: { haus: HAUS, aendert: AENDERT, mitglieder: 4 }, BY: { haus: HAUS_BY, aendert: AENDERT_BY, mitglieder: 5 } };
  function art(land, a) { return a && wohnArt(a) === 'eigentum' ? 'LAST' : land === 'BY' || land === 'ST' ? land : 'BUND'; }
  // Miete oder Eigentum? Eigene Antwort (a.wg.art: miete | eigentum; mehr als zwei Wohnungen im eigenen Haus = miete mit ichBin eigenesMfh). Sonst nur, was sicher folgt: Antworten zur Mietwohnung sind schon da,
  // oder in einem anderen Antrag steht „zur Miete“ und es ist dieselbe Wohnung. '' = fragen
  // Wie die Person wohnt, steht auch in der gemeinsamen Angabe a.wohnen (Jobcenter, Kinderzuschlag). Was das Wohngeld dort eingetragen hat, merkt a.wohnenVon und ändert es mit; was die Person dort selbst gesagt oder bestätigt hat, bleibt, bis sie den Widerspruch klärt
  function wohnSoll(w) { return w.art === 'eigentum' || w.ichBin === 'eigenesMfh' ? 'eigentum' : /^(sonst|heim)$/.test(w.ichBin || '') ? '' : w.art === 'miete' || w.ichBin ? 'miete' : ''; }
  function wohnVonHier(a) { return !a.wohnen || (a.wohnenVon === a.wohnen && !(a.gesehen || {}).wohnen); }
  function wohnStreit(a) { var w = a.wg || {}, s = wohnSoll(w); return w.schonDa === 'ja' && !!s && /^(miete|eigentum)$/.test(a.wohnen || '') && a.wohnen !== s && !A().umzugOffen(a) && !einzugOffen(a) && !wohnungAb(a); }
  function wohnArt(a) { var w = a.wg || {}; if (wohnStreit(a)) return ''; return w.art === 'miete' || w.art === 'eigentum' ? w.art : w.ichBin || (w.schonDa === 'ja' && a.wohnen === 'miete' && !A().umzugOffen(a)) ? 'miete' : ''; }
  // v: miete | eigentum | mfh. Antworten zur anderen Art bleiben gespeichert, zählen aber nicht
// v: miete | mfh (eigenes Haus mit mehr als zwei Wohnungen: Mietzuschuss, § 3 Abs. 1 Satz 2 Nr. 2 WoGG) | wohnung, haus, landwirt, dauer, erbbau (Lastenzuschuss, § 3 Abs. 2 WoGG) | '' = zurückgenommen. geklaert: Antwort auf den Widerspruch, gilt für alle Anträge
  function wohnArtSetzen(a, v, geklaert) {
    var w = a.wg = a.wg || {}, lage = E().LAGE.indexOf(v) >= 0, hier = wohnVonHier(a); if (v) w.art = v === 'mfh' || v === 'miete' ? 'miete' : 'eigentum'; else delete w.art;
    if (lage) w.eLage = v; else if (v !== 'eigentum') delete w.eLage; if (v === 'mfh') w.ichBin = 'eigenesMfh'; else if (w.ichBin === 'eigenesMfh' || !v) delete w.ichBin;
    if (!hier && !geklaert) return; if (!v) { if (a.wohnen && hier) { delete a.wohnen; delete a.wohnenVon; } } else if (w.schonDa === 'ja') { a.wohnen = wohnSoll(w); a.wohnenVon = a.wohnen; }
  }
  // Verpflichtungserklärung: nur für Haushalte mit einer Person ohne deutsche Staatsangehörigkeit
  function gilt(q, a, form) { if (q[0] === 'dritterZahlt' && alle(a).every(function (x) { return /^deutsch/i.test(txt(x.p.staat)); })) return false; if (!wohnArt(a) && (q[0] === 'gefoerdert' || q[1] >= (form === 'BY' ? 22 : 21))) return false; return !(form !== 'BY' && heim(a) && q[1] >= 23); } // Miete oder Eigentum noch offen: nichts zur Wohnung fragen
  var TAETIG_BY = { an: 'Arbeitnehmer/in', be: 'Beamtin/Beamter', se: 'selbständig', az: 'in Ausbildung', re: 'Rentner/in', al: 'arbeitslos', so: 'nicht erwerbstätig' };
  var ERWERB = { an: 'Arbeitnehmer/in', se: 'Selbständige/r', az: 'Auszubildende/r oder Student/in', re: 'Rentner/in oder Pensionär/in', al: 'zurzeit arbeitslos', so: 'sonstige Nichterwerbsperson', be: 'Arbeitnehmer/in' }; // be = Beamtin/Beamter: eigenes Kästchen nur in Bayern
  var FAMTEXT = { ledig: 'ledig', verheiratet: 'verheiratet', getrennt: 'getrennt lebend', eingetragen: 'eingetragene Lebenspartnerschaft', geschieden: 'geschieden', verwitwet: 'verwitwet', gemeinschaft: 'nichteheliche Lebensgemeinschaft' };
  var TURNUS = { monat: 'monatlich', jahr: 'jährlich', woche: 'wöchentlich', tag: 'täglich', einmal: 'einmalig' };
  var GESCHLECHT = { w: 'w', m: 'm', d: 'd', k: 'k' };

  // Haushaltsmitglieder: Partner, Kinder und mitwohnende Verwandte (gerade Linie, Seitenlinie bis 3. Grad, auch verschwägert, Pflegekind, Pflegeeltern; § 5 Abs. 1 WoGG, gesetze-im-internet.de/wogg/__5.html, gelesen 25.12.2026).
  // Bei Rolle „andere“ nur nach ausdrücklicher Antwort p.wgVerwandt; Mitbewohner, Untermieter ('nein') und weiter Entfernte ('fern') zählen nicht. Wert '' = Verhältnis von Hand
  var VERWANDT = { eltern: 'Mutter/Vater', partnereltern: 'Eltern der Partnerin/des Partners', grosseltern: 'Großmutter/Großvater', enkel: 'Enkelkind', geschwister: 'Bruder/Schwester', nah: '', pflege: '' }, FREMD_DA = /^(nein|fern)$/;
  function verwandt(p) { return Object.prototype.hasOwnProperty.call(VERWANDT, p.wgVerwandt); }
  function fremde(a) { return (a.personen || []).some(function (p) { return p.rolle === 'andere' && FREMD_DA.test(p.wgVerwandt); }); }
  function mitglieder(a) { return (a.personen || []).map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return x.i && (x.p.rolle === 'partner' || x.p.rolle === 'kind' || (x.p.rolle === 'andere' && verwandt(x.p))); }); }
  function alle(a) { return [{ p: (a.personen || [])[0] || {}, i: 0 }].concat(mitglieder(a)); }
  function kind15(p, tag) { var x = A().alter(p.geb, tag); return x !== null && x < 15; }
  // Erwerbsstatus: eigene Antwort; sonst nur, was sicher folgt (unter 15 Jahren nicht erwerbstätig; Arbeit ohne Ausbildung und ohne Selbständigkeit)
  function erwerb(p, tag, form) {
    if (ERWERB[p.erwerb]) return p.erwerb;
    if (p.rolle === 'kind' && kind15(p, tag)) return 'so';
    if (form === 'BY') return ''; // Beamte haben dort ein eigenes Kästchen: fragen
    var j = p.jn || {}; if ((p.einnahmen || []).some(function (x) { return x === 'Renten' || x === 'Arbeitslosengeld'; })) return ''; // Rentner oder Arbeitslose mit Minijob: fragen
    return p.arbeit === 'ja' && j.schueler === 'nein' && j.selbstJetzt === 'nein' ? 'an' : '';
  }
  function familienstand(p, tag) { return FAMTEXT[p.familienstand] ? p.familienstand : p.rolle === 'kind' && kind15(p, tag) ? 'ledig' : ''; } // „aufgehoben“ steht nicht im Vordruck → von Hand
  function verhaeltnis(p, ich) {
    if (p.rolle === 'partner') return ich.familienstand === 'verheiratet' && p.familienstand === 'verheiratet' ? 'Ehepartner/in' : ich.familienstand === 'eingetragen' && p.familienstand === 'eingetragen' ? 'Lebenspartner/in' : 'Partner/in';
    if (p.rolle === 'andere') return VERWANDT[p.wgVerwandt] || ''; if (p.beziehung === 'geschwister') return { geschwister: 'Bruder/Schwester', neffe: 'Nichte/Neffe' }[p.geschwisterArt] || ''; // die Akte trennt Geschwister und deren Kinder nicht: gefragt (geschwisterArt)
    return { leiblich: 'Kind', partnerkind: 'Kind der Partnerin/des Partners' }[p.beziehung] || '';
  }
  // Einnahmen für das Wohngeld (Frage 12): brutto mit Turnus. p.brutto = [{ art, betrag, turnus }], leer und p.bruttoKeine = ausdrücklich keine
  function einnahmen(p) { return Array.isArray(p.brutto) ? p.brutto.filter(function (x) { return txt(x.art) || txt(x.betrag); }) : []; }
  // Vermietung und Selbständigkeit: Ein Betrag kann vor oder nach Abzug der Kosten gemeint sein. An der Zeile steht, was: kosten = 'vor' | 'nach'; den Betrag in der anderen Bedeutung hält andere = { kosten, betrag, turnus }.
  // Gemeinsam für alle Anträge, die p.brutto nutzen: kostenSoll(art, nach) = was der Vordruck meint ('' = Unterschied gibt es nicht), betragVon(zeile, nach), turnusVon(zeile, nach) = passender Betrag und sein Zeitraum oder ''; immer beide zusammen nehmen.
  // nach = true: Der Vordruck meint Einkünfte (Bayern 13, Brandenburg 8.1, Datenblatt); sonst Bundesmuster: Mieteinnahmen brutto. Selbständige immer Gewinn. Fehlt kosten bei diesen Arten, ist die Bedeutung unbekannt → neu fragen
  function kostenSoll(art, nach) { var t = txt(art); return /vermiet|pacht|mieteinnahm|^miete\b/i.test(t) ? (nach ? 'nach' : 'vor') : /selbst(st)?ändig|gewerbe|freiberuf|landwirt|forstwirt/i.test(t) ? 'nach' : ''; }
  function betragVon(x, nach) { var s = kostenSoll(x.art, nach); return !s || x.kosten === s ? txt(x.betrag) : (x.andere || {}).kosten === s ? txt(x.andere.betrag) : ''; }
  function turnusVon(x, nach) { var s = kostenSoll(x.art, nach); return !s || x.kosten === s ? txt(x.turnus) : (x.andere || {}).kosten === s ? txt(x.andere.turnus) : ''; }
  function einnahmeOk(x, nach) { return !!txt(x.art) && !!A().betrag(betragVon(x, nach)) && !!TURNUS[turnusVon(x, nach)]; }
  function alleOk(e, nach) { return e.every(function (x) { return einnahmeOk(x, nach); }); }
  // Frage 16 folgt aus derselben Frage in der Akte, wenn sie für alle ab 15 beantwortet ist
  function hausWert(a, id, tag) {
    var v = jn((a.wg || {})[id]); if (id === 'vermoegenHoch' && (a.wg || {}).vermoegenN && a.wg.vermoegenN !== alle(a).length) return ''; // die Grenze hängt an der Zahl der Personen
    if (v) return v; if (id === 'nichtHaushalt') return fremde(a) && !(a.wg || {}).veraltet ? 'ja' : '';
    if (id === 'gesetzlicheBetreuung') return alle(a).every(function (x) { return jn((x.p.jn || {}).betreuer) === 'nein'; }) ? 'nein' : ''; // Akte fragt weiter (auch Bevollmächtigte): nur „nein“ ist sicher
    if (id === 'kindergeld') return alle(a).some(function (x) { return (x.p.einnahmen || []).indexOf('Kindergeld') >= 0; }) ? 'ja' : '';
    if (id !== 'unterhaltZahlen') return '';
    var l = alle(a).filter(function (x) { return !kind15(x.p, tag); }).map(function (x) { return jn((x.p.jn || {}).zahltUnterhalt); });
    return l.indexOf('ja') >= 0 ? 'ja' : l.length && l.indexOf('') < 0 ? 'nein' : '';
  }
  // ---------- Anschrift: Alle Angaben zur Wohnung gelten nur für die Wohnung, für die sie gemacht wurden ----------
  // a.wg.wohnung = Anschrift beim Beantworten (merkeWohnung()). Weicht sie ab: nichts davon im Vordruck und fehlende 'umgezogen' → wohnungNeu(a, true) = andere Wohnung, alles neu fragen; false = nur anders geschrieben.
  // Nach dem Einzug (schonDa nein → ja) ist erst die neue Anschrift zu bestätigen: fehlende 'neueAnschrift' → eingezogen(a, ja); bis dahin keine Anschrift im Vordruck
  var WOHNUNG = ['gefoerdert', 'ichBin', 'flaeche', 'vermieterVerwandt', 'verwandtHaus', 'gesamtmiete', 'enthalten', 'mieteAendert', 'mieteGemindert', 'mietzuschussAndere', 'mietzuschussBY', 'nichtHaushalt', 'art'].concat(E().KEYS);
  function anschriftText(s, n, z, o) { return txt(s) && txt(n) && A().plz(z) && txt(o) ? txt(s) + ' ' + txt(n) + ', ' + A().plz(z) + ' ' + txt(o) : ''; }
  // Person 1, bei „kein fester Wohnsitz“ ohne die gespeicherte frühere Anschrift (Prüfer-Fund 27.12.2026)
  function ohneFest(a) { return (((a.personen || [])[0] || {}).jn || {}).keinWohnsitz === 'ja'; }
  function heimat(a) { return ohneFest(a) ? {} : (a.personen || [])[0] || {}; }
  function akteAnschrift(a) { var p = heimat(a); return p.imAusland === 'ja' ? txt(p.auslandAnschrift) : anschriftText(p.str, p.nr, p.plz, p.ort); }
  function neueWohnung(a) { var w = a.wg || {}; return anschriftText(w.neuStr, w.neuNr, w.neuPlz, w.neuOrt); }
  function gleich(x, y) { return GL().anschrift(x, y); } // src/gleich.js: „1-2“ ist nicht „12“
  // Die Datei für Sachsen kommt von der Stadt Dresden, ihre Wohngeldstelle steht schon darin. Sie bleibt nur stehen, wenn Postleitzahl und Ort der Wohnung sicher Dresden sind (Postleitzahlen: content/plz-data.json, nur Dresden)
  function inDresden(a) { if (einzugOffen(a)) return false; var m = /, 01(?:054|057|067|069|095|097|099|108|109|127|129|139|156|157|159|169|187|189|217|219|237|239|257|259|277|279|304|307|309|324|326|328|465) (.+)$/.exec(wohnungJetzt(a)); return !!m && /^Dresden(?![a-zäöüß])/i.test(m[1]); }
  function wohnungJetzt(a) { var d = (a.wg || {}).schonDa; return d === 'nein' ? neueWohnung(a) : d === 'ja' ? inland(a) : ''; } // schon eingezogen: Die Wohnung liegt in Deutschland, imAusland gilt nicht
  function einzugOffen(a) { return (a.wg || {}).schonDa === 'ja' && !!neueWohnung(a) && !gleich(neueWohnung(a), inland(a)); }
  // '' = beim Beantworten war die Anschrift noch nicht vollständig: wird nachgetragen. Fehlt der Eintrag ganz, ist unbekannt, für welche Wohnung die Angaben gelten → wie abweichend
  function wohnungAb(a) { var w = a.wg || {}; return w.wohnung === '' ? false : w.wohnung ? !gleich(w.wohnung, wohnungJetzt(a)) : WOHNUNG.some(function (k) { return w[k] !== undefined; }); }
  // neu: vor dem Speichern einer Antwort zur Wohnung aufrufen
  function merkeWohnung(a, neu) { var w = a.wg || {}, j = einzugOffen(a) ? '' : wohnungJetzt(a); if (w.wohnung === '' || (neu && w.wohnung === undefined && !wohnungAb(a))) w.wohnung = j; }
  // Zahl der Bewohner (a.personenWohnung) gilt für eine Wohnung: löschen, außer sie wurde schon für die jetzige Anschrift eingegeben (a.personenWohnungFuer = { an, zahl })
  function bewohnerWeg(a) { var f = a.personenWohnungFuer || {}; if (f.an && f.an === GL().text(inland(a)) && f.zahl === txt(a.personenWohnung)) return; delete a.personenWohnung; delete a.personenWohnungFuer; }
  function wohnungNeu(a, andere) { if (andere) { WOHNUNG.forEach(function (k) { delete a.wg[k]; }); bewohnerWeg(a); if (a.wohnen && wohnVonHier(a)) { delete a.wohnen; delete a.wohnenVon; } } if (wohnungJetzt(a) && !andere) a.wg.wohnung = wohnungJetzt(a); else delete a.wg.wohnung; }
  function eingezogen(a, ja) { var w = a.wg, p = a.personen[0]; if (ja) { if (ohneFest(a)) p.jn.keinWohnsitz = 'nein'; p.imAusland = 'nein'; delete p.auslandAnschrift; delete p.auslandStatt;
      p.str = w.neuStr; p.nr = w.neuNr; p.plz = w.neuPlz; p.ort = w.neuOrt; bewohnerWeg(a); } ['neuStr', 'neuNr', 'neuPlz', 'neuOrt', 'einzug'].forEach(function (k) { delete w[k]; }); }

  // ---------- Stand (Muster src/wbs-antrag.js) ----------
  // a.wg.stand (bestaetige()) gilt nur im Kalendermonat. Alles, was nicht in FEST steht, kann sich bis zu einem späteren Antrag ändern: Einnahmen, „letzte 12 Monate“, Leistungen, Vermögen, Miete, Haushalt.
  // Veraltet → fehlende 'stand' (grund 'veraltet') und nichts davon im Vordruck. OBERFLÄCHE: Die Stand-Frage muss Beträge und Angaben zeigen
  var FEST = ['stand', 'standFuer', 'wohnung', 'vermoegenN', 'schonDa', 'neuStr', 'neuNr', 'neuPlz', 'neuOrt', 'einzug', 'gefoerdert', 'ichBin', 'flaeche', 'vermieterVerwandt', 'verwandtHaus', 'art'].concat(E().FEST);
  function frisch(stand, tag) { var x = String(stand || ''), t = String(tag || ''); return /^\d{4}-\d{2}-\d{2}$/.test(x) && /^\d{4}-\d{2}-\d{2}$/.test(t) && x <= t && x.slice(0, 7) === t.slice(0, 7); }
  // Kommt jemand dazu, geht jemand oder ändert sich eine Rolle, gelten Antworten für „alle im Haushalt“ nicht weiter: standFuer = Kennungen der Personen beim Bestätigen
  // Rolle kindAussen (src/fragen/verzeichnis.js): Kind, das nicht hier lebt; zählt nirgends zum Haushalt
  function hier(a) { return (a.personen || []).filter(function (p) { return p.rolle !== 'kindAussen'; }); }
  // wg = true (nur Wohngeld): auch, ob eine weitere Person zum Haushalt zählt (wgVerwandt)
  // mensch: neue Nummer, wenn auf der Karte ein anderer Mensch steht (Akte.menschNeu)
  function haushaltKennung(a, wg) { return hier(a).map(function (p) { return (p.id || '') + (p.mensch ? '#' + p.mensch : '') + ':' + (p.rolle || '') + (wg && p.rolle === 'andere' ? (verwandt(p) ? '+' : FREMD_DA.test(p.wgVerwandt) ? '-' : '?') : ''); }).join(' '); }
  function standGut(o, a, tag, wg) { return frisch((o || {}).stand, tag) && (o.standFuer === undefined || o.standFuer === haushaltKennung(a, wg)); }
  // Der Haushalt ist ein anderer als beim Bestätigen (nicht nur ein neuer Monat)
  function haushaltNeu(o, a, wg) { return !!o && o.standFuer !== undefined && o.standFuer !== haushaltKennung(a, wg); }
  // Anderer Mensch auf derselben Karte (src/personen-stand.js): Verwandtschaft neu fragen, alles andere bleibt gespeichert und gilt erst wieder nach „Stimmen diese Angaben noch?“
  // … außer dem, was an einem Menschen hängen kann (Behinderung, Unterhalt, Geld, Betreuung, Verpflichtungserklärung, eMit und frei mit Kennung …): weg und neu gefragt, sonst käme es mit einem Tipp auf „Ja“ für die falsche Person zurück (Fund 28.12.2026, test/test-person-felder.js).
  // Stehen bleibt nur, was die Wohnung beschreibt; eine neue Frage gilt ohne Eintrag hier als Angabe zu einem Menschen
  var ZUR_WOHNUNG = /^(stand|standFuer|zu|art|schonDa|wohnung|einzug|neu(Str|Nr|Plz|Ort)|flaeche|gesamtmiete|enthalten|gefoerdert|gefoerdertEigen|mieteGemindert|mieteAendert|ichBin|e(Lage|Last|Kredite?|Ersetzt|Ersatz|Vers|Versicherung|AufwandB?|Zuschuss|Zuschuesse|Garagen?|Aendert|Aenderungen|Nutzung|Flaechen|Entgelt))$/;
  var BEREICHE = [{ bereich: 'wg', alt: function (a) { return [a.wg]; }, weg: function (a, w) { var ich = w.karten.indexOf(((a.personen || [])[0] || {}).id) >= 0; (a.personen || []).forEach(function (p) { if (ich || w.karten.indexOf(p.id) >= 0) delete p.wgVerwandt; }); if ((w.karten.length || w.fort) && a.wg) { Object.keys(a.wg).forEach(function (k) { if (!ZUR_WOHNUNG.test(k)) delete a.wg[k]; }); if (ich && a.wg.ichBin !== 'eigenesMfh') delete a.wg.ichBin; if (a.wg.stand) a.wg.standFuer = 'anders'; } } }];
  function aufraeumen(a) { if ((a.personen || []).length) { A().kennungen(a); PS().aufraeumen(a, BEREICHE); } merkeWohnung(a); return a; }
  // Erste Antwort zur Verwandtschaft: Der Haushalt wird gerade erst erfasst, die Bestätigung gilt weiter. Spätere Änderung: alles zum Haushalt neu bestätigen
  function verwandtSetzen(a, p, v) { var w = a.wg = a.wg || {}, gut = standGut(w, a, w.stand, true) && w.standFuer !== undefined, neu = p.wgVerwandt === undefined; p.wgVerwandt = v; if (gut && neu) w.standFuer = haushaltKennung(a, true); }
  function bestaetige(a, tag) { var w = a.wg = a.wg || {}; w.stand = tag; w.standFuer = haushaltKennung(a, true); }
  // Jetzige Wohnung im Ausland (Umzug nach Deutschland): eine freie Zeile statt Straße, Nummer, fünfstelliger Postleitzahl. personen[0].imAusland, auslandAnschrift; auch für src/wbs-antrag.js
  // Steht daneben eine vollständige deutsche Anschrift, wird gefragt, welche gilt (auslandStreit); die Antwort „Ausland“ merkt sich, welche deutsche Anschrift nicht gilt (auslandStatt)
  function imAusland(a) { return ((a.personen || [])[0] || {}).imAusland === 'ja'; }
  function inland(a) { var p = heimat(a); return anschriftText(p.str, p.nr, p.plz, p.ort); }
  function auslandStreit(a) { return imAusland(a) && !!inland(a) && a.personen[0].auslandStatt !== GL().text(inland(a)); }
  function auslandWahl(a, v) { var p = a.personen[0]; p.imAusland = v; if (v === 'ja' && inland(a)) p.auslandStatt = GL().text(inland(a)); else delete p.auslandStatt; }
  // Kopie ohne Veraltetes, auch ohne die Angaben der Akte, aus denen Antworten folgen (hausWert, erwerb): Was nicht da ist, kann nirgends eingetragen werden
  // Bei anderem Haushalt bleibt nur, was die Wohnung selbst beschreibt: Auch „mit dem Vermieter verwandt“ oder „gehört mir allein“ meinte die alten Menschen
  var WOHNT = ['stand', 'standFuer', 'wohnung', 'schonDa', 'neuStr', 'neuNr', 'neuPlz', 'neuOrt', 'einzug', 'art', 'gefoerdert', 'flaeche', 'gefoerdertEigen', 'eLage'];
  function aktuell(a, tag) {
    a = PS().passend(a, BEREICHE); var bleibt = haushaltNeu(a.wg, a, true) ? WOHNT : FEST, gut = standGut(a.wg, a, tag, true), ab = wohnungAb(a); if (gut && !ab) return a; var b = JSON.parse(JSON.stringify(a)); b.wg = b.wg || {}; if (ab) WOHNUNG.forEach(function (k) { delete b.wg[k]; }); if (gut) return b;
    Object.keys(b.wg).forEach(function (k) { if (bleibt.indexOf(k) < 0) delete b.wg[k]; }); b.wg.veraltet = true;
    (b.personen || []).forEach(function (p) { ['brutto', 'bruttoKeine', 'erwerb', 'arbeit', 'einnahmen'].forEach(function (k) { delete p[k]; }); if (p.jn) { delete p.jn.zahltUnterhalt; delete p.jn.betreuer; } }); return b;
  }
  // Für die Stand-Frage: alle Fragen dieses Vordrucks, deren Antwort veraltet: [{ id, wert }], auch aus der Akte Gefolgertes; wert '' = offen
  function veraenderlich(a, tag, land) { var form = art(land, a); return ART[form].haus.concat(ART[form].aendert).filter(function (q) { return FEST.indexOf(q[0]) < 0 && gilt(q, a, form); }).map(function (q) { return { id: q[0], wert: ART[form].aendert.indexOf(q) >= 0 ? txt((a.wg || {})[q[0]]) : hausWert(a, q[0], tag) }; }); }
  function heim(a) { return (a.wg || {}).ichBin === 'heim' && wohnArt(a) === 'miete'; } // Fragen 23 bis 29 gelten im Heim nicht

  // Bayern Nr. 19: Pflegegrad und Grad der Behinderung aus einem anderen Antrag (src/leistungen-bekannt.js) nur nach „Stimmt das noch?“. a.wg.frei[Kennung] = { da: ja|nein, wert }; ändert sich die Angabe, wird neu gefragt
  function freiWert(p) { if (!p) return null; var L = typeof LeistungenBekannt !== 'undefined' ? LeistungenBekannt : typeof require === 'function' ? require('./leistungen-bekannt.js') : null; return L ? L.freibetrag(p) : null; }
  function freiKennung(f) { return f.pg + '|' + f.gdb; }
  function freiAntwort(a, p) { if (!p) return ''; var f = freiWert(p), o = ((a.wg || {}).frei || {})[p.id] || {}; return f && o.wert === freiKennung(f) ? jn(o.da) : ''; }
  function freiSetzen(a, p, v) { if (!p) return; var w = a.wg = a.wg || {}, f = freiWert(p); w.frei = w.frei || {}; if (jn(v) && f) w.frei[p.id] = { da: v, wert: freiKennung(f) }; else delete w.frei[p.id]; }

  // ---------- Was noch fehlt: [{ id, seite, person? }] ----------
  function fehlende(a, tag, land) {
    var aus = PS().offene(a, BEREICHE); a = PS().passend(a, BEREICHE, true); var form = art(land, a), last = form === 'LAST', miete = wohnArt(a) === 'miete', K = A(), wg = a.wg || {}, dazu = function (id, seite, i, grund) { var x = { id: id, seite: seite }; if (i != null) x.person = i; if (grund) x.grund = grund; aus.push(x); }, ich = (a.personen || [])[0] || {};
    alle(a).forEach(function (x) {
      var p = x.p, i = x.i;
      ['vor', 'nach'].forEach(function (k) { if (!txt(p[k])) dazu(k, 'person', i); });
      if (!K.datumLage(p.geb, 'vor', tag)) dazu('geb', 'person', i);
      ['geburtsort', 'geburtsland', 'staat'].forEach(function (k) { if (!txt(p[k])) dazu(k, 'person', i); });
      if (!familienstand(p, tag) && p.familienstand !== 'aufgehoben') dazu('familienstand', 'familie', i);
      if (p.rolle === 'kind' && !p.beziehung) dazu('beziehung', 'familie', i); if (p.rolle === 'kind' && p.beziehung === 'geschwister' && !verhaeltnis(p, ich)) dazu('geschwisterArt', 'familie', i);
      if (!erwerb(p, tag, form)) dazu('erwerb', 'arbeit', i);
      var e = einnahmen(p); if (e.length ? !alleOk(e, form === 'BY') : p.bruttoKeine !== true) dazu('brutto', 'brutto', i);
      if (e.length && p.bruttoKeine === true) aus.push({ id: 'brutto', seite: 'brutto', person: i, grund: 'widerspruch' });
    });
    (a.personen || []).forEach(function (p, i) { if (i && p.rolle === 'andere' && !verwandt(p) && !FREMD_DA.test(p.wgVerwandt)) dazu('mitVerwandt', 'wgVerwandt', i); });
    if (einzugOffen(a)) dazu('neueAnschrift', 'wgWohnung'); else if (wohnungAb(a) && wohnungJetzt(a)) dazu('umgezogen', 'wgWohnung');
    var fern = wg.schonDa === 'nein' && imAusland(a) && !auslandStreit(a), offenAn = false; if (wg.schonDa === 'nein' && auslandStreit(a)) dazu('imAusland', 'wgWohnung', 0, 'widerspruch'); if (fern && !txt(ich.auslandAnschrift)) dazu('auslandAnschrift', 'wgWohnung', 0);
    if (!fern && !ohneFest(a)) ['str', 'nr', 'plz', 'ort'].forEach(function (k) { if (k === 'plz' ? !K.plz(ich.plz) : !txt(ich[k])) { offenAn = true; dazu(k, 'person', 0); } });
    if (ohneFest(a) && wg.schonDa === 'ja' && !einzugOffen(a)) dazu('schonDa', 'wgWohnung', null, 'widerspruch'); // „wohnt schon dort“ und „keine feste Wohnung“
    if (offenAn && wg.schonDa === 'nein' && !jn(ich.imAusland)) dazu('imAusland', 'wgWohnung', 0);
    if (!standGut(wg, a, tag, true)) aus.push(wg.stand ? { id: 'stand', seite: 'wgStart', grund: 'veraltet' } : { id: 'stand', seite: 'wgStart' });
    if (!jn(wg.schonDa)) dazu('schonDa', 'wgWohnung');
    if (wg.schonDa === 'nein') { ['neuStr', 'neuNr', 'neuOrt'].forEach(function (k) { if (!txt(wg[k])) dazu(k, 'wgWohnung'); }); if (!K.plz(wg.neuPlz)) dazu('neuPlz', 'wgWohnung'); if (!K.datumLage(wg.einzug, 'nach', tag)) dazu('einzug', 'wgWohnung'); }
    var g1 = form === 'BY' ? 14 : 12, g2 = form === 'BY' ? 22 : 21;
    ART[form].haus.forEach(function (q) { if (q[0] === 'vermoegenHoch' && aus.some(function (x) { return x.id === 'mitVerwandt'; })) return; if (last && q[0] === 'gefoerdertEigen') return; if (gilt(q, a, form) && !hausWert(a, q[0], tag)) dazu(q[0], q[1] < g1 || q[0] === 'dritterZahlt' ? 'wgHaushalt' : q[1] < g2 ? 'wgGeld' : 'wgMiete'); });
    ART[form].aendert.forEach(function (q) { if (last && q[0] === 'eAendert') return; if (gilt(q, a, form) && ['nein', 'weniger', 'mehr'].indexOf(wg[q[0]]) < 0) dazu(q[0], q[1] < 21 ? 'wgGeld' : 'wgMiete'); });
    if (form === 'BY') alle(a).forEach(function (x) { if (freiWert(x.p) && !freiAntwort(a, x.p)) dazu('freibetrag', 'wgGeld', x.i); });
    if (!last && !miete && (jn(wg.schonDa) || a.wohnen !== 'miete')) dazu('wohnArt', 'wgWohnung', null, wohnStreit(a) ? 'widerspruch' : '');
    if (last) { if (!flaeche(wg.flaeche)) dazu('flaeche', 'wgEigen'); E().fehlende(a, tag, function (id, seite, grund) { dazu(id, seite, null, grund); }); }
    if (miete && ['haupt', 'unter', 'heim', 'eigenesMfh', 'sonst'].indexOf(wg.ichBin) < 0) dazu('ichBin', 'wgMiete');
    if (miete && !flaeche(wg.flaeche)) dazu('flaeche', 'wgMiete');
    if (miete && (form === 'BY' || !heim(a))) {
      if (!K.betrag(wg.gesamtmiete)) dazu('gesamtmiete', 'wgMiete');
      ENTHALTEN.forEach(function (q) { var e = (wg.enthalten || {})[q[0]] || {}; if (form === 'BY' && q[0] === 'anDritte') return; if (!jn(e.da) || (e.da === 'ja' && !K.betrag(e.betrag) && !(e.ohne === true && q[0] !== 'anDritte'))) dazu('enthalten:' + q[0], 'wgMiete'); });
      // Ein Teil der Miete kann nicht höher sein als die ganze Miete
      var cent = function (v) { var b = K.betrag(v); return b ? Math.round(+b.replace(/\./g, '').replace(',', '.') * 100) : 0; }, summe = 0;
      ENTHALTEN.forEach(function (q) { var e = (wg.enthalten || {})[q[0]] || {}; if (e.da === 'ja' && q[0] !== 'anDritte') summe += cent(e.betrag); });
      if (K.betrag(wg.gesamtmiete) && summe > cent(wg.gesamtmiete)) aus.push({ id: 'gesamtmiete', seite: 'wgMiete', grund: 'widerspruch' });
    }
    var wider = function (id, seite, i) { aus.push(i == null ? { id: id, seite: seite, grund: 'widerspruch' } : { id: id, seite: seite, person: i, grund: 'widerspruch' }); };
    if (wg.unterhaltZahlen === 'nein' && alle(a).some(function (x) { return jn((x.p.jn || {}).zahltUnterhalt) === 'ja'; })) wider('unterhaltZahlen', 'wgGeld');
    if (wg.nichtHaushalt === 'nein' && fremde(a)) wider('nichtHaushalt', 'wgHaushalt');
    return aus;
  }
  function flaeche(v) { var t = txt(v).replace(/\s*(m²|qm)$/i, ''); return /^\d{1,3}(,\d{1,2})?$/.test(t) && parseFloat(t.replace(',', '.')) >= 5 ? t : ''; }

  // ---------- Einträge mit neutralen Schlüsseln: { k, wert } Text, { k } Kreuz ----------
  function eintraege(a, privat, tag, land) {
    var form = art(land, a); a = aktuell(a, tag);
    if (form === 'BY') return eintraegeBY(a, privat, tag);
    var max = ART[form].mitglieder;
    var aus = [], K = A(), wg = a.wg || {}, t = function (k, v) { v = txt(v); if (v) aus.push({ k: k, wert: v }); }, x = function (k) { aus.push({ k: k }); };
    var pr = K.privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }, ich = (a.personen || [])[0] || {}, da = wg.schonDa;
    var ortLand = function (p) { var o = txt(p.geburtsort), l = txt(p.geburtsland); return o && l && !/^deutschland$/i.test(l) ? o + ', ' + l : o; };
    x('erst');
    var stamm = function (v, p) { t(v + 'nach', p.nach); t(v + 'vor', p.vor); t(v + 'gebort', ortLand(p)); t(v + 'geb', K.datumLage(p.geb, 'vor', tag)); t(v + 'staat', p.staat); var g = GESCHLECHT[((pr.personen || {})[p.id] || {}).geschlecht]; if (g) x(v + 'g_' + g); };
    stamm('', ich); t('tel', ich.tel); if (familienstand(ich, tag)) x('fs_' + familienstand(ich, tag)); if (erwerb(ich, tag)) x('er_' + (erwerb(ich, tag) === 'be' ? 'an' : erwerb(ich, tag)));
    var heim0 = heimat(a); if (da === 'ja' && !einzugOffen(a)) { t('str', heim0.str); t('hnr', heim0.nr); t('plz', K.plz(heim0.plz)); t('ort', heim0.ort); }
    if (da === 'nein') { t('str', wg.neuStr); t('hnr', wg.neuNr); t('plz', K.plz(wg.neuPlz)); t('ort', wg.neuOrt); if (!imAusland(a)) { t('jetztStr', heim0.str); t('jetztNr', heim0.nr); t('jetztPlz', K.plz(heim0.plz)); t('jetztOrt', heim0.ort); } t('einzug', K.datumLage(wg.einzug, 'nach', tag)); }
    mitglieder(a).slice(0, max).forEach(function (m, n) { var v = 'h' + (n + 1); stamm(v, m.p); t(v + 'fs', FAMTEXT[familienstand(m.p, tag)]); t(v + 'zu', verhaeltnis(m.p, ich)); t(v + 'er', ERWERB[erwerb(m.p, tag)]); });
    alle(a).slice(0, 5).forEach(function (m, n) {
      var v = 'e' + n, e = einnahmen(m.p); if (!e.length && m.p.bruttoKeine !== true) return;
      t(v + 'nach', m.p.nach); t(v + 'vor', m.p.vor); if (!e.length) { t(v + 'a1', 'keine Einnahmen'); return; }
      if (e.length > 4 || !alleOk(e, false)) return; // unvollständig eingetragen sähe vollständig aus → von Hand
      e.forEach(function (y, z) { t(v + 'a' + (z + 1), y.art); t(v + 'b' + (z + 1), K.betrag(betragVon(y, false))); t(v + 't' + (z + 1), TURNUS[turnusVon(y, false)]); });
    });
    var ja = function (k, v) { if (jn(v)) x(k + (v === 'ja' ? 'j' : 'n')); };
    ART[form].haus.forEach(function (q) { if (gilt(q, a, form) && !(form === 'LAST' && q[0] === 'nichtHaushalt' && E().fremdOffen(a.wg || {}))) ja(q[2], hausWert(a, q[0], tag)); });
    ART[form].aendert.forEach(function (q) { if (q[0] === 'eAendert') return; var v = { nein: 'n', weniger: 'w', mehr: 'm' }[wg[q[0]]]; if (v && gilt(q, a, form)) x(q[2] + v); });
    t('flaeche', flaeche(wg.flaeche)); if (form === 'LAST') E().eintraege(a, t, x);
    if (form !== 'LAST' && ['haupt', 'unter', 'heim', 'eigenesMfh', 'sonst'].indexOf(wg.ichBin) >= 0) x('ib_' + wg.ichBin);
    if (form !== 'LAST' && !heim(a)) {
      t('miete', K.betrag(wg.gesamtmiete));
      ENTHALTEN.forEach(function (q) { var e = (wg.enthalten || {})[q[0]] || {}; ja(q[1], e.da); if (e.da !== 'ja') return; if (K.betrag(e.betrag)) t(q[1] + 'b', K.betrag(e.betrag)); else if (e.ohne === true && q[0] !== 'anDritte') x(q[1] + 'o'); });
    }
    // Zahlung nur an die antragstellende Person: anderer Kontoinhaber → von Hand
    if (K.iban(pr.iban) && !fremdesKonto(pr, ich)) { x('zahlMich'); t('iban', K.iban(pr.iban)); }
    if (form === 'ST') aus = nachST(aus, a);
    aus.art = form; aus.dresden = inDresden(a); return aus;
  }
  // Sachsen-Anhalt fasst Felder zusammen (Name, Vorname; Geburtsdatum und -ort; Straße und Nummer), schreibt den Turnus hinter den Betrag, und „ja“ hat bei der Miete zwei Kästchen
  function nachST(l, a) {
    var w = {}, aus = [], weg = {}, t = function (k, v) { if (v) aus.push({ k: k, wert: v }); }, da = function (k) { return Object.prototype.hasOwnProperty.call(w, k); };
    l.forEach(function (e) { w[e.k] = e.wert === undefined ? true : e.wert; });
    var zwei = function (neu, k1, k2, mit) { weg[k1] = weg[k2] = true; if (w[k1] && w[k2]) t(neu, w[k1] + mit + w[k2]); };
    zwei('name', 'nach', 'vor', ', '); zwei('gebgebort', 'geb', 'gebort', ', '); zwei('strnr', 'str', 'hnr', ' '); zwei('jetztStrnr', 'jetztStr', 'jetztNr', ' ');
    alle(a).slice(0, 5).forEach(function (m, n) { var v = 'e' + n, e = einnahmen(m.p), gut = e.every(function (y) { return TURNUS_ST[turnusVon(y, false)]; }); zwei(v + 'name', v + 'nach', v + 'vor', ', ');
      for (var z = 1; z <= 4; z++) { weg[v + 't' + z] = true; if (!gut) weg[v + 'a' + z] = true; weg[v + 'b' + z] = true; if (gut && da(v + 'b' + z)) t(v + 'b' + z, w[v + 'b' + z] + ' (' + TURNUS_ST[turnusVon(e[z - 1], false)] + ')'); } }); // wöchentlich, einmalig: nicht vorgesehen → von Hand
    ENTHALTEN.forEach(function (q) { if (da(q[1] + 'o') || !da(q[1] + 'b')) weg[q[1] + 'j'] = true; });
    return l.filter(function (e) { return !weg[e.k]; }).concat(aus);
  }
  function eintraegeBY(a, privat, tag) {
    var aus = [], K = A(), wg = a.wg || {}, t = function (k, v) { v = txt(v); if (v) aus.push({ k: k, wert: v }); }, x = function (k) { aus.push({ k: k }); }; aus.art = 'BY';
    var pr = K.privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }, ich = (a.personen || [])[0] || {};
    var name = function (p) { return txt(p.nach) && txt(p.vor) ? txt(p.nach) + ', ' + txt(p.vor) : ''; }, ort = function (p) { var o = txt(p.geburtsort), l = txt(p.geburtsland); return o && l && !/^deutschland$/i.test(l) ? o + ', ' + l : o; };
    var anschrift = function (s, n, z, o) { return txt(s) && txt(n) && K.plz(z) && txt(o) ? txt(s) + ' ' + txt(n) + ', ' + K.plz(z) + ' ' + txt(o) : ''; };
    var ja = function (k, v) { if (jn(v)) x(k + (v === 'ja' ? 'j' : 'n')); }, g = function (v, p) { var q = GESCHLECHT[((pr.personen || {})[p.id] || {}).geschlecht]; if (q) x(v + 'g_' + q); };
    x('erst'); t('nach', ich.nach); t('vor', ich.vor); t('geb', K.datumLage(ich.geb, 'vor', tag)); t('gebort', ort(ich)); t('staat', ich.staat); t('tel', ich.tel); g('', ich); if (!einzugOffen(a)) t('anschrift', wg.schonDa === 'nein' && auslandStreit(a) ? '' : wg.schonDa === 'nein' && imAusland(a) ? ich.auslandAnschrift : anschrift(heimat(a).str, heimat(a).nr, heimat(a).plz, heimat(a).ort));
    if (familienstand(ich, tag)) x('fs_' + familienstand(ich, tag)); if (erwerb(ich, tag, 'BY')) x('er_' + erwerb(ich, tag, 'BY'));
    ja('b3', wg.schonDa === 'nein' ? 'ja' : wg.schonDa === 'ja' ? 'nein' : ''); if (wg.schonDa === 'nein') { t('neu', anschrift(wg.neuStr, wg.neuNr, wg.neuPlz, wg.neuOrt)); t('einzug', K.datumLage(wg.einzug, 'nach', tag)); }
    mitglieder(a).slice(0, 5).forEach(function (m, n) { var v = 'h' + (n + 1); t(v + 'name', name(m.p)); t(v + 'geb', K.datumLage(m.p.geb, 'vor', tag)); t(v + 'gebort', ort(m.p)); t(v + 'staat', m.p.staat); g(v, m.p); t(v + 'fs', FAMTEXT[familienstand(m.p, tag)]); t(v + 'zu', ({ 'Ehepartner/in': 'Ehegatte', 'Lebenspartner/in': 'Partner/in', 'Bruder/Schwester': 'Geschwister' }[verhaeltnis(m.p, ich)] || verhaeltnis(m.p, ich))); t(v + 'er', TAETIG_BY[erwerb(m.p, tag, 'BY')]); });
    HAUS_BY.forEach(function (q) { if (gilt(q, a, 'BY')) ja(q[2], hausWert(a, q[0], tag)); });
    AENDERT_BY.forEach(function (q) { var v = { nein: 'n', weniger: 'w', mehr: 'm' }[wg[q[0]]]; if (v) x(q[2] + v); });
    // Frage 13: je Person zwei Zeilen, keine Spalte für den Turnus → steht bei der Art
    alle(a).slice(0, 6).forEach(function (m, n) { var v = 'e' + n, e = einnahmen(m.p); if (!e.length && m.p.bruttoKeine !== true) return; t(v + 'name', name(m.p)); if (!e.length) { t(v + 'a1', 'keine Einnahmen'); return; }
      if (e.length > 2 || !alleOk(e, true)) return; e.forEach(function (y, z) { t(v + 'a' + (z + 1), txt(y.art) + ' (' + TURNUS[turnusVon(y, true)] + ')'); t(v + 'b' + (z + 1), K.betrag(betragVon(y, true))); }); });
    // Frage 19: zwei Zeilen. Art der Pflege (häuslich, Kurzzeit …) kennt SoLo nicht → von Hand
    alle(a).filter(function (m) { return freiAntwort(a, m.p) === 'ja'; }).slice(0, 2).forEach(function (m, n) { var f = freiWert(m.p), v = 'fb' + (n + 1); t(v + 'name', name(m.p)); t(v + 'gdb', f.gdb); t(v + 'pg', f.pg); });
    if (['haupt', 'unter', 'heim', 'eigenesMfh', 'sonst'].indexOf(wg.ichBin) >= 0) x('ib_' + wg.ichBin);
    t('flaeche', flaeche(wg.flaeche)); t('miete', K.betrag(wg.gesamtmiete));
    var en = wg.enthalten || {}, h = en.heizung || {}, w = en.warmwasser || {}, cent = function (b) { return Math.round(+b.replace(/\./g, '').replace(',', '.') * 100); };
    // Heizung und Warmwasser stehen zusammen: Summe nur, wenn beide Teile bekannt sind; sonst nur ankreuzen (so sagt es der Vordruck)
    if (h.da === 'ja' || w.da === 'ja') { x('hz'); var teil = [h, w].map(function (y) { return y.da === 'nein' ? 0 : y.da === 'ja' && K.betrag(y.betrag) ? cent(K.betrag(y.betrag)) : null; }); if (teil.indexOf(null) < 0) t('hzb', K.betrag(((teil[0] + teil[1]) / 100).toFixed(2).replace('.', ','))); }
    [['strom', 'st'], ['garage', 'ga'], ['service', 'sv']].forEach(function (q) { var y = en[q[0]] || {}; if (y.da !== 'ja') return; x(q[1]); if (q[1] === 'sv') t('svt', 'Servicepauschale'); t(q[1] + 'b', K.betrag(y.betrag)); });
    if (K.iban(pr.iban) && !fremdesKonto(pr, ich)) { x('zahlMich'); t('iban', K.iban(pr.iban)); }
    return aus;
  }
  // Namensteile ohne Reihenfolge und Komma vergleichen: „Müller, Mira“ = „Mira Müller“
  function fremdesKonto(pr, ich) { var teile = function (v) { return txt(v).toLowerCase().replace(/,/g, ' ').split(/\s+/).filter(Boolean).sort().join(' '); }, i = teile(pr.inhaber); return !!i && i !== teile(txt(ich.vor) + ' ' + txt(ich.nach)); }

  // ---------- Was SoLo nicht einträgt (Kürzel für die Oberfläche) ----------
  // ergebnis: Rückgabe von fuellen(); ihre Lücken (zu lang, Feld in dieser Fassung nicht benutzbar) gehören mit in die Liste
  function vonHand(a, privat, tag, land, ergebnis) {
    var form = art(land, a), last = form === 'LAST'; a = aktuell(a, tag);
    var aus = form === 'BY' ? ['geburtsname', 'taetigkeit', 'abgaben', 'freibetraege', 'vermieter', 'waermelieferung', 'lebensmittelpunkt', 'unterschrift'] : ['antragAb', 'umzugGeplant', 'geburtsname', 'abgaben', 'bank', 'einwilligung', 'unterschrift'], wg = a.wg || {}, pr = A().privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || {}, ich = (a.personen || [])[0] || {};
    ART[form].haus.concat(ART[form].aendert).forEach(function (q) { var v = hausWert(a, q[0], tag) || wg[q[0]]; if (q[3] && v && v !== 'nein' && gilt(q, a, form)) aus.push('zu:' + q[3]); });
    if (mitglieder(a).length > ART[form].mitglieder) aus.push('weitereMitglieder');
    if ((a.personen || []).some(function (p) { return p.rolle === 'andere' && !verwandt(p) && p.wgVerwandt !== 'nein'; })) aus.push('anderePerson'); // offen oder weiter entfernt verwandt
    if (form !== 'BY' && wg.schonDa === 'nein' && imAusland(a)) aus.push('auslandAnschrift');
    if (ohneFest(a)) aus.push('keinWohnsitz'); if (last) aus = aus.concat(E().vonHand(a));
    if (!last && !heim(a) && A().betrag(wg.gesamtmiete) === '0,00') aus.push('mieteNull');
    alle(a).forEach(function (m) { if (einnahmen(m.p).length > (form === 'BY' ? 2 : 4) || (form === 'ST' && !einnahmen(m.p).every(function (y) { return TURNUS_ST[turnusVon(y, false)]; }))) aus.push('mehrEinnahmen'); if (m.p.familienstand === 'aufgehoben') aus.push('familienstand'); if (m.i && m.p.rolle !== 'partner' && !verhaeltnis(m.p, ich)) aus.push('verhaeltnis'); if (!GESCHLECHT[((pr.personen || {})[m.p.id] || {}).geschlecht]) aus.push('geschlecht'); });
    if (!last && wg.ichBin === 'sonst') aus.push('zu:ichBin'); if (!last && (form === 'BY' || !heim(a))) aus.push('nutzung'); // Untervermietung, Mitbewohner, berufliche Nutzung
    if (form === 'ST' && alle(a).length > 5) aus.push('weitereEinnahmen');
    if (form === 'BY') { var en = wg.enthalten || {}, h = en.heizung || {}, w = en.warmwasser || {}, zahl = function (y) { return y.da === 'ja' && !!A().betrag(y.betrag); }; if (zahl(h) !== zahl(w) && h.da === 'ja' && w.da === 'ja') aus.push('heizungWarmwasser'); }
    if (ergebnis) { aus = aus.concat((ergebnis.zuLang || []).map(function (k) { return 'zuLang:' + k; }), (ergebnis.ohneFeld || []).map(function (k) { return 'feld:' + k; })); if (ergebnis.fassung && !/^BUND-A/.test(ergebnis.fassung)) aus = aus.filter(function (k) { return k !== 'antragAb'; }); }
    if ((ergebnis && ergebnis.behoerdeLeer) || (land === 'SN' && !inDresden(a))) aus.push('behoerde');
    if (!A().iban(pr.iban) || fremdesKonto(pr, ich)) aus.push('konto');
    return aus.filter(function (x, i) { return aus.indexOf(x) === i; });
  }

  // ---------- Datei erkennen und füllen (P = pdf.js) ----------
  function cyrb53(str) {
    var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (var i = 0; i < str.length; i++) { var ch = str.charCodeAt(i); h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677); }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
  }
  function fehler(code, k) { var e = new Error(code + (k ? ': ' + k : '')); e.code = code; e.feld = k || ''; return e; }
  // Alle Formularfelder als [{ id, name, art: T|K, aus (Wert des Kreuzes), wert, breite, groesse, max }]
  function widgets(doc) {
    var l = [], n = [], i; for (i = 1; i <= doc.numPages; i++) n.push(i);
    return n.reduce(function (pr, s) { return pr.then(function () { return doc.getPage(s); }).then(function (pg) { return pg.getAnnotations(); }).then(function (an) {
      an.forEach(function (w) {
        if (w.subtype !== 'Widget' || w.pushButton || !w.fieldName) return; var k = w.checkBox || w.radioButton; if (!k && w.fieldType !== 'Tx') return;
        l.push({ id: w.id, name: w.fieldName, art: k ? 'K' : 'T', radio: !!w.radioButton, aus: k ? String(w.exportValue || w.buttonValue || '') : '', wert: k ? (w.fieldValue && w.fieldValue !== 'Off' && w.fieldValue === (w.exportValue || w.buttonValue) ? 'x' : '') : txt(w.fieldValue),
          breite: w.rect[2] - w.rect[0], hoehe: w.rect[3] - w.rect[1], groesse: (w.defaultAppearanceData || {}).fontSize || 0, mehr: !!w.multiLine, max: w.maxLen || 0, seite: s, rect: w.rect });
      });
    }); }, Promise.resolve()).then(function () { return l; });
  }
  function fingerabdruck(l) { var z = l.map(function (w) { return w.name + '\t' + w.art + '\t' + w.aus; }).sort(); return { anzahl: z.length, hash: cyrb53(z.join('\n')) }; }
  function erkennen(l, fassungen) { var f = fingerabdruck(l); return (fassungen || F().FASSUNGEN).filter(function (x) { return x.pruef.some(function (y) { return y[0] === f.anzahl && y[1] === f.hash; }); })[0] || null; }
  // Passt der Text in ein Feld mit fester Schriftgröße? Großzügig geschätzt (Helvetica); Größe 0 = das PDF verkleinert die Schrift selbst
  function textBreite(v) { var b = 0; v.split('').forEach(function (c) { b += /[iljtf.,:;' ]/.test(c) ? 0.33 : /[mwMW@]/.test(c) ? 0.9 : /[A-ZÄÖÜ]/.test(c) ? 0.72 : 0.56; }); return b; }
  // Mehrzeilig: am Wort umbrechen; ein zu langes Wort oder zu viele Zeilen passen nicht
  function passt(w, v) {
    if (w.max && v.length > w.max) return false; var platz = w.breite - 4, g = w.groesse;
    if (!w.mehr) return textBreite(v) * (g || 6) <= platz;
    g = g || 8; var zeilen = 1, x = 0, gut = true;
    v.split(' ').forEach(function (wort) { var b = textBreite(wort) * g; if (b > platz) gut = false; if (x && x + 0.33 * g + b > platz) { zeilen++; x = b; } else x += (x ? 0.33 * g : 0) + b; });
    return gut && zeilen * g * 1.2 <= w.hoehe + 2;
  }
  // Darf schon gefüllt sein: Anschrift der Wohngeldbehörde (Dresden druckt sie vor) und ein technisches Feld. Sonst ist die Datei schon benutzt
  var VORGEDRUCKT = /_DUMMY$|^Hinweis$|^vdr$|^Anschrift der Wohngeldbehörde$|MTF_AllgAnschWoGB$|^5$|^TEXTAREA\.p1\.x24\.y52$/;
  function lesen(P, bytes, fassungen) {
    return Promise.resolve().then(function () { return P.getDocument({ data: new Uint8Array(bytes).slice(), isEvalSupported: false, verbosity: 0 }).promise; }).then(function (doc) { return widgets(doc).then(function (l) { return { doc: doc, felder: l, fassung: erkennen(l, fassungen) }; }); }, function () { throw fehler('kaputt'); });
  }
  // fassungen: andere Liste, z. B. src/kindergeld-antrag.js. Ziel { felder, teile: [2, 3, 3, 3] } verteilt einen Text auf mehrere Felder
  // → { bytes, fassung, zuLang: [Schlüssel], ohneFeld: [Schlüssel] }. Das Original bleibt unverändert.
  // zeichner: Schriftzug.zeichner(…). Buchstaben außerhalb von Westeuropa (ı, ş, ł, kyrillisch) kennt die Schrift der Vordrucke nicht; ohne Zeichner → in zuLang (von Hand)
  var FREMD = /[^\u0020-\u007e\u00a0-\u00ff\u20ac\u201a-\u201e\u2018-\u201d\u2013\u2014\u2026\u0160\u0161\u017d\u017e\u0152\u0153\u0178]/;
  // Vorgedruckte Anschrift einer Behörde: gehört zu der Stadt, von der die Datei kommt
  var BEHOERDE = /^Anschrift der Wohngeldbehörde$|MTF_AllgAnschWoGB$|^5$|^TEXTAREA\.p1\.x24\.y52$/;
  function fuellen(P, bytes, liste, fassungen, zeichner) {
    var offen = null, zu = function () { if (offen) try { offen.destroy(); } catch (e) { /* schon zu */ } }; // jedes geöffnete PDF wieder schließen, sonst wächst der Speicher beim Ansehen (28.12.2026)
    return lesen(P, bytes, fassungen).then(function (r) {
      offen = r.doc;
      if (!r.fassung) throw fehler('fassung');
      if ((r.fassung.art || 'BUND') !== liste.art) throw fehler('land'); // Antworten für einen anderen Vordruck: Fragen meinen nicht dasselbe
      if (r.fassung.xfa && !P.soloXfa) throw fehler('nurApp'); // zweite Datenfassung im PDF (XFA), die Adobe anzeigt: nur mit repariertem pdf.js (scripts/pdfjs-xfa.js) richtig
      if (r.felder.some(function (w) { return w.wert && !VORGEDRUCKT.test(w.name); })) throw fehler('nichtLeer');
      var zuLang = [], ohne = [], setz = [], belegt = {}, fremd = r.felder.filter(function (w) { return w.wert && BEHOERDE.test(w.name) && !(liste.dresden && /\bDresden\b/.test(w.wert)); });
      liste.forEach(function (e) {
        var ziel = r.fassung.felder[e.k]; if (!ziel) { ohne.push(e.k); return; }
        var teile = e.k === 'iban' && r.fassung.iban ? teilen(e.wert, r.fassung.iban, ziel) : ziel.teile ? teilen(e.wert, ziel.teile, ziel.felder) : [[ziel, e.wert]];
        teile.forEach(function (tl) {
          var name = Array.isArray(tl[0]) ? tl[0][0] : tl[0], wahl = Array.isArray(tl[0]) ? tl[0][1] : null;
          var w = r.felder.filter(function (x) { return x.name === name && (wahl === null || x.aus === wahl); });
          // mehrfach { Feldname: Anzahl }: dasselbe Feld steht an mehreren Stellen und meint überall dasselbe (am Original geprüft) → überall eintragen, oder nirgends
          var soll = (wahl === null && (r.fassung.mehrfach || {})[name]) || 1;
          if (w.length !== soll || w.some(function (x) { return (x.art === 'T') !== (e.wert != null) || belegt[x.id]; })) throw fehler('feld', e.k); // Zuordnung passt nicht genau → gar nichts schreiben
          w.forEach(function (x) { belegt[x.id] = true; });
          if (e.wert != null && !w.every(function (x) { return passt(x, tl[1]); })) { zuLang.push(e.k); return; }
          var bilder = w.map(function (x) { return e.wert != null && /[^\u0020-\u007e]/.test(tl[1]) && zeichner && P.soloXfa ? zeichner(tl[1], x) : null; });
          if (e.wert != null && !bilder.every(Boolean) && FREMD.test(tl[1].normalize('NFC'))) { zuLang.push(e.k); return; }
          w.forEach(function (x, i) { setz.push([x.id, e.wert == null ? { value: true } : bilder[i] ? { value: tl[1], soloPfad: bilder[i] } : { value: tl[1] }, e.k]); });
        });
      });
      // Einnahmen einer Person nie halb: passt eine Angabe nicht, bleiben alle Zeilen dieser Person leer
      var halb = zuLang.map(function (k) { return (/^e\d(?=[abt]\d$|name$|nach$|vor$)/.exec(k) || [''])[0]; }).filter(Boolean);
      setz = setz.filter(function (x) { var h = (/^e\d(?=[abt]\d$|name$|nach$|vor$)/.exec(x[2]) || [''])[0]; if (!h || halb.indexOf(h) < 0) return true; if (zuLang.indexOf(x[2]) < 0) zuLang.push(x[2]); return false; });
      fremd.forEach(function (w) { r.doc.annotationStorage.setValue(w.id, { value: '' }); });
      setz.forEach(function (x) { r.doc.annotationStorage.setValue(x[0], x[1]); });
      return r.doc.saveDocument().then(function (b) { return { bytes: b, fassung: r.fassung.id, zuLang: zuLang, ohneFeld: ohne, behoerdeLeer: fremd.length > 0 }; });
    }).then(function (e) { zu(); return e; }, function (e) { zu(); throw e; });
  }
  // IBAN auf mehrere Felder: laengen = [1,1,…] oder [4,8,10]
  function teilen(v, laengen, ziele) { var ab = 0; return laengen.map(function (n, i) { var s = v.slice(ab, ab + n); ab += n; return [ziele[i], s]; }).filter(function (x) { return x[1]; }); }

  return { freiWert: freiWert, freiAntwort: freiAntwort, freiSetzen: freiSetzen, ohneFest: ohneFest, inDresden: inDresden, wohnStreit: wohnStreit, art: art, wohnArt: wohnArt, wohnArtSetzen: wohnArtSetzen, EIGEN: E, ART: ART, HAUS: HAUS, HAUS_BY: HAUS_BY, HAUS_ST: HAUS_ST, AENDERT: AENDERT, ENTHALTEN: ENTHALTEN, ERWERB: ERWERB, TURNUS: TURNUS, FEST: FEST, kostenSoll: kostenSoll, betragVon: betragVon, turnusVon: turnusVon, bewohnerWeg: bewohnerWeg, verwandtSetzen: verwandtSetzen, auslandWahl: auslandWahl, auslandStreit: auslandStreit, inland: inland, hier: hier, standGut: standGut, haushaltKennung: haushaltKennung, imAusland: imAusland, WOHNUNG: WOHNUNG, VERWANDT: VERWANDT, akteAnschrift: akteAnschrift, neueWohnung: neueWohnung, gleich: gleich, einzugOffen: einzugOffen, wohnungJetzt: wohnungJetzt, wohnungAb: wohnungAb, merkeWohnung: merkeWohnung, wohnungNeu: wohnungNeu, eingezogen: eingezogen, bestaetige: bestaetige, aufraeumen: aufraeumen, gueltige: aktuell, haushaltNeu: haushaltNeu, veraenderlich: veraenderlich, mitglieder: mitglieder, erwerb: erwerb, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand, fremdesKonto: fremdesKonto, lesen: lesen, erkennen: erkennen, fingerabdruck: fingerabdruck, fuellen: fuellen, widgets: widgets };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = WohngeldAntrag;
