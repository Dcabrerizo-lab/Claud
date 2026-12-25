// Fragen-Tabelle Elterngeld. Rechenteil: src/elterngeld-antrag.js. Form: Kopf von test/fragen-lauf.js und Bauvorschrift 25.12.2026.
// Bedeutung der Fragen am 25.12.2026 mit dem bundeseinheitlichen Vordruck (April 2025) verglichen. Ohne Bildschirm, ohne Speicher.
// Stammdaten (vor, nach, familienstand, staat, kasse) und deren Seiten: src/fragen/gemeinsam.js, auch für wer: 'A' (ich) und 'B' (anderer Elternteil, im Haushalt oder außerhalb).
// Zusätze zur Form: liste mit max 1 = ein zusammengehöriger Satz Angaben; keine: { text, ist, setz } = ausdrücklich nichts (nie aus einer leeren Liste gefolgert); gruende auch als function (k);
//   aendern: [Kürzel] = was bei „widerspruch“ außer der Frage selbst falsch sein kann. Einträge mit weiter: true sind nur Hinweise und halten nie auf.
var FragenElterngeld = (function () {
  'use strict';
  /* global Akte, PersonenStand, ElterngeldAntrag */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('../akte.js') : null; };
  var modul = function () { return typeof ElterngeldAntrag !== 'undefined' ? ElterngeldAntrag : node ? require('../elterngeld-antrag.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, zwei = function (n) { return ('0' + n).slice(-2); };
  function gross(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // ---------- Wer ist gemeint? ----------
  function wem(k) { var x = k.x || {}, e; if (x.wer === 'A') return k.a.personen[0]; if (x.wer !== 'B') return k.p; e = k.a.eg = k.a.eg || {}; if (e.anderer !== 'haushalt') return (e.aussen = e.aussen || {}); return modul().andere(k.a) || {}; }
  function bName(a) { return txt((modul().andere(a) || {}).vor) || 'der andere Elternteil'; }
  function kName(a) { return txt((modul().kindVon(a) || {}).vor) || 'das Kind'; }
  // {n} = anderer Elternteil, {k} = Kind, {g} = Geschwisterkind (Person der Frage)
  function setzeEin(s, k) { var w = { '{n}': bName(k.a), '{k}': kName(k.a), '{g}': txt((k.p || {}).vor) || 'das Kind' }; return gross(s.replace(/\{[nkg]\}/g, function (y) { return w[y]; })); }
  function je(ich, andere) { return function (k) { return setzeEin((k.x || {}).wer === 'B' ? andere : ich, k); }; }
  function satz(s) { return function (k) { return setzeEin(s, k); }; }

  // ---------- Speicherorte ----------
  function haus(id, q) { q.lies = function (k) { return (k.a.eg || {})[id]; }; q.setz = q.setz || function (k, v) { (k.a.eg = k.a.eg || {})[id] = v; }; return q; } // eine Antwort für den ganzen Antrag
  function eg(k) { var p = wem(k); return (p.eg = p.eg || {}); }
  function teil(id, q) { q.lies = function (k) { return ((wem(k) || {}).eg || {})[id]; }; q.setz = function (k, v) { eg(k)[id] = v; }; return q; } // je Elternteil
  function ja(id, ich, andere, hilfe) { return teil(id, { art: 'jn', text: je(ich, andere), hilfe: hilfe || '' }); }
  function kindJa(id, s, hilfe) { return { art: 'jn', text: satz(s), hilfe: hilfe || '', lies: function (k) { return (k.p.eg || {})[id]; }, setz: function (k, v) { (k.p.eg = k.p.eg || {})[id] = v; } }; }
  // Mehrfachauswahl: Der Rechenteil schreibt „nichts davon“ klein (keine, nein)
  function mehr(id, nichts, q) { q.art = 'mehr'; q.lies = function (k) { var l = ((wem(k) || {}).eg || {})[id]; return Array.isArray(l) ? l.map(function (x) { return x === nichts ? 'Keine' : x; }) : undefined; }; q.setz = function (k, l) { eg(k)[id] = l.map(function (x) { return x === 'Keine' ? nichts : x; }); }; return q; }
  // Zeilen, die in einem Feld stehen; keine = eigener Schalter
  function zeilen(id, wo, schalter, text) {
    return { lies: function (k) { return (wo(k)[id] || []).slice(); }, setz: function (k, l) { var o = wo(k); o[id] = l; if (l.length) delete o[schalter]; }, keine: { text: text, ist: function (k) { return wo(k)[schalter] === true; }, setz: function (k, an) { var o = wo(k); if (an) { o[schalter] = true; o[id] = []; } else delete o[schalter]; } } };
  }
  function dazu(q, mehrere) { Object.keys(mehrere).forEach(function (x) { q[x] = mehrere[x]; }); return q; }

  // ---------- Zeiträume vor der Geburt (Abschnitt 6). Bei Adoption zählt der Tag der Aufnahme (§ 1 Abs. 3 BEEG) → stichtag() ----------
  var MONAT = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  function st(a) { var t = modul().stichtag(a); return t ? t.split('.').map(Number) : null; }
  function jahrVor(a) { var t = st(a); return t ? 'im Jahr ' + (t[2] - 1) : 'im Kalenderjahr vor der Geburt'; }
  function monateVor(a) { var t = st(a); if (!t) return 'in den 12 Monaten vor dem Monat der Geburt'; var m = t[2] * 12 + t[1] - 1, n = function (x) { return MONAT[x % 12] + ' ' + Math.floor(x / 12); }; return 'von ' + n(m - 12) + ' bis ' + n(m - 1); }
  // Mit einem Grund aus ausklammern verschiebt sich der Zeitraum: keine festen Monate nennen
  function vorZeit(k) { if (!(k.x || {}).id || k.x.id !== 'ausklammern') { if (verschoben(k)) return ((wem(k) || {}).eg || {}).gewinn === 'ja' ? 'in dem Kalenderjahr, das zählt (ohne ein Jahr mit den Gründen, die du gerade angegeben hast),' : 'in den letzten 12 Monaten, die zählen (ohne die Monate mit den Gründen, die du gerade angegeben hast),'; } return ((wem(k) || {}).eg || {}).gewinn === 'ja' ? jahrVor(k.a) : monateVor(k.a); }
  function mitZeit(ich, andere) { return function (k) { return je(ich, andere)(k).replace('{zeit}', vorZeit(k)); }; }
  // Antwort mit dem Zeitraum merken, für den sie gilt (Rechenteil: zeitAlt)
  function mitZeitraum(id, q) { var s = q.setz; q.setz = function (k, v) { s(k, v); var g = eg(k); (g.zeitFuer = g.zeitFuer || {})[id] = modul().zeitraumVor(g); }; q.aendern = ['ausklammern']; return q; }
  function verschoben(k) { var l = ((wem(k) || {}).eg || {}).ausklammern; return Array.isArray(l) && l.length && l.indexOf('keine') < 0; }

  // ---------- Lebensmonate ----------
// Erster Tag des n-ten Lebensmonats nach §§ 187, 188 BGB: Gibt es den Tag im Monat nicht (Geburt am 31.), beginnt er am 1. des nächsten Monats.
  function beginn(a, n) { return new Date(modul().lebensmonatBeginn(modul().stichtag(a), n) + 'T00:00:00Z'); } // dieselbe Rechnung wie im Rechenteil
  function tagText(d) { return zwei(d.getUTCDate()) + '.' + zwei(d.getUTCMonth() + 1) + '.' + d.getUTCFullYear(); }
  function spanne(a, n) { return st(a) ? tagText(beginn(a, n)) + ' bis ' + tagText(new Date(+beginn(a, n + 1) - 864e5)) : ''; }
  function solo(a) { return (modul().allein(a) || []).length > 0; }
  function monatWahl(k, ab) { var l = [], alt = st(k.a) ? modul().lebensmonat(modul().stichtag(k.a), k.tag) - 3 : 0, bis = (k.eintrag || {}).art === 'basis' ? (modul().stufe(k.a) || 12) + 2 : 32; for (var n = ab || 1; n <= bis; n++) l.push([String(n), n + '. Lebensmonat', (spanne(k.a, n) + (n < alt ? ', liegt zu weit zurück' : '')).trim()]); return l; }
  var ARTEN = ['basis', 'plus', 'bonus'];
  function ausZeilen(l) { var m = { basis: [], plus: [], bonus: [] }; l.forEach(function (z) { var x = +z.von, y = +z.bis; if (m[z.art] && x > y) { (m.verdreht = m.verdreht || []).push({ art: z.art, von: z.von, bis: z.bis }); return; } for (var n = x; m[z.art] && n <= y; n++) if (m[z.art].indexOf(n) < 0) m[z.art].push(n); }); ARTEN.forEach(function (x) { m[x].sort(function (y, z) { return y - z; }); }); return m; }
  function alsZeilen(m) { var aus = []; ARTEN.forEach(function (x) { var z = null; ((m || {})[x] || []).slice().sort(function (y, w) { return y - w; }).forEach(function (n) { if (z && +z.bis === n - 1) z.bis = String(n); else aus.push(z = { art: x, von: String(n), bis: String(n) }); }); }); return aus.concat((m || {}).verdreht || []); } // verkehrt herum: nie still drehen, der Rechenteil meldet es
  function monatListe(s) { return String(s || '').replace(/-/g, ' bis ').replace(/,/g, ', '); }
  function monatFrage(text, hilfe) {
    return { art: 'liste', neu: 'Weiterer Zeitraum', max: 12, zurueckAnders: true, text: text, hilfe: hilfe,
      felder: {
        art: { art: 'wahl', text: 'Welche Art von Elterngeld?', wahl: function (k) { return [['basis', 'Basiselterngeld', 'Voller Betrag, bis zum ' + ((modul().stufe(k.a) || 12) + 2) + '. Lebensmonat'], ['plus', 'ElterngeldPlus', 'Höchstens halb so viel, dafür doppelt so lange'], ['bonus', 'Partnerschaftsbonus', solo(k.a) ? '2 bis 4 Monate am Stück, wenn du 24 bis 32 Stunden pro Woche arbeitest' : '2 bis 4 Monate am Stück, wenn ihr beide gleichzeitig 24 bis 32 Stunden pro Woche arbeitet']]; } },
        von: { art: 'wahl', text: 'Ab welchem Lebensmonat?', wahl: function (k) { return monatWahl(k, 1); } },
        bis: { art: 'wahl', text: 'Bis zu welchem Lebensmonat?', wahl: function (k) { return monatWahl(k, +(k.eintrag || {}).von || 1); } }
      },
      lies: function (k) { return alsZeilen(((wem(k) || {}).eg || {}).monate); }, setz: function (k, l) { eg(k).monate = ausZeilen(l); }, zufall: monatZufall };
  }
  // Nur für den Test: sucht eine Aufteilung ohne Verstoß; klappt es nicht, irgendeine (dann wird noch einmal gefragt)
  function monatZufall(k, z) {
    var M = modul(), a = k.a, wer = k.x.wer, S = M.stufe(a) || 12, jetzt = st(a) ? Math.max(1, M.lebensmonat(M.stichtag(a), k.tag) - 3) : 1, l = [], b = M.andere(a), fremd = (((wer === 'A' ? b : a.personen[0]) || {}).eg || {}).monate || {};
    for (var v = 0; v < 60; v++) {
      var x = z() < 0.5 ? 1 : z.zahl(1, S + 1), y = Math.min(S + 2, x + z.zahl(1, 11)); if (y < jetzt + 1) y = Math.min(S + 2, jetzt + 1); l = [{ art: z() < 0.7 ? 'basis' : 'plus', von: String(x), bis: String(y) }];
      if (z() < 0.4) l.push({ art: 'plus', von: String(y + 1), bis: String(y + z.zahl(1, 4)) }); if ((fremd.bonus || []).length && z() < 0.7) l.push({ art: 'bonus', von: String(fremd.bonus[0]), bis: String(fremd.bonus[fremd.bonus.length - 1]) }); else if (z() < 0.15) l.push({ art: 'bonus', von: String(y + 5), bis: String(y + 5 + z.zahl(1, 3)) });
      var c = JSON.parse(JSON.stringify(a)); eg({ a: c, x: k.x, p: null }).monate = ausZeilen(l); if (!M.pruefeMonate(c, k.tag).verstoss.some(function (w) { return w.grund && w.grund !== 'klaeren'; })) return l;
    }
    return l;
  }

  // ---------- Leistungen vor und neben dem Elterngeld (Abschnitte 8 und 12.b). Rente und „andere“ verlangen im Vordruck die Art: gleich mit zur Wahl, statt sie eintippen zu lassen ----------
  var RENTE = ['Erwerbsminderungsrente', 'Altersrente', 'Witwenrente oder Witwerrente', 'Waisenrente', 'Unfallrente'], ANDERE = ['Kurzarbeitergeld', 'Insolvenzgeld', 'Übergangsgeld', 'Verletztengeld'], SONST = 'siehe Bescheid';
  function leistungWahl(nach) {
    var l = [['alg', 'Arbeitslosengeld'], ['kranken', 'Krankengeld', nach ? '' : 'Auch Kinderkrankengeld'], ['tagegeld', 'Krankentagegeld', 'Von einer privaten Versicherung, bei der Mutter nur außerhalb vom Mutterschutz'], ['elterngeld', 'Elterngeld für ein älteres Kind']];
    RENTE.forEach(function (x) { l.push(['rente:' + x, x]); }); l.push(['rente:' + SONST, 'Eine andere Rente']); ANDERE.forEach(function (x) { l.push(['andere:' + x, x]); }); l.push(['andere:' + SONST, 'Eine andere Leistung, die Lohn ersetzt', 'Die Art steht in deinem Bescheid']);
    l.push(['buergergeld', 'Grundsicherungsgeld', 'Früher Bürgergeld']); if (nach) l.push(['ausland', 'Eine ähnliche Leistung aus dem Ausland', 'Vergleichbar mit Elterngeld oder Mutterschaftsgeld'], ['zwischenstaatlich', 'Eine ähnliche Leistung von einer Organisation wie EU oder UN']);
    return l.concat([['Keine', 'Nichts davon']]);
  }
  function leistung(id, rente, sonst, ich, andere) {
    var F = { rente: rente, andere: sonst };
    return { art: 'mehr', zurueckAnders: true, text: mitZeit(ich, andere), hilfe: 'Du kannst mehreres auswählen.', wahl: leistungWahl(id === 'ersatzNach'),
      lies: function (k) { var g = (wem(k) || {}).eg || {}, aus = []; if (!Array.isArray(g[id])) return undefined; g[id].forEach(function (x) { if (x === 'keine') aus.push('Keine'); else if (!F[x]) aus.push(x); else txt(g[F[x]]).split(', ').filter(Boolean).forEach(function (y) { aus.push(x + ':' + ((x === 'rente' ? RENTE : ANDERE).indexOf(y) >= 0 ? y : SONST)); }); }); return aus; },
      setz: function (k, l) { var g = eg(k), art = [], t = { rente: [], andere: [] }; l.forEach(function (x) { var y = x.split(':'); if (y[1]) t[y[0]].push(y[1]); x = x === 'Keine' ? 'keine' : y[0]; if (art.indexOf(x) < 0) art.push(x); }); g[id] = art; ['rente', 'andere'].forEach(function (x) { if (t[x].length) g[F[x]] = t[x].join(', '); else delete g[F[x]]; }); } };
  }

  // Verhältnis zum Kind (3.b): „nicht mein Kind, sondern mein …“ steht als Wort im Vordruck, deshalb gleich zur Wahl
  var VERWANDT = ['Enkelkind', 'Urenkelkind', 'Nichte', 'Neffe', 'Bruder', 'Schwester'];
  function kinder(a) { return (a.personen || []).filter(function (p, i) { return i && p.rolle === 'kind'; }); }
  function iso(d) { return d ? d.split('.').reverse().join('-') : ''; }
  function plusTage(d, n) { return tagText(new Date(Date.parse(iso(d)) + n * 864e5)); }
  function adresse(o) { return ['str', 'nr', 'plz', 'ort'].reduce(function (x, f) { if (txt(o[f])) x[f] = o[f]; return x; }, {}); }
  var ADR = { str: { art: 'text', text: 'Straße' }, nr: { art: 'text', text: 'Hausnummer', kurz: true, hilfe: 'Gibt es keine, schreibe „ohne“.' }, plz: { art: 'text', text: 'Postleitzahl', kurz: true, ziffern: true, zufall: function (k, z) { return String(z.zahl(10000, 99998)); } }, ort: { art: 'text', text: 'Ort' } };
  function zeitFelder(ab) { return { von: { art: 'datum', text: 'Von wann?', zufall: function (k, z) { return plusTage(ab(k), z.zahl(0, 20)); } }, bis: { art: 'datum', text: 'Bis wann?', zufall: function (k, z) { return plusTage(k.eintrag.von, z.zahl(20, 60)); } } }; }
  function geburt(k) { return A().datum((modul().kindVon(k.a) || {}).geb) || k.tag.split('-').reverse().join('.'); }
  function manchmal(q, p) { q.zufall = function (k, z) { if (z() < p) { q.keine.setz(k, true); return []; } var l = []; for (var n = z.zahl(1, Math.min(2, q.max)); n; n--) { var e = {}, kk = dazu({}, k); kk.eintrag = e; Object.keys(q.felder).forEach(function (f) { var u = q.felder[f]; e[f] = u.zufall ? u.zufall(kk, z) : u.wahl ? z.aus(u.wahl)[0] : 'Muster'; }); l.push(e); } return l; }; return q; } // nur für den Test
  function egVon(k) { return (k.a.eg = k.a.eg || {}); }

  var PST = typeof PersonenStand !== 'undefined' ? PersonenStand : typeof require === 'function' ? require('../personen-stand.js') : null;
  var fragen = {
    personGewechselt: PST.frage(), // anderer Vorname auf derselben Karte: nie still löschen, fragen
    stand: { art: 'stand', ersteMalStill: true, text: 'Stimmen diese Angaben noch?', hilfe: 'Es geht um eure Lage jetzt und in der nächsten Zeit.', aendern: wechselnd, zeigt: zeigt, lies: function (k) { return (k.a.eg || {}).stand; }, setz: function (k) { modul().bestaetige(k.a, k.tag); } },

    // ---------- Das Kind ----------
    kind: { art: 'wahl', zurueckAnders: true, text: 'Für welches Kind möchtest du Elterngeld beantragen?', hilfe: 'Bei Zwillingen oder Mehrlingen: das zuerst geborene Kind.',
      wahl: function (k) { return kinder(k.a).filter(function (p) { var x = A().alter(p.geb, k.tag); return x === null || x < 8; }).sort(function (p, q) { return iso(A().datum(p.geb)) < iso(A().datum(q.geb)) ? 1 : -1; }).map(function (p) { return [p.id, txt(p.vor) || 'Kind ohne Namen', A().datum(p.geb) ? 'geboren am ' + A().datum(p.geb) : '']; }).concat([['neu', 'Das Kind ist noch nicht eingetragen']]); },
      lies: function (k) { return (k.a.eg || {}).kind; }, setz: function (k, v) { if (v === 'neu') { var p = { rolle: 'kind', jn: {} }; k.a.personen.push(p); A().kennungen(k.a); v = p.id; } modul().kindWaehlen(k.a, v); },
      zufall: function (k, z) { var l = kinder(k.a).filter(function (p) { return !A().datum(p.geb) || A().alter(p.geb, k.tag) === 0; }); return l.length && z() < 0.85 ? z.aus(l).id : 'neu'; } },
    // Eigene Fassung: ohne Person und ohne wer ist das Kind des Antrags gemeint (Geburt vor dem 01.04.2025)
    geb: { art: 'datum', weiss: nurAngaben, text: function (k) { var p = gebVon(k), x = k.x || {}; return p === k.a.personen[0] ? 'Wann bist du geboren?' : 'Wann ist ' + (txt(p.vor) || (x.wer === 'B' ? 'der andere Elternteil' : p.rolle === 'kind' ? 'das Kind' : 'diese Person')) + ' geboren?'; }, hilfe: '', lies: function (k) { var p = gebVon(k); return !txt(p.geb) && (p.eg || {}).gebWeiss === true && nurAngaben(k) ? 'weiss' : p.geb; }, setz: function (k, v) { weissSetz(k, gebVon(k), 'geb', 'gebWeiss', v); },
      zufall: function (k, z) { var p = gebVon(k); return p === modul().kindVon(k.a) ? plusTage(k.tag.split('-').reverse().join('.'), -z.zahl(1, 330)) : zwei(z.zahl(1, 28)) + '.' + zwei(z.zahl(1, 12)) + '.' + (p.rolle === 'kind' ? z.zahl(2010, 2024) : z.zahl(1970, 2000)); } },
    // Eigene Fassung: Beim anderen Elternteil, der nicht mit beantragt, geht „Weiß ich nicht“
    familienstand: { art: 'wahl', weiss: nurAngaben, text: je('Wie ist dein Familienstand?', 'Wie ist der Familienstand von {n}?'), hilfe: '', wahl: [['ledig', 'Ledig', 'Nie verheiratet'], ['verheiratet', 'Verheiratet'], ['eingetragen', 'Eingetragene Lebenspartnerschaft'], ['getrennt', 'Getrennt lebend', 'Noch verheiratet, aber dauerhaft getrennt'], ['geschieden', 'Geschieden'], ['verwitwet', 'Verwitwet'], ['aufgehoben', 'Eingetragene Lebenspartnerschaft aufgehoben']],
      lies: function (k) { var p = wem(k); return !p.familienstand && (p.eg || {}).famWeiss === true && nurAngaben(k) ? 'weiss' : p.familienstand; }, setz: function (k, v) { weissSetz(k, wem(k), 'familienstand', 'famWeiss', v); } },
    mehrlinge: haus('mehrlinge', { art: 'wahl', text: 'Wie viele Kinder sind bei dieser Geburt zur Welt gekommen?', hilfe: '', wahl: [['1', 'Ein Kind'], ['2', 'Zwillinge'], ['3', 'Drillinge'], ['4', 'Vierlinge'], ['5', 'Fünflinge']] }),
    frueh: haus('frueh', { art: 'jn', text: satz('Ist {k} mindestens 6 Wochen vor dem errechneten Termin geboren?'), hilfe: 'Bei „Ja“ gibt es möglicherweise länger Elterngeld.', setz: function (k, v) { egVon(k).frueh = v; if ((k.x || {}).grund) delete k.a.eg.errechnet; } }), // passte der Termin nicht: ihn neu fragen
    errechnet: haus('errechnet', { art: 'datum', text: 'Welcher Geburtstermin war errechnet?', hilfe: 'Er steht im Mutterpass.', zufall: function (k, z) { return plusTage(geburt(k), z.zahl(35, 130)); } }),
    behinderung: haus('behinderung', { art: 'jn', text: satz('Hat {k} eine Behinderung?'), hilfe: 'Wenn ja, brauchst du eine ärztliche Bescheinigung.' }),
    aufgenommen: haus('aufgenommen', { art: 'datum', text: function (k) { var ich = (((k.a.personen[0] || {}).eg) || {}).kindIst === 'adoptiv', sie = ((modul().andere(k.a) || {}).eg || {}).kindIst === 'adoptiv'; return setzeEin(ich && sie ? 'Seit wann lebt {k} für die Adoption bei euch?' : sie ? 'Seit wann lebt {k} für die Adoption bei {n}?' : 'Seit wann lebt {k} für die Adoption bei dir?', k); }, hilfe: 'Der Tag, an dem das Kind in den Haushalt aufgenommen wurde.', aendern: ['geb'], zufall: function (k, z) { var g = geburt(k), n = Math.max(0, Math.round((Date.parse(k.tag) - Date.parse(iso(g))) / 864e5)); return plusTage(g, z.zahl(0, Math.min(n, 90))); } }),

    // ---------- Die Eltern ----------
    allein: { art: 'mehr', text: satz('Trifft einer dieser Punkte auf dich zu?'), hilfe: 'Dann giltst du beim Elterngeld als alleinerziehend und musst nichts zum anderen Elternteil angeben.', aendern: ['anderer', 'entlastung'],
      wahl: [['getrennt', 'Der andere Elternteil wohnt nicht bei mir und nicht beim Kind, und ich habe Anspruch auf den Entlastungsbetrag', 'Zum Beispiel mit Steuerklasse II'], ['unmoeglich', 'Der andere Elternteil kann das Kind nicht betreuen', 'Zum Beispiel wegen schwerer Krankheit, Tod oder Haft. Du brauchst einen Nachweis'], ['gefaehrdung', 'Das Wohl des Kindes wäre gefährdet, wenn der andere Elternteil es betreut', 'Du brauchst eine Bescheinigung vom Jugendamt'], ['Keine', 'Nichts davon']],
      lies: function (k) { var l = (k.a.eg || {}).allein; return Array.isArray(l) ? l.map(function (x) { return x === 'nein' ? 'Keine' : x; }) : undefined; },
      setz: function (k, l) { egVon(k).allein = l.map(function (x) { return x === 'Keine' ? 'nein' : x; }); if (l.indexOf('getrennt') < 0 || (k.x || {}).grund) delete k.a.eg.entlastung; } },
    entlastung: haus('entlastung', { art: 'jn', text: 'Hast du Steuerklasse II oder sonst Anspruch auf den Entlastungsbetrag für Alleinerziehende?', hilfe: 'Das ist meist nur möglich, wenn keine andere erwachsene Person bei dir wohnt. Auskunft gibt das Finanzamt.' }),
    anderer: haus('anderer', { art: 'wahl', setz: function (k, v) { var e = egVon(k); if (e.anderer && e.anderer !== v) modul().elternteilWeg(k.a); e.anderer = v; }, // jetzt ist jemand anderes gemeint
      aendern: ['haushalt'], text: satz('Wo lebt der andere Elternteil von {k}?'), hilfe: '', wahl: [['haushalt', 'Im selben Haushalt'], ['aussen', 'Woanders'], ['unbekannt', 'Ich kann keine Angaben machen', 'Zum Beispiel, wenn die Person unbekannt oder verstorben ist']] }),
    wer: haus('wer', { art: 'wahl', aendern: ['allein', 'anderer'], text: 'Wer stellt den Antrag?', hilfe: '', wahl: function (k) { var e = k.a.eg || {}, zwei2 = !(e.anderer && !modul().andere(k.a)) && modul().brauchtB(k.a); return (zwei2 ? [['beide', 'Wir beide']] : []).concat([['spaeter', 'Jetzt nur ich', 'Der andere Elternteil entscheidet später'], ['schon', 'Jetzt nur ich', 'Der andere Elternteil hat schon Elterngeld beantragt'], ['ich', 'Nur ich', 'Der andere Elternteil beantragt kein Elterngeld']]); } }),
    kindBei: haus('kindBei', { art: 'wahl', text: satz('Welche Adresse hat {k}?'), hilfe: '', wahl: function (k) { return [['ich', 'Dieselbe wie ich']].concat(modul().andere(k.a) ? [['anderer', 'Dieselbe wie ' + bName(k.a)]] : [], [['eigene', 'Eine andere Adresse']]); } }),
    kindAnschrift: { art: 'liste', max: 1, text: satz('Wo wohnt {k}?'), hilfe: '', felder: { str: ADR.str, nr: ADR.nr, plz: { art: 'text', text: 'Postleitzahl', kurz: true, zufall: ADR.plz.zufall }, ort: ADR.ort, land: { art: 'text', text: 'Land, wenn nicht Deutschland', frei: true, zufall: function () { return 'Österreich'; } } },
      lies: function (k) { var e = k.a.eg || {}, o = adresse({ str: e.kindStr, nr: e.kindNr, plz: e.kindPlz, ort: e.kindOrt }); if (txt(e.kindLand)) o.land = e.kindLand; return Object.keys(o).length ? [o] : []; }, setz: function (k, l) { var e = egVon(k), o = l[0] || {}; e.kindStr = o.str; e.kindNr = o.nr; e.kindPlz = o.plz; e.kindOrt = o.ort; e.kindLand = o.land; } },
    gesamt: haus('gesamt', { art: 'wahl', text: function (k) { return solo(k.a) ? 'Wie hoch war dein zu versteuerndes Einkommen ' + jahrVor(k.a) + '?' : 'Wie hoch war das zu versteuernde Einkommen von beiden Eltern zusammen ' + jahrVor(k.a) + '?'; }, hilfe: 'Es steht im Steuerbescheid und ist meist niedriger als der Bruttolohn. Bei mehr als 175.000 Euro gibt es kein Elterngeld.',
      wahl: [['unterVoraus', 'Wahrscheinlich weniger als 175.000 Euro', 'Der genaue Betrag steht noch nicht fest'], ['unterFest', 'Höchstens 175.000 Euro', 'Der genaue Betrag steht schon fest'], ['ueberVoraus', 'Wahrscheinlich mehr als 175.000 Euro', 'Der genaue Betrag steht noch nicht fest'], ['ueberFest', 'Mehr als 175.000 Euro', 'Der genaue Betrag steht schon fest']] }),

    // ---------- Je Elternteil ----------
    ehe: teil('ehe', { art: 'jn', aendern: ['familienstand'], text: function (k) { return (k.a.personen[0] || {}).familienstand === 'eingetragen' ? 'Lebst du mit dem anderen Elternteil in einer eingetragenen Lebenspartnerschaft?' : 'Bist du mit dem anderen Elternteil verheiratet?'; }, hilfe: '' }),
    inD: teil('inD', { art: 'wahl', text: je('Seit wann lebst du in Deutschland?', 'Seit wann lebt {n} in Deutschland?'), hilfe: 'Es zählt der dauerhafte Wohnsitz.', wahl: [['geburt', 'Seit der Geburt'], ['seit', 'Seit einem späteren Tag'], ['ausland', 'Gar nicht, der Wohnsitz ist im Ausland']] }),
    seit: teil('seit', { art: 'datum', text: je('Seit welchem Tag lebst du in Deutschland?', 'Seit welchem Tag lebt {n} in Deutschland?'), hilfe: '' }),
    arbeitAusland: manchmal({ art: 'liste', max: 1, text: je('Arbeitest du im Ausland, für einen ausländischen Arbeitgeber oder mit einem Vertrag nach ausländischem Recht?', 'Arbeitet {n} im Ausland, für einen ausländischen Arbeitgeber oder mit einem Vertrag nach ausländischem Recht?'), hilfe: 'Auch selbständige Arbeit im Ausland zählt.', felder: { staat: { art: 'text', text: 'Um welchen Staat geht es?' } },
      lies: function (k) { var g = (wem(k) || {}).eg || {}; return txt(g.staatArbeit) ? [{ staat: g.staatArbeit }] : []; }, setz: function (k, l) { var g = eg(k); if (l[0] && txt(l[0].staat)) { g.staatArbeit = l[0].staat; delete g.arbeitAusland; } else delete g.staatArbeit; },
      keine: { text: 'Nein', ist: function (k) { var g = (wem(k) || {}).eg || {}; return !txt(g.staatArbeit) && g.arbeitAusland === 'nein'; }, setz: function (k, an) { var g = eg(k); if (an) { g.arbeitAusland = 'nein'; delete g.staatArbeit; } else delete g.arbeitAusland; } } }, 0.7),
    anschrift: manchmal({ art: 'liste', max: 1, text: je('Wo wohnst du?', 'Wo wohnt {n}?'), hilfe: '', felder: ADR, lies: function (k) { var o = adresse(wem(k) || {}); return Object.keys(o).length && !ohneAdresseIst(k) ? [o] : []; }, setz: function (k, l) { var p = wem(k), o = l[0]; if (!o) return; ['str', 'nr', 'plz', 'ort'].forEach(function (f) { p[f] = o[f] || ''; }); ohneAdresse(k, false); },
      keine: { text: 'Keine feste oder keine bekannte Anschrift', ist: ohneAdresseIst, setz: ohneAdresse } }, 0.2),
    nato: ja('nato', 'Gehörst du zur NATO-Truppe oder zu ihrem zivilen Personal?', 'Gehört {n} zur NATO-Truppe oder zu ihrem zivilen Personal?', 'Gemeint sind Streitkräfte anderer Staaten in Deutschland.'),
    diplomat: ja('diplomat', 'Gehörst du zu einer Botschaft oder einem Konsulat, oder arbeitest du dort?', 'Gehört {n} zu einer Botschaft oder einem Konsulat, oder arbeitet {n} dort?', 'Es zählt jede Tätigkeit dort.'),
    betreut: ja('betreut', 'Lebt {k} mit dir im selben Haushalt, und betreust und erziehst du das Kind selbst?', 'Lebt {k} mit {n} im selben Haushalt und wird von {n} betreut und erzogen?', 'Eine Kita oder Hilfe von anderen ist erlaubt.'),
    kv: teil('kv', { art: 'wahl', text: je('Wie bist du krankenversichert?', 'Wie ist {n} krankenversichert?'), hilfe: 'Im Zweifel hilft die Krankenkasse.', wahl: [['pflicht', 'Gesetzlich, als Pflichtmitglied', 'So sind die meisten Angestellten versichert'], ['freiwillig', 'Gesetzlich, freiwillig', 'Zum Beispiel oft Selbständige oder bei hohem Einkommen'], ['familie', 'Familienversichert', 'Kostenlos über ein Familienmitglied'], ['privat', 'Privat versichert'], ['heilfuersorge', 'Freie Heilfürsorge', 'Zum Beispiel Bundeswehr oder Polizei'], ['keine', 'Gar nicht oder nicht in Deutschland versichert']] }),
    kindIst: { art: 'wahl', text: je('Was ist {k} für dich?', 'Was ist {k} für {n}?'), hilfe: 'Verwandt heißt auch: verwandt über die Ehe oder eingetragene Lebenspartnerschaft.',
      wahl: function (k) { var b = (k.x || {}).wer === 'B'; return [['leiblich', 'Leibliches Kind'], ['adoptiv', 'Adoptivkind', 'Auch, wenn die Adoption noch läuft oder ein Stiefkind adoptiert wird'],
        b ? ['ehegatte', setzeEin('Nicht das Kind von {n}, sondern das Kind der Ehefrau oder des Ehemanns', k), 'Auch bei eingetragener Lebenspartnerschaft'] : ['ehegatte', 'Nicht mein Kind, sondern das Kind meiner Ehefrau oder meines Ehemanns', 'Auch bei eingetragener Lebenspartnerschaft']].concat(VERWANDT.map(function (x) { return [x, x]; })); },
      lies: function (k) { var g = (wem(k) || {}).eg || {}; return g.kindIst === 'verwandt' ? txt(g.verwandt) || undefined : g.kindIst; }, setz: function (k, v) { var g = eg(k); if (VERWANDT.indexOf(v) >= 0) { g.kindIst = 'verwandt'; g.verwandt = v; } else { g.kindIst = v; delete g.verwandt; } } },
    mindest: ja('mindest', 'Möchtest du nur den Mindestbetrag, ohne dass dein Einkommen zählt?', 'Möchte {n} nur den Mindestbetrag, ohne dass das Einkommen zählt?', '300 Euro im Monat, bei ElterngeldPlus 150 Euro. Wer vorher gut verdient hat, bekommt sonst möglicherweise mehr.'),
    max32: teil('max32', { art: 'jn', aendern: ['mindest'], text: je('Arbeitest du höchstens 32 Stunden pro Woche, während du Elterngeld bekommst?', 'Arbeitet {n} höchstens 32 Stunden pro Woche, während das Elterngeld läuft?'), hilfe: '„Ja“ gilt auch, wenn in dieser Zeit gar nicht gearbeitet wird.' }),

    // ---------- Vor der Geburt ----------
    gewinn: teil('gewinn', { art: 'wahl', aendern: ['vorher'], text: function (k) { var t = ' ' + (st(k.a) ? jahrVor(k.a) + ' oder ' + monateVor(k.a) : 'im Kalenderjahr oder in den 12 Monaten vor der Geburt') + ' Gewinn oder Verlust aus Selbständigkeit, Gewerbe oder Landwirtschaft?'; return je('Hattest du' + t, 'Hatte {n}' + t)(k); }, hilfe: 'Auch kleine Beträge, ein Nebenberuf oder eine Solaranlage zählen.', wahl: [['nein', 'Nein'], ['ja', 'Ja'], ['steuerfrei', 'Ja, aber alles war steuerfrei', 'Zum Beispiel ein Ehrenamt oder eine Übungsleitung innerhalb der Freibeträge']] }),
    // Zuerst die Gründe: Sie bestimmen, welche Monate bei den drei Fragen danach zählen
    ausklammern: mehr('ausklammern', 'keine', { text: mitZeit('Gab es {zeit} einen dieser Gründe für weniger Einkommen?', 'Gab es bei {n} {zeit} einen dieser Gründe für weniger Einkommen?'), hilfe: 'Diese Zeit zählt dann möglicherweise nicht mit. Dafür zählt eine frühere.',
      wahl: [['diesesKind', 'Mutterschutz für dieses Kind', 'Auch Mutterschaftsgeld oder Krankentagegeld in dieser Zeit'], ['aelteresKind', 'Mutterschutz für ein älteres Kind', 'Auch Mutterschaftsgeld oder Krankentagegeld in dieser Zeit'], ['egAelteres', 'Elterngeld für ein älteres Kind', 'Das Kind war da noch keine 14 Monate alt oder wurde in dieser Zeit 14 Monate alt'], ['egFrueh', 'Elterngeld für ein älteres Kind, das viel zu früh geboren ist', 'Mindestens 6 Wochen vor dem Termin'], ['krank', 'Krankheit wegen der Schwangerschaft'], ['dienst', 'Wehrdienst oder Zivildienst'], ['Keine', 'Nichts davon']] }),
    vorher: mitZeitraum('vorher', mehr('vorher', 'keine', { text: mitZeit('Womit hast du {zeit} Geld verdient?', 'Womit hat {n} {zeit} Geld verdient?'), hilfe: function (k) { return verschoben(k) ? 'Monate mit Mutterschutz oder ähnlichen Gründen zählen nicht. Dafür zählen frühere Monate.' : 'Auch kleine Beträge, Verluste und Arbeit, die nur kurz war, zählen.'; },
      wahl: [['lohn', 'Lohn oder Gehalt'], ['mini', 'Minijob', 'Im Jahr 2026 zum Beispiel bis 603 Euro im Monat'], ['midi', 'Midijob', 'Mehr als ein Minijob, bis 2.000 Euro im Monat'], ['ausbildung', 'Berufsausbildung'], ['dienst', 'Freiwilligendienst', 'Zum Beispiel FSJ, FÖJ, Bundesfreiwilligendienst'], ['gewerbe', 'Gewerbe'], ['selbst', 'Selbständige Arbeit', 'Auch Nebenberuf oder Solaranlage'], ['land', 'Land- und Forstwirtschaft'], ['Keine', 'Nichts davon']] })),
    abgaben: mitZeitraum('abgaben', mehr('abgaben', 'keine', { text: mitZeit('Was davon musstest du {zeit} zahlen?', 'Was davon musste {n} {zeit} zahlen?'), hilfe: 'Auch, wenn das Geld gleich vom Lohn abgeht. Freiwillige Beiträge zählen nicht.', wahl: [['kirche', 'Kirchensteuer'], ['kvpv', 'Pflichtbeiträge zur Kranken- und Pflegeversicherung', 'Auch über die Künstlersozialkasse'], ['rv', 'Pflichtbeiträge zur Rentenversicherung', 'Auch an ein Versorgungswerk'], ['alv', 'Pflichtbeiträge zur Arbeitslosenversicherung'], ['Keine', 'Nichts davon']] })),
    ersatz: mitZeitraum('ersatz', leistung('ersatz', 'ersatzRente', 'ersatzAndere', 'Welche Leistungen hast du {zeit} bekommen?', 'Welche Leistungen hat {n} {zeit} bekommen?')),

    // ---------- Weitere Kinder ----------
    gdb20: kindJa('gdb20', 'Hat {g} eine Behinderung mit einem Grad von mindestens 20?', 'Der Grad steht im Bescheid oder im Schwerbehindertenausweis.'),
    adoptiert: kindJa('adoptiert', 'Ist {g} adoptiert?', 'Auch, wenn die Adoption noch läuft.'),
    geschwisterAufgenommen: { art: 'datum', text: satz('Seit wann lebt {g} für die Adoption bei euch?'), hilfe: 'Der Tag, an dem das Kind in den Haushalt aufgenommen wurde.', aendern: ['geb', 'adoptiert'], zufall: function (k, z) { return A().datum(k.p.geb) ? plusTage(k.p.geb, z.zahl(-20, 300)) : '01.01.2020'; }, lies: function (k) { return (k.p.eg || {}).aufgenommen; }, setz: function (k, v) { (k.p.eg = k.p.eg || {}).aufgenommen = v; } },
    leiblichA: kindJa('leiblichA', 'Ist {g} dein leibliches Kind?'), leiblichB: kindJa('leiblichB', 'Ist {g} ein leibliches Kind von {n}?'),

    // ---------- Mutterschaftsleistungen ----------
    mutterschaft: manchmal(dazu({ art: 'liste', max: 5, neu: 'Weitere Leistung', text: satz('Auf welche Mutterschaftsleistungen für {k} hat die leibliche Mutter Anspruch?'), hilfe: 'Diese Frage gilt immer, auch wenn die Mutter kein Elterngeld beantragt. Es geht um die Zeit ab der Geburt.',
      felder: dazu({ art: { art: 'wahl', text: 'Welche Leistung?', wahl: [['kasse', 'Mutterschaftsgeld von der gesetzlichen Krankenkasse'], ['arbeitgeber', 'Zuschuss vom Arbeitgeber zum Mutterschaftsgeld', 'Auch, wenn ihn nach einer Pleite des Arbeitgebers die Krankenkasse zahlt'], ['beamtin', 'Bezüge als Beamtin oder Soldatin', 'Auch Zuschüsse für Beamtinnen oder Soldatinnen'], ['tagegeld', 'Krankentagegeld von einer privaten Versicherung'], ['ausland', 'Eine ähnliche Leistung aus dem Ausland']] } }, zeitFelder(geburt)) },
      zeilen('mutterschaft', egVon, 'mutterschaftKeine', 'Keine Mutterschaftsleistungen')), 0.5),
    mutter: haus('mutter', { art: 'wahl', text: satz('Wer ist die leibliche Mutter von {k}?'), hilfe: '', wahl: function (k) { return [['A', 'Ich'], ['B', gross(bName(k.a))], ['andere', 'Jemand anderes']]; } }),

    // ---------- Monate ----------
    monate: monatFrage(je('In welchen Lebensmonaten von {k} möchtest du Elterngeld bekommen?', 'In welchen Lebensmonaten von {k} möchte {n} Elterngeld bekommen?'), function (k) { return st(k.a) ? 'Lebensmonate sind keine Kalendermonate. Der 1. Lebensmonat geht vom ' + spanne(k.a, 1) + '.' : 'Lebensmonate zählen ab der Geburt. Sie sind keine Kalendermonate.'; }),
    // Nur Hinweis (weiter: true): dieselbe Antwort noch einmal ansehen
    rueckwirkung: monatFrage(je('Möchtest du andere Lebensmonate wählen?', 'Möchte {n} andere Lebensmonate wählen?'), 'Du kannst auch einfach weitergehen.'),

    // ---------- Nach der Geburt ----------
    elternzeit: manchmal(dazu({ art: 'liste', max: 6, neu: 'Weiterer Zeitraum', text: je('Wann möchtest du Elternzeit nehmen?', 'Wann möchte {n} Elternzeit nehmen?'), hilfe: 'Elternzeit ist die Auszeit vom Job. Melde sie beim Arbeitgeber 7 Wochen vorher an, ab dem 3. Geburtstag des Kindes 13 Wochen.', felder: zeitFelder(geburt) }, zeilen('elternzeit', eg, 'elternzeitKeine', 'Keine Elternzeit')), 0.4),
    neben: mehr('neben', 'keine', { text: je('Was wirst du voraussichtlich verdienen, während du Elterngeld bekommst?', 'Was wird {n} voraussichtlich verdienen, während das Elterngeld läuft?'), hilfe: 'Es geht nur um die Art. Die Beträge kommen in eine eigene Anlage.', wahl: [['lohn', 'Lohn oder Gehalt', 'Auch Minijob oder ein privat genutzter Dienstwagen'], ['gewinn', 'Gewinn aus Selbständigkeit, Gewerbe oder Landwirtschaft', 'Auch Verluste, auch ohne Arbeit in dieser Zeit'], ['Keine', 'Nichts davon']] }),
    ersatzNach: leistung('ersatzNach', 'nachRente', 'nachAndere', 'Welche Leistungen bekommst du voraussichtlich gleichzeitig mit dem Elterngeld?', 'Welche Leistungen bekommt {n} voraussichtlich gleichzeitig mit dem Elterngeld?'),
    ausbildung: ja('ausbildung', 'Machst du eine Berufsausbildung oder Umschulung, während du Elterngeld bekommst?', 'Macht {n} eine Berufsausbildung oder Umschulung, während das Elterngeld läuft?', 'Auch eine andere berufliche Weiterbildung zählt.'),
    urlaub: ja('urlaub', 'Nimmst du voraussichtlich bezahlten Urlaub, während du Elterngeld bekommst?', 'Nimmt {n} voraussichtlich bezahlten Urlaub, während das Elterngeld läuft?', 'Auch Sonderurlaub und Bildungsurlaub zählen. Das kann das Elterngeld kürzen, frage vorher die Elterngeldstelle.'),
    urlaubZeit: { art: 'liste', max: 1, aendern: ['urlaub'], text: je('Wann nimmst du den bezahlten Urlaub?', 'Wann nimmt {n} den bezahlten Urlaub?'), hilfe: '',
      felder: { von: { art: 'datum', text: 'Von wann?' }, bis: { art: 'datum', text: 'Bis wann?' }, tage: { art: 'zahl', text: 'Wie viele Urlaubstage sind das?' }, stunden: { art: 'zahl', text: 'Wie viele Stunden pro Woche hat die Arbeit vor der Geburt umfasst?', hilfe: 'Es zählt die Stelle, bei der der Urlaub genommen wird. Zum Beispiel 38,5.' } },
      lies: function (k) { var g = (wem(k) || {}).eg || {}; return txt(g.urlaubVon) || txt(g.urlaubTage) ? [{ von: g.urlaubVon, bis: g.urlaubBis, tage: g.urlaubTage, stunden: g.urlaubStunden }] : []; }, setz: function (k, l) { var g = eg(k), o = l[0] || {}; g.urlaubVon = o.von; g.urlaubBis = o.bis; g.urlaubTage = o.tage; g.urlaubStunden = o.stunden; },
      zufall: function (k, z) { var h = plusTage(k.tag.split('-').reverse().join('.'), z.zahl(-10, 60)); return [{ von: h, bis: plusTage(h, z.zahl(1, 20)), tage: String(z.zahl(1, 14)), stunden: z.aus(['20', '38,5', '39']) }]; } }
  };
  function ohneAdresseIst(k) { var p = wem(k) || {}; return (k.x || {}).wer === 'B' ? p.anschriftUnbekannt === true : (p.jn || {}).keinWohnsitz === 'ja'; }
  function ohneAdresse(k, an) { var p = wem(k); if ((k.x || {}).wer === 'B') { if (an) p.anschriftUnbekannt = true; else delete p.anschriftUnbekannt; return; } p.jn = p.jn || {}; if (an) p.jn.keinWohnsitz = 'ja'; else if (p.jn.keinWohnsitz === 'ja') p.jn.keinWohnsitz = 'nein'; } // eine Anschrift widerlegt „kein fester Wohnsitz“
  // Freiwillig, für beide Eltern einzeln (vonHand: offen:<Kürzel>); der Bildschirm kennt hier kein wer, deshalb steht es fest im Kürzel
  function fest(w, id, q) { var kk = function (k) { return dazu(dazu({}, k), { x: { wer: w } }); }, ich = q.ich, andere = q.andere; delete q.ich; delete q.andere; q.id = id + w; q.text = function (k) { return je(ich, andere)(kk(k)); }; q.lies = q.lies ? (function (l) { return function (k) { return l(wem(kk(k)) || {}); }; })(q.lies) : function (k) { return ((wem(kk(k)) || {}).eg || {})[id]; }; var merke = q.merke; delete q.merke; q.setz = function (k, v) { eg(kk(k))[id] = v; if (merke) merke(wem(kk(k))); }; return q; }
  var freiwillig = {};
  ['A', 'B'].forEach(function (w) {
    freiwillig['vnr' + w] = fest(w, 'vnr', { art: 'text', seite: 'egPerson', ich: 'Wie ist deine Versichertennummer bei der Krankenkasse?', andere: 'Wie ist die Versichertennummer von {n} bei der Krankenkasse?', hilfe: 'Sie steht auf der Gesundheitskarte: ein Buchstabe und neun Ziffern.', lies: function (p) { return (p.eg || {}).vnr || (p.pg || {}).vnr; } });
    freiwillig['kasseOrt' + w] = fest(w, 'kasseOrt', { art: 'text', seite: 'egPerson', merke: function (p) { p.eg.kasseOrtFuer = txt(p.kasse); }, ich: 'In welchem Ort hat deine Krankenkasse ihren Sitz?', andere: 'In welchem Ort hat die Krankenkasse von {n} ihren Sitz?', hilfe: 'Der Ort steht auf Briefen der Krankenkasse.', lies: function (p) { return modul().kasseOrt(p) || undefined; } });
  });
  freiwillig.kontoB = fest('B', 'konto', { art: 'wahl', seite: 'egNachher', ich: '', andere: 'Auf welches Konto soll das Elterngeld von {n} kommen?', hilfe: '', wahl: [['anderer', 'Auf dasselbe Konto wie mein Elterngeld'], ['eigen', 'Auf ein anderes Konto', 'Die Kontonummer trägst du selbst ein']] });
  function nurAngaben(k) { return (k.x || {}).wer === 'B' && (k.a.eg || {}).wer !== 'beide'; }
  function weissSetz(k, p, feld, merker, v) { var g; if (v === 'weiss') { delete p[feld]; p.eg = p.eg || {}; p.eg[merker] = true; return; } p[feld] = v; g = p.eg; if (g) delete g[merker]; } // „Weiß ich nicht“ nimmt den alten Wert zurück: Er darf in keinem Antrag mehr stehen
  function gebVon(k) { var x = k.x || {}; return x.wer ? wem(k) : k.p || modul().kindVon(k.a) || k.a.personen[0]; }

  // Fragen zu „Stimmt das noch?“: nur schon beantwortete, je Elternteil mit wer
  var HAUS = [['egKind', ['kind', 'mehrlinge', 'frueh', 'errechnet', 'behinderung', 'aufgenommen']], ['egEltern', ['allein', 'entlastung', 'anderer', 'wer', 'kindBei', 'gesamt']], ['egMutter', ['mutterschaft', 'mutter']]], JE = [['egPerson', ['inD', 'arbeitAusland', 'nato', 'diplomat', 'betreut', 'kv', 'kindIst', 'mindest', 'max32']], ['egVorher', ['gewinn', 'vorher', 'ausklammern', 'abgaben', 'ersatz']], ['egMonate', ['monate']], ['egNachher', ['elternzeit', 'neben', 'ersatzNach', 'ausbildung', 'urlaub', 'urlaubZeit']]];
  function wechselnd(k) {
    var aus = [], pruefe = function (x) { var q = fragen[x.id], kk = dazu(dazu({}, k), { x: x, p: null, i: null }), v = q.lies(kk); if ((Array.isArray(v) ? v.length : v !== undefined && v !== '') || (q.keine && q.keine.ist(kk))) aus.push(x); };
    HAUS.forEach(function (s) { s[1].forEach(function (id) { pruefe({ id: id, seite: s[0] }); }); });
    ['A'].concat(modul().andere(k.a) && modul().brauchtB(k.a) ? ['B'] : []).forEach(function (w) { JE.forEach(function (s) { s[1].forEach(function (id) { if ((s[0] === 'egVorher' || /^(neben|ersatzNach|ausbildung)$/.test(id)) && ((wem({ a: k.a, x: { wer: w } }) || {}).eg || {}).mindest === 'ja') return; pruefe({ id: id, seite: s[0], wer: w }); }); }); });
    return aus;
  }

  // Alle gespeicherten Angaben wie im Datenblatt des Rechenteils (dort steht jede Angabe mit Namen); so tun, als wäre der Stand von heute
  function zeigt(k) {
    if (!(k.a.eg || {}).stand) return []; // noch nie bestätigt: nichts Altes da, der Bildschirm bestätigt still
    var b = JSON.parse(JSON.stringify(k.a)); modul().bestaetige(b, k.tag);
    return modul().datenblatt(b, null, k.tag).zeilen.filter(function (z) { return !/^(Hinweise|Konto)$/.test(z.gruppe); }).map(function (z) { return [z.name + (/anderer Elternteil/.test(z.gruppe) ? ' (' + bName(k.a) + ')' : ''), z.wert]; });
  }

  // ---------- Von Hand: Kürzel mit :A gelten für mich, mit :B für den anderen Elternteil ----------
  function fuer(s) { return function (rest, k) { return rest === 'B' ? s + ' (für ' + (k && k.a ? bName(k.a) : 'der andere Elternteil').replace(/^der andere/, 'den anderen') + ')' : s; }; }
  var FELD = { k_vor: 'Vorname des Kindes', k_nach: 'Nachname des Kindes', ka: 'Anschrift des Kindes', An: 'dein Name', Bn: 'Name des anderen Elternteils', Aa: 'deine Anschrift', Ba: 'Anschrift des anderen Elternteils', A_kasse: 'deine Krankenkasse', B_kasse: 'Krankenkasse des anderen Elternteils', Ab: 'dein Verhältnis zum Kind', Bb: 'Verhältnis des anderen Elternteils zum Kind', A_tel: 'deine Telefonnummer', B_tel: 'Telefonnummer des anderen Elternteils', Au: 'dein bezahlter Urlaub', Bu: 'bezahlter Urlaub des anderen Elternteils' };
  function feld(r) { return FELD[r] || FELD[r.split('_')[0]] || (/^g\d/.test(r) ? 'Angaben zu einem Geschwisterkind' : /Rente|Andere/.test(r) ? 'Art der Rente oder Leistung' : 'eine Angabe'); }
  function wert(k) { return txt((k || {}).wert) ? ' (' + txt(k.wert) + ')' : ''; } // k.wert setzt der Bildschirm ein, wenn er ihn kennt

  // ---------- Gründe: warum eine Aufteilung der Monate nicht geht ----------
  function grenze(k) { var S = modul().stufe(k.a) || 12; return { je: solo(k.a) ? S + 2 : S, beide: S + 2, ende: S + 2 }; }
  var zurueck = 'Elterngeld gibt es rückwirkend nur für die 3 Lebensmonate vor dem Lebensmonat, in dem der Antrag ankommt.';

  // Lange Auswahllisten: Das zeigt der Bildschirm zuerst, der Rest steht hinter „Weitere anzeigen“
  fragen.kindIst.oft = ['leiblich', 'adoptiv', 'ehegatte', 'Enkelkind']; fragen.vorher.oft = ['lohn', 'mini', 'midi', 'ausbildung', 'selbst', 'gewerbe']; ['ersatz', 'ersatzNach'].forEach(function (id) { fragen[id].oft = ['alg', 'kranken', 'andere:Kurzarbeitergeld', 'elterngeld', 'buergergeld']; });
  return {
    antrag: 'elterngeld', name: 'Elterngeld', kurz: 'Geld für Eltern, die nach der Geburt weniger oder gar nicht arbeiten.', modul: modul, laender: null, // Bayern und Baden-Württemberg: eigener Vordruck, hier Blatt zum Abschreiben
    seiten: {
      egStart: { titel: 'Zum Antrag', hilfe: '' }, egKind: { titel: 'Dein Kind', hilfe: '' }, egEltern: { titel: 'Die Eltern', hilfe: '' }, egPerson: { titel: 'Wohnen, Arbeit und Versicherung', hilfe: '' }, egVorher: { titel: 'Einkommen vor der Geburt', hilfe: 'Danach richtet sich, wie viel Elterngeld es gibt.' },
      egKinder: { titel: 'Weitere Kinder', hilfe: 'Mit kleinen Geschwistern gibt es möglicherweise einen Zuschlag.' }, egMutter: { titel: 'Mutterschaftsleistungen', hilfe: '' }, egMonate: { titel: 'Monate mit Elterngeld', hilfe: '' }, egNachher: { titel: 'Nach der Geburt', hilfe: '' }
    },
    fragen: fragen, freiwillig: freiwillig,
    hand: {
      unterschrift: 'Ort, Datum und Unterschrift', unterschriftB: 'Unterschrift des anderen Elternteils. Sie ist auch nötig, wenn nur du Elterngeld beantragst. Ausnahme: Du hast das Sorgerecht allein oder giltst als alleinerziehend', behoerde: 'Anschrift deiner Elterngeldstelle. Du findest sie unter familienportal.de', geburtsurkunde: 'Geburtsurkunde für das Elterngeld beilegen, im Original. Du bekommst sie beim Standesamt', nachweise: 'Die Nachweise beilegen, die im Vordruck neben deinen Antworten stehen',
      monate: 'Abschnitt 10: Die Monate passen noch nicht zusammen. Bitte mit der Elterngeldstelle klären und dann selbst ankreuzen', monateAbstimmen: 'Sprecht die Monate miteinander ab. Manches geht nur, wenn auch der andere Elternteil in den passenden Monaten Elterngeld bekommt',
      mutterschaftMonate: 'Monate mit Mutterschaftsleistungen zählen bei der Mutter als Monate mit Basiselterngeld, auch wenn sie nicht angekreuzt sind', einkommenMindern: 'Die zwei zusätzlichen Monate gibt es nur, wenn ein Elternteil in mindestens zwei Lebensmonaten weniger verdient als vorher',
      'rueckwirkung:': function (rest) { return 'Lebensmonate ' + monatListe(rest) + ' liegen zu weit zurück. ' + zurueck; },
      andererElternteil: 'Abschnitt 2.b: Angaben zum anderen Elternteil. Kannst du nichts angeben, frage bei der Elterngeldstelle nach', anschrift: 'Deine Anschrift', mehrGeschwister: 'Der Vordruck hat nur Platz für drei Geschwister. Die drei jüngsten sind eingetragen', kind18: 'Ein Kind im Haushalt ist 18. Prüfe bei Abschnitt 4.a, ob die Elterngeldstelle es mitzählt',
      datenabrufKrankenkasse: 'Abschnitt 9: Entscheide selbst, ob die Elterngeldstelle die Daten bei der Krankenkasse abrufen darf. Sonst lege die Bescheinigung der Krankenkasse bei', mehrMutterschaft: 'Abschnitt 9: Eine Leistung gibt es in zwei Zeiträumen. Eingetragen ist nur der erste', einkommensgrenzeFrueher: 'Für Kinder, die vor dem 01.04.2025 geboren sind, galt eine andere Einkommensgrenze. Frage deine Elterngeldstelle, wie viel ihr verdienen durftet', einkommensgrenze: 'Bei mehr als 175.000 Euro zu versteuerndem Einkommen gibt es kein Elterngeld. Steht der Betrag noch nicht fest, kannst du den Antrag trotzdem stellen',
      'geschlecht:': fuer('Geschlecht'), 'steuer:': fuer('Steuer-Identifikationsnummer (11 Ziffern)'), 'angabenFehlen:': fuer('Geburtsdatum oder Familienstand (hast du nicht gewusst)'), 'familienstand:': fuer('Familienstand: Für „getrennt lebend“ gibt es kein eigenes Kästchen. Bitte mit der Elterngeldstelle klären'), 'anlageWohnsitzAusland:': fuer('Zusätzlich die Anlage „Wohnsitz im Ausland“ ausfüllen'), 'anschrift:': fuer('Anschrift'),
      'anlageStaatsangehoerigkeit:': fuer('Zusätzlich die Anlage „Staatsangehörigkeit“ ausfüllen'), 'offen:': function (r, k) { return ({ vnr: 'Versichertennummer (steht auf der Gesundheitskarte)', kasseOrt: 'Ort, an dem die Krankenkasse ihren Sitz hat', konto: 'Angabe, auf welches Konto das Elterngeld kommen soll' }[r.slice(0, -1)] || 'Eine weitere Angabe') + (r.slice(-1) === 'B' ? fuer('')('B', k) : ''); }, 'anlageEinkuenfte:': fuer('Zusätzlich die Anlage „Einkünfte neben dem Elterngeld“ ausfüllen'),
      'gewinnUnter35:': fuer('Abschnitt 6.b: Lag der Gewinn im Durchschnitt unter 35 Euro im Monat, kannst du beantragen, dass er nicht zählt'), 'zeitraumVerschieben:': fuer('Abschnitt 6: Bei Selbständigkeit das Kalenderjahr eintragen, das stattdessen zählen soll'), 'monateAnrechnen:': fuer('Abschnitt 6.c: Nur ausfüllen, wenn Monate mit weniger Einkommen trotzdem zählen sollen'),
      'gewinnGeaendert:': fuer('Abschnitt 6.c: Ankreuzen, ob es im verschobenen Zeitraum Gewinn aus Selbständigkeit, Gewerbe oder Landwirtschaft gab'), 'ohneEinkuenfte:': fuer('Abschnitt 7.a: Ohne Einkommen vor der Geburt bleibt dieser Teil leer'), 'mehrElternzeit:': fuer('Abschnitt 11: Mehr als zwei Zeiträume mit Elternzeit bitte auf ein Extrablatt schreiben'), 'arbeitgeberbescheinigung:': fuer('Bescheinigung vom Arbeitgeber über die Elternzeit beilegen, falls die Elterngeldstelle sie verlangt'),
      'email:': fuer('E-Mail-Adresse (freiwillig)'), 'adresszusatz:': fuer('Adresszusatz, zum Beispiel „bei Müller“ (nur wenn nötig)'), 'weitereLeistungArt:': fuer('Bei Rente oder anderer Leistung die genaue Art prüfen. Bei mehreren die zweite in die nächste Zeile schreiben'), 'telefon:': fuer('Telefonnummer'), 'mitteilung:': fuer('Platz für eine Mitteilung an die Elterngeldstelle (nur wenn nötig)'), 'bank:': fuer('Name der Bank'),
      'partnerschaftsbonus:': fuer('Nachweis über die Arbeitszeit von 24 bis 32 Stunden pro Woche in den Monaten mit Partnerschaftsbonus'), 'mindest32Stunden:': fuer('Abschnitt 5: Mit dem Kreuz beim Mindestbetrag erklärst du auch, höchstens 32 Stunden pro Woche zu arbeiten'), 'urlaubStunden:': fuer('Abschnitt 12.d: Stunden pro Woche vor der Geburt. Das Feld ist zu klein für die ganze Zahl'), 'ausbildungsvertrag:': fuer('Ausbildungsvertrag beilegen'), 'konto:': fuer('Kontoverbindung (IBAN)'),
      'zuLang:': function (rest, k) { return 'Zu lang für das Feld, bitte klein von Hand eintragen: ' + feld(rest) + wert(k); }, 'feld:': function (rest, k) { return 'Bitte selbst eintragen: ' + feld(rest) + wert(k); }
    },
    gruende: {
      veraltet: function (k) { return (k.x || {}).id === 'stand' ? 'Deine Antworten sind aus einem früheren Monat.' : 'Durch deine Antwort zu Mutterschutz, Elterngeld und ähnlichen Gründen zählen jetzt andere Monate. Bitte antworte noch einmal.'; },
      vorGeburt: function (k) { return setzeEin('Dieser Zeitraum liegt vor der Geburt von {k}. Bitte prüfe die Tage.', k); }, mutterKlaeren: 'Hat keiner von euch beiden das Kind geboren, frage bei der Elterngeldstelle, was hier einzutragen ist. Du kannst trotzdem weitermachen.', ungeboren: 'Dieses Datum liegt in der Zukunft. Elterngeld kannst du erst nach der Geburt beantragen.', vergangen: 'Der Urlaub ist schon vorbei. Es zählt nur Urlaub ab heute. Planst du keinen mehr, wähle bei der Frage davor „Nein“.',
      andererVordruck: 'Für Kinder, die vor dem 01.04.2025 geboren oder zur Adoption aufgenommen wurden, gibt es einen anderen Vordruck. Deine Elterngeldstelle hat ihn. SoLo macht dir ein Blatt zum Abschreiben.', bisVorVon: 'Das Ende liegt vor dem Anfang. Bitte prüfe die beiden Tage.', monatUngueltig: 'Elterngeld geht nur im 1. bis 32. Lebensmonat. Bitte wähle die Monate neu.',
      pruefen: 'Elterngeld gibt es in der Regel nur, wenn das Kind im selben Haushalt lebt und selbst betreut wird. Bitte bei der Elterngeldstelle klären. Du kannst trotzdem weitermachen.',
      widerspruch: function (k) {
        var id = (k.x || {}).id, e = k.a.eg || {};
        return {
          personGewechselt: 'Auf dieser Karte steht jetzt ein anderer Vorname. Sag uns kurz, was stimmt. Bis dahin füllen wir nichts aus.',
          aufgenommen: 'Dieser Tag liegt vor der Geburt des Kindes. Bitte prüfe beide Daten.', geschwisterAufgenommen: 'Dieser Tag liegt vor der Geburt des Kindes. Bitte prüfe beide Daten.',
          frueh: 'Der errechnete Termin liegt weniger als 6 Wochen nach der Geburt. Bei „Ja“ fragen wir den Termin noch einmal.', mehrlinge: 'Im Haushalt stehen mehr Kinder mit diesem Geburtsdatum.', mutterschaft: 'Du hast „Keine“ und zugleich eine Leistung angegeben.',
          allein: e.entlastung === 'nein' ? 'Der erste Punkt gilt nur mit Steuerklasse II oder Anspruch auf den Entlastungsbetrag.' : 'Der erste Punkt gilt nur, wenn keine Partnerin, kein Partner und auch nicht der andere Elternteil bei dir wohnt.',
          anderer: 'In deinem Haushalt ist keine Partnerin und kein Partner eingetragen. Trage die Person zuerst im Haushalt ein oder ändere die Antwort.', wer: 'Beide zusammen geht nur mit Angaben zum anderen Elternteil und nicht, wenn du als alleinerziehend giltst.',
          max32: 'Wer mehr als 32 Stunden pro Woche arbeitet, bekommt in dieser Zeit in der Regel kein Elterngeld.', ehe: 'Bei euch beiden steht ein verschiedener Familienstand. Prüfe diese Antwort und den Familienstand.', gewinn: 'Diese Antwort passt nicht zu der Auswahl, womit Geld verdient wurde. Selbständigkeit, Gewerbe und Landwirtschaft gehören zu „Ja“.'
        }[id] || 'Diese Antwort passt nicht zu einer anderen.';
      },
      hinweis: function (k) { return 'Lebensmonate ' + monatListe((k.x || {}).monate) + ' liegen zu weit zurück. ' + zurueck; },
      rueckwirkung: function (k) { var r = (modul().pruefeMonate(k.a, k.tag).rueckwirkung || {})[(k.x || {}).wer]; return (r ? 'Lebensmonate ' + monatListe(r) + ' liegen zu weit zurück. ' : '') + zurueck + ' Es müssen mindestens 2 Monate übrig bleiben.'; },
      klaeren: 'Ob diese Aufteilung geht, hängt vom Einzelfall ab. Bitte bei der Elterngeldstelle klären. Du kannst trotzdem weitermachen.',
      doppelt: 'Ein Lebensmonat ist doppelt gewählt. In jedem Monat geht nur eine Art von Elterngeld.', mindestens2: 'Wer Elterngeld beantragt, muss es für mindestens 2 Lebensmonate nehmen.',
      basisZuSpaet: function (k) { return 'Basiselterngeld gibt es nur bis zum ' + grenze(k).ende + '. Lebensmonat. Danach gehen nur ElterngeldPlus und Partnerschaftsbonus.'; },
      mutterschaftAnkreuzen: 'Es müssen mindestens 2 Monate sein. Wähle auch die Monate mit Mutterschaftsleistungen als Basiselterngeld, sie zählen bei der Mutter mit.', mutterschaft: 'In Monaten mit Mutterschaftsleistungen geht für die Mutter nur Basiselterngeld.',
      bonusAnzahl: 'Den Partnerschaftsbonus gibt es nur für 2, 3 oder 4 Lebensmonate.', bonusFolge: 'Die Monate mit Partnerschaftsbonus müssen direkt aufeinander folgen.', bonusAllein: 'Den Partnerschaftsbonus können nur beide Eltern zusammen nehmen. Allein geht er nur, wenn du als alleinerziehend giltst.', bonusGleichzeitig: 'Beide Eltern müssen den Partnerschaftsbonus in genau denselben Lebensmonaten nehmen.',
      luecke: function (k) { var n = grenze(k).ende; return 'Nach dem ' + n + '. Lebensmonat ist keine Pause erlaubt. Ab dem ' + (n + 1) + '. Monat ' + ((k.a.eg || {}).wer === 'beide' ? 'muss in jedem Monat mindestens einer von euch Elterngeld bekommen.' : 'musst du in jedem Monat Elterngeld bekommen, bis du aufhörst.'); },
      mengePlus: function (k) { return 'Das sind zu viele Monate. Eine Person bekommt höchstens ' + grenze(k).je + ' Monate Basiselterngeld. 2 Monate ElterngeldPlus zählen wie 1 Monat Basiselterngeld.'; },
      basisJe: function (k) { return 'Das sind zu viele Monate. Eine Person bekommt höchstens ' + grenze(k).je + ' Monate Basiselterngeld.'; },
      gemeinsam: function (k) { return 'Zusammen sind es zu viele Monate. Für beide Eltern gibt es höchstens ' + grenze(k).beide + ' Monate Basiselterngeld. 2 Monate ElterngeldPlus zählen wie 1 Monat Basiselterngeld.'; },
      gleichzeitig: 'Gleichzeitig könnt ihr nur in einem Lebensmonat Basiselterngeld bekommen, und nur in den ersten 12 Lebensmonaten.', alter8: 'Elterngeld gibt es nach einer Adoption nur bis zum 8. Geburtstag des Kindes.'
    },
    lauf: function (a) { A().kennungen(a); modul().aufraeumen(a); } // Das Kind wird über seine Kennung gewählt. Anderes Kind, anderer Elternteil: alte Antworten weg
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenElterngeld;
