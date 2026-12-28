// Fehlerart „nach ‚Ja, eine andere Person‘ steht noch eine Angabe der alten Person da“, Marke [person-felder] (ernster Fund 28.12.2026: Geburtsname, Geburtsort, Geburtsland und Staatsangehörigkeit blieben, standen in den Anträgen und wurden nicht neu gefragt)
// Nach dem Wechsel stehen auf der Karte nur noch: Rolle, neuer Name, neues Geburtsdatum und die Anschrift des Haushalts (nicht die einer Person, die woanders lebt).
//   1. Jedes Feld, das der Code an einer Person kennt (Liste aus src/, nicht von Hand), bekommt eine Spur. Nach dem Wechsel ist sie nirgends in der Akte und nicht in der Weitergabe.
//   2. Alle Anträge ausgefüllt, jede Angabe der alten Person mit Spur: keine Spur in Vordruck, Blatt, Brief, Vorschlag, Weitergabe; Herkunft und Staatsangehörigkeit werden neu gefragt.
//   3. Dasselbe mit zwei verschiedenen alten Personen (andere Daten, Beträge, Ja/Nein): danach ist alles genau gleich. So fallen auch Angaben auf, die keine Spur tragen können.
//   4. Was von der Staatsangehörigkeit abhängt (Aufenthalt, Einreise, EU, Verpflichtungserklärung), bleibt auch außerhalb der Karte nicht stehen.
// Für dich, Partner, Kind (auch woanders), andere Person. a.vorWechsel (aufgehoben für den Fehltipp) wird hier nicht betrachtet, dafür: test/test-fehltipp.js.  Aufruf: node test/test-person-felder.js
'use strict';
const fs = require('fs'), path = require('path'), SRC = path.join(__dirname, '../src'), src = (n) => require(path.join(SRC, n)), { zufall } = require('./fragen-lauf.js');
const A = src('akte.js'), Z = src('akte-auszug.js'), PS = src('personen-stand.js'), N = src('akte-anlagen.js'), FB = src('fragen-bekannt.js'); global.Akte = A; global.PersonenStand = PS; global.AkteAnlagen = N;
const { TAB, start, ordne, kopie, J, TAG, p } = require('./alle-antraege.js');
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; if (rot < 40) console.log('FAIL [person-felder] ' + t + (info === undefined ? '' : ' -> ' + J(info).slice(0, 600))); } };
const alle = (a) => { TAB.forEach((T) => T.auf(a)); return a; }, SPUR = /Spur[A-Z]\w*/g, spuren = (x) => [...new Set((typeof x === 'string' ? x : J(x)).match(SPUR) || [])], ohne = (a) => { const b = kopie(a); delete b.vorWechsel; return b; };
const ORT = ['str', 'nr', 'plz', 'ort', 'wohnland'], HERKUNFT = ['geburtsname', 'geburtsort', 'geburtsland', 'staat'], BLEIBT = ['id', 'rolle', 'vor', 'nach', 'geb', 'lebtWoanders', 'jn', 'mensch', 'hiess', 'ekFuer'].concat(ORT); // mensch, hiess, ekFuer: SoLos Merker, für wen Einkommen gilt (nur der neue Mensch, unten geprüft)
const WEGE = { 'Fragen-Tabelle': (a, i) => TAB.find((T) => T.frage).frage.setz({ a, tag: TAG, i, p: a.personen[i], x: { id: 'personGewechselt', person: i } }, 'ja'), 'Jobcenter, weitere Anlagen': (a, i) => N.dieselbePerson(a, i, false), 'Konto und Nummern': (a, i) => PS.entscheide(a, a.personen[i].id, false, null, null) };
const WER = [['du', 0], ['Partner', 1], ['Kind', 2], ['andere Person', 3], ['Kind, das woanders lebt', 4]];
const haushalt = () => { const a = start(); a.personen.push(p('andere', 'Olga', '05.06.1950'), p('kind', 'Nora', '03.02.2015', { lebtWoanders: true })); return A.kennungen(a); }, NEU = { vor: 'Xaver', nach: 'Anders', geb: '17.11.2003' };
// ---------- 1. Feldliste aus dem Code ----------
const dateien = (d) => [].concat(...fs.readdirSync(d, { withFileTypes: true }).map((f) => (f.isDirectory() ? dateien(path.join(d, f.name)) : /\.js$/.test(f.name) ? [path.join(d, f.name)] : []))), FELD = {};
dateien(SRC).forEach((f) => { const t = fs.readFileSync(f, 'utf8'); for (const m of t.matchAll(/(?:\b(?:p|ich|kind|partner|person)|\bpersonen\[[^\]]{1,20}\]|\bich\(a\))\.([a-z]\w*)\b(\s*\|\|\s*(?:\{\}|\[\])|\.(?!length)[a-z]|\[)?/g)) if (Z.erlaubt(m[1]) || Z.NIE.includes(m[1])) FELD[m[1]] = FELD[m[1]] || !!m[2]; }); // true = Liste oder Gruppe
ck('Feldliste gefunden, mit den bekannten Feldern', Object.keys(FELD).length > 80 && HERKUNFT.concat(ORT, ['tel', 'kasse', 'familienstand', 'kg', 'kiz', 'uvg', 'kgEu', 'asl']).every((k) => k in FELD), Object.keys(FELD).length);
WER.forEach(([wer, i]) => Object.keys(WEGE).forEach((weg) => {
  const a = haushalt(), q = a.personen[i], t = wer + ', ' + weg + ': '; alle(a); Object.assign(q, NEU); Object.keys(FELD).forEach((k) => { if (BLEIBT.includes(k) && !ORT.includes(k)) return; const s = 'Spur' + k[0].toUpperCase() + k.slice(1); q[k] = FELD[k] ? { angabe: s } : s; }); q.jn = Object.assign({}, q.jn, { kur: 'SpurJn' });
  WEGE[weg](a, i); const b = ohne(a), c = b.personen[i], haus = !c.lebtWoanders, erlaubt = haus ? ORT.map((k) => 'Spur' + k[0].toUpperCase() + k.slice(1)) : [];
  ck(t + 'keine alte Angabe mehr in der Akte', !spuren(b).filter((x) => !erlaubt.includes(x)).length, spuren(b).filter((x) => !erlaubt.includes(x))); ck(t + (haus ? 'Anschrift des Haushalts bleibt' : 'Anschrift der alten Person weg'), ORT.every((k) => haus === (k in c)), ORT.filter((k) => k in c));
  ck(t + 'nur Rolle, neuer Name, Geburtsdatum und Anschrift auf der Karte', Object.keys(c).every((k) => BLEIBT.includes(k) || J(c[k]) === '{}') && ['vor', 'nach', 'geb'].every((k) => c[k] === NEU[k]) && !JSON.stringify([c.hiess, c.ekFuer]).match(/Mira|Jan|Leo|Olga|Nora/), c);
  ck(t + 'nicht in der Weitergabe', !spuren(Z.auszug(kopie(a), true, true)).filter((x) => !erlaubt.includes(x)).length, spuren(Z.auszug(kopie(a), true, true)));
}));
// ---------- 2. und 3. Alle Anträge ausgefüllt ----------
const FREI = { Muster: 1, Beispiel: 1, Demir: 1, Kowalski: 1 };
// Ausgenommen: keinWohnsitz (gehört zur Anschrift des Haushalts), geheim (Schutz, bleibt mit Absicht, bis es jemand selbst ändert).
// Alte Person mit Spuren (Texte) und je Fassung anderen Daten, Beträgen, Ja/Nein
function praege(q, f) {
  let nr = 0; const spur = (k) => 'Spur' + 'AB'[f] + k + (nr++); // nur Buchstaben und Ziffern, sieht aus wie ein Name
  (function g(o) { Object.keys(o).forEach((k) => { const v = o[k]; if (/^(id|rolle|vor|nach|geb|mensch|hiess|ekFuer|elternteil|lebtWoanders|_auto|keinWohnsitz|geheim)$/.test(k) || (o === q && ORT.includes(k))) return; if (v && typeof v === 'object') return g(v); if (typeof v !== 'string') return; if (FREI[v]) o[k] = spur(k); else if (!f) return; else if (/^\d+,\d\d$/.test(v)) o[k] = '7' + v; else if (/^\d\d\.\d\d\.\d{4}$/.test(v)) o[k] = (v.slice(0, 2) === '11' ? '12' : '11') + v.slice(2); else if (v === 'ja' || v === 'nein') o[k] = v === 'ja' ? 'nein' : 'ja'; }); })(q);
  Object.assign(q, { geburtsname: spur('Name'), geburtsort: spur('Ort'), geburtsland: spur('Land'), staat: spur('Staat'), tel: ['0151 7000001', '0151 7000002'][f], kasse: spur('Kasse') });
}
const voll = (saat, staat) => { const a = haushalt(); if (staat) a.personen.forEach((q) => { q.staat = staat; }); TAB.forEach((T, t) => T.fuelle(a, zufall(saat + t * 31))); return alle(alle(a)); };
const sicht = (a, i) => ({ druck: TAB.map((T) => ordne(T.druck(a))), roh: TAB.map((T) => ordne(T.roh(a))), fragt: TAB.map((T) => ordne(T.fragt(kopie(a)).map((x) => [x.id, x.person, x.wer, x.grund]))), vorschlag: ['kindergeld', 'kinderzuschlag', 'wohngeld', 'sozialhilfe', 'unterhaltsvorschuss', 'bildung', 'elterngeld', 'bafoeg'].map((id) => { try { return J(FB.vorschlaege({ a: kopie(a), privat: { personen: {} }, tag: TAG, land: 'BY', i, p: a.personen[i], x: {} }, id, 'aus')); } catch (_) { return ''; } }), weitergabe: [J(Z.auszug(kopie(a), true, true))] });
let vorher = 0, gefragt = {};
const VOLL = [voll(4711), voll(815, 'türkisch')]; VOLL.forEach((v, r) => { WER.forEach(([wer, i]) => Object.keys(WEGE).forEach((weg, w) => {
  if (w !== (i + r) % 3) return; const t = 'Haushalt ' + (r + 1) + ', ' + wer + ', ' + weg + ': ';
  const s = [0, 1].map((f) => { const a = kopie(v); praege(a.personen[i], f); if (f === 0) vorher += spuren(sicht(a, i)).length; Object.assign(a.personen[i], NEU); WEGE[weg](a, i); alle(a); return ohne(a); }), u = s.map((a) => sicht(a, i));
  s.forEach((a, f) => { ck(t + 'keine Spur in der Akte', !spuren(a).length, spuren(a)); Object.keys(u[f]).forEach((k) => u[f][k].forEach((x, j) => ck(t + 'keine Spur, ' + k + ' ' + (TAB[j] || {}).name, !spuren(x).length, spuren(x)))); });
  Object.keys(u[0]).forEach((k) => u[0][k].forEach((x, j) => ck(t + 'gleich, egal was die alte Person geantwortet hatte: ' + k + ' ' + (TAB[j] || {}).name, J(x) === J(u[1][k][j]), typeof x === 'string' ? '' : [x.filter((y) => !u[1][k][j].includes(y)).slice(0, 3), u[1][k][j].filter((y) => !x.includes(y)).slice(0, 3)])));
  u[0].fragt.forEach((l) => l.map((x) => JSON.parse(x)).forEach((x) => { if (x[1] === i) (gefragt[wer] = gefragt[wer] || {})[x[0]] = true; }));
})); });
// ---------- 4. Angaben, die an der Staatsangehörigkeit hängen ----------
{ const v = VOLL[1], ART = /^(aufenthalt|aufenthaltDauer|titel|einreise|einreiseWeiss|euStaat|staatFuer|kgEu|staat|asylblg|duldung|spaetaussiedler|dritterZahlt)$/; v.wg = Object.assign(v.wg || {}, { dritterZahlt: 'ja' });
  // Fundstellen der alten Person: auf ihrer Karte; bei dir auch, was der Antrag außerhalb der Karte über dich speichert (Unterhaltsvorschuss)
  const stellen = (o, i, wo) => [].concat(...Object.keys(o || {}).map((k) => { const x = o[k], w = wo + '.' + k; if (wo === '.personen' && +k !== i) return []; if (/^\.(uvg\.eltern|eg\.aussen|personenStand)$/.test(w) || (i && w === '.uvg.aufenthalt')) return []; return ART.test(k) ? [w] : x && typeof x === 'object' ? stellen(x, i, w) : []; }));
  let da = 0; WER.slice(0, 4).forEach(([wer, i]) => { const a = kopie(v), vor = stellen(a, i, ''); da += vor.length; Object.assign(a.personen[i], NEU); N.dieselbePerson(a, i, false); alle(a); ck(wer + ': nichts mehr zu Aufenthalt, Einreise, EU oder Verpflichtung', vor.length > 1 && !stellen(ohne(a), i, '').length, [vor, stellen(ohne(a), i, '')]); a.personen[i].staat = 'syrisch'; alle(a); ck(wer + ': auch nicht, wenn die neue Person keinen deutschen Pass hat', J(stellen(ohne(a), i, '')) === J(['.personen.' + i + '.staat']), stellen(ohne(a), i, '')); });
  ck('Gegenprobe: vorher standen solche Angaben da, auch außerhalb der Karte', da > 15 && !!(v.uvg || {}).aufenthalt, da); }
ck('Gegenprobe: vor dem Wechsel stehen viele Spuren in den Anträgen', vorher > 100, vorher);
WER.slice(0, 4).forEach(([wer]) => ['geburtsort', 'staat'].forEach((k) => ck(wer + ': „' + k + '“ wird neu gefragt', !!(gefragt[wer] || {})[k], Object.keys(gefragt[wer] || {}).slice(0, 40))));
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (person-felder)' : 'Andere Person auf der Karte: alle ' + n + ' Prüfungen bestanden (' + Object.keys(FELD).length + ' Felder aus dem Code, ' + vorher + ' Spuren vor dem Wechsel)'); process.exit(rot ? 1 : 0);
