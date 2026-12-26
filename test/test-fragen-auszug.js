// Die Person, für die ein Antrag läuft, zieht aus [fragen-auszug]. Fehlerart „Angabe einer ausgezogenen Person steht ungefragt bei einer anderen“ (Prüferfund 25.12.2026: Rundfunkbeitrag, Schwerbehinderung des Partners).
// Jeder Antrag für eine einzelne Person × Partner, Kind ab 18, andere: Antrag für sie ganz ausfüllen, sie entfernen. Dann darf keine Antwort, die für sie gegeben wurde, außerhalb ihrer Karte übrig sein,
// und nach dem Auszug steht nichts davon im Blatt, Vordruck oder Brief. Aufruf: node test/test-fragen-auszug.js   LAUT=1
'use strict';
const { antwort, zufall } = require('./fragen-lauf.js'), A = require('../src/akte.js'), G = require('../src/fragen/gemeinsam.js'), V = require('../src/fragen/verzeichnis.js'), TAG = '2026-12-25';
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [fragen-auszug] ' + t + (info === undefined ? '' : ' – ' + JSON.stringify(info).slice(0, 900))); } };
const kopie = (x) => JSON.parse(JSON.stringify(x)), TAB = (f) => require('../src/fragen/' + f + '.js');
// Alle Einzelwerte als Pfad → Wert; Personen über ihre Kennung
const blaetter = (o, pfad, aus) => { aus = aus || {}; if (o && typeof o === 'object') { Object.keys(o).forEach((k) => blaetter(o[k], (pfad ? pfad + '.' : '') + (pfad === 'personen' ? o[k].id || k : k), aus)); if (Array.isArray(o) && !o.length) aus[pfad] = '[]'; } else if (o !== undefined && o !== '') aus[pfad] = o; return aus; };
// wen(a, p): Antrag für diese Person wählen; frage = Kürzel der „für wen“-Frage; egal = gilt für den Haushalt, nicht für die Person
const ANTRAEGE = [
  { T: TAB('rundfunk'), wen: (a, p) => { a.rf = { wer: p.id }; } }, { T: TAB('ausweis'), wen: (a, p) => { p.sb = { antrag: 'ja' }; a.personen[0].sb = { antrag: 'nein' }; } }, { T: TAB('pflegegrad'), wen: (a, p) => { p.pg = { antrag: 'ja' }; a.personen[0].pg = { antrag: 'nein' }; } },
  { T: TAB('bafoeg'), wen: (a, p) => { p.baf = { dran: 'ja', will: 'bafoeg' }; } }, { T: TAB('arbeitslosengeld'), wen: (a, p) => { a.al = { wer: p.id }; } }, { T: TAB('asylbewerberleistungen'), wen: (a, p) => { a.asl = { wer: p.id }; }, nur: ['partner'] }];
const ROLLEN = [['partner', '01.02.1988'], ['kind', '14.03.2004'], ['andere', '01.01.1950']];
let zahl = 0;
for (const x of ANTRAEGE) for (const [rolle, geb] of ROLLEN) {
  if (x.nur && !x.nur.includes(rolle)) continue; const T = V.tabelle(x.T), N = V.fuer(x.T), reste = {}; let fertig = 0, gegeben = 0;
  for (let s = 1; s <= 12; s++) {
    const z = zufall(s * 131), p = (r, vor, g, m) => Object.assign({ rolle: r, jn: {}, vor, nach: 'Beispiel', geb: g, staat: 'deutsch' }, m), a = A.kennungen({ v: 1, autos: [], vermoegen: {}, personen: [p('ich', 'Mira', '04.05.1990', { str: 'Weg', nr: '4', plz: '34117', ort: 'Kassel' }), p(rolle, 'Paul', geb)] });
    x.wen(a, a.personen[1]); const e = (b) => ({ a: b, privat: { personen: {} }, tag: TAG, land: 'HE', form: '' }), offen = (b) => { if (T.lauf) T.lauf(b, TAG, 'HE'); let l = N.fehlende(e(b)).filter((y) => !y.weiter); if (T.buendeln) l = T.buendeln(l, b).filter((y) => !y.weiter); return l; }, fuer = {};
    for (let i = 0; i < 400; i++) {
      const l = offen(a); if (!l.length) { fertig++; break; } const y = l[0], q = (T.fragen || {})[y.id] || G.fragen[y.id]; if (!q || !q.setz || y.grund === 'sperre') break; const nm = (j) => (a.personen[j] || {}).vor || '', k = { a, privat: { personen: {} }, tag: TAG, land: 'HE', form: '', x: y, i: y.person == null ? null : y.person, p: y.person == null ? null : a.personen[y.person], name: nm(y.person), namen: nm }, v = antwort(q, k, z); if (v === undefined) break;
      const vor = blaetter(a), id = y.person == null ? 'p2' : a.personen[y.person].id; q.setz(k, v); if (id !== 'p2' || /^(werWill|dran|will)$/.test(y.id)) continue; /* „Für wen?“ gilt für jede Person selbst */ const nach = blaetter(a); Object.keys(nach).forEach((f) => { if (nach[f] !== vor[f] && f.indexOf('personen.') !== 0 && !/^(personenStand|fragenEntwurf|gefragt|anlagenWer)\./.test(f)) { fuer[f] = nach[f]; gegeben++; } });
      Object.keys(nach).forEach((f) => { if (nach[f] !== vor[f] && f.indexOf('personen.p1.') === 0) fuer[f] = nach[f]; });
    }
    a.personen.splice(1, 1); A.haushaltGeaendert(a); if (T.lauf) T.lauf(a, TAG, 'HE'); const da = blaetter(a); Object.keys(fuer).forEach((f) => { if (da[f] === fuer[f]) reste[f + '=' + String(da[f]).slice(0, 30)] = true; });
    const druck = JSON.stringify([N.formulare(e(kopie(a))).map((g) => (g.vordruck ? N.eintraege(e(kopie(a)), g) : 0)), N.schreiben(e(kopie(a))), N.blatt(e(kopie(a)))]); if (/Paul/.test(druck) || druck.includes(geb)) reste['steht im Antrag'] = true;
  }
  zahl += gegeben; ck(x.T.antrag + ': ' + rolle + ' zieht aus: nichts davon bleibt', !Object.keys(reste).length, Object.keys(reste)); if (process.env.LAUT) console.log(x.T.antrag, rolle, fertig, gegeben);
}
// Gegenprobe zum Wechsel zwischen zwei Anwesenden: der Grund gehört zum Bescheid einer Person
{ const R = require('../src/rundfunk-antrag.js'), a = A.kennungen({ v: 1, autos: [], vermoegen: {}, personen: [{ rolle: 'ich', vor: 'Mira', nach: 'B', geb: '04.05.1980', jn: {} }, { rolle: 'partner', vor: 'Paul', nach: 'B', geb: '01.01.1970', jn: {} }], rf: { wer: 'p2', grund: 'gdb80', nachweis: 'ja', inWohnung: 'ja', stand: TAG } }); R.wechsle(a, 'wer', 'p1'); ck('Rundfunk: andere anwesende Person: Grund neu fragen', a.rf.grund === undefined && a.rf.nachweis === undefined, a.rf); R.wechsle(a, 'wer', 'p2'); ck('Rundfunk: zurück zur ersten Person: ihre Antworten sind wieder da', a.rf.grund === 'gdb80' && a.rf.nachweis === 'ja', a.rf); }
// Kinder-Liste: Mia gelöscht und Eva in derselben Zeile eingetragen
{ const kind = (vor, geb, m) => Object.assign({ rolle: 'kind', vor, nach: 'B', geb, jn: {} }, m), neu = () => A.kennungen({ v: 1, autos: [], vermoegen: {}, wba: { kinderSozial: 'nein' }, personen: [{ rolle: 'ich', vor: 'Mira', nach: 'B', geb: '04.05.1980', jn: {} }, kind('Leo', '14.03.2018'), kind('Mia', '02.11.2019', { staat: 'peruanisch', jn: { unfall: 'ja' } })] }), setz = (a, l) => G.fragen.kind.setz({ a, tag: TAG }, l), L = { vor: 'Leo', nach: 'B', geb: '14.03.2018' };
  let a = neu(); setz(a, [L, { vor: 'Eva', nach: 'C', geb: '01.01.2024' }]); ck('anderes Kind in derselben Zeile erbt nichts', a.personen.length === 3 && a.personen[2].id !== 'p3' && !a.personen[2].staat && !a.personen[2].jn.unfall && a.personen[2].vor === 'Eva' && a.wba.kinderSozial === undefined, a.personen[2]);
  a = neu(); setz(a, [L, { vor: 'Mia Sophie', nach: 'B', geb: '02.11.2019' }]); ck('Vorname ergänzt: dasselbe Kind', a.personen[2].id === 'p3' && a.personen[2].staat === 'peruanisch' && a.wba.kinderSozial === 'nein'); a = neu(); setz(a, [L, { vor: 'Mia', nach: 'B', geb: '03.11.2019' }]); ck('Geburtsdatum berichtigt: dasselbe Kind', a.personen[2].id === 'p3' && a.personen[2].jn.unfall === 'ja'); }
ck('der Test prüft etwas', zahl > 100, zahl); console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (fragen-auszug)' : 'Auszug der Person im Antrag: alle ' + n + ' Prüfungen bestanden (' + zahl + ' Antworten)'); process.exit(rot ? 1 : 0);
