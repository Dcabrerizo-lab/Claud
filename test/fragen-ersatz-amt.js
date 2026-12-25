// Kleine Ersatztabelle für die Tests der Fragen-Tabellen Sozialhilfe, Unterhaltsvorschuss, Bildung: Fragen, die src/fragen/gemeinsam.js stellt. Gibt es die Datei, gelten ihre Fragen; hier bleibt nur, was dort fehlt.
'use strict';
const fs = require('fs'), path = require('path'), zwei = (n) => String(n).padStart(2, '0');
const f = (id, art, text, mehr) => Object.assign({ art, text, lies: (k) => k.p[id], setz: (k, v) => { k.p[id] = v; } }, mehr), g = (id, art, text, mehr) => Object.assign({ art, text, lies: (k) => k.a[id], setz: (k, v) => { k.a[id] = v; } }, mehr);
const FAM = ['ledig', 'verheiratet', 'getrennt', 'geschieden', 'verwitwet', 'eingetragen', 'aufgehoben'].map((x) => [x, x]);
const geb = (k, z) => zwei(z.zahl(1, 28)) + '.' + zwei(z.zahl(1, 11)) + '.' + (k.p.rolle === 'kind' ? z.zahl(2003, 2026) : z.zahl(1945, 2000));
const ERSATZ = {
  seiten: { person: {}, familie: {}, haushalt: {}, wohnen: {}, heizung: {}, miete: {}, kasse: {} },
  fragen: {
    vor: f('vor', 'text', 'Vorname?'), nach: f('nach', 'text', 'Familienname?'), geb: f('geb', 'datum', 'Geboren am?', { zufall: geb }), geburtsort: f('geburtsort', 'text', 'Geburtsort?'), staat: f('staat', 'text', 'Staat?', { zufall: (k, z) => z.aus(['deutsch', 'deutsch', 'Syrien', 'Polen']) }),
    str: f('str', 'text', 'Straße?'), nr: f('nr', 'text', 'Nummer?'), plz: f('plz', 'text', 'Postleitzahl?', { zufall: () => '91054' }), ort: f('ort', 'text', 'Ort?'), familienstand: f('familienstand', 'wahl', 'Familienstand?', { wahl: FAM }), familienstandSeit: { art: 'datum', weiss: true, text: 'Seit wann?', zufall: (k, z) => (z() < 0.2 ? 'weiss' : '01.02.2024'), lies: (k) => { const s = k.p.familienstandSeit || {}; return s.stand !== k.p.familienstand ? undefined : s.weiss ? 'weiss' : s.am; }, setz: (k, v) => { k.p.familienstandSeit = v === 'weiss' ? { stand: k.p.familienstand, weiss: true } : { stand: k.p.familienstand, am: v }; } },
    wohnen: g('wohnen', 'wahl', 'Wie wohnt ihr?', { wahl: [['miete', 'Miete'], ['eigentum', 'Eigentum'], ['keine', 'keine Kosten']] }), personenWohnung: g('personenWohnung', 'zahl', 'Wie viele?', { zufall: (k, z) => String(k.a.personen.length + z.zahl(0, 2)) }), warmwasser: g('warmwasser', 'wahl', 'Warmwasser?', { wahl: [['zentral', 'zentral'], ['dezentral', 'dezentral']] }),
    kasse: f('kasse', 'text', 'Krankenkasse?'), pauschal: g('pauschal', 'jn', 'Ein Betrag für alles?'), sonstigeKosten: g('sonstigeKosten', 'jn', 'Noch etwas?'), grundmiete: g('grundmiete', 'betrag', 'Miete?'), nebenkosten: g('nebenkosten', 'betrag', 'Nebenkosten?'), heizkosten: g('heizkosten', 'betrag', 'Heizung?'), pauschalmiete: g('pauschalmiete', 'betrag', 'Alles zusammen?'), sonstigerBetrag: g('sonstigerBetrag', 'betrag', 'Wie viel?')
  }, hand: {}, gruende: {}
};
function gemeinsam() {
  const p = path.join(__dirname, '../src/fragen/gemeinsam.js'), G = fs.existsSync(p) ? require(p) : {}, aus = {}; ['seiten', 'fragen', 'hand', 'gruende'].forEach((t) => { aus[t] = Object.assign({}, ERSATZ[t], G[t]); });
  Object.keys(ERSATZ.fragen).forEach((id) => { const e = ERSATZ.fragen[id], q = aus.fragen[id]; if (e.zufall && q !== e) aus.fragen[id] = Object.assign({}, q, { zufall: e.zufall }); }); // Zufallsantworten passend zum Alter der Rolle
  return aus;
}
// Alle Texte einer Tabelle auf Amtsdeutsch und kaputte Platzhalter prüfen → Liste der Funde
function sprache(texte) { return texte.filter((t) => /§|undefined|null|\{|[a-zäöü,„] Sie\b|\bIhre?[mnrs]?\b|Person \d|falsche Leistung/.test(t)); }
// Eine Auswahl, die schon gespeichert und gültig ist, darf fehlende() nicht noch einmal ohne Grund nennen: Auf dem Bildschirm sähe die Frage beantwortet aus und „Weiter“ ginge trotzdem nicht → Liste der Funde
function vorbelegt(T, a, l, tag) {
  return l.filter((x) => { const q = T.fragen[x.id]; if (!q || x.grund || !/^(jn|wahl|person|mehr)$/.test(q.art || '')) return false; const k = { a, tag, x, form: x.form, i: x.person == null ? null : x.person, p: x.person == null ? null : a.personen[x.person] }, v = q.lies(k), w = q.art === 'jn' ? ['ja', 'nein'] : (typeof q.wahl === 'function' ? q.wahl(k) : q.wahl).map((y) => y[0]); return Array.isArray(v) ? v.length > 0 : v != null && v !== '' && w.includes(v); }).map((x) => x.id);
}
// Haushalt zufällig, aber gültig zu Ende beantworten (für Prüfungen am fertigen Antrag)
function beantworte(T, G, a, fehlende, tag, z) { const { antwort } = require('./fragen-lauf.js'); let l, s = 0; while ((l = (T.lauf(a, tag, ''), fehlende(a))).length && s++ < 1500) { const x = l[0], q = T.fragen[x.id] || G.fragen[x.id], k = { a, privat: null, tag, land: '', x, form: x.form, i: x.person == null ? null : x.person, p: x.person == null ? null : a.personen[x.person], name: '' }; q.setz(k, antwort(q, k, z)); } return a; }
// Jede Frage steht für sich: „das“ und „es“ ohne Hauptwort („Wie viel ist das?“) → Liste der Funde. Dieselbe Regel wie textfunde() des Fragen-Bildschirms, hier über alle Fragen und Felder der Tabelle
function unklar(T, kontexte) {
  const aus = {}, pruefe = (q, id) => { kontexte(id).forEach((k) => { let t; try { t = typeof q.text === 'function' ? q.text(k) : q.text; } catch (x) { return; } if (/(?:^|\s)(?:das|dies|es|dafür)(?=[?.,]|\s(?!(?:[a-zäöüß]+(?:e|en|es|er) )?[A-ZÄÖÜ]))/i.test(String(t || '').replace(/(?:gibt|geht|gab) es/gi, ''))) aus[id + ': ' + t] = 1; }); Object.values(q.felder || {}).forEach((f) => pruefe(f, id)); };
  Object.keys(T.fragen).forEach((id) => pruefe(T.fragen[id], id)); return Object.keys(aus);
}
module.exports = { gemeinsam, unklar, sprache, vorbelegt, beantworte };
