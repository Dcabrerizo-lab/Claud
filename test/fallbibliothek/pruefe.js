// Fallbibliothek (Fahrplan 1e): rechnet jeden Fall aus test/fallbibliothek/faelle.json mit der App und vergleicht mit dem Sollwert aus dem Beleg.
// Gemeinsam genutzt von test/test-fallbibliothek.js (Test) und tools/fallbibliothek-liste.js (Freigabeliste docs/FALLBIBLIOTHEK.md).
// Läuft ohne Internet. Sollwerte kommen nur aus den Belegen in faelle.json, nie aus der App.
//
// Fassungen (geprüft 12.12.2026):
//  - Alle drei Fassungen rechnen mit derselben Datei src/rules.js (dort kein UMFANG/VARIANTE). Unterschiede gibt es nur in der Anzeige:
//  - Start-Version (UMFANG=start, scripts/build.js UMFAENGE.start.aus) blendet nur die Bereiche „Geld und Schulden“ und „Ich ziehe aus“ aus,
//    keine Leistungskarte -> gleiche Karten wie die Vollversion.
//  - SoLo Pflege & Rente (VARIANTE=pflege) zeigt nur die Karten aus src/app.js VAR_KARTEN, mit Kindern unter 25 (oder Kind mit Behinderung
//    vor 25) zusätzlich VAR_KARTEN_KINDER (varKarten/varFilter). Kinderzuschlag, Bildung und Teilhabe, Grundsicherungsgeld usw. fehlen dort.
//  - Die Pflege-Einschätzung (Pflegegrad aus erweiterungen/pflege.js) gibt es in allen drei Fassungen (Pseudo-Leistung „pflegegrad“).
//  - Fragen nur in SoLo Pflege & Rente (pflegeOrt, emDauer, paarAlter): Fall in Start/Voll nicht eingebbar -> dort keine Leistung (12.12.2026).
// Prüfarten je Sollwert: einstufung (auch „schon vorhanden“), betrag/vergleich, betragVon, spanne, hoechstens, bedarf (genau), werte, ohneText,
// mitText. Rechentag je Fall ("rechentag"), Grenzfälle mit grenzwert/pruefFeld (grenzPruefung), bekannterFehler eng (bekanntPasst).
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const R0 = require(path.join(ROOT, 'src', 'rules.js'));
const Pflege = require(path.join(ROOT, 'erweiterungen', 'pflege.js'));
const { UMFAENGE } = require(path.join(ROOT, 'scripts', 'build.js'));

const DATEI = path.join(__dirname, 'faelle.json');
// Fälle: faelle.json (Grunddatei mit heute/Toleranzen) plus alle faelle-*.json (je Bereich, gleiche Form { faelle: [...] }).
const daten = () => {
  const d = JSON.parse(fs.readFileSync(DATEI, 'utf8'));
  fs.readdirSync(__dirname).filter((f) => /^faelle-[a-z0-9-]+\.json$/.test(f)).sort().forEach((f) => {
    const z = JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8'));
    (z.faelle || []).forEach((x) => { x.datei = f; d.faelle.push(x); });
  });
  return d;
};

// Einstufung der App (level) in Worten wie in der App
const WORT = { ja: 'wahrscheinlich', vielleicht: 'möglich', nein: 'unwahrscheinlich', na: 'schon vorhanden' };
// Erlaubte Sollwerte und welche App-Stufen sie zulassen („nicht …“: amtliche Rechner sagen nur ja/nein, die App darf dann „möglich“ sagen)
const ERLAUBT = {
  wahrscheinlich: ['ja'], 'möglich': ['vielleicht'], unwahrscheinlich: ['nein'],
  'nicht unwahrscheinlich': ['ja', 'vielleicht'], 'nicht wahrscheinlich': ['vielleicht', 'nein'],
  // „schon vorhanden“: die Leistung wird schon bezogen (Angabe „bezug“), die App zeigt sie als vorhanden (level na)
  'schon vorhanden': ['na']
};
// Fragen, die es nur in SoLo Pflege & Rente gibt (VAR_ZUSATZ in src/app.js): Ein Fall mit diesen Angaben ist in Start- und Vollversion
// nicht eingebbar und gilt dort nicht (Markierung "fassungen" leer für start/voll).
const NUR_PFLEGE = ['pflegeOrt', 'emDauer', 'paarAlter'];
const nurPflegeAngaben = (e) => NUR_PFLEGE.filter((k) => e && e[k] !== undefined && e[k] !== '' && e[k] !== null);
const FASSUNGEN = ['start', 'voll', 'pflege'];
const NAME = { start: 'Start-Version', voll: 'Vollversion', pflege: 'SoLo Pflege & Rente' };
const LEISTUNG = {
  wohngeld: 'Wohngeld', kiz: 'Kinderzuschlag', but: 'Bildung und Teilhabe', ggeld: 'Grundsicherungsgeld', uvg: 'Unterhaltsvorschuss',
  gsa: 'Grundsicherung im Alter', pflege: 'Pflegegeld', lpg: 'Landespflegegeld', asylblg: 'Asylbewerberleistungen', pflegegrad: 'Pflegegrad',
  kindergeld: 'Kindergeld', wbs: 'Wohnberechtigungsschein', rundfunk: 'Rundfunkbeitrag-Befreiung', hlu: 'Hilfe zum Lebensunterhalt', bafoeg: 'BAföG',
  alg1: 'Arbeitslosengeld', krankengeld: 'Krankengeld', elterngeld: 'Elterngeld', mutter: 'Mutterschaftsgeld', kkg: 'Kinderkrankengeld',
  hzp: 'Hilfe zur Pflege', kgBeh: 'Kindergeld für erwachsene Kinder mit Behinderung', emrente: 'Erwerbsminderungsrente', srente: 'Schwerbehinderten-Altersrente',
  eingl: 'Eingliederungshilfe', pausch: 'Behinderten-Pauschbetrag', ausweis: 'Schwerbehindertenausweis', blindengeld: 'Blindengeld', blh: 'Blindenhilfe',
  pflegeplus: 'Pflege: weitere Leistungen', arbeit: 'Hilfen zur Arbeit', zuzahl: 'Zuzahlungsbefreiung', bab: 'Berufsausbildungsbeihilfe'
};

// Karten der Pflege-Variante aus src/app.js lesen (eine Quelle mit der App; ändert sich die Liste, ändern sich die Erwartungen je Fassung)
function variantenKarten() {
  const app = fs.readFileSync(path.join(ROOT, 'src', 'app.js'), 'utf8');
  const liste = (name) => {
    const m = new RegExp('var ' + name + ' = (\\[[^\\]]*\\]);').exec(app);
    if (!m) throw new Error('src/app.js: ' + name + ' nicht gefunden (Fallbibliothek liest die Karten der Pflege-Variante von dort)');
    return JSON.parse(m[1].replace(/'/g, '"'));
  };
  return { karten: liste('VAR_KARTEN'), kinder: liste('VAR_KARTEN_KINDER') };
}
const VK = variantenKarten();

// Welche Leistungen zeigt eine Fassung bei diesen Eingaben?
function sichtbar(fassung, e, id) {
  if (fassung !== 'pflege' && nurPflegeAngaben(e).length) return false; // in Start/Voll nicht eingebbar
  if (id === 'pflegegrad') return true;
  if (fassung !== 'pflege') return true; // Start und Voll: alle Leistungskarten (UMFANG blendet nur Bereiche aus, siehe Kopf)
  const mitKindern = (Number(e.kids) || 0) + (Number(e.young) || 0) > 0 || e.bhPerson === 'erwVor25';
  return VK.karten.includes(id) || (mitKindern && VK.kinder.includes(id));
}

// Betrag der App (Schätzung) aus den Texten der Karte
function betragApp(r) {
  const t = r.tx.find((x) => /^schaetz\./.test(x[0]));
  if (!t) return null;
  const p = t[1];
  return { art: t[0].slice(8), a: p.a ? p.a.eur : null, b: p.b ? p.b.eur : null };
}
const eur = (x) => (Math.round(x * 100) / 100).toLocaleString('de-DE', { maximumFractionDigits: 2 }) + ' €';
const betragText = (s) => !s ? '' : s.art === 'spanne' ? eur(s.a).replace(' €', '') + '–' + eur(s.b) : s.art === 'bis' ? 'bis ' + eur(s.b) : s.art === 'mind' ? 'mindestens ' + eur(s.a) : 'etwa ' + eur(s.a);
// nr: n-tes Vorkommen des Textschlüssels (1 = erstes, Standard), z. B. die zweite WBS-Stufe (wbs.stufe, nr 2; seit 12.12.2026)
const txEintrag = (r, text, nr) => r.tx.filter((x) => x[0] === text)[(nr || 1) - 1];
const txWert = (r, text, feld, nr) => {
  const t = txEintrag(r, text, nr);
  if (!t || !t[1] || t[1][feld] == null) return null;
  const v = t[1][feld];
  return typeof v === 'object' ? v.eur : v;
};
const bedarfApp = (r) => { const t = r.tx.find((x) => x[1] && x[1].bedarf && typeof x[1].bedarf.eur === 'number'); return t ? t[1].bedarf.eur : null; };

// Eine Leistung vergleichen. Rückgabe: { ok, gruende: [], app: 'Text' }
function vergleiche(r, soll) {
  const gruende = [];
  const s = betragApp(r);
  if (soll.einstufung && !ERLAUBT[soll.einstufung].includes(r.level)) gruende.push('Einstufung ' + (WORT[r.level] || r.level) + ', erwartet ' + soll.einstufung);
  const tol = soll.toleranz || 0;
  if (soll.betrag != null) {
    const ref = soll.rundung ? Math.round(soll.betrag / soll.rundung) * soll.rundung : soll.betrag;
    if (!s) {
      const neinErlaubt = soll.einstufung && ERLAUBT[soll.einstufung].includes('nein');
      if (!soll.betragOptional && !(neinErlaubt && r.level === 'nein')) gruende.push('kein Betrag, erwartet ' + eur(soll.betrag));
    } else if (soll.vergleich === 'obere') {
      const ist = s.b != null ? s.b : s.a;
      if (Math.abs(ist - ref) > tol) gruende.push('Betrag (obere Grenze) ' + eur(ist) + ', erwartet ' + eur(soll.betrag) + ' ± ' + eur(tol));
    } else {
      const lo = s.a != null ? s.a : -Infinity, hi = s.b != null ? s.b : s.art === 'mind' ? Infinity : s.a;
      if (ref < lo - tol || ref > hi + tol) gruende.push('Betrag ' + betragText(s) + ', erwartet ' + eur(soll.betrag) + ' ± ' + eur(tol));
    }
  }
  // Untere Grenze der angezeigten Spanne (bisher nur obere): betragVon (Zahl) oder spanne { von, bis }
  if (soll.betragVon != null) {
    const ref = soll.rundung ? Math.round(soll.betragVon / soll.rundung) * soll.rundung : soll.betragVon;
    const ist = s ? s.a : null;
    if (ist == null) gruende.push('keine untere Grenze, erwartet ' + eur(soll.betragVon));
    else if (Math.abs(ist - ref) > tol) gruende.push('Betrag (untere Grenze) ' + eur(ist) + ', erwartet ' + eur(soll.betragVon) + ' ± ' + eur(tol));
  }
  if (soll.spanne) {
    const rd = (x) => soll.rundung ? Math.round(x / soll.rundung) * soll.rundung : x;
    if (!s || s.art !== 'spanne') gruende.push('keine Spanne (' + (s ? betragText(s) : 'kein Betrag') + '), erwartet ' + eur(soll.spanne.von) + '–' + eur(soll.spanne.bis));
    else if (Math.abs(s.a - rd(soll.spanne.von)) > tol || Math.abs(s.b - rd(soll.spanne.bis)) > tol) gruende.push('Spanne ' + betragText(s) + ', erwartet ' + eur(soll.spanne.von) + '–' + eur(soll.spanne.bis) + ' ± ' + eur(tol));
  }
  if (soll.hoechstens != null) {
    const ist = s ? (s.b != null ? s.b : s.a) : null;
    if (ist == null) gruende.push('kein Betrag, erwartet höchstens ' + eur(soll.hoechstens));
    else if (ist > soll.hoechstens + tol) gruende.push('Betrag ' + betragText(s) + ', erwartet höchstens ' + eur(soll.hoechstens));
  }
  if (soll.bedarf != null) {
    const b = bedarfApp(r);
    // Bedarf genau (Regelbedarfe und Kosten der Unterkunft sind ganze Euro bzw. genau bekannt); Abweichung nur mit bedarfToleranz + Grund
    const bt = soll.bedarfToleranz || 0;
    if (b == null || Math.abs(b - soll.bedarf) > bt) gruende.push('Bedarf ' + (b == null ? 'fehlt' : eur(b)) + ', erwartet ' + eur(soll.bedarf) + (bt ? ' ± ' + eur(bt) : ' genau'));
  }
  for (const w of soll.werte || []) {
    const v = txWert(r, w.text, w.feld, w.nr);
    if (v == null || Math.abs(v - w.soll) > (w.toleranz || 0)) gruende.push(w.text + (w.nr ? '[' + w.nr + ']' : '') + '.' + w.feld + ' ' + (v == null ? 'fehlt' : eur(v)) + ', erwartet ' + eur(w.soll));
  }
  for (const t of soll.ohneText || []) if (r.tx.some((x) => x[0] === t)) gruende.push('Text ' + t + ' darf nicht erscheinen');
  // Gegenstück: dieser Hinweis (Textschlüssel der Karte, z. B. "kiz.ae7") muss erscheinen
  for (const t of soll.mitText || []) if (!r.tx.some((x) => x[0] === t)) gruende.push('Text ' + t + ' fehlt');
  const teile = [WORT[r.level] || r.level];
  if (s) teile.push(betragText(s));
  for (const w of soll.werte || []) { const v = txWert(r, w.text, w.feld, w.nr); if (v != null) teile.push(eur(v)); }
  if (soll.bedarf != null && bedarfApp(r) != null) teile.push('Bedarf ' + eur(bedarfApp(r)));
  return { ok: gruende.length === 0, gruende, app: teile.join(', '), ist: { level: r.level, betrag: s ? (s.b != null ? s.b : s.a) : null } };
}

// Bekannter Fehler eines Falls. Neues Format (eng): { leistung, beschreibung, ist: { einstufung: "wahrscheinlich" } oder { betrag: 1930, toleranz: 10 } }
// – nur genau diese Abweichung dieser Leistung ist „bekannt“ (gelb), jede andere bleibt rot. Altes Format (Text) gilt übergangsweise für den ganzen Fall.
const bfText = (f) => !f.bekannterFehler ? '' : typeof f.bekannterFehler === 'string' ? f.bekannterFehler : f.bekannterFehler.beschreibung || '';
function bekanntPasst(f, id, v) {
  const bf = f.bekannterFehler;
  if (!bf) return false;
  if (typeof bf === 'string') return true;
  if (bf.leistung !== id || !v || v.ok || !v.ist) return false;
  const ist = bf.ist || {};
  if (ist.einstufung && !(ERLAUBT[ist.einstufung] || []).includes(v.ist.level)) return false;
  if (ist.betrag != null && !(v.ist.betrag != null && Math.abs(v.ist.betrag - ist.betrag) <= (ist.toleranz || 0))) return false;
  return !!(ist.einstufung || ist.betrag != null);
}

function vergleichePflegegrad(g, soll) {
  const r = Pflege.rechne(g);
  const gruende = [];
  if (r.pg !== soll.pflegegrad) gruende.push('Pflegegrad ' + r.pg + ', erwartet ' + soll.pflegegrad);
  if (soll.punkte != null && r.gesamt !== soll.punkte) gruende.push('Punkte ' + r.gesamt + ', erwartet ' + soll.punkte);
  return { ok: gruende.length === 0, gruende, app: 'Pflegegrad ' + r.pg + ' (' + String(r.gesamt).replace('.', ',') + ' Punkte)' };
}

const sollText = (id, soll) => {
  if (id === 'pflegegrad') return 'Pflegegrad ' + soll.pflegegrad + (soll.punkte != null ? ' (' + String(soll.punkte).replace('.', ',') + ' Punkte)' : '');
  const t = [];
  if (soll.einstufung) t.push(soll.einstufung);
  if (soll.betrag != null) t.push((soll.betrag < 10 && soll.betragOptional ? 'amtlich ' : 'etwa ') + eur(soll.betrag) + (soll.toleranz ? ' (± ' + eur(soll.toleranz) + ')' : ''));
  if (soll.betragVon != null) t.push('ab ' + eur(soll.betragVon));
  if (soll.spanne) t.push(eur(soll.spanne.von).replace(' €', '') + '–' + eur(soll.spanne.bis));
  if (soll.hoechstens != null) t.push('höchstens ' + eur(soll.hoechstens));
  if (soll.bedarf != null) t.push('Bedarf ' + eur(soll.bedarf));
  for (const w of soll.werte || []) t.push(eur(w.soll));
  for (const x of soll.mitText || []) t.push('Hinweis ' + x);
  return t.join(', ');
};

// Alle Fälle in allen Fassungen. Rechentag: je Fall "rechentag" (z. B. 2027.05 für den Jahreswechsel), sonst aus faelle.json (2026.9 wie
// test/test-amtlich.js). opt.R: andere Fassung der Rechenregeln (Mutationsmessung im selben Prozess, tools/fallbibliothek-abdeckung.js).
const rechentagVon = (f, d, opt) => (f.rechentag != null ? f.rechentag : (opt && opt.heute) || d.rechentag);
function pruefeAlle(opt) {
  const d = (opt && opt.daten) || daten();
  const R = (opt && opt.R) || R0;
  return d.faelle.map((f) => {
    const heute = rechentagVon(f, d, opt);
    let out;
    try { out = f.eingaben ? R.evaluate(Object.assign({ heute }, f.eingaben)) : { results: [] }; }
    catch (e) { out = { results: [], fehler: String(e && e.message || e) }; }
    const res = {};
    out.results.forEach((r) => { res[r.id] = r; });
    const je = {};
    for (const id of Object.keys(f.erwartet)) {
      if (id === 'pflegegrad') je[id] = f.pflegeGutachten ? vergleichePflegegrad(f.pflegeGutachten, f.erwartet[id]) : { ok: false, gruende: ['pflegeGutachten fehlt'], app: '–' };
      else if (out.fehler) je[id] = { ok: false, gruende: ['Rechnung bricht ab: ' + out.fehler], app: '–' };
      else je[id] = res[id] ? vergleiche(res[id], f.erwartet[id]) : { ok: false, gruende: ['Karte ' + id + ' fehlt im Ergebnis'], app: '–' };
      je[id].soll = sollText(id, f.erwartet[id]);
    }
    const fassungen = {};
    for (const fa of FASSUNGEN) {
      const soll = Object.keys(f.erwartet).filter((id) => sichtbar(fa, f.eingaben || {}, id));
      fassungen[fa] = { leistungen: soll, ok: soll.every((id) => je[id].ok) };
    }
    return { fall: f, je, fassungen, heute, ok: Object.values(je).every((x) => x.ok) };
  });
}

// ---------- Grenzen: liegt der Eingabewert wirklich knapp an der Grenze? ----------
// Je Grenzangabe (Feld "grenze"/"seite" des Falls oder Einträge in "grenzen"): "grenzwert" (Zahl aus dem Gesetz, in der Einheit des
// Prüffelds), "pruefFeld" (Pfad im Fall, z. B. "eingaben.vermoegen", "eingaben.einkommen.0.b", "erwartet.pflegegrad.punkte") oder
// "pruefWert" + "pruefRechnung" (abgeleiteter Wert, Rechnung in Worten), "schritt" (Standard 1; größer nur mit "schrittGrund").
// Seite: unter = höchstens auf der Grenze und höchstens einen Schritt darunter; über = mindestens auf der Grenze und höchstens einen Schritt
// darüber; auf = genau darauf. (Ob „genau darauf“ noch darunter oder schon darüber zählt, sagt das Gesetz – das steht in "seite".)
// Grenzen ohne Zahl (Auswahlfrage, z. B. „unter 3 Stunden“): "grenzArt": "Auswahl" und "pruefFeld" (die Frage); geprüft wird nur, dass sie beantwortet ist.
const SEITE_NORM = { unter: 'unter', unterhalb: 'unter', darunter: 'unter', 'knapp unter': 'unter', auf: 'auf', genau: 'auf', 'genau auf': 'auf', an: 'auf',
  'über': 'ueber', ueber: 'ueber', oberhalb: 'ueber', 'darüber': 'ueber', 'knapp über': 'ueber' };
function grenzAngaben(f) {
  const liste = [];
  const FELDER = ['grenzwert', 'pruefFeld', 'pruefWert', 'pruefRechnung', 'schritt', 'schrittGrund', 'grenzArt', 'knapp', 'knappGrund'];
  if (typeof f.grenze === 'string') { const g = { grenze: f.grenze, seite: f.seite }; FELDER.forEach((k) => { if (f[k] !== undefined) g[k] = f[k]; }); liste.push(g); }
  for (const g of Array.isArray(f.grenzen) ? f.grenzen : []) if (g && typeof g.grenze === 'string') liste.push(g);
  return liste;
}
// Pfad im Fall: Punkte trennen ("eingaben.einkommen.0.b"), bei Schlüsseln mit Punkt Schrägstriche ("pflegeGutachten/m5/5.1/tag").
// Sonderfeld "alterImJahr": Alter, das die Person im Jahr des Rechentags erreicht (Jahr des Rechentags − eingaben.gebJahr).
const pfadWert = (f, pfad, rechentag) => {
  if (pfad === 'alterImJahr') return f.eingaben && f.eingaben.gebJahr ? Math.floor(f.rechentag != null ? f.rechentag : rechentag) - Number(f.eingaben.gebJahr) : undefined;
  const p = String(pfad || '');
  return p.split(p.includes('/') ? '/' : '.').reduce((o, k) => (o == null ? undefined : o[k]), f);
};
// "knapp": false (mit "knappGrund"): Fall liegt bewusst weit weg von der Grenze (z. B. „weit über dem Höchstbetrag“); geprüft wird dann nur die Seite.
function grenzPruefung(f, rechentagStandard) {
  const rt = rechentagStandard || 2026.9;
  const probleme = [];
  for (const g of grenzAngaben(f)) {
    const wo = 'Grenze „' + g.grenze + '“: ';
    const seite = SEITE_NORM[String(g.seite || '').trim().toLowerCase()];
    if (!seite) { probleme.push(wo + 'Seite „' + g.seite + '“ unbekannt'); continue; }
    if (g.grenzArt === 'Auswahl') {
      const v = pfadWert(f, g.pruefFeld, rt);
      if (!g.pruefFeld || v === undefined || v === '') probleme.push(wo + 'Auswahlgrenze ohne beantwortetes pruefFeld (' + g.pruefFeld + ')');
      continue;
    }
    if (typeof g.grenzwert !== 'number') { probleme.push(wo + 'grenzwert (Zahl aus dem Gesetz) fehlt'); continue; }
    let v;
    if (g.pruefFeld) v = Number(pfadWert(f, g.pruefFeld, rt));
    else if (typeof g.pruefWert === 'number') {
      v = g.pruefWert;
      if (!(typeof g.pruefRechnung === 'string' && g.pruefRechnung.length > 15)) probleme.push(wo + 'pruefWert ohne pruefRechnung');
    } else { probleme.push(wo + 'pruefFeld oder pruefWert fehlt'); continue; }
    if (!Number.isFinite(v)) { probleme.push(wo + 'pruefFeld ' + g.pruefFeld + ' ist keine Zahl'); continue; }
    const schritt = g.schritt != null ? g.schritt : 1;
    if (schritt > 1 && !(typeof g.schrittGrund === 'string' && g.schrittGrund.length > 15)) probleme.push(wo + 'Schritt ' + schritt + ' ohne schrittGrund');
    const eps = 1e-9;
    const weit = g.knapp === false;
    if (weit && !(typeof g.knappGrund === 'string' && g.knappGrund.length > 15)) probleme.push(wo + 'knapp: false ohne knappGrund');
    const ok = seite === 'auf' ? Math.abs(v - g.grenzwert) < eps
      : seite === 'unter' ? v <= g.grenzwert + eps && (weit || v >= g.grenzwert - schritt - eps)
        : v >= g.grenzwert - eps && (weit || v <= g.grenzwert + schritt + eps);
    if (!ok) probleme.push(wo + (g.pruefFeld || 'pruefWert') + ' = ' + v + ' liegt nicht ' + (weit ? '' : 'knapp ') + (seite === 'auf' ? 'auf' : seite === 'unter' ? 'unter' : 'über') + ' ' + g.grenzwert + ' (Schritt ' + schritt + ')');
  }
  return probleme;
}

module.exports = { pruefeAlle, daten, DATEI, ERLAUBT, FASSUNGEN, NAME, LEISTUNG, WORT, sichtbar, VK, UMFAENGE, ROOT, NUR_PFLEGE, nurPflegeAngaben, grenzAngaben, grenzPruefung, pfadWert, rechentagVon, R: R0, bfText, bekanntPasst, txEintrag };
