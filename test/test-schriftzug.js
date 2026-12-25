// Buchstaben, die amtliche PDFs nicht kennen (ı ş ł č, kyrillisch), als Umrisse: src/schriftzug.js + fuellen in src/wohngeld-antrag.js. Aufruf: node test/test-schriftzug.js
// Am Original (nicht im Repo): ZUG_PDF=<Ordner mit kg1.pdf und Wohngeld-Vordrucken> PDFJS=<pdfjs-dist>
const fs = require('fs'), path = require('path'), S = require('../src/schriftzug.js'), W = require('../src/wohngeld-antrag.js'), X = require('../scripts/pdfjs-xfa.js');
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [schriftzug] ' + t + (info ? ' – ' + info : '')); } };
// Ersatzschrift: jedes Zeichen ein Dreieck, 500 breit; „✗“ fehlt
const ersatz = { create: () => ({ unitsPerEm: 1000, layout: (v) => ({ glyphs: [...v].map((c) => ({ id: c === '✗' ? 0 : 1, path: { commands: c === ' ' ? [] : [{ command: 'moveTo', args: [0, 0] }, { command: 'quadraticCurveTo', args: [250, 700, 500, 0] }, { command: 'closePath', args: [] }] } })), positions: [...v].map(() => ({ xOffset: 0, yOffset: 0, xAdvance: 500 })) }) }) };
const z = S.zeichner(ersatz, null), F = (breite, groesse, mehr, hoehe) => ({ breite, hoehe: hoehe || 14, groesse: groesse || 0, mehr: !!mehr });
ck('zeichnet Umrisse, keine Schrift nötig', /^2 [\d.]+ m .* c h .* f$/.test(z('Yı', F(100, 10))) && !/Tf|Tj/.test(z('Yı', F(100, 10))));
ck('fehlt das Zeichen auch hier: nichts', z('a✗', F(100, 10)) === null); ck('zu breit bei fester Größe: nichts, nie abgeschnitten', z('Yılmaz-Şahin', F(40, 10)) === null);
ck('freie Größe: wird kleiner bis 6', z('Yılmaz', F(30, 0)) !== null && z('Yılmaz-Şahin-Çelik', F(30, 0)) === null); ck('mehrzeilig: am Wort umgebrochen', new Set(z('Ayşe Yılmaz', F(40, 10, true, 40)).match(/[\d.]+(?= m)/g)).size === 2);
// Füllen mit Attrappe
const felder = [{ id: '1', name: 'N' }], fa = { id: 'T', art: 'BUND', felder: { name: 'N' } };
const at = (solo) => { const g = {}; return { g, P: { soloXfa: solo ? 1 : undefined, getDocument: () => ({ promise: Promise.resolve({ numPages: 1, getPage: () => Promise.resolve({ getAnnotations: () => Promise.resolve(felder.map((f) => ({ subtype: 'Widget', fieldType: 'Tx', id: f.id, fieldName: f.name, rect: [0, 0, 150, 14], fieldValue: '' }))) }), annotationStorage: { setValue: (id, v) => { g[id] = v; } }, saveDocument: () => Promise.resolve(new Uint8Array([1])) }) }) } }; };
(async () => {
  const l0 = await W.widgets(await at(1).P.getDocument().promise), fp = W.fingerabdruck(l0), fass = [{ ...fa, pruef: [[fp.anzahl, fp.hash]] }];
  const f = async (wert, solo, zei) => { const a = at(solo), l = [{ k: 'name', wert }]; l.art = 'BUND'; const r = await W.fuellen(a.P, new Uint8Array(1), l, fass, zei); return { r, v: a.g['1'] }; };
  { const x = await f('Yılmaz', true, z); ck('fremder Buchstabe: Wert und Umrisse', x.v.value === 'Yılmaz' && !!x.v.soloPfad && !x.r.zuLang.length); }
  for (const [t, solo, zei] of [['ohne Zeichner', true, null], ['ohne repariertes pdf.js', false, z]]) for (const w of ['Yılmaz', 'Şahin', 'Łukasz', 'Иванов', 'محمد', 'Nguyễn']) { const x = await f(w, solo, zei); ck(t + ': „' + w + '“ nicht verstümmelt eintragen, sondern melden', !x.v && x.r.zuLang.includes('name')); }
  for (const w of ['Müller-Weiß', 'Žižek', 'Œuvre', 'André', 'Straße „4a“ – 2. OG €']) { const x = await f(w, true, null); ck('„' + w + '“ geht ohne Umrisse', x.v && x.v.value === w && !x.r.zuLang.length); }
  { const x = await f('Mu\u0308ller', true, null); ck('zerlegter Umlaut (iPhone) gilt nicht als fremd', !!x.v && !x.r.zuLang.length); } { const x = await f('Mira', true, z); ck('einfacher Text: keine Umrisse', !x.v.soloPfad); }
  const js = [process.env.PDFJS, path.join(__dirname, '../app/node_modules/pdfjs-dist')].filter(Boolean).find((x) => fs.existsSync(x));
  if (js) { const c = X.repariere(fs.readFileSync(path.join(js, 'legacy/build/pdf.worker.min.mjs'), 'utf8'), 'pdf.worker.min.mjs'); ck('beide Reparaturen im pdf.js', /soloPfad/.test(c) && /soloXfa\(i\.documentElement/.test(c)); ck('ı, Ł, ł: Umrisse auch dann, wenn pdf.js den Buchstaben zu kennen meint', c.includes('if((m||/[\\u0131\\u0141\\u0142]/.test(s))&&r?.soloPfad)')); }
  if (process.env.ZUG_PDF) {
    const mod = path.join(js, '..'), fk = require(path.join(mod, '@pdf-lib/fontkit')), zz = S.zeichner(fk.default || fk, fs.readFileSync(path.join(__dirname, '../app/pdf/schrift/NotoSans-Regular.ttf'))), P = await require('./pdfjs-xfa-laden.js').laden(js), alle = W.erkennen ? require('../src/wohngeld-felder.js').FASSUNGEN.concat(require('../src/kindergeld-antrag.js').FASSUNGEN) : [];
    for (const d of fs.readdirSync(process.env.ZUG_PDF).filter((x) => /\.pdf$/.test(x))) { const b = fs.readFileSync(path.join(process.env.ZUG_PDF, d)), g = await W.lesen(P, b, alle).catch(() => null); if (!g || !g.fassung) continue; const k = ['nach', 'name', 'vor'].filter((x) => typeof g.fassung.felder[x] === 'string'); if (!k.length) continue;
      const l = k.map((x) => ({ k: x, wert: 'Yılmaz-Şahin' })); l.art = g.fassung.art || 'BUND'; const r = await W.fuellen(P, b, l, alle, zz).catch((e) => ({ fehler: e.message })); ck(d + ': eingetragen', !r.fehler && !r.zuLang.length, r.fehler || r.zuLang.join()); if (r.bytes && process.env.ZUG_AUS) fs.writeFileSync(path.join(process.env.ZUG_AUS, d), r.bytes); }
  }
  console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (schriftzug)' : 'Schriftzug: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
})();
