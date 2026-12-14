// Fehlerart „zu neue JavaScript-Funktion für ältere WebViews“ (Issue #356, 14.12.2026; Marke [alt-webview]; Katalog pf-alt-webview).
// Anlass: Auf Android 7 und 9 (WebView Chrome 69, android-alt.yml) stürzten Check, Mein Ordner und Weitergabe ab
// („Object.fromEntries is not a function“, „globalThis is not defined“). Kleinste unterstützte Umgebung der Store-App: Chrome 69
// (Android minSdk 24, app/android/variables.gradle; WebView der Emulator-Abbilder API 24/28) und Safari 15 (iOS 15.0, app/ios).
// Baut die ausgelieferte Fassung (SoLo, UMFANG=start) in einen eigenen Ordner und prüft:
//  a) Syntax: kein Sprachmittel über dieser Grenze in den gebauten Dateien (?. ?? &&= Klassenfelder #privat static{} 1_000, Regex-Flag v,
//     Lookbehind – auch in Texten für new RegExp; Safari kennt Lookbehind erst ab 16.4)
//  b) Laufzeit: keine Funktion über der Grenze, die js/s0.js (src/ergaenzung-alt.js) nicht ergänzt; abgesicherte Ausnahmen mit Nachweis
//  c) die Ergänzung selbst: ohne die echten Funktionen gleiches Ergebnis wie mit ihnen (auch stabiles Sortieren)
//  d) im Browser mit entfernten Funktionen und instabilem Sortieren (wie Chrome 69): Start → Check mit Beispiel → Ergebnis → Mein Ordner →
//     „An meine Beratungsstelle geben“ → Code, ohne Skriptfehler
// Aufruf: node test/test-alt-webview.js (Regeltests, braucht app/node_modules und Playwright-Chromium wie test:app)
/* global window, document, Element, Document, DocumentFragment */ // in page.evaluate und addInitScript (Browser)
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
const ok = (name, c, x) => { n++; console.log((c ? 'ok   ' : 'FAIL ') + '[alt-webview] ' + name + (c ? '' : ' ' + (x === undefined ? '' : String(typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 600)))); if (!c) fails++; };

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
  // je Aufruf: in den 200 Zeichen davor „if(navigator.share)“ oder „…&&navigator.share“
  { name: 'navigator.share', re: /\bnavigator\.share\b/, ab: 'Android-WebView nie', abgesichert: (code) => [...code.matchAll(/navigator\.share\(/g)].every((m) => /(?:if\s*\(|&&\s*)navigator\.share\s*\)|typeof navigator\.share/.test(code.slice(Math.max(0, m.index - 200), m.index))) }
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
    var nf = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', minimumFractionDigits: 2 });
    r.nf = nf.format(1234.5) + '|' + (nf instanceof Intl.NumberFormat) + '|' + Intl.NumberFormat('en-GB', { style: 'currency', currency: 'EUR', currencyDisplay: 'narrowSymbol', maximumFractionDigits: 0 }).format(7) + '|' + typeof Intl.NumberFormat.supportedLocalesOf;
    return r;
  }).call(this)`;
  const mit = vm.runInContext(probe, vm.createContext({}));
  let ohne = {};
  try { ohne = vm.runInContext(probe, c); } catch (e) { ok('Ergänzung: Probe läuft ohne die echten Funktionen', false, e.message); }
  ok('Ergänzung: globalThis', ohne.gt === true, ohne.gt);
  Object.keys(mit).filter((k) => k !== 'gt').forEach((k) => ok('Ergänzung gleich wie echt: ' + k, ohne[k] === mit[k], { echt: mit[k], ergaenzt: ohne[k] }));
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
  const t = await Promise.resolve().then(() => w.eval('new Blob(["Grüße €"], { type: "text/plain" }).text()')).catch((e) => e.message);
  const b = await Promise.resolve().then(() => w.eval('new Blob([new Uint8Array([1, 2, 255])]).arrayBuffer()')).catch(() => null);
  ok('Ergänzung: Blob.text (UTF-8) und Blob.arrayBuffer', t === 'Grüße €' && b && b.byteLength === 3 && new Uint8Array(b)[2] === 255, [t, b && b.byteLength]);
})();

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
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.json': 'application/json' };
(async () => {
  await domFertig;
  const server = http.createServer((q, r) => {
    const f = path.join(WWW, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html'));
    if (!f.startsWith(WWW) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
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
    await page.waitForSelector('#appnav', { timeout: 30000 });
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
  } finally {
    await browser.close(); server.close();
    fs.rmSync(WWW, { recursive: true, force: true });
  }
  console.log(fails ? `\n${fails} von ${n} FEHLGESCHLAGEN` : `\nAlle ${n} Prüfungen bestanden (ältere WebViews)`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL [alt-webview] Ausnahme ' + (e && e.stack || e)); process.exit(1); });
