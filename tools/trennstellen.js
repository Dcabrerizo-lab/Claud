// Weiche Trennstellen für lange deutsche Wörter in Überschriften (Prüfbibliothek Oberfläche 12.12.2026, de-320: „Wohnberechtigungsschein“,
// „Grundsicherungsgeld“, „Vollstreckungsbescheid“ brachen mitten im Wort ohne Trennstrich).
// Warum nicht nur `hyphens: auto`: Das braucht ein Silbentrenn-Wörterbuch im Browser. Chrome auf Windows/Linux lädt es erst nach, die
// Android-WebView nutzt das des Systems, der Prüf-Browser hat je nach Version keins – das Ergebnis ist nicht auf allen Zielgeräten gleich
// und im Test nicht verlässlich messbar. Weiche Trennzeichen (U+00AD, &shy;) beachten Chrome/Android-WebView, Safari/WKWebView und
// Firefox gleich (mit `hyphens: manual` und `auto`).
// Dieses Werkzeug läuft beim Bauen (scripts/build.js): Es sucht in allen deutschen Texten Wörter ab MIN Buchstaben und zerlegt sie mit dem
// Hunspell-Wörterbuch (dictionary-de, schon für tools/freigabe/rechtschreibung.js im Repo) in Wortteile. Getrennt wird nur an
// Wortfugen (Grund·sicherungs·geld) und nach Vorsilben (Ver·sicherung), nie mitten in einer Silbe. Zweideutige Fugen
// (Arbeit|samt oder Arbeits|amt, Text|erkennung oder Texter|kennung) fallen weg: Lieber keine Trennstelle als eine falsche.
// Ergebnis: Tabelle „Wort mit · an den Trennstellen“, in src/trennung.js eingesetzt (Marke /*TRENNSTELLEN*/).
// Aufruf zum Ansehen: node tools/trennstellen.js [Wort …]  (ohne Wort: Tabelle der App-Texte ausgeben)
'use strict';
const fs = require('fs');
const path = require('path');

const WURZEL = path.join(__dirname, '..');
const MIN = 10; // kürzere Wörter passen auch bei 320 px und großer Schrift in eine Zeile
const KURZ = new Set(['Tag', 'Amt', 'Job', 'Ort', 'Rad', 'Box', 'Tür', 'Rat', 'Weg', 'Bad', 'Ruf', 'Tal', 'Zug', 'Arm', 'Bus', 'Eis', 'Not', 'Ohr', 'Uhr', 'Ehe', 'Gas', 'Kur', 'Mut', 'Rot', 'See', 'Tee', 'Tod', 'Bau', 'Kauf', 'Kind', 'Haus', 'Fall', 'Satz', 'Bild', 'Teil', 'Zeit', 'Ziel', 'Geld', 'Heim', 'Brief', 'Plan', 'Kosten', 'Recht']);
const FUGEN = ['s', 'es', 'n', 'en'];
// Vorsilben: nur am Wortanfang bzw. Teilanfang, Rest mindestens 6 Buchstaben und selbst ein bekanntes Wort (Ver·sicherung, Be·hinderung)
const VOR = ['ver', 'zer', 'ent', 'emp', 'be', 'er', 'ge', 'un', 'miss'];
// Wortteile, die keine eigenen Wörter sind, obwohl das Wörterbuch sie kennt (Partizip-Endungen: „beilieg|enden“, „schwank|endes“)
const NIE = new Set(['ion', 'ions', 'ionen', 'ität', 'ismus', 'ens', 'ern', 'ung', 'ungen', 'lich', 'keit', 'heit', 'euer', 'ach', 'bean', 'verb']);
// Endungen, die auch Wörter sind (Ende): nur nach einem Hauptwort (Jahres|ende), nicht nach einem Verbstamm (beilieg|enden)
const ENDUNG = new Set(['ende', 'enden', 'endes', 'ender', 'endem']);
// Wortteile aus drei Buchstaben am Wortanfang: Hauptwort oder eine dieser Partikeln (nicht „Zus|ammen“, „Ums|tand“, „Ins|tand“)
const PARTIKEL = new Set(['aus', 'auf', 'ein', 'mit', 'vor', 'bei', 'weg', 'all']);
const VOKAL = /^[aeiouäöü]/i;

let spell = null;
function woerterbuch() {
  if (spell) return spell;
  const nspell = require('nspell');
  const d = path.join(WURZEL, 'node_modules', 'dictionary-de');
  spell = nspell({ aff: fs.readFileSync(path.join(d, 'index.aff')), dic: fs.readFileSync(path.join(d, 'index.dic')) });
  return spell;
}
const gross = (w) => w.charAt(0).toUpperCase() + w.slice(1);
// Hauptwort: groß geschrieben bekannt, klein nicht (Hunspell kennt jedes Wort auch groß am Satzanfang)
function nomen(t) { const sp = woerterbuch(), k = t.toLowerCase(); return t.length >= 3 && sp.correct(gross(k)) && !sp.correct(k); }
// Kern eines linken Teils ohne Fugen-s/-n/-es/-en (oder der Teil selbst)
function kerne(t) { return [t].concat(FUGEN.filter((f) => t.toLowerCase().endsWith(f) && t.length - f.length >= 3).map((f) => t.slice(0, t.length - f.length))); }
// Eine Fuge zwischen links und rechts ist glaubhaft (Zerlegung ist sonst zu frei: „Übern|achtungen“, „Studier|enden“, „Zus|ammen“)
function fugeOk(links, rechts, amAnfang, wort) {
  if (amAnfang && links.length === 3 && !PARTIKEL.has(links.toLowerCase()) && !nomen(links) && !KURZ.has(gross(links))) return false;
  if (ENDUNG.has(rechts.toLowerCase())) return /^[A-ZÄÖÜ]/.test(wort) && links.length >= 5 && kerne(links).some(nomen); // Wochen|ende; nicht „bild|ende“, „schwank|endes“
  // Rechter Teil beginnt mit Selbstlaut: nur nach einem Hauptwort (Haus|arzt, Arbeits|erlaubnis) oder bekannten Wort ab 5 Buchstaben (behinderten|ausweis), rechts mindestens 5 Buchstaben
  if (VOKAL.test(rechts)) return links.length >= 4 && rechts.length >= 5 && (kerne(links).some(nomen) || (links.length >= 5 && bekannt(links)));
  return true;
}
const bekanntCache = new Map();
function bekannt(w) {
  if (bekanntCache.has(w)) return bekanntCache.get(w);
  const sp = woerterbuch();
  const k = w.toLowerCase();
  const r = w.length >= 3 && !NIE.has(k) && (sp.correct(w) || sp.correct(k) || sp.correct(gross(k)));
  bekanntCache.set(w, r);
  return r;
}
// Teil links einer Fuge: bekannt, mit Fugen-s/-n/-es/-en, oder ohne End-e (Schul|buch)
function teilLinks(t) {
  if (t.length < 3) return false;
  if (NIE.has(t.toLowerCase())) return false; // auch nicht über Fugen-n (Bea|n → „Bean|tragen“) oder End-e
  if (bekannt(t) || bekannt(t + 'e')) return true;
  return FUGEN.some((f) => t.toLowerCase().endsWith(f) && t.length - f.length >= 3 && bekannt(t.slice(0, t.length - f.length)));
}
// Letzter Teil: bekannt; drei Buchstaben nur aus KURZ (sonst „Behr|öde“)
function teilEnde(t) { return t.length >= 4 ? bekannt(t) : KURZ.has(gross(t)); }

// Alle Zerlegungen eines Wortes in Teile (Liste von Fugen-Positionen), höchstens 6 Teile
function zerlegungen(w) {
  const memo = new Map();
  function ab(i, n) { // Zerlegungen von w.slice(i) als Listen von Positionen (absolut), [] = Rest ist ein Teil
    const key = i + '|' + n;
    if (memo.has(key)) return memo.get(key);
    const out = [];
    const rest = w.slice(i);
    if (i > 0 && teilEnde(rest)) out.push([]);
    if (n < 6) {
      for (let j = i + 3; j <= w.length - 3; j++) {
        const t = w.slice(i, j);
        const ok = teilLinks(t) && (i === 0 || t.length >= 4 || KURZ.has(gross(t)));
        if (!ok) continue;
        ab(j, n + 1).forEach((z) => out.push([j].concat(z)));
      }
    }
    memo.set(key, out);
    return out;
  }
  return ab(0, 0).filter((z) => z.length);
}

// Trennstellen eines Wortes (Positionen, nach denen getrennt werden darf)
function stellen(w) {
  if (w.length < MIN || !/^[A-Za-zÄÖÜäöüß]+$/.test(w)) return [];
  const alle = new Set(), roh = new Set(), zl = zerlegungen(w);
  // Jede Fuge (auch unglaubhafte) zählt für die Zweideutigkeit (Arbeit|samt neben Arbeits|amt: beide weg)
  zl.forEach((z) => z.forEach((p) => roh.add(p)));
  // Vorsilbe am Wortanfang (zählt bei der Zweideutigkeit mit: liegt eine Fuge höchstens 2 Buchstaben daneben, fallen beide weg; „Verb“ steht in NIE, darum „Ver|braucher“)
  const k = w.toLowerCase(), vor = [];
  VOR.forEach((v) => { if (k.startsWith(v) && w.length - v.length >= 6 && !VOKAL.test(w.slice(v.length)) && (bekannt(w.slice(v.length)) || zerlegungen(gross(w.slice(v.length))).length)) vor.push(v.length); });
  const rohListe = [...new Set([...roh].concat(vor))];
  const zweideutig = (p) => rohListe.some((q) => q !== p && Math.abs(q - p) <= 2);
  // Glaubhafte Fuge → Trennstelle, aber nur aus einer Zerlegung ohne zweideutige Fuge (sonst ist die ganze Zerlegung fraglich:
  // „Kran|kent|rans|port“ neben „Kranken|transport“ → keine Stelle „Kran|“). Bei Zweifel keine Trennstelle.
  zl.filter((z) => !z.some(zweideutig)).forEach((z) => z.forEach((p, n) => {
    if (fugeOk(w.slice(n ? z[n - 1] : 0, p), w.slice(p, n + 1 < z.length ? z[n + 1] : w.length), n === 0, w)) alle.add(p);
  }));
  vor.forEach((p) => alle.add(p));
  let ok = [...alle].filter((p) => !zweideutig(p)).sort((a, b) => a - b);
  // Vorsilbe in einem Teil (Arbeits·un·fähigkeit, Früh·er·kennung): je Teil ab 8 Buchstaben einmal prüfen
  const grenzen = [0].concat(ok, [w.length]);
  const dazu = [];
  for (let i = 0; i + 1 < grenzen.length; i++) {
    const a = grenzen[i], b = grenzen[i + 1], teil = w.slice(a, b).toLowerCase();
    if (a === 0) continue;
    VOR.forEach((v) => { if (teil.startsWith(v) && teil.length - v.length >= 6 && !VOKAL.test(teil.slice(v.length)) && bekannt(teil.slice(v.length)) && !ok.includes(a + v.length)) dazu.push(a + v.length); });
  }
  ok = ok.concat(dazu).sort((a, b) => a - b);
  // Mindestens 3 Buchstaben vor und nach jeder Trennstelle
  return ok.filter((p) => p >= 3 && w.length - p >= 3);
}

const trennen = (w, zeichen) => { const s = stellen(w); let r = '', a = 0; s.forEach((p) => { r += w.slice(a, p) + zeichen; a = p; }); return r + w.slice(a); };

// Wörter aus Texten (Objekte, Felder, Zeichenketten): Buchstabenfolgen ab MIN, ohne CamelCase (Programmnamen) und Abkürzungen
function woerterAus(texte) {
  const w = new Set();
  const lauf = (x) => {
    if (x == null) return;
    if (typeof x === 'string') { for (const m of x.matchAll(/[A-Za-zÄÖÜäöüß]+/g)) { const t = m[0]; if (t.length >= MIN && !/[a-zäöüß][A-ZÄÖÜ]/.test(t) && !/^[A-ZÄÖÜ]{2}/.test(t)) w.add(t); } return; }
    if (Array.isArray(x)) { x.forEach(lauf); return; }
    if (typeof x === 'object') Object.values(x).forEach(lauf);
  };
  lauf(texte);
  return w;
}

// Tabelle für src/trennung.js: Zeichenkette „Wort·mit·Stellen Wort·…“ (nur Wörter mit mindestens einer Stelle), sortiert
const CACHE = path.join(WURZEL, 'node_modules', '.cache', 'solo-trennstellen.json');
function tabelle(texte) {
  const woerter = [...woerterAus(texte)].sort();
  const schluessel = require('crypto').createHash('sha256').update(fs.readFileSync(__filename)).update(woerter.join(' ')).digest('hex');
  try { const c = JSON.parse(fs.readFileSync(CACHE, 'utf8')); if (c.schluessel === schluessel) return c.tabelle; } catch (e) { /* neu rechnen */ }
  const t = woerter.map((w) => trennen(w, '·')).filter((x) => x.includes('·')).join(' ');
  try { fs.mkdirSync(path.dirname(CACHE), { recursive: true }); fs.writeFileSync(CACHE, JSON.stringify({ schluessel, tabelle: t })); } catch (e) { /* ohne Zwischenspeicher */ }
  return t;
}

module.exports = { MIN, stellen, trennen, tabelle, woerterAus };

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args.length) args.forEach((w) => console.log(trennen(w, '·')));
  else {
    const dateien = [];
    (function lauf(d) { fs.readdirSync(d, { withFileTypes: true }).forEach((e) => { const p = path.join(d, e.name); if (e.isDirectory()) lauf(p); else if (/(^|\/)(de|einfach)\.json$/.test(p) || /lang\/(einfach|sie)\//.test(p)) dateien.push(p); }); })(path.join(WURZEL, 'src', 'lang'));
    const t = tabelle(dateien.map((f) => JSON.parse(fs.readFileSync(f, 'utf8'))));
    console.log(t.split(' ').join('\n'));
    console.error(t.split(' ').length + ' Wörter, ' + t.length + ' Zeichen');
  }
}
