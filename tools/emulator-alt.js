#!/usr/bin/env node
// Ältere und günstige Android-Handys (Qualitätstor Punkt 13, Auftrag David 13.12.2026; Marke [android-alt]).
// Bedient die echte Debug-APK im Emulator mit kleinem Bildschirm (720×1280) und wenig Speicher (2 GB) über das WebView-Debugging
// (Chrome DevTools Protocol direkt per WebSocket: geht auch mit sehr alten WebViews, mit denen sich Playwright nicht verbindet,
// tools/emulator-test.sh überspringt dort die Bedienung). Die Befehle im WebView sind ES5 (ohne Pfeilfunktionen), damit sie überall laufen.
// Ablauf: Start → Leistungs-Check mit Beispiel → Ergebnis → Mein Ordner → „An meine Beratungsstelle geben“ → Code → Datei (Teilen-Dialog)
// Prüft nach jedem Schritt: kein seitliches Scrollen, nichts Kaputtes (NaN, undefined, {platzhalter}), keine JS-Fehler (Runtime.exceptionThrown,
// console.error); Bildschirmfoto je Schritt (android-alt-<API>-<n>-<schritt>.png). Abstürze prüft tools/emulator-alt.sh im Logcat.
// Aufruf (im Emulator-Lauf, App gestartet): APP_PKG=… node tools/emulator-alt.js
/* global WebSocket */
'use strict';
const { execSync } = require('child_process');
const PKG = process.env.APP_PKG || 'com.Sozialleistungslotse.test';
const PORT = 9333;
const adb = (c) => execSync('adb ' + c, { encoding: 'utf8' });
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
let n = 0, fails = 0;
const ok = (name, c, x) => { n++; console.log((c ? 'ok   ' : 'FAIL ') + '[android-alt] ' + name + (c ? '' : ' ' + (x === undefined ? '' : String(typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 400)))); if (!c) fails++; };
const API = (() => { try { return adb('shell getprop ro.build.version.sdk').trim(); } catch (e) { return '?'; } })();
let fotoNr = 0;
const foto = (was) => { fotoNr++; try { execSync('adb exec-out screencap -p > android-alt-' + API + '-' + fotoNr + '-' + was + '.png'); } catch (e) { /* ohne Foto */ } };

async function verbinden() {
  // DevTools-Socket der WebView finden (webview_devtools_remote_<pid>), weiterleiten, Seite wählen
  for (let i = 0; i < 60; i++) {
    let pid = ''; try { pid = adb('shell pidof ' + PKG).trim(); } catch (e) { /* noch nicht gestartet */ }
    let sock = '';
    try { const u = adb('shell cat /proc/net/unix'); const m = u.match(new RegExp('@(webview_devtools_remote_' + (pid || '\\d+') + ')')) || u.match(/@(webview_devtools_remote_\d+)/); if (m) sock = m[1]; } catch (e) { /* weiter warten */ }
    if (sock) {
      try {
        adb('forward tcp:' + PORT + ' localabstract:' + sock);
        const liste = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
        const s = liste.find((x) => x.type === 'page' && /localhost|capacitor/.test(x.url)) || liste.find((x) => x.type === 'page');
        if (s && s.webSocketDebuggerUrl) return s.webSocketDebuggerUrl.replace(/ws:\/\/[^/]+/, 'ws://127.0.0.1:' + PORT);
      } catch (e) { /* weiter warten */ }
    }
    await warte(1500);
  }
  throw new Error('WebView-Debugging nicht erreichbar (Debug-APK? webContentsDebuggingEnabled)');
}

(async () => {
  // Tatsächlich benutzte WebView (Android 7–9 nehmen oft Chrome statt des WebView-Pakets; API 24 und 28: Chrome 69, Issue #356)
  try { const w = adb('shell dumpsys webviewupdate').match(/Current WebView package \(name, version\): \(([^)]*)\)/); if (w) console.log('WebView aktiv: ' + w[1]); } catch (e) { /* ohne Angabe */ }
  try { console.log('WebView: ' + (adb('shell dumpsys package com.google.android.webview').match(/versionName=\S+/) || adb('shell dumpsys package com.android.webview').match(/versionName=\S+/) || ['unbekannt'])[0]); } catch (e) { /* ohne Angabe */ }
  const url = await verbinden();
  const ws = new WebSocket(url);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = () => j(new Error('WebSocket-Verbindung fehlgeschlagen')); });
  let id = 0; const offen = new Map(), fehler = [], konsolenFehler = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && offen.has(d.id)) { offen.get(d.id)(d); offen.delete(d.id); return; }
    if (d.method === 'Runtime.exceptionThrown') { const e = d.params.exceptionDetails; fehler.push('Skriptfehler: ' + ((e.exception && e.exception.description) || e.text || '').slice(0, 200)); }
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') konsolenFehler.push(d.params.args);
  };
  // console.error mit Objekt (z. B. Capacitor-Debug-Protokoll einer abgelehnten Plugin-Antwort): Inhalt auslesen statt nur „Object“.
  // „Share canceled“ ist erwartet: der Ablauf schließt den Teilen-Dialog selbst (wie tools/emulator-bedienung.js).
  const argText = async (a) => {
    if (a.value !== undefined) return String(a.value);
    if (a.preview && a.preview.properties && a.preview.properties.length) return a.preview.properties.map((p) => p.name + ': ' + p.value).join(', ');
    if (a.objectId) { const r = await send('Runtime.callFunctionOn', { objectId: a.objectId, functionDeclaration: 'function(){try{return this && this.message ? String(this.message) : JSON.stringify(this)}catch(e){return String(this)}}', returnByValue: true }).catch(() => null); if (r && r.result && r.result.result && r.result.result.value !== undefined) return String(r.result.result.value); }
    return a.description || '';
  };
  const konsoleAuswerten = async () => {
    for (const args of konsolenFehler.splice(0)) {
      const msg = (await Promise.all(args.map(argText))).join(' ');
      if (/Share canceled/.test(msg)) { console.log('Hinweis: „Share canceled“ (Teilen-Dialog vom Test geschlossen) – erwartet'); continue; }
      fehler.push('Konsole: ' + msg.slice(0, 200));
    }
  };
  const send = (method, params) => new Promise((r) => { const i = ++id; offen.set(i, r); ws.send(JSON.stringify({ id: i, method, params: params || {} })); });
  // Ausdruck im WebView (ES5); Rückgabe als Wert
  const ev = async (js) => { const r = await send('Runtime.evaluate', { expression: '(function(){' + js + '})()', returnByValue: true, awaitPromise: true }); if (r.result && r.result.exceptionDetails) throw new Error('evaluate: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 200)); return r.result && r.result.result ? r.result.result.value : undefined; };
  const bis = async (js, ms) => { for (let t = 0; t < (ms || 10000); t += 400) { if (await ev(js).catch(() => false)) return true; await warte(400); } return false; };
  const klick = (idSel) => ev('var e=document.querySelector(' + JSON.stringify(idSel) + '); if(!e) return false; e.click(); return true;');
  const nav = async (a) => { await klick('#appnav [data-ansicht="' + a + '"]'); await warte(700); };
  // Darstellung auf dem kleinen Bildschirm prüfen
  const zustand = async (schritt) => {
    const z = await ev('var t=document.body.innerText||""; var m=t.match(/\\bNaN\\b|\\bundefined\\b|\\bInfinity\\b|\\[object Object\\]|\\{[a-zA-Z]\\w*\\}/); return {breit: document.documentElement.scrollWidth - window.innerWidth, kaputt: m?m[0]:"", w: window.innerWidth, h: window.innerHeight};');
    ok(schritt + ': kein seitliches Scrollen (' + (z && z.w) + ' px breit)', z && z.breit <= 2, z);
    ok(schritt + ': nichts Kaputtes auf dem Bildschirm', z && !z.kaputt, z && z.kaputt);
    foto(schritt.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
  };
  await send('Runtime.enable');

  ok('App geladen (Leiste unten da)', await bis('return !!document.getElementById("appnav");', 60000));
  ok('Native App erkannt (Capacitor)', await ev('return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());'));
  await ev('var b=document.getElementById("firstOk"); if(b && b.offsetParent!==null) b.click(); return true;');
  await warte(800);
  await zustand('Start');
  // Leistungs-Check mit Beispiel → Ergebnis
  await nav('start'); await klick('#goLeistungen'); await warte(1200);
  await bis('return !!(document.getElementById("p3")||document.getElementById("p1"));', 8000);
  await ev('var b=document.getElementById("p3")||document.getElementById("p1"); if(b) b.click(); return !!b;');
  ok('Leistungs-Check mit Beispiel → Ergebnis mit Karten', await bis('return document.querySelectorAll("#cards article.card:not(.startcard)").length > 0 && /€/.test(document.getElementById("cards").innerText);', 15000));
  await zustand('Ergebnis');
  // Mein Ordner
  await nav('ordner');
  ok('Mein Ordner geöffnet', await bis('var o=document.getElementById("ordnerHaupt"); return !!(o && o.offsetParent!==null);', 8000));
  await zustand('Mein Ordner');
  // An meine Beratungsstelle geben → Code → Datei
  await ev('var d=document.getElementById("kwAus"); if(d){ d.open=true; d.dispatchEvent(new Event("toggle")); try{ d.scrollIntoView(); }catch(e){} } return !!d;');
  ok('„An meine Beratungsstelle geben“: Code in drei Blöcken', await bis('var c=document.getElementById("kwAusCode"); return !!(c && /^.{4}-.{4}-.{4}$/.test(c.textContent.trim()));', 15000));
  await zustand('Weitergabe');
  await klick('#kwAusDateiBtn');
  let geteilt = false;
  const oben = () => (adb('shell dumpsys activity activities').match(/(mResumedActivity|topResumedActivity|ResumedActivity).*/g) || []).join(' ');
  for (let i = 0; i < 30 && !geteilt; i++) { await warte(1000); geteilt = /Chooser|ResolverActivity|intentresolver/i.test(oben()); }
  ok('SoLo-Datei: Teilen-Dialog des Systems geöffnet', geteilt, oben().slice(0, 300));
  foto('teilen');
  adb('shell input keyevent 4'); await warte(1500);
  const msg = await ev('var m=document.getElementById("kwAusMsg"); return m ? m.textContent : "";').catch(() => '');
  ok('Nach dem Teilen keine Fehlermeldung', !/nicht|fehl|error/i.test(msg || ''), msg);
  ok('App läuft noch nach dem Teilen', !!adb('shell pidof ' + PKG).trim());
  await konsoleAuswerten();
  ok('Keine JavaScript-Fehler in der App', !fehler.length, fehler.join(' | '));
  ws.close();
  try { adb('forward --remove tcp:' + PORT); } catch (e) { /* egal */ }
  console.log(fails ? `\n${fails} von ${n} FEHLGESCHLAGEN (Android ${API})` : `Älteres Android ${API}: ${n} Prüfungen bestanden`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('::error::[android-alt] ' + e.message); foto('fehler'); process.exit(1); });
