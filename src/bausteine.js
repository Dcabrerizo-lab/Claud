// Gemeinsame Bausteine der Oberfläche (Benchmark 01.12.2026, ux.md Punkte 4, 6, 9, 14):
//  - Fehlermeldungen nach GOV.UK-Muster (Error message, Error summary): rot mit Symbol direkt über dem Feld, Feld rot umrandet,
//    aria-invalid und aria-describedby, Fokus ins Feld; bei mehreren Fehlern eine Zusammenfassung oben mit Sprunglinks.
//    https://design-system.service.gov.uk/components/error-message/ und /components/error-summary/
//  - Große Schrift: setzt html.schrift-gross, sobald der Text 22 px oder größer ist (App-Schalter „Große Schrift“, iOS Dynamic Type,
//    Android-Textzoom, Browser-Zoom der Schrift). Die Stile verkleinern dann Kopf und Leisten (WCAG 1.4.4, 2.4.11).
//  - Höhe der festen Leisten unten als --unten (scroll-padding: Fokus nie unter der Leiste, WCAG 2.4.11).
//  - Hilfe an fester Stelle auf jeder Seite (WCAG 3.2.6 Consistent Help): Knopf „Hilfe“ oben rechts, Fenster mit Beratungsstellen.
// Nur Oberfläche: keine Regeln, keine gespeicherten Daten.
var Bausteine = (function () {
  'use strict';
  var tr = function (k) { return { 'fe.praefix': 'Fehler:', 'fe.titel': 'Es gibt ein Problem' }[k] || k; };
  var $ = function (id) { return document.getElementById(id); };
  var zaehler = 0;

  // ---------- Fehlermeldungen ----------
  function beschrieben(feld, id, an) {
    var a = (feld.getAttribute('aria-describedby') || '').split(/\s+/).filter(function (x) { return x && x !== id; });
    if (an) a.unshift(id);
    if (a.length) feld.setAttribute('aria-describedby', a.join(' ')); else feld.removeAttribute('aria-describedby');
  }
  function praefix() { var s = document.createElement('span'); s.className = 'vh'; s.textContent = tr('fe.praefix') + ' '; return s; }
  // Meldung in ein vorhandenes Element (z. B. <p class="warn"> unter dem Feld): echt = Fehler (rot, Symbol, aria-invalid),
  // sonst Hinweis im bisherigen Stil (z. B. „ungewöhnlich hoch“). Leerer Text: Meldung weg.
  function meldung(feld, el, text, echt) {
    if (!el) return;
    if (!el.id) el.id = ((feld && feld.id) || 'feld' + (++zaehler)) + '-meldung';
    el.textContent = '';
    if (text) { if (echt) el.appendChild(praefix()); el.appendChild(document.createTextNode(text)); }
    el.hidden = !text;
    el.classList.toggle('fehler', !!(text && echt));
    if (!feld) return;
    beschrieben(feld, el.id, !!text);
    if (text && echt) feld.setAttribute('aria-invalid', 'true'); else feld.removeAttribute('aria-invalid');
    var g = gruppe(feld); if (g) g.classList.toggle('hat-fehler', !!(text && echt));
  }
  function gruppe(feld) { return feld.closest ? feld.closest('.field, .fe-gruppe') : null; }
  // Fehler direkt über dem Feld (bei Feldern mit Einheit „€“ über der ganzen Zeile). o.fokus === false: Fokus bleibt.
  function feldFehler(feld, text, o) {
    o = o || {};
    if (!feld) return null;
    if (!feld.id) feld.id = 'feld' + (++zaehler);
    var id = feld.id + '-fehler', p = $(id);
    var anker = o.vor || (feld.closest && feld.closest('.money, .es-zahl, .su-feld, .fe-zeile')) || feld;
    if (!p) { p = document.createElement('p'); p.id = id; anker.parentNode.insertBefore(p, anker); }
    p.className = 'feld-fehler';
    meldung(feld, p, text, true);
    p.classList.remove('fehler');
    if (!feld._feWeg) { feld._feWeg = function () { feldOk(feld); }; feld.addEventListener('input', feld._feWeg); }
    if (o.fokus !== false) { try { feld.focus({ preventScroll: false }); } catch (e) { feld.focus(); } }
    return p;
  }
  function feldOk(feld) {
    if (!feld || !feld.id) return;
    var id = feld.id + '-fehler', p = $(id);
    if (p) p.parentNode.removeChild(p);
    beschrieben(feld, id, false);
    feld.removeAttribute('aria-invalid');
    var g = gruppe(feld); if (g && !g.querySelector('[aria-invalid="true"]')) g.classList.remove('hat-fehler');
    if (feld._feWeg) { feld.removeEventListener('input', feld._feWeg); feld._feWeg = null; }
    // Zusammenfassung oben: Zeile weg, ganz weg ohne Zeilen
    document.querySelectorAll('.fehler-liste a[href="#' + feld.id + '"]').forEach(function (a) {
      var box = a.closest('.fehler-liste'), li = a.closest('li'); if (li) li.parentNode.removeChild(li);
      if (box && !box.querySelector('li')) box.parentNode.removeChild(box);
    });
  }
  // Mehrere Fehler: Zusammenfassung als erstes Element in ziel, Fokus darauf; jeder Fehler steht auch am Feld.
  // liste: [{ feld, text, link }]. Ein einzelner Fehler: nur am Feld, Fokus ins Feld.
  function fehlerListe(ziel, liste) {
    if (!ziel) return null;
    var alt = ziel.querySelector('.fehler-liste'); if (alt && alt.parentNode === ziel) ziel.removeChild(alt);
    liste = (liste || []).filter(function (x) { return x && x.feld && x.text; });
    if (!liste.length) return null;
    if (liste.length === 1) { feldFehler(liste[0].feld, liste[0].text); return null; }
    var box = document.createElement('div'); box.className = 'fehler-liste'; box.setAttribute('role', 'alert'); box.tabIndex = -1;
    var h = document.createElement('h2'); h.className = 'fehler-liste-h'; h.id = 'fl' + (++zaehler); h.textContent = tr('fe.titel'); box.setAttribute('aria-labelledby', h.id);
    var ul = document.createElement('ul');
    liste.forEach(function (x) {
      feldFehler(x.feld, x.text, { fokus: false });
      var li = document.createElement('li'), a = document.createElement('a');
      a.href = '#' + x.feld.id; a.textContent = x.link || x.text; // link: kürzerer Text für die Zusammenfassung (z. B. Name des Felds), wenn mehrere Felder dieselbe Meldung haben
      a.addEventListener('click', function (ev) { ev.preventDefault(); try { x.feld.focus({ preventScroll: true }); } catch (e) { x.feld.focus(); } x.feld.scrollIntoView({ block: 'center' }); });
      li.appendChild(a); ul.appendChild(li);
    });
    box.appendChild(h); box.appendChild(ul);
    ziel.insertBefore(box, ziel.firstChild);
    try { box.focus({ preventScroll: true }); } catch (e) { box.focus(); }
    box.scrollIntoView({ block: 'start' });
    return box;
  }

  // ---------- Große Schrift und Höhe der Leisten unten ----------
  var planung = 0;
  function messen() {
    planung = 0;
    var html = document.documentElement, app = $('app');
    var px = parseFloat(getComputedStyle(app || html).fontSize) || 16;
    html.classList.toggle('schrift-gross', px >= 22);
    var unten = 0;
    ['appnav', 'jump'].forEach(function (id) {
      var e = $(id); if (!e || e.hidden) return;
      var cs = getComputedStyle(e); if (cs.position !== 'fixed' || cs.display === 'none') return;
      var r = e.getBoundingClientRect(); if (r.top < (window.innerHeight || 0) / 2) return; // Menü links (PC, Beratungsmodus) ist keine Leiste unten
      unten += r.height;
    });
    html.style.setProperty('--unten', Math.round(unten) + 'px');
    var wz = $('werkzeuge'); if (wz && wz.offsetWidth) { html.style.setProperty('--wz', Math.round(wz.offsetWidth + 12) + 'px'); html.style.setProperty('--wzh', Math.round(wz.offsetHeight + 8) + 'px'); }
  }
  function planen() { if (!planung) planung = (window.requestAnimationFrame || setTimeout)(messen); }
  function beobachten() {
    messen();
    window.addEventListener('resize', planen);
    if (typeof ResizeObserver === 'function') {
      // Probe in der Schriftgröße der App: ändert sich die Schrift (Schalter, Systemschrift), ändert sich ihre Breite
      var probe = document.createElement('span'); probe.className = 'schrift-probe'; probe.setAttribute('aria-hidden', 'true'); probe.textContent = 'MMMMMMMMMM';
      ($('app') || document.body).appendChild(probe);
      var ro = new ResizeObserver(planen); ro.observe(probe);
      ['appnav', 'jump', 'werkzeuge'].forEach(function (id) { if ($(id)) ro.observe($(id)); });
    }
    if (typeof MutationObserver === 'function') {
      var mo = new MutationObserver(planen);
      ['appnav', 'jump'].forEach(function (id) { if ($(id)) mo.observe($(id), { attributes: true, attributeFilter: ['hidden', 'class'] }); });
      if ($('app')) mo.observe($('app'), { attributes: true, attributeFilter: ['class', 'data-ansicht'] });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'style'] });
    }
  }

  // ---------- Ergebnis-Leiste unten einklappen (große Schrift) ----------
  function leisteKnopf() {
    var j = $('jump'), k = $('jumpZu'); if (!j || !k) return;
    k.addEventListener('click', function () {
      var zu = !j.classList.contains('zu');
      j.classList.toggle('zu', zu); k.setAttribute('aria-expanded', String(!zu));
      planen();
    });
  }

  // ---------- Hilfe an fester Stelle ----------
  var vorFokus = null;
  function hilfeOffen() { var f = $('hilfeFenster'); return !!f && !f.hidden; }
  function sperre(an) {
    ['inhalt', 'mnKopf', 'appnav', 'jump'].forEach(function (id) { var e = $(id); if (!e) return; e.inert = an; if (an) e.setAttribute('aria-hidden', 'true'); else e.removeAttribute('aria-hidden'); });
    var kopf = document.querySelector('.top'); if (kopf) { kopf.inert = an; if (an) kopf.setAttribute('aria-hidden', 'true'); else kopf.removeAttribute('aria-hidden'); }
  }
  function hilfeOeffnen() {
    var f = $('hilfeFenster'); if (!f || hilfeOffen()) return;
    if (window.Suche && Suche.offen && Suche.offen()) Suche.schliessen(false);
    vorFokus = document.activeElement;
    f.hidden = false; sperre(true); f.scrollTop = 0;
    var h = $('hilfeH'); if (h) { try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); } }
  }
  function hilfeSchliessen(fokusZurueck) {
    var f = $('hilfeFenster'); if (!hilfeOffen()) return false;
    f.hidden = true; sperre(false);
    if (fokusZurueck !== false && vorFokus && document.body.contains(vorFokus) && vorFokus.focus) { try { vorFokus.focus({ preventScroll: true }); } catch (e) { vorFokus.focus(); } }
    vorFokus = null;
    return true;
  }

  function init(o) {
    o = o || {};
    if (o.t) tr = o.t;
    beobachten();
    leisteKnopf();
    document.querySelectorAll('.hilfe-knopf').forEach(function (b) { b.addEventListener('click', hilfeOeffnen); });
    var f = $('hilfeFenster');
    if (f) f.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { ev.preventDefault(); hilfeSchliessen(true); } });
    var zu = $('hilfeZu'); if (zu) zu.addEventListener('click', function () { hilfeSchliessen(true); });
  }

  return { init: init, meldung: meldung, feldFehler: feldFehler, feldOk: feldOk, fehlerListe: fehlerListe, messen: messen,
    hilfeOffen: hilfeOffen, hilfeOeffnen: hilfeOeffnen, hilfeSchliessen: hilfeSchliessen,
    t: function (k, w) { return tr(k, w); } }; // Übersetzung der App (für src/design.js)
})();
if (typeof module !== 'undefined') module.exports = Bausteine;
