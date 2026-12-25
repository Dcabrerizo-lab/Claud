// Ansicht zu „Hat sich etwas geändert?“ (Rechenteil: src/aenderung.js). Auftrag David 25.12.2026. Nur in SoLo Start (scripts/build.js, mit antragsweg).
//  - Merken: Stellt jemand in „Meine Anträge“ auf „abgeschickt“ oder „Bescheid da“, merkt SoLo die Angaben des Checks von heute (Aenderung.merken). Nach „Bescheid da“ fragt SoLo, ob
//    bewilligt wurde; den Betrag nimmt es aus dem geprüften Bescheid, wenn dort dasselbe Datum steht. Wer schon etwas ohne SoLo bekommt: einmal freiwillig „Bekommst du schon etwas davon?“.
//  - Zeigen: eine Karte auf der Startseite und in „Meine Anträge“, nur bei einem Ergebnis. Tippen öffnet die Seite „Das ändert sich für dich“ (Unterseite aenderung von „Mein Ordner“):
//    Grund (alt → neu), je Leistung ein Knopf (Antrag vorbereiten oder Änderung melden mit Brief), Rückfragen mit Ja/Nein, Unverändertes klein in einer Zeile.
//  - Wegklicken merkt sich genau diese Änderung (Prüfzahl ohne Inhalt); kommt etwas dazu, erscheint die Karte wieder.
//  - Antworten bleiben sichtbar und änderbar (Prüfung 10774294, E2): „Bewilligt: nein – ändern“ am Eintrag, dazu Rückgängig. Nach einem Widerspruch wird neu gefragt (E1).
//  - „Erledigt“ merkt zusätzlich den gezeigten Stand (merkGez): Geht eine Änderung wieder zurück, meldet sich SoLo noch einmal (E3). Der Stand des Antrags bleibt unberührt.
//  - Rückdatiert abgeschickt: SoLo fragt, ob die Angaben damals dieselben waren; sonst gibt es keinen früheren Stand (E4).
//  - „Ansicht für Ratsuchende“ im Beratungsmodus (nurLesen): Karte, Seite und Brief sind zu sehen, Fragen, „ändern“ und „Erledigt“ nicht. Den Stand eines Antrags kann man dort wie bisher setzen; gemerkt wird dann auch.
//  - Speicher: keine eigene Ablage. Antworten, Weggeklicktes und „schon gefragt“ stehen als Feld x in lotse.antraege (src/antraege.js), je Vorgang, mit PIN verschlüsselt, mit dem Vorgang
//    kopiert und gelöscht. Geht bei der Weitergabe nie mit (src/weitergabe.js ohneMerk).
// Texte zurzeit nur Deutsch (lang="de"), in anderen Sprachen mit dem übersetzten Hinweis ant.nurDe. Der Brief ist immer Deutsch.
/* global Aenderung, Antraege, Rules */
/* exported AenderungApp */
var AenderungApp = (function () {
  'use strict';
  // ctx = { t, lang(), datumDe(Date), angaben() → Angaben des Checks oder null, anschrift() → { str, plz, ort } oder null, akte() → Haushaltsakte oder null,
  //         zeigen() (öffnet die Seite), zurueck() (zu „Meine Anträge“), check() (öffnet den Check), startAus() → true: Karte auf der Startseite nicht zeigen, nurLesen() → Ansicht für Ratsuchende im Beratungsmodus }
  var ctx = null, frage = {} /* je Leistung offenes Feld am Eintrag: 'bis' | 'stand' */, offenBrief = '', eigen = '', letzte = { k: '', r: null };
  var SCHON = ['kindergeld', 'wohngeld', 'kiz', 'ggeld', 'gsa', 'uvg', 'elterngeld', 'pflege'];
  var BEZUG = { kindergeld: 'kindergeld', wohngeld: 'wohngeld', kiz: 'kiz', ggeld: 'grundsicherungsgeld', gsa: 'sozialamt' };
  var PRUEF = { wohngeld: ['wg-b-wg', 'wg-datum', 'wg'], kiz: ['kz-b-kiz', 'kz-datum', 'fk'], ggeld: ['bs-b-zahl', 'bs-datum', 'jc'], gsa: ['ga-b-zahl', 'ga-datum', 'sa'] }; // Felder der Bescheid-Prüfung
  // Leistungen, die für eine bestimmte Zeit bewilligt werden: ohne Enddatum erinnert SoLo an den Bescheid
  var BEFRISTET = ['wohngeld', 'kiz', 'ggeld', 'gsa', 'hlu', 'bafoeg', 'bab', 'but', 'elterngeld', 'alg1', 'asylblg', 'rundfunk', 'zuzahl'];
  var T = {
    zeile: { ja: 'Bewilligt: ja', nein: 'Bewilligt: nein', bis: ', bis {datum}', neuNein: 'Neuer Antrag{vom}: nicht bewilligt. Der frühere Bescheid gilt weiter.', ohne: 'Für diesen Antrag ist kein früherer Stand gespeichert.', neuLaeuft: 'Neuer Antrag{vom} läuft. Dafür ist kein früherer Stand gespeichert.', jaOhne: 'Bewilligt: ja. Dafür ist kein früherer Stand gespeichert.' },
    selbst: 'SoLo merkt hier nicht, wenn sich etwas ändert. Melde Änderungen der Stelle selbst.', abJetzt: 'Ab jetzt vergleichen', fWelcherOhne: 'Gehört der Bescheid zu deinem neuen Antrag?', laeuft: 'Dein neuer Antrag läuft.', laeuftN: '{namen}: Dein neuer Antrag läuft.',
    aendern: 'ändern', bisFrage: 'Bis wann gilt der Bescheid?', bisHilfe: 'Freiwillig. Das Datum steht im Bescheid beim Bewilligungszeitraum. SoLo erinnert dich dann rechtzeitig.', bisFalsch: 'Trage einen Tag nach deinem Antrag ein.', weissNicht: 'Weiß ich nicht', bisEintragen: 'Datum eintragen', bisAendern: 'Datum ändern',
    ohneBis: 'SoLo weiß nicht, wann deine Bewilligung endet. Sieh im Bescheid nach und stell den neuen Antrag rechtzeitig.', ohneBisN: '{namen}: SoLo weiß nicht, wann die Bewilligung endet. Sieh im Bescheid nach und stell den neuen Antrag rechtzeitig.',
    fDamals: 'Waren deine Angaben beim Abschicken dieselben wie jetzt im Check?', fDamalsD: 'Waren deine Angaben am {datum} dieselben wie jetzt im Check?', fWid: 'Hat das Amt {name} nach deinem Widerspruch bewilligt?', schonNoch: 'Ich bekomme noch andere Leistungen', offenA: 'Bei {namen} hängt es von deiner Antwort oben ab.', nochmal: 'Das ändert sich für dich: noch einmal ansehen', antwU: 'Umgezogen', antwK: 'Noch dieselben Kinder', geaendert: 'Geändert.',
    h: 'Das ändert sich für dich', karte1: 'Bei {name} könnte sich etwas ändern', karteN: 'Bei {n} Leistungen könnte sich etwas ändern', karteF: 'Eine kurze Frage zu deinen Anträgen', ansehen: 'Ansehen', leer: 'Zurzeit gibt es hier nichts zu tun.',
    grund: 'Das ist anders als am {datum}:', grundZeit: 'Das ist neu:', melden: 'Bitte melde die Änderung', meldenV: 'Vielleicht musst du es melden', nichtBer: 'SoLo kann den Unterschied nicht berechnen',
    kAntrag: 'Antrag vorbereiten', kMelden: 'Änderung melden', kCheck: 'Angaben prüfen', auchMelden: 'Sag der Stelle die Änderung auch sofort.', auchMeldenV: 'Vielleicht musst du die Änderung auch melden.', auchBrief: 'Brief dafür öffnen', auchAntrag: 'Ein neuer Antrag ist danach auch möglich.', antragDaten: 'Deine Daten sind schon drin.', brief: 'SoLo schreibt den Brief für dich.',
    folge: 'Folgeantrag', ruhig: 'Verglichen mit deinen früheren Angaben ändert sich nichts bei {namen}.', ohneSelbst: 'Melde Änderungen dort selbst.', ohne: 'Für {namen} ist kein früherer Stand gespeichert. SoLo kann nicht sagen, ob sich etwas geändert hat.', stand: 'Entscheiden muss das Amt.',
    weg: 'Erledigt, nicht mehr zeigen', wegOk: 'Der Hinweis ist weg. Ändert sich noch etwas, meldet sich SoLo wieder.', fehler: 'Das ließ sich nicht speichern.', ja: 'Ja', nein: 'Nein',
    fUmzug: 'Bist du umgezogen?', fKinder: 'Leben noch dieselben Kinder bei dir?', fBew: 'Hat das Amt {name} bewilligt?', fWelcher: 'Gehört der Bescheid zu deinem Antrag vom {datum}?', fSchon: 'Bekommst du schon etwas davon?', fSchonT: 'Dann sagt dir SoLo später, ob sich etwas ändert. Die Antwort ist freiwillig.', merken: 'Merken', nichts: 'Nichts davon', gemerkt: 'Gemerkt.',
    bLabel: 'Brief an die Stelle', bT: 'Prüfe den Text. Lücken [ … ] füllst du selbst aus.', drucken: 'Drucken oder teilen'
  };
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function s(k, p) { var x = T[k] || Aenderung.TEXTE[k] || k; Object.keys(p || {}).forEach(function (n) { x = x.split('{' + n + '}').join(String(p[n])); }); return x; }
  function name(id) { return Rules.NAMES[id] || id; }
  function namen(l) { return aufzaehlen(l.filter(function (x, i) { return l.indexOf(x) === i; }).map(name)); }
  function aufzaehlen(n) { return n.length > 1 ? n.slice(0, -1).join(', ') + ' und ' + n[n.length - 1] : n[0] || ''; }
  function tagDe(iso) { return +iso.slice(8, 10) + '.' + +iso.slice(5, 7) + '.' + iso.slice(0, 4); }
  function euro(x) { var n = Number(String(x == null ? '' : x).replace(',', '.')); return isFinite(n) ? n.toLocaleString('de-DE', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €' : String(x); }
  function pruefzahl(o) { var t = JSON.stringify(o), h = 2166136261; for (var i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return ('0000000' + (h >>> 0).toString(16)).slice(-8); }
  function deutsch(e) { e.lang = 'de'; e.dir = 'ltr'; return e; }
  function nurDe(box) { if (ctx.lang() !== 'de') box.appendChild(el('p', 'small muted aend-nurde', ctx.t('ant.nurDe'))); }

  // ---------- Vergleich ----------
  function kinder() { // Geburtsdaten nur, wenn sie für alle Kinder der Akte da sind
    var a = ctx.akte(), l = a && Array.isArray(a.personen) ? a.personen.filter(function (p) { return p && p.rolle === 'kind'; }) : [];
    var g = l.map(function (p) { var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(String(p.geb || '').trim()); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : ''; });
    return g.length && g.every(Boolean) ? g : [];
  }
  function schluessel(a, geb) { return { u: pruefzahl(['u', a.miete, a.mietstufe, a.plz, ctx.anschrift()]), k: pruefzahl(['k', a.kids, a.kidsU6, a.kids14, a.young, geb]) }; } // Antwort gilt nur für genau diesen Stand
  function ergebnis() {
    var d = ctx && Antraege.daten(), a = d && Object.keys(d.a).length ? ctx.angaben() : null; if (!a) return null;
    var geb = kinder(), an = ctx.anschrift(), tag = Antraege.heute(), k = JSON.stringify([d, a, geb, an, tag]); if (letzte.k === k) return letzte.r;
    var q = (d.x || {}).q || {}, sk = schluessel(a, geb), o = { kinder: geb, anschrift: an };
    if (q.u && q.u[0] === sk.u) o.umgezogen = q.u[1]; if (q.k && q.k[0] === sk.k) o.dieselbenKinder = q.k[1];
    var e0 = {}, gez = {}; Object.keys(d.a).forEach(function (id) {
      var e = Object.assign({}, d.a[id]), m, g = e.merkGez; if (e.damals) { if (e.merkNeu) delete e.merkNeu; else delete e.merk; } e0[id] = e; // Angaben beim Abschicken noch ungeklärt: nicht vergleichen
      m = e.merk && e.merk.stand === 'abgelehnt' && e.merkNeu ? e.merkNeu : e.merk; if (g && m && g.tag >= m.tag) gez[id] = { s: e.s, hatWid: e.hatWid, neuFragen: e.neuFragen, merk: Object.assign({}, g, { stand: m.stand }) };
    });
    var r = Aenderung.vergleiche({ v: 1, a: e0 }, a, tag, o), weg = (d.x || {}).w || [], F = /umgezogen|dieselbenKinder/;
    var wichtig = function (x) { return x.art !== 'gleich' || x.folge.length || x.hinweise.some(function (h) { return !F.test(h); }); };
    var sig = function (x) { return pruefzahl([x.leistung, !!x.folgeantrag, x.art, x.aenderungen.map(function (y) { return [y.key, y.feld, y.alt, y.neu]; }), x.zeit, x.folge.map(function (y) { return [y.tun, y.vielleicht]; })]); };
    // Seit „Erledigt“ hat sich wieder etwas geändert (auch zurück zum Stand des Antrags): zählt immer als neu
    var wieder = {}; if (Object.keys(gez).length) Aenderung.vergleiche({ v: 1, a: gez }, a, tag, o).eintraege.forEach(function (x) { if (x.beantragt && wichtig(x)) wieder[x.leistung] = x; });
    // Läuft schon ein neuer Antrag, nicht noch einmal zum Antrag raten: nur melden
    var laeuft = []; r.eintraege.forEach(function (x) {
      if (!x.beantragt || x.folgeantrag || !folgeLaeuft(d.a[x.leistung])) return; var n = x.folge.length; x.laeuft = true; if (laeuft.indexOf(x.leistung) < 0) laeuft.push(x.leistung); x.hinweise = x.hinweise.filter(function (h) { return h !== 'aend.h.weiterAntrag'; });
      x.folge = x.folge.filter(function (y) { return !/^(antrag|erhoehung|anpassen|spaeter)$/.test(y.tun); }); if (n && !x.folge.some(function (y) { return /^(melden|fragen)/.test(y.tun); })) x.folge.push({ tun: 'melden', key: 'aend.t.meldenVielleicht', recht: [], vielleicht: true });
    });
    var alle = r.eintraege.concat(), zeig = alle.filter(wichtig); Object.keys(wieder).forEach(function (id) { if (!zeig.some(function (x) { return x.leistung === id && !x.folgeantrag; })) zeig.push(wieder[id]); });
    zeig.forEach(function (x) { x.sig = sig(x); }); var sicher = function (x) { return x.folge.some(function (y) { return /^melden/.test(y.tun) && !y.vielleicht; }) ? 0 : 1; }; zeig = zeig.map(function (x, i) { return [sicher(x), i, x]; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; }).map(function (x) { return x[2]; }); // sichere Meldungen zuerst
    var hat = function (re) { return alle.concat(zeig).some(function (x) { return x.hinweise.some(function (h) { return re.test(h); }); }); };
    var fragen = [hat(/umgezogen/) ? 'u' : '', hat(/dieselbenKinder/) ? 'k' : ''].filter(Boolean), da = zeig.map(function (x) { return x.leistung; }), rest = alle.filter(function (x) { return da.indexOf(x.leistung) < 0; }), offenF = function (x) { return x.hinweise.some(function (h) { return F.test(h); }); };
    var sigs = zeig.map(function (x) { return x.sig; }).concat(fragen.map(function (f) { return sk[f]; }));
    r = { zeig: zeig, fragen: fragen, sk: sk, sigs: sigs, wieder: Object.keys(wieder), damals: Object.keys(d.a).filter(function (id) { return d.a[id].damals; }), neu: Object.keys(wieder).length > 0 || zeig.some(function (x) { return x.beantragt && d.a[x.leistung].wieder; }) || sigs.some(function (x) { return weg.indexOf(x) < 0; }), laeuft: laeuft, ohne: r.ohneMerk.filter(function (id) { return (d.a[id].ohneStand || {}).erg !== 'abgelehnt'; }).concat(Object.keys(d.a).filter(function (id) { return d.a[id].ohneStand && d.a[id].merk && r.ohneMerk.indexOf(id) < 0; })), ruhig: rest.filter(function (x) { return !offenF(x); }), offen: rest.filter(offenF).map(function (x) { return x.leistung; }),
      antw: ['u', 'k'].filter(function (f) { return q[f] && q[f][0] === sk[f]; }).map(function (f) { return [f, q[f][1]]; }), ohneBis: Object.keys(e0).filter(function (id) { return ohneBis(id, e0[id]); }) };
    letzte = { k: k, r: r }; return r;
  }
  // Folgeantrag neben dem früheren Bescheid, noch ohne Ergebnis
  function folgeLaeuft(e) { return !!e && !!e.merk && ((!!e.merkNeu && e.merkNeu.stand === 'abgeschickt') || (!!e.ohneStand && !e.ohneStand.erg)); }
  function ohneBis(id, e) { return !folgeLaeuft(e) && !!e.merk && e.merk.stand === 'bewilligt' && !e.merk.bis && BEFRISTET.indexOf(id) >= 0; }
  function nurLesen() { return !!(ctx.nurLesen && ctx.nurLesen()); }
  function sichtbar() { var r = ergebnis(); return r && (((r.zeig.length || r.fragen.length) && r.neu) || r.damals.length) ? r : null; }
  function merkeX(fn) { return Antraege.aendern(function (d) { d.x = Object.assign({}, d.x); fn(d.x); }); }

  // ---------- Merken (von src/antraege.js gerufen) ----------
  function merken(id, stand) { var a = ctx && ctx.angaben(); return a ? Aenderung.merken({ angaben: a, anschrift: ctx.anschrift() }, id, Antraege.heute(), stand) : null; }
  function entschieden(m) { return !!m && (m.stand === 'bewilligt' || m.stand === 'abgelehnt'); }
  function beimSpeichern(id, alt, e) {
    var tag = Antraege.heute(), m = null, ab = e.ab, n = e.merkNeu || e.merk, frueher = function (d) { return !!d && d < tag; }; // ohne Datum: gilt als heute gesagt, das Datum selbst bleibt leer
    if (e.s === 'ab') {
      // Nur das Datum berichtigt, oder „Bescheid da“ war ein Versehen: Der Stand des Antrags bleibt. Liegt das neue Datum davor, neu fragen
      if (alt.ohneStand && !alt.ohneStand.erg && (alt.s === 'ab' || alt.s === 'bescheid')) { e.ohneStand = { ab: ab, erg: null }; delete e.vorAntwort; return e; } // derselbe Antrag, weiter ohne früheren Stand
      if ((alt.s === 'ab' && n) || (alt.s === 'bescheid' && alt.merk && !entschieden(alt.merk))) { if (n && ab && ab < n.tag && ab !== alt.ab) e.damals = true; delete e.vorAntwort; return e; }
      ['ohneStand', 'vorAntwort', 'damals', 'neuAbgelehnt'].forEach(function (k) { delete e[k]; }); m = merken(id, 'abgeschickt'); if (!m) return e;
      e = Aenderung.eintrag(e, m); e.ab = ab; if (e.merk === m) { delete e.merkGez; delete e.wieder; } if (frueher(ab)) e.damals = true; return e;
    }
    if (e.s === 'bescheid') {
      if ((entschieden(e.merk) || (e.ohneStand && e.ohneStand.erg)) && (alt.s === 'wid' || (e.hatWid && alt.s === 'bescheid' && alt.bescheid !== e.bescheid))) { e.neuFragen = true; delete e.vorAntwort; return e; } // neuer Bescheid nach Widerspruch
      if (!e.merk && !e.merkNeu && !e.ohneStand && (m = merken(id, 'abgeschickt'))) { e = Aenderung.eintrag(e, m); e.ab = ab; if (frueher(ab || e.bescheid)) e.damals = true; }
      return e;
    }
    delete e.vorAntwort; return e;
  }
  function betragAusPruefung(id, tag) {
    var p = PRUEF[id], b = p && $(p[0]), d = p && $(p[1]), L = window.PruefpaketLesen; if (!b || !d || !tag || d.value !== tag || !(Number(b.value) > 0)) return null;
    return L && L.fremd && L.fremd(p[2]) ? null : Number(b.value); // Bescheid einer anderen Person: nie übernehmen
  }
  function janein(frage, ja, nein, weiss) {
    var f = deutsch(el('div', 'aend-frage')), id = 'aendF' + pruefzahl(frage), p = el('p', 'aend-frage-t', frage), b = el('div', 'btns'); p.id = id; f.setAttribute('role', 'group'); f.setAttribute('aria-labelledby', id);
    b.appendChild(knopf('btn ghost klein aend-ja', s('ja'), ja)); b.appendChild(knopf('btn ghost klein aend-nein', s('nein'), nein)); if (weiss) b.appendChild(knopf('btn ghost klein aend-weiss', s('weissNicht'), weiss)); f.appendChild(p); f.appendChild(b); return f;
  }
  // Eintrag ändern: sofort gespeichert, mit Rückgängig
  function sichere(id, neu, text) { var vor = JSON.stringify(Antraege.daten().a[id] || null), ok = Antraege.aendern(function (d) { d.a[id] = neu; }); Antraege.melde(s(ok ? text || 'gemerkt' : 'fehler'), ok ? function () { delete frage[id]; Antraege.aendern(function (d) { d.a[id] = JSON.parse(vor); }); } : null); fokus('ant-' + id); return ok; }
  function mitVorher(neu, e) { var v = {}; ['merk', 'merkNeu', 'neuFragen', 'damals', 'ohneStand'].forEach(function (k) { if (e[k]) v[k] = e[k]; }); return Object.assign({}, neu, { vorAntwort: v }); }
  // In „Meine Anträge“ unter dem Stand: höchstens eine offene Frage, sonst die gegebene Antwort mit „ändern“
  function zusatz(id, e) {
    if (!ctx) return null; var box = deutsch(el('div', 'aend-zusatz')), lesen = nurLesen(), link = function (p, text, fn) { if (lesen) return; p.appendChild(document.createTextNode(' ')); var b = knopf('linkbtn aend-aendern', text, fn); b.setAttribute('aria-label', text + ': ' + name(id)); p.appendChild(b); };
    if (e.damals && (e.merk || e.merkNeu)) { // rückdatiert: Der Stand von heute gilt nur, wenn die Person es sagt
      if (lesen) return null; var am = e.ab || e.bescheid, ziel = e.merkNeu ? 'merkNeu' : 'merk', nein = function () { var n = mitVorher(e, e); delete n.damals; delete n[ziel]; n.ohneStand = { ab: am, erg: null }; sichere(id, n); };
      box.appendChild(janein(am ? s('fDamalsD', { datum: tagDe(am) }) : s('fDamals'), function () {
        var n = Object.assign({}, e), m = n[ziel], x = am && am < m.tag ? Aenderung.merken(m.f, id, am, m.stand) : null; delete n.damals; if (x) n[ziel] = Object.assign({}, m, { tag: am, erg: x.erg }); sichere(id, mitVorher(n, e));
      }, nein, nein)); return box;
    }
    var neuOffen = e.merkNeu && e.merkNeu.stand === 'abgeschickt', ohneS = e.ohneStand, offen = e.s === 'bescheid' && (neuOffen || (ohneS && (!ohneS.erg || e.neuFragen)) || (e.merk && (!entschieden(e.merk) || e.neuFragen)));
    if (offen) {
      if (lesen) return null;
      var setzen = function (stand, zu) {
        if (ohneS) { // Bescheid zu einem Antrag ohne früheren Stand: trotzdem fragen, Ergebnis ausdrücklich merken
          if (e.merk && !zu && (!entschieden(e.merk) || e.neuFragen)) { box.textContent = ''; box.appendChild(janein(ohneS.ab ? s('fWelcher', { datum: tagDe(ohneS.ab) }) : s('fWelcherOhne'), function () { setzen(stand, 'neu'); }, function () { setzen(stand, 'alt'); })); box.querySelector('button').focus(); return; }
          if (zu !== 'alt') {
            var x = mitVorher(e, e), nach = !!e.neuFragen && ohneS.erg === 'bewilligt'; if (!e.merk) delete x.neuFragen;
            if (stand === 'abgelehnt' && e.merk) { delete x.ohneStand; x.neuAbgelehnt = ohneS.ab || true; } // der frühere Bescheid gilt weiter
            else { x.ohneStand = { ab: ohneS.ab, erg: stand === 'abgelehnt' && !nach ? 'abgelehnt' : 'bewilligt' }; if (stand === 'bewilligt' && entschieden(e.merk) && !e.neuFragen) delete x.merk; }
            sichere(id, x); return;
          }
        }
        var b = stand === 'bewilligt' ? betragAusPruefung(id, e.bescheid) : null, r = Aenderung.mitBescheid(e, id, b ? { stand: stand, betrag: b } : { stand: stand }, zu);
        if (r === 'unklar') { box.textContent = ''; box.appendChild(janein(s('fWelcher', { datum: tagDe(e.merkNeu.tag) }), function () { setzen(stand, 'neu'); }, function () { setzen(stand, 'alt'); })); var k = box.querySelector('button'); if (k) k.focus(); return; }
        if (stand === 'bewilligt' && ohneBis(id, r)) frage[id] = 'bis'; r = mitVorher(r, e); if (stand === 'abgelehnt' && neuOffen && !r.merkNeu && r.merk && r.merk === e.merk) r.neuAbgelehnt = e.merkNeu.tag; sichere(id, r); // nur nach ausdrücklichem „Nein“
      };
      box.appendChild(janein(s(e.neuFragen ? 'fWid' : 'fBew', { name: name(id) }), function () { setzen('bewilligt'); }, function () { setzen('abgelehnt'); })); return box;
    }
    if (frage[id] === 'stand' && !lesen && entschieden(e.merk)) { var direkt = function (stand) { delete frage[id]; var m = Object.assign({}, e.merk); if (stand === 'abgelehnt') { delete m.bis; delete m.betrag; } if (stand === 'bewilligt' && ohneBis(id, { merk: Object.assign({}, m, { stand: stand }) })) frage[id] = 'bis'; sichere(id, Object.assign({}, e, { merk: Aenderung.bescheid(m, id, { stand: stand }) })); }; box.appendChild(janein(s('fBew', { name: name(id) }), function () { direkt('bewilligt'); }, function () { direkt('abgelehnt'); })); return box; }
    var Z = T.zeile, v = e.vorAntwort, p = el('p', 'aend-antwort'), text = '', zurueck = function () { var n = Object.assign({}, e); ['merk', 'merkNeu', 'neuFragen', 'damals', 'ohneStand', 'neuAbgelehnt', 'vorAntwort'].forEach(function (k) { delete n[k]; }); sichere(id, Object.assign(n, v), 'geaendert'); }, vom = function (d) { return typeof d === 'string' ? ' vom ' + tagDe(d) : ''; };
    if (ohneS) text = ohneS.erg === 'abgelehnt' ? Z.nein : ohneS.erg ? Z.jaOhne : e.merk ? Z.neuLaeuft.replace('{vom}', vom(ohneS.ab)) : Z.ohne;
    else if (e.neuAbgelehnt && e.merk && e.merk.stand === 'bewilligt') text = Z.neuNein.replace('{vom}', vom(e.neuAbgelehnt));
    else if (entschieden(e.merk)) text = standZeile(e.merk); if (!text) return null; p.appendChild(document.createTextNode(text));
    if (v && (e.s === 'bescheid' || ohneS)) link(p, s('aendern'), function () { delete frage[id]; zurueck(); }); else if (!ohneS) link(p, s('aendern'), function () { frage[id] = 'stand'; Antraege.render(); var b = document.querySelector('#ant-' + id + ' .aend-ja'); if (b) b.focus(); }); box.appendChild(p);
    if (ohneS && ohneS.erg !== 'abgelehnt') { // offen sagen, dass SoLo hier nicht warnt, und einen neuen Anfang anbieten
      var sp = el('p', 'aend-ohnebis', s('selbst')); if (ctx.angaben()) link(sp, s('abJetzt'), function () { var m = merken(id, ohneS.erg || 'abgeschickt'), n = Object.assign({}, e); if (!m) return; delete n.ohneStand; delete n.vorAntwort; if (!n.merk) n.merk = m; else if (ohneS.erg) { n.merkNeu = n.merk; n.merk = m; } else n.merkNeu = m; delete n.merkGez; sichere(id, n); }); box.appendChild(sp);
    }
    if ((ohneS || e.neuAbgelehnt) && entschieden(e.merk)) { p = el('p', 'aend-antwort', 'Früherer Bescheid: ' + standZeile(e.merk).toLowerCase()); box.appendChild(p); }
    if (folgeLaeuft(e)) { if (!ohneS) box.appendChild(el('p', '', s('laeuft'))); return box; }
    if (e.merk && e.merk.stand === 'bewilligt' && BEFRISTET.indexOf(id) >= 0) {
      if (frage[id] === 'bis' && !lesen) box.appendChild(bisForm(id, e));
      else if (!e.merk.bis) { var o = el('p', 'aend-ohnebis', s('ohneBis')); link(o, s('bisEintragen'), function () { bisAuf(id); }); box.appendChild(o); } else link(p, s('bisAendern'), function () { bisAuf(id); });
    }
    return box;
  }
  function standZeile(m) { return m.stand === 'bewilligt' ? T.zeile.ja + (m.bis ? T.zeile.bis.replace('{datum}', tagDe(m.bis)) : '') : T.zeile.nein; }
  function bisAuf(id) { frage[id] = 'bis'; Antraege.render(); var i = $('aendBis-' + id); if (i) i.focus(); }
  function bisForm(id, e) {
    var f = el('form', 'aend-frage'), l = el('label', 'aend-frage-t', s('bisFrage')), i = el('input'), h = el('p', 'small muted', s('bisHilfe')), m = el('p', 'small'), b = el('div', 'btns'), ok = el('button', 'btn klein', s('merken')); f.noValidate = true; i.type = 'date'; i.id = 'aendBis-' + id; i.min = e.merk.tag; i.value = e.merk.bis || ''; l.htmlFor = i.id; h.id = i.id + 'h'; i.setAttribute('aria-describedby', h.id); m.setAttribute('role', 'alert'); ok.type = 'submit';
    f.appendChild(l); f.appendChild(h); f.appendChild(i); f.appendChild(m); b.appendChild(ok); b.appendChild(knopf('btn ghost klein aend-bis-weg', s('weissNicht'), function () { delete frage[id]; if (e.merk.bis) { var n = Object.assign({}, e.merk); delete n.bis; sichere(id, Object.assign({}, e, { merk: n })); } else { Antraege.render(); fokus('ant-' + id); } })); f.appendChild(b);
    f.addEventListener('submit', function (ev) { ev.preventDefault(); var n = Aenderung.bescheid(e.merk, id, { bis: i.value }); if (!i.value || i.value <= e.merk.tag || !n || n.bis !== i.value) { m.textContent = s('bisFalsch'); i.setAttribute('aria-invalid', 'true'); i.focus(); return; } delete frage[id]; sichere(id, Object.assign({}, e, { merk: n })); });
    return f;
  }
  function fokus(id) { var a = $(id), h = a && (a.querySelector('h3') || a); if (h) { h.tabIndex = -1; h.focus(); } }
  // Einmal oben gefragt; danach bleibt unten ein kleiner Eintrag, falls die Antwort nicht stimmte. Freiwillig: schon laufende Leistungen, die nicht über SoLo beantragt wurden
  function schonFrage() {
    var d = Antraege.daten(), a = ctx.angaben(); if (!d || !a || nurLesen()) return null;
    var l = SCHON.filter(function (id) { return !d.a[id]; }); if (!l.length) return null;
    var f = deutsch(el('form', 'aend-schon')), de = deutsch(el('details', 'mehr aend-schon-d')), fs = el('div', 'aend-schon-l'); f.id = 'aendSchon'; f.noValidate = true; de.appendChild(el('summary', '', s((d.x || {}).f ? 'schonNoch' : 'fSchon'))); fs.setAttribute('role', 'group'); fs.setAttribute('aria-label', s('fSchon')); fs.appendChild(el('p', 'small muted', s('fSchonT')));
    l.forEach(function (id) { var w = el('label', 'ant-wahl'), i = el('input'); i.type = 'checkbox'; i.value = id; i.checked = !!(a.bezug && a.bezug[BEZUG[id]]); w.appendChild(i); w.appendChild(document.createTextNode(' ' + name(id))); fs.appendChild(w); });
    var fertig = function (ids) {
      var vor = JSON.stringify(Antraege.daten()), ok = Antraege.aendern(function (x) { x.x = Object.assign({}, x.x, { f: 1 }); ids.forEach(function (id) { var m = merken(id, 'bewilligt'); if (m) x.a[id] = Aenderung.eintrag(x.a[id], m); }); });
      Antraege.melde(s(ok ? 'gemerkt' : 'fehler'), ok ? function () { zurueckAuf(vor); } : null); var h = $('antH'); if (h) { h.tabIndex = -1; h.focus(); }
    };
    var b = el('div', 'btns'), ok = el('button', 'btn klein', s('merken')); ok.type = 'submit'; b.appendChild(ok); b.appendChild(knopf('btn ghost klein aend-nichts', s('nichts'), function () { fertig([]); }));
    f.appendChild(fs); f.appendChild(b); f.addEventListener('submit', function (ev) { ev.preventDefault(); fertig([].filter.call(f.querySelectorAll('input'), function (i) { return i.checked; }).map(function (i) { return i.value; })); });
    de.appendChild(f); return de;
  }

  // ---------- Karte ----------
  function karte(id) {
    var r = sichtbar(), nurFrage = r && !((r.zeig.length || r.fragen.length) && r.neu); if (!r || (nurFrage && id === 'aendAntraege') || (nurLesen() && (nurFrage || !r.zeig.length))) return null; // Ansicht für Ratsuchende: keine Karte, die nur aus einer Frage besteht; // die Frage selbst steht dort am Eintrag
    // Einmal gezeigt: Auch wenn die Angaben danach wieder so sind wie bei „Erledigt“, meldet sich SoLo (hin, zurück und wieder hin)
    if (r.wieder.some(function (x) { return !Antraege.daten().a[x].wieder; })) Antraege.aendern(function (d) { r.wieder.forEach(function (x) { d.a[x].wieder = true; }); }, true);
    var b = deutsch(knopf('or-naechst aend-karte', null, function () { offenBrief = ''; eigen = ''; ctx.zeigen(); if (nurFrage) ctx.zurueck(); })), t = el('span', 'or-naechst-txt'), n = (nurFrage ? [] : r.zeig).map(function (x) { return x.leistung; }).filter(function (x, i, l) { return l.indexOf(x) === i; }); b.id = id;
    t.appendChild(el('b', 'or-naechst-titel', !n.length ? s('karteF') : n.length === 1 ? s('karte1', { name: name(n[0]) }) : s('karteN', { n: n.length }))); t.appendChild(el('span', 'or-naechst-d', s('ansehen')));
    b.appendChild(t); b.appendChild(el('span', 'zeile-pfeil', '›')).setAttribute('aria-hidden', 'true'); return b;
  }
  function startKarte() {
    var v = $('v-start'), alt = $('aendStart'); if (alt) alt.remove(); if (!ctx || !v || v.hidden || ctx.startAus()) return;
    var k = karte('aendStart'), r = v.querySelector('.start-raster'); if (k) v.insertBefore(k, r || null);
  }
  function oben(box) { if (!ctx) return; var k = karte('aendAntraege'), f = ((Antraege.daten() || {}).x || {}).f ? null : schonFrage(); if (k) box.appendChild(k); if (f) box.appendChild(f); }
  // Unter der Liste: weggeklickte Änderungen noch einmal ansehen, weitere laufende Leistungen nachtragen
  function unten(box) {
    if (!ctx) return; var r = ergebnis(); if (r && !r.neu && (r.zeig.length || r.fragen.length)) { var p = deutsch(el('p')); p.appendChild(knopf('linkbtn aend-nochmal', s('nochmal'), function () { offenBrief = ''; eigen = ''; ctx.zeigen(); })); box.appendChild(p); }
    if (((Antraege.daten() || {}).x || {}).f) { var f = schonFrage(); if (f) { f.classList.add('aend-nachtrag'); box.appendChild(f); } }
  }
  function zurueckAuf(text) { var alt = JSON.parse(text); return Antraege.aendern(function (d) { d.a = alt.a; if (alt.x) d.x = alt.x; else delete d.x; }); }

  // ---------- Seite „Das ändert sich für dich“ ----------
  function grundText(x) {
    var e = /^aend\.f\.(miete|heizkosten|vermoegen|unterhalt|einkommen|einkommenNetto)$/.test(x.key), w = function (y) { return y == null || y === '' ? 'keine Angabe' : e ? euro(y) : String(y); };
    if (x.key === 'aend.f.mietstufe') return 'Neue Mietenstufe für deinen Ort'; return s(x.key, { alt: w(x.alt), neu: w(x.neu) });
  }
  function zeitText(x) { return s(x.key, { jahr: x.jahr, bis: x.bis ? tagDe(x.bis) : '' }); }
  function eindeutig(l) { return l.filter(function (x, i) { return l.indexOf(x) === i; }); }
  // Was der Knopf tut und welche Sätze danebenstehen
  function plan(x) {
    var f = {}, p0 = [], nb = x.hinweise.indexOf('aend.h.nichtBerechenbar') >= 0, sicher = x.folge.some(function (y) { return /^melden/.test(y.tun) && !y.vielleicht; }); x.folge.forEach(function (y) { f[y.tun] = y; });
    if (x.laeuft) p0 = [s('laeuft')];
    var mel = f.melden || f.fragen, antrag = f.antrag || f.erhoehung || f.anpassen, weiter = x.hinweise.indexOf('aend.h.weiterAntrag') >= 0, p = { saetze: p0 };
    p.status = nb ? s('nichtBer') : x.art !== 'gleich' ? s('aend.art.' + x.art) : sicher ? s('melden') : mel ? s('meldenV') : weiter ? zeitText(x.zeit.filter(function (y) { return /endet|abgelaufen/.test(y.key); })[0]) : s('kCheck');
    p.art = nb ? 'melden' : f.antrag || f.anpassen || (f.erhoehung && !sicher) ? 'antrag' : mel ? 'melden' : weiter ? 'antrag' : 'check';
    if (nb) { p.saetze = ['Melde die Änderung sofort. ' + s('brief')]; } // nie „Unverändert“, nie zusätzlich „Vielleicht …“ (Prüfer 25.12.2026)
    else {
      if (f.weg) p.saetze.push(s('aend.t.weg')); if (f.meldenWechsel) p.saetze.push(s('aend.t.meldenWechsel')); if (f.spaeter) p.saetze.push(s('aend.t.spaeter'));
      if (p.art === 'antrag') p.saetze.push(s((f.antrag || f.erhoehung || f.anpassen || { key: 'aend.h.weiterAntrag' }).key) + (Antraege.fuelltAus && Antraege.fuelltAus(x.leistung) ? ' ' + s('antragDaten') : '')); else if (p.art === 'melden') p.saetze.push(s(mel.key) + ' ' + s('brief'));
    }
    p.sicher = sicher; p.auch = p.art === 'antrag' && mel ? 'melden' : p.art === 'melden' && antrag && !nb ? 'antrag' : '';
    ['kind18', 'kind25', 'angabeFehlt', 'wegUnklar', 'umzug', 'alterPruefen'].forEach(function (h) { if (x.hinweise.indexOf('aend.h.' + h) >= 0) p.saetze.push(s('aend.h.' + h)); });
    return p;
  }
  function brief(x) {
    var a0 = ctx && ctx.angaben ? ctx.angaben() : null, plz = String((a0 || {}).plz || ''), kopfPlz = (/(?:^|\D)(\d{5})(?!\d)/.exec(((Antraege.absender() || {}).zeilen || []).join('\n')) || [])[1] || '', umzug = x.aenderungen.some(function (y) { return /umzug$/.test(y.key); });
    // „steht oben“ nur, wenn der Briefkopf wirklich die neue Anschrift trägt: Postleitzahl wie im Check und eine andere Anschrift als beim Antrag (Prüfung 10774294, E5)
    var neuOben = !!x.ortAnders && !!plz && kopfPlz === plz, ortGut = (!umzug || neuOben) && (!plz || kopfPlz === plz);
    var ab = Antraege.absender(), an = Antraege.empfaenger(x.leistung), heute = tagDe(Antraege.heute());
    var z = eindeutig(x.aenderungen.map(function (y) {
      var g = /^aend\.f\.(miete|heizkosten|vermoegen|unterhalt|einkommen|einkommenNetto)$/.exec(y.key), W = { miete: 'Warmmiete', heizkosten: 'Heizkosten', vermoegen: 'Vermögen', unterhalt: 'Unterhalt für die Kinder', einkommen: 'Einkommen brutto im Monat (alle zusammen)', einkommenNetto: 'Ausgezahltes Einkommen im Monat (alle zusammen)' };
      if (g) return W[g[1]] + ': bisher ' + (y.alt == null || y.alt === '' ? '[Betrag]' : euro(y.alt)) + ', jetzt ' + (y.neu == null || y.neu === '' ? '[Betrag]' : euro(y.neu));
      if (/umzug$/.test(y.key)) return neuOben ? 'Ich bin umgezogen. Meine neue Anschrift steht oben.' : 'Ich bin umgezogen. Meine neue Anschrift: [Straße, Hausnummer, Postleitzahl, Ort]'; if (/kindAlter$/.test(y.key)) return 'Kinder im Haushalt: [Namen und Geburtsdaten]'; if (/kindDazu$/.test(y.key)) return 'Ein Kind ist dazugekommen: [Name und Geburtsdatum]'; if (/kindWeniger$/.test(y.key)) return 'Ein Kind lebt nicht mehr bei mir: [Name]';
      if (/partnerDazu$/.test(y.key)) return 'Eine erwachsene Person ist eingezogen: [Name]'; if (/partnerWeg$/.test(y.key)) return 'Eine erwachsene Person ist ausgezogen: [Name]'; if (/einkommenArt$/.test(y.key)) return 'Mein Einkommen hat sich geändert: [neues Einkommen]'; if (/mietstufe$/.test(y.key)) return '';
      return '[Was hat sich geändert?]'; // nichts über Gesundheit, Pflege oder Behinderung nennen: Das entscheidet die Person selbst
    }).concat(x.zeit.filter(function (y) { return /kind(18|25)$/.test(y.key); }).map(function (y) { return s(y.key) + ': [Name]'; })).filter(Boolean));
    if (!z.length) z = ['[Was hat sich geändert?]'];
    return (ab.zeilen && ab.zeilen.length ? ab.zeilen : ['[Name, Anschrift]']).concat(['', ''], an.length ? an : ['[Name und Anschrift der Stelle]'], ['', (ortGut && ab.ort || '[Ort]') + ', ' + heute, '', 'Aktenzeichen: [falls bekannt]', '', 'Änderung mitteilen (' + name(x.leistung) + ')', '', 'Sehr geehrte Damen und Herren,', '', 'seit [Datum] hat sich bei mir Folgendes geändert:', ''],
      z.map(function (y) { return '- ' + y; }), ['', 'Bitte prüfen Sie, ob sich dadurch meine Leistung ändert, und teilen Sie mir mit, welche Nachweise Sie brauchen.', '', 'Mit freundlichen Grüßen', '', '[Unterschrift]']).join('\n');
  }
  function briefBox(x) {
    var d = el('div', 'aend-brief'), ta = el('textarea', 'ms-text ant-brief-text'), l = el('label', '', s('bLabel')), m = el('p', 'small'); ta.id = 'aendBrief'; ta.rows = 16; l.htmlFor = ta.id; ta.value = eigen || brief(x); ta.addEventListener('input', function () { eigen = ta.value; }); // eigene Änderungen am Text überstehen jedes Neuzeichnen
    m.setAttribute('role', 'status');
    d.appendChild(l); d.appendChild(el('p', 'small', s('bT'))); d.appendChild(ta); var b = el('div', 'btns'); b.appendChild(knopf('btn klein', s('drucken'), function () { Antraege.ausgeben(ta.value, 'Aenderung-mitteilen', m); })); d.appendChild(b); d.appendChild(m); return d;
  }
  function eintragEl(x) {
    var p = plan(x), k = x.leistung + (x.folgeantrag ? '-neu' : ''), a = el('article', 'ant-e aend-e'), melden = function () { offenBrief = offenBrief === k ? '' : k; eigen = ''; render(); var t = offenBrief ? $('aendBrief') : null, w = $('aend-' + k); if (t) t.focus(); else if (w) w.querySelector('.aend-knopf').focus(); }, antrag = function () { Antraege.vorbereiten(x.leistung); };
    a.id = 'aend-' + k; a.appendChild(el('h3', 'ant-titel', name(x.leistung) + (x.folgeantrag ? ' (' + s('folge') + ')' : ''))); a.appendChild(el('p', 'aend-status aend-' + (/^(neu|mehr)$/.test(x.art) && p.status !== s('nichtBer') ? 'gut' : 'acht'), p.status));
    p.saetze.forEach(function (t) { a.appendChild(el('p', '', t)); });
    if (p.auch) { var au = el('p', 'aend-auch', s(p.auch === 'melden' ? (p.sicher ? 'auchMelden' : 'auchMeldenV') : 'auchAntrag') + ' '); au.appendChild(knopf('linkbtn', s(p.auch === 'melden' ? 'auchBrief' : 'kAntrag'), p.auch === 'melden' ? melden : antrag)); a.appendChild(au); }
    var b = knopf('btn aend-knopf' + (p.art === 'antrag' ? ' primary' : ' ghost'), s(p.art === 'antrag' ? 'kAntrag' : p.art === 'melden' ? 'kMelden' : 'kCheck'), p.art === 'antrag' ? antrag : p.art === 'melden' ? melden : ctx.check);
    if (p.art === 'melden') b.setAttribute('aria-expanded', String(offenBrief === k)); a.appendChild(b); if (offenBrief === k) a.appendChild(briefBox(x)); return a;
  }
  function antwort(f, ja) { var r = ergebnis(); if (!r) return; merkeX(function (x) { x.q = Object.assign({}, x.q); x.q[f] = [r.sk[f], ja]; }); fokus('aendInhalt'); }
  function render() {
    startKarte(); var seite = $('ordnerAenderung'), box = $('aendInhalt'); if (!seite || !box) return; box.textContent = ''; if (seite.hidden || !ctx) return;
    nurDe(box); var in1 = deutsch(el('div', 'aend')), r = ergebnis(); box.appendChild(in1); $('aendH').textContent = s('h'); deutsch($('aendH'));
    if (!r || !(r.zeig.length || r.fragen.length)) { in1.appendChild(el('p', 'muted', s('leer'))); if (r) klein(in1, r); return; }
    var g = eindeutig([].concat.apply([], r.zeig.map(function (x) { return x.aenderungen.map(grundText); }))), z = eindeutig([].concat.apply([], r.zeig.map(function (x) { return x.zeit.map(zeitText); })));
    if (g.length || z.length) { var k = el('div', 'aend-grund'); eindeutig(r.zeig.map(function (x) { return x.beantragt && x.aenderungen.length ? x.seit : ''; })).sort().forEach(function (tag) { var l = eindeutig([].concat.apply([], r.zeig.filter(function (x) { return (x.beantragt ? x.seit : '') === tag; }).map(function (x) { return x.aenderungen.map(grundText); }))); if (l.length && (tag || !r.zeig.some(function (x) { return x.beantragt && x.aenderungen.length; }))) k.appendChild(liste(tag ? s('grund', { datum: tagDe(tag) }) : s('grundZeit'), l)); }); if (z.length) k.appendChild(liste(s('grundZeit'), z)); in1.appendChild(k); }
    var lesen = nurLesen(); r.antw.forEach(function (x) { var p = el('p', 'aend-antwort', s(x[0] === 'u' ? 'antwU' : 'antwK') + ': ' + (x[1] ? 'ja' : 'nein')); if (!lesen) { p.appendChild(document.createTextNode(' ')); var b = knopf('linkbtn aend-aendern', s('aendern'), function () { merkeX(function (y) { y.q = Object.assign({}, y.q); delete y.q[x[0]]; }); fokus('aendInhalt'); }); b.setAttribute('aria-label', s('aendern') + ': ' + s(x[0] === 'u' ? 'antwU' : 'antwK')); p.appendChild(b); } in1.appendChild(p); });
    if (r.fragen.indexOf('u') >= 0 && !lesen) in1.appendChild(janein(s('fUmzug'), function () { antwort('u', true); }, function () { antwort('u', false); }));
    if (r.fragen.indexOf('k') >= 0 && !lesen) in1.appendChild(janein(s('fKinder'), function () { antwort('k', true); }, function () { antwort('k', false); }));
    r.zeig.forEach(function (x) { in1.appendChild(eintragEl(x)); }); klein(in1, r);
    if (r.neu && r.zeig.length && !lesen) in1.appendChild(knopf('btn ghost aend-weg', s('weg'), function () {
      var vor = JSON.stringify(Antraege.daten()), jetzt = ctx.angaben(), ok = Antraege.aendern(function (d) {
        d.x = Object.assign({}, d.x); d.x.w = (d.x.w || []).filter(function (y) { return r.sigs.indexOf(y) < 0; }).concat(r.sigs).slice(-60);
        Object.keys(d.a).forEach(function (id) { var e = d.a[id], m = (e.merk || e.merkNeu) && !e.damals && jetzt ? Aenderung.merken({ angaben: jetzt, anschrift: ctx.anschrift() }, id, Antraege.heute(), 'abgeschickt') : null; if (m) d.a[id] = Object.assign({}, e, { merkGez: m }); if (m) delete d.a[id].wieder; });
      });
      if (!ok) { in1.appendChild(el('p', 'msg', s('fehler'))).setAttribute('role', 'alert'); return; }
      ctx.zurueck(); Antraege.melde(s('wegOk'), function () { zurueckAuf(vor); });
    }));
  }
  function liste(titel, l) { var d = el('div'), u = el('ul'); d.appendChild(el('p', '', titel)); l.forEach(function (t) { u.appendChild(el('li', '', t)); }); d.appendChild(u); return d; }
  function klein(box, r) {
    if (r.ruhig.length) box.appendChild(el('p', 'small muted aend-ruhig', s('ruhig', { namen: aufzaehlen(r.ruhig.filter(function (x, i, l) { return l.map(function (y) { return y.leistung; }).indexOf(x.leistung) === i; }).map(function (x) { return name(x.leistung) + (x.seit ? ' (seit ' + tagDe(x.seit) + ')' : ''); })) }))); if (r.offen.length) box.appendChild(el('p', 'small muted aend-offen', s('offenA', { namen: namen(r.offen) }))); if (r.laeuft.length) box.appendChild(el('p', 'small muted aend-laeuft', s('laeuftN', { namen: namen(r.laeuft) }))); if (r.ohneBis.length) box.appendChild(el('p', 'aend-ohnebis', s('ohneBisN', { namen: namen(r.ohneBis) }))); if (r.ohne.length) box.appendChild(el('p', 'small muted aend-ohne', s('ohne', { namen: namen(r.ohne) }) + ' ' + s('ohneSelbst')));
    if (r.zeig.length) box.appendChild(el('p', 'small muted', s('stand')));
  }

  function init(c) {
    ctx = c; var v = $('v-start');
    if (v && window.MutationObserver) new MutationObserver(function () { startKarte(); }).observe(v, { attributes: true, attributeFilter: ['hidden'] }); // Rückkehr zur Startseite nach einer Änderung im Check
    render();
  }
  // Vorgangswechsel, Löschen, Sperre: offener Brief zu
  function zuruecksetzen() { frage = {}; offenBrief = ''; eigen = ''; letzte = { k: '', r: null }; render(); }
  return { init: init, render: render, oben: oben, unten: unten, zusatz: zusatz, beimSpeichern: beimSpeichern, zuruecksetzen: zuruecksetzen, brief: brief, plan: plan, TEXTE: T };
})();
