// [stat-beratung] „Beratung abschließen“ (src/stat-beratung.js) mit der Statistik (src/statistik.js), Rechenteil: Zeilen ohne Namen, Prüfen, Vorschläge, Themen der Stelle,
// Summen für die Leitung (nie Zeilen, kleine Monate nur als Zahl), „unter 3“ ohne Rückrechnung, Zeiträume, CSV, alte und kaputte Daten.
'use strict';
const S = require('../src/statistik.js'), B = require('../src/stat-beratung.js'), R = require('../src/rules.js'), { zufall } = require('./zufall.js');
let n = 0, f = 0; const ck = (t, c, x) => { n++; if (!c) { f++; console.log('FAIL [stat-beratung] ' + t + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 500))); } };
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b), Z = (m, t, d, a, p) => ({ m, t: t.sort(), d, a: a || '', p: p || '' });
const basis = (b, t) => Object.assign({ v: 2, an: true, g: 'abcdef01', m: {}, b }, t ? { t } : null);

// ---------- Zeilen ----------
const gut = Z('2026-12', ['wo', 'an'], 45, 'a25', 't');
ck('gute Zeile bleibt, nur Monat, Themen, Dauer, Alter, Art', gleich(Object.keys(B.zeile(gut)), ['m', 't', 'd', 'a', 'p']) && gleich(B.zeile(gut), gut));
[['Name', { name: 'Erika' }], ['Fall', { id: 'v1' }], ['Tag', { m: '2026-12-13' }], ['Uhrzeit', { u: '10:15' }], ['Freitext als Thema', { t: ['Miete Mustermann'] }], ['genaue Minuten', { d: 47 }], ['zu lang', { d: 605 }], ['negativ', { d: -5 }], ['genaues Alter', { a: '43' }], ['fremde Art', { p: 'x' }], ['Prototyp', { t: ['constructor'] }]]
  .forEach(([k, x]) => ck('abgewiesen: ' + k, B.zeile(Object.assign({}, gut, x)) === null && S.gueltig(basis([Object.assign({}, gut, x)])) === null));
ck('Dauer auf 5 Minuten', gleich([1, 7, 8, 47, 48, 0, 9999, 'x'].map(B.runden), [5, 5, 10, 45, 50, 0, 600, 0]));
ck('Altersgruppen an den Grenzen', gleich([0, 17, 18, 24, 25, 39, 40, 64, 65, 99, -1, NaN].map(B.gruppe), ['u18', 'u18', 'a18', 'a18', 'a25', 'a25', 'a40', 'a40', 'a65', 'a65', '', '']));
const zs = [Z('2026-12', ['wi'], 60), Z('2026-11', ['wo'], 30), Z('2026-12', ['an'], 15)];
ck('gespeicherte Reihenfolge verrät nichts: gleich, egal in welcher Folge gezählt', gleich(B.zeilen(zs), B.zeilen(zs.slice().reverse())));

// ---------- Vorschläge ----------
const ids = R.evaluate({ adults: 1 }).results.map((r) => r.id);
ck('jede Leistung hat ein Thema', ids.every((i) => B.THEMEN[B.LEISTUNG[i]]), ids.filter((i) => !B.THEMEN[B.LEISTUNG[i]]));
// Alle Antragsarten des Antragswegs: Einträge in ANTRAEGE und Zweitnamen in AUCH (src/antragsweg-app.js)
const aw = require('fs').readFileSync(require('path').join(__dirname, '../src/antragsweg-app.js'), 'utf8'), arten = [...new Set([...aw.matchAll(/\bANTRAEGE\.(\w+) = /g)].map((m) => m[1]).concat([...((aw.match(/var ANTRAEGE = \{([\s\S]*?)\n  \};/) || [])[1] || '').matchAll(/^    (\w+): \{/gm)].map((m) => m[1]), [...((aw.match(/var AUCH = \{([^}]*)\}/) || [])[1] || '').matchAll(/(\w+):/g)].map((m) => m[1])))];
ck('alle Antragsarten gefunden (auch ggeld, wba, anlagen, hlu)', arten.length >= 17 && ['ggeld', 'wba', 'anlagen', 'hlu', 'alg1', 'asylblg'].every((i) => arten.includes(i)), arten);
ck('jede Antragsart hat ein Thema', arten.every((i) => B.THEMEN[B.LEISTUNG[i]]), arten.filter((i) => !B.THEMEN[B.LEISTUNG[i]]));
ck('Weiterbewilligung und Anlagen zählen zum Jobcenter', gleich(B.vorschlag([['antrag', 'wba']], null, {}), ['jc', 'an']) && gleich(B.vorschlag([['antrag', 'anlagen']], null, {}), ['jc', 'an']));
ck('jede Briefart und jeder Widerspruch hat ein Thema', Object.keys(S.FEST.brief).every((k) => B.BRIEF[k] && B.BRIEF[k].every((c) => B.THEMEN[c])) && Object.keys(S.FEST.widerspruch).every((k) => B.WIDER[k] && B.WIDER[k].every((c) => B.THEMEN[c])));
ck('Vorschlag aus dem Benutzten', gleich(B.vorschlag([['brief', 'jc'], ['widerspruch', 'bs'], ['antrag', 'wohngeld'], ['pflege', '']], null, {}), ['jc', 'br', 'wi', 'wo', 'an', 'pf']));
ck('Gespeichertes nur, wenn sonst nichts auffiel', gleich(B.vorschlag([], { antraege: ['kiz'], pflege: true, wid: false }, {}), ['fa', 'an', 'pf']) && gleich(B.vorschlag([['brief', 'wg']], { antraege: ['kiz'], pflege: true }, {}), ['wo', 'br']));
ck('nichts benutzt: nichts geraten; ausgeblendetes Thema nicht vorgeschlagen', gleich(B.vorschlag([], { antraege: [] }, {}), []) && gleich(B.vorschlag([['antrag', 'wohngeld']], null, { weg: ['an'] }), ['wo']));

// ---------- Themen der Stelle ----------
const T = { eigen: [{ id: 'x00aa01', n: 'Mietschulden' }], name: { jc: 'Jobcenter' }, weg: ['rf'], aus: ['art'] };
ck('Themen: umbenannt, eigen, ausgeblendet', (() => { const l = B.themen(T); return l.find((x) => x.id === 'jc').n === 'Jobcenter' && l.find((x) => x.id === 'x00aa01').da && !l.find((x) => x.id === 'rf').da; })());
ck('Themenliste als Datei hin und zurück, ohne Zahlen', gleich(B.ausThemenDatei(B.themenDatei(T)), T) && gleich(Object.keys(JSON.parse(B.themenDatei(T))), ['format', 'v', 't']));
['', 'x', '[]', JSON.stringify({ format: 'solo-statistik', v: 1, t: T }), JSON.stringify({ format: 'solo-statistik-themen', v: 1, t: Object.assign({}, T, { name: { jc: '<b>x</b>' } }) }), JSON.stringify({ format: 'solo-statistik-themen', v: 1, t: { eigen: [{ id: 'x1', n: 'A' }] } }), '{"format":"solo-statistik-themen","v":1,"t":{"name":{"__proto__":"x"}}}'].forEach((x, i) => ck('kaputte Themenliste abgelehnt ' + i, B.ausThemenDatei(x) === null));
const ue = B.uebernehmen({ eigen: [{ id: 'x000001', n: 'mietschulden' }, { id: 'x000002', n: 'Nur hier' }] }, T);
ck('Übernehmen: gleicher Name bekommt die Kennung der Liste, anderes eigenes Thema bleibt ausgeblendet erhalten', ue.um.x000001 === 'x00aa01' && ue.t.eigen.length === 2 && ue.t.weg.includes('x000002') && B.anpassung(ue.t), ue);

// ---------- Version und alte Daten ----------
const alt = { v: 1, an: true, g: 'abcdef01', m: { '2026-11': { 'beratung|neu': 4 } } };
ck('Daten der Version 1 bleiben Version 1', gleich(S.gueltig(alt), alt) && JSON.parse(S.datei(alt, '2026-12')).v === 1);
const mitZ = S.zaehlen(basis([gut], T), 'beratung', 'neu', '2026-12'); ck('Zählen lässt Zeilen und Themen stehen', mitZ.v === 2 && gleich(mitZ.b, [gut]) && gleich(mitZ.t, T));
ck('Version und Inhalt müssen zusammenpassen', S.gueltig(Object.assign({}, basis([gut]), { v: 1 })) === null && S.gueltig({ v: 2, m: {} }) === null);

// ---------- Datei für die Leitung ----------
const viele = [Z('2026-10', ['wo'], 30, 'a25', 'p'), Z('2026-10', ['wo', 'an'], 60, 'a40', 't'), Z('2026-10', ['x00aa01'], 45, 'a65', 'p'), Z('2026-11', ['pf'], 90, 'a65', 'o'), Z('2026-12', ['jc'], 15, 'u18', 'p'), Z('2026-12', ['jc', 'wi'], 0, '', '')];
const datei = JSON.parse(S.datei(Object.assign(basis(viele, T), { nr: 3 }), '2026-12'));
ck('Datei: Version 2, keine Zeilen, keine Einstellungen', datei.v === 2 && gleich(Object.keys(datei).sort(), ['format', 'g', 'm', 'nr', 's', 'stand', 'tn', 'v']) && gleich(datei.tn, { x00aa01: 'Mietschulden' }));
ck('Monat mit weniger als 3 Beratungen: nur die Zahl', gleich(datei.s['2026-11'], { n: 1 }) && gleich(datei.s['2026-12'], { n: 2 }) && datei.s['2026-10'].n === 3 && datei.s['2026-10'].d === 135);
ck('ihre Aufteilung erst zusammen ab 3 Beratungen im Jahr, Dauer erst ab 3 Angaben', datei.s['2026'].r === 3 && datei.s['2026'].t.jc === 2 && !('d' in datei.s['2026']) && !('2026' in B.summen(viele.slice(0, 5), true)), datei.s);
ck('Datei lesbar', S.ausDatei(JSON.stringify(datei)).nr === 3 && gleich(S.ausDatei(JSON.stringify(datei)).s, datei.s));
const wirft = (o) => { try { S.ausDatei(JSON.stringify(Object.assign({}, datei, o))); return false; } catch (e) { return true; } };
ck('kaputte oder zu genaue Dateien abgelehnt', [{ v: 1 }, { nr: 0 }, { b: viele }, { s: { '2026-10': { n: 1, t: { wo: 1 }, a: {}, p: {} } } }, { s: { '2026-10-03': { n: 5 } } }, { s: { '2026-10': { n: 5, t: { xffffff: 1 }, a: {}, p: {} } } }, { s: { '2026-10': { n: 5, t: {}, a: { 43: 1 }, p: {} } } }, { tn: { x00aa01: '<img>' } }, { tn: { jc: 'x' } }, { s: { '2026-10': { n: 5, t: {}, a: {}, p: {}, dn: 1, d: 45, db: { l: 1 } } } }].every(wirft));

// ---------- Auswertung ----------
const J = B.zeitraum(2026, 'j'), eig = [{ s: B.summen(viele), tn: {} }], e = B.auswerten(eig, T, J), l = B.teile(e, J, T), teil = (x, t) => (x.find((y) => y.titel === t) || { zeilen: [] }).zeilen, wert = (x, t, k) => (teil(x, t).find((y) => y.n === k) || {}).text;
ck('Jahr: 6 Beratungen, 4 Std. zusammen, Durchschnitt etwa 50 Min. aus 5', wert(l, 'Beratungen', 'Abgeschlossene Beratungen') === '6' && wert(l, 'Beratungen', 'Beratungszeit zusammen') === '4 Std.' && wert(l, 'Beratungen', 'Durchschnitt je Beratung') === 'etwa 50 Min.', l[0]);
ck('Themen mit den Namen der Stelle, kleine Zahlen „unter 3“', wert(l, 'Themen', 'Jobcenter') === 'unter 3' && wert(l, 'Themen', 'Mietschulden') === 'unter 3' && !JSON.stringify(l).includes('Grundsicherungsgeld (Jobcenter)'));
ck('kein Balken verrät 1 oder 2', l.every((x) => new Set(x.zeilen.filter((y) => y.text === 'unter 3').map((y) => y.w)).size <= 1));
ck('Quartal und Monat', B.auswerten(eig, T, B.zeitraum(2026, 'q4')).n === 6 && B.auswerten(eig, T, B.zeitraum(2026, 'q3')).n === 0 && B.auswerten(eig, T, B.zeitraum(2026, '10')).n === 3 && gleich(B.zeitraum(2026, 'q2').monate, [4, 5, 6]) && B.zeitraum(2026, '03').text === 'März 2026' && B.zeitraum(2026, 'xx').ganz);
const lt = B.auswerten([{ s: datei.s, tn: datei.tn }], {}, J), lq = B.auswerten([{ s: datei.s, tn: datei.tn }], {}, B.zeitraum(2026, 'q4'));
ck('Leitung: Jahr vollständig, Quartal nennt die Lücke', lt.n === 6 && lt.ohne === 0 && lt.themen['mietschulden'].w === 1 && lq.n === 6 && lq.ohne === 3 && /weniger als 3/.test(JSON.stringify(B.teile(lq, B.zeitraum(2026, 'q4'), {}))));
ck('zwei Geräte: gleiches eigenes Thema mit verschiedener Kennung zählt zusammen', B.auswerten([{ s: datei.s, tn: { x00aa01: 'Mietschulden' } }, { s: { '2026-10': { n: 4, t: { x0000ff: 4 }, a: {}, p: {} } }, tn: { x0000ff: 'mietschulden' } }], {}, J).themen.mietschulden.w === 5);
ck('zu wenige für eine Aufteilung: sie entfällt mit Hinweis, die Gesamtzahl bleibt', l.some((x) => x.titel === 'Art der Beratung' && !x.zeilen.length && /Zu wenige/.test(x.hinweis)));
ck('zwei Beratungen: nichts Genaues', !/"text":"[12]"/.test(JSON.stringify(B.teile(B.auswerten([{ s: B.summen(viele.slice(4)), tn: {} }], {}, J), J, {}))));
ck('nichts gezählt: keine Teile', gleich(B.teile(B.auswerten([{ s: {}, tn: {} }], {}, J), J, {}), []));
ck('abgeschaltete Angabe erscheint nicht', !B.teile(B.auswerten([{ s: B.summen([Z('2026-10', ['wo'], 30), Z('2026-10', ['wo'], 30), Z('2026-10', ['wo'], 30)]), tn: {} }], T, J), J, T).some((x) => x.titel === 'Art der Beratung'));

// ---------- Keine Rückrechnung aus der Gesamtzahl ----------
{
  const r = zufall(20261225); let leck = [];
  for (let i = 0; i < 4000; i++) {
    const w = Array.from({ length: 2 + Math.floor(r() * 5) }, () => (r() < 0.45 ? Math.floor(r() * 3) : Math.floor(r() * 9))), s = B.schutz(w); if (s.summeZu) continue;
    // Alle Verteilungen mit gleicher Summe und gleicher Anzeige: jede kleine Zelle muss 1 und 2 sein können
    const summe = w.reduce((a, b) => a + b, 0), moegl = w.map(() => new Set()), geh = (k, rest, v) => { if (k === w.length) { if (!rest) v.forEach((x, j) => moegl[j].add(x)); return; }
      const t = s.texte[k], von = t === 'unter 3' ? [1, 2] : t === 'mindestens 3' ? Array.from({ length: Math.max(0, rest - 2) }, (_, j) => j + 3) : [+t]; von.forEach((x) => { if (x <= rest) geh(k + 1, rest - x, v.concat(x)); }); };
    geh(0, summe, []); w.forEach((x, j) => { if (s.texte[j] === 'unter 3' && moegl[j].size < 2) leck.push([w, s.texte]); });
  }
  ck('4000 Zufallsaufteilungen: „unter 3“ nie aus der Summe ableitbar', leck.length === 0, leck.slice(0, 3));
  ck('Schutz greift nur, wenn nötig', gleich(B.schutz([5, 1, 7]).texte, ['mindestens 3', 'unter 3', '7']) && gleich(B.schutz([5, 1, 2, 7]).texte, ['5', 'unter 3', 'unter 3', '7']) && B.schutz([2, 2]).summeZu);
}
// ---------- Ausgabe ----------
{ const m = Array.from({ length: 5 }, () => Z('2026-10', ['wo'], 30, 'a25', 'p')).concat(Z('2026-10', ['wo'], 30, 'a65', 'p')), e2 = B.auswerten([{ s: B.summen(m), tn: {} }], {}, J), c2 = S.csv({}, '2026', J, e2, {}); ck('„mindestens 3“ wird in CSV und PDF erklärt', /mindestens 3\r\n/.test(c2) && /ausrechnen ließe/.test(c2) && /ausrechnen ließe/.test(JSON.stringify(B.pdfTeile(e2, J, {}))), c2); }
const csv = S.csv({}, '2026', B.zeitraum(2026, 'q4'), B.auswerten(eig, T, B.zeitraum(2026, 'q4')), T);
ck('CSV: gleiche Spalten, Zeitraum, Themen; keine genaue 1 oder 2', csv.includes('2026 Q4 gesamt;Beratungen;Abgeschlossene Beratungen;6\r\n') && csv.includes('2026 Q4 gesamt;Themen;Mietschulden;unter 3') && !/;[12]\r\n/.test(csv), csv);
ck('CSV: Thema wie eine Formel entschärft', S.csv({}, '2026', J, B.auswerten(eig, { eigen: [{ id: 'x00aa01', n: '=1+1' }] }, J), {}).includes(";'=1+1;"));
const pdf = S.pdfSeiten({}, '2026', 1, J, e, T)[0].blocks; ck('PDF: Balken mit Anteil 0 bis 1', pdf.some((x) => x.t === 'balken') && pdf.filter((x) => x.t === 'balken').every((x) => x.anteil > 0 && x.anteil <= 1) && /Jahresübersicht 2026/.test(pdf[0].text));
console.log(f ? 'FEHLER [stat-beratung] ' + (n - f) + '/' + n : 'OK [stat-beratung] ' + n + ' Prüfungen'); process.exit(f ? 1 : 0);
