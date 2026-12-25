#!/usr/bin/env node
// Landkarte aller Funktionen und Abläufe mit Abdeckung durch Tests (Vorgabe David 13.12.2026: „Wie kann man sicher sein, dass wirklich alle
// Fehler gefunden werden?“; Qualitätstor Punkt 1: Landkarte zu 100 % mit Test). Teil der Prüfbibliothek (docs/PRUEFBIBLIOTHEK.md).
//
// 1. Funktionen: automatisch aus den fertigen Builds (dist/sozialleistungslotse.html, solo-start.html, solo-pflege.html; fehlt eine Datei
//    oder ist sie älter als src/, wird dieselbe Fassung im Speicher gebaut: scripts/build.js render) und dem Quelltext, je Fassung:
//    Ansichten (src/app.js ANSICHTEN, Abschnitte v-…), Unterseiten (.unterseite[data-seite]), Startkacheln (.start-raster), Knöpfe/Links/
//    Formularfelder mit id aus dem Markup, dynamisch erzeugte Bedienelemente (ids per Regex aus src/*.js und erweiterungen/*.js), Briefarten
//    (BRIEFE, BRIEFE_UNTER, VAR_BRIEFE), Leistungen/Karten (test/karten.js; Pflege: VAR_KARTEN) und Brief-Erweiterungen (erweiterungen/*.js).
//    Ausgeblendete Bereiche einer Fassung (Start: Geld und Schulden, Ich ziehe aus; Pflege: dieselben und die var-aus-Kacheln) zählen dort nicht.
// 2. Abdeckung: Eine Funktion gilt als getestet, wenn ihre id bzw. ihr Schlüssel in mindestens einer Testdatei vorkommt, die wirklich läuft
//    (test/listen/*.txt, npm-Skripte aus ci.yml, Workflows; dazu test/pruefbibliothek/*.js und alles, was diese Dateien aus test/ und tools/
//    per require laden). Gesucht wird nach Zeichenketten und Selektoren ('id', "id", #id; Präfix-ids wie 'ant-' + i über den Präfix).
//    Allgemeine Klicktests (Zufall, Klick-Vollabdeckung) nennen keine ids und zählen daher nicht – sie prüfen „stürzt nicht ab“, nicht die Funktion.
// 3. Abläufe: docs/ABLAEUFE.md (Tabelle mit fester Spalte „Test“: Testmarke [marke] oder Datei test/….js, optional „(voll)“ = nur diese
//    Fassungen; „fehlt“ = kein Test am Stück). Ein Ablauf ist je Fassung abgedeckt, wenn eine genannte Marke bzw. Datei in einem laufenden Test steht.
//
// Aufruf: node tools/landkarte.js                  Kurzbericht auf der Konsole
//         node tools/landkarte.js --schreiben      docs/LANDKARTE.md und test/pruefbibliothek/landkarte.json neu schreiben
//         node tools/landkarte.js --md f --json f  in andere Dateien schreiben (Test)
//         node tools/landkarte.js --json-aus       Ergebnis als JSON auf die Konsole
// Rückgabe 0 (die Abdeckung meldet nur). SCHWELLE unten: darunter wird test/test-landkarte.js rot und der Wochenbericht zeigt 🔴.
// Pflicht (Qualitätstor) nur für die ausgelieferte Fassung (AUSGELIEFERT, „Eine App“, David 13.12.2026: nur SoLo Start). Voll und Pflege & Rente
// werden weiter berechnet und im Bericht als „nicht ausgeliefert“ gezeigt, zählen aber nicht für Schwelle und Ampel.
// AUSNAHMEN: Funktionen ohne eigenen Nutzerablauf (z. B. reine Technik), je mit Grund; höchstens AUSNAHMEN_MAX % der Pflicht-Funktionen.
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');
const lies = (f) => fs.readFileSync(path.isAbsolute(f) ? f : path.join(ROOT, f), 'utf8');
const da = (f) => fs.existsSync(path.isAbsolute(f) ? f : path.join(ROOT, f));

// Schwelle in Prozent für Funktionen und Abläufe der ausgelieferten Fassungen (Qualitätstor Punkt 1: 100 %).
const SCHWELLE = 100;
// Ausgelieferte Fassungen (Pflicht für Schwelle, Ampel und Qualitätstor). Entscheidung David 13.12.2026: nur noch SoLo (UMFANG=start).
const AUSGELIEFERT = ['start'];
// Begründete Ausnahmen (Schlüssel wie in der Landkarte). Nur, was keinen eigenen Nutzerablauf hat; alles andere bekommt einen Test.
// test/test-landkarte.js prüft: Schlüssel gibt es, Grund steht da, Anteil höchstens AUSNAHMEN_MAX %, keine überflüssige Ausnahme (schon getestet).
const AUSNAHMEN = {
  'id:an-text': 'Nur auf der eigenständigen Vorschau-Seite (erweiterungen/vorschau.html) bedienbar: In der App blendet src/app.js den Kasten #an-eingabe beim Start immer aus, das Einlesen oben in „Brief prüfen“ liest den Brief (getestet: [ks-foto], [kette-brief]).',
  'id:an-lesen': 'Gehört zu #an-eingabe (siehe an-text): in der App immer ausgeblendet, kein Nutzerablauf; die Fristsuche im Brief läuft über das Einlesen oben (getestet: [kette-brief], [ks-frist]).'
};
const AUSNAHMEN_MAX = 3;
// Dynamische Bedienelemente in src/app.js: Bereich nach der Funktion, die sie erzeugt (src/app.js enthält auch Teile von „Geld und Schulden“:
// Sparen/Energie und Pfändungsrechner; in der Start-Version ausgeblendet, BEREICHE_AUS). Ohne Eintrag: „Allgemein (src/app.js)“.
const APP_FUNKTION_BEREICH = { spRender: 'Geld und Schulden', pfRender: 'Geld und Schulden' };

const FASSUNGEN = {
  start: { name: 'Start-Version', datei: 'solo-start.html', opts: { umfang: 'start' } },
  voll: { name: 'Vollversion', datei: 'sozialleistungslotse.html', opts: { umfang: 'voll' } },
  pflege: { name: 'SoLo Pflege & Rente', datei: 'solo-pflege.html', opts: { variante: 'pflege' } }
};
const FASSUNG_IDS = Object.keys(FASSUNGEN);
// Dateien, die selbst Listen der Funktionen sind (zählen nicht als Test) und dieses Werkzeug mit seinem Test
const NICHT_KORPUS = new Set(['tools/landkarte.js', 'test/test-landkarte.js', 'test/karten.js']);
const BEDIENBAR = new Set(['button', 'a', 'input', 'select', 'textarea', 'details', 'summary']);

// Ansicht → Bereich der Landkarte
const ANSICHT_BEREICH = {
  start: 'Start', leistungen: 'Leistungs-Check', briefe: 'Brief prüfen', pflege: 'Pflege', pflegeinfo: 'Pflege', pflegestart: 'Pflege',
  einst: 'Einstellungen', ordner: 'Mein Ordner', pfaendung: 'Geld und Schulden', sparen: 'Geld und Schulden', haushalt: 'Geld und Schulden',
  schulden: 'Geld und Schulden', ausziehen: 'Ich ziehe aus', sen: 'Pflege & Rente (Einstieg)'
};
// Quelldatei → Bereich (dynamisch erzeugte Bedienelemente)
const DATEI_BEREICH = {
  'src/antraege.js': 'Mein Ordner', 'src/fristen.js': 'Mein Ordner', 'src/vorgaenge.js': 'Mein Ordner', 'src/ausziehen.js': 'Ich ziehe aus',
  'src/haushalt.js': 'Geld und Schulden', 'src/schulden.js': 'Geld und Schulden', 'src/geld.js': 'Geld und Schulden',
  'src/beratung.js': 'Beratung und Weitergabe', 'src/faelle.js': 'Beratung und Weitergabe', 'src/klient.js': 'Beratung und Weitergabe', 'src/weitergabe.js': 'Beratung und Weitergabe',
  'src/suche.js': 'Suche', 'src/navigation.js': 'Rahmen (Kopf, Leiste, Blätter)', 'src/plz.js': 'Stellen und Anschriften', 'src/behoerden.js': 'Stellen und Anschriften',
  'src/denetz.js': 'Stellen und Anschriften', 'src/schritte.js': 'Leistungs-Check', 'src/formulare.js': 'Leistungs-Check', 'src/mehrarbeit.js': 'Leistungs-Check', 'src/rechenweg-app.js': 'Leistungs-Check', 'src/rechenweg-lader.js': 'Leistungs-Check',
  'src/senioren.js': 'Pflege & Rente (Einstieg)', 'src/bausteine.js': 'Rahmen (Kopf, Leiste, Blätter)', 'src/app.js': 'Allgemein (src/app.js)'
};
const BEREICH_ERW = 'Brief prüfen';
const AUS_BEREICHE = { start: ['Geld und Schulden', 'Ich ziehe aus'], voll: [], pflege: ['Geld und Schulden', 'Ich ziehe aus'] };

// ---------- Builds ----------
function srcStand() {
  let m = 0;
  const geh = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) geh(p); else m = Math.max(m, fs.statSync(p).mtimeMs); } };
  ['src', 'erweiterungen', 'scripts'].forEach((d) => geh(path.join(ROOT, d)));
  return m;
}
function ladeBuilds() {
  const stand = srcStand(), aus = {};
  let build = null;
  for (const [id, f] of Object.entries(FASSUNGEN)) {
    const d = path.join(ROOT, 'dist', f.datei);
    if (fs.existsSync(d) && fs.statSync(d).mtimeMs >= stand) aus[id] = { html: lies(d), quelle: 'dist/' + f.datei };
    else {
      build = build || require(path.join(ROOT, 'scripts', 'build.js'));
      aus[id] = { html: build.render(f.opts).html, quelle: 'im Speicher gebaut (scripts/build.js render, wie dist/' + f.datei + ')' };
    }
  }
  return aus;
}
const nurMarkup = (h) => h.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');

// ---------- Quelltext: Listen aus src/app.js ----------
function liste(text, name) {
  const m = new RegExp('var ' + name + ' = \\[([^\\]]*)\\]').exec(text);
  return m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : null;
}
function briefListe(text, name) {
  const a = text.indexOf('var ' + name + ' = [');
  if (a < 0) return [];
  const e = text.indexOf('\n  ];', a);
  return [...text.slice(a, e).matchAll(/\['(\w+)', '([\w.]+)'/g)].map((x) => ({ key: x[1], text: x[2] }));
}
function quelltext() {
  const app = lies('src/app.js');
  const ansichten = liste(app, 'ANSICHTEN');
  if (!ansichten) throw new Error('src/app.js: ANSICHTEN nicht gefunden (tools/landkarte.js anpassen)');
  const bt = {};
  for (const m of app.matchAll(/(\w+): \{ ansichten: \[([^\]]*)\], kachel: '(\w+)'/g)) bt[m[1]] = { ansichten: [...m[2].matchAll(/'(\w+)'/g)].map((x) => x[1]), kachel: m[3] };
  const varAus = (/\[([^\]]*)\]\.forEach\(function \(id\) \{ if \(\$\(id\)\) \$\(id\)\.classList\.add\('var-aus'\)/.exec(app) || [, ''])[1].match(/'(\w+)'/g) || [];
  const umfang = require(path.join(ROOT, 'scripts', 'build.js')).UMFAENGE;
  return {
    ansichten: ansichten.concat(['sen']),
    bereichTeile: bt,
    varAus: varAus.map((s) => s.replace(/'/g, '')),
    startAus: umfang.start.aus,
    briefe: briefListe(app, 'BRIEFE'), briefeUnter: briefListe(app, 'BRIEFE_UNTER'), varBriefe: briefListe(app, 'VAR_BRIEFE'),
    varKarten: (liste(app, 'VAR_KARTEN') || []).concat(liste(app, 'VAR_KARTEN_KINDER') || [])
  };
}

// Dynamisch erzeugte Bedienelemente: el.id = '…' (Element aus createElement/el/knopf…) und id="…" in HTML-Zeichenketten
function dynamisch() {
  const dateien = [...fs.readdirSync(path.join(ROOT, 'src')).filter((f) => f.endsWith('.js')).map((f) => 'src/' + f),
    ...fs.readdirSync(path.join(ROOT, 'erweiterungen')).filter((f) => f.endsWith('.js') && f !== 'vorschau.js').map((f) => 'erweiterungen/' + f)];
  const aus = [];
  for (const d of dateien) {
    const t = lies(d);
    // Umgebende Funktion (zweite Einrückungsebene wie in src/app.js: „  function name(“) für APP_FUNKTION_BEREICH
    const fkt = [...t.matchAll(/\n {2}function (\w+)\s*\(/g)].map((x) => [x.index, x[1]]);
    const funktionVon = (i) => { let n = null; for (const [p, f] of fkt) { if (p > i) break; n = f; } return n; };
    for (const m of t.matchAll(/\b([A-Za-z_$][\w$]*)\.id\s*=\s*(['"])([A-Za-z][\w-]*)\2(\s*\+)?/g)) {
      const v = m[1], id = m[3], praefix = !!m[4];
      if (!praefix && /[-_]$/.test(id)) continue;
      // Element-Art: letzte Zuweisung der Variable vor dieser Stelle
      const vor = t.slice(Math.max(0, m.index - 4000), m.index);
      const re = new RegExp('\\b' + v.replace(/\$/g, '\\$') + '\\s*=\\s*([^;\\n]{0,120})', 'g');
      let z = null; for (const x of vor.matchAll(re)) z = x[1];
      let tag = null;
      if (z) {
        const c = /createElement\(\s*['"](\w+)['"]|\bel\w*\(\s*['"](\w+)['"]|\bh\(\s*['"](\w+)['"]/.exec(z);
        if (c) tag = (c[1] || c[2] || c[3]).toLowerCase();
        else if (/knopf|Knopf|btn|button/.test(z)) tag = 'button';
      }
      if (!tag || !BEDIENBAR.has(tag)) continue;
      aus.push({ id: praefix ? id + '*' : id, praefix, tag, datei: d, funktion: funktionVon(m.index) });
    }
    for (const m of t.matchAll(/<(button|input|select|textarea|a|details|summary)\b[^>]{0,300}?\bid=\\?["']([A-Za-z][\w-]*)\\?["'](\s*\+)?/g)) {
      if (/[-_]$/.test(m[2])) continue; // Präfix ('…id="x-' + i): nächste Regel
      aus.push({ id: m[2], praefix: false, tag: m[1], datei: d, funktion: funktionVon(m.index) });
    }
    for (const m of t.matchAll(/<(button|input|select|textarea|a|details|summary)\b[^>]{0,300}?\bid=\\?["']([A-Za-z][\w-]*[-_])["']\s*\+/g)) aus.push({ id: m[2] + '*', praefix: true, tag: m[1], datei: d, funktion: funktionVon(m.index) });
  }
  const gesehen = new Set();
  return aus.filter((x) => (gesehen.has(x.id) ? false : (gesehen.add(x.id), true)));
}

// ---------- Funktionen je Fassung ----------
function funktionen(builds, q) {
  const { JSDOM } = require('jsdom');
  const karte = new Map(); // schluessel -> Funktion
  const add = (f, fassung, aus) => {
    let x = karte.get(f.schluessel);
    if (!x) { x = Object.assign({ fassungen: [], ausgeblendet: [] }, f); karte.set(f.schluessel, x); }
    if (aus) { if (!x.ausgeblendet.includes(fassung)) x.ausgeblendet.push(fassung); } else if (!x.fassungen.includes(fassung)) x.fassungen.push(fassung);
  };
  const geldAnsichten = (q.bereichTeile.geld || {}).ansichten || [];
  for (const fa of FASSUNG_IDS) {
    const html = builds[fa].html, doc = new JSDOM(nurMarkup(html)).window.document;
    const ausB = AUS_BEREICHE[fa];
    const kachelAus = new Set(fa === 'start' ? q.startAus.map((b) => (q.bereichTeile[b] || {}).kachel) : fa === 'pflege' ? q.varAus : []);
    if (fa === 'pflege') ['geld', 'ausziehen'].forEach((b) => kachelAus.add((q.bereichTeile[b] || {}).kachel));
    const bereichVon = (el) => { const v = el.closest('[id^="v-"]'); return v ? (ANSICHT_BEREICH[v.id.slice(2)] || 'Ansicht ' + v.id.slice(2)) : 'Rahmen (Kopf, Leiste, Blätter)'; };
    // Ansichten
    for (const a of q.ansichten) {
      if (a === 'sen' && fa !== 'pflege') continue;
      if (!doc.getElementById('v-' + a)) continue;
      const ber = ANSICHT_BEREICH[a] || 'Ansicht ' + a;
      add({ schluessel: 'ansicht:' + a, art: 'Ansicht', id: a, bereich: ber, quelle: 'src/app.js ANSICHTEN' }, fa, ausB.includes(ber) || geldAnsichten.includes(a) && fa !== 'voll');
    }
    // Unterseiten
    for (const u of doc.querySelectorAll('.unterseite[data-seite]')) {
      const ber = bereichVon(u);
      add({ schluessel: 'seite:' + u.getAttribute('data-seite'), art: 'Unterseite', id: u.getAttribute('data-seite'), elementId: u.id || null, bereich: ber, quelle: 'Markup .unterseite' }, fa, ausB.includes(ber));
    }
    // Startkacheln
    const kacheln = new Set();
    for (const k of doc.querySelectorAll('.start-raster [id]')) {
      if (!/^(button|a)$/i.test(k.tagName)) continue;
      kacheln.add(k.id);
      add({ schluessel: 'kachel:' + k.id, art: 'Startkachel', id: k.id, bereich: 'Start', quelle: 'Markup .start-raster' }, fa, kachelAus.has(k.id));
    }
    // Bedienelemente mit id im Markup
    for (const el of doc.querySelectorAll('button[id], a[id], input[id], select[id], textarea[id], details[id], summary[id]')) {
      if (kacheln.has(el.id)) continue;
      const ber = bereichVon(el);
      add({ schluessel: 'id:' + el.id, art: 'Bedienelement', id: el.id, tag: el.tagName.toLowerCase(), bereich: ber, quelle: 'Markup' }, fa, ausB.includes(ber) || kachelAus.has(el.id));
    }
    // Dynamisch erzeugte Bedienelemente (nur wenn ihre Zeichenkette in dieser Fassung eingebaut ist)
    for (const d of q.dyn) {
      const lit = d.praefix ? d.id.slice(0, -1) : d.id;
      if (karte.has('id:' + lit) && karte.get('id:' + lit).quelle === 'Markup') continue;
      if (!html.includes("'" + lit + "'") && !html.includes('"' + lit + '"') && !html.includes('\\"' + lit)) continue;
      const ber = d.datei.startsWith('erweiterungen/') ? BEREICH_ERW : (d.datei === 'src/app.js' && APP_FUNKTION_BEREICH[d.funktion]) || DATEI_BEREICH[d.datei] || 'Allgemein (' + d.datei + ')';
      add({ schluessel: 'id:' + d.id, art: 'Bedienelement (dynamisch)', id: d.id, praefix: d.praefix, tag: d.tag, bereich: ber, quelle: d.datei }, fa, ausB.includes(ber));
    }
    // Briefarten
    const briefe = q.briefe.concat(q.briefeUnter, fa === 'pflege' ? q.varBriefe : []);
    for (const b of briefe) add({ schluessel: 'brief:' + b.key, art: 'Briefart', id: b.key, text: b.text, bereich: 'Brief prüfen', quelle: 'src/app.js BRIEFE' }, fa, false);
    // Leistungen/Karten
    const karten = require(path.join(ROOT, 'test', 'karten.js'));
    for (const k of karten) add({ schluessel: 'karte:' + k, art: 'Leistung (Karte)', id: k, bereich: 'Leistungs-Check', quelle: 'test/karten.js' }, fa, fa === 'pflege' && !q.varKarten.includes(k));
    // Brief-Erweiterungen (Prüfpaket)
    for (const f of fs.readdirSync(path.join(ROOT, 'erweiterungen')).filter((x) => x.endsWith('.js') && x !== 'vorschau.js')) {
      const zeile = lies('erweiterungen/' + f).split('\n').map((z) => z.trim()).find((z) => z.length > 50 && !/^(\/\/|\/\*|\*|'use strict')/.test(z));
      const drin = zeile && html.includes(zeile);
      if (!drin) continue;
      add({ schluessel: 'erweiterung:' + f.replace(/\.js$/, ''), art: 'Brief-Erweiterung', id: f.replace(/\.js$/, ''), bereich: BEREICH_ERW, quelle: 'erweiterungen/' + f }, fa, false);
    }
  }
  return [...karte.values()];
}

// ---------- Tests, die laufen ----------
function laufendeTests() {
  const PB = require('./pruefbibliothek.js');
  const start = new Set();
  for (const d of PB.laeufe().keys()) start.add(d.split(path.sep).join('/'));
  const sk = require(path.join(ROOT, 'package.json')).scripts;
  for (const s of ['test:e2e', 'test:app', 'test:erweiterungen', 'e2e:basis', 'e2e:zufall', 'test:pb-oberflaeche']) for (const m of (sk[s] || '').matchAll(/node\s+((?:test|tools)\/\S+\.js)/g)) start.add(m[1]);
  const wfd = path.join(ROOT, '.github', 'workflows');
  for (const f of fs.readdirSync(wfd)) for (const m of lies(path.join(wfd, f)).matchAll(/node\s+((?:test|tools)\/[\w./-]+\.js)/g)) start.add(m[1]);
  for (const f of fs.readdirSync(path.join(ROOT, 'test', 'pruefbibliothek'))) if (f.endsWith('.js')) start.add('test/pruefbibliothek/' + f);
  // Abhängigkeiten aus test/ und tools/ (require), ohne die Bau- und App-Dateien
  const alle = new Set(), offen = [...start].filter((f) => da(f));
  while (offen.length) {
    const f = offen.pop();
    if (alle.has(f)) continue; alle.add(f);
    const t = lies(f), dir = path.dirname(path.join(ROOT, f));
    const ziele = [];
    for (const m of t.matchAll(/require\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)) ziele.push(path.resolve(dir, m[1]));
    for (const m of t.matchAll(/require\(\s*path\.join\(\s*(__dirname|ROOT|WURZEL)\s*((?:,\s*['"][^'"]+['"]\s*)+)\)\s*\)/g)) {
      const teile = [...m[2].matchAll(/['"]([^'"]+)['"]/g)].map((x) => x[1]);
      ziele.push(m[1] === '__dirname' ? path.resolve(dir, ...teile) : path.resolve(ROOT, ...teile));
    }
    for (let z of ziele) {
      if (!/\.js(on)?$/.test(z)) z += '.js';
      if (!z.endsWith('.js') || !fs.existsSync(z)) continue;
      const r = rel(z);
      if (/^(test|tools)\//.test(r) && !alle.has(r)) offen.push(r);
    }
  }
  return [...alle].filter((f) => !NICHT_KORPUS.has(f)).sort();
}

// Wortschatz der Tests: alles nach ' " ` # / und = (Zeichenketten, Selektoren); je Wort die Dateien
function korpus(dateien) {
  const wort = new Map(), texte = new Map();
  const merk = (w, f) => { let s = wort.get(w); if (!s) { s = new Set(); wort.set(w, s); } s.add(f); };
  for (const f of dateien) {
    const t = lies(f); texte.set(f, t);
    for (const m of t.matchAll(/['"`#]([A-Za-z][\w-]*)/g)) merk(m[1], f);
    for (const m of t.matchAll(/['"`]([A-Za-z][\w-]*(?:\.[\w-]+)+)/g)) merk(m[1], f);
  }
  return { wort, texte, dateien };
}
const praefixTreffer = (K, p) => { const s = new Set(); for (const [w, fs_] of K.wort) if (w.startsWith(p) && w.length >= p.length) fs_.forEach((f) => s.add(f)); return s; };

function treffer(f, K) {
  const s = new Set(), von = (w) => (K.wort.get(w) || []).forEach((x) => s.add(x));
  switch (f.art) {
    case 'Ansicht': von('v-' + f.id); von(f.id); break;
    case 'Unterseite': von(f.id); if (f.elementId) von(f.elementId); break;
    case 'Startkachel': case 'Bedienelement': von(f.id); break;
    case 'Bedienelement (dynamisch)': if (f.praefix) praefixTreffer(K, f.id.slice(0, -1)).forEach((x) => s.add(x)); else von(f.id); break;
    case 'Briefart': {
      von('brief-' + f.id); von(f.text);
      const re = new RegExp('[\'"]' + f.id + '[\'"]');
      for (const [d, t] of K.texte) if (!s.has(d)) for (const z of t.split('\n')) if (re.test(z) && /brief|kachel/i.test(z)) { s.add(d); break; }
      break;
    }
    case 'Leistung (Karte)': von(f.id); von('l-' + f.id); break;
    case 'Brief-Erweiterung': {
      const re = new RegExp('erweiterungen/' + f.id.replace(/[-]/g, '\\-') + '(\\.js)?[\'"]|[\'"]' + f.id + '\\.js[\'"]');
      for (const [d, t] of K.texte) if (re.test(t)) s.add(d);
      break;
    }
  }
  return [...s].sort();
}

// Testdateien mit Fassungs-Schalter (Argument „start“ → FASSUNG_START, oder Umgebung SOLO_DATEI): Für die Start-Version zählt so eine Datei
// nur, wenn sie irgendwo wirklich für Start läuft (Zeile in test/listen/*.txt, npm-Skript oder Workflow mit „start“ bzw. SOLO_DATEI=…start…).
const START_SCHALTER = /FASSUNG_START|SOLO_DATEI/;
function startLaeufe() {
  const aus = new Set(), zeile = /^((?:[A-Z_][A-Z0-9_]*=\S+\s+)*)node\s+(\S+)((?:\s+[^\s&|;]+)*)/;
  const add = (z) => { const m = zeile.exec(String(z).trim()); if (m && (/(^|\s)start(\s|$)/.test(m[3]) || /SOLO_DATEI=\S*start/.test(m[1]))) aus.add(m[2].replace(/^\.\//, '')); };
  const listen = path.join(ROOT, 'test', 'listen');
  for (const f of fs.readdirSync(listen)) if (f.endsWith('.txt')) lies(path.join(listen, f)).split('\n').forEach(add);
  for (const v of Object.values(require(path.join(ROOT, 'package.json')).scripts)) String(v).split('&&').forEach(add);
  const wfd = path.join(ROOT, '.github', 'workflows');
  for (const f of fs.readdirSync(wfd)) for (const z of lies(path.join(wfd, f)).split('\n')) z.replace(/^\s*(-\s*)?(run:\s*)?/, '').split('&&').forEach(add);
  return aus;
}

// ---------- Abläufe (docs/ABLAEUFE.md) ----------
const ROLLEN = ['privat', 'berater', 'weitergabe'];
function ladeAblaeufe(text = lies('docs/ABLAEUFE.md')) {
  const zeilen = text.split('\n'), aus = [];
  let kopf = null;
  for (const z of zeilen) {
    if (!/^\|/.test(z)) { kopf = null; continue; }
    const zellen = z.replace(/^\||\|\s*$/g, '').split('|').map((x) => x.trim());
    if (!kopf) { if (zellen.includes('Test') && zellen.includes('Rollen')) kopf = zellen; continue; }
    if (/^-+$/.test(zellen[0].replace(/:/g, ''))) continue;
    const o = {}; kopf.forEach((k, i) => { o[k] = zellen[i] || ''; });
    const tests = o.Test && !/^fehlt\b/i.test(o.Test) ? o.Test.split(/;\s*/).map((x) => {
      const m = /^\s*(\[[\w-]+\]|test\/[\w./-]+\.js|tools\/[\w./-]+\.js)\s*(?:\(([^)]*)\))?\s*$/.exec(x);
      return m ? { ziel: m[1], fassungen: m[2] ? m[2].split(/[,\s]+/).filter(Boolean) : null } : { ziel: x.trim(), ungueltig: true };
    }) : [];
    aus.push({ id: o.Nr, ablauf: o.Ablauf, schritte: o.Schritte, rollen: (o.Rollen || '').split(/[,\s]+/).filter(Boolean), fassungen: (o.Fassungen || '').split(/[,\s]+/).filter(Boolean), test: o.Test, tests, bausteine: o.Bausteine || '' });
  }
  return aus;
}
function pruefeAblaeufe(abl) {
  const fehler = [], ids = new Set();
  for (const a of abl) {
    if (!/^A\d{2}$/.test(a.id || '')) fehler.push('Ablauf „' + a.ablauf + '“: Nr muss A01, A02 … sein');
    if (ids.has(a.id)) fehler.push(a.id + ': Nr doppelt'); ids.add(a.id);
    if (!a.ablauf || a.ablauf.length < 5) fehler.push(a.id + ': Name des Ablaufs fehlt');
    if (!a.schritte || !/→/.test(a.schritte)) fehler.push(a.id + ': Schritte fehlen (mit → getrennt)');
    if (!a.rollen.length || a.rollen.some((r) => !ROLLEN.includes(r))) fehler.push(a.id + ': Rollen fehlen oder unbekannt (' + ROLLEN.join(', ') + ')');
    if (!a.fassungen.length || a.fassungen.some((f) => !FASSUNG_IDS.includes(f))) fehler.push(a.id + ': Fassungen fehlen oder unbekannt (' + FASSUNG_IDS.join(', ') + ')');
    if (!a.test) fehler.push(a.id + ': Spalte „Test“ leer (Testmarke, Datei oder „fehlt“)');
    for (const t of a.tests) {
      if (t.ungueltig) fehler.push(a.id + ': Test „' + t.ziel + '“ unverständlich (erlaubt: [marke], test/….js, optional (voll) / (start, pflege))');
      if (t.fassungen && t.fassungen.some((f) => !a.fassungen.includes(f))) fehler.push(a.id + ': Test „' + t.ziel + '“ nennt eine Fassung, die der Ablauf nicht hat');
    }
  }
  return fehler;
}
function ablaufAbdeckung(abl, K, startLauf) {
  startLauf = startLauf || new Set();
  return abl.map((a) => {
    const je = {};
    const gefunden = a.tests.map((t) => {
      let datei = null;
      if (/^\[/.test(t.ziel)) { for (const [d, txt] of K.texte) if (txt.includes(t.ziel)) { datei = d; break; } } else if (K.dateien.includes(t.ziel)) datei = t.ziel;
      // Datei mit Fassungs-Schalter: für Start nur, wenn sie auch mit „start“ läuft
      const ohneStart = !!datei && START_SCHALTER.test(K.texte.get(datei) || '') && !startLauf.has(datei);
      return Object.assign({}, t, { datei }, ohneStart ? { ohneStart: true } : {});
    });
    for (const f of a.fassungen) je[f] = gefunden.some((t) => t.datei && (!t.fassungen || t.fassungen.includes(f)) && !(f === 'start' && t.ohneStart));
    return Object.assign({}, a, { tests: gefunden, abgedeckt: je });
  });
}

// ---------- Auswertung ----------
const proz = (a, b) => (b ? Math.round((1000 * a) / b) / 10 : 100);
function erstelle() {
  const builds = ladeBuilds();
  const q = quelltext(); q.dyn = dynamisch();
  const F = funktionen(builds, q);
  const dateien = laufendeTests();
  const K = korpus(dateien);
  for (const f of F) { f.tests = treffer(f, K); f.getestet = f.tests.length > 0; if (AUSNAHMEN[f.schluessel]) f.ausnahme = AUSNAHMEN[f.schluessel]; }
  const abl = ablaufAbdeckung(ladeAblaeufe(), K, startLaeufe());
  const fassungen = {};
  for (const fa of FASSUNG_IDS) {
    const l = F.filter((f) => f.fassungen.includes(fa) && !f.ausnahme), g = l.filter((f) => f.getestet).length;
    const bereiche = {};
    for (const f of l) { const b = bereiche[f.bereich] || (bereiche[f.bereich] = { gesamt: 0, getestet: 0 }); b.gesamt++; if (f.getestet) b.getestet++; }
    for (const b of Object.values(bereiche)) b.prozent = proz(b.getestet, b.gesamt);
    const al = abl.filter((a) => a.fassungen.includes(fa)), ag = al.filter((a) => a.abgedeckt[fa]).length;
    fassungen[fa] = { name: FASSUNGEN[fa].name, ausgeliefert: AUSGELIEFERT.includes(fa), quelle: builds[fa].quelle,
      funktionen: { gesamt: l.length, getestet: g, prozent: proz(g, l.length), ausgeblendet: F.filter((f) => f.ausgeblendet.includes(fa) && !f.fassungen.includes(fa)).length,
        ausnahmen: F.filter((f) => f.ausnahme && f.fassungen.includes(fa)).length },
      ablaeufe: { gesamt: al.length, abgedeckt: ag, prozent: proz(ag, al.length) }, bereiche };
  }
  const arten = {};
  for (const f of F) { const a = arten[f.art] || (arten[f.art] = { gesamt: 0, getestet: 0 }); a.gesamt++; if (f.getestet) a.getestet++; }
  const ausnahmen = Object.entries(AUSNAHMEN).map(([schluessel, grund]) => { const f = F.find((x) => x.schluessel === schluessel); return { schluessel, grund, gefunden: !!f, getestet: !!(f && f.getestet), fassungen: f ? f.fassungen : [] }; });
  return { stand: new Date().toISOString().slice(0, 10), testdateien: dateien.length, ausgeliefert: AUSGELIEFERT.slice(), fassungen, arten, funktionen: F, ablaeufe: abl, ausnahmen, ablaufFehler: pruefeAblaeufe(abl) };
}
// Größte Lücken: Bereiche mit den meisten ungetesteten Funktionen (über alle Fassungen)
function luecken(r, n = 10) {
  const g = {};
  for (const f of r.funktionen) if (!f.getestet && !f.ausnahme && f.fassungen.some((fa) => AUSGELIEFERT.includes(fa))) (g[f.bereich] = g[f.bereich] || []).push(f);
  return Object.entries(g).sort((a, b) => b[1].length - a[1].length).slice(0, n).map(([b, l]) => ({ bereich: b, anzahl: l.length, beispiele: l.slice(0, 6).map((f) => f.id) }));
}

function markdown(r) {
  const z = [], FA = FASSUNG_IDS;
  z.push('# Landkarte aller Funktionen und Abläufe', '',
    'Automatisch erzeugt von `node tools/landkarte.js --schreiben` (Stand ' + r.stand + '). Nicht von Hand ändern. Abläufe von Hand in `docs/ABLAEUFE.md`.', '',
    'Ziel (Qualitätstor Punkt 1, Vorgabe David 13.12.2026): **jede Funktion und jeder Ablauf mit Test, 100 %**. Eine Funktion gilt als getestet, wenn ihre id bzw. ihr Schlüssel ' +
    'in einer Testdatei steht, die wirklich läuft (' + r.testdateien + ' Dateien: Testlisten, npm-Skripte, Workflows, Prüfbibliothek und ihre Hilfsdateien). Das heißt: Ein Test spricht die Funktion ' +
    'gezielt an. Ob er sie richtig prüft, misst die Mutationsquote (`fallbibliothek-mutation.yml`).', '');
  z.push('## Kurz', '', 'Pflicht (Qualitätstor, Schwelle ' + SCHWELLE + ' %) nur für die ausgelieferte Fassung: **' + AUSGELIEFERT.map((f) => r.fassungen[f].name).join(', ') + '** (Entscheidung David 13.12.2026). ' +
    'Die anderen Fassungen werden nicht mehr ausgeliefert; ihre Werte stehen nur zur Information da (gemeinsamer Code).', '',
    '| Fassung | ausgeliefert | Funktionen | davon mit Test | Abdeckung Funktionen | Abläufe | davon mit Test am Stück | Abdeckung Abläufe |', '|---|---|---|---|---|---|---|---|');
  for (const f of FA) { const x = r.fassungen[f], b = x.ausgeliefert ? '**' : ''; z.push('| ' + x.name + ' | ' + (x.ausgeliefert ? 'ja (Pflicht)' : 'nicht ausgeliefert') + ' | ' + x.funktionen.gesamt + ' | ' + x.funktionen.getestet + ' | ' + b + x.funktionen.prozent + ' %' + b + ' | ' + x.ablaeufe.gesamt + ' | ' + x.ablaeufe.abgedeckt + ' | ' + b + x.ablaeufe.prozent + ' %' + b + ' |'); }
  z.push('', 'Ausgeblendete Teile einer Fassung (Start: Geld und Schulden, Ich ziehe aus; Pflege & Rente: dieselben und die ausgeblendeten Startkacheln) zählen dort nicht.', '');
  z.push('## Nach Art', '', '| Art | Anzahl (alle Fassungen) | mit Test | Abdeckung |', '|---|---|---|---|');
  for (const [a, x] of Object.entries(r.arten)) z.push('| ' + a + ' | ' + x.gesamt + ' | ' + x.getestet + ' | ' + proz(x.getestet, x.gesamt) + ' % |');
  z.push('', '## Je Bereich und Fassung', '', '| Bereich | ' + FA.map((f) => r.fassungen[f].name).join(' | ') + ' |', '|---|' + FA.map(() => '---|').join(''));
  const bereiche = [...new Set(FA.flatMap((f) => Object.keys(r.fassungen[f].bereiche)))].sort();
  for (const b of bereiche) z.push('| ' + b + ' | ' + FA.map((f) => { const x = r.fassungen[f].bereiche[b]; return x ? x.prozent + ' % (' + x.getestet + '/' + x.gesamt + ')' : '–'; }).join(' | ') + ' |');
  z.push('', '## Die größten Lücken', '', '| Bereich | ungetestet | Beispiele |', '|---|---|---|');
  for (const l of luecken(r)) z.push('| ' + l.bereich + ' | ' + l.anzahl + ' | ' + l.beispiele.map((x) => '`' + x + '`').join(', ') + ' |');
  z.push('', '## Ausnahmen', '', r.ausnahmen.length ? 'Funktionen ohne eigenen Nutzerablauf, begründet in `tools/landkarte.js` (AUSNAHMEN, höchstens ' + AUSNAHMEN_MAX + ' %). Sie zählen nicht mit.' : 'Keine.', '');
  if (r.ausnahmen.length) { z.push('| Funktion | Grund |', '|---|---|'); for (const a of r.ausnahmen) z.push('| `' + a.schluessel + '` | ' + a.grund + ' |'); }
  z.push('', '## Abläufe', '', '| Nr | Ablauf | Rollen | ' + FA.map((f) => r.fassungen[f].name).join(' | ') + ' | Test |', '|---|---|---|' + FA.map(() => '---|').join('') + '---|');
  for (const a of r.ablaeufe) z.push('| ' + a.id + ' | ' + a.ablauf + ' | ' + a.rollen.join(', ') + ' | ' + FA.map((f) => (!a.fassungen.includes(f) ? '–' : a.abgedeckt[f] ? '✅' : '❌')).join(' | ') + ' | ' +
    (a.tests.length ? a.tests.map((t) => '`' + t.ziel + '`' + (t.fassungen ? ' (' + t.fassungen.join(', ') + ')' : '') + (t.datei ? (t.ohneStart ? ' – läuft nicht für Start' : '') : ' – nicht gefunden')).join('; ') : 'fehlt') + ' |');
  if (r.ablaufFehler.length) z.push('', '**Fehler in docs/ABLAEUFE.md:**', '', ...r.ablaufFehler.map((x) => '- ' + x));
  z.push('', '## Funktionen ohne Test', '', 'Je Bereich; dahinter die Fassungen, in denen die Funktion vorkommt (Pflicht nur, wenn „' + AUSGELIEFERT.join(', ') + '“ dabei ist). Abarbeiten: Test schreiben, der die Funktion gezielt bedient und das Ergebnis prüft ' +
    '(nicht nur die id nennen), dann `node tools/landkarte.js --schreiben`.', '');
  const ohne = r.funktionen.filter((f) => !f.getestet && !f.ausnahme && f.fassungen.length);
  const nachB = {};
  for (const f of ohne) (nachB[f.bereich] = nachB[f.bereich] || []).push(f);
  for (const b of Object.keys(nachB).sort()) {
    z.push('### ' + b + ' (' + nachB[b].length + ')', '');
    for (const f of nachB[b].sort((x, y) => x.art.localeCompare(y.art) || x.id.localeCompare(y.id))) z.push('- ' + f.art + ' `' + f.id + '`' + (f.tag ? ' (' + f.tag + ')' : '') + ' – ' + f.fassungen.join(', ') + (f.quelle && f.quelle !== 'Markup' ? ' – ' + f.quelle : ''));
    z.push('');
  }
  return z.join('\n') + '\n';
}
function jsonAus(r) {
  return { hinweis: 'Automatisch erzeugt von node tools/landkarte.js --schreiben. Anleitung docs/PRUEFBIBLIOTHEK.md „Landkarte“.', stand: r.stand, testdateien: r.testdateien, ausgeliefert: r.ausgeliefert, schwelle: SCHWELLE, fassungen: r.fassungen, arten: r.arten,
    ausnahmen: r.ausnahmen.map((a) => ({ schluessel: a.schluessel, grund: a.grund })),
    luecken: luecken(r),
    ablaeufe: r.ablaeufe.map((a) => ({ id: a.id, ablauf: a.ablauf, rollen: a.rollen, fassungen: a.fassungen, abgedeckt: a.abgedeckt, tests: a.tests.map((t) => Object.assign({ ziel: t.ziel, fassungen: t.fassungen, datei: t.datei }, t.ohneStart ? { ohneStart: true } : {})) })),
    funktionen: r.funktionen.map((f) => Object.assign({ schluessel: f.schluessel, art: f.art, bereich: f.bereich, fassungen: f.fassungen, ausgeblendet: f.ausgeblendet, getestet: f.getestet, tests: f.tests.slice(0, 5) }, f.ausnahme ? { ausnahme: f.ausnahme } : {})) };
}
// Kurzwerte für den Bericht der Prüfbibliothek (Ampel): niedrigster Wert über die ausgelieferten Fassungen (je: alle, zur Information)
function kurzwerte(r) {
  const fu = Math.min(...AUSGELIEFERT.map((f) => r.fassungen[f].funktionen.prozent)), ab = Math.min(...AUSGELIEFERT.map((f) => r.fassungen[f].ablaeufe.prozent));
  return { funktionen: fu, ablaeufe: ab, je: Object.fromEntries(FASSUNG_IDS.map((f) => [f, { funktionen: r.fassungen[f].funktionen.prozent, ablaeufe: r.fassungen[f].ablaeufe.prozent }])) };
}

// Ampel für den Bericht der Prüfbibliothek: 100 % grün, unter der Schwelle rot, sonst gelb
function ampel(prozent, schwelle = SCHWELLE) { return prozent >= 100 ? 'gruen' : prozent < schwelle ? 'rot' : 'gelb'; }

function main() {
  const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  const r = erstelle();
  const md = opt('--md') || (a.includes('--schreiben') ? path.join(ROOT, 'docs', 'LANDKARTE.md') : null);
  const js = opt('--json') || (a.includes('--schreiben') ? path.join(ROOT, 'test', 'pruefbibliothek', 'landkarte.json') : null);
  if (md) fs.writeFileSync(md, markdown(r));
  if (js) fs.writeFileSync(js, JSON.stringify(jsonAus(r), null, 1) + '\n');
  if (a.includes('--json-aus')) { process.stdout.write(JSON.stringify(jsonAus(r), null, 1) + '\n'); return 0; }
  for (const f of FASSUNG_IDS) { const x = r.fassungen[f]; console.log(x.name + (x.ausgeliefert ? ' (ausgeliefert, Pflicht)' : ' (nicht ausgeliefert)') + ': Funktionen ' + x.funktionen.prozent + ' % (' + x.funktionen.getestet + '/' + x.funktionen.gesamt + '), Abläufe ' + x.ablaeufe.prozent + ' % (' + x.ablaeufe.abgedeckt + '/' + x.ablaeufe.gesamt + ')'); }
  console.log('Größte Lücken: ' + luecken(r, 5).map((l) => l.bereich + ' ' + l.anzahl).join(', '));
  if (r.ablaufFehler.length) console.log('FEHLER in docs/ABLAEUFE.md:\n- ' + r.ablaufFehler.join('\n- '));
  if (md) console.log('geschrieben: ' + rel(md)); if (js) console.log('geschrieben: ' + rel(js));
  return r.ablaufFehler.length ? 1 : 0;
}

module.exports = { SCHWELLE, AUSGELIEFERT, AUSNAHMEN, AUSNAHMEN_MAX, ampel, erstelle, markdown, jsonAus, kurzwerte, luecken, ladeAblaeufe, pruefeAblaeufe, ablaufAbdeckung, startLaeufe, laufendeTests, dynamisch, FASSUNG_IDS, ROLLEN };
if (require.main === module) process.exit(main());
