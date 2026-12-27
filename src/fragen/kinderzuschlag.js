// Fragen-Tabelle Kinderzuschlag (KiZ 1, Anlage Antragsteller/Partner, Anlage Kind). Rechenteil: src/kinderzuschlag-antrag.js. Form: Kopf von test/fragen-lauf.js und Bauvorschrift 25.12.2026.
// Bedeutung der Fragen am 25.12.2026 mit den Vordrucken (September 2024 und Juli 2026) und den Hinweisen (Juli 2026) verglichen. Ohne Bildschirm, ohne Speicher.
// Stammdaten, Kinder anlegen, Wohnen, Warmwasser und deren Seiten: src/fragen/gemeinsam.js.
// Zusätze zur Form: liste mit max 1 = ein zusammengehöriger Satz Angaben; gruende auch als function (k); bei „widerspruch“ nennt aendern: [Kürzel], was außer der Frage selbst falsch sein kann.
var FragenKinderzuschlag = (function () {
  'use strict';
  /* global Akte, PersonenStand, KinderzuschlagAntrag, KizWeitereFragen */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('../akte.js') : null; };
  var modul = function () { return typeof KinderzuschlagAntrag !== 'undefined' ? KinderzuschlagAntrag : node ? require('../kinderzuschlag-antrag.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  function kz(p) { return (p || {}).kiz || {}; }
  // Speicherort: bei der Person oder, ohne Person, beim Haushalt
  function ort(k) { var o = k.p || k.a; return (o.kiz = o.kiz || {}); }
  function lies(k) { return kz(k.p || k.a); }
  function partner(a) { return (a.personen || []).filter(function (p, i) { return i && p.rolle === 'partner'; })[0] || null; }
  function kinder(a) { return (a.personen || []).map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return x.i && x.p.rolle === 'kind'; }); }
  function istKind(k) { return (k.p || {}).rolle === 'kind'; }
  function name(k) { return txt((k.p || {}).vor) || (istKind(k) ? 'das Kind' : 'diese Person'); }
  function pName(a) { return txt((partner(a) || {}).vor) || 'deine Partnerin oder dein Partner'; }
  // Frage an mich oder über eine andere Person; {n} = Name
  function je(ich, andere) { return function (k) { var s = k.p && k.i ? andere : ich, n = name(k); return s.replace(/^\{n\}/, n.charAt(0).toUpperCase() + n.slice(1)).replace(/\{n\}/g, n); }; }
  function feld(id, q) { q.lies = q.lies || function (k) { return lies(k)[id]; }; q.setz = q.setz || function (k, v) { ort(k)[id] = v; }; return q; }
  function ja(id, ich, andere, hilfe) { return feld(id, { art: 'jn', text: je(ich, andere || ich), hilfe: hilfe || '' }); }

  // ---------- Zeitraum für Einnahmen und Ausgaben (Hinweise „Informationen zum Kinderzuschlag“ und „zum nächsten Antrag“) ----------
  var MONAT = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  function monat(tag, minus) { var m = +tag.slice(0, 4) * 12 + (+tag.slice(5, 7) - 1) - minus; return MONAT[m % 12] + ' ' + Math.floor(m / 12); }
  function zeit(k) { return kz(k.a).laeuft === 'ja' ? 'in den 6 Monaten vor dem neuen Zeitraum' : 'in den letzten 6 Monaten vor dem Antragsmonat'; }
  function zeitHilfe(k) { return kz(k.a).laeuft === 'ja' ? 'Der neue Zeitraum beginnt, wenn dein jetziger Kinderzuschlag endet. Das Ende steht in deinem Bescheid.' : k.tag ? 'Bei einem Antrag in diesem Monat sind das ' + monat(k.tag, 6) + ' bis ' + monat(k.tag, 1) + '.' : ''; }

  var EIN = { lohn: ['Lohn oder Gehalt', 'Auch Minijob, Nebenjob, Ausbildungsvergütung und der Zuschuss vom Arbeitgeber zum Mutterschaftsgeld'], selbst: ['Einkommen aus selbständiger Arbeit'], dienst: ['Freiwilligendienst oder Ehrenamt', 'Zum Beispiel Jugendfreiwilligendienst (FSJ), Bundesfreiwilligendienst oder eine andere gemeinnützige Tätigkeit'], grundsicherung: ['Grundsicherungsgeld, Sozialhilfe oder Geld für Asylbewerber', 'Grundsicherungsgeld hieß früher Bürgergeld'],
    alg: ['Arbeitslosengeld'], krankengeld: ['Krankengeld, Verletztengeld oder Übergangsgeld', 'Auch Kinderkrankengeld'], rente: ['Rente', 'Auch Halbwaisenrente'], elterngeld: ['Elterngeld'], bafoeg: ['BAföG, Stipendium oder Berufsausbildungsbeihilfe'], staatlich: ['Andere Leistungen vom Staat', 'Zum Beispiel Mutterschaftsgeld oder Insolvenzgeld'],
    unterhalt: ['Unterhalt'], vorschuss: ['Unterhaltsvorschuss vom Jugendamt'], vermietung: ['Miete oder Pacht aus eigenem Besitz'], sonstige: ['Andere Einnahmen', 'Zum Beispiel Zinsen, Steuererstattung, Abfindung, Trinkgeld'] };
  var AUS = { bahn: ['Fahrkarten für den Weg zur Arbeit', 'Bus und Bahn'], kfz: ['Fahrten zur Arbeit mit dem Auto', 'Auch Motorrad'], doppelt: ['Zweite Wohnung wegen der Arbeit'], verpflegung: ['Essen unterwegs bei langen Arbeitstagen', 'Mindestens 12 Stunden weg von Wohnung und Arbeitsort'], sonstige: ['Andere Ausgaben für die Arbeit', 'Zum Beispiel Beitrag zur Gewerkschaft'],
    kfzVersicherung: ['Haftpflicht für Auto oder Motorrad', 'Ohne Vollkasko und Teilkasko'], altersvorsorge: ['Private Altersvorsorge', 'Zum Beispiel Riester-Rente'], kasse: ['Beiträge zu Kranken-, Pflege- oder Rentenversicherung', 'Nur wer nicht gesetzlich pflichtversichert ist'], unterhalt: ['Unterhalt, der gezahlt wurde'], betreuung: ['Kinderbetreuung', 'Zum Beispiel Kita oder Tagesmutter, ohne Essensgeld'] };
  var LAGE = { verheiratet: ['Ist verheiratet'], eigenesKind: ['Hat selbst ein Kind'], zusammen: ['Lebt mit Partnerin oder Partner zusammen'], berufsschule: ['Besucht eine berufsbildende Schule oder studiert', 'Berufsbildend ist zum Beispiel eine Berufsschule oder Berufsfachschule'], wohnheim: ['Ist während der Ausbildung im Wohnheim oder Internat untergebracht', 'Auch in einer Einrichtung für Menschen mit Behinderung, beim Ausbilder mit vollem Essen oder anderswo, wenn Unterkunft und Essen erstattet werden'], stationaer: ['Lebt in einer stationären Einrichtung', 'Zum Beispiel Klinik oder Heim'] };
  var BELEG = { mietvertrag: ['Mietvertrag oder aktuelle Mietbescheinigung', 'Die Bescheinigung ist nötig, wenn die Miete heute anders ist als im Vertrag'], kontoauszug: ['Kontoauszug mit der Miete', 'Nötig, wenn Vertrag oder Bescheinigung älter als ein Jahr ist'], heizkosten: ['Belege über Heizkosten', 'Bei Miete nur nötig, wenn sie nicht im Mietvertrag stehen'], nebenkosten: ['Belege über Nebenkosten', 'Zum Beispiel Wasser und Müll. Bei Miete nur nötig, wenn sie nicht im Mietvertrag stehen'], wohngeld: ['Wohngeldbescheid', 'Alle Seiten, auch bei Ablehnung'], mietzuschuss: ['Bescheid über einen Mietzuschuss der Stadt oder Gemeinde'],
    schuldzinsen: ['Nachweis über Zinsen für den Kredit', 'Ohne Tilgung'], grundsteuer: ['Grundsteuer und Gebäudeversicherung'] };
  function auswahl(L, wer, keine) { return Object.keys(L).filter(function (x) { return !wer || wer[x]; }).map(function (x) { return [x].concat(L[x]); }).concat([['Keine', keine]]); }
  function fuer(L, erlaubt, keine) { return function (k) { var w = {}, z = istKind(k) ? 'K' : 'E'; Object.keys(erlaubt).forEach(function (x) { w[x] = erlaubt[x].indexOf(z) >= 0; }); return auswahl(L, w, keine).map(function (y) { return y[0] === 'unterhalt' && L === EIN ? ['unterhalt', istKind(k) ? 'Unterhalt vom anderen Elternteil' : 'Unterhalt für dich selbst', istKind(k) ? '' : 'Ohne den Unterhalt für die Kinder'].map(function (t) { return k.i ? t.replace('für dich selbst', 'für die Person selbst') : t; }) : y; }); }; }
  // Einnahmen, Ausgaben und Belege gelten nur im Monat der Antwort: immer über bestaetige()
  function mitStand(id, q) { q.lies = function (k) { var o = lies(k); return o[id + 'Stand'] && !modul().frisch(o[id + 'Stand'], k.tag) ? undefined : o[id]; }; // Veraltetes nicht vorbelegen: Es sähe beantwortet aus, und „Weiter“ ginge nicht. Der alte Wert steht im Grund
    q.setz = function (k, v) { ort(k)[id] = v; modul().bestaetige(k.a, id, k.tag, k.p ? k.i : undefined); }; return q; }

  // Verhältnis zum Kind: Der Kindergeldantrag stellt dieselbe Frage. Ein Speicherort (p.kg); nur was es dort nicht gibt, steht in p.kiz
  function verhaeltnis(id, text) {
    return { art: 'wahl', text: text, wahl: [['leiblich', 'Leibliches Kind'], ['adoptiv', 'Adoptivkind'], ['stief', 'Stiefkind', 'Kind aus einer anderen Beziehung'], ['pflege', 'Pflegekind'], ['enkel', 'Enkelkind'], ['geschwister', 'Bruder oder Schwester'], ['keins', 'Nicht verwandt']],
      lies: function (k) { return modul().verh(k.p, id) || undefined; },
      setz: function (k, v) { var g = (k.p.kg = k.p.kg || {}), o = ort(k), gs = id === 'zuMir' && k.p.beziehung === 'geschwister' && k.p.geschwisterArt === 'geschwister';
        // „Bruder oder Schwester“ gilt für alle Anträge und steht in beziehung und geschwisterArt; das Verhältnis im Kindergeldantrag (zum Beispiel Pflegekind) bleibt daneben stehen
        if (v === 'geschwister') { if (id === 'zuMir') { k.p.beziehung = 'geschwister'; k.p.geschwisterArt = 'geschwister'; delete o[id]; } else o[id] = v; return; }
        g[id] = v; if (gs) o[id] = v; else delete o[id]; },
      zufall: function (k, z) { return kinder(k.a)[0].i === k.i ? 'leiblich' : z.aus(['leiblich', 'adoptiv', 'stief', 'pflege', 'enkel', 'geschwister', 'keins']); } }; // Test: mindestens ein Kind, für das der Antrag möglich ist
  }

  // ---------- Abwesenheit (Punkt 5) und Anwesenheit (Punkt 6): Der Vordruck will einen Satz mit Grund und Dauer. Hier in Teilen gefragt, als Satz gespeichert ----------
  var WEG = [['eltern', 'Beim anderen Elternteil'], ['internat', 'Im Internat oder Wohnheim'], ['sonst', 'Etwas anderes']], WEGTEXT = { eltern: 'beim anderen Elternteil', internat: 'im Internat oder Wohnheim' };
  function abwesendText(e) { return e.grund === 'eltern' ? WEGTEXT.eltern + ', ' + e.tage + ' Tage im Monat' : (e.grund === 'internat' ? WEGTEXT.internat : txt(e.anders)) + ': ' + txt(e.dauer); }
  function abwesendTeile(s) { var m = /^beim anderen Elternteil, (.+) Tage im Monat$/.exec(s), i = s.indexOf(': '), g = s.slice(0, i); return m ? { grund: 'eltern', tage: m[1] } : g === WEGTEXT.internat ? { grund: 'internat', dauer: s.slice(i + 2) } : i < 0 ? { grund: 'sonst', anders: s, dauer: '' } : { grund: 'sonst', anders: g, dauer: s.slice(i + 2) }; }
  function anwesendText(e) { return txt(e.grund) + ', ' + (e.tage === '1' ? '1 Tag' : e.tage + ' Tage') + ' im Monat'; }
  function anwesendTeile(s) { var m = /^(.*), (\d+|13 bis 17|mehr als 17) Tage? im Monat$/.exec(s); return m ? { grund: m[1], tage: m[2] } : { grund: s, tage: undefined }; }
  // Erst wenn alles da ist, entsteht der Satz für den Vordruck; bis dahin nur die Teile (nie „undefined Tage“)
  function teileSetz(k, id, e, ganz, text) { var o = ort(k); if (e) o[id + 'Teile'] = e; else delete o[id + 'Teile']; if (ganz) o[id] = text(e); else delete o[id]; }
  function teileLies(k, id, teile) { var o = kz(k.p), s = txt(o[id]); return o[id + 'Teile'] ? [o[id + 'Teile']] : s ? [teile(s)] : undefined; }
  function tageWahl() { var l = []; for (var i = 1; i <= 12; i++) l.push([String(i), i === 1 ? '1 Tag' : i + ' Tage']); return l.concat([['13 bis 17', '13 bis 17 Tage', 'Etwa die Hälfte der Zeit'], ['mehr als 17', 'Mehr als 17 Tage']]); }

  var SEIT = { verheiratet: ['Seit wann bist du verheiratet?', 'Seit wann ist {n} verheiratet?'], eingetragen: ['Seit wann lebst du in einer eingetragenen Lebenspartnerschaft?', 'Seit wann lebt {n} in einer eingetragenen Lebenspartnerschaft?'], verwitwet: ['Seit wann bist du verwitwet?', 'Seit wann ist {n} verwitwet?'],
    getrennt: ['Seit wann lebst du dauerhaft getrennt?', 'Seit wann lebt {n} dauerhaft getrennt?'], geschieden: ['Seit wann bist du geschieden?', 'Seit wann ist {n} geschieden?'], aufgehoben: ['Seit wann ist deine Lebenspartnerschaft aufgehoben?', 'Seit wann ist die Lebenspartnerschaft von {n} aufgehoben?'] };

  // ---------- Stellt die zweite Person den Antrag? (a.kiz.steller, Rechenteil: sicht()) ----------
  function steller(a) { return modul().steller(a); }
  function istSteller(k) { return !!k.p && (k.i || 0) === steller(k.a); } // die Person, die im Vordruck „ich“ ist
  // Rollen wechseln. Der frühere Name wird neu gefragt, wo die Frage jetzt etwas anderes meint (Rechenteil: frueherGilt)
  function stelltAntrag(a, wer) {
    var h = a.kiz = a.kiz || {}, p = partner(a); A().kennungen(a); if (wer === 'partner' && p) h.steller = p.id; else delete h.steller;    
  }

  var PST = typeof PersonenStand !== 'undefined' ? PersonenStand : typeof require === 'function' ? require('../personen-stand.js') : null;
  var fragen = {
    personGewechselt: PST.frage(), // anderer Vorname auf derselben Karte: nie still löschen, fragen
    // Nur, wenn die Postleitzahl nicht 5 Ziffern hat (src/personen-stand.js, plzFehlt). Gleich in Kindergeld und Kinderzuschlag
    wohnland: { art: 'text', aendern: ['plz'], text: 'In welchem Land wohnst du?', hilfe: 'Eine deutsche Postleitzahl hat 5 Ziffern. Wohnst du in Deutschland, schreibe Deutschland und berichtige sie.', zufall: function (k, z) { return z.aus(['Österreich', 'Deutschland']); }, lies: function (k) { return k.a.personen[0].wohnland; }, setz: function (k, v) { k.a.personen[0].wohnland = v; } },
    // Der Vordruck verlangt „seit“ bei allem außer ledig. Gespeichert mit dem Stand, zu dem es gehört; getrenntSeit (andere Anträge) kennt ihn nicht, bekommt das Datum aber mit. Gleich in Kindergeld und Kinderzuschlag
    familienstandSeit: { art: 'datum', weiss: true, aendern: ['familienstand'], wenn: function (k) { return !!SEIT[(k.p || {}).familienstand]; }, text: function (k) { var t = SEIT[(k.p || {}).familienstand]; return t ? t[k.i ? 1 : 0].replace('{n}', name(k)) : 'Seit wann gilt dieser Familienstand?'; }, hilfe: '',
      lies: function (k) { var s = k.p.familienstandSeit || {}; return s.stand !== k.p.familienstand ? undefined : s.weiss ? 'weiss' : s.am; }, setz: function (k, v) { if (v !== 'weiss') { k.p.familienstandSeit = { stand: k.p.familienstand, am: v }; if (v && /^(getrennt|geschieden|aufgehoben)$/.test(k.p.familienstand)) k.p.getrenntSeit = v; } else k.p.familienstandSeit = { stand: k.p.familienstand, weiss: true }; } },
    // ---------- Start ----------
    laeuft: feld('laeuft', { art: 'jn', text: function (k) { return partner(k.a) ? 'Bekommt ihr gerade schon Kinderzuschlag?' : 'Bekommst du gerade schon Kinderzuschlag?'; }, hilfe: 'Kinderzuschlag ist etwas anderes als Kindergeld. Er wird immer für 6 Monate bewilligt.' }),
    stand: { art: 'stand', ersteMalStill: true, text: 'Stimmen diese Angaben noch?', hilfe: 'Sie können sich seit dem letzten Mal geändert haben.', aendern: wechselnd,
      zeigt: zeigt, lies: function (k) { return kz(k.a).stand; }, setz: function (k) { modul().bestaetige(k.a, 'stand', k.tag); } },

    // ---------- Erwachsene ----------
    frueher: feld('frueher', { art: 'jn', text: function (k) { return (istSteller(k) ? je('Hattest du früher einen anderen Nachnamen?', 'Hatte {n} früher einen anderen Nachnamen?') : je('Bist du mit einem anderen Nachnamen geboren?', 'Ist {n} mit einem anderen Nachnamen geboren?'))(k); }, hilfe: '',
      lies: function (k) { var o = kz(k.p); return modul().frueherGilt({ frueher: o.frueher, frueherAls: o.frueherAls || (k.i ? 'zweite' : 'steller') }, istSteller(k) ? 0 : 1) || undefined; }, setz: function (k, v) { var o = ort(k), als = istSteller(k) ? 'steller' : 'zweite'; if ((o.frueherAls || (k.i ? 'zweite' : 'steller')) !== als) delete o.frueherName; o.frueher = v; o.frueherAls = als; } }), // zweite Person: Der Vordruck fragt nur den Geburtsnamen
    frueherName: feld('frueherName', { art: 'text', text: function (k) { return (istSteller(k) ? je('Wie war dein früherer Nachname?', 'Wie war der frühere Nachname von {n}?') : je('Wie war dein Nachname bei der Geburt?', 'Wie war der Nachname von {n} bei der Geburt?'))(k); }, hilfe: function (k) { return !istSteller(k) ? '' : 'Geburtsname oder Name aus einer früheren Ehe oder Lebenspartnerschaft.'; } }),
    ausbildung: ja('ausbildung', 'Machst du gerade eine Schul- oder Berufsausbildung oder ein Studium?', 'Macht {n} gerade eine Schul- oder Berufsausbildung oder ein Studium?'),
    stationaer: ja('stationaer', 'Bist du gerade in einer stationären Einrichtung?', 'Ist {n} gerade in einer stationären Einrichtung?', 'Zum Beispiel Klinik, Reha oder Pflegeheim.'),
    auslandGeld: ja('auslandGeld', 'Bekommst du statt Kindergeld Geld aus einem anderen Land für ein Kind, oder hast du das beantragt?', 'Bekommt {n} statt Kindergeld Geld aus einem anderen Land für ein Kind, oder ist das beantragt?'),

    // ---------- Kinder ----------
    // Drei Fälle: Kind, andere Person im Haushalt, ohne Person = bei keinem Kind steht „beantragen“
    status: feld('status', { art: 'wahl', aendern: ['geb', 'familienstand', 'zuMir', 'zuPartner', 'lage'], text: function (k) { return !k.p ? 'Für welches Kind möchtest du Kinderzuschlag beantragen?' : istKind(k) ? 'Was trifft auf ' + name(k) + ' zu?' : 'Wohnt ' + name(k) + ' ständig bei dir?'; },
      hilfe: function (k) { return !k.p || istKind(k) ? 'Kinderzuschlag gibt es für eigene Kinder unter 25, die bei dir leben, nicht verheiratet sind und für die ihr Kindergeld bekommt.' : ''; },
      wahl: function (k) {
        if (!k.p) return kinder(k.a).map(function (x) { return [String(x.i), txt(x.p.vor) || 'Kind ohne Namen', A().datum(x.p.geb) ? 'geboren am ' + A().datum(x.p.geb) : '']; });
        if (!istKind(k)) return [['wohnt', 'Ja'], ['nein', 'Nein']];
        return [['beantragen', 'Ich möchte Kinderzuschlag beantragen', 'Auch, wenn das Kind einen Teil des Monats woanders ist'], ['wohnt', 'Wohnt ständig hier, aber ohne Kinderzuschlag', 'Zum Beispiel Kinder ab 25 oder Kinder, für die ihr kein Kindergeld bekommt'], ['zeitweise', 'Ist nur manchmal hier, ohne Kindergeld für uns', 'Zum Beispiel, wenn der andere Elternteil das Kindergeld bekommt'], ['anders', 'Ist nur manchmal hier, mit Kindergeld für uns, aber ohne Kinderzuschlag', 'Oder nichts davon passt'], ['nein', 'Lebt nicht bei mir']];
      },
      lies: function (k) { if (k.p) return kz(k.p).status; var x = kinder(k.a).filter(function (y) { return kz(y.p).status === 'beantragen'; })[0]; return x ? String(x.i) : undefined; },
      setz: function (k, v) { var p = k.p || k.a.personen[+v]; (p.kiz = p.kiz || {}).status = k.p ? v : 'beantragen'; },
      zufall: function (k, z) { return !k.p ? String(kinder(k.a)[0].i) : istKind(k) ? z.aus(['beantragen', 'beantragen', 'wohnt', 'zeitweise', 'anders', 'nein']) : z.aus(['wohnt', 'nein']); } }),
    zuMir: verhaeltnis('zuMir', function (k) { return 'Was ist ' + name(k) + ' für dich?'; }),
    zuPartner: verhaeltnis('zuPartner', function (k) { return 'Was ist ' + name(k) + ' für ' + pName(k.a) + '?'; }),
    // Ohne Person: Kindergeld geht bei allen Kindern an die Person, die den Antrag nicht stellt → die andere stellt ihn, oder die Angabe zu einem Kind war falsch
    kgAn: feld('kgAn', { art: 'wahl', zurueckAnders: true, text: function (k) { return k.p ? 'Wer bekommt das Kindergeld für ' + name(k) + '?' : 'Wer soll den Antrag stellen?'; }, hilfe: 'Es zählt, auf wessen Namen das Kindergeld bewilligt ist.',
      wahl: function (k) { return k.p ? [['ich', 'Ich'], ['partner', txt((partner(k.a) || {}).vor) || 'Meine Partnerin oder mein Partner']] : [steller(k.a) ? ['ich', 'Dann stelle ich den Antrag', 'Du bekommst das Kindergeld'] : ['partner', 'Dann stellt ' + pName(k.a) + ' den Antrag', 'Deine Antworten bleiben, SoLo trägt sie an der richtigen Stelle ein']]
        .concat(kinder(k.a).filter(function (x) { return kz(x.p).status === 'beantragen'; }).map(function (x) { var n = txt(x.p.vor) || 'ein Kind ohne Namen'; return [String(x.i), steller(k.a) ? 'Für ' + n + ' bekommt doch ' + pName(k.a) + ' das Kindergeld' : 'Für ' + n + ' bekomme doch ich das Kindergeld']; })); },
      lies: function (k) { return k.p ? kz(k.p).kgAn : steller(k.a) ? 'partner' : undefined; },
      setz: function (k, v) { if (!k.p && /^(ich|partner)$/.test(v)) { stelltAntrag(k.a, v); return; } var p = k.p || k.a.personen[+v]; (p.kiz = p.kiz || {}).kgAn = k.p ? v : steller(k.a) ? 'partner' : 'ich'; } }),
    staendig: ja('staendig', '', 'Lebt {n} immer bei dir?', '„Nein“ passt, wenn das Kind regelmäßig beim anderen Elternteil, im Internat oder im Wohnheim ist.'),
    abwesend: { art: 'liste', max: 1, text: function (k) { return 'Wo ist ' + name(k) + ' in der übrigen Zeit?'; }, hilfe: 'Beim anderen Elternteil reicht die ungefähre Zahl der Tage im Monat.',
      felder: { grund: { art: 'wahl', text: 'Wo ist das Kind dann?', wahl: WEG }, anders: { art: 'text', text: 'Was ist der Grund?', wenn: function (k) { return k.eintrag.grund === 'sonst'; } }, tage: { art: 'wahl', text: 'Wie viele Tage im Monat ungefähr?', wenn: function (k) { return k.eintrag.grund === 'eltern'; }, wahl: [['1 bis 12', '1 bis 12 Tage'], ['13 bis 17', '13 bis 17 Tage', 'Etwa die Hälfte der Zeit']] },
        dauer: { art: 'text', text: 'Wie oft oder wie lange?', hilfe: 'Zum Beispiel: Montag bis Freitag, seit September 2026.', wenn: function (k) { return k.eintrag.grund !== 'eltern'; } } },
      lies: function (k) { return teileLies(k, 'abwesend', abwesendTeile); }, setz: function (k, l) { teileSetz(k, 'abwesend', l[0], l[0] && l[0].grund && (l[0].grund === 'eltern' ? l[0].tage : txt(l[0].dauer) && (l[0].grund !== 'sonst' || txt(l[0].anders))), abwesendText); } },
    anwesend: { art: 'liste', max: 1, text: function (k) { return 'Wann ist ' + name(k) + ' bei dir?'; }, hilfe: 'Bei 1 bis 12 Tagen braucht der Vordruck die genaue Zahl. Ein Tag zählt dort, wo das Kind an diesem Tag zuerst ist.',
      felder: { grund: { art: 'text', text: 'Warum ist das Kind nur zeitweise da?', hilfe: 'Zum Beispiel: lebt sonst beim anderen Elternteil.' }, tage: { art: 'wahl', text: 'Wie viele Tage im Monat ist das Kind bei dir?', wahl: tageWahl } },
      lies: function (k) { return teileLies(k, 'anwesend', anwesendTeile); }, setz: function (k, l) { teileSetz(k, 'anwesend', l[0], l[0] && txt(l[0].grund) && l[0].tage, anwesendText); } },
    lage: feld('lage', { art: 'mehr', text: function (k) { return 'Was trifft auf ' + name(k) + ' gerade zu?'; }, hilfe: 'Du kannst mehreres auswählen.', wahl: auswahl(LAGE, null, 'Nichts davon'),
      zufall: function (k, z) { var l = Object.keys(LAGE).filter(function (x) { return x !== 'verheiratet' && z() < 0.3; }); if (kinder(k.a)[0].i !== k.i && z() < 0.2) l.push('verheiratet'); return l.length ? l : ['Keine']; } }),
    elternteil: feld('elternteil', { art: 'wahl', text: function (k) { return 'Wo lebt der andere leibliche Elternteil von ' + name(k) + '?'; }, hilfe: '',
      wahl: [['hier', 'Hier im selben Haushalt'], ['woanders', 'Nicht hier', 'Auch, wenn du nicht weißt, wo oder wer die Person ist'], ['verstorben', 'Der Elternteil ist verstorben']] }),
    // Der Betrag im Vordruck hängt am Alter: mit der Antwort gespeichert, bei einem anderen Betrag neu fragen
    wenigUnterhalt: { art: 'jn', lies: function (k) { return modul().wenig(k.p, k.tag) || undefined; }, setz: function (k, v) { var o = ort(k); o.wenigUnterhalt = v; o.wenigGrenze = modul().unterhaltGrenze(k.p, k.tag); } },

    // ---------- Einnahmen und Ausgaben ----------
    ein: mitStand('ein', { art: 'mehr', text: function (k) { return je('Welche Einnahmen hattest du ' + zeit(k) + '?', 'Welche Einnahmen hatte {n} ' + zeit(k) + '?')(k); }, hilfe: zeitHilfe, wahl: function (k) { return fuer(EIN, modul().EIN, 'Keine Einnahmen')(k); } }),
    aus: mitStand('aus', { art: 'mehr', text: function (k) { return je('Welche dieser Ausgaben hattest du ' + zeit(k) + '?', 'Welche dieser Ausgaben hatte {n} ' + zeit(k) + '?')(k); }, hilfe: zeitHilfe, wahl: function (k) { return fuer(AUS, modul().AUS, 'Keine davon')(k); } }),
    lohnNachweis: feld('lohnNachweis', { art: 'wahl', text: je('Womit weist du deinen Lohn nach?', 'Womit weist ihr den Lohn von {n} nach?'), hilfe: 'Für alle 6 Monate. Was du beim letzten Antrag schon abgegeben hast, brauchst du nicht noch einmal.', wahl: [['abrechnung', 'Lohn- oder Gehaltsabrechnungen'], ['bescheinigung', 'Bescheinigung vom Arbeitgeber', 'Vordruck „Verdienstbescheinigung“ der Familienkasse'], ['spaeter', 'Habe ich noch nicht', 'Du kannst sie nachreichen']] }),
    selbstNachweis: ja('selbstNachweis', 'Legst du für deine selbständige Arbeit weitere Nachweise bei?', 'Legt {n} für die selbständige Arbeit weitere Nachweise bei?', 'Zum Beispiel eine Auswertung der Buchhaltung oder eine Einnahmen-Überschuss-Rechnung.'),
    ferienjob: ja('ferienjob', '', 'Geht {n} zur Schule und hat das Geld in den Schulferien verdient?'),
    ferienZeit: feld('ferienZeit', { art: 'text', text: function (k) { return 'Von wann bis wann war der Ferienjob von ' + name(k) + '?'; }, hilfe: 'Zum Beispiel: 03.08.2026 bis 28.08.2026.' }),
    km: feld('km', { art: 'zahl', text: je('Wie viele Kilometer fährst du mit dem Auto zur Arbeit?', 'Wie viele Kilometer fährt {n} mit dem Auto zur Arbeit?'), hilfe: 'Nur der Hinweg. Zum Beispiel 12 oder 7,5.' }),
    tage: feld('tage', { art: 'wahl', text: je('An wie vielen Tagen in der Woche fährst du mit dem Auto zur Arbeit?', 'An wie vielen Tagen in der Woche fährt {n} mit dem Auto zur Arbeit?'), hilfe: '', wahl: ['1', '2', '3', '4', '5', '6', '7'].map(function (x) { return [x, x === '1' ? '1 Tag' : x + ' Tage']; }) }),

    // ---------- Wohnen, Vermögen, Mehrbedarf ----------
    belege: mitStand('belege', { art: 'mehr', text: function (k) { return k.a.wohnen === 'eigentum' ? 'Welche Nachweise zu deinem Haus oder deiner Wohnung legst du bei?' : 'Welche Nachweise zu deiner Mietwohnung legst du bei?'; },
      hilfe: function (k) { return k.a.wohnen === 'eigentum' ? 'Für das ganze letzte Kalenderjahr. Bist du erst seit diesem oder letztem Jahr dort: die letzten Monate, höchstens 12.' : 'Es geht um die Kosten in dem Monat, in dem der Antrag gestellt wird.'; },
      wahl: function (k) { var w = {}; (modul().BELEGE[k.a.wohnen] || []).forEach(function (x) { w[x] = true; }); return auswahl(BELEG, w, 'Ich habe gerade nichts davon'); } }),
    umgezogen: { art: 'wahl', zurueckAnders: true, text: 'Hat sich deine Wohnung geändert?', hilfe: function (k) { var t = 'Bisher: ' + (kz(k.a).wohnFuer || 'unbekannt') + '. Jetzt: ' + modul().anschrift(k.a.personen[0]) + '.'; return t.length > 140 ? 'Die Anschrift ist anders als bei deinen letzten Antworten.' : t; },
      wahl: [['ja', 'Ja, das ist eine andere Wohnung', 'Dann fragen wir alles zur Wohnung neu'], ['nein', 'Nein, die Anschrift ist nur anders geschrieben']], lies: function () { return undefined; }, setz: function (k, v) { modul().wohnungNeu(k.a, v === 'ja'); } },
    kurzDa: feld('kurzDa', { art: 'jn', lies: function (k) { return modul().eingezogen(kz(k.a), k.tag) || undefined; }, hilfe: '', text: je('Bist du erst in diesem oder im letzten Jahr in dein Haus oder deine Wohnung eingezogen?', '') }),
    einzug: feld('einzug', { art: 'datum', aendern: ['kurzDa'], text: 'An welchem Tag bist du eingezogen?', hilfe: '', zufall: function (k, z) { return '1' + z.zahl(0, 9) + '.0' + z.zahl(1, 9) + '.' + (+k.tag.slice(0, 4) - 1); } }),
    vermoegen: feld('vermoegen', { art: 'wahl', wahl: [['nein', 'Nein, so viel ist es nicht'], ['ja', 'Ja, mehr als das', 'Mitzählen: auch Häuser und Grundstücke, in denen ihr nicht wohnt, und ein Auto oder Motorrad über 15.000 Euro']] }), // schwere Folge: Antworten ausgeschrieben
    mehrbedarf: feld('mehrbedarf', { art: 'jn', text: function (k) { return !k.p ? (partner(k.a) ? 'Hat jemand von euch beiden einen Mehrbedarf, der zählen soll?' : 'Hast du einen Mehrbedarf, der zählen soll?') : 'Hat ' + name(k) + ' einen Mehrbedarf, der zählen soll?'; },
      hilfe: function (k) { return (k.p ? 'Zum Beispiel: schwanger, schwerbehindert, erwerbsunfähig oder teure Ernährung wegen Krankheit.' : 'Zum Beispiel: alleinerziehend, schwanger, schwerbehindert, erwerbsunfähig oder teure Ernährung wegen Krankheit.') + ' Freiwillig.'; } }),
    schwanger: feld('schwanger', { art: 'jn', text: function (k) { return k.p ? 'Geht es bei ' + name(k) + ' um eine Schwangerschaft?' : partner(k.a) ? 'Geht es bei euch um eine Schwangerschaft?' : 'Geht es um eine Schwangerschaft?'; }, hilfe: '' }),
    entbindung: feld('entbindung', { art: 'datum', aendern: ['schwanger'], text: 'Wann soll das Baby zur Welt kommen?', hilfe: 'Der Termin steht im Mutterpass. Bis zu 3 Wochen danach kannst du ihn noch eintragen.', zufall: function (k, z) { return '1' + z.zahl(0, 9) + '.0' + z.zahl(1, 6) + '.' + (+k.tag.slice(0, 4) + 1); } }),

    // ---------- Andere Personen im Haushalt ----------
    verhMir: feld('verhMir', { art: 'text', text: function (k) { return 'Wie ist ' + name(k) + ' mit dir verwandt?'; }, hilfe: 'Zum Beispiel: Mutter, Bruder, Enkelkind oder nicht verwandt.' }),
    verhPartner: feld('verhPartner', { art: 'text', text: function (k) { return 'Wie ist ' + name(k) + ' mit ' + pName(k.a) + ' verwandt?'; }, hilfe: 'Zum Beispiel: Schwiegermutter, Schwager oder nicht verwandt.' })
  };
  fragen.wenigUnterhalt.text = function (k) { var g = modul().unterhaltGrenze(k.p || {}, k.tag); return (partner(k.a) ? 'Bekommt ihr für ' : 'Bekommst du für ') + name(k) + ' weniger als ' + (g || 394) + ' Euro Unterhalt im Monat?'; };
  fragen.wenigUnterhalt.hilfe = 'Wenn ja, will die Familienkasse einen weiteren Vordruck, den SoLo mit ausfüllt. Möglicherweise gibt es Unterhaltsvorschuss vom Jugendamt.';
  // Anlage AnA Punkt 3 (Auto oder Motorrad „mit einem Verkaufswert über 15.000 Euro“ steht wörtlich dort); „mehr als“ nach § 6a Abs. 3 BKGG („übersteigt“). 55.000 Euro bei 2 Personen, 70.000 bei 3, je weitere 15.000. Wer genau zählt, ist nur klar, wenn für alle Kinder Kinderzuschlag beantragt wird
  fragen.vermoegen.text = function (k) {
    var l = kinder(k.a), klar = l.length && l.every(function (x) { var n = A().alter(x.p.geb, k.tag); return kz(x.p).status === 'beantragen' && n !== null && n < 25; }) && !(k.a.personen || []).some(function (p, i) { return i && p.rolle !== 'kind' && p.rolle !== 'partner'; }), n = 1 + (partner(k.a) ? 1 : 0) + l.length;
    return klar ? 'Habt ihr mit allen Kindern hier zusammen mehr als ' + (55 + (n - 2) * 15) + '.000 Euro Vermögen?' : 'Habt ihr mit allen Kindern hier zusammen viel Vermögen? 2 Personen: mehr als 55.000 Euro, 3 Personen: mehr als 70.000 Euro, je weitere Person 15.000 Euro mehr.';
  };
  fragen.vermoegen.hilfe = 'Konten, Bargeld, Aktien, Kryptowährung, Bausparen, Lebensversicherung, Gold, Schmuck und anderes. Auch im Ausland.';

  // ---------- „Stimmt das noch?“: alles, was in den Antrag kommt, je Person. [Kürzel, Seite, Bezeichnung, wann] ----------
  // Einnahmen, Ausgaben und Belege stehen mit dabei; sie werden in jedem Monat ohnehin neu gefragt
  function liste(a, i) {
    var p = a.personen[i], o = kz(p), M = modul(), s = o.status, hier = /^(beantragen|wohnt|zeitweise)$/.test(s), geld = [['ein', 'kizEinnahmen', 'Einnahmen'], ['lohnNachweis', 'kizEinnahmen', 'Nachweis für den Lohn'], ['selbstNachweis', 'kizEinnahmen', 'Weitere Nachweise zur Selbständigkeit'], ['ferienjob', 'kizEinnahmen', 'Ferienjob'], ['ferienZeit', 'kizEinnahmen', 'Zeit des Ferienjobs'], ['aus', 'kizAusgaben', 'Ausgaben'], ['km', 'kizAusgaben', 'Kilometer zur Arbeit'], ['tage', 'kizAusgaben', 'Fahrten pro Woche']];
    var bedarf = [['mehrbedarf', 'kizKind', 'Mehrbedarf']].concat(o.mehrbedarf === 'ja' ? [['schwanger', 'kizKind', 'Schwangerschaft']].concat(o.schwanger === 'ja' ? [['entbindung', 'kizKind', 'Voraussichtliche Geburt']] : []) : []);
    if (p.rolle === 'andere') return [['status', 'kizAndere', 'Wohnt ständig hier']].concat(s === 'wohnt' ? [['verhMir', 'kizAndere', 'Verwandt mit dir'], ['verhPartner', 'kizAndere', 'Verwandt mit ' + pName(a)]] : []);
    if (p.rolle !== 'kind') return (i === steller(a) ? [['familienstand', 'familie', 'Familienstand'], ['familienstandSeit', 'familie', 'Familienstand seit']] : []).concat([['frueher', 'kizPerson', 'Früherer Nachname'], ['frueherName', 'kizPerson', 'Früherer Nachname'], ['ausbildung', 'kizPerson', 'Ausbildung oder Studium'], ['stationaer', 'kizPerson', 'Stationäre Einrichtung'], ['auslandGeld', 'kizPerson', 'Geld aus dem Ausland statt Kindergeld']], geld);
    return [['status', 'kizKinder', 'Kinderzuschlag']].concat(!hier ? [] : [['zuMir', 'kizKinder', 'Verwandt mit dir']].concat(partner(a) ? [['zuPartner', 'kizKinder', 'Verwandt mit ' + pName(a)]] : [], s === 'beantragen' ? (partner(a) ? [['kgAn', 'kizKinder', 'Kindergeld bekommt']] : []).concat([['staendig', 'kizKinder', 'Lebt immer hier']], o.staendig === 'nein' ? [['abwesend', 'kizKinder', 'Wo in der übrigen Zeit']] : []) : s === 'zeitweise' ? [['anwesend', 'kizKinder', 'Zeitweise hier']] : [],
      [['lage', 'kizKind', 'Lage']], bedarf, M.verh(p, 'zuMir') === 'leiblich' && M.verh(p, 'zuPartner') === 'leiblich' && partner(a) ? [] : [['elternteil', 'kizKind', 'Anderer leiblicher Elternteil']], geld, (o.ein || []).indexOf('unterhalt') >= 0 && o.wenigGrenze ? [['wenigUnterhalt', 'kizEinnahmen', 'Unterhalt unter ' + o.wenigGrenze + ' Euro']] : []));
  }
  function haushaltListe(a) { var h = kz(a); return [['laeuft', 'kizStart', 'Bekommt schon Kinderzuschlag'], ['vermoegen', 'kizVermoegen', 'Erhebliches Vermögen'], ['mehrbedarf', 'kizMehrbedarf', 'Mehrbedarf der Erwachsenen']].concat(h.mehrbedarf === 'ja' ? [['schwanger', 'kizMehrbedarf', 'Schwangerschaft']].concat(h.schwanger === 'ja' ? [['entbindung', 'kizMehrbedarf', 'Voraussichtliche Geburt']] : []) : [], [['wohnen', 'wohnen', 'Wohnen'], ['warmwasser', 'heizung', 'Warmes Wasser']], a.wohnen === 'eigentum' ? [['kurzDa', 'kizWohnen', 'Seit diesem oder letztem Jahr hier'], ['einzug', 'kizWohnen', 'Eingezogen am']] : [], /^(miete|eigentum)$/.test(a.wohnen) ? [['belege', 'kizWohnen', 'Nachweise zur Wohnung']] : []); }
  // Gemeinsame Kürzel (src/fragen/gemeinsam.js) hier nur zum Anzeigen
  var FREMD = { familienstand: { ledig: 'ledig', verheiratet: 'verheiratet', eingetragen: 'eingetragene Lebenspartnerschaft', getrennt: 'getrennt lebend', geschieden: 'geschieden', verwitwet: 'verwitwet', aufgehoben: 'Lebenspartnerschaft aufgehoben' }, wohnen: { miete: 'zur Miete', eigentum: 'eigenes Haus oder eigene Wohnung', keine: 'keine Kosten' }, warmwasser: { zentral: 'über die Heizung im Haus', dezentral: 'Gerät in der Wohnung' } };
  function antwort(k, id) {
    if (FREMD[id]) return FREMD[id][(k.p || k.a)[id]] || ''; if (/^(abwesend|anwesend)$/.test(id)) return txt(kz(k.p)[id]); var q = fragen[id], roh = (k.p || k.a).kiz || {}, v = /^(ein|aus|belege|wenigUnterhalt|frueher)$/.test(id) ? roh[id] : q.lies(k), w = typeof q.wahl === 'function' ? q.wahl(k) : q.wahl;
    if (v === undefined || v === null || v === '') return ''; if (v === 'weiss') return 'weiß ich nicht'; if (q.art === 'jn') return v; if (q.art === 'datum') return A().datum(v) || txt(v); if (!w) return txt(v);
    return [].concat(v).map(function (x) { return ((w.filter(function (y) { return y[0] === x; })[0]) || [])[1] || ''; }).filter(Boolean).join(', ');
  }
  function alles(k, tun) {
    haushaltListe(k.a).forEach(function (z) { tun(z, null, { a: k.a, tag: k.tag, p: null, i: null, x: { id: z[0] } }); });
    (k.a.personen || []).forEach(function (p, i) { liste(k.a, i).forEach(function (z) { tun(z, i, { a: k.a, tag: k.tag, p: p, i: i, x: { id: z[0], person: i } }); }); });
  }
  // Was sich unter „Etwas ändern“ anbietet: nur schon Beantwortetes
  function wechselnd(k) { var aus = []; alles(k, function (z, i, kk) { if (antwort(kk, z[0])) aus.push(i == null ? { id: z[0], seite: z[1] } : { id: z[0], seite: z[1], person: i }); }); return aus; }
  // Beim ersten Mal (noch nie bestätigt) gibt es nichts zu zeigen → der Bildschirm bestätigt still
  function zeigt(k) {
    if (!kz(k.a).stand) return []; var aus = [], st = steller(k.a), l = k.a.personen || [];
    if (st) aus.push(['Den Antrag stellt', pName(k.a)]);
    l.forEach(function (p, i) { var n = i ? txt(p.vor) || 'Weitere Person' : 'Du', d = [[txt(p.vor) + ' ' + txt(p.nach), 'Name'], [A().datum(p.geb), 'Geburtsdatum'], [txt(p.staat), 'Staatsangehörigkeit'], [i === st ? txt(p.tel) : '', 'Telefon'], [i ? '' : modul().anschrift(p), 'Anschrift']]; d.forEach(function (y) { if (txt(y[0])) aus.push([n + ': ' + y[1], txt(y[0])]); }); });
    alles(k, function (z, i, kk) { var t = antwort(kk, z[0]); if (t) aus.push([(i == null ? '' : (i ? txt(kk.p.vor) || 'Weitere Person' : 'Du') + ': ') + z[2], t]); }); return aus;
  }

  // Anlagen KiZ 5c (Unterhalt) und KiZ 6 (Vermögen): src/kiz-weitere-fragen.js
  var WF = (typeof KizWeitereFragen !== 'undefined' ? KizWeitereFragen : node ? require('../kiz-weitere-fragen.js') : null).teil({ modul: modul, name: name, txt: txt, partner: partner, alter: function (g, tag) { return A().alter(g, tag); } });
  Object.assign(fragen, WF.fragen);

  // Alte Antwort als Satz im Grund: nichts wird vorbelegt, aber man sieht, was man zuletzt gesagt hat
  function frueherText(k, id) { var o = kz(k.p || k.a), alt = o.alt || {}, a = k.a, kk = k, t; if (alt[id] !== undefined) { a = JSON.parse(JSON.stringify(k.a)); kk = { a: a, tag: k.tag, i: k.i, p: k.p ? a.personen[k.i] : null, x: k.x }; ((kk.p || a).kiz = (kk.p || a).kiz || {})[id] = alt[id]; } t = antwort(kk, id); return t ? ' Deine letzte Antwort: ' + t + '.' : ''; }

  // Texte „von Hand“: Stellt die zweite Person den Antrag, ist im Vordruck sie gemeint; {n} = ihr Name
  function von(ohne, mit) { return function (rest, k) { return k && k.a && steller(k.a) ? mit.replace(/\{n\}/g, pName(k.a)) : ohne; }; }
  var FELD = { kopf: 'dein Name', name: 'Name', frueher: 'früherer Nachname', anschrift: 'Anschrift', staat: 'Staatsangehörigkeit', tel: 'Telefonnummer', inhaber: 'Name zum Konto', p_name: 'Name der Partnerin oder des Partners', p_staat: 'Staatsangehörigkeit der Partnerin oder des Partners', ferienZeit: 'Zeitraum des Ferienjobs', km: 'Kilometer zur Arbeit', i_km: 'Kilometer zur Arbeit', p_km: 'Kilometer zur Arbeit' }; Object.assign(FELD, WF.feld);
  function feldName(r) { return FELD[r] || (/^r\dname$/.test(r) ? 'Punkt 2: Name' : /^s\dwas$/.test(r) ? 'Punkt 3: sonstiges Vermögen' : '') || (/^k\dname$/.test(r) ? 'Name eines Kindes' : /^a\d/.test(r) ? 'Punkt 5: Kind, das nicht ständig bei dir ist' : /^z\d/.test(r) ? 'Punkt 6: Kind, das zeitweise bei dir ist' : /^w\d/.test(r) ? 'Punkt 7: weitere Person im Haushalt' : 'eine Angabe'); }

  function wert(k) { return txt((k || {}).wert) ? ' (' + txt(k.wert) + ')' : ''; } // k.wert setzt der Bildschirm ein, wenn er ihn kennt

  // Lange Auswahllisten: Das zeigt der Bildschirm zuerst, der Rest steht hinter „Weitere anzeigen“
  fragen.ein.oft = ['lohn', 'selbst', 'alg', 'grundsicherung', 'elterngeld', 'unterhalt']; fragen.aus.oft = ['bahn', 'kfz', 'kfzVersicherung', 'altersvorsorge', 'betreuung', 'unterhalt'];
  return {
    antrag: 'kinderzuschlag', name: 'Kinderzuschlag', kurz: 'Geld zusätzlich zum Kindergeld, wenn dein Einkommen für die ganze Familie nicht reicht.', modul: modul, laender: null,
    seiten: {
      kizStart: { titel: 'Zum Antrag', hilfe: '' }, kizPerson: { titel: 'Weitere Angaben', hilfe: '' },
      kizKinder: { titel: 'Zu diesem Kind', hilfe: '' }, kizAndere: { titel: 'Wer wohnt noch bei dir?', hilfe: '' }, kizKind: { titel: 'Lage des Kindes', hilfe: '' }, kizEinnahmen: { titel: 'Einnahmen', hilfe: 'Es geht nur um die Art. Die Beträge stehen in den Nachweisen.' }, kizAusgaben: { titel: 'Ausgaben', hilfe: 'Es geht nur um die Art. Die Beträge stehen in den Nachweisen.' },
      kizWohnen: { titel: 'Nachweise zur Wohnung', hilfe: '' }, kizVermoegen: { titel: 'Vermögen', hilfe: '' }, kizMehrbedarf: { titel: 'Mehrbedarf', hilfe: '' }, kizVermoegenMehr: WF.seiten.kizVermoegenMehr, kizUnterhalt: WF.seiten.kizUnterhalt
    },
    fragen: fragen,
    ende: { kgAn: '' }, // kein Ende: Bekommt die andere Person das Kindergeld, stellt sie den Antrag (Frage kgAn ohne Person)
    hand: Object.assign({}, WF.hand, { keinWohnsitz: 'Du hast zurzeit keine feste Wohnung. Kläre mit der Stelle, wie sie dich erreicht.',
      unterschrift: von('Datum und Unterschrift', 'Datum und Unterschrift von {n}'), unterschriftPartner: von('Unterschrift der Partnerin oder des Partners', 'Deine Unterschrift als zweite Person'), datum: 'Datum des Antrags', kindergeldnummer: von('Deine Kindergeldnummer (steht im Kindergeldbescheid und auf dem Kontoauszug)', 'Kindergeldnummer von {n} (steht im Kindergeldbescheid und auf dem Kontoauszug)'), kindergeldnummerPartner: von('Kindergeldnummer der Partnerin oder des Partners', 'Deine Kindergeldnummer'),
      titel: 'Akademischer Titel, zum Beispiel Dr. (nur wenn vorhanden)', geschlecht: von('Geschlecht', 'Geschlecht von {n}'), telefon: 'Telefonnummer für Rückfragen', telefonSteller: von('Telefonnummer für Rückfragen', 'Telefonnummer von {n} für Rückfragen'), bic: 'BIC der Bank', konto: von('Kontoverbindung: am besten das Konto, auf das auch das Kindergeld kommt', 'Kontoverbindung von {n}: am besten das Konto, auf das auch das Kindergeld kommt'), kontoPartner: 'Konto der zweiten Person. Nur nötig, wenn die Familienkasse nicht das Konto vom Kindergeld nehmen soll',
      familienstandSeit: 'Beim Familienstand das Datum bei „seit“', kurzantrag: 'Hat sich in den letzten 6 Monaten bei Familie und Einkommen nichts Wesentliches geändert? Dann reicht möglicherweise der kürzere „Kurzantrag“ der Familienkasse. SoLo füllt ihn unter „Antrag ausfüllen“ aus',
      mehrKinder: 'Mehr als sechs Kinder: Schreibe sie auf ein Extrablatt (Punkt 4)', mehrAbwesend: 'Mehr als drei Kinder, die nicht ständig bei dir sind: Schreibe sie auf ein Extrablatt (Punkt 5)', mehrZeitweise: 'Mehr als drei Kinder, die zeitweise bei dir sind: Schreibe sie auf ein Extrablatt (Punkt 6)', mehrPersonen: 'Mehr als vier weitere Personen im Haushalt: Schreibe sie auf ein Extrablatt (Punkt 7)',
      kindAnders: 'Bei einem Kind passt keine der Möglichkeiten. Trage dieses Kind selbst ein. Lebt es zeitweise in deinem Haushalt und ist unter 25, kann auch eine „Anlage Kind“ nötig sein', anderePerson: 'In der Wohnung leben noch Personen, die hier nicht erfasst sind: Trage sie unter Punkt 7 ein',
      'aufenthaltstitel:nichtEU': 'Nur ohne Staatsangehörigkeit eines EU- oder EWR-Staates oder der Schweiz: Aufenthaltstitel als Kopie beilegen (nicht nötig, wenn die Familienkasse ihn schon hat)', 'zu:wohnen': 'Punkt 2: Angaben zur Wohnung. Frage bei der Familienkasse, welche Nachweise sie braucht',
      'anlage:selbst': 'Zusätzlich die „Anlage zum Einkommen aus selbständiger Tätigkeit“ ausfüllen', 'anlage:kiz7': 'Nur bei teurer Ernährung wegen einer Krankheit: Vordruck KiZ 7 mit ärztlicher Bescheinigung', 'anlage:unterhalt': 'Zusätzlich die „Anlage zu Unterhalt und Unterhaltsvorschuss“ ausfüllen',
      'nachweis:mehrbedarf': 'Nachweis über den Mehrbedarf beilegen, zum Beispiel Mutterpass oder Schwerbehindertenausweis. Nur alleinerziehend: kein Nachweis nötig', 'nachweis:person': 'Nachweis über Ausbildung, stationäre Einrichtung oder das Geld aus dem Ausland beilegen', 'nachweis:lohn': 'Lohn- oder Gehaltsabrechnungen der 6 Monate besorgen und das Kästchen dazu selbst ankreuzen. Fehlendes kannst du nachreichen', auslandKlaeren: 'Du wohnst im Ausland: Bitte bei der Familienkasse klären, ob Kinderzuschlag möglich ist', 'nachweis:lage': 'Nachweis über Schule, Studium, Wohnheim oder stationäre Einrichtung des Kindes beilegen',
      verwandtschaft: 'Punkt 1 der Anlage Kind: Der Vordruck hat nur Kästchen für leibliche Kinder und Stiefkinder. Schreibe das Verhältnis dazu, zum Beispiel Adoptivkind', 'pruefen:unterhalt': 'Frage bei der Familienkasse, ob du die „Anlage zu Unterhalt und Unterhaltsvorschuss“ brauchst',
      'zuLang:': function (rest, k) { return 'Zu lang für das Feld, bitte klein von Hand eintragen: ' + feldName(rest) + wert(k); }, 'feld:': function (rest, k) { return 'Bitte selbst eintragen: ' + feldName(rest) + wert(k); }
    }),
    gruende: {
      hinweis: 'Für Pflegekinder und Enkelkinder gibt es in der Regel keinen Kinderzuschlag. Frag die Familienkasse, bevor du den Antrag stellst. Du kannst hier trotzdem weitermachen.', // § 6a Abs. 1 BKGG nennt nur Haushalt, Alter, unverheiratet und Kindergeld: kein harter Abbruch (Rechtsprüfung 25.12.2026)
      veraltet: function (k) { var id = (k.x || {}).id; return id === 'stand' ? 'Der Antrag fragt nach deiner Lage jetzt. Deine Antworten sind aus einem früheren Monat.' : /^(uh|vm)/.test(id) ? 'Deine Antwort ist aus einem früheren Monat. Bitte antworte noch einmal.' : id === 'belege' ? 'Deine Antwort ist aus einem früheren Monat. Schau kurz, ob sie noch stimmt.' : id === 'wenigUnterhalt' ? 'Der Betrag im Vordruck hat sich geändert, zum Beispiel durch das Alter. Deine letzte Antwort galt für ' + (kz(k.p).wenigGrenze || 'einen anderen Betrag') + (kz(k.p).wenigGrenze ? ' Euro.' : '.') : 'Es zählen jetzt andere 6 Monate.' + frueherText(k, id); },
      vergangen: 'Dieser Termin ist mehr als 3 Wochen vorbei. Ist das Baby da, ändere die Antwort zur Schwangerschaft und trage das Kind ein.',
      widerspruch: function (k) {
        var id = (k.x || {}).id, p = k.p;
        if (WF.gruende[id]) return WF.gruende[id];
        if (id === 'personGewechselt') return 'Auf dieser Karte steht jetzt ein anderer Vorname. Sag uns kurz, was stimmt. Bis dahin füllen wir nichts aus.';
        if (id === 'status' && !p) return 'Bisher steht bei keinem Kind, dass du Kinderzuschlag beantragen möchtest. Ohne Kind gibt es keinen Antrag.';
        if (id === 'status') return A().alter(p.geb, k.tag) >= 25 ? 'Ab 25 gibt es für ein Kind keinen Kinderzuschlag mehr.' : /^(verheiratet|eingetragen|getrennt)$/.test(p.familienstand) || (kz(p).lage || []).indexOf('verheiratet') >= 0 ? 'Für ein verheiratetes Kind gibt es keinen Kinderzuschlag.' : 'Für ein verheiratetes Kind gibt es keinen Kinderzuschlag.';
        if (id === 'kgAn') return 'Den Antrag muss die Person stellen, die das Kindergeld bekommt. Bisher steht hier: ' + (steller(k.a) ? 'Du bekommst' : pName(k.a) + ' bekommt') + ' es für alle Kinder.';
        if (id === 'elternteil') return 'Du hast niemanden im Haushalt eingetragen, der dieser Elternteil sein kann. Prüfe die Antwort oder trage die Person im Haushalt ein.';
        if (id === 'einzug') return 'Dieser Tag passt nicht: Er liegt in der Zukunft.';
        return 'Du hast „nichts davon“ und zugleich etwas anderes ausgewählt. Bitte wähle noch einmal.';
      }
    },
    lauf: function (a) { A().kennungen(a); modul().aufraeumen(a); } // neue Partnerin, neuer Partner, anderes Kind auf derselben Karte, Umzug: alte Antworten weg
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenKinderzuschlag;
