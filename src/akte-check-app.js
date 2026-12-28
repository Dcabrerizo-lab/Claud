// Haushalt nur einmal erfassen: „Diese Angaben auch für den Check nutzen?“ (Auftrag 25.12.2026). Rechenteil: src/akte-check.js. Für alle Nutzer, Handy und PC; geladen mit dem Antragsweg.
// Nichts wird still eingetragen. Eine Seite mit allen Werten kommt am Ende des Antrags (src/antragsweg-app.js) und über dem Ergebnis, aber nur, wenn sich seit dem letzten Mal etwas geändert hat.
//  stand()                 { liste: [Eintrag aus AkteCheck.unterschiede], faellig: Seite soll sich von selbst zeigen }
//  beiAenderung(fn)        fn(stand()) kurz nach jeder gespeicherten Antwort im Antrag und nach jeder Übernahme (Arbeitsplatz am PC); gibt eine Funktion zum Abmelden zurück
//  seite(kasten, fertig, fokus)  die Seite in einem eigenen Kasten (Ende des Antrags, rechte Spalte am PC); fertig(erg) nach „Übernehmen“ oder „Später“; erg = { akte: true = Antrag geändert, frage: im Antrag zu ändern (AkteCheck.inAkte) }. false: nichts zu zeigen
//  vorFormular(kasten, passt, fertig)  dieselbe Seite vor dem Erstellen der Formulare, nur mit Widersprüchen, die diesen Antrag betreffen (passt(eintrag, akte)); „So lassen“ gilt, bis sich etwas ändert. false: nichts zu klären
//  karte(ziel)             über dem Ergebnis: die Seite, wenn fällig, sonst klein „Im Antrag stehen andere Angaben – ansehen“
//  nachAntwort()           der Antrag hat gespeichert
// Beide Richtungen: Bei einem Widerspruch wählt die Person den richtigen Wert. Stimmt der Antrag, ändert sich der Check. Stimmt der Check, ändert sich der Antrag oder die Frage im Antrag geht auf, wenn der Check gröber ist.
// Merker je Vorgang: lotse.akte-check (src/vorgaenge.js DATEN: verschlüsselt, mit dem Vorgang kopiert und gelöscht; nie in der Weitergabe) = { v, begonnen (war der Check da schon begonnen?), gesehen: { feld: kennung } der zuletzt gezeigten Liste, entschieden: { feld: kennung }, formular: { feld: kennung } (vor dem Erstellen „So lassen“), bescheid: { feld: kennung } (Bescheid-Prüfung: „Verglichen, der Check stimmt“, src/bescheid-abgleich.js) }
// ctx (src/app.js): { an(), vorgang(), laden(key, cb), schreiben(key, text) → false wenn nicht gespeichert, check() → { state, begonnen, fragen: beantwortete Fragen }, setze(werte, fragen, plzNeu, zurueck), aendern(frage), frage(frage) öffnet die Frage im Antrag, tag(), neu() }
/* global AkteCheck, AntragSprache, PersonenStand, Rahmen */
/* exported AkteCheckApp */
var AkteCheckApp = (function () {
  'use strict';
  var KEY = 'lotse.akte-check', ctx = null, hoerer = [], uhr = null, nr = 0, offen = null; // offen: { v, kennung, kasten } = gerade gezeigte Seite über dem Ergebnis (bleibt beim Neuzeichnen samt Auswahl stehen)
  // Feld → Fragen im Check (src/schritte.js), die damit beantwortet sind
  var FRAGEN = { erwachsene: ['adults'], kinder: ['kids', 'kidsU6', 'kids14', 'kinder12', 'young'], andere: ['hhAndere'], einkommen1: ['ek1Art'], einkommen2: ['ek2Art'], arbeit1: ['ek1Art'], arbeit2: ['ek2Art'] };
  // Drei Gruppen auf der Seite
  var GRUPPEN = [['Wer hier lebt', ['erwachsene', 'kinder', 'andere', 'gebJahr', 'schwanger', 'ausbildung']], ['Wohnung', ['plz', 'wohnart', 'miete', 'warmwasser']], ['Geld', ['einkommen1', 'einkommen2', 'arbeit1', 'arbeit2', 'unterhalt']]];
  function an() { return !!ctx && !!ctx.an() && !!ctx.vorgang(); }
  function lies(key) { var o = null; ctx.laden(key, function (v) { try { o = v ? JSON.parse(v) : null; } catch (e) { o = null; } }); return o && typeof o === 'object' && !Array.isArray(o) ? (key === 'lotse.akte' ? fertig0(o) : o) : null; }
  // Wie in src/antragsweg-app.js: Nach einem Fehltipp steht der alte Stand wieder ganz im Speicher, Aufgehobenes geht nicht durch eine Übernahme von hier verloren
  function fertig0(a) { return typeof PersonenStand !== 'undefined' ? PersonenStand.zumSpeichern(a) : a; }
  function merker() { var m = lies(KEY); return m && m.v === 1 ? m : { v: 1, gesehen: {}, entschieden: {} }; }
  function fragenZu(f) { return FRAGEN[f] || [f]; }
  function lage(alle) {
    var a = an() ? lies('lotse.akte') : null; if (!a) return null; var c = ctx.check(), m = merker(), ja = c.fragen || [];
    if (m.begonnen && !c.begonnen) m = { v: 1, gesehen: {}, entschieden: {} }; // Check neu begonnen: frühere Entscheidungen galten für den alten
    var felder = Object.keys(AkteCheck.TITEL), da = felder.filter(function (f) { return ja.indexOf(fragenZu(f)[0]) >= 0; });
    var l = AkteCheck.unterschiede(c.state, a, ctx.tag(), { begonnen: c.begonnen, beantwortet: da, offen: c.begonnen && ja.length /* sonst Angaben aus dem Formular */ ? felder.filter(function (f) { return da.indexOf(f) < 0; }) : [], entschieden: m.entschieden, alle: alle });
    if (l.every(AkteCheck.nurNein)) l = [];
    return { c: c, m: m, a: a, l: l, kennung: AkteCheck.abdruckVon(l) };
  }
  function faellig(x) { return !!x && AkteCheck.neues(x.l.filter(function (e) { return e.art !== 'hinweis' && !AkteCheck.nurNein(e); }), x.m.gesehen); } // nur Hinweise: der kleine Satz am Ergebnis genügt
  function stand() { var x = lage(); return { liste: x ? x.l : [], faellig: faellig(x) }; }
  function melden() { if (window.AenderungApp) window.AenderungApp.render(); /* Karte „Das ändert sich für dich“ wartet auf die Klärung: sofort neu zeichnen */ var s = stand(); hoerer.slice().forEach(function (f) { try { f(s); } catch (e) { /* Anzeige des Zuhörers */ } }); }
  function nachAntwort() { if (!hoerer.length || !an()) return; var v = ctx.vorgang(); clearTimeout(uhr); uhr = setTimeout(function () { if (an() && ctx.vorgang() === v) melden(); }, 200); }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  // Anzeige in der App-Sprache (src/antrag-sprache.js): gezeichnet wird deutsch. Im Antrag übersetzt schon dessen Kasten, über dem Ergebnis und in der rechten Spalte dieser hier; eine Beobachtung je Kasten
  var alteAnzeige = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
  function sprache() { return ctx.lang ? ctx.lang() : 'de'; }
  function inSprache(k) {
    var oben = k.closest && k.closest('[data-awt-l]'); if (oben && oben !== k) return; var l = sprache(), v = alteAnzeige && alteAnzeige.get(k); if (v && v.l === l && oben) return; if (v) { v.zu(); alteAnzeige.delete(k); } else if (oben) return; /* diesen Kasten übersetzt schon der Antrag */ k.lang = 'de'; k.dir = 'ltr';
    if (l === 'de' || !alteAnzeige || typeof AntragSprache === 'undefined') return; AntragSprache.laden(l, function (ok) { if (ok && sprache() === l && !k.closest('[data-awt-l]')) alteAnzeige.set(k, { l: l, zu: AntragSprache.anzeigen(k, l) }); });
  }
  // Der Kasten steht noch, die Sprache hat gewechselt (src/aenderung-app.js): Auswahl bleibt
  function neueSprache(k) { if (k.parentNode) k.parentNode.removeChild(k); if (typeof AntragSprache !== 'undefined' && sprache() === 'de') AntragSprache.anzeigen(k, 'de'); inSprache(k); }
  function satz(t) { var l = sprache(); return l !== 'de' && typeof AntragSprache !== 'undefined' && AntragSprache.da(l) && AntragSprache.uebersetze(l, t) || t; } // für Texte außerhalb der Kästen (Rückgängig-Leiste)
  // ---------- Die Seite ----------
  function nurStreit(x, passt) { return x.l.filter(function (e) { return e.art === 'widerspruch' && !e.nurMit && e.feld !== 'gebJahr' && passt(e, x.a); } /* Geburtsjahr: der Antrag hat das genaue Datum */); }
  // Aufbau wie alle Seiten (docs/SEITEN-AUFBAU.md, src/seitenrahmen.js): am PC links die Themen, rechts die eine Sache; weit: im eigenen Blatt, sonst (über dem Ergebnis, rechte Spalte) nur eine Spalte
  function vorFormular(box, passt, fertig) { var x = lage(true); if (!x || !AkteCheck.neues(nurStreit(x, passt), x.m.formular)) return false; return seite(box, fertig, true, passt, true); }
  // passt: nur vor dem Erstellen der Formulare
  function seite(box, fertig, fokus, passt, weit) {
    var lese = function () { var y = lage(!!passt); if (y && passt) { y.l = nurStreit(y, passt); y.kennung = AkteCheck.abdruckVon(y.l); } return y; }, x = lese(); if (!x || !x.l.length) return false; var v = ctx.vorgang(), w = {}, id = 'ac' + (++nr), zeilen = {}, waehlen = x.l.filter(function (e) { return e.setzt; }), selbst = x.l.filter(function (e) { return !e.setzt; });
    inSprache(box); box.classList.add('ac'); box.classList.toggle('ac-weit', !!weit); var aussen = box, ra = Rahmen.bauen(box, { name: 'Themen' }); box = ra.rechts;
    var h = el('h2', 'ac-h', passt ? 'Was stimmt?' : waehlen.length ? 'Diese Angaben auch für den Check nutzen?' : 'Bitte im Check ansehen'); h.tabIndex = -1; box.appendChild(h);
    if (passt) box.appendChild(el('p', '', 'Im Check steht etwas anderes als im Antrag. Wähle, was stimmt, bevor SoLo die Formulare macht.'));
    else if (waehlen.length) { box.appendChild(el('p', 'ac-frage', 'Stimmt das noch?')); box.appendChild(el('p', '', 'So steht es in deinem Antrag. Der Check rechnet damit aus, welche Hilfen möglich sind.')); }
    var m = el('p', 'ac-meldung'); m.setAttribute('role', 'alert');
    var themen = [], beruehrt = {}, zeigen = function () {
      waehlen.forEach(function (e) { if (e.nurMit) zeilen[e.feld].hidden = w[e.nurMit] !== 'akte'; }); if (!weit) return;
      Rahmen.schritte(ra.links, themen.map(function (y) { var offenDa = y[3].some(function (e) { return !e.setzt || (!zeilen[e.feld].hidden && (!w[e.feld] || (e.art === 'leer' && !e.vorgewaehlt && !beruehrt[e.feld]))); }); return { id: y[0], titel: y[1], text: y[4], stand: offenDa ? 'offen' : 'fertig', fn: function () { try { y[2].scrollIntoView({ block: 'center' }); } catch (e) { y[2].scrollIntoView(); } var z = y[2].querySelector('input, button'); if (z) z.focus({ preventScroll: true }); } }; }), { h: 'Themen', jetzt: '', aendern: 'ansehen', id: id + '-' });
    };
    // Leeres im Check: ein Haken; vorgewählt nur, wenn nichts mehr zu klären ist
    var streit = waehlen.filter(function (e) { return e.art === 'widerspruch'; });
    var haken = function (e) {
      var z = el('label', 'ac-zeile'), i = el('input'), t = el('span', 'ac-text'); i.type = 'checkbox'; i.checked = e.vorgewaehlt; w[e.feld] = e.vorgewaehlt ? 'akte' : 'check'; i.addEventListener('change', function () { beruehrt[e.feld] = true; w[e.feld] = i.checked ? 'akte' : 'check'; zeigen(); });
      t.appendChild(el('span', 'ac-titel', e.titel)); t.appendChild(el('b', '', AkteCheck.wort(e.feld, e.inAkte))); if (e.hinweis) t.appendChild(el('span', 'ac-klein', e.hinweis)); z.appendChild(i); z.appendChild(t); z.setAttribute('data-ac', e.feld); return z;
    };
    // Widerspruch: beide Werte nebeneinander, nichts vorgewählt
    var zwei = function (e) {
      var f = el('fieldset', 'ac-streit'), r = el('div', 'ac-zwei'); f.setAttribute('data-ac', e.feld); f.appendChild(el('legend', '', e.titel)); if (e.hinweis && !/\?$/.test(e.hinweis)) f.appendChild(el('p', 'ac-klein', e.hinweis));
      [['check', 'Check', e.imCheck], ['akte', 'Antrag', e.inAkte]].forEach(function (y) { var la = el('label', 'ac-wahl'), i = el('input'), t = el('span'); i.type = 'radio'; i.name = id + e.feld; i.value = y[0]; i.addEventListener('change', function () { w[e.feld] = y[0]; f.classList.remove('fehlt'); m.textContent = ''; zeilen[e.feld + '|folge'](); zeigen(); }); t.appendChild(el('span', 'ac-klein', y[1])); t.appendChild(el('b', '', AkteCheck.wort(e.feld, y[2]))); la.appendChild(i); la.appendChild(t); r.appendChild(la); });
      var folge = el('p', 'ac-klein ac-folge'), ak = AkteCheck.inAkte(x.a, e, x.c.state, ctx.tag()); folge.setAttribute('role', 'status'); f.appendChild(r); f.appendChild(folge); zeilen[e.feld + '|folge'] = function () { folge.textContent = w[e.feld] === 'akte' ? (/^arbeit/.test(e.feld) ? (passt ? 'Der Antrag bleibt so. Ändere danach auch das Einkommen im Check.' : 'Danach geht die Frage im Check auf. Dort änderst du es.') : 'SoLo ändert dann den Check.') : ak.akte && ak.frage ? 'SoLo ändert dann den Antrag. Danach geht dort die Frage nach den Kosten auf.' : ak.akte ? 'SoLo ändert dann den Antrag.' : 'Danach geht die Frage im Antrag auf. Dort änderst du es.'; }; return f;
    };
    if (selbst.length) {
      var k1 = el('div', 'aw-karte ac-gruppe'), u = el('ul', 'ac-selbst'); if (waehlen.length) k1.appendChild(el('h3', '', 'Bitte selbst ansehen'));
      selbst.forEach(function (e) { var li = el('li'); li.setAttribute('data-ac', e.feld); li.appendChild(el('b', '', e.titel)); li.appendChild(el('span', '', e.frage)); if (e.hinweis) li.appendChild(el('span', 'ac-klein', e.hinweis)); var b = knopf('ac-link', 'Im Check ansehen', function () { if (an() && ctx.vorgang() === v) ctx.aendern(e.imFeld); }); b.setAttribute('aria-label', 'Im Check ansehen: ' + e.titel); li.appendChild(b); u.appendChild(li); }); k1.appendChild(u); box.appendChild(k1); themen.push(['ansehen', 'Bitte selbst ansehen', k1, selbst, 'Im Check']);
    }
    GRUPPEN.forEach(function (g) {
      var l = waehlen.filter(function (e) { return g[1].indexOf(e.feld) >= 0; }), d = el('div', 'ac-liste'); if (!l.length) return;
      var kg = el('div', 'aw-karte ac-gruppe'); kg.appendChild(el('h3', '', g[0])); l.forEach(function (e) { d.appendChild(zeilen[e.feld] = e.art === 'leer' ? haken(e) : zwei(e)); }); kg.appendChild(d); box.appendChild(kg); themen.push(['t' + themen.length, g[0], kg, l, l.length === 1 ? '1 Angabe' : l.length + ' Angaben']);
    });
    zeigen(); box.appendChild(m);
    // „Später“ und „Übernehmen“: gemerkt wird, welche Liste gezeigt war; sie kommt erst nach einer Änderung wieder
    // liste: ohne Ungelöstes. „Check stimmt“ gilt erst als erledigt, wenn der Antrag passt (Prüfer-Fund 26.12.2026)
    var merken = function (entschieden, liste) { var alt = merker(); return ctx.schreiben(KEY, JSON.stringify({ v: 1, begonnen: ctx.check().begonnen, gesehen: passt ? alt.gesehen : AkteCheck.gesehenVon(liste), entschieden: entschieden, formular: passt ? Object.assign({}, alt.formular, AkteCheck.gesehenVon(liste)) : alt.formular || {}, bescheid: alt.bescheid || {} })) !== false; };
    var schluss = function (erg) { if (fertig) { aussen.classList.remove('ac', 'ac-weit'); fertig(erg || {}); } /* das Blatt gehört danach wieder dem Antrag */ ctx.neu(); if (!fertig) { var b = document.querySelector('#acKarte .ac-ansehen') || document.getElementById('ergebnis'); if (b) b.focus({ preventScroll: true }); } melden(); };
    var uebernehmen = function () {
      if (!an() || ctx.vorgang() !== v) return; var y = lese();
      if (!y || y.kennung !== x.kennung) { if (!seite(aussen, fertig, true, passt, weit)) schluss({}); else aussen.querySelector('.ac-meldung').textContent = 'Deine Angaben haben sich geändert. Bitte sieh sie dir noch einmal an.'; return; }
      var fehlt = streit.filter(function (e) { return !w[e.feld] && !zeilen[e.feld].hidden; });
      if (fehlt.length) { fehlt.forEach(function (e) { zeilen[e.feld].classList.add('fehlt'); }); m.textContent = 'Bitte wähle noch aus: ' + fehlt.map(function (e) { return e.titel; }).join(', ') + '.'; zeilen[fehlt[0].feld].querySelector('input').focus(); return; }
      var ant = {}; waehlen.forEach(function (e) { if (w[e.feld] && !zeilen[e.feld].hidden) ant[e.feld] = w[e.feld]; });
      // „Check stimmt“ bei einem Widerspruch: den Antrag ändern, soweit der Check genau genug ist; sonst danach die Frage im Antrag öffnen. Solange er nicht geändert ist, bleibt der Unterschied offen
      var altText = JSON.stringify(y.a), akteNeu = y.a, frage = null, ohneStreit = y.l.filter(function (e) { return !(e.art === 'widerspruch' && ant[e.feld] === 'check'); });
      streit.forEach(function (e) { if (ant[e.feld] !== 'check') return; var g = AkteCheck.inAkte(akteNeu, e, y.c.state, ctx.tag()); if (g.akte) akteNeu = g.akte; if (g.frage && !frage) { frage = g.frage; frage.feld = e.feld; } });
      var akteAnders = akteNeu !== y.a; if (akteAnders) akteNeu = fertig0(akteNeu); var r = AkteCheck.anwenden(y.c.state, y.l, ant), neu = {}, ent = AkteCheck.entscheide(y.m.entschieden, ohneStreit, ant), fr = [], geloest = passt ? y.l.filter(function (e) { return ant[e.feld] === 'akte' && /^arbeit/.test(e.feld); }) : ohneStreit; Object.keys(r.check).forEach(function (k) { if (JSON.stringify(r.check[k]) !== JSON.stringify(y.c.state[k])) neu[k] = r.check[k]; });
      Object.keys(ant).forEach(function (f) { if (r.uebernommen.indexOf(f) >= 0) fr = fr.concat(fragenZu(f)); });
      if (!merken(ent, geloest) || (akteAnders && ctx.schreiben('lotse.akte', JSON.stringify(akteNeu)) === false)) { m.textContent = 'Das ließ sich nicht speichern. Versuch es noch einmal.'; return; }
      offen = null; if (r.uebernommen.length || akteAnders) ctx.setze(neu, fr, r.plzNeu, passt || frage ? null : function () { var j = akteAnders && lies('lotse.akte'); if (j) ctx.schreiben('lotse.akte', JSON.stringify(j) === JSON.stringify(akteNeu) ? altText : JSON.stringify(fertig0(AkteCheck.zuruecknehmen(j, y.a, akteNeu)))); merken(y.m.entschieden, y.l); melden(); }); // Rückgängig: Entscheidungen zurück, die Seite springt nicht gleich wieder auf
      var z = lese(); if (z && !passt) merken(ent, z.l.filter(function (e) { return !(e.art === 'widerspruch' && ant[e.feld] === 'check'); })); // was sonst noch übrig ist, wurde gerade gezeigt
      schluss({ akte: akteAnders, frage: frage }); if (passt) return; if (frage) ctx.frage(frage); else if (r.nachfragen.length) ctx.aendern(r.nachfragen[0]);
    };
    var spaeter = function () { if (!an() || ctx.vorgang() !== v) return; var y = lese(); if (y) merken(x.m.entschieden, y.l); offen = null; schluss(); }, k = Rahmen.fuss(box, { haupt: { text: waehlen.length ? 'Übernehmen' : 'Gesehen', fn: uebernehmen }, neben: [{ text: passt ? 'So lassen' : 'Später', fn: spaeter }] });
    k.firstChild.classList.add('ac-los'); k.lastChild.classList.add('ac-spaeter');
    if (fokus) h.focus({ preventScroll: true }); return true;
  }
  // ---------- Über dem Ergebnis ----------
  function karte(ziel) {
    var alt = document.getElementById('acKarte'); if (alt) alt.remove(); var x = ziel ? lage() : null; if (!x || !x.l.length) { offen = null; return; } var v = ctx.vorgang(), k;
    if (offen && offen.v === v && offen.kennung === x.kennung) { if (offen.l !== sprache()) { offen.l = sprache(); neueSprache(offen.kasten); } ziel.insertBefore(offen.kasten, ziel.firstChild); return; } // Auswahl bleibt beim Neuzeichnen
    var auf = !!offen && offen.v === v; offen = null; k = el('section', 'ac-karte'); k.id = 'acKarte'; k.setAttribute('aria-label', 'Angaben aus dem Antrag'); inSprache(k);
    var zeige = function (fokus) { offen = { v: v, l: sprache(), kennung: x.kennung, kasten: k }; k.className = 'ac-karte'; seite(k, null, fokus); };
    if (faellig(x) || auf) zeige(false);
    else { k.className = 'ac-klein-satz'; k.appendChild(el('span', '', 'Im Antrag stehen andere Angaben. ')); k.appendChild(knopf('ac-link ac-ansehen', 'Ansehen', function () { if (an() && ctx.vorgang() === v) zeige(true); })); }
    ziel.insertBefore(k, ziel.firstChild);
  }
  // Antrag verlassen, egal wie (Später, Zurück, Menü, Adresse): Das Ergebnis dahinter kennt die neuen Angaben noch nicht. Neu zeichnen, wenn es etwas zu fragen gibt oder eine Frage weg muss (Prüferfund 28.12.2026)
  function nachAntrag() { if (ctx && ctx.neu && an() && (document.getElementById('acKarte') || stand().liste.length)) ctx.neu(); }
  return { init: function (c) { ctx = c; }, nachAntrag: nachAntrag, stand: stand, seite: function (box, fertig, fokus, weit) { return seite(box, fertig, fokus, null, weit); }, neueSprache: neueSprache, vorFormular: vorFormular, karte: karte, satz: satz, nachAntwort: nachAntwort, KEY: KEY,
    beiAenderung: function (fn) { hoerer.push(fn); return function () { hoerer = hoerer.filter(function (f) { return f !== fn; }); }; } };
})();
if (typeof module !== 'undefined') module.exports = AkteCheckApp;
