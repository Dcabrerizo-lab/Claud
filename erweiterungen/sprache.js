// „Brief prüfen“ in der App-Sprache (Erweiterungen-Plan Punkt 7, 03.12.2026).
// Die festen Texte des Prüfpakets (erweiterungen/vorschau.html, vorschau.js) stehen dort auf Deutsch. Ist in der App eine andere Sprache
// gewählt, ersetzt dieses Skript die sichtbaren deutschen Texte unter der Wurzel (#v-briefe) durch die Übersetzung.
// Wörterbuch: src/lang/erweiterungen/<Sprache>.json, Schlüssel „ppx.*“ (in I18N wie alle App-Texte, lädt also mit der Sprache).
// Der deutsche Text eines Schlüssels steht in src/lang/erweiterungen/de.json; {1}, {2} … und {datum}, {diff} sind Werte aus dem Programm.
// Gleiche Regeln wie die Einfache Sprache (vorschau.js, PruefpaketEinfach): nur Textknoten, placeholder und aria-label; nie Eingaben,
// nie textarea (Schreiben an Ämter bleiben deutsch und förmlich), nie Elemente mit data-t (übersetzt die App selbst).
// Zurück auf Deutsch stellt alles wieder her. In der Vorschau ohne App (kein I18N) bleibt alles deutsch.
// Prüfung: test/test-erw-sprachen.js
const PruefpaketSprache = (function () {
  'use strict';
  const I = typeof I18N !== 'undefined' ? I18N : null;
  const norm = (x) => String(x).replace(/\s+/g, ' ').trim();
  let genau = null, muster = [], teile = [], deO = null;
  // Deutsche ppx.*-Texte: in der App (Web und Store) nicht im Startskript (Startgröße, scripts/build.js i18nGeteilt), sondern mit jeder
  // Fremdsprache als Objekt „ppx.__de“; in Tests und der Vorschau mit I18N.de (vollständig)
  function deQuelle() {
    if (!I || !I.de) return null;
    if (Object.keys(I.de).some((k) => k.slice(0, 4) === 'ppx.')) return I.de;
    const o = lang !== 'de' && I[lang] && I[lang]['ppx.__de'];
    return o && typeof o === 'object' ? o : null;
  }
  // Verzeichnis deutscher Text → Schlüssel (einmal, beim ersten Bedarf)
  function verzeichnis() {
    if (genau) return;
    const D = deQuelle();
    if (!D) return;
    deO = D; genau = new Map();
    for (const k of Object.keys(D)) {
      if (k.slice(0, 4) !== 'ppx.') continue;
      const v = norm(D[k]);
      if (/\{\w+\}/.test(v)) {
        const namen = [];
        const re = v.split(/(\{\w+\})/).map((t) => { const m = /^\{(\w+)\}$/.exec(t); if (m) { namen.push(m[1]); return '(.+?)'; } return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('');
        muster.push({ re: new RegExp('^' + re + '$'), namen, k, fest: v.replace(/\{\w+\}/g, '').length });
      } else { genau.set(v, k); if (v.split(' ').length >= 3) teile.push([v, k]); }
    }
    teile.sort((x, y) => y[0].length - x[0].length);
    muster.sort((x, y) => y.fest - x.fest); // genauere Muster zuerst („Person {1}: Alter“ vor „Person {1}: {2}“)
  }
  let lang = 'de', L = null;
  const ziel = (k) => { const s = L && L[k]; return typeof s === 'string' && s.trim() && s !== (deO || I.de)[k] ? s : null; };
  // Übersetzung eines sichtbaren Texts oder null
  function text(roh) {
    if (!L) return null;
    const n = norm(roh); if (!n) return null;
    const k = genau.get(n);
    if (k) return ziel(k);
    for (const m of muster) {
      const x = m.re.exec(n); if (!x) continue;
      // Vorlage auch dann, wenn sie wie im Deutschen lautet (z. B. englisch „Person {1}: {2}“): die eingesetzten Werte werden übersetzt
      const z = ziel(m.k) || (L && typeof L[m.k] === 'string' && L[m.k].trim() ? L[m.k] : null); if (!z) return null;
      // eingesetzte Werte, die selbst ein bekannter Text sind (z. B. Name eines Bereichs), ebenfalls übersetzen
      const wert = (w) => { const kk = genau.get(norm(w)); return (kk && ziel(kk)) || w; };
      const r = z.replace(/\{(\w+)\}/g, (y, name) => { const i = m.namen.indexOf(name); return i >= 0 ? wert(x[i + 1]) : y; });
      return r !== n ? r : null;
    }
    // zusammengesetzte Texte (z. B. Frist + Hinweis): bekannte ganze Sätze darin ersetzen
    let r = n;
    for (const [d, kk] of teile) if (r.indexOf(d) >= 0) { const z = ziel(kk); if (z) r = r.split(d).join(z); }
    return r !== n ? r : null;
  }
  const merke = (s) => { if (window.NurDeutsch && window.NurDeutsch.merke) window.NurDeutsch.merke(s); }; // übersetzt: nicht als Deutsch auszeichnen
  const stand = new Map(); // Textknoten oder Element → { orig, neu } bzw. { 'placeholder@': {…} }
  const aus = (el) => !el || el.closest('textarea, script, style, [data-t], [contenteditable="true"], .de-netz'); // .de-netz: deutsche Zeile des Sicherheitsnetzes (src/denetz.js) bleibt deutsch
  function knoten(n) {
    if (n.nodeType === 3) {
      if (aus(n.parentElement)) return;
      const alt = stand.get(n); if (alt && n.nodeValue === alt.neu) return;
      const e = text(n.nodeValue); if (e == null) return;
      const m = /^(\s*)[\s\S]*?(\s*)$/.exec(n.nodeValue), neu = m[1] + e + m[2];
      stand.set(n, { orig: n.nodeValue, neu }); merke(e); n.nodeValue = neu;
      return;
    }
    if (n.nodeType !== 1 || aus(n)) return;
    for (const el of [n, ...n.querySelectorAll('[placeholder], [aria-label]')]) for (const a of ['placeholder', 'aria-label']) {
      if (!el.hasAttribute(a) || aus(el)) continue;
      const schl = a + '@', st = (stand.get(el) || {})[schl];
      if (st && el.getAttribute(a) === st.neu) continue;
      const e = text(el.getAttribute(a)); if (e == null) continue;
      const o = stand.get(el) || {}; o[schl] = { orig: el.getAttribute(a), neu: e }; stand.set(el, o); merke(e); el.setAttribute(a, e);
    }
    const w = document.createTreeWalker(n, 4); for (let t = w.nextNode(); t; t = w.nextNode()) knoten(t);
  }
  function zurueck() {
    for (const [k, v] of stand) {
      if (k.nodeType === 3) { if (k.nodeValue === v.neu) k.nodeValue = v.orig; continue; }
      for (const schl of Object.keys(v)) { const a = schl.slice(0, -1); if (k.getAttribute(a) === v[schl].neu) k.setAttribute(a, v[schl].orig); }
    }
    stand.clear();
  }
  let mo = null;
  // l: App-Sprache, wurzel: Bereich „Brief prüfen“. Deutsch oder Sprache ohne Wörterbuch: alles deutsch
  function setze(l, wurzel) {
    if (mo) { mo.disconnect(); mo = null; }
    zurueck();
    lang = l || 'de';
    verzeichnis();
    L = I && genau && lang !== 'de' && I[lang] ? I[lang] : null;
    if (!L || !wurzel) { L = null; return; }
    knoten(wurzel);
    mo = new MutationObserver((liste) => { for (const r of liste) { if (r.type === 'childList') r.addedNodes.forEach(knoten); else knoten(r.target); } });
    mo.observe(wurzel, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label'] });
  }
  return { setze, text: (x) => (L ? text(x) || x : x), aktiv: () => !!L, sprache: () => lang };
})();
if (typeof window !== 'undefined') window.PruefpaketSprache = PruefpaketSprache;
