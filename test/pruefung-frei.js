// Bescheid-Prüfung im Test ohne Beratungsmodus freischalten (29.12.2026). Seit der Entscheidung nach Auskunft des Anwalts gibt es Prüfung, Widerspruch und Fristberechnung nur mit
// Profi-Lizenz und Beratungsmodus (src/app.js bescheidFrei). Viele ältere Tests prüfen das Rechnen und die Abläufe der Prüfung in der einfachen Oberfläche. Damit sie weiter gelten,
// ersetzt diese Datei NUR IM TEST beim Laden von dist/solo-start.html die eine Entscheidung bescheidFrei() durch „ja“; dist/ und die App bleiben unberührt, in der App gibt es keinen Schalter dafür.
// Dass Ratsuchende wirklich nichts davon sehen, prüft test/test-ohne-bescheid.js [ohne-bescheid] an der unveränderten Datei.
// Benutzung: test/haenger.js lädt sie für die Tests in LISTE; Browsertests ohne haenger.js (e2e) rufen require('./pruefung-frei.js').an() selbst auf.
'use strict';
const fs = require('fs'), path = require('path');
const DATEI = path.join(__dirname, '..', 'dist', 'solo-start.html'), ALT = /function bescheidFrei\(\) ?\{ ?return VAR_PFLEGE ?\|\| ?\(!!beratung ?&& ?fachFrei\(\)\);? ?\}/;
const LISTE = /^(test-(alter-pruefung|altstaende|bausteine-dom|bescheid-neuladen|brief-.*|denetz-dom|fehlerarten-bescheid|fri-.*|frisch-dom|fristen-dom|gutachten-vollstaendig|haushalt-derive|herkunft-dom|infotexte-dom|kette-(?!antragsweg|antraege-).*|kostensenkung-dom|leer-einheitlich|miet-frage|ohne-geld|ohne-vorlesen|ohne-wohnung|p1-bescheid|p4-kleine-listen|p5-.*|pflege-(alter|grenzen-dom|r8|schreiben-alt)|recht-27|rechtsbehelf-matrix|reife-pflege-1213|runde9.*|verkaufsreife-d|suche|vorgang-wechsel-dom|spaeter)\.js|breite-pdf\.js)$/;
const ersetzt = (text) => { if (!ALT.test(text)) throw new Error('[pruefung-frei] bescheidFrei() nicht gefunden: Muster in test/pruefung-frei.js an src/app.js anpassen'); return text.replace(ALT, 'function bescheidFrei() { return true; }'); };
let schon = false;
function an() {
  if (schon) return; schon = true;
  const echt = fs.readFileSync, istApp = (f) => typeof f === 'string' && path.resolve(f) === DATEI;
  fs.readFileSync = function (f) { const r = echt.apply(this, arguments); return istApp(f) ? (typeof r === 'string' ? ersetzt(r) : Buffer.from(ersetzt(r.toString('utf8')))) : r; };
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
module.exports = { an, LISTE };
