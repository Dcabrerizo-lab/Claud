// Berater-Startseite „Fälle“ (Entwurf 13.12.2026, von David freigegeben mit Änderungen). Nur mit gültiger Profi-Lizenz, im Beratungsmodus und
// NICHT in der Ansicht für Ratsuchende (ctx.an(), src/app.js faelleAn). Sonst ist #bwStart leer und versteckt – es steht dann nichts davon im DOM
// (Tests [ansicht-rs], [ansicht-rs-leck], [bw-faelle]).
// Herkunft der Werte (nur Anzeige, nichts wird geschrieben, kein Handfeld):
//  - Fall: Name des Vorgangs (src/vorgaenge.js, max. 24 Zeichen); Einstellung „nur Kürzel“ (lotse.faelleKuerzel) zeigt nur die Anfangsbuchstaben.
//  - Letzte Änderung: geaendert des Vorgangs.
//  - Nächste Frist: früheste offene Frist mit Datum aus lotse.fristliste des Vorgangs (src/fristen.js normiere/titelVon); offene Fristen ohne Datum: „Datum fehlt“.
//  - Status: weitester Schritt aller eigenen Einträge in „Meine Anträge“ (lotse.antraege, src/antraege.js; vorbereitet → abgeschickt → Bescheid da →
//    Widerspruch); ohne Eintrag „Neu“. Bei mehreren Anträgen „+n“. Gleiche Quelle für jeden Fall, ob geöffnet oder nicht (kein Wechsel beim Öffnen).
//  - Gesperrter Vorgang (eigene PIN, nicht geöffnet): nur der freiwillige Kurzname, Frist „erst entsperren“, Status „Gesperrt“; zählt bei „Fristen in
//    7 Tagen“ nicht mit. Die Angaben sind ohne PIN nicht lesbar (tresor.ueberall liefert dafür null).
//  - Der leere, unbenannte Standard-Vorgang zählt nicht als Fall („Noch keine Fälle“).
// Sortierung: nächste Frist zuerst (abgelaufene ganz oben), dann Fristen ohne Datum, dann Fälle ohne Frist nach letzter Änderung (neueste zuerst).
var Faelle = (function () {
  'use strict';
  var ctx = null, MAX = 20, zeigeAlle = false, suche = '', formAuf = false, meldung = '';
  var TAG = 86400000;
  var STUFE = ['vor', 'ab', 'bescheid', 'wid'];
  function t(k, p) { return ctx.t(k, p); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; }
  function ico(d) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false'); s.innerHTML = d; return s; }
  var ICO = { plus: '<path d="M12 5v14M5 12h14"/>', ein: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', such: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>', schloss: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>' };
  function zwei(n) { return (n < 10 ? '0' : '') + n; }
  function tagStr(d) { return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()); }
  function tagDate(s) { return new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)); }
  function tageBis(heute, bis) { return Math.round((tagDate(bis) - tagDate(heute)) / TAG); }
  function kuerzel(n) { var w = String(n || '').replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/).filter(Boolean); return w.length ? (w[0].charAt(0) + (w[1] ? w[1].charAt(0) : '')).toUpperCase() : '?'; }

  // Nächste offene Frist aus einer gespeicherten Fristenliste (roh: JSON-Text oder null). { bis, titel } | { ohneDatum, titel } | null
  function naechsteFrist(roh, heute) {
    var F = ctx.fristen(); if (!F || roh == null) return null;
    var e = []; try { e = F.normiere(roh, heute).e; } catch (x) { e = []; }
    var offen = e.filter(function (x) { return !x.erledigt; });
    if (!offen.length) return null;
    var mit = offen.filter(function (x) { return x.bis; }).sort(function (a, b) { return a.bis < b.bis ? -1 : a.bis > b.bis ? 1 : 0; });
    var titel = function (x) { try { return F.titelVon(x); } catch (y) { return ''; } };
    if (mit.length) return { bis: mit[0].bis, titel: titel(mit[0]) };
    return { ohneDatum: true, titel: titel(offen[0]) };
  }
  // Weitester Schritt aus „Meine Anträge“ (roh: JSON-Text oder null). { s, n } | null
  function status(roh) {
    var A = ctx.antraege(); if (!A || roh == null) return null;
    var d; try { d = A.normiere(roh); } catch (x) { return null; }
    var ids = Object.keys(d.a || {}); if (!ids.length) return null;
    var best = -1; ids.forEach(function (id) { var i = STUFE.indexOf(d.a[id].s); if (i > best) best = i; });
    return best < 0 ? null : { s: STUFE[best], n: ids.length };
  }
  // Zeilen aus den Vorgängen (nur was ctx.liste() liefert: in der Ansicht für Ratsuchende wäre das nur der geöffnete Vorgang)
  function zeilen() {
    var liste = ctx.liste() || [], heute = ctx.heute();
    var fr = {}, an = {};
    (ctx.werte('lotse.fristliste') || []).forEach(function (v) { fr[v.id] = v.wert; });
    (ctx.werte('lotse.antraege') || []).forEach(function (v) { an[v.id] = v.wert; });
    var aktiv = ctx.aktivId();
    var out = [];
    liste.forEach(function (v) {
      var zu = !!(v.gesperrt && !v.offen);
      if (!zu && !v.name && ctx.leer(v)) return; // leerer Standard-Vorgang: kein Fall
      var f = zu ? null : naechsteFrist(fr[v.id], heute), s = zu ? null : status(an[v.id]);
      out.push({ v: v, zu: zu, offen: v.id === aktiv, f: f, tage: f && f.bis ? tageBis(heute, f.bis) : null, s: s });
    });
    out.sort(function (a, b) {
      var ra = a.f ? (a.f.bis ? 0 : 1) : 2, rb = b.f ? (b.f.bis ? 0 : 1) : 2;
      if (ra !== rb) return ra - rb;
      if (ra === 0 && a.f.bis !== b.f.bis) return a.f.bis < b.f.bis ? -1 : 1;
      return (b.v.geaendert || 0) - (a.v.geaendert || 0);
    });
    return out;
  }
  function nameVon(z) {
    if (z.zu) return z.v.name || t('bw.gespName');
    return z.v.name || t('bw.ohneName');
  }
  function sichtName(z) { return ctx.nurKuerzel() && !(z.zu && !z.v.name) ? kuerzel(nameVon(z)) : nameVon(z); }
  function geaendertText(ms) {
    var d = new Date(ms), h = new Date(); h.setHours(0, 0, 0, 0);
    if (ms >= h.getTime()) return t('bw.heuteUm', { zeit: zwei(d.getHours()) + ':' + zwei(d.getMinutes()) });
    return ctx.datum(d);
  }
  function restText(n) {
    if (n === 0) return t('bw.f.heute');
    if (n > 0) return n === 1 ? t('bw.f.in1') : t('bw.f.in', { n: String(n) });
    return n === -1 ? t('bw.f.vorbei1') : t('bw.f.vorbei', { n: String(-n) });
  }

  function zeichnen() {
    var box = document.getElementById('bwStart'); if (!box || !ctx) return;
    if (!ctx.an()) { if (box.firstChild || !box.hidden) { box.textContent = ''; box.hidden = true; } formAuf = false; suche = ''; zeigeAlle = false; meldung = ''; return; }
    var fokusId = document.activeElement && box.contains(document.activeElement) ? document.activeElement.id : '';
    var sel = fokusId === 'bwSuche' ? [document.activeElement.selectionStart, document.activeElement.selectionEnd] : null;
    box.textContent = ''; box.hidden = false;
    var alle = zeilen(), q = suche.trim().toLocaleLowerCase();
    var bald = alle.filter(function (z) { return z.tage != null && z.tage <= 7; }).length;
    var kopf = el('div', 'bw-kopf');
    var h = el('h2', 'ans-h bw-h', t('bw.h')); h.id = 'bwH'; kopf.appendChild(h);
    if (alle.length) kopf.appendChild(el('span', 'bw-anz', (alle.length === 1 ? t('bw.anz1') : t('bw.anz', { n: String(alle.length) })) + (bald ? ' · ' + (bald === 1 ? t('bw.bald1') : t('bw.bald', { n: String(bald) })) : '')));
    box.appendChild(kopf);
    // Aktionen oben: Neuer Fall, Von Ratsuchenden bekommen, Fall suchen (ab 1 Fall)
    var akt = el('div', 'bw-akt');
    var nb = knopf('bw-btn prim', null, function () { formAuf = !formAuf; meldung = ''; zeichnen(); var f = document.getElementById(formAuf ? 'bwNeuName' : 'bwNeu'); if (f) f.focus(); });
    nb.id = 'bwNeu'; nb.setAttribute('aria-expanded', String(formAuf)); nb.appendChild(ico(ICO.plus)); nb.appendChild(el('span', null, t('bw.neu'))); akt.appendChild(nb);
    var rb = knopf('bw-btn', null, function () { ctx.empfangen(); }); rb.id = 'bwRs'; rb.appendChild(ico(ICO.ein)); rb.appendChild(el('span', null, t('bw.rs'))); akt.appendChild(rb);
    if (alle.length) {
      var lab = el('label', 'bw-such'); lab.appendChild(ico(ICO.such));
      var inp = el('input'); inp.type = 'search'; inp.id = 'bwSuche'; inp.value = suche; inp.setAttribute('placeholder', t('bw.such')); inp.setAttribute('aria-label', t('bw.such.label')); inp.setAttribute('autocomplete', 'off'); inp.setAttribute('enterkeyhint', 'search');
      inp.addEventListener('input', function () { suche = inp.value; zeichnen(); });
      inp.addEventListener('keydown', function (e) { if (e.key === 'Escape' && suche) { e.preventDefault(); suche = ''; zeichnen(); } });
      lab.appendChild(inp);
      if (suche) { var lx = knopf('bw-leeren', '×', function () { suche = ''; zeichnen(); var i2 = document.getElementById('bwSuche'); if (i2) i2.focus(); }); lx.id = 'bwSucheLeeren'; lx.setAttribute('aria-label', t('bw.such.leeren')); lab.appendChild(lx); }
      akt.appendChild(lab);
    }
    box.appendChild(akt);
    if (formAuf) box.appendChild(neuForm());
    var msg = el('p', 'msg bw-msg', meldung); msg.id = 'bwMsg'; msg.setAttribute('role', 'status'); box.appendChild(msg);
    // Übersicht
    if (!alle.length) {
      var leer = el('div', 'bw-leer'); leer.id = 'bwLeer';
      leer.appendChild(el('p', null)).appendChild(el('b', null, t('bw.leer1')));
      leer.appendChild(el('p', null, t('bw.leer2')));
      box.appendChild(leer);
    } else {
      var treffer = q ? alle.filter(function (z) { return nameVon(z).toLocaleLowerCase().indexOf(q) >= 0; }) : alle;
      if (!treffer.length) { var ni = el('p', 'bw-nichts', t('bw.such.nichts', { q: suche.trim() })); ni.id = 'bwNichts'; box.appendChild(ni); }
      else {
        var zeig = zeigeAlle ? treffer : treffer.slice(0, MAX);
        box.appendChild(tabelle(zeig));
        if (treffer.length > zeig.length) {
          var mp = el('p', 'bw-mehr'), mb = knopf('bw-btn', t('bw.mehr', { n: String(treffer.length - zeig.length) }), function () { zeigeAlle = true; zeichnen(); var r = document.querySelectorAll('#bwTab tbody .bw-fall')[MAX]; if (r) r.focus(); });
          mb.id = 'bwMehr'; mp.appendChild(mb); box.appendChild(mp);
        }
      }
    }
    // Kurzzugriffe
    var kz = el('div', 'bw-kz');
    var offen = alle.filter(function (z) { return z.offen && !z.zu; })[0];
    var g1 = el('section', 'bw-kz-g'); g1.setAttribute('aria-labelledby', 'bwKzFallH');
    var h1 = el('h3', null, offen ? t('bw.kz.fall', { name: sichtName(offen) }) : t('bw.kz.los')); h1.id = 'bwKzFallH'; g1.appendChild(h1);
    if (offen) {
      var l1 = el('div', 'bw-kl');
      ctx.werkzeuge().forEach(function (w) { var b = knopf('bw-btn bw-wz', t(w.t), w.fn); b.id = 'bwWz-' + w.id; l1.appendChild(b); });
      g1.appendChild(l1);
    } else g1.appendChild(el('p', 'bw-anz', t('bw.kz.losT')));
    kz.appendChild(g1);
    var g2 = el('section', 'bw-kz-g'); g2.setAttribute('aria-labelledby', 'bwKzStelleH');
    var h2 = el('h3', null, t('bw.kz.stelle')); h2.id = 'bwKzStelleH'; g2.appendChild(h2);
    var l2 = el('div', 'bw-kl');
    ctx.stelle().forEach(function (w) { var b = knopf('bw-btn bw-wz', t(w.t), w.fn); b.id = 'bwSt-' + w.id; l2.appendChild(b); });
    g2.appendChild(l2); kz.appendChild(g2);
    box.appendChild(kz);
    box.appendChild(el('p', 'bw-fuss', t('bw.fuss')));
    if (fokusId && document.getElementById(fokusId)) { var fe = document.getElementById(fokusId); fe.focus({ preventScroll: true }); if (sel) try { fe.setSelectionRange(sel[0], sel[1]); } catch (x) { /* kein Textfeld */ } }
  }
  function neuForm() {
    var f = el('form', 'bw-form'); f.id = 'bwNeuForm'; f.setAttribute('novalidate', '');
    var l = el('label', null, t('bw.neu.label')); l.setAttribute('for', 'bwNeuName');
    var i = el('input'); i.id = 'bwNeuName'; i.type = 'text'; i.maxLength = ctx.nameMax(); i.setAttribute('autocomplete', 'off'); i.setAttribute('aria-describedby', 'bwNeuHint');
    var hh = el('p', 'small muted', t('bw.neu.hint')); hh.id = 'bwNeuHint';
    var btns = el('div', 'btns');
    var ok = el('button', 'btn primary', t('bw.neu.ok')); ok.type = 'submit'; ok.id = 'bwNeuOk';
    var ab = knopf('btn ghost', t('bw.neu.abbr'), function () { formAuf = false; zeichnen(); var n = document.getElementById('bwNeu'); if (n) n.focus(); }); ab.id = 'bwNeuAbbr';
    btns.appendChild(ok); btns.appendChild(ab);
    f.appendChild(l); f.appendChild(i); f.appendChild(hh); f.appendChild(btns);
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = ctx.anlegen(i); if (!name) return; // Fehler steht am Feld (Bausteine.feldFehler)
      formAuf = false; suche = ''; meldung = t('vg.geoeffnet', { name: name });
      zeichnen(); var m = document.getElementById('bwH'); if (m) { m.setAttribute('tabindex', '-1'); m.focus({ preventScroll: true }); }
    });
    return f;
  }
  function tabelle(zeig) {
    var tab = el('table', 'bw-tab'); tab.id = 'bwTab';
    var th = el('thead'), tr0 = el('tr');
    [['bw.th.fall', 'bw-c1'], ['bw.th.geaendert', 'bw-c2'], ['bw.th.frist', 'bw-c3'], ['bw.th.status', 'bw-c4']].forEach(function (x) { var c = el('th', x[1], t(x[0])); c.setAttribute('scope', 'col'); tr0.appendChild(c); });
    var tp = el('th', 'bw-pf'); tp.appendChild(el('span', 'vh', t('bw.th.oeffnen'))); tr0.appendChild(tp);
    th.appendChild(tr0); tab.appendChild(th);
    var tb = el('tbody');
    zeig.forEach(function (z) {
      var tr = el('tr', (z.offen ? 'offen' : '') + (z.zu ? ' zu' : ''));
      tr.setAttribute('data-vg', z.v.id);
      var c1 = el('td', 'bw-c1');
      var name = sichtName(z);
      var b = knopf('bw-fall', null, function () { ctx.oeffnen(z.v.id, z.zu); });
      // Kein aria-label: Der Name des Knopfs entsteht aus dem Text („Fall öffnen:“ nur für Bildschirmleser, Name, „geöffnet“). Ein aria-label
      // weicht vom sichtbaren Text ab (Kürzel-Kästchen, Klammern) – axe label-content-name-mismatch (Prüfbibliothek, 14.12.2026).
      // Alle Sprachen haben {name} am Ende von bw.oeffnen.
      b.appendChild(el('span', 'vh', t('bw.oeffnen', { name: '' }).trim() + ' '));
      var kr = el('span', 'bw-k', z.zu ? null : kuerzel(nameVon(z))); kr.setAttribute('aria-hidden', 'true'); if (z.zu) kr.appendChild(ico(ICO.schloss)); b.appendChild(kr);
      b.appendChild(el('span', 'bw-name', name));
      // Leerzeichen zwischen Name und „geöffnet“: sonst liest die Technik „Ionescugeöffnet“ als sichtbaren Text, der nicht im Namen des Knopfs steht (axe label-content-name-mismatch)
      if (z.offen) { b.appendChild(document.createTextNode(' ')); b.appendChild(el('span', 'bw-off', t('bw.offen'))); }
      c1.appendChild(b); tr.appendChild(c1);
      var c2 = el('td', 'bw-c2'); c2.appendChild(el('span', 'bw-lab', t('bw.geaendert') + ' ')); c2.appendChild(document.createTextNode(geaendertText(z.v.geaendert))); tr.appendChild(c2);
      var c3 = el('td', 'bw-c3');
      if (z.zu) c3.appendChild(el('span', 'bw-f keine', t('bw.gesp')));
      else if (!z.f) c3.appendChild(el('span', 'bw-f keine', t('bw.keine')));
      else if (z.f.ohneDatum) { c3.appendChild(el('span', 'bw-f gelb', t('fri.wort.offen'))); if (z.f.titel) c3.appendChild(el('span', 'bw-klein', z.f.titel)); }
      else {
        c3.appendChild(el('span', 'bw-f ' + (z.tage <= 3 ? 'rot' : z.tage <= 14 ? 'gelb' : 'spaeter'), ctx.datum(tagDate(z.f.bis)) + ' · ' + restText(z.tage)));
        if (z.f.titel) c3.appendChild(el('span', 'bw-klein', z.f.titel));
      }
      c3.insertBefore(el('span', 'bw-lab vh', t('bw.th.frist') + ': '), c3.firstChild);
      tr.appendChild(c3);
      var c4 = el('td', 'bw-c4');
      var sk = z.zu ? 'gesp' : z.s ? z.s.s : 'neu';
      var st = el('span', 'bw-st ' + sk, z.zu ? t('bw.st.gesp') : z.s ? t('ant.s.' + z.s.s) : t('bw.st.neu'));
      c4.appendChild(st);
      if (z.s && z.s.n > 1) c4.appendChild(el('span', 'bw-plus', t('bw.plus', { n: String(z.s.n - 1) })));
      tr.appendChild(c4);
      var c5 = el('td', 'bw-pf'); c5.setAttribute('aria-hidden', 'true'); c5.appendChild(el('span', 'bw-pfeil', '›')); tr.appendChild(c5); // RTL: gespiegelt (CSS)
      tr.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button')) return; b.click(); });
      tb.appendChild(tr);
    });
    tab.appendChild(tb);
    return tab;
  }
  function init(c) { ctx = c; }
  // Beim Verlassen der App-Sitzung (Sperren, Ansicht für Ratsuchende): Suche und Formular vergessen
  function zuruecksetzen() { suche = ''; formAuf = false; zeigeAlle = false; meldung = ''; }
  return { init: init, zeichnen: zeichnen, zuruecksetzen: zuruecksetzen, kuerzel: kuerzel, MAX: MAX, _intern: { naechsteFrist: naechsteFrist, status: status, tageBis: tageBis, tagStr: tagStr } };
})();
if (typeof module !== 'undefined') module.exports = Faelle;
