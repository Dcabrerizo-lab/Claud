// Erzeugt content/behoerden-pvog.json: zuständige Stelle je Gemeinde und Leistung, bundesweit, aus dem amtlichen
// Portalverbund Online-Gateway (PVOG). Eingabe: content/quellen/pvog/ (tools/pvog-abruf.py), content/plz-data.json.
//
// Regeln (Projektregel „nie unsicheren Empfänger einsetzen“):
//  - genau eine Stelle für die Leistung in der Gemeinde, oder bei mehreren genau eine mit Rolle „zuständige Stelle“ (Code 01/02)
//    ohne Kriterien (Kriterien = z. B. nach Stadtteil oder Personengruppe) -> sicher; sonst unsicher (-1): App nennt nur die Art der Stelle
//  - Anschrift vollständig: Straße bzw. Postfach und „PLZ Ort“ (5 Ziffern); sonst unsicher
//  - Stelle liegt im selben Land wie die Gemeinde (PLZ der Anschrift), sonst unsicher
//  - nur Behördenangaben, keine Personen
//
// Format (klein, siehe src/behoerden.js):
//  { stand, o: [[Name, [Briefanschrift], [Hausanschrift]|0, Website]], k: { Kreis: { d: {Leistung: o-Index|-1}, g: { Gemeinde-Rest: {Leistung: …} } } },
//    p: { PLZ: { Ort (wie in plz-data) | "*": Gemeinde-Rest (7 Ziffern) oder voller Schlüssel (12) } } }
//  d = häufigster Wert im Kreis; g = Abweichungen einzelner Gemeinden. p: bundesweite Zuordnung PLZ-Ort -> Gemeinde (auch für andere Module nutzbar,
//  src/behoerden.js Behoerden.gemeinde).
// Aufruf: node tools/build-behoerden-pvog.js [--bericht]
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const Q = path.join(ROOT, 'content', 'quellen', 'pvog');
const OUT = path.join(ROOT, 'content', 'behoerden-pvog.json');
// Große Rohdateien liegen gzip-komprimiert im Repo (.json.gz)
const lies = (f) => { const g = path.join(Q, f + '.gz'); return JSON.parse(fs.existsSync(g) ? require('zlib').gunzipSync(fs.readFileSync(g)).toString('utf8') : fs.readFileSync(path.join(Q, f), 'utf8')); };

const abruf = lies('abruf.json');
const GV = lies('gemeinden.json');
const Z = lies('zustaendig.json');
const OE = lies('oe.json');
const ORTE = lies('orte.json').orte;
const P = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'plz-data.json'), 'utf8'));
const LEISTUNGEN = Object.keys(abruf.leika);
const datum = (iso) => { const [y, m, d] = iso.split('-'); return Number(d) + '.' + Number(m) + '.' + y; };

// Land einer PLZ (laut plz-data; Postfach- und Großkunden-PLZ fehlen dort)
const plzLand = (plz) => [...new Set((P.plz[plz] || []).map((e) => P.bl[e[4]]))];
const LAND = { '01': 'SH', '02': 'HH', '03': 'NI', '04': 'HB', '05': 'NW', '06': 'HE', '07': 'RP', '08': 'BW', '09': 'BY', 10: 'SL', 11: 'BE', 12: 'BB', 13: 'MV', 14: 'SN', 15: 'ST', 16: 'TH' };

const gruende = {};
const grund = (g) => { gruende[g] = (gruende[g] || 0) + 1; };
// Anschrift wie auf einem Brief: Postfach-Nummer mit „Postfach“, Ort ohne Namenszusatz („Ratingen, Stadt“ -> „Ratingen“), einfache Leerzeichen
const sauber = (z) => {
  if (!Array.isArray(z) || z.length !== 2) return z;
  let [a, b] = z.map((x) => String(x).replace(/\s+/g, ' ').trim());
  if (/^\d[\d ,]*$/.test(a)) a = 'Postfach ' + a.replace(/[ ,]+$/, '');
  b = b.replace(/^(\d{5} [^,]+),.*$/, '$1');
  return [a, b];
};
const anschriftOk = (z) => Array.isArray(z) && z.length === 2 && z[0].trim().length > 2 && /^\d{5} \S/.test(z[1]) && !/^\d{5}/.test(z[0]);

// Bundesweite Zentralstellen (z. B. Zentrale der Bundesagentur für Arbeit, GKV-Spitzenverband) sind kein Empfänger für den Wohnort:
// Stellen, die in Gemeinden von 3 oder mehr Ländern genannt werden, gelten als Sammelstelle.
const oeLaender = {};
Object.entries(Z).forEach(([ars, z]) => Object.values(z).forEach((li) => li.forEach(([id]) => { (oeLaender[id] = oeLaender[id] || new Set()).add(ars.slice(0, 2)); })));
const zentral = new Set(Object.keys(oeLaender).filter((id) => oeLaender[id].size >= 3));

// Stellen-Tabelle
const oIdx = {}, sigIdx = {}, o = [];
function stelleIdx(id, landCode) {
  const e0 = OE[id];
  if (!e0 || !e0.name) { grund('ohne Daten'); return -1; }
  const e = Object.assign({}, e0, { haus: sauber(e0.haus), post: sauber(e0.post) });
  if (zentral.has(id)) { grund('Sammelstelle ohne Ortsbezug'); return -1; }
  const brief = anschriftOk(e.post) ? e.post : anschriftOk(e.haus) ? e.haus : null;
  if (!brief) { grund('Anschrift unvollständig'); return -1; }
  // Land prüfen: Hausanschrift bevorzugt (Postfach-PLZ fehlen in der Liste)
  const pl = plzLand((anschriftOk(e.haus) ? e.haus : brief)[1].slice(0, 5));
  if (pl.length && !pl.includes(LAND[landCode])) { grund('Stelle in anderem Land'); return -1; }
  if (/hotline|dienststellenfinder|servicecenter/i.test(e.name)) { grund('Sammelstelle ohne Ortsbezug'); return -1; }
  if (oIdx[id] === undefined) {
    // gleiche Stelle unter mehreren Kennungen (gleicher Name, gleiche Anschrift): nur einmal speichern
    const haus = anschriftOk(e.haus) && e.haus.join('|') !== brief.join('|') ? e.haus : 0;
    // Name ohne Behörde und ohne Ort (z. B. „Sachgebiet Elterngeld“): Ort der Stelle in Klammern dazu, damit der Brief eindeutig ist
    let name = e.name.replace(/\s+/g, ' ').trim();
    const ort = brief[1].slice(6);
    if (!/(stadt|kreis|landrat|amt|gemeinde|verwaltung|bezirk|verband|ministerium|senat|region|agentur|bank|jobcenter|zentrum|behörde|stelle|kasse|landes|städte|samtgemeinde|verbandsgemeinde)/i.test(name) && name.indexOf(ort) < 0) name += ' (' + ort + ')';
    const zeile = [name, brief, haus, e.web || ''];
    const sig = JSON.stringify(zeile);
    if (sigIdx[sig] !== undefined) { oIdx[id] = sigIdx[sig]; return oIdx[id]; }
    sigIdx[sig] = o.length;
    oIdx[id] = o.length;
    o.push(zeile);
  }
  return oIdx[id];
}
function waehle(liste, landCode) {
  if (!liste || !liste.length) { grund('keine Stelle im PVOG'); return -1; }
  if (liste.length === 1) return stelleIdx(liste[0][0], landCode);
  const zust = liste.filter(([id, r]) => (r === '01' || r === '02') && !zentral.has(id));
  if (zust.length !== 1) { grund('mehrere zuständige Stellen'); return -1; }
  return stelleIdx(zust[0][0], landCode);
}

// Wert je Gemeinde und Leistung
const wert = {}; // ARS -> {Leistung: Index}
Object.keys(GV.gemeinden).forEach((ars) => {
  const z = Z[ars] || {};
  const w = {};
  LEISTUNGEN.forEach((l) => { w[l] = waehle(z[l], ars.slice(0, 2)); });
  wert[ars] = w;
});

// Kreis: häufigster Wert, Abweichungen je Gemeinde
const k = {};
const kreisGem = {};
Object.keys(wert).forEach((ars) => { (kreisGem[ars.slice(0, 5)] = kreisGem[ars.slice(0, 5)] || []).push(ars); });
Object.entries(kreisGem).forEach(([kr, gems]) => {
  const d = {}, g = {};
  LEISTUNGEN.forEach((l) => {
    const n = {};
    gems.forEach((a) => { n[wert[a][l]] = (n[wert[a][l]] || 0) + 1; });
    const top = Number(Object.keys(n).sort((x, y) => n[y] - n[x] || Number(y) - Number(x))[0]);
    if (top >= 0 || Object.keys(n).length > 1) d[l] = top;
    gems.forEach((a) => { if (wert[a][l] !== top) (g[a.slice(5)] = g[a.slice(5)] || {})[l] = wert[a][l]; });
  });
  const e = { d };
  if (Object.keys(g).length) e.g = g;
  k[kr] = e;
});

// PLZ-Ort -> Gemeinde (nur für Kreise mit Abweichungen). Gemeindename (Destatis) oder Ortsteil (GeoNames, Gemeindeschlüssel)
const norm = (s) => String(s).toLowerCase().replace(/,.*$/, '').replace(/\s*\(.*\)$/, '').replace(/\bst\.\s*/g, 'sankt ').replace(/[-\s]+/g, ' ').trim();
const gvName = {}; // Kreis -> norm(Name) -> [ARS]
const ags2ars = {};
Object.entries(GV.gemeinden).forEach(([ars, [name]]) => {
  const kr = ars.slice(0, 5);
  ((gvName[kr] = gvName[kr] || {})[norm(name)] = gvName[kr][norm(name)] || []).push(ars);
  const ags = ars.slice(0, 5) + ars.slice(9);
  ags2ars[ags] = ags2ars[ags] ? 'mehrdeutig' : ars;
});
function gemeindeVon(ort, kr) {
  const a = (gvName[kr] || {})[norm(ort)];
  if (a && a.length === 1) return a[0];
  const ort2 = (ORTE[kr] || {})[ort];
  if (ort2 && ort2.length === 1 && ags2ars[ort2[0]] && ags2ars[ort2[0]] !== 'mehrdeutig') return ags2ars[ort2[0]];
  return null;
}
const p = {};
let pOrte = 0, pTreffer = 0;
Object.entries(P.plz).forEach(([plz, eintraege]) => {
  const m = {};
  eintraege.forEach((e) => {
    if (e[1] < 0) return;
    const kr = P.kreise[e[1]].ags;
    if (kr.length !== 5) return;
    const gem = gemeindeVon(e[0], kr);
    pOrte++; if (gem) pTreffer++;
    if (!gem) return;
    m[e[0]] = gem;
  });
  const werte = Object.entries(m);
  if (!werte.length) return;
  const alle = new Set(werte.map(([, g]) => g));
  const kurz = (g) => g.slice(5);
  if (alle.size === 1 && werte.length === eintraege.filter((e) => e[1] >= 0).length) p[plz] = { '*': kurz([...alle][0]) };
  else {
    const krDerOrte = new Set(eintraege.filter((e) => e[1] >= 0).map((e) => P.kreise[e[1]].ags));
    p[plz] = Object.fromEntries(werte.map(([ort, g]) => [ort, krDerOrte.size > 1 ? g : kurz(g)]));
  }
});

const data = {
  stand: {
    quelle: 'Portalverbund Online-Gateway (PVOG) von Bund und Ländern (FITKO), Suchdienst-API, öffentlich ohne Zugangsbeschränkung',
    abgerufen: datum(abruf.abgerufen),
    gemeinden: 'Statistisches Bundesamt (Destatis), Gemeindeverzeichnis GV100AD, Stand ' + GV.stand,
    orte: 'GeoNames (CC BY 4.0), Ortsteile zu Gemeinden',
    regel: 'Nur eindeutige zuständige Stelle mit vollständiger Anschrift; sonst keine Angabe (Art der Stelle)'
  },
  o, k, p
};
fs.writeFileSync(OUT, JSON.stringify(data));

// Bericht: Abdeckung je Land und Leistung (Anteil Gemeinden mit sicherer Stelle)
const zeilen = [];
const laender = [...new Set(Object.keys(wert).map((a) => a.slice(0, 2)))].sort();
zeilen.push('| Land | Gemeinden | ' + LEISTUNGEN.join(' | ') + ' |');
zeilen.push('|---|---:|' + LEISTUNGEN.map(() => '---:').join('|') + '|');
const ges = {};
laender.forEach((lc) => {
  const gs = Object.keys(wert).filter((a) => a.startsWith(lc));
  zeilen.push('| ' + LAND[lc] + ' | ' + gs.length + ' | ' + LEISTUNGEN.map((l) => {
    const n = gs.filter((a) => wert[a][l] >= 0).length;
    ges[l] = (ges[l] || 0) + n;
    return Math.round(100 * n / gs.length) + ' %';
  }).join(' | ') + ' |');
});
const nG = Object.keys(wert).length;
zeilen.push('| **DE** | ' + nG + ' | ' + LEISTUNGEN.map((l) => Math.round(100 * ges[l] / nG) + ' %').join(' | ') + ' |');
const groesse = fs.statSync(OUT).size;
const gz = require('zlib').gzipSync(fs.readFileSync(OUT)).length;
const bericht = [
  'Abdeckung (Anteil der Gemeinden mit eindeutiger Stelle und vollständiger Anschrift), Abruf ' + datum(abruf.abgerufen) + ':', '', ...zeilen, '',
  'Stellen: ' + o.length + ', Kreise: ' + Object.keys(k).length + ', Kreise mit Abweichungen je Gemeinde: ' + Object.values(k).filter((e) => e.g).length,
  'PLZ-Orte mit Gemeinde: ' + pTreffer + ' von ' + pOrte + ' (' + Math.round(100 * pTreffer / pOrte) + ' %), PLZ-Einträge im Datensatz: ' + Object.keys(p).length,
  'Gründe ohne Angabe (Gemeinde × Leistung): ' + Object.entries(gruende).sort((a, b) => b[1] - a[1]).map(([g, n]) => g + ' ' + n).join(', '),
  'Größe: ' + (groesse / 1024).toFixed(0) + ' KB roh, ' + (gz / 1024).toFixed(0) + ' KB gzip'
].join('\n');
fs.writeFileSync(path.join(Q, 'bericht.md'), bericht + '\n');
console.log(bericht);
