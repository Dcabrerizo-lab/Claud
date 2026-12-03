#!/usr/bin/env node
// Rückweg der Prüfpakete Sprachen (tools/sprachpakete.js): liest ausgefüllte Dateien (.xlsx oder .csv) wieder ein und schreibt eine Liste
// der Änderungsvorschläge zur Prüfung in einer Sitzung. Es wird NICHTS automatisch in src/lang übernommen.
//
// Aufruf: node tools/sprachpakete-einlesen.js <Datei oder Ordner> [...] [--aus vorschlaege.md] [--json vorschlaege.json]
//   Ohne --aus: Liste auf die Konsole. Ordner: alle .xlsx/.csv darin (eine Ebene).
// Erfasst je Zeile: „nein“, „Besserer Vorschlag“ oder „Anmerkung“. „ja“ ohne Vorschlag zählt nur als geprüft.
// Hinweise je Vorschlag: Platzhalter ({n}, {name} …) fehlen oder sind neu, Text im Repo inzwischen geändert (Deutsch oder Übersetzung),
// Schlüssel unbekannt, „nein“ ohne Vorschlag. Die Datei, in der der Text steht, wird genannt (zum Einpflegen von Hand).
'use strict';
const fs = require('fs');
const path = require('path');
const { xlsxLesen, csvLesen } = require('./xlsx-mini.js');
const sp = require('./sprachpakete.js');

const JA = /^(ja|j|yes|y|ok|x|✓|✔|oui|evet|да|так|tak|da|haa|بله|نعم|هو|هو\.|ہو|آره)$/i;
const NEIN = /^(nein|n|no|non|hayır|hayir|нет|ні|nie|nu|maya|خیر|نه|لا|نخیر)$/i;
const platzhalter = (s) => (String(s).match(/\{[A-Za-z0-9_]+\}/g) || []).sort().join(' ');

// Sprachcode: aus dem Dateinamen (SoLo-Sprachpaket-<code>.xlsx), sonst aus der Anleitung („Sprachcode / language code: <code>“)
function sprache(datei, blaetter) {
  const m = /Sprachpaket-([a-zA-Z]{2}(?:-[A-Z]{2})?)\b/.exec(path.basename(datei));
  if (m && sp.SPRACHEN.includes(m[1])) return m[1];
  for (const b of blaetter) for (const r of b.zeilen) for (const c of r) {
    const x = /language code:\s*([a-zA-Z]{2}(?:-[A-Z]{2})?)/.exec(String(c || ''));
    if (x && sp.SPRACHEN.includes(x[1])) return x[1];
  }
  return null;
}

function lies(datei) {
  const buf = fs.readFileSync(datei);
  if (/\.csv$/i.test(datei)) return [{ name: path.basename(datei), zeilen: csvLesen(buf.toString('utf8')) }];
  return xlsxLesen(buf);
}

// Alle Zeilen mit Rückmeldung aus einer Datei
function auswerten(datei) {
  const blaetter = lies(datei);
  const l = sprache(datei, blaetter);
  if (!l) throw new Error(datei + ': Sprache nicht erkannt (Dateiname SoLo-Sprachpaket-<code>.xlsx oder Zeile „language code:“ in der Anleitung)');
  const I = sp.texteStart();
  const aus = { datei, sprache: l, geprueft: 0, ja: 0, vorschlaege: [] };
  for (const b of blaetter) {
    const kopf = (b.zeilen[0] || []).map((c) => String(c || '').trim());
    const sp_ = (name) => kopf.indexOf(name);
    const iK = sp_('Schlüssel');
    if (iK < 0) continue; // z. B. Anleitung
    const idx = Object.fromEntries(sp.SPALTEN.map((n) => [n, sp_(n)]));
    for (const r of b.zeilen.slice(1)) {
      const g = (n) => (idx[n] >= 0 ? String(r[idx[n]] == null ? '' : r[idx[n]]).trim() : '');
      const k = g('Schlüssel');
      if (!k) continue;
      const passt = g('Passt? (ja/nein)'), vorschlag = g('Besserer Vorschlag'), anm = g('Anmerkung');
      if (passt || vorschlag || anm) aus.geprueft++;
      const ja = JA.test(passt), nein = NEIN.test(passt);
      if (ja && !vorschlag && !anm) { aus.ja++; continue; }
      if (!nein && !vorschlag && !anm && !passt) continue;
      const hinweise = [];
      const deJetzt = I.de[k], ueJetzt = I[l] ? I[l][k] : undefined;
      if (deJetzt === undefined) hinweise.push('Schlüssel unbekannt (entfernt oder umbenannt)');
      else {
        if (g('Deutsch') && g('Deutsch') !== deJetzt.trim()) hinweise.push('deutscher Text inzwischen geändert');
        if (g('Übersetzung') && ueJetzt !== undefined && g('Übersetzung') !== String(ueJetzt).trim()) hinweise.push('Übersetzung im Repo inzwischen geändert');
      }
      if (vorschlag && deJetzt !== undefined && platzhalter(vorschlag) !== platzhalter(deJetzt)) hinweise.push('Platzhalter weichen ab: Deutsch „' + (platzhalter(deJetzt) || '–') + '“, Vorschlag „' + (platzhalter(vorschlag) || '–') + '“');
      if (nein && !vorschlag) hinweise.push('„nein“ ohne Vorschlag');
      if (passt && !ja && !nein) hinweise.push('„Passt?“ nicht lesbar: ' + passt);
      if (ja && vorschlag) hinweise.push('„ja“, aber mit Vorschlag');
      aus.vorschlaege.push({
        sprache: l, blatt: b.name, nr: g('Nr.'), wichtigkeit: g('Wichtigkeit'), schluessel: k, datei: deJetzt !== undefined ? sp.quelleDatei(l, k) : null,
        deutsch: deJetzt !== undefined ? deJetzt : g('Deutsch'), bisher: ueJetzt !== undefined ? ueJetzt : g('Übersetzung'), passt, vorschlag, anmerkung: anm, hinweise
      });
    }
  }
  return aus;
}

const md = (s) => String(s == null ? '' : s).replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>');
function markdown(ergebnisse) {
  const z = ['# Sprachprüfung: Änderungsvorschläge', '', 'Erzeugt mit `node tools/sprachpakete-einlesen.js` am ' + new Date().toISOString().slice(0, 10) +
    '. **Nichts ist übernommen.** Jede Zeile in einer Sitzung prüfen und von Hand in die genannte Datei einpflegen (Du-Form, Persisch/Dari/Paschtu höflich; ' +
    'deutsche Amtsbegriffe in Klammern und Platzhalter bleiben). Bei Rechts-, Frist- oder Betragstexten (Wichtigkeit 1) den deutschen Sinn genau vergleichen.', '',
  '| Sprache | Datei | geprüfte Zeilen | davon „ja“ | Vorschläge/Anmerkungen |', '|---|---|---|---|---|'];
  ergebnisse.forEach((e) => z.push('| ' + e.sprache + ' | ' + md(path.basename(e.datei)) + ' | ' + e.geprueft + ' | ' + e.ja + ' | ' + e.vorschlaege.length + ' |'));
  ergebnisse.filter((e) => e.vorschlaege.length).forEach((e) => {
    z.push('', '## ' + e.sprache + ' (' + md(path.basename(e.datei)) + ')', '',
      '| Nr. | W | Schlüssel | Datei | Deutsch | bisher | Passt? | Vorschlag | Anmerkung | Hinweise |', '|---|---|---|---|---|---|---|---|---|---|');
    e.vorschlaege.forEach((v) => z.push('| ' + [v.nr, v.wichtigkeit, '`' + v.schluessel + '`', v.datei || '–', v.deutsch, v.bisher, v.passt, v.vorschlag, v.anmerkung, v.hinweise.join('; ')].map((x, i) => (i === 2 ? x : md(x))).join(' | ') + ' |'));
  });
  return z.join('\n') + '\n';
}

function dateienAus(args) {
  const aus = [];
  args.forEach((a) => {
    const st = fs.statSync(a);
    if (st.isDirectory()) fs.readdirSync(a).filter((f) => /\.(xlsx|csv)$/i.test(f) && !f.startsWith('~$')).sort().forEach((f) => aus.push(path.join(a, f)));
    else aus.push(a);
  });
  return aus;
}

function main() {
  const a = process.argv.slice(2), rest = [];
  let ausMd = null, ausJson = null;
  for (let i = 0; i < a.length; i++) { if (a[i] === '--aus') ausMd = a[++i]; else if (a[i] === '--json') ausJson = a[++i]; else rest.push(a[i]); }
  if (!rest.length) { console.log('Aufruf: node tools/sprachpakete-einlesen.js <Datei oder Ordner> [...] [--aus vorschlaege.md] [--json vorschlaege.json]'); process.exit(2); }
  const erg = dateienAus(rest).map(auswerten);
  const text = markdown(erg);
  if (ausMd) fs.writeFileSync(ausMd, text); else process.stdout.write(text);
  if (ausJson) fs.writeFileSync(ausJson, JSON.stringify(erg.flatMap((e) => e.vorschlaege), null, 1) + '\n');
  const n = erg.reduce((s, e) => s + e.vorschlaege.length, 0);
  console.error(erg.length + ' Datei(en), ' + n + ' Vorschläge/Anmerkungen' + (ausMd ? ' → ' + ausMd : '') + '. Nichts übernommen.');
}

if (require.main === module) main();
module.exports = { auswerten, markdown, sprache };
