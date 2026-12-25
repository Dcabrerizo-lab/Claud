// „So haben wir gerechnet“ und „Was wäre, wenn?“ für Beratungsstellen (Auftrag 25.12.2026; Stil nach dem freigegebenen PC-Entwurf „Anträge“). Eigenständiger Baustein:
//   zeige(container, ergebnis, id)      beides untereinander, mit Auswahl der Leistung (für den Reiter „Ergebnis“ im Arbeitsplatz am PC); id: vorgewählte Leistung, freiwillig
//   rechenweg(container, ergebnis, id)  nur der Rechenweg einer Leistung (Karte)
//   wasWenn(container, ergebnis)        nur „Was wäre, wenn?“
//   ergebnis: { out: Rules.evaluate(angaben), angaben }. init(ctx): { an(), name(id), drucken(element, titel), sprache() freiwillig }
// Ohne ctx.an() (Beratungsmodus mit gültiger Lizenz, nicht in der Ansicht für Ratsuchende) wird nichts gezeichnet, auch nicht bei direktem Aufruf (Test [rechenweg-app]).
// Gerechnet wird hier nichts: Zeilen aus src/rechenweg.js, Vergleich aus src/mehrarbeit.js wasWaereWenn. „Was wäre, wenn?“ liest die Angaben des Falls nur; nichts wird gespeichert oder übernommen.
// Texte zuerst Deutsch: TEXTE[Sprache][Schlüssel]; weitere Sprachen nur hier ergänzen (SPRACHEN), fehlt ein Text, gilt Deutsch. Die Texte der Rechenschritte stehen in Rechenweg.TEXTE, die der Hinweise in Mehrarbeit.WW_TEXTE.
/* exported RechenwegApp */
var RechenwegApp = (function () {
  'use strict';
  var TEXTE = { de: {
    'rw.h': 'So haben wir gerechnet', 'rw.leistung': 'Leistung', 'rw.schritt': 'Schritt', 'rw.betrag': 'Betrag', 'rw.paragraf': 'Paragraf', 'rw.geschaetzt': 'geschätzt', 'rw.drucken': 'Rechenweg drucken',
    'rw.keiner': 'Hier gibt es keinen Rechenweg, weil die Karte keinen Betrag aus einer Rechnung nennt.',
    'rw.fuss': 'Alle Beträge gelten im Monat. Das ist eine Schätzung mit den Angaben im Fall. Das Amt rechnet selbst und kann zu einem anderen Betrag kommen.',
    'rw.stufe': 'Die Mietenstufe fehlt. Darum rechnet SoLo hier mit einer Annahme. Trag die Postleitzahl ein, dann wird es genauer.',
    'seite.eins': '', 'seite.von': 'Vorsichtig gerechnet (unterer Betrag)', 'seite.bis': 'Günstig gerechnet (oberer Betrag)', 'seite.mind': 'Mindestens so viel',
    'seite.nein': 'Darum ist es unwahrscheinlich', 'seite.offen': 'Rechnung ohne Betrag auf der Karte', 'seite.satz': '',
    'block.bedarf': 'So viel ist nötig', 'block.einkEltern': 'Einkommen der Erwachsenen', 'block.einkommen': 'Einkommen, das zählt', 'block.miete': 'Miete, die zählt', 'block.minderung': 'Abzug wegen Einkommen der Eltern',
    'block.kinder': 'Abzug wegen Einkommen der Kinder', 'block.satz': 'Betrag für ein Kind', 'block.rest': 'Was schon gezahlt wird', 'block.ergebnis': 'Ergebnis',
    'ww.h': 'Was wäre, wenn?', 'ww.probe': 'Nur zum Ausprobieren. Die Angaben im Fall bleiben, wie sie sind.', 'ww.was': 'Was ändert sich?', 'ww.waehlen': 'Bitte wählen',
    'art.miete': 'Umzug oder neue Miete', 'art.partnerEin': 'Partner zieht ein', 'art.partnerAus': 'Partner zieht aus', 'art.kindEin': 'Kind zieht ein', 'art.kindAus': 'Kind zieht aus', 'art.baby': 'Ein Baby kommt',
    'art.lohn': 'Der Lohn ändert sich', 'art.unterhalt': 'Unterhalt für die Kinder fällt weg',
    'f.miete': 'Neue Miete mit Heizung im Monat', 'f.mieteAus': 'Miete danach (leer lassen, wenn sie gleich bleibt)', 'f.wer': 'Wer zieht ein?', 'f.wer.neu': 'Neuer Partner, nicht verheiratet',
    'f.wer.ehe': 'Verheiratet oder eingetragene Partnerschaft', 'f.wer.eltern': 'Der andere Elternteil eines Kindes', 'f.lohnP': 'Lohn dieser Person brutto im Monat (0, wenn keiner)', 'f.alter': 'Wie alt ist das Kind? (0 bis 24)',
    'f.ausb': 'Geht das Kind zur Schule, macht es eine Ausbildung oder studiert es?', 'f.ausb.ja': 'Ja', 'f.ausb.nein': 'Nein', 'f.ausb.weiss': 'Weiß ich nicht', 'f.lohn': 'Neuer Lohn brutto im Monat (heute {b})',
    'ww.gehtNicht': 'Das passt nicht zu den Angaben im Fall. Bitte prüf die Eingabe.', 'ww.kindFehlt': 'Ein Kind in diesem Alter steht nicht im Fall.',
    'ww.lohnGeht': 'Das lässt sich hier nicht ausrechnen: Der Lohn ist gleich, oder im Fall steht schon ein anderes Einkommen.',
    'erg.gesamt': 'Geld im Monat insgesamt', 'erg.nachMiete': 'Nach Abzug der Miete', 'erg.nachMieteK': 'nach Abzug der Miete', 'erg.gleich': 'gleich viel', 'erg.mehr': '{b} mehr', 'erg.weniger': '{b} weniger',
    'erg.zwischen': 'voraussichtlich zwischen {von} und {bis}', 'erg.etwa': 'voraussichtlich etwa {von}', 'erg.etwaMiete': 'voraussichtlich etwa {von}, je nachdem, wie viel Miete das Amt anerkennt',
    'erg.ja': 'Wenn es bewilligt wird', 'erg.nein': 'Wenn es nicht bewilligt wird', 'erg.moeglich': 'Vorher und nachher nur möglich: {namen}. Darum zwei Fälle.',
    'erg.anders': 'Bei einer Ablehnung kann eine andere Leistung möglich sein. Prüf den Fall dann neu.', 'erg.keine': 'Eine Summe können wir hier nicht nennen. Der Betrag steht nicht fest bei: {namen}.',
    'erg.keineOhne': 'Eine Summe können wir hier nicht nennen, weil Angaben fehlen oder ein Betrag nicht feststeht.',
    'tab.was': 'Leistung', 'tab.heute': 'Heute', 'tab.danach': 'Danach', 'tab.netto': 'Einkommen netto', 'tab.miete': 'Miete mit Heizung', 'tab.nichts': 'Bei den Leistungen ändert sich nichts.',
    'st.nein': 'nein', 'st.moeglich': 'möglich', 'st.offen': 'ja, Betrag offen', 'st.weg': 'nur statt des üblichen Wegs', 'st.fehlt': 'Angabe fehlt', 'st.drin': 'in der Grundsicherung enthalten', 'st.bis': '{a} bis {b}', 'st.mbetrag': 'möglich, {b}',
    'pf.kopf': 'Es hängt davon ab, welche Hilfe bewilligt wird:', 'pf.kopfKg': 'Es hängt davon ab, ob es für das Kind Kindergeld gibt:', 'pf.kopfUvg': 'Es hängt davon ab, ob der Unterhaltsvorschuss bewilligt wird:', 'pf.und': ' und ',
    'pf.mit': 'Mit {nach}', 'pf.statt': '{nach} statt {vor}', 'pf.neu': '{nach}, neu dazu', 'pf.weg': 'Ohne {vor}', 'pf.ohne': 'Wenn du heute und danach keine dieser Hilfen bekommst', 'pf.danach0': 'Wenn danach keine Hilfe mehr bewilligt wird', 'pf.nachMiete': 'Geld im Monat nach Abzug der Miete:', 'pf.gesamt': 'Geld im Monat insgesamt:', 'pf.nur': 'Ohne weitere Hilfen',
    'pf.kg.mit': 'mit Kindergeld für dieses Kind', 'pf.kg.ohne': 'ohne Kindergeld für dieses Kind', 'pf.uvg.mit': 'mit Unterhaltsvorschuss', 'pf.uvg.ohne': 'ohne Unterhaltsvorschuss',
    'pf.etwa': 'etwa {x}', 'pf.mehr': 'etwa {a} bis {b} mehr', 'pf.weniger': 'etwa {a} bis {b} weniger', 'pf.beides': 'etwa {a} bis {b}', 'pf.ungenau': 'nicht genau berechenbar', 'pf.ungenauBis': 'nicht genau berechenbar, auch bis zu {b} weniger möglich', 'pf.kuerzung': 'Erkennt das Amt die Miete nicht ganz an, hast du beim {name} zusätzlich bis zu {b} weniger.',
    'pf.schlecht': 'Im ungünstigsten Fall hast du bis zu {b} weniger.', 'pf.schlechtHilfe': 'Im ungünstigsten Fall, wenn du heute Hilfen bekommst und danach nicht mehr alle bewilligt werden: bis zu {b} weniger.', 'pf.schlechtOffen': 'Wie viel im ungünstigsten Fall fehlt, lässt sich hier nicht sagen. Fällt eine Hilfe weg, die du heute bekommst, fehlt ihr ganzer Betrag.', 'pf.keiner': 'Das lässt sich hier nicht genau berechnen. Zu viel hängt davon ab, welche Hilfen bewilligt werden.', 'erg.gesamtK': 'Vor Abzug der Miete: {x}',
    'st.hoechstens': 'bis zu {b}', 'st.mhoechstens': 'möglich, bis zu {b}', 'st.mind': 'mindestens {a}', 'st.mmind': 'möglich, mindestens {a}',
    'erg.neu': 'Voraussichtlich neu dazu: {namen}. Dafür ist ein Antrag nötig.', 'erg.weg': 'Fällt voraussichtlich weg: {namen}.', 'erg.auch': 'Auch neu prüfen: {namen}.', 'erg.hinweise': 'Bitte beachten'
  } };
  var SPRACHEN = ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'];
  var ctx = null, nr = 0, NB = '\u00a0';
  function t(k, p) {
    var l = ctx && ctx.sprache ? ctx.sprache() : 'de', s = (TEXTE[l] || TEXTE.de)[k]; if (s == null) s = TEXTE.de[k]; if (s == null) s = Mehrarbeit.WW_TEXTE[k]; if (s == null) s = k;
    return p ? s.replace(/\{(\w+)\}/g, function (m, x) { return p[x] == null ? m : p[x]; }) : s;
  }
  function an() { return !!ctx && !!ctx.an(); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function name(id) { return ctx.name(id); }
  function namen(l) { return l.map(name).join(', '); }
  function cent(x) { return Math.abs(x).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + NB + '€'; }
  function euro(x) { return Math.abs(x).toLocaleString('de-DE', { maximumFractionDigits: 0 }) + NB + '€'; }
  function leer(b) { b.textContent = ''; b.lang = 'de'; b.dir = 'ltr'; b.classList.add('rw'); }

  // ---------- Rechenweg ----------
  function wert(z) { return (z.art === 'abzug' || z.betrag < 0 ? '−' + NB : '') + cent(z.betrag); }
  function fett(z) { return z.art === 'summe' || z.art === 'ergebnis'; }
  function text(z) { return z.text + (z.schaetzung && z.art !== 'ergebnis' && !/geschätzt/i.test(z.text) ? ' (' + t('rw.geschaetzt') + ')' : ''); }
  function kopfzeile(l) { var h = el('tr'), th = el('thead'); l.forEach(function (x) { var c = el('th', x[1], t(x[0])); c.scope = 'col'; h.appendChild(c); }); th.appendChild(h); return th; }
  function tabelle(s) {
    var w = el('div', 'rw-w'), tb = el('table', 'rw-tab'), body = null, block = null; tb.appendChild(kopfzeile([['rw.schritt', ''], ['rw.betrag', 'rw-z'], ['rw.paragraf', 'rw-p']]));
    s.zeilen.forEach(function (z) {
      if (z.block !== block) { block = z.block; body = el('tbody'); var k = el('tr', 'rw-block'), kc = el('th', '', t('block.' + block)); kc.colSpan = 3; kc.scope = 'rowgroup'; k.appendChild(kc); body.appendChild(k); tb.appendChild(body); }
      var r = el('tr', fett(z) ? 'rw-' + z.art : ''), a = el('th', '', text(z)), p = el('td', 'rw-p'); a.scope = 'row'; r.appendChild(a); r.appendChild(el('td', 'rw-z', wert(z)));
      // Schmale Anzeige (Handy): Paragraf unter dem Schritt statt in einer dritten Spalte (src/rechenweg.css)
      if (z.quelle) [p, a.appendChild(el('span', 'rw-p-schmal'))].forEach(function (ziel) { var l = el('a', '', z.paragraf); l.href = z.quelle; l.target = '_blank'; l.rel = 'noopener noreferrer'; ziel.appendChild(l); });
      r.appendChild(p); body.appendChild(r);
    });
    w.tabIndex = 0; w.setAttribute('role', 'region'); w.setAttribute('aria-label', t('rw.h')); w.appendChild(tb); return w;
  }
  function hinweise(r) { return r.hinweise.map(function (h) { return h.text; }).concat(r.seiten.some(function (s) { return s.ohneStufe; }) ? [t('rw.stufe')] : []); }
  function rechenweg(box, e, id) {
    leer(box); if (!an()) return false; var r = Rechenweg.fuer(e.out, id); if (!r) { box.appendChild(el('p', '', t('rw.keiner'))); return true; }
    r.seiten.forEach(function (s, i) {
      var titel = t('seite.' + s.seite);
      if (i && s.seite === 'bis') { var d = el('details', 'mehr'); d.appendChild(el('summary', '', titel)); d.appendChild(tabelle(s)); box.appendChild(d); return; } // Spanne: oberer Betrag zugeklappt
      if (titel) box.appendChild(el('p', 'rw-seite', titel)); box.appendChild(tabelle(s));
    });
    hinweise(r).forEach(function (x) { box.appendChild(el('p', 'rw-hinweis', x)); }); box.appendChild(el('p', 'rw-klein', t('rw.fuss')));
    var b = el('button', 'btn ghost rw-druck', t('rw.drucken')); b.type = 'button'; b.addEventListener('click', function () { if (an()) ctx.drucken(blatt(r), t('rw.h') + ': ' + name(id)); }); box.appendChild(b); return true;
  }
  // Druckfassung: Überschriften, Sätze und Listen; derselbe Aufbau geht im Browser und als PDF aus der App. Ohne Namen der Person
  function blatt(r) {
    var b = el('div', 'aw-blatt rw-blatt'); b.appendChild(el('h3', '', t('rw.h') + ': ' + name(r.leistung)));
    r.seiten.forEach(function (s) {
      var titel = t('seite.' + s.seite), dl = null, block = null; if (titel) b.appendChild(el('p', 'rw-fett', titel));
      s.zeilen.forEach(function (z) {
        if (z.block !== block) { block = z.block; b.appendChild(el('h3', '', t('block.' + block))); dl = el('dl', 'aw-werte'); b.appendChild(dl); }
        var d = el('div'); d.appendChild(el('dt', '', text(z))); d.appendChild(el('dd', fett(z) ? 'rw-fett' : '', wert(z) + (z.paragraf ? ' · ' + z.paragraf : ''))); dl.appendChild(d);
      });
    });
    hinweise(r).concat([t('rw.fuss')]).forEach(function (x) { b.appendChild(el('p', '', x)); }); return b;
  }

  // ---------- Was wäre, wenn? ----------
  var ZEIGEN = ['wohngeld', 'kiz', 'ggeld', 'gsa', 'hlu', 'asylblg', 'kindergeld', 'uvg'];
  function zahl(v) { v = String(v == null ? '' : v).trim(); if (!/^\d{1,6}([.,]\d{1,2})?$/.test(v)) return null; return Number(v.replace(',', '.')); }
  function arten(e) {
    var h = e.out.h, l = e.angaben.wohnform === 'heim' ? [] : ['miete']; l.push(h.adults === 2 ? 'partnerAus' : 'partnerEin', 'kindEin');
    if (h.children > 0) l.push('kindAus'); l.push('baby', 'lohn'); if (h.children > 0 && h.unterhalt > 0) l.push('unterhalt'); return l;
  }
  // Höchstens zwei Zusatzfragen je Änderung: [Schlüssel, Text, Antworten]
  function felder(art, e, w) {
    if (art === 'miete') return [['miete', 'f.miete']]; if (art === 'partnerAus') return e.angaben.wohnform === 'heim' ? [] : [['miete', 'f.mieteAus']];
    if (art === 'partnerEin') return (e.out.h.children > 0 ? [['wer', 'f.wer', ['neu', 'ehe', 'eltern']]] : []).concat([['lohnP', 'f.lohnP']]);
    if (art === 'kindEin') return [['alter', 'f.alter']].concat(zahl(w.alter) >= 18 && zahl(w.alter) < 25 ? [['ausb', 'f.ausb', ['ja', 'nein', 'weiss']]] : []);
    if (art === 'kindAus') return [['alter', 'f.alter']]; if (art === 'lohn') return [['lohn', 'f.lohn']]; return [];
  }
  function heuteLohn(e) { var s = Mehrarbeit.lohnStelle(e.angaben); return s ? s.b : 0; }
  // Antworten → Änderung für wasWaereWenn. null: noch nicht alles beantwortet; false: ungültig
  function aenderung(art, w, e) {
    var n = function (k) { return zahl(w[k]); }, voll = function (k) { return String(w[k] == null ? '' : w[k]).trim() !== ''; };
    if (art === 'miete') return !voll('miete') ? null : n('miete') == null ? false : { miete: n('miete') };
    if (art === 'partnerAus') return !voll('miete') ? { person: art } : n('miete') == null ? false : { person: art, miete: n('miete') };
    if (art === 'partnerEin') {
      if ((e.out.h.children > 0 && !w.wer) || !voll('lohnP')) return null; if (n('lohnP') == null) return false;
      return { person: art, partner: { wer: w.wer || 'neu', art: n('lohnP') > 0 ? 'lohn' : 'ohne', brutto: n('lohnP') } };
    }
    if (art === 'kindEin' || art === 'kindAus') {
      if (!voll('alter')) return null; var a = n('alter'); if (a == null || a % 1 || a > 24) return false;
      if (art === 'kindEin' && a >= 18 && !w.ausb) return null; return { person: art, alter: a, ausbildung: a >= 18 && w.ausb === 'ja' };
    }
    if (art === 'baby') return { person: 'kindEin', alter: 0 }; if (art === 'unterhalt') return { unterhalt: 0 };
    if (art === 'lohn') return !voll('lohn') ? null : n('lohn') == null ? false : { lohn: Math.round((n('lohn') - heuteLohn(e)) * 100) / 100 };
    return null;
  }
  function unterschied(x) { x = Math.round(x); return x > 0 ? t('erg.mehr', { b: euro(x) }) : x < 0 ? t('erg.weniger', { b: euro(x) }) : t('erg.gleich'); }
  // Spanne in Worten, nach außen auf ganze Euro gerundet; gleiche Grenzen: „etwa“
  function spanne(von, bis, miete) {
    if (bis - von < 0.5) return t(miete ? 'erg.etwaMiete' : 'erg.etwa', { von: unterschied(von) });
    return t('erg.zwischen', { von: unterschied(Math.floor(von + 0.005)), bis: unterschied(Math.ceil(bis - 0.005)) });
  }
  function zelle(y, seite, l) {
    // Wie auf der Karte: ein Betrag, von … bis, „bis zu“ (nur obere Grenze) oder „mindestens“ (nur untere)
    var z = y[seite], m = z.stand === 'vielleicht', b = z.lo == null || z.hi == null ? '' : Math.round(z.lo) !== Math.round(z.hi) ? t('st.bis', { a: euro(z.lo), b: euro(z.hi) }) : euro(z.hi);
    if (l.enthalten.indexOf(y.id) >= 0) return t('st.drin'); if (z.stand === 'andererWeg') return t('st.weg'); if (z.stand === 'fehlt') return t('st.fehlt'); if (z.stand !== 'ja' && !m) return t('st.nein');
    if (!z.lo && z.hi) return t(m ? 'st.mhoechstens' : 'st.hoechstens', { b: euro(z.hi) }); if (z.hi == null && z.lo != null) return t(m ? 'st.mmind' : 'st.mind', { a: euro(z.lo) });
    return m ? (b ? t('st.mbetrag', { b: b }) : t('st.moeglich')) : b || t('st.offen');
  }
  // Benannte Wege statt einer breiten Spanne (src/mehrarbeit.js pfadeWW)
  function und(l) { return l.map(name).join(t('pf.und')); }
  function wegName(p, einzig, danach) {
    var vor = p.vor.length, nach = p.nach.length, geteilt = p.nach.some(function (id) { return p.vor.indexOf(id) >= 0; }), z = p.kg ? t('pf.kg.' + p.kg) : p.uvg ? t('pf.uvg.' + p.uvg) : '';
    var s = !vor && !nach ? (z ? '' : t(einzig ? 'pf.nur' : 'pf.ohne')) : !nach ? (danach ? t('pf.danach0') : t('pf.weg', { vor: und(p.vor) })) : !vor ? t('pf.neu', { nach: und(p.nach) }) : geteilt ? t('pf.mit', { nach: und(p.nach) }) : t('pf.statt', { nach: und(p.nach), vor: und(p.vor) });
    s = [s, z].filter(Boolean).join(', '); return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function wegBetrag(von, bis) {
    von = Math.round(von); bis = Math.round(bis); if (von === bis) return von ? t('pf.etwa', { x: unterschied(von) }) : unterschied(0);
    return von >= 0 ? t('pf.mehr', { a: euro(von), b: euro(bis) }) : bis <= 0 ? t('pf.weniger', { a: euro(bis), b: euro(von) }) : t('pf.beides', { a: unterschied(von), b: unterschied(bis) });
  }
  function pfade(box, r, dazu, liste, neu) {
    var l = r.pfade, kopf = l.some(function (p) { return p.kg; }) ? 'pf.kopfKg' : l.some(function (p) { return p.uvg; }) ? 'pf.kopfUvg' : 'pf.kopf', k = l.filter(function (p) { return p.genau && p.kuerzung >= 1; })[0], leerer = function (p) { return !p.vor.length && !p.nach.length; }, einzig = l.every(leerer);
    var danach = r.leist.nachher.ids.concat(r.leist.nachher.offen).length > 0, tief = neu ? r.bleibtNachMieteVon : r.bleibtVon; if (l.length > 1) box.appendChild(el('p', '', t(kopf))); box.appendChild(el('p', 'rw-seite', t(neu ? 'pf.nachMiete' : 'pf.gesamt')));
    l.forEach(function (p) { var von = neu ? p.nachMieteVon : p.von, bis = neu ? p.nachMieteBis : p.bis; dazu(wegName(p, einzig, danach), p.genau ? wegBetrag(von, bis) : von != null && von < -0.5 ? t('pf.ungenauBis', { b: euro(Math.floor(von)) }) : t('pf.ungenau')); }); box.appendChild(liste);
    if (k) box.appendChild(el('p', '', t('pf.kuerzung', { name: und(k.nach), b: euro(Math.ceil(k.kuerzung)) })));
    // Ohne Hilfe heute passt die Bedingung nicht: dann der kurze Satz
    var hilfe = r.leist.vorher.ids.concat(r.leist.vorher.offen).length > 0;
    if (tief == null) box.appendChild(el('p', '', t('pf.schlechtOffen'))); else if (tief < -0.5) box.appendChild(el('p', '', t(hilfe ? 'pf.schlechtHilfe' : 'pf.schlecht', { b: euro(Math.floor(tief + 0.005)) })));
  }
  function vergleich(box, r, mieten) {
    var v = r.leist.vorher, n = r.leist.nachher, nein = t('st.nein'), genannt = (r.pfade || []).reduce(function (l, p) { return l.concat(p.vor, p.nach); }, []);
    var z = r.je.filter(function (x) { return ZEIGEN.indexOf(x.id) >= 0 && (x.geaendert || v.ids.concat(v.offen, n.ids, n.offen).indexOf(x.id) >= 0) && (zelle(x, 'vorher', v) !== nein || zelle(x, 'nachher', n) !== nein) && !(genannt.indexOf(x.id) < 0 && x.vorher.stand === 'vielleicht' && zelle(x, 'vorher', v) === zelle(x, 'nachher', n)); }); // unverändert nur möglich: sagt nichts Neues
    var zeilen = z.map(function (x) { return [name(x.id), zelle(x, 'vorher', v), zelle(x, 'nachher', n)]; });
    if (!z.some(function (x) { return x.geaendert; })) box.appendChild(el('p', '', t('tab.nichts')));
    if (Math.abs(r.netto.vorher - r.netto.nachher) >= 0.5) zeilen.unshift([t('tab.netto'), euro(r.netto.vorher), euro(r.netto.nachher)]);
    if (mieten) zeilen.push([t('tab.miete'), euro(mieten[0]), euro(mieten[1])]); if (!zeilen.length) return;
    var tb = el('table', 'rw-tab rw-vgl'), b = el('tbody'); tb.appendChild(kopfzeile([['tab.was', ''], ['tab.heute', ''], ['tab.danach', '']]));
    zeilen.forEach(function (x) { var tr = el('tr'), a = el('th', '', x[0]); a.scope = 'row'; tr.appendChild(a); tr.appendChild(el('td', '', x[1])); tr.appendChild(el('td', x[1] !== x[2] ? 'rw-fett' : '', x[2])); b.appendChild(tr); });
    tb.appendChild(b); box.appendChild(tb);
  }
  function ergebnis(box, r, angaben) {
    var h = r.hinweise, miete = h.indexOf('ww.mieteAngemessen') >= 0 || h.indexOf('ww.mieteGrenze') >= 0, m0 = Rules.derive(angaben).miete, m1 = Rules.derive(r.angaben).miete, neu = m0 !== m1;
    var liste = el('dl', 'rw-erg'), da = {}, dazu = function (titel, a, b) { if (da[titel + a]) return; da[titel + a] = true; var d = el('div'); d.appendChild(el('dt', '', titel)); d.appendChild(el('dd', '', a)); if (b) d.appendChild(el('dd', 'rw-klein', b)); liste.appendChild(d); };
    // Ändert sich die Miete, zählt zuerst, was nach der Miete bleibt
    var zeile = function (titel, von, bis, nVon, nBis) {
      dazu(titel ? titel + (neu ? ', ' + t('erg.nachMieteK') : '') : t(neu ? 'erg.nachMiete' : 'erg.gesamt'), neu ? spanne(nVon, nBis, miete) : spanne(von, bis, miete), neu ? t('erg.gesamtK', { x: spanne(von, bis, miete) }) : '');
    };
    if (r.bleibt != null) { if (neu) dazu(t('erg.nachMiete'), unterschied(r.bleibtNachMiete), t('erg.gesamtK', { x: unterschied(r.bleibt) })); else dazu(t('erg.gesamt'), unterschied(r.bleibt)); box.appendChild(liste); }
    else if (r.pfade && r.pfade.length) pfade(box, r, dazu, liste, neu);
    else if (r.pfade && r.bleibtVon != null) box.appendChild(el('p', 'rw-hinweis', t('pf.keiner')));
    else if (r.wennBewilligt && r.wennNicht) {
      box.appendChild(el('p', '', t('erg.moeglich', { namen: namen(r.moeglich) })));
      [['erg.ja', r.wennBewilligt], ['erg.nein', r.wennNicht]].forEach(function (x) { zeile(t(x[0]), x[1].von, x[1].bis, x[1].nachMieteVon, x[1].nachMieteBis); }); box.appendChild(liste); box.appendChild(el('p', '', t('erg.anders')));
    } else if (r.bleibtVon != null) { zeile('', r.bleibtVon, r.bleibtBis, r.bleibtNachMieteVon, r.bleibtNachMieteBis); box.appendChild(liste); }
    else { var o = r.leist.vorher.ohneBetrag.concat(r.leist.nachher.ohneBetrag).filter(function (x, i, a) { return a.indexOf(x) === i; }); box.appendChild(el('p', 'rw-hinweis', o.length ? t('erg.keine', { namen: namen(o) }) : t('erg.keineOhne'))); }
    if (r.leist.vorher.ok && r.leist.nachher.ok) { // nur mit fester Rechnung auf beiden Seiten; genannt wird nur, was sich ändert
      var a0 = r.leist.vorher.ids, a1 = r.leist.nachher.ids, dazuL = a1.filter(function (x) { return a0.indexOf(x) < 0; }), wegL = a0.filter(function (x) { return a1.indexOf(x) < 0; });
      if (dazuL.length) box.appendChild(el('p', '', t('erg.neu', { namen: namen(dazuL) }))); if (wegL.length) box.appendChild(el('p', '', t('erg.weg', { namen: namen(wegL) })));
    }
    if (h.length) { box.appendChild(el('p', 'rw-seite', t('erg.hinweise'))); var u = el('ul', 'rw-liste'); h.forEach(function (x) { u.appendChild(el('li', '', t(x))); }); box.appendChild(u); }
    vergleich(box, r, neu ? [m0, m1] : null);
    if (r.auchPruefen.length) box.appendChild(el('p', 'rw-klein', t('erg.auch', { namen: namen(r.auchPruefen) })));
  }
  function wasWenn(box, e) {
    leer(box); if (!an()) return false;
    var w = {}, art = '', stand = '', id = 'ww' + (++nr), oben = el('div', 'rw-felder'), fragen = el('div', 'rw-felder'), erg = el('div', 'rw-ausgabe'); erg.setAttribute('aria-live', 'polite');
    var feld = function (ziel, k, titel, opts, neu) {
      var d = el('div', 'rw-feld'), l = el('label', '', titel), i; l.htmlFor = id + k;
      if (opts) { i = el('select'); [['', t('ww.waehlen')]].concat(opts).forEach(function (o) { var x = el('option', '', o[1]); x.value = o[0]; i.appendChild(x); }); }
      else { i = el('input'); i.type = 'text'; i.setAttribute('inputmode', k === 'alter' ? 'numeric' : 'decimal'); i.setAttribute('autocomplete', 'off'); i.maxLength = 9; }
      i.id = id + k; i.value = w[k] || ''; i.setAttribute('data-feld', k); i.addEventListener(opts ? 'change' : 'input', function () { neu(i.value); }); d.appendChild(l); d.appendChild(i); ziel.appendChild(d);
    };
    var rechne = function () {
      erg.textContent = ''; if (!an()) { leer(box); return; } if (!art) return; var a = aenderung(art, w, e); if (a === null) return;
      var r = a && !(art === 'lohn' && !a.lohn) ? Mehrarbeit.wasWaereWenn(e.angaben, a, Rules) : null;
      if (!r) { erg.appendChild(el('p', 'rw-hinweis', t(a && art === 'kindAus' ? 'ww.kindFehlt' : a && art === 'lohn' ? 'ww.lohnGeht' : 'ww.gehtNicht'))); return; }
      ergebnis(erg, r, e.angaben);
    };
    // Kommt eine zweite Frage dazu oder fällt weg, bleibt das erste Feld stehen (Tastatur und Cursor)
    var bauen = function () {
      var l = felder(art, e, w), s = art + ':' + l.map(function (x) { return x[0]; }).join(); if (s === stand) return; var gleich = stand.split(':')[0] === art; stand = s;
      while (fragen.children.length > (gleich ? 1 : 0)) fragen.lastChild.remove();
      l.slice(fragen.children.length).forEach(function (x) { feld(fragen, x[0], t(x[1], { b: euro(heuteLohn(e)) }), x[2] && x[2].map(function (o) { return [o, t(x[1] + '.' + o)]; }), function (v) { w[x[0]] = v; bauen(); rechne(); }); });
    };
    box.appendChild(el('p', 'rw-klein', t('ww.probe'))); feld(oben, 'art', t('ww.was'), arten(e).map(function (x) { return [x, t('art.' + x)]; }), function (v) { art = v; w = {}; stand = ''; bauen(); rechne(); });
    box.appendChild(oben); box.appendChild(fragen); box.appendChild(erg); return true;
  }

  // ---------- Beides, für den Arbeitsplatz am PC ----------
  function zeige(box, e, wahl) {
    leer(box); if (!an() || !e || !e.out) return false;
    var l = e.out.results.filter(function (r) { return (r.level === 'ja' || r.level === 'vielleicht') && !!Rechenweg.fuer(e.out, r.id); }).map(function (r) { return r.id; });
    if (l.length) {
      var a = el('section', 'rw-teil'), inhalt = el('div'), akt = l.indexOf(wahl) >= 0 ? wahl : l[0], d = el('div', 'rw-feld'), lb = el('label', '', t('rw.leistung')), s = el('select');
      l.forEach(function (x) { var o = el('option', '', name(x)); o.value = x; s.appendChild(o); }); s.value = akt; s.id = lb.htmlFor = 'rwWahl' + (++nr); s.addEventListener('change', function () { rechenweg(inhalt, e, s.value); });
      a.appendChild(el('h3', 'rw-h', t('rw.h'))); d.appendChild(lb); d.appendChild(s); a.appendChild(d); a.appendChild(inhalt); rechenweg(inhalt, e, akt); box.appendChild(a);
    }
    var b = el('section', 'rw-teil'), wb = el('div'); b.appendChild(el('h3', 'rw-h', t('ww.h'))); b.appendChild(wb); wasWenn(wb, e); box.appendChild(b); return true;
  }
  return { init: function (c) { ctx = c; }, zeige: zeige, rechenweg: rechenweg, wasWenn: wasWenn, TEXTE: TEXTE, SPRACHEN: SPRACHEN, aenderung: aenderung, spanne: spanne, zelle: zelle };
})();
if (typeof module !== 'undefined') module.exports = RechenwegApp;
