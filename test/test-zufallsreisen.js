// Zufallsreisen mit Prüfregeln (Qualitätstor Punkt 9, Auftrag David 13.12.2026): Ein Programm bedient die fertige Web-Version (dist) in
// JSDOM in zufälliger, aber reproduzierbarer Reihenfolge – Knöpfe, Kacheln, Felder, Auswahlen, Sprache mitten im Ablauf (auch Arabisch),
// Zurück, untere Leiste, Vorgang anlegen/wechseln/kopieren/löschen (mit Rückgängig), Beratungsmodus, App-PIN (an, sperren, entsperren,
// aus), Einfache Sprache, große Schrift, Neustart der App – in allen drei Fassungen (Voll, Start, Pflege & Rente).
// Nach JEDEM Schritt gelten die Prüfregeln:
//   R1 keine Skriptfehler
//   R2 keine Daten verloren: jeder Vorgang behält seine Miete (Merkwert), außer der Nutzer ändert sie selbst oder löscht den Vorgang
//   R3 nichts aus einem anderen Vorgang sichtbar (kein Feld trägt den Merkwert eines anderen Vorgangs, ein neuer Vorgang ist leer)
//   R4 keine fremdsprachigen Reste: kein Textschlüssel („kw.code“), kein {platzhalter}/NaN/undefined, in einer anderen Sprache als
//      Deutsch kein ganzer deutscher Text, wo es eine Übersetzung gibt (Amtsbegriffe stehen nur als Teil eines Satzes, nie als
//      ganzer Text, und bleiben so erlaubt; Stellen mit lang="de", z. B. Briefe an Ämter, sind ausgenommen); Arabisch: dir=rtl
//   R5 überall ein Weg zurück: untere Leiste bedienbar, oder ein offenes Blatt hat einen Knopf, oder Sperrbildschirm mit PIN-Feld
//   R6 keine leere Seite: genau eine Ansicht sichtbar und mit Inhalt
// Der Startwert steht in der Ausgabe; ein Fund lässt sich nachstellen mit: node test/test-zufallsreisen.js <fassung> <startwert> [schritte]
// Umfang: ZUFALLSREISEN_SEEDS (Standard 3 je Fassung), ZUFALLSREISEN_SCHRITTE (Standard 200); sonntags mehr (schwer.yml).
'use strict';
const { JSDOM, VirtualConsole } = require('jsdom');
const fs = require('fs');
const path = require('path');
const { webcrypto } = require('crypto');
const { zufall } = require('./zufall.js');

const DIST = path.join(__dirname, '..', 'dist');
const FASSUNGEN = {
  voll: { html: 'sozialleistungslotse.html', i18n: 'i18n.js', beratung: true },
  start: { html: 'solo-start.html', i18n: 'i18n-start.js', beratung: true },
  pflege: { html: 'solo-pflege.html', i18n: 'i18n-pflege.js', beratung: false } // Beratungsmodus gibt es in Pflege & Rente bewusst nicht
};
const arg = process.argv.slice(2);
const NUR = arg[0] && FASSUNGEN[arg[0]] ? [arg[0]] : Object.keys(FASSUNGEN);
const SEEDS = arg[1] ? [Number(arg[1])] : Array.from({ length: Number(process.env.ZUFALLSREISEN_SEEDS) || 3 }, (_, i) => (Number(process.env.ZUFALLSREISEN_SEED) || 20261213) + i * 7919);
const SCHRITTE = Number(arg[2]) || Number(process.env.ZUFALLSREISEN_SCHRITTE) || 200;
const PIN = '482910';
const WERTE = ['0', '1', '450', '603', '1200', '1.234,56', '99999', '', 'abc', '-50', '12.5.2026', '780 €', '3500', '600,5', '12345'];
// Nicht zufällig anklicken: Druck, Teilen, Kopieren, Mail, Dateiwahl, Scan, Links nach draußen. Vorgänge, PIN, Löschen, Weitergabe-Import,
// Sprache, Beratungsmodus, Einfache Sprache und große Schrift bedient die Reise gezielt (eigene Schritte mit strenger Prüfung).
const VERBOTEN = [
  'a[target="_blank"]', 'a[href^="mailto:"]', 'a[href]:not([href^="#"])', 'input[type=file]', '[id$="-copy"]', '[id*="Print"]', '[id*="Druck"]', '[id*="druck"]', '[id*="Share"]', '[id*="Teilen"]',
  '[id*="Mail"]', '#es-teilen', '#mappeCopy', '#sc-take', '#sc-file', '#sc-claude', '#sc-local', '#undoBtn', '[id^="loesch"]', '#loeschListe *', '#lang', '#langTop',
  '#beratungBtn', '#einfacheSpracheBtn', '#bigBtn', '[id^="vg"]', '#setHaushalte *', '#vgSperre *', '[id^="kw"]', '.vg-weg', '.loesch-ja', '#miete', '#appnav *'
].join(', ');
// Platzhalter/kaputte Anzeige wie test/e2e-zufall.js
const KAPUTT = /\bNaN\b|\bundefined\b|\bInfinity\b|\[object Object\]|\{[a-zA-Z]\w*\}/;

function lade(f) {
  const I18N = require(path.join(DIST, FASSUNGEN[f].i18n));
  const keys = new Set(Object.keys(I18N.de).filter((k) => /^[a-zA-Z][\w-]*(\.[\w-]+)+$/.test(k) && !/^(meta|n)\./.test(k)));
  return { html: fs.readFileSync(path.join(DIST, FASSUNGEN[f].html), 'utf8'), I18N, keys };
}

function seite(html, mem) {
  const errors = [];
  // JSDOM-Hinweise („Not implemented: navigation“) nicht ausgeben; Skriptfehler fängt der error-Listener unten
  const vc = new VirtualConsole();
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start', virtualConsole: vc,
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      w.confirm = () => true; w.alert = () => {}; w.print = () => {};
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      w.navigator.share = () => Promise.resolve(); w.navigator.canShare = () => false;
      Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: () => Promise.resolve() }, configurable: true });
      w.CompressionStream = globalThis.CompressionStream; w.DecompressionStream = globalThis.DecompressionStream;
      w.TextEncoder = globalThis.TextEncoder; w.TextDecoder = globalThis.TextDecoder;
      w.addEventListener('error', (e) => errors.push(String((e.error && e.error.stack ? e.error.stack.split('\n').slice(0, 2).join(' ') : '') || e.message)));
      w.addEventListener('unhandledrejection', (e) => errors.push('unhandledrejection: ' + String(e.reason && e.reason.message || e.reason)));
    }
  });
  return { dom, w: dom.window, d: dom.window.document, errors };
}

const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const bis = async (fn, ms) => { const ende = Date.now() + (ms || 8000); while (Date.now() < ende) { try { if (fn()) return true; } catch (e) { /* weiter */ } await warte(30); } return false; };
const versteckt = (el) => !!el.closest('[hidden], [inert]');

async function reise(f, seed, L) {
  const rnd = zufall(seed), pick = (a) => a[Math.floor(rnd() * a.length)];
  const mem = { 'lotse.ack': '1', 'lotse-lang': 'de' };
  let S = seite(L.html, mem);
  await warte(60);
  const funde = [], log = [];
  const gesehen = new Set(); // derselbe Fund nur einmal je Reise (bleibt er stehen, meldet ihn jeder Schritt)
  const fund = (regel, text) => { if (gesehen.has(regel + text)) return; gesehen.add(regel + text); if (funde.length < 8) funde.push(regel + ': ' + text + ' | Schritt ' + log.length + ', zuletzt: ' + log.slice(-6).join(' > ')); };
  const $ = (id) => S.d.getElementById(id);
  const klick = (el) => el.dispatchEvent(new S.w.MouseEvent('click', { bubbles: true, cancelable: true }));
  const submit = (form) => form.dispatchEvent(new S.w.Event('submit', { bubbles: true, cancelable: true }));
  const sichtbar = (el) => {
    if (!el || versteckt(el)) return false;
    for (let x = el; x && x.nodeType === 1; x = x.parentElement) if (S.w.getComputedStyle(x).display === 'none') return false;
    return true;
  };
  const leerMiete = () => { const m = S.w.__solo.state().miete; return m == null ? '' : String(m); };
  const LEER = leerMiete();
  // ----- Modell: erwartete Miete je Vorgang (Kennung aus dem Speicher; mit App-PIN ändert die Reise keine Vorgänge) -----
  const erwartet = {};
  let pinAn = false, merk = 1300, stash = null;
  const ablage = () => { try { const m = JSON.parse(mem['lotse.vorgaenge'] || 'null'); return m && m.klar ? m.klar : null; } catch (e) { return null; } };
  const mieteAus = (daten) => { try { const st = daten && daten['lotse.state'] ? JSON.parse(daten['lotse.state']) : null; return st && st.s && st.s.miete != null ? String(st.s.miete) : LEER; } catch (e) { return '?'; } };
  let aktivId = null;
  const ids = () => { const a = ablage(); return a ? a.liste.map((v) => v.id) : []; };
  const speichern = async () => { S.w.__solo.speichern(); await warte(15); };
  await speichern();
  { const a = ablage(); aktivId = a ? a.aktiv : 'eins'; erwartet[aktivId] = LEER; }

  function pruefen(art, quelle) {
    const d = S.d;
    // R1
    if (S.errors.length) { fund('R1 Skriptfehler', S.errors.splice(0).slice(0, 2).join(' | ')); }
    const sperre = $('vgSperre'), gesperrt = !!(sperre && !sperre.hidden);
    // R5 Weg zurück
    if (gesperrt) { if (!$('vgPinEin')) fund('R5 Sackgasse', 'Sperrbildschirm ohne PIN-Feld'); } else {
      const nav = $('appnav');
      const navOk = nav && !versteckt(nav) && [...nav.querySelectorAll('button, a')].some((b) => !b.disabled && !versteckt(b));
      const blatt = [...d.querySelectorAll('[role=dialog]:not([hidden]), dialog[open]')].filter((x) => !versteckt(x));
      const blattOk = blatt.every((x) => [...x.querySelectorAll('button, a')].some((b) => !b.disabled && !versteckt(b)));
      if (!navOk && !(blatt.length && blattOk)) fund('R5 Sackgasse', 'keine bedienbare Leiste und kein Blatt mit Knopf');
      else if (blatt.length && !blattOk) fund('R5 Sackgasse', 'offenes Blatt ohne Knopf: ' + blatt.map((x) => x.id).join(','));
      // R6 leere Seite
      const ansichten = [...d.querySelectorAll('main [id^="v-"], #app [id^="v-"]')].filter((v) => /^v-[a-z]+$/.test(v.id) && !versteckt(v));
      const einfach = $('einfach'), esOffen = einfach && !versteckt(einfach);
      if (!ansichten.length && !esOffen) fund('R6 leere Seite', 'keine Ansicht sichtbar');
      else if (ansichten.length > 1) fund('R6 doppelte Ansicht', ansichten.map((v) => v.id).join(','));
      else if (ansichten.length && sichtbarerText(ansichten[0]).replace(/\s+/g, '').length < 20) fund('R6 leere Seite', ansichten[0].id + ' ohne Inhalt');
    }
    // R4 Sprache und kaputte Anzeige
    const lang = d.documentElement.lang || 'de';
    if (lang === 'ar' && d.documentElement.dir !== 'rtl') fund('R4 Arabisch', 'Seite nicht von rechts nach links');
    const knoten = textKnoten(gesperrt ? sperre : d.body);
    for (const n of knoten) {
      const t = n.nodeValue.trim();
      if (!t) continue;
      const k = KAPUTT.exec(t);
      if (k && sichtbar(n.parentElement)) { fund('R4 kaputte Anzeige', '„' + k[0] + '“ in „' + t.slice(0, 80) + '“'); break; }
      const sch = (t.match(/[a-zA-Z][\w-]*(?:\.[\w-]+)+/g) || []).find((x) => L.keys.has(x));
      if (sch && sichtbar(n.parentElement)) { fund('R4 Textschlüssel sichtbar', sch + ' in „' + t.slice(0, 80) + '“ (' + lang + ')'); break; }
    }
    if (lang !== 'de' && L.I18N[lang]) {
      const DEW = deWerte(L, lang);
      for (const n of knoten) {
        const t = n.nodeValue.replace(/\s+/g, ' ').trim();
        if (t.length < 15 || !DEW.has(t)) continue;
        const el = n.parentElement, l2 = el.closest('[lang]');
        if (l2 && l2.getAttribute('lang') === 'de') continue; // bewusst deutsch (Brief ans Amt, Amtsbegriffe-Liste)
        if (!sichtbar(el)) continue;
        fund('R4 deutscher Rest', '„' + t.slice(0, 80) + '“ (Schlüssel ' + DEW.get(t) + ') in Sprache ' + lang + ' bei #' + ((el.closest('[id]') || {}).id || '?')); break;
      }
    }
    // R2/R3 Daten
    if (gesperrt) return;
    const a = !pinAn ? ablage() : null;
    if (a) {
      if (a.aktiv !== aktivId && !['vg', 'neuladen'].includes(art)) fund('R2 Vorgang gewechselt', 'ohne Wechsel durch den Nutzer (' + quelle + ')');
      aktivId = a.aktiv;
      // neue Vorgänge: leer (außer Kopie, die setzt die Reise selbst), verschwundene: nur nach bewusstem Löschen
      for (const v of a.liste) if (!(v.id in erwartet)) erwartet[v.id] = LEER;
      for (const id of Object.keys(erwartet)) if (!a.liste.some((v) => v.id === id)) { if (art !== 'vg') fund('R2 Vorgang verschwunden', id + ' ohne Löschen (' + quelle + ')'); delete erwartet[id]; }
      for (const v of a.liste) if (v.id !== a.aktiv && v.daten && !v.sperre) {
        const m = mieteAus(v.daten);
        if (m !== erwartet[v.id]) fund('R2 Daten verloren', 'Vorgang im Hintergrund: Miete ' + m + ' statt ' + erwartet[v.id]);
      }
    }
    const jetzt = leerMiete();
    if (art === 'bearbeiten') erwartet[aktivId] = jetzt; // der Nutzer hat selbst etwas geändert
    else if (jetzt !== erwartet[aktivId]) { fund('R2 Daten verloren/vermischt', 'geöffneter Vorgang: Miete ' + jetzt + ' statt ' + erwartet[aktivId] + ' (' + quelle + ')'); erwartet[aktivId] = jetzt; }
    // R3: kein Feld trägt den Merkwert eines anderen Vorgangs
    const fremd = new Set(Object.entries(erwartet).filter(([id, m]) => id !== aktivId && +m >= 1300 && m !== erwartet[aktivId]).map(([, m]) => m));
    if (fremd.size) for (const i of d.querySelectorAll('input')) if (fremd.has(i.value)) { fund('R3 fremde Daten sichtbar', 'Feld ' + (i.id || i.name) + '=' + i.value); break; }
  }

  function sichtbarerText(el) { return textKnoten(el).map((n) => n.nodeValue).join(' '); }
  function textKnoten(wurzel) {
    const out = [], NF = S.w.NodeFilter;
    const tw = S.d.createTreeWalker(wurzel, NF.SHOW_ELEMENT | NF.SHOW_TEXT, { acceptNode: (n) => {
      if (n.nodeType === 1) return (n.hidden || n.inert || /^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT|svg)$/.test(n.tagName) || n.getAttribute('aria-hidden') === 'true' && n.id === 'app') ? NF.FILTER_REJECT : NF.FILTER_SKIP;
      return NF.FILTER_ACCEPT;
    } });
    for (let n = tw.nextNode(); n; n = tw.nextNode()) out.push(n);
    return out;
  }

  // ----- Schritte -----
  const zielElemente = (sel) => {
    const offen = [...S.d.querySelectorAll('[role=dialog]:not([hidden])')].filter((x) => !versteckt(x));
    const wurzel = offen.length ? offen[offen.length - 1] : S.d;
    return [...wurzel.querySelectorAll(sel)].filter((el) => !versteckt(el) && !el.disabled && !el.matches(VERBOTEN));
  };
  const ordnerZeigen = () => { const b = S.d.querySelector('#appnav [data-ansicht="ordner"]'); if (b) klick(b); };
  const bearbModus = () => { const b = $('vgBearb'); if (b && b.getAttribute('aria-pressed') !== 'true') klick(b); };
  const zeilen = () => [...S.d.querySelectorAll('#setHaushalte .vg-liste > li:not(.vg-plus-li)')];
  async function schritt() {
    const r = rnd();
    const gesperrt = $('vgSperre') && !$('vgSperre').hidden;
    if (gesperrt) { // Sperrbildschirm: PIN eingeben (selten zuerst eine falsche)
      const falsch = rnd() < 0.15;
      $('vgPinEin').value = falsch ? '000111' : PIN; submit($('vgPinEin').form);
      await bis(() => falsch ? $('vgSperreMsg').textContent !== '' && !$('vgSperreMsg').textContent.includes('…') : $('vgSperre').hidden, 15000);
      await warte(80);
      return ['pin', falsch ? 'PIN falsch' : 'PIN entsperren'];
    }
    if (r < 0.36) {
      const els = zielElemente('button, summary, [role=button], input[type=radio], input[type=checkbox]');
      if (!els.length) return ['neutral', 'nichts zu klicken'];
      const el = pick(els); const name = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + ' „' + (el.textContent || el.value || '').trim().slice(0, 25) + '“';
      klick(el); await warte(25); return ['bearbeiten', 'Klick ' + name];
    }
    if (r < 0.50) {
      const els = zielElemente('input[type=text], input[type=number], input[type=tel], input:not([type]), input[type=date], textarea');
      if (!els.length) return ['neutral', 'kein Feld'];
      const el = pick(els), v = el.type === 'date' ? pick(['', '2026-12-01', '2027-01-15']) : pick(WERTE);
      el.value = v; el.dispatchEvent(new S.w.Event('input', { bubbles: true })); el.dispatchEvent(new S.w.Event('change', { bubbles: true }));
      await warte(10); return ['bearbeiten', 'Eingabe ' + (el.id || el.name || '?') + '="' + v + '"'];
    }
    if (r < 0.56) {
      const els = zielElemente('select').filter((s) => s.options.length > 1 && !/^(lang|langTop|vgTage)$/.test(s.id));
      if (!els.length) return ['neutral', 'keine Auswahl'];
      const el = pick(els), v = pick([...el.options].map((o) => o.value));
      el.value = v; el.dispatchEvent(new S.w.Event('change', { bubbles: true })); await warte(10);
      return ['bearbeiten', 'Auswahl ' + (el.id || '?') + '=' + v];
    }
    if (r < 0.63) { const bs = [...S.d.querySelectorAll('#appnav [data-ansicht]')].filter((b) => !versteckt(b)); const b = pick(bs); if (b) klick(b); await warte(20); return ['neutral', 'Leiste ' + (b ? b.getAttribute('data-ansicht') : '-')]; }
    if (r < 0.68) { S.w.history.back(); await warte(40); return ['neutral', 'Zurück']; }
    if (r < 0.725) { // Sprache mitten im Ablauf, Arabisch bevorzugt
      const opts = [...$('lang').options].map((o) => o.value);
      const l = rnd() < 0.35 ? 'ar' : pick(opts);
      $('lang').value = l; $('lang').dispatchEvent(new S.w.Event('change', { bubbles: true })); await warte(40);
      return ['neutral', 'Sprache ' + l];
    }
    if (r < 0.78) { // Merkwert setzen (Miete im geöffneten Vorgang)
      merk += 7; const v = String(merk);
      const m = $('miete'); m.value = v; m.dispatchEvent(new S.w.Event('input', { bubbles: true })); m.dispatchEvent(new S.w.Event('change', { bubbles: true }));
      await speichern(); return ['bearbeiten', 'Merkwert Miete=' + v];
    }
    if (r < 0.80) { klick($('einfacheSpracheBtn')); await warte(30); return ['neutral', 'Einfache Sprache']; }
    if (r < 0.82) { klick($('bigBtn')); await warte(20); return ['neutral', 'Große Schrift']; }
    if (r < 0.845) {
      if (!FASSUNGEN[f].beratung) return ['neutral', 'kein Beratungsmodus (Pflege)'];
      klick($('beratungBtn')); await warte(40); return ['neutral', 'Beratungsmodus ' + $('beratungBtn').getAttribute('aria-checked')];
    }
    if (r < 0.86) { // Neustart: App geht in den Hintergrund, später neu geöffnet
      S.w.dispatchEvent(new S.w.Event('pagehide')); await warte(300);
      S.w.close(); S = seite(L.html, mem); await warte(80);
      if ($('vgSperre') && !$('vgSperre').hidden) { $('vgPinEin').value = PIN; submit($('vgPinEin').form); await bis(() => $('vgSperre').hidden, 15000); await warte(80); }
      return ['neuladen', 'Neustart der App'];
    }
    if (r < 0.88) return pinSchritt();
    if (pinAn) return ['neutral', 'Vorgänge nur ohne App-PIN'];
    return vgSchritt();
  }

  async function pinSchritt() {
    ordnerZeigen();
    if (!pinAn) {
      if (rnd() < 0.5) return ['neutral', 'PIN: nicht eingeschaltet'];
      klick($('vgPinSchalter')); if (!$('vgPin1')) return ['neutral', 'PIN: kein Feld'];
      $('vgPin1').value = PIN; $('vgPin2').value = PIN; submit($('vgPinForm'));
      const ok = await bis(() => !$('vgPinForm') && $('vgPinSchalter') && $('vgPinSchalter').getAttribute('aria-checked') === 'true', 15000);
      await warte(50); pinAn = ok; return ['pin', 'App-PIN an' + (ok ? '' : ' (fehlgeschlagen)')];
    }
    if (rnd() < 0.6) { // jetzt sperren
      const ae = $('vgPinAendern'), sp = ae && ae.previousElementSibling; if (!sp) return ['neutral', 'PIN: kein Sperrknopf'];
      klick(sp); await bis(() => $('vgSperre') && !$('vgSperre').hidden, 8000); await warte(50);
      return ['pin', 'Jetzt sperren'];
    }
    klick($('vgPinSchalter')); if (!$('vgPin0')) return ['neutral', 'PIN aus: kein Feld'];
    $('vgPin0').value = PIN; submit($('vgPinForm'));
    const ok = await bis(() => !$('vgPinForm') && $('vgPinSchalter') && $('vgPinSchalter').getAttribute('aria-checked') === 'false', 15000);
    await warte(50); if (ok) pinAn = false; return ['pin', 'App-PIN aus'];
  }

  async function vgSchritt() {
    ordnerZeigen(); await warte(10);
    const r = rnd(), vorher = ids();
    if (r < 0.3 || zeilen().length < 2) { // anlegen
      if (!$('vgPlus')) return ['neutral', 'Vorgang anlegen: nicht angeboten'];
      if (!$('vgNameNeu')) klick($('vgPlus'));
      if (!$('vgNameNeu')) return ['neutral', 'Vorgang anlegen: kein Feld'];
      const name = 'Reise ' + (merk % 97) + '-' + Math.floor(rnd() * 1000);
      $('vgNameNeu').value = name; submit($('vgNeuForm')); await warte(40);
      const neu = ids().filter((i) => !vorher.includes(i));
      neu.forEach((i) => { erwartet[i] = LEER; });
      return ['vg', 'Vorgang anlegen „' + name + '“' + (neu.length ? '' : ' (umbenannt)')];
    }
    const zs = zeilen(); const li = pick(zs);
    if (r < 0.65) { // wechseln
      const z = li.querySelector('button.vg-zeile'); if (!z) return ['neutral', 'Wechsel: schon offen'];
      klick(z); await warte(40); return ['vg', 'Vorgang wechseln'];
    }
    bearbModus(); await warte(10);
    const li2 = zeilen()[zs.indexOf(li)] || li; const chips = [...li2.querySelectorAll('.btns button')];
    const a0 = ablage(), idx = zeilen().indexOf(li2), quelleId = a0 && a0.liste[idx] ? a0.liste[idx].id : null;
    if (r < 0.8) { // kopieren (zweiter Knopf: Umbenennen, Kopie, Sperren, Löschen)
      const k = chips.find((b) => !b.classList.contains('vg-weg') && b.getAttribute('aria-expanded') === null && chips.indexOf(b) === 1);
      if (!k) return ['neutral', 'Kopie: kein Knopf'];
      await speichern(); klick(k); await warte(40);
      const neu = ids().filter((i) => !vorher.includes(i));
      neu.forEach((i) => { erwartet[i] = quelleId && quelleId in erwartet ? erwartet[quelleId] : LEER; });
      return ['vg', 'Vorgang kopieren'];
    }
    const lk = chips.find((b) => b.classList.contains('vg-weg')); if (!lk) return ['neutral', 'Löschen: kein Knopf'];
    klick(lk); await warte(10);
    if (rnd() < 0.2) { if ($('loeschNein')) klick($('loeschNein')); return ['vg', 'Löschen abgebrochen']; }
    stash = { ...erwartet }; klick($('loeschJa')); await warte(40);
    if (rnd() < 0.35 && !$('undoBar').hidden) { // Rückgängig
      klick($('undoBtn')); await warte(40);
      for (const i of ids()) if (!(i in erwartet) && i in stash) erwartet[i] = stash[i];
      return ['vg', 'Vorgang löschen + Rückgängig'];
    }
    return ['vg', 'Vorgang löschen'];
  }

  pruefen('neutral', 'Start');
  for (let s = 0; s < SCHRITTE && funde.length < 8; s++) {
    let art = 'neutral', was = '?';
    try { [art, was] = await schritt(); } catch (e) { fund('R1 Ausnahme im Ablauf', e.message); }
    log.push(was);
    if (process.env.ZUFALLSREISEN_LOG) console.log('   ' + s + ' ' + art + ' ' + was + ' | Vorgänge ' + Object.keys(erwartet).length + ' Miete ' + leerMiete() + (pinAn ? ' PIN' : ''));
    if (art === 'bearbeiten') await speichern();
    pruefen(art, was);
  }
  S.w.close();
  return { funde, log };
}

function deWerte(L, lang) {
  L.deCache = L.deCache || {};
  if (L.deCache[lang]) return L.deCache[lang];
  const m = new Map();
  for (const [k, v] of Object.entries(L.I18N.de)) {
    if (typeof v !== 'string' || /[<{]/.test(v)) continue;
    const t = v.replace(/\s+/g, ' ').trim();
    if (t.length < 15 || !/\s/.test(t)) continue;
    if (typeof L.I18N[lang][k] !== 'string' || L.I18N[lang][k].replace(/\s+/g, ' ').trim() === t) continue; // ohne eigene Übersetzung: Deutsch erlaubt
    m.set(t, k);
  }
  // Ein Text, der in den Texten dieser Sprache selbst vorkommt (Amtsbegriff in Klammern, z. B. „… (Verhinderungs- und Kurzzeitpflege)“,
  // den die App eigens auszeichnet, oder gleich in beiden Sprachen), ist kein Rest
  const alle = Object.values(L.I18N[lang]).filter((v) => typeof v === 'string').map((v) => v.replace(/\s+/g, ' ')).join('\n');
  for (const t of [...m.keys()]) if (alle.includes(t)) m.delete(t);
  return (L.deCache[lang] = m);
}

(async () => {
  let fehler = 0, schritte = 0;
  const t0 = Date.now();
  for (const f of NUR) {
    const L = lade(f);
    for (const seed of SEEDS) {
      const { funde, log } = await reise(f, seed, L);
      schritte += log.length;
      if (funde.length) {
        fehler++;
        console.log('FAIL [zufallsreisen] ' + f + ', Startwert ' + seed + ' (nachstellen: node test/test-zufallsreisen.js ' + f + ' ' + seed + ' ' + log.length + '):');
        funde.forEach((x) => console.log('  - ' + x));
      } else console.log('ok   [zufallsreisen] ' + f + ', Startwert ' + seed + ': ' + log.length + ' Schritte ohne Fund');
    }
  }
  console.log('[zufallsreisen] ' + schritte + ' Schritte in ' + Math.round((Date.now() - t0) / 1000) + ' s, ' + (fehler ? fehler + ' Reise(n) mit Fund' : 'alle Prüfregeln erfüllt'));
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
