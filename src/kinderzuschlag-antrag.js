// Kinderzuschlag aus der Haushaltsakte: Antrag KiZ 1, Anlage Antragsteller/Partner (AnA) und je Kind eine Anlage Kind (AnK), bundesweit. Auftrag David 25.12.2026.
// Fragen und Wortlaut am 25.12.2026 aus den amtlichen PDFs gelesen (arbeitsagentur.de: kiz1-antrag_ba036540, kiz1-ana_ba034980, kiz1-ank_ba035005, Hinweise ba036545).
// Füllen: WohngeldAntrag.fuellen (pdf.js) mit FASSUNGEN. Grundsätze wie src/akte.js: nie raten, offene Frage nie „nein“, nie Unterschrift, Datum oder Einwilligung.
// Einnahmen und Ausgaben meinen die letzten 6 Monate vor dem Antrag; die Akte fragt nach heute → eigene Fragen.
// STAND: Einnahmen, Ausgaben und Belege gelten nur im Kalendermonat ihrer Bestätigung (bestaetige()); danach verschiebt sich der 6-Monats-Zeitraum → grund 'veraltet', nichts eintragen.
//   Für die übrigen veränderlichen Angaben (WECHSELND) gibt es einen gemeinsamen Stand a.kiz.stand: „Sind deine Angaben noch aktuell?“ → id 'stand', Seite kizStart.
// TEXT zu 'kindAnders': „Trage dieses Kind selbst ein. Lebt es zeitweise in deinem Haushalt und ist unter 25, kann auch eine Anlage Kind nötig sein.“ (Hinweise, Allgemeines)
// FRAGETEXT Einnahmen/Ausgaben: ohne laufenden Kinderzuschlag (laeuft: nein) „in den letzten 6 Monaten vor dem Antragsmonat“; mit laufendem (laeuft: ja) „in den 6 Monaten vor dem neuen
//   Bewilligungszeitraum“ (Hinweise, „nächster Antrag“). Dann kommt auch der Kurzantrag in Betracht, wenn sich nichts Wesentliches geändert hat → vonHand 'kurzantrag'.
// FRAGETEXT anwesend: 13 bis 17 Tage im Monat genügt pauschal; bei 1 bis 12 Tagen verlangt der Vordruck die genaue Zahl der Tage (Punkt 6).
// Haushalt a.kiz: stand, laeuft: ja | nein (bekommt schon Kinderzuschlag), belegeStand, belege: [Kürzel aus BELEGE] | ['Keine'], kurzDa: ja | nein (Eigentum: dieses oder letztes Jahr eingezogen), einzug, vermoegen, mehrbedarf, schwanger, entbindung
// Person p.kiz:
//   Erwachsene: ausbildung, stationaer, auslandGeld: ja | nein; frueher: ja | nein, frueherName (abweichender Geburtsname; bei mir auch Name aus früherer Ehe)
//   Kind: status: beantragen | wohnt (ständig hier, ohne Kinderzuschlag) | zeitweise (nicht ständig hier, kein Kindergeld für mich/Partner) | anders (z. B. zeitweise hier mit Kindergeld: von Hand) | nein (kein gemeinsamer Haushalt)
//     kgAn: ich | partner (wer bekommt das Kindergeld), zuMir, zuPartner: Kürzel aus VERH, staendig: ja | nein, abwesend, anwesend (Grund und Dauer), lage: [Kürzel aus LAGE] | ['Keine'],
//     mehrbedarf, schwanger, entbindung, elternteil: hier | woanders | verstorben, wenigUnterhalt: ja | nein (weniger als unterhaltGrenze), ferienjob: ja | nein, ferienZeit
//   andere Person: status: wohnt | nein (kein gemeinsamer Haushalt), verhMir, verhPartner (Text)
//   steller (Haushalt): Kennung der Partnerin oder des Partners, wenn diese Person den Antrag stellt (sie bekommt das ganze Kindergeld) → sicht(): dieselbe Familie mit vertauschten Rollen; die Akte bleibt, wie sie ist
//   alle: einStand, ausStand (jjjj-mm-tt), ein, aus: [Kürzel aus EIN/AUS] | ['Keine'], lohnNachweis: abrechnung | bescheinigung, selbstNachweis: ja | nein, km, tage
var KinderzuschlagAntrag = (function () {
  'use strict';
  /* global Akte, Gehoert, Gleich, KizWeitere, PersonenStand */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; };
  var GL = function () { return typeof Gleich !== 'undefined' ? Gleich : node ? require('./gleich.js') : null; };
  var WV = function () { return typeof KizWeitere !== 'undefined' ? KizWeitere : node ? require('./kiz-weitere.js') : null; }; // Anlagen KiZ 5c und KiZ 6
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; };
  var VERH = { leiblich: 'Kind', adoptiv: 'Adoptivkind', stief: 'Stiefkind', pflege: 'Pflegekind', enkel: 'Enkelkind', geschwister: 'Bruder/Schwester', keins: 'nicht verwandt' };
  var STATUS = ['beantragen', 'wohnt', 'zeitweise', 'anders', 'nein'], IM = /^(beantragen|wohnt|zeitweise)$/, MAX = { beantragen: 6, abwesend: 3, zeitweise: 3, wohnt: 4 };
  // Kürzel → gilt für: E Erwachsene, K Kind
  var EIN = { lohn: 'EK', selbst: 'EK', dienst: 'EK', grundsicherung: 'EK', alg: 'EK', krankengeld: 'EK', rente: 'EK', elterngeld: 'E', bafoeg: 'EK', staatlich: 'EK', unterhalt: 'EK', vorschuss: 'K', vermietung: 'E', sonstige: 'EK' };
  var AUS = { bahn: 'EK', kfz: 'EK', doppelt: 'EK', verpflegung: 'EK', sonstige: 'EK', kfzVersicherung: 'EK', altersvorsorge: 'EK', kasse: 'EK', unterhalt: 'EK', betreuung: 'E' };
  var LAGE = { verheiratet: 'K', eigenesKind: 'K', zusammen: 'K', berufsschule: 'K', wohnheim: 'K', stationaer: 'K' };
  var BELEGE = { miete: ['mietvertrag', 'kontoauszug', 'heizkosten', 'nebenkosten', 'wohngeld', 'mietzuschuss'], eigentum: ['schuldzinsen', 'grundsteuer', 'heizkosten', 'nebenkosten', 'wohngeld'] };

  var kz = function (p) { return (p || {}).kiz || {}; }, ichVon = function (a) { return (a.personen || [])[0] || {}; };
  function rolle(a, r) { return (a.personen || []).map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return x.i && x.p.rolle === r; }); }
  function kinder(a) { return rolle(a, 'kind'); }
  function partner(a) { return (rolle(a, 'partner')[0] || {}).p || null; }
  function mit(a, s) { return kinder(a).filter(function (x) { return kz(x.p).status === s; }); }
  function hier(a) { return mit(a, 'wohnt').concat(rolle(a, 'andere').filter(function (x) { return kz(x.p).status === 'wohnt'; })); } // Punkt 7
  function erwachsene(a) { return [{ p: ichVon(a), i: 0 }].concat(rolle(a, 'partner').slice(0, 1)); }
  // Kindschaftsverhältnis: eigene Antwort, sonst die wörtlich gleiche Frage aus dem Kindergeldantrag (Punkt 2: leibliches Kind, Stiefkind …)
  // Bruder oder Schwester gilt für alle Anträge: p.beziehung 'geschwister' mit p.geschwisterArt 'geschwister' (neben „Pflegekind“ im Kindergeldantrag möglich)
  function verh(p, feld) { var v = kz(p)[feld] || (feld === 'zuMir' && p.beziehung === 'geschwister' && p.geschwisterArt === 'geschwister' ? 'geschwister' : (p.kg || {})[feld]); return Object.prototype.hasOwnProperty.call(VERH, v) ? v : ''; }
  // Auswahl mit „Keine“: null = offen oder widersprüchlich (Keine und anderes zugleich), sonst Liste in fester Reihenfolge
  function auswahl(v, erlaubt) { var l = Array.isArray(v) ? v : [], g = erlaubt.filter(function (x) { return l.indexOf(x) >= 0; }), k = l.indexOf('Keine') >= 0; return { l: g.length && k ? null : g.length ? g : k ? [] : null, streit: !!g.length && k }; }
  function erlaubt(L, wer) { return Object.keys(L).filter(function (k) { return L[k].indexOf(wer) >= 0; }); }
  // Bestätigt im Kalendermonat des Stichtags? Ohne Stand oder Stichtag: nein
  function frisch(stand, tag) { var s = String(stand || ''), t = String(tag || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) && /^\d{4}-\d{2}-\d{2}$/.test(t) && s <= t && s.slice(0, 7) === t.slice(0, 7); }
  var STAND = { ein: 1, aus: 1, belege: 1 };
  // Auswahl, die eingetragen werden darf; alles, was daran hängt (Lohnnachweis, km, Ferienjob, Unterhalt), fragt über hat() mit
  function gueltig(o, feld, liste, tag) { var w = auswahl(o[feld], liste); if (w.l && STAND[feld] && !frisch(o[feld + 'Stand'], tag)) return { l: null, alt: true }; return w; }
  // Für die Oberfläche beim „Weiter“ der Seite: feld 'ein' | 'aus' (person), 'belege' oder 'stand' (ohne person)
  function bestaetige(a, feld, tag, person) { if (feld === 'stand') { (a.kiz = a.kiz || {}).stand = tag; return; } if (!STAND[feld]) return; var h = feld === 'belege' ? a : (a.personen || [])[person]; if (h) {
      // Neuer Monat: Einzelheiten gehören zu den alten 6 Monaten → neu fragen, alter Wert bleibt in alt zum Anzeigen
      var o = h.kiz = h.kiz || {}; if (o[feld + 'Stand'] && !frisch(o[feld + 'Stand'], tag)) (EINZELN[feld] || []).forEach(function (k) { if (o[k] !== undefined) { (o.alt = o.alt || {})[k] = o[k]; delete o[k]; } }); o[feld + 'Stand'] = tag; } }
  var EINZELN = { ein: ['lohnNachweis', 'selbstNachweis', 'ferienjob', 'ferienZeit'], aus: ['km', 'tage'] };
  // Angaben, die sich bis zum Folgeantrag ändern können. elternteil gehört dazu, weil daran die Aussage „kein Unterhalt“ hängt
  var WECHSELND = { haushalt: ['laeuft', 'kurzDa', 'einzug', 'vermoegen', 'mehrbedarf', 'schwanger', 'entbindung'], person: ['ausbildung', 'stationaer', 'auslandGeld', 'lage', 'mehrbedarf', 'schwanger', 'entbindung', 'elternteil', 'wenigUnterhalt', 'staendig', 'abwesend', 'anwesend'] };
  // Kopie ohne diese Angaben, solange der gemeinsame Stand nicht aus diesem Kalendermonat ist: Was nicht da ist, kann nirgends eingetragen werden
  function aktuell(a, tag) {
    if (frisch((a.kiz || {}).stand, tag)) return a; var b = JSON.parse(JSON.stringify(a)), weg = function (o, l) { if (o) l.forEach(function (k) { delete o[k]; }); };
    weg(b.kiz, WECHSELND.haushalt); (b.personen || []).forEach(function (p) { weg(p.kiz, WECHSELND.person); }); return b;
  }
  var hat = function (p, feld, L, wer, k, tag) { return (gueltig(kz(p), feld, erlaubt(L, wer), tag).l || []).indexOf(k) >= 0; };
  function termin(v, tag) { var d = A().datum(v); return d && tag && Date.parse(d.split('.').reverse().join('-')) >= Date.parse(tag) - 21 * 864e5 ? d : ''; } // Entbindung: heute oder später; bis 3 Wochen über dem Termin ist normal
  function km(v) { var t = txt(v).replace(/\s*km$/i, ''); return /^\d{1,3}(,\d)?$/.test(t) && parseFloat(t.replace(',', '.')) > 0 ? t : ''; }
  function tage(v) { return /^[1-7]$/.test(txt(v)) ? txt(v) : ''; }
  function eingezogen(h, tag) { return h.kurzDa === 'ja' && A().datumLage(h.einzug, 'vor', tag) && !einzug(h.einzug, tag) ? 'nein' : jn(h.kurzDa); } // mit der Zeit wird aus „erst kurz da“ von selbst „länger da“
  function einzug(v, tag) { var d = A().datumLage(v, 'vor', tag); return d && (!tag || +d.slice(6) >= +tag.slice(0, 4) - 1) ? d : ''; }
  // Anlage Kind Punkt 3 (Stand Juli 2026): Unterhalt unter diesem Betrag → „Anlage zu Unterhalt und Unterhaltsvorschuss“; ab 18 nennt der Vordruck keinen Betrag
  function unterhaltGrenze(p, tag) { var x = A().alter(p.geb, tag); return x === null || x > 17 ? 0 : x < 6 ? 227 : x < 12 ? 299 : 394; }
  // Antwort „weniger als X“ gilt nur für genau diesen Betrag (Geburtstag, neuer Vordruck)
  function wenig(p, tag) { var o = kz(p); return +o.wenigGrenze === unterhaltGrenze(p, tag) ? jn(o.wenigUnterhalt) : ''; }
  // Früherer Name: Beim Antragsteller zählt auch der Name aus früherer Ehe (frueherAls 'steller'), bei der zweiten Person nur der Geburtsname ('zweite'). Nach einem Rollenwechsel gilt nur, was weiter stimmt
  function frueherGilt(o, i) { var als = o.frueherAls || (i ? 'zweite' : 'steller'), jetzt = i ? 'zweite' : 'steller'; return als === jetzt || o.frueher === (als === 'steller' ? 'nein' : 'ja') ? jn(o.frueher) : ''; }
  // Lebt der andere leibliche Elternteil im Haushalt? Folgt nur, wenn das Kind zu beiden leiblich ist
  function elternteil(a, p) { if (partner(a) && verh(p, 'zuMir') === 'leiblich' && verh(p, 'zuPartner') === 'leiblich') return 'hier'; var v = kz(p).elternteil; return ['hier', 'woanders', 'verstorben'].indexOf(v) >= 0 ? v : ''; }
  // „lebt hier“, aber niemand Erfasstes kann es sein. Der Partner zählt nur, wenn das Kind zu beiden leiblich oder adoptiert ist; sonst eine andere Person im Haushalt
  // oder ein Kind, das mindestens 14 Jahre älter ist (Großmutter mit Tochter und Enkelkind). Offener Status oder fehlendes Geburtsdatum: wird ohnehin gefragt → kein Widerspruch
  function elternteilFehlt(a, p) {
    var eigen = /^(leiblich|adoptiv)$/, iso = function (y, plus) { var g = A().datum(y.geb); if (!g) return ''; g = g.split('.'); return (+g[2] + plus) + '-' + g[1] + '-' + g[0]; };
    if (elternteil(a, p) !== 'hier' || (partner(a) && eigen.test(verh(p, 'zuMir')) && eigen.test(verh(p, 'zuPartner')))) return false;
    if (rolle(a, 'andere').some(function (x) { return kz(x.p).status !== 'nein'; })) return false;
    return !kinder(a).some(function (x) { var s = kz(x.p).status; return x.p !== p && (IM.test(s) || STATUS.indexOf(s) < 0) && (!iso(x.p, 0) || !iso(p, 0) || iso(x.p, 14) <= iso(p, 0)); });
  }
  function wenigFrage(a, p, tag) { return elternteil(a, p) === 'woanders' && hat(p, 'ein', EIN, 'K', 'unterhalt', tag) && !hat(p, 'ein', EIN, 'K', 'vorschuss', tag) && unterhaltGrenze(p, tag) > 0; }
  // Anlage Kind: jedes Kind unter 25, das hier lebt, auch zeitweise und auch ohne Kindergeld (Hinweise, Allgemeines und zu 4)
  function anlagen(a, tag) { return kinder(a).filter(function (x) { var n = A().alter(x.p.geb, tag); return IM.test(kz(x.p).status) && (n === null || n < 25); }); }

  // ---------- Zu wem und zu welcher Wohnung gehören die Antworten? ----------
  // Neue Partnerin, neuer Partner, anderes Kind auf derselben Karte: was an der alten Person hängt, neu fragen. War sie die stellende Person, stelle wieder ich den Antrag
  var BEREICHE = function () { return [PS().FAMILIE, { bereich: 'kiz', weg: function (a, w) {
    var h = a.kiz || {}, l = a.personen || [], neu = function (id) { return w.karten.indexOf(id) >= 0; }, ich = neu((l[0] || {}).id); l.forEach(function (p) { if (neu(p.id)) delete p.kiz; });
    if (h.vm && l.some(function (p) { return p.rolle !== 'andere' && neu(p.id); })) { delete h.vm.fuer; [h.vm, h.vm.alt || {}].forEach(function (v) { ['bargeld', 'renteWer'].forEach(function (k) { if (Array.isArray(v[k])) v[k] = v[k].filter(function (z) { return z && !neu(z.wem); }); }); }); } // Zeilen des alten Menschen weg, auch als Vorschlag; der Rest wird neu bestätigt
    if (l.some(function (p) { return p.rolle !== 'andere' && neu(p.id); })) delete h.vermoegen; if (ich) l.forEach(function (p) { if (p.kiz) { delete p.kiz.wenigUnterhalt; delete p.kiz.wenigGrenze; } }); // zahlt der andere Elternteil genug? Der andere kann jetzt die alte Person sein
    if (!w.partner && !ich) return; // andere Person stellt den Antrag: Was an ihr hängt, neu fragen
    delete h.steller; if (ich) delete h.laeuft; ['vermoegen', 'vm', 'mehrbedarf', 'schwanger', 'entbindung'].forEach(function (k) { delete h[k]; }); l.forEach(function (p) { var o = p.kiz; if (!o) return; delete o.uh; delete o.kgAn; if (w.partner) delete o.verhPartner; if (o.elternteil === 'hier') delete o.elternteil; });
  } }]; };
  // Umzug: Einzug, Nachweise (Miete, Neben- und Heizkosten) und Warmwasser gelten für die Wohnung, für die sie angegeben wurden (kiz.wohnFuer = Anschrift, gemerkt in aufraeumen()). Weicht sie ab:
  // nichts davon im Vordruck und fehlende 'umgezogen' → wohnungNeu(a, true) = andere Wohnung, alles neu; false = nur anders geschrieben. Andere Schreibweise allein ist kein Umzug (src/gleich.js)
  var WOHNUNG = ['kurzDa', 'einzug', 'belege', 'belegeStand'];
  function umzug(a) { var h = a.kiz || {}, o = PS().anschrift(ichVon(a)); return !!h.wohnFuer && !!o && !GL().anschrift(h.wohnFuer, o) && (!!a.warmwasser || WOHNUNG.some(function (k) { return h[k] !== undefined; })); }
  function wohnungLeer(a) { WOHNUNG.forEach(function (k) { delete a.kiz[k]; }); delete a.warmwasser; return a; }
  function wohnungNeu(a, andere) { var h = a.kiz = a.kiz || {}; if (andere) { wohnungLeer(a); delete a.wohnen; } h.wohnFuer = PS().anschrift(ichVon(a)); }
  // „Habt ihr viel Vermögen?“ meint alle, die mitzählen (ohne „andere“): Kommt oder geht jemand, neu fragen
  var GE = function () { return typeof Gehoert !== 'undefined' ? Gehoert : require('./gehoert.js'); };
  function leute(a) { return { id: '', o: a.kiz, fest: [(a.personen || []).filter(function (p) { return p.rolle !== 'andere'; }).map(function (p) { return p.id || '?'; }).join()], text: [], felder: ['vermoegen'] }; }
  function aufraeumen(a) { PS().aufraeumen(a, BEREICHE()); GE().nachfuehren(leute(a)); var o = PS().anschrift(ichVon(a)); if (o && !umzug(a)) (a.kiz = a.kiz || {}).wohnFuer = o; return a; }
  function passend(a, nurSicher) { a = PS().passend(a, BEREICHE(), nurSicher); if (GE().gewechselt(leute(a)).length) { a = PS().kopie(a); delete a.kiz.vermoegen; } if (!umzug(a)) return a; a = wohnungLeer(PS().kopie(a)); a.kiz.umzugOffen = true; return a; }

  // ---------- Die zweite Person stellt den Antrag: Kopie der Akte mit vertauschten Rollen, alle Funktionen laufen darauf unverändert ----------
  function steller(a) { var id = (a.kiz || {}).steller, x = rolle(a, 'partner')[0]; return id && x && x.p.id === id ? x.i : 0; } // 0 = ich; Person nicht mehr im Haushalt → ich
  function tausche(o, x, y) { if (!o) return; var v = o[x], w = o[y]; delete o[x]; delete o[y]; if (w !== undefined) o[x] = w; if (v !== undefined) o[y] = v; }
  function sicht(a) {
    var i = steller(a); if (!i) return a; var b = JSON.parse(JSON.stringify(a)), l = b.personen, ich = l[0], sie = l[i]; delete b.kiz.steller; l[0] = sie; l[i] = ich; sie.rolle = 'ich'; ich.rolle = 'partner'; if (ich.kiz) ich.kiz.frueherAls = ich.kiz.frueherAls || 'steller'; if (sie.kiz) sie.kiz.frueherAls = sie.kiz.frueherAls || 'zweite';
    ['str', 'nr', 'plz', 'ort', 'wohnland'].forEach(function (f) { delete sie[f]; if (ich[f] !== undefined) sie[f] = ich[f]; }); sie.jn = sie.jn || {}; if (PS().ohneFest(ich)) sie.jn.keinWohnsitz = 'ja'; else delete sie.jn.keinWohnsitz; // alle in der Akte wohnen zusammen, die Anschrift steht nur bei Person 0
    l.forEach(function (p, n) {
      if (!n || n === i) return; tausche(p.kiz, 'verhMir', 'verhPartner'); if (p.kiz && p.kiz.kgAn) p.kiz.kgAn = { ich: 'partner', partner: 'ich' }[p.kiz.kgAn]; if (p.rolle !== 'kind') return;
      var mir = verh(p, 'zuMir'), sein = verh(p, 'zuPartner'); if (p.kg) { delete p.kg.zuMir; delete p.kg.zuPartner; } delete p.beziehung; delete p.geschwisterArt; p.kiz = p.kiz || {}; delete p.kiz.zuMir; delete p.kiz.zuPartner; if (sein) p.kiz.zuMir = sein; if (mir) p.kiz.zuPartner = mir;
      if (sein === 'leiblich' || sein === 'adoptiv') p.beziehung = 'leiblich'; else if (sein === 'stief') p.beziehung = 'partnerkind'; // sonst für die andere Person nicht bekannt
    });
    return b;
  }
  // Konto nur, wenn genau die stellende Person als Inhaberin oder Inhaber dasteht; sonst von Hand
  function sichtPrivat(a, privat) {
    var i = steller(a); if (!i || !privat) return privat; var c = A().privatPassend(a, JSON.parse(JSON.stringify(privat))), teile = function (v) { return txt(v).toLowerCase().replace(/,/g, ' ').split(/\s+/).filter(Boolean).sort().join(' '); }, p = a.personen[i];
    if (!teile(c.inhaber) || teile(c.inhaber) !== teile(txt(p.vor) + ' ' + txt(p.nach))) { delete c.iban; delete c.inhaber; } delete c.fuer; return c;
  }
  // Was in der Ansicht fehlt, gehört in der echten Akte an die richtige Stelle
  var GEGEN = { zuMir: 'zuPartner', zuPartner: 'zuMir', verhMir: 'verhPartner', verhPartner: 'verhMir' };
  function fehlende(a, tag) {
    var gew = PS().offene(a, BEREICHE()); a = passend(a, true); var i = steller(a); if (!i) return gew.concat(offen(a, tag));
    return gew.concat(offen(sicht(a), tag).map(function (x) { var e = {}; Object.keys(x).forEach(function (k) { e[k] = x[k]; }); e.id = GEGEN[x.id] || x.id; if (x.person === 0) e.person = /^(str|nr|plz|ort|wohnland)$/.test(x.id) ? 0 : i; else if (x.person === i) e.person = 0; return e; }));
  }

  // ---------- Was noch fehlt: [{ id, seite, person?, grund? }] ----------
  function offen(a, tag) {
    var aus = [], K = A(), ich = ichVon(a), p2 = partner(a), h = a.kiz || {};
    var dazu = function (id, seite, i, grund) { var e = { id: id, seite: seite }; if (i != null) e.person = i; if (grund) e.grund = grund; aus.push(e); };
    var stamm = function (x, felder) { felder.forEach(function (f) { if (f === 'geb' ? !K.datumLage(x.p.geb, 'vor', tag) : f === 'plz' ? !!PS().plzFehlt(x.p) : !txt(x.p[f])) dazu(f === 'plz' ? PS().plzFehlt(x.p) : f, 'person', x.i); }); };
    var wahl = function (o, i, feld, liste, seite) { var w = gueltig(o, feld, liste, tag); if (!w.l) dazu(feld, seite, i, w.streit ? 'widerspruch' : w.alt ? 'veraltet' : ''); };
    var bedarf = function (o, i, seite, schwanger) {
      if (!jn(o.mehrbedarf)) dazu('mehrbedarf', seite, i); if (o.mehrbedarf !== 'ja' || !schwanger) return;
      if (!jn(o.schwanger)) dazu('schwanger', seite, i); else if (o.schwanger === 'ja' && !termin(o.entbindung, tag)) dazu('entbindung', seite, i, A().datum(o.entbindung) ? 'vergangen' : '');
    };
    var geld = function (x, wer) {
      var o = kz(x.p), alt = function (k) { return (o.alt || {})[k] !== undefined ? 'veraltet' : ''; }; wahl(o, x.i, 'ein', erlaubt(EIN, wer), 'kizEinnahmen'); wahl(o, x.i, 'aus', erlaubt(AUS, wer), 'kizAusgaben');
      if (hat(x.p, 'ein', EIN, wer, 'lohn', tag)) { if (['abrechnung', 'bescheinigung', 'spaeter'].indexOf(o.lohnNachweis) < 0) dazu('lohnNachweis', 'kizEinnahmen', x.i, alt('lohnNachweis')); if (wer === 'K') { if (!jn(o.ferienjob)) dazu('ferienjob', 'kizEinnahmen', x.i, alt('ferienjob')); else if (o.ferienjob === 'ja' && !txt(o.ferienZeit)) dazu('ferienZeit', 'kizEinnahmen', x.i, alt('ferienZeit')); } }
      if (wer === 'E' && hat(x.p, 'ein', EIN, wer, 'selbst', tag) && !jn(o.selbstNachweis)) dazu('selbstNachweis', 'kizEinnahmen', x.i, alt('selbstNachweis'));
      if (hat(x.p, 'aus', AUS, wer, 'kfz', tag)) { if (!km(o.km)) dazu('km', 'kizAusgaben', x.i, alt('km')); if (!tage(o.tage)) dazu('tage', 'kizAusgaben', x.i, alt('tage')); }
    };
    stamm({ p: ich, i: 0 }, ['nach', 'vor', 'geb', 'staat'].concat(PS().ohneFest(ich) ? [] : ['str', 'nr', 'plz', 'ort'])); if (K.FAM.indexOf(ich.familienstand) < 0) dazu('familienstand', 'familie', 0); else if (PS().seitFehlt(ich, tag)) dazu('familienstandSeit', 'familie', 0);
    erwachsene(a).forEach(function (x) {
      if (x.i) stamm(x, ['nach', 'vor', 'geb', 'staat']); var o = kz(x.p);
      var fr = frueherGilt(o, x.i); if (!fr) dazu('frueher', 'kizPerson', x.i); else if (fr === 'ja' && !txt(o.frueherName)) dazu('frueherName', 'kizPerson', x.i);
      ['ausbildung', 'stationaer', 'auslandGeld'].forEach(function (f) { if (!jn(o[f])) dazu(f, 'kizPerson', x.i); }); geld(x, 'E');
    });
    if (!frisch(h.stand, tag)) dazu('stand', 'kizStart', null, h.stand ? 'veraltet' : ''); if (!jn(h.laeuft)) dazu('laeuft', 'kizStart'); if (!kinder(a).length) dazu('kind', 'haushalt');
    kinder(a).forEach(function (x) {
      var p = x.p, o = kz(p), s = o.status, n = K.alter(p.geb, tag); if (STATUS.indexOf(s) < 0) { dazu('status', 'kizKinder', x.i); return; }
      if (!IM.test(s)) return; // 'anders' von Hand, 'nein' gehört nicht in den Antrag
      stamm(x, ['nach', 'vor', 'geb'].concat(n !== null && n >= 25 ? [] : ['staat']));
      if (!verh(p, 'zuMir')) dazu('zuMir', 'kizKinder', x.i); if (p2 && !verh(p, 'zuPartner')) dazu('zuPartner', 'kizKinder', x.i);
      if (/^(beantragen|zeitweise)$/.test(s) && n !== null && n >= 25) dazu('status', 'kizKinder', x.i, 'widerspruch'); // Punkt 4 und 6: unter 25
      if (s === 'zeitweise' && !txt(o.anwesend)) dazu('anwesend', 'kizKinder', x.i);
      if (s === 'beantragen') {
        var eigen = /^(leiblich|adoptiv)$/, da = verh(p, 'zuMir') && (!p2 || verh(p, 'zuPartner'));
        if (/^(verheiratet|eingetragen|getrennt)$/.test(p.familienstand) || hat(p, 'lage', LAGE, 'K', 'verheiratet', tag)) dazu('status', 'kizKinder', x.i, 'widerspruch'); // Punkt 4: unverheiratet
        // Kein leibliches oder adoptiertes Kind von einem von euch: nur ein Hinweis, der nie aufhält (§ 6a Abs. 1 BKGG schließt Pflege- und Enkelkinder nicht ausdrücklich aus)
        else if (da && !eigen.test(verh(p, 'zuMir')) && !(p2 && eigen.test(verh(p, 'zuPartner')))) aus.push({ id: 'status', seite: 'kizKinder', person: x.i, grund: 'hinweis', weiter: true });
        if (p2 && ['ich', 'partner'].indexOf(o.kgAn) < 0) dazu('kgAn', 'kizKinder', x.i);
        if (!jn(o.staendig)) dazu('staendig', 'kizKinder', x.i); else if (o.staendig === 'nein' && !txt(o.abwesend)) dazu('abwesend', 'kizKinder', x.i);
      }
      if (n !== null && n >= 25) return; // keine Anlage Kind
      wahl(o, x.i, 'lage', erlaubt(LAGE, 'K'), 'kizKind'); bedarf(o, x.i, 'kizKind', n === null || n >= 12); geld(x, 'K');
      if (!elternteil(a, p)) dazu('elternteil', 'kizKind', x.i); else if (elternteilFehlt(a, p)) dazu('elternteil', 'kizKind', x.i, 'widerspruch');
      if (wenigFrage(a, p, tag) && !wenig(p, tag)) dazu('wenigUnterhalt', 'kizEinnahmen', x.i, jn(o.wenigUnterhalt) ? 'veraltet' : '');
    });
    var l = mit(a, 'beantragen'); if (kinder(a).length && kinder(a).every(function (x) { return STATUS.indexOf(kz(x.p).status) >= 0; }) && !l.length) dazu('status', 'kizKinder', null, 'widerspruch'); // Antrag ohne Kind
    if (p2 && l.length && l.every(function (x) { return kz(x.p).kgAn === 'partner'; })) dazu('kgAn', 'kizKinder', null, 'widerspruch'); // Hinweise 1: Den Antrag stellt, wer das Kindergeld erhält
    rolle(a, 'andere').forEach(function (x) { var o = kz(x.p); if (o.status !== 'wohnt' && o.status !== 'nein') dazu('status', 'kizAndere', x.i); if (o.status !== 'wohnt') return; stamm(x, ['nach', 'vor', 'geb']); if (!txt(o.verhMir)) dazu('verhMir', 'kizAndere', x.i); if (p2 && !txt(o.verhPartner)) dazu('verhPartner', 'kizAndere', x.i); });
    if (h.umzugOffen) dazu('umgezogen', 'kizWohnen'); else if (['miete', 'eigentum', 'keine'].indexOf(a.wohnen) < 0) dazu('wohnen', 'wohnen');
    if (BELEGE[a.wohnen] && !h.umzugOffen) { wahl(h, null, 'belege', BELEGE[a.wohnen], 'kizWohnen'); if (['zentral', 'dezentral'].indexOf(a.warmwasser) < 0) dazu('warmwasser', 'heizung'); }
    if (a.wohnen === 'eigentum' && !h.umzugOffen) { var kd = eingezogen(h, tag); if (!kd) dazu('kurzDa', 'kizWohnen'); else if (kd === 'ja' && !einzug(h.einzug, tag)) dazu('einzug', 'kizWohnen', null, K.datum(h.einzug) ? 'widerspruch' : ''); }
    if (!jn(h.vermoegen)) dazu('vermoegen', 'kizVermoegen'); bedarf(h, null, 'kizMehrbedarf', true);
    return aus.concat(WV().offen(H, a, tag));
  }

  // ---------- Einträge: { k, wert } Text, { k } Kreuz ----------
  function werkzeug(a, privat, art) {
    var aus = [], K = A(), pr = K.privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }; aus.art = art;
    return { aus: aus, pr: pr, t: function (k, v) { v = txt(v); if (v) aus.push({ k: k, wert: v }); }, x: function (k) { aus.push({ k: k }); }, name: name, nummer: function (p) { return p && !K.doppelt(pr, 'kgnr', p.id) ? K.kgnr(((pr.personen || {})[p.id] || {}).kgnr) : ''; },
      g: function (p) { return { w: 'weiblich', m: 'männlich', d: 'divers' }[((pr.personen || {})[p.id] || {}).geschlecht] || ''; } };
  }
  function name(p) { return txt(p.nach) && txt(p.vor) ? txt(p.nach) + ', ' + txt(p.vor) : ''; }
  function frueher(p, i) { return frueherGilt(kz(p), i) === 'ja' ? txt(kz(p).frueherName) : ''; }
  // Zeile nur ganz; ein leeres Feld „zum Partner“ gibt es nur ohne Partner. Mehr Einträge als Zeilen → gar keine (vonHand)
  function zeilen(w, v, liste, max, werte) { if (liste.length <= max) liste.forEach(function (x, z) { var o = werte(x.p); if (Object.keys(o).every(function (k) { return !!txt(o[k]); })) Object.keys(o).forEach(function (k) { w.t(v + (z + 1) + k, o[k]); }); }); }
  function abwesend(a) { return mit(a, 'beantragen').filter(function (x) { return kz(x.p).staendig === 'nein'; }); }
  function hauptantrag(a, privat, tag) {
    var K = A(), w = werkzeug(a, privat, 'KIZ1'), t = w.t, ich = ichVon(a), p2 = partner(a), f = ich.familienstand, geb = function (p) { return K.datumLage(p.geb, 'vor', tag); };
    t('kgnr', w.nummer(ich)); if (p2 && mit(a, 'beantragen').some(function (x) { return vomPartner(a, x.p); })) t('p_kgnr', w.nummer(p2));
    t('kopf', name(ich)); t('name', name(ich)); t('geb', geb(ich)); t('frueher', frueher(ich, 0)); t('g', w.g(ich)); t('staat', ich.staat); t('tel', ich.tel);
    t('anschrift', PS().anschrift(ich));
    var fs = { ledig: 'ledig', verheiratet: 'verheiratet', eingetragen: 'verheiratet', getrennt: 'getrennt', geschieden: 'geschieden', aufgehoben: 'geschieden', verwitwet: 'verwitwet' }; if (K.FAM.indexOf(f) >= 0) w.x('fs_' + fs[f]); t('fsSeit', PS().seit(ich, tag));
    if (p2) { if (name(p2)) t('p_name', txt(p2.nach) + (frueher(p2, 1) ? ', geb. ' + frueher(p2, 1) : '') + ', ' + txt(p2.vor)); t('p_geb', geb(p2)); t('p_staat', p2.staat); }
    // Die Kästchen der IBAN sind im PDF nur gedruckt (Feld ohne Einteilung) → in Vierergruppen, damit sie lesbar bleibt
    if (K.iban(w.pr.iban)) { t('iban', K.iban(w.pr.iban).replace(/(.{4})(?=.)/g, '$1 ')); t('inhaber', txt(w.pr.inhaber) || (name(ich) ? txt(ich.vor) + ' ' + txt(ich.nach) : '')); }
    zeilen(w, 'k', mit(a, 'beantragen'), MAX.beantragen, function (p) { return { name: name(p), geb: geb(p) }; });
    zeilen(w, 'a', abwesend(a), MAX.abwesend, function (p) { return { vor: p.vor, grund: kz(p).abwesend }; });
    zeilen(w, 'z', mit(a, 'zeitweise').filter(function (x) { var n = K.alter(x.p.geb, tag); return n === null || n < 25; }), MAX.zeitweise, function (p) { return { name: name(p), geb: geb(p), grund: kz(p).anwesend }; });
    zeilen(w, 'w', hier(a), MAX.wohnt, function (p) { var kind = p.rolle === 'kind', o = { name: name(p), geb: geb(p), mir: kind ? VERH[verh(p, 'zuMir')] : kz(p).verhMir }; if (p2) o.partner = kind ? VERH[verh(p, 'zuPartner')] : kz(p).verhPartner; return o; });
    return w.aus;
  }
  // Einnahmen und Ausgaben einer Person; v: Vorsilbe der Schlüssel
  function geldEin(w, p, wer, v, tag) {
    var o = kz(p);
    (gueltig(o, 'ein', erlaubt(EIN, wer), tag).l || []).forEach(function (k) {
      if (k === 'lohn') { if (['abrechnung', 'bescheinigung'].indexOf(o.lohnNachweis) >= 0) w.x(v + 'e_lohn_' + o.lohnNachweis); if (wer === 'K' && o.ferienjob === 'ja') w.t(v + 'ferienZeit', o.ferienZeit); return; }
      w.x(v + 'e_' + k); if (k === 'selbst' && wer === 'E' && o.selbstNachweis === 'ja') w.x(v + 'e_selbstNachweis');
    });
    (gueltig(o, 'aus', erlaubt(AUS, wer), tag).l || []).forEach(function (k) { if (k !== 'kfz') w.x(v + 'a_' + k); else if (km(o.km) && tage(o.tage)) { w.t(v + 'km', km(o.km)); w.t(v + 'tage', tage(o.tage)); } });
  }
  function bedarfEin(w, o, schwanger, tag) { if (o.mehrbedarf !== 'ja') return; w.x('mehrbedarf'); if (schwanger && o.schwanger === 'ja') w.t('entbindung', termin(o.entbindung, tag)); }
  function anlageA(a, privat, tag) {
    var w = werkzeug(a, privat, 'KIZ1ANA'), h = a.kiz || {}; w.t('kopf', name(ichVon(a))); w.t('kgnr', w.nummer(ichVon(a)));
    erwachsene(a).forEach(function (x) { var v = x.i ? 'p_' : 'i_'; ['ausbildung', 'stationaer', 'auslandGeld'].forEach(function (f) { if (kz(x.p)[f] === 'ja') w.x(v + f); }); geldEin(w, x.p, 'E', v, tag); });
    if (BELEGE[a.wohnen]) { w.x(a.wohnen); (gueltig(h, 'belege', BELEGE[a.wohnen], tag).l || []).forEach(function (b) { w.x(a.wohnen + '_' + b); }); if (/^(zentral|dezentral)$/.test(a.warmwasser)) w.x('ww_' + a.warmwasser); }
    if (a.wohnen === 'eigentum' && eingezogen(h, tag) === 'ja') w.t('einzug', einzug(h.einzug, tag));
    if (jn(h.vermoegen)) w.x('vermoegen_' + h.vermoegen); bedarfEin(w, h, true, tag); return w.aus;
  }
  // Kindergeld geht an die Partnerin/den Partner: Diese Person füllt die Anlage aus und unterschreibt (Hinweise 1) → ihr Name oben, „zu mir“ und „zum Partner“ getauscht
  function vomPartner(a, p) { return kz(p).status === 'beantragen' && !!partner(a) && kz(p).kgAn === 'partner'; }
  function anlageK(a, privat, tag, person) {
    var K = A(), w = werkzeug(a, privat, 'KIZ1ANK'), x = anlagen(a, tag).filter(function (y) { return y.i === person; })[0]; if (!x) return w.aus; var p = x.p, o = kz(p), t = w.t, tausch = vomPartner(a, p), n = K.alter(p.geb, tag);
    if (tausch || o.status !== 'beantragen' || !partner(a) || o.kgAn === 'ich') { t('kopf', name(tausch ? partner(a) : ichVon(a))); t('kgnr', w.nummer(tausch ? partner(a) : ichVon(a))); } // offen, wer das Kindergeld bekommt → leer
    t('name', name(p)); t('staat', p.staat); t('geb', K.datumLage(p.geb, 'vor', tag));
    if (tausch || o.status !== 'beantragen' || !partner(a) || o.kgAn === 'ich') [['mir', tausch ? 'zuPartner' : 'zuMir'], ['partner', tausch ? 'zuMir' : 'zuPartner']].forEach(function (q) { if (q[1] === 'zuPartner' && !partner(a)) return; var v = verh(p, q[1]); if (v === 'leiblich' || v === 'stief') w.x('v_' + q[0] + '_' + v); });
    var l = auswahl(o.lage, erlaubt(LAGE, 'K')).l; if (l) { l.forEach(function (k) { w.x('l_' + k); }); if (!l.length) w.x('l_keine'); }
    bedarfEin(w, o, n === null || n >= 12, tag); geldEin(w, p, 'K', '', tag); if (anlageUnterhalt(a, p, tag) === 'keiner') w.x('e_keinUnterhalt'); return w.aus;
  }
  // „Anlage zu Unterhalt und Unterhaltsvorschuss“: 'keiner' (weder noch), 'wenig' (unter dem Betrag, kein Vorschuss), 'pruefen' (Vordruck nicht eindeutig: nur Vorschuss, oder Elternteil verstorben), ''
  function anlageUnterhalt(a, p, tag) {
    var e = gueltig(kz(p), 'ein', erlaubt(EIN, 'K'), tag).l, w = elternteil(a, p); if (!e || !w || w === 'hier') return ''; var u = e.indexOf('unterhalt') >= 0, v = e.indexOf('vorschuss') >= 0;
    if (!u && !v) return w === 'verstorben' ? 'pruefen' : 'keiner'; if (w === 'verstorben' || !u) return 'pruefen'; if (v) return ''; return wenigFrage(a, p, tag) ? (wenig(p, tag) === 'ja' ? 'wenig' : '') : 'pruefen';
  }

  // Helfer für src/kiz-weitere.js. kindergeldAn: wer das Kindergeld für dieses Kind bekommt; offen → leer
  var H = { kz: kz, verh: verh, partner: partner, ich: ichVon, name: name, anlagen: anlagen, werkzeug: werkzeug, anlageUnterhalt: anlageUnterhalt, vomPartner: vomPartner, kindergeldAn: function (a, p) { return vomPartner(a, p) ? partner(a) : !partner(a) || kz(p).kgAn === 'ich' ? ichVon(a) : {}; } };
  // [{ vordruck: 'KIZ1' }, { vordruck: 'KIZ1ANA' }, { vordruck: 'KIZ1ANK', person }], bei Bedarf dazu { vordruck: 'KIZ5C', person }, { vordruck: 'KIZ6' }
  function formulare(a, tag) { a = passend(a); return [{ vordruck: 'KIZ1' }, { vordruck: 'KIZ1ANA' }].concat(anlagen(a, tag).map(function (x) { return { vordruck: 'KIZ1ANK', person: x.i }; }), WV().formulare(H, a, tag)); }
  function eintraege(a, privat, tag, f) { a = passend(a); privat = sichtPrivat(a, privat); a = sicht(aktuell(a, tag)); return f.vordruck === 'KIZ1' ? hauptantrag(a, privat, tag) : f.vordruck === 'KIZ1ANA' ? anlageA(a, privat, tag) : f.vordruck === 'KIZ1ANK' ? anlageK(a, privat, tag, f.person) : WV().eintraege(H, a, privat, tag, f); }

  // Was SoLo nicht einträgt. 'anlage:…' = weiterer Vordruck der Familienkasse nötig
  // 'aufenthaltstitel:nichtEU': Text immer mit der Bedingung „nur ohne EU-, EWR- oder Schweizer Staatsangehörigkeit“ (Hinweise 1, 2, 4); SoLo kennt nur „nicht deutsch“
  // 'anlage:kiz7': Text mit der Bedingung „bei Mehrbedarf wegen kostenaufwändiger Ernährung“ (Vordruck KiZ 7). 'kontoPartner': gemeinsamer Antrag, Konto der zweiten Person nur nötig,
  // wenn sie der Nutzung des Kontos aus der Kindergeldakte nicht zustimmt (Hinweise 1). ergebnis = Rückgabe von WohngeldAntrag.fuellen
  function vonHand(a, privat, tag, f, ergebnis) {
    a = passend(a); var e = ergebnis || {}, i = steller(a); return liste(sicht(aktuell(a, tag)), tag, f, eintraege(a, privat, tag, f), sichtPrivat(a, privat)).map(function (k) { return i && k === 'telefon' ? 'telefonSteller' : k; }).concat((e.zuLang || []).map(function (k) { return 'zuLang:' + k; }), (e.ohneFeld || []).map(function (k) { return 'feld:' + k; }));
  }
  // Nur eine Kindergeldnummer, die wirklich in diesem Vordruck steht, fehlt in der Liste „selbst eintragen“ (KiZ 5c und 6 am 27.12.2026: leer und ohne Hinweis)
  function liste(a, tag, f, da0, privat) { var aus = liste0(a, privat, tag, f), hat = function (k) { return da0.some(function (y) { return y.k === k; }); }, da = { kindergeldnummer: hat('kgnr'), kindergeldnummerPartner: hat(f.vordruck === 'KIZ1' ? 'p_kgnr' : 'kgnr') }; return aus.filter(function (k) { return !da[k]; }); }
  function liste0(a, privat, tag, f) {
    if (/^KIZ[56]/.test(f.vordruck)) return WV().hand(H, a, tag, f);
    var aus = ['unterschrift', 'datum', 'kindergeldnummer'], K = A(), ich = ichVon(a), p2 = partner(a), w = werkzeug(a, privat, ''), h = a.kiz || {}, dazu = function (x) { if (aus.indexOf(x) < 0) aus.push(x); };
    var fremd = function (p) { return !!p && !!txt(p.staat) && !/^deutsch/i.test(txt(p.staat)); }, bedarf = function (o) { if (o.mehrbedarf === 'ja') { dazu('nachweis:mehrbedarf'); dazu('anlage:kiz7'); } };
    if (f.vordruck === 'KIZ1') {
      var b = mit(a, 'beantragen'); dazu('titel'); if (!w.g(ich)) dazu('geschlecht'); if (!txt(ich.tel)) dazu('telefon'); dazu(K.iban(w.pr.iban) ? 'bic' : 'konto');
      if (ich.familienstand && ich.familienstand !== 'ledig' && !PS().seit(ich, tag)) dazu('familienstandSeit');
      if (PS().ohneFest(ich)) dazu('keinWohnsitz');
      if (b.some(function (x) { return vomPartner(a, x.p); })) { dazu('unterschriftPartner'); dazu('kindergeldnummerPartner'); dazu('kontoPartner'); }
      if (h.laeuft === 'ja') dazu('kurzantrag');
      if (b.length > MAX.beantragen) dazu('mehrKinder'); if (abwesend(a).length > MAX.abwesend) dazu('mehrAbwesend'); if (mit(a, 'zeitweise').length > MAX.zeitweise) dazu('mehrZeitweise'); if (hier(a).length > MAX.wohnt) dazu('mehrPersonen');
      if (mit(a, 'anders').length) dazu('kindAnders'); if (rolle(a, 'partner').length > 1 || a.andereDa || +txt(a.personenWohnung) > (a.personen || []).length) dazu('anderePerson');
      if (fremd(ich) || fremd(p2)) dazu('aufenthaltstitel:nichtEU'); if (PS().fremd(ich.wohnland)) dazu('auslandKlaeren'); return aus;
    }
    if (f.vordruck === 'KIZ1ANA') {
      if (a.wohnen === 'keine') dazu('zu:wohnen'); bedarf(h);
      erwachsene(a).forEach(function (x) { if (hat(x.p, 'ein', EIN, 'E', 'selbst', tag)) dazu('anlage:selbst'); if (['ausbildung', 'stationaer', 'auslandGeld'].some(function (k) { return kz(x.p)[k] === 'ja'; })) dazu('nachweis:person'); if (hat(x.p, 'ein', EIN, 'E', 'lohn', tag) && kz(x.p).lohnNachweis === 'spaeter') dazu('nachweis:lohn'); }); return aus;
    }
    var p = (a.personen || [])[f.person] || {}, u = anlageUnterhalt(a, p, tag), o = kz(p); if (vomPartner(a, p)) { aus[0] = 'unterschriftPartner'; aus[2] = 'kindergeldnummerPartner'; }
    if ([verh(p, 'zuMir'), p2 ? verh(p, 'zuPartner') : ''].some(function (v) { return v && !/^(leiblich|stief|keins)$/.test(v); })) dazu('verwandtschaft'); // „eigenes (leibliches) Kind“, „Stiefkind“: für andere kein Kästchen
    if (hat(p, 'ein', EIN, 'K', 'selbst', tag)) dazu('anlage:selbst'); if (hat(p, 'ein', EIN, 'K', 'lohn', tag) && o.lohnNachweis === 'spaeter') dazu('nachweis:lohn'); if (u && !WV().unterhalt(H, a, p, tag)) dazu(u === 'pruefen' ? 'pruefen:unterhalt' : 'anlage:unterhalt'); /* sonst füllt SoLo die KiZ 5c selbst */ bedarf(o); if (['berufsschule', 'wohnheim', 'stationaer'].some(function (k) { return hat(p, 'lage', LAGE, 'K', k, tag); })) dazu('nachweis:lage'); if (fremd(p)) dazu('aufenthaltstitel:nichtEU');
    return aus;
  }

  // ---------- Felder (am Seitenbild geprüft) ----------
  function kiz1() {
    var s = 'Formular1[0].Seite-1[0].', a = s + 'Frage-1[0].', b = s + 'Frage-2[0].', c = s + 'Frage-3[0].', q = 'Formular1[0].Seite-2[0].Frage-', f = {
      kgnr: s + 'Kopfzeile[0].#area[2].KG-Nr[0]', p_kgnr: 'Formular1[0].Seite-2[0].#area[3].KG-Nr-zweiter-Antragsteller[0]', kopf: s + 'Kopfzeile[0].#area[2].Name_Vorname_KGB[0]', name: a + 'Name-KGB[0]', geb: a + 'Geburtsdatum-KGB[0]', frueher: a + 'abweichenderGeburtsname[0]', anschrift: a + 'Anschrift[0]', g: a + 'Geschlecht[0]', tel: a + 'Telefonnr[0]', staat: a + 'Staatsangeh-KGB[0]',
      fs_ledig: a + 'ledig[0]', fs_verheiratet: a + 'verheiratet[0]', fs_getrennt: a + 'getrennt-lebend[0]', fs_geschieden: a + 'geschieden[0]', fs_verwitwet: a + 'verwitwet[0]', fsSeit: a + 'Fam-stand-seit[0]',
      p_name: b + 'Name-Partner[0]', p_geb: b + 'Geburtsdatum-Partner[0]', p_staat: b + 'Staatsangeh-Partner[0]', iban: c + 'IBAN[0]', inhaber: c + 'Kontoinhaber[0]' }, i, z;
    for (i = 1; i <= 6; i++) { z = s + 'Frage-4[0].Kindertabelle-P-4[0].Zeile' + i + '[0].Zelle'; f['k' + i + 'name'] = z + '1[0]'; f['k' + i + 'geb'] = z + '2[0]'; }
    for (i = 1; i <= 3; i++) { z = q + '5[0].Kindertabelle-P-5[0].Zeile' + i + '[0].Zelle'; f['a' + i + 'vor'] = z + '1[0]'; f['a' + i + 'grund'] = z + (i === 2 ? '1[1]' : '3[0]'); // Zeile 2: zweimal „Zelle1“
      z = q + '6[0].Kindertabelle-P-6[0].Zeile' + i + '[0].Zelle'; f['z' + i + 'name'] = z + '1[0]'; f['z' + i + 'geb'] = z + '2[0]'; f['z' + i + 'grund'] = z + '3[0]'; }
    // Zeile 3 bleibt frei: Ihr Feld „zu mir“ hat keinen Namen (#field[2]), die zweite Datenfassung im PDF (XFA, zeigt Adobe) kann es nicht speichern
    for (i = 1; i <= 4; i++) { z = q + '7[0].Tabelle-P-7[0].Zeile' + (i < 3 ? i : i + 1) + '[0].'; f['w' + i + 'name'] = z + 'Zelle1[0]'; f['w' + i + 'geb'] = z + 'Zelle2[0]'; f['w' + i + 'mir'] = z + 'Zelle3[0]'; f['w' + i + 'partner'] = z + 'Zelle4[0]'; }
    return f;
  }
  function ana() {
    var P = 'topmostSubform[0].Page', a = P + '1[0].Frage-1[0].', b = P + '1[0].Frage-2[0].', c = P + '2[0].', e = c + 'Frage-5[0].Zeile-', g = P + '3[0].Frage-6[0].Zeile-', wk = g + 'Werbungskosten[0].#area[', v = g + 'Versicherungen[0].', n = e + 'and-EK[0].', f = {
      kgnr: P + '1[0].Kopfzeile[0].KG-Nr[0]', kopf: P + '1[0].Kopfzeile[0].Name_Vorname_KGB[0]', miete: b + 'Miete[0]', eigentum: b + 'Eigenheim[0]', miete_mietvertrag: b + 'Mietvertrag[0]', miete_kontoauszug: b + 'Kontoauszug[0]', miete_heizkosten: b + 'Heizkosten-Miete[0]', miete_nebenkosten: b + 'Betriebskosten[0]', miete_wohngeld: b + 'Wohngeldbescheid-Miete[0]', miete_mietzuschuss: b + '#area[3].Mietzuschuss[0]',
      eigentum_schuldzinsen: b + 'Schuldzinsen[0]', eigentum_grundsteuer: b + 'Grundsteuer[0]', eigentum_heizkosten: b + 'Heizkosten-Eigenheim[0]', eigentum_nebenkosten: b + 'Nebenkosten[0]', eigentum_wohngeld: b + 'Wohngeldbescheid-Eigenheim[0]', einzug: b + '#area[4].Einzugsdatum[0]', ww_zentral: b + 'WW-Erzeugung[0].zentral[0]', ww_dezentral: b + 'WW-Erzeugung[0].dezentral[0]',
      vermoegen_ja: c + 'Frage-3[0].Vermögen-ja[0]', vermoegen_nein: c + 'Frage-3[0].Vermögen-nein[0]', mehrbedarf: c + 'Frage-4[0].Mehrbedarf-ja[0]', entbindung: c + 'Frage-4[0].Entbindungstermin[0]' };
    // FALLE: „Alg-1“ steht in der Zeile Grundsicherungsgeld, „Alg-2“ in der Zeile Arbeitslosengeld (in der Anlage Kind ist es umgekehrt)
    [['i_', 'A', 'Antragsteller', 'Antragst'], ['p_', 'P', 'Partner', 'Partner']].forEach(function (r) { var q = r[0], s = '-' + r[1] + '[0]', m = {
      ausbildung: a + 'Ausbildung-' + r[2] + '[0]', stationaer: a + 'stationäre-Unterbring-' + r[2] + '[0]', auslandGeld: a + 'öffentl-Dienst-' + r[2] + '[0]',
      e_lohn_abrechnung: e + 'Lohn[0].Lohn' + s, e_lohn_bescheinigung: e + 'Lohn[0].Verdienstbesch' + s, e_selbst: e + 'Einkommen-Selbständ[0].KiZ5a' + s, e_selbstNachweis: e + 'Einkommen-Selbständ[0].selbst-a-Nachw' + s, e_dienst: e + 'FWD[0].FWD-Nachw' + s,
      e_grundsicherung: n + 'Alg-1' + s, e_alg: n + 'Alg-2' + s, e_krankengeld: n + 'Krankengeld' + s, e_rente: n + 'Rente' + s, e_elterngeld: n + 'Elterngeld-' + r[3] + '[0]', e_bafoeg: n + 'Bafög' + s, e_staatlich: n + 'Leist-staatl' + s,
      e_unterhalt: e + 'Unterhalt[0].UH' + s, e_vermietung: e + 'Mieteinnahmen[0].Mieteinnahmen' + s, e_sonstige: e + 'sonst-Einnahmen[0].sonst-Einn' + s,
      a_bahn: wk + '4].FK-Öffis' + s, km: wk + '5].FK-KfZ-km' + s, tage: wk + '6].FK-Tage' + s, a_doppelt: wk + '7].doppelte-HH' + s, a_verpflegung: wk + '8].Verpfleg' + s, a_sonstige: wk + '9].sonst-WK' + s,
      a_kfzVersicherung: v + 'Kfz-Versich' + s, a_altersvorsorge: v + 'Riester' + s, a_kasse: v + 'sonst-Versich' + s, a_unterhalt: g + 'Unterhaltszahlungen[0].Unterhaltszahl' + s, a_betreuung: g + 'Kinderbetr-kosten[0].Betr-kosten' + s };
      Object.keys(m).forEach(function (k) { f[q + k] = m[k]; }); });
    return f;
  }
  function ank() {
    var P = 'topmostSubform[0].Page', a = P + '1[0].Punkt-1[0].', k = a + 'Angaben-Kind[0].', r = a + 'Verwandschaftsverhältnis[0].', l = a + 'Verhältnisse[0].', b = P + '1[0].Punkt-2[0].', c = P + '1[0].Punkt-3[0].Zeile-', d = P + '2[0].Punkt-3-Fortsetzung[0].Zeile-', n = d + 'and-Einkommen[0].', u = d + 'Unterhalt[0].', g = P + '2[0].Punkt-4[0].Zeile-', wk = g + 'Werbungskosten[0].', v = g + 'Versicherungen[0].';
    return { kgnr: P + '1[0].Kopfzeile[0].KG-Nr[0]', kopf: P + '1[0].Kopfzeile[0].Name_Vorname_KGB[0]', name: k + 'Name_Vorname_Kind[0]', staat: k + 'Staatsangehörigkeit[0]', geb: k + 'Geburtsdatum[0]', v_mir_leiblich: r + 'eigenes-A[0]', v_partner_leiblich: r + 'eigenes-P[0]', v_mir_stief: r + 'Stief-A[0]', v_partner_stief: r + 'Stief-P[0]',
      l_verheiratet: l + 'verheiratet[0]', l_eigenesKind: l + 'eigenes-Kind[0]', l_zusammen: l + 'zusammenlebend[0]', l_berufsschule: l + 'Schule[0]', l_wohnheim: l + 'Wohnheim[0]', l_stationaer: l + 'stationäre-Unterbring[0]', l_keine: l + 'keine-Angabe[0]', mehrbedarf: b + 'Mehrbedarf-ja[0]', entbindung: b + 'Entbindungstermin[0]',
      e_lohn_abrechnung: c + 'Lohn[0].Lohn-Kind[0]', e_lohn_bescheinigung: c + 'Lohn[0].Verdienstbesch-Kind[0]', ferienZeit: c + 'Lohn[0].Ferienjob[0]', e_selbst: c + 'Selbständige[0].KiZ5a-Kind[0]', e_dienst: c + 'FWD[0].FWD-Kind[0]',
      e_grundsicherung: n + 'Alg-2-Kind[0]', e_alg: n + 'Alg-1-Kind[0]', e_krankengeld: n + 'Krankengeld-Kind[0]', e_rente: n + 'Rente-Kind[0]', e_bafoeg: n + 'Bafög-Kind[0]', e_staatlich: n + 'staatl-Leist-Kind[0]',
      e_unterhalt: u + 'UH-Kind[0]', e_vorschuss: u + 'Unterhaltsvorschuss-Kind[0]', e_keinUnterhalt: u + 'KiZ5c-Kind[0]', e_sonstige: d + 'sonst-Einnahmen[0].sonst-EK-Kind[0]',
      a_bahn: wk + 'Fahrtkosten[0].FK-Öffis[0]', km: wk + 'Fahrtkosten[0].FK-KfZ-km-A[0]', tage: wk + 'Fahrtkosten[0].FK-Tage-A[0]', a_doppelt: wk + '#area[11].dopp-HH-KInd[0]', a_verpflegung: wk + '#area[12].Verpfleg-Kind[0]', a_sonstige: wk + '#area[13].sonst-WK-Kind[0]',
      a_kfzVersicherung: v + 'Kfz-Haftpflicht-Kind[0]', a_altersvorsorge: v + 'Altersvorsorge-Kind[0]', a_kasse: v + 'sonst-Versich-Kind[0]', a_unterhalt: g + 'Unterhaltszahlungen[0].Unterhaltszahl-Kind[0]' };
  }
  var FASSUNGEN = [
    { id: 'KIZ1-2024-09', xfa: true, art: 'KIZ1', name: 'Antrag auf Kinderzuschlag (KiZ 1)', stand: 'September 2024', pruef: [[71, 'b6817489a2726']], felder: kiz1() },
    { id: 'KIZ1ANA-2027-01', xfa: true, art: 'KIZ1ANA', name: 'Anlage Antragsteller(in) und Partner(in) (KiZ 1-AnA)', stand: 'Januar 2027', pruef: [[82, '163f1da78d0d2d']], felder: ana() },
    { id: 'KIZ1ANK-2026-07', xfa: true, art: 'KIZ1ANK', name: 'Anlage Kind (KiZ 1-AnK)', stand: 'Juli 2026', pruef: [[45, '796c52384ca37']], felder: ank() }
  ].concat(WV().FASSUNGEN);
  return { gueltige: function (a, tag) { return aktuell(passend(a), tag); }, wohnungNeu: wohnungNeu, anschrift: function (p) { return PS().anschrift(p); }, aufraeumen: aufraeumen, frisch: frisch, eingezogen: eingezogen, wenig: wenig, frueherGilt: frueherGilt, verh: verh, steller: steller, sicht: sicht, FASSUNGEN: FASSUNGEN, VERH: VERH, STATUS: STATUS, EIN: EIN, AUS: AUS, LAGE: LAGE, BELEGE: BELEGE, unterhaltGrenze: unterhaltGrenze, formulare: formulare, bestaetige: bestaetige, vorbilder: function (a, i, tag) { return WV().vorbilder(H, sicht(aktuell(a, tag)), i, tag); }, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = KinderzuschlagAntrag;
