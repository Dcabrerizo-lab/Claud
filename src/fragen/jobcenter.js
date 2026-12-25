// Gemeinsame Bausteine der zwei Jobcenter-Tabellen src/fragen/weiterbewilligung.js und src/fragen/anlagen.js: Texte und Speicherorte zu allem, was AkteAnlagen.fehlende() nennt.
// Form der Fragen: docs/ANTRAGSFRAGEN.md. Kein Rechnen hier. Geschrieben wird nur über AkteAnlagen.ablage()/ablageWba()/bestaetige()/dieselbePerson(), damit nichts bei einem anderen Menschen landet.
// Bündeln: Was mehrere Menschen betrifft, wird einmal gefragt („Wer arbeitet?“). Was nicht angetippt ist, gilt erst mit „Weiter“ als „nein“ (buendel: 'haushalt').
var FragenJobcenter = (function () {
  'use strict';
  /* global Akte, AkteAnlagen, FragenGemeinsam */
  var node = typeof module !== 'undefined' && typeof require === 'function';
  var A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('../akte.js') : null; }, M = function () { return typeof AkteAnlagen !== 'undefined' ? AkteAnlagen : node ? require('../akte-anlagen.js') : null; };
  var G = function () { return typeof FragenGemeinsam !== 'undefined' ? FragenGemeinsam : node ? require('./gemeinsam.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, wert = function (v, k) { return typeof v === 'function' ? v(k) : v; };
  function mitName(t, n) { return n !== 'Diese Person' ? t.replace(/\{n\}/g, n) : t.replace(/(von|bei|mit|für) \{n\}/g, function (m, v) { return v + (v === 'für' ? ' diese' : ' dieser') + ' Person'; }).replace(/\{n\}/g, function (m, stelle) { return stelle ? 'diese Person' : n; }); }
  function du(ich, andere) { return function (k) { return k.i ? mitName(andere, k.name) : ich; }; }
  var volljaehrig = function (k) { return A().alter((k.p || {}).geb, k.tag) >= 18; };
  function personen(a) { return a.personen || []; }
  function wahlPersonen(k, nur) { return personen(k.a).map(function (p, i) { return [p.id || String(i), i ? k.namen(i) : 'Ich', i]; }).filter(function (x) { return !nur || nur(x[2]); }).map(function (x) { return x.slice(0, 2); }); }
  // Wer gehört zur Bedarfsgemeinschaft? HA, WEP, KI; ab 15 (und Partner) = gross
  function blatt(k, i) { return A().blatt(personen(k.a)[i], i, k.tag); }
  function bg(k, i) { return !!blatt(k, i); }
  function gross(k, i) { return /^(HA|WEP)$/.test(blatt(k, i) || ''); }

  // „Wer …?“ einmal für alle: lies nur, wenn für jede gemeinte Person eine Antwort da ist; setz schreibt ja oder nein für genau diese Personen
  function wer(o) {
    var alle = function (k) { return personen(k.a).map(function (p, i) { return i; }).filter(function (i) { return o.gilt(k, i); }); };
    return { art: 'mehr', buendel: 'haushalt', zurueckAnders: true, allein: ['Keine'], kurz: o.kurz, text: function (k) { var l = alle(k); return l.length === 1 && l[0] === 0 ? o.ich : o.text; }, hilfe: o.hilfe, aendern: o.aendern,
      wahl: function (k) { var l = alle(k); return l.map(function (i) { return [String(i), l.length === 1 && !i ? 'Ja' : i ? k.namen(i) : 'Ich']; }).concat([['Keine', l.length === 1 && !l[0] ? 'Nein' : 'Niemand']]); },
      lies: function (k) { var l = alle(k), w = l.map(function (i) { return o.lies(personen(k.a)[i]); }); return !l.length || w.some(function (x) { return x !== 'ja' && x !== 'nein'; }) ? [] : w.indexOf('ja') < 0 ? ['Keine'] : l.filter(function (i, n) { return w[n] === 'ja'; }).map(String); },
      setz: function (k, v) { v = v || []; alle(k).forEach(function (i) { o.setz(personen(k.a)[i], !v.length ? '' : v.indexOf(String(i)) >= 0 ? 'ja' : 'nein'); }); } };
  }
  function jnWer(id, ich, text, hilfe, gilt, kurz) { return wer({ ich: ich, text: text, hilfe: hilfe, kurz: kurz, gilt: gilt, lies: function (p) { return (p.jn || {})[id]; }, setz: function (p, v) { (p.jn = p.jn || {})[id] = v; } }); }

  var EIN = [['Kindergeld', 'Kindergeld'], ['Unterhalt', 'Unterhalt'], ['Unterhaltsvorschuss', 'Unterhaltsvorschuss'], ['Wohngeld', 'Wohngeld'], ['Kinderzuschlag', 'Kinderzuschlag'], ['Arbeitslosengeld', 'Arbeitslosengeld'], ['Renten', 'Rente'], ['Elterngeld', 'Elterngeld'], ['Krankengeld', 'Krankengeld'], ['BAfoeG', 'BAföG'], ['BAB', 'Berufsausbildungsbeihilfe'], ['Ausbildungsgeld', 'Ausbildungsgeld'], ['Kurzarbeitergeld', 'Kurzarbeitergeld'],
    ['Übergangsgeld', 'Übergangsgeld'], ['Insolvenzgeld', 'Insolvenzgeld'], ['Sozialhilfe', 'Sozialhilfe'], ['Vermietung', 'Geld aus Vermietung'], ['Sachbezuege', 'Kostenloses Essen oder andere Sachleistungen vom Arbeitgeber'], ['Digital', 'Geld aus Online-Plattformen'], ['Sonstige', 'Anderes Geld', 'Zum Beispiel Trinkgeld, Pflegegeld, Zinsen oder Geschenke']];
  var BESITZ = [['konto', 'Konto', 'Auch Kreditkarte, PayPal oder Online-Konto'], ['bargeld', 'Bargeld'], ['sparen', 'Sparbuch, Sparkonto oder Tagesgeld'], ['auto', 'Auto, Motorrad oder Wohnmobil'], ['altersvorsorge', 'Altersvorsorge', 'Zum Beispiel Riester-Rente'], ['versicherung', 'Versicherung, die später Geld auszahlt', 'Zum Beispiel Sterbegeldversicherung'],
    ['bausparen', 'Bausparvertrag'], ['wertpapiere', 'Aktien, Fonds oder Sparbriefe'], ['eigenheim', 'Haus oder Wohnung, in der ihr selbst wohnt'], ['weitereImmobilie', 'Weitere Häuser oder Wohnungen'], ['grundstueck', 'Unbebautes Grundstück'], ['schenkung10Jahre', 'In den letzten 10 Jahren etwas verschenkt oder übertragen', 'Geld oder Wertvolles'],
    ['sonstigesVermoegen', 'Anderes Wertvolles', 'Zum Beispiel Schmuck, Gold oder Kryptowährung'], ['selbstImHaushalt', 'Jemand ist oder war selbständig']];
  var KOSTEN = ['wohnen', 'personenWohnung', 'pauschal', 'grundmiete', 'nebenkosten', 'heizkosten', 'pauschalmiete', 'sonstigeKosten', 'sonstigerBetrag'], WOHNSEITE = /^(wohnen|personenWohnung)$/;
  var wohnX = function (k) { return KOSTEN.filter(function (id) { return txt(k.a[id]); }).map(function (id) { return { id: id, seite: WOHNSEITE.test(id) ? 'wohnen' : 'miete' }; }); };

  // Anzeigen für „Stimmt das noch?“: [Bezeichnung, Wert, Eintrag zum Ändern]
  function klartext(q, k, v) {
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) return ''; if (v === 'weiss') return 'weiß ich nicht'; if (q.art === 'jn') return v === 'ja' ? 'Ja' : 'Nein';
    if (q.art === 'liste') return v.map(function (z) { var kk = Object.assign({}, k, { eintrag: z }); return Object.keys(q.felder).map(function (f) { var u = q.felder[f]; return u.wenn && !u.wenn(kk) ? '' : klartext(u, kk, z[f]); }).filter(Boolean).join(', '); }).filter(Boolean).join('; ');
    if (q.wahl) return [].concat(v).map(function (x) { var t = (wert(q.wahl, k) || []).filter(function (y) { return String(y[0]) === String(x); })[0]; return t ? t[1] : txt(x); }).join(', ');
    return txt(v) + (q.art === 'betrag' ? ' Euro' : '');
  }
  function zeile(fragen, k, x) { var q = fragen[x.id] || G().fragen[x.id], kk = Object.assign({}, k, { x: x, i: x.person == null ? null : x.person, p: x.person == null ? null : personen(k.a)[x.person], name: x.person == null ? '' : k.namen(x.person) }), t; if (!q || !q.lies || (q.wenn && !q.wenn(kk))) return null; t = klartext(q, kk, q.lies(kk)); return t ? [txt(wert(q.kurzText || q.kurz || q.text, kk)), t, x] : null; }
  function zeilen(fragen, k, l) { return l.map(function (x) { return zeile(fragen, k, x); }).filter(Boolean); }

  // ---------- Fragen zu Akte und Haushalt, die beide Tabellen brauchen ----------
  function grund() {
    return {
      person: { art: 'jn', text: function (k) { return 'Ist ' + (k.i ? mitName('{n}', k.name) : 'die Person, für die der Antrag ist,') + ' noch derselbe Mensch wie beim letzten Mal?'; }, hilfe: 'Der Name oder das Geburtsdatum hat sich geändert. Bei „Nein“ löscht SoLo die alten Antworten zu dieser Person.', lies: function () { return undefined; }, zurueckAnders: true, setz: function (k, v) { if (v) M().dieselbePerson(k.a, k.i, v === 'ja'); } },
      verwandt: { art: 'jn', kurz: 'Verwandt', text: function (k) { return mitName('Ist {n} mit jemandem von euch verwandt oder verschwägert?', k.name); }, hilfe: 'Verschwägert heißt: verwandt durch Heirat, zum Beispiel die Schwiegermutter.', lies: function (k) { return ((k.a.anlagen || {})[k.p.id] || {}).verwandt; }, setz: function (k, v) { M().ablage(k.a, k.i, '', k.tag).verwandt = v; } },
      umgezogen: { art: 'wahl', zurueckAnders: true, text: 'Hat sich deine Wohnung geändert?', hilfe: function (k) { return 'Bisher: ' + (A().wohnortText(A().wohnungBisher(k.a)) || 'unbekannt') + '. Jetzt: ' + A().wohnortText(A().wohnort(k.a)) + '.'; }, wahl: [['andere', 'Ja, das ist eine andere Wohnung', 'Dann schaust du die Kosten noch einmal an.'], ['gleich', 'Nein, die Anschrift ist nur anders geschrieben']], lies: function () { return undefined; }, setz: function (k, v) { if (v) A().wohnungNeu(k.a, v === 'andere', k.tag); } },
      wohnungPruefen: { art: 'stand', text: 'Passen diese Angaben zu deiner jetzigen Wohnung?', hilfe: 'Ändere zuerst, was nicht stimmt.', aendern: wohnX, zeigt: function (k) { return zeilen({}, k, wohnX(k)); }, lies: function (k) { return !k.a.wohnungPruefen; }, setz: function (k) { A().wohnungBestaetigt(k.a); } }
    };
  }

  // Formulare, die SoLo nicht füllt: vonHand nennt sie als „ganz:<Kürzel>“ (src/fragen/verzeichnis.js)
  var EXTRA = { EKS: 'Anlage EKS (Einkommen aus selbständiger Arbeit)', UF: 'Anlage UF (Unfall)', UH2: 'Anlage UH2 (Unterhalt in der Schwangerschaft)', MEB: 'Anlage MEB (teure Ernährung wegen einer Krankheit)', BB: 'Anlage BB (besonderer Bedarf)' };
  function ganz(rest) { return EXTRA[rest] ? 'Zusätzlich nötig: ' + EXTRA[rest] + '. Du bekommst sie beim Jobcenter oder auf arbeitsagentur.de.' : 'Frag das Jobcenter, welche Anlage hier noch nötig ist.'; }

  return { ganz: ganz, A: A, M: M, G: G, txt: txt, wert: wert, mitName: mitName, du: du, volljaehrig: volljaehrig, personen: personen, wahlPersonen: wahlPersonen, bg: bg, gross: gross, blatt: blatt, wer: wer, jnWer: jnWer, EIN: EIN, BESITZ: BESITZ, KOSTEN: KOSTEN, wohnX: wohnX, klartext: klartext, zeile: zeile, zeilen: zeilen, grund: grund };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenJobcenter;
