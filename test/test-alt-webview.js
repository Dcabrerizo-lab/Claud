// Fehlerart „zu neue JavaScript-Funktion für ältere WebViews“ (Issue #356, 14.12.2026; Marke [alt-webview], Katalog ts-alt-webview)
// und „CSS über der kleinsten WebView“ (Teile e–g; Marke [alt-css], Katalog ts-alt-css).
// Anlass: Auf Android 7 und 9 (WebView Chrome 69, android-alt.yml) stürzten Check, Mein Ordner und Weitergabe ab
// („Object.fromEntries is not a function“, „globalThis is not defined“). Kleinste unterstützte Umgebung der Store-App: Chrome 69
// (Android minSdk 24, app/android/variables.gradle; WebView der Emulator-Abbilder API 24/28) und Safari 15 (iOS 15.0, app/ios).
// Baut die ausgelieferte Fassung (SoLo, UMFANG=start) in einen eigenen Ordner und prüft:
//  a) Syntax: kein Sprachmittel über dieser Grenze in den gebauten Dateien (?. ?? &&= Klassenfelder #privat static{} 1_000, Regex-Flag v,
//     Lookbehind – auch in Texten für new RegExp; Safari kennt Lookbehind erst ab 16.4)
//  b) Laufzeit: keine Funktion über der Grenze, die js/s0.js (src/ergaenzung-alt.js) nicht ergänzt; abgesicherte Ausnahmen mit Nachweis
//  c) die Ergänzung selbst: ohne die echten Funktionen gleiches Ergebnis wie mit ihnen (auch stabiles Sortieren)
//  e) CSS: jede Angabe/jeder Selektor, den Chrome 69 nicht kennt, hat einen Rückfall (scripts/css-alt.js); ohne Rückfall nur die Liste unten
//  f) moderne Darstellung mit und ohne Rückfall-CSS pixelgleich (5 Seiten × Deutsch/Arabisch)
//  g) „Chrome-69-Sicht“ (unbekanntes CSS entfernt, Erkennungsklassen gesetzt): kein seitliches Scrollen, Seitenrand, Suche/Hilfe verdecken
//     den Titel nicht, Flex-Abstände bleiben erhalten
//  d) im Browser mit entfernten Funktionen und instabilem Sortieren (wie Chrome 69): Start → Check mit Beispiel → Ergebnis → Mein Ordner →
//     „An meine Beratungsstelle geben“ → Code, ohne Skriptfehler
// Aufruf: node test/test-alt-webview.js (Regeltests, braucht app/node_modules und Playwright-Chromium wie test:app)
/* global window, document, Element, Document, DocumentFragment, getComputedStyle, innerHeight, innerWidth, scrollTo */ // in page.evaluate und addInitScript (Browser)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
let n = 0, fails = 0;
process.on('unhandledRejection', (e) => ok('Keine unbehandelte Promise-Ablehnung im Test', false, e && e.message));
const ok = (name, c, x, marke) => { n++; console.log((c ? 'ok   ' : 'FAIL ') + '[' + (marke || 'alt-webview') + '] ' + name + (c ? '' : ' ' + (x === undefined ? '' : String(typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 600)))); if (!c) fails++; };

// Grenze steht im Build-Skript
const buildQuelle = fs.readFileSync(path.join(ROOT, 'scripts', 'build-app.js'), 'utf8');
const ziel = (buildQuelle.match(/const ZIEL_ALT = (\[[^\]]*\])/) || [])[1];
ok('Build-Ziel ZIEL_ALT ist Chrome 69 und Safari 15', ziel && /'chrome69'/.test(ziel) && /'safari15'/.test(ziel), ziel);
ok('Alle esbuild-Aufrufe der App nutzen ZIEL_ALT (kein festes es20xx/chromeNN)', !/target:\s*(?!ZIEL_ALT)['[]/.test(buildQuelle.replace(/target: 'es5'/, '')), (buildQuelle.match(/target:\s*[^,]+/g) || []).join(' | '));
const minSdk = (fs.readFileSync(path.join(ROOT, 'app', 'android', 'variables.gradle'), 'utf8').match(/minSdkVersion\s*=\s*(\d+)/) || [])[1];
ok('Android minSdk 24 (dazu passt die Grenze Chrome 69; sonst Grenze und Test anpassen)', minSdk === '24', minSdk);
const iosZiele = new Set((fs.readFileSync(path.join(ROOT, 'app', 'ios', 'App', 'App.xcodeproj', 'project.pbxproj'), 'utf8').match(/IPHONEOS_DEPLOYMENT_TARGET = [\d.]+/g) || []));
ok('iOS ab 15.0 (dazu passt die Grenze Safari 15)', iosZiele.size === 1 && iosZiele.has('IPHONEOS_DEPLOYMENT_TARGET = 15.0'), [...iosZiele]);

const WWW = fs.mkdtempSync(path.join(os.tmpdir(), 'solo-alt-webview-'));
execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-app.js')], { env: Object.assign({}, process.env, { UMFANG: 'start', APP_WWW: WWW }), stdio: 'pipe' });
const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
const skripte = [...html.matchAll(/<script src="(js\/s\d+\.js)"><\/script>/g)].map((m) => m[1]);
ok('js/s0.js (Ergänzung) ist das erste Skript der Seite', skripte[0] === 'js/s0.js' && skripte.length > 5, skripte.slice(0, 3));
const eigene = [].concat(
  fs.readdirSync(path.join(WWW, 'js')).map((f) => 'js/' + f),
  fs.readdirSync(path.join(WWW, 'module')).map((f) => 'module/' + f),
  fs.readdirSync(path.join(WWW, 'lang')).map((f) => 'lang/' + f)
).filter((f) => f.endsWith('.js'));
const fremde = ['pdf.js', 'pdfjs/pdf.min.js', 'pdfjs/pdf.worker.min.js']; // pdf-lib und pdf.js (Mozilla): nur Syntax prüfen, Laufzeit bringt pdf.js selbst mit („legacy“)

// a) Syntax über den Syntaxbaum (espree, kommt mit ESLint)
const espree = require('espree');
const LOOKBEHIND = /\(\?<[=!]/;
function syntaxBefunde(code, modul) {
  const out = [];
  let ast;
  try { ast = espree.parse(code, { ecmaVersion: 'latest', sourceType: modul ? 'module' : 'script' }); } catch (e) { return ['nicht lesbar: ' + e.message]; }
  (function lauf(k) {
    if (!k || typeof k.type !== 'string' || out.length > 5) return;
    const t = k.type;
    if (t === 'ChainExpression') out.push('?. (Chrome 80)');
    else if (t === 'LogicalExpression' && k.operator === '??') out.push('?? (Chrome 80)');
    else if (t === 'AssignmentExpression' && /^(&&|\|\||\?\?)=$/.test(k.operator)) out.push(k.operator + ' (Chrome 85)');
    else if (t === 'PropertyDefinition') out.push('Klassenfeld (Chrome 72)');
    else if (t === 'PrivateIdentifier') out.push('#privat (Chrome 74)');
    else if (t === 'StaticBlock') out.push('static {} (Safari 16.4)');
    else if (t === 'Literal' && k.regex) {
      if (/v/.test(k.regex.flags)) out.push('Regex-Flag v (Safari 17)');
      if (LOOKBEHIND.test(k.regex.pattern)) out.push('Lookbehind /' + k.regex.pattern.slice(0, 40) + '/ (Safari 16.4)');
    } else if (t === 'Literal' && typeof k.value === 'string' && LOOKBEHIND.test(k.value)) out.push('Lookbehind im Text für new RegExp: ' + JSON.stringify(k.value.slice(0, 50)) + ' (Safari 16.4)');
    else if (t === 'TemplateElement' && LOOKBEHIND.test(k.value.cooked || '')) out.push('Lookbehind in Vorlage für new RegExp (Safari 16.4)');
    else if (t === 'Literal' && typeof k.raw === 'string' && /^\d[\d_.]*_/.test(k.raw)) out.push('Zahl mit _ (Chrome 75)');
    for (const key in k) { if (key === 'parent') continue; const v = k[key]; if (Array.isArray(v)) v.forEach(lauf); else if (v && typeof v.type === 'string') lauf(v); }
  })(ast);
  return out;
}
const syntax = {};
eigene.forEach((f) => { const b = syntaxBefunde(fs.readFileSync(path.join(WWW, f), 'utf8'), false); if (b.length) syntax[f] = b; });
fremde.forEach((f) => { const b = syntaxBefunde(fs.readFileSync(path.join(WWW, f), 'utf8'), /pdfjs\//.test(f)); if (b.length) syntax[f] = b; });
ok('Syntax: kein Sprachmittel über Chrome 69 / Safari 15 in ' + (eigene.length + fremde.length) + ' gebauten Dateien', !Object.keys(syntax).length, syntax);

// Gegenprobe des Prüfers: findet er die Fehlerart?
ok('Gegenprobe Syntax: ?. ?? Klassenfeld, Lookbehind (Regex und Text) werden erkannt',
  syntaxBefunde('a?.b; a ?? b; class K { x = 1 }; /(?<=a)b/; new RegExp("(?<!x)y");', false).length === 5);

// b) Laufzeit-Funktionen über der Grenze. erg: von js/s0.js ergänzt; abgesichert: nur mit Prüfung im selben Skript erlaubt
const API = [
  { name: 'globalThis', re: /\bglobalThis\b/, ab: 'Chrome 71', erg: true },
  { name: 'Object.fromEntries', re: /\bObject\.fromEntries\b/, ab: 'Chrome 73', erg: true },
  { name: 'Object.hasOwn', re: /\bObject\.hasOwn\b/, ab: 'Chrome 93, Safari 15.4', erg: true },
  { name: 'String.matchAll', re: /\.matchAll\(/, ab: 'Chrome 73', erg: true },
  { name: 'String.replaceAll', re: /\.replaceAll\(/, ab: 'Chrome 85', erg: true },
  { name: '.at()', re: /\.at\(/, ab: 'Chrome 92, Safari 15.4', erg: true },
  { name: '.findLast()', re: /\.findLast(?:Index)?\(/, ab: 'Chrome 97, Safari 15.4', erg: true },
  { name: 'Promise.allSettled', re: /\bPromise\.allSettled\b/, ab: 'Chrome 76', erg: true },
  { name: 'queueMicrotask', re: /\bqueueMicrotask\b/, ab: 'Chrome 71', erg: true },
  { name: 'Blob.text()/arrayBuffer()', re: /\.(?:text|arrayBuffer)\(\)/, ab: 'Chrome 76, Safari 14', erg: true },
  { name: 'replaceChildren', re: /\.replaceChildren\(/, ab: 'Chrome 86, Safari 14', erg: true },
  { name: 'structuredClone', re: /\bstructuredClone\b/, ab: 'Chrome 98, Safari 15.4' },
  { name: 'Promise.any', re: /\bPromise\.any\b/, ab: 'Chrome 85' },
  { name: 'Promise.withResolvers', re: /\bwithResolvers\b/, ab: 'Chrome 119' },
  { name: 'Array.toSorted/toReversed/toSpliced', re: /\.(?:toSorted|toReversed|toSpliced)\(/, ab: 'Chrome 110' },
  { name: 'Object.groupBy/Map.groupBy', re: /\b(?:Object|Map)\.groupBy\b/, ab: 'Chrome 117' },
  { name: 'Array.fromAsync', re: /\bArray\.fromAsync\b/, ab: 'Chrome 121' },
  { name: 'WeakRef/FinalizationRegistry', re: /\b(?:WeakRef|FinalizationRegistry)\b/, ab: 'Chrome 84' },
  { name: 'crypto.randomUUID', re: /\brandomUUID\b/, ab: 'Chrome 92' },
  { name: 'AbortSignal.timeout/any', re: /\bAbortSignal\.(?:timeout|any)\b/, ab: 'Chrome 103' },
  { name: 'URL.canParse', re: /\bURL\.canParse\b/, ab: 'Chrome 120' },
  { name: 'isWellFormed/toWellFormed', re: /\.(?:is|to)WellFormed\(/, ab: 'Chrome 111' },
  { name: 'Intl.Segmenter', re: /\bSegmenter\b/, ab: 'Chrome 87' },
  { name: 'Intl.DisplayNames', re: /\bDisplayNames\b/, ab: 'Chrome 81' },
  { name: 'Intl.ListFormat', re: /\bListFormat\b/, ab: 'Chrome 72' },
  { name: 'Intl.RelativeTimeFormat', re: /\bRelativeTimeFormat\b/, ab: 'Chrome 71' },
  { name: 'Intl.Locale', re: /\bIntl\.Locale\b/, ab: 'Chrome 74' },
  { name: 'Intl currencyDisplay narrowSymbol', re: /narrowSymbol/, ab: 'Chrome 77, Safari 14.1', erg: true },
  { name: 'dateStyle/timeStyle', re: /\b(?:dateStyle|timeStyle)\s*:/, ab: 'Chrome 76' },
  { name: 'DateTimeFormat fractionalSecondDigits/dayPeriod', re: /\b(?:fractionalSecondDigits|dayPeriod)\s*:/, ab: 'Chrome 84' },
  { name: 'NumberFormat notation/signDisplay/unit/compact/currencySign', re: /\b(?:notation|signDisplay|unitDisplay|compactDisplay|currencySign)\s*:|style\s*:\s*["']unit["']/, ab: 'Chrome 77' },
  { name: 'NumberFormat roundingMode/roundingPriority/trailingZeroDisplay', re: /\b(?:roundingMode|roundingPriority|roundingIncrement|trailingZeroDisplay)\s*:/, ab: 'Chrome 106, Safari 15.4' },
  { name: 'formatRange', re: /\.formatRange(?:ToParts)?\(/, ab: 'Chrome 76' },
  { name: 'requestSubmit', re: /\.requestSubmit\(/, ab: 'Chrome 76, Safari 16' },
  { name: 'encodeInto', re: /\.encodeInto\(/, ab: 'Chrome 74' },
  { name: 'Symbol.description', re: /\bSymbol\([^)]*\)\.description\b/, ab: 'Chrome 70' },
  // abgesichert: der Code prüft vorher, ob es die Funktion gibt (Nachweis im selben Skript)
  { name: 'CompressionStream', re: /\b(?:De)?CompressionStream\b/, ab: 'Chrome 80, Safari 16.4', abgesichert: /typeof globalThis\.CompressionStream\s*===?\s*["']function["']|try\s*\{[^}]*DecompressionStream/ },
  // je Aufruf: in den 200 Zeichen davor „if(navigator.share)“, „…&&navigator.share“ oder gekürzt „navigator.share?“, „navigator.share&&“ (minifySyntax)
  { name: 'navigator.share', re: /\bnavigator\.share\b/, ab: 'Android-WebView nie', abgesichert: (code) => [...code.matchAll(/navigator\.share\(/g)].every((m) => /(?:if\s*\(|&&\s*)navigator\.share\s*\)|navigator\.share\s*(?:\?|&&)|typeof navigator\.share/.test(code.slice(Math.max(0, m.index - 200), m.index))) }
];
const laufzeit = [];
eigene.filter((f) => f !== 'js/s0.js').forEach((f) => {
  const code = fs.readFileSync(path.join(WWW, f), 'utf8');
  API.forEach((a) => {
    if (a.erg || !a.re.test(code)) return;
    if (a.abgesichert && (typeof a.abgesichert === 'function' ? a.abgesichert(code) : a.abgesichert.test(code))) return;
    laufzeit.push(f + ': ' + a.name + ' (' + a.ab + ')' + (a.abgesichert ? ' ohne Absicherung' : ' ohne Ergänzung in src/ergaenzung-alt.js'));
  });
});
ok('Laufzeit: keine Funktion über Chrome 69 / Safari 15 ohne Ergänzung oder Absicherung', !laufzeit.length, laufzeit);
const s0 = fs.readFileSync(path.join(WWW, 'js', 's0.js'), 'utf8');
ok('s0.js ist ES5 (läuft auch in noch älteren Umgebungen)', (() => { try { espree.parse(s0, { ecmaVersion: 5 }); return true; } catch (e) { return e.message; } })() === true);

// c) Ergänzung ohne die echten Funktionen: gleiches Ergebnis wie mit ihnen
{
  const c = vm.createContext({});
  vm.runInContext(`(function(){
    var weg = [[Object,'fromEntries'],[Object,'hasOwn'],[String.prototype,'matchAll'],[String.prototype,'replaceAll'],[String.prototype,'at'],[Array.prototype,'at'],
      [Array.prototype,'findLast'],[Array.prototype,'findLastIndex'],[Promise,'allSettled']];
    weg.forEach(function(x){ delete x[0][x[1]]; });
    // instabiles Sortieren wie Chrome 69 (gleich Bewertete in umgekehrter Reihenfolge)
    var echt = Array.prototype.sort;
    Object.defineProperty(Array.prototype, 'sort', { configurable: true, writable: true, value: function(cmp){
      var a = []; for (var i = 0; i < this.length; i++) a.push([this[i], i]);
      echt.call(a, function(x, y){ var r = cmp ? cmp(x[0], y[0]) : (String(x[0]) < String(y[0]) ? -1 : String(x[0]) > String(y[0]) ? 1 : 0); return r || y[1] - x[1]; });
      for (var j = 0; j < a.length; j++) this[j] = a[j][0]; return this; } });
    // Intl ohne narrowSymbol wie Chrome 69
    var NFecht = Intl.NumberFormat;
    var NF69 = function NumberFormat(l, o){ if (o && o.currencyDisplay === 'narrowSymbol') throw new RangeError('Value narrowSymbol out of range for numberformat options property currencyDisplay'); return new NFecht(l, o); };
    NF69.prototype = NFecht.prototype; NF69.supportedLocalesOf = NFecht.supportedLocalesOf; Intl.NumberFormat = NF69;
    this.__vorher = { fe: typeof Object.fromEntries, ma: typeof ''.matchAll };
    delete globalThis.globalThis;
  })()`, c);
  const vorher = vm.runInContext('__vorher', c);
  ok('Testumgebung ohne die Funktionen (wie Chrome 69)', vorher.fe === 'undefined' && vorher.ma === 'undefined' && vm.runInContext('typeof globalThis', c) === 'undefined', vorher);
  vm.runInContext(s0, c);
  const probe = `(function(){
    var r = {};
    r.gt = typeof globalThis !== 'undefined' && globalThis === this;
    r.fe = JSON.stringify(Object.fromEntries([['a',1],['b',[2]]])) + JSON.stringify(Object.fromEntries(new Map([['x','y']])));
    r.ho = [Object.hasOwn({a:1},'a'), Object.hasOwn({a:1},'toString')].join();
    r.ma = JSON.stringify(Array.from('a1b22c333'.matchAll(/\\d+/g)).map(function(m){ return [m[0], m.index]; })) + JSON.stringify(Array.from('aXa'.matchAll('a')).map(function(m){ return m.index; }));
    try { 'x'.matchAll(/x/); r.maOhneG = 'kein Fehler'; } catch (e) { r.maOhneG = e instanceof TypeError ? 'TypeError' : 'anderer'; }
    r.ra = ['a.b.c'.replaceAll('.', '-'), 'aaa'.replaceAll('a', '$&$&'), 'x-y-z'.replaceAll(/-/g, '+'), 'a.b'.replaceAll('.', function(t, i){ return '[' + t + i + ']'; }), ''.replaceAll('', '_'), 'ab'.replaceAll('', '_'), 'xay'.replaceAll('a', '[$' + String.fromCharCode(96) + "|$'|$$|$1]"), 'aa'.replaceAll('aa', '-'), 'aaa'.replaceAll('aa', '-')].join('|');
    r.at = [[1,2,3].at(-1), [1,2,3].at(0), [1,2,3].at(5), 'abc'.at(-1), 'abc'.at(1)].join();
    r.fl = [[1,2,3,4].findLast(function(x){ return x % 2; }), [1,2,3,4].findLastIndex(function(x){ return x > 9; })].join();
    var liste = []; for (var i = 0; i < 60; i++) liste.push({ k: i % 3, i: i });
    liste.sort(function(a, b){ return a.k - b.k; });
    r.stabil = liste.every(function(x, j){ return j === 0 || liste[j - 1].k < x.k || liste[j - 1].i < x.i; });
    var u = [3, undefined, 1, , 2]; u.sort(); r.undef = JSON.stringify(u) + u.length + (4 in u);
    r.text = [10, 9, 1, 2].sort().join();
    r.nan = [3, 1, 2].sort(function(){ return NaN; }).join();
    r.feProto = JSON.stringify(Object.keys(Object.fromEntries([['__proto__', 1], ['a', 2]]))) + typeof Object.fromEntries([['__proto__', {}]]).__proto__;
    r.maUnicode = JSON.stringify(Array.from('a\uD83D\uDE00b'.matchAll(/(?:)/gu)).map(function(m){ return m.index; }));
    var nf = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 2 });
    r.nf = nf.format(1234.5) + '|' + (nf instanceof Intl.NumberFormat) + '|' + Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(7) + '|' + typeof Intl.NumberFormat.supportedLocalesOf;
    return r;
  }).call(this)`;
  const mit = vm.runInContext(probe, vm.createContext({}));
  let ohne = {};
  try { ohne = vm.runInContext(probe, c); } catch (e) { ok('Ergänzung: Probe läuft ohne die echten Funktionen', false, e.message); }
  ok('Ergänzung: globalThis', ohne.gt === true, ohne.gt);
  Object.keys(mit).filter((k) => k !== 'gt').forEach((k) => ok('Ergänzung gleich wie echt: ' + k, ohne[k] === mit[k], { echt: mit[k], ergaenzt: ohne[k] }));
  // Betragsformat ohne narrowSymbol: alle Sprachen aus src/fmt.js gleich wie narrowSymbol (Prüferfund PR #359: uk, ro schrieben „EUR“)
  const LOC = Function('return ' + fs.readFileSync(path.join(ROOT, 'src', 'fmt.js'), 'utf8').match(/LOCALE\s*=\s*(\{[\s\S]*?\})/)[1].replace(/\/\/[^\n]*/g, ''))();
  const intlProbe = (loc) => `(function(){ var o = []; [0, 2].forEach(function(c){ var nf = new Intl.NumberFormat(${JSON.stringify(loc)}, { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', minimumFractionDigits: c, maximumFractionDigits: c });
    [0, 7, -1234.5, 1234567.891].forEach(function(x){ o.push(nf.format(x)); o.push(JSON.stringify(nf.formatToParts(x))); }); }); return o.join(' | '); })()`;
  const intlAbw = [];
  Object.entries(LOC).forEach(([k, loc]) => {
    const echt = vm.runInContext(intlProbe(loc), vm.createContext({}));
    let erg; try { erg = vm.runInContext(intlProbe(loc), c); } catch (e) { erg = e.message; }
    if (echt !== erg) intlAbw.push(k + ': ' + erg.slice(0, 80) + ' statt ' + echt.slice(0, 80));
  });
  ok('Ergänzung: Betragsformat ohne narrowSymbol in allen ' + Object.keys(LOC).length + ' Sprachen gleich wie narrowSymbol (format und formatToParts)', Object.keys(LOC).length >= 13 && !intlAbw.length, intlAbw);
  // Promise.allSettled (asynchron)
  try {
    const ps = vm.runInContext('Promise.allSettled([1, Promise.reject(new Error("x")), Promise.resolve(3)]).then(function(r){ return JSON.stringify(r.map(function(e){ return e.status + ":" + (e.value || e.reason.message); })); })', c);
    ps.then((v) => ok('Ergänzung: Promise.allSettled', v === '["fulfilled:1","rejected:x","fulfilled:3"]', v));
  } catch (e) { ok('Ergänzung: Promise.allSettled', false, e.message); }
}
// DOM-Ergänzungen in jsdom (replaceChildren, Blob.text/arrayBuffer)
const domFertig = (async () => {
  const { JSDOM } = require('jsdom');
  const dom = new JSDOM('<!doctype html><div id="d"><b>alt</b>Text</div>', { runScripts: 'outside-only' });
  const w = dom.window;
  delete w.Element.prototype.replaceChildren; delete w.Document.prototype.replaceChildren; delete w.DocumentFragment.prototype.replaceChildren;
  delete w.Blob.prototype.text; delete w.Blob.prototype.arrayBuffer;
  w.eval(s0);
  try { w.eval('var d=document.getElementById("d"); var i=document.createElement("i"); i.textContent="neu"; d.replaceChildren(i, " und ", 5);'); } catch (e) { /* unten rot */ }
  ok('Ergänzung: replaceChildren ersetzt alle Kinder (Knoten und Text)', w.document.getElementById('d').innerHTML === '<i>neu</i> und 5', w.document.getElementById('d').innerHTML);
  try { w.eval('var d=document.getElementById("d"); d.replaceChildren(d.lastChild, d.firstChild);'); } catch (e) { /* unten rot */ }
  ok('Ergänzung: replaceChildren mit eigenen Kindern (umsortieren)', w.document.getElementById('d').innerHTML === ' und 5<i>neu</i>' || w.document.getElementById('d').innerHTML === '5<i>neu</i>', w.document.getElementById('d').innerHTML);
  const t = await Promise.resolve().then(() => w.eval('new Blob(["Grüße €"], { type: "text/plain" }).text()')).catch((e) => e.message);
  const b = await Promise.resolve().then(() => w.eval('new Blob([new Uint8Array([1, 2, 255])]).arrayBuffer()')).catch(() => null);
  ok('Ergänzung: Blob.text (UTF-8) und Blob.arrayBuffer', t === 'Grüße €' && b && b.byteLength === 3 && new Uint8Array(b)[2] === 255, [t, b && b.byteLength]);
})();

// e) CSS-Rückfälle (statisch, gebautes index.html)
const CA = require('../scripts/css-alt.js');
const cssAlles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
const regeln = [];
(function flach(kn, ctx) { kn.forEach((k) => { if (k.typ === 'at') flach(k.kinder, ctx + k.kopf.trim() + '|'); else if (k.typ === 'regel') regeln.push({ ctx, sel: k.sel.trim(), sels: CA.teileOben(k.sel, ',').map((x) => x.trim().replace(/\s+/g, ' ')), ang: CA.angaben(k.body) }); }); })(CA.zerlege(cssAlles), '');
const gatSel = new Set(regeln.filter((r) => /css-ohne-/.test(r.sel)).flatMap((r) => r.sels));
const hatGate = (s, kl, zusatz) => gatSel.has((CA.gate(s, kl) + (zusatz || '')).replace(/\s+/g, ' '));
// Ohne Rückfall erlaubt (bewusst, Begründung): nur Optik oder Verfeinerung, Grundzustand bleibt bedienbar
const OHNE_RUECKFALL = {
  'text-underline-offset': 'Abstand der Unterstreichung (Optik)', 'accent-color': 'Farbe von Haken/Reglern (Optik)', 'backdrop-filter': 'Unschärfe hinter der Leiste (Optik; Hintergrund hat Rückfallfarbe)',
  'content-visibility': 'nur Leistung', 'contain-intrinsic-size': 'nur Leistung (mit content-visibility)', 'text-wrap': 'Zeilenumbruch-Feinschliff (Optik)',
  'color-scheme': 'Farbschema der Bedienelemente (Optik)', 'print-color-adjust': 'nur Druck (-webkit-print-color-adjust vorhanden)', 'appearance': 'mit -webkit-appearance in derselben Regel',
  mask: 'mit -webkit-mask in derselben Regel'
};
// :has() (ab Chrome 105, Safari 15.4) bekommt seit 14.12.2026 einen Rückfall über data-has-N (scripts/css-alt.js, js/s0.js).
// Hier nur Selektoren, für die das nicht geht – je Eintrag Begründung, dass der Grundzustand ohne :has bedienbar bleibt. Derzeit keine.
const HAS_ERLAUBT = [];
const PHYS = { inset: ['top', 'right', 'bottom', 'left'], 'inset-block': ['top', 'bottom'], 'inset-block-start': ['top'], 'inset-block-end': ['bottom'] };
const cssBefunde = [], cssUnbekannt = new Set();
regeln.forEach((r, ri) => {
  if (/css-ohne-/.test(r.sel)) return;
  const wo = r.sel.slice(0, 60);
  const einfach = r.sels.filter((x) => !CA.SEL_NEU.test(x));
  r.ang.forEach((a, ai) => {
    const vorher = r.ang.slice(0, ai).map((x) => x.prop);
    const neuWert = /(^|[^\w-])(?:min|max|clamp)\(|color-mix\(/i.test(a.wert);
    if (PHYS[a.prop]) { if (!PHYS[a.prop].every((x) => vorher.includes(x))) cssBefunde.push(wo + ': ' + a.prop + ' ohne top/right/bottom/left davor'); return; }
    let m = /^(margin|padding|scroll-margin|scroll-padding|border)-(inline|block)$/.exec(a.prop);
    if (m) { if (!vorher.includes(a.prop + '-start') || !vorher.includes(a.prop + '-end')) cssBefunde.push(wo + ': ' + a.prop + ' (Kurzform ab Chrome 87) ohne -start/-end davor'); return; }
    if (/^inset-inline(-start|-end)?$/.test(a.prop) || /^border-(start|end)-(start|end)-radius$/.test(a.prop)) {
      einfach.forEach((x) => { if (!hatGate(x, 'css-ohne-logisch') || !gatSel.has(CA.rtlSel(x).replace(/\s+/g, ' '))) cssBefunde.push(wo + ': ' + a.prop + ' ohne Rückfall-Regeln (css-ohne-logisch, auch Rechts-nach-links)'); });
      return;
    }
    if (a.prop.startsWith('--')) {
      if (neuWert) einfach.forEach((x) => { if (!hatGate(x, /color-mix/i.test(a.wert) ? 'css-ohne-colormix' : 'css-ohne-mathe')) cssBefunde.push(wo + ': Variable ' + a.prop + ' mit neuer Funktion ohne Rückfall-Regel'); });
      return;
    }
    if (neuWert && !vorher.includes(a.prop)) cssBefunde.push(wo + ': ' + a.prop + ': ' + a.wert.slice(0, 40) + ' (min/max/clamp/color-mix) ohne Rückfall davor');
    if (a.prop === 'overflow-wrap' && /anywhere/i.test(a.wert) && !vorher.includes('overflow-wrap')) cssBefunde.push(wo + ': overflow-wrap: anywhere ohne break-word davor');
    if (/^(row-|column-)?gap$/.test(a.prop)) {
      const flex = einfach.filter((x) => !/::|:(?:before|after)\b/i.test(x)).filter((x) => !regeln.some((q) => q.sels.includes(x) && q.ang.some((b) => b.prop === 'display' && /grid/.test(b.wert)) && !regeln.some((q2) => q2.sels.includes(x) && q2.ang.some((b) => b.prop === 'display' && /flex/.test(b.wert)))));
      flex.forEach((x) => { if (!['z', 's', 'u'].some((fg) => hatGate(x, 'css-ohne-flexgap', '[data-fg="' + fg + '"] > * + *') || hatGate(x, 'css-ohne-flexgap', '[data-fg="' + fg + '"] > *'))) cssBefunde.push(wo + ': Flex-gap ohne Rückfall-Regel (' + x + ')'); });
    }
    if (/^(aspect-ratio|translate|rotate|scale|container|container-type|container-name|scrollbar-gutter|inset-area|position-area|anchor-name|field-sizing|interpolate-size|text-decoration-thickness|border-start-start-radius)$/.test(a.prop) || OHNE_RUECKFALL[a.prop]) {
      if (OHNE_RUECKFALL[a.prop]) { if ((a.prop === 'appearance' || a.prop === 'mask') && !r.ang.some((b) => b.prop === '-webkit-' + a.prop)) cssBefunde.push(wo + ': ' + a.prop + ' ohne -webkit-' + a.prop); else cssUnbekannt.add(a.prop); }
      else cssBefunde.push(wo + ': ' + a.prop + ' (über Chrome 69) ohne Rückfall – in scripts/css-alt.js ergänzen oder begründet in OHNE_RUECKFALL');
    }
    if (/\d(?:d|s|l)v[hw]\b|\d(?:r?lh|cap|ic)\b/.test(a.wert)) cssBefunde.push(wo + ': Einheit über Chrome 69 (' + a.wert.slice(0, 30) + ')');
  });
  // Selektoren: :is/:where/:not(a, b)/:focus-visible brauchen eine Rückfall-Regel direkt davor; :has nur aus der Liste
  r.sels.filter((x) => CA.SEL_NEU.test(x)).forEach((x) => {
    const davor = regeln.slice(Math.max(0, ri - 4), ri).filter((q) => q.ctx === r.ctx);
    const hatRueckfall = davor.some((q) => q.sels.length && q.sels.every((y) => !CA.SEL_NEU.test(y)) && JSON.stringify(q.ang) === JSON.stringify(r.ang));
    if (!hatRueckfall && !HAS_ERLAUBT.includes(x)) cssBefunde.push('Selektor ' + x + ' (Regel fiele in Chrome 69 ganz weg) ohne Rückfall-Regel davor' + (/:has\(/.test(x) ? ' – :has(): Grundzustand prüfen und in HAS_ERLAUBT begründen' : ''));
  });
});
if (/@container|@layer|@scope|@starting-style/.test(cssAlles)) cssBefunde.push('At-Regel über Chrome 69 (@container/@layer/@scope/@starting-style)');
ok('CSS: alles über Chrome 69 hat einen Rückfall (' + regeln.length + ' Regeln; ohne Rückfall nur Optik: ' + [...cssUnbekannt].join(', ') + ')', !cssBefunde.length, cssBefunde.slice(0, 12), 'alt-css');
ok('Gegenprobe CSS-Prüfung: Regel ohne Rückfall wird erkannt', (() => { const t = CA.angaben('padding-inline:4px;inset-inline-start:0'); return t.length === 2; })() && CA.umformen('.x{padding-inline:4px}').css.includes('padding-inline-start:4px') && !CA.umformen('.x{color:red}').css.includes('css-ohne'), undefined, 'alt-css');

// d) Browser mit entfernten Funktionen wie Chrome 69: Hauptweg ohne Skriptfehler
const ENTFERNEN = () => {
  const weg = [[Object, 'fromEntries'], [Object, 'hasOwn'], [String.prototype, 'matchAll'], [String.prototype, 'replaceAll'], [String.prototype, 'at'], [Array.prototype, 'at'],
    [Array.prototype, 'findLast'], [Array.prototype, 'findLastIndex'], [Promise, 'allSettled'], [Element.prototype, 'replaceChildren'], [Document.prototype, 'replaceChildren'],
    [DocumentFragment.prototype, 'replaceChildren'], [Blob.prototype, 'text'], [Blob.prototype, 'arrayBuffer'], [window, 'structuredClone'], [window, 'queueMicrotask']];
  weg.forEach((x) => { delete x[0][x[1]]; });
  const echt = Array.prototype.sort;
  Object.defineProperty(Array.prototype, 'sort', { configurable: true, writable: true, value: function (cmp) {
    const a = []; for (let i = 0; i < this.length; i++) a.push([this[i], i]);
    echt.call(a, (x, y) => { const r = cmp ? cmp(x[0], y[0]) : (String(x[0]) < String(y[0]) ? -1 : String(x[0]) > String(y[0]) ? 1 : 0); return r || y[1] - x[1]; });
    for (let j = 0; j < a.length; j++) this[j] = a[j][0]; return this;
  } });
  const NFecht = Intl.NumberFormat;
  const NF69 = function NumberFormat(l, o) { if (o && o.currencyDisplay === 'narrowSymbol') throw new RangeError('Value narrowSymbol out of range for numberformat options property currencyDisplay'); return new NFecht(l, o); };
  NF69.prototype = NFecht.prototype; NF69.supportedLocalesOf = NFecht.supportedLocalesOf; Intl.NumberFormat = NF69;
  delete window.globalThis;
  // Capacitor nachgeahmt wie in test/app-test-pflege.js (native Fassung)
  const store = {};
  const leer = () => Promise.resolve({});
  window.Capacitor = {
    getPlatform: () => 'android',
    isNativePlatform: () => true,
    Plugins: {
      Preferences: {
        get: (o) => Promise.resolve({ value: o.key in store ? store[o.key] : null }),
        set: (o) => { store[o.key] = o.value; return Promise.resolve(); },
        remove: (o) => { delete store[o.key]; return Promise.resolve(); }
      },
      Share: { share: leer }, Clipboard: { write: leer }, Browser: { open: leer },
      Filesystem: { writeFile: (o) => Promise.resolve({ uri: 'file:///cache/' + o.path }), deleteFile: leer }
    }
  };
};
const WWW2 = fs.mkdtempSync(path.join(os.tmpdir(), 'solo-alt-webview-ohne-css-'));
let seiteHtml = null, wwwAktiv = WWW; // Server: gebaute Seite (Teil d) oder angepasste Fassung (f, g)
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.json': 'application/json' };
(async () => {
  await domFertig;
  const server = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html');
    if (u === '/index.html' && seiteHtml) { r.writeHead(200, { 'Content-Type': TYPES['.html'] }); r.end(seiteHtml); return; }
    const f = path.join(wwwAktiv, u);
    if (!f.startsWith(wwwAktiv) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 640 }, locale: 'de-DE' });
    const fehler = [];
    page.on('pageerror', (e) => fehler.push('Skriptfehler: ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/favicon|ERR_FILE_NOT_FOUND|404/.test(m.text())) fehler.push('Konsole: ' + m.text()); });
    await page.addInitScript(ENTFERNEN);
    await page.goto('http://127.0.0.1:' + server.address().port + '/index.html');
    await page.waitForSelector('#appnav', { state: 'attached', timeout: 30000 });
    const umgebung = await page.evaluate(() => ({ gt: typeof globalThis !== 'undefined', fe: typeof Object.fromEntries, rc: typeof Element.prototype.replaceChildren, nf: (() => { try { return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol' }).format(5); } catch (e) { return e.message; } })() }));
    ok('Browser: Ergänzung aktiv trotz entfernter Funktionen', umgebung.gt && umgebung.fe === 'function' && umgebung.rc === 'function' && /5,00\s€/.test(umgebung.nf), umgebung);
    await page.evaluate(() => { const b = document.getElementById('firstOk'); if (b && b.offsetParent !== null) b.click(); });
    await page.evaluate(() => { const b = document.querySelector('#appnav [data-ansicht="start"]'); if (b) b.click(); });
    await page.waitForTimeout(700);
    await page.evaluate(() => document.getElementById('goLeistungen').click());
    await page.waitForFunction(() => !!(document.getElementById('p3') || document.getElementById('p1')), null, { timeout: 10000 });
    await page.evaluate(() => (document.getElementById('p3') || document.getElementById('p1')).click());
    const karten = await page.waitForFunction(() => document.querySelectorAll('#cards article.card:not(.startcard)').length > 0 && /€/.test(document.getElementById('cards').innerText), null, { timeout: 15000 }).then(() => true, () => false);
    ok('Browser: Check mit Beispiel → Ergebnis mit Karten', karten);
    await page.waitForTimeout(2000); // Angaben werden entprellt gespeichert (wie test-weitergabe-rueckweg.js)
    await page.evaluate(() => document.querySelector('#appnav [data-ansicht="ordner"]').click());
    ok('Browser: Mein Ordner geöffnet', await page.waitForFunction(() => { const o = document.getElementById('ordnerHaupt'); return !!(o && o.offsetParent !== null); }, null, { timeout: 8000 }).then(() => true, () => false));
    await page.evaluate(() => { const d = document.getElementById('kwAus'); if (d) { d.open = true; d.dispatchEvent(new Event('toggle')); } });
    ok('Browser: „An meine Beratungsstelle geben“ zeigt den Code', await page.waitForFunction(() => { const c = document.getElementById('kwAusCode'); return !!(c && /^.{4}-.{4}-.{4}$/.test(c.textContent.trim())); }, null, { timeout: 15000 }).then(() => true, () => false));
    ok('Browser: keine Skriptfehler ohne die neuen Funktionen', !fehler.length, fehler.join(' | '));
    await page.close();

    // f) und g): Vergleichs-Build ohne Rückfall-CSS (CSS_ALT=aus); Seiten in moderner und in Chrome-69-Sicht
    execFileSync(process.execPath, [path.join(ROOT, 'scripts', 'build-app.js')], { env: Object.assign({}, process.env, { UMFANG: 'start', APP_WWW: WWW2, CSS_ALT: 'aus' }), stdio: 'pipe' });
    const KLASSEN = 'css-ohne-logisch css-ohne-mathe css-ohne-colormix css-ohne-fv css-ohne-flexgap css-ohne-notkomplex css-ohne-has';
    const ansehen = async (ordner, chrome69, sprache) => {
      let h = fs.readFileSync(path.join(ordner, 'index.html'), 'utf8');
      if (chrome69) h = h.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/g, (m, a, css, z) => a + CA.wieChrome69(css) + z).replace('<html lang="de">', '<html lang="de" class="' + KLASSEN + '">');
      seiteHtml = h; wwwAktiv = ordner;
      const p = await browser.newPage({ viewport: { width: 360, height: 640 }, locale: sprache });
      await p.addInitScript(() => { try { sessionStorage.setItem('lotse.auftakt', '1'); } catch (e) { /* ohne Speicher */ } }); // Auftakt mit Logo blendet über: Bilder wären nicht vergleichbar
      await p.addInitScript(() => { const store = {}; const leer = () => Promise.resolve({}); window.Capacitor = { getPlatform: () => 'android', isNativePlatform: () => true, Plugins: { Preferences: { get: (o) => Promise.resolve({ value: o.key in store ? store[o.key] : null }), set: (o) => { store[o.key] = o.value; return Promise.resolve(); }, remove: (o) => { delete store[o.key]; return Promise.resolve(); } }, Share: { share: leer }, Clipboard: { write: leer }, Browser: { open: leer }, Filesystem: { writeFile: () => Promise.resolve({ uri: 'x' }), deleteFile: leer } } }; });
      await p.goto('http://127.0.0.1:' + server.address().port + '/index.html');
      await p.waitForSelector('#appnav', { state: 'attached', timeout: 30000 });
      await p.evaluate(() => { const b = document.getElementById('firstOk'); if (b && b.offsetParent !== null) b.click(); });
      await p.waitForTimeout(600);
      const erg = {};
      const messen = async (name) => {
        const bild = await p.screenshot();
        const m = await p.evaluate(() => {
          const sicht = (e) => e && e.offsetParent !== null;
          const w = document.querySelector('.werkzeuge'), titel = [...document.querySelectorAll('.ansicht:not([hidden]) .ans-h, .ansicht:not([hidden]) h1')].filter(sicht);
          let ueber = false;
          if (sicht(w)) titel.forEach((t) => { const rg = document.createRange(); rg.selectNodeContents(t); const a = rg.getBoundingClientRect(), c = w.getBoundingClientRect(); if (a.width > 2 && a.right > c.left && a.left < c.right && a.bottom > c.top && a.top < c.bottom) ueber = true; });
          const sh = document.querySelector('.shell'), cs = sh && getComputedStyle(sh), rtl = document.documentElement.dir === 'rtl';
          // Abstände zwischen Kindern von Flex-Zeilen im sichtbaren Bereich (Schlüssel: Pfad im DOM)
          const pfad = (e) => { const t = []; for (; e && e !== document.body; e = e.parentElement) t.push([...e.parentElement.children].indexOf(e)); return t.join('.'); };
          const abst = {};
          document.querySelectorAll('.app *').forEach((e) => {
            if (!sicht(e)) return; const s = getComputedStyle(e); if (!/flex/.test(s.display) || /column/.test(s.flexDirection)) return;
            const k = [...e.children].filter((x) => x.getBoundingClientRect().width > 0).map((x) => x.getBoundingClientRect()).filter((r) => r.top < innerHeight && r.bottom > 0);
            let min = 1e9; for (let i = 1; i < k.length; i++) if (Math.abs(k[i].top - k[i - 1].top) < 4) min = Math.min(min, rtl ? k[i - 1].left - k[i].right : k[i].left - k[i - 1].right);
            if (min < 1e9) abst[pfad(e)] = Math.round(min);
          });
          return { breit: document.documentElement.scrollWidth - innerWidth, rand: cs ? parseFloat(rtl ? cs.paddingRight : cs.paddingLeft) : 0, ueber, abst };
        });
        erg[name] = { bild, m };
      };
      await messen('start');
      await p.evaluate(() => scrollTo(0, 480)); await p.waitForTimeout(300); await messen('kacheln'); await p.evaluate(() => scrollTo(0, 0));
      await p.evaluate(() => document.getElementById('goLeistungen').click()); await p.waitForTimeout(800); await messen('check');
      await p.evaluate(() => (document.getElementById('p3') || document.getElementById('p1')).click()); await p.waitForTimeout(1500); await messen('beispiel');
      await p.evaluate(() => document.querySelector('#appnav [data-ansicht="ordner"]').click()); await p.waitForTimeout(800); await messen('ordner');
      await p.evaluate(() => document.querySelector('#appnav [data-ansicht="einst"]').click()); await p.waitForTimeout(800); await messen('einstellungen');
      await p.close();
      return erg;
    };
    for (const sprache of ['de-DE', 'ar']) {
      const mit = await ansehen(WWW, false, sprache), ohne = await ansehen(WWW2, false, sprache), alt = await ansehen(WWW, true, sprache);
      const ungleich = Object.keys(mit).filter((k) => !mit[k].bild.equals(ohne[k].bild));
      ok('Moderne Darstellung mit und ohne Rückfall-CSS pixelgleich (' + sprache + ', ' + Object.keys(mit).length + ' Seiten)', !ungleich.length, ungleich, 'alt-css');
      const bef = [];
      Object.keys(alt).forEach((k) => {
        const a = alt[k].m, n = mit[k].m;
        if (a.breit > 1) bef.push(k + ': seitliches Scrollen ' + a.breit + ' px');
        if (a.rand < 16) bef.push(k + ': Seitenrand ' + a.rand + ' px');
        if (a.ueber && !n.ueber) bef.push(k + ': Suche/Hilfe verdecken den Titel');
        Object.entries(n.abst).forEach(([pf, v]) => { if (v >= 4 && pf in a.abst && a.abst[pf] < 2) bef.push(k + ': Abstand im Flex-Container ' + pf + ' fehlt (' + a.abst[pf] + ' statt ' + v + ' px)'); });
      });
      ok('Chrome-69-Sicht (' + sprache + '): kein seitliches Scrollen, Rand ≥ 16 px, Titel frei, Flex-Abstände erhalten', !bef.length, bef.slice(0, 10), 'alt-css');
      if (process.env.ALT_BILDER) Object.entries(alt).forEach(([k, v]) => fs.writeFileSync(path.join(process.env.ALT_BILDER, sprache + '-' + k + '-chrome69.png'), v.bild));
    }
  } finally {
    await browser.close(); server.close();
    fs.rmSync(WWW, { recursive: true, force: true }); fs.rmSync(WWW2, { recursive: true, force: true });
  }
  console.log(fails ? `\n${fails} von ${n} FEHLGESCHLAGEN` : `\nAlle ${n} Prüfungen bestanden (ältere WebViews)`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL [alt-webview] Ausnahme ' + (e && e.stack || e)); process.exit(1); });
