#!/usr/bin/env node
// Prüfpakete Sprachen (3.12.2026): je Fremdsprache eine Excel-Datei für ehrenamtliche Muttersprachler (z. B. Sprachmittlerpool, Migrationsberatung).
// Ziel: in 1–2 Stunden die wichtigsten Übersetzungen prüfen. Nur Texte der Start-Version (UMFANG=start, wie im Store), ausgeblendete Bereiche fehlen.
//
// Aufruf: node tools/sprachpakete.js [--aus <Ordner>] [--sprachen en,ar] [--teil1 300] [--zip <Datei.zip>]
//   Standard: --aus /home/claude/sprachpakete (nicht ins Repo), alle 12 Fremdsprachen, 300 Zeilen in „Teil 1 (wichtig)“.
// Blätter je Datei: „Anleitung“ (Deutsch und Englisch), „Teil 1 (wichtig)“ (die wichtigsten Zeilen), „Teil 2“ (Rest, freiwillig).
// Spalten: Nr., Wichtigkeit, Bereich, Schlüssel, Deutsch, Übersetzung, Passt? (ja/nein), Besserer Vorschlag, Anmerkung.
// Wichtigkeit (automatisch, siehe wichtigkeit()): 1 = Fristen, Recht, Geld; 2 = Bedienung; 3 = Rest.
// Rückweg: tools/sprachpakete-einlesen.js (Änderungsvorschläge als Liste, nichts wird automatisch übernommen). Anleitung: docs/PRUEFUNGEN.md.
'use strict';
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const build = require('../scripts/build.js');
const { xlsxSchreiben, zipPacken } = require('./xlsx-mini.js');

const ROOT = path.join(__dirname, '..');
const SPRACHEN = ['en', 'ar', 'tr', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa', 'fa-AF', 'ps', 'so'];
const RTL = ['ar', 'fa', 'fa-AF', 'ps'];
const SPALTEN = ['Nr.', 'Wichtigkeit', 'Bereich', 'Schlüssel', 'Deutsch', 'Übersetzung', 'Passt? (ja/nein)', 'Besserer Vorschlag', 'Anmerkung'];
const TEIL1 = 'Teil 1 (wichtig)', TEIL2 = 'Teil 2';

// Bereiche, die die Start-Version ausblendet (scripts/build.js UMFAENGE.start.aus = geld, ausziehen; docs/UMFANG-START.md),
// dazu die Formular-Hilfe „Formular erklären lassen“ (#scan, FORMULAR_AUS in src/app.js). Schlüssel nach Vorsilbe:
//  hb Haushaltsplan, sl Schulden-Liste, gs Geld und Schulden, sp Sparen, tv Tarifwechsel, pf Pfändung, ms Schreiben an Gläubiger,
//  sb Schuldnerberatung, ip Inkasso-Brief prüfen (alle „Geld und Schulden“), az „Ich ziehe aus“, sc Formular erklären lassen.
const AUSGEBLENDET = /^(hb|sl|gs|sp|tv|pf|ms|sb|ip|az|sc)\.|^clear\.teil\.haushalt$/;

// Bereich (Spalte C): Vorsilbe des Schlüssels → verständlicher Name
const BEREICHE = {
  t: 'Ergebnis: Leistungen', z: 'Ergebnis: Hinweise', h: 'Ergebnis', res: 'Ergebnis', erg: 'Ergebnis', c: 'Ergebnis', lvl: 'Ergebnis', weg: 'Ergebnis', eo: 'Ergebnis',
  legende: 'Ergebnis', zust: 'Ergebnis', recht: 'Ergebnis', beachten: 'Ergebnis', ov: 'Ergebnis', karte: 'Ergebnis', steps: 'Ergebnis', gut: 'Ergebnis', s: 'Ergebnis: Unterlagen und Wege',
  u: 'Ergebnis: Unterlagen und Wege', fw: 'Ergebnis: Unterlagen und Wege', n: 'Ergebnis: Leistungen', zu: 'Zuständige Stellen', beh: 'Zuständige Stellen', bst: 'Beratungsstellen',
  bp: 'Bescheid prüfen', pb: 'Bescheid prüfen', el: 'Brief bekommen', briefe: 'Brief bekommen', af: 'Brief bekommen', ra: 'Brief bekommen', ww: 'Brief bekommen',
  dw: 'Testdesign Stil 4 (Startseite, Vorschau)', fri: 'Fristen', or: 'Mein Ordner', ordner: 'Mein Ordner', ant: 'Meine Anträge', f: 'Antrag vorbereiten', akt: 'Antrag vorbereiten', eb: 'Ergebnis zum Mitgeben',
  kb: 'Für Klient zusammenstellen', kw: 'Weitergabe', pfl: 'Pflege', pa: 'Pflege', pu: 'Pflege', pflege: 'Fragen (Check)', sf: 'Check Schritt für Schritt',
  es: 'Check Schritt für Schritt', kc: 'Was ist zuerst dran?', ma: 'Lohnt sich mehr Arbeit?', nh: 'Fragen (Check)', ek: 'Fragen (Check)', va: 'Fragen (Check)', cb: 'Fragen (Check)',
  bh: 'Fragen (Check)', uz: 'Fragen (Check)', bz: 'Fragen (Check)', gn: 'Fragen (Check)', plz: 'Fragen (Check)', wgmax: 'Fragen (Check)', lg: 'Fragen (Check)', mehr: 'Fragen (Check)',
  warn: 'Fragen (Check)', pl: 'Fragen (Check)', eu: 'Fragen (Check)', aufenthalt: 'Fragen (Check)', ausb: 'Fragen (Check)', stufe: 'Fragen (Check)', bl: 'Fragen (Check)',
  rules: 'So rechnet der Check', qs: 'So rechnet der Check', alt: 'Hinweise', rb: 'Rechtshinweis', foot: 'Rechtshinweis', first: 'Rechtshinweis', legal: 'Impressum und Datenschutz',
  info: 'Impressum und Datenschutz', vg: 'Datenschutz und Sicherheit', vgp: 'Datenschutz und Sicherheit', sich: 'Datenschutz und Sicherheit', l: 'Datenschutz und Sicherheit', clear: 'Datenschutz und Sicherheit',
  set: 'Einstellungen', einst: 'Einstellungen', lang: 'Einstellungen', dn: 'Einstellungen', big: 'Einstellungen', nav: 'Bedienung', home: 'Startseite', su: 'Suche',
  hilfe: 'Hilfe', fe: 'Fehlermeldungen', fb: 'Rückmeldung', jump: 'Ergebnis',
  hh: 'Fragen (Check)', bhWeitere: 'Fragen (Check)', nein: 'Fragen (Check)', auto: 'Fragen (Check)', wg: 'Fragen (Check)',
  lead: 'Startseite', stand: 'Startseite', vertrauen: 'Startseite', sample: 'Startseite', trans: 'Startseite', einfach: 'Einstellungen'
};
const bereich = (k) => { const p = k.split('.')[0]; return BEREICHE[p] || (/^(eg|kids|adults|young|baby|kind|lohn|miete|heiz|wohn|krank|alg|unterh|verm|geb|arbeit|waisen|uvg|first)/i.test(p) ? 'Fragen (Check)' : 'Sonstiges'); };

// Sicherheitsnetz-Liste (src/lang/denetz/wichtig.json): Schlüsselmuster und Textmuster für Fristen, Warnungen, Ausschlüsse, Rechtshinweis
const WICHTIG = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'lang', 'denetz', 'wichtig.json'), 'utf8'));
const W_SCHL = WICHTIG.schluessel.map((r) => new RegExp(r)), W_TEXT = new RegExp(WICHTIG.textmuster), W_NIE = WICHTIG.nie.map((r) => new RegExp(r));
// 1 = Fristen, Recht, Geld: Schlüssel bp.* (Bescheid prüfen), fri.* (Fristen), t.* (Ergebnis-Karten), ppx/ppm (Rechtstexte), rb/foot/first (Rechtshinweis),
//     dazu alles aus wichtig.json und jeder Text mit Betrag, Prozent oder Paragraf
const W1_SCHL = /^(bp|fri|t|ppx|ppm|rb|foot)\.|^first\.text$/;
const GELD = /€|\bEuro\b|\bEUR\b|§|\d\s?%|Prozent/;
// 2 = Bedienung: Knöpfe, Überschriften, Beschriftungen, Auswahl, Einstellungen, Navigation, kurze Texte ohne Satzende
const W2_SCHL = /^(nav|set|einst|home|hilfe|fe|su|kw|vg|vgp|l|lang|big|dn|karte|akt|jump|mehr|or|ordner|lvl|c|sich|info|legal|steps|es|kc)\.|^(jump|big|legende|zust|beachten)$/;
const W2_ENDE = /\.(btn|label|label2|h|titel|wahl|weiter|zurueck|ok|abbrechen|hint|ph|link|knopf|feld|q|sum|\d+|tab\.[a-z]+)$/;
function wichtigkeit(k, de) {
  // Textmuster nicht bei Bedienelementen (wichtig.json „nie“: Überschriften, Knöpfe, Beschriftungen, Einstellungen)
  if (W_SCHL.some((r) => r.test(k)) || (W_TEXT.test(de) && !W_NIE.some((r) => r.test(k)))) return { w: 1, rang: 0 };
  if (W1_SCHL.test(k)) return { w: 1, rang: 1 };
  if (GELD.test(de)) return { w: 1, rang: 2 };
  if (W2_SCHL.test(k) || W2_ENDE.test(k) || (de.length <= 35 && !/[.!?:]\s*$/.test(de))) return { w: 2, rang: 0 };
  return { w: 3, rang: 0 };
}

// Texte der Start-Version (wie scripts/build.js sie zusammenführt; ohne Änderung an build.js)
let CACHE = null;
function texteStart() {
  if (CACHE) return CACHE;
  const src = build.i18nSource(build.variante('solo', 'start'));
  const m = {};
  new Function('module', src + '\nmodule.exports = I18N;')(m); // eslint-disable-line no-new-func
  CACHE = m.exports;
  return CACHE;
}

// Datei, aus der ein Text einer Sprache kommt (Ladereihenfolge wie scripts/build.js sprachObjekte(); die letzte gewinnt)
const ORDNER = ['faelle', 'haushalt', 'ausziehen', 'schulden', 'fristen', 'zusatz', 'antraege', 'karten', 'schritte', 'klient', 'pflege', 'suche', 'ergebnis', 'denetz',
  'sicherheit', 'funktionen', 'bausteine', 'behoerden', 'start'];
const DATEI_CACHE = {};
function quelleDatei(l, k) {
  const kand = ['src/lang/' + l + '.json'].concat(ORDNER.map((o) => 'src/lang/' + o + '/' + l + '.json'));
  let treffer = null;
  for (const f of kand) {
    if (!(f in DATEI_CACHE)) { const p = path.join(ROOT, f); DATEI_CACHE[f] = fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null; }
    if (DATEI_CACHE[f] && Object.prototype.hasOwnProperty.call(DATEI_CACHE[f], k)) treffer = f;
  }
  return treffer;
}

// Zeilen einer Sprache, sortiert nach Wichtigkeit (innerhalb: Rang, Bereich, Reihenfolge in der App)
function zeilen(l) {
  const I = texteStart(), de = I.de, x = I[l];
  if (!x) throw new Error('Unbekannte Sprache: ' + l);
  const liste = [];
  Object.keys(de).forEach((k, pos) => {
    const d = de[k], u = x[k];
    if (typeof d !== 'string' || !/\p{L}/u.test(d) || k.startsWith('meta.')) return; // leer, nur Zahlen/Zeichen, Sprachname
    if (AUSGEBLENDET.test(k)) return;
    if (typeof u !== 'string' || u === d) return; // bewusst Deutsch (Namen von Ämtern und Leistungen) oder fehlt
    const w = wichtigkeit(k, d);
    liste.push({ k, de: d, ue: u, w: w.w, rang: w.rang, bereich: bereich(k), pos });
  });
  const bOrd = {};
  liste.forEach((z) => { if (!(z.bereich in bOrd)) bOrd[z.bereich] = z.pos; });
  liste.sort((a, b) => a.w - b.w || a.rang - b.rang || bOrd[a.bereich] - bOrd[b.bereich] || a.pos - b.pos);
  liste.forEach((z, i) => { z.nr = i + 1; });
  return liste;
}

const ANREDE = {
  en: 'you', fr: 'tu', tr: 'sen', ru: 'ты', uk: 'ти', pl: 'ty', ro: 'tu', ar: 'أنت / أنتِ', so: 'adiga',
  fa: 'شما (höflich / polite)', 'fa-AF': 'شما (höflich / polite)', ps: 'تاسو / ستاسو (höflich / polite)'
};
const DE_NAME = { en: 'Englisch', ar: 'Arabisch', tr: 'Türkisch', ru: 'Russisch', uk: 'Ukrainisch', pl: 'Polnisch', ro: 'Rumänisch', fr: 'Französisch', fa: 'Persisch (Farsi)', 'fa-AF': 'Dari', ps: 'Paschtu', so: 'Somali' };
const EN_NAME = { en: 'English', ar: 'Arabic', tr: 'Turkish', ru: 'Russian', uk: 'Ukrainian', pl: 'Polish', ro: 'Romanian', fr: 'French', fa: 'Persian (Farsi)', 'fa-AF': 'Dari', ps: 'Pashto', so: 'Somali' };
const dateiName = (l) => 'SoLo-Sprachpaket-' + l + '.xlsx';

function anleitung(l, n1, n2, stand) {
  const du = RTL.includes(l) && l !== 'ar' ? 'höfliche Anrede' : 'seriöses Du';
  const duEn = RTL.includes(l) && l !== 'ar' ? 'polite form of address' : 'informal but respectful “you” (2nd person singular)';
  const T = (v) => ({ v, s: 'titel' }), F = (v) => ({ v, s: 'fett' });
  return [
    [T('SoLo – Übersetzung prüfen: ' + DE_NAME[l] + ' (' + texteStart()[l]['meta.name'] + ')')],
    ['Sprachcode / language code: ' + l + ' · Stand / version: ' + stand],
    [],
    [F('Worum geht es?')],
    ['SoLo ist eine kostenlose App. Sie zeigt Menschen, welche Sozialleistungen (zum Beispiel Wohngeld, Kinderzuschlag, Pflege) ihnen zustehen könnten, und hilft bei Briefen von Ämtern. Die Texte wurden maschinell übersetzt. Bitte prüfe, ob die Übersetzung richtig und gut verständlich ist. Danke für deine Hilfe!'],
    [F('So gehst du vor (etwa 1–2 Stunden)')],
    ['1. Öffne das Blatt „' + TEIL1 + '“ (' + n1 + ' Zeilen). Das sind die wichtigsten Texte: Fristen, Rechte, Geldbeträge. Teil 2 (' + n2 + ' Zeilen) ist freiwillig.'],
    ['2. Lies je Zeile „Deutsch“ und „Übersetzung“. Trage in „Passt? (ja/nein)“ ein: ja = stimmt und ist verständlich, nein = falsch oder schwer verständlich.'],
    ['3. Bei „nein“: Schreibe in „Besserer Vorschlag“ deinen ganzen Satz (nicht nur das geänderte Wort). Fragen oder Hinweise in „Anmerkung“.'],
    ['4. Ändere nichts in den Spalten Nr., Schlüssel, Deutsch und Übersetzung. Leere Zeilen sind in Ordnung: Was du nicht schaffst, lässt du einfach leer.'],
    [F('Wichtig beim Übersetzen')],
    ['• Anrede: ' + du + ' (' + ANREDE[l] + '). Die App spricht die Menschen freundlich und respektvoll an.'],
    ['• Deutsche Amtsbegriffe in Klammern bleiben auf Deutsch, zum Beispiel „(Wohngeld)“ oder „(Jobcenter)“. So können die Menschen sie beim Amt nennen.'],
    ['• Platzhalter in geschweiften Klammern wie {n}, {name} oder {datum} bitte genau so lassen. Dort setzt die App später Zahlen oder Namen ein.'],
    ['• Einfache, kurze Sätze. Viele Nutzer haben wenig Erfahrung mit Ämtern.'],
    ['• Bei Fristen und Beträgen genau prüfen: Stimmt die Zahl, stimmt „bis“, „innerhalb von“, „spätestens“?'],
    [F('Rückgabe')],
    ['Speichere die Datei (Name bitte nicht ändern) und schicke sie per E-Mail an die Person zurück, die sie dir geschickt hat. Deine Vorschläge werden geprüft und dann in die App übernommen. Persönliche Daten brauchst du nicht einzutragen.'],
    [],
    [T('SoLo – translation review: ' + EN_NAME[l])],
    [F('What is this about?')],
    ['SoLo is a free app. It shows people which social benefits (for example housing benefit “Wohngeld”, child supplement “Kinderzuschlag”, long-term care “Pflege”) they may be entitled to in Germany, and helps with letters from authorities. The texts were machine-translated. Please check whether the translation is correct and easy to understand. Thank you for your help!'],
    [F('How to fill in (about 1–2 hours)')],
    ['1. Open the sheet “' + TEIL1 + '” (' + n1 + ' rows). These are the most important texts: deadlines, rights, amounts of money. Part 2 (“' + TEIL2 + '”, ' + n2 + ' rows) is optional.'],
    ['2. For each row read “Deutsch” (German) and “Übersetzung” (translation). In “Passt? (ja/nein)” enter: ja = correct and clear, nein = wrong or hard to understand.'],
    ['3. If “nein”: write your complete sentence in “Besserer Vorschlag” (better suggestion), not just the changed word. Questions or remarks go into “Anmerkung” (comment).'],
    ['4. Do not change the columns Nr., Schlüssel, Deutsch and Übersetzung. Empty rows are fine: just leave out what you cannot do.'],
    [F('Important when translating')],
    ['• Form of address: ' + duEn + ' (' + ANREDE[l] + '). The app addresses people in a friendly and respectful way.'],
    ['• German official terms in brackets stay in German, e.g. “(Wohngeld)” or “(Jobcenter)”, so people can name them at the office.'],
    ['• Keep placeholders in curly brackets such as {n}, {name} or {datum} exactly as they are. The app fills in numbers or names there.'],
    ['• Simple, short sentences. Many users have little experience with authorities.'],
    ['• Check deadlines and amounts carefully: is the number right, and “until”, “within”, “at the latest”?'],
    [F('Return')],
    ['Save the file (please keep the file name) and send it back by e-mail to the person who sent it to you. Your suggestions will be reviewed and then added to the app. You do not need to enter any personal data.']
  ].map((r) => r.map((c) => (typeof c === 'string' ? { v: c, s: 'normal' } : c)));
}

function blatt(name, liste, l) {
  const rtl = RTL.includes(l);
  const z = [SPALTEN].concat(liste.map((r) => [r.nr, r.w, r.bereich, r.k, r.de, { v: r.ue, s: rtl ? 'textRtl' : 'text' },
    { v: '', s: 'feld' }, { v: '', s: rtl ? 'feldRtl' : 'feld' }, { v: '', s: 'feld' }]));
  return { name, zeilen: z, kopf: true, breiten: [6, 6, 20, 22, 55, 55, 10, 55, 30], auswahl: [{ spalte: 6, werte: ['ja', 'nein'] }] };
}

function stand() {
  let c = '';
  try { c = execSync('git rev-parse --short HEAD', { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch (e) { /* ohne git */ }
  return (process.env.STAND_DATUM || new Date().toISOString().slice(0, 10)) + (c ? ' (' + c + ')' : '');
}

function paket(l, opts) {
  const o = opts || {};
  const n = o.teil1 || 300;
  const liste = zeilen(l);
  const t1 = liste.slice(0, n), t2 = liste.slice(n);
  const blaetter = [{ name: 'Anleitung', zeilen: anleitung(l, t1.length, t2.length, o.stand || stand()), breiten: [140] }, blatt(TEIL1, t1, l)];
  if (t2.length) blaetter.push(blatt(TEIL2, t2, l));
  return { datei: dateiName(l), buf: xlsxSchreiben(blaetter, { titel: 'SoLo Sprachpaket ' + l }), anzahl: [t1.length, t2.length], liste };
}

function main() {
  const a = process.argv.slice(2);
  const arg = (n, d) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : d; };
  const aus = arg('--aus', '/home/claude/sprachpakete');
  const sprachen = (arg('--sprachen', SPRACHEN.join(','))).split(',').filter(Boolean);
  const teil1 = Number(arg('--teil1', 300));
  const zip = arg('--zip', path.join(aus, 'SoLo-Sprachpakete.zip'));
  sprachen.forEach((l) => { if (!SPRACHEN.includes(l)) throw new Error('Unbekannte Sprache: ' + l + ' (bekannt: ' + SPRACHEN.join(', ') + ')'); });
  fs.mkdirSync(aus, { recursive: true });
  const st = stand(), inZip = [];
  console.log('Sprache | Teil 1 | Teil 2 | davon Wichtigkeit 1/2/3 | Datei');
  sprachen.forEach((l) => {
    const p = paket(l, { teil1, stand: st });
    fs.writeFileSync(path.join(aus, p.datei), p.buf);
    inZip.push({ name: p.datei, daten: p.buf });
    const w = [1, 2, 3].map((x) => p.liste.filter((r) => r.w === x).length).join('/');
    console.log(l + ' | ' + p.anzahl[0] + ' | ' + p.anzahl[1] + ' | ' + w + ' | ' + path.join(aus, p.datei));
  });
  if (zip && zip !== '-') { fs.writeFileSync(zip, zipPacken(inZip)); console.log('Zip: ' + zip); }
}

if (require.main === module) main();
module.exports = { SPRACHEN, SPALTEN, TEIL1, TEIL2, AUSGEBLENDET, zeilen, paket, wichtigkeit, texteStart, quelleDatei, dateiName };
