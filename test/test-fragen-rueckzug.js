// Zurückgenommen heißt weg, für alle Fragen-Tabellen: Nach „Weiß ich nicht“, „Nein“ oder „Keine“ steht der alte Wert in keinem Vordruck, Blatt oder Brief. Aufruf: node test/test-fragen-rueckzug.js   NUR=wbs  N=4
'use strict';
const fs = require('fs'), path = require('path'), { rueckzug } = require('./fragen-lauf.js'), A = require('../src/akte.js'), G = require('../src/fragen/gemeinsam.js'), V = require('../src/fragen/verzeichnis.js'), TAG = '2026-12-25';
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [fragen-rueckzug] ' + t + (info ? ' – ' + info : '')); } };
const LAND = { wohngeld: ['HE', 'BY', 'ST'], wbs: ['BE', 'BY', 'BB', 'HE'], ausweis: ['BY', 'BE', 'HE'], elterngeld: ['BY'], sozialhilfe: ['HE', 'NI', 'BY'] }, FORM = { NI: 'H', BY: 'SR' };
const akte = (z) => { const p = (rolle, vor, geb, m) => Object.assign({ rolle, jn: {}, vor, nach: 'Beispiel', geb, staat: z() < 0.5 ? 'deutsch' : 'peruanisch' }, m), b = { v: 1, autos: [], vermoegen: {}, personen: [p('ich', 'Mira', '04.05.1990', { str: 'Weg', nr: '4', plz: '10115', ort: 'Berlin' })] }; if (z() < 0.6) b.personen.push(p('partner', 'Jan', '01.02.1988')); for (let i = z.zahl(1, 2); i; i--) b.personen.push(p('kind', 'Leo' + i, '14.03.20' + z.zahl(10, 24), { sb: { antrag: 'ja' }, pg: { antrag: 'ja' }, uvg: { status: 'beantragen' }, but: { status: 'beantragen' } })); b.personen[0].baf = { will: 'bafoeg' }; return A.kennungen(b); };
// Zum Jugendamt gehört „bis wann“, zur Schule ihre Anschrift (src/gehoert.js): Eine neue Antwort dort leert das Zugehörige, auch wenn der Ort geheim ist. Der Wert selbst steht nirgends
const ERLAUBT = ['geheim="ja" → fuvAmt', 'geheim="ja" → einrName', 'geheim="ja" → jobcenter', 'geheim="ja" → amt'];
let summe = 0;
fs.readdirSync(path.join(__dirname, '../src/fragen')).filter((f) => !/^(gemeinsam|verzeichnis)\.js$/.test(f)).forEach((f) => {
  const T = require('../src/fragen/' + f); if (process.env.NUR && !process.env.NUR.split(',').includes(T.antrag)) return;
  (LAND[T.antrag] || ['HE']).forEach((land) => { const r = rueckzug({ tabelle: V.tabelle ? V.tabelle(T) : T, gemeinsam: G, weg: V.fuer(T), akte, tag: TAG, land, form: T.antrag === 'sozialhilfe' ? FORM[land] || '' : '', n: +(process.env.N || 3), start: +(process.env.START || 1), erlaubt: ERLAUBT }); summe += r.geprueft; if (process.env.LAUT) console.log(T.antrag, land, r.geprueft); ck(T.antrag + ' ' + land + ': nichts Zurückgenommenes im Antrag', !r.fehler.length, r.fehler.join(' | ')); ck(T.antrag + ' ' + land + ': Test prüft etwas', r.geprueft > 0); });
});
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (fragen-rueckzug)' : 'Zurückgenommen heißt weg: alle ' + n + ' Prüfungen bestanden (' + summe + ' Fälle)'); process.exit(rot ? 1 : 0);
