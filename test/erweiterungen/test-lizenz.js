// Tests: Profi-Lizenz (Erweiterung, nicht Teil von npm test der App 1.2.0). Schlüssel werden nur im Speicher erzeugt.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const { subtle } = require('crypto').webcrypto;
const L = require('../../erweiterungen/lizenz.js');
const ROOT = path.join(__dirname, '..', '..');
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info) : ''); } };
(async () => {
  const kp = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const priv = await subtle.exportKey('jwk', kp.privateKey), pub = await subtle.exportKey('jwk', kp.publicKey);
  const fremd = await subtle.exportKey('jwk', (await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])).publicKey);
  const d = { v: 1, id: 'L-1', stelle: 'Sozialberatung Musterstadt', plaetze: 10, ab: '2027-01-01', bis: '2027-12-31', ausgestellt: '2026-11-20' };
  const liz = await L.signiere(d, priv);
  ok('gültig im Zeitraum', (await L.pruefe(liz, pub, '2027-06-01')).gueltig === true);
  ok('erster Tag gültig', (await L.pruefe(liz, pub, '2027-01-01')).gueltig === true);
  ok('letzter Tag gültig', (await L.pruefe(liz, pub, '2027-12-31')).gueltig === true);
  ok('am Tag danach abgelaufen', (await L.pruefe(liz, pub, '2028-01-01')).grund === 'abgelaufen');
  ok('vor Beginn: noch nicht', (await L.pruefe(liz, pub, '2026-12-31')).grund === 'nochNicht');
  ok('bald Ablauf (30 Tage)', (await L.pruefe(liz, pub, '2027-12-05')).baldAblauf === true);
  ok('als Text (Datei-Inhalt) prüfbar', (await L.pruefe(JSON.stringify(liz), pub, '2027-06-01')).gueltig === true);
  const veraendert = JSON.parse(JSON.stringify(liz)); veraendert.daten.stelle = 'Andere Stelle';
  ok('Name geändert → Signatur ungültig', (await L.pruefe(veraendert, pub, '2027-06-01')).grund === 'signatur');
  const verlaengert = JSON.parse(JSON.stringify(liz)); verlaengert.daten.bis = '2099-12-31';
  ok('Datum verlängert → Signatur ungültig', (await L.pruefe(verlaengert, pub, '2027-06-01')).grund === 'signatur');
  const mehr = JSON.parse(JSON.stringify(liz)); mehr.daten.plaetze = 999;
  ok('Plätze erhöht → Signatur ungültig', (await L.pruefe(mehr, pub, '2027-06-01')).grund === 'signatur');
  const demoDazu = JSON.parse(JSON.stringify(liz)); demoDazu.daten.demo = true;
  ok('Feld ergänzt → Signatur ungültig', (await L.pruefe(demoDazu, pub, '2027-06-01')).grund === 'signatur');
  ok('fremder Schlüssel → ungültig', (await L.pruefe(liz, fremd, '2027-06-01')).grund === 'signatur');
  ok('Unsinn → Format', (await L.pruefe('kein json', pub, '2027-06-01')).grund === 'format');
  ok('leeres Objekt → Format', (await L.pruefe({}, pub, '2027-06-01')).grund === 'format');
  ok('kaputte Signatur → ungültig', (await L.pruefe(Object.assign({}, liz, { sig: 'AAAA' }), pub, '2027-06-01')).grund === 'signatur');
  ok('Reihenfolge der Felder egal', (await L.pruefe({ sig: liz.sig, daten: { bis: d.bis, ab: d.ab, stelle: d.stelle, plaetze: d.plaetze, id: d.id, ausgestellt: d.ausgestellt, v: 1 } }, pub, '2027-06-01')).gueltig === true);
  for (const g of ['ok', 'format', 'signatur', 'nochNicht', 'abgelaufen']) ok('Text für ' + g, !!L.TEXT[g]);

  // Demo-Lizenz im Repository passt zum Demo-Schlüssel
  const sch = JSON.parse(fs.readFileSync(path.join(ROOT, 'erweiterungen/lizenz-schluessel.json'), 'utf8'));
  const demo = JSON.parse(fs.readFileSync(path.join(ROOT, 'erweiterungen/demo-lizenz.json'), 'utf8'));
  const pd = await L.pruefe(demo, sch.jwk, '2027-03-01');
  ok('Demo-Lizenz gültig und als Demo markiert', pd.gueltig && pd.demo === true, pd);

  // Kein privater Schlüssel im Repository (JWK mit Feld „d“ oder PEM)
  const dateien = cp.execSync('git ls-files -co --exclude-standard', { cwd: ROOT }).toString().split('\n').filter((x) => x && !x.startsWith('node_modules') && /\.(json|jwk|pem|js|txt|md|key)$/.test(x));
  const treffer = dateien.filter((x) => { try { const t = fs.readFileSync(path.join(ROOT, x), 'utf8'); return /"kty"\s*:\s*"EC"[^}]*"d"\s*:\s*"/.test(t) || /BEGIN (EC |)PRIVATE KEY/.test(t); } catch (e) { return false; } });
  ok('kein privater Schlüssel im Repository', treffer.length === 0, treffer);

  // Werkzeuge: Schlüssel nie im Projektordner, kein Überschreiben; Ausstellen und Prüfen funktioniert
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'solo-liz-'));
  const r1 = cp.spawnSync('node', ['tools/lizenz-schluessel.js', path.join(ROOT, 'erweiterungen', 'x.jwk')], { cwd: ROOT, encoding: 'utf8' });
  ok('Werkzeug verweigert Schlüssel im Projektordner', r1.status === 1 && !fs.existsSync(path.join(ROOT, 'erweiterungen', 'x.jwk')));
  const privPfad = path.join(tmp, 'privat.jwk'); fs.writeFileSync(privPfad, '{}');
  const r2 = cp.spawnSync('node', ['tools/lizenz-schluessel.js', privPfad], { cwd: ROOT, encoding: 'utf8' });
  ok('Werkzeug überschreibt keinen vorhandenen Schlüssel', r2.status === 1 && fs.readFileSync(privPfad, 'utf8') === '{}');
  // Ausstellen mit eigenem Schlüsselpaar (tools/lizenz.js): öffentlicher Schlüssel als eigene Datei im Temp-Ordner, das Repository bleibt unverändert
  fs.writeFileSync(privPfad, JSON.stringify(priv));
  const pubPfad = path.join(tmp, 'oeffentlich.json'); fs.writeFileSync(pubPfad, JSON.stringify({ demo: false, jwk: pub }));
  const sperrPfad = path.join(tmp, 'sperre.json'); fs.writeFileSync(sperrPfad, JSON.stringify({ gesperrt: [] }));
  const r3 = cp.spawnSync('node', [path.join(ROOT, 'tools/lizenz.js'), 'ausstellen', '--stelle', 'Test-Stelle', '--plaetze', '2', '--bis', '2030-12-31', '--schluessel', privPfad,
    '--oeffentlich', pubPfad, '--liste', path.join(tmp, 'l.csv'), '--ziel', tmp, '--sperrliste', sperrPfad], { cwd: tmp, encoding: 'utf8' });
  const ausgestellt = fs.readdirSync(tmp).filter((x) => /^SoLo-Lizenz-L-\d{4}-0001-bis-2030-12-31\.json$/.test(x));
  ok('Lizenz ausgestellt', r3.status === 0 && ausgestellt.length === 1, r3.stderr);
  if (r3.status === 0) ok('ausgestellte Lizenz gültig', (await L.pruefe(fs.readFileSync(path.join(tmp, ausgestellt[0]), 'utf8'), pub, '2029-01-01')).gueltig === true);
  fs.rmSync(tmp, { recursive: true, force: true });

  // Profi-Ansicht in der App (erweiterungen/profi.js): Demo-Lizenz nur in der Vorschau, Code (Base64url) wie Datei, Ablauf → keine Profiansicht
  global.Lizenz = L;
  const P = require('../../erweiterungen/profi.js');
  ok('Profi: gültige Lizenz', (await P.pruefe(JSON.stringify(liz), pub, '2027-06-01', false)).gueltig === true);
  ok('Profi: Lizenz als Code eingefügt', (await P.pruefe(L.b64u.aus(Buffer.from(JSON.stringify(liz))), pub, '2027-06-01', false)).gueltig === true);
  ok('Profi: abgelaufene Lizenz ungültig', (await P.pruefe(JSON.stringify(liz), pub, '2028-01-01', false)).grund === 'abgelaufen');
  ok('Profi: fremder Schlüssel ungültig', (await P.pruefe(JSON.stringify(liz), fremd, '2027-06-01', false)).grund === 'signatur');
  ok('Profi: Demo-Lizenz in der App abgelehnt', (await P.pruefe(demo, sch.jwk, '2027-03-01', false)).grund === 'demo');
  ok('Profi: Demo-Lizenz in der Vorschau erlaubt', (await P.pruefe(demo, sch.jwk, '2027-03-01', true)).gueltig === true);
  ok('Profi: leer → keine', (await P.pruefe('', pub, '2027-06-01', false)).grund === 'keine');
  const W = require('../../erweiterungen/widerspruch.js');
  const fw = W.text({ art: 'sgb2', bescheidDatum: '2027-01-10', heute: '2027-01-20', punkte: [], fristwahrend: true });
  ok('Fristwahrender Widerspruch: ohne Begründung, „Die Begründung reiche ich nach.“', /hiermit lege ich Widerspruch/.test(fw) && /Die Begründung reiche ich nach\./.test(fw) && !/Begründung:|sobald ich/.test(fw), fw);
  const bl = W.beratungsliste({ art: 'wohngeld', bescheidDatum: '2027-01-10', heute: '2027-01-20', posten: [{ name: 'Wohngeld', bescheid: 100, erwartet: 120, recht: '§ 19 WoGG' }], alle: [], grenzen: 'Nicht geprüft: x', eur: (x) => x + ' €' });
  ok('Liste für die Beratung: Stelle mit beiden Werten, keine Bewertung', /Wohngeld: im Bescheid 100 €, allgemeine Rechnung 120 €/.test(bl) && !/zu deinen Lasten|Fehler|zu wenig/.test(bl), bl);

  console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `Profi-Lizenz: alle ${n} Prüfungen bestanden`);
  process.exit(f ? 1 : 0);
})();
