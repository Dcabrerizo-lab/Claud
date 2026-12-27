// Lesbarkeit der deutschen App-Texte (Standard, Einfache Sprache, Sie-Ebene). Misst je Text: Wörter je Satz, Wortlänge,
// Schachtelsätze (Nebensätze je Satz) und den Lesbarkeitsindex LIX; Flesch nach Amstad wird zusätzlich im Bericht gezeigt.
//
// Formeln (Quellen):
// - LIX = Wörter/Sätze + 100 × (Wörter mit mehr als 6 Buchstaben)/Wörter. Björnsson, C. H. (1968): Läsbarhet. Stockholm: Liber.
//   Einordnung für deutsche Texte: unter 40 leicht (Kinder- und Jugendliteratur), 40–50 mittel (Belletristik), 50–60 schwer
//   (Sachliteratur), über 60 sehr schwer (Fachliteratur); nach Lenhard, W. & Lenhard, A. (2014–2022): Berechnung des
//   Lesbarkeitsindex LIX nach Björnsson, psychometrica.de (abgerufen 03.12.2026). LIX braucht keine Silbenzählung, darum
//   ist er für kurze App-Texte robuster als Flesch und wird für die Regeln genutzt.
// - Flesch nach Amstad: FRE = 180 − ASL − 58,5 × ASW (ASL = Wörter je Satz, ASW = Silben je Wort). Amstad, T. (1978): Wie
//   verständlich sind unsere Zeitungen? Dissertation, Universität Zürich. 0 = sehr schwer, 100 = sehr leicht. Silben hier
//   genähert (Vokalgruppen), darum nur im Bericht, nicht als Regel.
//
// Regeln (Richtwerte, Quellen und Begründung in docs/PRUEFUNGEN.md, Abschnitt „Lesbarkeit“):
// - Einfache Sprache (src/lang/einfach/**, src/lang/*/einfach.json): höchstens 15 Wörter je Satz (Richtwert für Einfache
//   Sprache „bis zu 15 Wörter“, KOMMUNAL.DE, U. Roth, „Barrierefreie Kommunikation: Kurze Sätze, bitte!“, 29.06.2018);
//   höchstens ein Nebensatz je Satz (DIN 8581-1:2024-05: Einfache Sprache „kann Nebensätze enthalten“, vermeidet aber
//   „komplexe Satzkonstruktionen“, laut DIN Media, Themenseite Leichte und Einfache Sprache, abgerufen 03.12.2026);
//   LIX höchstens 45 bei Texten ab 30 Wörtern (Obergrenze „mittel“ minus Spielraum).
// - Standardtext (de.json, Sie-Ebene): höchstens 25 Wörter je Satz, höchstens zwei Nebensätze je Satz („Vermeiden Sie
//   Schachtelsätze“, Bayer. StMI, „Freundlich, korrekt und klar – Bürgernahe Sprache in der Verwaltung“, 2008, Abschn. 3.5),
//   LIX höchstens 55 bei Texten ab 30 Wörtern (Mitte von „schwer“; Sachtexte über Sozialleistungen).
// - Ausgenommen: förmliche Schreiben an Behörden (Briefvorlagen; Erkennung über Briefformeln), Suchwörter, Meta-Schlüssel.
//
// Basisliste (Ist-Stand 03.12.2026): test/listen/lesbarkeit-basis.json. Der Test meldet nur NEUE Verstöße (Datei|Schlüssel|Regel,
// die nicht in der Basis stehen). Die Basis darf nur kleiner werden:
//   node test/test-lesbarkeit.js --basis-aufraeumen   entfernt behobene Einträge (fügt nie neue hinzu)
//   node test/test-lesbarkeit.js --bericht            schreibt die 30 schwersten Texte in docs/PRUEFUNGEN.md (Abschnitt Lesbarkeit)
//   node test/test-lesbarkeit.js --basis-neu          nur für die erste Anlage: schreibt den Ist-Stand als Basis
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const LANG = path.join(ROOT, 'src', 'lang');
const BASIS = path.join(__dirname, 'listen', 'lesbarkeit-basis.json');
const DOC = path.join(ROOT, 'docs', 'PRUEFUNGEN.md');

const REGELN = {
  einfach: { satz: 15, nebensaetze: 1, lix: 45, lixAbWoertern: 30 },
  standard: { satz: 25, nebensaetze: 2, lix: 55, lixAbWoertern: 30 }
};

// Förmliche Schreiben an Behörden bleiben förmlich (CLAUDE.md, agent-regeln): nicht messen.
const BRIEF_FORMEL = /Sehr geehrte|Mit freundlichen Grüßen|^Hiermit\b|^Ich beantrage\b|^Ich widerspreche\b|^Gegen den Bescheid/;
// Dateien, die keine Lesetexte enthalten
const OHNE_DATEI = [/^suche\/woerter\//,
  /^fach\//]; // Fachsprache nur für Beratungsstellen, kein Text für Laien; Satzlänge im Vergleich zum Grundtext prüft test/test-fachsprache.js

function walk(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
}

function dateien() {
  return walk(LANG).map((f) => path.relative(LANG, f).split(path.sep).join('/'))
    .filter((r) => r.endsWith('.json') && !path.basename(r).startsWith('_') && !OHNE_DATEI.some((re) => re.test(r)))
    .map((r) => {
      if (r.startsWith('einfach/') || r.endsWith('/einfach.json')) return { datei: r, art: 'einfach' };
      if (r === 'de.json' || r.endsWith('/de.json') || r === 'sie/brief/brief.json') return { datei: r, art: 'standard' };
      return null;
    }).filter(Boolean).sort((a, b) => a.datei.localeCompare(b.datei));
}

// Alle Texte einer Datei als [Schlüssel, Text]; verschachtelte Objekte und Listen mit Punkt-Pfad
function texte(obj, pre) {
  const out = [];
  for (const [k, v] of Object.entries(obj)) {
    if (k.startsWith('_') || k.startsWith('meta.')) continue;
    const key = pre ? pre + '.' + k : k;
    if (typeof v === 'string') out.push([key, v]);
    else if (v && typeof v === 'object') out.push(...texte(v, key));
  }
  return out;
}

// --- Messung ---------------------------------------------------------------------------------------------------------
const ABK = ['z. B.', 'z.B.', 'd. h.', 'd.h.', 'u. a.', 'u.a.', 'o. ä.', 'o.ä.', 'u. U.', 'i. d. R.', 'v. a.', 's. o.', 's. u.', 'bzw.', 'ca.', 'Nr.', 'Abs.', 'Art.', 'ggf.',
  'usw.', 'etc.', 'evtl.', 'inkl.', 'zzgl.', 'vgl.', 'Str.', 'Dr.', 'max.', 'mind.', 'min.', 'Std.', 'Tel.', 'S.', 'Mio.', 'Mrd.', 'gem.', 'gesetzl.',
  'Jan.', 'Feb.', 'Febr.', 'Aug.', 'Sept.', 'Okt.', 'Nov.', 'Dez.', 'e. V.', 'e.V.', 'u. Ä.', 'Ziff.', 'Kap.', 'lt.', 'zz.', 'ehem.', 'insb.', 'bspw.', 'sog.', 'allg.', 'geb.'];

// Punkt, der keinen Satz beendet (Abkürzung, Datum, Ordinalzahl): wird durch ein ähnliches Zeichen ersetzt
const P = '\u2024';
// „3.“ ist Ordinalzahl, wenn ein kleines Wort oder ein typisches Zählwort folgt; sonst Satzende („ab Pflegegrad 3. Bei …“)
const ORDINAL = /(^|\s)(\d{1,3})\.(?=\s+(?:[a-zäöü]|(?:Januar|Februar|März|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember|Jan|Feb|Aug|Sept|Okt|Nov|Dez|Tag|Tages|Woche|Schwangerschaftswoche|Monat|Monats|Lebensmonat|Jahr|Jahres|Lebensjahr|Lebensjahres|Geburtstag|Klasse|Kind|Kindes|Mal|Quartal|Halbjahr|Stufe|Ausbildung|Semester|Stock|Etage|Grades|Grad|Buch|Kapitel|Absatz|Satz|Nummer)\b))/g;

function bereinigen(t) {
  let s = String(t)
    .replace(/<[^>]+>/g, ' ') // HTML
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\{[^}]*\}/g, 'X') // Platzhalter = ein Wort
    .replace(/https?:\/\/\S+|www\.\S+|\S+@\S+\.\S+/g, 'Link');
  for (const a of ABK) { // nur ganze Abkürzungen (sonst wäre „gilt.“ wie „lt.“)
    s = s.replace(new RegExp('(?<![\\p{L}\\p{N}])' + a.replace(/[.]/g, '\\.'), 'gu'), a.replace(/ /g, '').replace(/\./g, P));
  }
  s = s.replace(/(\d)\.(?=\d)/g, '$1' + P) // 1.234 / 1.1.2027
    .replace(ORDINAL, '$1$2' + P) // Ordinalzahl „3. Monat“, „1. Januar“, „13. Woche“
    .replace(/\.{3}|…/g, ' ');
  return s;
}

function saetze(t) {
  return bereinigen(t)
    .split(/(?<=[.!?])\s+|(?<=:)\s+(?=[A-ZÄÖÜ„"])|\n+|\s[·•–]\s|^\s*[-•]\s/m)
    .map((x) => x.trim()).filter((x) => woerter(x).length > 0);
}

function woerter(s) {
  return s.split(/\s+/).map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')).filter((w) => /[\p{L}\p{N}]/u.test(w));
}

function silben(w) {
  const m = w.toLowerCase().replace(/[^a-zäöüßy]/g, '').match(/(äu|eu|ei|ai|au|ie|aa|ee|oo|[aeiouäöüy])+/g);
  return Math.max(1, m ? m.length : 0);
}

const NEBEN = /,\s*(?:(?:in|mit|für|von|bei|an|auf|aus|zu|nach|über|unter|ohne|gegen|durch|um|vor|wegen)\s+)?(?:dass|weil|wenn|ob|obwohl|damit|nachdem|bevor|falls|während|sodass|sobald|solange|seitdem|indem|wo|wofür|womit|wozu|worauf|worüber|wobei|was|wer|deren|dessen|denen|welche[mnrs]?)\b|,\s*(?:(?:in|mit|für|von|bei|an|auf|aus|zu|nach|über|unter|ohne|gegen|durch|um|vor|wegen)\s+)?(?:der|die|das|den|dem)\b(?!\s+(?!Sie\b|Ihnen\b|Ihr)[A-ZÄÖÜ\d])/g;
// Artikel nach Komma vor einem Nomen („, der Diakonie“) ist Aufzählung, kein Relativsatz; „, die bei dir wohnen“ zählt
const NEBEN_ANFANG = /^(?:Wenn|Weil|Falls|Ob|Obwohl|Sobald|Solange|Nachdem|Bevor|Während|Damit|Dass|Seit|Seitdem|Bis|Als|Sofern|Soweit)\b/;

function nebensaetze(s) {
  return (s.match(NEBEN) || []).length + (NEBEN_ANFANG.test(s) ? 1 : 0);
}

function messen(text) {
  const ss = saetze(text);
  const ws = ss.flatMap(woerter);
  const n = ws.length;
  if (!n) return null;
  const lang = ws.filter((w) => w.replace(/[^\p{L}]/gu, '').length > 6).length;
  const satzLaengen = ss.map((s) => woerter(s).length);
  const asl = n / ss.length;
  const asw = ws.reduce((a, w) => a + silben(w), 0) / n;
  const buchstaben = ws.map((w) => w.replace(/[^\p{L}]/gu, '').length);
  return {
    woerter: n,
    saetze: ss.length,
    maxSatz: Math.max(...satzLaengen),
    asl: +asl.toFixed(1),
    wortlaenge: +(buchstaben.reduce((a, b) => a + b, 0) / n).toFixed(1),
    maxWort: Math.max(...buchstaben),
    nebensaetze: Math.max(...ss.map(nebensaetze)),
    lix: Math.round(asl + 100 * lang / n),
    flesch: Math.round(180 - asl - 58.5 * asw),
    laengsterSatz: ss[satzLaengen.indexOf(Math.max(...satzLaengen))]
  };
}

function verstoesse(m, art) {
  const r = REGELN[art];
  const v = [];
  if (m.maxSatz > r.satz) v.push('satz');
  if (m.nebensaetze > r.nebensaetze) v.push('schachtel');
  if (m.woerter >= r.lixAbWoertern && m.lix > r.lix) v.push('lix');
  return v;
}

// Alle Texte mit Messung
function alles() {
  const deAlle = {};
  dateien().filter((d) => d.art === 'standard' && !d.datei.startsWith('sie/')).forEach((d) => {
    Object.assign(deAlle, JSON.parse(fs.readFileSync(path.join(LANG, d.datei), 'utf8')));
  });
  const liste = [];
  let ausgenommen = 0;
  for (const d of dateien()) {
    const j = JSON.parse(fs.readFileSync(path.join(LANG, d.datei), 'utf8'));
    for (const [key, roh] of texte(j, '')) {
      let t = roh;
      if (t === '=') { // „Standardtext ist schon einfach“: den Standardtext mit den strengen Regeln prüfen
        if (key.startsWith('texte.')) t = key.slice(6);
        else if (typeof deAlle[key] === 'string') t = deAlle[key];
        else continue;
      }
      if (BRIEF_FORMEL.test(t)) { ausgenommen++; continue; }
      const m = messen(t);
      if (!m) continue;
      liste.push({ id: d.datei + '|' + key, datei: d.datei, key, art: d.art, text: t, m, v: verstoesse(m, d.art) });
    }
  }
  return { liste, ausgenommen };
}

// Schwere für den Bericht: wie weit über den Richtwerten
function schwere(e) {
  const r = REGELN[e.art];
  return Math.max(0, e.m.maxSatz - r.satz) / r.satz + Math.max(0, e.m.nebensaetze - r.nebensaetze) * 0.5 +
    (e.m.woerter >= r.lixAbWoertern ? Math.max(0, e.m.lix - r.lix) / r.lix : 0);
}

function bericht(liste) {
  const top = liste.filter((e) => e.v.length).sort((a, b) => schwere(b) - schwere(a) || a.id.localeCompare(b.id)).slice(0, 30);
  const esc = (s) => s.replace(/\|/g, '\\|').replace(/\s+/g, ' ');
  const kurz = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  const zaehl = (art, r) => liste.filter((e) => e.art === art && e.v.includes(r)).length;
  const L = [];
  L.push('## Lesbarkeit', '');
  L.push('Prüfung: `node test/test-lesbarkeit.js` (in `npm run test:rules`). Stand des Berichts: ' + new Date().toISOString().slice(0, 10).split('-').reverse().join('.') + '.', '');
  L.push('**Was gemessen wird** (je Text in `src/lang/de.json`, `src/lang/*/de.json`, `src/lang/einfach/**`, `src/lang/*/einfach.json`, Sie-Ebene `src/lang/sie/`):', '');
  L.push('| Maß | Einfache Sprache | Standardtext | Quelle |', '|---|---|---|---|');
  L.push('| Wörter je Satz (längster Satz) | höchstens 15 | höchstens 25 | Einfache Sprache: „kurze Sätze, die bis zu 15 Wörter umfassen können“ (KOMMUNAL.DE, U. Roth, „Barrierefreie Kommunikation: Kurze Sätze, bitte!“, 29.06.2018). Standard: eigene Festlegung; amtliche Leitfäden nennen keine Zahl, nur „Seien Sie sparsam mit langen Sätzen“ (Bayer. StMI, „Freundlich, korrekt und klar“, 2008, Abschn. 3.5). |');
  L.push('| Nebensätze je Satz (Schachtelsatz) | höchstens 1 | höchstens 2 | DIN 8581-1:2024-05 (Einfache Sprache „kann Nebensätze enthalten“, vermeidet „komplexe Satzkonstruktionen“, nach DIN Media, abgerufen 03.12.2026); „Vermeiden Sie Schachtelsätze“ (Bayer. StMI 2008, Abschn. 3.5). |');
  L.push('| LIX (ab 30 Wörtern) | höchstens 45 | höchstens 55 | Björnsson 1968; Einordnung unter 40 leicht, 40–50 mittel, 50–60 schwer, über 60 sehr schwer (Lenhard & Lenhard, psychometrica.de, abgerufen 03.12.2026). |');
  L.push('| Wortlänge, Flesch nach Amstad | nur Bericht | nur Bericht | FRE = 180 − ASL − 58,5 × ASW (Amstad 1978). Silben genähert, darum keine Regel. Lange Wörter sind oft amtliche Namen (z. B. „Grundsicherungsgeld“), die bleiben müssen. |');
  L.push('');
  L.push('Ausgenommen: förmliche Schreiben an Behörden (Briefformeln wie „Sehr geehrte“, „Hiermit“), Suchwörter (`src/lang/suche/woerter/`), Meta-Schlüssel. Einträge „=“ in Einfacher Sprache werden mit dem Standardtext und den strengen Regeln geprüft.', '');
  L.push('**Basisliste:** `test/listen/lesbarkeit-basis.json` hält den Ist-Stand vom 03.12.2026. Der Test meldet nur neue Verstöße; die Zahl der alten darf nur sinken (`--basis-aufraeumen` entfernt behobene Einträge, fügt nie neue hinzu). Satz- und Nebensatz-Erkennung ist eine Näherung (Abkürzungen, Ordinalzahlen und Platzhalter werden vorher geglättet).', '');
  L.push('| Ist-Stand | Texte | Satz zu lang | Schachtelsatz | LIX zu hoch |', '|---|---|---|---|---|');
  for (const art of ['einfach', 'standard']) {
    L.push('| ' + (art === 'einfach' ? 'Einfache Sprache' : 'Standard/Sie') + ' | ' + liste.filter((e) => e.art === art).length + ' | ' + zaehl(art, 'satz') + ' | ' + zaehl(art, 'schachtel') + ' | ' + zaehl(art, 'lix') + ' |');
  }
  L.push('', '**Die 30 schwersten Texte** (gemessen an der Überschreitung der Richtwerte):', '');
  L.push('| # | Datei | Schlüssel | Art | Wörter | längster Satz | Nebens. | LIX | Flesch | Verstoß | längster Satz (Auszug) |', '|---|---|---|---|---|---|---|---|---|---|---|');
  top.forEach((e, i) => {
    L.push('| ' + (i + 1) + ' | ' + e.datei + ' | `' + esc(kurz(e.key, 50)) + '` | ' + (e.art === 'einfach' ? 'einfach' : 'standard') + ' | ' + e.m.woerter + ' | ' + e.m.maxSatz + ' | ' + e.m.nebensaetze + ' | ' + e.m.lix + ' | ' + e.m.flesch + ' | ' + e.v.join(', ') + ' | ' + esc(kurz(e.m.laengsterSatz, 110)) + ' |');
  });
  L.push('');
  return L.join('\n');
}

function abschnittSchreiben(inhalt) {
  let doc = fs.existsSync(DOC) ? fs.readFileSync(DOC, 'utf8') : '# Prüfungen\n\nÜbersicht der wiederkehrenden Prüfungen. Jede Prüfung hat einen eigenen Abschnitt.\n\n';
  const re = /## Lesbarkeit\n[\s\S]*?(?=\n## |$)/;
  doc = re.test(doc) ? doc.replace(re, inhalt.trimEnd() + '\n') : doc.trimEnd() + '\n\n' + inhalt;
  fs.writeFileSync(DOC, doc.trimEnd() + '\n');
}

// --- Ablauf ----------------------------------------------------------------------------------------------------------
const { liste, ausgenommen } = alles();
const ist = {};
liste.forEach((e) => e.v.forEach((r) => { ist[e.id + '|' + r] = true; }));
const arg = process.argv[2] || '';

if (arg === '--basis-neu') {
  fs.writeFileSync(BASIS, JSON.stringify({ _info: 'Ist-Stand Lesbarkeit (test/test-lesbarkeit.js). Nur kleiner werden lassen: node test/test-lesbarkeit.js --basis-aufraeumen. Nie Einträge von Hand hinzufügen.', stand: '03.12.2026', verstoesse: Object.keys(ist).sort() }, null, 1) + '\n');
  console.log('[lesbarkeit] Basis neu geschrieben: ' + Object.keys(ist).length + ' Verstöße');
  process.exit(0);
}
const basis = JSON.parse(fs.readFileSync(BASIS, 'utf8'));
const alt = new Set(basis.verstoesse);
if (arg === '--basis-aufraeumen') {
  basis.verstoesse = basis.verstoesse.filter((x) => ist[x]);
  fs.writeFileSync(BASIS, JSON.stringify(basis, null, 1) + '\n');
  console.log('[lesbarkeit] Basis aufgeräumt: ' + alt.size + ' -> ' + basis.verstoesse.length);
  process.exit(0);
}
if (arg === '--bericht') {
  abschnittSchreiben(bericht(liste));
  console.log('[lesbarkeit] Bericht in docs/PRUEFUNGEN.md geschrieben');
  process.exit(0);
}

let fehler = 0;
const ck = (name, ok, info) => {
  if (ok) console.log('ok  ' + name);
  else { fehler++; console.log('FEHLER ' + name + (info ? '\n  ' + info : '')); }
};

// Selbsttest der Messung (feste Beispiele, damit Änderungen an der Zerlegung auffallen)
const m0 = messen('Das gilt. Danach zählt der Lebensunterhalt. Hast du Geld?');
ck('[lesbarkeit] Messung: Satzende nach „gilt.“ wird nicht als Abkürzung „lt.“ gelesen', m0.saetze === 3, JSON.stringify(m0));
const m1 = messen('Für jedes Kind gibt es {kg} im Monat. Das gilt, bis das Kind 18 ist. Ist das Kind in Ausbildung, z. B. im Studium, gilt es bis 25.');
ck('[lesbarkeit] Messung: 3 Sätze, Platzhalter und „z. B.“ zählen richtig', m1.saetze === 3 && m1.woerter === 27 && m1.maxSatz === 12, JSON.stringify(m1));
const m2 = messen('Am 1. Januar 2027 steigt der Betrag auf 1.234,50 €. Nach § 15 Abs. 2 SGB XI zählt das.');
ck('[lesbarkeit] Messung: Ordinalzahl, Tausenderpunkt und „Abs.“ teilen keinen Satz', m2.saetze === 2, JSON.stringify(m2));
const m4 = messen('Ab Pflegegrad 3. Bei Pflegegrad 2 nicht. Ab der 13. Woche gilt es. Am 1. Juli auch.');
ck('[lesbarkeit] Messung: „3.“ vor großem Wort ist Satzende, „13. Woche“ und „1. Juli“ nicht', m4.saetze === 4, JSON.stringify(m4));
const m5 = messen('Hilfe gibt es von der Stadt, der Caritas, der Diakonie oder der Verbraucherzentrale. Kinder, die bei dir wohnen, zählen.');
ck('[lesbarkeit] Messung: Aufzählung mit Artikeln ist kein Schachtelsatz, Relativsatz zählt', m5.nebensaetze === 1, JSON.stringify(m5));
const m3 = messen('Du bekommst Geld, wenn du wenig verdienst, weil die Miete hoch ist, obwohl du arbeitest.');
ck('[lesbarkeit] Fragewort am Anfang ist kein Nebensatz', messen('Was tun, wenn das Ergebnis falsch ist?').nebensaetze === 1);
ck('[lesbarkeit] Messung: Schachtelsatz mit drei Nebensätzen erkannt', m3.nebensaetze === 3, JSON.stringify(m3));
ck('[lesbarkeit] LIX nach Björnsson: Beispiel nachgerechnet', messen('Das Wohngeld hilft bei der Miete.').lix === Math.round(6 + 100 * 1 / 6));
ck('[lesbarkeit] Briefformel wird ausgenommen', BRIEF_FORMEL.test('Sehr geehrte Damen und Herren, hiermit …') && !BRIEF_FORMEL.test('Schreib an das Amt.'));

const neu = Object.keys(ist).filter((x) => !alt.has(x)).sort();
const proText = {};
neu.forEach((x) => { const id = x.slice(0, x.lastIndexOf('|')); (proText[id] = proText[id] || []).push(x.slice(x.lastIndexOf('|') + 1)); });
const info = Object.entries(proText).slice(0, 40).map(([id, rs]) => {
  const e = liste.find((y) => y.id === id);
  return id + ' [' + rs.join(', ') + '] Wörter/Satz ' + e.m.maxSatz + ', Nebensätze ' + e.m.nebensaetze + ', LIX ' + e.m.lix + ' (' + e.art + ')\n    „' + e.m.laengsterSatz.slice(0, 160) + '“';
}).join('\n  ');
ck('[lesbarkeit] keine neuen Verstöße gegen die Lesbarkeitsregeln (' + liste.length + ' Texte, ' + ausgenommen + ' Briefvorlagen ausgenommen)', neu.length === 0,
  neu.length + ' neue Verstöße. Satz kürzen/teilen (Einfache Sprache: höchstens 15 Wörter, höchstens ein Nebensatz; Standard: 25 Wörter, zwei Nebensätze). Nicht in die Basis eintragen.\n  ' + info);
const behoben = basis.verstoesse.filter((x) => !ist[x]).length;
ck('[lesbarkeit] alte Verstöße nehmen nicht zu (Basis ' + alt.size + ', davon behoben ' + behoben + ')', basis.verstoesse.length === alt.size && Object.keys(ist).filter((x) => alt.has(x)).length <= alt.size);
if (behoben) console.log('    Hinweis: ' + behoben + ' alte Verstöße behoben. Basis verkleinern: node test/test-lesbarkeit.js --basis-aufraeumen');

if (fehler) { console.log('[lesbarkeit] ' + fehler + ' Fehler'); process.exit(1); }
console.log('[lesbarkeit] alles ok');
