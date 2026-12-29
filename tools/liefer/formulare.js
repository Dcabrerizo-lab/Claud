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
// pdf.js nur in der Fassung aus app/package-lock.json: Eine andere (z. B. eine global installierte) nennt Kreuze und Texte anders (28.12.2026: „nein“ statt „1“)
const PDFJS = path.join(__dirname, '../../app/node_modules/pdfjs-dist/legacy/build/pdf.mjs');
let P = null; async function pdfjs() { if (!P) P = await import('file://' + PDFJS); return P; }
// Vordruck ohne Beschriftung für Vorleser: Was steht gedruckt daneben? Kreuz: rechts davon in derselben Zeile bis zum nächsten Kästchen, Textfeld: die Zeile direkt darüber
function daneben(texte, w, alle) {
  const [x1, y1, x2, y2] = w.rect, mitte = (y1 + y2) / 2, kreuz = w.checkBox || w.radioButton, t = texte.map((t) => ({ s: t.str, x: t.transform[4], y: t.transform[5], b: t.width }));
  const ende = Math.min(...alle.filter((q) => (q.checkBox || q.radioButton) && q.rect[0] > x2 && Math.abs((q.rect[1] + q.rect[3]) / 2 - mitte) < 6).map((q) => q.rect[0]), 9999);
  const l = kreuz ? t.filter((q) => q.x >= x2 - 2 && q.x < ende && Math.abs(q.y + 3 - mitte) < 6).sort((a, b) => a.x - b.x) : t.filter((q) => q.y >= y2 - 4 && q.y < y2 + 14 && q.x + q.b > x1 && q.x < x2).sort((a, b) => a.y - b.y || a.x - b.x);
  return glatt(l.map((q) => q.s).join(' ')).replace(/^[\d\s]+$/, '').slice(0, 80);
}
// Wie die Seite aussieht (pdftoppm, unabhängig von pdf.js): Tinte im Inneren des Kästchens, 0 bis 1
function seitenbild(datei, seite) { let b; try { b = execFileSync('pdftoppm', ['-r', '144', '-gray', '-cropbox', '-f', String(seite), '-l', String(seite), datei], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch (e) { return null; } const k = /^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(b.subarray(0, 40).toString('latin1')); return k && { br: +k[1], ho: +k[2], d: b.subarray(k[0].length) }; }
function tinte(bild, vp, rect) { const [a, b, c, d] = vp.convertToViewportRectangle(rect), x1 = Math.min(a, c), x2 = Math.max(a, c), y1 = Math.min(b, d), y2 = Math.max(b, d), r = 0.24; let s = 0, n = 0; for (let y = Math.round(y1 + (y2 - y1) * r); y <= y2 - (y2 - y1) * r; y++) for (let x = Math.round(x1 + (x2 - x1) * r); x <= x2 - (x2 - x1) * r; x++) { if (x < 0 || y < 0 || x >= bild.br || y >= bild.ho) continue; n++; s += 1 - bild.d[y * bild.br + x] / 255; } return n ? s / n : 0; }
// Alle Felder einer PDF: { name, hilfe (Beschriftung), wert, ort (Seite und Lage), kreuz, tinte }. Kreuz: wert 'x', wenn gewählt; welches Kästchen, sagt die Lage und die gedruckte Beschriftung, nie der interne Wert
async function lies(datei, bilder) {
  const p = await pdfjs(), doc = await p.getDocument({ data: new Uint8Array(fs.readFileSync(datei)), isEvalSupported: false, verbosity: 0 }).promise, aus = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const seite = await doc.getPage(i), alle = (await seite.getAnnotations()).filter((w) => w.subtype === 'Widget' && !w.pushButton); if (!alle.length) continue;
    const tx = (await seite.getTextContent()).items.filter((t) => t.str.trim()), hat = alle.some((w) => w.checkBox || w.radioButton), bild = bilder && hat ? seitenbild(datei, i) : null, vp = seite.getViewport({ scale: 2 }); if (bilder && hat && !bild) throw new Error('pdftoppm fehlt oder kann die Seite nicht zeichnen');
    for (const w of alle) {
      const kreuz = !!(w.checkBox || w.radioButton), an = w.checkBox ? w.fieldValue && w.fieldValue !== 'Off' && (!w.exportValue || w.fieldValue === w.exportValue) : w.radioButton ? w.fieldValue && w.fieldValue === w.buttonValue : null, vor = /^undefined/.test(w.alternativeText) ? '' : glatt(w.alternativeText), druck = daneben(tx, w, alle);
      aus.push({ seite: i, name: w.fieldName, ort: 'S' + i + ' ' + Math.round(w.rect[0]) + ',' + Math.round(w.rect[1]), kreuz, hilfe: (w.radioButton ? glatt(druck + (vor ? ' – ' + vor : '')) : vor || druck) || 'ohne Beschriftung', wert: kreuz ? (an ? 'x' : '') : glatt(Array.isArray(w.fieldValue) ? w.fieldValue.join(' ') : w.fieldValue), tinte: bild && kreuz ? tinte(bild, vp, w.rect) : null });
    }
  }
  return aus;
}
// Woran erkennt man denselben leeren Vordruck wieder? Am gedruckten Text und an den Feldern, nicht an der Datei: Manche Ämter erzeugen sie bei jedem Abruf neu (Wohngeld Thüringen, 28.12.2026)
async function inhalt(datei) {
  const p = await pdfjs(), doc = await p.getDocument({ data: new Uint8Array(fs.readFileSync(datei)), isEvalSupported: false, verbosity: 0 }).promise, t = []; for (let i = 1; i <= doc.numPages; i++) { const s = await doc.getPage(i); t.push(glatt((await s.getTextContent()).items.map((x) => x.str).join(' '))); }
  return crypto.createHash('sha256').update(JSON.stringify([t, (await lies(datei)).map((f) => f.name + ' ' + f.ort)])).digest('hex');
}
// „Musst du noch machen“ am fertigen Antrag, alles aufgeklappt: was SoLo der Person als offen nennt. Fehlt dort etwas, merkt sie nicht, dass eine Pflichtangabe leer bleibt (28.12.2026, K5)
async function handliste(m) {
  for (let i = 0; i < 25; i++) { const k = (await m.lies()).knoepfe.find((x) => x.art === 'summary' && x.an === 'false' && !/^(Menü|Fertig)/.test(x.name)); if (!k) break; await m.klick(k.name, { kopf: new RegExp('^' + k.kopf.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$') }); }
  const s = await m.lies(), von = s.zeilen.findIndex((z) => /^(Musst du noch machen|\d+ Formulare)$/.test(z)); if (von < 0) return []; const rest = s.zeilen.slice(von + 1), bis = rest.findIndex((z) => /^(Konto und Nummern|Konto, Steuer|Freiwillige Angaben|Meine Angaben|Formulare? ausfüllen|Lies alles einmal)/.test(z)); let wo = ''; const auf = s.knoepfe.filter((k) => k.art === 'summary').map((k) => k.name), aus = []; // aufklappbar je Formular (Jobcenter): Name des Formulars davor
  for (const z of rest.slice(0, bis < 0 ? undefined : bis)) { if (auf.includes(z)) { wo = /^Nur wenn/.test(z) ? '' : z; continue; } if (z !== 'Nur dieses Formular speichern' && z !== 'Das trägst du selbst ein:' && z !== 'Das legst du bei') aus.push((wo ? wo + ': ' : '') + z); } return [...new Set(aus)];
}
// Am fertigen Antrag: Formulare ausfüllen lassen. → [{ name, felder (nur, was SoLo eingetragen hat) }]
// Datei mit fest eingebauten Vordrucken (VORDRUCKE_MITLIEFERN): Es gibt nichts herunterzuladen. Den leeren Vordruck zum Vergleich (aufgedruckte Kästchen, Vorgedrucktes) sucht der Test in LIEFER_VORDRUCKE
// (Ordner aus tools/vordrucke-mitliefern.js) an genau gleichen Feldern
const LEER = new Map(), zeichen = (l) => l.map((f) => f.name + '|' + f.ort).sort().join('\n');
async function leererVordruck(alle) {
  const o = process.env.LIEFER_VORDRUCKE; if (!o) return null; if (!LEER.size) for (const f of fs.readdirSync(o).filter((x) => /\.pdf$/.test(x))) { try { LEER.set(zeichen(await lies(path.join(o, f))), path.join(o, f)); } catch (e) { /* nicht lesbar: dann fehlt der Vergleich, und das Kreuz wird gemeldet */ } }
  return LEER.get(zeichen(alle)) || null;
}
async function ausfuellen(m) {
  const vorher = m.dateien.length; m.vordrucke = []; await m.klick(/^Formulare? ausfüllen und speichern/, { wennDa: true }) || await m.klick(/einzelne Dateien/); let s = await m.lies(); const links = s.knoepfe.filter((k) => /herunterladen$/i.test(k.name) && k.href); const leer = new Map();
  if (links.length) {
    const pfade = []; for (const l of links) { const f = await hole(l.href); if (!f) { m.fund('unklar', 'Vordruck nicht zu holen: ' + l.name + ' ' + l.href); continue; } const z = path.join(m.o.ablage, 'leer-' + pfade.length + '.pdf'); fs.copyFileSync(f, z); pfade.push(z); m.vordrucke.push({ name: l.name.replace(/ herunterladen$/i, ''), url: l.href, inhalt: await inhalt(z) }); leer.set(l.name.replace(/ herunterladen$/i, ''), z); }
    await m.dateienWaehlen('Dateien auswählen', pfade);
  }
  s = await m.bis((x) => /gespeichert\. |nicht geklappt|fehlt noch|fehlen noch|kennt SoLo nicht/.test(x.text) && !/geprüft …|füllt aus/.test(x.text), 60000); const meldung = m.s.zeilen.filter((z) => /gespeichert\.|geklappt|fehl(t|en) noch|kennt SoLo nicht/.test(z) && !/Alles ist gespeichert/.test(z)).join(' ');
  await m.pruefe('Formulare gefüllt: ' + meldung.slice(0, 60)); if (!s || /geklappt|kennt SoLo nicht/.test(meldung)) { m.fund('ernst', 'Formulare ausfüllen: ' + (meldung || 'keine Meldung nach einer Minute')); }
  await m.p.waitForTimeout(1500); const neu = m.dateien.slice(vorher); for (const d of neu) await d.fertig; if (!neu.length) { m.fund('ernst', 'Es kam keine fertige Datei an. Meldung: ' + meldung); return []; }
  // Was im leeren Vordruck schon steht, hat SoLo nicht eingetragen
  const blank = new Set(), grund = new Map(); for (const z of leer.values()) for (const f of await lies(z, true)) { if (f.kreuz) grund.set(f.name + '|' + f.ort, f.tinte); if (f.wert) blank.add(f.name + '|' + f.ort + '|' + f.wert); }
  const aus = []; for (const d of neu) { const alle = await lies(d.pfad, true); if (!links.length) { const z = await leererVordruck(alle); if (z) for (const f of await lies(z, true)) { if (f.kreuz) grund.set(f.name + '|' + f.ort, f.tinte); if (f.wert) blank.add(f.name + '|' + f.ort + '|' + f.wert); } } // Was als gewählt gespeichert ist, muss auf der Seite auch als Kreuz zu sehen sein, und umgekehrt
    for (const f of alle.filter((x) => x.kreuz)) { f.tinte -= grund.get(f.name + '|' + f.ort) || 0; if (f.wert && f.tinte < 0.12) m.fund('ernst', d.name + ': Kreuz gespeichert, aber auf der Seite nicht zu sehen: ' + f.hilfe.slice(0, 80) + ' (' + f.ort + ')'); if (!f.wert && f.tinte > 0.12) m.fund('ernst', d.name + ': Auf der Seite ist ein Kreuz zu sehen, das nicht gewählt ist: ' + f.hilfe.slice(0, 80) + ' (' + f.ort + ')'); }
    aus.push({ name: d.name, felder: alle.filter((f) => f.wert && !blank.has(f.name + '|' + f.ort + '|' + f.wert)) }); } return aus;
}
// Wörter und Zahlen vergleichbar: 4.5.1990 = 04.05.1990 = 04051990, 1.450,00 = 1450, DE89 3704 = DE893704
const worte = (t) => glatt(t).toLowerCase().split(/[\s,;/()]+/).filter(Boolean), zahlform = (w) => w.replace(/[^0-9a-zäöüß]/g, '').replace(/^0+(?=\d)/, '');
function kern(w) { const d = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(w); if (d) return d[1].padStart(2, '0') + d[2].padStart(2, '0') + d[3]; const b = /^-?[\d.]+(,\d+)?€?$/.exec(w); return b ? String(parseFloat(w.replace(/€/, '').replace(/\.(?=\d{3})/g, '').replace(',', '.'))) : zahlform(w); }
// soll: [[Datei-Muster, Feld-Muster (Name oder Beschriftung), Wert oder 'x']]; darf: Wörter, die SoLo selbst bildet (Datum heute, amtliche Kürzel)
function vergleiche(m, dateien, soll, wahr, darf = []) {
  for (const [d, feld, wert] of soll) { const da = dateien.filter((x) => d.test(x.name)); if (!da.length) { m.fund('ernst', 'Formular fehlt: ' + d + ' unter ' + dateien.map((x) => x.name).join(', ')); continue; }
    const f = da.reduce((l, x) => l.concat(x.felder), []).filter((x) => feld.test(x.name) || feld.test(x.hilfe)), gleich = (x) => (wert === 'x' ? /^x/.test(x.wert) : wert instanceof RegExp ? wert.test(x.wert) : worte(x.wert).map(kern).join('') === worte(wert).map(kern).join('')); if (!f.some(gleich)) m.fund('ernst', 'Im Formular ' + da[0].name + ' steht bei „' + feld.source + '“ nicht „' + wert + '“, sondern: ' + (f.map((x) => x.wert).slice(0, 5).join(' | ') || 'nichts')); }
  // Nichts, was niemand gesagt hat: jedes Wort in einem Textfeld muss aus einer Eingabe stammen
  const da = new Set(wahr.concat(darf, ...wahr.map((w) => (/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(w) ? w.split('.') : []))).reduce((l, w) => l.concat(worte(w).map(kern)), [])), alles = [...da].join(' '), ganz = wahr.map((w) => zahlform(glatt(w).toLowerCase())).join(' '); for (const d of dateien) for (const f of d.felder) { if (f.kreuz) continue; const fremd = worte(f.wert).map(kern).filter((w) => w && !da.has(w) && !(w.length > 3 && alles.includes(w)) && !(w.length > 1 && ganz.includes(w))); if (fremd.length) m.fund('ernst', 'Im Formular ' + d.name + ' steht etwas, das niemand eingegeben hat: „' + f.wert + '“ (' + (f.hilfe || f.name).slice(0, 80) + ')'); }
}
// Die Lage (Seite und Ecke des Feldes) steht immer dabei: Ein Wert im falschen, gleich beschrifteten Feld fällt auf (Zweitprüfung 28.12.2026, E3)
// Lesbare Zeile je Eintrag: Beschriftung im Vordruck (gekürzt), Seite und Ecke des Feldes, Wert
const kurz = (h0) => { const h = glatt(h0.replace(/[\ue000-\uf8ff]/g, '')); /* Kästchen als Schriftzeichen */ return (h.length > 110 ? h.slice(0, 55) + ' … ' + h.slice(-50) : h).trim(); };
function zeilen(d) { return d.felder.map((f) => (f.hilfe ? kurz(f.hilfe) : f.name) + ' @' + f.ort + ' = ' + f.wert); }
// Erwartete PDF: von Hand gegen die Person geprüft (test/daten/liefer-pdf/<Person>.json). Jede Abweichung ist ein ernster Fund
const PERSONEN = path.join(__dirname, '../../test/daten/liefer-personen');
const SOLL = path.join(__dirname, '../../test/daten/liefer-pdf'), heute = () => new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' });
function pruefeSoll(m, person, id, dateien, hand) {
  const z = path.join(SOLL, person + '.json'), alle = fs.existsSync(z) ? JSON.parse(fs.readFileSync(z, 'utf8')) : {}, ist = {}; dateien.forEach((d) => { ist[d.name] = zeilen(d).map((x) => x.split(heute()).join('<heute>')); }); if (hand) ist['von Hand ergänzen'] = hand;
  if (m.o.gelesen) { const g = path.join(m.o.gelesen, person + '.json'), da = fs.existsSync(g) ? JSON.parse(fs.readFileSync(g, 'utf8')) : {}; da[id] = ist; fs.mkdirSync(m.o.gelesen, { recursive: true }); fs.writeFileSync(g, JSON.stringify(da, null, 1) + '\n'); }
  if (process.env.LIEFER_PDF_NEU) { alle[id] = ist; fs.mkdirSync(SOLL, { recursive: true }); fs.writeFileSync(z, JSON.stringify(alle, null, 1) + '\n'); console.log('   Erwartete PDF neu geschrieben: ' + person + ' ' + id + ' (jede Zeile gegen die Person prüfen)'); return; }
  // Neuer amtlicher Vordruck: Die Erwartung wurde gegen den alten geprüft
  const pz = path.join(PERSONEN, person + '.json'), alt = ((fs.existsSync(pz) ? JSON.parse(fs.readFileSync(pz, 'utf8')) : {})[id] || {}).vordrucke || []; m.vordrucke.forEach((v) => { const a = alt.find((x) => x.name === v.name); if (!a || a.inhalt !== v.inhalt) m.fund('unklar', 'Der leere Vordruck „' + v.name + '“ hat anderen Text oder andere Felder als bei der Zweitprüfung: Erwartung neu prüfen'); });
  const soll = alle[id]; if (!soll) { m.fund('unklar', 'Für ' + person + ', ' + id + ' gibt es noch keine geprüfte Erwartung'); return; }
  for (const n of new Set(Object.keys(soll).concat(Object.keys(ist)))) { if (!ist[n]) { if (n !== 'von Hand ergänzen') m.fund('ernst', 'Formular fehlt: ' + n); } else if (n === 'von Hand ergänzen') { const S = (soll[n] || []).map((x) => (x.zeile)), weg = S.filter((x) => !ist[n].includes(x)), neu = ist[n].filter((x) => !S.includes(x)); if (weg.length) m.fund('ernst', id + ', „von Hand ergänzen“: Der Hinweis fehlt: ' + weg.slice(0, 5).join(' | ')); if (neu.length) m.fund('ernst', id + ', „von Hand ergänzen“: da, aber nicht erwartet: ' + neu.slice(0, 5).join(' | ')); } else if (!soll[n]) m.fund('ernst', 'Formular nicht erwartet: ' + n); else { const weg = soll[n].filter((x) => !ist[n].includes(x)), neu = ist[n].filter((x) => !soll[n].includes(x)); if (weg.length || neu.length) m.fund('ernst', n + ': erwartet, aber nicht da: ' + (weg.slice(0, 5).join(' | ') || '–') + '; da, aber nicht erwartet: ' + (neu.slice(0, 5).join(' | ') || '–')); } }
}
// Was die Person eingegeben hat, ohne SoLos Ergebnis: Grundlage für eine unabhängige Zweitprüfung der erwarteten PDF (test/daten/liefer-personen/<Person>.json)
const HINWEIS = 'Erfundene Person. Alles, was sie in SoLo eingegeben hat, in der Reihenfolge der Seiten, dazu die Adressen der leeren amtlichen Vordrucke mit einer Prüfzahl aus gedrucktem Text und Feldern (inhalt). Zweitprüfung ohne SoLo: Vordruck laden, aus diesen Eingaben von Hand ableiten, was in jedes Feld gehört, erst danach mit test/daten/liefer-pdf/<Person>.json vergleichen. Gleiches gilt für spätere Anträge: Angaben aus früheren Abschnitten sind bekannt und werden nicht noch einmal gefragt. nr: die wievielte Karte mit derselben Überschrift. bestaetigt: nicht selbst eingegeben, sondern mit „Weiter“ bestätigt, was SoLo vorgewählt oder schon eingetragen hatte oder was nicht angetippt wurde. Wo nichts eingegeben und nichts bestätigt wurde, darf im Vordruck nichts stehen, außer es folgt zwingend.';
function eingabenSchreiben(m, person, id, ab) {
  if (!process.env.LIEFER_PDF_NEU && !process.env.LIEFER_EINGABEN_NEU) return; /* LIEFER_EINGABEN_NEU: nur die Eingaben neu schreiben, die erwarteten PDF bleiben */ const z = path.join(PERSONEN, person + '.json'), da = fs.existsSync(z) ? JSON.parse(fs.readFileSync(z, 'utf8')) : {}, l = new Map(); m.eingaben.slice(ab).forEach((e) => { const k = [e.seite, e.wer, e.nr, e.frage].join('|') + (/abgewählt/.test(e.antwort) ? '' : '|' + e.antwort); if (e.bestaetigt) for (const x of [...l.keys()]) if (l.get(x).bestaetigt && l.get(x).seite === e.seite && l.get(x).frage === e.frage && l.get(x).wer === e.wer) l.delete(x); l.set(k, e); });
  da[id] = Object.assign({ eingaben: [...l.values()] }, id === 'check' ? {} : { vordrucke: m.vordrucke }); fs.mkdirSync(PERSONEN, { recursive: true }); const aus = Object.assign({ hinweis: HINWEIS }, da); for (const k of Object.keys(aus)) for (const e of aus[k].eingaben || []) if (/\?$/.test(e.wer)) delete e.wer; fs.writeFileSync(z, JSON.stringify(aus, null, 1) + '\n');
}
module.exports = { handliste, eingabenSchreiben, inhalt, zeilen, pruefeSoll, ausfuellen, vergleiche, lies, netz, hole, kern, worte };
