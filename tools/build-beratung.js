// Erzeugt content/beratung-bayern.json: kostenlose Beratungsstellen in Bayern je Kreis (Kreisschlüssel), offline in der App.
// Nur amtliche bzw. amtlich geförderte Verzeichnisse (Quellen in content/quellen/QUELLEN.txt, Rohdateien in content/quellen/roh/):
//  - sb:   Schuldner- und Insolvenzberatung: „Übersicht über die Insolvenzberatungsstellen in Bayern“ des Bayerischen Staatsministeriums
//          für Familie, Arbeit und Soziales (Datenquelle der Seite: /_xml/insolvenzberatung.json). Jede Stelle nennt dort den Kreis, für den
//          sie da ist (Landkreise und kreisfreie Städte stellen die Insolvenzberatung sicher, Art. 113 Abs. 1 AGSG). Zuordnung über diesen Namen.
//  - pst:  Pflegestützpunkte: Tabelle „Pflegestützpunkte in Bayern“ des Bayerischen Staatsministeriums für Gesundheit, Pflege und Prävention.
//          Nennt der Name einen Kreis („Landkreis X“, „Stadt X“, „Stadt und Landkreis X“), gilt dieser; sonst der Kreis der Anschrift.
//  - eutb: Ergänzende unabhängige Teilhabeberatung (EUTB®, § 32 SGB IX, vom Bund gefördert): Karte der Fachstelle Teilhabeberatung
//          (teilhabeberatung.de; gespeichert nur der Name der Seite, die App ergänzt https://www.teilhabeberatung.de/beratung/). Zuordnung über die Anschrift (jede EUTB darf jeder wählen, es gibt keine örtliche Zuständigkeit).
// Prüfungen (Abbruch bei Fehlern): jede Stelle genau einem bayerischen Kreis zugeordnet; höchstens 5 Kreise ohne „kostenfrei“ geführte
// Insolvenzberatungsstelle (Pflicht der Kreise, Art. 113 AGSG; nur „kostenfrei“ markierte Stellen werden übernommen); Anzahl je Verzeichnis im erwarteten Bereich (Schutz gegen geänderte Seiten).
// Aufruf: node tools/build-beratung.js   (Rohdateien vorher neu laden: siehe QUELLEN.txt, Zeilen „Beratungsstellen“)
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const RAW = path.join(ROOT, 'content', 'quellen', 'roh');
const OUT = path.join(ROOT, 'content', 'beratung-bayern.json');
const plz = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'plz-data.json'), 'utf8'));
const abruf = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'quellen', 'abruf.json'), 'utf8'));
const abrufVon = (datei) => { const a = abruf.find((x) => x.datei === datei && x.ok); if (!a) throw new Error('Kein Abruf in abruf.json: ' + datei); return a; };
const datumDe = (iso) => { const [y, m, d] = iso.slice(0, 10).split('-'); return `${+d}.${+m}.${y}`; };

const decode = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(n))
  .replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16)));
const text = (s) => decode(String(s || '').replace(/<[^>]+>/g, ' ')).replace(/[\s ]+/g, ' ').trim();

// ---------- Kreise in Bayern (Kreisschlüssel 09…) ----------
const KREISE = plz.kreise.map((k, i) => Object.assign({ i }, k)).filter((k) => k.ags && k.ags.startsWith('09'));
if (KREISE.length !== 96) throw new Error('Erwartet 96 bayerische Kreise in plz-data.json, gefunden ' + KREISE.length);
// Vergleichsform eines Kreisnamens: Art (stadt/lk) und Wörter ohne Zusätze
const norm = (s) => String(s).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, ' ').trim();
const ZUSATZ = /\b(a d|a|d|an der|in der|i d|i|im|am|f|opf|oberpfalz|fichtelgebirge|bodensee|inn|ilm|donau|lech|saale)\b/g;
const kern = (s) => norm(s).replace(/^(landkreis|lkr|landeshauptstadt|kreisfreie stadt|stadt)\s+/, '').replace(ZUSATZ, ' ').replace(/\s+/g, ' ').trim();
const art = (s) => (/^\s*(landkreis|lkr)\b/i.test(s) ? 'lk' : /^\s*(stadt|landeshauptstadt)\b/i.test(s) ? 'stadt' : '');
const kArt = (k) => (/^Landkreis /.test(k.n) ? 'lk' : 'stadt');
function kreisAusName(name) {
  const a = art(name), w = kern(name);
  const treffer = KREISE.filter((k) => (!a || kArt(k) === a) && kern(k.n) === w);
  return treffer.length === 1 ? treffer[0] : null;
}
// Kreis einer Anschrift (PLZ und Ort); mehrere Kreise unter einer PLZ: Ortsname muss passen
function kreisAusAnschrift(p, ort) {
  const e = (plz.plz[p] || []).filter((x) => x[1] >= 0 && plz.kreise[x[1]].ags && plz.kreise[x[1]].ags.startsWith('09'));
  const ks = [...new Set(e.map((x) => x[1]))];
  if (ks.length === 1) return KREISE.find((k) => k.i === ks[0]);
  const o = norm(ort).split(' ')[0];
  const passt = [...new Set(e.filter((x) => norm(x[0]).split(' ')[0] === o).map((x) => x[1]))];
  return passt.length === 1 ? KREISE.find((k) => k.i === passt[0]) : null;
}

const stellen = [], jeKreis = {};
const fehler = [];
function dazu(artKurz, s, kreise) {
  const i = stellen.push([artKurz, s.name, s.zusatz || '', s.strasse, s.ort, s.tel || '', s.web || '']) - 1;
  for (const k of kreise) (jeKreis[k.ags] = jeKreis[k.ags] || []).push(i);
}

// ---------- Schuldner- und Insolvenzberatung (StMAS) ----------
const SB_DATEI = 'stmas-insolvenzberatung.json';
// Tippfehler in der Webadresse der Ministeriumsliste (Punkt statt Bindestrich bzw. umgekehrt; Link-Prüfung 03.12.2026: Domain
// existiert nicht). Richtige Adresse jeweils im Browser aufgerufen am 03.12.2026: Seite der genannten Stelle.
// veraltete Links (geprüft, mit Grund): tools/link-korrekturen.json
const { korrigiere: linkKorrektur } = require('./link-korrekturen.js');
const SB_WEB_TIPPFEHLER = {
  'https://www-caritas-bamberg-forchheim.de': 'https://www.caritas-bamberg-forchheim.de',
  'https://www.caritas-wm-sog-de': 'https://www.caritas-wm-sog.de',
  'https://www-schuldner-insolvenzberatung-caritas-muenchen-suedost.de': 'https://www.schuldner-insolvenzberatung-caritas-muenchen-suedost.de',
};
let sbOhne = 0;
const sb = JSON.parse(fs.readFileSync(path.join(RAW, SB_DATEI), 'utf8')).data;
if (!(sb.length >= 120 && sb.length <= 260)) throw new Error('Insolvenzberatung: unerwartete Anzahl ' + sb.length);
for (const x of sb) {
  const n = String(x.name).trim();
  // „Stadt und Landkreis Regensburg“: beide Kreise
  const teile = /^Stadt und Landkreis (.+)$/.exec(n) ? ['Stadt ' + RegExp.$1, 'Landkreis ' + RegExp.$1] : [n];
  const ks = teile.map(kreisAusName);
  if (ks.some((k) => !k)) { fehler.push('Insolvenzberatung: Kreis nicht erkannt: „' + n + '“'); continue; }
  // Nur Stellen, die das Ministerium als „kostenfrei“ führt (SoLo nennt nur kostenlose Beratung); ohne Angabe: nicht aufnehmen
  if (!/^kostenfrei$/i.test(String(x.shortDescription || '').trim())) { sbOhne++; continue; }
  const a = x.address || {}, c = x.generalContact || {};
  const web = String(c.web || '').trim();
  dazu('sb', { name: String(x.nameAdditional || '').trim(), strasse: String(a.street || '').trim(), ort: `${String(a.zipcode || '').trim()} ${String(a.city || '').trim()}`, tel: String(c.telephone || '').trim(), web: linkKorrektur(SB_WEB_TIPPFEHLER[web] || web) }, ks);
}
const ohneSb = KREISE.filter((k) => !(jeKreis[k.ags] || []).some((i) => stellen[i][0] === 'sb'));
// Kreise ohne „kostenfrei“ geführte Stelle: die App zeigt dort den Link zur Übersicht des Ministeriums (höchstens 5, sonst Seite geändert?)
if (ohneSb.length > 5) fehler.push('Zu viele Kreise ohne kostenfreie Insolvenzberatungsstelle: ' + ohneSb.map((k) => k.n).join(', '));

// ---------- Pflegestützpunkte (StMGP) ----------
const PST_DATEI = 'stmgp-pflegestuetzpunkte.html';
{
  const html = fs.readFileSync(path.join(RAW, PST_DATEI), 'utf8');
  const tab = html.slice(html.indexOf('<table'), html.indexOf('</table>'));
  const zeilen = [...tab.matchAll(/<tr[\s\S]*?<\/tr>/g)].map((m) => [...m[0].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => c[1])).filter((z) => z.length >= 8);
  if (!(zeilen.length >= 50 && zeilen.length <= 120)) throw new Error('Pflegestützpunkte: unerwartete Anzahl ' + zeilen.length);
  for (const z of zeilen) {
    const name = text(z[0]), zusatz = text(z[2]), strasse = text(z[3]), p = text(z[4]), ort = text(z[5]);
    const tel = text(z[7]).replace(/\s(?=0\d)/g, ', ');
    let ks = null;
    const m = /(Stadt und Landkreis|Landkreis|Stadt) (.+)$/.exec(name.replace(/^Pflegestützpunkt (für |im )?/, ''));
    if (m) ks = m[1] === 'Stadt und Landkreis' ? [kreisAusName('Stadt ' + m[2]), kreisAusName('Landkreis ' + m[2])] : [kreisAusName(m[1] + ' ' + m[2])];
    else ks = [kreisAusAnschrift(p, ort)];
    if (!/^\d{5}$/.test(p) || ks.some((k) => !k)) { fehler.push('Pflegestützpunkt: Kreis nicht erkannt: „' + name + '“, ' + p + ' ' + ort); continue; }
    dazu('pst', { name, zusatz, strasse, ort: p + ' ' + ort, tel }, ks);
  }
}

// ---------- EUTB (Fachstelle Teilhabeberatung) ----------
const EUTB_DATEI = 'eutb-beratungsangebote.html';
{
  const html = fs.readFileSync(path.join(RAW, EUTB_DATEI), 'utf8');
  const m = /<script type="application\/json" data-drupal-selector="drupal-settings-json">([\s\S]*?)<\/script>/.exec(html);
  if (!m) throw new Error('EUTB: Kartendaten nicht gefunden');
  const lf = JSON.parse(m[1]).leaflet, feats = lf[Object.keys(lf)[0]].features;
  if (!(feats.length >= 600 && feats.length <= 1200)) throw new Error('EUTB: unerwartete Anzahl ' + feats.length);
  let n = 0;
  for (const f of feats) {
    const sp = [...String(f.popup && f.popup.value || '').matchAll(/<span>([\s\S]*?)<\/span>/g)].map((s) => s[1]);
    if (sp.length !== 3) continue;
    const href = (/href="([^"]+)"/.exec(sp[0]) || [])[1] || '';
    const name = text(sp[0]), strasse = text(sp[1]), po = text(sp[2]);
    const pm = /^(\d{5})\s+(.+)$/.exec(po);
    if (!pm) continue;
    const e = plz.plz[pm[1]];
    if (!e || plz.bl[e[0][4]] !== 'BY') continue;
    const k = kreisAusAnschrift(pm[1], pm[2]);
    if (!k) { fehler.push('EUTB: Kreis nicht erkannt: „' + name + '“, ' + po); continue; }
    if (!/^\/beratung\/[a-z0-9-]+$/.test(href)) { fehler.push('EUTB: Verweis unerwartet: ' + href); continue; }
    dazu('eutb', { name, strasse, ort: pm[1] + ' ' + pm[2], web: href.slice('/beratung/'.length) }, [k]);
    n++;
  }
  if (!(n >= 100 && n <= 250)) throw new Error('EUTB Bayern: unerwartete Anzahl ' + n);
}

if (fehler.length) { console.error('FEHLER:\n- ' + fehler.join('\n- ')); process.exit(1); }

const q = (datei, titel, url) => ({ titel, url, stand: datumDe(abrufVon(datei).abgerufen) });
const out = {
  quellen: {
    sb: q(SB_DATEI, 'Bayerisches Staatsministerium für Familie, Arbeit und Soziales: Übersicht über die Insolvenzberatungsstellen in Bayern', 'https://www.stmas.bayern.de/themen/soziale-hilfen/insolvenzberatung/'),
    pst: q(PST_DATEI, 'Bayerisches Staatsministerium für Gesundheit, Pflege und Prävention: Pflegestützpunkte in Bayern', 'https://www.stmgp.bayern.de/pflege/pflege-zu-hause/pflegestuetzpunkte/'),
    eutb: q(EUTB_DATEI, 'Fachstelle Teilhabeberatung: Beratungsangebote der EUTB', 'https://www.teilhabeberatung.de/beratung/beratungsangebote-der-eutb')
  },
  s: stellen,
  k: Object.fromEntries(Object.keys(jeKreis).sort().map((a) => [a, jeKreis[a]]))
};
fs.writeFileSync(OUT, JSON.stringify(out) + '\n');
const zahl = (a) => stellen.filter((s) => s[0] === a).length;
console.log(`Insolvenzberatung ohne Angabe „kostenfrei“ (nicht aufgenommen): ${sbOhne}; Kreise ohne kostenfreie Stelle: ${ohneSb.map((k) => k.n).join(', ') || 'keine'}`);
console.log(`content/beratung-bayern.json: ${stellen.length} Stellen (Schuldnerberatung ${zahl('sb')}, Pflegestützpunkte ${zahl('pst')}, EUTB ${zahl('eutb')}), ${Object.keys(jeKreis).length} Kreise, ${(Buffer.byteLength(JSON.stringify(out)) / 1024).toFixed(1)} KB`);
