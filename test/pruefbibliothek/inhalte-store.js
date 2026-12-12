// Prüfbibliothek Inhalte – Store, Website, Versionsnummern (Auftrag David 12.12.2026).
// Ergänzt (nicht doppelt): test/test-store-start.js und test/test-store-sprachen.js (Längen, ausgeblendete Bereiche der Start-Version, Zahl der
// Leistungen), test/test-variante-recht.js (Pflege: Längen, Pflichtsätze, keine medizinischen Versprechen).
//  1. [pb-store-pflege] Store-Texte „SoLo Pflege & Rente“ (Abschnitt „Texte zum Einfügen“, alle Sprachen über die deutschen Wörter): keine
//     Zusage für Bereiche, die die Variante ausblendet (docs/VARIANTE-PFLEGE.md: Haushaltsplan, „Ich ziehe aus“, Schulden/Pfändung, Mit Claude
//     auswerten, Beratungsmodus, begründeter Widerspruch)
//  2. [pb-zeit] Zeitangaben („etwa N Minuten“) in Store-Texten und auf der Website stehen so auch in der App (Deutsch der Fassung)
//  3. [pb-stand] „Stand: …“ in Store-Texten, Website, Datenschutz, Nutzungsbedingungen: nicht in der Zukunft; älter als 12 Monate = Warnung
//  4. [pb-version] Versionsnummern widerspruchsfrei: CLAUDE.md und STATUS.md (zuletzt gebaut, nächster VersionCode), package.json nicht
//     älter als die zuletzt gebaute Version, keine Unterlage nennt für SoLo einen Build ab dem „nächsten VersionCode“ als gebaut/aktuell,
//     dieselbe Build-Nummer gehört nie zu zwei Versionen.
// Aufruf: node test/pruefbibliothek/inhalte-store.js
'use strict';
const fs = require('fs');
const path = require('path');
const G = require('./inhalte-gemeinsam.js');
const { pruefe, ende } = G.sammler('pb-store');
const ohneTags = (s) => s.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&');

// 1. Pflege-Store: ausgeblendete Bereiche
{
  const s = G.lies('docs/STORE-PFLEGE.md');
  const texte = s.slice(s.indexOf('# Texte zum Einfügen'));
  const de = texte.slice(0, texte.indexOf('## Englisch'));
  // Deutsch wörtlich; verneinte Aussagen („ohne Haushaltsplan“, „kein …“) sind erlaubt
  const VERBOTEN = [/Haushaltsplan/, /Ich ziehe aus|Auszug planen/, /Schulden|Pfändung|P-Konto/, /Mit Claude|Claude auswerten/, /Beratungsmodus|Profi-Lizenz/, /Widerspruch (mit|samt) Begründung|begründete[nr]? Widerspruch/];
  const f = [];
  for (const re of VERBOTEN) for (const satz of de.split(/(?<=[.!?\n])/)) if (re.test(satz) && !/\b(ohne|kein\w*|nicht)\b/i.test(satz)) f.push(`de: ${satz.trim().slice(0, 140)}`);
  pruefe('store-pflege-aus', '[pb-store-pflege] Store-Texte SoLo Pflege & Rente versprechen keine ausgeblendeten Bereiche', f);
}

// 2. Zeitangaben Store/Website = App
{
  const MIN = /(?:etwa|ca\.|rund|in)\s+(\d+)\s*(?:–\s*\d+\s*)?Minuten/gi;
  const paare = [
    ['voll', ['docs/STORE.md', 'docs/index.html', 'site/index.html']],
    ['start', ['docs/STORE-START.md']],
    ['pflege', ['docs/STORE-PFLEGE.md', 'docs/pflege.html', 'site/pflege.html']]
  ];
  for (const [id, dateien] of paare) {
    const app = G.APPS.find((a) => a.id === id), T = G.texte(app);
    const inApp = new Set(); for (const v of Object.values(T.de)) if (typeof v === 'string') for (const m of v.matchAll(/(\d+)\s*Minuten/g)) inApp.add(m[1]);
    const f = [];
    for (const d of dateien.filter(G.gibt)) {
      let t = ohneTags(G.lies(d));
      if (d.endsWith('.md')) { const i = t.indexOf('# Texte zum Einfügen'); if (i >= 0) t = t.slice(i); const j = t.search(/\n## (?!Deutsch)[A-ZÄÖÜ][a-zäöü]+ \(`/); if (j > 0) t = t.slice(0, j); }
      for (const m of t.matchAll(MIN)) if (!inApp.has(m[1])) f.push(`${d}: „${m[0]}“ – die App nennt nur ${[...inApp].sort((a, b) => a - b).join(', ')} Minuten`);
    }
    pruefe('zeit-' + id, `[pb-zeit] ${app.name}: Zeitangaben in Store und Website wie in der App`, f);
  }
}

// 3. Stand-Angaben
{
  const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const heute = process.env.HEUTE && /^\d{4}-\d{2}-\d{2}$/.test(process.env.HEUTE) ? new Date(process.env.HEUTE) : new Date();
  const dateien = ['docs/STORE.md', 'docs/STORE-START.md', 'docs/STORE-PFLEGE.md', 'docs/STORE-SPRACHEN.md', 'docs/STORE-START-SPRACHEN.md', 'docs/STORE-BARRIEREFREIHEIT.md', 'docs/APPLE-REVIEW-ANTWORT.md', 'docs/PLAY-DATENSICHERHEIT.md']
    .concat(['', 'site/', 'docs/'].flatMap((o) => ['index.html', 'pflege.html', 'datenschutz.html', 'datenschutz-ios.html', 'datenschutz-pflege.html', 'datenschutz-pflege-ios.html', 'nutzungsbedingungen.html'].map((f) => o + f))).filter(G.gibt);
  const zukunft = [], alt = [];
  for (const d of dateien) {
    // nur die Kopfangabe „Stand: …“ (erste Fundstelle) – spätere „Stand 15.07.2026“ sind Quellenangaben mit eigenem Datum
    const t = ohneTags(G.lies(d));
    const m = t.match(new RegExp('Stand:\\s*(?:(\\d{1,2})\\.\\s?(\\d{1,2})\\.\\s?(20\\d\\d)|(\\d{1,2})\\.\\s(' + MONATE.join('|') + ')\\s(20\\d\\d))'));
    if (!m) continue;
    const dt = m[1] ? new Date(+m[3], +m[2] - 1, +m[1]) : new Date(+m[6], MONATE.indexOf(m[5]), +m[4]);
    if (dt - heute > 2 * 864e5) zukunft.push(`${d}: ${m[0]}`);
    if ((heute - dt) / 864e5 > 365) alt.push(`${d}: ${m[0]}`);
  }
  pruefe('stand-zukunft', '[pb-stand] Stand-Angaben in Store, Website und Rechtstexten nicht in der Zukunft', zukunft);
  if (alt.length) console.log('WARNUNG [pb-stand] Stand älter als 12 Monate – Text prüfen: ' + alt.join('; '));
}

// 4. Versionsnummern
{
  const f = [];
  const cm = G.lies('CLAUDE.md'), st = G.lies('STATUS.md');
  const nCM = +((cm.match(/Nächster VersionCode:\s*(\d+)/) || [])[1]), nST = +((st.match(/Nächster VersionCode:\s*\**\s*(\d+)/) || [])[1]);
  const gCM = cm.match(/zuletzt gebaut(?: am [\d.]+)?:\s*(?:SoLo\s+)?([\d.]+)\s*\/\s*(\d+)/) || [], gST = st.match(/Letzte gebaute Version:\s*\**([\d.]+), VersionCode\/Build (\d+)/) || [];
  if (!nCM || nCM !== nST) f.push(`Nächster VersionCode: CLAUDE.md ${nCM}, STATUS.md ${nST}`);
  if (gCM[1] !== gST[1] || gCM[2] !== gST[2]) f.push(`Zuletzt gebaut: CLAUDE.md ${gCM[1]}/${gCM[2]}, STATUS.md ${gST[1]}/${gST[2]}`);
  if (+gCM[2] + 1 !== nCM) f.push(`CLAUDE.md: zuletzt gebaut ${gCM[2]}, nächster ${nCM} (sollte ${+gCM[2] + 1} sein)`);
  const ver = (v) => v.split('.').map(Number).reduce((a, x) => a * 1000 + x, 0);
  const pkg = require(path.join(G.WURZEL, 'package.json')).version;
  if (gCM[1] && ver(pkg) < ver(gCM[1])) f.push(`package.json ${pkg} ist älter als die zuletzt gebaute Version ${gCM[1]}`);
  // Paare „Version x.y.z … Build N“ in einer Zeile der Unterlagen (Pflege hat eigenen Bereich ab 10001 und eigene Versionen: nicht hier)
  const docs = fs.readdirSync(path.join(G.WURZEL, 'docs')).filter((x) => x.endsWith('.md') && !/PFLEGE/.test(x)).map((x) => 'docs/' + x).concat(['STATUS.md', 'CLAUDE.md']);
  const zuBuild = {};
  for (const d of docs) {
    G.lies(d).split('\n').forEach((l, i) => {
      for (const m of l.matchAll(/(?:Version|Start-Version)\s+\**(\d+\.\d+\.\d+)\**[^\n]{0,60}?(?:VersionCode\/Build|Build|VersionCode)\s+\**(\d{3})\b/g)) {
        const [v, b] = [m[1], +m[2]];
        (zuBuild[b] = zuBuild[b] || new Set()).add(v);
        if (nCM && b >= nCM && !/geplant|nächste|noch nicht gebaut|vorgesehen/i.test(l)) f.push(`${d}:${i + 1}: Version ${v} / Build ${b} – CLAUDE.md kennt als zuletzt gebaut ${gCM[1]}/${gCM[2]}, nächster ${nCM}`);
      }
    });
  }
  for (const [b, vs] of Object.entries(zuBuild)) if (vs.size > 1) f.push(`Build ${b} gehört zu mehreren Versionen: ${[...vs].join(', ')}`);
  pruefe('versionen', '[pb-version] Versionsnummern in CLAUDE.md, STATUS.md, docs/*.md und package.json widerspruchsfrei', f);
}
ende('Store, Website, Versionen');
