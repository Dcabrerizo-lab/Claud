// Fallbibliothek durch die echte Oberfläche (Auftrag David 12.12.2026: „Testbibliothek so anlegen, dass sie möglichst alle Fehler findet“).
// test/test-fallbibliothek.js prüft die Fälle nur an den Rechenregeln (src/rules.js). Viele Fehler entstehen aber erst in der Anzeige.
// Dieser Test schickt JEDEN Fall der Fallbibliothek (test/fallbibliothek/faelle.json und alle faelle-*.json, Loader pruefe.js) durch die
// gebaute App (scripts/build.js render, im Speicher, JSDOM) – in allen drei Fassungen: Start-Version (UMFANG=start), Vollversion
// (UMFANG=voll) und SoLo Pflege & Rente (VARIANTE=pflege). Je Fall:
//  - Eingaben des Falls in die Felder der App übersetzen (zuApp: Einkommen je Person ek1*/ek2*, zweites Einkommen ek1b*/ek2b*, wie ein
//    Mensch sie eintippt), über die Test-Schnittstelle window.__solo.set setzen (wie test/test-anzeige.js) und die Ergebnisliste zeichnen;
//  - [fb-oberflaeche] Karte sichtbar/unsichtbar je Fassung genau wie in "fassungen" des Falls (Pflege: nur Karten aus VAR_KARTEN); in
//    SoLo Pflege & Rente überhaupt keine Karte außerhalb der Variante;
//  - Einstufung auf der Karte (Plakette) passt zum Rechenergebnis der App und zum Sollwert;
//  - Betrag in der Kopfzeile der Karte (Text) passt zum Rechenergebnis der App und zum Sollwert-Bereich (gleiche Vergleichslogik wie
//    test/fallbibliothek/pruefe.js, aber mit den ANGEZEIGTEN Zahlen); Werte und Bedarf des Sollwerts stehen sichtbar in der Karte;
//  - jede Karte der Liste (nicht nur die erwarteten): Plakette = Stufe, Betrag = Rechnung, Texte der Karte haben einen Schlüssel in de;
//  - im ganzen Ergebnis keine rohen Schlüssel (z. B. „t.kiz.xyz“), kein „undefined“, „NaN“, „null“, „Infinity“, „[object …]“, „{a}“;
//  - SoLo Pflege & Rente ohne Du-Anrede (tools/sie-schluessel.js hatDu), auch in Einfacher Sprache;
//  - zweiter Durchlauf je Fassung mit Einfacher Sprache: gleiche Karten, Stufen und Beträge, keine Fehler, keine Rohschlüssel.
// Fehler der App, die dieser Test findet, stehen unten in BEKANNT (mit Beschreibung): sie werden sichtbar gemeldet, machen den Test aber
// nicht rot. Passt so ein Punkt wieder, ist der Test rot (Eintrag entfernen). Fälle mit "bekannterFehler" in der Fallbibliothek (Fehler der
// Rechnung, nicht der Anzeige) melden ihre Sollwert-Abweichung ebenfalls nur.
// Nicht geprüft: Sollwert „pflegegrad“ (Pflege-Einschätzung, keine Karte der Ergebnisliste; Rechnung in test/test-fallbibliothek.js).
// Läuft ohne Internet, etwa 1,5 min bei 200 Fällen. Aufruf: node test/test-fallbibliothek-oberflaeche.js [--nur F01,F02] [--fassung voll]
'use strict';
const { JSDOM } = require('jsdom');
const { render } = require('../scripts/build.js');
const P = require('./fallbibliothek/pruefe.js');
const R = require('../src/rules.js');
const S = require('../tools/sie-schluessel.js');

const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const NUR = arg('--nur') ? arg('--nur').split(',') : null;
const FASSUNGEN = arg('--fassung') ? [arg('--fassung')] : P.FASSUNGEN;
const BAU = { start: { umfang: 'start' }, voll: { umfang: 'voll' }, pflege: { variante: 'pflege' } };

// Bekannte Fehler der Anzeige: Schlüssel „Fall|Fassung|Prüfung“ (Prüfung wie in der Meldung, z. B. „betrag:kiz“), Fall „*“ = jeder Fall.
// Wert = was falsch ist. Hier nur eintragen, wenn der Fehler gemeldet ist (Bericht/Issue) und nicht im selben PR behoben wird.
const PFLEGEORT_SOLO = 'Rohe Schlüssel t.pflege.heim, t.pflegeplus.heim, t.hzp.heimKasse(Antrag) in SoLo, wenn der gespeicherte Stand pflegeOrt "heim" ' +
  'enthält (Frage gibt es nur in SoLo Pflege & Rente, die Texte nur in src/lang/sen-fragen, das nur die Pflege-App lädt; src/rules.js rechnet ' +
  'pflegeHeim trotzdem, folgefragen in src/app.js setzt pflegeOrt nur in der Pflege-App zurück). Gefunden 12.12.2026 mit diesem Test';
const BEKANNT = {
  '*|start|fremdzustand:rohschluessel': PFLEGEORT_SOLO,
  '*|voll|fremdzustand:rohschluessel': PFLEGEORT_SOLO,
  '*|start|einfach:fremdzustand:rohschluessel': PFLEGEORT_SOLO,
  '*|voll|einfach:fremdzustand:rohschluessel': PFLEGEORT_SOLO
};

// Bekannte Du-Texte in SoLo Pflege & Rente (Sie-Form): Muster des sichtbaren Textes und Fundstelle (Schlüssel, Datei). Andere Du-Texte bleiben rot.
const BEKANNT_DU = [
  { muster: /(Sozialamt|Elterngeldstelle) deines Kreises oder deiner Stadt|das Sozialamt deines Kreises oder deiner Stadt sagt dir/,
    wo: 'Zuständige Stelle aus Rules.zustLand (Länder außer BY ohne eigenen Eintrag): src/rules.js ZUST_LAND hzp._ und blh._ „Sozialamt deines Kreises oder deiner Stadt“ ' +
      '(ebenso Du-Form: ausweis._, blindengeld._, elterngeld._, wbs._) – fester deutscher Text im Code ohne Sie-Fassung; erscheint in der Kopfzeile der Karte (zeile2 in src/app.js) und in „Zuständig“ (zustKurz)' },
  { muster: /^Sobald du (Arbeitslosengeld|Krankengeld) bekommst/,
    wo: 'Einfache Sprache: t.zuk.alg und t.zuk.kg in src/lang/einfach/b.json (Du-Form); src/lang/sie/einfach.json hat dafür keine Sie-Fassung' },
  { muster: /^Danach hast du wahrscheinlich kein Recht mehr darauf/,
    wo: 'Einfache Sprache: t.zuk.nein in src/lang/einfach/g.json (Du-Form); keine Sie-Fassung in src/lang/sie/einfach.json' },
  { muster: /^Beantrage zuerst Arbeitslosengeld/,
    wo: 'Einfache Sprache: z.zuk.alg in src/lang/einfach/c.json (Du-Form); keine Sie-Fassung in src/lang/sie/einfach.json' },
  { muster: /^Sobald das Elterngeld gezahlt wird|^Elterngeld nach der Geburt rechtzeitig beantragen|bleibt nur so viel frei, wie du vor der Geburt/,
    wo: 'Hinweis künftiges Elterngeld: t.zuk.eg und z.zuk.eg in src/lang/de.json („wie du vor der Geburt …“); keine Sie-Fassung in src/lang/sie/de.json' },
  { muster: /^Sobald du Elterngeld bekommst|^Beantrage Elterngeld nach der Geburt|^Die App rechnet dann ohne deinen bisherigen Lohn/,
    wo: 'Einfache Sprache: t.zuk.eg (src/lang/einfach/b.json), z.zuk.eg (c.json), t.zuk.ohneLohn (g.json) in Du-Form; keine Sie-Fassung in src/lang/sie/einfach.json' }
];
const duGesehen = new Map(); // Muster -> Fälle

let n = 0, rot = 0;
const gelb = [], hinweise = [];
const bekanntGesehen = new Set(), bekanntGeprueft = new Set();
// Eine Prüfung: rot, außer sie steht in BEKANNT (dann gelb). Bekannter Fehler, der nicht mehr auftritt: rot (Eintrag entfernen).
// grundGelb: Abweichung ist schon anderswo erklärt (bekannter Fehler der Rechnung laut Fallbibliothek, Fall in dieser Fassung nicht eingebbar)
function pruefe(fall, fassung, art, ok, info, grundGelb) {
  n++;
  const k = fall + '|' + fassung + '|' + art, kAlle = '*|' + fassung + '|' + art;
  const b = BEKANNT[k] ? k : BEKANNT[kAlle] ? kAlle : null;
  if (b) {
    bekanntGeprueft.add(b);
    if (!ok) { bekanntGesehen.add(b); gelb.push(k + ': ' + BEKANNT[b] + ' (' + info + ')'); }
    return;
  }
  if (ok) return;
  if (grundGelb) { gelb.push(k + ': ' + grundGelb + ' (' + info + ')'); return; }
  rot++;
  console.log('FAIL [fb-oberflaeche] ' + k + (info !== undefined ? ' – ' + (typeof info === 'string' ? info : JSON.stringify(info)).slice(0, 600) : ''));
}
const check = (name, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL ' + name + (info !== undefined ? ' – ' + JSON.stringify(info).slice(0, 400) : '')); } };

// ---------- Eingaben des Falls -> Felder der App ----------
// Die Fälle sind im Eingabeformat der Rechenregeln geschrieben (einkommen-Liste oder brutto/brutto2/netto/art1/art2). Die App hat je Person
// ein Hauptfeld (Art, Brutto, Netto) und ein zweites Einkommen (Art, Betrag); syncEinkommen in src/app.js baut daraus die Eingaben der Regeln.
const MIT_NETTO = ['lohn', 'rente', 'selbst'];
const EK_ZWEIT = ['lohn', 'selbst', 'rente', 'alg', 'kg', 'eg', 'wfbm', 'unt']; // wie EK_ZWEIT in src/app.js
function zuApp(e) {
  const s = JSON.parse(JSON.stringify(e)), grenzen = [];
  ['einkommen', 'brutto', 'brutto2', 'netto', 'art1', 'art2', 'nichtArbeit', 'nichtArbeit2'].forEach((k) => delete s[k]);
  const zwei = Number(e.adults) === 2;
  const person = (i, liste) => {
    if (!liste.length) { s['ek' + i + 'Art'] = 'ohne'; return; }
    const h = liste[0];
    s['ek' + i + 'Art'] = h.art;
    if (MIT_NETTO.includes(h.art)) { s['ek' + i + 'Brutto'] = h.b; s['ek' + i + 'Netto'] = h.n == null ? '' : h.n; } else s['ek' + i + 'Netto'] = h.b == null ? '' : h.b;
    // Weitere Einkommen gleicher Art (z. B. zwei Minijobs) tippt man zusammen ins Feld „zweites Einkommen“ (es hat nur einen Betrag)
    const rest = [];
    liste.slice(1).forEach((x) => { const g = rest.find((y) => y.art === x.art); if (g) g.b = (Number(g.b) || 0) + (Number(x.b) || 0); else rest.push({ art: x.art, b: x.b }); });
    liste = [h].concat(rest);
    if (liste[1]) {
      if (!EK_ZWEIT.includes(liste[1].art)) grenzen.push('zweites Einkommen „' + liste[1].art + '“ hat kein Feld in der App');
      s['ek' + i + 'bArt'] = liste[1].art; s['ek' + i + 'bBetrag'] = liste[1].b;
    }
    if (liste.length > 2) grenzen.push('mehr als zwei Arten von Einkommen je Person (die App hat zwei Felder)');
  };
  if (Array.isArray(e.einkommen)) {
    if (e.einkommen.some((x) => x.p && x.p !== 1 && x.p !== 2)) grenzen.push('Einkommen einer dritten Person');
    person(1, e.einkommen.filter((x) => (x.p || 1) === 1));
    if (zwei) person(2, e.einkommen.filter((x) => x.p === 2));
  } else if (e.brutto !== undefined || e.netto !== undefined) {
    const art = (a, na) => a || (na ? 'rente' : 'lohn');
    const b = Number(e.brutto) || 0, b2 = zwei ? Math.min(Number(e.brutto2) || 0, b) : 0;
    const nt = e.netto === '' || e.netto == null ? '' : Number(e.netto);
    const mit2 = zwei && (e.art2 && e.art2 !== 'ohne' ? true : b2 > 0);
    s.ek1Art = art(e.art1, e.nichtArbeit);
    if (MIT_NETTO.includes(s.ek1Art)) { s.ek1Brutto = b - b2; s.ek1Netto = nt === '' ? '' : mit2 && b > 0 ? Math.round(nt * (b - b2) / b) : nt; }
    if (zwei) {
      s.ek2Art = mit2 ? art(e.art2, e.nichtArbeit2) : 'ohne';
      if (mit2 && MIT_NETTO.includes(s.ek2Art)) { s.ek2Brutto = b2; s.ek2Netto = nt === '' ? '' : nt - s.ek1Netto; }
    }
  }
  // Angaben zur Behinderung fragt die App erst nach „Hat jemand im Haushalt eine Behinderung?“ (folgefragen in src/app.js setzt sie sonst
  // zurück). Fälle ohne bhPerson meinen die erwachsene Person selbst.
  if (!s.bhPerson && ['gdb', 'mzG', 'mzGl', 'blind', 'teilhabe', 'bhWeitere', 'wfbm'].some((k) => s[k] !== undefined && s[k] !== '' && s[k] !== false)) s.bhPerson = 'erwNach25';
  return { s, grenzen };
}
// Fragen, die es nur in SoLo Pflege & Rente gibt (VAR_ZUSATZ in src/app.js): in Start- und Vollversion nicht eingebbar
const NUR_PFLEGE = ['pflegeOrt', 'emDauer', 'paarAlter'];

// ---------- Text der Anzeige ----------
const sauber = (x) => String(x || '').replace(/[  ]/g, ' ').replace(/[⁦-⁩‎‏]/g, '').replace(/\s+/g, ' ').trim();
// Beträge im Text: „1.234 €“, „242,70 €“ (Fmt.euro, de)
const BETRAG_RE = /(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?) ?€/g;
const zahlen = (txt) => [...sauber(txt).matchAll(BETRAG_RE)].map((m) => Number(m[1].replace(/\./g, '').replace(',', '.')));
const euro = (v) => { const c = Math.round(v * 100) % 100 !== 0; return v.toLocaleString('de-DE', { minimumFractionDigits: c ? 2 : 0, maximumFractionDigits: c ? 2 : 0 }) + ' €'; };
const zahlDe = (v) => Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100).replace('.', ',');
const zahlImText = (txt, v) => new RegExp('(^|[^\\d.,])' + zahlDe(v).replace(/[.,]/g, '[.,]') + '(?![\\d]|[.,]\\d)').test(txt);
const KAPUTT = /\bundefined\b|\bNaN\b|\bnull\b|\bInfinity\b|\[object \w+\]|\{[a-zA-Z]\w*\}/;
// Blöcke mit Text (verschachtelte doppelt, das schadet nicht): auch zugeklappte Teile („Mehr dazu“, „Wahrscheinlich nicht passend“)
const BLOCK = 'h2, h3, h4, p, li, summary, button, a, .head2, .pill, .desc, .weg-betrag, td, th, label';
// Text eines Elements mit Leerzeichen zwischen den Textknoten (textContent klebt „Wahrscheinlich“ und „etwa“ zusammen)
function textVon(el) {
  const teile = [], it = el.ownerDocument.createTreeWalker(el, 4);
  for (let t = it.nextNode(); t; t = it.nextNode()) if (!/^(SCRIPT|STYLE)$/.test(t.parentNode.nodeName)) teile.push(t.nodeValue);
  return sauber(teile.join(' '));
}
// dazu jeder einzelne Textknoten (zeigt in Meldungen den Satz selbst, nicht die ganze Karte)
function bloecke(wurzeln, nurKlein) {
  const out = [];
  for (const w of wurzeln.filter(Boolean)) {
    [w, ...w.querySelectorAll(BLOCK)].filter((el) => !nurKlein || !el.querySelector('p, li, div, ul, ol, details, section, article, h3, h4'))
      .forEach((el) => out.push(textVon(el)));
    const it = w.ownerDocument.createTreeWalker(w, 4); // NodeFilter.SHOW_TEXT
    for (let t = it.nextNode(); t; t = it.nextNode()) if (!/^(SCRIPT|STYLE)$/.test(t.parentNode.nodeName)) out.push(sauber(t.nodeValue));
  }
  return out.filter(Boolean);
}

// Rohe Schlüssel: Wort wie „t.kiz.xyz“ mit einem Namensraum der App (erstes Segment eines Schlüssels in I18N.de), nicht Teil einer Adresse
function rohSchluessel(prefixe) {
  const re = /(^|[^\w./@:-])([a-z][a-zA-Z0-9]*)\.([a-z][\w-]*(?:\.[\w-]+)*)(?![\w/-])/g;
  return (txt) => {
    const out = [];
    for (const m of txt.matchAll(re)) {
      if (!prefixe.has(m[2])) continue;
      const tok = m[2] + '.' + m[3];
      if (/\.(de|com|org|eu|net|html?|pdf|info|bund)$/i.test(tok) || /^(z|d|u|s|bzw|ca|ggf|evtl|inkl|zzgl|vgl|bzgl|sog|usw)\./.test(tok)) continue;
      out.push(tok);
    }
    return out;
  };
}

// ---------- App laden ----------
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
async function lade(fassung) {
  const gebaut = render(BAU[fassung]);
  const I18N = new Function(gebaut.i18n.replace('if (typeof module !== "undefined") module.exports = I18N;', '') + '; return { I18N, I18N_EINFACH: typeof I18N_EINFACH === "undefined" ? {} : I18N_EINFACH };')();
  const errors = [], store = { 'lotse.ack': '1' };
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + gebaut.html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.org/#leistungen',
    beforeParse(w) {
      w.__SOLO_TEST__ = true;
      w.addEventListener('error', (e) => errors.push(String(e.error && e.error.stack || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {};
      w.scrollTo = function () {}; w.print = function () {};
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
    }
  });
  const w = dom.window;
  for (let i = 0; i < 300 && !w.__solo; i++) await warte(20);
  await warte(50);
  return { w, d: w.document, errors, I18N: I18N.I18N, EINFACH: I18N.I18N_EINFACH, html: gebaut.html, schliessen: () => w.close() };
}

// ---------- Anzeige lesen ----------
const BETRAG_ART = /^schaetz\.(eins|spanne|bis|mind)$/;
function erwarteteZahlen(r, st) {
  const s = r.tx.find((x) => BETRAG_ART.test(x[0]));
  if (s) { const p = s[1], art = s[0].slice(8); return art === 'spanne' ? [p.a.eur, p.b.eur] : art === 'bis' ? [p.b.eur] : [p.a.eur]; }
  // Kindergeld: fester Betrag je Kind (kgSumme in src/app.js)
  if (r.id === 'kindergeld' && r.level === 'ja' && r.tx[0] && r.tx[0][0] === 'kindergeld.ja' && r.tx[0][1] && r.tx[0][1].kg) {
    const k = (Number(st.kids) || 0) + (Number(st.young) || 0); if (k > 0) return [r.tx[0][1].kg.eur * k];
  }
  return [];
}
const gleich = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 0.006);

// Karte so, wie sie angezeigt wird, als Ergebnis für die Vergleichslogik der Fallbibliothek: Stufe aus der Plakette, Betrag aus der Kopfzeile
function alsErgebnis(r, karte) {
  const pill = karte.querySelector('.pill');
  const level = pill ? ['ja', 'vielleicht', 'nein', 'na'].find((c) => pill.classList.contains(c)) : null;
  const z = zahlen(karte.querySelector('.head2') ? karte.querySelector('.head2').textContent : '');
  const s = r.tx.find((x) => BETRAG_ART.test(x[0]));
  const tx = r.tx.filter((x) => !BETRAG_ART.test(x[0]));
  if (s && z.length) {
    const art = s[0].slice(8);
    const p = art === 'spanne' ? { a: { eur: z[0] }, b: { eur: z[1] != null ? z[1] : z[0] } } : art === 'bis' ? { b: { eur: z[0] } } : { a: { eur: z[0] } };
    tx.unshift([s[0], p]);
  }
  return Object.assign({}, r, { level, tx });
}
// Sollwert-Vergleich der Fallbibliothek (test/fallbibliothek/pruefe.js) mit den angezeigten Ergebnissen
function sollVergleich(f, results, rechentag) {
  const orig = R.evaluate;
  R.evaluate = () => ({ results });
  try { return P.pruefeAlle({ daten: { faelle: [f], rechentag } })[0].je; } finally { R.evaluate = orig; }
}

// Ein Fall in einer geladenen Fassung. Rückgabe: Zusammenfassung der Anzeige (für den Vergleich mit Einfacher Sprache)
function fallPruefen(a, fassung, f, rechentagStandard, roh, einfach) {
  const { w, d, I18N } = a;
  const rechentag = f.rechentag != null ? f.rechentag : rechentagStandard; // je Fall (Jahreswechsel) oder Standard aus faelle.json
  const T = einfach ? 'einfach:' : '';
  const bf = f.bekannterFehler;
  const vorher = a.errors.length;
  const z = zuApp(f.eingaben);
  if (!einfach && z.grenzen.length) hinweise.push(f.id + ': nicht ganz über die Oberfläche eingebbar: ' + z.grenzen.join('; '));
  // Zustand aus SoLo Pflege & Rente (z. B. per Weitergabe) in Start/Voll: Anzeige darf trotzdem keine Rohschlüssel zeigen
  const nurPflege = NUR_PFLEGE.filter((k) => z.s[k] !== undefined && z.s[k] !== '');
  if (fassung !== 'pflege' && nurPflege.length) {
    w.__solo.set(Object.assign({ heute: rechentag }, z.s));
    const t2 = bloecke([d.getElementById('h-res'), d.getElementById('resSatz'), d.getElementById('cards'), d.getElementById('together')]);
    const r2 = [...new Set(t2.flatMap(roh))];
    pruefe(f.id, fassung, T + 'fremdzustand:rohschluessel', r2.length === 0, 'Zustand mit ' + nurPflege.join(', ') + ' (nur in SoLo Pflege & Rente gefragt): ' + r2.slice(0, 6).join(', '));
    // Der Fall gilt in Start/Voll nicht (pruefe.js sichtbar: "fassungen" dort leer) – sonst nichts weiter zu prüfen
    pruefe(f.id, fassung, T + 'fassungen-leer', !(f.fassungen[fassung] || []).length, 'Fall mit ' + nurPflege.join(', ') + ' (nur SoLo Pflege & Rente) ist für ' + P.NAME[fassung] + ' markiert');
    return { _text: '' };
  }
  w.__solo.set(Object.assign({ heute: rechentag }, z.s));
  const st = w.__solo.state();
  // Angaben, die die Oberfläche verwirft (Folgefrage ohne Vorfrage usw.): der Fall prüft dann nicht ganz, was die Fallbibliothek meint
  const verworfen = Object.keys(z.s).filter((k) => k !== 'bezug' && k !== 'heute' && String(st[k] == null ? '' : st[k]) !== String(z.s[k] == null ? '' : z.s[k]));
  if (!einfach && verworfen.length) hinweise.push(f.id + ' ' + fassung + ': Oberfläche verwirft ' + verworfen.map((k) => k + '=' + JSON.stringify(z.s[k])).join(', '));
  const outApp = w.__solo.eval();
  const out = w.__soloVariante ? w.__soloVariante.filter(outApp) : outApp;
  const res = {}; out.results.forEach((r) => { res[r.id] = r; });
  pruefe(f.id, fassung, T + 'skriptfehler', a.errors.length === vorher, a.errors.slice(vorher).join(' | ').slice(0, 400));
  // Rechnet die App mit den eingetippten Feldern wie die Rechenregeln mit den Eingaben des Falls? (Hinweis: dann prüft der Fall die Oberfläche
  // mit anderen Zahlen als test/test-fallbibliothek.js; der Sollwert-Vergleich unten zählt trotzdem)
  if (!einfach) {
    const lib = R.evaluate(Object.assign({ heute: rechentag }, f.eingaben));
    const libRes = {}; lib.results.forEach((r) => { libRes[r.id] = r; });
    const anders = Object.keys(f.erwartet).filter((id) => id !== 'pflegegrad' && libRes[id] && outApp.results.find((r) => r.id === id))
      .filter((id) => { const x = outApp.results.find((r) => r.id === id), y = libRes[id]; return x.level !== y.level || !gleich(erwarteteZahlen(x, st), erwarteteZahlen(y, f.eingaben)); });
    if (anders.length && fassung === 'voll') hinweise.push(f.id + ': App mit eingetippten Feldern rechnet anders als die Regeln mit den Eingaben des Falls bei ' + anders.join(', '));
  }

  const karten = {};
  d.querySelectorAll('#cards article.card[data-id]').forEach((k) => { if (!karten[k.getAttribute('data-id')]) karten[k.getAttribute('data-id')] = k; });
  // 1. Sichtbarkeit der erwarteten Leistungen je Fassung
  const ids = Object.keys(f.erwartet).filter((id) => id !== 'pflegegrad');
  const soll = (f.fassungen && f.fassungen[fassung]) || [];
  for (const id of ids) {
    const erwartet = soll.includes(id);
    const land = res[id] && res[id].level === 'nein' && res[id].hl === 'land'; // Landesleistung außerhalb des Landes: gewollt ohne Karte
    if (erwartet && land) { if (!einfach) hinweise.push(f.id + ' ' + fassung + ': ' + id + ' als Landesleistung außerhalb des Landes ohne Karte (gewollt)'); continue; }
    pruefe(f.id, fassung, T + 'sichtbar:' + id, !!karten[id] === erwartet, erwartet ? 'Karte fehlt in der Ergebnisliste' : 'Karte erscheint, obwohl die Fassung sie nicht zeigt');
  }
  // Pflege-Variante: überhaupt keine Karte außerhalb VAR_KARTEN (mit Kindern auch VAR_KARTEN_KINDER)
  if (fassung === 'pflege') {
    const erlaubt = P.VK.karten.concat(P.sichtbar('pflege', st, 'kgBeh') ? P.VK.kinder : []);
    const fremd = Object.keys(karten).filter((id) => !erlaubt.includes(id));
    pruefe(f.id, fassung, T + 'karten-variante', fremd.length === 0, 'Karten außerhalb der Variante: ' + fremd.join(', '));
  }
  // 2. Jede Karte: Plakette = Stufe der Rechnung, Betrag in der Kopfzeile = Betrag der Rechnung, Texte mit Schlüssel
  const fehltSchl = [];
  for (const [id, k] of Object.entries(karten)) {
    const r = res[id];
    if (!r) { pruefe(f.id, fassung, T + 'karte-ohne-rechnung:' + id, false, 'Karte ohne Ergebnis der Rechnung'); continue; }
    const pill = k.querySelector('.pill');
    pruefe(f.id, fassung, T + 'plakette:' + id, !!pill && pill.classList.contains(r.level) && sauber(pill.textContent).endsWith(sauber(einfach && a.EINFACH['lvl.' + r.level] ? a.EINFACH['lvl.' + r.level] : I18N.de['lvl.' + r.level])),
      'Plakette „' + (pill && sauber(pill.textContent)) + '“ (' + (pill && pill.className) + '), Rechnung: ' + r.level);
    const head = k.querySelector('.head2') ? k.querySelector('.head2').textContent : '';
    const fehlt = /^fehlt\./.test((r.tx.find((x) => /^fehlt\.(einkommen|vermoegen|miete)$/.test(x[0])) || [''])[0]);
    const ez = (r.level === 'ja' || r.level === 'vielleicht') && !(r.hl === 'angabeFehlt' && fehlt) ? erwarteteZahlen(r, st) : [];
    const az = zahlen(head);
    if (ez.length) pruefe(f.id, fassung, T + 'betrag:' + id, gleich(az, ez), 'Kopfzeile „' + sauber(head) + '“, Rechnung ' + ez.map(euro).join(' bis '));
    for (const x of r.tx) if (!Object.prototype.hasOwnProperty.call(I18N.de, 't.' + x[0])) fehltSchl.push('t.' + x[0]);
    if (!Object.prototype.hasOwnProperty.call(I18N.de, 'h.' + r.hl)) fehltSchl.push('h.' + r.hl);
  }
  pruefe(f.id, fassung, T + 'schluessel-da', fehltSchl.length === 0, 'Texte ohne Schlüssel in de: ' + [...new Set(fehltSchl)].join(', '));
  // 3. Sollwerte mit den angezeigten Stufen und Beträgen (Vergleichslogik der Fallbibliothek)
  const angezeigt = ids.filter((id) => karten[id] && res[id]).map((id) => alsErgebnis(res[id], karten[id]));
  const je = sollVergleich(f, angezeigt, rechentag);
  for (const id of ids) {
    if (!karten[id] || !res[id]) continue;
    pruefe(f.id, fassung, T + 'soll:' + id, je[id].ok, 'angezeigt: ' + je[id].app + ' – ' + je[id].gruende.join('; ') + ' (Soll: ' + je[id].soll + ')',
      // gelb nur für die bekannte Abweichung: altes Format (Text) für den Fall, enges Format nur für die genannte Leistung mit dem genannten Fehlwert
      bf && P.bekanntPasst(f, id, je[id]) ? 'bekannter Fehler der Rechnung (Fallbibliothek): ' + P.bfText(f) : undefined);
    // Werte und Bedarf des Sollwerts stehen sichtbar in der Karte (unter „Mehr dazu“)
    const text = textVon(karten[id]);
    const s = f.erwartet[id];
    // Wert wie t() in src/app.js ihn zeigt: { eur } als Betrag (Fmt.euro), sonst Zahl (ganze Zahl wie sie ist, sonst Fmt.zahl: „10,8“),
    // z. B. Monate, Tage, Wochen, Prozent, Jahre
    const werte = (s.werte || []).map((x) => { const t = res[id].tx.find((y) => y[0] === x.text); return [x.text + '.' + x.feld, t && t[1] ? t[1][x.feld] : null]; });
    if (s.bedarf != null) { const t = res[id].tx.find((x) => x[1] && x[1].bedarf && typeof x[1].bedarf.eur === 'number'); werte.push(['bedarf', t ? t[1].bedarf : null]); }
    for (const [name, v] of werte) {
      const istEuro = v && typeof v === 'object' && typeof v.eur === 'number';
      if (!istEuro && typeof v !== 'number') continue; // fehlt in der Rechnung: meldet der Sollwert-Vergleich
      const da = istEuro ? text.includes(euro(v.eur)) : zahlImText(text, v);
      pruefe(f.id, fassung, T + 'wert-sichtbar:' + id + ':' + name, da, (istEuro ? euro(v.eur) : zahlDe(v)) + ' steht nicht in der Karte');
    }
  }
  // 4. Ganzes Ergebnis: keine Rohschlüssel, nichts Kaputtes; Pflege: Sie-Form
  const texte = bloecke([d.getElementById('h-res'), d.getElementById('resSatz'), d.getElementById('cards'), d.getElementById('together')]);
  const rohe = [...new Set(texte.flatMap(roh))];
  pruefe(f.id, fassung, T + 'rohschluessel', rohe.length === 0, rohe.slice(0, 6).join(', '));
  const kaputt = texte.filter((x) => KAPUTT.test(x));
  pruefe(f.id, fassung, T + 'kaputt', kaputt.length === 0, kaputt.slice(0, 3).map((x) => x.slice(0, 160)).join(' | '));
  if (fassung === 'pflege') {
    // kürzeste Blöcke mit Du zuerst (der Satz selbst, nicht die ganze Karte)
    // nur Sätze und kleine Blöcke: die Erkennung von Imperativen am Satzanfang (hatImperativ) ist für zusammengeklebte Karten nicht gedacht
    const klein = bloecke([d.getElementById('h-res'), d.getElementById('resSatz'), d.getElementById('cards'), d.getElementById('together')], true);
    const duAlle = [...new Set(klein.filter((x) => S.hatDu(x)))].sort((x, y) => x.length - y.length);
    // bekannte Du-Texte gelb (Fundstelle oben in BEKANNT_DU); ein Block ist bekannt, wenn er einen bekannten Satz enthält und sonst kein Du
    const bekanntIn = (x) => BEKANNT_DU.find((b) => b.muster.test(x) || x.split(/(?<=[.!?])\s+/).some((satz) => b.muster.test(satz)));
    const ohneBekannte = (x) => x.split(/(?<=[.!?])\s+/).filter((satz) => !BEKANNT_DU.some((b) => b.muster.test(satz))).join(' ').replace(new RegExp(BEKANNT_DU.map((b) => b.muster.source).join('|'), 'g'), '');
    const du = duAlle.filter((x) => !bekanntIn(x) || S.hatDu(ohneBekannte(x)));
    duAlle.forEach((x) => { const b = bekanntIn(x); if (b) { const l = duGesehen.get(b) || new Set(); l.add(f.id + (einfach ? ' (Einfach)' : '')); duGesehen.set(b, l); } });
    pruefe(f.id, fassung, T + 'du', du.length === 0, 'Du-Anrede: ' + du.slice(0, 2).map((x) => '„' + x.slice(0, 200) + '“').join(' | '));
  }
  pruefe(f.id, fassung, T + 'ergebnis-da', Object.keys(karten).length > 0, 'keine Karte gezeichnet');
  const zus = { _text: textVon(d.getElementById('cards')) };
  for (const [id, k] of Object.entries(karten)) { const p = k.querySelector('.pill'); zus[id] = (p ? p.className : '') + '|' + zahlen(k.querySelector('.head2') ? k.querySelector('.head2').textContent : '').join('/'); }
  return zus;
}

(async () => {
  const t0 = Date.now();
  const D = P.daten();
  const faelle = D.faelle.filter((f) => f.eingaben && (!NUR || NUR.includes(f.id)));
  check('[fb-oberflaeche] Fallbibliothek geladen (alle faelle*.json), Fälle mit Eingaben', faelle.length >= (NUR ? 1 : 30), faelle.length);
  // Der Umrechner zuApp gibt für jeden Fall der Fallbibliothek die Eingaben der Regeln wieder (sonst prüfte der Test die Oberfläche mit anderen Zahlen)
  const je = {};
  for (const fassung of FASSUNGEN) {
    const ts = Date.now();
    const a = await lade(fassung);
    check('[fb-oberflaeche] ' + fassung + ': App geladen, Test-Schnittstelle da, ohne Skriptfehler', !!a.w.__solo && a.errors.length === 0, a.errors.slice(0, 3));
    const umfang = (/var UMFANG = +["'](\w+)["']/.exec(a.html) || [])[1];
    check(fassung + ': richtige Fassung gebaut', fassung === 'pflege' ? !!a.w.__soloVariante && a.w.__soloVariante.variante === 'pflege' : !a.w.__soloVariante && umfang === fassung, umfang);
    const prefixe = new Set(Object.keys(a.I18N.de).map((k) => k.split('.')[0]).filter((p) => /^[a-z][a-zA-Z0-9]*$/.test(p)).concat(['t', 'h', 'n', 'lvl', 'schaetz', 'fehlt']));
    const roh = rohSchluessel(prefixe);
    // Gegenproben: die Prüfungen schlagen an
    check(fassung + ': Gegenprobe Rohschlüssel „t.kiz.xyz“ erkannt, Adresse „www.bmas.de“ und „z. B.“ nicht', roh('Siehe t.kiz.xyz hier').length === 1 && roh('www.bmas.de, z.B. so, 3.5 € bzw. arbeitsagentur.de/kiz').length === 0);
    check(fassung + ': Gegenprobe „undefined“, „NaN“, „{a}“ erkannt, normaler Satz nicht', KAPUTT.test('ca. undefined €') && KAPUTT.test('NaN €') && KAPUTT.test('ca. {a} im Monat') && !KAPUTT.test('ca. 240 € bis 340 € im Monat'));
    check(fassung + ': Gegenprobe Beträge gelesen', gleich(zahlen('ca. 1.240 € bis 2.340,50 € im Monat'), [1240, 2340.5]));
    const zus = {};
    for (const f of faelle) zus[f.id] = fallPruefen(a, fassung, f, D.rechentag, roh, false);
    // Gegenprobe am echten Bild: ein verfälschter Betrag in der Kopfzeile und eine fehlende Karte fallen auf
    {
      const f = faelle.find((x) => Object.keys(x.erwartet).some((id) => id !== 'pflegegrad' && x.erwartet[id].betrag != null && (x.fassungen[fassung] || []).includes(id)));
      if (f) {
        const z = zuApp(f.eingaben); a.w.__solo.set(Object.assign({ heute: D.rechentag }, z.s));
        const id = Object.keys(f.erwartet).find((x) => f.erwartet[x].betrag != null && f.fassungen[fassung].includes(x));
        const k = a.d.querySelector('#cards article.card[data-id="' + id + '"]');
        const r = (a.w.__soloVariante ? a.w.__soloVariante.filter(a.w.__solo.eval()) : a.w.__solo.eval()).results.find((x) => x.id === id);
        if (k && r && erwarteteZahlen(r, a.w.__solo.state()).length) {
          k.querySelector('.head2').textContent = 'ca. 9.999 € im Monat';
          const je1 = sollVergleich(f, [alsErgebnis(r, k)], D.rechentag);
          check(fassung + ': Gegenprobe verfälschter Betrag in der Karte fällt auf (' + f.id + ' ' + id + ')', !je1[id].ok && !gleich(zahlen(k.querySelector('.head2').textContent), erwarteteZahlen(r, a.w.__solo.state())));
        } else check(fassung + ': Gegenprobe Betrag: Karte mit Betrag gefunden (' + f.id + ' ' + id + ')', false);
      }
    }
    // Zweiter Durchlauf: Einfache Sprache an (Schalter in den Einstellungen)
    const knopf = a.d.getElementById('einfacheSpracheBtn');
    knopf.click(); await warte(20);
    check('[fb-oberflaeche] ' + fassung + ': Einfache Sprache eingeschaltet', knopf.getAttribute('aria-checked') === 'true');
    let anders = 0;
    for (const f of faelle) {
      const z2 = fallPruefen(a, fassung, f, D.rechentag, roh, true);
      const z1 = zus[f.id];
      if (z1._text !== z2._text) anders++;
      const diff = [...new Set(Object.keys(z1).concat(Object.keys(z2)))].filter((id) => id !== '_text' && z1[id] !== z2[id]);
      pruefe(f.id, fassung, 'einfach:gleich', diff.length === 0, 'In Einfacher Sprache andere Karten, Stufen oder Beträge: ' + diff.map((id) => id + ' ' + (z1[id] || '–') + ' / ' + (z2[id] || '–')).join('; '));
    }
    check('[fb-oberflaeche] ' + fassung + ': Einfache Sprache wirkt (andere Texte auf den Karten, mindestens die Hälfte der Fälle)', anders >= faelle.length / 2, anders + ' von ' + faelle.length);
    // Gegenprobe Sie-Form: ein Du-Satz in einer Karte fällt auf, die normalen Sie-Sätze nicht
    if (fassung === 'pflege') {
      const wurzel = [a.d.getElementById('cards')];
      const vorher = bloecke(wurzel, true).filter((x) => S.hatDu(x)).length;
      const p = a.d.createElement('p'); p.textContent = 'Prüfe deinen Bescheid genau.'; a.d.querySelector('#cards article.card .body').appendChild(p);
      check(fassung + ': Gegenprobe Du-Satz in einer Karte wird erkannt', vorher === 0 && bloecke(wurzel, true).filter((x) => S.hatDu(x)).length >= 1, vorher);
      p.remove();
    }
    knopf.click(); await warte(10);
    check(fassung + ': ohne Skriptfehler im ganzen Lauf', a.errors.length === 0, a.errors.slice(0, 3));
    a.schliessen();
    je[fassung] = Math.round((Date.now() - ts) / 100) / 10;
  }
  // Bekannter Fehler tritt nicht mehr auf (geprüft, nie fehlgeschlagen): Eintrag entfernen. Nie geprüft: nur bei Einzelfällen (--nur) still.
  for (const k of Object.keys(BEKANNT)) {
    if (!FASSUNGEN.includes(k.split('|')[1]) || bekanntGesehen.has(k)) continue;
    if (bekanntGeprueft.has(k)) { n++; rot++; console.log('FAIL [fb-oberflaeche] bekannter Fehler ' + k + ' tritt nicht mehr auf – Eintrag in BEKANNT entfernen'); } else if (!NUR) { n++; rot++; console.log('FAIL [fb-oberflaeche] BEKANNT-Eintrag ' + k + ' passt zu keiner Prüfung (Fall/Fassung/Prüfung umbenannt?)'); }
  }
  for (const b of BEKANNT_DU) {
    if (duGesehen.has(b)) gelb.push('Du-Anrede in SoLo Pflege & Rente „' + b.muster.source.slice(0, 60) + '“ – ' + b.wo + ' – Fälle: ' + [...duGesehen.get(b)].join(', '));
    else if (!NUR && FASSUNGEN.includes('pflege')) { n++; rot++; console.log('FAIL [fb-oberflaeche] bekannter Du-Text „' + b.muster.source + '“ kommt nicht mehr vor – Eintrag in BEKANNT_DU entfernen'); }
  }
  if (hinweise.length) { console.log('\nHinweise (nicht rot):'); [...new Set(hinweise)].forEach((x) => console.log('  - ' + x)); }
  if (gelb.length) { console.log('\nBekannte Fehler (gelb, nicht rot):'); gelb.forEach((x) => console.log('  - ' + x)); }
  const zeit = Math.round((Date.now() - t0) / 1000);
  console.log('\n' + (rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN' : '[fb-oberflaeche] Fallbibliothek durch die Oberfläche: ' + faelle.length + ' Fälle × ' + FASSUNGEN.length + ' Fassungen (' +
    FASSUNGEN.map((x) => x + ' ' + je[x] + ' s').join(', ') + '), je normal und in Einfacher Sprache, ' + n + ' Prüfungen bestanden') + (gelb.length ? ', ' + gelb.length + ' bekannte Fehler gelb' : '') + ' (' + zeit + ' s)');
  process.exit(rot ? 1 : 0);
})();
