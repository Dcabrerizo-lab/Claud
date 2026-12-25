// Ansicht zu „Hat sich etwas geändert?“ (Rechenteil: src/aenderung.js). Auftrag David 25.12.2026. Nur in SoLo Start (scripts/build.js, mit antragsweg).
//  - Merken: Stellt jemand in „Meine Anträge“ auf „abgeschickt“ oder „Bescheid da“, merkt SoLo die Angaben des Checks von heute (Aenderung.merken). Nach „Bescheid da“ fragt SoLo, ob
//    bewilligt wurde; den Betrag nimmt es aus dem geprüften Bescheid, wenn dort dasselbe Datum steht. Wer schon etwas ohne SoLo bekommt: einmal freiwillig „Bekommst du schon etwas davon?“.
//  - Zeigen: eine Karte auf der Startseite und in „Meine Anträge“, nur bei einem Ergebnis. Tippen öffnet die Seite „Das ändert sich für dich“ (Unterseite aenderung von „Mein Ordner“):
//    Grund (alt → neu), je Leistung ein Knopf (Antrag vorbereiten oder Änderung melden mit Brief), Rückfragen mit Ja/Nein, Unverändertes klein in einer Zeile.
//  - Wegklicken merkt sich genau diese Änderung (Prüfzahl ohne Inhalt); kommt etwas dazu, erscheint die Karte wieder.
//  - Speicher: keine eigene Ablage. Antworten, Weggeklicktes und „schon gefragt“ stehen als Feld x in lotse.antraege (src/antraege.js), je Vorgang, mit PIN verschlüsselt, mit dem Vorgang
//    kopiert und gelöscht. Geht bei der Weitergabe nie mit (src/weitergabe.js ohneMerk).
// Texte zurzeit nur Deutsch (lang="de"), in anderen Sprachen mit dem übersetzten Hinweis ant.nurDe. Der Brief ist immer Deutsch.
/* global Aenderung, Antraege, Rules */
/* exported AenderungApp */
var AenderungApp = (function () {
  'use strict';
  // ctx = { t, lang(), datumDe(Date), angaben() → Angaben des Checks oder null, anschrift() → { str, plz, ort } oder null, akte() → Haushaltsakte oder null,
  //         zeigen() (öffnet die Seite), zurueck() (zu „Meine Anträge“), check() (öffnet den Check), startAus() → true: Karte auf der Startseite nicht zeigen }
  var ctx = null, offenBrief = '', eigen = '', letzte = { k: '', r: null };
  var SCHON = ['kindergeld', 'wohngeld', 'kiz', 'ggeld', 'gsa', 'uvg', 'elterngeld', 'pflege'];
  var BEZUG = { kindergeld: 'kindergeld', wohngeld: 'wohngeld', kiz: 'kiz', ggeld: 'grundsicherungsgeld', gsa: 'sozialamt' };
  var PRUEF = { wohngeld: ['wg-b-wg', 'wg-datum', 'wg'], kiz: ['kz-b-kiz', 'kz-datum', 'fk'], ggeld: ['bs-b-zahl', 'bs-datum', 'jc'], gsa: ['ga-b-zahl', 'ga-datum', 'sa'] }; // Felder der Bescheid-Prüfung
  var T = {
    h: 'Das ändert sich für dich', karte1: 'Bei {name} könnte sich etwas ändern', karteN: 'Bei {n} Leistungen könnte sich etwas ändern', karteF: 'Eine kurze Frage zu deinen Anträgen', ansehen: 'Ansehen', leer: 'Zurzeit gibt es hier nichts zu tun.',
    grund: 'Das ist anders als bei deinem Antrag:', grundZeit: 'Das ist neu:', melden: 'Bitte melde die Änderung', meldenV: 'Vielleicht musst du es melden', nichtBer: 'SoLo kann den Unterschied nicht berechnen',
    kAntrag: 'Antrag vorbereiten', kMelden: 'Änderung melden', kCheck: 'Angaben prüfen', auchMelden: 'Sag der Stelle die Änderung auch sofort.', auchMeldenV: 'Vielleicht musst du die Änderung auch melden.', auchBrief: 'Brief dafür öffnen', auchAntrag: 'Ein neuer Antrag ist danach auch möglich.', antragDaten: 'Deine Daten sind schon drin.', brief: 'SoLo schreibt den Brief für dich.',
    folge: 'Folgeantrag', ruhig: 'Bei {namen} ändert sich nichts.', ohne: 'Für {namen} ist kein früherer Stand gespeichert. SoLo kann nicht sagen, ob sich etwas geändert hat.', stand: 'Verglichen mit deinen Angaben vom {datum}. Entscheiden muss das Amt.',
    weg: 'Erledigt, nicht mehr zeigen', wegOk: 'Der Hinweis ist weg. Ändert sich noch etwas, meldet sich SoLo wieder.', fehler: 'Das ließ sich nicht speichern.', ja: 'Ja', nein: 'Nein',
    fUmzug: 'Bist du umgezogen?', fKinder: 'Leben noch dieselben Kinder bei dir?', fBew: 'Hat das Amt {name} bewilligt?', fWelcher: 'Gehört der Bescheid zu deinem Antrag vom {datum}?', fSchon: 'Bekommst du schon etwas davon?', fSchonT: 'Dann sagt dir SoLo später, ob sich etwas ändert. Die Antwort ist freiwillig.', merken: 'Merken', nichts: 'Nichts davon', gemerkt: 'Gemerkt.',
    bLabel: 'Brief an die Stelle', bT: 'Prüfe den Text. Lücken [ … ] füllst du selbst aus.', drucken: 'Drucken oder teilen'
  };
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function s(k, p) { var x = T[k] || Aenderung.TEXTE[k] || k; Object.keys(p || {}).forEach(function (n) { x = x.split('{' + n + '}').join(String(p[n])); }); return x; }
  function name(id) { return Rules.NAMES[id] || id; }
  function namen(l) { var n = l.filter(function (x, i) { return l.indexOf(x) === i; }).map(name); return n.length > 1 ? n.slice(0, -1).join(', ') + ' und ' + n[n.length - 1] : n[0] || ''; }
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
    var r = Aenderung.vergleiche(d, a, tag, o), weg = (d.x || {}).w || [];
    var F = /umgezogen|dieselbenKinder/, zeig = r.eintraege.filter(function (x) { return x.stand !== 'abgelehnt' || x.art !== 'gleich'; }).filter(function (x) { return x.art !== 'gleich' || x.folge.length || x.hinweise.some(function (h) { return !F.test(h); }); });
    var hat = function (re) { return r.eintraege.some(function (x) { return x.hinweise.some(function (h) { return re.test(h); }); }); };
    zeig.forEach(function (x) { x.sig = pruefzahl([x.leistung, !!x.folgeantrag, x.art, x.aenderungen.map(function (y) { return [y.key, y.feld, y.alt, y.neu]; }), x.zeit, x.folge.map(function (y) { return [y.tun, y.vielleicht]; })]); });
    var fragen = [hat(/umgezogen/) ? 'u' : '', hat(/dieselbenKinder/) ? 'k' : ''].filter(Boolean), da = zeig.map(function (x) { return x.leistung; });
    var sigs = zeig.map(function (x) { return x.sig; }).concat(fragen.map(function (f) { return sk[f]; }));
    r = { zeig: zeig, fragen: fragen, sk: sk, sigs: sigs, neu: sigs.some(function (x) { return weg.indexOf(x) < 0; }), ohne: r.ohneMerk, ruhig: r.eintraege.filter(function (x) { return da.indexOf(x.leistung) < 0; }).map(function (x) { return x.leistung; }),
      tag: r.eintraege.filter(function (x) { return x.beantragt; }).map(function (x) { return (d.a[x.leistung].merk || d.a[x.leistung].merkNeu).tag; }).sort()[0] || '' };
    letzte = { k: k, r: r }; return r;
  }
  function sichtbar() { var r = ergebnis(); return r && (r.zeig.length || r.fragen.length) && r.neu ? r : null; }
  function merkeX(fn) { return Antraege.aendern(function (d) { d.x = Object.assign({}, d.x); fn(d.x); }); }

  // ---------- Merken (von src/antraege.js gerufen) ----------
  function merken(id, stand) { var a = ctx && ctx.angaben(); return a ? Aenderung.merken({ angaben: a, anschrift: ctx.anschrift() }, id, Antraege.heute(), stand) : null; }
  function entschieden(m) { return !!m && (m.stand === 'bewilligt' || m.stand === 'abgelehnt'); }
  function beimSpeichern(id, alt, e) {
    var m = null;
    if (e.s === 'ab') {
      if (alt.s === 'ab' && (alt.merk || alt.merkNeu)) return e; // nur das Datum berichtigt: Der Stand des Antrags bleibt
      if (alt.s === 'bescheid' && alt.merk && !entschieden(alt.merk)) return e; // „Bescheid da“ war ein Versehen
      m = merken(id, 'abgeschickt');
    } else if (e.s === 'bescheid' && !e.merk && !e.merkNeu) m = merken(id, 'abgeschickt');
    return m ? Aenderung.eintrag(e, m) : e;
  }
  function betragAusPruefung(id, tag) {
    var p = PRUEF[id], b = p && $(p[0]), d = p && $(p[1]), L = window.PruefpaketLesen; if (!b || !d || !tag || d.value !== tag || !(Number(b.value) > 0)) return null;
    return L && L.fremd && L.fremd(p[2]) ? null : Number(b.value); // Bescheid einer anderen Person: nie übernehmen
  }
  function janein(frage, ja, nein) {
    var f = deutsch(el('div', 'aend-frage')), id = 'aendF' + pruefzahl(frage), p = el('p', 'aend-frage-t', frage), b = el('div', 'btns'); p.id = id; f.setAttribute('role', 'group'); f.setAttribute('aria-labelledby', id);
    b.appendChild(knopf('btn ghost klein aend-ja', s('ja'), ja)); b.appendChild(knopf('btn ghost klein aend-nein', s('nein'), nein)); f.appendChild(p); f.appendChild(b); return f;
  }
  // Unter „Bescheid da“ in „Meine Anträge“: bewilligt? Sind zwei Anträge offen, danach: zu welchem gehört der Bescheid?
  function zusatz(id, e) {
    if (!ctx || e.s !== 'bescheid' || !(e.merk || e.merkNeu)) return null;
    var neuOffen = e.merkNeu && e.merkNeu.stand === 'abgeschickt'; if (!neuOffen && (!e.merk || entschieden(e.merk))) return null;
    var box = el('div', 'aend-zusatz'), setzen = function (stand, zu) {
      var b = stand === 'bewilligt' ? betragAusPruefung(id, e.bescheid) : null, r = Aenderung.mitBescheid(e, id, b ? { stand: stand, betrag: b } : { stand: stand }, zu);
      if (r === 'unklar') { box.textContent = ''; box.appendChild(janein(s('fWelcher', { datum: tagDe(e.merkNeu.tag) }), function () { setzen(stand, 'neu'); }, function () { setzen(stand, 'alt'); })); var k = box.querySelector('button'); if (k) k.focus(); return; }
      var ok = Antraege.aendern(function (d) { d.a[id] = r; }); Antraege.melde(s(ok ? 'gemerkt' : 'fehler')); fokus('ant-' + id);
    };
    box.appendChild(janein(s('fBew', { name: name(id) }), function () { setzen('bewilligt'); }, function () { setzen('abgelehnt'); })); return box;
  }
  function fokus(id) { var a = $(id), h = a && (a.querySelector('h3') || a); if (h) { h.tabIndex = -1; h.focus(); } }
  // Einmal und freiwillig: schon laufende Leistungen, die nicht über SoLo beantragt wurden
  function schonFrage() {
    var d = Antraege.daten(), a = ctx.angaben(); if (!d || !a || (d.x || {}).f) return null;
    var l = SCHON.filter(function (id) { return !d.a[id]; }); if (!l.length) return null;
    var f = deutsch(el('form', 'aend-schon')), de = deutsch(el('details', 'mehr aend-schon-d')), fs = el('div', 'aend-schon-l'); f.id = 'aendSchon'; f.noValidate = true; de.appendChild(el('summary', '', s('fSchon'))); fs.setAttribute('role', 'group'); fs.setAttribute('aria-label', s('fSchon')); fs.appendChild(el('p', 'small muted', s('fSchonT')));
    l.forEach(function (id) { var w = el('label', 'ant-wahl'), i = el('input'); i.type = 'checkbox'; i.value = id; i.checked = !!(a.bezug && a.bezug[BEZUG[id]]); w.appendChild(i); w.appendChild(document.createTextNode(' ' + name(id))); fs.appendChild(w); });
    var fertig = function (ids) {
      var ok = Antraege.aendern(function (x) { x.x = Object.assign({}, x.x, { f: 1 }); ids.forEach(function (id) { var m = merken(id, 'bewilligt'); if (m) x.a[id] = Aenderung.eintrag(x.a[id], m); }); });
      Antraege.melde(s(ok ? 'gemerkt' : 'fehler')); var h = $('antH'); if (h) { h.tabIndex = -1; h.focus(); }
    };
    var b = el('div', 'btns'), ok = el('button', 'btn klein', s('merken')); ok.type = 'submit'; b.appendChild(ok); b.appendChild(knopf('btn ghost klein aend-nichts', s('nichts'), function () { fertig([]); }));
    f.appendChild(fs); f.appendChild(b); f.addEventListener('submit', function (ev) { ev.preventDefault(); fertig([].filter.call(f.querySelectorAll('input'), function (i) { return i.checked; }).map(function (i) { return i.value; })); });
    de.appendChild(f); return de;
  }

  // ---------- Karte ----------
  function karte(id) {
    var r = sichtbar(); if (!r) return null;
    var b = deutsch(knopf('or-naechst aend-karte', null, function () { offenBrief = ''; eigen = ''; ctx.zeigen(); })), t = el('span', 'or-naechst-txt'), n = r.zeig.map(function (x) { return x.leistung; }).filter(function (x, i, l) { return l.indexOf(x) === i; }); b.id = id;
    t.appendChild(el('b', 'or-naechst-titel', !n.length ? s('karteF') : n.length === 1 ? s('karte1', { name: name(n[0]) }) : s('karteN', { n: n.length }))); t.appendChild(el('span', 'or-naechst-d', s('ansehen')));
    b.appendChild(t); b.appendChild(el('span', 'zeile-pfeil', '›')).setAttribute('aria-hidden', 'true'); return b;
  }
  function startKarte() {
    var v = $('v-start'), alt = $('aendStart'); if (alt) alt.remove(); if (!ctx || !v || v.hidden || ctx.startAus()) return;
    var k = karte('aendStart'), r = v.querySelector('.start-raster'); if (k) v.insertBefore(k, r || null);
  }
  function oben(box) { if (!ctx) return; var k = karte('aendAntraege'), f = schonFrage(); if (k) box.appendChild(k); if (f) box.appendChild(f); }

  // ---------- Seite „Das ändert sich für dich“ ----------
  function grundText(x) {
    var e = /^aend\.f\.(miete|heizkosten|vermoegen|unterhalt|einkommen|einkommenNetto)$/.test(x.key), w = function (y) { return y == null || y === '' ? 'keine Angabe' : e ? euro(y) : String(y); };
    if (x.key === 'aend.f.mietstufe') return 'Neue Mietenstufe für deinen Ort'; return s(x.key, { alt: w(x.alt), neu: w(x.neu) });
  }
  function zeitText(x) { return s(x.key, { jahr: x.jahr, bis: x.bis ? tagDe(x.bis) : '' }); }
  function eindeutig(l) { return l.filter(function (x, i) { return l.indexOf(x) === i; }); }
  // Was der Knopf tut und welche Sätze danebenstehen
  function plan(x) {
    var f = {}, nb = x.hinweise.indexOf('aend.h.nichtBerechenbar') >= 0, sicher = x.folge.some(function (y) { return /^melden/.test(y.tun) && !y.vielleicht; }); x.folge.forEach(function (y) { f[y.tun] = y; });
    var mel = f.melden || f.fragen, antrag = f.antrag || f.erhoehung || f.anpassen, weiter = x.hinweise.indexOf('aend.h.weiterAntrag') >= 0, p = { saetze: [] };
    p.status = nb ? s('nichtBer') : x.art !== 'gleich' ? s('aend.art.' + x.art) : sicher ? s('melden') : mel ? s('meldenV') : weiter ? zeitText(x.zeit.filter(function (y) { return /endet|abgelaufen/.test(y.key); })[0]) : s('kCheck');
    p.art = nb ? 'melden' : f.antrag || f.anpassen || (f.erhoehung && !sicher) ? 'antrag' : mel ? 'melden' : weiter ? 'antrag' : 'check';
    if (nb) { p.saetze = ['Melde die Änderung sofort. ' + s('brief')]; } // nie „Unverändert“, nie zusätzlich „Vielleicht …“ (Prüfer 25.12.2026)
    else {
      if (f.weg) p.saetze.push(s('aend.t.weg')); if (f.meldenWechsel) p.saetze.push(s('aend.t.meldenWechsel')); if (f.spaeter) p.saetze.push(s('aend.t.spaeter'));
      if (p.art === 'antrag') p.saetze.push(s((f.antrag || f.erhoehung || f.anpassen || { key: 'aend.h.weiterAntrag' }).key) + ' ' + s('antragDaten')); else if (p.art === 'melden') p.saetze.push(s(mel.key) + ' ' + s('brief'));
    }
    p.sicher = sicher; p.auch = p.art === 'antrag' && mel ? 'melden' : p.art === 'melden' && antrag && !nb ? 'antrag' : '';
    ['kind18', 'kind25', 'angabeFehlt', 'wegUnklar', 'umzug', 'alterPruefen'].forEach(function (h) { if (x.hinweise.indexOf('aend.h.' + h) >= 0) p.saetze.push(s('aend.h.' + h)); });
    return p;
  }
  function brief(x) {
    var ab = Antraege.absender(), an = Antraege.empfaenger(x.leistung), heute = tagDe(Antraege.heute());
    var z = eindeutig(x.aenderungen.map(function (y) {
      var g = /^aend\.f\.(miete|heizkosten|vermoegen|unterhalt|einkommen|einkommenNetto)$/.exec(y.key), W = { miete: 'Warmmiete', heizkosten: 'Heizkosten', vermoegen: 'Vermögen', unterhalt: 'Unterhalt für die Kinder', einkommen: 'Einkommen brutto im Monat (alle zusammen)', einkommenNetto: 'Ausgezahltes Einkommen im Monat (alle zusammen)' };
      if (g) return W[g[1]] + ': bisher ' + (y.alt == null || y.alt === '' ? '[Betrag]' : euro(y.alt)) + ', jetzt ' + (y.neu == null || y.neu === '' ? '[Betrag]' : euro(y.neu));
      if (/umzug$/.test(y.key)) return 'Ich bin umgezogen. Meine neue Anschrift steht oben.'; if (/kindAlter$/.test(y.key)) return 'Kinder im Haushalt: [Namen und Geburtsdaten]'; if (/kindDazu$/.test(y.key)) return 'Ein Kind ist dazugekommen: [Name und Geburtsdatum]'; if (/kindWeniger$/.test(y.key)) return 'Ein Kind lebt nicht mehr bei mir: [Name]';
      if (/partnerDazu$/.test(y.key)) return 'Eine erwachsene Person ist eingezogen: [Name]'; if (/partnerWeg$/.test(y.key)) return 'Eine erwachsene Person ist ausgezogen: [Name]'; if (/einkommenArt$/.test(y.key)) return 'Mein Einkommen hat sich geändert: [neues Einkommen]'; if (/mietstufe$/.test(y.key)) return '';
      return /gesundheit$|sonst$/.test(y.key) ? '[Was hat sich geändert?]' : s(y.key).replace(/:.*$/, '') + ': [Was hat sich geändert?]';
    }).concat(x.zeit.filter(function (y) { return /kind(18|25)$/.test(y.key); }).map(function (y) { return s(y.key) + ': [Name]'; })).filter(Boolean));
    if (!z.length) z = ['[Was hat sich geändert?]'];
    return (ab.zeilen && ab.zeilen.length ? ab.zeilen : ['[Name, Anschrift]']).concat(['', ''], an.length ? an : ['[Name und Anschrift der Stelle]'], ['', (ab.ort || '[Ort]') + ', ' + heute, '', 'Aktenzeichen: [falls bekannt]', '', 'Änderung mitteilen (' + name(x.leistung) + ')', '', 'Sehr geehrte Damen und Herren,', '', 'seit [Datum] hat sich bei mir Folgendes geändert:', ''],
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
    if (p.auch) { var au = el('p', 'small aend-auch', s(p.auch === 'melden' ? (p.sicher ? 'auchMelden' : 'auchMeldenV') : 'auchAntrag') + ' '); au.appendChild(knopf('linkbtn', s(p.auch === 'melden' ? 'auchBrief' : 'kAntrag'), p.auch === 'melden' ? melden : antrag)); a.appendChild(au); }
    var b = knopf('btn aend-knopf' + (p.art === 'antrag' ? ' primary' : ' ghost'), s(p.art === 'antrag' ? 'kAntrag' : p.art === 'melden' ? 'kMelden' : 'kCheck'), p.art === 'antrag' ? antrag : p.art === 'melden' ? melden : ctx.check);
    if (p.art === 'melden') b.setAttribute('aria-expanded', String(offenBrief === k)); a.appendChild(b); if (offenBrief === k) a.appendChild(briefBox(x)); return a;
  }
  function antwort(f, ja) { var r = ergebnis(); if (!r) return; merkeX(function (x) { x.q = Object.assign({}, x.q); x.q[f] = [r.sk[f], ja]; }); fokus('aendInhalt'); }
  function render() {
    startKarte(); var seite = $('ordnerAenderung'), box = $('aendInhalt'); if (!seite || !box) return; box.textContent = ''; if (seite.hidden || !ctx) return;
    nurDe(box); var in1 = deutsch(el('div', 'aend')), r = ergebnis(); box.appendChild(in1); $('aendH').textContent = s('h'); deutsch($('aendH'));
    if (!r || !(r.zeig.length || r.fragen.length)) { in1.appendChild(el('p', 'muted', s('leer'))); if (r) klein(in1, r); return; }
    var g = eindeutig([].concat.apply([], r.zeig.map(function (x) { return x.aenderungen.map(grundText); }))), z = eindeutig([].concat.apply([], r.zeig.map(function (x) { return x.zeit.map(zeitText); })));
    if (g.length || z.length) { var k = el('div', 'aend-grund'); if (g.length) k.appendChild(liste(s('grund'), g)); if (z.length) k.appendChild(liste(s('grundZeit'), z)); in1.appendChild(k); }
    if (r.fragen.indexOf('u') >= 0) in1.appendChild(janein(s('fUmzug'), function () { antwort('u', true); }, function () { antwort('u', false); }));
    if (r.fragen.indexOf('k') >= 0) in1.appendChild(janein(s('fKinder'), function () { antwort('k', true); }, function () { antwort('k', false); }));
    r.zeig.forEach(function (x) { in1.appendChild(eintragEl(x)); }); klein(in1, r);
    if (r.neu && r.zeig.length) in1.appendChild(knopf('btn ghost aend-weg', s('weg'), function () {
      var vorher = JSON.stringify((Antraege.daten().x || {}).w || []), ok = merkeX(function (x) { x.w = (x.w || []).concat(r.sigs.filter(function (y) { return (x.w || []).indexOf(y) < 0; })).slice(-60); });
      if (!ok) { in1.appendChild(el('p', 'msg', s('fehler'))).setAttribute('role', 'alert'); return; }
      ctx.zurueck(); Antraege.melde(s('wegOk'), function () { merkeX(function (x) { x.w = JSON.parse(vorher); }); });
    }));
  }
  function liste(titel, l) { var d = el('div'), u = el('ul'); d.appendChild(el('p', '', titel)); l.forEach(function (t) { u.appendChild(el('li', '', t)); }); d.appendChild(u); return d; }
  function klein(box, r) {
    if (r.ruhig.length) box.appendChild(el('p', 'small muted aend-ruhig', s('ruhig', { namen: namen(r.ruhig) }))); if (r.ohne.length) box.appendChild(el('p', 'small muted aend-ohne', s('ohne', { namen: namen(r.ohne) })));
    if (r.tag) box.appendChild(el('p', 'small muted', s('stand', { datum: tagDe(r.tag) })));
  }

  function init(c) {
    ctx = c; var v = $('v-start');
    if (v && window.MutationObserver) new MutationObserver(function () { startKarte(); }).observe(v, { attributes: true, attributeFilter: ['hidden'] }); // Rückkehr zur Startseite nach einer Änderung im Check
    render();
  }
  // Vorgangswechsel, Löschen, Sperre: offener Brief zu
  function zuruecksetzen() { offenBrief = ''; eigen = ''; letzte = { k: '', r: null }; render(); }
  return { init: init, render: render, oben: oben, zusatz: zusatz, beimSpeichern: beimSpeichern, zuruecksetzen: zuruecksetzen, brief: brief, plan: plan, TEXTE: T };
})();
