// Ansicht zu „Hat sich etwas geändert?“ (Rechenteil: src/aenderung.js). Auftrag David 25.12.2026. Nur in SoLo Start (scripts/build.js, mit antragsweg).
//  - Merken: Stellt jemand in „Meine Anträge“ auf „abgeschickt“ oder „Bescheid da“, merkt SoLo die Angaben des Checks von heute (Aenderung.merken). Nach „Bescheid da“ fragt SoLo, ob
//    bewilligt wurde. Wer schon etwas ohne SoLo bekommt: einmal freiwillig „Bekommst du schon etwas davon?“.
//  - Zeigen: eine Karte auf der Startseite und in „Meine Anträge“, nur bei einem Ergebnis. Tippen öffnet die Seite „Das ändert sich für dich“ (Unterseite aenderung von „Mein Ordner“):
//    Grund (alt → neu), je Leistung ein Knopf (Antrag vorbereiten oder Änderung melden mit Brief), Rückfragen mit Ja/Nein, Unverändertes klein in einer Zeile.
//  - Wegklicken merkt sich genau diese Änderung (Prüfzahl ohne Inhalt); kommt etwas dazu, erscheint die Karte wieder.
//  - Zustand je Leistung: eine Liste von Anträgen (src/antragsstand.js). Frage, Text, Vergleich und Enddatum werden daraus gerechnet, nie extra gespeichert (Prüfung 98fb5dba, F2).
//    Jede Frage nennt den Antrag mit Datum; die Antwort steht am Eintrag und bleibt änderbar.
//  - „Erledigt“ merkt zusätzlich den gezeigten Stand (merkGez): Geht eine Änderung wieder zurück, meldet sich SoLo noch einmal (E3). Der Stand des Antrags bleibt unberührt.
//  - Rückdatiert abgeschickt: SoLo fragt, ob die Angaben damals dieselben waren; sonst gibt es keinen früheren Stand (E4).
//  - „Ansicht für Ratsuchende“ im Beratungsmodus (nurLesen): Karte, Seite und Brief sind zu sehen, Fragen, „ändern“ und „Erledigt“ nicht. Den Stand eines Antrags kann man dort wie bisher setzen; gemerkt wird dann auch.
//  - Speicher: keine eigene Ablage. Antworten, Weggeklicktes und „schon gefragt“ stehen als Feld x in lotse.antraege (src/antraege.js), je Vorgang, verschlüsselt, mit dem Vorgang
//    kopiert und gelöscht. Geht bei der Weitergabe nie mit (src/weitergabe.js ohneMerk).
// Texte deutsch gezeichnet, Anzeige in der App-Sprache über src/antrag-sprache.js (inSprache; Texte: tools/antrag-texte.js, zusammengesetzte in tools/antrag-texte-zusatz.json). Der Brief ist immer Deutsch.
/* global Aenderung, Antraege, AntragsStand, Rahmen, Rules */
/* exported AenderungApp */
var AenderungApp = (function () {
  'use strict';
  // ctx = { t, lang(), datumDe(Date), angaben() → Angaben des Checks oder null, anschrift() → { str, plz, ort } oder null, akte() → Haushaltsakte oder null,
  //         zeigen() (öffnet die Seite), zurueck() (zu „Meine Anträge“), check() (öffnet den Check), startAus() → true: Karte auf der Startseite nicht zeigen, warten() → true: Check und Antrag widersprechen sich noch (oder es wird gerade geprüft), nurLesen() → Ansicht für Ratsuchende im Beratungsmodus }
  var ctx = null, frage = {} /* je Leistung, was gerade offen ist (nur Anzeige, nie gespeichert): { nr } Ergebnis eines Antrags, { damals: nr }, { bis: true } */, offenBrief = '', eigen = {} /* selbst geänderter Brief je Leistung: { text, basis } – basis: der Text von SoLo, aus dem er entstand */, klaer = null /* offene Klärung: { k: Angaben, e: Kasten } */, gewaehlt = '' /* Leistung, die gerade zu sehen ist (nur Anzeige) */, letzte = { k: '', r: null };
  var SCHON = ['kindergeld', 'wohngeld', 'kiz', 'ggeld', 'gsa', 'uvg', 'elterngeld', 'pflege'];
  var BEZUG = { kindergeld: 'kindergeld', wohngeld: 'wohngeld', kiz: 'kiz', ggeld: 'grundsicherungsgeld', gsa: 'sozialamt' };
  var ENDET = /^aend\.ende\./; // Hinweis zum Ende der Bewilligung, Art je Leistung: Aenderung.ENDE
  var T = {
    selbst: 'SoLo merkt hier nicht, wenn sich etwas ändert. Melde Änderungen der Stelle selbst.', abJetzt: 'Ab jetzt vergleichen', auchDa: 'Auch dafür ist ein Bescheid da', ohneEin: 'Dafür ist kein früherer Stand gespeichert.', damalsJa: 'Deine Angaben waren damals schon dieselben.', damalsNein: 'Deine Angaben von damals kennt SoLo nicht.', laeuft: 'Dein neuer Antrag läuft.', laeuftN: '{namen}: Dein neuer Antrag läuft.',
    aendern: 'ändern', bisFrage: 'Bis wann gilt der Bescheid?', bisHilfe: 'Freiwillig. Das Datum steht im Bescheid beim Bewilligungszeitraum. SoLo erinnert dich dann rechtzeitig.', bisFalsch: 'Trage einen Tag nach deinem Antrag ein.', weissNicht: 'Weiß ich nicht', bisEintragen: 'Datum eintragen', bisAendern: 'Datum ändern',
    fDamals: '{antrag}: Waren deine Angaben{am} dieselben wie jetzt im Check?', fWid: 'Hat das Amt {antrag} nach dem Widerspruch bewilligt?', fWidBew: '{antrag}: Bekommst du die Leistung nach dem Widerspruch weiter?', fWirklichWid: 'Hast du wirklich Widerspruch eingelegt?', fWirklichAb: 'Hast du wirklich einen neuen Antrag abgeschickt?', fGegen: 'Gegen welchen Bescheid ist der Widerspruch?', schonNoch: 'Ich bekomme noch andere Leistungen', offenA: 'Bei {namen} hängt es von deiner Antwort oben ab.', nochmal: 'Das ändert sich für dich: noch einmal ansehen', antwU: 'Umgezogen', antwK: 'Noch dieselben Kinder', 
    h: 'Das ändert sich für dich', karte1: 'Bei {name} könnte sich etwas ändern', karteN: 'Bei {n} Leistungen könnte sich etwas ändern', karteF: 'Eine kurze Frage zu deinen Anträgen', ansehen: 'Ansehen', leer: 'Zurzeit gibt es hier nichts zu tun.',
    grund: 'Das ist anders als am {datum}:', grundZeit: 'Das ist neu:', melden: 'Bitte melde die Änderung', meldenV: 'Vielleicht musst du es melden', nichtBer: 'SoLo kann den Unterschied nicht berechnen',
    kAntrag: 'Antrag vorbereiten', kMelden: 'Änderung melden', kCheck: 'Angaben prüfen', auchMelden: 'Sag der Stelle die Änderung auch sofort.', auchMeldenV: 'Vielleicht musst du die Änderung auch melden.', auchBrief: 'Brief dafür öffnen', auchAntrag: 'Ein neuer Antrag ist danach auch möglich.', antragDaten: 'Deine Daten sind schon drin.', brief: 'SoLo schreibt den Brief für dich.', kFormular: 'Mit Fragen Schritt für Schritt mitteilen',
    ruhig: 'Verglichen mit deinen früheren Angaben ändert sich nichts bei {namen}.', ohneSelbst: 'Melde Änderungen dort selbst.', ohne: 'Für {namen} ist kein früherer Stand gespeichert. SoLo kann nicht sagen, ob sich etwas geändert hat.', stand: 'Entscheiden muss das Amt.',
    weg: 'Erledigt, nicht mehr zeigen', wegAlle: 'Alles erledigt, nicht mehr zeigen', liste: 'Was sich ändern könnte', hier: 'Das siehst du gerade', kurz: 'Eine kurze Frage', mehr: 'Weitere Hinweise', wegOk: 'Der Hinweis ist weg. Ändert sich noch etwas, meldet sich SoLo wieder.', fehler: 'Das ließ sich nicht speichern.', ja: 'Ja', nein: 'Nein',
    fUmzug: 'Bist du umgezogen?', fKinder: 'Leben noch dieselben Kinder bei dir?', fBew: 'Hat das Amt {antrag} bewilligt?', fWelcher: 'Zu welchem Antrag gehört der Bescheid?', fSchon: 'Bekommst du schon etwas davon?', fSchonT: 'Dann sagt dir SoLo später, ob sich etwas ändert. Die Antwort ist freiwillig.', merken: 'Merken', nichts: 'Nichts davon', gemerkt: 'Gemerkt.',
    klaeren: 'Im Antrag stehen andere Angaben als im Check. Bitte erst klären.',
    bFrage: 'Eine Frage ist noch offen. Danach kann im Brief mehr stehen.', bAlt: 'Deine Angaben haben sich geändert, seit du den Brief bearbeitet hast. Prüfe Beträge und Daten, oder nimm den neuen Text. Deine Änderungen am Brief sind dann weg.', bNeu: 'Neuen Text nehmen',
    bLabel: 'Brief an die Stelle', bT: 'Prüfe den Text. Lücken [ … ] füllst du selbst aus.', bDe: 'Der Brief ist auf Deutsch, damit die Stelle ihn lesen kann. Schreib auch deine Ergänzungen auf Deutsch.', drucken: 'Drucken oder teilen'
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
  function deutsch(e) { e.lang = 'de'; e.dir = 'ltr'; inSprache(e); return e; }
  // Anzeige in der App-Sprache wie im Antragsweg (src/antrag-sprache.js, Code und Texte erst bei Bedarf): gezeichnet, verglichen und gespeichert wird deutsch. Ohne Übersetzung bleiben Deutsch und der Hinweis ant.nurDe
  function inSprache(e) {
    var l = ctx ? ctx.lang() : 'de', W = window, los = function () { if (W.AntragSprache) W.AntragSprache.laden(l, function (ok) {
      if (!ok || ctx.lang() !== l || (e.parentElement && e.parentElement.closest('[data-aend-l]'))) return; e.setAttribute('data-aend-l', l); W.AntragSprache.anzeigen(e, l); [].forEach.call(document.querySelectorAll('.aend-nurde'), function (x) { x.remove(); });
    }); };
    if (l === 'de' || typeof Promise === 'undefined' || !W.AntragswegApp) return;
    Promise.resolve().then(function () { if (W.AntragSprache || !W.AntragswegApp.lader) los(); else W.AntragswegApp.laden(los); }); // Der Lader ist weg, sobald das Modul da ist
  }
  function meldung(k, rueck) { var l = ctx.lang(), A = window.AntragSprache; Antraege.melde(l !== 'de' && A && A.da(l) && A.uebersetze(l, s(k)) || s(k), rueck); }
  function nurDe(box) { if (ctx.lang() !== 'de') box.appendChild(el('p', 'small muted aend-nurde', ctx.t('ant.nurDe'))); }

  // ---------- Vergleich ----------
  function kinder() { // Geburtsdaten nur, wenn sie für alle Kinder der Akte da sind
    var a = ctx.akte(), l = a && Array.isArray(a.personen) ? a.personen.filter(function (p) { return p && p.rolle === 'kind'; }) : [];
    var g = l.map(function (p) { var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(String(p.geb || '').trim()); return m ? m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2) : ''; });
    return g.length && g.every(Boolean) ? g : [];
  }
  function schluessel(a, geb) { return { u: pruefzahl(['u', a.miete, a.mietstufe, a.plz, ctx.anschrift()]), k: pruefzahl(['k', a.kids, a.kidsU6, a.kids14, a.young, geb]) }; } // Antwort gilt nur für genau diesen Stand
  // Stehen im Antrag andere Angaben als im Check (src/akte-check-app.js), wäre ein Vergleich falsch. '' = nichts zu klären, 'laedt' = wird gerade geprüft (danach zeichnet der Lader neu), 'offen' = erst klären
  function klaerung() {
    if (!ctx.warten || !ctx.warten()) return ''; return (window.AntragswegApp || {}).lader ? 'laedt' : 'offen';
  }
  // Solange das offen ist, bleibt nur, was nicht vom Vergleich abhängt: das Ende der Bewilligung. Das geht nie unter
  function nurEnde(r) {
    var zeig = r.zeig.filter(function (x) { return x.hinweise.some(function (h) { return ENDET.test(h); }); }).map(function (x) {
      return Object.assign({}, x, { art: 'gleich', wegfall: false, weg: false, aenderungen: [], folge: [], hinweise: x.hinweise.filter(function (h) { return ENDET.test(h); }), zeit: x.zeit.filter(function (z) { return /endet|abgelaufen/.test(z.key); }) });
    }); zeig.forEach(function (x) { x.sig = pruefzahl(['ende', x.leistung, x.zeit, x.hinweise]); });
    zeig.sort(function (x, y) { return String((x.zeit[0] || {}).bis).localeCompare(String((y.zeit[0] || {}).bis)); }); return Object.assign({}, r, { nurEnde: true, zeig: zeig, fragen: [], sigs: zeig.map(function (x) { return x.sig; }), wieder: [], damals: [], ohne: [], ruhig: [], offen: [], antw: [] });
  }
  function ergebnis() {
    var d = ctx && Antraege.daten(), a = d && Object.keys(d.a).length ? ctx.angaben() : null; if (!a) return null;
    var geb = kinder(), an = ctx.anschrift(), tag = Antraege.heute(), kl = klaerung(), k = JSON.stringify([d, a, geb, an, tag, kl]); if (letzte.k === k) return letzte.r;
    var q = (d.x || {}).q || {}, sk = schluessel(a, geb), o = { kinder: geb, anschrift: an };
    if (q.u && q.u[0] === sk.u) o.umgezogen = q.u[1]; if (q.k && q.k[0] === sk.k) o.dieselbenKinder = q.k[1];
    var e0 = {}, gez = {}, L = {}; Object.keys(d.a).forEach(function (id) { L[id] = AntragsStand.lage(d.a[id]); var x = AntragsStand.fuerVergleich(d.a[id]); if (!x) return; e0[id] = x.alt; if (x.seit) gez[id] = x.seit; });
    var r = Aenderung.vergleiche({ v: 1, a: e0 }, a, tag, o), weg = (d.x || {}).w || [], F = /umgezogen|dieselbenKinder/;
    var wichtig = function (x) { return x.art !== 'gleich' || x.folge.length || x.hinweise.some(function (h) { return !F.test(h); }); };
    var sig = function (x) { return pruefzahl([x.leistung, x.art, x.aenderungen.map(function (y) { return [y.key, y.feld, y.alt, y.neu]; }), x.zeit, x.folge.map(function (y) { return [y.tun, y.vielleicht]; })].concat(x.hinweise.filter(function (h) { return /^aend\.ende\..*Jetzt$/.test(h); }))); }; // „jetzt sofort“ meldet sich noch einmal, auch wenn der erste Hinweis weggeklickt ist
    // Seit „Erledigt“ hat sich wieder etwas geändert (auch zurück zum Stand des Antrags): zählt immer als neu
    var wieder = {}; if (Object.keys(gez).length) Aenderung.vergleiche({ v: 1, a: gez }, a, tag, o).eintraege.forEach(function (x) { if (x.beantragt && wichtig(x)) wieder[x.leistung] = x; });
    // Läuft schon ein neuer Antrag, nicht noch einmal zum Antrag raten: nur melden
    var laeuft = []; r.eintraege.forEach(function (x) {
      if (!x.beantragt || !L[x.leistung].neuer) return; var n = x.folge.length; x.laeuft = true; laeuft.push(x.leistung); x.hinweise = x.hinweise.filter(function (h) { return !ENDET.test(h); });
      x.folge = x.folge.filter(function (y) { return !/^(antrag|erhoehung|anpassen|spaeter)$/.test(y.tun); }); if (n && !x.folge.some(function (y) { return /^(melden|fragen)/.test(y.tun); })) x.folge.push({ tun: 'melden', key: 'aend.t.meldenVielleicht', recht: [], vielleicht: true });
    });
    var alle = r.eintraege.concat(), zeig = alle.filter(wichtig); Object.keys(wieder).forEach(function (id) { if (!zeig.some(function (x) { return x.leistung === id; })) zeig.push(wieder[id]); });
    zeig.forEach(function (x) { x.sig = sig(x); }); var sicher = function (x) { return x.folge.some(function (y) { return /^melden/.test(y.tun) && !y.vielleicht; }) ? 0 : 1; }; zeig = zeig.map(function (x, i) { return [sicher(x), i, x]; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; }).map(function (x) { return x[2]; }); // sichere Meldungen zuerst
    var hat = function (re) { return alle.concat(zeig).some(function (x) { return x.hinweise.some(function (h) { return re.test(h); }); }); };
    var fragen = [hat(/umgezogen/) ? 'u' : '', hat(/dieselbenKinder/) ? 'k' : ''].filter(Boolean), da = zeig.map(function (x) { return x.leistung; }), rest = alle.filter(function (x) { return da.indexOf(x.leistung) < 0; }), offenF = function (x) { return x.hinweise.some(function (h) { return F.test(h); }); };
    var sigs = zeig.map(function (x) { return x.sig; }).concat(fragen.map(function (f) { return sk[f]; }));
    r = { zeig: zeig, fragen: fragen, sk: sk, sigs: sigs, wieder: Object.keys(wieder), damals: Object.keys(L).filter(function (id) { return L[id].damals >= 0; }), neu: Object.keys(wieder).length > 0 || zeig.some(function (x) { return x.beantragt && d.a[x.leistung].wieder; }) || sigs.some(function (x) { return weg.indexOf(x) < 0; }), laeuft: laeuft, ohne: Object.keys(L).filter(function (id) { return r.ohneMerk.indexOf(id) >= 0 || L[id].zeilen.some(function (z) { return z.ohneStand; }); }), ruhig: rest.filter(function (x) { return !offenF(x); }), offen: rest.filter(offenF).map(function (x) { return x.leistung; }),
      antw: ['u', 'k'].filter(function (f) { return q[f] && q[f][0] === sk[f]; }).map(function (f) { return [f, q[f][1]]; }), ohneBis: Object.keys(L).filter(function (id) { return ohneBis(id, L[id]); }) };
    if (kl) { r = nurEnde(r); r.neu = r.sigs.some(function (x) { return weg.indexOf(x) < 0; }); r.klaeren = kl === 'offen' && Object.keys(e0).length > 0; }
    letzte = { k: k, r: r }; return r;
  }
  function ohneBis(id, x) { return x.gilt >= 0 && !x.neuer && !x.antr[x.gilt].bis && !!Aenderung.ENDE[id]; }
  function nurLesen() { return !!(ctx.nurLesen && ctx.nurLesen()); }
  function sichtbar() { var r = ergebnis(); return r && (((r.zeig.length || r.fragen.length) && r.neu) || r.damals.length) ? r : null; }
  function merkeX(fn) { return Antraege.aendern(function (d) { d.x = Object.assign({}, d.x); fn(d.x); }); }

  // ---------- Merken (von src/antraege.js gerufen) ----------
  function stand(id, angaben, tag) { var a = angaben || (ctx && ctx.angaben()); return a ? Aenderung.merken(angaben ? a : { angaben: a, anschrift: ctx.anschrift() }, id, tag || Antraege.heute(), 'abgeschickt') : null; }
  function heute(id) { return { tag: Antraege.heute(), stand: function () { return stand(id); } }; }
  function beimSpeichern(id, alt, e) {
    delete frage[id]; return AntragsStand.ereignis(alt, e, heute(id));
  }
  function janein(frage, ja, nein, weiss) {
    var f = deutsch(el('div', 'aend-frage')), id = 'aendF' + pruefzahl(frage), p = el('p', 'aend-frage-t', frage), b = el('div', 'btns'); p.id = id; f.setAttribute('role', 'group'); f.setAttribute('aria-labelledby', id);
    b.appendChild(knopf('btn ghost klein aend-ja', s('ja'), ja)); b.appendChild(knopf('btn ghost klein aend-nein', s('nein'), nein)); if (weiss) b.appendChild(knopf('btn ghost klein aend-weiss', s('weissNicht'), weiss)); f.appendChild(p); f.appendChild(b); return f;
  }
  // Eintrag ändern: sofort gespeichert, mit Rückgängig
  function sichere(id, neu, text) { var vor = JSON.stringify(Antraege.daten().a[id] || null), ok = Antraege.aendern(function (d) { d.a[id] = neu; }); meldung(ok ? text || 'gemerkt' : 'fehler', ok ? function () { delete frage[id]; Antraege.aendern(function (d) { d.a[id] = JSON.parse(vor); }); } : null); fokus('ant-' + id); return ok; }
  // In „Meine Anträge“ unter dem Stand: höchstens eine offene Frage, sonst je Antrag eine Zeile mit „ändern“. Alles gerechnet aus AntragsStand.lage()
  function zusatz(id, e) {
    if (!ctx || !e.antr) return null; var x = AntragsStand.lage(e), l = x.antr, box = deutsch(el('div', 'aend-zusatz')), lesen = nurLesen(), auf = frage[id] || {}; if (!l.length) return null;
    var datum = function (a) { return a.ab ? ' vom ' + tagDe(a.ab) : ''; }, alt = function (a, endung) { return (a.ab && !(x.neuer && l.indexOf(a) > x.gilt)) || l.length < 2 ? '' : (l.indexOf(a) === l.length - 1 ? 'neu' : 'älter') + endung + ' '; }, dein = function (a) { return 'Dein ' + alt(a, 'er') + 'Antrag' + datum(a); }, deinen = function (a) { return 'deinen ' + alt(a, 'en') + 'Antrag' + datum(a); }, link = function (p, text, fn, nr) { if (lesen) return; p.appendChild(document.createTextNode(' ')); var b = knopf('linkbtn aend-aendern', text, fn); b.setAttribute('aria-label', text + ': ' + name(id) + datum(l[nr])); p.appendChild(b); };
    var oeffne = function (f) { frage[id] = f; Antraege.render(); var b = document.querySelector('#ant-' + id + ' .aend-zusatz .aend-frage button, #ant-' + id + ' .aend-zusatz .aend-frage input'); if (b) b.focus(); };
    var frei = !window.SoloBeratung || !window.SoloBeratung.bescheid || window.SoloBeratung.bescheid(); // ohne Bescheid-Prüfung keine Frage und kein Wort zum Widerspruch (Test [ohne-bescheid])
    if (!frei && (x.zweifel === 'wid' || (x.kandidaten.length && x.frage === 'wid'))) return null;
    if (x.zweifel) { // War der Schritt davor ein Versehen?
      if (lesen) return null; var wirklich = function (ja) { return function () { delete frage[id]; sichere(id, AntragsStand.wirklich(e, ja, heute(id))); }; }; box.appendChild(janein(s(x.zweifel === 'wid' ? 'fWirklichWid' : 'fWirklichAb'), wirklich(true), wirklich(false))); return box;
    }
    if (x.damals >= 0 || auf.damals != null) { // rückdatiert: Der Stand von heute gilt nur, wenn die Person es sagt
      if (lesen) return null; var nr = auf.damals != null ? auf.damals : x.damals, am = l[nr].ab || e.bescheid, sag = function (ja) { return function () { delete frage[id]; var st = l[nr].stand, neu = ja && am && am < st.tag ? stand(id, st.f, am) : null; if (neu && st.ort) neu.ort = st.ort; sichere(id, AntragsStand.damals(e, nr, ja, neu)); }; };
      box.appendChild(janein(s('fDamals', { antrag: dein(l[nr]), am: am ? ' am ' + tagDe(am) : ' damals' }), sag(true), sag(false), sag(false))); return box;
    }
    if (x.kandidaten.length || auf.nr != null) {
      if (lesen) return null; var wahl = auf.nr != null ? auf.nr : x.kandidaten.length === 1 && x.frage === 'bescheid' ? x.kandidaten[0] : -1;
      if (wahl < 0) { // mehrere Anträge möglich: erst zuordnen, nie raten
        var g = el('div', 'aend-frage'), gt = el('p', 'aend-frage-t', s(x.frage === 'wid' ? 'fGegen' : 'fWelcher')), gb = el('div', 'btns'); gt.id = 'aendW-' + id; g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', gt.id); g.appendChild(gt);
        x.kandidaten.forEach(function (i) { var w = alt(l[i], 'er') + 'Antrag' + datum(l[i]), erg = l[i].ergebnis !== 'offen' ? (l[i].ergebnis === 'bewilligt' ? ' (bewilligt)' : ' (nicht bewilligt)') : '', b = knopf('btn ghost klein aend-welcher', w.charAt(0).toUpperCase() + w.slice(1) + erg, function () { if (x.frage === 'wid') sichere(id, AntragsStand.widerspruchGegen(e, i)); else oeffne({ nr: i }); }); b.setAttribute('data-nr', i); gb.appendChild(b); }); g.appendChild(gb); box.appendChild(g); return box;
      }
      var a = l[wahl], gab = function (erg) { return function () { var n = AntragsStand.antwort(e, wahl, erg), y = AntragsStand.lage(n); if (erg === 'bewilligt' && wahl === y.gilt && !!Aenderung.ENDE[id] && (a.widerspruch || ohneBis(id, y))) frage[id] = { bis: true }; else delete frage[id]; sichere(id, n); }; };
      box.appendChild(janein(s(frei && a.widerspruch ? (a.ergebnis === 'bewilligt' ? 'fWidBew' : 'fWid') : 'fBew', { antrag: frei && a.widerspruch && a.ergebnis === 'bewilligt' ? dein(a) : deinen(a) }), gab('bewilligt'), gab('abgelehnt'))); return box;
    }
    x.zeilen.forEach(function (z) {
      var a = l[z.nr], p = el('p', 'aend-antwort'), art = { bewilligt: 'bewilligt' + (a.bis ? ' bis ' + tagDe(a.bis) : ''), abgelehnt: 'nicht bewilligt', laeuft: 'läuft noch', widerspruch: !frei ? 'läuft noch' : (a.ergebnis === 'bewilligt' ? 'bewilligt' + (a.bis ? ' bis ' + tagDe(a.bis) : '') + ', ' : '') + 'Widerspruch läuft' }[z.art];
      var allein = l.length === 1 && z.art === 'laeuft'; if (!allein || a.basis === 'ja' || z.ohneStand) {
        p.appendChild(document.createTextNode((z.frueher ? 'Früherer Bescheid: ' : dein(a) + ': ') + art + '.')); p.setAttribute('data-antrag', z.nr); box.appendChild(p);
        if (z.art === 'bewilligt' || z.art === 'abgelehnt') link(p, s('aendern'), function () { oeffne({ nr: z.nr }); }, z.nr);
      }
      if (z.auch && !lesen) { var pa = el('p'); pa.appendChild(knopf('linkbtn aend-auch-da', s('auchDa'), function () { frage[id] = { nr: z.nr }; var ok = sichere(id, AntragsStand.auchDafuer(e)); if (ok) { var b = document.querySelector('#ant-' + id + ' .aend-frage button'); if (b) b.focus(); } })); box.appendChild(pa); }
      if (a.basis === 'ja' || a.basis === 'nein') { var pb = el('p', 'small', s(a.basis === 'ja' ? 'damalsJa' : 'damalsNein')); link(pb, s('aendern'), function () { oeffne({ damals: z.nr }); }, z.nr); box.appendChild(pb); }
      if (z.ohneStand) { var sp = el('p', 'aend-ohnebis', s('ohneEin') + ' ' + s('selbst')); if (ctx.angaben()) link(sp, s('abJetzt'), function () { var st = stand(id); if (st) sichere(id, AntragsStand.abJetzt(e, z.nr, st)); }, z.nr); box.appendChild(sp); }
      if (z.nr === x.gilt && z.art === 'bewilligt' && !!Aenderung.ENDE[id]) {
        if (auf.bis && !lesen) box.appendChild(bisForm(id, e, z.nr)); else if (ohneBis(id, x)) { var o = el('p', 'aend-ohnebis', s('aend.ohneEnde.' + Aenderung.ENDE[id].art)); link(o, s('bisEintragen'), function () { oeffne({ bis: true }); }, z.nr); box.appendChild(o); } else if (a.bis) link(p, s('bisAendern'), function () { oeffne({ bis: true }); }, z.nr);
      }
    });
    return box.firstChild ? box : null;
  }
  function bisForm(id, e, nr) {
    var a = AntragsStand.lage(e).antr[nr], ab = a.ab || (a.stand || {}).tag || '';
    var f = el('form', 'aend-frage'), l = el('label', 'aend-frage-t', s('bisFrage')), i = el('input'), h = el('p', 'small muted', s('bisHilfe')), m = el('p', 'small'), b = el('div', 'btns'), ok = el('button', 'btn klein', s('merken')); f.noValidate = true; i.type = 'date'; i.id = 'aendBis-' + id; if (ab) i.min = ab; i.value = a.bis || ''; l.htmlFor = i.id; h.id = i.id + 'h'; i.setAttribute('aria-describedby', h.id); m.setAttribute('role', 'alert'); ok.type = 'submit';
    f.appendChild(l); f.appendChild(h); f.appendChild(i); f.appendChild(m); b.appendChild(ok); b.appendChild(knopf('btn ghost klein aend-bis-weg', s('weissNicht'), function () { delete frage[id]; if (a.bis) sichere(id, AntragsStand.bis(e, nr, null)); else { Antraege.render(); fokus('ant-' + id); } })); f.appendChild(b);
    f.addEventListener('submit', function (ev) { ev.preventDefault(); if (!/^\d{4}-\d{2}-\d{2}$/.test(i.value) || (ab && i.value <= ab)) { m.textContent = s('bisFalsch'); i.setAttribute('aria-invalid', 'true'); i.focus(); return; } delete frage[id]; sichere(id, AntragsStand.bis(e, nr, i.value)); });
    return f;
  }
  function fokusSache() { var h = document.querySelector('#aendInhalt .aend-klaerung h2, #aendInhalt .aend-e h3, #aendInhalt .aend-frage-t'); if (h) { h.tabIndex = -1; h.focus(); } else fokus('aendInhalt'); }
  function fokus(id) { var a = $(id), h = a && (a.querySelector('h3') || a); if (h) { h.tabIndex = -1; h.focus(); } }
  // Einmal oben gefragt; danach bleibt unten ein kleiner Eintrag, falls die Antwort nicht stimmte. Freiwillig: schon laufende Leistungen, die nicht über SoLo beantragt wurden
  function schonFrage() {
    var d = Antraege.daten(), a = ctx.angaben(); if (!d || !a || nurLesen()) return null;
    var l = SCHON.filter(function (id) { return !d.a[id]; }); if (!l.length) return null;
    var f = deutsch(el('form', 'aend-schon')), de = deutsch(el('details', 'mehr aend-schon-d')), fs = el('div', 'aend-schon-l'); f.id = 'aendSchon'; f.noValidate = true; de.appendChild(el('summary', '', s((d.x || {}).f ? 'schonNoch' : 'fSchon'))); fs.setAttribute('role', 'group'); fs.setAttribute('aria-label', s('fSchon')); fs.appendChild(el('p', 'small muted', s('fSchonT')));
    l.forEach(function (id) { var w = el('label', 'ant-wahl'), i = el('input'); i.type = 'checkbox'; i.value = id; i.checked = !!(a.bezug && a.bezug[BEZUG[id]]); w.appendChild(i); w.appendChild(document.createTextNode(' ' + name(id))); fs.appendChild(w); });
    var fertig = function (ids) {
      var vor = JSON.stringify(Antraege.daten()), ok = Antraege.aendern(function (x) { x.x = Object.assign({}, x.x, { f: 1 }); ids.forEach(function (id) { var st = stand(id); if (st) x.a[id] = AntragsStand.laeuftSchon(st); }); });
      meldung(ok ? 'gemerkt' : 'fehler', ok ? function () { zurueckAuf(vor); } : null); var h = $('antH'); if (h) { h.tabIndex = -1; h.focus(); }
    };
    var b = el('div', 'btns'), ok = el('button', 'btn klein', s('merken')); ok.type = 'submit'; b.appendChild(ok); b.appendChild(knopf('btn ghost klein aend-nichts', s('nichts'), function () { fertig([]); }));
    f.appendChild(fs); f.appendChild(b); f.addEventListener('submit', function (ev) { ev.preventDefault(); fertig([].filter.call(f.querySelectorAll('input'), function (i) { return i.checked; }).map(function (i) { return i.value; })); });
    de.appendChild(f); return de;
  }

  // ---------- Karte ----------
  // Klärung „Diese Angaben auch für den Check nutzen?“ (src/akte-check-app.js) direkt auf dieser Seite: unabhängig davon, wo der Check gerade steht (eine offene Frage in „Schritt für Schritt“ verdeckte sie dort)
  function klaeren() { gewaehlt = 'klaeren'; offenBrief = ''; ctx.zeigen(); if ($('ordnerAenderung') && !$('ordnerAenderung').hidden) { gewaehlt = 'klaeren'; render(); fokusSache(); } }
  // Der Kasten bleibt beim Neuzeichnen samt Auswahl stehen, solange sich an den Angaben nichts ändert
  function klaerKasten() {
    var k = JSON.stringify(window.AkteCheckApp.stand().liste), l = ctx.lang(); if (klaer && klaer.k === k) { if (klaer.l !== l) { klaer.l = l; window.AkteCheckApp.neueSprache(klaer.e); } return klaer.e; }
    var e = el('section', 'aend-klaerung'); if (!window.AkteCheckApp.seite(e, function () { klaer = null; gewaehlt = ''; Promise.resolve().then(fokusSache); }, false)) return null; klaer = { k: k, e: e, l: l }; return e;
  }
  function kleineKarte(id) {
    var r = ergebnis(); if (!r || !r.klaeren || nurLesen()) return null; var b = deutsch(knopf('or-naechst aend-karte aend-klaeren', null, klaeren)), t = el('span', 'or-naechst-txt'); b.id = id;
    t.appendChild(el('b', 'or-naechst-titel', s('klaeren'))); t.appendChild(el('span', 'or-naechst-d', s('ansehen'))); b.appendChild(t); b.appendChild(el('span', 'zeile-pfeil', '›')).setAttribute('aria-hidden', 'true'); return b;
  }
  function karte(id) {
    var r = sichtbar(), nurFrage = r && !((r.zeig.length || r.fragen.length) && r.neu); if (!r || (nurFrage && id === 'aendAntraege') || (nurLesen() && (nurFrage || !r.zeig.length))) return kleineKarte(id); // Ansicht für Ratsuchende: keine Karte, die nur aus einer Frage besteht; // die Frage selbst steht dort am Eintrag
    // Einmal gezeigt: Auch wenn die Angaben danach wieder so sind wie bei „Erledigt“, meldet sich SoLo (hin, zurück und wieder hin)
    if (r.wieder.some(function (x) { return !Antraege.daten().a[x].wieder; })) Antraege.aendern(function (d) { r.wieder.forEach(function (x) { d.a[x].wieder = true; }); }, true);
    var b = deutsch(knopf('or-naechst aend-karte', null, function () { offenBrief = ''; ctx.zeigen(); if (nurFrage) ctx.zurueck(); })), t = el('span', 'or-naechst-txt'), n = (nurFrage ? [] : r.zeig).map(function (x) { return x.leistung; }).filter(function (x, i, l) { return l.indexOf(x) === i; }); b.id = id;
    var ende = r.nurEnde && n.length ? r.zeig[0].zeit[0] : null; if (ende) t.appendChild(el('span', 'or-naechst-k', name(n[0]))); // während der Klärung steht nur das Ende fest: genau das sagen
    t.appendChild(el('b', 'or-naechst-titel', ende ? zeitText(ende) : !n.length ? s('karteF') : n.length === 1 ? s('karte1', { name: name(n[0]) }) : s('karteN', { n: n.length }))); t.appendChild(el('span', 'or-naechst-d', s('ansehen')));
    b.appendChild(t); b.appendChild(el('span', 'zeile-pfeil', '›')).setAttribute('aria-hidden', 'true'); return b;
  }
  function startKarte() {
    var v = $('v-start'), alt = $('aendStart'); if (alt) alt.remove(); if (!ctx || !v || v.hidden || ctx.startAus()) return;
    var k = karte('aendStart'), r = v.querySelector('.start-raster'); v.querySelectorAll('#aendStart').forEach(function (x) { x.remove(); }); /* nie zwei Karten, auch wenn beim Rechnen schon einmal gezeichnet wurde */ if (k) v.insertBefore(k, r || null);
  }
  function oben(box) { if (!ctx) return; var k = karte('aendAntraege'), f = ((Antraege.daten() || {}).x || {}).f ? null : schonFrage(); if (k) box.appendChild(k); if (f) box.appendChild(f); }
  // Unter der Liste: weggeklickte Änderungen noch einmal ansehen, weitere laufende Leistungen nachtragen
  function unten(box) {
    if (!ctx) return; var r = ergebnis(); if (r && !r.neu && (r.zeig.length || r.fragen.length)) { var p = deutsch(el('p')); p.appendChild(knopf('linkbtn aend-nochmal', s('nochmal'), function () { offenBrief = ''; ctx.zeigen(); })); box.appendChild(p); }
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
    var mel = f.melden || f.fragen, antrag = f.antrag || f.erhoehung || f.anpassen, ende = x.hinweise.filter(function (h) { return ENDET.test(h); })[0] || '', weiter = !!ende, folgeantrag = /\.(antrag|bafoeg)(Vorbei|Jetzt)?$/.test(ende), p = { saetze: p0 };
    p.status = nb ? s('nichtBer') : x.art !== 'gleich' ? s('aend.art.' + x.art) : sicher ? s('melden') : mel ? s('meldenV') : weiter ? zeitText(x.zeit.filter(function (y) { return /endet|abgelaufen/.test(y.key); })[0]) : s('kCheck');
    p.art = nb ? 'melden' : f.antrag || f.anpassen || (f.erhoehung && !sicher) ? 'antrag' : mel ? 'melden' : folgeantrag ? 'antrag' : weiter && !/\.endet(Vorbei)?$/.test(ende) ? 'lesen' : 'check'; // lesen: nur der Satz, hier gibt es in SoLo nichts zu tippen
    if (nb) { p.saetze = ['Melde die Änderung sofort. ' + s('brief')]; } // nie „Unverändert“, nie zusätzlich „Vielleicht …“ (Prüfer 25.12.2026)
    else {
      if (f.weg) p.saetze.push(s('aend.t.weg')); if (f.meldenWechsel) p.saetze.push(s('aend.t.meldenWechsel')); if (f.spaeter) p.saetze.push(s('aend.t.spaeter'));
      if (p.art === 'antrag') p.saetze.push(s((f.antrag || f.erhoehung || f.anpassen || { key: ende }).key) + (Antraege.fuelltAus && Antraege.fuelltAus(x.leistung) ? ' ' + s('antragDaten') : '')); else if (p.art === 'melden') p.saetze.push(s(mel.key) + ' ' + s('brief'));
    }
    if (weiter && !nb && !(p.art === 'antrag' && p.saetze.some(function (y) { return y.indexOf(s(ende)) === 0; }))) p.saetze.push(s(ende));
    p.sicher = sicher; p.auch = p.art === 'antrag' && mel ? 'melden' : p.art === 'melden' && antrag && !nb ? 'antrag' : '';
    ['kind18', 'kind25', 'angabeFehlt', 'wegUnklar', 'umzug', 'alterPruefen'].forEach(function (h) { if (x.hinweise.indexOf('aend.h.' + h) >= 0) p.saetze.push(s('aend.h.' + h)); });
    return p;
  }
  function ort(id) { return typeof OrtGeheim !== 'undefined' ? OrtGeheim.fuer(id) : ''; }
  function brief(x) {
    var a0 = ctx && ctx.angaben ? ctx.angaben() : null, plz = String((a0 || {}).plz || ''), kopfPlz = (/(?:^|\D)(\d{5})(?!\d)/.exec(((Antraege.absender() || {}).zeilen || []).join('\n')) || [])[1] || '', umzug = x.aenderungen.some(function (y) { return /umzug$/.test(y.key); });
    // „steht oben“ nur, wenn der Briefkopf wirklich die neue Anschrift trägt: Postleitzahl wie im Check und eine andere Anschrift als beim Antrag (Prüfung 10774294, E5)
    var neuOben = !!x.ortAnders && !!plz && kopfPlz === plz, ortGut = (!umzug || neuOben) && (!plz || kopfPlz === plz);
    // Unterhaltsvorschuss, und der Wohnort soll vor dem anderen Elternteil geheim bleiben (src/ort-geheim.js): nur der Name, auch kein Ort im Datum
    var og = ort(x.leistung), ab = Antraege.absender(), an = Antraege.empfaenger(x.leistung), heute = tagDe(Antraege.heute());
    if (og) { ab = { zeilen: OrtGeheim.nurName(ab.zeilen, ab.name), ort: '' }; neuOben = false; }
    var z = eindeutig(x.aenderungen.map(function (y) {
      var g = /^aend\.f\.(miete|heizkosten|vermoegen|unterhalt|einkommen|einkommenNetto)$/.exec(y.key), W = { miete: 'Warmmiete', heizkosten: 'Heizkosten', vermoegen: 'Vermögen', unterhalt: 'Unterhalt für die Kinder', einkommen: 'Einkommen brutto im Monat (alle zusammen)', einkommenNetto: 'Ausgezahltes Einkommen im Monat (alle zusammen)' };
      if (g) return W[g[1]] + ': bisher ' + (y.alt == null || y.alt === '' ? '[Betrag]' : euro(y.alt)) + ', jetzt ' + (y.neu == null || y.neu === '' ? '[Betrag]' : euro(y.neu));
      if (/umzug$/.test(y.key)) return og ? 'Ich bin umgezogen. Meine neue Anschrift teile ich Ihnen gesondert mit.' : neuOben ? 'Ich bin umgezogen. Meine neue Anschrift steht oben.' : 'Ich bin umgezogen. Meine neue Anschrift: [Straße, Hausnummer, Postleitzahl, Ort]'; if (/kindAlter$/.test(y.key)) return 'Kinder im Haushalt: [Namen und Geburtsdaten]'; if (/kindDazu$/.test(y.key)) return 'Ein Kind ist dazugekommen: [Name und Geburtsdatum]'; if (/kindWeniger$/.test(y.key)) return 'Ein Kind lebt nicht mehr bei mir: [Name]';
      if (/partnerDazu$/.test(y.key)) return 'Eine erwachsene Person ist eingezogen: [Name]'; if (/partnerWeg$/.test(y.key)) return 'Eine erwachsene Person ist ausgezogen: [Name]'; if (/einkommenArt$/.test(y.key)) return 'Mein Einkommen hat sich geändert: [neues Einkommen]'; if (/mietstufe$/.test(y.key)) return '';
      return '[Was hat sich geändert?]'; // nichts über Gesundheit, Pflege oder Behinderung nennen: Das entscheidet die Person selbst
    }).concat(x.zeit.filter(function (y) { return /kind(18|25)$/.test(y.key); }).map(function (y) { return s(y.key) + ': [Name]'; })).filter(Boolean));
    if (!z.length) z = ['[Was hat sich geändert?]'];
    return (ab.zeilen && ab.zeilen.length ? ab.zeilen : [og ? '[Name]' : '[Name, Anschrift]']).concat(['', ''], an.length ? an : ['[Name und Anschrift der Stelle]'], ['', og ? heute : (ortGut && ab.ort || '[Ort]') + ', ' + heute, '', 'Aktenzeichen: [falls bekannt]', '', 'Änderung mitteilen (' + name(x.leistung) + ')', '', 'Sehr geehrte Damen und Herren,', '', 'seit [Datum] hat sich bei mir Folgendes geändert:', ''],
      z.map(function (y) { return '- ' + y; }), ['', 'Bitte prüfen Sie, ob sich dadurch meine Leistung ändert, und teilen Sie mir mit, welche Nachweise Sie brauchen.', ''].concat(og ? [umzug ? OrtGeheim.TEXT.satz.replace(' Ich teile sie Ihnen gesondert mit.', '') : OrtGeheim.TEXT.satz, ''] : [], [ 'Mit freundlichen Grüßen', '', '[Unterschrift]'])).join('\n');
  }
  // Steht die eigene Anschrift im Text? Beide Seiten werden vorher gleich gemacht (ä = ae, ß = ss, Straße = Str., Punkte, Bindestriche und Leerzeichen zählen nicht). Die Anschrift der Stelle zählt nicht mit.
  // Straße: immer; ohne Hausnummer nur ein eindeutiger Straßenname (…straße, …weg, …platz, …allee, …ring, …gasse), nicht „Ring“ oder „Am Platz“. Postleitzahl: auch „904 19“.
  // Ort: Der Name allein beweist nichts (oft derselbe Ort wie die Stelle; „Hof“ oder „Essen“ sind auch Wörter), nur „Ort, Datum“ am Anfang einer Zeile; ohne Komma muss die Zeile mit dem Datum enden.
  // Im Zweifel lieber warnen: Es geht um einen geheimen Wohnort. Rein, Test: test/test-aenderung-anschrift.js
  var DATUM = '(?:(?:den|am|im) +)?(?:\\d{1,2}(?:\\.? *(?:jan|feb|maer|mrz|apr|mai|jun|jul|aug|sep|okt|nov|dez)[a-z]*|[./-] *\\d{1,2}(?!\\d))[./-]?(?: *\\d{2,4})?|\\d{4}-\\d{1,2}(?:-\\d{1,2})?|(?:jan|feb|maer|mrz|apr|mai|jun|jul|aug|sep|okt|nov|dez)[a-z]*\\.?(?: *\\d{2,4})?)';
  function anschriftDrin(text, ab, stelle) {
    var glatt = function (t) { t = String(t || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/a\u0308/g, 'ae').replace(/o\u0308/g, 'oe').replace(/u\u0308/g, 'ue').replace(/ß/g, 'ss'); return (t.normalize ? t.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : t).replace(/strasse/g, 'str').replace(/[ \t\u00a0]+/g, ' ').trim(); };
    var nur = function (t) { return glatt(t).replace(/[^a-z0-9]/g, ''); }, muster = function (t) { return nur(t).split('').join('[^a-z0-9]*'); }; // Buchstaben und Ziffern in dieser Folge, dazwischen darf anderes stehen
    var weg = (stelle || []).map(nur), l = String(text || '').split('\n').filter(function (z) { return !nur(z) || weg.indexOf(nur(z)) < 0; }).map(glatt), t = l.join('\n'), ort = (ab || {}).ort, orte = ort ? [ort] : [], plz = [], strassen = [];
    var teile = [].concat.apply([], ((ab || {}).zeilen || []).slice(1).map(function (z) { return String(z || '').split(','); })).concat(ort ? [ort] : []).filter(nur);
    teile.forEach(function (z, i) { var m = /^\s*(?:D\s*-?\s*)?(\d{5})(?!\d)\s*(.*)$/i.exec(z); if (m) { plz.push(m[1]); orte.push(m[2]); } else if (nur(z) === nur(ort) || (!ort && !plz.length && i && i === teile.length - 1 && !/\d/.test(z) && !/(str|weg|platz|allee|ring|gasse)$/.test(nur(z)))) orte.push(z); else strassen.push(z); });
    var strasse = strassen.some(function (z) {
      if (nur(z).length < 3) return false; if (new RegExp('(^|[^a-z0-9])' + muster(z) + (/\d$/.test(nur(z)) ? '(?!\\d)' : '')).test(t)) return true;
      var name = nur(glatt(z).replace(/[\s.]*\d.*$/, '')); return /.{3}(?:str|weg|platz|allee|ring|gasse)$/.test(name) && new RegExp('(^|[^a-z0-9])' + muster(name) + '(?![a-z])').test(t);
    });
    var zahl = plz.some(function (p) { return new RegExp('(^|\\D)' + p + '(?!\\d)').test(t) || [1, 2, 3, 4].some(function (n) { return new RegExp('(^|[^\\d ./,+-] ?)' + p.slice(0, n) + ' ' + p.slice(n) + '(?! ?[\\d.,/€%-]| ?eur)').test(t); }); });
    return strasse || zahl || orte.some(function (z) {
      return [z, String(z).replace(/\s*(?:[(\/]| (?:im|am|an|in|ob|bei|a\.|i\.) ).*$/, '')].some(function (o) { return nur(o).length > 1 && l.some(function (y) { var m = new RegExp('^' + muster(o) + '(?![a-z0-9])\\W*?( *, *| +)(?=' + DATUM + ')').exec(y); return !!m && (/,/.test(m[1]) || new RegExp('^' + DATUM + '\\.?$').test(y.slice(m[0].length))); }); });
    });
  }
  // Zum Vergleich zählt der Inhalt, nicht der Tag im Briefkopf: Sonst hieße es nach Mitternacht zu Unrecht „Deine Angaben haben sich geändert“. Bei geheimem Wohnort steht der Tag allein, ohne Ort davor
  function ohneTag(t) { return t.replace(/(, |\n)\d{1,2}\.\d{1,2}\.\d{4}(?=\n\nAktenzeichen: )/, '$1'); }
  function briefBox(x, frageOffen) {
    var k = x.leistung, og = ort(k), std = brief(x), mein = eigen[k];
    var d = el('div', 'aend-brief'), ta = el('textarea', 'ms-text ant-brief-text'), l = el('label', '', s('bLabel')), m = el('p', 'small'); ta.id = 'aendBrief'; ta.rows = 16; l.htmlFor = ta.id; ta.value = mein ? mein.text : std; ta.addEventListener('input', function () { if (ta.value === std) delete eigen[k]; else eigen[k] = { text: ta.value, basis: (eigen[k] || { basis: ohneTag(std) }).basis }; }); // eigene Änderungen am Text überstehen jedes Neuzeichnen
    m.setAttribute('role', 'status');
    ta.lang = 'de'; ta.dir = 'ltr'; ta.setAttribute('data-awt-frei', ''); d.appendChild(l); d.appendChild(el('p', 'small', s('bT') + (ctx.lang() !== 'de' ? ' ' + s('bDe') : ''))); if (frageOffen) d.appendChild(el('p', 'aend-brief-frage', s('bFrage')));
    if (mein && mein.basis !== ohneTag(std)) { var alt = el('div', 'aend-brief-alt'); alt.appendChild(el('p', '', s('bAlt'))); alt.appendChild(knopf('btn ghost klein aend-brief-neu', s('bNeu'), function () { delete eigen[k]; render(); var t = $('aendBrief'); if (t) t.focus(); })); d.appendChild(alt); } // eigenen Text nie still ersetzen, alte Beträge nie still stehen lassen
    if (og && mein) { var pr = el('p', 'warn aend-brief-ort'), stand = function () { var t = anschriftDrin(ta.value, Antraege.absender(), Antraege.empfaenger(k)) ? 'In diesem Brief steht noch deine Anschrift.' : 'Du hast den Brief selbst geändert. Prüfe, ob deine Anschrift darin steht.'; if (pr.textContent !== t) pr.textContent = t; }; stand(); ta.addEventListener('input', stand); pr.setAttribute('role', 'note'); d.appendChild(pr); }
    d.appendChild(ta); var b = el('div', 'btns'); b.appendChild(knopf('btn klein', s('drucken'), function () { Antraege.ausgeben(ta.value, 'Aenderung-mitteilen', m); })); d.appendChild(b); d.appendChild(m); return d;
  }
  function eintragEl(x, frageOffen) {
    var p = plan(x), k = x.leistung, a = el('article', 'ant-e aend-e'), melden = function () { offenBrief = offenBrief === k ? '' : k; render(); var t = offenBrief ? $('aendBrief') : null, w = $('aend-' + k); if (t) t.focus(); else if (w) w.querySelector('.aend-knopf').focus(); }, antrag = function () { Antraege.vorbereiten(x.leistung); };
    a.id = 'aend-' + k; a.appendChild(el('h3', 'ant-titel', name(x.leistung))); a.appendChild(el('p', 'aend-status aend-' + (/^(neu|mehr)$/.test(x.art) && p.status !== s('nichtBer') ? 'gut' : 'acht'), p.status)); var gr = grund(x, p.status); if (gr) a.appendChild(gr);
    p.saetze.forEach(function (t) { a.appendChild(el('p', '', t)); });
    if (p.auch) { var au = el('p', 'aend-auch', s(p.auch === 'melden' ? (p.sicher ? 'auchMelden' : 'auchMeldenV') : 'auchAntrag') + ' '); au.appendChild(knopf('linkbtn', s(p.auch === 'melden' ? 'auchBrief' : 'kAntrag'), p.auch === 'melden' ? melden : antrag)); a.appendChild(au); }
    var b = knopf('btn aend-knopf ' + (offenBrief === k ? 'ghost' : 'primary'), s(p.art === 'antrag' ? 'kAntrag' : p.art === 'melden' ? 'kMelden' : 'kCheck'), p.art === 'antrag' ? antrag : p.art === 'melden' ? melden : ctx.check);
    if (p.art === 'melden') b.setAttribute('aria-expanded', String(offenBrief === k)); if (p.art !== 'lesen') a.appendChild(b); if (k === 'ggeld' && (p.art === 'melden' || p.auch === 'melden') && !nurLesen() && window.AntragswegApp) a.appendChild(knopf('linkbtn aend-formular', s('kFormular'), function () { window.AntragswegApp.oeffnen('vaem'); })); /* src/jcmeldung-antrag.js: Köln und Stuttgart mit Vordruck, sonst Brief */ if (offenBrief === k) a.appendChild(briefBox(x, frageOffen)); return a;
  }
  function antwort(f, ja) { var r = ergebnis(); if (!r) return; merkeX(function (x) { x.q = Object.assign({}, x.q); x.q[f] = [r.sk[f], ja]; }); fokusSache(); }
  // Was zu dieser Leistung anders ist: gegenüber dem Tag des Vergleichs, dazu reine Zeitgründe
  function grund(x, status) { // was schon als Überschrift dasteht, nicht noch einmal
    var g = eindeutig(x.aenderungen.map(grundText)), z = eindeutig(x.zeit.map(zeitText)).filter(function (t) { return t !== status; }), k = el('div', 'aend-grund'); if (g.length) k.appendChild(liste(x.beantragt && x.seit ? s('grund', { datum: tagDe(x.seit) }) : s('grundZeit'), g)); if (z.length) k.appendChild(liste(s('grundZeit'), z)); return k.firstChild ? k : null;
  }
  // Schon beantwortete Rückfragen, änderbar
  function antworten(ziel, r, lesen) {
    r.antw.forEach(function (x) { var p = el('p', 'aend-antwort', s(x[0] === 'u' ? 'antwU' : 'antwK') + ': ' + (x[1] ? 'ja' : 'nein')); if (!lesen) { p.appendChild(document.createTextNode(' ')); var b = knopf('linkbtn aend-aendern', s('aendern'), function () { gewaehlt = ''; merkeX(function (y) { y.q = Object.assign({}, y.q); delete y.q[x[0]]; }); fokusSache(); }); b.setAttribute('aria-label', s('aendern') + ': ' + s(x[0] === 'u' ? 'antwU' : 'antwK')); p.appendChild(b); } ziel.appendChild(p); });
  }
  function render() {
    startKarte(); var seite = $('ordnerAenderung'), box = $('aendInhalt'); if (!seite || !box) return; if (seite.hidden) { gewaehlt = ''; klaer = null; } var r = ctx && !seite.hidden ? ergebnis() : null; box.textContent = ''; if (seite.hidden || !ctx) return;
    nurDe(box); var in1 = deutsch(el('div', 'aend')), lesen = nurLesen(), klJetzt = !!r && !!r.klaeren && !lesen && (gewaehlt === 'klaeren' || !r.zeig.length), kasten = klJetzt ? klaerKasten() : null; box.appendChild(in1); $('aendH').textContent = ''; $('aendH').appendChild(deutsch(el('span', '', s('h'))));
    var hinweis = function (ziel) { if (!r || !r.klaeren) return; var kb = el('div', 'aend-brief-alt aend-klaeren-box'); kb.appendChild(el('p', '', s('klaeren'))); if (!lesen) kb.appendChild(knopf('btn ghost klein', s('ansehen'), klaeren)); ziel.appendChild(kb); };
    if (kasten && !r.zeig.length) { in1.appendChild(kasten); return; }
    if (!r || !(r.zeig.length || r.fragen.length)) { hinweis(in1); if (!r || !r.klaeren) in1.appendChild(el('p', 'muted', s('leer'))); if (r) { klein(in1, r); antworten(in1, r, lesen); enden(in1, r.ohneBis); } return; }
    // Aufbau wie überall (docs/SEITEN-AUFBAU.md): eine Sache – zuerst eine offene Frage, sonst eine Leistung; die übrigen stehen in der Liste daneben (PC) oder darunter (Handy)
    var F = { u: 'fUmzug', k: 'fKinder' }, offen = lesen ? [] : r.fragen, da = r.zeig.filter(function (x) { return x.leistung === gewaehlt; })[0], frageJetzt = !da && offen.length ? offen[0] : '', x0 = kasten ? null : da || (frageJetzt ? null : r.zeig[0]);
    var rahmen = Rahmen.bauen(in1, { name: s('liste') }), re = rahmen.rechts, gehe = function (id) { return function () { gewaehlt = id; render(); fokusSache(); }; };
    var l = (offen.length ? [{ id: 'frage', titel: s('kurz'), text: '', stand: frageJetzt ? 'jetzt' : 'offen', fn: gehe('') }] : []).concat(r.zeig.map(function (x) { return { id: x.leistung, titel: name(x.leistung), text: plan(x).status, stand: x === x0 ? 'jetzt' : 'offen', fn: gehe(x.leistung) }; }));
    if (l.length > 1 || kasten) { Rahmen.schritte(rahmen.links, l, { h: s('liste'), jetzt: s('hier'), aendern: s('ansehen'), id: 'aendZ-' }); l.forEach(function (y, i) { rahmen.links.querySelectorAll('.pc-schritte > li')[i].setAttribute('data-id', y.id); }); }
    if (frageJetzt) re.appendChild(janein(s(F[frageJetzt]), function () { antwort(frageJetzt, true); }, function () { antwort(frageJetzt, false); }));
    if (kasten) { re.appendChild(kasten); if (!breit()) rahmen.links.parentNode.appendChild(rahmen.links); return; }
    if (x0) { re.appendChild(eintragEl(x0, offen.length > 0)); if (r.ohneBis.indexOf(x0.leistung) >= 0) enden(re, [x0.leistung]); }
    if (!breit()) rahmen.links.parentNode.appendChild(rahmen.links); // eine Spalte: der Inhalt kommt auch für Tastatur und Vorlesen vor der Liste
    hinweis(re); klein(re, r); antworten(re, r, lesen); enden(in1, r.ohneBis.filter(function (id) { return !x0 || id !== x0.leistung; }));
    if (r.neu && r.zeig.length && !lesen) in1.appendChild(knopf('linkbtn aend-weg', s(r.zeig.length > 1 ? 'wegAlle' : 'weg'), function () {
      var vor = JSON.stringify(Antraege.daten()), jetzt = ctx.angaben(), ok = Antraege.aendern(function (d) {
        d.x = Object.assign({}, d.x); d.x.w = (d.x.w || []).filter(function (y) { return r.sigs.indexOf(y) < 0; }).concat(r.sigs).slice(-60);
        Object.keys(d.a).forEach(function (id) { var e = d.a[id], m = !r.klaeren && !klaerung() && (e.antr || []).length && AntragsStand.lage(e).damals < 0 && jetzt ? stand(id) : null; if (m) d.a[id] = Object.assign({}, e, { merkGez: m }); if (m) delete d.a[id].wieder; });
      });
      if (!ok) { in1.appendChild(el('p', 'msg', s('fehler'))).setAttribute('role', 'alert'); return; }
      ctx.zurueck(); meldung('wegOk', function () { zurueckAuf(vor); });
    }));
  }
  function liste(titel, l) { var d = el('div'), u = el('ul'); d.appendChild(el('p', '', titel)); l.forEach(function (t) { u.appendChild(el('li', '', t)); }); d.appendChild(u); return d; }
  // Kein Enddatum bekannt: je Art ein Satz
  function enden(ziel, ids) {
    eindeutig(ids.map(function (id) { return Aenderung.ENDE[id].art; })).forEach(function (art) { ziel.appendChild(el('p', 'aend-ohnebis', namen(ids.filter(function (id) { return Aenderung.ENDE[id].art === art; })) + ': ' + s('aend.ohneEnde.' + art))); });
  }
  function breit() { try { return window.matchMedia('(min-width: 1024px)').matches && !document.documentElement.classList.contains('schrift-gross'); } catch (e) { return false; } }
  function klein(box, r) {
    var allein = !r.zeig.length && !r.fragen.length, d = allein ? box : el('details', 'aend-mehr'); // Unverändertes ist Beiwerk: zum Aufklappen, außer es steht sonst nichts da
    if (r.ruhig.length) d.appendChild(el('p', 'small muted aend-ruhig', s('ruhig', { namen: aufzaehlen(r.ruhig.filter(function (x, i, l) { return l.map(function (y) { return y.leistung; }).indexOf(x.leistung) === i; }).map(function (x) { return name(x.leistung) + (x.seit ? ' (seit ' + tagDe(x.seit) + ')' : ''); })) }))); if (r.offen.length) d.appendChild(el('p', 'small muted aend-offen', s('offenA', { namen: namen(r.offen) }))); if (r.laeuft.length) d.appendChild(el('p', 'small muted aend-laeuft', s('laeuftN', { namen: namen(r.laeuft) }))); if (r.ohne.length) box.appendChild(el('p', 'small muted aend-ohne', s('ohne', { namen: namen(r.ohne) }) + ' ' + s('ohneSelbst')));
    if (r.zeig.length) box.appendChild(el('p', 'small muted', s('stand')));
    if (!allein && d.firstChild) { d.insertBefore(el('summary', '', s('mehr')), d.firstChild); box.appendChild(d); }
  }

  function init(c) {
    ctx = c; var v = $('v-start');
    if (v && window.MutationObserver) new MutationObserver(function () { startKarte(); }).observe(v, { attributes: true, attributeFilter: ['hidden'] }); // Rückkehr zur Startseite nach einer Änderung im Check
    try { window.matchMedia('(min-width: 1024px)').addEventListener('change', render); } catch (e) { /* alte WebView */ }
    render();
  }
  // Der Antragsweg ist erst jetzt geladen: Karten und Seite neu; ein gerade offenes Formular in „Meine Anträge“ bleibt stehen
  function nachgeladen() { render(); if (!document.querySelector('#antListe form')) Antraege.render(); }
  // Vorgangswechsel, Löschen: offener Brief zu
  function zuruecksetzen() { frage = {}; gewaehlt = ''; klaer = null; offenBrief = ''; eigen = {}; letzte = { k: '', r: null }; render(); }
  return { init: init, render: render, oben: oben, unten: unten, zusatz: zusatz, beimSpeichern: beimSpeichern, nachgeladen: nachgeladen, zuruecksetzen: zuruecksetzen, brief: brief, plan: plan, anschriftDrin: anschriftDrin, ohneTag: ohneTag, TEXTE: T };
})();
