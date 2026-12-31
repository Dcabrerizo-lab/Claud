// Prüfbibliothek Inhalte – Sprachen (Auftrag David 12.12.2026). Prüft, was Prüf-Agenten bisher bei jeder Verkaufsreife von Hand angesehen haben,
// für alle drei Fassungen mit den Texten, die die Fassung wirklich ausliefert (Grundfassung + Unterordner + start/ bzw. sie/, test/pruefbibliothek/inhalte-gemeinsam.js).
// Ergänzt (nicht doppelt): test/test-sprachen-zahlen.js (Quelldateien je Ordner), test/test-sprachen-je-app.js (Vollständigkeit, Platzhalter je App),
// test/test-einfach-vollstaendig.js (Einfache Sprache je Quelldatei), test/test-sie-ebene.js (Pflege: keine Du-Form), test/test-umfang-start-dom.js (Hinweis „ungeprüft“).
//  1. [pb-sprachen-zahlen] je Fassung und Sprache dieselben Zahlen, Beträge, Paragrafen, Datumsangaben wie das Deutsch DIESER Fassung (fängt z. B. einen
//     Text, den start/ oder sie/ auf Deutsch ändert, dessen Übersetzung aber in der Grundfassung mit alter Zahl stehen bleibt); Einfache Sprache und
//     Sie-Ebene: keine neuen Zahlen (außer 0–12) und keine neuen Platzhalter
//  2. [pb-glossar] verbotene Fehlübersetzungen (erweiterbare Liste test/pruefbibliothek/inhalte-glossar.json)
//  3. [pb-anrede] Anrede je Fassung und Sprache: SoLo (voll, Start) duzt – keine Sie-Reste auf Deutsch, in Einfacher Sprache, Rumänisch, Polnisch,
//     Russisch, Ukrainisch, Französisch; Persisch, Dari, Paschtu höflich (keine Du-Formen); Pflege siezt (dort test/test-sie-ebene.js)
//  4. [pb-rtl] Schreibrichtung: Arabisch, Persisch, Dari, Paschtu rtl, alle anderen ltr, in jeder Fassung (auch wenn eine Fassung meta.* überschreibt)
// Aufruf: node test/pruefbibliothek/inhalte-sprachen.js
'use strict';
const path = require('path');
const G = require('./inhalte-gemeinsam.js');
const { zahlen, platzhalter } = require(path.join(G.WURZEL, 'test', 'hilf-zahlen.js'));
const S = require(path.join(G.WURZEL, 'tools', 'sie-schluessel.js'));
const AUSNAHMEN_ZAHLEN = require(path.join(G.WURZEL, 'test', 'sprachen-zahlen-ausnahmen.json'));
const GLOSSAR = JSON.parse(G.lies('test/pruefbibliothek/inhalte-glossar.json')).eintraege;
const { pruefe, ende } = G.sammler('pb-sprachen');
// Deutsch der Module, die ihr Deutsch im Code tragen (Ausfüllhilfe afh.*, Kontoauszug kto.*): Die Übersetzungen stehen in src/lang/<modul>/,
// das Deutsch aber nicht in I18N.de. Ohne dieses Deutsch hielt [pb-anrede] Mehrzahl-Texte („ihr“, „euch“ → vous/ваш) für Sie-Reste (13.12.2026).
const DE_MODUL = {};
for (const m of ['ausfuellhilfe', 'kontoauszug']) {
  const f = path.join(G.WURZEL, 'src', m + '.js');
  if (require('fs').existsSync(f)) for (const [k, v] of Object.entries(require(f).texte())) DE_MODUL[k] = Array.isArray(v) ? v[0] : v;
}

const liste = (s) => String(s).split(' ').filter(Boolean);
const kurz = (s) => String(s).replace(/\s+/g, ' ').slice(0, 110);
// Ausnahme aus test/sprachen-zahlen-ausnahmen.json (Zahl als Wort ausgeschrieben): gilt nur, solange die deutschen Zahlen gleich sind
const ausnahme = (l, k, deZ) => Object.entries(AUSNAHMEN_ZAHLEN[l] || {}).some(([n, z]) => (n === k || n.endsWith('/' + k)) && z === deZ);

for (const app of G.APPS) {
  const T = G.texte(app);
  // 1. Zahlen je Sprache wie im Deutschen dieser Fassung
  for (const l of T.sprachen.filter((x) => x !== 'de')) {
    const L = T.L[l], f = [];
    for (const k of Object.keys(T.de)) {
      if (typeof T.de[k] !== 'string' || typeof L[k] !== 'string' || L[k] === T.de[k]) continue;
      const a = zahlen(T.de[k]), b = zahlen(L[k]);
      if (a !== b && !ausnahme(l, k, a)) f.push(`${k}: de [${a}] ${l} [${b}] – ${kurz(L[k])}`);
      if (platzhalter(T.de[k]) !== platzhalter(L[k])) f.push(`${k}: Platzhalter de [${platzhalter(T.de[k])}] ${l} [${platzhalter(L[k])}]`);
    }
    pruefe(`zahlen-${app.id}-${l}`, `[pb-sprachen-zahlen] ${app.name}, ${l}: Zahlen, Beträge, Paragrafen, Daten und Platzhalter wie im Deutschen`, f);
  }
  // Einfache Sprache: keine neuen Zahlen (0–12 dürfen als Ziffer neu stehen) und keine neuen Platzhalter
  const fe = [];
  for (const [k, e] of Object.entries(T.einfach)) {
    if (typeof T.de[k] !== 'string' || typeof e !== 'string') continue;
    const dz = liste(zahlen(T.de[k])), neu = liste(zahlen(e)).filter((z) => !dz.includes(z) && !(/^\d+$/.test(z) && +z <= 12));
    if (neu.length) fe.push(`${k}: neue Zahl ${neu.join(' ')} – ${kurz(e)}`);
    const dp = liste(platzhalter(T.de[k])), np = liste(platzhalter(e)).filter((p) => !dp.includes(p));
    if (np.length) fe.push(`${k}: neuer Platzhalter ${np.join(' ')}`);
  }
  pruefe(`einfach-${app.id}`, `[pb-sprachen-zahlen] ${app.name}, Einfache Sprache: keine neuen Zahlen und Platzhalter gegenüber dem Deutschen dieser Fassung`, fe);

  // 2. Glossar verbotener Fehlübersetzungen
  for (const g of GLOSSAR) {
    if (!T.sprachen.includes(g.sprache)) continue;
    const re = new RegExp(g.verboten, 'iu'), muss = g.deutschMuss ? new RegExp(g.deutschMuss, 'u') : null, nicht = g.deutschNicht ? new RegExp(g.deutschNicht, 'u') : null, ohneK = g.schluesselNicht ? new RegExp(g.schluesselNicht) : null;
    const D = g.sprache === 'de' ? T.de : T.L[g.sprache];
    const f = [];
    const texte = g.sprache === 'de' ? Object.entries(D).concat(Object.entries(T.einfach).map(([k, v]) => ['einfach:' + k, v])) : Object.entries(D);
    for (const [k, v] of texte) {
      const deT = T.de[k.replace(/^einfach:/, '')];
      if (typeof v !== 'string' || (g.sprache !== 'de' && v === deT)) continue;
      if (!re.test(v) || (ohneK && ohneK.test(k.replace(/^einfach:/, '')))) continue;
      if (muss && !(typeof deT === 'string' && muss.test(deT))) continue;
      if (nicht && typeof deT === 'string' && nicht.test(deT)) continue;
      f.push(`${k}: ${kurz(v)}`);
    }
    pruefe(`glossar-${g.id}-${app.id}`, `[pb-glossar] ${app.name}: ${g.sprache} ohne „${g.verboten}“ (richtig: ${g.richtig})`, f);
  }

  // 3. Anrede
  const W = (l) => '(?<![\\p{L}\\p{M}’\'-])(?:' + l + ')(?![\\p{L}\\p{M}’\'-])';
  // Deutsch: großgeschriebenes Sie/Ihnen/Ihr… mitten im Satz (nach Kleinbuchstabe oder Komma) ist eindeutig die Sie-Anrede
  const SIE_DE = /(?<=[\p{Ll},;]\s+)(Sie|Ihnen|Ihre[mnrs]?|Ihr)(?![\p{L}])/u;
  // Steht im Deutschen selbst „Sie“ (Musterbrief an eine Behörde), darf die Übersetzung siezen.
  // Mehrzahl im Deutschen (ihr, euer, beide …): dort ist „vous“/„ваш“/„dumneavoastră“ richtig
  const MEHRZAHL = /\b(ihr|euer|eure[nmrs]?|euch|beide[nr]?|zusammen|gemeinsam\w*|jede[rs]?|Mitbewohner\w*|WG|Haushalt\w*|Eltern|Familie)\b/i;
  const SIE = {
    ro: new RegExp(W('dumneavoastră|dumneavoastra|dvs\\.?'), 'iu'),
    fr: new RegExp(W('vous|votre|vos'), 'iu'),
    ru: new RegExp('(?<=[\\p{Ll},;]\\s+)' + W('Вы|Вас|Вам|Вами|Ваш|Ваша|Ваше|Ваши|Вашего|Вашей|Ваших|Вашим|Вашу'), 'u'),
    uk: new RegExp('(?<=[\\p{Ll},;]\\s+)' + W('Ви|Вас|Вам|Вами|Ваш|Ваша|Ваше|Ваші|Вашого|Вашої|Ваших|Вашим|Вашу'), 'u'),
    pl: new RegExp(W('Pan|Pani|Pana|Panu|Panią|Państwo|Państwa|Państwu'), 'u')
  };
  // Paschtu: „ستا“ (dein) ist eindeutig die Du-Form; höflich ist „ستاسو“
  const DU_PS = new RegExp(W('ستا|تا ته'), 'u');
  // Ausnahme: Texte, die nur Fachkräfte mit Lizenz sehen, siezen (David 14. und 28.12.2026); eine Liste mit test-fachkraft-sie.js
  const NUR_FACH = require('../nur-fach.js');
  if (app.anrede === 'du') {
    const f = [];
    for (const [k, v] of Object.entries(T.de)) if (typeof v === 'string' && !NUR_FACH.test(k) && SIE_DE.test(v)) f.push(`de ${k}: ${kurz(v)}`);
    for (const [k, v] of Object.entries(T.einfach)) if (typeof v === 'string' && !NUR_FACH.test(k) && SIE_DE.test(v)) f.push(`einfach ${k}: ${kurz(v)}`);
    pruefe(`anrede-de-${app.id}`, `[pb-anrede] ${app.name}: Deutsch und Einfache Sprache duzen (keine Sie-Anrede mitten im Satz)`, f);
    for (const [l, re] of Object.entries(SIE)) {
      if (!T.sprachen.includes(l)) continue;
      const g = [];
      for (const [k, v] of Object.entries(T.L[l])) {
        if (typeof v !== 'string' || v === T.de[k] || !re.test(v)) continue;
        const d = typeof T.de[k] === 'string' ? T.de[k] : DE_MODUL[k];
        if (typeof d === 'string' && (MEHRZAHL.test(d) || SIE_DE.test(d))) continue;
        g.push(`${k}: ${kurz(v)}`);
      }
      pruefe(`anrede-${l}-${app.id}`, `[pb-anrede] ${app.name}: ${l} duzt (keine Sie-Reste)`, g);
    }
  }
  for (const l of ['fa', 'fa-AF', 'ps']) {
    if (!T.sprachen.includes(l)) continue;
    const re = l === 'ps' ? DU_PS : S.DU_FA;
    const f = Object.entries(T.L[l]).filter(([k, v]) => typeof v === 'string' && v !== T.de[k] && re.test(v) && !(app.id === 'pflege' && !S.erreichbar(k))).map(([k, v]) => `${k}: ${kurz(v)}`);
    pruefe(`anrede-hoeflich-${l}-${app.id}`, `[pb-anrede] ${app.name}: ${l} höflich (keine Du-Formen)`, f);
  }

  // 4. Schreibrichtung
  const RTL = ['ar', 'fa', 'fa-AF', 'ps'];
  const falsch = T.sprachen.filter((l) => (l === 'de' ? T.de : T.L[l])['meta.dir'] !== (RTL.includes(l) ? 'rtl' : 'ltr'));
  pruefe(`rtl-${app.id}`, `[pb-rtl] ${app.name}: Schreibrichtung rtl genau für ar, fa, fa-AF, ps`, falsch.map((l) => `${l}: ${(l === 'de' ? T.de : T.L[l])['meta.dir']}`));
}
ende('Sprachen je Fassung');
