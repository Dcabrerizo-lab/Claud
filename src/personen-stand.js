// Zu wem gehören die Antworten? Neue Partnerin oder neuer Partner, anderes Kind auf derselben Karte: Antworten, die an der alten Person hängen, dürfen nie weitergelten (Fehlerart „erbt Antworten“, 25.12.2026).
// Gemerkt in a.personenStand[bereich] = { partner: Kennung | '', karten: { Kennung: [Name, Geburtsdatum] } }, einmal zu Beginn (die Fragen-Tabelle ruft aufraeumen() vor jedem Lesen).
// Andere Person heißt: andere Kennung, oder Name UND Geburtsdatum anders als gemerkt (Karte überschrieben, wie Akte.privatPassend). Nur eines anders oder beides nur ein bisschen = Tippfehler berichtigt.
// weg(a, { partner: true|false, karten: [Kennungen] }) nimmt die Antworten des Bereichs heraus. passend() ist dasselbe für den Rechenteil auf einer Kopie: Die Akte bleibt, wie sie ist.
var PersonenStand = (function () {
  'use strict';
  /* global Akte, Gleich */
  var A = function () { return typeof Akte !== 'undefined' ? Akte : typeof require === 'function' ? require('./akte.js') : null; };
  var GL = function () { return typeof Gleich !== 'undefined' ? Gleich : typeof require === 'function' ? require('./gleich.js') : null; };
  function kopie(o) { return JSON.parse(JSON.stringify(o)); }
  function partner(a) { return (a.personen || []).filter(function (p, i) { return i && p.rolle === 'partner'; })[0] || null; }
  // Name fast gleich (höchstens ein Buchstabe, Akzente egal) und beim Datum nur Tag, Monat oder Jahr anders: zwei Berichtigungen, derselbe Mensch
  function glatt(s) { s = GL().text(s); return s.normalize ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : s; }
  function fastGleich(x, y) { var i = 0, j = 0; x = glatt(x); y = glatt(y); while (i < x.length && x.charAt(i) === y.charAt(i)) i++; while (j < Math.min(x.length, y.length) - i && x.charAt(x.length - 1 - j) === y.charAt(y.length - 1 - j)) j++; return Math.max(x.length, y.length) - i - j <= 1; }
  function andere(alt, neu) {
    if (!alt || !alt[0] || !alt[1] || !neu[0] || !neu[1] || alt[0] === neu[0] || alt[1] === neu[1]) return false; var d = neu[1].split('.');
    return !(fastGleich(alt[0], neu[0]) && alt[1].split('.').filter(function (t, i) { return t !== d[i]; }).length === 1);
  }
  // zusatz: Personen außerhalb der Akte, { Kennung: Person }
  function alle(a, zusatz) { var l = {}; (a.personen || []).forEach(function (p) { if (p.id) l[p.id] = p; }); Object.keys(zusatz || {}).forEach(function (k) { if (zusatz[k]) l[k] = zusatz[k]; }); return l; }
  function wechsel(a, bereich, zusatz) {
    var s = (a.personenStand || {})[bereich]; if (!s) return null; var l = alle(a, zusatz), neu = Object.keys(s.karten || {}).filter(function (id) { return l[id] && andere(s.karten[id], A().wer(l[id])); }), p = partner(a), id = p ? p.id || '' : '';
    return s.partner !== id || (id && neu.indexOf(id) >= 0) ? { partner: true, karten: neu } : neu.length ? { partner: false, karten: neu } : null;
  }
  function merke(a, bereich, zusatz, neu) {
    var alt = (a.personenStand || {})[bereich] || {}, l = alle(a, zusatz), p = partner(a), k = {};
    Object.keys(l).forEach(function (id) { var w = A().wer(l[id]), v = (alt.karten || {})[id]; k[id] = !v || neu.indexOf(id) >= 0 ? w : [v[0] || w[0], v[1] || w[1]]; });
    (a.personenStand = a.personenStand || {})[bereich] = { partner: p ? p.id || '' : '', karten: k };
  }
  // l: [{ bereich, weg, zusatz: function (a) }]
  function aufraeumen(a, l) { l.forEach(function (b) { var w = wechsel(a, b.bereich, b.zusatz ? b.zusatz(a) : null); if (w) b.weg(a, w); merke(a, b.bereich, b.zusatz ? b.zusatz(a) : null, w ? w.karten : []); }); return a; }
  function passend(a, l) { return l.some(function (b) { return wechsel(a, b.bereich, b.zusatz ? b.zusatz(a) : null); }) ? aufraeumen(kopie(a), l) : a; }
  // Bereich „familie“: das Verhältnis der Kinder und das Datum der Heirat, von Kindergeld und Kinderzuschlag gemeinsam genutzt
  var FAMILIE = { bereich: 'familie', weg: function (a, w) {
    (a.personen || []).forEach(function (p) { if (w.karten.indexOf(p.id) >= 0) { delete p.kg; delete p.familienstandSeit; } if (!w.partner) return; if (p.kg) delete p.kg.zuPartner; if (p.kiz) delete p.kiz.zuPartner; if (/^(verheiratet|eingetragen)$/.test((p.familienstandSeit || {}).stand)) delete p.familienstandSeit; });
  } };
  // „seit“ beim Familienstand (KG 1 und KiZ 1: bei allem außer ledig): p.familienstandSeit = { stand, am } gilt nur für genau diesen Stand, sonst stünde nach einer Scheidung noch das Datum der Trennung da.
  // p.getrenntSeit (andere Anträge) kennt den Stand nicht und zählt hier deshalb nicht. weiss: true = nicht bekannt → von Hand
  function seit(p, tag) { var s = p.familienstandSeit || {}; return p.familienstand && p.familienstand !== 'ledig' && s.stand === p.familienstand ? A().datumLage(s.am, 'vor', tag) : ''; }
  function seitFehlt(p, tag) { var s = p.familienstandSeit || {}; return A().FAM.indexOf(p.familienstand) >= 0 && p.familienstand !== 'ledig' && !seit(p, tag) && !(s.weiss === true && s.stand === p.familienstand); }
  // Anschrift: Postleitzahl mit 5 Ziffern, im Ausland jede, dann mit Land (wohnland, nur gefragt, wenn die Postleitzahl nicht deutsch aussieht). Keine Hausnummer: „ohne“
  function txt(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function fremd(land) { var l = txt(land); return l && !/^(deutsch|brd\b|bundesrepublik)/i.test(l) ? l : ''; }
  function hausNr(v) { return /^(ohne|keine|-)$/i.test(txt(v)) ? '' : txt(v); }
  function plzFehlt(p) { return A().plz(p.plz) || (txt(p.plz) && fremd(p.wohnland)) ? '' : txt(p.plz) && !txt(p.wohnland) ? 'wohnland' : 'plz'; }
  function anschrift(p) { return txt(p.str) && txt(p.nr) && !plzFehlt(p) && txt(p.ort) ? txt(p.str) + (hausNr(p.nr) ? ' ' + hausNr(p.nr) : '') + ', ' + txt(p.plz) + ' ' + txt(p.ort) + (fremd(p.wohnland) ? ', ' + fremd(p.wohnland) : '') : ''; }
  return { partner: partner, wechsel: wechsel, aufraeumen: aufraeumen, passend: passend, kopie: kopie, FAMILIE: FAMILIE, seit: seit, seitFehlt: seitFehlt, fremd: fremd, hausNr: hausNr, plzFehlt: plzFehlt, anschrift: anschrift };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PersonenStand;
