// Für die Tests der Fragen-Tabellen Kindergeld, Kinderzuschlag, Elterngeld: Ersatz für src/fragen/gemeinsam.js (nur Stammdaten; die echte Tabelle geht vor, sobald es sie gibt) und Zufallshaushalte.
'use strict';
const A = require('../src/akte.js');
let echt = {}; try { echt = require('../src/fragen/gemeinsam.js'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND' || !/gemeinsam/.test(e.message)) throw e; }
const zwei = (n) => String(n).padStart(2, '0'), datum = (z, von, bis) => zwei(z.zahl(1, 28)) + '.' + zwei(z.zahl(1, 12)) + '.' + z.zahl(von, bis);
// wer 'A' = ich, 'B' = anderer Elternteil (Elterngeld), sonst die Person
const wem = (k) => { const a = k.a, x = k.x || {}; if (x.wer === 'A') return a.personen[0]; if (x.wer !== 'B') return k.p; if (a.eg.anderer === 'haushalt') return a.personen.find((y, i) => i && y.rolle === 'partner'); return (a.eg.aussen = a.eg.aussen || {}); };
const kinder = (a) => a.personen.filter((x, i) => i && x.rolle === 'kind'), ADR = ['str', 'nr', 'plz', 'ort'];
const p = (id, art, text, mehr) => Object.assign({ art, text, lies: (k) => wem(k)[id], setz: (k, v) => { wem(k)[id] = v; } }, mehr), h = (id, text, wahl) => ({ art: 'wahl', text, wahl, lies: (k) => k.a[id], setz: (k, v) => { k.a[id] = v; } });
const ersatz = {
  seiten: { person: { titel: 'Person' }, familie: { titel: 'Familie' }, haushalt: { titel: 'Haushalt' }, kasse: { titel: 'Krankenkasse' }, wohnen: { titel: 'Wohnen' }, heizung: { titel: 'Heizung' } }, hand: {}, gruende: {},
  fragen: {
    vor: p('vor', 'text', 'Vorname?'), nach: p('nach', 'text', 'Nachname?'), geburtsort: p('geburtsort', 'text', 'Geburtsort?'), staat: p('staat', 'text', 'Staat?'), str: p('str', 'text', 'Straße?'), nr: p('nr', 'text', 'Nummer?'), ort: p('ort', 'text', 'Ort?'), tel: p('tel', 'text', 'Telefon?'),
    plz: p('plz', 'text', 'Postleitzahl?', { zufall: (k, z) => (z() < 0.1 ? '1010' : String(z.zahl(10000, 99998))) }), geb: p('geb', 'datum', 'Geburtsdatum?', { zufall: (k, z) => (wem(k).rolle === 'kind' ? datum(z, 1998, 2026) : datum(z, 1970, 2000)) }),
    kind: { art: 'liste', text: 'Kinder?', felder: { vor: { art: 'text', text: 'Vorname?' }, nach: { art: 'text', text: 'Nachname?' }, geb: { art: 'datum', text: 'Geburtsdatum?', zufall: (k, z) => datum(z, 2008, 2025) } }, lies: (k) => kinder(k.a).map((x) => ({ vor: x.vor, nach: x.nach, geb: x.geb })), setz: (k, l) => { l.forEach((e) => k.a.personen.push(Object.assign({ rolle: 'kind', jn: {} }, e))); A.kennungen(k.a); } },
    kasse: p('kasse', 'text', 'Krankenkasse?'), anschrift: { art: 'liste', max: 1, text: 'Anschrift?', felder: {}, zufall: (k, z) => [{ str: 'Weg', nr: '1', plz: String(z.zahl(10000, 99998)), ort: 'Kiel' }], lies: (k) => [Object.fromEntries(ADR.map((x) => [x, wem(k)[x]]))], setz: (k, l) => { ADR.forEach((x) => { wem(k)[x] = l[0][x]; }); } },
    getrenntSeit: p('getrenntSeit', 'datum', 'Seit wann?', { zufall: (k, z) => datum(z, 2010, 2025) }),
    familienstand: p('familienstand', 'wahl', 'Familienstand?', { wahl: A.FAM.map((x) => [x, x]) }), wohnen: h('wohnen', 'Wohnen?', [['miete', 'Miete'], ['eigentum', 'Eigentum'], ['keine', 'Keine']]), warmwasser: h('warmwasser', 'Warmwasser?', [['zentral', 'Zentral'], ['dezentral', 'Dezentral']])
  }
};
const gemeinsam = {}; ['seiten', 'fragen', 'hand', 'gruende'].forEach((x) => { gemeinsam[x] = Object.assign({}, ersatz[x], echt[x]); });
['geb', 'kind', 'plz'].forEach((x) => { gemeinsam.fragen[x] = Object.assign({}, gemeinsam.fragen[x], { zufall: ersatz.fragen[x].zufall, felder: ersatz.fragen[x].felder }); }); // Alter, für das die Anträge möglich sind
// Haushalt mit Lücken: jede Angabe fehlt manchmal. kindGeb: Geburtsdatum des ersten Kindes
function haushalt(z, o) {
  const m = (v) => (z() < 0.6 ? v : undefined), namen = ['Mira', 'Jan', 'Leo', 'Ida', 'Pia', 'Anna-Lena Marie', 'Ömer'], person = (rolle, geb) => ({ rolle, vor: m(z.aus(namen)), nach: m('Müller'), geb: m(geb), staat: m(z.aus(['deutsch', 'türkisch'])), geburtsort: m('Kiel'), familienstand: rolle === 'kind' ? m('ledig') : m(z.aus(A.FAM)), jn: {} });
  const l = [Object.assign(person('ich', datum(z, 1970, 2000)), { str: m('Weg'), nr: m('4a'), plz: m('10115'), ort: m('Berlin'), tel: m('030 1') })]; if (z() < 0.55) l.push(person('partner', datum(z, 1970, 2000)));
  const n = o && o.ohneKind ? z.zahl(0, 3) : z.zahl(1, 4); for (let i = 0; i < n; i++) { const k = person('kind', i ? datum(z, 1998, 2026) : o.kindGeb(z)); if (!i) { k.geb = k.geb || o.kindGeb(z); k.familienstand = undefined; } l.push(k); }
  if (z() < 0.25) l.push(person('andere', datum(z, 1940, 2000))); return A.kennungen({ v: 1, personen: l });
}
// Kürzel, die vonHand() im Quelltext nennen kann; muster: Namen der Hilfsfunktionen
function kuerzel(quelle, ab, bis, muster) { const t = quelle.slice(quelle.indexOf(ab), quelle.indexOf(bis, quelle.indexOf(ab))), aus = []; for (const m of t.matchAll(new RegExp('\\b(?:' + muster + ")\\('([A-Za-z0-9:]+)'", 'g'))) aus.push(m[1]); return [...new Set(aus)]; }
// Alle Texte einer Tabelle: keine Paragrafen, kein „Sie“, keine Gedankenstriche, Unterfragen mit Text, Auswahl mit Beschriftung
function texte(T, k) {
  const aus = [], w = (v) => { try { return typeof v === 'function' ? v(k) : v; } catch (e) { return ''; } }, dazu = (wo, v) => { v = w(v); if (v) aus.push([wo, String(v)]); };
  const frage = (id, q) => { dazu(id, q.text); dazu(id + ' Hilfe', q.hilfe); const l = w(q.wahl); (Array.isArray(l) ? l : []).forEach((y) => { dazu(id + ' Wahl', y[1]); dazu(id + ' Erklärung', y[2]); }); Object.keys(q.felder || {}).forEach((f) => frage(id + '.' + f, q.felder[f])); };
  Object.keys(T.fragen).forEach((id) => frage(id, T.fragen[id])); Object.keys(T.hand).forEach((x) => dazu('hand ' + x, typeof T.hand[x] === 'function' ? T.hand[x]('A', k) : T.hand[x])); Object.keys(T.gruende).forEach((x) => dazu('grund ' + x, T.gruende[x])); Object.keys(T.seiten).forEach((x) => dazu('seite ' + x, T.seiten[x].titel)); dazu('kurz', T.kurz); return aus;
}
const schlecht = (l) => l.filter((x) => /§|\bNr\. |undefined|null|NaN|\[object|\{n\}|\s[–—]\s|\b(Ihr|Ihre|Ihren|Ihrem|Ihnen)\b/.test(x[1]) || (/Hilfe$/.test(x[0]) && x[1].length > 140) || (!/^(hand|grund)|Hilfe$|Erklärung$/.test(x[0]) && x[1].length > 160)).map((x) => x.join(': '));
// Jede Frage steht in der Vergleichsliste mit dem Vordruck, und keine fragt verneint. → Liste der Fehler
const wortlaut = (T, k) => { const L = require('./fragen-wortlaut-familie.json')[T.antrag], ids = Object.keys(T.fragen); return ids.filter((x) => !L[x] || !L[x].zeile || !L[x].meint).map((x) => 'fehlt ' + x).concat(Object.keys(L).filter((x) => !ids.includes(x)).map((x) => 'zu viel ' + x), texte(T, k).filter((x) => /^[a-zA-Z0-9.]+$/.test(x[0]) && x[0] !== 'kurz' && /\b(nicht|kein\w*|nie)\b/.test(x[1].replace('wenn nicht Deutschland', ''))).map((x) => 'verneint ' + x.join(': '))); };
// Blatt für Blatt: Ändert eine gespeicherte Angabe den Antrag, muss sie auch in „Stimmt das noch?“ stehen. eintraege, zeigt: (a) → Text; wurzeln: Pfade, die geprüft werden. → Pfade, die fehlen
function verschwiegen(a, eintraege, zeigt, auslassen) {
  const aus = [], e0 = eintraege(a), z0 = zeigt(a), kopie = (o) => JSON.parse(JSON.stringify(o)); let n = 0;
  const lauf = (o, pfad) => Object.keys(o).forEach((k) => { const p = pfad.concat(k), v = o[k]; if (auslassen.test(p.join('.'))) return; if (v && typeof v === 'object' && !(Array.isArray(v) && typeof v[0] !== 'object')) { lauf(v, p); return; }
    const b = kopie(a); let q = b; pfad.forEach((x) => { q = q[x]; }); delete q[k]; if (eintraege(b) === e0) return; n++; if (zeigt(b) === z0) aus.push(p.join('.')); });
  lauf(a, []); return { aus, n };
}
module.exports = { verschwiegen, wortlaut, A, gemeinsam, haushalt, kuerzel, texte, schlecht, datum, zwei };
