// Arbeitslosengeld (SGB III) aus der Haushaltsakte: Blatt mit allen Angaben und die Schritte mit Fristen. Auftrag David 25.12.2026. Reiner Rechenteil, ohne Oberfläche.
// Kein Vordruck: Die Bundesagentur für Arbeit nimmt den Antrag online an. Gelesen am 25.12.2026 (arbeitsagentur.de/vor-ort/datei): Anleitungen ba262186 (Iserlohn, August 2026), ba229852 (Aschaffenburg, Oktober 2024), ba217874 (Juli 2025).
// Belegt ist daraus: Anmeldung mit Online-Konto; Punkt 4 „Werdegang“ (Beschäftigungen und weitere Zeiten vor dem Antrag, dort auch die Adresse des alten Arbeitgebers, wenn die Agentur die Arbeitsbescheinigung anfordern soll);
//   Punkt 11 speichern oder absenden. Die übrigen Punkte sind nicht belegt: Das Blatt behauptet keine Reihenfolge. Was es sonst enthält, folgt aus dem Gesetz (docs/gesetze-stand.json, Abruf 03.12.2026):
//   § 38 Abs. 1 (arbeitsuchend melden), § 141 Abs. 1 (arbeitslos melden), § 138 Abs. 3 und 5 (15 Stunden), § 147 (Zeiten, Alter), § 149 (Kind), § 153 Abs. 2 (Steuerklasse), § 155 (Nebenjob), § 156 (andere Leistungen), § 159 (Grund für das Ende)
// Haushalt a.al: wer (Kennung der Person; nur gefragt, wenn mehrere Erwachsene da sind). Person p.al:
//   stand (Tag der letzten Bestätigung, je Person: Wer die eine bestätigt, bestätigt nicht die andere)
//   zuletzt: arbeit | betrieb (betriebliche Ausbildung) | schule (andere Ausbildung) | keine;  ende (Datum), kuendigung: arbeitgeber | ich | aufhebung | befristet | anders
//   gemeldet: ja | nein (arbeitsuchend), kenntnis (Datum: seit wann das Ende bekannt ist), alo: ja | nein (arbeitslos gemeldet)
//   zeiten: [{ art, was, adr, land, von, laeuft: ja | nein, bis }], kann: ja | nein, neben: ja | nein, nebenArt: lohn | selbst, nebenStunden, nebenLohn (nach Abzügen), nebenEin (Einnahmen vor Kosten), nebenKosten
//   kind: ja | nein, klasse: 1 … 6 | 4f, klasseWeiss: true, leistungen: [Kürzel] | ['Keine']
// WECHSELND gilt nur im Kalendermonat der Bestätigung; danach steht es nicht im Blatt, bis „Stimmt noch“ bestätigt ist
var AlgAntrag = (function () {
  'use strict';
  /* global Akte, Gehoert, PersonenStand */
  var node = typeof require === 'function', A = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; };
  var PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; };
  var GH = function () { return typeof Gehoert !== 'undefined' ? Gehoert : node ? require('./gehoert.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; };
  var ONLINE = 'https://www.arbeitsagentur.de';
  var ZULETZT = { arbeit: 'Arbeit', betrieb: 'Ausbildung in einem Betrieb', schule: 'andere Ausbildung', keine: 'keine Arbeit und keine Ausbildung' };
  var ENDE = { arbeitgeber: 'Kündigung durch den Arbeitgeber', ich: 'eigene Kündigung', aufhebung: 'Aufhebungsvertrag', befristet: 'Vertrag war befristet', anders: 'anderer Grund' };
  var ZEIT = { arbeit: 'Arbeit', ausbildung: 'Ausbildung oder Studium', selbst: 'selbständig', krank: 'Krankengeld oder Reha', kind: 'Kind betreut', pflege: 'Angehörige gepflegt', dienst: 'Wehrdienst oder Freiwilligendienst', ohne: 'ohne Arbeit', sonst: 'etwas anderes' };
  var KLASSE = { 1: '1', 2: '2', 3: '3', 4: '4', '4f': '4 mit Faktor', 5: '5', 6: '6' };
  var LEISTUNG = { krankengeld: 'Krankengeld', verletztengeld: 'Verletztengeld', mutterschaft: 'Mutterschaftsgeld', uebergang: 'Übergangsgeld', bab: 'Berufsausbildungsbeihilfe', volleEm: 'Rente wegen voller Erwerbsminderung', teilEm: 'Rente wegen teilweiser Erwerbsminderung', altersrente: 'Altersrente' };
  var WECHSELND = ['zeiten', 'gemeldet', 'alo', 'kann', 'neben', 'nebenArt', 'nebenStunden', 'nebenLohn', 'nebenEin', 'nebenKosten', 'kind', 'klasse', 'klasseWeiss', 'leistungen'];
  var hat = function (L, v) { return Object.prototype.hasOwnProperty.call(L, v); };

  // ---------- Wer stellt den Antrag? ----------
  function erwachsene(a, tag) { return (a.personen || []).map(function (p, i) { return { p: p, i: i }; }).filter(function (x) { if (!x.i || x.p.rolle === 'partner') return true; var n = A().alter(x.p.geb, tag); return (x.p.rolle === 'kind' && n !== null && n >= 15) || (x.p.rolle === 'andere' && (n === null || n >= 15)); }); }
  // Index der Person oder -1 = fragen
  function wer(a, tag) { var l = erwachsene(a, tag), w = (a.al || {}).wer, x = l.filter(function (y) { return w && y.p.id === w; })[0]; return x ? x.i : l.length === 1 ? l[0].i : -1; }

  // Neue Partnerin, neuer Partner, anderer Mensch auf derselben Karte. „kind“ meint auch das Kind der Ehepartnerin oder des Ehepartners
  var BEREICHE = function () { return [{ bereich: 'al', weg: function (a, w) { (a.personen || []).forEach(function (p) { if (w.karten.indexOf(p.id) >= 0) delete p.al; else if (w.partner && p.al) delete p.al.kind; }); if (a.al && w.karten.indexOf(a.al.wer) >= 0) delete a.al.wer; } }]; };
  // Der Tag des Erfahrens gehört zu genau diesem Ende: anderes Ende (neue Stelle, neue Kündigung) → neu fragen
  function bezug(g) { return { o: g, fest: [iso(g.ende)], text: [], felder: ['kenntnis'] }; }
  function aufraeumen(a) { PS().aufraeumen(a, BEREICHE()); (a.personen || []).forEach(function (p) { if (p.al) GH().nachfuehren(bezug(p.al)); }); return a; }

  // ---------- Stand und Datum ----------
  function frisch(stand, tag) { var s = String(stand || ''), t = String(tag || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) && /^\d{4}-\d{2}-\d{2}$/.test(t) && s <= t && s.slice(0, 7) === t.slice(0, 7); }
  function gueltige(a, tag) { return aktuell(PS().passend(a, BEREICHE()), tag); } // was im Blatt steht
  function bestaetige(a, tag, i) { var p = (a.personen || [])[i == null ? wer(a, tag) : i]; if (p) (p.al = p.al || {}).stand = tag; }
  function aktuell(a, tag) { var alt = function (p) { return p.al && !frisch(p.al.stand, tag); }; if (!(a.personen || []).some(alt)) return a; var b = PS().kopie(a); b.personen.filter(alt).forEach(function (p) { WECHSELND.forEach(function (f) { delete p.al[f]; }); }); return b; }
  function iso(v) { var d = A().datum(v); return d ? d.split('.').reverse().join('-') : ''; }
  function schoen(i) { return i ? i.split('-').reverse().join('.') : ''; }
  function plusTage(i, n) { var t = i.split('-'), d = new Date(Date.UTC(+t[0], +t[1] - 1, +t[2] + n)); return d.toISOString().slice(0, 10); }
  function minusMonate(i, n) { var t = i.split('-'), letzter = new Date(Date.UTC(+t[0], +t[1] - n, 0)).getUTCDate(), d = new Date(Date.UTC(+t[0], +t[1] - 1 - n, Math.min(+t[2], letzter))); return d.toISOString().slice(0, 10); }
  function pflichtFrueh(g) { return g.zuletzt === 'arbeit' || g.zuletzt === 'schule'; } // § 38 Abs. 1 Satz 4: nicht bei betrieblicher Ausbildung
  function endet(g) { return hat(ZULETZT, g.zuletzt) && g.zuletzt !== 'keine'; }
  // „Seit wann weißt du es?“ zählt nur, wenn das Ende noch bevorsteht und keine drei Monate mehr entfernt ist
  function kenntnisNoetig(g, tag) { var e = iso(g.ende); return pflichtFrueh(g) && g.gemeldet === 'nein' && !!e && e >= tag && minusMonate(e, 3) < tag; }
  function kenntnis(g, tag) { return GH().gewechselt(bezug(g)).length ? '' : A().datumLage(g.kenntnis, 'vor', tag); }

  // Letzter Tag vor mehr als 18 Monaten: Von den nötigen 12 Monaten in den letzten 30 können dann aus dieser Stelle keine 12 mehr übrig sein → nur Hinweis, kein altes Datum als Frist
  function lange(g, tag) { var e = iso(g.ende); return endet(g) && !!e && e < minusMonate(tag, 18); }
  // Online nur mit Ausweis mit Online-Funktion (auch elektronischer Aufenthaltstitel, eID-Karte) und PIN: arbeitsagentur.de, „Wie Sie sich arbeitslos melden“, Abruf 24.12.2026; § 141 Abs. 1 Satz 2 SGB III
  // Schritte: [{ art, bis?, vorbei?, ab? }], art arbeitsuchend | arbeitslos | antrag. Tage ohne Verschiebung bei Wochenende oder Feiertag (sichere Seite)
  // Eine offene Antwort lässt nie eine Frist verschwinden (Prüfer-Fund K2, 28.12.2026): Fehlt „arbeitsuchend gemeldet?“, die letzte Tätigkeit oder der letzte Tag, steht der Schritt ohne Datum da (offen)
  function schritte(a, tag) {
    var i = wer(a, tag), g = i < 0 ? {} : aktuell(a, tag).personen[i].al || {}, e = iso(g.ende), aus = [], ohne = function (v) { return !/^(ja|nein)$/.test(v || ''); }; // ohne: Antwort offen oder nach dem Monatswechsel nicht mehr gültig → „falls du es noch nicht getan hast“ (N2, 28.12.2026)
    if (endet(g) && e && pflichtFrueh(g) && g.gemeldet !== 'ja' && e >= tag) { var f = minusMonate(e, 3), k = iso(kenntnis(g, tag)), bis = f < tag && k ? (k > f ? plusTage(k, 3) : f) : f; aus.push(f >= tag || k || g.gemeldet ? { art: 'arbeitsuchend', bis: bis, vorbei: bis < tag, heute: bis === tag, falls: ohne(g.gemeldet) } : { art: 'arbeitsuchend', bis: '', offen: true }); }
    else if (g.gemeldet !== 'ja' && (hat(ZULETZT, g.zuletzt) ? pflichtFrueh(g) && !e : !e || e >= tag)) aus.push({ art: 'arbeitsuchend', bis: '', offen: true });
    if (g.alo !== 'ja') { var erster = endet(g) && e && !lange(g, tag) ? plusTage(e, 1) : ''; aus.push({ art: 'arbeitslos', bis: erster, ab: erster ? minusMonate(erster, 3) : '', vorbei: !!erster && erster < tag, heute: erster === tag, lange: lange(g, tag), falls: ohne(g.alo) }); } // § 141 Abs. 1 Satz 3: frühestens drei Monate vorher
    aus.push({ art: 'antrag' }); return aus;
  }
  function schrittText(s, tag) {
    if (s.art === 'antrag') return 'Antrag auf Arbeitslosengeld stellen: online (www.arbeitsagentur.de, mit eigenem Online-Konto) oder bei der Agentur für Arbeit.';
    var falls = s.falls ? ' Das gilt, falls du es noch nicht getan hast.' : '';
    if (s.art === 'arbeitsuchend') return s.offen ? 'Arbeitsuchend melden: Melde dich noch heute arbeitsuchend, falls du es noch nicht getan hast.' : (s.heute ? 'Arbeitsuchend melden: Die Frist endet heute. Melde dich noch heute.' : s.vorbei ? 'Arbeitsuchend melden: Die Frist war wahrscheinlich am ' + schoen(s.bis) + '. Melde dich noch heute.' : 'Arbeitsuchend melden: spätestens am ' + schoen(s.bis) + '.') + falls;
    var wie = ' Das geht persönlich bei der Agentur für Arbeit oder online auf www.arbeitsagentur.de. Online brauchst du einen Ausweis mit Online-Funktion und die PIN dazu. Klappt es online nicht, geh am selben Tag hin.';
    return (s.lange ? 'Arbeitslos melden: Melde dich noch heute, wenn du arbeitslos bist.' : s.heute ? 'Arbeitslos melden: Heute ist dein erster Tag ohne Arbeit. Melde dich noch heute.' : !s.bis ? 'Arbeitslos melden: spätestens am ersten Tag ohne Arbeit.' : s.vorbei ? 'Arbeitslos melden: Dein erster Tag ohne Arbeit war der ' + schoen(s.bis) + '. Melde dich noch heute.' : 'Arbeitslos melden: spätestens am ' + schoen(s.bis) + '.' + (s.ab > tag ? ' Möglich ab ' + schoen(s.ab) + '.' : '')) + falls + wie;
  }

  // ---------- Was noch fehlt ----------
  function zahl(v) { var t = txt(v).replace(',', '.'); return /^\d{1,2}(\.\d{1,2})?$/.test(t) && +t > 0 ? t : ''; }
  function auswahl(v) { var l = Array.isArray(v) ? v : [], g = Object.keys(LEISTUNG).filter(function (k) { return l.indexOf(k) >= 0; }), k = l.indexOf('Keine') >= 0; return g.length && k ? null : g.length ? g : k ? [] : undefined; }
  function betrag(v) { return A().betrag(v); }
  // Zeile im Werdegang: '' = vollständig, sonst fehlt | streit
  function zeitLage(z) { z = z || {}; if (!hat(ZEIT, z.art) || !iso(z.von) || !jn(z.laeuft) || (z.laeuft === 'nein' && !iso(z.bis)) || (z.art === 'arbeit' && !txt(z.was))) return 'fehlt'; return z.laeuft === 'nein' && iso(z.bis) < iso(z.von) ? 'streit' : ''; }
  function zeiten(g) { return Array.isArray(g.zeiten) ? g.zeiten : []; }
  function fehlende(a, tag) {
    var aus = PS().offene(a, BEREICHE()); a = PS().passend(a, BEREICHE(), true); var K = A(), i = wer(a, tag); if (i < 0) return aus.concat({ id: 'wer', seite: 'alStart' });
    var p = a.personen[i], g = p.al || {}, ich = a.personen[0], dazu = function (id, seite, grund, weiter) { var x = { id: id, seite: seite, person: i }; if (grund) x.grund = grund; if (weiter) x.weiter = true; aus.push(x); }, wahl = function (L, id, seite) { if (!hat(L, g[id])) dazu(id, seite); };
    ['vor', 'nach'].forEach(function (f) { if (!txt(p[f])) dazu(f, 'person'); }); if (!K.datumLage(p.geb, 'vor', tag)) dazu('geb', 'person');
    if ((ich.jn || {}).keinWohnsitz !== 'ja') ['str', 'nr', 'plz', 'ort'].forEach(function (f) { var id = f === 'plz' ? PS().plzFehlt(ich) : txt(ich[f]) ? '' : f; if (id) aus.push({ id: id, seite: 'person', person: 0 }); });
    if (!frisch(g.stand, tag)) dazu('stand', 'alStart', g.stand ? 'veraltet' : '');
    wahl(ZULETZT, 'zuletzt', 'alEnde');
    if (endet(g)) { if (!iso(g.ende)) dazu('ende', 'alEnde'); wahl(ENDE, 'kuendigung', 'alEnde'); if (pflichtFrueh(g) && !jn(g.gemeldet)) dazu('gemeldet', 'alEnde'); if (kenntnisNoetig(g, tag) && !kenntnis(g, tag)) dazu('kenntnis', 'alEnde'); }
    if (!jn(g.alo)) dazu('alo', 'alEnde');
    var l = zeiten(g).map(zeitLage); if (!l.length || l.indexOf('fehlt') >= 0) dazu('zeiten', 'alZeit'); else if (l.indexOf('streit') >= 0) dazu('zeiten', 'alZeit', 'widerspruch');
    if (!jn(g.kann)) dazu('kann', 'alArbeit'); if (!jn(g.neben)) dazu('neben', 'alArbeit');
    if (g.neben === 'ja') { if (!zahl(g.nebenStunden)) dazu('nebenStunden', 'alArbeit'); if (g.nebenArt !== 'lohn' && g.nebenArt !== 'selbst') dazu('nebenArt', 'alArbeit'); if (g.nebenArt === 'lohn' && !betrag(g.nebenLohn)) dazu('nebenLohn', 'alArbeit'); if (g.nebenArt === 'selbst') ['nebenEin', 'nebenKosten'].forEach(function (f) { if (!betrag(g[f])) dazu(f, 'alArbeit'); }); }
    if (!jn(g.kind)) dazu('kindergeldKind', 'alGeld'); if (!hat(KLASSE, g.klasse) && g.klasseWeiss !== true) dazu('klasse', 'alGeld'); if (!txt(p.kasse)) dazu('kasse', 'kasse');
    if (!auswahl(g.leistungen)) dazu('leistungen', 'alGeld', auswahl(g.leistungen) === null ? 'widerspruch' : '');
    // Hinweise, halten nichts auf. Eigenes Kürzel ohne Frage, sonst hängt die Schluss-Seite den Fragetext an
    var n = K.alter(p.geb, tag); if (n !== null && n >= 67) dazu('hinweis', 'alStart', 'alter', true); // § 136 Abs. 2; vor 67 hängt die Grenze vom Jahrgang ab
    if (lange(g, tag)) dazu('hinweis', 'alStart', 'lange', true); if (g.neben === 'ja' && zahl(g.nebenStunden) && +zahl(g.nebenStunden) >= 15) dazu('hinweis', 'alStart', 'stunden', true); if (g.kann === 'nein') dazu('hinweis', 'alStart', 'kannNicht', true);
    return aus;
  }

  // ---------- Blatt ----------
  // alles: auch Veraltetes (für „Stimmt das noch?“). q: zu welcher Frage die Zeile gehört
  function zeilen(a, privat, tag, alles) {
    a = PS().passend(a, BEREICHE()); var i = wer(a, tag), z = [], K = A(); if (!alles) a = aktuell(a, tag);
    var p = a.personen[i] || {}, g = p.al || {}, ich = a.personen[0], gruppe = '', t = function (name, v, id, seite, person) { v = txt(v); if (!v) return; var x = { gruppe: gruppe, name: name, wert: v }; if (id) x.q = { id: id, seite: seite, person: person == null ? i : person }; z.push(x); }, von = function (L, v) { return hat(L, v) ? L[v] : ''; };
    if (!alles) { gruppe = 'Zu diesem Blatt'; t('Dieses Blatt', 'ist kein amtliches Formular. Es hilft dir beim Online-Antrag.'); gruppe = 'Was du zuerst tust'; schritte(a, tag).forEach(function (s, n) { t('Schritt ' + (n + 1), schrittText(s, tag)); }); }
    if (i < 0) return z; // „Für wen?“ noch offen: Hinweise und Meldefristen stehen trotzdem da (N1, 28.12.2026)
    gruppe = 'Zur Person'; t('Vorname', p.vor, 'vor', 'person'); t('Nachname', p.nach, 'nach', 'person'); t('Geburtsdatum', K.datumLage(p.geb, 'vor', tag), 'geb', 'person'); if ((ich.jn || {}).keinWohnsitz !== 'ja') t('Anschrift', PS().anschrift(ich), 'str', 'person', 0); t('Telefon', p.tel, 'tel', 'person');
    gruppe = 'Ende der Arbeit'; t('Zuletzt', von(ZULETZT, g.zuletzt), 'zuletzt', 'alEnde');
    if (endet(g)) { t('Letzter Tag', schoen(iso(g.ende)), 'ende', 'alEnde'); t('Wie die Arbeit endet', von(ENDE, g.kuendigung), 'kuendigung', 'alEnde'); if (pflichtFrueh(g)) t('Arbeitsuchend gemeldet', jn(g.gemeldet), 'gemeldet', 'alEnde'); if (kenntnisNoetig(g, tag)) t('Vom Ende erfahren am', kenntnis(g, tag), 'kenntnis', 'alEnde'); }
    t('Arbeitslos gemeldet', jn(g.alo), 'alo', 'alEnde');
    gruppe = 'Werdegang'; if (zeiten(g).every(function (x) { return !zeitLage(x); })) zeiten(g).slice().sort(function (x, y) { return iso(x.von) < iso(y.von) ? 1 : -1; }).forEach(function (x) { t(schoen(iso(x.von)) + ' bis ' + (x.laeuft === 'ja' ? 'heute' : schoen(iso(x.bis))), [ZEIT[x.art]].concat(x.art === 'arbeit' ? [x.was, x.adr] : [], [x.land]).map(txt).filter(Boolean).join(', '), 'zeiten', 'alZeit'); });
    gruppe = 'Arbeit neben dem Arbeitslosengeld'; t('Kann mindestens 15 Stunden in der Woche arbeiten', jn(g.kann), 'kann', 'alArbeit'); t('Nebenjob', jn(g.neben), 'neben', 'alArbeit');
    if (g.neben === 'ja') { t('Art', { lohn: 'angestellt', selbst: 'selbständig' }[g.nebenArt], 'nebenArt', 'alArbeit'); if (zahl(g.nebenStunden)) t('Stunden in der Woche', zahl(g.nebenStunden).replace('.', ','), 'nebenStunden', 'alArbeit'); var eu = function (v) { return betrag(v) ? betrag(v) + ' Euro' : ''; };
      if (g.nebenArt === 'lohn') t('Lohn im Monat nach Abzügen', eu(g.nebenLohn), 'nebenLohn', 'alArbeit'); if (g.nebenArt === 'selbst') { t('Einnahmen im Monat vor Abzug der Kosten', eu(g.nebenEin), 'nebenEin', 'alArbeit'); t('Betriebliche Kosten im Monat', eu(g.nebenKosten), 'nebenKosten', 'alArbeit'); } }
    gruppe = 'Kind, Steuer, Krankenkasse'; t('Kind, für das es Kindergeld gibt', jn(g.kind), 'kindergeldKind', 'alGeld'); if (g.klasseWeiss !== true) t('Steuerklasse', von(KLASSE, g.klasse), 'klasse', 'alGeld'); t('Krankenkasse', p.kasse, 'kasse', 'kasse');
    var w = auswahl(g.leistungen); if (w) t('Andere Leistungen', w.length ? w.map(function (k) { return LEISTUNG[k]; }).join(', ') : 'keine', 'leistungen', 'alGeld');
    var pr = K.privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null); if (!alles && !i && pr && K.eigenesKonto(a, pr)) { gruppe = 'Konto'; t('Kontoinhaber', txt(pr.inhaber) || txt(p.vor) + ' ' + txt(p.nach)); t('IBAN', K.iban(pr.iban)); } // Konto nur bei der Person, der es gehört
    return z;
  }
  function datenblatt(a, privat, tag) { return { zeilen: zeilen(a, privat, tag).map(function (x) { return { gruppe: x.gruppe, name: x.name, wert: x.wert }; }), fehlt: fehlende(a, tag) }; }
  function formulare(a, tag) { var i = wer(a, tag); return [{ vordruck: 'AL-DB', person: i < 0 ? 0 : i }]; }
  function vonHand(a, privat, tag) {
    a = PS().passend(a, BEREICHE()); var i = wer(a, tag), aus = ['onlineKonto', 'reihenfolge', 'arbeitsbescheinigung', 'nachweise']; if (i < 0) return aus; var p = a.personen[i], g = p.al || {}, pr = A().privatPassend(a, privat ? JSON.parse(JSON.stringify(privat)) : null);
    if (i || !pr || !A().eigenesKonto(a, pr)) aus.push('konto'); if ((a.personen[0].jn || {}).keinWohnsitz === 'ja') aus.push('ohneWohnung'); else if (PS().fremd(a.personen[0].wohnland)) aus.push('wohntAusland');
    if (g.klasseWeiss === true) aus.push('klasse'); if (zeiten(g).some(function (z) { return !!PS().fremd(z.land); })) aus.push('zeitAusland'); if (/^(ich|aufhebung)$/.test(g.kuendigung) && endet(g)) aus.push('grundEnde'); if (!i && !txt(p.tel)) aus.push('offen:tel');
    return aus;
  }
  return { ONLINE: ONLINE, ZULETZT: ZULETZT, ENDE: ENDE, ZEIT: ZEIT, KLASSE: KLASSE, LEISTUNG: LEISTUNG, WECHSELND: WECHSELND, gueltige: gueltige, wer: wer, erwachsene: erwachsene, aufraeumen: aufraeumen, bestaetige: bestaetige, schritte: schritte, schrittText: schrittText, kenntnisNoetig: kenntnisNoetig, pflichtFrueh: pflichtFrueh, endet: endet, fehlende: fehlende, zeilen: zeilen, datenblatt: datenblatt, formulare: formulare, vonHand: vonHand, eintraege: function () { return []; } };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = AlgAntrag;
