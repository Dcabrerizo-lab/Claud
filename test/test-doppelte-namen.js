// Doppelte Namen im Quelltext: Zwei Funktionen mit demselben Namen im selben Bereich sind in JavaScript kein Fehler, die zweite ersetzt die erste still. Aufruf: node test/test-doppelte-namen.js
//  1. dieselbe Funktion zweimal im selben Bereich (function f … function f, auch neben var f = function …)
//  2. derselbe Schlüssel zweimal in einem Objekt (z. B. eine Frage zweimal in einer Fragen-Tabelle)
//  3. derselbe Name auf oberster Ebene in zwei Dateien, die zu einer Seite zusammengefügt werden
// eslint prüft das hier nicht (eslint.config.js kennt bewusst nur zwei Regeln).
'use strict';
const fs = require('fs'), path = require('path'), acorn = require('acorn'), ROOT = path.join(__dirname, '..');
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [doppelte-namen] ' + t + (info ? ' – ' + info : '')); } };
const istFn = (x) => !!x && /^(FunctionExpression|ArrowFunctionExpression)$/.test(x.type), schluessel = (p) => (p.computed || p.type !== 'Property' ? null : p.key.type === 'Identifier' ? p.key.name : String(p.key.value));
function pruefe(text) {
  const baum = acorn.parse(text, { ecmaVersion: 'latest', sourceType: 'script', locations: true, allowReturnOutsideFunction: true, allowHashBang: true }), aus = [], oben = [];
  const bereich = (saetze, spitze) => {
    const da = {}; const dazu = (name, z, fn) => { if (da[name] && (fn || da[name].fn)) aus.push(name + ' (Zeile ' + da[name].z + ' und ' + z + ')'); da[name] = { z, fn }; if (spitze) oben.push(name); };
    saetze.forEach((s) => { if (s.type === 'FunctionDeclaration' && s.id) dazu(s.id.name, s.loc.start.line, true); if (s.type === 'VariableDeclaration') s.declarations.forEach((d) => { if (d.id.type === 'Identifier' && d.init) dazu(d.id.name, d.loc.start.line, istFn(d.init)); }); });
  };
  const gehe = (k, spitze) => {
    if (!k || typeof k.type !== 'string') return;
    if (k.type === 'Program' || k.type === 'BlockStatement') bereich(k.body, spitze); if (k.type === 'SwitchStatement') bereich([].concat(...k.cases.map((c) => c.consequent)));
    if (k.type === 'ObjectExpression') { const da = {}; k.properties.forEach((p) => { const s = schluessel(p), a = p.kind + ':' + s; if (s === null) return; if (Object.prototype.hasOwnProperty.call(da, a)) aus.push('Schlüssel „' + s + '“ (Zeile ' + da[a] + ' und ' + p.loc.start.line + ')'); da[a] = p.loc.start.line; }); }
    Object.keys(k).forEach((f) => { const v = k[f]; if (Array.isArray(v)) v.forEach((x) => gehe(x)); else if (v && typeof v === 'object' && f !== 'loc') gehe(v); });
  };
  gehe(baum, true); return { aus, oben };
}
// Gegenproben: Der Prüfer erkennt den eingebauten Fehler und schlägt nicht falsch an
const treffer = (t) => pruefe(t).aus.length;
ck('erkennt zweimal dieselbe Funktion, auch verschachtelt und neben var', treffer('var M=(function(){function a(){}\nfunction b(){}\nfunction a(){}})()') === 1 && treffer('function f(){if(1){function x(){}function x(){}}}') === 1 && treffer('function a(){} var a=function(){}') === 1 && treffer('var a=()=>1; var a=()=>2;') === 1 && treffer('switch(1){case 1:function q(){} case 2:function q(){}}') === 1);
ck('erkennt denselben Schlüssel zweimal', treffer('var F={a:1,"b-c":2,a:3}') === 1 && treffer("x({'eGaragen:gg':1,'eGaragen:gg':2})") === 1);
ck('kein Fehlalarm: gleicher Name in verschiedenen Bereichen, var zweimal, get/set, berechnete Schlüssel', treffer('function a(){function i(){}} function b(){function i(){}} for(var i=0;i<1;i++);for(var i=0;i<1;i++);var n=1;var n=2;') === 0 && treffer('var o={get a(){return 1},set a(v){},[k]:1,[k]:2}') === 0);

const dateien = (o) => fs.readdirSync(path.join(ROOT, o)).filter((f) => f.endsWith('.js')).map((f) => o + '/' + f), alle = [].concat(...['src', 'src/fragen', 'src/pwa', 'erweiterungen', 'scripts', 'tools', 'test'].filter((o) => fs.existsSync(path.join(ROOT, o))).map(dateien)), oben = {};
alle.forEach((f) => { let r; try { r = pruefe(fs.readFileSync(path.join(ROOT, f), 'utf8')); } catch (e) { ck(f + ': lesbar', false, e.message); return; } ck(f + ': kein Name doppelt', !r.aus.length, r.aus.slice(0, 5).join(', ')); if (/^src\/(fragen\/)?[^/]+\.js$/.test(f)) [...new Set(r.oben)].forEach((x) => { (oben[x] = oben[x] || []).push(f); }); });
{ const l = Object.keys(oben).filter((x) => oben[x].filter((f) => !/-lader\.js$/.test(f)).length > 1); /* …-lader.js ersetzt dasselbe Modul, das erst bei Bedarf geladen wird */ ck('kein Name auf oberster Ebene in zwei Dateien der App', !l.length, l.slice(0, 8).map((x) => x + ' in ' + oben[x].join(' und ')).join('; ')); }
ck('genug Dateien geprüft', alle.filter((f) => f.startsWith('src/')).length > 60, String(alle.length));
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (doppelte-namen)' : 'Doppelte Namen: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
