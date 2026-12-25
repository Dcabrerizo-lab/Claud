// Befreiung vom Rundfunkbeitrag oder Ermäßigung (bundesweit, § 4 RBStV) aus der Haushaltsakte. Auftrag David 25.12.2026.
// Der Beitragsservice bietet keine leere PDF-Datei an: Der Antrag wird auf rundfunkbeitrag.de online ausgefüllt, ausgedruckt, unterschrieben und mit Kopie des Nachweises
// per Post geschickt. Deshalb datenblatt() in genau der Reihenfolge des Online-Formulars (alle Zweige gelesen am 25.12.2026, nichts abgesendet; docs/VORDRUCKE-LAENDER.md).
// Regeln: Nur mit Bescheid („Bitte stellen Sie keinen Antrag, wenn der erforderliche Nachweis noch nicht vorliegt“). Der Grund wird ausdrücklich gewählt, nie aus Akte,
// Check oder einem laufenden Antrag geschlossen. Offene Frage nie „nein“; nie Unterschrift.
//   a.rf = { wer: personen[].id (wer die Leistung bekommt), grund, nachweis: ja | nein, beiEltern, knapp, angemeldet: ja | nein, beitragsnummer, zusatz }
var RundfunkAntrag = (function () {
  'use strict';
  /* global Akte */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; };
  var BESCHEID = 'Bewilligungsbescheid oder Bescheinigung der Behörde (mit Name, Leistung und Zeitraum)', RF = 'Schwerbehindertenausweis mit Merkzeichen RF (Vorder- und Rückseite) oder Bescheinigung der Behörde über das Merkzeichen RF';
  var S = 'aus sozialen Gründen', G = 'aus gesundheitlichen Gründen', W = 'weitere Leistungen';
  // [Kennung, Bereich, Auswahl im Formular (wörtlich), Nachweis, Zusatzfrage, zweite Auswahl unter „weitere Leistungen“, Ermäßigung statt Befreiung]
  var GRUENDE = [
    ['ggeld', S, 'Grundsicherungsgeld (früher Bürgergeld)', BESCHEID], ['bafoeg', S, 'Bafög', BESCHEID, 'beiEltern'], ['hlu', S, 'Sozialhilfe', BESCHEID], ['asylblg', S, 'Asylbewerberleistung', BESCHEID], ['gsa', S, 'Grundsicherung', BESCHEID],
    ['bab', S, 'Berufsausbildungsbeihilfe (BAB)', BESCHEID, 'beiEltern'], ['ausbildungsgeld', S, 'Ausbildungsgeld (SGB III)', BESCHEID, 'beiEltern'],
    ['hilfePflege', S, W, BESCHEID, null, 'Hilfe zur Pflege (SGB XII oder BVG)'], ['jugendhilfe', S, W, BESCHEID, null, 'nach SGB VIII (Kinder- und Jugendhilfe)'], ['lag', S, W, BESCHEID, null, 'Pflegezulagen nach LAG'], ['blindenhilfe', S, W, BESCHEID, null, 'Blindenhilfe (SGB XII)'],
    ['knapp', S, W, 'Bescheid, mit dem die Leistung wegen zu hohen Einkommens abgelehnt wurde', 'knapp', 'keine der sozialen Leistungen wegen einer Einkommensüberschreitung (Härtefall)'],
    ['blind60', G, 'Blinde oder sehbehinderte Menschen mit einem Grad der Behinderung von wenigstens 60', RF, null, null, true], ['gdb80', G, 'Behinderte Menschen mit einem Grad der Behinderung von wenigstens 80', RF, null, null, true], ['gehoerlos', G, 'Hörgeschädigte oder gehörlose Menschen', RF, null, null, true],
    ['taubblind', G, 'taubblinde Menschen', 'Ärztliche Bescheinigung, Bescheinigung des Versorgungsamts oder Schwerbehindertenausweis mit Merkzeichen TBl oder mit Bl und Gl'], ['sonderfuersorge', G, 'Sonderfürsorgeberechtigte', 'Bescheinigung über die Feststellung „Sonderfürsorgeberechtigte“']
  ];
  var FAMTEXT = { ledig: 'ledig', verheiratet: 'verheiratet', eingetragen: 'eingetragene Lebenspartnerschaft', geschieden: 'geschieden', verwitwet: 'verwitwet', getrennt: 'getrennt lebend' };
  var AN = 'ARD ZDF Deutschlandradio Beitragsservice, 50656 Köln'; // Infobroschüre „Befreiung & Ermäßigung“, Stand Dezember 2025
  var ONLINE = 'https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/formulare/befreiung-oder-ermaessigung-beantragen';

  function rf(a) { return a.rf || {}; }
  function grund(a) { return GRUENDE.filter(function (g) { return g[0] === rf(a).grund; })[0] || null; }
  // Wer beantragt: die Person mit dem Bescheid. Allein im Haushalt ist es klar, sonst wird gefragt
  function wer(a) { var l = a.personen || [], i = l.length === 1 ? 0 : l.map(function (p) { return p.id; }).indexOf(rf(a).wer); return i >= 0 && (l.length === 1 || rf(a).wer) ? { p: l[i], i: i } : null; }
  function nummer(v) { var t = txt(v).replace(/\s/g, ''); return /^\d{9}$/.test(t) ? t : ''; } // Beitragsnummer: 9-stellig; das 10- oder 15-stellige Aktenzeichen ist etwas anderes
  // Kein Antrag möglich: 'nachweis' (noch kein Bescheid), 'beiEltern' (BAföG, BAB, Ausbildungsgeld nur außerhalb des Elternhauses), 'knapp' (Einkommen um mehr als den Rundfunkbeitrag zu hoch)
  function sperre(a) { var g = grund(a), r = rf(a); if (r.nachweis === 'nein') return 'nachweis'; if (g && g[4] === 'beiEltern' && r.beiEltern === 'ja') return 'beiEltern'; return g && g[4] === 'knapp' && r.knapp === 'nein' ? 'knapp' : ''; }
  function bereit(a) { var g = grund(a), r = rf(a); return !!g && r.nachweis === 'ja' && (!g[4] || r[g[4]] === (g[4] === 'knapp' ? 'ja' : 'nein')); }

  // [{ id, seite, person?, grund? }]; grund 'sperre' = so ist kein Antrag möglich
  function fehlende(a, tag) {
    var aus = [], K = A(), r = rf(a), g = grund(a), w = wer(a), ich = (a.personen || [])[0] || {}, dazu = function (id, seite, i, gr) { var x = { id: id, seite: seite }; if (i != null) x.person = i; if (gr) x.grund = gr; aus.push(x); };
    if (!g) dazu('grund', 'rfGrund'); if (!w) dazu('wer', 'rfGrund'); if (!jn(r.nachweis)) dazu('nachweis', 'rfGrund'); if (g && g[4] && !jn(r[g[4]])) dazu(g[4], 'rfGrund'); if (sperre(a)) dazu(sperre(a), 'rfGrund', null, 'sperre');
    if (!jn(r.angemeldet)) dazu('angemeldet', 'rfKonto'); if (r.angemeldet === 'ja' && !nummer(r.beitragsnummer)) dazu('beitragsnummer', 'rfKonto');
    if (w) { ['vor', 'nach'].forEach(function (k) { if (!txt(w.p[k])) dazu(k, 'person', w.i); }); if (!K.datumLage(w.p.geb, 'vor', tag)) dazu('geb', 'person', w.i); }
    ['plz', 'ort', 'str', 'nr'].forEach(function (k) { if (k === 'plz' ? !K.plz(ich.plz) : !txt(ich[k])) dazu(k, 'person', 0); });
    return aus;
  }
  function anrede(a, privat, p) { var pr = A().privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || {}; return { w: 'Frau', m: 'Herr', k: 'keine Angabe' }[((pr.personen || {})[p.id] || {}).geschlecht] || ''; } // „divers“ steht nicht zur Auswahl → selbst wählen
  // Leer, solange Grund, Nachweis oder Person fehlen: ohne sie wäre es kein Antrag
  function datenblatt(a, privat, tag) {
    var aus = [], K = A(), r = rf(a), g = grund(a), w = wer(a), ich = (a.personen || [])[0] || {}, grp = '', t = function (n, v) { v = txt(v); if (v) aus.push({ gruppe: grp, name: n, wert: v }); }; if (!bereit(a) || !w) return aus;
    grp = 'Allgemeine Angaben'; t('Ich möchte befreit oder ermäßigt werden', g[1]); t(g[6] ? 'Ermäßigung, weil ich zu diesem Personenkreis gehöre' : g[1] === G ? 'Befreiung, weil ich zu diesem Personenkreis gehöre' : 'Befreiung, weil ich diese Leistung erhalte', g[2]); t('Weitere Leistung', g[5]); if (g[4] === 'beiEltern') t('Ich wohne bei meinen Eltern', r.beiEltern);
    grp = 'Persönliche Daten'; t('Schon mit einer Wohnung angemeldet', jn(r.angemeldet)); if (r.angemeldet === 'ja') t('Beitragsnummer', nummer(r.beitragsnummer)); t('Anrede', anrede(a, privat, w.p)); t('Vorname', w.p.vor); t('Nachname', w.p.nach); t('Geburtsdatum', K.datumLage(w.p.geb, 'vor', tag));
    t('PLZ', K.plz(ich.plz)); t('Ort', ich.ort); t('Straße', ich.str); t('Hausnummer', ich.nr); t('Adresszusatz (freiwillig)', r.zusatz); t('Familienstand (freiwillig)', FAMTEXT[w.p.familienstand]);
    grp = 'Zum Abschicken'; t('Kopie beilegen, kein Original', g[3]); t('An', AN);
    return aus;
  }
  function vonHand(a, privat) { var w = wer(a), aus = ['onlineFormular', 'unterschrift', 'nachweisKopie']; if (w && !anrede(a, privat, w.p)) aus.push('anrede'); if (w && !FAMTEXT[w.p.familienstand]) aus.push('familienstand'); return aus; }
  return { GRUENDE: GRUENDE, AN: AN, ONLINE: ONLINE, FASSUNGEN: [], sperre: sperre, bereit: bereit, fehlende: fehlende, datenblatt: datenblatt, vonHand: vonHand };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = RundfunkAntrag;
