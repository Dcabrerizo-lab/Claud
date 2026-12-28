// Bedient die fertige Datei wie ein Mensch (Liefer-Tor L3, David 27.12.2026): nur sichtbare Dinge, gefunden über die Beschriftung, nur echte Klicks und Tasten.
// Kein Zugriff auf den Speicher, keine Testmarken. page.evaluate liest nur, was auf dem Bildschirm steht (LIES), es bedient und ändert nie etwas.
/* global document, window, getComputedStyle, NodeFilter, innerWidth, innerHeight */
'use strict';
const fs = require('fs'), path = require('path');
const glatt = (t) => String(t == null ? '' : t).replace(/[\u00ad\u200b]/g, '').replace(/\s+/g, ' ').trim();
const KAPUTT = /\bundefined\b|\bNaN\b|\[object |\bnull\b|\{\{?\w+\}?\}|\bInvalid Date\b|\u0000|\uFFFD|\bkw\.\w|\baw\.\w/;
// Keine PIN der App (David 28.12.2026); erlaubt ist nur die PIN des Online-Ausweises. In der zuletzt gelieferten Datei (Reise update) gab es sie noch
const PIN = /(?<![\p{L}\p{N}])(?:PIN|ПИН|ПІН|پین|پِن)(?![\p{L}\p{N}])/u, AUSWEIS = /Ausweis|Online-Funktion|arbeitsagentur/;

// Was steht auf dem Bildschirm? Nur lesen
function LIES() {
  const g = (t) => String(t == null ? '' : t).replace(/[\u00ad\u200b]/g, '').replace(/\s+/g, ' ').trim();
  const sicht = (e) => { if (!e.getClientRects().length) return false; for (let d = e.closest('details:not([open])'); d; d = d.parentElement && d.parentElement.closest('details:not([open])')) { const k = d.querySelector(':scope > summary'); if (!k || !k.contains(e)) return false; } const s = getComputedStyle(e); if (s.visibility === 'hidden' || +s.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && !e.closest('[inert]'); };
  const name = (e) => { const l = e.getAttribute('aria-labelledby'), a = e.getAttribute('aria-label'); if (l) return g(l.split(/\s+/).map((i) => (document.getElementById(i) || {}).textContent || '').join(' ')); if (a) return g(a); if (e.labels && e.labels.length) { const k = e.labels[0].cloneNode(true); k.querySelectorAll('select,option,input,textarea').forEach((x) => x.remove()); return g(k.textContent); } return g(e.innerText || e.placeholder || e.title); };
  // Ist ein Fenster offen (Dialog), zählt für den Menschen nur dieses
  const dialog = [...document.querySelectorAll('dialog[open],[role=dialog][aria-modal=true]')].filter(sicht).pop(), wurzel = dialog || document.body, alle = (q) => [...wurzel.querySelectorAll(q)].filter(sicht);
  const gruppe = (e) => { const f = e.closest('fieldset,[role=group],[role=radiogroup]'); if (!f) return ''; const l = f.querySelector('legend'); return l ? g(l.textContent) : f.getAttribute('aria-label') || (f.getAttribute('aria-labelledby') ? g(f.getAttribute('aria-labelledby').split(/\s+/).map((i) => (document.getElementById(i) || {}).textContent || '').join(' ')) : ''); };
  // Überschrift, unter der etwas steht
  const koepfe = alle('h1,h2,h3,h4,legend'), kopf = (e) => { let k = ''; for (const h of koepfe) { if (h.compareDocumentPosition(e) & 4) k = g(h.textContent); else break; } return k; };
  // Wem gehört die Gruppe? Letzte Überschrift vor der ganzen Gruppe (Familienstand von Sina, Familienstand von Paul)
  const ueber = (e) => { const f = e.closest('fieldset,[role=group],[role=radiogroup]'); return f ? kopf(f) : ''; };
  const felder = alle('input:not([type=hidden]):not([type=file]),select,textarea').map((e) => ({ art: e.tagName === 'INPUT' ? e.type || 'text' : e.tagName.toLowerCase(), name: name(e), gruppe: gruppe(e), kopf: kopf(e), ueber: ueber(e), wert: e.type === 'checkbox' || e.type === 'radio' ? e.checked : e.tagName === 'SELECT' ? g((e.selectedOptions[0] || {}).textContent) : e.value, wahl: e.tagName === 'SELECT' ? [...e.options].map((o) => g(o.textContent)) : undefined, gesperrt: e.disabled || e.readOnly, ungueltig: e.getAttribute('aria-invalid') === 'true' }));
  const knoepfe = alle('button,a[href],summary,[role=button],[role=tab],[role=menuitem],[role=radio],[role=checkbox]').map((e) => ({ name: name(e), text: g(e.innerText), href: e.tagName === 'A' ? e.href : undefined, art: e.tagName.toLowerCase(), gruppe: gruppe(e), kopf: kopf(e), ueber: ueber(e), an: e.getAttribute('aria-pressed') || e.getAttribute('aria-checked') || e.getAttribute('aria-expanded') || (e.tagName === 'SUMMARY' ? String(e.parentElement.open) : ''), gesperrt: !!e.disabled || e.getAttribute('aria-disabled') === 'true' }));
  const nurVorleser = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.clip !== 'auto' || c.clipPath !== 'none') return true; } return false; };
  // Abgeschnitten: Text breiter als sein Kasten, der ihn versteckt; Dinge außerhalb des Fensters
  const eng = []; const w = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT); let t; while ((t = w.nextNode()) && eng.length < 8) { const e = t.parentElement; if (!g(t.data) || !e || !sicht(e) || e.closest('svg,script,style')) continue; const s = getComputedStyle(e); if (nurVorleser(e)) continue; if (s.overflowX !== 'visible' && e.scrollWidth > e.clientWidth + 2 && s.overflowX === 'hidden' && s.whiteSpace === 'nowrap') eng.push('abgeschnitten: ' + g(t.data).slice(0, 60)); const r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect(); if (b.width > 1 && (b.right > window.innerWidth + 2 || b.left < -2) && !e.closest('[class*=scroll],table,pre') && getComputedStyle(document.documentElement).direction === 'ltr') eng.push('ragt aus dem Fenster: ' + g(t.data).slice(0, 60)); }
  return { fenster: !!dialog, titel: koepfe.map((e) => g(e.textContent)).filter(Boolean), text: g(wurzel.innerText), zeilen: wurzel.innerText.split('\n').map(g).filter(Boolean), felder, knoepfe, eng, quer: document.documentElement.scrollWidth > window.innerWidth + 1, sprache: document.documentElement.lang, richtung: document.documentElement.dir };
}

// b: Browser-Typ aus Playwright, o: { datei, profil, breite, hoehe, zoom, bilder, bericht, exe }
class Mensch {
  constructor(typ, o) { this.typ = typ; this.o = Object.assign({ breite: 390, hoehe: 844, zoom: 1 }, o); this.funde = []; this.schritte = []; this.dateien = []; this.getippt = []; this.geklickt = []; this.eingaben = []; this.gefragt = new Set(); /* alle Fragen dieser Reise */ this.nr = 0; this.reise = o.reise || ''; }
  async oeffnen(datei) {
    if (datei) { this.o.datei = datei; this.o.alt = false; } const { breite, hoehe, zoom } = this.o, v = { width: Math.round(breite / zoom), height: Math.round(hoehe / zoom) }; // Vergrößerung im Browser: weniger Platz, größere Punkte
    this.ctx = await this.typ.launchPersistentContext(this.o.profil, { executablePath: this.o.exe || undefined, viewport: v, deviceScaleFactor: zoom, locale: 'de-DE', timezoneId: 'Europe/Berlin', acceptDownloads: true, hasTouch: breite < 600 && this.typ.name() !== 'firefox' });
    if (this.o.netz) await this.o.netz(this.ctx);
    this.p = this.ctx.pages()[0] || await this.ctx.newPage(); this.p.setDefaultTimeout(6000); if (this.o.uhr) await this.ctx.clock.install({ time: new Date(this.o.uhr) });
    // Safari-Technik und Datei vom Gerät: pdf.js darf seinen Helfer nicht aus der Datei laden und rechnet ohne ihn weiter. Über http kommt die Meldung nicht (Lauf 52223310325, webkit-web); ob die Formulare stimmen, prüft das Zurücklesen
    this.p.on('pageerror', (e) => this.fund(!this.o.web && /^Cross-origin script load denied/.test(e.message) && this.typ.name() === 'webkit' ? 'klein' : 'ernst', 'Skriptfehler: ' + e.message)); this.p.on('dialog', (d) => { this.fund('ernst', 'Fenster des Browsers: ' + d.message()); d.dismiss().catch(() => {}); });
    this.p.on('download', (d) => { const z = path.join(this.o.ablage, this.dateien.length + '-' + d.suggestedFilename()); this.dateien.push({ name: d.suggestedFilename(), pfad: z, fertig: d.saveAs(z).then(() => true, () => false) }); });
    await this.p.goto(this.o.web || 'file://' + path.resolve(this.o.datei)); if (!await this.startbildWeg()) this.fund('ernst', 'Das Startbild geht nicht weg'); await this.ruhe(); await this.pruefe('Datei geöffnet'); return this;
  }
  // Ein Mensch tippt erst, wenn das Startbild (deckt das ganze Fenster zu) weg ist
  async startbildWeg() { for (let i = 0; i < 60; i++) { const da = await this.p.evaluate(() => [...document.querySelectorAll('body *')].some((e) => { const c = getComputedStyle(e); if (c.position !== 'fixed' || c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.02 || e.querySelector('button,a[href],input')) return false; const r = e.getBoundingClientRect(); return r.width >= innerWidth * 0.98 && r.height >= innerHeight * 0.98; })); if (!da) return true; await this.p.waitForTimeout(150); } return false; }
  async schliessen() { await this.p.waitForTimeout(300); await this.ctx.close(); }
  // Fenster zu, Datei neu öffnen: derselbe Browser, derselbe Speicher
  async neuOeffnen(datei) { await this.schliessen(); this.schritte.push('Fenster geschlossen, ' + (datei ? 'andere Datei' : 'dieselbe Datei') + ' neu geöffnet'); return this.oeffnen(datei); }
  // Ganz neuer Mensch, leerer Browser
  async frisch() { await this.schliessen(); fs.rmSync(this.o.profil, { recursive: true, force: true }); this.schritte.push('Neuer Browser ohne Angaben'); return this.oeffnen(); }
  fund(art, text) { const f = { art, text: glatt(text).slice(0, 600), reise: this.reise, nach: this.schritte.slice(-4), bild: this.letztesBild }; if (!this.funde.some((x) => x.text === f.text)) { this.funde.push(f); console.log('   ' + (art === 'ernst' ? 'ERNST' : art === 'klein' ? 'klein' : 'UNKLAR') + ': ' + f.text); } }
  async ruhe() { let alt = ''; for (let i = 0; i < 24; i++) { await this.p.waitForTimeout(90); const n = await this.p.evaluate(() => document.body.innerText.length + '|' + window.scrollY + '|' + document.querySelectorAll('button').length); if (n === alt && i > 1) return; alt = n; } }
  async lies() { return this.p.evaluate(LIES); }
  async bild(name) { if (!this.o.bilder) return; this.nr++; const d = String(this.nr).padStart(3, '0') + '-' + glatt(name).replace(/[^A-Za-z0-9ÄÖÜäöüß]+/g, '-').slice(0, 50) + '.png'; this.letztesBild = d; await this.p.screenshot({ path: path.join(this.o.bilder, d) }).catch(() => {}); }
  // Nach jedem Schritt: kein kaputter Text, nichts abgeschnitten
  async pruefe(schritt) {
    this.schritte.push(schritt); if (this.o.laut) console.log('   · ' + schritt); await this.bild(schritt); const s = await this.lies(); this.s = s; const k = s.zeilen.find((z) => KAPUTT.test(z)); if (k) this.fund('ernst', 'kaputter Text: ' + k.slice(0, 160)); if (s.text.length < 20) this.fund('ernst', 'leerer Bildschirm');
    const pin = !this.o.alt && s.zeilen.concat(s.knoepfe.map((b) => b.name), s.felder.map((f) => f.name)).find((z) => PIN.test(z) && !AUSWEIS.test(z)); if (pin) this.fund('ernst', 'Hier ist noch von einer PIN die Rede: ' + pin.slice(0, 160));
    if (s.quer) this.fund('klein', 'Seite lässt sich seitlich schieben (' + s.titel.slice(0, 2).join(' / ') + ')'); s.eng.forEach((x) => this.fund('klein', x)); (this.o.immer || []).forEach((f) => f(this, s)); return s;
  }
  passt(k, was) { return was instanceof RegExp ? was.test(k.name) || was.test(k.text) : k.name === was || k.text === was; }
  // Klick auf etwas mit dieser Beschriftung. o: { kopf, gruppe: Muster, nr }
  async klick(was, o = {}) {
    const s = await this.lies(), da = s.knoepfe.map((k, i) => [k, i]).filter(([k]) => this.passt(k, was) && (!o.kopf || o.kopf.test(k.kopf)) && (!o.gruppe || o.gruppe.test(k.gruppe)) && (o.ueber === undefined || o.ueber === k.ueber)), kasten = s.felder.map((k, i) => [k, i]).filter(([k]) => /^(radio|checkbox)$/.test(k.art) && this.passt(Object.assign({ text: k.name }, k), was) && (!o.gruppe || o.gruppe.test(k.gruppe)) && (o.ueber === undefined || o.ueber === k.ueber) && (!o.kopf || o.kopf.test(k.kopf)));
    const t = da.length ? da[o.nr || 0] : null; if (!t && !kasten.length) { if (o.wennDa) return false; this.fund(o.art || 'ernst', 'Knopf „' + was + '“ gibt es hier nicht (' + s.titel.slice(0, 3).join(' / ') + '). Zu sehen: ' + s.knoepfe.map((k) => k.name).slice(0, 14).join(' | ')); throw new Error('Weg endet'); }
    const wurzel = s.fenster ? this.p.locator('dialog[open],[role=dialog][aria-modal=true]').filter({ visible: true }).last() : this.p.locator('body'), ziel = t ? wurzel.locator('button,a[href],summary,[role=button],[role=tab],[role=menuitem],[role=radio],[role=checkbox]') : wurzel.locator('input:not([type=hidden]):not([type=file]),select,textarea');
    const l = await this.sichtbar(ziel, t ? t[1] : kasten[o.nr || 0][1]); const n = t ? t[0].name : kasten[0][0].name; if (t && t[0].gesperrt) { this.fund('ernst', 'Knopf „' + n + '“ ist gesperrt'); throw new Error('Weg endet'); }
    try { await this.druecke(l, !t); } catch (e) { this.fund('ernst', 'Knopf „' + n + '“ lässt sich nicht anklicken (verdeckt oder nicht erreichbar): ' + (/<[^>]+>[^\n]* intercepts/.exec(e.message) || [''])[0]); throw new Error('Weg endet'); }
    this.geklickt.push(n); { const e = t ? t[0] : kasten[o.nr || 0][0]; if (e.gruppe) this.eingaben.push({ seite: s.titel.slice(0, 2).join(' / '), wer: e.ueber === e.gruppe ? '' : e.ueber, frage: e.gruppe, antwort: n + (e.an === 'true' || e.wert === true ? ' (wieder abgewählt)' : '') }); } await this.ruhe(); await this.pruefe('Klick „' + n.slice(0, 60) + '“'); return true;
  }
  async druecke(l, kasten) { if (kasten) { const id = await l.getAttribute('id'), lab = id ? this.p.locator('label[for="' + id + '"]').filter({ visible: true }).first() : null; if (lab && await lab.count()) return lab.click(); try { await l.click({ timeout: 1500 }); return; } catch (e) { return l.locator('xpath=ancestor::label[1]').click(); } } return l.click(); }
  // Das n-te Sichtbare, gleiche Regel wie LIES
  async sichtbar(l, n) { const i = await l.evaluateAll((alle, nr) => { const g = (e) => { if (!e.getClientRects().length) return false; for (let d = e.closest('details:not([open])'); d; d = d.parentElement && d.parentElement.closest('details:not([open])')) { const k = d.querySelector(':scope > summary'); if (!k || !k.contains(e)) return false; } const s = getComputedStyle(e); if (s.visibility === 'hidden' || +s.opacity === 0) return false; const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && !e.closest('[inert]'); }; let z = -1; for (let k = 0; k < alle.length; k++) if (g(alle[k]) && ++z === nr) return k; return -1; }, n); return l.nth(i); }
  // „Weiter“ bestätigt alles, was auf der Seite steht: Vorgewähltes, Vorausgefülltes und jedes nicht Angetippte. Mitschreiben, damit die Zweitprüfung Gesagtes, Bestätigtes und Geratenes unterscheiden kann (28.12.2026, K1)
  bestaetigt(s) {
    const seite = s.titel.slice(0, 2).join(' / '), selbst = (frage, antwort) => this.eingaben.some((e) => e.seite === seite && e.frage === frage && (antwort === undefined || e.antwort === antwort || e.antwort.startsWith(antwort))), gr = new Map();
    s.knoepfe.filter((k) => k.art === 'button' && /^(true|false)$/.test(k.an) && !/^Menü/.test(k.name)).concat(s.felder.filter((f) => /^(radio|checkbox)$/.test(f.art)).map((f) => Object.assign({ an: String(f.wert) }, f))).forEach((k) => { const n = (k.gruppe || k.kopf) + '\n' + (k.gruppe ? (k.ueber === k.gruppe ? '' : k.ueber) : ''); gr.set(n, (gr.get(n) || []).concat(k)); });
    for (const [n, l] of gr) { const [frage, wer] = n.split('\n'), an = l.filter((k) => k.an === 'true').map((k) => k.name), nicht = l.filter((k) => k.an !== 'true').map((k) => k.name), vor = an.filter((x) => !selbst(frage, x)), t = [vor.length ? 'war schon gewählt: ' + vor.join(' · ') : '', nicht.length && (l.length > 2 || !an.length) && (!an.length || an.length > 1 || l.length > 2) ? 'nicht angetippt: ' + nicht.join(' · ') : ''].filter(Boolean); if (t.length) this.eingaben.push({ seite, wer, frage, antwort: t.join('; '), bestaetigt: true }); }
    s.felder.filter((f) => !/^(radio|checkbox)$/.test(f.art)).forEach((f) => { const frage = (f.gruppe && f.gruppe !== f.kopf ? f.gruppe + ': ' : '') + f.name; if (!this.eingaben.some((e) => e.seite === seite && e.frage === frage && e.wer === f.kopf)) this.eingaben.push({ seite, wer: f.kopf, frage, antwort: f.wert ? 'stand schon da: ' + f.wert : 'leer gelassen', bestaetigt: true }); });
  }
  nrVon(s, t) { return s.felder.filter((f, i) => i <= t[1] && f.name === t[0].name && f.kopf === t[0].kopf).length; }
  feldNr(s, was, o = {}) { const l = s.felder.map((f, i) => [f, i]).filter(([f]) => !/^(radio|checkbox)$/.test(f.art) && (was instanceof RegExp ? was.test(f.name) || was.test(f.gruppe + ' ' + f.name) : f.name === was) && (!o.kopf || o.kopf.test(f.kopf)) && (!o.gruppe || o.gruppe.test(f.gruppe))); return l[o.nr || 0]; }
  // In ein Feld tippen wie ein Mensch: hineinklicken, Altes markieren, tippen, mit Tab weiter
  async tippe(was, wert, o = {}) {
    const s = await this.lies(), t = this.feldNr(s, was, o); if (!t) { if (o.wennDa) return false; this.fund('ernst', 'Feld „' + was + '“ gibt es hier nicht (' + s.titel.slice(0, 3).join(' / ') + ')'); throw new Error('Weg endet'); }
    const wurzel = s.fenster ? this.p.locator('dialog[open],[role=dialog][aria-modal=true]').filter({ visible: true }).last() : this.p.locator('body'), l = await this.sichtbar(wurzel.locator('input:not([type=hidden]):not([type=file]),select,textarea'), t[1]);
    if (t[0].art === 'select') { const w = t[0].wahl.find((x) => (wert instanceof RegExp ? wert.test(x) : x === wert)); if (!w) { this.fund('ernst', 'Auswahl „' + t[0].name + '“ kennt „' + wert + '“ nicht: ' + t[0].wahl.slice(0, 12).join(' | ')); return false; } await l.selectOption({ label: await l.evaluate((e, x) => [...e.options].find((q) => q.textContent.replace(/[\u00ad]/g, '').replace(/\s+/g, ' ').trim() === x).label, w) }); wert = w; }
    else { await l.click(); await this.p.keyboard.press('ControlOrMeta+A'); await this.p.keyboard.press('Delete'); await this.p.keyboard.type(String(wert), { delay: 4 }); await this.p.keyboard.press('Tab'); }
    await this.p.waitForTimeout(60); this.eingaben.push({ seite: s.titel.slice(0, 2).join(' / '), wer: t[0].kopf, nr: s.felder.filter((f) => f.name === t[0].name && f.kopf === t[0].kopf).length > 1 ? this.nrVon(s, t) : undefined, frage: (t[0].gruppe && t[0].gruppe !== t[0].kopf ? t[0].gruppe + ': ' : '') + t[0].name, antwort: String(wert) }); this.getippt.push({ frage: t[0].gruppe || t[0].kopf, feld: t[0].name, wert: String(wert), seite: s.titel.slice(0, 2).join(' / ') }); await this.ruhe();
    const nach = this.feldNr(await this.lies(), was, o); if (nach && !gleichWert(nach[0].wert, wert)) this.fund('ernst', 'Feld „' + t[0].name + '“: getippt „' + wert + '“, da steht „' + nach[0].wert + '“'); await this.pruefe('„' + t[0].name.slice(0, 40) + '“ = ' + wert); return true;
  }
  // Auf „Dateien auswählen“ klicken und im Fenster des Betriebssystems diese Dateien nehmen
  async dateienWaehlen(knopf, pfade) { const warte = this.p.waitForEvent('filechooser', { timeout: 8000 }); warte.catch(() => {}); await this.klick(knopf); let f; try { f = await warte; } catch (e) { this.fund('ernst', 'Knopf „' + knopf + '“ öffnet keine Dateiauswahl'); throw new Error('Weg endet'); } await f.setFiles(pfade); this.schritte.push(pfade.length + ' Dateien ausgewählt'); }
  // Warten, bis etwas auf dem Bildschirm steht
  async bis(fn, ms = 30000) { const e = Date.now() + ms; for (;;) { const s = this.s = await this.lies(); if (fn(s)) return s; if (Date.now() > e) return null; await this.p.waitForTimeout(250); } }
  sieht(m) { return m instanceof RegExp ? m.test(this.s.text) : this.s.text.includes(m); }
  soll(ok, text, art) { if (!ok) this.fund(art || 'ernst', text); return ok; }
}
// 1200 = 1.200 = 1.200,00; 4.5.1990 = 04.05.1990
function gleichWert(a, b) { const n = (x) => glatt(x).replace(/\s/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(/,00?$/, '').replace(/\b0(?=\d)/g, '').toLowerCase(); return n(a) === n(b); }
module.exports = { Mensch, glatt, gleichWert, LIES };
if (require.main === module) { console.log('Teil von tools/liefer-test.js'); process.exit(fs.existsSync(__filename) ? 0 : 1); }
