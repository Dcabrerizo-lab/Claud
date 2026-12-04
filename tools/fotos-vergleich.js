// Fototest: erkannten Text eines Fotos (bzw. aller Seiten eines Briefs) mit test/fotos/soll.json vergleichen.
// Dieselbe Auswertung, die die App benutzt (erweiterungen/brief-lesen.js: erkenne, vorschlag, lies, unterart, andere, fristFuer).
//  require('./fotos-vergleich.js').vergleiche(text, soll)  -> { werte, pruef: [{ name, ist, soll, status }], ok, leer, falsch }
//  node tools/fotos-vergleich.js <fotos-ergebnis.json>      -> Markdown-Bericht (für die Job-Zusammenfassung)
//  node tools/fotos-vergleich.js --texte <ordner>           -> Probelauf ohne Emulator: <ordner>/mNN/fN.txt bzw. s3.txt als „erkannter Text“
// Status: ok = wie erwartet, leer = nichts gelesen, falsch = anderer Wert gelesen. Nur Absturz oder fehlender Text machen den Lauf rot
// (tools/emulator-fotos.js); Abweichungen sind Befunde für die Verbesserung der Erkennung, kein Fehler.
'use strict';
const fs = require('fs');
const path = require('path');
const BriefLesen = require('../erweiterungen/brief-lesen.js');
const SOLL = require('../test/fotos/soll.json');
// Felder, die BriefLesen.lies nicht als Formularfeld liefert (nur zur Information in soll.json)
const NUR_INFO = ['hauptforderung', 'gesamtforderung', 'pflegegrad', 'pflegegeld', 'nachzahlung'];

function isoAusFrist(s) { const m = /(\d{1,2})\.(\d{1,2})\.(20\d{2})/.exec(String(s || '')); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null; }

function vergleiche(text, soll) {
  const t = String(text || '');
  const e = BriefLesen.erkenne(t), vs = BriefLesen.vorschlag(t, null), r = BriefLesen.lies(t, null, { foto: true }); // wie die App bei einem Foto (src/app.js, elQuelle.foto): strenge Regeln
  const fr = BriefLesen.fristFuer(t, vs.art);
  const werte = {
    zeichen: t.replace(/\s/g, '').length,
    art: e.art, vorschlag: vs.absender + '/' + vs.art, datum: r.datum || null,
    unterart: BriefLesen.unterart ? BriefLesen.unterart(t) : null,
    frist: fr ? fr.frist : null, felder: r.felder || {}
  };
  const pruef = [];
  const cmp = (name, ist, sollW) => {
    const status = ist == null || ist === '' ? 'leer' : JSON.stringify(ist) === JSON.stringify(sollW) ? 'ok' : 'falsch';
    pruef.push({ name, ist: ist == null ? null : ist, soll: sollW, status });
  };
  cmp('art', e.art === null ? 'null' : e.art, soll.art === null ? 'null' : soll.art);
  cmp('vorschlag', werte.vorschlag, soll.vorschlag.absender + '/' + soll.vorschlag.art);
  if (soll.datum != null) cmp('datum', werte.datum, soll.datum);
  if ('unterart' in soll) cmp('unterart', werte.unterart || 'null', soll.unterart || 'null');
  if (soll.mahnbescheid) cmp('mahnbescheid', BriefLesen.andere(t).mahnbescheid || null, true);
  if (['anh', 'mit', 'termin'].includes(soll.art) && soll.frist && soll.frist.ende) cmp('frist', isoAusFrist(werte.frist), soll.frist.ende);
  for (const [k, w] of Object.entries(soll.felder || {})) {
    if (NUR_INFO.includes(k)) continue;
    cmp(k, werte.felder[k] != null ? werte.felder[k] : r[k] != null ? r[k] : null, w);
  }
  // Beträge, die gelesen wurden, aber nicht erwartet sind: mögliche Falschwerte
  for (const [k, w] of Object.entries(werte.felder)) if (!(k in (soll.felder || {})) && typeof w === 'number') pruef.push({ name: k, ist: w, soll: null, status: 'falsch', extra: true });
  const z = { ok: 0, leer: 0, falsch: 0 }; pruef.forEach((p) => z[p.status]++);
  return { werte, pruef, ...z };
}

// Seiten eines Briefs für die Gesamtauswertung: je Seite das gerade Foto (sonst quer), wie ein Nutzer, der Seite für Seite fotografiert
function seitenFotos(nr) {
  const alle = SOLL.fotos.filter((f) => f.brief === nr), je = {};
  for (const f of alle) { const alt = je[f.seite]; const rang = (x) => (x.aufnahme === 'gerade' ? 0 : x.aufnahme === 'quer' ? 1 : 2); if (!alt || rang(f) < rang(alt)) je[f.seite] = f; }
  return Object.keys(je).sort().map((s) => je[s]);
}

// texte: { 'm01/f1.jpg': 'erkannter Text', ... } -> Auswertung je Foto und je Brief
function auswerten(texte) {
  const briefSoll = Object.fromEntries(SOLL.briefe.map((b) => [b.nr, b.soll]));
  const fotos = SOLL.fotos.map((f) => ({ ...f, ...vergleiche(texte[f.datei] || '', briefSoll[f.brief]) }));
  // gegenüber dem geraden Foto derselben Seite: Prüfpunkte, die dort ok waren und hier nicht
  for (const f of fotos) {
    if (f.aufnahme === 'gerade') continue;
    const g = fotos.find((x) => x.brief === f.brief && x.seite === f.seite && x.aufnahme === 'gerade');
    if (!g) continue;
    const okG = new Set(g.pruef.filter((p) => p.status === 'ok').map((p) => p.name));
    f.verlorenGegenGerade = f.pruef.filter((p) => okG.has(p.name) && p.status !== 'ok').map((p) => p.name);
  }
  const briefe = SOLL.briefe.map((b) => {
    const seiten = seitenFotos(b.nr);
    return { nr: b.nr, titel: b.titel, fotos: seiten.map((f) => f.datei), ...vergleiche(seiten.map((f) => texte[f.datei] || '').join('\n'), b.soll) };
  });
  return { fotos, briefe };
}

const kurz = (v) => (v == null ? '–' : String(v).replace(/\|/g, '/').replace(/\s+/g, ' ').slice(0, 60));
const fehlerListe = (pr) => pr.filter((p) => p.status !== 'ok').map((p) => p.name + (p.status === 'leer' ? ' leer' : p.extra ? ' EXTRA ' + kurz(p.ist) : ' FALSCH ' + kurz(p.ist))).join('; ') || '–';

function bericht(erg, titel) {
  const a = erg.auswertung, z = [];
  z.push('## ' + (titel || 'Fototest (ML Kit)'), '');
  if (erg.geraet) z.push('Gerät: ' + erg.geraet + (erg.weg ? ' · Weg: ' + erg.weg : ''), '');
  const s = { ok: 0, leer: 0, falsch: 0 }; a.briefe.forEach((b) => { s.ok += b.ok; s.leer += b.leer; s.falsch += b.falsch; });
  z.push(`**Je Brief (alle Seiten, je Seite das gerade Foto):** ok ${s.ok} · leer ${s.leer} · falsch ${s.falsch}`, '');
  z.push('| Brief | Art | Vorschlag | Datum | Frist (gelesen) | Felder ok/erwartet | ok | leer | falsch | Abweichungen |', '|---|---|---|---|---|---|---|---|---|---|');
  for (const b of a.briefe) {
    const fe = b.pruef.filter((p) => !['art', 'vorschlag', 'datum', 'unterart', 'mahnbescheid', 'frist'].includes(p.name) && !p.extra);
    z.push(`| ${b.nr} | ${kurz(b.werte.art)} | ${kurz(b.werte.vorschlag)} | ${kurz(b.werte.datum)} | ${kurz(b.werte.frist)} | ${fe.filter((p) => p.status === 'ok').length}/${fe.length} | ${b.ok} | ${b.leer} | ${b.falsch} | ${fehlerListe(b.pruef)} |`);
  }
  z.push('', '**Je Foto:**', '', '| Foto | Seite | Aufnahme | Zeichen | Art | Vorschlag | Datum | ok | leer | falsch | schlechter als gerade | App zeigt |', '|---|---|---|---|---|---|---|---|---|---|---|---|');
  for (const f of a.fotos) {
    const roh = (erg.fotos || []).find((x) => x.datei === f.datei) || {};
    z.push(`| ${f.datei} | ${f.seite} | ${f.aufnahme} | ${f.werte.zeichen} | ${kurz(f.werte.art)} | ${kurz(f.werte.vorschlag)} | ${kurz(f.werte.datum)} | ${f.ok} | ${f.leer} | ${f.falsch} | ${f.verlorenGegenGerade ? (f.verlorenGegenGerade.join(', ') || '–') : ''} | ${kurz(roh.appZeigt || roh.fehler)} |`);
  }
  z.push('', '„leer“ beim einzelnen Foto heißt oft nur: der Wert steht auf einer anderen Seite. Rot wird der Lauf nur bei Absturz oder fehlendem Text.');
  return z.join('\n');
}

module.exports = { vergleiche, auswerten, bericht, SOLL };

if (require.main === module) {
  const a = process.argv.slice(2);
  if (a[0] === '--texte') {
    const texte = {};
    for (const f of SOLL.fotos) { const p = path.join(a[1], f.datei.replace(/\.jpg$/, '.txt')); if (fs.existsSync(p)) texte[f.datei] = fs.readFileSync(p, 'utf8'); }
    const erg = { geraet: 'Probelauf mit Texten aus ' + a[1], fotos: [], auswertung: auswerten(texte) };
    console.log(bericht(erg, 'Fototest (Probelauf ohne Emulator)'));
  } else if (a[0]) {
    console.log(bericht(JSON.parse(fs.readFileSync(a[0], 'utf8'))));
  } else { console.log('Aufruf: node tools/fotos-vergleich.js <fotos-ergebnis.json> | --texte <ordner>'); process.exit(2); }
}
