// [ohne-pin] Nirgends eine PIN (Entscheidung David 28.12.2026: „Kein PIN. Den komplett aus der Software raus.“), in allen Sprachen, in Einfacher Sprache und in
// der Sie-Form: 1. Sprachdateien, 2. Programm der ausgelieferten Seite. Die gezeichneten Seiten prüft test/test-ohne-pin-dom.js.
// Erlaubt ist nur die PIN des Online-Ausweises (Meldung bei der Agentur für Arbeit).
'use strict';
const fs = require('fs'), path = require('path'), wurzel = path.join(__dirname, '..');
let rot = 0, n = 0; const ck = (t, ok, was) => { n++; if (!ok) { rot++; console.log('FEHLER ' + t + (was ? ': ' + (typeof was === 'string' ? was : JSON.stringify(was, null, 1)).slice(0, 9000) : '')); } };
const PIN = /(?<![\p{L}\p{N}])(?:PIN|ПИН|ПІН|پین|پِن)(?![\p{L}\p{N}])/u, AUSWEIS = /Ausweis|Online-Funktion|arbeitsagentur/;
// 1. Sprachdateien (Schlüssel und Texte)
{ const treffer = []; (function geh(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { geh(p); continue; } if (!f.name.endsWith('.json')) continue;
    (function lies(o, wo) { if (typeof o === 'string') { if (PIN.test(o) || PIN.test(wo) || /\.pin|vgp\.|vg\.sperre/.test(wo)) treffer.push([path.relative(wurzel, p), wo.slice(0, 160), o.slice(0, 80)]); } else if (o && typeof o === 'object') Object.keys(o).forEach((k) => lies(o[k], wo + '>' + k)); })(JSON.parse(fs.readFileSync(p, 'utf8')), ''); } })(path.join(wurzel, 'src/lang'));
  const falsch = treffer.filter((x) => !AUSWEIS.test(x[1])); ck('[ohne-pin] Sprachdateien ohne PIN', !falsch.length, falsch); ck('[ohne-pin] Gegenprobe: Der Test findet die PIN des Online-Ausweises', treffer.length >= 12, treffer.length); }
// 2. Programm der ausgelieferten Seite (Kommentare entfernt der Build)
const html = fs.readFileSync(process.env.SOLO_HTML || path.join(wurzel, 'dist/solo-start.html'), 'utf8');
{ const reste = []; for (const m of html.matchAll(/vg\.pin|vgp\.|vg\.sperre|rs\.pin|rs\.ohnePin|kb\.pin|kw\.pin|kw\.imp\.pin|hilfe\.faq\.pin|pin(?:An|Aus|Setzen|Pruefen|Ok|Vorschlag|NeuPruefen|Einfach)\b|(?:rs|vg|kb|kwImp|kw)(?:G)?Pin\w*|brauchtCode|oeffneGesperrt|gSperren|gAufheben|\bgOeffnen|entsperren\b|vgSperr\w*|sperrMinuten|sperrRest|(?<!pl)\.gesperrt\b|['"]pin['"]/g)) reste.push(html.slice(m.index - 60, m.index + 60).replace(/\s+/g, ' '));
  ck('[ohne-pin] Programm ohne PIN-Reste', !reste.length, reste); }
console.log(rot ? rot + ' von ' + n + ' FEHLGESCHLAGEN (ohne PIN)' : 'Ohne PIN: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
