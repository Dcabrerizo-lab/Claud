// Fehlerart „ein Fehltipp löscht Antworten“, Marke [fehltipp] (Fund des Liefer-Tests 28.12.2026: „Ja, ein anderes Kind“ aus Versehen, Name wieder berichtigt, 15 Antworten zum Kind weg).
// Nach „andere Person“ gilt sofort nichts Altes mehr, es liegt aber aufgehoben (a.vorWechsel, src/personen-stand.js), bis für die neue Person etwas eingetragen ist.
// Geprüft mit allen Anträgen zugleich ausgefüllt, für dich, Partner, Kind, andere Person und den Elternteil außerhalb, auf jedem Weg, auf dem gefragt wird, und bei sicherem Wechsel ohne Frage:
//   1. Aufgehobenes wird nirgends benutzt: Vordrucke, Blätter, Briefe, Fragen, Vorschläge, Weitergabe sind genau gleich wie ohne Aufgehobenes, auch nach Neuladen.
//   2. Alter Name wieder da oder „Nein, nur berichtigt“: alles wie vorher.  3. Gegenprobe: Ist für die neue Person etwas eingetragen, kommt nichts zurück.
//   4. Zwei Personen gewechselt, eine kommt zurück: die andere bleibt gewechselt.  5. Konto und Nummern ebenso.  Aufruf: node test/test-fehltipp.js [k/n] (n Haushalte aufgeteilt)
'use strict';
const path = require('path'), SRC = path.join(__dirname, '../src'), src = (n) => require(path.join(SRC, n)), { zufall } = require('./fragen-lauf.js');
const A = src('akte.js'), Z = src('akte-auszug.js'), PS = src('personen-stand.js'), N = src('akte-anlagen.js'), FB = src('fragen-bekannt.js');
global.Akte = A; global.PersonenStand = PS; global.AkteAnlagen = N; // spart das ständige Nachladen
const { TAB, start, ordne, kopie, J, TAG, p } = require('./alle-antraege.js');
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; if (rot < 40) console.log('FAIL [fehltipp] ' + t + (info === undefined ? '' : ' -> ' + J(info).slice(0, 700))); } };
const alle = (a) => { TAB.forEach((T) => T.auf(a)); return a; }, aussen = (a) => (a.eg || {}).aussen, wer = (a, id) => (id === 'aussen' ? aussen(a) : a.personen.find((q) => q.id === id));
const unter = (a, b) => ordne(a).filter((x) => !ordne(b).includes(x)).slice(0, 4);
// Alles, was SoLo aus der Akte macht, ohne den Merker selbst
const sicht = (a) => ({ druck: TAB.map((T) => ordne(T.druck(a))), roh: TAB.map((T) => ordne(T.roh(a))), fragt: TAB.map((T) => ordne(T.fragt(kopie(a)).map((x) => [x.id, x.person, x.wer, x.grund]))) });
const weiter = (a) => { const x = kopie(a); delete x.vorWechsel; return [Z.auszug(kopie(a), true, true), Z.auszug(x, true, true)].map(J); };
const vorschlag = (a, i) => ['kindergeld', 'kinderzuschlag', 'wohngeld', 'sozialhilfe', 'unterhaltsvorschuss', 'bildung', 'elterngeld', 'bafoeg'].map((id) => { try { return J(FB.vorschlaege({ a: kopie(a), privat: { personen: {} }, tag: TAG, land: 'BY', i, p: a.personen[i], x: {} }, id, 'aus')); } catch (_) { return ''; } });
const gleichSicht = (t, x, y) => { const s = sicht(x), u = sicht(y); Object.keys(s).forEach((k) => s[k].forEach((l, i) => ck(t + ', ' + TAB[i].name + ' (' + k + ')', J(l) === J(u[k][i]), [unter(l.map((q) => JSON.parse(q)), u[k][i].map((q) => JSON.parse(q))), '---', unter(u[k][i].map((q) => JSON.parse(q)), l.map((q) => JSON.parse(q)))]))); };
// Angaben der Akte ohne Namen und SoLos eigene Merker
const kern = (a) => { const b = kopie(a); ['personenStand', 'quelleFuer', 'menschNr', 'anlagenWer', 'gesehen', 'gefragt', 'vorWechsel'].forEach((k) => delete b[k]); b.personen.concat(aussen(b) || []).forEach((q) => ['mensch', 'hiess', 'ekFuer', 'vor', 'nach', 'geb'].forEach((k) => delete q[k])); return b; };
// Der Reihe nach die Frage aus jeder Fragen-Tabelle, mit deren Blick auf die Akte (Kind, das woanders lebt: src/fragen/verzeichnis.js, mitDemBlick)
const FRAGEN = TAB.map((T) => T.frage).filter(Boolean); let dran = 0;
const WEGE = {
  'Fragen-Tabelle': (a, id, ja) => { const i = a.personen.findIndex((q) => q.id === id), k = { a, tag: TAG, i, p: a.personen[i], x: i < 0 ? { id: 'personGewechselt', wer: 'B' } : { id: 'personGewechselt', person: i } }; FRAGEN[dran++ % FRAGEN.length].setz(k, ja ? 'ja' : 'nein'); },
  'Jobcenter, weitere Anlagen': (a, id, ja) => { if (id === 'aussen') return false; N.dieselbePerson(a, a.personen.findIndex((q) => q.id === id), !ja); },
  'Konto und Nummern': (a, id, ja) => { if (id === 'aussen') return false; PS.entscheide(a, id, !ja, null, null); }
};
// Ein ganz ausgefüllter Haushalt: jeder Antrag, jede Person. Der andere Elternteil lebt woanders (Elterngeld)
const voll = (saat) => { const a = start(); a.personen.push(p('andere', 'Olga', '05.06.1950')); A.kennungen(a); TAB.forEach((T, t) => { T.fuelle(a, zufall(saat + t * 31)); }); a.eg = Object.assign(a.eg || {}, { anderer: 'aussen', aussen: Object.assign({ vor: 'Rolf', nach: 'Beispiel', geb: '09.10.1985', staat: 'deutsch' }, (a.eg || {}).aussen) }); if (!a.eg.aussen.vor) a.eg.aussen.vor = 'Rolf'; Object.assign(a.eg.aussen, { geschlecht: 'm' }); TAB.forEach((T, t) => { if (T.name === 'elterngeld') T.fuelle(a, zufall(saat + t)); }); if (saat === 815) (a.personen[2].kg = a.personen[2].kg || {}).beiMir = 'nein'; return alle(alle(a)); };
let laeufe = 0, geloescht = 0, eintraege = 0; const SAAT = [4711, 815, 99], ROLLE = { ich: 'du', partner: 'Partner', kind: 'Kind', andere: 'andere Person' }, [TEIL, TEILE] = (process.argv[2] || '1/1').split('/').map(Number);
SAAT.forEach((saat, r) => {
  if (r % TEILE !== TEIL - 1) return; const v = Object.assign(voll(saat), { quelleFuer: { v: 2, w: { probe: { f: 'alte Person' } } } }), ids = v.personen.map((q) => q.id).concat('aussen'); ck('Haushalt mit allen Arten von Personen', ['ich', 'partner', 'kind', 'andere'].every((x) => v.personen.some((q) => q.rolle === x)) && !!aussen(v) && !v.vorWechsel, ids);
  ids.forEach((id) => Object.keys(WEGE).concat('sicher jemand anderes').forEach((weg) => {
    const sicher = weg === 'sicher jemand anderes', t = 'Haushalt ' + (r + 1) + ', ' + (ROLLE[(wer(v, id) || {}).rolle] || 'Elternteil außerhalb') + ' ' + id + ', ' + weg + ': ', a = kopie(v), alt = kopie(wer(a, id)), neuName = sicher ? { vor: 'Xaver', nach: 'Anders', geb: '17.11.2003' } : { vor: 'Xaver' }; if (sicher && id === 'aussen') return;
    Object.assign(wer(a, id), neuName); alle(a); if (!sicher && WEGE[weg](a, id, true) === false) return; alle(a); laeufe++;
    const i = a.personen.findIndex((q) => q.id === id), nachher = kern(a); if (J(nachher) !== J(kern(v))) geloescht++; ck(t + 'aufgehoben', !!a.vorWechsel);
    // 1. nirgends benutzt
    const ohne = kopie(a); delete ohne.vorWechsel; gleichSicht(t + 'Aufgehobenes wird nicht benutzt', a, ohne); const [w1, w2] = weiter(a); ck(t + 'nicht in der Weitergabe', w1 === w2 && !/vorWechsel|"davor"/.test(w1)); if (i >= 0) ck(t + 'kein Vorschlag daraus', J(vorschlag(a, i)) === J(vorschlag(ohne, i)));
    // Neu geladen: derselbe Stand, es bleibt aufgehoben, auch wenn alle Anträge geöffnet werden
    const b = kopie(a); alle(b); ck(t + 'nach dem Neuladen noch aufgehoben, Angaben unverändert', !!b.vorWechsel && J(kern(b)) === J(nachher));
    // SoLo merkt sich dazwischen, woher ein Wert stammt (a.quelleFuer): kein Eintrag, Aufgehobenes bleibt. Zurück gilt wieder der Merker von vorher, nicht der für die andere Person
    { const x = kopie(b); x.quelleFuer = { v: 2, w: { probe: { f: 'neue Person' } } }; alle(x); ck(t + 'Herkunft eines Werts gemerkt: noch aufgehoben', !!x.vorWechsel); Object.assign(wer(x, id), { vor: alt.vor, nach: alt.nach, geb: alt.geb }); alle(x); ck(t + 'Herkunft der Werte wie vor dem Wechsel', !x.vorWechsel && J(x.quelleFuer) === J(v.quelleFuer) && J(kern(x)) === J(kern(v))); }
    // Antrag im Fall dazugenommen oder Vorschlag verworfen: kein Eintrag, Aufgehobenes bleibt. Zurück: die gewählten Anträge bleiben, verworfen ist wieder nur, was vorher verworfen war
    { const x = kopie(b); x.fallAntraege = ['wohngeld', 'kindergeld']; x.vorschlagWeg = Object.assign({}, x.vorschlagWeg, { probe: 'abc' }); alle(x); ck(t + 'Antrag gewählt, Vorschlag verworfen: noch aufgehoben', !!x.vorWechsel); Object.assign(wer(x, id), { vor: alt.vor, nach: alt.nach, geb: alt.geb }); alle(x); ck(t + 'zurück: gewählte Anträge bleiben, Vorschläge wie vorher', !x.vorWechsel && J(x.fallAntraege) === '["wohngeld","kindergeld"]' && J(x.vorschlagWeg) === J(v.vorschlagWeg)); }
    // 2. alter Name wieder da
    const c = kopie(b); Object.assign(wer(c, id), { vor: alt.vor, nach: alt.nach, geb: alt.geb }); alle(c); gleichSicht(t + 'alter Name wieder da, alles wie vorher', c, v); ck(t + 'nichts mehr aufgehoben', !c.vorWechsel && J(kern(c)) === J(kern(v)));
    //    „Nein, nur berichtigt“: alles bleibt, der neue Name auch
    if (!sicher) { const d = kopie(b); WEGE[weg](d, id, false); alle(d); const soll = kopie(v); wer(soll, id).vor = 'Xaver'; alle(soll); WEGE[weg](soll, id, false); alle(soll); gleichSicht(t + '„Nein, nur berichtigt“ wie sofort „Nein“', d, soll); ck(t + '„Nein“: neuer Name, alle Angaben', wer(d, id).vor === 'Xaver' && J(kern(d)) === J(kern(soll)) && !d.vorWechsel); }
    // 3. Gegenprobe: Etwas für die neue Person eingetragen, dann alter Name oder „Nein“: genau wie ohne Aufheben, nichts kommt zurück
    [['alter Name', (x) => { Object.assign(wer(x, id), { vor: alt.vor, nach: alt.nach, geb: alt.geb }); }], ['„Nein“', (x) => { if (!sicher) WEGE[weg](x, id, false); }]].forEach(([wie, tu]) => {
      const x = kopie(b), y = kopie(b); delete y.vorWechsel; [x, y].forEach((z) => { wer(z, id).geburtsort = 'Neuort'; alle(z); }); ck(t + 'eingetragen: endgültig weg', !x.vorWechsel); [x, y].forEach((z) => { tu(z); alle(z); }); eintraege++;
      ck(t + 'eingetragen, dann ' + wie + ': nichts kommt zurück', J(kern(x)) === J(kern(y)) && wer(x, id).geburtsort === 'Neuort'); if (r === 0) gleichSicht(t + 'eingetragen, dann ' + wie, x, y);
    });
    // 4. Noch jemand gewechselt, nur diese Person kommt zurück: wie wenn allein die andere gewechselt hätte
    const id2 = ids[(ids.indexOf(id) + 1) % (ids.length - 1)], f = kopie(b), g = kopie(v); if (id2 === id) return; [f, g].forEach((x) => { wer(x, id2).vor = 'Yuna'; alle(x); WEGE['Fragen-Tabelle'](x, id2, true); alle(x); }); Object.assign(wer(f, id), { vor: alt.vor, nach: alt.nach, geb: alt.geb }); alle(f);
    ck(t + 'zwei gewechselt, eine zurück: die andere bleibt gewechselt', J(kern(f)) === J(kern(g)) && !!f.vorWechsel, [Object.keys((f.vorWechsel || {}).personen || {})]); gleichSicht(t + 'zwei gewechselt, eine zurück', f, g); wer(f, id2).vor = wer(v, id2).vor; alle(f); ck(t + 'dann auch die zweite zurück: alles wie am Anfang', J(kern(f)) === J(kern(v)) && !f.vorWechsel);
  }));
});
// Werte aus dem Check: nach dem Fehltipp für die zurückgekehrte Person wieder angeboten, für die andere nie; was inzwischen im Check für die andere eingetragen wurde, gilt für die zurückgekehrte nicht
if (TEIL === 1) [0, 1].forEach((i) => ['ja', 'sicher'].forEach((wie) => {
  const C = { adults: 2, kids: 0, plz: '91054', miete: 1010, ek1Art: 'lohn', ek1Brutto: 2500, ek2Art: 'lohn', ek2Brutto: 811 }, feld = 'ek' + (i + 1), BETRAG = i ? '811,00' : '2.500,00', mit = (c) => FB.quellen({ check: c, brief: null }), a = A.kennungen({ v: 1, zaehler: 0, autos: [], vermoegen: {}, personen: [p('ich', 'Rosa', '04.05.1988', { str: 'Weg', nr: '4', plz: '91054', ort: 'Erlangen', arbeit: 'ja' }), p('partner', 'Emil', '03.03.1986', { arbeit: 'ja' })] }), alt = kopie(a.personen[i]);
  const bietet = (x) => J(FB.vorschlaege({ a: kopie(x), privat: null, tag: TAG, land: 'BY', i, p: x.personen[i], x: { person: i }, name: '', namen: () => '', eintrag: {} }, 'wohngeld', 'brutto').map((y) => y.wert)), zeichne = (x) => { A.menschMerken(x); FB.merken(x, TAG); }, t = 'Lohn aus dem Check, Person ' + (i + 1) + ', ' + wie + ': ';
  mit(C); A.ausCheck(a, C, { name: 'Rosa Beispiel', geb: '04.05.1988', strasse: 'Weg 4', ort: '91054 Erlangen' }, null, TAG); PS.aufraeumen(a, []); zeichne(a); ck(t + 'vorher angeboten', bietet(a).includes(BETRAG), bietet(a));
  Object.assign(a.personen[i], wie === 'ja' ? { vor: 'Xaver' } : { vor: 'Xaver', nach: 'Anders', geb: '17.11.2003' }); zeichne(a); if (wie === 'ja') PS.entscheide(a, a.personen[i].id, false); zeichne(a);
  ck(t + 'für die andere Person nie', !bietet(Object.assign(kopie(a), { personen: kopie(a).personen.map((q) => Object.assign(q, { arbeit: 'ja' })) })).includes(BETRAG)); const b = kopie(a), zurueck = (x) => { Object.assign(x.personen[i], { vor: alt.vor, nach: alt.nach, geb: alt.geb }); zeichne(x); PS.aufraeumen(x, []); zeichne(x); };
  zurueck(b); ck(t + 'alter Name: wieder angeboten', bietet(b).includes(BETRAG) && b.personen[i].arbeit === 'ja' && !b.vorWechsel, bietet(b));
  const c = kopie(a), D = Object.assign({}, C, { [feld + 'Brutto']: 3333 }); mit(D); zeichne(c); zurueck(c); ck(t + 'inzwischen für die andere Person im Check eingetragen: nicht für die zurückgekehrte', !/3\.333|2\.500|811/.test(bietet(c)), [bietet(c), (c.quelleFuer || {}).w]); FB.quellen(null);
}));
// 5. Konto und Nummern (eigener Speicher): privatAufheben beim Schreiben, privatZurueck nach jedem Schreiben der Akte, wie in src/antragsweg-app.js
const IBAN = 'DE89370400440532013000', STEUER = '86095742719', NEU = '02476291358', NR = /DE89|86095742719|15070649C103/;
const zeigt = (a, pr) => { const x = kopie(pr); delete x.vorWechsel; return J([A.privatPassend(kopie(a), x), Z.privatAuszug(kopie(pr), kopie(a)), a.personen.map((_, i) => ['HA', 'WEP', 'KI', 'EK', 'VM'].map((f) => A.privatEintraege(a, kopie(x), f, i, TAG)))]); };
let nummern = 0;
['p1', 'p2', 'p3', 'p4'].forEach((id) => [false, true].forEach((raus) => {
  const a = start(); a.personen.push(p('andere', 'Olga', '05.06.1950')); A.kennungen(a); alle(a); const q = wer(a, id), alt = q.vor, pr = { personen: {} }; pr.personen[id] = { steuer: STEUER, rv: '15070649C103', geschlecht: 'w', fuer: A.wer(q) }; if (id === 'p1') Object.assign(pr, { iban: IBAN, inhaber: '', fuer: A.wer(q) });
  const t = (ROLLE[wer(a, id).rolle]) + (raus ? ', Seite Konto und Nummern geöffnet' : '') + ': '; ck(t + 'Nummern da', NR.test(zeigt(a, pr))); q.vor = 'Xaver'; alle(a); PS.entscheide(a, id, false); alle(a); nummern++;
  // Die Seite „Konto und Nummern“ speichert ohne die alten Nummern
  let s = kopie(pr); if (raus) { const leer = A.privatPassend(kopie(a), kopie(pr)); delete leer.personen[id]; if (id === 'p1') { delete leer.iban; delete leer.inhaber; delete leer.fuer; } s = PS.privatAufheben(a, pr, leer); ck(t + 'Nummern aufgehoben, solange nichts Neues da ist', !!s.vorWechsel && !!a.vorWechsel); }
  s = kopie(s); PS.privatZurueck(a, s); ck(t + 'nach „andere Person“ nirgends zu sehen', !NR.test(zeigt(a, s)), zeigt(a, s));
  const b = kopie(a), z = kopie(s); wer(b, id).vor = alt; alle(b); PS.privatZurueck(b, z); ck(t + 'alter Name: Nummern wieder da', NR.test(zeigt(b, z)) && z.personen[id].steuer === STEUER && (id !== 'p1' || z.iban === IBAN) && !z.vorWechsel, z);
  const c = kopie(a), y = kopie(s); PS.entscheide(c, id, true); alle(c); PS.privatZurueck(c, y); ck(t + '„Nein“: Nummern wieder da', NR.test(zeigt(c, y)) && !y.vorWechsel, y);
  // Gegenproben: neue Nummer für die neue Person; Eintrag in der Akte; jemand Drittes; alles gelöscht
  const d = kopie(a), x0 = kopie(s); delete x0.vorWechsel; x0.personen[id] = { steuer: NEU, fuer: A.wer(wer(d, id)) }; let x = PS.privatAufheben(d, s, x0); ck(t + 'neue Nummer: alte ist weg', !/86095742719/.test(J(x)) && !x.vorWechsel && !d.vorWechsel, x); wer(d, id).vor = alt; alle(d); x = kopie(x); PS.privatZurueck(d, x); ck(t + 'neue Nummer, dann alter Name: alte kommt nicht zurück', !/86095742719/.test(zeigt(d, x)), zeigt(d, x));
  if (raus) { const f = kopie(a), w = kopie(s); wer(f, id).geburtsort = 'Neuort'; alle(f); PS.privatZurueck(f, w); ck(t + 'Eintrag für die neue Person: auch die Nummern sind endgültig weg', !NR.test(J(w)), w); wer(f, id).vor = alt; alle(f); PS.privatZurueck(f, w); ck(t + 'dann alter Name: nichts da', !NR.test(zeigt(f, w))); ck(t + '„Konto und Nummern löschen“ löscht auch Aufgehobenes', PS.privatAufheben(a, s, null) === null); }
  const h = kopie(a), k = kopie(s); Object.assign(wer(h, id), { vor: 'Zeno', nach: 'Dritter', geb: '01.03.1999' }); alle(h); PS.privatZurueck(h, k); ck(t + 'jemand Drittes: nichts zu sehen', !NR.test(zeigt(h, k)));
}));
// Egal, welcher Antrag fragt: Danach ist überall dasselbe weg. Manche Anträge blenden ein Kind aus, das woanders lebt; dessen Antworten zur alten Partnerin blieben sonst im Kindergeld stehen (Fund 28.12.2026)
if (TEIL === 1) { const v = voll(99); v.personen[2].kg = Object.assign({ status: 'beantragen' }, v.personen[2].kg, { beiMir: 'nein', oeffentlich: 'ja' }); alle(v); v.personen.forEach((q) => { let soll = null; TAB.filter((T) => T.frage).forEach((T) => { const a = kopie(v), i = a.personen.findIndex((x) => x.id === q.id); a.personen[i].vor = 'Xaver'; alle(a); T.frage.setz({ a, tag: TAG, i, p: a.personen[i], x: { id: 'personGewechselt', person: i } }, 'ja'); alle(a); const k = J(kern(a)); soll = soll || k; ck('„Ja“ in ' + T.name + ' zu ' + ROLLE[q.rolle] + ': dasselbe weg wie in jedem anderen Antrag', k === soll); }); }); }
{ const fs = require('fs'), direkt = fs.readdirSync(SRC).concat(fs.readdirSync(path.join(SRC, 'fragen')).map((f) => 'fragen/' + f)).filter((f) => /\.js$/.test(f) && f !== 'fragen/verzeichnis.js' && /\bT\.lauf\(/.test(fs.readFileSync(path.join(SRC, f), 'utf8'))); ck('T.lauf nur über FragenVerzeichnis.lauf', !direkt.length, direkt); }
ck('Test prüft etwas', laeufe > 60 / TEILE && geloescht > laeufe * 0.7 && eintraege > 100 / TEILE && nummern === 8 && FRAGEN.length > 15, [laeufe, geloescht, eintraege, nummern, FRAGEN.length]);
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (fehltipp)' : 'Fehltipp „andere Person“: alle ' + n + ' Prüfungen bestanden (' + laeufe + ' Wechsel)'); process.exit(rot ? 1 : 0);
