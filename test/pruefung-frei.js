// Bescheid-Prüfung im Test ohne Beratungsmodus freischalten (29.12.2026). Seit der Entscheidung nach Auskunft des Anwalts gibt es Prüfung, Widerspruch und Fristberechnung nur mit
// Profi-Lizenz und Beratungsmodus (src/app.js bescheidFrei). Viele ältere Tests prüfen das Rechnen und die Abläufe der Prüfung in der einfachen Oberfläche. Damit sie weiter gelten,
// ersetzt diese Datei NUR IM TEST beim Laden von dist/solo-start.html die eine Entscheidung bescheidFrei() durch „ja“; dist/ und die App bleiben unberührt, in der App gibt es keinen Schalter dafür.
// Dass Ratsuchende wirklich nichts davon sehen, prüft test/test-ohne-bescheid.js [ohne-bescheid] an der unveränderten Datei.
// Benutzung: test/haenger.js lädt sie für die Tests in LISTE; Browsertests ohne haenger.js (e2e) rufen require('./pruefung-frei.js').an() selbst auf.
'use strict';
const fs = require('fs'), path = require('path');
const DATEI = path.join(__dirname, '..', 'dist', 'solo-start.html'), ALT = /function bescheidFrei\(\) ?\{ ?return VAR_PFLEGE ?\|\| ?\(?!!beratung ?&& ?fachFrei\(\)\)?;? ?\}/;
const LISTE = /^(test-(beratung|kleine-listen-2|anzeige|pc-handy-funde|weitergabe-(boese|rueckweg|teile)|alter-pruefung|altstaende|bausteine-dom|bescheid-neuladen|brief-.*|denetz-dom|design-weich|navigation|navigation-ruecksprung|aenderung-zustaende|aenderung-app-browser|umfang-start-dom|pflege-start|pflege-stufen-browser|stelle-behalten-browser|profi-dom|fehlerarten-bescheid|fri-.*|frisch-dom|fristen-dom|gutachten-vollstaendig|haushalt-derive|herkunft-dom|infotexte-dom|kette-(?!antragsweg|antraege-).*|kostensenkung-dom|leer-einheitlich|miet-frage|ohne-geld|ohne-vorlesen|ohne-wohnung|p1-bescheid|p4-kleine-listen|p5-.*|pflege-(alter|grenzen-dom|r8|schreiben-alt)|recht-27|rechtsbehelf-matrix|reife-pflege-1213|runde9.*|verkaufsreife-d|suche|vorgang-wechsel-dom|spaeter)\.js|breite-pdf\.js|dom-test\.js)$/;
const NEU = 'function bescheidFrei() { return true; }', sha = (c) => "'sha256-" + require('crypto').createHash('sha256').update(c, 'utf8').digest('base64') + "'";
// Schon ersetzt: unverändert. In der HTML-Datei gehört die Prüfsumme des geänderten Skripts in die Content-Security-Policy, sonst führt der Browser es nicht aus.
let letzte = ['', '']; // dieselbe Datei wird je Test oft gelesen: Ergebnis behalten, sonst wächst der Speicher (test-p1-bescheid.js)
const ersetzt = (text) => { if (letzte[0] !== text) letzte = [text, wechsel(text)]; return letzte[1]; };
const wechsel = (text) => {
  if (!ALT.test(text)) { if (text.includes(NEU)) return text; throw new Error('[pruefung-frei] bescheidFrei() nicht gefunden: Muster in test/pruefung-frei.js an src/app.js anpassen'); }
  const summen = [], neu = text.replace(/<script>([\s\S]*?)<\/script>/g, (m, code) => { if (!ALT.test(code)) return m; const c = code.replace(ALT, NEU); summen.push([sha(code), sha(c)]); return '<script>' + c + '</script>'; }).replace(ALT, NEU);
  return summen.reduce((t, [a, b]) => t.split(a).join(b), neu);
};
let schon = false;
function an() {
  if (schon) return; schon = true;
  // auch selbst gebaute Fassungen in einem Testordner (z. B. test-umfang-start-dom.js)
  const echt = fs.readFileSync, istApp = (f) => typeof f === 'string' && /\.html$/.test(f) && !/template\.html$/.test(f);
  fs.readFileSync = function (f) { const r = echt.apply(this, arguments); if (!istApp(f)) return r; const t = r.toString('utf8'); if (path.resolve(f) !== DATEI && !ALT.test(t)) return r; return typeof r === 'string' ? ersetzt(t) : Buffer.from(ersetzt(t)); };
  // Tests, die die Fassung selbst bauen (scripts/build.js render)
  const BAU = require('../scripts/build.js'), bau = BAU.render; BAU.render = function () { const r = bau.apply(this, arguments); return r && typeof r.html === 'string' && ALT.test(r.html) ? Object.assign({}, r, { html: ersetzt(r.html) }) : r; };
  // Browser: eigene Kopie neben der App-Datei; Aufrufe von …/dist/solo-start.html landen dort
  let PW = null; try { PW = require('playwright'); } catch (e) { return; }
  const kopie = path.join(path.dirname(DATEI), 'solo-start.frei-' + process.pid + '.html');
  const adresse = (u) => {
    if (!/\/dist\/solo-start\.html(?=[#?]|$)/.test(u)) return u;
    if (!fs.existsSync(kopie)) { fs.writeFileSync(kopie, ersetzt(echt.call(fs, DATEI, 'utf8'))); process.on('exit', () => { try { fs.unlinkSync(kopie); } catch (e) { /* schon weg */ } }); }
    return u.replace('solo-start.html', path.basename(kopie));
  };
  const seite = (p) => { const P = Object.getPrototypeOf(p); if (!P.pruefungFrei) { P.pruefungFrei = true; const g = P.goto; P.goto = function (u, o) { return g.call(this, typeof u === 'string' ? adresse(u) : u, o); }; } return p; };
  const kontext = (c) => { const n = c.newPage; c.newPage = async function () { return seite(await n.apply(c, arguments)); }; return c; };
  ['chromium', 'firefox', 'webkit'].forEach((b) => {
    const l = PW[b].launch;
    PW[b].launch = async function () {
      const br = await l.apply(PW[b], arguments), nc = br.newContext, np = br.newPage;
      br.newContext = async function () { return kontext(await nc.apply(br, arguments)); }; br.newPage = async function () { return seite(await np.apply(br, arguments)); }; return br;
    };
  });
}
// Store-App (app/www): die Entscheidung steht dort je nach Bau in index.html oder in einer Skriptdatei
const inhalt = (f) => { const b = fs.readFileSync(f); if (!/\.(html|js)$/.test(f) || !b.includes('bescheidFrei')) return b; const t = b.toString('utf8'); return ALT.test(t) ? Buffer.from(ersetzt(t)) : b; };
module.exports = { an, LISTE, ersetzt, inhalt };
// Emulator-Tests (.github/workflows/schwer.yml): node test/pruefung-frei.js <Ordner> ändert die gebaute TEST-App vor dem Packen; nie für ausgelieferte Pakete
if (require.main === module) {
  let n = 0; const lauf = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => { const f = path.join(d, e.name); if (e.isDirectory()) return lauf(f); if (!/\.(html|js)$/.test(f)) return; const neu = inhalt(f); if (!neu.equals(fs.readFileSync(f))) { fs.writeFileSync(f, neu); n++; } });
  process.argv.slice(2).forEach(lauf); console.log('[pruefung-frei] ' + n + ' Dateien der Test-App freigeschaltet'); process.exit(n >= process.argv.length - 2 && n ? 0 : 1);
}
