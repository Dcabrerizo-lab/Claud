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
const { korrigiere: linkKorrektur } = require('./link-korrekturen.js'); // geprüfte Korrekturen veralteter Links (überleben einen Neuabruf)
const { korrigiere: anschriftKorrektur } = require('./anschrift-korrekturen.js'); // geprüfte Korrekturen veralteter Anschriften (mit Quelle)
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
  a = ohneZusatz(a);
  if (/^\d[\d ,]*$/.test(a)) a = 'Postfach ' + a.replace(/[ ,]+$/, '');
  b = b.replace(/^(\d{5} [^,]+),.*$/, '$1');
  return [a, b];
};
const anschriftOk = (z) => Array.isArray(z) && z.length === 2 && z[0].trim().length > 2 && /^\d{5} \S/.test(z[1]) && !/^\d{5}/.test(z[0]) && !hinweisZeile(z[0]);

// Hinweissätze und Platzhalter statt Straße oder Postfach (Verkaufsreife-Prüfung 02.12.2026: Landratsamt Görlitz stand mit „Landratsamt Görlitz -
// Bei Schriftverkehr bitte betreffendes Amt mit angeben!“ als erster Briefzeile in der App). Solche Zeilen sind keine Anschrift: Die Briefanschrift
// kommt dann aus der Hausanschrift oder einer amtlich belegten Korrektur (POST_KORREKTUR), sonst gilt die Angabe als unsicher.
// Erkannt: Aufforderungen/Hinweise (bitte, angeben, Schriftverkehr, Hinweis, Ausrufezeichen), „Postfach“ ohne Nummer, „n.n.“, eine zweite PLZ in der
// Zeile (z. B. „Postanschrift: Landkreis Celle Postfach 2133 in 29261 Celle“) und reine Abteilungsnamen ohne Hausnummer (z. B. „Eingliederungshilfe“).
// Geprüft über alle 2 × Anschriften des Abrufs vom 1.12.2026 (node tools/build-behoerden-pvog.js --bericht zählt die Fälle).
function hinweisZeile(z) {
  const a = String(z).trim();
  return /\bbitte\b|schriftverkehr|\bangeben\b|\bhinweis\b|!/i.test(a) || /^postfach\.?$/i.test(a) || /^n\.? ?n\.?$/i.test(a) || (!/^postfach\b/i.test(a) && /\b\d{5} [A-ZÄÖÜ]/.test(a)) ||
    (!/\d/.test(a) && LEISTUNGSWORT.test(a));
}
// Hinweiszusätze in Klammern ohne Bedeutung für den Brief („(für Navigationsgeräte: Rathausstraße)“, „(Zugang barrierefrei)“) und das Präfix „Postanschrift:“
const ohneZusatz = (a) => a.replace(/\s*\((?:für navi|navi|zugang|eingang|zufahrt)[^)]*\)/gi, '').replace(/^postanschrift:\s*/i, '').trim();
// Behörde vor dem Hinweissatz („Landratsamt Görlitz - Bei Schriftverkehr …“): kommt vor den Namen der Stelle, wenn dieser keine Behörde nennt
const hinweisBehoerde = (z) => { const m = Array.isArray(z) && hinweisZeile(z[0]) ? /^(.+?) - /.exec(String(z[0])) : null; return m && BEHOERDE.test(m[1]) ? m[1].trim() : ''; };
// Amtlich belegte Postanschriften für Stellen, deren Portalverbund-Postanschrift nur einen Hinweissatz enthält (Schlüssel: Behörde | PLZ Ort)
const POST_KORREKTUR = {
  // Landkreis Görlitz, Postanschrift „Landratsamt Görlitz, (Name des Amtes), PF 30 01 52, 02806 Görlitz“:
  // https://www.kreis-goerlitz.de/Administrative-District/General-remarks.htm (Abruf 02.12.2026); Impressum kreis-goerlitz.de (Prüfung 02.12.2026)
  'Landratsamt Görlitz|02806 Görlitz': ['Postfach 30 01 52', '02806 Görlitz']
};

// Bundesweite Zentralstellen (z. B. Zentrale der Bundesagentur für Arbeit, GKV-Spitzenverband) sind kein Empfänger für den Wohnort:
// Stellen, die in Gemeinden von 3 oder mehr Ländern genannt werden, gelten als Sammelstelle.
const oeLaender = {};
Object.entries(Z).forEach(([ars, z]) => Object.values(z).forEach((li) => li.forEach(([id]) => { (oeLaender[id] = oeLaender[id] || new Set()).add(ars.slice(0, 2)); })));
const zentral = new Set(Object.keys(oeLaender).filter((id) => oeLaender[id].size >= 3));

// Namen mit angehängter Zuständigkeitsliste, die die gesuchte Leistung nicht nennt (z. B. „Landeshauptstadt Erfurt, Stadtverwaltung -
// BAföG, BerRehaG“ als Stelle für Wohngeld), führen in die Irre (Prüfung 01.12.2026). Regel: Nennt der Teil nach dem ersten „ - “ bzw. „: “
// (ohne Behördenname davor: der ganze Name) als Liste mit Komma andere Leistungen, aber nicht die gesuchte, steht für diese Leistung nur der Behördenname davor;
// ohne Behördenname davor ist die Angabe unsicher (-1 → App nennt nur die Art der Stelle). Anschrift bleibt unverändert.
const BEHOERDE = /(stadt|kreis|landrat|amt|gemeinde|verwaltung|bezirk|verband|ministerium|senat|region|agentur|bank|jobcenter|zentrum|behörde|stelle|kasse|landes|städte|samtgemeinde|verbandsgemeinde)/i;
const LEISTUNGSWORT = /bafög|ausbildungsförderung|berrehag|wohngeld|lastenzuschuss|elterngeld|\buvg\b|unterhaltsvorschuss|grundsicherung|asyl|eingliederungshilfe|hilfe zur pflege|blind|schwerbehindert|bildung und teilhabe|bildung- u|\bbut\b|lebensunterhalt|\bhlu\b|sozialhilfe|sgb xii|wohnberechtigung|wohnungsbindung|wohnraumförderung|wohnungsbauförderung|bürgergeld|jobcenter|kriegsopfer|\busg\b/i;
const NENNT = {
  wohngeld: /wohngeld|lastenzuschuss|wohnen\b|wohnungswesen/i,
  gsa: /grundsicherung|sgb xii|sozialhilfe|soziale hilfen|existenzsicherung|lebensunterhalt/i,
  hlu: /lebensunterhalt|\bhlu\b|sozialhilfe|sgb xii|soziale hilfen|grundsicherung|existenzsicherung/i,
  uvg: /unterhaltsvorschuss|\buvg\b|unterhalt/i,
  but: /bildung und teilhabe|bildung- u|\bbut\b|teilhabe/i,
  wbs: /wohnberechtigung|wohnungsbindung|wohnraum|wohnungswesen|wohnungsbau|wohnen\b/i,
  ggeld: /jobcenter|bürgergeld|grundsicherungsgeld|sgb ii\b|sgb 2\b/i,
  elterngeld: /elterngeld/i,
  ausweis: /schwerbehindert|ausweis|versorgungsamt|sinnesbehindert/i,
  blindengeld: /blind/i,
  blh: /blind|sgb xii|sozialhilfe/i,
  hzp: /pflege|sgb xii|sozialhilfe/i,
  eingl: /eingliederung|teilhabe|behinder/i,
  asylblg: /asyl|flüchtling|migration|ausländer|integration/i
};
function nameFuer(name, leistung) {
  const m = /^(.*?)(?: - |: )(.*)$/.exec(name);
  const kopf = m && BEHOERDE.test(m[1]) ? m[1].trim() : '', rest = kopf ? m[2] : name;
  // nur Listen (mit Komma), keine einzelne Abteilungsbezeichnung wie „Wohngeldstelle“ (dort oft auch Bildung und Teilhabe)
  if (rest.indexOf(',') < 0 || !LEISTUNGSWORT.test(rest) || !NENNT[leistung] || NENNT[leistung].test(rest)) return name;
  return kopf || null;
}

// Stellen-Tabelle
const oIdx = {}, sigIdx = {}, o = [];
function stelleIdx(id, landCode, leistung) {
  const e0 = OE[id];
  if (!e0 || !e0.name) { grund('ohne Daten'); return -1; }
  const e = Object.assign({}, e0, { haus: anschriftKorrektur(e0.name, sauber(e0.haus)), post: anschriftKorrektur(e0.name, sauber(e0.post)) });
  if (zentral.has(id)) { grund('Sammelstelle ohne Ortsbezug'); return -1; }
  // Postanschrift nur ein Hinweissatz: amtlich belegte Korrektur, sonst Hausanschrift; die Behörde aus dem Hinweis kommt vor den Namen
  const vorne = hinweisBehoerde(e.post);
  if (Array.isArray(e.post) && e.post.length === 2 && hinweisZeile(e.post[0])) { grund('Hinweissatz statt Anschrift (ersetzt)'); e.post = POST_KORREKTUR[vorne + '|' + e.post[1]] || e.post; }
  const brief = anschriftOk(e.post) ? e.post : anschriftOk(e.haus) ? e.haus : null;
  if (!brief) { grund('Anschrift unvollständig'); return -1; }
  // Land prüfen: Hausanschrift bevorzugt (Postfach-PLZ fehlen in der Liste)
  const pl = plzLand((anschriftOk(e.haus) ? e.haus : brief)[1].slice(0, 5));
  if (pl.length && !pl.includes(LAND[landCode])) { grund('Stelle in anderem Land'); return -1; }
  if (/hotline|dienststellenfinder|servicecenter/i.test(e.name)) { grund('Sammelstelle ohne Ortsbezug'); return -1; }
  const nameL = nameFuer(e.name.replace(/\s+/g, ' ').trim(), leistung);
  if (nameL === null) { grund('Name nennt nur andere Leistungen'); return -2; }
  const key = id + '|' + nameL;
  if (oIdx[key] === undefined) {
    // gleiche Stelle unter mehreren Kennungen (gleicher Name, gleiche Anschrift): nur einmal speichern
    const haus = anschriftOk(e.haus) && e.haus.join('|') !== brief.join('|') ? e.haus : 0;
    // Name ohne Behörde und ohne Ort (z. B. „Sachgebiet Elterngeld“): Ort der Stelle in Klammern dazu, damit der Brief eindeutig ist
    let name = nameL;
    if (vorne && !BEHOERDE.test(name.replace(/\s*\([^)]*\)$/, ''))) name = vorne + ', ' + name.replace(/\s*\([^)]*\)$/, '');
    const ort = brief[1].slice(6);
    if (!BEHOERDE.test(name) && name.indexOf(ort) < 0) name += ' (' + ort + ')';
    const zeile = [name, brief, haus, linkKorrektur(e.web || '')];
    const sig = JSON.stringify(zeile);
    if (sigIdx[sig] !== undefined) { oIdx[key] = sigIdx[sig]; return oIdx[key]; }
    sigIdx[sig] = o.length;
    oIdx[key] = o.length;
    o.push(zeile);
  }
  return oIdx[key];
}
function waehle(liste, landCode, leistung) {
  if (!liste || !liste.length) { grund('keine Stelle im PVOG'); return -1; }
  if (liste.length === 1) return stelleIdx(liste[0][0], landCode, leistung);
  const zust = liste.filter(([id, r]) => (r === '01' || r === '02') && !zentral.has(id));
  if (zust.length !== 1) { grund('mehrere zuständige Stellen'); return -3; } // -3: vorläufig, wird unten zu -1 oder -2
  return stelleIdx(zust[0][0], landCode, leistung);
}

// Wert je Gemeinde und Leistung: Index der Stelle, -1 = keine sichere Angabe (App darf auf die bisherige Kreisangabe zurückfallen),
// -2 = keine sichere Angabe und KEIN Rückfall auf den Kreis (src/behoerden.js), weil der Portalverbund zeigt, dass der Kreis hier nicht
// sicher zuständig ist: mehrere Stellen vor Ort, Name nennt nur andere Leistungen, oder eine Stadt ohne Eintrag, während der Kreis für
// die übrigen Gemeinden eine Stelle hat (Große Kreisstädte, große selbständige Städte, Sonderstatus; Prüfung 01.12.2026: Wohngeld
// Tübingen und Lüneburg, Grundsicherung Stadt Göttingen zeigten sonst den Landkreis).
// AUSSCHLUSS: Angaben, die amtlich nicht geklärt sind (-1: App nennt die bisherige Kreisangabe, bei kreisfreien Städten die Stadt selbst).
const AUSSCHLUSS = {
  // Rostock Wohngeld: Portalverbund „Rigaer Str. 10“, Faltblatt der Stadt (07.02.2023, mieter.wiro.de) „Hans-Fallada-Str. 1“; über
  // rostock.de nicht klärbar (01.12.2026) → nur die Stadt (Impressum-Anschrift), keine Abteilungsanschrift.
  '130030000000': ['wohngeld'],
  // Kreis Herford, Wohnberechtigungsschein: Portalverbund (Abruf 12.12.2026) nennt für alle Gemeinden außer Bünde den „Stabsbereich
  // Sozialplanung und fachliche Steuerung“ des Kreises. Die WBS-Seite des Kreises (kreis-herford.de, Wohnort-Auswahl, Abruf 12.12.2026)
  // nennt den Kreis nur für Enger, Hiddenhausen, Kirchlengern, Rödinghausen, Spenge, Vlotho; Hansestadt Herford: Serviceportal der Stadt;
  // Löhne: Stadt Löhne – Sozialamt, Oeynhausener Straße 41 → für Herford und Löhne keine Kreisanschrift (Art der Stelle).
  '057580012012': ['wbs'],
  '057580024024': ['wbs'],
  // Siegburg, Unterhaltsvorschuss: Portalverbund (12.12.2026) nennt „Jugendamt“, Kaiser-Wilhelm-Platz 1 (Kreishaus, Jugendamt
  // Rhein-Sieg-Kreis). Siegburg hat ein eigenes Jugendamt (Kontaktliste Jugendämter 2025 des Rhein-Sieg-Kreises, rhein-sieg-kreis.de,
  // Abruf 12.12.2026: „Jugendamt Siegburg“, Am Turm 32) → keine Angabe (Art der Stelle).
  '053820060060': ['uvg'],
  // Herne, Blindenhilfe und Hilfe zur Pflege: Portalverbund (12.12.2026) nennt Shamrockring 1 bzw. Langekampstraße 36, die Seiten der
  // Stadt (Flyer 06/2024, Serviceportal herne.de) nennen Hauptstraße 241; herne.de am 12.12.2026 nicht erreichbar (503) → zwei amtliche
  // Angaben widersprechen sich, keine Abteilungsanschrift (kreisfreie Stadt: App nennt die Stadt).
  '059160000000': ['blh', 'hzp']
};
const wert = {}; // ARS -> {Leistung: Index}
Object.keys(GV.gemeinden).forEach((ars) => {
  const z = Z[ars] || {};
  const w = {};
  LEISTUNGEN.forEach((l) => { w[l] = (AUSSCHLUSS[ars] || []).includes(l) ? (grund('amtlich nicht geklärt'), -1) : waehle(z[l], ars.slice(0, 2), l); });
  wert[ars] = w;
});
const istStadt = (ars) => /,\s*[^,]*stadt\b/i.test(GV.gemeinden[ars][0]);

// Kreis: häufigster Wert, Abweichungen je Gemeinde
const k = {};
const kreisGem = {};
Object.keys(wert).forEach((ars) => { (kreisGem[ars.slice(0, 5)] = kreisGem[ars.slice(0, 5)] || []).push(ars); });
Object.entries(kreisGem).forEach(([kr, gems]) => {
  const d = {}, g = {};
  LEISTUNGEN.forEach((l) => {
    // mehrere Stellen vor Ort: in einer Stadt eines Landkreises kein Rückfall auf den Kreis (-2), sonst wie bisher (-1)
    gems.forEach((a) => { if (wert[a][l] === -3) wert[a][l] = gems.length > 1 && istStadt(a) ? -2 : -1; });
    const n = {};
    gems.forEach((a) => { n[wert[a][l]] = (n[wert[a][l]] || 0) + 1; });
    const top = Number(Object.keys(n).sort((x, y) => n[y] - n[x] || Number(y) - Number(x))[0]);
    if (top >= 0) gems.forEach((a) => { if (wert[a][l] === -1 && istStadt(a) && !(AUSSCHLUSS[a] || []).includes(l)) { wert[a][l] = -2; grund('Stadt ohne Eintrag, Kreis sonst zuständig'); } });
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
