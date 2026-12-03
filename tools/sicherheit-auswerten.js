// Auswertung des Sicherheits-Scans der Abhängigkeiten (.github/workflows/sicherheit-abhaengigkeiten.yml).
// Eingaben: OSV-Scanner-Ergebnis (JSON, --format json) und npm-audit-Ergebnisse (npm audit --omit=dev --json) je Lockfile.
// Ausgabe: Bericht (Markdown) auf stdout bzw. in die Datei aus --bericht; „befund=true|false“ in $GITHUB_OUTPUT.
//
// Befund (= Issue mit Label pruefung-sicherheit) nur für Pakete, die mit der App ausgeliefert werden:
// - npm audit (nur Laufzeit-Abhängigkeiten, --omit=dev): Schweregrad „high“ oder „critical“.
// - OSV: Paket nicht nur in der Gruppe „dev“ und höchster CVSS-Wert ab 7.0 (CVSS v3/v4: 7.0–8.9 hoch, 9.0–10 kritisch,
//   FIRST, CVSS v3.1 Specification, Abschnitt 5 „Qualitative Severity Rating Scale“) oder Schadcode-Meldung (Kennung MAL-…).
// Entwicklungswerkzeuge (dev, z. B. Capacitor-CLI, ESLint, Playwright) landen nicht in der App: sie stehen nur im Bericht.
//
// Aufruf: node tools/sicherheit-auswerten.js --osv osv.json [--audit name=datei.json ...] [--dateien "a, b"] [--fehlt "Grund"] [--bericht bericht.md]
'use strict';
const fs = require('fs');

const args = process.argv.slice(2);
const opt = { audit: [] };
for (let i = 0; i < args.length; i += 2) {
  const k = args[i].replace(/^--/, '');
  if (k === 'audit') opt.audit.push(args[i + 1]); else opt[k] = args[i + 1];
}
const lies = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return { _fehler: String(e.message || e) }; } };

const zeilen = [];
let befund = false;
const prod = [];
const dev = [];

// --- OSV ---
const osv = opt.osv ? lies(opt.osv) : { results: [] };
const quellen = [];
if (osv._fehler) zeilen.push('OSV-Ergebnis nicht lesbar: ' + osv._fehler);
for (const r of osv.results || []) {
  const quelle = String((r.source && r.source.path) || '').replace(/^.*?\/(app\/|package-lock|gradle|Package\.resolved)/, '$1');
  quellen.push(quelle);
  for (const p of r.packages || []) {
    const nurDev = (p.dependency_groups || []).length > 0 && p.dependency_groups.every((g) => g === 'dev');
    for (const g of p.groups || []) {
      const score = parseFloat(g.max_severity);
      const mal = (g.ids || []).some((id) => id.startsWith('MAL-'));
      const eintrag = {
        paket: p.package.name, version: p.package.version, oekosystem: p.package.ecosystem, quelle,
        id: (g.ids || [])[0], score: Number.isFinite(score) ? score : null, mal,
        fix: ((p.vulnerabilities || []).find((v) => (g.ids || []).includes(v.id)) || {}).affected
      };
      if (nurDev) dev.push(eintrag); else prod.push(eintrag);
      if (!nurDev && (mal || (Number.isFinite(score) && score >= 7))) { eintrag.befund = true; befund = true; }
    }
  }
}

// --- npm audit ---
const audits = opt.audit.map((x) => {
  const [name, datei] = x.split('=');
  const a = lies(datei);
  const v = (a.metadata && a.metadata.vulnerabilities) || {};
  const hoch = (v.high || 0) + (v.critical || 0);
  if (hoch > 0) befund = true;
  const pakete = Object.values(a.vulnerabilities || {}).filter((y) => y.severity === 'high' || y.severity === 'critical').map((y) => y.name + ' (' + y.severity + ')');
  return { name, v, hoch, pakete, fehler: a._fehler || (a.error && a.error.summary) };
});

const stufe = (s) => (s === null ? 'unbekannt' : s >= 9 ? 'kritisch' : s >= 7 ? 'hoch' : s >= 4 ? 'mittel' : 'niedrig');
const fixVon = (e) => {
  for (const af of e.fix || []) for (const rg of af.ranges || []) for (const ev of rg.events || []) if (ev.fixed) return ev.fixed;
  return '–';
};

zeilen.push('## Sicherheit der Abhängigkeiten', '');
zeilen.push('Ergebnis: ' + (befund ? '**Befund** (hoch/kritisch in ausgelieferten Paketen)' : '**kein Befund** in ausgelieferten Paketen'), '');
zeilen.push('| Prüfung | Ergebnis |', '|---|---|');
for (const a of audits) {
  zeilen.push('| npm audit --omit=dev (' + a.name + ') | ' + (a.fehler ? 'Fehler: ' + a.fehler : 'kritisch ' + (a.v.critical || 0) + ', hoch ' + (a.v.high || 0) + ', mittel ' + (a.v.moderate || 0) + ', niedrig ' + (a.v.low || 0) + (a.pakete.length ? ' – ' + a.pakete.join(', ') : '')) + ' |');
}
zeilen.push('| OSV-Scanner, geprüfte Dateien | ' + (opt.dateien || [...new Set(quellen)].join(', ') || '–') + ' |');
if (opt.fehlt) zeilen.push('| nicht geprüft | ' + opt.fehlt + ' |');
zeilen.push('| OSV, ausgelieferte Pakete | ' + prod.length + ' Meldungen, davon hoch/kritisch/Schadcode ' + prod.filter((e) => e.befund).length + ' |');
zeilen.push('| OSV, nur Entwicklungswerkzeuge (dev) | ' + dev.length + ' Meldungen (nicht in der App, nur zur Info) |');
zeilen.push('');
const tabelle = (liste, titel) => {
  if (!liste.length) return;
  zeilen.push('**' + titel + '**', '', '| Paket | Version | Ökosystem | Datei | Meldung | CVSS | Stufe | behoben in |', '|---|---|---|---|---|---|---|---|');
  liste.sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 60).forEach((e) => {
    zeilen.push('| ' + e.paket + ' | ' + e.version + ' | ' + e.oekosystem + ' | ' + e.quelle + ' | [' + e.id + '](https://osv.dev/' + e.id + ') | ' + (e.score === null ? '–' : e.score) + ' | ' + (e.mal ? 'Schadcode' : stufe(e.score)) + ' | ' + fixVon(e) + ' |');
  });
  if (liste.length > 60) zeilen.push('', '… und ' + (liste.length - 60) + ' weitere.');
  zeilen.push('');
};
tabelle(prod, 'Ausgelieferte Pakete');
tabelle(dev, 'Nur Entwicklungswerkzeuge (dev)');
zeilen.push('So lesen: „behoben in“ = erste Version ohne die Lücke. Ausgelieferte Pakete mit Stufe hoch/kritisch zeitnah aktualisieren (npm update bzw. Version in app/android/variables.gradle), danach Tests und Store-Build nur auf Anweisung.');

const text = zeilen.join('\n') + '\n';
if (opt.bericht) fs.writeFileSync(opt.bericht, text);
process.stdout.write(text);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'befund=' + befund + '\n');
