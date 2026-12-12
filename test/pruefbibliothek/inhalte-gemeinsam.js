// Gemeinsame Hilfen der Prüfbibliothek „Inhalte“ (test/pruefbibliothek/inhalte-*.js, Auftrag David 12.12.2026):
//  - APPS: die drei Fassungen (SoLo voll, SoLo Start-Version, SoLo Pflege & Rente) mit Anrede und Build-Angaben
//  - texte(app): die Texte, die diese Fassung wirklich ausliefert (scripts/build.js i18nSource: Grundfassung + Unterordner +
//    Sprachordner der Fassung, z. B. start/ oder sie/), je wählbare Sprache, dazu Einfache Sprache (I18N_EINFACH)
//  - bekannte Funde (test/pruefbibliothek/inhalte-bekannte-funde.json): ein Fund, der dort steht, ist GELB (gemeldet, Test bleibt grün);
//    ein neuer Fund ist ROT; ein bekannter Fund, der nicht mehr auftritt, ist ROT („behoben – Eintrag löschen“), damit die Liste nie veraltet.
'use strict';
const fs = require('fs');
const path = require('path');
const WURZEL = path.join(__dirname, '..', '..');
const build = require(path.join(WURZEL, 'scripts', 'build.js'));

const APPS = [
  { id: 'voll', name: 'SoLo', variante: 'solo', umfang: 'voll', anrede: 'du' },
  { id: 'start', name: 'SoLo Start-Version', variante: 'solo', umfang: 'start', anrede: 'du' },
  { id: 'pflege', name: 'SoLo Pflege & Rente', variante: 'pflege', umfang: 'voll', anrede: 'sie' }
];
const vari = (app) => build.variante(app.variante, app.umfang);

const cache = {};
function texte(app) {
  if (cache[app.id]) return cache[app.id];
  const v = vari(app);
  const src = build.i18nSource(v);
  const m = {};
  new Function('module', src.replace(/if \(typeof module[^\n]*\n/, '') + '; module.I18N = I18N; module.EINFACH = I18N_EINFACH;')(m);
  const aus = v.umfang.sprachenAus || [];
  const sprachen = build.LANGS.filter((l) => !aus.includes(l));
  cache[app.id] = { de: m.I18N.de, einfach: m.EINFACH, sprachen, L: Object.fromEntries(sprachen.map((l) => [l, m.I18N[l]])), vari: v };
  return cache[app.id];
}
const lies = (rel) => fs.readFileSync(path.join(WURZEL, rel), 'utf8');
const gibt = (rel) => fs.existsSync(path.join(WURZEL, rel));

// Ergebnis-Sammler mit Ampel. pruefe(id, name, fundListe): fundListe = [] ist grün. Mit id eines bekannten Fundes: gelb.
function sammler(marke) {
  const BEKANNT = JSON.parse(lies('test/pruefbibliothek/inhalte-bekannte-funde.json')).funde.filter((f) => f.test === marke);
  const benutzt = new Set();
  let n = 0, rot = 0, gelb = 0;
  const zeige = (x) => (Array.isArray(x) ? x.slice(0, Number(process.env.PB_ALLE) ? 999 : 8).map((y) => '\n    - ' + (typeof y === 'string' ? y : JSON.stringify(y)).slice(0, 300)).join('') + (x.length > 8 && !Number(process.env.PB_ALLE) ? `\n    … und ${x.length - 8} weitere` : '') : ' ' + JSON.stringify(x).slice(0, 400));
  // Bekannter Fund: Eintrag mit id (genau diese Prüfung) oder ids (mehrere Prüfungen, z. B. je Fassung). Mit „liste“ (Schlüssel der Funde, Text
  // vor dem ersten Doppelpunkt) ist er eng: ein neuer Fund außerhalb der Liste ist ROT, ein Listeneintrag ohne Fund ebenfalls (Liste kürzen).
  const schl = (x) => String(typeof x === 'string' ? x : JSON.stringify(x)).split(':')[0].trim();
  function pruefe(id, name, funde) {
    n++;
    const liste = Array.isArray(funde) ? funde : (funde ? [] : ['nicht erfüllt']);
    const bek = BEKANNT.find((b) => b.id === id || (b.ids || []).includes(id));
    if (bek) benutzt.add(bek.id);
    if (!liste.length) {
      if (bek) { rot++; console.log(`ROT  [${marke}] ${name}: bekannter Fund „${bek.id}“ tritt hier nicht mehr auf – behoben? Eintrag in inhalte-bekannte-funde.json anpassen oder löschen`); }
      return true;
    }
    if (bek && bek.liste) {
      const neu = liste.filter((x) => !bek.liste.includes(schl(x))), weg = bek.liste.filter((k) => !liste.some((x) => schl(x) === k) && (bek.ids || [bek.id]).length === 1);
      if (neu.length || weg.length) {
        rot++; console.log(`ROT  [${marke}] ${name}: bekannter Fund „${bek.id}“ hat sich geändert` + (neu.length ? zeige(neu.map((x) => 'NEU ' + (typeof x === 'string' ? x : JSON.stringify(x)))) : '') + (weg.length ? zeige(weg.map((k) => 'BEHOBEN (aus der Liste streichen) ' + k)) : ''));
        return false;
      }
    }
    if (bek) { gelb++; console.log(`GELB [${marke}] ${name} (bekannt: ${bek.fundstelle})${zeige(liste)}`); return false; }
    rot++; console.log(`ROT  [${marke}] ${name}${zeige(liste)}`); return false;
  }
  function ende(text) {
    BEKANNT.filter((b) => !benutzt.has(b.id)).forEach((b) => { rot++; console.log(`ROT  [${marke}] bekannter Fund „${b.id}“ wird von keiner Prüfung mehr benutzt – Eintrag löschen`); });
    console.log(rot ? `\n[${marke}] ${rot} ROT, ${gelb} GELB von ${n} Prüfungen` : `[${marke}] ${text}: ${n} Prüfungen, ${gelb} GELB (bekannte Funde), 0 ROT`);
    process.exit(rot ? 1 : 0);
  }
  return { pruefe, ende };
}
module.exports = { WURZEL, APPS, build, vari, texte, lies, gibt, sammler };
