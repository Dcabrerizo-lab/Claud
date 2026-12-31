// PC-Ansicht für Ratsuchende ab 1024 px (Entwurf PCStart, PCCheck, PCErgebnis, von David freigegeben 25.12.2026, 19:44 Uhr). Darunter und am Handy bleibt alles, wie es ist.
// Setzt html.pc-rs, solange nicht der Beratungsmodus läuft (html.ber-an); auch in der Ansicht für Ratsuchende. Zeigt nichts für Berater: keinen Rechenweg, kein „Was wäre, wenn“,
// keine Fallliste, keine Zeit, keine Statistik (Test [pc-rs], test/test-pc-ansicht.js).
// Nur Aufbau, keine zweite Logik: Knöpfe lösen die vorhandenen Knöpfe aus, Karten und Fragen bleiben dieselben.
//  - Start (#pcStart): Check groß, drei Wege, rechts „Hier geht es weiter“ (Frist zuerst, dann angefangene Anträge, dann der Check); ohne Inhalt: So funktioniert SoLo.
//  - Check (#pcSchritte): Abschnitte aus Schritte.bereiche() mit erledigt, „Du bist hier“ und „ändern“.
//  - Dieselbe Aufteilung des Ergebnisses im Arbeitsplatz der Beratungsstelle (Reiter „Ergebnis“, nur dort mit „Fehlt noch“ und „Alle Fragen des Checks öffnen“).
//  - Ergebnis (#pcErg): Liste links, rechts die gewählte Karte. Karten außerhalb der Liste (Wege, Hinweise, „passt nicht“) bleiben sichtbar.
// Stile: src/pc.css. Texte: src/lang/pc/<Sprache>.json („pc.*“), sonst vorhandene Schlüssel.
/* exported PcAnsicht */
var PcAnsicht = (function () {
  'use strict';
  var ctx = null, breit = null, planung = null, gewaehlt = '', auf = {}, letzter = { start: '', schritte: '', erg: '', seiten: '' }, alleFragen = false, kannFragen = false, selbstAuf = '', vorher = '', fall = '', zahlen = { stand: '', n: {} };
  function $(id) { return document.getElementById(id); }
  function t(k, p) { return ctx.t(k, p); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn, id) { var b = el('button', cls, text); b.type = 'button'; if (id) b.id = id; b.addEventListener('click', fn); return b; }
  function weit() { if (!breit && window.matchMedia) breit = window.matchMedia('(min-width: 1024px)'); return !!breit && breit.matches; } // ohne matchMedia: einfache Ansicht
  function klasse(e, n, ein) { if (e.classList.contains(n) !== !!ein) e.classList[ein ? 'add' : 'remove'](n); } // nur bei echter Änderung (Beobachter)
  function an() { return !!ctx && weit() && !document.documentElement.classList.contains('ber-an'); }
  function leeren(id, was) { var b = $(id); letzter[was] = ''; if (b && (b.firstChild || !b.hidden)) { b.textContent = ''; b.hidden = true; } }
  function planen() { if (!planung) planung = setTimeout(function () { planung = null; zeichnen(); }, 0); }
  function zeichnen() {
    if (!ctx || !$('pcStart')) return; var ein = an(), a = ctx.ansicht(), app = $('app'), b = false; if (a !== 'leistungen' || fall !== ctx.vorgang()) { if (fall !== ctx.vorgang()) { vorher = ''; gewaehlt = ''; auf = {}; } alleFragen = false; fall = ctx.vorgang(); } klasse(document.documentElement, 'pc-rs', ein);
    if (ein && a === 'start') start(); else leeren('pcStart', 'start');
    seitenliste(app, a);
    // Neuer Fall ohne Ergebnis: Der Fragebogen ist offen und bleibt es, bis die Fachkraft zum Ergebnis geht. Sonst verschwand er nach der ersten Angabe (28.12.2026, Test [ap-check-offen])
    if (a === 'leistungen' && weit() && ctx.berater() && app.classList.contains('ap-an') && window.Schritte && window.Schritte.weg() === 'alles' && !ctx.ergebnis().length) alleFragen = true;
    b = beraterErg(app, a); var zs = !b && zweisprachig(app, a); kannFragen = b || zs; klasse(app, 'pc-fragen', (b || zs) && alleFragen); klasse(app, 'pc-zs-erg', zs && !alleFragen);
    if (ein && a === 'leistungen' && app.classList.contains('sf-frage')) schritte(); else if ((b || zs) && alleFragen) zurueckLeiste(); else if (zs) fragenLeiste(); else leeren('pcSchritte', 'schritte');
    if ((ein && a === 'leistungen' && app.classList.contains('sf-erg')) || (b && !alleFragen)) ergebnis(b); else { leeren('pcErg', 'erg'); frei(); }
  }
  // Links die Geschwister der offenen Unterseite (Einstellungen, Mein Ordner, Briefe, Pflege): dieselben Knöpfe wie auf der Übersicht, rechts eine Sache. Auf der Übersicht selbst steht nichts doppelt
  function zeilenAus(sel, aktiv) { return [].filter.call(document.querySelectorAll(sel), function (b) { return !b.disabled && !(b.closest('li') && b.closest('li').hidden); }).map(function (b) { var x = b.querySelector('b'), k = b.getAttribute('data-seite') || b.id; return { id: k, titel: (x || b).textContent.trim(), an: k === aktiv, fn: function () { b.click(); } }; }); }
  function geschwister(a) {
    var u = ctx.unterseite(a); if (a === 'pflege') return { h: t('home.pflege'), l: [{ id: 'pg', titel: t('pu.hilfe'), fn: function () { ctx.puGehe('pg'); } }, { id: 'pa', titel: t('pu.schaetzen'), an: true }] }; if (!u) return null;
    if (a === 'einst') return { h: t('nav.einst'), l: zeilenAus('#einstListe .zeile[data-seite]', u) };
    if (a === 'ordner') return ctx.berater() ? null : { h: t('nav.ordner'), l: zeilenAus('#ordnerKarten .zeile', u === 'fristen' ? 'or-fristliste' : 'or-' + u) };
    if (a === 'briefe') return { h: t('briefe.h'), l: zeilenAus('#briefKacheln .zeile', u === 'an' || u === 'af' ? 'brief-ab' : 'brief-' + u) };
    if (a === 'pflegestart') return { h: t('home.pflege'), l: [{ id: 'pg', titel: t('pu.hilfe'), an: true }, { id: 'pa', titel: t('pu.schaetzen'), fn: function () { ctx.puGehe('pa'); } }] };
    return null;
  }
  function seitenliste(app, a) {
    var g = weit() && !app.classList.contains('pm') ? geschwister(a) : null; if (g && g.l.length < 2) g = null; klasse(app, 'pc-mit-liste', !!g); if (!g) { leeren('pcSeiten', 'seiten'); return; }
    var b = neu('pcSeiten', 'seiten', [a, g.h, g.l]); if (!b) return; b.setAttribute('aria-label', g.h); b.appendChild(el('h3', 'pc-h3', g.h)); var ul = el('ul', 'pc-hilfen');
    g.l.forEach(function (x) { var li = el('li'), k = knopf('pc-hilfe', x.titel, function () { if (!x.an && x.fn) { x.fn(); planen(); } }, 'pcL-' + x.id); if (x.an) k.setAttribute('aria-current', 'page'); li.appendChild(k); ul.appendChild(li); }); b.appendChild(ul);
  }
  // Reiter „Ergebnis“ im Arbeitsplatz der Beratungsstelle: dieselbe Aufteilung (Liste, eine Karte). Der ganze Fragebogen kommt nur auf Wunsch dazu: Die Angaben stehen im Reiter „Angaben“.
  // Nicht in der zweisprachigen Ansicht (dort stehen beide Sprachen nebeneinander) und nicht, solange der Check Schritt für Schritt läuft.
  function beraterErg(app, a) {
    if (a !== 'leistungen' || !weit() || !ctx.berater() || !app.classList.contains('ap-an') || app.classList.contains('pm') || document.querySelector('#cards .zs-rechts')) return false;
    var w = window.Schritte ? window.Schritte.weg() : ''; return (w === 'alles' || (w === 'schritt' && app.classList.contains('sf-erg'))) && ctx.ergebnis().some(function (x) { return !!karte(x.id); });
  }
  // Zweisprachig: beide Sprachen über die ganze Breite, der Fragebogen kommt nur auf Wunsch dazu. Sonst stand das Ergebnis erst weit unten (Prüfung 26.12.2026)
  function zweisprachig(app, a) { return a === 'leistungen' && weit() && ctx.berater() && app.classList.contains('ap-an') && !app.classList.contains('pm') && !!document.querySelector('#cards .zs-rechts') && !!window.Schritte && (window.Schritte.weg() === 'alles' || app.classList.contains('sf-erg')); }
  function fragenLeiste() { var b = neu('pcSchritte', 'schritte', 'fragen'); if (!b) return; b.lang = 'de'; b.dir = 'ltr'; b.appendChild(knopf('pc-link', 'Alle Fragen des Checks öffnen', function () { if (window.Schritte.weg() === 'schritt') { window.Schritte.uebersicht(); return; } fragenAuf(true); if ($('pcFragenZu')) $('pcFragenZu').focus(); }, 'pcFragen')); }
  function fragenAuf(ein) { if (ein && !alleFragen) vorher = gewaehlt; if (!ein && !gewaehlt) gewaehlt = vorher; alleFragen = ein; if (!ein) letzter.schritte = ''; zeichnen(); } // danach wieder dieselbe Karte
  function zurueckLeiste() {
    var b = neu('pcSchritte', 'schritte', 'zurueck'); if (!b) return; b.lang = 'de'; b.dir = 'ltr'; b.appendChild(knopf('pc-knopf', '← Zurück zum Ergebnis', function () { fragenAuf(false); var z = $('pcAngaben') || $('pcFragen'); if (z) z.focus(); }, 'pcFragenZu'));
  }
  // Was für den nächsten Schritt fehlt, steht mit Knopf im Kasten über den Karten (#naechst, Ü3 26.12.2026). Links nur Fragen, die allein eine Karte braucht
  // (Unterhalt beim Unterhaltsvorschuss): Sie stehen nicht im „Nächsten Schritt“, die Fachkraft soll sie aber sehen (Prüfung 26.12.2026)
  function fehlend() { return document.querySelector('#c-uvg [data-felder~="unterhalt"]') ? { id: 'uvg', felder: ['unterhalt'] } : null; }
  function springe(id, felder) {
    if (window.Schritte.weg() === 'alles') { fragenAuf(true); setTimeout(function () { var f = document.activeElement; if (f && f.closest && f.closest('#form')) f.addEventListener('change', function () { setTimeout(function () { if (alleFragen) { gewaehlt = id; fragenAuf(false); } }, 0); }, { once: true }); }, 0); }
    ctx.angeben(id, felder);
  }
  // Nur neu bauen, wenn sich der Inhalt ändert: Fokus und Vorlesen bleiben ungestört
  function neu(id, was, stand) { var b = $(id), s = JSON.stringify([ctx.lang(), stand]); if (letzter[was] === s && b.firstChild) return null; letzter[was] = s; var f = document.activeElement && b.contains(document.activeElement) ? document.activeElement.id : ''; b.textContent = ''; b.hidden = false; if (f) setTimeout(function () { if ($(f)) $(f).focus({ preventScroll: true }); }, 0); return b; }

  // ---------- Start ----------
  var WEGE = [['dwAntrag', 'dw.antrag', 'dw.antrag.t', 'antrag'], ['goBriefe', 'dw.brief', 'dw.brief.t', 'brief'], ['goPflege', 'dw.pflege', 'dw.pflege.t', 'pflege'], ['goStelle', 'bb.kachel', 'bb.kachel.t', 'stelle']];
  function start() {
    var w = ctx.weiter(), b; zaehlen(w); w.forEach(function (x) { if (x.art === 'antrag' && zahlen.n[x.id] > 0) x.text = t('pc.antrag.offen', { n: zahlen.n[x.id] }); }); b = neu('pcStart', 'start', [w, !!($('goStelle') && $('goStelle').hidden),!!($('startWeiter') && !$('startWeiter').hidden)]); if (!b) return; var m = el('div', 'pc-start-m'), h = el('h2', 'pc-h1', t('pc.h1')), z = el('div', 'pc-zeile pc-los'), l = el('ul', 'pc-wege'), r = el('aside', 'pc-seite');
    m.appendChild(h); m.appendChild(el('p', 'pc-gross', t('pc.t'))); z.appendChild(knopf('pc-knopf pc-haupt pc-riesig', t('dw.check.los'), function () { $('goLeistungen').click(); }, 'pcLos')); m.appendChild(z);
    if ($('startWeiter') && !$('startWeiter').hidden) m.appendChild(knopf('pc-link pc-letzte', t('home.weiter'), function () { $('startWeiter').click(); }, 'pc-startWeiter')); // nach dem Öffnen beginnt SoLo leer (Test [frischer-start])
    m.appendChild(el('h3', 'pc-h3', t('pc.direkt')));
    WEGE.forEach(function (x) { var q = $(x[0]), li, k, s; if (!q || q.hidden) return; li = el('li'); k = knopf('pc-weg', null, function () { q.click(); }, 'pc-' + x[0]); s = q.querySelector('.sk-sym svg'); if (s) { var sy = el('span', 'pc-weg-s pc-weg-' + x[3]); sy.setAttribute('aria-hidden', 'true'); sy.appendChild(s.cloneNode(true)); k.appendChild(sy); } var tx = el('span', 'pc-weg-t'); tx.appendChild(el('b', '', t(x[1]))); tx.appendChild(el('span', 'pc-info', t(x[2]))); k.appendChild(tx); var pf = el('span', 'pc-pfeil', '→'); pf.setAttribute('aria-hidden', 'true'); k.appendChild(pf); li.appendChild(k); l.appendChild(li); });
    m.appendChild(l); m.appendChild(knopf('pc-link pc-sicher', t('home.sicher'), function () { $('startSicher').click(); }, 'pc-startSicher')); r.setAttribute('aria-labelledby', 'pcWeiterH'); r.innerHTML = '<svg class="pc-logo" viewBox="' + (($('logoVoll') || r).getAttribute('viewBox') || '0 0 1 1') + '" aria-hidden="true" focusable="false"><use href="#logoVoll"/></svg>'; var rh = el('h3', 'pc-h3', t(w.length ? 'pc.weiter' : 'pc.so.h')); rh.id = 'pcWeiterH'; r.appendChild(rh);
    if (w.length) { var ul = el('ul', 'pc-liste'); w.forEach(function (x, i) { var li2 = el('li'); li2.appendChild(el('b', '', x.titel)); if (x.text) li2.appendChild(el('p', x.art === 'frist' ? 'pc-offen' : 'pc-info', x.text)); li2.appendChild(knopf('pc-link', x.knopf, function () { ctx.gehe(x.art, x.id); }, 'pcW-' + i)); ul.appendChild(li2); }); r.appendChild(ul); }
    else { var ol = el('ol', 'pc-so'); ['pc.so.1', 'pc.so.2', 'pc.so.3'].forEach(function (k) { ol.appendChild(el('li', '', t(k))); }); r.appendChild(ol); }
    b.appendChild(m); b.appendChild(r);
  }

  // Offene Fragen angefangener Anträge zählt der Antragsweg selbst (nur lesen); er wird dafür erst nach dem Zeichnen geladen. Zahl nur für genau diesen Stand der Angaben
  function zaehlen(w) {
    var ids = w.filter(function (x) { return x.art === 'antrag'; }).map(function (x) { return x.id; }), s = ids.length ? [ctx.vorgang(), ids.join(), ctx.stand()].join('|') : '', A = window.AntragswegApp; if (s === zahlen.stand) return; zahlen = { stand: s, n: {} }; if (!s || !A) return;
    var los = function (x) { if (!x || !x.offeneFragen || zahlen.stand !== s || ctx.ansicht() !== 'start') return; zahlen.n = x.offeneFragen(ids); planen(); };
    setTimeout(function () { if (zahlen.stand !== s) return; if (A.lader) A.laden(los); else los(A); }, 300);
  }

  // ---------- Check: Schritte links ----------
  function schritte() {
    var l = window.Schritte && window.Schritte.bereiche ? window.Schritte.bereiche() : []; if (!l.length) { leeren('pcSchritte', 'schritte'); return; }
    var b = neu('pcSchritte', 'schritte', l); if (!b) return; window.Rahmen.schritte(b, l.map(function (x) { return { id: x.b, titel: x.titel, text: x.text, stand: x.stand, fn: x.stand === 'fertig' ? function () { window.Schritte.aendern(x.ziel); } : null }; }), { h: t('pc.check'), jetzt: t('pc.jetzt'), aendern: t('sf.aendern'), id: 'pcS-' });
  }

  // ---------- Ergebnis: Liste links, Karte rechts ----------
  function karte(id) { return $('c-' + id); }
  function frei() { klasse($('app'), 'pc-liste-an', false); if (gewaehlt) vorher = gewaehlt; gewaehlt = ''; // Rückkehr zeigt wieder dieselbe Karte
 [].forEach.call(document.querySelectorAll('.pc-aus'), function (e) { e.classList.remove('pc-aus'); }); [].forEach.call(document.querySelectorAll('#cards details[data-pc]'), function (g) { g.removeAttribute('data-pc'); g.open = false; }); }
  function ergebnis(ber) {
    var l = ctx.ergebnis().filter(function (x) { return !!karte(x.id); }); if (!l.length) { leeren('pcErg', 'erg'); frei(); return; } if (!l.some(function (x) { return x.id === gewaehlt; })) gewaehlt = l.some(function (x) { return x.id === vorher; }) ? vorher : l[0].id; klasse($('app'), 'pc-liste-an', true); anwenden(l);
    var o = ber ? fehlend() : null, vl = ber && ctx.vorlaeufig ? ctx.vorlaeufig() : [], wgS = ber && ctx.wgGenau ? ctx.wgGenau(null) : null, b = neu('pcErg', 'erg', [l, gewaehlt, !!ber, o, vl, wgS, $('cards').textContent.length]); if (!b) return; b.setAttribute('aria-label', t('pc.liste'));
    // Gruppen wie am Handy: „Wahrscheinlich“ offen, „Möglich“ zum Aufklappen (offen, wenn dort die gewählte Hilfe steht oder nichts wahrscheinlich ist). „Schon vorhanden“ bleibt rechts zugeklappt
    ['ja', 'vielleicht'].forEach(function (s) {
      var a = l.filter(function (x) { return x.stufe === s; }), ul = el('ul', 'pc-hilfen'), titel, d; if (!a.length) return; titel = a[0].stufeText + ' (' + a.length + ')'; ul.setAttribute('aria-label', titel);
      if (s === 'ja') { b.appendChild(el('h3', 'pc-gr', titel)); b.appendChild(ul); }
      else { // Oben genannte Hilfen stehen wie am Handy sichtbar über der zugeklappten Liste
        var vorn = a.filter(function (x) { return !!karte(x.id).closest('#gr-genannt'); }), v = el('ul', 'pc-hilfen'); if (vorn.length) { a = a.filter(function (x) { return vorn.indexOf(x) < 0; }); v.setAttribute('aria-label', titel); b.appendChild(el('h3', 'pc-gr', titel)); b.appendChild(v); vorn.forEach(function (x) { zeile(x, v); }); titel = t('f.pickWeitere', { n: a.length }); ul.setAttribute('aria-label', titel); if (!a.length) return; }
        d = el('details', 'pc-grd'); d.id = 'pcG-' + s; d.appendChild(el('summary', 'pc-gr', titel)); d.appendChild(ul); d.open = !!auf[s] || (auf[s] == null && $('gr-' + s) && $('gr-' + s).hasAttribute('data-std')) || a.some(function (x) { return x.id === gewaehlt; }); d.querySelector('summary').addEventListener('click', function () { auf[s] = !d.open; }); b.appendChild(d); }
      a.forEach(function (x) { zeile(x, ul); });
    });
    function zeile(x, ul) { var li = el('li'), k = knopf('pc-hilfe', null, function () { waehlen(x.id, true); }, 'pcE-' + x.id), n = el('span', 'pc-hilfe-t'); if (x.id === gewaehlt) k.setAttribute('aria-current', 'true'); n.appendChild(el('b', '', x.name)); k.appendChild(n); var hb = karte(x.id).querySelector('.head2'), hf = hb && hb.classList.contains('h2-fest') ? hb.textContent.trim() : '', wo = karte(x.id).querySelector('.weg-oder-z'), bz = hb && hb.querySelector('.h2-b'), bt = bz ? bz.textContent.trim() : ''; if (wo) n.appendChild(el('span', '', wo.textContent)); if (hf) n.appendChild(el('span', 'pc-offen', hf)); if (bt) k.appendChild(el('span', 'pc-hilfe-b', bt)); // Betrag wie auf der Karte
      li.appendChild(k); ul.appendChild(li); }
    b.onkeydown = function (e) { var k = [].slice.call(b.querySelectorAll('.pc-hilfe')).filter(function (x) { return !x.closest('details:not([open])'); }), i = k.indexOf(document.activeElement), j = e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowUp' ? i - 1 : -1; if (i < 0 || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return; e.preventDefault(); if (k[j]) k[j].focus(); };
    if (ber) { // Fachkraft: Texte deutsch wie im übrigen Arbeitsplatz
      if (o) { var fp = el('div', 'pc-fehlt'); fp.id = 'pcFehlt'; fp.appendChild(el('b', '', 'Fehlt noch:')); fp.lang = 'de'; o.felder.forEach(function (f) { var fk = knopf('pc-link', t('erg.f.' + f), function () { springe(o.id, [f]); }, 'pcF-' + f); fk.lang = ctx.lang().replace(/-e$/, ''); fp.appendChild(fk); }); b.appendChild(fp); }
      if (vl.length) { // Vermögen offen: vorläufige Beträge, deutlich getrennt von den Karten
        var vk = el('div', 'pc-vorl'), vu = el('ul'), hat = function (id) { return vl.some(function (x) { return x.id === id; }); }; vk.id = 'pcVorl'; vk.lang = 'de'; vk.appendChild(el('b', '', 'Vorläufig, Vermögen noch offen')); vl.forEach(function (x) { vu.appendChild(el('li', '', x.name + ' (' + x.stufe.toLowerCase() + '): ' + String(x.betrag).replace(/^Grob geschätzt: /, '').replace(/\.$/, ''))); }); vk.appendChild(vu);
        vk.appendChild(el('p', 'pc-klein', 'Grob geschätzt, ohne anrechenbares Vermögen. Mit Vermögen über dem jeweiligen Freibetrag ist es weniger oder nichts.' + (hat('ggeld') && (hat('wohngeld') || hat('kiz')) ? ' Grundsicherungsgeld gibt es nicht zusammen mit Wohngeld oder Kinderzuschlag.' : (hat('gsa') || hat('hlu')) && hat('wohngeld') ? ' ' + ['gsa', 'hlu'].filter(hat).map(function (id) { return vl.filter(function (x) { return x.id === id; })[0].name; }).join(' und ') + ' gibt es für dieselbe Person nicht zusammen mit Wohngeld. Nicht zusammenzählen.' : ''))); b.appendChild(vk);
      }
      wohngeldGenau(b);
      var af = knopf('pc-link', 'Alle Fragen des Checks öffnen', function () { if (window.Schritte.weg() === 'schritt') { window.Schritte.uebersicht(); return; } fragenAuf(true); if ($('pcFragenZu')) $('pcFragenZu').focus(); }, 'pcAngaben'); af.lang = 'de'; b.appendChild(af); return;
    }
    b.appendChild(knopf('pc-link', t('sf.ueb.h') + ': ' + t('sf.aendern'), function () { window.Schritte.uebersicht(); }, 'pcAngaben'));
  }
  // „Wohngeld genauer“: Was zahlt jede Person vom Lohn? Je Posten 10 % (§ 16 WoGG). Solange eine Person fehlt, bleibt es eine Spanne. Gilt nur, solange der Fall offen ist
  var wgFest = {}, wgFall = '', ABZUG = [['st', 'Steuern'], ['kv', 'Kranken- und Pflegeversicherung'], ['rv', 'Rentenversicherung'], ['nix', 'nichts davon']];
  function wohngeldGenau(b) {
    var g = ctx.wgGenau ? ctx.wgGenau(null) : null; if (wgFall !== ctx.vorgang()) { wgFall = ctx.vorgang(); wgFest = {}; } if (!g) return;
    var k = el('div', 'pc-vorl'), aus = el('p', 'pc-wg-betrag'); k.id = 'pcWgGenau'; k.lang = 'de'; k.appendChild(el('b', '', 'Wohngeld genauer')); aus.setAttribute('role', 'status');
    var zeige = function () {
      var f = {}, da = 0; g.personen.forEach(function (p) { var w = wgFest[p]; if (w && ABZUG.some(function (a) { return w[a[0]]; })) { da++; f[p] = (w.st + w.kv + w.rv) / 10; } }); var x = da ? ctx.wgGenau(f) : null;
      aus.textContent = !da ? 'Noch nichts angekreuzt.' : x && x.betrag ? String(x.betrag).replace(/^Grob geschätzt: e/, 'E') + (da < g.personen.length ? ' Für die andere Person noch ankreuzen.' : '') : 'Damit voraussichtlich kein Wohngeld.';
      if (x && / bis /.test(x.betrag || '') && da === g.personen.length) aus.textContent += ' Es bleibt eine Spanne, weil andere Angaben noch offen sind oder ein Einkommen nicht als Bruttolohn vorliegt.';
    };
    g.personen.forEach(function (p) {
      var f = el('fieldset', 'pc-wg'), w = wgFest[p] = wgFest[p] || { st: 0, kv: 0, rv: 0, nix: 0 }, felder = {}; f.appendChild(el('legend', '', g.paar ? 'Person ' + p + ' zahlt vom Lohn' : 'Vom Lohn wird gezahlt'));
      ABZUG.forEach(function (a) { var l = el('label'), c = el('input'); c.type = 'checkbox'; c.id = 'pcWg' + p + '-' + a[0]; c.checked = !!w[a[0]]; felder[a[0]] = c; l.appendChild(c); l.appendChild(document.createTextNode(' ' + a[1])); f.appendChild(l);
        c.addEventListener('change', function () { w[a[0]] = c.checked ? 1 : 0; if (c.checked) ABZUG.forEach(function (y) { if ((a[0] === 'nix') !== (y[0] === 'nix')) { w[y[0]] = 0; felder[y[0]].checked = false; } }); zeige(); }); });
      k.appendChild(f);
    });
    k.appendChild(aus); k.appendChild(el('p', 'pc-klein', 'Je Posten 10 % Abzug (§ 16 WoGG). Die Angabe wird nicht gespeichert.')); zeige(); b.appendChild(k);
  }
  function anwenden(l) {
    l.forEach(function (x) { var c = karte(x.id); klasse(c, 'pc-aus', x.id !== gewaehlt); if (x.id === gewaehlt) { var d = c.querySelector('details.karte'); if (d && !d.open) { selbstAuf = x.id; d.open = true; } var m = $('mappeKnopf'); if (m) klasse(m, 'pc-aus', !!c.querySelector('.karte-antrag .btn')); } }); // ein Knopf „Antrag vorbereiten“ reicht
    // Die Zeilen stehen in Listen je Stufe (src/app.js kartenHtml): Hier ist die Liste links, rechts nur die gewählte Karte. Zugeklappte Gruppen gehen dafür auf (data-pc: nicht der Nutzer)
    [].forEach.call(document.querySelectorAll('#cards #gr-vielleicht'), function (g) { if (!g.open) { g.setAttribute('data-pc', ''); g.open = true; } });
  }
  function waehlen(id, fokus) { if (!karte(id)) return; gewaehlt = id; ergebnis(beraterErg($('app'), ctx.ansicht())); if (fokus) { var s = karte(id).querySelector('summary'); if (s) { try { s.focus({ preventScroll: true }); karte(id).scrollIntoView({ block: 'nearest' }); } catch (e) { s.focus(); } } } }
  // Suche nach einer Leistung oder der Antragsmappe: Die Liste (und im Fall der Arbeitsplatz) steht erst nach dem nächsten Zeichnen, bis dahin ist die Karte noch nicht gewählt. Sonst blieb
  // die erste Hilfe gewählt, die gesuchte Karte versteckt und die Seite irgendwo stehen (Fund 27.12.2026, Test [klick-ziele] Suche)
  function oeffne(id) {
    if (!weit()) return; var bis = Date.now() + 1500;
    (function warte() {
      if (ctx.ansicht() !== 'leistungen' || $('app').classList.contains('pm')) return;
      if ($('pcErg').hidden || !$('app').classList.contains('pc-liste-an')) { if (Date.now() < bis) setTimeout(warte, 30); return; }
      if (id !== 'mappe') { if (karte(id) && karte(id).classList.contains('pc-aus')) waehlen(id, false); var s = karte(id) && karte(id).querySelector('summary'); ziel(s, 'start'); return; }
      var k = [].filter.call(document.querySelectorAll('#mappeMake, #cards .karte-antrag .btn'), function (e) { return e.getClientRects().length > 0; })[0]; ziel(k, 'center');
    })();
  }
  // „Zurück“ zu einem Knopf im Fragebogen („Alle Fragen des Checks öffnen“): Der Fragebogen geht wieder auf, sonst stünde dort das Ergebnis (Fund 28.12.2026, Test [erg-rueckweg])
  function fragenFuer(offen) { if (offen && kannFragen && !alleFragen && ctx.ansicht() === 'leistungen' && window.Schritte.weg() !== 'schritt') fragenAuf(true); }
  function ziel(e, wo) { if (!e) return; try { e.scrollIntoView({ block: wo }); e.focus({ preventScroll: true }); } catch (x) { e.focus(); } }
  // Öffnet die App selbst eine Karte (Suche, „Jetzt angeben“, Link), wird sie auch gewählt
  function aufgeklappt(e) { var d = e.target, c; if (!$('pcErg') || $('pcErg').hidden || !d.open || !d.classList || !d.classList.contains('karte')) return; c = d.closest('article'); if (c && c.id === 'c-' + selbstAuf) { selbstAuf = ''; return; } /* von hier aufgeklappt, meldet sich verspätet: ändert die Wahl nicht */ if (c && c.classList.contains('pc-aus')) waehlen(c.id.slice(2), false); }

  function init(c) {
    ctx = c; var M = window.MutationObserver, app = $('app'); if (!app || !M) return;
    new M(planen).observe(app, { attributes: true, attributeFilter: ['data-ansicht', 'class', 'lang'] }); new M(planen).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    ['schritte', 'cards'].forEach(function (id) { if ($(id)) new M(planen).observe($(id), { childList: true }); }); if ($('cards')) { $('cards').addEventListener('toggle', aufgeklappt, true);
      // Liste links, Karte rechts: Die gewählte Karte ist immer offen. Ein Klick auf ihren Kopf klappte sie zu, und beim nächsten Zeichnen ging sie von selbst wieder auf (Fund 29.12.2026, Test [pc-karte-offen])
      $('cards').addEventListener('click', function (e) { var u = e.target.closest && e.target.closest('summary'), d = u && u.parentNode; if (d && d.classList.contains('karte') && $('pcErg') && !$('pcErg').hidden && app.classList.contains('pc-liste-an') && d.closest('article') === karte(gewaehlt) && d.open && !e.target.closest('a, button')) e.preventDefault(); });
      // „Jetzt angeben“ an einer Karte im Arbeitsplatz: Das Feld steht im Fragebogen, der erst aufgehen muss
      $('cards').addEventListener('click', function (e) { var k = e.target.closest && e.target.closest('[data-angeben]'); if (!k || alleFragen || !(zweisprachig(app, ctx.ansicht()) || (!$('pcErg').hidden && beraterErg(app, ctx.ansicht()))) || window.Schritte.weg() !== 'alles') return; e.preventDefault(); e.stopPropagation(); springe(k.getAttribute('data-angeben'), k.getAttribute('data-felder').split(' ')); }, true); }
    // Einstellungen aus dem Menü: Rückweg merken (src/design.js)
    $('appnav').addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-ansicht="einst"], #navSprache') && window.Design && window.Design.merken) window.Design.merken(); if (e.target.closest && e.target.closest('#navFristen') && window.Design && window.Design.merkenFristen) window.Design.merkenFristen(); }, true); // vor dem Schließen offener Blätter
    ['ordnerKarten', 'briefKacheln', 'checkBox', 'puInhalt', 'v-einst', 'v-ordner'].forEach(function (id) { if ($(id)) new M(planen).observe($(id), { childList: true, attributes: true, subtree: /^v-/.test(id), attributeFilter: ['hidden'] }); });
    // Blatt offen (Antrag, Mappe, Ausfüllhilfe) und ein Bereich der Leiste angetippt: erst das Blatt schließen
    // Getippte Zahl im Check: beim Wechsel über die Leiste übernehmen; Ungültiges bleibt einmal mit Hinweis stehen (auch am Handy)
    $('appnav').addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('[data-ansicht], #navFristen') || ctx.ansicht() !== 'leistungen' || app.classList.contains('pm') || !window.Schritte || !window.Schritte.darfWeg || window.Schritte.weg() !== 'schritt') return; if (!window.Schritte.darfWeg()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    $('appnav').addEventListener('click', function (e) { if (app.classList.contains('pm') && e.target.closest && e.target.closest('[data-ansicht], #navFristen')) { if ((window.AntragswegApp && window.AntragswegApp.bleibt && window.AntragswegApp.bleibt()) || (window.Kontoauszug && window.Kontoauszug.bleibt && window.Kontoauszug.bleibt())) { e.preventDefault(); e.stopImmediatePropagation(); return; } ctx.blattZu(); } }, true);
    if ($('startWeiter')) new M(planen).observe($('startWeiter'), { attributes: true, attributeFilter: ['hidden'] }); // Knopf „Mit den letzten Angaben weitermachen“
    weit(); if (breit && breit.addEventListener) breit.addEventListener('change', planen); planen();
  }
  return { init: init, zeichnen: planen, waehlen: waehlen, oeffne: oeffne, fragenFuer: fragenFuer, fragenOffen: function () { return alleFragen; } };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = PcAnsicht;
