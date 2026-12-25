// Befreiung vom Rundfunkbeitrag oder Ermäßigung (bundesweit, § 4 RBStV) aus der Haushaltsakte. Auftrag David 25.12.2026.
// Der Beitragsservice bietet keine leere PDF-Datei an: Der Antrag wird auf rundfunkbeitrag.de online ausgefüllt, ausgedruckt, unterschrieben und mit Kopie des Nachweises
// per Post geschickt. Deshalb datenblatt() in genau der Reihenfolge des Online-Formulars (alle Zweige gelesen am 25.12.2026, nichts abgesendet; docs/VORDRUCKE-LAENDER.md).
// Regeln: Nur mit Bescheid („Bitte stellen Sie keinen Antrag, wenn der erforderliche Nachweis noch nicht vorliegt“). Der Grund wird ausdrücklich gewählt, nie aus Akte,
// Check oder einem laufenden Antrag geschlossen. Offene Frage nie „nein“; nie Unterschrift.
// Zwei Härtefälle stehen nicht im Online-Formular und gehen als formloser Antrag (schreiben()): Verzicht auf eine bewilligte Leistung und Studierende ohne BAföG-Anspruch.
//   Quellen (gelesen 25.12.2026): § 4 Abs. 6 („gesonderter Antrag“) und Abs. 7 RBStV, gesetze-bayern.de/Content/Document/RBeitrStV-4; rundfunkbeitrag.de, Seiten „Empfänger von Sozialleistungen“ und „Informationen für Studierende“
// Stand: Grund und Bescheid gelten nur im Kalendermonat der Bestätigung (rf.stand, bestaetige()); danach eine Frage und kein Datenblatt.
//   a.rf = { wer: personen[].id (wer die Leistung bekommt), grund, nachweis: ja | nein, beiEltern, knapp, verzicht, studGrund, beduerftig, stand, angemeldet: ja | nein, beitragsnummer, zusatz }
var RundfunkAntrag = (function () {
  'use strict';
  /* global Akte */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; };
  var BESCHEID = 'Bewilligungsbescheid oder Bescheinigung der Behörde (mit Name, Leistung und Zeitraum)', RF = 'Schwerbehindertenausweis mit Merkzeichen RF (Vorder- und Rückseite) oder Bescheinigung der Behörde über das Merkzeichen RF';
  var S = 'aus sozialen Gründen', G = 'aus gesundheitlichen Gründen', W = 'weitere Leistungen', H = 'besonderer Härtefall'; // H: nur als Schreiben
  // [Kennung, Bereich, Auswahl im Formular (wörtlich), Nachweis, Zusatzfrage, zweite Auswahl unter „weitere Leistungen“, Ermäßigung statt Befreiung]
  var GRUENDE = [
    ['ggeld', S, 'Grundsicherungsgeld (früher Bürgergeld)', BESCHEID], ['bafoeg', S, 'Bafög', BESCHEID, 'beiEltern'], ['hlu', S, 'Sozialhilfe', BESCHEID], ['asylblg', S, 'Asylbewerberleistung', BESCHEID], ['gsa', S, 'Grundsicherung', BESCHEID],
    ['bab', S, 'Berufsausbildungsbeihilfe (BAB)', BESCHEID, 'beiEltern'], ['ausbildungsgeld', S, 'Ausbildungsgeld (SGB III)', BESCHEID, 'beiEltern'],
    ['hilfePflege', S, W, BESCHEID, null, 'Hilfe zur Pflege (SGB XII oder BVG)'], ['jugendhilfe', S, W, BESCHEID, null, 'nach SGB VIII (Kinder- und Jugendhilfe)'], ['lag', S, W, BESCHEID, null, 'Pflegezulagen nach LAG'], ['blindenhilfe', S, W, BESCHEID, null, 'Blindenhilfe (SGB XII)'],
    ['knapp', S, W, 'Bescheid, mit dem die Leistung wegen zu hohen Einkommens abgelehnt wurde', 'knapp', 'keine der sozialen Leistungen wegen einer Einkommensüberschreitung (Härtefall)'],
    ['verzicht', H, 'Härtefall: Verzicht auf eine bewilligte Sozialleistung', 'Bewilligungsbescheid der Sozialbehörde und die schriftliche Verzichtserklärung', 'verzicht'], ['studium', H, 'Härtefall: Studierende ohne BAföG-Anspruch', 'Bescheid oder Bestätigung der Behörde, dass kein BAföG gezahlt wird', 'beduerftig'],
    ['blind60', G, 'Blinde oder sehbehinderte Menschen mit einem Grad der Behinderung von wenigstens 60', RF, null, null, true], ['gdb80', G, 'Behinderte Menschen mit einem Grad der Behinderung von wenigstens 80', RF, null, null, true], ['gehoerlos', G, 'Hörgeschädigte oder gehörlose Menschen', RF, null, null, true],
    ['taubblind', G, 'taubblinde Menschen', 'Ärztliche Bescheinigung, Bescheinigung des Versorgungsamts oder Schwerbehindertenausweis mit Merkzeichen TBl oder mit Bl und Gl'], ['sonderfuersorge', G, 'Sonderfürsorgeberechtigte', 'Bescheinigung über die Feststellung „Sonderfürsorgeberechtigte“']
  ];
  var STUDIUM = { zweitstudium: 'Zweitstudium (§ 7 Abs. 2 BAföG)', fachwechsel: 'Wechsel des Studienfachs (§ 7 Abs. 3 BAföG)', alter: 'Altersgrenze überschritten (§ 10 Abs. 3 BAföG)', dauer: 'Förderungshöchstdauer überschritten (§ 15a BAföG)', leistung: 'Leistungsnachweis nicht erbracht (§ 48 BAföG)' };
  // Zusatzfrage → Antwort, mit der ein Antrag möglich ist. verzicht: bei der Behörde schriftlich verzichtet (§ 46 Abs. 1 SGB I). beduerftig: Einkommen nach Wohnkosten und Krankenkasse unter
  // dem Regelsatz oder um weniger als den Rundfunkbeitrag darüber
  var NOETIG = { beiEltern: 'nein', knapp: 'ja', verzicht: 'ja', beduerftig: 'ja' };
  var FAMTEXT = { ledig: 'ledig', verheiratet: 'verheiratet', eingetragen: 'eingetragene Lebenspartnerschaft', geschieden: 'geschieden', verwitwet: 'verwitwet', getrennt: 'getrennt lebend' };
  var AN = 'ARD ZDF Deutschlandradio Beitragsservice, 50656 Köln'; // Infobroschüre „Befreiung & Ermäßigung“, Stand Dezember 2025
  var ONLINE = 'https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/formulare/befreiung-oder-ermaessigung-beantragen';

  function rf(a) { return a.rf || {}; }
  function grund(a) { return GRUENDE.filter(function (g) { return g[0] === rf(a).grund; })[0] || null; }
  // Wer beantragt: die Person mit dem Bescheid. Allein im Haushalt ist es klar, sonst wird gefragt
  function wer(a) { var l = a.personen || [], i = l.length === 1 ? 0 : l.map(function (p) { return p.id; }).indexOf(rf(a).wer); return i >= 0 && (l.length === 1 || rf(a).wer) ? { p: l[i], i: i } : null; }
  function nummer(v) { var t = txt(v).replace(/\s/g, ''); return /^\d{9}$/.test(t) ? t : ''; } // Beitragsnummer: 9-stellig; das 10- oder 15-stellige Aktenzeichen ist etwas anderes
  function weg(a) { var g = grund(a); return !g ? '' : g[1] === H ? 'schreiben' : 'online'; }
  function frisch(stand, tag) { var s = String(stand || ''), t = String(tag || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) && /^\d{4}-\d{2}-\d{2}$/.test(t) && s <= t && s.slice(0, 7) === t.slice(0, 7); }
  function bestaetige(a, tag) { (a.rf = a.rf || {}).stand = tag; }
  // Kein Antrag möglich: 'nachweis' (noch kein Bescheid) oder die Zusatzfrage zum Grund (z. B. BAföG, aber bei den Eltern). 'keineWohnung': Der Beitrag fällt je Wohnung an
  function sperre(a) { var g = grund(a), r = rf(a); if (jn((((a.personen || [])[0] || {}).jn || {}).keinWohnsitz) === 'ja') return 'keineWohnung'; if (r.nachweis === 'nein') return 'nachweis'; return g && g[4] && jn(r[g[4]]) && r[g[4]] !== NOETIG[g[4]] ? g[4] : ''; }
  function bereit(a, tag) { var g = grund(a), r = rf(a); return !!g && !sperre(a) && frisch(r.stand, tag) && r.nachweis === 'ja' && (!g[4] || r[g[4]] === NOETIG[g[4]]) && (g[0] !== 'studium' || !!STUDIUM[r.studGrund]); }
  // § 4 Abs. 7 Satz 4 RBStV: Namen der weiteren volljährigen Bewohner. offen = Alter unbekannt oder mehr Menschen in der Wohnung als erfasst
  function mitbewohner(a, tag, w) {
    var l = (a.personen || []).filter(function (p, i) { return i !== w.i; }), voll = l.filter(function (p) { var x = A().alter(p.geb, tag); return x !== null && x >= 18; }), n = txt(a.personenWohnung);
    return { namen: voll.filter(function (p) { return txt(p.vor) && txt(p.nach); }).map(function (p) { return txt(p.vor) + ' ' + txt(p.nach); }), offen: l.some(function (p) { return A().alter(p.geb, tag) === null; }) || voll.some(function (p) { return !txt(p.vor) || !txt(p.nach); }) || !/^\d+$/.test(n) || +n !== (a.personen || []).length };
  }

  // [{ id, seite, person?, grund? }]; grund 'sperre' = so ist kein Antrag möglich
  function fehlende(a, tag) {
    var aus = [], K = A(), r = rf(a), g = grund(a), w = wer(a), ich = (a.personen || [])[0] || {}, dazu = function (id, seite, i, gr) { var x = { id: id, seite: seite }; if (i != null) x.person = i; if (gr) x.grund = gr; aus.push(x); };
    if (!g) dazu('grund', 'rfGrund'); if (!w) dazu('wer', 'rfGrund'); if (!jn(r.nachweis)) dazu('nachweis', 'rfGrund'); if (g && g[4] && !jn(r[g[4]])) dazu(g[4], 'rfGrund'); if (g && g[0] === 'studium' && !STUDIUM[r.studGrund]) dazu('studGrund', 'rfGrund'); if (!frisch(r.stand, tag)) dazu('stand', 'rfGrund', null, r.stand ? 'veraltet' : ''); if (sperre(a)) dazu(sperre(a), 'rfGrund', null, 'sperre');
    if (!jn(r.angemeldet)) dazu('angemeldet', 'rfKonto'); if (r.angemeldet === 'ja' && !nummer(r.beitragsnummer)) dazu('beitragsnummer', 'rfKonto');
    if (w) { ['vor', 'nach'].forEach(function (k) { if (!txt(w.p[k])) dazu(k, 'person', w.i); }); if (!K.datumLage(w.p.geb, 'vor', tag)) dazu('geb', 'person', w.i); }
    if (sperre(a) !== 'keineWohnung') ['plz', 'ort', 'str', 'nr'].forEach(function (k) { if (k === 'plz' ? !K.plz(ich.plz) : !txt(ich[k])) dazu(k, 'person', 0); });
    return aus;
  }
  function anrede(a, privat, p) { var pr = A().privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || {}; return { w: 'Frau', m: 'Herr', k: 'keine Angabe' }[((pr.personen || {})[p.id] || {}).geschlecht] || ''; } // „divers“ steht nicht zur Auswahl → selbst wählen
  // Leer, solange Grund, Nachweis oder Person fehlen: ohne sie wäre es kein Antrag
  function datenblatt(a, privat, tag) {
    var aus = [], K = A(), r = rf(a), g = grund(a), w = wer(a), ich = (a.personen || [])[0] || {}, grp = '', t = function (n, v) { v = txt(v); if (v) aus.push({ gruppe: grp, name: n, wert: v }); }; if (!bereit(a, tag) || !w) return aus; var m = mitbewohner(a, tag, w);
    grp = 'Allgemeine Angaben'; if (g[1] === H) { t('Befreiung als besonderer Härtefall', g[2]); t('Grund', STUDIUM[g[0] === 'studium' ? r.studGrund : '']); } else { t('Ich möchte befreit oder ermäßigt werden', g[1]); t(g[6] ? 'Ermäßigung, weil ich zu diesem Personenkreis gehöre' : g[1] === G ? 'Befreiung, weil ich zu diesem Personenkreis gehöre' : 'Befreiung, weil ich diese Leistung erhalte', g[2]); t('Weitere Leistung', g[5]); if (g[4] === 'beiEltern') t('Ich wohne bei meinen Eltern', r.beiEltern); }
    grp = 'Persönliche Daten'; t('Schon mit einer Wohnung angemeldet', jn(r.angemeldet)); if (r.angemeldet === 'ja') t('Beitragsnummer', nummer(r.beitragsnummer)); t('Anrede', anrede(a, privat, w.p)); t('Vorname', w.p.vor); t('Nachname', w.p.nach); t('Geburtsdatum', K.datumLage(w.p.geb, 'vor', tag));
    t('PLZ', K.plz(ich.plz)); t('Ort', ich.ort); t('Straße', ich.str); t('Hausnummer', ich.nr); t('Adresszusatz (freiwillig)', r.zusatz); t('Familienstand (freiwillig)', FAMTEXT[w.p.familienstand]);
    grp = 'Zum Abschicken'; t('Weitere volljährige Personen in der Wohnung', m.namen.join(', ')); t('Kopie beilegen, kein Original', g[3]); t('An', AN);
    return aus;
  }
  // Formloser Antrag für die beiden Härtefälle: { an, betreff, absaetze }; null, solange Angaben fehlen oder das Online-Formular gilt
  function schreiben(a, privat, tag) {
    if (weg(a) !== 'schreiben' || fehlende(a, tag).length) return null; var r = rf(a), g = grund(a), w = wer(a), ich = a.personen[0], K = A(), m = mitbewohner(a, tag, w), ab = ['Sehr geehrte Damen und Herren,'];
    ab.push('hiermit beantrage ich die Befreiung von der Rundfunkbeitragspflicht als besonderer Härtefall (§ 4 Abs. 6 Rundfunkbeitragsstaatsvertrag).');
    ab.push(g[0] === 'verzicht' ? 'Mir wurde eine Sozialleistung bewilligt, die zur Befreiung berechtigt. Auf diese Leistung habe ich gegenüber der Sozialbehörde schriftlich verzichtet (§ 46 Abs. 1 SGB I).'
      : 'Ich studiere und erhalte kein BAföG. Grund: ' + STUDIUM[r.studGrund] + '. Mein Einkommen liegt nach Abzug der Wohnkosten und der Krankenkassenbeiträge unter dem Regelsatz der Hilfe zum Lebensunterhalt oder überschreitet ihn um weniger als die Höhe des Rundfunkbeitrags.');
    ab.push('Meine Angaben: ' + txt(w.p.vor) + ' ' + txt(w.p.nach) + ', geboren am ' + K.datumLage(w.p.geb, 'vor', tag) + ', ' + txt(ich.str) + ' ' + txt(ich.nr) + ', ' + K.plz(ich.plz) + ' ' + txt(ich.ort) + '. ' + (r.angemeldet === 'ja' ? 'Beitragsnummer: ' + nummer(r.beitragsnummer) + '.' : 'Ich bin noch nicht mit einer Wohnung angemeldet.'));
    if (m.namen.length) ab.push('Weitere volljährige Personen in der Wohnung: ' + m.namen.join(', ') + '.');
    ab.push('Als Kopie lege ich bei: ' + g[3] + (g[0] === 'studium' ? ' sowie Nachweise über Einkommen, Wohnkosten und Krankenkassenbeiträge' : '') + '.'); ab.push('Mit freundlichen Grüßen');
    return { an: AN, betreff: 'Antrag auf Befreiung von der Rundfunkbeitragspflicht (besonderer Härtefall)', absaetze: ab };
  }
  function vonHand(a, privat, tag) {
    var w = wer(a), brief = weg(a) === 'schreiben', aus = [brief ? 'schreiben' : 'onlineFormular', 'unterschrift', 'nachweisKopie']; if (w && !brief && !anrede(a, privat, w.p)) aus.push('anrede'); if (w && !brief && !FAMTEXT[w.p.familienstand]) aus.push('familienstand');
    if (rf(a).grund === 'studium') aus.push('nachweisBedarf'); if (w && mitbewohner(a, tag, w).offen) aus.push('mitbewohner'); return aus;
  }
  return { GRUENDE: GRUENDE, STUDIUM: STUDIUM, weg: weg, bestaetige: bestaetige, schreiben: schreiben, AN: AN, ONLINE: ONLINE, FASSUNGEN: [], sperre: sperre, bereit: bereit, fehlende: fehlende, datenblatt: datenblatt, vonHand: vonHand };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = RundfunkAntrag;
