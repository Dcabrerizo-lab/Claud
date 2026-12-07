// „Brief prüfen“ in der App-Sprache (Erweiterungen-Plan Punkt 7, 03.12.2026).
// Die festen Texte des Prüfpakets (erweiterungen/vorschau.html, vorschau.js) stehen dort auf Deutsch. Ist in der App eine andere Sprache
// gewählt, ersetzt dieses Skript die sichtbaren deutschen Texte unter der Wurzel (#v-briefe) durch die Übersetzung.
// Wörterbuch: src/lang/erweiterungen/<Sprache>.json, Schlüssel „ppx.*“ (in I18N wie alle App-Texte, lädt also mit der Sprache).
// Der deutsche Text eines Schlüssels steht in src/lang/erweiterungen/de.json; {1}, {2} … und {datum}, {diff} sind Werte aus dem Programm.
// Gleiche Regeln wie die Einfache Sprache (vorschau.js, PruefpaketEinfach): nur Textknoten, placeholder und aria-label; nie Eingaben,
// nie textarea (Schreiben an Ämter bleiben deutsch und förmlich), nie Elemente mit data-t (übersetzt die App selbst).
// Zurück auf Deutsch stellt alles wieder her. In der Vorschau ohne App (kein I18N) bleibt alles deutsch.
// Texte der Rechen-Module (ppm.*): deutscher Text in Pflege.TEXTE, Nebenkosten.TEXTE, Bescheid*.TEXTE, Übersetzung in src/lang/erw-module/<Sprache>.json.
// SoLo Pflege & Rente: Sie-Fassung des deutschen Texts (vorschau.js, BRIEF_SIE) führt zum selben Schlüssel; Sie-Form der Sprache aus src/lang/sie/erw/.
// Prüfung: test/test-erw-sprachen.js
const PruefpaketSprache = (function () {
  'use strict';
  const I = typeof I18N !== 'undefined' ? I18N : null;
  const norm = (x) => String(x).replace(/\s+/g, ' ').trim();
  // Texte der Rechen-Module (Schlüssel „ppm.*“): Der deutsche Text steht nur im Modul selbst (Pflege.TEXTE, Nebenkosten.TEXTE,
  // Bescheid*.TEXTE), nicht im beim Start geladenen deutschen Wörterbuch. Übersetzungen: src/lang/erw-module/<Sprache>.json
  // (lädt mit der Sprache); src/lang/erw-module/de.json ist nur die Vergleichsfassung für Tests und Übersetzung (test/test-erw-sprachen.js).
  const MODULE = () => [typeof Pflege !== 'undefined' && Pflege, typeof Nebenkosten !== 'undefined' && Nebenkosten, typeof BescheidSGB2 !== 'undefined' && BescheidSGB2,
    typeof BescheidGSA !== 'undefined' && BescheidGSA, typeof BescheidWG !== 'undefined' && BescheidWG, typeof BescheidKiZ !== 'undefined' && BescheidKiZ];
  let genau = null, muster = [], teile = [], quelle = null, klein = null;
  // Deutsche ppx.*-Texte: in der App (Web und Store) nicht im Startskript (Startgröße, scripts/build.js i18nGeteilt), sondern mit jeder
  // Fremdsprache als Objekt „ppx.__de“; in Tests und der Vorschau mit I18N.de (vollständig)
  function deQuelle() {
    if (!I || !I.de) return null;
    if (Object.keys(I.de).some((k) => k.slice(0, 4) === 'ppx.')) return I.de;
    const o = lang !== 'de' && I[lang] && I[lang]['ppx.__de'];
    return o && typeof o === 'object' ? o : null;
  }
  // Verzeichnis deutscher Text → Schlüssel (einmal, beim ersten Bedarf). Quelle: ppx.* (deQuelle) und die Modul-Texte (ppm.*)
  function verzeichnis() {
    if (genau) return;
    const D = deQuelle();
    if (!D) return;
    genau = new Map(); quelle = {}; klein = new Map();
    for (const k of Object.keys(D)) if (k.slice(0, 4) === 'ppx.') quelle[k] = D[k];
    for (const m of MODULE()) if (m && m.TEXTE) Object.assign(quelle, m.TEXTE);
    // SoLo Pflege & Rente: Die Sie-Ebene (vorschau.js, BRIEF_SIE) kann einen deutschen Text schon in Sie-Form gesetzt haben. Auch diese
    // Fassung führt zum Schlüssel; die Übersetzung kommt dann aus src/lang/sie/erw/<Sprache>.json (Sie-Form der Sprache, falls es sie gibt).
    const sie = typeof window !== 'undefined' && window.PruefpaketEinfach && window.PruefpaketEinfach.sieText;
    for (const k of Object.keys(quelle)) {
      const de = norm(quelle[k]), fassungen = [de];
      if (sie) { const s = sie(de); if (s && norm(s) !== de) fassungen.push(norm(s)); }
      for (const v of fassungen) {
        if (/\{\w+\}/.test(v)) {
          const namen = [];
          const re = v.split(/(\{\w+\})/).map((t) => { const m = /^\{(\w+)\}$/.exec(t); if (m) { namen.push(m[1]); return '(.+?)'; } return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('');
          muster.push({ re: new RegExp('^' + re + '$'), namen, k, fest: v.replace(/\{\w+\}/g, '').length });
        } else {
          genau.set(v, k); if (v.split(' ').length >= 3) teile.push([v, k]);
          if (k.slice(0, 4) === 'ppm.') klein.set(v.charAt(0).toLowerCase() + v.slice(1), k); // „Schafft es allein“ wie „schafft es allein“
        }
      }
    }
    teile.sort((x, y) => y[0].length - x[0].length);
    muster.sort((x, y) => y.fest - x.fest); // genauere Muster zuerst („Person {1}: Alter“ vor „Person {1}: {2}“)
  }
  let lang = 'de', L = null;
  const ziel = (k) => { const s = L && L[k]; return typeof s === 'string' && s.trim() && s !== quelle[k] ? s : null; };
  const gross = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  // genau bekannter Text (auch mit großem Anfangsbuchstaben bei Modul-Texten) → Übersetzung oder null
  function bekannt(n) {
    const k = genau.get(n); if (k) return ziel(k);
    const kk = klein.get(n.charAt(0).toLowerCase() + n.slice(1));
    if (kk) { const z = ziel(kk); return z ? (n.charAt(0) === n.charAt(0).toUpperCase() ? gross(z) : z) : null; }
    return null;
  }
  // eingesetzter Wert: selbst ein bekannter Text (z. B. Name eines Bereichs) oder eine Liste bekannter Texte („A, B, C“) → übersetzt
  function wert(w, tiefe) {
    const n = norm(w), e = text(n, tiefe + 1); if (e != null) return e;
    const t = n.split(', '); if (t.length < 2) return w;
    const out = []; let neu = false;
    for (let i = 0; i < t.length;) {
      let j = t.length, z = null;
      for (; j > i; j--) { z = bekannt(t.slice(i, j).join(', ')); if (z) break; }
      if (z) { out.push(z); neu = true; i = j; } else { out.push(t[i]); i++; }
    }
    return neu ? out.join(', ') : w;
  }
  // Satzweise: „A. B. C.“ → längste bekannte Satzfolgen ersetzen (Abkürzungen wie „z. B.“, „Abs.“, „Nr.“ trennen nicht)
  const ABK = /(?:^|\s)(?:z|B|d|h|u|a|Abs|Nr|bzw|ca|vgl|ggf|inkl|ff|S|Ziff|Kap|Art)\.$/;
  function saetze(n) {
    const out = []; let von = 0;
    const re = /[.!?…][“”"]?\s+(?=[A-ZÄÖÜ„(0-9§])/g;
    for (let m = re.exec(n); m; m = re.exec(n)) {
      const bis = m.index + m[0].trimEnd().length, stueck = n.slice(von, bis);
      if (ABK.test(n.slice(Math.max(0, von), m.index + 1)) || /(?:^|\s)\d+\.$/.test(n.slice(von, m.index + 1))) continue;
      out.push(stueck); von = bis + (m[0].length - m[0].trimEnd().length);
    }
    out.push(n.slice(von));
    return out.map((x) => x.trim()).filter(Boolean);
  }
  function satzweise(n, tiefe) {
    const s = saetze(n); if (s.length < 2) return null;
    const out = []; let neu = false;
    for (let i = 0; i < s.length;) {
      let j = s.length, z = null;
      for (; j > i; j--) { z = einzeln(s.slice(i, j).join(' '), tiefe); if (z != null) break; }
      if (z != null) { out.push(z); neu = true; i = j; } else { out.push(s[i]); i++; }
    }
    return neu ? out.join(' ') : null;
  }
  // ganzer Text: genau oder als Muster mit Platzhaltern (eingesetzte Werte werden mitübersetzt)
  function einzeln(n, tiefe) {
    const b = bekannt(n); if (b != null) return b;
    if (genau.has(n)) return null;
    for (const m of muster) {
      const x = m.re.exec(n); if (!x) continue;
      // Vorlage auch dann, wenn sie wie im Deutschen lautet (z. B. englisch „Person {1}: {2}“): die eingesetzten Werte werden übersetzt
      const z = ziel(m.k) || (L && typeof L[m.k] === 'string' && L[m.k].trim() ? L[m.k] : null); if (!z) continue;
      const r = z.replace(/\{(\w+)\}/g, (y, name) => { const i = m.namen.indexOf(name); return i >= 0 ? (tiefe > 4 ? x[i + 1] : wert(x[i + 1], tiefe)) : y; });
      if (r !== n) return r; // sonst (nichts übersetzt) das nächste, weniger genaue Muster versuchen
    }
    return null;
  }
  // Übersetzung eines sichtbaren Texts oder null
  function text(roh, tiefe) {
    if (!L) return null;
    tiefe = tiefe || 0;
    const n = norm(roh); if (!n) return null;
    const e = einzeln(n, tiefe); if (e != null) return e;
    // Kriterium mit Nummer („1.1 Sich im Bett drehen …“, „5.1–5.7 …“): Nummer bleibt, Erklärung übersetzt
    const kr = /^((?:\d\.(?:\d{1,2}|K))(?:–\d\.\d{1,2})?) (.+)$/.exec(n);
    if (kr) { const z = text(kr[2], tiefe + 1); if (z != null) return kr[1] + ' ' + z; }
    // amtlicher Wortlaut mit Erklärung in Klammern („selbständig (schafft es allein)“): bekannter Teil übersetzt, amtlicher bleibt deutsch
    const kl = /^(.+?) \((.+)\)$/.exec(n);
    if (kl) {
      const zi = bekannt(kl[2]); if (zi != null) return kl[1] + ' (' + zi + ')';
      const za = bekannt(kl[1]); if (za != null) return za + ' (' + kl[2] + ')';
      const zk = einzeln('(' + kl[2] + ')', tiefe); if (zk != null) return kl[1] + ' ' + zk; // „Essen (zählt 3-fach)“
    }
    if (tiefe < 3) { const s = satzweise(n, tiefe); if (s != null) return s; }
    // zusammengesetzte Texte (z. B. Frist + Hinweis): bekannte ganze Sätze darin ersetzen
    let r = n;
    for (const [d, kk] of teile) if (r.indexOf(d) >= 0) { const z = ziel(kk); if (z) r = r.split(d).join(z); }
    return r !== n ? r : null;
  }
  const merke = (s) => { if (window.NurDeutsch && window.NurDeutsch.merke) window.NurDeutsch.merke(s); }; // übersetzt: nicht als Deutsch auszeichnen
  const stand = new Map(); // Textknoten oder Element → { orig, neu } bzw. { 'placeholder@': {…} }
  const aus = (el) => !el || el.closest('textarea, script, style, [data-t], [contenteditable="true"], .de-netz, .pp-hk-q'); // .de-netz: deutsche Zeile des Sicherheitsnetzes (src/denetz.js) bleibt deutsch; .pp-hk-q: Zeile aus dem Brief (vorschau.js herkunftZeigen)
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
