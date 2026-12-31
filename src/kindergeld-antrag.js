// Kindergeld aus der Haushaltsakte: Hauptantrag KG 1 und je Kind eine Anlage Kind (Stand September 2025, bundesweit). Auftrag David 25.12.2026.
// Fragen und Wortlaut am 25.12.2026 aus den amtlichen PDFs gelesen (arbeitsagentur.de: kg1-antrag-kindergeld_ba036550, kg1-anlagekind_ba013117). Füllen: WohngeldAntrag.fuellen (pdf.js).
// Grundsätze wie src/akte.js: nie raten, offene Frage nie „nein“, nie Unterschrift und ihr Datum. Angaben je Kind in p.kg:
//   Bei status „andere“ zählt zuMir: KG 1 Punkt 6 meint nur eigene Kinder (leiblich, adoptiert); Pflegekind → von Hand prüfen; dort auch „keins“
//   status: beantragen | beziehe | andere | nein     (für welches Kind soll Kindergeld beantragt werden; beziehe = läuft schon; andere = bekommt eine andere Person)
//   zuMir, zuPartner: leiblich | adoptiv | pflege | stief | enkel | keins   (Punkt 2; „Kind“ in der Akte unterscheidet leiblich und adoptiert nicht → eigene Frage)
//   beiMir: ja | nein (Wohnt das Kind bei dir?)
//   anderer: { lage: angaben | unbekannt | verstorben | keine (nur bei Adoption allein), nach, vor, geb, anschrift, staat, zu }   vorher, oeffentlich, bund, ba, auslandGeld, arbeitAusland, stelleAusland, entsandt: ja | nein
var KindergeldAntrag = (function () {
  'use strict';
  /* global Akte, KindergeldWeitere, PersonenStand, WohngeldAntrag */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var W = function () { return typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : node ? require('./wohngeld-antrag.js') : null; };
  var PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; };
  var WV = function () { return typeof KindergeldWeitere !== 'undefined' ? KindergeldWeitere : node ? require('./kindergeld-weitere.js') : null; }; // KG 12a und Anlage EU
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; };
  var ART = { leiblich: 2, adoptiv: 3, pflege: 4, stief: 5, enkel: 6 }, STATUS = ['beantragen', 'beziehe', 'andere', 'nein'];
  // [id, Kreuz-Schlüssel, nur wenn, Einzelheiten von Hand bei „ja“]
  var FRAGEN = [['vorher', 'f4', null, 'vorher'], ['oeffentlich', 'f5', null, 'dienst'], ['bund', 'f5a', 'oeffentlich'], ['ba', 'f5b', 'oeffentlich'], ['auslandGeld', 'f6', null, 'auslandGeld'], ['arbeitAusland', 'f7a', null, 'ausland'], ['stelleAusland', 'f7b', null, 'ausland'], ['entsandt', 'f7c', null, 'ausland']];

  function kinder(a) { return (a.personen || []).map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { return x.i && x.p.rolle === 'kind'; }); }
  function mit(a, status) { return kinder(a).filter(function (x) { return (x.p.kg || {}).status === status; }); }
  function partner(a) { return (a.personen || []).filter(function (p, i) { return i && p.rolle === 'partner'; })[0] || null; }
  function verbunden(a) { var i = (a.personen || [])[0] || {}, p = partner(a); return !!p && /^(verheiratet|eingetragen)$/.test(i.familienstand) && p.familienstand === i.familienstand; }
  // Punkt 2 des Hauptantrags: Ehe- oder Lebenspartner; sonst nur der andere Elternteil im gemeinsamen Haushalt
  function punkt2(a) { var p = partner(a); return p && (verbunden(a) || mit(a, 'beantragen').some(function (x) { return /^(leiblich|adoptiv|stief)$/.test(x.p.kg.zuPartner); })) ? p : null; }
  // Volljährig oder in den nächsten 6 Monaten 18 („in Kürze“): Punkt 3 der Anlage ist auszufüllen
  function ab18(p, tag) { var g = A().datum(p.geb); if (!g || !tag) return false; var t = g.split('.'), d = new Date(tag + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + 6); return new Date(Date.UTC(+t[2] + 18, t[1] - 1, +t[0])) <= d; }
  function eltern(v) { return v === 'leiblich' || v === 'adoptiv'; }
  // Zeile 2 der Anlage meint nur Ehe- und Lebenspartner. Der unverheiratete Elternteil im Haushalt ist nach den Hinweisen zu Punkt 2 eine „andere Person“ (Zeile 3 mit Angaben)
  function partnerIstAndere(a, k) { return !!partner(a) && !verbunden(a) && !!ART[k.zuPartner]; }
  // Anderer Elternteil außerhalb: gefragt, wenn das Kind nicht zu beiden im Haushalt als leiblich oder adoptiert gehört. Die Zeile kann nur eine Person aufnehmen
  function brauchtAnderen(a, k) { return !!ART[k.zuMir] && !(eltern(k.zuMir) && partner(a) && eltern(k.zuPartner)); }
  function fragtAnderen(a, k) { return brauchtAnderen(a, k) && !partnerIstAndere(a, k); }

  // Neue Partnerin, neuer Partner: Die Fragen zu Arbeit und Ausland meinen alle Eltern zusammen → neu fragen
  var BEREICHE = function () { return [PS().FAMILIE, { bereich: 'kg', weg: function (a, w) {
    var ich = (a.personen || [])[0] || {}; if (w.karten.indexOf(ich.id) >= 0) delete ich.kgEu; // Anlage EU meint nur die antragstellende Person
    if (w.partner) kinder(a).forEach(function (x) { var k = x.p.kg; if (!k) return; FRAGEN.forEach(function (q) { delete k[q[0]]; }); if (k.status === 'andere') delete k.status; }); } }]; };
  function aufraeumen(a) { return PS().aufraeumen(a, BEREICHE()); }
  function passend(a, nurSicher) { return PS().passend(a, BEREICHE(), nurSicher); }
  function eigene(a) { return mit(a, 'andere').filter(function (x) { return eltern(x.p.kg.zuMir); }); }

  function fehlende(a, tag) {
    a = passend(a, true);
    var aus = PS().offene(a, BEREICHE()), K = A(), ich = (a.personen || [])[0] || {}, dazu = function (id, seite, i) { aus.push(i == null ? { id: id, seite: seite } : { id: id, seite: seite, person: i }); };
    var stamm = function (p, i, felder) { felder.forEach(function (f) { if (f === 'geb' ? !K.datumLage(p.geb, 'vor', tag) : f === 'plz' ? !!PS().plzFehlt(p) : !txt(p[f])) dazu(f === 'plz' ? PS().plzFehlt(p) : f, 'person', i); }); };
    stamm(ich, 0, ['nach', 'vor', 'geb', 'geburtsort', 'staat'].concat(PS().ohneFest(ich) ? [] : ['str', 'nr', 'plz', 'ort'])); if (K.FAM.indexOf(ich.familienstand) < 0) dazu('familienstand', 'familie', 0); else if (PS().seitFehlt(ich, tag)) dazu('familienstandSeit', 'familie', 0);
    var pa = partner(a); if (pa && K.FAM.indexOf(pa.familienstand) < 0) dazu('familienstand', 'familie', a.personen.indexOf(pa));
    if (!kinder(a).length) dazu('kind', 'haushalt');
    kinder(a).forEach(function (x) { if (STATUS.indexOf((x.p.kg || {}).status) < 0) dazu('status', 'kgKinder', x.i); });
    var p2 = punkt2(a) || (mit(a, 'beantragen').some(function (x) { return partnerIstAndere(a, x.p.kg); }) ? partner(a) : null); if (p2) stamm(p2, a.personen.indexOf(p2), ['nach', 'vor', 'geb', 'staat']);
    mit(a, 'beantragen').forEach(function (x) {
      var k = x.p.kg; stamm(x.p, x.i, ['nach', 'vor', 'geb', 'geburtsort', 'staat']);
      if (!ART[k.zuMir]) dazu('zuMir', 'kgKinder', x.i); if (partner(a) && !ART[k.zuPartner] && k.zuPartner !== 'keins') dazu('zuPartner', 'kgKinder', x.i);
      if (!jn(k.beiMir)) dazu('beiMir', 'kgKinder', x.i);
      if (fragtAnderen(a, k)) { var o = k.anderer || {}; if ((k.zuMir === 'adoptiv' ? ['angaben', 'unbekannt', 'verstorben', 'keine'] : ['angaben', 'unbekannt', 'verstorben']).indexOf(o.lage) < 0 || (o.lage === 'angaben' && ((!txt(o.nach) && !txt(o.vor)) || !ART[o.zu]))) dazu('anderer', 'kgKinder', x.i); }
      FRAGEN.forEach(function (q) { if ((!q[2] || k[q[2]] === 'ja') && !jn(k[q[0]])) dazu(q[0], 'kgFragen', x.i); });
    });
    mit(a, 'andere').forEach(function (x) { if (!ART[x.p.kg.zuMir] && x.p.kg.zuMir !== 'keins') dazu('zuMir', 'kgKinder', x.i); }); mit(a, 'beziehe').concat(eigene(a)).forEach(function (x) { stamm(x.p, x.i, ['vor', 'geb']); });
    if (kinder(a).length && kinder(a).every(function (x) { return STATUS.indexOf((x.p.kg || {}).status) >= 0; }) && !mit(a, 'beantragen').length) aus.push({ id: 'status', seite: 'kgKinder', grund: 'widerspruch' }); // Antrag ohne Kind
    return aus.concat(WV().offen(H, a, tag));
  }

  function werkzeug(a, privat, art) {
    var aus = [], K = A(), pr = K.privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || { personen: {} }; aus.art = art;
    var w = { aus: aus, pr: pr, t: function (k, v) { v = txt(v); if (v) aus.push({ k: k, wert: v }); }, x: function (k) { aus.push({ k: k }); } };
    w.steuer = function (k, p) { var n = K.steuer(((pr.personen || {})[p.id] || {}).steuer); if (n && !K.doppelt(pr, 'steuer', p.id)) w.t(k, n); };
    w.g = function (p) { return { w: 'w', m: 'm', d: 'd' }[((pr.personen || {})[p.id] || {}).geschlecht] || ''; };
    w.nummer = function (p) { return K.doppelt(pr, 'kgnr', p.id) ? '' : K.kgnr(((pr.personen || {})[p.id] || {}).kgnr); };
    w.name = function (p) { return txt(p.nach) && txt(p.vor) ? txt(p.nach) + ', ' + txt(p.vor) : ''; };
    return w;
  }
  // Punkt 2: Anschrift nur, „wenn abweichend von antragstellender Person“
  function andereAnschrift(p, ich) { var x = PS().anschrift(p), eng = function (s) { return s.toLowerCase().replace(/[\s,.]/g, ''); }; return x && eng(x) !== eng(PS().anschrift(ich)) ? x : ''; }
  function ortLand(p) { var o = txt(p.geburtsort), l = txt(p.geburtsland); return o && l && !/^deutschland$/i.test(l) ? o + ', ' + l : o; }
  function hauptantrag(a, privat, tag) {
    var K = A(), w = werkzeug(a, privat, 'KG1'), t = w.t, ich = (a.personen || [])[0] || {}, n = mit(a, 'beantragen').length, p2 = punkt2(a);
    t('kgnr', w.nummer(ich)); if (n) t('anzahl', n); w.steuer('steuer', ich); t('tel', ich.tel);
    t('nach', ich.nach); t('vor', ich.vor); t('frueher', ich.geburtsname); t('geb', K.datumLage(ich.geb, 'vor', tag)); t('gebort', ortLand(ich)); t('g', w.g(ich)); t('staat', ich.staat);
    t('anschrift', PS().anschrift(ich));
    if (K.FAM.indexOf(ich.familienstand) >= 0) w.x('fs_' + ich.familienstand); t('fsSeit', PS().seit(ich, tag));
    if (p2) { w.steuer('p_steuer', p2); t('p_nach', p2.nach); t('p_vor', p2.vor); t('p_frueher', p2.geburtsname); t('p_geb', K.datumLage(p2.geb, 'vor', tag)); t('p_staat', p2.staat); t('p_g', w.g(p2)); t('p_anschrift', andereAnschrift(p2, ich)); }
    if (K.iban(w.pr.iban)) { t('iban', K.iban(w.pr.iban)); if (!W().fremdesKonto(w.pr, ich)) w.x('kontoIch'); else { w.x('kontoAndere'); t('kontoName', w.pr.inhaber); } }
    var zeile = function (v, l) { if (l.length > 5) return; l.forEach(function (x, z) { t(v + (z + 1) + 'vor', txt(x.p.nach) && txt(x.p.nach) !== txt(ich.nach) && txt(x.p.vor) ? txt(x.p.vor) + ' ' + txt(x.p.nach) : x.p.vor); t(v + (z + 1) + 'geb', K.datumLage(x.p.geb, 'vor', tag)); t(v + (z + 1) + 'g', w.g(x.p)); }); };
    zeile('k', mit(a, 'beziehe')); zeile('z', eigene(a));
    return w.aus;
  }
  // person = Index in a.personen; Nr. = Reihenfolge der beantragten Kinder
  function anlage(a, privat, tag, person) {
    var K = A(), w = werkzeug(a, privat, 'KG1ANK'), t = w.t, ich = (a.personen || [])[0] || {}, l = mit(a, 'beantragen'), nr = l.map(function (x) { return x.i; }).indexOf(person); if (nr < 0) return w.aus;
    var p = l[nr].p, k = p.kg, reihe = function (z, v) { if (ART[v]) w.x('ks' + z + '_' + v); };
    t('kgnr', w.nummer(ich)); t('antragName', w.name(ich)); t('nr', nr + 1); w.steuer('steuer', p); t('nach', p.nach); t('vor', p.vor); t('frueher', p.geburtsname); t('geb', K.datumLage(p.geb, 'vor', tag)); t('gebort', ortLand(p)); t('g', w.g(p)); t('staat', p.staat);
    reihe(1, k.zuMir); if (verbunden(a)) reihe(2, k.zuPartner);
    if (partnerIstAndere(a, k)) { var q = partner(a); reihe(3, k.zuPartner); t('o_nach', q.nach); t('o_vor', q.vor); t('o_geb', K.datumLage(q.geb, 'vor', tag)); t('o_staat', q.staat); t('o_anschrift', PS().anschrift(ich)); }
    if (fragtAnderen(a, k)) { var o = k.anderer || {}; if (o.lage === 'verstorben') t('o_zusatz', 'verstorben'); if (o.lage === 'angaben' || o.lage === 'verstorben') { reihe(3, o.zu); t('o_nach', o.nach); t('o_vor', o.vor); t('o_geb', K.datumLage(o.geb, 'vor', tag)); t('o_anschrift', o.anschrift); t('o_staat', o.staat); } else if (o.lage === 'unbekannt') t('o_zusatz', 'unbekannt'); }
    FRAGEN.forEach(function (q) { if ((!q[2] || k[q[2]] === 'ja') && jn(k[q[0]])) w.x(q[1] + (k[q[0]] === 'ja' ? 'j' : 'n')); });
    return w.aus;
  }
  var H = { mit: mit, werkzeug: werkzeug, anschrift: function (p) { return PS().anschrift(p); }, fremdesLand: function (p) { return PS().fremd(p.wohnland); } }; // Helfer für src/kindergeld-weitere.js
  // [{ vordruck: 'KG1' }, { vordruck: 'KG1ANK', person }], bei Bedarf dazu { vordruck: 'KG12A', person }, { vordruck: 'KG1ANEU' }
  function formulare(a) { a = passend(a); return [{ vordruck: 'KG1' }].concat(mit(a, 'beantragen').map(function (x) { return { vordruck: 'KG1ANK', person: x.i }; }), WV().formulare(H, a)); }
  function eintraege(a, privat, tag, f) { a = passend(a); return f.vordruck === 'KG1' ? hauptantrag(a, privat, tag) : f.vordruck === 'KG1ANK' ? anlage(a, privat, tag, f.person) : WV().eintraege(H, a, privat, tag, f); }
  function vonHand(a, privat, tag, f, ergebnis) {
    a = passend(a);
    var weitere = /^KG1(2A|ANEU)$/.test(f.vordruck), w = werkzeug(a, privat, ''), ich = (a.personen || [])[0] || {}, aus = weitere ? WV().hand(H, a, tag, f) : ['titel'].concat(w.nummer(ich) ? [] : ['kindergeldnummer'], 'unterschrift'), K = A(), dazu = function (x) { if (aus.indexOf(x) < 0) aus.push(x); };
    // Staatsangehörigkeit nicht deutsch: EU/EWR → Anlage EU, Schweiz → nichts, sonst Aufenthaltstitel. SoLo ordnet Staaten nicht selbst zu → beides mit Bedingung nennen
    // Die antragstellende Person hat „EU oder EWR?“ beantwortet: Dann füllt SoLo die Anlage EU, oder es braucht den Aufenthaltstitel. Die Anlage EU meint nur sie, nicht Partner und Kinder
    var staat = function (p) { if (!txt(p.staat) || /^deutsch/i.test(txt(p.staat))) return; if (p !== ich) dazu('staatTitel'); else if (WV().eu(H, a) || /deutsch/i.test(txt(p.staat))) return; else dazu(WV().angaben(a, tag).euStaat === 'nein' ? 'staatTitel' : 'staatEuOderTitel'); };
    if (ergebnis) (ergebnis.zuLang || []).forEach(function (k) { dazu('zuLang:' + k); }); if (ergebnis) (ergebnis.ohneFeld || []).forEach(function (k) { dazu('feld:' + k); });
    if (weitere) return aus;
    var ohne = function (p) { if (!K.steuer(((w.pr.personen || {})[p.id] || {}).steuer) || K.doppelt(w.pr, 'steuer', p.id)) dazu('steuer'); if (!w.g(p)) dazu('geschlecht'); };
    if (f.vordruck === 'KG1') {
      var p2 = punkt2(a); ohne(ich); if (p2) { ohne(p2); dazu('unterschriftPartner'); if (!andereAnschrift(p2, ich)) dazu('anschriftPartner'); } if (!txt(ich.geburtsname) || (p2 && !txt(p2.geburtsname))) dazu('geburtsname'); if ([ich, p2].some(function (y) { return y && y.familienstand !== 'ledig'; })) dazu('fruehereEhe'); dazu('bank'); dazu('bescheidAnAndere'); if (!K.iban(w.pr.iban)) dazu('konto'); if (/^(verheiratet|eingetragen)$/.test(ich.familienstand) && !p2) dazu('ehepartner');
      if (ich.familienstand && ich.familienstand !== 'ledig' && !PS().seit(ich, tag)) dazu('familienstandSeit'); if (PS().ohneFest(ich)) dazu('keinWohnsitz');
      if (mit(a, 'beziehe').length) dazu('kindergeldnummerKinder'); dazu('kinderAusserhalb'); if (eigene(a).length) dazu('werBezieht'); if (mit(a, 'andere').some(function (x) { return x.p.kg.zuMir === 'pflege'; })) dazu('pflegekindPruefen'); if (mit(a, 'beziehe').length > 5 || eigene(a).length > 5) dazu('mehrKinder');
      [ich].concat(p2 || []).forEach(staat); if (!PS().ohneFest(ich) && PS().fremd(ich.wohnland)) dazu('anlageAusland');
      return aus;
    }
    var p = a.personen[f.person], k = p.kg || {}; dazu('antragVom'); if (!txt(p.geburtsname)) dazu('geburtsname'); ohne(p); staat(p); if (ab18(p, tag)) dazu('ab18'); if (K.alter(p.geb, tag) >= 25) dazu('ab25'); if (k.zuMir === 'pflege' && k.beiMir === 'nein') dazu('pflegeNichtHier'); // § 32 Abs. 1 Nr. 2 EStG: in den Haushalt aufgenommen
    if (k.beiMir === 'nein') dazu('zu:anschriftKind'); if ((partnerIstAndere(a, k) && brauchtAnderen(a, k)) || ((k.zuMir === 'enkel' || k.zuMir === 'pflege') && ART[k.zuMir])) dazu('weiterePerson');
    FRAGEN.forEach(function (q) { if (q[3] && k[q[0]] === 'ja') dazu('zu:' + q[3]); if (k[q[0]] === 'ja' && /Ausland|entsandt/.test(q[0]) || (q[0] === 'auslandGeld' && k[q[0]] === 'ja')) dazu('anlageAusland'); });
    if (fragtAnderen(a, k) && /^(angaben|verstorben)$/.test((k.anderer || {}).lage) && !(txt(k.anderer.nach) && txt(k.anderer.vor) && ART[k.anderer.zu] && (k.anderer.lage === 'verstorben' || txt(k.anderer.anschrift)) && K.datum(k.anderer.geb) && txt(k.anderer.staat))) dazu('zu:anderer');
    if (k.zuMir === 'adoptiv' || k.zuPartner === 'adoptiv') dazu('annahmebeschluss');
    return aus;
  }

  // ---------- Felder ----------
  var S1 = 'topmostSubform[0].Seite1[0].', S2 = 'topmostSubform[0].Page2[0].', P1 = 'topmostSubform[0].Page1[0].', P3 = 'topmostSubform[0].Page3[0].', P4 = 'topmostSubform[0].Page4[0].';
  function kg1() {
    var a = S1 + 'Punkt-1[0].', z = a + 'Pkt-1-Zeile-', b = S1 + 'Punkt-2[0].#area[15].', c = S1 + 'Punkt-3[0].', fs = a + 'Familienstand[0].#area[12].', f = {
      kgnr: S1 + '#area[0].Kopfzeile[0].KG-Nr[0]', tel: S1 + '#area[0].Kopfzeile[0].#area[3].Telefon[0]', anzahl: S1 + '#area[0].Überschrift[0].Anzahl-Anlagen[0]', nach: z + '1[0].Name-Antragsteller[0]', vor: z + '2[0].Vorname-Antragsteller[0]', frueher: z + '2[0].Geburtsname-Antragsteller[0]', geb: z + '3[0].Geburtsdatum-Antragsteller[0]', gebort: z + '3[0].Geburtsort-Antragsteller[0]', g: z + '3[0].Geschlecht-Antragsteller[0]',
      staat: z + '3[0].Staatsangehörigkeit-Antragsteller[0]', anschrift: a + 'Anschrift-Antragsteller[0]', fsSeit: fs + 'seit[0]', fs_ledig: fs + 'ledig[0]', fs_verheiratet: fs + 'verheiratet[0]', fs_eingetragen: fs + 'Partner[0]', fs_geschieden: fs + 'geschieden[0]', fs_aufgehoben: fs + 'aufgehoben[0]', fs_verwitwet: fs + 'verwitwet[0]', fs_getrennt: fs + 'getrennt[0]',
      p_nach: b + 'Name-Partner[0]', p_vor: b + 'Vorname-Partner[0]', p_frueher: b + 'Geburtsname-Partner[0]', p_geb: b + 'Geburtsdatum-Partner[0]', p_staat: b + 'Staatsangehörigkeit-Partner[0]', p_g: b + 'Geschlecht-Partner[0]', p_anschrift: b + 'Anschrift-Partner[0]', iban: c + 'IBAN[0]', kontoIch: c + 'Antragsteller[0]', kontoAndere: c + 'andere-Person[0]', kontoName: c + 'Name-Kontoinhaber[0]' };
    f.steuer = { teile: [2, 3, 3, 3], felder: [1, 2, 3, 4].map(function (i) { return a + 'Steuer-ID[0].Steuer-ID-' + i + '[0]'; }) }; f.p_steuer = { teile: [2, 3, 3, 3], felder: [1, 2, 3, 4].map(function (i) { return S1 + 'Punkt-2[0].Steuer-ID-2[1].Steuer-ID-2\\.' + i + '[0]'; }) };
    for (var i = 1; i <= 5; i++) [['k', '5[0].Tabelle1-Kinder[0].Zeile'], ['z', '6[0].Tabelle2-Zählkinder[0].Zeile']].forEach(function (q) { var v = S2 + 'Punkt-' + q[1] + i + '[0].Zelle'; f[q[0] + i + 'vor'] = v + '1[0]'; f[q[0] + i + 'geb'] = v + '2[0]'; f[q[0] + i + 'g'] = v + '3[0]'; });
    return f;
  }
  function ank() {
    var q = P1 + 'Frage-1[0].', z = q + 'Pkt-1-Zeile-', o = P1 + 'Frage-2[0].Angaben-and-Person[0].', t = P3 + 'Frage-', s = P4 + 'Frage-7[0].Pkt-7-Fragen-a-bis-c[0].Zeile-7\\.', f = {
      kgnr: P1 + 'Kopfzeile[0].Kopfangaben[0].KG-Nr[0]', antragName: P1 + 'Kopfzeile[0].Kopfangaben[0].Name_Vorname_KGB[0]', nr: P1 + 'Kopfzeile[0].Überschrift[0].lfd-Nr[0]', nach: z + '2[0].Familienname-Kind[0]', vor: z + '3[0].Vorname-Kind[0]', frueher: z + '3[0].Geburtsname-Kind[0]', geb: z + '4[0].Geburtsdatum[0]', gebort: z + '4[0].Geburtsort-Kind[0]', g: z + '4[0].Geschlecht[0]', staat: z + '4[0].Staatsangehörigkeit[0]',
      o_nach: o + 'Name-and-Person[0]', o_vor: o + 'Vorname-and-Person[0]', o_geb: o + 'Geburtsdatum-and-Person[0]', o_anschrift: o + 'Anschrift-and-Person[0]', o_staat: o + 'Staatsangeh-and-Person[0]', o_zusatz: o + 'Zusatzang-and-Peson[0]' };
    f.steuer = { teile: [2, 3, 3, 3], felder: [1, 2, 3, 4].map(function (i) { return q + 'Steuer-ID[0].Steuer-ID-' + i + '[0]'; }) };
    [[1, 1], [2, 2], [3, 4]].forEach(function (r) { Object.keys(ART).forEach(function (k) { f['ks' + r[0] + '_' + k] = P1 + 'Frage-2[0].#area[10].Kindschaftsverhältnis[0].Zeile' + r[1] + '[0].Zelle' + ART[k] + '[0]'; }); }); // dritte Zeile heißt im PDF „Zeile4“
    [['f4', '4[0].Pkt-4-Zeile-1[0].', '4'], ['f5', '5[0].Frage-5-Zeile-1[0].', '5\\.1'], ['f5a', '5[0].Frage-5-Zeile-2[0].', '5\\.2'], ['f5b', '5[0].Frage-5-Zeile-3[0].', '5\\.3'], ['f6', '6[0].Frage-6-Zeile-1[0].', '6']].forEach(function (r) { f[r[0] + 'j'] = t + r[1] + 'Ja-' + r[2] + '[0]'; f[r[0] + 'n'] = t + r[1] + 'Nein-' + r[2] + '[0]'; });
    ['a', 'b', 'c'].forEach(function (r) { f['f7' + r + 'j'] = s + r + '[0].Ja-7\\.' + r + '[0]'; f['f7' + r + 'n'] = s + r + '[0].Nein-7\\.' + r + '[0]'; }); return f;
  }
  var FASSUNGEN = [
    // Antrag selbst: KG 1 - 01.25, Stand September 2025. Neu ist nur das Vorblatt (01.27, Stand Januar 2027: Kinderzuschlag 304 € statt 297 €), Felder gleich; verglichen am 28.12.2026
    { id: 'KG1-2025-09', xfa: true, art: 'KG1', name: 'Antrag auf Kindergeld (KG 1)', stand: 'September 2025', pruef: [[92, '6efca1dee05b6']], felder: kg1() },
    { id: 'KG1ANK-2025-09', xfa: true, art: 'KG1ANK', name: 'Anlage Kind (KG 1 AnK)', stand: 'September 2025', pruef: [[124, '1fff98eb34ffd9']], felder: ank() }
  ].concat(WV().FASSUNGEN);
  return { gueltige: function (a) { return passend(a); }, aufraeumen: aufraeumen, FASSUNGEN: FASSUNGEN, FRAGEN: FRAGEN, ART: ART, STATUS: STATUS, kinder: kinder, formulare: formulare, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand, ab18: ab18, brauchtAnderen: brauchtAnderen };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = KindergeldAntrag;
