// Einbau des Antragswegs (src/antragsweg.js) in die App: Blatt über Antragsmappe oder „Meine Anträge“, Speicher je Vorgang, Vordrucke vom Amt.
// Auftrag David 25.12.2026. Wird erst beim ersten Öffnen geladen (src/antragsweg-lader.js); nur in SoLo Start.
//  - Speicher: lotse.akte und lotse.akte-privat (src/vorgaenge.js DATEN: verschlüsselt, PIN, kopiert und gelöscht mit dem Vorgang). Nichts davon
//    geht bei der Weitergabe mit. Geschrieben wird sofort und nur, solange derselbe Vorgang geöffnet ist wie beim Öffnen des Blatts.
//  - Vordrucke liefert SoLo nicht mit: Die Person lädt sie von der Amtsseite und wählt sie hier aus. Sie bleiben nur im Arbeitsspeicher, nur leere
//    Vordrucke in einer bekannten Fassung (PdfAusfuellen.erkennen) werden angenommen, beim Vorgangswechsel werden sie verworfen.
// ctx (src/app.js): { t, lang, vorgang(), laden(key, cb), schreiben(key, text|null) → false wenn nicht gespeichert, defekt(key, text), check() → { state, person } | null,
//   lib() → Promise<pdf-lib>, schrift() → Promise<{ schrift, fontkit }>, ausgeben(bytes, name) → Promise, scan (nur App) }
/* global Akte, Antragsweg, PdfAusfuellen, Formulare, Navigation */
/* exported AntragswegApp */
var AntragswegApp = (function () {
  'use strict';
  var AMT = /*AMTSSEITEN*/{}; // Vordruck → amtliches PDF (scripts/build.js aus src/ausfuellhilfe-daten.js QUELLEN)
  var NAME = { HA: 'Hauptantrag', WEP: 'Anlage WEP', KI: 'Anlage KI', KDU: 'Anlage KDU', EK: 'Anlage EK', VM: 'Anlage VM' };
  var WOZU = { HA: 'der Antrag selbst', WEP: 'für Personen ab 15 Jahren', KI: 'für Kinder unter 15 Jahren', KDU: 'Miete und Heizung', EK: 'Einkommen', VM: 'Vermögen' };
  var AKTE = 'lotse.akte', PRIVAT = 'lotse.akte-privat', MAX = 20 * 1024 * 1024;
  var ctx = null, sek = null, box = null, vgId = null, mappeWar = false, lauf = 0, holSeite = false;
  var da = {}, daVon = null; // gewählte Vordrucke { HA: Bytes … } und der Vorgang, in dem sie gewählt wurden

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function $(id) { return document.getElementById(id); }
  function heute() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function kopie(o) { return o == null ? null : JSON.parse(JSON.stringify(o)); }
  function gilt() { return vgId !== null && ctx.vorgang() === vgId; }

  // ---------- Speicher ----------
  function istObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  function lies(key, ok) {
    var v = null, o = null; ctx.laden(key, function (x) { v = x; });
    try { o = v ? JSON.parse(v) : null; } catch (e) { o = null; }
    if (o && ok(o)) return o;
    if (v && key === AKTE) ctx.defekt(key, v); // nicht lesbar: sichern statt überschreiben
    return null;
  }
  function akteOk(o) { return istObj(o) && Array.isArray(o.personen) && o.personen.length > 0 && o.personen.every(istObj); }
  function privatOk(o) { return istObj(o) && (o.personen == null || istObj(o.personen)); }
  function schreibe(key, o) { if (gilt()) ctx.schreiben(key, o == null ? null : JSON.stringify(o)); }

  // ---------- Blatt ----------
  function blatt() {
    if (sek) return sek;
    sek = el('section'); sek.id = 'aw'; sek.hidden = true; sek.setAttribute('aria-label', ctx.t('ant.ausfuellen'));
    var m = $('mappe'), app = $('app') || document.body;
    if (m && m.parentNode) m.parentNode.insertBefore(sek, m.nextSibling); else app.appendChild(sek);
    return sek;
  }
  function geruest() {
    var s = blatt(); s.textContent = '';
    var k = Navigation.kopf(document, ctx.t, { id: 'awClose' }); k.classList.add('no-print'); s.appendChild(k);
    if (ctx.lang() !== 'de') s.appendChild(el('p', 'small aw-nurde', ctx.t('ant.nurDe')));
    box = el('div', 'aw'); box.lang = 'de'; box.dir = 'ltr'; s.appendChild(box); // Fragen und Formulare sind deutsch
    var ende = el('p', 'aw-ende'); ende.lang = 'de'; ende.dir = 'ltr'; ende.appendChild(knopf('linkbtn', 'Aufhören. Alles ist gespeichert.', schliessen)); s.appendChild(ende);
  }
  function starten() {
    var akte = lies(AKTE, akteOk) || Akte.leer(), privat = lies(PRIVAT, privatOk), k = null, ch = ctx.check();
    k = {
      akte: akte, speichern: function (a) { schreibe(AKTE, a); },
      privat: privat, speichernPrivat: function (p) { k.privat = kopie(p); schreibe(PRIVAT, p); },
      tag: heute, vorgang: ctx.vorgang, kopf: true, vordrucke: holen, scan: ctx.scan || null,
      check: ch ? { state: ch.state, person: ch.person, teile: typeof Formulare !== 'undefined' ? Formulare : null } : null,
      pdf: { lib: ctx.lib, schrift: function () { return sonderzeichen(k) ? ctx.schrift() : Promise.resolve(null); }, vordruck: function (n) { return Promise.resolve(daVon === vgId && da[n] ? da[n] : null); }, ausgeben: ctx.ausgeben }
    };
    Antragsweg.oeffnen(box, k);
  }
  // Eigene Schrift (groß, im Browser aus dem Netz) nur bei Zeichen, die die eingebaute PDF-Schrift nicht kennt (z. B. ł, ğ, Kyrillisch)
  function sonderzeichen(k) { return /[^\u0000-\u007e\u00a0-\u00ff€]/.test(JSON.stringify([k.akte, k.privat])); }

  function oeffnen() {
    if (!ctx || !ctx.vorgang()) return;
    if (offen()) return;
    lauf++; holSeite = false; vgId = ctx.vorgang(); if (daVon !== vgId) { da = {}; daVon = vgId; }
    var m = $('mappe'), app = $('app');
    geruest(); mappeWar = !!(m && !m.hidden); if (m) m.hidden = true;
    sek.hidden = false; if (app) app.classList.add('pm');
    starten();
    try { window.scrollTo(0, 0); } catch (e) { /* ohne Fenster */ }
  }
  function offen() { return !!(sek && !sek.hidden); }
  function zu() { lauf++; holSeite = false; vgId = null; if (typeof Antragsweg !== 'undefined') Antragsweg.zuruecksetzen(); if (sek) { sek.hidden = true; sek.textContent = ''; } box = null; }
  function schliessen() {
    if (!offen()) return;
    zu(); var m = $('mappe'), app = $('app');
    if (mappeWar && m) { m.hidden = false; var b = m.querySelector('[data-aw-start]'); if (b) b.focus(); } else if (app && (!m || m.hidden)) app.classList.remove('pm');
    mappeWar = false; 
  }
  // Zurück-Knopf, Android-Taste, Wischen: erst eine Seite zurück, auf der ersten Seite und auf dem Paket schließen
  function zurueck() {
    if (!offen()) return;
    if (holSeite) { holSeite = false; lauf++; geruest(); starten(); return; }
    if (!Antragsweg.zurueck()) schliessen();
  }
  // Vorgangswechsel, Löschen, Sperre, Ansichtswechsel: Blatt zu, Angaben und Vordrucke vergessen (gespeichert ist schon alles)
  // vordruckeBehalten: nur die Ansicht wechselt, der Vorgang bleibt
  function zuruecksetzen(vordruckeBehalten) {
    var war = offen(), app = $('app'), m = $('mappe'); mappeWar = false; zu(); if (!vordruckeBehalten) { da = {}; daVon = null; }
    if (war && app && (!m || m.hidden)) app.classList.remove('pm');
  }

  // ---------- Seite „Formulare vom Amt holen“ ----------
  function fehlend(namen) { return namen.filter(function (n, i) { return namen.indexOf(n) === i && !(daVon === vgId && da[n]); }); }
  function holen(namen, weiter) {
    if (!fehlend(namen).length) return weiter();
    var alle = namen.filter(function (n, i) { return namen.indexOf(n) === i; });
    holSeite = true; lauf++; box.textContent = ''; box.className = 'aw';
    var h = el('h2', '', 'Formulare vom Amt holen'); h.tabIndex = -1; box.appendChild(h);
    box.appendChild(el('p', '', 'SoLo füllt die Original-Formulare der Arbeitsagentur aus. Lade sie einmal herunter und wähle sie dann hier aus.'));
    var k1 = el('div', 'aw-karte'); k1.appendChild(el('h3', '', '1. Herunterladen')); var ul = el('ul', 'aw-holen'); k1.appendChild(ul); box.appendChild(k1);
    var k2 = el('div', 'aw-karte'); k2.appendChild(el('h3', '', '2. Auswählen')); k2.appendChild(el('p', 'aw-klein', 'Du kannst alle auf einmal auswählen. Meist liegen sie im Ordner „Downloads“.'));
    var inp = el('input', 'vh'); inp.type = 'file'; inp.id = 'awDateien'; inp.multiple = true; inp.accept = 'application/pdf,.pdf'; inp.tabIndex = -1; inp.setAttribute('aria-hidden', 'true');
    k2.appendChild(inp); k2.appendChild(knopf('aw-chip aw-dateien', 'Dateien auswählen', function () { inp.value = ''; inp.click(); })); box.appendChild(k2);
    var m = el('p', 'aw-meldung'); m.setAttribute('role', 'status'); box.appendChild(m);
    var u = el('div', 'aw-unten'), los = knopf('aw-weiter', '', function () { holSeite = false; lauf++; weiter(); }); u.appendChild(los); box.appendChild(u);
    var liste = function () {
      ul.textContent = '';
      alle.forEach(function (n) {
        var li = el('li', da[n] ? 'da' : ''), t = el('span', 'aw-holen-t'); li.setAttribute('data-aw-vordruck', n);
        t.appendChild(el('b', '', NAME[n])); t.appendChild(el('span', 'aw-klein', da[n] ? '✓ ausgewählt' : WOZU[n])); li.appendChild(t);
        if (!da[n]) { var a = el('a', 'aw-chip', 'Herunterladen'); a.href = AMT[n]; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', NAME[n] + ' herunterladen'); li.appendChild(a); }
        ul.appendChild(li);
      });
      var f = fehlend(alle).length; los.hidden = f === alle.length; los.textContent = f ? 'Ohne die fehlenden weiter' : 'Jetzt ausfüllen';
      return f;
    };
    liste();
    inp.addEventListener('change', function () {
      var fl = [].slice.call(inp.files || []); if (!fl.length) return;
      var n = ++lauf, ok = function () { return n === lauf && holSeite && gilt(); }, nicht = []; m.textContent = 'Die Dateien werden geprüft …';
      ctx.lib().then(function (L) {
        return fl.reduce(function (vor, f) { return vor.then(function () {
          if (!ok()) return null;
          if (f.size > MAX) { nicht.push('„' + f.name + '“ ist zu groß.'); return null; }
          return bytes(f).then(function (b) { return PdfAusfuellen.lesen(L, b).then(function (r) {
            if (!ok()) return;
            var fa = r.felder && PdfAusfuellen.erkennen(r.felder);
            if (!fa || fa.antrag !== 'ggeld') nicht.push('„' + f.name + '“ kennt SoLo nicht. Vielleicht ist es ein anderes Formular oder eine neue Fassung.');
            else if (r.felder.some(function (x) { return x.voll; })) nicht.push('„' + f.name + '“ ist schon ausgefüllt. Lade das leere Formular noch einmal herunter.');
            else da[fa.vordruck] = b;
          }); }, function () { nicht.push('„' + f.name + '“ lässt sich nicht öffnen.'); });
        }); }, Promise.resolve());
      }).then(function () {
        if (!ok()) return; var f = liste();
        m.textContent = (f ? (f === 1 ? 'Ein Formular fehlt noch.' : f + ' Formulare fehlen noch.') : 'Alle Formulare sind da.') + (nicht.length ? ' ' + nicht.join(' ') : '');
        if (!f) los.focus({ preventScroll: true });
        try { m.scrollIntoView({ block: 'nearest' }); } catch (e) { /* alte WebView */ }
      }, function () { if (ok()) m.textContent = 'Das hat nicht geklappt. Prüfe deine Internetverbindung und versuch es noch einmal.'; });
    });
    h.focus({ preventScroll: true }); try { window.scrollTo(0, 0); } catch (e) { /* alte WebView */ }
    return null;
  }
  function bytes(f) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(new Uint8Array(r.result)); }; r.onerror = function () { rej(new Error('lesen')); }; r.readAsArrayBuffer(f); }); }

  function init(c) { ctx = c; }
  function text() { return ctx ? ctx.t('ant.ausfuellen') : ''; }
  // Sprachwechsel: Kopf und Hinweis neu, die Seite bleibt dieselbe (alles ist gespeichert)
  function sprache() { if (!offen() || holSeite) return; if (!gilt()) { zuruecksetzen(); return; } var s = Antragsweg.seite(); geruest(); starten(); if (s && s !== Antragsweg.seite()) Antragsweg.gehe(s); }
  return { init: init, text: text, oeffnen: oeffnen, schliessen: schliessen, zurueck: zurueck, zuruecksetzen: zuruecksetzen, offen: offen, sprache: sprache };
})();
