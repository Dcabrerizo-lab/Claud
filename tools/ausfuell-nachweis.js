#!/usr/bin/env node
// Ausfüll-Nachweis (Frage David 25.12.2026: „Wie können wir sicherstellen, dass die angegebenen Formulare auch ausgefüllt werden?“). Workflow vordruck-waechter.yml, Doku docs/PRUEFUNGEN.md.
// Füllt jeden Vordruck, den SoLo ausfüllen kann, am amtlichen Original mit erfundenen Haushalten (tools/ausfuell-haushalte.js), öffnet die Datei neu und prüft ohne den Füll-Code:
//   1. Jeder geplante Eintrag steht im vorgesehenen Feld, vollständig, sichtbar im Ausdruck (pdftotext) und innerhalb des Feldes. 2. Sonst ist nichts eingetragen, Unterschrift und ihr Datum sind leer.
//   3. Was bekannt ist (Vorname, Geburtsdatum, IBAN …), steht in einem Feld, das danach fragt (Beschriftung, Feldhilfe, Feldname). 4. Was nicht passte, steht mit Text in der Liste „selbst eintragen“.
//   5. Jedes Feld des Vordrucks ist ausgefüllt worden, steht in der Liste „selbst eintragen“, bleibt mit Grund leer oder zählt als ungeklärt. Neue ungeklärte Felder und eine geänderte Zuordnung → rot.
// Die Liste der Vordrucke kommt aus dem Code (wie beim Vordruck-Wächter). Nicht ladbare Dateien (403, Zeitlimit) heißen „nicht geprüft“, nie grün. PDFs bleiben im Arbeitsspeicher und in einem temporären Ordner, nie im Repo.
//
//   node tools/ausfuell-nachweis.js [--nur ID,ID] [--bericht datei.md] [--lager Ordner außerhalb des Repos] [--dateien Ordner] [--teil 1/4] [--offen] [--vorschlag datei.json] [--stand-neu]
// --offen: ungeklärte Felder mit Beschriftung und alle Kürzel aus „selbst eintragen“ ausgeben (Hilfe für tools/ausfuell-felder.json).
// --dateien: örtliche Originale (<Kennung>.pdf, alte Fassung <Kennung>@<Fassung>.pdf) für alte Fassungen oder gesperrte Adressen. --stand-neu: tools/ausfuell-stand.json übernehmen, erst nachdem jede Abweichung am Original angesehen ist.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), src = (n) => require(path.join(ROOT, 'src', n)), V = require('./vordruck-waechter.js'), H = require('./ausfuell-haushalte.js');
const STAND = path.join(__dirname, 'ausfuell-stand.json'), REGELN = path.join(__dirname, 'ausfuell-felder.json');
const kurz = (t, n) => { const s = String(t).replace(/\s+/g, ' ').trim(); return s.length > (n || 60) ? s.slice(0, (n || 60) - 1) + '…' : s; }, eng = (t) => String(t == null ? '' : t).normalize('NFC').replace(/[\s\u200b]+/g, '');

// ---------------------------------------------------------------- Lesen, unabhängig vom Füll-Code
async function werkzeug() {
  const js = process.env.PDFJS || path.join(ROOT, 'app', 'node_modules', 'pdfjs-dist'), mod = path.join(js, '..'), XF = require(path.join(ROOT, 'test', 'pdfjs-xfa-laden.js')), fk = require(path.join(mod, '@pdf-lib', 'fontkit'));
  const schrift = fs.readFileSync(path.join(ROOT, 'app', 'pdf', 'schrift', 'NotoSans-Regular.ttf')), fontkit = fk.default || fk;
  try { execFileSync('pdftotext', ['-v'], { stdio: 'ignore' }); } catch (e) { throw new Error('pdftotext fehlt (Paket poppler-utils)'); }
  // In Node teilen sich beide pdf.js denselben Worker (globalThis.pdfjsWorker, der zuerst geladene gilt): den reparierten zuerst laden, sonst füllt P die eingebetteten Daten (XFA) wie das unreparierte (Fund 26.12.2026, test-vordrucke-mitliefern-browser.js)
  const P = await XF.laden(js); await import(P.GlobalWorkerOptions.workerSrc);
  return { P, L: require(process.env.PDFLIB_PFAD || path.join(mod, 'pdf-lib')), zeichner: src('schriftzug.js').zeichner(fontkit, schrift), schrift: { fontkit, schrift }, lesen: await import('file://' + path.join(js, 'legacy', 'build', 'pdf.mjs')) };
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
// Werte mit Umlaut oder fremden Buchstaben zeichnet SoLo in manchen Vordrucken als Umrisse (src/schriftzug.js): kein Text in der Datei, aber auf dem Papier. → Map „Seite@Rechteck“ → { zahl: Linienzüge, box im Feld }
const ORTVON = (seite, rect) => seite + '@' + rect.map(Math.round);
async function umrisse(Q, bytes) {
  const doc = await Q.getDocument({ data: new Uint8Array(bytes).slice(), isEvalSupported: false, verbosity: 0 }).promise, aus = new Map(), O = Q.OPS;
  for (let s = 1; s <= doc.numPages; s++) {
    const o = await (await doc.getPage(s)).getOperatorList(); let k = '';
    o.fnArray.forEach((f, i) => { const a = o.argsArray[i]; if (f === O.beginAnnotation) k = ORTVON(s, a[1]); else if (f === O.endAnnotation) k = ''; else if (k && f === O.constructPath) { const n = a[0].filter((x) => x === O.moveTo).length; if (n && (!aus.has(k) || aus.get(k).zahl < n)) aus.set(k, { zahl: n, box: Array.from(a[2]) }); } });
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
// Steht im leeren Original schon eine bestimmte Stelle (Anschrift, Telefon, Mail, Konto, Aktenzeichen)? Sie darf im ausgefüllten Antrag nur bleiben, wenn sie zum Wohnort gehört (Fund L3, 26.12.2026: Dresdner Behörde bei Leipzig)
const STELLE = /(^|\D)\d{5} [A-ZÄÖÜ][a-zäöüß]|@\w|\bTel(efon|\.|:)|\bFax\b|\bIBAN\b|\bDE\d{2} ?\d{4}|Landeshauptstadt|Landkreis|Landratsamt|\w*(verwaltung|behörde|stelle|amt|magistrat|kasse)\b(?! auswählen)|\b(Stadt|Gemeinde|Markt|Kreis|Region|Bezirk) [A-ZÄÖÜ]|(^|[^\d.,])0[1-9]\d{1,4} ?[\/ -] ?\d{3,}|\bAz\b|Aktenzeichen/;
// Druckvermerk des Vordrucks (Formularnummer der Vordruckstelle, z. B. Sachsen-Anhalt „vdr“): gehört zum Blatt, keine Behörde und kein Konto
const DRUCKVERMERK = (x) => x.name === 'vdr' && /Vordruckstelle/.test(x.wert);
const fremdeStelle = (x, liste) => x.art === 'T' && !DRUCKVERMERK(x) && x.vorher && x.wert === x.vorher && STELLE.test(x.wert) && !(liste && liste.dresden && /\bDresden\b/.test(x.wert));
// Ausnahme: Kästchen „Antragsteller“ neben der Unterschrift (ZBFS Nr. 1700). Es sagt, wer unterschreibt, und wird nur bei „Ich selbst“ angekreuzt
const WER_UNTERSCHREIBT = /^Unterschrift_Antragsteller(_2)?$/;
const UNTERSCHRIFT = /unterschrift|signatur|ort,? ?datum|datum,? ?ort/i;

// ---------------------------------------------------------------- Ein ausgefülltes Blatt prüfen
// leer, voll: felder(); blatt: Wörter; f: Haushalt; erg: Rückgabe von fuellen(); hand: [[Kürzel, Text]] → { fehler: [], gefuellt: Set('Name=Kreuz'), sicher, unklar }
// Felder ohne eigene Beschriftung, deren Name täuscht: am Bild angesehen (RP: Tabelle, unter „Name“ steht „Vorname“; 25.12.2026)
const ANGESEHEN = { 'RP-2025-05': ['Name-2', 'Name-4', 'Name-6'], 'LPG-2026-09': ['Straße', 'Straße_2'] }; // LPG: Die Feldhilfe sagt „Wohnort“, davor steht „Straße“ (am Bild geprüft 27.12.2026)
function pruefe(fa, art, leer, voll, wLeer, wVoll, f, erg, hand) {
  const fehler = [], gefuellt = new Map(), weg = new Set([].concat(erg.zuLang || [], erg.ohneFeld || [])), kennung = (x) => x.name + (x.art === 'K' ? '=' + x.aus : ''), kuerzel = hand.map((h) => h[0]), melde = (t) => fehler.push(t);
  const war = new Map(leer.felder.map((x) => [kennung(x) + '@' + x.seite + '/' + x.rect.map(Math.round), x.wert])); voll.felder.forEach((x) => { x.vorher = war.get(kennung(x) + '@' + x.seite + '/' + x.rect.map(Math.round)); }); const an = voll.felder.filter((x) => x.wert && x.wert !== war.get(kennung(x) + '@' + x.seite + '/' + x.rect.map(Math.round)));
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
        const arten = wissen.get(eng(x.wert)); if (arten && z.length === 1 && !(ANGESEHEN[fa.id] || []).includes(x.name)) { const s = sinn(arten, [x.tip, x.name.replace(/_/g, ' '), neben(leer, x)]); if (s === 'nein') melde('„' + kurz(x.wert, 30) + '“ (' + arten[0] + ') steht in einem Feld, das etwas anderes fragt: ' + kurz([x.tip, x.name, neben(leer, x)].filter(Boolean).join(' / '), 140)); if (s === 'unklar') unklar++; }
        sichtbar(x, wLeer, wVoll, voll.seiten, melde, k, voll.umriss);
      }
    }
  }
  an.filter((x) => !gefuellt.has(x)).forEach((x) => melde('nicht geplant, aber eingetragen: „' + kurz(kennung(x)) + '“ = ' + kurz(x.wert, 40)));
  voll.felder.filter((x) => fremdeStelle(x, f.liste)).forEach((x) => melde('vorgedruckte Behörde, Nummer oder Konto blieb stehen: „' + kurz(kennung(x)) + '“ = ' + kurz(x.wert, 80)));
  an.filter((x) => !(x.art === 'K' && WER_UNTERSCHREIBT.test(x.name)) && UNTERSCHRIFT.test(x.name + ' ' + x.tip + ' ' + (x.art === 'T' ? neben(leer, x) : ''))).forEach((x) => melde('Unterschrift oder ihr Datum ausgefüllt: „' + kurz(kennung(x)) + '“'));
  // Nicht eingetragen → der Mensch muss es erfahren
  if (blattLeer) { if (!hand.length) melde('Blatt leer, aber keine Liste „selbst eintragen“'); }
  else weg.forEach((k) => { if (!kuerzel.some((h) => h === k || h.endsWith(':' + k) || /^zuLang/.test(h)) && !(erg.ohneFeld || []).includes(k)) melde('„' + k + '“ passte nicht ins Feld und steht nicht in „selbst eintragen“'); });
  (erg.ohneFeld || []).filter((k) => !(fa.wiederholt || []).includes(k) && !kuerzel.some((h) => h === k || h.endsWith(':' + k))).forEach((k) => melde('„' + k + '“ hat in diesem Vordruck kein Feld und steht nicht in „selbst eintragen“'));
  hand.filter((h) => !h[1] || /undefined|null|NaN/.test(h[1])).forEach((h) => melde('„selbst eintragen“ ohne Text: ' + h[0]));
  if (!kuerzel.some((h) => /^unterschrift/.test(h))) melde('Unterschrift fehlt in „selbst eintragen“');
  return { fehler, gefuellt: new Set([...gefuellt.keys()].filter((x) => x.wert).map(kennung)), unklar, zahl: gefuellt.size };
}
const LATEIN = /^[\u0020-\u007e\u00a0-\u00ff\u20ac\u2013\u201e\u201c]*$/;
function sichtbar(x, wLeer, wVoll, seiten, melde, k, umriss) {
  if (x.art !== 'T' || !LATEIN.test(x.wert) || (seiten[x.seite - 1] || {}).dreh) return; const [x0, y0, x1, y1] = x.rect; // fremde Buchstaben zeichnet SoLo als Umrisse: kein lesbarer Text im PDF, Test test-schriftzug.js
  const alt = new Set((wLeer[x.seite - 1] || []).map((w) => w.str + '@' + Math.round(w.x0) + '/' + Math.round(w.y0))), da = (wVoll[x.seite - 1] || []).filter((w) => !alt.has(w.str + '@' + Math.round(w.x0) + '/' + Math.round(w.y0)) && (w.y0 + w.y1) / 2 > y0 - 1 && (w.y0 + w.y1) / 2 < y1 + 1 && w.x1 > x0 - 1 && w.x0 < x1 + 1);
  da.sort((a, b) => (Math.abs(a.y1 - b.y1) < 4 ? a.x0 - b.x0 : b.y1 - a.y1)); // Kästchenfelder liefert pdftotext nicht immer in Leserichtung
  const um = umriss && /[^\u0020-\u007e]/.test(x.wert) && umriss.get(ORTVON(x.seite, x.rect)); // jeder Buchstabe hat mindestens einen Linienzug
  if (um && um.zahl >= x.wert.replace(/\s/g, '').length) { const [a, b, c, d] = um.box; if (a < -1 || b < -1 || c > x1 - x0 + 1 || d > y1 - y0 + 1) melde('„' + k + '“ ragt gezeichnet aus dem Feld „' + kurz(x.name) + '“: „' + kurz(x.wert) + '“'); if (d - b < 3.5) melde('„' + k + '“ ist zu klein gezeichnet: „' + kurz(x.wert) + '“'); return; }
  if (!eng(da.map((w) => w.str).join('')).includes(eng(x.wert))) { melde('„' + k + '“ ist im Ausdruck nicht vollständig zu lesen: „' + kurz(da.map((w) => w.str).join(' ')) + '“ statt „' + kurz(x.wert) + '“ (' + kurz(x.name) + ')'); return; }
  const eigen = da.filter((w) => eng(x.wert).includes(eng(w.str))), rechts = Math.max(...eigen.map((w) => w.x1), 0), klein = Math.min(...eigen.map((w) => w.y1 - w.y0), 99);
  if (rechts > x1 + 2) melde('„' + k + '“ ragt ' + Math.round(rechts - x1) + ' Punkt aus dem Feld „' + kurz(x.name) + '“: „' + kurz(x.wert) + '“'); if (klein < 5) melde('„' + k + '“ ist zu klein gedruckt (' + klein.toFixed(1) + ' Punkt): „' + kurz(x.wert) + '“');
}

// ---------------------------------------------------------------- Vollständigkeit: Was ist mit jedem Feld des Vordrucks?
const kennung = (x) => x.name + (x.art === 'K' ? '=' + x.aus : '');
// Felder, die SoLo in dieser Fassung füllen kann. ggeld: Namen aus src/pdf-ausfuellen.js; Knopfgruppen zählen je Name
function koennen(fa) {
  const s = new Set(), dazu = (z) => { if (!z) return; if (z.felder) z.felder.forEach((n) => s.add(n)); else if (Array.isArray(z)) { if (z.length === 2) s.add(z[0] + '=' + z[1]); else z.forEach((n) => s.add(n)); } else s.add(z); };
  if (fa.vordruck) [].concat(fa.sicher || [], fa.akte || [], fa.kreuze || [], fa.knoepfe || [], (src('pdf-ausfuellen.js').PRIVAT || {})[fa.vordruck] || []).forEach(dazu);
  Object.keys(fa.felder || {}).forEach((k) => dazu(k === 'iban' && Array.isArray(fa.felder[k]) ? { felder: fa.felder[k] } : fa.felder[k])); Object.values(fa.kopf || {}).forEach(dazu); return s;
}
// Regeln tools/ausfuell-felder.json: { Fassung oder Art: [[Muster, Kürzel aus „selbst eintragen“ oder „=Grund“ oder „~“], …] }. Muster gegen „Name=Kreuz | Feldhilfe | Beschriftung“. Grund: GRUND
const GRUND = { '=ohneja': 'mit „Ja“ geht der Kurzantrag nach dem Vordruck nicht, dann füllt SoLo ihn nicht aus', '=amt': 'füllt das Amt aus', '=technik': 'technisches Feld, für Menschen nicht zu sehen', '=vorgedruckt': 'schon vorgedruckt', '=folge': 'nur nötig nach einer Antwort, bei der SoLo die Einzelheiten schon in „selbst eintragen“ nennt', '=summe': 'Summe, die das Amt ausrechnet', '=weiterantrag': 'nur bei einem Weiterleistungs- oder Erhöhungsantrag oder mit schon vorhandener Nummer', '=behoerde': 'Briefkopf mit der Anschrift der Stelle, keine Angabe zur Person', '=freiwillig': 'freiwillige Angabe', '=anderesKonto': 'nur, wenn das Geld an jemand anderen gehen soll', '=auslandskonto': 'nur für ein Konto im Ausland', '=zweck': 'Zweck der Erklärung: SoLo füllt sie nur zum Wohnberechtigungsschein aus', '=nachweis': 'Ankreuzen, was beigelegt wird: erst beim Einpacken bekannt', '=rvnr': 'nur ohne Rentenversicherungsnummer: Die Nummer steht in „selbst eintragen“, wenn sie fehlt', '=weiterePerson': 'Platz für weitere Personen oder Zeilen: leer, solange es sie nicht gibt; sonst nennt SoLo sie' };
function einteilen(fa, art, leer, gefuellt, hand, regeln) {
  const kann = koennen(fa), l = (regeln[fa.id] || []).concat(regeln[art || fa.vordruck] || [], regeln['*'] || []).map((r) => [new RegExp(r[0], 'i'), r[1]]), aus = { gesamt: 0, gefuellt: 0, selbst: 0, grund: 0, nie: [], ungeklaert: [] };
  const dazu = (x, ziel) => { if (ziel[0] === '=') aus.grund++; else aus.selbst++; }, sicher = [], nah = [], mitte = (x) => (x.rect[1] + x.rect[3]) / 2;
  leer.felder.forEach((x) => {
    aus.gesamt++; const k = kennung(x); if (gefuellt.has(k)) { aus.gefuellt++; return; } if (kann.has(k) || kann.has(x.name)) { aus.nie.push(k); return; }
    const t = k + ' | ' + x.tip + ' | ' + neben(leer, x) + ' | S' + x.seite, r = l.find((y) => y[0].test(t) && (y[1] === '~' || (y[1][0] === '=' ? GRUND[y[1]] : hand.has(y[1])))); if (!r) { aus.ungeklaert.push(k); return; }
    if (r[1] === '~') nah.push(x); else { dazu(x, r[1]); sicher.push([x, r[1]]); }
  });
  // „~“: Felder wie „Familienname“ oder „Datum“ sagen allein nicht, wozu sie gehören. Sie zählen zum nächsten eindeutigen Feld derselben Seite, höchstens 90 Punkt entfernt
  nah.forEach((x) => { const n = sicher.filter((y) => y[0].seite === x.seite && Math.abs(mitte(y[0]) - mitte(x)) <= 90).sort((a, b) => Math.abs(mitte(a[0]) - mitte(x)) - Math.abs(mitte(b[0]) - mitte(x)))[0]; if (n) dazu(x, n[1]); else aus.ungeklaert.push(kennung(x)); });
  aus.nie = [...new Set(aus.nie)]; return aus;
}
const zuordnung = (fa) => crypto.createHash('sha256').update(JSON.stringify([fa.felder, fa.kopf, fa.iban, fa.mehrfach, fa.wiederholt, fa.sicher, fa.akte, fa.kreuze, fa.knoepfe])).digest('hex').slice(0, 12);

// ---------------------------------------------------------------- Ein Vordruck
async function einer(w, v, fassung, bytes, faelle, regeln) {
  const W = src('wohngeld-antrag.js'), leer = await felder(w.lesen, bytes, true), wl = woerter(bytes, leer.seiten), alt = v.fassungen.find((x) => x.bogen), erkannt = alt ? alt.f : (await W.lesen(w.lesen, bytes, v.fassungen.map((x) => x.f))).fassung;
  const e = { id: v.id, fassung: erkannt ? erkannt.id : '', fehler: [], haushalte: 0, unklar: 0 }; if (!erkannt) { e.fehler.push('SoLo erkennt diese Datei nicht und füllt sie nicht aus'); return e; }
  e.leer = leer; if (fassung && fassung !== erkannt.id) e.fehler.push('unter dieser Adresse liegt ' + erkannt.id + ' statt ' + fassung);
  const gefuellt = new Set(), hand = new Map(faelle.hand || []), art = erkannt.art || (erkannt.vordruck ? '' : 'BUND'), melde = (n, t) => { if (e.fehler.length < 30 && !e.fehler.some((x) => x.endsWith(t))) e.fehler.push('Haushalt ' + n + ': ' + t); };
  for (const f of faelle) {
    let erg; try { erg = await f.fuellen(w, bytes); if (!erg.bytes) throw new Error('nichts ausgefüllt'); } catch (x) { melde(f.name, 'Füllen klappt nicht: ' + (x.code || '') + ' ' + x.message + (x.feld ? ' ' + x.feld : '')); continue; }
    const voll = await felder(w.lesen, erg.bytes); if (voll.felder.some((x) => x.art === 'T' && /[^\u0020-\u007e]/.test(x.wert))) voll.umriss = await umrisse(w.lesen, erg.bytes); const liste = f.hand(erg), r = pruefe(erkannt, art, leer, voll, wl, woerter(erg.bytes, leer.seiten), f, erg, liste); liste.forEach((h) => { if (h[1]) hand.set(h[0], h[1]); }); e.haushalte++; e.unklar += r.unklar; r.fehler.forEach((t) => melde(f.name, t)); r.gefuellt.forEach((k) => gefuellt.add(k));
  }
  if (e.haushalte < 2 && faelle.length >= 2) e.fehler.push('weniger als zwei Haushalte geprüft'); if (faelle.length < 2) e.fehler.push('kein zweiter Haushalt für diesen Vordruck');
  e.kommtVor = faelle.kommtVor || []; e.oft = faelle.oft || []; e.hinweise = [];
  Object.assign(e, einteilen(erkannt, art, leer, gefuellt, hand, regeln)); e.zuordnung = zuordnung(erkannt); return e;
}
// Gegen den Stand: neue ungeklärte Felder, ein sonst üblicher Eintrag, den kein Haushalt mehr erzeugt, geänderte Zuordnung → rot. Seltene Felder, die diesmal nicht vorkamen → nur Hinweis
function vergleiche(e, s) {
  if (!e.fassung) return; if (!s) { e.fehler.push('noch kein Vergleichsstand in tools/ausfuell-stand.json'); return; }
  const neu = (l, m) => (l || []).filter((x) => !(m || []).includes(x)), u = neu(e.ungeklaert, s.ungeklaert), n = neu(e.nie, s.nie), weg = (s.oft || []).filter((k) => !e.kommtVor.includes(k));
  if (u.length) e.fehler.push(u.length + ' neue ungeklärte Felder: ' + u.slice(0, 8).map((x) => kurz(x)).join(', ')); if (weg.length) e.fehler.push(weg.length + ' sonst übliche Einträge erzeugt kein Haushalt mehr: ' + weg.slice(0, 8).join(', ') + ' (im Rechenteil weggefallen?)'); if (n.length) e.hinweise.push(n.length + ' seltene Felder kamen diesmal nicht vor');
  if (s.zuordnung !== e.zuordnung) e.fehler.push('Zuordnung der Felder geändert: am Original ansehen, dann --stand-neu');
}
const standVon = (e) => ({ zuordnung: e.zuordnung, ungeklaert: e.ungeklaert.slice().sort(), nie: e.nie.slice().sort(), oft: (e.oft || []).slice().sort() });
const zelle = (t) => String(t).replace(/[\r\n]+/g, ' ').replace(/\|/g, '\\|').replace(/[<>`]/g, ' ').replace(/@/g, '(at)');
function bericht(L, erg, datum) {
  const rot = erg.filter((e) => e.fehler && e.fehler.length), nicht = erg.filter((e) => e.nicht), gut = erg.filter((e) => !e.nicht && !e.fehler.length), z = ['## Ausfüll-Nachweis ' + datum, '', 'Vordrucke: **' + erg.length + '**. In Ordnung: **' + gut.length + '**. Mit Fehler: **' + rot.length + '**. Nicht geprüft: **' + nicht.length + '**.', '',
    '| Vordruck | Fassung | Haushalte | Felder | ausgefüllt | selbst eintragen | leer mit Grund | kann SoLo, kam nicht vor | ungeklärt | Ergebnis |', '|---|---|---|---|---|---|---|---|---|---|'];
  erg.forEach((e) => z.push(e.nicht ? '| ' + e.id + ' | ' + (e.soll || '–') + ' | – | – | – | – | – | – | – | ⚪ nicht geprüft: ' + zelle(e.nicht) + ' |' : '| ' + [e.id, e.fassung || '–', e.haushalte, e.gesamt || '–', e.gefuellt || 0, e.selbst || 0, e.grund || 0, (e.nie || []).length, (e.ungeklaert || []).length, e.fehler.length ? '🔴 ' + e.fehler.length : '✅'].join(' | ') + ' |'));
  rot.forEach((e) => { z.push('', '### ' + e.id + ' ' + (e.fassung || '')); e.fehler.forEach((t) => z.push('- ' + zelle(t))); });
  const hin = erg.filter((e) => (e.hinweise || []).length); if (hin.length) z.push('', 'Hinweis: ' + hin.map((e) => e.id + ' (' + e.hinweise.join('; ') + ')').join(', ') + '. Kein Fehler: Die Auswahl der erfundenen Haushalte ändert sich mit den Fragen.');
  z.push('', '„ungeklärt“: Das Feld bleibt leer, und es ist noch keinem Punkt der Liste „selbst eintragen“ zugeordnet. „kann SoLo, kam nicht vor“: zugeordnet, aber kein erfundener Haushalt brauchte es.'); return z.join('\n') + '\n';
}
// ---------------------------------------------------------------- Anträge ohne amtlichen Vordruck: Blatt zum Abschreiben, Brief, Online-Antrag
// l: H.blaetter(); → { id, haushalte, zeilen, briefe, fehler }
function pruefeBlatt(name, l) {
  const e = { id: name, haushalte: l.length, zeilen: 0, briefe: 0, fehler: [] }, melde = (n, t) => { if (e.fehler.length < 20 && !e.fehler.some((x) => x.endsWith(t))) e.fehler.push('Haushalt ' + n + ': ' + t); }, kaputt = /undefined|null|NaN|\[object/;
  l.forEach((f) => {
    const z = f.zeilen, b = f.briefe, text = z.map((x) => x.wert).concat(...b.map((x) => [].concat(x.absender, x.absaetze))).join(' '); e.zeilen += z.length; e.briefe += b.length;
    if (!z.length && !b.length && !f.online) melde(f.name, 'weder Blatt noch Brief noch Online-Antrag');
    z.forEach((x) => { if (!String(x.name || '').trim() || kaputt.test(x.name + ' ' + x.wert)) melde(f.name, 'Zeile kaputt: ' + kurz(x.name + ': ' + x.wert)); if (x.fehlt) melde(f.name, 'Angabe fehlt, obwohl alle Fragen beantwortet sind: ' + kurz(x.name)); if (!x.fehlt && !x.offen && !String(x.wert || '').trim()) melde(f.name, 'Zeile ohne Wert und ohne Hinweis: ' + kurz(x.name)); if (UNTERSCHRIFT.test(x.name) && x.wert) melde(f.name, 'Unterschrift ausgefüllt'); });
    b.forEach((x) => { if (!x.betreff || !(x.absaetze || []).length || !(x.absender || []).join('').trim() || !(x.empfaenger || []).join('').trim() || kaputt.test([].concat(x.betreff, x.absender, x.empfaenger, x.absaetze).join(' '))) melde(f.name, 'Brief unvollständig: ' + kurz(x.betreff)); });
    if ((z.length || b.length) && !f.a.personen.some((p) => p.nach && text.includes(p.nach))) melde(f.name, 'kein Name aus dem Haushalt auf dem Blatt'); f.hand.filter((h) => !h[1] || kaputt.test(h[1])).forEach((h) => melde(f.name, '„selbst eintragen“ ohne Text: ' + h[0]));
  });
  if (l.length < 2) e.fehler.push('weniger als zwei Haushalte'); return e;
}
function blattBericht(l) { return ['', '### Anträge ohne amtlichen Vordruck (Blatt zum Abschreiben, Brief)', '', '| Antrag | Haushalte | Zeilen je Blatt | Briefe | Ergebnis |', '|---|---|---|---|---|'].concat(l.map((e) => '| ' + [e.id, e.haushalte, e.haushalte ? Math.round(e.zeilen / e.haushalte) : 0, e.briefe, e.fehler.length ? '🔴 ' + e.fehler.length : '✅'].join(' | ') + ' |'), l.filter((e) => e.fehler.length).flatMap((e) => ['', '#### ' + e.id].concat(e.fehler.map((t) => '- ' + zelle(t))))).join('\n') + '\n'; }
// Alle Ziele: jeder Vordruck der Liste und weitere amtliche Adressen; jede Fassung, die nirgends vorkommt, steht als „nicht geprüft“ da
function zieleListe(L) { return L.vordrucke.map((v) => ({ id: v.id, v, url: v.url })).concat(Object.entries(L.seiten.weitere || {}).map(([fa, [id, url]]) => ({ id: id + ' (' + fa + ')', v: L.vordrucke.find((x) => x.id === id), url, fassung: fa }))); }

async function main(a) {
  const wert = (n) => { const i = a.indexOf(n); return i < 0 ? '' : a[i + 1]; }, L = V.liste(), stand = fs.existsSync(STAND) ? JSON.parse(fs.readFileSync(STAND, 'utf8')) : {}, regeln = JSON.parse(fs.readFileSync(REGELN, 'utf8')), nur = wert('--nur').split(',').filter(Boolean), lager = wert('--lager') || wert('--dateien');
  if (lager && !path.relative(ROOT, path.resolve(lager)).startsWith('..')) throw new Error('PDFs nie in den Projektordner: ' + lager);
  const teil = /^(\d+)\/(\d+)$/.exec(wert('--teil')), alle = zieleListe(L), ziel = alle.filter((x, i) => (!nur.length || nur.includes(x.id) || nur.includes(x.v.id)) && (!teil || i % +teil[2] === +teil[1] - 1)); if (nur.length && !ziel.length) throw new Error('unbekannte Kennung: ' + nur.join(', '));
  const w = await werkzeug(), erg = [], neu = Object.assign({}, stand), roh = new Map(), haushalte = new Map();
  for (const x of ziel) {
    const datei = lager ? [path.join(lager, x.v.id + (x.fassung ? '@' + x.fassung : '') + '.pdf')].find((f) => fs.existsSync(f)) : ''; let b = datei ? fs.readFileSync(datei) : null, e;
    if (!b && !x.url) { erg.push({ id: x.id, nicht: 'keine Adresse, die Person holt die Datei selbst' }); continue; }
    if (!b) { if (!roh.has(x.url)) roh.set(x.url, wert('--dateien') ? { fehler: 'keine örtliche Datei' } : await V.hole(x.url)); const r = roh.get(x.url), l = V.lage(r, 'pdf'); if (l) { erg.push({ id: x.id, soll: x.fassung, nicht: l.tot || l.nicht }); console.log(x.id + ': nicht geprüft (' + (l.tot || l.nicht) + ')'); continue; } b = r.bytes; if (wert('--lager')) { const z = path.join(lager, x.v.id + (x.fassung ? '@' + x.fassung : '') + '.pdf'); fs.writeFileSync(z, b); fs.writeFileSync(z + '.abruf', new Date().toISOString().slice(0, 10) + '\n'); } }
    const h = /^UVG/.test(x.v.id) ? 'UVG' : x.v.id; if (!haushalte.has(h)) { haushalte.clear(); haushalte.set(h, H.faelle(x.v.id)); }
    try { e = await einer(w, x.v, x.fassung, b, haushalte.get(h), regeln); } catch (f) { e = { id: x.v.id, fassung: '', haushalte: 0, fehler: ['Prüfung abgebrochen: ' + f.message] }; } e.id = x.id;
    if (!a.includes('--stand-neu')) vergleiche(e, stand[e.fassung + ' ' + x.v.id]); if (e.fassung && e.zuordnung) neu[e.fassung + ' ' + x.v.id] = standVon(e);
    if (a.includes('--offen') && e.leer) { console.log('Kürzel: ' + [...haushalte.get(h).hand].map((y) => y[0] + ' (' + kurz(y[1], 50) + ')').join('; ')); const off = new Set(e.ungeklaert); e.leer.felder.filter((y) => off.has(kennung(y))).forEach((y) => console.log('  ' + y.seite + ' ' + kurz([kennung(y), kurz(y.tip, 60), kurz(neben(e.leer, y), 50)].filter((q, i, l) => q && l.indexOf(q) === i).join(' | '), 150))); }
    delete e.leer; erg.push(e); console.log(x.id + ' ' + e.fassung + ': ' + e.haushalte + ' Haushalte, ' + e.gesamt + ' Felder, ausgefüllt ' + e.gefuellt + ', selbst ' + e.selbst + ', Grund ' + e.grund + ', nie ' + (e.nie || []).length + ', ungeklärt ' + (e.ungeklaert || []).length + (e.fehler.length ? ', FEHLER ' + e.fehler.length : '')); e.fehler.forEach((t) => console.log('   ' + t));
  }
  const ziel1 = a.includes('--stand-neu') ? STAND : wert('--vorschlag'); if (ziel1) fs.writeFileSync(ziel1, '{\n' + Object.keys(neu).sort().map((k) => JSON.stringify(k) + ': ' + JSON.stringify(neu[k])).join(',\n') + '\n}\n');
  const bl = nur.length || (teil && teil[1] !== '1') ? [] : H.blattTabellen().map((n) => pruefeBlatt(n, H.blaetter(n))); bl.forEach((e) => { console.log('Blatt ' + e.id + ': ' + e.haushalte + ' Haushalte, ' + e.zeilen + ' Zeilen, ' + e.briefe + ' Briefe' + (e.fehler.length ? ', FEHLER' : '')); e.fehler.forEach((x) => console.log('   ' + x)); });
  const t = bericht(L, erg, new Date().toISOString().slice(0, 10).split('-').reverse().join('.')) + (bl.length ? blattBericht(bl) : ''), schlecht = erg.concat(bl).some((e) => e.fehler && e.fehler.length); if (wert('--bericht')) { fs.writeFileSync(wert('--bericht'), t); fs.writeFileSync(wert('--bericht') + '.status', schlecht ? 'befund' : 'ok'); } else if (nur.length !== 1) console.log('\n' + t);
  if (erg.filter((e) => e.nicht).length > erg.length / 2) { console.log('Mehr als die Hälfte war nicht prüfbar.'); return 1; } return schlecht ? 1 : 0;
}
module.exports = { umrisse, fremdeStelle, pruefeBlatt, koennen, einteilen, zuordnung, einer, vergleiche, standVon, bericht, zieleListe, GRUND, werkzeug, felder, woerter, neben, ziele, trifft, sinn, bekannt, pruefe, sichtbar, SINN, STAND, REGELN, kurz };
if (require.main === module) main(process.argv.slice(2)).then((c) => process.exit(c), (e) => { console.error(e); process.exit(2); });
