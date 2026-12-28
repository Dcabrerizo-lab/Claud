// Profi-Lizenz in der App (Entscheidung David 2.12.2026): Die vollständige Bescheid-Auswertung mit Bewertung und Widerspruchsbegründung
// gibt es nur im Beratungsmodus MIT gültiger Profi-Lizenz (Beratungsstellen, § 8 RDG). Ohne Lizenz zeigt SoLo die Abweichungen neutral
// zum Mitnehmen in eine Beratung und erstellt nur einen fristwahrenden Widerspruch ohne Begründung (§ 2 Abs. 1 RDG; vgl. BGH I ZR 113/20).
// Prüfung offline per Signatur (erweiterungen/lizenz.js). In der App steht nur der ÖFFENTLICHE Schlüssel (scripts/build.js setzt
// erweiterungen/lizenz-schluessel.json ein). Demo-Lizenzen (Feld demo) gelten nur in der Vorschau, nie in der App: Die Demo-Lizenz liegt
// öffentlich im Repository. Keine Kaufabwicklung und kein Anfrage-Link in der App (Entscheidung David 13.12.2026: Ratsuchende sehen nichts,
// was für Berater gedacht ist; Vertrieb nur außerhalb der App). Ohne gültige Lizenz gibt es den Beratungsmodus nicht (src/app.js fachFrei, frei()).
const Profi = (function () {
  'use strict';
  let schluessel = /*PROFISCHLUESSEL*/null;
  // Gesperrte Lizenznummern (erweiterungen/lizenz-sperrliste.json, tools/lizenz.js sperren; Weg A, Entscheidung David 13.12.2026).
  // scripts/build.js setzt die Liste beim Bauen ein: Sie wirkt mit jedem Update, beim Einlesen und für eine gespeicherte Lizenz beim Start.
  // Erst nach gültiger Signatur geprüft (nur echte Lizenzen tragen eine Nummer). Test [lizenz-verw-sperre].
  let gesperrt = /*SPERRLISTE*/[];
  let demoErlaubt = false;
  const SPEICHER = 'lotse.profi';
  // Spätester gesehener Zeitpunkt (ms), gegen das Zurückstellen der Geräteuhr: Eine abgelaufene Lizenz gilt nicht wieder, nur weil das Datum
  // zurückgestellt wird (Vertriebsreife-Prüfung 12.12.2026, Fund 7). Nur eine Zahl, kein Inhalt; bleibt beim Entfernen der Lizenz.
  const ZEIT = 'lotse.profiZeit';
  const TAG = 86400000;
  let zuletzt = 0;
  // Gleiche Regel wie beim automatischen Löschen (src/vorgaenge.js uhrSprung): mehr als einen Tag zurück = zurückgestellt
  const sprung = (a, b) => (typeof Vorgaenge !== 'undefined' && Vorgaenge.uhrSprung ? Vorgaenge.uhrSprung(a, b) : (a && b && a - b > TAG ? 'zurueck' : ''));
  function uhrZurueck() { return sprung(zuletzt, Date.now()) === 'zurueck'; }
  function zeitMerken() { const j = Date.now(); if (j > zuletzt + 3600000) { zuletzt = j; speicher().set(ZEIT, String(j)); } } // höchstens stündlich schreiben
  let stand = { gueltig: false, grund: 'keine' };
  let roh = null;
  const hoerer = [];
  const pad = (n) => String(n).padStart(2, '0');
  const heute = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const de = (s) => { const [y, m, d] = String(s).split('-'); return `${d}.${m}.${y}`; };
  // Texte: in der App aus src/lang/zusatz (window.SoloMehr.t), sonst Deutsch
  const DE = {
    'pl.h': 'Profi-Lizenz',
    'pl.t': 'Für Beratungsstellen: Mit der Profi-Lizenz zeigt SoLo im Beratungsmodus die vollständige Bescheid-Auswertung mit Bewertung und Begründung für den Widerspruch.',
    'pl.datei': 'Lizenzdatei wählen',
    'pl.code': 'Oder Lizenz-Code einfügen',
    'pl.einlesen': 'Lizenz einlesen',
    'pl.entfernen': 'Lizenz entfernen',
    'pl.keine': 'Keine Profi-Lizenz eingelesen.',
    'pl.ok': 'Gültig für {stelle} bis {bis}.',
    'pl.bald': 'Läuft in {n} Tagen ab. Bitte rechtzeitig verlängern.',
    'pl.format': 'Das ist keine SoLo-Lizenz.',
    'pl.signatur': 'Die Lizenz ist beschädigt oder verändert worden.',
    'pl.nochNicht': 'Die Lizenz gilt erst ab {ab}.',
    'pl.abgelaufen': 'Die Lizenz ist am {bis} abgelaufen.',
    'pl.uhr': 'Das Datum des Geräts liegt vor dem Tag, an dem SoLo zuletzt benutzt wurde. Bitte Datum und Uhrzeit prüfen. War das Datum vorher versehentlich zu weit vorgestellt, die Lizenz einfach neu einlesen.',
    'pl.demo': 'Das ist eine Demo-Lizenz. Sie gilt nur in der Vorschau, nicht in der App.',
    'pl.beratungAus': 'Die vollständige Auswertung erscheint, wenn der Beratungsmodus an ist.',
    'pl.entfernt': 'Die Lizenz ist entfernt.',
    // Keine Kontaktadresse erfinden (Auftrag 13.12.2026): auf die Stelle verweisen, von der die Lizenz stammt
    'pl.gesperrt': 'Diese Lizenz ist nicht mehr gültig. Bitte an die Stelle wenden, von der die Lizenz stammt.',
    'pl.erinnerung': 'Die Lizenz läuft am {datum} ab.'
  };
  const tx = (k, p) => {
    const x = typeof window !== 'undefined' && window.SoloMehr && window.SoloMehr.t ? window.SoloMehr.t(k, p) : null;
    return x && x !== k ? x : String(DE[k] || k).replace(/\{(\w+)\}/g, (m, n) => (p && p[n] != null ? p[n] : m));
  };
  const pflege = () => typeof window !== 'undefined' && !!window.SoloMehr && window.SoloMehr.variante === 'pflege';
  const beratungAn = () => (typeof window !== 'undefined' && window.SoloBeratung ? !!window.SoloBeratung.an() : true); // Vorschau: kein Schalter
  const melde = () => {
    hoerer.slice().forEach((f) => { try { f(); } catch (e) { /* Anzeige nicht stören */ } });
    // Ereignis für die App (src/app.js fachPruefen): unabhängig davon, ob sie vor oder nach diesem Skript bereit ist
    try { if (typeof document !== 'undefined' && typeof CustomEvent === 'function') document.dispatchEvent(new CustomEvent('soloprofi')); } catch (e) { /* ohne Ereignis */ }
  };

  // Lizenz-Code: die JSON-Datei selbst oder dieselbe als Base64url (tools/lizenz.js gibt beides aus)
  function ausCode(text) {
    const t = (text && typeof text === 'object' ? JSON.stringify(text) : String(text || '')).trim();
    if (!t || t[0] === '{') return t;
    try { return new TextDecoder().decode(Lizenz.b64u.nach(t.replace(/\s+/g, ''))); } catch (e) { return t; }
  }
  // Ergebnis wie Lizenz.pruefe; zusätzlich grund 'demo' (Demo-Lizenz außerhalb der Vorschau) und 'keine'
  async function pruefe(text, jwk, tag, demo) {
    const t = ausCode(text);
    if (!t) return { gueltig: false, grund: 'keine' };
    if (!jwk) return { gueltig: false, grund: 'signatur' };
    const r = await Lizenz.pruefe(t, jwk, tag || heute());
    if (r.gueltig && r.demo && !demo) return Object.assign({}, r, { gueltig: false, grund: 'demo' });
    // Gesperrt: nach der Signatur (format/signatur haben keine Nummer), gilt auch für abgelaufene oder noch nicht gültige Lizenzen
    if (r.grund !== 'format' && r.grund !== 'signatur' && r.id != null && gesperrt.indexOf(String(r.id)) >= 0) return Object.assign({}, r, { gueltig: false, grund: 'gesperrt', baldAblauf: false });
    return r;
  }
  const speicher = () => (typeof window !== 'undefined' && window.SoloMehr && window.SoloMehr.speicher) || {
    get: (k, cb) => { try { cb(localStorage.getItem(k)); } catch (e) { cb(null); } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* kein Speicher */ } },
    remove: (k) => { try { localStorage.removeItem(k); } catch (e) { /* kein Speicher */ } }
  };
  const jwk = () => (schluessel && schluessel.jwk) || schluessel;

  // Neu einlesen. speichern: nur gültige Lizenzen ablegen. Ergebnis: Status
  async function einlesen(text, speichern) {
    if (pflege()) { melde(); return { gueltig: false, grund: 'keine' }; } // SoLo Pflege & Rente nimmt keine Lizenz an (13.12.2026)
    const r = await pruefe(text, jwk(), heute(), demoErlaubt);
    // Neu eingelesen (speichern !== false): Zeitmerker neu setzen, damit ein versehentlich vorgestelltes Datum die Lizenz nach der Korrektur nicht
    // dauerhaft sperrt (Zweitprüfung PR #334, GELB 2). Gespeicherte Lizenz beim Start (speichern === false): Merker bleibt.
    if (r.gueltig) { roh = ausCode(text); stand = r; if (speichern !== false) { speicher().set(SPEICHER, roh); zuletzt = 0; } if (!uhrZurueck()) zeitMerken(); }
    else if (speichern === false) { stand = r; roh = null; } // gespeicherte Lizenz ungültig (abgelaufen, Schlüssel gewechselt): Privatansicht
    melde();
    return r;
  }
  function entfernen() { roh = null; stand = { gueltig: false, grund: 'keine' }; speicher().remove(SPEICHER); melde(); }
  // geladen(): gespeicherte Lizenz geprüft (oder keine da). Erst dann schaltet die App einen gespeicherten Beratungsmodus endgültig aus.
  let geladenJa = false;
  function laden() {
    speicher().get(ZEIT, (z) => {
      const n = Number(z); if (n > zuletzt) zuletzt = n;
      speicher().get(SPEICHER, (v) => {
        const fertig = () => { geladenJa = true; melde(); };
        if (v) einlesen(v, false).then(fertig, fertig); else fertig();
      });
    });
  }
  function geladen() { return geladenJa; }
  // Lizenz gilt heute (Zeitraum, Uhr nicht zurückgestellt), unabhängig vom Beratungsmodus. Nur dann gibt es in der App den Beratungsmodus,
  // die Zeile „Für Fachkräfte“ und alle Inhalte für Berater (Entscheidung David 13.12.2026, src/app.js fachFrei).
  function frei() { if (pflege()) return false; // SoLo Pflege & Rente: kein Beratungsmodus (Entscheidung David 13.12.2026)
    return !!(stand.gueltig && stand.bis && heute() <= stand.bis && heute() >= stand.ab) && !uhrZurueck(); }
  // Volle Auswertung: gültige Lizenz (am heutigen Tag) und Beratungsmodus an
  // Uhr zurückgestellt (uhrZurueck): nie aktiv. Sonst merken, wie spät es ist (nur wenn eine Lizenz gilt).
  function aktiv() {
    if (pflege()) return false; // SoLo Pflege & Rente: kein Beratungsmodus, keine Profi-Lizenz (Entscheidung David 13.12.2026; Fund 6, 12.12.2026)
    if (!(stand.gueltig && stand.bis && heute() <= stand.bis && heute() >= stand.ab) || uhrZurueck()) return false;
    zeitMerken();
    return beratungAn();
  }
  // Lizenznummer für Ausdrucke des Beratungsmodus (src/klient.js): nur, wenn die Lizenz gerade gilt
  // Tage bis zum letzten gültigen Tag, immer vom heutigen Datum aus (nicht vom Tag des Einlesens)
  const tageRest = (bis) => Math.round((Date.parse(bis) - Date.parse(heute())) / TAG);
  // Erinnerung 30 Tage vor Ablauf (Weg A 13.12.2026): nur, solange die Lizenz gilt (frei), sonst leer. Die App zeigt sie im Band
  // „Beratungsmodus“ (src/app.js bandZeigen); unter „Für Fachkräfte“ steht schon pl.bald im Status. Test [lizenz-verw-erinnerung].
  function erinnerung() {
    if (!frei()) return '';
    const n = tageRest(stand.bis);
    return n >= 0 && n <= 30 ? tx('pl.erinnerung', { datum: de(stand.bis) }) : '';
  }
  function nummer() { return aktiv() && stand.id ? String(stand.id) : ''; }
  function status() { return Object.assign({}, stand); }
  function optionen(o) { if (o && o.schluessel) schluessel = o.schluessel; if (o && Array.isArray(o.sperrliste)) gesperrt = o.sperrliste.map(String); if (o && 'demo' in o) demoErlaubt = !!o.demo; }
  function beiAenderung(fn) { hoerer.push(fn); }
  function statusText(r) {
    if (r.gueltig && uhrZurueck()) return tx('pl.uhr');
    if (r.gueltig) { const n = tageRest(r.bis); return tx('pl.ok', { stelle: r.stelle, bis: de(r.bis) }) + (n >= 0 && n <= 30 ? ' ' + tx('pl.bald', { n: String(n) }) : ''); }
    if (r.grund === 'gesperrt') return tx('pl.gesperrt');
    if (r.grund === 'nochNicht') return tx('pl.nochNicht', { ab: de(r.ab) });
    if (r.grund === 'abgelaufen') return tx('pl.abgelaufen', { bis: de(r.bis) });
    return tx({ format: 'pl.format', signatur: 'pl.signatur', demo: 'pl.demo' }[r.grund] || 'pl.keine');
  }
  // Einstellungen > Für Fachkräfte: Lizenz einlesen (Datei oder Code), Lizenznehmer und Laufzeit, entfernen
  function ui(box) {
    if (!box || box.dataset.fertig) return;
    box.dataset.fertig = '1';
    const el = (tag, attrs, text) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs || {})) if (v != null) e.setAttribute(k, v); if (text != null) e.textContent = text; return e; };
    const st = el('p', { id: 'plStatus', role: 'status', class: 'pl-status' });
    const datei = el('input', { type: 'file', id: 'plDatei', accept: '.json,application/json,text/plain' });
    const code = el('textarea', { id: 'plCode', rows: '3', autocomplete: 'off', spellcheck: 'false' });
    const ein = el('button', { type: 'button', class: 'btn', id: 'plEinlesen', 'data-t': 'pl.einlesen' }, tx('pl.einlesen'));
    const weg = el('button', { type: 'button', class: 'btn ghost', id: 'plEntfernen', 'data-t': 'pl.entfernen' }, tx('pl.entfernen'));
    const btns = el('div', { class: 'btns' }); btns.append(ein, weg);
    box.append(el('h3', { 'data-t': 'pl.h' }, tx('pl.h')), el('p', { class: 'small muted', 'data-t': 'pl.t' }, tx('pl.t')), st,
      el('label', { for: 'plDatei', 'data-t': 'pl.datei' }, tx('pl.datei')), datei,
      el('label', { for: 'plCode', 'data-t': 'pl.code' }, tx('pl.code')), code, btns);
    // Letzte Rückmeldung nach dem Einlesen, bis sich etwas ändert. Als Funktion gemerkt, nicht als fertiger Text: Nach einem Sprachwechsel
    // stand sonst die deutsche Meldung weiter da (Fund Zufallsreise 27.12.2026, Startwert 55455; Fehlerart „deutscher Rest nach Sprachwechsel“)
    let meldung = null;
    const zeige = () => {
      const r = status();
      // Fehlermeldung nach dem Einlesen; gilt eine gespeicherte Lizenz weiter, das dazusagen (Prüfkette Profi 13.12.2026)
      st.textContent = meldung ? meldung() + (r.gueltig ? ' ' + statusText(r) : '') : statusText(r);
      if (r.gueltig && !beratungAn()) st.textContent += ' ' + tx('pl.beratungAus');
      // Entfernen auch für eine gespeicherte, inzwischen ungültige Lizenz (abgelaufen, anderer Schlüssel): stand.grund ≠ 'keine' gibt es nur
      // aus dem Speicher, eine beim Einlesen abgelehnte Lizenz ändert den Stand nicht (Prüfkette Profi 13.12.2026)
      weg.hidden = !r.gueltig && r.grund === 'keine';
    };
    const lies = async (text) => { meldung = null; const r = await einlesen(text, true); if (!r.gueltig) meldung = () => statusText(r); else code.value = ''; zeige(); };
    ein.addEventListener('click', () => { if (!code.value.trim()) code.focus(); lies(code.value); }); // leeres Feld: hineinspringen, sonst tat der Knopf sichtbar nichts (Test [klick-ziele])
    datei.addEventListener('change', async () => { const f = datei.files && datei.files[0]; if (f) await lies(await f.text()); datei.value = ''; });
    weg.addEventListener('click', () => { entfernen(); meldung = () => tx('pl.entfernt'); zeige(); });
    beiAenderung(() => { if (!meldung) zeige(); });
    // Sprache gewechselt oder Seite geöffnet: Status neu (Texte mit data-t übersetzt die App selbst)
    const seite = box.closest('.unterseite');
    if (seite && typeof MutationObserver === 'function') new MutationObserver(() => { if (!seite.hidden) { meldung = null; zeige(); } }).observe(seite, { attributes: true, attributeFilter: ['hidden'] });
    // Sprache gewechselt, während die Seite offen bleibt: Meldung in der neuen Sprache (src/app.js setzt lang am Dokument)
    if (typeof MutationObserver === 'function') new MutationObserver(zeige).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    zeige();
  }

  function init() {
    if (typeof document === 'undefined') return;
    // Beratungsmodus geschaltet (Einstellungen): Anzeige der Prüfungen neu
    const b = document.getElementById('beratungBtn');
    if (b && typeof MutationObserver === 'function') new MutationObserver(melde).observe(b, { attributes: true, attributeFilter: ['aria-checked'] });
    ui(document.getElementById('profiLizenz'));
    laden();
  }

  const api = { pruefe, einlesen, entfernen, aktiv, nummer, erinnerung, uhrZurueck, status, optionen, beiAenderung, statusText, ausCode, frei, geladen, init, tx, beratungAn };
  if (typeof window !== 'undefined') window.SoloProfi = api;
  return api;
})();
if (typeof module !== 'undefined') module.exports = Profi;
// Start erst, wenn src/app.js fertig ist (window.SoloMehr.speicher, Beratungsschalter): Der Browser führt Zeitgeber auch ZWISCHEN zwei Skripten aus.
// Mit einem einfachen setTimeout(…, 0) las der Start direkt aus dem localStorage (verschlüsselt, Status „format“): Die gespeicherte Lizenz galt nach
// jedem Neustart nicht mehr, der Beratungsmodus war aus (ernst, Fund 25.12.2026, Fehlerart „Speicher vor der App gelesen“, Test [lizenz-neustart]).
else if (typeof document !== 'undefined') (function warten(erster) {
  const bereit = (window.SoloMehr && window.SoloMehr.speicher) || document.readyState !== 'loading';
  if (bereit && !erster) Profi.init(); else setTimeout(warten, bereit ? 0 : 5);
})(true);
