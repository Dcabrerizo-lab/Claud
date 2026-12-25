// Fragen-Tabelle Kindergeld (Hauptantrag KG 1 und Anlage Kind). Rechenteil: src/kindergeld-antrag.js. Form: Kopf von test/fragen-lauf.js und Bauvorschrift 25.12.2026.
// Bedeutung der Fragen am 25.12.2026 mit dem Vordruck (Stand September 2025) und seinen Hinweisen verglichen. Ohne Bildschirm, ohne Speicher.
// Zusätze zur Form: liste mit max 1 = ein zusammengehöriger Satz Angaben; Unterfrage frei: true = darf leer bleiben; gruende auch als function (k).
var FragenKindergeld = (function () {
  'use strict';
  /* global Akte, KindergeldAntrag */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('../akte.js') : null; };
  var modul = function () { return typeof KindergeldAntrag !== 'undefined' ? KindergeldAntrag : node ? require('../kindergeld-antrag.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  function kg(k) { return (k.p.kg = k.p.kg || {}); }
  function kind(k) { return txt((k.p || {}).vor) || 'das Kind'; }
  function partner(a) { return (a.personen || []).filter(function (p, i) { return i && p.rolle === 'partner'; })[0] || null; }
  function kinder(a) { return (a.personen || []).map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return x.i && x.p.rolle === 'kind'; }); }
  function alter(k) { return k.p ? A().alter(k.p.geb, k.tag) : null; }
  // Wen meint der Vordruck mit „Sie oder eine unter Punkt 2 genannte Person“? Namen, soweit bekannt. allein = nur die antragstellende Person
  function gemeint(k) {
    var d = (k.p || {}).kg || {}, pa = partner(k.a), o = d.anderer || {}, l = ['du']; if (pa && d.zuPartner !== 'keins') l.push(txt(pa.vor) || 'dein Partner oder deine Partnerin');
    if (modul().brauchtAnderen(k.a, d) && !/^(unbekannt|keine)$/.test(o.lage)) l.push(txt(o.vor) || 'der andere Elternteil');
    return l;
  }
  function allein(k) { return gemeint(k).length === 1; }
  function wer(k) { var l = gemeint(k), s = 'Gemeint: ' + l.slice(0, -1).join(', ') + ' und ' + l[l.length - 1] + '.'; return l.length === 1 ? '' : s.length > 60 ? 'Gemeint sind alle, die hier als Eltern genannt sind.' : s; }
  // Frage an eine Person oder an mehrere; {n} = Name des Kindes
  function fuer(einer, mehrere) { return function (k) { return (allein(k) ? einer : mehrere).replace(/\{n\}/g, kind(k)); }; }
  function hilfe(s) { return function (k) { return (s + ' ' + wer(k)).trim(); }; }
  function jaNein(id, einer, mehrere, h) { return { art: 'jn', text: fuer(einer, mehrere), hilfe: hilfe(h || ''), lies: function (k) { return (k.p.kg || {})[id]; }, setz: function (k, v) { kg(k)[id] = v; } }; }
  // Verhältnis zum Kind: Der Kinderzuschlag stellt dieselbe Frage. Ein Speicherort (p.kg), damit nie zwei verschiedene Antworten dastehen
  function verhaeltnis(id, text) {
    return { art: 'wahl', text: text, wahl: function () { return [['leiblich', 'Leibliches Kind'], ['adoptiv', 'Adoptivkind'], ['stief', 'Stiefkind', 'Kind aus einer anderen Beziehung'], ['pflege', 'Pflegekind'], ['enkel', 'Enkelkind']].concat(id === 'zuPartner' ? [['keins', 'Nichts davon']] : []); },
      lies: function (k) { return (k.p.kg || {})[id]; }, setz: function (k, v) { kg(k)[id] = v; if (k.p.kiz) delete k.p.kiz[id]; } };
  }
  var SEIT = { getrennt: ['Seit wann lebst du dauerhaft getrennt?', 'Seit wann lebt {n} dauerhaft getrennt?'], geschieden: ['Seit wann bist du geschieden?', 'Seit wann ist {n} geschieden?'], aufgehoben: ['Seit wann ist deine Lebenspartnerschaft aufgehoben?', 'Seit wann ist die Lebenspartnerschaft von {n} aufgehoben?'] };

  var fragen = {
    // Noch kein Kind in der Akte. Nur anfügen, nie jemanden entfernen
    kind: { art: 'liste', text: 'Welche Kinder hast du?', hilfe: 'Trage alle Kinder ein, auch die, für die du schon Kindergeld bekommst.', neu: 'Weiteres Kind', max: 12,
      felder: { vor: { art: 'text', text: 'Wie heißt das Kind mit Vornamen?' }, nach: { art: 'text', text: 'Wie heißt das Kind mit Nachnamen?' }, geb: { art: 'datum', text: 'Wann ist das Kind geboren?' } },
      lies: function (k) { return kinder(k.a).map(function (x) { return { vor: x.p.vor, nach: x.p.nach, geb: x.p.geb }; }); },
      setz: function (k, l) { var da = kinder(k.a); l.forEach(function (e, i) { var p = da[i] ? da[i].p : { rolle: 'kind', jn: {} }; p.vor = e.vor; p.nach = e.nach; p.geb = e.geb; if (!da[i]) k.a.personen.push(p); }); A().kennungen(k.a); } },
    // Ohne Person: Bei keinem Kind steht „beantragen“ → ein Kind auswählen
    status: { art: 'wahl', text: function (k) { return k.p ? 'Was gilt beim Kindergeld für ' + kind(k) + '?' : 'Für welches Kind möchtest du Kindergeld beantragen?'; },
      hilfe: function (k) { var x = alter(k); return x === null || x < 18 ? '' : x >= 25 ? 'Ab 25 geht das nur bei einer Behinderung, die schon vorher da war und wegen der das Kind nicht für sich sorgen kann.' : 'Ab 18 geht das nur in bestimmten Fällen, zum Beispiel in Schule, Ausbildung oder Studium.'; },
      wahl: function (k) { return k.p ? [['beantragen', 'Ich möchte Kindergeld beantragen'], ['beziehe', 'Ich bekomme schon Kindergeld'], ['andere', 'Eine andere Person bekommt das Kindergeld'], ['nein', 'Nichts davon']] : kinder(k.a).map(function (x) { return [String(x.i), txt(x.p.vor) || 'Kind ohne Namen', A().datum(x.p.geb) ? 'geboren am ' + A().datum(x.p.geb) : '']; }); },
      lies: function (k) { if (k.p) return (k.p.kg || {}).status; var x = kinder(k.a).filter(function (y) { return (y.p.kg || {}).status === 'beantragen'; })[0]; return x ? String(x.i) : undefined; },
      setz: function (k, v) { var p = k.p || k.a.personen[+v]; (p.kg = p.kg || {}).status = k.p ? v : 'beantragen'; } },
    zuMir: verhaeltnis('zuMir', function (k) { return 'Was ist ' + kind(k) + ' für dich?'; }),
    zuPartner: verhaeltnis('zuPartner', function (k) { return 'Was ist ' + kind(k) + ' für ' + (txt((partner(k.a) || {}).vor) || 'die Person, mit der du zusammenlebst') + '?'; }),
    beiMir: { art: 'jn', text: function (k) { return 'Wohnt ' + kind(k) + ' bei dir?'; }, hilfe: 'Bei „Nein“ fragt der Vordruck nach der anderen Anschrift und dem Grund. Das trägst du selbst ein.', lies: function (k) { return (k.p.kg || {}).beiMir; }, setz: function (k, v) { kg(k).beiMir = v; } },
    anderer: { art: 'liste', max: 1, text: function (k) { return (/^(enkel|pflege)$/.test((k.p.kg || {}).zuMir) ? 'Was weißt du über einen Elternteil von ' : 'Was weißt du über den anderen Elternteil von ') + kind(k) + '?'; }, hilfe: 'Der Vordruck braucht diese Angaben in jedem Fall. Trage ein, was du weißt.',
      felder: {
        lage: { art: 'wahl', text: 'Was trifft zu?', wahl: function (k) { return [['angaben', 'Ich kenne die Person'], ['verstorben', 'Die Person ist verstorben'], ['unbekannt', 'Die Person ist unbekannt', 'Auch, wenn die Vaterschaft nicht festgestellt ist']].concat((k.p.kg || {}).zuMir === 'adoptiv' ? [['keine', 'Ich habe das Kind allein adoptiert']] : []); } },
        vor: { art: 'text', text: 'Wie heißt die Person mit Vornamen?', wenn: bekannt }, nach: { art: 'text', text: 'Wie heißt die Person mit Nachnamen?', wenn: bekannt },
        zu: { art: 'wahl', text: function (k) { return 'Was ist ' + kind(k) + ' für diese Person?'; }, wenn: bekannt, wahl: [['leiblich', 'Leibliches Kind'], ['adoptiv', 'Adoptivkind'], ['stief', 'Stiefkind'], ['pflege', 'Pflegekind'], ['enkel', 'Enkelkind']] },
        geb: { art: 'datum', text: 'Wann ist die Person geboren?', wenn: bekannt, frei: true }, staat: { art: 'text', text: 'Welche Staatsangehörigkeit hat oder hatte die Person?', wenn: bekannt, frei: true },
        anschrift: { art: 'text', text: 'Was ist die letzte Anschrift, die du kennst?', hilfe: 'Straße, Hausnummer, Postleitzahl und Ort. Im Ausland auch das Land.', wenn: bekannt, frei: true }
      },
      lies: function (k) { var o = (k.p.kg || {}).anderer; return o ? [o] : undefined; }, setz: function (k, l) { if (l[0]) kg(k).anderer = l[0]; else delete kg(k).anderer; } },
    vorher: jaNein('vorher', 'Hast du für {n} schon einmal Kindergeld beantragt oder bekommen?', 'Hat jemand von euch für {n} schon einmal Kindergeld beantragt oder bekommen?'),
    oeffentlich: jaNein('oeffentlich', 'Arbeitest du im öffentlichen Dienst, zum Beispiel bei Stadt, Land, Bund oder Bundeswehr?', 'Arbeitet jemand von euch im öffentlichen Dienst, zum Beispiel bei Stadt, Land, Bund oder Bundeswehr?', 'Eine Beamtenpension zählt auch. Kirche, Caritas und Diakonie nicht.'),
    bund: jaNein('bund', 'Ist deine Arbeitsstelle eine Einrichtung des Bundes?', 'Ist die Arbeitsstelle im öffentlichen Dienst eine Einrichtung des Bundes?', 'Zum Beispiel Bundeswehr, Zoll oder ein Bundesamt.'),
    ba: jaNein('ba', 'Arbeitest du bei der Agentur für Arbeit oder einem Jobcenter?', 'Arbeitet jemand von euch bei der Agentur für Arbeit oder einem Jobcenter?'),
    auslandGeld: jaNein('auslandGeld', 'Hattest du in den letzten 5 Jahren Anspruch auf Geld für {n} aus dem Ausland oder zum Beispiel von der EU?', 'Hatte jemand von euch in den letzten 5 Jahren Anspruch auf Geld für {n} aus dem Ausland oder zum Beispiel von der EU?', 'Zum Beispiel ausländisches Kindergeld.'),
    arbeitAusland: jaNein('arbeitAusland', 'Hast du in den letzten 5 Jahren außerhalb von Deutschland gearbeitet?', 'Hat jemand von euch in den letzten 5 Jahren außerhalb von Deutschland gearbeitet?', 'Auch selbständig oder in der Entwicklungshilfe.'),
    stelleAusland: jaNein('stelleAusland', 'Hast du in den letzten 5 Jahren in Deutschland für einen anderen Staat oder die NATO-Streitkräfte gearbeitet?', 'Hat jemand von euch in den letzten 5 Jahren in Deutschland für einen anderen Staat oder die NATO-Streitkräfte gearbeitet?', 'Zum Beispiel in einer Botschaft oder einem Konsulat.'),
    entsandt: jaNein('entsandt', 'Hast du in den letzten 5 Jahren in Deutschland im Auftrag eines Arbeitgebers mit Sitz im Ausland gearbeitet?', 'Hat jemand von euch in den letzten 5 Jahren in Deutschland im Auftrag eines Arbeitgebers mit Sitz im Ausland gearbeitet?', 'Zum Beispiel von der Firma hierher geschickt.'),
    // Nennt fehlende() nicht (der Antrag geht auch ohne, dann von Hand). Der Bildschirm kann sie direkt nach dem Familienstand zeigen
    getrenntSeit: { art: 'datum', nach: 'familienstand', frei: true, wenn: function (k) { return !!SEIT[(k.p || {}).familienstand]; }, text: function (k) { var s = SEIT[(k.p || {}).familienstand] || ['Seit wann gilt dieser Familienstand?', 'Seit wann gilt dieser Familienstand?']; return s[k.i ? 1 : 0].replace('{n}', txt(k.p.vor) || 'diese Person'); }, hilfe: function (k) { return (k.p || {}).familienstand === 'getrennt' ? 'Getrennt heißt: Mindestens einer von beiden will die Trennung auf Dauer.' : ''; },
      lies: function (k) { return k.p.getrenntSeit; }, setz: function (k, v) { k.p.getrenntSeit = v; } }
  };
  function bekannt(k) { return /^(angaben|verstorben)$/.test(k.eintrag.lage); }

  // Feldschlüssel → Bezeichnung für „zu lang“ und „kein Feld“
  var FELD = { nach: 'Nachname', vor: 'Vorname', gebort: 'Geburtsort', anschrift: 'Anschrift', staat: 'Staatsangehörigkeit', tel: 'Telefonnummer', kontoName: 'Name zum Konto', antragName: 'dein Name', p_nach: 'Nachname der Partnerin oder des Partners', p_vor: 'Vorname der Partnerin oder des Partners', p_staat: 'Staatsangehörigkeit der Partnerin oder des Partners', o_nach: 'Nachname des anderen Elternteils', o_vor: 'Vorname des anderen Elternteils', o_anschrift: 'Anschrift des anderen Elternteils', o_staat: 'Staatsangehörigkeit des anderen Elternteils' };
  function feld(rest) { return FELD[rest] || (/^[kz]\dvor$/.test(rest) ? 'Name eines weiteren Kindes' : 'eine Angabe'); }

  return {
    antrag: 'kindergeld', name: 'Kindergeld', kurz: 'Monatliches Geld für dein Kind, egal wie viel du verdienst.', modul: modul, laender: null,
    seiten: {
      haushalt: { titel: 'Deine Kinder', hilfe: '' }, person: { titel: 'Angaben zur Person', hilfe: '' }, familie: { titel: 'Familienstand', hilfe: '' },
      kgKinder: { titel: 'Zu diesem Kind', hilfe: '' }, kgFragen: { titel: 'Arbeit und Geld der Eltern', hilfe: 'Die Familienkasse fragt das bei jedem Kind.' }
    },
    fragen: fragen,
    hand: {
      titel: 'Akademischer Titel, zum Beispiel Dr. (nur wenn vorhanden)', kindergeldnummer: 'Deine Kindergeldnummer (nur wenn du schon eine hast)', unterschrift: 'Datum und Unterschrift', unterschriftPartner: 'Datum und Unterschrift der Partnerin oder des Partners',
      steuer: 'Steuer-Identifikationsnummer (11 Ziffern, steht zum Beispiel im Steuerbescheid)', geschlecht: 'Geschlecht', geburtsname: 'Geburtsname, wenn er anders ist als der Nachname', bank: 'Name der Bank', konto: 'IBAN des Kontos für das Kindergeld',
      bescheidAnAndere: 'Punkt 4: nur ausfüllen, wenn eine andere Person den Bescheid bekommen soll', ehepartner: 'Punkt 2: Angaben zu der Person, mit der du verheiratet oder verpartnert bist', familienstandSeit: 'Beim Familienstand das Datum bei „seit“',
      kindergeldnummerKinder: 'Kindergeldnummer bei den Kindern, für die du schon Kindergeld bekommst', werBezieht: 'Bei den Kindern, für die jemand anderes Kindergeld bekommt: Name der Person und ihre Kindergeldnummer', mehrKinder: 'Mehr als fünf Kinder in einer Liste: Schreibe sie auf ein Extrablatt',
      staatEuOderTitel: 'Bei Staatsangehörigkeit eines EU- oder EWR-Staates: „Anlage EU“ ausfüllen. Außerhalb von EU, EWR und Schweiz: Aufenthaltstitel als Kopie beilegen',
      antragVom: 'Oben auf der Anlage Kind: Datum des Antrags', ab18: 'Punkt 3: Angaben zu Schule, Ausbildung, Arbeit oder Behinderung für ein Kind ab 18 (oder bald 18). Lege Nachweise bei',
      ab25: 'Ab 25 gibt es Kindergeld nur, wenn eine Behinderung vor dem 25. Geburtstag da war und das Kind deshalb nicht für sich sorgen kann. Bitte bei der Familienkasse klären',
      'zu:anschriftKind': 'Anschrift des Kindes und der Grund, warum es nicht bei dir wohnt', 'zu:anderer': 'Fehlende Angaben zum anderen Elternteil', 'zu:vorher': 'Punkt 4: wer wann Kindergeld beantragt oder bekommen hat, Familienkasse und Kindergeldnummer',
      'zu:dienst': 'Punkt 5: Name und Geburtsdatum der Person im öffentlichen Dienst', 'zu:auslandGeld': 'Punkt 6: wer das Geld bekommen hat, Art, Höhe, Zeitraum und Stelle', 'zu:ausland': 'Punkt 7: wer gearbeitet hat, Zeitraum, Arbeitgeber mit Anschrift und Ort',
      anlageAusland: 'Zusätzlich die „Anlage Ausland“ der Familienkasse ausfüllen', weiterePerson: 'Es gibt noch einen weiteren Elternteil, die Zeile reicht nur für eine Person: Schreibe die Angaben auf ein Extrablatt', annahmebeschluss: 'Bei einem Adoptivkind: Beschluss des Familiengerichts über die Adoption beilegen',
      'zuLang:': function (rest) { return 'Zu lang für das Feld, bitte selbst eintragen: ' + feld(rest); }, 'feld:': function (rest) { return 'Bitte selbst eintragen: ' + feld(rest); }
    },
    gruende: { widerspruch: 'Bisher steht bei keinem Kind, dass du Kindergeld beantragen möchtest. Ohne Kind gibt es keinen Antrag.' },
    lauf: function () { }
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenKindergeld;
