// Zu wem gehören die Antworten? Neue Partnerin oder neuer Partner, anderes Kind auf derselben Karte: Antworten, die an der alten Person hängen, dürfen nie weitergelten (Fehlerart „erbt Antworten“, 25.12.2026).
// Wer auf einer Karte steht, gehört zur Karte, nicht zum Antrag (Prüfer-Fund 27.12.2026: Ein zum ersten Mal geöffneter Antrag kannte die offene Frage nicht und übernahm Angaben des alten Menschen).
// Ein Merker für alle: a.personenStand.karte = { karten: { Kennung: [Vorname, Nachname, Geburtsdatum] }, anders: { Kennung: true } }. Ist eine Karte fraglich, fragt jeder Antrag zuerst, nichts von ihr steht irgendwo; eine Antwort gilt überall.
// Je Bereich nur noch, was er selbst wissen muss: a.personenStand[bereich] = { partner: Kennung | '' (für wen zuletzt aufgeräumt), anders: { Kennung: true } (dieser Bereich hat nach „Ja“ noch nicht aufgeräumt), karten: nur Personen außerhalb der Akte (zusatz) }.
// Die Fragen-Tabelle ruft aufraeumen() vor jedem Lesen.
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
  // ---------- Der gemeinsame Merker je Karte ----------
  // Akte ohne ihn (bisherige Fassungen): aus allem, was sich schon gemerkt hat, wer hier stand. Weiß eine Stelle einen anderen Vornamen (auch '?' aus einer Weitergabe), bleibt die Frage offen, sonst gilt der jetzige Name. Keine neue Frage ohne Beleg
  function karten(a) {
    var ps = a.personenStand || {}, da = (ps.karte || {}).karten; if (da) return da; var k = {};
    (a.personen || []).forEach(function (p) {
      if (!p.id) return; var neu = teile(p), l = Object.keys(ps).map(function (b) { return ((ps[b] || {}).karten || {})[p.id]; }).filter(Array.isArray), h = Array.isArray(p.hiess) ? p.hiess[p.hiess.length - 1] : null;
      [(a.anlagenWer || {})[p.id], h, p.ekFuer].forEach(function (f) { // [ganzer Name klein, Geburtsdatum, laufende Nummer]
        if (!Array.isArray(f) || (f !== h && (f[2] || 0) !== (p.mensch || 0))) return; if (/^\s/.test(String(f[0]))) return; /* Vorname war leer */ var n = txt(f[0]).split(' '); if (n[0] === '?') l.push(['?', '', '']); else if (n[0] && glatt(n.join(' ')).indexOf(glatt(neu[0])) !== 0) l.push([gross(n[0]), gross(n.slice(1).join(' ')), txt(f[1])]);
      });
      k[p.id] = l.filter(function (v) { return ohneName(v) ? !!glatt(neu[0]) : anderer(v, neu); })[0] || neu;
    }); return k;
  }
  function gross(v) { return v.replace(/(^|[\s-])\S/g, function (x) { return x.toUpperCase(); }); }
  function ohneName(k) { return Array.isArray(k) && k[0] === '?'; } // Aus einer Weitergabe: Beim Absender war offen, ob es noch dieselbe Person ist. Der alte Name geht nicht mit, die Frage bleibt (src/akte-auszug.js, ohneAlteNamen)
  function zweifel(v, p) { return ohneName(v) ? !!glatt(p.vor) : !!v && anderer(v, teile(p)); }
  // Kennungen der Personen im Haushalt, bei denen offen ist, ob noch derselbe Mensch auf der Karte steht
  function unklar(a) { var k = karten(a), an = ((a.personenStand || {}).karte || {}).anders || {}; return (a.personen || []).filter(function (p) { return p.id && !an[p.id] && zweifel(k[p.id], p); }).map(function (p) { return p.id; }); }
  // Jeder Teil einzeln: Leeres wird nachgefüllt, Berichtigtes übernommen; Fraglich bleibt beim alten Stand
  function fort(v, p) { var w = teile(p); return !v ? w : zweifel(v, p) ? v : w.map(function (t, i) { return t || (ohneName(v) ? '' : v[i]) || ''; }); }
  // Beim Auto steht „Wem gehört es?“ als Text. Wird ein Name nur berichtigt, zieht er dort mit, sonst nennt Anlage VM den alten (Laientest 31.12.2026, Test [auto-name]). Heißt noch jemand so, bleibt der Text
  function autoName(a, id, alt, neu, gesagt) {
    if (!Array.isArray(a.autos) || !Array.isArray(alt) || ohneName(alt) || !txt(alt[0]) || !txt(neu[0])) return; var d = A().datum(alt[2]), e = A().datum(neu[2]); if (!gesagt && d && e && d !== e && glatt(alt[1]) !== glatt(neu[1])) return; /* anderer Nachname und anderes Geburtsdatum: vielleicht jemand anderes mit gleichem Vornamen */ var voll = function (t) { return txt(txt(t[0]) + ' ' + txt(t[1])); }, klein = function (v) { return txt(v).replace(/\s+/g, ' ').toLowerCase(); };
    [[voll(alt), voll(neu)], [txt(alt[1]) + ', ' + txt(alt[0]), txt(neu[1]) + ', ' + txt(neu[0])], [txt(alt[0]), txt(neu[0])]].forEach(function (x, i) {
      if (x[0] === x[1] || (i < 2 && !txt(alt[1])) || (a.personen || []).some(function (p) { return p.id !== id && klein(i === 2 ? p.vor : voll(teile(p))) === klein(i === 2 ? alt[0] : voll(alt)); })) return;
      a.autos.forEach(function (z) { if (z && klein(z.wem) === klein(x[0])) z.wem = x[1]; });
    });
  }
  function kartenMerken(a) {
    var alt = karten(a), ps = a.personenStand = a.personenStand || {}, an = (ps.karte || {}).anders || {}, k = {}, neu = !(ps.karte || {}).karten;
    (a.personen || []).forEach(function (p) { if (!p.id) return; k[p.id] = fort(an[p.id] ? null : alt[p.id], p); if (!an[p.id] && alt[p.id] && !zweifel(alt[p.id], p)) autoName(a, p.id, alt[p.id], k[p.id]); }); var alt1 = {}, war = (ps.karte || {}).alt || {}; ps.karte = { karten: k };
    unklar(a).forEach(function (id) { if (neu || war[id]) alt1[id] = true; }); if (Object.keys(alt1).length) ps.karte.alt = alt1; // vor dem gemeinsamen Merker überschrieben: Vielleicht ist die Karte schon neu ausgefüllt (Hinweis in frage())
    if (neu) Object.keys(ps).forEach(function (b) { if (b !== 'karte' && (ps[b] || {}).karten) Object.keys(k).forEach(function (id) { delete ps[b].karten[id]; }); }); // die Namen stehen nur noch an einer Stelle
  }
  // zusatz: Personen außerhalb der Akte merkt sich der Bereich selbst
  function fraglich(a, bereich, zusatz) { var s = (a.personenStand || {})[bereich] || {}; return unklar(a).concat(Object.keys(zusatz || {}).filter(function (id) { return zusatz[id] && !(s.anders || {})[id] && zweifel((s.karten || {})[id], zusatz[id]); })); }
  // fort: Die Karte der Partnerin oder des Partners ist weg oder durch eine neue ersetzt. Dann gilt für Angaben außerhalb der Karte dasselbe wie bei einem anderen Menschen
  function wechsel(a, bereich, zusatz, auchFraglich) {
    var s = (a.personenStand || {})[bereich], l = alle(a, zusatz), neu = s ? Object.keys(s.anders || {}).filter(function (id) { return l[id]; }).concat(s.weg || []) : [], p = partner(a), id = p ? p.id || '' : ''; if (auchFraglich) fraglich(a, bereich, zusatz).forEach(function (x) { if (neu.indexOf(x) < 0) neu.push(x); });
    return (s && s.partner !== id) || (id && neu.indexOf(id) >= 0) ? { partner: true, karten: neu, fort: !!(s && s.partner && s.partner !== id) } : neu.length ? { partner: false, karten: neu } : null;
  }
  function merke(a, bereich, zusatz) {
    var ps = a.personenStand = a.personenStand || {}, alt = ps[bereich] || {}, p = partner(a), k = {};
    Object.keys(zusatz || {}).forEach(function (id) { if (zusatz[id]) k[id] = fort((alt.anders || {})[id] ? null : (alt.karten || {})[id], zusatz[id]); });
    ps[bereich] = { partner: p ? p.id || '' : '', karten: k };
  }
  // l: [{ bereich, weg, zusatz: function (a), alt: function (a) → Stellen mit .stand }]
  // alt: Akte aus einer Fassung, die sich noch nicht gemerkt hat, wer auf den Karten stand: Niemand weiß, ob inzwischen jemand gewechselt hat → einmal „Stimmen diese Angaben noch?“ (nur beim Aufräumen, also vor jedem Bildschirm)
  function ohneStand(a, b) { if (!b.alt || (a.personenStand || {})[b.bereich]) return; b.alt(a).forEach(function (o) { if (o && o.stand) o.stand = ALT; }); }
  var ALT = '2000-01-01';
  function mit(b, a) { return b.zusatz ? b.zusatz(a) : null; }
  function aufraeumen(a, l) { return mitStand(a, function () { A().menschMerken(a); kartenMerken(a); l.forEach(function (b) { ohneStand(a, b); var w = wechsel(a, b.bereich, mit(b, a)); if (w) b.weg(a, w); merke(a, b.bereich, mit(b, a)); }); }); }
  // nurSicher: für fehlende(): Fraglich zählt weiter als beantwortet, gefragt wird nur 'personGewechselt'. Sonst (für alles, was gefüllt oder gezeigt wird): fragliche Karten sind in der Kopie leer, auch was mehrere Anträge gemeinsam nutzen (Familienstand, Arbeit, Geld …)
  function passend(a, l, nurSicher) {
    var w = l.map(function (b) { return wechsel(a, b.bereich, mit(b, a), !nurSicher); }), f = nurSicher ? [] : unklar(a), c; if (!w.some(Boolean) && !f.length) return a;
    c = kopie(a); l.forEach(function (b, i) { if (w[i]) b.weg(c, w[i]); }); if (f.length && AN()) AN().kartenLeeren(c, f); return c;
  }
  function AN() { return typeof AkteAnlagen !== 'undefined' ? AkteAnlagen : typeof require === 'function' ? require('./akte-anlagen.js') : null; }
  // Offene Fragen: [{ id, seite, person | wer, grund }]. grund widerspruch: solange füllt der Bildschirm nichts
  function offene(a, l) {
    var aus = unklar(a); (l || []).forEach(function (b) { fraglich(a, b.bereich, mit(b, a)).forEach(function (id) { if (aus.indexOf(id) < 0) aus.push(id); }); });
    return aus.map(function (id) { var i = (a.personen || []).map(function (p) { return p.id; }).indexOf(id), e = { id: 'personGewechselt', seite: 'person' }; if (i >= 0) e.person = i; else e.wer = 'B'; e.grund = 'widerspruch'; return e; });
  }
  // Eine Antwort gilt für alle Anträge. Bei „Ja“ räumt jeder Bereich selbst auf (anders); der alte Name bleibt im Merker, bis die Karte geleert ist (Autos stehen unter dem Namen)
  function antworte(a, id, ja, zusatz, frage) {
    var p = (a.personen || []).filter(function (x) { return x.id === id; })[0], ps = a.personenStand = a.personenStand || {};
    if (!p) { Object.keys(ps).forEach(function (b) { if (b === 'karte' || fraglich(a, b, zusatz).indexOf(id) < 0) return; var s = ps[b]; if (ja) (s.anders = s.anders || {})[id] = true; else s.karten[id] = teile(alle(a, zusatz)[id]); }); return; }
    if (!(ps.karte || {}).karten) kartenMerken(a); if (ja) anders(a, id); else { autoName(a, id, ps.karte.karten[id], teile(p), true); ps.karte.karten[id] = teile(p); if (ps.karte.anders) delete ps.karte.anders[id]; if (ps.karte.alt) delete ps.karte.alt[id]; }
    if (ja) A().menschNeu(a, p); else A().menschGleich(p, frage); // gilt auch für Konto, Nummern, Arbeitsweg und Besitz
  }
  function anders(a, id) { Object.keys(a.personenStand || {}).forEach(function (b) { var s = a.personenStand[b]; (s.anders = s.anders || {})[id] = true; }); }
  // „Ein anderer Mensch“ steht fest, auch wenn anderer() es nicht vermutet (Vater und Sohn mit gleichem Namen); sofort räumen, sonst löschte es später neu Beantwortetes
  function andererMensch(a, id) { anders(a, id); sofort(a); kartenMerken(a); }
  // Karte entfernt: räumt wie ein anderer Mensch auf der Karte, sonst holte „Stimmt das noch? Ja“ ihre Angaben zurück (28.12.2026). s.weg gilt nur für dieses Aufräumen. → was geräumt wurde, für „Rückgängig“ (zurueckLegen)
  function entfernt(a, id, davor) {
    var ps = a.personenStand || {}; Object.keys(ps).forEach(function (b) { if (b !== 'karte' && id) ps[b].weg = [id]; }); sofort(a); if (AN()) AN().aufraeumen(a);
    Object.keys(a.personenStand || {}).forEach(function (b) { delete a.personenStand[b].weg; }); return { davor: davor, nach: kopie(a) };
  }
  // Nur, was das Aufräumen geändert hat und seitdem niemand neu beantwortet hat, kommt zurück. Personen über ihre Kennung; Besitz und Autos: src/akte.js, besitzZurueck
  function zurueckLegen(a, w) {
    var J = JSON.stringify, objekt = function (o) { return !!o && typeof o === 'object' && !Array.isArray(o); }, nachIds = function (l) { var o = {}; (l || []).forEach(function (p) { if (p.id) o[p.id] = p; }); return o; };
    var legen = function (jetzt, davor, nach) { Object.keys(Object.assign({}, davor, nach)).forEach(function (k) { if (J(davor[k]) === J(nach[k])) return; if (objekt(davor[k]) && objekt(nach[k]) && objekt(jetzt[k])) legen(jetzt[k], davor[k], nach[k]); else if (J(jetzt[k]) === J(nach[k])) { if (davor[k] === undefined) delete jetzt[k]; else jetzt[k] = davor[k]; } }); };
    var x = kopie(w.davor), y = kopie(w.nach), je = nachIds(a.personen), vor = nachIds(x.personen), nach = nachIds(y.personen); [x, y].forEach(function (o) { ['personen', 'besitz', 'autos'].forEach(function (k) { delete o[k]; }); });
    legen(a, x, y); Object.keys(vor).forEach(function (id) { if (je[id] && nach[id]) legen(je[id], vor[id], nach[id]); });
  }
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
  function vorAntwort(a, id, gleich) { if (innen || tief || !id) return; if (gleich) { if (entschieden(a, id)) zurueckholen(a, id); else vergiss(a, id); } else { aufheben(a, [id]); if (gueltig(a) && a.vorWechsel.personen[id]) a.vorWechsel.personen[id].ja = true; } }
  // Ohne Blick: Fragt ein Antrag, der ein woanders lebendes Kind ausblendet ('kindAussen'), räumten sonst auch die anderen Anträge dieses Kind nicht auf (Fund 28.12.2026: Kindergeld behielt Antworten zur alten Partnerin)
  function entscheide(a, id, gleich, zusatz, frage) {
    var l = (a.personen || []).filter(function (p) { return p.rolle === 'kindAussen'; }); l.forEach(ohneBlick); try { entscheideGanz(a, id, gleich, zusatz, frage); } finally { (a.personen || []).forEach(function (p) { if (l.some(function (q) { return q.id === p.id; }) && p.rolle === 'kind') p.rolle = 'kindAussen'; }); }
  }
  function entscheideGanz(a, id, gleich, zusatz, frage) {
    vorAntwort(a, id, gleich);
    mitStand(a, function () {
      A().menschMerken(a); antworte(a, id, !gleich, zusatz, frage); if (!gleich && zusatz && a.vorWechsel) sofort(a); if (zusatz || !id) return; var X = AN(); if (X) X.vonAussen(a, id, gleich); /* Jobcenter fragt dann nicht noch einmal */ if (!gleich) { sofort(a); kartenMerken(a); }
    });
  }
  // ---------- „Ja, eine andere Person“ war ein Fehltipp (28.12.2026) ----------
  // Bei einem Wechsel wird die Karte geleert wie immer. Der Stand davor liegt als Text in a.vorWechsel: Kein Rechenteil, Bildschirm, Vorschlag oder Vordruck liest ihn, in die Weitergabe geht er nie (src/akte-auszug.js, STILL).
  // a.vorWechsel = { davor: Akte als Text, nach: Prüftext der Akte nach dem Wechsel, personen: { Kennung: { alt: [Name, Datum] | null, ja: true (ausdrücklich „andere Person“) } } }
  // Er gilt nur, solange seitdem nichts eingetragen wurde (Prüftext gleich). Die erste Angabe für die neue Person löscht ihn. So kann nichts Altes und Neues zusammenkommen: Zurück geht nur der ganze Stand oder nichts.
  // Zurück: Auf der Karte stehen wieder genau der alte Name und das alte Geburtsdatum, oder jemand wählt „Nein, ich habe nur etwas berichtigt“. Sind mehrere Karten gewechselt, bleiben die anderen gewechselt.
  // Konto und Nummern liegen getrennt: privatAufheben(), privatZurueck()
  var innen = false, tief = 0, AUTO = /^(personenStand|anlagenWer|gefragt|gesehen|fragenEntwurf|vorWechsel|menschNr|erzeugt|formularWahl|familienstandPruefen|quelleFuer|quelleNachweis|absender|wohnungFuer|fallAntraege|vorschlagWeg|haushaltOk)$/; // merkt sich SoLo selbst, keine Angabe der Person (quelleFuer: woher ein Wert aus Check oder Bescheid stammt; fallAntraege: welche Anträge im Fall stehen; vorschlagWeg: verworfene Vorschläge; haushaltOk: Zahl der Personen bestätigt)
  function fuerMensch(p) { return [glatt(txt(txt(p.vor) + ' ' + txt(p.nach))), A().datum(p.geb)]; }
  function draussen(a) { return a.eg && a.eg.aussen ? { aussen: a.eg.aussen } : {}; }
  function alleHier(a) { return alle(a, draussen(a)); }
  // Manche Anträge zeigen ein Kind, das woanders lebt, vorübergehend als 'kindAussen' (src/fragen/verzeichnis.js, mitDemBlick); gemerkt wird immer 'kind'
  function ohneBlick(p) { if (p.rolle === 'kindAussen') p.rolle = 'kind'; }
  function text(a) { var c = kopie(a); (c.personen || []).forEach(ohneBlick); return JSON.stringify(c); }
  // Was SoLo selbst folgert (src/akte.js, annahme: Merker _auto), ist kein Eintrag, solange es unverändert dasteht
  function gefolgert(o) { if (o) delete o._gesehen; if (!o || !o._auto) return; Object.keys(o._auto).forEach(function (k) { [o, o.jn].forEach(function (z) { if (z && z[k] === o._auto[k]) delete z[k]; }); }); delete o._auto; }
  function abdruck(a) {
    var c = {}; Object.keys(a).forEach(function (k) { if (!AUTO.test(k)) c[k] = a[k]; }); c = kopie(c); [c, c.vermoegen].concat(c.personen || []).forEach(gefolgert); var l = alleHier(c); Object.keys(l).forEach(function (id) { ohneBlick(l[id]); ['vor', 'nach', 'geb', 'hiess', 'ekFuer', 'mensch'].forEach(function (k) { delete l[id][k]; }); });
    Object.keys(c).forEach(function (k) { var o = c[k]; if (o && typeof o === 'object' && !Array.isArray(o)) { if (/^\d{4}-\d{2}-\d{2}$/.test(o.stand)) delete o.stand; delete o.standFuer; } }); // „bestätigt am, für wen“ je Antrag: ein Datum, keine Angabe
    var leer = function (o) { if (!o || typeof o !== 'object') return o; if (Array.isArray(o)) { o.forEach(leer); return o; } Object.keys(o).sort().forEach(function (k) { var v = o[k]; delete o[k]; if (v && typeof v === 'object') { leer(v); if (!Object.keys(v).length) return; } if (v !== '' && v != null) o[k] = v; }); return o; }; return JSON.stringify(leer(c)); // Leeres zählt nicht, Reihenfolge auch nicht
  }
  function gueltig(a) { var h = a.vorWechsel; return !!h && typeof h.davor === 'string' && !!h.personen && h.nach === abdruck(a); }
  // Was tun() ändert, ist SoLos eigenes Aufräumen und zählt nicht als Eintrag
  function mitStand(a, tun) {
    if (innen || tief) { tun(); return a; } if (a.vorWechsel) pruefeZurueck(a); tief++; try { tun(); } finally { tief--; } if (a.vorWechsel) a.vorWechsel.nach = abdruck(a); return a;
  }
  // Vor dem Leeren: Stand merken. Ist schon einer gemerkt und seitdem nichts eingetragen, bleibt der ältere
  function aufheben(a, ids) {
    if (innen || !ids.length) return; if (a.vorWechsel && !tief && !gueltig(a)) delete a.vorWechsel; var l = alleHier(a), h = a.vorWechsel, k = karten(a), eg = ((a.personenStand || {}).eg || {}).karten || {};
    if (!h) h = a.vorWechsel = { davor: text(a), personen: {}, nach: '', seit: heute() };
    ids.forEach(function (id) {
      var p = l[id]; if (!p || h.personen[id]) return; var m = Array.isArray(p.hiess) && p.hiess.length ? p.hiess[p.hiess.length - 1] : null, v = id === 'aussen' ? eg.aussen : k[id], alt = m ? [glatt(m[0]), m[1]] : Array.isArray(v) && !ohneName(v) ? fuerMensch({ vor: v[0], nach: v[1], geb: v[2] }) : null;
      h.personen[id] = { alt: alt && alt[0] && JSON.stringify(alt) !== JSON.stringify(fuerMensch(p)) ? alt : null }; // Vater und Sohn mit denselben Angaben: kein Zurück über den Namen
    }); h.nach = abdruck(a);
  }
  // Vor jedem Speichern und nach jedem Lesen der Akte (src/antragsweg-app.js, src/akte-check-app.js): Ist die Person zurück, steht ihr ganzer Stand auch im Speicher (Prüfer-Fund 28.12.2026: nur auf dem
  // Bildschirm, die Weitergabe enthielt eine leere Karte). Ist weitergemacht oder der Wechsel über 30 Tage her, ist der alte Stand gleich aus dem Speicher weg
  var TAGE = 30; function heute() { return new Date().toISOString().slice(0, 10); }
  function zumSpeichern(a) { var h = a && a.vorWechsel; if (!h) return a; if (!/^\d{4}-\d{2}-\d{2}$/.test(h.seit) || Math.abs(Date.parse(heute()) - Date.parse(h.seit)) > TAGE * 864e5) delete a.vorWechsel; else if (!innen && !tief) pruefeZurueck(a); return a; }
  function vergiss(a, id) { var h = a.vorWechsel; if (!h || !h.personen || !h.personen[id]) return; delete h.personen[id]; if (!Object.keys(h.personen).length) delete a.vorWechsel; }
  // Für die Frage „Ist das eine andere Person?“: Hier wurde gerade „Ja“ gewählt, und es ist noch nichts weiter eingetragen
  function entschieden(a, id) { return !!((((a.vorWechsel || {}).personen || {})[id]) || {}).ja && gueltig(a); }
  function pruefeZurueck(a) {
    if (!gueltig(a)) { delete a.vorWechsel; return; } var l = alleHier(a), h = a.vorWechsel.personen; Object.keys(h).forEach(function (id) { if (a.vorWechsel && h[id].alt && l[id] && JSON.stringify(h[id].alt) === JSON.stringify(fuerMensch(l[id]))) { zurueckholen(a, id); h = (a.vorWechsel || {}).personen || {}; } });
  }
  // Woher ein Wert aus Check oder Bescheid stammt (src/akte.js, quelleMerken): Was seit dem Wechsel im Check anders ist, wurde vielleicht für die andere Person eingetragen und gilt für die zurückgekehrte nicht
  function herkunftZurueck(alt, neu) {
    if (!alt || !neu || !alt.w || !neu.w || alt.v !== neu.v) return alt || neu; var o = kopie(alt); Object.keys(neu.w).forEach(function (n) { var x = o.w[n], y = neu.w[n]; if (!x || x.w !== y.w) o.w[n] = { w: y.w, x: true }; }); return o;
  }
  function zurueckholen(a, id) {
    var h = a.vorWechsel, herkunft = a.quelleFuer, liste = a.fallAntraege, jetzt = alleHier(a), name = {}, nr = +a.menschNr || 0, b; try { b = JSON.parse(h.davor); } catch (e) { delete a.vorWechsel; return; }
    Object.keys(jetzt).forEach(function (x) { name[x] = { vor: jetzt[x].vor, nach: jetzt[x].nach, geb: jetzt[x].geb }; }); var leute = {}; (a.personen || []).forEach(function (p) { if (p.id) leute[p.id] = p; }); if (a.eg && a.eg.aussen) leute.aussen = a.eg.aussen;
    // dieselben Objekte weiterbenutzen: Das Namensfeld auf dem Bildschirm schreibt noch hinein
    var behalten = function (id, q) { var p = leute[id]; if (!p || !q) return q; Object.keys(p).forEach(function (k) { delete p[k]; }); return Object.assign(p, q); }; b.personen = (b.personen || []).map(function (q) { return behalten(q.id, q); }); if (b.eg && b.eg.aussen) b.eg.aussen = behalten('aussen', b.eg.aussen);
    Object.keys(a).forEach(function (k) { delete a[k]; }); Object.assign(a, b); delete a.vorWechsel; if (liste) a.fallAntraege = liste; else delete a.fallAntraege; /* gehört zum Fall, nicht zur Person: inzwischen Gewähltes bleibt */ if (herkunft || a.quelleFuer) a.quelleFuer = herkunftZurueck(a.quelleFuer, herkunft); if (nr > (+a.menschNr || 0)) a.menschNr = nr; // Kennungen nie zweimal vergeben: Inzwischen Eingetragenes bliebe sonst gültig
    var l = alleHier(a); Object.keys(name).forEach(function (x) { if (l[x]) ['vor', 'nach', 'geb'].forEach(function (k) { if (name[x][k] === undefined) delete l[x][k]; else l[x][k] = name[x][k]; }); });
    var rest = {}; Object.keys(h.personen).forEach(function (x) { if (x !== id && l[x]) rest[x] = h.personen[x]; }); if (!Object.keys(rest).length) return;
    innen = true; try { A().menschMerken(a); Object.keys(rest).forEach(function (x) { if (rest[x].ja) entscheide(a, x, false, x === 'aussen' ? draussen(a) : null); }); if (rest.aussen) sofort(a); } finally { innen = false; } a.vorWechsel = { davor: h.davor, personen: rest, nach: '', seit: h.seit }; a.vorWechsel.nach = abdruck(a);
  }
  // Konto und Nummern (lotse.akte-privat): neu = was gespeichert werden soll, bisher = was gespeichert ist. Nimmt ein Wechsel etwas heraus, bleibt es in neu.vorWechsel, bis feststeht, wem es gehört. Kein Bildschirm bekommt es (src/antragsweg-app.js nimmt es beim Lesen heraus).
  // Steht für die neue Person schon etwas da, ist weitergemacht: Dann ist beides weg
  function privatAufheben(a, bisher, neu) {
    if (!neu) return neu; var alt = bisher || {}, h = Object.assign({}, alt.vorWechsel), l = {}, ich = (a.personen || [])[0]; h.personen = Object.assign({}, h.personen); delete neu.vorWechsel; if (!a.vorWechsel || !gueltig(a)) return neu;
    var werte = function (o) { return !!o && Object.keys(o).some(function (k) { return k !== 'fuer' && k !== 'personen' && k !== 'salz' && k !== 'vorWechsel' && txt(o[k]); }); }, weiter = false, an = a.vorWechsel.personen; (a.personen || []).forEach(function (p) { l[p.id] = p; });
    Object.keys(an).forEach(function (id) {
      var p = l[id], x = (neu.personen || {})[id], y = (alt.personen || {})[id]; if (!p) return; if (werte(x) && A().passung(x.fuer, p) === 'gleich') weiter = true; else if (!werte(x) && werte(y) && A().passung(y.fuer, p) !== 'gleich') h.personen[id] = y;
      if (p !== ich) return; if (txt(neu.iban) || txt(neu.inhaber)) { if (A().passung(neu.fuer, p) === 'gleich') weiter = true; } else if ((txt(alt.iban) || txt(alt.inhaber)) && A().passung(alt.fuer, p) !== 'gleich') h.konto = { iban: alt.iban, inhaber: alt.inhaber, fuer: alt.fuer };
    });
    if (weiter) { delete a.vorWechsel; return neu; } if (h.konto || Object.keys(h.personen).length) neu.vorWechsel = h; return neu;
  }
  // Nach jedem Speichern der Akte: Ist die Person zurück, kommen auch ihre Nummern zurück (nur, wenn sie wirklich zu ihr gehören und der Platz leer ist); ist weitergemacht, sind sie weg. → true: privat hat sich geändert
  function privatZurueck(a, privat) {
    var h = (privat || {}).vorWechsel; if (!h) return false; var ich = (a.personen || [])[0], rest = { personen: {} }, noch = gueltig(a), vor = JSON.stringify(privat); privat.personen = privat.personen || {};
    if (h.konto) { if (ich && !txt(privat.iban) && !txt(privat.inhaber) && h.konto.fuer && A().passung(h.konto.fuer, ich) === 'gleich') { ['iban', 'inhaber', 'fuer'].forEach(function (k) { if (h.konto[k] !== undefined) privat[k] = h.konto[k]; }); } else if (noch && a.vorWechsel.personen[(ich || {}).id]) rest.konto = h.konto; }
    Object.keys(h.personen || {}).forEach(function (id) { var p = (a.personen || []).filter(function (x) { return x.id === id; })[0], z = h.personen[id]; if (!p || !z) return; if (z.fuer && A().passung(z.fuer, p) === 'gleich') { if (!Object.keys(privat.personen[id] || {}).some(function (k) { return k !== 'fuer' && txt(privat.personen[id][k]); })) privat.personen[id] = z; } else if (noch && a.vorWechsel.personen[id]) rest.personen[id] = z; });
    if (rest.konto || Object.keys(rest.personen).length) privat.vorWechsel = rest; else delete privat.vorWechsel; return JSON.stringify(privat) !== vor;
  }
  // Die Frage dazu, gleich in allen Fragen-Tabellen
  function frage() {
    var karte = function (k) { var x = k.x || {}, aussen = x.wer === 'B' && x.person == null; return { id: aussen ? 'aussen' : (k.p || {}).id, p: (aussen ? (k.a.eg || {}).aussen : k.p) || {}, z: aussen ? { aussen: (k.a.eg || {}).aussen } : null }; };
    var alt = function (k) { var c = karte(k), t = null; if (!c.z) return unklar(k.a).indexOf(c.id) >= 0 ? karten(k.a)[c.id] : null; Object.keys(k.a.personenStand || {}).forEach(function (b) { if (!t && fraglich(k.a, b, c.z).indexOf(c.id) >= 0) t = k.a.personenStand[b].karten[c.id]; }); return t; }, kind = function (k) { return karte(k).p.rolle === 'kind'; };
    return { art: 'wahl', zurueckAnders: true, text: function (k) { return kind(k) ? 'Ist das ein anderes Kind als vorher?' : 'Ist das eine andere Person als vorher?'; },
      hilfe: function (k) {
        var v = alt(k), n = teile(karte(k).p), id = karte(k).id, m = (k.a.personenStand || {}).karte, frueher = !karte(k).z && !!v && !ohneName(v) && (!m || (m.alt || {})[id]); if (frueher) { var h = 'Vorher: ' + v[0] + '. Jetzt: ' + n[0] + '. Hast du alle Angaben schon geändert? Dann wähle „Nein“.'; return h.length > 140 ? 'Hast du alle Angaben schon geändert? Dann wähle „Nein“.' : h; }
        var t = v && !ohneName(v) ? 'Vorher: ' + v[0] + (v[2] ? ', geboren am ' + v[2] : '') + '. Jetzt: ' + n[0] + (n[2] ? ', geboren am ' + n[2] : '') + '.' : ''; return t.length > 140 ? 'Der Vorname ist anders als bei deinen letzten Antworten.' : t; },
      wahl: function (k) { return [['ja', kind(k) ? 'Ja, ein anderes Kind' : 'Ja, eine andere Person', 'Dann fragen wir die Angaben dazu neu, auch einige zum Haushalt'], ['nein', 'Nein, ich habe nur etwas berichtigt', 'Alle Antworten bleiben']]; },
      lies: function (k) { return entschieden(k.a, karte(k).id) ? 'ja' : undefined; }, setz: function (k, v) { var c = karte(k); entscheide(k.a, c.id, v !== 'ja', c.z); } };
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
  return { entfernt: entfernt, zurueckLegen: zurueckLegen, zumSpeichern: zumSpeichern, aufheben: aufheben, vorAntwort: vorAntwort, entschieden: entschieden, mitStand: mitStand, privatAufheben: privatAufheben, privatZurueck: privatZurueck, unklar: unklar, kartenMerken: kartenMerken, frage: frage, offene: offene, antworte: antworte, entscheide: entscheide, andererMensch: andererMensch, partner: partner, wechsel: wechsel, aufraeumen: aufraeumen, passend: passend, kopie: kopie, FAMILIE: FAMILIE, zuMirWeg: zuMirWeg, seit: seit, seitFehlt: seitFehlt, fremd: fremd, hausNr: hausNr, plzFehlt: plzFehlt, ohneFest: ohneFest, anschrift: anschrift };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PersonenStand;
