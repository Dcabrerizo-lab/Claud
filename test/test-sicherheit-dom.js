// Datenschutz in der Oberfläche (jsdom, Dezember 2026):
//  - Angebot „automatisch löschen“ beim Einrichten: erscheint erst mit einem Vorgang mit Namen, einmal; 90 Tage / „Nein, behalten“; Voreinstellung bleibt „nie“
//  - Anzeige „Verschlüsselt gespeichert“ in „Sicherheit und Daten“: an (mit Schlüsselablage) bzw. „nicht möglich“ (ohne IndexedDB)
//  - Mit Schlüsselablage (kleine IndexedDB-Nachbildung): alte Klartext-Angaben werden beim Start umgestellt, die App zeigt sie weiter an,
//    neue Eingaben landen nur verschlüsselt im Speicher; nach dem Neustart sind sie wieder da
// Aufruf: node test/test-sicherheit-dom.js
'use strict';
// Fassung: ohne Argument die Vollversion, mit Argument „start“ die ausgelieferte Start-Version (test/listen/oberflaeche.txt: „… start“, Landkarte A-Abläufe)
const FASSUNG_START = process.argv.includes('start');
const FASSUNG_DATEI = FASSUNG_START ? 'solo-start.html' : 'sozialleistungslotse.html';
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const { webcrypto } = require('crypto');
const html = fs.readFileSync(path.join(__dirname, '..', 'dist', FASSUNG_DATEI), 'utf8');
const DE = require('../dist/i18n.js').de;
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : String(JSON.stringify(x)).slice(0, 400)); } else console.log('ok  ', name); };
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const bis = async (fn, ms) => { const ende = Date.now() + (ms || 15000); while (Date.now() < ende) { try { if (fn()) return true; } catch (e) { /* noch nicht da */ } await warte(40); } return false; };

// Kleinste IndexedDB-Nachbildung für src/geraet.js (open mit Upgrade, eine Ablage, get/put in einer Transaktion). Werte bleiben als Objekt
// (CryptoKey) im Speicher dieses Tests, wie im Browser über einen Neustart hinweg.
function fakeIdb(ablage) {
  const ev = (o, name) => setTimeout(() => { if (o[name]) o[name](); }, 0);
  return {
    open() {
      const anf = {};
      setTimeout(() => {
        const db = {
          objectStoreNames: ablage.stores,
          createObjectStore(nm) { ablage.stores.push(nm); ablage.daten[nm] = ablage.daten[nm] || new Map(); },
          transaction(nm) {
            const tx = {}, st = ablage.daten[nm]; let offen = 0;
            const fertig = () => { if (--offen === 0) ev(tx, 'oncomplete'); };
            tx.objectStore = () => ({
              get(k) { offen++; const r = {}; setTimeout(() => { r.result = st.get(k); if (r.onsuccess) r.onsuccess(); fertig(); }, 0); return r; },
              put(v, k) { offen++; st.set(k, v); setTimeout(fertig, 0); return {}; }
            });
            return tx;
          },
          close() {}
        };
        anf.result = db;
        if (!ablage.stores.length && anf.onupgradeneeded) anf.onupgradeneeded();
        if (anf.onsuccess) anf.onsuccess();
      }, 0);
      return anf;
    }
  };
}
function app(mem, idb) {
  const errors = [];
  const ls = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i], get length() { return Object.keys(mem).length; } };
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      w.confirm = () => true;
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w, 'localStorage', { value: ls, configurable: true });
      if (idb) Object.defineProperty(w, 'indexedDB', { value: idb, configurable: true });
      w.addEventListener('error', (e) => errors.push(e.message));
    }
  });
  return { w: dom.window, d: dom.window.document, errors };
}
const tageVon = (mem) => { try { return JSON.parse(mem['lotse.vorgaenge'] || '{}').tage || 0; } catch (e) { return -1; } };
const einst = (A) => { A.d.querySelector('#appnav [data-ansicht="einst"]').click(); const z = A.d.querySelector('[data-us="sicher"]') || [...A.d.querySelectorAll('button')].find((b) => b.textContent.includes(DE['set.sicher.h'])); if (z) z.click(); };
const anlegen = (A, name) => {
  A.d.querySelector('#appnav [data-ansicht="ordner"]').click();
  A.d.getElementById('vgPlus').click();
  A.d.getElementById('vgNameNeu').value = name;
  A.d.getElementById('vgNeuForm').dispatchEvent(new A.w.Event('submit', { bubbles: true, cancelable: true }));
};

(async () => {
  // ---------- Ohne Schlüsselablage (jsdom ohne IndexedDB): wie bisher, Angebot „automatisch löschen“ ----------
  const mem1 = { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.checkWeg': 'alles' };
  const A = app(mem1, null);
  await bis(() => A.d.getElementById('setHaushalte'));
  A.d.querySelector('#appnav [data-ansicht="ordner"]').click();
  await warte(100);
  ck('[auto-angebot] Ein Vorgang ohne Namen: noch kein Angebot', !A.d.getElementById('vgAngebot'));
  anlegen(A, 'Familie Test');
  ck('[auto-angebot] Vorgang mit Namen: Angebot erscheint, Voreinstellung bleibt „nie“', await bis(() => A.d.getElementById('vgAngebot')) && tageVon(mem1) === 0 && A.d.getElementById('vgAngebot').textContent.includes(DE['sich.auto.h']));
  const b90 = A.d.querySelector('#vgAngebot [data-tage="90"]');
  ck('[auto-angebot] Knöpfe 90 Tage, 30 Tage, „Nein, behalten“', !!b90 && !!A.d.querySelector('#vgAngebot [data-tage="30"]') && A.d.getElementById('vgAngebotNein').textContent === DE['sich.auto.nein']);
  b90.click();
  ck('[auto-angebot] 90 Tage gewählt: eingestellt, gemerkt, Angebot weg, Meldung', await bis(() => !A.d.getElementById('vgAngebot')) && tageVon(mem1) === 90 && mem1['lotse.autoGefragt'] === '1' && A.d.getElementById('vgMsg').textContent === DE['sich.auto.ok'].replace('{n}', '90'));
  einst(A);
  ck('[auto-angebot] Einstellungen zeigen 90 Tage', A.d.getElementById('vgTage').value === '90');
  const gv = A.d.getElementById('vgGeraet');
  ck('[geraet] Ohne Schlüsselablage: Anzeige „nicht möglich“', !!gv && gv.textContent.includes(DE['sich.geraet.aus']), gv && gv.textContent);
  ck('[geraet] Ohne Schlüsselablage: Speicher wie bisher (Klartext, alte Tests unverändert)', Object.keys(mem1).some((k) => k === 'lotse.vorgaenge') && !String(mem1['lotse.vorgaenge']).startsWith('SOLOG1:'));
  ck('Keine Skriptfehler (ohne Schlüsselablage)', A.errors.length === 0, A.errors);
  A.w.close();
  // „Nein, behalten“
  const mem2 = { 'lotse.ack': '1', 'lotse-lang': 'de' };
  const B = app(mem2, null);
  await bis(() => B.d.getElementById('setHaushalte'));
  anlegen(B, 'Haushalt Zwei');
  await bis(() => B.d.getElementById('vgAngebotNein'));
  B.d.getElementById('vgAngebotNein').click();
  ck('[auto-angebot] „Nein, behalten“: bleibt „nie“, gemerkt, Angebot weg', await bis(() => !B.d.getElementById('vgAngebot')) && tageVon(mem2) === 0 && mem2['lotse.autoGefragt'] === '1');
  B.w.close();
  const C = app(mem2, null);
  await bis(() => C.d.getElementById('setHaushalte'));
  C.d.querySelector('#appnav [data-ansicht="ordner"]').click(); await warte(300);
  ck('[auto-angebot] Nach dem Neustart: kein zweites Angebot', !C.d.getElementById('vgAngebot'));
  C.w.close();

  // ---------- Mit Schlüsselablage: Umstellung und Verschlüsselung ----------
  const ablage = { stores: [], daten: {} };
  const alt = { s: { adults: 2, kids: 0, miete: '640', gdb: '80', bezug: {} }, p: { name: 'Erika Klartext' }, e: true };
  const mem3 = { 'lotse.state': JSON.stringify(alt), 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.checkWeg': 'alles', 'lotse.vorlesenTempo': 'langsam' };
  const D = app(mem3, fakeIdb(ablage));
  ck('[geraet] Umstellung: alle lotse.*-Werte verschlüsselt (auch das alte Vorlesetempo, Vorlesen entfernt 08.12.2026)', await bis(() => Object.keys(mem3).filter((k) => k.startsWith('lotse.')).every((k) => mem3[k].startsWith('SOLOG1:'))), mem3);
  ck('[geraet] Umstellung: kein Klartext mehr, nur die Sprache bleibt lesbar', !JSON.stringify(mem3).includes('Erika') && !JSON.stringify(mem3).includes('langsam') && mem3['lotse-lang'] === 'de');
  ck('[geraet] Umstellung: alte Angaben in der App (Miete 640)', await bis(() => D.d.getElementById('miete').value === '640'));
  einst(D);
  ck('[geraet] Anzeige „Verschlüsselt gespeichert: immer an“', await bis(() => D.d.getElementById('vgGeraet') && D.d.getElementById('vgGeraet').textContent.includes(DE['sich.geraet.an'])));
  const m = D.d.getElementById('miete'); m.value = '812'; m.dispatchEvent(new D.w.Event('input', { bubbles: true })); m.dispatchEvent(new D.w.Event('change', { bubbles: true }));
  const vorher = mem3['lotse.state'];
  await bis(() => mem3['lotse.state'] !== vorher, 5000);
  // Nur Klartext-Werte durchsuchen: im Base64-Geheimtext kann „812“ zufällig vorkommen (wackliger Test in CI, 01.12.2026)
  const klar = Object.values(mem3).filter((v) => !String(v).startsWith('SOLOG1:')).join('|');
  ck('[geraet] Neue Eingabe nur verschlüsselt gespeichert', mem3['lotse.state'] !== vorher && mem3['lotse.state'].startsWith('SOLOG1:') && !klar.includes('812'), klar.slice(0, 200));
  ck('Keine Skriptfehler (mit Schlüsselablage)', D.errors.length === 0, D.errors);
  D.w.close();
  const E = app(mem3, fakeIdb(ablage));
  // Neu geöffnet ist SoLo leer (frischer Start); „Mit den letzten Angaben weitermachen“ holt die Eingabe zurück
  await bis(() => { const k = E.d.getElementById('startWeiter'); return !k || !k.hidden || E.d.getElementById('miete').value === '812'; }); if (E.d.getElementById('startWeiter') && !E.d.getElementById('startWeiter').hidden) E.d.getElementById('startWeiter').click();
  ck('[geraet] Neustart mit demselben Schlüssel: Eingabe wieder da', await bis(() => E.d.getElementById('miete').value === '812'));
  E.w.close();
  const F = app(Object.assign({}, mem3), fakeIdb({ stores: [], daten: {} }));
  ck('[geraet] Schlüssel weg (Website-Daten teilweise gelöscht): leer statt Fehler, keine Skriptfehler', (await warte(1500), true) && F.d.getElementById('miete').value === '' && F.errors.length === 0, F.errors);
  F.w.close();

  console.log(fails ? '\n' + fails + ' von ' + n + ' FEHLGESCHLAGEN' : '\nSicherheit (Oberfläche): ' + n + ' Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL Absturz', e); process.exit(1); });
