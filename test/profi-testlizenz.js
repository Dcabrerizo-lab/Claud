// Testlizenzen für Oberflächen-Tests der Profi-Ansicht (erweiterungen/profi.js). Eigenes Schlüsselpaar NUR im Speicher dieses Tests;
// der private Schlüssel wird nie gespeichert. Damit die gebaute App die Testlizenz annimmt, ersetzt html() im gebauten HTML den
// öffentlichen Schlüssel (erweiterungen/lizenz-schluessel.json) durch den öffentlichen Testschlüssel – nur im Test, nie in dist/.
'use strict';
const fs = require('fs');
const path = require('path');
const { webcrypto } = require('crypto');
const L = require('../erweiterungen/lizenz.js');
const ALG = { name: 'ECDSA', namedCurve: 'P-256' };
const APP = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'erweiterungen', 'lizenz-schluessel.json'), 'utf8')).jwk;

async function testLizenzen() {
  const paar = async () => { const kp = await webcrypto.subtle.generateKey(ALG, true, ['sign', 'verify']); return { priv: await webcrypto.subtle.exportKey('jwk', kp.privateKey), pub: await webcrypto.subtle.exportKey('jwk', kp.publicKey) }; };
  const k = await paar(), fremd = await paar();
  const daten = (d) => Object.assign({ v: 1, id: 'TEST-1', stelle: 'Test-Beratungsstelle', plaetze: 1, ab: '2020-01-01', bis: '2099-12-31', ausgestellt: '2020-01-01' }, d);
  const sig = async (d, priv) => JSON.stringify(await L.signiere(daten(d), priv || k.priv));
  const ersetze = (html) => {
    if (!html.includes(APP.x) || !html.includes(APP.y)) throw new Error('Öffentlicher Schlüssel nicht im gebauten HTML gefunden');
    return html.split(APP.x).join(k.pub.x).split(APP.y).join(k.pub.y);
  };
  return {
    html: ersetze,
    pub: k.pub,
    // eigene Testlizenz (z. B. andere Nummer oder Ablauf in wenigen Tagen), signiert mit demselben Testschlüssel
    signiere: (d) => sig(d),
    gueltig: await sig({}),
    abgelaufen: await sig({ id: 'TEST-2', bis: '2021-12-31' }),
    demo: await sig({ id: 'TEST-3', demo: true }),
    fremd: await sig({ id: 'TEST-4' }, fremd.priv)
  };
}
// Sperrliste im gebauten HTML ersetzen (erweiterungen/profi.js, scripts/build.js setzt erweiterungen/lizenz-sperrliste.json ein) – nur im Test
function sperre(html, nummern) {
  const alt = html.match(/let gesperrt = (\[[^\]]*\]);/);
  if (!alt) throw new Error('Sperrliste nicht im gebauten HTML gefunden');
  return html.replace(alt[0], () => 'let gesperrt = ' + JSON.stringify(nummern) + ';');
}
// Lizenz als Code zum Einfügen (wie tools/lizenz.js)
const alsCode = (json) => L.b64u.aus(Buffer.from(json, 'utf8'));
// Beratungsmodus gibt es nur mit gültiger Profi-Lizenz (Entscheidung David 13.12.2026, test/test-ansicht-ratsuchende.js [ansicht-rs]).
// Für Oberflächen-Tests: Lizenz wie eine Fachkraft über die Oberfläche einlesen (#plCode, #plEinlesen) und warten, bis sie gilt.
// Das gebaute HTML muss vorher mit html() vorbereitet sein; im Fenster muss window.crypto (webcrypto) gesetzt sein.
async function lizenzEinlesen(w, lizenz) {
  const d = w.document, warte = (ms) => new Promise((r) => setTimeout(r, ms));
  for (let i = 0; i < 200 && !d.getElementById('plCode'); i++) await warte(10); // erweiterungen/profi.js baut den Bereich nach dem Start
  const c = d.getElementById('plCode'), b = d.getElementById('plEinlesen');
  if (!c || !b) throw new Error('Lizenz-Feld fehlt (#plCode/#plEinlesen)');
  c.value = lizenz; b.click();
  for (let i = 0; i < 300 && !(w.SoloProfi && w.SoloProfi.frei()); i++) await warte(10);
  if (!(w.SoloProfi && w.SoloProfi.frei())) throw new Error('Testlizenz nicht angenommen (html() vergessen?)');
  await warte(0);
}
module.exports = { testLizenzen, alsCode, webcrypto, lizenzEinlesen, sperre };
