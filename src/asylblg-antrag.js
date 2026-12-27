// Leistungen nach dem Asylbewerberleistungsgesetz (AsylbLG) aus der Haushaltsakte: Blatt mit allen Angaben. Auftrag David 25.12.2026. Reiner Rechenteil, ohne Oberfläche.
// Kein einheitlicher Vordruck gefunden: Städte und Landkreise haben eigene (Suche 25.12.2026, docs/VORDRUCKE-LAENDER.md). Umfang und Reihenfolge des Blatts folgen dem Antrag der Landeshauptstadt Dresden (Vdr. 50.539/1, Stand 10/2021, gelesen 25.12.2026).
// Gefragt wird nur, was dieser Vordruck verlangt: Aufenthaltsstatus und Einreise nur bei der Person selbst und ihrer Partnerin oder ihrem Partner, nie bei Kindern oder anderen. Miete, Fluchtgründe, Gesundheit, Asylverfahren: nicht gefragt.
// WEITERGABE: Alles hier verrät etwas über den Aufenthalt. Die Akte geht heute nicht mit (src/weitergabe.js FELDER). Wer das ändert, schickt AkteAuszug.ohneAufenthalt(a) (src/akte-auszug.js) und bietet den Aufenthalt nur mit eigenem Haken an.
// Haushalt a.asl: wer (nur mit Partnerin oder Partner gefragt): Kennung der Person, die die Leistung bekommen soll, oder 'beide'; stand, vertreter: ja | nein (stellt jemand anderes den Antrag?), vertretung { vor, nach, str, nr, plz, ort, tel }
// Person p.asl, Erwachsene (ich, Partner): beruf | berufKeiner: true, einreise | einreiseWeiss: true, status: gestattung | erlaubnis | duldung | sonst, statusWeiss: true,
//   kv: nein | pflicht | freiwillig | familie | privat, kvBeitrag (freiwillig, privat), antraege: ja | nein, antraegeBei, arbeit: ja | nein, ag (Name und Anschrift),
//   status 'ohne' gibt es nicht: Wer kein Papier hat, bekommt den Rat zur Beratung; gespeichert wird nur statusWeiss, im Blatt steht nichts
//   gelder: [{ art, betrag }] | gelderKeine: true, verDe, verAus: ja | nein, vermoegen { bar, giro, andere, ausland (Text, bei verAus), auto: ja | nein, autoArt, autoKz, autoBaujahr }
//   weitere Personen: verwandt: Kürzel aus VERWANDT, beruf | berufKeiner (ab 15)
var AsylblgAntrag = (function () {
  'use strict';
  /* global Akte, PersonenStand */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; }, hat = function (L, v) { return Object.prototype.hasOwnProperty.call(L, v); };
  var STATUS = { gestattung: 'Aufenthaltsgestattung', erlaubnis: 'Aufenthaltserlaubnis', duldung: 'Duldung', sonst: 'sonstiger Status' };
  var KV = { nein: 'nein', pflicht: 'ja, Pflichtmitglied in der gesetzlichen Krankenversicherung', freiwillig: 'ja, freiwilliges Mitglied in der gesetzlichen Krankenversicherung', familie: 'ja, über die Familienversicherung', privat: 'ja, private Krankenversicherung' };
  var VERWANDT = { kind: 'Sohn oder Tochter', stiefkind: 'Stiefsohn oder Stieftochter', enkel: 'Enkelkind', eltern: 'Mutter oder Vater', geschwister: 'Bruder oder Schwester', schwieger: 'Schwiegermutter oder Schwiegervater', andere: 'andere Verwandtschaft', keine: 'nicht verwandt' };
  var FAMS = { eingetragen: 'eingetragene Lebenspartnerschaft', getrennt: 'getrennt lebend', aufgehoben: 'Lebenspartnerschaft aufgehoben' };
  var WECHSELND = ['status', 'statusWeiss', 'beruf', 'berufKeiner', 'kv', 'kvBeitrag', 'antraege', 'antraegeBei', 'arbeit', 'ag', 'gelder', 'gelderKeine', 'verDe', 'verAus', 'vermoegen'], VER = ['bar', 'giro', 'andere'];

  function personen(a) { return (a.personen || []).map(function (p, i) { return { p: p, i: i }; }); }
  // Zuerst, wer die Leistung bekommen soll (Punkt 1 des Vordrucks), dann die andere Person des Paares (Punkt 2)
  function paar(a) { var l = personen(a), z = l.slice(0, 1).concat(l.filter(function (x) { return x.i && x.p.rolle === 'partner'; }).slice(0, 1)); return z.length === 2 && (a.asl || {}).wer === z[1].p.id ? z.reverse() : z; }
  function werFehlt(a) { var z = paar(a), w = (a.asl || {}).wer; return z.length === 2 && w !== 'beide' && !z.some(function (x) { return x.p.id && x.p.id === w; }); }
  function bekommt(a, x) { var w = (a.asl || {}).wer; return paar(a).length < 2 || w === 'beide' || w === x.p.id; }
  function weitere(a) { return personen(a).filter(function (x) { return x.i && (x.p.rolle === 'kind' || x.p.rolle === 'andere'); }); } // kindAussen: lebt nicht hier, gehört nicht hinein
  function klein(p, tag, n) { var x = A().alter(p.geb, tag); return x !== null && x < n; }

  var BEREICHE = function () { return [{ bereich: 'asl', weg: function (a, w) { (a.personen || []).forEach(function (p) { if (w.karten.indexOf(p.id) >= 0) delete p.asl; });
    // Andere Person auf der ersten Karte: „mit dir verwandt“ und wer den Antrag stellt, meinte den alten Menschen. Läuft der Antrag nur für die Partnerin oder den Partner, bleibt deren Vertretung
    var ich = (a.personen || [])[0] || {}, h = a.asl, nurPartner = !!h && !!h.wer && h.wer !== 'beide' && h.wer !== ich.id;
    if (w.karten.indexOf(ich.id) >= 0) { a.personen.forEach(function (p) { if (p.asl) delete p.asl.verwandt; }); if (h && !nurPartner) ['wer', 'vertreter', 'vertretung'].forEach(function (k) { delete h[k]; }); if (h && h.stand) h.stand = '2000-01-01'; } // veraltet: „Stimmen diese Angaben noch?“ zeigt, was bleibt; ohne Stand würde still bestätigt
    if (!w.partner || !a.asl) return;
    // Lief der Antrag nur für die Person, die nicht mehr da ist, gehen auch ihre Vertretung und die Bestätigung mit (Prüferfund 25.12.2026)
    var x = a.asl.wer; if (x && x !== 'beide' && (w.karten.indexOf(x) >= 0 || !(a.personen || []).some(function (p) { return p.id === x; }))) ['vertreter', 'vertretung', 'stand'].forEach(function (k) { delete a.asl[k]; }); delete a.asl.wer; } }]; };
  function aufraeumen(a) { return PS().aufraeumen(a, BEREICHE()); }
  function frisch(stand, tag) { var s = String(stand || ''), t = String(tag || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) && /^\d{4}-\d{2}-\d{2}$/.test(t) && s <= t && s.slice(0, 7) === t.slice(0, 7); }
  function gueltige(a, tag) { return aktuell(PS().passend(a, BEREICHE()), tag); } // was im Blatt steht
  function bestaetige(a, tag) { (a.asl = a.asl || {}).stand = tag; }
  function aktuell(a, tag) { if (frisch((a.asl || {}).stand, tag)) return a; var b = PS().kopie(a); (b.personen || []).forEach(function (p) { if (p.asl) WECHSELND.forEach(function (f) { delete p.asl[f]; }); }); return b; }

  // ---------- Was noch fehlt ----------
  function geldListe(o) { return Array.isArray(o.gelder) ? o.gelder : []; }
  function geldDa(o) { return geldListe(o).length ? geldListe(o).every(function (x) { return txt((x || {}).art) && A().betrag(x.betrag); }) : o.gelderKeine === true; }
  function hatVermoegen(o) { return o.verDe === 'ja' || o.verAus === 'ja'; }
  function vermoegenDa(o) { var v = o.vermoegen || {}; return !!jn(v.auto) && (v.auto === 'nein' || !!txt(v.autoArt)) && (v.auto === 'ja' || o.verDe !== 'ja' || VER.some(function (f) { return !!A().betrag(v[f]); })) && (o.verAus !== 'ja' || !!txt(v.ausland)) && VER.every(function (f) { return !txt(v[f]) || !!A().betrag(v[f]); }); }
  function vertretungDa(v) { v = v || {}; return ['vor', 'nach', 'str', 'nr', 'plz', 'ort'].every(function (f) { return !!txt(v[f]); }); }
  function fehlende(a, tag) {
    var aus = PS().offene(a, BEREICHE()); a = PS().passend(a, BEREICHE(), true); var K = A(), h = a.asl || {}, ich = (a.personen || [])[0] || {}, dazu = function (id, seite, i, grund, weiter) { var x = { id: id, seite: seite }; if (i != null) x.person = i; if (grund) x.grund = grund; if (weiter) x.weiter = true; aus.push(x); };
    var stamm = function (x) { ['vor', 'nach'].forEach(function (f) { if (!txt(x.p[f])) dazu(f, 'person', x.i); }); if (!K.datumLage(x.p.geb, 'vor', tag)) dazu('geb', 'person', x.i); ['geburtsort', 'staat'].forEach(function (f) { if (!txt(x.p[f])) dazu(f, 'person', x.i); }); if (!klein(x.p, tag, 16) && K.FAM.indexOf(x.p.familienstand) < 0) dazu('familienstand', 'familie', x.i); };
    var beruf = function (x, seite) { if (!txt((x.p.asl || {}).beruf) && (x.p.asl || {}).berufKeiner !== true) dazu('beruf', seite, x.i); };
    if ((ich.jn || {}).keinWohnsitz !== 'ja') ['str', 'nr', 'plz', 'ort'].forEach(function (f) { var id = f === 'plz' ? PS().plzFehlt(ich) : txt(ich[f]) ? '' : f; if (id) dazu(id, 'person', 0); });
    if (werFehlt(a)) dazu('wer', 'aslStart'); if (!frisch(h.stand, tag)) dazu('stand', 'aslStart', null, h.stand ? 'veraltet' : ''); if (!jn(h.vertreter)) dazu('vertreter', 'aslStart'); else if (h.vertreter === 'ja' && !vertretungDa(h.vertretung)) dazu('vertretung', 'aslStart');
    paar(a).forEach(function (x) {
      var o = x.p.asl || {}, i = x.i; stamm(x); beruf(x, 'aslPerson'); if (!K.datumLage(o.einreise, 'vor', tag) && o.einreiseWeiss !== true) dazu('einreise', 'aslAufenthalt', i); if (!hat(STATUS, o.status) && o.statusWeiss !== true) dazu('status', 'aslAufenthalt', i);
      if (!hat(KV, o.kv)) dazu('kv', 'aslKasse', i); else if (o.kv !== 'nein') { if (!txt(x.p.kasse)) dazu('kasse', 'kasse', i); if (/^(freiwillig|privat)$/.test(o.kv) && !K.betrag(o.kvBeitrag)) dazu('kvBeitrag', 'aslKasse', i); }
      if (!jn(o.antraege)) dazu('antraege', 'aslGeld', i); else if (o.antraege === 'ja' && !txt(o.antraegeBei)) dazu('antraegeBei', 'aslGeld', i);
      if (!jn(o.arbeit)) dazu('arbeit', 'aslGeld', i); else if (o.arbeit === 'ja' && !txt(o.ag)) dazu('ag', 'aslGeld', i); if (!geldDa(o)) dazu('gelder', 'aslGeld', i);
      if (!jn(o.verDe)) dazu('verDe', 'aslVermoegen', i); if (!jn(o.verAus)) dazu('verAus', 'aslVermoegen', i); if (hatVermoegen(o) && !vermoegenDa(o)) dazu('vermoegen', 'aslVermoegen', i);
      if (o.statusWeiss === true && bekommt(a, x)) dazu('hinweis', 'aslStart', i, 'beratung', true); if (o.status === 'erlaubnis' && bekommt(a, x)) dazu('hinweis', 'aslStart', i, 'erlaubnis', true); // § 1 Abs. 1 Nr. 3 AsylbLG: nur bestimmte Aufenthaltserlaubnisse
      if (bekommt(a, x) && /^(deutsch|brd\b|bundesrepublik)/i.test(txt(x.p.staat))) dazu('hinweis', 'aslStart', i, 'deutsch', true); // § 1 Abs. 1: nur Ausländerinnen und Ausländer. Nur Hinweis
    });
    weitere(a).forEach(function (x) { stamm(x); if (!klein(x.p, tag, 15)) beruf(x, 'aslWeitere'); if (!hat(VERWANDT, (x.p.asl || {}).verwandt)) dazu('verwandt', 'aslWeitere', x.i); }); return aus;
  }

  // ---------- Blatt ----------
  // alles: auch Veraltetes (für „Stimmt das noch?“). q: zu welcher Frage die Zeile gehört
  function zeilen(a, privat, tag, alles) {
    a = PS().passend(a, BEREICHE()); if (!alles) a = aktuell(a, tag); var K = A(), z = [], h = a.asl || {}, ich = (a.personen || [])[0] || {}, pr = K.privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }, gruppe = '', i = 0;
    var t = function (name, v, id, seite, person) { v = txt(v); if (!v) return; var x = { gruppe: gruppe, name: name, wert: v }; if (id) { x.q = { id: id, seite: seite }; if (person !== null) x.q.person = person === undefined ? i : person; } z.push(x); }, von = function (L, v) { return hat(L, v) ? L[v] : ''; }, eu = function (v) { return K.betrag(v) ? K.betrag(v) + ' Euro' : ''; };
    var stamm = function (x) { var p = x.p, g = ((pr.personen || {})[p.id] || {}).geschlecht; t('Name', p.nach, 'nach', 'person'); t('Vorname', p.vor, 'vor', 'person'); if (!alles) t('Geschlecht', { w: 'weiblich', m: 'männlich', d: 'divers' }[g]); t('Geburtsdatum', K.datumLage(p.geb, 'vor', tag), 'geb', 'person'); t('Geburtsort', p.geburtsort, 'geburtsort', 'person'); t('Staatsangehörigkeit', p.staat, 'staat', 'person'); if (!klein(p, tag, 16)) t('Familienstand', FAMS[p.familienstand] || (K.FAM.indexOf(p.familienstand) >= 0 ? p.familienstand : ''), 'familienstand', 'familie'); };
    var beruf = function (p, seite) { t('Beruf', (p.asl || {}).berufKeiner === true ? 'keiner' : (p.asl || {}).beruf, 'beruf', seite); };
    var titel = function (x, n) { return n ? 'Partnerin oder Partner' + ((a.asl || {}).wer === 'beide' ? ' (soll die Leistung auch bekommen)' : '') : 'Person, die die Leistung bekommen soll'; };
    if (!alles) { gruppe = 'Zu diesem Blatt'; t('Dieses Blatt', 'ist kein amtliches Formular. Schreibe die Antworten in das Formular deiner Stelle ab.'); }
    paar(a).forEach(function (x, n) { var o = x.p.asl || {}; i = x.i; gruppe = titel(x, n); stamm(x); if (alles && !n && paar(a).length > 1 && !werFehlt(a)) t('Leistung für', h.wer === 'beide' ? 'beide' : txt(x.p.vor), 'wer', 'aslStart', null); if ((ich.jn || {}).keinWohnsitz !== 'ja') t('Anschrift', PS().anschrift(ich), 'str', 'person', 0); t('Telefon', x.p.tel, 'tel', 'person'); beruf(x.p, 'aslPerson'); if (o.einreiseWeiss !== true) t('Letzte Einreise nach Deutschland', K.datumLage(o.einreise, 'vor', tag), 'einreise', 'aslAufenthalt'); if (o.statusWeiss !== true) t('Aufenthaltsstatus', von(STATUS, o.status), 'status', 'aslAufenthalt'); });
    i = 0; gruppe = 'Wer den Antrag stellt'; if (h.vertreter === 'nein') t('Antrag stellt', 'die Person selbst', 'vertreter', 'aslStart', null);
    if (h.vertreter === 'ja') { t('Antrag stellt', 'jemand anderes', 'vertreter', 'aslStart', null); if (vertretungDa(h.vertretung)) { var v = h.vertretung; t('Name', txt(v.vor) + ' ' + txt(v.nach), 'vertretung', 'aslStart', null); t('Anschrift', txt(v.str) + ' ' + txt(v.nr) + ', ' + txt(v.plz) + ' ' + txt(v.ort), 'vertretung', 'aslStart', null); t('Telefon', v.tel, 'vertretung', 'aslStart', null); } }
    if (!alles && !paar(a)[0].i && K.eigenesKonto(a, pr)) { gruppe = 'Konto'; t('Kontoinhaber', txt(pr.inhaber) || txt(ich.vor) + ' ' + txt(ich.nach)); t('IBAN', K.iban(pr.iban)); }
    paar(a).forEach(function (x, n) {
      var o = x.p.asl || {}, zu = n ? ' (Partnerin oder Partner)' : ''; i = x.i;
      gruppe = 'Krankenversicherung' + zu; t('Krankenversichert', von(KV, o.kv), 'kv', 'aslKasse'); if (hat(KV, o.kv) && o.kv !== 'nein') { t('Krankenkasse', x.p.kasse, 'kasse', 'kasse'); if (/^(freiwillig|privat)$/.test(o.kv)) t('Beitrag im Monat', eu(o.kvBeitrag), 'kvBeitrag', 'aslKasse'); }
      gruppe = 'Geld' + zu; t('Andere Anträge auf Sozialleistungen', o.antraege === 'ja' ? (txt(o.antraegeBei) ? 'ja, bei: ' + txt(o.antraegeBei) : '') : jn(o.antraege), o.antraege === 'ja' ? 'antraegeBei' : 'antraege', 'aslGeld'); t('Arbeit gegen Geld', o.arbeit === 'ja' ? (txt(o.ag) ? 'ja, bei: ' + txt(o.ag) : '') : jn(o.arbeit), o.arbeit === 'ja' ? 'ag' : 'arbeit', 'aslGeld');
      if (geldDa(o)) { if (!geldListe(o).length) t('Andere Gelder', 'keine', 'gelder', 'aslGeld'); geldListe(o).forEach(function (y) { t('Anderes Geld: ' + txt(y.art), eu(y.betrag) + ' im Monat', 'gelder', 'aslGeld'); }); }
      gruppe = 'Vermögen' + zu; t('In Deutschland', jn(o.verDe), 'verDe', 'aslVermoegen'); t('Im Ausland', jn(o.verAus), 'verAus', 'aslVermoegen');
      if (hatVermoegen(o) && vermoegenDa(o)) { var w = o.vermoegen; t('Bargeld', eu(w.bar), 'vermoegen', 'aslVermoegen'); t('Girokonto', eu(w.giro), 'vermoegen', 'aslVermoegen'); t('Andere Guthaben', eu(w.andere), 'vermoegen', 'aslVermoegen'); if (o.verAus === 'ja') t('Vermögen im Ausland', w.ausland, 'vermoegen', 'aslVermoegen'); t('Fahrzeug', w.auto === 'ja' ? [w.autoArt, txt(w.autoKz) ? 'Kennzeichen ' + txt(w.autoKz) : '', txt(w.autoBaujahr) ? 'Baujahr ' + txt(w.autoBaujahr) : ''].map(txt).filter(Boolean).join(', ') : 'nein', 'vermoegen', 'aslVermoegen'); }
    });
    weitere(a).forEach(function (x, n) { i = x.i; gruppe = 'Weitere Person ' + (n + 1); stamm(x); if (!klein(x.p, tag, 15)) beruf(x.p, 'aslWeitere'); t('Verwandtschaft', von(VERWANDT, (x.p.asl || {}).verwandt), 'verwandt', 'aslWeitere'); }); return z;
  }
  function datenblatt(a, privat, tag) { return { zeilen: zeilen(a, privat, tag).map(function (x) { return { gruppe: x.gruppe, name: x.name, wert: x.wert }; }), fehlt: fehlende(a, tag) }; }
  function formulare() { return [{ vordruck: 'ASYL-DB' }]; }
  function vonHand(a, privat, tag) {
    a = PS().passend(a, BEREICHE()); var aus = ['formularStelle', 'unterschrift'], l = paar(a), h = a.asl || {}, pr = A().privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }, ja = function (f) { return l.some(function (x) { return f(x.p.asl || {}, x.p); }); };
    aus.push(ja(function (o) { return hat(STATUS, o.status); }) ? 'nachweiseAsyl' : 'nachweisAusweis'); if (l[0].i || !A().eigenesKonto(a, pr)) aus.push('konto'); if (l.concat(weitere(a)).some(function (x) { return !((pr.personen || {})[x.p.id] || {}).geschlecht; })) aus.push('geschlecht'); if (((a.personen || [])[0] || { jn: {} }).jn && a.personen[0].jn.keinWohnsitz === 'ja') aus.push('ohneWohnung');
    if (ja(function (o) { return o.statusWeiss === true; })) aus.push('status'); if (ja(function (o) { return o.einreiseWeiss === true; })) aus.push('einreise'); if (ja(function (o) { return hat(KV, o.kv) && o.kv !== 'nein'; })) aus.push('versichertennummer');
    if (h.vertreter === 'ja') aus.push('vollmacht'); if (ja(function (o) { return o.arbeit === 'ja' || geldListe(o).length > 0 || hatVermoegen(o); })) aus.push('belegeGeld'); if (weitere(a).some(function (x) { return klein(x.p, tag, 25); })) aus.push('bildung'); if (!txt(((a.personen || [])[0] || {}).tel)) aus.push('offen:tel'); return aus;
  }
  return { STATUS: STATUS, KV: KV, VERWANDT: VERWANDT, WECHSELND: WECHSELND, paar: paar, weitere: weitere, hatVermoegen: hatVermoegen, bekommt: bekommt, gueltige: gueltige, aufraeumen: aufraeumen, bestaetige: bestaetige, fehlende: fehlende, zeilen: zeilen, datenblatt: datenblatt, formulare: formulare, vonHand: vonHand, eintraege: function () { return []; } };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = AsylblgAntrag;
