// Weitergabe an den Klienten (src/weitergabe.js): Kodierung/Dekodierung, Kompression, Code (AES-GCM/PBKDF2), falscher Code,
// Größenlimit, QR-Grenze, Datei-Format und strenge Prüfung bösartiger Daten. Aufruf: node test/test-weitergabe.js
'use strict';
const W = require('../src/weitergabe.js');
let fails = 0;
const ck = (n, c, x) => { if (!c) { fails++; console.log('FAIL', n, x || ''); } else console.log('ok  ', n); };
const art = (p) => p.then(() => 'ok', (e) => e && e.art);

const blatt = {
  l: 'en', rtl: false, zwei: true,
  titel: { art: 'h', k: 'Put together for you', de: 'Für dich zusammengestellt' },
  kopf: { art: 'p', k: 'Date: 21/11/2026', de: 'Datum: 21.11.2026' },
  abschnitte: [{ teil: 'unterlagen', h: { art: 'h', k: 'Bring along', de: 'Das bringst du mit' }, zeilen: [{ art: 'h3', k: 'Wohngeld', de: null }, { art: 'li', k: 'Rental agreement', de: 'Mietvertrag' }] }]
};
const auswahl = { s: 1, typ: 'auswahl', name: 'Familie A', datum: '2026-11-21', blatt, fristen: { v: 1, e: [{ id: 'ab12', art: 'zahl', bis: '2026-12-15', basis: { fest: '2026-12-15' } }] } };
const state = { s: { kinder: 2, miete: 650, plz: '90542', bezug: { wg: true } }, p: { name: 'Max Muster', geb: '01.01.1980', strasse: 'Weg 1', ort: '90542 Eckental', tel: '' }, e: true };
const vorgang = { s: 1, typ: 'vorgang', name: 'Haushalt B', datum: '2026-11-21', daten: { 'lotse.state': JSON.stringify(state), 'lotse.haken': JSON.stringify({ 'wg|u.miet': true }) } };

(async () => {
  // Rundreise ohne Code
  const c1 = await W._packenAlt(auswahl, null);
  ck('Kode beginnt mit SOLO: und ist base64url', c1.startsWith('SOLO:') && /^[A-Za-z0-9_-]+$/.test(c1.slice(5)));
  ck('Ohne Code: keine Abfrage nötig', !W.brauchtCode(c1) && W.istCode(c1));
  const r1 = await W.auspacken(c1);
  ck('Rundreise Auswahl (Blatt + Fristen) unverändert', JSON.stringify(r1.blatt) === JSON.stringify(blatt) && r1.fristen.e.length === 1 && r1.name === 'Familie A');
  // Kompression wirkt
  const gross = JSON.parse(JSON.stringify(auswahl)); for (let i = 0; i < 80; i++) gross.blatt.abschnitte[0].zeilen.push({ art: 'li', k: 'Lohnabrechnungen der letzten 3 Monate', de: 'Lohnabrechnungen der letzten 3 Monate' });
  const cg = await W._packenAlt(gross, null);
  ck('Kompression (deflate-raw) verkleinert deutlich', W.kannKomprimieren() && cg.length < JSON.stringify(gross).length / 3, cg.length + ' vs ' + JSON.stringify(gross).length);
  ck('Merker „komprimiert“ gesetzt', (W.unb64url(cg.slice(5))[1] & 1) === 1);
  // Mit Ziffern-Code (alte Dateien)
  const pin = '482915'; // Ziffern-Code alter Dateien (bis SoLo 1.10)
  const c2 = await W._packenAlt(vorgang, pin);
  ck('Mit Ziffern-Code: Kode verlangt ihn, Klartext nicht lesbar', W.brauchtCode(c2) && !Buffer.from(c2.slice(5), 'base64').toString('latin1').includes('Muster'));
  ck('Ohne Eingabe: Fehler „code“', await art(W.auspacken(c2)) === 'code');
  ck('Falscher Code: Fehler „codeFalsch“', await art(W.auspacken(c2, pin === '000000' ? '111111' : '000000')) === 'codeFalsch');
  const r2 = await W.auspacken(c2, pin);
  ck('Richtiger Code: Vorgang mit Angaben zurück', r2.typ === 'vorgang' && JSON.parse(r2.daten['lotse.state']).p.name === 'Max Muster');
  ck('Zwei Kodierungen mit gleichem Code unterscheiden sich (zufälliges Salz und IV)', (await W._packenAlt(vorgang, pin)) !== c2);
  ck('Ungültiger Code beim Packen abgelehnt', await art(W._packenAlt(vorgang, '12a')) === 'code');
  // Manipulation mit Code: GCM erkennt
  const bytes = W.unb64url(c2.slice(5)); bytes[bytes.length - 1] ^= 1;
  ck('Veränderter verschlüsselter Kode: wird abgelehnt', await art(W.auspacken('SOLO:' + W.b64url(bytes), pin)) === 'codeFalsch');
  // Datei
  const f = W.datei(c1);
  ck('Datei: JSON mit format/v/code, wieder lesbar', JSON.parse(f).format === 'solo' && W.ausDatei(f) === c1 && W.ausDatei(c1) === c1);
  ck('Datei: fremde Felder/Format abgelehnt', ['{"format":"solo","v":1,"code":"' + c1 + '","x":1}', '{"format":"pdf","v":1,"code":"' + c1 + '"}', '<html>', ''].every((t) => { try { W.ausDatei(t); return false; } catch (e) { return e.art === 'format'; } }));
  ck('Datei: zu groß abgelehnt', (() => { try { W.ausDatei('x'.repeat(W.MAX_DATEI + 1)); return false; } catch (e) { return e.art === 'zuGross'; } })());
  // Format-Fehler
  ck('Kaputter Kode: Format-Fehler', await art(W.auspacken('SOLO:@@@')) === 'format' && await art(W.auspacken('HALLO')) === 'format' && await art(W.auspacken('SOLO:' + W.b64url(new Uint8Array([2, 0, 1])))) === 'neuer');
  // Kompressions-Bombe: entpackt größer als 512 KB
  const bombe = await new Promise((res) => { const zlib = require('zlib'); res(zlib.deflateRawSync(Buffer.alloc(W.MAX_INHALT + 10000, 32))); });
  ck('Kompressions-Bombe (> 512 KB entpackt): „zuGross“', await art(W.auspacken('SOLO:' + W.b64url(new Uint8Array([1, 1, ...bombe])))) === 'zuGross');
  // Zu großer Inhalt beim Packen
  const riesig = { s: 1, typ: 'auswahl', blatt: JSON.parse(JSON.stringify(blatt)) }; for (let i = 0; i < 300; i++) riesig.blatt.abschnitte[0].zeilen.push({ art: 'li', k: 'x'.repeat(1900), de: null });
  ck('Inhalt über 512 KB: „zuGross“', await art(W._packenAlt(riesig, null)) === 'zuGross');
  // QR-Grenze
  ck('QR: kleiner Kode passt (Version ≤ 25)', W.qrMatrix(c1) && W.qrMatrix(c1).version <= W.QR_MAX);
  const zufallText = require('crypto').randomBytes(1500).toString('base64url');
  ck('QR: zu großer Kode → null (Hinweis „bitte als Datei“)', W.qrMatrix('SOLO:' + zufallText) === null);
  // Bösartige Daten
  const pack = async (o) => 'SOLO:' + W.b64url(new Uint8Array([1, 0, ...Buffer.from(JSON.stringify(o))]));
  const boese = [
    ['Unbekanntes Feld oben', { ...auswahl, x: 1 }],
    ['Unbekannter Typ', { ...auswahl, typ: 'skript' }],
    ['Falsche Version', { ...auswahl, s: 2 }],
    ['Unbekannter Datenschlüssel', { ...vorgang, daten: { 'lotse.state': vorgang.daten['lotse.state'], 'lotse.vorgaenge': '{}' } }],
    ['Haken der Beraterin nicht übertragbar', { ...vorgang, daten: { 'lotse.beratung-haken': '{}' } }],
    ['Kein JSON im Wert', { ...vorgang, daten: { 'lotse.haken': 'kein json' } }],
    ['__proto__ im Wert', { ...vorgang, daten: { 'lotse.haken': '{"__proto__":{"x":1}}' } }],
    ['Zu tief verschachtelt', { ...vorgang, daten: { 'lotse.haken': '[[[[[[[[[[[1]]]]]]]]]]]' } }],
    ['Steuerzeichen im Namen', { ...auswahl, name: 'A\u0000B' }],
    ['Name zu lang', { ...auswahl, name: 'x'.repeat(25) }],
    ['state mit fremdem Feld', { ...vorgang, daten: { 'lotse.state': JSON.stringify({ ...state, boese: 1 }) } }],
    ['Person mit fremdem Feld', { ...vorgang, daten: { 'lotse.state': JSON.stringify({ ...state, p: { name: 'x', html: '<b>' } }) } }],
    ['Blatt: unbekannte Zeilenart', { ...auswahl, blatt: { ...blatt, abschnitte: [{ ...blatt.abschnitte[0], zeilen: [{ art: 'script', k: 'x' }] }] } }],
    ['Blatt: unbekannter Teil', { ...auswahl, blatt: { ...blatt, abschnitte: [{ ...blatt.abschnitte[0], teil: 'iframe' }] } }],
    ['Blatt: Teil doppelt', { ...auswahl, blatt: { ...blatt, abschnitte: [blatt.abschnitte[0], blatt.abschnitte[0]] } }],
    ['Blatt: unbekannte Sprache', { ...auswahl, blatt: { ...blatt, l: 'xx' } }],
    ['Blatt: Zeile mit fremdem Feld (onclick)', { ...auswahl, blatt: { ...blatt, titel: { art: 'h', k: 'x', onclick: 'alert(1)' } } }],
    ['Fristen: mehr als 50', { ...auswahl, fristen: { v: 1, e: Array.from({ length: 51 }, () => ({ art: 'zahl' })) } }],
    ['Vorgang ohne Daten', { ...vorgang, daten: {} }],
    ['Vorgang mit Blatt gemischt', { ...vorgang, blatt }],
    ['Wert zu groß', { ...vorgang, daten: { 'lotse.haken': JSON.stringify({ a: 'x'.repeat(5001) }) } }]
  ];
  for (const [n, o] of boese) ck('Bösartig abgelehnt: ' + n, await art(W.auspacken(await pack(o))) === (n === 'Falsche Version' ? 'neuer' : 'schema')); // höhere Version: „Bitte SoLo aktualisieren“ ([wg-fv])
  ck('Bösartig: packen verweigert ebenfalls', await art(W._packenAlt({ ...auswahl, x: 1 }, null)) === 'schema');
  // HTML bleibt Text (nicht verboten, nur nie als HTML angezeigt): Rundreise unverändert
  const html = JSON.parse(JSON.stringify(auswahl)); html.blatt.titel.k = '<img src=x onerror=alert(1)>';
  ck('HTML-Zeichen bleiben reiner Text (Anzeige nur mit textContent)', (await W.auspacken(await W._packenAlt(html, null))).blatt.titel.k === '<img src=x onerror=alert(1)>');
  // Echte gespeicherte Formen (Pflege-Einschätzung, einfache Version, Pfändungsschutz) werden von der strengen Prüfung angenommen
  const echt = { s: 1, typ: 'vorgang', name: 'A', daten: {
    'lotse.pflegecheck': JSON.stringify({ antworten: { v: 2, alterJahre: '70', alterMonate: '', vor: { 1: true, 2: false, 4: true, 5: true }, stufen: { '1.1': 2, '4.1': 3, '5.16': 1 }, m5: { '5.1': { tag: 2 }, '5.12': { taeglich: true } }, m5Hilfe: { '5.1': true }, m5Wahl: { '5.1': 2 }, inkontinenz: { harn: true, stuhl: false }, ink: 1, sonde: null, k4K: false, pos: 14 }, schaetzung: { pg: 2, punkte: 31.25, datum: '2026-11-21' } }),
    'lotse.einfach': JSON.stringify({ es: { schritt: 4, geb: '1960', wohnen: 'miete', miete: '500', gdb: '50', mz: { G: true }, schon: { wg: true }, plz: '90542' }, an: true }),
    'lotse.pfaendung': JSON.stringify({ art: 'konto', schritt: 3, netto: 1500.5, pers: 2, kg: 1, kiz: '' }),
    'lotse.state': JSON.stringify({ s: { adults: 2, kids: 1, miete: '650', uvgWechsel: false, bezug: { wg: true } }, p: { name: 'Max' }, e: true, big: false, sf: { pos: 'uebersicht', ja: ['kinder'] } }) } };
  ck('Echte gespeicherte Formen werden angenommen (Rundreise mit Code)', JSON.stringify((await W.auspacken(await W._packenAlt(echt, pin), pin)).daten) === JSON.stringify(echt.daten));
  ck('PBKDF2 mit 600 000 Runden', W.ITER === 600000);

  // ----- Weitergabe-Code (Dezember 2026): Verschlüsselung Pflicht, zufälliger Code mit 60 Bit -----
  const codes = Array.from({ length: 2000 }, () => W.codeVorschlag());
  ck('[weitergabe-code] Code: Form XXXX-XXXX-XXXX aus 32 gut unterscheidbaren Zeichen (ohne 0, O, 1, I)', codes.every((c) => /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{4}$/.test(c)), codes.slice(0, 3));
  ck('Code: mindestens 60 Bit (12 Zeichen × 5 Bit)', W.CODE_ZEICHEN.length === 32 && new Set(W.CODE_ZEICHEN).size === 32 && W.CODE_LAENGE * Math.log2(W.CODE_ZEICHEN.length) >= 60);
  // Ausreißer durch reinen Zufall (etwa 1 von 12 000 Läufen, CI 26.12.2026: 70,2): dann einmal mit zehnmal so vielen neuen Codes nachmessen; eine echte Schieflage fällt dort noch stärker auf
  const chiVon = (liste) => { const z = {}; liste.join('').replace(/-/g, '').split('').forEach((x) => { z[x] = (z[x] || 0) + 1; }); const erw = liste.length * 12 / 32; return Object.keys(z).length === 32 ? Object.values(z).reduce((a, v) => a + (v - erw) ** 2 / erw, 0) : Infinity; };
  let chi = chiVon(codes); if (chi >= 70) chi = chiVon(Array.from({ length: 20000 }, () => W.codeVorschlag()));
  { const schief = (n) => Array.from({ length: n }, (_, i) => { const c = W.codeVorschlag(); return i % 10 < 3 ? '2' + c.slice(1) : c; }); ck('Gegenprobe: schiefer Generator (ein Zeichen etwas häufiger) fällt in beiden Messungen auf', chiVon(schief(2000)) >= 70 && chiVon(schief(20000)) >= 70); }
  ck('Code: Zeichen gleichverteilt (Chi-Quadrat, 31 Freiheitsgrade, < 70)', chi < 70, chi.toFixed(1));
  ck('Code: keine Wiederholung in 2000 Vorschlägen', new Set(codes).size === codes.length);
  const code = codes[0];
  ck('Code-Eingabe: Kleinschreibung, Leerzeichen, ohne Striche, I/1 statt L', W.codeNorm(code.toLowerCase()) === code.replace(/-/g, '') && W.codeNorm(' ' + code.replace(/-/g, ' ') + ' ') === code.replace(/-/g, '') && W.codeNorm('LLLL-2222-3333'.replace(/L/g, 'i')) === 'LLLL22223333' && W.codeNorm('1111-2222-3333') === 'LLLL22223333');
  ck('Code-Eingabe: falsche Länge oder fremde Zeichen ungültig', W.codeNorm('ABCD-EFGH-JKL') === null && W.codeNorm('ABCD-EFGH-JKLMN') === null && W.codeNorm('ABCD-EFGH-JK0M') === null && W.codeNorm('ABCD-EFGH-JKOM') === null && W.codeNorm(null) === null);
  ck('Packen ohne Code (oder mit altem Ziffern-Code) abgelehnt: Verschlüsselung ist Pflicht', await art(W.packen(vorgang, null)) === 'code' && await art(W.packen(vorgang, '123456')) === 'code' && await art(W.packen(vorgang)) === 'code');
  const cc = await W.packen(vorgang, code);
  const kopfB = W.unb64url(cc.slice(5));
  ck('Neuer Kode: verschlüsselt mit Code-Merker (2 und 4), Art „code“', (kopfB[1] & 6) === 6 && W.geheimArt(cc) === 'code' && W.brauchtCode(cc));
  ck('Neuer Kode: kein Klartext', !Buffer.from(cc.slice(5), 'base64').toString('latin1').includes('Muster'));
  ck('Neuer Kode: ohne Code „code“, falscher Code „codeFalsch“, ungültige Eingabe „codeFalsch“', await art(W.auspacken(cc)) === 'code' && await art(W.auspacken(cc, W.codeVorschlag())) === 'codeFalsch' && await art(W.auspacken(cc, '123456')) === 'codeFalsch');
  const rc = await W.auspacken(cc, code.toLowerCase().replace(/-/g, ' '));
  ck('Krypto-Rundreise mit Code (auch klein geschrieben, mit Leerzeichen)', rc.typ === 'vorgang' && JSON.parse(rc.daten['lotse.state']).p.name === 'Max Muster');
  const cd = W.datei(cc);
  ck('Datei mit Code: wieder lesbar', (await W.auspacken(W.ausDatei(cd), code)).name === 'Haushalt B');
  const by2 = W.unb64url(cc.slice(5)); by2[1] = by2[1] & ~4;
  ck('Code-Merker entfernt (als alte Datei mit Ziffern-Code ausgegeben): wird erkannt', await art(W.auspacken('SOLO:' + W.b64url(by2), code.replace(/-/g, ''))) === 'codeFalsch');
  ck('Merker 4 ohne Verschlüsselung (2): ungültig', await art(W.auspacken('SOLO:' + W.b64url(new Uint8Array([1, 4, 123, 125])))) === 'format' && await art(W.auspacken('SOLO:' + W.b64url(new Uint8Array([1, 5, 123, 125])))) === 'format');
  ck('Probe-Kode (Größe vor dem QR-Code) ist nur die unverschlüsselte Probe', W.geheimArt(await W.packenProbe(auswahl)) === null);
  // Alte Dateien (erstellt mit SoLo bis 1.10, test/daten/weitergabe-alt-*.solo) öffnen weiter
  const fsx = require('fs'), px = require('path');
  const altOhne = fsx.readFileSync(px.join(__dirname, 'daten', 'weitergabe-alt-ohne-pin.solo'), 'utf8'), altPin = fsx.readFileSync(px.join(__dirname, 'daten', 'weitergabe-alt-pin-482915.solo'), 'utf8');
  ck('Alte Datei ohne Code: öffnet ohne Abfrage', W.geheimArt(W.ausDatei(altOhne)) === null && (await W.auspacken(W.ausDatei(altOhne))).name === 'Alte Datei');
  ck('Alte Datei mit Ziffern-Code: Art „ziffern“, richtiger Code öffnet', W.geheimArt(W.ausDatei(altPin)) === 'ziffern' && JSON.parse((await W.auspacken(W.ausDatei(altPin), '482915')).daten['lotse.state']).p.name === 'Max Muster');
  ck('Alte Datei mit Ziffern-Code: falscher Code „codeFalsch“', await art(W.auspacken(W.ausDatei(altPin), '000000')) === 'codeFalsch');
  // Alter 4-stelliger Code (SoLo bis 1.10 erlaubte 4 bis 12 Ziffern): bleibt lesbar; neue Dateien gehen nur mit dem 12-stelligen Weitergabe-Code (Prüfung 2.12.2026)
  const alt4 = W.datei(await W._packenAlt(vorgang, '4821'));
  ck('Alte Datei mit 4-stelligem Code: Art „ziffern“, richtiger Code öffnet, falscher nicht', W.geheimArt(W.ausDatei(alt4)) === 'ziffern' && (await W.auspacken(W.ausDatei(alt4), '4821')).name === vorgang.name && await art(W.auspacken(W.ausDatei(alt4), '4822')) === 'codeFalsch');
  ck('Neue Datei: 4- oder 6-stellige Ziffern-Codes abgelehnt, Code hat 12 Zeichen (60 Bit)', await art(W.packen(vorgang, '4821')) === 'code' && await art(W.packen(vorgang, '482915')) === 'code' && W.codeVorschlag().replace(/-/g, '').length === 12);
  console.log(fails ? fails + ' Fehler' : '[weitergabe] alle Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})();
