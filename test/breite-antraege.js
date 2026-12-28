// Breite Haushalte für die Anträge (Marke [antrag-breite], test/test-antrag-breite.js): viele zufällige, aber feste Haushalte je Antrag, mit Rand-Werten, offenen Fragen, Umzug, Auszug, neuem Monat und
// Lücken. Festgehalten wird alles, was herauskommt: offene Fragen bei jedem Schritt, Einträge und Kreuze, „selbst eintragen“, Blatt, Brief, Hinweise. Erweitert die lesbaren Referenz-Haushalte (test-antrag-referenz.js) um Menge.
// einheiten(laden) → [{ name, dateien, lauf(nr, zeile) }]; lauf ruft zeile(Text) für jedes Ergebnis. laden(pfad) holt ein Modul aus src/ (tools/mutation-breite.js gibt hier veränderte Fassungen hinein)
'use strict';
const { zufall, antwort } = require('./fragen-lauf.js');
const J = JSON.stringify, kopie = (o) => JSON.parse(J(o)), nur = (f) => { try { return f(); } catch (x) { return 'FEHLER ' + String(x && x.message).slice(0, 80); } };
const LAENDER = ['BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV', 'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH'], ORTE = [['Weg', '4', '10115', 'Berlin'], ['Ring', '12a', '80331', 'München'], ['Marktplatz 3', '', '90402', 'Nürnberg'], ['Neue Gasse', 'ohne', '30159', 'Hannover'], ['', '', '', '']];
const TAGE = ['2026-12-25', '2027-01-01', '2027-02-28', '2027-06-30'], B = 'beantragen';
const DATEI = { arbeitslosengeld: 'alg', asylbewerberleistungen: 'asylblg', bildung: 'but', unterhaltsvorschuss: 'uvg', landespflegegeld: 'lpg', beratungshilfe: 'recht', prozesskostenhilfe: 'recht' };
const PRIVAT = { inhaber: 'Mira Beispiel', iban: 'DE89370400440532013000', personen: { p1: { steuer: '86095742719', rv: '15070649C103', geschlecht: 'w', kgnr: '123FK456789' }, p2: { steuer: '57549285017', geschlecht: 'm', kgnr: '987FK654321' }, p3: { steuer: '65929970489', geschlecht: 'k' }, p4: { steuer: '1', rv: 'falsch', geschlecht: 'd' } } };
const JAHRE = { ich: [1949, 1958, 1960, 1975, 1990, 2001, 2006, 2009], partner: [1950, 1959, 1988, 2002, 2007], kind: [2000, 2001, 2005, 2008, 2009, 2011, 2012, 2014, 2015, 2018, 2020, 2023, 2024, 2025, 2026], andere: [1940, 1970, 2003, 2015] };
const zwei = (n) => String(n).padStart(2, '0'), verschoben = (tag, t) => { const d = new Date(tag + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + t); return zwei(d.getUTCDate()) + '.' + zwei(d.getUTCMonth() + 1) + '.' + d.getUTCFullYear(); };
// Rand-Werte: genau auf der Grenze, einen Tag daneben, null, unlesbar, sehr lang
function rand(q, k, z) {
  if (q.zufall || z() > 0.22) return antwort(q, k, z); const t = k.tag;
  if (q.art === 'datum') return z.aus([verschoben(t, 0), verschoben(t, -1), verschoben(t, 1), verschoben(t, 31), verschoben(t, -365), verschoben(t, -366), verschoben(t, 366), '31.02.2026', '1.2.90', '']);
  if (q.art === 'monat') return z.aus([t.slice(5, 7) + '.' + t.slice(0, 4), '12.2026', '01.2027', '13.2026', '']); if (q.art === 'betrag') return z.aus(['0', '0,00', '0,01', '1.234,56', '99.999,00', '12,5', 'abc', '520', '603']); if (q.art === 'zahl') return z.aus(['0', '1', '2', '10', '32', '33', 'x']);
  if (q.art === 'text') return z.aus(['', ' ', 'Jörg-Łukasz de la Peña y Großmann-Winterfeld zu Hohenlohe', 'ohne', '12', 'Weg 4, 10115 Berlin', 'DE89 3704 0044 0532 0130 00', 'A123456789']); return antwort(q, k, z);
}
function haushalt(A, name, z) {
  const geb = (r) => (z() < 0.06 ? '' : zwei(z.zahl(1, 28)) + '.' + zwei(z.zahl(1, 12)) + '.' + z.aus(JAHRE[r])), p = (rolle, vor, m) => Object.assign({ rolle, jn: {}, vor: z() < 0.03 ? '' : vor, nach: z.aus(['Beispiel', 'Beispiel', 'Kraus', '']), geb: geb(rolle), staat: z.aus(['deutsch', 'deutsch', 'deutsch', 'polnisch', 'syrisch', '']) }, m), o = z.aus(ORTE), ja = () => z() < 0.7;
  const wuensche = () => { const u = {}; if (ja()) u.uvg = { status: z.aus([B, B, 'beziehe', 'nein']), eigen: z.aus(['ja', 'ja', 'nein']) }; if (ja()) u.but = { status: z.aus([B, B, 'nein']) }; if (ja()) u.kiz = { status: z.aus([B, B, 'nein']) }; if (ja()) u.kg = { status: z.aus([B, B, 'beziehe', 'nein']) }; return u; };
  const l = [p('ich', 'Mira', Object.assign({ str: o[0], nr: o[1], plz: o[2], ort: o[3], baf: { will: z.aus(['bafoeg', 'bab', 'nein']) } }, z() < 0.5 ? { familienstand: z.aus(['ledig', 'verheiratet', 'getrennt', 'geschieden', 'verwitwet', 'eingetragen']) } : null))];
  if (z() < 0.55) l.push(p('partner', 'Jan', z() < 0.3 ? { baf: { will: z.aus(['bafoeg', 'bab']) } } : {})); ['Leo', 'Ida', 'Max'].forEach((v, i) => { if (z() < [0.85, 0.45, 0.2][i]) l.push(p('kind', v, Object.assign(wuensche(), z() < 0.1 ? { lebtWoanders: true } : null, z() < 0.3 ? { beziehung: z.aus(['leiblich', 'partnerkind', 'geschwister', 'sonstig']) } : null))); }); if (z() < 0.25) l.push(p('andere', 'Oma'));
  l.forEach((x) => { if (z() < 0.35) x.sb = { antrag: 'ja' }; if (z() < 0.35) x.pg = { antrag: 'ja' }; if (z() < 0.35) x.lpg = { antrag: 'ja' }; if (z() < 0.12) x.jn.behinderung = 'ja'; }); if (!l.some((x) => x.sb)) l[0].sb = { antrag: 'ja' }; if (!l.some((x) => x.pg)) l[0].pg = { antrag: 'ja' }; if (!l.some((x) => x.lpg)) l[0].lpg = { antrag: 'ja' };
  if (z() < 0.07) l[0].jn.keinWohnsitz = 'ja'; const a = { v: 1, autos: [], vermoegen: {}, personen: l }; if (z() < 0.4) a.bgNr = z.aus(['12345BG0001234', '12345//0001234', 'x']); if (name === 'wohngeld' && z() < 0.35) a.wg = { art: 'eigentum' }; if (z() < 0.3) a.wohnen = z.aus(['miete', 'eigentum', 'keine']); return A.kennungen(a);
}
function einheiten(laden) {
  const fs = require('fs'), path = require('path'), A = laden('akte.js'), G = laden('fragen/gemeinsam.js'), V = laden('fragen/verzeichnis.js'), W = laden('fragen/weiterbewilligung.js'), PS = laden('personen-stand.js'), l = [];
  fs.readdirSync(path.join(__dirname, '../src/fragen')).filter((f) => !/^(gemeinsam|verzeichnis|jobcenter)\.js$/.test(f)).sort().forEach((f) => { const T0 = f === 'weiterbewilligung.js' ? W : laden('fragen/' + f); if (!T0.antrag) return; const T = V.tabelle(T0); l.push({ name: T.antrag, dateien: /^(weiterbewilligung|anlagen)$/.test(T.antrag) ? ['src/akte-anlagen.js'] : ['src/' + (DATEI[T.antrag] || (T.antrag === 'kizkurz' ? 'kizkurz' : T.antrag)) + '-antrag.js'], haushalte: 40, lauf: (nr, zeile) => rechnen(A, G, V, T, nr, zeile, PS) }); });
  return l;
}
function rechnen(A, G, V, T, nr, zeile, PS, halt) {
  const N = V.fuer(T), M = T.modul() || {}, z = zufall(nr * 7919 + 101); let tag = z.aus(TAGE); const land = T.antrag === 'landespflegegeld' ? 'BY' : LAENDER[nr % 16], form = T.antrag === 'sozialhilfe' ? ['H', 'SR', ''][nr % 3] : '';
  if (nr === 0) { zeile('Felder ' + J(M.FASSUNGEN || [], (k, v) => (typeof v === 'function' ? 'f' + v.length : v))); Object.keys(M).sort().forEach((k) => { if (typeof M[k] !== 'function' && k !== 'FASSUNGEN') zeile(k + ' ' + J(M[k], (_, v) => (typeof v === 'function' ? 'f' + v.length : v))); }); }
  let a = haushalt(A, T.antrag, z); const privat = () => { const x = z(), pr = kopie(PRIVAT); if (x < 0.15) return null; pr.fuer = x < 0.25 ? ['jemand anders', '01.01.1950'] : A.wer(a.personen[0]); a.personen.forEach((q) => { if (pr.personen[q.id]) pr.personen[q.id].fuer = A.wer(q); }); if (x > 0.9) delete pr.inhaber; return pr; };
  const e = (b, pr) => ({ a: b, privat: pr === undefined ? { personen: {} } : pr, tag, land, form }), auf = (b) => { if (T.lauf) T.lauf(b, tag, land); return b; };
  const offen = (b) => { auf(b); let f = N.fehlende(e(b)); if (T.buendeln) f = T.buendeln(f, b); return f; }, kern = (f) => J(f.map((x) => Object.assign({}, x)));
  const alles = (b0, wo) => {
    const pr = privat(), b = auf(kopie(b0)), k = e(b, pr), R = N.roh || N, sag = (t, f) => { const v = nur(f); zeile(wo + ' ' + t + ' ' + (typeof v === 'string' ? v : J(v))); return v; }; sag('fehlt', () => N.fehlende(k));
    const fo = sag('formulare', () => R.formulare(k)); (Array.isArray(fo) ? fo : []).forEach((f, i) => {
      const ein = f.vordruck || /^(weiter|anlagen)/.test(T.antrag) ? sag('eintraege ' + i, () => R.eintraege(k, f)) : [], keys = [].concat(ein || []).map((x) => x && (x.k || x.feld)).filter(Boolean), fa = (M.FASSUNGEN || []).filter((x) => f.vordruck && (x.art === f.vordruck || f.vordruck.endsWith('-' + x.art)))[0] || (M.FASSUNGEN || [])[0] || {};
      sag('hand ' + i, () => R.vonHand(k, f, null)); const erg = z() < 0.15 ? { leer: true, zuLang: [], ohneFeld: [] } : { zuLang: keys.filter(() => z() < 0.12), ohneFeld: keys.filter(() => z() < 0.08), fassung: fa.id }; sag('hand mit ' + i, () => R.vonHand(k, f, erg)); sag('beiblatt ' + i, () => R.beiblatt(k, f, erg));
    });
    sag('blatt', () => R.blatt(k)); sag('brief', () => R.schreiben(k)); sag('hinweise', () => R.hinweise(k)); sag('online', () => [R.online(k), R.brief ? R.brief(k) : 0]); if (T.fremd) sag('fremd', () => T.fremd(b)); if (M.gueltige) sag('gueltig', () => (/^(weiter|anlagen)/.test(T.antrag) ? 0 : M.gueltige(b, tag)));
  };
  zeile('leer ' + J(nur(() => offen(kopie(a))))); const spaeter = new Set(), mitte = new Set([z.zahl(2, 12), z.zahl(8, 40)]);
  const da0 = [], ausfuellen = (a, viele, still) => { for (let i = 0; i < viele; i++) {
    const f = nur(() => offen(a)); if (typeof f === 'string') { zeile(f); break; } if (!still) zeile(i + ' ' + kern(f)); if (!still && mitte.has(i)) alles(a, 'mitten'); const da = f.filter((x) => !x.weiter && !spaeter.has(x.id + x.person)); if (!da.length) break;
    const x = z() < 0.8 ? da[0] : z.aus(da), q = (T.fragen || {})[x.id] || G.fragen[x.id]; if (!q || z() < 0.025) { spaeter.add(x.id + x.person); continue; }
    const i1 = x.person == null ? null : x.person, k = { a, privat: { personen: {} }, tag, land, form, x, i: i1, p: i1 == null ? null : a.personen[i1], name: 'Leo', namen: (j) => (a.personen[j] || {}).vor || '', eintrag: {} }, v = nur(() => rand(q, k, z)); if (v === undefined || (typeof v === 'string' && v.startsWith('FEHLER')) || i > viele * 0.8) { spaeter.add(x.id + x.person); continue; }
    nur(() => { if (q.keine && q.keine.setz && Array.isArray(v) && !v.length) q.keine.setz(k, true); else q.setz(k, v); }); if (!still) da0.push(x); if (J(da) === J(nur(() => offen(kopie(a)))) && z() < 0.7) spaeter.add(x.id + x.person);
  } }; ausfuellen(a, 260, halt); if (halt) return { a: auf(a), privat: privat(), tag, land, form, N, z };
  alles(a, 'voll'); zeile('Akte ' + J(a)); const voll = kopie(a);
  // Danach ändert sich etwas: Lücke, anderer Wert, Umzug, Auszug, anderer Mensch, neuer Monat
  const blaetter = (o, weg, aus) => { Object.keys(o).forEach((k) => { if (/^(id|v|zaehler|personenStand|anlagenWer|hiess|gefragt|bgFuer)$/.test(k)) return; const v = o[k]; if (v && typeof v === 'object' && !(Array.isArray(v) && typeof v[0] !== 'object')) blaetter(v, weg.concat(k), aus); else aus.push(weg.concat(k)); }); return aus; }, stellen = blaetter(voll, [], []);
  for (let i = 0; i < 14 && stellen.length; i++) {
    const b = kopie(voll), w = z.aus(stellen); let o = b; w.slice(0, -1).forEach((y) => { o = o[y]; }); const v = o[w[w.length - 1]], n = w[w.length - 1];
    if (z() < 0.4) delete o[n]; else o[n] = v === 'ja' ? 'nein' : v === 'nein' ? 'ja' : Array.isArray(v) ? v.slice(1) : typeof v === 'string' && /^\d\d?\.\d\d?\.\d{4}$/.test(v) ? z.aus([verschoben(tag, 0), verschoben(tag, 1), verschoben(tag, -1), '31.02.2020', '01.01.2019']) : typeof v === 'string' && /^[\d.,]+$/.test(v) ? z.aus(['0', '1', '7.777,77']) : typeof v === 'string' ? z.aus(['', 'Anders']) : v; alles(b, 'anders ' + w.join('.'));
  }
  { const b = kopie(voll), q = b.personen[0], o = z.aus(ORTE); Object.assign(q, { str: o[0], nr: o[1], plz: o[2], ort: o[3] }); alles(b, 'Umzug'); } { const b = kopie(voll), j = z.zahl(0, b.personen.length - 1); b.personen[j].vor = 'Olga'; if (z() < 0.5) b.personen[j].geb = '07.07.1977'; alles(b, 'anderer Mensch'); } if (voll.personen.length > 1) { const b = kopie(voll); b.personen.splice(z.zahl(1, b.personen.length - 1), 1); alles(b, 'Auszug'); }
  // Antworten ändern und wieder zurück, über dieselben Fragen wie am Bildschirm: was dazu geparkt, geleert oder neu gefragt wird
  { const b = kopie(voll), k = (x) => { const i1 = x.person == null ? null : x.person; return { a: b, privat: { personen: {} }, tag, land, form, x, i: i1, p: i1 == null ? null : b.personen[i1], name: 'Leo', namen: (j) => (b.personen[j] || {}).vor || '', eintrag: {} }; };
    for (let i = 0; i < 16 && da0.length; i++) { const x = z.aus(da0), q = (T.fragen || {})[x.id] || G.fragen[x.id]; if (!q || !q.lies || /^(kind|stand)$/.test(x.id) || (x.person != null && !b.personen[x.person])) continue; const alt = nur(() => kopie([q.lies(k(x))])[0]); nur(() => q.setz(k(x), rand(q, k(x), z))); nur(() => auf(b)); zeile('geändert ' + x.id + ' ' + J(b)); if (i % 4 === 1) alles(b, 'geändert'); if (z() < 0.5 && alt != null) { nur(() => q.setz(k(x), alt)); nur(() => auf(b)); zeile('zurück ' + x.id + ' ' + J(b)); } } spaeter.clear(); ausfuellen(b, 40, true); alles(b, 'nach Änderungen'); zeile('Akte ' + J(b)); }
  // Anderer Mensch, Frage beantwortet; Partner weg oder neu; danach weiter ausgefüllt
  [true, false].forEach((ja) => { const b = auf(kopie(voll)), j = z.zahl(0, b.personen.length - 1); b.personen[j].vor = 'Olga'; auf(b); nur(() => PS.entscheide(b, b.personen[j].id, !ja)); auf(b); zeile((ja ? 'andere' : 'dieselbe') + ' Person ' + J(b)); alles(b, 'Person geklärt'); if (ja) { spaeter.clear(); ausfuellen(b, 40, true); alles(b, 'neu ausgefüllt'); } });
  { const b = auf(kopie(voll)), i = b.personen.findIndex((q) => q.rolle === 'partner'); if (i > 0) b.personen.splice(i, 1); if (z() < 0.7) b.personen.push({ rolle: 'partner', jn: {}, vor: 'Uwe', nach: 'Neu', geb: '03.03.1985' }); A.kennungen(b); nur(() => A.haushaltGeaendert(b)); auf(b); zeile('Partner neu ' + J(b)); alles(b, 'Partner neu'); }
  { const alt = tag, b = kopie(voll); tag = z.aus(['2027-01-31', '2027-07-01', '2027-12-31']); alles(b, 'später'); tag = alt; } { const b = kopie(voll); b.personen.forEach((q) => { q.familienstand = z.aus(['ledig', 'verheiratet', 'getrennt', 'geschieden', 'verwitwet', 'eingetragen', 'aufgehoben', '']); }); alles(b, 'Familienstand'); }
}
// Ein ausgefüllter Haushalt für test/breite-pdf.js
function gefuellt(laden, datei, nr) { const V = laden('fragen/verzeichnis.js'), T = V.tabelle(laden('fragen/' + datei + '.js')); return Object.assign(rechnen(laden('akte.js'), laden('fragen/gemeinsam.js'), V, T, nr, () => {}, laden('personen-stand.js'), true), { antrag: T.antrag }); }
module.exports = { einheiten, gefuellt, haushalt, rand, zufall, kopie, nur, verschoben, PRIVAT, LAENDER, TAGE, ORTE };
