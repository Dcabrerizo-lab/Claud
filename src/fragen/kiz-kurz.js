// Fragen-Tabelle Kurzantrag Kinderzuschlag (KiZ 1-K). Rechenteil: src/kizkurz-antrag.js. Form: docs/ANTRAGSFRAGEN.md. Bedeutung der Fragen am 27.12.2026 mit dem Vordruck (Stand Februar 2026) verglichen.
// Früherer Name und Wohnland: dieselben Fragen wie im ganzen Antrag (src/fragen/kinderzuschlag.js).
var FragenKizKurz = (function () {
  'use strict';
  /* global FragenKinderzuschlag, KizKurzAntrag, PersonenStand */
  var node = typeof require === 'function', M = function () { return typeof KizKurzAntrag !== 'undefined' ? KizKurzAntrag : node ? require('../kizkurz-antrag.js') : null; };
  var KZ = typeof FragenKinderzuschlag !== 'undefined' ? FragenKinderzuschlag : node ? require('./kinderzuschlag.js') : null, PST = typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('../personen-stand.js') : null;
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  function pName(a) { var i = M().partnerIndex(a); return i > 0 ? txt(a.personen[i].vor) || 'deine Partnerin oder dein Partner' : ''; }
  function ihr(k, wir, ich) { return M().partnerIndex(k.a) > 0 ? wir : ich; }
  // „Weiß ich nicht“ gilt hier nie als „nein“: Dann ist der ganze Antrag der sichere Weg
  function pruefe(id, text, hilfe, ja, nein, unklar) { return { art: 'wahl', text: text, hilfe: hilfe, wahl: [['nein', nein], ['ja', ja]].concat(unklar === false ? [] : [['weiss', 'Weiß ich nicht genau']]), lies: function (k) { return M().antwort(k.a, id, k.tag) || undefined; }, setz: function (k, v) { M().setze(k.a, id, v, k.tag); }, zufall: function (k, z) { return id === 'laeuft' ? 'ja' : z() < 0.97 ? 'nein' : 'ja'; } }; }
  var GANZ = ' Nimm den ganzen Antrag „Kinderzuschlag“.';
  var fragen = {
    personGewechselt: PST.frage(), wohnland: KZ.fragen.wohnland, frueher: KZ.fragen.frueher, frueherName: KZ.fragen.frueherName,
    laeuft: { art: 'jn', text: function (k) { return ihr(k, 'Bekommt ihr gerade Kinderzuschlag?', 'Bekommst du gerade Kinderzuschlag?'); }, hilfe: 'Kinderzuschlag ist etwas anderes als Kindergeld.', lies: function (k) { return M().antwort(k.a, 'laeuft', k.tag) || undefined; }, setz: function (k, v) { M().setze(k.a, 'laeuft', v, k.tag); }, zufall: function () { return 'ja'; } },
    letzter: pruefe('letzter', 'War der letzte Antrag auf Kinderzuschlag ein Kurzantrag?', 'Der Kurzantrag hat nur eine Seite mit Fragen. Zweimal hintereinander geht er nicht.', 'Ja, ein Kurzantrag', 'Nein, der ganze Antrag mit Anlagen'),
    groesse: pruefe('groesse', 'Hat sich in den letzten 6 Monaten geändert, wer zur Familie im Haushalt gehört?', 'Zum Beispiel: Geburt, ein Kind zieht ein oder aus, Trennung, neue Partnerin oder neuer Partner.', 'Ja', 'Nein', false),
    vermoegen: pruefe('vermoegen', 'Hat sich in den letzten 6 Monaten geändert, ob ihr viel Vermögen habt?', 'Viel heißt: 2 Personen mehr als 55.000 Euro, 3 Personen mehr als 70.000 Euro, je weitere Person 15.000 Euro mehr.', 'Ja, jetzt ist es so viel oder nicht mehr so viel', 'Nein'),
    einkommen: pruefe('einkommen', 'Ist euer Einkommen in den letzten 6 Monaten um mehr als 15 Prozent gestiegen oder gesunken?', 'Netto, Eltern und Kinder zusammen, auch Krankengeld. Beispiel: aus 2.000 Euro werden mehr als 2.300 oder weniger als 1.700.', 'Ja', 'Nein'),
    wohnkosten: pruefe('wohnkosten', 'Sind eure Wohnkosten in den letzten 6 Monaten um mehr als 15 Prozent gestiegen oder gesunken?', 'Miete mit Nebenkosten und Heizung. Beispiel: aus 800 Euro werden mehr als 920 oder weniger als 680.', 'Ja', 'Nein'),
    wer: { art: 'wahl', text: 'Wer hat den letzten Antrag auf Kinderzuschlag gestellt?', hilfe: 'Das ist die Person, die das Kindergeld bekommt.', wahl: function (k) { return [['ich', 'Ich'], ['partner', pName(k.a) || 'Die andere Person']]; }, lies: function (k) { return M().wer(k.a) || undefined; }, setz: function (k, v) { M().stellt(k.a, v); } },
    zwei: { art: 'jn', text: function (k) { return 'Bekommen du und ' + pName(k.a) + ' beide Kindergeld, jeder für ein anderes Kind im Haushalt?'; }, hilfe: 'Dann unterschreibt ihr beide.', lies: function (k) { return M().zwei(k.a) || undefined; }, setz: function (k, v) { M().setzeZwei(k.a, v); } }
  };
  var weiss = function (id) { return function (k) { return M().antwort(k.a, id, k.tag) === 'weiss' ? 'Der Kurzantrag geht nur, wenn du sicher „Nein“ sagen kannst.' + GANZ : id === 'groesse' && M().antwort(k.a, id, k.tag) === 'nein' && M().wurde25(k.a, k.tag) && !M().neuesKind(k.a, k.tag) ? 'Im Haushalt steht ein Kind, das in den letzten 6 Monaten 25 geworden ist. Damit hat sich die Familie geändert.' + GANZ : id === 'groesse' && M().antwort(k.a, id, k.tag) === 'nein' && M().neuesKind(k.a, k.tag) ? 'Im Haushalt steht ein Kind, das in den letzten 6 Monaten geboren ist. Damit hat sich die Familie geändert.' + GANZ : ENDE[id] + GANZ; }; };
  var ENDE = { groesse: 'Der Kurzantrag geht nur, wenn dieselben Personen wie vor 6 Monaten zur Familie gehören.', vermoegen: 'Der Kurzantrag geht nur, wenn sich beim Vermögen nichts Wesentliches geändert hat.', einkommen: 'Der Kurzantrag geht nur, wenn sich das Einkommen höchstens um 15 Prozent geändert hat.', wohnkosten: 'Der Kurzantrag geht nur, wenn sich die Wohnkosten höchstens um 15 Prozent geändert haben.', letzter: 'Nach einem Kurzantrag muss der nächste Antrag wieder vollständig sein.' };
  var ende = { laeuft: 'Den Kurzantrag gibt es nur, wenn schon Kinderzuschlag läuft.' + GANZ }; Object.keys(ENDE).forEach(function (id) { ende[id] = weiss(id); });
  return {
    antrag: 'kizkurz', name: 'Kinderzuschlag: Kurzantrag', kurz: 'Kinderzuschlag weiter bekommen, wenn sich nichts Wesentliches geändert hat.', modul: M, laender: null, stelle: 'bei der Familienkasse',
    seiten: { kizkPruefen: { titel: 'Geht der Kurzantrag?', hilfe: '' }, kizkWer: { titel: 'Wer stellt den Antrag?', hilfe: '' }, kizkPerson: { titel: 'Weitere Angaben', hilfe: '' } },
    fragen: fragen, ende: ende,
    hand: { keinWohnsitz: KZ.hand.keinWohnsitz, unterschrift: KZ.hand.unterschrift, datum: KZ.hand.datum, kindergeldnummer: KZ.hand.kindergeldnummer, titel: KZ.hand.titel, unterschriftPartner: 'Zwei weitere Unterschriften der zweiten Person, die auch Kindergeld bekommt: unter dem Antrag und unter dem Einverständnis', kindergeldnummerPartner: KZ.hand.kindergeldnummerPartner, auslandKlaeren: KZ.hand.auslandKlaeren, 'zuLang:': KZ.hand['zuLang:'], 'feld:': KZ.hand['feld:'] },
    gruende: { passtNicht: function (k) { var t = ende[(k.x || {}).id]; return typeof t === 'function' ? t(k) : t || ''; } },
    lauf: function (a) { M().aufraeumen(a); }
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenKizKurz;
