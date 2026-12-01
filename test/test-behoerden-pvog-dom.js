// Zuständige Stellen bundesweit in der App-Datei (dist, JSDOM): komprimierter Datenblock wird erst bei Bedarf entpackt,
// Stelle je Gemeinde erscheint in der Karte (Beispiel Ratingen, Kreis Mettmann: Wohngeld bei der Stadt), Quelle Portalverbund.
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'sozialleistungslotse.html'), 'utf8');
const PV = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'behoerden-pvog.json'), 'utf8'));
let n = 0, fails = 0;
const check = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : String(x).slice(0, 400)); } };
const errors = [];
const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
  runScripts: 'dangerously', pretendToBeVisual: true,
  beforeParse(w) {
    w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
    const mem = { 'lotse.ack': '1', 'lotse-lang': 'de' };
    Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
    if (!w.TextDecoder) w.TextDecoder = TextDecoder;
    w.addEventListener('error', (e) => errors.push(e.message));
  }
});
const w = dom.window, d = w.document;
const block = d.getElementById('solo-daten-behoerden');
check('[beh-pvog-app] Datenblock vorhanden, gepackt ["deflate-raw", Länge, Base64], kleiner als 500 KB', !!block && block.textContent.length < 500 * 1024 && (() => { const j = JSON.parse(block.textContent); return j[0] === 'deflate-raw' && j[1] > 500000 && /^[A-Za-z0-9+/=]+$/.test(j[2]); })());
check('[beh-pvog-app] Beim Start nicht entpackt (Block noch im Dokument nach dem Start)', !!d.getElementById('solo-daten-behoerden'));
check('[beh-pvog-app] Bundesweit verfügbar', w.eval('Behoerden.bundesweit()') === true);
const ratingen = w.eval("JSON.stringify(Behoerden.fuer('wohngeld', '051580028028'))");
const erwartet = (() => { const K = PV.k['05158']; const v = (K.g && K.g['0028028'] && K.g['0028028'].wohngeld !== undefined) ? K.g['0028028'].wohngeld : K.d.wohngeld; return PV.o[v]; })();
check('[beh-pvog-app] Entpackte Daten stimmen mit der Quelle überein (Ratingen, Wohngeld)', JSON.parse(ratingen).name === erwartet[0] && JSON.parse(ratingen).anschrift.join('|') === erwartet[1].join('|'), ratingen);
check('[beh-pvog-app] Nach dem ersten Bedarf: Block aufgeräumt', !d.getElementById('solo-daten-behoerden'));
check('[beh-pvog-app] PLZ -> Gemeinde in der App (40878 Ratingen)', w.eval("Behoerden.gemeinde('40878', 'Ratingen', '05158')") === '051580028028');
// Karte Wohngeld mit PLZ 40878: Stelle der Stadt Ratingen
w.__solo.set({ adults: 1, kids: 2, kidsU6: 1, kids14: 0, young: 0, bezug: {}, plz: '40878', bundesland: 'NW', miete: 900, ek1Art: 'lohn', ek1Brutto: 1600 });
const karte = d.getElementById('c-wohngeld');
const txt = karte ? karte.textContent.replace(/\s+/g, ' ') : '';
check('[beh-pvog-app] Karte Wohngeld zeigt die Stelle aus dem Portalverbund mit Anschrift', txt.indexOf(erwartet[1][0]) >= 0 && txt.indexOf(erwartet[1][1]) >= 0, txt.slice(0, 600));
check('[beh-pvog-app] Quelle Portalverbund mit Abrufdatum genannt', txt.indexOf('servicesuche.bund.de') >= 0 && txt.indexOf(PV.stand.abgerufen) >= 0, txt.slice(-600));
check('[beh-pvog-app] Keine Skriptfehler', errors.length === 0, errors.join(' | '));
console.log(fails ? fails + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN' : 'Behörden bundesweit (App): ' + n + ' Prüfungen bestanden');
process.exit(fails ? 1 : 0);
