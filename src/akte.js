// Haushaltsakte: Angaben für amtliche Anträge, einmal erfasst, in allen Formularen genutzt (Entscheidung David 25.12.2026, vor dem Pilot).
// Reiner Rechenteil ohne Oberfläche und ohne Speicher. Übergibt bestätigte Antworten an src/pdf-ausfuellen.js (eintraege → fuellen).
// Grundsätze:
//  - Jede Frage meint genau das, was im Vordruck steht. Werte aus dem Check werden nie still übernommen (Prüfvermerk 03.12.2026: Heizkosten,
//    Personenzahl und Auto-Wert meinen im Check etwas anderes). Was die Person hier beantwortet, darf ins Formular.
//  - Nie gefragt und nie eingetragen: Konto/IBAN, Steuer-ID, Rentenversicherungsnummer, Unterschrift und ihr Datum, Ja/Nein-Knöpfe → vonHand().
//  - Nur fragen, was fehlt und was für diesen Haushalt gilt (fehlende()).
// Bedeutung der Felder: Vordrucke 10/2026 der Bundesagentur für Arbeit (HA ba042689, KDU ba032980, EK ba032960, VM ba033055), Texte abgerufen
// 25.12.2026. FALLE: HA Nr. 62–66 (txtfAG…) meint den Arbeitgeber, der noch Lohn schuldet, nicht den jetzigen. Nur EK Nr. 9–13 ist der jetzige.
var Akte = (function () {
  'use strict';
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };

  // ---------- Prüfen und Schreibweise ----------
  function datum(v) {
    var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(txt(v)); if (!m) return '';
    var d = new Date(Date.UTC(+m[3], m[2] - 1, +m[1]));
    if (d.getUTCFullYear() !== +m[3] || d.getUTCMonth() !== m[2] - 1 || d.getUTCDate() !== +m[1] || +m[3] < 1900) return '';
    return ('0' + m[1]).slice(-2) + '.' + ('0' + m[2]).slice(-2) + '.' + m[3];
  }
  // Betrag in deutscher Schreibweise: „530“, „530,50“, „1.250,00“. Mehrdeutiges („1.25“, „12,345“) → leer, nie raten
  function betrag(v) {
    var t = txt(v).replace(/\s?€$/, ''); if (!/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(t)) return '';
    var p = t.replace(/\./g, '').split(','), ganz = p[0].replace(/^0+(?=\d)/, '');
    return ganz.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + ((p[1] || '') + '00').slice(0, 2);
  }
  function zahl(v) { var t = txt(v); return /^\d{1,3}$/.test(t) && +t > 0 ? String(+t) : ''; }
  function plz(v) { var t = txt(v); return /^\d{5}$/.test(t) ? t : ''; }
  var FORM = { text: txt, datum: datum, betrag: betrag, zahl: zahl, plz: plz };

  // Alter in vollen Jahren am Stichtag (ISO jjjj-mm-tt); null, wenn unbekannt oder nach dem Stichtag geboren
  function alter(geb, tag) {
    var g = datum(geb), m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(tag || '')); if (!g || !m) return null;
    var p = g.split('.'), a = +m[1] - +p[2]; if (+(m[2] + m[3]) < +(p[1] + p[0])) a--;
    return a < 0 ? null : a;
  }

  // ---------- Fragen ----------
  // seite: Fragen mit gleicher Seite stehen zusammen auf einem Bildschirm. wenn: nur fragen, wenn es für den Haushalt gilt. frei: darf leer bleiben
  var W = function (k) { return function (a) { return a.wohnen === k; }; };
  var warm = function (a) { return a.wohnen === 'miete' && a.pauschal === 'nein'; };
  var FRAGEN = [
    { id: 'geburtsort', seite: 'person', art: 'text' }, { id: 'geburtsland', seite: 'person', art: 'text' }, { id: 'staat', seite: 'person', art: 'text' },
    { id: 'geburtsname', seite: 'person', art: 'text', frei: true },
    { id: 'familienstand', seite: 'familie', wahl: ['ledig', 'verheiratet', 'verwitwet', 'eingetragen', 'getrennt', 'geschieden', 'aufgehoben'] },
    { id: 'getrenntSeit', seite: 'familie', art: 'datum', wenn: function (a) { return /^(getrennt|geschieden|aufgehoben)$/.test(a.familienstand); } },
    { id: 'beginn', seite: 'beginn', wahl: ['sofort', 'spaeter'] },
    { id: 'beginnAb', seite: 'beginn', art: 'datum', wenn: function (a) { return a.beginn === 'spaeter'; } },
    { id: 'krankenkasse', seite: 'kasse', art: 'text' },
    { id: 'wohnen', seite: 'wohnen', wahl: ['miete', 'eigentum', 'keine'] },
    { id: 'personenWohnung', seite: 'wohnen', art: 'zahl', wenn: function (a) { return a.wohnen === 'miete' || a.wohnen === 'eigentum'; } },
    { id: 'pauschal', seite: 'miete', wahl: ['nein', 'ja'], wenn: W('miete') },
    { id: 'grundmiete', seite: 'miete', art: 'betrag', wenn: warm }, { id: 'nebenkosten', seite: 'miete', art: 'betrag', wenn: warm }, { id: 'heizkosten', seite: 'miete', art: 'betrag', wenn: warm },
    { id: 'pauschalmiete', seite: 'miete', art: 'betrag', wenn: function (a) { return a.wohnen === 'miete' && a.pauschal === 'ja'; } },
    { id: 'warmwasser', seite: 'heizung', wahl: ['zentral', 'dezentral'], wenn: function (a) { return a.wohnen === 'miete' || a.wohnen === 'eigentum'; } }
  ];
  // Haushalt: personen[0] = antragstellende Person. rolle: ich | partner | kind | andere
  // arbeit: 'nein' | 'ja'; dazu ag, agStr, agNr, agPlz, agOrt, lohnMonat: 'laufend' | 'folge'
  function leer() { return { v: 1, personen: [{ rolle: 'ich' }], autos: [] }; }

  function gilt(f, a) { return !f.wenn || f.wenn(a); }
  function wert(f, a) { var v = a[f.id]; return f.wahl ? (f.wahl.indexOf(v) >= 0 ? v : '') : FORM[f.art](v); }
  var PERSON = [['vor', 'text'], ['nach', 'text'], ['geb', 'datum']], ANSCHRIFT = [['str', 'text'], ['nr', 'text'], ['plz', 'plz'], ['ort', 'text']];
  var ARBEIT = [['ag', 'text'], ['agStr', 'text'], ['agNr', 'text'], ['agPlz', 'plz'], ['agOrt', 'text']];
  // Braucht die Person eine eigene Anlage EK? (Vordruck EK: Mitglied der Bedarfsgemeinschaft ab 15 Jahren.) „andere“: nicht, die Zuordnung klärt das Jobcenter
  function mitEK(p, i, tag) { if (i === 0 || p.rolle === 'partner') return true; var x = alter(p.geb, tag); return p.rolle === 'kind' && x !== null && x >= 15 && x < 25; }

  // Was noch fehlt: [{ id, seite, person? }] in fester Reihenfolge. Nichts, was für den Haushalt nicht gilt
  function fehlende(a, tag) {
    var aus = [], personen = a.personen || [];
    personen.forEach(function (p, i) {
      PERSON.concat(i ? [] : ANSCHRIFT).forEach(function (x) { if (!FORM[x[1]](p[x[0]])) aus.push({ id: x[0], seite: 'person', person: i }); });
    });
    FRAGEN.forEach(function (f) { if (gilt(f, a) && !f.frei && !wert(f, a)) aus.push({ id: f.id, seite: f.seite }); });
    personen.forEach(function (p, i) {
      if (!mitEK(p, i, tag)) return;
      if (p.arbeit !== 'ja' && p.arbeit !== 'nein') { aus.push({ id: 'arbeit', seite: 'arbeit', person: i }); return; }
      if (p.arbeit === 'nein') return;
      ARBEIT.forEach(function (x) { if (!FORM[x[1]](p[x[0]])) aus.push({ id: x[0], seite: 'arbeit', person: i }); });
      if (p.lohnMonat !== 'laufend' && p.lohnMonat !== 'folge') aus.push({ id: 'lohnMonat', seite: 'arbeit', person: i });
    });
    return aus;
  }

  // ---------- Welche Formulare ----------
  // [{ vordruck, person?, warum }]; person = Index in personen. HA Abschnitt G und H, HA Nr. 32 (UH1)
  function formulare(a, tag) {
    var aus = [{ vordruck: 'HA' }], personen = a.personen || [];
    personen.forEach(function (p, i) {
      if (!i) return;
      var x = alter(p.geb, tag);
      if (p.rolle === 'partner') aus.push({ vordruck: 'WEP', person: i });
      else if (p.rolle === 'kind' && x !== null && x < 15) aus.push({ vordruck: 'KI', person: i });
      else if (p.rolle === 'kind' && x !== null && x < 25) aus.push({ vordruck: 'WEP', person: i, pruefen: true }); // WEP nur für unverheiratete Kinder
      else aus.push({ vordruck: '?', person: i });
    });
    if (a.wohnen === 'miete' || a.wohnen === 'eigentum') aus.push({ vordruck: 'KDU' });
    personen.forEach(function (p, i) { if (mitEK(p, i, tag)) aus.push({ vordruck: 'EK', person: i }); });
    aus.push({ vordruck: 'VM' });
    if (/^(getrennt|geschieden|aufgehoben)$/.test(a.familienstand)) aus.push({ vordruck: 'UH1' });
    return aus;
  }

  // ---------- Einträge je Formular ----------
  var STAND = { ledig: 'Ledig', verheiratet: 'Verheiratet', verwitwet: 'Verwitwet', eingetragen: 'Eingetragen', getrennt: 'Getrennt', geschieden: 'Geschieden', aufgehoben: 'Aufgehoben' };
  function eintraege(a, vordruck, person, tag) {
    var aus = [], personen = a.personen || [], ich = personen[0] || {};
    var t = function (feld, v) { if (v) aus.push({ feld: feld, wert: v, aus: 'akte' }); };
    var x = function (feld, an) { if (an) aus.push({ feld: feld, kreuz: true, aus: 'akte' }); };
    var f = {}; FRAGEN.forEach(function (q) { f[q.id] = gilt(q, a) ? wert(q, a) : ''; });
    var kopf = function () { t('txtfPersonVorname', txt(ich.vor)); t('txtfPersonNachname', txt(ich.nach)); t('datePersonGebDatum', datum(ich.geb)); };
    var adr = function () { t('txtfPersonStr', txt(ich.str)); t('txtfPersonHausNr', txt(ich.nr)); t('txtfPersonPlz', plz(ich.plz)); t('txtfPersonOrt', txt(ich.ort)); };
    if (vordruck === 'HA') {
      kopf(); adr();
      t('txtfPersonGebName', f.geburtsname); t('txtfPersonGebOrt', f.geburtsort); t('txtfPersonGebLand', f.geburtsland); t('txtfPersonStaat', f.staat);
      t('txtfPersonTel', txt(ich.tel));
      if (f.familienstand) x('chbxFamStand' + STAND[f.familienstand], true);
      t('dateGetrennt', f.getrenntSeit);
      x('chbxBUEGSofort', f.beginn === 'sofort'); x('chbxBUEGSpaeter', f.beginn === 'spaeter' && !!f.beginnAb); t('dateBUEGSpaeter', f.beginnAb);
      t('txtfKV', f.krankenkasse);
      x('chbxWohnenEhegatte', personen.some(function (p, i) { return i && p.rolle === 'partner'; }));
      x('chbxWohnenKindU15', personen.some(function (p, i) { var y = alter(p.geb, tag); return i && p.rolle === 'kind' && y !== null && y < 15; }));
      // chbxWohnenKind (15 bis 24 Jahre, unverheiratet), Verwandte, Sonstige: hängt an Angaben, die SoLo nicht fragt → vonHand
    } else if (vordruck === 'KDU') {
      kopf(); adr(); t('txtfBGNr', txt(a.bgNr));
      t('numfUnterkunftAnzahlPersonen', f.personenWohnung);
      x('chbxWohnenMiete', a.wohnen === 'miete'); x('chbxWohnenEigentum', a.wohnen === 'eigentum');
      [['grundmiete', 'Grundmiete'], ['nebenkosten', 'Nebenkosten'], ['heizkosten', 'Heizkosten'], ['pauschalmiete', 'Pauschalmiete']].forEach(function (k) {
        if (f[k[0]] && f[k[0]] !== '0,00') { x('chbxBedarf' + k[1], true); t('numfBedarf' + k[1], f[k[0]]); }
      });
      x('chbxWasserZentral', f.warmwasser === 'zentral'); x('chbxWasserDezentral', f.warmwasser === 'dezentral');
    } else if (vordruck === 'EK') {
      var p = personen[person || 0]; if (!p) return [];
      kopf(); t('txtfBGNr', txt(a.bgNr));
      if (person) { t('txtfBGVorname', txt(p.vor)); t('txtfBGNachname', txt(p.nach)); t('dateBGGebDatum', datum(p.geb)); }
      if (p.arbeit === 'ja') {
        t('txtfAGName', txt(p.ag)); t('txtfAGStr', txt(p.agStr)); t('txtfAGHausNr', txt(p.agNr)); t('txtfAGPlz', plz(p.agPlz)); t('txtfAGOrt', txt(p.agOrt));
        x('chbxEinkommenMonat', p.lohnMonat === 'laufend'); x('chbxEinkommenFolgemonat', p.lohnMonat === 'folge');
      }
    } else if (vordruck === 'VM') {
      kopf(); t('txtfBGNr', txt(a.bgNr));
      (a.autos || []).slice(0, 6).forEach(function (au, i) {
        var z = 'Z' + (i + 1);
        t('txtfKfZName' + z, txt(au.wem)); t('txtfKfZModell' + z, txt(au.modell)); t('numfKfZWert' + z, betrag(au.wert));
      });
    }
    return aus;
  }

  // Was die Person selbst einträgt, je Formular (Schlüssel für die Texte der Oberfläche)
  function vonHand(a, vordruck, person, tag) {
    var aus = [], personen = a.personen || [];
    if (vordruck === 'HA') {
      aus = ['konto', 'nummern', 'janein'];
      if (personen.some(function (p, i) { if (!i || p.rolle === 'partner') return false; var y = alter(p.geb, tag); return p.rolle === 'andere' || y === null || y >= 15; })) aus.push('mitbewohner');
    } else if (vordruck === 'KDU') aus = ['flaeche', 'heizart'].concat(a.wohnen === 'eigentum' ? ['eigentum'] : [], ['direktzahlung']);
    else if (vordruck === 'EK') aus = ['janein', 'einnahmen', 'ausgaben'];
    else if (vordruck === 'VM') aus = ['janein', 'konten'].concat((a.autos || []).length ? ['autodaten'] : []);
    else aus = ['ganz'];
    return aus.concat('unterschrift');
  }

  return { FRAGEN: FRAGEN, leer: leer, fehlende: fehlende, formulare: formulare, eintraege: eintraege, vonHand: vonHand, alter: alter, datum: datum, betrag: betrag };
})();
if (typeof module !== 'undefined') module.exports = Akte;
