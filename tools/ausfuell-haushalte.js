// Erfundene Haushalte für den Ausfüll-Nachweis (tools/ausfuell-nachweis.js). Kein Netz, keine echten Daten.
// Weg wie in der App: Haushaltsakte → fehlende() → Frage aus src/fragen/*.js beantworten, bis nichts mehr offen ist → eintraege() → fuellen() → vonHand().
// „einfach“: eine Person mit einem Kind. „voll“: Paar, drei Kinder, Großmutter, Lohn, Rente, Miete. Die Antworten sind zufällig, aber fest (gleicher Startwert = gleicher Haushalt),
// und je Vordruck werden so viele volle Haushalte gewählt, wie noch neue Felder dazukommen (höchstens MEHR). So kommt auch das selten gebrauchte Feld einmal dran.
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..'), src = (n) => require(path.join(ROOT, 'src', n));
const A = src('akte.js'), P = src('pdf-ausfuellen.js'), AN = src('akte-anlagen.js'), V = src('fragen/verzeichnis.js'), G = src('fragen/gemeinsam.js'), AW = src('antragsweg.js');
const { zufall, antwort } = require(path.join(ROOT, 'test', 'fragen-lauf.js'));
global.Akte = A; global.Gleich = src('gleich.js'); // wie in der App: beide sind da (spart das ständige Nachladen)
const TAG = '2026-12-25', VERSUCHE = 40, MEHR = 8;
const TABELLE = { KG: 'kindergeld', KIZ: 'kinderzuschlag', KIZ1K: 'kiz-kurz', EG: 'elterngeld', BAF: 'bafoeg', WG: 'wohngeld', WBS: 'wbs', UVG: 'unterhaltsvorschuss', BUT: 'bildung', SGB12: 'sozialhilfe', SB: 'ausweis', WBA: 'weiterbewilligung', ANL: 'anlagen', LPG: 'landespflegegeld', BH: 'beratungshilfe', PKH: 'prozesskostenhilfe', VAEM: 'jcmeldung' };
const LAND = { UVG: 'NI', BUT: 'BW', 'SGB12-H': 'NI', 'SGB12-SR': 'BY', LPG: 'BY', BH: 'BY' };
const kopie = (o) => JSON.parse(JSON.stringify(o)), zwei = (n) => String(n).padStart(2, '0');

// ---------- Haushalte ----------
const mensch = (rolle, vor, nach, geb, mehr) => Object.assign({ rolle, vor, nach, geb, geburtsort: 'Ulm', geburtsland: 'Deutschland', staat: 'deutsch', jn: {} }, mehr);
const ADRESSE = { str: 'Birkenallee', nr: '27b', plz: '31134', ort: 'Hildesheim', tel: '05121 4711' };
const HAUSHALT = {
  einfach: () => ({ v: 1, wohnen: 'miete', personen: [mensch('ich', 'Mira', 'Ahrens', '04.05.1990', Object.assign({ familienstand: 'ledig' }, ADRESSE)), mensch('kind', 'Leo', 'Ahrens', '16.03.2018', { beziehung: 'leiblich', familienstand: 'ledig' })] }),
  voll: () => ({ v: 1, wohnen: 'miete', pauschal: 'nein', grundmiete: '742,50', nebenkosten: '131', heizkosten: '96', flaeche: '78,5', heizart: 'wp', personen: [
    mensch('ich', 'Mira', 'Ahrens', '04.05.1980', Object.assign({ familienstand: 'verheiratet', kasse: 'Musterkasse', arbeit: 'ja', ag: 'Bäckerei Beispiel', geburtsname: 'Lorenz' }, ADRESSE)),
    mensch('partner', 'Emre', 'Yılmaz', '03.04.1978', { staat: 'türkisch', geburtsort: 'Izmir', geburtsland: 'Türkei', familienstand: 'verheiratet', kasse: 'Musterkasse' }),
    mensch('kind', 'Leo', 'Ahrens', '16.03.2018', { beziehung: 'leiblich', familienstand: 'ledig' }), mensch('kind', 'Ida', 'Ahrens', '10.10.2026', { beziehung: 'leiblich', familienstand: 'ledig' }),
    mensch('kind', 'Can', 'Yılmaz', '05.06.2007', { beziehung: 'leiblich', familienstand: 'ledig' }), mensch('andere', 'Olga', 'Brandt', '08.09.1950', { familienstand: 'verwitwet' })] })
};
// „groß“: dazu zwei Kinder und noch ein Erwachsener, damit auch die hinteren Zeilen der Tabellen vorkommen
HAUSHALT.gross = () => { const a = HAUSHALT.voll(); a.personen.push(mensch('kind', 'Pia', 'Ahrens', '21.01.2015', { beziehung: 'leiblich', familienstand: 'ledig' }), mensch('kind', 'Tom', 'Ahrens', '02.12.2021', { beziehung: 'leiblich', familienstand: 'ledig' }), mensch('andere', 'Kurt', 'Seidel', '11.11.1962', { familienstand: 'geschieden' })); return a; };
// Konto, Steuer-ID, Rentenversicherungsnummer: erfunden, mit gültiger Prüfziffer (die Prüfung der App sucht sie aus)
const suche = (n, bau, gut) => { const l = []; for (let i = 0; l.length < n && i < 2e5; i++) { const v = bau(i); if (gut(v)) l.push(v); } return l; };
const NUMMERN = { steuer: suche(9, (i) => String(47036892800 + i * 7), A.steuer), rv: suche(9, (i) => '65170839J' + String(i).padStart(3, '0'), A.rente) };
function privat(a) {
  const pr = { iban: 'DE89370400440532013000', inhaber: '', fuer: null, personen: {} };
  a.personen.forEach((p, i) => { const o = pr.personen[p.id] = { geschlecht: ['w', 'm', 'm', 'w', 'd', 'w', 'w', 'm', 'm'][i] || 'w', fuer: A.wer(p) }, s = NUMMERN.steuer[i], r = NUMMERN.rv[i]; if (s && A.steuer(s)) o.steuer = s; if (r && A.rente(r)) o.rv = r; if (i < 2) o.kgnr = ['123FK456789', '123FK456780'][i]; });
  pr.fuer = A.wer(a.personen[0]); return pr;
}

// ---------- Fragen beantworten ----------
// Statt der zufälligen Wörter aus dem Prüfer etwas, das nach Alltag aussieht und in kein anderes Feld gehört
const WORT = ['Muster', 'Beispiel', 'Probe', 'Test'];
function antworte(q, k, z, id) {
  if (/^(wer|status|antrag|will|stellen)$/.test(id) && q.art === 'wahl') { const w = (typeof q.wahl === 'function' ? q.wahl(k) : q.wahl).map((x) => x[0]), ja = w.filter((x) => /^(beantragen|ja|bafoeg|bab|abg)$/.test(x)); if (ja.length && z() < 0.75) return z.aus(ja); }
  if (id === 'antrag' && q.art === 'jn' && z() < 0.8) return 'ja';
  if (id === 'geb') return zwei(z.zahl(1, 28)) + '.' + zwei(z.zahl(1, 11)) + '.' + ((k.p || {}).rolle === 'kind' ? z.zahl(2005, 2025) : z.zahl(1955, 1998));
  if (id === 'plz') return '31134';
  if (q.art === 'liste' && !q.zufall && z() < 0.35) { let l = []; for (let i = 0; i < 6 && l.length < Math.min(q.max || 3, 8); i++) l = l.concat(antwort(q, k, z)); return l.slice(0, q.max || 3); } // auch die hinteren Zeilen der Tabellen
  const v = antwort(q, k, z); return v === undefined && q.art === 'text' ? z.aus(WORT) : v;
}
function beantworte(T, N, e, z) {
  const frage = (id) => T.fragen[id] || G.fragen[id] || ['kindergeld', 'unterhaltsvorschuss'].map((x) => src('fragen/' + x + '.js').fragen[id]).find(Boolean);
  for (let s = 0; s < 600; s++) {
    if (T.lauf) T.lauf(e.a, e.tag, e.land);
    let l = N.fehlende(e).filter((x) => !x.weiter); if (T.buendeln) l = T.buendeln(l, e.a); if (!l.length) return true;
    const x = z.aus(l), q = frage(x.id); if (!q || !q.setz) return false;
    const i = x.person == null ? null : x.person, name = (j) => String(((e.a.personen || [])[j] || {}).vor || ''), k = { a: e.a, privat: e.privat, tag: e.tag, land: e.land, form: x.form || e.form, x, i, p: i == null ? null : e.a.personen[i], name: i == null ? '' : name(i), namen: name };
    const v = antworte(q, k, z, x.id); if (v === undefined) return false; q.setz(k, v);
  }
  return false;
}
// Freiwillige Fragen („offen:…“): die Hälfte beantworten, damit auch diese Felder geprüft sind
function freiwillig(T, e, z) {
  Object.keys(T.freiwillig || {}).forEach((id) => { const q = T.freiwillig[id]; if (!q || !q.setz || z() < 0.4) return; e.a.personen.concat(null).forEach((p, i) => { const k = { a: e.a, privat: e.privat, tag: e.tag, land: e.land, form: e.form, x: { id, person: p ? i : undefined }, i: p ? i : null, p, name: p ? p.vor : '', namen: () => '' }; try { if (q.wenn && !q.wenn(k)) return; const v = antwort(q, k, z); if (v !== undefined) q.setz(k, v); } catch (_) { /* Frage gilt nicht für diese Person */ } }); });
}
const T0 = {};
function weg(g) { if (!T0[g]) { const T = src('fragen/' + TABELLE[g] + '.js'); T0[g] = { T: V.tabelle(T), N: V.fuer(T) }; } return T0[g]; }
function handText(T, kuerzel, k) { const H = Object.assign({}, G.hand, T.hand), v = kuerzel.indexOf(':') < 0 ? '' : kuerzel.slice(0, kuerzel.indexOf(':') + 1), t = H[kuerzel] || (v && H[v]); try { return typeof t === 'function' ? t(kuerzel.slice(v.length), k) : t || ''; } catch (_) { return ''; } }

const SCHL = (q) => q.k || q.feld + (typeof q.ja === 'boolean' ? (q.ja ? '=ja' : '=nein') : '');
// Ein Haushalt für einen Vordruck → { name, a, liste, hand(erg) → [[Kürzel, Text]], fuellen(w, bytes) } oder null
function fall(k, g, art, start) {
  const { T, N } = weg(g), z = zufall(start * 7919 + ({ voll: 13, gross: 29 }[art] || 0)), a = A.kennungen(HAUSHALT[art]()), land = LAND[k] || LAND[g] || k.replace(/^[^-]+-/, '').slice(0, 2);
  const e = { a, privat: null, tag: TAG, land: LAND[k] || LAND[g] ? land : /^(WG|WBS|SB)$/.test(g) ? land : 'NI', form: g === 'SGB12' ? k.slice(6) : '' };
  if (k === 'KIZ1K') a.personen.forEach((p) => { if (p.geb === '10.10.2026') p.geb = '10.10.2022'; }); // Geburt in den letzten 6 Monaten: Kurzantrag geht nicht
  if (k === 'KG12A') a.personen.filter((p) => p.rolle === 'kind').slice(-2).forEach((p) => { p.kg = { status: 'beantragen', zuMir: 'pflege', beiMir: 'ja' }; });
  if (k === 'KG1ANEU') { Object.assign(a.personen[0], { staat: 'polnisch', kgEu: { euStaat: 'ja', staatFuer: 'polnisch' } }); a.personen.filter((p) => p.rolle === 'kind').forEach((p, i) => { p.kg = i ? { status: 'nein' } : { status: 'beantragen', auslandGeld: 'nein', arbeitAusland: 'nein', stelleAusland: 'nein', entsandt: 'nein' }; }); }
  if (g === 'EG' && art === 'einfach') a.personen[1].geb = '10.10.2026';
  if (g === 'WG') { const last = /^WGL-/.test(k); a.wohnen = last ? 'eigentum' : 'miete'; a.wg = { art: a.wohnen }; } // Mietzuschuss oder Lastenzuschuss
  if (g === 'BAF') a.personen[art === 'einfach' ? 0 : 4].baf = { will: z() < 0.7 ? 'bafoeg' : z.aus(['bab', 'abg']) };
  if (g === 'VAEM') a.vaem = { stand: TAG, jc: k === 'VAEM-K' ? 'koeln' : 'stuttgart' };
  if (/^(BH|PKH)$/.test(g) && start % 4 === 0) a.wohnen = 'eigentum'; // eigene Zeile im Vordruck
  const viele = z.aus([1, 0.8, 0.3]);
  if (g === 'KG' || g === 'KIZ' || g === 'UVG') a.personen.filter((p) => p.rolle === 'kind').forEach((p) => { if (!p[g.toLowerCase()] && z() < viele) p[g.toLowerCase()] = { status: 'beantragen' }; });
  if (g === 'SB' && z() < 0.9) a.personen[z() < 0.7 ? 0 : a.personen.length > 2 ? 2 : 1].sb = { antrag: 'ja' };
  e.privat = privat(a); if (!beantworte(T, N, e, z)) return null; if (T.freiwillig) { freiwillig(T, e, z); if (!beantworte(T, N, e, z)) return null; }
  e.privat = privat(a); const x = N.formulare(e).filter((y) => y.vordruck === k); if (!x.length) return null;
  return x.map((y) => ({ name: art + ' ' + start + (x.length > 1 ? '/' + ((y.f || {}).person || 0) : ''), a, privat: e.privat, liste: N.eintraege(e, y), schluessel: SCHL,
    hand: (erg) => N.vonHand(e, y, erg).map((h) => [h, handText(T, h, { a, privat: e.privat, tag: TAG, land: e.land, i: null, p: null, x: {}, name: '', namen: (j) => (a.personen[j] || {}).vor || '' })]), fuellen: (w, b) => N.fuellen(w, b, N.eintraege(e, y), y) }));
}

// ---------- Jobcenter: eigene Feldnamen, eigene Fragen (src/akte.js, src/akte-anlagen.js) ----------
function jobcenter(v) {
  const bau = [];
  for (const [name, a, tag] of require(path.join(ROOT, 'test', 'haushalt-jobcenter.js')).faelle()) {
    const pr = privat(a); if (a.ohneKonto) { delete pr.iban; delete a.ohneKonto; } const anlage = !AW.EIN || /^(WBA|UH3|VE|HG|UH1|SV|UH2|BB)$/.test(v), l = (anlage ? AN.formulare(a, tag).concat(AN.formulareWba(a, tag)) : A.formulare(a, tag)).filter((x) => x.vordruck === v).filter((x, i, m) => m.findIndex((y) => (y.person || 0) === (x.person || 0)) === i);
    l.forEach((x) => {
      const i = x.person || 0, liste = anlage ? AN.eintraege(a, v, i, tag) : A.eintraege(a, v, i, tag).concat(A.privatEintraege(a, pr, v, i, tag)); if (!liste.length) return;
      bau.push({ name: name + (i ? '/' + i : ''), tag, a, privat: pr, liste, schluessel: SCHL,
        hand: (erg) => (anlage ? AN.vonHand(a, v, i, tag, erg) : A.vonHand(a, v, i, tag, pr)).map((h) => [h, anlage ? AN.HAND[h] || AW.HAND[h] || (h.indexOf(':') > 0 ? h.slice(h.indexOf(':') + 1) : '') : AW.HAND[h] || (AW.FRAGE[h.slice(3)] || [''])[0]]),
        fuellen: (w, b) => (anlage ? AN.fuellen(P, w.L, b, v, liste, w.schrift || {}) : P.fuellen(w.L, b, P.FASSUNGEN.find((f) => f.vordruck === v).id, liste, w.schrift || {}).then((y) => ({ bytes: y, zuLang: [], ohneFeld: [] }))) });
    });
  }
  return bau;
}

// Haushalte für einen Vordruck: [einfach, voll …]; danach so viele volle, wie neue Felder dazukommen
function faelle(id, versuche) {
  const g = id.startsWith('ggeld-') ? 'ggeld' : Object.keys(TABELLE).filter((x) => id.startsWith(x)).sort((x, y) => y.length - x.length)[0]; 
  if (g === 'ggeld') { // feste Haushalte; dazu die Fragen-Tabellen „Weiterbewilligung“ und „Weitere Anlagen“ wie in der App
    const v = id.slice(6), t = /^(WBA|VM)$/.test(v) ? 'WBA' : /^(UH3|UH1|VE|HG|SV|UH2|BB)$/.test(v) ? 'ANL' : '', l = jobcenter(v);
    if (t) for (let s = 1; s <= Math.min(versuche || VERSUCHE, 25); s++) for (const art of ['einfach', 'voll']) { const f = fall(v, t, art, s); if (f) l.push(...f.filter((x) => x.liste.length)); }
    return auswahl(l);
  }
  const k = /^UVG/.test(id) ? 'UVG' : id, alle = [];
  for (let s = 1; s <= (versuche || VERSUCHE); s++) for (const art of ['einfach', 'voll', 'gross']) { const f = fall(k, g, art, s); if (f) alle.push(...f.filter((x) => x.liste.length)); }
  return auswahl(alle);
}
function auswahl(alle) {
  // oft: Einträge, die in mindestens jedem fünften Haushalt vorkommen. Verschwindet einer davon ganz, ist er im Rechenteil weggefallen; bei seltenen kann es an den erfundenen Haushalten liegen
  const zahl = new Map(), menge = alle.length; alle.forEach((f) => new Set(f.liste.map(f.schluessel)).forEach((k) => zahl.set(k, (zahl.get(k) || 0) + 1)));
  const hand = new Map(); alle.forEach((f) => f.hand().forEach((h) => { if (h[1]) hand.set(h[0], h[1]); })); // alles, was in „selbst eintragen“ stehen kann
  const da = new Set(), aus = [], nimm = (f) => { aus.push(f); f.liste.forEach((e) => da.add(f.schluessel(e))); alle.splice(alle.indexOf(f), 1); }, neu = (f) => f.liste.filter((e) => !da.has(f.schluessel(e))).length, beste = (l) => l.reduce((b, f) => (!b || neu(f) > neu(b) ? f : b), null);
  const e = beste(alle.filter((f) => /^einfach/.test(f.name))); if (e) nimm(e); const v = beste(alle.filter((f) => /^voll/.test(f.name))); if (v) nimm(v);
  while (aus.length < MEHR + 2) { const f = beste(alle); if (!f || !neu(f)) break; nimm(f); }
  aus.hand = hand; aus.kommtVor = [...zahl.keys()]; aus.oft = aus.kommtVor.filter((k) => zahl.get(k) >= menge / 5); return aus;
}
// ---------- Anträge ohne amtlichen Vordruck: Blatt zum Abschreiben oder Brief ----------
// Alle Fragen-Tabellen, die kein Vordruck-Kürzel haben (aus dem Ordner src/fragen, keine Handliste)
function blattTabellen() { return require('fs').readdirSync(path.join(ROOT, 'src', 'fragen')).map((n) => n.replace(/\.js$/, '')).filter((n) => !/^(gemeinsam|verzeichnis|jobcenter)$/.test(n) && !Object.values(TABELLE).includes(n)); }
function blaetter(name, wieviele) {
  const T = V.tabelle(src('fragen/' + name + '.js')), N = V.fuer(src('fragen/' + name + '.js')), aus = [];
  for (let s = 1; s <= (wieviele || 12); s++) for (const art of ['einfach', 'voll']) {
    const a = A.kennungen(HAUSHALT[art]()), z = zufall(s * 104729 + (art === 'voll' ? 7 : 0)), e = { a, privat: privat(a), tag: TAG, land: 'NI', form: '' };
    if (!beantworte(T, N, e, z)) continue; e.privat = privat(a); const x = N.formulare(e)[0]; if (!x) continue; // dieser Haushalt braucht den Antrag nicht
    aus.push({ name: art + ' ' + s, a, zeilen: N.blatt(e) || [], briefe: N.schreiben(e) || [], online: N.online(e), hand: N.vonHand(e, x).map((h) => [h, handText(T, h, { a, privat: e.privat, tag: TAG, land: 'NI', i: null, p: null, x: {}, name: '', namen: (j) => (a.personen[j] || {}).vor || '' })]) });
  }
  return aus;
}
// Wohnort für alle erfundenen Haushalte ab jetzt (Test der mitgelieferten Vordrucke: Der Ort entscheidet, welcher Vordruck kommt)
function wohnt(plz, ort) { Object.assign(ADRESSE, { plz, ort }); }
module.exports = { wohnt, blattTabellen, blaetter, faelle, fall, kopie, TAG, HAUSHALT, privat };
if (require.main === module) { const L = require('./vordruck-waechter.js').liste(); (process.argv.slice(2).length ? process.argv.slice(2) : L.vordrucke.map((v) => v.id)).forEach((id) => { const t = Date.now(), f = faelle(id); console.log(id, f.map((x) => x.name + ':' + x.liste.length).join(' '), new Set(f.flatMap((x) => x.liste.map(x.schluessel))).size, (Date.now() - t) + ' ms'); }); }
