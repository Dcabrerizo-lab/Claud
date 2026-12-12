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
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const R = require(path.join(ROOT, 'src', 'rules.js'));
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
  'nicht unwahrscheinlich': ['ja', 'vielleicht'], 'nicht wahrscheinlich': ['vielleicht', 'nein']
};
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
const txWert = (r, text, feld) => {
  const t = r.tx.find((x) => x[0] === text);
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
  if (soll.hoechstens != null) {
    const ist = s ? (s.b != null ? s.b : s.a) : null;
    if (ist == null) gruende.push('kein Betrag, erwartet höchstens ' + eur(soll.hoechstens));
    else if (ist > soll.hoechstens + tol) gruende.push('Betrag ' + betragText(s) + ', erwartet höchstens ' + eur(soll.hoechstens));
  }
  if (soll.bedarf != null) {
    const b = bedarfApp(r);
    if (b == null || Math.abs(b - soll.bedarf) > 1) gruende.push('Bedarf ' + (b == null ? 'fehlt' : eur(b)) + ', erwartet ' + eur(soll.bedarf) + ' (± 1 €, die App rundet auf ganze Euro)');
  }
  for (const w of soll.werte || []) {
    const v = txWert(r, w.text, w.feld);
    if (v == null || Math.abs(v - w.soll) > (w.toleranz || 0)) gruende.push(w.text + '.' + w.feld + ' ' + (v == null ? 'fehlt' : eur(v)) + ', erwartet ' + eur(w.soll));
  }
  for (const t of soll.ohneText || []) if (r.tx.some((x) => x[0] === t)) gruende.push('Text ' + t + ' darf nicht erscheinen');
  const teile = [WORT[r.level] || r.level];
  if (s) teile.push(betragText(s));
  for (const w of soll.werte || []) { const v = txWert(r, w.text, w.feld); if (v != null) teile.push(eur(v)); }
  if (soll.bedarf != null && bedarfApp(r) != null) teile.push('Bedarf ' + eur(bedarfApp(r)));
  return { ok: gruende.length === 0, gruende, app: teile.join(', ') };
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
  if (soll.hoechstens != null) t.push('höchstens ' + eur(soll.hoechstens));
  if (soll.bedarf != null) t.push('Bedarf ' + eur(soll.bedarf));
  for (const w of soll.werte || []) t.push(eur(w.soll));
  return t.join(', ');
};

// Alle Fälle in allen Fassungen. heute: Rechentag (Standard aus faelle.json, 2026.9 wie test/test-amtlich.js)
function pruefeAlle(opt) {
  const d = (opt && opt.daten) || daten();
  const heute = (opt && opt.heute) || d.rechentag;
  return d.faelle.map((f) => {
    const out = f.eingaben ? R.evaluate(Object.assign({ heute }, f.eingaben)) : { results: [] };
    const res = {};
    out.results.forEach((r) => { res[r.id] = r; });
    const je = {};
    for (const id of Object.keys(f.erwartet)) {
      if (id === 'pflegegrad') je[id] = f.pflegeGutachten ? vergleichePflegegrad(f.pflegeGutachten, f.erwartet[id]) : { ok: false, gruende: ['pflegeGutachten fehlt'], app: '–' };
      else je[id] = res[id] ? vergleiche(res[id], f.erwartet[id]) : { ok: false, gruende: ['Karte ' + id + ' fehlt im Ergebnis'], app: '–' };
      je[id].soll = sollText(id, f.erwartet[id]);
    }
    const fassungen = {};
    for (const fa of FASSUNGEN) {
      const soll = Object.keys(f.erwartet).filter((id) => sichtbar(fa, f.eingaben || {}, id));
      fassungen[fa] = { leistungen: soll, ok: soll.every((id) => je[id].ok) };
    }
    return { fall: f, je, fassungen, ok: Object.values(je).every((x) => x.ok) };
  });
}

module.exports = { pruefeAlle, daten, DATEI, ERLAUBT, FASSUNGEN, NAME, LEISTUNG, WORT, sichtbar, VK, UMFAENGE, ROOT };
