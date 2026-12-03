// Prüfpakete Sprachen (tools/sprachpakete.js, tools/sprachpakete-einlesen.js): Erzeugen und Einlesen
'use strict';
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const sp = require('../tools/sprachpakete.js');
const ein = require('../tools/sprachpakete-einlesen.js');
const { xlsxLesen, xlsxSchreiben } = require('../tools/xlsx-mini.js');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sprachpakete-'));
let n = 0;
const ok = (b, m) => { assert.ok(b, m); n++; };

for (const l of ['ar', 'fa-AF', 'en']) {
  const p = sp.paket(l, { stand: '2026-12-03' });
  ok(p.datei === 'SoLo-Sprachpaket-' + l + '.xlsx', l + ': Dateiname');
  const b = xlsxLesen(p.buf);
  ok(b.map((x) => x.name).join('|') === 'Anleitung|Teil 1 (wichtig)|Teil 2', l + ': Blätter ' + b.map((x) => x.name));
  const anl = b[0].zeilen.map((r) => r.join(' ')).join('\n');
  ok(/language code: /.test(anl) && /Rückgabe/.test(anl) && /Return/.test(anl) && /\{n\}/.test(anl), l + ': Anleitung Deutsch und Englisch');
  ok(l.startsWith('fa') ? /höfliche Anrede/.test(anl) && /شما/.test(anl) : /seriöses Du/.test(anl), l + ': Anrede in der Anleitung');
  const t1 = b[1].zeilen, t2 = b[2].zeilen;
  ok(t1[0].join('|') === sp.SPALTEN.join('|'), l + ': Spalten');
  ok(t1.length === 301 && t2.length > 1000, l + ': Teil 1 = 300 Zeilen, Teil 2 Rest (' + t2.length + ')');
  const alle = t1.slice(1).concat(t2.slice(1));
  const w = alle.map((r) => Number(r[1]));
  ok(w.every((x, i) => i === 0 || w[i - 1] <= x), l + ': nach Wichtigkeit sortiert');
  ok(alle.every((r, i) => Number(r[0]) === i + 1), l + ': Nr. fortlaufend');
  const keys = alle.map((r) => r[3]);
  ok(new Set(keys).size === keys.length, l + ': jeder Schlüssel einmal');
  ok(!keys.some((k) => sp.AUSGEBLENDET.test(k)), l + ': keine ausgeblendeten Bereiche (Geld, Ausziehen, Formular-Hilfe)');
  ok(!keys.some((k) => /^(hb|sl|az|sc)\./.test(k)), l + ': keine hb/sl/az/sc');
  ok(keys.includes('rb.satz') && w[keys.indexOf('rb.satz')] === 1, l + ': Rechtshinweis Wichtigkeit 1');
  ok(keys.filter((k) => /^(bp|fri|t)\./.test(k)).every((k) => w[keys.indexOf(k)] === 1), l + ': bp/fri/t Wichtigkeit 1');
  const I = sp.texteStart();
  ok(alle.every((r) => r[4] === I.de[r[3]] && r[5] === I[l][r[3]]), l + ': Deutsch und Übersetzung wie in der App');
}

// Einlesen: ausgefülltes Paket (wie von Excel gespeichert) → Vorschläge, nichts übernommen
const p = sp.paket('ar', { stand: '2026-12-03' });
const b = xlsxLesen(p.buf);
const t1 = b[1].zeilen;
const kPlatz = t1.findIndex((r, i) => i > 4 && /\{[a-z]+\}/.test(r[4]));
t1[1][6] = 'ja';
t1[2][6] = 'nein'; t1[2][7] = 'اقتراح أفضل';
t1[3][6] = 'nein';
t1[4][8] = 'سؤال';
t1[kPlatz][7] = 'بدون';
const datei = path.join(tmp, 'SoLo-Sprachpaket-ar.xlsx');
fs.writeFileSync(datei, xlsxSchreiben(b.map((x, i) => ({ name: x.name, zeilen: x.zeilen, kopf: i > 0 }))));
const vorher = fs.readFileSync(path.join(__dirname, '..', 'src', 'lang', 'ar.json'), 'utf8');
const e = ein.auswerten(datei);
ok(e.sprache === 'ar' && e.ja === 1, 'Einlesen: Sprache und „ja“');
const v = Object.fromEntries(e.vorschlaege.map((x) => [x.schluessel, x]));
ok(v[t1[2][3]] && v[t1[2][3]].vorschlag === 'اقتراح أفضل' && v[t1[2][3]].datei && v[t1[2][3]].datei.startsWith('src/lang/'), 'Einlesen: Vorschlag mit Datei');
ok(v[t1[3][3]] && v[t1[3][3]].hinweise.some((h) => /ohne Vorschlag/.test(h)), 'Einlesen: „nein“ ohne Vorschlag gemeldet');
ok(v[t1[4][3]] && v[t1[4][3]].anmerkung === 'سؤال', 'Einlesen: Anmerkung');
ok(v[t1[kPlatz][3]] && v[t1[kPlatz][3]].hinweise.some((h) => /Platzhalter/.test(h)), 'Einlesen: fehlender Platzhalter gemeldet');
ok(!v[t1[1][3]], 'Einlesen: „ja“ ohne Vorschlag ist kein Vorschlag');
const md = ein.markdown([e]);
ok(/Nichts ist übernommen/.test(md) && md.includes('اقتراح أفضل'), 'Einlesen: Liste als Markdown');
ok(fs.readFileSync(path.join(__dirname, '..', 'src', 'lang', 'ar.json'), 'utf8') === vorher, 'Einlesen ändert keine Sprachdatei');

// CSV-Rückgabe (z. B. Google Tabellen), Sprache aus dem Dateinamen
const csv = path.join(tmp, 'SoLo-Sprachpaket-tr.csv');
const pt = xlsxLesen(sp.paket('tr', { stand: 'x' }).buf)[1].zeilen;
fs.writeFileSync(csv, '﻿' + [pt[0], pt[1].slice(0, 6).concat(['nein', 'Öneri; "test"', ''])].map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\r\n'));
const ec = ein.auswerten(csv);
ok(ec.sprache === 'tr' && ec.vorschlaege.length === 1 && ec.vorschlaege[0].vorschlag === 'Öneri; "test"', 'Einlesen: CSV');

fs.rmSync(tmp, { recursive: true, force: true });
console.log('test-sprachpakete: ' + n + ' Prüfungen bestanden');
