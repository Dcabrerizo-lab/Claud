// Testgüte-Wächter (Auftrag David 18.12.2026, nach heise „Die häufigsten Testfehler“). Läuft kostenlos auf GitHub, kein Guthaben.
// Sucht in den Tests nach Mustern, die Tests wacklig oder nicht wiederholbar machen:
//   zufall  – Math.random ohne festen Startwert (Fehler nicht nachstellbar)  → verboten, immer rot
//   kurzfolge – eigener Generator „seed * 1103515245“ als Gleitkommazahl (wiederholt sich nach 10.466 Werten) → verboten, test/zufall.js nutzen
//   datum   – new Date() / Date.now() ohne festes Datum (Fristen-Tests kippen mit dem Kalender)
//   warten  – feste Wartezeiten (waitForTimeout, sleep) statt „warten bis …“ (wacklig, langsam)
// datum/warten: Sperrklinke. Basis test/pruefbibliothek/testguete-basis.json hält den heutigen Stand je Datei;
// mehr als die Basis = rot (neue Stelle), weniger = Hinweis „Basis senken“ (node tools/testguete.js --basis).
// Bewusste Ausnahme in einer Zeile: Kommentar „testguete: ok <Grund>“.
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const BASIS = path.join(ROOT, 'test', 'pruefbibliothek', 'testguete-basis.json');
const MUSTER = {
  zufall: /Math\.random\s*\(/,
  kurzfolge: /\*\s*1103515245/,
  datum: /new Date\(\s*\)|Date\.now\(\s*\)/,
  warten: /waitForTimeout\s*\(|new Promise\(\s*\(?\s*r\w*\s*\)?\s*=>\s*setTimeout\(\s*r\w*\s*,\s*[1-9]\d{2,}/
};
const zaehlen = (text) => {
  const z = { zufall: 0, kurzfolge: 0, datum: 0, warten: 0 };
  text.split('\n').forEach((zeile) => {
    if (/testguete:\s*ok/.test(zeile) || /^\s*(\/\/|\*)/.test(zeile)) return;
    for (const k of Object.keys(MUSTER)) { const g = zeile.match(new RegExp(MUSTER[k].source, 'g')); if (g) z[k] += g.length; }
  });
  return z;
};
const dateien = () => {
  const out = [];
  const lauf = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!/node_modules|fotos|daten/.test(e.name)) lauf(p); } else if (/\.js$/.test(e.name)) out.push(path.relative(ROOT, p));
  });
  lauf(path.join(ROOT, 'test'));
  return out.sort();
};
const stand = () => { const s = {}; for (const f of dateien()) { const z = zaehlen(fs.readFileSync(path.join(ROOT, f), 'utf8')); if (z.zufall || z.kurzfolge || z.datum || z.warten) s[f] = z; } return s; };
const pruefen = (s, basis) => {
  const fehler = [], hinweise = [];
  for (const [f, z] of Object.entries(s)) {
    if (z.zufall) fehler.push(f + ': Math.random ohne festen Startwert (' + z.zufall + '×) – festen Zufall nutzen (ZUFALL_SEED), damit Fehler wiederholbar sind');
    if (z.kurzfolge) fehler.push(f + ': eigener Zufallsgenerator mit kurzer Folge (' + z.kurzfolge + '×) – test/zufall.js verwenden');
    const b = basis[f] || { datum: 0, warten: 0 };
    if (z.datum > b.datum) fehler.push(f + ': ' + (z.datum - b.datum) + ' neue Stelle(n) mit echtem Datum (new Date()/Date.now()) – festes Datum verwenden oder „// testguete: ok <Grund>“');
    if (z.warten > b.warten) fehler.push(f + ': ' + (z.warten - b.warten) + ' neue feste Wartezeit(en) – auf ein Ereignis warten statt feste Zeit, oder „// testguete: ok <Grund>“');
    if (z.datum < b.datum || z.warten < b.warten) hinweise.push(f + ': weniger als Basis – Basis senken (node tools/testguete.js --basis)');
  }
  for (const f of Object.keys(basis)) if (!s[f]) hinweise.push(f + ': nichts mehr gefunden – Basis senken (node tools/testguete.js --basis)');
  return { fehler, hinweise };
};
module.exports = { zaehlen, pruefen, stand };
if (require.main === module) {
  const s = stand();
  if (process.argv.includes('--basis')) {
    const b = {}; for (const [f, z] of Object.entries(s)) b[f] = { datum: z.datum, warten: z.warten };
    fs.writeFileSync(BASIS, JSON.stringify({ hinweis: 'Sperrklinke Testgüte (tools/testguete.js). Nur senken, nie erhöhen.', dateien: b }, null, 1) + '\n');
    console.log('Basis geschrieben:', Object.keys(b).length, 'Dateien');
  } else {
    const r = pruefen(s, JSON.parse(fs.readFileSync(BASIS, 'utf8')).dateien);
    r.hinweise.forEach((h) => console.log('Hinweis:', h)); r.fehler.forEach((f) => console.log('FEHLER [testguete]', f));
    console.log(r.fehler.length ? 'Testgüte: ' + r.fehler.length + ' Fund(e)' : 'Testgüte: grün');
    process.exit(r.fehler.length ? 1 : 0);
  }
}
