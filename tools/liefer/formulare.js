// Amtliche Vordrucke holen (wie der Mensch über die Links in SoLo), ausfüllen lassen, die fertigen PDFs zurücklesen und mit dem Eingetippten vergleichen.
// Vordrucke und fertige PDFs liegen nur in einem Ordner außerhalb des Repos und kommen nie in ein Artefakt.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto'), { execFileSync } = require('child_process'), { glatt } = require('./mensch.js');
const LAGER = process.env.LIEFER_LAGER || path.join(os.tmpdir(), 'liefer-vordrucke'), schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
async function hole(url, ende) {
  const z = path.join(LAGER, crypto.createHash('sha256').update(url).digest('hex').slice(0, 20) + (ende || '.pdf')); fs.mkdirSync(LAGER, { recursive: true }); if (fs.existsSync(z) && fs.statSync(z).size > 500) return z;
  for (let i = 0; i < 3; i++) { try { execFileSync('curl', ['-sSfL', '-m', '90', '-A', 'Mozilla/5.0 (compatible; Vordruck-Test)', '-o', z + '.teil', url], { stdio: 'pipe' }); if (!ende && fs.readFileSync(z + '.teil').subarray(0, 1024).indexOf('%PDF') < 0) throw new Error('kein PDF'); fs.renameSync(z + '.teil', z); return z; } catch (e) { await schlaf(3000 * (i + 1)); } } return null;
}
// Ohne direkten Internetzugang des Browsers (lokal hinter einem Proxy): dieselben Dateien vom selben Server holen und unverändert weitergeben; die Prüfsummen in SoLo gelten weiter
async function netz(ctx) { if (!process.env.LIEFER_NETZ) return; await ctx.route(/^https:\/\/cdn\.jsdelivr\.net\//, async (r) => { const f = await hole(r.request().url(), '.cdn'); if (!f) return r.abort(); const u = r.request().url(); return r.fulfill({ body: fs.readFileSync(f), headers: { 'access-control-allow-origin': '*', 'content-type': /\.m?js$/.test(u) ? 'text/javascript' : /\.wasm$/.test(u) ? 'application/wasm' : 'application/octet-stream' } }); }); }
let P = null; async function pdfjs() { if (!P) P = await import(require.resolve('pdfjs-dist/legacy/build/pdf.mjs', { paths: [path.join(__dirname, '../..'), path.join(__dirname, '../../app')] })); return P; }
// Vordruck ohne Beschriftung für Vorleser: Was steht gedruckt daneben? Kreuz: rechts davon in derselben Zeile, Textfeld: die Zeile direkt darüber
function daneben(texte, w) {
  const [x1, y1, x2, y2] = w.rect, mitte = (y1 + y2) / 2, kreuz = w.checkBox || w.radioButton, t = texte.map((t) => ({ s: t.str, x: t.transform[4], y: t.transform[5], b: t.width }));
  const l = kreuz ? t.filter((q) => q.x >= x2 - 2 && Math.abs(q.y + 3 - mitte) < 6).sort((a, b) => a.x - b.x) : t.filter((q) => q.y >= y2 - 4 && q.y < y2 + 14 && q.x + q.b > x1 && q.x < x2).sort((a, b) => a.y - b.y || a.x - b.x);
  return glatt(l.map((q) => q.s).join(' ')).slice(0, 80);
}
// Alle Felder einer PDF: { name, hilfe (Beschriftung für Vorleser), wert }. Kreuze: wert 'x', Auswahl 'x:<Wert>'
async function lies(datei) {
  const p = await pdfjs(), doc = await p.getDocument({ data: new Uint8Array(fs.readFileSync(datei)), isEvalSupported: false, verbosity: 0 }).promise, aus = [];
  for (let i = 1; i <= doc.numPages; i++) { const seite = await doc.getPage(i); let tx = null; for (const w of await seite.getAnnotations()) { if (w.subtype !== 'Widget' || w.pushButton) continue; const an = w.checkBox ? w.fieldValue && w.fieldValue !== 'Off' && (!w.exportValue || w.fieldValue === w.exportValue) : w.radioButton ? w.fieldValue && w.fieldValue === w.buttonValue : null; aus.push({ seite: i, name: w.fieldName, hilfe: /^undefined/.test(w.alternativeText) ? '' : glatt(w.alternativeText) || 'S. ' + i + ' ' + daneben(tx = tx || (await seite.getTextContent()).items.filter((t) => t.str.trim()), w), wert: an === null ? glatt(Array.isArray(w.fieldValue) ? w.fieldValue.join(' ') : w.fieldValue) : an ? 'x:' + glatt(w.radioButton ? w.buttonValue : w.exportValue || w.fieldValue) : '' }); } }
  return aus;
}
// Am fertigen Antrag: Formulare ausfüllen lassen. → [{ name, felder (nur, was SoLo eingetragen hat) }]
async function ausfuellen(m) {
  const vorher = m.dateien.length; await m.klick(/^Formulare? ausfüllen und speichern/, { wennDa: true }) || await m.klick(/einzelne Dateien/); let s = await m.lies(); const links = s.knoepfe.filter((k) => /herunterladen$/i.test(k.name) && k.href); const leer = new Map();
  if (links.length) {
    const pfade = []; for (const l of links) { const f = await hole(l.href); if (!f) { m.fund('unklar', 'Vordruck nicht zu holen: ' + l.name + ' ' + l.href); continue; } const z = path.join(m.o.ablage, 'leer-' + pfade.length + '.pdf'); fs.copyFileSync(f, z); pfade.push(z); leer.set(l.name.replace(/ herunterladen$/i, ''), z); }
    await m.dateienWaehlen('Dateien auswählen', pfade);
  }
  s = await m.bis((x) => /gespeichert\. |nicht geklappt|fehlt noch|fehlen noch|kennt SoLo nicht/.test(x.text) && !/geprüft …|füllt aus/.test(x.text), 60000); const meldung = m.s.zeilen.filter((z) => /gespeichert\.|geklappt|fehl(t|en) noch|kennt SoLo nicht/.test(z) && !/Alles ist gespeichert/.test(z)).join(' ');
  await m.pruefe('Formulare gefüllt: ' + meldung.slice(0, 60)); if (!s || /geklappt|kennt SoLo nicht/.test(meldung)) { m.fund('ernst', 'Formulare ausfüllen: ' + (meldung || 'keine Meldung nach einer Minute')); }
  await m.p.waitForTimeout(1500); const neu = m.dateien.slice(vorher); for (const d of neu) await d.fertig; if (!neu.length) { m.fund('ernst', 'Es kam keine fertige Datei an. Meldung: ' + meldung); return []; }
  // Was im leeren Vordruck schon steht, hat SoLo nicht eingetragen
  const blank = new Set(); for (const z of leer.values()) for (const f of await lies(z)) if (f.wert) blank.add(f.name + '|' + f.wert);
  const aus = []; for (const d of neu) aus.push({ name: d.name, felder: (await lies(d.pfad)).filter((f) => f.wert && !blank.has(f.name + '|' + f.wert)) }); return aus;
}
// Wörter und Zahlen vergleichbar: 4.5.1990 = 04.05.1990 = 04051990, 1.450,00 = 1450, DE89 3704 = DE893704
const worte = (t) => glatt(t).toLowerCase().split(/[\s,;/()]+/).filter(Boolean), zahlform = (w) => w.replace(/[^0-9a-zäöüß]/g, '').replace(/^0+(?=\d)/, '');
function kern(w) { const d = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(w); if (d) return d[1].padStart(2, '0') + d[2].padStart(2, '0') + d[3]; const b = /^-?[\d.]+(,\d+)?€?$/.exec(w); return b ? String(parseFloat(w.replace(/€/, '').replace(/\.(?=\d{3})/g, '').replace(',', '.'))) : zahlform(w); }
// soll: [[Datei-Muster, Feld-Muster (Name oder Beschriftung), Wert oder 'x']]; darf: Wörter, die SoLo selbst bildet (Datum heute, amtliche Kürzel)
function vergleiche(m, dateien, soll, wahr, darf = []) {
  for (const [d, feld, wert] of soll) { const da = dateien.filter((x) => d.test(x.name)); if (!da.length) { m.fund('ernst', 'Formular fehlt: ' + d + ' unter ' + dateien.map((x) => x.name).join(', ')); continue; }
    const f = da.reduce((l, x) => l.concat(x.felder), []).filter((x) => feld.test(x.name) || feld.test(x.hilfe)), gleich = (x) => (wert === 'x' ? /^x/.test(x.wert) : wert instanceof RegExp ? wert.test(x.wert) : worte(x.wert).map(kern).join('') === worte(wert).map(kern).join('')); if (!f.some(gleich)) m.fund('ernst', 'Im Formular ' + da[0].name + ' steht bei „' + feld.source + '“ nicht „' + wert + '“, sondern: ' + (f.map((x) => x.wert).slice(0, 5).join(' | ') || 'nichts')); }
  // Nichts, was niemand gesagt hat: jedes Wort in einem Textfeld muss aus einer Eingabe stammen
  const da = new Set(wahr.concat(darf, ...wahr.map((w) => (/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(w) ? w.split('.') : []))).reduce((l, w) => l.concat(worte(w).map(kern)), [])), alles = [...da].join(' '), ganz = wahr.map((w) => zahlform(glatt(w).toLowerCase())).join(' '); for (const d of dateien) for (const f of d.felder) { if (/^x/.test(f.wert)) continue; const fremd = worte(f.wert).map(kern).filter((w) => w && !da.has(w) && !(w.length > 3 && alles.includes(w)) && !(w.length > 1 && ganz.includes(w))); if (fremd.length) m.fund('ernst', 'Im Formular ' + d.name + ' steht etwas, das niemand eingegeben hat: „' + f.wert + '“ (' + (f.hilfe || f.name).slice(0, 80) + ')'); }
}
// Lesbare Zeile je Eintrag: Beschriftung im Vordruck (gekürzt), Feldname nur, wenn sie nichts sagt oder mehrmals vorkommt
const kurz = (h) => (h.length > 110 ? h.slice(0, 55) + ' … ' + h.slice(-50) : h);
function zeilen(d) { const wie = {}; d.felder.forEach((f) => { wie[f.hilfe] = (wie[f.hilfe] || 0) + 1; }); return d.felder.map((f) => (f.hilfe && wie[f.hilfe] === 1 ? kurz(f.hilfe) : (f.hilfe ? kurz(f.hilfe) + ' ' : '') + '[' + f.name.split('.').slice(-2).join('.') + ']') + ' = ' + f.wert); }
// Erwartete PDF: von Hand gegen die Person geprüft (test/daten/liefer-pdf/<Person>.json). Jede Abweichung ist ein ernster Fund
const SOLL = path.join(__dirname, '../../test/daten/liefer-pdf'), heute = () => new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' });
function pruefeSoll(m, person, id, dateien) {
  const z = path.join(SOLL, person + '.json'), alle = fs.existsSync(z) ? JSON.parse(fs.readFileSync(z, 'utf8')) : {}, ist = {}; dateien.forEach((d) => { ist[d.name] = zeilen(d).map((x) => x.split(heute()).join('<heute>')); });
  if (m.o.gelesen) { const g = path.join(m.o.gelesen, person + '.json'), da = fs.existsSync(g) ? JSON.parse(fs.readFileSync(g, 'utf8')) : {}; da[id] = ist; fs.mkdirSync(m.o.gelesen, { recursive: true }); fs.writeFileSync(g, JSON.stringify(da, null, 1) + '\n'); }
  if (process.env.LIEFER_PDF_NEU) { alle[id] = ist; fs.mkdirSync(SOLL, { recursive: true }); fs.writeFileSync(z, JSON.stringify(alle, null, 1) + '\n'); console.log('   Erwartete PDF neu geschrieben: ' + person + ' ' + id + ' (jede Zeile gegen die Person prüfen)'); return; }
  const soll = alle[id]; if (!soll) { m.fund('unklar', 'Für ' + person + ', ' + id + ' gibt es noch keine geprüfte Erwartung'); return; }
  for (const n of new Set(Object.keys(soll).concat(Object.keys(ist)))) { if (!ist[n]) m.fund('ernst', 'Formular fehlt: ' + n); else if (!soll[n]) m.fund('ernst', 'Formular nicht erwartet: ' + n); else { const weg = soll[n].filter((x) => !ist[n].includes(x)), neu = ist[n].filter((x) => !soll[n].includes(x)); if (weg.length || neu.length) m.fund('ernst', n + ': erwartet, aber nicht da: ' + (weg.slice(0, 5).join(' | ') || '–') + '; da, aber nicht erwartet: ' + (neu.slice(0, 5).join(' | ') || '–')); } }
}
module.exports = { zeilen, pruefeSoll, ausfuellen, vergleiche, lies, netz, hole, kern, worte };
