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
    vielleicht(p, 'geb', p.rolle === 'kind' ? ['01.02.2024', '03.04.2016', '05.06.2010', '07.08.2002'] : ['04.05.1990', '06.07.1955', '08.09.1999']); vielleicht(p, 'familienstand', p.rolle === 'kind' ? ['ledig'] : A.FAM); if (p.rolle === 'andere') vielleicht(p, 'wgVerwandt', ['eltern', 'nah', 'fern', 'nein']); if (p.rolle === 'kind') vielleicht(p, 'beziehung', ['leiblich', 'partnerkind', 'geschwister', 'sonstig']);
    if (!i) { vielleicht(p, 'str', ['Musterweg']); vielleicht(p, 'plz', ['10115', '1011']); }
    // Alte Angaben, auch halbe und widersprüchliche
    if (z() < 0.3) p.brutto = [{ art: z.aus(['Lohn', 'Trinkgeld', '']), betrag: z.aus(['1.850', '99,5', 'viel']), turnus: z.aus(['monat', 'woche', undefined]) }]; if (z() < 0.2) p.bruttoKeine = true;
    vielleicht(p.jn, 'zahltUnterhalt', ['ja', 'nein']); vielleicht(p.jn, 'betreuer', ['ja', 'nein']); if (p.rolle === 'kind') vielleicht(p, 'kg', [{ status: 'beziehe' }, { status: 'andere' }]);
  });
  return A.kennungen({ v: 1, personen });
}
// „Ehrlicher Nutzer“: ein Haushalt mit festen Tatsachen; wahr(k, id) gibt dazu die immer gleiche Antwort
function ehrlicherHaushalt(z) {
  const pa = z() < 0.5, zahl = z.aus([0, 0, 1, 2, 3, 4]), p = (rolle, geb, mehr) => Object.assign({ rolle, geb, jn: {} }, mehr), alt = z() < 0.2;
  const personen = [p('ich', alt ? '04.05.1955' : '04.05.1990')].concat(pa ? [p('partner', alt ? '01.02.1950' : '01.02.1988')] : []); for (let i = 0; i < zahl; i++) personen.push(p('kind', z.aus(['01.02.2020', '03.04.2012'])));
  if (z() < 0.4) personen.push(p('andere', '04.05.1949')); const a = A.kennungen({ v: 1, personen }), kinder = zahl, ehe = pa && z() < 0.6, schwanger = z() < 0.2, gast = personen.findIndex((x) => x.rolle === 'andere'), verwandt = z.aus(['eltern', 'nah', 'fern', 'nein']);
  const wer = (l) => (l.length ? l.map(String) : ['Keine']), geld = personen.map((x) => x.rolle !== 'kind' && z() < 0.7), zahlt = personen.map((x) => x.rolle !== 'kind' && z() < 0.2), sb = personen.map(() => z() < 0.2), kg = personen.map((x) => x.rolle === 'kind' ? z.aus(['beziehe', 'andere']) : ''), ja = (b) => (b ? 'ja' : 'nein');
  if (z() < 0.5) personen.forEach((x, i) => { x.jn.zahltUnterhalt = ja(zahlt[i]); }); if (z() < 0.5) personen.forEach((x, i) => { if (x.rolle === 'kind') x.kg = { status: kg[i] }; }); // schon in anderen Anträgen wahr beantwortet
  const sicht = (k) => (k.a.personen || []).map((x, i) => i).filter((i) => !i || /partner|kind/.test(personen[i].rolle)), allein = !pa && kinder > 0, fest = {
    vor: 'Mira', nach: 'Kaya', staat: 'deutsch', geburtsort: 'Kiel', geburtsland: 'Deutschland', str: 'Musterweg', nr: '4', plz: '10115', ort: 'Berlin', mitVerwandt: verwandt, geschwisterArt: 'neffe',
    schonDa: ja(z() < 0.8), nichtHaushalt: ja(gast > 0 && /^(fern|nein)$/.test(verwandt)), unterhaltZahlen: undefined, flaeche: '72,5', gesamtmiete: '900', kindergeld: undefined, personenWohnung: String(personen.length + 1), transfer: ja(z() < 0.3), statusBE: z.aus(['haupt', 'ohne', 'eigentum']), ohneWohnung: ja(z() < 0.2),
    schwanger: ja(schwanger), entbindung: '01.04.2027', alleinKind: ja(allein), alleinErwerb: ja(allein), DB_allein: ja(allein), BY_allein: ja(allein), BB_allein: ja(allein), BY_kinder3: ja(kinder >= 3), DB_kinder3: ja(kinder >= 3), BY_kinder: ja(kinder && kinder < 3), BB_kinder: ja(kinder), BY_alt: ja(alt || gast > 0), BB_alt: ja(alt || gast > 0), DB_alt: ja(alt || gast > 0), BY_schwanger: ja(schwanger), BB_schwanger: ja(schwanger) };
  const wahr = (k, id, auswahl) => {
    const i = k.i, id2 = id.replace(/^kreis:/, ''); if (id.startsWith('kreis:')) return undefined; // Bündel: je Auswahl
    if (id === 'familienstand') return personen[i].rolle === 'kind' ? 'ledig' : ehe && personen[i].rolle !== 'andere' ? 'verheiratet' : 'ledig'; if (id === 'beziehung') return 'geschwister'; if (id === 'geb') return personen[i].geb;
    if (id === 'unterhaltZahlen') return ja((k.a.personen).some((x, j) => zahlt[j] && (x.rolle !== 'andere' || /^(eltern|nah)$/.test(verwandt)))); if (id === 'status') return kg[i]; if (id === 'kindergeld') return k.land === 'BE' ? (auswahl ? ja(!i && kg.includes('beziehe')) : undefined) : ja(kg.includes('beziehe'));
    if (id === 'brutto') return geld[i] ? [{ art: 'Lohn', betrag: '1850', turnus: 'monat' }] : []; if (id === 'einnahmen') return geld[i] ? [{ b: 8, jahr: '22200', monat: '1850' }] : [];
    if (id === 'einkuenfte') return wer(sicht(k).filter((j) => geld[j] && (k.land !== 'BY' || j))); if (id === 'schwerbehindert') return wer(sicht(k).filter((j) => sb[j]));
    return fest[id2];
  };
  return { akte: a, wahr };
}
// Alle Texte einer Tabelle, auch Auswahl, Erklärungen und Felder der Listen: nichts leer oder kaputt, keine Paragrafen, Längen
function texte(T, kontexte) {
  const fehler = new Set(), wert = (v, k) => (typeof v === 'function' ? v(k) : v), pruef = (wo, t, max, leer) => { if ((!t && !leer) || /undefined|null|NaN|\[object|\{n\}/.test(t || '') || /§|\bi\. ?S\.|\bggf\./.test(t || '')) fehler.add(wo + ': ' + t); if (String(t || '').length > max) fehler.add(wo + ': zu lang (' + String(t).length + ')'); };
  const frage = (id, q, k) => {
    pruef(id, wert(q.text, k), 160); pruef(id + ' Hilfe', wert(q.hilfe, k), 140, true); if (q.wahl) wert(q.wahl, k).forEach((w) => { pruef(id + ' Auswahl ' + w[0], w[1], 90); pruef(id + ' Erklärung ' + w[0], w[2], 140, true); });
    Object.keys(q.felder || {}).forEach((f) => frage(id + '.' + f, q.felder[f], Object.assign({ eintrag: {} }, k)));
  };
  kontexte.forEach((k) => Object.keys(T.fragen).forEach((id) => frage(id, T.fragen[id], k)));
  Object.keys(T.hand).forEach((h) => { if (typeof T.hand[h] !== 'function') pruef('von Hand ' + h, T.hand[h], 200); }); Object.keys(T.gruende).forEach((g) => pruef('Grund ' + g, typeof T.gruende[g] === 'function' ? T.gruende[g]({ x: {} }) : T.gruende[g], 140)); [T.name, T.kurz].concat(Object.values(T.seiten).map((s) => s.titel)).forEach((t) => pruef('Kopf', t, 140));
  return [...fehler];
}
// „Meine Angaben“ leert eine Antwort probeweise mit setz(k, []) bzw. setz(k, ''): Danach muss sie offen sein, nie „nein“ oder „keine“
function leerbar(T, antworten, offen) {
  return antworten.filter(([id, k, v]) => { const q = T.fragen[id]; q.setz(k, v); if (offen(id, k)) return true; q.setz(k, Array.isArray(v) ? [] : ''); return !offen(id, k); }).map((x) => x[0]);
}
// Jeder Wert, der in den Antrag kommt, muss bei „Stimmt das noch?“ zu sehen sein. Übersetzte Auswahlwerte (Familienstand, Verhältnis, Beschäftigung, Zeitraum) stehen dort in Alltagssprache
function ungesehen(eintraege, zeilen) {
  const da = JSON.stringify(zeilen).toLowerCase(); return eintraege.filter((e) => e.wert !== undefined && !/(fs|zu|er|svt|mit|t\d)$/.test(e.k) && !/^(Familienstand|Verhältnis|Einnahmen)/.test(e.name || '')).filter((e) => String(e.wert).replace(/\((monatlich|jährlich|wöchentlich|täglich|einmalig|M|J|T)\)/g, '').replace(/monatlich|jährlich|wöchentlich|täglich|einmalig|brutto|keine einnahmen/gi, '').split(/[\s,;]+/).some((w) => w && !da.includes(w.toLowerCase()))).map((e) => (e.k || e.name) + '=' + e.wert);
}
const kontext = (a, i, land, x) => { const name = (j) => String((a.personen[j] || {}).vor || '').trim() || (j ? 'Diese Person' : 'Du'); return { a, i, p: a.personen[i], tag: TAG, land, x: x || {}, name: name(i), namen: name }; };
module.exports = { TAG, gemeinsam, haushalt, ehrlicherHaushalt, texte, leerbar, ungesehen, kontext };
