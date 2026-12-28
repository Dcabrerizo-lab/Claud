#!/usr/bin/env node
// Erzeugt src/formular-abhaengig.js: Welches Feld eines Formulars hängt von welcher Frage ab? Nachgeschlagen von src/formulare-paket.js, Erklärung dort und in docs/PRUEFUNGEN.md.
// Verfahren: viele erfundene Haushalte, Fragen in zufälliger Reihenfolge beantworten. In jedem Zwischenstand einzelne offene Fragen mit mehreren Antworten ausprobieren und nur diese eine Antwort vergleichen:
//   Feld war gefüllt und ist danach anders oder weg → abhängig. Feld war gefüllt und bleibt gleich → ein Beleg für „unabhängig“. Ab MIN Belegen und ohne Gegenbeispiel gilt es als unabhängig, sonst nie.
//   Zweites Kriterium (tools/formular-leser.js): Der Rechenteil darf die Antwort für dieses Feld auch nie gelesen haben, in keinem von mindestens MINLESEN überwachten Ständen. Unabhängig nur, wenn beide es sagen
//   Dazu: welche Frage durch welche Antwort neu aufkommt (folge), welches Formular dazukommt (neu).
//
//   node tools/formular-abhaengig.js --antrag wohngeld --sek 300 --start 1 --aus roh.json    Belege sammeln (Workflow formular-abhaengig.yml, je Antrag mehrere Teile)
//   node tools/formular-abhaengig.js --zusammen Ordner                                        alle roh*.json → src/formular-abhaengig.js
//   node tools/formular-abhaengig.js --stand                                                  Prüfwert der Rechenteile und Fragen
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), R = path.join(__dirname, '..'), src = (n) => require(path.join(R, 'src', n));
const LESER = require('./formular-leser.js');
// VERSION: Aufbau der Belege. Erhöhen, wenn sich die Kennungen (src/formulare-paket.js knoten, sicht, tafelFeld) oder dieses Werkzeug so ändern, dass alte Belege nicht mehr passen
const MIN = 25, MINLESEN = 4, MINSTAMM = 80, VERSION = 4, ZIEL = path.join(R, 'src', 'formular-abhaengig.js');
const ANTRAEGE = ['hauptantrag', 'kindergeld', 'kinderzuschlag', 'kiz-kurz', 'wohngeld', 'wbs', 'elterngeld', 'bafoeg', 'unterhaltsvorschuss', 'bildung', 'sozialhilfe', 'ausweis', 'landespflegegeld', 'jcmeldung', 'weiterbewilligung', 'anlagen', 'arbeitslosengeld', 'asylbewerberleistungen', 'pflegegrad', 'rundfunk', 'beratungshilfe', 'prozesskostenhilfe'];
const LAENDER = ['BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV', 'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH'], EIGEN = { wohngeld: ['BY', 'ST', 'NI', 'BW'], wbs: ['BY', 'BE', 'BB', 'BW', 'RP'], ausweis: ['BY', 'BE', 'BB', 'HE', 'NI'], landespflegegeld: ['BY'] };
// Alles, was Einträge oder Fragen bestimmt. Kommentare und Leerraum zählen nicht mit
const TEILE = () => ['akte.js', 'akte-anlagen.js', 'antrag-bogen.js', 'gehoert.js', 'gleich.js', 'personen-stand.js', 'hauptantrag-fragen.js', 'wohngeld-eigentum.js', 'wohngeld-eigentum-fragen.js', 'kindergeld-weitere.js', 'kindergeld-weitere-fragen.js', 'kiz-weitere.js', 'kiz-weitere-fragen.js', 'recht-fragen.js', 'frage-bau.js'].concat(fs.readdirSync(path.join(R, 'src')).filter((f) => /-antrag\.js$/.test(f)), fs.readdirSync(path.join(R, 'src', 'fragen')).map((f) => 'fragen/' + f)).sort();
function stand() { const h = crypto.createHash('sha256'); TEILE().forEach((f) => h.update(f + '\0' + fs.readFileSync(path.join(R, 'src', f), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\s+/g, ' '))); return h.digest('hex').slice(0, 16); }

function laden() {
  global.Akte = src('akte.js'); global.Gleich = src('gleich.js'); global.FragenVerzeichnis = src('fragen/verzeichnis.js'); global.FragenGemeinsam = src('fragen/gemeinsam.js');
  return { V: global.FragenVerzeichnis, FP: src('formulare-paket.js'), H: require('./ausfuell-haushalte.js'), F: require(path.join(R, 'test', 'fragen-lauf.js')) };
}
const kopie = (o) => JSON.parse(JSON.stringify(o)), zwei = (n) => String(n).padStart(2, '0');
// ---------- Haushalte: von fast leer bis voll, jede Altersstufe, 1 bis 8 Personen ----------
const VOR = ['Mira', 'Emre', 'Leo', 'Ida', 'Can', 'Pia', 'Tom', 'Olga', 'Kurt'], NACH = ['Ahrens', 'Yılmaz', 'Brandt'];
function haushalt(z, J) {
  const tag = (von, bis) => zwei(z.zahl(1, 28)) + '.' + zwei(z.zahl(1, 12)) + '.' + (J - z.zahl(von, bis)), alter = () => z.aus([[15, 17], [18, 24], [25, 29], [30, 44], [45, 59], [60, 66], [67, 92]]), kind = () => z.aus([[0, 0], [1, 2], [3, 5], [6, 11], [12, 14], [15, 17], [18, 20], [21, 24], [25, 30]]); let n = 0;
  const m = (rolle, g, mehr) => Object.assign({ rolle, vor: VOR[n], nach: z() < 0.6 ? NACH[0] : z.aus(NACH), geb: tag(...g), geburtsort: z.aus(['Ulm', 'Izmir', 'Kiew']), geburtsland: z.aus(['Deutschland', 'Deutschland', 'Türkei', 'Ukraine']), staat: z.aus(['deutsch', 'deutsch', 'deutsch', 'polnisch', 'türkisch', 'ukrainisch', 'schweizerisch']), jn: {} }, mehr, n++ ? null : null);
  const fam = ['ledig', 'verheiratet', 'eingetragen', 'getrennt', 'geschieden', 'verwitwet'], l = [m('ich', alter(), { familienstand: z.aus(fam), kasse: 'Musterkasse', str: 'Birkenallee', nr: '27b', plz: '31134', ort: 'Hildesheim', tel: '05121 4711' })];
  if (z() < 0.5) { l[0].familienstand = z.aus(['verheiratet', 'verheiratet', 'eingetragen', 'ledig', 'geschieden']); l.push(m('partner', alter(), { familienstand: /verh|einge/.test(l[0].familienstand) ? l[0].familienstand : z.aus(fam), kasse: 'AOK' })); }
  for (let k = z.aus([0, 1, 1, 1, 2, 2, 3, 4, 6]); k > 0 && n < VOR.length; k--) l.push(m('kind', kind(), { beziehung: z.aus(['leiblich', 'leiblich', 'leiblich', 'partnerkind', 'adoptiv', 'pflege', 'enkel', 'sonstig']), familienstand: z.aus(['ledig', 'ledig', 'ledig', 'verheiratet']) }));
  for (let k = z.aus([0, 0, 0, 1, 2]); k > 0 && n < VOR.length; k--) l.push(m('andere', z.aus([alter(), kind()]), { familienstand: z.aus(fam), beziehung: z.aus(['eltern', 'geschwister', 'sonstig', undefined]) }));
  const luecke = z.aus([0, 0.15, 0.5, 0.95]); l.forEach((p, i) => { Object.keys(p).forEach((f) => { if (!/^(rolle|jn)$/.test(f) && !(!i && /^(str|nr|plz|ort)$/.test(f)) && z() < luecke) delete p[f]; }); }); if (z() < luecke / 3) ['str', 'nr', 'plz', 'ort'].forEach((f) => { delete l[0][f]; });
  // Jeder dritte Haushalt wie direkt aus dem Check: von der Person nur Name, Geburtsdatum und Anschrift, von den anderen höchstens das Alter
  const check = z() < 0.35; if (check) l.forEach((p, i) => { Object.keys(p).forEach((f) => { if (!(i ? /^(rolle|jn|geb)$/ : /^(rolle|jn|vor|nach|geb|str|nr|plz|ort)$/).test(f)) delete p[f]; }); if (i && z() < 0.5) delete p.geb; });
  const a = { v: 1, personen: l }; if (check ? z() < 0.8 : z() < 0.5) Object.assign(a, { wohnen: z.aus(['miete', 'miete', 'eigentum']), pauschal: z.aus(['ja', 'nein']), grundmiete: '512,40', nebenkosten: '98', heizkosten: '77', flaeche: '64', heizart: z.aus(['gas', 'fern', 'wp', 'oel']) }); if (z() < 0.3) Object.keys(a).forEach((f) => { if (!/^(v|personen)$/.test(f) && z() < 0.5) delete a[f]; }); return a;
}
function start(L, name, s) {
  const z = L.F.zufall(s * 15485863 + 11), a = global.Akte.kennungen(haushalt(z, +L.H.TAG.slice(0, 4))), e = { a, privat: z() < 0.7 ? L.H.privat(a) : { personen: {} }, tag: L.H.TAG, land: z() < 0.7 && EIGEN[name] ? z.aus(EIGEN[name]) : z.aus(LAENDER), form: '' };
  if (name === 'sozialhilfe') { e.form = z.aus(['H', 'SR', '']); e.land = e.form === 'H' ? 'NI' : e.form === 'SR' ? 'BY' : e.land; } if (name === 'bafoeg') a.personen[0].baf = { will: z.aus(['bafoeg', 'bafoeg', 'bafoeg', 'bab', 'abg']) }; if (name === 'jcmeldung') a.vaem = { stand: L.H.TAG, jc: z.aus(['koeln', 'stuttgart', 'anderes']) };
  return { z, e };
}
function antrag(L, name) { const T0 = name === 'hauptantrag' ? src('hauptantrag-fragen.js') : src('fragen/' + name + '.js'), hilfs = ['kindergeld', 'unterhaltsvorschuss'].map((x) => L.V.tabelle(src('fragen/' + x + '.js'))); return { T: L.V.tabelle(T0), N: L.V.fuer(T0), tabellen: hilfs, blatt: true }; }
// Was in einer Liste schon steht, bleibt stehen
function ergaenzt(q, k, v) { if (q.art !== 'liste' || !Array.isArray(v)) return v; let da = []; try { da = q.lies(k) || []; } catch (_) { da = []; } return da.length ? da.map((o, i) => { const n = Object.assign({}, v[i] || {}); Object.keys(o).forEach((f) => { if (String(o[f] == null ? '' : o[f]).trim()) n[f] = o[f]; }); return n; }).concat(v.slice(da.length)) : v; }
function wuerfle(L, q, k, z, x) {
  if (x.id === 'geb') return zwei(z.zahl(1, 28)) + '.' + zwei(z.zahl(1, 12)) + '.' + (+k.tag.slice(0, 4) - ((k.p || {}).rolle === 'kind' ? z.zahl(0, 28) : z.zahl(14, 92))); if (/plz$/i.test(x.id)) return z.aus(['31134', '91054', '10115']);
  if (/^(status|will|antrag|wer|stellen)$/.test(x.id) && z() < 0.6) { const w = q.art === 'jn' ? ['ja'] : ((typeof q.wahl === 'function' ? q.wahl(k) : q.wahl) || []).map((y) => y[0]).filter((y) => /^(beantragen|ja|bafoeg|bab|abg)$/.test(y)); if (w.length) return z.aus(w); }
  if (q.art === 'liste' && (q.keine || q.leer) && z() < 0.2) return L.FP.KEINE; if (q.art === 'liste' && z() < 0.3) { let l = []; for (let i = 0; i < 6 && l.length < Math.min(q.max || 3, 8); i++) l = l.concat(L.F.antwort(q, k, z)); return ergaenzt(q, k, l.slice(0, q.max || 3)); }
  if (q.wahl && z() < 0.1) { const u = typeof q.weiss === 'function' ? q.weiss(k) : q.weiss; if (u) return 'weiss'; } if (/^(betrag|zahl)$/.test(q.art) && z() < 0.2) return '0'; return ergaenzt(q, k, L.F.antwort(q, k, z));
}
// Eine Antwort auf einer Kopie. → neuer Stand oder null (keine mögliche Antwort)
function probe(L, r, e, x, z) {
  const q = L.FP.frage(r.T, x, r.tabellen); if (!q || !q.setz) return null; const f = Object.assign({}, e, { a: kopie(e.a), privat: kopie(e.privat) });
  try { const v = wuerfle(L, q, L.FP.kontext(f, x), z, x); if (v === undefined) return null; L.FP.antworten(r, f, x, v); const l = L.FP.offen(r, f); if (L.FP.passtNicht(f) || l.some((y) => L.FP.NICHT.test(y.grund || ''))) return null; return { e: f, offen: l, ende: l.some((y) => y.id === 'keinKind') }; } catch (_) { return null; }
}
// Wie viele Belege fehlen je Frage noch? Paare, bei denen sich nie etwas geändert hat, die aber zu selten geprüft sind
function mangel(o) { const n = {}; Object.entries(o.feld).forEach(([typ, F]) => Object.entries(F).forEach(([k, c]) => Object.entries(c).forEach(([q, d]) => { if (!d[1] && (d[0] < MINSTAMM || (((o.lesen[typ] || {})[k] || {})[q] || [0])[0] < MINLESEN)) { const id = q.split('|')[0].replace('@', ''); n[id] = (n[id] || 0) + (d[0] < MIN ? 3 : 1); } }))); return n; }
function sammeln(name, sek, von, vorhanden) {
  const L = laden(), r = antrag(L, name), FP = L.FP, bis = Date.now() + sek * 1000, o = { antrag: r.T.antrag, version: VERSION, stand: stand(), haushalte: 0, schritte: 0, feld: {}, lesen: {}, folge: {}, neu: {}, fragen: {}, staende: {}, da: {}, stamm: {} };
  // Formulare, die es immer gibt, brauchen keine Frage dazu
  const zaehlen = (e, E) => { const w = e.land + '/' + e.form; o.staende[w] = (o.staende[w] || 0) + 1; new Set(Object.keys(E).map((key) => FP.formTyp(key, E[key]))).forEach((t) => { const d = o.da[t] = o.da[t] || {}; d[w] = (d[w] || 0) + 1; });
    // Steht in dem Feld immer wörtlich eine Stammangabe der antragstellenden Person oder der Person des Formulars?
    if (z4++ % 3 === 0) Object.keys(E).forEach((key) => { const F = E[key], w4 = FP.stammwerte(e.a, F.x), t = o.stamm[FP.formTyp(key, F)] = o.stamm[FP.formTyp(key, F)] || {}; Object.keys(F.feld).forEach((k) => { const c = t[FP.tafelFeld(e.a, key, k)] = t[FP.tafelFeld(e.a, key, k)] || { n: 0 }; c.n++; Object.keys(w4).forEach((r4) => { if (w4[r4] === F.feld[k]) c[r4] = (c[r4] || 0) + 1; }); }); }); };
  let z4 = 0; const welt = (e) => e.form || ((EIGEN[name] || []).includes(e.land) ? e.land : '*');
  // Nachlauf: Fragen mit den meisten fehlenden Belegen zuerst
  const not = vorhanden ? mangel(vorhanden) : {}, brauch = (y) => FP.knoten(y).reduce((s, n) => Math.max(s, not[n.id] || 0), 0) - (o.fragen[FP.knoten(y)[0].id] || 0);
  const schritt = (e, E, x, da, m) => { // Stand vorher, Einträge vorher, Frage, offene Knoten vorher, danach
    const kn = FP.knoten(x); o.schritte++; kn.forEach((n) => { o.fragen[n.id] = (o.fragen[n.id] || 0) + 1; });
    let N; try { N = m.ende ? {} : FP.eintraege(r, m.e); } catch (f) { if (/doppelt/.test(f.message)) throw f; return null; } if (m.ende) return null; // kein Antrag mehr möglich: Dann füllt SoLo nichts
    Object.keys(E).forEach((key) => {
      const F = E[key], typ = FP.formTyp(key, F), t = o.feld[typ] = o.feld[typ] || {}, s = [...new Set(kn.map((n) => FP.sicht(e.a, F.x, n)))], weg = !N[key], zaehle = (k, anders) => { const c = t[k] = t[k] || {}; s.forEach((q) => { const d = c[q] = c[q] || [0, 0]; d[0]++; if (anders) d[1]++; }); };
      if (key !== 'blatt/0') zaehle('#', weg || N[key].x.nurFuer !== F.x.nurFuer); if (weg) return; const nk = {}; Object.keys(F.feld).forEach((k) => { const g = FP.tafelFeld(e.a, key, k); nk[g] = nk[g] || N[key].feld[k] !== F.feld[k]; }); Object.keys(nk).forEach((g) => zaehle(g, nk[g]));
    });
    Object.keys(N).forEach((key) => { if (E[key] || key === 'blatt/0') return; const v = N[key].x.vordruck.split('-')[0], w = o.neu[v] = o.neu[v] || {}; kn.forEach((n) => { w[n.id] = 1; }); });
    m.offen.forEach((y) => FP.knoten(y).forEach((n) => { if (da[JSON.stringify(n)]) return; const wie = (FP.beantwortet(r, e, n) ? 2 : 1), ziel = n.id + '|' + FP.rolle(m.e.a, n.i) + '|' + n.bei; kn.forEach((q) => { const w0 = o.folge[welt(e)] = o.folge[welt(e)] || {}, kq = FP.merkmal(e.a, q) + '|' + FP.rolle(e.a, q.i), w = w0[kq] = w0[kq] || {}; w[ziel] = (w[ziel] || 0) | wie | (n.i != null && n.i !== q.i ? 4 : 0); }); }));
    return N;
  };
  // Überwachter Lauf im selben Stand: welche Pfade hat jeder Eintrag gelesen?
  const lesen = (e, E) => {
    const aus = {}, merke = (key, k, p) => { const t = aus[key] = aus[key] || {}; t[k] = t[k] ? new Map([...t[k], ...p]) : p; }; let f0 = [];
    const lauf = LESER.ueberwacht(e, (f, marke) => { marke('formulare'); f0 = r.N.formulare(f).filter((x) => x.vordruck); f0.forEach((x) => { marke(FP.formKey(x)); r.N.eintraege(f, x); }); marke('blatt/0'); r.N.blatt(f); }), teile = {};
    LESER.auswerten(lauf).forEach((y) => { if (y.marke === 'formulare') { (teile[y.was.vordruck] = teile[y.was.vordruck] || new Map()); y.pfade.forEach((f, p) => teile[y.was.vordruck].set(p, f)); return; } if (!E[y.marke] || typeof y.was.vordruck === 'string') return; if (y.marke === 'blatt/0') { const v = String(y.was.gruppe || '').replace(/\s+/g, ' ').trim() + '|' + String(y.was.name || '').replace(/\s+/g, ' ').trim(); Object.keys(E['blatt/0'].feld).forEach((k) => { if (k.slice(0, k.lastIndexOf('|')) === v) merke('blatt/0', k, y.pfade); }); } else merke(y.marke, FP.feldVon(y.was), y.pfade); });
    // Welches Formular gibt es? Ohne eigene Stelle im Quelltext zählt alles, was dafür gelesen wurde
    const alles = new Map(lauf.liest.filter((l) => l.marke === 'formulare').map((l) => [l.pfad, l.kette.slice(-3).map((f) => f.fn || '·').join('>')])); Object.keys(E).forEach((key) => { if (key !== 'blatt/0') merke(key, '#', teile[E[key].x.vordruck] || alles); }); return aus;
  };
  const gelesen = (e, E, G, x, m) => { const W = LESER.geaendert({ a: e.a, privat: e.privat }, { a: m.e.a, privat: m.e.privat }).map((p) => p.replace(/^a\./, '')), kn = FP.knoten(x); Object.keys(G).forEach((key) => { const F = E[key], t = o.lesen[FP.formTyp(key, F)] = o.lesen[FP.formTyp(key, F)] || {}, s = [...new Set(kn.map((n) => FP.sicht(e.a, F.x, n)))]; Object.keys(G[key]).forEach((k) => { if (k !== '#' && F.feld[k] === undefined) return; const g = FP.tafelFeld(e.a, key, k), c = t[g] = t[g] || {}, ja = W.find((p) => G[key][k].has(p)); s.forEach((q) => { const d = c[q] = c[q] || [0, 0]; d[0]++; if (ja) { d[1]++; if (!d[2]) d[2] = ja + '@' + G[key][k].get(ja); } }); }); }); };
  let naechstes = 0;
  for (let s = von; Date.now() < bis; s += 1) {
    const st = start(L, name, s), z = st.z; let e = st.e, l, E; try { l = FP.offen(r, e); if (l.some((y) => FP.NICHT.test(y.grund || '') || y.id === 'keinKind')) continue; E = FP.eintraege(r, e); } catch (f) { if (/doppelt/.test(f.message)) throw f; continue; } o.haushalte++;
    const mal = {}, oft = (y) => (mal[JSON.stringify(FP.knoten(y)[0])] || 0) > 3; // bleibt trotz Antwort offen: nicht im Kreis drehen
    const monat = z() < 0.25 ? z.zahl(5, 60) : -1;
    for (let i = 0; i < 260 && l.length && Date.now() < bis; i++) {
      if (i === monat) { const f = Object.assign({}, e, { tag: '2027-01-08' }); try { const l2 = FP.offen(r, f); if (!l2.some((y) => FP.NICHT.test(y.grund || '') || y.id === 'keinKind')) { e = f; l = l2; E = FP.eintraege(r, e); if (!l.length) break; } } catch (_) { /* bleibt im alten Monat */ } }
      zaehlen(e, E); const da = {}; l.forEach((y) => FP.knoten(y).forEach((n) => { da[JSON.stringify(n)] = 1; })); let weiter = null, G = null; if (--naechstes < 0) { naechstes = 9; G = lesen(e, E); const l3 = l.slice(); for (let j = 0; j < 14 && l3.length; j++) { const x = l3.splice(Math.floor(z() * l3.length), 1)[0], m = probe(L, r, e, x, z); if (m) gelesen(e, E, G, x, m); } }
      const l4 = l.filter((y) => !oft(y)); if (!l4.length) break;
      for (let p = 0; p < 2; p++) { const x = z() < 0.5 ? z.aus(l4) : l4.reduce((b, y) => (brauch(y) > brauch(b) ? y : b)), art = (FP.frage(r.T, x, r.tabellen) || {}).art, n = /^(text|stand|datum|monat)$/.test(art) ? 1 : 2; for (let v = 0; v < n; v++) { const m = probe(L, r, e, x, z); if (!m) continue; if (G) gelesen(e, E, G, x, m); const N = schritt(e, E, x, da, m); if (N && (!weiter || z() < 0.4)) weiter = { e: m.e, l: m.offen, E: N, x }; } }
      if (!weiter) { const x = z.aus(l4), w = JSON.stringify(FP.knoten(x)[0]); mal[w] = (mal[w] || 0) + 2; continue; } { const w = JSON.stringify(FP.knoten(weiter.x)[0]); mal[w] = (mal[w] || 0) + 1; } e = weiter.e; l = weiter.l; E = weiter.E;
    }
  }
  return o;
}
// ---------- Ausnahmen vom zweiten Kriterium ----------
// Gelesen, aber ohne Wirkung auf genau diese Angaben. Nur Bekanntes wie Name und Geburtsdatum, jede Ausnahme einzeln begründet und geprüft (test/test-formulare-paket.js, „Ausnahme …“). Das erste Kriterium (nie geändert) gilt trotzdem
const AUSNAHMEN = [
  { antrag: '*', typ: /./, feld: /./, frage: /@\|/, grund: 'Fragen nach „ohne feste Wohnung“, während die eigene Anschrift schon dasteht. Gelesen wird die Antwort nur, um in diesem Fall die Anschrift wegzulassen. „Ohne Wohnung“ wäre hier keine Ergänzung, sondern eine Änderung der eigenen Angabe (FormularePaket.passtNicht); jede andere Antwort lässt die Einträge gleich (erstes Kriterium)' },
  { antrag: 'wohngeld', typ: /^WG:/, feld: /^#$/, frage: /^(?!wohnArt)/, grund: 'Lastenzuschuss statt Mietzuschuss gibt es nur, wenn wg.art „eigentum“ ist (WohngeldAntrag.wohnArt). Das setzt allein die Frage wohnArt; schonDa, ichBin und die Fragen zur Wohnung werden dafür mit gelesen, führen aber höchstens zu „Miete“ oder „noch offen“, beides Mietzuschuss' },
  { antrag: 'wohngeld', typ: /^WGL:/, feld: /^#$/, frage: /^(?!wohnArt)/, grund: 'Wie oben: Ist wg.art „eigentum“, kann eine andere Antwort nur einen Widerspruch auslösen. Dann ist der Antrag gesperrt' }
];
function ausnahme(antrag, typ, k, q) { return AUSNAHMEN.some((x) => (x.antrag === '*' || x.antrag === antrag) && x.typ.test(typ) && x.feld.test(k) && x.frage.test(q)); }
// ---------- Zusammenfassen ----------
// Belege addieren: mehrere Läufe desselben Stands → ein Datensatz je Antrag
function mischen(roh) {
  const alle = {}; roh.forEach((o) => {
    const t = alle[o.antrag] = alle[o.antrag] || { antrag: o.antrag, version: o.version, stand: o.stand, haushalte: 0, schritte: 0, feld: {}, lesen: {}, folge: {}, neu: {}, fragen: {}, staende: {}, da: {}, stamm: {} }; if (t.stand !== o.stand) throw new Error('Teile von verschiedenen Ständen: ' + o.antrag); t.haushalte += o.haushalte; t.schritte += o.schritte;
    ['feld', 'lesen'].forEach((w) => Object.entries(o[w]).forEach(([typ, f]) => { const a = t[w][typ] = t[w][typ] || {}; Object.entries(f).forEach(([k, c]) => { const b = a[k] = a[k] || {}; Object.entries(c).forEach(([q, d]) => { const g = b[q] = b[q] || [0, 0]; g[0] += d[0]; g[1] += d[1]; if (d[2] && !g[2]) g[2] = d[2]; }); }); }));
    const plus = (a, b) => Object.entries(b).forEach(([k, v]) => { a[k] = (a[k] || 0) + v; }); plus(t.staende, o.staende); Object.entries(o.da).forEach(([k, d]) => plus(t.da[k] = t.da[k] || {}, d)); Object.entries(o.stamm).forEach(([k, d]) => { const a = t.stamm[k] = t.stamm[k] || {}; Object.entries(d).forEach(([f, c]) => plus(a[f] = a[f] || {}, c)); });
    Object.entries(o.folge).forEach(([welt, W]) => Object.entries(W).forEach(([q, f]) => { const b = t.folge[welt] = t.folge[welt] || {}, a = b[q] = b[q] || {}; Object.entries(f).forEach(([z, w]) => { a[z] = (a[z] || 0) | w; }); })); Object.entries(o.neu).forEach(([v, w]) => { t.neu[v] = Object.assign(t.neu[v] || {}, w); });
  });
  return alle;
}
function zusammen(roh) {
  const alle = mischen(roh);
  const aus = {}; Object.keys(alle).sort().forEach((name) => {
    const t = alle[name], fragen = {}, muster = [], nr = {}, formulare = {}, stamm = {}; Object.values(t.feld).forEach((f) => Object.values(f).forEach((c) => Object.keys(c).forEach((q) => { fragen[q] = 0; }))); Object.keys(fragen).sort().forEach((q, i) => { fragen[q] = i; }); const breite = Math.ceil(Object.keys(fragen).length / 6);
    // Nie zugleich: Frage f war oft offen, aber nie, während das Feld gefüllt war. Dann kann sie auch später nicht dazukommen, ohne dass das Feld vorher verschwindet, und genau das prüft das erste Kriterium bei der Antwort davor
    const oft = {}; Object.values(t.feld).forEach((f) => Object.values(f).forEach((c) => Object.entries(c).forEach(([q, d]) => { oft[q] = Math.max(oft[q] || 0, d[0]); })));
    const nieZugleich = (c, b) => { if (Object.values(c).reduce((n, d) => n + d[0], 0) < 1000) return; Object.keys(fragen).forEach((q) => { if (!c[q] && oft[q] >= 200) b[Math.floor(fragen[q] / 6)] |= 1 << (fragen[q] % 6); }); };
    const lege = (b) => { const s = b.map((x) => String.fromCharCode(48 + x)).join(''); if (nr[s] === undefined) { nr[s] = muster.length; muster.push(s); } return nr[s]; };
    Object.keys(t.feld).sort().forEach((typ) => { const F = t.feld[typ], a = formulare[typ] = {}, da4 = Object.entries(t.da[typ] || {}), immer = da4.every(([w, x]) => x === t.staende[w]), fest = immer && da4.reduce((n, y) => n + y[1], 0) >= 500;
      // Zeile einer Person nur als Ganzes: Ändert eine Frage mehrere verschiedene Angaben derselben Zeile, entscheidet sie, wer dort steht. Dann hängt die ganze Zeile an ihr
      const reihe = (k) => { const m = /^([A-Za-z_]*\d+)[_.]?([A-Za-z].*)$/.exec(k); return m ? m[1] : ''; }, wer = {}; Object.keys(F).forEach((k) => { const g = typ === 'blatt' ? '' : reihe(k); if (g) Object.entries(F[k]).forEach(([q, d]) => { if (d[1]) (wer[g + '\0' + q] = wer[g + '\0' + q] || []).push(k); }); });
      Object.keys(F).sort().forEach((k) => { const b = new Array(breite).fill(0), g = typ === 'blatt' ? '' : reihe(k); Object.entries(F[k]).forEach(([q, d]) => { const y = ((t.lesen[typ] || {})[k] || {})[q] || [0, 0]; if (d[0] >= MIN && !d[1] && y[0] >= MINLESEN && (!y[1] || (k === '#' && immer) || ausnahme(name, typ, k, q)) && !(g && (wer[g + '\0' + q] || []).length > 1)) b[Math.floor(fragen[q] / 6)] |= 1 << (fragen[q] % 6); }); nieZugleich(F[k], b); if (k === '#' && fest) a[k] = -1; else if (b.some(Boolean) || k === '#') a[k] = lege(b); // -1: Dieses Formular gibt es in jedem Stand, keine Frage entscheidet darüber
        // Ausnahme „Stammdaten“: nur das erste Kriterium, aber mit mehr Belegen (MINSTAMM); beim Eintragen vergleicht src/formulare-paket.js den Wert mit der eigenen Angabe der Person
        const c = (t.stamm[typ] || {})[k], w = c && c.n >= MINSTAMM ? Object.keys(c).filter((x) => x !== 'n' && c[x] * 2 > c.n).sort((x, y) => c[y] - c[x])[0] : ''; if (w) { const b2 = new Array(breite).fill(0); Object.entries(F[k]).forEach(([q, d]) => { if (d[0] >= MINSTAMM && !d[1]) b2[Math.floor(fragen[q] / 6)] |= 1 << (fragen[q] % 6); }); b.forEach((x, i) => { b2[i] |= x; }); (stamm[typ] = stamm[typ] || {})[k] = [w, lege(b2)]; } }); });
    const neu = {}; Object.keys(t.neu).sort().forEach((v) => { neu[v] = Object.keys(t.neu[v]).sort(); }); aus[name] = { fragen, folge: t.folge, neu, formulare, stamm, muster };
  });
  return { aus, stand: roh[0].stand, zahl: Object.fromEntries(Object.entries(alle).map(([k, t]) => [k, [t.haushalte, t.schritte]])) };
}
function text(z) {
  return '// ERZEUGT von tools/formular-abhaengig.js, nicht von Hand ändern (Workflow formular-abhaengig.yml). Welche Felder hängen nachweislich nicht von welchen Fragen ab? Benutzt von src/formulare-paket.js\n' +
    '// Haushalte und geprüfte Antworten je Antrag: ' + Object.entries(z.zahl).map(([k, v]) => k + ' ' + v.join('/')).join(', ') + '\nvar FormularAbhaengig = ' + JSON.stringify(z.aus) + ';\n' +
    "if (typeof module !== 'undefined' && module.exports) { module.exports = FormularAbhaengig; module.exports.STAND = '" + z.stand + "'; }\n";
}
module.exports = { AUSNAHMEN, ANTRAEGE, EIGEN, stand, laden, antrag, haushalt, start, sammeln, zusammen, text };
if (require.main === module) {
  const a = process.argv.slice(2), w = (n) => { const i = a.indexOf('--' + n); return i < 0 ? '' : a[i + 1] || 'ja'; };
  if (w('stand')) console.log(stand() + '-' + VERSION); else if (w('aktuell')) { let T = {}; try { T = require(ZIEL); } catch (_) { /* fehlt */ } const L = laden(); console.log(T.STAND === stand() && ANTRAEGE.every((x) => T[antrag(L, x).T.antrag]) ? 'ja' : 'nein'); } else if (w('zusammen')) { const o = w('zusammen'), l = []; (function lauf(d) { fs.readdirSync(d, { withFileTypes: true }).forEach((f) => { const p = path.join(d, f.name); if (f.isDirectory()) lauf(p); else if (/^roh.*\.json$/.test(f.name)) l.push(JSON.parse(fs.readFileSync(p, 'utf8'))); }); })(o); const z = zusammen(l), fehlt = ANTRAEGE.length - Object.keys(z.aus).length; fs.writeFileSync(ZIEL, text(z)); console.log(l.length + ' Teile, ' + Object.keys(z.aus).length + ' Anträge' + (fehlt ? ', es FEHLEN ' + fehlt : '') + ', ' + (fs.statSync(ZIEL).size / 1024).toFixed(0) + ' KB'); }
  else if (w('mischen')) { // alle roh*.json eines Ordners → je Antrag eine Datei (Vorrat für den nächsten Lauf); anderes als der jetzige Stand fällt weg
    const l = [], ziel = w('aus') || w('mischen'); (function lauf(d) { fs.readdirSync(d, { withFileTypes: true }).forEach((f) => { const p = path.join(d, f.name); if (f.isDirectory()) lauf(p); else if (/^roh.*\.json$/.test(f.name)) { const o = JSON.parse(fs.readFileSync(p, 'utf8')); if (o.stand === stand() && o.version === VERSION) l.push(o); } }); })(w('mischen'));
    fs.mkdirSync(ziel, { recursive: true }); Object.entries(mischen(l)).forEach(([k, t]) => { fs.writeFileSync(path.join(ziel, 'roh-' + k + '.json'), JSON.stringify(t)); const m = mangel(t); console.log(k + ': ' + t.haushalte + ' Haushalte, ' + t.schritte + ' Antworten, Fragen mit fehlenden Belegen: ' + Object.keys(m).length); });
  } else if (w('antrag')) { let d = w('dazu'); if (d && fs.existsSync(d) && fs.statSync(d).isDirectory()) { d = path.join(d, 'roh-' + antrag(laden(), w('antrag')).T.antrag + '.json'); } const alt = d && fs.existsSync(d) ? JSON.parse(fs.readFileSync(d, 'utf8')) : null, passt = alt && alt.stand === stand() && alt.version === VERSION ? alt : null, o = sammeln(w('antrag'), +(w('sek') || 60), +(w('start') || 1), passt); fs.writeFileSync(w('aus') || 'roh.json', JSON.stringify(o)); console.log(w('antrag') + ': ' + o.haushalte + ' Haushalte, ' + o.schritte + ' Antworten geprüft'); }
  else { console.error('Aufruf siehe Kopf der Datei'); process.exit(2); }
}
