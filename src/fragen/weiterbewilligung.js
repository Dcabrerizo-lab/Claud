// Fragen-Tabelle „Weiterbewilligung“ (Grundsicherungsgeld, Vordruck WBA mit Anlage VM): Texte und Speicherorte zu AkteAnlagen.fehlende(a, 'WBA'). Test: test/test-fragen-jobcenter.js
// Grundsatz des Rechenteils: Jeder Abschnitt wird erst nach „Stimmt das noch?“ eingetragen. Hier drei Seiten statt fünf Fragen (Zuhause, Geld und Arbeit, Besitz), jede zeigt die gespeicherten Angaben.
var FragenWeiterbewilligung = (function () {
  'use strict';
  /* global FragenJobcenter */
  var J = typeof FragenJobcenter !== 'undefined' ? FragenJobcenter : require('./jobcenter.js'), A = J.A, M = J.M, txt = J.txt, personen = J.personen;
  var W = function (k) { return k.a.wba || {}; }, setzW = function (id) { return function (k, v) { M().ablageWba(k.a, k.tag)[id] = v; }; }, liesW = function (id) { return function (k) { return W(k)[id]; }; };
  function einfach(id, q) { q.lies = liesW(id); q.setz = setzW(id); return q; }
  function jePerson(id, q) { q.lies = function (k) { return (W(k)[id] || {})[k.p.id]; }; q.setz = function (k, v) { var w = M().ablageWba(k.a, k.tag); (w[id] = w[id] || {})[k.p.id] = v; }; return q; }
  function arbeitet(k, i) { return J.gross(k, i) && personen(k.a)[i].arbeit === 'ja'; }
  var kind = function (k, i) { return J.blatt(k, i) === 'KI'; };
  var STELLE = { Kindergeld: 'Familienkasse', Kinderzuschlag: 'Familienkasse', Arbeitslosengeld: 'Arbeitsagentur', Unterhaltsvorschuss: 'Jugendamt' }; // Vorschlag, sichtbar und änderbar
  var geld = function (art) { return M().LEISTUNG[art] || art; };
  var gestern = function (k, z) { return '0' + z.zahl(1, 9) + '.0' + z.zahl(1, 9) + '.' + (+String(k.tag).slice(0, 4) - 1); };
  var WEM = { art: 'wahl', text: 'Um wen geht es?', wahl: function (k) { return J.wahlPersonen(k, function (i) { return J.bg(k, i) && !!txt(personen(k.a)[i].vor) && !!txt(personen(k.a)[i].nach); }); } };
  // Zeilen mit Person: nur Personen aus der Bedarfsgemeinschaft
  function zeilenFrage(id, o) { return einfach(id, { art: 'liste', kurz: o.kurz, text: o.text, hilfe: o.hilfe || '', neu: o.neu, max: o.max, felder: Object.assign({ wem: o.wer ? Object.assign({}, WEM, { wahl: function (k) { var l = WEM.wahl(k), n = J.wahlPersonen(k, function (i) { return o.wer(k, i); }).map(function (x) { return x[0]; }), m = l.filter(function (x) { return n.indexOf(x[0]) >= 0; }); return m.length ? m : l; } }) : WEM }, o.felder) }); }
  var FIX = [['zinsen', 'Zinsen für den Kredit', 'Ohne die Rückzahlung (Tilgung)'], ['nebenkostenEigentum', 'Nebenkosten', 'Zum Beispiel Grundsteuer oder Wasser'], ['heizkostenEigentum', 'Heizkosten']];
  // Leistungen der Kinder unter 15: eine Liste für alle Kinder
  function kinderZeilen(k) { var l = W(k).leistungen || {}, aus = []; personen(k.a).forEach(function (p, i) { if (kind(k, i)) Object.keys(l[p.id] || {}).forEach(function (art) { aus.push(Object.assign({ wem: p.id, art: art }, l[p.id][art])); }); }); return aus; }

  var fragen = Object.assign(J.grund(), {
    bgNr: { art: 'text', kurz: 'Nummer der Bedarfsgemeinschaft', weiss: true, text: 'Welche Nummer hat deine Bedarfsgemeinschaft?', hilfe: 'Sie steht oben auf jedem Bescheid vom Jobcenter („BG-Nummer“).', lies: function (k) { return txt(k.a.bgNr) || (k.a.bgNrOffen ? 'weiss' : k.a.bgNr); }, setz: function (k, v) { if (v === 'weiss') { k.a.bgNrOffen = true; k.a.bgNr = ''; } else { delete k.a.bgNrOffen; k.a.bgNr = v; } } },
    ende: einfach('ende', { art: 'monat', kurz: 'Bescheid gilt bis', text: 'Bis zu welchem Monat gilt dein jetziger Bescheid?', hilfe: 'Der „Bewilligungszeitraum“ steht auf der ersten Seite des Bescheids. Zum Beispiel 03.2027.' }),
    // ---------- Zuhause ----------
    verhaeltnis: jePerson('verhaeltnis', { art: 'text', kurz: function (k) { return 'Verhältnis zu ' + k.name; }, text: function (k) { return J.mitName('Wie ist {n} mit dir verwandt oder verbunden?', k.name); }, hilfe: 'Zum Beispiel Mutter, Bruder oder Mitbewohnerin.' }),
    // ---------- Arbeit und Geld ----------
    arbeit: J.wer({ kurz: 'Arbeit', ich: 'Arbeitest du zurzeit angestellt?', text: 'Wer von euch arbeitet zurzeit angestellt?', hilfe: 'Auch Minijob, Ferienjob und Ausbildung mit Vergütung.', gilt: J.gross, lies: function (p) { return p.arbeit; }, setz: function (p, v) { p.arbeit = v; } }),
    ag: { art: 'text', kurz: function (k) { return 'Arbeitgeber von ' + k.name; }, text: J.du('Wie heißt dein Arbeitgeber?', 'Wie heißt der Arbeitgeber von {n}?'), hilfe: 'Der Name steht auf der Lohnabrechnung.', lies: function (k) { return k.p.ag; }, setz: function (k, v) { k.p.ag = v; } },
    lohn: jePerson('lohn', { art: 'betrag', kurz: function (k) { return 'Lohn von ' + k.name; }, text: J.du('Wie viel Lohn bekommst du im Monat?', 'Wie viel Lohn bekommt {n} im Monat?'), hilfe: 'Der Betrag steht auf der letzten Lohnabrechnung. Leg sie dem Antrag bei.' }),
    zweiteStelle: J.jnWer('zweiteStelle', 'Hast du noch eine zweite Arbeitsstelle?', 'Wer von euch hat noch eine zweite Arbeitsstelle?', '', arbeitet, 'Zweite Stelle'),
    selbstJetzt: J.jnWer('selbstJetzt', 'Bist du selbständig?', 'Wer von euch ist selbständig?', 'Auch nebenbei, zum Beispiel mit einem Gewerbe.', J.gross, 'Selbständig'),
    ehrenamt: J.jnWer('ehrenamt', 'Bekommst du Geld für ein Ehrenamt?', 'Wer von euch bekommt Geld für ein Ehrenamt?', 'Zum Beispiel als Übungsleiterin im Sportverein.', J.gross, 'Geld für ein Ehrenamt'),
    ehrenaemter: zeilenFrage('ehrenaemter', { kurz: 'Ehrenamt', text: 'Für welches Ehrenamt gab es Geld?', neu: 'Weiteres Ehrenamt', wer: function (k, i) { return (personen(k.a)[i].jn || {}).ehrenamt === 'ja'; }, felder: { art: { art: 'text', text: 'Welches Ehrenamt?' }, tag: { art: 'datum', text: 'An welchem Tag kam das Geld?', zufall: gestern } } }),
    einnahmen: { art: 'mehr', allein: ['Keine'], kurz: function (k) { return k.i ? 'Geld von ' + k.name : 'Dein Geld'; }, text: J.du('Welches Geld bekommst du außer Lohn?', 'Welches Geld bekommt {n} außer Lohn?'), hilfe: '', wahl: J.EIN.concat([['Keine', 'Nichts davon']]), oft: ['Kindergeld', 'Unterhalt', 'Unterhaltsvorschuss', 'Renten', 'Elterngeld'], lies: function (k) { return k.p.einnahmen; }, setz: function (k, v) { k.p.einnahmen = v; } },
    leistungen: { art: 'liste', max: 1, kurz: function (k) { return geld(k.x.art) + (k.i ? ' von ' + k.name : ''); }, text: function (k) { return geld(k.x.art) + (k.i ? J.mitName(' für {n}', k.name) : '') + ': Wer zahlt das Geld, und wie viel im Monat?'; }, felder: { stelle: { art: 'text', text: 'Wer zahlt?' }, betrag: { art: 'betrag', text: 'Betrag im Monat' } },
      lies: function (k) { var o = ((W(k).leistungen || {})[k.p.id] || {})[k.x.art]; return [o || (STELLE[k.x.art] ? { stelle: STELLE[k.x.art] } : {})]; }, setz: function (k, v) { var w = M().ablageWba(k.a, k.tag), l = w.leistungen = w.leistungen || {}; (l[k.p.id] = l[k.p.id] || {})[k.x.art] = Object.assign({}, (v || [])[0]); } },
    kinderEinkommen: einfach('kinderEinkommen', { art: 'jn', kurz: 'Eigenes Geld eines Kindes unter 15', text: 'Hat ein Kind unter 15 eigenes Geld?', hilfe: 'Zum Beispiel aus Arbeit, Ehrenamt, Vermietung oder Online-Plattformen.' }),
    kinderSozial: einfach('kinderSozial', { art: 'jn', kurz: 'Leistungen für ein Kind unter 15', text: 'Bekommt ein Kind unter 15 Leistungen, die noch bei keinem von euch stehen?', hilfe: 'Zum Beispiel Unterhalt, Unterhaltsvorschuss, Kindergeld oder Rente. Was schon bei einem Elternteil steht, nicht noch einmal.' }),
    kinderLeistungen: { art: 'liste', kurz: 'Leistungen der Kinder', text: 'Welche Leistungen bekommen die Kinder unter 15?', hilfe: '', neu: 'Weitere Leistung',
      felder: { wem: { art: 'wahl', text: 'Welches Kind?', wahl: function (k) { return J.wahlPersonen(k, function (i) { return kind(k, i); }); } }, art: { art: 'wahl', text: 'Welche Leistung?', oft: ['Unterhalt', 'Unterhaltsvorschuss', 'Kindergeld', 'Renten', 'Wohngeld'], wahl: function () { return Object.keys(M().LEISTUNG).map(function (x) { return [x, geld(x)]; }); } }, stelle: { art: 'text', text: 'Wer zahlt?' }, betrag: { art: 'betrag', text: 'Betrag im Monat' } },
      lies: kinderZeilen, zurueckAnders: true, setz: function (k, v) { var w = M().ablageWba(k.a, k.tag), l = w.leistungen = w.leistungen || {}; personen(k.a).forEach(function (p, i) { if (kind(k, i)) delete l[p.id]; }); (v || []).forEach(function (z) { if (z.wem && z.art) (l[z.wem] = l[z.wem] || {})[z.art] = { stelle: z.stelle, betrag: z.betrag }; }); } },
    // Dieselbe Leistung bei einem Elternteil und bei einem Kind: zwei Zahlungen oder doppelt eingetragen?
    verschieden: { art: 'wahl', text: function (k) { return geld(k.x.art) + ' steht bei einem Elternteil und bei einem Kind. Sind das zwei verschiedene Zahlungen?'; }, hilfe: 'Wählst du „Nein“, zählt nur das Geld beim Elternteil.', wahl: [['ja', 'Ja, zwei Zahlungen'], ['nein', 'Nein, dasselbe Geld']], zurueckAnders: true, lies: function (k) { return (W(k).verschieden || {})[k.x.art]; },
      setz: function (k, v) { var w = M().ablageWba(k.a, k.tag), art = k.x.art; (w.verschieden = w.verschieden || {})[art] = v; if (v !== 'nein') return; delete w.verschieden[art]; personen(k.a).forEach(function (p, i) { if (p.rolle !== 'kind') return; if (kind(k, i)) { if ((w.leistungen || {})[p.id]) { delete w.leistungen[p.id][art]; if (!kinderZeilen(k).length) w.kinderSozial = 'nein'; } } else if (Array.isArray(p.einnahmen)) { p.einnahmen = p.einnahmen.filter(function (x) { return x !== art; }); if (!p.einnahmen.length) p.einnahmen = ['Keine']; } }); } },
    andereArt: einfach('andereArt', { art: 'text', kurz: 'Anderes Geld', text: 'Welches andere Geld bekommt ihr?', hilfe: 'Zum Beispiel Trinkgeld, Pflegegeld oder Zinsen.' }),
    absetzung: einfach('absetzung', { art: 'jn', kurz: 'Kosten für die Arbeit geändert', text: 'Haben sich eure Ausgaben für Arbeit oder Versicherungen geändert?', hilfe: 'Zum Beispiel der Weg zur Arbeit.' }),
    absetzungen: zeilenFrage('absetzungen', { kurz: 'Geänderte Ausgaben', text: 'Welche Ausgaben haben sich geändert?', neu: 'Weitere Ausgabe', wer: J.gross, felder: { art: { art: 'text', text: 'Welche Ausgabe? Zum Beispiel Monatskarte' }, betrag: { art: 'betrag', text: 'Betrag im Monat' }, tag: { art: 'datum', text: 'Seit wann?', zufall: gestern } } }),
    anspruchDritte: J.jnWer('anspruchDritte', 'Hast du Ansprüche gegen andere?', 'Wer von euch hat Ansprüche gegen andere?', 'Zum Beispiel Schadensersatz oder ein Erbe.', J.bg, 'Ansprüche gegen andere'),
    unfall: J.jnWer('unfall', 'Wurdest du schon einmal durch andere verletzt?', 'Wer von euch wurde schon einmal durch andere verletzt?', 'Zum Beispiel bei einem Unfall im Verkehr, bei der Arbeit oder beim Sport, durch eine falsche Behandlung oder einen Angriff.', J.bg, 'Durch andere verletzt'),
    // ---------- Was sich ändert ----------
    absehbar: einfach('absehbar', { art: 'mehr', allein: ['Keine'], kurz: 'Ändert sich bald', text: 'Ändert sich bei euch bald etwas?', hilfe: '', wahl: function () { return Object.keys(M().ABSEHBAR).map(function (x) { return [x, M().ABSEHBAR[x]]; }).concat([['Keine', 'Nein, nichts']]); } }),
    absehbarText: einfach('absehbarText', { art: 'text', kurz: 'Andere Änderung', text: 'Welche andere Änderung steht an?', hilfe: 'Zum Beispiel „Beginn einer Ausbildung“.' }),
    vergangen: einfach('vergangen', { art: 'jn', kurz: 'Schon Geändertes', text: 'Gab es Änderungen, die das Jobcenter noch nicht weiß?', hilfe: 'Seit dem letzten Antrag. Zum Beispiel neues Konto, Schwangerschaft, Heirat, Todesfall oder Schwerbehinderung.' }),
    aenderungen: zeilenFrage('aenderungen', { kurz: 'Änderungen', text: 'Welche Änderungen gab es?', neu: 'Weitere Änderung', felder: { art: { art: 'text', text: 'Welche Änderung?' }, tag: { art: 'datum', text: 'An welchem Tag?', zufall: gestern } } }),
    // ---------- Besitz ----------
    autos: { art: 'liste', kurz: 'Fahrzeuge', text: 'Welche Fahrzeuge habt ihr?', hilfe: 'Den Wert findest du mit einem kostenlosen Rechner im Internet.', neu: 'Weiteres Fahrzeug', max: 6, felder: { wem: { art: 'text', text: 'Wem gehört das Fahrzeug?' }, modell: { art: 'text', text: 'Marke und Modell' }, wert: { art: 'betrag', text: 'Wert des Fahrzeugs' } }, lies: function (k) { return k.a.autos || []; }, setz: function (k, v) { k.a.autos = v || []; } },
    bgUnklar: { text: function (k) { return k.i ? J.mitName('Frag das Jobcenter, ob {n} zu deiner Bedarfsgemeinschaft gehört.', k.name) : 'Frag das Jobcenter, wer zu deiner Bedarfsgemeinschaft gehört.'; }, hilfe: 'Bedarfsgemeinschaft heißt: alle, für die das Jobcenter zusammen rechnet. Solange das offen ist, lässt SoLo die Fragen zum Geld aller Personen im Formular leer.' }
  });
  // Drei Kosten im eigenen Haus auf einmal
  fragen.eigentum = { art: 'mehr', zurueckAnders: true, allein: ['Keine'], kurz: 'Kosten im eigenen Haus', text: 'Welche Kosten habt ihr für das Haus oder die Wohnung?', hilfe: '', wahl: FIX.concat([['Keine', 'Nichts davon']]), lies: function (k) { var w = W(k), l = FIX.map(function (x) { return w[x[0]]; }); return l.some(function (v) { return v !== 'ja' && v !== 'nein'; }) ? [] : l.indexOf('ja') < 0 ? ['Keine'] : FIX.filter(function (x) { return w[x[0]] === 'ja'; }).map(function (x) { return x[0]; }); },
    setz: function (k, v) { var w = M().ablageWba(k.a, k.tag); v = v || []; FIX.forEach(function (x) { w[x[0]] = !v.length ? '' : v.indexOf(x[0]) >= 0 ? 'ja' : 'nein'; }); } };
  var besitz = { art: 'mehr', buendel: 'haushalt', zurueckAnders: true, allein: ['Keine'], kurz: 'Euer Besitz', text: function (k) { return personen(k.a).length > 1 ? 'Was davon habt ihr zusammen?' : 'Was davon hast du?'; }, hilfe: 'Alle zählen mit, für die das Jobcenter zusammen rechnet. Es zählt auch, was wenig wert ist.', aendern: function (k) { return (k.x || {}).id === 'eigenheim' ? [{ id: 'wohnen', seite: 'wohnen' }] : []; }, oft: ['konto', 'bargeld', 'sparen', 'auto', 'altersvorsorge', 'versicherung'], wahl: J.BESITZ.concat([['Keine', 'Nichts davon']]),
    lies: function (k) { var v = k.a.vermoegen || {}; return J.BESITZ.some(function (x) { return v[x[0]] !== 'ja' && v[x[0]] !== 'nein'; }) ? [] : J.BESITZ.every(function (x) { return v[x[0]] === 'nein'; }) ? ['Keine'] : J.BESITZ.filter(function (x) { return v[x[0]] === 'ja'; }).map(function (x) { return x[0]; }); },
    setz: function (k, l) { var v = k.a.vermoegen = k.a.vermoegen || {}; l = l || []; J.BESITZ.forEach(function (x) { v[x[0]] = !l.length ? '' : l.indexOf(x[0]) >= 0 ? 'ja' : 'nein'; }); } };
  J.BESITZ.forEach(function (x) { fragen[x[0]] = besitz; });

  // ---------- „Stimmt das noch?“ ----------
  var alle = function (k, gilt, x) { return personen(k.a).map(function (p, i) { return i; }).filter(function (i) { return gilt(k, i); }).map(function (i) { return Object.assign({ person: i }, x); }); };
  function haus(k) { return [{ id: 'anschrift', seite: 'person', person: 0 }].concat(alle(k, function (y, i) { return i > 0; }, { id: 'verhaeltnis', seite: 'WBA' }), J.wohnX(k), k.a.wohnen === 'eigentum' ? [{ id: 'eigentum', seite: 'WBA' }] : []); }
  function geldX(k) {
    var l = [{ id: 'arbeit', seite: 'arbeit', person: 0 }], w = W(k), kinder = personen(k.a).some(function (p, i) { return kind(k, i); });
    alle(k, arbeitet, {}).forEach(function (x) { l.push({ id: 'ag', seite: 'arbeit', person: x.person }, { id: 'lohn', seite: 'WBA', person: x.person }); }); if (personen(k.a).some(function (p, i) { return arbeitet(k, i); })) l.push({ id: 'zweiteStelle', seite: 'arbeit', person: 0 });
    l.push({ id: 'selbstJetzt', seite: 'arbeit', person: 0 }, { id: 'ehrenamt', seite: 'arbeit', person: 0 }); alle(k, J.gross, { id: 'einnahmen', seite: 'einnahmen' }).forEach(function (x) { l.push(x); (personen(k.a)[x.person].einnahmen || []).forEach(function (art) { if (M().LEISTUNG[art]) l.push({ id: 'leistungen', seite: 'WBA', person: x.person, art: art, wen: art }); }); });
    if (kinder) { l.push({ id: 'kinderEinkommen', seite: 'WBA' }, { id: 'kinderSozial', seite: 'WBA' }); if (w.kinderSozial === 'ja') l.push({ id: 'kinderLeistungen', seite: 'WBA' }); } return l.concat([{ id: 'anspruchDritte', seite: 'frueher', person: 0 }, { id: 'unfall', seite: 'gesundheit', person: 0 }]);
  }
  function besitzX() { return [{ id: 'konto', seite: 'vermoegen' }, { id: 'autos', seite: 'vermoegen' }]; }
  function stimmt(ids, text, hilfe, x) {
    return { art: 'stand', text: text, hilfe: hilfe, aendern: function (k) { return x(k).filter(function (y) { return !!J.zeile(fragen, k, y) || y.id === 'anschrift'; }); }, zeigt: function (k) { return zeigt(k, x(k)); }, lies: function (k) { var w = W(k); return ids.every(function (y) { return w[y] === 'ja'; }); }, setz: function (k) { var w = M().ablageWba(k.a, k.tag); ids.forEach(function (y) { w[y] = 'ja'; }); } };
  }
  function zeigt(k, l) {
    var aus = J.zeilen(fragen, k, l); if (l.some(function (x) { return x.id === 'anschrift'; })) { aus = aus.filter(function (z) { return z[2].id !== 'anschrift'; }); aus.unshift(['Anschrift', A().wohnortText(A().wohnort(k.a)), l[0]]); if (personen(k.a).length > 1) aus.unshift(['Im Haushalt', personen(k.a).map(function (p, i) { return i ? k.namen(i) : 'du'; }).join(', ')]); }
    return aus;
  }
  fragen.haus = stimmt(['haushaltStimmt', 'wohnungStimmt'], 'Stimmen diese Angaben zu eurem Zuhause noch?', 'Zum Haushalt gehören auch Kinder, die nur zeitweise hier wohnen.', haus);
  fragen.geld = stimmt(['geldStimmt', 'anspruchStimmt'], 'Stimmen diese Angaben zu Arbeit und Geld noch?', 'Bitte genau lesen: So steht es dann im Antrag.', geldX);
  fragen.besitz = stimmt(['vermoegenStimmt'], 'Stimmen diese Angaben zu eurem Besitz noch?', '', besitzX);
  function einzeln(k) { var w = W(k); return [{ id: 'ende', seite: 'WBA' }, { id: 'absetzung', seite: 'WBA' }].concat(w.absetzung === 'ja' ? [{ id: 'absetzungen', seite: 'WBA' }] : [], personen(k.a).some(function (p) { return (p.jn || {}).ehrenamt === 'ja'; }) ? [{ id: 'ehrenaemter', seite: 'WBA' }] : [], [{ id: 'andereArt', seite: 'WBA' }, { id: 'absehbar', seite: 'WBA' }], (w.absehbar || []).indexOf('Sonstiges') >= 0 ? [{ id: 'absehbarText', seite: 'WBA' }] : [], [{ id: 'vergangen', seite: 'WBA' }], w.vergangen === 'ja' ? [{ id: 'aenderungen', seite: 'WBA' }] : []); }
  fragen.stand = { art: 'stand', ersteMalStill: true, text: 'Stimmen deine Angaben zum Weiterbewilligungsantrag noch?', hilfe: 'Sie sind aus einem früheren Monat. Ändere, was nicht mehr stimmt. Für einen neuen Bescheid fragt SoLo das Nötige danach noch einmal.', zeigt: function (k) { return J.zeilen(fragen, k, einzeln(k)); }, aendern: function (k) { return zeigt(k, einzeln(k)).map(function (z) { return z[2]; }); }, lies: function (k) { return W(k).stand === k.tag; }, setz: function (k) { M().bestaetige(k.a, 'WBA', 0, k.tag); } };

  // Anordnung: Seiten statt „WBA“, Anschrift als Ganzes, „Stimmt das noch?“ erst, wenn der Abschnitt vollständig ist
  var SEITE = { bgNr: 'wbaStart', ende: 'wbaStart', bgUnklar: 'wbaStart', verhaeltnis: 'wbaHaus', eigentum: 'wbaHaus', lohn: 'arbeit', ehrenaemter: 'arbeit', leistungen: 'einnahmen', kinderEinkommen: 'einnahmen', kinderSozial: 'einnahmen', kinderLeistungen: 'einnahmen', verschieden: 'einnahmen', andereArt: 'einnahmen', absetzung: 'arbeit', absetzungen: 'arbeit', absehbar: 'wbaNeu', absehbarText: 'wbaNeu', vergangen: 'wbaNeu', aenderungen: 'wbaNeu' };
  var ZU = { haus: ['haushaltStimmt', 'wohnungStimmt'], geld: ['geldStimmt', 'anspruchStimmt'], besitz: ['vermoegenStimmt'] }, TEIL = { haus: /^(person|familie|wohnen|miete|haushalt|wbaHaus)$/, geld: /^(arbeit|einnahmen|frueher|gesundheit)$/, besitz: /^vermoegen$/ };
  function buendeln(l, a) {
    var aus = [], da = {}, dazu = function (x) { var s = [x.id, x.person, x.wen, x.grund && x.id === 'stand' ? 'g' : ''].join(); if (!da[s]) { da[s] = true; aus.push(x); } }, ohneFest = l.some(function (x) { return x.id === 'keinWohnsitz'; }), stimmtIds = [];
    l.forEach(function (x0) {
      var x = Object.assign({}, x0), p = x.person == null ? null : personen(a)[x.person];
      if (/Stimmt$/.test(x.id)) { stimmtIds.push(x.id); return; } if (/^(zinsen|nebenkostenEigentum|heizkostenEigentum)$/.test(x.id)) x.id = 'eigentum';
      if (ohneFest && /^(keinWohnsitz|str|nr|plz|ort)$/.test(x.id)) { x.id = 'anschrift'; x.person = 0; } if (x.id === 'bgUnklar') x.weiter = true;
      if (x.id === 'leistungen' && (!p || (p.rolle === 'kind' && !Array.isArray(p.einnahmen)))) { x = { id: 'kinderLeistungen', seite: 'WBA' }; } else if (x.art) x.wen = x.art;
      if (x.seite === 'WBA') x.seite = SEITE[x.id] || (x.id === 'stand' ? 'wbaStand' : 'wbaStart'); dazu(x);
    });
    Object.keys(ZU).forEach(function (y) { if (stimmtIds.some(function (id) { return ZU[y].indexOf(id) >= 0; }) && !aus.some(function (x) { return !x.weiter && TEIL[y].test(x.seite); })) dazu({ id: y, seite: 'wbaStimmt' + y }); }); return aus;
  }

  return {
    antrag: 'weiterbewilligung', name: 'Grundsicherungsgeld: Weiterbewilligung', kurz: 'Dein Bescheid läuft bald ab? Damit bekommst du das Geld weiter.', modul: M, laender: null, stelle: 'beim Jobcenter',
    seiten: { wbaStand: { titel: 'Stimmt das noch?' }, wbaStart: { titel: 'Dein Bescheid', hilfe: 'Stell den Antrag, bevor der Bescheid abläuft.' }, wbaHaus: { titel: 'Euer Zuhause' }, wbaStimmthaus: { titel: 'Euer Zuhause' }, arbeit: { titel: 'Arbeit' }, einnahmen: { titel: 'Geld' }, frueher: { titel: 'Ansprüche gegen andere' }, gesundheit: { titel: 'Unfälle' }, wbaStimmtgeld: { titel: 'Arbeit und Geld' }, vermoegen: { titel: 'Besitz' }, wbaStimmtbesitz: { titel: 'Besitz' }, wbaNeu: { titel: 'Änderungen' } },
    fragen: fragen, buendeln: buendeln,
    hand: Object.assign({}, M() ? M().HAND : {}, HANDTEXT()), gruende: { umzug: 'Die Angaben zur Wohnung gehören vielleicht zu einer anderen Anschrift.', personenwechsel: 'Name oder Geburtsdatum passen nicht mehr zu den alten Antworten.', jobcenter: 'Das kann nur das Jobcenter entscheiden.', veraltet: 'Diese Angaben sind aus einem früheren Monat.', widerspruch: function (k) { var id = (k.x || {}).id; return id === 'verschieden' ? 'Diese Leistung könnte doppelt im Antrag stehen.' : id === 'selbstImHaushalt' ? 'Vorher steht, dass jemand selbständig ist oder war. Hier fehlt der Haken bei „Jemand ist oder war selbständig“.' : id === 'eigenheim' ? 'Deine Antwort zum Wohnen (Miete oder eigenes Haus) passt nicht zu dieser Liste.' : 'Das passt nicht zu einer anderen Antwort. Bitte prüfe es noch einmal.'; } },
    lauf: function (a) { A().kennungen(a); M().aufraeumen(a); }
  };
  function HANDTEXT() { return { 'zu:': function (rest) { var x = J.BESITZ.filter(function (y) { return y[0] === rest; })[0]; return 'Einzelheiten zu: ' + (x ? x[1] : rest); }, 'ganz:': J.ganz, 'zu:konto': 'Konten mit Kontostand', 'zu:auto': 'Baujahr und Kilometerstand', kontoauszuege: 'Kontoauszüge aller Konten der letzten drei Monate beilegen' }; }
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenWeiterbewilligung;
