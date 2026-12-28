// Zweites, unabhängiges Kriterium für tools/formular-abhaengig.js: Welche Antworten hat der Rechenteil für einen Eintrag überhaupt gelesen?
// Die Akte wird mit einem Proxy überwacht: jeder gelesene Wert mit Pfad (personen.1.kg.status) und Stelle im Quelltext (Aufrufkette). Legt der Rechenteil einen Eintrag ab (push von { k } bzw. { feld } oder einer Zeile { gruppe, name }),
// sagt der Quelltext (acorn), welche Stellen dafür zählen: die Werte im Aufruf, alle Bedingungen darum herum (if, ?:, &&, frühes return, Schleifen) und die Zuweisungen der dort benutzten Variablen, auf jeder Ebene der Aufrufkette.
// Gelesen an einer solchen Stelle → der Eintrag kann davon abhängen, auch wenn sich in keinem Versuch etwas geändert hat.
// Nicht verfolgt: was das Aufräumen am Anfang verwirft (a = passend(a) …), Werte in Zwischenobjekten über mehrere Funktionen. Das deckt das erste Kriterium (ausprobieren); „unabhängig“ gilt nur, wenn beide es sagen.
'use strict';
const fs = require('fs'), path = require('path'), acorn = require('acorn'), SRC = path.join(__dirname, '..', 'src') + path.sep;
const AKTE = /^(a|akte|alt|e|k|c|x|w)$/; // die ganze Akte oder ein Behälter: Was daraus gelesen wird, steht einzeln mit Pfad im Protokoll
// Ausnahmen, einzeln begründet. Gelesen wird dort immer die ganze Akte, für jeden Eintrag; ohne Ausnahme bliebe auch der eigene Name leer, solange beim Kind etwas fehlt
const AUSNAHMEN = {
  unklar: 'src/personen-stand.js, Sperre vor jedem Antrag: Steht auf einer Karte noch derselbe Mensch? Ist das offen, ist der ganze Antrag gesperrt und es wird nichts eingetragen (Test [paket-teil] „offene Personenfrage sperrt alles“)',
  passend: 'src/personen-stand.js und Rechenteile: verwirft Angaben einer anderen Person. Ändert sich dadurch ein Eintrag, zeigt es das Ausprobieren (erstes Kriterium)',
  aktuell: 'Rechenteile: verwirft Veraltetes am Monatswechsel; was „Stimmt das noch?“ ändert, rechnet src/formulare-paket.js mit der einzig möglichen Antwort selbst aus', art: 'src/wohngeld-antrag.js: Mietzuschuss oder Lastenzuschuss, also welches Formular. Ob es dieses Formular bleibt, steht unter „#“; ist das offen, wird ohnehin nichts eingetragen (Test „E3“)', gueltige: 'wie passend und aktuell', sauber: 'src/akte-anlagen.js, wie passend'
};
let an = null; // { liest: [], legt: [], nr }

// ---------- Quelltext ----------
const baeume = {};
function baum(f) {
  if (baeume[f]) return baeume[f]; const text = fs.readFileSync(f, 'utf8'), zeilen = [0]; for (let i = 0; i < text.length; i++) if (text[i] === '\n') zeilen.push(i + 1);
  const wurzel = acorn.parse(text, { ecmaVersion: 2020, sourceType: 'script', allowHashBang: true }), aufrufe = []; (function lauf(n, p) { n.eltern = p; if (n.type === 'CallExpression' || n.type === 'NewExpression') aufrufe.push(n); Object.keys(n).forEach((k) => { if (k === 'eltern') return; const v = n[k]; if (Array.isArray(v)) v.forEach((y) => y && y.type && lauf(y, n)); else if (v && v.type) lauf(v, n); }); })(wurzel, null);
  return (baeume[f] = { wurzel, aufrufe, ort: (z, s) => zeilen[z - 1] + s - 1 });
}
const istFn = (n) => /Function/.test(n.type), fnVon = (n) => { let p = n.eltern; while (p && !istFn(p)) p = p.eltern; return p; };
function namen(n, aus) { // benutzte Variablen, ohne Eigenschaftsnamen und ohne innere Funktionen
  if (!n || istFn(n)) return aus; if (n.type === 'Identifier') { aus.add(n.name); return aus; } if (n.type === 'MemberExpression') { namen(n.object, aus); if (n.computed) namen(n.property, aus); return aus; } if (n.type === 'Property') { if (n.computed) namen(n.key, aus); return namen(n.value, aus); }
  Object.keys(n).forEach((k) => { if (k === 'eltern') return; const v = n[k]; if (Array.isArray(v)) v.forEach((y) => y && y.type && namen(y, aus)); else if (v && v.type) namen(v, aus); }); return aus;
}
const endet = (n) => !!n && (/^(Return|Throw|Continue|Break)Statement$/.test(n.type) || (n.type === 'BlockStatement' && n.body.some(endet)) || (n.type === 'IfStatement' && (endet(n.consequent) || endet(n.alternate))));
// Bedingungen, unter denen n ausgeführt wird, innerhalb der eigenen Funktion
function bedingungen(n) {
  const l = []; let k = n, p = n.eltern; while (p && !istFn(k)) {
    if (p.type === 'IfStatement' && k !== p.test) l.push(p.test); else if (p.type === 'ConditionalExpression' && k !== p.test) l.push(p.test); else if (p.type === 'LogicalExpression' && k === p.right) l.push(p.left); else if (/^(For|While|DoWhile)/.test(p.type)) [p.test, p.init, p.right].forEach((y) => { if (y && y !== k) l.push(y); }); else if (p.type === 'SwitchCase') { if (p.test) l.push(p.test); } else if (p.type === 'SwitchStatement') l.push(p.discriminant);
    if (p.type === 'BlockStatement' || p.type === 'Program') p.body.some((s) => { if (s === k) return true; if (s.type === 'IfStatement' && (endet(s.consequent) || endet(s.alternate))) l.push(s.test); return false; }); k = p; p = p.eltern;
  } return l;
}
const zuweisungen = new Map();
function setzt(fn, name) { // Stellen in dieser Funktion (ohne innere), die der Variablen etwas geben
  let m = zuweisungen.get(fn); if (!m) { m = {}; zuweisungen.set(fn, m); const dazu = (x, n) => { let b = x; while (b && b.type === 'MemberExpression') b = b.object; if (b && b.type === 'Identifier') (m[b.name] = m[b.name] || []).push(n); };
    (function lauf(n) { if (n.type === 'VariableDeclarator' && n.init) dazu(n.id, n.init); else if (n.type === 'AssignmentExpression') dazu(n.left, n.right); else if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && /^(push|unshift|concat|splice)$/.test(n.callee.property.name)) n.arguments.forEach((y) => dazu(n.callee.object, y)); Object.keys(n).forEach((k) => { if (k === 'eltern') return; const v = n[k]; if (Array.isArray(v)) v.forEach((y) => y && y.type && lauf(y)); else if (v && v.type) lauf(v); }); })(fn.body || fn); }
  return m[name] || [];
}
// Aufrufkette eines Eintrags (außen zuerst) → je Ebene die zählenden Bereiche [von, bis]
const scheiben = new Map();
function scheibe(kette) {
  const key = kette.map((f) => f.id).join('|'); if (scheiben.has(key)) return scheiben.get(key); const aus = kette.map(() => []); let offen = new Set();
  for (let i = kette.length - 1; i >= 0; i--) {
    const f = kette[i], B = baum(f.datei), c = B.aufrufe.filter((y) => f.pos >= y.callee.start && f.pos <= y.callee.end).sort((x, y) => (x.end - x.start) - (y.end - y.start))[0]; if (!c) { aus[i].push([0, 1e9]); offen = new Set(); continue; } // unbekannte Stelle: alles zählt
    const fn = fnVon(c) || B.wurzel, wege = bedingungen(c).concat(c.arguments.filter((y) => !istFn(y)), c.callee.type === 'MemberExpression' ? [c.callee.object] : []), da = new Set(), weiter = new Set(); const nehme = (n) => { aus[i].push([n.start, n.end]); namen(n, offen); };
    wege.forEach(nehme); let neu = true; while (neu) { neu = false; [...offen].forEach((v) => { if (da.has(v)) return; da.add(v); neu = true; if (AKTE.test(v)) return; const l = setzt(fn, v); if (!l.length) { weiter.add(v); return; } l.forEach((n) => { nehme(n); bedingungen(n).forEach(nehme); }); }); }
    offen = weiter;
  }
  scheiben.set(key, aus); return aus;
}

// ---------- Überwachen ----------
const fertig = new Map();
function kette() { // außen zuerst, nur Dateien aus src/
  const alt = Error.prepareStackTrace, lim = Error.stackTraceLimit; Error.stackTraceLimit = 60; Error.prepareStackTrace = (_, l) => l; const s = new Error().stack; Error.prepareStackTrace = alt; Error.stackTraceLimit = lim; const aus = [];
  for (let i = s.length - 1; i >= 0; i--) { const d = s[i].getFileName(); if (!d || d.slice(0, SRC.length) !== SRC || /formulare-paket\.js$/.test(d)) continue; const id = d + ':' + s[i].getLineNumber() + ':' + s[i].getColumnNumber(); let f = fertig.get(id); if (!f) { f = { id, fn: String(s[i].getFunctionName() || '').split('.').pop(), datei: d, pos: baum(d).ort(s[i].getLineNumber(), s[i].getColumnNumber()) }; fertig.set(id, f); } aus.push(f); }
  return aus;
}
const roh = new WeakMap(), huellen = new WeakMap(); let schleifen = [], schleifeNr = 0, wartet = null;
function merke(pfad) { if (!an) return; leeren(); const k = kette(); if (k.some((f) => AUSNAHMEN[f.fn])) return; an.liest.push({ pfad, marke: an.marke, kette: k, runde: schleifen.slice() }); }
function leeren() { if (!wartet) return; const w = wartet; wartet = null; blaetter(w.o, w.pfad, (p) => an.liest.push({ pfad: p, marke: an.marke, kette: w.kette, runde: w.runde })); }
function blaetter(o, pfad, f) { if (o && typeof o === 'object') Object.keys(o).forEach((k) => blaetter(o[k], pfad ? pfad + '.' + k : k, f)); else f(pfad); }
const pur = (v) => (v && typeof v === 'object' && roh.has(v) ? roh.get(v).o : v);
function huelle(o, pfad) {
  if (!o || typeof o !== 'object') return o; if (roh.has(o)) return o; if (huellen.has(o)) return huellen.get(o);
  const p = new Proxy(o, { get(t, k, r) { const v = t[k]; if (typeof k === 'symbol' || typeof v === 'function') return v; const w = pfad ? pfad + '.' + k : k; if (v && typeof v === 'object') return huelle(v, w); merke(w); return v; }, set(t, k, v) { t[k] = pur(v); return true; }, ownKeys(t) { merke((pfad ? pfad + '.' : '') + '*'); return Reflect.ownKeys(t); }, has(t, k) { if (typeof k !== 'symbol') merke(pfad ? pfad + '.' + k : k); return k in t; } });
  roh.set(p, { o, pfad }); huellen.set(o, p); return p;
}
const ARR = ['forEach', 'map', 'filter', 'some', 'every', 'reduce', 'find', 'findIndex'];
// tun() mit überwachter Akte ausführen → { liest, legt }
function ueberwacht(e, tun) {
  const A = Array.prototype, alt = {}, P = JSON.parse, S = JSON.stringify; an = { liest: [], legt: [], marke: null }; schleifen = []; wartet = null;
  ARR.forEach((m) => { alt[m] = A[m]; Object.defineProperty(A, m, { configurable: true, writable: true, value: function (f, ...r) { if (!an || typeof f !== 'function') return alt[m].call(this, f, ...r); const L = ++schleifeNr; let i = 0; return alt[m].call(this, function (...x) { schleifen.push(L * 1e4 + i++); try { return f.apply(this, x); } finally { schleifen.length--; } }, ...r); } }); });
  alt.push = A.push; Object.defineProperty(A, 'push', { configurable: true, writable: true, value: function (...x) { const y = x[0]; if (an && x.length === 1 && y && typeof y === 'object' && !roh.has(y) && (typeof y.k === 'string' || typeof y.feld === 'string' || typeof y.vordruck === 'string' || (typeof y.gruppe === 'string' && typeof y.name === 'string'))) { const l = an; leeren(); l.legt[l.legt.length] = { was: y, marke: l.marke, kette: kette(), runde: schleifen.slice(), bis: l.liest.length }; } return alt.push.apply(this, x); } });
  // Kopieren der Akte bleibt überwacht; wird der Text nicht gleich wieder gelesen (Vergleich), zählt alles darin als gelesen
  JSON.stringify = function (o, ...r) { if (!an || !roh.has(o)) return S.call(JSON, o, ...r); leeren(); const z = roh.get(o), s = S.call(JSON, z.o, ...r); wartet = { s, o: z.o, pfad: z.pfad, kette: kette(), runde: schleifen.slice() }; return s; };
  JSON.parse = function (s, ...r) { const v = P.call(JSON, s, ...r); if (an && wartet && wartet.s === s) { const w = wartet; wartet = null; return huelle(v, w.pfad); } return v; };
  try { tun(Object.assign({}, e, { a: huelle(P.call(JSON, S.call(JSON, e.a)), ''), privat: e.privat ? huelle(P.call(JSON, S.call(JSON, e.privat)), 'privat') : e.privat }), (m) => { leeren(); an.marke = m; }); leeren(); return an; } finally { an = null; ARR.forEach((m) => { Object.defineProperty(A, m, { configurable: true, writable: true, value: alt[m] }); }); Object.defineProperty(A, 'push', { configurable: true, writable: true, value: alt.push }); JSON.parse = P; JSON.stringify = S; }
}
// Je abgelegtem Eintrag: Pfade, von denen er abhängen kann
function auswerten(r) {
  return r.legt.map((g) => {
    const B = scheibe(g.kette), pfade = new Map(); for (let n = 0; n < g.bis; n++) { const l = r.liest[n]; if (l.marke !== g.marke || pfade.has(l.pfad)) continue; let i = 0; while (i < l.kette.length && i < g.kette.length && l.kette[i] === g.kette[i]) i++; if (i >= g.kette.length || i >= l.kette.length || l.kette[i].datei !== g.kette[i].datei) continue;
      if (l.runde.some((s, j) => g.runde[j] !== undefined && s !== g.runde[j] && Math.floor(s / 1e4) === Math.floor(g.runde[j] / 1e4))) continue; // anderer Durchgang derselben Schleife
      const pos = l.kette[i].pos; if (B[i].some((b) => pos >= b[0] && pos <= b[1])) pfade.set(l.pfad, l.kette.slice(-3).map((f) => f.fn || '·').join('>')); }
    return { was: g.was, marke: g.marke, pfade };
  });
}
// Welche Pfade hat eine Antwort geändert? (mit Länge der Listen)
function geaendert(vor, nach) {
  const aus = []; (function lauf(a, b, p) { if (a === b) return; const oa = a && typeof a === 'object', ob = b && typeof b === 'object'; if (!oa && !ob) { aus.push(p); return; } if ((!oa || !ob) && !(a === undefined && ob && !Array.isArray(b))) aus.push(p); /* neuer Behälter: Es zählen die einzelnen Werte darin */ if ((Array.isArray(a) ? a.length : -1) !== (Array.isArray(b) ? b.length : -1)) aus.push(p + '.length'); new Set(Object.keys(oa ? a : {}).concat(Object.keys(ob ? b : {}))).forEach((k) => { if (!oa || !(k in a) || !ob || !(k in b)) aus.push((p ? p + '.' : '') + '*'); lauf(oa ? a[k] : undefined, ob ? b[k] : undefined, p ? p + '.' + k : k); }); })(vor, nach, ''); return aus;
}
module.exports = { AUSNAHMEN, ueberwacht, auswerten, geaendert };
