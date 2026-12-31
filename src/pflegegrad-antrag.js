// Pflegegrad beantragen aus der Haushaltsakte: kurzes Antragsschreiben an die Pflegekasse und Datenblatt (Auftrag David 25.12.2026). Reiner Rechenteil, ohne Oberfläche.
// Kein Einheitsformular: Ein formloser Antrag genügt (§ 33 Abs. 1 SGB XI: Leistungen auf Antrag; Antrag in einem späteren Monat als der Eintritt → ab Beginn des Antragsmonats).
// Rechtsstand gelesen am 25.12.2026 auf gesetze-im-internet.de: § 18a Abs. 5 und 6 (5 Arbeitstage: Krankenhaus oder Reha mit Bedarf an Begutachtung dort, Pflegezeit oder
// Familienpflegezeit; Hospiz; ambulant palliativ. 10 Arbeitstage: zu Hause mit Pflegezeit oder Familienpflegezeit), § 18c Abs. 2 (Gutachten kommt mit dem Bescheid).
// Nicht doppelt: Die Kachel „Pflegegrad beantragen“ der App führt in die Antragsmappe, die Einschätzung steht in erweiterungen/pflege.js. Dieses Modul liefert nur das Schreiben mit den Daten
// der Akte. Gesundheitsangaben und das Ergebnis der Einschätzung stehen nie darin (reiner Antrag).
// Schon ein Pflegegrad da (art leistung, 28.12.2026): Antrag auf die Leistung, keine Begutachtung, keine Höherstufung. Gelesen am 28./29.12.2026 auf gesetze-im-internet.de: § 33 Abs. 1 SGB XI (Leistungen auf Antrag), § 36 Abs. 1 und § 37 Abs. 1
// (Pflegedienst und Pflegegeld: Pflegegrade 2 bis 5, zu Hause), § 45b Abs. 2 (Entlastungsbetrag ohne vorherigen Antrag, Erstattung gegen Belege).
// Ab 01.01.2027 (Pflegeneuordnungsgesetz, BR-Drs. 727/26, Bundesrat 18.12.2026, gelesen 29.12.2026 auf dserver.bundestag.de; Schalter und Stichtage nur in src/rules.js, pflegeWerte): § 45b Abs. 1 n. F. (Art. 1 Nr. 41a):
// Entlastungsbetrag nur Pflegegrad 2 bis 5 und nur bei häuslicher Pflege; § 144 Abs. 8: Pflegegrad 1 nur, wenn er am 31.12.2026 bestand, und nur befristet. § 43 Abs. 3 gestrichen (Nr. 39), § 144 Abs. 7: Zuschuss im Heim bei
// Pflegegrad 1 nur, wer ihn 2026 bekam. Übertragung bis 30. Juni steht nicht mehr im Gesetz: keine Zusage. § 37 Abs. 3 (Art. 1 Nr. 30) und Abs. 6: Beratung bei Pflegegeld halbjährlich Pflicht (auch Pflegegrad 4 und 5, vierteljährlich
// nur freiwillig), sonst Kürzung möglich; bei Pflegesachleistung freiwillig. § 38 Satz 3: Aufteilung bei Kombination bindet sechs Monate. Private Versicherung: kein Bescheid, sondern Entscheidung.
// Angaben je Person in p.pg: stand (Tag der letzten Bestätigung; Aufenthalt und Pflegezeit gelten nur im selben Kalendermonat), vnrUnbekannt, post { str, nr, plz, ort } (Postanschrift ohne feste Wohnung), antrag ja|nein, art erst|hoeher|leistung, pflegegrad 1 bis 5 (nur bei leistung), pg1Bestand ja|nein (ab 2027, nur Pflegegrad 1: bestand er am 31.12.2026?), versicherung gesetzlich|privat|keine (dann kein Schreiben, nur Hinweis), vnr, kasseAnschrift (gilt nur für die Kasse in kasseFuer = Name aus p.kasse), leistungen [geld, sach, kombi, heim, beratung, entl (nur bei leistung)], keine Wahl = ['offen'],
//   wo zuhause|krankenhaus|reha|hospiz|heim, weiter ja|nein (Begutachtung dort für die Zeit danach nötig), palliativ, pflegezeit, familienpflegezeit ja|nein, schreibt selbst|eltern|vormund|pflegeeltern|bevollmaechtigt|betreuer, heimAnschrift (nur bei wo = heim),
//   vertreterIch ja|nein (Vormund, Vollmacht, Betreuung für eine andere Person der Akte: ist es Person 1? Nie still angenommen), vertreter { vor, nach, str, nr, plz, ort, tel } (bei „eltern“ leer = Person 1, wenn das Kind in der Akte ihr leibliches oder angenommenes ist), termin (Name und Telefon für den Termin)
var PflegegradAntrag = (function () {
  'use strict';
  /* global Akte, Gleich, PersonenStand, Rules */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var GL = function () { return typeof Gleich !== 'undefined' ? Gleich : node ? require('./gleich.js') : null; };
  var PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; };
  var R = function () { return typeof Rules !== 'undefined' ? Rules : node ? require('./rules.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  var WO = { zuhause: 'zu Hause', krankenhaus: 'im Krankenhaus', reha: 'in einer stationären Rehabilitationseinrichtung', hospiz: 'in einem Hospiz', heim: 'in einem Pflegeheim' };
  var LEISTUNG = { geld: 'Pflegegeld', sach: 'Pflegesachleistung (Pflegedienst)', kombi: 'Kombination aus Pflegegeld und Pflegesachleistung', heim: 'Leistungen bei Pflege im Heim', beratung: 'Pflegeberatung', entl: 'Entlastungsbetrag' };
  var SCHREIBT = { selbst: '', eltern: 'als Elternteil', vormund: 'als Vormund', pflegeeltern: 'als Pflegemutter oder Pflegevater', bevollmaechtigt: 'mit Vollmacht', betreuer: 'als rechtliche Betreuung' };
  // Kinder und Jugendliche, gelesen am 24./25.12.2026 auf gesetze-im-internet.de: § 1688 Abs. 1 BGB (Pflegeperson darf bei längerer Familienpflege Versicherungs- und Sozialleistungen für das Kind geltend machen;
  // Abs. 3: nicht, wenn die Sorgeberechtigten etwas anderes erklären oder das Familiengericht es ausschließt), § 36 SGB I (ab 15 selbst; die Stelle soll die gesetzliche Vertretung unterrichten, diese kann es schriftlich
  // einschränken). § 36 SGB I gilt für Sozialleistungsträger, nicht für die private Pflegeversicherung
  function darf(g, x) { return x < 18 ? /^(eltern|vormund|pflegeeltern)$/.test(g.schreibt) || (g.schreibt === 'selbst' && x >= 15 && g.versicherung !== 'privat') : /^(selbst|bevollmaechtigt|betreuer)$/.test(g.schreibt); }
  function kasseAn(p) { var g = p.pg || {}; return txt(g.kasseAnschrift) && txt(p.kasse) && GL().name(g.kasseFuer, p.kasse) ? txt(g.kasseAnschrift) : ''; }
  var zeitGilt = function (g) { return g.art !== 'leistung' && !!WO[g.wo] && !/^(heim|hospiz)$/.test(g.wo); };
  // Pflegewerte für den Tag aus der einen Regel im Check (src/rules.js); ohne Tag zählt heute
  function werte(tag) { var m = /^(\d{4})-(\d{2})/.exec(String(tag || '')); return R().pflegeWerte(m ? +m[1] + (+m[2] - 1) / 12 : null); }
  function pg1Neu(g, tag) { return g.art === 'leistung' && g.pflegegrad === '1' && werte(tag).neu; }
  // [id, Antworten, nur wenn(g, tag)]
  var pruefung = function (g) { return g.art !== 'leistung'; }; // Begutachtung: nicht, wenn es nur um die Leistung geht
  var FRAGEN = [['art', ['erst', 'hoeher', 'leistung']], ['pflegegrad', ['1', '2', '3', '4', '5'], function (g) { return g.art === 'leistung'; }], ['pg1Bestand', ['ja', 'nein'], pg1Neu], ['versicherung', ['gesetzlich', 'privat', 'keine']], ['schreibt', Object.keys(SCHREIBT)], ['wo', Object.keys(WO)],
    ['weiter', ['ja', 'nein'], function (g) { return pruefung(g) && (g.wo === 'krankenhaus' || g.wo === 'reha'); }], ['palliativ', ['ja', 'nein'], function (g) { return pruefung(g) && g.wo === 'zuhause'; }],
    ['pflegezeit', ['ja', 'nein'], zeitGilt], ['familienpflegezeit', ['ja', 'nein'], zeitGilt]];
  function wert(g, q, tag) { return (!q[2] || q[2](g, tag)) && q[1].indexOf(g[q[0]]) >= 0 ? g[q[0]] : ''; }
  function gw(g, id) { return wert(g, FRAGEN.filter(function (q) { return q[0] === id; })[0]); }

  function frisch(stand, tag) { var a = String(stand || ''), b = String(tag || ''); return /^\d{4}-\d{2}-\d{2}$/.test(a) && /^\d{4}-\d{2}-\d{2}$/.test(b) && a <= b && a.slice(0, 7) === b.slice(0, 7); }
  function bestaetige(a, i, tag) { var p = (a.personen || [])[i]; if (p) (p.pg = p.pg || {}).stand = tag; }

  // Anderer Mensch auf derselben Karte: sein Antrag ist weg. Andere Person auf der ersten Karte: „Hast du die Vollmacht?“ meinte den alten Menschen und wird neu gefragt
  var BEREICHE = [{ bereich: 'pg', alt: function (a) { return (a.personen || []).map(function (p) { return p.pg; }); }, weg: function (a, w) { var ich = (a.personen || [])[0] || {}; (a.personen || []).forEach(function (p) { if (w.karten.indexOf(p.id) >= 0) delete p.pg; else if (p.pg && w.karten.indexOf(ich.id) >= 0) delete p.pg.vertreterIch; }); } }];
  function aufraeumen(a) { return PS().aufraeumen(a, BEREICHE); }
  function gueltige(a) { return PS().passend(a, BEREICHE); }

  function formulare(a) { return (a.personen || []).map(function (p, i) { return { vordruck: 'PG', person: i }; }).filter(function (f) { return (a.personen[f.person].pg || {}).antrag === 'ja'; }); }
  function name(p) { return txt(p.vor) && txt(p.nach) ? txt(p.vor) + ' ' + txt(p.nach) : ''; }
  function anschrift(p) { return txt(p.str) && txt(p.nr) && A().plz(p.plz) && txt(p.ort) ? [txt(p.str) + ' ' + txt(p.nr), A().plz(p.plz) + ' ' + txt(p.ort)] : null; }
  // Alle Personen der Akte wohnen zusammen: Anschrift der antragstellenden Person, außer sie hat keinen festen Wohnsitz
  function haus(a, i) { var ich = (a.personen || [])[0] || {}, post = (((a.personen || [])[i || 0] || {}).pg || {}).post; return (ich.jn || {}).keinWohnsitz === 'ja' ? anschrift(post || {}) : anschrift(ich); }
  function andere(g) { return /^(vormund|pflegeeltern|bevollmaechtigt|betreuer)$/.test(gw(g, 'schreibt')); }
  function vertreter(a, i) {
    var g = a.personen[i].pg || {}, ich = { p: a.personen[0], an: haus(a, i) }; if (!gw(g, 'schreibt') || g.schreibt === 'selbst') return null;
    if (i && andere(g) && g.vertreterIch === 'ja') return ich;
    var v = g.vertreter || {}; if (txt(v.vor) || txt(v.nach)) return { p: v, an: anschrift(v) };
    // Eigenes Kind: Person 1. Kind der Partnerin, Enkel, Pflegekind, Vormund, Vollmacht, Betreuung oder Person 1 selbst: fragen, nie jemanden als Absender annehmen
    return i && g.schreibt === 'eltern' && a.personen[i].rolle === 'kind' && a.personen[i].beziehung === 'leiblich' ? ich : { p: {}, an: null };
  }
  // Entlastungsbetrag nur mit vorhandenem Pflegegrad; Pflegegeld und Pflegedienst erst ab Pflegegrad 2
  // Warum es den Entlastungsbetrag trotz Pflegegrad nicht gibt: '' = möglich, 'heim' (nur häusliche Pflege), 'ende' (Übergang für Pflegegrad 1 vorbei), 'neu' (Pflegegrad 1 erst nach dem Stichtag oder noch nicht beantwortet)
  function ohneEntl(g, tag) { return /^(heim|hospiz)$/.test(g.wo) ? 'heim' : !pg1Neu(g, tag) ? '' : werte(tag).entlAb > 1 ? 'ende' : g.pg1Bestand === 'ja' ? '' : 'neu'; }
  function moeglich(g, k, tag) {
    if (k === 'entl') return g.art === 'leistung' && !ohneEntl(g, tag);
    if (g.art !== 'leistung' || g.pflegegrad !== '1') return true;
    return !/^(geld|sach|kombi)$/.test(k) && !(k === 'heim' && pg1Neu(g, tag) && g.pg1Bestand !== 'ja');
  }
  function leistungen(g, tag) { var l = Array.isArray(g.leistungen) ? g.leistungen : [], w = Object.keys(LEISTUNG).filter(function (k) { return l.indexOf(k) >= 0 && moeglich(g, k, tag); }); return w.length ? w : l.indexOf('offen') >= 0 ? ['offen'] : []; }
  function mitGeld(g) { return leistungen(g).some(function (k) { return k === 'geld' || k === 'kombi'; }); }

  // Offene Angaben: [{ id, seite, person, grund? }]
  function fehlende(a, tag) {
    var aus = PS().offene(a, BEREICHE); a = PS().passend(a, BEREICHE, true); var K = A(), l = formulare(a); if (!l.length) return aus.concat({ id: 'antrag', seite: 'pgWer' });
    l.forEach(function (f) {
      var i = f.person, p = a.personen[i], g = p.pg, dazu = function (id, seite, grund) { var x = { id: id, seite: seite, person: i }; if (grund) x.grund = grund; aus.push(x); }, x = K.alter(p.geb, tag);
      ['vor', 'nach'].forEach(function (k) { if (!txt(p[k])) dazu(k, 'person'); }); if (!K.datumLage(p.geb, 'vor', tag)) dazu('geb', 'person');
      if (!haus(a, i)) dazu(((a.personen[0] || {}).jn || {}).keinWohnsitz === 'ja' ? 'post' : 'anschrift', 'person'); if (!frisch(g.stand, tag)) dazu('stand', 'pgAntrag', g.stand ? 'veraltet' : ''); if (g.versicherung === 'keine') { dazu('versicherung', 'pgAntrag', 'pruefen'); aus[aus.length - 1].weiter = true; return; } // keine Pflegeversicherung: Hinweis statt weiterer Fragen
      if (!txt(p.kasse)) dazu('kasse', 'kasse'); if (!txt(g.vnr) && g.vnrUnbekannt !== true) dazu('vnr', 'pgAntrag');
      FRAGEN.forEach(function (q) { if ((!q[2] || q[2](g, tag)) && !wert(g, q, tag)) dazu(q[0], 'pgAntrag'); });
      if (!leistungen(g, tag).length) dazu('leistungen', 'pgAntrag');
      var v = vertreter(a, i), ich = a.personen[0]; if (v && v.p === ich) ['vor', 'nach'].forEach(function (k) { if (!txt(ich[k]) && !aus.some(function (y) { return y.id === k && y.person === 0; })) aus.push({ id: k, seite: 'person', person: 0 }); }); // Anschrift fehlt: steht schon oben
      else if (v && i && andere(g) && !name(v.p) && g.vertreterIch !== 'nein') dazu('vertreterIch', 'pgAntrag'); else if (v && (!name(v.p) || !v.an)) dazu('vertreter', 'pgAntrag');
      if (x !== null && gw(g, 'schreibt') && !darf(g, x)) dazu('schreibt', 'pgAntrag', 'widerspruch'); // unter 18: Eltern, Vormund, Pflegeeltern, ab 15 auch selbst. Erwachsene: selbst, mit Vollmacht oder rechtliche Betreuung (§ 1814 BGB: nur Volljährige)
      if (gw(g, 'wo') === 'heim' && !txt(g.heimAnschrift)) dazu('heimAnschrift', 'pgAntrag');
      if (gw(g, 'versicherung') === 'gesetzlich' && (p.jn || {}).gesetzlich === 'nein') { dazu('versicherung', 'pgAntrag', 'widerspruch'); dazu('gesetzlich', 'pgAntrag', 'widerspruch'); } // beide Seiten zeigen, eine davon stimmt nicht
    });
    return aus;
  }

  // Gründe für die schnellere Begutachtung: nur, was die Person selbst angegeben hat. Ohne ausdrücklichen Grund kein Satz dazu
  function eilig(g) {
    var wo = gw(g, 'wo'), palliativ = gw(g, 'palliativ') === 'ja', gruende = [];
    if (gw(g, 'weiter') === 'ja') gruende.push('Begutachtung in der Einrichtung für die Versorgung danach nötig');
    if (wo === 'hospiz') gruende.push('Aufenthalt in einem Hospiz'); if (palliativ) gruende.push('ambulante palliative Versorgung');
    if (gw(g, 'pflegezeit') === 'ja') gruende.push('Pflegezeit beim Arbeitgeber der pflegenden Person angekündigt'); if (gw(g, 'familienpflegezeit') === 'ja') gruende.push('Familienpflegezeit mit dem Arbeitgeber der pflegenden Person vereinbart');
    if (!gruende.length) return null;
    var zehn = wo === 'zuhause' && !palliativ; return { gruende: gruende, absatz: zehn ? 6 : 5, tage: zehn ? 10 : 5 };
  }

  // Schreiben: { absender, empfaenger, betreff, bezug, absaetze, gruss, anlagen, offen }. null, solange eine Pflichtangabe fehlt (kein halber Antrag)
  function brief(a, tag, i) {
    if (fehlende(a, tag).some(function (f) { return f.person === i || f.id === 'personGewechselt'; })) return null; a = gueltige(a); var p = a.personen[i] || {}, g = p.pg || {}; if (g.antrag !== 'ja') return null;
    var v = vertreter(a, i), an = haus(a, i), ges = g.versicherung === 'gesetzlich', hoeher = g.art === 'hoeher', nur = g.art === 'leistung', n = name(p), e = eilig(g), l = leistungen(g, tag), s = ['Sehr geehrte Damen und Herren,']; if (v && (!name(v.p) || !v.an)) return null; // Name von Person 1 fehlt
    var fuer = v ? { eltern: 'für mein Kind ' + n, vormund: 'als Vormund für ' + n, pflegeeltern: 'als Pflegeperson (§ 1688 BGB) für ' + n, bevollmaechtigt: 'mit Vollmacht für ' + n, betreuer: 'als rechtliche Betreuung für ' + n }[g.schreibt] + ' ' : '';
    if (nur) {
      var ohneE = l.filter(function (k) { return k !== 'entl' && k !== 'offen'; }), hat = v ? n + ' hat Pflegegrad ' + g.pflegegrad + '. ' : 'ich habe Pflegegrad ' + g.pflegegrad + '. ', vonWem = ges ? 'der sozialen Pflegeversicherung nach dem SGB XI' : 'der privaten Pflegepflichtversicherung';
      s.push(hat + (ohneE.length || l[0] === 'offen' ? 'Hiermit beantrage ich ' + fuer + (ohneE.length ? 'folgende Leistungen ' + vonWem + ': ' + ohneE.map(function (k) { return LEISTUNG[k]; }).join(', ') + '.' : 'die Leistungen ' + vonWem + ', die mit diesem Pflegegrad möglich sind.') : 'Es geht ' + (v ? fuer : '') + 'um den Entlastungsbetrag.'));
      if (l[0] === 'offen') s.push('Welche Leistungen gewünscht sind, ist noch offen. Bitte beraten Sie mich dazu.');
      if (l.indexOf('entl') >= 0) s.push((ohneE.length ? 'Auch der ' : 'Der ') + 'Entlastungsbetrag' + (ges ? ' (§ 45b SGB XI)' : '') + ' soll genutzt werden. Bitte teilen Sie mir mit, wie ich die Belege einreiche.' + (pg1Neu(g, tag) ? ' Pflegegrad 1 bestand schon am 31.12.2026. Bitte teilen Sie mir auch mit, wie lange der Entlastungsbetrag noch möglich ist.' : ''));
      s.push('Der Pflegegrad soll gleich bleiben. Eine Höherstufung beantrage ich nicht.');
      if (g.wo !== 'zuhause') s.push((v ? n + ' ist zurzeit ' : 'Ich bin zurzeit ') + WO[g.wo] + (g.wo === 'heim' ? ': ' + txt(g.heimAnschrift) : '') + '.');
      s.push('Bitte bestätigen Sie mir den Eingang dieses Schreibens' + (!ohneE.length && l[0] !== 'offen' ? '.' : ' und schicken Sie mir ' + (ges ? 'den Bescheid.' : 'Ihre Entscheidung.'))); // nur Entlastungsbetrag: kein Antrag, also kein Bescheid
    } else {
    s.push('hiermit beantrage ich ' + fuer + (ges ? 'Leistungen der sozialen Pflegeversicherung nach dem SGB XI' : 'Leistungen aus der privaten Pflegepflichtversicherung') + (hoeher ? ' und die Einstufung in einen höheren Pflegegrad.' : ' und die Feststellung des Pflegegrades.'));
    s.push(l[0] !== 'offen' ? 'Gewünscht: ' + l.map(function (k) { return LEISTUNG[k]; }).join(', ') + '.' : 'Welche Leistungen gewünscht sind, teile ich nach der Entscheidung mit. Bitte beraten Sie mich dazu.');
    if (g.wo !== 'zuhause') s.push((v ? n + ' ist zurzeit ' : 'Ich bin zurzeit ') + WO[g.wo] + (g.wo === 'heim' ? ': ' + txt(g.heimAnschrift) : '') + '.');
    if (e) s.push('Bitte lassen Sie die Begutachtung beschleunigt durchführen' + (ges ? ' (§ 18a Abs. ' + e.absatz + ' SGB XI)' : '') + '. Grund: ' + e.gruende.join('; ') + '.');
    if (txt(g.termin)) s.push('Kontakt für den Termin der Begutachtung: ' + txt(g.termin) + '.');
    s.push('Bitte senden Sie mir eine Bestätigung über den Eingang dieses Antrags und mit ' + (ges ? 'dem Bescheid' : 'Ihrer Entscheidung') + ' das vollständige Gutachten zu.');
    }
    return { absender: v ? [name(v.p)].concat(v.an) : [n].concat(an), empfaenger: [(ges ? 'Pflegekasse bei: ' : 'Private Pflegepflichtversicherung: ') + txt(p.kasse)].concat(kasseAn(p) ? [kasseAn(p)] : []),
      betreff: nur ? (l.join() === 'entl' ? 'Entlastungsbetrag bei Pflegegrad ' : 'Antrag auf Leistungen der Pflegeversicherung bei Pflegegrad ') + g.pflegegrad : hoeher ? 'Antrag auf einen höheren Pflegegrad' : 'Antrag auf Leistungen der Pflegeversicherung und Feststellung des Pflegegrades',
      bezug: 'Versicherte Person: ' + n + ', geboren am ' + A().datumLage(p.geb, 'vor', tag) + (txt(g.vnr) ? ', Versichertennummer ' + txt(g.vnr) : '') + (v ? ', wohnhaft ' + an.join(', ') : ''),
      absaetze: s, gruss: 'Mit freundlichen Grüßen', anlagen: g.schreibt === 'bevollmaechtigt' ? ['Kopie der Vollmacht'] : g.schreibt === 'betreuer' ? ['Kopie des Betreuerausweises'] : g.schreibt === 'vormund' ? ['Kopie der Bestallungsurkunde'] : g.schreibt === 'pflegeeltern' ? ['Nachweis über das Pflegeverhältnis'] : [], offen: vonHand(a, i, tag) };
  }
  function vonHand(a, i, tag) {
    a = gueltige(a);
    var x = A().alter((a.personen[i] || {}).geb, tag || new Date().toISOString().slice(0, 10)), g = (a.personen[i] || {}).pg || {}, aus = ['ortDatum', 'unterschrift'], l = leistungen(g, tag), hat = function (re) { return l.some(function (k) { return re.test(k); }); }, entl = hat(/^entl$/), pg1 = pg1Neu(g, tag);
    // Geld gibt es erst ab dem Monat, in dem der Antrag bei der Kasse ist (§ 33 Abs. 1 SGB XI). Für den Entlastungsbetrag gilt das nicht (§ 45b Abs. 2): allein oder mit Beratung kein „Sofort abschicken“, gemischt nur für die anderen Leistungen
    var eilt = hat(/^(geld|sach|kombi|heim|offen)$/);
    if (g.art !== 'leistung' || !l.length || (eilt && !entl)) aus.push('sofortAbschicken');
    else if (eilt) { if (hat(/^(geld|sach|kombi)$/)) aus.push('sofortGeldDienst'); if (hat(/^heim$/)) aus.push('sofortHeim'); }
    if (g.schreibt === 'pflegeeltern') aus.push('nachweisPflege', 'pflegeelternHinweis'); if (g.schreibt === 'selbst' && x !== null && x < 18) aus.push('selbstAb15'); if (!kasseAn(a.personen[i] || {})) aus.push('offen:kasseAnschrift'); if (!txt(g.termin) && g.art !== 'leistung') aus.push('offen:termin'); if (entl) aus.push('entlBelege'); if (entl && pg1) aus.push('entlPg1'); if (pg1 && hat(/^heim$/)) aus.push('heimPg1'); if (!txt(g.vnr)) aus.push('vnr'); // offen: freiwillig, SoLo kann es eintragen
    if (g.art === 'hoeher') aus.push('bisherigerPflegegrad'); if (g.schreibt === 'bevollmaechtigt') aus.push('vollmacht'); if (g.schreibt === 'betreuer') aus.push('betreuerausweis'); if (g.schreibt === 'vormund') aus.push('bestallungsurkunde'); if (g.wo === 'heim' && mitGeld(g)) aus.push('pflegegeldImHeim'); // Pflegegeld ist für die Pflege zu Hause (§ 37 SGB XI)
    if (hat(/^kombi$/) || (hat(/^geld$/) && hat(/^sach$/))) aus.push('kombiBindung'); else if (hat(/^geld$/) && !/^(heim|hospiz)$/.test(g.wo)) aus.push('geldBeratung'); // bei Kombination ist die Beratung freiwillig (§ 37 Abs. 3)
    if (mitGeld(g)) aus.push('konto'); return aus.concat('formularDerKasse'); // die Kasse schickt danach meist ihr eigenes Formular: dafür das Datenblatt
  }

  // Für das Formular, das die Pflegekasse danach schickt: { zeilen: [{ gruppe, name, wert }], fehlt }
  function datenblatt(a, privat, tag) {
    var roh = a; a = gueltige(a); var z = [], K = A(), pr = K.privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }, ich = (a.personen || [])[0] || {}, an, gruppe = '', alleF = formulare(a), t = function (n, v) { v = txt(v); if (v) z.push({ gruppe: gruppe, name: n, wert: v }); };
    alleF.forEach(function (f) {
      var p = a.personen[f.person], g = p.pg, v = vertreter(a, f.person), l = leistungen(g, tag), neu = frisch(g.stand, tag), q = (pr.personen || {})[p.id] || {}, zu = alleF.length > 1 ? ' (' + name(p) + ')' : '';
      an = haus(a, f.person); gruppe = 'Pflegebedürftige Person' + zu; t('Nachname', p.nach); t('Vorname', p.vor); t('Geburtsname', p.geburtsname); t('Geburtsdatum', K.datumLage(p.geb, 'vor', tag)); t('Geschlecht', { w: 'weiblich', m: 'männlich', d: 'divers' }[q.geschlecht]);
      t('Familienstand', { eingetragen: 'eingetragene Lebenspartnerschaft', getrennt: 'getrennt lebend', aufgehoben: 'Lebenspartnerschaft aufgehoben' }[p.familienstand] || (K.FAM.indexOf(p.familienstand) >= 0 ? p.familienstand : ''));
      if (an) t('Anschrift', an.join(', ')); t('Telefon', p.tel); if (gw(g, 'versicherung') === 'keine') { t('Versicherung', 'keine'); return; } // ohne Pflegeversicherung gibt es keinen Antrag: nichts von früheren Antworten
      t('Kranken- und Pflegekasse', p.kasse); t('Versicherung', gw(g, 'versicherung')); t('Versichertennummer', g.vnr);
      gruppe = 'Antrag' + zu; t('Art', { erst: 'erster Antrag', hoeher: 'höherer Pflegegrad', leistung: 'Leistung bei vorhandenem Pflegegrad' }[gw(g, 'art')]); t('Pflegegrad', gw(g, 'pflegegrad')); if (pg1Neu(g, tag)) t('Pflegegrad 1 schon am 31.12.2026', g.pg1Bestand); if (l.length) t('Gewünschte Leistungen', l[0] === 'offen' ? 'noch offen' : l.map(function (k) { return LEISTUNG[k]; }).join(', ')); if (neu) { t('Aufenthalt zurzeit', WO[gw(g, 'wo')]); if (gw(g, 'wo') === 'heim') t('Anschrift des Heims', g.heimAnschrift); t('Begutachtung in der Einrichtung nötig', gw(g, 'weiter')); t('Ambulante palliative Versorgung', gw(g, 'palliativ')); t('Pflegezeit angekündigt', gw(g, 'pflegezeit')); t('Familienpflegezeit vereinbart', gw(g, 'familienpflegezeit')); } if (g.art !== 'leistung') t('Kontakt für den Termin', g.termin);
      if (v) { gruppe = 'Vertretung' + zu; t('Name', name(v.p)); t('Art der Vertretung', SCHREIBT[g.schreibt]); if (v.an) t('Anschrift', v.an.join(', ')); t('Telefon', v.p.tel); }
      if (p === ich && K.iban(pr.iban) && mitGeld(g)) { gruppe = 'Konto für Pflegegeld' + zu; t('Kontoinhaber', txt(pr.inhaber) || name(ich)); t('IBAN', K.iban(pr.iban)); } // Konto nur bei der Person, der es gehört
    });
    return { zeilen: z, fehlt: fehlende(roh, tag) };
  }
  return { moeglich: moeglich, ohneEntl: ohneEntl, pg1Neu: pg1Neu, FRAGEN: FRAGEN, LEISTUNG: LEISTUNG, WO: WO, formulare: formulare, fehlende: fehlende, brief: brief, vonHand: vonHand, datenblatt: datenblatt, eilig: eilig, gueltige: gueltige, aufraeumen: aufraeumen, bestaetige: bestaetige };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PflegegradAntrag;
