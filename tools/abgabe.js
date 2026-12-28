// Tor 1 der Abgabe-Prüfung (docs/ABGABE-PRUEFUNG.md, David 27.12.2026): startet alle Prüfläufe auf GitHub für EINEN festen Stand und fasst sie zusammen.
//   node tools/abgabe.js --start [Zweig]    stößt alle Läufe an (braucht gh mit actions:write; in CI: .github/workflows/abgabe.yml)
//   node tools/abgabe.js --bericht <Zweig> [Commit]   Tabelle für das Freigabeblatt: je Prüfung Ergebnis, Datum, Link; Ausgang 1, wenn etwas fehlt oder rot ist
//   node tools/abgabe.js --liste            zeigt nur, was läuft
// Gewertet wird nur ein Lauf auf genau diesem Commit. Ein grüner Lauf auf einem anderen Stand zählt nicht.
// Der Abgleich mit den amtlichen Rechnern schreibt Testfälle in seinen Zweig, läuft deshalb auf einer Kopie „abgabe/amtlich-<commit>-<zeit>“ (gleicher Startstand).
'use strict';
const { execFileSync } = require('child_process');
const REPO = process.env.GITHUB_REPOSITORY || 'Dcabrerizo-lab/Claud';
const LAEUFE = [
  { wf: 'ci.yml', name: 'Alle Tests bei jeder Änderung', eingaben: {}, pflicht: ['^Tests \\(Regeln', '^Tests a ', '^Android$', '^iOS'] },
  { wf: 'freigabe.yml', name: 'Freigabe-Prüfung (jeder Knopf, Update, Daten)', eingaben: {}, pflicht: ['^10 Klick.*solo', '^11–15 \\(solo', '^Ampel$'] },
  { wf: 'layout-waechter.yml', name: 'Layout auf Handy, Tablet, PC', eingaben: {}, pflicht: ['Teil 1/2', 'Teil 2/2'] },
  { wf: 'klick-ziele.yml', name: 'Jeder Klick ans richtige Ziel', eingaben: {}, pflicht: ['Klick-Ziele 1/20', 'Klick-Ziele 2/20', 'Klick-Ziele 3/20', 'Klick-Ziele 4/20', 'Klick-Ziele 5/20', 'Klick-Ziele 6/20', 'Klick-Ziele 7/20', 'Klick-Ziele 8/20', 'Klick-Ziele 9/20', 'Klick-Ziele 10/20', 'Klick-Ziele 11/20', 'Klick-Ziele 12/20', 'Klick-Ziele 13/20', 'Klick-Ziele 14/20', 'Klick-Ziele 15/20', 'Klick-Ziele 16/20', 'Klick-Ziele 17/20', 'Klick-Ziele 18/20', 'Klick-Ziele 19/20', 'Klick-Ziele 20/20', 'Klick-Ziele gesamt'] },
  { wf: 'browser-engines.yml', name: 'WebKit (iPhone-Technik) und Firefox', eingaben: {}, pflicht: ['webkit', 'firefox'] },
  { wf: 'schwer.yml', name: 'Schwere Tests, Emulator, Netzmitschnitt, iOS', eingaben: {}, pflicht: ['^Rastertest', '^Logik-Test', '^Mutationstest', '^Browsertests', '^Prüfbibliothek Oberfläche', '^Android-Emulator API 26$', '^Android-Emulator API 30$', '^Android-Emulator API 35$', '^Fototest', '^iOS'] },
  { wf: 'android-alt.yml', name: 'Ältere Android-Handys', eingaben: {}, pflicht: ['API 24 start', 'API 28 start'] },
  { wf: 'mutation-ablaeufe.yml', name: 'Eingebaute Fehler: Abläufe und Anträge', eingaben: {}, pflicht: ['^Gesamtquote Mutationstest Abläufe', '^Gesamtquote Mutationstest Anträge', '^Zufallsreisen groß \\(start', '^Grundregeln'], titel: '(128 + 200)' },
  { wf: 'vordruck-waechter.yml', name: 'Vordruck-Wächter und Ausfüll-Nachweis', eingaben: {}, pflicht: ['^pruefen$', '^ausfuellen$', '^mitliefern'] },
  { wf: 'gross-abgleich.yml', name: 'Amtliche Rechner, großer Abgleich', eingaben: {}, kopie: true, pflicht: ['^auswerten$'] },
  { wf: 'gross-schwer.yml', name: 'Amtliche Rechner, Grenzfälle', eingaben: {}, kopie: true, pflicht: ['^auswerten$'] }
];
// je Start ein neuer Name: Nach dem Abgleich steht die Kopie auf einem anderen Commit und würde beim zweiten Mal nicht mehr zum Abgabestand passen
const kopieZweig = (sha, zeit = Date.now()) => 'abgabe/amtlich-' + sha.slice(0, 9) + '-' + Math.floor(zeit / 1000);
const gh = (...a) => execFileSync('gh', ['api', ...a], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const kopf = (zweig) => gh('repos/' + REPO + '/git/ref/heads/' + zweig, '--jq', '.object.sha').trim();

function starten(zweig) {
  const sha = kopf(zweig), kopie = kopieZweig(sha); let fehler = 0;
  console.log('Abgabestand: ' + zweig + ' ' + sha);
  try { gh('-X', 'POST', 'repos/' + REPO + '/git/refs', '-f', 'ref=refs/heads/' + kopie, '-f', 'sha=' + sha); } catch (e) { console.log('FEHLER: Kopie ' + kopie + ' nicht angelegt'); fehler++; }
  for (const l of LAEUFE) {
    const ref = l.kopie ? kopie : zweig, ein = Object.entries(l.eingaben).flatMap(([k, v]) => ['-f', 'inputs[' + k + ']=' + v]);
    try { gh('-X', 'POST', 'repos/' + REPO + '/actions/workflows/' + l.wf + '/dispatches', '-f', 'ref=' + ref, ...ein); console.log('angestoßen: ' + l.wf + ' auf ' + ref); } catch (e) {
      fehler++; console.log('FEHLER: ' + l.wf + ' nicht gestartet (' + String(e.stderr || e.message).trim().slice(0, 200) + ')');
    }
  }
  console.log(fehler ? fehler + ' Läufe nicht gestartet' : 'Alle ' + LAEUFE.length + ' Läufe angestoßen');
  return fehler ? 1 : 0;
}
// Der neueste von Hand gestartete Lauf auf genau diesem Commit. Probeläufe an Pull Requests zählen nicht (sie enden auch mit Befund grün), abgebrochen
// ist offen. Zusätzlich muss jeder Pflicht-Job wirklich gelaufen sein (nicht übersprungen, z. B. „nur Netzmitschnitt“).
const vonHand = (laeufe) => laeufe.filter((x) => x.event === 'workflow_dispatch').sort((a, b) => (a.created_at < b.created_at ? 1 : -1))[0];
function werten(l, laeufe, jobs) {
  const r = vonHand(laeufe), e = (ampel, text) => ({ ampel, text: text + (r ? ', ' + r.created_at.slice(0, 10) : ''), url: r ? r.html_url : '' });
  if (!r) return e('⚪', 'nicht gelaufen');
  if (r.status !== 'completed') return e('🟡', 'läuft noch');
  if (r.conclusion === 'cancelled') return e('⚪', 'abgebrochen');
  if (r.conclusion !== 'success') return e('🔴', 'rot');
  if (l.titel && !String(r.display_title || '').includes(l.titel)) return e('⚪', 'nur Teilprobe');
  const fehlt = l.pflicht.filter((p) => { const t = (jobs || []).filter((j) => new RegExp(p).test(j.name)); return !t.length || t.some((j) => j.conclusion !== 'success'); });
  return fehlt.length ? e('⚪', 'unvollständig (' + fehlt.map((x) => x.replace(/[\\^$]/g, '')).join('; ') + ')') : e('🟢', 'grün');
}
function tabelle(zweig, sha, zeilen) {
  const offen = zeilen.filter((z) => z.e.ampel !== '🟢').length;
  return { offen, md: ['# Tor 1 – Prüfläufe für ' + sha.slice(0, 9) + ' (' + zweig + ')', '', offen ? '**Nicht bestanden:** ' + offen + ' von ' + zeilen.length + ' offen oder rot.' : '**Alle ' + zeilen.length + ' Läufe grün auf genau diesem Stand.**', '',
    '| Prüfung | Ergebnis | Lauf |', '|---|---|---|'].concat(zeilen.map((z) => '| ' + z.l.name + ' | ' + z.e.ampel + ' ' + z.e.text + ' | ' + (z.e.url || '–') + ' |'), ['', '**Vor „bestanden“ noch von Hand:** (1) nicht prüfbare Vordrucke in den Berichten von Vordruck-Wächter und Ausfüll-Nachweis örtlich prüfen oder abschalten; (2) Überlebende im Bericht „Anträge“ zu Person, Betrag, Datum, Kreuz, Konto schließen.']).join('\n') };
}
function berichten(zweig, commit) {
  const sha = commit ? gh('repos/' + REPO + '/commits/' + commit, '--jq', '.sha').trim() : kopf(zweig);
  const zeilen = LAEUFE.map((l) => {
    const laeufe = JSON.parse(gh('repos/' + REPO + '/actions/workflows/' + l.wf + '/runs?head_sha=' + sha + '&event=workflow_dispatch&per_page=30')).workflow_runs, r = vonHand(laeufe);
    const jobs = r && r.conclusion === 'success' ? [1, 2].flatMap((s) => JSON.parse(gh('repos/' + REPO + '/actions/runs/' + r.id + '/jobs?per_page=100&page=' + s)).jobs) : [];
    return { l, e: werten(l, laeufe, jobs) };
  });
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
