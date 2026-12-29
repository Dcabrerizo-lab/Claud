// Kostenlose Beratungsstellen per Postleitzahl (Ergebnis des Leistungs-Checks, Kasten „Unsicher? Eine Beratungsstelle …“).
// Bayern: geprüfte Liste je Kreis aus amtlichen Verzeichnissen (content/beratung-bayern.json, erzeugt von tools/build-beratung.js, mit Quelle
// und Abrufdatum je Verzeichnis). Außerhalb Bayerns oder ohne Postleitzahl: nur die amtliche bzw. amtlich geförderte Suche als Link.
// Läuft offline (Daten fest eingebaut) und in Node (test/test-beratung-plz.js). Ausgabe als HTML nur über esc() des Aufrufers.
var Beratung = (function () {
  'use strict';
  var D = null;
  function init(data) { D = data && data.s && data.k ? data : null; return !!D; }
  function available() { return !!D; }
  // Suchseiten (abgerufen 01.12.2026):
  //  - Schuldnerberatung: Stellensuche der Arbeitsgemeinschaft Schuldnerberatung der Verbände (meine-schulden.de, schon in der Schulden-Hilfe genutzt)
  //  - Pflege: ZQP-Beratungsdatenbank (Zentrum für Qualität in der Pflege, gemeinnützige Stiftung; Pflegestützpunkte und Beratungsstellen bundesweit)
  //  - EUTB: Fachstelle Teilhabeberatung (vom Bundesministerium für Arbeit und Soziales gefördert)
  //  - Sozialberatung: Beratungsstellenfinder der Sozialplattform (Bund und Länder)
  var SUCHE = {
    sb: 'https://www.meine-schulden.de/hilfe-finden/stellensuche',
    pst: 'https://www.zqp.de/beratung-pflege/',
    eutb: 'https://www.teilhabeberatung.de/beratung/beratungsangebote-der-eutb',
    soz: 'https://sozialplattform.de/inhalt/beratungsstellenfinder'
  };
  var ARTEN = ['sb', 'pst', 'eutb'];
  var EUTB_WEB = 'https://www.teilhabeberatung.de/beratung/';
  // Stellen einer Art im Kreis (Kreisschlüssel ags, nur Bayern): [{ name, zusatz, strasse, ort, tel, web }]
  // Gemeindeschlüssel (8 bzw. 12 Stellen, src/behoerden.js) auf den Kreis (5 Stellen) kürzen
  function kreis(ags) { return ags ? String(ags).slice(0, 5) : ''; }
  function liste(art, ags) {
    ags = kreis(ags);
    if (!D || !ags || !D.k[ags]) return [];
    return D.k[ags].map(function (i) { return D.s[i]; }).filter(function (s) { return s && s[0] === art; }).map(function (s) {
      return { name: s[1], zusatz: s[2], strasse: s[3], ort: s[4], tel: s[5], web: s[6] ? (art === 'eutb' ? EUTB_WEB + s[6] : s[6]) : '' };
    });
  }
  function quelle(art) { return D && D.quellen[art] ? D.quellen[art] : null; }
  // Nur sichere Verweise ausgeben (https, keine anderen Schemata)
  var sicher = function (u) { return /^https:\/\/[^\s"'<>]+$/.test(String(u || '')) ? u : ''; };
  var telLink = function (t) { var n = String(t || '').split(',')[0].replace(/[^\d+]/g, ''); return n.length >= 6 ? 'tel:' + n : ''; };

  // HTML für den Kasten. ctx: { t, esc, ags, bayern (Wohnort in Bayern), plz (5 Ziffern eingetragen) }
  function html(ctx) {
    var t = ctx.t, esc = ctx.esc;
    var link = function (url, txt) { var u = sicher(url); return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(txt) + '</a>' : ''; };
    var mitListe = !!(D && ctx.bayern && ctx.ags && D.k[kreis(ctx.ags)]);
    var kopf = !ctx.plz ? '<p class="small">' + esc(t('bst.plz')) + '</p>' : !mitListe ? '<p class="small">' + esc(t('bst.nurBy')) + '</p>' : '';
    var stelle = function (s) {
      var tl = telLink(s.tel);
      return '<li class="bst-stelle"><strong lang="de">' + esc(s.name) + '</strong>' + (s.zusatz ? '<br><span lang="de">' + esc(s.zusatz) + '</span>' : '') +
        '<br><span lang="de">' + esc(s.strasse) + ', ' + esc(s.ort) + '</span>' +
        (s.tel ? '<br>' + esc(t('bst.tel')) + ': ' + (tl ? '<a href="' + esc(tl) + '">' + esc(s.tel) + '</a>' : esc(s.tel)) : '') +
        (s.web && sicher(s.web) ? '<br>' + link(s.web, t('bst.web')) : '') + '</li>';
    };
    var teil = function (art) {
      var l = mitListe ? liste(art, ctx.ags) : [], q = quelle(art), innen = '';
      if (l.length) innen = '<ul class="bst-liste">' + l.map(stelle).join('') + '</ul>' + (q ? '<p class="small muted">' + esc(t('bst.quelle', { q: q.titel, d: q.stand })) + '</p>' : '');
      else if (mitListe) innen = '<p class="small">' + esc(t('bst.keine')) + '</p>' + (q ? '<p class="small">' + link(q.url, t('bst.liste')) + '</p>' : '');
      if (art === 'pst') innen += '<p class="small">' + esc(t('bst.pstKasse')) + '</p>';
      if (art === 'eutb') innen += '<p class="small">' + esc(t('bst.eutbFrei')) + '</p>';
      innen += '<p class="small">' + link(SUCHE[art], t('bst.link')) + '</p>';
      return '<details class="bst"><summary>' + esc(t('bst.' + art)) + (l.length ? ' (' + l.length + ')' : '') + '</summary>' + innen + '</details>';
    };
    // zuerst: 'soz' = Allgemeine Sozialberatung oben und offen (Seite „Beratungsstelle finden“, src/app.js stelleZeichnen)
    var vorn = ctx.zuerst === 'soz', soz = '<details class="bst"' + (vorn ? ' open' : '') + '><summary>' + esc(t('bst.soz')) + '</summary><p class="small">' + esc(t('bst.sozText')) + '</p><p class="small">' + link(SUCHE.soz, t('bst.link')) + '</p></details>';
    // Schon ausgefüllt? Vorgang an die Beratungsstelle geben (2-W1): Link nach „Mein Ordner“ (src/app.js, [data-kwaus]); nicht im Beratungsmodus
    var rs = ctx.rs ? '<p class="small bst-rs"><button type="button" class="linkbtn" data-kwaus="1">' + esc(t('kw.aus.link')) + '</button></p>' : '';
    var hx = ctx.zuerst ? 'h3' : 'h4'; return '<' + hx + '>' + esc(t('bst.h')) + '</' + hx + '>' + kopf + (vorn ? soz + ARTEN.map(teil).join('') : ARTEN.map(teil).join('') + soz) + rs;
  }
  return { init: init, available: available, liste: liste, quelle: quelle, html: html, SUCHE: SUCHE };
})();
if (typeof module !== 'undefined') module.exports = Beratung;
