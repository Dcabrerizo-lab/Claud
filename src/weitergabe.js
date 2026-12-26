// Weitergabe an den Klienten (QR-Code und SoLo-Datei): Kodierung, Prüfung und QR-Bild. Läuft in der App und in Node (Tests).
// Kein Server: Der Inhalt steht vollständig im QR-Code bzw. in der Datei. Nichts geht automatisch irgendwohin.
//
// Inhalt (JSON, „s“ = Version des Inhalts):
//   { s: 1, typ: 'vorgang', name, datum, daten: { 'lotse.state': '<JSON-Text>', … }, von?, l? }   ganzer Vorgang mit gespeicherten Eingaben
//      von = 'rs': kommt von Ratsuchenden („An meine Beratungsstelle geben“, 2-W1, David 13.12.2026); l = Sprache, in der ausgefüllt wurde –
//      NUR als Hinweis für die Beratung (Entscheidung E1), die Empfänger-App stellt dadurch nichts um und rendert in ihrer eigenen Sprache.
//   { s: 1, typ: 'auswahl', name, datum, blatt: { l, rtl, zwei, titel, kopf, abschnitte }, fristen?: { v: 1, e: [...] } }
//      blatt = Daten des Blatts aus „Für Klient zusammenstellen“ (Textpaare, kein HTML, keine PDF); die App des Klienten zeichnet es neu.
//   fv (optional) = Formatversion (Prüfrunde 7 F3); fehlt = 1. JEDE Änderung am Inhalt, die diese Fassung nicht lesen kann (neues Feld in FELDER,
//      neue Teile, neue Arten …), erhöht FV: Apps ab dieser Fassung sagen dann „Bitte SoLo aktualisieren“ statt „keine gültige SoLo-Datei“.
//      Solange FV = 1 ist, wird fv nicht geschrieben, denn Fassungen ohne fv (bis 1.11.1) lehnen unbekannte Felder ab. Test [wg-fv].
// Kode: 'SOLO:' + base64url( [1 (Version), Merker (1 = komprimiert, 2 = verschlüsselt, 4 = mit Weitergabe-Code), (Salz 16, IV 12,) Daten] ).
//   Seit Dezember 2026 (Benchmark Sicherheit, Punkt 2) ist jede neue Weitergabe verschlüsselt, und zwar mit einem zufälligen
//   Weitergabe-Code statt einer kurzen PIN: 12 Zeichen aus 32 gut unterscheidbaren Zeichen (ohne 0, O, 1, I), also 60 Bit
//   Zufall, angezeigt in drei Blöcken (z. B. K7QM-4XTR-9HCW). Eine 6-stellige PIN hätte nur rund 20 Bit (mit einer Grafikkarte in
//   etwa einer Minute durchprobiert); 60 Bit plus 600 000 Durchläufe PBKDF2 sind offline nicht in vertretbarer Zeit zu raten.
//   Alte Dateien und Kodes (ohne Verschlüsselung oder mit PIN 4–12 Ziffern, Merker 0–3) lassen sich weiter öffnen (test/daten/weitergabe-alt-*.solo).
//   Kompression: deflate-raw (CompressionStream), nur wenn vorhanden und kleiner. Entpackt wird in kleinen Stücken und nur bis 512 KB
//   (Schutz vor Kompressions-Bomben: nie alles auf einmal in den Entpacker geben).
//   PIN: AES-GCM-256, Schlüssel aus PBKDF2-HMAC-SHA-256 mit 600 000 Durchläufen, Salz 16 Byte, IV 12 Byte – dieselben Werte wie die PIN
//   der Vorgänge (src/vorgaenge.js, ITER; OWASP Password Storage Cheat Sheet, abgerufen am 21.11.2026). Eine 6-stellige PIN ist ein
//   Sichtschutz, kein Schutz gegen Fachleute mit viel Rechenzeit (so steht es auch in der App). Die zwei Kopf-Bytes (Version, Merker)
//   sind als „additionalData“ mit geschützt: wer sie verändert, bekommt „PIN stimmt nicht“.
// Datei (.solo): { "format": "solo", "v": 1, "code": "SOLO:…" }.
// Prüfung beim Öffnen: nur bekannte Felder, feste Größen und Datentypen, Texte ohne Steuerzeichen, keine Schlüssel, die es an jedem
// Objekt schon gibt (__proto__, constructor, toString …). Angezeigt wird alles nur mit textContent. Dateien von Fremden sind Angriffsfläche:
// test/test-weitergabe-boese.js.
var Weitergabe = (function () {
  'use strict';
  var PREFIX = 'SOLO:';
  var FV = 5; // Formatversion des Inhalts (siehe oben). 5 (26.12.2026): og = Wohnort vor dem anderen Elternteil geheim (ja, offen, nein); 2 (19.12.2026): neue Schreiben-Art „pfh“ (Höherstufung); 3 (21.12.2026): lotse.pruefung; 4 (25.12.2026): lotse.akte (Angaben für Anträge)
  // Krypto-Bausteine aus src/krypto.js (in der App davor eingebunden, in Node per require); Parameter dort, unverändert
  var K = typeof Krypto !== 'undefined' ? Krypto : require('./krypto.js');
  /* global AkteAuszug, OrtGeheim */
  var OG = typeof OrtGeheim !== 'undefined' ? OrtGeheim : require('./ort-geheim.js');
  var AZ = typeof AkteAuszug !== 'undefined' ? AkteAuszug : require('./akte-auszug.js');
  var ITER = K.ITER, SALZ = K.SALZ, IV = K.IV;
  var MAX_INHALT = 512 * 1024; // entpackter Inhalt (JSON) höchstens 512 KB
  var MAX_CODE = 1024 * 1024; // Kode höchstens 1 MB Text
  var MAX_DATEI = 2 * 1024 * 1024; // Datei höchstens 2 MB
  var MAX_FELD = 200 * 1024; // ein gespeicherter Wert (JSON-Text) höchstens 200 KB
  var MAX_LISTE = 2000; // Einträge je Liste in fremden Daten (vorher 500; das Haushaltsbuch hat keine feste Obergrenze)
  var QR_MAX = 25; // größte QR-Version, die noch sicher vom Bildschirm gescannt wird (Fehlerkorrektur L)
  var LANGS = ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'];
  // Gespeicherte Eingaben eines Vorgangs, die weitergegeben werden dürfen (Teil von Vorgaenge.DATEN; ohne die Haken der Beraterin)
  var FELDER = ['lotse.state', 'lotse.einfach', 'lotse.pflegecheck', 'lotse.pfaendung', 'lotse.haushalt', 'lotse.haken', 'lotse.ausziehen', 'lotse.fristliste', 'lotse.schulden', 'lotse.antraege', 'lotse.schreiben', 'lotse.pruefung', 'lotse.akte', 'lotse.akte-privat'];
  // lotse.pruefung: Eingaben aus „Brief prüfen“ (F7 Schritt 2, 21.12.2026), nur mit ausdrücklich gesetztem Haken und nur als Auszug (pruefungAuszug)
  // lotse.schreiben: in „Brief prüfen“ erstellte Widersprüche (Text, immer deutsch; src/app.js schreibenMerken), seit 13.12.2026 Teil der Weitergabe
  // lotse.antraege („Meine Anträge“) seit 13.12.2026 (Entscheidung E4). lotse.herkunft (Hinweis „von Ratsuchenden“) wird bewusst NICHT weitergegeben.
  // lotse.akte-check (Merker der Seite „auch für den Check nutzen?“): nie in FELDER
  // lotse.akte („Angaben für Anträge“, 25.12.2026): nur mit eigenem Haken, nie vorgewählt, nur als Auszug (src/akte-auszug.js), Aufenthalt nur mit zweitem Haken. lotse.akte-privat (Konto, Nummern): nur mit drittem Haken „nummern“, nur von Ratsuchenden (von 'rs') und nur zusammen mit lotse.akte; steht der Schlüssel im Inhalt, war der Haken gesetzt (auch leer: dann stehen Nummern in lotse.akte). Rückweg nie. Test [wg-akte], [wg-nummern]
  // Teile beim Weitergeben (Haken): je Feld einer, dazu 'p' = Name, Geburtsdatum, Anschrift, Telefon aus lotse.state (einzeln abwählbar, Datensparsamkeit)
  // – ohne 'p' gehen auch keine Widersprüche ('schreiben') mit, weil darin Name und Anschrift stehen (vorgangBauen)
  var TEIL_IDS = ['state', 'p', 'einfach', 'pflegecheck', 'pfaendung', 'antraege', 'akte', 'nummern', 'aufenthalt', 'schreiben', 'pruefung', 'fristliste', 'haken', 'schulden', 'haushalt', 'ausziehen'];
  var TEILE = ['hilfen', 'unterlagen', 'fristen', 'briefe'];
  var ZEILEN = ['h', 'h3', 'p', 'li', 'small', 'pre'];
  var MAX_BILD = 30 * 1024 * 1024; // Foto mit QR-Code höchstens 30 MB
  var STUECK = 1024; // Entpacken: so viele Byte auf einmal in den Entpacker (deflate bläht höchstens rund 1032-fach auf, also rund 1 MB je Stück)
  // Schlüssel, die es an jedem Objekt schon gibt (__proto__, constructor, toString, valueOf, hasOwnProperty …), sind in fremden Daten verboten:
  // sie könnten Prototypen verändern oder die App beim Umwandeln in Text abstürzen lassen
  function schluesselOk(n) { return typeof n === 'string' && /^[\w.|:-]{1,80}$/.test(n) && n !== 'prototype' && !(n in Object.prototype); }

  function fehler(art) { var e = new Error(art); e.art = art; return e; }
  function istObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  function nurFelder(o, erlaubt) { return Object.keys(o).every(function (k) { return erlaubt.indexOf(k) >= 0; }); }
  function einfach(v) { return v == null || typeof v === 'boolean' || (typeof v === 'number' && isFinite(v)) || (typeof v === 'string' && v.length <= 200); }
  function flach(o) { return istObj(o) && Object.keys(o).every(function (k) { return einfach(o[k]); }); }
  var zufall = K.zufall;
  function tagOk(s) { return typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s); }
  // Keine Steuerzeichen und keine Zeichen, die die Schreibrichtung umkehren (U+202A–U+202E: Text könnte anders aussehen, als er ist).
  // U+2066–U+2069 bleiben erlaubt: die App setzt sie selbst um Zahlen in Sprachen von rechts nach links (src/fmt.js).
  function steuerOk(s, mitZeilen) { return !(mitZeilen ? /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e]/ : /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e]/).test(s); }

  // ---------- base64url ----------
  var b64url = K.b64url;
  function unb64url(s) { var u = K.unb64url(s); if (!u) throw fehler('format'); return u; }
  function verbinden(teile) {
    var n = teile.reduce(function (a, t) { return a + t.length; }, 0), u = new Uint8Array(n), p = 0;
    teile.forEach(function (t) { u.set(t, p); p += t.length; });
    return u;
  }

  // ---------- Kompression (deflate-raw) ----------
  function kannKomprimieren() { return typeof globalThis.CompressionStream === 'function' && typeof globalThis.DecompressionStream === 'function'; }
  // max > 0 (Entpacken fremder Daten): Eingabe in kleinen Stücken, nach jedem Stück wird gewartet, bis der Leser nachgekommen ist.
  // So liegt nie mehr als rund 1 MB entpackt im Speicher, auch wenn 700 KB Kode mehrere 100 MB ergeben würden.
  function strom(bytes, Art, max) {
    var s = new Art('deflate-raw'), w = s.writable.getWriter(), r = s.readable.getReader(), teile = [], n = 0, stopp = false, st = max ? STUECK : 65536;
    function schreiben(i) {
      if (stopp) return Promise.resolve();
      if (i >= bytes.length) return w.close();
      return w.ready.then(function () { return stopp ? null : w.write(bytes.subarray(i, i + st)); }).then(function () { return schreiben(i + st); });
    }
    schreiben(0).catch(function () {});
    function weiter() {
      return r.read().then(function (x) {
        if (x.done) return verbinden(teile);
        n += x.value.length;
        if (max && n > max) {
          stopp = true; teile = [];
          try { r.cancel().catch(function () {}); } catch (e) {}
          try { w.abort().catch(function () {}); } catch (e) {}
          throw fehler('zuGross');
        }
        teile.push(x.value); return weiter();
      });
    }
    return weiter();
  }
  function packenZ(bytes) { return strom(bytes, globalThis.CompressionStream, 0); }
  function entpackenZ(bytes) {
    return strom(bytes, globalThis.DecompressionStream, MAX_INHALT).catch(function (e) { throw e && e.art === 'zuGross' ? e : fehler('kaputt'); });
  }

  // ---------- Verschlüsselung (WebCrypto) ----------
  var webCrypto = K.webCrypto;
  // Alte PIN (nur noch zum Öffnen alter Dateien): 4 bis 12 Ziffern
  function pinOk(pin) { return typeof pin === 'string' && /^\d{4,12}$/.test(pin); }
  // Weitergabe-Code: 32 Zeichen ohne Verwechslungsgefahr (keine 0/O, keine 1/I), 12 Zeichen = 60 Bit (5 Bit je Zeichen, gleichverteilt)
  var CODE_ZEICHEN = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', CODE_LAENGE = 12;
  function codeVorschlag() {
    var a = zufall(CODE_LAENGE), s = '';
    for (var i = 0; i < CODE_LAENGE; i++) { s += CODE_ZEICHEN.charAt(a[i] & 31); if (i % 4 === 3 && i < CODE_LAENGE - 1) s += '-'; } // 256 ist ein Vielfaches von 32: keine Verzerrung
    return s;
  }
  // Eingabe → 12 Zeichen (Groß-/Kleinschreibung, Leerzeichen und Striche egal; I und 1 gelten als L) oder null
  function codeNorm(s) {
    if (typeof s !== 'string') return null;
    var n = s.toUpperCase().replace(/[\s\-–—_.·]/g, '').replace(/[I1]/g, 'L');
    if (n.length !== CODE_LAENGE) return null;
    for (var i = 0; i < n.length; i++) if (CODE_ZEICHEN.indexOf(n.charAt(i)) < 0) return null;
    return n;
  }
  function codeOk(s) { return codeNorm(s) !== null; }
  // Nur noch für den Vergleich alter Tests und Hilfen: 6 Ziffern, gleichverteilt (ohne Modulo-Verzerrung). Neue Weitergaben nutzen codeVorschlag().
  function pinVorschlag() {
    var a = new Uint32Array(1), max = Math.floor(4294967296 / 1000000) * 1000000;
    do { globalThis.crypto.getRandomValues(a); } while (a[0] >= max);
    return String(a[0] % 1000000 + 1000000).slice(1);
  }

  // ---------- Kodieren und Dekodieren ----------
  // packen(inhalt, code) → Promise<'SOLO:…'>: immer verschlüsselt mit einem Weitergabe-Code (codeVorschlag). Ohne gültigen Code: Fehler „pin“.
  function packen(inhalt, code) {
    var c = codeNorm(code);
    if (c === null) return Promise.reject(fehler('pin'));
    return packenIntern(inhalt, c, 6);
  }
  // Nur für die Größenprüfung vor dem QR-Code (ohne Schlüsselableitung, schnell, wird nie weitergegeben): unverschlüsselter Kode
  function packenProbe(inhalt) { return packenIntern(inhalt, null, 0); }
  // Kleinste Formatversion, die diesen Inhalt lesen kann: 5 mit dem Merkmal „Wohnort geheim“ (eine ältere App würde die Anschrift ohne Warnung nutzen), 4 mit Angaben für Anträge, 3 mit Eingaben aus „Brief prüfen“, 2 mit einem Antrag auf Höherstufung (Art „pfh“)
  function fvNoetig(o) {
    if (o && o.og) return 5;
    if (o && o.daten && o.daten['lotse.akte'] != null) return 4;
    if (o && o.daten && o.daten['lotse.pruefung'] != null) return 3;
    var s = o && o.daten && o.daten['lotse.schreiben'], j = null;
    try { j = typeof s === 'string' ? JSON.parse(s) : s; } catch (e) { j = null; }
    return j && Array.isArray(j.e) && j.e.some(function (x) { return x && x.art === 'pfh'; }) ? 2 : 1;
  }
  // art: 0 = offen, 2 = alte PIN (nur Tests: so sahen alte Dateien aus), 6 = Weitergabe-Code
  function packenIntern(inhalt, geheim, art) {
    var sauber = pruefen(mitRueckfall(inhalt));
    if (!sauber) return Promise.reject(fehler('schema'));
    if (art === 2 && !pinOk(geheim)) return Promise.reject(fehler('pin'));
    if (art && !webCrypto()) return Promise.reject(fehler('technik'));
    var roh = new TextEncoder().encode(JSON.stringify(fvNoetig(sauber) > 1 ? Object.assign({ fv: fvNoetig(sauber) }, sauber) : sauber)); // fv nur, wenn der Inhalt sie braucht (spart Platz im QR-Code)
    if (roh.length > MAX_INHALT) return Promise.reject(fehler('zuGross'));
    var z = kannKomprimieren() ? packenZ(roh).then(function (k) { return k.length < roh.length ? { d: k, z: true } : { d: roh, z: false }; }, function () { return { d: roh, z: false }; }) : Promise.resolve({ d: roh, z: false });
    return z.then(function (x) {
      var merker = (x.z ? 1 : 0) | art;
      if (!art) return PREFIX + b64url(verbinden([new Uint8Array([1, merker]), x.d]));
      var salz = zufall(SALZ), iv = zufall(IV);
      var kopfB = new Uint8Array([1, merker]);
      return K.schluessel(geheim, salz, ITER).then(function (k) { return globalThis.crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv, additionalData: kopfB }, k, x.d); })
        .then(function (ct) { return PREFIX + b64url(verbinden([kopfB, salz, iv, new Uint8Array(ct)])); });
    });
  }
  function kopf(code) {
    if (typeof code !== 'string') throw fehler('format');
    code = code.trim();
    if (code.length > MAX_CODE) throw fehler('zuGross');
    if (code.indexOf(PREFIX) !== 0) throw fehler('format');
    var b = unb64url(code.slice(PREFIX.length));
    if (b.length >= 3 && b[0] > 1 && b[0] < 16) throw fehler('neuer'); // Kode-Version einer neueren App (größere Werte: kein SoLo-Kode)
    if (b.length < 3 || b[0] !== 1 || (b[1] & ~7) || ((b[1] & 4) && !(b[1] & 2))) throw fehler('format');
    if ((b[1] & 2) && b.length < 2 + SALZ + IV + 17) throw fehler('format');
    return { b: b, z: !!(b[1] & 1), pin: !!(b[1] & 2), code: !!(b[1] & 4) };
  }
  function brauchtPin(code) { try { return kopf(code).pin; } catch (e) { return false; } }
  // Was zum Öffnen nötig ist: 'code' (Weitergabe-Code, neu), 'pin' (alte Datei mit PIN) oder null (alte Datei ohne Verschlüsselung)
  function geheimArt(code) { try { var k = kopf(code); return k.code ? 'code' : k.pin ? 'pin' : null; } catch (e) { return null; } }
  function istCode(code) { try { kopf(code); return true; } catch (e) { return false; } }
  function istNeuer(code) { try { kopf(code); return false; } catch (e) { return e.art === 'neuer'; } }
  function zuNeu(v, max) { return typeof v === 'number' && v > max && v === Math.floor(v); }
  // auspacken(code, pin) → Promise<geprüfter Inhalt>; Fehler mit .art: neuer (aus einer neueren SoLo-Version), format, pin (PIN nötig), pinFalsch, zuGross, kaputt, schema, technik
  function auspacken(code, pin) {
    var k;
    try { k = kopf(code); } catch (e) { return Promise.reject(e); }
    var daten;
    if (k.pin) {
      if (pin == null || pin === '') return Promise.reject(fehler('pin'));
      if (!webCrypto()) return Promise.reject(fehler('technik'));
      var geheim = k.code ? codeNorm(String(pin)) : String(pin);
      if (geheim === null) return Promise.reject(fehler('pinFalsch')); // kein gültiger Code (falsche Länge, fremde Zeichen)
      var salz = k.b.subarray(2, 2 + SALZ), iv = k.b.subarray(2 + SALZ, 2 + SALZ + IV), ct = k.b.subarray(2 + SALZ + IV);
      daten = K.schluessel(geheim, salz, ITER).then(function (key) { return globalThis.crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv, additionalData: k.b.slice(0, 2) }, key, ct); })
        .then(function (pt) { return new Uint8Array(pt); }, function () { throw fehler('pinFalsch'); });
    } else daten = Promise.resolve(k.b.subarray(2));
    return daten.then(function (d) {
      if (!k.z) { if (d.length > MAX_INHALT) throw fehler('zuGross'); return d; }
      if (!kannKomprimieren()) throw fehler('technik');
      return entpackenZ(d);
    }).then(function (d) {
      var o;
      try { o = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(d)); } catch (e) { throw fehler('kaputt'); }
      if (istObj(o) && (zuNeu(o.fv, FV) || zuNeu(o.s, 1))) throw fehler('neuer'); // vor der strengen Prüfung: dort wären neue Felder nur „ungültig“
      var p = pruefen(o);
      if (!p) throw fehler('schema');
      return p;
    });
  }

  // ---------- Datei (.solo) ----------
  function datei(code) { return JSON.stringify({ format: 'solo', v: 1, code: code }); }
  // Text aus einer Datei (oder ein eingefügter Kode) → Kode; sonst Fehler 'format' bzw. 'zuGross'
  function ausDatei(text) {
    if (typeof text !== 'string') throw fehler('format');
    if (text.length > MAX_DATEI) throw fehler('zuGross');
    var s = text.replace(/^﻿/, '').trim();
    if (s.indexOf(PREFIX) === 0) { kopf(s); return s; }
    var o; try { o = JSON.parse(s); } catch (e) { throw fehler('format'); }
    if (istObj(o) && o.format === 'solo' && zuNeu(o.v, 1)) throw fehler('neuer');
    if (!istObj(o) || !nurFelder(o, ['format', 'v', 'code']) || o.format !== 'solo' || o.v !== 1) throw fehler('format');
    kopf(o.code);
    return o.code.trim();
  }

  // ---------- Prüfung des Inhalts (streng) ----------
  // Beliebiger gespeicherter Wert: begrenzte Tiefe und Größe, nur einfache Typen, harmlose Schlüssel, Texte ohne Steuerzeichen.
  // maxText: längster Text (Standard 5000). Widersprüche (lotse.schreiben) speichert die App bis 20 000 Zeichen (schreibenMerken in der App,
  // schreibenOk unten): dort gilt 20 000, sonst ging ein langer Widerspruch nie mit (Fund Mutationstest 14.12.2026, Test [wg-schema-schreiben]).
  function tiefOk(x, t, maxText) {
    maxText = maxText || 5000;
    if (t > 8) return false;
    if (x === null || typeof x === 'boolean') return true;
    if (typeof x === 'number') return isFinite(x);
    if (typeof x === 'string') return x.length <= maxText && steuerOk(x, true);
    if (Array.isArray(x)) return x.length <= MAX_LISTE && x.every(function (y) { return tiefOk(y, t + 1, maxText); }); // Haushaltsbuch: viele Buchungen (Zweitprüfung 13.12.2026); Größe begrenzt MAX_FELD
    if (typeof x !== 'object') return false;
    var k = Object.keys(x);
    return k.length <= 300 && k.every(function (n) { return schluesselOk(n) && tiefOk(x[n], t + 1, maxText); });
  }
  // Gespeicherte Angaben des Leistungs-Checks: s = einfache Werte (wie src/app.js blankState), bezug = Ja/Nein je Leistung,
  // sf = Stand von „Frage für Frage“ (src/schritte.js stand()), p = Briefdaten
  function stateOk(j) {
    if (!istObj(j) || !nurFelder(j, ['s', 'p', 'e', 'big', 'sf']) || !istObj(j.s)) return false;
    if ((j.e != null && typeof j.e !== 'boolean') || (j.big != null && typeof j.big !== 'boolean')) return false;
    if (j.p != null && (!istObj(j.p) || !nurFelder(j.p, ['name', 'geb', 'strasse', 'ort', 'tel']) || !Object.keys(j.p).every(function (k) { return typeof j.p[k] === 'string' && j.p[k].length <= 200 && steuerOk(j.p[k], false); }))) return false;
    // k = Haken der Sammelfrage, t = „Genauer rechnen“ gewählt (kurzer Kern, ab Benchmark 1.12.2026)
    var kurzeListe = function (l, n) { return Array.isArray(l) && l.length <= n && l.every(function (x) { return typeof x === 'string' && x.length <= 80; }); };
    if (j.sf != null && (!istObj(j.sf) || !nurFelder(j.sf, ['pos', 'ja', 'k', 't']) || (j.sf.pos != null && (typeof j.sf.pos !== 'string' || j.sf.pos.length > 80)) ||
      (j.sf.ja != null && !kurzeListe(j.sf.ja, 300)) || (j.sf.k != null && !kurzeListe(j.sf.k, 40)) || (j.sf.t != null && j.sf.t !== 1))) return false;
    return Object.keys(j.s).every(function (k) {
      var v = j.s[k];
      if (k === 'bezug') return v == null || (istObj(v) && Object.keys(v).every(function (b) { return typeof v[b] === 'boolean'; }));
      return einfach(v);
    });
  }
  // ---------- Wertgrenzen des Leistungs-Checks (Prüfrunde 7 F2, Test [wg-kappen]) ----------
  // stateOk prüft nur Form und Typ. Unmögliche Werte rechneten mit und konnten ein falsches „ja“ ergeben (−900 € Miete: Kinderzuschlag, unlesbares Brutto: Wohngeld).
  // Hier dieselben Grenzen wie die Eingabefelder (src/schritte.js setze und FRAGEN, Formular in der App):
  //  - unlesbar oder negativ → leer (gilt als „nicht angegeben“, höchstens „möglich“)
  //  - Einkommen und Vermögen zu groß → Höchstwert, nicht leer: darf nie zu „fehlt“ und damit zu mehr Anspruch werden
  //  - Ausgaben (Miete, Heizkosten, gezahlter Unterhalt) zu groß → leer: der Höchstwert ergäbe mehr Anspruch (Prüfer-Fund PR #388)
  // Andere Auswahlwerte prüfen die Regeln selbst (unbekannt = nicht angegeben); die Einfachen Fragen lesen ihre Texte über Fmt.parse.
  var MAX_MONAT = 1000000, MAX_WERT = 100000000; // € im Monat bzw. Vermögen/Auto: weit über jeder echten Eingabe (die Felder fragen bei hohen Beträgen nur nach)
  var BETRAEGE = { haus: ['egVor', 'egNach'], arbeit: ['lohnVorher'], wohnen: ['miete', 'heizkosten'],
    geld: ['ek1Brutto', 'ek1Netto', 'ek1bBetrag', 'ek2Brutto', 'ek2Netto', 'ek2bBetrag', 'brutto', 'brutto2', 'netto', 'zusatzRente', 'unterhalt', 'waisen', 'kindEink', 'uzBetrag', 'vermoegen', 'autoWert'] };
  var AUSGABEN = ['miete', 'heizkosten', 'uzBetrag'];
  // s = Angaben des Checks → { s: bereinigte Kopie, teile: Bereiche mit geänderten Werten (haus, gesund, arbeit, wohnen, geld) }. jahr: nur für Tests
  function stateKappen(s, jahr) {
    if (!istObj(s)) return { s: s, teile: [] };
    var r = Object.assign({}, s), an = {};
    var setze = function (k, v, teil) { r[k] = v; an[teil] = true; };
    var da = function (k) { return Object.prototype.hasOwnProperty.call(r, k) && r[k] !== '' && r[k] != null; };
    var ganz = function (k, min, max) { // Zähler: ganze Zahl in den Grenzen; nur andere Schreibweise ('2' statt 2) ist keine Änderung
      var z = typeof r[k] === 'boolean' ? NaN : Number(r[k]), v = isFinite(z) ? Math.max(min, Math.min(max, Math.floor(z))) : min;
      if (z === v) r[k] = v; else setze(k, v, 'haus');
    };
    if (da('adults')) ganz('adults', 1, 2);
    if (da('kids')) ganz('kids', 0, 8);
    if (da('young')) ganz('young', 0, Math.min(8, 12 - (r.adults === 2 ? 2 : 1) - (r.kids || 0)));
    if (da('kidsU6')) ganz('kidsU6', 0, r.kids || 0);
    if (da('kids14')) ganz('kids14', 0, (r.kids || 0) - (r.kidsU6 || 0));
    if (da('gebJahr') && !(/^\d{4}$/.test(String(r.gebJahr)) && Number(r.gebJahr) >= 1900 && Number(r.gebJahr) <= (jahr || new Date().getFullYear()))) setze('gebJahr', '', 'haus');
    if (da('mietstufe') && !/^[1-7]$/.test(String(r.mietstufe))) setze('mietstufe', '', 'wohnen');
    if (da('bhWeitere') && !/^[1-3]$/.test(String(r.bhWeitere))) setze('bhWeitere', '', 'gesund'); // weitere Menschen mit Behinderung: die Regeln rechnen mit der Zahl
    if (da('plz') &&!/^\d{1,5}$/.test(String(r.plz))) setze('plz', '', 'wohnen');
    Object.keys(BETRAEGE).forEach(function (teil) {
      BETRAEGE[teil].forEach(function (k) {
        if (!da(k)) return;
        var ok = typeof r[k] === 'number' ? r[k] >= 0 : typeof r[k] === 'string' && /^\s*\d+([.,]\d*)?\s*$/.test(r[k]); // Texte liest num in src/rules.js genauso
        var max = k === 'vermoegen' || k === 'autoWert' ? MAX_WERT : MAX_MONAT;
        if (!ok) setze(k, '', teil); else if (Number(String(r[k]).replace(',', '.')) > max) setze(k, AUSGABEN.indexOf(k) >= 0 ? '' : max, teil);
      });
    });
    return { s: r, teile: ['haus', 'gesund', 'arbeit', 'wohnen', 'geld'].filter(function (t) { return an[t]; }) };
  }
  // Gespeicherter Wert lotse.state (JSON-Text) → { v: JSON-Text mit möglichen Werten, teile }
  function stateTextKappen(v) {
    var j = jsonOder(v); if (!istObj(j)) return { v: v, teile: [] };
    var k = stateKappen(j.s); j.s = k.s;
    return { v: JSON.stringify(j), teile: k.teile };
  }
  // Einfache Version (src/app.js esLeer): einfache Werte, dazu flache Listen zum Ankreuzen (mz, schon)
  function einfachOk(j) {
    if (!istObj(j) || !nurFelder(j, ['es', 'an']) || (j.an != null && typeof j.an !== 'boolean')) return false;
    return j.es == null || (istObj(j.es) && Object.keys(j.es).every(function (k) { return einfach(j.es[k]) || flach(j.es[k]); }));
  }
  // Pfändungsschutz (src/app.js pfLeer): nur die bekannten Felder mit einfachen Werten
  function pfaendungOk(j) {
    return istObj(j) && nurFelder(j, ['art', 'schritt', 'netto', 'pers', 'kg', 'kiz']) && Object.keys(j).every(function (k) { return einfach(j[k]); }) &&
      (j.art == null || ['', 'lohn', 'konto'].indexOf(j.art) >= 0) && (j.schritt == null || (typeof j.schritt === 'number' && j.schritt >= 0 && j.schritt <= 20 && j.schritt === Math.floor(j.schritt)));
  }
  // Pflege-Einschätzung: Antworten wie erweiterungen/pflege-assistent.js neu() (Listen sind Objekte mit einfachen Werten, nie null) und Ergebnis { pg, punkte, datum }
  function oderFlach(v) { return einfach(v) || flach(v) || (Array.isArray(v) && v.length <= 50 && v.every(einfach)); }
  function antwortenOk(a) {
    if (!istObj(a) || !nurFelder(a, ['v', 'alterJahre', 'alterMonate', 'vor', 'stufen', 'm5', 'm5Hilfe', 'm5Wahl', 'inkontinenz', 'ink', 'sonde', 'k4K', 'bk', 'pos'])) return false;
    if (!['v', 'alterJahre', 'alterMonate', 'k4K', 'bk', 'pos'].every(function (k) { return einfach(a[k]); }) || (a.pos != null && !(typeof a.pos === 'number' && a.pos >= 0 && a.pos <= 500 && a.pos === Math.floor(a.pos)))) return false;
    if (!['vor', 'stufen', 'm5Hilfe', 'inkontinenz'].every(function (k) { return a[k] === undefined || flach(a[k]); })) return false;
    if (!['m5', 'm5Wahl'].every(function (k) { return a[k] === undefined || (istObj(a[k]) && Object.keys(a[k]).every(function (n) { return oderFlach(a[k][n]); })); })) return false;
    return oderFlach(a.ink) && oderFlach(a.sonde);
  }
  function pflegeOk(j) {
    return istObj(j) && nurFelder(j, ['antworten', 'schaetzung']) && (j.antworten == null || antwortenOk(j.antworten)) &&
      (j.schaetzung == null || (flach(j.schaetzung) && nurFelder(j.schaetzung, ['pg', 'punkte', 'datum']) && (j.schaetzung.datum == null || tagOk(j.schaetzung.datum))));
  }
  // ---------- Eingaben aus „Brief prüfen“ (lotse.pruefung, erweiterungen/vorschau.js pruefStand) ----------
  var PRUEF_TEILE = ['bs', 'ga', 'wg', 'kz', 'pf', 'nk'];
  function pruefungOk(j) {
    if (!istObj(j) || !nurFelder(j, PRUEF_TEILE.concat(['v', 'n'])) || j.v !== 1 || !PRUEF_TEILE.some(function (p) { return istObj(j[p]); })) return false;
    if (j.n != null && !(istObj(j.n) && nurFelder(j.n, ['eigen', 'nr', 'kopf']))) return false;
    return PRUEF_TEILE.every(function (p) {
      var t = j[p]; if (t == null) return true;
      return istObj(t) && nurFelder(t, ['f', 'z', 'art', 'u', 'st']) && istObj(t.f) && Object.keys(t.f).every(function (k) { return Array.isArray(t.f[k]) && k.indexOf(p + '-') === 0; }) &&
        (t.z == null || Array.isArray(t.z)) && (t.u == null || Array.isArray(t.u)) && (t.st == null || istObj(t.st));
    });
  }
  // Auszug für die Weitergabe (und noch einmal beim Empfang): Briefe einer anderen Person gehen nie mit, auch nicht beiseitegelegte Angaben, ihr Name
  // oder ihre Nummer. ohneEigen = Pflege-Einschätzung abgewählt: auch die Karten, die aus ihr entstanden sind, bleiben hier. → JSON-Text oder null
  function pruefungAuszug(v, ohneEigen) {
    var j = jsonOder(v); if (!istObj(j) || j.v !== 1) return null;
    var o = { v: 1 }, n = 0;
    PRUEF_TEILE.forEach(function (p) {
      var t = j[p]; if (!istObj(t)) return;
      var st = istObj(t.st) ? t.st : {};
      if (st.fremd) return;
      if (istObj(t.f)) Object.keys(t.f).forEach(function (k) { if (k.indexOf(p + '-') !== 0) delete t.f[k]; });
      delete st.halt; delete st.wer; if (istObj(st.lf)) { st.lf.wer = null; st.lf.hh = null; }
      if (p === 'pf' && istObj(st.pf)) {
        var x = st.pf, w = x.wer;
        if (istObj(w)) { if (w.akt !== w.eig) return; w.pers = []; w.gleich = Array.isArray(w.gleich) ? w.gleich.filter(function (y) { return Array.isArray(y) && y[1] === w.akt; }) : []; }
        // Texte, die zum Brief einer anderen Person geschrieben wurden (vorschau.js pfKartePerson), bleiben hier, außer der Haken
        // nimmt sie ausdrücklich für den offenen Brief (bei jedem Wechsel der Person fällt er weg)
        if (Array.isArray(x.karten)) x.karten = x.karten.filter(function (k) { return istObj(k) && (!k.wer || k.mit === true || (istObj(w) && k.wer === w.akt)); });
        if (ohneEigen) ['pf-alter', 'pf-monate'].forEach(function (id) { var a = istObj(t.f) && t.f[id]; if (!Array.isArray(a) || !istObj(a[1]) || a[1].ausCheck == null) return; if (a[1].ausCheck === a[0]) delete t.f[id]; else delete a[1].ausCheck; });
        if (ohneEigen) { delete x.eigen; if (Array.isArray(x.karten)) x.karten = x.karten.filter(function (k) { return istObj(k) && k.auto !== true && k.fest !== true && !k.typ; }); }
      }
      o[p] = t; n++;
    });
    if (!n) return null;
    if (istObj(j.n)) o.n = j.n;
    return JSON.stringify(o);
  }
  var FELD_OK = { 'lotse.akte-privat': function (j) { return AZ.privatOk(j); }, 'lotse.akte': function (j) { return AZ.formOk(j); }, 'lotse.pruefung': pruefungOk, 'lotse.state': stateOk, 'lotse.einfach': einfachOk, 'lotse.pfaendung': pfaendungOk, 'lotse.pflegecheck': pflegeOk, 'lotse.fristliste': function (j) { return fristenOk(j); },
    'lotse.haushalt': istObj, 'lotse.haken': istObj, 'lotse.ausziehen': istObj, 'lotse.schulden': istObj, 'lotse.antraege': function (j) { return antraegeOk(j); }, 'lotse.schreiben': function (j) { return schreibenOk(j); } };
  // „Meine Anträge“ (src/antraege.js leer/normiere): { v: 1, a: { <Leistung>: { … } } }; Einzelheiten prüft Antraege.normiere beim Laden
  function antraegeOk(j) { return istObj(j) && nurFelder(j, ['v', 'a']) && j.v === 1 && istObj(j.a) && Object.keys(j.a).length <= 80 && Object.keys(j.a).every(function (k) { return istObj(j.a[k]); }); }
  // Widersprüche aus „Brief prüfen“: { v: 1, e: [{ art: 'bs'|'ga'|'wg'|'kz'|'pf', text, datum }] }, höchstens einer je Art
  // 'pfh' = Antrag auf Höherstufung (seit FV 2; Prüfrunde 8, 19.12.2026: vorher überschrieb er den gespeicherten Pflege-Widerspruch)
  var SCHREIBEN_ARTEN = ['bs', 'ga', 'wg', 'kz', 'pf', 'pfh'];
  function schreibenOk(j) {
    if (!istObj(j) || !nurFelder(j, ['v', 'e']) || j.v !== 1 || !Array.isArray(j.e) || j.e.length > SCHREIBEN_ARTEN.length) return false;
    var arten = [];
    return j.e.every(function (x) {
      var ok = istObj(x) && nurFelder(x, ['art', 'text', 'datum']) && SCHREIBEN_ARTEN.indexOf(x.art) >= 0 && arten.indexOf(x.art) < 0 &&
        typeof x.text === 'string' && x.text.length > 0 && x.text.length <= 20000 && steuerOk(x.text, true) && (x.datum == null || tagOk(x.datum));
      if (ok) arten.push(x.art);
      return ok;
    });
  }
  function fristenOk(f) { return istObj(f) && nurFelder(f, ['v', 'e']) && f.v === 1 && Array.isArray(f.e) && f.e.length <= 50 && f.e.every(function (e) { return istObj(e) && tiefOk(e, 2); }); }
  function text(s, max, zeilen) {
    if (typeof s !== 'string' || s.length > max || !steuerOk(s, zeilen)) return null;
    return s;
  }
  function zeileOk(z) {
    if (!istObj(z) || !nurFelder(z, ['art', 'k', 'de']) || ZEILEN.indexOf(z.art) < 0) return null;
    var max = z.art === 'pre' ? 20000 : 2000, pre = z.art === 'pre';
    var k = text(z.k, max, pre); if (k == null || !k.length) return null;
    var de = z.de == null ? null : text(z.de, max, pre); if (z.de != null && de == null) return null;
    return { art: z.art, k: k, de: de };
  }
  function blattOk(b) {
    if (!istObj(b) || !nurFelder(b, ['l', 'rtl', 'zwei', 'titel', 'kopf', 'abschnitte'])) return null;
    if (LANGS.indexOf(b.l) < 0 || typeof b.rtl !== 'boolean' || typeof b.zwei !== 'boolean' || !Array.isArray(b.abschnitte)) return null;
    if (!b.abschnitte.length || b.abschnitte.length > TEILE.length) return null;
    var titel = zeileOk(b.titel), kz = zeileOk(b.kopf); if (!titel || !kz) return null;
    var gesehen = [], ab = [];
    for (var i = 0; i < b.abschnitte.length; i++) {
      var a = b.abschnitte[i];
      if (!istObj(a) || !nurFelder(a, ['teil', 'h', 'zeilen']) || TEILE.indexOf(a.teil) < 0 || gesehen.indexOf(a.teil) >= 0 || !Array.isArray(a.zeilen) || a.zeilen.length > 600) return null;
      var h = zeileOk(a.h); if (!h) return null;
      var z = a.zeilen.map(zeileOk); if (z.some(function (x) { return !x; })) return null;
      gesehen.push(a.teil); ab.push({ teil: a.teil, h: h, zeilen: z });
    }
    return { l: b.l, rtl: b.rtl, zwei: b.zwei, titel: titel, kopf: kz, abschnitte: ab };
  }
  // pruefen(o) → bereinigte Kopie (nur bekannte Felder) oder null
  function pruefen(o) {
    if (!istObj(o) || o.s !== 1 || !nurFelder(o, ['s', 'fv', 'typ', 'name', 'datum', 'daten', 'blatt', 'fristen', 'von', 'l', 'og'])) return null;
    if (o.fv !== undefined && !(typeof o.fv === 'number' && o.fv >= 1 && o.fv <= FV && o.fv === Math.floor(o.fv))) return null; // gehört zur Hülle, steht nicht im Ergebnis
    var name = o.name == null ? '' : text(o.name, 24, false); if (name == null) return null;
    if (o.datum != null && !tagOk(o.datum)) return null;
    var r = { s: 1, typ: o.typ, name: name, datum: o.datum || null };
    if (o.typ === 'vorgang') {
      if (!istObj(o.daten) || o.blatt !== undefined || o.fristen !== undefined) return null;
      var d = {}, n = 0, keys = Object.keys(o.daten);
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i], v = o.daten[k], j;
        if (FELDER.indexOf(k) < 0 || typeof v !== 'string' || v.length > MAX_FELD) return null;
        try { j = JSON.parse(v); } catch (e) { return null; }
        // lotse.pruefung: zwei Ebenen tiefer (Zeilen mit Herkunft aus dem Check) und längere Texte (Stand des Checks als Vergleichswert)
        if (!tiefOk(j, k === 'lotse.pruefung' || k === 'lotse.akte' ? -2 : 0, k === 'lotse.schreiben' ? 20000 : k === 'lotse.pruefung' ? 50000 : 5000)) return null;
        if (!FELD_OK[k](j)) return null; // je Feld die bekannte Form (Haushalt, Haken, „Ich ziehe aus“, Schulden prüft zusätzlich das jeweilige Modul beim Laden)
        d[k] = k === 'lotse.antraege' ? ohneMerk(v) : v; n++; // fremde Momentaufnahmen auch beim Empfang nie übernehmen
      }
      if (!n) return null;
      if (d['lotse.akte-privat'] != null && !(o.von === 'rs' && d['lotse.akte'] != null)) return null; // Konto und Nummern nur von Ratsuchenden und nur mit den Angaben, zu denen sie gehören
      r.daten = d;
      if (o.von != null) { if (o.von !== 'rs') return null; r.von = 'rs'; }
      if (o.og != null) { if (!/^(ja|offen|nein)$/.test(o.og)) return null; r.og = o.og; }
      if (o.l != null) { if (LANGS.indexOf(o.l) < 0) return null; r.l = o.l; }
    } else if (o.typ === 'auswahl') {
      if (o.daten !== undefined || o.von !== undefined || o.l !== undefined || o.og !== undefined) return null;
      var b = blattOk(o.blatt); if (!b) return null;
      r.blatt = b;
      if (o.fristen != null) { if (!fristenOk(o.fristen)) return null; r.fristen = { v: 1, e: JSON.parse(JSON.stringify(o.fristen.e)) }; }
    } else return null;
    return r;
  }

  // ---------- Ganzer Vorgang: Teile wählen, bauen, Größe (2-W1/2-W2, 13.12.2026; genutzt von src/klient.js in beide Richtungen) ----------
  function jsonOder(v) { if (typeof v !== 'string') return null; try { return JSON.parse(v); } catch (e) { return null; } }
  function pLeer(p) { return !istObj(p) || !Object.keys(p).some(function (k) { return typeof p[k] === 'string' && p[k].trim(); }); }
  // daten = gespeicherte Werte des Vorgangs (Schlüssel → JSON-Text). Ergebnis: [{ id, n (Anzahl, nur Fristen), ok (Teil allein gültig) }] in fester Reihenfolge.
  // ok = false: der Teil allein besteht die Prüfung nicht (z. B. zu groß) – die App bietet ihn dann nicht an und sagt es.
  // nr: Haken „nummern“ möglich (Weg Ratsuchende → Beratung auf dem eigenen Gerät, ctx.nummernErlaubt in src/klient.js). Nie bei einem Vorgang, der selbst von Ratsuchenden gekommen ist (lotse.herkunft)
  function nrErlaubt(daten, nr) { return nr === true && (jsonOder((daten || {})['lotse.herkunft']) || {}).von !== 'rs'; }
  function vorgangTeile(daten, nr) {
    var rs = nrErlaubt(daten, nr);
    daten = daten || {};
    var out = [];
    TEIL_IDS.forEach(function (id) {
      if (id === 'p') { var st = jsonOder(daten['lotse.state']); if (st && !pLeer(st.p)) out.push({ id: 'p', ok: true }); return; }
      if (id === 'nummern') { if (rs && out.some(function (x) { return x.id === 'akte' && x.ok; }) && AZ.hatNummern(jsonOder(daten['lotse.akte']), jsonOder(daten['lotse.akte-privat']))) out.push({ id: id, ok: true }); return; }
      if (id === 'aufenthalt') { if (!out.some(function (x) { return x.id === 'akte' && x.ok; })) return; var ak = jsonOder(daten['lotse.akte']); if (AZ.hatAufenthalt(ak)) out.push({ id: id, ok: true }); return; } // zweiter Haken zu „Angaben für Anträge“
      var k = 'lotse.' + id, v = daten[k];
      if (id === 'antraege') v = ohneMerk(v);
      if (id === 'antraege' || id === 'haken') v = ohneAsyl(id, v);
      if (typeof v !== 'string' || !v || v === '{}' || v === 'null') return;
      var j = jsonOder(v);
      if (id === 'fristliste' && !(j && Array.isArray(j.e) && j.e.length)) return;
      if (id === 'antraege' && !(j && istObj(j.a) && Object.keys(j.a).length)) return;
      if (id === 'schreiben' && !(j && Array.isArray(j.e) && j.e.length)) return;
      // Werden immer gespeichert, auch leer: nur echte Angaben zählen (sonst stünde „Pfändungsschutz“ bei jedem Vorgang)
      if (id === 'pfaendung' && !(j && (j.art || j.netto))) return;
      if (id === 'einfach' && !(j && istObj(j.es) && Object.keys(j.es).some(function (n) { var x = j.es[n]; return x !== '' && x != null && x !== false && !(istObj(x) && !Object.keys(x).length); }))) return;
      if (id === 'akte') { if (!AZ.voll(j)) return; v = akteAuszug(v, true, true); }
      if (id === 'state' && !stateBefuellt(j)) return;
      if (id === 'pruefung') { v = pruefungAuszug(v); if (!v) return; }
      var probe = {}; probe[k] = id === 'state' ? ohneP(v) : v;
      var x = { id: id, ok: !!pruefen({ s: 1, typ: 'vorgang', daten: probe }) };
      if (!x.ok && id === 'akte' && !AZ.formOk(jsonOder(v))) x.defekt = true; // nicht zu groß, sondern beschädigt: eigener Satz (src/klient.js)
      if (id === 'fristliste' || id === 'schreiben') x.n = j.e.length;
      if (id === 'akte') x.themen = AZ.themen(j);
      out.push(x);
    });
    return out;
  }
  // Sagt auch der Check etwas über den Aufenthalt? Er geht dort immer mit: Ohne ihn rechnete die Beratung falsch. Der Satz steht am Check und am zweiten Haken
  function aufenthaltImCheck(daten) { var j = jsonOder((daten || {})['lotse.state']), s = (j && j.s) || {}; return !!s.aufenthalt || Object.keys(s).some(function (k) { return s[k] === 'asylblg'; }) || !!(Array.isArray(s.einkommen) && s.einkommen.some(function (e) { return e && e.art === 'asylblg'; })); }
  var STATE_GRUND = { adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0 };
  function stateBefuellt(j) {
    if (!istObj(j) || !istObj(j.s)) return false;
    return Object.keys(j.s).some(function (k) {
      var v = j.s[k];
      if (k === 'bezug') return istObj(v) && Object.keys(v).some(function (b) { return v[b] === true; });
      if (Object.prototype.hasOwnProperty.call(STATE_GRUND, k)) return v != null && v !== '' && Number(v) !== STATE_GRUND[k];
      return v !== '' && v != null && v !== false;
    });
  }
  // Gemeinsame Leer-Prüfung eines Vorgangs (Fehlerart „Leer-Erkennung nur am Check“, Prüfrunde 5 F1/F2, 15.12.2026): ein Vorgang ist nur leer,
  // wenn KEIN Bereich echte Angaben hat – Check und Person (Standardwerte wie „1 Erwachsener“ zählen nicht), Fristen, Bescheid/Widerspruch,
  // Pflege, Anträge, Einfache Fragen, Pfändung, Haken, Haushalt, Schulden, Ausziehen, Blatt der Beratung, Herkunft. Dieselbe Funktion für
  // „Neuer Fall“ (leeren Standard-Vorgang nur benennen), Fallliste und Farbmarken (src/faelle.js über die App) und die Weitergabe (vorgangTeile).
  // Kontoauszug-Übernahmen landen im Check (lotse.state). Nicht gespeicherte Eingaben (Bescheid-/Gutachten-Prüfung) prüft die App zusätzlich.
  // lotse.pruefung: gespeicherte Eingaben der Bescheid-Prüfung (F7, 20.12.2026); zählt als Angabe, auch wenn nur der Brief einer anderen Person darin steht (der nie weitergegeben wird)
  var LEER_EXTRA = ['lotse.klient-blatt', 'lotse.fallnotiz', 'lotse.beratung-haken', 'lotse.herkunft', 'lotse.pruefung', 'lotse.akte', 'lotse.akte-privat', 'lotse.akte-check', 'lotse.akte.defekt', 'lotse.akte-privat.defekt', 'lotse.haushalt.defekt', 'lotse.schulden.defekt', 'lotse.ausziehen.defekt', 'lotse.pruefung.defekt']; // .defekt: gesicherter alter Stand zählt als Angabe
  function tiefVoll(v) { return v != null && v !== '' && v !== false && !(typeof v === 'object' && !Object.keys(v).some(function (k) { return tiefVoll(v[k]); })); }
  function vorgangLeer(daten) {
    daten = daten || {};
    var teile = vorgangTeile(daten).filter(function (x) { return x.id === 'state' || x.id === 'p' || tiefVoll(jsonOder(daten['lotse.' + x.id])); });
    if (teile.length) return false;
    return !LEER_EXTRA.some(function (k) { var j = jsonOder(daten[k]); if (k === 'lotse.akte-privat' && istObj(j)) j = Object.assign({}, j, { salz: '' }); return j == null ? typeof daten[k] === 'string' && !!daten[k].trim() : tiefVoll(j); }); // salz: Zufallswert für die Prüfzahlen, keine Angabe
  }
  // Ist der Teil gewählt? Eingaben aus „Brief prüfen“ nur, wenn der Haken ausdrücklich gesetzt ist (Datensparsamkeit: Aktenzeichen, Gutachten);
  // alle anderen Teile sind vorgewählt
  // „Angaben für Anträge“ und Aufenthalt ebenso: nie vorgewählt
  function teilAn(id, wahl) { return /^(pruefung|akte|aufenthalt|nummern)$/.test(id) ? !!wahl && wahl[id] === true : !wahl || wahl[id] !== false; }
  // Text der Akte → Auszug als Text; null: nicht lesbar
  function akteAuszug(v, mitAufenthalt, mitNr, fehltNoch) { var j = jsonOder(v); return istObj(j) && Array.isArray(j.personen) ? JSON.stringify(AZ.auszug(j, mitAufenthalt, mitNr, fehltNoch)) : null; }
  // Momentaufnahme je Antrag (src/aenderung.js): enthält Angaben aus dem Check (Miete, Einkommen, Gesundheit) und bleibt immer auf diesem Gerät, auch wenn
  // nur „Meine Anträge“ gewählt ist; beim Empfang (pruefen) wird sie ebenfalls entfernt. Test [aend-weitergabe]
  function ohneMerk(v) { var j = jsonOder(v); if (!istObj(j) || !istObj(j.a)) return v; var neu = 'x' in j; delete j.x; // x: Merker der Ansicht (weggeklickt, Antworten)
    Object.keys(j.a).forEach(function (k) { ['antr', 'merkGez', 'wieder', 'zurueck', 'zweifel'].forEach(function (f) { if (istObj(j.a[k]) && f in j.a[k]) { delete j.a[k][f]; neu = true; } }); }); return neu ? JSON.stringify(j) : v; }
  // „Meine Anträge“ und Laufzettel: Ein Eintrag zu Asylbewerberleistungen verrät den Aufenthalt und geht nur mit dem Aufenthalts-Haken mit (Prüferfund G3, 25.12.2026). null: nichts übrig. Test [wg-asyl]
  function ohneAsyl(id, v) { var j = jsonOder(v), o = id === 'antraege' ? j && j.a : j; if (!istObj(o)) return v; var k = Object.keys(o), w = k.filter(function (x) { return /asyl/i.test(x); }); if (!w.length) return v; if (w.length === k.length) return null; w.forEach(function (x) { delete o[x]; }); return JSON.stringify(j); }
  function ohneP(v) { var j = jsonOder(v); if (!istObj(j)) return v; delete j.p; return JSON.stringify(j); }
  // wahl = { id: true } (fehlt ein id, gilt er als gewählt). meta = { name, datum, von, l, nummern: true = Konto und Nummern erlaubt, kontoFehlt }. → Inhalt (ungeprüft) oder null (nichts gewählt)
  // Weitergabe an ältere Fassungen (Nachprüfung Fable PR #377, Entscheidung „sicherer Weg“): Fristen mit den neuen Arten (Einspruch, Klage gegen die
  // Einspruchsentscheidung, Klage ohne Vorverfahren; src/fristen.js) gehen zusätzlich als Rückfall mit: art 'wid', stelle 'andere' (ältere Apps
  // zeigen dann „Widerspruch, Einspruch oder Klage“ mit demselben Fristende) und art2/stelle2 mit der neuen Art (neue Apps lesen art2). Test [fri-wort-alt].
  var ARTEN_NEU = ['ein', 'klageein', 'klagebe'];
  function rueckfallListe(j) { // { v, e } → neue Liste mit Rückfall oder dieselbe (nichts zu tun; mehrfach anwendbar)
    if (!istObj(j) || !Array.isArray(j.e)) return j;
    var neu = false;
    var e = j.e.map(function (e) {
      if (!istObj(e) || ARTEN_NEU.indexOf(e.art) < 0) return e;
      neu = true; var x = Object.assign({}, e, { art: 'wid', stelle: 'andere', art2: e.art });
      if (e.stelle) x.stelle2 = e.stelle;
      return x;
    });
    return neu ? Object.assign({}, j, { e: e }) : j;
  }
  function fristenRueckfall(v) { var j = jsonOder(v), r = rueckfallListe(j); return r !== j ? JSON.stringify(r) : v; }
  // Prüfrunde 7 F1: JEDER Export-Weg (ganzer Vorgang in beide Richtungen, Blatt „Für Klient zusammenstellen“ mit o.fristen, QR-Probe) läuft
  // durch packenIntern und bekommt hier den Rückfall – nicht nur vorgangBauen. Test [fri-wort-alt] (alle Wege).
  function mitRueckfall(o) {
    if (!istObj(o)) return o;
    if (o.typ === 'vorgang' && istObj(o.daten) && typeof o.daten['lotse.antraege'] === 'string') {
      var am = ohneMerk(o.daten['lotse.antraege']);
      if (am !== o.daten['lotse.antraege']) { o = Object.assign({}, o, { daten: Object.assign({}, o.daten) }); o.daten['lotse.antraege'] = am; }
    }
    if (o.typ === 'vorgang' && istObj(o.daten) && typeof o.daten['lotse.fristliste'] === 'string') {
      var v = fristenRueckfall(o.daten['lotse.fristliste']);
      if (v !== o.daten['lotse.fristliste']) { var d = Object.assign({}, o.daten); d['lotse.fristliste'] = v; return Object.assign({}, o, { daten: d }); }
    }
    if (o.typ === 'auswahl' && istObj(o.fristen)) { var f = rueckfallListe(o.fristen); if (f !== o.fristen) return Object.assign({}, o, { fristen: f }); }
    return o;
  }
  function ortMerkmal(daten) { daten = daten || {}; return OG.merkmal(jsonOder(daten['lotse.akte']), (jsonOder(daten['lotse.state']) || {}).s, jsonOder(daten['lotse.antraege'])); }
  function vorgangBauen(daten, wahl, meta) {
    meta = meta || {}; wahl = wahl || {};
    var an = function (id) { return teilAn(id, wahl); };
    var nrDarf = meta.von === 'rs' && nrErlaubt(daten, meta.nummern), alle = vorgangTeile(daten, nrDarf), pAb = alle.some(function (x) { return x.id === 'p'; }) && !an('p');
    // Eingaben aus „Brief prüfen“ enthalten Name, Anschrift und Werte aus dem Check: nur zusammen mit beiden (ohne den Check hielte die App beim
    // Empfänger die übernommenen Werte für überholt und leerte sie). Test [wg-pruefung].
    var prAb = pAb || alle.some(function (x) { return x.id === 'state' && !(x.ok && an('state')); });
    // Widersprüche enthalten Absender (Name, Anschrift) und Aktenzeichen: ist „Name und Anschrift“ abgewählt, gehen sie nie mit (Prüfer-Fund 13.12.2026;
    // die Haken in src/klient.js wählen sie dann sichtbar mit ab). Test [wg-p-schreiben].
    var teile = alle.filter(function (x) { return x.ok && an(x.id) && !(pAb && x.id === 'schreiben') && !(prAb && x.id === 'pruefung') && !(pAb && x.id === 'akte'); }).map(function (x) { return x.id; });
    var d = {}, n = 0;
    var mitNr = nrDarf && teile.indexOf('nummern') >= 0 && teile.indexOf('akte') >= 0;
    teile.forEach(function (id) {
      if (id === 'p' || id === 'aufenthalt' || id === 'nummern') return;
      var k = 'lotse.' + id, v = daten[k];
      if (id === 'akte') v = akteAuszug(v, an('aufenthalt'), mitNr, !mitNr && (meta.kontoFehlt === true || AZ.privatVoll(AZ.privatAuszug(jsonOder(daten['lotse.akte-privat']), jsonOder(v))))); // kontoFehlt: Die App hat Konto und Nummern gar nicht erst herausgegeben // enthält Namen und Geburtsdaten: ohne „Name und Anschrift“ geht sie nicht mit (pAb oben)
      if (id === 'state' && teile.indexOf('p') < 0) v = ohneP(v);
      if (id === 'antraege') v = ohneMerk(v);
      if (id === 'fristliste') v = fristenRueckfall(v);
      if ((id === 'antraege' || id === 'haken') && !(an('akte') && an('aufenthalt') && !pAb)) v = ohneAsyl(id, v);
      if (id === 'pruefung') v = pruefungAuszug(v, alle.some(function (x) { return x.id === 'pflegecheck'; }) && !an('pflegecheck'));
      if (!v) return;
      d[k] = v; n++;
      if (id === 'akte' && mitNr) d['lotse.akte-privat'] = JSON.stringify(AZ.privatAuszug(jsonOder(daten['lotse.akte-privat']), jsonOder(daten[k]))); // Kennungen der gespeicherten Akte: Wer dort noch keine hat, erbt nie Nummern
    });
    if (!n && teile.indexOf('p') >= 0) { var st = jsonOder(daten['lotse.state']); if (st) { d['lotse.state'] = JSON.stringify({ s: {}, p: st.p }); n++; } } // nur Name und Anschrift
    if (!n) return null;
    var o = { s: 1, typ: 'vorgang', name: String(meta.name || '').slice(0, 24), datum: meta.datum || null, daten: d };
    // Geht die Anschrift mit, geht immer auch mit, ob sie vor dem anderen Elternteil geheim bleiben muss – ohne Haken und ohne „Angaben für Anträge“ (W2, 26.12.2026). Test [ort-geheim]
    var og = !pAb && (teile.indexOf('p') >= 0 || d['lotse.akte']) ? ortMerkmal(daten) : ''; if (og) o.og = og;
    if (meta.von === 'rs') o.von = 'rs';
    if (meta.l && LANGS.indexOf(meta.l) >= 0) o.l = meta.l;
    return o;
  }
  // Passt der Inhalt verschlüsselt in einen QR-Code (Version ≤ QR_MAX)? Unverschlüsselt zur Probe gepackt + Platz für Salz, IV, Prüfsumme (≈ 60 Zeichen).
  function qrPasst(inhalt) {
    return packenProbe(inhalt).then(function (c) { return !!qrMatrix(c + new Array(61).join('A')); }, function () { return false; });
  }
  // ---------- Freitext in einer anderen Sprache (Hinweis für die Beratung) ----------
  // Gespeicherte Codes, Zahlen und Schlüssel sind ASCII. Ein Buchstabe außerhalb der lateinischen Schrift (Arabisch, Persisch, Paschtu, Kyrillisch …)
  // steht also immer in Text, den jemand selbst geschrieben hat. Lateinische Sprachen (Türkisch, Polnisch …) erkennt das nicht – dafür l (E1).
  var NICHT_LATEIN = (function () { try { return new RegExp('(?!\\p{Script=Latin})(?!\\p{Script=Common})\\p{L}', 'u'); } catch (e) { return /[Ͱ-᷿Ⰰ-ⷿ぀-퟿יִ-﷿ﹰ-﻿]/; } })();
  function fremdText(s) { return typeof s === 'string' && NICHT_LATEIN.test(s); }
  function zaehleFremd(x, t) { // wie viele Texte in x fremde Schrift enthalten (Tiefe begrenzt)
    if (t > 8 || x == null) return 0;
    if (typeof x === 'string') return fremdText(x) ? 1 : 0;
    if (Array.isArray(x)) return x.reduce(function (a, y) { return a + (zaehleFremd(y, t + 1) ? 1 : 0); }, 0); // je Listeneintrag einmal
    if (typeof x === 'object') return Object.keys(x).reduce(function (a, k) { return a + zaehleFremd(x[k], t + 1); }, 0);
    return 0;
  }
  // inhalt (geprüft, typ 'vorgang') → [{ id, n }]: Stellen mit Text in anderer Schrift (id wie TEIL_IDS, dazu 'name' = Name des Vorgangs). Nie den Text selbst.
  function fremdStellen(inhalt) {
    var out = [];
    if (!inhalt || inhalt.typ !== 'vorgang') return out;
    if (fremdText(inhalt.name)) out.push({ id: 'name', n: 1 });
    var d = inhalt.daten || {};
    var st = jsonOder(d['lotse.state']);
    if (st && st.p && zaehleFremd(st.p, 0)) out.push({ id: 'p', n: 1 });
    if (st && st.s && zaehleFremd(st.s, 0)) out.push({ id: 'state', n: zaehleFremd(st.s, 0) });
    TEIL_IDS.forEach(function (id) {
      if (id === 'state' || id === 'p') return;
      var j = jsonOder(d['lotse.' + id]); if (j == null) return;
      var liste = id === 'fristliste' && j && Array.isArray(j.e) ? j.e : j;
      var n = zaehleFremd(liste, 0); if (n) out.push({ id: id, n: n });
    });
    return out;
  }
  // Unsichtbare Richtungszeichen (U+200E/F, U+2066–2069) aus fremden Namen und Titeln entfernen: Text könnte sonst anders aussehen, als er ist (Zweitprüfung 13.12.2026)
  function ohneRichtung(s) { return typeof s === 'string' ? s.replace(/[‎‏⁦-⁩]/g, '') : s; }
  function fristenOhneRichtung(f) {
    if (!f || !Array.isArray(f.e)) return f;
    f.e.forEach(function (e) { if (istObj(e)) ['titel', 'notiz', 'stelleName'].forEach(function (k) { if (typeof e[k] === 'string') e[k] = ohneRichtung(e[k]); }); });
    return f;
  }

  // ---------- QR-Code (qrcode-generator, MIT, src/vendor/qrcode.js; offline gebündelt) ----------
  function qrLib() {
    if (typeof globalThis.qrcode === 'function') return globalThis.qrcode;
    try { if (typeof require === 'function') return require('./vendor/qrcode.js'); } catch (e) {}
    return null;
  }
  // qrMatrix(code) → { n (Module je Seite), version, dunkel(r, c) } oder null (zu groß für Version ≤ QR_MAX)
  function qrMatrix(code) {
    var Q = qrLib(); if (!Q || typeof code !== 'string') return null;
    var q;
    try { q = Q(0, 'L'); q.addData(code, 'Byte'); q.make(); } catch (e) { return null; }
    var n = q.getModuleCount(), version = (n - 17) / 4;
    if (version > QR_MAX) return null;
    return { n: n, version: version, dunkel: function (r, c) { return q.isDark(r, c); } };
  }
  // SVG-Element (nur DOM-Aufbau, kein innerHTML): schwarz auf weiß mit Ruhezone 4 Module
  function qrSvg(doc, code, titel) {
    var m = qrMatrix(code); if (!m) return null;
    var NS = 'http://www.w3.org/2000/svg', rand = 4, g = m.n + 2 * rand, d = [];
    for (var r = 0; r < m.n; r++) for (var c = 0; c < m.n; c++) if (m.dunkel(r, c)) d.push('M' + (c + rand) + ' ' + (r + rand) + 'h1v1h-1z');
    var svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + g + ' ' + g); svg.setAttribute('role', 'img'); svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('data-version', String(m.version));
    if (titel) svg.setAttribute('aria-label', titel);
    var bg = doc.createElementNS(NS, 'rect'); bg.setAttribute('width', String(g)); bg.setAttribute('height', String(g)); bg.setAttribute('fill', '#fff');
    var p = doc.createElementNS(NS, 'path'); p.setAttribute('d', d.join('')); p.setAttribute('fill', '#000');
    svg.appendChild(bg); svg.appendChild(p);
    return svg;
  }


  // ---------- Öffnen beim Klienten (Mein Ordner, für alle Nutzer): Datei oder QR-Code → Vorschau → neuer Vorgang ----------
  // ctx = { t, bereit() (Speicher offen, nicht gesperrt), importieren(name, daten) → id|null, oeffnen(id), fristen(obj) → bereinigte Liste (JSON-Text),
  //         beratung() (Beratungsmodus an: Kasten heißt „Von Ratsuchenden bekommen“), teilSichtbar(schlüssel) (zeigt diese Fassung den Teil?) }
  var ui = null, code = null, inhalt = null;
  var lauf = 0; // zählt bei jedem Schließen hoch: ein Ergebnis, das erst danach fertig wird (Entschlüsseln, Datei lesen), wird verworfen
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function knopf(cls, txt, id, fn) { var b = el('button', cls, txt); b.type = 'button'; if (id) b.id = id; b.addEventListener('click', fn); return b; }
  function tt(k, p) { return ui.t(k, p); }
  function meldung(k, p) { var m = $('kwImpMsg'); if (m) m.textContent = k ? tt(k, p) : ''; }
  var IMP_FEHLER = { format: 'kw.imp.f.format', zuGross: 'kw.imp.f.zuGross', kaputt: 'kw.imp.f.format', schema: 'kw.imp.f.format', technik: 'kw.f.technik', neuer: 'kw.imp.f.neuer', pinFalsch: 'kw.imp.pinFalsch' };
  function box() { var b = $('kwImpBox'); if (b) { b.textContent = ''; b.hidden = false; } return b; }
  function boxWeg() { var b = $('kwImpBox'); if (b) { b.textContent = ''; b.hidden = true; } code = null; inhalt = null; lauf++; }
  // App: Wechsel des Vorgangs, Löschen. Vorschau, PIN-Abfrage, Meldung und Dateiauswahl weg; laufendes Entschlüsseln zeigt danach nichts mehr an.
  function importLeeren() { boxWeg(); if (ui) meldung(''); ['kwDateiEin', 'kwFotoEin'].forEach(function (id) { var e = $(id); if (e) e.value = ''; }); }
  // Am PC für Beratungsstellen steht der Kasten im Reiter „Ordner und Weitergabe“: dorthin wechseln, sonst verdeckt ihn der Arbeitsplatz
  function aufklappen() { var d = $('kwImport'); if (d && 'open' in d) d.open = true; if (typeof window !== 'undefined' && window.Arbeitsplatz && window.Arbeitsplatz.ordner) window.Arbeitsplatz.ordner(); }
  // Einstieg mit einem Kode (aus Datei oder QR-Code)
  function start(c) {
    boxWeg(); aufklappen();
    try { kopf(c); } catch (e) { meldung(IMP_FEHLER[e.art] || 'kw.imp.f.format'); return Promise.resolve(false); }
    code = c.trim(); meldung('');
    if (!brauchtPin(code)) return entpacken(null);
    // Neue Dateien: Weitergabe-Code (Buchstaben und Ziffern, gut lesbar als Text); alte Dateien: PIN aus Ziffern (verdeckt wie bisher)
    var mitCode = geheimArt(code) === 'code';
    var b = box(), f = el('form'); f.setAttribute('novalidate', '');
    var l = el('label', null, tt(mitCode ? 'kw.imp.code' : 'kw.imp.pin')), i = el('input');
    i.id = 'kwImpPin'; i.setAttribute('autocomplete', 'off'); l.setAttribute('for', 'kwImpPin');
    if (mitCode) { i.type = 'text'; i.setAttribute('autocapitalize', 'characters'); i.setAttribute('spellcheck', 'false'); i.setAttribute('autocorrect', 'off'); i.setAttribute('dir', 'ltr'); i.maxLength = 24; i.className = 'kw-codefeld'; i.setAttribute('data-art', 'code'); }
    else { i.type = 'password'; i.setAttribute('inputmode', 'numeric'); i.maxLength = 12; }
    var ok = el('button', 'btn', tt('kw.imp.pinOk')); ok.type = 'submit'; ok.id = 'kwImpPinOk';
    // Fehler rot direkt über dem Feld (GOV.UK-Muster, UX-Audit D #9); Feld bleibt gefüllt; „PIN zeigen“ für alle, die Punkte schlecht lesen
    var fe = el('p', 'kw-feldfehler'); fe.id = 'kwImpPinFehler'; fe.hidden = true; fe.setAttribute('role', 'alert');
    i.setAttribute('aria-describedby', 'kwImpPinFehler');
    var zeig = knopf('linkbtn kw-pinzeigen', tt('kw.imp.pinZeigen'), 'kwImpPinZeigen', function () {
      var an = i.type === 'password'; i.type = an ? 'text' : 'password'; zeig.setAttribute('aria-pressed', an ? 'true' : 'false'); });
    zeig.setAttribute('aria-pressed', 'false');
    f.appendChild(el('p', 'small', tt(mitCode ? 'kw.imp.codeT' : 'kw.imp.pinT'))); f.appendChild(l); f.appendChild(fe); f.appendChild(i);
    if (!mitCode) f.appendChild(zeig); // der Code steht ohnehin lesbar im Feld
    var reihe = el('div', 'btns'); reihe.appendChild(ok);
    reihe.appendChild(knopf('linkbtn', tt('kw.imp.abbrechen'), 'kwImpAbbr', function () { boxWeg(); meldung(''); }));
    f.appendChild(reihe);
    f.addEventListener('submit', function (e) { e.preventDefault(); var p = String(i.value || ''); fe.hidden = true; i.removeAttribute('aria-invalid'); ok.disabled = true; entpacken(p).then(function () { ok.disabled = false; }); });
    b.appendChild(f);
    try { i.focus(); } catch (e) {}
    return Promise.resolve(true);
  }
  function entpacken(p) {
    meldung('kw.bitte');
    var l = lauf;
    return auspacken(code, p).then(function (o) { if (l !== lauf) return false; inhalt = o; meldung(''); vorschau(); return true; }, function (e) {
      if (l !== lauf) return false;
      meldung(IMP_FEHLER[e && e.art] || 'kw.imp.f.format');
      var fe = $('kwImpPinFehler'), pi = $('kwImpPin');
      if (e && e.art === 'pinFalsch' && fe && pi) { fe.textContent = tt(pi.getAttribute('data-art') === 'code' ? 'kw.imp.codeFalsch' : 'kw.imp.pinFalsch'); fe.hidden = false; pi.setAttribute('aria-invalid', 'true'); meldung(''); try { pi.focus(); pi.select(); } catch (x) {} }
      if (!(e && e.art === 'pinFalsch')) boxWeg();
      return false;
    });
  }
  function teileVon(o) { // [{ id, text, an }] für die Haken der Vorschau
    var out = [];
    if (o.typ === 'vorgang') {
      var seen = {};
      FELDER.forEach(function (k) {
        if (!o.daten[k]) return;
        var key = k === 'lotse.akte-privat' ? 'kw.imp.nummern' : 'kw.teil.' + k.replace('lotse.', '');
        if (k === 'lotse.fristliste') { out.push({ id: k, text: tt('kw.imp.fristen') }); return; }
        // Teil, den diese Fassung nicht anzeigt (Start: Geld, Ausziehen; Pflege: Kinder-/Geld-Teile): wird gesagt statt verschwiegen (Zweitprüfung 13.12.2026)
        // und NICHT übernommen, ohne Haken (Prüfer-Fund 13.12.2026: unsichtbar gespeichert, erschien beim Rückweg als Haken; Test [wg-unsichtbar])
        if (ui.teilSichtbar && !ui.teilSichtbar(k)) key = { k: key, aus: true };
        var aus = typeof key === 'object'; if (aus) key = key.k;
        if (seen[key]) { seen[key].ids.push(k); return; }
        seen[key] = { id: k, ids: [k], aus: aus, text: tt(key) + (aus ? ' – ' + tt('kw.imp.nichtSichtbar') : '') }; out.push(seen[key]);
      });
    } else {
      o.blatt.abschnitte.forEach(function (a, i) { out.push({ id: 'a' + i, text: a.h.k }); });
      if (o.fristen && o.fristen.e.length) out.push({ id: 'fristen', text: tt('kw.imp.fristen') });
    }
    return out;
  }
  function tagText(iso) { if (!tagOk(iso)) return '–'; var a = iso.split('-'); return a[2] + '.' + a[1] + '.' + a[0]; }
  function tagKurz() { var d = new Date(); return ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + '.'; }
  var LATEIN = ['de', 'en', 'tr', 'pl', 'ro', 'fr', 'so'];
  // Hinweis „ausgefüllt auf …“ und „enthält Text in einer anderen Sprache: …“ (Vorschau und gespeicherter Vorgang). o: { l, von }, fremd: fremdStellen
  function fremdHinweis(b, o, fremd, id) {
    if (o.l && o.l !== 'de') { var sp = el('p', 'small kw-imp-sprache', tt('kw.imp.sprache', { sprache: tt('kw.sp.' + o.l) })); sp.id = id + 'Sprache'; b.appendChild(sp); }
    var w = null;
    if (fremd && fremd.length) {
      w = el('p', 'warn kw-imp-fremd'); w.appendChild(el('b', null, tt('kw.imp.fremd.h') + ' '));
      w.appendChild(document.createTextNode(fremd.map(function (x) { return tt('kw.ft.' + x.id, { n: String(x.n) }); }).join(', ') + '. ' + tt('kw.imp.fremd.t')));
    } else if (o.l && o.l !== 'de' && LATEIN.indexOf(o.l) >= 0) w = el('p', 'warn kw-imp-fremd', tt('kw.imp.fremd.latein', { sprache: tt('kw.sp.' + o.l) }));
    if (w) { w.id = id; w.setAttribute('role', 'note'); b.appendChild(w); }
    return w;
  }
  // Hinweis oben im gespeicherten Vorgang (Mein Ordner), bis die Beraterin ihn ausblendet. roh = lotse.herkunft (JSON-Text), weg() = ausblenden
  function herkunftHinweis(box, roh, weg) {
    if (!box || !ui) return false;
    box.textContent = ''; box.hidden = true;
    var h = jsonOder(roh);
    if (!istObj(h) || h.v !== 1 || h.weg === true) return false; // weg: ausgeblendet, die Herkunft bleibt gemerkt
    var o = { l: LANGS.indexOf(h.l) >= 0 ? h.l : null, von: h.von === 'rs' ? 'rs' : null };
    var fremd = Array.isArray(h.fremd) ? h.fremd.filter(function (x) { return istObj(x) && (TEIL_IDS.indexOf(x.id) >= 0 || x.id === 'name') && typeof x.n === 'number' && x.n > 0 && x.n < 100000; }) : [];
    if (!o.von && !fremd.length && !o.l) return false;
    // Vorgang von Ratsuchenden: Hinweis nur im Beratungsmodus (gibt es nur mit gültiger Profi-Lizenz, Entscheidung David 13.12.2026); Daten bleiben
    if (o.von && !(ui.beratung && ui.beratung())) return false;
    if (o.von) box.appendChild(el('p', 'kw-herkunft-h', tt('kw.herkunft.h', { datum: tagText(h.datum) })));
    fremdHinweis(box, o, fremd, 'kwHerkunftFremd');
    box.appendChild(knopf('linkbtn', tt('kw.herkunft.weg'), 'kwHerkunftWeg', function () { box.hidden = true; box.textContent = ''; if (weg) weg(); }));
    box.hidden = false;
    return true;
  }
  // Beschriftung des Kastens: im Beratungsmodus „Von Ratsuchenden bekommen“, sonst „Von der Beratung bekommen“ (data-t, damit der Sprachwechsel greift)
  function importModus() {
    if (!ui) return;
    var be = !!(ui.beratung && ui.beratung()), d = $('kwImport'); if (!d) return;
    var s = d.querySelector('summary'), p = d.querySelector('p.small');
    if (s) { s.setAttribute('data-t', be ? 'kw.imp.h.rs' : 'kw.imp.h'); s.textContent = tt(s.getAttribute('data-t')); }
    if (p) { p.setAttribute('data-t', be ? 'kw.imp.t.rs' : 'kw.imp.t'); p.textContent = tt(p.getAttribute('data-t')); }
  }
  // Hinweis „Einige Angaben waren so nicht möglich …“ mit den Bereichen zum Prüfen (Namen wie in der Übersicht des Checks)
  // „Mindestens eine Angabe wurde weggelassen“: nie welche. v = JSON-Text der Akte
  function wegHinweis(b, v, id) { var j = jsonOder(v); if (!j || !j.weggelassen) return; var w = el('p', 'small kw-imp-weg', tt('kw.imp.weggelassen')); w.id = id; w.setAttribute('role', 'note'); b.appendChild(w); }
  // Wohnort vor dem anderen Elternteil geheim: steht beim Empfänger in der Vorschau und nach dem Übernehmen; danach fragt oder schützt die Antragsmappe (src/ort-geheim.js)
  function ortHinweis(b, og, id) { var x = { ja: ORT_JA, offen: ORT_OFFEN, rueck: ORT_RUECK }[og]; if (!x) return; var w = el('p', 'warn', x); w.id = id; OG.inSprache(w); w.setAttribute('role', 'note'); b.appendChild(w); }
  var ORT_JA = 'Die Anschrift darf der andere Elternteil nicht erfahren. Nicht in Schreiben zu Unterhaltsvorschuss und Bildung und Teilhabe nennen.', ORT_RUECK = 'Die Beratungsstelle hat eingetragen: Wohnort muss nicht geheim bleiben. Stimmt das?', ORT_OFFEN = 'Noch nicht geklärt: Muss der Wohnort vor dem anderen Elternteil geheim bleiben? Bis dahin nicht in Schreiben zu Unterhaltsvorschuss und Bildung und Teilhabe nennen.';
  function gekapptHinweis(b, teile, id) {
    if (!teile.length) return;
    var w = el('p', 'warn', tt('kw.imp.gekappt', { teile: teile.map(function (x) { return tt('sf.b.' + x); }).join(', ') })); w.id = id; w.setAttribute('role', 'note'); b.appendChild(w);
  }
  function vorschau() {
    var b = box(), o = inhalt;
    b.appendChild(el('h3', null, tt('kw.imp.vorschau')));
    var rs = o.typ === 'vorgang' && o.von === 'rs';
    b.appendChild(el('p', 'small', rs ? tt('kw.imp.typ.rs', { datum: tagText(o.datum) }) : tt(o.typ === 'vorgang' ? 'kw.imp.typ.vorgang' : 'kw.imp.typ.auswahl')));
    // Von Ratsuchenden (2-W1): Sprache, in der ausgefüllt wurde (nur Hinweis), und Stellen mit Text in anderer Schrift – nie der Text selbst
    if (o.typ === 'vorgang') fremdHinweis(b, o, fremdStellen(o), 'kwImpFremd');
    if (o.typ === 'vorgang' && o.daten['lotse.state']) gekapptHinweis(b, stateTextKappen(o.daten['lotse.state']).teile, 'kwImpGekappt');
    if (o.typ === 'vorgang') { wegHinweis(b, o.daten['lotse.akte'], 'kwImpWeg'); ortHinweis(b, o.og, 'kwImpOrt'); }
    // Alte Datei ohne Verschlüsselung (vor dem Weitergabe-Code): Inhalt war unterwegs lesbar und könnte verändert sein. Warnung vor dem
    // Übernehmen (Vertriebsreife-Prüfung 12.12.2026, Fund 5). Übernommen werden trotzdem nur geprüfte Datenfelder (pruefen).
    if (code && geheimArt(code) === null) { var wn = el('p', 'warn kw-offen', tt('kw.imp.offen')); wn.id = 'kwImpOffen'; wn.setAttribute('role', 'note'); b.appendChild(wn); }
    var f = el('fieldset', 'kb-gruppe'); f.id = 'kwImpTeile'; f.appendChild(el('legend', null, tt('kw.imp.haken')));
    teileVon(o).forEach(function (x) {
      if (x.aus) { var na = el('p', 'small muted kw-imp-aus', x.text); na.setAttribute('data-kwimp-aus', x.ids.join(' ')); f.appendChild(na); return; } // ohne Haken: wird nicht übernommen
      var lab = el('label', 'check'), cb = el('input');
      cb.type = 'checkbox'; cb.checked = true; cb.setAttribute('data-kwimp', x.id); if (x.ids) cb.setAttribute('data-ids', x.ids.join(' '));
      lab.appendChild(cb); lab.appendChild(el('span', null, x.text)); f.appendChild(lab);
    });
    b.appendChild(f);
    // Eingaben aus „Brief prüfen“ nur mit den Angaben aus dem Check (wie beim Weitergeben)
    var iS = f.querySelector('[data-kwimp="lotse.state"]'), iP = f.querySelector('[data-kwimp="lotse.pruefung"]');
    if (iS && iP) { iS.addEventListener('change', function () { if (!iS.checked) iP.checked = false; }); iP.addEventListener('change', function () { if (iP.checked) iS.checked = true; }); }
    f.addEventListener('change', function () { var g = $('kwImpGekappt'); if (g) g.hidden = !gewaehlteIds()['lotse.state']; }); // Check abgewählt: Hinweis gilt nicht
    var fn =el('div', 'field'), nl = el('label', null, tt('kw.imp.name')), ni = el('input');
    ni.type = 'text'; ni.id = 'kwImpName'; ni.maxLength = 24; ni.value = ohneRichtung(o.name || '');
    if (rs && (!ni.value || fremdText(ni.value) || (ui.beratung && ui.beratung()))) ni.value = fremdText(o.name) || !o.name ? tt('kw.imp.rsName', { datum: tagKurz() }) : ohneRichtung(o.name); // Vorschlag mit Datum (Verwechslung)
    ni.setAttribute('autocomplete', 'off'); nl.setAttribute('for', 'kwImpName'); // stand bis 13.12.2026 hinter dem Kommentar (Zusammenführungs-Umbruch, Test [code-hinter-kommentar])
    fn.appendChild(nl); fn.appendChild(ni); b.appendChild(fn);
    b.appendChild(el('p', 'small', tt('kw.imp.neu')));
    if (rs && ui.beratung && ui.beratung()) { var ds = el('p', 'small kw-imp-ds', tt('kw.imp.ds.rs')); ds.id = 'kwImpDs'; b.appendChild(ds); }
    var btns = el('div', 'btns');
    btns.appendChild(knopf('btn', tt('kw.imp.speichern'), 'kwImpSpeichern', speichernImport));
    btns.appendChild(knopf('btn ghost', tt('kw.imp.abbrechen'), 'kwImpAbbr', function () { boxWeg(); meldung(''); }));
    b.appendChild(btns);
    var h = b.querySelector('h3'); if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) {} }
  }
  function gewaehlteIds() {
    var a = {};
    Array.prototype.forEach.call(document.querySelectorAll('#kwImpTeile input[data-kwimp]'), function (cb) {
      if (!cb.checked) return;
      (cb.getAttribute('data-ids') || cb.getAttribute('data-kwimp')).split(' ').forEach(function (id) { a[id] = true; });
    });
    return a;
  }
  var quelleArt = 'datei'; // Weg der Weitergabe ('qr' = Foto vom QR-Code, 'datei' = SoLo-Datei), nur für die anonyme Statistik
  function speichernImport() {
    var o = inhalt; if (!o || !ui) return null;
    if (!ui.bereit()) { meldung('kw.imp.f.speicher'); return null; }
    var w = gewaehlteIds(), d = {}, gekappt = [];
    if (o.typ === 'vorgang') {
      FELDER.forEach(function (k) { if (w[k] && o.daten[k]) d[k] = k === 'lotse.fristliste' ? ui.fristen(fristenOhneRichtung(JSON.parse(o.daten[k]))) : o.daten[k]; });
      if (d['lotse.pruefung']) d['lotse.pruefung'] = o.daten['lotse.state'] && !w['lotse.state'] ? null : pruefungAuszug(d['lotse.pruefung'], !!o.daten['lotse.pflegecheck'] && !w['lotse.pflegecheck']);
      // Konto und Nummern nur, wenn die Datei von Ratsuchenden kommt, deren Haken trägt (Schlüssel da) und er hier nicht abgewählt ist; sonst auch beim Empfang entfernen
      var nr = o.von === 'rs' && d['lotse.akte'] && d['lotse.akte-privat'] ? AZ.privatAuszug(jsonOder(d['lotse.akte-privat']), jsonOder(d['lotse.akte'])) : null;
      if (d['lotse.akte']) d['lotse.akte'] = akteAuszug(d['lotse.akte'], true, !!nr, !nr && !!o.daten['lotse.akte-privat']);
      if (nr && AZ.privatVoll(nr)) d['lotse.akte-privat'] = JSON.stringify(nr); else delete d['lotse.akte-privat'];
      if (d['lotse.state']) { var kp = stateTextKappen(d['lotse.state']); d['lotse.state'] = kp.v; gekappt = kp.teile; }
    } else {
      var ab = o.blatt.abschnitte.filter(function (a, i) { return w['a' + i]; });
      if (ab.length) d['lotse.klient-blatt'] = JSON.stringify({ l: o.blatt.l, rtl: o.blatt.rtl, zwei: o.blatt.zwei, titel: o.blatt.titel, kopf: o.blatt.kopf, abschnitte: ab });
      if (w.fristen && o.fristen) d['lotse.fristliste'] = ui.fristen(o.fristen);
    }
    Object.keys(d).forEach(function (k) { if (d[k] == null) delete d[k]; });
    if (!Object.keys(d).length) { meldung('kw.imp.nichts'); return null; }
    var nurMerkmal = false, name = ohneRichtung(String(($('kwImpName') || {}).value || o.name || '')).replace(/[\u0000-\u001f\u007f\u202a-\u202e]/g, '').trim().slice(0, 24) || tt('kw.imp.standardName');
    // Herkunft im neuen Vorgang merken (nur Hinweis, wird nie weitergegeben): von Ratsuchenden, Sprache, Stellen mit fremder Schrift der übernommenen Teile
    var fremd = o.typ === 'vorgang' ? fremdStellen({ typ: 'vorgang', name: name, daten: d }) : [];
    if (o.typ === 'vorgang' && (o.von === 'rs' || fremd.length || (o.l && o.l !== 'de'))) d['lotse.herkunft'] = JSON.stringify({ v: 1, von: o.von || null, l: o.l || null, datum: o.datum || null, fremd: fremd });
    var eigene = o.von !== 'rs' && !!ui.akteDa && ui.akteDa(); // vor dem Speichern: gibt es schon eigene „Angaben für Anträge“?
    // Merkmal „Wohnort geheim“ gilt hier weiter, auch ohne „Angaben für Anträge“: Es steht danach in der Akte, dem einen Ort dafür
    // Rückweg: Ein „nein“ der Beratungsstelle gilt nur, wenn hier selbst schon „nein“ steht; sonst erst selbst antworten, bis dahin bleibt die Anschrift leer
    var hier = OG.akte(), rueck = o.og === 'nein' && o.von !== 'rs' && !(OG.beantwortet(hier) && !OG.lage(hier, true));
    if (o.og && (d['lotse.state'] || d['lotse.akte'] || d['lotse.schreiben'])) { var hatAkte = !!d['lotse.akte']; d['lotse.akte'] = JSON.stringify(rueck ? OG.neuFragen(jsonOder(d['lotse.akte']) || OG.leer()) : OG.empfangen(jsonOder(d['lotse.akte']), o.og)); if (!hatAkte) nurMerkmal = true; }
    var id = ui.importieren(name, d, { quelle: quelleArt, l: o.l || null }); // quelle/l nur für die anonyme Statistik (src/statistik.js)
    if (!id) { meldung('kw.imp.f.speicher'); return null; }
    var b = box();
    var m = el('p', 'kw-ok', tt('kw.imp.ok', { name: (ui.nameVon && ui.nameVon(id)) || name })); m.id = 'kwImpOk'; m.setAttribute('role', 'status'); b.appendChild(m);
    gekapptHinweis(b, gekappt, 'kwImpOkGekappt'); wegHinweis(b, d['lotse.akte'], 'kwImpOkWeg'); if (d['lotse.state'] || d['lotse.akte']) ortHinweis(b, rueck ? 'rueck' : o.og, 'kwImpOkOrt');
    if (d['lotse.akte'] && !nurMerkmal && eigene) { var ma = el('p', 'small', tt('kw.imp.altDa')); ma.id = 'kwImpOkAlt'; b.appendChild(ma); } // Rückweg: Der eigene Vorgang bleibt, mit Konto und Nummern
    if (fremd.length) { var mf = el('p', 'warn', tt('kw.imp.ok.fremd')); mf.id = 'kwImpOkFremd'; b.appendChild(mf); }
    b.appendChild(knopf('btn', tt('kw.imp.oeffnen'), 'kwImpOeffnen', function () { boxWeg(); meldung(''); ui.oeffnen(id); if (window.Arbeitsplatz && window.Arbeitsplatz.ordner) window.Arbeitsplatz.ordner(false); }));
    code = null; inhalt = null; meldung('');
    return id;
  }
  // QR-Code von einem Foto lesen (BarcodeDetector; im Browser und Android-WebView, wo vorhanden). Sonst Hinweis: Datei nehmen.
  function scanMoeglich() { return typeof globalThis.BarcodeDetector === 'function' && typeof globalThis.createImageBitmap === 'function'; }
  function ausBild(datei) {
    if (!datei) return Promise.resolve(false);
    boxWeg(); aufklappen(); meldung('');
    if (datei.size > MAX_BILD || (datei.type && !/^image\//.test(datei.type))) { meldung('kw.imp.keinCode'); return Promise.resolve(false); }
    meldung('kw.bitte');
    var det;
    try { det = new globalThis.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { meldung('kw.imp.keinScan'); return Promise.resolve(false); }
    var l = lauf;
    return globalThis.createImageBitmap(datei).then(function (bild) { return det.detect(bild); }).then(function (treffer) {
      if (l !== lauf) return false;
      var t = (treffer || []).map(function (x) { return x && x.rawValue; }).filter(function (v) { return typeof v === 'string' && (istCode(v) || istNeuer(v)); })[0];
      if (!t) { meldung('kw.imp.keinCode'); return false; }
      quelleArt = 'qr';
      return start(t);
    }, function () { if (l === lauf) meldung('kw.imp.keinCode'); return false; });
  }
  function ausDateiEin(datei) {
    if (!datei) return Promise.resolve(false);
    boxWeg(); aufklappen(); meldung(''); // alte Vorschau oder Meldung nie neben einer neuen Datei stehen lassen
    if (datei.size > MAX_DATEI) { meldung('kw.imp.f.zuGross'); return Promise.resolve(false); }
    var lesen = typeof datei.text === 'function' ? datei.text() : new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = rej; r.readAsText(datei); });
    var l = lauf;
    return lesen.then(function (txt) {
      if (l !== lauf) return false;
      var c; try { c = ausDatei(txt); } catch (e) { meldung(IMP_FEHLER[e.art] || 'kw.imp.f.format'); return false; }
      quelleArt = 'datei';
      return start(c);
    }, function () { if (l === lauf) meldung('kw.imp.f.format'); return false; });
  }
  function importInit(c) {
    ui = c;
    var sc = $('kwScan'), da = $('kwDatei'), de = $('kwDateiEin'), fo = $('kwFotoEin');
    // QR-Code scannen nur anbieten, wo das Gerät es kann (BarcodeDetector; z. B. nicht in der iPhone-App und an vielen PCs): weglassen statt Fehlermeldung
    if (sc) sc.hidden = !scanMoeglich();
    importModus();
    if (sc && fo) sc.addEventListener('click', function () { if (!scanMoeglich()) { aufklappen(); meldung('kw.imp.keinScan'); return; } meldung(''); fo.value = ''; fo.click(); });
    // Nach dem Lesen das Foto löschen (Android legt es im App-Bilderordner ab und löscht es nicht; ui.fotoWeg in src/app.js)
    var fotoWeg = function () { try { if (ui && ui.fotoWeg) ui.fotoWeg(); } catch (e) {} };
    if (fo) fo.addEventListener('change', function () { var f = fo.files && fo.files[0]; fo.value = ''; if (!f) return; ausBild(f).then(fotoWeg, fotoWeg); });
    if (da && de) da.addEventListener('click', function () { meldung(''); de.value = ''; de.click(); });
    if (de) de.addEventListener('change', function () { var f = de.files && de.files[0]; ausDateiEin(f); });
  }

  // ---------- SoLo-Datei direkt öffnen (App: Dateizuordnung Android/iOS) ----------
  // Android (AndroidManifest.xml, MainActivity.java) und iOS (Info.plist) melden eine geöffnete .solo-Datei über das App-Plugin von
  // Capacitor (appUrlOpen, beim Start getLaunchUrl). Hier nur: Adresse prüfen, Datei mit dem Filesystem-Plugin lesen und an den
  // vorhandenen Weg „Datei öffnen“ geben (ausDateiEin → ausDatei → start: PIN-Abfrage, Vorschau, neuer Vorgang). Keine eigene Prüfung.
  // n = { app (Plugin App), fs (Plugin Filesystem), ios (bool), zeigen() („Mein Ordner“ zeigen), merker (sessionStorage) }
  var nat = null, laufend = {};
  var MERK = 'solo.geoeffnet';
  // Erlaubt: Android nur content:// (Leserecht nur für diese Datei), iOS nur file:// mit Endung .solo (Kopie in Documents/Inbox)
  function nativErlaubt(url, ios) {
    if (typeof url !== 'string' || !url || url.length > 4096 || /[\u0000-\u001f\u007f\s]/.test(url)) return false;
    if (ios) return /^file:\/\/\/[^?#]*\.solo$/i.test(url);
    return /^content:\/\/[^/?#]+\/[^#]*$/i.test(url);
  }
  // iOS: Kopie, die iOS beim Öffnen für SoLo angelegt hat (Documents/Inbox oder tmp/<App>-Inbox). Nur solche Dateien löscht SoLo.
  function nativKopie(url) {
    var p; try { p = decodeURIComponent(String(url)); } catch (e) { return false; }
    return p.split('/').indexOf('..') < 0 && /\/(Documents\/Inbox|tmp\/[^/]+-Inbox)\/[^/]+\.solo$/i.test(p);
  }
  // Kurzer Fingerabdruck der Adresse (FNV-1a): nur zum Wiedererkennen, kein Dateiname im Speicher
  function adrMerk(url) { var h = 0x811c9dc5; for (var i = 0; i < url.length; i++) { h ^= url.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16); }
  // gemerkt: [[Fingerabdruck, Zeit], …] dieser Sitzung (sessionStorage, übersteht das Neuladen der Seite)
  function gemerkt() { try { var a = JSON.parse((nat.merker && nat.merker.getItem(MERK)) || '[]'); return Array.isArray(a) ? a.filter(Array.isArray) : []; } catch (e) { return []; } }
  function merken(m) { var a = gemerkt().filter(function (x) { return x[0] !== m; }); a.push([m, Date.now()]); try { if (nat.merker) nat.merker.setItem(MERK, JSON.stringify(a.slice(-20))); } catch (e) {} }
  var DOPPELT_MS = 10000;
  // Doppelte Meldungen derselben Adresse nicht zweimal öffnen: Beim Start melden Android und iOS sie über appUrlOpen und getLaunchUrl;
  // nach dem Neuladen der Seite (z. B. automatisches Sperren) meldet getLaunchUrl die alte Adresse noch einmal (beimStart: nie wieder).
  // Öffnet jemand dieselbe Datei später bewusst noch einmal (appUrlOpen nach mehr als 10 Sekunden), wird sie wieder geöffnet.
  function nativOeffnen(url, beimStart) {
    if (!nat || !ui || !nativErlaubt(url, nat.ios)) return Promise.resolve(false);
    var m = adrMerk(url), alt = gemerkt().filter(function (x) { return x[0] === m; })[0];
    if (laufend[url] || (alt && (beimStart || Date.now() - alt[1] < DOPPELT_MS))) return Promise.resolve(false);
    // Ansicht für Ratsuchende (ui.importAus): kein Empfang – aber nicht still verwerfen, sondern kurz sagen; nicht gemerkt, damit dieselbe Datei
    // später wieder geöffnet werden kann (Prüfer-Fund 13.12.2026, Test [ansicht-rs-sicher])
    if (ui.importAus && ui.importAus()) { try { if (ui.hinweis) ui.hinweis(tt('kw.imp.rsAus')); } catch (e) {} return Promise.resolve(false); }
    laufend[url] = true; merken(m);
    var fs = nat.fs;
    try { if (nat.zeigen) nat.zeigen(); } catch (e) {}
    var fertig = function (x) {
      // iOS: die Kopie in Documents/Inbox gleich wieder löschen (gelesen oder nicht)
      // Gelöscht wird nur in den Eingangsordnern von iOS (nativKopie); eine Datei an einem anderen Ort wäre das Original und bleibt liegen
      var w = nat.ios && nativKopie(url) && fs && fs.deleteFile ? Promise.resolve().then(function () { return fs.deleteFile({ path: url }); }).catch(function () {}) : Promise.resolve();
      return w.then(function () { delete laufend[url]; return x; });
    };
    if (!fs || !fs.readFile) { aufklappen(); meldung('kw.f.technik'); return fertig(false); }
    // Größe vorher (wenn bekannt): zu große Dateien gar nicht erst lesen
    var gr = fs.stat ? Promise.resolve().then(function () { return fs.stat({ path: url }); }).then(function (s) { return s && typeof s.size === 'number' && s.size >= 0 ? s.size : 0; }, function () { return 0; }) : Promise.resolve(0);
    return gr.then(function (size) {
      return ausDateiEin({ size: size, text: function () {
        // Android: höchstens MAX_DATEI + 1 Byte lesen. Die Größe oben meldet die fremde App (kann fehlen oder falsch sein);
        // ohne Grenze könnte eine riesige oder endlose Datei den Arbeitsspeicher füllen. ausDatei meldet dann „zu groß“.
        // iOS liest die eigene Kopie, dort ist die Größe von stat verlässlich.
        var o = { path: url, encoding: 'utf8' }; if (!nat.ios) o.length = MAX_DATEI + 1;
        return Promise.resolve().then(function () { return fs.readFile(o); })
          .then(function (r) { if (!r || typeof r.data !== 'string') throw fehler('format'); return r.data; });
      } });
    }).then(fertig, function () { return fertig(false); });
  }
  // iOS: liegengebliebene Kopien (App beim Lesen beendet) in Documents/Inbox löschen; nur .solo, keine gerade laufende
  function inboxAufraeumen() {
    var fs = nat && nat.fs;
    if (!nat || !nat.ios || !fs || !fs.readdir || !fs.deleteFile) return Promise.resolve();
    // Den Ordner Inbox legt iOS erst beim ersten Öffnen einer Datei an. Fehlt er: still nichts tun, kein readdir darauf
    // (OS-PLUG-FILE-0008 erschiene sonst als Skriptfehler in der Konsole). Dazu oberste Ebene von Documents lesen.
    return Promise.resolve().then(function () { return fs.readdir({ path: '', directory: 'DOCUMENTS' }); }).then(function (r0) {
      var da = ((r0 && r0.files) || []).some(function (f) { return typeof f === 'string' ? f === 'Inbox' : !!(f && f.name === 'Inbox' && (!f.type || f.type === 'directory')); });
      return da ? fs.readdir({ path: 'Inbox', directory: 'DOCUMENTS' }) : { files: [] };
    }).then(function (r) {
      var offen = Object.keys(laufend);
      return Promise.all(((r && r.files) || []).map(function (f) {
        var name = f && typeof f === 'object' ? f.name : f;
        if (typeof name !== 'string' || !/\.solo$/i.test(name) || name.indexOf('/') >= 0) return null;
        if (offen.some(function (u) { try { return decodeURIComponent(u.split('/').pop()) === name || u.split('/').pop() === name; } catch (e) { return true; } })) return null;
        return Promise.resolve().then(function () { return fs.deleteFile({ path: 'Inbox/' + name, directory: 'DOCUMENTS' }); }).catch(function () {});
      }));
    }).catch(function () {});
  }
  function nativInit(n) {
    if (!n || !n.app || nat) return Promise.resolve();
    nat = n;
    try { n.app.addListener('appUrlOpen', function (e) { nativOeffnen(e && e.url); }); } catch (e) {}
    var start0 = n.app.getLaunchUrl ? Promise.resolve().then(function () { return n.app.getLaunchUrl(); }).then(function (r) { return nativOeffnen(r && r.url, true); }, function () {}) : Promise.resolve();
    return start0.then(inboxAufraeumen, inboxAufraeumen);
  }

  return { ortMerkmal: ortMerkmal, importModus: importModus, herkunftHinweis: herkunftHinweis, vorgangTeile: vorgangTeile, aufenthaltImCheck: aufenthaltImCheck, vorgangLeer: vorgangLeer, stateBefuellt: stateBefuellt, vorgangBauen: vorgangBauen, teilAn: teilAn, pruefungAuszug: pruefungAuszug, qrPasst: qrPasst,
    schreibenOk: schreibenOk, SCHREIBEN_ARTEN: SCHREIBEN_ARTEN, fremdStellen: fremdStellen, fremdText: fremdText, ohneRichtung: ohneRichtung, TEIL_IDS: TEIL_IDS, LANGS: LANGS, MAX_LISTE: MAX_LISTE,
    importInit: importInit, importStart: start, importLeeren: importLeeren, ausBild: ausBild, ausDateiEin: ausDateiEin, importSpeichern: speichernImport, scanMoeglich: scanMoeglich,
    nativInit: nativInit, nativOeffnen: nativOeffnen, nativErlaubt: nativErlaubt, nativKopie: nativKopie,
    PREFIX: PREFIX, ITER: ITER, QR_MAX: QR_MAX, FELDER: FELDER, MAX_INHALT: MAX_INHALT, MAX_DATEI: MAX_DATEI,
    packen: packen, auspacken: auspacken, brauchtPin: brauchtPin, istCode: istCode, datei: datei, ausDatei: ausDatei, pruefen: pruefen, stateKappen: stateKappen, stateTextKappen: stateTextKappen, FV: FV, istNeuer: istNeuer,
    pinVorschlag: pinVorschlag, pinOk: pinOk, codeVorschlag: codeVorschlag, codeNorm: codeNorm, codeOk: codeOk, geheimArt: geheimArt, packenProbe: packenProbe,
    CODE_ZEICHEN: CODE_ZEICHEN, CODE_LAENGE: CODE_LAENGE, _packenAlt: function (inhalt, pin) { return pin == null ? packenIntern(inhalt, null, 0) : packenIntern(inhalt, pin, 2); },
    kannKomprimieren: kannKomprimieren, webCrypto: webCrypto, qrMatrix: qrMatrix, qrSvg: qrSvg,
    b64url: b64url, unb64url: unb64url };
})();
if (typeof globalThis !== 'undefined') globalThis.Weitergabe = Weitergabe;
if (typeof module !== 'undefined') module.exports = Weitergabe;
