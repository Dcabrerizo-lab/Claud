// Rückfall-CSS für ältere WebViews (Store-App; Prüferfund zu PR #359, 14.12.2026; Test test/test-alt-webview.js [alt-webview]).
// Chrome 69 (Android 7–9, kleinste unterstützte WebView) verwirft unbekannte Angaben und – bei unbekannten Selektoren – ganze Regeln.
// Im Emulator sichtbar: kein Seitenrand (max()), Suche/Hilfe über dem Titel (inset-inline-end), Symbole kleben am Text (Flex-gap).
// Diese Datei ergänzt beim App-Build (scripts/build-app.js) Rückfälle, ohne die moderne Darstellung zu ändern:
//  1. in derselben Regel VOR der modernen Angabe (moderne Browser nehmen die spätere Angabe, ältere verwerfen sie und behalten den Rückfall):
//     inset / inset-block → top/right/bottom/left (physisch, in jeder Schreibrichtung gleich);
//     margin-/padding-/border-inline/-block (Kurzform ab Chrome 87) → …-start/…-end (ab Chrome 69); min()/max()/clamp() (ab 79) → fester Wert;
//     color-mix() (ab 111, Safari 16.2) → eine der beiden Farben; overflow-wrap: anywhere (ab 80) → break-word; appearance → -webkit-appearance.
//  2. als Zusatzregel VOR der Originalregel (gleiche Angaben, Selektor ohne neue Funktion; die Originalregel bleibt und gilt in modernen
//     Browsern wie bisher, weil sie später steht und mindestens gleich spezifisch ist): :is(a, b) ausgeschrieben, :not(a, b) → :not(a):not(b),
//     Selektorlisten mit einem unbekannten Teil (sonst fiele die ganze Liste weg) getrennt. Komplexes :not(X) (ab Chrome 88) → :not([data-nx-N])
//     nur mit Klasse css-ohne-notkomplex; js/s0.js setzt data-nx-N an Elemente, auf die X passt (Markierungsregel {--solo-nx: N}).
//     :has(X) (ab Chrome 105, Safari 15.4) → [data-has-N] nur mit Klasse css-ohne-has; s0.js prüft je Subjekt-Element querySelector(X).
//  3. nur mit Erkennungsklasse am <html> (setzt js/s0.js, src/ergaenzung-alt.js; moderne Browser bekommen sie nie):
//     css-ohne-flexgap: Flex-gap (ab 84) als Außenabstand der Kinder, je nach Richtung [data-fg] (setzt s0.js); css-ohne-fv: :focus-visible (ab 86) als :focus;
//     css-ohne-logisch: inset-inline(-start/-end) als left/right, in Rechts-nach-links-Schrift gespiegelt; css-ohne-mathe / css-ohne-colormix: eigene Variablen (--x) mit min/max/clamp/color-mix.
// Ohne Rückfall bleiben nur reine Verfeinerungen (:has(), Unterstreichungs-Abstand, accent-color, backdrop-filter …): Liste im Test.
'use strict';

// ---------- Zerlegen ----------
// Knoten: { typ: 'regel', sel, body } | { typ: 'at', kopf, kinder } (@media, @supports) | { typ: 'roh', text } (Kommentar, @font-face, @keyframes …)
function bisKlammerZu(t, i) { // i zeigt hinter „{“; liefert Index der passenden „}“
  let tiefe = 1;
  for (; i < t.length; i++) {
    const c = t[i];
    if (c === '/' && t[i + 1] === '*') { const e = t.indexOf('*/', i + 2); i = e < 0 ? t.length : e + 1; continue; }
    if (c === '"' || c === "'") { i = stringEnde(t, i); continue; }
    if (c === '{') tiefe++;
    else if (c === '}' && --tiefe === 0) return i;
  }
  return t.length;
}
function stringEnde(t, i) { const q = t[i]; for (i++; i < t.length; i++) { if (t[i] === '\\') { i++; continue; } if (t[i] === q) return i; } return t.length; }
function zerlege(t) {
  const out = []; let i = 0;
  while (i < t.length) {
    const ws = t.slice(i).match(/^\s+/); if (ws) { out.push({ typ: 'roh', text: ws[0] }); i += ws[0].length; continue; }
    if (t.startsWith('/*', i)) { const e = t.indexOf('*/', i + 2); const j = e < 0 ? t.length : e + 2; out.push({ typ: 'roh', text: t.slice(i, j) }); i = j; continue; }
    // Kopf bis „{“ oder „;“ (Texte und Klammern beachten)
    let j = i, tief = 0;
    for (; j < t.length; j++) {
      const c = t[j];
      if (c === '"' || c === "'") { j = stringEnde(t, j); continue; }
      if (c === '(') tief++; else if (c === ')') tief--;
      else if (!tief && (c === '{' || c === ';')) break;
    }
    const kopf = t.slice(i, j);
    if (t[j] === ';' || j >= t.length) { out.push({ typ: 'roh', text: t.slice(i, j + 1) }); i = j + 1; continue; }
    const ende = bisKlammerZu(t, j + 1), body = t.slice(j + 1, ende);
    if (/^@(?:media|supports)\b/i.test(kopf.trim())) out.push({ typ: 'at', kopf, kinder: zerlege(body) });
    else if (/^@/.test(kopf.trim())) out.push({ typ: 'roh', text: t.slice(i, ende + 1) });
    else out.push({ typ: 'regel', sel: kopf, body });
    i = ende + 1;
  }
  return out;
}
function schreibe(knoten) { return knoten.map((k) => k.typ === 'roh' ? k.text : k.typ === 'at' ? k.kopf + '{' + schreibe(k.kinder) + '}' : k.sel + '{' + k.body + '}').join(''); }
// an Trennzeichen auf oberster Ebene teilen (Klammern, Texte)
function teileOben(s, z) {
  const out = []; let tief = 0, ab = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '"' || c === "'") { i = stringEnde(s, i); continue; }
    if (c === '(' || c === '[') tief++; else if (c === ')' || c === ']') tief--;
    else if (c === z && !tief) { out.push(s.slice(ab, i)); ab = i + 1; }
  }
  out.push(s.slice(ab)); return out;
}
function angaben(body) { // [{ prop, wert, wichtig }] (Kommentare entfernt)
  return teileOben(body.replace(/\/\*[\s\S]*?\*\//g, ''), ';').map((d) => {
    const k = d.indexOf(':'); if (k < 0) return null;
    let wert = d.slice(k + 1).trim(); const wichtig = /!\s*important\s*$/i.test(wert); if (wichtig) wert = wert.replace(/\s*!\s*important\s*$/i, '');
    return { prop: d.slice(0, k).trim().toLowerCase(), wert, wichtig };
  }).filter((x) => x && x.prop);
}
const schreibeAngabe = (a) => a.prop + ':' + a.wert + (a.wichtig ? ' !important' : '');

// ---------- Werte ----------
const NEUE_FUNKTION = /\b(?:min|max|clamp)\(|color-mix\(/i;
// min()/max()/clamp() durch einen festen Wert ersetzen (innen zuerst; minmax() bleibt)
function mathe(wert) {
  let alt;
  do {
    alt = wert;
    wert = wert.replace(/(^|[^\w-])(min|max|clamp)\(([^()]*(?:\([^()]*\)[^()]*)*)\)/i, (m, vor, f, innen) => {
      const args = teileOben(innen, ',').map((x) => x.trim());
      let w;
      if (f.toLowerCase() === 'max') w = args.find((x) => !/env\(/i.test(x)) || args[0]; // max(16px, env(safe-area…)) → 16px
      else if (f.toLowerCase() === 'min') w = args.find((x) => !/%/.test(x)) || args[0]; // min(100%, 9.5em) → 9.5em
      else w = args[1] || args[0]; // clamp(min, bevorzugt, max) → bevorzugt
      return vor + w;
    });
  } while (wert !== alt);
  return wert;
}
// color-mix(in srgb, A p%, B) → B; bei B = transparent: A für Rahmen/Schatten, sonst transparent
function farbe(wert, prop) {
  let alt;
  do {
    alt = wert;
    wert = wert.replace(/color-mix\(([^()]*(?:\([^()]*(?:\([^()]*\)[^()]*)*\)[^()]*)*)\)/i, (m, innen) => {
      const a = teileOben(innen, ',').map((x) => x.trim()); if (a.length < 3) return 'transparent';
      const A = a[1].replace(/\s+\d+(?:\.\d+)?%\s*$/, ''), B = a[2].replace(/\s+\d+(?:\.\d+)?%\s*$/, '');
      if (!/^transparent$/i.test(B)) return B;
      return /shadow|border|outline/.test(prop) ? A : 'transparent';
    });
  } while (wert !== alt);
  return wert;
}
function vierWerte(w) { const v = teileOben(w.trim().replace(/\s+/g, ' '), ' ').filter(Boolean); return [v[0], v[1] || v[0], v[2] || v[0], v[3] || v[1] || v[0]]; }
function zweiWerte(w) { const v = teileOben(w.trim().replace(/\s+/g, ' '), ' ').filter(Boolean); return [v[0], v[1] || v[0]]; }

// Rückfall-Angaben für eine Angabe (in derselben Regel davor); rtl: Angaben für die Rechts-nach-links-Zusatzregel
function rueckfall(a) {
  const p = a.prop, w = a.wert, vor = [], ltr = [], rtl = [];
  const mk = (prop, wert) => ({ prop, wert, wichtig: a.wichtig });
  if (p === 'inset') { const [t, r, b, l] = vierWerte(w); vor.push(mk('top', t), mk('right', r), mk('bottom', b), mk('left', l)); }
  else if (p === 'inset-block') { const [s, e] = zweiWerte(w); vor.push(mk('top', s), mk('bottom', e)); }
  else if (p === 'inset-block-start') vor.push(mk('top', w));
  else if (p === 'inset-block-end') vor.push(mk('bottom', w));
  // inset-inline: physische Angaben NICHT in dieselbe Regel (in Rechts-nach-links bliebe „left“ neben inset-inline-start = rechts
  // stehen und änderte die moderne Darstellung), sondern nur in Zusatzregeln mit der Klasse css-ohne-logisch
  else if (p === 'inset-inline') { const [s, e] = zweiWerte(w); ltr.push(mk('left', s), mk('right', e)); rtl.push(mk('right', s), mk('left', e)); }
  else if (p === 'inset-inline-start') { ltr.push(mk('left', w)); rtl.push(mk('right', w), mk('left', 'auto')); }
  else if (p === 'inset-inline-end') { ltr.push(mk('right', w)); rtl.push(mk('left', w), mk('right', 'auto')); }
  else if (/^border-(start|end)-(start|end)-radius$/.test(p)) { // logische Ecken (ab Chrome 89): links/rechts je Schreibrichtung
    const m = /^border-(start|end)-(start|end)-radius$/.exec(p), y = m[1] === 'start' ? 'top' : 'bottom';
    ltr.push(mk('border-' + y + '-' + (m[2] === 'start' ? 'left' : 'right') + '-radius', w));
    rtl.push(mk('border-' + y + '-' + (m[2] === 'start' ? 'right' : 'left') + '-radius', w), mk('border-' + y + '-' + (m[2] === 'start' ? 'left' : 'right') + '-radius', '0'));
  }
  else if (/^(margin|padding|scroll-margin|scroll-padding)-(inline|block)$/.test(p)) { const [s, e] = zweiWerte(w); vor.push(mk(p + '-start', s), mk(p + '-end', e)); }
  else if (/^border-(inline|block)$/.test(p)) vor.push(mk(p + '-start', w), mk(p + '-end', w));
  else if (p === 'overflow-wrap' && /^anywhere$/i.test(w)) vor.push(mk('overflow-wrap', 'break-word'));
  else if (p === 'appearance') vor.push(mk('-webkit-appearance', w)); // ohne Präfix ab Chrome 84
  // Werte mit neuen Funktionen (auch in den eben erzeugten Rückfällen)
  const fest = (x) => { let v = x.wert; if (/\b(?:min|max|clamp)\(/i.test(v)) v = mathe(v); if (/color-mix\(/i.test(v)) v = farbe(v, x.prop); return v === x.wert ? x : mk(x.prop, v); };
  const vor2 = vor.map(fest), ltr2 = ltr.map(fest), rtl2 = rtl.map(fest);
  if (!vor.length && !ltr.length && NEUE_FUNKTION.test(w) && !p.startsWith('--')) {
    const f = fest(a);
    if (f !== a) {
      // width: min(100%, 360px) → width: 100% und max-width: 360px (zusammen wie min(); gilt auch modern, gleiches Ergebnis)
      const mw = p === 'width' && /^min\(\s*100%\s*,\s*([^,()]+)\)$/i.exec(w);
      vor2.push(mw ? mk('width', '100%') : f);
      if (mw) vor2.push(mk('max-width', mw[1].trim()));
    }
  }
  return { vor: vor2, ltr: ltr2, rtl: rtl2 };
}

// ---------- Selektoren ----------
// Pseudoklasse ab Index i („:is(“ …): Inhalt bis zur passenden Klammer
function klammerInhalt(s, i) { let t = 0; for (let j = i; j < s.length; j++) { if (s[j] === '(') t++; else if (s[j] === ')' && --t === 0) return { innen: s.slice(i + 1, j), ende: j + 1 }; } return null; }
const istKomplex = (x) => /[\s>+~]/.test(x.trim()) || /:(?:not|is|where|has)\(/i.test(x); // :not() mit Kombinator oder verschachtelt (ab Chrome 88)
function notKomplex(s) { const re = /:not\(/gi; let m; while ((m = re.exec(s))) { const k = klammerInhalt(s, m.index + 4); if (k && teileOben(k.innen, ',').some(istKomplex)) return true; } return false; }
const SEL_NEU = { test: (s) => /:(?:is|where|has)\(|:focus-visible/i.test(s) || /:not\([^()]*,/i.test(s) || notKomplex(s) };
function gate(sel, klasse) { // Erkennungsklasse am <html> vor den Selektor
  const s = sel.trim();
  if (/^html(?=[.#[:\s>~+]|$)/i.test(s)) return 'html.' + klasse + s.slice(4);
  if (/^:root(?=[.#[:\s>~+]|$)/i.test(s)) return ':root.' + klasse + s.slice(5);
  if (/^\[dir=/.test(s)) return 'html.' + klasse + s; // dir steht am <html>
  return 'html.' + klasse + ' ' + s;
}
function rtlSel(sel) { // nur in Rechts-nach-links-Schrift (dir am <html>) und nur ohne logische Angaben
  const s = sel.trim();
  if (/^html(?=[.#[:\s>~+]|$)/i.test(s)) return 'html.css-ohne-logisch[dir="rtl"]' + s.slice(4);
  if (/^\[dir=/.test(s)) return 'html.css-ohne-logisch' + s; // eigene dir-Angabe am <html> bleibt maßgeblich
  return 'html.css-ohne-logisch[dir="rtl"] ' + s;
}
// :is()/:where() ausschreiben (klammersicher), :not(a, b) → :not(a):not(b); komplexes :not(X) → :not([data-nx-N]) (X markiert s0.js,
// Regel dann nur mit Klasse css-ohne-notkomplex). Liefert [{ sel, nx }] oder null (z. B. :has).
function ohneNeueSel(s, nxNr, hasNr) {
  let liste = [{ sel: s.trim(), nx: false }];
  for (let runde = 0; runde < 8; runde++) {
    let geaendert = false;
    liste = liste.flatMap((x) => {
      // :has(ARGS) bzw. :not(:has(ARGS)) → [data-has-N] bzw. :not([data-has-N]); Subjekt = Selektor bis dahin (markiert s0.js)
      const h = /:not\(:has\(|:has\(/i.exec(x.sel);
      if (h && hasNr) {
        const istNot = /^:not/i.test(h[0]);
        const k = klammerInhalt(x.sel, h.index + h[0].length - 1);
        const aussen = istNot ? klammerInhalt(x.sel, h.index + 4) : k;
        if (k && aussen && (!istNot || aussen.innen.trim() === ':has(' + k.innen + ')') && !/:has\(/i.test(k.innen)) {
          const subjekt = x.sel.slice(0, h.index).trim() || '*';
          if (/[\s>+~]$/.test(x.sel.slice(0, h.index))) return [x]; // „… :has()“ ohne eigenes Subjekt: nicht umgesetzt
          const n = hasNr(subjekt, k.innen.trim());
          geaendert = true;
          return [{ sel: x.sel.slice(0, h.index) + (istNot ? ':not([data-has-' + n + '])' : '[data-has-' + n + ']') + x.sel.slice(aussen.ende), nx: true, has: true }];
        }
      }
      const m = /:(?:is|where)\(/i.exec(x.sel);
      if (m) {
        const k = klammerInhalt(x.sel, m.index + m[0].length - 1); if (!k) return [x];
        geaendert = true;
        return teileOben(k.innen, ',').map((a) => ({ sel: x.sel.slice(0, m.index) + a.trim() + x.sel.slice(k.ende), nx: x.nx, has: x.has }));
      }
      const re = /:not\(/gi; let n;
      while ((n = re.exec(x.sel))) {
        const k = klammerInhalt(x.sel, n.index + 4); if (!k) break;
        const teile = teileOben(k.innen, ',').map((a) => a.trim());
        if (teile.length < 2 && !teile.some(istKomplex)) continue;
        if (teile.some((a) => /:has\(/i.test(a))) return [x];
        geaendert = true;
        const ersatz = teile.map((a) => istKomplex(a) ? ':not([data-nx-' + nxNr(a) + '])' : ':not(' + a + ')').join('');
        return [{ sel: x.sel.slice(0, n.index) + ersatz + x.sel.slice(k.ende), nx: x.nx || teile.some(istKomplex), has: x.has }];
      }
      return [x];
    });
    if (!geaendert) break;
  }
  if (liste.some((x) => SEL_NEU.test(x.sel.replace(/:focus-visible/gi, ''))) || liste.length > 64) return null;
  return liste;
}

// ---------- Gap ----------
function gapWerte(ang) { // { r, c, wichtig } oder null
  let r = null, c = null, wichtig = false;
  ang.forEach((a) => {
    if (a.prop === 'gap') { const [x, y] = zweiWerte(a.wert); r = x; c = y; wichtig = a.wichtig; }
    else if (a.prop === 'row-gap' || a.prop === 'grid-row-gap') { r = a.wert; wichtig = a.wichtig; }
    else if (a.prop === 'column-gap' || a.prop === 'grid-column-gap') { c = a.wert; wichtig = a.wichtig; }
  });
  if (r === null && c === null) return null;
  const n = (v) => (v === null || /^normal$/i.test(v) ? null : v);
  return { r: n(r), c: n(c), wichtig };
}

// ---------- Umformen ----------
function umformen(css) {
  const baum = zerlege(css);
  // Erster Durchgang: Darstellung je Selektor (display, flex-direction, flex-wrap) aus allen Regeln
  const info = new Map();
  (function sammle(knoten) {
    knoten.forEach((k) => {
      if (k.typ === 'at') return sammle(k.kinder);
      if (k.typ !== 'regel') return;
      const ang = angaben(k.body);
      teileOben(k.sel, ',').map((s) => s.trim().replace(/\s+/g, ' ')).forEach((s) => {
        const i = info.get(s) || {};
        ang.forEach((a) => {
          if (a.prop === 'display') { if (/grid/i.test(a.wert)) i.grid = true; if (/flex/i.test(a.wert)) i.flex = true; }
          if (a.prop === 'grid-template-columns' || a.prop === 'grid-template-rows' || a.prop === 'grid-template-areas' || a.prop === 'grid-auto-flow') i.grid = true;
          if (a.prop === 'flex-direction' && /column/i.test(a.wert)) i.spalte = true;
          if (a.prop === 'flex-flow' && /column/i.test(a.wert)) i.spalte = true;
          if ((a.prop === 'flex-wrap' || a.prop === 'flex-flow') && /(^|\s)wrap/i.test(a.wert)) i.umbruch = true;
        });
        info.set(s, i);
      });
    });
  })(baum);

  const stat = { angaben: 0, selektoren: 0, gap: 0, fv: 0, rtl: 0, variablen: 0, nx: 0 };
  const nxListe = new Map(); // komplexer :not-Inhalt → Nummer
  const hasListe = new Map(); // Subjekt + Argumente von :has() → Nummer
  const hasNr = (subjekt, args) => { const k = subjekt + '\u0000' + args.replace(/\s+/g, ' '); if (!hasListe.has(k)) hasListe.set(k, hasListe.size + 1); return hasListe.get(k); };
  const nxNr = (x) => { const k = x.replace(/\s+/g, ' ').trim(); if (!nxListe.has(k)) nxListe.set(k, nxListe.size + 1); return nxListe.get(k); };
  function bearbeite(knoten) {
    const out = [];
    knoten.forEach((k) => {
      if (k.typ === 'at') { out.push({ typ: 'at', kopf: k.kopf, kinder: bearbeite(k.kinder) }); return; }
      if (k.typ !== 'regel') { out.push(k); return; }
      const ang = angaben(k.body), sels = teileOben(k.sel, ',').map((s) => s.trim()).filter(Boolean);
      // Angaben mit Rückfall
      const neu = [], ltr = [], rtl = [], gatVar = { 'css-ohne-mathe': [], 'css-ohne-colormix': [] };
      let geaendert = false;
      ang.forEach((a) => {
        if (a.prop.startsWith('--')) {
          if (/\b(?:min|max|clamp)\(/i.test(a.wert)) gatVar['css-ohne-mathe'].push({ prop: a.prop, wert: mathe(a.wert), wichtig: a.wichtig });
          else if (/color-mix\(/i.test(a.wert)) gatVar['css-ohne-colormix'].push({ prop: a.prop, wert: farbe(a.wert, a.prop), wichtig: a.wichtig });
          neu.push(a); return;
        }
        const r = rueckfall(a);
        if (r.vor.length) { neu.push(...r.vor); geaendert = true; stat.angaben++; }
        ltr.push(...r.ltr); rtl.push(...r.rtl);
        neu.push(a);
      });
      const body = geaendert ? neu.map(schreibeAngabe).join(';') : k.body;
      // Selektoren: unterstützte Teile und ausgeschriebene Fassungen als eigene Regel davor
      const alt = [], gatFv = [], gatNx = [];
      let hatNeu = false;
      sels.forEach((s) => {
        if (!SEL_NEU.test(s)) { alt.push(s); return; }
        hatNeu = true;
        const fv = /:focus-visible/i.test(s);
        const aus = ohneNeueSel(s, nxNr, hasNr);
        if (!aus) return; // z. B. :has(): bewusst ohne Rückfall (Test-Liste)
        aus.forEach((x) => {
          let t = x.sel;
          if (fv) t = gate(t.replace(/:focus-visible/gi, ':focus'), 'css-ohne-fv');
          if (x.nx && /data-nx-/.test(t)) t = gate(t, 'css-ohne-notkomplex');
          if (x.has) t = gate(t, 'css-ohne-has');
          if (fv) gatFv.push(t); else if (x.nx) gatNx.push(t); else alt.push(x.sel);
        });
      });
      if (hatNeu && alt.length) { out.push({ typ: 'regel', sel: alt.join(','), body }); stat.selektoren++; }
      if (gatNx.length) { out.push({ typ: 'regel', sel: gatNx.join(','), body }); stat.selektoren++; }
      if (gatFv.length) { out.push({ typ: 'regel', sel: gatFv.join(','), body }); stat.fv++; }
      out.push({ typ: 'regel', sel: k.sel, body });
      const einfache = hatNeu ? alt.concat(gatNx) : sels; // Selektoren, die ältere Browser verstehen (markierte :not-Fassungen eingeschlossen)
      // Rechts-nach-links für inset-inline
      if (ltr.length && einfache.length) out.push({ typ: 'regel', sel: einfache.map((s) => gate(s, 'css-ohne-logisch')).join(','), body: ltr.map(schreibeAngabe).join(';') });
      if (rtl.length && einfache.length) { out.push({ typ: 'regel', sel: einfache.map(rtlSel).join(','), body: rtl.map(schreibeAngabe).join(';') }); stat.rtl++; }
      // eigene Variablen mit neuen Funktionen
      Object.entries(gatVar).forEach(([kl, liste]) => { if (liste.length && einfache.length) { out.push({ typ: 'regel', sel: einfache.map((s) => gate(s, kl)).join(','), body: liste.map(schreibeAngabe).join(';') }); stat.variablen++; } });
      // Flex-gap als Außenabstand. Die Richtung (Zeile/Spalte/Umbruch) steht oft in anderen Regeln; darum je Richtung eine Regel mit
      // [data-fg="z|s|u"] – das Attribut setzt js/s0.js nur bei fehlendem Flex-gap nach der berechneten flex-direction/flex-wrap.
      const g = gapWerte(ang);
      if (g) {
        const ziele = einfache.filter((s) => {
          if (/::|:(?:before|after)\b/i.test(s)) return false;
          const i = info.get(s.replace(/\s+/g, ' ')) || {};
          return !(i.grid && !i.flex); // reines Grid kann gap seit Chrome 66
        });
        const w = (v) => v + (g.wichtig ? ' !important' : '');
        const regel = (fg, kind, body) => ({ typ: 'regel', sel: ziele.map((s) => gate(s, 'css-ohne-flexgap') + '[data-fg="' + fg + '"] > ' + kind).join(','), body });
        if (ziele.length) {
          if (g.c !== null) out.push(regel('z', '* + *', 'margin-inline-start:' + w(g.c)));
          if (g.r !== null) out.push(regel('s', '* + *', 'margin-block-start:' + w(g.r)));
          const u = [g.c !== null ? 'margin-inline-end:' + w(g.c) : '', g.r !== null ? 'margin-block-end:' + w(g.r) : ''].filter(Boolean).join(';');
          if (u) out.push(regel('u', '*', u));
          stat.gap++;
        }
      }
    });
    return out;
  }
  let erg = schreibe(bearbeite(baum));
  // Markierungsregeln für s0.js: html.css-ohne-notkomplex X { --solo-nx: N } → Elemente, auf die X passt, bekommen data-nx-N
  nxListe.forEach((n, x) => { if (!SEL_NEU.test(x)) erg += '\n' + gate(x, 'css-ohne-notkomplex') + '{--solo-nx:' + n + '}'; });
  // html.css-ohne-has SUBJEKT { --solo-has: N; --solo-has-arg: 'ARGS' } → Elemente des Subjekts mit passendem Nachfahren/Kind bekommen data-has-N
  hasListe.forEach((n, k) => { const [subjekt, args] = k.split('\u0000'); if (!SEL_NEU.test(subjekt)) erg += '\n' + gate(subjekt, 'css-ohne-has') + '{--solo-has:' + n + ";--solo-has-arg:'" + args.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'}"; });
  stat.nx = nxListe.size; stat.has = hasListe.size;
  return { css: erg, stat };
}

// So sähe Chrome 69 die Regeln (für den Test im modernen Browser): verwirft Angaben und Regeln, die Chrome 69 nicht kennt,
// und Flex-gap (dafür setzt der Test die Klasse css-ohne-flexgap; Grid-gap bleibt).
function wieChrome69(css) {
  const baum = zerlege(css);
  const info = new Map();
  (function sammle(knoten) { knoten.forEach((k) => { if (k.typ === 'at') return sammle(k.kinder); if (k.typ !== 'regel') return; const ang = angaben(k.body); teileOben(k.sel, ',').map((s) => s.trim().replace(/\s+/g, ' ')).forEach((s) => { const i = info.get(s) || {}; ang.forEach((a) => { if (a.prop === 'display') { if (/grid/i.test(a.wert)) i.grid = true; if (/flex/i.test(a.wert)) i.flex = true; } if (/^grid-template/.test(a.prop)) i.grid = true; }); info.set(s, i); }); }); })(baum);
  const unbekannt = (a) => /^border-(?:start|end)-(?:start|end)-radius$/.test(a.prop) || /^(inset|inset-inline|inset-block|inset-inline-start|inset-inline-end|inset-block-start|inset-block-end|margin-inline|margin-block|padding-inline|padding-block|border-inline|border-block|scroll-margin-inline|scroll-margin-block)$/.test(a.prop) ||
    NEUE_FUNKTION.test(a.wert) || (a.prop === 'overflow-wrap' && /anywhere/i.test(a.wert));
  function lauf(knoten) {
    return knoten.map((k) => {
      if (k.typ === 'at') return { typ: 'at', kopf: k.kopf, kinder: lauf(k.kinder) };
      if (k.typ !== 'regel') return k;
      if (SEL_NEU.test(k.sel)) return { typ: 'roh', text: '' }; // ganze Regel fällt weg
      const sels = teileOben(k.sel, ',').map((s) => s.trim().replace(/\s+/g, ' '));
      const flexgap = !sels.every((s) => { const i = info.get(s) || {}; return i.grid && !i.flex; });
      const ang = angaben(k.body).filter((a) => !unbekannt(a) && !(flexgap && /^(gap|row-gap|column-gap)$/.test(a.prop)));
      return { typ: 'regel', sel: k.sel, body: ang.map(schreibeAngabe).join(';') };
    });
  }
  return schreibe(lauf(baum));
}

module.exports = { umformen, wieChrome69, zerlege, angaben, teileOben, SEL_NEU, gate, rtlSel };
