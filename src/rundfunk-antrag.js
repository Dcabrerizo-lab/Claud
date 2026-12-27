// Befreiung vom Rundfunkbeitrag oder Ermäßigung (bundesweit, § 4 RBStV) aus der Haushaltsakte. Auftrag David 25.12.2026.
// Der Beitragsservice bietet keine leere PDF-Datei an: Der Antrag wird auf rundfunkbeitrag.de online ausgefüllt, ausgedruckt, unterschrieben und mit Kopie des Nachweises
// per Post geschickt. Deshalb datenblatt() in genau der Reihenfolge des Online-Formulars (alle Zweige gelesen am 25.12.2026, nichts abgesendet; docs/VORDRUCKE-LAENDER.md).
// Regeln: Nur mit Bescheid („Bitte stellen Sie keinen Antrag, wenn der erforderliche Nachweis noch nicht vorliegt“). Der Grund wird ausdrücklich gewählt, nie aus Akte,
// Check oder einem laufenden Antrag geschlossen. Offene Frage nie „nein“; nie Unterschrift.
// Zwei Härtefälle stehen nicht im Online-Formular und gehen als formloser Antrag (schreiben()): Verzicht auf eine bewilligte Leistung und Studierende ohne BAföG-Anspruch.
//   Quellen (gelesen 25.12.2026): § 4 Abs. 6 („gesonderter Antrag“) und Abs. 7 RBStV, gesetze-bayern.de/Content/Document/RBeitrStV-4; rundfunkbeitrag.de, Seiten „Empfänger von Sozialleistungen“ und „Informationen für Studierende“
// Stand: Grund und Bescheid gelten nur im Kalendermonat der Bestätigung (rf.stand, bestaetige()); danach eine Frage und kein Datenblatt.
// Wer beantragt, muss volljährig sein und selbst in der Wohnung wohnen (§ 2 Abs. 2 RBStV, gesetze-bayern.de/Content/Document/RBeitrStV-2, gelesen 25.12.2026); die Befreiung eines Kindes
//   wirkt nicht auf die Eltern (§ 4 Abs. 3). Landespflegegeld und der Freibetrag nach dem LAG (§ 4 Abs. 1 Nr. 7, 8) haben im Online-Formular keine Auswahl → ebenfalls Schreiben.
//   a.rf = { wer: personen[].id (wer die Leistung bekommt), grund, nachweis: ja | nein, beiEltern, knapp, verzicht, leistung, stationaer45, inWohnung, studGrund, beduerftig, stand, angemeldet: ja | nein, beitragsnummer, nummerUnbekannt: true (→ vonHand), zusatz, geparkt }
var RundfunkAntrag = (function () {
  'use strict';
  /* global Akte, AkteAnlagen, Gehoert, PersonenStand */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; }, GE = function () { return typeof Gehoert !== 'undefined' ? Gehoert : node ? require('./gehoert.js') : null; };
  var ort = function (a) { return (typeof AkteAnlagen !== 'undefined' ? AkteAnlagen : require('./akte-anlagen.js')).ortMerker(a); }; // Prüfzahl der Anschrift
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; };
  var BESCHEID = 'Bewilligungsbescheid oder Bescheinigung der Behörde (mit Name, Leistung und Zeitraum)', RF = 'Schwerbehindertenausweis mit Merkzeichen RF (Vorder- und Rückseite) oder Bescheinigung der Behörde über das Merkzeichen RF';
  var S = 'aus sozialen Gründen', G = 'aus gesundheitlichen Gründen', W = 'weitere Leistungen', H = 'besonderer Härtefall', B = 'Sozialleistung nach § 4 Abs. 1 RBStV'; // H, B: nur als Schreiben
  // [Kennung, Bereich, Auswahl im Formular (wörtlich), Nachweis, Zusatzfrage, zweite Auswahl unter „weitere Leistungen“, Ermäßigung statt Befreiung]
  var GRUENDE = [
    ['ggeld', S, 'Grundsicherungsgeld (früher Bürgergeld)', BESCHEID], ['bafoeg', S, 'Bafög', BESCHEID, 'beiEltern'], ['hlu', S, 'Sozialhilfe', BESCHEID], ['asylblg', S, 'Asylbewerberleistung', BESCHEID], ['gsa', S, 'Grundsicherung', BESCHEID],
    ['bab', S, 'Berufsausbildungsbeihilfe (BAB)', BESCHEID, 'beiEltern'], ['ausbildungsgeld', S, 'Ausbildungsgeld (SGB III)', BESCHEID, 'beiEltern'],
    ['hilfePflege', S, W, BESCHEID, null, 'Hilfe zur Pflege (SGB XII oder BVG)'], ['jugendhilfe', S, W, BESCHEID, 'stationaer45', 'nach SGB VIII (Kinder- und Jugendhilfe)'], ['lag', S, W, BESCHEID, null, 'Pflegezulagen nach LAG'], ['blindenhilfe', S, W, BESCHEID, null, 'Blindenhilfe (SGB XII)'],
    ['knapp', S, W, 'Bescheid, mit dem die Leistung wegen zu hohen Einkommens abgelehnt wurde', 'knapp', 'keine der sozialen Leistungen wegen einer Einkommensüberschreitung (Härtefall)'],
    ['landespflegegeld', B, 'Pflegegeld oder Teilhabegeld nach Landesrecht (§ 4 Abs. 1 Nr. 7 RBStV)', BESCHEID], ['lagFreibetrag', B, 'Freibetrag wegen Pflegebedürftigkeit nach dem Lastenausgleichsgesetz (§ 4 Abs. 1 Nr. 8 RBStV)', BESCHEID],
    ['verzicht', H, 'Härtefall: Verzicht auf eine bewilligte Sozialleistung', 'Bewilligungsbescheid der Sozialbehörde und die schriftliche Verzichtserklärung', 'verzicht'], ['studium', H, 'Härtefall: Studierende ohne BAföG-Anspruch', 'Bescheid oder Bestätigung der Behörde, dass kein BAföG gezahlt wird', 'beduerftig'],
    ['blind60', G, 'Blinde oder sehbehinderte Menschen mit einem Grad der Behinderung von wenigstens 60', RF, null, null, true], ['gdb80', G, 'Behinderte Menschen mit einem Grad der Behinderung von wenigstens 80', RF, null, null, true], ['gehoerlos', G, 'Hörgeschädigte oder gehörlose Menschen', RF, null, null, true],
    ['taubblind', G, 'taubblinde Menschen', 'eines davon: ärztliche Bescheinigung über die Taubblindheit; Schwerbehindertenausweis (Vorder- und Rückseite) mit Merkzeichen TBl oder mit Bl und Gl; Ausweis mit Bl oder Gl und dazu eine ärztliche Bescheinigung über die andere Behinderung; Bescheinigung des Versorgungsamts über den Grad der Hör- und Sehbehinderung'], ['sonderfuersorge', G, 'Sonderfürsorgeberechtigte', 'Bescheinigung über die Feststellung „Sonderfürsorgeberechtigte“']
  ];
  var STUDIUM = { zweitstudium: 'Zweitstudium (§ 7 Abs. 2 BAföG)', fachwechsel: 'Wechsel des Studienfachs (§ 7 Abs. 3 BAföG)', alter: 'Altersgrenze überschritten (§ 10 Abs. 3 BAföG)', dauer: 'Förderungshöchstdauer überschritten (§ 15a BAföG)', leistung: 'Leistungsnachweis nicht erbracht (§ 48 BAföG)' };
  // Zusatzfrage → Antwort, mit der ein Antrag möglich ist. verzicht: bei der Behörde schriftlich verzichtet (§ 46 Abs. 1 SGB I). beduerftig: Einkommen nach Wohnkosten und Krankenkasse unter
  // dem Regelsatz oder um weniger als den Rundfunkbeitrag darüber
  var NOETIG = { beiEltern: 'nein', knapp: 'ja', verzicht: 'ja', beduerftig: 'ja', stationaer45: 'ja' }; // stationaer45: lebt im Rahmen der Jugendhilfe in einer stationären Einrichtung nach § 45 SGB VIII
  // Verzicht nur auf eine Leistung, die selbst befreien würde (§ 4 Abs. 1); mit Bescheid bewilligt
  var LEISTUNG = {}; GRUENDE.forEach(function (g) { if ((g[1] === S || g[1] === B) && ['knapp', 'jugendhilfe'].indexOf(g[0]) < 0) LEISTUNG[g[0]] = g[5] || g[2]; });
  var NICHT_ELTERN = ['bafoeg', 'bab', 'ausbildungsgeld'];
  var FAMTEXT = { ledig: 'ledig', verheiratet: 'verheiratet', eingetragen: 'eingetragene Lebenspartnerschaft', geschieden: 'geschieden', verwitwet: 'verwitwet', getrennt: 'getrennt lebend' };
  var AN = 'ARD ZDF Deutschlandradio Beitragsservice, 50656 Köln'; // Infobroschüre „Befreiung & Ermäßigung“, Stand Dezember 2025
  var ONLINE = 'https://www.rundfunkbeitrag.de/buergerinnen-und-buerger/formulare/befreiung-oder-ermaessigung-beantragen';

  function rf(a) { return a.rf || {}; }
  function grund(a) { return GRUENDE.filter(function (g) { return g[0] === rf(a).grund; })[0] || null; }
  // Wer beantragt: die Person mit dem Bescheid. Allein im Haushalt ist es klar, sonst wird gefragt
  // Kinder, die nicht hier leben (Rolle kindAussen, src/fragen/verzeichnis.js), zählen nicht als Bewohner und können nicht beantragen
  function hier(p) { return p.rolle !== 'kindAussen'; }
  function wer(a) { var l = a.personen || [], allein = l.filter(hier).length === 1, i = allein && (!rf(a).wer || rf(a).wer === l[0].id) ? 0 : l.map(function (p) { return hier(p) ? p.id : null; }).indexOf(rf(a).wer); return i >= 0 && (allein || rf(a).wer) ? { p: l[i], i: i } : null; }
  function nummer(v) { var t = txt(v).replace(/\s/g, ''); return /^\d{9}$/.test(t) ? t : ''; } // Beitragsnummer: 9-stellig; das 10- oder 15-stellige Aktenzeichen ist etwas anderes
  function bekannt(r) { return r.nummerUnbekannt === true ? '' : nummer(r.beitragsnummer); } // „weiß ich nicht“ löscht eine eingetragene Nummer nicht
  function weg(a) { var g = grund(a); return !g ? '' : g[1] === H || g[1] === B ? 'schreiben' : 'online'; }
  function frisch(stand, tag) { var s = String(stand || ''), t = String(tag || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) && /^\d{4}-\d{2}-\d{2}$/.test(t) && s <= t && s.slice(0, 7) === t.slice(0, 7); }
  // Andere Person oder anderer Grund: Die Antworten dazu gelten nicht weiter. Sie werden je Person bzw. Person und Grund geparkt und kommen nur im selben Monat der Bestätigung zurück
  // grund gehört zum Bescheid einer Person: für eine andere wird er neu gefragt (Prüferfund 25.12.2026)
  var JE_PERSON = ['grund', 'inWohnung', 'beiEltern', 'angemeldet', 'beitragsnummer', 'nummerUnbekannt'], JE_GRUND = ['nachweis', 'knapp', 'stationaer45', 'verzicht', 'leistung', 'studGrund', 'beduerftig'];
  function parken(r, key, l, wo) { var o = {}; l.forEach(function (k) { if (r[k] !== undefined) o[k] = r[k]; delete r[k]; }); if (Object.keys(o).length) (r.geparkt = r.geparkt || {})[key] = { ort: wo || '', monat: String(r.stand || '').slice(0, 7), werte: o }; }
  function holen(r, key, l, wo) { var g = (r.geparkt || {})[key]; if (!g) return; if (g.monat && g.monat === String(r.stand || '').slice(0, 7)) l.forEach(function (k) { if (g.werte[k] !== undefined && (AM_ORT.indexOf(k) < 0 || !g.ort || !wo || g.ort === wo)) r[k] = g.werte[k]; }); delete r.geparkt[key]; }
  // Die Person, für die der Antrag lief, lebt nicht mehr hier: Grund, Nachweis und alle Antworten gehörten zu ihr und gehen mit ihr (Prüferfund 25.12.2026)
  function ausgezogen(a) { var r = a.rf; if (!r || !r.wer || (a.personen || []).some(function (p) { return p.id === r.wer && hier(p); })) return; leeren(r); geparktPutzen(a); }
  function leeren(r) { JE_PERSON.concat(JE_GRUND, ['wer', 'grund', 'stand', 'zusatz', 'zu']).forEach(function (k) { delete r[k]; }); }
  // Anderer Mensch auf derselben Karte (src/personen-stand.js): Lief der Antrag für ihn, gehen Grund, Bescheid und Beitragsnummer mit; Geparktes zu ihm auch
  var BEREICHE = [{ bereich: 'rf', alt: function (a) { return [a.rf]; }, weg: function (a, w) { var r = a.rf, neu = function (id) { return w.karten.indexOf(id) >= 0; }; if (!r) return; Object.keys(r.geparkt || {}).forEach(function (k) { if (neu(k.split(':')[1])) delete r.geparkt[k]; }); if (neu(r.wer || ((a.personen || [])[0] || {}).id)) leeren(r); } }];
  // Umzug: „Wohnst du selbst in der Wohnung?“ und „bei den Eltern“ meinten die alte Wohnung. Die Beitragsnummer gehört zur Person und bleibt
  var AM_ORT = ['inWohnung', 'beiEltern'];
  function bezug(a) { return { id: '', o: a.rf, fest: [ort(a)], text: [], felder: AM_ORT }; }
  function gueltige(a, nurSicher) { a = PS().passend(a, BEREICHE, nurSicher); if (!a.rf || !(a.personen || []).length || !GE().gewechselt(bezug(a)).length) return a; var c = PS().kopie(a); GE().gewechselt(bezug(c)).forEach(function (k) { delete c.rf[k]; }); return c; }
  // Geparktes von Personen, die nicht mehr da sind, wird gelöscht
  function aufraeumen(a) { if ((a.personen || []).length) { A().kennungen(a); PS().aufraeumen(a, BEREICHE); GE().nachfuehren(bezug(a)); } geparktPutzen(a); }
  function geparktPutzen(a) { var r = rf(a), ids = (a.personen || []).map(function (p) { return p.id; }); Object.keys(r.geparkt || {}).forEach(function (k) { if (ids.indexOf(k.split(':')[1]) < 0) delete r.geparkt[k]; }); if (r.geparkt && !Object.keys(r.geparkt).length) delete r.geparkt; }
  function wechsle(a, was, neu) {
    var r = a.rf = a.rf || {}, alt = r[was], ich = ((a.personen || [])[0] || {}).id; if (was === 'wer') ausgezogen(a); alt = r[was]; if (alt === neu) return;
    if (was === 'wer' && (alt || neu !== ich)) { parken(r, 'grund:' + (alt || ich) + ':' + (r.grund || ''), JE_GRUND); parken(r, 'person:' + (alt || ich), JE_PERSON, ort(a)); r.wer = neu; holen(r, 'person:' + neu, JE_PERSON, ort(a)); holen(r, 'grund:' + neu + ':' + (r.grund || ''), JE_GRUND); }
    if (was === 'grund' && alt) { var w = r.wer || ich; parken(r, 'grund:' + w + ':' + alt, JE_GRUND); holen(r, 'grund:' + w + ':' + neu, JE_GRUND); } r[was] = neu; geparktPutzen(a);
  }
  function bestaetige(a, tag) { (a.rf = a.rf || {}).stand = tag; }
  // Zusatzfragen zum gewählten Grund: [Frage, nötige Antwort]
  function zusatz(a) { var g = grund(a), l = g && g[4] ? [[g[4], NOETIG[g[4]]]] : []; if (g && g[0] === 'verzicht' && NICHT_ELTERN.indexOf(rf(a).leistung) >= 0) l.push(['beiEltern', 'nein']); return l; }
  // Kein Antrag möglich: 'keineWohnung' (der Beitrag fällt je Wohnung an), 'minderjaehrig', 'nichtInWohnung', 'nachweis' (noch kein Bescheid) oder die Zusatzfrage zum Grund (z. B. BAföG, aber bei den Eltern)
  function sperre(a, tag) {
    var r = rf(a), w = wer(a), j = w ? A().alter(w.p.geb, tag) : null; if (jn((((a.personen || [])[0] || {}).jn || {}).keinWohnsitz) === 'ja') return 'keineWohnung';
    if (j !== null && j < 18) return 'minderjaehrig'; if (r.inWohnung === 'nein') return 'nichtInWohnung'; if (r.nachweis === 'nein') return 'nachweis';
    var z = zusatz(a).filter(function (x) { return jn(r[x[0]]) && r[x[0]] !== x[1]; })[0]; return z ? z[0] : '';
  }
  function bereit(a, tag) {
    var g = grund(a), r = rf(a), w = wer(a); return !!g && !!w && A().alter(w.p.geb, tag) !== null && !sperre(a, tag) && frisch(r.stand, tag) && r.nachweis === 'ja' && r.inWohnung === 'ja' && zusatz(a).every(function (x) { return r[x[0]] === x[1]; }) && (g[0] !== 'studium' || !!STUDIUM[r.studGrund]) && (g[0] !== 'verzicht' || !!LEISTUNG[r.leistung]);
  }
  // § 4 Abs. 7 Satz 4 RBStV: Namen der weiteren volljährigen Bewohner. offen = Alter unbekannt oder mehr Menschen in der Wohnung als erfasst
  function mitbewohner(a, tag, w) {
    var l = (a.personen || []).filter(function (p, i) { return i !== w.i && hier(p); }), voll = l.filter(function (p) { var x = A().alter(p.geb, tag); return x !== null && x >= 18; }), n = txt(a.personenWohnung);
    return { namen: voll.filter(function (p) { return txt(p.vor) && txt(p.nach); }).map(function (p) { return txt(p.vor) + ' ' + txt(p.nach); }), offen: l.some(function (p) { return A().alter(p.geb, tag) === null; }) || voll.some(function (p) { return !txt(p.vor) || !txt(p.nach); }) || !/^\d+$/.test(n) || +n !== (a.personen || []).filter(hier).length };
  }

  // [{ id, seite, person?, grund? }]; grund 'sperre' = so ist kein Antrag möglich
  function fehlende(a, tag) {
    var aus = PS().offene(a, BEREICHE); a = gueltige(a, true); var K = A(), r = rf(a), g = grund(a), w = wer(a), ich = (a.personen || [])[0] || {}, dazu = function (id, seite, i, gr) { var x = { id: id, seite: seite }; if (i != null) x.person = i; if (gr) x.grund = gr; aus.push(x); };
    if (!w && sperre(a, tag) !== 'keineWohnung') { dazu('wer', 'rfGrund'); return aus; } // zuerst die Person: alle übrigen Antworten gehören zu ihr
    if (!g) dazu('grund', 'rfGrund'); if (!jn(r.nachweis)) dazu('nachweis', 'rfGrund'); if (!jn(r.inWohnung)) dazu('inWohnung', 'rfGrund'); if (g && g[0] === 'verzicht' && !LEISTUNG[r.leistung]) dazu('leistung', 'rfGrund'); zusatz(a).forEach(function (x) { if (!jn(r[x[0]])) dazu(x[0], 'rfGrund'); }); if (g && g[0] === 'studium' && !STUDIUM[r.studGrund]) dazu('studGrund', 'rfGrund'); if (!frisch(r.stand, tag)) dazu('stand', 'rfGrund', null, r.stand ? 'veraltet' : ''); if (sperre(a, tag)) dazu(sperre(a, tag), 'rfGrund', null, 'sperre');
    if (!jn(r.angemeldet)) dazu('angemeldet', 'rfKonto'); if (r.angemeldet === 'ja' && !bekannt(r) && r.nummerUnbekannt !== true) dazu('beitragsnummer', 'rfKonto');
    if (w) { ['vor', 'nach'].forEach(function (k) { if (!txt(w.p[k])) dazu(k, 'person', w.i); }); if (!K.datumLage(w.p.geb, 'vor', tag)) dazu('geb', 'person', w.i); }
    if (sperre(a, tag) !== 'keineWohnung') ['plz', 'ort', 'str', 'nr'].forEach(function (k) { if (k === 'plz' ? !K.plz(ich.plz) : !txt(ich[k])) dazu(k, 'person', 0); });
    return aus;
  }
  function anrede(a, privat, p) { var pr = A().privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null) || {}; return { w: 'Frau', m: 'Herr', k: 'keine Angabe' }[((pr.personen || {})[p.id] || {}).geschlecht] || ''; } // „divers“ steht nicht zur Auswahl → selbst wählen
  // Leer, solange Grund, Nachweis oder Person fehlen: ohne sie wäre es kein Antrag
  function datenblatt(a, privat, tag) {
    a = gueltige(a);
    var aus = [], K = A(), r = rf(a), g = grund(a), w = wer(a), ich = (a.personen || [])[0] || {}, grp = '', t = function (n, v) { v = txt(v); if (v) aus.push({ gruppe: grp, name: n, wert: v }); }; if (!bereit(a, tag) || !w) return aus; var m = mitbewohner(a, tag, w);
    grp = 'Allgemeine Angaben'; if (weg(a) === 'schreiben') { t(g[1] === H ? 'Befreiung als besonderer Härtefall' : 'Befreiung, weil ich diese Leistung erhalte', g[2]); t('Verzicht auf', g[0] === 'verzicht' ? LEISTUNG[r.leistung] : ''); t('Grund', STUDIUM[g[0] === 'studium' ? r.studGrund : '']); } else { t('Ich möchte befreit oder ermäßigt werden', g[1]); t(g[6] ? 'Ermäßigung, weil ich zu diesem Personenkreis gehöre' : g[1] === G ? 'Befreiung, weil ich zu diesem Personenkreis gehöre' : 'Befreiung, weil ich diese Leistung erhalte', g[2]); t('Weitere Leistung', g[5]); if (g[4] === 'beiEltern') t('Ich wohne bei meinen Eltern', r.beiEltern); }
    grp = 'Persönliche Daten'; t('Schon mit einer Wohnung angemeldet', jn(r.angemeldet)); if (r.angemeldet === 'ja') t('Beitragsnummer', bekannt(r)); t('Anrede', anrede(a, privat, w.p)); t('Vorname', w.p.vor); t('Nachname', w.p.nach); t('Geburtsdatum', K.datumLage(w.p.geb, 'vor', tag));
    t('PLZ', K.plz(ich.plz)); t('Ort', ich.ort); t('Straße', ich.str); t('Hausnummer', ich.nr); t('Adresszusatz (freiwillig)', r.zusatz); t('Familienstand (freiwillig)', FAMTEXT[w.p.familienstand]);
    grp = 'Zum Abschicken'; t('Weitere volljährige Personen in der Wohnung', m.namen.join(', ')); t('Kopie beilegen, kein Original', g[3]); t('An', AN);
    return aus;
  }
  // Gilt die Befreiung sicher auch für diese Person (§ 4 Abs. 3 Nr. 1 bis 3 RBStV)? Ehe- und eingetragene Lebenspartner, Kinder unter 25. Minderjährige zahlen ohnehin nicht (§ 2 Abs. 2)
  function erstreckt(a, tag, w, p, i) {
    var x = A().alter(p.geb, tag), paar = function (y, n) { return !n || y.rolle === 'partner'; }; if (x !== null && x < 18) return true; if (!paar(w.p, w.i)) return !paar(p, i) ? false : true; // Kind beantragt: Eltern → eigener Hinweis
    if (paar(p, i)) return /^(verheiratet|eingetragen)$/.test(p.familienstand) && p.familienstand === w.p.familienstand;
    return p.rolle === 'kind' && x !== null && x < 25 && p.beziehung === (w.i ? 'partnerkind' : 'leiblich');
  }
  // Vorschläge für die Oberfläche. Nr. 4: gilt auch für Bewohner, deren Einkommen und Vermögen bei der Leistung berücksichtigt wurden → deshalb nie ein festes „nein“
  var MIT = ' Sie gilt für sie nur, wenn ihr Einkommen und Vermögen bei der Leistung mitgerechnet wurde.';
  var HINWEIS = {
    rueckwirkend: 'Die Befreiung ist bis zu drei Jahre rückwirkend möglich, wenn der Bescheid so weit zurückreicht.', einJahr: 'Diese Befreiung gilt für ein Jahr. Danach ist ein neuer Antrag nötig.',
    nichtFuerEltern: 'Die Befreiung gilt möglicherweise nicht für deine Eltern.' + MIT, nichtFuerMitbewohner: 'Die Befreiung gilt möglicherweise nicht für alle Erwachsenen in der Wohnung, zum Beispiel unverheiratete Partner, Kinder ab 25 oder Mitbewohner.' + MIT };
  // Formloser Antrag für die beiden Härtefälle: { an, betreff, absaetze }; null, solange Angaben fehlen oder das Online-Formular gilt
  function schreiben(a, privat, tag) {
    if (fehlende(a, tag).length) return null; a = gueltige(a); if (weg(a) !== 'schreiben') return null; var r = rf(a), g = grund(a), w = wer(a), ich = a.personen[0], K = A(), m = mitbewohner(a, tag, w), ab = ['Sehr geehrte Damen und Herren,'];
    ab.push('hiermit beantrage ich die Befreiung von der Rundfunkbeitragspflicht' + (g[1] === H ? ' als besonderer Härtefall (§ 4 Abs. 6 Rundfunkbeitragsstaatsvertrag).' : ' nach § 4 Abs. 1 Rundfunkbeitragsstaatsvertrag.'));
    ab.push(g[1] === B ? 'Ich erhalte diese Leistung: ' + g[2] + '.' : g[0] === 'verzicht' ? 'Mir wurde diese Leistung bewilligt: ' + LEISTUNG[r.leistung] + '. Darauf habe ich gegenüber der Sozialbehörde schriftlich verzichtet (§ 46 Abs. 1 SGB I).'
      : 'Ich studiere und erhalte kein BAföG. Grund: ' + STUDIUM[r.studGrund] + '. Mein Einkommen liegt nach Abzug der Wohnkosten und der Krankenkassenbeiträge unter dem Regelsatz der Hilfe zum Lebensunterhalt oder überschreitet ihn um weniger als die Höhe des Rundfunkbeitrags.');
    ab.push('Meine Angaben: ' + txt(w.p.vor) + ' ' + txt(w.p.nach) + ', geboren am ' + K.datumLage(w.p.geb, 'vor', tag) + ', ' + txt(ich.str) + ' ' + txt(ich.nr) + ', ' + K.plz(ich.plz) + ' ' + txt(ich.ort) + '. ' + (r.angemeldet === 'ja' ? (bekannt(r) ? 'Beitragsnummer: ' + bekannt(r) + '.' : 'Ich bin bereits angemeldet, meine Beitragsnummer liegt mir gerade nicht vor.') : 'Ich bin noch nicht mit einer Wohnung angemeldet.'));
    if (m.namen.length) ab.push('Weitere volljährige Personen in der Wohnung: ' + m.namen.join(', ') + '.');
    ab.push('Als Kopie lege ich bei: ' + g[3] + (g[0] === 'studium' ? ' sowie Nachweise über Einkommen, Wohnkosten und Krankenkassenbeiträge' : '') + '.'); ab.push('Mit freundlichen Grüßen');
    return { an: AN, betreff: 'Antrag auf Befreiung von der Rundfunkbeitragspflicht' + (g[1] === H ? ' (besonderer Härtefall)' : ''), absaetze: ab };
  }
  function vonHand(a, privat, tag) {
    a = gueltige(a);
    var w = wer(a), brief = weg(a) === 'schreiben', aus = [brief ? 'schreiben' : 'onlineFormular', 'unterschrift', 'nachweisKopie']; if (w && !brief && !anrede(a, privat, w.p)) aus.push('anrede'); if (w && !brief && !FAMTEXT[w.p.familienstand]) aus.push('familienstand');
    if (rf(a).grund === 'studium') aus.push('nachweisBedarf'); if (rf(a).angemeldet === 'ja' && !bekannt(rf(a))) aus.push('beitragsnummer');
    // Hinweise: bis drei Jahre rückwirkend (§ 4 Abs. 4); nach knapper Ablehnung nur ein Jahr (Abs. 6 Satz 4), Grenze „weniger als der Rundfunkbeitrag“ ohne Zahl; gilt nicht für Mitbewohner und bei Kindern nicht für die Eltern (Abs. 3)
    aus.push('hinweis:rueckwirkend'); if (rf(a).grund === 'knapp') aus.push('hinweis:einJahr'); if (w && w.p.rolle === 'kind') aus.push('hinweis:nichtFuerEltern'); if (w && (a.personen || []).some(function (p, i) { return i !== w.i && hier(p) && !erstreckt(a, tag, w, p, i); })) aus.push('hinweis:nichtFuerMitbewohner'); if (w && mitbewohner(a, tag, w).offen) aus.push('mitbewohner'); return aus;
  }
  return { GRUENDE: GRUENDE, STUDIUM: STUDIUM, LEISTUNG: LEISTUNG, HINWEIS: HINWEIS, weg: weg, wechsle: wechsle, aufraeumen: aufraeumen, gueltige: gueltige, ausgezogen: ausgezogen, bestaetige: bestaetige, schreiben: schreiben, AN: AN, ONLINE: ONLINE, FASSUNGEN: [], sperre: sperre, bereit: bereit, fehlende: fehlende, datenblatt: datenblatt, vonHand: vonHand };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = RundfunkAntrag;
