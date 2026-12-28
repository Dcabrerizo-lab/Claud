// Vorgänge (Haushalte): mehrere gespeicherte Angaben auf dem Gerät, optional mit PIN verschlüsselt. Läuft in der App und in Node (Tests).
// Ohne PIN bleiben die Angaben des geöffneten Vorgangs unter den bisherigen Schlüsseln (lotse.state, lotse.einfach, lotse.pflegecheck,
// lotse.pfaendung); die übrigen Vorgänge und die Namen stehen unter lotse.vorgaenge. So laden ältere Speicherstände ohne Umbau.
// Mit PIN steht alles verschlüsselt (PBKDF2-SHA-256 + AES-GCM, zufälliges Salt und IV) unter lotse.vorgaenge; die PIN selbst wird nie gespeichert.
// Einzelne Vorgänge lassen sich zusätzlich mit einer eigenen PIN sperren (v.sperre): Name und Angaben stehen dann nur verschlüsselt
// ({salt, iter, iv, ct}, eigenes zufälliges Salz je Vorgang, neuer IV bei jedem Speichern), sichtbar bleibt höchstens ein freiwilliger
// Kurzname. Geprüft wird die PIN nur über die erfolgreiche Entschlüsselung (kein Hash). Geöffnet stehen die Angaben nur im Speicher;
// beim Wechsel zu einem anderen Vorgang und nach dem Neustart ist der Vorgang wieder gesperrt.
const Vorgaenge = (function () {
  // Krypto-Bausteine aus src/krypto.js (in der App davor eingebunden, in Node per require)
  var K = typeof Krypto !== 'undefined' ? Krypto : require('./krypto.js');
  var zuletzt = null; // zuletzt angelegter Tresor (die App hat genau einen): für Vorgaenge.oeffneGesperrt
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
  var ITER = K.ITER; // PBKDF2-HMAC-SHA-256, 600 000 Durchläufe (src/krypto.js)
  var NAME_MAX = 24;
  var TAG = 86400000;
  // PIN_RE / VPIN_RE: was zum Entsperren angenommen wird (auch ältere PINs mit 4 oder 5 Ziffern bleiben gültig).
  // Neue PINs (pinSetzen, gSperren): mindestens 6 Ziffern und keine leicht zu ratende Folge (pinNeuPruefen).
  // Grund: Wer den Gerätespeicher kopieren kann, probiert 4 Ziffern (10 000 Möglichkeiten) auch mit 600 000 Durchläufen schnell durch;
  // 6 Ziffern sind 100-mal so viele (Sicherheitsprüfung 21.11.2026, S7).
  var PIN_RE = /^\d{4,12}$/;
  var VPIN_RE = /^\d{4,8}$/; // PIN für einen einzelnen Vorgang (Entsperren): 4 bis 8 Ziffern
  var PIN_NEU_MIN = 6;
  // Leicht zu raten: alle Ziffern gleich (000000), Ziffernfolge auf- oder absteigend (123456, 987654, auch über 9→0: 789012),
  // zwei Ziffern im Wechsel (121212) oder ein Block, der sich wiederholt (123123, 1212 12)
  function pinEinfach(pin) {
    var s = String(pin), n = s.length, i, auf = true, ab = true;
    for (i = 1; i < n; i++) {
      var d = (Number(s[i]) - Number(s[i - 1]) + 10) % 10;
      if (d !== 1) auf = false;
      if (d !== 9) ab = false;
    }
    if (auf || ab) return true;
    for (var l = 1; l <= n / 2; l++) { if (n % l === 0 && s.slice(0, l).repeat(n / l) === s) return true; }
    return false;
  }
  // Neue PIN prüfen: '' = in Ordnung, 'laenge' = zu kurz/zu lang/keine Ziffern, 'einfach' = leicht zu raten. max: 12 (App-PIN) oder 8 (Vorgang)
  function pinNeuPruefen(pin, max) {
    var s = String(pin == null ? '' : pin);
    if (!new RegExp('^\\d{' + PIN_NEU_MIN + ',' + (max || 12) + '}$').test(s)) return 'laenge';
    return pinEinfach(s) ? 'einfach' : '';
  }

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
  function gesp(v) { return !!(v && v.sperre && typeof v.sperre.ct === 'string'); }
  // Abbild zum Speichern: gesperrte Vorgänge nur mit dem verschlüsselten Inhalt, nie mit den Angaben aus dem Speicher
  function fuerSpeicher(c) {
    var cc = kopieVon(c);
    cc.liste.forEach(function (v) { if (gesp(v)) v.daten = null; });
    return cc;
  }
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
  function spaetestens(c, tage) { return tage > 0 ? Math.max.apply(null, c.liste.map(function (v) { return ablauf(v, tage); })) : 0; }
  // Schutz gegen schnelles Durchprobieren: die ersten 4 Fehlversuche ohne Wartezeit, dann 30 s, verdoppelt bis höchstens 15 Minuten
  function wartezeit(fehl) { return fehl < 5 ? 0 : Math.min(15 * 60000, 30000 * Math.pow(2, fehl - 5)); }
  // Uhr, die sich nicht verstellen lässt (seit dem Start der Seite): für die Wartezeit nach Fehlversuchen im laufenden Betrieb
  function monoton() { try { if (globalThis.performance && typeof globalThis.performance.now === 'function') return globalThis.performance.now(); } catch (e) {} return Date.now(); }

  // ----- Verschlüsselung (WebCrypto) -----
  var b64 = K.b64, unb64 = K.unb64, schluessel = K.schluessel, webCrypto = K.webCrypto;
  function verschluesseln(key, obj) {
    var iv = zufall(K.IV);
    return globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, new TextEncoder().encode(JSON.stringify(obj)))
      .then(function (ct) { return { iv: b64(iv), ct: b64(new Uint8Array(ct)) }; });
  }
  function entschluesseln(key, iv, ct) {
    return globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, key, unb64(ct))
      .then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); });
  }

  // ----- Tresor: verbindet die Vorgänge mit dem Gerätespeicher -----
  // roh: { get(key, cb), set(key, val, fehler, ok), remove(key) }
  // opt: { jetzt(), fehler(), gesperrt(), bereit(), iter }
  function tresor(roh, opt) {
    opt = opt || {};
    var meta = null, c = null, key = null, offenG = null, bereit = false, warte = [], kette = Promise.resolve(true), geplant = false;
    // Fehlerart „stiller Datenverlust beim Speichern“ (Fund 15.12.2026, Test [vorgang-speichern]): Scheitert ein Schreibschritt (Verschlüsseln,
    // Gerätespeicher voll/gesperrt), bleibt der neue Stand im Arbeitsspeicher, ungesichert wird gesetzt (opt.fehler meldet es), jedes weitere
    // Speichern versucht es erneut, und erst ein vollständig gelungenes Speichern meldet opt.gesichert. Nichts wird vorher weggeworfen.
    // gAus: einzeln gesperrte Vorgänge, die beim Schließen (gSchliessen) noch nicht wieder verschlüsselt werden konnten: { id, key, name, daten }
    var ungesichert = false, gAus = [];
    // sperrtGerade: der geöffnete Vorgang wird gerade gesperrt. Bis die Oberfläche neu geladen ist, nimmt set() nichts an
    // (sonst könnte ein verzögertes Speichern die Angaben des gesperrten Vorgangs in den danach geöffneten schreiben; Prüfung 21.11.2026, P4).
    var sperrtGerade = false;
    // Fehlversuche der App-PIN zusätzlich im Arbeitsspeicher mit einer Uhr, die sich nicht verstellen lässt: Zurücksetzen des Zählers
    // im Speicher oder Vorstellen der Geräteuhr verkürzt die Wartezeit nicht, solange die App läuft (S7). Gegen eine Kopie des Speichers
    // hilft das nicht; dafür bräuchte es Android Keystore / iOS Keychain (vorgemerkt).
    var fehlMem = 0, sperreMono = 0;
    var mono = function () { return opt.mono ? opt.mono() : monoton(); };
    var jetzt = function () { return opt.jetzt ? opt.jetzt() : Date.now(); };
    // fehlNr zählt jeden Fehler (auch asynchrone von set() ohne PIN, die erst nach Beginn eines Speicherschritts kommen): „gesichert“ nur, wenn
    // seit Beginn des letzten vollständigen Schreibens kein neuer Fehler kam (Prüfer-Fund #379, ernst: großer Datenschlüssel scheiterte asynchron,
    // lotse.vorgaenge gelang → ungesichert wurde zurückgesetzt, Meldung weg, Angabe verloren). Test [vorgang-speichern-async].
    var fehlNr = 0;
    var fehler = function () { ungesichert = true; fehlNr++; if (opt.fehler) opt.fehler(); };
    function setzen(k, v) { return new Promise(function (res) { roh.set(k, v, function () { fehler(); res(false); }, function () { res(true); }); }); }
    function parse(v) { try { var m = v ? JSON.parse(v) : null; return m && typeof m === 'object' && m.v === 1 ? m : null; } catch (e) { return null; } }
    // Ohne PIN: geöffneter Vorgang unter den bisherigen Schlüsseln, der Rest (ohne dessen Daten) unter lotse.vorgaenge
    function klarMeta() {
      var cc = fuerSpeicher(c); aktiv(cc).daten = null;
      return { v: 1, tage: meta.tage || 0, zuletzt: meta.zuletzt || 0, klar: cc };
    }
    function speichernJetzt() {
      if (!bereit) return Promise.resolve(false);
      var nrStart = fehlNr;
      var schritt = function (a) {
        return gAktualisieren().then(function (b) {
          return speichernRoh().then(function (r) {
            var ok = a && b && r !== false;
            // nach einem Fehler (aktueller Stand, nicht der vom Schrittbeginn): auch die Angaben des geöffneten Vorgangs unter den bisherigen
            // Schlüsseln (ohne PIN) noch einmal schreiben; gesichert erst, wenn seit Beginn dieses Nachholens kein neuer Fehler kam
            var nachholen = ok && ungesichert && klarAktiv(), nr = nachholen ? fehlNr : nrStart;
            return (nachholen ? klarNachholen() : Promise.resolve(ok)).then(function (k) {
              if (k && ungesichert && !gAus.length && fehlNr === nr) { ungesichert = false; if (opt.gesichert) opt.gesichert(); }
              return k;
            });
          });
        });
      };
      // Ohne Ausstehendes gleich weiter (gleicher Ablauf wie bisher: der Gerätespeicher wird im selben Schritt beschrieben)
      return gAus.length ? gAusSichern().then(schritt) : schritt(true);
    }
    function klarNachholen() {
      var d = aktiv(c).daten || {};
      return Promise.all(DATEN.map(function (k) { if (d[k] != null) return setzen(k, d[k]); roh.remove(k); return true; }))
        .then(function (a) { return a.every(Boolean); });
    }
    // Ausstehende (beim Schließen nicht verschlüsselte) gesperrte Vorgänge jetzt verschlüsseln; was scheitert, bleibt in gAus
    function gAusSichern() {
      if (!gAus.length) return Promise.resolve(true);
      return Promise.all(gAus.slice().map(function (x) {
        var v = finde(c, x.id);
        if (!v || !gesp(v)) { gAus = gAus.filter(function (y) { return y !== x; }); return true; }
        return verschluesseln(x.key, { name: x.name, daten: x.daten }).then(function (e) {
          // Sperre inzwischen aufgehoben oder Vorgang gelöscht (Prüfer-Fund #379): nichts mehr zu verschlüsseln, kein TypeError in der Kette
          var w = finde(c, x.id); gAus = gAus.filter(function (y) { return y !== x; });
          if (!w || !gesp(w)) return true;
          w.sperre.iv = e.iv; w.sperre.ct = e.ct; return true;
        }, function () { fehler(); return false; });
      })).then(function (a) { return a.every(Boolean); });
    }
    function gAusVon(id) { for (var i = 0; i < gAus.length; i++) if (gAus[i].id === id) return gAus[i]; return null; }
    function gAusWeg(id) { gAus = gAus.filter(function (x) { return x.id !== id; }); }
    function speichernRoh() {
      if (!bereit) return Promise.resolve(false);
      if (!key) {
        var um = umgeschaltet, fuer = c.aktiv;
        return setzen(SCHLUESSEL, JSON.stringify(klarMeta())).then(function (ok) {
          if (ok && um && bereit && !key && c.aktiv === fuer) { umgeschaltet = false; klarDatenSchreiben(); } // jetzt stehen alle anderen Vorgänge sicher in lotse.vorgaenge
          return ok;
        });
      }
      var pin = meta.pin, tage = meta.tage || 0, bis = spaetestens(c, tage);
      return verschluesseln(key, fuerSpeicher(c)).then(function (e) {
        var m = { v: 1, tage: tage, zuletzt: meta.zuletzt || 0, pin: { salt: pin.salt, iter: pin.iter, iv: e.iv, ct: e.ct }, bis: bis };
        if (meta.fehl) { m.fehl = meta.fehl; m.sperreBis = meta.sperreBis || 0; } // Fehlversuche von pinPruefen (Rückweg) bleiben gespeichert
        if (!meta.pin) return true; // PIN inzwischen ausgeschaltet: der nächste Schreibvorgang speichert unverschlüsselt
        meta = m; return setzen(SCHLUESSEL, JSON.stringify(m));
      }, function () { fehler(); return false; });
    }
    // Schreiben nacheinander; mehrere Änderungen kurz hintereinander werden zu einem Schreibvorgang mit dem neuesten Stand
    function speichern() {
      if (!bereit) return kette;
      gSchliessen(); sitzungMerken();
      if (geplant) return kette;
      geplant = true;
      // .catch: ein unerwarteter Fehler in einem Schritt darf die Kette nicht dauerhaft abweisen (sonst würde nie wieder gespeichert)
      kette = kette.then(function () { geplant = false; return speichernJetzt(); }).catch(function () { geplant = false; fehler(); return false; });
      return kette;
    }
    // ----- Einzeln gesperrte Vorgänge -----
    // offenG: der gerade mit seiner PIN geöffnete gesperrte Vorgang { id, key, name } (nur im Speicher)
    function gAktualisieren() { // verschlüsselt den geöffneten gesperrten Vorgang neu (neuer IV), bevor gespeichert wird
      var o = offenG, v = o && finde(c, o.id);
      if (!v || !gesp(v) || !v.daten) return Promise.resolve(true);
      var sp = v.sperre;
      return verschluesseln(o.key, { name: o.name, daten: v.daten }).then(function (e) { sp.iv = e.iv; sp.ct = e.ct; return true; }, function () { fehler(); return false; });
    }
    // Nach einem Wechsel: den bisher geöffneten gesperrten Vorgang ein letztes Mal verschlüsseln, dann Angaben und Schlüssel vergessen
    function gSchliessen() {
      var o = offenG; if (!o || (c && c.aktiv === o.id && finde(c, o.id))) return;
      offenG = null;
      var v = c && finde(c, o.id); if (!v || !gesp(v) || !v.daten) { if (v && gesp(v)) v.daten = null; return; }
      // Angaben bis zum gelungenen Verschlüsseln in gAus halten (nicht wegwerfen); gAusSichern verschlüsselt sie im nächsten Schreibvorgang
      gAusWeg(o.id); gAus.push({ id: o.id, key: o.key, name: o.name, daten: v.daten }); v.daten = null;
      kette = kette.then(speichernJetzt);
    }
    // Ist der geöffnete Vorgang gesperrt (aber nicht mit PIN geöffnet), einen offenen nehmen oder einen neuen leeren anlegen.
    // Ein mit PIN geöffneter gesperrter Vorgang bleibt geöffnet: sonst stünden die Angaben des dann gewählten Vorgangs weder
    // unter den bisherigen Schlüsseln noch in lotse.vorgaenge (Datenverlust nach dem Neustart).
    function offenWaehlen() {
      if (!gesp(aktiv(c)) || gOffen(aktiv(c))) return false;
      var o = c.liste.filter(function (v) { return !gesp(v); })[0];
      if (!o) { o = neu('', {}, jetzt()); c.liste.push(o); }
      c.aktiv = o.id; return true;
    }
    function klarAktiv() { return !key && !gesp(aktiv(c)); } // Angaben des geöffneten Vorgangs stehen unter den bisherigen Schlüsseln
    function klarDatenSchreiben() {
      if (!klarAktiv()) { klarDatenEntfernen(); return; }
      var d = aktiv(c).daten;
      DATEN.forEach(function (k) { if (d[k] != null) roh.set(k, d[k], fehler); else roh.remove(k); });
    }
    function klarDatenEntfernen() { DATEN.forEach(function (k) { roh.remove(k); }); }
    // ----- Frischer Start (Vorgabe David 27.12.2026): Wer SoLo neu öffnet, sieht nie alte Angaben oder ein altes Ergebnis -----
    // Der bisher geöffnete Vorgang bleibt gespeichert (Mein Ordner, „Mit den letzten Angaben weitermachen“); geöffnet ist ein leerer. Beim Neuladen
    // derselben Sitzung (Sprache, Sperre, F5) bleibt der Vorgang offen, den dieses Fenster zuletzt hatte. Merker: sessionStorage, nur die Zufallskennung.
    // Umgeschaltet wird zuerst nur im Arbeitsspeicher (umgeschaltet = true). Unter den bisherigen Schlüsseln stehen dann noch die Angaben des alten
    // Vorgangs: set() überschreibt sie erst, wenn lotse.vorgaenge samt diesen Angaben gespeichert ist (speichernJetzt). Test [frischer-start].
    var umgeschaltet = false, begonnen = false; // begonnen: vorher nichts merken (beim Entsperren wird schon vor fertig() gespeichert)
    function sitzung() {
      try {
        if (globalThis.__SOLO_TEST__ && !globalThis.__SOLO_FRISCH__) return null; // ältere Tests laden den Stand nach dem Öffnen
        return globalThis.document && globalThis.sessionStorage || null;
      } catch (e) { return null; } // ohne Speicher (gesperrte Cookies): dort bleibt ohnehin nichts erhalten
    }
    // Anderer Vorgang geöffnet: lotse.vorgaenge zuerst, die bisherigen Schlüssel zieht speichernRoh erst nach gelungenem Schreiben nach
    function wechsel() { umgeschaltet = !key; }
    function sitzungMerken() { var s = sitzung(); if (s && c && begonnen) try { s.setItem('lotse.offen', c.aktiv); } catch (e) { /* voll */ } }
    // „Zuletzt geöffnete Seiten fortsetzen“ bringt beim Neustart des Browsers auch sessionStorage zurück (Prüfer-Fund 27.12.2026). Darum gilt der Merker nur
    // beim Neuladen derselben Seite (auch wenn der Browser sie im Hintergrund verworfen hatte). Sonst beginnt SoLo leer, „Weitermachen“ holt alles zurück.
    function neuGeladen() {
      try { var e = globalThis.performance.getEntriesByType('navigation')[0]; return !e || !e.type || e.type === 'reload' || !!globalThis.document.wasDiscarded; } catch (e) { return true; }
    }
    function ohneAngaben(v) {
      if (gesp(v)) return false;
      var d = v.daten || {}, w = globalThis.Weitergabe;
      // Beantwortete Fragen im Check sind Angaben, auch wenn die Antwort der Voreinstellung entspricht („Allein“): sonst löschte „Weitermachen“ sie (Prüfer-Fund 27.12.2026)
      try { var sf = (JSON.parse(d['lotse.state'] || 'null') || {}).sf; if (sf && Array.isArray(sf.ja) && sf.ja.length) return false; } catch (e) { /* unten */ }
      // Nicht lesbarer Stand zählt als Angabe: nie als „leer“ weglegen
      if (Object.keys(d).some(function (k) { if (typeof d[k] !== 'string' || !/^\s*[[{]/.test(d[k])) return false; try { JSON.parse(d[k]); return false; } catch (e) { return true; } })) return false;
      try { return w && w.vorgangLeer ? w.vorgangLeer(d) : !Object.keys(d).length; } catch (e) { return !Object.keys(d).length; }
    }
    // Nachweislich ganz leer: kein Name, keine Sperre, keine gemessene Zeit und in KEINEM Datenschlüssel ein Inhalt. Strenger als ohneAngaben, denn davon hängt ab, ob die Ansicht für
    // Ratsuchende ohne PIN endet (Schutz der Daten anderer). Im Zweifel (nicht lesbar, unbekannter Schlüssel mit Inhalt) zählt der Vorgang mit. Test [rs-leerer-vorgang]
    function voll(x, oben) { return x == null ? false : typeof x === 'string' ? !!x.trim() : typeof x === 'number' ? x !== 0 : typeof x === 'object' ? Object.keys(x).some(function (y) { return !(oben && y === 'v') && voll(x[y]); }) : !!x; } // oben: v ist nur dort die Fassung des Speicherstands
    function ganzLeer(v) { return !(gesp(v) || !v.daten || v.name || v.kurz || (c.zeit && c.zeit.f && c.zeit.f[v.id])) && ohneInhalt(v); }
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
      if (ziel && (!gesp(ziel) || gOffen(ziel))) { if (ziel !== alt) { c.aktiv = ziel.id; umgeschaltet = true; } return; }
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
    // beimStart: beim Öffnen bzw. Entsperren. Dann wird gemeldet, was gelöscht wurde (opt.geloescht), und bei einem
    // Sprung der Geräteuhr um mehr als ein Jahr seit dem letzten Öffnen erst nachgefragt (opt.sprung), statt sofort zu löschen.
    function uhrVor() { return !!meta && uhrSprung(meta.zuletzt, jetzt()) === 'vor'; }
    function abgelaufenePruefen(beimStart) {
      if (beimStart && meta.tage > 0 && uhrVor() && opt.sprung) {
        opt.sprung(function () { meta.zuletzt = jetzt(); abgelaufenePruefen(true); speichern(); });
        return 0;
      }
      var a = aktiv(c).id;
      var n = aufraeumen(c, meta.tage || 0, jetzt());
      if (n) offenWaehlen();
      if (n && !key && aktiv(c).id !== a) klarDatenSchreiben();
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
        if (meta.pin) {
          // Alles abgelaufen: ohne PIN löschen (das Ablaufdatum steht unverschlüsselt, die Angaben nicht)
          if (meta.tage > 0 && meta.bis && jetzt() >= meta.bis && !uhrVor()) { allesLoeschen(); return; }
          klarDatenEntfernen(); // Reste aus der Zeit vor der PIN
          if (opt.gesperrt) opt.gesperrt();
          return;
        }
        c = gueltig(meta.klar) ? meta.klar : leer(jetzt());
        if (!finde(c, c.aktiv)) c.aktiv = c.liste[0].id;
        if (offenWaehlen()) { // zuletzt war ein gesperrter Vorgang geöffnet: dessen Angaben stehen nicht unter den bisherigen Schlüsseln
          klarDatenEntfernen(); bereit = true; klarDatenSchreiben(); abgelaufenePruefen(true); speichern(); fertig(); return;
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

    // Restliche Wartezeit: höchstens die Wartezeit zum Zähler (Geräteuhr zurückgestellt: keine Sperre für Tage), mindestens der Rest im Arbeitsspeicher
    function sperrRest() {
      var r = meta && meta.sperreBis ? Math.max(0, Math.min(meta.sperreBis - jetzt(), wartezeit(meta.fehl || 0))) : 0;
      return Math.max(r, sperreMono ? Math.max(0, sperreMono - mono()) : 0);
    }
    // Ein Versuch nach dem anderen (in der Schreibkette, wie gVersuch): gleichzeitig gestartete Versuche umgehen die Wartezeit nicht (S17)
    function entsperren(pin) {
      var p = kette.then(function () { return entsperrenJetzt(pin); });
      kette = p.then(function () { return true; }, function () { return true; });
      return p;
    }
    function entsperrenJetzt(pin) {
      if (bereit || !meta || !meta.pin) return Promise.resolve({ ok: !!bereit });
      var rest = sperrRest();
      if (rest > 0) return Promise.resolve({ ok: false, warten: rest });
      var p = meta.pin;
      return schluessel(String(pin), unb64(p.salt), p.iter).then(function (k) {
        return entschluesseln(k, p.iv, p.ct).then(function (obj) {
          if (!gueltig(obj)) throw new Error('ungültig');
          return { k: k, obj: obj };
        });
      }).then(function (r) {
        // außerhalb des Fehlerzweigs: ein Fehler beim Anzeigen zählt nicht als falsche PIN
        key = r.k; c = r.obj; meta.fehl = 0; meta.sperreBis = 0; fehlMem = 0; sperreMono = 0;
        if (!finde(c, c.aktiv)) c.aktiv = c.liste[0].id;
        offenWaehlen();
        bereit = true; abgelaufenePruefen(true); speichern(); fertig();
        return { ok: true };
      }, function () {
        fehlMem = Math.max(fehlMem, meta.fehl || 0) + 1;
        meta.fehl = fehlMem;
        var w = wartezeit(meta.fehl);
        meta.sperreBis = w ? jetzt() + w : 0; sperreMono = w ? mono() + w : 0;
        return setzen(SCHLUESSEL, JSON.stringify(meta)).then(function () { return { ok: false, warten: w }; });
      });
    }
    function pinSetzen(pin) {
      if (!bereit || pinNeuPruefen(pin, 12)) return Promise.resolve(false); // neue PIN: 6 bis 12 Ziffern, nicht leicht zu raten
      var salt = zufall(K.SALZ), iter = opt.iter || ITER;
      return schluessel(String(pin), salt, iter).then(function (k) {
        var vorher = !key;
        key = k; meta.pin = { salt: b64(salt), iter: iter };
        return kette.then(speichernJetzt).then(function (ok) {
          if (ok && vorher) klarDatenEntfernen(); // erst nach erfolgreichem verschlüsseltem Schreiben
          if (!ok && vorher) { key = null; delete meta.pin; } // nicht gespeichert: PIN gilt nicht, Angaben bleiben wie vorher
          return ok;
        });
      }, function () { return false; });
    }
    function pinAus() {
      if (!bereit || !key) return Promise.resolve(false);
      key = null; delete meta.pin; delete meta.bis; meta.fehl = 0; meta.sperreBis = 0;
      klarDatenSchreiben();
      return kette.then(speichernJetzt);
    }
    function allesLoeschen() {
      key = null; offenG = null; gAus = []; ungesichert = false; umgeschaltet = false; klarDatenEntfernen(); roh.remove(SCHLUESSEL);
      meta = { v: 1, tage: meta && meta.tage || 0 }; c = leer(jetzt());
      if (!bereit) fertig();
      if (meta.tage) speichern(); // nur die Einstellung „automatisch löschen“ bleibt
      return kette;
    }

    function gOffen(v) { return !!(offenG && v && offenG.id === v.id && gesp(v)); }
    function gName(v) { return gOffen(v) ? offenG.name : v.name; }
    function gRest(v) { return v.sperre.bis ? Math.max(0, v.sperre.bis - jetzt()) : 0; }
    // Inhalt eines gesperrten Vorgangs mit der PIN entschlüsseln: { k, name, daten } oder Fehler (falsche PIN, Wartezeit)
    function gEntschluesseln(v, pin) {
      var sp = v.sperre, rest = gRest(v);
      if (rest > 0) return Promise.reject({ warten: rest });
      if (!VPIN_RE.test(String(pin))) return gFalsch(v);
      return schluessel(String(pin), unb64(sp.salt), sp.iter).then(function (k) {
        return entschluesseln(k, sp.iv, sp.ct).then(function (obj) {
          if (!obj || typeof obj.name !== 'string' || !obj.daten || typeof obj.daten !== 'object') throw new Error('ungültig');
          return { k: k, name: obj.name, daten: obj.daten };
        });
      }).then(function (r) { sp.fehl = 0; sp.bis = 0; return r; }, function () { return gFalsch(v); });
    }
    // Falsche PIN: Fehlversuch zählen (gleiche Wartezeiten wie bei der App-PIN), gespeichert ohne Angaben
    function gFalsch(v) {
      var sp = v.sperre; sp.fehl = (sp.fehl || 0) + 1;
      var w = wartezeit(sp.fehl); sp.bis = w ? jetzt() + w : 0;
      return speichernRoh().then(function () { throw { falsch: true, warten: w }; }); // läuft schon in der Kette (gVersuch)
    }
    // Ein PIN-Versuch nach dem anderen (in der Schreibkette): mehrere gleichzeitig gestartete Versuche können die Wartezeit nicht umgehen
    function gVersuch(v, pin) {
      var p = kette.then(function () { return gEntschluesseln(v, pin); });
      kette = p.then(function () { return true; }, function () { return true; });
      return p;
    }
    function gErgebnis(e) { return { ok: false, warten: e && e.warten || 0, falsch: !!(e && e.falsch) }; }
    // Vorgang mit eigener PIN sperren. kurz: freiwilliger Kurzname, der ohne PIN in der Liste steht (sonst neutral).
    // Ist es der geöffnete Vorgang, wird danach ein anderer geöffnet (oder ein neuer leerer angelegt): gesperrt heißt sofort zu.
    function gSperren(id, pin, kurz) {
      var v = bereit && finde(c, id);
      if (!v || gesp(v) || pinNeuPruefen(pin, 8)) return Promise.resolve(false); // neue PIN: 6 bis 8 Ziffern, nicht leicht zu raten
      var salt = zufall(K.SALZ), iter = opt.iter || ITER;
      if (c.aktiv === id) sperrtGerade = true; // der geöffnete Vorgang: bis die Oberfläche neu geladen ist, nichts mehr annehmen
      var p = kette.then(function () {
        return schluessel(String(pin), salt, iter).then(function (k) { return verschluesseln(k, { name: v.name, daten: v.daten || {} }); });
      }).then(function (e) {
        if (!finde(c, id) || gesp(v)) return false;
        var vorher = { name: v.name, daten: v.daten, aktiv: c.aktiv, liste: c.liste.slice() };
        v.sperre = { salt: b64(salt), iter: iter, iv: e.iv, ct: e.ct }; v.name = nameSauber(kurz); v.daten = null;
        var warAktiv = c.aktiv === id;
        offenWaehlen();
        return speichernRoh().then(function (ok) {
          if (ok) { if (warAktiv) klarDatenSchreiben(); return true; }
          // nicht gespeichert: alles wie vorher (die Angaben bleiben ungesperrt)
          delete v.sperre; v.name = vorher.name; v.daten = vorher.daten; c.liste = vorher.liste; c.aktiv = vorher.aktiv;
          return false;
        });
      }, function () { fehler(); return false; });
      // Erst wenn das Ergebnis feststeht, wieder annehmen. Die App lädt die Oberfläche in der direkt folgenden Reaktion auf das Ergebnis neu
      // (Mikroaufgabe, vor jedem Zeitgeber und jeder Eingabe), also ohne Lücke für ein verzögertes Speichern.
      p = p.then(function (ok) { sperrtGerade = false; return ok; }, function () { sperrtGerade = false; return false; });
      kette = p.then(function () { return true; }, function () { return true; }); // nachfolgende Schreibvorgänge erst danach
      return p;
    }
    // Gesperrten Vorgang mit der PIN öffnen: Angaben nur im Speicher, gespeichert wird weiter verschlüsselt
    function gOeffnen(id, pin) {
      var v = bereit && finde(c, id);
      if (!v || !gesp(v)) return Promise.resolve({ ok: false });
      if (gOffen(v)) return Promise.resolve({ ok: true });
      return gVersuch(v, pin).then(function (r) {
        if (!finde(c, id) || !gesp(v)) return { ok: false };
        c.aktiv = id; gSchliessen(); // anderer gesperrter Vorgang war offen: wieder zu
        var aus = gAusVon(id); gAusWeg(id); // noch nicht wieder verschlüsselt: der neueste Stand steht in gAus
        offenG = { id: id, key: r.k, name: aus ? aus.name : r.name }; v.daten = aus ? aus.daten : r.daten;
        // der bisher geöffnete steht jetzt mit seinen Angaben in lotse.vorgaenge: erst das schreiben, dann die bisherigen Schlüssel leeren
        var k = speichern(); if (!key) k.then(function (ok) { if (ok && !klarAktiv()) klarDatenEntfernen(); });
        return { ok: true };
      }, gErgebnis);
    }
    // Sperre aufheben (PIN nötig): Name und Angaben stehen danach wieder wie bei jedem anderen Vorgang
    function gAufheben(id, pin) {
      var v = bereit && finde(c, id);
      if (!v || !gesp(v)) return Promise.resolve({ ok: false });
      return gVersuch(v, pin).then(function (r) {
        if (!finde(c, id) || !gesp(v)) return { ok: false };
        var aus = gAusVon(id), daten = gOffen(v) && v.daten ? v.daten : aus ? aus.daten : r.daten;
        if (gOffen(v)) offenG = null;
        gAusWeg(id);
        delete v.sperre; v.name = aus ? aus.name : r.name; v.daten = daten;
        if (c.aktiv === id) klarDatenSchreiben();
        speichern(); return { ok: true };
      }, gErgebnis);
    }

    // Nur lesen (z. B. „Für Klient zusammenstellen“): entschlüsselt einen gesperrten Vorgang, ohne ihn zu öffnen oder etwas
    // zurückzuschreiben (nur der Fehlversuchszähler wird gespeichert). Ergebnis: { id, name, daten } als Kopie; falsche PIN: reject.
    function oeffneGesperrt(id, pin) {
      var v = bereit && finde(c, id);
      if (!v || !gesp(v)) return Promise.reject(new Error('nicht gesperrt'));
      return gVersuch(v, pin).then(function (r) {
        var aus = gAusVon(id), d = gOffen(v) && v.daten ? v.daten : aus ? aus.daten : r.daten; // neuester Stand aus dem Speicher
        return { id: id, name: aus ? aus.name : r.name, daten: kopieVon(d) };
      }, function (e) { var x = new Error(e && e.falsch ? 'falsche PIN' : 'warten'); x.warten = e && e.warten || 0; x.falsch = !!(e && e.falsch); throw x; });
    }

    var api = {
      SCHLUESSEL: SCHLUESSEL, DATEN: DATEN,
      hat: function (k) { return DATEN.indexOf(k) >= 0; },
      get: function (k, cb) { if (!bereit) { warte.push([k, cb]); return; } cb(wert(k)); },
      set: function (k, val) { // false: nicht gespeichert (vor dem Laden oder gesperrt)
        if (!bereit) return false; // vor dem Laden oder gesperrt: nichts überschreiben
        if (sperrtGerade) return false; // der geöffnete Vorgang wird gerade gesperrt: Angaben aus der alten Oberfläche nicht übernehmen
        if (!wertSetzen(c, k, val == null ? null : String(val), jetzt())) return true; // unverändert
        if (klarAktiv() && !umgeschaltet) { if (val == null) roh.remove(k); else roh.set(k, String(val), fehler); }
        speichern(); return true;
      },
      remove: function (k) { api.set(k, null); },
      // (entfernenUeberall entfernt 14.12.2026: seit 13.12.2026 ohne Nutzer, Fehler darin über die App nicht prüfbar; Mutationstest Abläufe)
      bereit: function () { return bereit; },
      pinAn: function () { return !!(meta && meta.pin); },
      gesperrt: function () { return !!(meta && meta.pin) && !bereit; },
      sperrRest: sperrRest,
      // Gesperrte Vorgänge: name = freiwilliger Kurzname (sonst leer), offen = gerade mit PIN geöffnet (dann der richtige Name)
      liste: function () { return bereit ? c.liste.map(function (v) { return { id: v.id, name: gName(v), erstellt: v.erstellt, geaendert: v.geaendert, ablauf: ablauf(v, meta.tage || 0), gesperrt: gesp(v), offen: gOffen(v), leer: function () { return ohneInhalt(v); } }; }) : []; },
      // Wert eines Datenschlüssels in allen Vorgängen (nur lesen), z. B. für den Fristen-Hinweis beim Öffnen
      ueberall: function (k) { if (!bereit) return []; return c.liste.map(function (v) { return { id: v.id, name: gName(v), aktiv: v.id === c.aktiv, wert: v.daten && v.daten[k] != null ? v.daten[k] : null }; }); }, // gesperrt und nicht geöffnet: keine Angaben
      aktiv: function () { if (!bereit) return null; var v = aktiv(c); return { id: v.id, name: gName(v), geaendert: v.geaendert, ablauf: ablauf(v, meta.tage || 0), gesperrt: gesp(v) }; },
      // Kennungen aller Vorgänge, die nicht nachweislich ganz leer sind (gesperrte zählen immer): für die PIN-Pflicht der Ansicht für Ratsuchende
      nichtLeer: function () { return bereit ? c.liste.filter(function (v) { return !ganzLeer(v); }).map(function (v) { return v.id; }) : []; },
      // Knopf „Mit den letzten Angaben weitermachen“: solange der geöffnete Vorgang leer ist, die Kennung des zuletzt geänderten mit Angaben (nie eines gesperrten)
      // Hat der geöffnete Vorgang keine Angaben?
      leer: function () { return !bereit || ohneAngaben(aktiv(c)); },
      vorher: function () {
        if (!bereit || !sitzung() || aktiv(c).name || !ohneAngaben(aktiv(c))) return '';
        var v = c.liste.filter(function (x) { return x !== aktiv(c) && !gesp(x) && !ohneAngaben(x); }).sort(function (a, b) { return b.geaendert - a.geaendert; })[0];
        return v ? v.id : '';
      },
      // Vorgang wechseln: vorher müssen die Angaben im Speicher stehen (App: flush())
      oeffnen: function (id) {
        if (!bereit || !finde(c, id) || id === c.aktiv || gesp(finde(c, id))) return false; // gesperrt: nur mit PIN (gOeffnen)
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
        if (!v || !n || gesp(v)) return false;
        v.name = n; speichern(); return true;
      },
      kopie: function (id, name) {
        if (!bereit || gesp(finde(c, id))) return null; // gesperrte Vorgänge nicht kopieren (sonst lägen die Angaben ungeschützt daneben)
        var v = kopie(c, id, name, jetzt()); if (!v) return null;
        wechsel(); speichern(); return v.id;
      },
      loeschen: function (id) {
        if (!bereit) return false;
        var a = c.aktiv;
        if (!loeschen(c, id, jetzt())) return false; // auch gesperrte Vorgänge: ohne PIN (die App fragt vorher nach)
        if (a === id && !key && !umgeschaltet) klarDatenEntfernen(); // Gelöschtes sofort weg, nicht erst nach dem Speichern (umgeschaltet: dort stehen noch die Angaben des vorigen Vorgangs)
        gAusWeg(id); // ausstehender Klartext des gelöschten Vorgangs sofort weg (Prüfer-Fund #379)
        if (a === id && sitzung()) { // nach dem Löschen nie von selbst einen anderen alten Vorgang zeigen (David 27.12.2026): ein leerer ist offen
          var l = c.liste.filter(function (v) { return !v.name && ohneAngaben(v); })[0];
          if (!l) { l = neu('', {}, jetzt()); c.liste.push(l); }
          c.aktiv = l.id; sitzungMerken();
        } else offenWaehlen();
        if (a === id) wechsel();
        speichern(); return true;
      },
      tage: function (n) {
        if (n === undefined) return meta ? meta.tage || 0 : 0;
        if (!bereit) return 0;
        meta.tage = [0, 30, 90].indexOf(Number(n)) >= 0 ? Number(n) : 0;
        abgelaufenePruefen(); speichern(); return meta.tage;
      },
      sperrtGerade: function () { return sperrtGerade; },
      // Statistik ohne Namen (Monatssummen) der Beratungsstelle (src/statistik.js): eigener Teil des Speichers neben den Vorgängen, verschlüsselt wie diese
      // (mit PIN im verschlüsselten Inhalt, sonst im Gerätespeicher mit Geräteschlüssel). Löschen eines Vorgangs, Kopieren, automatisches
      // Löschen und Rückgängig ändern sie nicht; „Alles löschen“ löscht sie mit (c = leer). Test [statistik] in test/test-statistik.js.
      stat: function () { return bereit && c && c.stat ? kopieVon(c.stat) : null; },
      statSetzen: function (s) {
        if (!bereit || sperrtGerade) return false;
        if (s == null) delete c.stat; else c.stat = kopieVon(s);
        speichern(); return true;
      },
      // Gemessene Minuten je Vorgang (src/fallzeit.js): wie die Statistik verschlüsselt neben den Vorgängen; gehen beim Löschen des Vorgangs mit, nie bei der Weitergabe
      zeit: function () { return bereit && c && c.zeit ? kopieVon(c.zeit) : null; },
      zeitSetzen: function (s) {
        if (!bereit || sperrtGerade) return false;
        if (s == null) delete c.zeit; else c.zeit = kopieVon(s);
        if (c.zeit && c.zeit.f) Object.keys(c.zeit.f).forEach(function (k) { if (!finde(c, k)) delete c.zeit.f[k]; }); // nie Minuten eines gelöschten Vorgangs
        speichern(); return true;
      },
      // PIN prüfen, ohne zu entsperren (z. B. Rückweg aus der Ansicht für Ratsuchende): derselbe Fehlversuchszähler und dieselbe Wartezeit wie
      // beim Entsperren, auch über einen Neustart (meta.fehl/sperreBis; Prüfer-Fund 13.12.2026, Test [pin-pruefen-zaehler]). Während der Wartezeit: false.
      pinPruefen: function (pin) {
        var p = meta && meta.pin; if (!p || !p.ct || !PIN_RE.test(String(pin))) return Promise.resolve(false);
        var v = kette.then(function () {
          if (sperrRest() > 0) return false;
          p = meta.pin;
          return schluessel(String(pin), unb64(p.salt), p.iter).then(function (k) { return entschluesseln(k, p.iv, p.ct); }).then(function () {
            // Zähler zurück und speichern – gesperrt wie im Fehlerzweig direkt (speichern() schreibt nur entsperrt; Fund 14.12.2026, [kette-tresor])
            if (meta.fehl || meta.sperreBis) { meta.fehl = 0; meta.sperreBis = 0; fehlMem = 0; sperreMono = 0; if (bereit) speichern(); else setzen(SCHLUESSEL, JSON.stringify(meta)); }
            return true;
          }, function () {
            fehlMem = Math.max(fehlMem, meta.fehl || 0) + 1; meta.fehl = fehlMem;
            var w = wartezeit(meta.fehl); meta.sperreBis = w ? jetzt() + w : 0; sperreMono = w ? mono() + w : 0;
            if (bereit) speichern(); else setzen(SCHLUESSEL, JSON.stringify(meta));
            return false;
          });
        });
        kette = v.then(function () { return true; }, function () { return true; });
        return v.catch(function () { return false; });
      },
      // Für „Rückgängig“ nach dem Löschen eines Vorgangs: Abbild aller Vorgänge (mit Daten) und Zurückholen
      // wartend (nicht aufzählbar, nur im Arbeitsspeicher, vergeht mit dem Abbild): gesperrte Vorgänge, deren neuester Stand vielleicht noch nicht
      // verschlüsselt ist (gerade geöffnet oder in gAus). Wird so einer gelöscht und zurückgeholt, gälte sonst der alte verschlüsselte Stand.
      sicherung: function () {
        if (!bereit) return null;
        var k = kopieVon(c), w = gAus.map(function (x) { return { id: x.id, key: x.key, name: x.name, daten: kopieVon(x.daten) }; }), v = offenG && finde(k, offenG.id);
        if (v && gesp(v) && v.daten) w.push({ id: offenG.id, key: offenG.key, name: offenG.name, daten: kopieVon(v.daten) });
        Object.defineProperty(k, 'wartend', { value: w });
        return k;
      },
      zurueck: function (alt) {
        if (!bereit || !gueltig(alt)) return false;
        var vor = c; c = kopieVon(alt);
        if (vor.stat) c.stat = vor.stat; else delete c.stat; // Statistik bleibt beim Stand von jetzt (Rückgängig holt keine alten Zähler zurück)
        if (vor.zeit) c.zeit = vor.zeit; else delete c.zeit; // gelöschte Minuten kommen nicht zurück
        // Rückgängig ändert nie eine Sperre: was jetzt gesperrt ist, bleibt gesperrt (nicht der Klartext von vorher), was inzwischen
        // entsperrt wurde, bleibt offen, und der Fehlversuchszähler wird nicht zurückgesetzt. Sonst gilt der Stand von jetzt.
        c.liste = c.liste.map(function (v) { return finde(vor, v.id) || v; }); // nur Gelöschtes kommt aus dem Abbild (Prüfer-Fund #394: Umbenennen kurz vor „Rückgängig“ ging verloren)
        // Inzwischen gelöschte gesperrte Vorgänge: neuesten Stand aus dem Abbild wieder zum Verschlüsseln vormerken (Prüfer-Fund #394, ernst)
        (alt.wartend || []).forEach(function (x) { if (!finde(vor, x.id) && gesp(finde(c, x.id))) { gAusWeg(x.id); gAus.push({ id: x.id, key: x.key, name: x.name, daten: kopieVon(x.daten) }); } });
        // Nach der Sicherung angelegte Vorgänge mit Inhalt bleiben: Rückgängig holt nur zurück, es löscht nichts (Prüfer-Fund #394)
        vor.liste.forEach(function (v) { if (!finde(c, v.id) && (gesp(v) || v.name || (sitzung() ? !ohneAngaben(v) : Object.keys(v.daten || {}).length))) c.liste.push(v); });
        if (!finde(c, c.aktiv)) c.aktiv = c.liste[0].id;
        c.liste.forEach(function (v) { if (gesp(v) && !gOffen(v)) v.daten = null; }); // Angaben gesperrter Vorgänge nur, solange geöffnet
        // Geöffneter gesperrter Vorgang wird dabei geschlossen: letzte, noch nicht verschlüsselte Änderung in gAus sichern wie in gSchliessen
        // (Fund 19.12.2026: Rückgängig direkt nach einer Änderung verwarf sie). Test [kette-tresor-schutz]
        if (offenG && c.aktiv !== offenG.id) {
          var og = offenG, vo = finde(c, og.id); offenG = null;
          if (vo && gesp(vo) && vo.daten) { gAusWeg(og.id); gAus.push({ id: og.id, key: og.key, name: og.name, daten: vo.daten }); }
          if (vo) vo.daten = null;
        }
        offenWaehlen(); wechsel();
        speichern(); return true;
      },
      gSperren: gSperren, gOeffnen: gOeffnen, oeffneGesperrt: oeffneGesperrt, gAufheben: gAufheben, gWarten: function (id) { var v = bereit && finde(c, id); return v && gesp(v) ? gRest(v) : 0; },
      entsperren: entsperren, pinSetzen: pinSetzen, pinAus: pinAus, allesLoeschen: allesLoeschen,
      fertig: function () { return kette; },
      // Ein anderes Fenster hat gespeichert, dieses lädt gleich neu: nichts Veraltetes mehr schreiben (auch nicht beim Verlassen der Seite)
      stilllegen: function () { bereit = false; },
      // Sofort sperren ohne Neuladen, solange ungesichert (Prüfer-Fund #379, ernst, Datenschutz): den mit PIN geöffneten, einzeln gesperrten Vorgang
      // schließen. Sein Klartext bleibt nur in gAus (Arbeitsspeicher) bis zum gelungenen Verschlüsseln; geöffnet wird ein offener bzw. neuer Vorgang.
      // leer: einen neuen leeren Vorgang öffnen statt eines anderen (Ansicht für Ratsuchende: nie die Angaben eines fremden Vorgangs zeigen)
      gZuJetzt: function (leer) {
        if (!bereit || !offenG) return false;
        var o = offenG, v = finde(c, o.id);
        offenG = null;
        if (v && gesp(v) && v.daten) { gAusWeg(o.id); gAus.push({ id: o.id, key: o.key, name: o.name, daten: v.daten }); v.daten = null; }
        if (leer && gesp(aktiv(c))) { var n = neu('', {}, jetzt()); c.liste.push(n); c.aktiv = n.id; } else offenWaehlen();
        if (!key) klarDatenSchreiben();
        speichern(); return true;
      },
      // Ist seit dem letzten Fehler noch etwas nicht gesichert? (Die App sperrt dann nicht durch Neuladen, sonst wäre es weg.)
      ungesichert: function () { return !!(ungesichert || gAus.length); },
      // „Erneut versuchen“: alles noch einmal schreiben; Ergebnis true, wenn danach alles gesichert ist
      nochmal: function () { if (!bereit) return Promise.resolve(false); ungesichert = true; speichern(); return kette.then(function () { return !(ungesichert || gAus.length); }); }
    };
    init();
    zuletzt = api;
    return api;
  }

  // Vorgaenge.oeffneGesperrt(id, pin) -> Promise<{ id, name, daten }>: siehe oeffneGesperrt im Tresor
  function oeffneGesperrtAussen(id, pin) { return zuletzt ? zuletzt.oeffneGesperrt(id, pin) : Promise.reject(new Error('kein Tresor')); }
  return { tresor: tresor, oeffneGesperrt: oeffneGesperrtAussen, uhrSprung: uhrSprung, DATEN: DATEN, SCHLUESSEL: SCHLUESSEL, neu: neu, leer: leer, kopie: kopie, loeschen: loeschen, wertSetzen: wertSetzen, ablauf: ablauf, aufraeumen: aufraeumen,
    wartezeit: wartezeit, nameSauber: nameSauber, schluessel: schluessel, verschluesseln: verschluesseln, entschluesseln: entschluesseln,
    webCrypto: webCrypto, ITER: ITER, NAME_MAX: NAME_MAX, PIN_RE: PIN_RE, VPIN_RE: VPIN_RE, PIN_NEU_MIN: PIN_NEU_MIN, pinEinfach: pinEinfach, pinNeuPruefen: pinNeuPruefen, TAGE: [0, 30, 90] };
})();
if (typeof module !== 'undefined') module.exports = Vorgaenge;
