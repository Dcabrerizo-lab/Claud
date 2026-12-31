// Fragen-Tabelle „Grundsicherungsgeld: Hauptantrag“ (HA, WEP, KI, KDU, EK, VM) für „Fehlendes ergänzen“ (src/formulare-paket.js). Auftrag David 28.12.2026.
// Der Antrag selbst hat eigene Seiten (src/antragsweg.js). Diese Tabelle stellt dieselben Fragen einzeln, damit alle gewählten Anträge zusammen jede Sache nur einmal fragen.
// Rechenteil ist die Akte (src/akte.js); hier nur Texte (Wortlaut aus Antragsweg.FRAGE) und Speicherorte. Mehrere Ja-Nein-Fragen einer Person stehen als Liste zum Ankreuzen: Was offen bleibt, heißt erst mit „Weiter“ nein.
var FragenHauptantrag = (function () {
  'use strict';
  /* global Akte, AkteAnlagen, Antragsweg, FragenJobcenter, PersonenStand */
  var node = typeof module !== 'undefined' && typeof require === 'function';
  var A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; }, W = function () { return typeof Antragsweg !== 'undefined' ? Antragsweg : node ? require('./antragsweg.js') : null; }, AN = function () { return typeof AkteAnlagen !== 'undefined' ? AkteAnlagen : node ? require('./akte-anlagen.js') : null; };
  var J = typeof FragenJobcenter !== 'undefined' ? FragenJobcenter : node ? require('./fragen/jobcenter.js') : null, PST = typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null;
  var txt = J.txt, KENNT = /^(HA|WEP|KI|KDU|EK|VM)$/, UMGEKEHRT = { erwerbsfaehig: true }; // „Kann weniger als 3 Stunden arbeiten“ angekreuzt = erwerbsfähig nein (src/antragsweg.js UMGEKEHRT)
  function text(id) { return (W().FRAGE[id] || [id])[0]; }
  function hilfe(id) { return (W().FRAGE[id] || [])[1] || ''; }
  function gedreht(id, v) { return !UMGEKEHRT[id] ? v : v === 'ja' ? 'nein' : v === 'nein' ? 'ja' : v; }
  // Von SoLo Gefolgertes (_auto) zählt nicht, solange es niemand bestätigt hat. Stand es schon da, als die Person die Seite im Antrag mit „Weiter“ bestätigt hat (Merker _gesehen), gilt die Seite noch
  // (Akte.bestaetigt) und folgt es heute noch genauso, fragt „Deine Formulare“ nicht noch einmal (Laientest 29.12.2026). Ist die Quelle inzwischen anders, zählt es nicht mehr (Prüfer-Fund 30.12.2026, Test [vorbereitet-gleich])
  function nurEigenes(a, tag, privat) {
    var K = A(), b = tag ? K.folgern(JSON.parse(JSON.stringify(a)), tag, privat || null) : null, gilt = []; // erst alles nachsehen, dann löschen: Die Bestätigung hängt am Stand der Antworten
    K.mitAuto(a, function (o, art, i) { Object.keys(o._auto).forEach(function (k) {
      var heute = b ? ((art === 'p' ? b.personen[i] : art === 'a' ? b : b.vermoegen)._auto || {})[k] : undefined, v = o._auto[k];
      gilt.push([o, k, heute === v && (o._gesehen || {})[k] === v && K.bestaetigt(a, K.autoSeite(k, art), tag)]); }); });
    gilt.forEach(function (x) { var o = x[0], k = x[1], v = o._auto[k]; if (x[2]) return; if (o[k] === v) delete o[k]; if (o.jn && o.jn[k] === v) delete o.jn[k]; delete o._auto[k]; if (!Object.keys(o._auto).length) delete o._auto; }); return a;
  }
  function dazu(a, tag) { var l = A().formulare(a, tag).filter(function (x) { return !KENNT.test(x.vordruck); }), N = AN(); return N && N.uh2Liste ? N.uh2Liste(a, l, tag) : l; }
  function dazuText(r, k) { var t = r.split(':'), p = ((k.a || {}).personen || [])[+t[1]] || {}, wer = String(p.vor || '').trim(), was = [W().ZUSATZ[t[0]] || t[0]].concat(wer ? ['(' + wer + ')'] : []).join(' '); if (t[2]) was += ', nur ' + t.slice(2).join(':'); return t[1] === 'M' ? 'Für Mitbewohner: Frag das Jobcenter, welche Anlage nötig ist' : 'Dieses Formular brauchst du auch: ' + was + '. Du bekommst es beim Jobcenter.'; }
  var MODUL = {
    FASSUNGEN: [], fehlende: function (a, tag, privat) { return A().fehlende(a, tag, privat || null); },
    formulare: function (a, tag) { return A().formulare(a, tag).filter(function (x) { return KENNT.test(x.vordruck); }).map(function (x) { return { vordruck: x.vordruck, person: x.person || 0 }; }); },
    eintraege: function (a, privat, tag, f) { return A().eintraege(a, f.vordruck, f.person || 0, tag).concat(A().privatEintraege(a, privat, f.vordruck, f.person || 0, tag)); },
    // Formulare, die SoLo hier nicht füllt (Anlage MEB, UH1 …): einmal beim Hauptantrag nennen, wie „Diese Formulare brauchst du auch“ im Antrag (Laientest 30.12.2026, Test [formulare-dazu])
    vonHand: function (a, privat, tag, f) { var l = A().vonHand(a, f.vordruck, f.person || 0, tag, privat); return f.vordruck !== 'HA' || f.person ? l : l.concat(dazu(a, tag).map(function (x) { return ['dazu', x.vordruck, x.mitbewohner ? 'M' : x.person || 0].concat(x.vielleicht || []).join(':'); })); }
  };
  var modul = function () { return MODUL; };

  // ---------- Listen zum Ankreuzen je Person ----------
  var GRUPPE = { person: 'haLage', lage: 'haLage', gesundheit: 'haGesundheit', frueher: 'haFrueher', aufenthalt: 'haAufenthalt', kasse: 'haKasse', arbeit: 'haArbeit' };
  function alleJn() { return A().JN.concat(A().EKJN); }
  function istJn(id) { return alleJn().some(function (q) { return q[0] === id; }); }
  function gruppeVon(id) { var q = A().JN.filter(function (x) { return x[0] === id; })[0]; return 'g:' + GRUPPE[q ? q[1] : 'arbeit']; }
  // Welche Fragen stehen in dieser Liste? Die offenen (x.ids); beim Ändern alle dieser Art, die schon beantwortet sind
  function ids(k) { var g = k.x.id; return k.x.ids || alleJn().map(function (q) { return q[0]; }).filter(function (id) { return gruppeVon(id) === g && ((k.p || {}).jn || {})[id]; }); }
  function gruppe() {
    return { art: 'mehr', buendel: 'person', zurueckAnders: true, allein: ['Keine'], text: J.du('Was trifft auf dich zu?', 'Was trifft auf {n} zu?'),
      wahl: function (k) { return ids(k).map(function (id) { return [id, text(id), hilfe(id)]; }).concat([['Keine', 'Nichts davon']]); },
      lies: function (k) { var l = ids(k), j = (k.p || {}).jn || {}, ja = l.filter(function (id) { return gedreht(id, j[id]) === 'ja'; }); return ja.length ? ja : l.length && l.every(function (id) { return j[id]; }) ? ['Keine'] : []; },
      setz: function (k, v) { var j = k.p.jn = k.p.jn || {}; v = v || []; ids(k).forEach(function (id) { if (!v.length) delete j[id]; else j[id] = gedreht(id, v.indexOf(id) >= 0 ? 'ja' : 'nein'); }); } };
  }
  function buendeln(l, a) {
    var aus = [], da = {}; l.forEach(function (x) {
      // Widerspruch zu einem anderen Antrag (Akte.ausAnderen): Kindergeld als seine eigene Frage, sonst „Auf wen trifft das zu?“
      if (x.bekannt) { var i = x.id === 'kindergeld' ? ((a || {}).personen || []).map(function (p) { return p.id; }).indexOf(x.bekannt.key.split(':')[3]) : -1; aus.push(i >= 0 ? { id: 'kindergeld', seite: 'haEinnahmen', person: i, grund: x.grund, bekannt: x.bekannt } : { id: 'anderswo', seite: 'haCheck', grund: x.grund, bereich: x.bekannt.key, bekannt: x.bekannt }); return; }
      if (x.fakt) { aus.push({ id: 'fakt', seite: 'haCheck', grund: x.grund, bereich: x.fakt }); return; }
      if (x.grund || x.person == null || !istJn(x.id)) { aus.push(/^ag/.test(x.id) ? Object.assign({}, x, { id: 'ag' }) : x.seite === 'vermoegen' && x.id !== 'autos' && !x.grund ? { id: 'besitz', seite: 'haBesitz' } : Object.assign({}, x, x.seite === 'vermoegen' ? { seite: 'haBesitz' } : x.seite === 'einnahmen' ? { seite: 'haEinnahmen' } : x.seite === 'beginn' ? { seite: 'haBeginn' } : { lage: 1, gesundheit: 1, frueher: 1 }[x.seite] ? { seite: 'haLage' } : null)); return; }
      var g = gruppeVon(x.id), key = g + '/' + x.person; if (!da[key]) aus.push(da[key] = { id: g, seite: g.slice(2), person: x.person, ids: [] }); da[key].ids.push(x.id);
    });
    var s = {}; return aus.filter(function (x) { var k = x.id + '/' + x.person + '/' + (x.grund || '') + '/' + (x.bereich || ''); if (s[k]) return false; return (s[k] = true); });
  }

  // ---------- „Im Check steht …“: dieselbe Tatsache anders beantwortet ----------
  var ART = { vm: function (s) { return s.was === 'geld' ? 'Geld oder Erspartes' : 'Auto, Motorrad oder Wohnmobil'; }, jn: function (s) { return text(s.id); }, arbeit: function () { return 'Arbeit'; }, ein: function (s) { return (J.EIN.filter(function (x) { return x[0] === s.id; })[0] || [0, s.id])[1]; } };
  function stand(k) { return A().faktStand(k.a, k.x.bereich || '', k.tag); }
  var GELD = ['bargeld', 'konto', 'sparen', 'wertpapiere', 'bausparen', 'altersvorsorge', 'versicherung', 'sonstigesVermoegen'];
  var fakt = { art: 'wahl', zurueckAnders: true, text: function (k) { var s = stand(k); return 'Im Check steht: ' + ART[s.art](s) + '. Wen betrifft das?'; }, hilfe: '',
    wahl: function (k) { var s = stand(k); return (s.art === 'vm' ? [['ja', 'Ja']] : s.wer.map(function (i) { return [String(i), i ? k.namen(i) : 'Ich']; })).concat([['nicht', 'Stimmt nicht mehr']]); }, lies: function () { return undefined; },
    setz: function (k, v) {
      if (!v) return; if (v === 'nicht') { A().stimmtNicht(k.a, k.x.bereich); return; } var s = stand(k), t = k.x.bereich.split('|'), p = k.a.personen[+v];
      if (s.art === 'vm') { var m = k.a.vermoegen = k.a.vermoegen || {}; if (t[1] === 'geld') GELD.forEach(function (x) { delete m[x]; }); else m[t[1]] = 'ja'; return; } // welches Geld: noch einmal fragen
      if (s.art === 'arbeit') p.arbeit = 'ja'; else if (s.art === 'jn') (p.jn = p.jn || {})[t[1]] = t[3]; else p.einnahmen = (p.einnahmen || []).filter(function (x) { return x !== 'Keine'; }).concat(t[1]);
    } };

  // „In einem anderen Antrag steht …“ (src/leistungen-bekannt.js). Was dort steht, zeigt der Kasten über der Frage; „Meine Antwort hier stimmt“ ist ein eigener Knopf (src/antragsfragen.js)
  function ausAnderem(k) { return A().ausAnderen(k.a, k.tag).filter(function (x) { return x.bekannt.key === (k.x.bereich || ''); })[0] || null; }
  var anderswo = { art: 'wahl', zurueckAnders: true, text: 'Tippe unten an, auf wen das zutrifft.', wahl: function (k) { var s = ausAnderem(k); return s ? s.wer.map(function (i) { return [String(i), i ? k.namen(i) : 'Ich']; }) : []; }, lies: function () { return undefined; },
    setz: function (k, v) { var s = v === undefined || v === '' || v === null ? null : ausAnderem(k), p = k.a.personen[+v]; if (!s || !p || s.wer.indexOf(+v) < 0) return; if (s.seite === 'einnahmen') p.einnahmen = (p.einnahmen || []).filter(function (x) { return x !== 'Keine' && x !== s.id; }).concat(s.id); else (p.jn = p.jn || {})[s.id] = 'ja'; } };

  function feld(id, art, t, mehr) { return Object.assign({ art: art, text: t, lies: function (k) { return k.p[id]; }, setz: function (k, v) { k.p[id] = v; } }, mehr); }
  var arbeitet = function (k) { return (k.p || {}).arbeit === 'ja'; }, AG = { ag: 'Wie heißt der Arbeitgeber?', agStr: 'Straße', agNr: 'Hausnummer', agPlz: 'Postleitzahl', agOrt: 'Ort' }, agFelder = {};
  Object.keys(AG).forEach(function (f) { agFelder[f] = { art: 'text', text: AG[f], kurz: /Nr|Plz/.test(f), ziffern: f === 'agPlz' }; }); agFelder.agPlz.zufall = function (k, z) { return String(z.zahl(10000, 99998)); };
  var fragen = Object.assign({
    personGewechselt: PST.frage(), fakt: fakt, anderswo: anderswo,
    'g:haLage': gruppe(), 'g:haGesundheit': gruppe(), 'g:haFrueher': gruppe(), 'g:haAufenthalt': gruppe(), 'g:haKasse': gruppe(), 'g:haArbeit': gruppe(),
    arbeit: feld('arbeit', 'jn', J.du('Arbeitest du gerade bei einem Arbeitgeber?', 'Arbeitet {n} gerade bei einem Arbeitgeber?'), { hilfe: 'Auch Minijob, Ausbildung oder Ferienjob.' }),
    ag: { art: 'liste', max: 1, text: J.du('Wo arbeitest du?', 'Wo arbeitet {n}?'), hilfe: 'Name und Anschrift stehen auf der Lohnabrechnung.', wenn: arbeitet, felder: agFelder, lies: function (k) { var o = {}; Object.keys(AG).forEach(function (f) { if (txt(k.p[f])) o[f] = k.p[f]; }); return Object.keys(o).length ? [o] : []; }, setz: function (k, l) { var o = (l || [])[0] || {}; Object.keys(AG).forEach(function (f) { k.p[f] = o[f] || ''; }); } },
    lohnMonat: feld('lohnMonat', 'wahl', 'Wann kommt der Lohn?', { wenn: arbeitet, wahl: [['laufend', 'Im selben Monat'], ['folge', 'Erst im nächsten Monat']] }),
    einnahmen: { art: 'mehr', allein: ['Keine'], text: J.du('Welches Geld bekommst du?', 'Welches Geld bekommt {n}?'), hilfe: 'Lohn gehört nicht dazu.', wahl: function () { return J.EIN.concat([['Keine', 'Nichts davon']]); }, lies: function (k) { return k.p.einnahmen || []; }, setz: function (k, v) { k.p.einnahmen = v || []; } },
    kindergeld: { art: 'wahl', text: function (k) { return J.mitName(A().elternVon(k.a, k.tag).length === 1 ? 'Bekommst du Kindergeld für {n}?' : 'Bekommt jemand bei euch im Haushalt Kindergeld für {n}?', k.name); }, wahl: function (k) { var du = A().elternVon(k.a, k.tag).length === 1; return [['ja', 'Ja'], ['aussen', du ? 'Nein, aber jemand außerhalb' : 'Ja, aber jemand außerhalb'], ['nein', 'Nein'], ['beantragt', 'Beantragt'], ['unklar', 'Weiß ich nicht']]; }, lies: function (k) { return k.p.kindergeld; }, setz: function (k, v) { if (v) A().kindergeldAntwort(k.a, k.i, v, k.tag); else delete k.p.kindergeld; } },
    beginn: { art: 'wahl', text: 'Ab wann brauchst du das Geld?', wahl: [['sofort', 'Ab sofort'], ['spaeter', 'Ab einem späteren Tag']], lies: function (k) { return k.a.beginn; }, setz: function (k, v) { k.a.beginn = v; } },
    beginnAb: { art: 'datum', text: 'Ab welchem Tag brauchst du das Geld?', zufall: function (k, z) { return '0' + z.zahl(1, 9) + '.0' + z.zahl(1, 9) + '.' + (+k.tag.slice(0, 4) + 1); }, wenn: function (k) { return k.a.beginn === 'spaeter'; }, lies: function (k) { return k.a.beginnAb; }, setz: function (k, v) { k.a.beginnAb = v; } },
    besitz: { art: 'mehr', buendel: 'haushalt', zurueckAnders: true, allein: ['Keine'], text: 'Was davon habt ihr zusammen?', hilfe: 'Alles zählt, auch kleine Beträge und Vermögen im Ausland. Ob es angerechnet wird, prüft das Jobcenter.', wahl: function () { return J.BESITZ.concat([['Keine', 'Nichts davon']]); },
      lies: function (k) { var v = k.a.vermoegen || {}, ja = J.BESITZ.filter(function (x) { return v[x[0]] === 'ja'; }).map(function (x) { return x[0]; }); return ja.length ? ja : J.BESITZ.every(function (x) { return v[x[0]] === 'nein'; }) ? ['Keine'] : []; },
      setz: function (k, l) { var v = k.a.vermoegen = k.a.vermoegen || {}; l = l || []; J.BESITZ.forEach(function (x) { if (!l.length) delete v[x[0]]; else v[x[0]] = l.indexOf(x[0]) >= 0 ? 'ja' : 'nein'; }); } },
    autos: { art: 'liste', text: 'Welche Fahrzeuge habt ihr?', hilfe: 'Den Wert findest du mit einem kostenlosen Rechner im Internet.', neu: 'Weiteres Fahrzeug', max: 6, felder: { wem: { art: 'text', text: 'Wem gehört das Fahrzeug?' }, modell: { art: 'text', text: 'Marke und Modell' }, baujahr: { art: 'zahl', text: 'Baujahr', frei: true }, km: { art: 'zahl', text: 'Kilometerstand', frei: true }, wert: { art: 'betrag', text: 'Wert des Fahrzeugs' } }, lies: function (k) { return k.a.autos || []; }, setz: function (k, v) { k.a.autos = v || []; } }
  }, J.grund());
  // Zwei Antworten passen nicht zusammen: genau diese Frage noch einmal
  ['nichtPflicht', 'angestellt5Jahre', 'selbst5Jahre', 'alleinerziehend', 'elternteilAussen', 'andereLeistung'].forEach(function (id) { fragen[id] = { art: 'wahl', text: J.du('Was trifft auf dich zu?', 'Was trifft auf {n} zu?'), wahl: function () { return [['ja', text(id), hilfe(id)], ['nein', 'Nichts davon']]; }, lies: function (k) { return (k.p.jn || {})[id]; }, setz: function (k, v) { (k.p.jn = k.p.jn || {})[id] = v; } }; });
  ['selbstImHaushalt', 'eigenheim', 'konto'].forEach(function (id) { fragen[id] = { art: 'wahl', text: 'Was davon habt ihr zusammen?', wahl: function () { return [['ja', J.BESITZ.filter(function (x) { return x[0] === id; })[0][1]], ['nein', 'Nichts davon']]; }, lies: function (k) { return (k.a.vermoegen || {})[id]; }, setz: function (k, v) { (k.a.vermoegen = k.a.vermoegen || {})[id] = v; } }; });
  fragen.Kindergeld = { art: 'wahl', zurueckAnders: true, text: 'Wer bekommt das Kindergeld?', wahl: function (k) { return k.a.personen.map(function (p, i) { return [String(i), i ? k.namen(i) : 'Ich', i]; }).filter(function (x) { return J.gross(k, x[2]); }).map(function (x) { return x.slice(0, 2); }); }, lies: function () { return undefined; }, setz: function (k, v) { var p = k.a.personen[+v]; if (v !== undefined && v !== '' && p) p.einnahmen = (p.einnahmen || []).filter(function (x) { return x !== 'Keine'; }).concat('Kindergeld'); } };

  // Titel wie auf den Seiten des Antrags
  function seiten() { var t = {}; W().SEITEN.forEach(function (s) { t[s[0]] = s[1]; }); var o = { haCheck: { titel: 'Stimmt das noch?' } }; [['haLage', 'lage'], ['haAufenthalt', 'aufenthalt'], ['haGesundheit', 'gesundheit'], ['haFrueher', 'frueher'], ['haKasse', 'kasse'], ['haArbeit', 'arbeit'], ['haEinnahmen', 'einnahmen'], ['haBesitz', 'vermoegen'], ['haBeginn', 'beginn']].forEach(function (x) { o[x[0]] = { titel: t[x[1]], kurz: x[0] === 'haLage' ? 'Lage' : '' }; }); return o; }
  function hand(h) { return function () { return W().HAND[h] || ''; }; }
  return { antrag: 'ggeld', name: 'Grundsicherungsgeld', modul: modul, stelle: 'beim Jobcenter', kinderAussen: false, nurEigenes: nurEigenes, buendeln: buendeln,
    seiten: seiten(),
    gruende: { umzug: 'Prüfe, ob alle Angaben zur neuen Wohnung passen.' }, fragen: fragen, hand: Object.assign({ 'dazu:': dazuText, 'zu:': function (rest) { return W().HAND['zu:' + rest] || 'Einzelheiten zu: ' + ((W().FRAGE[rest] || J.BESITZ.filter(function (x) { return x[0] === rest; })[0] || [0, rest]).slice(W().FRAGE[rest] ? 0 : 1))[0]; } }, ['wohnungAlt', 'konto', 'nummern', 'geschlecht', 'postfach', 'kontoGrund', 'auslaenderNummern', 'mitbewohner', 'kindRest', 'geburtsname', 'wohnhaftBei', 'einreise', 'kindergeld', 'lebensunterhalt', 'ausbildungsfoerderung', 'flaeche', 'raeume', 'heizartRest', 'heizart', 'eigentum', 'warmwasserBrennstoff', 'direktzahlung', 'vermieter', 'vermieterIban', 'kontonummern', 'versicherungen', 'mehrAutos', 'unterschrift'].reduce(function (o, h) { o[h] = hand(h); return o; }, {})),
    lauf: function (a, tag, land, privat) { if (AN()) AN().hauptAufraeumen(a); A().wohnungOhneMerker(a); nurEigenes(a, tag, privat); A().wohnungMerken(a); } };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenHauptantrag;
