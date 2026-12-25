// Belege lesen statt tippen (Auftrag David 25.12.2026, Konzept A3/A5): sucht in erkanntem Text die Angaben, die in Anträgen gebraucht werden. Reiner Rechenteil:
// kein DOM, kein Speicher, kein Netz; der Text wird nicht aufgehoben. Ergebnis ist immer nur ein Vorschlag: Bestätigt wird auf der Seite „Stimmt das so?“ (src/belege-seite.js).
//  lesen(art, text, { tag, unsicher: [Wörter, die die Texterkennung selbst für unsicher hält], text2 (zweiter Durchlauf) })
//    → { art, werte: [{ id, name, wert, sicher, grund }], hinweise: [Satz], namen: Text zum Vergleich mit den Personen des Haushalts, leer: true, wenn nichts zu erkennen war }
//  art: ausweis | lohn | miete | karte
// Grundsätze: Lieber leer als falsch. Mehrere verschiedene Werte, zwei Beträge in einer Zeile oder eine Einmalzahlung im Brutto → kein Wert, sondern ein Satz, warum.
// sicher heißt: Prüfziffer stimmt, oder die Bezeichnung ist eindeutig und die Probe geht auf. Alles andere ist markiert und wird nicht vorausgewählt.
var Belege = (function () {
  'use strict';
  /* global Akte */
  var A = function () { return typeof Akte !== 'undefined' ? Akte : typeof require === 'function' ? require('./akte.js') : null; };
  var MONATE = ['januar', 'februar', 'märz', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'dezember'];
  var NAME = { vor: 'Vorname', nach: 'Nachname', geb: 'Geburtsdatum', staat: 'Staatsangehörigkeit', brutto: 'Lohn brutto im Monat', netto: 'Lohn netto im Monat', monat: 'Monat der Abrechnung', ag: 'Arbeitgeber', rv: 'Rentenversicherungsnummer', steuer: 'Steuer-ID', steuerklasse: 'Steuerklasse',
    grundmiete: 'Miete ohne Nebenkosten und Heizung', nebenkosten: 'Nebenkosten', heizkosten: 'Heizung', gesamtmiete: 'Miete mit allen Kosten', flaeche: 'Wohnfläche in Quadratmetern', vermieter: 'Vermieter', einzug: 'Beginn der Miete', kasse: 'Krankenkasse', vnr: 'Versichertennummer' };
  function txt(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function zeilen(t) { return String(t || '').split(/\r?\n/).map(txt).filter(Boolean); }

  // Beträge einer Zeile in Cent. Nur deutsche Schreibweise mit zwei Nachkommastellen; Mengen (Stunden, m², %) und Teile längerer Zahlen zählen nicht
  function betraege(z) {
    var l = [], re = /\d{1,3}(?:[. ]\d{3})+,\d{2}|\d+,\d{2}/g, m; while ((m = re.exec(z))) {
      var vor = z.charAt(m.index - 1), nach = z.slice(m.index + m[0].length); if (/[\d.,]/.test(vor) || /^[\d,]|^\.\d/.test(nach) || /^\s?(%|std|h\b|stunden|tage|m²|m2|qm)/i.test(nach)) continue;
      l.push({ cent: +m[0].replace(/[. ,]/g, ''), text: m[0], minus: /[-–]\s?$/.test(z.slice(0, m.index)) || /^\s?[-–](\s|$)/.test(nach), an: m.index });
    }
    return l;
  }
  function alsBetrag(cent) { var t = String(Math.floor(cent / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return t + ',' + ('0' + cent % 100).slice(-2); }
  // Zeilen mit einer Bezeichnung → Betrag dahinter. nein: Zeilen, die etwas anderes meinen
  // Ergebnis { cent } | { grund } | null (Bezeichnung kommt nicht vor)
  function suche(zz, ja, nein) {
    var werte = [], zwei = false, ohne = false; zz.forEach(function (z, i) {
      var m = ja.exec(z); if (!m || (nein && nein.test(z))) return; var l = betraege(z).filter(function (b) { return b.an >= m.index; });
      // Betrag allein in der nächsten Zeile (Bezeichnung und Wert untereinander)
      if (!l.length && zz[i + 1] && /^[\s\d.,€-]+(eur|euro)?$/i.test(zz[i + 1])) l = betraege(zz[i + 1]);
      if (!l.length) { ohne = true; return; } if (l.length > 1 && l.some(function (b) { return b.cent !== l[0].cent; })) { zwei = true; return; } if (l[0].minus || !l[0].cent) { ohne = true; return; } werte.push(l[0].cent);
    });
    var v = werte.filter(function (x, i) { return werte.indexOf(x) === i; });
    if (zwei) return { grund: 'In der Zeile stehen mehrere Beträge. Welcher gilt, kann SoLo nicht sicher sagen.' }; if (v.length > 1) return { grund: 'Auf dem Papier stehen dafür verschiedene Beträge.' };
    return v.length ? { cent: v[0] } : ohne ? { grund: 'Der Betrag war nicht lesbar.' } : null;
  }
  function sammler(o) {
    var werte = [], un = (o.unsicher || []).map(function (x) { return String(x).replace(/[^0-9A-Za-zÄÖÜäöüß]/g, ''); }).filter(function (x) { return x.length > 1; });
    return { werte: werte, dazu: function (id, wert, sicher, grund) {
      var k = String(wert || '').replace(/[^0-9A-Za-zÄÖÜäöüß]/g, ''), trub = !!wert && un.some(function (x) { return x === k || (/\d{3}/.test(x) && (k.indexOf(x) >= 0 || x.indexOf(k) >= 0)); });
      werte.push({ id: id, name: NAME[id], wert: wert || '', sicher: !!wert && !!sicher && !trub, grund: grund || (trub ? 'Das war auf dem Foto schlecht zu lesen.' : '') });
    } };
  }
  function datumIn(t) {
    var m = /(\d{1,2})\s?\.\s?(\d{1,2})\s?\.\s?(\d{4})(?!\d)/.exec(t); if (m) return A().datum(m[1] + '.' + m[2] + '.' + m[3]);
    m = /(\d{1,2})\.\s?(januar|februar|märz|maerz|april|mai|juni|juli|august|september|oktober|november|dezember)\s+(\d{4})/i.exec(t); if (!m) return '';
    return A().datum(m[1] + '.' + (MONATE.indexOf(m[2].toLowerCase().replace('ae', 'ä')) + 1) + '.' + m[3]);
  }

  // ---------- Lohnabrechnung ----------
  var KASSEN = /\b(aok|barmer|dak|techniker|ikk|bkk|kkh|hkk|knappschaft|krankenkasse|innungskrankenkasse|betriebskrankenkasse|finanzamt|sparkasse|volksbank|raiffeisen|bank|bic|iban|steuerberat\w*|lohnb[üu]ro|datev|lexware|sage|versicherung|bausparkasse)\b/i;
  var FIRMA = /(\bg?gmbh\b|\bmbh\b|\bag\b|\bkg\b|\bohg\b|\bug\b|\be\.\s?v\.?|\be\.\s?k\.?|\begn?\b|\bstadt [A-ZÄÖÜ]|\bgemeinde [A-ZÄÖÜ]|\blandkreis [A-ZÄÖÜ]|\bklinikum\b)/i;
  var EINMAL = /weihnachtsgeld|urlaubsgeld|einmalzahlung|einmalbezug|einmalige?r? bez|sonderzahlung|gratifikation|pr[äa]mie|\bbonus|tantieme|13\.?\s?(monats)?gehalt|jubil[äa]um|abfindung|nachzahlung|r[üu]ckrechnung|urlaubsabgeltung|inflationsausgleich|sonstiger bezug|provision/i;
  function lohn(zz, o) {
    var s = sammler(o), hin = [], ganz = zz.join('\n');
    var b = suche(zz, /(gesamt-?\s?brutto|brutto-?\s?gesamt|summe\s+brutto|brutto-?\s?(verdienst|bez[üu]ge|entgelt|lohn|gehalt|summe)|monatsbrutto|^brutto\b)/i, /steuer|sv-|sozialvers|\b[krap]v\b|kv-|rv-|av-|pv-|pflichtig|jahr|kumul|aufgelaufen|bisher|stunde|std|pausch|netto/i);
    var n = suche(zz, /(netto-?\s?(verdienst|lohn|gehalt|bez[üu]ge|entgelt)|gesetzliches\s+netto|summe\s+netto|^netto\b)/i, /abz[üu]g|be-?\s?(\/|und)\s?abz|auszahl|[üu]berweis|jahr|kumul|aufgelaufen|bisher|stunde/i);
    var a = suche(zz, /(auszahlung(sbetrag)?|auszuzahlen|[üu]berweisung(sbetrag)?|zahlbetrag)/i, /datum|jahr/i);
    var einmal = zz.filter(function (z) { return EINMAL.test(z) && betraege(z).some(function (x) { return x.cent && !x.minus; }); });
    // Eine Einmalzahlung steckt im Brutto dieses Monats: Der Monatslohn ist dann ein anderer. Nicht ausrechnen, sondern leer lassen
    if (einmal.length && b && b.cent) b = { grund: 'Darin steckt wahrscheinlich eine einmalige Zahlung (' + txt(einmal[0].replace(/[\d.,€%-]+/g, ' ')).slice(0, 40) + '). Trage den Lohn ohne sie ein.' };
    if (einmal.length && n && n.cent) n = { grund: 'In diesem Monat gab es eine einmalige Zahlung. Der normale Nettolohn ist niedriger.' };
    if (b && b.cent && n && n.cent && n.cent > b.cent) { b = n = { grund: 'Netto wäre höher als brutto. Da stimmt etwas nicht.' }; }
    var probe = !!(b && b.cent && n && n.cent && n.cent * 100 >= b.cent * 35); // ohne lesbares Netto fehlt die Gegenprobe
    if (b) s.dazu('brutto', b.cent ? alsBetrag(b.cent) : '', probe, b.grund || (probe ? '' : 'Zur Probe fehlt der Nettolohn. Vergleiche den Betrag mit dem Papier.'));
    if (n) s.dazu('netto', n.cent ? alsBetrag(n.cent) : '', probe, n.grund || (probe ? '' : 'Zur Probe fehlt der Bruttolohn. Vergleiche den Betrag mit dem Papier.'));
    else if (a && a.cent) s.dazu('netto', '', false, 'Lesbar war nur der Betrag, der ausgezahlt wird. Davon kann schon etwas abgezogen sein, zum Beispiel ein Vorschuss oder eine Pfändung.');
    if (n && n.cent && a && a.cent && a.cent !== n.cent) hin.push('Ausgezahlt wird ein anderer Betrag als der Nettolohn (' + alsBetrag(a.cent) + ' €). Oft liegt das an Vorschuss, Pfändung oder Sparen über die Firma.');
    var mo = monat(zz, o.tag); if (mo) { s.dazu('monat', mo.wert, mo.sicher, mo.grund); if (mo.alt) hin.push('Diese Abrechnung ist schon älter. Das Amt will meist die neuesten sehen.'); if (mo.kommt) hin.push('Der Monat auf der Abrechnung liegt in der Zukunft. Prüfe, ob er richtig gelesen ist.'); }
    var ag = arbeitgeber(zz); if (ag) s.dazu('ag', ag.wert, ag.sicher, ag.grund);
    var rv = nummern(ganz, /\d{2}\s?\d{6}\s?[A-Z]\s?\d{2}\s?\d/g, A().rente); if (rv) s.dazu('rv', rv.length === 1 ? rv[0] : '', true, rv.length === 1 ? '' : 'Auf dem Papier stehen mehrere solche Nummern.');
    var st = nummern(zz.filter(function (z) { return /steuer|ident|id-?nr|idnr/i.test(z); }).join('\n'), /\d{2}\s?\d{3}\s?\d{3}\s?\d{3}/g, A().steuer); if (st) s.dazu('steuer', st.length === 1 ? st[0] : '', true, st.length === 1 ? '' : 'Auf dem Papier stehen mehrere solche Nummern.');
    var kl = []; zz.forEach(function (z) { var m = /(?:steuerklasse|steuer-?kl\.?|st\.?\s?-?kl\.?|stkl\.?)\s*[:.]?\s*(III|II|IV|VI|V|I|[1-6])(?![\dA-Za-z,.]\d?)/i.exec(z); if (m) { var k = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6 }[m[1].toUpperCase()] || +m[1]; if (kl.indexOf(k) < 0) kl.push(k); } });
    if (kl.length) s.dazu('steuerklasse', kl.length === 1 ? String(kl[0]) : '', true, kl.length === 1 ? '' : 'Auf dem Papier stehen verschiedene Steuerklassen.');
    return { werte: s.werte, hinweise: hin, gebRv: rv && rv.length === 1 ? rv[0].slice(2, 8) : '' };
  }
  // Nummern mit Prüfziffer: nur gültige, jede einmal; null, wenn keine
  function nummern(t, re, pruef) { var l = []; (t.toUpperCase().match(re) || []).forEach(function (x) { var v = pruef(x); if (v && l.indexOf(v) < 0) l.push(v); }); return l.length ? l : null; }
  function monat(zz, tag) {
    var l = [], stark = []; zz.forEach(function (z) {
      if (/geb|eintritt|austritt|steuer-?id|jahressteuer|druck/i.test(z)) return; var re = /(januar|februar|märz|maerz|april|mai|juni|juli|august|september|oktober|november|dezember)\s+(20\d{2})(?!\d)/gi, m, da = [];
      while ((m = re.exec(z))) da.push(MONATE.indexOf(m[1].toLowerCase().replace('ae', 'ä')) + 1 + '.' + m[2]); var re2 = /(^|[^\d.])(0?[1-9]|1[0-2])\s?[./]\s?(20\d{2})(?!\d)/g; while ((m = re2.exec(z))) da.push(+m[2] + '.' + m[3]);
      da.forEach(function (x) { if (l.indexOf(x) < 0) l.push(x); if (/abrechnung|monat|zeitraum|f[üu]r\b|bez[üu]ge|entgelt|verdienst/i.test(z) && stark.indexOf(x) < 0) stark.push(x); });
    });
    var w = stark.length ? stark : l; if (!w.length) return null; if (w.length > 1) return { wert: '', grund: 'Auf dem Papier stehen mehrere Monate.' };
    var p = w[0].split('.'), lage = tag ? (+tag.slice(0, 4) - +p[1]) * 12 + +tag.slice(5, 7) - +p[0] : 0; return { wert: ('0' + p[0]).slice(-2) + '.' + p[1], sicher: !!stark.length && lage >= 0, grund: '', alt: lage > 3, kommt: lage < 0 };
  }
  function arbeitgeber(zz) {
    var fest = '', l = []; zz.forEach(function (z, i) {
      var m = /^(?:arbeitgeber(?:in)?|firma)\s*:?\s*(.*)$/i.exec(z); if (m && !fest && !/anteil|beitr|nummer|nr\b|brutto|zusch/i.test(z)) { var v = txt(m[1]) || (zz[i + 1] || ''); if (/[A-Za-zÄÖÜäöü]{3}/.test(v) && !betraege(v).length && !KASSEN.test(v)) fest = v; }
      if (FIRMA.test(z) && !KASSEN.test(z) && !betraege(z).length && !/ag-?\s?(anteil|beitr|brutto|zusch)|anteil/i.test(z) && z.length < 90) l.push(z);
    });
    var kurz = function (v) { return txt(v.split(/\s[·•|*]\s|\s[-–]\s|,\s?(?=[^,]*\d)/)[0]).slice(0, 60); };
    if (fest) return { wert: kurz(fest), sicher: true, grund: '' }; l = l.map(kurz).filter(function (x, i, y) { return x && y.indexOf(x) === i; });
    return !l.length ? null : l.length === 1 ? { wert: l[0], sicher: false, grund: 'SoLo hat das am Firmennamen erkannt. Prüfe, ob es wirklich dein Arbeitgeber ist.' } : { wert: '', grund: 'Auf dem Papier stehen mehrere Firmen.' };
  }

  // ---------- Mietvertrag, Mietbescheinigung ----------
  function miete(zz, o) {
    var s = sammler(o), hin = [], weg = /kaution|sicherheit|je\s?(m²|m2|qm)|pro\s?(m²|m2|qm|quadrat)|\/\s?(m²|m2|qm)|erh[öo]h|bisher|alte?\s+(miete|grund)|vergleich|j[äa]hrlich|im jahr|p\.\s?a\.|abrechnung|nachzahlung|guthaben|mahn|r[üu]ckstand/i;
    var k = suche(zz, /(grund-?|(netto-?\s?)?kalt-?|nettokalt-?)miete/i, new RegExp(weg.source + '|brutto-?\\s?kalt|warm-?miete', 'i'));
    // Heizung und Nebenkosten in einer Zeile = ein Betrag für beides; „Nebenkosten ohne Heizung“ sind reine Nebenkosten
    var beides = '^(?!.*ohne\\s+(die\\s+)?heiz)(?=.*(neben|betriebs))(?=.*heiz).*', zusammen = suche(zz, new RegExp(beides, 'i'), weg);
    var n = suche(zz, /(neben|betriebs)-?kosten/i, new RegExp(weg.source + '|' + beides, 'i')), h = suche(zz, /heiz(ung|kosten)/i, new RegExp(weg.source + '|neben|betriebs', 'i'));
    var g = suche(zz, /(gesamt-?\s?miete|warm-?\s?miete|miete\s+(gesamt|insgesamt|warm)|monatlich\s+(zu\s+zahlen|insgesamt)|gesamt(betrag|zahlung)?\b|insgesamt)/i, weg);
    if (/brutto-?\s?kalt-?miete/i.test(zz.join('\n')) && !k) { k = { grund: 'Auf dem Papier steht nur die Bruttokaltmiete. Darin stecken schon Nebenkosten.' }; }
    if (zusammen) { var z2 = 'Nebenkosten und Heizung stehen in einem Betrag' + (zusammen.cent ? ' (' + alsBetrag(zusammen.cent) + ' €)' : '') + '. Frag beim Vermieter nach, wie viel davon Heizung ist.'; if (!n || !n.cent) n = { grund: z2 }; if (!h || !h.cent) h = { grund: z2 }; }
    var extra = zz.reduce(function (x, z) { if (!/garage|stellplatz|k[üu]che|m[öo]bel|zuschlag|kabel|strom/i.test(z) || weg.test(z)) return x; var l = betraege(z); if (l.length === 1 && l[0].cent) { hin.push('Extra auf dem Papier: ' + z.slice(0, 70) + '. Das gehört nicht zur Miete und wird extra gefragt.'); return x + l[0].cent; } return x; }, 0);
    // Probe: Teile zusammen = Gesamtmiete. Stimmt sie nicht, ist keiner der Beträge sicher
    var teile = [k, n, h, zusammen].reduce(function (x, y) { return x + (y && y.cent || 0); }, 0), auf = !!(k && k.cent && g && g.cent && (teile === g.cent || teile + extra === g.cent)), falsch = !!(k && k.cent && g && g.cent && !auf);
    if (falsch) hin.push('Die einzelnen Beträge ergeben zusammen nicht die Gesamtmiete auf dem Papier (' + alsBetrag(g.cent) + ' €). Vergleiche jeden Betrag.');
    [['grundmiete', k], ['nebenkosten', n], ['heizkosten', h]].forEach(function (x) { if (x[1]) s.dazu(x[0], x[1].cent ? alsBetrag(x[1].cent) : '', auf, x[1].grund || (auf ? '' : falsch ? 'Die Summe geht nicht auf.' : 'Zur Probe fehlt die Gesamtmiete. Vergleiche den Betrag mit dem Papier.')); });
    if (g && g.cent) s.dazu('gesamtmiete', alsBetrag(g.cent), auf);
    if (/warm-?\s?wasser/i.test(zz.filter(function (z) { return /heiz/i.test(z); }).join('\n'))) hin.push('Im Betrag für die Heizung ist wahrscheinlich auch das warme Wasser.');
    var fl = [], flFest = []; zz.forEach(function (z) { if (/garten|keller|nutzfl|grundst|garage|balkon|terrasse|(€|eur)\s?(\/|je|pro)/i.test(z)) return; var re = /(\d{1,3}(?:[,.]\d{1,2})?)\s?(m²|m2|qm|quadratmeter)/gi, m; while ((m = re.exec(z))) { if (/[\d.,]/.test(z.charAt(m.index - 1))) continue; var v = m[1].replace('.', ',').replace(/,0+$/, '').replace(/(,\d)0$/, '$1').replace(/^0+/, ''); if (parseFloat(v.replace(',', '.')) < 8) continue; if (fl.indexOf(v) < 0) fl.push(v); if (/wohnfl|gr[öo](ß|ss)e|gesamtfl/i.test(z) && flFest.indexOf(v) < 0) flFest.push(v); } });
    var f2 = flFest.length ? flFest : fl; if (f2.length) s.dazu('flaeche', f2.length === 1 ? f2[0] : '', !!flFest.length, f2.length > 1 ? 'Auf dem Papier stehen verschiedene Größen.' : flFest.length ? '' : 'Es ist nicht klar, ob das die ganze Wohnung ist.');
    var ei = []; zz.forEach(function (z, i) { if (!/mietbeginn|beginn(t)?\b.*miet|miet(verh[äa]ltnis|verh[äa]ltni|zeit|vertrag)\w*\s.*(beginn|ab dem|l[äa]uft)|einzug|eingezogen|bezogen (am|seit)|beginn des miet/i.test(z) || /einzugserm|erh[öo]h/i.test(z)) return; var m = /mietbeginn|beginn\w*|einzug\w*|eingezogen|bezogen|ab dem|l[äa]uft/i.exec(z), d = datumIn(z.slice(m ? m.index : 0)) || datumIn(zz[i + 1] || ''); if (d && ei.indexOf(d) < 0) ei.push(d); });
    if (ei.length) s.dazu('einzug', ei.length === 1 ? ei[0] : '', true, ei.length > 1 ? 'Auf dem Papier stehen verschiedene Tage.' : '');
    var vm = ''; zz.forEach(function (z, i) { var m = /^(?:der |die )?vermieter(?:in|\/in)?\s*(?:\(name\))?\s*:\s*(.*)$/i.exec(z) || /^(vermieter(?:in|\/in)?)$/i.exec(z); if (!m || vm) return; var v = /^vermieter/i.test(m[1]) ? zz[i + 1] || '' : txt(m[1]) || zz[i + 1] || ''; if (/[A-Za-zÄÖÜäöü]{3}/.test(v) && !/^mieter|^und$/i.test(v) && !betraege(v).length) vm = v.replace(/^(herrn?|frau)\s+/i, '').slice(0, 80); });
    if (vm) s.dazu('vermieter', vm, false, 'Prüfe die Schreibweise.');
    if (/entwurf|muster(miet)?vertrag/i.test(zz.slice(0, 5).join(' '))) hin.push('Das sieht nach einem Entwurf oder Muster aus. Nimm den unterschriebenen Vertrag.');
    if (/mieterh[öo]hung|staffelmiete|indexmiete/i.test(zz.join('\n'))) hin.push('Die Miete kann seitdem gestiegen sein. Es zählt, was du jetzt zahlst.');
    if (vertragAlt(ei, o.tag)) hin.push('Der Vertrag ist schon älter. Es zählt, was du jetzt zahlst.');
    return { werte: s.werte, hinweise: hin };
  }
  function vertragAlt(ei, tag) { return ei.length === 1 && !!tag && +tag.slice(0, 4) - +ei[0].slice(-4) >= 2; }

  // ---------- Versichertenkarte ----------
  // Unveränderlicher Teil der Krankenversichertennummer: Buchstabe, acht Ziffern, Prüfziffer (Buchstabe als zwei Ziffern, Gewichte 1 und 2, Quersummen, Rest durch 10)
  function kvnr(v) {
    var t = txt(v).replace(/\s/g, '').toUpperCase(); if (!/^[A-Z]\d{9}$/.test(t)) return ''; var z = ('0' + (t.charCodeAt(0) - 64)).slice(-2) + t.slice(1, 9), q = 0;
    for (var i = 0; i < 10; i++) { var y = +z.charAt(i) * (i % 2 + 1); q += Math.floor(y / 10) + y % 10; } return q % 10 === +t.charAt(9) ? t : '';
  }
  var KASSE = [[/\baok\b/i, 'AOK'], [/techniker krankenkasse|\btk\b|die techniker/i, 'Techniker Krankenkasse'], [/\bbarmer\b/i, 'BARMER'], [/\bdak\b/i, 'DAK-Gesundheit'], [/\bkkh\b|kaufm[äa]nnische krankenkasse/i, 'KKH Kaufmännische Krankenkasse'], [/\bhkk\b/i, 'hkk Krankenkasse'], [/\bhek\b|hanseatische krankenkasse/i, 'HEK Hanseatische Krankenkasse'],
    [/\bknappschaft\b/i, 'KNAPPSCHAFT'], [/\bikk\b/i, 'IKK'], [/\bbkk\b|betriebskrankenkasse/i, 'BKK'], [/\bsbk\b/i, 'SBK Siemens-Betriebskrankenkasse'], [/\bsvlfg\b/i, 'SVLFG'], [/\bmhplus\b/i, 'mhplus Krankenkasse'], [/\bviactiv\b/i, 'VIACTIV Krankenkasse'], [/\baudi bkk\b/i, 'Audi BKK']];
  function karte(zz, o) {
    var s = sammler(o), hin = [], da = []; zz.forEach(function (z) { KASSE.forEach(function (k) { if (!k[0].test(z)) return; var n = k[1]; if (/^(AOK|IKK|BKK)$/.test(n)) { n = txt(z.replace(/[^A-Za-zÄÖÜäöüß \-/+.]/g, ' ')).slice(0, 60); if (n.length < 5) n = k[1]; } da.push([k[1], n]); }); });
    var arten = da.map(function (x) { return x[0]; }).filter(function (x, i, l) { return l.indexOf(x) === i; }); if (arten.indexOf('Audi BKK') >= 0) arten = ['Audi BKK'];
    if (arten.length) { var namen = da.filter(function (x) { return x[0] === arten[0]; }).map(function (x) { return x[1]; }).sort(function (a, b) { return b.length - a.length; }), offen = /^(AOK|IKK|BKK)$/.test(namen[0]); s.dazu('kasse', arten.length === 1 ? namen[0] : '', arten.length === 1 && !offen, arten.length > 1 ? 'SoLo hat mehrere Krankenkassen gelesen.' : offen ? 'Hier gibt es mehrere Kassen mit ähnlichem Namen. Ergänze den ganzen Namen.' : ''); }
    var l = nummern(zz.join('\n'), /(?:^|[^A-Z0-9])([A-Z]\s?\d{3}\s?\d{3}\s?\d{3})(?!\d)/gm, function (x) { return kvnr(x.replace(/^[^A-Z0-9]/, '')); }); if (l) s.dazu('vnr', l.length === 1 ? l[0] : '', true, l.length === 1 ? '' : 'SoLo hat mehrere Nummern gelesen.');
    else if (/versichertennummer|versicherten-?nr/i.test(zz.join('\n'))) s.dazu('vnr', '', false, 'Die Nummer war nicht sicher lesbar: ein Buchstabe und neun Ziffern.');
    if (/european health|europ[äa]ische krankenversicherungskarte/i.test(zz.join('\n')) && !l) hin.push('Das ist die Rückseite. Fotografiere die Vorderseite mit deinem Namen.');
    return { werte: s.werte, hinweise: hin };
  }

  // ---------- Ausweis: nur mit gültigen Prüfziffern (src/akte.js) ----------
  function ausweis(text, o) {
    var r = A().ausweis(text, o.tag), s = sammler({}); if (!r) return { werte: [], hinweise: ['Das war nicht sicher lesbar. Fotografiere die Rückseite mit den drei Zeilen aus Buchstaben und <<< noch einmal. Halte das Handy gerade und achte auf gutes Licht.'] };
    var laut = r.namePruefen ? 'Im Ausweis stehen hier keine Umlaute. Prüfe ä, ö, ü und ß.' : r.gekuerzt ? 'Der Name ist im Ausweis abgekürzt. Ergänze ihn.' : '', x = A().alter(r.geb, o.tag), jung = o.erwachsen && x !== null && x < 15;
    s.dazu('vor', r.vor, !laut, laut); s.dazu('nach', r.nach, !laut, laut); s.dazu('geb', jung ? '' : r.geb, true, jung ? 'Das Jahrhundert ist nicht klar. Trage das Datum selbst ein.' : ''); if (r.staat) s.dazu('staat', r.staat, true); else s.dazu('staat', '', false, 'Dieses Land kennt SoLo nicht. Trage die Staatsangehörigkeit selbst ein.');
    return { werte: s.werte, hinweise: [], mrz: { vor: r.vor, nach: r.nach, geb: r.geb } };
  }

  // Zwei Durchläufe der Texterkennung: Was verschieden gelesen wurde, bleibt leer; was nur einer las, ist nicht sicher
  function abgleich(r1, r2) {
    var l = r1.werte.map(function (w) { var v = r2.werte.filter(function (y) { return y.id === w.id; })[0]; if (!v || !v.wert || !w.wert) return w.wert ? Object.assign({}, w, { sicher: false, grund: w.grund || 'Das war auf dem Foto schlecht zu lesen.' }) : v && v.wert && !w.grund ? Object.assign({}, v, { sicher: false }) : w; return v.wert === w.wert ? Object.assign({}, w, { sicher: w.sicher || v.sicher, grund: w.sicher || v.sicher ? '' : w.grund }) : { id: w.id, name: w.name, wert: '', sicher: false, grund: 'Das Foto ließ sich hier nicht eindeutig lesen.' }; });
    r2.werte.forEach(function (v) { if (!l.some(function (w) { return w.id === v.id; })) l.push(Object.assign({}, v, { sicher: false, grund: v.grund || 'Das war auf dem Foto schlecht zu lesen.' })); }); return Object.assign({}, r1, { werte: l });
  }
  function einmal(art, text, o) { var zz = zeilen(text); return art === 'ausweis' ? ausweis(text, o) : art === 'lohn' ? lohn(zz, o) : art === 'miete' ? miete(zz, o) : karte(zz, o); }
  // Ist es überhaupt so ein Papier? Sonst würden Beträge aus einem Bescheid oder Kontoauszug als Lohn oder Miete gelesen
  var ART = { lohn: /(lohn|gehalts?|entgelt|verdienst|bez[üu]ge)-?\s?(abrechnung|nachweis|bescheinigung|mitteilung)|abrechnung der (brutto|bez)|brutto-?\s?\/?\s?netto|gehaltszettel/i, miete: /miet(vertrag|bescheinigung|verh[äa]ltnis)|bescheinigung des vermieters|wohnungsgeberbest|mietsache|mieterh[öo]hung/i };
  var FREMD = { lohn: /bescheid\b|kontoauszug|lohnsteuerbescheinigung|steuerbescheid/i, miete: /bescheid\b|kontoauszug|nebenkostenabrechnung|betriebskostenabrechnung|heizkostenabrechnung/i };
  function lesen(art, text, o) {
    o = o || {}; var r = einmal(art, text, o); if (o.text2 && art !== 'ausweis') r = abgleich(r, einmal(art, o.text2, o));
    if (ART[art] && r.werte.length) { var kopf = zeilen(text).slice(0, 12).join('\n'), fremd = FREMD[art].test(kopf) && !ART[art].test(kopf); if (fremd || !ART[art].test(text)) { r.werte = r.werte.map(function (w) { return Object.assign({}, w, { sicher: false, grund: w.grund || 'SoLo ist nicht sicher, ob das das richtige Papier ist.' }); }); r.hinweise.unshift(art === 'lohn' ? 'Das sieht nicht wie eine Lohnabrechnung aus. Prüfe jeden Wert.' : 'Das sieht nicht wie ein Mietvertrag oder eine Mietbescheinigung aus. Prüfe jeden Wert.'); } }
    return { art: art, werte: r.werte, hinweise: r.hinweise, leer: !r.werte.some(function (w) { return w.wert; }), mrz: r.mrz || null, gebRv: r.gebRv || '', plz: art === 'miete' ? (String(text).match(/(^|[^\d])\d{5}(?=\s+[A-ZÄÖÜ][a-zäöü])/gm) || []).map(function (x) { return x.replace(/\D/g, ''); }) : [] };
  }

  // Zu wem gehört das Papier? personen der Akte, gewählt: i. → { passt: true } | { andere: Nummer } | { fremd: true } | { offen: true }
  // Vorname und Nachname müssen beide dastehen; gleiche Namen (Vater und Sohn) sind offen
  function glatt(t) { return String(t || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function wem(erg, text, personen, i) {
    var t = ' ' + glatt(text) + ' ', g = function (p) { var d = A().datum(p.geb); return d ? d.slice(0, 2) + d.slice(3, 5) + d.slice(8) : ''; };
    if (erg.mrz) t = ' ' + glatt(erg.mrz.vor + ' ' + erg.mrz.nach) + ' ';
    var da = personen.map(function (p) { var v = glatt(p.vor).split(' ')[0], n = glatt(p.nach); return !!v && !!n && t.indexOf(' ' + v + ' ') >= 0 && t.indexOf(' ' + n + ' ') >= 0; });
    // Geburtstag in der Rentenversicherungsnummer: schlägt den Namen (Vater und Sohn heißen gleich)
    if (erg.gebRv) { var nach = personen.map(function (p) { return !!g(p) && g(p) === erg.gebRv; }), wn = nach.indexOf(true); if (nach[i] && (da[i] || !da.some(Boolean))) return { passt: true }; if (wn >= 0 && !nach[i]) return { andere: wn }; if (g(personen[i]) && !nach[i]) return { fremd: true }; }
    if (da[i]) return da.filter(Boolean).length > 1 && erg.art !== 'miete' ? { offen: true } : { passt: true }; var a = da.indexOf(true); if (a >= 0) return { andere: a };
    return erg.mrz && txt(personen[i].vor) && txt(personen[i].nach) ? { fremd: true } : { offen: true };
  }
  return { lesen: lesen, wem: wem, kvnr: kvnr, betraege: betraege, glatt: glatt, NAME: NAME };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Belege;
