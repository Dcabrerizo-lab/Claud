// Geräteschlüssel: alle gespeicherten Angaben liegen verschlüsselt auf dem Gerät, auch ohne PIN (Benchmark Sicherheit, Dezember 2026,
// technik.md Punkt 7; Art. 25 DSGVO „Datenschutz durch Voreinstellungen“, Gesundheitsangaben wie Pflegegrad und GdB nach Art. 9 DSGVO).
// Läuft in der App und in Node (Tests). Nur WebCrypto (AES-GCM, 256 Bit), keine eigene Kryptografie.
//
// Woher der Schlüssel kommt:
//  - Android: Plugin SoloSchluessel (app/android/.../SoloSchluesselPlugin.java). Ein zufälliger 256-Bit-Schlüssel, im Gerät verpackt mit einem
//    Schlüssel aus dem Android-Keystore (verlässt die Sicherheits-Hardware nie). SharedPreferences enthalten nur die verpackte Form.
//  - iOS: Plugin SoloSchluessel (app/ios/App/App/SoloSpeicherPlugin.swift) im Schlüsselbund, nur auf diesem Gerät und nur entsperrt lesbar
//    (kSecAttrAccessibleWhenUnlockedThisDeviceOnly: nicht in iCloud, nicht in Sicherungen für andere Geräte).
//  - Browser: WebCrypto-Schlüssel, nicht exportierbar (extractable = false), in IndexedDB. Die Seite kann damit ver- und entschlüsseln,
//    aber niemand kann den Schlüssel selbst auslesen oder kopieren (auch kein Skript der Seite).
// Ohne IndexedDB/WebCrypto (sehr alte Browser, Testumgebung jsdom) bleibt alles wie bisher (Klartext); die App zeigt das in
// „Sicherheit und Daten“ an. Die PIN (src/vorgaenge.js) verschlüsselt zusätzlich mit einem eigenen Schlüssel aus der PIN.
//
// Format eines gespeicherten Werts: 'SOLOG1:' + base64( IV 12 Byte + Geheimtext mit Prüfsumme ). Der Name des Eintrags ist als
// „additionalData“ mitgeschützt: ein Wert lässt sich nicht unbemerkt unter einen anderen Namen kopieren.
// Umstellung (Migration): Beim ersten Start nach dem Update werden alle vorhandenen Klartext-Werte (Schlüssel „lotse.…“) gelesen,
// verschlüsselt und überschrieben. Bis alles gelesen ist, warten alle Anfragen (wie bisher in der App, wo der Speicher ohnehin asynchron ist).
const Geraet = (function () {
  'use strict';
  var PREFIX = 'SOLOG1:';
  // Bleiben im Klartext, weil sie vor dem Start ohne Wartezeit gelesen werden und nichts Persönliches enthalten:
  // Sprache (src/sprachladen.js, Schlüssel „lotse-lang“ ohne Punkt) liest localStorage direkt. Das frühere Vorlesetempo („lotse.vorlesenTempo“,
  // bis Version 1.11.0) ist seit 08.12.2026 nicht mehr ausgenommen: Vorlesen ist entfernt, ein alter Wert wird wie alle anderen verschlüsselt.
  var KLAR = [];
  function verwaltet(name) { return typeof name === 'string' && name.indexOf('lotse.') === 0 && KLAR.indexOf(name) < 0; }
  function istVerschluesselt(v) { return typeof v === 'string' && v.indexOf(PREFIX) === 0; }
  var K = typeof Krypto !== 'undefined' ? Krypto : require('./krypto.js');
  function sc() { return globalThis.crypto && globalThis.crypto.subtle; }
  function enc(s) { return new TextEncoder().encode(s); }

  function verschluesseln(key, name, text) {
    var iv = K.zufall(12);
    return sc().encrypt({ name: 'AES-GCM', iv: iv, additionalData: enc(name) }, key, enc(String(text))).then(function (ct) {
      var u = new Uint8Array(12 + ct.byteLength); u.set(iv, 0); u.set(new Uint8Array(ct), 12);
      return PREFIX + K.b64(u);
    });
  }
  function entschluesseln(key, name, wert) {
    var u;
    try { u = K.unb64(wert.slice(PREFIX.length)); } catch (e) { return Promise.reject(new Error('format')); }
    if (u.length < 12 + 16) return Promise.reject(new Error('format'));
    return sc().decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: enc(name) }, key, u.subarray(12)).then(function (pt) { return new TextDecoder().decode(pt); });
  }

  // ----- Schlüsselquellen: liefern Promise<{ key: CryptoKey, neu: bool }> oder null (keine sichere Ablage auf diesem Gerät) -----
  // Browser: nicht exportierbarer Schlüssel in IndexedDB. Zuerst einen Schlüssel erzeugen, dann in EINER Schreib-Transaktion nachsehen und nur
  // anlegen, wenn noch keiner da ist: öffnen zwei Fenster gleichzeitig zum ersten Mal, nutzen beide denselben Schlüssel.
  var DB = 'solo-geraet', ABLAGE = 'schluessel', ID = 'aes-v1';
  function webQuelle(idb) {
    idb = idb || (typeof indexedDB !== 'undefined' ? indexedDB : null);
    if (!idb || !sc()) return null;
    return function () {
      return new Promise(function (res, rej) {
        var anf;
        try { anf = idb.open(DB, 1); } catch (e) { res(null); return; }
        anf.onupgradeneeded = function () { anf.result.createObjectStore(ABLAGE); };
        anf.onerror = function () { res(null); }; // z. B. privates Fenster ohne IndexedDB: wie ohne sichere Ablage
        anf.onsuccess = function () {
          var db = anf.result;
          sc().generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']).then(function (neuK) {
            var tx = db.transaction(ABLAGE, 'readwrite'), st = tx.objectStore(ABLAGE), erg = null;
            var g = st.get(ID);
            g.onsuccess = function () {
              if (g.result && g.result.key) erg = { key: g.result.key, neu: false };
              else { erg = { key: neuK, neu: true }; st.put({ key: neuK, erstellt: Date.now() }, ID); }
            };
            tx.oncomplete = function () { try { db.close(); } catch (e) {} res(erg); };
            tx.onerror = tx.onabort = function () { try { db.close(); } catch (e) {} rej(new Error('idb')); };
          }, function () { try { db.close(); } catch (e) {} res(null); });
        };
      });
    };
  }
  // App: natives Plugin. holen() → { schluessel: base64 (32 Byte), neu: bool }. Der Rohschlüssel wird sofort als nicht exportierbarer
  // WebCrypto-Schlüssel übernommen; die Bytes werden danach überschrieben.
  function nativQuelle(plugin) {
    if (!plugin || typeof plugin.holen !== 'function' || !sc()) return null;
    return function () {
      return plugin.holen().then(function (r) {
        var roh = K.unb64(String(r && r.schluessel || ''));
        if (roh.length !== 32) throw new Error('schluessel');
        return sc().importKey('raw', roh, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']).then(function (key) {
          roh.fill(0);
          return { key: key, neu: !!(r && r.neu) };
        });
      });
    };
  }

  // ----- Hülle um den bisherigen Speicher (StoreRoh in src/app.js) -----
  // basis: { get(name, cb, fehler), set(name, wert, fehler, ok), remove(name), keys(cb, fehler) } wie bisher (localStorage bzw. Preferences/SoloSpeicher)
  // quelle: Funktion aus webQuelle/nativQuelle oder null. Ohne Quelle wird basis unverändert zurückgegeben (Verhalten wie bisher).
  // opt: { bereit(status) } – status: 'an' (verschlüsselt), 'klar' (keine sichere Ablage), 'fehler' (Schlüssel gerade nicht lesbar, z. B. iPhone gesperrt)
  function huelle(basis, quelle, opt) {
    opt = opt || {};
    if (!quelle) return basis;
    var key = null, status = 'laedt', cache = {}, warte = [], kette = Promise.resolve(), laeuft = false, umgestellt = 0, unlesbar = 0, entfernt = 0;
    function fertig(s) {
      status = s; laeuft = false;
      var w = warte; warte = [];
      w.forEach(function (f) { f(); });
      if (opt.bereit) opt.bereit(s);
    }
    function lesen(name) { return new Promise(function (res, rej) { basis.get(name, res, rej); }); }
    function schreiben(name, wert) { return new Promise(function (res, rej) { basis.set(name, wert, rej, res); }); }
    function laden() {
      if (laeuft) return;
      laeuft = true; status = 'laedt';
      Promise.resolve().then(quelle).then(function (q) {
        if (!q) { fertig('klar'); return null; } // keine sichere Ablage: wie bisher
        key = q.key;
        return new Promise(function (res, rej) { basis.keys(res, rej); }).then(function (namen) {
          namen = (namen || []).filter(verwaltet);
          return Promise.all(namen.map(function (n) {
            return lesen(n).then(function (v) {
              if (v == null) return null;
              if (!istVerschluesselt(v)) { cache[n] = v; umgestellt++; return verschluesseln(key, n, v).then(function (e) { return schreiben(n, e); }); } // Klartext von früher: umstellen
              return entschluesseln(key, n, v).then(function (t) { cache[n] = t; }, function () {
                // Nicht zu entschlüsseln (Schlüssel neu: z. B. Website-Daten teilweise gelöscht). Mit neuem Schlüssel ist der Wert für immer
                // unlesbar und wird entfernt; sonst bleibt er unangetastet liegen (wird erst beim nächsten Speichern ersetzt).
                unlesbar++;
                if (q.neu) { basis.remove(n); entfernt++; }
              });
            });
          }));
        }).then(function () { fertig('an'); });
      }).catch(function () { key = null; cache = {}; fertig('fehler'); });
    }
    function bereitDann(f) { if (status === 'laedt') warte.push(f); else f(); }
    var api = {
      get: function (name, cb, fehler) {
        bereitDann(function () {
          if (status === 'klar' || !verwaltet(name)) { basis.get(name, cb, fehler); return; }
          if (status === 'fehler') { if (fehler) fehler(); else cb(null); return; } // nicht wie „leer“ behandeln (src/vorgaenge.js lesefehler)
          cb(Object.prototype.hasOwnProperty.call(cache, name) ? cache[name] : null);
        });
      },
      set: function (name, wert, fehler, ok) {
        if (!verwaltet(name)) { basis.set(name, wert, fehler, ok); return; }
        if (status === 'laedt') { bereitDann(function () { api.set(name, wert, fehler, ok); }); return; }
        if (status === 'klar') { basis.set(name, wert, fehler, ok); return; }
        if (status !== 'an') { if (fehler) fehler(); return; } // Schlüssel nicht lesbar: nichts überschreiben
        cache[name] = String(wert);
        var k = key;
        // nacheinander schreiben: der zuletzt gesetzte Wert kommt sicher als letzter an
        kette = kette.then(function () { return verschluesseln(k, name, wert); }).then(function (e) { return schreiben(name, e); })
          .then(function () { if (ok) ok(); }, function (e) { if (fehler) fehler(e); });
      },
      remove: function (name) {
        if (status === 'laedt') { bereitDann(function () { api.remove(name); }); return; }
        if (status !== 'an' || !verwaltet(name)) { basis.remove(name); return; } // wie set(): ohne Verschlüsselung direkt (Reihenfolge bleibt)
        delete cache[name];
        kette = kette.then(function () { basis.remove(name); });
      },
      keys: function (cb, fehler) { basis.keys(cb, fehler); },
      // „an“, „klar“, „fehler“ oder „laedt“; nochmal(): nach einem Lesefehler erneut versuchen (App wieder im Vordergrund)
      status: function () { return status; },
      nochmal: function () { if (status === 'fehler') laden(); },
      // entfernt: beim Start entfernte, nicht mehr lesbare Werte. Die App meldet das einmal (src/app.js geraetUnlesbar); beim nächsten Start
      // sind sie weg, die Meldung kommt also nicht wieder (Vertriebsreife-Prüfung 12.12.2026, Fund 4)
      info: function () { return { umgestellt: umgestellt, unlesbar: unlesbar, entfernt: entfernt }; },
      fertig: function () { return kette; }
    };
    laden();
    return api;
  }

  return { huelle: huelle, webQuelle: webQuelle, nativQuelle: nativQuelle, verschluesseln: verschluesseln, entschluesseln: entschluesseln,
    istVerschluesselt: istVerschluesselt, verwaltet: verwaltet, PREFIX: PREFIX, KLAR: KLAR };
})();
if (typeof module !== 'undefined') module.exports = Geraet;
