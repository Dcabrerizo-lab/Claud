// Ausfüllhilfe für die 5 häufigsten Anträge (docs/ERWEITERUNGEN-PLAN.md Punkt 9): Anzeige, Werte aus dem Check, Kopier-Knöpfe.
// Daten (Texte, Quellen, PDF-Feldnamen): src/ausfuellhilfe-daten.js. Doku: docs/AUSFUELLHILFE.md.
// Freischaltung: scripts/build.js UMFAENGE[..].ausfuellhilfe (SoLo Start: an, Entscheidung David 13.12.2026; Pflege & Rente: aus, Modul dann nicht im Paket) → src/app.js AUSFUELLHILFE.
// Geladen erst beim ersten Öffnen (src/ausfuellhilfe-lader.js; beim Start nur der Lader).
// Sprache: Deutsch und Einfache Sprache stehen hier und in src/ausfuellhilfe-daten.js. Die 12 anderen App-Sprachen: src/lang/ausfuellhilfe/<Sprache>.json,
// Schlüssel afh.* (Liste: texte(); kommen mit der Sprache, erst bei Bedarf, src/sprachladen.js). Formular- und Behördenbegriffe bleiben dort deutsch
// (in Klammern), Quellen, Vordruck-Namen und Werte zum Abschreiben immer deutsch (lang="de"). Fehlt eine Übersetzung, erscheint der deutsche
// Text (lang="de") mit Hinweis pu.nurDe. Knöpfe nutzen vorhandene Schlüssel (briefe.formular, sc.copy, sc.kopiert, f.copyFail, f.formsLink, sc.tipp).
// Keine mitgelieferten Vordrucke: nur Links auf amtliche Seiten.
/* global I18N */
// Punkt 10 („PDF direkt ausfüllen“) baut auf pdfFelder() auf: Formularfeld ↔ Wert aus dem Check.
var Ausfuellhilfe = (function () {
  'use strict';
  var D = typeof AusfuellhilfeDaten !== 'undefined' ? AusfuellhilfeDaten : (typeof require === 'function' ? require('./ausfuellhilfe-daten.js') : null);
  var F = function () { return typeof Formulare !== 'undefined' ? Formulare : (typeof require === 'function' ? require('./formulare.js') : null); };
  // Haushaltsgröße wie der Check (Rules.haushaltZahlen = derive: „Baby ist da“ zählt als Kind; Prüfrunde 5 F3, Test [haushalt-derive])
  var RR = function () { return typeof Rules !== 'undefined' ? Rules : (typeof require === 'function' ? require('./rules.js') : null); };
  function hz(s) { var R = RR(); return R && R.haushaltZahlen ? R.haushaltZahlen(s) : { erw: s.adults === 2 ? 2 : 1, kids: Math.max(0, s.kids | 0), young: Math.max(0, s.young | 0), personen: (s.adults === 2 ? 2 : 1) + Math.max(0, s.kids | 0) + Math.max(0, s.young | 0) }; }

  // ---------- Werte aus dem Check (nur eigene Angaben der Person; nichts wird geschätzt) ----------
  var n = function (v) { var t0 = typeof v === 'number' ? v : String(v == null ? '' : v).trim(), x = typeof t0 === 'number' ? t0 : Number(t0.indexOf(',') >= 0 ? t0.replace(/\./g, '').replace(',', '.') : t0); return isFinite(x) && x > 0 ? x : 0; };
  function euro(x) { var s = (Math.round(x * 100) / 100).toFixed(2).split('.'); return s[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + s[1]; }
  // Bruttolohn im Monat je Person, nur wenn sicher brutto (alte Felder ek1Brutto/ek2Brutto bzw. Listeneintrag mit eigenem Netto)
  function lohn(s, p) {
    if (Array.isArray(s.einkommen)) {
      var l = s.einkommen.filter(function (e) { return e && e.art === 'lohn' && (p === 2 ? Number(e.p) === 2 : Number(e.p) !== 2); });
      if (l.length !== 1 || l[0].n === '' || l[0].n == null || !n(l[0].b)) return '';
      return euro(n(l[0].b));
    }
    var art = p === 2 ? s.ek2Art : (s.ek1Art || s.art1), b = p === 2 ? s.ek2Brutto : s.ek1Brutto;
    return art === 'lohn' && n(b) ? euro(n(b)) : '';
  }
  // Schlüssel → [Beschriftung Deutsch, Einfach], Wert(s, p) als Text (leer = unbekannt)
  var WERTE = {
    vorname: [['Vorname', 'Vorname'], function (s, p) { var f = F(); return f ? f.teileName(p.name).vor : ''; }],
    nachname: [['Nachname', 'Nachname'], function (s, p) { var f = F(); return f ? f.teileName(p.name).nach : ''; }],
    famname: [['Familienname, Vorname', 'Nachname, Vorname'], function (s, p) { var f = F(), x = f ? f.teileName(p.name) : { vor: '', nach: '' }; return x.nach ? x.nach + (x.vor ? ', ' + x.vor : '') : ''; }],
    geb: [['Geburtsdatum', 'Geburtstag'], function (s, p) { return String(p.geb || '').trim(); }],
    strasse: [['Straße', 'Straße'], function (s, p) { var f = F(); return f ? f.teileStrasse(p.strasse).str : ''; }],
    hausnr: [['Hausnummer', 'Haus-Nummer'], function (s, p) { var f = F(); return f ? f.teileStrasse(p.strasse).nr : ''; }],
    plz: [['Postleitzahl', 'Post-Leit-Zahl'], function (s, p) { var f = F(); return f ? f.teileOrt(p.ort).plz : ''; }],
    ort: [['Wohnort', 'Wohn-Ort'], function (s, p) { var f = F(); return f ? f.teileOrt(p.ort).ort : ''; }],
    anschrift: [['Anschrift', 'Adresse'], function (s, p) { var a = String(p.strasse || '').trim(), o = String(p.ort || '').trim(); return a && o ? a + ', ' + o : ''; }],
    tel: [['Telefon', 'Telefon'], function (s, p) { return String(p.tel || '').trim(); }],
    personen: [['Personen im Haushalt laut Check', 'Personen im Haushalt'], function (s) { if (!s.adults && !s.kids && !s.young) return ''; return String(hz(s).personen); }],
    miete: [['Miete im Monat mit Nebenkosten und Heizung', 'Miete im Monat mit allen Kosten'], function (s) { return n(s.miete) ? euro(n(s.miete)) : ''; }, '€'],
    heizkosten: [['Davon Heizkosten im Monat', 'Davon Heiz-Kosten'], function (s) { return n(s.heizkosten) && n(s.heizkosten) < n(s.miete) ? euro(n(s.heizkosten)) : ''; }, '€'],
    warmwasser: [['Warmwasser', 'Warmes Wasser'], function (s) { return s.warmwasser ? 'dezentral (Boiler oder Durchlauferhitzer)' : ''; }],
    auto: [['Wert des Autos (ungefähr)', 'Wert vom Auto (ungefähr)'], function (s) { return n(s.autoWert) ? euro(n(s.autoWert)) : ''; }, '€'],
    lohn1: [['Dein Lohn brutto im Monat', 'Dein Lohn vor Abzügen'], function (s) { return lohn(s, 1); }, '€'],
    lohn2: [['Lohn brutto im Monat (Partner/in)', 'Lohn vom Partner vor Abzügen'], function (s) { return s.adults === 2 ? lohn(s, 2) : ''; }, '€'],
    entbindung: [['Voraussichtlicher Entbindungstermin', 'Geburts-Termin'], function () { return ''; }] // fragt der Check nicht ab: bleibt leer
  };
  function werte(s, p) {
    s = s || {}; p = p || {};
    var o = {};
    Object.keys(WERTE).forEach(function (k) { var v = ''; try { v = WERTE[k][1](s, p) || ''; } catch (e) { v = ''; } if (v) o[k] = v; });
    return o;
  }
  // Abschnitte nur zeigen, wenn sie nach den Angaben gebraucht werden (ohne Check: immer)
  var BEDINGUNG = {
    miete: function (s) { return !s || s.miete === '' || s.miete == null || n(s.miete) > 0 || s.wohnart === 'eigentum'; },
    mitPersonen: function (s) { return !s || !(s.adults || s.kids || s.young) || hz(s).personen > 1; }
  };

  // Aufbereitete Hilfe für einen Antrag: Abschnitte gefiltert, Werte eingesetzt, Formularseite je Land
  function plan(id, s, p) {
    var a = D && D.ANTRAEGE[id]; if (!a) return null;
    var w = werte(s, p), land = (s && s.bundesland) || '';
    var fl = a.land && a.land[land] && a.land[land] !== true ? a.land[land] : a.formular;
    var mitCheck = !!(s && (s.adults || s.kids || s.miete));
    return {
      id: id, a: a, formular: fl,
      landPasst: !a.land || !land || !!a.land[land],
      abschnitte: a.abschnitte.filter(function (ab) { return !ab.wenn || !mitCheck || BEDINGUNG[ab.wenn](s); }).map(function (ab) {
        return { ab: ab, fragen: ab.fragen.map(function (f) { return { f: f, werte: (f.felder || []).filter(function (x) { return w[x.w]; }).map(function (x) { return { w: x.w, wert: w[x.w], pdf: x.pdf || '' }; }) }; }) };
      })
    };
  }
  // Für Punkt 10: alle zugeordneten PDF-Felder mit Wert, je Vordruck (z. B. HA, KDU, EK, VM)
  function pdfFelder(id, s, p) {
    var a = D && D.ANTRAEGE[id]; if (!a) return [];
    var w = werte(s, p), aus = [];
    a.abschnitte.forEach(function (ab) { ab.fragen.forEach(function (f) { (f.felder || []).forEach(function (x) {
      if (x.pdf && w[x.w] && !aus.some(function (y) { return y.vordruck === ab.vordruck && y.feld === x.pdf; })) aus.push({ vordruck: ab.vordruck, feld: x.pdf, wert: w[x.w], w: x.w });
    }); }); });
    return aus;
  }
  // Leistungs-ID (src/rules.js) oder Formular-ID (src/formulare.js) → Antrag
  var ZU = { ggeld: 'ggeld', wohngeld: 'wohngeld', wg: 'wohngeld', kiz: 'kiz', pflege: 'pflege', gsa: 'gsa' };
  function fuer(x) { return ZU[x] || null; }

  // =====================================================================
  // Oberfläche (Blatt wie die Antragsmappe)
  // =====================================================================
  var ctx = null, aktiv = null, mappeWar = false, sek = null, vgId = null;
  // Vorgang, in dem das Blatt geöffnet wurde (Prüfer-Fund 13.12.2026, Fehlerart „Offene Blätter beim Vorgangswechsel“): gehört der
  // geöffnete Vorgang nicht mehr dazu, schließt das Blatt, statt Werte eines anderen Vorgangs zu zeigen
  function vorgang() { try { return ctx && ctx.vorgang ? String(ctx.vorgang() || '') : ''; } catch (e) { return ''; } }
  var UI = {
    h: ['Antrag ausfüllen', 'Antrag ausfüllen'], // gleicher Name wie die Startkachel dw.antrag (Übersichtlichkeit Ü5, David 25.12.2026)
    wahlT: ['SoLo erklärt das amtliche Formular Abschnitt für Abschnitt. Ausfüllen und unterschreiben musst du selbst.', 'SoLo erklärt das Formular Schritt für Schritt. Du füllst es selbst aus. Du unterschreibst selbst.'],
    wahlH: ['Für welchen Antrag?', 'Für welchen Antrag?'],
    passt: ['passt laut deinem Check', 'passt zu deinem Check'],
    jetzt: ['Das zählt jetzt', 'Das ist jetzt wichtig'],
    anlagen: ['Diese Formulare brauchst du laut deinen Angaben', 'Diese Blätter brauchst du'],
    abschnitte: ['Das Formular Abschnitt für Abschnitt', 'Das Formular Schritt für Schritt'],
    mehr: ['Unterlagen und typische Fehler', 'Papiere und häufige Fehler'],
    unterlage: ['Unterlage', 'Papiere'],
    fehler: ['Typischer Fehler', 'Häufiger Fehler'],
    quelle: ['Quelle', 'Quelle'],
    stand: ['Stand', 'Stand'],
    fassung: ['Erklärt nach', 'Erklärt nach'],
    werte: ['Aus deinem Check zum Abschreiben (bitte prüfen)', 'Aus deinem Check (bitte prüfen)'],
    nr: ['Nr.', 'Nr.'],
    andere: ['Anderer Antrag', 'Anderer Antrag']
  };
  function einf() { return !!(ctx && ctx.einfach && ctx.einfach() && sprache() === 'de'); }
  function sprache() { return ctx && ctx.lang ? ctx.lang() : 'de'; }
  function tx(x) { return Array.isArray(x) ? (einf() && x[1] ? x[1] : x[0]) : String(x == null ? '' : x); }
  // Übersetzung zum Schlüssel k (afh.*), sonst Deutsch bzw. Einfache Sprache
  function tk(k, x) { var l = sprache(), d = l !== 'de' && typeof I18N !== 'undefined' && I18N[l]; return d && typeof d[k] === 'string' ? d[k] : tx(x); }
  function uebersetzt() { var l = sprache(); return l !== 'de' && typeof I18N !== 'undefined' && !!I18N[l] && typeof I18N[l]['afh.ui.h'] === 'string'; }
  function ui(k) { return tk('afh.ui.' + k, UI[k]); }
  function label(w) { return WERTE[w] ? tk('afh.w.' + w, WERTE[w][0]) : w; }
  // Alle sichtbaren Texte mit Schlüssel: { 'afh.…': [Deutsch, Einfach] } (Prüfung der Übersetzungen: test/test-ausfuellhilfe-sprachen.js)
  function texte() {
    var o = {}, s = function (k, x) { if (x != null) o[k] = Array.isArray(x) ? x : [x]; };
    Object.keys(UI).forEach(function (k) { s('afh.ui.' + k, UI[k]); });
    Object.keys(WERTE).forEach(function (k) { s('afh.w.' + k, WERTE[k][0]); });
    D.REIHENFOLGE.forEach(function (id) {
      var a = D.ANTRAEGE[id], p = 'afh.' + id + '.';
      s(p + 'titel', a.titel); s(p + 'stelle', a.stelle); if (a.online) s(p + 'online', a.online.text); s(p + 'keinVordruck', a.keinVordruck); s(p + 'landHinweis', a.landHinweis);
      a.jetzt.forEach(function (j, i) { s(p + 'jetzt.' + i, j.t); });
      a.abschnitte.forEach(function (ab) {
        s(p + ab.id + '.titel', ab.titel);
        ab.fragen.forEach(function (f) { var q = p + ab.id + '.' + f.id + '.'; s(q + 'titel', f.titel); s(q + 'was', f.was); s(q + 'unterlage', f.unterlage); s(q + 'fehler', f.fehler); });
      });
    });
    return o;
  }
  function t(k) { return ctx && ctx.t ? ctx.t(k) : k; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function link(url, text, cls) { var a = el('a', cls || '', text); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; }
  function quelleEl(keys) {
    var p = el('p', 'small muted afh-quelle');
    p.appendChild(document.createTextNode(ui('quelle') + ': '));
    (keys || []).forEach(function (k, i) {
      var q = D.QUELLEN[k]; if (!q) return;
      if (i) p.appendChild(document.createTextNode('; '));
      var ql = link(q.url, q.titel); ql.setAttribute('lang', 'de'); p.appendChild(ql); // Quellen bleiben deutsch
      p.appendChild(document.createTextNode(' (' + q.von + ', ' + ui('stand') + ' ' + q.stand + ')'));
    });
    return p;
  }

  function blatt() {
    if (sek) return sek;
    sek = document.getElementById('afh');
    if (!sek) {
      sek = el('section', 'afh'); sek.id = 'afh'; sek.hidden = true; sek.setAttribute('aria-labelledby', 'h-afh');
      var m = document.getElementById('mappe'), app = document.getElementById('app') || document.body;
      if (m && m.parentNode) m.parentNode.insertBefore(sek, m.nextSibling); else app.appendChild(sek);
    }
    return sek;
  }
  function render(fokus) {
    if (vgId !== null && vorgang() !== vgId) { zuruecksetzen(); return; }
    var s = blatt(); s.textContent = '';
    var kopf = typeof Navigation !== 'undefined' && Navigation.kopf ? Navigation.kopf(document, t, { id: 'afhClose' }) : knopf('linkbtn', '← ' + t('nav.zurueck'), schliessen);
    kopf.classList.add('no-print'); s.appendChild(kopf);
    var inhalt = el('div', 'afh-inhalt');
    var de = sprache() !== 'de' && !uebersetzt();
    if (de) { inhalt.setAttribute('lang', 'de'); inhalt.setAttribute('dir', 'ltr'); var nd = el('p', 'small afh-nurde', t('pu.nurDe')); s.appendChild(nd); }
    s.appendChild(inhalt);
    if (!aktiv) wahlRender(inhalt); else antragRender(inhalt);
    if (fokus) { var h = s.querySelector('h2'); if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) { h.focus(); } } }
  }
  function wahlRender(box) {
    var h = el('h2', '', ui('h')); h.id = 'h-afh'; box.appendChild(h);
    box.appendChild(el('p', '', ui('wahlT')));
    box.appendChild(el('h3', 'lab', ui('wahlH')));
    var passt = ctx && ctx.passend ? ctx.passend() : [];
    var liste = el('div', 'weg-liste afh-wahl');
    D.REIHENFOLGE.slice().sort(function (a, b) { return (passt.indexOf(b) >= 0) - (passt.indexOf(a) >= 0); }).forEach(function (id) {
      var a = D.ANTRAEGE[id];
      var b = knopf('weg afh-karte', null, function () { oeffnen(id); });
      b.setAttribute('data-afh-wahl', id);
      var tw = el('span', 'weg-txt'); tw.appendChild(el('b', '', tk('afh.' + id + '.titel', a.titel))); tw.appendChild(el('span', '', tk('afh.' + id + '.stelle', a.stelle)));
      if (passt.indexOf(id) >= 0) tw.appendChild(el('span', 'afh-passt', ui('passt')));
      b.appendChild(tw); liste.appendChild(b);
    });
    box.appendChild(liste);
  }
  function kopieren(wert, msg) {
    var ok = function () { msg.textContent = t('sc.kopiert'); }, nein = function () { msg.textContent = t('f.copyFail') + ' ' + wert; };
    try { if (ctx && ctx.kopieren) ctx.kopieren(wert, function (g) { (g ? ok : nein)(); }); else nein(); } catch (e) { nein(); }
  }
  function antragRender(box) {
    var s = ctx && ctx.state ? ctx.state() : {}, p = ctx && ctx.person ? ctx.person() : {};
    var pl = plan(aktiv, ctx && ctx.started && !ctx.started() ? {} : s, p), a = pl.a, pk = 'afh.' + aktiv + '.';
    var h = el('h2', '', tk(pk + 'titel', a.titel)); h.id = 'h-afh'; box.appendChild(h);
    box.appendChild(el('p', '', tk(pk + 'stelle', a.stelle)));
    // Karte „Das zählt jetzt“: wichtigste Punkte, amtliches Formular, Fassung
    var k = el('div', 'card afh-jetzt'); k.setAttribute('data-afh-jetzt', aktiv);
    k.appendChild(el('h3', '', ui('jetzt')));
    var ul = el('ul', 'afh-liste');
    a.jetzt.forEach(function (j, i) { var li = el('li', '', tk(pk + 'jetzt.' + i, j.t)); ul.appendChild(li); });
    k.appendChild(ul);
    if (a.keinVordruck) k.appendChild(el('p', 'small', tk(pk + 'keinVordruck', a.keinVordruck)));
    if (!pl.landPasst && a.landHinweis) k.appendChild(el('p', 'small warn afh-land', tk(pk + 'landHinweis', a.landHinweis)));
    var fp = el('p', 'form-link'); fp.appendChild(link(pl.formular.url, t('f.formsLink'), 'btn')); k.appendChild(fp);
    if (a.online && (!a.online.nurLand || !(s && s.bundesland) || s.bundesland === a.online.nurLand)) { var op = el('p', 'small'); op.appendChild(link(a.online.url, tk(pk + 'online', a.online.text))); k.appendChild(op); }
    var vd = Object.keys(a.vordrucke).map(function (x) { return a.vordrucke[x].name + ' ' + a.vordrucke[x].stand; });
    if (vd.length) k.appendChild(el('p', 'small muted afh-fassung', ui('fassung') + ': ' + vd.join(', ')));
    var qs = []; a.jetzt.forEach(function (j) { j.q.forEach(function (x) { if (qs.indexOf(x) < 0) qs.push(x); }); }); if (qs.indexOf(pl.formular.q) < 0) qs.push(pl.formular.q);
    k.appendChild(quelleEl(qs));
    box.appendChild(k);
    // Anlagen nach den Angaben (aus der Antragsmappe, src/formulare.js; schon geprüfte Texte)
    var anl = ctx && ctx.anlagen ? ctx.anlagen(aktiv) : null;
    if (anl && anl.length) {
      var ak = el('details', 'card afh-anlagen'); ak.appendChild(el('summary', '', ui('anlagen')));
      var aul = el('ul', 'afh-liste'); anl.forEach(function (x) { aul.appendChild(el('li', '', x)); }); ak.appendChild(aul); box.appendChild(ak);
    }
    if (ctx && ctx.started && !ctx.started()) box.appendChild(el('p', 'hint afh-tipp', t('sc.tipp')));
    box.appendChild(el('h3', 'lab', ui('abschnitte')));
    pl.abschnitte.forEach(function (x) {
      var d = el('details', 'card afh-abschnitt'); d.setAttribute('data-afh-abschnitt', x.ab.id);
      var ak2 = pk + x.ab.id + '.';
      var su = el('summary'); su.appendChild(el('span', 'afh-ab-titel', tk(ak2 + 'titel', x.ab.titel)));
      var vdx = a.vordrucke[x.ab.vordruck];
      su.appendChild(el('span', 'small muted afh-ab-nr', (vdx ? vdx.name + ', ' : '') + x.ab.nr));
      d.appendChild(su);
      x.fragen.forEach(function (fx) { d.appendChild(frageEl(fx, ak2 + fx.f.id + '.')); });
      box.appendChild(d);
    });
    var zur = el('p', 'btns'); zur.appendChild(knopf('btn ghost', ui('andere'), function () { aktiv = null; render(true); })); box.appendChild(zur);
  }
  function frageEl(fx, fk) {
    var f = fx.f, w = el('div', 'afh-frage'); w.setAttribute('data-afh-frage', f.id);
    w.appendChild(el('h4', '', (f.nr && f.nr !== '–' ? ui('nr') + ' ' + f.nr + ': ' : '') + tk(fk + 'titel', f.titel)));
    w.appendChild(el('p', '', tk(fk + 'was', f.was)));
    if (fx.werte.length) {
      var wl = el('div', 'afh-werte'); wl.appendChild(el('p', 'small afh-werte-h', ui('werte')));
      fx.werte.forEach(function (v) {
        var z = el('div', 'afh-wert'); z.setAttribute('data-afh-wert', v.w); if (v.pdf) z.setAttribute('data-pdf', v.pdf);
        z.appendChild(el('span', 'afh-wert-lab', label(v.w) + ':'));
        var b = el('bdi', 'afh-wert-v', v.wert + (WERTE[v.w][2] ? ' ' + WERTE[v.w][2] : '')); b.setAttribute('dir', 'ltr'); b.setAttribute('lang', 'de'); z.appendChild(b);
        var msg = el('p', 'small sc-kopiert'); msg.setAttribute('role', 'status');
        var kb = knopf('btn ghost sc-kopie', t('sc.copy'), function () { kopieren(v.wert, msg); }); kb.setAttribute('data-afh-kopie', v.w);
        z.appendChild(kb); z.appendChild(msg); wl.appendChild(z);
      });
      w.appendChild(wl);
    }
    if (f.unterlage || f.fehler) {
      var m = el('details', 'mehr'); m.appendChild(el('summary', '', ui('mehr')));
      if (f.unterlage) { var pu = el('p'); pu.appendChild(el('b', '', ui('unterlage') + ': ')); pu.appendChild(document.createTextNode(tk(fk + 'unterlage', f.unterlage))); m.appendChild(pu); }
      if (f.fehler) { var pf = el('p'); pf.appendChild(el('b', '', ui('fehler') + ': ')); pf.appendChild(document.createTextNode(tk(fk + 'fehler', f.fehler))); m.appendChild(pf); }
      w.appendChild(m);
    }
    w.appendChild(quelleEl(f.q));
    return w;
  }

  function offen() { return !!(sek && !sek.hidden); }
  function oeffnen(id) {
    if (!ctx) return;
    aktiv = id && D.ANTRAEGE[fuer(id) || id] ? (fuer(id) || id) : null;
    var s = blatt(), m = document.getElementById('mappe'), app = document.getElementById('app');
    vgId = vorgang();
    if (s.hidden) { mappeWar = !!(m && !m.hidden); if (m) m.hidden = true; }
    s.hidden = false; if (app) app.classList.add('pm');
    render(true);
    try { window.scrollTo(0, 0); } catch (e) {}
  }
  function schliessen() {
    if (!sek || sek.hidden) return;
    sek.hidden = true;
    var m = document.getElementById('mappe'), app = document.getElementById('app');
    if (mappeWar && m) m.hidden = false; else if (app && (!m || m.hidden)) app.classList.remove('pm');
    mappeWar = false;
  }
  // Vorgangswechsel, neuer Vorgang, Löschen, Sperre, Ansichtswechsel: Blatt zu, Inhalt (Werte aus dem Check) verwerfen, nicht in die Mappe zurück
  function zuruecksetzen() {
    mappeWar = false;
    if (sek) { var app = document.getElementById('app'), m = document.getElementById('mappe'); if (!sek.hidden) { sek.hidden = true; if (app && (!m || m.hidden)) app.classList.remove('pm'); } sek.textContent = ''; }
    aktiv = null; vgId = null;
  }
  function neuZeichnen() { if (offen()) render(false); }
  // Einstieg in einer Karte (Brief „Antragsformular“: #scan bzw. #afStart) → Auswahl. In #afStart heißt der Knopf „Selbst ausfüllen, SoLo erklärt das Formular“:
  // „Antragsformular“ steht dort schon als Überschrift, und der Hauptweg ist „Antrag ausfüllen lassen“ (Fund 27.12.2026, Test [af-start])
  function einstieg(ziel) {
    if (!ziel || ziel.querySelector('[data-afh-einstieg]')) return;
    var k = ziel.id === 'afStart' ? 'af.start.selbst' : 'briefe.formular', b = knopf('btn ghost afh-einstieg', t(k), function () { oeffnen(null); });
    b.setAttribute('data-afh-einstieg', ''); b.setAttribute('data-t', k);
    var box = el('div', 'btns afh-einstieg-box'); box.appendChild(b);
    var h = ziel.querySelector('h2'), c = ziel.querySelector('.card');
    if (h && h.parentNode === ziel) ziel.insertBefore(box, h.nextSibling); else (c || ziel).appendChild(box);
  }
  function init(c) { ctx = c; }

  return { init: init, oeffnen: oeffnen, schliessen: schliessen, zuruecksetzen: zuruecksetzen, offen: offen, sprache: neuZeichnen, einstieg: einstieg, fuer: fuer,
    werte: werte, plan: plan, pdfFelder: pdfFelder, texte: texte, WERTE: WERTE, BEDINGUNG: BEDINGUNG, UI: UI, DATEN: D };
})();
if (typeof module !== 'undefined') module.exports = Ausfuellhilfe;
