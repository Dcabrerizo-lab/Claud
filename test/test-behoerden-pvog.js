// Zuständige Stellen bundesweit (content/behoerden-pvog.json aus dem Portalverbund, tools/build-behoerden-pvog.js) und src/behoerden.js
// Plausibilität: jede Gemeinde hat einen Kreis-Eintrag, jede Stelle eine vollständige Anschrift, keine Dubletten, Verweise gültig;
// Beispiele aus mehreren Ländern; unsichere Fälle (mehrere Stellen, nur Kreis bekannt bei Abweichungen) ohne Angabe.
'use strict';
const path = require('path');
const fs = require('fs');
const Behoerden = require('../src/behoerden.js');
const Plz = require('../src/plz.js');
let n = 0, fails = 0;
const check = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : x); } };
const C = (f) => path.join(__dirname, '..', 'content', f);
if (!fs.existsSync(C('behoerden-pvog.json'))) { console.log('behoerden-pvog.json fehlt – übersprungen'); process.exit(0); }

const D = JSON.parse(fs.readFileSync(C('behoerden-bayern.json'), 'utf8'));
D.de = JSON.parse(fs.readFileSync(C('behoerden-deutschland.json'), 'utf8'));
const PV = JSON.parse(fs.readFileSync(C('behoerden-pvog.json'), 'utf8'));
D.pvog = PV;
const P = JSON.parse(fs.readFileSync(C('plz-data.json'), 'utf8'));
const GVf = path.join(__dirname, '..', 'content', 'quellen', 'pvog', 'gemeinden.json');
const GV = fs.existsSync(GVf) ? JSON.parse(fs.readFileSync(GVf, 'utf8')).gemeinden : null;
check('Daten werden angenommen', Behoerden.init(D) && Plz.init(P) && Behoerden.bundesweit());
const bd = (id, a) => Behoerden.fuer(id, a);
const LEIST = ['wohngeld', 'gsa', 'hlu', 'uvg', 'but', 'wbs', 'ggeld', 'elterngeld', 'ausweis', 'blindengeld', 'blh', 'hzp', 'eingl', 'asylblg'];

// ---------- Plausibilität des Datensatzes ----------
check('[beh-pvog] Stand: Quelle Portalverbund, Abrufdatum, Gemeindeverzeichnis mit Stand', /Portalverbund/.test(PV.stand.quelle) && /^\d{1,2}\.\d{1,2}\.20\d\d$/.test(PV.stand.abgerufen) && /GV100AD, Stand \d\d\.\d\d\.20\d\d/.test(PV.stand.gemeinden));
check('[beh-pvog] Alle 16 Länder vertreten, mindestens 395 Kreise', new Set(Object.keys(PV.k).map((k) => k.slice(0, 2))).size === 16 && Object.keys(PV.k).length >= 395);
if (GV) {
  const ohne = Object.keys(GV).filter((a) => !PV.k[a.slice(0, 5)]);
  check('[beh-pvog] Jede Gemeinde des Gemeindeverzeichnisses hat einen Kreis-Eintrag', ohne.length === 0, ohne.slice(0, 5));
  const fremd = [];
  Object.entries(PV.k).forEach(([kr, e]) => Object.keys(e.g || {}).forEach((g) => { if (!GV[kr + g]) fremd.push(kr + g); }));
  check('[beh-pvog] Abweichungen nur für bestehende Gemeinden', fremd.length === 0, fremd.slice(0, 5));
  const pFremd = [];
  Object.entries(PV.p).forEach(([plz, m]) => Object.values(m).forEach((v) => { if (v.length === 12 && !GV[v]) pFremd.push(plz + ':' + v); }));
  check('[beh-pvog] PLZ-Zuordnung zeigt nur auf bestehende Gemeinden', pFremd.length === 0, pFremd.slice(0, 5));
}
{
  const schlecht = PV.o.filter((e) => !(typeof e[0] === 'string' && e[0].length > 3 && Array.isArray(e[1]) && e[1].length === 2 && /\S{2,}/.test(e[1][0]) && /^\d{5} \S/.test(e[1][1]) && (e[2] === 0 || (e[2].length === 2 && /^\d{5} /.test(e[2][1]))) && (e[3] === '' || /^https?:\/\//.test(e[3]))));
  check('[beh-pvog] Jede Stelle mit Name und vollständiger Anschrift (Straße oder Postfach, PLZ Ort)', schlecht.length === 0, schlecht.slice(0, 3));
  const sig = PV.o.map((e) => e[0] + '|' + e[1].join('|') + '|' + (e[2] ? e[2].join('|') : '') + '|' + e[3]);
  check('[beh-pvog] Keine doppelten Stellen', new Set(sig).size === sig.length, sig.length - new Set(sig).size);
  check('[beh-pvog] Keine Sammelstellen ohne Ortsbezug (Hotline, Dienststellenfinder)', !PV.o.some((e) => /hotline|dienststellenfinder/i.test(e[0])));
  const idxOk = Object.values(PV.k).every((e) => [e.d].concat(Object.values(e.g || {})).every((m) => Object.entries(m).every(([l, v]) => LEIST.includes(l) && Number.isInteger(v) && v >= -2 && v < PV.o.length)));
  check('[beh-pvog] Alle Verweise gültig (Stelle, -1 = unsicher, -2 = unsicher ohne Kreis-Rückfall), nur bekannte Leistungen', idxOk);
  check('[beh-pvog] Jede Stelle wird genutzt', (() => { const used = new Set(); Object.values(PV.k).forEach((e) => [e.d].concat(Object.values(e.g || {})).forEach((m) => Object.values(m).forEach((v) => used.add(v)))); return PV.o.every((_, i) => used.has(i)); })());
}
// Kein irreführender Name: Stellen mit angehängter Zuständigkeitsliste, die die gesuchte Leistung nicht nennt, erscheinen nur mit dem
// Behördennamen (tools/build-behoerden-pvog.js nameFuer, Prüfung 01.12.2026; Beispiel Erfurt Wohngeld „… - BAföG, BerRehaG“)
{
  const r = bd('wohngeld', '160510000000');
  check('[beh-pvog] Erfurt Wohngeld: Behördenname ohne fremde Zuständigkeitsliste („BAföG, BerRehaG“)', r && r.name === 'Landeshauptstadt Erfurt, Stadtverwaltung' && !PV.o.some((e) => /BerRehaG/.test(e[0])), r && r.name);
  const fremd = [];
  Object.values(PV.k).forEach((e) => [e.d].concat(Object.values(e.g || {})).forEach((m) => {
    const w = m.wohngeld; if (w >= 0 && /,/.test(PV.o[w][0]) && /bafög|ausbildungsförderung|asyl|elterngeld|unterhaltsvorschuss/i.test(PV.o[w][0]) && !/wohngeld|lastenzuschuss|wohnen\b|wohnungswesen/i.test(PV.o[w][0])) fremd.push(PV.o[w][0]);
  }));
  check('[beh-pvog] Wohngeld: keine Stelle, deren Namensliste andere Leistungen nennt, aber nicht Wohngeld', fremd.length === 0, [...new Set(fremd)].slice(0, 3));
}
// Städte mit eigener Zuständigkeit (Prüfung 01.12.2026): kein Rückfall auf den Landkreis, wenn der Portalverbund für die Stadt keine
// eindeutige Stelle nennt; Rostock Wohngeld (Anschrift widersprüchlich): nur die Stadt selbst
{
  const nichtKreis = (id, ars) => { const r = bd(id, ars); return !r || !/^Landkreis/.test(r.name); };
  check('[beh-pvog] Wohngeld Tübingen (Große Kreisstadt): nicht der Landkreis', nichtKreis('wohngeld', '084160041041'), (bd('wohngeld', '084160041041') || {}).name);
  check('[beh-pvog] Wohngeld Lüneburg (große selbständige Stadt): nicht der Landkreis', nichtKreis('wohngeld', '033550022022'), (bd('wohngeld', '033550022022') || {}).name);
  check('[beh-pvog] Grundsicherung im Alter Stadt Göttingen (Sonderstatus): nicht der Landkreis', nichtKreis('gsa', '031590016016') && nichtKreis('hlu', '031590016016'), (bd('gsa', '031590016016') || {}).name);
  const ro = bd('wohngeld', '130030000000');
  check('[beh-pvog] Rostock Wohngeld: keine Abteilungsanschrift aus dem Portalverbund, nur die Stadt', !ro || (ro.quelleArt !== 'pvog' && !/Rigaer|Fallada/.test((ro.anschrift || []).join())), ro && [ro.name, ro.anschrift]);
  // Stichprobe PVOG-Abruf 12.12.2026: Kreis Herford WBS nur für Enger, Hiddenhausen, Kirchlengern, Rödinghausen, Spenge, Vlotho (WBS-Seite
  // des Kreises); Herford und Löhne eigene Stelle. Siegburg hat ein eigenes Jugendamt (Kontaktliste Rhein-Sieg-Kreis 2025).
  const keinKreishaus = (id, ars, re) => { const r = bd(id, ars); return !r || !re.test((r.anschrift || []).join('|')); };
  check('[beh-pvog] WBS Hansestadt Herford: nicht der Kreis Herford (Amtshausstraße 3)', keinKreishaus('wbs', '057580012012', /Amtshausstr/), (bd('wbs', '057580012012') || {}).name);
  check('[beh-pvog] WBS Löhne: nicht der Kreis Herford (Amtshausstraße 3)', keinKreishaus('wbs', '057580024024', /Amtshausstr/), (bd('wbs', '057580024024') || {}).name);
  check('[beh-pvog] Unterhaltsvorschuss Siegburg: nicht das Kreisjugendamt (Kaiser-Wilhelm-Platz 1)', keinKreishaus('uvg', '053820060060', /Kaiser-Wilhelm-Platz/), (bd('uvg', '053820060060') || {}).name);
  // Herne Blindenhilfe/Hilfe zur Pflege: Portalverbund und Seiten der Stadt widersprechen sich (Shamrockring/Langekampstraße vs. Hauptstraße 241)
  check('[beh-pvog] Herne Blindenhilfe: keine widersprüchliche Abteilungsanschrift', keinKreishaus('blh', '059160000000', /Shamrock/), (bd('blh', '059160000000') || {}).name);
  check('[beh-pvog] Herne Hilfe zur Pflege: keine widersprüchliche Abteilungsanschrift', keinKreishaus('hzp', '059160000000', /Langekamp/), (bd('hzp', '059160000000') || {}).name);
  const en = bd('wbs', '057580008008');
  check('[beh-pvog] WBS Enger: Kreis Herford laut WBS-Seite des Kreises (Gegenprobe, Ausschluss nicht zu breit)', !!en && /Amtshausstr/.test((en.anschrift || []).join('|')), en && [en.name, en.anschrift]);
}
// Größe: Download je Gerät bleibt klein (Daten roh höchstens 1,5 MB)
check('[beh-pvog] Datensatz höchstens 1,5 MB', fs.statSync(C('behoerden-pvog.json')).size <= 1.5 * 1024 * 1024, fs.statSync(C('behoerden-pvog.json')).size);

// ---------- Logik (künstliche Daten, unabhängig vom Abruf) ----------
{
  const T = JSON.parse(JSON.stringify(D));
  T.pvog = { stand: { abgerufen: '1.12.2026' }, o: [['Stadt A Wohngeldstelle', ['Markt 1', '11111 A'], 0, 'https://a.example'], ['Stadt B Wohngeld', ['Postfach 2', '22222 B'], ['Ring 3', '22223 B'], '']],
    k: { '05999': { d: { wohngeld: 0, gsa: 0, uvg: -1 }, g: { '0000002': { wohngeld: 1 } } }, '06999': { d: { gsa: 1 } } },
    p: { '11111': { '*': '0000001' }, '22222': { 'B-Dorf': '0000002', 'A-Dorf': '0000001' } } };
  Behoerden.init(T);
  check('[beh-pvog-logik] Gemeinde mit eigener Stelle', Behoerden.fuer('wohngeld', '059990000002').name === 'Stadt B Wohngeld' && Behoerden.fuer('wohngeld', '059990000002').haus.join(', ') === 'Ring 3, 22223 B');
  check('[beh-pvog-logik] Gemeinde ohne Abweichung: Kreiswert', Behoerden.fuer('wohngeld', '059990000001').name === 'Stadt A Wohngeldstelle' && Behoerden.fuer('wohngeld', '059990000001').quelleArt === 'pvog' && Behoerden.fuer('wohngeld', '059990000001').stand === '1.12.2026');
  check('[beh-pvog-logik] Nur Kreis bekannt, Gemeinden verschieden: keine PVOG-Angabe (bisherige Kreisangabe oder nichts)', !Behoerden.fuer('wohngeld', '05999'));
  check('[beh-pvog-logik] Nur Kreis bekannt, im Kreis einheitlich: Stelle', Behoerden.fuer('gsa', '05999').name === 'Stadt A Wohngeldstelle');
  check('[beh-pvog-logik] Unsicher (-1, mehrere Stellen): keine Angabe', Behoerden.fuer('uvg', '059990000001') === null);
  check('[beh-pvog-logik] Budget für Arbeit folgt der Eingliederungshilfe; fehlende Leistung: keine Angabe', Behoerden.fuer('arbeit', '069990000001') === null && Behoerden.fuer('gsa', '069990000001').name === 'Stadt B Wohngeld');
  check('[beh-pvog-logik] PLZ -> Gemeinde: eine Gemeinde für die ganze PLZ, sonst nach Ort; unbekannter Ort: null', Behoerden.gemeinde('11111', null, '05999') === '059990000001' && Behoerden.gemeinde('22222', 'B-Dorf', '05999') === '059990000002' && Behoerden.gemeinde('22222', 'C-Dorf', '05999') === null && Behoerden.gemeinde('33333', 'X', '05999') === null);
  T.pvog.k['05999'].g['0000003'] = { gsa: -2 };
  Behoerden.init(T);
  check('[beh-pvog-logik] -2 (Kreis hier nicht sicher zuständig): keine Angabe, auch nicht aus den Kreisdaten', Behoerden.fuer('gsa', '059990000003') === null && Behoerden.fuer('gsa', '059990000001').name === 'Stadt A Wohngeldstelle');
  check('[beh-pvog-logik] Ungültige Schlüssel: keine Angabe', Behoerden.fuer('wohngeld', '05999abc') === null && Behoerden.fuer('wohngeld', '0599900000') === null);
  // Bayern: geprüfte Landesdaten haben Vorrang, PVOG nur für Lücken
  T.pvog.k['09572'] = { d: { wohngeld: 1, wbs: 1 } };
  Behoerden.init(T);
  check('[beh-pvog-logik] Bayern: Landesdaten vor Portalverbund', /Erlangen-Höchstadt/.test(Behoerden.fuer('wohngeld', '095720121121').name));
  T.wbsAusnahme.kreise['09572'] = ['Herzogenaurach'];
  Behoerden.init(T);
  check('[beh-pvog-logik] Bayern: Lücke (WBS im Landkreis mit Großer Kreisstadt) aus dem Portalverbund', Behoerden.fuer('wbs', '095720121121').name === 'Stadt B Wohngeld' && Behoerden.fuer('wbs', '095720121121').quelleArt === 'pvog');
  check('[beh-pvog-logik] Ohne PVOG-Daten: Verhalten wie bisher', (() => { const U = JSON.parse(JSON.stringify(D)); delete U.pvog; Behoerden.init(U); return !Behoerden.bundesweit() && Behoerden.fuer('wohngeld', '05315').name === 'Stadt Köln'; })());
  Behoerden.init(D);
}

// ---------- Beispiele aus den echten Daten (Stand des Abrufs) ----------
const BSP = require('./behoerden-pvog-beispiele.json');
BSP.forEach((b) => {
  const r = bd(b.id, b.ars);
  check('[beh-pvog-bsp] ' + b.land + ' ' + b.ort + ' ' + b.id + ': ' + (b.name || 'keine Angabe'), b.name ? r && r.name === b.name && r.anschrift.join(', ') === b.anschrift : r === null || r.quelleArt !== 'pvog', r && [r.name, r.anschrift && r.anschrift.join(', ')]);
});
check('[beh-pvog-bsp] Beispiele aus allen 16 Ländern', new Set(BSP.map((b) => b.ars.slice(0, 2))).size === 16);
// PLZ -> Gemeinde über die PLZ-Liste (wie src/app.js aktAgs)
const viaPlz = (plz, ort) => { const r = Plz.lookup(plz); const c = r && (ort ? r.candidates.find((x) => x.label === ort) : r.candidates[0]); return c ? Behoerden.gemeinde(plz, c.label, c.ags) || c.ags : null; };
require('./behoerden-pvog-plz.json').forEach(([plz, ort, ars]) => check('[beh-pvog-plz] ' + plz + ' ' + ort + ' -> ' + ars, viaPlz(plz, ort) === ars, viaPlz(plz, ort)));

console.log(fails ? fails + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN' : 'Behörden bundesweit: ' + n + ' Prüfungen bestanden');
process.exit(fails ? 1 : 0);
