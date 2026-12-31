// Fragen-Tabelle Kindergeld (Hauptantrag KG 1 und Anlage Kind). Rechenteil: src/kindergeld-antrag.js. Form: Kopf von test/fragen-lauf.js und Bauvorschrift 25.12.2026.
// Bedeutung der Fragen am 25.12.2026 mit dem Vordruck (Stand September 2025) und seinen Hinweisen verglichen. Ohne Bildschirm, ohne Speicher.
// Stammdaten, „seit“ beim Familienstand, Kinder anlegen und deren Seiten: src/fragen/gemeinsam.js.
// Zusätze zur Form: liste mit max 1 = ein zusammengehöriger Satz Angaben; Unterfrage frei: true = darf leer bleiben; gruende auch als function (k).
var FragenKindergeld = (function () {
  'use strict';
  /* global Akte, PersonenStand, KindergeldAntrag, KindergeldWeitereFragen */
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
    return { art: 'wahl', text: text, wahl: function (k) { return [['leiblich', 'Leibliches Kind'], ['adoptiv', 'Adoptivkind'], ['stief', 'Stiefkind', 'Kind aus einer anderen Beziehung'], ['pflege', 'Pflegekind'], ['enkel', 'Enkelkind']].concat(id === 'zuPartner' || (k.p.kg || {}).status === 'andere' ? [['keins', 'Nichts davon']] : []); },
      lies: function (k) { return (k.p.kg || {})[id]; }, setz: function (k, v) { kg(k)[id] = v; var o = k.p.kiz; if (o && o[id] && o[id] !== 'geschwister') o[id] = v; } }; // Geschwister im Kinderzuschlag bleiben Geschwister, auch als Pflegekind im Kindergeld
  }

  var SEIT = { verheiratet: ['Seit wann bist du verheiratet?', 'Seit wann ist {n} verheiratet?'], eingetragen: ['Seit wann lebst du in einer eingetragenen Lebenspartnerschaft?', 'Seit wann lebt {n} in einer eingetragenen Lebenspartnerschaft?'], verwitwet: ['Seit wann bist du verwitwet?', 'Seit wann ist {n} verwitwet?'],
    getrennt: ['Seit wann lebst du dauerhaft getrennt?', 'Seit wann lebt {n} dauerhaft getrennt?'], geschieden: ['Seit wann bist du geschieden?', 'Seit wann ist {n} geschieden?'], aufgehoben: ['Seit wann ist deine Lebenspartnerschaft aufgehoben?', 'Seit wann ist die Lebenspartnerschaft von {n} aufgehoben?'] };

  var PST = typeof PersonenStand !== 'undefined' ? PersonenStand : typeof require === 'function' ? require('../personen-stand.js') : null;
  var fragen = {
    personGewechselt: PST.frage(), // anderer Vorname auf derselben Karte: nie still löschen, fragen
    // Auch Kinder, die nicht im Haushalt leben (Punkt 5 und 6). Nur anfügen und berichtigen; entfernt wird auf der Haushaltsseite
    kind: { art: 'liste', nurNeu: true, neu: 'Weiteres Kind', max: 12, text: 'Für welche Kinder geht es?', hilfe: 'Trage alle eigenen Kinder ein, auch wenn du schon Kindergeld bekommst oder sie woanders leben.',
      felder: { vor: { art: 'text', text: 'Wie heißt das Kind mit Vornamen?' }, nach: { art: 'text', text: 'Wie heißt das Kind mit Nachnamen?' }, geb: { art: 'datum', text: 'Wann ist das Kind geboren?', zufall: function (k, z) { return '0' + z.zahl(1, 9) + '.0' + z.zahl(1, 9) + '.' + z.zahl(2008, 2025); } } },
      lies: function (k) { return kinder(k.a).map(function (x) { return { vor: x.p.vor, nach: x.p.nach, geb: x.p.geb }; }); },
      setz: function (k, l) { var da = kinder(k.a); l.forEach(function (e, i) { var p = da[i] ? da[i].p : { rolle: 'kind', jn: {} }; p.vor = e.vor; p.nach = e.nach; p.geb = e.geb; if (!da[i]) k.a.personen.push(p); }); A().kennungen(k.a); } },
    // Nur, wenn die Postleitzahl nicht 5 Ziffern hat (src/personen-stand.js, plzFehlt). Gleich in Kindergeld und Kinderzuschlag
    wohnland: { art: 'text', aendern: ['plz'], text: 'In welchem Land wohnst du?', hilfe: 'Eine deutsche Postleitzahl hat 5 Ziffern. Wohnst du in Deutschland, schreibe Deutschland und berichtige sie.', zufall: function (k, z) { return z.aus(['Österreich', 'Deutschland']); }, lies: function (k) { return k.a.personen[0].wohnland; }, setz: function (k, v) { k.a.personen[0].wohnland = v; } },
    // Der Vordruck verlangt „seit“ bei allem außer ledig. Gespeichert mit dem Stand, zu dem es gehört; getrenntSeit (andere Anträge) kennt ihn nicht, bekommt das Datum aber mit. Gleich in Kindergeld und Kinderzuschlag
    familienstandSeit: { art: 'datum', weiss: true, aendern: ['familienstand'], wenn: function (k) { return !!SEIT[(k.p || {}).familienstand]; }, text: function (k) { var t = SEIT[(k.p || {}).familienstand]; return t ? t[k.i ? 1 : 0].replace('{n}', txt(k.p.vor) || 'diese Person') : 'Seit wann gilt dieser Familienstand?'; }, hilfe: '',
      lies: function (k) { var s = k.p.familienstandSeit || {}; return s.stand !== k.p.familienstand ? undefined : s.weiss ? 'weiss' : s.am; }, setz: function (k, v) { if (v !== 'weiss') { k.p.familienstandSeit = { stand: k.p.familienstand, am: v }; if (v && /^(getrennt|geschieden|aufgehoben)$/.test(k.p.familienstand)) k.p.getrenntSeit = v; } else k.p.familienstandSeit = { stand: k.p.familienstand, weiss: true }; } },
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
        // Ein Name genügt (src/kindergeld-antrag.js): „(freiwillig)“ steht erst am zweiten, wenn der andere da ist; bei „verstorben“ sind beide freiwillig
        vor: { art: 'text', text: 'Wie heißt die Person mit Vornamen?', wenn: bekannt, frei: function (k) { return einNameDa(k, 'nach'); } }, nach: { art: 'text', text: 'Wie heißt die Person mit Nachnamen?', wenn: bekannt, frei: function (k) { return einNameDa(k, 'vor'); } },
        zu: { art: 'wahl', text: function (k) { return 'Was ist ' + kind(k) + ' für diese Person?'; }, wenn: bekannt, wahl: [['leiblich', 'Leibliches Kind'], ['adoptiv', 'Adoptivkind'], ['stief', 'Stiefkind'], ['pflege', 'Pflegekind'], ['enkel', 'Enkelkind']] },
        geb: { art: 'datum', text: 'Wann ist die Person geboren?', wenn: bekannt, frei: true }, staat: { art: 'text', text: 'Welche Staatsangehörigkeit hat oder hatte die Person?', wenn: bekannt, frei: true },
        anschrift: { art: 'text', text: 'Was ist die letzte Anschrift, die du kennst?', hilfe: 'Straße, Hausnummer, Postleitzahl und Ort. Im Ausland auch das Land.', wenn: bekannt, frei: true }
      },
      lies: function (k) { var o = (k.p.kg || {}).anderer; return o ? [o] : undefined; }, setz: function (k, l) {
        var alt = kg(k).anderer, neu = l[0], ohne = /^(unbekannt|keine)$/;
        // Jetzt ist eine andere Person gemeint als bei den Fragen zu Arbeit und Ausland → diese neu fragen
        if (alt && neu && neu.lage && ((ohne.test(alt.lage) && !ohne.test(neu.lage)) || (txt(alt.vor) && txt(alt.nach) && txt(neu.vor) && txt(neu.nach) && txt(neu.vor) !== txt(alt.vor) && txt(neu.nach) !== txt(alt.nach)))) modul().FRAGEN.forEach(function (q) { delete kg(k)[q[0]]; });
        if (neu) kg(k).anderer = neu; else delete kg(k).anderer; } },
    vorher: jaNein('vorher', 'Hast du für {n} schon einmal Kindergeld beantragt oder bekommen?', 'Hat jemand von euch für {n} schon einmal Kindergeld beantragt oder bekommen?'),
    oeffentlich: jaNein('oeffentlich', 'Arbeitest du im öffentlichen Dienst, zum Beispiel bei Stadt, Land, Bund oder Bundeswehr?', 'Arbeitet jemand von euch im öffentlichen Dienst, zum Beispiel bei Stadt, Land, Bund oder Bundeswehr?', 'Eine Beamtenpension zählt auch. Kirche, Caritas und Diakonie nicht.'),
    bund: jaNein('bund', 'Ist deine Arbeitsstelle eine Einrichtung des Bundes?', 'Ist die Arbeitsstelle im öffentlichen Dienst eine Einrichtung des Bundes?', 'Zum Beispiel Bundeswehr, Zoll oder ein Bundesamt.'),
    ba: jaNein('ba', 'Ist deine Arbeitsstelle die Bundesagentur für Arbeit oder ein Jobcenter?', 'Ist die Arbeitsstelle im öffentlichen Dienst die Bundesagentur für Arbeit oder ein Jobcenter?', 'Auch Familienkasse. Nicht: Jobcenter, das nur Stadt oder Landkreis führt.'),
    auslandGeld: jaNein('auslandGeld', 'Hast oder hattest du in den letzten 5 Jahren Anspruch auf Geld für {n} von einer Behörde im Ausland oder von der EU?', 'Hat oder hatte jemand von euch in den letzten 5 Jahren Anspruch auf Geld für {n} von einer Behörde im Ausland oder von der EU?', 'Unterhalt vom anderen Elternteil zählt nicht.'),
    arbeitAusland: jaNein('arbeitAusland', 'Hast du in den letzten 5 Jahren außerhalb von Deutschland gearbeitet?', 'Hat jemand von euch in den letzten 5 Jahren außerhalb von Deutschland gearbeitet?', 'Auch selbständig, als Entwicklungshelfer oder in einer Botschaft.'),
    stelleAusland: jaNein('stelleAusland', 'Hast du in den letzten 5 Jahren in Deutschland für einen anderen Staat gearbeitet oder zu den NATO-Streitkräften gehört?', 'Hat jemand von euch in den letzten 5 Jahren in Deutschland für einen anderen Staat gearbeitet oder zu den NATO-Streitkräften gehört?', 'Zum Beispiel in einer Botschaft oder einem Konsulat.'),
    entsandt: jaNein('entsandt', 'Hast du in den letzten 5 Jahren in Deutschland im Auftrag eines Arbeitgebers mit Sitz im Ausland gearbeitet?', 'Hat jemand von euch in den letzten 5 Jahren in Deutschland im Auftrag eines Arbeitgebers mit Sitz im Ausland gearbeitet?', 'Zum Beispiel von der Firma hierher geschickt.')
  };
  // Pflegekind (KG 12a) und Anlage EU: src/kindergeld-weitere-fragen.js
  var WF = (typeof KindergeldWeitereFragen !== 'undefined' ? KindergeldWeitereFragen : node ? require('../kindergeld-weitere-fragen.js') : null).teil({ kind: kind, txt: txt }); Object.assign(fragen, WF.fragen);
  function einNameDa(k, f) { return k.eintrag.lage !== 'angaben' || !!txt(k.eintrag[f]); }
  function bekannt(k) { return /^(angaben|verstorben)$/.test(k.eintrag.lage); }

  // Feldschlüssel → Bezeichnung für „zu lang“ und „kein Feld“
  var FELD = { nach: 'Nachname', vor: 'Vorname', gebort: 'Geburtsort', anschrift: 'Anschrift', staat: 'Staatsangehörigkeit', tel: 'Telefonnummer', kontoName: 'Name zum Konto', antragName: 'dein Name', p_nach: 'Nachname der Partnerin oder des Partners', p_vor: 'Vorname der Partnerin oder des Partners', p_staat: 'Staatsangehörigkeit der Partnerin oder des Partners', o_nach: 'Nachname des anderen Elternteils', o_vor: 'Vorname des anderen Elternteils', o_anschrift: 'Anschrift des anderen Elternteils', o_staat: 'Staatsangehörigkeit des anderen Elternteils' }; Object.assign(FELD, WF.feld);
  function feld(rest) { return FELD[rest] || (/^[kz]\dvor$/.test(rest) ? 'Name eines weiteren Kindes' : 'eine Angabe'); }

  function wert(k) { return txt((k || {}).wert) ? ' (' + txt(k.wert) + ')' : ''; } // k.wert setzt der Bildschirm ein, wenn er ihn kennt

  return {
    antrag: 'kindergeld', name: 'Kindergeld', kurz: 'Monatliches Geld für dein Kind, egal wie viel du verdienst.', modul: modul, laender: null,
    seiten: {
      haushalt: { titel: 'Kinder', hilfe: '' },
      kgKinder: { titel: 'Zu diesem Kind', hilfe: '' }, kgFragen: { titel: 'Arbeit und Geld der Eltern', hilfe: 'Die Familienkasse fragt das bei jedem Kind.' }, kgPflege: WF.seiten.kgPflege, kgEu: WF.seiten.kgEu
    },
    fragen: fragen,
    hand: Object.assign({}, WF.hand, { keinWohnsitz: 'Du hast zurzeit keine feste Wohnung. Kläre mit der Stelle, wie sie dich erreicht.',
      titel: 'Akademischer Titel, zum Beispiel Dr. (nur wenn vorhanden)', kindergeldnummer: 'Deine Kindergeldnummer (nur wenn du schon eine hast)', unterschrift: 'Datum und Unterschrift', unterschriftPartner: 'Datum und Unterschrift der Partnerin oder des Partners', anschriftPartner: 'Punkt 2: Anschrift der Partnerin oder des Partners, nur wenn sie anders ist als deine',
      steuer: 'Steuer-Identifikationsnummer (11 Ziffern, steht zum Beispiel im Steuerbescheid)', geschlecht: 'Geschlecht', geburtsname: 'Geburtsname, wenn er anders ist als der Nachname', fruehereEhe: 'Familienname aus einer früheren Ehe, wenn es einen gibt', bank: 'Name der Bank', konto: 'IBAN des Kontos für das Kindergeld',
      bescheidAnAndere: 'Punkt 4: nur ausfüllen, wenn eine andere Person den Bescheid bekommen soll', ehepartner: 'Punkt 2: Angaben zu der Person, mit der du verheiratet oder verpartnert bist', familienstandSeit: 'Beim Familienstand das Datum bei „seit“',
      kindergeldnummerKinder: 'Kindergeldnummer bei den Kindern, für die du schon Kindergeld bekommst', kinderAusserhalb: 'Punkt 6: Hast du weitere eigene Kinder, die nicht bei dir leben und für die jemand anderes Kindergeld bekommt? Trage sie dort ein', pflegekindPruefen: 'Punkt 6: Für ein Pflegekind bekommt jemand anderes Kindergeld. Frage bei der Familienkasse, ob du es dort eintragen sollst', werBezieht: 'Bei den Kindern, für die jemand anderes Kindergeld bekommt: Name der Person und ihre Kindergeldnummer', mehrKinder: 'Mehr als fünf Kinder in einer Liste: Schreibe sie auf ein Extrablatt',
      staatEuOderTitel: 'Bei Staatsangehörigkeit eines EU- oder EWR-Staates: „Anlage EU“ ausfüllen. Außerhalb von EU, EWR und Schweiz: Aufenthaltstitel als Kopie beilegen',
      antragVom: 'Oben auf der Anlage Kind: Datum des Antrags', ab18: 'Punkt 3: Angaben zu Schule, Ausbildung, Arbeit oder Behinderung für ein Kind ab 18 (oder bald 18). Lege Nachweise bei',
      ab25: 'Ab 25 gibt es Kindergeld nur, wenn eine Behinderung vor dem 25. Geburtstag da war und das Kind deshalb nicht für sich sorgen kann. Bitte bei der Familienkasse klären',
      'zu:anschriftKind': 'Anschrift des Kindes und der Grund, warum es nicht bei dir wohnt', 'zu:anderer': 'Fehlende Angaben zum anderen Elternteil', 'zu:vorher': 'Punkt 4: wer wann Kindergeld beantragt oder bekommen hat, Familienkasse und Kindergeldnummer',
      'zu:dienst': 'Punkt 5: Name und Geburtsdatum der Person im öffentlichen Dienst', 'zu:auslandGeld': 'Punkt 6: wer das Geld bekommen hat, Art, Höhe, Zeitraum und Stelle', 'zu:ausland': 'Punkt 7: wer gearbeitet hat, Zeitraum, Arbeitgeber mit Anschrift und Ort',
      anlageAusland: 'Zusätzlich die „Anlage Ausland“ der Familienkasse ausfüllen', weiterePerson: 'Es gibt noch einen weiteren Elternteil, die Zeile reicht nur für eine Person: Schreibe die Angaben auf ein Extrablatt', annahmebeschluss: 'Bei einem Adoptivkind: Beschluss des Familiengerichts über die Adoption beilegen',
      'zuLang:': function (rest, k) { return 'Zu lang für das Feld, bitte klein von Hand eintragen: ' + feld(rest) + wert(k); }, 'feld:': function (rest, k) { return 'Bitte selbst eintragen: ' + feld(rest) + wert(k); }
    }),
    gruende: { veraltet: 'Diese Angaben sind aus einem früheren Monat.', widerspruch: function (k) { return WF.gruende[(k.x || {}).id] ? WF.gruende[k.x.id] : (k.x || {}).id === 'personGewechselt' ? 'Auf dieser Karte steht jetzt ein anderer Vorname. Sag uns kurz, was stimmt. Bis dahin füllen wir nichts aus.' : 'Bisher steht bei keinem Kind, dass du Kindergeld beantragen möchtest. Ohne Kind gibt es keinen Antrag.'; } },
    lauf: function (a) { A().kennungen(a); modul().aufraeumen(a); } // neue Partnerin, neuer Partner, anderes Kind auf derselben Karte: alte Antworten weg
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenKindergeld;
