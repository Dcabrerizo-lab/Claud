// Offline-Test für den Gesetzes-Wächter (tools/gesetze-waechter.js): Zitat-Erkennung, Normalisierung,
// ZIP/XML-Auswertung, Vergleich und Unterschied. Kein Netz.
'use strict';
const assert = require('assert');
const zlib = require('zlib');
const w = require('../tools/gesetze-waechter.js');

const s = t => w.sammeln(t).map(x => `${x.gesetz} ${x.norm}`);
assert.deepStrictEqual(s('Bedarfe nach § 22 Abs. 3 SGB II'), ['SGB II § 22']);
assert.deepStrictEqual(s('§ 6a BKGG'), ['BKGG § 6a']);
assert.deepStrictEqual(s('Art. 12 AGVwGO'), ['AGVwGO Art. 12']);
assert.deepStrictEqual(s('§ 12 AGVwGO'), [], 'AGVwGO mit § ist nicht bayerisch');
assert.deepStrictEqual(s('nach §§ 19, 20 SGB II'), ['SGB II § 19', 'SGB II § 20']);
assert.deepStrictEqual(s('§ 22 Abs. 1, 2 SGB II'), ['SGB II § 22'], 'Absatz-Aufzählung ist kein weiterer Paragraf');
assert.deepStrictEqual(s('§ 4 Abs. 4 Satz 1 und 2 RBeitrStV'), ['RBeitrStV § 4']);
assert.deepStrictEqual(s('§ 5 Abs. 1 Nr. 4 Buchst. a SGB XII'), ['SGB XII § 5']);
assert.deepStrictEqual(s('§ 2 Abs. 1 GHBG NRW'), [], 'anderes Land wird nicht geprüft');
assert.deepStrictEqual(s('§ 2 LPflGG Berlin'), []);
assert.deepStrictEqual(s('§ 850c&nbsp;ZPO und § 30\\u00a0SGB I'), ['ZPO § 850c', 'SGB I § 30']);
assert.deepStrictEqual(s('§ 22 SGB III'), ['SGB III § 22'], 'SGB III nicht als SGB I/II lesen');
assert.deepStrictEqual(s('Anlage 1 zum WoGG'), ['WoGG Anlage 1']);
assert.deepStrictEqual(s('Art. 293 EGStGB'), ['EGStGB Art. 293']);
assert.deepStrictEqual(s('§ 6 Bürgergeld-V'), ['GrusiGV § 6']);
assert.deepStrictEqual(s('Art. 15 DSGVO'), [], 'EU-Recht wird nicht geprüft');
const u = w.sammeln('https://www.gesetze-im-internet.de/sgb_2/__22.html und https://www.gesetze-bayern.de/Content/Document/BayBlindG-4');
assert.deepStrictEqual(u.map(x => x.url), ['https://www.gesetze-im-internet.de/sgb_2/__22.html', 'https://www.gesetze-bayern.de/Content/Document/BayBlindG-4']);
assert.strictEqual(w.sammeln('§ 22 SGB II')[0].url, 'https://www.gesetze-im-internet.de/sgb_2/__22.html');
assert.strictEqual(w.sammeln('Art. 293 EGStGB')[0].url, 'https://www.gesetze-im-internet.de/stgbeg/art_293.html');
assert.strictEqual(w.sammeln('Art. 2 BayBlindG')[0].url, 'https://www.gesetze-bayern.de/Content/Document/BayBlindG-2');
assert.strictEqual(w.sammeln('https://www.gesetze-bayern.de/Content/Document/Y-300-Z-BECKRS-B-2026-N-1').length, 0, 'Gerichtsentscheidung ist keine Norm');

// Normalisierung: Tags, Entitäten, Leerraum
assert.strictEqual(w.normalisieren('<P>(1)&#160;Text  <SUP>1</SUP>a&amp;b</P><P> zwei </P>'), '(1) Text 1 a&b\nzwei');
assert.strictEqual(w.normSchluessel('§&#160;22'), '§ 22');
assert.strictEqual(w.normSchluessel('Art 293'), 'Art. 293');
assert.strictEqual(w.normSchluessel('Anlage 1 (zu § 12)'), 'Anlage 1');

// XML (gii-norm.dtd) und ZIP
const xml = '<?xml version="1.0"?><dokumente><norm><metadaten><jurabk>SGB 2</jurabk><standangabe><standtyp>Stand</standtyp><standkommentar>zuletzt geändert durch Art. 1 G v. 1.1.2026</standkommentar></standangabe></metadaten><textdaten/></norm>'
  + '<norm><metadaten><jurabk>SGB 2</jurabk><enbez>§ 22</enbez><titel format="parat">Bedarfe für Unterkunft</titel></metadaten><textdaten><text format="XML"><Content><P>(1) Bedarfe werden anerkannt.</P></Content></text><fussnoten/></textdaten></norm></dokumente>';
function zipBauen(name, inhalt) { // minimale ZIP-Datei (deflate) für den Test
  const daten = zlib.deflateRawSync(Buffer.from(inhalt)); const n = Buffer.from(name);
  const lokal = Buffer.alloc(30); lokal.writeUInt32LE(0x04034b50, 0); lokal.writeUInt16LE(8, 8); lokal.writeUInt32LE(daten.length, 18); lokal.writeUInt16LE(n.length, 26);
  const zentral = Buffer.alloc(46); zentral.writeUInt32LE(0x02014b50, 0); zentral.writeUInt16LE(8, 10); zentral.writeUInt32LE(daten.length, 20); zentral.writeUInt16LE(n.length, 28); zentral.writeUInt32LE(0, 42);
  const cdStart = 30 + n.length + daten.length;
  const ende = Buffer.alloc(22); ende.writeUInt32LE(0x06054b50, 0); ende.writeUInt16LE(1, 8); ende.writeUInt16LE(1, 10); ende.writeUInt32LE(46 + n.length, 12); ende.writeUInt32LE(cdStart, 16);
  return Buffer.concat([lokal, n, daten, zentral, n, ende]);
}
const d = w.zipLesen(zipBauen('BJNR295500003.xml', xml));
const x = w.xmlAuswerten(d['BJNR295500003.xml'].toString('utf8'));
assert.deepStrictEqual(x.stand, ['Stand: zuletzt geändert durch Art. 1 G v. 1.1.2026']);
assert.strictEqual(x.normen['§ 22'], 'Bedarfe für Unterkunft\n(1) Bedarfe werden anerkannt.');

// Rechtsinformationsportal (LegalDocML im ZIP): Paragrafen und Anlagen
const akn = '<akn:akomaNtoso><akn:body><akn:article eId="art-z22"><akn:num eId="a">§ 22</akn:num><akn:heading eId="b">Bedarfe für Unterkunft</akn:heading>'
  + '<akn:paragraph><akn:num>(1)</akn:num><akn:content><akn:p eId="c">Bedarfe werden anerkannt.<akn:marker refersTo="satzende"/> Satz 2.</akn:p></akn:content></akn:paragraph></akn:article>'
  + '<akn:article eId="art-z6a"><akn:num>§ 6a</akn:num><akn:heading>Kinderzuschlag</akn:heading></akn:article></akn:body></akn:akomaNtoso>';
const anl = '<akn:akomaNtoso><akn:doc><akn:preface><akn:docTitle><akn:inline refersTo="anlageregelungstext-num">Anlage 1</akn:inline><akn:inline refersTo="anlageregelungstext-bezug">(zu § 12 Absatz 1)</akn:inline></akn:docTitle></akn:preface>'
  + '<akn:mainBody><akn:p>Höchstbetrag 361</akn:p></akn:mainBody></akn:doc></akn:akomaNtoso>';
const ris = w.risAuswerten({ 'eli/x/regelungstext-1.xml': Buffer.from(akn), 'eli/x/anlage-regelungstext-1.xml': Buffer.from(anl), 'eli/x/regelungstext-1.html': Buffer.from('<html/>') });
assert.strictEqual(ris['§ 22'], '§ 22\nBedarfe für Unterkunft\n(1)\nBedarfe werden anerkannt. Satz 2.');
assert.strictEqual(ris['§ 6a'], '§ 6a\nKinderzuschlag');
assert.strictEqual(ris['Anlage 1'], 'Anlage 1 (zu § 12 Absatz 1)\nHöchstbetrag 361');
assert.strictEqual(w.risAuswerten({ 'x.html': Buffer.from('') }), null);
assert.strictEqual(w.RIS.sgb_2, 'SGB 2');

// Seiten (Ersatzweg gesetze-im-internet.de, gesetze-bayern.de)
assert.strictEqual(w.giiSeiteAuswerten('<div class="jnheader"><h1><span class="jnenbez">§ 22</span> <span class="jnentitel">Titel</span></h1></div><div class="jnhtml"><div class="jurAbsatz">(1) Text.</div></div><div id="footer">x</div>'), 'Titel\n(1) Text.');
const by = w.bySeiteAuswerten('<div id="doc-metadata"><div>Text gilt ab: 01.05.2022</div><div>Fassung: 20.06.1992</div></div><div id="doc-toolbar"></div><div class="cont"><div class="absatz paranr">Art. 12</div><div class="absatz paratext">(1) Satz.</div></div></main><footer>Kontakt</footer>');
assert.strictEqual(by.vermerk, 'Text gilt ab: 01.05.2022; Fassung: 20.06.1992');
assert.strictEqual(by.text, 'Art. 12\n(1) Satz.');
assert.strictEqual(by.paranr, 'Art. 12');

// Vergleich: geändert, weggefallen, neu, Netzfehler (kein Befund)
const stand = { erzeugt: '2026-12-01', normen: { A: { hash: '1', text: 'a' }, B: { hash: '2', text: 'b' }, C: { hash: '3' } } };
const abruf = { ergebnis: { A: { gefunden: true, hash: '9', text: 'a2' }, B: { gefunden: false, fehler: 'HTTP 404' }, C: { fehler: 'HTTP 503' }, D: { gefunden: true, hash: '4' } } };
const v = w.vergleichen({}, stand, abruf);
assert.deepStrictEqual(v.befunde.map(b => `${b.k}:${b.art}`), ['A:geaendert', 'B:weg']);
assert.deepStrictEqual(v.neu, ['D']);
assert.deepStrictEqual(v.fehler.map(f => f.k), ['C']);
// Quelle gewechselt (z. B. gesetze-im-internet.de -> Portal): nicht vergleichbar, wie neu; nicht geprüft: weder Befund noch Fehler
const v2 = w.vergleichen({}, { normen: { A: { hash: '1' }, B: { hash: '2', quelle: 'ris' }, C: { hash: '3' } } },
  { ergebnis: { A: { gefunden: true, quelle: 'ris', hash: '9' }, B: { gefunden: true, quelle: 'ris', hash: '8' }, C: { ausgelassen: true, fehler: 'x' } } });
assert.deepStrictEqual([v2.befunde.map(b => b.k), v2.neu, v2.fehler, v2.ausgelassen], [['B'], ['A'], [], ['C']]);
// Quelle gewechselt mit gespeichertem Text (Fund 21.12.2026: SGB XII fehlte im Portal, 38 Normen galten still als „neu zitiert“): gleicher Wortlaut = kein Befund, anderer = Befund
const wx = (neuA, neuB) => w.vergleichen({}, { normen: { A: { hash: '1', quelle: 'ris', text: '§ 82\nBegriff\n(1)\nText 30 Euro' }, B: { hash: '2', text: '(zu § 12 Absatz 1)\nWert 361' } } },
  { ergebnis: { A: { gefunden: true, quelle: 'gii', hash: '9', text: neuA }, B: { gefunden: true, quelle: 'ris', hash: '8', text: neuB } } });
const gleich = wx('Begriff\n(1) Text 30 Euro', 'Anlage 1 (zu § 12 Absatz 1)\nWert 361');
assert.deepStrictEqual([gleich.befunde, gleich.neu, gleich.fehler], [[], [], []]);
const anders = wx('Begriff\n(1) Text 40 Euro', 'Anlage 1 (zu § 12 Absatz 1)\nWert 362');
assert.deepStrictEqual([anders.befunde.map(b => `${b.k}:${b.art}`), anders.neu], [['A:geaendert', 'B:geaendert'], []]);
// Quelle gewechselt und die Ersatzquelle kennt die Norm nicht (aufgehoben): Befund „weg“, nicht nur „nicht abrufbar“
const auf = w.vergleichen({}, { normen: { A: { hash: '1', quelle: 'ris', text: 'x' } } }, { ergebnis: { A: { gefunden: false, quelle: 'gii', fehler: 'HTTP 404' } } });
assert.deepStrictEqual([auf.befunde.map(b => `${b.k}:${b.art}`), auf.fehler], [['A:weg'], []]);
assert.deepStrictEqual([w.wortlaut('§ 31a\nRechtsfolgen'), w.wortlaut('Bedarfe für Unterkunft'), w.wortlaut('§ 5 gilt entsprechend')], ['Rechtsfolgen', 'BedarfefürUnterkunft', '§5giltentsprechend']);
assert.deepStrictEqual(w.unterschied('a\nb\nc', 'a\nB\nc'), ['  a', '- b', '+ B', '  c']);

console.log('Gesetzes-Wächter: alle Offline-Tests bestanden');
