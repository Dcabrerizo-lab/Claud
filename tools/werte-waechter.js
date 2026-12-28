#!/usr/bin/env node
// Werte-Wächter: vergleicht Beträge, die eine Bundesseite nennt, mit src/rules.js. Anlass 28.12.2026: Der Höchstbetrag beim Kinderzuschlag stieg zum 1. Januar 2027 auf 304 €, SoLo rechnete weiter mit 297 €.
// Kein Wächter sah es: Der Gesetzestext nennt keine Zahl (§ 6a Abs. 2 BKGG verweist auf das Existenzminimum), er blieb also gleich. Läuft mit dem Gesetzes-Wächter (.github/workflows/gesetze-waechter.yml).
// Befund: Auf der Seite steht ein Betrag, den SoLo weder für das vorige noch dieses noch das nächste Jahr kennt. Eine Seite, die noch den alten Betrag nennt, ist kein Befund.
// Nicht erreichbar oder Satz nicht gefunden: „nicht prüfbar“, damit es auffällt, wenn die Seite umgebaut wird. Aufruf: node tools/werte-waechter.js [--bericht datei.md]
'use strict';
const fs = require('fs'), path = require('path'), Rules = require(path.join(__dirname, '../src/rules.js'));
const FP = 'https://familienportal.de/familienportal/familienleistungen/', B = '(\\d[\\d.]*(?:,\\d\\d)?) (?:Euro|€)';
// muster: je Treffer die Beträge in den Klammern; soll(jahr): was SoLo für dieses Jahr kennt
const WERTE = [
  { name: 'Kinderzuschlag, Höchstbetrag je Kind', url: FP + 'kinderzuschlag', muster: new RegExp('Kinderzuschlag beträgt[^.]{0,20}(?:\\. Januar \\d{4})?[^.]{0,40}bis zu ' + B, 'g'), soll: (j) => [Rules.kizMax(j)] },
  // Kindergeld: Die Seite nennt keinen Betrag (28.12.2026); § 66 EStG steht im Gesetz und wird vom Gesetzes-Wächter verglichen
  { name: 'Unterhaltsvorschuss', url: FP + 'unterhaltsvorschuss', muster: new RegExp('\\d+ Jahren: ' + B + ' monatlich', 'g'), soll: (j) => { const u = Rules.uvgSatz(j); return [u.bis5, u.bis11, u.bis17]; } }
];
const text = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' ').replace(/&nbsp;|\u00a0/g, ' ').replace(/&(auml|ouml|uuml|Auml|Ouml|Uuml|szlig|euro);/g, (_, x) => ({ auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', euro: '€' })[x]).replace(/\s+/g, ' ');
const zahl = (s) => Number(s.replace(/\./g, '').replace(',', '.'));
function pruefe(w, html, jahr) {
  const da = [...new Set([...text(html).matchAll(w.muster)].map((m) => zahl(m[1])))], soll = [...new Set([jahr - 1, jahr, jahr + 1].flatMap(w.soll))], neu = da.filter((x) => !soll.includes(x));
  return { name: w.name, url: w.url, da, soll, stand: !da.length ? 'nicht prüfbar' : neu.length ? 'Befund' : 'stimmt', neu };
}
function bericht(l) { return ['', '## Werte-Wächter', '', '| Wert | auf der Seite | SoLo kennt | Ergebnis |', '|---|---|---|---|'].concat(l.map((x) => '| [' + x.name + '](' + x.url + ') | ' + (x.da.join(', ') || '–') + ' | ' + x.soll.join(', ') + ' | ' + (x.stand === 'Befund' ? '**Befund: ' + x.neu.join(', ') + ' € kennt SoLo nicht**. Quelle und Beginn suchen, `src/rules.js` und `docs/WERTE-2027.md` anpassen' : x.stand + (x.grund ? ' (' + x.grund + ')' : '')) + ' |')).join('\n') + '\n'; }
module.exports = { WERTE, pruefe, bericht, text };
if (require.main === module) (async () => {
  const i = process.argv.indexOf('--bericht'), l = [];
  for (const w of WERTE) { let html = '', grund = ''; try { const r = await fetch(w.url, { headers: { 'user-agent': 'SoLo-Werte-Waechter/1.0 (woechentliche Pruefung)' }, signal: AbortSignal.timeout(45000) }); if (r.ok) html = await r.text(); else grund = 'Antwort ' + r.status; } catch (e) { grund = 'nicht erreichbar'; } l.push(Object.assign(pruefe(w, html, new Date().getFullYear()), { grund })); }
  const b = bericht(l), befund = l.some((x) => x.stand === 'Befund'); console.log(b); if (i > 0) { const z = process.argv[i + 1]; fs.appendFileSync(z, b); if (befund || !fs.existsSync(z + '.status')) fs.writeFileSync(z + '.status', befund ? 'befund' : 'ok'); }
})();
