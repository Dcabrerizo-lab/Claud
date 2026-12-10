// Shell-Prüfskripte mit „set -o pipefail“: kein `echo "$X" | grep -q …` (grep -q endet früh, echo bekommt SIGPIPE, die Pipeline gilt als
// fehlgeschlagen → falscher Fehler, z. B. „FEHLER allowBackup nicht aus“ im CI-Job Android am 10.12.2026). Stattdessen: grep -q … <<< "$X".
// Aufruf: node test/test-shell-pipefail.js
'use strict';
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'tools');
const funde = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.sh'))) {
  const t = fs.readFileSync(path.join(dir, f), 'utf8');
  if (!/pipefail/.test(t)) continue;
  t.split('\n').forEach((z, i) => { if (/echo\s+"?\$\{?\w+\}?"?\s*\|\s*grep\s+-[a-zA-Z]*q/.test(z)) funde.push(f + ':' + (i + 1) + ': ' + z.trim().slice(0, 100)); });
}
if (funde.length) { console.log('FEHLER: echo | grep -q in Skripten mit pipefail:\n' + funde.join('\n')); process.exit(1); }
console.log('OK: [shell-pipefail] keine echo-|-grep -q-Pipelines in Skripten mit pipefail');
