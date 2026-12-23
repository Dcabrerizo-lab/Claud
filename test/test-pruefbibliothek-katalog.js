// Prüfbibliothek: Katalog test/pruefbibliothek/katalog.json (Auftrag David 12.12.2026, Anleitung docs/PRUEFBIBLIOTHEK.md), Marke [pb-katalog]:
//  - Schema (Pflichtfelder, Bereiche, Arten automatisch/teilweise/manuell/luecke, Risiko, Fassungen, Stufe der Prüfpyramide), keine doppelten ids
//  - jeder Eintrag „automatisch“/„teilweise“ zeigt auf Tests, die es gibt und die laufen (test/listen/*.txt, npm-Skript aus ci.yml oder Workflow-Job);
//    „im Bau“ übergangsweise erlaubt (gezählt), Testmarken #marke stehen in der Datei
//  - jede laufende Testdatei steht in genau einem Eintrag (nichts doppelt, nichts vergessen: jeder neue Test braucht einen Katalogeintrag)
//  - Zuordnung Testliste/npm-Skript → ci.yml-Job stimmt; der Wochenlauf .github/workflows/pruefbibliothek.yml baut alle drei Fassungen
//  - [pb-lauf] letzter Lauf eines Workflows: abgebrochene Läufe zählen nicht als rot, Jobs ab dem 101. werden gelesen, Abfragefehler nicht verschluckt
//  - Bericht und Rest-Prüfauftrag lassen sich ohne GitHub erzeugen; Auswertung roter Zeilen aus dem Protokoll von tools/tests.js
'use strict';
const fs = require('fs');
const path = require('path');
const PB = require('../tools/pruefbibliothek.js');

let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : x); } };

const kat = PB.ladeKatalog();
const r = PB.pruefe(kat);
ck('[pb-katalog] Katalog ohne Fehler (Schema, Verweise, Vollständigkeit, nichts doppelt)', r.fehler.length === 0, '\n- ' + r.fehler.join('\n- '));
r.warnungen.forEach((w) => console.log('WARNUNG ' + w));
ck('[pb-katalog] höchstens 5 Einträge „im Bau“ (übergangsweise)', r.imBau <= 5, r.imBau);

// Der Prüfer selbst erkennt Fehler (sonst wäre ein grüner Lauf wertlos)
const kopie = (f) => { const k = JSON.parse(JSON.stringify(kat)); f(k.eintraege); return PB.pruefe(k).fehler; };
const erste = (art) => kat.eintraege.findIndex((e) => e.art === art);
const ia = erste('automatisch'), im = erste('manuell');
ck('[pb-katalog] doppelte id wird erkannt', kopie((E) => E.push({ ...E[ia], test: [] })).some((f) => /id doppelt/.test(f)));
ck('[pb-katalog] dieselbe Testdatei in zwei Einträgen wird erkannt', kopie((E) => E.push({ ...E[ia], id: 'zz-doppelt' })).some((f) => /steht schon bei/.test(f)));
ck('[pb-katalog] fehlende Testdatei wird erkannt', kopie((E) => { E[ia].test = ['test/test-gibt-es-nicht.js']; }).some((f) => /Datei fehlt/.test(f)));
ck('[pb-katalog] Testdatei ohne Katalogeintrag wird erkannt', kopie((E) => { E.splice(ia, 1); }).some((f) => /in keinem Katalog-Eintrag/.test(f)));
ck('[pb-katalog] unbekannter Workflow-Job wird erkannt', kopie((E) => { E[ia].test.push('workflow:ci.yml#gibtsnicht'); }).some((f) => /Job „gibtsnicht“ fehlt/.test(f)));
ck('[pb-katalog] falsche Testmarke wird erkannt', kopie((E) => { E[ia].test[0] += '#keine-solche-marke'; }).some((f) => /keine Testmarke/.test(f)));
ck('[pb-katalog] manuell ohne Begründung wird erkannt', kopie((E) => { delete E[im].warumManuell; }).some((f) => /warumManuell fehlt/.test(f)));
ck('[pb-katalog] unbekannter Bereich und Art werden erkannt', kopie((E) => { E[ia].bereich = 'Sonstiges'; E[im].art = 'egal'; }).filter((f) => /unbekannt/.test(f)).length >= 2);
ck('[pb-katalog] Muster ohne „im Bau“ wird erkannt', kopie((E) => { E[ia].test = ['test/test-*.js']; }).some((f) => /nur mit status „im Bau“/.test(f)));

// Gruppe „browser“: Playwright-Tests der Prüfbibliothek Oberfläche laufen nur in Jobs mit Browser
const lf = PB.laeufe();
['seiten', 'listen', 'schwer'].forEach((t) => { const d = path.normalize('test/pruefbibliothek/oberflaeche-' + t + '.js');
  ck('[pb-katalog] oberflaeche-' + t + '.js ist Gruppe „browser“ und läuft in einem Browser-Job', PB.gruppe(d) === 'browser' && (lf.get(d) || []).length > 0 && lf.get(d).every((x) => x.gruppe === 'browser' && /browser|pb-oberflaeche/.test(x.job)), lf.get(d)); });
ck('[pb-katalog] oberflaeche-zeitangaben.js ohne Browser (Gruppe node)', PB.gruppe(path.normalize('test/pruefbibliothek/oberflaeche-zeitangaben.js')) === 'node');
ck('[pb-katalog] kein Eintrag „im Bau“ bei der Prüfbibliothek Oberfläche', !kat.eintraege.some((e) => e.status === 'im Bau' && e.test.some((t) => /oberflaeche-/.test(t))));

// Inhalt: alle Bereiche, alle Arten, Prüfpyramide
const E = kat.eintraege;
PB.BEREICHE.forEach((b) => ck('[pb-katalog] Bereich „' + b + '“ hat Einträge', E.some((e) => e.bereich === b)));
ck('[pb-katalog] Risiko hoch nur mit Prüfung über Stufe 1 oder automatisch (kein „hoch“ nur bei Stufe 4)', !E.some((e) => e.risiko === 'hoch' && e.art !== 'automatisch' && e.stufe === 4 && !e.wer.includes('opus')));
ck('[pb-katalog] Fable nur für Rechtsprüfung (Stufe 3)', E.filter((e) => e.wer.includes('fable')).every((e) => e.stufe === 3), E.filter((e) => e.wer.includes('fable') && e.stufe !== 3).map((e) => e.id));
ck('[pb-katalog] Stufe 3 nur mit Fable', E.filter((e) => e.stufe === 3).every((e) => e.wer.includes('fable')), E.filter((e) => e.stufe === 3 && !e.wer.includes('fable')).map((e) => e.id));
ck('[pb-katalog] Risiko niedrig nie mit eigenem Prüf-Agenten je PR (Stufe 2 nur ab mittel)', !E.some((e) => e.risiko === 'niedrig' && e.stufe === 2 && !/Entwurfs-Prüfliste/.test(e.pruefung)));
ck('[pb-katalog] Entwurfs-Prüfliste: alle 16 Blickwinkel im Katalog', E.filter((e) => /^be-entwurf-/.test(e.id)).length === 16);
const fc = fs.readFileSync(path.join(__dirname, '..', 'docs', 'FREIGABE-CHECKLISTE.md'), 'utf8');
[...fc.matchAll(/Punkt (1[0-8])/g)].map((m) => m[1]).forEach((p) => ck('[pb-katalog] Freigabe-Checkliste Punkt ' + p + ' im Katalog', E.some((e) => new RegExp('Punkte? [^;]*\\b' + p + '\\b').test(e.herkunft) || (p >= 11 && p <= 15 && /Punkte 11–15/.test(e.herkunft)))));

// Wochenlauf: Workflow baut alle drei Fassungen, ruft ci.yml (nichts doppelt), meldet per Issue
const wf = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'pruefbibliothek.yml'), 'utf8');
ck('[pb-katalog] Wochenlauf baut Start-, Voll- und Pflege-Fassung', /UMFANG=start node scripts\/build\.js/.test(wf) && /VARIANTE=pflege node scripts\/build\.js/.test(wf) && /node scripts\/build\.js/.test(wf));
ck('[pb-katalog] Wochenlauf nutzt ci.yml wieder (keine eigene Testkopie)', /uses: \.\/\.github\/workflows\/ci\.yml/.test(wf) && !/tools\/tests\.js/.test(wf));
ck('[pb-katalog] ci.yml ist aufrufbar (workflow_call), iOS nur bei CI selbst', (() => { const c = fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'ci.yml'), 'utf8'); return /workflow_call:/.test(c) && /github\.workflow == 'CI'/.test(c); })());
ck('[pb-katalog] Wochenlauf: Issue mit Label pruefung-bibliothek, sonntags nach schwer.yml', /pruefung-bibliothek/.test(wf) && /cron: '\d+ [4-9] \* \* 0'/.test(wf));
const start = fs.readFileSync(path.join(__dirname, '..', 'tools', 'sitzung-start.sh'), 'utf8');
ck('[pb-katalog] Sitzungsstart zeigt den Wochenlauf', /pruefbibliothek\.yml/.test(start));

// Bericht ohne GitHub und Rest-Prüfauftrag
const rot = PB.roteZeilen('2026-12-13T05:00:00.0000000Z 2 von 80 Tests ROT (regeln, 99 s):\n2026-12-13T05:00:00.0000000Z - node test/test-a.js\n2026-12-13T05:00:00.0000000Z - HEUTE=2027.05 node test/test-b.js 8000\nx');
ck('[pb-katalog] rote Zeilen aus dem Protokoll von tools/tests.js', rot.rot.has('node test/test-a.js') && rot.rot.has('HEUTE=2027.05 node test/test-b.js 8000') && rot.rot.size === 2);
ck('[pb-katalog] grüne Liste aus dem Protokoll', PB.roteZeilen('Alle 83 Tests bestanden (regeln, 120 s, 3 gleichzeitig)').gruen.has('regeln'));
const rest = PB.rest();
ck('[pb-katalog] Rest-Prüfauftrag nennt jede Prüfung, die nicht vollautomatisch ist', E.filter((e) => e.art !== 'automatisch').every((e) => rest.includes('| ' + e.id)));
ck('[pb-katalog] Rest-Prüfauftrag ohne vollautomatische Prüfungen', E.filter((e) => e.art === 'automatisch').every((e) => !rest.includes('| ' + e.id + ' |')));
const z = PB.zaehlen();
ck('[pb-katalog] Zählung stimmt', Object.values(z.art).reduce((a, b) => a + b, 0) === E.length);

// Letzter Lauf eines Workflows (Fund 23.12.2026: abgebrochene Vollerhebung galt als rot, der grüne Lauf mit 140 Teilen wurde übersehen)
async function laufTests() {
  const ABSCHLUSS = 'Ergebnis und Liste der Überlebenden';
  const teile = (k, c = 'success') => Array.from({ length: k }, (_, i) => ({ name: 'Teil ' + (i + 1), conclusion: c }));
  const frage = async (laeufe, wf = 'mutation-voll.yml', job = 'gesamt', kaputt = 0) => {
    let rest = kaputt;
    const g = { hol: async (u) => {
      if (/\/workflows\//.test(u)) return { workflow_runs: laeufe.map(({ id, conclusion }) => ({ id, conclusion })) };
      if (rest-- > 0) throw new Error('HTTP 502');
      const m = /\/runs\/(\d+)\/jobs\?per_page=(\d+)(?:&page=(\d+))?/.exec(u), je = +m[2], s = +(m[3] || 1);
      return { jobs: laeufe.find((l) => l.id === +m[1]).jobs.slice((s - 1) * je, s * je) };
    } };
    return PB.letzterLauf(g, wf, job, { runs: {}, jobs: {}, pause: 0 });
  };
  const gruen = { id: 1, conclusion: 'success', jobs: [...teile(140), { name: ABSCHLUSS, conclusion: 'success' }] };
  const abbruch = { id: 2, conclusion: 'cancelled', jobs: [...teile(12, 'cancelled'), { name: ABSCHLUSS, conclusion: 'failure' }] };
  const echtRot = { id: 3, conclusion: 'failure', jobs: [...teile(250), { name: ABSCHLUSS, conclusion: 'failure' }] };
  let l = await frage([abbruch, gruen]);
  ck('[pb-lauf] abgebrochener Lauf zählt nicht, der grüne Lauf davor mit 140 Teilen wird gefunden', l.run && l.run.id === 1 && l.jobs[0].conclusion === 'success', l);
  l = await frage([echtRot, gruen]);
  ck('[pb-lauf] echtes Rot im 251. Job wird gefunden', l.run && l.run.id === 3 && l.jobs[0].conclusion === 'failure', l);
  const regeln = PB.jobsVon(PB.workflowTexte()['ci.yml']).regeln.name;
  l = await frage([{ id: 4, conclusion: 'cancelled', jobs: [{ name: regeln, conclusion: 'failure' }] }], 'ci.yml', 'regeln');
  ck('[pb-lauf] roter Test-Job in einem abgebrochenen Lauf zählt weiter als rot', l.run && l.run.id === 4 && l.jobs[0].conclusion === 'failure', l);
  l = await frage([gruen], undefined, undefined, 2);
  ck('[pb-lauf] Abfragefehler wird wiederholt', l.run && l.run.id === 1, l);
  l = await frage([echtRot, gruen], undefined, undefined, 3);
  ck('[pb-lauf] dauerhafter Abfragefehler wird gemeldet, kein Ausweichen auf einen älteren Lauf', l.unklar === true && !l.run, l);
}

laufTests().catch((e) => ck('[pb-lauf] ohne Skriptfehler', false, e)).then(() => {
  console.log(fails ? '\n' + fails + ' von ' + n + ' FEHLGESCHLAGEN' : 'Prüfbibliothek-Katalog in Ordnung: ' + E.length + ' Prüfungen (' + Object.entries(z.art).map(([k, v]) => v + ' ' + k).join(', ') + '), ' + r.imBau + ' im Bau, etwa ' + z.anteilAutomatisch + ' % automatisch; ' + n + ' Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
});
