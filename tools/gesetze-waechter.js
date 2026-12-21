#!/usr/bin/env node
// Gesetzes-Wächter: erkennt, ob sich eine Rechtsvorschrift geändert hat, auf die SoLo sich stützt.
//
//   node tools/gesetze-waechter.js --liste              zitierte Vorschriften sammeln -> docs/gesetze-liste.json (offline)
//   node tools/gesetze-waechter.js --pruefen [--bericht <datei.md>]
//        Normtexte abrufen und mit docs/gesetze-stand.json vergleichen. Schreibt einen Bericht (Markdown);
//        die erste Zeile von <datei.md>.status ist „befund“ oder „ok“. Ändert docs/gesetze-stand.json NICHT.
//   node tools/gesetze-waechter.js --stand [--nur "SGB II § 22,WoGG § 19"]
//        Normtexte abrufen und als neuen Vergleichsstand in docs/gesetze-stand.json schreiben
//        (nach dem Abarbeiten eines Befunds; mit --nur nur die genannten Normen erneuern).
//
// Quellen (amtlich):
//   Bundesrecht, Weg 1: Rechtsinformationsportal des Bundes (BMJV/DigitalService, Testphase,
//     https://testphase.rechtsinformationen.bund.de, API /v1/legislation). Je Gesetz die heute geltende Fassung
//     (mostRelevantOn=<heute>) als ZIP (LegalDocML: regelungstext-1.xml mit allen Paragrafen, anlage-regelungstext-N.xml)
//     und der Vermerk „zuletzt geändert durch …“ (standangabe). Nur für die Gesetze in der Tabelle RIS (das Portal enthält
//     in der Testphase noch nicht alle Gesetze, z. B. fehlen BGB, ZPO, EStG, SGB I, III, V, VI, VIII, IX, X, XI).
//     Grund für diesen Weg: gesetze-im-internet.de ist von GitHub-Runnern aus nicht erreichbar (Verbindungs-Zeitüberschreitung,
//     Läufe vom 03.12.2026); das Portal und gesetze-bayern.de sind erreichbar.
//   Bundesrecht, Weg 2: gesetze-im-internet.de (BMJV/juris). Je Gesetz EIN Abruf der amtlichen XML-Fassung
//     (https://www.gesetze-im-internet.de/<kürzel>/xml.zip, darin alle Einzelnormen und der Vermerk
//     „Stand: Zuletzt geändert durch …“). Das ist höflicher als hunderte Einzelseiten und enthält den
//     Änderungsvermerk, den die Einzelnorm-Seite (…/__22.html) nicht zeigt. Die Einzelnorm-Seite wird
//     im Bericht verlinkt. Fehlt eine Norm in der XML-Fassung, wird ersatzweise die Einzelnorm-Seite gelesen.
//   Landesrecht Bayern: gesetze-bayern.de, je Norm die Seite /Content/Document/<Gesetz>-<Nr>
//     (Normtext und „Text gilt ab: …“).
//   Andere Länder (z. B. GHBG NRW, LPflGG Berlin) und EU-Recht (DSGVO) werden nicht geprüft.
//
// Höflich: nacheinander, Pause zwischen Abrufen, ehrliche Kennung (User-Agent), bis zu 3 Wiederholungen bei Netzfehlern.
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const WURZEL = path.join(__dirname, '..');
const LISTE = path.join(WURZEL, 'docs/gesetze-liste.json');
const STAND = path.join(WURZEL, 'docs/gesetze-stand.json');
const QUELLEN = ['src', 'erweiterungen', 'docs/QUELLEN.md', 'docs/PRUEFLISTE.md', 'docs/rechtsmatrix', 'docs/WERTE-2027.md'];
const ENDUNGEN = /\.(js|json|html|md|txt|csv)$/;
const KENNUNG = 'SoLo-Gesetzes-Waechter/1.0 (SoLo Sozialleistungslotse; woechentliche Pruefung zitierter Normen; GitHub Actions)';
const PAUSE_MS = Number(process.env.GW_PAUSE_MS || 1500);
const GII = 'https://www.gesetze-im-internet.de';
const BY = 'https://www.gesetze-bayern.de/Content/Document';
const RIS_API = 'https://testphase.rechtsinformationen.bund.de';
// GW_OHNE_GII=1: gesetze-im-internet.de nicht abrufen (im Workflow: von GitHub aus gesperrt). Diese Normen gelten als
// „nicht geprüft“ (kein Befund, kein Fehler); ihr gespeicherter Stand bleibt erhalten. Lokal ohne die Variable prüfen.
const OHNE_GII = process.env.GW_OHNE_GII === '1';
const OHNE_GII_GRUND = 'nicht geprüft: gesetze-im-internet.de ist von GitHub aus nicht erreichbar (lokal prüfen)';

// Gesetzesabkürzung -> Fundort. gii: Kürzel auf gesetze-im-internet.de; by: Dokument-Kennung auf gesetze-bayern.de.
// Kürzel, soweit möglich, aus Links im Repo übernommen; die übrigen nach dem Muster der Seite. Ein falsches Kürzel
// führt nicht zu Fehlalarmen, sondern erscheint im Bericht unter „nicht abrufbar“.
const GESETZE = {
  'SGB I': { gii: 'sgb_1' }, 'SGB II': { gii: 'sgb_2' }, 'SGB III': { gii: 'sgb_3' }, 'SGB IV': { gii: 'sgb_4' },
  'SGB V': { gii: 'sgb_5' }, 'SGB VI': { gii: 'sgb_6' }, 'SGB VII': { gii: 'sgb_7' }, 'SGB VIII': { gii: 'sgb_8' },
  'SGB IX': { gii: 'sgb_9_2018' }, 'SGB X': { gii: 'sgb_10' }, 'SGB XI': { gii: 'sgb_11' }, 'SGB XII': { gii: 'sgb_12' },
  'SGB XIV': { gii: 'sgb_14' },
  ZPO: { gii: 'zpo' }, WoGG: { gii: 'wogg' }, WoGV: { gii: 'wogv' }, EStG: { gii: 'estg' }, EStDV: { gii: 'estdv_1955' },
  BKGG: { gii: 'bkgg_1996' }, BGB: { gii: 'bgb' }, EGBGB: { gii: 'bgbeg' }, UVG: { gii: 'uhvorschg' }, UhVorschG: { gii: 'uhvorschg', name: 'UVG' },
  SGG: { gii: 'sgg' }, VwGO: { gii: 'vwgo' }, VwVfG: { gii: 'vwvfg' }, VwZG: { gii: 'vwzg_2005' }, 'BAföG': { gii: 'baf_g' },
  EnWG: { gii: 'enwg_2005' }, BEEG: { gii: 'beeg' }, AO: { gii: 'ao_1977' }, AsylbLG: { gii: 'asylblg' }, RDG: { gii: 'rdg' },
  WoFG: { gii: 'wofg' }, TKG: { gii: 'tkg_2021' }, BMG: { gii: 'bmg' }, StGB: { gii: 'stgb' }, StPO: { gii: 'stpo' },
  EGStGB: { gii: 'stgbeg' }, OWiG: { gii: 'owig_1968' }, VVG: { gii: 'vvg_2008' }, StromGVV: { gii: 'stromgvv' },
  GasGVV: { gii: 'gasgvv' }, FZV: { gii: 'fzv_2023' }, ZKG: { gii: 'zkg' }, 'Zahlungskontengesetz': { gii: 'zkg', name: 'ZKG' },
  BetrKV: { gii: 'betrkv' }, HeizkostenV: { gii: 'heizkostenv' }, PflegeZG: { gii: 'pflegezg' }, FPfZG: { gii: 'fpfzg' },
  MuSchG: { gii: 'muschg_2018' }, InsO: { gii: 'inso' }, 'FreizügG/EU': { gii: 'freiz_gg_eu_2004' }, 'FreizügG': { gii: 'freiz_gg_eu_2004', name: 'FreizügG/EU' },
  AufenthG: { gii: 'aufenthg_2004' }, RBEG: { gii: 'rbeg_2021' }, KraftStG: { gii: 'kraftstg' }, BRAO: { gii: 'brao' },
  DDG: { gii: 'ddg' }, UStG: { gii: 'ustg_1980' }, UrhG: { gii: 'urhg' }, GewO: { gii: 'gewo' }, GG: { gii: 'gg' },
  MiLoG: { gii: 'milog' }, FamFG: { gii: 'famfg' }, HGB: { gii: 'hgb' },
  // Bürgergeld-Verordnung, seit 2026 Grundsicherungsgeld-Verordnung (gleiche Seite algiiv_2008, Link im Repo)
  'Bürgergeld-V': { gii: 'algiiv_2008', name: 'GrusiGV' }, 'Alg II-V': { gii: 'algiiv_2008', name: 'GrusiGV' },
  GrusiGV: { gii: 'algiiv_2008' }, 'Grundsicherungsgeld-Verordnung': { gii: 'algiiv_2008', name: 'GrusiGV' },
  // Landesrecht Bayern
  BayBlindG: { by: 'BayBlindG' }, BayWoFG: { by: 'BayWoFG' }, BayWoBindG: { by: 'BayWoBindG' }, BayLPflGG: { by: 'BayLPflGG' },
  BayKiBiG: { by: 'BayKiBiG' }, BayFamGG: { by: 'BayFamGG' }, BayVwVfG: { by: 'BayVwVfG' }, BayDVWoR: { by: 'BayDVWoR' },
  RBeitrStV: { by: 'RBeitrStV' }, RBStV: { by: 'RBeitrStV', name: 'RBeitrStV' },
  // Nur mit „Art.“ zitiert eindeutig bayerisch (andere Länder zählen in Paragrafen)
  AGVwGO: { by: 'BayAGVwGO', nurArt: true }, AGSG: { by: 'BayAGSG', nurArt: true }
};
// Gesetze, die das Rechtsinformationsportal schon enthält: Kürzel gesetze-im-internet.de -> Abkürzung im Portal
// (Parameter abbreviation). Geprüft am 03.12.2026 mit /v1/legislation?abbreviation=…&mostRelevantOn=2026-12-03 (je genau
// ein Treffer, „InForce“). Nicht im Portal (03.12.2026): sgb_1, sgb_3–6, sgb_8–11, sgb_14, zpo, estg, estdv_1955, bgb, bgbeg,
// baf_g, enwg_2005, ao_1977, asylblg, tkg_2021, bmg, stgb, stpo, stgbeg, owig_1968, vvg_2008, fzv_2023, zkg, inso, kraftstg,
// brao, urhg, gewo, gg, hgb. Fehlt ein Gesetz später im Portal, wird ersatzweise gesetze-im-internet.de gelesen.
const RIS = {
  sgb_2: 'SGB 2', sgb_7: 'SGB 7', sgb_12: 'SGB 12', wogg: 'WoGG', wogv: 'WoGV', bkgg_1996: 'BKGG', uhvorschg: 'UhVorschG',
  sgg: 'SGG', vwgo: 'VwGO', vwvfg: 'VwVfG', vwzg_2005: 'VwZG', beeg: 'BEEG', rdg: 'RDG', wofg: 'WoFG', stromgvv: 'StromGVV',
  gasgvv: 'GasGVV', betrkv: 'BetrKV', heizkostenv: 'HeizkostenV', pflegezg: 'PflegeZG', fpfzg: 'FPfZG', muschg_2018: 'MuSchG',
  freiz_gg_eu_2004: 'FreizügG/EU', aufenthg_2004: 'AufenthG', rbeg_2021: 'RBEG', ddg: 'DDG', ustg_1980: 'UStG', milog: 'MiLoG',
  famfg: 'FamFG', algiiv_2008: 'GrusiGV'
};
const ALIASE = Object.keys(GESETZE).sort((a, b) => b.length - a.length);
const NACH_GII = {}; const NACH_BY = {};
for (const k of ALIASE) {
  const g = GESETZE[k]; const name = g.name || k;
  if (g.gii && !NACH_GII[g.gii]) NACH_GII[g.gii] = name;
  if (g.by && !NACH_BY[g.by]) NACH_BY[g.by] = name;
}
// Zusätze nach einer Abkürzung, die auf ein anderes Land zeigen (dann nicht prüfen)
const ANDERES_LAND = /^\s*(NRW|NW|Berlin|BW|RP|Bln|Hessen|Sachsen|Thür|Bbg|MV|SH|Nds|Saarland|Hamburg|Bremen)\b/;

function zeileVorbereiten(z) {
  return z.replace(/&nbsp;|\\u00a0|\\u202f|\\u2009|[   ]/g, ' ').replace(/&sect;|&#167;|\\u00a7/g, '§');
}

function urlFuer(g, norm) {
  const nr = norm.replace(/^(§|Art\.|Anlage)\s*/, '');
  if (g.gii) return /^Anlage/.test(norm) ? `${GII}/${g.gii}/anlage_${nr}.html` : /^Art/.test(norm) ? `${GII}/${g.gii}/art_${nr}.html` : `${GII}/${g.gii}/__${nr}.html`;
  return `${BY}/${g.by}-${nr}`;
}

// Findet zitierte Vorschriften in einer Zeile. Liefert [{gesetz, norm, quelle:{gii|by}}].
function sammeln(zeile) {
  const z = zeileVorbereiten(zeile);
  const treffer = [];
  const re = /(§§?|Art\.|Anlage)\s*(\d+[a-z]?)\b/g;
  let m;
  while ((m = re.exec(z))) {
    const art = m[1] === 'Art.' ? 'Art.' : m[1] === 'Anlage' ? 'Anlage' : '§';
    const nummern = [m[2]];
    let pos = re.lastIndex; let nachQual = false;
    // Weiterlesen: Absätze/Sätze/Nummern (gehören zur Norm) und weitere Paragrafen in Aufzählungen
    for (let schritte = 0; schritte < 30; schritte++) {
      const rest = z.slice(pos);
      let t;
      if ((t = /^\s*(?:Abs\.|Absatz|Absätze|Sätze|Satz|S\.|Nrn?\.|Nummer|Buchst\.|Buchstabe|Halbsatz|Hs\.|Alt\.|Var\.|Unterabs\.)\s*\d*[a-z]?\b\)?/.exec(rest))) { nachQual = true; }
      else if ((t = /^\s*(?:,|und|oder|bis|sowie|u\.|\/)\s*(?:(§§?|Art\.)\s*)?(\d+[a-z]?)\b(?!\s*(?:€|Euro|%|Prozent|Monat|Jahr|Tag|Woche))/.exec(rest))) {
        if (t[1]) { nummern.push(t[2]); nachQual = false; }
        else if (!nachQual) nummern.push(t[2]);
      } else if ((t = /^\s*[a-z]\)/.exec(rest)) && nachQual) { /* Buchstabe a) */ }
      else break;
      pos += t[0].length;
    }
    const rest = z.slice(pos).replace(/^\s*(?:(?:zum|zur|zu|des|der|im)\s+)?/, '');
    const vorspann = z.length - pos - rest.length;
    const alias = ALIASE.find(a => rest.startsWith(a) && !/^[A-Za-zÄÖÜäöüß-]/.test(rest.slice(a.length)));
    if (!alias) continue;
    const g = GESETZE[alias];
    if (g.nurArt && art !== 'Art.') continue;
    if (ANDERES_LAND.test(rest.slice(alias.length))) continue;
    re.lastIndex = pos + vorspann + alias.length;
    const name = g.name || alias;
    for (const nr of nummern) {
      const norm = art === 'Anlage' ? `Anlage ${nr}` : `${art} ${nr}`;
      treffer.push({ gesetz: name, norm, url: urlFuer(g, norm) });
    }
  }
  // Ausdrückliche Links auf amtliche Normseiten
  const gl = /gesetze-im-internet\.de\/([a-z0-9_]+)\/(?:__(\d+[a-z]?)|anlage_(\d+))\.html/g;
  while ((m = gl.exec(z))) {
    const norm = m[2] ? `§ ${m[2]}` : `Anlage ${m[3]}`;
    treffer.push({ gesetz: NACH_GII[m[1]] || m[1], norm, url: urlFuer({ gii: m[1] }, norm), ausLink: true });
  }
  const bl = /gesetze-bayern\.de\/Content\/Document\/([A-Za-z][A-Za-z_]+)-(\d+[a-z]?)\b/g;
  while ((m = bl.exec(z))) {
    if (/^Y$/.test(m[1])) continue; // Y-300-…: Gerichtsentscheidungen, keine Norm
    const norm = `Art. ${m[2]}`;
    treffer.push({ gesetz: NACH_BY[m[1]] || m[1], norm, url: `${BY}/${m[1]}-${m[2]}`, ausLink: true });
  }
  return treffer;
}

function dateienSammeln() {
  const aus = [];
  const geh = p => {
    const st = fs.statSync(p);
    if (st.isDirectory()) { for (const f of fs.readdirSync(p).sort()) geh(path.join(p, f)); } else if (ENDUNGEN.test(p)) aus.push(p);
  };
  for (const q of QUELLEN) { const p = path.join(WURZEL, q); if (fs.existsSync(p)) geh(p); }
  return aus;
}

function listeErzeugen() {
  // Je amtlicher Seite (URL) ein Eintrag; „§ 4 RBeitrStV“ im Text und der Link …/RBeitrStV-4 sind dieselbe Norm.
  // Bezeichnung: wie im Text zitiert (häufigste Form), sonst aus dem Link.
  const nachUrl = {};
  for (const datei of dateienSammeln()) {
    const rel = path.relative(WURZEL, datei).split(path.sep).join('/');
    const zeilen = fs.readFileSync(datei, 'utf8').split('\n');
    zeilen.forEach((zeile, i) => {
      for (const t of sammeln(zeile)) {
        const n = nachUrl[t.url] || (nachUrl[t.url] = { gesetz: t.gesetz, url: t.url, namen: {}, fundstellen: {} });
        const name = `${t.gesetz}\u0000${t.norm}`;
        n.namen[name] = (n.namen[name] || 0) + (t.ausLink ? 0.001 : 1);
        const f = n.fundstellen[rel] || (n.fundstellen[rel] = []);
        if (!f.includes(i + 1)) f.push(i + 1);
      }
    });
  }
  const normen = {};
  for (const n of Object.values(nachUrl)) {
    const [gesetz, norm] = Object.entries(n.namen).sort((a, b) => b[1] - a[1])[0][0].split('\u0000');
    normen[`${gesetz} ${norm}`] = { gesetz, norm, url: n.url, fundstellen: n.fundstellen };
  }
  const sortiert = {};
  for (const k of Object.keys(normen).sort((a, b) => a.localeCompare(b, 'de', { numeric: true }))) sortiert[k] = normen[k];
  return sortiert;
}

// ---------- Normtexte ----------
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', sect: '§', ndash: '–', mdash: '—', bdquo: '„', ldquo: '“', rdquo: '”', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', euro: '€', shy: '' };
function entitaeten(s) {
  return s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (a, n) => (n in ENT ? ENT[n] : a));
}
// Text normalisieren: Tags entfernen (Absätze als Zeilenumbruch), Entitäten auflösen, Leerraum vereinheitlichen
function normalisieren(html) {
  const t = entitaeten(html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/?(p|div|dt|dd|dl|li|br|tr|h\d|P|DL|DT|DD|LA|BR|Title|row|entry)\b[^>]*>/gi, '\n')
    .replace(/<\/?akn:(p|num|heading|br|tr|item|subheading|docTitle)\b[^>]*>/g, '\n')
    .replace(/<[^>]+>/g, ' '))
    .replace(/[   ­\t\r]/g, ' ');
  return t.split('\n').map(z => z.replace(/ +/g, ' ').trim()).filter(Boolean).join('\n');
}
const hash = s => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);

// Minimaler ZIP-Leser (zentrales Verzeichnis, Verfahren 0 und 8)
function zipLesen(buf) {
  let e = buf.length - 22;
  while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('kein ZIP');
  const anzahl = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16);
  const dateien = {};
  for (let i = 0; i < anzahl; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('ZIP beschädigt');
    const verfahren = buf.readUInt16LE(p + 10), groesse = buf.readUInt32LE(p + 20);
    const nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), kl = buf.readUInt16LE(p + 32), lokal = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nl);
    const start = lokal + 30 + buf.readUInt16LE(lokal + 26) + buf.readUInt16LE(lokal + 28);
    const roh = buf.subarray(start, start + groesse);
    dateien[name] = verfahren === 8 ? zlib.inflateRawSync(roh) : verfahren === 0 ? roh : null;
    p += 46 + nl + xl + kl;
  }
  return dateien;
}

// Normbezeichnung vereinheitlichen: „§ 22“, „§ 6a“, „Anlage 1“, „Art. 12“
function normSchluessel(s) {
  const t = entitaeten(s).replace(/[ \s]+/g, ' ').trim();
  let m;
  if ((m = /^§+\s*(\d+[a-z]?)\b/.exec(t))) return `§ ${m[1]}`;
  if ((m = /^Art\.?\s*(\d+[a-z]?)\b/.exec(t))) return `Art. ${m[1]}`;
  if ((m = /^Anlage\s*(\d+)\b/i.exec(t))) return `Anlage ${m[1]}`;
  return null;
}

// Amtliche XML-Fassung (gii-norm.dtd): je <norm> Metadaten (enbez, titel, standangabe) und Textdaten
function xmlAuswerten(xml) {
  const stand = []; const normen = {};
  for (const nm of xml.match(/<norm\b[\s\S]*?<\/norm>/g) || []) {
    for (const s of nm.match(/<standangabe\b[\s\S]*?<\/standangabe>/g) || []) {
      const typ = (/<standtyp>([\s\S]*?)<\/standtyp>/.exec(s) || [])[1];
      const k = (/<standkommentar>([\s\S]*?)<\/standkommentar>/.exec(s) || [])[1];
      if (k) stand.push(`${normalisieren(typ || '')}: ${normalisieren(k).replace(/\n/g, ' ')}`);
    }
    const enbez = (/<enbez>([\s\S]*?)<\/enbez>/.exec(nm) || [])[1];
    const schl = enbez && normSchluessel(enbez);
    if (!schl || normen[schl]) continue;
    const titel = (/<titel\b[^>]*>([\s\S]*?)<\/titel>/.exec(nm) || [])[1] || '';
    const text = (/<textdaten>\s*<text\b[^>]*>([\s\S]*?)<\/text>/.exec(nm) || [])[1] || '';
    normen[schl] = normalisieren(`${titel}\n${text}`);
  }
  return { stand, normen };
}

// Einzelnorm-Seite gesetze-im-internet.de (Ersatz, falls die Norm in der XML-Fassung fehlt)
function giiSeiteAuswerten(html) {
  const kopf = (/<div class="jnheader">([\s\S]*?)<\/div>/.exec(html) || [])[1] || '';
  const titel = normalisieren(kopf.replace(/<span class="jnenbez">[\s\S]*?<\/span>/, ''));
  const i = html.indexOf('<div class="jnhtml">');
  if (i < 0) return null;
  const ende = html.indexOf('<div class="jnfussnote', i);
  const stop = [ende, html.indexOf('<div id="footer"', i), html.indexOf('</body>', i)].filter(x => x > 0);
  return normalisieren(`${titel}\n${html.slice(i, Math.min(...stop))}`);
}

// Normseite gesetze-bayern.de: Text ab <div class="cont"> bis </main>, Vermerk „Text gilt ab“ und „Fassung“
function bySeiteAuswerten(html) {
  const i = html.indexOf('<div class="cont">');
  if (i < 0) return null;
  const j = html.indexOf('</main>', i);
  const text = normalisieren(html.slice(i, j > 0 ? j : undefined));
  const meta = (/<div id="doc-metadata"[\s\S]*?<div id="doc-toolbar"/.exec(html) || [''])[0];
  const vermerk = normalisieren(meta).split('\n').filter(z => /gilt ab|Fassung|gültig/i.test(z)).join('; ');
  const paranr = (/<div class="absatz paranr">([\s\S]*?)<\/div>/.exec(html) || [])[1];
  return { text, vermerk, paranr: paranr ? normSchluessel(normalisieren(paranr)) : null };
}

// Rechtsinformationsportal (LegalDocML): Paragrafen aus regelungstext-1.xml, Anlagen aus anlage-regelungstext-N.xml
function risAuswerten(dateien) {
  const normen = {};
  const haupt = Object.keys(dateien).find(f => /\/regelungstext-1\.xml$|^regelungstext-1\.xml$/.test(f));
  if (!haupt) return null;
  const xml = dateien[haupt].toString('utf8');
  for (const a of xml.match(/<akn:article\b[\s\S]*?<\/akn:article>/g) || []) {
    const num = (/<akn:num\b[^>]*>([\s\S]*?)<\/akn:num>/.exec(a) || [])[1];
    const schl = num && normSchluessel(normalisieren(num));
    if (!schl || normen[schl]) continue;
    normen[schl] = normalisieren(a);
  }
  for (const f of Object.keys(dateien).filter(f => /anlage-regelungstext-\d+\.xml$/.test(f)).sort()) {
    const t = dateien[f].toString('utf8');
    const i = t.search(/<akn:preface\b|<akn:mainBody\b/);
    if (i < 0) continue;
    const titel = (/refersTo="anlageregelungstext-num"[^>]*>([\s\S]*?)<\//.exec(t) || [])[1];
    const schl = titel && normSchluessel(normalisieren(titel));
    if (!schl || normen[schl]) continue;
    const ende = t.lastIndexOf('</akn:mainBody>');
    normen[schl] = normalisieren(t.slice(i, ende > i ? ende : undefined));
  }
  return normen;
}

// ---------- Abruf ----------
const warte = ms => new Promise(r => setTimeout(r, ms));
let letzterAbruf = 0;
const gestoert = {}; // Host -> Anzahl aufeinanderfolgender Fehlschläge; ab 3 wird der Host übersprungen
async function abrufen(url, binaer) {
  const host = new URL(url).host;
  if ((gestoert[host] || 0) >= 3) return { status: 0, fehler: `${host} nicht erreichbar (nach 3 Fehlschlägen übersprungen)` };
  for (let versuch = 1; ; versuch++) {
    const seit = Date.now() - letzterAbruf; if (seit < PAUSE_MS) await warte(PAUSE_MS - seit);
    letzterAbruf = Date.now();
    try {
      const accept = binaer === 'json' ? 'application/json' : binaer ? 'application/zip' : 'text/html';
      const r = await fetch(url, { headers: { 'User-Agent': KENNUNG, Accept: accept }, redirect: 'follow', signal: AbortSignal.timeout(45000) });
      if (r.status === 429 || r.status >= 500) throw new Error(`HTTP ${r.status}`);
      gestoert[host] = 0;
      if (!r.ok) return { status: r.status };
      const daten = binaer === 'json' ? await r.json() : binaer ? Buffer.from(await r.arrayBuffer()) : await r.text();
      return { status: r.status, daten };
    } catch (e) {
      const grund = [e.message, e.cause && (e.cause.code || e.cause.message)].filter(Boolean).join(': ');
      if (versuch >= 3) { gestoert[host] = (gestoert[host] || 0) + 1; return { status: 0, fehler: grund }; }
      await warte(5000 * 3 ** (versuch - 1));
    }
  }
}

// Ein Gesetz aus dem Rechtsinformationsportal: heute geltende Fassung suchen, Vermerk lesen, ZIP laden
async function risGesetz(abk, heute) {
  const such = await abrufen(`${RIS_API}/v1/legislation?abbreviation=${encodeURIComponent(abk)}&mostRelevantOn=${heute}&size=5`, 'json');
  if (!such.daten) return { fehler: such.fehler || `HTTP ${such.status}` };
  const treffer = (such.daten.member || []).map(m => m.item).filter(i => i && i.abbreviation === abk);
  if (treffer.length !== 1) return { fehler: `Portal: ${treffer.length} Treffer für „${abk}“`, fehlt: true };
  const it = treffer[0];
  const zip = (it.encoding || []).find(e => e.encodingFormat === 'application/zip');
  if (!zip) return { fehler: 'Portal: keine ZIP-Fassung' };
  const ausdr = await abrufen(`${RIS_API}${it['@id']}`, 'json');
  const z = await abrufen(`${RIS_API}${zip.contentUrl}`, true);
  if (!z.daten) return { fehler: z.fehler || `HTTP ${z.status}` };
  let normen;
  try { normen = risAuswerten(zipLesen(z.daten)); } catch (e) { return { fehler: `Portal-ZIP: ${e.message}` }; }
  if (!normen) return { fehler: 'Portal-ZIP ohne regelungstext-1.xml' };
  const fassung = (/\/(\d{4}-\d{2}-\d{2})\/\d+\/deu$/.exec(it.legislationIdentifier) || [])[1];
  const stand = (ausdr.daten && ausdr.daten.standangabe) || [];
  const vermerk = [stand.join(' '), fassung && `Fassung vom ${fassung}`].filter(Boolean).join(' | ');
  return { normen, vermerk, eli: it.legislationIdentifier };
}

// Ruft alle Normen der Liste ab. Ergebnis je Schlüssel: {text, hash, vermerk, gefunden, fehler}
async function allesAbrufen(liste, nur) {
  const ergebnis = {}; const gesetzStand = {};
  const schluessel = Object.keys(liste).filter(k => !nur || nur.includes(k));
  const nachGesetz = {};
  for (const k of schluessel) {
    const n = liste[k]; const m = /gesetze-im-internet\.de\/([a-z0-9_]+)\//.exec(n.url);
    const gruppe = m ? `gii:${m[1]}` : `by:${k}`;
    (nachGesetz[gruppe] = nachGesetz[gruppe] || []).push(k);
  }
  const heute = new Date().toISOString().slice(0, 10);
  for (const [gruppe, keys] of Object.entries(nachGesetz)) {
    if (gruppe.startsWith('gii:')) {
      const kuerzel = gruppe.slice(4);
      let offen = keys;
      if (RIS[kuerzel]) {
        const r = await risGesetz(RIS[kuerzel], heute);
        process.stdout.write(`${kuerzel}: Portal ${r.normen ? Object.keys(r.normen).length + ' Normen' : 'fehlt (' + r.fehler + ')'}\n`);
        if (r.normen) {
          gesetzStand[kuerzel] = { quelle: 'ris', eli: r.eli, vermerk: r.vermerk, abgerufen: heute };
          offen = [];
          for (const k of keys) {
            const text = r.normen[liste[k].norm];
            if (text) ergebnis[k] = { gefunden: true, quelle: 'ris', hash: hash(text), vermerk: r.vermerk, abgerufen: heute, text };
            else offen.push(k); // Norm fehlt im Portal: ersatzweise gesetze-im-internet.de
          }
        }
      }
      if (!offen.length) continue;
      if (OHNE_GII) { for (const k of offen) ergebnis[k] = { ausgelassen: true, fehler: OHNE_GII_GRUND, abgerufen: heute }; continue; }
      const r = await abrufen(`${GII}/${kuerzel}/xml.zip`, true);
      let xml = null;
      if (r.daten) {
        try { const d = zipLesen(r.daten); const name = Object.keys(d).find(f => /\.xml$/i.test(f)); xml = name && xmlAuswerten(d[name].toString('utf8')); } catch (e) { r.fehler = `XML: ${e.message}`; }
      }
      if (xml && !gesetzStand[kuerzel]) gesetzStand[kuerzel] = { quelle: 'gii', vermerk: xml.stand.join(' | '), abgerufen: heute };
      process.stdout.write(`${kuerzel}: ${xml ? Object.keys(xml.normen).length + ' Normen' : 'XML fehlt (' + (r.fehler || 'HTTP ' + r.status) + ')'}\n`);
      for (const k of offen) {
        const n = liste[k];
        let text = xml && xml.normen[n.norm];
        if (!text) { // Ersatz: Einzelnorm-Seite
          const s = await abrufen(n.url, false);
          if (s.daten) text = giiSeiteAuswerten(s.daten);
          else if (s.status === 404 || s.status === 410) { ergebnis[k] = { gefunden: false, quelle: 'gii', fehler: `Norm nicht gefunden (HTTP ${s.status})`, abgerufen: heute }; continue; }
          else if (!xml) { ergebnis[k] = { fehler: s.fehler || `HTTP ${s.status}`, abgerufen: heute }; continue; }
        }
        if (!text) { ergebnis[k] = { gefunden: false, quelle: 'gii', fehler: 'Norm in der amtlichen Fassung nicht gefunden', abgerufen: heute }; continue; }
        ergebnis[k] = { gefunden: true, quelle: 'gii', hash: hash(text), vermerk: xml ? xml.stand.join(' | ') : '', abgerufen: heute, text };
      }
    } else {
      const k = keys[0]; const n = liste[k];
      const s = await abrufen(n.url, false);
      if (!s.daten) { ergebnis[k] = s.status === 404 || s.status === 410 ? { gefunden: false, quelle: 'by', fehler: `Norm nicht gefunden (HTTP ${s.status})`, abgerufen: heute } : { fehler: s.fehler || `HTTP ${s.status}`, abgerufen: heute }; continue; }
      const b = bySeiteAuswerten(s.daten);
      if (!b || !b.text) { ergebnis[k] = { gefunden: false, fehler: 'Normtext auf der Seite nicht gefunden', abgerufen: heute }; continue; }
      const nr = n.norm.replace(/^\S+\s/, '');
      const hinweis = b.paranr && b.paranr.replace(/^\S+\s/, '') !== nr ? `Seite zeigt ${b.paranr}` : undefined;
      ergebnis[k] = { gefunden: true, quelle: 'by', hash: hash(b.text), vermerk: b.vermerk, abgerufen: heute, text: b.text, hinweis };
    }
  }
  return { ergebnis, gesetzStand };
}

// ---------- Vergleich und Bericht ----------
// Zeilenweiser Unterschied (LCS); liefert Zeilen mit „-“ (alt) und „+“ (neu) samt einer Zeile Umfeld
function unterschied(alt, neu, max = 40) {
  const a = alt.split('\n'), b = neu.split('\n');
  const n = a.length, m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ops = []; let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { ops.push([' ', a[i]]); i++; j++; }
    else if (i < n && (j >= m || L[i + 1][j] >= L[i][j + 1])) { ops.push(['-', a[i]]); i++; }
    else { ops.push(['+', b[j]]); j++; }
  }
  const zeigen = new Set();
  ops.forEach((o, k) => { if (o[0] !== ' ') for (let d = -1; d <= 1; d++) zeigen.add(k + d); });
  const aus = []; let luecke = false;
  ops.forEach((o, k) => {
    if (!zeigen.has(k)) { if (!luecke && aus.length) aus.push('…'); luecke = true; return; }
    luecke = false; const z = o[1].length > 400 ? o[1].slice(0, 400) + ' …' : o[1];
    aus.push(`${o[0]} ${z}`);
  });
  return aus.length > max ? aus.slice(0, max).concat(`… (${aus.length - max} weitere Zeilen)`) : aus;
}

function fundstellenText(f, maxDateien = 15) {
  const d = Object.keys(f);
  const zeilen = d.slice(0, maxDateien).map(x => `\`${x}\` (Zeile ${f[x].slice(0, 6).join(', ')}${f[x].length > 6 ? ' …' : ''})`);
  if (d.length > maxDateien) zeilen.push(`und ${d.length - maxDateien} weitere Dateien`);
  return zeilen.join(', ');
}

// Reiner Wortlaut ohne Kopf („§ 82“, „Anlage 1“) und Leerraum: So ist derselbe Text aus dem Portal und von gesetze-im-internet.de gleich
// (gemessen 21.12.2026 an allen 144 Normen aus dem Portal: 142 gleich, die 2 übrigen – WoGG Anlage 1 und 3 – nur wegen „Anlage n“ in der Titelzeile)
const wortlaut = t => String(t || '').replace(/^\s*(?:§§?|Art\.?|Artikel|Anlage)\s*\d*\s*[a-z]?(?=\s*(?:\n|\())/i, '').replace(/\s+/g, '');

function vergleichen(liste, stand, abruf) {
  const befunde = [], neu = [], fehler = [], ausgelassen = [];
  const alteNormen = (stand && stand.normen) || {};
  for (const [k, e] of Object.entries(abruf.ergebnis)) {
    const alt = alteNormen[k];
    if (e.ausgelassen) { ausgelassen.push(k); continue; }
    if (e.fehler && e.gefunden !== false) { fehler.push({ k, text: e.fehler }); continue; }
    // Weggefallen: auch dann ein Befund, wenn die alte Quelle die Norm nicht mehr hat und die Ersatzquelle 404 meldet
    if (alt && alt.hash && e.gefunden === false) { befunde.push({ k, art: 'weg', e, alt }); continue; }
    // Quelle gewechselt (andere Aufbereitung, der Hash passt nie): reinen Wortlaut vergleichen. Früher galten solche Normen still als „neu
    // zitiert“; am 21.12.2026 fehlte das ganze SGB XII im Portal, eine Änderung wäre nicht gemeldet worden. Ohne gespeicherten Text: wie neu.
    const andereQuelle = alt && e.quelle && (alt.quelle || 'gii') !== e.quelle;
    if (andereQuelle && alt.text && e.text) { if (wortlaut(alt.text) !== wortlaut(e.text)) befunde.push({ k, art: 'geaendert', e, alt }); continue; }
    if (!alt || !alt.hash || andereQuelle) { if (e.gefunden) neu.push(k); else fehler.push({ k, text: e.fehler }); continue; }
    if (e.hash !== alt.hash) befunde.push({ k, art: 'geaendert', e, alt });
  }
  return { befunde, neu, fehler, ausgelassen };
}

function berichtSchreiben(liste, stand, abruf, v) {
  const z = [];
  const heute = new Date().toISOString().slice(0, 10);
  z.push(`Automatische Prüfung vom ${heute}: Normtexte aus dem Rechtsinformationsportal des Bundes, von gesetze-im-internet.de und gesetze-bayern.de verglichen mit \`docs/gesetze-stand.json\` (Stand ${stand ? stand.erzeugt : '–'}).`, '');
  if (v.befunde.length) {
    z.push(`## ${v.befunde.length} geänderte Vorschrift${v.befunde.length === 1 ? '' : 'en'}`, '');
    z.push('Bitte je Norm prüfen, ob SoLo (Regeln, Texte, Briefe, Quellen) angepasst werden muss. Danach den Vergleichsstand erneuern:', '`node tools/gesetze-waechter.js --stand --nur "<Norm>"` (oder Workflow „Gesetzes-Wächter“ mit Modus `stand` starten und das Artefakt übernehmen).', '');
    for (const b of v.befunde) {
      const n = liste[b.k] || {};
      z.push(`### ${b.k}${b.art === 'weg' ? ' – nicht mehr gefunden (aufgehoben oder umnummeriert?)' : ''}`, '');
      z.push(`- Amtliche Seite: ${n.url || b.alt.url}${b.e.quelle === 'ris' ? ' (verglichen: Fassung im Rechtsinformationsportal)' : ''}`);
      z.push(`- Änderungsvermerk alt: ${b.alt.vermerk || '–'} (abgerufen ${b.alt.abgerufen || '–'})`);
      z.push(`- Änderungsvermerk neu: ${b.e.vermerk || '–'} (abgerufen ${b.e.abgerufen})`);
      if (b.e.fehler) z.push(`- Meldung: ${b.e.fehler}`);
      z.push(`- Fundstellen im Repo: ${n.fundstellen ? fundstellenText(n.fundstellen) : 'nicht mehr zitiert'}`, '');
      if (b.art === 'geaendert' && b.alt.text) z.push('<details><summary>Unterschied (− alt, + neu)</summary>', '', '```diff', ...unterschied(b.alt.text, b.e.text), '```', '</details>', '');
    }
  } else z.push('Keine Änderung an den geprüften Vorschriften.', '');
  const werte = Object.values(abruf.ergebnis);
  const geprueft = werte.filter(e => e.gefunden).length;
  const nach = q => werte.filter(e => e.gefunden && e.quelle === q).length;
  z.push('## Übersicht', '', `| | Anzahl |`, `|---|---|`, `| zitierte Normen (geprüft/gesamt) | ${geprueft}/${Object.keys(liste).length} |`,
    `| davon Rechtsinformationsportal / gesetze-im-internet.de / gesetze-bayern.de | ${nach('ris')} / ${nach('gii')} / ${nach('by')} |`,
    `| geändert oder weggefallen | ${v.befunde.length} |`, `| neu zitiert, noch ohne Vergleichsstand | ${v.neu.length} |`, `| nicht abrufbar | ${v.fehler.length} |`,
    `| nicht geprüft (nur auf gesetze-im-internet.de, von GitHub aus gesperrt) | ${v.ausgelassen.length} |`, '');
  if (v.ausgelassen.length) {
    const ges = [...new Set(v.ausgelassen.map(k => (liste[k] || {}).gesetz || k.replace(/ (§|Art\.|Anlage).*/, '')))];
    z.push(`Nicht geprüft (${v.ausgelassen.length} Normen aus ${ges.join(', ')}): diese Gesetze fehlen noch im Rechtsinformationsportal. In einer Claude-Sitzung lokal prüfen: \`node tools/gesetze-waechter.js --pruefen\` (siehe docs/PRUEFUNGEN.md).`, '');
  }
  const verschwunden = v.ausgelassen.filter(k => stand && stand.normen && stand.normen[k] && stand.normen[k].quelle === 'ris');
  if (verschwunden.length) z.push(`**Aus dem Portal verschwunden, deshalb hier nicht geprüft – bitte lokal prüfen:** ${verschwunden.join(', ')}`, '');
  if (v.neu.length) z.push(`Neu zitiert (nächster Lauf mit \`--stand\` nimmt sie auf): ${v.neu.join(', ')}`, '');
  if (v.fehler.length) z.push('Nicht abrufbar (Kürzel prüfen oder Netzfehler; kein Befund):', '', ...v.fehler.map(f => `- ${f.k}: ${f.text}`), '');
  return z.join('\n');
}

function standSchreiben(liste, abruf, alt, nur) {
  const normen = nur && alt ? { ...alt.normen } : {};
  for (const [k, e] of Object.entries(abruf.ergebnis)) {
    if (e.gefunden === false) { delete normen[k]; continue; } // aufgehoben/umnummeriert: aus dem Stand nehmen
    if (!e.gefunden) { if (!nur && alt && alt.normen[k]) normen[k] = alt.normen[k]; continue; } // Netzfehler, nicht geprüft: alten Stand behalten
    normen[k] = { url: liste[k].url, quelle: e.quelle, hash: e.hash, vermerk: e.vermerk, abgerufen: e.abgerufen, text: e.text };
  }
  const sortiert = {};
  for (const k of Object.keys(normen).sort((a, b) => a.localeCompare(b, 'de', { numeric: true }))) sortiert[k] = normen[k];
  const gesetze = { ...((alt && alt.gesetze) || {}), ...abruf.gesetzStand };
  return { erzeugt: new Date().toISOString().slice(0, 10), hinweis: 'Vergleichsstand des Gesetzes-Wächters (tools/gesetze-waechter.js). Nur mit --stand erneuern, nachdem SoLo geprüft wurde.', gesetze, normen: sortiert };
}

function arg(name) { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined; }

async function main() {
  const liste = listeErzeugen();
  fs.writeFileSync(LISTE, JSON.stringify({ hinweis: 'Erzeugt von tools/gesetze-waechter.js --liste. Zitierte Vorschriften mit Fundstellen (Datei: Zeilen).', normen: liste }, null, 1) + '\n');
  console.log(`${Object.keys(liste).length} zitierte Normen -> docs/gesetze-liste.json`);
  if (process.argv.includes('--liste')) return;
  const stand = fs.existsSync(STAND) ? JSON.parse(fs.readFileSync(STAND, 'utf8')) : null;
  const nur = arg('--nur') ? arg('--nur').split(',').map(s => s.trim()) : null;
  const abruf = await allesAbrufen(liste, nur);
  if (process.argv.includes('--stand')) {
    const neu = standSchreiben(liste, abruf, stand, nur);
    fs.writeFileSync(STAND, JSON.stringify(neu, null, 1) + '\n');
    const werte = Object.values(abruf.ergebnis);
    const ok = werte.filter(e => e.gefunden).length; const aus = werte.filter(e => e.ausgelassen).length;
    const behalten = Object.keys(neu.normen).length - ok;
    console.log(`Vergleichsstand geschrieben: ${ok} Normen neu abgerufen, ${werte.length - ok - aus} ohne Text, ${aus} nicht geprüft; ${behalten} Einträge aus dem alten Stand behalten.`);
    for (const [k, e] of Object.entries(abruf.ergebnis)) if ((!e.gefunden && !e.ausgelassen) || e.hinweis) console.log(`  ${k}: ${e.fehler || e.hinweis}`);
    if (werte.length - ok - aus > 0.2 * (werte.length - aus)) { console.error('Zu viele Normen ohne Text – Stand unvollständig.'); process.exit(2); }
    return;
  }
  if (process.argv.includes('--pruefen')) {
    const v = vergleichen(liste, stand, abruf);
    const bericht = berichtSchreiben(liste, stand, abruf, v);
    const ziel = arg('--bericht') || path.join(require('os').tmpdir(), 'gesetze-bericht.md');
    fs.writeFileSync(ziel, bericht + '\n');
    fs.writeFileSync(ziel + '.status', v.befunde.length ? 'befund\n' : 'ok\n');
    console.log(bericht);
    // Zu viele nicht abrufbare Normen: Lauf rot, damit eine gestörte Prüfung nicht als „ok“ durchgeht
    if (v.fehler.length > 0.2 * (Object.keys(abruf.ergebnis).length - v.ausgelassen.length)) { console.error(`${v.fehler.length} Normen nicht abrufbar – Prüfung unvollständig.`); process.exit(2); }
  }
}

if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = { sammeln, normalisieren, zipLesen, xmlAuswerten, risAuswerten, giiSeiteAuswerten, bySeiteAuswerten, unterschied, vergleichen, wortlaut, normSchluessel, hash, RIS };
