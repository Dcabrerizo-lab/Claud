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
  var BETRAG = 'Zum Beispiel 450 oder 450,50. Der Betrag steht im Mietvertrag oder in der letzten Mieterhöhung.';

  var ADR = ['str', 'nr', 'plz', 'ort'], fest = function (k) { return k.eintrag.fest === 'ja'; };
  var FESTE = { fest: { art: 'jn', text: 'Hast du eine feste Wohnung?' }, str: { art: 'text', text: 'Straße', wenn: fest }, nr: { art: 'text', text: 'Hausnummer', kurz: true, wenn: fest }, plz: { art: 'text', text: 'Postleitzahl', kurz: true, ziffern: true, zufall: plzZufall, wenn: fest }, ort: { art: 'text', text: 'Wohnort', wenn: fest } };

  var FRAGEN = {
    vor: feld('vor', 'text', 'Vorname', { hilfe: 'Alle Vornamen, wie sie im Ausweis stehen.' }), nach: feld('nach', 'text', 'Nachname'), geb: feld('geb', 'datum', 'Geburtsdatum', { zufall: geb }),
    geburtsort: feld('geburtsort', 'text', 'Geburtsort'), geburtsland: feld('geburtsland', 'text', 'Geburtsland', { hilfe: 'Zum Beispiel Deutschland.' }),
    staat: feld('staat', 'text', 'Staatsangehörigkeit', { hilfe: 'Zum Beispiel deutsch. Bei mehreren alle nennen.' }), geburtsname: feld('geburtsname', 'text', 'Geburtsname, wenn er anders ist als der Nachname', { hilfe: '' }),
    str: adresse('str', 'Straße'), // Wohnland fragt nur das Kindergeld, wenn die Postleitzahl nicht deutsch aussieht (src/personen-stand.js). Dort heißt „ohne“ bei der Hausnummer: gibt es nicht
    wohnland: adresse('wohnland', 'In welchem Land ist diese Anschrift?', { hilfe: 'Eine deutsche Postleitzahl hat fünf Ziffern. Stimmt sie nicht, ändere sie.', aendern: ['plz'] }),
    nr: adresse('nr', 'Hausnummer', { kurz: true, weiss: function (k) { var l = txt(wohnt(k).wohnland); return l && !/^(deutsch|brd\b|bundesrepublik)/i.test(l) ? 'Gibt es nicht' : false; }, lies: function (k) { var v = wohnt(k).nr; return v === 'ohne' ? 'weiss' : v; }, setz: function (k, v) { wohnt(k).nr = v === 'weiss' ? 'ohne' : v; } }), plz: adresse('plz', 'Postleitzahl', { kurz: true, ziffern: true, zufall: plzZufall }), ort: adresse('ort', 'Wohnort'),
    tel: feld('tel', 'text', 'Telefonnummer', { hilfe: 'Freiwillig. Für Rückfragen des Amts.' }),
    // „anschrift“ fragen Pflegegrad, Schwerbehindertenausweis und Elterngeld in einem Kürzel, mit Ausweg ohne feste Wohnung. Gleichzeitig offene Einzelfelder (str, nr …) lässt der Bildschirm dann weg
    anschrift: { art: 'liste', max: 1, text: function (k) { return (k.a.personen || []).length > 1 ? 'Wo wohnt ihr?' : 'Wo wohnst du?'; }, felder: FESTE,
      zufall: function (k, z) { return [z() < 0.2 ? { fest: 'nein' } : { fest: 'ja', str: 'Musterweg', nr: '4', plz: plzZufall(k, z), ort: 'Musterstadt' }]; },
      lies: function (k) { var p = wohnt(k), w = (p.jn || {}).keinWohnsitz, o = {}; if (w === 'ja') return [{ fest: 'nein' }]; if (w === 'nein' || txt(p.str)) o.fest = 'ja'; ADR.forEach(function (f) { if (txt(p[f])) o[f] = p[f]; }); return Object.keys(o).length ? [o] : []; },
      setz: function (k, v) { var p = wohnt(k), o = (v || [])[0] || {}; p.jn = p.jn || {}; if (o.fest === 'nein') { p.jn.keinWohnsitz = 'ja'; return; } if (o.fest === 'ja') p.jn.keinWohnsitz = 'nein'; else delete p.jn.keinWohnsitz; ADR.forEach(function (f) { p[f] = o[f] || ''; }); } },

    familienstand: feld('familienstand', 'wahl', satz('Wie ist dein Familienstand?', 'Wie ist der Familienstand von {name}?'), { wahl: FAM, setz: function (k, v) { standWechsel(wem(k), v); } }),
    getrenntSeit: feld('getrenntSeit', 'datum', function (k) {
      var f = wem(k).familienstand, t = { getrennt: ['Seit wann lebst du getrennt?', 'Seit wann lebt {name} getrennt?'], geschieden: ['Seit wann bist du geschieden?', 'Seit wann ist {name} geschieden?'] }[f] || ['Seit wann ist deine Lebenspartnerschaft aufgehoben?', 'Seit wann ist die Lebenspartnerschaft von {name} aufgehoben?'];
      return satz(t[0], t[1])(k);
    }, { weiss: true, aendern: ['familienstand'], wenn: function (k) { return ENDE.test(wem(k).familienstand); },
      lies: function (k) { var p = wem(k), v = p.familienstandSeit || {}; return v.weiss && v.stand === p.familienstand ? 'weiss' : p.getrenntSeit; },
      setz: function (k, v) { seitSetzen(wem(k), v); },
      hilfe: function (k) { return wem(k).familienstand === 'getrennt' ? 'Der Tag, ab dem ihr nicht mehr als Paar zusammengelebt habt.' : 'Der Tag, an dem die Entscheidung des Gerichts gültig wurde (rechtskräftig).'; }, zufall: function (k, z) { return '0' + z.zahl(1, 9) + '.0' + z.zahl(1, 9) + '.' + z.zahl(2010, 2025); } }),
    // Datum gilt nur für genau diesen Familienstand: p.familienstandSeit = { stand, am } oder { stand, weiss: true } (src/personen-stand.js: Kindergeld, Kinderzuschlag). Trennung, Scheidung, Aufhebung stehen dazu in getrenntSeit für die übrigen Anträge; „Weiß ich nicht“ leert getrenntSeit nie
    familienstandSeit: { art: 'datum', weiss: true, zufall: function (k, z) { return '0' + z.zahl(1, 9) + '.0' + z.zahl(1, 9) + '.' + z.zahl(2010, 2025); }, aendern: ['familienstand'], text: function (k) { var t = { verheiratet: ['Seit wann bist du verheiratet?', 'Seit wann ist {name} verheiratet?'], eingetragen: ['Seit wann besteht deine Lebenspartnerschaft?', 'Seit wann besteht die Lebenspartnerschaft von {name}?'], verwitwet: ['Seit wann bist du verwitwet?', 'Seit wann ist {name} verwitwet?'], getrennt: ['Seit wann lebst du getrennt?', 'Seit wann lebt {name} getrennt?'], geschieden: ['Seit wann bist du geschieden?', 'Seit wann ist {name} geschieden?'] }[wem(k).familienstand] || ['Seit wann ist deine Lebenspartnerschaft aufgehoben?', 'Seit wann ist die Lebenspartnerschaft von {name} aufgehoben?']; return satz(t[0], t[1])(k); },
      wenn: function (k) { var f = wem(k).familienstand; return !!f && f !== 'ledig'; }, lies: function (k) { var p = wem(k), v = p.familienstandSeit || {}; return v.stand !== p.familienstand ? undefined : v.weiss ? 'weiss' : v.am; }, setz: function (k, v) { seitSetzen(wem(k), v); } },
geschwisterArt: feld('geschwisterArt', 'wahl', function (k) { return 'Wie ist ' + name(k) + ' mit dir verwandt?'; }, { wenn: function (k) { return wem(k).beziehung === 'geschwister'; }, wahl: [['geschwister', 'Mein Bruder oder meine Schwester'], ['neffe', 'Mein Neffe oder meine Nichte', 'Ein Kind meines Bruders oder meiner Schwester']] }),
    // Umzug nach Deutschland (Wohngeld, Wohnberechtigungsschein): freie Zeile statt Straße, Nummer, Postleitzahl
    imAusland: adresse('imAusland', 'Liegt deine jetzige Wohnung in Deutschland?', { art: 'wahl', wahl: [['nein', 'Ja, in Deutschland', 'Dann fehlt noch die vollständige Anschrift.'], ['ja', 'Nein, im Ausland']] }),
    auslandAnschrift: adresse('auslandAnschrift', 'Wie ist deine jetzige Anschrift im Ausland?', { hilfe: 'Alles in eine Zeile, so wie auf einem Brief, mit Land. Eine Postleitzahl ist nicht nötig.', wenn: function (k) { return wohnt(k).imAusland === 'ja'; } }),
    beziehung: feld('beziehung', 'wahl', function (k) { return 'Wie bist du mit ' + name(k) + ' verwandt?'; }, { wahl: [['leiblich', 'Mein leibliches oder adoptiertes Kind'], ['partnerkind', 'Kind meiner Partnerin oder meines Partners'], ['geschwister', 'Mein Bruder, meine Schwester oder deren Kind'], ['sonstig', 'Anders', 'zum Beispiel Enkel oder Pflegekind']] }),

    kind: { art: 'liste', neu: 'Weiteres Kind', max: 12, nurNeu: true, text: 'Welche Kinder leben bei dir?', felder: { vor: { art: 'text', text: 'Vorname' }, nach: { art: 'text', text: 'Nachname' }, geb: { art: 'datum', text: 'Geburtsdatum', zufall: geb } }, lies: kinderLies, setz: kinderSetz },

    wohnen: haus('wohnen', 'wahl', 'Wie wohnst du?', { wahl: [['miete', 'Zur Miete', 'auch im Wohnheim oder in einer Unterkunft'], ['eigentum', 'Im eigenen Haus oder in der eigenen Wohnung'], ['keine', 'Ich habe keine Kosten für das Wohnen']], setz: function (k, v) { k.a.wohnen = v; delete k.a.wohnenVon; } }), // selbst gesagt: ändert der Wohngeldantrag nicht mehr still
    personenWohnung: haus('personenWohnung', 'zahl', 'Wie viele Personen wohnen in der Wohnung?', { setz: function (k, v) { k.a.personenWohnung = v; k.a.personenWohnungFuer = { an: wohnhaft(k.a), zahl: txt(v) }; }, hilfe: 'Alle zählen mit, auch du, Kinder und Mitbewohner.', zufall: function (k, z) { return String((k.a.personen || []).length + z.zahl(0, 2)); } }),
    pauschal: haus('pauschal', 'wahl', 'Was steht im Mietvertrag?', { wahl: [['nein', 'Miete, Nebenkosten und Heizung einzeln'], ['ja', 'Ein Betrag für alles']] }),
    grundmiete: haus('grundmiete', 'betrag', 'Wie hoch ist die Miete im Monat ohne Nebenkosten und Heizung?', { hilfe: BETRAG }), nebenkosten: haus('nebenkosten', 'betrag', 'Wie hoch sind die Nebenkosten im Monat ohne Heizung?', { hilfe: 'Zum Beispiel Wasser, Müll und Hausreinigung.' }),
    heizkosten: haus('heizkosten', 'betrag', 'Wie viel zahlst du im Monat für die Heizung?'), pauschalmiete: haus('pauschalmiete', 'betrag', 'Wie hoch ist die Miete im Monat mit allen Kosten?', { hilfe: BETRAG }),
    sonstigeKosten: haus('sonstigeKosten', 'jn', 'Zahlst du jeden Monat noch etwas anderes für die Wohnung?', { hilfe: 'Zum Beispiel für eine Einbauküche, wenn es im Mietvertrag steht.' }), sonstigerBetrag: haus('sonstigerBetrag', 'betrag', 'Wie viel zahlst du im Monat zusätzlich zur Miete?'),
    warmwasser: haus('warmwasser', 'wahl', 'Woher kommt das warme Wasser?', { wahl: [['zentral', 'Über die Heizung im Haus'], ['dezentral', 'Aus einem Gerät in der Wohnung', 'Boiler oder Durchlauferhitzer']] }),

    kasse: feld('kasse', 'text', satz('Bei welcher Krankenkasse bist du versichert?', 'Bei welcher Krankenkasse ist {name} versichert?'), { hilfe: 'Der Name steht auf der Gesundheitskarte.' }),
    // Wohngeld und Wohnberechtigungsschein; p.erwerb (src/wohngeld-antrag.js). Die Einnahmen (brutto) fragt jede der beiden Tabellen selbst: Betrag vor oder nach Abzug der Kosten hängt vom Vordruck ab
    erwerb: feld('erwerb', 'wahl', satz('Was trifft zurzeit auf dich zu?', 'Was trifft zurzeit auf {name} zu?'), { hilfe: 'Trifft mehreres zu, wähle, was den größten Teil der Zeit ausmacht.', wahl: [['an', 'Angestellt', 'auch Teilzeit oder Minijob'], ['be', 'Verbeamtet'], ['se', 'Selbständig'], ['az', 'In Ausbildung oder im Studium'], ['re', 'In Rente oder Pension'], ['al', 'Arbeitslos'], ['so', 'Nichts davon', 'zum Beispiel Schulkind oder Hausfrau, Hausmann']] })
  };

  // Baustein für Tabellen: Anschrift eines Menschen, der auch im Ausland wohnen kann. Dort gibt es Hausnummer und Postleitzahl nicht immer: Knopf „Gibt es nicht“, Wert 'weiss'
  //   Zeile: { wo: 'de' | 'ausland', land (nur Ausland), str, nr, plz, ort }. ausweg: true = zuerst „Hat … eine feste Wohnung?“ (fest: ja | nein); fuer = Rufname oder '' für die Person selbst
  function anschriftFelder(o) {
    o = o || {}; var da = function (k) { return !o.ausweg || k.eintrag.fest === 'ja'; }, fern = function (k) { return k.eintrag.wo === 'ausland' ? 'Gibt es nicht' : false; }, wo = function (k) { return da(k) && !!k.eintrag.wo; }, f = {};
    if (o.ausweg) f.fest = { art: 'jn', text: o.fuer ? 'Hat ' + o.fuer + ' eine feste Wohnung?' : 'Hast du eine feste Wohnung?' };
    f.wo = { art: 'wahl', text: 'In welchem Land ist die Wohnung?', wahl: [['de', 'Deutschland'], ['ausland', 'Ein anderes Land']], wenn: da }; f.land = { art: 'text', text: 'Name des Landes', wenn: function (k) { return da(k) && k.eintrag.wo === 'ausland'; } };
    f.str = { art: 'text', text: 'Straße', wenn: wo }; f.nr = { art: 'text', text: 'Hausnummer', kurz: true, weiss: fern, wenn: wo }; f.plz = { art: 'text', text: 'Postleitzahl', kurz: true, weiss: fern, zufall: plzZufall, wenn: wo }; f.ort = { art: 'text', text: 'Ort', wenn: wo }; return f;
  }

  // Datum der Trennung, Scheidung oder Aufhebung gilt nur für diesen Familienstand: Beim Wechsel (getrennt → geschieden) wird neu gefragt, das alte Datum bleibt in p.seitFrueher und kommt beim Zurückwechseln wieder
  var ENDE = /^(getrennt|geschieden|aufgehoben)$/;
  // Für welche Anschrift die Zahl der Bewohner gilt (src/wohngeld-antrag.js bewohnerWeg): Nach einem Umzug bleibt die schon neu eingegebene Zahl stehen
  /* global Gleich, WohngeldAntrag */
  function wohnhaft(a) { var node = typeof module !== 'undefined' && typeof require === 'function', W = typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : node ? require('../wohngeld-antrag.js') : null, GL = null; try { GL = typeof Gleich !== 'undefined' ? Gleich : node ? require('../gleich.js') : null; } catch (_) { /* Teil nicht geladen */ } return W && W.inland && GL ? GL.text(W.inland(a)) : ''; }
  function standWechsel(p, neu) {
    var alt = p.familienstand; p.familienstand = neu; if (alt === neu || !neu) return; var f = p.seitFrueher || {};
    if (ENDE.test(alt) && txt(p.getrenntSeit)) { f[alt] = p.getrenntSeit; p.seitFrueher = f; p.getrenntSeit = ''; } if (ENDE.test(neu) && f[neu]) p.getrenntSeit = f[neu];
  }

  function seitSetzen(p, v) {
    if (v === 'weiss') { p.familienstandSeit = { stand: p.familienstand, weiss: true }; return; }
    if (ENDE.test(p.familienstand)) p.getrenntSeit = v; if (v) p.familienstandSeit = { stand: p.familienstand, am: v }; else delete p.familienstandSeit;
  }

  // Kinder als Zeilen. Fällt eine Zeile weg, verschwindet genau dieses Kind mit seinen Angaben, nie die Angaben eines anderen
  function kinderVon(a) { return (a.personen || []).filter(function (p, i) { return i && p.rolle === 'kind'; }); }
  function alsZeile(p) { var o = {}; ['vor', 'nach', 'geb'].forEach(function (f) { if (p[f] !== undefined) o[f] = p[f]; }); return o; }
  function kinderLies(k) { return kinderVon(k.a).map(alsZeile); }
  function kinderSetz(k, v) {
    var a = k.a, da = kinderVon(a), vorher = da.length, neu = (v || []).filter(function (o) { return txt(o.vor) || txt(o.nach) || txt(o.geb); }), n = 0;
    while (da.length > neu.length) { for (n = 0; n < neu.length && JSON.stringify(alsZeile(da[n])) === JSON.stringify(alsZeile(neu[n])); n++); A().besitzWeg(a, da[n]); a.personen.splice(a.personen.indexOf(da[n]), 1); da.splice(n, 1); }
    // Anderer Vorname und anderes Geburtsdatum in derselben Zeile: ein anderes Kind, es erbt nichts (Prüferfund 25.12.2026)
    var anders = false; neu.forEach(function (o, i) { var p = da[i]; if (!p || !txt(p.vor) || !txt(o.vor) || !txt(p.geb) || !txt(o.geb) || txt(p.vor).toLowerCase() === txt(o.vor).toLowerCase() || A().datum(p.geb) === A().datum(o.geb)) return; anders = true; A().besitzWeg(a, p); a.personen[a.personen.indexOf(p)] = da[i] = { rolle: 'kind', jn: {} }; });
    neu.forEach(function (o, i) { var p = da[i]; if (!p) { p = { rolle: 'kind', jn: {} }; a.personen.push(p); } ['vor', 'nach', 'geb'].forEach(function (f) { if (o[f] !== undefined) p[f] = o[f]; }); });
    A().kennungen(a); if (vorher !== neu.length || anders) A().haushaltGeaendert(a);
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
  var GRUENDE = { widerspruch: 'Hier passt etwas nicht zusammen. Bitte prüfe diese Antwort und die anderen dazu.', veraltet: 'Diese Angaben sind schon älter. Stimmen sie noch?', haushaltNeu: 'Bei dir ist jemand dazugekommen oder ausgezogen. Stimmt diese Antwort noch? Wenn ja, tippe auf „Weiter“.', sperre: 'So ist der Antrag im Moment nicht möglich.', pruefen: 'Bitte kläre das zuerst mit dem Amt.', hinweis: '', klaeren: 'Bitte kläre das mit dem Amt.' };
  return { seiten: SEITEN, fragen: FRAGEN, hand: HAND, gruende: GRUENDE, anschriftFelder: anschriftFelder, index: index, wem: wem, name: name };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenGemeinsam;
