// Zeit im Fall für Beratungsstellen (Vorschlag, von David übernommen 25.12.2026). Rechenteil ohne Oberfläche, läuft in Node. Schalter und Verwendung: src/stat-beratung.js
// („Beratung abschließen“ schlägt die gemessene Zeit als Dauer vor; danach beginnt sie bei 0). Ereignisse meldet src/app.js.
// - Nur im Beratungsmodus mit gültiger Lizenz (c.darf(), wie src/statistik.js) und erst, wenn die Stelle es einschaltet. Standard: AUS.
// - Gezählt wird nur aktive Zeit im geöffneten Vorgang: Pause bei Sperre, im Hintergrund, ohne Vorgang und nach 2 Minuten ohne Eingabe.
// - Gespeichert werden nur ganze Minuten je Vorgang: { v: 1, an, f: { Vorgang: Minuten } }. Kein Datum, keine Uhrzeit, kein Name, keine Fachkraft, kein Gerät, keine Inhalte.
// - Speicherort: im verschlüsselten Tresor neben den Vorgängen (src/vorgaenge.js zeit/zeitSetzen), kein eigener Schlüssel, geht nie bei der Weitergabe mit. Löschen eines Vorgangs (von Hand oder
//   automatisch nach 30/90 Tagen) und „Alles löschen“ löschen seine Minuten; Ausschalten löscht alle.
// - Beschäftigtendatenschutz: Auf einem persönlichen Gerät sagen Zeiten auch etwas über die Fachkraft. Deshalb Standard aus, getrennt von der Statistik schaltbar, keine Auswertung je Fachkraft,
//   keine Rangliste, kein Export je Fall. Rechtliche Prüfung vorgemerkt: docs/PRUEFUNG-ANWALT.md E25.
var Fallzeit = (function () {
  'use strict';
  var PAUSE = 2 * 60 * 1000, MIN = 60 * 1000, MAX_MIN = 100000, MAX_FAELLE = 5000;
  // c = { darf(), lesen() → gespeicherte Daten oder null, schreiben(d) → false, wenn nicht gespeichert, jetzt() → Millisekunden (am besten performance.now: springt nicht mit der Uhr) }
  var c = null, lauf = null, rest = {};
  function id(x) { return typeof x === 'string' && /^[\w-]{1,64}$/.test(x) && !(x in Object.prototype) ? x : ''; }
  function gueltig(d) {
    if (!d || typeof d !== 'object' || d.v !== 1 || !d.f || typeof d.f !== 'object' || Array.isArray(d.f)) return { v: 1, an: false, f: {} };
    var f = {}; Object.keys(d.f).slice(0, MAX_FAELLE).forEach(function (k) { var n = d.f[k]; if (id(k) && typeof n === 'number' && n === Math.floor(n) && n > 0 && n <= MAX_MIN) f[k] = n; });
    return { v: 1, an: d.an === true, f: f };
  }
  function lesen() { try { return gueltig(c && c.lesen ? c.lesen() : null); } catch (e) { return gueltig(null); } }
  function schreiben(d) { try { return c.schreiben(d) !== false; } catch (e) { return false; } }
  function darf() { try { return !!(c && c.darf && c.darf()); } catch (e) { return false; } }
  function aktiv() { return darf() && lesen().an; }
  function jetzt() { return Number(c.jetzt()); }
  function verbinden(x) { c = x; lauf = null; rest = {}; }
  // Bis jetzt vergangene aktive Zeit gutschreiben: höchstens bis 2 Minuten nach der letzten Eingabe; ein Rücksprung der Uhr zählt nicht
  function buchen() {
    if (!lauf) return;
    var t = jetzt(), bis = Math.min(t, lauf.letzte + PAUSE), ms = bis - lauf.seit; lauf.seit = t;
    if (!(ms > 0)) return;
    var k = lauf.id, sum = (rest[k] || 0) + ms, min = Math.floor(sum / MIN);
    if (min > 0) { var d = lesen(); if (!d.an) return; d.f[k] = Math.min(MAX_MIN, (d.f[k] || 0) + min); if (!schreiben(d)) { rest[k] = sum; return; } } // nicht gespeichert: Zeit bleibt für den nächsten Versuch
    rest[k] = sum - min * MIN;
  }
  function anhalten() { if (lauf && aktiv()) buchen(); lauf = null; }
  // Vorgang geöffnet (auch nach Entsperren oder Rückkehr aus dem Hintergrund)
  function oeffnen(vorgang) { anhalten(); var k = id(vorgang); if (!k || !aktiv()) return false; var t = jetzt(); lauf = { id: k, seit: t, letzte: t }; return true; }
  // Eingabe, Tippen, Scrollen. Nach einer Pause beginnt die Zeit hier neu
  function eingabe() { if (!lauf) return; if (!aktiv()) { lauf = null; return; } buchen(); var t = jetzt(); lauf.seit = t; lauf.letzte = t; }
  function einschalten(an) {
    if (!darf()) return false;
    var d = lesen(); if (an !== true) { lauf = null; d.f = {}; } else { anhalten(); d = lesen(); } // ausschalten löscht alle Minuten
    d.an = an === true; rest = {}; return schreiben(d);
  }
  function minuten(vorgang) { if (!aktiv()) return null; buchen(); var k = id(vorgang); return k ? lesen().f[k] || 0 : null; }
  function loeschen(vorgang) { var k = id(vorgang), d = lesen(); if (!k) return false; if (lauf && lauf.id === k) lauf = null; delete rest[k]; if (!(k in d.f)) return true; delete d.f[k]; return schreiben(d); }
  function laeuft(vorgang) { return !!lauf && lauf.id === vorgang; }
  // „Rückgängig“ nach dem Zählen einer Beratung: die gemessenen Minuten wieder dazu
  function zurueck(vorgang, min) { var k = id(vorgang); if (!k || !aktiv() || !(min > 0)) return false; var d = lesen(); d.f[k] = Math.min(MAX_MIN, (d.f[k] || 0) + Math.floor(min)); return schreiben(d); }
  function allesLoeschen() { lauf = null; rest = {}; var d = lesen(); d.f = {}; return schreiben(d); }
  return { verbinden: verbinden, aktiv: aktiv, einschalten: einschalten, oeffnen: oeffnen, eingabe: eingabe, sperre: anhalten, hintergrund: anhalten, schliessen: anhalten, minuten: minuten, loeschen: loeschen, allesLoeschen: allesLoeschen, laeuft: laeuft, zurueck: zurueck, gueltig: gueltig };
})();
if (typeof globalThis !== 'undefined') globalThis.Fallzeit = Fallzeit;
if (typeof module !== 'undefined') module.exports = Fallzeit;
