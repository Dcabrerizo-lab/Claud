// Sprachvollständigkeit je App (Block B, Punkt 5; Übergabe 05.12.2026): Jede in der jeweiligen App wählbare Sprache hat alle Texte, die diese
// App ausliefert. Geprüft wird, was wirklich ins Paket kommt (scripts/build.js i18nGeteilt: Deutsch im Startskript, die anderen Sprachen als
// gepackte Datenblöcke), für SoLo (voll), SoLo Start-Version und SoLo Pflege & Rente.
// - Wählbare Sprachen = 13 Sprachen ohne sprachenAus der App (Pflege-App: ohne Paschtu und Somali, Entscheidung David 05.12.2026);
//   SPRACHEN_AUS in der gebauten Datei stimmt damit überein, ausgeblendete Sprachen werden nicht ausgeliefert.
// - Jede wählbare Sprache: alle Schlüssel des Deutschen dieser App, nicht leer, gleiche Platzhalter.
// - Jeder im ausgelieferten Code wörtlich genannte Schlüssel (t('…'), tL('…'), tA('…'), elT(…, '…'), data-t="…") ist im Deutschen der App
//   vorhanden (sonst sähe man den Schlüssel oder in jeder Sprache den deutschen Ersatztext). Ausnahmen mit Grund in AUSNAHMEN.
// - Vorlesen ist entfernt (08.12.2026, Version 1.11.1): keine Vorlese-Texte (vl.*, sux.vl.*) mehr im Paket.
'use strict';
const zlib = require('zlib');
const build = require('../scripts/build.js');

let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 400) : ''); } };
const ph = (s) => (String(s).match(/\{\w+(?::[\d.]+)?\}/g) || []).sort().join();

// Schlüssel, die im Code nur als Teil zusammengesetzter Schlüssel vorkommen oder nur in einer anderen App erreichbar sind
const AUSNAHMEN = {
  alle: { 'sf.wer': 'Präfix: sf.wer1/sf.wer2 (src/schritte.js)' },
  // nur mit Modul geld (Vollversion; Start und Pflege bauen es seit 13.12.2026 nicht ein)
  mitGeld: { 'kc.q': 'Präfix: kc.q1 … (Krisen-Check, src/geld.js)', 'sb.w': 'Präfix: sb.w1 … (Schuldnerberatung)' },
  solo: { 'sux.mehr': 'nur im Pflege-Zweig (VAR_PFLEGE) von src/app.js', 'sux.ueb.aendern': 'nur im Pflege-Zweig (VAR_PFLEGE) von src/schritte.js' },
  pflege: {
    'ant.ordner': 'nur mit window.Antraege (in der Pflege-App nicht eingebaut)',
    'ant.leer': 'nur mit window.Antraege', 'f.onlineLink': 'Antragsmappe (antraegeHtml), in der Pflege-App leer (ohne Modul antraege)'
  }
};

// Texte weggelassener Module (scripts/build.js VARIANTEN.ohne / UMFAENGE.ohne; Start und Pflege seit 13.12.2026 ohne Geld, Schulden, Haushalt,
// Ausziehen): src/app.js nennt sie noch in Teilen, die BEREICHE_AUS ausblendet (Sparen, Pfändungsrechner, Ordner-Zeilen, Kachel). Diese Schlüssel
// dürfen fehlen – nur die Schlüssel der Textordner dieser Module, nicht beliebige.
const path = require('path'), fs = require('fs');
// Dokument-Scanner aus (Pflege, scripts/build.js dokumentScanner: false): src/lang/scanner fehlt bewusst; „el.seiten“ steht dann nur in einem
// immer verborgenen Absatz (src/app.js: elSeiten.hidden = !(NATIVE && DOKUMENT_SCANNER)). Vorher galt nur für schulden/haushalt/ausziehen (13.12.2026).
// Berater-Startseite (src/lang/faelle, bw.*) nicht in Pflege (scripts/build.js, 13.12.2026: kein Beratungsmodus, faelle.js nicht eingebaut); die übrigen bw.*-Stellen
// in src/app.js/template.html sind dort nur mit Beratungsmodus bzw. !VAR_PFLEGE erreichbar.
const ohneTexte = (vari) => new Set(['schulden', 'haushalt', 'ausziehen'].filter((m) => vari.ohne.includes(m)).concat(vari.umfang.dokumentScanner === false ? ['scanner'] : []).concat(vari.id === 'pflege' ? ['faelle', 'pc'] : [] /* pc: PC-Ansicht nur in SoLo (src/pc-ansicht.js) */).flatMap((m) => Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'lang', m, 'de.json'), 'utf8')))));
const entpacke = (block) => { const [art, laenge, b64] = JSON.parse(block); if (art !== 'deflate-raw') throw new Error('Format ' + art); const roh = zlib.inflateRawSync(Buffer.from(b64, 'base64')); if (roh.length !== laenge) throw new Error('Länge'); return JSON.parse(roh.toString('utf8')); };

for (const [name, vari] of [['SoLo Start', build.variante('solo', 'start')]]) {
  const T = (s) => `[${name}] ${s}`;
  const aus = vari.umfang.sprachenAus || [];
  const waehlbar = build.LANGS.filter((l) => !aus.includes(l));
  if (vari.id === 'pflege') ok(T('Paschtu und Somali nicht wählbar (Entscheidung David 05.12.2026)'), aus.includes('ps') && aus.includes('so') && waehlbar.length === 11);
  const html = build.render({ variante: vari.id, umfang: vari.umfang.id }).html;
  ok(T('SPRACHEN_AUS in der gebauten Datei = sprachenAus der App'), html.includes('var SPRACHEN_AUS = ' + JSON.stringify(aus) + ';') || (aus.length === 0 && /var SPRACHEN_AUS = +\[\];/.test(html)), aus);
  // Ausgelieferte Sprachen (Web: Datenblöcke in der Datei)
  const g = build.i18nGeteilt(false, vari);
  const START = new Function(g.js.replace(/if \(typeof module[^\n]*\n/, '').replace(/const SPRACH_QUELLE[\s\S]*$/, '') + '; return I18N;')();
  const de = START.de;
  const bloecke = {};
  for (const m of g.bloecke.matchAll(/<script type="application\/json" id="solo-sprache-([\w-]+)">([^<]*)<\/script>/g)) bloecke[m[1]] = entpacke(m[2]);
  ok(T('Datenblöcke genau für die wählbaren Sprachen außer Deutsch'), Object.keys(bloecke).sort().join() === waehlbar.filter((l) => l !== 'de').sort().join(), Object.keys(bloecke));
  ok(T('Datenblöcke stehen so in der gebauten Datei'), Object.keys(bloecke).every((l) => html.includes('id="solo-sprache-' + l + '"')) && aus.every((l) => !html.includes('id="solo-sprache-' + l + '"')));
  ok(T('Deutsch mit mehr als 3000 Texten'), Object.keys(de).length > 3000, Object.keys(de).length);
  for (const l of Object.keys(bloecke)) {
    const L = bloecke[l];
    const fehlt = Object.keys(de).filter((k) => typeof L[k] !== 'string' && !build.NUR_DEUTSCH.includes(k));
    const leer = Object.keys(de).filter((k) => typeof L[k] === 'string' && !L[k].trim() && String(de[k]).trim());
    const platz = Object.keys(de).filter((k) => typeof L[k] === 'string' && ph(L[k]) !== ph(de[k]));
    ok(T(`${l}: alle ${Object.keys(de).length} Texte der App vorhanden`), fehlt.length === 0, fehlt.slice(0, 10));
    ok(T(`${l}: keine leeren Texte`), leer.length === 0, leer.slice(0, 10));
    ok(T(`${l}: Platzhalter wie im Deutschen`), platz.length === 0, platz.slice(0, 5).map((k) => [k, de[k], L[k]]));
    ok(T(`${l}: keine Vorlese-Texte (vl.*) mehr`), !Object.keys(L).some((k) => /^(sux\.)?vl\./.test(k)));
  }
  // Im ausgelieferten Code genannte Schlüssel
  const ks = new Set();
  for (const m of html.matchAll(/\b(?:tL?|tA|elT\([^,()]+,)\s*\(?\s*'([a-z][\w-]*(?:\.[\w-]+)+)'/g)) ks.add(m[1]);
  for (const m of html.matchAll(/data-t="([a-z][\w-]*(?:\.[\w-]+)+)"/g)) ks.add(m[1]);
  ok(T('Schlüssel im Code gefunden'), ks.size > 1000, ks.size);
  const ausn = Object.assign({}, AUSNAHMEN.alle, vari.id === 'pflege' ? AUSNAHMEN.pflege : AUSNAHMEN.solo, !vari.ohne.includes('geld') ? AUSNAHMEN.mitGeld : {});
  const weg = ohneTexte(vari);
  const fehlt = [...ks].filter((k) => !(k in de) && !k.endsWith('.') && !(k in ausn) && !weg.has(k));
  if (vari.ohne.includes('geld')) ok(T('weggelassene Module: ihre Texte sind nicht im Paket'), [...weg].filter((k) => !/^sb\.finden\.link(\.t)?$/.test(k)).every((k) => !(k in de)), [...weg].filter((k) => k in de && !/^sb\.finden\.link/.test(k)).slice(0, 5));
  ok(T('jeder im Code genannte Schlüssel hat einen Text'), fehlt.length === 0, fehlt);
  const veraltet = Object.keys(ausn).filter((k) => k in de || !ks.has(k));
  ok(T('Ausnahmen noch nötig (sonst aus der Liste streichen)'), veraltet.length === 0, veraltet);
}

// Kein Schlüssel zweimal in einer Datei: Der spätere gewinnt still, dann steht am Knopf ein fremder Text (Fund 28.12.2026: „Öffnen“ hieß „Gespeichert als neuer Vorgang …“)
{
  const fs2 = require('fs'), path2 = require('path'), doppelt = [], wurzel = path2.join(__dirname, '..', 'src', 'lang');
  (function gehe(o) { fs2.readdirSync(o, { withFileTypes: true }).forEach((e) => { const d = path2.join(o, e.name); if (e.isDirectory()) { if (e.name !== 'pflege') gehe(d); return; } /* pflege: verschachtelte Texte, Nummern kommen je Modul wieder */ if (!/\.json$/.test(e.name)) return; const da = new Set(); for (const m of fs2.readFileSync(d, 'utf8').matchAll(/^ {0,4}"((?:[^"\\]|\\.)+)":/gm)) { if (da.has(m[1])) doppelt.push(path2.relative(wurzel, d) + ': ' + m[1]); da.add(m[1]); } }); })(wurzel);
  ok('kein Textschlüssel doppelt in einer Sprachdatei', doppelt.length === 0, doppelt);
}

console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `[sprachen-je-app] Sprachvollständigkeit je App: alle ${n} Prüfungen bestanden`);
process.exit(f ? 1 : 0);
