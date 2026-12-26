// Gemeinsamer Seitenrahmen (Vorgabe David 25.12.2026: alle Seiten nach derselben Logik; Regeln und Beispiele: docs/SEITEN-AUFBAU.md). Stile: .rahmen… in src/pc.css.
// Am PC ab 1024 px links Schritte oder Liste, rechts eine Sache; am Handy und bei großer Schrift eine Spalte, die linke Seite steht dann darunter. Keine Texte hier: Beschriftungen gibt die Seite mit.
//   Rahmen.bauen(box, { name, nurPc })          → { links, rechts } (leert box). links versteckt sich selbst, solange sie leer ist. nurPc: am Handy und bei großer Schrift weglassen,
//                                                nur erlaubt, wenn dieselbe Liste dort anders erreichbar ist (z. B. über „Zurück“)
//   Rahmen.schritte(ziel, liste, texte)         Schritte mit Stand. liste: [{ id, titel, text, stand: 'fertig' | 'jetzt' | 'offen', fn }], texte: { h, jetzt, aendern, id }
//   Rahmen.fuss(ziel, { haupt, neben })         Knöpfe immer gleich: erst der eine Hauptknopf, dann die anderen. haupt und neben[]: { text, fn, id }
/* exported Rahmen */
var Rahmen = (function () {
  'use strict';
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, k) { var b = el('button', cls, k.text); b.type = 'button'; if (k.id) b.id = k.id; b.addEventListener('click', k.fn); return b; }
  function bauen(box, o) {
    var w = el('div', 'rahmen' + (o && o.nurPc ? ' rahmen-nur-pc' : '')), l = el('nav', 'rahmen-links pc-seite'), r = el('div', 'rahmen-rechts'); l.setAttribute('aria-label', (o && o.name) || ''); box.textContent = ''; w.appendChild(l); w.appendChild(r); box.appendChild(w); return { links: l, rechts: r };
  }
  function schritte(ziel, liste, t) {
    ziel.textContent = ''; if (!liste.length) return; ziel.setAttribute('aria-label', t.h); ziel.appendChild(el('h3', 'pc-h3', t.h)); var ol = el('ol', 'pc-schritte');
    liste.forEach(function (x) {
      var li = el('li', 'pc-s-' + x.stand), tx = el('div', 'pc-s-t'), p = el('span', 'pc-punkt', x.stand === 'fertig' ? '✓' : ''), u = x.stand === 'jetzt' ? t.jetzt : x.text; if (x.stand === 'jetzt') li.setAttribute('aria-current', 'step'); p.setAttribute('aria-hidden', 'true'); li.appendChild(p);
      tx.appendChild(el('b', '', x.titel)); if (u) tx.appendChild(el('span', 'pc-klein', u)); li.appendChild(tx);
      if (x.fn && x.stand !== 'jetzt') { var k = knopf('pc-link', { text: x.stand === 'fertig' ? t.aendern : t.oeffnen || t.aendern, fn: x.fn, id: (t.id || 'rS-') + x.id }); k.appendChild(el('span', 'vh', ' ' + x.titel)); li.appendChild(k); } ol.appendChild(li);
    }); ziel.appendChild(ol);
  }
  function fuss(ziel, o) { var f = el('div', 'rahmen-fuss'); if (o.haupt) f.appendChild(knopf('pc-knopf pc-haupt', o.haupt)); (o.neben || []).forEach(function (k) { f.appendChild(knopf('pc-link', k)); }); ziel.appendChild(f); return f; }
  return { bauen: bauen, schritte: schritte, fuss: fuss };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Rahmen;
