#!/usr/bin/env node
// Prüfung 6 „Bildvergleich“ (03.12.2026): öffnet die Web-Fassung aus dist/ (Standard: Start-Version wie im Store, dist/solo-start.html)
// in 13 Sprachen bei 360 und 412 px Breite (typische Android-Handys) und prüft die Hauptansichten maschinell:
//   1. horizontaler Überlauf (seitliches Scrollen, Element ragt über den Rand)
//   2. abgeschnittene Texte (Text läuft über seinen Kasten, der ihn abschneidet: overflow hidden/clip, Ellipse, Zeilenbegrenzung)
//   3. Umbruch mitten im Wort in Überschriften, Reitern und Zeilen-Titeln (ohne Trennstrich) und ein-Buchstaben-Bindewort allein am Zeilenende/-anfang
//   4. überlappende Bedienelemente (zwei Knöpfe/Links/Felder überdecken sich; Inhalt ganz unten unter der festen Leiste)
//   5. Schreibrichtung (ar, fa, fa-AF, ps: rtl; sonst ltr)
// Je Ansicht ein Bildschirmfoto (ganze Seite) als Referenzbild. Mit --vergleich <Ordner> (Bilder des letzten main-Laufs) wird je Bild
// der Anteil geänderter Pixel berechnet: nur Hinweis, kein Befund (Textänderungen ändern Bilder gewollt).
// Aufruf: node tools/bildvergleich.js [--variante solo|pflege] [--konsole] [--aus <Ordner>] [--vergleich <Ordner>] [--sprachen de,ru] [--breiten 360,412] [--ansichten start,einst] [--datei solo-start.html]
//         [--bericht bericht.md] [--json befunde.json] [--ohne-bilder]
// Umgebung: CHROME_PFAD (eigener Chromium, sonst der von Playwright), SCHRIFTEN (Ordner mit @fontsource-Paketen, siehe unten).
// Rückgabe: 0 ohne Befund, 1 mit Befund, 2 bei Fehler.
//
// Schriften: Die App liefert Atkinson Hyperlegible und Nunito (Latein) selbst mit (scripts/build-app.js); alles andere kommt auf dem
// Handy aus der Systemschrift (Android: Roboto, Noto Sans Arabic). Damit das Ergebnis nicht von den Schriften des Rechners abhängt,
// bindet das Werkzeug diese Schriften als data:-URL ein (CSP der App erlaubt font-src data:) und setzt sie als Ersatz für system-ui.
// Ohne SCHRIFTEN-Ordner läuft die Prüfung mit den Schriften des Rechners (Hinweis im Bericht), Umbrüche können dann abweichen.
/* global window, document, getComputedStyle, NodeFilter, Image */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const hat = (n) => process.argv.includes('--' + n);
const WURZEL = path.join(__dirname, '..');
// --variante pflege: SoLo Pflege & Rente (dist/solo-pflege.html, VARIANTE=pflege node scripts/build.js), eigene Hauptansichten, ohne ps/so
// (Freigabe-Prüfung 11, docs/FREIGABE-CHECKLISTE.md). --konsole: auch Konsolenfehler sind ein Befund (390-px-Test bei PRs, Freigabe).
const VARIANTE = arg('variante', 'solo');
const DATEI = arg('datei', VARIANTE === 'pflege' ? 'solo-pflege.html' : 'solo-start.html');
const KONSOLE = hat('konsole');
const APP = 'file://' + path.join(WURZEL, 'dist', DATEI);
const AUS = path.resolve(arg('aus', path.join(WURZEL, 'bildvergleich-aus')));
const VERGLEICH = arg('vergleich', '');
const SPRACHEN = (arg('sprachen', VARIANTE === 'pflege' ? 'de,en,ar,tr,ru,uk,pl,ro,fr,fa,fa-AF' : 'de,en,ar,tr,ru,uk,pl,ro,fr,fa,fa-AF,ps,so')).split(',');
const BREITEN = arg('breiten', '360,412').split(',').map(Number);
const HOEHE = Number(arg('hoehe', 780)); // Höhe eines typischen Handys im Hochformat (CSS-Pixel)
const RTL = ['ar', 'fa', 'fa-AF', 'ps'];
const OHNE_BILDER = hat('ohne-bilder');
// Pixelvergleich: Anteil geänderter Pixel, ab dem ein Hinweis erscheint (1 %: ein geänderter Satz in einer Ansicht liegt meist darüber,
// Kantenglättung allein darunter). Pixel gilt als geändert ab Farbabstand 32 (von 255) in einem Kanal.
const HINWEIS_AB = 0.01;

if (require.main === module && !fs.existsSync(APP.slice(7))) { console.error('Fehlt: dist/' + DATEI + ' (vorher: UMFANG=start node scripts/build.js)'); process.exit(2); }

// ---------- Schriften ----------
function schriftenCss() {
  const kandidaten = [process.env.SCHRIFTEN, path.join(WURZEL, 'app', 'node_modules', '@fontsource'), path.join(WURZEL, 'node_modules', '@fontsource')].filter(Boolean);
  const dir = kandidaten.map((d) => (fs.existsSync(path.join(d, '@fontsource')) ? path.join(d, '@fontsource') : d)).find((d) => fs.existsSync(path.join(d, 'nunito')));
  if (!dir) return { css: '', hinweis: 'Schriften der App nicht gefunden (SCHRIFTEN setzen): Prüfung mit den Schriften des Rechners.' };
  const RANGE = { // wie scripts/build-app.js bzw. Fontsource
    latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
    'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
    cyrillic: 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116',
    'cyrillic-ext': 'U+0460-052F,U+1C80-1C8A,U+20B4,U+2DE0-2DFF,U+A640-A69F,U+FE2E-FE2F',
    arabic: 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC'
  };
  const fehlt = [];
  let css = '';
  const face = (pkg, family, w, sub) => {
    const f = path.join(dir, pkg, 'files', `${pkg}-${sub}-${w}-normal.woff2`);
    if (!fs.existsSync(f)) { fehlt.push(path.basename(f)); return; }
    css += `@font-face{font-family:'${family}';font-style:normal;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(f).toString('base64')}) format('woff2');unicode-range:${RANGE[sub]}}\n`;
  };
  // Wie die App (scripts/build-app.js): Atkinson 400/700, Nunito 600–900, nur Latein
  [400, 700].forEach((w) => ['latin', 'latin-ext'].forEach((s) => face('atkinson-hyperlegible', 'Atkinson Hyperlegible', w, s)));
  [600, 700, 800, 900].forEach((w) => ['latin', 'latin-ext'].forEach((s) => face('nunito', 'Nunito', w, s)));
  // Ersatz für die Systemschrift des Handys: Roboto (Latein, Kyrillisch), Noto Sans Arabic (Arabisch, Persisch, Paschtu)
  let ersatz = false;
  if (fs.existsSync(path.join(dir, 'roboto'))) { [400, 500, 700, 900].forEach((w) => ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'].forEach((s) => face('roboto', 'SoLo-System', w, s))); ersatz = true; }
  if (fs.existsSync(path.join(dir, 'noto-sans-arabic'))) { [400, 500, 600, 700, 800, 900].forEach((w) => face('noto-sans-arabic', 'SoLo-System', w, 'arabic')); ersatz = true; }
  if (ersatz) {
    css += ":root{--font-display:'Nunito','SoLo-System',sans-serif !important;--font-body:'Atkinson Hyperlegible','SoLo-System',sans-serif !important}\n" +
      ".einfach,.einfach input{font-family:'SoLo-System',sans-serif !important}\n";
  }
  return { css, hinweis: fehlt.length ? 'Schriftdateien fehlen: ' + fehlt.slice(0, 5).join(', ') : (ersatz ? '' : 'Ersatz für die Systemschrift (Roboto, Noto Sans Arabic) fehlt.') };
}

// ---------- Prüfung im Browser ----------
// Läuft in der Seite. Gibt eine Liste von Befunden { art, text } zurück.
function pruefen(opt) {
  const W = window.innerWidth, out = [];
  const name = (e) => {
    const t = (e.innerText || e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 50);
    return e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '') + (t ? ' „' + t + '“' : '');
  };
  const versteckt = (e) => {
    for (let x = e; x && x !== document.documentElement; x = x.parentElement) {
      const c = getComputedStyle(x);
      if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return true;
      if ((c.clip && c.clip !== 'auto' && c.position === 'absolute') || c.clipPath === 'inset(50%)') return true; // nur für Screenreader
    }
    return !!e.closest('[hidden], dialog:not([open]), .vh, .sr-only, .visually-hidden');
  };
  // checkVisibility erkennt auch Inhalt geschlossener <details> (content-visibility: hidden), den getBoundingClientRect noch vermisst
  const sichtbar = (e) => { const r = e.getBoundingClientRect(); return r.width > 0.5 && r.height > 0.5 && (!e.checkVisibility || e.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true })) && !versteckt(e); };
  // Liegt e in einem Behälter, der seitlich scrollt (gewollt, z. B. Tabellen, Code)? Dann zählt der Rand nicht.
  const inScroller = (e) => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x).overflowX; if (c === 'auto' || c === 'scroll') return true; } return false; };
  const alle = [...document.querySelectorAll('body *')].filter((e) => !['SCRIPT', 'STYLE', 'TEMPLATE', 'NOSCRIPT', 'BR', 'OPTION'].includes(e.tagName));
  const sicht = alle.filter(sichtbar);

  // 1. Horizontaler Überlauf
  const ov = document.documentElement.scrollWidth - W;
  if (ov > 1) out.push({ art: 'ueberlauf', text: 'Seite scrollt seitlich um ' + ov + ' px' });
  sicht.forEach((e) => {
    if (inScroller(e)) return;
    const r = e.getBoundingClientRect();
    if (r.right > W + 1 || r.left < -1) {
      // nur das äußerste herausragende Element melden (Kinder ragen meist mit heraus)
      const p = e.parentElement && e.parentElement.getBoundingClientRect();
      if (p && (p.right > W + 1 || p.left < -1) && sichtbar(e.parentElement)) return;
      out.push({ art: 'ueberlauf', text: 'ragt über den Rand: ' + name(e) + ' [' + Math.round(r.left) + '…' + Math.round(r.right) + ' px]' });
    }
  });

  // 2. Abgeschnittene Texte: Inhalt größer als der Kasten, und der Kasten schneidet ab
  sicht.forEach((e) => {
    if (e.closest('textarea, pre, input, select, svg, canvas, .mappe-text') || inScroller(e)) return;
    if (!(e.textContent || '').trim()) return;
    const c = getComputedStyle(e);
    const schneidetX = ['hidden', 'clip'].includes(c.overflowX), schneidetY = ['hidden', 'clip'].includes(c.overflowY);
    const breit = e.scrollWidth > e.clientWidth + 1, hoch = e.scrollHeight > e.clientHeight + 2;
    const ellipse = c.textOverflow === 'ellipsis' && breit;
    const begrenzt = c.webkitLineClamp && c.webkitLineClamp !== 'none' && hoch;
    if ((schneidetX && breit) || (schneidetY && hoch) || ellipse || begrenzt) {
      if (e.clientWidth < 2 || e.clientHeight < 2) return; // ausgeblendete Animationen
      // Gewollt gekürzte Unterzeilen (Ellipse „…“ in Nebentext, z. B. Beschreibung unter dem Titel einer Briefart; volle Länge steht beim
      // Öffnen) sind nur Hinweis. Befund, wenn Überschrift, Knopf, Reiter oder Zeilen-Titel gekürzt werden.
      // Unterzeilen (.zeile-st, .k-t) zählen nie als Haupttext, auch wenn sie in einem Knopf stehen (erster Lauf: 68 Fehlalarme in „Briefe“).
      const unter = e.matches('.zeile-st, .k-t');
      const haupt = !unter && (e.matches('h1, h2, h3, h4, legend, label, button, summary, a, b, strong, .chip, .appnav span') || !!e.closest('button > :not(.zeile-st):not(.k-t), .appnav'));
      const hinweis = (ellipse || begrenzt) && !haupt;
      out.push({ art: hinweis ? 'hinweis' : 'abgeschnitten', text: (hinweis ? 'gewollt gekürzt („…“): ' : 'Text abgeschnitten: ') + name(e) + (ellipse ? ' (…)' : '') + ' [Inhalt ' + e.scrollWidth + '×' + e.scrollHeight + ', Kasten ' + e.clientWidth + '×' + e.clientHeight + ']' });
    }
  });

  // 3. Umbruch mitten im Wort (Überschriften, Reiter der Leiste unten, Titel der Einstellungs-/Ordnerzeilen, Knöpfe)
  const UEBER = 'h1, h2, h3, h4, legend, .ans-h, .appnav button > span, .zeile-txt > b, .card h3, summary';
  // Bindewort „و“ (und) allein am Zeilenende: steht in Persisch/Dari/Paschtu/Arabisch frei (verbindet nicht nach links) und wirkt am
  // Zeilenende wie ein abgerissenes Wortende. Andere einbuchstabige Wörter (ru „и“, pl „i“) am Zeilenende sind in kurzen Titeln üblich
  // und werden darum nicht gemeldet (erster Lauf: nur Fehlalarme). Allein in einer ganzen Zeile wird jedes einbuchstabige Wort gemeldet.
  const BINDE_ENDE = /^\u0648$/, BINDE = /^[\u0648ivwzaoуйиіві]$/i;
  document.querySelectorAll(UEBER).forEach((h) => {
    if (!sichtbar(h)) return;
    const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    const zeilen = []; // [{top, woerter: []}]
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (versteckt(n.parentElement)) continue;
      const s = n.data;
      const re = /[^\s ]+/g; let m;
      while ((m = re.exec(s))) {
        const wort = m[0];
        const rg = document.createRange();
        rg.setStart(n, m.index); rg.setEnd(n, m.index + wort.length);
        const rects = [...rg.getClientRects()].filter((r) => r.width > 0.5);
        if (!rects.length) continue;
        const tops = [...new Set(rects.map((r) => Math.round(r.top / 4)))];
        // Ein Wort über zwei Zeilen = Umbruch im Wort. Erlaubt nur, wo der Browser einen Trennstrich zeichnet (weiches Trennzeichen &shy;
        // oder hyphens: auto mit Wörterbuch) oder nach einem Bindestrich/Schrägstrich im Text. Der gezeichnete Strich steht nicht im Text,
        // Chrome meldet ihn aber als Rechteck des Zeichens an der Trennstelle noch in der alten Zeile (Messung 12.12.2026: „Grundsiche-“ /
        // „rungsgeld“ – das „r“ hat je ein Rechteck in beiden Zeilen, beim Notumbruch ohne Strich nicht). Darum wird je Zeichen gemessen:
        // Jeder Zeilenwechsel im Wort braucht ein Zeichen mit Rechtecken in beiden Zeilen (Strich gezeichnet) oder ein „-“/„/“ davor.
        // hyphens: auto allein gilt nicht mehr als erlaubt: ohne Wörterbuch bricht der Browser dort ohne Strich (Notumbruch).
        if (tops.length > 1) {
          const zz = [];
          for (let i = 0; i < wort.length; i++) {
            const r1 = document.createRange(); r1.setStart(n, m.index + i); r1.setEnd(n, m.index + i + 1);
            zz.push(new Set([...r1.getClientRects()].filter((r) => r.width > 0.5).map((r) => Math.round(r.top / 4))));
          }
          // Zeilen-Schlüssel, die nur durch Rundung um 1 abweichen, sind dieselbe Zeile
          const roh = [...new Set(zz.flatMap((x) => [...x]))].sort((a, b) => a - b), zu = new Map();
          roh.forEach((k, i) => zu.set(k, i && k - roh[i - 1] <= 1 ? zu.get(roh[i - 1]) : k));
          zz.forEach((x, i) => { zz[i] = new Set([...x].map((k) => zu.get(k))); });
          const zeilenW = [...new Set(zu.values())].sort((a, b) => a - b);
          let erlaubt = zeilenW.length > 1;
          for (let k = 0; k + 1 < zeilenW.length && erlaubt; k++) {
            const a = zeilenW[k], b2 = zeilenW[k + 1];
            const strich = zz.some((x) => x.has(a) && x.has(b2));
            const erstes = zz.findIndex((x) => x.has(b2) && !x.has(a));
            let vor = erstes - 1; while (vor >= 0 && /\u00ad/.test(wort[vor])) vor--;
            const explizit = erstes > 0 && vor >= 0 && /[-‐‑/]/.test(wort[vor]) && zz[vor].has(a);
            if (!strich && !explizit) erlaubt = false;
          }
          // Nutzereingabe ([data-eingabe], z. B. Name einer Frist) mit überlangem Einzelwort (breiter als die ganze Zeile): Notumbruch ist
          // richtig. Gemessen mit der Schrift des Elements gegen die Innenbreite der Überschrift; Wörter, die in eine Zeile passen würden, und
          // App-Texte bleiben rot (dort hilft &shy;).
          if (!erlaubt && n.parentElement.closest('[data-eingabe]')) {
            const cs = getComputedStyle(n.parentElement), blk = h, bcs = getComputedStyle(blk);
            const innen = blk.clientWidth - parseFloat(bcs.paddingLeft || 0) - parseFloat(bcs.paddingRight || 0);
            const cv = (window.__bvCanvas = window.__bvCanvas || document.createElement('canvas')).getContext('2d');
            cv.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
            const breit = cv.measureText(wort.replace(/\u00ad/g, '')).width + (parseFloat(cs.letterSpacing) || 0) * wort.length;
            if (innen > 0 && breit > innen) erlaubt = true;
          }
          if (!erlaubt) out.push({ art: 'wortumbruch', text: 'Umbruch mitten im Wort „' + wort.replace(/\u00ad/g, '') + '“ ohne Trennstrich in ' + name(h) });
        }
        const top = Math.round(rects[0].top / 4);
        let z = zeilen.find((x) => x.top === top); if (!z) { z = { top, woerter: [] }; zeilen.push(z); }
        z.woerter.push(wort);
      }
    }
    // Bindewort aus einem Buchstaben allein am Zeilenende (z. B. „مهلت‌ها و / درخواست‌ها“, pl „i / …“): gilt in Persisch, Polnisch,
    // Tschechisch als Satzfehler; nur bei mehrzeiligen Überschriften/Reitern
    // Nur kurze Titel (bis 4 Wörter: Überschrift, Reiter). In langen Karten-Titeln steht „و“ am Zeilenende im normalen Fließsatz.
    if (zeilen.length > 1 && zeilen.reduce((n, z) => n + z.woerter.length, 0) <= 4) {
      zeilen.sort((a, b) => a.top - b.top);
      zeilen.slice(0, -1).forEach((z) => { const w = z.woerter[z.woerter.length - 1]; if (BINDE_ENDE.test(w)) out.push({ art: 'wortumbruch', text: 'Bindewort „' + w + '“ allein am Zeilenende in ' + name(h) }); });
      zeilen.forEach((z) => { if (z.woerter.length === 1 && BINDE.test(z.woerter[0])) out.push({ art: 'wortumbruch', text: 'Bindewort „' + z.woerter[0] + '“ allein in einer Zeile in ' + name(h) }); });
    }
  });

  // 4. Überlappende Bedienelemente
  const BED = 'button, a[href], input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=switch], label.chip, .chip';
  const bed = [...document.querySelectorAll(BED)].filter(sichtbar).filter((e) => !(e.tagName === 'INPUT' && ['checkbox', 'radio'].includes(e.type) && e.closest('label')));
  const fest = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const p = getComputedStyle(x).position; if (p === 'fixed' || p === 'sticky') return x; } return null; };
  // Verglichen wird der Kasten ohne Innenabstand (Inhalt): Der Fuß jeder Ergebniskarte (Siegel „Geprüft“, „Auf Deutsch zeigen“) ist gewollt
  // 14 px in den unteren Innenabstand des Karten-Titels gezogen (template.html .karte-fuss), dort liegt kein Text (erster Lauf: 279 Fehlalarme).
  const innen = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e), px = (v) => parseFloat(v) || 0;
    return { left: r.left + px(c.paddingLeft), right: r.right - px(c.paddingRight), top: r.top + px(c.paddingTop), bottom: r.bottom - px(c.paddingBottom) }; };
  const rs = bed.map((e) => ({ e, r: innen(e), f: fest(e) }));
  for (let i = 0; i < rs.length; i++) {
    for (let j = i + 1; j < rs.length; j++) {
      const a = rs[i], b = rs[j];
      if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
      if (a.e.closest('label') && a.e.closest('label') === b.e.closest('label')) continue;
      if (!!a.f !== !!b.f) continue; // feste Leisten gegen Inhalt: unten gesondert (Inhalt kann darunter scrollen)
      const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (x > 2 && y > 2) out.push({ art: 'ueberlappung', text: 'Bedienelemente überlappen: ' + name(a.e) + ' / ' + name(b.e) + ' (' + Math.round(x) + '×' + Math.round(y) + ' px)' });
    }
  }
  // Ganz nach unten gescrollt: Inhalt darf nicht unter festen Leisten (Navigation unten, Kopfleiste) liegen
  if (opt.unten) {
    const leisten = sicht.filter((e) => { const c = getComputedStyle(e); return c.position === 'fixed' && e.getBoundingClientRect().height < window.innerHeight / 2 && e.getBoundingClientRect().bottom >= window.innerHeight - 2; });
    const inhalt = sicht.filter((e) => !fest(e) && (e.matches(BED) || [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())));
    leisten.forEach((l) => {
      const lr = l.getBoundingClientRect();
      inhalt.forEach((e) => {
        if (l.contains(e)) return;
        const r = e.getBoundingClientRect();
        const y = Math.min(r.bottom, lr.bottom) - Math.max(r.top, lr.top), x = Math.min(r.right, lr.right) - Math.max(r.left, lr.left);
        if (y > 2 && x > 2) out.push({ art: 'ueberlappung', text: 'unter der festen Leiste ' + name(l).split(' ')[0] + ' verdeckt (ganz unten gescrollt): ' + name(e) + ' (' + Math.round(y) + ' px von ' + Math.round(r.height) + ')' });
      });
    });
  }

  // 5. Schreibrichtung
  const dir = document.documentElement.getAttribute('dir') || 'ltr';
  const soll = opt.rtl ? 'rtl' : 'ltr';
  if (dir !== soll) out.push({ art: 'richtung', text: 'html dir=' + dir + ', erwartet ' + soll });
  const inh = document.querySelector('#inhalt') || document.body;
  if (getComputedStyle(inh).direction !== soll) out.push({ art: 'richtung', text: 'Inhalt läuft ' + getComputedStyle(inh).direction + ', erwartet ' + soll });
  const nav = [...document.querySelectorAll('#appnav button')].filter(sichtbar);
  if (nav.length >= 2) {
    const l0 = nav[0].getBoundingClientRect().left, l1 = nav[nav.length - 1].getBoundingClientRect().left;
    if (opt.rtl ? l0 < l1 : l0 > l1) out.push({ art: 'richtung', text: 'Leiste unten: erster Reiter steht ' + (opt.rtl ? 'links' : 'rechts') + ', erwartet ' + (opt.rtl ? 'rechts' : 'links') });
  }
  // Überschriften in RTL dürfen nicht fest links ausgerichtet sein (text-align: left statt start)
  if (opt.rtl) document.querySelectorAll('h1, h2, h3, .ans-h, p').forEach((e) => { if (sichtbar(e) && getComputedStyle(e).textAlign === 'left') out.push({ art: 'richtung', text: 'links ausgerichtet trotz rtl: ' + name(e) }); });

  const seen = new Set();
  return out.filter((b) => (seen.has(b.text) ? false : seen.add(b.text)));
}

// ---------- Ansichten ----------
// Hauptansichten der Start-Version (UMFANG=start): Start, Leistungs-Check (mit Beispiel-Haushalt, Karten sichtbar), Briefe,
// Pflegegrad-Start, Fristen und Anträge (Übersicht, Fristen, Meine Anträge), Einstellungen (Übersicht und alle Unterseiten).
const HH = { adults: 2, kids: 2, kidsU6: 1, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: '2400', ek1Netto: '1750', ek2Art: 'rente', ek2Brutto: '700', ek2Netto: '640', miete: '850', plz: '90402', vermoegen: '2000', gebJahr: '1962', pflegegrad: '2', bezug: {} };
const EINST = ['sicher', 'anzeige', 'erinnern', 'fach', 'about'].map((s) => ({ id: 'einst-' + s, hash: 'einst', seite: '#einstListe .zeile[data-seite="' + s + '"]' }));
const ANSICHTEN = (VARIANTE === 'pflege' ? [
  // SoLo Pflege & Rente: Start mit zwei Einstiegen, „Ich brauche selbst Hilfe“ (mit „Was steht mir zu?“, „Pflegegrad“), „Ich pflege einen
  // Angehörigen“ (mit „Hilfen für pflegende Angehörige“), Leistungs-Check, Briefe, Mein Ordner, Einstellungen
  { id: 'start', hash: 'start' },
  { id: 'selbst', hash: 'start', seite: ['#goSelbst'] },
  { id: 'selbst-was', hash: 'start', seite: ['#goSelbst', '#sen-selbst-check'] },
  { id: 'selbst-pflegegrad', hash: 'start', seite: ['#goSelbst', '#sen-selbst-pflege'] },
  { id: 'angeh', hash: 'start', seite: ['#goAngeh'] },
  { id: 'angeh-hilfen', hash: 'start', seite: ['#goAngeh', '#sen-angeh-hilfen'] },
  { id: 'leistungen', hash: 'leistungen', haushalt: true },
  { id: 'briefe', hash: 'briefe' },
  { id: 'ordner', hash: 'ordner' },
  { id: 'ordner-frist-neu', hash: 'ordner', seite: '#orFristNeu' }, // Pflege: Fristen stehen direkt im Ordner; „Frist eintragen“ öffnet die Eingabe
  { id: 'einst', hash: 'einst' },
  ...EINST
] : [
  { id: 'start', hash: 'start' },
  { id: 'leistungen', hash: 'leistungen', haushalt: true },
  { id: 'briefe', hash: 'briefe' },
  { id: 'pflegestart', hash: 'pflegestart' },
  { id: 'ordner', hash: 'ordner' },
  { id: 'ordner-fristen', hash: 'ordner', seite: '#or-fristliste' },
  { id: 'ordner-antraege', hash: 'ordner', seite: '#or-antraege' },
  { id: 'einst', hash: 'einst' },
  ...EINST
]).filter((a) => !arg('ansichten') || arg('ansichten').split(',').includes(a.id));

// ---------- Pixelvergleich (im Browser, ohne zusätzliche Pakete) ----------
async function pixelDiff(page, a, b) {
  return page.evaluate(async ([a, b]) => {
    const lade = (src) => new Promise((ok, f) => { const i = new Image(); i.onload = () => ok(i); i.onerror = f; i.src = src; });
    const [x, y] = await Promise.all([lade(a), lade(b)]);
    const w = Math.max(x.width, y.width), h = Math.max(x.height, y.height);
    const daten = (img) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#f0f'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
    const p = daten(x), q = daten(y);
    let n = 0;
    for (let i = 0; i < p.length; i += 4) if (Math.abs(p[i] - q[i]) > 32 || Math.abs(p[i + 1] - q[i + 1]) > 32 || Math.abs(p[i + 2] - q[i + 2]) > 32) n++;
    return { anteil: n / (w * h), groesse: x.width + '×' + x.height + (x.width !== y.width || x.height !== y.height ? ' (vorher ' + y.width + '×' + y.height + ')' : '') };
  }, ['data:image/png;base64,' + fs.readFileSync(a).toString('base64'), 'data:image/png;base64,' + fs.readFileSync(b).toString('base64')]);
}

// pruefen() und schriftenCss() nutzt auch die Prüfbibliothek (test/pruefbibliothek/seiten.js); der Ablauf läuft nur beim direkten Aufruf.
module.exports = { pruefen, schriftenCss };

if (require.main === module) (async () => {
  const schrift = schriftenCss();
  fs.mkdirSync(path.join(AUS, 'bilder'), { recursive: true });
  const browser = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {});
  const befunde = [], hinweise = [], fehler = [];
  if (schrift.hinweis) hinweise.push({ sprache: '-', breite: '-', ansicht: '-', text: schrift.hinweis });
  let bilder = 0;
  for (const lang of SPRACHEN) {
    for (const breite of BREITEN) {
      const ctx = await browser.newContext({ viewport: { width: breite, height: HOEHE }, deviceScaleFactor: 1, locale: 'de-DE', hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
      await ctx.addInitScript(() => { window.SOLO_TRENNUNG = true; }); // weiche Trennstellen wie beim Nutzer (src/trennung.js)
      await ctx.addInitScript(([lang]) => {
        try {
          if (sessionStorage.getItem('bv.init')) return; // nur beim ersten Laden setzen (Seite wird je Ansicht neu geladen, Zustand je Ansicht unten)
          sessionStorage.setItem('bv.init', '1');
          localStorage.setItem('lotse-lang', lang); localStorage.setItem('lotse.ack', '1');
          localStorage.setItem('lotse.checkWeg', 'alles'); localStorage.setItem('CapacitorStorage.lotse.checkWeg', 'alles');
        } catch (e) {}
      }, [lang]);
      const page = await ctx.newPage();
      const err = []; page.on('pageerror', (e) => err.push(e.message));
      if (KONSOLE) page.on('console', (m) => { if (m.type() === 'error' && !/favicon|net::ERR_FILE_NOT_FOUND/.test(m.text())) err.push('Konsole: ' + m.text().slice(0, 160)); });
      for (const a of ANSICHTEN) {
        const wo = { sprache: lang, breite, ansicht: a.id };
        try {
          await page.goto('about:blank');
          await page.evaluate(() => 0);
          await page.goto(APP + '#' + a.hash);
          await page.evaluate(([hh, mit]) => { try { localStorage.setItem('lotse.state', JSON.stringify(mit ? { s: hh, p: {}, e: true } : { s: {}, p: {} })); } catch (e) {} }, [HH, !!a.haushalt]);
          await page.reload();
          if (schrift.css) await page.addStyleTag({ content: schrift.css });
          await page.evaluate(() => document.fonts.ready);
          await page.waitForTimeout(250);
          let fehlt = '';
          for (const sel of [].concat(a.seite || [])) { // eine Unterseite oder ein Klickweg (Liste)
            const ok = await page.evaluate((sel) => { const b = document.querySelector(sel); if (!b) return false; b.click(); return true; }, sel);
            if (!ok) { fehlt = sel; break; }
            await page.waitForTimeout(200);
          }
          if (fehlt) { hinweise.push({ ...wo, text: 'Unterseite nicht gefunden (' + fehlt + '), übersprungen' }); continue; }
          await page.evaluate(() => window.scrollTo(0, 0));
          const opt = { rtl: RTL.includes(lang), unten: false };
          const oben = await page.evaluate(pruefen, opt);
          await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; const s = document.scrollingElement || document.documentElement; s.scrollTop = s.scrollHeight; });
          await page.waitForTimeout(150);
          const unten = (await page.evaluate(pruefen, { ...opt, unten: true })).filter((b) => b.art === 'ueberlappung' && b.text.startsWith('unter der festen'));
          [...oben, ...unten].forEach((b) => (b.art === 'hinweis' ? hinweise : befunde).push({ ...wo, ...b }));
          if (err.length) { befunde.push({ ...wo, art: 'skriptfehler', text: 'Skriptfehler: ' + err.join('; ').slice(0, 200) }); err.length = 0; }
          if (!OHNE_BILDER) {
            await page.evaluate(() => window.scrollTo(0, 0));
            const datei = `${lang}-${breite}-${a.id}.png`;
            // fixierte Leisten bleiben auf ganzer Seite oben/unten stehen; Bild zeigt die Seite wie beim Scrollen bis ganz unten
            await page.screenshot({ path: path.join(AUS, 'bilder', datei), fullPage: true, animations: 'disabled', caret: 'hide' });
            bilder++;
            const alt = VERGLEICH && path.join(VERGLEICH, datei);
            if (alt && fs.existsSync(alt)) {
              const d = await pixelDiff(page, path.join(AUS, 'bilder', datei), alt);
              if (d.anteil >= HINWEIS_AB) hinweise.push({ ...wo, text: 'Bild geändert gegenüber letztem main-Lauf: ' + (d.anteil * 100).toFixed(1) + ' % der Pixel, ' + d.groesse + ' (' + datei + ')' });
            } else if (VERGLEICH) hinweise.push({ ...wo, text: 'kein Vergleichsbild im letzten main-Lauf (' + datei + ')' });
          }
        } catch (e) {
          fehler.push({ ...wo, text: String(e.message || e).split('\n')[0] });
        }
      }
      await ctx.close();
    }
  }
  await browser.close();

  // ---------- Bericht ----------
  const ARTEN = { ueberlauf: 'Horizontaler Überlauf', abgeschnitten: 'Abgeschnittener Text', wortumbruch: 'Umbruch im Wort / Bindewort', ueberlappung: 'Überlappende Bedienelemente', richtung: 'Schreibrichtung', skriptfehler: 'Skriptfehler' };
  // gleiche Befunde bei 360 und 412 px zusammenfassen
  const gruppen = new Map();
  befunde.forEach((b) => { const k = b.sprache + '|' + b.ansicht + '|' + b.art + '|' + b.text; const g = gruppen.get(k) || { ...b, breiten: [] }; g.breiten.push(b.breite); gruppen.set(k, g); });
  const liste = [...gruppen.values()];
  let md = '# ' + arg('titel', 'Bildvergleich (Prüfung 6)') + '\n\n';
  md += `Stand: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · Datei: dist/${DATEI} · Sprachen: ${SPRACHEN.length} · Breiten: ${BREITEN.join(', ')} px · Ansichten: ${ANSICHTEN.length} · Bilder: ${bilder}\n\n`;
  md += liste.length ? `**${liste.length} Befund(e)**\n\n` : '**Kein Befund.**\n\n';
  const proSprache = SPRACHEN.map((s) => [s, liste.filter((b) => b.sprache === s).length]);
  md += '| Sprache | ' + proSprache.map((x) => x[0]).join(' | ') + ' |\n|---|' + proSprache.map(() => '---').join('|') + '|\n| Befunde | ' + proSprache.map((x) => x[1]).join(' | ') + ' |\n\n';
  if (liste.length) {
    md += '| Sprache | Breite | Ansicht | Art | Befund |\n|---|---|---|---|---|\n';
    liste.slice(0, 300).forEach((b) => { md += `| ${b.sprache} | ${b.breiten.join(', ')} | ${b.ansicht} | ${ARTEN[b.art] || b.art} | ${b.text.replace(/\|/g, '\\|')} |\n`; });
    if (liste.length > 300) md += `\n… und ${liste.length - 300} weitere (befunde.json)\n`;
    md += '\n';
  }
  if (fehler.length) { md += '## Fehler beim Prüfen\n\n'; fehler.forEach((f) => { md += `- ${f.sprache} ${f.breite} ${f.ansicht}: ${f.text}\n`; }); md += '\n'; }
  if (hinweise.length) {
    md += '## Hinweise (kein Befund)\n\n';
    hinweise.slice(0, 120).forEach((h) => { md += `- ${h.sprache} ${h.breite} ${h.ansicht}: ${h.text}\n`; });
    if (hinweise.length > 120) md += `- … und ${hinweise.length - 120} weitere\n`;
    md += '\n';
  }
  md += 'Bilder: Artefakt „bildvergleich-bilder“ dieses Laufs (Dateiname Sprache-Breite-Ansicht.png). Erklärung: docs/PRUEFUNGEN.md, Abschnitt „Bildvergleich“.\n';
  fs.writeFileSync(path.join(AUS, 'bericht.md'), md);
  fs.writeFileSync(path.join(AUS, 'befunde.json'), JSON.stringify({ befunde: liste, hinweise, fehler }, null, 1));
  if (arg('bericht')) fs.writeFileSync(arg('bericht'), md);
  if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify({ befunde: liste, hinweise, fehler }, null, 1));
  console.log(md.split('\n').slice(0, 60).join('\n'));
  process.exit(fehler.length && !liste.length ? 2 : liste.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
