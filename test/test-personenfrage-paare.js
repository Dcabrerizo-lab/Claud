// „Wer steht auf der Karte?“ gehört zur Karte, nicht zum Antrag, Marke [personenfrage-paare] (Prüfer-Fund 27.12.2026: Hauptantrag ausgefüllt, Karte überschrieben, Frage offen, Kindergeld zum ersten Mal geöffnet → „geschieden seit …“ des alten Menschen in KG 1).
// Jedes Paar aus allen Anträgen: Antrag A zufällig ausgefüllt, Karte 1, 2 oder 3 mit anderem Vornamen (gleiches Geburtsdatum) überschrieben, Frage offen, Antrag B zum ersten Mal geöffnet:
//   1. B fragt zuerst nach der Person, füllt nichts; auch der Rechenteil ohne Sperre (roh) trägt nichts ein, was nach „Ja, andere Person“ nicht dastünde.
//   2. „nur berichtigt“ in A oder B: A und alle anderen wie vorher, nichts verloren, niemand fragt noch einmal.  3. „Ja“ in A oder B: nichts Altes; was danach in B für den neuen Menschen eingetragen wird, bleibt, wenn alle anderen Anträge geöffnet werden.
//   4. Weitergabe mit offener Frage hin und zurück: kein alter Name, jeder Antrag fragt beim Empfänger, beide Antworten gelten auch dort. 5. Akte aus einer Fassung ohne gemeinsamen Merker.
// Aufruf: node test/test-personenfrage-paare.js [k/n]   NUR=kindergeld (Antrag A)   Die Bildschirme prüft test/test-personenfrage-schirm.js
'use strict';
const path = require('path'), SRC = path.join(__dirname, '../src'), src = (n) => require(path.join(SRC, n)), { zufall } = require('./fragen-lauf.js');
const A = src('akte.js'), Z = src('akte-auszug.js'), PS = src('personen-stand.js'), N = src('akte-anlagen.js'), TAG = '2027-01-15', kopie = (x) => JSON.parse(JSON.stringify(x)), J = JSON.stringify;
global.Akte = A; global.PersonenStand = PS; global.AkteAnlagen = N; // spart das ständige Nachladen
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; if (rot < 60) console.log('FAIL [personenfrage-paare] ' + t + (info === undefined ? '' : ' -> ' + J(info).slice(0, 700))); } };
const [TEIL, TEILE] = (process.argv[2] || '1/1').split('/').map(Number);
const { TAB, start, ordne } = require('./alle-antraege.js');
const istPerson = (x) => x.id === 'personGewechselt' || x.grund === 'personenwechsel', fragt = (T, a, i) => T.fragt(a).some((x) => istPerson(x) && x.person === i);
const alle = (a) => { TAB.forEach((T) => T.auf(a)); return a; }, ANTWORT = [['A', (T, U, a, id, ja) => T.antworte(a, id, ja)], ['B', (T, U, a, id, ja) => U.antworte(a, id, ja)]];
TAB.forEach((T) => { T.antworte = (a, id, ja) => { const i = a.personen.findIndex((q) => q.id === id), k = { a, tag: TAG, i, p: a.personen[i], x: { id: 'personGewechselt', person: i } }; T.auf(a); if (/^(weiterbewilligung|anlagen)$/.test(T.name)) N.dieselbePerson(a, i, !ja); else PS.frage().setz(k, ja ? 'ja' : 'nein'); T.auf(a); return a; }; });
const NUR = (process.env.NUR || '').split(',').filter(Boolean); let paare = 0, neues = 0;
TAB.forEach((T, t) => {
  if (NUR.length && !NUR.includes(T.name)) return; if (t % TEILE !== TEIL - 1) return; const voll = start(), nr = T.fuelle(voll, zufall(4711 + t * 31)); T.auf(voll); const v0 = ordne(T.druck(voll)); ck(T.name + ': ausgefüllt', nr > 2 && v0.length > 2, [nr, v0.length]);
  let offenVoll = null;
  [0, 1, 2].forEach((i) => {
    const id = voll.personen[i].id, alt = voll.personen[i].vor, a0 = kopie(voll); a0.personen[i].vor = 'Olga'; const neu = (l) => ordne(l.map((x) => JSON.parse(J(x).split(alt).join('Olga'))));
    const ja = T.antworte(kopie(a0), id, true);
    TAB.forEach((U) => {
      paare++; const wo = T.name + ' ausgefüllt, Karte ' + (i + 1) + ' überschrieben, ' + U.name + ' geöffnet: ', a = kopie(a0), text = J(a), kern = (b) => { b = kopie(b); delete b.personenStand; delete b.menschNr; delete b.anlagenWer; b.personen.forEach((q) => { delete q.mensch; delete q.hiess; delete q.ekFuer; }); return b; };
      ck(wo + 'fragt nach der Person', fragt(U, a, i), U.fragt(a).slice(0, 4)); U.auf(a); alle(a); ck(wo + 'fragt auch nach dem Öffnen aller anderen noch', TAB.every((X) => fragt(X, a, i)));
      if (U.name !== 'hauptantrag') ck(wo + 'füllt nichts', !U.druck(a).length, U.druck(a).slice(0, 3)); const soll = new Set(ordne(U.roh(ja)).concat(U.stimmt ? ordne(U.roh(U.stimmt(kopie(ja)))) : [])), zuviel = ordne(U.roh(a)).filter((x) => !soll.has(x) && !/fehlt/.test(x)); ck(wo + 'Rechenteil ohne etwas vom alten Menschen', !zuviel.length, zuviel.slice(0, 4)); void text; void kern;
      ANTWORT.forEach(([wer, gib]) => {
        const b = gib(T, U, kopie(a), id, false); alle(b); ck(wo + '„nur berichtigt“ in ' + wer + ': alles wieder da', J(ordne(T.druck(b))) === J(neu(T.druck(voll))), ordne(T.druck(b)).filter((x) => !neu(T.druck(voll)).includes(x)).concat('---', neu(T.druck(voll)).filter((x) => !ordne(T.druck(b)).includes(x))).slice(0, 5)); const mehr = (offenVoll = offenVoll || TAB.map((X) => X.fragt(kopie(alle(kopie(voll)))).map((x) => J(x)))) && TAB.map((X, y) => X.fragt(kopie(b)).filter((x) => !offenVoll[y].includes(J(x))).map((x) => X.name + ':' + x.id)).flat(); ck(wo + '„nur berichtigt“ in ' + wer + ': in keinem Antrag eine Frage mehr als ohne den Wechsel', !mehr.length, mehr.slice(0, 6));
        const c = gib(T, U, kopie(a), id, true); ck(wo + '„Ja“ in ' + wer + ': niemand fragt noch einmal', !TAB.some((X) => fragt(X, kopie(c), i))); const rest = ordne(U.roh(c)).filter((x) => !soll.has(x)); ck(wo + '„Ja“ in ' + wer + ': nichts Altes', !rest.length, rest.slice(0, 4));
        if (wer === 'B') { const d = kopie(c); if (U.fuelle(d, zufall(99 + t)) > 2) { neues++; U.auf(d); const vorher = J(ordne(U.druck(d))); alle(d); alle(d); ck(wo + '„Ja“, dann neu ausgefüllt: bleibt, wenn alle anderen geöffnet werden', J(ordne(U.druck(d))) === vorher, ordne(U.druck(d)).filter((x) => !vorher.includes(x)).slice(0, 4)); } }
      });
    });
    // Weitergabe hin und zurück
    const a = alle(kopie(a0)), hin = Z.auszug(a, true, true), h1 = kopie(hin); ck(T.name + ', Karte ' + (i + 1) + ': Weitergabe ohne alten Namen im Merker', !new RegExp(alt, 'i').test(J([hin.personenStand, hin.anlagenWer, hin.personen.map((q) => [q.vor, q.hiess])])), hin.personenStand); alle(h1);
    ck(T.name + ', Karte ' + (i + 1) + ': beim Empfänger fragt jeder Antrag', TAB.every((X) => fragt(X, kopie(hin), i) && fragt(X, h1, i)), TAB.filter((X) => !fragt(X, kopie(hin), i)).map((X) => X.name));
    const her = Z.auszug(kopie(h1), true, true); ck(T.name + ', Karte ' + (i + 1) + ': zurück fragt auch noch jeder', TAB.every((X) => fragt(X, kopie(her), i)));
    [hin, her].forEach((x, r) => { const y = T.antworte(kopie(x), id, true), soll = new Set(ordne(T.roh(ja))), rest = ordne(T.roh(y)).filter((q) => !soll.has(q)); ck(T.name + ', Karte ' + (i + 1) + (r ? ', zurück' : ', hin') + ': „Ja“ → nichts Altes, keine Frage mehr', !rest.length && !TAB.some((X) => fragt(X, kopie(y), i)), rest.slice(0, 3)); const w = T.antworte(kopie(x), id, false); ck(T.name + ', Karte ' + (i + 1) + (r ? ', zurück' : ', hin') + ': „nur berichtigt“ → keine Frage mehr, nichts gelöscht', !TAB.some((X) => fragt(X, kopie(w), i)) && ordne(T.druck(w)).length >= ordne(T.druck(Z.auszug(kopie(voll), true, true))).length, [ordne(T.druck(w)).length, ordne(T.druck(Z.auszug(kopie(voll), true, true))).length]); });
    // Akte aus einer Fassung ohne gemeinsamen Merker: Namen stehen je Bereich
    const f = kopie(voll), kn = f.personenStand.karte.karten; delete f.personenStand.karte; f.personen.forEach((q) => { delete q.hiess; }); Object.keys(f.personenStand).forEach((b) => { f.personenStand[b].karten = Object.assign({}, kn, f.personenStand[b].karten); });
    ck(T.name + ': alte Akte, nichts geändert → keine Frage', !TAB.some((X) => X.fragt(kopie(f)).some(istPerson)) && J(ordne(T.druck(f))) === J(v0)); f.personen[i].vor = 'Olga'; ck(T.name + ', Karte ' + (i + 1) + ': alte Akte, Karte überschrieben → jeder fragt', TAB.every((X) => fragt(X, kopie(f), i)), TAB.filter((X) => !fragt(X, kopie(f), i)).map((X) => X.name));
  });
});
if (!NUR.length) ck('Test prüft etwas', paare >= Math.floor(TAB.length / TEILE) * 3 * TAB.length && neues > paare / 4 && TAB.length > 20, [paare, neues, TAB.length]);
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (personenfrage-paare)' : 'Personenfrage in allen Paaren von Anträgen: alle ' + n + ' Prüfungen bestanden (' + paare + ' Paare, ' + neues + ' neu ausgefüllt)'); process.exit(rot ? 1 : 0);
