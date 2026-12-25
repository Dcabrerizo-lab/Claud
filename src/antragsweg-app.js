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
  // Je Antrag ein Eintrag. Weiterer Antrag (z. B. Kindergeld): Eintrag hier, id in KANN (src/antragsweg-lader.js), Quelldateien in scripts/build.js (antragswegCode).
  //  modul()    Seiten des Antrags: { oeffnen(box, k), zurueck(), zuruecksetzen(), seite(), gehe(seite) } wie src/antragsweg.js; die Akte ist für alle dieselbe
  //  stelle     Wortlaut auf der Seite „Formulare vom Amt holen“
  //  vordrucke  { KÜRZEL: [Name, wozu] }, Amtsseite aus AMT
  //  werkzeug() Promise mit dem PDF-Werkzeug (Jobcenter: pdf-lib; Formulare der Familienkasse brauchen später pdf.js mit XFA)
  //  pruefen(L, bytes) → Promise { vordruck } oder { grund: 'fremd' | 'voll' };  fuellen(L, bytes, fassung, eintraege, opt) → Promise<Bytes>
  var ANTRAEGE = {
    ggeld: {
      modul: function () { return Antragsweg; }, stelle: 'der Arbeitsagentur',
      vordrucke: { HA: ['Hauptantrag', 'der Antrag selbst'], WEP: ['Anlage WEP', 'für Personen ab 15 Jahren'], KI: ['Anlage KI', 'für Kinder unter 15 Jahren'], KDU: ['Anlage KDU', 'Miete und Heizung'], EK: ['Anlage EK', 'Einkommen'], VM: ['Anlage VM', 'Vermögen'] },
      werkzeug: function () { return ctx.lib(); },
      pruefen: function (L, b) {
        return PdfAusfuellen.lesen(L, b).then(function (r) {
          var fa = r.felder && PdfAusfuellen.erkennen(r.felder); if (!fa || fa.antrag !== 'ggeld') return { grund: 'fremd' };
          return r.felder.some(function (x) { return x.voll; }) ? { grund: 'voll' } : { vordruck: fa.vordruck };
        });
      },
      fuellen: function (L, b, fassung, eintraege, opt) { return PdfAusfuellen.fuellen(L, b, fassung, eintraege, opt); }
    }
  };
  var AKTE = 'lotse.akte', PRIVAT = 'lotse.akte-privat', MAX = 20 * 1024 * 1024;
  var ctx = null, sek = null, box = null, vgId = null, mappeWar = false, von = null, lauf = 0, holSeite = false, liestGerade = false;
  var antrag = null, antragId = ''; // geöffneter Eintrag aus ANTRAEGE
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
    if (v) ctx.defekt(key, v); // nicht lesbar: sichern statt überschreiben
    return null;
  }
  function akteOk(o) { return istObj(o) && Array.isArray(o.personen) && o.personen.length > 0 && o.personen.every(istObj); }
  function privatOk(o) { return istObj(o) && (o.personen == null || istObj(o.personen)); }
  function schreibe(key, o) { if (!gilt()) return; var ok = ctx.schreiben(key, o == null ? null : JSON.stringify(o)); stand(ok); }
  // Ehrlich sagen, ob wirklich gespeichert ist (Speicher voll oder gesperrt): erst nach dem Schreiben, nur der neueste Lauf
  var standNr = 0;
  function stand(ok) {
    var n = ++standNr; return Promise.resolve(ok === false ? false : ctx.gespeichert()).catch(function () { return false; }).then(function (gut) {
      var e = sek && sek.querySelector('.aw-stand'); if (n !== standNr || !e || !gilt()) return gut;
      e.textContent = gut ? 'Alles ist gespeichert.' : 'Achtung: Deine Angaben ließen sich nicht speichern. Vielleicht ist der Speicher des Geräts voll. Mach Platz frei, bevor du aufhörst.'; e.classList.toggle('aw-nicht', !gut); return gut;
    });
  }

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
    var ende = el('p', 'aw-ende'); ende.lang = 'de'; ende.dir = 'ltr'; ende.appendChild(knopf('linkbtn', 'Aufhören und später weitermachen', schliessen)); var st = el('span', 'small aw-stand'); st.setAttribute('role', 'status'); ende.appendChild(st); s.appendChild(ende); stand(true);
  }
  function starten() {
    var akte = lies(AKTE, akteOk) || Akte.leer(), privat = lies(PRIVAT, privatOk), k = null, ch = ctx.check();
    k = {
      akte: akte, speichern: function (a) { schreibe(AKTE, a); },
      privat: privat, speichernPrivat: function (p) { k.privat = kopie(p); schreibe(PRIVAT, p); },
      tag: heute, vorgang: ctx.vorgang, kopf: true, vordrucke: holen, scan: ctx.scan || null,
      check: ch ? { state: ch.state, person: ch.person, teile: typeof Formulare !== 'undefined' ? Formulare : null } : null,
      pdf: { lib: antrag.werkzeug, fuellen: antrag.fuellen, schrift: function () { return sonderzeichen(k) ? ctx.schrift() : Promise.resolve(null); }, vordruck: function (n) { return Promise.resolve(daVon === vgId && da[n] ? da[n] : null); }, ausgeben: ctx.ausgeben }
    };
    antrag.modul().oeffnen(box, k);
  }
  // Eigene Schrift (groß, im Browser aus dem Netz) nur bei Zeichen, die die eingebaute PDF-Schrift nicht kennt (z. B. ł, ğ, Kyrillisch)
  function sonderzeichen(k) { return /[^\u0000-\u007e\u00a0-\u00ff€]/.test(JSON.stringify([k.akte, k.privat])); }

  function oeffnen(id) {
    var neu = Object.prototype.hasOwnProperty.call(ANTRAEGE, id || 'ggeld') ? id || 'ggeld' : '';
    if (!neu || !ctx || !ctx.vorgang() || offen()) return;
    antragId = neu; antrag = ANTRAEGE[neu];
    lauf++; holSeite = false; vgId = ctx.vorgang(); if (daVon !== vgId) { da = {}; daVon = vgId; }
    var m = $('mappe'), app = $('app'); von = document.activeElement;
    geruest(); mappeWar = !!(m && !m.hidden); if (m) m.hidden = true;
    sek.hidden = false; if (app) app.classList.add('pm');
    starten();
    try { window.scrollTo(0, 0); } catch (e) { /* ohne Fenster */ }
  }
  function offen() { return !!(sek && !sek.hidden); }
  function zu() { lauf++; holSeite = false; liestGerade = false; vgId = null; if (antrag) antrag.modul().zuruecksetzen(); if (sek) { sek.hidden = true; sek.textContent = ''; } box = null; }
  function schliessen() {
    if (!offen()) return;
    zu(); var m = $('mappe'), app = $('app');
    if (mappeWar && m) { m.hidden = false; var b = m.querySelector('[data-aw-start="' + antragId + '"]'); if (b) b.focus(); } else if (app && (!m || m.hidden)) app.classList.remove('pm');
    if (!mappeWar) { var z = von && von.isConnected && von !== document.body ? von : document.querySelector('#ant-' + antragId + ' .ant-ausfuellen'); if (z) z.focus(); } // Fokus dorthin zurück, wo der Weg begann
    von = null; mappeWar = false; 
  }
  // Zurück-Knopf, Android-Taste, Wischen: erst eine Seite zurück, auf der ersten Seite und auf dem Paket schließen
  function zurueck() {
    if (!offen()) return;
    if (holSeite) { holSeite = false; liestGerade = false; lauf++; geruest(); starten(); return; }
    if (!antrag.modul().zurueck()) schliessen();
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
    box.appendChild(el('p', '', 'SoLo füllt die Original-Formulare ' + antrag.stelle + ' aus. Lade sie einmal herunter und wähle sie dann hier aus.'));
    var k1 = el('div', 'aw-karte'); k1.appendChild(el('h3', '', '1. Herunterladen')); var ul = el('ul', 'aw-holen'); k1.appendChild(ul); box.appendChild(k1);
    var k2 = el('div', 'aw-karte'); k2.appendChild(el('h3', '', '2. Auswählen')); k2.appendChild(el('p', 'aw-klein', 'Du kannst alle auf einmal auswählen. Meist liegen sie im Ordner „Downloads“.'));
    var pin = ctx.sperrMinuten(); if (pin) k1.appendChild(el('p', 'aw-klein aw-pin', 'Deine PIN-Sperre: Bist du länger als ' + pin + ' Minuten woanders, sperrt sich SoLo. Deine Angaben bleiben gespeichert, die ausgewählten Dateien wählst du danach noch einmal.'));
    var inp = el('input', 'vh'); inp.type = 'file'; inp.id = 'awDateien'; inp.multiple = true; inp.accept = 'application/pdf,.pdf'; inp.tabIndex = -1; inp.setAttribute('aria-hidden', 'true');
    k2.appendChild(inp); k2.appendChild(knopf('aw-chip aw-dateien', 'Dateien auswählen', function () { inp.value = ''; inp.click(); })); box.appendChild(k2);
    var m = el('p', 'aw-meldung'); m.setAttribute('role', 'status'); box.appendChild(m);
    var u = el('div', 'aw-unten'), los = knopf('aw-weiter', '', function () { holSeite = false; liestGerade = false; lauf++; weiter(); }); u.appendChild(los); box.appendChild(u);
    var liste = function () {
      ul.textContent = '';
      alle.forEach(function (n) {
        var li = el('li', da[n] ? 'da' : ''), t = el('span', 'aw-holen-t'); li.setAttribute('data-aw-vordruck', n);
        t.appendChild(el('b', '', antrag.vordrucke[n][0])); t.appendChild(el('span', 'aw-klein', da[n] ? '✓ ausgewählt' : antrag.vordrucke[n][1])); li.appendChild(t);
        if (!da[n]) { var a = el('a', 'aw-chip', 'Herunterladen'); a.href = AMT[n]; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', antrag.vordrucke[n][0] + ' herunterladen'); li.appendChild(a); }
        ul.appendChild(li);
      });
      var f = fehlend(alle).length; los.hidden = f === alle.length; los.textContent = f ? 'Ohne die fehlenden weiter' : 'Jetzt ausfüllen';
      return f;
    };
    liste();
    inp.addEventListener('change', function () {
      var fl = [].slice.call(inp.files || []); if (!fl.length) return;
      var n = ++lauf, ok = function () { return n === lauf && holSeite && gilt(); }, nicht = [], unnoetig = []; m.textContent = 'Die Dateien werden geprüft …'; liestGerade = true;
      antrag.werkzeug().then(function (L) {
        return fl.reduce(function (vor, f) { return vor.then(function () {
          if (!ok()) return null;
          if (f.size > MAX) { nicht.push('„' + f.name + '“ ist zu groß.'); return null; }
          return bytes(f).then(function (b) { return antrag.pruefen(L, b).then(function (r) {
            if (!ok()) return;
            if (r.grund === 'fremd') nicht.push('„' + f.name + '“ kennt SoLo nicht. Vielleicht ist es ein anderes Formular oder eine neue Fassung.');
            else if (r.grund) nicht.push('„' + f.name + '“ ist schon ausgefüllt. Lade das leere Formular noch einmal herunter.');
            else if (alle.indexOf(r.vordruck) < 0) unnoetig.push(antrag.vordrucke[r.vordruck][0]);
            else da[r.vordruck] = b;
          }); }, function () { nicht.push('„' + f.name + '“ lässt sich nicht öffnen.'); });
        }); }, Promise.resolve());
      }).then(function () {
        if (!ok()) return; liestGerade = false; var f = liste();
        m.textContent = (f ? (f === 1 ? 'Ein Formular fehlt noch.' : f + ' Formulare fehlen noch.') : 'Alle Formulare sind da.') + (nicht.length ? ' ' + nicht.join(' ') : '') + (unnoetig.length ? ' Für deinen Haushalt nicht nötig: ' + unnoetig.join(', ') + '.' : '');
        if (!f) los.focus({ preventScroll: true });
        try { m.scrollIntoView({ block: 'nearest' }); } catch (e) { /* alte WebView */ }
      }, function () { if (!ok()) return; liestGerade = false; m.textContent = 'Das hat nicht geklappt. Prüfe deine Internetverbindung und versuch es noch einmal.'; });
    });
    h.focus({ preventScroll: true }); try { window.scrollTo(0, 0); } catch (e) { /* alte WebView */ }
    return null;
  }
  function bytes(f) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(new Uint8Array(r.result)); }; r.onerror = function () { rej(new Error('lesen')); }; r.readAsArrayBuffer(f); }); }

  function init(c) { ctx = c; }
  function text() { return ctx ? ctx.t('ant.ausfuellen') : ''; }
  // Sprachwechsel: Kopf und Hinweis neu, die Seite bleibt dieselbe (alles ist gespeichert)
  function sprache() { if (!offen() || holSeite) return; if (!gilt()) { zuruecksetzen(); return; } var w = antrag.modul(), s = w.seite(); geruest(); starten(); if (s && s !== w.seite()) w.gehe(s); }
  return { init: init, text: text, nichtMit: function () { return lies(AKTE, akteOk) ? ctx.t('ant.nichtMit') : ''; }, oeffnen: oeffnen, schliessen: schliessen, zurueck: zurueck, zuruecksetzen: zuruecksetzen, offen: offen, liest: function () { return liestGerade; }, kann: function (id) { return Object.prototype.hasOwnProperty.call(ANTRAEGE, id); }, ANTRAEGE: ANTRAEGE, sprache: sprache };
})();
