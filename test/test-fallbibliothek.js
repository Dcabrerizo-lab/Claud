// Fallbibliothek (Fahrplan 1e, 12.12.2026): feste Referenzfälle mit Beleg von außen (amtlicher Rechner, amtliches Rechenbeispiel, Gesetz).
// Prüft
//  1. das Schema jedes Falls (Beschreibung, Eingaben, Sollwerte, Beleg mit Quelle + URL + Abrufdatum, Freigabe-Feld, Fassungen),
//  2. jeden Fall in jeder Fassung, in der die Leistung vorkommt (Start-Version, Vollversion, SoLo Pflege & Rente; test/fallbibliothek/pruefe.js),
//  3. dass die Markierung der Fassungen in faelle.json zur App passt (Karten der Pflege-Variante aus src/app.js, Bereiche der Start-Version),
//  4. Gegenproben: ein verfälschter Sollwert muss auffallen,
//  5. dass docs/FALLBIBLIOTHEK.md aktuell ist (sonst: node tools/fallbibliothek-liste.js).
// Toleranzen (je Fall in faelle.json mit Grund): Wohngeld wie test/test-amtlich.js (obere Grenze auf 10 € zum auf 10 € gerundeten amtlichen
// Betrag), sonst 10 € bei Beträgen, die die App auf 10 € rundet; Bedarf ± 1 € (ganze Euro); Pflegebeträge und Pflegegrad genau.
// Fall mit "bekannterFehler": wird sichtbar gemeldet, macht den Test aber nicht rot. Passt er wieder, ist der Test rot (Markierung entfernen).
// Enges Format { leistung, beschreibung, ist }: nur genau diese Abweichung ist gelb, jede andere rot. Seit 12.12.2026 außerdem [fb-pruefarten]:
// mitText, betragVon/spanne, „schon vorhanden“, Rechentag je Fall mit Schaltern (Jahreswechsel), Grenzfälle knapp am grenzwert, Bedarf genau.
// Läuft ohne Internet. Aufruf: node test/test-fallbibliothek.js
'use strict';
const fs = require('fs');
const path = require('path');
const P = require('./fallbibliothek/pruefe.js');
const Liste = require('../tools/fallbibliothek-liste.js');

let n = 0, fehler = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [fallbibliothek] ' + name + (info !== undefined ? ' – ' + (typeof info === 'string' ? info : JSON.stringify(info)) : '')); } };

const D = P.daten();
const F = D.faelle;
const DATUM = /^\d{4}-\d{2}-\d{2}$/;
const KATEGORIEN = ['Grundsicherungsgeld', 'Wohngeld', 'Kinderzuschlag', 'Bildung und Teilhabe', 'Grundsicherung im Alter', 'Pflege', 'Unterhalt/UVG', 'Selbstständige', 'Aufenthalt',
  'Kindergeld', 'Elterngeld/Mutterschaft', 'Hilfe zum Lebensunterhalt', 'Rente/Erwerbsminderung', 'Behinderung', 'Arbeit/Ausbildung', 'Wohnberechtigung', 'Abhängigkeiten', 'Vermögen', 'Jahreswechsel'];

// ---------- 1. Schema ----------
check('mindestens 30 Fälle', F.length >= 30, F.length);
check('Stand und Rechentag gesetzt', DATUM.test(D.stand) && typeof D.rechentag === 'number', [D.stand, D.rechentag]);
const ids = new Set();
for (const f of F) {
  const w = (x) => f.id + ': ' + x;
  check(w('Id F01, F02, … und eindeutig'), /^F\d{2,3}$/.test(f.id) && !ids.has(f.id)); ids.add(f.id);
  check(w('Kategorie bekannt'), KATEGORIEN.includes(f.kategorie), f.kategorie);
  check(w('Titel und Beschreibung'), typeof f.titel === 'string' && f.titel.length > 5 && typeof f.beschreibung === 'string' && f.beschreibung.length > 20);
  check(w('Eingaben (Objekt für src/rules.js evaluate) oder Pflegegutachten'), (f.eingaben && typeof f.eingaben === 'object') || f.pflegeGutachten);
  check(w('Rechentag nicht in den Eingaben (Standard aus faelle.json, je Fall nur als Feld "rechentag")'), !f.eingaben || !('heute' in f.eingaben));
  if (f.rechentag !== undefined) {
    check(w('rechentag ist eine Jahreszahl mit Bruchteil (2026 bis 2028, z. B. 2027.05 = Mitte Januar 2027)'), typeof f.rechentag === 'number' && f.rechentag >= 2026 && f.rechentag < 2029, f.rechentag);
    // Jahreswechsel: Ein Fall ab 2027 nennt, welche Verkündungs-Schalter (src/rules.js R.<name>.verkuendet) er voraussetzt. Wird ein Schalter
    // umgestellt (Gesetz verkündet), ist der Fall rot: Sollwert mit dem verkündeten Wert (BGBl.) neu belegen und "schalter" anpassen.
    if (f.rechentag >= 2027) {
      check(w('Fall ab 2027 nennt die vorausgesetzten Schalter ("schalter": { "estr2027": false, "svrg2027": false })'),
        f.schalter && typeof f.schalter === 'object' && Object.keys(f.schalter).length > 0, f.schalter);
    }
  }
  for (const [k, v] of Object.entries(f.schalter || {})) {
    const ist = P.R.RULES && P.R.RULES[k] ? P.R.gilt(P.R.RULES[k]) : undefined; // verkündet oder endgültig gebilligt (beschlossen)
    check(w('Schalter ' + k + ' steht in src/rules.js wie im Fall vorausgesetzt (' + (v ? 'gilt' : 'gilt nicht') + '; sonst Sollwert mit dem BGBl. neu belegen)'), ist === v, { fall: v, app: ist });
  }
  const soll = Object.entries(f.erwartet || {});
  check(w('mindestens ein Sollwert'), soll.length > 0);
  for (const [id, s] of soll) {
    check(w(id + ': Leistung hat einen Namen in der Liste'), !!P.LEISTUNG[id], id);
    if (id === 'pflegegrad') { check(w('pflegegrad: Grad 0–5'), [0, 1, 2, 3, 4, 5].includes(s.pflegegrad)); continue; }
    check(w(id + ': Einstufung bekannt'), !s.einstufung || !!P.ERLAUBT[s.einstufung], s.einstufung);
    check(w(id + ': prüft Einstufung oder Wert'), !!(s.einstufung || s.betrag != null || s.betragVon != null || s.spanne || s.hoechstens != null || s.bedarf != null || (s.werte || []).length || (s.mitText || []).length || (s.ohneText || []).length));
    check(w(id + ': Toleranz über 0 € nur mit Begründung'), !(s.toleranz > 0) || (typeof s.toleranzGrund === 'string' && s.toleranzGrund.length > 20));
    check(w(id + ': Bedarf-Toleranz über 0 € nur mit Begründung'), !(s.bedarfToleranz > 0) || (typeof s.bedarfToleranzGrund === 'string' && s.bedarfToleranzGrund.length > 20));
    check(w(id + ': mitText/ohneText sind Listen von Textschlüsseln'), ['mitText', 'ohneText'].every((k) => s[k] === undefined || (Array.isArray(s[k]) && s[k].every((t) => typeof t === 'string' && /^[a-zA-Z]\w*\.[\w.]+$/.test(t)))));
    check(w(id + ': werte.nr ist eine ganze Zahl ab 1'), (s.werte || []).every((x) => x.nr === undefined || (Number.isInteger(x.nr) && x.nr >= 1)), (s.werte || []).map((x) => x.nr));
    check(w(id + ': spanne mit von ≤ bis'), !s.spanne || (typeof s.spanne.von === 'number' && typeof s.spanne.bis === 'number' && s.spanne.von <= s.spanne.bis), s.spanne);
  }
  // Beleg von außen: Quelle, https-URL, Abrufdatum (nicht nach dem Stand), Fundstelle; nie die App selbst
  check(w('Beleg vorhanden'), Array.isArray(f.beleg) && f.beleg.length > 0);
  for (const b of f.beleg || []) {
    check(w('Beleg mit Art, Quelle, Fundstelle'), !!(b.art && b.quelle && b.fundstelle), b);
    check(w('Beleg-URL https'), /^https:\/\/[^\s]+\.[a-z]{2,}\//.test(b.url || ''), b.url);
    check(w('Beleg mit Abrufdatum (nicht nach dem Stand)'), DATUM.test(b.abruf || '') && b.abruf <= D.stand, b.abruf);
    check(w('Beleg nicht aus der App (kein Repo, kein src/)'), !/github|Claud|\/src\/|^src\//i.test((b.url || '') + ' ' + b.quelle), b.url);
  }
  // Freigabe: bleibt „offen“, bis David freigibt
  const fr = f.freigabe || {};
  check(w('Freigabe-Feld {wer, wann, status}'), ['offen', 'freigegeben', 'abgelehnt'].includes(fr.status) && 'wer' in fr && 'wann' in fr, fr);
  if (fr.status && fr.status !== 'offen') check(w('Freigabe mit wer und wann'), !!fr.wer && DATUM.test(fr.wann || ''), fr);
  check(w('Fassungen markiert'), f.fassungen && P.FASSUNGEN.every((x) => Array.isArray(f.fassungen[x])), f.fassungen);
  if (f.bekannterFehler !== undefined) {
    const bf = f.bekannterFehler;
    // Neues Format { leistung, beschreibung, ist }: nur diese Abweichung ist gelb; altes Format (Text) übergangsweise für den ganzen Fall
    check(w('bekannterFehler beschreibt den Fehler (Text oder { leistung, beschreibung, ist: { einstufung } / { betrag, toleranz } })'),
      typeof bf === 'string' ? bf.length > 10 : !!(bf && f.erwartet[bf.leistung] && typeof bf.beschreibung === 'string' && bf.beschreibung.length > 10 && bf.ist &&
        ((bf.ist.einstufung && P.ERLAUBT[bf.ist.einstufung]) || typeof bf.ist.betrag === 'number')), bf);
  }
  // Grenzfall: Eingabewert liegt wirklich knapp unter/auf/über dem Grenzwert aus dem Gesetz (pruefe.js grenzPruefung)
  for (const pr of P.grenzPruefung(f, D.rechentag)) check(w(pr.split(':')[0] + ': Eingabewert knapp an der Grenze'), false, pr);
}
for (const k of KATEGORIEN) check('Kategorie „' + k + '“ kommt vor', F.some((f) => f.kategorie === k));
check('[fb-pruefarten] Jahreswechsel: mindestens ein Fall mit Rechentag ab 2027', F.some((f) => f.rechentag >= 2027));
check('[fb-pruefarten] Jahreswechsel: mindestens ein Fall mit Rechentag Ende 2026', F.some((f) => f.rechentag >= 2026.9 && f.rechentag < 2027));
check('[fb-pruefarten] Einstufung „schon vorhanden“ kommt vor', F.some((f) => Object.values(f.erwartet || {}).some((s) => s.einstufung === 'schon vorhanden')));
check('[fb-pruefarten] Prüfart mitText kommt vor', F.some((f) => Object.values(f.erwartet || {}).some((s) => (s.mitText || []).length)));
check('[fb-pruefarten] Prüfart untere Grenze (betragVon/spanne) kommt vor', F.some((f) => Object.values(f.erwartet || {}).some((s) => s.betragVon != null || s.spanne)));
check('Grenzfälle kommen vor (mindestens 6)', F.filter((f) => f.grenzfall).length >= 6, F.filter((f) => f.grenzfall).length);

// ---------- 3. Fassungen: Annahmen über die App ----------
const rules = fs.readFileSync(path.join(P.ROOT, 'src', 'rules.js'), 'utf8');
check('src/rules.js rechnet in allen Fassungen gleich (kein UMFANG/VARIANTE). Sonst je Fassung getrennt rechnen.', !/\bUMFANG\b|\bVARIANTE\b/.test(rules));
check('Start-Version blendet nur Bereiche ohne Leistungskarten aus (geld, ausziehen). Sonst sichtbar() in pruefe.js anpassen.',
  P.UMFAENGE.start.aus.every((b) => ['geld', 'ausziehen'].includes(b)), P.UMFAENGE.start.aus);
check('Pflege-Variante: Karten gelesen', P.VK.karten.includes('pflege') && P.VK.karten.includes('wohngeld') && !P.VK.karten.includes('kiz'), P.VK);

// ---------- 2. Alle Fälle in allen Fassungen ----------
const erg = P.pruefeAlle();
const zahl = { start: [0, 0], voll: [0, 0], pflege: [0, 0] };
const bekannt = [];
for (const x of erg) {
  const f = x.fall;
  for (const fa of P.FASSUNGEN) {
    check(f.id + ': Markierung der Fassung ' + fa + ' passt zur App (sonst faelle.json anpassen)',
      JSON.stringify(f.fassungen[fa]) === JSON.stringify(x.fassungen[fa].leistungen), { markiert: f.fassungen[fa], app: x.fassungen[fa].leistungen });
    if (x.fassungen[fa].leistungen.length) { zahl[fa][0]++; if (x.fassungen[fa].ok) zahl[fa][1]++; }
  }
  const rot = Object.entries(x.je).filter(([, v]) => !v.ok).map(([id, v]) => id + ': ' + v.gruende.join('; '));
  if (f.bekannterFehler && typeof f.bekannterFehler === 'object') {
    // enges Format: nur die genannte Abweichung der genannten Leistung ist bekannt, alles andere rot
    const bf = f.bekannterFehler, v = x.je[bf.leistung];
    const anderes = Object.entries(x.je).filter(([id, y]) => !y.ok && !(id === bf.leistung && P.bekanntPasst(f, id, y))).map(([id, y]) => id + ': ' + y.gruende.join('; '));
    check(f.id + ' ' + f.titel + ': keine Abweichung außer dem bekannten Fehler (' + bf.leistung + ')', anderes.length === 0, anderes.join(' | '));
    if (v && !v.ok && P.bekanntPasst(f, bf.leistung, v)) { bekannt.push(f.id); console.log('BEKANNTER FEHLER [fallbibliothek] ' + f.id + ' ' + f.titel + ': ' + bf.beschreibung + ' (' + bf.leistung + ': ' + v.gruende.join('; ') + ')'); }
    else if (v && v.ok) check(f.id + ': bekannter Fehler ist behoben – Markierung „bekannterFehler“ entfernen', false, bf.beschreibung);
  } else if (f.bekannterFehler) {
    if (rot.length) { bekannt.push(f.id); console.log('BEKANNTER FEHLER [fallbibliothek] ' + f.id + ' ' + f.titel + ': ' + f.bekannterFehler + ' (' + rot.join(' | ') + ')'); }
    else check(f.id + ': bekannter Fehler ist behoben – Markierung „bekannterFehler“ entfernen', false, f.bekannterFehler);
  } else {
    check(f.id + ' ' + f.titel + ' (Fassungen: ' + P.FASSUNGEN.filter((fa) => x.fassungen[fa].leistungen.length).join(', ') + ')', rot.length === 0, rot.join(' | '));
  }
}

// ---------- 4. Gegenproben (verfälschter Sollwert muss rot werden) ----------
const verfaelscht = (id, aendern) => {
  const d = JSON.parse(JSON.stringify(D)); const f = d.faelle.find((x) => x.id === id); aendern(f);
  return P.pruefeAlle({ daten: { rechentag: d.rechentag, faelle: [f] } })[0].ok;
};
check('Gegenprobe: Wohngeld F01 amtlich +30 € fällt auf', verfaelscht('F01', (f) => { f.erwartet.wohngeld.betrag += 30; }) === false);
check('Gegenprobe: Pflegegeld F24 347 -> 348 € fällt auf', verfaelscht('F24', (f) => { f.erwartet.pflege.werte[0].soll = 348; }) === false);
check('Gegenprobe: Einstufung F10 „wahrscheinlich“ fällt auf', verfaelscht('F10', (f) => { f.erwartet.kiz.einstufung = 'wahrscheinlich'; }) === false);
check('Gegenprobe: Pflegegrad F28 4 statt 3 fällt auf', verfaelscht('F28', (f) => { f.erwartet.pflegegrad.pflegegrad = 4; }) === false);
check('Gegenprobe: Bedarf F14 +5 € fällt auf', verfaelscht('F14', (f) => { f.erwartet.ggeld.bedarf += 5; }) === false);
check('Gegenprobe: Bedarf F14 +1 € fällt auf (genau, ohne Toleranz)', verfaelscht('F14', (f) => { f.erwartet.ggeld.bedarf += 1; }) === false);
const mitFeld = (feld) => F.find((f) => Object.values(f.erwartet).some((s) => s[feld] != null && (!Array.isArray(s[feld]) || s[feld].length)) && !f.bekannterFehler);
{ const f = mitFeld('mitText'); if (f) check('Gegenprobe: mitText mit erfundenem Schlüssel (' + f.id + ') fällt auf', verfaelscht(f.id, (x) => { const s = Object.values(x.erwartet).find((y) => (y.mitText || []).length); s.mitText = s.mitText.concat(['kiz.gibtEsNicht']); }) === false); }
{ const f = mitFeld('betragVon'); if (f) check('Gegenprobe: untere Grenze +50 € (' + f.id + ') fällt auf', verfaelscht(f.id, (x) => { const s = Object.values(x.erwartet).find((y) => y.betragVon != null); s.betragVon += 50; }) === false); }
{ const f = mitFeld('spanne'); if (f) check('Gegenprobe: Spanne von −50 € (' + f.id + ') fällt auf', verfaelscht(f.id, (x) => { const s = Object.values(x.erwartet).find((y) => y.spanne); s.spanne.von -= 50; }) === false); }
{ const f = F.find((x) => Object.values(x.erwartet).some((s) => s.einstufung === 'schon vorhanden')); if (f) check('Gegenprobe: „schon vorhanden“ ohne Bezug (' + f.id + ') fällt auf', verfaelscht(f.id, (x) => { x.eingaben.bezug = {}; }) === false); }
{ const f = F.find((x) => x.rechentag >= 2027 && !x.bekannterFehler && Object.values(x.erwartet).some((s) => (s.werte || []).length || s.betrag != null)); if (f) check('Gegenprobe: Jahreswechsel-Fall ' + f.id + ' mit Rechentag 2026 rechnet anders', verfaelscht(f.id, (x) => { x.rechentag = 2026.5; }) === false); }
// Enges Format „bekannterFehler“: andere Abweichung bleibt rot, passende ist bekannt
{ const f = F.find((x) => x.eingaben && !x.bekannterFehler && Object.values(x.erwartet).some((s) => s.einstufung === 'wahrscheinlich'));
  if (f) {
    const id = Object.keys(f.erwartet).find((k) => f.erwartet[k].einstufung === 'wahrscheinlich');
    const x = JSON.parse(JSON.stringify(f)); x.erwartet[id].einstufung = 'unwahrscheinlich';
    x.bekannterFehler = { leistung: id, beschreibung: 'Gegenprobe: App sagt wahrscheinlich', ist: { einstufung: 'wahrscheinlich' } };
    const e = P.pruefeAlle({ daten: { rechentag: D.rechentag, faelle: [x] } })[0];
    check('[fb-pruefarten] Gegenprobe: bekannterFehler (eng) passt auf die genannte Abweichung', P.bekanntPasst(x, id, e.je[id]));
    x.bekannterFehler.ist = { einstufung: 'möglich' };
    check('[fb-pruefarten] Gegenprobe: bekannterFehler (eng) mit anderem Fehlwert passt nicht (bleibt rot)', !P.bekanntPasst(x, id, e.je[id]));
  } }
// Grenzprüfung: verschobener Eingabewert (5 Schritte weg) muss auffallen
{ const f = F.find((x) => typeof x.grenze === 'string' && x.pruefFeld && typeof x.grenzwert === 'number');
  if (f) { const x = JSON.parse(JSON.stringify(f)); x.grenzwert += 5 * (x.schritt || 1) * (/unter/.test(x.seite) ? -1 : 1); check('[fb-pruefarten] Gegenprobe: Grenzwert um 5 Schritte verschoben (' + f.id + ') fällt auf', P.grenzPruefung(x, D.rechentag).length > 0); }
  else check('Gegenprobe Grenzwert: Fall mit grenzwert und pruefFeld vorhanden', false); }

// ---------- 5. Freigabeliste aktuell ----------
const md = path.join(P.ROOT, 'docs', 'FALLBIBLIOTHEK.md');
check('docs/FALLBIBLIOTHEK.md ist aktuell (neu erzeugen: node tools/fallbibliothek-liste.js)', fs.existsSync(md) && fs.readFileSync(md, 'utf8') === Liste.erzeuge(erg));

const je = P.FASSUNGEN.map((fa) => P.NAME[fa] + ' ' + zahl[fa][1] + '/' + zahl[fa][0]).join(', ');
console.log(fehler ? fehler + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN' : '[fallbibliothek] ' + F.length + ' Referenzfälle bestanden (' + je + (bekannt.length ? '; bekannte Fehler: ' + bekannt.join(', ') : '') + '), ' + n + ' Prüfungen');
process.exit(fehler ? 1 : 0);
