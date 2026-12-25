// Hilfen für test-fragen-wohngeld.js, -wbs.js, -rundfunk.js: Zufallshaushalte (auch mit alten und widersprüchlichen Angaben) und Prüfung aller Texte einer Tabelle.
// gemeinsam: src/fragen/gemeinsam.js, sobald sie da ist; bis dahin eine kleine Ersatztabelle nur für diesen Test.
'use strict';
const fs = require('fs'), path = require('path'), A = require('../src/akte.js');
const TAG = '2026-12-25', echt = path.join(__dirname, '..', 'src', 'fragen', 'gemeinsam.js');
const feld = (id, art, wahl, zufall) => ({ art, text: 'Ersatzfrage ' + id, wahl, zufall, lies: (k) => k.p[id], setz: (k, v) => { k.p[id] = v; } });
const ersatz = { seiten: { person: { titel: 'x' }, familie: { titel: 'x' }, wohnen: { titel: 'x' }, arbeit: { titel: 'x' } }, gruende: {}, hand: {}, fragen: {
  personenWohnung: { art: 'zahl', text: 'Ersatzfrage', lies: (k) => k.a.personenWohnung, setz: (k, v) => { k.a.personenWohnung = v; } },
  familienstand: feld('familienstand', 'wahl', A.FAM.map((x) => [x, x])), beziehung: feld('beziehung', 'wahl', ['leiblich', 'partnerkind', 'geschwister', 'sonstig'].map((x) => [x, x])), erwerb: feld('erwerb', 'wahl', ['an', 'be', 'se', 'az', 're', 'al', 'so'].map((x) => [x, x])), plz: feld('plz', 'text', null, () => '10115'),
  geb: feld('geb', 'datum', null, (k, z) => '0' + z.zahl(1, 9) + '.0' + z.zahl(1, 9) + '.' + (k.p.rolle === 'kind' ? z.zahl(2000, 2025) : z.zahl(1940, 2005))) } };
['vor', 'nach', 'geburtsort', 'geburtsland', 'staat', 'str', 'nr', 'ort', 'tel'].forEach((id) => { ersatz.fragen[id] = feld(id, 'text'); });
const gemeinsam = fs.existsSync(echt) ? require(echt) : ersatz;

function haushalt(z) {
  const vielleicht = (o, k, l) => { if (z() < 0.6) o[k] = z.aus(l); }, personen = [{ rolle: 'ich', jn: {} }], pa = z() < 0.5, kinder = z.aus([0, 0, 1, 1, 2, 3, 5]);
  if (pa) personen.push({ rolle: 'partner', jn: {} }); for (let i = 0; i < kinder; i++) personen.push({ rolle: 'kind', jn: {} }); if (z() < 0.2) personen.push({ rolle: 'andere', jn: {} });
  personen.forEach((p, i) => {
    vielleicht(p, 'vor', ['Mira', 'Leo', 'Ada', 'Tom']); vielleicht(p, 'nach', ['Kaya', 'Müller']); vielleicht(p, 'staat', ['deutsch', 'türkisch']); vielleicht(p, 'geburtsort', ['Izmir', 'Kiel']); vielleicht(p, 'geburtsland', ['Türkei', 'Deutschland']);
    vielleicht(p, 'geb', p.rolle === 'kind' ? ['01.02.2024', '03.04.2016', '05.06.2010', '07.08.2002'] : ['04.05.1990', '06.07.1955', '08.09.1999']); vielleicht(p, 'familienstand', p.rolle === 'kind' ? ['ledig'] : A.FAM); if (p.rolle === 'kind') vielleicht(p, 'beziehung', ['leiblich', 'partnerkind', 'geschwister', 'sonstig']);
    if (!i) { vielleicht(p, 'str', ['Musterweg']); vielleicht(p, 'plz', ['10115', '1011']); }
    // Alte Angaben, auch halbe und widersprüchliche
    if (z() < 0.3) p.brutto = [{ art: z.aus(['Lohn', 'Trinkgeld', '']), betrag: z.aus(['1.850', '99,5', 'viel']), turnus: z.aus(['monat', 'woche', undefined]) }]; if (z() < 0.2) p.bruttoKeine = true;
    vielleicht(p.jn, 'zahltUnterhalt', ['ja', 'nein']); vielleicht(p.jn, 'betreuer', ['ja', 'nein']); if (p.rolle === 'kind') vielleicht(p, 'kg', [{ status: 'beziehe' }, { status: 'andere' }]);
  });
  return A.kennungen({ v: 1, personen });
}
// Alle Texte einer Tabelle, auch Auswahl, Erklärungen und Felder der Listen: nichts leer oder kaputt, keine Paragrafen, Längen
function texte(T, kontexte) {
  const fehler = new Set(), wert = (v, k) => (typeof v === 'function' ? v(k) : v), pruef = (wo, t, max, leer) => { if ((!t && !leer) || /undefined|null|NaN|\[object|\{n\}/.test(t || '') || /§|\bi\. ?S\.|\bggf\./.test(t || '')) fehler.add(wo + ': ' + t); if (String(t || '').length > max) fehler.add(wo + ': zu lang (' + String(t).length + ')'); };
  const frage = (id, q, k) => {
    pruef(id, wert(q.text, k), 160); pruef(id + ' Hilfe', wert(q.hilfe, k), 140, true); if (q.wahl) wert(q.wahl, k).forEach((w) => { pruef(id + ' Auswahl ' + w[0], w[1], 90); pruef(id + ' Erklärung ' + w[0], w[2], 140, true); });
    Object.keys(q.felder || {}).forEach((f) => frage(id + '.' + f, q.felder[f], Object.assign({ eintrag: {} }, k)));
  };
  kontexte.forEach((k) => Object.keys(T.fragen).forEach((id) => frage(id, T.fragen[id], k)));
  Object.keys(T.hand).forEach((h) => { if (typeof T.hand[h] !== 'function') pruef('von Hand ' + h, T.hand[h], 200); }); Object.keys(T.gruende).forEach((g) => pruef('Grund ' + g, T.gruende[g], 140)); [T.name, T.kurz].concat(Object.values(T.seiten).map((s) => s.titel)).forEach((t) => pruef('Kopf', t, 140));
  return [...fehler];
}
// „Meine Angaben“ leert eine Antwort probeweise mit setz(k, []) bzw. setz(k, ''): Danach muss sie offen sein, nie „nein“ oder „keine“
function leerbar(T, antworten, offen) {
  return antworten.filter(([id, k, v]) => { const q = T.fragen[id]; q.setz(k, v); if (offen(id, k)) return true; q.setz(k, Array.isArray(v) ? [] : ''); return !offen(id, k); }).map((x) => x[0]);
}
const kontext = (a, i, land, x) => { const name = (j) => String((a.personen[j] || {}).vor || '').trim() || (j ? 'Diese Person' : 'Du'); return { a, i, p: a.personen[i], tag: TAG, land, x: x || {}, name: name(i), namen: name }; };
module.exports = { TAG, gemeinsam, haushalt, texte, leerbar, kontext };
