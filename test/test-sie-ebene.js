// Tests: Sie-Ebene von „SoLo Pflege & Rente“ (src/lang/sie/*.json, nur VARIANTE=pflege; Entscheidung David 24.11.2026)
// - Kein erreichbarer Text der Pflege-Variante spricht mit Du an: Deutsch und Einfache Sprache (Heuristik aus tools/sie-schluessel.js),
//   tr, ru, uk, pl, ro, fr (eindeutige Du-Pronomen und Du-Imperative, Ausnahmen unten mit Grund).
// - Jeder Schlüssel der Sie-Ebene gibt es in der Grundfassung und er gehört nicht zu den neuen Namensräumen der Variante.
// - Platzhalter und Zahlen sind in Grundtext und Sie-Fassung gleich (nur die Anrede ändert sich).
// - Die Sie-Ebene wirkt nur in der Pflege-Variante: SoLo lädt sie nicht.
'use strict';
const fs = require('fs');
const path = require('path');
const build = require('../scripts/build.js');
const S = require('../tools/sie-schluessel.js');

let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info) : ''); } };
const ORDNER = path.join(__dirname, '..', 'src', 'lang', 'sie');
const SPRACHEN = ['de', 'einfach', 'tr', 'ru', 'uk', 'pl', 'ro', 'fr'];
const lies = (l) => JSON.parse(fs.readFileSync(path.join(ORDNER, l + '.json'), 'utf8'));
const ph = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join();
const zahlen = (s) => (String(s).replace(/\{\w+\}/g, '').match(/\d+(?:[.,]\d+)*/g) || []).sort().join();

// Eindeutige Du-Formen je Sprache und Satz-Imperative der Du-Form (test/sie-du-formen.js); kurze Schaltflächen und Überschriften
// sind in pl, ro und tr üblich und bleiben (Ausnahmeliste unten)
const { DU, IMP, kurz } = require('./sie-du-formen.js');
// Ausnahmen mit Grund
const AUSNAHMEN = {
  // Handlungs-Überschriften und Schaltflächen: Du-Imperativ ist in pl, ro und tr die übliche Form (wie „Usuń“, „Șterge“, „Sil“)
  pl: ['pa.hoeher', 'bp.sa.h', 'bp.nk.h', 'pfl.ui.aktion.antrag.titel', 'pfl.ui.aktion.hoeher.titel', 'pfl.ui.aktion.gutachten.text'],
  ro: ['pa.hoeher', 'bp.sa.h', 'bp.nk.h', 'f.auf.antraegeOffen', 'kw.h', 'pfl.ui.aktion.antrag.titel', 'pfl.ui.aktion.gutachten.text',
    // „Verifică …“ ist hier 3. Person („prüft die Stelle“), keine Anrede
    't.emrente.unklar', 't.verm.lvUnsicher'],
  tr: ['l.alle', 'vg.auto.unter', 'pa.hoeher', 'f.mehrWege', 'fri.art.anh', 'bp.sa.h', 'bp.nk.h', 'f.auf.antraegeOffen', 'pfl.ui.aktion.antrag.titel', 'pfl.ui.aktion.hoeher.titel', 'pfl.ui.aktion.gutachten.text'],
};

// Grundtexte (ohne Sie-Ebene) und fertige Texte der Pflege-Variante
const { I18N: GRUND, EINF: GRUND_EINF } = S.grundtexte();
const vari = build.variante('pflege');
const src = build.i18nSource(vari);
const I18N = new Function('module', src + ';return I18N;')({});
const EINF = new Function('module', src + ';return I18N_EINFACH;')({});
const neu = S.neueNamensraeume();
const erreichbar = Object.keys(I18N.de).filter((k) => !neu.has(k) && S.erreichbar(k) && !S.FALSCH_POSITIV.includes(k));

// 1. Dateien und Schlüssel
SPRACHEN.forEach((l) => {
  ok(`${l}.json vorhanden`, fs.existsSync(path.join(ORDNER, l + '.json')));
  const o = lies(l);
  Object.entries(o).forEach(([k, t]) => {
    ok(`${l} ${k}: Schlüssel in der Grundfassung`, k in GRUND.de);
    ok(`${l} ${k}: kein Schlüssel der neuen Namensräume der Variante (sen-ui, senioren, vorlesen, sen-ux …)`, !neu.has(k));
    const basis = l === 'de' ? GRUND.de[k] : l === 'einfach' ? (GRUND_EINF[k] !== undefined ? GRUND_EINF[k] : GRUND.de[k]) : GRUND[l][k];
    ok(`${l} ${k}: Grundtext vorhanden`, typeof basis === 'string', basis);
    ok(`${l} ${k}: Text nicht leer`, typeof t === 'string' && t.trim() !== '');
    if (typeof basis !== 'string' || typeof t !== 'string') return;
    ok(`${l} ${k}: Platzhalter gleich`, ph(basis) === ph(t), [basis, t]);
    ok(`${l} ${k}: Zahlen gleich`, zahlen(basis) === zahlen(t), [basis, t]);
    ok(`${l} ${k}: ändert etwas`, basis !== t);
  });
});

// 2. Deutsch und Einfache Sprache: keine Du-Anrede in erreichbaren Texten
ok('alle Du-Texte haben eine Sie-Fassung', S.fehlend().length === 0, S.fehlend());
erreichbar.forEach((k) => {
  ok(`de ${k}: keine Du-Anrede`, !S.hatDu(I18N.de[k]), I18N.de[k]);
  if (EINF[k] !== undefined) ok(`einfach ${k}: keine Du-Anrede`, !S.hatDu(EINF[k]), EINF[k]);
});
// Schlüssel der neuen Namensräume (sen-ui, senioren, vorlesen, sen-ux): auch die wirksame Einfache Sprache ohne Du
// (Lücke gefunden: home.gruss war in sen-ui/de.json überschrieben, Einfache Sprache fiel auf „Schön, dass du da bist.“ zurück)
S.neueNamensraeume().forEach((k) => {
  if (typeof I18N.de[k] === 'string') ok(`de (neu) ${k}: keine Du-Anrede`, !S.hatDu(I18N.de[k]), I18N.de[k]);
  if (EINF[k] !== undefined) ok(`einfach (neu) ${k}: keine Du-Anrede`, !S.hatDu(EINF[k]), EINF[k]);
});

// 3. Übersetzungen: keine eindeutigen Du-Formen in erreichbaren Texten
Object.keys(DU).forEach((l) => {
  const aus = AUSNAHMEN[l] || [];
  erreichbar.forEach((k) => {
    const t = I18N[l][k];
    if (typeof t !== 'string' || aus.includes(k)) return;
    const m = t.match(DU[l]) || (IMP[l] && !kurz(t) && t.match(IMP[l]));
    ok(`${l} ${k}: keine Du-Anrede`, !m, m && [m[0], t]);
  });
  aus.forEach((k) => ok(`${l} Ausnahme ${k} ist erreichbar und vorhanden`, erreichbar.includes(k) && typeof I18N[l][k] === 'string'));
});

// 4. Nur in der Pflege-Variante
Object.entries(build.VARIANTEN).forEach(([id, v]) => {
  ok(`Variante ${id}: Sie-Ebene nur bei pflege`, (id === 'pflege') === v.sprachOrdner.includes('sie'));
});
ok('pflege lädt die Sie-Ebene zuletzt', vari.sprachOrdner[vari.sprachOrdner.length - 1] === 'sie');
const soloSrc = build.i18nSource(build.variante('solo'));
const SOLO = new Function('module', soloSrc + ';return I18N;')({});
const sieDe = lies('de');
ok('SoLo behält die Du-Fassung', Object.keys(sieDe).every((k) => SOLO.de[k] !== sieDe[k] || GRUND.de[k] === sieDe[k]));

console.log(`Sie-Ebene: ${n - f}/${n} Prüfungen ok`);
if (f) process.exit(1);
