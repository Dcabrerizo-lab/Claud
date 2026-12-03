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
    gueltig: await sig({}),
    abgelaufen: await sig({ id: 'TEST-2', bis: '2021-12-31' }),
    demo: await sig({ id: 'TEST-3', demo: true }),
    fremd: await sig({ id: 'TEST-4' }, fremd.priv)
  };
}
// Lizenz als Code zum Einfügen (wie tools/lizenz-erstellen.js)
const alsCode = (json) => L.b64u.aus(Buffer.from(json, 'utf8'));
module.exports = { testLizenzen, alsCode, webcrypto };
