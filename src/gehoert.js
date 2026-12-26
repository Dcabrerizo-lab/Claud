// Wozu gehört eine Angabe? Anschrift zur Schule, Nummer zur Krankenkasse, Quadratmeter zur Wohnung, Antwort zur Partnerin. Ändert sich das eine, darf das andere nicht still stehen bleiben. Auftrag David 25.12.2026.
// EIN Helfer für alle Rechenteile und Fragen-Tabellen (Sozialhilfe, Unterhaltsvorschuss, Bildung). Rein, ohne DOM. Laden: nach src/gleich.js, vor src/<x>-antrag.js.
// Bezug: { id, o: Objekt mit den Angaben, felder: abhängige Angaben, fest: [Auswahl, Kennung], text: [eingetippte Namen], leeren?: true, da?(f), weg?(f) }. o.zu[f] = { f, t } merkt sich, wozu die Angabe gehörte.
//   fest anders (andere Auswahl, andere Person) → sicher ein Wechsel: nachfuehren() nimmt die Angabe weg, sie wird neu gefragt
//     Mehrere Antworten mit „+“ verbunden: Kommt eine dazu, ist es kein Wechsel, und die Angabe gehört weiter nur zu den alten. Fällt eine davon weg, ist es einer
//   text anders → vielleicht nur ein Tippfehler: wartet() nennt die Angaben, der Rechenteil trägt nichts davon ein und fragt einmal (id); antwort() räumt auf
//   Nur „gefüllt → anders gefüllt“ ist ein Wechsel. Ein Teil, der dazukommt oder leer wird, ändert nichts
//   leeren: Ist der Text ganz leer (Anschrift gelöscht), bleibt keine Kopie davon in zu, nur '?' = „war etwas anderes oder dasselbe: fragen“
var Gehoert = (function () {
  'use strict';
  /* global Gleich */
  var node = typeof require === 'function', G = function () { return typeof Gleich !== 'undefined' ? Gleich : node ? require('./gleich.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  function da(r, f) { if (r.da) return r.da(f); var v = r.o[f]; return !(v == null || v === ''); }
  function weg(r, f) { if (r.weg) r.weg(f); else delete r.o[f]; }
  function merker(r, f) { var z = (r.o.zu || {})[f]; return z && Array.isArray(z.f) && Array.isArray(z.t) ? z : null; }
  function enthaelt(neu, alt) { var l = neu.split('+'); return alt.split('+').every(function (x) { return l.indexOf(x) >= 0; }); } // jede gemerkte Art steht noch da
  function festAnders(r, z) { return (r.fest || []).some(function (v, i) { return !!txt(v) && !!z.f[i] && !enthaelt(txt(v), z.f[i]); }); }
  function textAnders(r, z) { return (r.text || []).some(function (v, i) { return !!txt(v) && !!z.t[i] && !G().name(v, z.t[i]); }); }
  function liste(r, pruefe) { return !r.o ? [] : r.felder.filter(function (f) { var z = merker(r, f); return !!z && da(r, f) && pruefe(r, z); }); }
  function wartet(r) { return liste(r, function (x, z) { return !festAnders(x, z) && textAnders(x, z); }); }
  function gewechselt(r) { return liste(r, festAnders); }
  function setze(r, f, alt) { var teil = function (l, a) { return (l || []).map(function (v, i) { return txt(v) || (a && a[i]) || ''; }); }; (r.o.zu = r.o.zu || {})[f] = { f: teil(r.fest, alt && alt.f).map(function (v, i) { var a = alt && alt.f[i]; return a && enthaelt(v, a) ? a : v; }), t: teil(r.text, alt && alt.t) }; }
  function nachfuehren(r) {
    if (!r.o) return; var neu = gewechselt(r), offen = wartet(r), leer = r.leeren && !(r.text || []).some(txt);
    r.felder.forEach(function (f) {
      var z = merker(r, f); if (!da(r, f)) { if (r.o.zu) delete r.o.zu[f]; return; } if (neu.indexOf(f) >= 0) { weg(r, f); delete r.o.zu[f]; return; }
      if (leer) { if (z && z.t.some(Boolean)) r.o.zu[f] = { f: z.f, t: z.t.map(function (v) { return v ? '?' : ''; }) }; return; } if (offen.indexOf(f) < 0) setze(r, f, z);
    });
    if (r.o.zu && !Object.keys(r.o.zu).length) delete r.o.zu;
  }
  // anders: true = wirklich etwas anderes (alte Angaben weg), false = nur anders geschrieben (alles behalten)
  function antwort(r, anders) { wartet(r).forEach(function (f) { if (anders) { weg(r, f); delete r.o.zu[f]; } else setze(r, f); }); if (anders && r.danach) r.danach(); }
  function bisher(r) { var f = wartet(r)[0], z = f && merker(r, f); return z ? txt(z.t.filter(function (v) { return v && v !== '?'; }).join(' ')) : ''; }
  // Eine Angabe wurde gerade neu eingegeben: Sie gehört zu dem, was jetzt dasteht
  function neu(o, f) { if (o && o.zu) delete o.zu[f]; }
  return { wartet: wartet, gewechselt: gewechselt, nachfuehren: nachfuehren, antwort: antwort, bisher: bisher, neu: neu, txt: txt };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Gehoert;
