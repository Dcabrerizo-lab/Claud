// Hilfe für die Tests der Fragen-Tabellen Pflegegrad, Ausweis, BAföG: gemeinsame Fragen (src/fragen/gemeinsam.js, solange sie fehlt: kleine Ersatztabelle) und Zufallsantworten für Listen, „Weiß ich nicht“ und „Nein, keine“.
'use strict';
const fs = require('fs'), path = require('path'), datei = path.join(__dirname, '../src/fragen/gemeinsam.js');
const feld = (id, art, mehr) => Object.assign({ art, text: 'Ersatzfrage ' + id, lies: (k) => k.p[id], setz: (k, v) => { k.p[id] = v; } }, mehr);
const ersatz = { seiten: { person: { titel: 'Person' }, familie: { titel: 'Familie' } }, fragen: { vor: feld('vor', 'text'), nach: feld('nach', 'text'), geburtsort: feld('geburtsort', 'text'), familienstand: feld('familienstand', 'wahl', { wahl: ['ledig', 'verheiratet', 'verwitwet', 'eingetragen', 'getrennt', 'geschieden', 'aufgehoben'].map((x) => [x, x]) }), staat: feld('staat', 'text', { zufall: (k, z) => z.aus(['deutsch', 'türkisch']) }), geb: feld('geb', 'datum') }, hand: {}, gruende: {} };
const gemeinsam = () => (fs.existsSync(datei) ? require(datei) : ersatz);
// Antworten, die der gemeinsame Prüfer nicht kennt: höchstens max Zeilen, leere Liste („leer“), „weiß ich nicht“, freie Felder
const wert = (v, k) => (typeof v === 'function' ? v(k) : v), zwei = (n) => String(n).padStart(2, '0');
function einzeln(q, k, z) {
  if (q.weiss && z() < 0.2) return 'weiss'; if (q.frei && z() < 0.3) return undefined; if (q.zufall) return q.zufall(k, z);
  if (q.art === 'jn') return z.aus(['ja', 'nein']); if (q.art === 'wahl' || q.art === 'person') return z.aus(wert(q.wahl, k))[0];
  if (q.art === 'mehr') { const w = wert(q.wahl, k).map((y) => y[0]).filter((y) => y !== 'Keine'), l = w.filter(() => z() < 0.4); return l.length ? l : [z.aus(w)]; }
  if (q.art === 'datum') return zwei(z.zahl(1, 28)) + '.' + zwei(z.zahl(1, 12)) + '.' + z.zahl(1965, 2026); if (q.art === 'monat') return zwei(z.zahl(1, 12)) + '.' + z.zahl(2024, 2027);
  if (q.art === 'betrag') return z.zahl(10, 2500) + ',' + zwei(z.zahl(0, 99)); if (q.art === 'zahl') return String(z.zahl(1, 9));
  if (q.art === 'liste') return zeilen(q, k, z); return z.aus(['Muster', 'Beispiel', 'Demir', 'Kowalski']);
}
function zeilen(q, k, z) {
  if (q.leer && z() < 0.35) return []; const l = [];
  for (let n = z.zahl(1, Math.min(q.max || 3, 3)); n; n--) { const e = {}; Object.keys(q.felder).forEach((f) => { const kk = Object.assign({}, k, { eintrag: e }); if (!q.felder[f].wenn || q.felder[f].wenn(kk)) { const v = einzeln(q.felder[f], kk, z); if (v !== undefined) e[f] = v; } }); l.push(e); } return l;
}
// Tabelle für den Prüfer: Listen und „Weiß ich nicht“ bekommen eine Zufallsantwort; die Tabelle selbst bleibt unverändert
function tabelle(T) { const n = Object.assign({}, T, { fragen: {} }); Object.keys(T.fragen).forEach((id) => { const q = T.fragen[id]; n.fragen[id] = q.zufall || !(q.art === 'liste' || q.weiss) ? q : Object.assign({}, q, { zufall: (k, z) => einzeln(q, k, z) }); }); return n; }
// Alle Beschriftungen einer Tabelle für einen Zusammenhang k: [[Ort, Text]] (Unterfragen, Auswahl, Seiten, Hand, Gründe)
function texte(T, k) {
  const l = [], dazu = (o, t) => { if (t !== undefined) l.push([o, t]); };
  const frage = (id, q, kk) => { let w = []; dazu(id, wert(q.text, kk)); dazu(id + '.hilfe', wert(q.hilfe, kk) || undefined); try { w = wert(q.wahl, kk) || []; } catch (e) { l.push([id, 'Fehler: ' + e.message + ' undefined']); } w.forEach((x) => { dazu(id + '.' + x[0], x[1]); dazu(id + '.' + x[0], x[2]); }); Object.keys(q.felder || {}).forEach((f) => frage(id + '/' + f, q.felder[f], Object.assign({}, kk, { eintrag: {} }))); };
  Object.keys(T.fragen).forEach((id) => frage(id, T.fragen[id], k)); Object.keys(T.seiten).forEach((s) => { dazu(s, wert(T.seiten[s].titel, k)); dazu(s, T.seiten[s].hilfe || undefined); }); Object.keys(T.gruende).forEach((s) => dazu(s, wert(T.gruende[s], k))); Object.keys(T.hand).forEach((h) => dazu(h, typeof T.hand[h] === 'function' ? undefined : T.hand[h])); return l;
}
// Fragetext jeder Frage in einem festen Musterfall (Kind Leo, Elternteil Ali) für die Vergleichsliste test/fragen-wortlaut-ausbildung.json
function wortlaut(T) {
  const pg = { schreibt: 'betreuer', wo: 'zuhause' }, a = { personen: [{ id: 'p1', rolle: 'ich', vor: 'Mira', geb: '04.05.1980', jn: {}, baf: { will: 'nein' } }, { id: 'p2', rolle: 'kind', vor: 'Leo', geb: '05.06.2007', jn: {}, pg, sb: {}, baf: { will: 'bafoeg', schonBeantragt: 'nein', bwzVon: '02.2027', bwzBis: '07.2027', e1: { lage: 'aussen', vor: 'Ali' }, e2: { lage: 'aussen', vor: 'Ali' }, ehe: { lage: 'aussen', vor: 'Ali' } } }, { id: 'p3', rolle: 'kind', vor: 'Ida', jn: {} }] };
  const k = { a, tag: '2026-12-25', land: 'BY', i: 1, p: a.personen[1], x: { bei: 'e1', wen: 2 }, name: 'Leo', namen: (j) => a.personen[j].vor, eintrag: {} }, l = {}; [T.fragen, T.freiwillig || {}].forEach((F) => Object.keys(F).forEach((id) => { l[id] = wert(F[id].text, k); })); return l;
}
// Jede Frage steht mit ihrem heutigen Text in der Vergleichsliste → [Abweichungen]
function gegenVordruck(T) { const L = require('./fragen-wortlaut-ausbildung.json')[T.antrag], w = wortlaut(T); return Object.keys(w).filter((id) => !L[id] || !L[id].vordruck || !L[id].bedeutung || L[id].frage !== w[id]).concat(Object.keys(L).filter((id) => !w[id])); }
module.exports = { gemeinsam, tabelle, texte, wortlaut, gegenVordruck };
