// Arbeitsplatz für Beratungsstellen am PC (Entwurf PCBeratung/PCAntraege, von David freigegeben 25.12.2026, 19:22 Uhr). Ab 1024 px.
// Nur mit gültiger Profi-Lizenz, im Beratungsmodus und nie in der Ansicht für Ratsuchende (ctx.an() = faelleAn in src/app.js). Sonst sind #apKopf und #apFlaeche leer
// und versteckt: Es steht nichts davon im DOM (Test [arbeitsplatz], test/test-arbeitsplatz.js).
// Hülle um das Vorhandene, keine zweite Logik:
//  - Kopf mit Fall, Haushalt, nächster Frist und Reitern. Ergebnis, Pflege, Briefe und Bescheide, Fristen sind die vorhandenen Seiten; der Reiter öffnet sie nur.
//  - „Angaben“: Zeilen aus Antragsfragen.zeilen() (dieselben Fragen-Tabellen, dieselbe Akte). Geändert wird immer über die Fragen-Seite selbst, eingebettet unter der Tabelle:
//    gleicher Entwurf bis „Weiter“, gleiche Bestätigungen und Sperren, nie still „nein“.
//  - „Anträge“: Stand aus „Meine Anträge“ (src/antraege.js), offene Fragen aus den Rechenteilen; ausgefüllt wird im Blatt (src/antragsweg-app.js).
//  - „Was möglich ist“ kommt aus dem Leistungs-Check. Angaben der Akte ändern den Check nicht; das steht dabei.
//  - Notiz zum Fall: lotse.fallnotiz je Vorgang (verschlüsselt, mit dem Fall gelöscht), geht nie in Antrag, Klientenblatt oder Weitergabe.
// Texte sind deutsch (lang="de"), wie die Fragen und Vordrucke: Hier arbeitet die Fachkraft. Stile .pc-…: src/pc.css, auch für die einfache PC-Ansicht gedacht.
/* global Antragsfragen */
/* exported Arbeitsplatz */
var Arbeitsplatz = (function () {
  'use strict';
  var ctx = null, tab = 'angaben', thema = '', eigenerOrdner = false, platz = null, platzFall = '', spaeter = {}, offenKey = '', notizFall = '', breit = null, planung = null, warSicht = '', kopfStand = '', kasten = null;
  var REITER = [['angaben', 'Angaben'], ['ergebnis', 'Ergebnis'], ['antraege', 'Anträge'], ['pflege', 'Pflege'], ['briefe', 'Briefe und Bescheide'], ['fristen', 'Fristen'], ['ordner', 'Ordner und Weitergabe']];
  var THEMEN = [['personen', 'Personen'], ['einkommen', 'Einkommen und Ausgaben'], ['wohnen', 'Wohnen'], ['vermoegen', 'Vermögen'], ['lagen', 'Gesundheit und besondere Lagen'], ['antrag', 'Zu den einzelnen Anträgen'], ['stand', 'Stimmt das noch?'], ['konto', 'Konto und Nummern']];
  // Seite einer Frage (src/fragen/*.js) → Thema. Nicht genannte Seiten stehen unter „Zu den einzelnen Anträgen“
  var ZU = {
    personen: 'haushalt person familie wgVerwandt wgHaushalt wbsHaushalt kizAndere kizPerson uvgFamilie uvgIch bafGeschwister bafKinder bafSorge bafEltern uvgGeschwister uvgAnderer egEltern egKinder sbWer pgWer',
    einkommen: 'arbeit brutto wgGeld wbsGeld wbsEinkommen kgFragen kizEinnahmen kizAusgaben gsRente gsArbeit gsFamilie gsAmt gsSonst gsGeld gsBeruf gsAbzug gsVersicherung bafEinnahmen bafEinkommen bafErklaerung babFahrt egVorher egNachher uvgAndererGeld uvgLeistungen butBezug',
    wohnen: 'wohnen miete heizung wgWohnung wgMiete wbsWohnung wbsNeu kizWohnen gsLageWohnen gsWohnung gsMiete bafWohnen babWohnen uvgWohnen',
    vermoegen: 'kizVermoegen gsKonten gsBesitz gsVermoegen bafVermoegen',
    lagen: 'kasse kizMehrbedarf gsLageGesundheit gsLageFrueher gsPerson wbsPerson wbsKreis sbGesundheit sbMerkzeichen sbAerzte sbStellen sbVertretung bafKasse egMutter egPerson'
  };
  var STUFE = { ja: ['wahrscheinlich', 'pc-gut'], vielleicht: ['möglich', 'pc-offen'], nein: ['eher nicht', 'pc-grau'] };
  function themaVon(z) { if (z.stand) return 'stand'; for (var k in ZU) if ((' ' + ZU[k] + ' ').indexOf(' ' + z.seite + ' ') >= 0) return k; return 'antrag'; }
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn, id) { var b = el('button', cls, text); b.type = 'button'; if (id) b.id = id; b.addEventListener('click', fn); return b; }
  function weit() { if (!breit && window.matchMedia) breit = window.matchMedia('(min-width: 1024px)'); return breit ? breit.matches : window.innerWidth >= 1024; }
  function mitModul(fn) { var a = window.AntragswegApp; if (!a) return; if (a.lader) a.laden(function (x) { if (x) fn(x); }); else fn(a); }
  function fokusAuf(e) { if (!e) return; try { e.focus({ preventScroll: true }); } catch (x) { e.focus(); } }
  // Pfeiltasten in Reitern, Themen und Tabellen; Pos1 und Ende springen an den Rand
  function pfeile(e, l, vor, nach) {
    var i = l.indexOf(document.activeElement), j = e.key === vor ? i - 1 : e.key === nach ? i + 1 : e.key === 'Home' ? 0 : e.key === 'End' ? l.length - 1 : -2; if (i < 0 || j === -2) return;
    e.preventDefault(); if (!l[j]) return; l.forEach(function (x) { if (x.hasAttribute('tabindex')) x.tabIndex = x === l[j] ? 0 : -1; }); l[j].focus();
  }

  // ---------- Hülle ----------
  // Welcher Reiter gehört zu dem, was gerade zu sehen ist? '' = kein Arbeitsplatz (Start, Einstellungen)
  function sicht() {
    var a = ctx.ansicht(); if (a === 'leistungen') return 'ergebnis'; if (/^pflege/.test(a)) return 'pflege'; if (a === 'briefe') return 'briefe'; if (a !== 'ordner') return '';
    var sub = ctx.unterseite(); if (sub === 'fristen') return 'fristen'; if (sub === 'antraege') return 'antragsliste'; return sub || eigenerOrdner ? 'ordner' : tab;
  }
  function an() { return !!ctx && ctx.an() && weit() && !!ctx.fall(); }
  function zu() { platz = null; platzFall = ''; offenKey = ''; var a = window.AntragswegApp; if (a && a.platzZu) a.platzZu(); }
  // Nur bei echter Änderung setzen: Auch gleiches Setzen meldet der Beobachter, das ergäbe eine Endlosschleife
  function klasse(n, ein) { var l = $('app').classList; if (l.contains(n) !== ein) l[ein ? 'add' : 'remove'](n); }
  function leeren() { ['apKopf', 'apFlaeche'].forEach(function (id) { var b = $(id); if (b && (b.firstChild || !b.hidden)) { b.textContent = ''; b.hidden = true; } }); klasse('ap-an', false); klasse('ap-flaeche', false); if (warSicht) zu(); warSicht = ''; kopfStand = ''; }
  // Nach jedem Wechsel (Ansicht, Unterseite, Blatt, Fall, Breite) einmal neu, gesammelt
  function planen() { if (planung) return; planung = setTimeout(function () { planung = null; zeichnen(); }, 0); }
  function zeichnen() {
    var app = $('app'); if (!ctx || !app || !$('apKopf')) return; var s = an() ? sicht() : ''; if (!s) { leeren(); return; }
    var f = ctx.fall(), flaeche = s === 'angaben' || s === 'antraege', b = $('apFlaeche'); if (platzFall && platzFall !== f.id) { zu(); thema = ''; spaeter = {}; }
    klasse('ap-an', true); klasse('ap-flaeche', flaeche); if (app.classList.contains('pm')) { platz = null; platzFall = ''; warSicht = 'blatt'; return; } // Blatt offen (Antrag, Mappe): Kopf und Fläche ruhen
    kopf(s, f); var neu = warSicht !== s + f.id; warSicht = s + f.id; if (!flaeche) { if (!b.hidden) { b.textContent = ''; b.hidden = true; zu(); } return; }
    if (!neu && platz && platz.meins()) return; // steht schon: angefangene Eingaben nicht überschreiben
    b.hidden = false; aufbauen(s, true);
  }
  function kopf(s, f) {
    var k = $('apKopf'), fokus = document.activeElement && k.contains(document.activeElement) ? document.activeElement.id : '', z = el('div', 'pc-kopfzeile'), h = ctx.haushalt(), fr = ctx.frist(), neu; neu = [s, f.id, f.name, h, fr].join('|'); if (neu === kopfStand && k.firstChild) return; kopfStand = neu; k.hidden = false; k.textContent = ''; k.lang = 'de'; k.dir = 'ltr';
    z.appendChild(knopf('pc-link', '← Alle Fälle', function () { ctx.gehe('start'); }, 'apZurueck')); z.appendChild(el('h2', 'pc-titel', 'Fall ' + f.name)); z.appendChild(el('p', 'pc-info', [h, fr ? 'nächste Frist ' + fr : 'keine Frist eingetragen'].filter(Boolean).join(' · ')));
    z.appendChild(knopf('pc-knopf', 'Mit Klient ansehen', function () { ctx.gehe('klient'); }, 'apKlient')); k.appendChild(z);
    var n = el('nav', 'pc-reiter'); n.setAttribute('aria-label', 'Bereiche des Falls');
    REITER.forEach(function (r) { var b = knopf('pc-reiter-k', r[1], function () { waehlen(r[0]); }, 'apR-' + r[0]); if (r[0] === s || (s === 'antragsliste' && r[0] === 'antraege')) b.setAttribute('aria-current', 'page'); n.appendChild(b); });
    n.addEventListener('keydown', function (e) { pfeile(e, [].slice.call(n.children), 'ArrowLeft', 'ArrowRight'); }); k.appendChild(n); if (fokus) fokusAuf($(fokus));
  }
  function waehlen(r) {
    zu(); warSicht = ''; if (r === 'angaben' || r === 'antraege') { tab = r; eigenerOrdner = false; ctx.gehe('flaeche'); } else { eigenerOrdner = r === 'ordner'; ctx.gehe(r); } planen();
  }

  // ---------- Fläche: Angaben oder Anträge ----------
  function gewaehlt(A) { var a = null; try { a = JSON.parse(ctx.lesen('lotse.akte') || 'null'); } catch (e) { a = null; } var l = ((a && a.fallAntraege) || []).concat(ctx.antraege().map(function (x) { return x.id; })); return l.filter(function (x, i) { return A.tabelleKann(x) && l.indexOf(x) === i; }); }
  function aufbauen(s, fokus) {
    var b = $('apFlaeche'), id = ctx.fall().id; b.lang = 'de'; b.dir = 'ltr'; b.textContent = ''; b.appendChild(el('p', 'pc-info', 'Wird geladen …'));
    mitModul(function (A) {
      var f = ctx.fall(); if (!an() || sicht() !== s || !f || f.id !== id || $('app').classList.contains('pm')) return;
      kasten = el('div', 'aw af'); platz = A.platz(kasten, gewaehlt(A), nachSeite); platzFall = id; if (!platz) return;
      if (s === 'angaben') angaben(fokus); else antraege(A, fokus);
    });
  }

  // ---------- Angaben ----------
  // Eine Fragen-Seite ist fertig („Weiter“) oder verschoben („Später“): Steht die Frage noch offen, war es „Später“
  function nachSeite() { if (tab !== 'angaben' || !platz) return; var k = offenKey; offenKey = ''; if (k && Antragsfragen.zeilen().some(function (z) { return z.key === k && z.offen; })) spaeter[k] = true; angaben(true); }
  // Offene Frage zuerst, darunter die Tabelle; ist nichts offen, steht die Tabelle oben
  function angaben(fokus) {
    var b = $('apFlaeche'), l = Antragsfragen.zeilen(), hh = Antragsfragen.haushaltOffen(), zahl = {}, da = { personen: true, konto: !hh }; b.textContent = ''; b.className = 'pc-spalten pc-drei';
    l.forEach(function (z) { var t = themaVon(z); da[t] = true; if (z.offen && !z.hinweis) zahl[t] = (zahl[t] || 0) + 1; }); if (hh) zahl.personen = 1; if (!da[thema]) thema = 'personen';
    b.appendChild(themen(da, zahl)); var m = el('div', 'pc-mitte'), h = el('h2', 'pc-h2', THEMEN.filter(function (t) { return t[0] === thema; })[0][1]), kz = el('div', 'pc-zeile'); h.tabIndex = -1; h.id = 'apH'; kz.appendChild(h); m.appendChild(kz);
    if (thema === 'personen' && !hh) kz.appendChild(knopf('pc-knopf', 'Personen ändern', function () { offenKey = ''; Antragsfragen.gehe('haushalt'); hin(); }, 'apPersonen'));
    var mein = l.filter(function (z) { return themaVon(z) === thema; }); var offen = !hh && thema !== 'konto' ? mein.filter(function (z) { return z.offen && !z.hinweis && !spaeter[z.key]; })[0] : null, tb = thema !== 'konto' && mein.length ? tabelle(mein) : null; if (tb && !offen) m.appendChild(tb);
    if (!platz.ids.length && !hh) { var p = el('div', 'pc-hinweis'); p.appendChild(el('p', '', 'Noch kein Antrag für diesen Fall gewählt. Danach stehen hier die passenden Fragen.')); p.appendChild(knopf('pc-knopf', 'Antrag wählen', function () { waehlen('antraege'); })); m.appendChild(p); }
    kasten.textContent = ''; m.appendChild(kasten); if (tb && offen) { m.appendChild(el('h3', 'pc-h3', 'Alles zu diesem Thema')); m.appendChild(tb); } b.appendChild(m); b.appendChild(moeglich());
    if (thema === 'konto') { platz.konto(); if (fokus) hin(); return; } if (hh) { Antragsfragen.gehe('haushalt'); if (fokus) hin(); return; }
    if (offen) { offenKey = offen.key; Antragsfragen.bearbeiten(offen.key); } else fertigZeile(zahl, da); if (fokus) fokusAuf(h);
  }
  function themen(da, zahl) {
    var links = el('nav', 'pc-links'); links.setAttribute('aria-label', 'Themen');
    THEMEN.forEach(function (t) {
      if (!da[t[0]]) return; var n = zahl[t[0]], konto = t[0] === 'konto', gut = konto ? platz.kontoDa() : !n, x = knopf('pc-thema', null, function () { thema = t[0]; offenKey = ''; angaben(true); }, 'apT-' + t[0]);
      x.appendChild(el('span', 'pc-thema-t', t[1])); x.appendChild(el('span', gut ? 'pc-gut' : 'pc-offen', konto ? (gut ? 'da' : 'offen') : n ? n + ' offen' : 'fertig')); if (t[0] === thema) x.setAttribute('aria-current', 'true'); links.appendChild(x);
    });
    links.addEventListener('keydown', function (e) { pfeile(e, [].slice.call(links.querySelectorAll('.pc-thema')), 'ArrowUp', 'ArrowDown'); }); links.appendChild(el('p', 'pc-klein', 'Einmal erfasst, gilt für alle Anträge dieses Falls.')); return links;
  }
  function hin() { var h = kasten.querySelector('h2'); if (!h) return; fokusAuf(h); try { kasten.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ohne Fenster */ } }
  function fertigZeile(zahl, da) {
    if (!platz.ids.length) return; var z = el('div', 'pc-zeile'), n = zahl[thema], w = THEMEN.filter(function (t) { return t[0] !== thema && da[t[0]] && zahl[t[0]]; })[0];
    z.appendChild(el('p', '', n ? 'Verschoben: ' + (n === 1 ? 'Eine Frage ist' : n + ' Fragen sind') + ' noch offen.' : 'Hier ist alles beantwortet.')); if (n) z.appendChild(knopf('pc-knopf', 'Jetzt beantworten', function () { spaeter = {}; angaben(true); }, 'apJetzt'));
    if (w) z.appendChild(knopf('pc-knopf pc-haupt', 'Weiter zu „' + w[1] + '“', function () { thema = w[0]; angaben(true); }, 'apWeiter')); else if (!n) z.appendChild(knopf('pc-knopf pc-haupt', 'Zu den Anträgen', function () { waehlen('antraege'); }, 'apWeiter')); kasten.appendChild(z);
  }
  function tafel(spalten) {
    var w = el('div', 'pc-tabelle-w'), t = el('table', 'pc-tabelle'), kh = el('thead'), tr = el('tr'), kb = el('tbody'); spalten.forEach(function (x) { var th = el('th', '', x); th.scope = 'col'; if (!x) th.setAttribute('aria-label', 'Aktion'); tr.appendChild(th); }); kh.appendChild(tr); t.appendChild(kh); t.appendChild(kb); w.appendChild(t);
    t.addEventListener('keydown', function (e) { pfeile(e, [].slice.call(kb.querySelectorAll('button')), 'ArrowUp', 'ArrowDown'); }); return { w: w, kb: kb };
  }
  function tabelle(l) {
    var t = tafel(['Person', 'Angabe', 'Antwort', '']), rang = {}, vorher = null, erster = true; l.forEach(function (z) { rang[z.wer] = z.ziel == null ? 999 : z.ziel < 0 ? 998 : z.ziel; });
    l.map(function (z, i) { return [z, i]; }).sort(function (x, y) { return rang[x[0].wer] - rang[y[0].wer] || x[1] - y[1]; }).forEach(function (x) {
      var z = x[0], tr = el('tr', z.offen ? 'pc-offen-z' : ''), th = el('th', z.wer === vorher ? 'pc-gleich' : '', z.wer), td = el('td'), tk = el('td', 'pc-rechtsb'), was = z.stand ? 'Angaben noch aktuell?' : z.frage; th.scope = 'row'; vorher = z.wer; tr.appendChild(th); tr.appendChild(el('td', '', was));
      if (z.offen) { td.appendChild(el('span', 'pc-offen', z.hinweis ? 'Hinweis' : z.wert ? z.wert + ' (bitte prüfen)' : 'noch offen')); if (z.grund) td.appendChild(el('span', 'pc-klein', z.grund)); } else td.textContent = z.wert || 'nicht ausgefüllt'; tr.appendChild(td);
      var kn = knopf('pc-link', z.offen ? 'Beantworten' : 'Ändern', function () { offenKey = z.offen ? z.key : ''; delete spaeter[z.key]; Antragsfragen.bearbeiten(z.key); hin(); }); kn.setAttribute('aria-label', (z.offen ? 'Beantworten: ' : 'Ändern: ') + z.wer + ', ' + was); kn.tabIndex = erster ? 0 : -1; erster = false; tk.appendChild(kn); tr.appendChild(tk); t.kb.appendChild(tr);
    });
    return t.w;
  }

  // ---------- Rechte Spalte ----------
  function moeglich() {
    var r = el('aside', 'pc-rechts'), e = ctx.ergebnis(), ul = el('ul', 'pc-liste'), nein = []; r.id = 'apMoeglich'; r.setAttribute('aria-label', 'Was möglich ist'); r.appendChild(el('h3', 'pc-h3', 'Was möglich ist'));
    if (!e) { r.appendChild(el('p', '', 'Für diesen Fall gibt es noch keinen Leistungs-Check.')); r.appendChild(knopf('pc-knopf', 'Leistungs-Check starten', function () { waehlen('ergebnis'); })); r.appendChild(notiz()); return r; }
    e.forEach(function (x) { if (!STUFE[x.stufe]) return; if (x.stufe === 'nein') { nein.push(x); return; } var li = el('li'), z = el('div', 'pc-zeile'); z.appendChild(el('b', '', x.name)); z.appendChild(el('span', STUFE[x.stufe][1], STUFE[x.stufe][0])); li.appendChild(z); if (/\d/.test(x.betrag)) li.appendChild(el('span', 'pc-klein', x.betrag)); ul.appendChild(li); });
    r.appendChild(ul.firstChild ? ul : el('p', '', 'Nach dem Check zurzeit nichts wahrscheinlich oder möglich.'));
    if (nein.length) { var d = el('details', 'pc-mehr'), u2 = el('ul', 'pc-liste'); d.appendChild(el('summary', '', 'Eher nicht: ' + nein.length)); nein.forEach(function (x) { u2.appendChild(el('li', '', x.name)); }); d.appendChild(u2); r.appendChild(d); }
    r.appendChild(el('p', 'pc-klein', 'Aus dem Leistungs-Check. Was du hier unter „Angaben“ änderst, ändert den Check nicht von selbst.')); r.appendChild(knopf('pc-link', 'Check und Einzelheiten öffnen', function () { waehlen('ergebnis'); })); r.appendChild(notiz()); return r;
  }
  // Kurze Notiz: bleibt auf dem Gerät, steht in keinem Antrag, keinem Blatt und keiner Weitergabe
  function notiz() {
    var w = el('div', 'pc-notiz'), l = el('label', '', 'Notiz zum Fall'), t = el('textarea'), h = el('p', 'pc-klein', 'Bleibt auf diesem Gerät. Steht nie im Antrag und wird nicht weitergegeben.'), m = el('p', 'pc-klein'); m.setAttribute('role', 'status');
    t.id = 'apNotiz'; l.htmlFor = t.id; h.id = 'apNotizT'; t.setAttribute('aria-describedby', h.id); t.rows = 4; t.maxLength = 2000; t.value = ctx.lesen('lotse.fallnotiz') || ''; notizFall = ctx.fall().id;
    t.addEventListener('input', function () { var j = ctx.fall(); if (!ctx.an() || !j || j.id !== notizFall) return; m.textContent = ctx.schreiben('lotse.fallnotiz', t.value.trim() ? t.value : null) === false ? 'Die Notiz ließ sich nicht speichern.' : ''; });
    [l, t, h, m].forEach(function (x) { w.appendChild(x); }); return w;
  }

  // ---------- Anträge ----------
  function doppelt(id, hier) { return (id === 'hlu' && hier.indexOf('gsa') >= 0) || (id === 'bab' && hier.indexOf('bafoeg') >= 0); } // derselbe Antrag
  function antraege(A, fokus) {
    var b = $('apFlaeche'), m = el('div', 'pc-mitte'), h = el('h2', 'pc-h2', 'Anträge für diesen Fall'), status = {}, hier = platz.ids.slice(), hh = Antragsfragen.haushaltOffen(), t = tafel(['Antrag', 'Stand', 'Was noch fehlt', '']); b.textContent = ''; b.className = 'pc-spalten pc-zwei'; h.tabIndex = -1; h.id = 'apH'; m.appendChild(h);
    ctx.antraege().forEach(function (x) { status[x.id] = x.text; if (hier.indexOf(x.id) < 0) hier.push(x.id); }); hier = hier.filter(function (x) { return !doppelt(x, hier); });
    var zeile = function (id, stand, cls, fehlt, text, haupt, fn) { var tr = el('tr'), th = el('th', '', ctx.name(id)), td = el('td'), k = el('td', 'pc-rechtsb'), kn = knopf('pc-knopf' + (haupt ? ' pc-haupt' : ''), text, fn, 'apA-' + id); th.scope = 'row'; kn.setAttribute('aria-label', text + ': ' + ctx.name(id)); td.appendChild(el('span', cls, stand)); k.appendChild(kn); [th, td, el('td', '', fehlt), k].forEach(function (x) { tr.appendChild(x); }); t.kb.appendChild(tr); };
    hier.forEach(function (id) {
      var st = status[id] || (id === 'gsa' && status.hlu) || (id === 'bafoeg' && status.bab) || ''; if (!A.kann(id)) { zeile(id, st, 'pc-grau', 'Kein automatisches Ausfüllen', 'Ansehen', false, function () { ctx.gehe('antragsliste'); }); return; }
      if (!A.tabelleKann(id)) { zeile(id, st || 'eigener Ablauf', 'pc-grau', 'Die Fragen stehen im Antrag selbst', 'Ausfüllen', false, function () { A.oeffnen(id); }); return; }
      var s = hh ? { offen: 1, ende: '' } : Antragsfragen.antragStand(platz.tabelle(id)), n = hh ? 'Personen noch offen' : s.offen === 1 ? '1 Frage offen' : s.offen + ' Fragen offen';
      if (s.ende) zeile(id, 'passt zurzeit nicht', 'pc-grau', s.ende, 'Ansehen', false, function () { A.oeffnen(id); });
      else if (s.offen) zeile(id, (st ? st + ', ' : '') + n, 'pc-offen', 'Fragen unter „Angaben“', 'Beantworten', false, function () { waehlen('angaben'); });
      else zeile(id, (st ? st + ', ' : '') + 'Angaben vollständig', 'pc-gut', 'Prüfen, ausfüllen, unterschreiben', 'Prüfen und ausfüllen', true, function () { A.oeffnen(id); });
    });
    m.appendChild(t.kb.firstChild ? t.w : el('p', '', 'Noch kein Antrag für diesen Fall gewählt.')); var auch = (ctx.ergebnis() || []).filter(function (x) { return (x.stufe === 'ja' || x.stufe === 'vielleicht') && A.kann(x.id) && hier.indexOf(x.id) < 0 && !doppelt(x.id, hier); });
    var aufnehmen = function (id) { platz.akte.fallAntraege = (platz.akte.fallAntraege || []).filter(function (x) { return x !== id; }).concat(id); platz.speichern(); aufbauen('antraege', true); };
    if (auch.length) {
      m.appendChild(el('h3', 'pc-h3', 'Nach dem Check auch möglich')); var u = el('ul', 'pc-liste');
      auch.forEach(function (x) { var li = el('li', 'pc-zeile'), kann = A.tabelleKann(x.id), kn = knopf('pc-knopf', kann ? 'Aufnehmen' : 'Ausfüllen', function () { if (kann) aufnehmen(x.id); else A.oeffnen(x.id); }, 'apN-' + x.id); kn.setAttribute('aria-label', kn.textContent + ': ' + x.name); li.appendChild(el('b', '', x.name)); li.appendChild(el('span', STUFE[x.stufe][1], STUFE[x.stufe][0])); li.appendChild(kn); u.appendChild(li); }); m.appendChild(u);
    }
    var rest = A.alle().filter(function (id) { return A.tabelleKann(id) && hier.indexOf(id) < 0 && !auch.some(function (x) { return x.id === id; }); });
    if (rest.length) { var f = el('div', 'pc-zeile pc-wahl'), lb = el('label', '', 'Anderen Antrag wählen'), se = el('select'); se.id = 'apAnderer'; lb.htmlFor = se.id; se.appendChild(new Option('Bitte wählen', '')); rest.forEach(function (id) { se.appendChild(new Option(ctx.name(id), id)); }); f.appendChild(lb); f.appendChild(se); f.appendChild(knopf('pc-knopf', 'Aufnehmen', function () { if (se.value) aufnehmen(se.value); else se.focus(); }, 'apAndererOk')); m.appendChild(f); }
    var nur = function (x) { return hier.indexOf(x.id) >= 0; }, un = ctx.unterlagen().filter(nur), sch = ctx.schritte().filter(nur), sp = el('div', 'pc-halb');
    if (un.length) { var d1 = el('section'); d1.appendChild(el('h3', 'pc-h3', 'Unterlagen, die noch fehlen')); un.forEach(function (x) { d1.appendChild(el('p', 'pc-fett', x.name)); var ul = el('ul'); x.items.forEach(function (i) { ul.appendChild(el('li', '', i)); }); d1.appendChild(ul); }); sp.appendChild(d1); }
    if (sch.length) { var d2 = el('section'), ol = el('ol'); d2.appendChild(el('h3', 'pc-h3', 'Nächste Schritte')); sch.forEach(function (x) { ol.appendChild(el('li', '', x.text)); }); d2.appendChild(ol); sp.appendChild(d2); }
    if (sp.firstChild) m.appendChild(sp); b.appendChild(m); var r = moeglich(), rw = el('div'); rw.id = 'apRechenweg'; rw.hidden = true; r.insertBefore(rw, r.children[1]); b.appendChild(r); // Platz für Rechenweg und „Was wäre, wenn“ (Zweig claude/rechenweg): leer und versteckt, bis er fertig ist
    if (fokus) fokusAuf(h);
  }

  function init(c) {
    ctx = c; var app = $('app'), o = $('v-ordner'); if (!app || !window.MutationObserver) return; var M = window.MutationObserver;
    new M(planen).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); new M(planen).observe(app, { attributes: true, attributeFilter: ['data-ansicht', 'class'] }); if (o) new M(planen).observe(o, { attributes: true, subtree: true, attributeFilter: ['hidden'] });
    weit(); if (breit && breit.addEventListener) breit.addEventListener('change', planen); planen();
  }
  // Fall gewechselt, gelöscht oder gesperrt, Ansicht für Ratsuchende, Beratungsmodus aus: sofort leer, danach neu
  function neu() { if (!ctx) return; tab = 'angaben'; thema = ''; spaeter = {}; eigenerOrdner = false; leeren(); planen(); }
  return { init: init, zeichnen: planen, neu: neu, THEMEN: THEMEN, ZU: ZU, themaVon: themaVon };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Arbeitsplatz;
