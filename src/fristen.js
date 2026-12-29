// Fristen in „Mein Ordner“: Liste je Vorgang (lotse.fristliste in Vorgaenge.DATEN, verschlüsselt, mitkopiert, mitgelöscht).
// Kein eigener Bereich, kein Kalender. Erinnerung als ruhiger Hinweis beim Öffnen, höchstens einmal am Tag; in der App zusätzlich freiwillig
// als Mitteilung des Geräts (Benchmark 01.12.2026, siehe „Erinnerung auf dem Handy“ unten).
// Fristen aus „Brief prüfen“ kommen NUR auf Knopfdruck („Frist merken“) in die Liste. (Bis 1.8: Folgeanträge aus „Bewilligt bis“ im Haushaltsplan;
// seit 1.9 entfernt, alte Angaben in lotse.haushalt und lotse.fristliste werden beim Laden ignoriert.)
// Texte: src/lang/fristen/<Sprache>.json (Schlüssel „fri.*“), Einfache Sprache: src/lang/einfach/fristen.json.
//
// Rechnung (Quellen abgerufen am 20.11.2026, Entwurf docs/entwuerfe/fristen.md Abschnitt 4). SoLo nennt immer den frühesten möglichen Tag:
// - Bescheid per Post: bekannt gegeben am 4. Tag nach Aufgabe zur Post (§ 37 Abs. 2 SGB X, seit 1.1.2025), nicht auf einen Werktag verschoben
//   (BSG 6.5.2010, B 14 AS 12/09 R). Widerspruch 1 Monat (§ 84 Abs. 1 SGG), Ende nach § 64 SGG.
//   Gleicher Tag bei Wohngeld (SGB X gilt, § 68 Nr. 10 SGB I; Widerspruch § 70 VwGO oder, wo je Land abgeschafft, Klage § 74 Abs. 1 Satz 2 VwGO;
//   Ende § 57 VwGO, § 222 ZPO) und Kindergeld (4. Tag § 122 Abs. 2 Nr. 1 AO, Einspruch § 355 Abs. 1 AO, Ende § 108 AO). Nur das Wort ist anders:
//   Wohngeld „Widerspruch oder Klage“, Brief ohne bekannte Stelle „Widerspruch, Einspruch oder Klage“ (fri.wid.wg, fri.wid.offen).
//   Kinderzuschlag (Familienkasse): Widerspruch, Sozialgericht (§ 15 BKGG).
// - Anhörung, Mitwirkung (keine Verwaltungsakte): ab dem Tag des Erhalts, sonst ab dem Briefdatum („Ungefähr“, nie ein zu später Tag),
//   §§ 187, 188 BGB, § 26 SGB X. Sagt der Brief „ab Datum dieses Schreibens“, immer ab dem Briefdatum („Gerechnet“, kein Feld „bekommen am“).
// - Mahnbescheid, Vollstreckungsbescheid: 2 Wochen ab Zustellung (§ 692 Abs. 1 Nr. 3, § 700, § 339 ZPO), Ende § 222 ZPO.
// - Ende an Samstag, Sonntag oder Feiertag → nächster Werktag. Nur die 9 bundesweiten Feiertage (Entscheidung des Nutzers, 20.11.2026).
// - Daten, die im Brief stehen, werden nie verschoben (§ 26 Abs. 3 Satz 2, Abs. 5 SGB X).
//
// Schnittstelle für andere Bereiche (z. B. Kostensenkung, Schuldenliste):
//   FristenOrdner.hinzu(eintrag) → 'neu' | 'da' (gleiche Frist schon gespeichert) | false (ungültig oder Speicher nicht bereit)
//   Kurzform (z. B. Kostensenkung): { art, datum, titel, stelle, quelle, notiz }: datum = Tag der Frist aus dem Brief ('JJJJ-MM-TT', „Fest“).
//     Eine unbekannte art (a–z, z. B. 'kostensenkung') wird als 'frist' mit freiem titel gespeichert; Dublettenschutz über art + datum.
//     notiz: kurzer Text (höchstens 200 Zeichen), nur als Text angezeigt.
//     tk / nk: Textschlüssel statt titel / notiz (Zweitprüfung 13.12.2026): Texte, die die App selbst erzeugt, werden sprachneutral
//     gespeichert und erst beim Anzeigen in der aktuellen Sprache beschriftet (sonst sähe eine Beratungsstelle nach der Weitergabe den
//     Titel z. B. auf Arabisch). Nur Schlüssel aus TK_ERLAUBT / NK_ERLAUBT (Schutz vor fremden Dateien), alles andere wird verworfen.
//   eintrag = { art: 'wid'|'klage' (Klage gegen Widerspruchsbescheid)|'ein' (Einspruch)|'klageein' (Klage gegen Einspruchsentscheidung)|'klagebe' (Klage gegen Bescheid)|'mit'|'anh'|'zahl'|'mb'|'vb'|'termin'|'frist'|'eigen', stelle: 'jc'|'sa'|'wg'|'fk'|'pk'|'vm'|'gericht'|'andere',
//               titel: (nur bei 'eigen', höchstens 60 Zeichen), bis: 'JJJJ-MM-TT' (fester Tag aus dem Brief, wird nie verschoben),
//               basis: { datum, erhalten, zugang, frist: '1M'|'2W'|'14T', abBrief: true (Frist läuft ab Briefdatum) } (zum Rechnen), quelle: 'brief'|'bescheid'|… (a–z),
//               schluessel: eigener Dublettenschlüssel /^[a-z0-9-]{1,40}$/ (z. B. 'ks-2027-05-31') }
//   Nur auf ausdrückliche Handlung des Nutzers aufrufen (Knopf), nie automatisch. FristenOrdner.knopf(fn, opt) liefert einen fertigen Knopf.
var FristenOrdner = (function () {
  'use strict';
  var RE_TAG = /^\d{4}-\d\d-\d\d$/;
  var ARTEN = ['wid', 'klage', 'ein', 'klageein', 'klagebe', 'mit', 'anh', 'zahl', 'mb', 'vb', 'termin', 'frist', 'eigen'];
  // 'klage': Klage gegen einen Widerspruchsbescheid (§ 87 SGG, § 74 VwGO): gleiche Rechnung wie 'wid' (Bekanntgabe, ein Monat), anderes Wort.
  // Prüfrunde 6 F1 (Fehlerart „Wort des Rechtsbehelfs geht beim Speichern verloren“): das Wort aus dem Kopf der Brief-Seite wird mitgespeichert –
  // 'ein': Einspruch (Kindergeld, Familienkasse; § 347, § 355 Abs. 1 AO); 'klageein': Klage gegen die Einspruchsentscheidung (Finanzgericht,
  // § 44 Abs. 1, § 47 Abs. 1 FGO); 'klagebe': Klage gegen den Bescheid ohne Vorverfahren (z. B. Wohngeld in Ländern ohne Widerspruch, § 74 Abs. 1
  // Satz 2 VwGO). Gleiche Rechnung wie 'wid' (4. Tag § 122 Abs. 2 Nr. 1 AO bzw. § 37 Abs. 2 SGB X, ein Monat). Test [fri-wort].
  function wieWid(a) { return a === 'wid' || a === 'klage' || a === 'ein' || a === 'klageein' || a === 'klagebe'; }
  var STELLEN = ['jc', 'sa', 'wg', 'fk', 'pk', 'vm', 'gericht', 'andere'];
  var WORTE = ['fest', 'gerechnet', 'ungefaehr', 'offen'];
  // Erlaubte Textschlüssel für tk (Titel) und nk (Notiz). Neue Schlüssel hier eintragen (und in ALT_TEXTE, falls es schon
  // gespeicherte Einträge mit übersetztem Text gibt).
  var TK_ERLAUBT = ['el.ks.titel', 'el.ks.titelHeiz'], NK_ERLAUBT = ['el.ks.tun.belege.t'];
  // Umstellung alter Einträge: bis 13.12.2026 speicherte die Kostensenkung (erweiterungen/kostensenkung.js) Titel und Notiz als Text in
  // der App-Sprache. Stand der Übersetzungen am 13.12.2026 (alle 13 Sprachen, Sie-Form, Einfache Sprache; aus src/lang/**). Fester
  // Stand mit Absicht: neue Einträge speichern nur noch Schlüssel, spätere Textänderungen betreffen die Umstellung nicht.
  var ALT_TEXTE = {
    'el.ks.titel': ['Aufforderung, die Wohnkosten zu senken', 'Das Amt sagt: Deine Wohnung kostet zu viel', 'Das Amt sagt: Ihre Wohnung kostet zu viel',
      'Request to lower your housing costs', 'مطالبة بخفض تكاليف السكن', 'درخواست کاهش هزینه‌های مسکن', 'Demande de réduire tes frais de logement',
      'Demande de réduire vos frais de logement', 'Wezwanie do obniżenia kosztów mieszkania', 'د استوګنې د لګښتونو د کمولو غوښتنه',
      'Solicitare de a reduce costurile locuinței', 'Требование снизить расходы на жильё', 'Codsi ah in la dhimo kharashka guriga',
      'Konut masraflarını düşürme talebi', 'Вимога знизити витрати на житло'],
    'el.ks.titelHeiz': ['Aufforderung, die Heizkosten zu senken', 'Das Amt sagt: Deine Heizkosten sind zu hoch', 'Das Amt sagt: Ihre Heizkosten sind zu hoch',
      'Request to lower your heating costs', 'مطالبة بخفض تكاليف التدفئة', 'درخواست کاهش هزینه‌های گرمایش', 'Demande de réduire tes frais de chauffage',
      'Demande de réduire vos frais de chauffage', 'Wezwanie do obniżenia kosztów ogrzewania', 'د تودوخې د لګښتونو د کمولو غوښتنه',
      'Solicitare de a reduce costurile de încălzire', 'Требование снизить расходы на отопление', 'Codsi ah in la dhimo kharashka kululaynta',
      'Isınma masraflarını düşürme talebi', 'Вимога знизити витрати на опалення'],
    'el.ks.tun.belege.t': ['Bemühungen belegen:', 'Schreib alles auf, was du tust.', 'Schreiben Sie alles auf, was Sie tun.', 'Document your efforts:',
      'وثّق جهودك:', 'تلاش‌هایتان را ثبت کنید:', 'Prouver tes démarches :', 'Prouver vos démarches :', 'Udokumentuj starania:',
      'Proszę udokumentować starania:', 'خپلې هڅې ثبت کړئ:', 'Dovedește eforturile:', 'Dovediți eforturile:', 'Подтверди свои усилия:',
      'Подтвердите свои усилия:', 'Caddee dadaalkaaga:', 'Çabalarını belgele:', 'Çabalarınızı belgeleyin:', 'Підтвердь свої зусилля:',
      'Підтвердьте свої зусилля:']
  };
  // Gespeicherter Text → Schlüssel aus der Liste, wenn er genau einer alten Übersetzung entspricht; sonst null (Text bleibt unverändert)
  function altSchluessel(text, liste) {
    if (!text) return null;
    for (var i = 0; i < liste.length; i++) if ((ALT_TEXTE[liste[i]] || []).indexOf(text) >= 0) return liste[i];
    return null;
  }
  var MAX = 50, TITEL_MAX = 60, NOTIZ_MAX = 200, ERLEDIGT_TAGE = 30, BALD = 7, VORBEI = 14;

  // ---------- Rechenkern (Daten immer 'JJJJ-MM-TT', ohne Uhrzeit) ----------
  // Gleiche Rechnung wie erweiterungen/fristen.js (Fristen.*); hier eigene Kopie, weil die App ohne das Prüfpaket laufen kann.
  function gueltigerTag(s) {
    if (!RE_TAG.test(String(s || ''))) return false;
    var d = tag(s); return iso(d) === s;
  }
  function tag(s) { var a = String(s).split('-').map(Number); return new Date(Date.UTC(a[0], a[1] - 1, a[2])); }
  function iso(d) { return d.toISOString().slice(0, 10); }
  function plusTage(s, n) { var d = tag(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); }
  function diff(von, bis) { return Math.round((tag(bis) - tag(von)) / 86400000); }
  function zwei(n) { return (n < 10 ? '0' : '') + n; }
  function ostern(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    var mon = Math.floor((h + l - 7 * m + 114) / 31), t = ((h + l - 7 * m + 114) % 31) + 1;
    return y + '-' + zwei(mon) + '-' + zwei(t);
  }
  var FT = {};
  function feiertage(y) {
    if (FT[y]) return FT[y];
    var o = ostern(y), s = {};
    [y + '-01-01', plusTage(o, -2), plusTage(o, 1), y + '-05-01', plusTage(o, 39), plusTage(o, 50), y + '-10-03', y + '-12-25', y + '-12-26'].forEach(function (x) { s[x] = true; });
    return (FT[y] = s);
  }
  function werktag(s) {
    var d = s;
    for (;;) {
      var w = tag(d).getUTCDay();
      if (w !== 0 && w !== 6 && !feiertage(+d.slice(0, 4))[d]) return d;
      d = plusTage(d, 1);
    }
  }
  // n Monate nach § 188 Abs. 2, 3 BGB / § 64 Abs. 2 SGG: Tag mit derselben Zahl, fehlt er, der letzte Tag des Monats
  function plusMonate(s, n) {
    var a = s.split('-').map(Number), m0 = a[1] - 1 + n, y = a[0] + Math.floor(m0 / 12), m = ((m0 % 12) + 12) % 12;
    var letzter = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return y + '-' + zwei(m + 1) + '-' + zwei(Math.min(a[2], letzter));
  }
  function endeMonat(bekannt, n) { return werktag(plusMonate(bekannt, n)); }
  function endeWochen(bekannt, n) { return werktag(plusTage(bekannt, 7 * n)); }
  function endeTage(bekannt, n) { return werktag(plusTage(bekannt, n)); }
  function endeDauer(bekannt, frist) {
    var m = /^(\d{1,2})([MWT])$/.exec(frist || ''); if (!m) return null;
    var n = +m[1]; return m[2] === 'M' ? endeMonat(bekannt, n) : m[2] === 'W' ? endeWochen(bekannt, n) : endeTage(bekannt, n);
  }
  // Nur für Bescheide (Widerspruch): Zugang (Zustellung, persönlich) sonst Briefdatum + 4; ohne Datum nur mit Erhalt: „Ungefähr“
  // post: 3 = Bescheid einer Landesbehörde nach Landes-VwVfG (Wohnberechtigungsschein, Rundfunkbeitrag): § 41 Abs. 2 VwVfG (Bund) und z. B.
  // Art. 41 Abs. 2 BayVwVfG nennen seit 2025 den vierten Tag (gesetze-im-internet.de/vwvfg/__41.html, lxgesetze.de/bayvwvfg/41, Abruf
  // 01.12.2026); dass alle 16 Länder das übernommen haben, ist nicht amtlich belegt. Für das Ende der Frist rechnet SoLo deshalb vorsichtig
  // mit dem dritten Tag (früheres Ende = sichere Seite). SGB X (§ 37 Abs. 2) gilt für Wohngeld, BAföG, UVG usw. weiter mit 4 Tagen.
  function bekanntgabe(b) {
    if (b.zugang) return { bekannt: b.zugang, wort: 'gerechnet' };
    if (b.datum) return { bekannt: plusTage(b.datum, b.post === 3 ? 3 : 4), wort: 'gerechnet' };
    if (b.erhalten) return { bekannt: b.erhalten, wort: 'ungefaehr' };
    return null;
  }
  // Anhörung, Mitwirkung (keine Verwaltungsakte, keine 4-Tage-Regel): Tag des Erhalts, sonst das Briefdatum (früher kann der Brief
  // nicht ankommen, also nie ein zu später Tag). „Ab Datum dieses Schreibens“ (abBrief): immer ab dem Briefdatum.
  function zugangEinfach(b) {
    if (b.abBrief) return b.datum ? { bekannt: b.datum, wort: 'gerechnet' } : null;
    if (b.erhalten) return { bekannt: b.erhalten, wort: 'gerechnet' };
    if (b.datum) return { bekannt: b.datum, wort: 'ungefaehr' };
    return null;
  }
  // Ende und Wort einer Frist aus ihrer Grundlage. Ergebnis: { bis, wort, bekannt }
  function rechne(e) {
    var b = e.basis || {};
    if (b.fest) return { bis: b.fest, wort: 'fest', bekannt: null };
    var z = null, frist = b.frist;
    if (wieWid(e.art)) { z = bekanntgabe(b); frist = frist || '1M'; }
    else if (e.art === 'mb' || e.art === 'vb') { z = b.zugang ? { bekannt: b.zugang, wort: 'gerechnet' } : null; frist = '2W'; }
    else if (e.art === 'mit' || e.art === 'anh') z = zugangEinfach(b);
    var bis = z && frist ? endeDauer(z.bekannt, frist) : null;
    return bis ? { bis: bis, wort: z.wort, bekannt: z.bekannt } : { bis: null, wort: 'offen', bekannt: null };
  }
  function widerspruch(datum, zugang, erhalten, post) { return rechne({ art: 'wid', basis: { datum: datum || null, zugang: zugang || null, erhalten: erhalten || null, post: post === 3 ? 3 : undefined } }); }
  function faellig(e) { return plusTage(e.bis, -BALD); }

  // Frist aus dem Text eines Briefs (Anhörung, Mitwirkung): rechnet nur, speichert nichts.
  var ZAHLWORT = { ein: 1, eine: 1, einem: 1, einer: 1, eines: 1, zwei: 2, drei: 3, vier: 4, 'fünf': 5, fuenf: 5, sechs: 6, sieben: 7, acht: 8, zehn: 10, zwölf: 12, zwoelf: 12 };
  function dauerAusText(s) {
    var m = /^(\d{1,2}|[a-zäöüß]+)\s+(Woche|Wochen|Tag|Tage|Tagen|Monat|Monats|Monate|Monaten)$/i.exec(String(s || '').trim());
    if (!m) { if (/^Monats$/i.test(String(s || '').trim())) return '1M'; if (/^Woche$/i.test(String(s || '').trim())) return '1W'; return null; }
    var n = /^\d+$/.test(m[1]) ? +m[1] : ZAHLWORT[m[1].toLowerCase()];
    if (!n || n > 99) return null;
    var u = m[2][0].toUpperCase(); return n + (u === 'W' ? 'W' : u === 'T' ? 'T' : 'M');
  }
  function datumAusText(s) {
    var m = /^(\d{1,2})\.(\d{1,2})\.(20\d{2})$/.exec(String(s || '').trim()); if (!m) return null;
    var x = m[3] + '-' + zwei(+m[2]) + '-' + zwei(+m[1]); return gueltigerTag(x) ? x : null;
  }
  // ausBrief(text, art, erhalten, opt) → { art, basis, bis, wort, zeile } oder null (keine Frist gefunden)
  // Frist nur aus einer Zeile mit Frist-Wort (BriefLesen.fristMitZeile), bei mehreren Daten das früheste. zeile = Beleg zum Anzeigen
  // (wird nicht gespeichert). opt.fest: vom Nutzer geprüfter Tag (ersetzt den Tag aus dem Brief), opt.datum: Briefdatum, wenn es fehlt.
  function ausBrief(text, art, erhalten, opt) {
    opt = opt || {};
    var BL = typeof BriefLesen !== 'undefined' ? BriefLesen : (typeof window !== 'undefined' && window.BriefLesen) || null;
    if (!BL || !text || !BL.fristMitZeile) return null;
    var fz = BL.fristFuer ? BL.fristFuer(text, art) : BL.fristMitZeile(text); // Einladung: der Termin selbst
    if (!fz) return null;
    var datum = null; try { datum = BL.lies(text, null).datum || null; } catch (e) { datum = null; }
    if (!datum && gueltigerTag(opt.datum)) datum = opt.datum;
    if ('datumFest' in opt) datum = gueltigerTag(opt.datumFest) ? opt.datumFest : null; // vom Nutzer geprüftes Briefdatum ersetzt das erkannte
    var basis = { datum: datum, erhalten: gueltigerTag(erhalten) ? erhalten : null, zugang: null, frist: null, fest: null };
    var fest = datumAusText(fz.frist);
    if (fest) basis.fest = 'fest' in opt ? (gueltigerTag(opt.fest) ? opt.fest : null) : fest;
    else { basis.frist = dauerAusText(fz.frist); if (!basis.frist) return null; if (fz.abBrief) { basis.abBrief = true; basis.erhalten = null; } }
    if (fest && !basis.fest) return null; // Feld geleert: nichts raten
    if (art === 'termin' && !basis.fest) return null; // Termin nur als fester Tag
    var e = { art: art === 'anh' ? 'anh' : art === 'termin' && fz.termin ? 'termin' : 'mit', basis: basis, zeile: fz.zeile }, r = rechne(e);
    e.bis = r.bis; e.wort = r.wort; e.bekannt = r.bekannt;
    return e;
  }

  // ---------- Daten ----------
  function textSauber(s, max) { return String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max); }
  function titelSauber(s) { return textSauber(s, TITEL_MAX); }
  function tagOderNull(s) { return gueltigerTag(s) ? s : null; }
  function leer() { return { v: 1, e: [] }; }
  function neueId() {
    try { var a = new Uint8Array(4); globalThis.crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return (b + 256).toString(16).slice(1); }).join(''); } catch (e) { return Math.random().toString(16).slice(2, 10); }
  }
  // Prüfsumme (FNV-1a) aus der zufälligen Kennung des Eintrags und dem Brieftext: erkennt nach dem Neuladen denselben Brief wieder, ohne etwas aus dem
  // Brief zu speichern. Ein anderer Brief derselben Stelle mit demselben Tag hat eine andere. Test [kl3-frist]
  function briefSumme(id, text) {
    var s = id + '|' + String(text || '').toLowerCase().replace(/[^a-z0-9äöüß]+/g, ' ').trim(), h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return (h + 0x100000000).toString(16).slice(-8);
  }
  // Ein Eintrag gegen feste Listen prüfen (aus art, stelle, wort werden Textschlüssel gebildet); Ende neu rechnen
  function eintragSauber(x) {
    if (!x || typeof x !== 'object') return null;
    // Weitergabe (src/weitergabe.js fristenRueckfall): art2/stelle2 tragen die neue Art, art/stelle den Rückfall für ältere Fassungen
    if (typeof x.art2 === 'string' && ARTEN.indexOf(x.art2) >= 0) x = Object.assign({}, x, { art: x.art2, stelle: STELLEN.indexOf(x.stelle2) >= 0 ? x.stelle2 : null });
    // Unbekannte Art (z. B. aus einer neueren Fassung) mit gültigem Ende: als Frist mit festem Tag behalten statt verwerfen (Nachprüfung Fable PR #377)
    if (typeof x.art === 'string' && ARTEN.indexOf(x.art) < 0 && /^[a-z][a-z0-9-]{0,23}$/.test(x.art) && gueltigerTag(x.bis)) {
      x = { id: x.id, art: 'frist', titel: x.titel, basis: { fest: x.bis }, quelle: x.quelle, erledigt: x.erledigt, spaeter: x.spaeter, neu: x.neu, notiz: x.notiz, schluessel: x.schluessel };
    }
    if (ARTEN.indexOf(x.art) < 0) return null;
    var b = x.basis && typeof x.basis === 'object' ? x.basis : {};
    var e = {
      id: typeof x.id === 'string' && /^[a-z0-9]{1,16}$/.test(x.id) ? x.id : neueId(),
      art: x.art, stelle: STELLEN.indexOf(x.stelle) >= 0 ? x.stelle : null,
      titel: x.art === 'eigen' || x.art === 'frist' ? titelSauber(x.titel) : '',
      basis: { datum: tagOderNull(b.datum), erhalten: tagOderNull(b.erhalten), zugang: tagOderNull(b.zugang), frist: /^\d{1,2}[MWT]$/.test(b.frist || '') ? b.frist : null, fest: tagOderNull(b.fest) },
      quelle: /^[a-z]{1,16}$/.test(x.quelle || '') ? x.quelle : 'hand',
      erledigt: tagOderNull(x.erledigt), spaeter: tagOderNull(x.spaeter), neu: typeof x.neu === 'number' && isFinite(x.neu) ? x.neu : Date.now()
    };
    if (b.abBrief === true && (e.art === 'mit' || e.art === 'anh')) e.basis.abBrief = true;
    if (b.post === 3 && wieWid(e.art)) e.basis.post = 3; // Landesbehörde: vorsichtig 3 Tage (bekanntgabe)
    var notiz = textSauber(x.notiz, NOTIZ_MAX); if (notiz) e.notiz = notiz;
    // Textschlüssel (sprachneutral) nur aus den festen Listen; ein alter Text, der genau einer Übersetzung entspricht, wird zum Schlüssel
    if (e.art === 'frist') {
      var tk = TK_ERLAUBT.indexOf(x.tk) >= 0 ? x.tk : altSchluessel(e.titel, TK_ERLAUBT);
      if (tk) { e.tk = tk; e.titel = ''; }
    }
    var nk = NK_ERLAUBT.indexOf(x.nk) >= 0 ? x.nk : altSchluessel(e.notiz, NK_ERLAUBT);
    if (nk) { e.nk = nk; delete e.notiz; }
    if (typeof x.schluessel === 'string' && /^[a-z0-9-]{1,40}$/.test(x.schluessel)) e.schluessel = x.schluessel;
    if (/^[0-9a-f]{8}$/.test(x.brief || '')) e.brief = x.brief; // Prüfsumme des Briefs (briefSumme), nie der Text
    if (e.art === 'eigen' && !e.titel) return null;
    // Ratsuchende: das gespeicherte Datum zeigen, nicht selbst rechnen (Prüfer 29.12.2026, Test [ohne-bescheid]); fehlt es, steht dort „offen“
    var r = frei() || e.basis.fest ? rechne(e) : tagOderNull(x.bis) ? { bis: x.bis, wort: WORTE.indexOf(x.wort) >= 0 ? x.wort : 'gerechnet' } : { bis: null, wort: 'offen' };
    e.bis = r.bis; e.wort = r.wort;
    return e;
  }
  // Laden mit Prüfung: Unbekanntes weg, erledigte nach 30 Tagen weg, höchstens 50 Einträge (zuerst erledigte kürzen, sonst die ältesten)
  function normiere(json, heute) {
    var d; try { d = typeof json === 'string' ? JSON.parse(json) : json; } catch (e) { d = null; }
    var x = leer();
    if (!d || typeof d !== 'object') return x;
    var grenze = heute ? plusTage(heute, -ERLEDIGT_TAGE) : null;
    if (Array.isArray(d.e)) {
      d.e.forEach(function (y) { var e = eintragSauber(y); if (e && !(grenze && e.erledigt && e.erledigt < grenze)) x.e.push(e); });
      x.e.sort(function (a, b) { return b.neu - a.neu; });
      if (x.e.length > MAX) x.e = kuerzen(x.e);
    }
    // d.wb (Zustand alter Folgeanträge bis 1.8) wird ignoriert
    return x;
  }
  // Auf 50 kürzen: offene bleiben (die neuesten), erledigte werden zuerst entfernt. liste: neueste zuerst
  function kuerzen(liste) {
    var offen = liste.filter(function (e) { return !e.erledigt; }), erl = liste.filter(function (e) { return e.erledigt; });
    var behalten = offen.slice(0, MAX).concat(erl.slice(0, Math.max(0, MAX - offen.length)));
    return liste.filter(function (e) { return behalten.indexOf(e) >= 0; });
  }
  // Dublettenschutz: gleiche Art, Stelle und gleiches Ende (bzw. gleiche Grundlage, solange das Datum fehlt)
  function schluessel(e) {
    if (e.schluessel) return 'k|' + e.schluessel;
    var b = e.basis || {};
    var wann = e.bis || ('o' + (b.datum || '') + '/' + (b.zugang || '') + '/' + (b.erhalten || '') + '/' + (b.frist || ''));
    return e.art + '|' + (e.stelle || '') + '|' + (e.tk ? 'tk:' + e.tk + '|' : e.titel ? e.titel.toLowerCase() + '|' : '') + wann;
  }
  // Auswahl für den Hinweis beim Öffnen: offen, nicht „später“, endet in 0–7 Tagen oder seit 1–14 Tagen abgelaufen
  // Sortiert: früheres Ende zuerst (abgelaufen vor heute vor morgen), bei gleichem Tag „Fest“ zuerst.
  function zeigen(liste, heute) {
    var rang = function (e) { return WORTE.indexOf(e.wort); };
    return liste.filter(function (e) {
      if (e.erledigt || !e.bis || (e.spaeter && e.spaeter > heute)) return false;
      return heute >= faellig(e) && diff(heute, e.bis) >= -VORBEI;
    }).sort(function (a, b) { return (a.bis < b.bis ? -1 : a.bis > b.bis ? 1 : 0) || rang(a) - rang(b); });
  }
  function offeneSortiert(liste) {
    return liste.filter(function (e) { return !e.erledigt; }).sort(function (a, b) {
      if (!a.bis !== !b.bis) return a.bis ? -1 : 1;
      return (a.bis || '') < (b.bis || '') ? -1 : (a.bis || '') > (b.bis || '') ? 1 : WORTE.indexOf(a.wort) - WORTE.indexOf(b.wort);
    });
  }
  // „Später erinnern“: morgen
  function spaeterTag(e, heute) { return plusTage(heute, 1); }

  // =====================================================================
  // Oberfläche
  // =====================================================================
  var ctx = null, daten = null, geladen = false, erlaubt = true, uhrTest = null, letzteNeu = null, ladeNr = 0;
  var speicher = {
    laden: function (cb) { try { cb(localStorage.getItem('lotse.fristliste')); } catch (e) { cb(null); } },
    schreiben: function (text, cb) { try { localStorage.setItem('lotse.fristliste', text); cb(null); } catch (e) { cb(e); } }
  };
  function speicherOrt(s) { if (s && s.laden) speicher.laden = s.laden; if (s && s.schreiben) speicher.schreiben = s.schreiben; }
  var $ = function (id) { return document.getElementById(id); };
  function t(k, p) { return ctx.t(k, p); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopfEl(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function heute() {
    if (uhrTest) return uhrTest;
    var d = new Date(); return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate());
  }
  var WT = ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'];
  function datumText(s) {
    var d = new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
    var x = ctx.datum(d);
    return ctx.lang && ctx.lang() === 'de' ? WT[d.getDay()] + ', ' + x : x; // Wochentag nur auf Deutsch
  }
  function restText(bis, h) {
    var n = diff(h || heute(), bis);
    if (n === 0) return t('fri.rest.heute');
    if (n === 1) return t('fri.rest.morgen');
    if (n === -1) return t('fri.rest.gestern');
    return n > 1 ? t('fri.rest.tage', { n: String(n) }) : t('fri.rest.vorbei', { n: String(-n) });
  }
  // Text zu einem gespeicherten Textschlüssel (tk/nk) in der aktuellen Sprache; fehlt die Übersetzung (t liefert den Schlüssel), null
  function schluesselText(k) { var s = k ? t(k) : ''; return s && s !== k ? s : null; }
  function notizVon(e) { return (e.nk && schluesselText(e.nk)) || e.notiz || ''; }
  // Bescheid-Prüfung und Fristberechnung nur für Beratungsstellen (src/app.js bescheidFrei, Test [ohne-bescheid]); ohne App (Node-Tests): ja
  function frei() { var B = typeof window !== 'undefined' ? window.SoloBeratung : null; return !B || !B.bescheid || B.bescheid(); }
  function titelVon(e) {
    // Ohne Bescheid-Prüfung nie „Widerspruch“, „Klage“ oder „Einspruch“ im Titel: nur, zu welcher Stelle der Termin gehört
    if (!frei() && (wieWid(e.art) || e.art === 'mb' || e.art === 'vb')) return t('fri.titel.bescheid', { stelle: e.stelle && e.stelle !== 'andere' ? t('fri.stelle.' + e.stelle) : '\u0000' }).replace(/\s*[(（]\s*\u0000\s*[)）]/g, '').trim();
    if (e.art === 'frist' && e.tk) { var st = schluesselText(e.tk); if (st) return st; }
    if (e.art === 'eigen' || (e.art === 'frist' && e.titel)) return e.titel;
    // Rechtsweg je Stelle: Wohngeld Verwaltungsrechtsweg (Widerspruch § 70 VwGO, je Land abgeschafft: dann Klage, § 68 Abs. 1 Satz 2, § 74 VwGO);
    // Brief ohne bekannte Stelle: Widerspruch, Einspruch (Kindergeld, § 355 AO) oder Klage. Die App legt sich dann nicht auf ein Wort fest.
    var s = t(widOffen(e) ? 'fri.art.wid.offen' : e.art === 'wid' && e.stelle === 'wg' ? 'fri.art.wid.wg' : 'fri.art.' + e.art, { stelle: e.stelle && e.stelle !== 'andere' ? t('fri.stelle.' + e.stelle) : '\u0000' });
    return s.replace(/\s*[(（]\s*\u0000\s*[)）]/g, '').replace(/\u0000/g, t('fri.stelle.andere')).trim();
  }
  function widOffen(e) { return e.art === 'wid' && (!e.stelle || e.stelle === 'andere'); }
  function bereit() { return !!(ctx && geladen && daten); }
  function aktivListe() {
    if (!bereit()) return [];
    return daten.e.slice();
  }
  // Speichern; fertig(ok) meldet, ob es geklappt hat (Speicher voll, gesperrt …)
  function sichern(fertig) {
    var ok = true;
    try { speicher.schreiben(JSON.stringify(daten), function (err) { if (err) ok = false; }); } catch (e) { ok = false; }
    if (fertig) fertig(ok);
    return ok;
  }
  function aendern() { var ok = sichern(); neuZeichnen(); pushPlanen(); return ok; }
  // Beobachter (z. B. Kachel „Nächste Frist“ der Startseite, src/design.js): nach jedem Neuzeichnen und SOFORT beim Wechsel des Vorgangs
  // (neuLaden), damit nie eine Frist des vorigen Vorgangs stehen bleibt (Fund 14.12.2026, Fehlerart „Daten anderer sichtbar“, Test [design-weich-wechsel]).
  var hoerer = [];
  function melden() { hoerer.forEach(function (fn) { try { fn(); } catch (e) { /* Beobachter-Fehler stören die Fristen nicht */ } }); }
  function neuZeichnen() {
    if (ctx && ctx.neu) { try { ctx.neu(); } catch (e) {} }
    render();
    var s = $('friStart'); if (s && s.getAttribute('data-art') === 'hinweis') startHinweisZeichnen(false);
    melden();
  }
  function findeId(id) { return daten ? daten.e.filter(function (e) { return e.id === id; })[0] || null : null; }
  function setzeZustand(e, feld, wert) {
    var x = findeId(e.id); if (x) x[feld] = wert;
  }
  // Eingabe der Schnittstelle vereinheitlichen (Kurzform mit datum, unbekannte Art → 'frist')
  function eingabe(roh) {
    if (!roh || typeof roh !== 'object') return null;
    var x = Object.assign({}, roh);
    if (!x.bis && !x.basis && x.datum) x.bis = x.datum; // Kurzform: datum = Tag der Frist
    if (typeof x.art === 'string' && ARTEN.indexOf(x.art) < 0) {
      if (!/^[a-z][a-z0-9-]{0,23}$/.test(x.art) || !gueltigerTag(x.bis)) return null;
      if (!x.schluessel) x.schluessel = x.art + '-' + x.bis;
      x.art = 'frist';
    }
    // Fester Tag ohne Grundlage (z. B. { art: 'zahl', bis }) gilt als „Fest“; sonst wird das Ende immer aus der Grundlage gerechnet
    if (x.bis && !x.basis) x.basis = { fest: x.bis };
    return x;
  }
  function hinzuIntern(roh) {
    if (!bereit()) return { s: 'fehler' };
    var e = eintragSauber(eingabe(roh)); if (!e) return { s: 'fehler' };
    var k = schluessel(e);
    // Nur offene Einträge sind Dubletten: Ist die gleiche Frist schon erledigt, gehört der neue Brief wohl zu einem anderen Bescheid desselben Tags
    // (andere Person oder Nummer). Früher „steht schon in Mein Ordner“ ohne offene Frist und ohne Erinnerung (Prüfrunde 9, B10, Test [r9-frist])
    var da = daten.e.filter(function (x) { return !x.erledigt && schluessel(x) === k; })[0];
    if (da) return { s: 'da', id: da.id };
    e.neu = Date.now(); e.erledigt = null; e.spaeter = null;
    if (daten.e.length >= MAX) {
      // Liste voll: zuerst erledigte entfernen (die ältesten); sind alle 50 offen, nichts überschreiben
      if (!daten.e.some(function (x) { return x.erledigt; })) return { s: 'voll' };
      var erl = daten.e.filter(function (x) { return x.erledigt; }).sort(function (a, b) { return a.neu - b.neu; })[0];
      daten.e = daten.e.filter(function (x) { return x !== erl; });
    }
    daten.e.unshift(e);
    var ok = aendern();
    if (!ok) { daten.e = daten.e.filter(function (x) { return x !== e; }); neuZeichnen(); return { s: 'fehler' }; }
    letzteNeu = e.id;
    return { s: 'neu', id: e.id, e: e };
  }
  function hinzu(roh) { var s = hinzuIntern(roh).s; return s === 'neu' || s === 'da' ? s : false; } // 'voll' und Fehler: false
  function antwort(r) { return r.s === 'da' ? t('fri.schonDa') : r.s === 'voll' ? t('fri.voll') : t('fri.fehler'); }
  function entfernen(id) {
    if (!bereit()) return false;
    var n = daten.e.length; daten.e = daten.e.filter(function (x) { return x.id !== id; });
    if (daten.e.length === n) return false;
    aendern(); return true;
  }

  // Meldung mit „Rückgängig“ (10 Sekunden), immer als Text. Nach einem Wechsel des Vorgangs (neuLaden) gilt „Rückgängig“ nicht mehr,
  // sonst schriebe es in den falschen Vorgang.
  function meldung(box, text, rueck) {
    if (!box) return;
    clearTimeout(box._uhr); box._uhr = null;
    box.textContent = '';
    box.appendChild(document.createTextNode(text));
    if (rueck) {
      var nr = ladeNr;
      box.appendChild(document.createTextNode(' '));
      box.classList.add('fri-rueck-box');
      var b = knopfEl('linkbtn', t('fri.rueck'), function () { clearTimeout(box._uhr); box.textContent = ''; if (nr === ladeNr && bereit()) rueck(); });
      box.appendChild(b);
      box._uhr = setTimeout(function () { if (b.parentNode === box) box.removeChild(b); }, 10000);
    }
  }
  function meldungenLeeren() {
    Array.prototype.forEach.call(document.querySelectorAll('#friMsg, .fri-merken .msg, .fri-rueck-box'), function (m) { clearTimeout(m._uhr); m._uhr = null; m.textContent = ''; });
    Array.prototype.forEach.call(document.querySelectorAll('.fri-merken-btn.fri-ist-gemerkt'), function (b) { b.textContent = t('fri.merken'); b.classList.remove('fri-ist-gemerkt'); }); // anderer Vorgang: nichts gemerkt
    var s = $('friStart'); if (s && s.getAttribute('data-art') === 'meldung') { var p = s.querySelector('p'); if (p) clearTimeout(p._uhr); s.remove(); }
  }

  // ---------- Knopf „Frist merken“ (für „Brief prüfen“ und andere Bereiche) ----------
  // fn(wert) liefert den Eintrag; opt.feld: 'erhalten' | 'zugang' | 'datum' (Datumsfeld davor, freiwillig) oder 'fest' (Tag aus dem Brief,
  // vorausgefüllt mit opt.wert, änderbar); opt.zeile: Beleg aus dem Brief (wird nur angezeigt)
  var knopfNr = 0;
  function knopf(fn, opt) {
    opt = opt || {};
    var box = el('div', 'fri-merken'), feld = null, nr = ++knopfNr;
    if (opt.zeile) { var bz = el('p', 'small fri-zeile', t('fri.zeile', { zeile: textSauber(opt.zeile, 160) })); box.appendChild(bz); }
    if (['erhalten', 'zugang', 'datum', 'fest'].indexOf(opt.feld) >= 0) {
      var f = el('div', 'field'), l = el('label', null, t('fri.feld.' + opt.feld)); l.htmlFor = 'friFeld' + nr;
      feld = el('input'); feld.type = 'date'; feld.id = 'friFeld' + nr;
      if (gueltigerTag(opt.wert)) feld.value = opt.wert;
      f.appendChild(l); f.appendChild(feld); box.appendChild(f);
    }
    // opt.datumFeld: zusätzlich „Datum des Briefs“, vorausgefüllt mit dem aus dem Brief gelesenen Datum (opt.datumWert), zum Prüfen;
    // gerechnet wird nur mit dem Wert im Feld (Datum erst bestätigen, dann Frist; Verkaufsprüfung 03.12.2026)
    var feld2 = null;
    if (opt.datumFeld) {
      var f2 = el('div', 'field'), l2 = el('label', null, t(gueltigerTag(opt.datumWert) ? 'fri.feld.datum.pruefen' : 'fri.feld.datum')); l2.htmlFor = 'friFeldD' + nr;
      feld2 = el('input'); feld2.type = 'date'; feld2.id = 'friFeldD' + nr; feld2.className = 'fri-datum';
      if (gueltigerTag(opt.datumWert)) feld2.value = opt.datumWert;
      f2.appendChild(l2); f2.appendChild(feld2); box.appendChild(f2);
    }
    var b = knopfEl('btn ghost klein', t('fri.merken'), function () {
      var wert = feld && gueltigerTag(feld.value) ? feld.value : null;
      if (opt.feld === 'fest' && !wert) { meldung(m, t('fri.feld.fest.fehlt')); feld.focus(); return; }
      var e = null; try { e = fn(wert, feld2 && gueltigerTag(feld2.value) ? feld2.value : null); } catch (x) { e = null; }
      // opt.ersetze(): Kennung einer vorher hier gemerkten Frist desselben Bescheids (z. B. Datum berichtigt). Die neue Frist ersetzt sie, „Rückgängig“
      // stellt sie wieder her (Paket 1, Punkt 10: sonst standen beide Fristen in „Mein Ordner“, Test [p1-frist]). opt.danach(r): Ergebnis an den Aufrufer
      var altId = null; try { altId = opt.ersetze ? opt.ersetze() : null; } catch (x) { altId = null; }
      var r = hinzuIntern(e), altE = null;
      if (r.s === 'neu' && altId && altId !== r.id) { altE = daten.e.filter(function (x) { return x.id === altId && !x.erledigt; })[0] || null; if (altE) entfernen(altId); }
      if (opt.danach) { try { opt.danach(r); } catch (x) { /* Aufrufer-Fehler stören das Merken nicht */ } }
      // Sichtbarer Zustand am Knopf selbst (UX-Audit B): „Gemerkt ✓“; Rückgängig stellt ihn zurück
      if (r.s === 'neu' || r.s === 'da') { b.textContent = t('fri.gemerktKnopf'); b.classList.add('fri-ist-gemerkt'); }
      if (r.s === 'neu') meldung(m, t('fri.gemerkt', { titel: titelVon(r.e), datum: r.e.bis ? datumText(r.e.bis) : t('fri.wort.offen') }) + (altE && opt.ersetztText ? ' ' + opt.ersetztText : ''), function () {
        entfernen(r.id);
        if (altE && bereit() && !daten.e.some(function (x) { return x.id === altE.id; })) { daten.e.unshift(altE); aendern(); if (opt.danach) { try { opt.danach({ s: 'da', id: altE.id, zurueck: true }); } catch (x) { /* nichts */ } } }
        meldung(m, t('fri.entfernt')); b.textContent = t('fri.merken'); b.classList.remove('fri-ist-gemerkt');
      });
      else meldung(m, antwort(r));
      if (r.s === 'neu' && r.e.bis) pushFrage(box);
    });
    b.classList.add('fri-merken-btn');
    b.setAttribute('aria-describedby', 'friMerkenT' + nr);
    box.appendChild(b);
    var hint = el('p', 'small muted', t('fri.merken.t')); hint.id = 'friMerkenT' + nr; box.appendChild(hint);
    var m = el('p', 'msg'); m.setAttribute('role', 'status'); box.appendChild(m);
    return box;
  }
  // Für Anhörung und Mitwirkung in „Brief prüfen“: nur, wenn eine Frist im Brief steht
  // Vor dem Speichern: Zeile aus dem Brief und Tag zeigen; ein fester Tag steht im Feld und kann geändert werden.
  // „Ab Datum dieses Schreibens“: kein Feld „bekommen am“, nur „Datum des Briefs“.
  // Dauer („innerhalb von zwei Wochen“): Das Briefdatum steht vorausgefüllt im Feld „Datum des Briefs (… bitte prüfen)“; gerechnet wird
  // nur mit dem Feld, nie still mit dem erkannten Datum (Verkaufsprüfung 03.12.2026: Frist erst nach Bestätigung des Briefdatums).
  // stelle: bestätigter Absender aus „Brief bekommen“ ('jc', 'fk' …). Ohne Stelle sahen zwei Anhörungen verschiedener Stellen mit demselben
  // Tag wie eine Dublette aus (zweite Frist ging verloren, Prüfung Prozessketten 13.12.2026) und der Titel hieß „Termin bei Stelle“.
  function briefKnopf(text, art, stelle) {
    var probe = ausBrief(text, art, null);
    if (!probe) return null;
    var b = probe.basis, st = STELLEN.indexOf(stelle) >= 0 && stelle !== 'andere' ? stelle : null;
    var fertig = function (e) { if (e) { e.quelle = 'brief'; delete e.zeile; if (st) e.stelle = st; e.id = neueId(); e.brief = briefSumme(e.id, text); } return e; };
    // Datum im selben Kasten berichtigt und noch einmal gemerkt: Die neue Frist ersetzt die vorher hier gemerkte (wie beim Bescheid, [p1-frist];
    // sonst standen beide in „Mein Ordner“). „Rückgängig“ holt die alte zurück (Kennzeichen zurueck).
    // Nur eine hier NEU gemerkte Frist gehört diesem Kasten: „steht schon in Mein Ordner“ meint die Frist eines anderen Briefs oder eine selbst
    // eingetragene, sie wird nie ersetzt (Prüfung 21033502, K1). Tests [kl-frist], [kl-fremd]
    // Nach dem Neuladen gehört auch eine früher aus genau diesem Brief gemerkte Frist dazu (briefSumme, [kl3-frist]). Ersetzt wird sie nur, wenn das
    // Datum hier berichtigt wurde oder sie gerade als „steht schon“ gemeldet war; sonst bleiben im Zweifel beide stehen.
    var hier = null, berichtigt = false, meine = function (x) { return !x.erledigt && x.quelle === 'brief' && !!x.brief && x.brief === briefSumme(x.id, text) && x.art === probe.art && (x.stelle || '') === (st || ''); }; // Art und Stelle gehören dazu: Aus einem Brief können ein Termin und eine Unterlagen-Frist kommen (Prüfer 26.12.2026, ernst)
    var ersatz = function (o) { o.ersetze = function () { if (hier || !berichtigt || !bereit()) return hier; var a = daten.e.filter(meine)[0]; return a ? a.id : null; }; o.danach = function (r) { if (r && (r.s === 'neu' || r.zurueck || (r.s === 'da' && meine(findeId(r.id) || {})))) hier = r.id; }; o.ersetztText = t('fri.ersetzt'); return o; };
    if (b.fest) {
      return knopf(function (wert) {
        berichtigt = wert !== b.fest; return fertig(ausBrief(text, art, null, { fest: wert }));
      }, ersatz({ feld: 'fest', wert: b.fest, zeile: probe.zeile }));
    }
    return knopf(function (wert, datum) {
      berichtigt = !!wert || datum !== b.datum; return fertig(ausBrief(text, art, b.abBrief ? null : wert, { datumFest: datum }));
    }, ersatz({ feld: b.abBrief ? null : 'erhalten', datumFeld: true, datumWert: b.datum, zeile: probe.zeile }));
  }

  // ---------- Liste (Unterseite „Fristen“ in „Mein Ordner“) ----------
  function rechnungText(e) {
    var b = e.basis || {}, r = rechne(e);
    if (e.wort === 'fest') return t('fri.rechnung.fest');
    if (e.wort === 'offen') return t('fri.wort.offen.t');
    var dauer = dauerText(b.frist); // nur für Anhörung und Mitwirkung gebraucht
    if (wieWid(e.art)) return b.zugang ? t('fri.rechnung.wid.zugang', { bekannt: datumText(r.bekannt) }) : b.datum ? t(b.post === 3 ? 'fri.rechnung.wid3' : 'fri.rechnung.wid', { datum: datumText(b.datum), bekannt: datumText(r.bekannt) }) : t('fri.rechnung.wid.ohne', { bekannt: datumText(r.bekannt) });
    if (e.art === 'mb' || e.art === 'vb') return t('fri.rechnung.zustellung', { datum: datumText(b.zugang) });
    if (b.abBrief) return t('fri.rechnung.woche.brief', { datum: datumText(b.datum), dauer: dauer });
    return b.erhalten ? t('fri.rechnung.woche', { bekannt: datumText(b.erhalten), dauer: dauer }) : t('fri.rechnung.woche.ohne', { datum: datumText(b.datum), dauer: dauer });
  }
  function dauerText(f) {
    var m = /^(\d{1,2})([MWT])$/.exec(f || ''); if (!m) return '';
    var n = +m[1], k = m[2] === 'M' ? 'm' : m[2] === 'W' ? 'w' : 't';
    return t('fri.dauer.' + k + (n === 1 ? '1' : ''), { n: String(n) });
  }
  var PILL = { fest: 'ja', gerechnet: 'na', ungefaehr: 'vielleicht', offen: 'nein' };
  function eintragEl(e, h) {
    var art = el('article', 'fri-e'); art.id = 'fri-' + e.id;
    var kopf = el('h3', 'fri-titel', titelVon(e)); kopf.setAttribute('data-eingabe', ''); art.appendChild(kopf); // Name von Nutzern: Notumbruch überlanger Wörter erlaubt (tools/bildvergleich.js)
    var z = el('p', 'fri-bis');
    // Abzeichen „Gerechnet“: aus dem Tag, an dem der Brief kam (Zugang/Erhalt), oder aus dem Datum des Briefs (Prüfrunde 6 F3)
    var nur = !frei(), fremd = nur && e.art !== 'eigen'; // Ratsuchende: nur das Datum. Alles außer „eigen“ kommt von der Beratungsstelle oder aus einer früheren Version: neutraler Hinweis, kein Rechenweg, kein neues Rechnen
    var wt = wortErklaerung(e);
    var w = el('span', 'pill ' + PILL[e.wort], t('fri.wort.' + e.wort)); w.title = t(wt);
    if (e.bis) { var bb = el('b', null, t('fri.bis', { datum: datumText(e.bis), rest: restText(e.bis, h) })); z.appendChild(bb); z.appendChild(document.createTextNode(' ')); }
    if (!nur) { z.appendChild(w); z.appendChild(el('span', 'small muted fri-wort-t', ' ' + t(wt))); } // Abzeichen gleich erklärt (UX-Audit B)
    else if (!e.bis) z.appendChild(document.createTextNode(t('fri.wort.offen')));
    art.appendChild(z);
    if (fremd) art.appendChild(el('p', 'small fri-von-beratung', t('fri.vonBeratung')));
    else if (e.art !== 'eigen') art.appendChild(el('p', 'small', t(widOffen(e) ? 'fri.wid.offen' : 'fri.art.' + e.art + '.t')));
    if (!nur && e.art === 'wid' && e.stelle === 'wg') art.appendChild(el('p', 'small', t('fri.wid.wg')));
    var nz = notizVon(e); if (nz) art.appendChild(el('p', 'small fri-notiz', nz)); // nur als Text
    var ab = ctx.ablauf ? ctx.ablauf() : null;
    if (ab && e.bis) { var abTag = ab.getFullYear() + '-' + zwei(ab.getMonth() + 1) + '-' + zwei(ab.getDate()); if (abTag < e.bis) art.appendChild(el('p', 'small warn', t('fri.vorgangWeg', { datum: datumText(abTag), bis: datumText(e.bis) }))); }
    if (e.art !== 'eigen' && !nur) {
      var d = el('details', 'fri-det mehr'), su = el('summary', null, t('fri.rechnung')); d.appendChild(su);
      if (e.wort !== 'fest' && e.wort !== 'offen') d.appendChild(el('p', null, rechnungText(e)));
      else if (e.wort === 'fest') d.appendChild(el('p', null, t('fri.rechnung.fest')));
      if (e.wort === 'gerechnet' || e.wort === 'ungefaehr') d.appendChild(el('p', 'small', t('fri.rechnung.feiertag')));
      if (['wid', 'ein', 'mit', 'anh', 'mb', 'vb'].indexOf(e.art) >= 0) d.appendChild(el('p', 'small', t('fri.eingang')));
      if (wieWid(e.art)) d.appendChild(el('p', 'small', t('fri.belehrung')));
      art.appendChild(d);
    }
    var btns = el('div', 'btns');
    btns.appendChild(knopfEl('btn klein', t('fri.erledigt'), function () {
      setzeZustand(e, 'erledigt', heute());
      if (!aendern()) { setzeZustand(e, 'erledigt', null); neuZeichnen(); meldung($('friMsg'), t('fri.fehler')); return; }
      meldung($('friMsg'), t('fri.erledigt.ok'), function () { setzeZustand(e, 'erledigt', null); aendern(); });
      var hh = $('friH'); if (hh) hh.focus();
    }));
    if (!fremd) btns.appendChild(knopfEl('btn ghost klein', t('fri.aendern'), function (ev) { aendernForm(art, e, ev.currentTarget); }));
    btns.appendChild(knopfEl('linkbtn fri-weg', t('fri.loeschen'), function () {
      var alt = JSON.parse(JSON.stringify(findeId(e.id)));
      entfernen(e.id);
      meldung($('friMsg'), t('fri.entfernt'), function () { if (!findeId(alt.id)) { daten.e.unshift(alt); aendern(); } });
      var hh = $('friH'); if (hh) hh.focus();
    }));
    art.appendChild(btns);
    return art;
  }
  function wortErklaerung(e) {
    var b = e.basis || {};
    var abAnkunft = e.wort === 'gerechnet' && ((wieWid(e.art) && b.zugang) || ((e.art === 'mb' || e.art === 'vb') && b.zugang) || ((e.art === 'mit' || e.art === 'anh') && !b.abBrief && b.erhalten));
    return abAnkunft ? 'fri.wort.zugang.t' : 'fri.wort.' + e.wort + '.t';
  }
  // „Datum ändern“: je nach Art das Datum, aus dem gerechnet wird, oder der feste Tag
  function aendernForm(art, e, ausloeser) {
    var alt = art.querySelector('form'); if (alt) { alt.remove(); ausloeser.setAttribute('aria-expanded', 'false'); return; }
    ausloeser.setAttribute('aria-expanded', 'true');
    // Prüfrunde 6 F3 (Fehlerart „stiller Nicht-Effekt“): angeboten wird genau das Datum, aus dem gerechnet wird. Bei Bescheiden mit Zugangstag
    // (bekanntgabe nimmt zugang vor datum) ist das der Tag, an dem der Brief kam – vorher wurde „Datum des Briefs“ geändert und nicht verwendet.
    // Sind beide Tage gespeichert, stehen beide im Formular und beide sind änderbar (Paket 5, kleine Liste; Test [kl-frist]).
    var b = e.basis, feld = e.wort === 'fest' || ['zahl', 'termin', 'frist', 'eigen'].indexOf(e.art) >= 0 ? 'fest' : wieWid(e.art) ? (b.zugang && !b.datum ? 'zugang' : 'datum') : b.abBrief ? 'datum' : (e.art === 'mb' || e.art === 'vb') ? 'zugang' : 'erhalten';
    var f = el('form', 'fri-form'); f.setAttribute('novalidate', '');
    var id = 'friAendern-' + e.id, l = el('label', null, t(feld === 'fest' ? 'fri.eigen.bis' : wieWid(e.art) && feld === 'zugang' ? 'fri.feld.bekommen' : 'fri.feld.' + feld)); l.htmlFor = id;
    var i = el('input'); i.type = 'date'; i.id = id; i.value = b[feld] || (feld === 'fest' ? e.bis || '' : '');
    var s = el('button', 'btn klein', t('fri.speichern')); s.type = 'submit';
    var m = el('p', 'msg'); m.setAttribute('role', 'status');
    f.appendChild(l);
    // „Brief bekommen am“: nur eintragen, wenn der Brief später ankam als vermutet; Beleg aufheben (Nachprüfung Fable PR #377, Punkt 8)
    if (wieWid(e.art) && feld === 'zugang') { var hz = el('p', 'small hint fri-bekommen-h', t('fri.feld.bekommen.h')); hz.id = id + '-h'; i.setAttribute('aria-describedby', hz.id); f.appendChild(hz); }
    f.appendChild(i);
    // Widerspruchsfrist ohne Zugangstag: „Brief bekommen am“ zusätzlich anbieten. Sonst trugen Laien den Ankunftstag als Briefdatum ein, die App
    // rechnete noch einmal die Tage bis zur Bekanntgabe dazu und die Frist lag zu spät (Reifeprüfung Paket 5, K5, Test [p5-zugang])
    var iz = null;
    if (wieWid(e.art) && feld === 'datum') {
      var lz = el('label', null, t('fri.feld.bekommen')); lz.htmlFor = id + '-z';
      var hz2 = el('p', 'small hint fri-bekommen-h', t('fri.feld.bekommen.h')); hz2.id = id + '-zh';
      iz = el('input'); iz.type = 'date'; iz.id = id + '-z'; iz.value = b.zugang || ''; iz.setAttribute('aria-describedby', hz2.id);
      f.appendChild(lz); f.appendChild(hz2); f.appendChild(iz);
    }
    f.appendChild(s); f.appendChild(m);
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!gueltigerTag(i.value)) { if (window.Bausteine) Bausteine.feldFehler(i, t('fri.eigen.fehlt')); else { m.textContent = t('fri.eigen.fehlt'); i.focus(); } return; } // Fehler am Feld (GOV.UK)
      // Ankunft vor dem Briefdatum ist ein Tippfehler: nicht still übernehmen
      if (iz && iz.value && (!gueltigerTag(iz.value) || iz.value < i.value)) { var tz = t(gueltigerTag(iz.value) ? 'fri.zugang.vorDatum' : 'fri.eigen.fehlt'); if (window.Bausteine) Bausteine.feldFehler(iz, tz); else { m.textContent = tz; iz.focus(); } return; }
      var x = findeId(e.id); if (!x) return;
      var vorher = x.bis;
      // Früher angekommen als die Bekanntgabe-Fiktion (§ 37 Abs. 2 SGB X: 4. Tag; Landesbehörden vorsichtig 3. Tag): die Fiktion gilt weiter,
      // der Ankunftstag wird nicht gespeichert (sonst Frist zu kurz; Opus-Prüfer PR #424, Test [p5-zugang])
      // Beide Felder unverändert: nichts neu bewerten. Feld „bekommen am“ geleert oder früh: es zählt wieder das Briefdatum
      if (iz && !(iz.value === (b.zugang || '') && i.value === b.datum)) x.basis.zugang = iz.value && iz.value > plusTage(i.value, x.basis.post === 3 ? 3 : 4) ? iz.value : null;
      x.basis[feld] = i.value; var r = rechne(x); x.bis = r.bis; x.wort = r.wort;
      // Ändert sich das Ende nicht (z. B. derselbe Tag), sagt die App es, statt still zu schließen (Prüfrunde 6 F3, Test [fri-aendern-wirkt])
      if (vorher && r.bis === vorher) { aendern(); var nf = $('fri-' + e.id); if (nf) { var mm = el('p', 'msg fri-gleich', t('fri.aendern.gleich', { datum: datumText(r.bis) })); mm.setAttribute('role', 'status'); nf.appendChild(mm); } return; }
      aendern(); var neu = $('fri-' + e.id); var h3 = neu && neu.querySelector('h3'); if (h3) { h3.setAttribute('tabindex', '-1'); h3.focus(); }
    });
    // Direkt unter die eigene Knopfzeile (Eltern des Auslösers): art.querySelector('.btns') fand auch verschachtelte Knopfzeilen
    // (z. B. im Untätigkeits-Kasten „Sachstandsanfrage“), dann warf insertBefore NotFoundError und „Ändern“ öffnete nichts (05.12.2026)
    var kz = ausloeser.parentNode;
    art.insertBefore(f, kz && kz.parentNode === art ? kz.nextSibling : null);
    i.focus();
  }
  function eigenForm(box) {
    var d = el('details', 'fri-eigen mehr mehr-block'), su = el('summary', null, t('fri.eigen')); d.appendChild(su);
    var f = el('form', 'fri-form'); f.setAttribute('novalidate', '');
    var l1 = el('label', null, t('fri.eigen.titel')); l1.htmlFor = 'friEigenTitel';
    var i1 = el('input'); i1.type = 'text'; i1.id = 'friEigenTitel'; i1.maxLength = TITEL_MAX; i1.setAttribute('autocomplete', 'off');
    var l2 = el('label', null, t('fri.eigen.bis')); l2.htmlFor = 'friEigenBis';
    var i2 = el('input'); i2.type = 'date'; i2.id = 'friEigenBis';
    var s = el('button', 'btn klein', t('fri.speichern')); s.type = 'submit';
    var m = el('p', 'msg'); m.setAttribute('role', 'status');
    [l1, i1, l2, i2, s, m].forEach(function (x) { f.appendChild(x); });
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!titelSauber(i1.value) || !gueltigerTag(i2.value)) {
        // Fehler am Feld (GOV.UK); fehlen beide Angaben: Zusammenfassung oben im Formular mit Sprunglinks (src/bausteine.js)
        if (!window.Bausteine) { m.textContent = t('fri.eigen.fehlt'); (titelSauber(i1.value) ? i2 : i1).focus(); return; }
        Bausteine.fehlerListe(f, [!titelSauber(i1.value) && { feld: i1, text: t('fri.eigen.fehlt'), link: t('fri.eigen.titel') }, !gueltigerTag(i2.value) && { feld: i2, text: t('fri.eigen.fehlt'), link: t('fri.eigen.bis') }]);
        return;
      }
      // Tag in der Vergangenheit: oft ein Tippfehler (z. B. falsches Jahr), aber manchmal gewollt (Frist schon verpasst, trotzdem merken). Nicht still
      // speichern (Prüfung Prozessketten 13.12.2026), aber auch nicht ganz sperren (Prüfer-Fund 13.12.2026): Rückfrage; bei Nein Hinweis am Feld.
      // Test: test/test-fristen-vergangen.js [fri-vergangen-frage]
      if (i2.value < heute() && !(typeof window.confirm === 'function' && window.confirm(t('fri.eigen.vergangenFrage', { datum: datumText(i2.value) })))) {
        if (!window.Bausteine) { m.textContent = t('fri.eigen.vergangen'); i2.focus(); return; }
        Bausteine.fehlerListe(f, [{ feld: i2, text: t('fri.eigen.vergangen'), link: t('fri.eigen.bis') }]);
        return;
      }
      var r = hinzuIntern({ art: 'eigen', titel: i1.value, bis: i2.value, quelle: 'hand' });
      if (r.s !== 'neu') { m.textContent = antwort(r); return; }
      meldung($('friMsg'), t('fri.gemerkt', { titel: titelSauber(i1.value), datum: datumText(i2.value) }), function () { entfernen(r.id); });
      var hh = $('friH'); if (hh) hh.focus();
      pushFrage(box);
    });
    d.appendChild(f); box.appendChild(d);
  }
  function render() {
    var box = $('friListe');
    if (!box || !ctx) return;
    var seite = $('ordnerFristen'); if (seite && seite.hidden) return;
    box.textContent = '';
    if (!bereit()) return;
    var h = heute(), alle = aktivListe(), offen = offeneSortiert(alle), fertig = alle.filter(function (e) { return e.erledigt; });
    var andere = andereOffene(h);
    if (!offen.length && !andere.length) box.appendChild(el('p', 'muted', t('fri.karte.keine')));
    // Fristen der anderen Vorgänge (Ratsuchende): Nach dem Öffnen ist der geöffnete Vorgang leer, eine laufende Frist darf nicht verschwinden (27.12.2026, [frischer-start])
    andere.forEach(function (x) {
      var k = el('div', 'fri-e fri-andere'); k.appendChild(el('p', 'fri-start-t', titelVon(x.e)));
      k.appendChild(el('p', x.e.bis && diff(h, x.e.bis) <= BALD ? 'frist' : '', x.e.bis ? t('fri.bis', { datum: datumText(x.e.bis), rest: restText(x.e.bis, h) }) : t('fri.wort.offen')));
      k.appendChild(el('p', 'small', t('fri.start.vorgang', { name: x.vg.name || t('fri.start.ohneName') })));
      k.appendChild(knopfEl('btn klein', t('fri.start.ansehen'), function () { ctx.oeffneVorgang(x.vg.id); ctx.zeigeListe(); })); box.appendChild(k);
    });
    offen.forEach(function (e) { box.appendChild(eintragEl(e, h)); });
    eigenForm(box);
    if (ctx.mitteilung && !pushPlugin()) box.appendChild(el('p', 'small muted fri-push-webhinweis', t('fri.push.web')));
    if (fertig.length) {
      var d = el('details', 'fri-fertig mehr mehr-liste'), su = el('summary', null, t('fri.erledigtListe', { n: String(fertig.length) })); d.appendChild(su);
      d.appendChild(el('p', 'small muted', t('fri.erledigtListe.t')));
      var ul = el('ul', 'fri-fertig-l');
      fertig.forEach(function (e) {
        var li = el('li'); li.appendChild(el('span', null, titelVon(e) + (e.bis ? ' · ' + datumText(e.bis) : '') + ' '));
        li.appendChild(knopfEl('linkbtn', t('fri.rueck'), function () { setzeZustand(e, 'erledigt', null); aendern(); var hh = $('friH'); if (hh) hh.focus(); }));
        ul.appendChild(li);
      });
      d.appendChild(ul); box.appendChild(d);
    }
  }
  // Offene Fristen der übrigen Vorgänge, nur für Ratsuchende (ctx.andere): In der Beratung sind das andere Personen, dort zeigt sie die Fallliste
  function andereOffene(h) {
    if (!ctx.andere || !ctx.andere() || !ctx.alle) return [];
    var out = []; ctx.alle().forEach(function (v) { if (!v.aktiv) offeneSortiert(normiere(v.fristliste, h).e).forEach(function (e) { out.push({ e: e, vg: v }); }); });
    return offeneSortiert(out.map(function (x) { return x.e; })).map(function (e) { return out.filter(function (x) { return x.e === e; })[0]; });
  }
  // Für die Karte in „Mein Ordner“: nächste offene Frist (oder null, wenn keine offen ist)
  // mitAnderen: auch Fristen der übrigen eigenen Vorgänge („Mein Ordner“, mit Namen des Vorgangs). Startseite, PC-Startseite und Anträge zeigen nur den geöffneten
  function stand(mitAnderen) {
    if (!bereit()) return null;
    var h = heute(), andere = mitAnderen === true ? andereOffene(h) : [], offen = offeneSortiert(aktivListe().concat(andere.map(function (x) { return x.e; })));
    if (!offen.length) return null;
    var e = offen[0], lf = e.bis && e.bis < h ? offen.filter(function (x) { return x.bis && x.bis >= h; })[0] : null; // laufend: nächste Frist, wenn die erste schon vorbei ist
    var text = e.bis ? t('fri.karte.naechste', { titel: titelVon(e), datum: datumText(e.bis), rest: restText(e.bis, h) }) : titelVon(e) + ': ' + t('fri.wort.offen');
    // titel/datum/vorbei: für die Karte „Als Nächstes“ in „Mein Ordner“ (datum: „Bis … (noch … Tage)“ oder „Datum fehlt“)
    // vorgang: gesetzt, wenn die Frist zu einem anderen als dem geöffneten Vorgang gehört (die Karte nennt sonst den falschen; Prüfer-Fund 27.12.2026)
    var fremd = andere.filter(function (x) { return x.e === e; })[0];
    return { vorgang: fremd ? { name: fremd.vg.name || '' } : null, text: text, n: offen.length, bald: !!(e.bis && diff(h, e.bis) <= BALD), vorbei: !!(e.bis && e.bis < h), titel: titelVon(e), datum: e.bis ? t('fri.bis', { datum: datumText(e.bis), rest: restText(e.bis, h) }) : t('fri.wort.offen'),
      laufend: lf ? { titel: titelVon(lf), datum: t('fri.bis', { datum: datumText(lf.bis), rest: restText(lf.bis, h) }) } : null };
  }

  // Für „Für Klient zusammenstellen“ (src/klient.js): offene Fristen als Text, sortiert. Ohne Argument die des geöffneten Vorgangs,
  //  sonst aus einer gespeicherten Liste (lotse.fristliste eines anderen Vorgangs; nur gelesen, nie geschrieben). Texte in der aktuellen Sprache.
  function offeneTexte(roh) {
    if (!ctx) return [];
    var h = heute(), liste;
    if (roh === undefined) liste = aktivListe();
    else liste = normiere(roh, h).e;
    return offeneSortiert(liste).map(function (e) { return { id: e.id, text: e.bis ? titelVon(e) + ': ' + datumText(e.bis) : titelVon(e) + ': ' + t('fri.wort.offen') }; });
  }

  // ---------- Hinweis beim Öffnen (Startseite) ----------
  function auswahlAlle(h) {
    var out = [], vg = [];
    try { vg = ctx.alle ? ctx.alle() : []; } catch (e) { vg = []; }
    vg.forEach(function (v) {
      var d = v.aktiv && daten ? daten : normiere(v.fristliste, h);
      d.e.forEach(function (e) { out.push({ e: e, vg: v }); });
    });
    var sortiert = zeigen(out.map(function (x) { return x.e; }), h);
    return { liste: sortiert.map(function (e) { return out.filter(function (x) { return x.e === e; })[0]; }), mehrereVg: vg.length > 1 };
  }
  // Einmal am Tag: Merker lotse.fristTag (nur JJJJ-MM-TT) wird bei jeder Tagesprüfung gesetzt, auch ohne Frist und mit Schalter aus
  function startHinweis() {
    if (!bereit() || !ctx.roh) return;
    var h = heute();
    ctx.roh.get('lotse.fristTag', function (v) {
      var tagVorher = RE_TAG.test(String(v || '')) ? v : null;
      if (tagVorher === h) return;
      ctx.roh.set('lotse.fristTag', h);
      if (!erlaubt) return;
      startHinweisZeichnen(true);
    });
  }
  function startHinweisWeg() { var s = $('friStart'); if (s) s.remove(); }
  function startHinweisZeichnen(neu) {
    var v = $('v-start'); if (!v || !bereit()) return;
    var h = heute(), a = auswahlAlle(h);
    var alt = $('friStart');
    if (!a.liste.length) { if (alt && alt.getAttribute('data-art') === 'hinweis') alt.remove(); return; }
    if (!neu && !alt) return;
    var x = a.liste[0], e = x.e, eigen = !!x.vg.aktiv, vorbei = e.bis < h;
    var box = el('div', 'fri-start ' + (vorbei ? 'vorbei' : 'bald')); box.id = 'friStart'; box.setAttribute('role', 'status'); box.setAttribute('data-art', 'hinweis');
    box.appendChild(el('p', 'fri-start-t', vorbei ? t('fri.start.vorbei', { titel: titelVon(e), datum: datumText(e.bis) }) : t('fri.start.bald', { titel: titelVon(e), datum: datumText(e.bis), rest: restText(e.bis, h) })));
    if (a.mehrereVg) box.appendChild(el('p', 'small', t('fri.start.vorgang', { name: x.vg.name || t('fri.start.ohneName') })));
    var btns = el('div', 'btns');
    var ansehen = function () {
      startHinweisWeg();
      if (!eigen && ctx.oeffneVorgang) ctx.oeffneVorgang(x.vg.id);
      if (ctx.zeigeListe) ctx.zeigeListe();
    };
    if (eigen) {
      btns.appendChild(knopfEl('btn klein', t('fri.erledigt'), function () {
        setzeZustand(e, 'erledigt', h);
        var ok = sichern(); if (!ok) setzeZustand(e, 'erledigt', null);
        if (ctx.neu) ctx.neu(); render();
        box.setAttribute('data-art', 'meldung'); box.textContent = '';
        var m = el('p'); box.appendChild(m);
        if (!ok) { meldung(m, t('fri.fehler')); return; }
        meldung(m, t('fri.erledigt.ok'), function () { setzeZustand(e, 'erledigt', null); sichern(); if (ctx.neu) ctx.neu(); render(); startHinweisZeichnen(true); });
        var b0 = m.querySelector('button'); if (b0) b0.focus();
      }));
      btns.appendChild(knopfEl('btn ghost klein', t('fri.start.spaeter'), function () {
        var tg = spaeterTag(e, h); setzeZustand(e, 'spaeter', tg);
        var ok = sichern(); if (!ok) setzeZustand(e, 'spaeter', null);
        if (ctx.neu) ctx.neu(); render();
        box.setAttribute('data-art', 'meldung'); box.textContent = ''; box.appendChild(el('p', null, ok ? t('fri.start.spaeter.ok', { datum: datumText(tg) }) : t('fri.fehler')));
      }));
    }
    btns.appendChild(knopfEl('btn ghost klein', t('fri.start.ansehen'), ansehen));
    box.appendChild(btns);
    if (a.liste.length > 1) box.appendChild(knopfEl('linkbtn', t('fri.start.mehr', { n: String(a.liste.length - 1) }), ansehen));
    if (alt) alt.replaceWith(box);
    else {
      var r = v.querySelector('.start-raster'), hh = v.querySelector('h2');
      if (r) v.insertBefore(box, r); else if (hh && hh.nextSibling) v.insertBefore(box, hh.nextSibling); else v.appendChild(box);
    }
  }


  // ---------- Erinnerung auf dem Handy (nur App, freiwillig; Benchmark 01.12.2026, Vorbild D-App, OK Plus, Nui) ----------
  // Lokale Mitteilungen über Capacitor Local Notifications (ctx.mitteilung() → Plugin oder null im Browser): rein auf dem Gerät, kein Server,
  // kein Push-Dienst. Zustimmung erst beim ersten „Frist merken“ (oder über den Schalter in Einstellungen → Erinnerungen).
  // Termine: 7 und 2 Tage vor dem Ende und am letzten Tag, jeweils 9 Uhr; höchstens EINE Mitteilung je Tag (mehrere Fristen zusammengefasst),
  // höchstens 60 geplante (iOS erlaubt 64). Der Text nennt nur Anzahl und Datum, nie Art, Stelle oder Inhalt (Sperrbildschirm).
  // Gerätespeicher (ctx.roh, nicht je Vorgang): lotse.fristPush '1' an, '0' aus, fehlt = nie gefragt. Geplant wird nach jeder Änderung neu.
  // lotse.fristPushTage (Enddaten einzeln gesperrter Vorgänge) gibt es seit 28.12.2026 nicht mehr; ein alter Eintrag wird beim Planen gelöscht.
  var PUSH_VORHER = [7, 2, 0], PUSH_STUNDE = 9, PUSH_MAX = 60;
  var pushAn = null, pushUhr = null, pushHoerer = false;
  function pushPlugin() { try { return ctx && ctx.mitteilung ? ctx.mitteilung() : null; } catch (e) { return null; } }
  // Alle offenen Enddaten aller Vorgänge: [JJJJ-MM-TT]
  function pushEnden() {
    var vg = []; try { vg = ctx.geraetAlle ? ctx.geraetAlle() : ctx.alle ? ctx.alle() : []; } catch (e) { vg = []; } // alle Vorgänge des Geräts, auch in der Ansicht für Ratsuchende (Texte ohne Namen)
    var tage = [];
    if (!vg.length && daten) vg = [{ id: '', aktiv: true }];
    vg.forEach(function (v) {
      var liste = v.aktiv && daten ? daten.e : normiere(v.fristliste).e;
      tage = tage.concat(liste.filter(function (e) { return !e.erledigt && e.bis; }).map(function (e) { return e.bis; }));
    });
    return tage;
  }
  // Geplante Mitteilungen aus den Enddaten (rein, für Tests): [{ id, tag, body }], jetzt = Date (Uhrzeit zählt nur für heute)
  function pushTermine(enden, jetzt) {
    var h = jetzt.getFullYear() + '-' + zwei(jetzt.getMonth() + 1) + '-' + zwei(jetzt.getDate()), tage = {};
    enden.forEach(function (bis) {
      PUSH_VORHER.forEach(function (n) {
        var tg = plusTage(bis, -n);
        if (tg < h || (tg === h && jetzt.getHours() >= PUSH_STUNDE)) return;
        (tage[tg] = tage[tg] || {})[n] = ((tage[tg] || {})[n] || 0) + 1;
      });
    });
    return Object.keys(tage).sort().slice(0, PUSH_MAX).map(function (tg) {
      var teile = Object.keys(tage[tg]).map(Number).sort(function (a, b) { return a - b; }).map(function (n) {
        var m = tage[tg][n];
        if (n === 0) return m > 1 ? t('fri.push.heuteMehr', { m: String(m) }) : t('fri.push.heute');
        return t(m > 1 ? 'fri.push.inMehr' : 'fri.push.in', { n: String(n), m: String(m), datum: datumText(plusTage(tg, n)) });
      });
      return { id: Number(tg.replace(/-/g, '')), tag: tg, body: teile.join(' ') + ' ' + t('fri.push.mehr') };
    });
  }
  function pushPlanen() { if (!pushPlugin()) return; clearTimeout(pushUhr); pushUhr = setTimeout(pushJetzt, 200); }
  function pushJetzt() {
    var P = pushPlugin(); if (!P || !ctx) return;
    var plan = [];
    if (ctx.roh && ctx.roh.remove) ctx.roh.remove('lotse.fristPushTage');
    if (pushAn === '1' && bereit()) plan = pushTermine(pushEnden(), new Date());
    var weg = function () {
      return Promise.resolve(P.getPending ? P.getPending() : null).then(function (x) {
        var alt = (x && x.notifications || []).map(function (n) { return { id: n.id }; });
        return alt.length && P.cancel ? P.cancel({ notifications: alt }) : null;
      });
    };
    weg().then(function () {
      if (!plan.length) return null;
      return P.schedule({ notifications: plan.map(function (x) {
        var a = x.tag.split('-').map(Number);
        return { id: x.id, title: t('fri.push.titel'), body: x.body, channelId: 'fristen', isExactNotification: false,
          schedule: { at: new Date(a[0], a[1] - 1, a[2], PUSH_STUNDE, 0, 0), allowWhileIdle: true } };
      }) });
    }).catch(function () {});
  }
  // Erlaubnis des Systems holen (Android 13+, iOS); fertig(true|false)
  function pushErlauben(fertig) {
    var P = pushPlugin(); if (!P) { fertig(false); return; }
    var nein = function () { fertig(false); };
    Promise.resolve(P.requestPermissions ? P.requestPermissions() : { display: 'granted' }).then(function (r) {
      var ok = !r || r.display === 'granted';
      if (ok && P.createChannel) { try { Promise.resolve(P.createChannel({ id: 'fristen', name: t('fri.push.kanal'), importance: 3 })).catch(function () {}); } catch (e) {} }
      fertig(ok);
    }, nein);
  }
  function pushSetzen(v) { pushAn = v; if (ctx.roh) ctx.roh.set('lotse.fristPush', v); pushSchalter(); pushPlanen(); }
  function pushSchalter() {
    // ctx.nurLesen(): Ansicht für Ratsuchende – Erinnerungen des Beraters weder ein- noch ausschalten (Prüfer-Fund 13.12.2026, Test [ansicht-rs-sicher])
    var b = $('friPushBtn'), w = $('friPushWeb'), nat = !!pushPlugin(), nl = nurLesen();
    if (b) { b.hidden = !nat || nl; b.setAttribute('aria-checked', String(pushAn === '1')); }
    if (w) w.hidden = nat || nl;
  }
  function nurLesen() { try { return !!(ctx && ctx.nurLesen && ctx.nurLesen()); } catch (e) { return false; } }
  // Frage nach dem ersten „Frist merken“ (nur App, nur solange nie gefragt): unter der Meldung im Kasten box
  function pushFrage(box) {
    if (!box || pushAn !== null || nurLesen() || !pushPlugin() || document.querySelector('.fri-push-frage')) return;
    var f = el('div', 'fri-push-frage'); f.setAttribute('role', 'group');
    var q = el('p', 'fri-push-q', t('fri.push.frage')); q.id = 'friPushQ' + (++knopfNr); f.setAttribute('aria-labelledby', q.id);
    f.appendChild(q); f.appendChild(el('p', 'small', t('fri.push.frage.t')));
    var bs = el('div', 'btns'), m = el('p', 'msg'); m.setAttribute('role', 'status');
    var ende = function (text) { bs.remove(); f.querySelectorAll('p.small').forEach(function (x) { x.remove(); }); q.textContent = text; q.setAttribute('tabindex', '-1'); q.focus(); };
    bs.appendChild(knopfEl('btn klein', t('fri.push.ja'), function () {
      pushErlauben(function (ok) { pushSetzen(ok ? '1' : '0'); ende(t(ok ? 'fri.push.an' : 'fri.push.verweigert')); });
    }));
    bs.appendChild(knopfEl('btn ghost klein', t('fri.push.nein'), function () { pushSetzen('0'); f.remove(); }));
    f.appendChild(bs); f.appendChild(m);
    box.appendChild(f);
  }

  // ---------- Schalter „Erinnerung an Fristen beim Öffnen“ (Einstellungen → Erinnerungen) ----------
  function schalterSetzen() { var b = $('friHinweisBtn'); if (b) b.setAttribute('aria-checked', String(erlaubt)); }

  // ctx = { t, datum(d), lang(), roh (Gerätespeicher ohne Vorgang), alle() → [{ id, name, aktiv, fristliste }],
  //         geraetAlle() wie alle(), aber immer alle Vorgänge (nur für Erinnerungen auf dem Handy; alle() liefert in der Ansicht für Ratsuchende nur den geöffneten),
//         nurLesen() → true in der Ansicht für Ratsuchende (kein Erinnerungs-Schalter, keine Frage danach),
//         ablauf() → Date|null (automatisches Löschen des geöffneten Vorgangs), oeffneVorgang(id), zeigeListe(), neu() (Karte neu zeichnen) }
  function init(c) {
    ctx = c;
    var b = $('friHinweisBtn');
    if (b) b.addEventListener('click', function () {
      erlaubt = !erlaubt; schalterSetzen();
      if (ctx.roh) ctx.roh.set('lotse.fristHinweis', erlaubt ? '1' : '0');
      if (!erlaubt) startHinweisWeg();
    });
    var pb = $('friPushBtn');
    if (pb) pb.addEventListener('click', function () {
      var pm = $('friPushMsg');
      if (nurLesen()) return;
      if (pushAn === '1') { pushSetzen('0'); if (pm) pm.textContent = ''; return; }
      pushErlauben(function (ok) { pushSetzen(ok ? '1' : '0'); if (pm) pm.textContent = ok ? '' : t('fri.push.verweigert'); });
    });
    var P = pushPlugin();
    if (P && P.addListener && !pushHoerer) { pushHoerer = true; try { P.addListener('localNotificationActionPerformed', function () { if (ctx.zeigeListe) ctx.zeigeListe(); }); } catch (e) {} }
    var weiter = function () {
      speicher.laden(function (v) { daten = normiere(v, heute()); geladen = true; neuZeichnen(); startHinweis(); pushPlanen(); });
    };
    var mitPush = function () {
      if (!ctx.roh) { pushSchalter(); weiter(); return; }
      ctx.roh.get('lotse.fristPush', function (v) {
        pushAn = v === '1' || v === '0' ? v : null; pushSchalter(); weiter();
      });
    };
    if (ctx.roh) ctx.roh.get('lotse.fristHinweis', function (v) { erlaubt = v !== '0'; schalterSetzen(); mitPush(); });
    else mitPush();
  }
  // „Alles auf diesem Gerät löschen“: Einstellungen der Erinnerungen auf den Anfang (Hinweis beim Öffnen an, Push nie gefragt) und gespeicherte
  // Enddaten weg; geplante Benachrichtigungen werden beim nächsten Planen entfernt (pushAn null: kein Plan)
  function zuruecksetzen() {
    erlaubt = true; pushAn = null;
    if (ctx && ctx.roh && ctx.roh.remove) ['lotse.fristHinweis', 'lotse.fristPush', 'lotse.fristPushTage'].forEach(function (k) { ctx.roh.remove(k); });
    schalterSetzen(); pushSchalter(); pushPlanen();
  }
  // Nach einem Wechsel des Vorgangs (oder Löschen): Liste des geöffneten Vorgangs neu lesen, ohne zu schreiben
  function neuLaden() {
    if (!ctx) return;
    ladeNr++; meldungenLeeren(); letzteNeu = null; // „Rückgängig“ des alten Vorgangs ungültig
    geladen = false; melden(); // Anzeigen anderer Bereiche sofort leeren (stand() liefert jetzt null)
    speicher.laden(function (v) { daten = normiere(v, heute()); geladen = true; neuZeichnen(); pushPlanen(); });
  }

  return {
    // Rechnung (Tests)
    plusTage: plusTage, werktag: werktag, feiertage: feiertage, ostern: ostern, plusMonate: plusMonate, endeMonat: endeMonat, endeWochen: endeWochen, endeTage: endeTage,
    bekanntgabe: bekanntgabe, zugangEinfach: zugangEinfach, rechne: rechne, widerspruch: widerspruch, faellig: faellig, ausBrief: ausBrief,
    dauerAusText: dauerAusText, zeigen: zeigen, spaeterTag: spaeterTag, schluessel: schluessel, normiere: normiere, eintragSauber: eintragSauber,
    ARTEN: ARTEN, STELLEN: STELLEN, WORTE: WORTE, MAX: MAX, TITEL_MAX: TITEL_MAX, pushTermine: pushTermine,
    TK_ERLAUBT: TK_ERLAUBT, NK_ERLAUBT: NK_ERLAUBT, titelVon: titelVon, notizVon: notizVon, // sprachneutrale Texte (Tests)
    // Oberfläche
    speicherOrt: speicherOrt, init: init, neuLaden: neuLaden, zuruecksetzen: zuruecksetzen, render: render, stand: stand, offeneTexte: offeneTexte, startHinweis: startHinweis,
    neu: function () { if (bereit()) neuZeichnen(); },
    pushPlanen: pushPlanen, pushStatus: function () { return pushAn; },
    sprache: function () { if (!bereit()) return; render(); pushSchalter(); pushPlanen(); var s = $('friStart'); if (s && s.getAttribute('data-art') === 'hinweis') startHinweisZeichnen(false); },
    // Schnittstelle für andere Bereiche
    hinzu: hinzu, merken: hinzu, entfernen: entfernen, knopf: knopf, briefKnopf: briefKnopf,
    beobachten: function (fn) { if (typeof fn === 'function' && hoerer.indexOf(fn) < 0) hoerer.push(fn); },
    rueckgaengig: function () { return letzteNeu ? entfernen(letzteNeu) : false; },
    t: function (k, p) { return ctx ? t(k, p) : k; },
    // nur für Tests: feste Uhr (JJJJ-MM-TT)
    uhr: function (s) { uhrTest = gueltigerTag(s) ? s : null; }
  };
})();
if (typeof globalThis !== 'undefined') globalThis.FristenOrdner = FristenOrdner; // Schnittstelle für andere Bereiche (globalThis.FristenOrdner.hinzu)
if (typeof module !== 'undefined') module.exports = FristenOrdner;
