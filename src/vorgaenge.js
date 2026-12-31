// Vorgänge (Haushalte): mehrere gespeicherte Angaben auf dem Gerät. Läuft in der App und in Node (Tests).
// Die Angaben des geöffneten Vorgangs stehen unter den bisherigen Schlüsseln (lotse.state, lotse.einfach, lotse.pflegecheck, lotse.pfaendung);
// die übrigen Vorgänge und die Namen stehen unter lotse.vorgaenge. Verschlüsselt wird darunter: src/geraet.js (Geräteschlüssel, AES-GCM).
// Keine PIN (Entscheidung David 28.12.2026: „Kein PIN. Den komplett aus der Software raus.“). Angaben aus älteren Testfassungen, die mit einer PIN
// verschlüsselt sind, lassen sich nicht mehr öffnen: Sie bleiben unangetastet liegen, opt.alteFassung meldet es, gelöscht wird nur auf Wunsch. Test [ohne-pin-alt]
const Vorgaenge = (function () {
  // Krypto-Bausteine aus src/krypto.js (in der App davor eingebunden, in Node per require)
  var K = typeof Krypto !== 'undefined' ? Krypto : require('./krypto.js');
  var SCHLUESSEL = 'lotse.vorgaenge';
  var DATEN = ['lotse.state', 'lotse.einfach', 'lotse.pflegecheck', 'lotse.pfaendung', 'lotse.haushalt', 'lotse.haken', 'lotse.ausziehen', 'lotse.fristliste', 'lotse.schulden', 'lotse.beratung-haken', 'lotse.klient-blatt', 'lotse.antraege', 'lotse.herkunft', 'lotse.schreiben', 'lotse.pruefung', 'lotse.fallnotiz', 'lotse.akte', 'lotse.akte-privat', 'lotse.akte-check', 'lotse.ort',
    'lotse.haushalt.defekt', 'lotse.schulden.defekt', 'lotse.ausziehen.defekt', 'lotse.pruefung.defekt', 'lotse.akte.defekt', 'lotse.akte-privat.defekt']; // .defekt: nicht lesbarer alter Stand (gesichert statt überschrieben)
  // lotse.pruefung: Eingaben aus „Brief prüfen“: Jobcenter, Sozialamt, Wohngeld, Kinderzuschlag, Pflege-Gutachten, Nebenkosten (erweiterungen/vorschau.js pruefStand; Entscheidung
  // David 20.12.2026, F7), ohne Brieftext und ohne Schreiben; weitergegeben nur mit eigenem Haken und als Auszug (src/weitergabe.js pruefungAuszug). Test [pruefung-fall]
  // lotse.akte: Haushaltsakte für „Antrag ausfüllen lassen“ (src/akte.js); lotse.akte-privat: Konto, Steuer-ID, Rentenversicherungsnummer, Geschlecht (eigener
  // Schlüssel). Weitergabe: lotse.akte nur mit eigenem Haken und als Auszug (src/akte-auszug.js, Test [wg-akte]), lotse.akte-privat nur Ratsuchende → Beratung mit weiterem Haken (Test [wg-nummern])
  // lotse.akte-check: was auf der Seite „auch für den Check nutzen?“ schon gezeigt und entschieden ist (src/akte-check-app.js); nie weitergegeben. Test [akte-check-app]
  // lotse.ort: letzte Seite mit Fragen (nur der Pfad, src/spaeter.js), damit „weitermachen“ dorthin zurückführt; keine Angabe, zählt nicht für „leer“, nie weitergegeben. Test [spaeter]
  // lotse.fallnotiz: kurze Notiz der Fachkraft zum Fall (src/arbeitsplatz.js), nur Text; wird nie weitergegeben. Test [arbeitsplatz]
  // lotse.herkunft: Hinweis zu einem Vorgang von Ratsuchenden (Sprache, Stellen mit fremder Schrift; src/weitergabe.js), wird nie weitergegeben
  // lotse.klient-blatt: Blatt, das die Beratung per QR-Code/SoLo-Datei weitergegeben hat (src/weitergabe.js), nur Daten, kein HTML
  var NAME_MAX = 24;
  var TAG = 86400000;
  var zufall = K.zufall;
  function neueId() { return Array.prototype.map.call(zufall(6), function (b) { return (b + 256).toString(16).slice(1); }).join(''); }
  function kopieVon(o) { return o == null ? o : JSON.parse(JSON.stringify(o)); }

  // Sprung der Geräteuhr seit dem letzten bekannten Zeitpunkt (ms): 'vor' (mehr als ein Jahr weiter), 'zurueck' (mehr als einen Tag zurück) oder ''.
  // Genutzt beim automatischen Löschen (nur 'vor', dann erst nachfragen) und für die Profi-Lizenz (erweiterungen/profi.js: 'zurueck' = Uhr
  // zurückgestellt, Lizenz gilt nicht; Vertriebsreife-Prüfung 12.12.2026, Fund 7). Ein Tag Spielraum: Zeitzonen, Sommerzeit, kleine Korrekturen.
  function uhrSprung(zuletzt, jetzt) {
    if (!zuletzt || !jetzt) return '';
    if (jetzt - zuletzt > 365 * TAG) return 'vor';
    if (zuletzt - jetzt > TAG) return 'zurueck';
    return '';
  }

  function neu(name, daten, jetzt) { return { id: neueId(), name: nameSauber(name), erstellt: jetzt, geaendert: jetzt, daten: daten || {} }; }
  function leer(jetzt) { var v = neu('', {}, jetzt); return { aktiv: v.id, liste: [v] }; }
  function nameSauber(s) { return String(s == null ? '' : s).replace(/[\t\n\r\f\v]/g, ' ').replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX); }
  function finde(c, id) { return c.liste.filter(function (v) { return v.id === id; })[0] || null; }
  function aktiv(c) { return finde(c, c.aktiv) || c.liste[0]; }
  // Vorgang aus einer älteren Testfassung, der einzeln mit einer PIN verschlüsselt ist: steht nur noch in c.alt (nicht in der Liste)
  function altGesperrt(v) { return !!(v && v.sperre && typeof v.sperre.ct === 'string'); }
  function gueltig(c) {
    return !!(c && Array.isArray(c.liste) && c.liste.length && c.liste.every(function (v) { return v && typeof v.id === 'string' && typeof v.name === 'string' && typeof v.geaendert === 'number'; }));
  }
  // Wert eines Datenschlüssels im geöffneten Vorgang setzen (null = löschen). Gibt true zurück, wenn sich etwas geändert hat.
  function wertSetzen(c, key, val, jetzt) {
    var v = aktiv(c), alt = Object.prototype.hasOwnProperty.call(v.daten, key) ? v.daten[key] : null;
    if (alt === (val == null ? null : val)) return false;
    if (val == null) delete v.daten[key]; else v.daten[key] = val;
    v.geaendert = jetzt; return true;
  }
  function kopie(c, id, name, jetzt) {
    var q = finde(c, id); if (!q) return null;
    var v = neu(name, kopieVon(q.daten), jetzt);
    c.liste.splice(c.liste.indexOf(q) + 1, 0, v); c.aktiv = v.id; return v;
  }
  function loeschen(c, id, jetzt) {
    var v = finde(c, id); if (!v) return false;
    if (c.zeit && c.zeit.f) delete c.zeit.f[id]; // gemessene Minuten (src/fallzeit.js) gehen mit dem Vorgang, auch beim automatischen Löschen [fz-tresor]
    c.liste.splice(c.liste.indexOf(v), 1);
    if (!c.liste.length) { var l = leer(jetzt); c.liste = l.liste; c.aktiv = l.aktiv; } else if (c.aktiv === id) c.aktiv = c.liste[0].id;
    return true;
  }
  // Automatisches Löschen: Vorgang gilt bis „zuletzt geändert + Tage“
  function ablauf(v, tage) { return tage > 0 ? v.geaendert + tage * TAG : null; }
  function aufraeumen(c, tage, jetzt) {
    if (!(tage > 0)) return 0;
    var weg = c.liste.filter(function (v) { return jetzt >= ablauf(v, tage); }).map(function (v) { return v.id; });
    weg.forEach(function (id) { loeschen(c, id, jetzt); });
    return weg.length;
  }
  // ----- Tresor: verbindet die Vorgänge mit dem Gerätespeicher -----
  // roh: { get(key, cb), set(key, val, fehler, ok), remove(key) }
  // opt: { jetzt(), fehler(), bereit(), alteFassung() }
  function tresor(roh, opt) {
    opt = opt || {};
    var meta = null, c = null, zu = false, bereit = false, warte = [], kette = Promise.resolve(true), geplant = false;
    // Fehlerart „stiller Datenverlust beim Speichern“ (Fund 15.12.2026, Test [vorgang-speichern]): Scheitert ein Schreibschritt (Verschlüsseln,
    // Gerätespeicher voll/gesperrt), bleibt der neue Stand im Arbeitsspeicher, ungesichert wird gesetzt (opt.fehler meldet es), jedes weitere
    // Speichern versucht es erneut, und erst ein vollständig gelungenes Speichern meldet opt.gesichert. Nichts wird vorher weggeworfen.
    // zu: Angaben aus einer älteren Testfassung mit PIN (nicht zu öffnen); bis zu allesLoeschen() wird nichts gelesen und nichts geschrieben
    var ungesichert = false;
    var jetzt = function () { return opt.jetzt ? opt.jetzt() : Date.now(); };
    // fehlNr zählt jeden Fehler (auch asynchrone von set(), die erst nach Beginn eines Speicherschritts kommen): „gesichert“ nur, wenn
    // seit Beginn des letzten vollständigen Schreibens kein neuer Fehler kam (Prüfer-Fund #379, ernst: großer Datenschlüssel scheiterte asynchron,
    // lotse.vorgaenge gelang → ungesichert wurde zurückgesetzt, Meldung weg, Angabe verloren). Test [vorgang-speichern-async].
    var fehlNr = 0;
    var fehler = function () { ungesichert = true; fehlNr++; if (opt.fehler) opt.fehler(); };
    function setzen(k, v) { return new Promise(function (res) { roh.set(k, v, function () { fehler(); res(false); }, function () { res(true); }); }); }
    function parse(v) { try { var m = v ? JSON.parse(v) : null; return m && typeof m === 'object' && m.v === 1 ? m : null; } catch (e) { return null; } }
    // Geöffneter Vorgang unter den bisherigen Schlüsseln, der Rest (ohne dessen Daten) unter lotse.vorgaenge
    function klarMeta() {
      var cc = kopieVon(c); aktiv(cc).daten = null;
      return { v: 1, tage: meta.tage || 0, zuletzt: meta.zuletzt || 0, klar: cc };
    }
    function speichernJetzt() {
      if (!bereit) return Promise.resolve(false);
      var nrStart = fehlNr;
      return speichernRoh().then(function (ok) {
        // nach einem Fehler (aktueller Stand, nicht der vom Schrittbeginn): auch die Angaben des geöffneten Vorgangs unter den bisherigen
        // Schlüsseln noch einmal schreiben; gesichert erst, wenn seit Beginn dieses Nachholens kein neuer Fehler kam
        var nachholen = ok && ungesichert, nr = nachholen ? fehlNr : nrStart;
        return (nachholen ? klarNachholen() : Promise.resolve(ok)).then(function (k) {
          if (k && ungesichert && fehlNr === nr) { ungesichert = false; if (opt.gesichert) opt.gesichert(); }
          return k;
        });
      });
    }
    function klarNachholen() {
      var d = aktiv(c).daten || {};
      return Promise.all(DATEN.map(function (k) { if (d[k] != null) return setzen(k, d[k]); roh.remove(k); return true; }))
        .then(function (a) { return a.every(Boolean); });
    }
    function speichernRoh() {
      if (!bereit) return Promise.resolve(false);
      var um = umgeschaltet, fuer = c.aktiv;
      return setzen(SCHLUESSEL, JSON.stringify(klarMeta())).then(function (ok) {
        if (ok && um && bereit && c.aktiv === fuer) { umgeschaltet = false; klarDatenSchreiben(); } // jetzt stehen alle anderen Vorgänge sicher in lotse.vorgaenge
        return ok;
      });
    }
    // Schreiben nacheinander; mehrere Änderungen kurz hintereinander werden zu einem Schreibvorgang mit dem neuesten Stand
    function speichern() {
      if (!bereit) return kette;
      sitzungMerken();
      if (geplant) return kette;
      geplant = true;
      // .catch: ein unerwarteter Fehler in einem Schritt darf die Kette nicht dauerhaft abweisen (sonst würde nie wieder gespeichert)
      kette = kette.then(function () { geplant = false; return speichernJetzt(); }).catch(function () { geplant = false; fehler(); return false; });
      return kette;
    }
    function klarDatenSchreiben() {
      var d = aktiv(c).daten;
      DATEN.forEach(function (k) { if (d[k] != null) roh.set(k, d[k], fehler); else roh.remove(k); });
    }
    function klarDatenEntfernen() { DATEN.forEach(function (k) { roh.remove(k); }); }
    // ----- Frischer Start (Vorgabe David 27.12.2026): Wer SoLo neu öffnet, sieht nie alte Angaben oder ein altes Ergebnis -----
    // Der bisher geöffnete Vorgang bleibt gespeichert (Mein Ordner, „Mit den letzten Angaben weitermachen“); geöffnet ist ein leerer. Beim Neuladen
    // derselben Sitzung (Sprache, F5) bleibt der Vorgang offen, den dieses Fenster zuletzt hatte. Merker: sessionStorage, nur die Zufallskennung.
    // Umgeschaltet wird zuerst nur im Arbeitsspeicher (umgeschaltet = true). Unter den bisherigen Schlüsseln stehen dann noch die Angaben des alten
    // Vorgangs: set() überschreibt sie erst, wenn lotse.vorgaenge samt diesen Angaben gespeichert ist (speichernJetzt). Test [frischer-start].
    var umgeschaltet = false, begonnen = false; // begonnen: vorher nichts merken
    function sitzung() {
      try {
        if (globalThis.__SOLO_TEST__ && !globalThis.__SOLO_FRISCH__) return null; // ältere Tests laden den Stand nach dem Öffnen
        return globalThis.document && globalThis.sessionStorage || null;
      } catch (e) { return null; } // ohne Speicher (gesperrte Cookies): dort bleibt ohnehin nichts erhalten
    }
    // Anderer Vorgang geöffnet: lotse.vorgaenge zuerst, die bisherigen Schlüssel zieht speichernRoh erst nach gelungenem Schreiben nach
    function wechsel() { umgeschaltet = true; }
    function sitzungMerken() { var s = sitzung(); if (s && c && begonnen) try { s.setItem('lotse.offen', c.aktiv); } catch (e) { /* voll */ } }
    // „Zuletzt geöffnete Seiten fortsetzen“ bringt beim Neustart des Browsers auch sessionStorage zurück (Prüfer-Fund 27.12.2026). Darum gilt der Merker nur
    // beim Neuladen derselben Seite (auch wenn der Browser sie im Hintergrund verworfen hatte). Sonst beginnt SoLo leer, „Weitermachen“ holt alles zurück.
    function neuGeladen() {
      try { var e = globalThis.performance.getEntriesByType('navigation')[0]; return !e || !e.type || e.type === 'reload' || !!globalThis.document.wasDiscarded; } catch (e) { return true; }
    }
    function ohneAngaben(v) {
      var d = v.daten || {}, w = globalThis.Weitergabe;
      // Beantwortete Fragen im Check sind Angaben, auch wenn die Antwort der Voreinstellung entspricht („Allein“): sonst löschte „Weitermachen“ sie (Prüfer-Fund 27.12.2026)
      try { var sf = (JSON.parse(d['lotse.state'] || 'null') || {}).sf; if (sf && Array.isArray(sf.ja) && sf.ja.length) return false; } catch (e) { /* unten */ }
      // Nicht lesbarer Stand zählt als Angabe: nie als „leer“ weglegen
      if (Object.keys(d).some(function (k) { if (typeof d[k] !== 'string' || !/^\s*[[{]/.test(d[k])) return false; try { JSON.parse(d[k]); return false; } catch (e) { return true; } })) return false;
      try { return w && w.vorgangLeer ? w.vorgangLeer(d) : !Object.keys(d).length; } catch (e) { return !Object.keys(d).length; }
    }
    // Nachweislich ganz leer: kein Name, keine gemessene Zeit und in KEINEM Datenschlüssel ein Inhalt. Strenger als ohneAngaben, denn davon hängt der Hinweis
    // auf andere Fälle vor der Ansicht für Ratsuchende ab. Im Zweifel (nicht lesbar, unbekannter Schlüssel mit Inhalt) zählt der Vorgang mit. Test [rs-leerer-vorgang]
    function voll(x, oben) { return x == null ? false : typeof x === 'string' ? !!x.trim() : typeof x === 'number' ? x !== 0 : typeof x === 'object' ? Object.keys(x).some(function (y) { return !(oben && y === 'v') && voll(x[y]); }) : !!x; } // oben: v ist nur dort die Fassung des Speicherstands
    function ganzLeer(v) { return !(!v.daten || v.name || v.kurz || (c.zeit && c.zeit.f && c.zeit.f[v.id])) && ohneInhalt(v); }
    // In keinem Datenschlüssel ein Inhalt; der Name des Vorgangs zählt hier nicht (auch für „Neu“ in der Fallliste, src/faelle.js, Test [bw-status])
    function ohneInhalt(v) {
      if (!ohneAngaben(v)) return false;
      return !Object.keys(v.daten).some(function (k) {
        var roh = v.daten[k], j; if (roh == null || !String(roh).trim()) return false;
        try { j = JSON.parse(roh); } catch (e) { return true; }
        if (k !== 'lotse.state') return voll(j, true);
        if (!j || typeof j !== 'object') return true;
        var st = Object.assign({}, j.s); if (Number(st.adults) === 1) delete st.adults; // Voreinstellung „Allein“
        return !!j.e || voll(st) || voll(j.p) || !!(j.sf && (voll(j.sf.ja) || voll(j.sf.k)));
      });
    }
    function sitzungBeginnen() {
      begonnen = true; var s = sitzung(); if (!s) return;
      var alt = aktiv(c), id = neuGeladen() ? s.getItem('lotse.offen') : null, ziel = id ? finde(c, id) : null;
      if (ziel) { if (ziel !== alt) { c.aktiv = ziel.id; umgeschaltet = true; } return; }
      if (!alt.name && ohneAngaben(alt)) { sitzungMerken(); return; }
      var leerer = c.liste.filter(function (v) { return v !== alt && !v.name && ohneAngaben(v); })[0];
      if (!leerer) { leerer = neu('', {}, jetzt()); c.liste.push(leerer); }
      // Große Schrift ist eine Einstellung, steht aber beim Vorgang: mitnehmen
      try { if (JSON.parse((alt.daten || {})['lotse.state'] || 'null').big) leerer.daten = { 'lotse.state': JSON.stringify({ s: {}, big: true }) }; } catch (e) { /* kein Stand */ }
      c.aktiv = leerer.id; umgeschaltet = true; sitzungMerken();
    }
    function fertig() {
      sitzungBeginnen();
      bereit = true;
      var w = warte; warte = [];
      w.forEach(function (x) { x[1](wert(x[0])); });
      if (opt.bereit) opt.bereit();
    }
    function wert(k) { var d = aktiv(c).daten; return d && d[k] != null ? d[k] : null; }
    // beimStart: beim Öffnen. Dann wird gemeldet, was gelöscht wurde (opt.geloescht), und bei einem
    // Sprung der Geräteuhr um mehr als ein Jahr seit dem letzten Öffnen erst nachgefragt (opt.sprung), statt sofort zu löschen.
    function uhrVor() { return !!meta && uhrSprung(meta.zuletzt, jetzt()) === 'vor'; }
    function abgelaufenePruefen(beimStart) {
      if (beimStart && meta.tage > 0 && uhrVor() && opt.sprung) {
        opt.sprung(function () { meta.zuletzt = jetzt(); abgelaufenePruefen(true); speichern(); });
        return 0;
      }
      var a = aktiv(c).id;
      var n = aufraeumen(c, meta.tage || 0, jetzt());
      if (c.alt && meta.tage > 0) { var da = c.alt.length; c.alt = c.alt.filter(function (v) { return !(jetzt() >= ablauf(v, meta.tage)); }); n += da - c.alt.length; if (!c.alt.length) delete c.alt; } // die Einstellung gilt auch für nicht mehr lesbare
      if (n && aktiv(c).id !== a) klarDatenSchreiben();
      meta.zuletzt = Math.max(meta.zuletzt || 0, jetzt());
      if (n) speichern();
      if (n && beimStart && opt.geloescht) opt.geloescht(n, jetzt());
      return n;
    }

    // Lesefehler (z. B. iOS: Datei vor dem ersten Entsperren nach dem Einschalten nicht lesbar): nicht wie „leer“ behandeln, sonst würde
    // ein leerer Stand gespeichert und die Angaben überschrieben (Prüfung 21.11.2026, P6). Bis zum erfolgreichen Lesen bleibt der Tresor
    // nicht bereit (set() nimmt nichts an); opt.lesefehler(nochmal) meldet es, nochmal() liest erneut. roh.get(key, cb, fehler):
    // der dritte Aufruf ist freiwillig (ohne ihn gilt wie bisher null = leer).
    var lesend = false;
    function lesefehler() {
      lesend = false;
      if (opt.lesefehler) opt.lesefehler(function () { if (!bereit && !lesend) init(); });
    }
    function init() {
      if (lesend) return;
      lesend = true;
      roh.get(SCHLUESSEL, function (v) {
        lesend = false;
        meta = parse(v) || { v: 1, tage: 0 };
        if (meta.pin) { zu = true; if (opt.alteFassung) opt.alteFassung(); return; } // nichts lesen, nichts überschreiben, nichts löschen
        c = gueltig(meta.klar) ? meta.klar : leer(jetzt());
        var warAlt = altGesperrt(finde(c, c.aktiv)), altL = c.liste.filter(altGesperrt);
        if (altL.length) { c.alt = (c.alt || []).concat(altL); c.liste = c.liste.filter(function (v) { return !altGesperrt(v); }); if (!c.liste.length) c.liste = leer(jetzt()).liste; }
        if (!finde(c, c.aktiv)) c.aktiv = c.liste[0].id;
        if (warAlt) { // zuletzt war ein solcher Vorgang geöffnet: Die Angaben des nun geöffneten stehen in lotse.vorgaenge, nicht unter den bisherigen Schlüsseln
          bereit = true; klarDatenSchreiben(); abgelaufenePruefen(true); speichern(); fertig(); return;
        }
        // Daten des geöffneten Vorgangs aus den bisherigen Schlüsseln (auch Speicherstände von vor den Vorgängen)
        var d = {}, offen = DATEN.length, kaputt = false;
        lesend = true;
        DATEN.forEach(function (k) {
          roh.get(k, function (x) {
            if (x != null) d[k] = x;
            if (--offen) return;
            lesend = false;
            if (kaputt) { c = null; lesefehler(); return; }
            aktiv(c).daten = d;
            bereit = true; abgelaufenePruefen(true); fertig();
          }, function () {
            kaputt = true;
            if (--offen) return;
            c = null; lesefehler();
          });
        });
      }, lesefehler);
    }

    function allesLoeschen() {
      zu = false; ungesichert = false; umgeschaltet = false; klarDatenEntfernen(); roh.remove(SCHLUESSEL);
      meta = { v: 1, tage: meta && meta.tage || 0 }; c = leer(jetzt());
      if (!bereit) fertig();
      if (meta.tage) speichern(); // nur die Einstellung „automatisch löschen“ bleibt
      return kette;
    }

    var api = {
      SCHLUESSEL: SCHLUESSEL, DATEN: DATEN,
      hat: function (k) { return DATEN.indexOf(k) >= 0; },
      get: function (k, cb) { if (!bereit) { warte.push([k, cb]); return; } cb(wert(k)); },
      set: function (k, val) { // false: nicht gespeichert
        if (!bereit) return false; // vor dem Laden: nichts überschreiben
        if (!wertSetzen(c, k, val == null ? null : String(val), jetzt())) return true; // unverändert
        if (!umgeschaltet) { if (val == null) roh.remove(k); else roh.set(k, String(val), fehler); }
        speichern(); return true;
      },
      remove: function (k) { api.set(k, null); },
      // (entfernenUeberall entfernt 14.12.2026: seit 13.12.2026 ohne Nutzer, Fehler darin über die App nicht prüfbar; Mutationstest Abläufe)
      bereit: function () { return bereit; },
      // Angaben aus einer älteren Testfassung: alle (alteFassung) oder einzelne Vorgänge (alteVorgaenge: Anzahl). Nicht zu öffnen, bis zum ausdrücklichen Löschen unangetastet
      alteFassung: function () { return zu; },
      alteVorgaenge: function () { return bereit && c.alt ? c.alt.length : 0; },
      alteLoeschen: function () { if (!bereit || !c.alt) return false; delete c.alt; speichern(); return true; },
      liste: function () { return bereit ? c.liste.map(function (v) { return { id: v.id, name: v.name, erstellt: v.erstellt, geaendert: v.geaendert, ablauf: ablauf(v, meta.tage || 0), leer: function () { return ohneInhalt(v); } }; }) : []; },
      // Wert eines Datenschlüssels in allen Vorgängen (nur lesen), z. B. für den Fristen-Hinweis beim Öffnen
      ueberall: function (k) { if (!bereit) return []; return c.liste.map(function (v) { return { id: v.id, name: v.name, aktiv: v.id === c.aktiv, wert: v.daten && v.daten[k] != null ? v.daten[k] : null }; }); },
      aktiv: function () { if (!bereit) return null; var v = aktiv(c); return { id: v.id, name: v.name, geaendert: v.geaendert, ablauf: ablauf(v, meta.tage || 0) }; },
      // Kennungen aller Vorgänge, die nicht nachweislich ganz leer sind: für den Hinweis vor der Ansicht für Ratsuchende
      nichtLeer: function () { return bereit ? c.liste.filter(function (v) { return !ganzLeer(v); }).map(function (v) { return v.id; }) : []; },
      // Knopf „Mit den letzten Angaben weitermachen“: solange der geöffnete Vorgang leer ist, die Kennung des zuletzt geänderten mit Angaben
      // Hat der geöffnete Vorgang keine Angaben?
      leer: function () { return !bereit || ohneAngaben(aktiv(c)); },
      vorher: function () {
        if (!bereit || !sitzung() || aktiv(c).name || !ohneAngaben(aktiv(c))) return '';
        var v = c.liste.filter(function (x) { return x !== aktiv(c) && !ohneAngaben(x); }).sort(function (a, b) { return b.geaendert - a.geaendert; })[0];
        return v ? v.id : '';
      },
      // Ansicht für Ratsuchende: welcher Fall gezeigt wird. an: merken (übersteht den Neustart, der einen leeren Vorgang öffnet). aus: Kennung zurückgeben und vergessen;
      // '' wenn es ihn nicht mehr gibt, er schon offen ist oder im geöffneten Vorgang inzwischen etwas steht (das bleibt offen, nichts geht verloren). Test [rs-rueckweg]
      gezeigt: function (an) {
        if (!bereit) return '';
        if (an) { c.gezeigt = c.aktiv; speichern(); return c.aktiv; }
        var id = c.gezeigt, v = aktiv(c); if (!id) return ''; delete c.gezeigt; speichern();
        return id !== v.id && finde(c, id) && !v.name && ohneAngaben(v) ? id : '';
      },
      // Vorgang wechseln: vorher müssen die Angaben im Speicher stehen (App: flush())
      oeffnen: function (id) {
        if (!bereit || !finde(c, id) || id === c.aktiv) return false;
        var vor = aktiv(c); c.aktiv = id;
        if (sitzung() && !vor.name && ohneAngaben(vor)) loeschen(c, vor.id, jetzt()); // der leere Vorgang vom frischen Start bleibt nicht als „Ohne Namen“ in der Liste stehen
        wechsel(); speichern(); return true;
      },
      neu: function (name) {
        if (!bereit) return null;
        var v = neu(name, {}, jetzt()); c.liste.push(v); c.aktiv = v.id; wechsel();
        speichern(); return v.id;
      },
      // Neuer Vorgang aus einer Weitergabe (QR-Code/SoLo-Datei, src/weitergabe.js): nur bekannte Datenschlüssel (Texte), der geöffnete Vorgang
      // bleibt geöffnet, bestehende Vorgänge werden nie überschrieben
      importieren: function (name, daten) {
        if (!bereit || !daten || typeof daten !== 'object') return null;
        var d = {}, n = 0;
        DATEN.forEach(function (k) { if (Object.prototype.hasOwnProperty.call(daten, k) && typeof daten[k] === 'string') { d[k] = daten[k]; n++; } });
        if (!n) return null;
        var v = neu(name, d, jetzt()); c.liste.push(v);
        speichern(); return v.id;
      },
      umbenennen: function (id, name) {
        var v = bereit && finde(c, id), n = nameSauber(name);
        if (!v || !n) return false;
        v.name = n; speichern(); return true;
      },
      kopie: function (id, name) {
        if (!bereit) return null;
        var v = kopie(c, id, name, jetzt()); if (!v) return null;
        wechsel(); speichern(); return v.id;
      },
      loeschen: function (id) {
        if (!bereit) return false;
        var a = c.aktiv;
        if (!loeschen(c, id, jetzt())) return false;
        if (a === id && !umgeschaltet) klarDatenEntfernen(); // Gelöschtes sofort weg, nicht erst nach dem Speichern (umgeschaltet: dort stehen noch die Angaben des vorigen Vorgangs)
        if (a === id && sitzung()) { // nach dem Löschen nie von selbst einen anderen alten Vorgang zeigen (David 27.12.2026): ein leerer ist offen
          var l = c.liste.filter(function (v) { return !v.name && ohneAngaben(v); })[0];
          if (!l) { l = neu('', {}, jetzt()); c.liste.push(l); }
          c.aktiv = l.id; sitzungMerken();
        }
        if (a === id) wechsel();
        speichern(); return true;
      },
      tage: function (n) {
        if (n === undefined) return meta ? meta.tage || 0 : 0;
        if (!bereit) return 0;
        meta.tage = [0, 30, 90].indexOf(Number(n)) >= 0 ? Number(n) : 0;
        abgelaufenePruefen(); speichern(); return meta.tage;
      },
      // Statistik ohne Namen (Monatssummen) der Beratungsstelle (src/statistik.js): eigener Teil des Speichers neben den Vorgängen, verschlüsselt wie diese
      // (Geräteschlüssel, src/geraet.js). Löschen eines Vorgangs, Kopieren, automatisches
      // Löschen und Rückgängig ändern sie nicht; „Alles löschen“ löscht sie mit (c = leer). Test [statistik] in test/test-statistik.js.
      stat: function () { return bereit && c && c.stat ? kopieVon(c.stat) : null; },
      statSetzen: function (s) {
        if (!bereit) return false;
        if (s == null) delete c.stat; else c.stat = kopieVon(s);
        speichern(); return true;
      },
      // Gemessene Minuten je Vorgang (src/fallzeit.js): wie die Statistik verschlüsselt neben den Vorgängen; gehen beim Löschen des Vorgangs mit, nie bei der Weitergabe
      zeit: function () { return bereit && c && c.zeit ? kopieVon(c.zeit) : null; },
      zeitSetzen: function (s) {
        if (!bereit) return false;
        if (s == null) delete c.zeit; else c.zeit = kopieVon(s);
        if (c.zeit && c.zeit.f) Object.keys(c.zeit.f).forEach(function (k) { if (!finde(c, k)) delete c.zeit.f[k]; }); // nie Minuten eines gelöschten Vorgangs
        speichern(); return true;
      },
      // Für „Rückgängig“ nach dem Löschen eines Vorgangs: Abbild aller Vorgänge (mit Daten) und Zurückholen
      sicherung: function () { return bereit ? kopieVon(c) : null; },
      zurueck: function (alt) {
        if (!bereit || !gueltig(alt)) return false;
        var vor = c; c = kopieVon(alt);
        if (vor.stat) c.stat = vor.stat; else delete c.stat; // Statistik bleibt beim Stand von jetzt (Rückgängig holt keine alten Zähler zurück)
        if (vor.zeit) c.zeit = vor.zeit; else delete c.zeit; // gelöschte Minuten kommen nicht zurück
        if (vor.alt) c.alt = vor.alt; else delete c.alt;
        c.liste = c.liste.map(function (v) { return finde(vor, v.id) || v; }); // nur Gelöschtes kommt aus dem Abbild (Prüfer-Fund #394: Umbenennen kurz vor „Rückgängig“ ging verloren)
        // Nach der Sicherung angelegte Vorgänge mit Inhalt bleiben: Rückgängig holt nur zurück, es löscht nichts (Prüfer-Fund #394)
        vor.liste.forEach(function (v) { if (!finde(c, v.id) && (v.name || (sitzung() ? !ohneAngaben(v) : Object.keys(v.daten || {}).length))) c.liste.push(v); });
        if (!finde(c, c.aktiv)) c.aktiv = c.liste[0].id;
        wechsel();
        speichern(); return true;
      },
      allesLoeschen: allesLoeschen,
      fertig: function () { return kette; },
      // Ein anderes Fenster hat gespeichert, dieses lädt gleich neu: nichts Veraltetes mehr schreiben (auch nicht beim Verlassen der Seite)
      stilllegen: function () { bereit = false; },
      // Ist seit dem letzten Fehler noch etwas nicht gesichert?
      ungesichert: function () { return ungesichert; },
      // „Erneut versuchen“: alles noch einmal schreiben; Ergebnis true, wenn danach alles gesichert ist
      nochmal: function () { if (!bereit) return Promise.resolve(false); ungesichert = true; speichern(); return kette.then(function () { return !ungesichert; }); }
    };
    init();
    return api;
  }

  return { tresor: tresor, uhrSprung: uhrSprung, DATEN: DATEN, SCHLUESSEL: SCHLUESSEL, neu: neu, leer: leer, kopie: kopie, loeschen: loeschen, wertSetzen: wertSetzen, ablauf: ablauf, aufraeumen: aufraeumen,
    nameSauber: nameSauber, NAME_MAX: NAME_MAX, TAGE: [0, 30, 90] };
})();
if (typeof module !== 'undefined') module.exports = Vorgaenge;
