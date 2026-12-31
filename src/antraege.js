// „Meine Anträge“ in „Mein Ordner“ (Benchmark 01.12.2026, Paket ordner; Vorbild borger.dk „Mit Overblik“, Hamburg Wohngeld-App, BundID-Statusmonitor).
// Je Leistung aus der Antragsmappe ein Fortschritt: vorbereitet → abgeschickt → Bescheid da → ggf. Widerspruch. Den Stand setzt NUR der Nutzer.
// Speicher: lotse.antraege in Vorgaenge.DATEN (je Vorgang, verschlüsselt, mitkopiert, mitgelöscht). Texte: src/lang/antraege/<Sprache>.json
// (Schlüssel „ant.*“), Einfache Sprache: src/lang/einfach/antraege.json. Nicht in „SoLo Pflege & Rente“ (scripts/build.js: ohne 'antraege').
// Alte Stände (vor diesem Modul): ohne eigenen Eintrag gilt eine gewählte Leistung als „vorbereitet“, mit Haken „Abschicken“ der Mappe als
// „abgeschickt“ (ohne Datum). Es wird nichts umgeschrieben (Migration beim Lesen).
//
// Rechtsgrundlagen (amtliche Fassung abgerufen am 01.12.2026: https://www.gesetze-im-internet.de/sgg/__88.html und
// https://www.gesetze-im-internet.de/vwgo/__75.html; unabhängige Prüfung 01.12.2026, stimmt mit der zuvor über lxgesetze.de geprüften Fassung überein):
//  - § 88 Abs. 1 SGG: Untätigkeitsklage frühestens nach Ablauf von sechs Monaten seit dem Antrag; Abs. 2: über einen Widerspruch drei Monate.
//    Liegt ein zureichender Grund vor, setzt das Gericht das Verfahren aus (Frist für die Behörde).
//  - § 75 VwGO (Verwaltungsgericht): nicht vor Ablauf von drei Monaten seit dem Antrag bzw. seit der Einlegung des Widerspruchs
//    (außer wegen besonderer Umstände früher); bei zureichendem Grund setzt das Gericht aus.
//  - Rechtsweg je Leistung (RECHTSWEG): Sozialgericht § 51 SGG (SGB II, III, V, VI, IX, XI, XII, AsylbLG), Kinderzuschlag/BuT nach § 6b BKGG:
//    § 15 BKGG, Elterngeld: § 13 BEEG. Verwaltungsgericht § 40 VwGO: Wohngeld, Unterhaltsvorschuss, BAföG, Rundfunkbeitrag, Wohnberechtigungsschein.
//    Unsicher oder anderer Rechtsweg (Kindergeld und Pauschbetrag: Finanzrechtsweg/AO; Landesblindengeld, Landespflegegeld, Mutterschaftsgeld,
//    Altersrente-Anfrage): keine Klage-Daten, nur „Nachfragen“ und Hinweis auf Beratung („möglich“ statt falscher Zusage).
//    Eingliederungshilfe (eingl) ebenfalls ohne Klage-Daten: SGB IX Teil 2 → Sozialgericht (§ 51 Abs. 1 Nr. 6a SGG, 6 Monate), bei Kindern mit
//    seelischer Behinderung aber Jugendamt nach § 35a SGB VIII → Verwaltungsgericht (§ 40 VwGO, 3 Monate nach § 75 VwGO). Die Karte deckt beides ab,
//    die App kennt den Träger nicht (unabhängige Prüfung 01.12.2026; gesetze-im-internet.de/sgg/__51.html, /vwgo/__75.html, Abruf 01.12.2026).
//  - Rechnung: Eingang beim Amt unbekannt → SoLo rechnet vorsichtig mit 4 Tagen Postlauf ab „abgeschickt am“ (nie ein zu früher Tag).
//    Ende der Frist nach § 64 SGG / § 57 VwGO i. V. m. § 222 ZPO (Monatsfrist, Samstag/Sonntag/Feiertag → nächster Werktag); Klage ab dem Tag danach.
//  - Widerspruchsfrist nach einem Bescheid: Rechenkern der Fristen (FristenOrdner.widerspruch: 4. Tag nach Aufgabe zur Post § 37 Abs. 2 SGB X,
//    1 Monat § 84 SGG); in die Fristen nur auf Knopfdruck („Frist merken“). Wohnberechtigungsschein und Rundfunkbeitrag (Landes-VwVfG): Ende
//    vorsichtig ab dem 3. Tag (LAND_VWVFG, Begründung in src/fristen.js bei bekanntgabe). Für das früheste Klage-Datum (untaetigAb) bleiben
//    4 Tage (späteres Datum = sichere Seite).
var Antraege = (function () {
  'use strict';
  /* global Aenderung, AenderungApp, AntragsStand */
  var RE_TAG = /^\d{4}-\d\d-\d\d$/;
  var STATUS = ['vor', 'ab', 'bescheid', 'wid'];
  var POST = 4;
  var RECHTSWEG = {
    sgg: ['kiz', 'ggeld', 'but', 'gsa', 'hlu', 'hzp', 'blh', 'asylblg', 'alg1', 'bab', 'krankengeld', 'kkg', 'zuzahl', 'pflege', 'pflegeplus', 'emrente', 'arbeit', 'ausweis', 'elterngeld'],
    vwgo: ['wohngeld', 'uvg', 'bafoeg', 'rundfunk', 'wbs']
  };
  // Stelle für die Frist „Widerspruch“ (Wort im Titel, src/fristen.js); unbekannt → allgemeines Wort „Widerspruch, Einspruch oder Klage“
  // Bescheide nach Landes-VwVfG (Landesbehörde): Widerspruchsfrist vorsichtig mit 3 Tagen Postlauf (FristenOrdner.bekanntgabe, post: 3)
  var MIT_ANTRAG = ['ggeld', 'wohngeld', 'kiz', 'kindergeld', 'uvg', 'but', 'wbs', 'gsa', 'elterngeld', 'bafoeg', 'pflege', 'pflegeplus', 'lpg', 'rundfunk', 'alg1', 'ausweis', 'asylblg'], ZWEIT = { gsa: 'hlu', bafoeg: 'bab' };
  var LAND_VWVFG = ['wbs', 'rundfunk'];
  var STELLE = { ggeld: 'jc', wohngeld: 'wg', kiz: 'fk', pflege: 'pk', pflegeplus: 'pk', gsa: 'sa', hlu: 'sa' };
  // Leistungen mit Bescheid-Prüfung unter „Brief prüfen“ (erweiterungen/vorschau.js): Antrag → Teil der Prüfung
  var PRUEF = { ggeld: 'jc', wohngeld: 'wg', kiz: 'fk', gsa: 'sa', pflege: 'pk' }; // pflege: Pflegebescheid mit Gutachten (Lücke aus dem Prozesstest 13.12.2026)

  // Bescheid-Prüfung, Widerspruch und Fristberechnung nur für Beratungsstellen (src/app.js bescheidFrei, Test [ohne-bescheid]); ohne App (Node-Tests): ja
  function frei() { var B = typeof window !== 'undefined' ? window.SoloBeratung : null; return !B || !B.bescheid || B.bescheid(); }
  // Sonst gibt es den Schritt „Widerspruch“ nicht: Ein so gespeicherter Stand (z. B. von der Beratungsstelle) zeigt sich als „Bescheid da“ und bleibt gespeichert
  function schritte() { return frei() ? STATUS : STATUS.slice(0, 3); }
  function sicht(e) { return e.s === 'wid' && !frei() ? Object.assign({}, e, { s: 'bescheid' }) : e; }

  function gueltigerTag(s) { if (!RE_TAG.test(String(s || ''))) return false; var a = s.split('-').map(Number), d = new Date(Date.UTC(a[0], a[1] - 1, a[2])); return d.toISOString().slice(0, 10) === s; }
  function tagOderNull(s) { return gueltigerTag(s) ? s : null; }
  function zwei(n) { return (n < 10 ? '0' : '') + n; }
  function plusTage(s, n) { var a = s.split('-').map(Number), d = new Date(Date.UTC(a[0], a[1] - 1, a[2] + n)); return d.toISOString().slice(0, 10); }
  function diff(von, bis) { var t = function (s) { var a = s.split('-').map(Number); return Date.UTC(a[0], a[1] - 1, a[2]); }; return Math.round((t(bis) - t(von)) / 86400000); }
  function plusMonate(s, n) {
    var a = s.split('-').map(Number), m0 = a[1] - 1 + n, y = a[0] + Math.floor(m0 / 12), m = ((m0 % 12) + 12) % 12;
    var letzter = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return y + '-' + zwei(m + 1) + '-' + zwei(Math.min(a[2], letzter));
  }
  function F() { return typeof FristenOrdner !== 'undefined' ? FristenOrdner : (typeof globalThis !== 'undefined' && globalThis.FristenOrdner) || null; }
  function werktag(s) { var fo = F(); return fo && fo.werktag ? fo.werktag(s) : s; }

  function rechtsweg(id) { return RECHTSWEG.sgg.indexOf(id) >= 0 ? 'sgg' : RECHTSWEG.vwgo.indexOf(id) >= 0 ? 'vwgo' : null; }
  // Ab wann eine Untätigkeitsklage möglich ist: { tag, weg, monate, wid } oder null (kein Datum, anderer/unsicherer Rechtsweg, anderer Stand)
  function untaetigAb(id, e) {
    var weg = rechtsweg(id); if (!weg || !e) return null;
    var wid = e.s === 'wid', basis = wid ? e.wid : e.s === 'ab' ? e.ab : null;
    if (!gueltigerTag(basis)) return null;
    var monate = wid || weg === 'vwgo' ? 3 : 6;
    var ende = werktag(plusMonate(plusTage(basis, POST), monate));
    return { tag: plusTage(ende, 1), weg: weg, monate: monate, wid: wid };
  }

  // ---------- Daten ----------
  function leer() { return { v: 1, a: {} }; }
  function eintragSauber(x, id, innen) {
    if (!x || typeof x !== 'object' || STATUS.indexOf(x.s) < 0) return null;
    var e = { s: x.s, ab: tagOderNull(x.ab), bescheid: tagOderNull(x.bescheid), wid: tagOderNull(x.wid) };
    if (x.hatWid === true) e.hatWid = true; // Stand war schon „Widerspruch“, auch ohne Datum ([r9-wsb])
    // Anträge zu dieser Leistung mit Stand, Ergebnis und Vergleichsangaben (src/antragsstand.js); merkGez und wieder: Stand bei „Erledigt“ (src/aenderung-app.js)
    var ae = typeof Aenderung !== 'undefined' ? Aenderung : null, as = typeof AntragsStand !== 'undefined' ? AntragsStand : null, l = as && ae ? as.sauber(x.antr, function (st) { return ae.sauber(st, id); }) : [];
    if (l.length) e.antr = l; var mg = ae && x.merkGez ? ae.sauber(x.merkGez, id) : null; if (mg) { e.merkGez = mg; if (x.wieder === true) e.wieder = true; }
    // Ein Schritt zurück (src/antragsstand.js): der Eintrag vor dem letzten Wechsel, darin nie noch einer
    var zv = as && ae && x.zurueck && gueltigerTag(x.zurueck.tag) && !innen ? eintragSauber(x.zurueck.e, id, true) : null; if (zv) { e.zurueck = { tag: x.zurueck.tag, e: zv }; if (l.length && /^(wid|ab)$/.test(x.zweifel)) e.zweifel = x.zweifel; }
    return e;
  }
  // Merker der Ansicht „Das ändert sich für dich“ (src/aenderung-app.js): f = „Bekommst du schon etwas?“ beantwortet, w = weggeklickte Änderungen (Prüfzahlen), q = Antworten auf Rückfragen
  function xSauber(x) {
    if (!x || typeof x !== 'object') return null;
    var RE = /^[0-9a-f]{8}$/, o = {}, q = {}; if (x.f === 1) o.f = 1;
    var w = (Array.isArray(x.w) ? x.w : []).filter(function (s) { return RE.test(s); }).slice(-60); if (w.length) o.w = w;
    ['u', 'k'].forEach(function (k) { var a = x.q && x.q[k]; if (Array.isArray(a) && RE.test(a[0]) && typeof a[1] === 'boolean') q[k] = [a[0], a[1]]; }); if (Object.keys(q).length) o.q = q;
    return Object.keys(o).length ? o : null;
  }
  // Eintrag nach „Stand ändern“: Datum je Stand; die Liste der Anträge bleibt.
  function ausFormular(alt, wahl, v) {
    var e = { s: wahl, ab: alt.ab || null, bescheid: alt.bescheid || null, wid: alt.wid || null };
    if (wahl === 'wid' || (wahl === 'bescheid' && (alt.s === 'wid' || alt.hatWid))) e.hatWid = true;
    if (wahl !== 'vor') e[wahl] = v || null;
    ['antr', 'merkGez', 'wieder'].forEach(function (k) { if (alt[k]) e[k] = alt[k]; });
    return e;
  }
  function normiere(json) {
    var d; try { d = typeof json === 'string' ? JSON.parse(json) : json; } catch (e) { d = null; }
    var x = leer();
    if (!d || typeof d !== 'object' || !d.a || typeof d.a !== 'object') return x;
    Object.keys(d.a).slice(0, 60).forEach(function (id) {
      if (!/^[a-zA-Z0-9]{1,24}$/.test(id)) return;
      var e = eintragSauber(d.a[id], id); if (e) x.a[id] = e;
    });
    var m = xSauber(d.x); if (m) x.x = m;
    return x;
  }

  // =====================================================================
  // Oberfläche
  // =====================================================================
  var ctx = null, daten = null, geladen = false, uhrTest = null, ladeNr = 0;
  var speicher = {
    laden: function (cb) { try { cb(localStorage.getItem('lotse.antraege')); } catch (e) { cb(null); } },
    schreiben: function (text, cb) { try { localStorage.setItem('lotse.antraege', text); cb(null); } catch (e) { cb(e); } }
  };
  function speicherOrt(s) { if (s && s.laden) speicher.laden = s.laden; if (s && s.schreiben) speicher.schreiben = s.schreiben; }
  var $ = function (id) { return document.getElementById(id); };
  function t(k, p) { return ctx.t(k, p); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopfEl(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function heute() { if (uhrTest) return uhrTest; var d = new Date(); return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()); }
  function datumText(s) { return ctx.datum(new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))); }
  function datumDe(s) { var a = s.split('-'); return +a[2] + '.' + +a[1] + '.' + a[0]; }
  function bereit() { return !!(ctx && geladen && daten); }
  function sichern() {
    var ok = true;
    try { speicher.schreiben(JSON.stringify(daten), function (err) { if (err) ok = false; }); } catch (e) { ok = false; }
    return ok;
  }

  // Liste: gewählte Leistungen der Antragsmappe und alle mit eigenem Stand. [{ id, name, e (Stand), eigen (eigener Eintrag) }]
  function liste() {
    if (!bereit()) return [];
    var gew = []; try { gew = ctx.gewaehlt ? ctx.gewaehlt() || [] : []; } catch (x) { gew = []; }
    var altAb = false; try { altAb = !!(ctx.altAbgeschickt && ctx.altAbgeschickt()); } catch (x) { altAb = false; }
    var out = [], da = {};
    gew.forEach(function (id) {
      if (da[id]) return; da[id] = true;
      var e = daten.a[id];
      out.push({ id: id, e: e || { s: altAb ? 'ab' : 'vor', ab: null, bescheid: null, wid: null }, eigen: !!e });
    });
    Object.keys(daten.a).forEach(function (id) { if (!da[id]) { da[id] = true; out.push({ id: id, e: daten.a[id], eigen: true }); } });
    // Mit SoLo erstellt, aber nicht in der Mappe gewählt (Laientest 29.12.2026: Der Wohnberechtigungsschein fehlte, Test [laien-formulare]). hlu und bab teilen sich den Antrag mit gsa und bafoeg
    MIT_ANTRAG.forEach(function (id) { if (da[id] || (ZWEIT[id] && da[ZWEIT[id]])) return; var x = { id: id, e: { s: 'vor', ab: null, bescheid: null, wid: null }, eigen: false }; if (fertig(x)) { da[id] = true; out.push(x); } });
    return out;
  }
  function name(id) { try { return ctx.name ? ctx.name(id) : id; } catch (x) { return id; } }

  // Wirklich vorbereitet (David 28.12.2026): Stand selbst gesetzt, oder SoLo hat ein Formular, ein Blatt oder einen Brief dazu erzeugt (ctx.erstellt). Test [vorbereitet-echt]
  function fertig(x) { if (x.eigen || x.e.s !== 'vor') return true; try { return !!(ctx.erstellt && ctx.erstellt(x.id)); } catch (e) { return false; } }
  // Kurzstand für die Zeile „Meine Anträge“ in „Mein Ordner“: { n, text, warn } oder null (keine Anträge)
  function stand() {
    var l = liste(); if (!l.length) return null;
    var z = {}; l.forEach(function (x) { var s = sicht(x.e).s; if (fertig(x)) z[s] = (z[s] || 0) + 1; }); // nur Ausgewähltes zählt nicht als „Vorbereitet“; text ist dann leer
    var h = heute(), warn = l.some(function (x) { var u = untaetigAb(x.id, sicht(x.e)); return !!(u && h >= u.tag); });
    var teile = STATUS.filter(function (s) { return z[s]; }).map(function (s) { return t('ant.zaehl', { s: t('ant.s.' + s), n: z[s] }); });
    return { n: l.length, text: teile.join(' · ') || t('ant.gewaehlt', { n: l.length }), warn: warn }; // noch nichts vorbereitet: „1 ausgewählt“ statt einer leeren Zeile
  }
  // Für die Karte „Als Nächstes“ (nur, wenn es keine offene Frist gibt): lange keine Antwort vor „noch abschicken“
  function naechstes() {
    var l = liste(); if (!l.length) return null;
    var h = heute();
    var lang = l.filter(function (x) { var u = untaetigAb(x.id, sicht(x.e)); return !!(u && h >= u.tag); })[0];
    if (lang) { var b = lang.e.s === 'wid' ? lang.e.wid : lang.e.ab; return { titel: t('ant.n.nachfragen', { name: name(lang.id) }), datum: t('ant.st.warten', { n: diff(b, h) }), warn: true }; }
    var begonnen = false; try { begonnen = !!(ctx.mappeBegonnen && ctx.mappeBegonnen()); } catch (x) { begonnen = false; }
    var offen = begonnen ? l.filter(function (x) { return x.e.s === 'vor'; }) : [], vor = offen.filter(fertig)[0] || offen[0]; // nur ausgewählt: erst ausfüllen
    if (vor) return { titel: t(fertig(vor) ? 'ant.n.abschicken' : 'ant.n.ausfuellen', { name: name(vor.id) }), datum: '', warn: false };
    return null;
  }

  // ---------- Musterschreiben „Sachstandsanfrage“ (immer Deutsch, förmlich) ----------
  // Ohne Angaben bleiben Lücken [ … ] zum Ausfüllen. Empfänger nur aus der Antragsmappe (dort nie ein unsicherer Empfänger, sonst Lücke).
  function brief(id, e, f) {
    f = f || {};
    var wid = e.s === 'wid', leist = f.leistung || '[Leistung]';
    var basis = wid ? e.wid : e.ab, dat = basis ? datumDe(basis) : '[Datum]';
    var ich = (f.ich || []).filter(Boolean).slice(0, 4), an = (f.an || []).filter(Boolean).slice(0, 6);
    var b = (ich.length ? ich : [f.geheim ? '[Name]' : '[Name, Anschrift]']).concat(['', ''], an.length ? an : ['[Name und Anschrift der Stelle]'], ['', (f.geheim ? '' : (f.ort || '[Ort]') + ', ') + (f.datum || '[Datum]'), '',
      'Aktenzeichen: [falls bekannt]', '',
      wid ? 'Sachstandsanfrage zu meinem Widerspruch vom ' + dat + ' (' + leist + ')' : 'Sachstandsanfrage zu meinem Antrag auf ' + leist + ' vom ' + dat, '',
      'Sehr geehrte Damen und Herren,', '',
      wid ? 'am ' + dat + ' habe ich Widerspruch gegen Ihren Bescheid eingelegt. Bis heute habe ich keinen Widerspruchsbescheid erhalten.'
        : 'am ' + dat + ' habe ich ' + leist + ' beantragt. Bis heute habe ich keinen Bescheid erhalten.',
      'Bitte teilen Sie mir mit, wie weit die Bearbeitung ist und wann ich mit einer Entscheidung rechnen kann. Falls noch Unterlagen fehlen, nennen Sie mir diese bitte.']);
    var u = untaetigAb(id, e), h = f.heute || heute();
    if (u && h >= u.tag && !f.ohneKlage) b.push('Seit ' + (wid ? 'meinem Widerspruch' : 'meinem Antrag') + ' sind mehr als ' + (u.monate === 6 ? 'sechs' : 'drei') + ' Monate vergangen. Ich bitte Sie, innerhalb von zwei Wochen zu entscheiden. Andernfalls behalte ich mir vor, Untätigkeitsklage zu erheben (' + (u.weg === 'sgg' ? '§ 88 SGG' : '§ 75 VwGO') + ').');
    else b.push('Für eine Antwort innerhalb von zwei Wochen danke ich Ihnen.');
    if (f.geheim) b.push('', OrtGeheim.TEXT.satz);
    return b.concat(['', 'Mit freundlichen Grüßen', '', '[Unterschrift]']).join('\n');
  }

  function A() { return typeof AenderungApp !== 'undefined' && AenderungApp ? AenderungApp : null; }

  // ---------- Seite „Meine Anträge“ ----------
  var offenForm = null;
  function meldung(box, text, rueck) {
    if (!box) return;
    box.textContent = ''; box.appendChild(document.createTextNode(text));
    if (rueck) { var nr = ladeNr; box.appendChild(document.createTextNode(' ')); box.appendChild(knopfEl('linkbtn', t('fri.rueck'), function () { box.textContent = ''; if (nr === ladeNr && bereit()) rueck(); })); }
  }
  function setzen(id, e) {
    var alt = daten.a[id] ? JSON.parse(JSON.stringify(daten.a[id])) : null;
    if (e) daten.a[id] = e; else delete daten.a[id];
    if (!sichern()) { if (alt) daten.a[id] = alt; else delete daten.a[id]; return false; }
    return true;
  }
  function schritteEl(e, nurGewaehlt) {
    var ST = schritte(), ol = el('ol', 'ant-schritte' + (ST.length < 4 ? ' drei' : '')); ol.setAttribute('aria-label', t('ant.schritte'));
    var i = ST.indexOf(e.s);
    ST.forEach(function (s, j) {
      var li = el('li', j < i ? 'fertig' : j === i ? 'jetzt' : (s === 'wid' ? 'kann' : '')); li.appendChild(el('span', 'ant-punkt', j < i ? '✓' : String(j + 1))).setAttribute('aria-hidden', 'true');
      li.appendChild(el('span', 'ant-st', t(nurGewaehlt && s === 'vor' ? 'ant.s.gew' : 'ant.s.' + s)));
      if (j === i) li.setAttribute('aria-current', 'step');
      ol.appendChild(li);
    });
    return ol;
  }
  function eintragEl(x, h) {
    var id = x.id, e = sicht(x.e), art = el('article', 'ant-e'); art.id = 'ant-' + id;
    art.appendChild(el('h3', 'ant-titel', name(id)));
    var gew = !fertig(x); art.appendChild(schritteEl(e, gew)); // gleiche Quelle wie im Ordner (stand()): nur ausgewählt ist nicht vorbereitet
    var basis = e.s === 'ab' ? e.ab : e.s === 'wid' ? e.wid : e.s === 'bescheid' ? e.bescheid : null;
    var st = el('p', 'ant-stand');
    if (e.s === 'vor') st.textContent = t(gew ? 'ant.st.gew' : 'ant.st.vor');
    else if (e.s === 'bescheid' && !basis && (e.antr || []).some(function (a) { return a.dieser && a.ergebnis === 'bewilligt'; })) st.textContent = t('ant.s.bescheid'); // läuft schon: nicht nach dem Datum für eine Widerspruchsfrist fragen
    else st.textContent = basis ? t('ant.st.' + e.s, { datum: datumText(basis) }) : t('ant.st.' + e.s + '.ohne');
    art.appendChild(st);
    if ((e.s === 'ab' || e.s === 'wid') && basis && diff(basis, h) > 0) art.appendChild(el('p', 'small muted ant-warten', t('ant.st.warten', { n: diff(basis, h) })));
    // Bescheid da: Widerspruchsfrist aus dem Rechenkern der Fristen, merken nur auf Knopfdruck
    var fo = F();
    // Vorher schon Widerspruch eingelegt: Widerspruchsbescheid (Klage) oder neuer Bescheid? Frist neutral merken, die Bescheid-Prüfung fragt nach ([r9-wsb])
    var nachWid = e.s === 'bescheid' && (e.hatWid || !!e.wid) && (!e.wid || !basis || e.wid <= basis);
    if (e.s === 'bescheid' && !frei()) art.appendChild(el('p', 'ant-beratung', t(x.e.s === 'wid' && !(x.e.wid && x.e.bescheid > x.e.wid) /* der gespeicherte Bescheid ist neuer als der Widerspruch: eigene Fristen */ ? 'ant.beratung.laeuft' : 'ant.beratung')));
    else if (e.s === 'bescheid' && basis && fo && fo.widerspruch) {
      var post = LAND_VWVFG.indexOf(id) >= 0 ? 3 : undefined;
      var r = fo.widerspruch(basis, null, null, post);
      if (r && r.bis) {
        var wb = el('p', 'ant-wid' + (r.bis >= h ? '' : ' muted'), t(r.bis >= h ? 'ant.wid.bis' : 'ant.wid.vorbei', { datum: datumText(r.bis) })); art.appendChild(wb);
        if (r.bis >= h && fo.knopf) art.appendChild(fo.knopf(function () { return nachWid ? { art: 'frist', stelle: STELLE[id] || 'andere', bis: r.bis, quelle: 'antrag' } : { art: 'wid', stelle: STELLE[id] || 'andere', basis: post ? { datum: basis, post: 3 } : { datum: basis }, quelle: 'antrag' }; }));
      }
    }
    var zu = A() && x.eigen ? A().zusatz(id, x.e) : null; if (zu) art.appendChild(zu); // „Bescheid da“: bewilligt?
    // Abgeschickt / Widerspruch eingelegt: Nachfragen, später Untätigkeitsklage
    if (e.s === 'ab' || e.s === 'wid') art.appendChild(untaetigEl(id, e, h));
    if (e.s === 'vor' && ctx.veraltet && ctx.veraltet(id)) art.appendChild(el('p', 'warn ant-neu', t('ant.neuForm'))); // Angaben nach dem Erzeugen der Formulare geändert
    var btns = el('div', 'btns');
    if (e.s === 'vor' && ctx.ausfuellen && ctx.ausfuellen(id)) { var af = knopfEl('btn ' + haupt() + ' klein ant-ausfuellen', t('ant.ausfuellen'), function () { ctx.ausfuellen(id)(); }); btns.appendChild(af); }
    if (e.s === 'vor' && ctx.mappe) btns.appendChild(knopfEl('btn ghost klein', t('ant.mappe'), function () { ctx.mappe(id); }));
    // Bescheid da: direkt zur Bescheid-Prüfung („Brief prüfen“ mit der passenden Stelle, Datum des Bescheids übernommen; Prozesstest 13.12.2026)
    if (e.s === 'bescheid' && !frei()) { if (ctx.stelle) btns.appendChild(knopfEl('btn ghost klein ant-stelle', t('bb.h'), ctx.stelle)); }
    else if (e.s === 'bescheid' && PRUEF[id] && ctx.bescheid) { var bp = knopfEl('btn ' + haupt() + ' klein ant-bescheid', t('ant.bescheid'), function () { ctx.bescheid(PRUEF[id], e.bescheid || null, nachWid); }); btns.appendChild(bp); }
    var ab = knopfEl('btn ghost klein', t('ant.aendern'), function () { formEl(art, x, ab); });
    ab.setAttribute('aria-expanded', 'false'); ab.className += ' ant-aendern-btn';
    btns.appendChild(ab);
    if (x.eigen) btns.appendChild(knopfEl('linkbtn ant-weg', t('ant.entfernen'), function () {
      var alt = daten.a[id];
      if (!setzen(id, null)) { meldung($('antMsg'), t('fri.fehler')); return; }
      neu(); meldung($('antMsg'), t('ant.entfernt'), function () { if (!daten.a[id] && setzen(id, alt)) neu(); });
      var hh = $('antH'); if (hh) hh.focus();
    }));
    art.appendChild(btns);
    if (offenForm === id) formEl(art, x, ab);
    return art;
  }
  function untaetigEl(id, e, h) {
    var box = el('div', 'ant-ut'), u = untaetigAb(id, e), jetzt = !!(u && h >= u.tag);
    if (jetzt) box.appendChild(el('p', 'warn ant-ut-jetzt', t('ant.ut.jetzt')));
    var d = el('details', 'mehr ant-ut-det'); d.appendChild(el('summary', null, t('ant.ut.h')));
    if (jetzt) d.open = false;
    d.appendChild(el('p', null, t('ant.ut.frage')));
    if (!frei()) { /* Nachfragen ja, Untätigkeitsklage und berechnetes Datum nein */ } else if (u) {
      d.appendChild(el('p', null, t('ant.ut.' + u.weg + '.' + (u.wid ? 'wid' : 'antrag'), { datum: datumText(u.tag) })));
      d.appendChild(el('p', 'small', t('ant.ut.post')));
      d.appendChild(el('p', 'small', t('ant.ut.grund')));
      // Private Pflegeversicherung: kein Verwaltungsakt, keine Untätigkeitsklage nach § 88 SGG (die App kennt die Versicherungsart nicht)
      if (id === 'pflege' || id === 'pflegeplus') d.appendChild(el('p', 'small ant-ut-privat', t('ant.ut.privat')));
    } else if (!rechtsweg(id)) d.appendChild(el('p', 'small', t('ant.ut.offen')));
    // Musterschreiben
    var bd = el('details', 'mehr ant-brief'); bd.appendChild(el('summary', null, t('ant.brief')));
    bd.appendChild(el('p', 'small', t('ant.brief.t')));
    var ta = el('textarea', 'ms-text ant-brief-text'); ta.rows = 14; ta.lang = 'de'; ta.dir = 'ltr'; ta.id = 'antBrief-' + id;
    var l = el('label', 'vh', t('ant.brief')); l.htmlFor = ta.id; bd.appendChild(l);
    var fuellen = function () {
      var ab = ctx.absender ? ctx.absender() : { zeilen: [], ort: '' }, an = [];
      try { an = ctx.empfaenger ? (ctx.empfaenger(id) || []).filter(function (z) { return z.indexOf('____') < 0; }) : []; } catch (x) { an = []; }
      // Unterhaltsvorschuss, und der Wohnort soll vor dem anderen Elternteil geheim bleiben: nur der Name (src/ort-geheim.js)
      var og = window.OrtGeheim ? OrtGeheim.fuer(id) : '';
      if (og) ab = { zeilen: OrtGeheim.nurName(ab.zeilen, ab.name), ort: '' };
      ta.value = brief(id, e, { leistung: ctx.nameDe ? ctx.nameDe(id) : id, ich: ab.zeilen, ort: ab.ort, an: an, datum: datumDe(heute()), heute: h, geheim: og, ohneKlage: !frei() });
    };
    bd.addEventListener('toggle', function () { if (bd.open && !ta.value) fuellen(); });
    bd.appendChild(ta);
    var msg = el('p', 'small'); msg.setAttribute('aria-live', 'polite');
    if (ctx.textAusgeben) { var bb = el('div', 'btns'); bb.appendChild(knopfEl('btn klein', t('ant.brief.aus'), function () { if (!ta.value) fuellen(); ctx.textAusgeben(ta.value, 'Sachstandsanfrage', msg); })); bd.appendChild(bb); }
    bd.appendChild(msg);
    d.appendChild(bd);
    box.appendChild(d);
    return box;
  }
  // „Stand ändern“: vier Möglichkeiten und (freiwillig) das Datum dazu
  function formEl(art, x, ausloeser) {
    var alt = art.querySelector('form.ant-form'); if (alt) { alt.remove(); offenForm = null; ausloeser.setAttribute('aria-expanded', 'false'); return; }
    offenForm = x.id; ausloeser.setAttribute('aria-expanded', 'true');
    var f = el('form', 'ant-form'); f.setAttribute('novalidate', '');
    var fs = el('fieldset'); fs.appendChild(el('legend', null, t('ant.f.stand')));
    var gezeigt = sicht(x.e).s, wahl = gezeigt;
    var feldBox = el('div', 'field'), lab = el('label'), inp = el('input'); inp.type = 'date'; inp.id = 'antDatum-' + x.id; lab.htmlFor = inp.id;
    var hint = el('p', 'small muted', t('ant.f.datum.t'));
    var zeigeFeld = function () {
      feldBox.hidden = wahl === 'vor';
      if (wahl !== 'vor') { lab.textContent = t('ant.f.' + wahl); inp.value = A() && !(gezeigt !== x.e.s && wahl === gezeigt) && !AntragsStand.datumGilt(x.e, wahl) ? '' : x.e[wahl] || ''; inp.max = heute(); }
    };
    schritte().forEach(function (s) {
      var r = el('input'); r.type = 'radio'; r.name = 'antS-' + x.id; r.id = 'antS-' + x.id + '-' + s; r.value = s; r.checked = s === wahl;
      r.addEventListener('change', function () { wahl = s; zeigeFeld(); });
      var l = el('label', 'ant-wahl'); l.htmlFor = r.id; l.appendChild(r); l.appendChild(document.createTextNode(' ' + t('ant.s.' + s)));
      fs.appendChild(l);
    });
    f.appendChild(fs);
    feldBox.appendChild(lab); feldBox.appendChild(inp); feldBox.appendChild(hint); f.appendChild(feldBox);
    var m = el('p', 'msg'); m.setAttribute('role', 'status');
    var s = el('button', 'btn klein', t('ant.speichern')); s.type = 'submit';
    f.appendChild(s); f.appendChild(m);
    zeigeFeld();
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var v = inp.value;
      if (wahl !== 'vor' && v && !gueltigerTag(v)) { m.textContent = t('ant.f.datum.t'); inp.focus(); return; }
      if (wahl !== 'vor' && v && v > heute()) { m.textContent = t('ant.datum.zukunft'); inp.focus(); return; }
      if (gezeigt !== x.e.s && wahl === gezeigt && v === (x.e.bescheid || '')) { offenForm = null; neu(); return; } // nichts geändert: Der Stand „Widerspruch“ der Beratungsstelle bleibt gespeichert
      var e = ausFormular(x.e, wahl, v);
      // Nur das Datum berichtigt: laufenden Stand der Beratungsstelle behalten (Prüfer 29.12.2026). Ein späterer Bescheid ist aber ein neuer (z. B. über den Widerspruch): Dann gelten wieder Fristen, das darf „Das läuft schon“ nicht verdecken (Prüfer 30.12.2026)
      var neuerBescheid = !!v && (x.e.wid ? v > x.e.wid : !!x.e.bescheid && v > x.e.bescheid);
      if (gezeigt !== x.e.s && wahl === gezeigt && !neuerBescheid) { e = ausFormular(x.e, 'bescheid', v); e.s = x.e.s; }
      if (A()) e = AenderungApp.beimSpeichern(x.id, x.e, e); // Angaben von heute merken
      if (!setzen(x.id, e)) { m.textContent = t('fri.fehler'); return; }
      offenForm = null; neu();
      var neuArt = $('ant-' + x.id), h3 = neuArt && neuArt.querySelector('h3');
      meldung($('antMsg'), t('ant.gespeichert', { name: name(x.id) }));
      if (h3) { h3.setAttribute('tabindex', '-1'); h3.focus(); }
    });
    // Direkt unter die eigene Knopfzeile (Eltern des Auslösers): art.querySelector('.btns') fand auch verschachtelte Knopfzeilen
    // (z. B. im Untätigkeits-Kasten „Sachstandsanfrage“), dann warf insertBefore NotFoundError und „Ändern“ öffnete nichts (05.12.2026)
    var kz = ausloeser.parentNode;
    art.insertBefore(f, kz && kz.parentNode === art ? kz.nextSibling : null);
    var erste = fs.querySelector('input:checked') || fs.querySelector('input'); if (erste) erste.focus();
  }
  // Ein gefüllter Hauptknopf je Seite (docs/SEITEN-AUFBAU.md): der erste nächste Schritt, die übrigen als Nebenknopf
  var hauptDa = false;
  function haupt() { if (hauptDa) return 'ghost'; hauptDa = true; return 'primary'; }
  function render() {
    hauptDa = false;
    var box = $('antListe'); if (!box || !ctx) return;
    var seite = $('ordnerAntraege'); if (seite && seite.hidden) return;
    alleAuf = !!($('antAlle') && $('antAlle').open); box.textContent = '';
    if (!bereit()) return;
    var h = heute(), l = liste();
    if (A()) A().oben(box);
    if (!l.length) { box.appendChild(el('p', 'muted', t('ant.leer'))); alleEl(box); return; }
    l.forEach(function (x) { box.appendChild(eintragEl(x, h)); });
    if (A()) A().unten(box);
    alleEl(box);
  }
  // Jeder Antrag auch ohne Check: „Antrag ausfüllen lassen“ mit allen Leistungen (src/antragsweg-app.js), zugeklappt; Suchziel o-ausfuellen
  var alleAuf = false; // aufgeklappt bleibt aufgeklappt: Nach „← Zurück“ aus einem Antrag steht man wieder in der Liste (Fund 28.12.2026, Test [klick-ziele])
  function alleEl(box) {
    var ids = ctx.alleAusfuellen ? ctx.alleAusfuellen() : []; if (!ids.length || !ctx.ausfuellen) return;
    var d = el('details', 'mehr ant-alle'), r = el('div', 'btns'); d.id = 'antAlle'; d.open = alleAuf; d.appendChild(el('summary', null, t('ant.ausfuellen')));
    ids.forEach(function (id) { var f = ctx.ausfuellen(id); if (!f) return; var b = knopfEl('btn ghost klein', name(id), f); b.setAttribute('data-aw-alle', id); r.appendChild(b); }); d.appendChild(r); box.appendChild(d);
  }
  function neu() { if (ctx && ctx.neu) { try { ctx.neu(); } catch (e) {} } render(); if (A()) A().render(); }
  // Für src/aenderung-app.js: Daten ändern und sichern; scheitert das Speichern, bleibt der alte Stand
  function aendern(fn, still) { // still: ohne neu zu zeichnen
    if (!bereit()) return false; var alt = JSON.stringify(daten); fn(daten);
    if (!sichern()) { daten = JSON.parse(alt); return false; }
    if (!still) neu(); return true;
  }

  // ctx = { t, datum(d), gewaehlt() → [id], altAbgeschickt(), mappeBegonnen(), name(id), nameDe(id), empfaenger(id) → [Zeilen], absender() → { zeilen, ort },
  //         textAusgeben(text, titel, msg), mappe(id), neu(), alleAusfuellen() → [Leistungen, die der Antragsweg kann],
  //         ausfuellen(id) → Funktion, die den Antragsweg öffnet, oder null }
  function init(c) {
    ctx = c;
    speicher.laden(function (v) { daten = normiere(v); geladen = true; neu(); });
  }
  function neuLaden() {
    if (!ctx) return;
    ladeNr++; offenForm = null; geladen = false;
    var m = $('antMsg'); if (m) m.textContent = ''; if (A()) A().zuruecksetzen();
    speicher.laden(function (v) { daten = normiere(v); geladen = true; neu(); });
  }

  return {
    // Rechnung (Tests)
    rechtsweg: rechtsweg, untaetigAb: untaetigAb, normiere: normiere, ausFormular: ausFormular, brief: brief, STATUS: STATUS, RECHTSWEG: RECHTSWEG,
    // Oberfläche
    speicherOrt: speicherOrt, init: init, neuLaden: neuLaden, render: render, stand: stand, naechstes: naechstes,
    liste: function () { return liste().map(function (x) { return { id: x.id, s: x.e.s, ab: x.e.ab || '', fertig: fertig(x) }; }); },
    sprache: function () { if (bereit()) { render(); if (A()) A().render(); } },
    daten: function () { return bereit() ? daten : null; }, aendern: aendern, heute: heute, melde: function (text, rueck) { meldung($('antMsg'), text, rueck); },
    fuelltAus: function (id) { return !!(ctx.ausfuellen && ctx.ausfuellen(id)); },
    absender: function () { return ctx.absender ? ctx.absender() : { zeilen: [], ort: '' }; },
    empfaenger: function (id) { try { return ctx.empfaenger ? (ctx.empfaenger(id) || []).filter(function (z) { return z.indexOf('____') < 0; }) : []; } catch (x) { return []; } },
    ausgeben: function (text, titel, m) { if (ctx.textAusgeben) ctx.textAusgeben(text, titel, m); },
    vorbereiten: function (id) { var f = ctx.ausfuellen && ctx.ausfuellen(id); if (f) f(); else if (ctx.mappe) ctx.mappe(id); },
    uhr: function (s) { uhrTest = gueltigerTag(s) ? s : null; }
  };
})();
if (typeof globalThis !== 'undefined') globalThis.Antraege = Antraege;
if (typeof module !== 'undefined') module.exports = Antraege;
