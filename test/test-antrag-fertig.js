// Fertiger Antrag ohne amtliches Formular [antrag-fertig] (src/antrag-fertig.js, Seiten in src/antragsfragen.js, Stufen docs/ANTRAGSFORM.md). Auftrag David 25.12.2026.
//  - jede Leistung × mehrere Haushalte × vollständig, lückenhaft, „weiß ich nicht“: Stufe, Satz, Empfänger, Offenes „wird nachgereicht“, Datum und Unterschrift leer, keine Einwilligung, nichts an die Person Gerichtetes im Brief ans Amt
//  - PDF (pdf-lib echt, gelesen mit pdf.js): jede Angabe steht vollständig darin, auch ş ł und Kyrillisch; Zeichen ohne Schrift → Fehler statt Lücke
// Aufruf: node test/test-antrag-fertig.js   NUR=wohngeld  N=4 (Haushalte je Art)  BILDER=<Ordner> (PDFs dort ablegen)
'use strict';
/* global document */
const fs = require('fs'), path = require('path'), { JSDOM } = require('jsdom'), SRC = path.join(__dirname, '..', 'src'), MOD = path.join(__dirname, '..', 'app', 'node_modules');
const A = require(SRC + '/akte.js'), F = require(SRC + '/antrag-fertig.js'), Q = require(SRC + '/antragsfragen.js'), V = require(SRC + '/fragen/verzeichnis.js'), G = require(SRC + '/fragen/gemeinsam.js'), { antwort, zufall } = require('./fragen-lauf.js'), TAG = '2026-12-10';
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [antrag-fertig] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 900))); } };
const dom = new JSDOM('<!doctype html><html lang="de"><body><main id="w"></main></body></html>'); global.document = dom.window.document; global.window = dom.window; dom.window.scrollTo = () => {}; dom.window.HTMLElement.prototype.scrollIntoView = () => {};
const w = document.getElementById('w'), klick = (e) => e.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })), knopf = (t) => [...w.querySelectorAll('button')].find((b) => (t instanceof RegExp ? t.test(b.textContent) : b.textContent === t));
const da = fs.existsSync(path.join(MOD, 'pdf-lib')), LIB = da ? require(path.join(MOD, 'pdf-lib')) : null, NOTO = path.join(MOD, '@expo-google-fonts/noto-sans/400Regular/NotoSans_400Regular.ttf'), glatt = (s) => String(s).normalize('NFC').replace(/[\s\u00a0]+/g, '');
if (!da && process.env.CI) { console.log('FAIL [antrag-fertig] pdf-lib fehlt (cd app && npm ci)'); process.exit(1); }
const P = (rolle, vor, nach, geb, m) => Object.assign({ rolle, jn: {}, vor, nach, geb, staat: 'deutsch' }, m), ORT = { str: 'Musterweg', nr: '4', plz: '34117', ort: 'Kassel' }, K = (k) => Object.assign({ uvg: { status: 'beantragen' }, but: { status: 'beantragen' }, kg: { status: 'beantragen' }, kiz: { status: 'beantragen' } }, k);
const HAUS = {
  familie: () => [P('ich', 'Mira', 'Beispiel', '04.05.1990', ORT), P('partner', 'Jan', 'Beispiel', '01.02.1988'), P('kind', 'Leo', 'Beispiel', '14.03.2018', K()), P('kind', 'Mia', 'Beispiel', '02.11.2026', K())],
  allein: () => [P('ich', 'Ayşe', 'Yılmaz-Şahin', '04.05.1990', ORT), P('kind', 'Łukasz', 'Kowalski', '14.03.2020', K())],
  alt: () => [P('ich', 'Олена', 'Шевченко', '04.05.1950', ORT)],
  jugend: () => [P('ich', 'Mira', 'Beispiel', '04.05.1980', ORT), P('kind', 'Tom', 'Beispiel', '14.03.2010', K()), P('andere', 'Rosa', 'Beispiel', '01.01.1950')]
};
const FUER = { ausweis: (p) => { p.sb = { antrag: 'ja' }; }, bafoeg: (p, z) => { p.baf = { dran: 'ja', will: z() < 0.5 ? 'bafoeg' : 'bab' }; } };
const FEST = { rundfunk: { grund: 'ggeld', nachweis: 'ja', inWohnung: 'ja', beiEltern: 'nein', keineWohnung: 'ja' }, elterngeld: { hoechstens32: 'ja', max32: 'ja' } };
// Antrag ausfüllen; luecken: Anteil der Fragen, die offen bleiben
function haushalt(T, art, start, luecken) {
  const z = zufall(start), a = A.kennungen({ v: 1, autos: [], vermoegen: {}, personen: HAUS[art]() }), N = V.fuer(T), e = { a, privat: { personen: {} }, tag: TAG, land: 'HE', form: '' }, weg = {}; if (FUER[T.antrag]) a.personen.forEach((p, i) => { if (!i || z() < 0.6) FUER[T.antrag](p, z); });
  for (let i = 0; i < 500; i++) {
    if (T.lauf) T.lauf(a, TAG, 'HE'); let l = N.fehlende(e).filter((y) => !y.weiter); if (T.buendeln) l = T.buendeln(l, a).filter((y) => !y.weiter); l = l.filter((y) => !weg[JSON.stringify(y)]); if (!l.length) break;
    const y = l[0], q = (T.fragen || {})[y.id] || G.fragen[y.id], nm = (j) => (a.personen[j] || {}).vor || '', k = { a, privat: e.privat, tag: TAG, land: 'HE', form: '', x: y, i: y.person == null ? null : y.person, p: y.person == null ? null : a.personen[y.person], name: nm(y.person), namen: nm };
    if (!q || !q.setz || y.grund === 'sperre' || (luecken && q.art !== 'stand' && !/^(vor|nach|geb|str|nr|plz|ort|wer|will|dran|status|grund)$/.test(y.id) && z() < luecken)) { weg[JSON.stringify(y)] = true; continue; } const v = T.antrag in FEST && y.id in FEST[T.antrag] ? FEST[T.antrag][y.id] : antwort(q, k, z); if (v === undefined) { weg[JSON.stringify(y)] = true; continue; } q.setz(k, v);
  }
  return a;
}
// Schluss-Seite und Antrag über den echten Bildschirm: [{ d, text }] oder null, wenn dort keiner angeboten wird
const BAUEN = F.bauen; let gefangen = [];
function oeffnen(T, a, mehr) {
  
  A.bestaetige(a, 'haushalt', TAG); Q.oeffnen(w, Object.assign({ akte: a, antraege: [T], tabellen: [], speichern() {}, tag: () => TAG, vorgang: () => 'v', land: () => 'HE', form: () => '', privat: { personen: {} }, speichernPrivat() {}, kopf: true, konto() {}, drucken() {}, pdf: { lib: () => Promise.resolve(LIB), schrift: () => Promise.resolve(null), ausgeben: () => Promise.resolve() } }, mehr));
  Q.gehe('schluss:' + T.antrag); for (let i = 0; i < 90 && !/^(schluss|ende)/.test(Q.seite()); i++) { const k = knopf('Ja, das stimmt so') || knopf('Ja, stimmt noch') || knopf('Verstanden, weiter') || knopf('Später') || knopf(/^Weiter/); if (!k) return Q.seite() + ' ohne Weg: ' + [...w.querySelectorAll('button')].map((y) => y.textContent).join('|').slice(0, 200); klick(k); } if (/^haushalt/.test(Q.seite())) return Q.seite(); return Q.seite();
}
const DU = /\b(du|dir|dich|dein|deine[mnrs]?|euch|euer|eure[mnrs]?)\b/i, NIE = /einwillig|schweigepflicht/i, pdfs = [];
(async () => {
  const L = fs.readdirSync(path.join(SRC, 'fragen')).map((f) => require(SRC + '/fragen/' + f)).filter((t) => t.antrag && (!process.env.NUR || process.env.NUR.split(',').includes(t.antrag))), zahl = {};
  for (const T0 of L) {
    const T = V.tabelle(T0), z = zahl[T.antrag] = { fertig: 0, C: 0, sperre: 0 };
    for (const art of Object.keys(HAUS)) for (let i = 1; i <= +(process.env.N || 1); i++) for (const luecken of [0, 0.4]) {
      const a = haushalt(T, art, i * 97 + luecken * 10, luecken), wo = T.antrag + ' ' + art + ' ' + i + (luecken ? ' lückenhaft' : ''); let s; try { s = oeffnen(T, a); } catch (x) { ck(wo + ': kein Absturz', false, x.stack.slice(0, 400)); continue; } if (!/^schluss/.test(s)) { z.sperre++; if (process.env.LAUT) console.log('  ', wo, s, w.querySelector('h2') && w.querySelector('h2').textContent); continue; }
      const kn = knopf('Antrag ansehen') || knopf('Antrag ohne Formular'); if (!kn) { z.C++; continue; } gefangen = []; F.bauen = (x) => { const l = BAUEN(x); gefangen = gefangen.concat(l); return l; }; klick(kn); F.bauen = BAUEN; const docs = gefangen; ck(wo + ': Seite öffnet sich', Q.seite() === 'antrag:' + T.antrag, Q.seite()); const schirm = w.querySelector('.aw-blatt').textContent;
      docs.forEach((d) => {
        z.fertig++; const b = d.brief, brief = b.absaetze.join(' '); ck(wo + ': Hiermit beantrage ich, Name, Geburtsdatum', /^Hiermit beantrage ich .+\.$/.test(b.absaetze[1]) && !/\.\./.test(b.absaetze[1]) && b.absender[0].length > 3 && /\d\d\.\d\d\.\d{4}/.test(b.absaetze[2]), b);
        ck(wo + ': Satz zum Formular des Amts und Eingang', /Bitte bestätigen Sie mir den Eingang/.test(brief) && (d.nurBrief || /Brauchen Sie die Angaben auf Ihrem Formular, schicken Sie es mir bitte zu/.test(brief))); ck(wo + ': im Brief nichts an die Person', !DU.test(b.empfaenger.concat(b.absaetze, d.unterschriften, d.unterlagen).join(' | ')), b.empfaenger.concat(b.absaetze, d.unterschriften, d.unterlagen));
        const zeilen = d.gruppen.flatMap((g) => g.zeilen.map((y) => [g.titel, y[0], y[1]])); ck(wo + ': keine Einwilligung, keine Hinweise an die Person', !zeilen.some((y) => NIE.test(y[1]) || /^(Hinweis|Bitte beachten|Musst du|Zu diesem Blatt)/.test(y[0])), zeilen.filter((y) => NIE.test(y[1]))); if (!d.frage) ck(wo + ': Angaben ohne „du“', !zeilen.some((y) => DU.test(y[0] + ' ' + y[1])), zeilen.filter((y) => DU.test(y[0] + ' ' + y[1])).slice(0, 5));
        ck(wo + ': keine leere Angabe', zeilen.every((y) => y[2] && y[1])); if (T.antrag === 'ausweis') ck(wo + ': keine Steuer-ID', !/Steuer-?ID/i.test(JSON.stringify(d))); ck(wo + ': nie „gilt als Antrag“, Datum leer', !/gilt (sicher )?als/.test(d.text) && !/(Kassel|10\.12\.2026)/.test(b.absaetze.join()));
        ck(wo + ': unbekannte Anschrift → Art der Stelle', !d.ohneAnschrift || (/_{10}/.test(b.empfaenger[1]) && b.empfaenger[0].length > 6), b.empfaenger); ck(wo + ': Bildschirm zeigt jede Angabe', zeilen.every((y) => glatt(schirm).includes(glatt(y[2])) && glatt(schirm).includes(glatt(y[1]))));
        if (i === 1) pdfs.push([wo, d]);
      });
    }
    if (process.env.LAUT) console.log(T.antrag, JSON.stringify(z)); if (/^(arbeitslosengeld|anlagen|pflegegrad)$/.test(T.antrag)) ck(T.antrag + ': kein Antrag ohne Formular', !z.fertig, z); else ck(T.antrag + ': Antrag kam wirklich vor', z.fertig > 0, z);
  }
  if (!process.env.NUR) {
    // Stufen
    const st = (antrag, m) => F.stufe(Object.assign({ antrag, a: { personen: [{}] }, zeilen: [], offen: 0 }, m)).stufe, voll = [{ gruppe: 'x', name: 'y', wert: 'z' }]; ck('Stufen: C Arbeitslosengeld, WBS Brandenburg', st('arbeitslosengeld') === 'C' && st('wbs', { land: 'BB' }) === 'C' && st('wbs', { land: 'BY' }) === 'B'); ck('Stufen: Kindergeld A nur vollständig', st('kindergeld', { zeilen: voll }) === 'A' && st('kindergeld', { zeilen: voll, offen: 1 }) === 'B' && st('kindergeld', { zeilen: [{ gruppe: 'x', name: 'Steuer-ID', wert: '' }] }) === 'B');
    ck('Stufen: Elterngeld nur mit Monaten, je Person', st('elterngeld') === 'C' && st('elterngeld', { zeilen: [{ gruppe: 'Elterngeld und Elternzeit (ich)', name: 'Basiselterngeld, Lebensmonate', wert: '1–12' }] }) === 'B' && st('elterngeld', { zeilen: [{ gruppe: 'Elterngeld und Elternzeit (ich)', name: 'Basiselterngeld, Lebensmonate', wert: '1–12' }, { gruppe: 'Elterngeld und Elternzeit (anderer Elternteil)', name: 'Elternzeit', wert: 'nein' }] }) === 'C');
    // Geheimer Ort, schon gestellter Antrag, sichere Stelle
    const a = { personen: [Object.assign(P('ich', 'Mira', 'Beispiel', '04.05.1990', ORT), { id: 'p1' }), Object.assign(P('kind', 'Leo', 'Beispiel', '14.03.2018', { uvg: { status: 'beantragen', geheim: 'ja' } }), { id: 'p2' })] }, o = { antrag: 'unterhaltsvorschuss', a, tag: TAG, land: 'HE', zeilen: [{ gruppe: 'Kind', name: 'Anschrift', wert: 'bleibt leer: geheim, erst mit dem Jugendamt klären' }], unterlagen: [], personen: [0], stelle: { empfaenger: ['Stadt Kassel', 'Jugendamt', '34117 Kassel'], sicher: true } };
    let d = F.bauen(o)[0]; ck('geheimer Ort: keine Anschrift im Antrag', !/Musterweg/.test(JSON.stringify(d)) && /vertraulich/.test(d.gruppen[0].zeilen[0][1]) && /nicht erfahren/.test(d.brief.absaetze.join())); { const b = JSON.parse(JSON.stringify(a)); b.personen[1].uvg.eigen = 'nein'; ck('Unterhaltsvorschuss: nicht der eigene Elternteil → kein Antrag', !F.bauen(Object.assign({}, o, { a: b })).length); } ck('sichere Stelle wird genannt', d.brief.empfaenger[0] === 'Stadt Kassel');
    d = F.bauen(Object.assign({}, o, { vorab: { am: '03.12.2026' } }))[0]; ck('schon gestellt: nur nachreichen, kein zweiter Antrag', /Zu meinem Antrag auf Unterhaltsvorschuss vom 03\.12\.2026 reiche ich die Angaben nach\./.test(d.brief.absaetze[1]) && !/Hiermit beantrage/.test(JSON.stringify(d)), d.brief);
    // Über den Bildschirm: Frage nach dem kurzen Brief nur, wenn einer gedruckt wurde
    const T = V.tabelle(require(SRC + '/fragen/wohngeld.js')), wg = haushalt(T, 'familie', 97, 0); oeffnen(T, wg); klick(knopf('Antrag ansehen') || knopf('Antrag ohne Formular')); ck('kein kurzer Brief: keine Frage', !/schon mit einem kurzen Brief/.test(w.textContent)); wg.vorab = { wohngeld: { gedruckt: TAG, ab: 'ja', am: '03.12.2026' } }; oeffnen(T, wg); klick(knopf('Antrag ansehen') || knopf('Antrag ohne Formular')); ck('kurzer Brief: Frage und Nachreichen', /schon mit einem kurzen Brief/.test(w.textContent) && /vom 03\.12\.2026 reiche ich die Angaben nach/.test(w.textContent));
  }
  if (da) {
    const pdfjs = await import(path.join(MOD, 'pdfjs-dist/legacy/build/pdf.mjs')).catch(() => null); ck('pdf.js zum Lesen da', !!pdfjs); const fk = require(path.join(MOD, '@pdf-lib/fontkit')), schrift = { schrift: fs.readFileSync(NOTO), fontkit: fk.default || fk }, lang = { gruppe: 'x', name: 'y' }; let gross = 0;
    if (pdfs[0]) { const d = JSON.parse(JSON.stringify(pdfs[0][1])); d.gruppen = [{ titel: 'Lang', zeilen: [['Sehr lange Angabe', ('Wort ' + 'x'.repeat(130) + ' ').repeat(60).trim()], ['Danach', 'Ende da']] }]; pdfs.push(['sehr lange Angabe', d]); } void lang;
    const lesen = async (b) => { const doc = await pdfjs.getDocument({ data: new Uint8Array(b), verbosity: 0 }).promise, s = []; for (let i = 1; i <= doc.numPages; i++) s.push((await (await doc.getPage(i)).getTextContent()).items); return s; };
    for (const [wo, d] of pdfjs ? pdfs : []) {
      const b = await F.pdf(LIB, d, schrift), s = await lesen(b), t = glatt(s.map((x) => x.map((y) => y.str).join('')).join('')), seiten = s.length; if (process.env.BILDER) fs.writeFileSync(path.join(process.env.BILDER, wo.replace(/[^a-zäöü0-9]+/gi, '-') + '-' + ++gross + '.pdf'), b);
      // Werte und Fragen stehen in zwei Spalten: zeilenweise verschränkt, deshalb je Spalte (x) zusammensetzen
      const spalte = (links) => glatt(s.map((x) => x.filter((y) => (y.transform[4] < 280) === links && y.transform[5] > 40).map((y) => y.str).join('')).join('')), re = spalte(false), li = spalte(true);
      const weg = d.gruppen.flatMap((g) => g.zeilen).filter((y) => !re.includes(glatt(y[1])) || !li.includes(glatt(y[0]))); ck(wo + ' PDF: jede Angabe vollständig', !weg.length, [weg.slice(0, 3), re.slice(0, 300)]); ck(wo + ' PDF: Brief vollständig, Unterlagen da', d.brief.absaetze.concat(d.brief.absender, d.unterlagen).every((y) => glatt(t).includes(glatt(y))), d.brief.absaetze.concat(d.brief.absender, d.unterlagen).filter((y) => !glatt(t).includes(glatt(y))));
      if (/[^\u0000-\u00ff€„“”‚‘’–—…•]/.test(JSON.stringify(d).normalize('NFC'))) ck(wo + ' PDF: ganze Schrift eingebettet (eine Teilschrift lässt beim Drucken Buchstaben weg)', b.length > 150000, b.length); ck(wo + ' PDF: Seitenzahl der Anlage stimmt', d.nurBrief || t.includes(glatt('Anlage: Angaben zum Antrag, ' + (seiten - 1) + (seiten === 2 ? ' Seite' : ' Seiten'))), seiten); ck(wo + ' PDF: nichts außerhalb der Seite', s.every((x) => x.every((y) => !y.str.trim() || (y.transform[4] >= 60 && y.transform[4] + y.width <= 560 && y.transform[5] >= 30 && y.transform[5] <= 800))));
    }
    let code = ''; if (pdfs[0]) { const d = JSON.parse(JSON.stringify(pdfs[0][1])); d.brief.absender[0] = 'محمد'; await F.pdf(LIB, d, schrift).catch((x) => { code = x.code; }); ck('Zeichen ohne Schrift: Fehler statt Lücke', code === 'zeichen', code); code = ''; d.brief.absender[0] = 'Łukasz'; await F.pdf(LIB, d, null).catch((x) => { code = x.code; }); ck('ohne eigene Schrift: Fehler statt Lücke', code === 'zeichen', code); }
  } else console.log('PDF-Teil ÜBERSPRUNGEN (cd app && npm ci)');
  console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (antrag-fertig)' : 'Antrag ohne Formular: alle ' + n + ' Prüfungen bestanden (' + pdfs.length + ' PDFs)'); process.exit(rot ? 1 : 0);
})().catch((e) => { console.log('FAIL [antrag-fertig] Abbruch: ' + e.stack); process.exit(1); });
