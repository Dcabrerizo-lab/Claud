// Statistik ohne Namen (Monatssummen) für Beratungsstellen (früher „Anonyme Statistik“) (Entscheidung David 13.12.2026, Konzept 2a). Läuft in der App und in Node (Tests).
// - Nur im Beratungsmodus mit gültiger Profi-Lizenz und erst, wenn die Stelle sie unter „Für Fachkräfte“ einschaltet (Standard: aus).
//   Ohne Lizenz und in der Ansicht für Ratsuchende: unsichtbar und es wird nichts gezählt (src/app.js statDarf, Tests [statistik-dom]).
// - Gespeichert werden NUR Monatssummen: { v: 1, an, g, m: { 'JJJJ-MM': { 'kategorie|code': Anzahl } } }. Kein Ereignisprotokoll, keine Uhrzeit,
//   kein Bezug zu einem Vorgang, keine Namen, Geburtsdaten, Beträge, Postleitzahlen oder Freitexte. Codes stammen aus festen Listen (CODES);
//   alles andere wird abgewiesen. g = zufällige Kennung des Geräts (8 Hex-Zeichen), nur damit beim Zusammenzählen dieselbe Datei nicht doppelt zählt.
// - Speicherort: im Tresor der Vorgänge (src/vorgaenge.js stat/statSetzen), also verschlüsselt wie alle übrigen Daten, aber unabhängig von den
//   Vorgängen (Löschen eines Vorgangs ändert die Zähler nicht; „Alles löschen“ löscht sie mit).
// - Export auf Deutsch: CSV (UTF-8 mit BOM, Semikolon, Formel-Injektion entschärft), Jahresübersicht (Drucken/PDF) und „Datei für die Leitung“
//   (genaue Monatssummen zum Zusammenzählen auf dem Gerät der Leitung; strenge Prüfung beim Einlesen, fremde/kaputte Dateien werden abgelehnt).
//   In CSV und Jahresübersicht stehen Werte unter 3 als „unter 3“.
// - Abgeschlossene Beratungen (Themen, Dauer, Alter, Art; Auftrag David 25.12.2026): src/stat-beratung.js. Dann v: 2 mit b (Zeilen je Beratung ohne Namen, Fall, Tag, Uhrzeit), t (Anpassung der Stelle),
//   nr (Nummer der letzten Datei für die Leitung). Daten und Dateien der Version 1 bleiben lesbar. In die Datei gehen nur Summen (s), nie Zeilen.
// Tests: test/test-statistik.js [statistik], test/test-statistik-dom.js [statistik-dom]. Anleitung: docs/DATENSCHUTZ-BERATUNGSSTELLEN.md.
var Statistik = (function () {
  'use strict';
  var FORMAT = 'solo-statistik';
  var MAX_DATEI = 512 * 1024, MAX_MONATE = 240, MAX_SCHLUESSEL = 400, MAX_N = 1000000;
  var KAT = ['beratung', 'leistung', 'sprache', 'brief', 'antrag', 'widerspruch', 'weitergabe'];
  var KAT_DE = {
    beratung: 'Angelegte Vorgänge', leistung: 'Geprüfte Leistungen mit Ergebnis „wahrscheinlich“ oder „möglich“', sprache: 'App-Sprache bei der Beratung',
    brief: 'Brief geprüft (Briefart)', antrag: 'Erstellte Anträge', widerspruch: 'Erstellte Widersprüche', weitergabe: 'Weitergaben per QR-Code oder SoLo-Datei'
  };
  // Feste Codes je Kategorie mit deutschem Namen für den Export (Leistungen und Anträge: Namen aus den Regeln, src/rules.js)
  var FEST = {
    beratung: { neu: 'Neuer Vorgang angelegt', empfangen: 'Vorgang von Ratsuchenden empfangen' },
    sprache: { de: 'Deutsch', en: 'Englisch', tr: 'Türkisch', ar: 'Arabisch', ru: 'Russisch', uk: 'Ukrainisch', pl: 'Polnisch', ro: 'Rumänisch', fr: 'Französisch', 'fa-AF': 'Dari', fa: 'Farsi', ps: 'Paschtu', so: 'Somali' },
    brief: { jc: 'Jobcenter', sa: 'Sozialamt', wg: 'Wohngeldstelle', fk: 'Familienkasse', pk: 'Pflegekasse', vm: 'Vermieter', an: 'Brief mit Frist oder Mahnung', af: 'Antragsformular', rv: 'Rentenversicherung', va: 'Versorgungsamt', kk: 'Krankenkasse' },
    widerspruch: { bs: 'Bescheid Jobcenter (Grundsicherungsgeld)', ga: 'Bescheid Sozialamt (Grundsicherung)', wg: 'Bescheid Wohngeld', kz: 'Bescheid Kinderzuschlag', pf: 'Bescheid Pflegekasse' },
    weitergabe: { 'qr-aus': 'QR-Code an Ratsuchende gezeigt', 'datei-aus': 'SoLo-Datei an Ratsuchende gegeben', 'qr-ein': 'QR-Code von Ratsuchenden eingelesen', 'datei-ein': 'SoLo-Datei von Ratsuchenden eingelesen' }
  };
  function SB() { return typeof StatBeratung !== 'undefined' ? StatBeratung : (typeof module !== 'undefined' && typeof require === 'function' ? require('./stat-beratung.js') : null); } // fehlt in SoLo Pflege & Rente
  var leistungen = null; // { id: Name } aus den Regeln
  function R() { return typeof Rules !== 'undefined' ? Rules : (typeof require === 'function' ? require('./rules.js') : null); }
  function leistungNamen() {
    if (leistungen) return leistungen;
    var o = {}; try { R().evaluate({ adults: 1 }).results.forEach(function (r) { if (/^[A-Za-z][A-Za-z0-9]{0,23}$/.test(r.id)) o[r.id] = String(r.name || r.id); }); } catch (e) {}
    leistungen = o; return o;
  }
  function namen(kat) { return kat === 'leistung' || kat === 'antrag' ? leistungNamen() : FEST[kat] || {}; }
  // Leistungen, die SoLo früher gezählt hat und die es in den Regeln nicht mehr gibt: { id: Name }. Fällt ein Code aus src/rules.js weg, gehört er
  // hierher (Wächter [stat-codes] in test/test-statistik.js). Runde 8 (19.12.2026): Ein entfallener Code machte sonst die ganze Statistik ungültig.
  var FRUEHER = {};
  function frueher(kat, code) { return (kat === 'leistung' || kat === 'antrag') && Object.prototype.hasOwnProperty.call(FRUEHER, code); }
  function erlaubt(kat, code) { return KAT.indexOf(kat) >= 0 && typeof code === 'string' && Object.prototype.hasOwnProperty.call(namen(kat), code); }
  function istObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  function eigen(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  var RE_MONAT = /^(\d{4})-(0[1-9]|1[0-2])$/, RE_G = /^[0-9a-f]{8}$/;
  function zwei(n) { return (n < 10 ? '0' : '') + n; }
  function monat(d) { d = d || new Date(); return d.getFullYear() + '-' + zwei(d.getMonth() + 1); }
  function zufallG() {
    var b = new Uint8Array(4);
    try { (globalThis.crypto || require('crypto').webcrypto).getRandomValues(b); } catch (e) { for (var i = 0; i < 4; i++) b[i] = Math.floor(Math.random() * 256); }
    return Array.prototype.map.call(b, function (x) { return (x + 256).toString(16).slice(1); }).join('');
  }
  function leer(an) { return { v: 1, an: !!an, g: zufallG(), m: {} }; }
  // Monatssummen streng prüfen → bereinigte Kopie oder null (nur bekannte Kategorien und Codes, ganze Zahlen 1 … 1 000 000)
  // eigene = eigener Speicher: unbekannte Codes einer bekannten Kategorie bleiben erhalten (andere SoLo-Fassung), Dateien bleiben streng
  var RE_CODE = /^[A-Za-z][A-Za-z0-9-]{0,23}$/;
  function monateOk(m, eigene) {
    if (!istObj(m)) return null;
    var ks = Object.keys(m); if (ks.length > MAX_MONATE) return null;
    var out = {};
    for (var i = 0; i < ks.length; i++) {
      var mo = ks[i], z = m[mo]; if (!RE_MONAT.test(mo) || !istObj(z)) return null;
      var sk = Object.keys(z); if (sk.length > MAX_SCHLUESSEL) return null;
      var zo = {};
      for (var j = 0; j < sk.length; j++) {
        var k = sk[j], n = z[k], p = k.split('|');
        if (p.length !== 2 || !(erlaubt(p[0], p[1]) || frueher(p[0], p[1]) || (eigene && KAT.indexOf(p[0]) >= 0 && RE_CODE.test(p[1])))) return null;
        if (typeof n !== 'number' || n !== Math.floor(n) || n < 1 || n > MAX_N) return null;
        zo[k] = n;
      }
      out[mo] = zo;
    }
    return out;
  }
  // Merker „schon gezählt“ für Leistungen (Prüfer-Fund 7, 13.12.2026): je Monat eine Liste kurzer Prüfsummen (FNV-1a, 8 Hex) aus
  // Gerätekennung + zufälliger Vorgangs-ID + Leistungscode. Kein Klartext, kein Name; nur der laufende Monat wird behalten (verfällt mit
  // dem Monat), höchstens MAX_MERK Einträge. Geht nie in die Datei für die Leitung oder den Export. Regel: je Vorgang und Monat einmal.
  var MAX_MERK = 2000, RE_MERK = /^[0-9a-f]{8}$/;
  function merkerOk(z) {
    if (z == null) return undefined;
    if (!istObj(z) || Object.keys(z).length > 1) return null;
    var out = {};
    for (var mo in z) { if (!eigen(z, mo)) continue; var l = z[mo]; if (!RE_MONAT.test(mo) || !Array.isArray(l) || l.length > MAX_MERK || !l.every(function (x) { return typeof x === 'string' && RE_MERK.test(x); })) return null; out[mo] = l.slice(); }
    return out;
  }
  function merkHash(g, vgId, code) { var t = String(g) + '|' + String(vgId) + '|' + String(code), h = 0x811c9dc5; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return (h + 0x100000000).toString(16).slice(-8); }
  function gueltig(d) {
    if (!istObj(d) || !Object.keys(d).every(function (k) { return ['v', 'an', 'g', 'm', 'z', 'b', 't', 'nr'].indexOf(k) >= 0; })) return null;
    var zwei2 = d.b != null || d.t != null || d.nr != null; if (d.v !== (zwei2 ? 2 : 1) || (zwei2 && !SB())) return null;
    if (d.an != null && typeof d.an !== 'boolean') return null;
    if (d.g != null && !(typeof d.g === 'string' && RE_G.test(d.g))) return null;
    var m = monateOk(d.m == null ? {} : d.m, true); if (!m) return null;
    var z = merkerOk(d.z); if (z === null) return null;
    var out = { v: d.v, an: !!d.an, g: d.g || zufallG(), m: m }; if (z) out.z = z;
    if (d.b != null) { out.b = SB().zeilen(d.b); if (!out.b) return null; }
    if (d.t != null) { out.t = SB().anpassung(d.t); if (!out.t) return null; }
    if (d.nr != null) { if (typeof d.nr !== 'number' || d.nr !== Math.floor(d.nr) || d.nr < 1 || d.nr > MAX_N) return null; out.nr = d.nr; }
    return out;
  }
  // Zähler direkt erhöhen (keine Einzelereignisse): neue Kopie
  function zaehlen(d, kat, code, mo) {
    var s = gueltig(d) || leer(false);
    if (!erlaubt(kat, code) || !RE_MONAT.test(mo)) return s;
    var z = s.m[mo] || (s.m[mo] = {}), k = kat + '|' + code;
    if (!eigen(z, k) && Object.keys(z).length >= MAX_SCHLUESSEL) return s;
    z[k] = Math.min(MAX_N, (z[k] || 0) + 1);
    return s;
  }
  // Mehrere Monatssummen zusammenzählen (Gerät der Leitung)
  function summe(liste) {
    var out = {};
    liste.forEach(function (m) { Object.keys(m || {}).forEach(function (mo) { var z = out[mo] || (out[mo] = {}); Object.keys(m[mo]).forEach(function (k) { z[k] = Math.min(MAX_N, (z[k] || 0) + m[mo][k]); }); }); });
    return out;
  }
  function jahre(m) { var j = {}; Object.keys(m || {}).forEach(function (mo) { j[mo.slice(0, 4)] = 1; }); return Object.keys(j).sort().reverse(); }
  // Jahressumme ohne Rückrechnung (Fable-Hinweis 13.12.2026): Steht in einem Monat „unter 3“, ließe sich dieser Wert aus einer genauen
  // Jahressumme und den übrigen Monaten zurückrechnen. Dann steht die Summe nur als Untergrenze da: „mindestens“ (bekannte Monate + 1 je
  // unterdrücktem Monat) – diese Zahl ergibt sich ohnehin aus den sichtbaren Werten, verrät also nichts. Andere Summen (je Kategorie, über
  // alles) gibt es in Übersicht, CSV und Jahresübersicht nicht. Test [stat-rueckrechnung].
  function jahrAnzeige(r) {
    var mind = r.mind || {}, klein = r.monate.filter(function (x) { return x > 0 && x < 3; }).length;
    if (!klein && !r.offen && !Object.keys(mind).length) return anzeige(r.jahr); // auch bei kleiner Summe nur die Untergrenze: sonst verriete „unter 3“ gegenüber „mindestens …“ die Werte
    var bekannt = r.monate.reduce(function (a, x, i) { return x >= 3 ? a + (mind[i] ? 3 : x) : a; }, 0);
    return 'mindestens ' + (bekannt + klein);
  }
  function anzeige(n) { return n > 0 && n < 3 ? 'unter 3' : String(n); }
  function anzeigeMonat(r, i) { return r.mind && r.mind[i] ? 'mindestens 3' : anzeige(r.monate[i]); }
  // Sprachen: Jeder neue Vorgang zählt einmal bei „Angelegte Vorgänge“ und einmal bei seiner Sprache. Steht nur eine Sprache auf „unter 3“, ließe sich ihr Wert
  // aus der Zahl der Vorgänge ausrechnen. Gleicher Schutz wie bei den Beratungen (StatBeratung.schutz): Ein zweiter Wert steht nur als „mindestens 3“ da;
  // gibt es keinen passenden, steht der Monat ohne Aufteilung in einer eigenen Zeile. Test [kl3-sprache]
  function sprachenSchuetzen(zeilen) {
    var sp = zeilen.filter(function (r) { return r.kat === 'sprache'; }); if (!sp.length || !SB()) return zeilen;
    var zu = { kat: 'sprache', code: 'zusammen', name: 'Alle Sprachen zusammen (zu wenige Vorgänge, um sie aufzuteilen)', monate: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], jahr: 0 };
    zu.monate.forEach(function (x, i) {
      var w = sp.map(function (r) { return r.monate[i]; }), s = SB().schutz(w);
      if (s.summeZu) sp.forEach(function (r) { zu.monate[i] += r.monate[i]; zu.jahr += r.monate[i]; r.jahr -= r.monate[i]; r.monate[i] = 0; });
      else s.texte.forEach(function (t, k) { if (t === 'mindestens 3') (sp[k].mind = sp[k].mind || {})[i] = true; });
    });
    if (!zu.jahr) return zeilen;
    sp.forEach(function (r) { r.offen = true; }); // Jahreswert nur noch als Untergrenze
    return zeilen.filter(function (r) { return r.kat !== 'sprache' || r.jahr > 0; }).concat([zu]);
  }
  // Zeilen eines Jahres: [{ kat, code, name, monate: [12 Zahlen], jahr }] in fester Reihenfolge (Kategorie, dann Name)
  // zeit: Zeitraum aus StatBeratung.zeitraum (Quartal, Monat); ohne: ganzes Jahr
  function tabelle(m, jahr, zeit) {
    var z = {};
    for (var i = 1; i <= 12; i++) {
      if (zeit && zeit.monate.indexOf(i) < 0) continue;
      var mo = jahr + '-' + zwei(i), w = (m || {})[mo]; if (!w) continue;
      Object.keys(w).forEach(function (k) { var e = z[k] || (z[k] = { monate: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] }); e.monate[i - 1] += w[k]; });
    }
    return sprachenSchuetzen(Object.keys(z).map(function (k) {
      var p = k.split('|'), e = z[k];
      return { kat: p[0], code: p[1], name: (eigen(namen(p[0]), p[1]) && namen(p[0])[p[1]]) || (frueher(p[0], p[1]) && FRUEHER[p[1]]) || 'Früherer Eintrag (' + p[1] + ')', monate: e.monate, jahr: e.monate.reduce(function (a, b) { return a + b; }, 0) };
    })).sort(function (a, b) { return KAT.indexOf(a.kat) - KAT.indexOf(b.kat) || a.name.localeCompare(b.name, 'de'); });
  }
  // CSV für Excel: UTF-8 mit BOM, Semikolon, CRLF; Spalten Monat;Kategorie;Merkmal;Wert (Wert „unter 3“ bei 1 und 2). Je Merkmal eine Zeile
  // je Monat mit Wert und eine Zeile „JJJJ gesamt“. Zellen, die mit = + - @ Tab oder Wagenrücklauf beginnen, bekommen ein ' davor.
  function csvFeld(s) { s = String(s == null ? '' : s); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[;"\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function csv(m, jahr, zeit, e, t) {
    var z = ['Monat;Kategorie;Merkmal;Wert'];
    if (e) SB().csvZeilen(e, zeit, t).forEach(function (x) { z.push(x.map(csvFeld).join(';')); });
    tabelle(m, jahr, zeit).forEach(function (r) {
      r.monate.forEach(function (n, i) { if (n) z.push([jahr + '-' + zwei(i + 1), KAT_DE[r.kat], r.name, anzeigeMonat(r, i)].map(csvFeld).join(';')); });
      z.push([(zeit ? zeit.kurz : jahr) + ' gesamt', KAT_DE[r.kat], r.name, jahrAnzeige(r)].map(csvFeld).join(';'));
    });
    if (z.length > 1 && SB()) z.push([zeit ? zeit.kurz : jahr, 'Hinweis', SB().PRUEFEN, ''].map(csvFeld).join(';'));
    return '﻿' + z.join('\r\n') + '\r\n';
  }
  // Datei für die Leitung (genaue Summen, nur Zahlen) und strenges Einlesen
  function datei(d, mo) {
    var s = gueltig(d) || leer(false), m = {};
    // nur Codes, die das Gerät der Leitung kennt (es lehnt sonst die ganze Datei ab)
    Object.keys(s.m).forEach(function (k) { var z = {}; Object.keys(s.m[k]).forEach(function (c) { var p = c.split('|'); if (erlaubt(p[0], p[1]) || frueher(p[0], p[1])) z[c] = s.m[k][c]; }); if (Object.keys(z).length) m[k] = z; });
    var o = { format: FORMAT, v: 1, g: s.g, stand: RE_MONAT.test(mo) ? mo : monat(), m: m };
    if (s.b || s.nr) { o.v = 2; o.nr = s.nr || 1; o.s = SB().summen(s.b || [], true); o.tn = SB().eigeneNamen(s.b || [], s.t); } // nur Summen, nie Zeilen
    return JSON.stringify(o);
  }
  function fehler(art) { var e = new Error(art); e.art = art; return e; }
  function ausDatei(text) {
    if (typeof text !== 'string') throw fehler('format');
    if (text.length > MAX_DATEI) throw fehler('zuGross');
    var o; try { o = JSON.parse(text.replace(/^﻿/, '').trim()); } catch (e) { throw fehler('format'); }
    if (!istObj(o) || !Object.keys(o).every(function (k) { return ['format', 'v', 'g', 'stand', 'm'].concat(o.v === 2 ? ['nr', 's', 'tn'] : []).indexOf(k) >= 0; }) || o.format !== FORMAT || (o.v !== 1 && !(o.v === 2 && SB()))) throw fehler('format');
    if (typeof o.g !== 'string' || !RE_G.test(o.g) || typeof o.stand !== 'string' || !RE_MONAT.test(o.stand)) throw fehler('kaputt');
    var m = monateOk(o.m); if (!m) throw fehler('kaputt');
    var aus = { g: o.g, stand: o.stand, m: m };
    if (o.v === 2) { var b = SB().dateiOk(o.s, o.tn); if (!b || typeof o.nr !== 'number' || o.nr !== Math.floor(o.nr) || o.nr < 1 || o.nr > MAX_N) throw fehler('kaputt'); aus.nr = o.nr; aus.s = b.s; aus.tn = b.tn; }
    return aus;
  }
  var MONATE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  // Jahresübersicht als PDF-Seiten (Format von pdfAusgeben in src/app.js: [{ blocks: [{ t, text }] }])
  function titelDe(jahr, zeit) { return 'SoLo – Statistik ohne Namen (Monatssummen), ' + (zeit && !zeit.ganz ? 'Übersicht ' + zeit.text : 'Jahresübersicht ' + jahr); }
  function pdfSeiten(m, jahr, geraete, zeit, e, t) {
    var b = [{ t: 'h', text: titelDe(jahr, zeit) }, { t: 'small', text: hinweisDe(geraete) }];
    var rows = tabelle(m, jahr, zeit), kat = null, mehr = e ? SB().pdfTeile(e, zeit, t) : []; b = b.concat(mehr);
    if (!rows.length && !mehr.length) b.push({ t: 'p', text: 'Für ' + (zeit ? zeit.text : jahr) + ' ist nichts gezählt.' });
    rows.forEach(function (r) {
      if (r.kat !== kat) { kat = r.kat; b.push({ t: 'h', text: KAT_DE[kat] }); }
      var mo = r.monate.map(function (n, i) { return n ? MONATE[i] + ' ' + anzeigeMonat(r, i) : ''; }).filter(Boolean).join(', ');
      b.push({ t: 'li', text: r.name + ': ' + jahrAnzeige(r) + (zeit && !zeit.ganz ? ' (' : ' im Jahr (') + mo + ')' });
    });
    return [{ blocks: b }];
  }
  function hinweisDe(geraete) {
    return 'Nur Zählwerte je Monat, keine Angaben zu Personen. Werte unter 3 stehen als „unter 3“.' + (geraete > 1 ? ' Zusammengezählt aus ' + geraete + ' Geräten.' : '') + (SB() ? ' ' + SB().PRUEFEN : '');
  }
  // Jahresübersicht als Tabelle (Drucken im Browser); nur mit textContent gebaut
  function druckBlatt(doc, m, jahr, geraete, zeit, e, t) {
    var el = function (tag, txt) { var e = doc.createElement(tag); if (txt != null) e.textContent = txt; return e; };
    var w = el('div'); w.id = 'stBlatt'; w.setAttribute('lang', 'de');
    w.appendChild(el('h1', titelDe(jahr, zeit)));
    w.appendChild(el('p', hinweisDe(geraete)));
    var rows = tabelle(m, jahr, zeit), kat = null, tb = null, hatB = !!(e && e.n); if (hatB) w.appendChild(SB().druck(doc, e, zeit, t));
    if (!rows.length && !hatB) w.appendChild(el('p', 'Für ' + (zeit ? zeit.text : jahr) + ' ist nichts gezählt.'));
    rows.forEach(function (r) {
      if (r.kat !== kat) {
        kat = r.kat; w.appendChild(el('h2', KAT_DE[kat]));
        var t = el('table'), kopf = el('tr'); kopf.appendChild(el('th', 'Merkmal')); MONATE.forEach(function (x) { kopf.appendChild(el('th', x)); }); kopf.appendChild(el('th', zeit && !zeit.ganz ? 'Zusammen' : 'Jahr'));
        var th = el('thead'); th.appendChild(kopf); t.appendChild(th); tb = el('tbody'); t.appendChild(tb); w.appendChild(t);
      }
      var tr = el('tr'); tr.appendChild(el('th', r.name)); r.monate.forEach(function (n, i) { tr.appendChild(el('td', n ? anzeigeMonat(r, i) : '–')); }); tr.appendChild(el('td', jahrAnzeige(r)));
      tb.appendChild(tr);
    });
    return w;
  }

  // ---------- Zählen in der App ----------
  // c = { darf() (Beratungsmodus mit gültiger Lizenz, Speicher offen, nicht Ansicht für Ratsuchende), lesen() → Statistik oder null,
  //       schreiben(d) → false, wenn nicht gespeichert, vorgang() → id des geöffneten Vorgangs, jetzt() (Tests) }
  var ctx = null, einmalSchon = {}, nachholen = {}, sitzung = { vg: null, gezaehlt: {}, aktuell: [] };
  function verbinden(c) { ctx = c; }
  function lesen() { try { return ctx && ctx.lesen ? gueltig(ctx.lesen()) : null; } catch (e) { return null; } }
  // Summe einer Kategorie im laufenden Monat (z. B. 'beratung' für die Kennzahl der Berater-Startseite, src/faelle.js); nur wenn eingeschaltet, sonst null
  function unlesbar() { try { return !!(ctx && ctx.lesen && ctx.lesen()) && !lesen(); } catch (e) { return true; } } // Daten da, aber nicht lesbar: nie überschreiben
  function monatSumme(kat) {
    if (!aktiv() || KAT.indexOf(kat) < 0) return null;
    var d = lesen(), m = d && d.m && d.m[monat(ctx.jetzt ? ctx.jetzt() : new Date())]; if (!m) return 0;
    return Object.keys(m).filter(function (k) { return k.indexOf(kat + '|') === 0; }).reduce(function (a, k) { return a + (Number(m[k]) || 0); }, 0);
  }
  function aktiv() { try { if (!(ctx && ctx.darf && ctx.darf())) return false; var s = lesen(); return !!(s && s.an); } catch (e) { return false; } }
  function vg() { try { return ctx && ctx.vorgang ? String(ctx.vorgang() || '') : ''; } catch (e) { return ''; } }
  // Speicher voll oder gesperrt: nicht gezählt, aber nie ein Fehler in dem, was gerade geschieht (Brief öffnen, Vorgang wechseln)
  function sichern(d) { try { return ctx.schreiben(d) !== false; } catch (e) { return false; } }
  // Ein Ereignis zählen. opt.einmal: je geöffnetem Vorgang, Kategorie und Code nur einmal je App-Sitzung (z. B. dieselbe Briefart mehrmals geöffnet)
  function zaehle(kat, code, opt) {
    if (!aktiv() || !erlaubt(kat, code)) return false;
    if ((kat === 'brief' || kat === 'antrag' || kat === 'widerspruch') && SB()) SB().benutzt(kat, code); // Vorschlag für die Themen beim Abschließen
    if (opt && opt.einmal) { var k = (opt.vg || vg()) + '|' + kat + '|' + code; if (einmalSchon[k]) return false; einmalSchon[k] = 1; }
    var d = zaehlen(lesen(), kat, code, monat(ctx.jetzt ? ctx.jetzt() : new Date())), gut = sichern(d); if (!gut && k) delete einmalSchon[k]; // beim nächsten Mal noch einmal versuchen
    return gut;
  }
  // Ergebnis des Leistungs-Checks (bei jedem Neuzeichnen): gezählt wird erst beim Abschluss (anderer Vorgang, App im Hintergrund, Statistik
  // ansehen), und nur Leistungen, deren Ergebnis dann „wahrscheinlich“ oder „möglich“ ist – nicht „möglich, weil Angaben fehlen“. So zählen
  // Zwischenstände beim Tippen nicht. Jede Leistung zählt höchstens einmal je Vorgang und Monat (Merker z, auch über Vorgangswechsel und Neustart). Ergebnisse, die ein Vorgang beim ersten
  // Anzeigen in der Sitzung schon hat (z. B. nach dem Neustart), gelten als schon gezählt.
  function ergebnis(results) {
    if (!aktiv()) return;
    var id = vg(), set = (results || []).filter(function (r) { return r && (r.level === 'ja' || r.level === 'vielleicht') && r.hl !== 'angabeFehlt'; }).map(function (r) { return r.id; });
    if (sitzung.vg !== id) {
      abschluss();
      sitzung = { vg: id, gezaehlt: {}, aktuell: set };
      set.forEach(function (x) { if (!nachholen[id + '|' + x]) sitzung.gezaehlt[x] = 1; }); // beim letzten Abschluss nicht gespeichert: noch offen
      return;
    }
    sitzung.aktuell = set;
  }
  // Leistung zählen, höchstens einmal je Vorgang und Monat (auch über Vorgangswechsel und Neustart: Merker z im Tresor). → true gezählt, false schon gezählt, null nicht gespeichert (noch offen)
  function zaehleLeistung(vgId, code) {
    if (!aktiv() || !erlaubt('leistung', code)) return false;
    var mo = monat(ctx.jetzt ? ctx.jetzt() : new Date()), d = lesen(), h = merkHash(d.g, vgId, code);
    var alt = d.z && d.z[mo] ? d.z[mo] : [];
    if (alt.indexOf(h) >= 0) return false;
    d = zaehlen(d, 'leistung', code, mo);
    d.z = {}; d.z[mo] = alt.concat([h]).slice(-MAX_MERK); // ältere Monate fallen weg
    return sichern(d) ? true : null;
  }
  function abschluss() {
    if (!sitzung.vg || !aktiv()) return 0;
    var n = 0;
    sitzung.aktuell.forEach(function (x) { if (sitzung.gezaehlt[x]) return; var r = zaehleLeistung(sitzung.vg, x), k = sitzung.vg + '|' + x; if (r === null) { nachholen[k] = 1; return; } delete nachholen[k]; sitzung.gezaehlt[x] = 1; if (r) n++; });
    return n;
  }
  if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') abschluss(); });

  // ---------- Oberfläche (Einstellungen → Für Fachkräfte) ----------
  // u = { t(k, p), native(), druckArt(), pdf(seiten, titel, name, msg, art), nativDatei(name, text, msg), frage(text) → bool }
  var ui = null, fremdeDateien = []; // eingelesene Dateien anderer Geräte: [{ g, name, m }] (nur im Arbeitsspeicher)
  function $(id) { return document.getElementById(id); }
  function msg(k, p) { var m = $('stMsg'); if (m) m.textContent = k ? ui.t(k, p) : ''; }
  function jahrWahl() { var s = $('stJahr'); return s && s.value ? s.value : String(new Date().getFullYear()); }
  function anzeigeDaten() { var s = lesen(); var eigen = s ? s.m : {}; return fremdeDateien.length ? summe([eigen].concat(fremdeDateien.map(function (f) { return f.m; }))) : eigen; }
  function zeitWahl() { var s = $('stZeit'); return SB() ? SB().zeitraum(jahrWahl(), s ? s.value : 'j') : null; }
  function quellen() { var s = lesen(), l = [{ s: SB().summen(s && s.b || []), tn: {} }]; fremdeDateien.forEach(function (f) { if (f.s) l.push({ s: f.s, tn: f.tn }); }); return l; }
  function beratungen(z) { var s = lesen(); return SB() ? SB().auswerten(quellen(), s && s.t, z) : null; }
  function anpassungJetzt() { var s = lesen(); return s && s.t; }
  function zeichnen() {
    if (!ui || !$('stAnBtn')) return;
    var s = lesen(), an = !!(s && s.an), hat = !!(s && (Object.keys(s.m).length || (s.b && s.b.length))) || fremdeDateien.length > 0;
    $('stAnBtn').setAttribute('aria-checked', String(an));
    var b = $('stBereich'); if (b) b.hidden = !(an || hat || unlesbar());
    var m = anzeigeDaten(), sel = $('stJahr');
    if (sel) {
      var j = jahre([m].concat(SB() ? quellen().map(function (q) { return q.s; }) : []).reduce(function (a, x) { Object.keys(x).forEach(function (k) { a[k] = 1; }); return a; }, {})), jetzt = String(new Date().getFullYear()), alt = sel.value; if (j.indexOf(jetzt) < 0) j.unshift(jetzt);
      sel.textContent = ''; j.forEach(function (x) { var o = document.createElement('option'); o.value = o.textContent = x; sel.appendChild(o); });
      sel.value = j.indexOf(alt) >= 0 ? alt : j[0];
    }
    var box = $('stTabelle'), zeit = zeitWahl();
    if (SB() && $('stBer')) SB().zeichnen($('stBer'), quellen, zeit);
    if (box) {
      box.textContent = '';
      var rows = tabelle(m, jahrWahl(), zeit);
      if (!rows.length) { var p = document.createElement('p'); p.className = 'small muted'; p.textContent = ui.t('st.leer'); box.appendChild(p); }
      else {
        var t = document.createElement('table'); t.className = 'st-tab'; t.setAttribute('lang', 'de');
        var kopf = document.createElement('tr'); [ui.t('st.sp.merkmal'), zeit && !zeit.ganz ? zeit.text : ui.t('st.sp.jahr')].forEach(function (x) { var th = document.createElement('th'); th.textContent = x; kopf.appendChild(th); });
        t.appendChild(kopf);
        var kat = null;
        rows.forEach(function (r) {
          if (r.kat !== kat) { kat = r.kat; var kr = document.createElement('tr'), kh = document.createElement('th'); kh.colSpan = 2; kh.className = 'st-kat'; kh.textContent = KAT_DE[kat]; kr.appendChild(kh); t.appendChild(kr); }
          var tr = document.createElement('tr'), a = document.createElement('td'), z = document.createElement('td'); a.textContent = r.name; z.textContent = jahrAnzeige(r); tr.appendChild(a); tr.appendChild(z); t.appendChild(tr);
        });
        box.appendChild(t);
      }
    }
    var zs = $('stZusammen'); if (zs) { zs.hidden = !fremdeDateien.length; zs.textContent = fremdeDateien.length ? ui.t('st.zusammen', { n: String(fremdeDateien.length) }) : ''; }
    var ng = $('stNurGeraet'); if (ng) ng.hidden = !fremdeDateien.length;
  }
  // Am PC im Beratungsmodus ist die Statistik eine eigene Seite (Menü links „Statistik“): links Zeitraum und Auswahl, rechts genau ein Teil. Darunter und am Handy bleibt
  // der aufklappbare Bereich unter „Für Fachkräfte“. Es sind dieselben Elemente; hier nur Rahmen und Auswahl.
  var TEILE = [['aus', 'Auswertung'], ['mehr', 'Weitere Zählungen'], ['liste', 'Gezählte Beratungen'], ['anpassen', 'Angaben und Themen'], ['geraete', 'Mehrere Geräte']], teil = 'aus', breit = null, warSeite = false;
  function weit() { if (!breit && window.matchMedia) breit = window.matchMedia('(min-width: 1024px)'); return !!breit && breit.matches; }
  function pcKnopf(cls, text, id, fn) { var k = document.createElement('button'); k.type = 'button'; k.className = cls; k.textContent = text; k.id = id; k.addEventListener('click', fn); return k; }
  function fokus(e) { if (e) e.focus({ preventScroll: true }); }
  function teilWaehlen(x) { teil = x; msg(''); teilZeigen(); fokus($('stTeilH')); }
  function teilZeigen() { $('stBereich').setAttribute('data-teil', teil); TEILE.forEach(function (x) { var k = $('stT-' + x[0]); if (!k) return; if (x[0] === teil) { k.setAttribute('aria-current', 'true'); $('stTeilH').textContent = x[1]; } else k.removeAttribute('aria-current'); }); }
  function seite() {
    var d = $('stBereich'), h = document.documentElement, app = $('app'); if (!d || !$('es-fach')) return; var da = !!app && app.getAttribute('data-ansicht') === 'einst' && !$('es-fach').hidden, ja = da && d.open && !d.hidden && h.classList.contains('ber-an') && weit();
    if (!da && warSeite) d.open = false; // verlassen: „Für Fachkräfte“ zeigt danach wieder die ganze Seite
    if (ja === warSeite) return; warSeite = ja; h.classList.toggle('st-seite', ja); teil = 'aus';
    [['stSpalten', 'pc-spalten'], ['stLinks', 'pc-links'], ['stRechts', 'pc-mitte'], ['stKopf', 'pc-kopf']].forEach(function (x) { $(x[0]).classList.toggle(x[1], ja); }); ['stKopf', 'stNav', 'stTeilH'].forEach(function (id) { $(id).hidden = !ja; });
    var k = $('stKopf'), n = $('stNav'); k.textContent = ''; n.textContent = ''; if (ja) {
      var z = document.createElement('div'), t = document.createElement('h2'); z.className = 'pc-kopfzeile'; t.className = 'pc-titel'; t.textContent = 'Statistik'; t.tabIndex = -1; t.id = 'stTitel';
      z.appendChild(pcKnopf('pc-link pc-zurueck', '← Alle Fälle', 'stZurueck', function () { var b = document.querySelector('#appnav [data-ansicht="start"]'); if (b) b.click(); })); z.appendChild(t); k.appendChild(z);
      TEILE.forEach(function (x) { n.appendChild(pcKnopf('pc-thema', x[1], 'stT-' + x[0], function () { teilWaehlen(x[0]); })); });
      n.appendChild(pcKnopf('pc-link', 'Statistik ein- oder ausschalten', 'stSchalterZeigen', function () { d.open = false; seite(); fokus($('stAnBtn')); })); teilZeigen();
    }
    zeichnen(); if (ja) { window.scrollTo(0, 0); fokus($('stTitel')); }
  }
  function schalten() {
    if (unlesbar()) { msg('st.f.technik'); return; } // Zurücksetzen (mit Nachfrage) bleibt möglich
    var s = lesen() || leer(false);
    if (s.an) { abschluss(); s = lesen() || s; } // vor dem Ausschalten: laufenden Check noch zählen (Prüfer-Fund 6, 13.12.2026)
    s.an = !s.an;
    if (sichern(s) === false) { msg('st.f.technik'); return; }
    if (!s.an && SB()) SB().vergessen();
    msg(''); zeichnen(); if (ui.geaendert) ui.geaendert();
  }
  function dateiAus(name, text, typ) {
    letzteAusgabe = { name: name, text: text };
    var m = $('stMsg');
    if (ui.native() && ui.nativDatei) return Promise.resolve(ui.nativDatei(name, text, m)).then(function () { return 'app'; });
    try {
      var url = URL.createObjectURL(new Blob([text], { type: typ }));
      var a = document.createElement('a'); a.href = url; a.download = name; a.hidden = true;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 4000);
      msg('st.fertig', { name: name });
    } catch (e) { msg('st.f.technik'); }
    return Promise.resolve('download');
  }
  var letzteAusgabe = null; // nur für Tests: { name, text }
  function csvAus() { abschluss(); var j = jahrWahl(), n = 'SoLo-Statistik-' + j + '.csv', zt = zeitWahl(), x; if (zt && !zt.ganz) n = 'SoLo-Statistik-' + zt.kurz.replace(' ', '-') + '.csv'; x = csv(anzeigeDaten(), j, zt, beratungen(zt), anpassungJetzt()); return dateiAus(n, x, 'text/csv;charset=utf-8'); }
  function leitungAus() { if (unlesbar()) { msg('st.f.technik'); return Promise.resolve(''); } abschluss(); var d = lesen() || leer(false); if (d.b || d.nr) { d.nr = (d.nr || 0) + 1; d.v = 2; if (sichern(d) === false) { msg('st.f.technik'); return Promise.resolve(''); } } var n = 'SoLo-Statistik-Geraet-' + monat() + '.json', x = datei(d); return dateiAus(n, x, 'application/json'); }
  function drucken() {
    abschluss();
    var j = jahrWahl(), m = anzeigeDaten(), g = 1 + fremdeDateien.length, art = ui.druckArt(), zt = zeitWahl(), e = beratungen(zt), t = anpassungJetzt(), nm = zt ? zt.kurz.replace(' ', '-') : j;
    if (art !== 'web') { ui.pdf(pdfSeiten(m, j, g, zt, e, t), 'SoLo-Statistik ' + nm, 'SoLo-Statistik-' + nm + '.pdf', $('stMsg'), art); return; }
    var alt = $('stBlatt'); if (alt) alt.remove();
    var blatt = druckBlatt(document, m, j, g, zt, e, t); document.body.appendChild(blatt);
    document.documentElement.classList.add('st-druck');
    var weg = function () { document.documentElement.classList.remove('st-druck'); var b = $('stBlatt'); if (b) b.remove(); window.removeEventListener('afterprint', weg); };
    window.addEventListener('afterprint', weg);
    try { window.print(); } catch (e) {}
    setTimeout(weg, 1000);
  }
  // Dateien anderer Geräte einlesen: jede einzeln streng prüfen; kaputte, fremde, doppelte und eigene Dateien werden abgelehnt
  function einlesen(dateien) {
    var eigenG = (lesen() || {}).g, fehlerListe = [];
    return Promise.all(Array.prototype.slice.call(dateien || [], 0, 500).map(function (f) {
      var name = String(f && f.name || '').replace(/[\u0000-\u001f\u007f‪-‮]/g, '').slice(0, 60);
      if (!f || f.size > MAX_DATEI) { fehlerListe.push(['st.f.datei', name]); return null; }
      var lesenP = typeof f.text === 'function' ? f.text() : new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(String(r.result)); }; r.onerror = rej; r.readAsText(f); });
      return lesenP.then(function (txt) {
        var o; try { o = ausDatei(txt); } catch (e) { fehlerListe.push(['st.f.datei', name]); return null; }
        if (o.g === eigenG) { fehlerListe.push(['st.f.eigen', name]); return null; }
        // Zweite Datei desselben Geräts (Prüfrunde 8, 19.12.2026, Test [stat-neuer]): Zähler steigen nur. Deshalb gilt je Monat und Code der höhere Wert,
        // gleich in welcher Reihenfolge; nie doppelt gezählt. Vorher blieb die ältere Datei stehen und neue Monate fehlten. Bringt sie nichts Neues: „schon eingelesen“.
        var alt = fremdeDateien.filter(function (x) { return x.g === o.g; })[0], mehr = false;
        if (alt) {
          var m = JSON.parse(JSON.stringify(alt.m));
          Object.keys(o.m).forEach(function (k) { m[k] = m[k] || {}; Object.keys(o.m[k]).forEach(function (c) { if (o.m[k][c] > (m[k][c] || 0)) { m[k][c] = o.m[k][c]; mehr = true; } }); });
          // Beratungen lassen sich ändern und löschen: Hier gilt die neuere Datei (höhere Nummer) ganz, nicht der höhere Wert
          if (o.nr && o.nr > (alt.nr || 0)) { alt.nr = o.nr; alt.s = o.s; alt.tn = o.tn; mehr = true; }
          if (!mehr) { fehlerListe.push(['st.f.doppelt', name]); return null; }
          alt.m = m; alt.name = name; return o;
        }
        fremdeDateien.push({ g: o.g, name: name, m: o.m, nr: o.nr, s: o.s, tn: o.tn }); return o;
      }, function () { fehlerListe.push(['st.f.datei', name]); return null; });
    })).then(function () {
      zeichnen();
      var m = $('stMsg'); if (m) m.textContent = fehlerListe.map(function (x) { return ui.t(x[0], { name: x[1] }); }).join(' ');
      return fehlerListe.length;
    });
  }
  function zuruecksetzen() {
    if (!ui.frage(ui.t('st.reset.frage'))) return false;
    var s = lesen() || leer(false), neu = Object.assign({ v: s.t ? 2 : 1, an: s.an, g: zufallG(), m: {} }, s.t ? { t: s.t } : null); // Themen der Stelle bleiben. Neue Gerätekennung: Zählung danach ist eigenständig, sonst nähme die Leitung je Monat nur den höheren Wert ([p4-stat])
    sitzung = { vg: null, gezaehlt: {}, aktuell: [] }; einmalSchon = {}; nachholen = {};
    if (sichern(neu) === false) { msg('st.f.technik'); return false; }
    zeichnen(); msg('st.reset.ok'); if (ui.geaendert) ui.geaendert(); return true;
  }
  function init(u) {
    ui = u;
    var an = $('stAnBtn'); if (!an) return;
    an.addEventListener('click', schalten);
    var d = $('stBereich'); if (d) d.addEventListener('toggle', function () { if (d.open) { abschluss(); zeichnen(); } seite(); });
    if (d && $('es-fach') && typeof MutationObserver === 'function' && $('app')) { var mo = new MutationObserver(seite); mo.observe($('app'), { attributes: true, attributeFilter: ['data-ansicht'] }); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] }); mo.observe($('es-fach'), { attributes: true, attributeFilter: ['hidden'] }); mo.observe(d, { attributes: true, attributeFilter: ['hidden'] }); weit(); if (breit && breit.addEventListener) breit.addEventListener('change', seite); }
    if ($('stJahr')) $('stJahr').addEventListener('change', zeichnen);
    if ($('stZeit')) $('stZeit').addEventListener('change', zeichnen);
    if ($('stCsv')) $('stCsv').addEventListener('click', csvAus);
    if ($('stDruck')) $('stDruck').addEventListener('click', drucken);
    if ($('stDatei')) $('stDatei').addEventListener('click', leitungAus);
    var ein = $('stEinDatei');
    if ($('stEinlesen') && ein) $('stEinlesen').addEventListener('click', function () { msg(''); ein.value = ''; ein.click(); });
    if (ein) ein.addEventListener('change', function () { var f = ein.files; einlesen(f).then(function () { ein.value = ''; }); });
    if ($('stNurGeraet')) $('stNurGeraet').addEventListener('click', function () { fremdeDateien = []; msg(''); zeichnen(); });
    if ($('stReset')) $('stReset').addEventListener('click', zuruecksetzen);
    zeichnen();
  }
  // Nach „Alles löschen“, Wechsel der Lizenz oder der Ansicht: eingelesene fremde Dateien und Sitzungsmerker vergessen
  function vergessen() { fremdeDateien = []; einmalSchon = {}; nachholen = {}; sitzung = { vg: null, gezaehlt: {}, aktuell: [] }; if (ui) { msg(''); zeichnen(); } }

  return {
    FORMAT: FORMAT, KAT: KAT, KAT_DE: KAT_DE, FEST: FEST, namen: namen, erlaubt: erlaubt, leer: leer, gueltig: gueltig, zaehlen: zaehlen, summe: summe, jahre: jahre,
    anzeige: anzeige, jahrAnzeige: jahrAnzeige, tabelle: tabelle, zelle: csvFeld, csv: csv, datei: datei, ausDatei: ausDatei, pdfSeiten: pdfSeiten, druckBlatt: druckBlatt, monat: monat,
    verbinden: verbinden, aktiv: aktiv, monatSumme: monatSumme, zaehle: zaehle, ergebnis: ergebnis, abschluss: abschluss,
    init: init, zeichnen: zeichnen, einlesen: einlesen, zuruecksetzen: zuruecksetzen, lesen: lesen, dateiAus: dateiAus, vergessen: vergessen, csvAus: csvAus, leitungAus: leitungAus, drucken: drucken,
    letzteAusgabe: function () { return letzteAusgabe; }
  };
})();
if (typeof module !== 'undefined') module.exports = Statistik;
