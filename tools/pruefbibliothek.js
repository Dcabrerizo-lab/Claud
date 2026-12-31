#!/usr/bin/env node
// Prüfbibliothek (Auftrag David 12.12.2026, Anleitung docs/PRUEFBIBLIOTHEK.md). Katalog: test/pruefbibliothek/katalog.json.
// Führt selbst KEINE Tests aus (nichts doppelt): Die Tests laufen in ci.yml, schwer.yml und den anderen Workflows; dieses Werkzeug
// ordnet ihre Ergebnisse den Katalog-Einträgen zu und schreibt einen Laien-Bericht (Ampel je Bereich, rote Prüfungen).
//
//   node tools/pruefbibliothek.js --pruefen                 Katalog prüfen (Schema, Verweise, Vollständigkeit) – wie test/test-pruefbibliothek-katalog.js
//   node tools/pruefbibliothek.js --zaehlen                 Anzahl je Art, Bereich, Risiko, Stufe
//   node tools/pruefbibliothek.js --ci-stand                Muss CI für den Wochenbericht neu laufen? (GitHub: GH_TOKEN, GITHUB_REPOSITORY, GITHUB_SHA)
//                                                           schreibt ci=true|false und grund=… nach $GITHUB_OUTPUT
//   node tools/pruefbibliothek.js --bericht [--md f] [--json f] [--offline]
//        fragt die Jobs dieses Laufs (GITHUB_RUN_ID), den letzten Lauf jedes genannten Workflows auf main und offene Issues mit
//        Label pruefung-* ab. Rückgabe 1, wenn eine Prüfung rot ist. --offline: ohne GitHub (alles „nicht abgefragt“).
//
// Verweise im Feld „test“ eines Eintrags:
//   test/x.js | tools/x.js          Datei aus einer Testliste (test/listen/*.txt) oder einem npm-Skript, das ci.yml aufruft
//   test/x.js#marke                 nur der Teil der Datei mit Testmarke „[marke]“ (eine Datei auf mehrere Einträge aufteilen)
//   test/pruefbibliothek/x-*.js     Muster, nur mit "status": "im Bau" (Test wird gerade gebaut)
//   workflow:<datei.yml>#<job>[:<Schrittanfang>]   Job (alle Matrix-Teile) bzw. ein Schritt eines Workflows
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const KATALOG = path.join(ROOT, 'test', 'pruefbibliothek', 'katalog.json');
const BEREICHE = ['Rechnen/Recht', 'Brief/Fristen', 'Pflege', 'Bedienung', 'Sprachen', 'Technik/Sicherheit', 'Store', 'Rechtstexte/Vertrieb'];
const ARTEN = ['automatisch', 'teilweise', 'manuell', 'luecke'];
const RISIKEN = ['hoch', 'mittel', 'niedrig'];
const FASSUNGEN = ['start']; // nur die Auslieferfassung (David 27.12.2026)
const WER = ['github', 'claude', 'opus', 'fable', 'david'];
const PFLICHT = ['id', 'bereich', 'pruefung', 'herkunft', 'art', 'risiko', 'test', 'fassungen', 'wer', 'stufe', 'turnus'];
const ERLAUBT = new Set([...PFLICHT, 'warumManuell', 'status', 'label', 'hinweis', 'nurPR']);
// Wo laufen die Testlisten und npm-Skripte in ci.yml? (Job und Anfang des Schrittnamens; der Katalog-Test prüft, dass das stimmt)
// Gruppe „browser“: Prüfbibliothek Oberfläche (oberflaeche-seiten/-listen.js) läuft im ci.yml-Job „browser“ (Playwright), der schwere Teil
// (oberflaeche-schwer.js) im Browser-Job von schwer.yml (sonntags/von Hand). Feld wf: Workflow, sonst ci.yml.
const LISTE_LAUF = { regeln: { job: 'regeln', schritt: 'Regeltests', befehl: 'tools/tests.js regeln' }, oberflaeche: { job: 'oberflaeche', schritt: 'Oberflächentests', befehl: 'tools/tests.js oberflaeche' },
  'oberflaeche-browser': { job: 'browser', schritt: 'Test test:pb-oberflaeche', befehl: 'skript: test:pb-oberflaeche', npm: 'test:pb-oberflaeche', gruppe: 'browser' },
  'oberflaeche-schwer': { wf: 'schwer.yml', job: 'pb-oberflaeche', schritt: 'Jede Seite in 320 px', befehl: 'tools/tests.js oberflaeche-schwer', gruppe: 'browser' },
  // Qualitätstor Punkte 7 und 8 (13.12.2026): eigene Workflows, nicht im Pflicht-Check
  'browser-engines': { wf: 'browser-engines.yml', job: 'engines', schritt: 'Seiten und Abläufe in', befehl: 'tools/tests.js browser-engines', gruppe: 'browser' },
  layout: { wf: 'layout-waechter.yml', job: 'layout', schritt: 'Jede Seite × Breite', befehl: 'tools/tests.js layout', gruppe: 'browser' },
  'klick-ziele': { wf: 'klick-ziele.yml', job: 'klick', schritt: 'Jeder Klick ans richtige Ziel', befehl: 'test/test-klick-ziele.js', gruppe: 'browser' } };
// Gruppe einer Testdatei (für Bericht und Katalog): Browsertests der Prüfbibliothek Oberfläche brauchen Playwright
const gruppe = (datei) => (/^test\/(pruefbibliothek\/oberflaeche-(seiten|listen|schwer)|test-browser-engines|test-layout-waechter|test-klick-ziele)\.js$/.test(datei.split(path.sep).join('/')) ? 'browser' : 'node');
const NPM_LAUF = { 'test:erweiterungen': { job: 'regeln', schritt: 'Erweiterungen', befehl: 'npm run test:erweiterungen' },
  'e2e:basis': { job: 'browser', schritt: 'Test e2e:basis', befehl: 'skript: e2e:basis' }, 'e2e:zufall': { job: 'browser', schritt: 'Test e2e:zufall', befehl: 'skript: e2e:zufall' },
  'test:app': { job: 'browser', schritt: 'Test test:app', befehl: 'skript: test:app' } };
// Höchstalter (Tage) des letzten Laufs auf main bei Workflows mit Zeitplan; älter = gelb („veraltet“). Ohne Zeitplan: nur auf Anstoß (vor Version).
const MAX_TAGE = { 'ci.yml': 8, 'schwer.yml': 8, 'fallbibliothek-mutation.yml': 8, 'bildvergleich.yml': 8, 'sicherheit-abhaengigkeiten.yml': 8,
  'link-pruefung.yml': 8, 'gesetze-waechter.yml': 8, 'vordruck-waechter.yml': 8, 'pruefbibliothek.yml': 8, 'browser-engines.yml': 8, 'liefer-test.yml': 8, 'layout-waechter.yml': 8, 'android-alt.yml': 8, 'amtliche-rechner.yml': 35, 'behoerden-pvog.yml': 35 };
const ZEICHEN = { gruen: '🟢', gelb: '🟡', rot: '🔴', neutral: '⚪', hand: '✋' };

const lies = (f) => fs.readFileSync(f, 'utf8');
const ladeKatalog = () => JSON.parse(lies(KATALOG));
const musterRe = (m) => new RegExp('^' + m.split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('[^/]*') + '$');

// ---------- Verweise ----------
function verweis(s) {
  let m;
  if ((m = /^workflow:([\w.-]+\.yml)#([\w-]+)(?::(.+))?$/.exec(s))) return { typ: 'workflow', wf: m[1], job: m[2], schritt: m[3] || null, text: s };
  if ((m = /^((?:test|tools)\/[\w./*-]+\.(?:js|sh))(?:#([\w-]+))?$/.exec(s))) return { typ: 'datei', datei: path.normalize(m[1]), marke: m[2] || null, muster: m[1].includes('*'), text: s };
  return { typ: 'unbekannt', text: s };
}

// ---------- Workflows ----------
function workflowTexte() {
  const d = path.join(ROOT, '.github', 'workflows');
  return Object.fromEntries(fs.readdirSync(d).filter((f) => f.endsWith('.yml')).map((f) => [f, lies(path.join(d, f))]));
}
// Jobs einer Workflow-Datei: { id: { name, text } } (Text = Zeilen des Jobs)
function jobsVon(text) {
  const z = text.split('\n'), out = {}; let inJobs = false, akt = null;
  for (const l of z) {
    if (/^jobs:\s*$/.test(l)) { inJobs = true; continue; }
    if (!inJobs) continue;
    if (/^\S/.test(l)) { inJobs = false; akt = null; continue; }
    const m = /^ {2}([\w-]+):\s*$/.exec(l);
    if (m) { akt = out[m[1]] = { name: m[1], text: '' }; continue; }
    if (!akt) continue;
    akt.text += l + '\n';
    const n = /^ {4}name:\s*(.+)$/.exec(l); if (n && !akt.benannt) { akt.name = n[1].replace(/^['"]|['"]$/g, '').trim(); akt.benannt = true; }
  }
  return out;
}
const hatZeitplan = (text) => /^\s*schedule:/m.test(text) || /^\s*push:\s*\n\s*branches:\s*\[\s*'main'/m.test(text);

// ---------- Wo läuft eine Datei? ----------
const ZEILE = /^((?:[A-Z_][A-Z0-9_]*=\S+\s+)*)node\s+(\S+)((?:\s+\S+)*)$/;
function laeufe() {
  const karte = new Map(); // datei -> [{quelle, job, schritt}]
  const add = (z, quelle, lauf) => {
    const m = ZEILE.exec(z.trim()); if (!m) return;
    const datei = path.normalize(m[2]);
    if (/^scripts\//.test(datei)) return; // Bauschritt, keine Prüfung
    const l = karte.get(datei) || []; if (!l.some((x) => x.quelle === quelle)) l.push({ quelle, wf: 'ci.yml', ...lauf, gruppe: gruppe(datei) });
    karte.set(datei, l);
  };
  for (const [name, lauf] of Object.entries(LISTE_LAUF)) {
    for (const z of lies(path.join(ROOT, 'test', 'listen', name + '.txt')).split('\n')) if (z.trim() && !z.trim().startsWith('#')) add(z, 'test/listen/' + name + '.txt', lauf);
  }
  const sk = require(path.join(ROOT, 'package.json')).scripts;
  for (const [s, lauf] of Object.entries(NPM_LAUF)) for (const teil of (sk[s] || '').split('&&')) add(teil, 'npm run ' + s, lauf);
  return karte;
}

// ---------- Katalog prüfen ----------
function pruefe(kat = ladeKatalog()) {
  const fehler = [], warnungen = [], wf = workflowTexte(), lauf = laeufe();
  const jobs = Object.fromEntries(Object.entries(wf).map(([f, t]) => [f, jobsVon(t)]));
  const F = (id, t) => fehler.push(id + ': ' + t);
  // Zuordnung Testliste/npm-Skript → ci.yml-Job stimmt noch?
  for (const l of [...Object.values(LISTE_LAUF), ...Object.values(NPM_LAUF)]) {
    const w = l.wf || 'ci.yml', j = (jobs[w] || {})[l.job];
    if (!j) { fehler.push(w + ': Job „' + l.job + '“ fehlt (tools/pruefbibliothek.js LISTE_LAUF/NPM_LAUF anpassen)'); continue; }
    if (!j.text.includes(l.befehl)) fehler.push(w + ' Job „' + l.job + '“ ruft „' + l.befehl + '“ nicht mehr auf (LISTE_LAUF/NPM_LAUF anpassen)');
  }
  const sk = require(path.join(ROOT, 'package.json')).scripts;
  for (const [n, l] of Object.entries(LISTE_LAUF)) if (l.npm && !(sk[l.npm] || '').includes('tools/tests.js ' + n)) fehler.push('package.json: Skript „' + l.npm + '“ ruft die Liste ' + n + ' nicht auf (LISTE_LAUF anpassen)');
  for (const [d, l] of laeufe()) if (gruppe(d) === 'browser' && l.some((x) => !LISTE_LAUF[path.basename(x.quelle, '.txt')] || LISTE_LAUF[path.basename(x.quelle, '.txt')].gruppe !== 'browser')) fehler.push(d + ': Browsertest (Gruppe „browser“) steht in einer Liste ohne Browser');
  if (!Array.isArray(kat.eintraege)) return { fehler: ['katalog.json: Feld „eintraege“ fehlt'], warnungen, imBau: 0, abgedeckt: new Set() };
  const ids = new Set(), ganz = new Map(), teile = new Map(); let imBau = 0;
  const muster = [];
  for (const e of kat.eintraege) {
    const id = e.id || '(ohne id)';
    for (const k of PFLICHT) if (e[k] === undefined) F(id, 'Feld „' + k + '“ fehlt');
    for (const k of Object.keys(e)) if (!ERLAUBT.has(k)) F(id, 'unbekanntes Feld „' + k + '“');
    if (!/^[a-z]{2}-[a-z0-9-]+$/.test(e.id || '')) F(id, 'id muss die Form „xx-name“ haben (Kleinbuchstaben, Ziffern, Bindestrich)');
    if (ids.has(e.id)) F(id, 'id doppelt'); ids.add(e.id);
    if (!BEREICHE.includes(e.bereich)) F(id, 'Bereich „' + e.bereich + '“ unbekannt (' + BEREICHE.join(', ') + ')');
    if (!ARTEN.includes(e.art)) F(id, 'Art „' + e.art + '“ unbekannt (' + ARTEN.join(', ') + ')');
    if (!RISIKEN.includes(e.risiko)) F(id, 'Risiko „' + e.risiko + '“ unbekannt');
    if (typeof e.pruefung !== 'string' || e.pruefung.length < 15) F(id, '„pruefung“ fehlt oder ist zu kurz (Laiensprache, ganzer Satz)');
    if (typeof e.herkunft !== 'string' || !e.herkunft) F(id, '„herkunft“ fehlt');
    if (!Array.isArray(e.fassungen) || !e.fassungen.length || e.fassungen.some((f) => !FASSUNGEN.includes(f))) F(id, 'fassungen muss eine nicht leere Teilmenge von ' + FASSUNGEN.join(', ') + ' sein');
    if (!Array.isArray(e.wer) || !e.wer.length || e.wer.some((w) => !WER.includes(w))) F(id, 'wer muss eine nicht leere Teilmenge von ' + WER.join(', ') + ' sein');
    if (![1, 2, 3, 4, 5].includes(e.stufe)) F(id, 'stufe muss 1–5 sein (Prüfpyramide)');
    if (!Array.isArray(e.test)) { F(id, 'test muss eine Liste sein'); continue; }
    const auto = e.art === 'automatisch' || e.art === 'teilweise';
    if (auto && !e.test.length) F(id, 'Art „' + e.art + '“ braucht mindestens einen Test');
    if (!auto && e.test.length) F(id, 'Art „' + e.art + '“ darf keine Tests nennen (sonst „teilweise“)');
    if (e.art !== 'automatisch' && (typeof e.warumManuell !== 'string' || e.warumManuell.length < 20)) F(id, 'warumManuell fehlt (Pflicht bei teilweise/manuell/luecke)');
    if (e.art === 'automatisch' && e.warumManuell) F(id, 'warumManuell nur bei teilweise/manuell/luecke');
    if (e.art === 'automatisch' && (e.stufe !== 1 || e.wer.join() !== 'github')) F(id, 'automatisch heißt Stufe 1, wer ["github"]');
    if (e.status !== undefined && e.status !== 'im Bau') F(id, 'status nur „im Bau“');
    if (e.status === 'im Bau') { imBau++; if (!auto) F(id, '„im Bau“ nur bei automatisch/teilweise'); }
    if (e.label !== undefined && !/^pruefung-[a-z-]+$/.test(e.label)) F(id, 'label muss mit „pruefung-“ beginnen');
    for (const s of e.test) {
      const v = verweis(s);
      if (v.typ === 'unbekannt') { F(id, 'Verweis „' + s + '“ unbekannt (Datei test/…, tools/… oder workflow:datei.yml#job)'); continue; }
      if (v.typ === 'workflow') {
        if (!wf[v.wf]) { F(id, 'Workflow fehlt: .github/workflows/' + v.wf); continue; }
        const j = jobs[v.wf][v.job];
        if (!j) { F(id, 'Job „' + v.job + '“ fehlt in ' + v.wf); continue; }
        if (v.schritt && !j.text.includes('name: ' + v.schritt)) F(id, 'Schritt „' + v.schritt + '“ fehlt in ' + v.wf + '#' + v.job);
        continue;
      }
      if (v.muster) {
        if (e.status !== 'im Bau') { F(id, 'Muster „' + s + '“ nur mit status „im Bau“ (danach die Dateien einzeln nennen)'); continue; }
        const re = musterRe(v.datei); muster.push(re);
        const da = [...lauf.keys()].filter((d) => re.test(d));
        if (da.length) warnungen.push(id + ': ' + da.join(', ') + ' läuft schon – Dateien einzeln eintragen und „im Bau“ entfernen');
        continue;
      }
      const abs = path.join(ROOT, v.datei);
      if (!fs.existsSync(abs)) { if (e.status === 'im Bau') continue; F(id, 'Datei fehlt: ' + v.datei); continue; }
      if (!lauf.has(v.datei)) { if (e.status !== 'im Bau') F(id, v.datei + ' läuft nirgends (nicht in test/listen/regeln.txt, oberflaeche.txt oder einem npm-Skript aus ci.yml)'); }
      if (v.marke && !lies(abs).includes('[' + v.marke + ']')) F(id, v.datei + ' hat keine Testmarke [' + v.marke + ']');
      if (v.marke) { const k = v.datei + '#' + v.marke; if (teile.has(k)) F(id, k + ' steht schon bei ' + teile.get(k)); teile.set(k, id); }
      else { if (ganz.has(v.datei)) F(id, v.datei + ' steht schon bei ' + ganz.get(v.datei) + ' (jede Testdatei genau einmal; aufteilen nur mit #marke)'); ganz.set(v.datei, id); }
    }
  }
  for (const k of teile.keys()) { const d = k.split('#')[0]; if (ganz.has(d)) fehler.push(d + ': steht ganz bei ' + ganz.get(d) + ' und in Teilen (#marke) bei ' + teile.get(k)); }
  // Vollständigkeit: jede laufende Testdatei steht im Katalog
  const abgedeckt = new Set([...ganz.keys(), ...[...teile.keys()].map((k) => k.split('#')[0])]);
  for (const [d, l] of lauf) if (!abgedeckt.has(d) && !muster.some((re) => re.test(d))) fehler.push(d + ' (' + l.map((x) => x.quelle).join(', ') + ') steht in keinem Katalog-Eintrag. Eintrag in test/pruefbibliothek/katalog.json ergänzen (Jeder Fund wird Test + Katalogeintrag).');
  return { fehler, warnungen, imBau, abgedeckt };
}

function zaehlen(kat = ladeKatalog()) {
  const E = kat.eintraege, z = (f) => E.reduce((o, e) => { const k = f(e); o[k] = (o[k] || 0) + 1; return o; }, {});
  const jeBereich = {};
  for (const b of BEREICHE) jeBereich[b] = Object.fromEntries(ARTEN.map((a) => [a, E.filter((e) => e.bereich === b && e.art === a).length]));
  const auto = E.filter((e) => e.art === 'automatisch').length, teil = E.filter((e) => e.art === 'teilweise').length;
  return { gesamt: E.length, art: z((e) => e.art), risiko: z((e) => e.risiko), stufe: z((e) => e.stufe), jeBereich, imBau: E.filter((e) => e.status === 'im Bau').length,
    anteilAutomatisch: Math.round(100 * (auto + teil / 2) / E.length) };
}

// ---------- GitHub ----------
function gh() {
  const api = process.env.GITHUB_API_URL || 'https://api.github.com', repo = process.env.GITHUB_REPOSITORY, tok = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  if (!repo || !tok) return null;
  const hol = async (u, roh) => {
    const r = await fetch(u.startsWith('http') ? u : api + '/repos/' + repo + u, { headers: { authorization: 'Bearer ' + tok, accept: 'application/vnd.github+json' } });
    if (!r.ok) throw new Error(u + ': HTTP ' + r.status);
    return roh ? r.text() : r.json();
  };
  return { hol, repo };
}
const ohnePraefix = (n) => n.replace(/^[^/]+ \/ /, '');
// passt der angezeigte Job-Name zum Namen aus der YAML-Datei? (mit ${{ … }} nur der feste Anfang)
const nameRe = (yamlName) => { const fest = yamlName.split('${{')[0]; return yamlName.includes('${{') ? (n) => n.startsWith(fest.trimEnd()) : (n) => n === yamlName; };

// Alle Jobs eines Laufs, über alle Seiten: GitHub liefert höchstens 100 je Seite, die Vollerhebung hat bis 250 Teile und ihr Abschluss-Job steht hinten.
// Fehler der Abfrage (bei großen Läufen öfter HTTP 502) zweimal wiederholen, danach weitergeben statt still „keine Jobs“ zu melden.
async function jobsVonLauf(g, id, pause = 3000) {
  const alle = [];
  for (let s = 1; s <= 20; s++) {
    let r;
    for (let v = 1; ; v++) {
      try { r = await g.hol('/actions/runs/' + id + '/jobs?per_page=100&page=' + s); break; } catch (e) { if (v >= 3) throw e; await new Promise((ok) => setTimeout(ok, pause * v)); }
    }
    const j = r.jobs || []; alle.push(...j);
    if (j.length < 100) break;
  }
  return alle;
}
// Abschluss-Job („if: always()“) in einem abgebrochenen Lauf: läuft trotz Abbruch und meldet Rot, nur weil Teile fehlen – sagt nichts aus.
// Ein echter roter Test-Job in einem abgebrochenen Lauf zählt weiter.
const nurAbbruch = (run, yaml) => run.conclusion === 'cancelled' && /^ {4}if:.*always\(\)/m.test(yaml.text);

async function letzterLauf(g, wf, jobId, cache) {
  // jüngster abgeschlossener Lauf auf main, in dem der Job wirklich lief (nicht übersprungen/abgebrochen)
  const yaml = jobsVon(workflowTexte()[wf] || '')[jobId]; if (!yaml) return { fehler: 'Job unbekannt' };
  const passt = nameRe(yaml.name);
  cache.runs[wf] = cache.runs[wf] || await g.hol('/actions/workflows/' + wf + '/runs?branch=main&status=completed&per_page=12').then((r) => r.workflow_runs || []).catch((e) => ({ fehler: e.message }));
  if (cache.runs[wf].fehler) return cache.runs[wf];
  for (const run of cache.runs[wf]) {
    if (nurAbbruch(run, yaml)) continue;
    try { cache.jobs[run.id] = cache.jobs[run.id] || await jobsVonLauf(g, run.id, cache.pause); } catch (e) { return { fehler: 'Jobs von Lauf ' + run.id + ' nicht abrufbar (' + e.message + ')', unklar: true }; }
    const j = cache.jobs[run.id].filter((x) => passt(ohnePraefix(x.name)) && x.conclusion && !['skipped', 'cancelled'].includes(x.conclusion));
    if (j.length) return { run, jobs: j };
  }
  return { fehler: 'kein Lauf auf main' };
}

async function ciStand() {
  const g = gh(), out = (k, v) => { if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, k + '=' + v + '\n'); console.log(k + '=' + v); };
  if (!g) { out('ci', 'true'); out('grund', 'GitHub nicht abfragbar'); return 0; }
  const l = await letzterLauf(g, 'ci.yml', 'regeln', { runs: {}, jobs: {} });
  if (l.fehler) { out('ci', 'true'); out('grund', 'kein vollständiger CI-Lauf auf main (' + l.fehler + ')'); return 0; }
  const tage = (Date.now() - Date.parse(l.run.updated_at)) / 864e5;
  const alleGruen = (await jobsVonLauf(g, l.run.id)).filter((j) => j.conclusion && j.conclusion !== 'skipped').every((j) => j.conclusion === 'success');
  let gleich = l.run.head_sha === process.env.GITHUB_SHA;
  if (!gleich) {
    try {
      const d = require('child_process').execFileSync('git', ['diff', '--name-only', l.run.head_sha + '..HEAD'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
      gleich = d.every((f) => /\.md$|^content\/quellen\//.test(f));
    } catch (e) { gleich = false; }
  }
  const noetig = !alleGruen || tage > 7 || !gleich;
  out('ci', String(noetig));
  out('grund', noetig ? (!alleGruen ? 'letzter CI-Lauf auf main nicht grün' : tage > 7 ? 'letzter CI-Lauf älter als 7 Tage (Datums-abhängige Tests)' : 'Code seit dem letzten CI-Lauf geändert')
    : 'CI-Lauf ' + l.run.id + ' vom ' + l.run.updated_at.slice(0, 10) + ' prüfte denselben Code: wiederverwendet');
  return 0;
}

// Rote Zeilen einer Testliste aus dem Job-Protokoll (tools/tests.js schreibt „N von M Tests ROT (liste, …):\n- zeile“)
function roteZeilen(log) {
  const z = log.split('\n').map((x) => x.replace(/^\S+Z /, '')), rot = new Set(), gruen = new Set();
  for (let i = 0; i < z.length; i++) {
    let m;
    if ((m = /Tests ROT \(([\w, ]+?)(?: Teil \d+\/\d+)?, \d+ s\)/.exec(z[i]))) for (let k = i + 1; k < z.length && /^- /.test(z[k]); k++) rot.add(z[k].slice(2).trim());
    if ((m = /^Alle \d+ Tests bestanden \(([\w, ]+?)(?: Teil|,)/.exec(z[i]))) m[1].split(', ').forEach((n) => gruen.add(n));
  }
  return { rot, gruen };
}

async function bewerte(kat, offline) {
  const g = offline ? null : gh(), cache = { runs: {}, jobs: {} }, wfText = workflowTexte(), lauf = laeufe(), logs = {};
  let dieser = [];
  if (g && process.env.GITHUB_RUN_ID) dieser = await jobsVonLauf(g, process.env.GITHUB_RUN_ID).catch(() => []);
  let issues = [];
  if (g) issues = await g.hol('/issues?state=open&per_page=100').then((r) => r.filter((i) => !i.pull_request)).catch(() => []);
  // Ergebnis eines Jobs (bzw. Schritts) – zuerst dieser Lauf (ci.yml als „CI / …“ aufgerufen, eigene Jobs), sonst letzter Lauf auf main
  const jobErgebnis = async (wf, jobId, schritt) => {
    const yaml = jobsVon(wfText[wf] || '')[jobId]; if (!yaml) return { s: 'rot', w: 'Job ' + wf + '#' + jobId + ' fehlt' };
    const passt = nameRe(yaml.name);
    let jobs = dieser.filter((j) => (wf === 'ci.yml' ? /^CI \/ /.test(j.name) : wf === 'pruefbibliothek.yml' && !j.name.includes(' / ')) && passt(ohnePraefix(j.name)) && j.conclusion && !['skipped', 'cancelled'].includes(j.conclusion));
    let wo = 'in diesem Lauf', datum = new Date().toISOString();
    if (!jobs.length) {
      if (!g) return { s: 'gelb', w: 'nicht abgefragt (ohne GitHub)' };
      const l = await letzterLauf(g, wf, jobId, cache);
      if (l.fehler) return l.unklar || hatZeitplan(wfText[wf]) ? { s: 'gelb', w: wf + ': ' + l.fehler } : { s: 'neutral', w: wf + ' lief noch nicht auf main (nur auf Anstoß, vor einer Version)' };
      jobs = l.jobs; datum = l.run.updated_at; wo = 'letzter Lauf auf main am ' + datum.slice(0, 10) + ' (' + l.run.html_url + ')';
    }
    let teil = jobs;
    if (schritt) {
      const st = jobs.flatMap((j) => (j.steps || []).filter((x) => x.name.startsWith(schritt)).map((x) => ({ ...x, job: j })));
      if (!st.length || st.every((x) => !x.conclusion || x.conclusion === 'skipped')) return { s: 'gelb', w: 'Schritt „' + schritt + '“ lief nicht (' + wo + ')' };
      teil = st;
    }
    const rot = teil.filter((x) => !['success', 'neutral'].includes(x.conclusion));
    const tage = (Date.now() - Date.parse(datum)) / 864e5, max = MAX_TAGE[wf];
    if (rot.length) return { s: 'rot', w: wf + '#' + jobId + (schritt ? ' „' + schritt + '“' : '') + ': ' + rot.map((x) => x.conclusion).join(', ') + ' – ' + wo, jobs: rot.map((x) => x.job || x) };
    if (max && tage > max) return { s: 'gelb', w: 'veraltet: ' + wo + ' (höchstens ' + max + ' Tage)' };
    if (!max && !hatZeitplan(wfText[wf])) return { s: 'gruen', w: wo + ' (läuft nur auf Anstoß)' };
    return { s: 'gruen', w: wo };
  };
  const status = async (v) => {
    if (v.typ === 'workflow') return jobErgebnis(v.wf, v.job, v.schritt);
    if (v.typ !== 'datei') return { s: 'rot', w: 'unbekannter Verweis' };
    const l = lauf.get(v.datei); if (!l) return { s: 'rot', w: 'läuft nirgends' };
    const erg = [];
    for (const x of l) {
      const r = await jobErgebnis(x.wf || 'ci.yml', x.job, x.schritt);
      if (r.s === 'rot' && x.quelle.startsWith('test/listen/') && g) { // genauer: welche Zeilen der Liste waren rot?
        const name = path.basename(x.quelle, '.txt'); const zr = { rot: new Set(), gruen: new Set() };
        for (const j of r.jobs || []) {
          if (!logs[j.id]) logs[j.id] = await g.hol('/actions/jobs/' + j.id + '/logs', true).catch(() => '');
          const t = roteZeilen(logs[j.id]); t.rot.forEach((z) => zr.rot.add(z)); t.gruen.forEach((n) => zr.gruen.add(n));
        }
        const zeilen = lies(path.join(ROOT, x.quelle)).split('\n').map((z) => z.trim()).filter((z) => ZEILE.test(z) && path.normalize(ZEILE.exec(z)[2]) === v.datei);
        const meineRot = zeilen.filter((z) => zr.rot.has(z));
        if (meineRot.length) { erg.push({ s: 'rot', w: 'rot: ' + meineRot.join('; ') + ' (' + r.w + ')' }); continue; }
        if (zr.rot.size || zr.gruen.has(name)) { erg.push({ s: 'gruen', w: 'diese Datei grün, andere Tests der Liste rot' }); continue; }
      }
      erg.push(r);
    }
    return erg.find((x) => x.s === 'rot') || erg.find((x) => x.s === 'gelb') || erg.find((x) => x.s === 'neutral') || erg[0];
  };
  const out = [];
  for (const e of kat.eintraege) {
    if (e.art === 'manuell' || e.art === 'luecke') { out.push({ e, s: 'hand', teile: [] }); continue; }
    if (e.status === 'im Bau') { out.push({ e, s: 'gelb', teile: [{ v: e.test.join(', '), s: 'gelb', w: 'Test im Bau' }] }); continue; }
    if (e.nurPR) { out.push({ e, s: 'neutral', teile: [{ v: e.test.join(', '), s: 'neutral', w: 'läuft nur bei Pull Requests' }] }); continue; }
    const teile = [];
    for (const s of e.test) { const v = verweis(s); teile.push({ v: s, ...(await status(v)) }); }
    const offen = e.label ? issues.filter((i) => i.labels.some((l) => l.name === e.label)) : [];
    for (const i of offen) teile.push({ v: 'Issue #' + i.number, s: 'rot', w: 'offener Befund (' + e.label + '): ' + i.title });
    const s = teile.some((t) => t.s === 'rot') ? 'rot' : teile.some((t) => t.s === 'gelb') ? 'gelb' : teile.every((t) => t.s === 'neutral') ? 'neutral' : 'gruen';
    out.push({ e, s, teile: teile.map(({ jobs, ...t }) => t) });
  }
  const fremd = issues.filter((i) => i.labels.some((l) => /^pruefung-/.test(l.name)) && !kat.eintraege.some((e) => e.label && i.labels.some((l) => l.name === e.label)) && !i.labels.some((l) => l.name === 'pruefung-bibliothek'));
  return { b: out, fremd };
}

function bericht(kat, { b, fremd }, kopf) {
  const z = [], wertbar = b.filter((x) => !['hand', 'neutral'].includes(x.s));
  const n = (s) => wertbar.filter((x) => x.s === s).length;
  const gesamt = n('rot') ? 'rot' : n('gelb') ? 'gelb' : 'gruen';
  z.push('# Prüfbibliothek – Wochenbericht ' + ZEICHEN[gesamt], '', kopf, '');
  z.push('**Kurz:** ' + n('gruen') + ' von ' + wertbar.length + ' automatischen Prüfungen grün, ' + n('rot') + ' rot, ' + n('gelb') + ' gelb (veraltet, nicht gelaufen oder Test im Bau). ' +
    b.filter((x) => x.s === 'neutral').length + ' laufen nur vor einer Version oder bei Pull Requests (⚪). ' +
    b.filter((x) => x.s === 'hand').length + ' Prüfungen macht ein Mensch oder Prüf-Agent (✋, Rest-Prüfauftrag in docs/PRUEFBIBLIOTHEK.md).', '');
  z.push('So lesen: 🟢 grün · 🟡 ansehen (veraltet, nicht gelaufen, im Bau) · 🔴 rot: vor dem nächsten Bau beheben · ⚪ läuft nur auf Anstoß · ✋ von Hand', '');
  z.push('| Bereich | Ampel | 🟢 | 🔴 | 🟡 | ⚪ | ✋ von Hand | davon Lücken |', '|---|---|---|---|---|---|---|---|');
  for (const ber of BEREICHE) {
    const l = b.filter((x) => x.e.bereich === ber), c = (s) => l.filter((x) => x.s === s).length;
    const amp = c('rot') ? 'rot' : c('gelb') ? 'gelb' : 'gruen';
    z.push('| ' + ber + ' | ' + ZEICHEN[amp] + ' | ' + c('gruen') + ' | ' + c('rot') + ' | ' + c('gelb') + ' | ' + c('neutral') + ' | ' + c('hand') + ' | ' + l.filter((x) => x.e.art === 'luecke').length + ' |');
  }
  // Landkarte aller Funktionen und Abläufe (tools/landkarte.js, Qualitätstor Punkt 1): Ampel aus der ausgelieferten Fassung (Start); die anderen nur zur Information
  let lkRot = false;
  try {
    const LK = require('./landkarte.js'), r = LK.erstelle(), k = LK.kurzwerte(r);
    const af = LK.ampel(k.funktionen), aa = LK.ampel(k.ablaeufe); lkRot = af === 'rot' || aa === 'rot';
    z.push('', '## Landkarte: Abdeckung durch Tests (Ziel 100 %)', '', '| Fassung | Funktionen | Abläufe am Stück |', '|---|---|---|');
    for (const f of LK.FASSUNG_IDS) { const aus = r.fassungen[f].ausgeliefert, zeich = (p) => (aus ? ZEICHEN[LK.ampel(p)] + ' ' : ''); z.push('| ' + r.fassungen[f].name + (aus ? ' (ausgeliefert, Pflicht)' : ' (nicht ausgeliefert)') + ' | ' + zeich(k.je[f].funktionen) + k.je[f].funktionen + ' % | ' + zeich(k.je[f].ablaeufe) + k.je[f].ablaeufe + ' % |'); }
    z.push('', 'Funktionen ' + ZEICHEN[af] + ' ' + k.funktionen + ' %, Abläufe ' + ZEICHEN[aa] + ' ' + k.ablaeufe + ' % (ausgelieferte Fassung; Pflicht ' + LK.SCHWELLE + ' %, ' + r.ausnahmen.length + ' begründete Ausnahmen). Liste der Lücken: docs/LANDKARTE.md (`node tools/landkarte.js --schreiben`).');
  } catch (e) { z.push('', '## Landkarte', '', '🟡 nicht erstellt: ' + String(e.message).split('\n')[0]); }
  const liste = (titel, l, nurRot) => {
    z.push('', '## ' + titel + (l.length ? ' (' + l.length + ')' : ''), '');
    if (!l.length) { z.push('Keine.'); return; }
    for (const x of l) {
      z.push('- **' + x.e.id + '** (' + x.e.bereich + ', Risiko ' + x.e.risiko + '): ' + x.e.pruefung);
      for (const t of x.teile.filter((t) => (nurRot ? t.s === 'rot' : t.s !== 'gruen'))) z.push('  - `' + t.v + '`: ' + (t.w || t.s));
    }
  };
  liste('Rote Prüfungen', b.filter((x) => x.s === 'rot'), true);
  liste('Gelb: ansehen', b.filter((x) => x.s === 'gelb'), false);
  if (fremd.length) { z.push('', '## Weitere offene Prüf-Befunde', ''); for (const i of fremd) z.push('- #' + i.number + ' [' + i.labels.map((l) => l.name).join(', ') + '] ' + i.title); }
  z.push('', '## Was dieser Bericht nicht prüft', '', 'Einträge „teilweise“, „manuell“ und „luecke“ (✋) stehen im Rest-Prüfauftrag (`node tools/pruefbibliothek.js --rest`, ' +
    'Anleitung docs/PRUEFBIBLIOTHEK.md). Den macht ein Prüf-Agent vor jeder Version nach der Prüfpyramide, zusammen mit dem Unterschied seit der letzten Prüfung.');
  return { md: z.join('\n') + '\n', gesamt: lkRot ? 'rot' : gesamt };
}

// Rest-Prüfauftrag für Prüf-Agenten: alles, was nicht vollautomatisch ist, nach Stufe, dazu der Unterschied seit der letzten Prüfung
function rest(seit) {
  const kat = ladeKatalog(), z = [];
  const stufen = { 2: 'Stufe 2 – Opus je PR (nur die Änderung)', 3: 'Stufe 3 – Fable: Rechtsprüfung (Regeln, Beträge, Grenzen, Fristen, Rechtsaussagen)', 4: 'Stufe 4 – Opus vor einer Version: Urteilsfragen (nur Neues)', 5: 'Stufe 5 – David: echte Geräte, Nutzer, Muttersprachler, Verträge', 1: 'Stufe 1 – automatisch mit Handarbeit (Befunde abarbeiten)' };
  z.push('# Rest-Prüfauftrag (Prüfbibliothek, Stand ' + new Date().toISOString().slice(0, 10) + ')', '');
  if (seit) {
    let log = '', dateien = '';
    try {
      const cp = require('child_process');
      log = cp.execFileSync('git', ['log', '--oneline', '--no-merges', seit + '..HEAD'], { cwd: ROOT, encoding: 'utf8' });
      dateien = cp.execFileSync('git', ['diff', '--stat=120', seit + '..HEAD', '--', 'src', 'erweiterungen', 'scripts', 'content', 'docs/*.html'], { cwd: ROOT, encoding: 'utf8' });
    } catch (e) { log = '(git: ' + e.message.split('\n')[0] + ')'; }
    z.push('## Unterschied seit der letzten Prüfung (' + seit + ')', '', '```', log.trim().split('\n').slice(0, 80).join('\n'), '```', '', '```', dateien.trim().split('\n').slice(-60).join('\n'), '```', '');
  }
  for (const s of [3, 4, 2, 5, 1]) {
    const l = kat.eintraege.filter((e) => e.art !== 'automatisch' && e.stufe === s);
    if (!l.length) continue;
    z.push('## ' + stufen[s], '', '| id | Bereich | Risiko | Prüfung | Warum nicht automatisch | Wann |', '|---|---|---|---|---|---|');
    for (const e of l) z.push('| ' + e.id + (e.art === 'luecke' ? ' (Lücke)' : '') + ' | ' + e.bereich + ' | ' + e.risiko + ' | ' + e.pruefung + ' | ' + e.warumManuell + ' | ' + e.turnus + ' |');
    z.push('');
  }
  z.push('Jeder Fund wird ein Test und ein Katalogeintrag (oder ergänzt einen vorhandenen). Risiko niedrig: nur Tests, kein Agent.');
  return z.join('\n') + '\n';
}

// ---------- Aufruf ----------
async function main() {
  const a = process.argv.slice(2), opt = (k) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  if (a.includes('--pruefen')) {
    const r = pruefe();
    r.warnungen.forEach((w) => console.log('WARNUNG ' + w));
    if (r.fehler.length) { console.log('FEHLER im Katalog:\n- ' + r.fehler.join('\n- ')); return 1; }
    console.log('Katalog in Ordnung (' + ladeKatalog().eintraege.length + ' Prüfungen, ' + r.imBau + ' im Bau)'); return 0;
  }
  if (a.includes('--zaehlen')) { console.log(JSON.stringify(zaehlen(), null, 1)); return 0; }
  if (a.includes('--rest')) { process.stdout.write(rest(opt('--seit'))); return 0; }
  if (a.includes('--ci-stand')) return ciStand();
  if (a.includes('--bericht')) {
    const kat = ladeKatalog(), erg = await bewerte(kat, a.includes('--offline'));
    const kopf = 'Stand ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC' + (process.env.GITHUB_SHA ? ', Commit ' + process.env.GITHUB_SHA.slice(0, 9) : '') +
      ', Katalog ' + kat.eintraege.length + ' Prüfungen' + (process.env.CI_GRUND ? '. CI: ' + process.env.CI_GRUND : '');
    const { md, gesamt } = bericht(kat, erg, kopf);
    if (opt('--md')) fs.writeFileSync(opt('--md'), md); else process.stdout.write(md);
    if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify({ gesamt, eintraege: erg.b.map((x) => ({ id: x.e.id, bereich: x.e.bereich, art: x.e.art, status: x.s, teile: x.teile })) }, null, 1));
    console.log('Gesamt: ' + gesamt);
    return gesamt === 'rot' ? 1 : 0;
  }
  console.log('Aufruf: node tools/pruefbibliothek.js --pruefen | --zaehlen | --rest [--seit <commit>] | --ci-stand | --bericht [--md f] [--json f] [--offline]');
  return 2;
}
module.exports = { KATALOG, BEREICHE, ARTEN, RISIKEN, FASSUNGEN, WER, ladeKatalog, verweis, laeufe, gruppe, jobsVon, workflowTexte, pruefe, zaehlen, roteZeilen, rest, letzterLauf };
if (require.main === module) main().then((c) => process.exit(c), (e) => { console.error(e); process.exit(1); });
