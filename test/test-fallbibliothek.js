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
  check(w('Rechentag nicht im Fall (kommt aus faelle.json)'), !f.eingaben || !('heute' in f.eingaben));
  const soll = Object.entries(f.erwartet || {});
  check(w('mindestens ein Sollwert'), soll.length > 0);
  for (const [id, s] of soll) {
    check(w(id + ': Leistung hat einen Namen in der Liste'), !!P.LEISTUNG[id], id);
    if (id === 'pflegegrad') { check(w('pflegegrad: Grad 0–5'), [0, 1, 2, 3, 4, 5].includes(s.pflegegrad)); continue; }
    check(w(id + ': Einstufung bekannt'), !s.einstufung || !!P.ERLAUBT[s.einstufung], s.einstufung);
    check(w(id + ': prüft Einstufung oder Wert'), !!(s.einstufung || s.betrag != null || s.hoechstens != null || s.bedarf != null || (s.werte || []).length));
    check(w(id + ': Toleranz über 0 € nur mit Begründung'), !(s.toleranz > 0) || (typeof s.toleranzGrund === 'string' && s.toleranzGrund.length > 20));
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
  if (f.bekannterFehler !== undefined) check(w('bekannterFehler beschreibt den Fehler'), typeof f.bekannterFehler === 'string' && f.bekannterFehler.length > 10);
}
for (const k of KATEGORIEN) check('Kategorie „' + k + '“ kommt vor', F.some((f) => f.kategorie === k));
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
  if (f.bekannterFehler) {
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

// ---------- 5. Freigabeliste aktuell ----------
const md = path.join(P.ROOT, 'docs', 'FALLBIBLIOTHEK.md');
check('docs/FALLBIBLIOTHEK.md ist aktuell (neu erzeugen: node tools/fallbibliothek-liste.js)', fs.existsSync(md) && fs.readFileSync(md, 'utf8') === Liste.erzeuge(erg));

const je = P.FASSUNGEN.map((fa) => P.NAME[fa] + ' ' + zahl[fa][1] + '/' + zahl[fa][0]).join(', ');
console.log(fehler ? fehler + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN' : '[fallbibliothek] ' + F.length + ' Referenzfälle bestanden (' + je + (bekannt.length ? '; bekannte Fehler: ' + bekannt.join(', ') : '') + '), ' + n + ' Prüfungen');
process.exit(fehler ? 1 : 0);
