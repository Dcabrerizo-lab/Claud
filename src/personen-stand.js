// Zu wem gehören die Antworten? Neue Partnerin oder neuer Partner, anderes Kind auf derselben Karte: Antworten, die an der alten Person hängen, dürfen nie weitergelten (Fehlerart „erbt Antworten“, 25.12.2026).
// Gemerkt in a.personenStand[bereich] = { partner: Kennung | '', karten: { Kennung: [Vorname, Nachname, Geburtsdatum] }, anders: { Kennung: true } }; die Fragen-Tabelle ruft aufraeumen() vor jedem Lesen.
// Sicher jemand anderes: andere Kennung des Partners. Fraglich: auf derselben Karte steht ein anderer Vorname (Zwillinge, Leo → Lea, Leo → Leonhard). Dann wird nie still gelöscht, sondern gefragt
// (fehlende 'personGewechselt', Frage unten in frage()): „Ja“ → anders, Antworten weg; „Nein“ → alles bleibt. Bis dahin bleiben die Antworten gespeichert, stehen aber nicht im Vordruck.
// Kein Wechsel: Nachname, Geburtsdatum, andere Schreibweise, weiterer Vorname dazu („Anna“ → „Anna Maria“, wenn das Datum gleich bleibt), Leeres nachgetragen.
// weg(a, { partner: true|false, karten: [Kennungen] }) nimmt die Antworten des Bereichs heraus. passend() ist dasselbe für den Rechenteil auf einer Kopie: Die Akte bleibt, wie sie ist.
var PersonenStand = (function () {
  'use strict';
  /* global Akte, AkteAnlagen, AlgAntrag, AsylblgAntrag, AusweisAntrag, BafoegAntrag, ButAntrag, ElterngeldAntrag, Gleich, KindergeldAntrag, KinderzuschlagAntrag, KizKurzAntrag, PflegegradAntrag, RundfunkAntrag, SozialhilfeAntrag, UvgAntrag, WbsAntrag, WohngeldAntrag */
  var A = function () { return typeof Akte !== 'undefined' ? Akte : typeof require === 'function' ? require('./akte.js') : null; };
  var GL = function () { return typeof Gleich !== 'undefined' ? Gleich : typeof require === 'function' ? require('./gleich.js') : null; };
  function kopie(o) { return JSON.parse(JSON.stringify(o)); }
  function partner(a) { return (a.personen || []).filter(function (p, i) { return i && p.rolle === 'partner'; })[0] || null; }
  function glatt(v) { var t = GL().text(v); return t.normalize ? t.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : t; }
  function teile(p) { return [txt(p.vor), txt(p.nach), txt(p.geb)]; }
  function anderer(alt, neu) {
    var x = glatt(alt[0]), y = glatt(neu[0]), d = A().datum(alt[2]), e = A().datum(neu[2]); if (!x || !y || x === y) return false;
    var kurz = alt[0].length < neu[0].length ? [alt[0], neu[0]] : [neu[0], alt[0]], mehr = glatt(kurz[1].split(/[\s-]+/).slice(0, kurz[0].split(/[\s-]+/).length).join(' ')) === glatt(kurz[0]);
    return !(mehr && (!d || !e || d === e));
  }
  // zusatz: Personen außerhalb der Akte, { Kennung: Person }
  function alle(a, zusatz) { var l = {}; (a.personen || []).forEach(function (p) { if (p.id) l[p.id] = p; }); Object.keys(zusatz || {}).forEach(function (k) { if (zusatz[k]) l[k] = zusatz[k]; }); return l; }
  // Aus einer Weitergabe: Karte ['?', '', ''] = Beim Absender war offen, ob es noch dieselbe Person ist. Der alte Name geht nicht mit, die Frage bleibt (src/akte-auszug.js, ohneAlteNamen)
  function ohneName(k) { return Array.isArray(k) && k[0] === '?'; }
  function fraglich(a, bereich, zusatz) { var s = (a.personenStand || {})[bereich]; if (!s) return []; var l = alle(a, zusatz); return Object.keys(s.karten || {}).filter(function (id) { return l[id] && !(s.anders || {})[id] && (ohneName(s.karten[id]) ? !!glatt(l[id].vor) : anderer(s.karten[id], teile(l[id]))); }); }
  function wechsel(a, bereich, zusatz, auchFraglich) {
    var s = (a.personenStand || {})[bereich]; if (!s) return null; var l = alle(a, zusatz), neu = Object.keys(s.anders || {}).filter(function (id) { return l[id]; }), p = partner(a), id = p ? p.id || '' : ''; if (auchFraglich) neu = neu.concat(fraglich(a, bereich, zusatz));
    return s.partner !== id || (id && neu.indexOf(id) >= 0) ? { partner: true, karten: neu } : neu.length ? { partner: false, karten: neu } : null;
  }
  // Jeder Teil einzeln: Leeres wird nachgefüllt, Berichtigtes übernommen; Fraglich bleibt beim alten Stand
  function merke(a, bereich, zusatz) {
    var alt = (a.personenStand || {})[bereich] || {}, l = alle(a, zusatz), p = partner(a), k = {}, offen = fraglich(a, bereich, zusatz);
    Object.keys(l).forEach(function (id) { var w = teile(l[id]), v = (alt.anders || {})[id] ? null : (alt.karten || {})[id]; k[id] = !v ? w : offen.indexOf(id) >= 0 ? v : w.map(function (t, i) { return t || v[i] || ''; }); });
    (a.personenStand = a.personenStand || {})[bereich] = { partner: p ? p.id || '' : '', karten: k };
  }
  // l: [{ bereich, weg, zusatz: function (a), alt: function (a) → Stellen mit .stand }]
  // alt: Akte aus einer Fassung, die sich noch nicht gemerkt hat, wer auf den Karten stand: Niemand weiß, ob inzwischen jemand gewechselt hat → einmal „Stimmen diese Angaben noch?“ (nur beim Aufräumen, also vor jedem Bildschirm)
  function ohneStand(a, b) { if (!b.alt || (a.personenStand || {})[b.bereich]) return; b.alt(a).forEach(function (o) { if (o && o.stand) o.stand = ALT; }); }
  var ALT = '2000-01-01';
  function mit(b, a) { return b.zusatz ? b.zusatz(a) : null; }
  function aufraeumen(a, l) { A().menschMerken(a); l.forEach(function (b) { ohneStand(a, b); var w = wechsel(a, b.bereich, mit(b, a)); if (w) b.weg(a, w); merke(a, b.bereich, mit(b, a)); }); return a; }
  // nurSicher: für fehlende(): Fraglich zählt weiter als beantwortet, gefragt wird nur 'personGewechselt'
  function passend(a, l, nurSicher) { var w = l.map(function (b) { return wechsel(a, b.bereich, mit(b, a), !nurSicher); }), c; if (!w.some(Boolean)) return a; c = kopie(a); l.forEach(function (b, i) { if (w[i]) b.weg(c, w[i]); }); return c; }
  // Offene Fragen: [{ id, seite, person | wer, grund }]. grund widerspruch: solange füllt der Bildschirm nichts
  function offene(a, l) {
    var aus = []; l.forEach(function (b) { fraglich(a, b.bereich, mit(b, a)).forEach(function (id) { if (aus.indexOf(id) < 0) aus.push(id); }); });
    return aus.map(function (id) { var i = (a.personen || []).map(function (p) { return p.id; }).indexOf(id), e = { id: 'personGewechselt', seite: 'person' }; if (i >= 0) e.person = i; else e.wer = 'B'; e.grund = 'widerspruch'; return e; });
  }
  // Eine Antwort gilt für alle Anträge, in denen dieselbe Karte fraglich ist. Bei „Ja“ räumt jeder Antrag selbst auf
  function antworte(a, id, ja, zusatz, frage) { Object.keys(a.personenStand || {}).forEach(function (b) { if (fraglich(a, b, zusatz).indexOf(id) < 0) return; var s = a.personenStand[b]; if (ja) (s.anders = s.anders || {})[id] = true; else s.karten[id] = teile(alle(a, zusatz)[id]); });
    var p = (a.personen || []).filter(function (x) { return x.id === id; })[0]; if (p) { if (ja) A().menschNeu(a, p); else A().menschGleich(p, frage); } } // gilt auch für Konto, Nummern, Arbeitsweg und Besitz
  // „Ein anderer Mensch“ steht fest, auch wenn anderer() es nicht vermutet (Vater und Sohn mit gleichem Namen); sofort räumen, sonst löschte es später neu Beantwortetes
  function andererMensch(a, id) { Object.keys(a.personenStand || {}).forEach(function (b) { var s = a.personenStand[b]; if ((s.karten || {})[id]) (s.anders = s.anders || {})[id] = true; }); sofort(a); }
  function sofort(a) {
    var node = typeof require === 'function', m = { kg: function () { return typeof KindergeldAntrag !== 'undefined' ? KindergeldAntrag : node ? require('./kindergeld-antrag.js') : null; }, kiz: function () { return typeof KinderzuschlagAntrag !== 'undefined' ? KinderzuschlagAntrag : node ? require('./kinderzuschlag-antrag.js') : null; },
      kizk: function () { return typeof KizKurzAntrag !== 'undefined' ? KizKurzAntrag : node ? require('./kizkurz-antrag.js') : null; }, eg: function () { return typeof ElterngeldAntrag !== 'undefined' ? ElterngeldAntrag : node ? require('./elterngeld-antrag.js') : null; },
      asl: function () { return typeof AsylblgAntrag !== 'undefined' ? AsylblgAntrag : node ? require('./asylblg-antrag.js') : null; }, al: function () { return typeof AlgAntrag !== 'undefined' ? AlgAntrag : node ? require('./alg-antrag.js') : null; },
      pg: function () { return typeof PflegegradAntrag !== 'undefined' ? PflegegradAntrag : node ? require('./pflegegrad-antrag.js') : null; }, sb: function () { return typeof AusweisAntrag !== 'undefined' ? AusweisAntrag : node ? require('./ausweis-antrag.js') : null; }, but: function () { return typeof ButAntrag !== 'undefined' ? ButAntrag : node ? require('./but-antrag.js') : null; }, uvg: function () { return typeof UvgAntrag !== 'undefined' ? UvgAntrag : node ? require('./uvg-antrag.js') : null; }, gs: function () { return typeof SozialhilfeAntrag !== 'undefined' ? SozialhilfeAntrag : node ? require('./sozialhilfe-antrag.js') : null; }, baf: function () { return typeof BafoegAntrag !== 'undefined' ? BafoegAntrag : node ? require('./bafoeg-antrag.js') : null; },
      wg: function () { return typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : node ? require('./wohngeld-antrag.js') : null; }, wbs: function () { return typeof WbsAntrag !== 'undefined' ? WbsAntrag : node ? require('./wbs-antrag.js') : null; }, rf: function () { return typeof RundfunkAntrag !== 'undefined' ? RundfunkAntrag : node ? require('./rundfunk-antrag.js') : null; },
      ha: function () { var X = typeof AkteAnlagen !== 'undefined' ? AkteAnlagen : node ? require('./akte-anlagen.js') : null; return X ? { aufraeumen: X.hauptAufraeumen } : null; } };
    Object.keys(m).forEach(function (b) { if (!(a.personenStand || {})[b]) return; var x = m[b](); if (x) x.aufraeumen(a); });
  }
  // Der eine Weg für jede ausdrückliche Antwort „dieselbe“ oder „andere Person“, egal wo gefragt (Fragen-Tabellen, Jobcenter, Konto und Nummern): merken, Karte leeren (AkteAnlagen.dieselbePerson), alle Anträge aufräumen
  // frage: Stand (fuer), nach dem die Stelle gefragt hat
  function entscheide(a, id, gleich, zusatz, frage) {
    A().menschMerken(a); antworte(a, id, !gleich, zusatz, frage); if (zusatz || !id) return; var X = typeof AkteAnlagen !== 'undefined' ? AkteAnlagen : typeof require === 'function' ? require('./akte-anlagen.js') : null; if (X) X.vonAussen(a, id, gleich); /* Jobcenter fragt dann nicht noch einmal */ if (!gleich) sofort(a);
  }
  // Die Frage dazu, gleich in allen Fragen-Tabellen
  function frage() {
    var karte = function (k) { var x = k.x || {}, aussen = x.wer === 'B' && x.person == null; return { id: aussen ? 'aussen' : (k.p || {}).id, p: (aussen ? (k.a.eg || {}).aussen : k.p) || {}, z: aussen ? { aussen: (k.a.eg || {}).aussen } : null }; };
    var alt = function (k) { var c = karte(k), t = null; Object.keys(k.a.personenStand || {}).forEach(function (b) { var s = k.a.personenStand[b]; if (!t && fraglich(k.a, b, c.z).indexOf(c.id) >= 0) t = s.karten[c.id]; }); return t; }, kind = function (k) { return karte(k).p.rolle === 'kind'; };
    return { art: 'wahl', zurueckAnders: true, text: function (k) { return kind(k) ? 'Ist das ein anderes Kind als vorher?' : 'Ist das eine andere Person als vorher?'; },
      hilfe: function (k) { var v = alt(k), n = teile(karte(k).p), t = v && !ohneName(v) ? 'Vorher: ' + v[0] + (v[2] ? ', geboren am ' + v[2] : '') + '. Jetzt: ' + n[0] + (n[2] ? ', geboren am ' + n[2] : '') + '.' : ''; return t.length > 140 ? 'Der Vorname ist anders als bei deinen letzten Antworten.' : t; },
      wahl: function (k) { return [['ja', kind(k) ? 'Ja, ein anderes Kind' : 'Ja, eine andere Person', 'Dann fragen wir die Angaben dazu neu'], ['nein', 'Nein, ich habe nur etwas berichtigt', 'Alle Antworten bleiben']]; },
      lies: function () { return undefined; }, setz: function (k, v) { var c = karte(k); entscheide(k.a, c.id, v !== 'ja', c.z); } };
  }
  // Andere Person auf der ersten Karte: Alles, was „zu mir“ meint, gehört zur alten (Verhältnis zum Kind und zu anderen, Wohnen, Arbeit der Eltern). „Zum Partner“ bleibt
  function zuMirWeg(a) {
    (a.personen || []).forEach(function (p, i) {
      if (!i) return; delete p.beziehung; delete p.geschwisterArt; if (p.kiz) delete p.kiz.verhMir; if (p.rolle !== 'kind') return;
      var z = (p.kg || {}).zuPartner; delete p.kg; if (z) p.kg = { zuPartner: z }; if (p.kiz) { delete p.kiz.zuMir; delete p.kiz.elternteil; }
    });
  }
  // Bereich „familie“: das Verhältnis der Kinder und das Datum der Heirat, von Kindergeld und Kinderzuschlag gemeinsam genutzt
  var FAMILIE = { bereich: 'familie', weg: function (a, w) {
    var ich = (a.personen || [])[0] || {}; if (w.karten.indexOf(ich.id) >= 0) zuMirWeg(a); // andere Person stellt den Antrag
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
  // „Kein fester Wohnsitz“: Die gespeicherte Anschrift gehört zu früher, sie steht in keinem Antrag und geht nicht mit. Auf dem Gerät bleibt sie, „feste Wohnung“ bringt sie zurück
  function ohneFest(p) { return ((p || {}).jn || {}).keinWohnsitz === 'ja'; }
  function anschrift(p) { return !ohneFest(p) && txt(p.str) && txt(p.nr) && !plzFehlt(p) && txt(p.ort) ? txt(p.str) + (hausNr(p.nr) ? ' ' + hausNr(p.nr) : '') + ', ' + txt(p.plz) + ' ' + txt(p.ort) + (fremd(p.wohnland) ? ', ' + fremd(p.wohnland) : '') : ''; }
  return { frage: frage, offene: offene, antworte: antworte, entscheide: entscheide, andererMensch: andererMensch, partner: partner, wechsel: wechsel, aufraeumen: aufraeumen, passend: passend, kopie: kopie, FAMILIE: FAMILIE, zuMirWeg: zuMirWeg, seit: seit, seitFehlt: seitFehlt, fremd: fremd, hausNr: hausNr, plzFehlt: plzFehlt, ohneFest: ohneFest, anschrift: anschrift };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PersonenStand;
