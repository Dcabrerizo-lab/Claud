// Eintrag = Eingabe, Marke [antrag-herkunft] (28.12.2026): Jeder Name, jede Anschrift, jeder Betrag, jeder Tag und jede Nummer, die jemand eintippt, ist hier einmalig. Taucht der Wert in Vordruck, Blatt oder Brief
// auf, steht damit fest, aus welcher Frage und von welchem Menschen er kommt. Geprüft wird gegen die Eingabe, nicht gegen einen früheren Lauf:
//   1. unverändert: Der Eintrag ist genau der eingetippte Wert (Betrag und Tag in amtlicher Schreibweise) oder daraus sichtbar zusammengesetzt („Weg 4“). Kein Wert ohne Herkunft; Gerechnetes steht in GERECHNET.
//   2. richtige Sorte: „Geburtsdatum“ kommt aus dem Geburtsdatum, „IBAN“ aus der IBAN, „Vorname“ aus einem Vornamen (Regeln unten, aus dem Namen des Feldes).
//   3. richtiger Mensch: Im Blatt steht unter einer Überschrift mit einem Namen nur, was zu diesem Menschen eingetippt wurde.  4. feste Zuordnung je Feld in test/daten/antrag-herkunft.json („Feld ← Frage, wessen“), von Hand durchgesehen.
//   5. Ja/Nein: Wird aus „ja“ ein „nein“, wandert das Kreuz von „ja“ nach „nein“, nie umgekehrt.
// Aufruf: node test/test-antrag-herkunft.js [Antrag,…]   --neu: Zuordnung übernehmen (jede Zeile im git-Diff ansehen)
'use strict';
const fs = require('fs'), path = require('path'), src = (n) => require(path.join(__dirname, '../src', n)), { zufall, antwort } = require('./fragen-lauf.js'), A = src('akte.js'), G = src('fragen/gemeinsam.js'), V = src('fragen/verzeichnis.js'), J = JSON.stringify, kopie = (x) => JSON.parse(J(x)), nur = (f) => { try { return f(); } catch (_) { return undefined; } };
const DATEI = path.join(__dirname, 'daten/antrag-herkunft.json'), NEU = process.argv.includes('--neu'), NUR = (process.argv.slice(2).find((x) => !/^--/.test(x)) || '').split(',').filter(Boolean), TAG = '2027-01-15', N = +(process.env.N || 24);
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; if (rot < 80) console.log('FAIL [antrag-herkunft] ' + t + (info === undefined ? '' : ' -> ' + J(info).slice(0, 500))); } };
const LAND = ['BY', 'BE', 'BB', 'BW', 'HE', 'NI', 'ST', 'RP', 'NW', 'HH'], zwei = (x) => String(x).padStart(2, '0'), B = 'beantragen';
function quelle() { // jeder Wert nur einmal
  let nr = 0; const da = new Map(), merke = (w, id, wem) => { da.set(w, { id, wem }); return w; }, wort = () => { let x = ++nr, s = ''; while (x) { s = 'abcdefghij'[x % 10] + s; x = Math.floor(x / 10); } return 'Zq' + s + 'x'; };
  return { da, text: (id, wem) => merke(wort(), id, wem), plz: (id, wem) => merke(String(10000 + 7 * ++nr + 80000), id, wem), nr: (id, wem) => merke(String(700 + ++nr), id, wem), betrag: (id, wem) => { nr++; const w = 100 + nr + ',' + zwei(nr % 97 + 1); da.set(A.betrag(w) || w, { id, wem }); return w; }, zahl: (id, wem) => merke(String(20 + ++nr), id, wem),
    datum: (id, wem, jahr) => { nr++; const w = zwei(nr % 28 + 1) + '.' + zwei(nr % 12 + 1) + '.' + (jahr - Math.floor(nr / 84)); return merke(w, id, wem); } };
}
const wessen = (a, i, f) => (typeof i === 'string' ? i : i == null ? '' : f != null && i === f ? 'diese Person' : ['ich', 'partner', 'kind', 'andere'].includes((a.personen[i] || {}).rolle) ? { ich: 'ich', partner: 'Partner', kind: 'Kind', andere: 'andere' }[a.personen[i].rolle] : '?');
function haushalt(T, s) {
  const z = zufall(s * 6151 + 3), Q = quelle(), land = T.antrag === 'landespflegegeld' ? 'BY' : LAND[s % LAND.length], form = T.antrag === 'sozialhilfe' ? ['H', 'SR', ''][s % 3] : '', p = (rolle, i, jahr, m) => Object.assign({ rolle, jn: {}, vor: Q.text('vor', i), nach: Q.text('nach', i), geb: Q.datum('geb', i, jahr), staat: 'deutsch' }, m), w = () => ({ uvg: { status: B, eigen: 'ja', geheim: 'nein' }, but: { status: B }, kiz: { status: B }, kg: { status: B } });
  const l = [p('ich', 0, 1992, { str: Q.text('str', 0), nr: Q.nr('nr', 0), plz: Q.plz('plz', 0), ort: Q.text('ort', 0), tel: '0911 ' + Q.nr('tel', 0), sb: { antrag: 'ja' }, pg: { antrag: 'ja' }, lpg: { antrag: 'ja' }, baf: { will: s % 2 ? 'bab' : 'bafoeg' } })]; if (s % 3) l.push(p('partner', 1, 1990)); l.push(p('kind', l.length, 2018, w())); if (s % 2) l.push(p('kind', l.length, 2021, w()));
  const a = A.kennungen({ v: 1, autos: [], vermoegen: {}, personen: l }), jn = [];
  for (let i = 0; i < 300; i++) {
    if (T.lauf) T.lauf(a, TAG, land); let f = V.fuer(T).fehlende({ a, privat: { personen: {} }, tag: TAG, land, form }).filter((x) => !x.weiter); if (T.buendeln) f = T.buendeln(f, a).filter((x) => !x.weiter); if (!f.length) break; const x = f[0], q = (T.fragen || {})[x.id] || G.fragen[x.id]; if (!q) return null;
    const i1 = x.person == null ? null : x.person, k = { a, privat: { personen: {} }, tag: TAG, land, form, x, i: i1, p: i1 == null ? null : a.personen[i1], name: 'Leo', namen: (j) => (a.personen[j] || {}).vor || '', eintrag: {} };
    const wem = i1 != null ? i1 : x.wer === 'B' ? 'anderer Elternteil' : x.elternteil ? 'anderer Elternteil' : x.wer === 'A' ? 0 : null, einer = (r, id, e) => (/plz$/i.test(id) ? Q.plz(id, wem) : r.zufall ? r.zufall(e || k, z) : r.art === 'text' || r.art === 'lang' ? (/plz/i.test(id) ? Q.plz(id, wem) : /(^|[a-z])nr$/i.test(id) ? Q.nr(id, wem) : Q.text(id, wem)) : r.art === 'betrag' ? Q.betrag(id, wem) : r.art === 'datum' ? Q.datum(id, wem, 2026) : r.art === 'zahl' ? Q.zahl(id, wem) : antwort(r, e || k, z)); let v;
    if (q.art === 'liste') { v = []; for (let m = z.zahl(1, Math.min(2, q.max || 2)); m; m--) { const e = {}; Object.keys(q.felder).forEach((g) => { const kk = Object.assign({}, k, { eintrag: e }); if (!q.felder[g].wenn || q.felder[g].wenn(kk)) e[g] = einer(q.felder[g], x.id + '.' + g, kk); }); v.push(e); } } else v = nur(() => einer(q, x.id)); if (v === undefined || i > 260) return null;
    const melde = (y, id) => { if (typeof y === 'number') y = String(y); if (y && typeof y === 'object') Object.keys(y).forEach((g) => { if (/betrag|kosten|preis|wert$/i.test(g) && /^\d+(,\d\d?)?$/.test(y[g])) y[g] = Q.betrag(id + '.' + g, wem); }); if (y && typeof y === 'object') Object.keys(y).forEach((g) => melde(y[g], Array.isArray(y) ? id : id + '.' + g)); else if (typeof y === 'string' && /\d/.test(y)) [y, A.betrag(y), A.datum(y)].filter(Boolean).forEach((w) => { if (!Q.da.has(w)) Q.da.set(w, { id, wem }); }); }; if (q.zufall || q.art === 'liste' || q.art === 'monat') melde(v, x.id);
    if (nur(() => { q.setz(k, v); return 1; }) !== 1) return null; if (q.art === 'jn') jn.push(x);
  }
  const pr = { iban: 'DE89370400440532013000', inhaber: Q.text('inhaber', 0), fuer: A.wer(a.personen[0]), personen: {} }; Q.da.set(pr.iban, { id: 'iban', wem: 0 }); [['86095742719', 'w'], ['57549285017', 'm'], ['65929970489', 'w']].forEach(([st, ge], i) => { if (a.personen[i]) { pr.personen[a.personen[i].id] = { steuer: st, geschlecht: ge, fuer: A.wer(a.personen[i]) }; Q.da.set(st, { id: 'steuer', wem: i }); } });
  return { a, Q, pr, land, form, jn };
}
const glatt = (v) => String(v).replace(/\s+/g, ' ').trim();
// Welche eingetippten Werte stecken in diesem Eintrag? rest: was übrig bleibt
function herkunft(Q, wert) {
  const kurz = (k) => k.replace(/^(\d\d\.\d\d\.)\d\d(\d\d)$/, '$1$2'), ganz = glatt(wert).length > 2 && Q.da.get(glatt(wert)); if (ganz) return { aus: [ganz], rest: '' };
  let r = glatt(wert).replace(/(DE\d\d)([\d ]+)/, (x) => x.replace(/ /g, '')); const aus = []; r.replace(/Zq[a-j]+x/g, (x) => { aus.push(Q.da.get(x) || { id: '?? ' + x }); return ''; }); r = r.replace(/Zq[a-j]+x/g, '');
  [...Q.da.keys()].filter((k) => /\d/.test(k) && k.length > 2).sort((x, y) => y.length - x.length).forEach((k) => { const m = new RegExp('(^|[^\\d,.])' + k.replace(/[.]/g, '\\.') + '(?![\\d]|[,.]\\d)'); if (m.test(r)) { aus.push(Q.da.get(k)); r = r.replace(m, '$1'); } else if (kurz(k) !== k && r === kurz(k)) { aus.push(Q.da.get(k)); r = ''; } }); return { aus, rest: r.trim() };
}
module.exports = { haushalt, herkunft, wessen };
// Regel 2: Der Name des Feldes sagt, was hineingehört (unabhängig von der gespeicherten Zuordnung)
const SORTE = [[/Geburtsdatum|(^|[ _.])geb$|GebDatum$/, /geb$/i], [/IBAN|[ _]iban$/, /^iban$/], [/^Blatt Vorname|(^|[ _])vor$|[a-z]Vorname$/, /vor$/i], [/Postleitzahl$|(^|[ _])plz$|Plz$/, /plz$/i], [/^Blatt Straße$|(^|[ _])str$|Str$/, /str$/i], [/(^|[ _])ort$|[a-z]Ort$/, /ort$/i], [/Telefon$|(^|[ _])tel$/, /tel$|^nr$/i], [/Steuer-Identifikation|(^|[ _])steuer$/, /^steuer$/], [/HausNr$|^Blatt Hausnummer$/, /nr$/i], [/Kaltmiete/, /miete$/i], [/Heizkosten/, /heiz/i]];
// Rechnet der Antrag selbst oder steht hier etwas anderes als ein getippter Wert? Je mit Grund
const AUSNAHME = [
  ['sorte', /^jcmeldung: Blatt Änderung der Miete, Nebenkosten oder Heizkosten/, 'hier steht der Tag der Änderung, kein Betrag'], ['sorte', /^prozesskostenhilfe: PKH a_steuer ← abz_steuer/, 'Steuern auf das Einkommen, nicht die Steuer-ID'],
  ['kreuz', /^prozesskostenhilfe: uh: /, 'Wer Unterhalt bekommt, rückt in der Liste auf: Die Zeile zeigt danach einen anderen Menschen']
];
if (require.main === module) {
  const TAFELN = fs.readdirSync(path.join(__dirname, '../src/fragen')).filter((f) => !/^(gemeinsam|verzeichnis|jobcenter)\.js$/.test(f)).map((f) => V.tabelle(src('fragen/' + f))).filter((T) => T.antrag && (!NUR.length || NUR.includes(T.antrag))), soll = fs.existsSync(DATEI) ? JSON.parse(fs.readFileSync(DATEI, 'utf8')) : {}, ist = {}; let werte = 0, kreuze = 0;
  TAFELN.forEach((T) => {
    const M = V.fuer(T).roh, z = ist[T.antrag] = {}, falsch = {}, sorte = {}, dreh = {}; let gut = 0;
    for (let s = 1; s <= N; s++) {
      const h = haushalt(T, s); if (!h) continue; gut++; const um = (a) => ({ a, privat: h.pr, tag: TAG, land: h.land, form: h.form }), e = um(h.a), namen = h.a.personen.map((p) => p.vor);
      const dazu = (feld, wert, f, gruppe) => { const g = herkunft(h.Q, wert), t = g.aus.map((x) => x.id + (x.wem == null ? '' : ' (' + wessen(h.a, x.wem, f) + ')')).join(' + ') + (/\d/.test(g.rest) ? ' + Zahl' : ''); if (!t) return; werte++; if (g.aus.length) (z[feld] = z[feld] || {})[t] = 1;
        SORTE.forEach(([name, id]) => { if (name.test(feld) && g.aus.length && !g.aus.some((x) => id.test(x.id.split('.').pop()))) sorte[feld + ' ← ' + t] = 1; }); const wem = namen.map((x, i) => (gruppe && gruppe.includes(x) ? i : -1)).filter((i) => i >= 0); if (wem.length === 1) g.aus.forEach((x) => { if (typeof x.wem === 'number' && x.wem !== wem[0] && !/^(str|nr|plz|ort|tel)$/.test(x.id)) falsch[gruppe.replace(/Zq[a-j]+x/g, '{Name}') + ' | ' + feld + ' ← ' + t] = 1; }); };
      const alle = (a) => [].concat(...(nur(() => M.formulare(um(a))) || []).map((f, i) => (nur(() => M.eintraege(um(a), f)) || []).map((x) => ({ feld: (f.vordruck || 'Blatt') + ' ' + (x.k || x.feld), nr: i, wert: x.wert, kreuz: x.wert == null, ja: x.ja, person: f.person }))));
      const voll = alle(h.a); voll.forEach((x) => { if (x.wert != null) dazu(x.feld, x.wert, x.person); }); (nur(() => M.blatt(e)) || []).forEach((x) => { if (x.wert) dazu('Blatt ' + x.name.replace(/Zq[a-j]+x/g, '{Name}').replace(/^[\d./]{7,10} bis ([\d./]{7,10}|heute)$/, '{Zeitraum}'), x.wert, null, x.gruppe); });
      // Regel 5: Ja/Nein umgedreht → das Kreuz wechselt von „ja“ zu „nein“ (oder umgekehrt), nicht gegenläufig
      h.jn.forEach((x) => { const a = kopie(h.a), q = (T.fragen || {})[x.id] || G.fragen[x.id], i = x.person == null ? null : x.person, k = { a, privat: { personen: {} }, tag: TAG, land: h.land, form: h.form, x, i, p: i == null ? null : a.personen[i], name: '', namen: () => '' }, v = nur(() => q.lies(k)); if (v !== 'ja' && v !== 'nein') return; if (nur(() => { q.setz(k, v === 'ja' ? 'nein' : 'ja'); return 1; }) !== 1) return; if (T.lauf) nur(() => T.lauf(a, TAG, h.land));
        const jetzt = alle(a), name = (l) => new Set(l.filter((y) => y.kreuz).map((y) => y.nr + ' ' + y.feld + (y.ja === true ? '_ja' : y.ja === false ? '_nein' : ''))), vor = name(voll), nach = name(jetzt); [...vor].forEach((y) => { const m = /^(.*[ _.])?(\w*?)_?(ja|nein|Ja|Nein)$/.exec(y); if (!m) return; const o = y.replace(/(ja|nein|Ja|Nein)$/, (w) => ({ ja: 'nein', nein: 'ja', Ja: 'Nein', Nein: 'Ja' })[w]); if (nach.has(y) || !nach.has(o)) return; kreuze++; if (/ja$/i.test(y) !== (v === 'ja')) dreh[x.id + ': ' + v + ' → ' + (v === 'ja' ? 'nein' : 'ja') + ', aber Kreuz ' + y.replace(/^\d+ /, '') + ' → ' + o.replace(/^\d+ /, '')] = 1; }); });
    }
    const frei = (l, was) => l.filter((t) => !AUSNAHME.some((y) => y[0] === was && y[1].test(T.antrag + ': ' + t)));
    ck(T.antrag + ': Haushalte fertig ausgefüllt', gut >= N / 3, gut); ck(T.antrag + ': richtige Sorte im Feld', !frei(Object.keys(sorte), 'sorte').length, frei(Object.keys(sorte), 'sorte')); ck(T.antrag + ': unter dem Namen eines Menschen nur seine Angaben', !frei(Object.keys(falsch), 'mensch').length, frei(Object.keys(falsch), 'mensch')); ck(T.antrag + ': „ja“ bleibt „ja“', !frei(Object.keys(dreh), 'kreuz').length, frei(Object.keys(dreh), 'kreuz'));
    Object.keys(z).forEach((f) => { z[f] = Object.keys(z[f]).sort().join(' | '); }); if (NEU) { soll[T.antrag] = z; return; } const a = soll[T.antrag] || {}, anders = [...new Set(Object.keys(a).concat(Object.keys(z)))].filter((f) => a[f] !== z[f]); ck(T.antrag + ': jedes Feld kommt aus derselben Frage und vom selben Menschen wie durchgesehen', !anders.length, anders.slice(0, 5).map((f) => f + ': bisher ' + (a[f] || '–') + ', jetzt ' + (z[f] || '–')));
  });
  if (process.env.ZEIGE) TAFELN.forEach((T) => Object.keys(ist[T.antrag]).sort().forEach((f) => console.log(T.antrag + ' | ' + f + ' ← ' + ist[T.antrag][f])));
  if (NEU) { fs.writeFileSync(DATEI, '{\n' + Object.keys(soll).sort().map((t) => J(t) + ': {\n' + Object.keys(soll[t]).sort().map((f) => ' ' + J(f) + ': ' + J(soll[t][f])).join(',\n') + '\n}').join(',\n') + '\n}\n'); console.log('Zuordnung geschrieben: jede geänderte Zeile im git-Diff ansehen'); }
  if (!NUR.length) ck('Test prüft etwas', werte > 5000 && kreuze > 300, [werte, kreuze]);
  console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (antrag-herkunft)' : 'Eintrag = Eingabe: alle ' + n + ' Prüfungen bestanden (' + werte + ' Werte zurückverfolgt, ' + kreuze + ' Kreuze umgedreht)'); process.exit(rot ? 1 : 0);
}
