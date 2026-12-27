// Abgabe-Prüfung Tor 1 (tools/abgabe.js, docs/ABGABE-PRUEFUNG.md, David 27.12.2026), Marke [abgabe]: jeder Lauf lässt sich von Hand starten und kennt seine
// Eingaben; nur grün auf genau diesem Stand zählt; SoLo-Prüfungen laufen auf der ausgelieferten Fassung; der Satz „Anträge“ der eingebauten Fehler ist vollständig.
'use strict';
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const A = require('../tools/abgabe.js'), W = path.join(__dirname, '..');
const lies = (p) => fs.readFileSync(path.join(W, p), 'utf8');
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : x); } };

for (const l of A.LAEUFE) {
  const p = '.github/workflows/' + l.wf, da = fs.existsSync(path.join(W, p)), t = da ? lies(p) : '';
  ck('[abgabe] ' + l.wf + ' gibt es und lässt sich von Hand starten', da && /^ {2}workflow_dispatch:/m.test(t));
  for (const [k, v] of Object.entries(l.eingaben)) ck('[abgabe] ' + l.wf + ' kennt Eingabe ' + k + '=' + v, new RegExp('^ {6}' + k + ':[\\s\\S]*?options: \\[[^\\]]*\\b' + v + '\\b', 'm').test(t));
  const schreibt = /contents: write/.test(t) && /git push/.test(t);
  ck('[abgabe] ' + l.wf + ': wer in den Zweig schreibt, läuft auf der Kopie', !schreibt || l.kopie === true);
}
const L = { pflicht: ['^A$', '^B'] }, alle = [{ name: 'A', conclusion: 'success' }, { name: 'B 1', conclusion: 'success' }, { name: 'B 2', conclusion: 'success' }];
const lauf = (conclusion, created_at, mehr) => Object.assign({ conclusion, created_at, status: 'completed', html_url: 'u', event: 'workflow_dispatch', display_title: '' }, mehr);
const amp = (r, jobs = alle, l = L) => A.werten(l, r, jobs).ampel;
ck('[abgabe] grün, wenn alle Pflicht-Jobs liefen', amp([lauf('success', '2026-12-27')]) === '🟢');
ck('[abgabe] kein Lauf ist nicht grün', amp([]) === '⚪');
ck('[abgabe] Probelauf an einem Pull Request zählt nicht', amp([lauf('success', '2026-12-27', { event: 'pull_request' })]) === '⚪');
ck('[abgabe] Wochenlauf zählt nicht', amp([lauf('success', '2026-12-27', { event: 'schedule' })]) === '⚪');
ck('[abgabe] neuester Lauf abgebrochen: älterer grüner zählt nicht', amp([lauf('success', '2026-12-27T01'), lauf('cancelled', '2026-12-27T02')]) === '⚪');
ck('[abgabe] laufend ist nicht grün', amp([lauf(null, '2026-12-27', { status: 'in_progress' })]) === '🟡');
ck('[abgabe] der neueste Lauf zählt', amp([lauf('success', '2026-12-27T01'), lauf('failure', '2026-12-27T02')]) === '🔴' && amp([lauf('failure', '2026-12-27T01'), lauf('success', '2026-12-27T02')]) === '🟢');
ck('[abgabe] Pflicht-Job übersprungen oder fehlt: nicht grün', amp([lauf('success', '2026-12-27')], [alle[0], alle[1], { name: 'B 2', conclusion: 'skipped' }]) === '⚪' && amp([lauf('success', '2026-12-27')], [alle[0]]) === '⚪');
const T = { pflicht: ['^A$'], titel: '(128 + 200)' };
ck('[abgabe] kleine Probe beim Mutationslauf zählt nicht', amp([lauf('success', '2026-12-27', { display_title: 'Mutationstest Abläufe (1 + 200)' })], alle, T) === '⚪' && amp([lauf('success', '2026-12-27', { display_title: 'Mutationstest Abläufe (128 + 200)' })], alle, T) === '🟢');
// Jeder Pflicht-Job heißt im Workflow wirklich so (sonst wäre der Bericht nie grün oder die Prüfung leer)
for (const l of A.LAEUFE) {
  const t = lies('.github/workflows/' + l.wf), job = [...t.matchAll(/^ {2}([\w-]+):\n(?: {4}#.*\n)*(?: {4}name: (.+)\n)?/gm)].flatMap((m) => [m[1], m[2] || '']);
  l.pflicht.forEach((p) => { const wort = p.replace(/[\\^$]/g, '').replace(/\(.*/, '').replace(/( (API )?\d+.*| \d\/\d.*)$/, '').replace(/\.\*.*/, '').replace(/^Teil$|^API$/, '').trim(); ck('[abgabe] ' + l.wf + ': Pflicht-Job „' + p + '“ gibt es', !wort || job.some((x) => x.includes(wort)) || t.includes(wort)); });
}
// Kein Pflicht-Job, der bei „Run workflow“ nie läuft (Prüfer-Fund 27.12.2026: „Oberfläche 390 px“ läuft nur bei Pull Requests, Tor 1 wäre nie grün geworden)
for (const l of A.LAEUFE) for (const b of lies('.github/workflows/' + l.wf).split(/\n(?= {2}[\w-]+:\n)/)) {
  const name = (/\n {4}name: (.+)/.exec(b) || [])[1], wenn = (/\n {4}if: (.+)/.exec(b) || [])[1] || '';
  if (name && l.pflicht.some((p) => new RegExp(p.replace(/ API \d+\$?$/, '')).test(name))) ck('[abgabe] ' + l.wf + ': „' + name + '“ läuft auch von Hand', !(/event_name == '(pull_request|push|schedule)'/.test(wenn) && !/workflow_dispatch/.test(wenn)), wenn);
}
// Alles, was die App baut und in Tor 1 prüft, baut die ausgelieferte Fassung
for (const w of ['ci.yml', 'schwer.yml', 'android-alt.yml', 'ios-build-check.yml']) ck('[abgabe] ' + w + ' baut die App in der ausgelieferten Fassung', !/^ *- run: npm run build:app\s*$/m.test(lies('.github/workflows/' + w)) && /build:app:start/.test(lies('.github/workflows/' + w)));
ck('[abgabe] Kopie für die amtlichen Rechner je Start neu', A.kopieZweig('a'.repeat(40), 1000) !== A.kopieZweig('a'.repeat(40), 3000));
const z = (a) => ({ l: A.LAEUFE[0], e: { ampel: a, text: '', url: '' } });
ck('[abgabe] Bericht: ein offener Punkt = nicht bestanden', A.tabelle('main', 'a'.repeat(40), [z('🟢'), z('⚪')]).offen === 1 && /Nicht bestanden/.test(A.tabelle('main', 'a'.repeat(40), [z('🟢'), z('⚪')]).md));
ck('[abgabe] Bericht: alles grün, mit den zwei Punkten von Hand', /Läufe grün[\s\S]*von Hand/.test(A.tabelle('main', 'a'.repeat(40), [z('🟢')]).md));

// Fund 27.12.2026: Freigabe-Prüfung und 390-px-Test liefen auf der Vollversion, dort fehlt „Antrag ausfüllen lassen“
const f = lies('.github/workflows/freigabe.yml'), ci = lies('.github/workflows/ci.yml');
ck('[abgabe] Freigabe-Prüfung klickt die ausgelieferte Fassung', /else UMFANG=start node scripts\/build\.js; fi/.test(f) && (f.match(/D=solo-start\.html/g) || []).length >= 4 && !/D=sozialleistungslotse\.html/.test(f));
ck('[abgabe] Freigabe-Prüfung nur für SoLo', /app: \[solo\]/.test(f));
ck('[abgabe] 390-px-Test auf der ausgelieferten Fassung', /klick-abdeckung\.js --datei solo-start\.html --tiefe 2/.test(ci) && !/klick-abdeckung\.js --datei sozialleistungslotse/.test(ci));

// Eingebaute Fehler, Satz „Anträge“: jeder Rechenteil ist dabei; der Satz „Abläufe“ bleibt unverändert
const liste = (satz) => execFileSync(process.execPath, [path.join(W, 'tools/mutation-ablaeufe.js')], { cwd: W, env: Object.assign({}, process.env, { MUT_LISTE: '1', MUT_ANZAHL: '200', MUT_SATZ: satz, MUT_DATEI: '', MUT_NUR: '', SHARD: '1/1' }), encoding: 'utf8', maxBuffer: 1 << 26 });
const antraege = liste('antraege'), ablaeufe = liste('ablaeufe');
const teile = fs.readdirSync(path.join(W, 'src')).filter((x) => /^[a-z]+-antrag\.js$/.test(x)).concat('akte.js', 'akte-anlagen.js', 'antragsweg.js', 'antragsfragen.js', 'antrag-fertig.js', 'pdf-ausfuellen.js');
teile.forEach((x) => ck('[abgabe] Satz „Anträge“ enthält ' + x, antraege.includes('src/' + x + ':')));
ck('[abgabe] Satz „Abläufe“ ohne Antragsteile', ablaeufe.includes('src/fristen.js:') && !ablaeufe.includes('src/akte.js:'));
ck('[abgabe] Vordruck-Befund ist rot, wenn von Hand gestartet', /workflow_dispatch'\n\s+run: '\[ .*bericht\.md\.status.*= ok \]/.test(lies('.github/workflows/vordruck-waechter.yml')));
const m = lies('.github/workflows/mutation-ablaeufe.yml');
ck('[abgabe] Mutationslauf installiert die PDF-Bibliothek (sonst überspringen die PDF-Tests)', /cd app && npm ci[\s\S]*MUT_SATZ: antraege/.test(m));
ck('[abgabe] rote Gesamtquote „Anträge“ meldet ein Issue', /ROT: .*gesamt-antraege/.test(m));

console.log(fails ? fails + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN' : 'Abgabe-Prüfung Tor 1: alle ' + n + ' Prüfungen bestanden');
process.exit(fails ? 1 : 0);
