#!/usr/bin/env node
// Ausfüll-Nachweis (Frage David 25.12.2026: „Wie können wir sicherstellen, dass die angegebenen Formulare auch ausgefüllt werden?“). Workflow vordruck-waechter.yml, Doku docs/PRUEFUNGEN.md.
// Füllt jeden Vordruck, den SoLo ausfüllen kann, am amtlichen Original mit erfundenen Haushalten (tools/ausfuell-haushalte.js), öffnet die Datei neu und prüft ohne den Füll-Code:
//   1. Jeder geplante Eintrag steht im vorgesehenen Feld, vollständig, sichtbar im Ausdruck (pdftotext) und innerhalb des Feldes. 2. Sonst ist nichts eingetragen, Unterschrift und ihr Datum sind leer.
//   3. Was bekannt ist (Vorname, Geburtsdatum, IBAN …), steht in einem Feld, das danach fragt (Beschriftung, Feldhilfe, Feldname). 4. Was nicht passte, steht mit Text in der Liste „selbst eintragen“.
//   5. Jedes Feld des Vordrucks ist ausgefüllt worden, steht in der Liste „selbst eintragen“, bleibt mit Grund leer oder zählt als ungeklärt. Neue ungeklärte Felder und eine geänderte Zuordnung → rot.
// Die Liste der Vordrucke kommt aus dem Code (wie beim Vordruck-Wächter). Nicht ladbare Dateien (403, Zeitlimit) heißen „nicht geprüft“, nie grün. PDFs bleiben im Arbeitsspeicher und in einem temporären Ordner, nie im Repo.
//
//   node tools/ausfuell-nachweis.js [--nur ID,ID] [--bericht datei.md] [--lager Ordner außerhalb des Repos] [--dateien Ordner] [--stand-neu]
// --dateien: örtliche Originale (<Fassung>.pdf) für alte Fassungen oder gesperrte Adressen. --stand-neu: tools/ausfuell-stand.json übernehmen, erst nachdem jede Abweichung am Original angesehen ist.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), src = (n) => require(path.join(ROOT, 'src', n)), V = require('./vordruck-waechter.js'), H = require('./ausfuell-haushalte.js');
const STAND = path.join(__dirname, 'ausfuell-stand.json'), REGELN = path.join(__dirname, 'ausfuell-felder.json');
const W = src('wohngeld-antrag.js'), PA = src('pdf-ausfuellen.js');
const kurz = (t, n) => { const s = String(t).replace(/\s+/g, ' ').trim(); return s.length > (n || 60) ? s.slice(0, (n || 60) - 1) + '…' : s; }, eng = (t) => String(t == null ? '' : t).normalize('NFC').replace(/[\s\u200b]+/g, '');

// ---------------------------------------------------------------- Lesen, unabhängig vom Füll-Code
async function werkzeug() {
  const js = process.env.PDFJS || path.join(ROOT, 'app', 'node_modules', 'pdfjs-dist'), mod = path.join(js, '..'), XF = require(path.join(ROOT, 'test', 'pdfjs-xfa-laden.js')), fk = require(path.join(mod, '@pdf-lib', 'fontkit'));
  const schrift = fs.readFileSync(path.join(ROOT, 'app', 'pdf', 'schrift', 'NotoSans-Regular.ttf')), fontkit = fk.default || fk;
  try { execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); } catch (e) { throw new Error('pdftotext fehlt (Paket poppler-utils)'); }
  return { P: await XF.laden(js), L: require(process.env.PDFLIB_PFAD || path.join(mod, 'pdf-lib')), zeichner: src('schriftzug.js').zeichner(fontkit, schrift), schrift: { fontkit, schrift }, lesen: await import('file://' + path.join(js, 'legacy', 'build', 'pdf.mjs')) };
}
// → { seiten: [Ansicht], felder: [{ name, art: T|K|W|S, aus, wert, rect, seite, tip }], text: [[{ str, x, y, b }]] }
async function felder(Q, bytes, mitText) {
  const doc = await Q.getDocument({ data: new Uint8Array(bytes).slice(), isEvalSupported: false, verbosity: 0 }).promise, aus = { seiten: [], felder: [], text: [] };
  for (let s = 1; s <= doc.numPages; s++) {
    const g = await doc.getPage(s); aus.seiten.push({ view: g.view, dreh: g.rotate });
    for (const w of await g.getAnnotations()) {
      if (w.subtype !== 'Widget' || w.pushButton || !w.fieldName) continue; const k = w.checkBox || w.radioButton, art = k ? 'K' : w.fieldType === 'Tx' ? 'T' : w.fieldType === 'Ch' ? 'W' : 'S', an = String(w.exportValue || w.buttonValue || '');
      aus.felder.push({ name: w.fieldName, art, aus: k ? an : '', wert: k ? (w.fieldValue && w.fieldValue !== 'Off' && String(w.fieldValue) === an ? 'x' : '') : String([].concat(w.fieldValue || '')[0] || '').replace(/\s+/g, ' ').trim(), rect: w.rect, seite: s, tip: w.alternativeText || '', versteckt: !!w.hidden });
    }
    if (mitText) aus.text.push((await g.getTextContent()).items.filter((i) => i.str && i.str.trim()).map((i) => ({ str: i.str, x: i.transform[4], y: i.transform[5], b: i.width })));
  }
  await doc.destroy(); return aus;
}
// Was steht wirklich auf dem Papier? Wörter mit Lage aus pdftotext (anderes Programm als beim Füllen)
function woerter(bytes, seiten) {
  const o = fs.mkdtempSync(path.join(os.tmpdir(), 'nachweis')), f = path.join(o, 'a.pdf'); let t;
  try { fs.writeFileSync(f, bytes); t = execFileSync('pdftotext', ['-bbox', '-enc', 'UTF-8', f, '-'], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } finally { fs.rmSync(o, { recursive: true, force: true }); }
  const z = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
  return t.split('<page ').slice(1).map((p, i) => { const v = (seiten[i] || { view: [0, 0, 0, 0] }).view; return [...p.matchAll(/<word xMin="([\d.-]+)" yMin="([\d.-]+)" xMax="([\d.-]+)" yMax="([\d.-]+)">([^<]*)</g)].map((m) => ({ x0: +m[1] + v[0], x1: +m[3] + v[0], y0: v[3] - m[4], y1: v[3] - m[2], str: z(m[5]) })); });
}
// Beschriftung neben einem Feld: links, darüber, im Feld selbst, bei Kreuzen auch rechts
function neben(L, f) {
  const [x0, y0, x1, y1] = f.rect, t = L.text[f.seite - 1] || [], m = (y0 + y1) / 2, nah = (l, fn) => l.map((i) => [fn(i), i]).sort((a, b) => a[0] - b[0]).slice(0, 2).map((x) => x[1].str).join(' ');
  if (f.art === 'K') { const r = t.filter((i) => Math.abs(i.y + 3 - m) < 7 && i.x >= x1 - 3 && i.x - x1 < 40), l = t.filter((i) => Math.abs(i.y + 3 - m) < 7 && i.x + i.b <= x0 + 3 && x0 - i.x - i.b < 40); return nah(r, (i) => i.x) || nah(l, (i) => -i.x); }
  const li = t.filter((i) => Math.abs(i.y + 3 - m) < 8 && i.x + i.b <= x0 + 4 && x0 - i.x - i.b < 160), ob = t.filter((i) => i.y >= y1 - 3 && i.y - y1 < 16 && i.x < x1 && i.x + i.b > x0), inn = t.filter((i) => i.y > y0 && i.y < y1 && i.x < x1 && i.x + i.b > x0);
  return [nah(inn, (i) => -i.y), nah(ob, (i) => i.y), nah(li, (i) => -i.x)].filter(Boolean).join(' | ');
}

// ---------------------------------------------------------------- Soll: Eintrag → Felder
const gewaehlt = (e) => e.wert == null;
// → [{ name, aus|null, werte: [erlaubte Schreibweisen] | null (Kreuz) }]; null = dieser Vordruck hat dafür kein Feld
function ziele(fa, e, art) {
  if (fa.vordruck) return typeof e.ja === 'boolean' ? [{ name: e.feld, anfang: e.ja ? 'ja' : 'nein', werte: null }] : [{ name: e.feld, aus: null, werte: e.kreuz ? null : [e.wert] }];
  const s = art && /^SB-/.test(art) ? src('ausweis-antrag.js').sonderziel(art, e) : null; if (s) return [{ name: s[0], aus: null, werte: [s[1]], alle: true }];
  const z = (fa.felder || {})[e.k]; if (!z) return fa.kopf && fa.kopf[e.k] ? [{ name: fa.kopf[e.k], aus: null, werte: [e.wert], alle: true }] : null;
  if (z.felder || (e.k === 'iban' && fa.iban)) { const l = z.teile || fa.iban, n = z.felder || z; let ab = 0; return l.map((g, i) => { const w = String(e.wert).slice(ab, ab + g); ab += g; return { name: n[i], aus: null, werte: [w] }; }).filter((x) => x.werte[0]); }
  const w = gewaehlt(e) ? null : [e.wert].concat(e.oder || [], /^[\d.]+,00$/.test(e.wert) ? [e.wert.slice(0, -3)] : [], / *, geb\. /.test(e.wert) ? [e.wert.split(', geb. ')[0]] : []);
  return [Array.isArray(z) ? { name: z[0], aus: z[1], werte: w } : { name: z, aus: null, werte: w, oft: (fa.mehrfach || {})[z] }];
}
const trifft = (z, f) => f.name === z.name && (z.anfang || z.aus == null || f.aus === z.aus);

// ---------------------------------------------------------------- Bedeutung: Bekannte Angabe ↔ Beschriftung
const SINN = { vor: /vor-?\s?name/i, nach: /(nach|familien|ehe|zu)-?name|(^|[^a-zäöü-])name/i, geb: /geb(urts)?[-_. ]?(dat|am\b|tag)|geboren|geb\./i, geburtsort: /geburts?-?_?ort|geboren|\bin\b/i, strasse: /stra(ß|ss)e|anschrift|adresse|wohnhaft|\bstr/i, plz: /plz|postleitzahl|anschrift|adresse/i, ort: /ort\b|(^|[^a-z])ort|stadt|gemeinde|anschrift|adresse|wohn/i, tel: /tele?fon|tel\b|rufnummer|kontakt|erreich/i, iban: /iban|konto|bank/i, staat: /staats|nationalit/i };
function bekannt(f) {
  const m = new Map(), dazu = (v, k) => { const s = eng(v); if (s.length > 1) m.set(s, (m.get(s) || []).concat(k)); };
  f.a.personen.forEach((p) => { dazu(p.vor, 'vor'); dazu(p.nach, 'nach'); dazu(p.geb, 'geb'); dazu(p.tel, 'tel'); if (p.str) { dazu(p.str + p.nr, 'strasse'); dazu(p.str, 'strasse'); dazu(p.plz, 'plz'); dazu(p.plz + p.ort, 'ort'); dazu(p.ort, 'ort'); } }); dazu((f.privat || {}).iban, 'iban'); return m;
}
// Feldhilfe, dann Feldname, dann Beschriftung: Die erste Quelle, die überhaupt etwas Bekanntes nennt, entscheidet
function sinn(arten, quellen) {
  for (const q of quellen) { const da = Object.keys(SINN).filter((k) => SINN[k].test(q || '')); if (da.length) return da.some((k) => arten.includes(k)) ? 'ja' : 'nein'; }
  return 'unklar';
}
const UNTERSCHRIFT = /unterschrift|signatur|ort,? ?datum|datum,? ?ort/i;

// ---------------------------------------------------------------- Ein ausgefülltes Blatt prüfen
// leer, voll: felder(); blatt: Wörter; f: Haushalt; erg: Rückgabe von fuellen(); hand: [[Kürzel, Text]] → { fehler: [], gefuellt: Set('Name=Kreuz'), sicher, unklar }
function pruefe(fa, art, leer, voll, wLeer, wVoll, f, erg, hand) {
  const fehler = [], gefuellt = new Map(), weg = new Set([].concat(erg.zuLang || [], erg.ohneFeld || [])), kennung = (x) => x.name + (x.art === 'K' ? '=' + x.aus : ''), kuerzel = hand.map((h) => h[0]), melde = (t) => fehler.push(t);
  const war = new Map(leer.felder.map((x) => [kennung(x) + '@' + x.seite + '/' + x.rect.map(Math.round), x.wert])), an = voll.felder.filter((x) => x.wert && x.wert !== war.get(kennung(x) + '@' + x.seite + '/' + x.rect.map(Math.round)));
  const wissen = bekannt(f), blattLeer = erg.blattLeer || erg.nameZuLang || erg.leer; let unklar = 0;
  for (const e of f.liste) {
    const k = f.schluessel(e), z = ziele(fa, e, art), raus = blattLeer || weg.has(k) || weg.has(e.feld) || [...weg].some((x) => /^zeile:/.test(x) && k.startsWith(x.slice(6)));
    if (!z) { if (!(erg.ohneFeld || []).includes(k) && !(fa.wiederholt || []).includes(k)) melde('Eintrag „' + k + '“ hat kein Feld und wird nicht gemeldet'); continue; }
    for (const y of z) {
      const l = voll.felder.filter((x) => trifft(y, x)), stimmt = (x) => x.wert && (y.werte ? y.werte.some((v) => eng(v) === eng(x.wert)) : x.wert === 'x');
      if (raus) { if (l.some((x) => stimmt(x) && !gefuellt.has(x))) l.filter(stimmt).forEach((x) => gefuellt.set(x, k)); continue; }
      // Ja/Nein-Knöpfe des Jobcenters: Welcher Knopf „Ja“ heißt, sagt der Text daneben, nicht der Füll-Code
      if (z.length === 1 && y.anfang && l.length) {
        const ist = l.filter((x) => x.wert), wort = ist.length === 1 ? neben(leer, ist[0]) : ''; ist.forEach((x) => gefuellt.set(x, k));
        if (ist.length !== 1) melde('Eintrag „' + k + '“: ' + ist.length + ' Knöpfe angekreuzt statt einem'); else if (!new RegExp('^' + y.anfang + '\\b', 'i').test(wort)) melde('Eintrag „' + k + '“: Neben dem angekreuzten Knopf steht „' + kurz(wort, 40) + '“'); continue;
      }
      if (!l.length) { melde('Eintrag „' + k + '“: Feld „' + kurz(y.name) + '“ gibt es nicht'); continue; }
      if ((!y.alle && l.length !== (y.oft || 1)) || !l.every(stimmt)) { melde('Eintrag „' + k + '“ steht nicht richtig in „' + kurz(y.name) + '“: ' + (l.map((x) => x.wert || 'leer').join(', ')) + (y.werte ? ' statt ' + kurz(y.werte[0], 40) : ' statt Kreuz')); continue; }
      l.forEach((x) => gefuellt.set(x, k));
      const jn = !y.werte && /(?:_|^)(ja|j|nein|n)$/.exec(k); if (jn) l.forEach((x) => { const t = neben(leer, x); if ((jn[1][0] === 'j' ? /^nein\b/i : /^ja\b/i).test(t)) melde('Kreuz „' + k + '“ steht neben „' + kurz(t, 40) + '“'); });
      if (y.werte) for (const x of l) {
        const arten = wissen.get(eng(x.wert)); if (arten && z.length === 1) { const s = sinn(arten, [x.tip, x.name.replace(/_/g, ' '), neben(leer, x)]); if (s === 'nein') melde('„' + kurz(x.wert, 30) + '“ (' + arten[0] + ') steht in einem Feld, das etwas anderes fragt: ' + kurz([x.tip, x.name, neben(leer, x)].filter(Boolean).join(' / '), 140)); if (s === 'unklar') unklar++; }
        sichtbar(x, wLeer, wVoll, voll.seiten, melde, k);
      }
    }
  }
  an.filter((x) => !gefuellt.has(x)).forEach((x) => melde('nicht geplant, aber eingetragen: „' + kurz(kennung(x)) + '“ = ' + kurz(x.wert, 40)));
  an.filter((x) => UNTERSCHRIFT.test(x.name + ' ' + x.tip)).forEach((x) => melde('Unterschrift oder ihr Datum ausgefüllt: „' + kurz(kennung(x)) + '“'));
  // Nicht eingetragen → der Mensch muss es erfahren
  if (blattLeer) { if (!hand.length) melde('Blatt leer, aber keine Liste „selbst eintragen“'); }
  else weg.forEach((k) => { if (!kuerzel.some((h) => h === k || h.endsWith(':' + k) || /^zuLang/.test(h)) && !(erg.ohneFeld || []).includes(k)) melde('„' + k + '“ passte nicht ins Feld und steht nicht in „selbst eintragen“'); });
  (erg.ohneFeld || []).filter((k) => !(fa.wiederholt || []).includes(k) && !kuerzel.some((h) => h === k || h.endsWith(':' + k))).forEach((k) => melde('„' + k + '“ hat in diesem Vordruck kein Feld und steht nicht in „selbst eintragen“'));
  hand.filter((h) => !h[1] || /undefined|null|NaN/.test(h[1])).forEach((h) => melde('„selbst eintragen“ ohne Text: ' + h[0]));
  if (!kuerzel.some((h) => /^unterschrift/.test(h))) melde('Unterschrift fehlt in „selbst eintragen“');
  return { fehler, gefuellt: new Set([...gefuellt.keys()].filter((x) => x.wert).map(kennung)), unklar, zahl: gefuellt.size };
}
const LATEIN = /^[\u0020-\u007e\u00a0-\u00ff\u20ac\u2013\u201e\u201c]*$/;
function sichtbar(x, wLeer, wVoll, seiten, melde, k) {
  if (x.art !== 'T' || !LATEIN.test(x.wert) || (seiten[x.seite - 1] || {}).dreh) return; const [x0, y0, x1, y1] = x.rect; // fremde Buchstaben zeichnet SoLo als Umrisse: kein lesbarer Text im PDF, Test test-buchstaben
  const alt = new Set((wLeer[x.seite - 1] || []).map((w) => w.str + '@' + Math.round(w.x0) + '/' + Math.round(w.y0))), da = (wVoll[x.seite - 1] || []).filter((w) => !alt.has(w.str + '@' + Math.round(w.x0) + '/' + Math.round(w.y0)) && (w.y0 + w.y1) / 2 > y0 - 1 && (w.y0 + w.y1) / 2 < y1 + 1 && w.x1 > x0 - 1 && w.x0 < x1 + 1);
  da.sort((a, b) => (Math.abs(a.y1 - b.y1) < 4 ? a.x0 - b.x0 : b.y1 - a.y1)); // Kästchenfelder liefert pdftotext nicht immer in Leserichtung
  if (!eng(da.map((w) => w.str).join('')).includes(eng(x.wert))) { melde('„' + k + '“ ist im Ausdruck nicht vollständig zu lesen: „' + kurz(da.map((w) => w.str).join(' ')) + '“ statt „' + kurz(x.wert) + '“ (' + kurz(x.name) + ')'); return; }
  const eigen = da.filter((w) => eng(x.wert).includes(eng(w.str))), rechts = Math.max(...eigen.map((w) => w.x1), 0), klein = Math.min(...eigen.map((w) => w.y1 - w.y0), 99);
  if (rechts > x1 + 2) melde('„' + k + '“ ragt ' + Math.round(rechts - x1) + ' Punkt aus dem Feld „' + kurz(x.name) + '“: „' + kurz(x.wert) + '“'); if (klein < 5) melde('„' + k + '“ ist zu klein gedruckt (' + klein.toFixed(1) + ' Punkt): „' + kurz(x.wert) + '“');
}
module.exports = { werkzeug, felder, woerter, neben, ziele, trifft, sinn, bekannt, pruefe, sichtbar, SINN, STAND, REGELN, kurz };
