#!/usr/bin/env node
// Wie viele Fehler findet die Fallbibliothek? Drei Messungen, Ergebnis in docs/FALLBIBLIOTHEK-ABDECKUNG.md (Auftrag David 12.12.2026:
// „Testbibliothek so anlegen, dass sie möglichst alle Fehler findet“ – messbar machen und verhindern, dass es schlechter wird).
//
//  a) Mutations-Wert: absichtlich eingebaute Fehler, je einzeln in einer temporären Kopie (nie im Arbeitsbaum), danach NUR
//     test/test-fallbibliothek.js. „Gefangen“ = der Test meldet eine neue Abweichung (gegenüber dem Lauf ohne Fehler) oder stürzt ab.
//     Die Zeile „docs/FALLBIBLIOTHEK.md ist aktuell“ zählt nicht (sie ändert sich bei jedem anderen App-Ergebnis, ohne dass ein Fall rot wird).
//     - alt: die Liste M aus tools/mutationstest.js (Quote nur über die Fehler in src/rules.js, die anderen Dateien rechnet die Fallbibliothek nicht)
//     - eigen: automatisch erzeugt aus src/rules.js: jede Zahl der Werte-Tabelle R (ganze Zahl ±1, Kommazahl ×1,1 und ÷1,1) und jeder
//       Vergleich in den Leistungsfunktionen (< ↔ <=, > ↔ >=). Stichprobe mit festem Seed.
//       FB_MUT_ANZAHL (Standard 1500, 0 = alle), FB_MUT_SEED (Standard 20261212). Ein Lauf dauert etwa 0,15 s.
//  b) Grenzen-Inventar: Felder "grenze" und "seite" der Fälle (oder "grenzen": [{ grenze, seite }]) – welche Grenzen haben Fälle auf beiden Seiten.
//  c) Karten-Abdeckung: jede Leistungskarte (R.evaluate) × Einstufung (ja/vielleicht/nein) × Fassung (start/voll/pflege).
//
// Aufruf: node tools/fallbibliothek-abdeckung.js            (alle drei, schreibt die MD, Rückgabe 1 bei Quote unter dem Mindestwert)
//         node tools/fallbibliothek-abdeckung.js --ohne-mutation   (nur b und c, schnell)
// Mindestwerte: test/fallbibliothek/abdeckung-mindest.json (nur nach oben anpassen). b) und c) prüft test/test-fallbibliothek-abdeckung.js
// bei jedem npm test; a) läuft in .github/workflows/fallbibliothek-mutation.yml.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const MINDEST_DATEI = path.join(ROOT, 'test', 'fallbibliothek', 'abdeckung-mindest.json');
const MD_DATEI = path.join(ROOT, 'docs', 'FALLBIBLIOTHEK-ABDECKUNG.md');
const STUFEN = ['ja', 'vielleicht', 'nein'];
const STUFE_WORT = { ja: 'wahrscheinlich', vielleicht: 'möglich', nein: 'unwahrscheinlich' };

// ---------- b) Grenzen-Inventar ----------
// Seite einer Grenze: unter (darunter), auf (genau darauf), ueber (darüber)
const SEITEN = { unter: 'unter', unterhalb: 'unter', darunter: 'unter', 'knapp unter': 'unter', auf: 'auf', genau: 'auf', 'genau auf': 'auf', an: 'auf',
  'über': 'ueber', ueber: 'ueber', oberhalb: 'ueber', 'darüber': 'ueber', 'knapp über': 'ueber' };
const SEITE_WORT = { unter: 'darunter', auf: 'genau darauf', ueber: 'darüber' };
const seiteNorm = (s) => SEITEN[String(s || '').trim().toLowerCase()] || null;

// Grenzangaben eines Falls: [{ grenze, seite (normiert oder null), roh }]
function grenzenDesFalls(f) {
  const liste = [];
  if (typeof f.grenze === 'string') liste.push({ grenze: f.grenze.trim(), roh: f.seite });
  else if (Array.isArray(f.grenze)) f.grenze.forEach((g, i) => liste.push({ grenze: String(g).trim(), roh: Array.isArray(f.seite) ? f.seite[i] : f.seite }));
  for (const g of Array.isArray(f.grenzen) ? f.grenzen : []) if (g && typeof g.grenze === 'string') liste.push({ grenze: g.grenze.trim(), roh: g.seite });
  return liste.map((g) => ({ grenze: g.grenze, roh: g.roh, seite: seiteNorm(g.roh) }));
}

function grenzenInventar(faelle) {
  const je = {}; // grenze -> { unter: [ids], auf: [ids], ueber: [ids] }
  const ungueltig = [], ohneName = [];
  for (const f of faelle) {
    const gs = grenzenDesFalls(f);
    if (!gs.length && f.grenzfall) ohneName.push(f.id);
    for (const g of gs) {
      if (!g.grenze || !g.seite) { ungueltig.push(f.id + ': grenze „' + g.grenze + '“, seite „' + g.roh + '“'); continue; }
      je[g.grenze] = je[g.grenze] || { unter: [], auf: [], ueber: [] };
      je[g.grenze][g.seite].push(f.id);
    }
  }
  const zeilen = Object.keys(je).sort().map((g) => {
    const s = je[g], seiten = ['unter', 'auf', 'ueber'].filter((x) => s[x].length);
    return { grenze: g, unter: s.unter, auf: s.auf, ueber: s.ueber, beide: seiten.length >= 2, fehlt: ['unter', 'auf', 'ueber'].filter((x) => !s[x].length) };
  });
  return { zeilen, mitFall: zeilen.length, beideSeiten: zeilen.filter((z) => z.beide).length, ungueltig, ohneName };
}

// ---------- c) Karten-Abdeckung ----------
function kartenAbdeckung(P, erg, heute) {
  const R = require(path.join(ROOT, 'src', 'rules.js'));
  const karten = R.evaluate({ adults: 1, kids: 0, young: 0, bezug: {} }).results.map((r) => r.id);
  const pflegeKarten = new Set([...P.VK.karten, ...P.VK.kinder]);
  const gilt = (fa, id) => fa !== 'pflege' || pflegeKarten.has(id);
  const zelle = {}; // fa|id|stufe -> [Fall-Ids]
  for (const x of erg) {
    const f = x.fall;
    if (!f.eingaben) continue;
    const out = R.evaluate(Object.assign({ heute }, f.eingaben));
    const lv = {}; out.results.forEach((r) => { lv[r.id] = r.level; });
    for (const id of Object.keys(f.erwartet)) {
      if (id === 'pflegegrad' || !x.je[id] || !x.je[id].ok || !STUFEN.includes(lv[id])) continue;
      for (const fa of P.FASSUNGEN) {
        if (!P.sichtbar(fa, f.eingaben, id)) continue;
        const k = fa + '|' + id + '|' + lv[id];
        (zelle[k] = zelle[k] || []).push(f.id);
      }
    }
  }
  const je = {};
  for (const fa of P.FASSUNGEN) {
    const moeglich = karten.filter((id) => gilt(fa, id)).length * STUFEN.length;
    const gedeckt = Object.keys(zelle).filter((k) => k.startsWith(fa + '|')).length;
    je[fa] = { moeglich, gedeckt, quote: moeglich ? Math.round(1000 * gedeckt / moeglich) / 10 : 0 };
  }
  return { karten, zelle, je, gilt };
}

// ---------- a) Mutationen ----------
// Liste M aus tools/mutationstest.js ([Name, alt, neu, Datei]); mutationstest.js startet beim require keinen Lauf
const altMutationen = () => require('./mutationstest.js').M.map((m) => ({ quelle: 'alt', name: m[0], alt: m[1], neu: m[2], datei: m[3] || 'src/rules.js' }));

function zahlText(v) { return String(Math.round(v * 1e6) / 1e6); }

// Eigene Mutationen aus src/rules.js (acorn kommt mit eslint; nur zum Lesen des Codes)
function eigeneMutationen(src) {
  const acorn = require('acorn');
  const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script', locations: true });
  const kinder = (n) => {
    const out = [];
    for (const k of Object.keys(n)) {
      if (k === 'loc') continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach((c) => c && typeof c.type === 'string' && out.push(c));
      else if (v && typeof v.type === 'string') out.push(v);
    }
    return out;
  };
  let Rnode = null;
  const finde = (n) => { if (Rnode) return; if (n.type === 'VariableDeclarator' && n.id.name === 'R' && n.init && n.init.type === 'ObjectExpression') { Rnode = n.init; return; } kinder(n).forEach(finde); };
  finde(ast);
  if (!Rnode) throw new Error('src/rules.js: Werte-Tabelle „const R = { … }“ nicht gefunden');
  const zeile = (pos) => src.slice(0, pos).split('\n').length;
  const code = (pos) => src.split('\n')[zeile(pos) - 1].trim().slice(0, 110);
  const liste = [];
  // Zahlen der Tabelle R mit Pfad (z. B. R.kiz.wohnAllein[3])
  const zahlen = (n, pfad) => {
    if (n.type === 'Property') {
      const k = n.key.type === 'Identifier' ? n.key.name : String(n.key.value);
      if (!n.computed && n.value) zahlen(n.value, pfad + '.' + k);
      return;
    }
    if (n.type === 'ArrayExpression') { n.elements.forEach((e, i) => e && zahlen(e, pfad + '[' + i + ']')); return; }
    if (n.type === 'Literal' && typeof n.value === 'number') {
      // ganze Zahl: ±1 (Grenze genau getroffen?) und ab 10 zusätzlich ×1,1 gerundet (Betrag spürbar falsch); Kommazahl: ×1,1 und ÷1,1
      const v = n.value, neu = [];
      if (Number.isInteger(v)) {
        if (v === 0) neu.push([1, 'Wert ±1']); else neu.push([v + 1, 'Wert ±1'], [v - 1, 'Wert ±1']);
        if (Math.abs(v) >= 10) neu.push([Math.round(v * 1.1), 'Wert ×1,1']);
      } else neu.push([v * 1.1, 'Wert ×1,1'], [v / 1.1, 'Wert ×1,1']);
      for (const [w, art] of neu) {
        liste.push({ quelle: 'eigen', art, start: n.start, ende: n.end, neuText: zahlText(w), zeile: zeile(n.start),
          name: pfad + ': ' + n.raw + ' → ' + zahlText(w), bereich: pfad.split(/[.[]/)[1] });
      }
      return;
    }
    if (n.type === 'UnaryExpression' && n.argument.type === 'Literal') return; // negative Zahlen: selten, ausgelassen
    kinder(n).forEach((c) => zahlen(c, pfad));
  };
  Rnode.properties.forEach((p) => zahlen(p, 'R'));
  // Vergleiche außerhalb der Tabelle, mit Name der umgebenden Funktion
  const DREH = { '<': '<=', '<=': '<', '>': '>=', '>=': '>' };
  const ops = (n, fn) => {
    if (n.start >= Rnode.start && n.end <= Rnode.end) return;
    let name = fn;
    if ((n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression') && n.id) name = n.id.name;
    if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier' && n.init && /Function/.test(n.init.type)) name = n.id.name;
    if (n.type === 'Property' && n.key && n.key.type === 'Identifier' && n.value && /Function/.test(n.value.type)) name = n.key.name;
    if (n.type === 'BinaryExpression' && DREH[n.operator]) {
      const zw = src.slice(n.left.end, n.right.start), m = /(<=|>=|<|>)/.exec(zw);
      if (m && m[1] === n.operator) {
        const start = n.left.end + m.index;
        liste.push({ quelle: 'eigen', art: 'Vergleich', start, ende: start + n.operator.length, neuText: DREH[n.operator], zeile: zeile(start),
          name: (name || '?') + ': ' + n.operator + ' → ' + DREH[n.operator] + ' in „' + code(start) + '“', bereich: name || '?' });
      }
    }
    kinder(n).forEach((c) => ops(c, name));
  };
  ops(ast, null);
  return liste;
}

// Stichprobe mit festem Seed: je Fehler ein Hashwert aus Seed und Name (FNV-1a), die kleinsten N Werte gewinnen.
// So bleibt die Auswahl fast gleich, wenn in src/rules.js Zeilen dazukommen (Position egal), und die Quote schwankt nicht zufällig.
function stichprobe(liste, anzahl, seed) {
  if (!(anzahl > 0) || anzahl >= liste.length) return liste.slice();
  const hash = (t) => { let h = (2166136261 ^ seed) >>> 0; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const mitH = liste.map((m, i) => [hash(m.name + '#' + (m.neuText || '')), i]);
  mitH.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  return mitH.slice(0, anzahl).map((x) => x[1]).sort((x, y) => x - y).map((i) => liste[i]);
}

// FAIL-Zeilen des Tests als Schlüssel (Text vor „ – “, damit geänderte Zahlen in einer schon roten Zeile nicht als neu zählen)
const IGNORIERT = /docs\/FALLBIBLIOTHEK\.md/;
function lauf(tmp) {
  const r = spawnSync(process.execPath, ['test/test-fallbibliothek.js'], { cwd: tmp, encoding: 'utf8', timeout: 30000 });
  const aus = (r.stdout || '') + (r.stderr || '');
  const fails = new Set(aus.split('\n').filter((z) => z.startsWith('FAIL ')).map((z) => z.split(' – ')[0]).filter((z) => !IGNORIERT.test(z)));
  const fertig = /Prüfungen FEHLGESCHLAGEN|Referenzfälle bestanden/.test(aus);
  return { fails, absturz: !fertig || r.signal || r.error ? (r.error ? 'Zeitüberschreitung' : 'Absturz') : null };
}

function mutationsMessung(log) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fb-mut-'));
  try {
    for (const d of ['src', 'erweiterungen', 'scripts', 'test/fallbibliothek']) fs.cpSync(path.join(ROOT, d), path.join(tmp, d), { recursive: true });
    for (const f of ['test/test-fallbibliothek.js', 'tools/fallbibliothek-liste.js', 'docs/FALLBIBLIOTHEK.md', 'package.json']) {
      fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true });
      fs.copyFileSync(path.join(ROOT, f), path.join(tmp, f));
    }
    if (fs.existsSync(path.join(ROOT, 'node_modules'))) fs.symlinkSync(fs.realpathSync(path.join(ROOT, 'node_modules')), path.join(tmp, 'node_modules'));
    const grund = lauf(tmp);
    if (grund.absturz) throw new Error('test/test-fallbibliothek.js läuft in der Kopie ohne Fehler nicht durch (' + grund.absturz + ')');
    const orig = {};
    const lies = (datei) => (orig[datei] = orig[datei] || (fs.existsSync(path.join(ROOT, datei)) ? fs.readFileSync(path.join(ROOT, datei), 'utf8') : null));
    const pruefe = (datei, neu) => {
      fs.writeFileSync(path.join(tmp, datei), neu);
      const r = lauf(tmp);
      fs.writeFileSync(path.join(tmp, datei), orig[datei]);
      if (r.absturz) return { gefangen: true, von: r.absturz };
      const neuRot = [...r.fails].filter((z) => !grund.fails.has(z));
      return { gefangen: neuRot.length > 0, von: neuRot.length ? neuRot[0].replace(/^FAIL \[fallbibliothek\] /, '').slice(0, 90) : '' };
    };
    // alt
    const alt = [];
    for (const m of altMutationen()) {
      const o = lies(m.datei);
      if (m.datei !== 'src/rules.js' || o == null) { alt.push(Object.assign(m, { status: 'nicht zuständig' })); continue; }
      if (o.split(m.alt).length !== 2) { alt.push(Object.assign(m, { status: 'ungültig' })); continue; }
      const r = pruefe(m.datei, o.replace(m.alt, () => m.neu));
      alt.push(Object.assign(m, { status: r.gefangen ? 'gefangen' : 'überlebt', von: r.von, zeile: o.slice(0, o.indexOf(m.alt)).split('\n').length }));
    }
    log('alt: ' + alt.filter((m) => m.status === 'gefangen').length + ' von ' + alt.filter((m) => /gefangen|überlebt/.test(m.status)).length + ' gefangen');
    // eigen
    const src = lies('src/rules.js');
    const alle = eigeneMutationen(src);
    const anzahl = process.env.FB_MUT_ANZAHL != null ? Number(process.env.FB_MUT_ANZAHL) : 1500;
    const seed = process.env.FB_MUT_SEED != null ? Number(process.env.FB_MUT_SEED) : 20261212;
    const auswahl = stichprobe(alle, anzahl, seed);
    let i = 0;
    for (const m of auswahl) {
      const r = pruefe('src/rules.js', src.slice(0, m.start) + m.neuText + src.slice(m.ende));
      m.status = r.gefangen ? 'gefangen' : 'überlebt'; m.von = r.von;
      if (++i % 200 === 0) log('eigen: ' + i + ' von ' + auswahl.length);
    }
    return { alt, eigen: auswahl, kandidaten: { gesamt: alle.length, werte: alle.filter((m) => m.art !== 'Vergleich').length, vergleiche: alle.filter((m) => m.art === 'Vergleich').length }, anzahl, seed };
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

const quote = (liste) => {
  const z = liste.filter((m) => m.status === 'gefangen' || m.status === 'überlebt');
  const g = z.filter((m) => m.status === 'gefangen').length;
  return { gefangen: g, gesamt: z.length, prozent: z.length ? Math.round(1000 * g / z.length) / 10 : 0 };
};

// ---------- Messung b) und c) zusammen ----------
function messeFaelle() {
  const P = require('../test/fallbibliothek/pruefe.js');
  const D = P.daten();
  const erg = P.pruefeAlle({ daten: D });
  return { P, D, erg, grenzen: grenzenInventar(D.faelle), karten: kartenAbdeckung(P, erg, D.rechentag) };
}

const leseMindest = () => JSON.parse(fs.readFileSync(MINDEST_DATEI, 'utf8'));

// ---------- Bericht ----------
const zelle = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const pz = (x) => String(x).replace('.', ',') + ' %';

function erzeugeMd(f, mut, mindest, dauer) {
  const { P, D, grenzen, karten } = f;
  const z = [];
  z.push('# Fallbibliothek – wie viele Fehler findet sie?');
  z.push('');
  z.push('> Erzeugt von `node tools/fallbibliothek-abdeckung.js` – nicht von Hand ändern. Fälle: ' + D.faelle.length + ' (Stand ' + D.stand + ').');
  z.push('');
  z.push('**Kurz erklärt:** Wir bauen absichtlich kleine Fehler in die Rechenregeln ein (eine Zahl um 1 verändert, „kleiner“ statt „kleiner oder gleich“ …) und schauen, ob die Fallbibliothek es merkt. ' +
    'Jeder Fehler, den sie nicht merkt („überlebt“), zeigt eine Lücke: Dafür fehlt ein Fall. Dazu zählen wir, welche Grenzen von beiden Seiten geprüft sind und welche Leistungskarte mit welcher Einstufung in welcher Fassung vorkommt.');
  z.push('');
  z.push('## Übersicht');
  z.push('');
  z.push('| Messung | Heute | Mindestwert | |');
  z.push('|---|---|---|---|');
  if (mut) {
    const qa = quote(mut.alt), qe = quote(mut.eigen);
    z.push('| Eingebaute Fehler aus dem Mutationstest (`tools/mutationstest.js`, nur `src/rules.js`) gefangen | ' + qa.gefangen + ' von ' + qa.gesamt + ' = **' + pz(qa.prozent) + '** | ' + pz(mindest.mutation.altQuoteMin) + ' | ' + (qa.prozent >= mindest.mutation.altQuoteMin ? 'ok' : '**zu niedrig**') + ' |');
    z.push('| Automatisch erzeugte Fehler (Werte ±1/×1,1, Vergleiche gedreht) gefangen | ' + qe.gefangen + ' von ' + qe.gesamt + ' = **' + pz(qe.prozent) + '** | ' + pz(mindest.mutation.eigenQuoteMin) + ' | ' + (qe.prozent >= mindest.mutation.eigenQuoteMin ? 'ok' : '**zu niedrig**') + ' |');
  } else z.push('| Eingebaute Fehler | nicht gemessen (Aufruf mit `--ohne-mutation`) | | |');
  z.push('| Grenzen mit mindestens einem Fall | ' + grenzen.mitFall + ' | ' + mindest.grenzen.mitFall + ' | |');
  z.push('| Grenzen mit Fällen auf beiden Seiten | ' + grenzen.beideSeiten + ' | ' + mindest.grenzen.beideSeiten + ' | |');
  for (const fa of P.FASSUNGEN) {
    const k = karten.je[fa];
    z.push('| Karte × Einstufung abgedeckt: ' + P.NAME[fa] + ' | ' + k.gedeckt + ' von ' + k.moeglich + ' = ' + pz(k.quote) + ' | ' + mindest.karten[fa] + ' | |');
  }
  z.push('');
  z.push('Regel: **Jede überlebende Mutation wird ein Fall** (mit Beleg von außen, siehe `docs/PRUEFUNGEN.md`, Abschnitt „Fallbibliothek“). Mindestwerte stehen in `test/fallbibliothek/abdeckung-mindest.json` und werden nur erhöht.');
  z.push('');
  if (mut) {
    z.push('## a) Eingebaute Fehler');
    z.push('');
    z.push('Lauf: ' + mut.eigen.length + ' von ' + mut.kandidaten.gesamt + ' möglichen eigenen Fehlern (' + mut.kandidaten.werte + ' Wert-Änderungen, ' + mut.kandidaten.vergleiche + ' Vergleiche; Stichprobe Seed ' + mut.seed + ', `FB_MUT_ANZAHL=' + mut.anzahl + '`)' + (dauer ? ', Dauer ' + Math.round(dauer) + ' s' : '') + '.');
    z.push('');
    z.push('| Art der eigenen Fehler | gefangen | geprüft | Quote |');
    z.push('|---|---|---|---|');
    for (const art of ['Wert ±1', 'Wert ×1,1', 'Vergleich']) { const q = quote(mut.eigen.filter((m) => m.art === art)); z.push('| ' + art + ' | ' + q.gefangen + ' | ' + q.gesamt + ' | ' + pz(q.prozent) + ' |'); }
    z.push('');
    z.push('„Wert ±1“ fällt oft nur auf, wenn ein Fall genau auf der Grenze liegt; bei Beträgen mit Toleranz (z. B. ± 10 €) bleibt er unbemerkt. ' +
      '„Wert ×1,1“ zeigt, ob ein Wert überhaupt von einem Fall berührt wird.');
    z.push('Nicht jede überlebende Mutation ist eine echte Lücke: Manche Werte nutzt die App nur in Texten oder erst ab 2027, manche Vergleiche ändern das Ergebnis nie (z. B. `x > 0` bei ganzen Beträgen über 0). Solche Zeilen beim Abarbeiten kurz begründen.');
    z.push('');
    z.push('### Überlebende je Bereich (eigene Fehler)');
    z.push('');
    const ber = {};
    for (const m of mut.eigen) { const b = ber[m.bereich] = ber[m.bereich] || [0, 0]; b[1]++; if (m.status === 'überlebt') b[0]++; }
    z.push('| Bereich (Tabelle R bzw. Funktion) | überlebt | geprüft |');
    z.push('|---|---|---|');
    Object.entries(ber).sort((a, b) => b[1][0] - a[1][0] || a[0].localeCompare(b[0])).forEach(([b, v]) => z.push('| ' + zelle(b) + ' | ' + v[0] + ' | ' + v[1] + ' |'));
    z.push('');
    z.push('### Überlebende Fehler aus dem Mutationstest');
    z.push('');
    const ua = mut.alt.filter((m) => m.status === 'überlebt');
    if (!ua.length) z.push('Keine.');
    else { z.push('| Zeile `src/rules.js` | Fehler |'); z.push('|---|---|'); ua.forEach((m) => z.push('| ' + m.zeile + ' | ' + zelle(m.name) + ' |')); }
    const nz = mut.alt.filter((m) => m.status !== 'gefangen' && m.status !== 'überlebt');
    if (nz.length) { z.push(''); z.push('Nicht gezählt: ' + nz.map((m) => zelle(m.name) + ' (' + m.status + (m.datei !== 'src/rules.js' ? ', ' + m.datei : '') + ')').join('; ') + '.'); }
    z.push('');
    z.push('### Überlebende eigene Fehler');
    z.push('');
    const ue = mut.eigen.filter((m) => m.status === 'überlebt');
    if (!ue.length) z.push('Keine.');
    else { z.push('| Zeile `src/rules.js` | Art | Fehler |'); z.push('|---|---|---|'); ue.forEach((m) => z.push('| ' + m.zeile + ' | ' + m.art + ' | ' + zelle(m.name) + ' |')); }
    z.push('');
  }
  z.push('## b) Grenzen');
  z.push('');
  z.push('Je Fall die Felder `"grenze"` (kurzer Name, z. B. „KiZ Mindesteinkommen Paar“) und `"seite"` (`unter`, `auf` oder `über`); mehrere Grenzen: `"grenzen": [{ "grenze": …, "seite": … }]`. ' +
    'Eine Grenze ist erst gut geprüft, wenn es Fälle auf beiden Seiten gibt (am besten genau darauf und knapp daneben).');
  z.push('');
  if (!grenzen.zeilen.length) z.push('Noch kein Fall mit Feld „grenze“.');
  else {
    z.push('| Grenze | darunter | genau darauf | darüber | beide Seiten |');
    z.push('|---|---|---|---|---|');
    grenzen.zeilen.forEach((g) => z.push('| ' + zelle(g.grenze) + ' | ' + (g.unter.join(', ') || '–') + ' | ' + (g.auf.join(', ') || '–') + ' | ' + (g.ueber.join(', ') || '–') + ' | ' + (g.beide ? 'ja' : '**nein**, fehlt: ' + g.fehlt.map((x) => SEITE_WORT[x]).join(', ')) + ' |'));
  }
  if (grenzen.ohneName.length) { z.push(''); z.push('Grenzfälle ohne Feld „grenze“ (nur Freitext „grenzfall“): ' + grenzen.ohneName.join(', ') + '.'); }
  if (grenzen.ungueltig.length) { z.push(''); z.push('Ungültige Angaben: ' + grenzen.ungueltig.map(zelle).join('; ') + '.'); }
  z.push('');
  z.push('## c) Leistungskarten × Einstufung × Fassung');
  z.push('');
  z.push('Zelle: Fälle, in denen die App für diese Karte diese Einstufung zeigt und der Sollwert stimmt. **Lücke** = kein Fall, – = Karte gibt es in dieser Fassung nicht.');
  z.push('Start-Version und Vollversion zeigen dieselben Karten (siehe `test/fallbibliothek/pruefe.js`), deshalb sind ihre Spalten gleich.');
  z.push('');
  const kopf = ['Karte'];
  for (const fa of P.FASSUNGEN) for (const s of STUFEN) kopf.push(fa[0].toUpperCase() + ' ' + STUFE_WORT[s].slice(0, 6) + '.');
  z.push('| ' + kopf.join(' | ') + ' |');
  z.push('|' + kopf.map(() => '---').join('|') + '|');
  for (const id of karten.karten) {
    const t = [zelle((P.LEISTUNG[id] || id) + ' (' + id + ')')];
    for (const fa of P.FASSUNGEN) for (const s of STUFEN) {
      if (!karten.gilt(fa, id)) { t.push('–'); continue; }
      const ids = karten.zelle[fa + '|' + id + '|' + s];
      t.push(ids ? ids.join(', ') : '**Lücke**');
    }
    z.push('| ' + t.join(' | ') + ' |');
  }
  z.push('');
  z.push('S = Start-Version, V = Vollversion, P = SoLo Pflege & Rente; wahrsc. = wahrscheinlich, möglic. = möglich, unwahr. = unwahrscheinlich.');
  z.push('');
  return z.join('\n');
}

function main() {
  const ohne = process.argv.includes('--ohne-mutation');
  const t0 = Date.now();
  const mindest = leseMindest();
  const f = messeFaelle();
  const mut = ohne ? null : mutationsMessung((x) => console.log(x));
  const dauer = (Date.now() - t0) / 1000;
  const md = erzeugeMd(f, mut, mindest, ohne ? 0 : dauer);
  fs.writeFileSync(process.env.FB_ABDECKUNG_AUS || MD_DATEI, md + '\n');
  console.log('Geschrieben: ' + path.relative(ROOT, process.env.FB_ABDECKUNG_AUS || MD_DATEI) + ' (' + Math.round(dauer) + ' s)');
  for (const fa of f.P.FASSUNGEN) console.log('Karten ' + fa + ': ' + f.karten.je[fa].gedeckt + '/' + f.karten.je[fa].moeglich);
  console.log('Grenzen: ' + f.grenzen.mitFall + ' mit Fall, ' + f.grenzen.beideSeiten + ' mit beiden Seiten');
  if (!mut) return 0;
  const qa = quote(mut.alt), qe = quote(mut.eigen);
  for (const m of mut.alt.filter((x) => x.status === 'überlebt')) console.log('::warning::Fallbibliothek: überlebt (Mutationstest, src/rules.js Zeile ' + m.zeile + '): ' + m.name);
  for (const m of mut.eigen.filter((x) => x.status === 'überlebt')) console.log('ÜBERLEBT src/rules.js:' + m.zeile + ' ' + m.name);
  console.log('Mutationstest-Fehler gefangen: ' + qa.gefangen + '/' + qa.gesamt + ' = ' + pz(qa.prozent) + ' (Mindestwert ' + pz(mindest.mutation.altQuoteMin) + ')');
  console.log('Eigene Fehler gefangen: ' + qe.gefangen + '/' + qe.gesamt + ' = ' + pz(qe.prozent) + ' (Mindestwert ' + pz(mindest.mutation.eigenQuoteMin) + ')');
  let rot = 0;
  if (qa.prozent < mindest.mutation.altQuoteMin) { rot++; console.log('::error::Fallbibliothek fängt weniger Fehler aus dem Mutationstest als der Mindestwert'); }
  if (qe.prozent < mindest.mutation.eigenQuoteMin) { rot++; console.log('::error::Fallbibliothek fängt weniger eigene Fehler als der Mindestwert'); }
  if (!rot && (qa.prozent >= mindest.mutation.altQuoteMin + 2 || qe.prozent >= mindest.mutation.eigenQuoteMin + 2)) console.log('Hinweis: Mindestwerte in test/fallbibliothek/abdeckung-mindest.json können erhöht werden.');
  return rot ? 1 : 0;
}

module.exports = { grenzenInventar, grenzenDesFalls, seiteNorm, kartenAbdeckung, messeFaelle, leseMindest, eigeneMutationen, altMutationen, stichprobe, STUFEN, MINDEST_DATEI };
if (require.main === module) process.exit(main());
