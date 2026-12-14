#!/usr/bin/env node
// Layout-Wächter (Qualitätstor Punkt 8, Auftrag David 13.12.2026; Marke [layout]).
// Jede Seite der Seitenkarte (test/pruefbibliothek/oberflaeche-karte.json + Zusatzseiten, wie oberflaeche-seiten.js) in den Einstellungen,
// die die übrigen Seiten-Prüfungen NICHT abdecken:
//   pb-seiten (CI):      390 px, Deutsch, Schrift 100 %
//   pb-schwer (sonntags): 320 px; 390 px 200 %; 390 px Arabisch; Einfache Sprache
//   layout (hier):       Handy 360 px (100/200 %), Tablet 768 px (Deutsch 100 %, Arabisch 200 %), PC 1280 px (100/200 %),
//                        Handy 390 px Arabisch 200 %, Handy 360 px Arabisch 100 %  – je Fassung Start, Voll, Pflege
// Prüft je Seite automatisch:
//   - kein seitliches Scrollen der Seite, nichts ragt über den Rand        (tools/bildvergleich.js pruefen, Art ueberlauf)
//   - kein abgeschnittener Text (overflow hidden/Ellipse an Überschrift, Knopf, Reiter)  (bildvergleich, Art abgeschnitten)
//   - NEU: Text ohne Umbruch läuft aus seinem Kasten (white-space nowrap/pre, scrollWidth > clientWidth, overflow sichtbar)
//   - Bedienelemente überlappen sich nicht                                 (bildvergleich, Art ueberlappung)
//   - NEU: Textzeilen überlappen sich nicht (Text auf Text bzw. Text unter einem Knopf; gemessen an den Zeilen-Rechtecken der Textknoten)
//   - nichts unter festen Leisten verdeckt (oben und ganz unten gescrollt) (seiten.js pruefeSeite verdeckt + bildvergleich)
//   - Bedienziele ≥ 44×44 px, Pflege ≥ 48×48 px                            (seiten.js pruefeSeite tippziel)
//   - NEU: Schriftgrößen aus der festen Stufenliste (CSS-Variablen --fs-* in :root, src/template.html, und die Grundschrift); bei 200 %
//          wachsen die Stufen mit (rem). Text kleiner als die kleinste Stufe = Befund; Größen zwischen den Stufen und Abstände außerhalb
//          --sp-* = Hinweis (Warnliste; erster Lauf: viele em-Größen an Pfeilen und Pflege-Überschriften, keine Lesbarkeitsfolge).
//   - Schreibrichtung bei Arabisch (bildvergleich, Art richtung), Skriptfehler
// Bekannte Funde: test/pruefbibliothek/oberflaeche-bekannte-funde.json mit "test": "layout" (gelb); neuer Fund = rot.
// Aufruf: node test/test-layout-waechter.js [start,voll,pflege]   Umgebung: LW_EINSTELLUNGEN=h360,pc1280 (Auswahl), PB_SEITEN, PB_MAX,
//         PB_AUS (JSON-Ergebnis), BROWSER (webkit|firefox). Laufzeit je Fassung und Einstellung etwa 1–3 min (CI: .github/workflows/layout-waechter.yml).
// Rückgabe 0 grün/gelb, 1 rot, 2 Werkzeugfehler.
/* global window, document, getComputedStyle, NodeFilter */
'use strict';
const P = require('./pruefbibliothek/seiten.js');
const FS = P.fassungenAusArgs(process.argv.slice(2));

const EINSTELLUNGEN = [
  { id: 'h360', opt: { breite: 360, hoehe: 760, sprache: 'de' } },
  { id: 'h360-200', opt: { breite: 360, hoehe: 760, sprache: 'de', schrift200: true } },
  { id: 'h360-ar', opt: { breite: 360, hoehe: 760, sprache: 'ar' } },
  { id: 'h390-ar-200', opt: { breite: 390, hoehe: 800, sprache: 'ar', schrift200: true } },
  { id: 't768', opt: { breite: 768, hoehe: 1024, sprache: 'de' } },
  { id: 't768-ar-200', opt: { breite: 768, hoehe: 1024, sprache: 'ar', schrift200: true } },
  { id: 'pc1280', opt: { breite: 1280, hoehe: 800, sprache: 'de' } },
  { id: 'pc1280-200', opt: { breite: 1280, hoehe: 800, sprache: 'de', schrift200: true } }
].filter((e) => !process.env.LW_EINSTELLUNGEN || process.env.LW_EINSTELLUNGEN.split(',').includes(e.id));

// ---------- neue Prüfungen in der Seite ----------
// opt: { selbsttest } – Rückgabe [{art, text}] bzw. { funde, hinweise }
function layoutPruefen() {
  const funde = [], hinweise = [];
  const L = window.__fvLage ? window.__fvLage() : {};
  let wurzel = document.body;
  if (L.blatt) { const b = L.blatt[0] === '.' ? document.querySelector(L.blatt) : document.getElementById(L.blatt); if (b) wurzel = b; }
  const versteckt = (e) => {
    for (let x = e; x && x !== document.documentElement; x = x.parentElement) {
      const c = getComputedStyle(x);
      if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return true;
      if ((c.clip && c.clip !== 'auto' && c.position === 'absolute') || c.clipPath === 'inset(50%)') return true;
    }
    return !!e.closest('[hidden], [inert], dialog:not([open]), .vh, .sr-only, .visually-hidden');
  };
  const sichtbar = (e) => { const r = e.getBoundingClientRect(); return r.width > 0.5 && r.height > 0.5 && (!e.checkVisibility || e.checkVisibility({ contentVisibilityAuto: true, opacityProperty: true, visibilityProperty: true })) && !versteckt(e); };
  const name = (e) => { const t = (e.innerText || e.textContent || '').replace(/­/g, '').trim().replace(/\s+/g, ' ').slice(0, 40); return e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '') + (t ? ' „' + t + '“' : ''); };
  const fest = (e) => { for (let x = e; x && x !== document.body; x = x.parentElement) { const p = getComputedStyle(x).position; if (p === 'fixed' || p === 'sticky') return x; } return null; };
  const inScroller = (e) => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x).overflowX; if (c === 'auto' || c === 'scroll') return true; } return false; };
  const AUS = 'script, style, textarea, pre, code, svg, canvas, select, option, .mappe-text, #mappeBody';

  const clipCache = new Map();
  const clipVon = (e) => {
    if (clipCache.has(e)) return clipCache.get(e);
    let c = { left: -1e9, right: 1e9, top: -1e9, bottom: 1e9 };
    for (let x = e; x && x !== document.body && x !== document.documentElement; x = x.parentElement) {
      const cs = getComputedStyle(x);
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') {
        const r = x.getBoundingClientRect();
        if (cs.overflowX !== 'visible') { c.left = Math.max(c.left, r.left); c.right = Math.min(c.right, r.right); }
        if (cs.overflowY !== 'visible') { c.top = Math.max(c.top, r.top); c.bottom = Math.min(c.bottom, r.bottom); }
      }
      if (cs.position === 'fixed') break;
    }
    clipCache.set(e, c);
    return c;
  };
  // Textknoten mit ihren Zeilen-Rechtecken (Range.getClientRects), je Element gesammelt
  const stuecke = [];
  const walker = document.createTreeWalker(wurzel, NodeFilter.SHOW_TEXT);
  const rng = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.data.replace(/[\s­​]/g, '')) continue;
    const el = n.parentElement;
    if (!el || el.closest(AUS) || !sichtbar(el)) continue;
    rng.selectNodeContents(n);
    // Zeilen-Rechtecke enthalten auch Text, den ein Vorfahr mit overflow hidden/clip abschneidet (gewollt gekürzt mit „…“): auf die
    // sichtbare Fläche der Vorfahren zuschneiden (erster Lauf 13.12.2026: Fehlalarme „…“-Unterzeilen unter dem Pfeil, Ergebnis-Leiste)
    const cl = clipVon(el);
    [...rng.getClientRects()].forEach((r0) => {
      const r = { left: Math.max(r0.left, cl.left), right: Math.min(r0.right, cl.right), top: Math.max(r0.top, cl.top), bottom: Math.min(r0.bottom, cl.bottom) };
      r.width = r.right - r.left; r.height = r.bottom - r.top;
      if (r.width > 1 && r.height > 1) stuecke.push({ el, r, f: fest(el) });
    });
  }
  // 1. Text auf Text: Zeilen verschiedener Elemente überlappen (mehr als 3 px in beide Richtungen, mindestens 30 % der kleineren Höhe)
  stuecke.sort((a, b) => a.r.top - b.r.top);
  const gemeldet = new Set();
  for (let i = 0; i < stuecke.length; i++) {
    const a = stuecke[i];
    for (let j = i + 1; j < stuecke.length && stuecke[j].r.top < a.r.bottom; j++) {
      const b = stuecke[j];
      if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el)) continue;
      if (!!a.f !== !!b.f) continue; // feste Leisten gegen Inhalt: Art „verdeckt“
      const x = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left), y = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (x > 3 && y > 3 && y > 0.3 * Math.min(a.r.height, b.r.height)) {
        const k = name(a.el) + '|' + name(b.el);
        if (gemeldet.has(k)) continue; gemeldet.add(k);
        funde.push({ art: 'text-ueberlappung', text: 'Text überlappt: ' + name(a.el) + ' / ' + name(b.el) + ' (' + Math.round(x) + '×' + Math.round(y) + ' px)' });
      }
    }
  }
  // 2. Text ohne Umbruch läuft sichtbar aus seinem Kasten (nowrap/pre, overflow sichtbar)
  [...wurzel.querySelectorAll('*')].forEach((e) => {
    if (e.closest(AUS) || inScroller(e)) return;
    const c = getComputedStyle(e);
    if (!/nowrap|pre/.test(c.whiteSpace) || c.display === 'inline' || c.display === 'contents') return;
    if (['hidden', 'clip', 'auto', 'scroll'].includes(c.overflowX)) return; // abgeschnitten prüft bildvergleich
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || !sichtbar(e)) return;
    if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0) funde.push({ art: 'nowrap', text: 'Text ohne Umbruch ragt aus dem Kasten: ' + name(e) + ' [Inhalt ' + e.scrollWidth + ' px, Kasten ' + e.clientWidth + ' px]' });
  });
  // 3. Schriftstufen (--fs-*) und Abstände (--sp-*) aus :root
  const probe = document.createElement('div'); document.body.appendChild(probe);
  const wert = (v, eig) => { probe.style[eig] = 'var(' + v + ')'; const x = parseFloat(getComputedStyle(probe)[eig]); probe.style[eig] = ''; return x; };
  const vars = new Set();
  for (const sh of document.styleSheets) { let r; try { r = sh.cssRules; } catch (e) { continue; } for (const ru of r) if (ru.selectorText && /:root/.test(ru.selectorText)) for (const p of ru.style) if (/^--(fs|sp)-/.test(p)) vars.add(p); }
  const stufen = [...vars].filter((v) => v.startsWith('--fs-')).map((v) => wert(v, 'fontSize')).filter((x) => !isNaN(x));
  const abst = [...vars].filter((v) => v.startsWith('--sp-')).map((v) => wert(v, 'marginTop')).filter((x) => !isNaN(x));
  probe.remove();
  const basis = [parseFloat(getComputedStyle(document.documentElement).fontSize), parseFloat(getComputedStyle(document.body).fontSize)];
  const erlaubt = stufen.concat(basis);
  const fsGesehen = new Set();
  // Befund: Text mit Buchstaben/Ziffern KLEINER als die kleinste Stufe (--fs-xs). Größen zwischen den Stufen (z. B. 1.05em an Pfeilen,
  // Überschriften der Pflege-Fassung) sind Hinweise (Warnliste): erster Lauf 13.12.2026 gut 30 solche Werte je Fassung, meist em-Größen.
  // Schwelle absolut: kleinste Stufe bei Schrift 100 % (Grundschrift des Browsers 16 px), 5 % Spielraum (z. B. 0.85em = 13,6 px).
  // Bei 200 % zählen fest in px gesetzte Größen (Leiste unten, Ergebnis-Leiste) nicht als Befund: Die Android-App vergrößert auch px
  // (WebView textZoom); in der Simulation mit html { font-size: 200% } wachsen nur rem/em. Sie stehen in der Warnliste.
  const faktor = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
  const kleinste = Math.min.apply(null, stufen) / faktor * 0.95;
  if (stufen.length) new Set(stuecke.map((s) => s.el)).forEach((e) => {
    const v = parseFloat(getComputedStyle(e).fontSize);
    if (erlaubt.some((x) => Math.abs(x - v) <= 0.6)) return;
    if (!/[\p{L}\p{N}]/u.test(e.textContent || '')) return; // Pfeile, Zeichen
    const k = (e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '')) + ' ' + Math.round(v * 10) / 10 + ' px';
    if (fsGesehen.has(k)) return; fsGesehen.add(k);
    if (v < kleinste) funde.push({ art: 'schriftstufe', text: 'Schrift kleiner als die kleinste Stufe --fs-xs (unter ' + Math.round(kleinste * 10) / 10 + ' px): ' + k + ' (' + name(e).split(' ')[0] + ')' });
    else hinweise.push({ art: 'schriftstufe', text: 'Schriftgröße zwischen den Stufen --fs-*: ' + k });
  });
  if (abst.length) {
    const sp = new Set();
    [...wurzel.querySelectorAll('.card, section, .btns, .zeile, fieldset')].filter(sichtbar).forEach((e) => {
      const c = getComputedStyle(e);
      ['rowGap', 'columnGap'].forEach((g) => { const v = parseFloat(c[g]); if (v > 0 && !abst.some((x) => Math.abs(x - v) <= 0.6)) sp.add(g + ' ' + Math.round(v) + ' px in ' + name(e).split(' ')[0]); });
    });
    sp.forEach((x) => hinweise.push({ art: 'abstand', text: 'Abstand nicht aus --sp-*: ' + x }));
  }
  return { funde, hinweise };
}

(async () => {
  const t0 = Date.now();
  P.pruefeDist(FS);
  const sm = P.sammler('layout', 'Layout-Wächter (360/768/1280 px × Schrift 100/200 % × Deutsch/Arabisch)' + (P.ENGINE !== 'chromium' ? ' – ' + P.ENGINE : ''));
  const browser = await P.starte();
  const QUELLE = layoutPruefen.toString();
  let selbst = false;
  for (const f of FS) {
    const F = P.FASSUNGEN[f];
    for (const E of EINSTELLUNGEN) {
      const t1 = Date.now();
      let s = await P.sitzung(browser, f, E.opt);
      const liste = P.seiten(f);
      let n = 0, weg = 0;
      for (const seite of liste) {
        const wo = E.id + ' › ' + seite.seite;
        let r = await P.geheZuUmweg(s, seite).catch((e) => ({ ok: false, grund: 'Werkzeugfehler: ' + String(e.message || e).split('\n')[0] }));
        // Absturz des Fensters (z. B. Speicher): neues Fenster, einmal wiederholen – sonst wären alle folgenden Seiten „nicht erreichbar“
        if (!r.ok && /crash|closed|Target/i.test(r.grund)) {
          await s.ctx.close().catch(() => {});
          s = await P.sitzung(browser, f, E.opt);
          r = await P.geheZuUmweg(s, seite).catch((e) => ({ ok: false, grund: 'Werkzeugfehler: ' + String(e.message || e).split('\n')[0] }));
        }
        if (!r.ok) { weg++; sm.hinweis(f, wo, 'karte', 'Seite in dieser Einstellung nicht erreichbar (' + r.grund + ')'); continue; }
        n++;
        const tag = (b) => Object.assign({}, b, { text: '[' + E.id + '] ' + b.text });
        // vorhandene Prüfungen: Tippziele und verdeckt (pruefeSeite), Überlauf/abgeschnitten/Bedien-Überlappung/Richtung (bildvergleich)
        await s.page.evaluate((a) => { window.__pbPruefe = new Function('return (' + a[0] + ')')(); window.__lwPruefe = new Function('return (' + a[1] + ')')(); }, [P.pruefeSeite.toString(), QUELLE]);
        const e = await s.page.evaluate((o) => window.__pbPruefe(o), { tipp: F.tipp, anrede: F.anrede, sprache: E.opt.sprache, fach: [], startseite: true });
        e.funde.filter((b) => b.art === 'tippziel' || b.art === 'verdeckt').forEach((b) => sm.fund(f, wo, tag(b)));
        const lw = await s.page.evaluate(() => window.__lwPruefe());
        lw.funde.forEach((b) => sm.fund(f, wo, tag(b)));
        lw.hinweise.forEach((b) => sm.hinweis(f, wo, b.art, b.text));
        (await P.bild(s)).forEach((b) => {
          if (b.art === 'hinweis' || b.art === 'wortumbruch') return; // Wortumbruch: pb-seiten/pb-schwer
          if (r.umweg && b.art === 'richtung') { sm.hinweis(f, wo, 'richtung', '[' + E.id + '] nach Sprachwechsel auf der Seite: ' + b.text); return; }
          sm.fund(f, wo, tag(b));
        });
        if (s.fehler.length) { [...new Set(s.fehler)].forEach((x) => sm.fund(f, wo, { art: 'fehler', text: '[' + E.id + '] ' + x })); s.fehler.length = 0; }
        // Selbsttest einmal je Lauf: eingebaute Fehler (Text auf Text, nowrap-Überlauf, Schrift 13 px) müssen erkannt werden
        if (!selbst) {
          selbst = true;
          const st = await s.page.evaluate(() => {
            const box = document.createElement('div'); box.id = 'lw-selbsttest';
            box.innerHTML = '<div style="position:relative;height:40px"><span style="position:absolute;top:0;left:0;font-size:var(--fs-s)">Erster Text hier</span><span style="position:absolute;top:4px;left:6px;font-size:var(--fs-s)">Zweiter Text drüber</span></div>' +
              '<div style="white-space:nowrap;width:40px;font-size:var(--fs-s)">Ein sehr langer Text ohne Umbruch</div><p style="font-size:9px">Kleine Schrift</p>';
            const L = window.__fvLage(); let w = document.body; if (L.blatt) { const b = L.blatt[0] === '.' ? document.querySelector(L.blatt) : document.getElementById(L.blatt); if (b) w = b; }
            w.prepend(box);
            const arten = window.__lwPruefe().funde.map((b) => b.art);
            box.remove();
            return arten;
          }).catch((x) => ['Fehler ' + x.message]);
          const fehlt = ['text-ueberlappung', 'nowrap', 'schriftstufe'].filter((a) => !st.includes(a));
          if (fehlt.length) sm.fund(f, wo, { art: 'selbsttest', text: 'Selbsttest: eingebaute Fehler nicht erkannt: ' + fehlt.join(', ') });
          sm.lauf('Selbsttest ' + (fehlt.length ? 'FEHLGESCHLAGEN (' + fehlt.join(', ') + ')' : 'bestanden') + ' (Text auf Text, Text ohne Umbruch, Schrift außerhalb der Stufen)');
        }
      }
      // Einzelne Seiten können in einer Einstellung anders heißen (Klickweg auf Deutsch, Umweg); fehlt mehr als jede zehnte, prüft der Lauf nichts
      if (weg > Math.max(2, liste.length / 10)) sm.fund(f, E.id, { art: 'werkzeug', text: '[' + E.id + '] ' + weg + ' von ' + liste.length + ' Seiten nicht erreichbar – Lauf prüft zu wenig (Karte veraltet oder Browser abgestürzt)' });
      [...new Set(s.netz)].forEach((u) => sm.fund(f, '-', { art: 'netz', text: 'Anfrage ins Netz: ' + u }));
      await s.ctx.close();
      const zl = F.name + ' [' + E.id + ']: ' + n + ' von ' + liste.length + ' Seiten in ' + P.zeit(t1);
      sm.lauf(zl); console.log('… ' + zl);
    }
    if (EINSTELLUNGEN.length === 8) sm.gelaufen(f);
  }
  await browser.close();
  sm.lauf('Gesamtdauer ' + P.zeit(t0));
  process.exit(sm.ende());
})().catch((e) => { console.error(e); process.exit(2); });
