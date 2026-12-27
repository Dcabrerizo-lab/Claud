// „Änderung mitteilen“ für das Jobcenter: Veränderungsmitteilung (VÄM) der Jobcenter Köln und Stuttgart, für alle anderen Jobcenter ein kurzer Brief mit denselben Angaben. Auftrag David 27.12.2026.
// Vordrucke (geladen 27.12.2026, docs/VORDRUCKE-LAENDER.md): Köln „Jobcenter-VÄM - 04/2026“ (105 Felder), Stuttgart „Jobcenter VÄM 07/26“ (89 Felder). Welches Jobcenter zahlt, sagt die Person selbst; nie aus der Anschrift geraten (nach einem Umzug wäre es das falsche).
// Recht: § 60 Abs. 1 Satz 1 Nr. 2 SGB I (Änderungen unverzüglich mitteilen), Abs. 2 (vorgesehene Vordrucke sollen benutzt werden); Wortlaut docs/gesetze-stand.json, Abruf 03.12.2026. Umzug vor dem Mietvertrag mitteilen, nötige Anlagen je Änderung: Hinweise in beiden Vordrucken.
// Antworten: a.vaem = { stand, jc, was: [Arten], <Art>_<Feld> }. Eine Mitteilung gilt für den Kalendermonat, in dem sie angefangen wurde; danach fängt die nächste leer an (nur das Jobcenter bleibt).
// Personen aus der Akte als Kennung (p3), nie als Nummer. Nie: Unterschrift, ihr Datum, Kreuz ohne ausdrückliche Auswahl.
var JcmeldungAntrag = (function () {
  'use strict';
  /* global Akte, AntragBogen, FrageBau */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var B = typeof AntragBogen !== 'undefined' ? AntragBogen : node ? require('./antrag-bogen.js') : null, txt = B.txt, FB = function () { return typeof FrageBau !== 'undefined' ? FrageBau : node ? require('./frage-bau.js') : null; };
  var ORT = { koeln: 'VAEM-K', stuttgart: 'VAEM-S', anderes: '' };
  // Art → [Name im Brief, Seite, Felder]. Feld: wer = Person im Haushalt, ab = Tag, sonst Text oder j (ja/nein)
  var ARTEN = {
    konto: ['Neue Bankverbindung', 'vmKonto', ['ab', 'neu']], umzug: ['Umzug der ganzen Bedarfsgemeinschaft', 'vmWohnen', ['ab', 'anschrift']], einzug: ['Einzug in die Wohnung', 'vmWohnen', ['leute']], auszug: ['Auszug aus der Wohnung', 'vmWohnen', ['leute']], kosten: ['Änderung der Miete, Nebenkosten oder Heizkosten', 'vmWohnen', ['ab']],
    familienstand: ['Änderung des Familienstands', 'vmLeben', ['wer', 'art', 'ab']], tod: ['Todesfall im Haushalt', 'vmLeben', ['vor', 'nach', 'ab']], schwanger: ['Schwangerschaft', 'vmLeben', ['wer', 'termin']], ernaehrung: ['Mehrbedarf für teure Ernährung aus medizinischen Gründen', 'vmLeben', []], besonderer: ['Besonderer Bedarf, der sich nicht vermeiden lässt', 'vmLeben', []], stationaer: ['Aufenthalt in einer stationären Einrichtung', 'vmLeben', ['wer', 'art', 'von', 'bis']],
    sb: ['Anerkennung einer Schwerbehinderung (Grad der Behinderung ab 50)', 'vmLeben', ['wer']], dritte: ['Anspruch gegenüber anderen, zum Beispiel Erbschaft oder Schadensersatz', 'vmLeben', []], unfall: ['Unfall oder Gesundheitsschaden durch andere', 'vmLeben', []], kasse: ['Neue Krankenkasse', 'vmLeben', ['wer', 'name', 'vnr', 'ab']],
    arbeitNeu: ['Neue Arbeit', 'vmGeld', ['wer', 'ab']], arbeitEnde: ['Ende einer Arbeit', 'vmGeld', ['wer', 'ab', 'ag']], werbung: ['Änderung der Werbungskosten', 'vmGeld', ['wer', 'ab']], leistung: ['Andere Leistung beantragt', 'vmGeld', ['art', 'traeger', 'ab']], einkommen: ['Änderung des Einkommens', 'vmGeld', ['wer', 'art', 'ab']], vermoegen: ['Änderung des Vermögens', 'vmGeld', []], sonst: ['Weitere Änderung', 'vmGeld', ['wer', 'ab', 'text']]
  };
  var OHNE_KREUZ_S = /^(dritte|unfall)$/; // Der Vordruck aus Stuttgart hat dafür kein Kreuz
  var GRUPPEN = { vmStart: 'Mitteilung', vmKonto: 'Konto', vmWohnen: 'Wohnen', vmLeben: 'Lebenssituation', vmGeld: 'Einkommen und Vermögen' };
  var ART = { ab: 'da', von: 'da', bis: 'da', termin: 'dz', neu: 'jn', leute: 'z' }, NAME = { ab: 'am', wer: 'Person', art: 'Art', termin: 'voraussichtlicher Geburtstermin', von: 'von', bis: 'bis', name: 'Name der Krankenkasse', vnr: 'Versichertennummer', ag: 'bisheriger Arbeitgeber', traeger: 'Stelle', text: 'was sich ändert', vor: 'Vorname', nach: 'Nachname', anschrift: 'neue Anschrift', neu: 'Neues Konto ist in SoLo gespeichert', leute: 'Personen' };
  var ANDERE = 'andere', leuteFelder = { aus: { art: 'datum', text: 'Tag des Auszugs' }, ein: { wer: { art: 'wahl', text: 'Um wen geht es?', wahl: [] }, vor: { art: 'text', text: 'Vorname', wenn: fremd }, nach: { art: 'text', text: 'Nachname', wenn: fremd }, geb: { art: 'datum', text: 'Geburtsdatum', wenn: fremd }, verh: { art: 'text', text: 'Verwandtschaft mit dir, zum Beispiel Kind oder Mutter' }, ab: { art: 'datum', text: 'Tag des Einzugs' } } };
  function fremd(k) { return k.eintrag.wer === ANDERE; }
  var FRAGEN = [B.frage('v', 'jc', 'vmStart', 'w', 'Jobcenter', { wahl: { koeln: 'Jobcenter Köln', stuttgart: 'Jobcenter Stuttgart', anderes: 'Ein anderes Jobcenter' } }), B.frage('v', 'was', 'vmStart', 'l', 'Das hat sich geändert', { wahl: Object.keys(ARTEN).reduce(function (o, k) { o[k] = ARTEN[k][0]; return o; }, {}) })];
  Object.keys(ARTEN).forEach(function (a) { ARTEN[a][2].forEach(function (f) {
    var mehr = { wenn: function (c) { return (c.v.was || []).indexOf(a) >= 0 && !nurAnders(c, a, f); }, art0: a, feld: f }; if (f === 'vnr') mehr.frei = true;
    if (f === 'leute') { mehr.max = 4; mehr.neu = 'Weitere Person'; mehr.felder = a === 'einzug' ? leuteFelder.ein : { wer: leuteFelder.ein.wer, vor: leuteFelder.ein.vor, nach: leuteFelder.ein.nach, ab: leuteFelder.aus }; }
    FRAGEN.push(B.frage('v', a + '_' + f, ARTEN[a][1], ART[f] || 't', ARTEN[a][0] + (f === 'leute' ? '' : ', ' + NAME[f]), mehr));
  }); });
  // Nur fragen, was der eigene Weg braucht: neue Anschrift nur im Brief, Versichertennummer und Antragstag nicht in Stuttgart
  function nurAnders(c, a, f) { return (f === 'anschrift' && c.v.jc !== 'anderes') || (f === 'vnr' && c.v.jc === 'stuttgart') || (a === 'leistung' && f === 'ab' && c.v.jc === 'stuttgart') || (f === 'wer' && leute(c.a).length < 2 && !fort(c, a)); }

  function leute(a) { return (a.personen || []).filter(function (p) { return p.rolle !== 'kindAussen'; }); }
  function person(a, id) { return (a.personen || []).filter(function (p) { return p.id === id; })[0] || null; }
  function lage(a, tag) { var v = a.vaem || {}; return tag === undefined || B.frisch(v.stand, tag) ? v : B.nur(v, ['jc']); }
  // Schreiben: Eine Mitteilung aus einem früheren Monat ist erledigt, die neue fängt leer an
  function neu(a, tag) { if (!B.frisch((a.vaem || {}).stand, tag)) { var z = ((a.vaem || {}).zu || {}).jc; a.vaem = B.nur(a.vaem, ['jc', 'bgFuer']); a.vaem.stand = tag; if (z) a.vaem.zu = { jc: z }; } return a.vaem; }
  function kontext(a, tag) { return { a: a, v: lage(a, tag), ich: (a.personen || [])[0] || {} }; }
  // Person einer Änderung: die gewählte. Steht sie nicht mehr in der Akte, wird neu gefragt, nie die einzige übrige genommen. Ohne Wahl nur, wenn es immer nur eine Person gab
  function wer(c, art) { var l = leute(c.a), id = c.v[art + '_wer']; return id ? l.filter(function (p) { return p.id === id; })[0] || null : l.length === 1 ? l[0] : null; }
  function fort(c, art) { var id = c.v[art + '_wer']; return !!id && !leute(c.a).some(function (p) { return p.id === id; }); }
  // Woran hängt welche Antwort? (src/frage-bau.js, bindung; Test test/test-antwort-bezug.js). Alles zu einer Änderung mit Person gehört zu dieser Person
  var BINDUNG = { jc: ['Person', 'Anschrift'], was: ['Person', 'Monat'], bgNr: ['Jobcenter'] }; FRAGEN.slice(2).forEach(function (q) { BINDUNG[q.k] = ['Person', 'Monat'].concat(q.feld === 'leute' ? ['Zeile'] : q.feld !== 'wer' && ARTEN[q.art0][2].indexOf('wer') >= 0 ? ['Person der Änderung'] : []); });
  var bau = null; function bindung() {
    return (bau = bau || FB().bindung({ bereich: 'vaem',
      weg: function (a, w) { var v = a.vaem, ich = (a.personen || [])[0] || {}, weg = function (id) { return w.karten.indexOf(id) >= 0; }; if (!v || !w.karten.length) return; if (weg(ich.id)) { delete a.vaem; return; }
        Object.keys(ARTEN).forEach(function (k) { if (weg(v[k + '_wer'])) ARTEN[k][2].forEach(function (f) { delete v[k + '_' + f]; }); if (Array.isArray(v[k + '_leute'])) v[k + '_leute'] = v[k + '_leute'].filter(function (z) { return !weg(z.wer); }); }); },
      orte: function (a) { var c = { a: a, v: a.vaem || {} }, ich = (a.personen || [])[0] || {}; return [{ o: a.vaem, felder: { jc: BINDUNG.jc }, fest: { Anschrift: [ich.plz, FB().txt(ich.ort).toLowerCase()] } }].concat(Object.keys(ARTEN).filter(function (k) { return ARTEN[k][2].indexOf('wer') >= 0; }).map(function (k) { var felder = {}, p = wer(c, k); ARTEN[k][2].forEach(function (f) { if (f !== 'wer') felder[k + '_' + f] = BINDUNG[k + '_' + f]; }); return { o: a.vaem, felder: felder, fest: { 'Person der Änderung': [c.v[k + '_wer'] || (p ? p.id : '')] } }; })); } }));
  }
  function verh(p, z) { return txt(z.verh) || (p && p.rolle === 'partner' ? 'Partnerin oder Partner' : p && p.rolle === 'kind' && p.beziehung === 'leiblich' ? 'Kind' : ''); }
  // Person einer Zeile: aus der Akte oder selbst eingetragen
  function zeile(c, z, einzug, tag) { var p = z.wer === ANDERE ? null : person(c.a, z.wer), q = p || (z.wer === ANDERE ? z : {}), K = A(); return { vor: txt(q.vor), nach: txt(q.nach), geb: einzug ? K.datumLage(q.geb, 'vor', tag) : '', verh: einzug ? verh(p, z) : '', ab: K.datum(z.ab) }; }
  function zeilen(c, art, tag) { var l = c.v[art + '_leute']; return Array.isArray(l) ? l.map(function (z) { return zeile(c, z, art === 'einzug', tag); }) : []; }
  function zeilenOk(c, art, tag) { var l = zeilen(c, art, tag); return l.length > 0 && l.every(function (z) { return z.vor && z.nach && z.ab && (art !== 'einzug' || (z.geb && z.verh)); }); }
  function gilt(c, q) { return !q.wenn || q.wenn(c); }
  function ok(c, q, tag) { return q.art === 'z' ? zeilenOk(c, q.art0, tag) : q.feld === 'wer' ? !!wer(c, q.art0) : B.sammeln([Object.assign({}, q, { wenn: null })], c, tag)[0].lage === 'ok'; }

  // Nummer der Bedarfsgemeinschaft nach einem Wechsel des Jobcenters (oder Umzug bei „anderes“): nie still weiterverwenden, sondern fragen. Ob sie weitergilt, weiß nur die Person: Eine Quelle, dass jedes Jobcenter eigene Nummern vergibt, liegt nicht vor.
  // a.vaem.bgFuer = { nr, jc, ort, nein? }: für welches Jobcenter die Nummer zuletzt galt. a.bgNr selbst (auch für andere Anträge) bleibt unverändert
  function bgOrt(a) { var ich = (a.personen || [])[0] || {}; return [txt(ich.plz), txt(ich.ort).toLowerCase()]; }
  function bgLage(a) { var v = a.vaem || {}, m = v.bgFuer; if (!m || !txt(a.bgNr) || m.nr !== txt(a.bgNr) || !v.jc) return 'gut'; var neu = bgOrt(a), umgezogen = m.ort.some(function (x, i) { return x && neu[i] && x !== neu[i]; }); return m.jc !== v.jc || (v.jc === 'anderes' && umgezogen) ? 'fragen' : m.nein ? 'nein' : 'gut'; }
  function bgMerken(a) { var v = a.vaem; if (v && ORT[v.jc] !== undefined && txt(a.bgNr) && bgLage(a) === 'gut') v.bgFuer = { nr: txt(a.bgNr), jc: v.jc, ort: bgOrt(a) }; }
  function bgAntwort(a, gilt) { var v = a.vaem; if (v) v.bgFuer = Object.assign({ nr: txt(a.bgNr), jc: v.jc, ort: bgOrt(a) }, gilt ? null : { nein: true }); }
  function ohneBg(a) { return bgLage(a) === 'gut' ? a : Object.assign({}, a, { bgNr: '' }); }
  function fehlende(a0, tag) {
    var a = bindung().passend(a0, tag, true), K = A(), c = kontext(a, tag), aus = bindung().offene(a0, tag), ich = c.ich, dazu = function (id, seite, i, grund) { var x = { id: id, seite: seite }; if (i != null) x.person = i; if (grund) x.grund = grund; if (!aus.some(function (y) { return y.id === id && y.person === x.person; })) aus.push(x); };
    ['vor', 'nach'].forEach(function (k) { if (!txt(ich[k])) dazu(k, 'person', 0); }); if (!K.datumLage(ich.geb, 'vor', tag)) dazu('geb', 'person', 0);
    if (c.v.jc === 'anderes' && !ohneWohnung(ich)) ['str', 'nr', 'plz', 'ort'].forEach(function (k) { if (k === 'plz' ? !K.plz(ich.plz) : !txt(ich[k])) dazu(k, 'person', 0); }); // Absender im Brief
    if (c.v.jc && c.v.jc !== 'stuttgart' && bgLage(a) === 'fragen') dazu('bgNrGilt', 'vmStart');
    FRAGEN.forEach(function (q) { if (gilt(c, q) && !ok(c, q, tag) && !q.frei) dazu(q.k, q.gruppe, null, q.feld === 'wer' && fort(c, q.art0) ? 'personFort' : ''); });
    FRAGEN.forEach(function (q) { if (q.feld !== 'wer' || (c.v.was || []).indexOf(q.art0) < 0) return; var p = wer(c, q.art0); if (p) ['vor', 'nach'].forEach(function (k) { if (!txt(p[k])) dazu(k, 'person', a.personen.indexOf(p)); }); });
    var von = K.datum(c.v.stationaer_von), bis = K.datum(c.v.stationaer_bis), iso = function (d) { return d.split('.').reverse().join(''); }; if ((c.v.was || []).indexOf('stationaer') >= 0 && von && bis && iso(bis) < iso(von)) dazu('stationaer_bis', 'vmLeben', null, 'widerspruch'); return aus;
  }
  function ohneWohnung(ich) { return (ich.jn || {}).keinWohnsitz === 'ja'; }
  function gewaehlt(c) { return Object.keys(ARTEN).filter(function (k) { return (c.v.was || []).indexOf(k) >= 0; }); }
  function formulare(a, tag) { var c = kontext(bindung().passend(a, tag), tag); return ORT[c.v.jc] === undefined ? [] : [{ vordruck: ORT[c.v.jc] }]; }

  function konto(c, privat) { if (c.v.konto_neu !== 'ja') return null; var pr = A().privatPassend(c.a, privat ? JSON.parse(JSON.stringify(privat)) : null), k = B.konto(c.a, pr || {}); return k ? { iban: k.iban, inhaber: k.eigen ? txt(txt(c.ich.vor) + ' ' + txt(c.ich.nach)) : k.name } : null; }
  function eintraege(a, privat, tag) {
    a = ohneBg(bindung().passend(a, tag)); var c = kontext(a, tag), v = c.v, K = A(), aus = [], art = ORT[v.jc] || '', koeln = art === 'VAEM-K', t = function (k, w) { w = txt(w); if (w) aus.push({ k: k, wert: w }); }, x = function (k) { aus.push({ k: k }); }, d = function (k, w) { t(k, K.datum(w)); }, name = function (k, p) { if (p && txt(p.vor) && txt(p.nach)) { t(k + '_vor', p.vor); t(k + '_nach', p.nach); } };
    aus.art = art; aus.blatt = /^(vor|nach)$/; aus.gruppen = [/^konto_(inhaber|iban)$/, /^einzug\d_/, /^auszug\d_/].concat(Object.keys(ARTEN).map(function (k) { return new RegExp('^' + k + '_(vor|nach)$'); })); if (!art) return aus;
    t('vor', c.ich.vor); t('nach', c.ich.nach); t('geb', K.datumLage(c.ich.geb, 'vor', tag)); if (koeln) t('bgNr', a.bgNr); // Stuttgart fragt nach seinem eigenen Aktenzeichen: von Hand
    gewaehlt(c).forEach(function (k) {
      if (!/^(konto|kasse|sonst)$/.test(k) && (koeln || !OHNE_KREUZ_S.test(k))) x('k_' + k); if (/^(einzug|auszug)$/.test(k)) { if (zeilenOk(c, k, tag)) zeilen(c, k, tag).slice(0, koeln || k === 'einzug' ? 4 : 2).forEach(function (z, i) { var q = k + i + '_'; if (koeln) { t(q + 'vor', z.vor); t(q + 'nach', z.nach); } else t(q + 'name', z.vor + ' ' + z.nach); t(q + 'geb', z.geb); t(q + 'verh', z.verh); t(q + 'ab', z.ab); }); return; }
      if (ARTEN[k][2].indexOf('wer') >= 0 && !wer(c, k)) return; // ohne Person nichts davon eintragen
      ARTEN[k][2].forEach(function (f) { if (/^(neu|anschrift|vor|nach)$/.test(f)) return; if (f === 'wer') { name(k, wer(c, k)); return; } var q = FRAGEN.filter(function (y) { return y.k === k + '_' + f; })[0]; if (!gilt(c, q) || !ok(c, q, tag)) return; if (/^d/.test(ART[f] || '')) d(k + '_' + f, v[k + '_' + f]); else t(k + '_' + f, v[k + '_' + f]); });
      if (k === 'tod') name(k, { vor: v.tod_vor, nach: v.tod_nach }); if (k === 'konto') { var ko = konto(c, privat); if (ko) { t('konto_inhaber', ko.inhaber); t('konto_iban', ko.iban); } }
    });
    return aus;
  }
  // Anlagen und Nachweise, die beide Vordrucke je Änderung verlangen
  var ANLAGE = { umzug: ['KDU'], kosten: ['KDU'], einzug: ['WEP', 'melde'], ernaehrung: ['MEB'], besonderer: ['BB'], unfall: ['UF'], arbeitNeu: ['EK'], vermoegen: ['VM'], kasse: ['kasse'] };
  function vonHand(a, privat, tag, f, ergebnis) {
    a = ohneBg(bindung().passend(a, tag)); var c = kontext(a, tag), l = gewaehlt(c), aus = ['unterschrift', 'nachweise', 'sofort'], dazu = function (x) { if (aus.indexOf(x) < 0) aus.push(x); }; if (c.v.jc === 'stuttgart') dazu('aktenzeichen'); else if (!txt(a.bgNr)) dazu('offen:bgNr'); if (c.v.jc === 'anderes') { dazu('jcAnschrift'); dazu('jcFormular'); if (ohneWohnung(c.ich)) dazu('keinWohnsitz'); } else dazu('betreuung');
    if (l.indexOf('konto') >= 0 && !konto(c, privat)) dazu('konto'); if (l.indexOf('umzug') >= 0) dazu('umzugVorher'); if (l.indexOf('kasse') >= 0 && c.v.jc !== 'stuttgart' && !txt(c.v.kasse_vnr)) dazu('offen:kasse_vnr'); if (c.v.jc === 'stuttgart' && l.indexOf('auszug') >= 0 && zeilen(c, 'auszug', tag).length > 2) dazu('mehrAuszug'); if (c.v.jc === 'stuttgart') l.filter(function (k) { return OHNE_KREUZ_S.test(k); }).forEach(function (k) { dazu('keinKreuz:' + k); });
    l.forEach(function (k) { (ANLAGE[k] || []).forEach(function (x) { dazu('beilage:' + x); }); }); B.nachFuellen(ergebnis).forEach(dazu); return aus;
  }
  // Ein Satz je Änderung, für Brief und Blatt
  function satz(c, k, privat, tag) {
    var v = c.v, K = A(), d = function (f) { return K.datum(v[k + '_' + f]); }, p = wer(c, k), n = p ? txt(txt(p.vor) + ' ' + txt(p.nach)) : '', am = d('ab') ? ' ab ' + d('ab') : '', kopf = ARTEN[k][0]; // „ab“ passt für vergangene und künftige Tage
    if (/^(einzug|auszug)$/.test(k)) return kopf + ': ' + zeilen(c, k, tag).map(function (z) { return z.vor + ' ' + z.nach + (z.geb ? ', geboren am ' + z.geb : '') + (z.verh ? ', ' + z.verh : '') + ', am ' + z.ab; }).join('; ') + '.';
    if (k === 'konto') { var ko = konto(c, privat); return kopf + am + ': ' + (ko ? 'IBAN ' + ko.iban + ', Kontoinhaber ' + ko.inhaber : 'IBAN ______________________________, Kontoinhaber ______________________________') + '.'; }
    if (k === 'umzug') return kopf + ' am ' + d('ab') + '. Neue Anschrift: ' + txt(v.umzug_anschrift) + '.'; if (k === 'tod') return kopf + ': ' + txt(v.tod_vor) + ' ' + txt(v.tod_nach) + ' ist am ' + d('ab') + ' verstorben.'; if (k === 'schwanger') return kopf + ': ' + n + ', voraussichtlicher Geburtstermin ' + K.datum(v.schwanger_termin) + '.';
    if (k === 'stationaer') return kopf + ': ' + n + ', ' + txt(v.stationaer_art) + ', von ' + d('von') + ' bis voraussichtlich ' + d('bis') + '.'; if (k === 'kasse') return kopf + am + ': ' + n + ', ' + txt(v.kasse_name) + (txt(v.kasse_vnr) && v.jc !== 'stuttgart' ? ', Versichertennummer ' + txt(v.kasse_vnr) : '') + '.';
    if (k === 'arbeitEnde') return kopf + ' am ' + d('ab') + ': ' + n + ', ' + txt(v.arbeitEnde_ag) + '.'; if (k === 'leistung') return kopf + (d('ab') && v.jc !== 'stuttgart' ? ' ab ' + d('ab') : '') + ': ' + txt(v.leistung_art) + ' bei ' + txt(v.leistung_traeger) + '.'; if (k === 'sonst') return kopf + am + ': ' + n + '. ' + txt(v.sonst_text).replace(/[.\s]*$/, '') + '.';
    return kopf + am + (n && ARTEN[k][2].indexOf('wer') >= 0 ? ': ' + n + (txt(v[k + '_art']) ? ', ' + txt(v[k + '_art']) : '') : '') + '.';
  }
  function brief(a, privat, tag) {
    a = ohneBg(bindung().passend(a, tag)); var c = kontext(a, tag), ich = c.ich, l = gewaehlt(c); if (c.v.jc !== 'anderes' || !l.length || fehlende(a, tag).length) return null; var an = B.anschrift(ich), viele = l.length > 1;
    return { absender: [txt(ich.vor) + ' ' + txt(ich.nach)].concat(ohneWohnung(ich) ? [] : [an.str, an.ort]), empfaenger: ['Jobcenter', '______________________________', '______________________________'], betreff: 'Mitteilung über ' + (viele ? 'Änderungen' : 'eine Änderung'), bezug: 'Geboren am ' + A().datumLage(ich.geb, 'vor', tag) + (txt(a.bgNr) ? ', Nummer der Bedarfsgemeinschaft ' + txt(a.bgNr) : ''),
      absaetze: ['Sehr geehrte Damen und Herren,', 'ich teile Ihnen folgende ' + (viele ? 'Änderungen' : 'Änderung') + ' mit:'].concat(l.map(function (k) { return satz(c, k, privat, tag); }), ['Brauchen Sie dazu Nachweise oder ein Formular, schreiben Sie mir bitte. Bitte bestätigen Sie mir den Eingang dieses Schreibens.']), gruss: 'Mit freundlichen Grüßen', anlagen: [] };
  }
  function datenblatt(a, privat, tag) {
    a = ohneBg(bindung().passend(a, tag)); var c = kontext(a, tag), K = A(), aus = [], z = function (g, n, w) { var y = { gruppe: g, name: n, wert: txt(w) }; if (!y.wert) y.fehlt = true; aus.push(y); }, ich = 'Antragstellende Person'; if (!gewaehlt(c).length) return aus;
    z(ich, 'Vorname', c.ich.vor); z(ich, 'Nachname', c.ich.nach); z(ich, 'Geburtsdatum', K.datumLage(c.ich.geb, 'vor', tag)); if (txt(a.bgNr)) z(ich, 'Nummer der Bedarfsgemeinschaft', a.bgNr); if (c.v.jc) z(GRUPPEN.vmStart, 'Jobcenter', FRAGEN[0].wahl[c.v.jc]);
    gewaehlt(c).forEach(function (k) { var offen = FRAGEN.some(function (q) { return q.art0 === k && gilt(c, q) && !q.frei && !ok(c, q, tag); }); z(GRUPPEN[ARTEN[k][1]], ARTEN[k][0], offen ? '' : satz(c, k, privat, tag).slice(ARTEN[k][0].length).replace(/^[:.\s]+/, '') || 'ja'); }); return aus;
  }
  var FASSUNGEN = [
    { id: 'VAEM-K-2026-04', art: 'VAEM-K', name: 'Veränderungsmitteilung, Jobcenter Köln', stand: 'April 2026', pruef: [[105, '1b0ca18be271f']], felder: koeln() },
    { id: 'VAEM-S-2026-07', art: 'VAEM-S', name: 'Veränderungsmitteilung, Jobcenter Stuttgart', stand: 'Juli 2026', pruef: [[89, '19b8bc63c4eb33']], felder: stuttgart() }];
  function koeln() {
    var f = { vor: 'txtfPersonVorname', nach: 'txtfPersonNachname', geb: 'datePersonGebDatum', bgNr: 'txtfBGNr', konto_inhaber: 'txtfKontoinhaber', konto_iban: 'txtfIBAN', konto_ab: 'dateKontoTag', k_umzug: 'chbxWohnenUmzug', umzug_ab: 'dateWohnenUmzug', k_einzug: 'chbxWohnenEinzug', k_auszug: 'chbxWohnenAuszug', k_kosten: 'chbxWohnenBedarf', kosten_ab: 'dateWohnenBedarfTag',
      k_familienstand: 'chbxFamStand', familienstand_vor: 'txtfFamStandVorname', familienstand_nach: 'txtfFamStandNachname', familienstand_art: 'txtfFamStandArt', familienstand_ab: 'dateFamStandTag', k_tod: 'chbxFamVerstorben', tod_vor: 'txtfFamVerstorbenVorname', tod_nach: 'txtfFamVerstorbenNachname', tod_ab: 'dateFamVerstorbenTag',
      k_schwanger: 'chbxSituationSchwanger', schwanger_vor: 'txtfSituationSchwangerVorname', schwanger_nach: 'txtfSituationSchwangerNachname', schwanger_termin: 'dateSituationSchwangerEntbindung', k_ernaehrung: 'chbxSituationErnaerung', k_besonderer: 'chbxSituationBedarf', k_stationaer: 'chbxSituationEinrichtung', stationaer_vor: 'txtfSituationEinrichtungVorname', stationaer_nach: 'txtfSituationEinrichtungNachname', stationaer_art: 'txtfSituationEinrichtungArt', stationaer_von: 'dateSituationEinrichtungVon', stationaer_bis: 'dateSituationEinrichtungBis',
      k_sb: 'chbxSituationBehinderung', sb_vor: 'txtfSituationBehinderungVorname', sb_nach: 'txtfSituationBehinderungNachname', k_dritte: 'chbxSituationAnspruch', k_unfall: 'chbxSituationUnfall', kasse_vor: 'txtfKVVorname', kasse_nach: 'txtfKVNachname', kasse_name: 'txtfKVName', kasse_vnr: 'txtfKVNr', kasse_ab: 'dateKVTag',
      k_arbeitNeu: 'chbxEKAufnahme', arbeitNeu_vor: 'txtfEKAufnahmeVorname', arbeitNeu_nach: 'txtfEKAufnahmeNachname', arbeitNeu_ab: 'dateEKAufnahmeBeginn', k_arbeitEnde: 'chbxEKBeendet', arbeitEnde_vor: 'txtfEKBeendetVorname', arbeitEnde_nach: 'txtfEKBeendetNachname', arbeitEnde_ab: 'dateEKBeendetTag', arbeitEnde_ag: 'txtfEKBeendetAGName', k_werbung: 'chbxEKWerbung', werbung_vor: 'txtfEKWerbungVorname', werbung_nach: 'txtfEKWerbungNachname', werbung_ab: 'dateEKWerbungTag',
      k_leistung: 'chbxEKAndere', leistung_art: 'txtfEKAndereLeistungArt', leistung_traeger: 'txtfEKAndereLeistungTraeger', leistung_ab: 'dateEKBGLeistung', k_einkommen: 'chbxEKBG', einkommen_vor: 'txtfEKBGVorname', einkommen_nach: 'txtfEKBGNachname', einkommen_art: 'txtfEKBGArt', einkommen_ab: 'dateEKBGTag', k_vermoegen: 'chbxEKVermoegen', sonst_vor: 'txtfSonstigeBGVorname', sonst_nach: 'txtfSonstigeBGNachname', sonst_ab: 'dateSonstigeBGTag', sonst_text: 'textareaSonstigeBGArt' };
    for (var i = 0; i < 4; i++) { var z = 'Z' + (i + 2); f['einzug' + i + '_vor'] = 'txtfEinzugVorname' + z; f['einzug' + i + '_nach'] = 'txtfEinzugNachname' + z; f['einzug' + i + '_geb'] = 'dateEinzugGeb' + z; f['einzug' + i + '_ab'] = 'dateEinzugEinzug' + z; f['einzug' + i + '_verh'] = 'txtfEinzugVerhaeltnis' + z; f['auszug' + i + '_vor'] = 'txtfAuszugVorname' + z; f['auszug' + i + '_nach'] = 'txtfAuszugNachname' + z; f['auszug' + i + '_ab'] = i ? 'dateAuszug' + z : 'dateAuszugAuszugs Z2'; }
    return f;
  }
  function stuttgart() {
    var f = { vor: '1 Vorname', nach: '2 Nachname', geb: '3 Geburtsdatum', konto_inhaber: '5 KontoinhaberinKontoinhaber', konto_iban: '6 IBAN 22-stellig', konto_ab: '7 Tag der Änderung', k_umzug: 'Umzug der gesamten Bedarfsgemeinschaft in eine neue Unterkunft bitte füllen Sie auch die Anlage KDU aus', umzug_ab: '8 Tag des Umzugs', k_einzug: 'Einzug von Personen in die Unterkunft', k_auszug: 'Auszug von Personen aus der Unterkunft', k_kosten: 'Änderung der Bedarfe für Unterkunft und Heizung zum Beispiel Erhöhung der Miete oder der Nebenkosten', kosten_ab: '9 Tag der Änderung',
      k_familienstand: 'Änderung des Familienstands einer Person der Bedarfsgemeinschaft zum Beispiel Heirat', familienstand_vor: '10 Vorname', familienstand_nach: '11 Nachname', familienstand_art: '12 Art der Änderung', familienstand_ab: '13 Tag der Änderung', k_tod: 'Eine Person der Bedarfsgemeinschaft ist verstorben', tod_vor: '14 Vorname', tod_nach: '15 Nachname', tod_ab: '16 Sterbetag', k_schwanger: 'Schwangerschaft einer Person in der Bedarfsgemeinschaft', schwanger_vor: '17 Vorname', schwanger_nach: '18 Nachname', schwanger_termin: '19 Voraussichtlicher Entbindungstermin',
      k_ernaehrung: 'Entstehung eines Mehrbedarfes für kostenaufwändige Ernährung bitte füllen Sie auch die Anlage MEB aus', k_besonderer: 'Entstehung eines unabweisbaren besonderen Bedarfs zum Beispiel zur Ausübung eines Umgangsrechts', k_stationaer: 'Aufenthalt in einer stationären Einrichtung', stationaer_vor: '20 Vorname', stationaer_nach: '21 Nachname', stationaer_art: '22 Art der stationären Einrichtung', stationaer_von: 'von', stationaer_bis: 'bis', k_sb: 'Anerkennung einer Schwerbehinderung Grad der Behinderung ab 50', sb_vor: '24 Vorname', sb_nach: '25 Nachname',
      kasse_vor: '26 Vorname', kasse_nach: '27 Nachname', kasse_name: '28 Name der Krankenkasse', kasse_ab: '29 Tag der Änderung', k_arbeitNeu: 'Aufnahme einer neuen Erwerbstätigkeit bitte füllen Sie auch die Anlage EK aus', arbeitNeu_vor: '30 Vorname', arbeitNeu_nach: '31 Nachname', arbeitNeu_ab: '32 Beginn der Erwerbstätigkeit', k_arbeitEnde: 'Beendigung einer laufenden Erwerbstätigkeit', arbeitEnde_vor: '33 Vorname', arbeitEnde_nach: '34 Nachname', arbeitEnde_ab: '35 Ende der Erwerbstätigkeit', arbeitEnde_ag: '36 Name bisherige Arbeitgeberinbisheriger Arbeitgeber',
      k_werbung: 'Änderung bei den Werbungskosten', werbung_vor: '37 Vorname', werbung_nach: '38 Nachname', werbung_ab: '39 Tag der Änderung', k_leistung: 'Beantragung einer anderen Leistung zum Beispiel Leistungen nach dem Bundesausbildungsförderungsgesetz', leistung_art: '40 Leistungsart', leistung_traeger: '41 Leistungsträger', k_einkommen: 'Das Einkommen einer Person der Bedarfsgemeinschaft hat sich geändert Dazu gehört sowohl der Wegfall als auch', einkommen_vor: '42 Vorname', einkommen_nach: '43 Nachname', einkommen_art: '44 Einkommensart', einkommen_ab: '45 Tag der Änderung', k_vermoegen: 'Änderung der Vermögensverhältnisse zum Beispiel Erhalt einer Erbschaft', sonst_vor: '46 Vorname', sonst_nach: '47 Nachname', sonst_ab: '48 Tag der Änderung', sonst_text: '49 Art der Änderung',
      auszug0_name: 'Name der Person', auszug0_ab: 'Datum des Auszugs', auszug1_name: 'TextField_15', auszug1_ab: 'TextField_16' }, feld = function (n) { return n ? 'TextField_' + n : 'TextField'; };
    for (var i = 0; i < 4; i++) { var n = i ? 4 * i - 1 : 0; f['einzug' + i + '_name'] = feld(n); f['einzug' + i + '_geb'] = feld(n + 1); f['einzug' + i + '_ab'] = feld(n + 2); f['einzug' + i + '_verh'] = i ? feld(n + 3) : 'Person'; } // die erste Zeile heißt anders
    return f;
  }
  return { FASSUNGEN: FASSUNGEN, FRAGEN: FRAGEN, ARTEN: ARTEN, GRUPPEN: GRUPPEN, ANDERE: ANDERE, bgLage: bgLage, bgMerken: bgMerken, bgAntwort: bgAntwort, BINDUNG: BINDUNG, bindung: bindung, leute: leute, lage: lage, neu: neu, kontext: kontext, formulare: formulare, fehlende: fehlende, eintraege: eintraege, vonHand: vonHand, brief: brief, datenblatt: datenblatt };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = JcmeldungAntrag;
