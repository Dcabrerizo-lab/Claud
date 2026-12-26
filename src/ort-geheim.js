// Muss der Wohnort vor dem anderen Elternteil geheim bleiben? EINE Regel für alle Stellen (Prüferfund 26.12.2026, W1 bis W5; Test [ort-geheim]):
// Antragsmappe, Sachstandsanfrage, „Heute schon Bescheid geben“, Anträge Unterhaltsvorschuss und Bildung und Teilhabe, Weitergabe, Lader. Nichts davon hat eine eigene Fassung.
// Gespeichert wird die Antwort nur in der Akte (lotse.akte): je Kind beim Unterhaltsvorschuss (uvg.geheim, mit Antrag) oder, solange es dort kein Kind gibt, in ortGeheim:
//   'ja' | 'offen' (muss gefragt werden, auch wenn sonst nichts darauf hindeutet) | 'nein' | 'nein:<Kennungen>' (gilt nur für diese anderen Elternteile).
// Im Zweifel gilt „offen“: Anschrift, Ort und Telefon bleiben leer, bis die Person geantwortet hat. Ein „ja“ geht immer vor, ein „nein“ gilt nie für einen anderen Elternteil weiter.
/* exported OrtGeheim */
var OrtGeheim = (function () {
  'use strict';
  function istObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function leute(a) { return istObj(a) && Array.isArray(a.personen) ? a.personen : []; }
  function eltern(u) { return u.elternteil && u.elternteil !== 'keiner' ? String(u.elternteil) : ''; }
  function gewechselt(u) { return !!u.fuer && u.fuer !== u.elternteil; }
  // Kinder mit Angaben zum Unterhaltsvorschuss: [{ i, p, u }]
  function kinder(a) { return leute(a).map(function (p, i) { return { p: p, i: i, u: istObj(p) && p.rolle === 'kind' && istObj(p.uvg) ? p.uvg : null }; }).filter(function (x) { return !!x.u; }); }
  function betroffen(a) { return kinder(a).filter(function (x) { return x.u.status !== 'nein'; }); }
  function kennungen(a) { return betroffen(a).map(function (x) { return eltern(x.u); }).filter(function (id, i, l) { return !!id && l.indexOf(id) === i; }); }
  function merk(a) { var m = istObj(a) ? a.ortGeheim : ''; return typeof m === 'string' && /^(ja|offen|nein(:.*)?)$/.test(m) ? m : ''; }
  // Deckt die allgemeine Antwort „nein“ den anderen Elternteil dieses Kindes?
  function gedeckt(a, u) { var m = merk(a); if (!/^nein/.test(m)) return false; var r = m.slice(5).split(',').filter(Boolean); return r.length ? !!eltern(u) && r.indexOf(eltern(u)) >= 0 : kennungen(a).length <= 1; }
  function klar(a, u) { return (u.geheim === 'nein' && !gewechselt(u)) || gedeckt(a, u); }
  function ja(a) { return merk(a) === 'ja' || kinder(a).some(function (x) { return x.u.geheim === 'ja'; }); }
  // Kinder, bei denen der Antrag die Frage noch stellen muss (Stelle in personen)
  function fragen(a) { return kinder(a).filter(function (x) { return x.u.status === 'beantragen' && x.u.eigen !== 'nein' && x.u.geheim !== 'ja' && !klar(a, x.u); }).map(function (x) { return x.i; }); }
  // Auch geklärt, wenn „nein“ bei einem Geschwister mit demselben anderen Elternteil steht
  function geklaert(a, u) { var e = eltern(u); return klar(a, u) || (!!e && betroffen(a).some(function (x) { return x.u.geheim === 'nein' && !gewechselt(x.u) && eltern(x.u) === e; })); }
  // Bildung und Teilhabe betrifft den anderen Elternteil: Bis alles geklärt ist, muss der Antrag fragen, auch bei einem zweiten Kind, wenn beim ersten die Frage ohnehin offen ist (Prüferfund 26.12.2026)
  function vormerken(a, state) { if (betrifft('but', a, state) && lage(a, true) === 'offen') a.ortGeheim = 'offen'; return a; }
  // Antwort auf die Frage bei einem Kind. Geht es bei keinem Kind um Unterhaltsvorschuss, gilt sie allgemein; sonst käme dieselbe Frage immer wieder
  function antwortKind(a, u, v) { u.geheim = v; if (!betroffen(a).length) a.ortGeheim = v || 'offen'; }
  // Kinder, um deren anderen Elternteil es geht: Vorschuss läuft oder wird selbst beantragt. Erwachsene Kinder und Enkel (jemand anderes beantragt) zählen nur, wenn es sonst keines gibt
  function dabei(a) { var l = betroffen(a), m = l.filter(function (x) { return /^(beziehe|beantragen)$/.test(x.u.status) && x.u.eigen !== 'nein'; }); return m.length ? m : l; }
  // Alle Kinder, bei denen die Antwort für ein Schreiben zum anderen Elternteil fehlt, auch wenn der Vorschuss schon läuft. Wer die Anschrift nennt, muss für sie gefragt haben (Prüferfund 26.12.2026)
  function offene(a) { return ja(a) ? [] : dabei(a).filter(function (x) { return !geklaert(a, x.u); }).map(function (x) { return x.i; }); }
  // relevant: Es geht um ein Schreiben, das den anderen Elternteil betrifft. Dann heißt „nie gefragt“ auch „offen“. → 'ja' | 'offen' | ''
  function lage(a, relevant) {
    if (ja(a)) return 'ja'; if (merk(a) === 'offen' || fragen(a).length) return 'offen'; if (!relevant) return '';
    var l = dabei(a); return (l.length ? l.every(function (x) { return geklaert(a, x.u); }) : /^nein/.test(merk(a))) ? '' : 'offen';
  }
  // Betrifft ein Schreiben den anderen Elternteil? Unterhaltsvorschuss immer; Bildung und Teilhabe, wenn er keinen Unterhalt zahlt (Check) oder Unterhaltsvorschuss im Spiel ist
  function betrifft(id, a, state, antraege) { return id === 'uvg' || (id === 'but' && (!!(state || {}).unterhaltFehlt || !!((antraege || {}).a || {}).uvg || betroffen(a).length > 0)); }
  // Schon geantwortet (für „Antwort ändern“)? Nicht: nie gefragt
  function beantwortet(a) { return ja(a) || /^nein/.test(merk(a)) || betroffen(a).some(function (x) { return x.u.geheim === 'nein' && !gewechselt(x.u); }); }
  function setzen(a, antwort) {
    if (antwort === 'ja') { var l = betroffen(a); l.forEach(function (x) { x.u.geheim = 'ja'; }); if (l.length) delete a.ortGeheim; else a.ortGeheim = 'ja'; return a; }
    var n = kennungen(a);
    kinder(a).forEach(function (x) { if (x.u.geheim === 'ja' || (x.u.status !== 'nein' && !gewechselt(x.u))) x.u.geheim = 'nein'; });
    a.ortGeheim = 'nein' + (n.length ? ':' + n.join(',') : ''); return a;
  }
  // Der Antrag nutzt die Antwort mit: Sie wandert zu den Kindern, für die beantragt wird. Ein „nein“ nie zu einem Kind, dessen anderer Elternteil noch offen ist, außer es ist das einzige
  function uebernehmen(a) {
    var m = merk(a), l = kinder(a).filter(function (x) { return x.u.status === 'beantragen' && x.u.eigen !== 'nein'; }); if (!m) return a;
    if (m === 'offen') { if (!fragen(a).length && !offene(a).length && betroffen(a).some(function (x) { return x.u.geheim === 'ja' || klar(a, x.u); })) delete a.ortGeheim; return a; }
    if (!l.length) return a;
    if (m === 'ja') { l.forEach(function (x) { x.u.geheim = 'ja'; }); delete a.ortGeheim; return a; }
    l.forEach(function (x) { if (!x.u.geheim && !gewechselt(x.u) && gedeckt(a, x.u) && (eltern(x.u) || (l.length === 1 && m === 'nein'))) x.u.geheim = 'nein'; });
    if (m === 'nein') { var n = kennungen(a); if (n.length === 1) a.ortGeheim = 'nein:' + n[0]; else delete a.ortGeheim; } return a;
  }
  // Wurde das Kind entfernt, bei dem „ja“ stand, und steht es sonst nirgends? Dann neu fragen, statt still wieder die Anschrift zu nennen
  function abgleich(alt, neu) {
    if (!istObj(neu) || !ja(alt) || ja(neu)) return neu; var da = leute(neu).map(function (p) { return (p || {}).id; });
    if (kinder(alt).some(function (x) { return x.u.geheim === 'ja' && da.indexOf(x.p.id) < 0; })) neuFragen(neu); return neu;
  }
  // Alle Antworten zurücknehmen und neu fragen
  function neuFragen(a) { kinder(a).forEach(function (x) { delete x.u.geheim; }); a.ortGeheim = 'offen'; return a; }
  // Für ein Schreiben: Ist die Frage auch nur bei einem Kind offen, gilt sie in dieser KOPIE bei allen als offen, damit keine Angabe die Anschrift nennt. Nie auf die echte Akte anwenden
  function ganzOffen(kopie) { kinder(kopie).forEach(function (x) { if (x.u.geheim === 'nein') delete x.u.geheim; }); kopie.ortGeheim = 'offen'; return kopie; }
  function leer() { return { v: 1, zaehler: 1, personen: [{ id: 'p1', rolle: 'ich', jn: {} }], autos: [], vermoegen: {} }; } // wie Akte.leer (Test vergleicht)

  // ---------- Weitergabe: eigenes Merkmal neben der Anschrift, auch ohne „Angaben für Anträge“ ----------
  function merkmal(a, state, antraege) { var r = betrifft('but', a, state, antraege), l = lage(a, r); return l || ((r && beantwortet(a)) || /^nein/.test(merk(a)) ? 'nein' : ''); }
  // Empfang: Akte (oder null) und Merkmal → Akte, in der die Regel oben gilt
  function empfangen(a, m) { if (!/^(ja|offen|nein)$/.test(m)) return a; a = a || leer(); if (m === 'ja') setzen(a, 'ja'); else if (m === 'offen') { if (!ja(a)) a.ortGeheim = 'offen'; } else if (!ja(a) && !merk(a)) a.ortGeheim = 'nein'; return a; }

  // ---------- Speicher und Frage in der App (init: Haupt-App) ----------
  var ctx = null;
  function lies(text) { try { var a = text ? JSON.parse(text) : null; return istObj(a) ? a : null; } catch (e) { return null; } }
  function akte() { return ctx ? lies(ctx.akte()) : null; }
  function fuer(id) { if (!ctx || !/^(uvg|but)$/.test(id)) return ''; var a = akte(); return lage(a, betrifft(id, a, ctx.state(), ctx.antraege())); }
  function antworten(antwort) {
    var roh = ctx.akte(), a = lies(roh); if (roh && !a) return false; // nicht lesbar: nichts überschreiben, die Anschrift bleibt leer
    a = a && leute(a).length ? a : leer(); return ctx.setzen(antwort, JSON.stringify(setzen(a, antwort))) !== false;
  }
  var TEXT = {
    frage: 'Muss euer Wohnort vor dem anderen Elternteil geheim bleiben?', frageMehr: 'Muss euer Wohnort vor einem der anderen Elternteile geheim bleiben?',
    was: 'Zum Beispiel, weil er oder sie Gewalt oder eine Entführung angedroht hat, dir nachstellt oder schon gewalttätig war. Hast du Angst davor, wähle „Ja“ und sprich mit dem Jugendamt darüber.',
    offen: 'Bis du antwortest, bleibt deine Anschrift in diesen Schreiben leer: ', offenBrief: 'Bis du antwortest, bleibt deine Anschrift in diesem Schreiben leer.',
    ja: 'Euer Wohnort soll geheim bleiben. Deine Anschrift steht deshalb nicht in diesen Schreiben: ', jaBrief: 'Euer Wohnort soll geheim bleiben. Deine Anschrift steht deshalb nicht in diesem Schreiben.',
    weg: 'Gib die Schreiben am besten selbst ab und sag dort, wie das Amt dich erreicht. Kannst du nicht hingehen, ruf vorher an und frag, wie du deine Anschrift sicher mitteilst. Schreib sie nicht auf den Umschlag. Frag auch, ob das Amt den anderen Elternteil anschreibt: Am Absender kann er die Stadt erkennen.', aufbewahren: 'Bewahre den Brief so auf, dass der andere Elternteil ihn nicht findet.',
    andere: 'In deinen anderen Schreiben steht deine Anschrift. Sag oder schreib der Stelle, dass sie die Anschrift nicht weitergeben darf.',
    kurzJa: 'In einigen Schreiben bleibt deine Anschrift leer.', kurzNein: 'Deine Anschrift steht in allen Schreiben.', mehr: 'Mehr dazu', knopfJa: 'Ja, geheim halten', knopfNein: 'Nein', aendern: 'Antwort ändern', leerWegen: 'Deine Anschrift ist hier leer. Den Grund und die Frage dazu findest du oben auf dieser Seite.', zurFrage: 'Zur Frage', fehler: 'Das ließ sich nicht speichern. Deine Anschrift bleibt leer.',
    satz: 'Meine Anschrift soll der andere Elternteil nicht erfahren. Ich teile sie Ihnen gesondert mit. Bitte geben Sie meine Anschrift nicht weiter.'
  };
  // Anzeige in der App-Sprache wie im Antragsweg (src/antrag-sprache.js, Texte erst bei Bedarf): gezeichnet wird deutsch, ohne Übersetzung bleibt Deutsch stehen. Auch für die Hinweise bei der Weitergabe. TEXT.satz steht nur in Schreiben ans Amt und bleibt deutsch
  function inSprache(e) {
    e.lang = 'de'; e.dir = 'ltr'; var W = typeof window !== 'undefined' ? window : {}, l = W.document ? W.document.documentElement.lang : 'de'; if (!l || l === 'de' || !W.AntragswegApp || typeof Promise === 'undefined') return e;
    var los = function () { var S = W.AntragSprache; if (S) S.laden(l, function (ok) {
      if (!ok || W.document.documentElement.lang !== l || e.hasAttribute('data-awt-l')) return; var aussen = e.parentElement && e.parentElement.closest('[data-awt-l]');
      if (aussen) { e.lang = l; e.dir = S.rtl(l) ? 'rtl' : 'ltr'; } else S.anzeigen(e, l); // im Antragsweg und auf der Änderungsseite übersetzt schon die Seite selbst
    }); };
    Promise.resolve().then(function () { if (W.AntragSprache || !W.AntragswegApp.lader) los(); else W.AntragswegApp.laden(los); }); return e;
  }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  // Kasten mit Frage oder Antwort. ids: Leistungen; namen: ihre Namen; o.brief: steht direkt an einem einzelnen Schreiben; o.andere: es gibt weitere Schreiben mit Anschrift; o.nach(): danach neu zeichnen
  function kasten(ids, namen, o) {
    o = o || {}; if (!ctx || !ids.length) return null; var a = akte(), l = ids.map(fuer), g = l.indexOf('ja') >= 0 ? 'ja' : l.indexOf('offen') >= 0 ? 'offen' : '';
    if (!g && !(beantwortet(a) && ids.some(function (id) { return betrifft(id, a, ctx.state(), ctx.antraege()); }))) return null;
    var b = el('div', 'og-kasten' + (g === 'offen' ? ' card' : '')), m = el('p', 'msg'); inSprache(b); b.setAttribute('role', 'group'); b.setAttribute('aria-label', 'Anschrift in den Schreiben'); b.setAttribute('data-og', g || 'nein'); m.setAttribute('role', 'status');
    var knopf = function (cls, t, fn) { var k = el('button', cls, t); k.type = 'button'; k.addEventListener('click', fn); return k; };
    var los = function (x) { return function () { if (!antworten(x)) { m.textContent = TEXT.fehler; return; } if (o.nach) o.nach(); }; };
    var frage = function () {
      b.textContent = ''; var p = el('p', 'og-frage'), r = el('div', 'btns'); p.tabIndex = -1; p.appendChild(el('b', '', kennungen(a).length > 1 ? TEXT.frageMehr : TEXT.frage)); b.appendChild(p); b.appendChild(el('p', 'small', TEXT.was));
      if (g === 'offen') b.appendChild(el('p', 'small', o.brief ? TEXT.offenBrief : TEXT.offen + namen.join(', ') + '.'));
      r.appendChild(knopf('btn ghost og-ja', TEXT.knopfJa, los('ja'))); r.appendChild(knopf('btn ghost og-nein', TEXT.knopfNein, los('nein'))); b.appendChild(r); b.appendChild(m); return p;
    };
    if (g === 'offen') { frage(); return b; }
    // Nach der Antwort nur eine neutrale Zeile, falls jemand mitliest; der Rest ist zugeklappt (Prüfung 159ce8f5, T3)
    b.appendChild(el('p', 'small', g ? TEXT.kurzJa : TEXT.kurzNein));
    if (g) { var d = el('details', 'mehr og-mehr'); d.appendChild(el('summary', '', TEXT.mehr)); [o.brief ? TEXT.jaBrief : TEXT.ja + namen.join(', ') + '.', TEXT.weg, TEXT.aufbewahren].concat(o.andere ? TEXT.andere : []).forEach(function (x) { d.appendChild(el('p', 'small', x)); }); b.appendChild(d); }
    b.appendChild(knopf('linkbtn og-aendern', TEXT.aendern, function () { frage().focus(); })); return b;
  }
  function init(c) { ctx = c; }
  return { lage: lage, ja: ja, fragen: fragen, gewechselt: gewechselt, betrifft: betrifft, beantwortet: beantwortet, setzen: setzen, uebernehmen: uebernehmen, abgleich: abgleich, leer: leer, merkmal: merkmal, empfangen: empfangen, neuFragen: neuFragen, vormerken: vormerken, antwortKind: antwortKind, offene: offene, ganzOffen: ganzOffen, init: init, akte: akte, fuer: fuer, antworten: antworten, kasten: kasten, inSprache: inSprache, TEXT: TEXT };
})();
if (typeof module !== 'undefined') module.exports = OrtGeheim;
