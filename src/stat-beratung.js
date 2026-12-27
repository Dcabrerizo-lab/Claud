// „Beratung abschließen“ und Auswertung der Beratungen (Auftrag David 25.12.2026: Themen, Dauer der einzelnen Beratung, Alter, anpassbar). Teil der Statistik (src/statistik.js),
// also nur im Beratungsmodus mit gültiger Lizenz und nur, wenn die Stelle die Statistik eingeschaltet hat. Nicht in SoLo Pflege & Rente. Texte nur deutsch (wie Übersicht und Dateien).
// - Je Beratung eine Zeile { m: 'JJJJ-MM', t: [Themen], d: Minuten auf 5 (0 = keine Angabe), a: Altersgruppe, p: Art }. Kein Name, keine Fallkennung, kein Tag, keine Uhrzeit, kein
//   Freitext. Die Zeilen liegen nach Inhalt sortiert (keine Reihenfolge der Beratungen), im Tresor neben den Monatssummen. Korrigieren und löschen geht jederzeit.
// - An die Leitung gehen nur Summen: Monate mit weniger als 3 Beratungen nur als Anzahl, ihre Aufteilung höchstens als Jahressumme. Keine Kreuztabelle, keine Auswertung je Fachkraft.
// - Angezeigt und ausgegeben: 1 und 2 als „unter 3“; ließe sich der Wert aus der Gesamtzahl zurückrechnen, steht zusätzlich ein zweiter Wert nur als „mindestens 3“ (schutz()).
// - Vorschläge (Themen aus dem Fall, gemessene Zeit, Alter) sind sichtbar und änderbar; gezählt wird erst mit dem Knopf. „Nicht zählen“ geht immer.
// Tests: test/test-stat-beratung.js [stat-beratung], test/test-stat-beratung-dom.js [stat-beratung-dom].
/* global Fallzeit, Navigation */
var StatBeratung = (function () {
  'use strict';
  var FORMAT_THEMEN = 'solo-statistik-themen', MAX_ZEILEN = 20000, MAX_EIGEN = 40, MAX_NAME = 40, MAX_MIN = 600, KLEIN = 3;
  var THEMEN = { jc: 'Grundsicherungsgeld (Jobcenter)', sh: 'Sozialhilfe und Grundsicherung im Alter', wo: 'Wohngeld und Wohnen', fa: 'Familie und Kinder', pf: 'Pflege', be: 'Behinderung', ge: 'Krankheit und Gesundheit',
    re: 'Rente', ar: 'Arbeit und Arbeitslosigkeit', au: 'Ausbildung und Studium', rf: 'Rundfunkbeitrag', br: 'Brief oder Bescheid', an: 'Antrag', wi: 'Widerspruch', so: 'Sonstiges' };
  var ALTER = { u18: 'unter 18 Jahre', a18: '18 bis 24 Jahre', a25: '25 bis 39 Jahre', a40: '40 bis 64 Jahre', a65: 'ab 65 Jahre' };
  var ART = { p: 'persönlich', t: 'Telefon', o: 'online' };
  var BAND = { k: 'bis 15 Minuten', m: '20 bis 30 Minuten', l: '35 bis 60 Minuten', x: 'über 60 Minuten' };
  var FELDER = { themen: 'Themen', dauer: 'Dauer', alter: 'Alter', art: 'Art der Beratung' };
  var DAUERN = [15, 30, 45, 60, 90];
  // Was im Fall benutzt wurde → Thema. Jede Leistung aus src/rules.js und jeder Antrag des Antragswegs braucht einen Eintrag (Wächter [stat-beratung])
  var LEISTUNG = { wohngeld: 'wo', wbs: 'wo', ggeld: 'jc', wba: 'jc', anlagen: 'jc', vaem: 'jc', beratungshilfe: 'so', pkh: 'so', rundfunk: 'rf', kindergeld: 'fa', kiz: 'fa', kizkurz: 'fa', but: 'fa', uvg: 'fa', elterngeld: 'fa', mutter: 'fa', kkg: 'fa', kgBeh: 'fa', gsa: 'sh', hlu: 'sh', asylblg: 'so', bafoeg: 'au', bab: 'au',
    pflege: 'pf', pflegeplus: 'pf', hzp: 'pf', lpg: 'pf', alg1: 'ar', krankengeld: 'ge', zuzahl: 'ge', emrente: 're', srente: 're', eingl: 'be', pausch: 'be', ausweis: 'be', blindengeld: 'be', blh: 'be', arbeit: 'be' };
  var BRIEF = { jc: ['jc', 'br'], sa: ['sh', 'br'], wg: ['wo', 'br'], fk: ['fa', 'br'], pk: ['pf', 'br'], vm: ['wo', 'br'], an: ['br'], af: ['an'], rv: ['re', 'br'], va: ['be', 'br'], kk: ['ge', 'br'] };
  var WIDER = { bs: ['jc', 'wi'], ga: ['sh', 'wi'], wg: ['wo', 'wi'], kz: ['fa', 'wi'], pf: ['pf', 'wi'] };
  var MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  var RE_MONAT = /^\d{4}-(0[1-9]|1[0-2])$/, RE_EIGEN = /^x[0-9a-f]{6}$/;

  function hat(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function istObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  function nur(o, ks) { return istObj(o) && Object.keys(o).every(function (k) { return ks.indexOf(k) >= 0; }); }
  function kopie(o) { return JSON.parse(JSON.stringify(o)); }
  function ganz(n, max) { return typeof n === 'number' && n === Math.floor(n) && n >= 0 && n <= max; }
  function name(s) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME).trim(); }
  function thema(c) { return typeof c === 'string' && (hat(THEMEN, c) || RE_EIGEN.test(c)); }
  function runden(min) { min = Number(min); return min > 0 ? Math.min(MAX_MIN, Math.max(5, Math.round(min / 5) * 5)) : 0; }
  function gruppe(alter) { return !(alter >= 0 && alter < 130) ? '' : alter < 18 ? 'u18' : alter < 25 ? 'a18' : alter < 40 ? 'a25' : alter < 65 ? 'a40' : 'a65'; }
  function band(d) { return d <= 15 ? 'k' : d <= 30 ? 'm' : d <= 60 ? 'l' : 'x'; }

  // ---------- Prüfen (streng: alles Fremde wird abgewiesen) ----------
  function zeile(z) {
    if (!nur(z, ['m', 't', 'd', 'a', 'p']) || !RE_MONAT.test(z.m) || !Array.isArray(z.t) || z.t.length > 60 || !z.t.every(thema) || !ganz(z.d, MAX_MIN) || z.d % 5 || !(z.a === '' || hat(ALTER, z.a)) || !(z.p === '' || hat(ART, z.p))) return null;
    return { m: z.m, t: z.t.filter(function (x, i) { return z.t.indexOf(x) === i; }).sort(), d: z.d, a: z.a, p: z.p };
  }
  function schluessel(z) { return z.m + '|' + z.t.join(',') + '|' + ('00' + z.d).slice(-3) + '|' + z.a + '|' + z.p; }
  function sortiert(l) { return l.map(function (z) { return [schluessel(z), z]; }).sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0; }).map(function (x) { return x[1]; }); }
  function zeilen(b) { if (!Array.isArray(b) || b.length > MAX_ZEILEN) return null; var l = b.map(zeile); return l.every(Boolean) ? sortiert(l) : null; }
  // Anpassung der Stelle: { eigen: [{ id, n }], name: { Code: neuer Name }, weg: [ausgeblendete Themen], aus: [abgeschaltete Angaben] }
  function anpassung(t) {
    if (!nur(t, ['eigen', 'name', 'weg', 'aus'])) return null;
    var e = t.eigen || [], n = t.name || {}, w = t.weg || [], a = t.aus || [], gut = function (x) { return typeof x === 'string' && x !== '' && x === name(x); };
    if (!Array.isArray(e) || e.length > MAX_EIGEN || !e.every(function (x) { return nur(x, ['id', 'n']) && RE_EIGEN.test(x.id) && gut(x.n); })) return null;
    if (!istObj(n) || !Object.keys(n).every(function (k) { return hat(THEMEN, k) && gut(n[k]); })) return null;
    if (!Array.isArray(w) || w.length > 60 || !w.every(thema) || !Array.isArray(a) || a.length > 4 || !a.every(function (x) { return typeof x === 'string' && hat(FELDER, x); })) return null;
    return { eigen: e.map(function (x) { return { id: x.id, n: x.n }; }), name: kopie(n), weg: w.slice(), aus: a.slice() };
  }
  function themen(t) { t = anpassung(t || {}) || anpassung({}); return Object.keys(THEMEN).map(function (k) { return { id: k, n: t.name[k] || THEMEN[k], da: t.weg.indexOf(k) < 0 }; }).concat(t.eigen.map(function (x) { return { id: x.id, n: x.n, da: t.weg.indexOf(x.id) < 0 }; })); }
  function themaName(t, c, tn) { var x = themen(t).filter(function (y) { return y.id === c; })[0]; return x ? x.n : (tn && tn[c]) || 'Früheres Thema'; }

  // ---------- Themenliste als Datei ----------
  function themenDatei(t) { return JSON.stringify({ format: FORMAT_THEMEN, v: 1, t: anpassung(t || {}) || anpassung({}) }); }
  function ausThemenDatei(text) {
    var o; if (typeof text !== 'string' || text.length > 64 * 1024) return null; try { o = JSON.parse(text.replace(/^\ufeff/, '')); } catch (e) { return null; }
    return nur(o, ['format', 'v', 't']) && o.format === FORMAT_THEMEN && o.v === 1 ? anpassung(o.t) : null;
  }
  // Eingelesene Liste gilt; eigene Themen von hier, die dort fehlen, bleiben ausgeblendet erhalten (schon gezählte Beratungen brauchen ihren Namen). Gleicher Name: die Kennung der Liste gilt, umbuchen() ändert die Zeilen
  function uebernehmen(alt, neu) {
    alt = anpassung(alt || {}) || anpassung({}); neu = kopie(neu); var um = {};
    alt.eigen.forEach(function (x) {
      if (neu.eigen.some(function (y) { return y.id === x.id; })) return;
      var g = neu.eigen.filter(function (y) { return y.n.toLowerCase() === x.n.toLowerCase(); })[0];
      if (g) um[x.id] = g.id; else if (neu.eigen.length < MAX_EIGEN) { neu.eigen.push(x); neu.weg.push(x.id); }
    });
    return { t: neu, um: um };
  }

  // ---------- Summen ----------
  function leereSumme() { return { n: 0, dn: 0, d: 0, db: {}, t: {}, a: {}, p: {} }; }
  function plus(o, k, n) { o[k] = (o[k] || 0) + n; }
  function dazu(s, z) { s.n++; if (z.d) { s.dn++; s.d += z.d; plus(s.db, band(z.d), 1); } z.t.forEach(function (c) { plus(s.t, c, 1); }); if (z.a) plus(s.a, z.a, 1); if (z.p) plus(s.p, z.p, 1); }
  // leitung: Fassung für die Datei. Monat mit 1 oder 2 Beratungen: nur die Anzahl; ihre Aufteilung geht in die Jahressumme 'JJJJ' (r = Zahl dieser Beratungen), wenn dort mindestens 3 zusammenkommen
  function summen(b, leitung) {
    var s = {}, rest = {}, klein = {};
    b.forEach(function (z) { dazu(s[z.m] = s[z.m] || leereSumme(), z); });
    if (!leitung) return s;
    var ohneDauer = function (x) { if (x.dn < KLEIN) { delete x.dn; delete x.d; delete x.db; } return x; };
    Object.keys(s).forEach(function (m) { if (s[m].n < KLEIN) { klein[m] = true; s[m] = { n: s[m].n }; } else ohneDauer(s[m]); });
    b.forEach(function (z) { if (klein[z.m]) dazu(rest[z.m.slice(0, 4)] = rest[z.m.slice(0, 4)] || leereSumme(), z); });
    Object.keys(rest).forEach(function (j) { var r = rest[j]; if (r.n < KLEIN) return; r.r = r.n; delete r.n; s[j] = ohneDauer(r); });
    return s;
  }
  function eigeneNamen(b, t) { var o = {}; b.forEach(function (z) { z.t.forEach(function (c) { if (RE_EIGEN.test(c)) o[c] = themaName(t, c); }); }); return o; }
  // Teil „Beratungen“ einer Datei für die Leitung prüfen → { s, tn } oder null
  function dateiOk(s, tn) {
    if (!istObj(s) || !istObj(tn) || Object.keys(s).length > 300 || Object.keys(tn).length > 200) return null;
    if (!Object.keys(tn).every(function (k) { return RE_EIGEN.test(k) && typeof tn[k] === 'string' && tn[k] && tn[k] === name(tn[k]); })) return null;
    var M = 1000000, zahlen = function (o, ok) { return istObj(o) && Object.keys(o).every(function (k) { return ok(k) && ganz(o[k], M) && o[k] > 0; }); };
    var gut = Object.keys(s).every(function (k) {
      var x = s[k], monat = RE_MONAT.test(k); if (!monat && !/^\d{4}$/.test(k)) return false;
      if (!nur(x, [monat ? 'n' : 'r', 'dn', 'd', 'db', 't', 'a', 'p'])) return false;
      var n = monat ? x.n : x.r; if (!ganz(n, M) || n < 1) return false;
      if (Object.keys(x).length === 1) return monat; if (n < KLEIN) return false;
      return zahlen(x.t, function (c) { return hat(THEMEN, c) || hat(tn, c); }) && zahlen(x.a, function (c) { return hat(ALTER, c); }) && zahlen(x.p, function (c) { return hat(ART, c); }) &&
        (x.dn === undefined ? x.d === undefined && x.db === undefined : ganz(x.dn, n) && x.dn >= KLEIN && ganz(x.d, M * MAX_MIN) && zahlen(x.db, function (c) { return hat(BAND, c); }));
    });
    return gut ? { s: kopie(s), tn: kopie(tn) } : null;
  }

  // ---------- Zeitraum: { jahr, id: 'j' | 'q1'…'q4' | '01'…'12' } ----------
  function zeitraum(jahr, id) {
    var q = /^q([1-4])$/.exec(id || ''), mo = /^(0[1-9]|1[0-2])$/.test(id || '') ? +id : 0, l = [], i;
    for (i = 1; i <= 12; i++) if (mo ? i === mo : q ? Math.ceil(i / 3) === +q[1] : true) l.push(i);
    return { jahr: String(jahr), id: mo ? id : q ? id : 'j', monate: l, ganz: l.length === 12, text: mo ? MONATE[mo - 1] + ' ' + jahr : q ? q[1] + '. Quartal ' + jahr : 'Jahr ' + jahr, kurz: mo ? jahr + '-' + id : q ? jahr + ' Q' + q[1] : String(jahr) };
  }
  // quellen: [{ s, tn }]; t: Anpassung dieses Geräts (Namen der Themen)
  function auswerten(quellen, t, z) {
    var e = leereSumme(); e.ohne = 0; e.themen = {}; e.monate = z.monate.map(function () { return 0; });
    var teil = function (x, tn) {
      ['db', 'a', 'p'].forEach(function (k) { Object.keys(x[k] || {}).forEach(function (c) { plus(e[k], c, x[k][c]); }); }); e.dn += x.dn || 0; e.d += x.d || 0;
      Object.keys(x.t || {}).forEach(function (c) { var n = themaName(t, c, tn), k = n.toLowerCase(); e.themen[k] = e.themen[k] || { n: n, w: 0 }; e.themen[k].w += x.t[c]; });
    };
    quellen.forEach(function (q) {
      z.monate.forEach(function (mo, i) { var x = q.s[z.jahr + '-' + (mo < 10 ? '0' : '') + mo]; if (!x) return; e.n += x.n; e.monate[i] += x.n; if (x.t) teil(x, q.tn); else e.ohne += x.n; });
      if (z.ganz && q.s[z.jahr]) { teil(q.s[z.jahr], q.tn); e.ohne -= q.s[z.jahr].r; }
    });
    return e;
  }
  // Anzeige einer Aufteilung, deren Summe bekannt ist. Kleine Werte „unter 3“; wäre ihr genauer Wert aus der Summe ableitbar, wird der kleinste passende andere Wert zu „mindestens 3“; gibt es keinen, entfällt die Aufteilung (summeZu)
  function schutz(w) {
    var klein = w.filter(function (x) { return x > 0 && x < KLEIN; }), k = klein.length, h = klein.reduce(function (a, b) { return a + b; }, 0), partner = -1;
    if (k && (h === k || h === 2 * k)) w.forEach(function (x, i) { if (x >= (h === k ? 4 : 3) && (partner < 0 || x < w[partner])) partner = i; });
    return { texte: w.map(function (x, i) { return i === partner ? 'mindestens 3' : x > 0 && x < KLEIN ? 'unter 3' : String(x); }), balken: w.map(function (x, i) { return i === partner ? KLEIN : x > 0 && x < KLEIN ? 1 : x; }), summeZu: !!k && (h === k || h === 2 * k) && partner < 0 };
  }
  var MINDESTENS = '„mindestens 3“: Der genaue Wert steht nicht da, weil sich sonst eine Zahl „unter 3“ ausrechnen ließe.', PRUEFEN = 'Kleine Zahlen vor der Weitergabe nach außen prüfen.';
  function dauerText(min) { var h = Math.floor(min / 60), m = min % 60; return h ? h + ' Std.' + (m ? ' ' + m + ' Min.' : '') : m + ' Min.'; }
  // → [{ titel, zeilen: [{ n, text, w }], hinweis }]; w = Länge des Balkens (nie genauer als der Text), ohne w kein Balken
  function teile(e, z, t) {
    var aus = (anpassung(t || {}) || { aus: [] }).aus, l = [], mit = e.n - e.ohne;
    if (!e.n) return l;
    var liste = function (titel, paare, hinweis) { var p = paare.filter(function (x) { return x[1] > 0; }), s = schutz(p.map(function (x) { return x[1]; })); l.push(s.summeZu ? { titel: titel, hinweis: 'Zu wenige Beratungen, um das aufzuteilen.', zeilen: [] } : { titel: titel, hinweis: ((s.texte.indexOf('mindestens 3') >= 0 ? MINDESTENS + ' ' : '') + (hinweis || '')).trim(), zeilen: p.map(function (x, i) { return { n: x[0], text: s.texte[i], w: s.balken[i] }; }) }); };
    var fest = function (o, k) { var p = Object.keys(o).map(function (c) { return [o[c], e[k][c] || 0]; }), r = mit - p.reduce(function (a, x) { return a + x[1]; }, 0); return p.concat([['keine Angabe', r]]); };
    var hinweis = e.ohne ? 'Ohne Beratungen aus Monaten, in denen ein Gerät weniger als 3 gezählt hat.' : '';
    if (z.monate.length > 1) liste('Beratungen je Monat', z.monate.map(function (mo, i) { return [MONATE[mo - 1], e.monate[i]]; }));
    if (mit > 0) {
      if (aus.indexOf('themen') < 0 || Object.keys(e.themen).length) l.push({ titel: 'Themen', hinweis: ('Eine Beratung kann mehrere Themen haben. ' + hinweis).trim(), zeilen: Object.keys(e.themen).map(function (k) { return e.themen[k]; }).sort(function (a, b) { return Math.max(b.w, 2) - Math.max(a.w, 2) || a.n.localeCompare(b.n, 'de'); }).map(function (x) { return { n: x.n, text: x.w < KLEIN ? 'unter 3' : String(x.w), w: x.w < KLEIN ? 1 : x.w }; }) });
      [['alter', 'Alter der ratsuchenden Person', ALTER, 'a'], ['dauer', 'Dauer der einzelnen Beratung', BAND, 'db'], ['art', 'Art der Beratung', ART, 'p']].forEach(function (x) { if (aus.indexOf(x[0]) < 0 || Object.keys(e[x[3]]).length) liste(x[1], fest(x[2], x[3]), hinweis); });
    }
    var kopf = [{ n: 'Abgeschlossene Beratungen', text: e.n < KLEIN ? 'unter 3' : String(e.n) }];
    if (e.dn >= KLEIN) kopf.push({ n: 'Beratungszeit zusammen', text: dauerText(e.d) }, { n: 'Durchschnitt je Beratung', text: 'etwa ' + dauerText(runden(e.d / e.dn)) });
    l.unshift({ titel: 'Beratungen', zeilen: kopf, hinweis: e.dn >= KLEIN && e.dn < e.n ? 'Zeiten nur aus Beratungen mit Angabe der Dauer.' : '' });
    return l.filter(function (x) { return x.zeilen.length || x.hinweis; });
  }
  function csvZeilen(e, z, t) { var r = []; teile(e, z, t).forEach(function (x) { x.zeilen.forEach(function (y) { r.push([z.kurz + ' gesamt', x.titel, y.n, y.text]); }); if (x.hinweis) r.push([z.kurz, 'Hinweis: ' + x.titel, x.hinweis, '']); }); return r; }

  // ---------- Vorschläge aus dem Fall ----------
  // benutzt: [[Kategorie, Code]] aus dieser Sitzung; gespeichert: { antraege: [ids], pflege, wid } nur, wenn in dieser Sitzung nichts auffiel
  function vorschlag(benutzt, gespeichert, t) {
    var l = [], da = themen(t).filter(function (x) { return x.da; }).map(function (x) { return x.id; }), dazuT = function (x) { (x || []).forEach(function (c) { if (l.indexOf(c) < 0) l.push(c); }); };
    benutzt.forEach(function (x) { var k = x[0], c = x[1]; dazuT(k === 'brief' ? BRIEF[c] : k === 'widerspruch' ? WIDER[c] : k === 'antrag' ? [LEISTUNG[c] || 'so', 'an'] : k === 'pflege' ? ['pf'] : []); });
    if (!l.length && gespeichert) { (gespeichert.antraege || []).forEach(function (id) { dazuT([LEISTUNG[id] || 'so', 'an']); }); if (gespeichert.pflege) dazuT(['pf']); if (gespeichert.wid) dazuT(['wi']); }
    return l.filter(function (c) { return da.indexOf(c) >= 0; });
  }

  // ==================== Oberfläche ====================
  // c = { an(), lesen() → Statistik-Daten, schreiben(d) → false wenn nicht gespeichert, monat() → 'JJJJ-MM', vorgang(), vorgangName(), alter() → Altersgruppe oder '', gespeichert(), frage(text), datei(name, text), geaendert(), t }
  var c = null, benutztVon = {}, letzteArt = '', sek = null, vonKnopf = null, blattVg = null;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn, id) { var b = el('button', cls, text); b.type = 'button'; if (id) b.id = id; b.addEventListener('click', fn); return b; }
  function init(x) { c = x; if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('click', wechsel, true); }
  function an() { return !!(c && c.an()); }
  function daten() { var d = c && c.lesen(); return d || null; }
  function sichern(d) { d.v = 2; if (c.schreiben(d) === false) return false; if (c.geaendert) c.geaendert(); return true; }
  function benutzt(kat, code) { if (!an()) return; var v = c.vorgang(); if (!v) return; var l = benutztVon[v] = benutztVon[v] || []; if (!l.some(function (x) { return x[0] === kat && x[1] === code; })) l.push([kat, code]); }
  function zeitAn() { return typeof Fallzeit !== 'undefined' && Fallzeit.aktiv(); }
  function monatText(m) { return MONATE[+m.slice(5) - 1] + ' ' + m.slice(0, 4); }

  // Eine Angabe als Gruppe von Auswahlfeldern. werte: [[Wert, Text]]
  function auswahl(titel, art, nameFeld, werte, gewaehlt, hinweis) {
    var f = el('fieldset', 'stb-feld'), g = el('div', 'stb-wahl'); f.appendChild(el('legend', '', titel)); if (hinweis) f.appendChild(el('p', 'small muted', hinweis));
    werte.forEach(function (w) { var l = el('label', 'stb-w'), i = el('input'); i.type = art; i.name = nameFeld; i.value = w[0]; i.checked = gewaehlt.indexOf(w[0]) >= 0; l.appendChild(i); l.appendChild(el('span', '', w[1])); g.appendChild(l); });
    f.appendChild(g); return f;
  }
  function gewaehlt(box, n) { return Array.prototype.filter.call(box.querySelectorAll('input[name="' + n + '"]'), function (i) { return i.checked; }).map(function (i) { return i.value; }); }
  // Formular; z = Vorbelegung { t, d, a, p }, gemessen = Minuten oder 0. Rückgabe: { box, lesen() → Zeile ohne Monat oder null bei falscher Zahl }
  // neuAnlegen: Dauer ohne Vorauswahl (außer gemessen); ohne Wahl wird nicht gezählt, sondern gefragt
  function formular(z, t, gemessen, neuAnlegen) {
    var box = el('div', 'stb-form'), aus = t.aus, alle = themen(t).filter(function (x) { return x.da || z.t.indexOf(x.id) >= 0; }), zahl = null, meld = null;
    if (aus.indexOf('themen') < 0) box.appendChild(auswahl('Themen', 'checkbox', 'sbThema', alle.map(function (x) { return [x.id, x.n]; }), z.t, 'Mehrere sind möglich.')).classList.add('stb-breit');
    if (aus.indexOf('dauer') < 0) {
      var fest = DAUERN.map(function (m) { return [String(m), m + ' Min.']; }), m0 = gemessen && DAUERN.indexOf(gemessen) < 0 ? [[String(gemessen), gemessen + ' Min. (gemessen)']] : [];
      var eigen = z.d && DAUERN.indexOf(z.d) < 0 && z.d !== gemessen, wahl = eigen ? 'x' : z.d ? String(z.d) : neuAnlegen ? 'offen' : '';
      var f = auswahl('Dauer', 'radio', 'sbDauer', m0.concat(fest, [['x', 'Andere'], ['', 'Keine Angabe']]), [wahl], gemessen ? 'SoLo hat ' + gemessen + ' Minuten im Fall gemessen. Zeit ohne das Gerät ist nicht dabei.' : '');
      var lz = el('label', 'stb-zahl', 'Minuten '); zahl = el('input'); zahl.type = 'number'; zahl.id = 'sbMinuten'; zahl.min = '1'; zahl.max = String(MAX_MIN); zahl.inputMode = 'numeric'; zahl.value = eigen ? String(z.d) : ''; lz.appendChild(zahl); lz.hidden = !eigen; f.appendChild(lz);
      meld = el('p', 'msg stb-meld'); meld.setAttribute('role', 'alert'); f.appendChild(meld);
      f.addEventListener('change', function (e) { if (e.target.name !== 'sbDauer') return; lz.hidden = e.target.value !== 'x'; meld.textContent = ''; if (!lz.hidden) zahl.focus(); }); box.appendChild(f);
    }
    var paare = function (o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }).concat([['', 'Keine Angabe']]); };
    if (aus.indexOf('alter') < 0) box.appendChild(auswahl('Alter der ratsuchenden Person', 'radio', 'sbAlter', paare(ALTER), [z.a]));
    if (aus.indexOf('art') < 0) box.appendChild(auswahl('Art der Beratung', 'radio', 'sbArt', paare(ART), [z.p]));
    return { box: box, lesen: function () {
      var dw = gewaehlt(box, 'sbDauer'), d = dw[0] || ''; if (zahl && !dw.length) { meld.textContent = 'Bitte die Dauer wählen oder „Keine Angabe“.'; var erste = box.querySelector('input[name="sbDauer"]'); if (erste) erste.focus(); return null; }
      var min = d === 'x' ? Number(zahl.value) : Number(d);
      if (d === 'x' && !(min >= 1 && min <= MAX_MIN)) { meld.textContent = 'Bitte Minuten von 1 bis ' + MAX_MIN + ' eintragen.'; zahl.focus(); return null; }
      return { t: aus.indexOf('themen') < 0 ? gewaehlt(box, 'sbThema') : z.t, d: aus.indexOf('dauer') < 0 ? runden(min) : z.d, a: aus.indexOf('alter') < 0 ? gewaehlt(box, 'sbAlter')[0] || '' : z.a, p: aus.indexOf('art') < 0 ? gewaehlt(box, 'sbArt')[0] || '' : z.p };
    } };
  }

  // ---------- Seite „Beratung abschließen“ ----------
  function offen() { return !!(sek && !sek.hidden); }
  function zu() { if (sek) { sek.hidden = true; sek.textContent = ''; } blattVg = null; }
  // Am PC im Rahmen des Falls (src/arbeitsplatz.js): Menü links, Kopf und Reiter bleiben; sonst als Blatt über der Seite
  var rahmen = false;
  function imRahmen() { return rahmen && offen(); }
  function rahmenNeu() { if (typeof Arbeitsplatz !== 'undefined' && Arbeitsplatz.jetzt) Arbeitsplatz.jetzt(); }
  function zuruecksetzen() { var war = offen(), a = $('app'), m = $('mappe'), r = rahmen; zu(); meldungWeg(); vonKnopf = null; rahmen = false; if (!war || !a) return; if (r) { a.classList.remove('ap-abschluss'); rahmenNeu(); } else if (!m || m.hidden) a.classList.remove('pm'); }
  // Im Rahmen sind Menü und Reiter bedienbar: Wer dort weitergeht, verlässt die Seite, ohne zu zählen
  function wechsel(e) { var k = imRahmen() && e.target.closest && e.target.closest('#appnav button, #apKopf button'); if (k && k.id !== 'apEnde') zuruecksetzen(); }
  function schliessen() { if (!offen()) return; var id = vonKnopf; zuruecksetzen(); var z = $(id) || $('sbEnde'); if (z) z.focus(); }
  // knopfId: Knopf, über den die Seite geöffnet wurde (Fokus danach; die Leiste wird beim Zählen neu gezeichnet)
  function oeffnen(knopfId) {
    if (!an() || offen() || !c.vorgang()) return false;
    vonKnopf = knopfId || 'sbEnde'; blattVg = c.vorgang();
    if (!sek) { sek = el('section'); sek.id = 'sbBlatt'; sek.hidden = true; sek.setAttribute('aria-label', 'Beratung abschließen'); var m = $('mappe'), app = $('app') || document.body; if (m && m.parentNode) m.parentNode.insertBefore(sek, m.nextSibling); else app.appendChild(sek); }
    sek.textContent = ''; sek.hidden = false; rahmen = typeof Arbeitsplatz !== 'undefined' && !!Arbeitsplatz.an && Arbeitsplatz.an(); if ($('app')) $('app').classList.add(rahmen ? 'ap-abschluss' : 'pm'); if (rahmen) rahmenNeu();
    var kopf = Navigation.kopf(document, c.t, { id: 'sbClose' }); kopf.classList.add('no-print'); sek.appendChild(kopf);
    var box = el('div', 'stb'); box.lang = 'de'; box.dir = 'ltr'; sek.appendChild(box); seite(box);
    try { window.scrollTo(0, 0); } catch (e) { /* ohne Fenster */ }
    return true;
  }
  function gilt() { return offen() && an() && blattVg !== null && c.vorgang() === blattVg; }
  function seite(box) {
    var d = daten(), t = anpassung(d.t || {}), v = blattVg, min = zeitAn() ? Fallzeit.minuten(v) || 0 : 0, gemessen = min ? runden(min) : 0;
    var h = el('h2', 'pc-h2', 'Beratung abschließen'); h.tabIndex = -1; box.appendChild(h);
    var fall = c.vorgangName(); if (fall && !rahmen) box.appendChild(el('p', 'stb-fall', 'Fall: ' + fall));
    box.appendChild(el('p', '', 'Gezählt werden nur diese Angaben und der Monat. Der Name und der Fall werden nicht mitgezählt.'));
    var f = formular({ t: vorschlag(benutztVon[v] || [], c.gespeichert(), t), d: gemessen, a: c.alter() || '', p: letzteArt }, t, gemessen, true); box.appendChild(f.box);
    var jm = c.monat(), vm = vormonat(jm); box.appendChild(auswahl('Monat', 'radio', 'sbMonat', [[jm, 'dieser (' + monatText(jm) + ')'], [vm, 'voriger (' + monatText(vm) + ')']], [jm]));
    var msg = el('p', 'msg stb-meld'); msg.setAttribute('role', 'alert'); box.appendChild(msg);
    var zaehlen = function () {
      if (!gilt()) { zuruecksetzen(); return; }
      var z = f.lesen(); if (!z) return; z.m = monatWahl() || c.monat(); z = zeile(z); var x = daten(), l = x && (x.b || []);
      if (!z || !x || l.length >= MAX_ZEILEN) { msg.textContent = 'Das hat nicht geklappt. Bitte noch einmal versuchen.'; return; }
      x.b = sortiert(l.concat([z])); if (!sichern(x)) { msg.textContent = 'Das hat nicht geklappt. Bitte noch einmal versuchen.'; return; }
      if (z.p) letzteArt = z.p; var alt = { z: z, vg: v, benutzt: benutztVon[v], minuten: min }; erledigt(v); schliessen(); gezaehlt(alt);
    };
    box.appendChild(el('p', 'small muted', '„Nicht zählen“ verwirft die Angaben' + (gemessen ? ' und die gemessene Zeit' : '') + '. Der Fall bleibt, wie er ist.'));
    Rahmen.fuss(box, { haupt: { text: 'Beratung zählen', fn: zaehlen, id: 'sbZaehlen' }, neben: [{ text: 'Nicht zählen', fn: function () { if (gilt()) erledigt(v); schliessen(); }, id: 'sbNicht' }] }).classList.add('stb-fuss'); h.focus({ preventScroll: true });
  }
  function vormonat(m) { var j = +m.slice(0, 4), n = +m.slice(5) - 1; if (!n) { j--; n = 12; } return j + '-' + (n < 10 ? '0' : '') + n; }
  function monatWahl() { return sek ? gewaehlt(sek, 'sbMonat')[0] || '' : ''; }
  // Nächste Beratung im selben Fall beginnt neu: Vorschläge und gemessene Zeit weg
  function erledigt(v) { delete benutztVon[v]; if (typeof Fallzeit !== 'undefined') { Fallzeit.loeschen(v); Fallzeit.oeffnen(v); } }
  // Zurück im Fall: Meldung mit „Rückgängig“ oben auf der Seite, bis die Ansicht oder der Fall wechselt
  function meldungWeg() { var m = $('sbGezaehlt'); if (m) m.remove(); }
  function gezaehlt(alt) {
    meldungWeg(); var haupt = $('inhalt'); if (!haupt) return; var m = el('div', 'stb-gezaehlt'); m.id = 'sbGezaehlt'; m.lang = 'de'; m.dir = 'ltr'; m.setAttribute('role', 'status');
    var leiste = $('vgAktiv'); haupt.insertBefore(m, leiste && leiste.parentNode === haupt ? leiste.nextSibling : haupt.firstChild);
    var t = el('span', '', 'Beratung gezählt, ' + monatText(alt.z.m) + '.'); m.appendChild(t);
    m.appendChild(knopf('linkbtn', 'Rückgängig', function () {
      if (!an() || c.vorgang() !== alt.vg) { meldungWeg(); return; }
      if (!entfernen(alt.z)) { t.textContent = 'Das hat nicht geklappt. Bitte noch einmal versuchen.'; return; }
      if (alt.benutzt) benutztVon[alt.vg] = alt.benutzt; if (alt.minuten && zeitAn()) Fallzeit.zurueck(alt.vg, alt.minuten);
      t.textContent = 'Rückgängig gemacht. Die Beratung zählt nicht.'; this.remove(); var k = $('sbEnde'); if (k) k.focus();
    }, 'sbZurueck'));
  }
  function zeileText(z, t) { return [z.t.map(function (x) { return themaName(t, x); }).join(', ') || 'ohne Thema', z.d ? dauerText(z.d) : 'Dauer: keine Angabe', z.a ? ALTER[z.a] : 'Alter: keine Angabe', z.p ? ART[z.p] : 'Art: keine Angabe'].join(' · '); }
  function entfernen(z, statt) {
    var d = daten(), k = schluessel(z), i = -1; if (!d || !d.b) return false; d.b.some(function (x, j) { if (schluessel(x) === k) { i = j; return true; } return false; });
    if (i < 0) return false; d.b.splice(i, 1); if (statt) d.b.push(statt); d.b = sortiert(d.b); return sichern(d);
  }

  // ---------- Bereich „Für Fachkräfte → Statistik“ ----------
  // box: #stBer; quellen: [{ s, tn }]; z: Zeitraum. Aufgeklapptes und Bearbeitetes bleibt beim Neuzeichnen erhalten
  var auf = {}, bearbeitet = null, zeigeAlle = false, letzteZeichnung = null;
  function werte(teil) {
    var s = el('div', 'stb-teil'); s.setAttribute('data-st', 'aus'); if (teil.titel === 'Beratungen') s.classList.add('stb-kurz'); else s.appendChild(el('h4', '', teil.titel)); var max = Math.max.apply(null, teil.zeilen.map(function (x) { return x.w || 0; }).concat([1])), dl = el('dl', 'stb-werte');
    teil.zeilen.forEach(function (x) { var r = el('div', 'stb-zeile' + (x.w === undefined ? ' stb-kopf' : '')); r.appendChild(el('dt', '', x.n)); var dd = el('dd'); if (x.w !== undefined) { var b = el('span', 'stb-balken'); b.setAttribute('aria-hidden', 'true'); b.style.width = Math.max(1, Math.round(x.w / max * 100)) + '%'; var bw = el('span', 'stb-bahn'); bw.appendChild(b); dd.appendChild(bw); } dd.appendChild(el('span', 'stb-text', x.text)); r.appendChild(dd); dl.appendChild(r); });
    s.appendChild(dl); if (teil.hinweis) s.appendChild(el('p', 'small muted', teil.hinweis)); return s;
  }
  function alsSeite() { return document.documentElement.classList.contains('st-seite'); }
  function klappe(id, titel) { var d = el('details', 'mehr mehr-block'), ganz = alsSeite(); d.id = id; d.open = ganz || !!auf[id]; d.setAttribute('data-st', id === 'sbListe' ? 'liste' : 'anpassen'); d.appendChild(el('summary', '', titel)); d.addEventListener('toggle', function () { if (!ganz) auf[id] = d.open; }); var i = el('div', 'inner'); d.appendChild(i); return { d: d, i: i }; }
  function neu() { if (letzteZeichnung) zeichnen.apply(null, letzteZeichnung); }
  function zeichnen(box, quellen, z) {
    if (!box) return; letzteZeichnung = [box, quellen, z];
    var fokus = document.activeElement && box.contains(document.activeElement) ? document.activeElement.id : ''; box.textContent = ''; box.lang = 'de'; box.dir = 'ltr'; var d = daten(); if (!d) return;
    var t = anpassung(d.t || {}), l = teile(auswerten(quellen(), t, z), z, t);
    if (!l.length) box.appendChild(el('p', 'small muted stb-leer', z.text + ': noch keine abgeschlossene Beratung gezählt. Im Fall auf „Beratung abschließen“ tippen.')); else { var hz = el('h3', '', 'Beratungen, ' + z.text); hz.setAttribute('data-st', 'aus'); box.appendChild(hz); l.forEach(function (x) { box.appendChild(werte(x)); }); }
    if (!l.length) box.lastChild.setAttribute('data-st', 'aus');
    zeilenListe(box, d, t, z); anpassen(box, d, t);
    if (fokus && $(fokus)) $(fokus).focus({ preventScroll: true });
  }
  function meldung(text) { var m = $('stMsg'); if (m) m.textContent = text; }
  function zeilenListe(box, d, t, z) {
    var eigene = (d.b || []).filter(function (x) { return x.m.slice(0, 4) === z.jahr && z.monate.indexOf(+x.m.slice(5)) >= 0; }).reverse(); if (!eigene.length) { if (alsSeite()) { var le = el('p', '', z.text + ': auf diesem Gerät noch nichts gezählt.'); le.setAttribute('data-st', 'liste'); box.appendChild(le); } return; }
    var k = klappe('sbListe', 'Gezählte Beratungen ändern oder löschen (' + eigene.length + ')'), ul = el('ul', 'stb-liste'); k.i.appendChild(el('p', 'small', 'Nur auf diesem Gerät gezählte Beratungen, ohne Tag und ohne Namen. Die Reihenfolge sagt nichts über den Zeitpunkt.'));
    (zeigeAlle ? eigene : eigene.slice(0, 50)).forEach(function (x, i) {
      var li = el('li'); li.appendChild(el('span', '', monatText(x.m) + ': ' + zeileText(x, t)));
      if (bearbeitet === schluessel(x) && !ul.querySelector('.stb-form')) {
        var f = formular(x, t, 0); li.appendChild(f.box); var speichern = function () { var y = f.lesen(); if (!y) return; y.m = x.m; y = zeile(y); if (!y || !entfernen(x, y)) { meldung('Das hat nicht geklappt. Bitte noch einmal versuchen.'); return; } bearbeitet = null; meldung('Beratung geändert.'); neu(); };
        Rahmen.fuss(li, { haupt: { text: 'Änderung speichern', fn: speichern, id: 'sbSpeichern' }, neben: [{ text: 'Abbrechen', fn: function () { bearbeitet = null; neu(); }, id: 'sbAbbrechen' }] });
      } else {
        var r = el('span', 'stb-tun'), be = knopf('linkbtn', 'Ändern', function () { bearbeitet = schluessel(x); neu(); var e = box.querySelector('.stb-form input'); if (e) e.focus(); }, 'sbAendern' + i), lo = knopf('linkbtn', 'Löschen', function () { if (!c.frage('Diese gezählte Beratung löschen?')) return; meldung(entfernen(x) ? 'Beratung gelöscht.' : 'Das hat nicht geklappt. Bitte noch einmal versuchen.'); neu(); }, 'sbLoeschen' + i);
        [be, lo].forEach(function (q) { q.setAttribute('aria-label', q.textContent + ': ' + monatText(x.m) + ', ' + zeileText(x, t)); r.appendChild(q); }); li.appendChild(r);
      }
      ul.appendChild(li);
    });
    k.i.appendChild(ul); if (!zeigeAlle && eigene.length > 50) k.i.appendChild(knopf('btn ghost', 'Alle ' + eigene.length + ' zeigen', function () { zeigeAlle = true; neu(); }, 'sbAlle')); box.appendChild(k.d);
  }
  function schalter(id, text, an2, fn, hinweis) { var p = el('p'), l = el('label', 'stb-schalter'), i = el('input'); i.type = 'checkbox'; i.id = id; i.checked = an2; i.addEventListener('change', function () { fn(i.checked, i); }); l.appendChild(i); l.appendChild(el('span', '', text)); p.appendChild(l); if (hinweis) p.appendChild(el('span', 'small muted', hinweis)); return p; }
  function aendern(fn) { var d = daten(); if (!d) return false; d.t = anpassung(d.t || {}); if (fn(d.t, d) === false) return false; if (!anpassung(d.t) || !sichern(d)) { meldung('Das hat nicht geklappt. Bitte noch einmal versuchen.'); neu(); return false; } meldung('Gespeichert.'); neu(); return true; }
  function umschalten(l, x, drin) { var i = l.indexOf(x); if (drin && i < 0) l.push(x); if (!drin && i >= 0) l.splice(i, 1); }
  function anpassen(box, d, t) {
    var k = klappe('sbAnpassen', 'Angaben und Themen anpassen'), i = k.i;
    i.appendChild(el('h4', '', 'Welche Angaben zählen?')); Object.keys(FELDER).forEach(function (f) { i.appendChild(schalter('sbFeld-' + f, FELDER[f], t.aus.indexOf(f) < 0, function (an2) { aendern(function (x) { umschalten(x.aus, f, !an2); }); })); });
    i.appendChild(el('p', 'small muted', 'Abgeschaltete Angaben fragt SoLo nicht mehr ab. Schon gezählte bleiben.'));
    if (typeof Fallzeit !== 'undefined') i.appendChild(schalter('sbZeit', 'Zeit im Fall messen und als Dauer vorschlagen', Fallzeit.aktiv(), function (an2, feld) {
      if (!an2 && !c.frage('Zeitmessung ausschalten? Die gemessenen Minuten aller Fälle werden dabei gelöscht. Gezählte Beratungen bleiben.')) { feld.checked = true; return; }
      meldung(Fallzeit.einschalten(an2) ? (an2 ? 'Zeitmessung an.' : 'Zeitmessung aus, Minuten gelöscht.') : 'Das hat nicht geklappt. Bitte noch einmal versuchen.'); if (an2 && c.vorgang()) Fallzeit.oeffnen(c.vorgang()); neu();
    }, ' Standard: aus. SoLo merkt sich je Fall nur ganze Minuten, bis die Beratung abgeschlossen ist. Auf dem Gerät einer einzelnen Fachkraft zeigen Zeiten auch, wie sie arbeitet: vorher mit der Leitung und der Mitarbeitervertretung klären.'));
    i.appendChild(el('h4', '', 'Themen')); i.appendChild(el('p', 'small', 'Umbenennen: Text ändern. Ausblenden: Haken weg. Bitte keine Namen von Personen eintragen.'));
    var ul = el('ul', 'stb-themen'); themen(t).forEach(function (x) {
      var li = el('li'), h = el('input'), n = el('input'); h.type = 'checkbox'; h.id = 'sbDa-' + x.id; h.checked = x.da; h.setAttribute('aria-label', x.n + ' anzeigen'); h.addEventListener('change', function () { aendern(function (y) { umschalten(y.weg, x.id, !h.checked); }); });
      n.type = 'text'; n.id = 'sbName-' + x.id; n.maxLength = MAX_NAME; n.value = x.n; n.setAttribute('aria-label', 'Name des Themas ' + x.n);
      n.addEventListener('change', function () { var w = name(n.value); if (w && doppelt(t, w, x.id)) { meldung('„' + w + '“ gibt es schon.'); n.value = x.n; return; } aendern(function (y) { var e = y.eigen.filter(function (q) { return q.id === x.id; })[0]; if (e) { if (w) e.n = w; } else if (w && w !== THEMEN[x.id]) y.name[x.id] = w; else delete y.name[x.id]; }); });
      li.appendChild(h); li.appendChild(n); ul.appendChild(li); }); i.appendChild(ul);
    var f = el('form', 'stb-neu'), nl = el('label', '', 'Eigenes Thema '), ni = el('input'); ni.type = 'text'; ni.id = 'sbNeu'; ni.maxLength = MAX_NAME; nl.appendChild(ni); f.appendChild(nl); var nb = el('button', 'btn ghost', 'Hinzufügen'); nb.type = 'submit'; nb.id = 'sbNeuBtn'; f.appendChild(nb);
    f.addEventListener('submit', function (e) { e.preventDefault(); var w = name(ni.value); if (!w) { ni.focus(); return; } if (doppelt(t, w)) { meldung('„' + w + '“ gibt es schon.'); return; } if (t.eigen.length >= MAX_EIGEN) { meldung('Mehr als ' + MAX_EIGEN + ' eigene Themen gehen nicht.'); return; } aendern(function (y) { y.eigen.push({ id: 'x' + zufall(), n: w }); }); }); i.appendChild(f);
    i.appendChild(el('h4', '', 'Gleiche Themen auf allen Geräten')); i.appendChild(el('p', 'small', 'Die Themenliste hier speichern und auf den anderen Geräten einlesen. Sie enthält nur Themen und Einstellungen, keine Zahlen.'));
    var b = el('div', 'btns'), inp = el('input'); inp.type = 'file'; inp.id = 'sbThemenDatei'; inp.accept = '.json,application/json,text/plain'; inp.hidden = true;
    b.appendChild(knopf('btn ghost', 'Themenliste speichern', function () { c.datei('SoLo-Statistik-Themen.json', themenDatei(daten().t)); }, 'sbThemenAus')); b.appendChild(knopf('btn ghost', 'Themenliste einlesen', function () { inp.value = ''; inp.click(); }, 'sbThemenEin')); i.appendChild(b); i.appendChild(inp);
    inp.addEventListener('change', function () { var x = inp.files && inp.files[0]; if (!x) return; if (x.size > 64 * 1024) { meldung('Das ist keine Themenliste von SoLo.'); return; } text(x).then(function (s) { themenEinlesen(s); }, function () { meldung('Das ist keine Themenliste von SoLo.'); }); });
    box.appendChild(k.d);
  }
  function text(f) { return typeof f.text === 'function' ? f.text() : new Promise(function (ok, nein) { var r = new FileReader(); r.onload = function () { ok(String(r.result)); }; r.onerror = nein; r.readAsText(f); }); }
  function doppelt(t, w, ausser) { return themen(t).some(function (x) { return x.id !== ausser && x.n.toLowerCase() === w.toLowerCase(); }); }
  function zufall() { var b = new Uint8Array(3); globalThis.crypto.getRandomValues(b); return Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join(''); }
  function themenEinlesen(s) {
    var neuT = ausThemenDatei(s); if (!an()) return false; if (!neuT) { meldung('Das ist keine Themenliste von SoLo.'); return false; }
    if (!c.frage('Themenliste übernehmen? Sie ersetzt die Einstellungen auf diesem Gerät. Gezählte Beratungen bleiben.')) return false;
    return aendern(function (t, d) { var u = uebernehmen(t, neuT); d.t = u.t; (d.b || []).forEach(function (z) { z.t = z.t.map(function (x) { return u.um[x] || x; }); }); d.b = zeilen(d.b || []); });
  }
  // Drucken: Balken als Rahmen, weil Browser Hintergrundfarben beim Drucken weglassen
  function druck(doc, e, z, t) {
    var w = doc.createElement('div'); w.className = 'stb-druck';
    teile(e, z, t).forEach(function (x) {
      var h = doc.createElement('h2'); h.textContent = x.titel; w.appendChild(h); var max = Math.max.apply(null, x.zeilen.map(function (y) { return y.w || 0; }).concat([1])), tab = doc.createElement('table'), tb = doc.createElement('tbody'); tab.appendChild(tb);
      x.zeilen.forEach(function (y) { var tr = doc.createElement('tr'), th = doc.createElement('th'), td = doc.createElement('td'); th.textContent = y.n; tr.appendChild(th); if (y.w !== undefined) { var tb2 = doc.createElement('td'), b = doc.createElement('div'); tb2.className = 'stb-dbahn'; b.className = 'stb-dbalken'; b.style.width = Math.max(1, Math.round(y.w / max * 100)) + '%'; tb2.appendChild(b); tr.appendChild(tb2); } td.className = 'stb-dwert'; td.textContent = y.text; tr.appendChild(td); tb.appendChild(tr); });
      w.appendChild(tab); if (x.hinweis) { var p = doc.createElement('p'); p.textContent = x.hinweis; w.appendChild(p); }
    });
    return w;
  }
  function pdfTeile(e, z, t) { var b = []; teile(e, z, t).forEach(function (x) { b.push({ t: 'h', text: x.titel }); var max = Math.max.apply(null, x.zeilen.map(function (y) { return y.w || 0; }).concat([1])); x.zeilen.forEach(function (y) { b.push({ t: y.w === undefined ? 'li' : 'balken', text: y.n + ': ' + y.text, anteil: y.w === undefined ? undefined : y.w / max }); }); if (x.hinweis) b.push({ t: 'small', text: x.hinweis }); }); return b; }
  // Fall geleert: Vorschläge weg
  function fallVergessen(v) { delete benutztVon[v]; meldungWeg(); }
  function vergessen() { benutztVon = {}; letzteArt = ''; auf = {}; bearbeitet = null; zeigeAlle = false; zuruecksetzen(); }
  // Kennzahl der Startseite: immer die abgeschlossenen Beratungen dieses Geräts im laufenden Monat (auch 0)
  function imMonat() { var d = an() ? daten() : null; if (!d) return null; var m = c.monat(); return (d.b || []).filter(function (x) { return x.m === m; }).length; }

  return { PRUEFEN: PRUEFEN, THEMEN: THEMEN, ALTER: ALTER, ART: ART, BAND: BAND, LEISTUNG: LEISTUNG, BRIEF: BRIEF, WIDER: WIDER, runden: runden, gruppe: gruppe, zeile: zeile, zeilen: zeilen, sortiert: sortiert, anpassung: anpassung, themen: themen, themenDatei: themenDatei, ausThemenDatei: ausThemenDatei, uebernehmen: uebernehmen,
    summen: summen, eigeneNamen: eigeneNamen, dateiOk: dateiOk, zeitraum: zeitraum, auswerten: auswerten, schutz: schutz, teile: teile, csvZeilen: csvZeilen, vorschlag: vorschlag, dauerText: dauerText,
    init: init, an: an, benutzt: benutzt, oeffnen: oeffnen, offen: offen, schliessen: schliessen, zuruecksetzen: zuruecksetzen, zeichnen: zeichnen, themenEinlesen: themenEinlesen, druck: druck, pdfTeile: pdfTeile, vergessen: vergessen, fallVergessen: fallVergessen, imMonat: imMonat, imRahmen: imRahmen };
})();
if (typeof module !== 'undefined') module.exports = StatBeratung;
