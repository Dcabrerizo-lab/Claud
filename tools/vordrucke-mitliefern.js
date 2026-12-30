// Leere amtliche Vordrucke für „Vordrucke mitliefern“ holen (Auftrag David 25.12.2026, Anleitung docs/VORDRUCKE-LAENDER.md, Abschnitt „Mitliefern“).
// Die PDFs kommen NIE ins Repo und nicht in Artefakte: Ziel ist ein Ordner außerhalb des Projekts. Mitliefern ist erlaubt (David 30.12.2026); veröffentlichen erst, wenn die Datenschutzerklärung ergänzt ist (E28).
//   node tools/vordrucke-mitliefern.js --nach <Ordner> [--lager <Ordner mit <Kennung>.pdf>] [--nur WG-BY,KG1]   holen, prüfen, ablegen (liste.json + <Prüfwert>.pdf)
//   node tools/vordrucke-mitliefern.js --zahlen <Ordner>                                                       Größe gesamt und je Bundesland
// Danach bauen: VORDRUCKE_MITLIEFERN=daneben VORDRUCKE_ORDNER=<Ordner> [VORDRUCKE_LAND=BY] UMFANG=start node scripts/build.js (innen statt daneben: in die Datei)
// Aufgenommen wird nur, was SoLo sicher kennt: richtige Fassung am Fingerabdruck der Felder UND derselbe Text wie in docs/vordruck-stand.json. Sperren werden nie umgangen: fehlt eine Datei, gilt in der App der Weg ohne sie.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..'), LAENDER = ['BW', 'BY', 'BE', 'BB', 'HB', 'HH', 'HE', 'MV', 'NI', 'NW', 'RP', 'SL', 'SN', 'ST', 'SH', 'TH'];
const AGS = ['', 'SH', 'HH', 'NI', 'HB', 'NW', 'HE', 'RP', 'BW', 'BY', 'SL', 'BE', 'BB', 'MV', 'SN', 'ST', 'TH'], FEST = { 'SGB12-H': 'NI', 'SGB12-SR': 'BY', LPG: 'BY', 'VAEM-K': 'NW', 'VAEM-S': 'BW' };
// Eine mitgelieferte Datei kann veralten: höchstens TAGE nach dem Abruf benutzen, bei bekanntem Enddatum des Vordrucks nur bis dahin. Danach gilt in der App der Weg ohne sie
const TAGE = 60, ENDE = { 'WG-BY': '2027-02-28' /* Bekanntmachung BayMBl. 2022 Nr. 166, docs/VORDRUCKE-LAENDER.md; nach Prüfung der neuen Fassung anpassen */ };
const giltBis = (id, abruf) => { const d = new Date(abruf + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + TAGE); return [d.toISOString().slice(0, 10), ENDE[id.split('#')[0]]].filter(Boolean).sort()[0]; };
// Tag des Herunterladens steht neben der Datei (<Kennung>.pdf.abruf); das Änderungsdatum der Datei sagt darüber nichts
const abrufVon = (f) => { const t = fs.existsSync(f + '.abruf') ? fs.readFileSync(f + '.abruf', 'utf8').trim() : ''; return /^\d{4}-\d\d-\d\d$/.test(t) ? t : ''; };
const ausserhalb = (o) => path.relative(ROOT, path.resolve(o)).startsWith('..');
// Kürzel (abrufId in src/antragsweg-app.js) → Länder, in denen SoLo die Datei anbietet; null = bundesweit
function laender(id, D) {
  const n = id.split('#')[0], x = (D[n] || [])[parseInt(id.split('#')[1], 10)] || {}, m = /^(?:WGL?|WBS|SB)-([A-Z]{2})(?:_|$)/.exec(n);
  if (x.kreis) return [...new Set(x.kreis.map((k) => AGS[+k.slice(0, 2)]))]; if (x.land) return x.land; if (FEST[n]) return [FEST[n]]; if (m) return [m[1]];
  if (n === 'EG-BUND') return LAENDER.filter((l) => !['BY', 'BW'].concat(x.ohne || []).includes(l)); // Bayern und Baden-Württemberg haben eigene Vordrucke
  return null;
}
const passt = (id, land, D) => { const l = laender(id, D); return !land || !l || l.includes(land); };
// Für den Bau: Ordner lesen, jede Datei gegen ihren Prüfwert prüfen → { tabelle: { id: [Datei, 'sha256-…', Abruf, gilt bis] }, abgelaufen: [id], dateien: { Datei: Bytes } }
function lade(ordner, land, D, heute) {
  if (!ordner) throw new Error('VORDRUCKE_ORDNER fehlt (node tools/vordrucke-mitliefern.js --nach <Ordner>)'); if (!ausserhalb(ordner)) throw new Error('Amtliche PDFs nie in den Projektordner: ' + ordner);
  if (land && !LAENDER.includes(land)) throw new Error('Unbekanntes Bundesland: ' + land);
  const liste = JSON.parse(fs.readFileSync(path.join(ordner, 'liste.json'), 'utf8')), tabelle = {}, dateien = {}, abgelaufen = [], tag = heute || new Date().toISOString().slice(0, 10);
  Object.keys(liste).filter((id) => passt(id, land, D)).sort().forEach((id) => {
    const e = liste[id]; if (!/^\d{4}-\d\d-\d\d$/.test(e.abruf || '')) throw new Error('Abrufdatum fehlt: ' + id + ' (Ordner neu holen)'); const bis = giltBis(id, e.abruf); if (bis < tag) { abgelaufen.push(id); return; }
    const b = dateien[e.datei] || fs.readFileSync(path.join(ordner, path.basename(e.datei))), h = crypto.createHash('sha256').update(b);
    if (h.copy().digest('hex') !== e.sha256) throw new Error('Datei verändert: ' + e.datei + ' (' + id + ')'); dateien[e.datei] = b; tabelle[id] = [e.datei, 'sha256-' + h.digest('base64'), e.abruf, bis];
  });
  return { tabelle, dateien, abgelaufen };
}
const app = () => { const r = require('../scripts/build.js').render({ umfang: 'start', vordrucke: null }); return new Function(r.antragswegCode + '; return AntragswegApp;')(); };
function zahlen(ordner, D) {
  const mb = (n) => (n / 1e6).toFixed(1).replace('.', ',') + ' MB', gepackt = {};
  const zeile = (land) => { const d = lade(ordner, land, D).dateien, n = Object.keys(d), s = (f) => n.reduce((a, x) => a + f(x), 0); return [n.length, mb(s((x) => d[x].length)), mb(s((x) => gepackt[x] || (gepackt[x] = zlib.deflateRawSync(d[x], { level: 9 }).length))), mb(s((x) => Math.ceil(d[x].length / 3) * 4))]; };
  return ['| Auswahl | Dateien | Größe | gepackt | in der Einzeldatei |', '|---|---|---|---|---|'].concat(['', ...LAENDER].map((l) => '| ' + [l || 'alle'].concat(zeile(l)).join(' | ') + ' |')).join('\n');
}
async function main(a) {
  const wert = (n) => { const i = a.indexOf(n); return i < 0 ? '' : a[i + 1]; }, A = app();
  if (wert('--zahlen')) { console.log(zahlen(wert('--zahlen'), A.DATEIEN)); return 0; }
  const nach = wert('--nach'), lager = wert('--lager'); if (!nach || !ausserhalb(nach)) throw new Error('--nach <Ordner außerhalb des Projekts> fehlt: amtliche PDFs nie ins Repo');
  const V = require('./vordruck-waechter.js'), L = V.liste(), stand = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'vordruck-stand.json'), 'utf8')).vordrucke, w = await V.werkzeug(), adr = A.abrufListe(), nur = wert('--nur').split(',').filter(Boolean), roh = new Map(), liste = {}, ohne = [];
  fs.mkdirSync(nach, { recursive: true }); fs.readdirSync(nach).filter((f) => /^[0-9a-f]{16}\.pdf$/.test(f)).forEach((f) => fs.unlinkSync(path.join(nach, f)));
  for (const id of Object.keys(adr).filter((x) => !nur.length || nur.includes(x.split('#')[0]))) {
    const n = id.split('#')[0].replace(/^JC-/, ''), v = L.vordrucke.find((x) => x.url === adr[id] && (x.id === n || x.id === 'ggeld-' + n || x.id.startsWith(n + '-'))) || L.vordrucke.find((x) => x.url === adr[id]);
    const nicht = (t) => { ohne.push(id + ': ' + t); console.log('– ' + id + ': ' + t); }; if (!v) { nicht('fehlt im Vordruck-Wächter'); continue; }
    if (!roh.has(v.url)) {
      const da = lager && [v.id, n].map((x) => path.join(lager, x + '.pdf')).find((f) => fs.existsSync(f)), r = da ? { status: 200, typ: '', bytes: fs.readFileSync(da) } : lager && a.includes('--ohne-netz') ? { fehler: 'keine örtliche Datei' } : await V.hole(v.url), l = V.lage(r, 'pdf');
      let e; if (l) e = { nicht: l.tot || l.nicht }; else try { e = await V.lesen(w, r.bytes, L.fassungen); e.bytes = r.bytes; e.abruf = da ? abrufVon(da) : new Date().toISOString().slice(0, 10); } catch (x) { e = { nicht: 'nicht lesbar (' + x.message + ')' }; } roh.set(v.url, e);
    }
    const e = roh.get(v.url), s = stand[v.id]; if (e.nicht) { nicht(e.nicht); continue; } if (!e.abruf) { nicht('Abrufdatum unbekannt (Datei <Kennung>.pdf.abruf mit jjjj-mm-tt fehlt im Ordner von --lager)'); continue; }
    if (!v.fassungen.some((x) => x.id === e.fassung)) { nicht('unbekannte Fassung, erst der Vordruck-Wächter'); continue; }
    if (s && s.text && JSON.stringify(s.text) !== JSON.stringify(e.text)) { nicht('Text geändert, erst der Vordruck-Wächter'); continue; }
    const sha256 = crypto.createHash('sha256').update(e.bytes).digest('hex'), datei = sha256.slice(0, 16) + '.pdf'; fs.writeFileSync(path.join(nach, datei), e.bytes); liste[id] = { datei, sha256, groesse: e.bytes.length, fassung: e.fassung, url: v.url, abruf: e.abruf };
    console.log('✓ ' + id + ' ' + e.fassung + (s && s.text ? '' : ' (kein Vergleichsstand für den Text)'));
  }
  fs.writeFileSync(path.join(nach, 'liste.json'), JSON.stringify(liste, null, 1) + '\n');
  console.log('\n' + Object.keys(liste).length + ' von ' + (Object.keys(liste).length + ohne.length) + ' Vordrucken bereit in ' + nach + '. Nicht veröffentlichen, bis die Datenschutzerklärung ergänzt ist (E28).' + (ohne.length ? '\nIn der App weiter mit eigenem Herunterladen:\n' + ohne.join('\n') : ''));
  return 0;
}
module.exports = { abrufVon, TAGE, ENDE, giltBis, lade, laender, passt, zahlen, ausserhalb, LAENDER };
if (require.main === module) main(process.argv.slice(2)).then((c) => process.exit(c), (e) => { console.error(e.message); process.exit(2); });
