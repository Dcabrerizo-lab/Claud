// Tor 1 der Abgabe-Prüfung (docs/ABGABE-PRUEFUNG.md, David 27.12.2026): startet alle Prüfläufe auf GitHub für EINEN festen Stand und fasst sie zusammen.
//   node tools/abgabe.js --start [Zweig]    stößt alle Läufe an (braucht gh mit actions:write; in CI: .github/workflows/abgabe.yml)
//   node tools/abgabe.js --bericht <Zweig> [Commit]   Tabelle für das Freigabeblatt: je Prüfung Ergebnis, Datum, Link; Ausgang 1, wenn etwas fehlt oder rot ist
//   node tools/abgabe.js --liste            zeigt nur, was läuft
// Gewertet wird nur ein Lauf auf genau diesem Commit. Ein grüner Lauf auf einem anderen Stand zählt nicht.
// Der Abgleich mit den amtlichen Rechnern schreibt Testfälle in seinen Zweig, läuft deshalb auf einer Kopie „abgabe/amtlich-<commit>“ (gleicher Startstand).
'use strict';
const { execFileSync } = require('child_process');
const REPO = process.env.GITHUB_REPOSITORY || 'Dcabrerizo-lab/Claud';
const LAEUFE = [
  { wf: 'ci.yml', name: 'Alle Tests bei jeder Änderung', eingaben: {} },
  { wf: 'freigabe.yml', name: 'Freigabe-Prüfung (jeder Knopf, Update, Daten)', eingaben: { app: 'solo' } },
  { wf: 'layout-waechter.yml', name: 'Layout auf Handy, Tablet, PC', eingaben: {} },
  { wf: 'browser-engines.yml', name: 'WebKit (iPhone-Technik) und Firefox', eingaben: {} },
  { wf: 'schwer.yml', name: 'Schwere Tests, Emulator, Netzmitschnitt, iOS', eingaben: {} },
  { wf: 'android-alt.yml', name: 'Ältere Android-Handys', eingaben: {} },
  { wf: 'mutation-ablaeufe.yml', name: 'Eingebaute Fehler: Abläufe und Anträge', eingaben: {} },
  { wf: 'vordruck-waechter.yml', name: 'Vordruck-Wächter und Ausfüll-Nachweis', eingaben: {} },
  { wf: 'gross-abgleich.yml', name: 'Amtliche Rechner, großer Abgleich', eingaben: {}, kopie: true },
  { wf: 'gross-schwer.yml', name: 'Amtliche Rechner, Grenzfälle', eingaben: {}, kopie: true }
];
const kopieZweig = (sha) => 'abgabe/amtlich-' + sha.slice(0, 9);
const gh = (...a) => execFileSync('gh', ['api', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const kopf = (zweig) => gh('repos/' + REPO + '/git/ref/heads/' + zweig, '--jq', '.object.sha').trim();

function starten(zweig) {
  const sha = kopf(zweig), kopie = kopieZweig(sha); let fehler = 0;
  console.log('Abgabestand: ' + zweig + ' ' + sha);
  try { gh('-X', 'POST', 'repos/' + REPO + '/git/refs', '-f', 'ref=refs/heads/' + kopie, '-f', 'sha=' + sha); } catch (e) { if (!/already exists/.test(String(e.stderr) + e.stdout)) { console.log('FEHLER: Kopie ' + kopie + ' nicht angelegt'); fehler++; } }
  for (const l of LAEUFE) {
    const ref = l.kopie ? kopie : zweig, ein = Object.entries(l.eingaben).flatMap(([k, v]) => ['-f', 'inputs[' + k + ']=' + v]);
    try { gh('-X', 'POST', 'repos/' + REPO + '/actions/workflows/' + l.wf + '/dispatches', '-f', 'ref=' + ref, ...ein); console.log('angestoßen: ' + l.wf + ' auf ' + ref); } catch (e) {
      fehler++; console.log('FEHLER: ' + l.wf + ' nicht gestartet (' + String(e.stderr || e.message).trim().slice(0, 200) + ')');
    }
  }
  console.log(fehler ? fehler + ' Läufe nicht gestartet' : 'Alle ' + LAEUFE.length + ' Läufe angestoßen');
  return fehler ? 1 : 0;
}
// Der neueste fertige oder laufende Lauf auf genau diesem Commit; abgebrochene zählen nicht als Ergebnis
function werten(l, laeufe) {
  const r = laeufe.filter((x) => x.conclusion !== 'cancelled' && x.conclusion !== 'skipped').sort((a, b) => (a.created_at < b.created_at ? 1 : -1))[0];
  if (!r) return { ampel: '⚪', text: 'nicht gelaufen', url: '' };
  if (r.status !== 'completed') return { ampel: '🟡', text: 'läuft noch', url: r.html_url };
  return { ampel: r.conclusion === 'success' ? '🟢' : '🔴', text: (r.conclusion === 'success' ? 'grün' : 'rot') + ', ' + r.created_at.slice(0, 10), url: r.html_url };
}
function tabelle(zweig, sha, zeilen) {
  const offen = zeilen.filter((z) => z.e.ampel !== '🟢').length;
  return { offen, md: ['# Tor 1 – Prüfläufe für ' + sha.slice(0, 9) + ' (' + zweig + ')', '', offen ? '**Nicht bestanden:** ' + offen + ' von ' + zeilen.length + ' offen oder rot.' : '**Bestanden:** alle ' + zeilen.length + ' grün auf genau diesem Stand.', '',
    '| Prüfung | Ergebnis | Lauf |', '|---|---|---|'].concat(zeilen.map((z) => '| ' + z.l.name + ' | ' + z.e.ampel + ' ' + z.e.text + ' | ' + (z.e.url || '–') + ' |')).join('\n') };
}
function berichten(zweig, commit) {
  const sha = commit ? gh('repos/' + REPO + '/commits/' + commit, '--jq', '.sha').trim() : kopf(zweig);
  const zeilen = LAEUFE.map((l) => ({ l, e: werten(l, JSON.parse(gh('repos/' + REPO + '/actions/workflows/' + l.wf + '/runs?head_sha=' + sha + '&per_page=30')).workflow_runs) }));
  const t = tabelle(zweig, sha, zeilen);
  console.log(t.md);
  return t.offen ? 1 : 0;
}
if (require.main === module) {
  const [was, zweig, commit] = process.argv.slice(2);
  if (was === '--start') process.exit(starten(zweig || 'main'));
  if (was === '--bericht') process.exit(berichten(zweig || 'main', commit));
  if (was === '--liste') { LAEUFE.forEach((l) => console.log(l.wf + '  ' + l.name + (l.kopie ? '  (auf einer Kopie)' : ''))); process.exit(0); }
  console.log('Aufruf: node tools/abgabe.js --start [Zweig] | --bericht <Zweig> [Commit] | --liste'); process.exit(2);
}
module.exports = { LAEUFE, werten, tabelle, kopieZweig };
