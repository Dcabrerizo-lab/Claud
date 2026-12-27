// Lizenzverwaltung Weg A (Entscheidung David 13.12.2026): tools/lizenz.js, Sperrliste, Erinnerung 30 Tage vor Ablauf.
// [lizenz-verw]            Werkzeug: ausstellen → einlesen gültig (Datei und Code), Nummer automatisch fortlaufend, verlängern (gleiche Nummer,
//                          neues Ende), Liste als CSV für Excel (BOM, Semikolon, Formeln entschärft), „liste“ und „bald“ (30 Tage), ohne Schlüssel
//                          klare Meldung und nichts geändert, Schlüssel/Liste/Lizenzdateien nie im Projektordner, privater Schlüssel nie in
//                          Ausgabe oder Datei (auch nicht bei kaputter Schlüsseldatei).
// [lizenz-verw-sperre]     sperren trägt nur die Nummer in die Sperrliste ein; die App lehnt gesperrte Nummern ab: beim Einlesen (nichts
//                          gespeichert, Meldung pl.gesperrt ohne erfundene Adresse) und beim Start (gespeicherte Lizenz wirkt nicht, kein
//                          Beratungsmodus, keine Zeile „Für Fachkräfte“); die Sperrliste des Repositorys steht im gebauten Start-HTML.
// [lizenz-verw-erinnerung] „Ihre Lizenz läuft am {datum} ab.“ im Band des Beratungsmodus ab 30 Tagen vor Ablauf, nicht früher, nicht ohne
//                          Lizenz, nicht nach Ablauf; Texte in 13 Sprachen und Einfacher Sprache.
// Schlüssel nur für diesen Test im Temp-Ordner (wie test/profi-testlizenz.js), nie ein echter Schlüssel. Fassung: SoLo Start (dist/solo-start.html).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { webcrypto } = require('crypto');
const L = require('../erweiterungen/lizenz.js');
const K = require('./kette-hilfe.js');
const { testLizenzen, alsCode, sperre } = require('./profi-testlizenz.js');
const I18N = require('../dist/i18n-start.js');
const ZUSATZ = require('../src/lang/zusatz/de.json');
const EINFACH = require('../src/lang/einfach/zusatz.json');
const ROOT = path.join(__dirname, '..');
const WERKZEUG = path.join(ROOT, 'tools', 'lizenz.js');
const { ck, ende } = K.pruefer('lizenz-verw');
const pl = (k, p) => String(ZUSATZ[k]).replace(/\{(\w+)\}/g, (m, n) => (p && p[n] != null ? p[n] : m));
const pad = (n) => String(n).padStart(2, '0');
const tag = (t) => { const d = new Date(); d.setDate(d.getDate() + t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const de = (iso) => iso.split('-').reverse().join('.');
const SPRACHEN = ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa', 'fa-AF', 'ps', 'so'];

(async () => {
  // ================= Werkzeug =================
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'solo-lizverw-'));
  const kp = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const priv = await webcrypto.subtle.exportKey('jwk', kp.privateKey), pub = await webcrypto.subtle.exportKey('jwk', kp.publicKey);
  const privPfad = path.join(tmp, 'schluessel', 'privat.jwk'); fs.mkdirSync(path.dirname(privPfad)); fs.writeFileSync(privPfad, JSON.stringify(priv));
  const pubPfad = path.join(tmp, 'oeffentlich.json'); fs.writeFileSync(pubPfad, JSON.stringify({ demo: false, jwk: { kty: pub.kty, crv: pub.crv, x: pub.x, y: pub.y } }));
  const liste = path.join(tmp, 'verwaltung', 'lizenzen.csv'), ziel = path.join(tmp, 'dateien'), sperrPfad = path.join(tmp, 'sperrliste.json');
  fs.copyFileSync(path.join(ROOT, 'erweiterungen', 'lizenz-sperrliste.json'), sperrPfad);
  const ausgaben = [];
  const lauf = (args, env, mitSchluessel) => {
    const a = [WERKZEUG].concat(args, ['--liste', liste, '--ziel', ziel, '--sperrliste', sperrPfad, '--oeffentlich', pubPfad], mitSchluessel === false ? [] : ['--schluessel', privPfad]);
    const r = cp.spawnSync('node', a, { cwd: tmp, encoding: 'utf8', env: Object.assign({}, process.env, { SOLO_LIZENZ_SCHLUESSEL: '' }, env || {}) });
    ausgaben.push(r.stdout, r.stderr);
    return r;
  };
  const code = (out) => { const z = out.trim().split('\n'); return z[z.length - 1].trim(); };
  global.Lizenz = L;
  const P = require('../erweiterungen/profi.js');
  const pruefe = (t, tagIso) => P.pruefe(t, pub, tagIso || tag(0), false);

  const STELLE = '=Beratung; "Süd" e.V.';
  const a1 = lauf(['ausstellen', '--stelle', STELLE, '--plaetze', '5', '--bis', tag(10)]);
  const jahr = tag(0).slice(0, 4), n1 = 'L-' + jahr + '-0001', n2 = 'L-' + jahr + '-0002';
  const datei1 = path.join(ziel, 'SoLo-Lizenz-' + n1 + '-bis-' + tag(10) + '.json');
  ck('[lizenz-verw] ausstellen: Erfolg, Lizenzdatei mit automatischer Nummer', a1.status === 0 && fs.existsSync(datei1), a1.stderr || a1.stdout);
  const r1 = fs.existsSync(datei1) ? await pruefe(fs.readFileSync(datei1, 'utf8')) : {};
  ck('[lizenz-verw] ausgestellte Lizenzdatei in der App gültig (Stelle, Plätze, ab heute, bis)', r1.gueltig && r1.id === n1 && r1.stelle === STELLE && r1.plaetze === 5 && r1.ab === tag(0) && r1.bis === tag(10), r1);
  ck('[lizenz-verw] Code zum Einlesen gültig, gleiche Lizenz', (await pruefe(code(a1.stdout))).id === n1);
  const a2 = lauf(['ausstellen', '--stelle', 'Zweite Stelle', '--plaetze', '2', '--ab', de(tag(-5)), '--bis', tag(200)]);
  ck('[lizenz-verw] zweite Lizenz: nächste Nummer, Datum auch als TT.MM.JJJJ', a2.status === 0 && (await pruefe(code(a2.stdout))).id === n2 && (await pruefe(code(a2.stdout))).ab === tag(-5), a2.stderr);
  ck('[lizenz-verw] falsche Angaben abgelehnt (bis vor ab, kein Datum, Plätze 0)', lauf(['ausstellen', '--stelle', 'X', '--ab', tag(5), '--bis', tag(1)]).status === 1 &&
    lauf(['ausstellen', '--stelle', 'X', '--bis', '31.02.2027']).status === 1 && lauf(['ausstellen', '--stelle', 'X', '--plaetze', '0', '--bis', tag(9)]).status === 1);

  // CSV
  const csv = fs.readFileSync(liste, 'utf8');
  const W = require(WERKZEUG);
  ck('[lizenz-verw] CSV für Excel: BOM, Semikolon, Kopfzeile mit allen Spalten', csv.startsWith('﻿') && csv.split('\r\n')[0] === '﻿Nummer;Stelle;Plätze;Gültig ab;Gültig bis;Status;Ausgestellt am;Letzte Änderung', csv.split('\r\n')[0]);
  ck('[lizenz-verw] CSV: Formel am Anfang entschärft, Semikolon/Anführungszeichen sicher', csv.includes('"\'=Beratung; ""Süd"" e.V."') && W.listeLesen(liste)[0].stelle === STELLE, csv);
  ck('[lizenz-verw] CSV: Datum als TT.MM.JJJJ, Status aktiv, Ausstellungsdatum heute', csv.includes(de(tag(10))) && W.listeLesen(liste).every((e) => e.status === 'aktiv' && e.ausgestellt === tag(0)));

  // liste / bald
  const li = lauf(['liste'], null, false);
  ck('[lizenz-verw] „liste“ ohne Schlüssel: beide Lizenzen mit Status', li.status === 0 && li.stdout.includes(n1) && li.stdout.includes(n2) && /aktiv/.test(li.stdout), li.stdout + li.stderr);
  const b1 = lauf(['bald'], null, false);
  ck('[lizenz-verw] „bald“: nur die Lizenz, die in 30 Tagen abläuft', b1.status === 0 && b1.stdout.includes(n1) && !b1.stdout.includes(n2) && b1.stdout.includes('noch 10 Tage'), b1.stdout);
  ck('[lizenz-verw] „bald --tage 300“ zeigt beide', (() => { const r = lauf(['bald', '--tage', '300'], null, false); return r.stdout.includes(n1) && r.stdout.includes(n2); })());

  // verlängern
  const v1 = lauf(['verlaengern', '--nummer', n1, '--bis', tag(400)]);
  const rv = v1.status === 0 ? await pruefe(code(v1.stdout)) : {};
  ck('[lizenz-verw] verlängern: gleiche Nummer, Stelle, Plätze, ab; neues Ende', rv.gueltig && rv.id === n1 && rv.stelle === STELLE && rv.plaetze === 5 && rv.ab === tag(0) && rv.bis === tag(400), v1.stderr || rv);
  ck('[lizenz-verw] verlängern: neue Datei, Liste mit neuem Ende und Änderungsdatum', fs.existsSync(path.join(ziel, 'SoLo-Lizenz-' + n1 + '-bis-' + tag(400) + '.json')) &&
    W.listeLesen(liste).find((e) => e.nummer === n1).bis === tag(400) && W.listeLesen(liste).find((e) => e.nummer === n1).geaendert === tag(0));
  ck('[lizenz-verw] nach Verlängerung nicht mehr in „bald“', !lauf(['bald'], null, false).stdout.includes(n1));
  ck('[lizenz-verw] verlängern auf früheres Ende oder unbekannte Nummer abgelehnt', lauf(['verlaengern', '--nummer', n1, '--bis', tag(50)]).status === 1 && lauf(['verlaengern', '--nummer', 'L-1999-0099', '--bis', tag(500)]).status === 1);

  // ohne Schlüssel / falscher Ort / kaputter Schlüssel
  const csvVor = fs.readFileSync(liste, 'utf8'), dateienVor = fs.readdirSync(ziel).length;
  const o1 = lauf(['ausstellen', '--stelle', 'Ohne', '--bis', tag(20), '--schluessel', path.join(tmp, 'gibtsnicht.jwk')], null, false);
  ck('[lizenz-verw] ohne Schlüssel: klare Meldung, nichts geändert', o1.status === 1 && /Kein privater Schlüssel gefunden/.test(o1.stderr) && fs.readFileSync(liste, 'utf8') === csvVor && fs.readdirSync(ziel).length === dateienVor, o1.stderr);
  const o2 = lauf(['verlaengern', '--nummer', n2, '--bis', tag(900), '--schluessel', path.join(tmp, 'gibtsnicht.jwk')], null, false);
  ck('[lizenz-verw] verlängern ohne Schlüssel: Meldung, Liste unverändert', o2.status === 1 && /Kein privater Schlüssel/.test(o2.stderr) && fs.readFileSync(liste, 'utf8') === csvVor);
  const o3 = lauf(['ausstellen', '--stelle', 'Env', '--bis', tag(20)], { SOLO_LIZENZ_SCHLUESSEL: privPfad }, false);
  ck('[lizenz-verw] Schlüssel aus der Umgebungsvariable SOLO_LIZENZ_SCHLUESSEL', o3.status === 0 && (await pruefe(code(o3.stdout))).gueltig, o3.stderr);
  const o4 = lauf(['ausstellen', '--stelle', 'Repo', '--bis', tag(20), '--schluessel', path.join(ROOT, 'erweiterungen', 'privat.jwk')], null, false);
  ck('[lizenz-verw] Schlüssel im Projektordner abgelehnt', o4.status === 1 && /Projektordner/.test(o4.stderr), o4.stderr);
  ck('[lizenz-verw] Liste und Lizenzdateien im Projektordner abgelehnt', cp.spawnSync('node', [WERKZEUG, 'liste', '--liste', path.join(ROOT, 'lizenzen.csv')], { encoding: 'utf8' }).status === 1 &&
    cp.spawnSync('node', [WERKZEUG, 'ausstellen', '--stelle', 'X', '--bis', tag(20), '--schluessel', privPfad, '--oeffentlich', pubPfad, '--liste', liste, '--sperrliste', sperrPfad, '--ziel', path.join(ROOT, 'dist')], { encoding: 'utf8' }).status === 1);
  const kaputt = path.join(tmp, 'kaputt.jwk'); fs.writeFileSync(kaputt, JSON.stringify({ kty: 'EC', d: 'GEHEIMGEHEIM12345' }).slice(0, -1) + ', kaputt'); // zur Laufzeit gebaut: im Quelltext kein Schlüsselmuster (Wächter in test-lizenz.js)
  const o5 = lauf(['ausstellen', '--stelle', 'K', '--bis', tag(20), '--schluessel', kaputt], null, false);
  ck('[lizenz-verw] kaputte Schlüsseldatei: Meldung ohne Inhalt der Datei', o5.status === 1 && !o5.stderr.includes('GEHEIM') && /kein gültiger privater/.test(o5.stderr), o5.stderr);
  const fremd = await webcrypto.subtle.exportKey('jwk', (await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])).privateKey);
  const fremdPfad = path.join(tmp, 'fremd.jwk'); fs.writeFileSync(fremdPfad, JSON.stringify(fremd));
  const o6 = lauf(['ausstellen', '--stelle', 'F', '--bis', tag(20), '--schluessel', fremdPfad], null, false);
  ck('[lizenz-verw] Schlüssel passt nicht zum öffentlichen Schlüssel der App: abgelehnt, keine Datei', o6.status === 1 && /Gegenprüfung/.test(o6.stderr) && !fs.readdirSync(ziel).some((x) => x.includes('F-')), o6.stderr);

  // ================= Sperren =================
  const s1 = lauf(['sperren', '--nummer', n2], null, false);
  const sp = JSON.parse(fs.readFileSync(sperrPfad, 'utf8'));
  ck('[lizenz-verw-sperre] sperren ohne Schlüssel: Nummer in der Sperrliste, Liste „gesperrt“', s1.status === 0 && sp.gesperrt.includes(n2) && W.listeLesen(liste).find((e) => e.nummer === n2).status === 'gesperrt', s1.stderr);
  ck('[lizenz-verw-sperre] Sperrliste enthält nur Nummern, keine Namen', !JSON.stringify(sp).includes('Zweite Stelle') && sp.gesperrt.every((x) => /^[A-Za-z0-9-]+$/.test(x)));
  ck('[lizenz-verw-sperre] zweimal sperren: kein doppelter Eintrag', lauf(['sperren', '--nummer', n2], null, false).status === 0 && JSON.parse(fs.readFileSync(sperrPfad, 'utf8')).gesperrt.filter((x) => x === n2).length === 1);
  ck('[lizenz-verw-sperre] gesperrt: nicht in „bald“, „liste“ zeigt gesperrt, verlängern abgelehnt', !lauf(['bald', '--tage', '999'], null, false).stdout.includes(n2) &&
    /gesperrt/.test(lauf(['liste'], null, false).stdout) && lauf(['verlaengern', '--nummer', n2, '--bis', tag(900)]).status === 1);
  const ungueltig = lauf(['sperren', '--nummer', 'a b;c'], null, false);
  ck('[lizenz-verw-sperre] ungültige Nummer nicht eingetragen', ungueltig.status === 1 && !JSON.parse(fs.readFileSync(sperrPfad, 'utf8')).gesperrt.includes('a b;c'));
  const nr3 = (await pruefe(code(o3.stdout))).id;
  ck('[lizenz-verw-sperre] neue Nummer überspringt gesperrte und vergebene', nr3 === 'L-' + jahr + '-0003', nr3);
  P.optionen({ sperrliste: JSON.parse(fs.readFileSync(sperrPfad, 'utf8')).gesperrt });
  const g = await pruefe(code(a2.stdout));
  ck('[lizenz-verw-sperre] App-Prüfung: gesperrte Nummer ungültig (grund gesperrt), Meldung ohne Adresse', !g.gueltig && g.grund === 'gesperrt' && P.statusText(g) === pl('pl.gesperrt') && !/@|https?:|www\.|\d{3,}/.test(pl('pl.gesperrt')), g);
  ck('[lizenz-verw-sperre] gesperrt gilt auch für abgelaufene; nicht gesperrte bleiben gültig', (await pruefe(code(a2.stdout), tag(300))).grund === 'gesperrt' && (await pruefe(code(v1.stdout))).gueltig);
  ck('[lizenz-verw-sperre] veränderte Lizenz bleibt „Signatur“ (Sperre prüft erst nach der Signatur)', (await pruefe(JSON.stringify(Object.assign(JSON.parse(Buffer.from(code(a2.stdout), 'base64url').toString()), { sig: 'AAAA' })))).grund === 'signatur');
  P.optionen({ sperrliste: [] });

  // Schlüssel nie in Ausgabe oder Datei
  const alleDateien = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? alleDateien(path.join(d, e.name)) : [path.join(d, e.name)]));
  const mitD = alleDateien(tmp).filter((f) => f !== privPfad && f !== fremdPfad && fs.readFileSync(f, 'utf8').includes(priv.d));
  ck('[lizenz-verw] privater Schlüssel in keiner Ausgabe', ausgaben.every((x) => !String(x).includes(priv.d) && !String(x).includes(fremd.d)));
  ck('[lizenz-verw] privater Schlüssel in keiner erzeugten Datei (Lizenzen, Liste, Sperrliste)', mitD.length === 0, mitD);

  // Sperrliste des Repositorys: nur Nummern, im gebauten Start-HTML enthalten (wirkt mit jedem Update)
  const repoSperre = JSON.parse(fs.readFileSync(path.join(ROOT, 'erweiterungen', 'lizenz-sperrliste.json'), 'utf8'));
  ck('[lizenz-verw-sperre] Sperrliste im Repository: Liste von Nummern', Array.isArray(repoSperre.gesperrt) && repoSperre.gesperrt.every((x) => typeof x === 'string' && /^[A-Za-z0-9-]+$/.test(x)));
  const startHtml = K.roh('start');
  ck('[lizenz-verw-sperre] gebautes Start-HTML enthält die Sperrliste des Repositorys', startHtml.includes('let gesperrt = ' + JSON.stringify(repoSperre.gesperrt.map(String)) + ';'));
  fs.rmSync(tmp, { recursive: true, force: true });

  // ================= App (SoLo Start, gebaut) =================
  const T = await testLizenzen();
  const bald = await T.signiere({ id: 'TEST-BALD', bis: tag(10) });
  const grenze = await T.signiere({ id: 'TEST-30', bis: tag(30) });
  const lange = await T.signiere({ id: 'TEST-LANG', bis: tag(31) });
  const weg = await T.signiere({ id: 'TEST-WEG', bis: tag(-1) });
  const gesperrt = await T.signiere({ id: 'TEST-SPERR' });
  const html = sperre(T.html(startHtml), ['TEST-SPERR']);
  const start = async (liz, beratung) => {
    const mem = { 'lotse.ack': '1' }; if (liz) mem['lotse.profi'] = liz; if (beratung) mem['lotse.beratung'] = '1';
    const s = K.seite(mem, { html, breite: 390 });
    await K.bis(() => s.w.SoloProfi && s.w.SoloProfi.geladen(), 4000); await K.warte(30);
    return s;
  };
  const band = (s) => (s.$('beratungBand') && !s.$('beratungBand').hidden ? s.$('beratungBandT').textContent : '');
  const fehler = [];

  const s1b = await start(bald, true);
  const erw = pl('pl.erinnerung', { datum: de(tag(10)) });
  ck('[lizenz-verw-erinnerung] Lizenz läuft in 10 Tagen ab: Band zeigt „Ihre Lizenz läuft am … ab.“', s1b.w.SoloProfi.frei() && band(s1b).includes(erw), band(s1b));
  K.nav(s1b, 'einst');
  ck('[lizenz-verw-erinnerung] unter „Für Fachkräfte“: Status mit „Läuft in 10 Tagen ab“', s1b.$('plStatus').textContent.includes(pl('pl.bald', { n: '10' })), s1b.$('plStatus').textContent);
  fehler.push(...s1b.errors);
  const s30 = await start(grenze, true);
  ck('[lizenz-verw-erinnerung] genau 30 Tage: Erinnerung da', band(s30).includes(pl('pl.erinnerung', { datum: de(tag(30)) })), band(s30));
  const s31 = await start(lange, true);
  ck('[lizenz-verw-erinnerung] 31 Tage: keine Erinnerung, Band mit Stelle', band(s31).includes('Test-Beratungsstelle') && !band(s31).includes(pl('pl.erinnerung', { datum: de(tag(31)) })), band(s31));
  const sOhne = await start(null, false);
  ck('[lizenz-verw-erinnerung] ohne Lizenz: keine Erinnerung, kein Band', sOhne.w.SoloProfi.erinnerung() === '' && band(sOhne) === '');
  const sWeg = await start(weg, true);
  ck('[lizenz-verw-erinnerung] nach Ablauf: Beratungsmodus aus, keine Erinnerung, „Lizenz einlesen“ wie für Ratsuchende', !sWeg.w.SoloProfi.frei() && band(sWeg) === '' && sWeg.w.SoloProfi.erinnerung() === '' &&
    sWeg.mem['lotse.beratung'] !== '1' && !!sWeg.$('fachLizenzZeile') && !sWeg.$('fachLizenzZeile').hidden && sWeg.$('setFach').hidden);
  fehler.push(...s30.errors, ...s31.errors, ...sOhne.errors, ...sWeg.errors);

  // Gespeicherte gesperrte Lizenz beim Start
  const sg = await start(gesperrt, true);
  ck('[lizenz-verw-sperre] Start mit gespeicherter gesperrter Lizenz: wirkt nicht (kein Beratungsmodus, kein Band, keine Zeile „Für Fachkräfte“)',
    sg.w.SoloProfi.status().grund === 'gesperrt' && !sg.w.SoloProfi.frei() && !sg.w.SoloProfi.aktiv() && band(sg) === '' && sg.$('setFach').hidden && !sg.$('fachLizenzZeile').hidden, sg.w.SoloProfi.status());
  ck('[lizenz-verw-sperre] gespeicherter Beratungsmodus wird ausgeschaltet', sg.mem['lotse.beratung'] !== '1', sg.mem['lotse.beratung']);
  sg.$('fachLizenzBtn').click(); await K.warte(30);
  ck('[lizenz-verw-sperre] Status zeigt „nicht mehr gültig“, Entfernen möglich', sg.$('plStatus').textContent === pl('pl.gesperrt') && !sg.$('plEntfernen').hidden, sg.$('plStatus').textContent);
  // Einlesen einer gesperrten Lizenz über die Bedienung
  const se = await start(null, false);
  K.nav(se, 'einst'); se.$('fachLizenzBtn').click(); await K.warte(20);
  se.$('plCode').value = alsCode(gesperrt); se.$('plEinlesen').click();
  await K.bis(() => se.$('plStatus').textContent === pl('pl.gesperrt'), 4000);
  ck('[lizenz-verw-sperre] gesperrte Lizenz einlesen: Meldung, nichts gespeichert, kein Beratungsmodus', se.$('plStatus').textContent === pl('pl.gesperrt') && !se.mem['lotse.profi'] && !se.w.SoloProfi.frei() && se.$('setFach').hidden, se.$('plStatus').textContent);
  se.$('plCode').value = alsCode(T.gueltig); se.$('plEinlesen').click();
  await K.bis(() => se.w.SoloProfi.frei(), 4000);
  ck('[lizenz-verw-sperre] Gegenprobe: nicht gesperrte Lizenz danach gültig', se.w.SoloProfi.frei() && !!se.mem['lotse.profi']);
  fehler.push(...sg.errors, ...se.errors);
  ck('[lizenz-verw] keine Skriptfehler in der App', fehler.length === 0, fehler.join(' | '));

  // ================= Texte =================
  for (const l of SPRACHEN) {
    const t = I18N[l] || {};
    ck('[lizenz-verw-erinnerung] Texte ' + l + ': pl.gesperrt und pl.erinnerung mit {datum}', !!t['pl.gesperrt'] && /\{datum\}/.test(t['pl.erinnerung'] || '') && (l === 'de' || t['pl.gesperrt'] !== ZUSATZ['pl.gesperrt']), [t['pl.gesperrt'], t['pl.erinnerung']]);
  }
  ck('[lizenz-verw-erinnerung] Einfache Sprache: beide Schlüssel vorhanden', !!EINFACH['pl.gesperrt'] && !!EINFACH['pl.erinnerung']);
  ende();
})().catch((e) => { console.log('FAIL [lizenz-verw] Abbruch: ' + (e && e.stack)); process.exit(1); });
