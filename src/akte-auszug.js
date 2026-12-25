// Auszug der Haushaltsakte (lotse.akte) für die Weitergabe: „Angaben für Anträge“, beide Richtungen. Auftrag David 25.12.2026. Rein, ohne DOM, ohne Abhängigkeiten (steht schon beim Start bereit, die Rechenteile der Anträge nicht).
// Geht NIE mit: Konto, Steuer-ID, Rentennummer, Geschlecht (lotse.akte-privat steht nicht in Weitergabe.FELDER) und alle Nummern in der Akte selbst (Versicherungs-, Akten-, Kindergeldnummer …), auch wenn sie in einem freien Text stehen;
//   angefangene Seiten (fragenEntwurf). Im Zweifel weglassen.
// weggelassen: 1 in der Akte = es fehlt mindestens eine Angabe (Nummer ODER Aufenthalt, nie welche). Bleibt auf dem weiteren Weg stehen.
// Aufenthalt: Ohne eigenen Haken fehlt alles, was etwas darüber sagt, in allen Anträgen, auch „Asylbewerberleistungen“ als Einkommen oder Nachweis. Rekursiv nach Schlüsselnamen, damit ein neuer Antrag nicht durchrutscht.
//   Fragen, die jede Person ohne deutschen Pass bekommt (Schlüssel wie aufenthalt, duldung, asylblg), fallen unabhängig von der Antwort weg: Dass sie offen sind, verrät nichts.
//   Verrät dagegen erst die ANTWORT etwas (rf.leistung = 'asylblg', freier Text „Ausländerbehörde“), fällt der ganze Abschnitt dieses Antrags weg. Sonst zeigte die Lücke genau das Weggelassene.
var AkteAuszug = (function () {
  'use strict';
  var AUF_FELD = /asyl|aufenthalt|duldung|gestattung|einreise|kostenzusage|dritterzahlt|aussiedler|^seit15$|^asl$/i;
  var AUF_WERT = /asyl|duldung|geduldet|gestattung|aufenthalts(erlaubnis|titel|status|recht)|niederlassungserlaubnis|ausl(ä|ae)nder(beh|amt)|abschieb|fiktionsbesch|ankunftsnachweis|fl(ü|ue)chtling|aussiedler|bleiberecht|grenz(ü|ue)bertritt|ausweisersatz|25\s*\(?(abs(atz|\.)?\s*)?[45]\)?\s*aufenth|§\s*2[2-5]\s*(abs|a\b)|\bbamf\b/i;
  var NR_FELD = /iban|^bic$|^konto(nr|nummer)$|steuer(id|nr|nummer)|^(steuer|rv|az)$|vnr|nummer|aktenzeichen|kundennr|kassenr|bgnr|amtaz|bvaz|vtaz/i, NR_NICHT = /hausnummer|telefonnummer/i;
  // IBAN, Rentenversicherungsnummer, Krankenversichertennummer, Steuer-ID (11 Ziffern, nie mit 0 vorn; mit + davor ist es ein Telefon)
  var NR_WERT = [/\b[A-Z]{2}\d{2}(\s?[A-Z0-9]{4}){3,7}(\s?[A-Z0-9]{1,3})?\b/i, /\b\d{2}\s?\d{6}\s?[A-Z]\s?\d{3}\b/i, /\b[A-Z]\s?\d{9}\b/i, /(^|[^+\d])[1-9]\d(\s?\d{3}){3}(?!\d)/];
  var MERKER = /^(personenStand|gefragt|gesehen)$/;
  function istObj(o) { return !!o && typeof o === 'object'; }
  function kopie(o) { return JSON.parse(JSON.stringify(o)); }
  // Alle Felder; tun(Objekt, Schlüssel, Wert, Weg) → true = Feld weg. Von hinten, damit Listen stimmen. → Zahl der entfernten Felder
  function gehe(o, weg, tun) {
    var n = 0; Object.keys(o).reverse().forEach(function (k) { var v = o[k], w = weg.concat(k); if (tun(o, k, v, w)) { if (Array.isArray(o)) o.splice(+k, 1); else delete o[k]; n++; } else if (istObj(v)) n += gehe(v, w, tun); }); return n;
  }
  function nummern(a) { return gehe(a, [], function (o, k, v) { if (/^(id|tel|geb|plz)$|Tel$|Plz$/.test(k) && !istObj(v)) return false; return (!Array.isArray(o) && NR_FELD.test(k) && !NR_NICHT.test(k)) || (typeof v === 'string' && NR_WERT.some(function (r) { return r.test(v); })); }); }
  // Abschnitt, zu dem ein Weg gehört: a.rf …, personen[2].but …
  function abschnitt(w) { return w[0] === 'personen' ? w.slice(0, 3) : w.slice(0, 1); }
  function aufenthalt(a) {
    var n = 0, ab = {}, rest = function (w) { return !MERKER.test(w[0]); }; delete a.fragenEntwurf;
    ['personenStand', 'gefragt', 'gesehen'].forEach(function (t) { if (istObj(a[t])) gehe(a[t], [t], function (o, k, v) { var id = istObj(v) ? String(v.id || '') : typeof v === 'string' ? v : ''; return (!Array.isArray(o) && AUF_FELD.test(k)) || AUF_FELD.test(id) || AUF_WERT.test(id); }); }); // welche Frage beantwortet ist
    n += gehe(a, [], function (o, k, v, w) { return rest(w) && !Array.isArray(o) && AUF_FELD.test(k); });
    gehe(a, [], function (o, k, v, w) { if (rest(w) && typeof v === 'string' && AUF_WERT.test(v)) ab[JSON.stringify(abschnitt(w))] = true; return false; });
    Object.keys(ab).forEach(function (s) { var w = JSON.parse(s), o = a; w.slice(0, -1).forEach(function (k) { o = o[k]; }); delete o[w[w.length - 1]]; n++; }); return n;
  }
  // akte → Kopie für die Weitergabe. mitAufenthalt: eigener Haken gesetzt
  function auszug(akte, mitAufenthalt) { var a = kopie(akte), n; delete a.fragenEntwurf; n = nummern(a); if (!mitAufenthalt) n += aufenthalt(a); if (n) a.weggelassen = 1; return a; }
  // Themen für die Vorschau: [{ id, n? }], id person | geld | wohnen | gesundheit
  var GESUND = /^(sb|pg)$|schwanger|entbindung|behinder|krankheit|ernaehrung|merk(zeichen|G$)|palliativ|erwerbsfaehig|erwerbsgemindert|pflege(grad|zeit)|gdb/i, GELD = /^(arbeit|ag|lohn.*|einnahmen|ein|kindGeld|vermoegen|autos|geld|gelder|brutto|netto|neben.*|zuletzt|einkommen|ek)$/i, WOHNEN = /^(wohnen|grundmiete|nebenkosten|heizkosten|wg|wbs|warmwasser|flaeche)$/;
  function themen(a) {
    var da = {}; gehe(kopie(a), [], function (o, k, v, w) { if (Array.isArray(o) || MERKER.test(w[0]) || v === '' || v == null || (istObj(v) && !Object.keys(v).length)) return false; if (GESUND.test(k)) da.gesundheit = true; if (GELD.test(k)) da.geld = true; if (WOHNEN.test(k)) da.wohnen = true; return false; });
    return [{ id: 'person', n: (a.personen || []).length }].concat(['geld', 'wohnen', 'gesundheit'].filter(function (t) { return da[t]; }).map(function (t) { return { id: t }; }));
  }
  // Steht mehr darin als eine leere Akte?
  function voll(a) { return istObj(a) && Array.isArray(a.personen) && (a.personen.length > 1 || a.personen.some(function (p) { return istObj(p) && Object.keys(p).some(function (k) { return !/^(id|rolle)$/.test(k) && p[k] !== '' && p[k] != null && !(istObj(p[k]) && !Object.keys(p[k]).length); }); })); }
  // Form einer fremden Akte: 1 bis 20 Personen, die erste stellt den Antrag, Kennungen p1, p2 … und nie doppelt
  function formOk(a) {
    var obj = function (o) { return istObj(o) && !Array.isArray(o); }, da = {}; if (!obj(a) || !Array.isArray(a.personen) || !a.personen.length || a.personen.length > 20 || a.fragenEntwurf != null) return false;
    return a.personen.every(function (p, i) { if (!obj(p) || (p.jn != null && !obj(p.jn)) || (i === 0) !== (p.rolle === 'ich') || (i && !/^(partner|kind|andere)$/.test(p.rolle))) return false; if (p.id == null) return true; if (!/^p\d{1,4}$/.test(p.id) || da[p.id]) return false; da[p.id] = true; return true; }) && (a.autos == null || Array.isArray(a.autos)) && (a.vermoegen == null || obj(a.vermoegen));
  }
  return { auszug: auszug, themen: themen, voll: voll, formOk: formOk, ohneAufenthalt: function (a) { var b = kopie(a); aufenthalt(b); return b; }, hatAufenthalt: function (a) { return istObj(a) && aufenthalt(kopie(a)) > 0; }, AUF_FELD: AUF_FELD, AUF_WERT: AUF_WERT };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = AkteAuszug;
