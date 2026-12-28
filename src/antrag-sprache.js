// Sprachen für den Antragsweg (Auftrag David 25.12.2026): Alle Seiten von „Antrag ausfüllen lassen“ erscheinen in der gewählten App-Sprache.
// Die Fragen-Tabellen (src/fragen/), Bildschirme und Rechenteile bleiben deutsch und unverändert. Schlüssel = der deutsche Text; zusammengesetzte Texte
// stehen als Muster in den Sprachdateien („Wohnt {1} bei dir?“). Quelle: src/lang/antragsweg/<Sprache>.json, Liste der Texte: tools/antrag-texte.js.
// So funktioniert es: Der Bildschirm zeichnet deutsch. Ein MutationObserver ersetzt danach, noch bevor der Browser zeichnet, die sichtbaren Texte.
//  - Fehlt eine Übersetzung, bleibt der deutsche Text stehen (mit lang="de"). Was die Person selbst eingetragen hat (Felder, Namen), wird nie übersetzt.
//  - Gespeichert, gerechnet und in den Vordruck geschrieben wird immer mit den deutschen Werten; hier ändert sich nur die Anzeige.
//  - Vor jedem Tippen stehen auf dem Knopf kurz wieder die deutschen Worte: Einige Knöpfe vergleichen ihren eigenen Text („Entfernen“ → „Wirklich …?“).
//  - Teile zum Abschreiben und Abschicken (.aw-blatt: Blatt, Beiblatt, Brief) bleiben deutsch.
// Geladen wird eine Sprache erst beim Öffnen (Web: Datenblöcke solo-daten-awt-…, App: Dateien module/awt-….js; scripts/build.js antragsTexte).
/* global SprachLaden */
/* exported AntragSprache */
var AntragSprache = (function () {
  'use strict';
  var RTL = /^(ar|fa|fa-AF|ps)$/, NUR_DE = '.aw-blatt, [data-nur-deutsch], .de-netz' /* .de-netz: deutsche Zusatzzeile (src/denetz.js) */, SCHON = '[data-schon]', ATTR = ['aria-label', 'placeholder', 'title'];
  var texte = {}, fertige = {}, schluessel = null; // Sprache → { deutsch: Übersetzung }, Sprache → vorbereitete Muster
  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  // ---------- Übersetzen ----------
  function maske(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function bereite(o) {
    var f = { genau: Object.create(null), muster: [] };
    Object.keys(o).forEach(function (d) {
      if (!o[d]) return; var teile = d.split(/\{(\w+)\}/); if (teile.length === 1) { f.genau[d] = o[d]; return; }
      var namen = [], re = '', fest = 0; teile.forEach(function (t, i) { if (i % 2) { var nr = namen.indexOf(t); if (nr >= 0) re += '\\' + (nr + 1); else { namen.push(t); re += '(.+?)'; } } else { re += maske(t); fest += t.replace(/[^A-Za-zÄÖÜäöüß]/g, '').length; } });
      f.muster.push({ anfang: teile[0], ende: teile[teile.length - 1], fest: fest, namen: namen, re: new RegExp('^' + re + '$'), ziel: o[d] });
    });
    f.muster.sort(function (a, b) { return b.fest - a.fest; }); return f; // das genaueste Muster zuerst
  }
  function fuer(l) { if (!fertige[l] && texte[l]) { fertige[l] = bereite(texte[l]); if (RTL.test(l)) { fertige[l].komma = '، '; fertige[l].strich = '؛ '; } } return fertige[l] || null; }
  var SATZ = /[.!?…]“? [A-ZÄÖÜ„]/;
  var ZAHL = /^[\d\s.,:;/()–+€%-]*$/;
  // → Übersetzung oder null. eigen: Menge der Texte, die die Person selbst eingetragen hat (Namen, Orte …)
  // Namen aus mehreren Wörtern zählen als ein Wort (K statt Leerzeichen), sonst trennt „Hatte {1} {2} Einnahmen?“ mitten im Namen
  var K = '\u2007', FEST = ['Diese Person', 'diese Person', 'dieser Person', 'Der andere Elternteil', 'der andere Elternteil', 'das Kind'];
  function kleben(s, eigen) { FEST.concat(Object.keys(eigen || {}).filter(function (n) { return n.length < 60 && n.indexOf(' ') > 0; })).forEach(function (n) { if (s.length > n.length && s.indexOf(n) >= 0) s = s.split(n).join(n.replace(/ /g, K)); }); return s; }
  function loesen(s) { return s.replace(/\u2007/g, ' '); }
  function finde(f, s0, eigen, tiefe) {
    var s = loesen(s0); if (f.genau[s]) return f.genau[s]; if (ZAHL.test(s)) return s; if (eigen && eigen[s]) return null; var eu = /^([\d.,]+) Euro$/.exec(s); if (eu && f.genau.Euro) return eu[1] + ' ' + f.genau.Euro; if (tiefe > 4) return null;
    var gross = s.charAt(0), a = f.genau[(gross === gross.toLowerCase() ? gross.toUpperCase() : gross.toLowerCase()) + s.slice(1)]; if (a) return a; s = tiefe ? s0 : kleben(s0, eigen);
    // Reihenfolge: Muster, dessen Platzhalter keinen ganzen Satz schlucken; dann Teil für Teil, wenn alles bekannt ist; dann Muster mit Sätzen im Platzhalter („Wichtig: {1}“); zuletzt halb Übersetztes
    var vor = halb, lose = loesen(s), arten = [function () { var r = muster(f, s, eigen, tiefe, true); return r === null && s !== lose ? muster(f, lose, eigen, tiefe, true) : r; }, function () { return teilen(f, s, eigen, tiefe); }, function () { return muster(f, s, eigen, tiefe, false); }], best = null, bestHalb = 0;
    for (var i = 0; i < 3; i++) { halb = 0; var r = arten[i](); if (r !== null && !halb) { halb = vor; return r; } if (r !== null && (best === null || halb < bestHalb)) { best = r; bestHalb = halb; } } halb = vor + bestHalb; return best;
  }
  function muster(f, s, eigen, tiefe, streng) {
    for (var i = 0; i < f.muster.length; i++) {
      var m = f.muster[i]; if (s.lastIndexOf(m.anfang, 0) !== 0 || s.slice(s.length - m.ende.length) !== m.ende) continue;
      var t = m.re.exec(s); if (!t || (streng && t.slice(1).some(function (x) { return SATZ.test(x); }))) continue; if (m.fest < 5 && !m.namen.every(function (n, j) { return ganz(f, t[j + 1], eigen, tiefe + 1); })) continue; // fast nur Platzhalter: nur, wenn die Teile bekannt sind
      return setzeEin(f, m, t, eigen, tiefe);
    }
    return null;
  }
  function setzeEin(f, m, t, eigen, tiefe) { return m.ziel.replace(/\{(\w+)\}/g, function (x, n) { var j = m.namen.indexOf(n); if (j < 0) return x; var w = t[j + 1], frei = loesen(w); if (eigen && eigen[frei]) return frei; var rand = /^( ?)(.*?)( ?)$/.exec(w), u = finde(f, rand[2], eigen, tiefe + 1); if (u === null) { halb++; return frei; } return rand[1] + u + rand[3]; }); }
  function ganz(f, s, eigen, tiefe) { if (eigen && eigen[loesen(s)]) return true; var vor = halb, u; halb = 0; u = finde(f, s, eigen, tiefe); var ok = u !== null && !halb; halb = vor; return ok; }
  var halb = 0; // zählt Ergebnisse, in denen ein Teil deutsch geblieben ist; eine Aufzählung gilt nur, wenn jeder Teil ganz bekannt ist
  function aufzaehlung(f, s, eigen, tiefe) {
    // Aufzählung: Ein Teil kann selbst ein Komma enthalten („Versicherung, die später Geld auszahlt“), der längste bekannte zuerst
    var k = s.split(', '), alle = [], n = 0; if (k.length < 2) return null; var vor = halb;
    for (var e = 0; e < k.length;) { var d = Math.min(k.length, e + 5), w = null, z = ''; for (; d > e; d--) { if (d - e === k.length) continue; z = k.slice(e, d).join(', '); halb = 0; w = eigen && eigen[loesen(z)] ? loesen(z) : finde(f, z, eigen, Math.max(4, tiefe + 1)); if (halb) w = null; if (w !== null) break; } if (w === null) { halb = vor; return null; } if (!ZAHL.test(z) && !(eigen && eigen[loesen(z)])) n++; alle.push(w); e = d; }
    halb = vor; return n ? alle.join(f.komma || ', ') : null;
  }
  // Mehrere Sätze hintereinander, „Frage: Antwort“ oder eine Aufzählung: Teil für Teil. Aufzählungen nur, wenn jeder Teil bekannt ist
  function teilen(f, s, eigen, tiefe) {
    for (var ab = s.indexOf(': '); ab > 0; ab = s.indexOf(': ', ab + 1)) if (f.genau[loesen(s.slice(ab + 2))]) { var kopf = finde(f, s.slice(0, ab), eigen, tiefe + 1); if (kopf === null && !(eigen && eigen[loesen(s.slice(0, ab))])) halb++; return (kopf || s.slice(0, ab)) + ': ' + f.genau[loesen(s.slice(ab + 2))]; } // „Formular: ganzer bekannter Text“, auch mit mehreren Sätzen
    if (tiefe < 4 && s.indexOf(', ') > 0) { var auf = aufzaehlung(f, s, eigen, tiefe); if (auf !== null) return auf; }
    var saetze = s.split(/([.!?…]“?) (?=[A-ZÄÖÜ„])/), l = []; for (var i = 0; i < saetze.length; i += 2) l.push(saetze[i] + (saetze[i + 1] || ''));
    if (l.length > 1) { // längste bekannte Satzfolgen zuerst
      var aus = [], treffer = 0; for (var a = 0; a < l.length;) { var b = l.length, u = null; for (; b > a; b--) { if (b - a === l.length) continue; var folge = l.slice(a, b).join(' '), merk = halb; halb = 0; u = b - a > 1 ? f.genau[loesen(folge)] || muster(f, folge, eigen, tiefe + 1, true) : finde(f, folge, eigen, tiefe + 1); if (u !== null && b - a > 1 && halb) u = null; halb += merk; if (u !== null) break; halb = merk; } if (u !== null) { aus.push(u); treffer++; a = b; } else { aus.push(l[a]); if (!(eigen && eigen[loesen(l[a])])) halb++; a++; } }
      return treffer ? aus.join(' ') : null;
    }
    var p = /^(.{2,}?): (.+)$/.exec(s), x, y; if (p) { x = finde(f, p[1], eigen, tiefe + 1); y = finde(f, p[2], eigen, tiefe + 1); if (x !== null || y !== null) { if ((x === null && !(eigen && eigen[loesen(p[1])])) || (y === null && !(eigen && eigen[loesen(p[2])]))) halb++; return (x || p[1]) + ': ' + (y || p[2]); } }
    p = /^(.+) \(([^()]+)\)$/.exec(s); if (p) { x = finde(f, p[1], eigen, tiefe + 1); if (x !== null) return x + ' (' + (finde(f, p[2], eigen, tiefe + 1) || p[2]) + ')'; }
    if (s.indexOf('; ') > 0) { var q = s.split('; ').map(function (v) { return eigen && eigen[loesen(v)] ? loesen(v) : finde(f, v, eigen, tiefe + 1); }); return q.some(function (v) { return v === null; }) ? null : q.join(f.strich || '; '); }
    return null;
  }
  // Text mit Rand (Leerzeichen, Zeichen wie „+“, „←“, „✓“) übersetzen; null, wenn unbekannt
  function uebersetze(l, s, eigen) {
    var f = fuer(l); if (!f || l === 'de') return null; var n = norm(s); if (!n || !/[A-Za-zÄÖÜäöüß]{2}/.test(n)) return null;
    var e = finde(f, n, eigen, 0), z; if (e !== null) e = loesen(e); if (e === null && (z = /^([+←→✓•–-] ?)(.+)$/.exec(n))) { e = finde(f, z[2], eigen, 0); if (e !== null) e = z[1] + loesen(e); }
    if (e === null || e === n) return e === null ? null : s; return (/^\s/.test(s) ? ' ' : '') + e + (/\s$/.test(s) ? ' ' : '');
  }

  // ---------- Laden ----------
  function dazu(l, werte) { // werte: Liste in der Reihenfolge der Schlüssel (Auslieferung) oder { deutsch: Übersetzung } (Tests)
    if (l === 'de-schluessel') { schluessel = werte; return; } if (!Array.isArray(werte)) { texte[l] = werte; delete fertige[l]; return; }
    var o = {}; (schluessel || []).forEach(function (d, i) { if (werte[i]) o[d] = werte[i]; }); texte[l] = o; delete fertige[l];
  }
  function block(name) {
    var e = typeof document !== 'undefined' && document.getElementById('solo-daten-awt-' + name); if (!e) return false;
    try { var j = JSON.parse(e.textContent), bin = atob(j[2]), z = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) z[i] = bin.charCodeAt(i); dazu(name, JSON.parse(SprachLaden.utf8(SprachLaden.entpacke(z, j[1])))); if (e.parentNode) e.parentNode.removeChild(e); return true; } catch (_) { return false; }
  }
  function datei(name, weiter) {
    var m = document.querySelector('meta[name="solo-awt"]'); if (!m || !/^[a-zA-Z-]+$/.test(name)) { weiter(); return; } var s = document.createElement('script'), zu = false, ende = function () { if (!zu) { zu = true; weiter(); } };
    s.src = 'module/awt-' + name + '.js'; s.onload = ende; s.onerror = ende; setTimeout(ende, 8000); (document.head || document.body).appendChild(s);
  }
  function da(l) { return l === 'de' || !!texte[l]; }
  // fertig(true | false) kommt immer; false = keine Übersetzung im Paket, die Seiten bleiben deutsch
  function laden(l, fertig) {
    if (da(l)) { fertig(true); return; } if (!schluessel) block('de-schluessel'); if (schluessel && block(l)) { fertig(true); return; }
    if (typeof document === 'undefined') { fertig(false); return; }
    var dann = function () { datei(l, function () { fertig(da(l)); }); }; if (schluessel) dann(); else datei('de-schluessel', dann);
  }

  // ---------- Anzeige ----------
  var original = typeof WeakMap !== 'undefined' ? new WeakMap() : null; // Textknoten → { de, an }
  // Deutscher Text eines Elements, auch wenn es gerade übersetzt angezeigt wird (Lese-Blatt)
  function deutsch(e) { var s = ''; (function geh(n) { for (var x = n.firstChild; x; x = x.nextSibling) { if (x.nodeType === 3) { var o = original && original.get(x); s += o && o.an === x.nodeValue ? o.de : x.nodeValue; } else if (x.nodeType === 1) { geh(x); if (/^(SPAN|SMALL|P|LI|DT|DD|DIV)$/.test(x.tagName)) s += ' '; } } })(e); return s; }
  function nurDeutsch(e) { return !!(e && e.closest && e.closest(NUR_DE)); }
  // Liegt ein Kasten in einem anderen, gehört jeder Text nur dem innersten: Sonst überschreiben sich zwei Sprachen endlos und die App friert ein (Fund 26.12.2026)
  function fremderKasten(e, z) { if (z.kasten && !z.kasten.contains(e)) return true; /* schon in einen anderen Kasten umgezogen */ var k = z.kasten && e.closest('[data-awt-l]'); return !!k && k !== z.kasten; }
  // Bremse gegen fremde Beobachter (deutsche Zusatzzeile, Zahlen, Schreibrichtung …): Wird derselbe Text zu oft geändert, ohne dass die App dazwischen einmal frei war (gezählt in Runden, nicht in Sekunden: gilt auch auf langsamen Geräten), bleibt er stehen, wie er ist. Lieber ein deutscher Satz als eine eingefrorene App
  var runde = 0, uhr = false; // Eine Schleife zwischen Beobachtern lässt keinen Zeitgeber mehr zu: Erst wenn einer läuft, war die App frei
  function ruhig(alt) { if (!uhr) { uhr = true; setTimeout(function () { uhr = false; runde++; }, 0); } if (!alt) return true; var m = alt.mal; if (!m || m.r !== runde) { alt.mal = { r: runde, n: 1 }; return true; } return ++m.n <= 25; }
  function knoten(n, z) {
    var alt = original.get(n), s = n.nodeValue; if (alt && alt.an === s) s = alt.de; // schon übersetzt
    if (!norm(s)) return; var pa = n.parentElement; if (!pa || /^(SCRIPT|STYLE|TEXTAREA)$/.test(pa.tagName) || nurDeutsch(pa) || pa.closest(SCHON) || fremderKasten(pa, z)) return;
    var u = uebersetze(z.l, s, z.eigen()), t = u === null ? s : u; if (n.nodeValue !== t && !ruhig(alt)) return; original.set(n, { de: s, an: t, mal: alt ? alt.mal : null }); if (n.nodeValue !== t) n.nodeValue = t;
    // Deutsch Gebliebenes auszeichnen (Vorlesen, Schreibrichtung); Namen und Zahlen nicht
    if (pa.childNodes.length === 1) { var fremd = u === null && /[a-zäöüß]{2}/.test(s) && !z.eigen()[norm(s)]; if (fremd) { if (!pa.hasAttribute('lang')) { pa.lang = 'de'; pa.dir = z.rtl ? 'auto' : ''; pa.setAttribute('data-awt-de', ''); } } else if (pa.hasAttribute('data-awt-de')) { pa.removeAttribute('lang'); pa.removeAttribute('dir'); pa.removeAttribute('data-awt-de'); } }
  }
  function attribute(e, z) { if (fremderKasten(e, z)) return; ATTR.forEach(function (a) { var s = e.getAttribute(a), m; if (!s || nurDeutsch(e)) return; m = 'data-awt-' + a; var de = e.getAttribute(m); if (de !== null && e.getAttribute(m + '-an') === s) return; var u = uebersetze(z.l, s, z.eigen()); if (u === null || u === s) return; e.setAttribute(m, s); e.setAttribute(m + '-an', u); e.setAttribute(a, u); }); }
  // Alles in diesem Kasten wieder deutsch, an Ort und Stelle: Eingaben und Auswahl bleiben. Vor jedem Wechsel in eine andere Sprache
  function zuDeutsch(k) {
    if (!original) return; [].forEach.call(k.querySelectorAll('.aw-auf-deutsch'), function (x) { var t = x.nextElementSibling; if (t) t.removeAttribute('data-awt-frei'); x.remove(); }); (function geh(e) {
      if (e.nodeType === 3) { var o = original.get(e); if (o && o.an === e.nodeValue && o.de !== e.nodeValue) e.nodeValue = o.de; original.delete(e); return; } if (e.nodeType !== 1) return;
      ATTR.forEach(function (a) { var m = 'data-awt-' + a, de = e.getAttribute(m); if (de === null) return; if (e.getAttribute(a) === e.getAttribute(m + '-an')) e.setAttribute(a, de); e.removeAttribute(m); e.removeAttribute(m + '-an'); });
      if (e.hasAttribute('data-awt-de')) { e.removeAttribute('lang'); e.removeAttribute('dir'); e.removeAttribute('data-awt-de'); } for (var n = e.firstChild; n; n = n.nextSibling) geh(n);
    })(k); k.lang = 'de'; k.dir = 'ltr';
  }
  function ganzer(e, z) {
    if (e.nodeType === 3) { knoten(e, z); return; } if (e.nodeType !== 1 || e.closest(SCHON)) return; if (e.matches(NUR_DE)) { if (!e.lang) { e.lang = 'de'; e.dir = 'ltr'; } return; }
    attribute(e, z); if (e.tagName === 'TEXTAREA' && z.freitext) freitext(e, z); for (var n = e.firstChild; n; n = n.nextSibling) ganzer(n, z);
  }
  // Freitext wird nicht übersetzt: Er steht später so im deutschen Formular
  var FREI = 'Bitte auf Deutsch schreiben. Dieser Text kommt so in den Antrag.';
  function freitext(e, z) { if (e.hasAttribute('data-awt-frei')) return; e.setAttribute('data-awt-frei', ''); e.lang = 'de'; e.dir = 'auto'; var p = document.createElement('p'); p.className = 'aw-klein aw-auf-deutsch'; p.textContent = FREI; if (e.parentNode) e.parentNode.insertBefore(p, e); knoten(p.firstChild, z); }
  // Kasten in Sprache l anzeigen. eigen(): Texte der Person. → Funktion zum Beenden
  function anzeigen(kasten, l, eigen) {
    if (kasten.hasAttribute('data-awt-war') && kasten.getAttribute('data-awt-war') !== l) zuDeutsch(kasten); if (l === 'de') { kasten.removeAttribute('data-awt-war'); return function () {}; }
    if (!original || typeof MutationObserver === 'undefined' || !texte[l]) return function () {};
    var z = { kasten: kasten, l: l, rtl: RTL.test(l), freitext: true, eigen: null }, obs = null, lies = eigen || function () { return {}; }, frisch = function () { var e = null; z.eigen = function () { return e || (e = lies()); }; }, lauf = function (r) {
      frisch(); // eigene Texte je Durchgang nur einmal lesen
      r.forEach(function (x) { if (x.type === 'characterData') { if (x.target.isConnected) knoten(x.target, z); } else if (x.type === 'attributes') attribute(x.target, z); else [].forEach.call(x.addedNodes, function (n) { if (n.isConnected) ganzer(n, z); }); });
      obs.takeRecords(); // eigene Änderungen nicht noch einmal ansehen
    };
    frisch(); kasten.setAttribute('data-awt-l', l); kasten.setAttribute('data-awt-war', l); kasten.lang = l; kasten.dir = z.rtl ? 'rtl' : 'ltr'; ganzer(kasten, z); obs = new MutationObserver(lauf); obs.observe(kasten, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
    var zurueck = function (ev) { // Knopf zeigt kurz wieder Deutsch, damit sein Klick-Code den eigenen Text vergleichen kann; der Beobachter übersetzt danach neu
      var b = ev.target && ev.target.closest && ev.target.closest('button'); if (!b || !kasten.contains(b)) return; (function geh(n) { for (var x = n.firstChild; x; x = x.nextSibling) { if (x.nodeType === 3) { var o = original.get(x); if (o && o.an === x.nodeValue && o.de !== x.nodeValue) x.nodeValue = o.de; } else geh(x); } })(b);
    };
    kasten.addEventListener('click', zurueck, true);
    return function () { obs.disconnect(); kasten.removeEventListener('click', zurueck, true); kasten.removeAttribute('data-awt-l'); };
  }
  // Alle Texte aus der Akte (Namen, Orte, Freitext) als Menge: nie übersetzen
  // Deutsche Kopie eines übersetzt angezeigten Kastens zum Mitlesen (Gespräch am PC, src/arbeitsplatz.js): dieselben Fragen und Antworten, nicht bedienbar, ohne eigene IDs und Gruppennamen
  function kopie(k) {
    var c = k.cloneNode(true); (function geh(a, b) {
      if (a.nodeType === 3) { var o = original && original.get(a); if (o && o.an === a.nodeValue) b.nodeValue = o.de; return; } if (a.nodeType !== 1) return;
      ATTR.forEach(function (n) { var de = a.getAttribute('data-awt-' + n); if (de !== null) b.setAttribute(n, de); }); ['id', 'for', 'name', 'lang', 'dir', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'role', 'aria-live', 'tabindex'].forEach(function (n) { b.removeAttribute(n); });
      [].slice.call(b.attributes).forEach(function (x) { if (x.name.indexOf('data-awt') === 0) b.removeAttribute(x.name); }); if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(a.tagName)) { b.disabled = true; if ('value' in a) b.value = a.value; if ('checked' in a) b.checked = a.checked; }
      if (a.tagName === 'DETAILS') b.open = a.open; for (var x = a.firstChild, y = b.firstChild; x && y; x = x.nextSibling, y = y.nextSibling) geh(x, y);
    })(k, c); [].forEach.call(c.querySelectorAll('.aw-auf-deutsch'), function (x) { x.remove(); }); c.lang = 'de'; c.dir = 'ltr'; return c;
  }
  function eigene(o) { var m = Object.create(null); (function geh(x) { if (typeof x === 'string') { var t = norm(x); if (t && /[^a-z0-9_:.-]/.test(t)) m[t] = true; } else if (x && typeof x === 'object') Object.keys(x).forEach(function (k) { geh(x[k]); }); })(o); return m; }
  return { laden: laden, da: da, dazu: dazu, uebersetze: uebersetze, anzeigen: anzeigen, eigene: eigene, deutsch: deutsch, kopie: kopie, rtl: function (l) { return RTL.test(l); }, bereite: bereite, finde: function (f, s, e) { return finde(f, norm(s), e || {}, 0); } };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = AntragSprache;
