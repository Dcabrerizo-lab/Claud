// Kleine Test-Tabelle mit allen Antwortarten für test/test-antragsfragen.js und die Probe-Seite (nicht ausliefern). ProbeAntrag ist kein echter Antrag.
var ProbeAntrag = (function () {
  'use strict';
  /* global Akte */
  var A = function () { return typeof Akte !== 'undefined' ? Akte : require('../src/akte.js'); }, t = function (v) { return String(v == null ? '' : v).trim(); };
  function o(a) { return a.probe || {}; }
  function fehlende(a, tag) {
    var aus = [], p = o(a), ich = a.personen[0], dazu = function (id, seite, mehr) { aus.push(Object.assign({ id: id, seite: seite }, mehr)); };
    ['vor', 'nach', 'str', 'nr', 'ort'].forEach(function (k) { if (!t(ich[k])) dazu(k, 'person', { person: 0 }); }); if (!A().datum(ich.geb)) dazu('geb', 'person', { person: 0 }); if (!A().plz(ich.plz)) dazu('plz', 'person', { person: 0 });
    if (p.stand !== tag.slice(0, 7)) { dazu('stand', 'prStart', p.stand ? { grund: 'veraltet' } : null); if (p.stand) return aus; }
    if (!/^(ja|nein)$/.test(p.folge || '')) dazu('folge', 'prStart'); if (p.folge === 'ja' && !t(p.nummer)) dazu('nummer', 'prStart'); if (['post', 'mail', 'selbst'].indexOf(p.weg) < 0) dazu('weg', 'prStart');
    if (!(p.leistung || []).length) dazu('leistung', 'prGeld'); if (!A().betrag(p.lohn)) dazu('lohn', 'prGeld'); if (!/^\d{1,2}$/.test(t(p.stunden))) dazu('stunden', 'prGeld'); if (!A().datum(p.ab)) dazu('ab', 'prGeld'); if (!/^\d{2}\.\d{4}$/.test(t(p.ende))) dazu('ende', 'prGeld'); if (!t(p.grundtext)) dazu('grundtext', 'prGeld');
    if (!a.personen.some(function (q) { return q.id === p.wer; })) dazu('wer', 'prAerzte'); if (!(p.aerzte || []).length && !p.keineAerzte || (p.aerzte || []).some(function (z) { return !t(z.name) || !z.art; })) dazu('aerzte', 'prAerzte');
    a.personen.forEach(function (q, i) { if (q.rolle !== 'kind') return; if (!t(q.vor)) dazu('vor', 'person', { person: i }); if (!/^(ja|nein)$/.test(q.prBeiMir || '')) dazu('beiMir', 'prKind', { person: i }); });
    if (p.folge === 'nein' && t(p.nummer)) dazu('folge', 'prStart', { grund: 'widerspruch' }); if (p.weg === 'mail') dazu('mailHinweis', 'prStart', { grund: 'hinweis', weiter: true });
    return aus;
  }
  return { FASSUNGEN: [{ art: 'P1', name: 'Probeformular' }, { art: 'P2', name: 'Anlage Kind' }], fehlende: fehlende, bestaetige: function (a, tag) { (a.probe = a.probe || {}).stand = tag.slice(0, 7); }, formulare: function (a) { return [{ vordruck: 'P1' }].concat(a.personen.map(function (q, i) { return { vordruck: 'P2', person: i }; }).filter(function (f) { return a.personen[f.person].rolle === 'kind'; })); },
    eintraege: function (a, privat, tag, f) { return f.vordruck === 'P1' ? [{ k: 'grund', wert: o(a).grundtext }] : [{ k: 'name', wert: a.personen[f.person].vor }]; }, vonHand: function (a, privat, tag, f, erg) { return ['unterschrift', 'hinweis:kopie', 'nachweis:lohn'].concat(f.vordruck === 'P1' ? ['konto'] : ['kindnummer'], erg ? (erg.zuLang || []).map(function (k) { return 'zuLang:' + k; }) : []); },
    datenblatt: function (a) { return [{ gruppe: 'Antrag', name: 'Folgeantrag', wert: o(a).folge }, { gruppe: 'Antrag', name: 'Nummer', wert: '', fehlt: true }, { gruppe: 'Geld', name: 'Lohn', wert: o(a).lohn }]; } };
})();
var FragenProbe = (function () {
  'use strict';
  function o(k) { return (k.a.probe = k.a.probe || {}); }
  function feld(id, art, text, mehr) { return Object.assign({ art: art, text: text, lies: function (k) { return o(k)[id]; }, setz: function (k, v) { o(k)[id] = v; } }, mehr); }
  var fragen = {
    folge: feld('folge', 'jn', 'Hast du diesen Antrag schon einmal gestellt?'), nummer: feld('nummer', 'text', 'Welche Nummer steht auf dem letzten Bescheid?', { weiss: true, hilfe: 'Sie steht oben rechts.' }),
    weg: feld('weg', 'wahl', 'Wie soll die Antwort kommen?', { wahl: [['post', 'Mit der Post'], ['mail', 'Per E-Mail', 'nicht jede Stelle bietet das an'], ['selbst', 'Ich hole sie ab']] }),
    leistung: feld('leistung', 'mehr', 'Welches Geld bekommt ihr schon?', { wahl: [['kg', 'Kindergeld'], ['wg', 'Wohngeld'], ['Keine', 'Nichts davon']] }), lohn: feld('lohn', 'betrag', 'Wie viel verdienst du im Monat vor allen Abzügen?', { hilfe: 'Steht auf der Lohnabrechnung.' }), stunden: feld('stunden', 'zahl', 'Wie viele Stunden arbeitest du in der Woche?'),
    ab: feld('ab', 'datum', 'Ab wann möchtest du das Geld?'), ende: feld('ende', 'monat', 'Bis wann läuft dein Arbeitsvertrag?'), grundtext: feld('grundtext', 'lang', 'Warum brauchst du die Hilfe?'),
    wer: feld('wer', 'person', 'Wer war zuletzt beim Arzt?', { wahl: function (k) { return k.a.personen.map(function (p, i) { return [p.id, k.namen(i)]; }); } }),
    aerzte: feld('aerzte', 'liste', 'Bei welchen Ärztinnen und Ärzten?', { neu: 'Weitere Praxis', max: 3, felder: { name: { art: 'text', text: 'Name der Praxis' }, art: { art: 'wahl', text: 'Was für eine Praxis?', wahl: [['haus', 'Hausarztpraxis'], ['fach', 'Facharztpraxis']] }, fach: { art: 'text', text: 'Welches Fach?', wenn: function (k) { return k.eintrag.art === 'fach'; } }, seit: { art: 'text', text: 'Seit wann?', frei: true } },
      keine: { text: 'Bei keiner', ist: function (k) { return !!o(k).keineAerzte; }, setz: function (k, an) { o(k).keineAerzte = an; if (an) o(k).aerzte = []; } } }),
    beiMir: { art: 'jn', text: function (k) { return 'Wohnt ' + k.name + ' die ganze Woche bei dir?'; }, lies: function (k) { return k.p.prBeiMir; }, setz: function (k, v) { k.p.prBeiMir = v; } },
    mailHinweis: { text: 'E-Mails können Fremde mitlesen. Schreib keine Kontonummer hinein.' },
    stand: { art: 'stand', ersteMalStill: true, text: 'Stimmen deine Angaben noch?', zeigt: function (k) { return o(k).lohn ? [['Lohn', o(k).lohn + ' Euro im Monat'], ['Stunden', o(k).stunden || '']] : []; }, aendern: ['lohn', 'stunden'], lies: function (k) { return o(k).stand; }, setz: function (k) { ProbeAntrag.bestaetige(k.a, k.tag); } }
  };
  return { antrag: 'probe', name: 'Probeantrag', kurz: 'Nur zum Testen.', modul: function () { return ProbeAntrag; }, laender: null, seiten: { prStart: { titel: 'Zum Antrag' }, prGeld: { titel: 'Arbeit und Geld', hilfe: 'Alle Beträge für einen Monat.' }, prAerzte: { titel: 'Ärztinnen und Ärzte' }, prKind: { titel: 'Zu diesem Kind' } }, fragen: fragen,
    hand: { 'hinweis:': 'Behalte eine Kopie für dich.', 'nachweis:': 'Die letzte Lohnabrechnung', kindnummer: 'Nummer des Kindes beim Amt' }, gruende: { widerspruch: 'Du hast „Nein“ gesagt, aber eine Nummer vom letzten Bescheid eingetragen. Was stimmt?' }, lauf: function () {} };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = { ProbeAntrag: ProbeAntrag, FragenProbe: FragenProbe };
