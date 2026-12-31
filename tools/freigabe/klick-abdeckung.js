#!/usr/bin/env node
// Freigabe-Prüfung 10 „Klick-Vollabdeckung“ (Auftrag David 05.12.2026, docs/FREIGABE-CHECKLISTE.md): klickt in der Web-Fassung einer App
// jeden sichtbaren Knopf und Link jeder erreichbaren Seite genau einmal an (Breitensuche über die Seiten, ohne Zufall) und prüft dabei:
//   - kein Skriptfehler, kein Konsolenfehler (wie test/e2e-zufall.js)
//   - keine Sackgasse: jede erreichte Seite hat mindestens einen Weg hinaus (Leiste unten, „← Zurück“, Schließen/Fertig)
//   - Zurück funktioniert: führt ein Klick eine Ebene tiefer oder öffnet ein Blatt, schließt die Android-Zurück-Taste (nachgebildet wie in
//     test/test-navigation.js; dieselbe Navigation wie Browser-Zurück) das Blatt bzw. führt genau eine Ebene hoch
//   - nichts Kaputtes auf dem Bildschirm (NaN, undefined, {platzhalter}), kein seitliches Scrollen
//   - nichts verlässt das Gerät: jede Anfrage ins Netz (http/https) ist ein Befund (die Web-Datei braucht kein Netz)
// Seite = Ebene der App (history.state.p aus src/navigation.js, z. B. „sen/selbst“, „einst/sicher“) plus ein offenes Blatt (Antragsmappe,
// Hilfe, Suche …). Zu jeder neuen Seite merkt sich das Werkzeug den Klickweg; um eine Seite wieder zu erreichen, startet es die App neu
// (frischer Speicher) und klickt den Weg nach. Externe Links (http, mailto, tel, target=_blank) und Dateiauswahl werden nicht geklickt,
// aber in der Abdeckungsliste genannt.
// Aufruf: node tools/freigabe/klick-abdeckung.js [--datei solo-start.html|solo-pflege.html] [--aus <Ordner>] [--zeit Sekunden, Standard 2400]
//         [--tiefe 6] [--seiten 400] [--breite 390] [--name SoLo]
// Umgebung: CHROME_PFAD (eigener Chromium). Rückgabe: 0 grün, 1 rot (Befund), 3 gelb (nur Hinweise, z. B. Zeit reichte nicht für alles), 2 Fehler.
/* global window, document, getComputedStyle, history, localStorage, navigator, location, CSS */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const WURZEL = path.join(__dirname, '..', '..');
const DATEI = arg('datei', 'solo-start.html');
const APP = 'file://' + path.join(WURZEL, 'dist', DATEI);
const NAME = arg('name', DATEI.includes('pflege') ? 'SoLo Pflege & Rente' : 'SoLo');
const AUS = path.resolve(arg('aus', path.join(WURZEL, 'freigabe-aus')));
const ZEIT = Number(arg('zeit', 2400)) * 1000;
const TIEFE = Number(arg('tiefe', 6));
const MAX_SEITEN = Number(arg('seiten', 400));
const BREITE = Number(arg('breite', 390));
const KURZ = DATEI.includes('pflege') ? 'pflege' : 'solo';
if (require.main === module && !fs.existsSync(APP.slice(7))) { console.error('Fehlt: dist/' + DATEI); process.exit(2); }

// ---------- im Browser ----------
// Wurzel der Bedienung: offenes Blatt (fest positioniert, deckt den größten Teil des Bildschirms) oder die ganze Seite
function lage() {
  const sichtbar = (e) => { if (!e || e.closest('[hidden], [inert]')) return false; const r = e.getClientRects(); if (!r.length) return false; const c = getComputedStyle(e); return c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity !== 0; };
  let blatt = null;
  const kand = [...document.querySelectorAll('body *')].filter((e) => { const c = getComputedStyle(e); return c.position === 'fixed' && sichtbar(e); });
  for (const e of kand) {
    const r = e.getBoundingClientRect();
    if (r.width >= window.innerWidth * 0.8 && r.height >= window.innerHeight * 0.6 && !/^(app|auftakt|mnGrund)$/.test(e.id) && !e.closest('#appnav')) {
      if (!blatt || (+getComputedStyle(e).zIndex || 0) >= (+getComputedStyle(blatt).zIndex || 0)) blatt = e;
    }
  }
  const hs = history.state || {};
  const blattName = blatt ? (blatt.id || (typeof blatt.className === 'string' ? '.' + blatt.className.trim().split(/\s+/)[0] : blatt.tagName)) : '';
  const pfad = hs.p || (document.getElementById('app') && document.getElementById('app').getAttribute('data-ansicht')) || '?';
  // Ein offenes Blatt (Suche, Hilfe, Antragsmappe …) ist eine eigene Seite, gleich von wo es geöffnet wurde
  return { key: blattName ? 'Blatt ' + blattName : pfad, pfad, tiefe: hs.t || 0, blatt: blattName };
}
// Bedienbare Elemente der aktuellen Seite mit Beschreibung (zum Wiederfinden)
function elemente() {
  // Menü mit drei Strichen (src/menue.js): seine Punkte gehören zu jeder Seite; zum Einsammeln kurz aufklappen
  const menue = !window.__fvLage().blatt && window.Menue && !window.Menue.offen(); if (menue) window.Menue.auf();
  try { return einsammeln(); } finally { if (menue) window.Menue.zu(false); }
  function einsammeln() {
  const sichtbar = (e) => { if (!e || e.closest('[hidden], [inert]') || e.disabled || e.getAttribute('aria-disabled') === 'true' || (e.checkVisibility && !e.checkVisibility()) /* in einem zugeklappten Bereich */) return false; const r = e.getClientRects(); if (!r.length || r[0].width < 1 || r[0].height < 1) return false; for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity === 0) return false; } return true; };
  const L = window.__fvLage();
  let wurzel = document;
  if (L.blatt) { const b = L.blatt[0] === '.' ? document.querySelector(L.blatt) : document.getElementById(L.blatt); if (b) wurzel = b; }
  const SEL = 'button, a[href], summary, [role=button], [role=tab], [role=switch], [role=link], input[type=checkbox], input[type=radio]';
  const els = [...wurzel.querySelectorAll(SEL)].filter(sichtbar).filter((e) => !(e.matches('input') && e.closest('label') && e.closest('label').matches(SEL)));
  const txt = (e) => ((e.getAttribute('aria-label') || e.innerText || e.value || e.title || '').trim().replace(/\s+/g, ' ').slice(0, 50)) || (e.tagName === 'INPUT' ? (e.closest('label') ? e.closest('label').innerText.trim().replace(/\s+/g, ' ').slice(0, 50) : e.name + '=' + e.value) : '');
  const zaehl = {};
  return els.map((e) => {
    const tag = e.tagName.toLowerCase(), t = txt(e);
    const idEindeutig = e.id && document.querySelectorAll('#' + CSS.escape(e.id)).length === 1;
    const k = tag + '|' + t; zaehl[k] = (zaehl[k] || 0) + 1;
    const href = e.getAttribute('href') || '';
    const extern = (tag === 'a' && (/^(https?:|mailto:|tel:|sms:|intent:|market:)/i.test(href) || e.target === '_blank')) || (e.matches('input[type=file]'));
    const datei = !!(e.closest('label') && e.closest('label').querySelector('input[type=file]')) || (e.getAttribute('for') && document.getElementById(e.getAttribute('for')) && document.getElementById(e.getAttribute('for')).type === 'file');
    // global: Knopf außerhalb der Ansicht (Leiste unten, Kopf mit Suche/Hilfe) – auf jeder Seite derselbe, wird nur einmal geklickt
    const global = !L.blatt && !e.closest('.ansicht');
    // tk: Textschlüssel (data-t) des Knopfs, damit die Prüfbibliothek denselben Knopf auch in anderen Sprachen findet
    const tk = e.getAttribute('data-t') || (e.querySelector('[data-t]') ? e.querySelector('[data-t]').getAttribute('data-t') : '');
    // kn: Datenmerkmale des Knopfs (data-ansicht=ordner, data-aw-wahl=wohngeld …), kl: Klassen; damit benennt ihn die Zieltabelle (test/daten/klick-ziele.json) auch ohne id
    const kn = [...e.attributes].filter((x) => /^data-(?!t$|fv$|pb$|tn|trenn)/.test(x.name)).map((x) => x.name.slice(5) + (x.value ? '=' + x.value : '')).join(' '), kl = typeof e.className === 'string' ? e.className.trim() : '';
    return { kn, kl, art: e.getAttribute('role') || (tag === 'input' ? e.type : ''), id: idEindeutig ? e.id : '', tag, text: t, tk, nr: zaehl[k] - 1, global, extern: extern || datei, href: extern ? href.slice(0, 80) : '', ausgang: e.matches('[data-nav-zurueck], .pa-zur') || !!e.closest('#appnav') || /^(←|zurück|schließen|fertig|abbrechen|ok|verstanden|weiter|schließen ✕|✕|×)/i.test(t) || /close|zu$|Zu$|schliessen/i.test(e.id || '') };
  });
  }
}
function finde(d) {
  const erst = suche(); if (erst || !window.Menue || window.Menue.offen() || window.__fvLage().blatt) return erst;
  window.Menue.auf(); const dann = suche(); if (!dann) window.Menue.zu(false); return dann;
  function suche() {
  // gleiche Sichtbarkeitsregeln wie elemente()
  const sichtbar = (e) => { if (!e || e.closest('[hidden], [inert]') || e.disabled || e.getAttribute('aria-disabled') === 'true' || (e.checkVisibility && !e.checkVisibility()) /* in einem zugeklappten Bereich */) return false; const r = e.getClientRects(); if (!r.length || r[0].width < 1 || r[0].height < 1) return false; for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity === 0) return false; } return true; };
  document.querySelectorAll('[data-fv]').forEach((e) => e.removeAttribute('data-fv'));
  let el = null;
  if (d.id) { el = document.getElementById(d.id); if (el && !sichtbar(el)) return false; /* da, aber gerade nicht zu sehen (z. B. im Menü): nie einen anderen Knopf mit demselben Text nehmen */ }
  if (!el && /(^| )af-id=/.test(d.kn || '')) { // Antwort im Antrag: nur genau diese, nie eine andere mit demselben Text („Ja“)
    el = [...document.querySelectorAll('[data-af-id]')].filter(sichtbar).find((e) => (' ' + d.kn + ' ').includes(' af-id=' + e.getAttribute('data-af-id') + ' ')); if (!el) return false;
  }
  if (!el) {
    const L = window.__fvLage();
    let wurzel = document;
    if (L.blatt) { const b = L.blatt[0] === '.' ? document.querySelector(L.blatt) : document.getElementById(L.blatt); if (b) wurzel = b; }
    const txt = (e) => ((e.getAttribute('aria-label') || e.innerText || e.value || e.title || '').trim().replace(/\s+/g, ' ').slice(0, 50)) || (e.tagName === 'INPUT' ? (e.closest('label') ? e.closest('label').innerText.trim().replace(/\s+/g, ' ').slice(0, 50) : e.name + '=' + e.value) : '');
    const SEL = 'button, a[href], summary, [role=button], [role=tab], [role=switch], [role=link], input[type=checkbox], input[type=radio]';
    const treffer = [...wurzel.querySelectorAll(SEL)].filter(sichtbar).filter((e) => e.tagName.toLowerCase() === d.tag && txt(e) === d.text);
    el = treffer[d.nr] || null;
  }
  if (!el) return false;
  el.setAttribute('data-fv', '1');
  return true;
  }
}
function zustand() {
  const text = document.body.innerText || '';
  const m = text.match(/\bNaN\b|\bundefined\b|\bInfinity\b|\[object Object\]|\{[a-zA-Z]\w*\}/);
  return { breite: document.documentElement.scrollWidth - window.innerWidth, kaputt: m ? text.slice(Math.max(0, m.index - 40), m.index + 40).replace(/\s+/g, ' ') : '', url: location.href };
}

// Die Funktionen oben nutzt auch die Prüfbibliothek (test/pruefbibliothek/seiten.js, Seiten-Crawler); der Ablauf läuft nur beim direkten Aufruf.
module.exports = { lage, elemente, finde, zustand };

// ---------- Ablauf ----------
if (require.main === module) (async () => {
  const t0 = Date.now();
  const browser = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {});
  const befunde = [], hinweise = [], netz = [];
  let ctx = null, page = null, fehlerJetzt = [];
  let starts = 0, klicks = 0;

  async function neu() {
    if (ctx) { const alt = ctx; await Promise.race([alt.close().catch(() => {}), new Promise((r) => setTimeout(r, 5000))]); }
    ctx = await browser.newContext({ viewport: { width: BREITE, height: 800 }, locale: 'de-DE', timezoneId: 'Europe/Berlin', reducedMotion: 'reduce' });
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    // Nichts verlässt das Gerät: jede Anfrage außer file:, data:, blob: wird abgefangen und gemeldet
    await ctx.route((u) => !/^(file|data|blob|about):/.test(u.protocol || String(u)), (r) => { netz.push(r.request().url().slice(0, 120)); r.abort().catch(() => {}); });
    await ctx.addInitScript(([lage]) => {
      window.__fvLage = new Function('return (' + lage + ')()');
      try { localStorage.setItem('lotse.ack', '1'); if (!localStorage.getItem('lotse.checkWeg')) { localStorage.setItem('lotse.checkWeg', 'alles'); localStorage.setItem('CapacitorStorage.lotse.checkWeg', 'alles'); } } catch (e) { /* ohne Speicher */ }
      // Android-Zurück-Taste wie in test/test-navigation.js: nur das App-Plugin nachgebildet, die App meldet ihren Zurück-Knopf-Empfänger an
      window.__fvZurueck = null; window.__fvEnde = 0;
      window.Capacitor = { Plugins: { App: { addListener: (n, fn) => { if (n === 'backButton') window.__fvZurueck = fn; return { remove() {} }; }, exitApp: () => { window.__fvEnde++; } } } };
      window.print = () => { window.__druck = (window.__druck || 0) + 1; };
      window.open = () => { window.__offen = (window.__offen || 0) + 1; return null; };
      try { navigator.share = () => Promise.resolve(); navigator.canShare = () => true; } catch (e) { /* schreibgeschützt */ }
    }, [lage.toString()]);
    page = await ctx.newPage();
    page.on('pageerror', (e) => fehlerJetzt.push('Skriptfehler: ' + e.message.slice(0, 200)));
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon|net::ERR_FILE_NOT_FOUND|ERR_FAILED|ERR_BLOCKED_BY_CLIENT/.test(m.text())) fehlerJetzt.push('Konsole: ' + m.text().slice(0, 200)); });
    page.on('dialog', (d) => d.dismiss().catch(() => {}));
    await page.goto(APP);
    await page.waitForTimeout(400);
    await page.click('#firstOk', { timeout: 500 }).catch(() => {});
    starts++;
  }
  const L = () => page.evaluate(() => window.__fvLage());
  const ruhe = async (ms) => { await page.waitForTimeout(ms || 160); };
  const klick = async (d) => {
    if (!(await page.evaluate(finde, d))) return false;
    const loc = page.locator('[data-fv="1"]').first();
    await loc.scrollIntoViewIfNeeded({ timeout: 800 }).catch(() => {});
    try { await loc.click({ timeout: 1500 }); } catch (e) { try { await loc.evaluate((e) => e.click()); } catch (e2) { return false; } }
    klicks++;
    return true;
  };

  const seiten = new Map(); // key -> { key, weg: [d], els: [d], erg: Map(idx -> text), tiefe }
  const reihe = [];
  const globalGeklickt = new Map();
  const beschreib = (d) => (d.id ? '#' + d.id + ' ' : '') + d.tag + ' „' + d.text + '“' + (d.nr ? ' (' + (d.nr + 1) + '.)' : '');
  const melde = (art, seite, d, text) => befunde.push({ art, seite, element: d ? beschreib(d) : '', text });
  const neueSeite = async (weg, l) => {
    const els = await page.evaluate(elemente);
    const s = { key: l.key, weg, els, erg: new Map(), tiefe: l.tiefe };
    seiten.set(l.key, s); reihe.push(s);
    if (!els.length) melde('sackgasse', l.key, weg[weg.length - 1], 'keine bedienbaren Elemente');
    else if (weg.length && !els.some((e) => e.ausgang)) melde('sackgasse', l.key, weg[weg.length - 1], 'kein Weg hinaus (kein „← Zurück“, keine Leiste unten, kein Schließen)');
    return s;
  };
  const pruefeZustand = async (seite, d) => {
    const z = await page.evaluate(zustand);
    if (z.breite > 2) melde('ueberlauf', seite, d, 'seitliches Scrollen ' + z.breite + ' px');
    if (z.kaputt) melde('kaputt', seite, d, 'kaputte Anzeige: …' + z.kaputt + '…');
    if (!z.url.startsWith(APP)) { melde('verlassen', seite, d, 'App verlassen: ' + z.url.slice(0, 100)); return false; }
    if (fehlerJetzt.length) { [...new Set(fehlerJetzt)].forEach((f) => melde('fehler', seite, d, f)); fehlerJetzt = []; }
    return true;
  };
  let frisch = false; // Seite gerade neu aufgebaut (Neustart und Klickweg), noch nichts darauf geklickt
  const hin = async (s, erzwingen) => {
    const l = await L().catch(() => null);
    if (l && l.key === s.key && !erzwingen) return true;
    await neu();
    for (const d of s.weg) { if (!(await klick(d))) return false; await ruhe(); }
    const l2 = await L();
    fehlerJetzt = []; // Fehler beim Nachklicken wurden beim ersten Mal schon gemeldet
    frisch = l2.key === s.key;
    return frisch;
  };

  await neu();
  const l0 = await L();
  await pruefeZustand(l0.key, null);
  await neueSeite([], l0);
  let zeitUm = false;
  for (let i = 0; i < reihe.length && !zeitUm; i++) {
    const s = reihe[i];
    for (let j = 0; j < s.els.length; j++) {
      if (Date.now() - t0 > ZEIT) { zeitUm = true; break; }
      const d = s.els[j];
      if (d.extern) { s.erg.set(j, 'extern' + (d.href ? ' (' + d.href + ')' : '') + ', nicht geklickt'); continue; }
      const gk = d.global ? beschreib(d) : '';
      if (gk && globalGeklickt.has(gk)) { s.erg.set(j, 'gleicher Knopf schon geprüft auf „' + globalGeklickt.get(gk) + '“'); continue; }
      if (gk) globalGeklickt.set(gk, s.key);
      const da = await Promise.race([hin(s).catch(() => false), new Promise((r) => { const t = setTimeout(() => r(false), 40000); t.unref && t.unref(); })]);
      if (!da) { s.erg.set(j, 'Seite nicht wieder erreichbar'); if (!s.unerreichbar) { s.unerreichbar = true; hinweise.push({ seite: s.key, text: 'Seite über den gemerkten Klickweg nicht wieder erreichbar (Zustand hängt von früheren Eingaben ab), restliche Knöpfe übersprungen' }); } break; }
      if (process.env.FV_LOG) console.error('[klick] ' + s.key + ' › ' + beschreib(d));
      const schritt = async () => {
      const vor = await L();
      fehlerJetzt = [];
      // Knopf weg, weil ein früherer Klick die Seite verändert hat (z. B. „Schritt für Schritt“): Seite frisch aufbauen und noch einmal
      let geklickt = await klick(d);
      if (!geklickt && !frisch && await hin(s, true)) { fehlerJetzt = []; geklickt = await klick(d); }
      if (!geklickt) { s.erg.set(j, 'nicht mehr da (auch nach Neustart nicht gefunden)'); return; }
      frisch = false;
      await ruhe();
      const nach = await L().catch(() => vor);
      if (!(await pruefeZustand(s.key, d))) { s.erg.set(j, 'App verlassen'); await neu(); return; }
      if (nach.key === vor.key) { s.erg.set(j, 'bleibt auf der Seite'); return; }
      let ziel = nach.key;
      if (!seiten.has(nach.key)) {
        if (s.weg.length + 1 <= TIEFE && seiten.size < MAX_SEITEN) await neueSeite([...s.weg, d], nach);
        else ziel += ' (nicht weiter verfolgt: Tiefe/Seitenzahl)';
      }
      // Zurück: eine Ebene tiefer oder Blatt geöffnet → Android-Zurück-Taste (dieselbe Navigation wie Browser-Zurück und „← Zurück“) muss
      // das Blatt schließen bzw. genau eine Ebene hoch führen: zurück auf die Seite davor oder auf die Ebene darüber (Querverweis, z. B.
      // Mein Ordner → Einstellungen/Sicherheit führt zurück nach Einstellungen; so gewollt, src/navigation.js „eine Ebene hoch“)
      const tiefer = nach.tiefe > vor.tiefe, blattAuf = !!nach.blatt && nach.blatt !== vor.blatt;
      const zurueck = async () => { const da = await page.evaluate(() => { if (!window.__fvZurueck) return false; window.__fvZurueck(); return true; }); if (!da) await page.goBack({ timeout: 2000 }).catch(() => {}); await ruhe(300); };
      await zurueck();
      let zur = await L().catch(() => null);
      if (tiefer || blattAuf) {
        const passt = (z) => z && (z.key === vor.key || (blattAuf ? !z.blatt && z.pfad === vor.pfad : !z.blatt && z.tiefe === nach.tiefe - 1));
        if (!passt(zur)) { await ruhe(500); zur = await L().catch(() => null); }
        await pruefeZustand(s.key, d);
        if (!passt(zur)) melde('zurueck', s.key, d, (blattAuf ? 'Zurück schließt das Blatt „' + nach.blatt + '“ nicht' : 'Zurück von „' + nach.key + '“ (Ebene ' + nach.tiefe + ') führt nach „' + (zur ? zur.key + '“ (Ebene ' + zur.tiefe + ')' : '?“')) + ' statt nach „' + vor.key + '“');
        s.erg.set(j, '→ ' + ziel + ' · Zurück geprüft');
      } else { await pruefeZustand(s.key, d); s.erg.set(j, '→ ' + ziel); }
      };
      // Wächter: hängt die Seite (z. B. Endlosschleife nach einem Klick), ist das ein Befund; danach Neustart mit frischem Browser-Fenster
      const frist = new Promise((ok) => { const t = setTimeout(() => ok('haengt'), 25000); t.unref && t.unref(); });
      const r = await Promise.race([schritt().then(() => 'ok', (e) => 'fehler: ' + String(e && e.message || e).split('\n')[0]), frist]);
      if (r === 'haengt') { melde('haengt', s.key, d, 'App reagiert nach dem Klick 25 s nicht mehr'); s.erg.set(j, 'hängt'); ctx.close().catch(() => {}); ctx = null; await neu(); }
      else if (r !== 'ok') { s.erg.set(j, 'Werkzeugfehler (' + r.slice(8, 80) + ')'); hinweise.push({ seite: s.key, text: beschreib(d) + ': ' + r.slice(0, 120) }); await neu(); }
    }
  }
  await browser.close();

  // ---------- Bericht ----------
  const gesamt = reihe.reduce((n, s) => n + s.els.length, 0);
  const geklickt = reihe.reduce((n, s) => n + [...s.erg.values()].filter((v) => !/^extern|nicht wieder|nicht mehr|^gleicher Knopf/.test(v)).length, 0);
  const doppelt = reihe.reduce((n, s) => n + [...s.erg.values()].filter((v) => /^gleicher Knopf/.test(v)).length, 0);
  const extern = reihe.reduce((n, s) => n + [...s.erg.values()].filter((v) => /^extern/.test(v)).length, 0);
  const offen = gesamt - reihe.reduce((n, s) => n + s.erg.size, 0);
  const unerreichbar = reihe.reduce((n, s) => n + [...s.erg.values()].filter((v) => /nicht wieder|nicht mehr/.test(v)).length, 0);
  if (zeitUm) hinweise.push({ seite: '-', text: 'Zeitlimit (' + ZEIT / 1000 + ' s) erreicht: ' + offen + ' Knöpfe nicht geklickt' });
  [...new Set(netz)].forEach((u) => melde('netz', '-', null, 'Anfrage ins Netz abgefangen: ' + u));
  // gleiche Befunde zusammenfassen
  const gruppen = new Map();
  befunde.forEach((b) => { const k = b.art + '|' + b.text; const g = gruppen.get(k) || Object.assign({}, b, { n: 0, stellen: [] }); g.n++; if (g.stellen.length < 3) g.stellen.push(b.seite + (b.element ? ' › ' + b.element : '')); gruppen.set(k, g); });
  const liste = [...gruppen.values()];
  const ampel = liste.length ? 'rot' : (hinweise.length || offen > 0 ? 'gelb' : 'gruen');
  const ARTEN = { haengt: 'App hängt', fehler: 'Skript-/Konsolenfehler', sackgasse: 'Sackgasse', zurueck: 'Zurück falsch', ueberlauf: 'Seitliches Scrollen', kaputt: 'Kaputte Anzeige', netz: 'Netzanfrage', verlassen: 'App verlassen' };
  let md = `## 10 Klick-Vollabdeckung – ${NAME}\n\n`;
  md += `Datei: dist/${DATEI} · ${BREITE} px · Seiten: ${reihe.length} · Knöpfe/Links: ${gesamt} · geklickt: ${geklickt} · gleiche Knöpfe der Leiste/Kopfzeile (einmal geprüft): ${doppelt} · extern (nicht geklickt): ${extern} · nicht erreichbar: ${unerreichbar} · offen (Zeit): ${offen} · Klicks gesamt: ${klicks} · Neustarts: ${starts} · Dauer: ${Math.round((Date.now() - t0) / 1000)} s\n\n`;
  md += liste.length ? `**${liste.length} Befund(e)**\n\n| Art | Befund | Anzahl | Wo (Seite › Knopf) |\n|---|---|---|---|\n` + liste.slice(0, 150).map((b) => `| ${ARTEN[b.art] || b.art} | ${b.text.replace(/\|/g, '\\|')} | ${b.n} | ${b.stellen.join('<br>').replace(/\|/g, '\\|')} |`).join('\n') + '\n\n' : '**Kein Befund.**\n\n';
  if (hinweise.length) md += '### Hinweise\n\n' + hinweise.slice(0, 60).map((h) => `- ${h.seite}: ${h.text}`).join('\n') + '\n\n';
  md += '### Abdeckung je Seite\n\n| Seite | Klickweg | Knöpfe | geklickt |\n|---|---|---|---|\n';
  reihe.forEach((s) => { const g = [...s.erg.values()].filter((v) => !/^extern|nicht wieder|nicht mehr|^gleicher Knopf/.test(v)).length; md += `| ${s.key} | ${s.weg.map(beschreib).join(' › ').replace(/\|/g, '\\|').slice(0, 160) || '(Start)'} | ${s.els.length} | ${g} |\n`; });
  fs.mkdirSync(AUS, { recursive: true });
  const abdeckung = reihe.map((s) => ({ seite: s.key, weg: s.weg.map(beschreib), knoepfe: s.els.map((d, j) => ({ knopf: beschreib(d), ergebnis: s.erg.get(j) || 'offen' })) }));
  fs.writeFileSync(path.join(AUS, 'klick-' + KURZ + '.md'), md);
  // karte: Klickweg je Seite (Seitenkarte für test/pruefbibliothek/oberflaeche-seiten.js --karte-neu)
  const karte = reihe.filter((s) => !s.unerreichbar).map((s) => ({ seite: s.key, tiefe: s.tiefe, weg: s.weg.map((d) => ({ id: d.id, tag: d.tag, text: d.text, tk: d.tk, nr: d.nr })) }));
  fs.writeFileSync(path.join(AUS, 'klick-' + KURZ + '.json'), JSON.stringify({ ampel, app: NAME, befunde: liste, hinweise, abdeckung, karte }, null, 1));
  // vollständige Abdeckungsliste (jeder Knopf mit Ergebnis) als Text
  fs.writeFileSync(path.join(AUS, 'klick-' + KURZ + '-abdeckung.txt'), abdeckung.map((s) => '== ' + s.seite + (s.weg.length ? '  (Weg: ' + s.weg.join(' › ') + ')' : '') + '\n' + s.knoepfe.map((k) => '  ' + k.knopf + '  ->  ' + k.ergebnis).join('\n')).join('\n\n') + '\n');
  console.log(md.split('\n').slice(0, 70).join('\n'));
  process.exit(ampel === 'rot' ? 1 : ampel === 'gelb' ? 3 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
