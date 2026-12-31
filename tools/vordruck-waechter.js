#!/usr/bin/env node
// Vordruck-Wächter (Wunsch David 25.12.2026: „man muss überprüfen, ob es neue Anträge gibt“). Workflow .github/workflows/vordruck-waechter.yml, Doku docs/PRUEFUNGEN.md.
// Lädt jeden amtlichen Vordruck, den SoLo ausfüllt, und vergleicht: Felder (Fingerabdruck wie in der App), Text je Seite, Link auf der amtlichen Seite.
// Adressen und Fassungen liest das Werkzeug dort, wo die App sie liest; tools/vordruck-seiten.json ergänzt nur die amtliche Seite.
// Die PDFs bleiben im Arbeitsspeicher, nie ins Repo. Sperren (403, Zeitlimit) werden gemeldet, nicht umgangen.
//
// Aufruf (pdf.js und pdf-lib aus app/node_modules: cd app && npm ci --ignore-scripts, oder PDFJS=<pdfjs-dist> und PDFLIB_PFAD):
//   node tools/vordruck-waechter.js --liste                             nur auflisten, ohne Netz
//   node tools/vordruck-waechter.js [--nur ID,ID] [--bericht datei.md] [--json datei.json] [--stand-neu datei.json]
//   node tools/vordruck-waechter.js --dateien <Ordner> --stand-neu datei.json   Feldlisten aus örtlichen Originalen ergänzen, ohne Netz
// Vergleichsstand docs/vordruck-stand.json: nur übernehmen, nachdem die Befunde abgearbeitet sind.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const src = (n) => require(path.join(ROOT, 'src', n));
const STAND = path.join(ROOT, 'docs', 'vordruck-stand.json');
const KENNUNG = 'Mozilla/5.0 (compatible; SoLo-Vordruck-Waechter/1.0; Projekt Sozialleistungslotse, woechentliche Pruefung)';
const ZEITLIMIT = 45000, PAUSE = 2000, ZWEITER = 60000, MAX = 40 * 1024 * 1024;
const ANTRAG = { ggeld: 'Grundsicherungsgeld', KG: 'Kindergeld', KIZ: 'Kinderzuschlag', KIZ1K: 'Kinderzuschlag', EG: 'Elterngeld', BAF: 'BAföG', WG: 'Wohngeld', WBS: 'Wohnberechtigungsschein', UVG: 'Unterhaltsvorschuss', BUT: 'Bildung und Teilhabe', SGB12: 'Sozialhilfe', SB: 'Schwerbehindertenausweis', LPG: 'Landespflegegeld', BH: 'Beratungshilfe', PKH: 'Prozesskostenhilfe', VAEM: 'Änderung beim Jobcenter' };
const RECHENTEIL = { ggeld: 'src/pdf-ausfuellen.js', KG: 'src/kindergeld-antrag.js', KIZ: 'src/kinderzuschlag-antrag.js', KIZ1K: 'src/kizkurz-antrag.js', EG: 'src/elterngeld-antrag.js', BAF: 'src/bafoeg-antrag.js', WG: 'src/wohngeld-felder.js', WBS: 'src/wbs-felder.js', UVG: 'src/uvg-antrag.js', BUT: 'src/but-antrag.js', SGB12: 'src/sozialhilfe-antrag.js', SB: 'src/ausweis-antrag.js', LPG: 'src/lpg-antrag.js', BH: 'src/recht-antrag.js', PKH: 'src/recht-antrag.js', VAEM: 'src/jcmeldung-antrag.js' };
const gruppe = (k) => Object.keys(ANTRAG).filter((g) => k.startsWith(g)).sort((a, b) => b.length - a.length)[0] || '';

// ---------------------------------------------------------------- Liste (eine Quelle: die App)
// Beratungs- und Prozesskostenhilfe sind in der App noch ausgeschaltet (GERICHT, Anwaltsprüfung). Überwacht werden sie trotzdem, sonst wären sie beim Einschalten vielleicht veraltet
function dateien() { return new Function(fs.readFileSync(path.join(ROOT, 'src', 'antragsweg-app.js'), 'utf8').replace('var GERICHT = false;', 'var GERICHT = true;') + '\nreturn AntragswegApp.DATEIEN;')(); }
// Alle Fassungen aller Rechenteile: jede Datei in src/, die eine Liste FASSUNGEN mit Fingerabdruck ausgibt (neue Rechenteile fallen so auf)
function fassungen() {
  const aus = [];
  for (const n of fs.readdirSync(path.join(ROOT, 'src')).filter((x) => /(-antrag|-felder|-anlagen|pdf-ausfuellen)\.js$/.test(x))) {
    const M = src(n); for (const f of M.FASSUNGEN || []) aus.push({ f, id: f.id, datei: 'src/' + n, bogen: f.antrag === 'ggeld' });
  }
  return aus;
}
// Welche Fassungen passen zu einem Kürzel aus DATEIEN? (gleiche Regel wie kuerzel() in src/antragsweg-app.js)
function passend(k, alle) {
  const g = gruppe(k), rest = k.replace(/^[^-]+-/, '');
  return alle.filter((x) => !x.bogen && x.datei === RECHENTEIL[g] && (g === 'WG' ? x.f.laender.includes(rest) && (x.f.art === 'LAST') === /^WGL-/.test(k) : g === 'WBS' || g === 'SGB12' ? x.f.art === rest : g === 'BUT' || g === 'UVG' ? true : x.f.art === k));
}
function liste() {
  const alle = fassungen(), Q = src('ausfuellhilfe-daten.js').QUELLEN, S = JSON.parse(fs.readFileSync(path.join(__dirname, 'vordruck-seiten.json'), 'utf8')), aus = [];
  const dazu = (id, g, name, url, fa, nurSeite) => { const s = S.seiten[S.zuordnung[id]]; aus.push({ id, antrag: ANTRAG[g], datei: RECHENTEIL[g], name, url: url || '', fassungen: fa, seite: s ? s.url : '', wort: s ? s.wort : '', ohneSeite: S.ohneSeite[id] || '', nurSeite: nurSeite || '' }); };
  for (const x of alle.filter((y) => y.bogen)) dazu('ggeld-' + x.f.vordruck, 'ggeld', x.f.name, x.f.url || (Q[x.f.q] || {}).url || '', [x]);
  const D = dateien();
  for (const k of Object.keys(D)) {
    if (alle.some((y) => y.bogen && y.f.vordruck === k)) continue; // Jobcenter: steht schon oben, mit derselben Adresse
    const [name, wozu] = D[k][0], orte = D[k].slice(1).filter((x, i, l) => l.findIndex((y) => y.url === x.url) === i);
    for (const o of orte) dazu(orte.length > 1 ? k + '-' + (o.kreis || o.land || ['BUND'])[0] : k, gruppe(k), name + (o.nurFuer || wozu ? ' (' + (o.nurFuer || wozu) + ')' : ''), o.url, passend(k, alle), o.seite);
  }
  return { vordrucke: aus, fassungen: alle, seiten: S };
}
// Unstimmigkeiten der Liste (Test: test/test-vordruck-waechter.js)
function luecken(L, stand) {
  const f = [], ids = L.vordrucke.map((v) => v.id), S = L.seiten;
  const da = new Set(L.vordrucke.flatMap((v) => v.fassungen.map((x) => x.id)));
  L.fassungen.filter((x) => !da.has(x.id)).forEach((x) => f.push('Fassung ohne Adresse: ' + x.id + ' (' + x.datei + ')'));
  L.vordrucke.forEach((v) => {
    if (!/^https:\/\//.test(v.url || v.nurSeite)) f.push('ohne Adresse: ' + v.id);
    if (!v.fassungen.length) f.push('Adresse ohne Fassung: ' + v.id);
    if (!v.seite === !v.ohneSeite) f.push('amtliche Seite oder Grund (ohneSeite) in tools/vordruck-seiten.json fehlt oder doppelt: ' + v.id);
  });
  ids.filter((x, i) => ids.indexOf(x) !== i).forEach((x) => f.push('Kennung doppelt: ' + x));
  Object.keys(S.zuordnung).concat(Object.keys(S.ohneSeite)).filter((x) => !ids.includes(x)).forEach((x) => f.push('unbekannte Kennung in tools/vordruck-seiten.json: ' + x));
  Object.entries(S.zuordnung).filter(([, s]) => !S.seiten[s]).forEach(([k, s]) => f.push('unbekannte Seite ' + s + ' bei ' + k));
  Object.keys(S.seiten).filter((s) => !Object.values(S.zuordnung).includes(s)).forEach((s) => f.push('Seite ohne Vordruck: ' + s));
  if (stand) L.fassungen.filter((x) => !(stand.felder || {})[x.id]).forEach((x) => f.push('Feldliste fehlt in docs/vordruck-stand.json: ' + x.id));
  return f;
}

// ---------------------------------------------------------------- Datei lesen
async function werkzeug() {
  const app = path.join(ROOT, 'app', 'node_modules'), js = process.env.PDFJS || path.join(app, 'pdfjs-dist');
  return { P: await import('file://' + path.join(js, 'legacy', 'build', 'pdf.mjs')), L: require(process.env.PDFLIB_PFAD || path.join(app, 'pdf-lib')) };
}
const kurz = (t) => crypto.createHash('sha256').update(t).digest('hex').slice(0, 12);
// → { fassung, felder: [[Name, Art, Wert des Kreuzes, Seite, x, y]], text: [Prüfwert je Seite] }
async function lesen(w, bytes, alle) {
  const W = src('wohngeld-antrag.js'), B = src('pdf-ausfuellen.js');
  const r = await W.lesen(w.P, bytes, alle.filter((x) => !x.bogen).map((x) => x.f));
  let fassung = r.fassung ? r.fassung.id : '';
  if (!fassung) { const b = await B.lesen(w.L, new Uint8Array(bytes)).catch(() => ({})), f = b.felder && B.erkennen(b.felder); fassung = f ? f.id : ''; }
  const text = [];
  for (let s = 1; s <= r.doc.numPages; s++) { const t = await (await r.doc.getPage(s)).getTextContent(); text.push(kurz(t.items.map((i) => i.str || '').join('').replace(/\s+/g, ''))); }
  const felder = r.felder.map((f) => [f.name, f.art, f.aus, f.seite, Math.round(f.rect[0]), Math.round(f.rect[1])]);
  await r.doc.destroy();
  return { fassung, felder, text };
}
// Unterschied zweier Feldlisten. Umbenannt = gleiche Art an derselben Stelle (3 Punkt), anderer Name oder anderer Kreuzwert
function vergleich(alt, neu) {
  const key = (f) => f[0] + '\t' + f[1] + '\t' + f[2], rest = neu.slice(), weg = [];
  alt.forEach((f) => { const i = rest.findIndex((x) => key(x) === key(f)); if (i < 0) weg.push(f); else rest.splice(i, 1); });
  const umbenannt = [];
  const fort = weg.filter((f) => { const i = rest.findIndex((x) => x[1] === f[1] && x[3] === f[3] && Math.abs(x[4] - f[4]) <= 3 && Math.abs(x[5] - f[5]) <= 3); if (i < 0) return true; umbenannt.push([f, rest.splice(i, 1)[0]]); return false; });
  return { neu: rest, weg: fort, umbenannt };
}

// ---------------------------------------------------------------- Amtliche Seite
const entw = (t) => { try { return decodeURIComponent(t); } catch (e) { return t; } };
const pfad = (u) => entw(entw(new URL(u).pathname)).toLowerCase();
// Selbe Datei? Rechnername und Zusätze nach dem Fragezeichen zählen nicht (www., Zeitstempel); manche Seiten verlinken mit kürzerem Pfad
function gleicheDatei(a, b) { let x, y; try { x = pfad(a); y = pfad(b); } catch (e) { return false; } return x === y || (Math.min(x.length, y.length) > 12 && (x.endsWith(y) || y.endsWith(x))); }
// Auch eigene Bausteine wie <muse-link href> (Sachsen-Anhalt, 25.12.2026)
function links(html, basis) {
  const aus = [], re = /<(a|[a-z]+-[a-z-]*link)\b[^>]*?\bhref\s*=\s*(?:"([^"]*)"|'([^']*)')[^>]*>([\s\S]*?)<\/\1>/gi, zeichen = (t) => t.replace(/&amp;/g, '&').replace(/&#x2F;/gi, '/').replace(/&nbsp;/g, ' '); let m;
  while ((m = re.exec(html))) { let u; try { u = new URL(zeichen(m[2] || m[3] || ''), basis); } catch (e) { continue; } if (/^https?:$/.test(u.protocol)) aus.push({ url: u.href, text: zeichen(m[4].replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim().slice(0, 120) }); }
  return aus;
}
const istDatei = (u) => { const p = pfad(u); return /\.pdf$|\/download\/|\/eject\/pdf|\/get\/params/.test(p) || /__blob=publicationfile/i.test(u); };
function passendeLinks(l, wort) {
  const re = new RegExp(wort, 'i'), aus = [];
  l.filter((x) => istDatei(x.url) && (re.test(entw(entw(x.url))) || re.test(x.text))).forEach((x) => { if (!aus.some((y) => gleicheDatei(y.url, x.url))) aus.push(x); });
  return aus;
}

// ---------------------------------------------------------------- Abrufen (höflich: nacheinander, Pause, ein zweiter Versuch)
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const zuletzt = new Map();
async function hole(url) {
  const host = new URL(url).hostname, seit = Date.now() - (zuletzt.get(host) || 0);
  if (seit < PAUSE) await warte(PAUSE - seit);
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(ZEITLIMIT), headers: { 'User-Agent': KENNUNG, Accept: 'text/html,application/pdf,*/*;q=0.8', 'Accept-Language': 'de' } });
    if (Number(r.headers.get('content-length')) > MAX) return { fehler: 'Datei zu groß' };
    return { status: r.status, ziel: r.url, typ: r.headers.get('content-type') || '', bytes: Buffer.from(await r.arrayBuffer()) };
  } catch (e) { const c = e.cause || {}; return { fehler: c.code || (e.name === 'TimeoutError' ? 'Zeitlimit' : e.message) }; } finally { zuletzt.set(host, Date.now()); }
}
// Zweiter Versuch nach einer Pause: auch, wenn der Rechnername nicht gefunden wurde (kurze Störung beim Namensdienst, Fund 28.12.2026). Erst danach gilt eine Adresse als tot
const nochmal = (r) => !!r.fehler || r.status >= 500;
// Abruf → '' (gut) oder { tot } / { nicht }
function lage(r, art) {
  if (r.fehler) return /ENOTFOUND/.test(r.fehler) ? { tot: 'Rechnername nicht gefunden' } : { nicht: 'keine Verbindung (' + r.fehler + ')' };
  if (r.status === 404 || r.status === 410) return { tot: 'HTTP ' + r.status };
  if (r.status >= 400) return { nicht: 'HTTP ' + r.status };
  if (art === 'pdf' && r.bytes.subarray(0, 1024).indexOf('%PDF') < 0) {
    const t = r.bytes.toString('utf8', 0, 20000);
    return /captcha|access denied|request rejected|just a moment|support id/i.test(t) ? { nicht: 'Sperrseite statt Datei' } : { tot: 'liefert keine PDF mehr, sondern ' + (r.typ.split(';')[0] || 'etwas anderes') };
  }
  return null;
}

// ---------------------------------------------------------------- Bewerten (ohne Netz testbar)
// v: Eintrag der Liste; e: { datei: lage|null, pdf: Ergebnis von lesen(), seite: lage|null, links }; stand: docs/vordruck-stand.json
function bewerte(v, e, stand) {
  const aus = { id: v.id, befunde: [], nicht: [], hinweise: [] }, alt = (stand.vordrucke || {})[v.id] || {}, b = (typ, text, mehr) => aus.befunde.push(Object.assign({ typ, text }, mehr));
  if (e.datei) { if (e.datei.tot) b('tot', 'Adresse tot: ' + e.datei.tot); else aus.nicht.push('Datei: ' + e.datei.nicht); }
  if (e.pdf) {
    const soll = v.fassungen.map((x) => x.id), war = alt.fassung || (soll.length === 1 ? soll[0] : '');
    if (!soll.includes(e.pdf.fassung)) b('neu', 'neue Fassung: SoLo erkennt diese Datei nicht' + (e.pdf.fassung ? ' für diesen Antrag (erkannt als ' + e.pdf.fassung + ')' : ''), { diff: war && (stand.felder || {})[war] ? vergleich(stand.felder[war], e.pdf.felder) : null, war });
    else if (war && war !== e.pdf.fassung) b('wechsel', 'andere Fassung als bisher (' + war + ' → ' + e.pdf.fassung + '). SoLo kann sie ausfüllen');
    else if (!alt.text) aus.hinweise.push('noch kein Vergleichsstand für den Text');
    else { const s = Array.from({ length: Math.max(alt.text.length, e.pdf.text.length) }, (_, i) => i).filter((i) => alt.text[i] !== e.pdf.text[i]).map((i) => i + 1); if (s.length) b('text', 'Felder gleich, aber der Text hat sich geändert auf Seite ' + s.join(', ')); }
  }
  if (v.seite) {
    if (e.seite) { if (e.seite.tot) b('seite', 'amtliche Seite weg: ' + e.seite.tot); else aus.nicht.push('Seite: ' + e.seite.nicht); }
    else if (e.links) {
      const passt = passendeLinks(e.links, v.wort), da = e.links.some((x) => gleicheDatei(x.url, v.url));
      if (!da) b('link', 'amtliche Seite verlinkt unsere Datei nicht mehr', { links: passt, dort: (e.dort || []).map((d) => { const war = alt.fassung || (v.fassungen.length === 1 ? v.fassungen[0].id : ''), kennt = v.fassungen.some((x) => x.id === d.pdf.fassung); return { url: d.url, fassung: kennt ? d.pdf.fassung : '', diff: !kennt && (stand.felder || {})[war] ? vergleich(stand.felder[war], d.pdf.felder) : null }; }) });
      else if (alt.links) { const frisch = passt.filter((x) => !alt.links.some((y) => gleicheDatei('https://x' + y, x.url))); if (frisch.length) b('dazu', 'neue Datei auf der amtlichen Seite', { links: frisch }); }
    }
  } else aus.nicht.push('Seite: ' + (v.ohneSeite || 'nicht bekannt'));
  return aus;
}
function neuerStand(L, erg, alt, heute) {
  const s = { hinweis: 'Vergleichsstand des Vordruck-Wächters, erzeugt mit tools/vordruck-waechter.js --stand-neu. Nicht von Hand ändern. felder: [Name, Art (T Text, K Kreuz), Wert des Kreuzes, Seite, x, y]; text: Prüfwert je Seite; links: passende Dateien auf der amtlichen Seite.', vordrucke: Object.assign({}, alt.vordrucke), felder: Object.assign({}, alt.felder) };
  L.vordrucke.forEach((v) => {
    const e = erg[v.id]; if (!e) return; const n = Object.assign({}, s.vordrucke[v.id]);
    if (e.pdf && v.fassungen.some((x) => x.id === e.pdf.fassung)) { n.fassung = e.pdf.fassung; n.text = e.pdf.text; n.geprueft = heute; if (!s.felder[e.pdf.fassung]) s.felder[e.pdf.fassung] = e.pdf.felder; }
    if (v.seite && e.links) n.links = passendeLinks(e.links, v.wort).map((x) => pfad(x.url)).sort();
    if (Object.keys(n).length) s.vordrucke[v.id] = n;
  });
  Object.keys(s.vordrucke).filter((k) => !L.vordrucke.some((v) => v.id === k)).forEach((k) => delete s.vordrucke[k]);
  Object.keys(s.felder).filter((k) => !L.fassungen.some((x) => x.id === k)).forEach((k) => delete s.felder[k]);
  return s;
}
function standText(s) {
  const z = (o) => Object.keys(o).sort().map((k) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(o[k])).join(',\n');
  return '{\n "hinweis": ' + JSON.stringify(s.hinweis) + ',\n "vordrucke": {\n' + z(s.vordrucke) + '\n },\n "felder": {\n' + z(s.felder) + '\n }\n}\n';
}

// ---------------------------------------------------------------- Bericht
const TUN = {
  neu: (v) => 'Datei im Browser ansehen, Felder neu zuordnen und als zusätzliche Fassung in `' + v.datei + '` eintragen (`tools/pdf-fingerabdruck.js` bzw. Test am Original). Bis dahin nimmt SoLo diese Datei nicht an und die Person muss abschreiben.',
  wechsel: () => 'Kurz ansehen, danach den Vergleichsstand erneuern.',
  text: () => 'Geänderte Seiten lesen: Fragt ein Feld jetzt etwas anderes? Sind Beträge oder Fristen neu? Danach den Vergleichsstand erneuern.',
  tot: () => 'Auf der amtlichen Seite die neue Datei suchen und die Adresse in der App ändern (`src/antragsweg-app.js` DATEIEN, bei Grundsicherungsgeld `src/ausfuellhilfe-daten.js` oder `src/pdf-ausfuellen.js`).',
  link: (v) => 'Ist die dort verlinkte Datei der Nachfolger? Dann Adresse in der App ändern (`src/antragsweg-app.js` DATEIEN); erkennt SoLo sie nicht, zuerst Felder neu zuordnen (`' + v.datei + '`).',
  seite: () => 'Neue amtliche Seite suchen und in `tools/vordruck-seiten.json` eintragen.',
  dazu: () => 'Ansehen: neuer oder zusätzlicher Vordruck? Wenn nötig aufnehmen, danach den Vergleichsstand erneuern.'
};
const zelle = (t) => String(t).replace(/[\r\n]+/g, ' ').replace(/\|/g, '\\|').replace(/[<>`]/g, ' ').replace(/@/g, '(at)');
const feld = (f) => '`' + zelle(f[0]) + '`' + (f[2] ? ' = ' + zelle(f[2]) : '') + ' (S. ' + f[3] + ')';
const einige = (l, fn, n) => l.slice(0, n || 25).map(fn).join(', ') + (l.length > (n || 25) ? ' … und ' + (l.length - (n || 25)) + ' weitere' : '');
function unterschied(d) {
  const aus = [['neu', 'Neue Felder'], ['weg', 'Weggefallene Felder']].filter(([k]) => d[k].length).map(([k, t]) => t + ' (' + d[k].length + '): ' + einige(d[k], feld));
  if (d.umbenannt.length) aus.push('Umbenannt (' + d.umbenannt.length + '): ' + einige(d.umbenannt, (p) => feld(p[0]) + ' → ' + feld(p[1])));
  return aus.length ? aus : ['Kein Unterschied bei Text- und Kreuzfeldern (vielleicht eine Auswahlliste)'];
}
function bericht(L, urteile, datum) {
  const von = (id) => L.vordrucke.find((v) => v.id === id), mit = urteile.filter((u) => u.befunde.length), ohneDatei = urteile.filter((u) => u.nicht.some((x) => /^Datei/.test(x))), z = [];
  z.push('## Vordruck-Wächter ' + datum, '', 'Geprüft: **' + urteile.length + '** amtliche Vordrucke. Mit Befund: **' + mit.length + '**. Datei nicht prüfbar: **' + ohneDatei.length + '**.', '');
  mit.forEach((u) => {
    const v = von(u.id); z.push('### ' + v.antrag + ': ' + v.name + ' `' + v.id + '`', '', '- Unsere Datei: ' + (v.url || 'keine Adresse, Seite ' + v.nurSeite), '- Amtliche Seite: ' + (v.seite || 'nicht bekannt'), '- SoLo kennt: ' + v.fassungen.map((x) => x.id + (x.f.stand ? ' (Stand ' + x.f.stand + ')' : '')).join(', '));
    u.befunde.forEach((b) => {
      z.push('- **' + b.text + '**');
      if (b.diff) unterschied(b.diff).forEach((t) => z.push('  - ' + t));
      if (b.typ === 'neu' && !b.diff) z.push('  - Vergleich der Felder nicht möglich (keine Feldliste der bisherigen Fassung)');
      if (b.links) z.push(b.links.length ? '  - Dort verlinkt: ' + b.links.slice(0, 8).map((x) => x.url + (x.text ? ' („' + zelle(x.text) + '“)' : '')).join(', ') : '  - Keine passende Datei auf der Seite gefunden');
      (b.dort || []).forEach((d) => { z.push('  - Verlinkte Datei geprüft: ' + d.url.split('/').pop().slice(0, 90) + ' → ' + (d.fassung ? 'SoLo kennt sie (' + d.fassung + '), nur die Adresse ändern' : 'SoLo erkennt sie **nicht**' + (d.diff ? '' : ' (keine Feldliste zum Vergleich)'))); if (d.diff) unterschied(d.diff).forEach((t) => z.push('    - ' + t)); });
      z.push('  - Zu tun: ' + TUN[b.typ](v));
    }); z.push('');
  });
  z.push('### Nicht oder nur teilweise prüfbar', '', '| Vordruck | Grund |', '|---|---|');
  urteile.filter((u) => u.nicht.length).forEach((u) => z.push('| ' + u.id + ' ' + zelle(von(u.id).antrag) + ' | ' + zelle(u.nicht.join('; ')) + ' |'));
  Object.entries(L.seiten.nurOnline).forEach(([k, g]) => z.push('| ' + k + ' | ' + zelle(g) + ' |'));
  z.push('', '„Datei“ nicht prüfbar: im Browser laden und örtlich prüfen (docs/PRUEFUNGEN.md, Abschnitt „Vordruck-Wächter“). „Seite“ nicht prüfbar: Die Datei selbst wird geprüft, ein neuer Name auf der Seite fällt aber nicht auf.');
  const hin = urteile.filter((u) => u.hinweise.length); if (hin.length) z.push('', 'Hinweis, noch kein Vergleichsstand für den Text: ' + hin.map((u) => u.id).join(', '));
  return z.join('\n') + '\n';
}

// ---------------------------------------------------------------- Ablauf
async function pruefe(L, auswahl) {
  const w = await werkzeug(), erg = {}, seiten = {};
  const alleUrls = [...new Set(auswahl.flatMap((v) => [v.url, v.seite].filter(Boolean)))], roh = {};
  for (const u of alleUrls) { roh[u] = await hole(u); console.log((roh[u].status || roh[u].fehler) + ' ' + u); }
  const noch = alleUrls.filter((u) => nochmal(roh[u]));
  if (noch.length) { console.log('Zweiter Versuch für ' + noch.length + ' Adressen in ' + ZWEITER / 1000 + ' s'); await warte(ZWEITER); for (const u of noch) roh[u] = await hole(u); }
  for (const v of auswahl) {
    const r = roh[v.url], e = { datei: v.url ? lage(r, 'pdf') : { nicht: 'Die Person holt die Datei selbst auf der Seite des Amts' } }; erg[v.id] = e;
    if (!e.datei) try { e.pdf = await lesen(w, r.bytes, L.fassungen); } catch (x) { e.datei = { nicht: 'Datei nicht lesbar (' + (x.code || x.message) + ')' }; }
    if (v.seite) { const s = seiten[v.seite] || (seiten[v.seite] = { lage: lage(roh[v.seite]), links: null }); if (!s.lage && !s.links) s.links = links(roh[v.seite].bytes.toString('utf8'), roh[v.seite].ziel); e.seite = s.lage; e.links = s.links; }
    // Unsere Datei ist dort nicht mehr verlinkt: die passenden Dateien der Stelle (höchstens drei, nur dieselbe Domain) gleich mitprüfen
    if (e.links && !e.links.some((x) => gleicheDatei(x.url, v.url))) {
      e.dort = []; const heim = (u) => new URL(u).hostname.split('.').slice(-2).join('.');
      for (const x of passendeLinks(e.links, v.wort).filter((y) => heim(y.url) === heim(v.seite)).slice(0, 3)) { const q = await hole(x.url); if (!lage(q, 'pdf')) try { e.dort.push({ url: x.url, pdf: await lesen(w, q.bytes, L.fassungen) }); } catch (_) { /* nicht lesbar: nur der Link steht im Bericht */ } }
    }
  }
  return erg;
}
async function main(a) {
  const wert = (n) => { const i = a.indexOf(n); return i < 0 ? '' : a[i + 1]; }, L = liste(), stand = fs.existsSync(STAND) ? JSON.parse(fs.readFileSync(STAND, 'utf8')) : {}, heute = new Date().toISOString().slice(0, 10);
  if (a.includes('--liste')) { L.vordrucke.forEach((v) => console.log([v.id, v.fassungen.map((x) => x.id + ' [' + (x.f.stand || x.f.name) + ']').join('/'), v.url, v.seite || '– ' + v.ohneSeite].join('\n    '))); const f = luecken(L); f.forEach((x) => console.log('FEHLT ' + x)); return f.length ? 1 : 0; }
  if (wert('--dateien')) {
    const w = await werkzeug(), ord = wert('--dateien'); stand.felder = stand.felder || {};
    for (const n of fs.readdirSync(ord).filter((x) => /\.pdf$/i.test(x))) try { const r = await lesen(w, fs.readFileSync(path.join(ord, n)), L.fassungen); console.log(n + ': ' + (r.fassung || 'unbekannte Fassung') + ', ' + r.felder.length + ' Felder'); if (r.fassung && !stand.felder[r.fassung]) stand.felder[r.fassung] = r.felder; } catch (e) { console.log(n + ': nicht lesbar'); }
    if (wert('--stand-neu')) fs.writeFileSync(wert('--stand-neu'), standText(neuerStand(L, {}, stand, heute))); return 0;
  }
  const nur = wert('--nur').split(',').filter(Boolean), unbekannt = nur.filter((x) => !L.vordrucke.some((v) => v.id === x)); if (unbekannt.length) throw new Error('unbekannte Kennung: ' + unbekannt.join(', '));
  const auswahl = L.vordrucke.filter((v) => !nur.length || nur.includes(v.id)), erg = await pruefe(L, auswahl), urteile = auswahl.map((v) => bewerte(v, erg[v.id], stand)), text = bericht(L, urteile, heute.split('-').reverse().join('.'));
  console.log('\n' + text);
  if (wert('--bericht')) { fs.writeFileSync(wert('--bericht'), text); fs.writeFileSync(wert('--bericht') + '.status', urteile.some((u) => u.befunde.length) ? 'befund' : 'ok'); }
  if (wert('--json')) fs.writeFileSync(wert('--json'), JSON.stringify(urteile, null, 1));
  if (wert('--stand-neu')) fs.writeFileSync(wert('--stand-neu'), standText(neuerStand(L, erg, stand, heute)));
  // Gestörte Prüfung soll nicht als „ok“ durchgehen
  if (urteile.filter((u) => u.nicht.some((x) => /^Datei/.test(x))).length > urteile.length / 2) { console.log('Mehr als die Hälfte der Dateien war nicht prüfbar.'); return 1; }
  return 0;
}
module.exports = { werkzeug, lesen, hole, liste, luecken, vergleich, gleicheDatei, links, passendeLinks, nochmal, lage, bewerte, neuerStand, standText, bericht };
if (require.main === module) main(process.argv.slice(2)).then((c) => process.exit(c), (e) => { console.error(e); process.exit(2); });
