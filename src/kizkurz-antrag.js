// Kurzantrag auf Kinderzuschlag bei unveränderten Verhältnissen (KiZ 1-K, bundesweit). Auftrag David 27.12.2026.
// Wortlaut und Bedingungen am 27.12.2026 aus dem amtlichen PDF gelesen (arbeitsagentur.de/datei/kiz1-k_ba034985, Stand Februar 2026, Seite 1 Hinweise und Seite 2 Antrag):
//   nur „im Wechsel zu einem vollständigen Antrag“, wenn schon Kinderzuschlag läuft und jede der fünf Fragen mit „Nein“ beantwortet ist: Größe der Bedarfsgemeinschaft, erhebliches Vermögen, Gesamtnettoeinkommen und Wohnkosten
//   (je mehr als 15 % in den letzten 6 Monaten), letzter Antrag war ein Kurzantrag. Sonst „kann Ihr Antrag nicht bearbeitet werden“ → SoLo füllt ihn dann nicht, auch nicht bei „Weiß ich nicht“.
// Angeboten nur, wenn der Check oder der Antrag sagt, dass Kinderzuschlag läuft (src/antragsweg-app.js).
// Die Antworten gehören zu dem Haushalt und den Angaben, für die sie gegeben wurden: groesse, vermoegen und einkommen merken sich die Personen (fuer), wohnkosten die Anschrift (fuer), vermoegen die Antwort im ganzen Antrag (kiz). Ändert sich das, wird neu gefragt.
// a.kizk: antworten: { Kürzel: { v: ja | nein | weiss, am: jjjj-mm-tt, fuer, kiz } } (gilt nur im Kalendermonat der Antwort), wer: ich | partner, zwei: ja | nein (beide bekommen Kindergeld; gilt für die Personen in zweiFuer)
// Wer den Antrag stellt, steht wie beim ganzen Antrag in a.kiz.steller; früherer Name in p.kiz (dieselbe Frage).
var KizKurzAntrag = (function () {
  'use strict';
  /* global Akte, Gleich, KinderzuschlagAntrag, PersonenStand */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var K = function () { return typeof KinderzuschlagAntrag !== 'undefined' ? KinderzuschlagAntrag : node ? require('./kinderzuschlag-antrag.js') : null; };
  var PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  var GL = function () { return typeof Gleich !== 'undefined' ? Gleich : node ? require('./gleich.js') : null; };
  var FUERLEUTE = /^(groesse|vermoegen|einkommen)$/, FRAGEN = ['groesse', 'vermoegen', 'einkommen', 'wohnkosten', 'letzter'];

  function partnerIndex(a) { return (a.personen || []).map(function (p, i) { return i && p.rolle === 'partner'; }).indexOf(true); }
  // Antwort dieses Monats; „läuft schon“ auch aus dem ganzen Antrag, wenn es dort in diesem Monat bestätigt ist
  function antwort(a, id, tag) {
    var o = ((a.kizk || {}).antworten || {})[id], h = a.kiz || {}, neu = K().frisch(h.stand, tag); if (id === 'laeuft' && neu && /^(ja|nein)$/.test(h.laeuft)) return h.laeuft; // setze() hält beide gleich: Abweichendes ist die spätere Antwort
    if (!o || !K().frisch(o.am, tag) || !/^(ja|nein|weiss)$/.test(o.v)) return ''; if (FUERLEUTE.test(id) && o.fuer !== familie(a)) return '';
    if (id === 'wohnkosten') { var ort = PS().anschrift((a.personen || [])[0] || {}); if (typeof o.fuer !== 'string' || (o.fuer && ort && !GL().anschrift(o.fuer, ort))) return ''; } // umgezogen
    if (id === 'vermoegen' && neu && h.vermoegen !== o.kiz && (h.vermoegen === 'ja' || (o.kiz === 'ja' && h.vermoegen))) return ''; return o.v;
  }
  // Wer gehört nach der Akte zur Familie? Kennungen von Partner und Kindern, die hier leben
  function zaehlt(p) { return p.rolle === 'partner' || (p.rolle === 'kind' && !p.lebtWoanders && !/^(nein|anders)$/.test((p.kiz || {}).status || '')); }
  function familie(a) { return (a.personen || []).filter(function (p, i) { return i && zaehlt(p); }).map(function (p) { return p.id || '?'; }).sort().join(); }
  function kinderDa(a, tag) { return (a.personen || []).some(function (p, i) { var n = A().alter(p.geb, tag); return i && p.rolle === 'kind' && zaehlt(p) && (n === null || n < 25); }); }
  function setze(a, id, v, tag) { var o = a.kizk = a.kizk || {}; var w = (o.antworten = o.antworten || {})[id] = { v: v, am: tag }; if (FUERLEUTE.test(id)) { A().kennungen(a); w.fuer = familie(a); } if (id === 'wohnkosten') w.fuer = PS().anschrift((a.personen || [])[0] || {}); /* noch leer: aufraeumen() trägt sie nach */ if (id === 'vermoegen' && a.kiz && K().frisch(a.kiz.stand, tag) && a.kiz.vermoegen) w.kiz = a.kiz.vermoegen; if (id === 'laeuft' && a.kiz && a.kiz.laeuft && K().frisch(a.kiz.stand, tag)) a.kiz.laeuft = v; }
  // Aus dem ganzen Antrag bekannt, wer das Kindergeld für welches Kind bekommt? → { wer, zwei } oder null
  function bekannt(a) {
    if (partnerIndex(a) < 0) return { wer: 'ich', zwei: 'nein' }; var l = (a.personen || []).filter(function (p, i) { return i && p.rolle === 'kind' && (p.kiz || {}).status === 'beantragen'; }).map(function (p) { return p.kiz.kgAn; });
    if (!l.length || !l.every(function (x) { return x === 'ich' || x === 'partner'; })) return null; var beide = l.indexOf('ich') >= 0 && l.indexOf('partner') >= 0, s = K().steller(a) ? 'partner' : 'ich';
    return beide || l[0] === s ? { wer: s, zwei: beide ? 'ja' : 'nein' } : null; // Widerspruch → lieber fragen
  }
  function wer(a) { var o = a.kizk || {}, b = bekannt(a); return partnerIndex(a) < 0 ? 'ich' : o.wer === 'ich' || o.wer === 'partner' ? (K().steller(a) ? 'partner' : 'ich') : b ? b.wer : ''; }
  function zwei(a) { var o = a.kizk || {}, b = bekannt(a); return partnerIndex(a) < 0 ? 'nein' : /^(ja|nein)$/.test(o.zwei || '') && o.zweiFuer === familie(a) ? o.zwei : b ? b.zwei : ''; }
  function setzeZwei(a, v) { A().kennungen(a); var o = a.kizk = a.kizk || {}; o.zwei = v; o.zweiFuer = familie(a); }
  function stellt(a, v) { A().kennungen(a); var o = a.kizk = a.kizk || {}, i = partnerIndex(a), h = a.kiz = a.kiz || {}; o.wer = v; if (v === 'partner' && i > 0) h.steller = a.personen[i].id; else delete h.steller; }
  // „Größe unverändert“, aber ein Kind ist in den letzten 6 Monaten geboren
  function neuesKind(a, tag) { var d = new Date(tag + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() - 6); var ab = d.toISOString().slice(0, 10); return (a.personen || []).some(function (p, i) { var g = A().datumLage(p.geb, 'vor', tag); return i && p.rolle === 'kind' && !p.lebtWoanders && (p.kiz || {}).status !== 'nein' && !!g && g.split('.').reverse().join('-') > ab; }); }
  // … oder in dieser Zeit 25 geworden: zählt dann nicht mehr mit („noch nicht das 25. Lebensjahr vollendet“, § 6a Abs. 1 BKGG, gesetze-im-internet.de, Abruf 27.12.2026)
  function wurde25(a, tag) { var d = new Date(tag + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() - 6); var ab = d.toISOString().slice(0, 10); return (a.personen || []).some(function (p, i) { var g = A().datumLage(p.geb, 'vor', tag), t; if (!i || p.rolle !== 'kind' || !zaehlt(p) || !g) return false; g = g.split('.'); t = (+g[2] + 25) + '-' + g[1] + '-' + g[0]; return t > ab && t <= tag; }); }
  function anders(a, tag) { return neuesKind(a, tag) || wurde25(a, tag) || !kinderDa(a, tag); } // auch: kein Kind mehr, das zählt
  function passt(a, tag) { return kinderDa(a, tag) && antwort(a, 'laeuft', tag) === 'ja' && FRAGEN.every(function (id) { return antwort(a, id, tag) === 'nein'; }) && !anders(a, tag); }

  var BEREICHE = function () { return [{ bereich: 'kizk', weg: function (a, w) {
    var ich = (a.personen || [])[0] || {}; if (a.kizk && w.karten.indexOf(ich.id) >= 0) delete a.kizk; if (a.kizk && (a.personen || []).some(function (p, i) { return i && p.rolle !== 'andere' && w.karten.indexOf(p.id) >= 0; })) { delete a.kizk.zwei; ['groesse', 'vermoegen', 'einkommen'].forEach(function (k) { delete (a.kizk.antworten || {})[k]; }); } // anderer Mensch auf einer Karte
    if (w.partner && a.kizk) { delete a.kizk.wer; delete a.kizk.zwei; } (a.personen || []).forEach(function (p) { if (w.karten.indexOf(p.id) >= 0 && p.kiz) { delete p.kiz.frueher; delete p.kiz.frueherName; } }); } }]; };
  function aufraeumen(a) { K().aufraeumen(a); PS().aufraeumen(a, BEREICHE()); var w = ((a.kizk || {}).antworten || {}).wohnkosten; if (w && w.fuer === '') w.fuer = PS().anschrift((a.personen || [])[0] || {}); return a; }
  function passend(a, nurSicher) { return PS().passend(a, BEREICHE(), nurSicher); }

  function fehlende(a, tag) {
    var aus = PS().offene(a, BEREICHE()); a = passend(a, true); var dazu = function (id, seite, i, grund) { var e = { id: id, seite: seite }; if (i != null) e.person = i; if (grund) e.grund = grund; aus.push(e); };
    if (!(a.personen || []).some(function (x, j) { return j && x.rolle === 'kind' && !x.lebtWoanders; })) dazu('kind', 'haushalt'); var l = antwort(a, 'laeuft', tag); if (!l) dazu('laeuft', 'kizkPruefen'); else if (l !== 'ja') dazu('laeuft', 'kizkPruefen', null, 'passtNicht');
    FRAGEN.forEach(function (id) { var v = antwort(a, id, tag); if (!v) dazu(id, 'kizkPruefen'); else if (v !== 'nein' || (id === 'groesse' && anders(a, tag) && aus.every(function (x) { return x.id !== 'kind'; }))) dazu(id, 'kizkPruefen', null, 'passtNicht'); });
    var w = wer(a), i = w === 'partner' ? partnerIndex(a) : 0, p = (a.personen || [])[i] || {}, ich = (a.personen || [])[0] || {}, q = p.kiz || {}; if (!w) dazu('wer', 'kizkWer'); if (!zwei(a)) dazu('zwei', 'kizkWer');
    if (w) { ['nach', 'vor'].forEach(function (f) { if (!txt(p[f])) dazu(f, 'person', i); }); if (!A().datumLage(p.geb, 'vor', tag)) dazu('geb', 'person', i); var fr = frueher(p, i); if (!fr) dazu('frueher', 'kizkPerson', i); else if (fr === 'ja' && !txt(q.frueherName)) dazu('frueherName', 'kizkPerson', i); }
    ['str', 'nr', 'ort'].forEach(function (f) { if (!txt(ich[f])) dazu(f, 'person', 0); }); if (PS().plzFehlt(ich)) dazu(PS().plzFehlt(ich), 'person', 0);
    return aus;
  }
  // Geburtsname oder Name aus früherer Ehe. Eine Antwort als „zweite Person“ (nur Geburtsname) zählt nur, soweit sie auch hier stimmt
  function frueher(p, i) { var q = p.kiz || {}; return K().frueherGilt({ frueher: q.frueher, frueherAls: q.frueherAls || (i ? 'zweite' : 'steller') }, 0); }
  function formulare() { return [{ vordruck: 'KIZ1K' }]; }
  function eintraege(a, privat, tag) {
    a = passend(a); var aus = [], t = function (k, v) { v = txt(v); if (v) aus.push({ k: k, wert: v }); }; aus.art = 'KIZ1K'; if (!passt(a, tag) || !wer(a)) return aus; // nie ein Kurzantrag, der nach dem Vordruck nicht geht
    var i = wer(a) === 'partner' ? partnerIndex(a) : 0, p = a.personen[i], q = p.kiz || {}, name = txt(p.nach) && txt(p.vor) ? txt(p.nach) + ', ' + txt(p.vor) : '';
    t('kopf', name); FRAGEN.forEach(function (id) { aus.push({ k: id + '_nein' }); }); t('name', name); t('geb', A().datumLage(p.geb, 'vor', tag)); if (frueher(p, i) === 'ja') t('frueher', q.frueherName); t('anschrift', PS().anschrift(a.personen[0])); return aus;
  }
  function vonHand(a, privat, tag, f, ergebnis) {
    var e = ergebnis || {}, aus = ['unterschrift', 'datum', 'kindergeldnummer', 'titel']; if (zwei(passend(a)) === 'ja') aus.push('unterschriftPartner', 'kindergeldnummerPartner'); var ich = (a.personen || [])[0] || {}; if (PS().ohneFest(ich)) aus.push('keinWohnsitz'); else if (PS().fremd(ich.wohnland)) aus.push('auslandKlaeren');
    return aus.concat((e.zuLang || []).map(function (k) { return 'zuLang:' + k; }), (e.ohneFeld || []).map(function (k) { return 'feld:' + k; }));
  }
  function felder() {
    var P = 'topmostSubform[0].Page2[0].', h = P + 'Hinweiskasten[0].Kurzantrag-verwenden[0].#area[', a = P + 'Frage-1[0].'; // Kästchen „Nein“; das erste heißt im PDF „DDG-nein“
    return { kopf: P + 'Kopfzeile[0].Name_Vorname_KGB[0]', groesse_nein: h + '3].DDG-nein[0]', vermoegen_nein: h + '4].VM-nein[0]', einkommen_nein: h + '5].EK-nein[0]', wohnkosten_nein: h + '6].WK-nein[0]', letzter_nein: h + '7].KA-nein[0]',
      name: a + 'Name-Antragsteller[0]', geb: a + 'Geburtsdatum[0]', frueher: a + 'Geburtsname[0]', anschrift: a + 'Anschrift[0]' };
  }
  var FASSUNGEN = [{ id: 'KIZ1K-2026-02', xfa: true, art: 'KIZ1K', name: 'Kurzantrag auf Kinderzuschlag (KiZ 1-K)', stand: 'Februar 2026', pruef: [[19, 'ab06fee633453']], felder: felder() }];
  return { FASSUNGEN: FASSUNGEN, FRAGEN: FRAGEN, antwort: antwort, setze: setze, wer: wer, zwei: zwei, setzeZwei: setzeZwei, stellt: stellt, neuesKind: neuesKind, wurde25: wurde25, kinderDa: kinderDa, passt: passt, partnerIndex: partnerIndex, aufraeumen: aufraeumen, fehlende: fehlende, formulare: formulare, eintraege: eintraege, vonHand: vonHand };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = KizKurzAntrag;
