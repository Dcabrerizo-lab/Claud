// Gemeinsame Hilfe für die Bild-Ablauftests (test/test-kette-bild-*.js), Qualitätstor Punkt 3 (Mutationsquote der Abläufe, Issue #357):
// Ein Ablauf wird Schritt für Schritt über die Oberfläche bedient; nach jedem Schritt wird das „Bild“ der betroffenen Bereiche festgehalten –
// alles, was der Nutzer sieht oder was weitergeht (Text, Feldwerte, Haken, versteckt/sichtbar, aufgeklappt, Schreiben im Textfeld, Kopiertes,
// Gespeichertes). Das Bild wird mit einer geprüften Referenz verglichen (test/kette-bild/<name>.txt). Dazu prüft jeder Test die Regeln seines
// Moduls ausdrücklich (Beträge, Fristen, Gründe, Gegenprobe ohne Fehler). So fällt jede Änderung am Verhalten eines ganzen Moduls auf –
// auch eine, an die beim Schreiben einer Einzelprüfung niemand gedacht hat (Erkenntnis aus dem Mutationstest: viel Code wird ausgeführt,
// aber sein Ergebnis nicht geprüft).
//
// Feste Uhrzeit: 14.12.2026, 10:00 Uhr in Berlin (in Node und in der Seite), damit Fristen und Daten im Bild gleich bleiben.
// Referenz neu schreiben (nur nach geprüfter, gewollter Änderung; Unterschied im PR ansehen!): BILD_NEU=1 node test/test-kette-bild-….js
'use strict';
process.env.TZ = 'Europe/Berlin';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

const JETZT = Date.parse('2026-12-14T10:00:00+01:00');
// Date mit fester Uhrzeit (ohne Argumente und Date.now()); Zeitmessung (performance) bleibt echt
function festesDatum(D) {
  class FestDate extends D { constructor(...a) { if (a.length) super(...a); else super(FestDate.now()); } static now() { return JETZT; } }
  return FestDate;
}
const EchtDate = Date;
global.Date = festesDatum(EchtDate);
const DIST = path.join(__dirname, '..', '..', 'dist');
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
// Warten mit echter Zeit (setTimeout ist echt; Date.now ist fest, daher Zähler)
async function bis(fn, ms) { const n = Math.ceil((ms || 4000) / 20); for (let i = 0; i < n; i++) { if (fn()) return true; await warte(20); } return !!fn(); }

function starte(datei, opt) {
  opt = opt || {};
  let html = fs.readFileSync(path.join(DIST, datei), 'utf8');
  if (opt.lizenz) html = opt.lizenz.html(html);
  const errors = [], mem = opt.mem || { 'lotse.ack': '1' }, aus = { clip: null, geteilt: null, gedruckt: 0, downloads: [] };
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; if (process.env.SOLO_EINZELPIN) w.__SOLO_EINZELPIN__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      w.Date = festesDatum(w.Date);
      w.print = () => { aus.gedruckt++; };
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { if (opt.setFehler && opt.setFehler(k)) throw new Error('Speicher voll'); mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i] || null, get length() { return Object.keys(mem).length; } }, configurable: true });
      // Zufall mit festem Startwert (Kennungen wie Frist- und Vorgangs-IDs bleiben im Bild gleich); echte Schlüssel-Funktionen (subtle) bleiben
      if (opt.crypto) {
        let x = 2463534242;
        const zufall = (a) => { for (let i = 0; i < a.length; i++) { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; a[i] = x & (a.BYTES_PER_ELEMENT === 1 ? 0xff : a.BYTES_PER_ELEMENT === 2 ? 0xffff : 0xffffffff); } return a; };
        Object.defineProperty(w, 'crypto', { value: { subtle: opt.crypto.subtle, getRandomValues: zufall, randomUUID: () => { const b = zufall(new Uint8Array(16)); return [...b].map((v) => (v + 256).toString(16).slice(1)).join('').replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-'); } }, configurable: true });
      }
      w.TextEncoder = globalThis.TextEncoder; w.TextDecoder = globalThis.TextDecoder;
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w.navigator, 'clipboard', { value: { writeText: (t) => { aus.clip = t; return Promise.resolve(); } }, configurable: true });
      w.navigator.share = (o) => { aus.geteilt = o; return Promise.resolve(); };
      w.URL.createObjectURL = () => 'blob:test'; w.URL.revokeObjectURL = () => {};
      w.addEventListener('error', (e) => errors.push(String(e.error && e.error.stack || e.message)));
      if (opt.vorher) opt.vorher(w); // eigene Vorbereitung vor dem Laden (z. B. Schnittstellen, die die App beim Start sucht)
    }
  });
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
  const klick = (el) => { if (typeof el === 'string') el = $(el); if (!el) throw new Error('Knopf fehlt'); el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true })); };
  const setze = (id, v, art) => { const el = typeof id === 'string' ? $(id) : id; if (!el) throw new Error('Feld fehlt: ' + id); if (el.type === 'checkbox' || el.type === 'radio') el.checked = !!v; else el.value = v; el.dispatchEvent(new w.Event(art || 'input', { bubbles: true })); if (!art) el.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const txt = (id) => { const el = typeof id === 'string' ? $(id) : id; return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; };
  const lies = (text, ohneStart) => {
    if (!ohneStart) klick($('goBriefe'));
    if ($('elPasteBox').hidden) klick($('elPaste'));
    $('elText').value = text; klick($('elLesen'));
    if ($('elJa')) klick($('elJa'));
  };
  const bestaetige = (p) => { const u = $(p + '-erk-unten'); if (u && !u.hidden) klick($(p + '-erk-ok')); };
  return { dom, w, d, $, klick, setze, txt, lies, bestaetige, errors, mem, aus };
}

// ---------- Bild eines Bereichs ----------
const ATTR = ['role', 'placeholder', 'aria-expanded', 'aria-pressed', 'aria-selected', 'aria-current', 'aria-invalid', 'aria-label', 'aria-live', 'disabled', 'readonly', 'href', 'download', 'lang', 'dir', 'tabindex'];
// Nicht im Bild: data-l (Spaltenname für schmale Bildschirme, wird zeitversetzt gesetzt) und Merker „Ereignis schon angehängt“
const DATA_OHNE = new Set(['data-l', 'data-erk-hoert', 'data-hk-hoert']);
function bild(el, opt) {
  opt = opt || {};
  const zeilen = [];
  const lauf = (n, tiefe) => {
    const ein = '  '.repeat(tiefe);
    if (n.nodeType === 3) { const t = n.textContent.replace(/\s+/g, ' ').trim(); if (t) zeilen.push(ein + '"' + t + '"'); return; }
    if (n.nodeType !== 1) return;
    const tag = n.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'svg' || tag === 'option' || tag === 'template') return;
    let k = tag + (n.id ? '#' + n.id : '') + [...n.classList].sort().map((c) => '.' + c).join('');
    for (const a of ATTR) if (n.hasAttribute(a)) k += ' ' + a + (n.getAttribute(a) ? '=' + JSON.stringify(n.getAttribute(a)) : '');
    for (const a of n.getAttributeNames()) if (a.startsWith('data-') && !DATA_OHNE.has(a) && !opt.ohneData) k += ' ' + a + '=' + JSON.stringify(n.getAttribute(a));
    if (n.hidden) { zeilen.push(ein + k + ' [versteckt]'); return; }
    if (tag === 'details') k += n.open ? ' [auf]' : ' [zu]';
    if (tag === 'input' || tag === 'select' || tag === 'textarea') {
      if (n.type === 'checkbox' || n.type === 'radio') k += n.checked ? ' [x]' : ' [ ]';
      else k += ' =' + JSON.stringify(n.value);
      if (tag === 'select' && opt.optionen) { const o = n.selectedOptions && n.selectedOptions[0]; if (o) k += ' (' + o.textContent.replace(/\s+/g, ' ').trim() + ')'; }
      zeilen.push(ein + k); return;
    }
    zeilen.push(ein + k);
    if (tag === 'details' && !n.open && opt.zuOhne) { const s = n.querySelector(':scope > summary'); if (s) lauf(s, tiefe + 1); return; }
    for (const c of n.childNodes) lauf(c, tiefe + 1);
  };
  if (el) lauf(el, 0); else zeilen.push('(fehlt)');
  return zeilen.join('\n');
}

// ---------- Referenz ----------
// Ein Test sammelt seine Schritte (Name + Bild) und vergleicht am Ende mit test/kette-bild/<name>.txt. Gespeichert wird je Schritt nur der
// Unterschied zum vorigen Schritt (Zeilen mit „-“ weg, „+“ neu; „@@ Zeile -weg +neu“), damit die Referenz klein und im PR lesbar bleibt.
// Abweichung: erster Schritt und erste Zeile, die anders ist, mit Umgebung.
// Zeilen-Unterschied nach Myers (kürzeste Folge von Löschen/Einfügen): Liste von Stücken [start in a, weg[], neu[]]
function unterschied(a, b) {
  const n = a.length, m = b.length, max = n + m, v = new Map([[1, 0]]), spur = [];
  let fertig = false;
  for (let d = 0; d <= max && !fertig; d++) {
    spur.push(new Map(v));
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && (v.get(k - 1) || 0) < (v.get(k + 1) || 0)) ? (v.get(k + 1) || 0) : (v.get(k - 1) || 0) + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) { x++; y++; }
      v.set(k, x);
      if (x >= n && y >= m) { fertig = true; break; }
    }
  }
  // Rückweg: Schritte sammeln
  const ops = []; let x = n, y = m;
  for (let d = spur.length - 1; d > 0; d--) {
    const vv = spur[d], k = x - y;
    const runter = k === -d || (k !== d && (vv.get(k - 1) || 0) < (vv.get(k + 1) || 0));
    const pk = runter ? k + 1 : k - 1, px = vv.get(pk) || 0, py = px - pk;
    while (x > px && y > py) { x--; y--; }
    if (runter) ops.push(['+', px, y - 1 < 0 ? 0 : py]); else ops.push(['-', px, py]);
    x = px; y = py;
  }
  ops.reverse();
  // zu Stücken zusammenfassen
  const stuecke = [];
  for (const [art, ox, oy] of ops) {
    const s = stuecke[stuecke.length - 1];
    if (art === '-') { if (s && s.ende === ox) { s.weg.push(a[ox]); s.ende = ox + 1; } else stuecke.push({ start: ox, ende: ox + 1, weg: [a[ox]], neu: [] }); }
    else { if (s && s.ende === ox) s.neu.push(b[oy]); else stuecke.push({ start: ox, ende: ox, weg: [], neu: [b[oy]] }); }
  }
  return stuecke;
}
// Je Schritt optional ein Bereich (z. B. „blatt“, „karten“): gespeichert wird der Unterschied zum letzten Schritt desselben Bereichs
// (Kopfzeile „=== Titel ⟦Bereich⟧“), damit wechselnde Bereiche die Referenz nicht aufblähen.
const kopf = (titel, bereich) => '=== ' + titel + (bereich ? ' ⟦' + bereich + '⟧' : '');
function kodiere(teile) {
  const aus = [], vorher = {};
  for (const [titel, inhalt, bereich] of teile) {
    const z = inhalt.split('\n'), b = bereich || '';
    aus.push(kopf(titel, bereich));
    for (const s of unterschied(vorher[b] || [], z)) { aus.push('@@ ' + (s.start + 1) + ' -' + s.weg.length + ' +' + s.neu.length); s.weg.forEach((l) => aus.push('- ' + l)); s.neu.forEach((l) => aus.push('+ ' + l)); }
    vorher[b] = z;
  }
  return aus.join('\n') + '\n';
}
function dekodiere(text) {
  const teile = [], vorher = {}; let akt = null; const z = text.split('\n'); let i = 0;
  const fertig = () => { if (akt) { teile.push(akt); vorher[akt.bereich] = akt.zeilen; } };
  while (i < z.length) {
    const l = z[i];
    if (l.startsWith('=== ')) {
      fertig();
      const m = /^=== (.*?)(?: ⟦(.*)⟧)?$/.exec(l), bereich = m[2] || '';
      akt = { titel: m[1], bereich, zeilen: (vorher[bereich] || []).slice(), versatz: 0 }; i++; continue;
    }
    const m = /^@@ (\d+) -(\d+) \+(\d+)$/.exec(l);
    if (m && akt) {
      const start = +m[1] - 1 + akt.versatz, weg = +m[2], neu = z.slice(i + 1 + weg, i + 1 + weg + +m[3]).map((x) => x.slice(2));
      akt.zeilen.splice(start, weg, ...neu); akt.versatz += neu.length - weg; i += 1 + weg + +m[3]; continue;
    }
    i++;
  }
  fertig();
  return teile.map((t) => [t.titel, t.zeilen.join('\n'), t.bereich || undefined]);
}
function referenz(name) {
  const datei = path.join(__dirname, name + '.txt'), teile = [];
  return {
    schritt(titel, inhalt, bereich) { teile.push([titel, inhalt, bereich]); },
    pruefe(check) {
      const neu = kodiere(teile);
      // Selbstprüfung: Die Kodierung muss sich verlustfrei zurückrechnen lassen
      const zurueck = dekodiere(neu);
      if (zurueck.length !== teile.length || zurueck.some((t, i) => t[1] !== teile[i][1])) { check('[kette-bild] ' + name + ': Kodierung der Referenz verlustfrei', false); return; }
      if (process.env.BILD_NEU === '1' || !fs.existsSync(datei)) { fs.writeFileSync(datei, neu); check('[kette-bild] ' + name + ': Referenz geschrieben (' + teile.length + ' Schritte)', true); return; }
      const alt = fs.readFileSync(datei, 'utf8');
      if (alt === neu) { check('[kette-bild] ' + name + ': alle ' + teile.length + ' Schritte wie in der Referenz', true); return; }
      const ref = dekodiere(alt);
      for (let s = 0; s < Math.max(ref.length, teile.length); s++) {
        const r = ref[s] || ['(fehlt)', ''], t = teile[s] || ['(fehlt)', ''];
        if (r[0] === t[0] && r[1] === t[1]) continue;
        const a = r[1].split('\n'), b = t[1].split('\n'); let i = 0; while (i < a.length && a[i] === b[i]) i++;
        check('[kette-bild] ' + name + ': Bild weicht von der Referenz ab (Schritt „' + t[0] + '“' + (r[0] !== t[0] ? ', Referenz „' + r[0] + '“' : '') + ', Zeile ' + (i + 1) + ')', false,
          '\n  Referenz: ' + a.slice(Math.max(0, i - 2), i + 3).join('\n            ') + '\n  jetzt:    ' + b.slice(Math.max(0, i - 2), i + 3).join('\n            ') + '\n  (gewollt? BILD_NEU=1 und den Unterschied im PR begründen)');
        return;
      }
      check('[kette-bild] ' + name + ': Referenz nur anders kodiert (BILD_NEU=1 schreibt sie neu)', true);
    }
  };
}

function pruefer(marke) {
  let fehler = 0, n = 0;
  const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER ' + name + (info !== undefined ? ' -> ' + String(typeof info === 'string' ? info : JSON.stringify(info)).slice(0, 1500) : '')); } else if (process.env.BILD_LAUT) console.log('ok   ' + name); };
  const ende = () => { console.log((fehler ? 'FEHLER: ' : 'OK: ') + marke + ' ' + (n - fehler) + ' von ' + n + ' Prüfungen bestanden'); process.exit(fehler ? 1 : 0); };
  return { check, ende };
}

module.exports = { JETZT, EchtDate, DIST, warte, bis, starte, bild, referenz, pruefer };
