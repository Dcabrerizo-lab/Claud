// Haushaltsakte → Check: Der Haushalt wird nur einmal erfasst (Auftrag 25.12.2026). Gegenrichtung zu Akte.ausCheck (Check → Akte).
// Reiner Rechenteil: kein DOM, kein Speicher, ändert weder Akte noch Check. Anzeige und Bestätigung bindet der Arbeitsplatz am PC an.
//
//   ableiten(akte, tag)                  → { feld: Ableitung }
//   unterschiede(check, akte, tag, o)    → [{ feld, titel, art, imCheck, inAkte, grund, hinweis, frage, vorgewaehlt, nurMit, imFeld, setzt, kennung }], in der Reihenfolge von TITEL, danach THEMEN
//     art: 'leer' (im Check steht nichts) | 'widerspruch' (beide Werte zeigen, nicht vorgewählt) | 'unklar' (die Akte meint vielleicht etwas anderes, grund sagt was)
//          | 'hinweis' (der Check fragt danach anders; im Check steht nichts dazu oder erkennbar etwas anderes). 'unklar' und 'hinweis' trägt nur die Person selbst im Check ein
//     vorgewaehlt: Haken schon gesetzt; nur bei 'leer' und nur, wenn die Akte dasselbe meint. Sonst steht in hinweis die Frage, die vorher zu klären ist (Klasse 10, 13. Woche, Strom)
//     nurMit: zeigt sich nur, wenn auch dieses Feld übernommen wird (zweites Einkommen und Geburtsjahr hängen an der Zahl der Erwachsenen)
//     o (freiwillig): { begonnen: false = der Check ist noch leer, beantwortet: [Felder, die im Check ausdrücklich beantwortet sind], offen: [Felder, deren Frage noch offen ist], entschieden (Merker), alle: true = Arbeit ja/nein auch neben einem Unterschied beim Einkommen nennen }
//   anwenden(check, liste, antworten)    → { check (neue Kopie), uebernommen: [feld], offen: [Eintrag], nachfragen, plzNeu }
//     NICHTS wird still eingetragen (Entscheidung Leitung 25.12.2026): nur, was mit antworten[feld] === 'akte' bestätigt ist.
//     nachfragen: ['miete'] = Wohnart hat gewechselt oder ist Eigentum ohne Kosten: im Check eintragen; ['babMehr'] = du bist in Ausbildung oder Studium: Ausbildung im Betrieb? bei den Eltern?
//     plzNeu: Postleitzahl geändert → Ort und Mietenstufe neu bestimmen (macht die App), dann neu rechnen
//   inAkte(akte, eintrag, check, tag)    → Gegenrichtung bei 'widerspruch': der Wert aus dem Check stimmt. { akte: geänderte Kopie } nur, wenn der Check genau dieselbe Angabe hat (Miete als ein Betrag, eine Einnahme, Wohnart,
//     warmes Wasser) und danach wirklich kein Unterschied mehr da ist; sonst (oder dazu, wenn danach etwas fehlt) { frage: { ids: [Kennungen der Frage im Antrag], person: Nummer oder null, seite: Seite im Jobcenter-Antrag } } (Check ist gröber, z. B. Miete in drei Teilen)
//   entscheide(entschieden, liste, antworten) → neuer Merker { feld: kennung }: „Check behalten“, Abgewähltes und gesehene Hinweise kommen nicht wieder, bis sich eine Angabe ändert
//   gesehenVon(liste), neues(liste, gesehen) → Merker { feld: kennung } der gezeigten Liste und ob seitdem etwas Neues oder Geändertes dabei ist (fällt nur etwas weg: nein)
//   abdruckVon(liste)                    → Kennung der ganzen Liste
//
// Regeln: (1) Nur dieselbe Tatsache. (2) Aus der Akte zählt nur, was die Person dort bestätigt oder selbst eingegeben hat, nie eine Vorbelegung. (3) Offen bleibt offen, nie geraten, nie ein stilles „nein“.
//  - Geburtsjahr: Der Check fragt nach der ältesten erwachsenen Person. Fehlt ein Geburtsdatum, wird nichts vorgeschlagen.
//  - Miete: Der Check meint die ganze Miete mit Nebenkosten und Heizung. Aus Einzelbeträgen nur, wenn alle drei da sind; Kaltmiete oder Miete ohne Heizung nie. Alte Wohnung oder Mitbewohner: selbst ansehen.
//  - Einkommen: Die Akte fragt den Betrag vor Abzügen (p.brutto) → nur in das Brutto-Feld. Ein altes Netto im Check passt dann nicht mehr und wird geleert. Nur monatliche Beträge; Einmaliges und Jahresbeträge nie.
//  - Kinder: nur wer hier lebt; ab 18 nur mit Schule, Ausbildung oder Studium (so fragt der Check); alle Zahlen zusammen oder gar nicht. Andere Personen in der Wohnung sind keine Erwachsenen im Sinn des Checks (hhAndere).
//  - Welche Angabe des Checks wie behandelt wird, steht vollständig in FELDER; ein neues Feld ohne Entscheidung macht test/test-akte-check.js rot.
/* global Akte, WohngeldAntrag, Rules */
/* exported AkteCheck */
var AkteCheck = (function () {
  'use strict';
  var node = typeof module !== 'undefined' && typeof require === 'function';
  var A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var WG = function () { return typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : node ? require('./wohngeld-antrag.js') : null; };
  var R = function () { return typeof Rules !== 'undefined' ? Rules : node ? require('./rules.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, leer = function (v) { return v == null || v === ''; };
  var r2 = function (x) { return Math.round(x * 100) / 100; };
  function geld(v) { var t = A().betrag(v); return t ? r2(Number(t.replace(/\./g, '').replace(',', '.'))) : null; }
  function zahl(v) { if (leer(v)) return null; var x = Number(String(v).replace(',', '.')); return isFinite(x) ? x : null; }

  var TITEL = { erwachsene: 'Du und Partnerin oder Partner', kinder: 'Kinder im Haushalt', andere: 'Weitere Erwachsene in der Wohnung', gebJahr: 'Geburtsjahr der ältesten erwachsenen Person', plz: 'Postleitzahl', wohnart: 'Wohnung', miete: 'Miete mit Nebenkosten und Heizung', warmwasser: 'Warmes Wasser',
    einkommen1: 'Dein Einkommen', einkommen2: 'Einkommen der zweiten Person', unterhalt: 'Unterhalt für die Kinder', schwanger: 'Schwangerschaft', ausbildung: 'Schule, Ausbildung oder Studium', arbeit1: 'Deine Arbeit bei einem Arbeitgeber', arbeit2: 'Arbeit der zweiten Person bei einem Arbeitgeber' };
  var GRUND = { heizung: 'Im Antrag steht die Miete, aber nicht sicher mit Heizung.', dabei: 'In dieser Miete steckt noch etwas anderes, zum Beispiel Strom oder eine Garage.', alt: 'Die Miete im Antrag gilt vielleicht für eine andere Wohnung.', wg: 'In der Wohnung leben noch andere Personen. Im Check zählt nur euer Anteil an der Miete.', sonst: 'Zur Miete kommen noch andere Kosten für die Wohnung.',
    zwei: 'In den Anträgen stehen verschiedene Mieten.', mehrere: 'Im Antrag stehen mehrere Einnahmen.', zeitraum: 'Der Betrag im Antrag gilt nicht für einen Monat.', art: 'Diese Einnahme gibt es im Check so nicht.', netto: 'Im Antrag steht der Betrag vor Abzügen, im Check zählt der ausgezahlte Betrag.',
    dritte: 'Ein Teil der Wohnkosten geht direkt an andere, zum Beispiel für Müll oder Wasser.', fuerWen: 'Es ist nicht klar, ob dieser Unterhalt für dich selbst oder für die Kinder ist.', keins: 'Im Antrag steht dieses Einkommen nicht.', niemand: 'Im Antrag steht niemand sonst in der Wohnung.', minder: 'In der Wohnung lebt vielleicht noch ein Kind, das nicht als dein Kind eingetragen ist.', aelter: 'Eine andere erwachsene Person in der Wohnung ist vielleicht älter.',
    alter: 'Bei einem Kind fehlt das Geburtsdatum.', ab18: 'Ein Kind ab 18 zählt im Check nur in Schule, Ausbildung oder Studium.', ab25: 'Ein Kind ist 25 oder älter.', wechsel: 'Ein Kind lebt nur einen Teil der Zeit hier.', verwandt: 'Es fehlt noch, ob ihr verwandt seid.', teil: 'Bei einem Kind fehlen die Einnahmen noch.', keineMiete: 'Im Antrag stehen keine Kosten für das Wohnen.',
    zusammen: 'Im Antrag steht, dass du verheiratet oder verpartnert bist, aber keine zweite Person. Lebt ihr zusammen?', mitbewohner: 'Im Antrag steht, dass in der Wohnung noch jemand lebt. Wer das ist, steht dort nicht.', gemischt: 'In der Wohnung leben Verwandte und andere Personen. Der Check kennt nur eine Antwort.', betragNull: 'Im Antrag steht bei dieser Einnahme 0 Euro.',
    kindLernt: 'Ein Kind geht zur Schule, studiert oder macht eine Ausbildung. Im Check ist wichtig, ob es eine Ausbildung im Betrieb ist.', partnerLernt: 'Im Antrag ist deine Partnerin oder dein Partner in Schule, Ausbildung oder Studium. Der Check fragt nur nach dir und den Kindern.', mehrereLernen: 'Im Antrag sind mehrere Personen in Schule, Ausbildung oder Studium. Der Check kennt nur eine Antwort.', niemandLernt: 'Im Antrag steht: nicht in Schule, Ausbildung oder Studium.', niemandSchwanger: 'Im Antrag hat eine Person „nicht schwanger“ angegeben.' };

  // ---------- Hat die Person das in der Akte selbst beantwortet? ----------
  // gefragt[Antrag] = [{ id, seite, person (Kennung) … }] aus dem Fragen-Bildschirm; gesehen[seite] = mit „Weiter“ bestätigt (src/akte.js)
  function bewusst(a, ids, seite, person, tag) {
    var g = a.gefragt || {}; if (Object.keys(g).some(function (k) { return (g[k] || []).some(function (x) { return x && ids.indexOf(x.id) >= 0 && (leer(x.person) || !person || x.person === person); }); })) return true;
    return [].concat(seite || []).some(function (s) { return A().bestaetigt(a, s, tag); }); // seite: auch die Namen im Jobcenter-Antrag (src/antragsweg.js SEITEN)
  }
  // Lebt nicht hier: egal in welchem Antrag das steht (Kindergeld, Kinderzuschlag, Jobcenter)
  function woanders(p) { return p.rolle === 'kindAussen' || p.lebtWoanders === true || (p.rolle === 'kind' && ((p.kg || {}).beiMir === 'nein' || p.kindergeld === 'aussen' || (p.kiz || {}).status === 'nein')); }
  function teilzeit(p) { var k = p.kiz || {}; return (p.jn || {}).wechselmodell === 'ja' || k.status === 'zeitweise' || k.status === 'anders' || k.staendig === 'nein'; }
  // In der Wohnung lebt jemand, der in der Akte nicht als Person steht (Wohngeld „nicht im Haushalt“, Vorfrage der Anträge, Zahl der Bewohner)
  function nochJemand(a) { var da = (a.personen || []).filter(function (p) { return !woanders(p); }); return (Number(a.personenWohnung) || 0) > da.filter(function (p) { return p.rolle !== 'kind' || !teilzeit(p); }).length || ((a.andereDa === true || (a.wg || {}).nichtHaushalt === 'ja') && !da.some(function (p) { return p.rolle === 'andere'; })); }
  // Fingerabdruck der Rohangaben: Jede Änderung (Betrag, Zeitraum, Geburtsdatum, Anschrift) macht eine frühere Entscheidung ungültig, auch wenn der abgeleitete Wert gleich oder leer bleibt
  function abdruck(o) { var t = JSON.stringify(o), a = 5381, b = 52711; for (var i = 0; i < t.length; i++) { a = (a * 33 ^ t.charCodeAt(i)) >>> 0; b = (b * 31 + t.charCodeAt(i)) >>> 0; } return a.toString(36) + b.toString(36); }
  function roh(a, f) {
    var pp = a.personen || [], leute = pp.map(function (p) { return [p.id, p.rolle, p.geb, p.lebtWoanders, p.kg && p.kg.beiMir, p.kindergeld, p.kiz && [p.kiz.status, p.kiz.staendig], p.wgVerwandt, (p.jn || {}).wechselmodell, (p.jn || {}).schueler, p.erwerb]; }), ich = pp[0] || {}, gilt = A().wohnungGilt(a), ort = gilt ? 'gilt' : [ich.str, ich.nr, ich.plz, ich.ort, (ich.jn || {}).keinWohnsitz, ich.imAusland]; // Tippfehler in der Straße ändert nichts, eine andere Wohnung schon
    if (/^einkommen/.test(f)) return pp.filter(function (p) { return f === 'einkommen1' ? p === ich : p.rolle === 'partner'; }).map(function (p) { return [p.brutto, p.bruttoKeine]; }).concat([leute.length]); if (f === 'unterhalt') return pp.map(function (p) { return p.rolle === 'kind' ? [p.id, p.brutto, p.bruttoKeine] : 0; });
    if (/^arbeit/.test(f)) return pp.filter(function (p) { return f === 'arbeit1' ? p === ich : p.rolle === 'partner'; }).map(function (p) { return p.arbeit; }); if (f === 'schwanger') return pp.map(function (p) { return [p.id, (p.jn || {}).schwanger]; }); if (f === 'plz') return [ich.plz, (ich.jn || {}).keinWohnsitz, ich.imAusland]; if (f === 'wohnart' || f === 'warmwasser') return [a[f === 'wohnart' ? 'wohnen' : f], ort];
    if (f === 'miete') return [ort, leute.length, a.wohnen, a.pauschal, a.pauschalmiete, a.grundmiete, a.nebenkosten, a.heizkosten, a.sonstigeKosten, a.sonstigerBetrag, a.personenWohnung, a.wg && [a.wg.gesamtmiete, a.wg.enthalten, a.wg.schonDa, a.wg.wohnung]];
    if (f === 'ausbildung') return pp.map(function (p) { return [p.id, p.rolle, p.geb, woanders(p), (p.jn || {}).schueler, p.erwerb === 'az', zeilen(p).map(function (x) { return x.art; }), p.bruttoKeine]; });
    // Wer hier lebt: nur Rolle, Geburtsdatum, lebt hier. Arbeit oder Schule ändern daran nichts, sonst fragte SoLo dasselbe noch einmal
    var kern = pp.map(function (p) { return [p.id, p.rolle, p.geb, woanders(p)]; }); if (f === 'erwachsene') return [kern.map(function (x) { return [x[0], x[1], x[3]]; }), ich.familienstand]; if (f === 'gebJahr') return kern;
    if (f === 'andere') return [kern, pp.map(function (p) { return p.wgVerwandt; }), nochJemand(a)];
    return pp.map(function (p) { return p.rolle === 'kind' || p.rolle === 'kindAussen' ? [p.id, p.rolle, p.geb, woanders(p), teilzeit(p), (p.jn || {}).schueler, p.erwerb === 'az'] : [p.id, p.rolle, p.rolle === 'andere' ? p.geb : 0]; });
  }
  // klaeren: vorher zu beantwortende Frage → nicht vorgewählt
  function gut(wert, setzt, quelle, hinweis, klaeren) { return { wert: wert, setzt: setzt, sicher: true, klaeren: !!klaeren, hinweis: klaeren || hinweis || '', quelle: quelle }; }
  function unklar(grund, wert, quelle) { return { wert: wert === undefined ? null : wert, setzt: null, sicher: false, grund: grund, quelle: quelle }; }

  // ---------- Haushalt ----------
  function haushalt(a, tag, aus) {
    var pp = a.personen || []; if (!pp.length || !A().bestaetigt(a, 'haushalt', tag)) return;
    var hier = pp.filter(function (p) { return !woanders(p); }), n = hier.some(function (p) { return p.rolle === 'partner'; }) ? 2 : 1, q = { seite: 'haushalt' };
    // Verheiratet, aber keine Partnerin und kein Partner in der Akte: vielleicht vergessen
    var paar = n === 1 && /^(verheiratet|eingetragen)$/.test(pp[0].familienstand || '') && !pp.some(function (p) { return p.rolle === 'partner'; }); aus.erwachsene = paar ? unklar('zusammen', null, q) : gut(n, { adults: n }, q);
    var andere = hier.filter(function (p) { return p.rolle === 'andere'; }), alt2 = andere.map(function (p) { return A().alter(p.geb, tag); }), kinder = hier.filter(function (p) { return p.rolle === 'kind'; }), al = kinder.map(function (p) { return A().alter(p.geb, tag); }), ab18 = kinder.filter(function (p, i) { return al[i] !== null && al[i] >= 18; });
    var lernt = function (p) { return (p.jn || {}).schueler === 'ja' && (p._auto || {}).schueler !== 'ja' ? true : p.erwerb === 'az'; };
    var z = function (von, bis) { return al.filter(function (x) { return x !== null && x >= von && x < bis; }).length; };
    if (al.indexOf(null) >= 0) aus.kinder = unklar('alter', null, q);
    else if (z(25, 200)) aus.kinder = unklar('ab25', null, q);
    else if (!ab18.every(lernt)) aus.kinder = unklar('ab18', null, q);
    else if (kinder.some(teilzeit)) aus.kinder = unklar('wechsel', null, q);
    else if (alt2.some(function (x) { return x === null || x < 18; })) aus.kinder = unklar('minder', null, q); // „Wie viele Kinder unter 18 leben bei dir?“ könnte das Enkelkind meinen
    else { var w = { kids: z(0, 18), kidsU6: z(0, 6), kids14: z(14, 18), young: z(18, 25), kinder12: z(12, 18) > 0 }; aus.kinder = gut(w, Object.assign({ kidsAlter: true }, w), q); }
    // Der Check fragt nur nach weiteren Erwachsenen; Minderjährige zählen dort nicht
    var gross = andere.filter(function (p, i) { return alt2[i] === null || alt2[i] >= 18; }), fremd = gross.map(function (p) { return p.wgVerwandt || ''; });
    if (gross.length) aus.andere = alt2.indexOf(null) >= 0 || (aus.kinder.grund && /^(ab18|ab25|alter)$/.test(aus.kinder.grund)) ? unklar('verwandt', null, q) : // auch ein erwachsenes Kind ist hier „Verwandte“
      fremd.length > 1 && fremd.indexOf('') >= 0 ? unklar('verwandt', null, q) : fremd.indexOf('nein') >= 0 && fremd.some(function (x) { return x && x !== 'nein'; }) || (nochJemand(a) || (a.wg || {}).nichtHaushalt === 'ja') && fremd.some(function (x) { return x !== 'nein'; }) ? unklar('gemischt', null, q) :
      fremd.some(function (x) { return /^(eltern|partnereltern|grosseltern|enkel|geschwister|nah)$/.test(x); }) ? gut('verwandte', { hhAndere: 'verwandte' }, q) : fremd.every(function (x) { return x === 'nein'; }) ? nochJemand(a) && (a.wg || {}).nichtHaushalt !== 'ja' ? unklar('mitbewohner', null, q) : gut('wg', { hhAndere: 'wg' }, q) : unklar('verwandt', null, q);
    if (!gross.length && nochJemand(a)) aus.andere = unklar('mitbewohner', null, q); else if (!gross.length) aus.andere = { niemand: true, wert: '', setzt: null, sicher: false, grund: 'niemand', quelle: q };
    // Älteste erwachsene Person: nur, wenn von dir und Partnerin oder Partner das Geburtsdatum da ist
    var er = hier.filter(function (p) { return p.rolle === 'ich' || p.rolle === 'partner'; }), jahre = er.map(function (p) { var g = A().datum(p.geb); return g ? Number(g.slice(6)) : null; }), j = jahre.indexOf(null) >= 0 ? null : Math.min.apply(null, jahre);
    if (j !== null && !paar) aus.gebJahr = (nochJemand(a) && ((a.wg || {}).nichtHaushalt !== 'ja' || a.andereDa === true)) || gross.some(function (p) { var g = A().datum(p.geb); return !g || Number(g.slice(6)) < j; }) ? unklar('aelter', null, q) : gut(j, { gebJahr: j }, q);
    // „Ist jemand im Haushalt schwanger (ab der 13. Woche)?“ Die Akte fragt ohne die Woche, darum mit Hinweis. „Nein“ nur, wenn alle ab 12 Jahren „nein“ gesagt haben
    var sw = hier.filter(function (p) { var x = A().alter(p.geb, tag); return x === null || x >= 12; }).map(function (p) { return bewusst(a, ['schwanger'], 'lage', p.id, tag) ? (p.jn || {}).schwanger : ''; });
    if (sw.indexOf('ja') >= 0) aus.schwanger = gut(true, { schwanger: true }, { seite: 'lage' }, '', 'Ist es schon die 13. Woche oder später?'); else if (sw.every(function (x) { return x === 'nein'; })) aus.schwanger = gut(false, { schwanger: false }, { seite: 'lage' }); else if (sw[0] === 'nein' || sw.indexOf('nein') > 0) aus.schwanger = { niemand: true, wert: null, setzt: null, sicher: false, grund: 'niemandSchwanger', quelle: { seite: 'lage' } };
  }

  // „Ist jemand im Haushalt in Ausbildung oder Studium?“ (Schule ab Klasse 10). Die Akte fragt Schule, Studium und Ausbildung in einem. Lehre im Betrieb wird bezahlt: ohne Lohn also Schule oder Studium
  function ausbildung(a, tag, aus) {
    var hier = (a.personen || []).filter(function (p) { return !woanders(p) && p.rolle !== 'andere'; }), q = { seite: 'lage' }, jung = false;
    var lernt = hier.filter(function (p) { var x = A().alter(p.geb, tag); if (p.rolle === 'kind' && x !== null && x < 15) return false; var j = ((p.jn || {}).schueler === 'ja' && (p._auto || {}).schueler !== 'ja') || p.erwerb === 'az'; if (j && p.rolle === 'kind' && (x === null || x < 18)) jung = true; return j; });
    var k = lernt.filter(function (p) { return p.rolle === 'kind'; }), art = k.map(function (p) { var l = zeilen(p).map(function (x) { return txt(x.art); }); return l.indexOf('Ausbildungsvergütung') >= 0 ? 'kindBetrieb' : p.bruttoKeine === true || (l.length && l.indexOf('Lohn') < 0 && l.indexOf('') < 0) ? 'kind' : ''; });
    if (!lernt.length) { var nicht = function (p) { var x = A().alter(p.geb, tag); return (x !== null && x < 15 && p.rolle === 'kind') || (p.jn || {}).schueler === 'nein' || /^(an|be|se|re|al)$/.test(p.erwerb || ''); }, ki = hier.filter(function (p) { return p.rolle === 'kind'; });
      var kIch = nicht(a.personen[0]), kKind = ki.length > 0 && ki.every(nicht); if (kIch || kKind) aus.ausbildung = { niemand: true, keinIch: kIch, keinKind: kKind, wert: '', setzt: null, sicher: false, grund: 'niemandLernt', quelle: q }; return; }
    if (lernt.length > k.length + (lernt[0] === a.personen[0] ? 1 : 0)) aus.ausbildung = unklar(lernt.length > 1 ? 'mehrereLernen' : 'partnerLernt', null, q);
    else if (lernt[0] === a.personen[0]) aus.ausbildung = k.length ? unklar('mehrereLernen', null, q) : gut('ich', { ausbildung: 'ich' }, q, '', 'Bist du in Klasse 10 oder höher, im Studium oder in Ausbildung?');
    else aus.ausbildung = art.indexOf('') >= 0 || art.some(function (x) { return x !== art[0]; }) ? unklar(k.length > 1 && art.indexOf('') < 0 ? 'mehrereLernen' : 'kindLernt', null, q) : gut(art[0], { ausbildung: art[0] }, q, '', jung && art[0] === 'kind' ? 'Ist dein Kind in Klasse 10 oder höher?' : art[0] === 'kind' ? 'Ist es noch in Schule oder Studium?' : 'Ist es eine Ausbildung im Betrieb?');
    if (jung && !aus.ausbildung.hinweis) aus.ausbildung.hinweis = 'Schule zählt im Check erst ab Klasse 10.';
  }

  // ---------- Wohnung ----------
  function mieten(a, tag, kinder) {
    var l = [], q = { seite: 'miete' }, pp = a.personen || [], g = function (k) { return geld(a[k]); }, w = a.wg || {}, e = w.enthalten || {}, voll = null;
    if (a.wohnen === 'miete' && a.pauschal === 'ja') voll = g('pauschalmiete');
    else if (a.wohnen === 'miete' && a.pauschal === 'nein' && g('grundmiete') !== null && g('nebenkosten') !== null && g('heizkosten') !== null) voll = r2(g('grundmiete') + g('nebenkosten') + g('heizkosten'));
    if (voll !== null) l.push(!A().wohnungGilt(a) ? unklar('alt', null, q) : a.sonstigeKosten === 'ja' ? unklar('sonst', voll, q) : gut(voll, { miete: voll }, q, '', a.pauschal === 'ja' ? 'Ist der Betrag ohne Strom?' : '')); // ein Betrag „mit allen Kosten“ kann auch Strom meinen
    var ge = geld(w.gesamtmiete); q = { seite: 'wgMiete' };
    if (ge !== null) {
      var da = function (k) { return (e[k] || {}).da; };
      l.push(WG().wohnungAb(a) || WG().einzugOffen(a) || w.schonDa === 'nein' ? unklar('alt', null, q) : da('heizung') !== 'ja' ? unklar('heizung', ge, q) : ['strom', 'garage', 'service'].some(function (k) { return da(k) !== 'nein'; }) ? unklar('dabei', ge, q) : da('anDritte') !== 'nein' ? unklar('dritte', ge, q) : gut(ge, { miete: ge }, q));
    }
    var mit = nochJemand(a) || Math.max(Number(a.personenWohnung) || 0, pp.filter(function (p) { return !woanders(p); }).length) > pp.filter(function (p) { return !woanders(p) && p.rolle !== 'andere'; }).length || (!!kinder && /^(ab18|ab25|alter)$/.test(kinder.grund || '')); // auch ein erwachsenes Kind zahlt vielleicht einen Teil
    return l.map(function (x) { return x.sicher && mit ? unklar('wg', x.wert, x.quelle) : x; });
  }
  function wohnung(a, tag, aus) {
    var ich = (a.personen || [])[0] || {}, z = A().plz(ich.plz);
    if (z && (ich.jn || {}).keinWohnsitz !== 'ja' && ich.imAusland !== 'ja' && bewusst(a, ['plz', 'anschrift', 'str', 'ort'], ['person', 'adresse'], '', tag)) aus.plz = gut(z, { plz: z }, { seite: 'person' });
    var selbst = bewusst(a, ['wohnen'], 'wohnen', '', tag) && A().wohnungGilt(a);
    if (selbst && /^(miete|eigentum)$/.test(a.wohnen)) aus.wohnart = gut(a.wohnen, { wohnart: a.wohnen === 'eigentum' ? 'eigentum' : '' }, { seite: 'wohnen' });
    var l = a.wohnen === 'eigentum' ? [] : mieten(a, tag, aus.kinder), s = l.filter(function (x) { return x.sicher; });
    if (s.length === 2 && Math.abs(s[0].wert - s[1].wert) >= 0.01) aus.miete = unklar('zwei', null, s[0].quelle); else if (l.length) aus.miete = s[0] || l[0];
    else if (selbst && a.wohnen === 'keine') aus.miete = unklar('keineMiete', 0, { seite: 'wohnen' });
    if (/^(zentral|dezentral)$/.test(a.warmwasser) && bewusst(a, ['warmwasser'], ['heizung', 'wohnen'], '', tag) && A().wohnungGilt(a)) aus.warmwasser = gut(a.warmwasser === 'dezentral', { warmwasser: a.warmwasser === 'dezentral' }, { seite: 'heizung' });
  }

  // ---------- Einkommen ----------
  // Art in der Akte → [Art im Check, Feld]. Lohn, Rente, Gewinn: Betrag vor Abzügen; Arbeitslosengeld, Elterngeld, Unterhalt: laut Bescheid, davon geht nichts ab
  var ART = { Lohn: ['lohn', 'Brutto'], Rente: ['rente', 'Brutto'], 'Selbständige Arbeit': ['selbst', 'Brutto'], Arbeitslosengeld: ['alg', 'Netto'], Elterngeld: ['eg', 'Netto'], Unterhalt: ['unt', 'Netto'], Krankengeld: ['kg', ''] };
  // Zählt im Check nicht als eigenes Einkommen der Person oder steht dort an anderer Stelle
  var NEBENBEI = /^(Zinsen und Dividenden|Sachleistungen)$/, ANDERSWO = /^(Unterhaltsvorschuss|Kindergeld|Wohngeld|Kinderzuschlag|Grundsicherungsgeld|Sozialhilfe|Weihnachts- oder Urlaubsgeld|Zinsen und Dividenden|Sachleistungen)$/;
  function zeilen(p) { return (Array.isArray(p.brutto) ? p.brutto : []).filter(function (x) { return x && (txt(x.art) || txt(x.betrag)); }); }
  function einkommen(a, i, nr, aus) {
    var p = (a.personen || [])[i]; if (!p) return; var l = zeilen(p), q = { seite: 'brutto', person: i }, f = 'einkommen' + nr, e = 'ek' + nr, s = {};
    if (!l.length) { if (p.bruttoKeine === true) { s[e + 'Art'] = 'ohne'; s[e + 'Brutto'] = ''; s[e + 'Netto'] = ''; aus[f] = gut({ art: 'ohne', betrag: 0 }, s, q); } return; }
    if (p.bruttoKeine === true) return; // widerspricht sich in der Akte: dort klären
    var extra = l.some(function (x) { return /^Weihnachts/.test(txt(x.art)); }), neben = l.filter(function (x) { return NEBENBEI.test(txt(x.art)); }).map(function (x) { return txt(x.art); }), voll = l; l = l.filter(function (x) { return !ANDERSWO.test(txt(x.art)) && x.turnus !== 'einmal'; });
    if (!l.length) { if (voll.every(function (x) { return txt(x.art) && geld(x.betrag) !== null; })) aus[f] = { niemand: true, wert: null, setzt: null, sicher: false, grund: 'keins', quelle: q }; return; } // nur Geld, das im Check woanders steht: meldet sich, wenn dort Lohn steht
    var x = l[0], art = ART[txt(x.art)], b = geld(WG().betragVon(x, true)), t = WG().turnusVon(x, true); if (l.some(function (y) { return !txt(y.art) || geld(WG().betragVon(y, true)) === null; })) return; // noch nicht fertig
    if (l.length > 1) { aus[f] = unklar('mehrere', null, q); return; } if (!art) { aus[f] = unklar('art', null, q); return; }
    if (t !== 'monat') { aus[f] = unklar('zeitraum', null, q); return; } if (!art[1]) { aus[f] = unklar('netto', { art: art[0], betrag: b }, q); return; }
    s[e + 'Art'] = art[0]; s[e + 'Brutto'] = ''; s[e + 'Netto'] = ''; s[e + art[1]] = b; 
    if (b <= 0) { aus[f] = unklar('betragNull', { art: art[0], betrag: 0 }, q); return; } if (art[0] === 'unt' && a.personen.some(function (y) { return y.rolle === 'kind'; })) { aus[f] = unklar('fuerWen', { art: 'unt', betrag: b }, q); return; }
    aus[f] = gut({ art: art[0], betrag: b }, s, q); if (neben.length) aus[f].hinweis = 'Im Antrag stehen auch: ' + neben.filter(function (n, k) { return neben.indexOf(n) === k; }).join(', ') + '. Danach fragt der Check nicht. Beim Amt kann das zählen.'; if (extra) aus[f].hinweis = (aus[f].hinweis ? aus[f].hinweis + ' ' : '') + 'Weihnachts- und Urlaubsgeld steht im Antrag extra. Es zählt hier nicht als Lohn im Monat.';
  }
  // Der Jobcenter-Antrag fragt nur, ob jemand bei einem Arbeitgeber arbeitet, keinen Betrag. Nur Widerspruch zum Check (Lohn ja oder nein); zu ändern ist das immer von Hand
  function arbeit(a, i, nr, aus, tag) { var p = (a.personen || [])[i]; if (p && /^(ja|nein)$/.test(p.arbeit || '') && bewusst(a, ['arbeit'], 'arbeit', p.id, tag)) aus['arbeit' + nr] = gut(p.arbeit === 'ja', {}, { seite: 'arbeit', person: i }); }
  // Unterhalt für die Kinder zusammen: nur, wenn für jedes Kind im Haushalt die Einnahmen da sind
  function unterhalt(a, aus) {
    var k = (a.personen || []).filter(function (p) { return p.rolle === 'kind' && !woanders(p); }), da = false, summe = 0, offen = false, zeit = false; if (!k.length) return;
    k.forEach(function (p) {
      var l = zeilen(p); if (!l.length && p.bruttoKeine !== true) offen = true; if (l.length || p.bruttoKeine === true) da = true;
      l.forEach(function (x) { if (txt(x.art) !== 'Unterhalt') return; var b = geld(x.betrag); if (b === null) offen = true; else if (x.turnus !== 'monat') zeit = true; else summe = r2(summe + b); });
    });
    if (da) aus.unterhalt = offen ? unklar('teil', null, { seite: 'brutto' }) : zeit ? unklar('zeitraum', null, { seite: 'brutto' }) : gut(summe, { unterhalt: summe }, { seite: 'brutto' }, summe ? 'Im Check zählt, was der andere Elternteil regelmäßig zahlt.' : '');
  }

  function ableiten(a, tag) {
    var aus = {}; if (!a || !Array.isArray(a.personen) || !a.personen.length) return aus;
    haushalt(a, tag, aus); if (aus.erwachsene) ausbildung(a, tag, aus); wohnung(a, tag, aus);
    if (aus.erwachsene) { einkommen(a, 0, 1, aus); var pa = -1; a.personen.forEach(function (p, i) { if (p.rolle === 'partner' && !woanders(p) && pa < 0) pa = i; }); if (pa > 0) einkommen(a, pa, 2, aus); unterhalt(a, aus); arbeit(a, 0, 1, aus, tag); if (pa > 0) arbeit(a, pa, 2, aus, tag); }
    Object.keys(aus).forEach(function (f) { aus[f].abdruck = abdruck(roh(a, f)); }); return aus;
  }

  // ---------- Was steht im Check? Gleiche Form wie in ableiten; null = leer ----------
  function imCheck(s, feld, o) {
    var offen = (o.offen || []).indexOf(feld) >= 0, fertig = o.begonnen !== false, sagt = (o.beantwortet || []).indexOf(feld) >= 0, h, art, b, n;
    if (feld === 'erwachsene') return fertig && !(offen && s.adults !== 2) ? (s.adults === 2 ? 2 : 1) : null; // Frage noch offen: der Startwert ist keine Antwort
    if (feld === 'kinder') { if (!fertig) return null; h = R().haushaltZahlen(s); if (offen && !(h.kids + h.young)) return null; return { kids: h.kids, kidsU6: h.kidsU6, kids14: h.kids14, young: h.young, kinder12: !!s.kinder12 || h.kids14 > 0, alterOffen: h.kids > 0 && !s.kidsAlter && !h.kidsU6 && !h.kids14 }; } // mit „Baby ist da“, wie der Check rechnet
    if (feld === 'andere') return s.hhAndere ? s.hhAndere : sagt ? '' : null;
    if (feld === 'gebJahr') return zahl(s.gebJahr); if (feld === 'plz') return txt(s.plz) || null; if (feld === 'miete') return zahl(s.miete); if (feld === 'unterhalt') return zahl(s.unterhalt);
    if (feld === 'wohnart') return s.wohnart === 'eigentum' ? 'eigentum' : fertig && (sagt || zahl(s.miete) !== null) ? 'miete' : null; // „Zur Miete“ ist voreingestellt
    if (feld === 'warmwasser' || feld === 'schwanger') return s[feld] ? true : sagt ? false : null; // kein Haken heißt nur mit ausdrücklicher Antwort „nein“
    if (feld === 'ausbildung') return s.ausbildung ? s.ausbildung : sagt ? '' : null;
    var e = 'ek' + feld.slice(-1); art = s[e + 'Art']; if (!art) return null; if (/^arbeit/.test(feld)) return art === 'wfbm' || s[e + 'bArt'] === 'wfbm' ? null : art === 'lohn' || s[e + 'bArt'] === 'lohn'; b = zahl(s[e + 'Brutto']); n = zahl(s[e + 'Netto']); if (art === 'ohne') return { art: art, betrag: 0 };
    return { art: art, betrag: /^(lohn|rente|selbst)$/.test(art) ? b : n, netto: n, nur: /^(lohn|rente|selbst)$/.test(art) && b === null && n !== null ? 'netto' : '', zweit: !!s[e + 'bArt'] };
  }
  function gleich(feld, c, w) {
    if (feld === 'kinder') return ['kids', 'kidsU6', 'kids14', 'young', 'kinder12'].every(function (k) { return c[k] === w[k]; });
    if (/^einkommen/.test(feld)) return c.art === w.art && !c.zweit && (c.betrag === null ? false : Math.abs(c.betrag - w.betrag) < 1);
    if (feld === 'miete' || feld === 'unterhalt') return Math.abs(c - w) < 1; // der Check nimmt meist ganze Euro
    return c === w;
  }

  // Passt das Netto im Check zu diesem Brutto? Lohn: alle Steuerklassen, mit und ohne Kirchensteuer, 10 % Spielraum; Rente: nach Beiträgen, auch mit Steuer; Gewinn: grob
  function nettoPasst(s, art, b, n) {
    var h = R().haushaltZahlen(s), jahr = R().derive(s).heute, l = [];
    if (art === 'lohn') [1, 2, 3, 4, 5, 6].forEach(function (k) { [0, 0.09].forEach(function (ki) { l.push(R().nettoLohn(b, { stkl: k, kinder: h.kids + h.young, kirche: ki, heute: jahr }).netto); }); });
    else if (art === 'rente') { var r = R().nettoRente(b, { kinder: h.kids + h.young, heute: jahr }); l = [r * 0.8, r]; } else l = [b * 0.5, b];
    return n >= Math.min.apply(null, l) * 0.9 && n <= Math.min(b, Math.max.apply(null, l) * 1.1) + 1;
  }

  // ---------- Worte ----------
  var ARTNAME = { lohn: 'Lohn', rente: 'Rente', selbst: 'Selbständige Arbeit', alg: 'Arbeitslosengeld', eg: 'Elterngeld', unt: 'Unterhalt', kg: 'Krankengeld', ohne: 'kein Einkommen', wfbm: 'Werkstattlohn', asylblg: 'Asylbewerberleistungen' };
  function euro(x) { return x.toLocaleString('de-DE', { minimumFractionDigits: x % 1 ? 2 : 0, maximumFractionDigits: 2 }) + '\u00a0€'; }
  function wort(feld, w) {
    if (w == null) return 'nichts'; if (feld === 'miete' || feld === 'unterhalt') return euro(w);
    if (feld === 'erwachsene') return w === 2 ? 'zwei Personen' : 'eine Person'; if (feld === 'wohnart') return w === 'eigentum' ? 'eigene Wohnung oder eigenes Haus' : 'zur Miete';
    if (feld === 'andere') return { wg: 'Mitbewohner', verwandte: 'Verwandte' }[w] || 'niemand sonst'; if (feld === 'warmwasser') return w ? 'Boiler oder Durchlauferhitzer' : 'über die Heizung'; if (feld === 'schwanger' || /^arbeit/.test(feld)) return w ? 'ja' : 'nein';
    if (feld === 'ausbildung') return { ich: 'du selbst', kind: 'ein Kind in Schule oder Studium', kindBetrieb: 'ein Kind in Ausbildung im Betrieb' }[w] || 'niemand';
    if (feld === 'kinder') {
      var u = w.kids - w.kidsU6 - w.kids14, t = [[w.kidsU6, 'unter 6 Jahre'], [u, '6 bis 13 Jahre'], [w.kids14, '14 bis 17 Jahre'], [w.young, 'ab 18 Jahre']].filter(function (x) { return x[0] > 0; }), g = w.kids + w.young; return !g ? 'keine Kinder' : g + (g === 1 ? ' Kind' : ' Kinder') + (w.alterOffen ? ', Alter nicht angegeben' : t.length === 1 ? ', ' + t[0][1] : ': ' + t.map(function (x) { return x[0] + ' × ' + x[1]; }).join(', '));
    }
    if (/^einkommen/.test(feld)) return (ARTNAME[w.art] || w.art) + (w.art === 'ohne' ? '' : w.betrag !== null ? ' ' + euro(w.betrag) + (/^(lohn|rente)$/.test(w.art) ? ' brutto' : '') : w.nur ? ' mit ' + euro(w.netto) + ' netto' : ' ohne Betrag') + (w.zweit ? ' und ein zweites Einkommen' : '');
    return String(w);
  }

  // ---------- Unterschiede ----------
  function kennung(c, x) { return JSON.stringify([c, x.wert, x.grund || '', x.abdruck]); }
  function unterschiede(s, a, tag, o) {
    s = s || {}; o = o || {}; var ab = ableiten(a, tag), ent = o.entschieden || {}, aus = [], cErw = imCheck(s, 'erwachsene', o), zahlP = ab.erwachsene ? ab.erwachsene.wert : null;
    var anders = zahlP !== null && (s.adults === 2 ? 2 : 1) !== zahlP, bleibt = anders && cErw !== null && ent.erwachsene === kennung(cErw, ab.erwachsene); // bleibt: im Check bleibt es bei dieser Zahl
    Object.keys(TITEL).forEach(function (f) {
      var x = ab[f]; if (!x) return; if ((f === 'gebJahr' || (f === 'einkommen2' && s.adults !== 2)) && bleibt) return; // älteste Person und zweites Einkommen: nur, wenn dieselben Erwachsenen gemeint sind
      if (f === 'arbeit2' && s.adults !== 2) return;
      var andereArt = f === 'miete' && aus.some(function (y) { return y.feld === 'wohnart' && y.art === 'widerspruch'; }); // Miete und Kosten im Eigentum sind verschiedene Beträge: nur, wenn die Wohnart aus dem Antrag gilt
      var c = andereArt ? null : imCheck(s, f, o), da = c !== null, art = x.sicher ? (da ? 'widerspruch' : 'leer') : 'unklar', ek = /^einkommen/.test(f);
      // Arbeit: nur der Widerspruch zählt; steht das Einkommen schon in der Liste oder ist es im Jobcenter-Antrag schon entschieden („Stimmt nicht mehr“), nicht doppelt
      if (/^arbeit/.test(f) && (!da || (!o.alle && aus.some(function (y) { return y.feld === 'einkommen' + f.slice(-1); })) || (c && A().nichtMehr(a, 'arbeit|arbeit|' + f.slice(-1) + '|ja', s)))) return;
      // In der Akte steht niemand sonst bzw. kein eigenes Einkommen: nur melden, wenn der Check etwas anderes sagt
      if (x.niemand && (!da || (f === 'ausbildung' ? !c || !(c === 'ich' ? x.keinIch : x.keinKind) : f === 'andere' || f === 'schwanger' ? !c : c.art === 'ohne'))) return;
      if (f === 'andere' && x.grund === 'mitbewohner' && c) return; // der Check weiß schon, dass noch jemand da wohnt
      if (da && x.wert !== null && gleich(f, c, x.wert) && !(f === 'kinder' && c.alterOffen)) return;
      if (x.grund === 'zusammen' && s.adults === 2) return;
      if (f === 'unterhalt' && !da && x.sicher && x.wert === 0 && (s.adults === 2 || !(Number(s.kids) > 0))) return; // Leer heißt nur beim Paar oder ohne Kinder „kein Unterhalt“; bei Alleinerziehenden ist die Frage offen, die 0 aus dem Antrag beantwortet sie
      // Im Check steht nur das Netto (oder nur die Art), im Antrag das Brutto derselben Einnahme: ergänzen, das Netto bleibt
      var setzt = x.setzt; if (ek && x.sicher && da && c.art === x.wert.art && c.betrag === null && !c.zweit && (c.netto === null || nettoPasst(s, c.art, x.wert.betrag, c.netto))) { art = 'leer'; setzt = {}; Object.keys(x.setzt).forEach(function (k) { if (!leer(x.setzt[k])) setzt[k] = x.setzt[k]; }); }
      if (ek && x.sicher && da && c.zweit) { art = 'unklar'; setzt = null; }
      if (f === 'kinder' && x.sicher && da && c.alterOffen && c.kids === x.wert.kids && c.young === x.wert.young) art = 'leer'; // gleiche Zahl, nur das Alter fehlte
      if (f === 'wohnart' && art === 'widerspruch') setzt = Object.assign({ miete: '', heizkosten: '' }, setzt); // Miete und Kosten im Eigentum sind verschiedene Beträge: neu fragen
      var g = x.sicher ? (art === 'unklar' ? 'mehrere' : '') : x.grund, kn = kennung(c, x); if (ent[f] === kn) return;
      aus.push({ feld: f, titel: TITEL[f], art: art, imCheck: c, inAkte: x.wert, grund: g ? GRUND[g] : '', hinweis: x.hinweis || '', vorgewaehlt: art === 'leer' && !x.klaeren, kennung: kn, nurMit: anders && (f === 'gebJahr' || (f === 'einkommen2' && s.adults !== 2)) ? 'erwachsene' : andereArt ? 'wohnart' : '', erwachsene: zahlP, imFeld: IMFELD[f] || f, quelle: x.quelle, setzt: art === 'unklar' ? null : setzt,
        frage: art === 'unklar' ? GRUND[g] + (da ? ' Im Check steht: ' + wort(f, c) + '.' : '') : '' });
    });
    themen(s, a, tag, ab).forEach(function (t) { var kn = JSON.stringify([t.feld, t.frage, t.abdruck]); if (ent[t.feld] !== kn) aus.push(Object.assign({ imCheck: null, inAkte: null, art: 'hinweis', hinweis: '', vorgewaehlt: false, kennung: kn, nurMit: '', grund: t.frage, setzt: null }, t)); });
    return aus;
  }
  var IMFELD = { erwachsene: 'adults', kinder: 'kids', andere: 'hhAndere', einkommen1: 'ek1Art', einkommen2: 'ek2Art', arbeit1: 'ek1Art', arbeit2: 'ek2Art' }; // Frage im Check (src/schritte.js), sonst wie das Feld

  // ---------- Der Check fragt anders, die Akte weiß aber etwas ----------
  function jaVon(p, k) { return (p.jn || {})[k] === 'ja' && (p._auto || {})[k] !== 'ja'; }
  function gsVon(p, bereich, l) { var g = ((p.gs || {})[bereich]) || {}; return Object.keys(g).filter(function (k) { return (!l || l.indexOf(k) >= 0) && (g[k] || {}).da === 'ja'; }); }
  function hierVon(a) { return (a.personen || []).filter(function (p) { return !woanders(p) && p.rolle !== 'andere'; }); }
  function sammle(a, fn) { var l = []; hierVon(a).forEach(function (p, i) { var x = fn(p, i); if (x && (!Array.isArray(x) || x.length)) l.push([p.id, x]); }); return l; }
  function artenVon(p) { return zeilen(p).map(function (x) { return txt(x.art); }).concat(Array.isArray(p.einnahmen) ? p.einnahmen : [], ((p.wbs || {}).einnahmen || []).map(function (x) { return 'wbs' + (x || {}).b; })); }
  function null0(s, k) { return !(zahl(s[k]) > 0); }
  // Leistungen: [Art in den Anträgen, Posten der Sozialhilfe, Haken im Check, Name]
  var BEZUG = [['Kindergeld', 'kindergeld', 'kindergeld', 'Kindergeld'], ['Wohngeld', 'wohngeld', 'wohngeld', 'Wohngeld'], ['Kinderzuschlag', 'kinderzuschlag', 'kiz', 'Kinderzuschlag'], ['Grundsicherungsgeld', 'ggeld', 'grundsicherungsgeld', 'Grundsicherungsgeld'], ['Sozialhilfe', 'sozialhilfe', 'sozialamt', 'Sozialhilfe']];
  var KEINLOHN = /^(Keine|Unterhalt|Unterhaltsvorschuss|Kindergeld|Kinderzuschlag|Wohngeld|Rente|Renten|Grundsicherungsgeld|Sozialhilfe|Weihnachts- oder Urlaubsgeld|)$/, RENTEN = ['altersrente', 'emrente', 'grundrente', 'witwenrente', 'unfallrente', 'betriebsrente', 'auslandsrente', 'landwirt', 'sonstrente', 'privatrente'], GSLEIST = ['kindergeld', 'kinderzuschlag', 'wohngeld', 'ggeld', 'sozialhilfe', 'uvg'];
  // [Titel, Satz, leer(s): im Check steht dazu nichts oder „nein“, da(a, tag, ab): Rohangabe oder nichts, Frage im Check (src/schritte.js)]
  var THEMEN = {
    kindEink: ['Eigenes Geld der Kinder', 'Im Antrag hat ein Kind eigene Einnahmen. Trag sie im Check ein.', function (s, a) { return null0(s, 'kindEink') || weitWeg(zahl(s.kindEink), kindSumme(a, /^(?!Rente$)/), 0.5, 1.01); }, function (a) { return sammle(a, function (p) { return p.rolle === 'kind' ? artenVon(p).filter(function (x) { return !KEINLOHN.test(x); }).concat(jaVon(p, 'selbstJetzt') || p.arbeit === 'ja' ? ['Arbeit'] : [], gsVon(p, 'geld').filter(function (k) { return RENTEN.concat(GSLEIST, ['unterhalt']).indexOf(k) < 0; })) : null; }); }, 'kindEink'],
    waisen: ['Waisenrente', 'Im Antrag bekommt ein Kind eine Rente. Ist es eine Waisenrente, trag sie im Check ein.', function (s, a) { return null0(s, 'waisen') || weitWeg(zahl(s.waisen), kindSumme(a, /^Rente$/), 0.9, 1.1); }, function (a) { return sammle(a, function (p) { return p.rolle === 'kind' ? artenVon(p).filter(function (x) { return /^Renten?$/.test(x); }).concat(gsVon(p, 'geld', RENTEN)) : null; }); }, 'waisen'],
    einkommen: ['Einkommen', 'Im Antrag stehen Einnahmen, die SoLo nicht in den Check übernehmen kann. Sieh dir im Check das Einkommen an.', function (s, a, ab) { return ['1', '2'].some(function (n) { return (!s['ek' + n + 'Art'] || s['ek' + n + 'Art'] === 'ohne') && geldOhne(a, n, ab).length; }); }, function (a, tag, ab) { return [geldOhne(a, '1', ab), geldOhne(a, '2', ab)]; }, 'ek1Art'],
    einmalig: ['Einmalige Einnahme', 'Im Antrag steht eine einmalige Einnahme. Der Check rechnet nur mit dem, was jeden Monat kommt. Das Amt kann die einmalige Zahlung trotzdem anrechnen.', function () { return true; }, function (a) { return sammle(a, function (p) { return zeilen(p).filter(function (x) { return x.turnus === 'einmal' && !/^Weihnachts/.test(txt(x.art)); }).map(function (x) { return [x.art, x.betrag]; }); }); }, 'ek1Art'],
    bezug: ['Leistungen, die ihr schon bekommt', '', function (s, a) { return leistungen(a).some(function (x) { return !(s.bezug || {})[x[2]]; }); }, function (a) { return leistungen(a).map(function (x) { return x[2]; }); }, 'bezug'],
    heizkosten: ['Heizkosten', 'Im Antrag stehen Kosten für die Heizung. Trag sie im Check ein, dann rechnet er das Wohngeld genauer.', function (s, a) { return s.wohnart !== 'eigentum' && (leer(s.heizkosten) || weitWeg(zahl(s.heizkosten), a.pauschal === 'nein' && geld(a.heizkosten) || geld((((a.wg || {}).enthalten || {}).heizung || {}).betrag), 0.9, 1.1)); }, function (a) { return A().wohnungGilt(a) && a.wohnen !== 'eigentum' && a.pauschal === 'nein' && geld(a.heizkosten) > 0 ? [a.heizkosten] : geld((((a.wg || {}).enthalten || {}).heizung || {}).betrag) > 0 ? [a.wg.enthalten.heizung.betrag] : []; }, 'heizkosten'],
    vermoegen: ['Erspartes', 'Im Antrag steht Erspartes. Trag im Check ein, wie viel es zusammen ist.', function (s, a) { return null0(s, 'vermoegen') || ((a.wg || {}).vermoegenHoch === 'ja' && zahl(s.vermoegen) <= 60000 + 30000 * (Math.max(1, WG().hier(a).length) - 1)); /* Grenze der Frage in src/fragen/wohngeld.js */ }, function (a) { var v = a.vermoegen || {}; return ['sparen', 'wertpapiere', 'bausparen', 'altersvorsorge', 'versicherung', 'sonstigesVermoegen', 'weitereImmobilie', 'grundstueck'].filter(function (k) { return v[k] === 'ja' && (v._auto || {})[k] !== 'ja'; }).concat((a.wg || {}).vermoegenHoch === 'ja' ? ['hoch'] : [], (a.wg || {}).vermoegenBY === 'ja' ? ['by'] : [], sammle(a, function (p) { return gsVon(p, 'vermoegen').filter(function (k) { return !/^(bargeld|giro|kfz)$/.test(k) && !(k === 'haus' && a.wohnen === 'eigentum'); }); })); }, 'vermoegen'],
    autoWert: ['Auto', 'Im Antrag steht ein Auto. Trag im Check ein, was es ungefähr wert ist.', function (s) { return leer(s.autoWert); }, function (a) { return (a.autos || []).length ? [a.autos.length] : (a.vermoegen || {}).auto === 'ja' ? ['auto'] : sammle(a, function (p) { return gsVon(p, 'vermoegen', ['kfz']); }); }, 'autoWert'],
    uzBetrag: ['Unterhalt, den du zahlst', 'Im Antrag steht, dass ihr Unterhalt zahlt. Trag den Betrag im Check ein.', function (s) { return null0(s, 'uzBetrag'); }, function (a) { return sammle(a, function (p) { return jaVon(p, 'zahltUnterhalt'); }); }, 'uzBetrag'],
    pflegegrad: ['Pflegegrad', 'Im Antrag steht ein Pflegegrad. Trag ihn im Check ein.', function (s, a) { return !(Number(s.pflegegrad) > 0) || hierVon(a).every(function (p) { return gradVon(p).indexOf(String(s.pflegegrad)) < 0; }); }, function (a) { return sammle(a, gradVon); }, 'pflegegrad'],
    bhPerson: ['Behinderung', 'Im Antrag steht eine Behinderung. Trag im Check ein, wer sie hat und wie hoch der Grad ist.', function (s) { return !s.bhPerson; }, function (a) { return sammle(a, function (p) { return jaVon(p, 'behinderung') || (p.wbs || {}).schwerbehindert === 'ja' || (p.gs || {}).behindert === 'ja' || (p.gs || {}).ausweis === 'ja'; }); }, 'bhPerson'],
    mzG: ['Merkzeichen G', 'Im Antrag steht das Merkzeichen G oder aG. Kreuz es im Check an.', function (s) { return !s.mzG; }, function (a) { return sammle(a, function (p) { return jaVon(p, 'merkzeichenG') || (p.gs || {}).merkG === 'ja'; }); }, 'bhMehr'],
    teilhabe: ['Leistungen zur Teilhabe', 'Im Antrag stehen Leistungen zur Teilhabe. Kreuz sie im Check an.', function (s) { return !s.teilhabe; }, function (a) { return sammle(a, function (p) { return jaVon(p, 'teilhabe'); }); }, 'bhMehr'],
    ernaehrung: ['Teure Ernährung wegen Krankheit', 'Im Antrag steht, dass jemand wegen einer Krankheit teureres Essen braucht. Trag es im Check ein.', function (s) { return !s.ernaehrung; }, function (a) { return sammle(a, function (p) { return jaVon(p, 'ernaehrung') || (p.gs || {}).ernaehrung === 'ja'; }); }, 'ernaehrung'],
    emStd: ['Arbeiten mit Krankheit', 'Im Antrag steht, dass jemand wegen der Gesundheit nicht oder nur wenig arbeiten kann. Trag es im Check ein.', function (s) { return !s.emStd; }, function (a) { return sammle(a, function (p) { return p.rolle !== 'kind' && ((p.jn || {}).erwerbsfaehig === 'nein' || (p.gs || {}).erwerbsgemindert === 'ja'); }); }, 'emStd'],
    arbeitSit: ['Arbeitslos oder krankgeschrieben', 'Im Antrag steht, dass jemand arbeitslos ist oder Krankengeld bekommt. Trag es im Check ein.', function (s) { return !s.arbeitSit && !/alg|kg/.test([s.ek1Art, s.ek2Art, s.ek1bArt, s.ek2bArt].join(' ')); }, function (a) { return sammle(a, function (p) { return p.rolle !== 'kind' && (p.erwerb === 'al' || artenVon(p).some(function (x) { return /^(Arbeitslosengeld|Krankengeld)$/.test(x); })); }); }, 'arbeitSit'],
    baby: ['Baby', 'Im Antrag steht ein Kind unter 14 Monaten. Trag im Check ein, dass ein Baby da ist. Dann prüft er auch das Elterngeld.', function (s) { return s.baby !== 'da'; }, function (a, tag) { return sammle(a, function (p) { var g = p.rolle === 'kind' && A().datum(p.geb); if (!g) return null; var m = (Number(tag.slice(0, 4)) - Number(g.slice(6))) * 12 + Number(tag.slice(5, 7)) - Number(g.slice(3, 5)) - (Number(tag.slice(8, 10)) < Number(g.slice(0, 2)) ? 1 : 0); return m >= 0 && m < 14 ? g : null; }); }, 'baby'],
    aufenthalt: ['Aufenthalt', 'Im Antrag steht eine andere Staatsangehörigkeit als deutsch. Trag im Check ein, welchen Aufenthalt du hast.', function (s) { return !/^(eu|asyl|ausreise|human)$/.test(s.aufenthalt || ''); }, function (a) { var p = (a.personen || [])[0], t = txt(p.staat); return t && !/^(deutsch|brd\b|bundesrepublik)/i.test(t) ? [t] : []; }, 'aufenthalt'],
    uvgWechsel: ['Kind beim anderen Elternteil', 'Im Antrag lebt ein Kind abwechselnd auch beim anderen Elternteil. Sieh dir das im Check an.', function (s) { return !s.uvgWechsel; }, function (a) { return sammle(a, function (p) { return p.rolle === 'kind' && teilzeit(p); }); }, 'uvgWechsel'],
    unterhaltFehlt: ['Anderer Elternteil', 'Im Antrag steht, dass der andere Elternteil gestorben ist oder keinen oder zu wenig Unterhalt zahlt, oder ein Kind bekommt Unterhaltsvorschuss. Kreuz das im Check an. Dann prüft er auch den Unterhaltsvorschuss.', function (s) { return !s.unterhaltFehlt; }, elternteilFehlt, 'kinderMehr'],
    uvgPartner: ['Zweite Person und die Kinder', 'Für den Unterhaltsvorschuss ist wichtig, wer die zweite erwachsene Person für die Kinder ist. Trag es im Check ein.', function (s) { return !s.uvgPartner; }, function (a) { var e = elternteilFehlt(a), p = hierVon(a).filter(function (x) { return x.rolle === 'partner'; }); return e.length && p.length ? [e, p[0].id] : []; }, 'uvgPartner']
  };
  function gradVon(p) { return [(p.gs || {}).pflegegrad, (p.wbs || {}).pflegegrad].filter(function (x) { return /^[1-5]$/.test(x); }).map(String); }
  function elternteilFehlt(a) { return sammle(a, function (p) { if (p.rolle !== 'kind') return null; var k = p.kiz || {}, u = p.uvg || {}; return [p.elternteilTot === 'ja', k.elternteil === 'verstorben', k.wenigUnterhalt === 'ja', u.verstorben === 'ja', u.status === 'beantragen', artenVon(p).indexOf('Unterhaltsvorschuss') >= 0 || gsVon(p, 'geld', ['uvg']).length > 0].map(function (x, i) { return x ? i : -1; }).filter(function (i) { return i >= 0; }); }); }
  // Summe der Einnahmen der Kinder im Monat aus den Wohngeld- und Kinderzuschlag-Zeilen; null = nicht vergleichbar
  function kindSumme(a, art) { var n = 0, ok = true, da = false; hierVon(a).forEach(function (p) { if (p.rolle === 'kind') zeilen(p).forEach(function (x) { var t = txt(x.art); if (!art.test(t) || (t !== 'Rente' && KEINLOHN.test(t))) return; da = true; var b = geld(x.betrag); if (b === null || x.turnus !== 'monat') ok = false; else n += b; }); }); return da && ok ? n : null; }
  // Der Wert im Check liegt klar außerhalb dessen, was zum Betrag im Antrag passt (Lohn: ausgezahlt sind höchstens so viel wie vor Abzügen und mindestens die Hälfte)
  function weitWeg(c, w, von, bis) { return w !== null && w !== undefined && w !== false && c !== null && (c < w * von - 1 || c > w * bis + 1); }
  function leistungen(a) { var l = hierVon(a); return BEZUG.filter(function (x) { return l.some(function (p) { return artenVon(p).indexOf(x[0]) >= 0 || gsVon(p, 'geld', [x[1]]).length; }) || (x[2] === 'kindergeld' && (a.wg || {}).kindergeld === 'ja'); }); }
  // Einnahmen von dir oder Partnerin/Partner, aus denen ableiten() keinen Vergleich macht (andere Anträge, nur Zinsen …)
  function geldOhne(a, n, ab) {
    if (ab['einkommen' + n] && !ab['einkommen' + n].niemand) return []; var p = n === '1' ? a.personen[0] : hierVon(a).filter(function (x) { return x.rolle === 'partner'; })[0]; if (!p) return [];
    return artenVon(p).filter(function (x) { return x === 'Unterhalt' || /^Renten?$/.test(x) || !KEINLOHN.test(x); }).concat(p.arbeit === 'ja' ? ['Arbeit'] : [], jaVon(p, 'selbstJetzt') ? ['selbst'] : [], gsVon(p, 'geld').filter(function (k) { return GSLEIST.indexOf(k) < 0; }));
  }
  function themen(s, a, tag, ab) {
    if (!a || !Array.isArray(a.personen) || !a.personen.length) return [];
    return Object.keys(THEMEN).map(function (k) { var t = THEMEN[k], w = t[3](a, tag, ab); if (!w || !w.length || w.every(function (x) { return Array.isArray(x) && !x.length; }) || !t[2](s, a, ab)) return null;
      var satz = k === 'bezug' ? 'Im Antrag steht, dass ihr schon ' + leistungen(a).filter(function (x) { return !(s.bezug || {})[x[2]]; }).map(function (x) { return x[3]; }).join(', ') + ' bekommt. Kreuz das im Check an.' : t[1];
      return { feld: k, titel: t[0], frage: satz, imFeld: t[4], quelle: {}, abdruck: abdruck(w) }; }).filter(Boolean);
  }

  // ---------- Alle Angaben des Checks und wie sie behandelt werden ----------
  // nutzen: steht auf der Seite „Auch für den Check nutzen?“ und wird nach „Übernehmen“ eingetragen | ansehen: nur Hinweis, die Person trägt es selbst ein | nicht: keine Antwort in den Anträgen oder abgeleitet. [Entscheidung, Feld aus TITEL bzw. THEMEN, Begründung]
  var RECHNET = 'rechnet die App aus anderen Angaben', FEHLT = 'fragt kein Antrag so', BH = 'Einzelheit zur Behinderung, der Check fragt sie danach', EG = 'Einzelheit zum Elterngeld, der Check fragt sie nach dem Baby', GELDART = 'Einzelheit zum Einkommen, die Anträge meinen den Betrag anders';
  var FELDER = {
    adults: ['nutzen', 'erwachsene', 'dieselbe Frage'], kids: ['nutzen', 'kinder', 'dieselbe Frage'], kidsU6: ['nutzen', 'kinder', 'aus dem Geburtsdatum'], kids14: ['nutzen', 'kinder', 'aus dem Geburtsdatum'], kidsAlter: ['nutzen', 'kinder', 'Alter ist bekannt'], young: ['nutzen', 'kinder', 'ab 18 nur mit Schule, Ausbildung oder Studium'], kinder12: ['nutzen', 'kinder', 'aus dem Geburtsdatum'],
    gebJahr: ['nutzen', 'gebJahr', 'nur bei gleicher Zahl der Erwachsenen'], hhAndere: ['nutzen', 'andere', 'nur, wenn alle verwandt sind oder alle nicht'], plz: ['nutzen', 'plz', 'dieselbe Frage'], wohnart: ['nutzen', 'wohnart', 'dieselbe Frage'], miete: ['nutzen', 'miete', 'nur die ganze Miete mit allen drei Teilen'], warmwasser: ['nutzen', 'warmwasser', 'dieselbe Frage'],
    ek1Art: ['nutzen', 'einkommen1', 'dieselbe Frage'], ek1Brutto: ['nutzen', 'einkommen1', 'Betrag vor Abzügen'], ek1Netto: ['nutzen', 'einkommen1', 'der Check fragt, was ankommt'], ek2Art: ['nutzen', 'einkommen2', 'dieselbe Frage'], ek2Brutto: ['nutzen', 'einkommen2', 'Betrag vor Abzügen'], ek2Netto: ['nutzen', 'einkommen2', 'der Check fragt, was ankommt'],
    ek1bArt: ['ansehen', 'einkommen1', 'mehrere Einnahmen: im Check eintragen'], ek1bBetrag: ['ansehen', 'einkommen1', 'mehrere Einnahmen: im Check eintragen'], ek2bArt: ['ansehen', 'einkommen2', 'mehrere Einnahmen: im Check eintragen'], ek2bBetrag: ['ansehen', 'einkommen2', 'mehrere Einnahmen: im Check eintragen'],
    unterhalt: ['nutzen', 'unterhalt', 'der Check meint, was regelmäßig kommt'], schwanger: ['nutzen', 'schwanger', 'mit Hinweis: der Check meint ab der 13. Woche'], ausbildung: ['nutzen', 'ausbildung', 'die Anträge trennen Schule und Ausbildung im Betrieb nicht'], ausbildungNein: ['nicht', '', 'merkt nur, dass „Nein“ ausdrücklich gewählt wurde'], babBetrieb: ['ansehen', 'ausbildung', 'fragt der Check nach „ich selbst“'], babWohnt: ['ansehen', 'ausbildung', 'fragt der Check nach „ich selbst“'],
    kindEink: ['ansehen', 'kindEink', 'der Check meint den ausgezahlten Betrag aller Kinder zusammen'], waisen: ['ansehen', 'waisen', 'die Anträge sagen nicht, welche Rente es ist'], bezug: ['ansehen', 'bezug', 'die Anträge meinen zum Teil beantragte Leistungen'], heizkosten: ['ansehen', 'heizkosten', 'im Check anders gemeint (Prüfvermerk 03.12.2026)'], vermoegen: ['ansehen', 'vermoegen', 'der Check zählt alles zusammen, ohne Auto und eigene Wohnung'],
    autoWert: ['ansehen', 'autoWert', 'der Wert wird im Check anders gemeint'], autoBraucht: ['ansehen', 'autoWert', 'fragt der Check nach dem Auto'], uzBetrag: ['ansehen', 'uzBetrag', 'die Anträge fragen den Betrag nicht gleich'], uzAn: ['ansehen', 'uzBetrag', 'fragt der Check nach dem Betrag'], uzTitel: ['ansehen', 'uzBetrag', 'fragt der Check nach dem Betrag'],
    pflegegrad: ['ansehen', 'pflegegrad', 'im Check für den ganzen Haushalt'], bhPerson: ['ansehen', 'bhPerson', 'der Check fragt, wer und seit wann'], gdb: ['ansehen', 'bhPerson', BH], blind: ['ansehen', 'bhPerson', BH], bhSelbst: ['ansehen', 'bhPerson', BH], bhWeitere: ['ansehen', 'bhPerson', BH], bhEinkHoch: ['ansehen', 'bhPerson', BH], behinderung: ['ansehen', 'bhPerson', BH], pflegeOrt: ['ansehen', 'pflegegrad', 'Einzelheit zum Pflegegrad'],
    mzG: ['ansehen', 'mzG', 'im Check für die Person mit Behinderung'], mzGl: ['ansehen', 'bhPerson', BH], mz: ['ansehen', 'bhPerson', BH], teilhabe: ['ansehen', 'teilhabe', BH], ernaehrung: ['ansehen', 'ernaehrung', 'im Check für den ganzen Haushalt'], emStd: ['ansehen', 'emStd', 'der Check fragt die Stunden genauer'], em5: ['ansehen', 'emStd', 'Einzelheit dazu'], emDauer: ['ansehen', 'emStd', 'Einzelheit dazu'], erwerbsgemindert: ['ansehen', 'emStd', 'Einzelheit dazu'],
    arbeitSit: ['ansehen', 'arbeitSit', 'der Check fragt genauer'], algZeit: ['ansehen', 'arbeitSit', 'Einzelheit dazu'], algMonate: ['ansehen', 'arbeitSit', 'Einzelheit dazu'], krankWochen: ['ansehen', 'arbeitSit', 'Einzelheit dazu'], lohnVorher: ['ansehen', 'arbeitSit', 'Einzelheit dazu'], baby: ['ansehen', 'baby', 'schaltet im Check die Fragen zum Elterngeld frei'],
    egVor: ['ansehen', 'baby', EG], egKinder: ['ansehen', 'baby', EG], egNach: ['ansehen', 'baby', EG], egArt1: ['ansehen', 'einkommen1', 'fragt der Check zum Elterngeld'], egArt2: ['ansehen', 'einkommen2', 'fragt der Check zum Elterngeld'], aufenthalt: ['ansehen', 'aufenthalt', 'die Anträge fragen nur die Staatsangehörigkeit und ob es einen Titel gibt'], euArbeit: ['ansehen', 'aufenthalt', 'Einzelheit dazu'], euJahre: ['ansehen', 'aufenthalt', 'Einzelheit dazu'], uvgWechsel: ['ansehen', 'uvgWechsel', 'der Check meint 40 % der Zeit oder mehr'],
    zusatzRente: ['ansehen', 'einkommen', GELDART], grundrente33: ['nicht', '', FEHLT], unterhaltFehlt: ['ansehen', 'unterhaltFehlt', 'die Anträge fragen es je Kind und mit anderer Grenze'], uvgPartner: ['ansehen', 'uvgPartner', 'die Anträge fragen das Verhältnis je Kind'], kindKrank: ['nicht', '', FEHLT], wfbm: ['ansehen', 'bhPerson', BH], wfbmEssen: ['ansehen', 'bhPerson', BH], wfbmSelbst: ['ansehen', 'bhPerson', BH], wfbmJahre: ['ansehen', 'bhPerson', BH],
    plzPick: ['nicht', '', 'bestimmt die App aus der Postleitzahl'], plzOrt: ['nicht', '', 'bestimmt die App aus der Postleitzahl'], bundesland: ['nicht', '', 'bestimmt die App aus der Postleitzahl'], mietstufe: ['nicht', '', 'bestimmt die App aus der Postleitzahl'], brutto: ['nicht', '', RECHNET], brutto2: ['nicht', '', RECHNET], netto: ['nicht', '', RECHNET], art1: ['ansehen', 'arbeit1', 'Lohn ja oder nein: der Jobcenter-Antrag fragt keinen Betrag'], art2: ['ansehen', 'arbeit2', 'Lohn ja oder nein: der Jobcenter-Antrag fragt keinen Betrag'], einkommen: ['nicht', '', RECHNET], heute: ['nicht', '', 'heutiges Datum'],
    alter: ['nicht', '', RECHNET], alterGruppe: ['nicht', '', RECHNET], paarAlter: ['nicht', '', RECHNET], aus1: ['nicht', '', RECHNET], nichtArbeit: ['nicht', '', RECHNET], nichtArbeit2: ['nicht', '', RECHNET], ohneWege: ['nicht', '', RECHNET], wgAbzugFest: ['nicht', '', 'nur Anzeige für die Fachkraft (Wohngeld genauer), wird nie gespeichert'], wohnform: ['nicht', '', RECHNET], vermAV: ['nicht', '', RECHNET], vermLV: ['nicht', '', RECHNET], kapErtrag: ['nicht', '', 'fragt der Check nicht; Zinsen im Antrag sagt der Hinweis beim Einkommen']
  };

  function anwenden(s, liste, antworten) {
    var n = JSON.parse(JSON.stringify(s || {})), w = antworten || {}, r = { check: n, uebernommen: [], offen: [], nachfragen: [], plzNeu: false };
    (liste || []).forEach(function (x) {
      if (w[x.feld] === 'check') return;
      // Zweites Einkommen und älteste Person gehören zu den Erwachsenen der Akte: nur, wenn der Check dieselbe Zahl hat
      var passt = !(x.feld === 'einkommen2' || x.feld === 'gebJahr') || x.erwachsene === null || (n.adults === 2 ? 2 : 1) === x.erwachsene; if (w[x.feld] !== 'akte' || !x.setzt || !passt) { r.offen.push(x); return; }
      Object.keys(x.setzt).forEach(function (k) { n[k] = x.setzt[k]; }); r.uebernommen.push(x.feld);
      if (x.feld === 'wohnart' && (x.art === 'widerspruch' || (x.setzt.wohnart === 'eigentum' && zahl(n.miete) === null))) r.nachfragen.push('miete'); if (x.feld === 'ausbildung' && x.setzt.ausbildung === 'ich') r.nachfragen.push('babMehr'); if (/^arbeit/.test(x.feld)) r.nachfragen.push(IMFELD[x.feld]);
      if (x.feld === 'miete') { r.nachfragen = r.nachfragen.filter(function (y) { return y !== 'miete'; }); if (zahl(n.heizkosten) !== null) n.heizkosten = ''; } // „davon Heizkosten“ gehörte zur alten Miete
      if (x.feld === 'kinder' && n.baby === 'da' && !n.kidsU6) n.baby = ''; // sonst zählte der Check das Baby wieder dazu
      if (x.feld === 'plz') r.plzNeu = true;
    });
    return r;
  }

  // ---------- Gegenrichtung: Der Wert aus dem Check stimmt, der Antrag wird geändert ----------
  function imAntrag(feld, a, x) {
    var pa = -1; (a.personen || []).forEach(function (p, i) { if (p.rolle === 'partner' && !woanders(p) && pa < 0) pa = i; });
    return { miete: { ids: ((x || {}).quelle || {}).seite === 'wgMiete' ? ['gesamtmiete'] : ['grundmiete', 'pauschalmiete', 'gesamtmiete'], seite: 'wohnen' }, wohnart: { ids: ['wohnen'], seite: 'wohnen' }, warmwasser: { ids: ['warmwasser'], seite: 'wohnen' }, plz: { ids: ['plz', 'anschrift', 'str'], person: 0, seite: 'adresse' },
      einkommen1: { ids: ['brutto'], person: 0 }, einkommen2: { ids: ['brutto'], person: pa }, unterhalt: { ids: ['brutto'], person: (a.personen || []).map(function (p) { return p.rolle; }).indexOf('kind') }, schwanger: { ids: ['schwanger'], seite: 'lage' }, ausbildung: { ids: ['erwerb', 'schueler', 'ausbildung'], seite: 'lage' }, arbeit1: { ids: ['arbeit'], person: 0, seite: 'arbeit' }, arbeit2: { ids: ['arbeit'], person: pa, seite: 'arbeit' } }[feld] || { ids: [], seite: 'haushalt' };
  }
  function inAkte(a, x, s, tag) {
    var n = JSON.parse(JSON.stringify(a)), f = x.feld, c = x.imCheck, frage = { frage: imAntrag(f, a, x) }, de = function (v) { return (v % 1 ? v.toFixed(2) : String(v)).replace('.', ','); }; if (x.art !== 'widerspruch' || c === null) return frage;
    if (f === 'wohnart') n.wohnen = c; else if (f === 'warmwasser') n.warmwasser = c ? 'dezentral' : 'zentral';
    else if (f === 'miete' && (x.quelle || {}).seite === 'miete' && a.pauschal === 'ja') n.pauschalmiete = de(c);
    else if (/^einkommen/.test(f) && c.betrag !== null && !c.zweit && c.betrag > 0) { var p = n.personen[x.quelle.person], l = p && zeilen(p); if (!l || l.length !== 1 || (ART[txt(l[0].art)] || [])[0] !== c.art || l[0].turnus !== 'monat') return frage; l[0].betrag = de(c.betrag); } else return frage;
    return unterschiede(s, n, tag, {}).some(function (y) { return y.feld === f; }) ? frage : f === 'wohnart' ? { akte: n, frage: { ids: ['wohnen'], seite: 'wohnen' } } : { akte: n }; // andere Wohnart: die Kosten fehlen dann noch
  }

  // Rückgängig: War der Antrag seitdem schon wieder offen, nur zurücknehmen, was „Übernehmen“ geändert hat und noch so dasteht. Neuere Antworten bleiben
  function zuruecknehmen(jetzt, vorher, nachher) {
    var n = JSON.parse(JSON.stringify(jetzt)), J = JSON.stringify, ein = function (o, v, w, k) { if (J(v[k]) !== J(w[k]) && J(o[k]) === J(w[k])) { if (v[k] === undefined) delete o[k]; else o[k] = JSON.parse(J(v[k])); } };
    ['wohnen', 'warmwasser', 'pauschalmiete'].forEach(function (k) { ein(n, vorher, nachher, k); });
    n.personen.forEach(function (p) { var von = function (a) { return a.personen.filter(function (q) { return q.id === p.id; })[0]; }, v = von(vorher), w = von(nachher); if (v && w) ein(p, v, w, 'brutto'); }); return n;
  }
  // „Nein“ zu warmem Wasser oder Schwangerschaft sieht im Check aus wie leer: allein kein Grund für die Seite
  function nurNein(x) { return x.art === 'leer' && x.inAkte === false; }

  // ---------- Wann kommt die Seite wieder? ----------
  function entscheide(entschieden, liste, antworten) {
    var n = Object.assign({}, entschieden), w = antworten || {}; (liste || []).forEach(function (x) { 
      // Übernommenes ist erledigt, weil Check und Akte gleich sind; merken nur, wenn „nein“ im Check wie leer aussieht. Was an einer anderen Wahl hängt und gar nicht drankam, bleibt offen
      var dran = !x.nurMit || w[x.nurMit] === 'akte', nein = (/^(warmwasser|schwanger)$/.test(x.feld) && x.inAkte === false) || /^arbeit/.test(x.feld);
      if (!x.setzt || (w[x.feld] === 'check' && dran) || (w[x.feld] === 'akte' && nein)) n[x.feld] = x.kennung; else if (w[x.feld]) delete n[x.feld]; }); return n;
  }
  function gesehenVon(liste) { var n = {}; (liste || []).forEach(function (x) { n[x.feld] = x.kennung; }); return n; }
  function neues(liste, gesehen) { return (liste || []).some(function (x) { return (gesehen || {})[x.feld] !== x.kennung; }); }
  function abdruckVon(liste) { return liste && liste.length ? abdruck(liste.map(function (x) { return [x.feld, x.kennung]; })) : ''; }
  return { ableiten: ableiten, unterschiede: unterschiede, anwenden: anwenden, inAkte: inAkte, imAntrag: imAntrag, zuruecknehmen: zuruecknehmen, nurNein: nurNein, entscheide: entscheide, abdruckVon: abdruckVon, gesehenVon: gesehenVon, neues: neues, TITEL: TITEL, GRUND: GRUND, THEMEN: THEMEN, FELDER: FELDER, wort: wort };
})();
if (typeof module !== 'undefined') module.exports = AkteCheck;
