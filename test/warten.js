// Gemeinsame Warte-Helfer für die Browsertests: auf einen Zustand warten statt feste Pausen (waitForTimeout).
// Feste Pausen sind auf langsamen CI-Rechnern (Firefox, WebKit, Last) zu kurz und auf schnellen unnötig lang.
/* global document, indexedDB */ // Code in page.evaluate() läuft in der Seite
'use strict';

// warteBis(fn, ms): fragt fn (darf async sein) alle 50 ms ab, bis es einen wahren Wert liefert; nach ms Fehler mit dem letzten Wert.
async function warteBis(fn, ms, was) {
  const bis = Date.now() + (ms || 15000);
  let letzt;
  for (;;) {
    letzt = await fn();
    if (letzt) return letzt;
    if (Date.now() > bis) throw new Error('warteBis: Zeit abgelaufen' + (was ? ' (' + was + ')' : '') + ', zuletzt: ' + String(JSON.stringify(letzt)).slice(0, 200));
    await new Promise((r) => setTimeout(r, 50));
  }
}

// Gespeicherten Wert lesen, wie die App ihn nach dem Neuladen liest: localStorage[name], bei „SOLOG1:…“ mit dem Geräteschlüssel
// aus IndexedDB (solo-geraet/schluessel/aes-v1, src/geraet.js) entschlüsselt. Der Schlüssel ist nicht exportierbar, entschlüsseln geht im Browser.
function gespeichertLesen(p, name) {
  return p.evaluate((nm) => new Promise((res) => {
    const v = localStorage.getItem(nm);
    if (v == null || v.indexOf('SOLOG1:') !== 0) { res(v); return; }
    const r = indexedDB.open('solo-geraet');
    r.onerror = () => res(null);
    r.onsuccess = () => {
      const db = r.result;
      let g;
      try { g = db.transaction('schluessel').objectStore('schluessel').get('aes-v1'); } catch (e) { db.close(); res(null); return; }
      g.onerror = () => { db.close(); res(null); };
      g.onsuccess = () => {
        db.close();
        const key = g.result && g.result.key; if (!key) { res(null); return; }
        const b = atob(v.slice(7)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
        crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12), additionalData: new TextEncoder().encode(nm) }, key, u.subarray(12))
          .then((pt) => res(new TextDecoder().decode(pt)), () => res(null));
      };
    };
  }), name);
}

// Warten, bis die App einen Wert wirklich gespeichert hat (Speichern läuft verzögert und verschlüsselt, also asynchron).
// pruef(text) bekommt den entschlüsselten Text. Vor p.reload() nötig, sonst geht ein noch nicht geschriebener Stand verloren.
function warteGespeichert(p, name, pruef, ms) {
  return warteBis(async () => { const t = await gespeichertLesen(p, name); return t != null && pruef(t); }, ms || 15000, 'gespeichert: ' + name);
}

// Warten, bis die App ihren Speicher geladen hat: der Vorgänge-Speicher ist bereit (src/app.js vgRender legt #vgGeraet erst dann an).
// Vorher gemachte Eingaben würden beim Laden der gespeicherten Angaben überschrieben.
function warteAppBereit(p, ms) {
  return p.waitForFunction(() => !!document.getElementById('vgGeraet'), null, { timeout: ms || 15000 });
}

// Warten, bis keine (endliche) CSS-Animation oder -Übergang mehr läuft, z. B. vor einer Messung des Layouts.
function warteRuhig(p, ms) {
  return p.waitForFunction(() => !document.getAnimations || document.getAnimations().every((a) => a.playState !== 'running' || (a.effect && a.effect.getComputedTiming && a.effect.getComputedTiming().iterations === Infinity)), null, { timeout: ms || 5000 }).catch(() => {});
}

// Speicher vorbelegen, ohne addInitScript. Grund (lokal nachgestellt, Chromium 12/2026): Greift ein Init-Skript bei file:// auf localStorage zu
// (auch nur lesend), verliert die Seite danach beim reload() manchmal den ganzen Speicher (etwa 1 von 3 bis 1 von 10 Läufen; ohne Init-Skript
// 0 von 20). Dann fehlten nach dem Neuladen die Angaben (Wackler e2e-sicherheit „Nach dem Neuladen“, e2e-einfach „Nach Neuladen“).
// Deshalb: Seite einmal öffnen, im geladenen Dokument vorbelegen, Seite verlassen und frisch öffnen (about:blank dazwischen, damit auch
// bei gleicher Adresse mit #… wirklich neu geladen wird). Für Tests, die vor jedem Start Klartext erwarten (Umstellung), siehe leereSeite.
async function vorbelegen(p, url, fn, arg) {
  await p.goto(url);
  await p.evaluate(fn, arg);
  await p.goto('about:blank');
  await p.goto(url);
}

// Leere HTML-Datei (file://) zum Vorbelegen des Speichers, bevor die App überhaupt einmal lief. Chromium teilt localStorage über alle
// file://-Adressen; nur für Chromium-Tests verwenden.
function leereSeite() {
  const fs = require('fs'), os = require('os'), path = require('path');
  const f = path.join(os.tmpdir(), 'solo-test-leer.html');
  if (!fs.existsSync(f)) fs.writeFileSync(f, '<!DOCTYPE html><meta charset="utf-8"><title>leer</title>');
  return 'file://' + f;
}

module.exports = { warteBis, gespeichertLesen, warteGespeichert, warteAppBereit, warteRuhig, vorbelegen, leereSeite };
