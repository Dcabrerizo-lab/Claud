// PLZ-Liste erst bei Bedarf (Startgröße 05.12.2026, Startgrenze 3 MB bleibt): In der Web-Datei liegt die große PLZ-Liste als gepackter
// Datenblock solo-daten-plz; das Startskript enthält nur den kleinen Teil. Geprüft in SoLo und SoLo Pflege & Rente (gebaute Datei im Speicher, JSDOM):
// Block vorhanden und gepackt, beim Start nicht entpackt, erste PLZ-Eingabe wie bisher (Bundesland, Mietenstufe, Ort), danach aufgeräumt,
// Ergebnis gleich wie mit den vollen Daten (src/plz.js in Node), App-Paket unverändert mit vollen Daten. Ohne Netz: JSDOM lädt nichts nach.
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const { webcrypto } = require('crypto');
const { render } = require('../scripts/build.js');
const Plz = require('../src/plz.js');
const DATEN = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'plz-data.json'), 'utf8'));
Plz.init(DATEN);
const SG = require('../tools/startgroesse.js');

let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? String(info).slice(0, 400) : ''); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));

(async () => {
  for (const [name, opt] of [['SoLo', { variante: 'solo' }], ['SoLo Pflege & Rente', { variante: 'pflege' }]]) {
    const T = (x) => `[plz-block] ${name}: ${x}`;
    const html = render(opt).html;
    const start = html.replace(/<script type="application\/json" id="solo-(sprache|daten)-[^"]+">[^<]*<\/script>\n/g, '');
    ok(T('Startskript ohne die große PLZ-Liste'), !/"plz":\{"0/.test(start) && /Plz\.init\(JSON\.parse\('\{[^']*"gepackt":true/.test(start));
    ok(T(`beim Start geparster Teil höchstens 95 % der Grenze (${SG.kb(Buffer.byteLength(start))})`), Buffer.byteLength(start) <= 0.95 * SG.GRENZE, (SG.anteil(Buffer.byteLength(start)) * 100).toFixed(1) + ' %');
    const errors = [], mem = { 'lotse.ack': '1', 'lotse-lang': 'de' };
    const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
      runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/',
      beforeParse(w) {
        w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
        Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
        Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
        if (!w.TextDecoder) w.TextDecoder = TextDecoder;
        w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      }
    });
    const w = dom.window, d = w.document;
    await warte(60);
    const block = d.getElementById('solo-daten-plz');
    ok(T('Datenblock vorhanden, gepackt ["deflate-raw", Länge, Base64]'), !!block && (() => { const j = JSON.parse(block.textContent); return j[0] === 'deflate-raw' && j[1] > 400000 && /^[A-Za-z0-9+/=]+$/.test(j[2]); })());
    ok(T('Datenblock steht vor dem Startskript (beim Start schon im Dokument)'), html.indexOf('id="solo-daten-plz"') < html.indexOf('Plz.init(') && html.indexOf('id="solo-daten-plz"') < html.indexOf('const I18N ='));
    ok(T('PLZ-Feld sichtbar, Block beim Start noch nicht entpackt'), w.eval('Plz.available()') === true && !d.getElementById('plzField').hidden && !!d.getElementById('solo-daten-plz'));
    // Erste PLZ-Eingabe wie ein Nutzer: Bundesland und Mietenstufe werden gesetzt (Erlangen 91052: Bayern, eine Mietenstufe)
    const feld = d.getElementById('plz');
    feld.value = '91052'; feld.dispatchEvent(new w.Event('input', { bubbles: true })); feld.dispatchEvent(new w.Event('change', { bubbles: true })); await warte(20);
    const soll = Plz.lookup('91052');
    ok(T('PLZ 91052: Bundesland und Mietenstufe wie mit den vollen Daten'), d.getElementById('bundesland').value === soll.bl && d.getElementById('mietstufe').value === String(soll.stufe), [d.getElementById('bundesland').value, d.getElementById('mietstufe').value, soll.bl, soll.stufe].join());
    ok(T('PLZ 91052: Ort steht da'), d.getElementById('plzOut').textContent.includes(soll.candidates[0].label), d.getElementById('plzOut').textContent);
    ok(T('Nach der ersten Abfrage: Block aufgeräumt'), !d.getElementById('solo-daten-plz'));
    for (const p of ['01067', '20095', '40878', '80331', '99998', '12345', '00000']) ok(T(`Plz.lookup(${p}) gleich wie mit den vollen Daten`), w.eval(`JSON.stringify(Plz.lookup('${p}'))`) === JSON.stringify(Plz.lookup(p)), p);
    ok(T('Bundesländer und Stand unverändert'), w.eval('JSON.stringify(Plz.blList())') === JSON.stringify(Plz.blList()) && w.eval('JSON.stringify(Plz.info())') === JSON.stringify(Plz.info()));
    ok(T('ohne Skriptfehler'), !errors.length, errors.join(' | '));
  }
  // App-Paket (opts.native): wie Web gepackter Datenblock (Startgröße App-Paket; Datenblock wird nicht ausgeführt, CSP unverändert)
  const app = render({ native: true }).html;
  ok('[plz-block] App: Datenblock wie Web, Startskript ohne große PLZ-Liste', /id="solo-daten-plz"/.test(app) && !/"plz":\{"0/.test(app) && /Plz\.init\(JSON\.parse\('\{[^']*"gepackt":true/.test(app));
  // Ohne PLZ-Daten (opts.plz === false): weder Block noch Daten
  const ohne = render({ plz: false }).html;
  { const PLZ = require('../src/plz.js'), D = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'content', 'plz-data.json'), 'utf8'));
    let gleich = false; try { require('assert').deepStrictEqual(PLZ.ausSpalten(JSON.parse(JSON.stringify(PLZ.spalten(D)))), { plz: D.plz, kreise: D.kreise, stufen27: D.stufen27 }); gleich = true; } catch (e) { gleich = false; }
    ok('[plz-block] Spaltenform ergibt genau dieselben Daten (alle PLZ, Kreise, Stufen 2027)', gleich); }
  ok('[plz-block] Ohne PLZ-Daten: kein Block, Plz.init(null)', !/id="solo-daten-plz"/.test(ohne) && /Plz\.init\(null\)/.test(ohne));
  console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `[plz-block] PLZ-Liste erst bei Bedarf: alle ${n} Prüfungen bestanden`);
  process.exit(f ? 1 : 0);
})();
