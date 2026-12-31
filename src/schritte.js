// Leistungs-Check „Schritt für Schritt“: eine Frage pro Seite (Muster „One thing per page“ und „Check answers“ von GOV.UK).
// Fragt alle Angaben des langen Formulars ab, aber nur, was für diesen Fall nötig ist (Verzweigung über wenn()).
// Beide Wege (Schritt für Schritt / Alles auf einer Seite) schreiben in DENSELBEN Zustand (state der App): Umschalten verliert nichts,
// das Ergebnis ist gleich. Nach jeder Antwort ruft das Modul ctx.geaendert(): die App schreibt das Formular neu und rechnet
// (writeForm, buildSelects, touched). Ausgeblendete Folgefragen setzt die App wie im Formular zurück (folgefragen()).
// Gespeichert wird über die App: Antworten in lotse.state (Vorgänge), Stand des Ablaufs im selben Eintrag (Feld sf).
// Die Wahl des Weges gilt pro Gerät (ctx.wegSpeichern, nicht im Vorgang).
// Texte: src/lang/schritte/<Sprache>.json (Schlüssel „sf.*“), Einfache Sprache: src/lang/einfach/schritte.json.
// Antwort-Knöpfe nutzen die Auswahltexte des Formulars (z. B. arbeit.krank), damit beide Wege dieselben Begriffe zeigen.
// Keine eigenen Zahlen oder Rechtsaussagen: alle Grenzen und Berechnungen stehen in src/rules.js.
var Schritte = (function () {
  'use strict';
  var ctx = null, box = null;
  var weg = '';          // '' = noch nicht gewählt, 'schritt', 'alles'
  var geladenJa = false; // gespeicherte Antworten geladen: auch „Allein“ (wie die Voreinstellung) ist beantwortet und bleibt beim Neuladen (Prüfer-Fund 27.12.2026)
  var pos = '';          // aktuelle Frage (id), 'uebersicht' oder 'ergebnis'
  var ja = {};           // beantwortete Fragen
  // „Zurück“ hat EINEN Zustand (Regel: docs/SEITEN-AUFBAU.md, Test [zurueck-verlauf]): spur = die Seiten vor der jetzigen, wie ein Stapel. „Zurück“ nimmt immer die oberste weg, darum kann es
  // nicht im Kreis laufen. Einträge: Frage (id), 'uebersicht', 'ergebnis' oder 'abschnitt/<Kürzel>'. null = neu geladen: die beantworteten Fragen davor in fester Reihenfolge (spurDa).
  var spur = null, nachgeholt = {}; // nachgeholt: frühere Frage, die erst durch eine spätere Antwort wichtig wurde; danach nicht noch einmal durch alle folgenden
  var uebY = 0;          // so weit war die Übersicht gerollt, als „ändern“ angetippt wurde
  var nurB = '', eingabe = null; // „ändern“ an einem Abschnitt: sein Kürzel; Prüfung der getippten Zahl
  var warnOk = '';       // ungewöhnliche Zahl einmal bestätigt
  var zurErg = null;     // „Jetzt angeben“ im Ergebnis: { ids: mögliche Fragen, offen(id, s) } – danach zurück zum Ergebnis
  var ruht = null;       // zurErg, solange ein Abschnitt aus der Seitenliste offen ist: mit „Zurück“ gilt es wieder (Prüfer-Hinweis 28.12.2026)
  var VERZ = 250;        // ms: gewählte Antwort kurz zeigen, dann weiter
  // Kurzer Kern (Benchmark 1.12.2026, GOV.UK „nur fragen, was nötig ist“; nur SoLo, nicht die Pflege-Variante: ctx.kurz):
  // seltene Lebenslagen als EINE Sammelfrage (Merker km), Detailfragen nur bei Haken; Fragen mit tief: erst nach „Genauer rechnen“
  // (ihre leere Antwort ist für die Regeln die vorsichtige Seite: Betrag eher zu niedrig, nie eine falsche Zusage);
  // Fragen mit pruefen: nur, wenn eine Antwort das Ergebnis (Karten, Stufen, Texte) überhaupt ändern kann (ctx.bewerte).
  var kurz = false, tief = false, km = {}, relCache = {}, relN = 0, wegFrei = true;

  function t(k, p) { return ctx.t(k, p); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function S() { return ctx.state(); }
  function num(v) { return v === '' || v == null ? 0 : Number(v); }
  function hatRente(s) { return s.ek1Art === 'rente' || s.ek2Art === 'rente' || s.ek1bArt === 'rente' || s.ek2bArt === 'rente'; }
  function hatWfbm(s) { return !!s.wfbm || s.ek1Art === 'wfbm' || s.ek1bArt === 'wfbm' || s.ek2bArt === 'wfbm'; }
  function plzInfo(s) { var p = String(s.plz || ''); return p.length === 5 && ctx.plz ? ctx.plz(p) : null; }
  // wie hatEg() in src/app.js: Elterngeld als Hauptfeld oder als zweites Einkommen der Person
  function hatEg(s, i) { var a = s['ek' + i + 'Art']; return a === 'eg' || (!!a && a !== 'ohne' && s['ek' + i + 'bArt'] === 'eg'); }
  function mitBrutto(a) { return a === 'lohn' || a === 'rente' || a === 'selbst'; }

  var JN = [[true, 'sf.a.ja'], [false, 'sf.a.nein']];
  var EK = ['lohn', 'selbst', 'rente', 'alg', 'kg', 'eg', 'wfbm', 'unt'];
  // Einkommensart „Asylbewerberleistungen“ (Wert 'asylblg') nur bei Aufenthalt „Asylverfahren oder Duldung“ oder „ausreisepflichtig ohne Duldung“
  // ('ausreise', zählt wie 'asyl'); Werte wie Branch claude/b-aufenthalt
  function asyl(s) { return s.aufenthalt === 'asyl' || s.aufenthalt === 'ausreise' || s.aufenthalt === 'human'; }
  function ekArten(s) {
    var o = EK.map(function (a) { return [a, 'ek.art.' + a]; });
    if (asyl(s)) o.push(['asylblg', 'sf.a.asylblg']);
    o.push(['ohne', 'ek.art.ohne']);
    return o;
  }
  function ekFragen(i) {
    var A = 'ek' + i + 'Art', da = function (s) { return i === 1 || s.adults === 2; };
    var wer = function (s) { return s.adults === 2 ? t('sf.wer' + i) : ''; };
    return [
      // Paar: die Person steht in der Frage selbst, nicht nur in der grauen Zeile (Vertriebsreife-Prüfung 13.12.2026)
      { id: A, b: 'geld', art: 'wahl', wer: wer, q: function (s) { return s.adults !== 2 ? 'sf.q.ekArt' : i === 1 ? 'sf.q.ekArt.p1' : 'sf.q.ekArt.p2'; }, h: 'sf.h.ekArt', wenn: da, opts: ekArten, klein: true },
      { id: 'ek' + i + 'Brutto', b: 'geld', art: 'zahl', euro: true, skip: 'sf.weissNicht', wer: wer, wenn: function (s) { return da(s) && mitBrutto(s[A]); },
        q: function (s) { return 'sf.q.brutto.' + s[A]; }, h: 'sf.h.brutto', tipp: function (s) { return 'sf.tipp.brutto.' + s[A]; } }, // wo der Betrag steht, sichtbar (Prüfung 2.12.2026)
      { id: 'ek' + i + 'Netto', b: 'geld', art: 'zahl', euro: true, skip: 'sf.weissNicht', wer: wer, wenn: function (s) { return da(s) && !!s[A] && s[A] !== 'ohne'; },
        q: function (s) { var a = s[A]; return mitBrutto(a) ? (a === 'selbst' ? 'sf.q.netto.selbst' : 'sf.q.netto') : a === 'wfbm' ? 'sf.q.betrag.wfbm' : a === 'unt' ? 'sf.q.betrag.unt' : 'sf.q.betrag'; },
        h: function (s) { return mitBrutto(s[A]) && s[A] !== 'selbst' ? 'sf.h.netto' : ''; } },
      { id: 'ek' + i + 'bArt', b: 'geld', art: 'wahl', wer: wer, q: function (s) { return s.adults !== 2 ? 'sf.q.ekZweit' : i === 1 ? 'sf.q.ekZweit.p1' : 'sf.q.ekZweit.p2'; }, h: 'sf.h.ekZweit', klein: true, wenn: function (s) { return da(s) && !!s[A] && s[A] !== 'ohne' && s[A] !== 'asylblg'; },
        opts: [['', 'ek.weiteres.0']].concat(EK.map(function (a) { return [a, 'ek.art.' + a]; })) },
      { id: 'ek' + i + 'bBetrag', b: 'geld', art: 'zahl', euro: true, skip: 'sf.weissNicht', wer: wer, q: 'sf.q.ekZweitBetrag', wenn: function (s) { return da(s) && !!s['ek' + i + 'bArt']; } },
      // Basiselterngeld oder ElterngeldPlus: nur, wenn die Person Elterngeld bekommt (Freibetrag § 10 BEEG, Rechnung in src/rules.js)
      { id: 'egArt' + i, b: 'geld', art: 'wahl', wer: wer, q: i === 1 ? 'sf.q.egArt' : 'sf.q.egArt2', h: 'sf.h.egArt', wenn: function (s) { return da(s) && hatEg(s, i); },
        opts: [['basis', 'egArt.basis'], ['plus', 'egArt.plus'], ['', 'egArt.0']] }
    ];
  }
  var nr = function (n) { return function () { return t('pflege.n', { n: n }); }; };

  // ---------- Die Fragen in fester Reihenfolge (Bereiche: haus, gesund, arbeit, ausb, wohnen, geld, bezug) ----------
  // Unterhalt fehlt laut direkter Antwort (Alleinerziehend, „Nichts“ oder weniger als der Unterhaltsvorschuss); Grenze nur in src/rules.js
  // Kinder wie im Check (Rules.haushaltZahlen = derive: „Baby ist da“ zählt als Kind; Nachprüfung Fable PR #373, Fehlerart „Haushaltsgröße aus
  // Eingabe statt aus derive“). Nur die Zähler selbst (kids, kidsU6, kids14) bleiben bei der Eingabe.
  function kz(s) { try { if (typeof Rules !== 'undefined' && Rules.haushaltZahlen) return Rules.haushaltZahlen(s).kids; } catch (e) {} return Number(s.kids) || 0; }
  function uvgDirekt(s) { try { return typeof Rules !== 'undefined' && !!Rules.derive(s).unterhaltDirekt; } catch (e) { return false; } }
  var FRAGEN = [
    { id: 'adults', b: 'haus', art: 'wahl', q: 'sf.q.adults', h: 'sf.h.adults', opts: [[1, 'sf.a.allein'], [2, 'sf.a.paar']] },
    { id: 'kids', b: 'haus', art: 'zaehler', q: 'sf.q.kids', max: function (s) { return Math.min(8, 12 - s.adults - s.young); } },
    { id: 'kidsU6', b: 'haus', art: 'zaehler', q: 'sf.q.kidsU6', wenn: function (s) { return s.kids > 0; }, max: function (s) { return s.kids; } },
    { id: 'kids14', b: 'haus', art: 'zaehler', q: 'sf.q.kids14', h: 'sf.h.kids14', wenn: function (s) { return s.kids - (s.kidsU6 || 0) > 0; }, max: function (s) { return s.kids - (s.kidsU6 || 0); } },
    { id: 'kinderMehr', b: 'haus', art: 'mehr', q: 'sf.q.kinderMehr', wenn: function (s) { return kz(s) > 0; }, felder: [['kinder12', 'cb.kinder12'], ['kindKrank', 'cb.kindKrank'], ['unterhaltFehlt', 'cb.unterhalt']] },
    { id: 'uvgPartner', b: 'haus', art: 'wahl', q: 'sf.q.uvgPartner', h: 'sf.h.uvgPartner', wenn: function (s) { return !!s.unterhaltFehlt && kz(s) > 0 && s.adults === 2; }, opts: [['neu', 'uvgPartner.neu'], ['ehe', 'uvgPartner.ehe'], ['eltern', 'uvgPartner.eltern']] },
    { id: 'young', b: 'haus', art: 'zaehler', q: 'sf.q.young', max: function (s) { return Math.min(8, 12 - s.adults - s.kids); } },
    { id: 'gebJahr', b: 'haus', art: 'zahl', ziffern: 4, skip: 'sf.weissNicht', q: 'sf.q.geb', h: 'sf.h.geb' },
    { id: 'schwanger', b: 'haus', art: 'wahl', q: 'sf.q.schwanger', opts: JN },
    { id: 'baby', b: 'haus', art: 'wahl', q: 'sf.q.baby', opts: [['', 'baby.0'], ['bald', 'baby.bald'], ['da', 'baby.da']] },
    { id: 'egVor', b: 'haus', art: 'zahl', euro: true, skip: 'sf.weissNicht', q: 'sf.q.egVor', h: 'sf.h.egVor', wenn: function (s) { return !!s.baby; } },
    { id: 'egKinder', b: 'haus', art: 'wahl', q: 'sf.q.egKinder', h: 'sf.h.egKinder', wenn: function (s) { return !!s.baby; }, opts: [['', 'egKinder.1'], ['2', 'egKinder.2'], ['3', 'egKinder.3']] },
    { id: 'egNach', b: 'haus', art: 'zahl', euro: true, skip: 'sf.egNachKeine', q: 'sf.q.egNach', h: 'sf.h.egNach', wenn: function (s) { return !!s.baby; } },
    { id: 'aufenthalt', b: 'haus', art: 'wahl', q: 'sf.q.aufenthalt', h: 'sf.h.aufenthalt', opts: [['', 'aufenthalt.0'], ['eu', 'aufenthalt.eu'], ['asyl', 'aufenthalt.asyl'], ['ausreise', 'sf.a.ausreise'], ['human', 'sf.a.human']] }, // sf.a.human: mit Paragrafen (Knopf bricht um); aufenthalt.human ist die kurze Fassung für das Auswahlfeld (390 px)
    { id: 'euArbeit', b: 'haus', art: 'wahl', q: 'sf.q.euArbeit', h: 'sf.h.euArbeit', wenn: function (s) { return s.aufenthalt === 'eu'; }, opts: [['ja', 'sf.a.ja'], ['nein', 'sf.a.nein']] },
    { id: 'euJahre', b: 'haus', art: 'wahl', q: 'sf.q.euJahre', wenn: function (s) { return s.aufenthalt === 'eu'; }, opts: [['unter5', 'eu.jahre.unter5'], ['ab5', 'eu.jahre.ab5']] },

    { id: 'pflegegrad', b: 'gesund', art: 'wahl', q: 'sf.q.pflege', klein: true, opts: [['', 'pflege.0'], ['antrag', 'pflege.antrag'], ['1', nr(1)], ['2', nr(2)], ['3', nr(3)], ['4', nr(4)], ['5', nr(5)]] },
    { id: 'bhPerson', b: 'gesund', art: 'wahl', q: 'sf.q.bhPerson', h: 'sf.h.bhPerson', // Kind-Antworten nur, wenn es im Haushalt Kinder gibt (Reifeprüfung 13.12.2026: allein lebende Person ohne Kinder sah „Ja, ein Kind unter 18“)
      opts: function (s) { return [['', 'bh.person.0']].concat(kz(s) > 0 ? [['minder', 'bh.person.minder']] : [], mitGrossKind(s) ? [['erwVor25', 'bh.person.erwVor25']] : [], [['erwNach25', 'bh.person.erwNach25']]); } },
    { id: 'gdb', b: 'gesund', art: 'wahl', q: 'sf.q.gdb', h: 'sf.h.gdb', klein: true, wenn: function (s) { return !!s.bhPerson; },
      opts: [['', 'bh.gdb.0']].concat([20, 30, 40, 50, 60, 70, 80, 90, 100].map(function (g) { return [String(g), function () { return t('bh.gdb.n', { n: g }); }]; }), [['H', 'bh.gdb.H'], ['antrag', 'bh.gdb.antrag']]) },
    { id: 'blind', b: 'gesund', art: 'wahl', q: 'sf.q.blind', wenn: function (s) { return !!s.bhPerson; }, opts: [['', 'bh.blind.0'], ['blind', 'bh.blind.blind'], ['hoch', 'bh.blind.hoch']] },
    { id: 'bhMehr', b: 'gesund', art: 'mehr', q: 'sf.q.bhMehr', wenn: function (s) { return !!s.bhPerson; },
      felder: [['mzG', 'cb.mzG'], ['mzGl', 'cb.mzGl'], ['bhSelbst', 'cb.bhSelbst', function (s) { return s.bhPerson === 'erwVor25'; }], ['wfbm', 'cb.wfbm'], ['teilhabe', 'cb.teilhabe']] },
    { id: 'bhWeitere', b: 'gesund', art: 'wahl', q: 'sf.q.bhWeitere', h: 'sf.h.bhWeitere', klein: true, wenn: function (s) { return !!s.bhPerson; }, opts: [['', 'bhWeitere.0'], ['1', '1'], ['2', '2'], ['3', '3']] },
    { id: 'emStd', b: 'gesund', art: 'wahl', q: 'sf.q.emStd', opts: [['', 'bh.em.0'], ['unter3', 'bh.em.unter3'], ['3bis6', 'bh.em.3bis6'], ['unklar', 'bh.em.unklar']] },
    { id: 'em5', b: 'gesund', art: 'wahl', q: 'sf.q.em5', h: 'sf.h.em5', opts: JN, wenn: function (s) { return s.emStd === 'unter3' || s.emStd === '3bis6'; } },
    { id: 'ernaehrung', b: 'gesund', art: 'wahl', q: 'sf.q.ernaehrung', h: 'sf.h.ernaehrung', opts: JN },

    { id: 'arbeitSit', b: 'arbeit', art: 'wahl', q: 'sf.q.arbeitSit', opts: [['', 'arbeit.0'], ['arbeitslos', 'arbeit.arbeitslos'], ['krank', 'arbeit.krank']] },
    { id: 'algZeit', b: 'arbeit', art: 'wahl', q: 'sf.q.algZeit', h: 'sf.h.algZeit', opts: JN, wenn: function (s) { return s.arbeitSit === 'arbeitslos'; } },
    { id: 'algMonate', b: 'arbeit', art: 'wahl', q: 'sf.q.algMonate', klein: true, wenn: function (s) { return s.arbeitSit === 'arbeitslos'; },
      opts: [['', 'algMon.0']].concat([[12, 15], [16, 19], [20, 23], [24, 29], [30, 35], [36, 47]].map(function (x) { return [String(x[0]), function () { return t('algMon.n', { a: x[0], b: x[1] }); }]; }), [['48', 'algMon.48']]) },
    { id: 'krankWochen', b: 'arbeit', art: 'wahl', q: 'sf.q.krankWochen', wenn: function (s) { return s.arbeitSit === 'krank'; }, opts: [['unter6', 'krankW.unter6'], ['laeuft', 'krankW.laeuft'], ['ende', 'krankW.ende']] },
    { id: 'lohnVorher', b: 'arbeit', art: 'zahl', euro: true, skip: 'sf.weissNicht', q: 'sf.q.lohnVorher', h: 'sf.h.lohnVorher', wenn: function (s) { return !!s.arbeitSit; } },

    { id: 'ausbildung', b: 'ausb', art: 'wahl', q: 'sf.q.ausbildung', h: 'sf.h.ausbildung', opts: function (s) { return [['', 'ausb.0']].concat(kz(s) > 0 || mitGrossKind(s) ? [['kind', 'ausb.kind'], ['kindBetrieb', 'ausb.kindBetrieb']] : [], [['ich', 'ausb.ich']]); } },
    { id: 'babMehr', b: 'ausb', art: 'mehr', q: 'sf.q.babMehr', h: 'sf.h.babMehr', wenn: function (s) { return s.ausbildung === 'ich'; }, felder: [['babBetrieb', 'cb.babBetrieb'], ['babWohnt', 'cb.babWohnt']] },

    { id: 'wohnart', b: 'wohnen', art: 'wahl', q: 'sf.q.wohnart', opts: [['', 'wohnart.miete'], ['eigentum', 'wohnart.eigen']] },
    { id: 'miete', b: 'wohnen', art: 'zahl', euro: true, skip: 'sf.weissNicht', q: function (s) { return s.wohnart === 'eigentum' ? 'sf.q.miete.eigen' : 'sf.q.miete'; }, h: function (s) { return s.wohnart === 'eigentum' ? 'sf.h.miete.eigen' : 'sf.h.miete'; } },
    { id: 'heizkosten', b: 'wohnen', art: 'zahl', euro: true, skip: 'sf.weissNicht', q: 'sf.q.heiz', h: 'sf.h.heiz' },
    { id: 'warmwasser', b: 'wohnen', art: 'wahl', q: 'sf.q.warmwasser', opts: JN },
    { id: 'hhAndere', b: 'wohnen', art: 'wahl', q: 'sf.q.hhAndere', h: 'sf.h.hhAndere', opts: [['', 'hh.0'], ['wg', 'hh.wg'], ['verwandte', 'hh.verwandte']] },
    { id: 'plz', b: 'wohnen', art: 'zahl', ziffern: 5, skip: 'sf.weissNicht', q: 'sf.q.plz', h: 'sf.h.plz', wenn: function () { return !!(ctx.plzDa && ctx.plzDa()); } },
    // Stufe aus der PLZ ist nur eine Vorbelegung (Rechtsprüfung 21.11.2026, Frage 4): Ort und Stufe zeigen, Nutzer bestätigt oder wählt selbst
    { id: 'plzOrt', b: 'wohnen', art: 'wahl', q: 'sf.q.plzOrt', h: 'sf.h.plzOrt', opts: [['ja', 'sf.a.ortJa'], ['nein', 'sf.a.ortNein']],
      // SoLo Pflege & Rente (ctx.angabenKurz): nur der Ort, ohne das Fachwort „Mietenstufe“ (Bedienungsprüfung 05.12.2026, Fund 9)
      info: function (s) { var r = plzInfo(s); return r && r.sure ? t(ctx.angabenKurz ? 'sux.wohnort' : 'plz.wohnort', { ort: r.candidates[0].label, stufe: ctx.roman(r.stufe) }) : ''; },
      wenn: function (s) { var r = plzInfo(s); return !!(r && r.sure && r.stufe); } },
    { id: 'plzPick', b: 'wohnen', art: 'wahl', q: 'sf.q.plzPick', deutsch: true,
      wenn: function (s) { var r = plzInfo(s); return !!(r && !r.sure && r.candidates.some(function (c) { return c.stufe; })); },
      opts: function (s) {
        var r = plzInfo(s); if (!r) return [];
        return r.candidates.map(function (c) {
          var label = !c.stufe ? t('plz.candNone', { label: c.label, kreis: c.kreis }) : (c.kreis ? t('plz.cand', { label: c.label, kreis: c.kreis, stufe: ctx.roman(c.stufe) }) : t('plz.cand0', { label: c.label, stufe: ctx.roman(c.stufe) }));
          return [c.label + '|' + c.kreis + '|' + c.stufe, function () { return label; }, c];
        });
      } },
    { id: 'bundesland', b: 'wohnen', art: 'wahl', q: 'sf.q.bundesland', h: 'sf.h.bundesland', klein: true, deutsch: true,
      wenn: function (s) { var r = plzInfo(s); return !(r && r.bl); },
      opts: function () { return [['', 'bl.unbekannt']].concat(ctx.laender().map(function (x) { return [x[0], function () { return x[1]; }]; })); } },
    { id: 'mietstufe', b: 'wohnen', art: 'wahl', q: 'sf.q.mietstufe', h: 'sf.h.mietstufe', klein: true,
      wenn: function (s) { var r = plzInfo(s); if (!r) return true; if (r.sure) return s.plzOrt === 'nein'; var c = r.candidates.filter(function (x) { return x.label + '|' + x.kreis + '|' + x.stufe === s.plzPick; })[0]; return !(c && c.stufe); },
      opts: [['', 'stufe.unbekannt']].concat([1, 2, 3, 4, 5, 6, 7].map(function (n) { return [String(n), function () { return t('stufe.n', { n: ctx.roman(n) }); }]; })) }
  ].concat(ekFragen(1), ekFragen(2), [
    { id: 'zusatzRente', b: 'geld', art: 'zahl', euro: true, skip: 'sf.keine', q: 'sf.q.zusatzRente', h: 'sf.h.zusatzRente', wenn: hatRente },
    { id: 'grundrente33', b: 'geld', art: 'wahl', q: 'sf.q.grundrente33', h: 'sf.h.grundrente33', opts: JN, wenn: hatRente },
    { id: 'wfbmEssen', b: 'geld', art: 'wahl', q: 'sf.q.wfbmEssen', opts: JN, wenn: hatWfbm },
    // „Nichts“ speichert 0 (nicht leer): Bei Alleinerziehenden wirkt 0 oder ein Betrag unter dem Unterhaltsvorschuss wie der Haken „Unterhalt
    // fehlt“ (src/rules.js, unterhaltDirekt; Verkaufsreife-Prüfung 02.12.2026, R2). Danach die Frage zum Wechselmodell (vorher im Haushalt).
    { id: 'unterhalt', b: 'geld', art: 'zahl', euro: true, skip: 'sf.nichts0', skipWert: 0, q: 'sf.q.unterhalt', h: 'sf.h.unterhalt', wenn: function (s) { return kz(s) > 0; } },
    { id: 'uvgWechsel', b: 'geld', art: 'wahl', q: 'sf.q.uvgWechsel', h: 'sf.h.uvgWechsel', opts: JN, wenn: function (s) { return kz(s) > 0 && (!!s.unterhaltFehlt || uvgDirekt(s)); } },
    { id: 'waisen', b: 'geld', art: 'zahl', euro: true, skip: 'sf.nichts0', q: 'sf.q.waisen', h: 'sf.h.waisen', wenn: function (s) { return kz(s) + s.young > 0; } },
    { id: 'kindEink', b: 'geld', art: 'zahl', euro: true, skip: 'sf.nichts0', q: 'sf.q.kindEink', h: 'sf.h.kindEink', wenn: function (s) { return kz(s) + s.young > 0; } },
    { id: 'uzBetrag', b: 'geld', art: 'zahl', euro: true, skip: 'sf.nichts0', q: 'sf.q.uzBetrag', h: 'sf.h.uzBetrag' },
    { id: 'uzAn', b: 'geld', art: 'wahl', q: 'sf.q.uzAn', wenn: function (s) { return num(s.uzBetrag) > 0; }, opts: [['k1', 'uz.an.k1'], ['k2', 'uz.an.k2'], ['k3', 'uz.an.k3'], ['ex', 'uz.an.ex'], ['exk', 'uz.an.exk']] },
    { id: 'uzTitel', b: 'geld', art: 'wahl', q: 'sf.q.uzTitel', opts: JN, wenn: function (s) { return num(s.uzBetrag) > 0; } },
    { id: 'vermoegen', b: 'geld', art: 'zahl', euro: true, skip: 'sf.weissNicht', q: 'sf.q.vermoegen', h: 'sf.h.vermoegen' },
    { id: 'autoWert', b: 'geld', art: 'zahl', euro: true, skip: 'sf.keinAuto', q: 'sf.q.autoWert' },
    { id: 'autoBraucht', b: 'geld', art: 'wahl', q: 'sf.q.autoBraucht', opts: JN, wenn: function (s) { return num(s.autoWert) > 0; } },
    { id: 'bezug', b: 'bezug', art: 'mehr', q: 'sf.q.bezug', h: 'sf.h.bezug', bezug: true,
      felder: [['grundsicherungsgeld', 'bz.gg'], ['sozialamt', 'bz.sozial'], ['wohngeld', 'bz.wg'], ['kiz', 'bz.kiz'], ['kindergeld', 'bz.kg']] }
  ]);

  // ---------- Kurzer Kern: Sammelfrage „Trifft etwas davon zu?“ und Zuordnung der Detailfragen ----------
  // Merker (Haken) gelten auch, wenn die Angabe schon da ist (z. B. aus „Alles auf einer Seite“ oder einem alten Stand).
  var MERK = {
    baby: function (s) { return !!s.schwanger || !!s.baby; },
    kindGeld: function (s) { return num(s.waisen) > 0 || num(s.kindEink) > 0 || (s.adults === 2 && num(s.unterhalt) > 0); },
    mehrPers: function (s) { return s.young > 0 || !!s.hhAndere; },
    pflege: function (s) { return !!s.pflegegrad; }, beh: function (s) { return !!s.bhPerson; }, em: function (s) { return !!s.emStd; },
    arbeit: function (s) { return !!s.arbeitSit; }, ausb: function (s) { return !!s.ausbildung; }, aufenthalt: function (s) { return !!s.aufenthalt; },
    zweitEk: function (s) { return !!(s.ek1bArt || s.ek2bArt); }, uz: function (s) { return num(s.uzBetrag) > 0; }, auto: function (s) { return num(s.autoWert) > 0; }
  };
  // Haken weg: zugehörige Angaben auf „leer“ (Folgefragen setzt die App in folgefragen() zurück)
  var LEEREN = {
    baby: { schwanger: false, baby: '', egVor: '', egKinder: '', egNach: '' }, kindGeld: { waisen: '', kindEink: '' }, mehrPers: { young: 0, hhAndere: '' },
    pflege: { pflegegrad: '' }, beh: { bhPerson: '' }, em: { emStd: '', em5: false }, arbeit: { arbeitSit: '' }, ausb: { ausbildung: '' },
    aufenthalt: { aufenthalt: '', euArbeit: '', euJahre: '' }, zweitEk: { ek1bArt: '', ek1bBetrag: '', ek2bArt: '', ek2bBetrag: '' },
    uz: { uzBetrag: '', uzAn: '', uzTitel: false }, auto: { autoWert: '', autoBraucht: false }
  };
  function merk(k, s) { return !!km[k] || MERK[k](s); }
  function mitKind(s) { return kz(s) > 0; }
  // Kinder ab 18 im Haushalt: gezählt (18 bis 24 in Ausbildung) oder Haken „Weitere Erwachsene wohnen bei dir“ (Unterscheidung kommt erst später); außerhalb des kurzen Kerns wie bisher alle Antworten
  function mitGrossKind(s) { return !kurz || s.young > 0 || !!s.hhAndere || !!km.mehrPers; }
  var LAGE = { id: 'kurzLage', b: 'haus', art: 'mehr', q: 'sf.q.lage', h: 'sf.h.lage',
    felder: [['baby', 'sf.k.baby'], ['unterhaltFehlt', 'cb.unterhalt', mitKind], ['kindKrank', 'cb.kindKrank', mitKind], ['kindGeld', 'sf.k.kindGeld', mitKind],
      ['mehrPers', 'sf.k.mehrPers'], ['pflege', 'sf.k.pflege'], ['beh', 'sf.k.beh'], ['em', 'sf.k.em'], ['ernaehrung', 'sf.k.ernaehrung'], ['arbeit', 'sf.k.arbeit'],
      ['ausb', 'sf.k.ausb'], ['aufenthalt', 'sf.k.aufenthalt'], ['eigentum', 'sf.k.eigentum'], ['warmwasser', 'sf.k.warmwasser'], ['zweitEk', 'sf.k.zweitEk'],
      ['uz', 'sf.k.uz'], ['auto', 'sf.k.auto']],
    // Zwischenüberschriften nach Themen (Prüfung 2.12.2026): nur Anzeige und Reihenfolge, die Haken und ihre Regeln bleiben gleich.
    // Ein Punkt ohne Gruppe erscheint am Ende (test/test-schritte.js prüft, dass jeder Punkt genau einer Gruppe angehört).
    gruppen: [['sf.g.familie', ['baby', 'unterhaltFehlt', 'kindKrank', 'kindGeld', 'mehrPers']], ['sf.g.gesund', ['pflege', 'beh', 'em', 'ernaehrung']],
      ['sf.g.arbeit', ['arbeit', 'ausb', 'zweitEk']], ['sf.g.wohnen', ['eigentum', 'warmwasser', 'uz', 'auto']], ['sf.g.aufenthalt', ['aufenthalt']]],
    get: function (s, k) { if (k === 'eigentum') return s.wohnart === 'eigentum'; if (MERK[k]) return merk(k, s); return !!s[k]; },
    set: function (s, k, v) {
      if (k === 'eigentum') { s.wohnart = v ? 'eigentum' : ''; return; }
      if (!MERK[k]) { s[k] = !!v; if (k === 'unterhaltFehlt' && !v) { s.uvgWechsel = false; s.uvgPartner = ''; } return; }
      km[k] = !!v;
      if (!v) Object.keys(LEEREN[k]).forEach(function (x) { s[x] = LEEREN[k][x]; });
    } };
  function kurzFragen(basis) {
    var nach = {}; basis.forEach(function (f) { nach[f.id] = f; });
    var mit = function (id, bed, extra) { var alt = nach[id].wenn; return Object.assign({}, nach[id], bed ? { wenn: function (s) { return (!alt || alt(s)) && bed(s); } } : {}, extra || {}); };
    var K = function (k) { return function (s) { return merk(k, s); }; };
    var neu = {
      schwanger: mit('schwanger', K('baby')), baby: mit('baby', K('baby')), young: mit('young', K('mehrPers')), hhAndere: mit('hhAndere', K('mehrPers'), { pruefen: true }),
      aufenthalt: mit('aufenthalt', K('aufenthalt')), pflegegrad: mit('pflegegrad', K('pflege')), bhPerson: mit('bhPerson', K('beh')), emStd: mit('emStd', K('em')),
      arbeitSit: mit('arbeitSit', K('arbeit')), ausbildung: mit('ausbildung', K('ausb')),
      // Unterhalt für die Kinder: bei Alleinerziehenden immer (häufig), bei Paaren nur mit Haken
      unterhalt: mit('unterhalt', function (s) { return s.adults !== 2 || merk('kindGeld', s); }),
      waisen: mit('waisen', function (s) { return merk('kindGeld', s) || (!(kz(s) > 0) && s.young > 0); }),
      kindEink: mit('kindEink', function (s) { return merk('kindGeld', s) || (!(kz(s) > 0) && s.young > 0); }),
      ek1bArt: mit('ek1bArt', K('zweitEk')), ek2bArt: mit('ek2bArt', K('zweitEk')), uzBetrag: mit('uzBetrag', K('uz')), autoWert: mit('autoWert', K('auto'))
    };
    // erst nach „Genauer rechnen“ (leer = vorsichtige Seite in src/rules.js: ohne Grundrentenzeiten kein Freibetrag, Auto zählt ganz,
    // ohne Mittagessen kein Mehrbedarf). Geprüft mit Zufallshaushalten MIT Einkommen (test/test-kurzcheck.js, Teil 4): keine Karte wird
    // mit der Angabe schlechter eingestuft als ohne, kein Betrag kleiner.
    // Nicht hier (unabhängige Prüfung 01.12.2026, der frühere Test rechnete ohne Einkommen und fand das nicht):
    //  - Heizkosten: ohne Angabe zieht das Wohngeld nur die Heizkostenkomponente ab (wgMiete). Sind die echten Heizkosten höher, sinkt das
    //    Wohngeld mit der Angabe (Beispiel: 1 Person, 450 € warm, 1.400 € Lohn: 110–210 € ohne, 70–170 € mit 180 € Heizkosten).
    //  - Art des Elterngelds: ohne Angabe gilt der Freibetrag des Basiselterngelds; bei ElterngeldPlus ist er halb so hoch (§ 10 Abs. 5 BEEG,
    //    https://www.gesetze-im-internet.de/beeg/__10.html), Grundsicherungsgeld und Kinderzuschlag fallen dann niedriger aus.
    //  - Unterhaltstitel: mit Titel zählt mehr Unterhalt als Abzug; der Kinderzuschlag kann dann von „wahrscheinlich“ auf „möglich“ fallen.
    //  - Geschwister beim Elterngeld (mehr Elterngeld kann den Kinderzuschlag von „möglich“ auf „nein“ setzen)
    ['grundrente33', 'wfbmEssen', 'autoBraucht'].forEach(function (id) { neu[id] = Object.assign({}, neu[id] || nach[id], { tief: true }); });
    // Blattfragen (ohne Folgefragen) mit fester Auswahl: nur fragen, wenn eine Antwort das Ergebnis ändern kann
    ['kinder12', 'uvgWechsel', 'uvgPartner', 'euArbeit', 'euJahre', 'gdb', 'blind', 'bhWeitere', 'em5', 'algZeit', 'algMonate', 'krankWochen',
      'egKinder', 'grundrente33', 'wfbmEssen', 'uzAn', 'uzTitel', 'autoBraucht', 'hhAndere'].forEach(function (id) { if (nach[id] || id === 'kinder12') neu[id] = Object.assign({}, neu[id] || nach[id], { pruefen: true }); });
    var weg = ['kinderMehr', 'ernaehrung', 'wohnart', 'warmwasser'], out = [];
    basis.forEach(function (f) {
      if (f.id === 'kinderMehr') {
        out.push(LAGE);
        // „Ein Kind ist 12 oder älter“ nur, wenn Kinder von 6 bis 13 da sind (14 bis 17 zählen in src/rules.js schon als 12+)
        out.push(Object.assign({ id: 'kinder12', b: 'haus', art: 'wahl', q: 'sf.q.kinder12', opts: JN, wenn: function (s) { return s.kids - (s.kidsU6 || 0) - (s.kids14 || 0) > 0; } }, { pruefen: true }));
      }
      if (weg.indexOf(f.id) < 0) out.push(neu[f.id] || f);
    });
    return out;
  }
  // Kann eine Antwort auf f das Ergebnis ändern? Sonst überspringen (Wert bleibt). Vergleich: Stufe, Überschrift und Texte jeder Karte,
  // Hinweise und die zwei Wege – für jede mögliche Antwort mit dem jetzigen Stand. Ergebnis zwischengespeichert je Stand.
  function sig(s) { var o = ctx.bewerte(s); return JSON.stringify([o.results.map(function (r) { return [r.id, r.level, r.hl, r.tx]; }), o.zusammen, o.wege]); }
  function relevant(f, s) {
    if (!kurz || !f.pruefen || ja[f.id] || !ctx.bewerte) return true;
    var st = JSON.stringify(s), key = f.id + '|' + st;
    if (Object.prototype.hasOwnProperty.call(relCache, key)) return relCache[key];
    var r = true;
    try {
      var basis = sig(s);
      r = opts(f, s).some(function (o) { var c = JSON.parse(st); c[f.id] = o[0]; return sig(c) !== basis; });
    } catch (e) { r = true; }
    if (++relN > 400) { relCache = {}; relN = 0; }
    relCache[key] = r; return r;
  }
  function fr(id) { for (var i = 0; i < FRAGEN.length; i++) if (FRAGEN[i].id === id) return FRAGEN[i]; return null; }
  function aktiv(f, s) { if (ctx && ctx.frageAus && ctx.frageAus(f.id)) return false; return !f.wenn || !!f.wenn(s); } // frageAus: Variante ohne diese Frage
  function liste() { var s = S(); return FRAGEN.filter(function (f) { return aktiv(f, s) && (!kurz || !f.tief || tief || ja[f.id]) && relevant(f, s); }); }
  // Fragen für „Genauer rechnen“: noch offen und für diesen Fall wirksam
  function offeneTief() { var s = S(); return FRAGEN.filter(function (f) { return f.tief && !ja[f.id] && aktiv(f, s) && relevant(f, s); }); }
  // Geschätzte Dauer je Frage in Sekunden (Lesen und Antworten; Annahme, siehe Bericht Benchmark 1.12.2026)
  var DAUER = { wahl: 7, zaehler: 6, mehr: 15, zahl: 12 };
  function restZeit(f) {
    var l = liste(), offen = l.filter(function (x) { return !ja[x.id] || x === f; }), fertig = l.length - offen.length;
    var sek = offen.reduce(function (a, x) { return a + (DAUER[x.art] || 8); }, 0), min = Math.round(sek / 60);
    return { txt: sek <= 45 ? t('sf.rest.kurz') : min <= 1 ? t('sf.rest.eins') : t('sf.rest.min', { n: min }), anteil: l.length ? fertig / l.length : 0 };
  }
  function wert(f, s, x) { return typeof x === 'function' ? x(s) : x; }
  function opts(f, s) { return typeof f.opts === 'function' ? f.opts(s) : f.opts; }
  function label(o) { return typeof o[1] === 'function' ? o[1]() : /^[a-zA-Z]/.test(o[1]) && /\./.test(o[1]) ? t(o[1]) : o[1]; }
  function felder(f, s) { return f.felder.filter(function (x) { return !x[2] || x[2](s); }); }
  function feldWert(f, s, k) { if (f.get) return !!f.get(s, k); return f.bezug ? !!(s.bezug && s.bezug[k]) : !!s[k]; } // f.get/f.set: eigene Ablage (Sammelfrage der Pflege-Variante)

  // Andere Zahl der Kinder: Die Altersangaben passen nicht mehr sicher und werden neu gefragt, sonst rechnet SoLo mit alten Werten weiter (Prüfer-Fund M2).
  // Wer nur hin und her tippt und bei der alten Zahl bleibt, behält seine Antworten.
  var KINDALTER = ['kidsU6', 'kids14', 'kidsAlter', 'kinder12'], kidsVor = null;
  function kidsMerken() { var s = S(), v = { kids: s.kids, werte: {}, ja: {} }; KINDALTER.forEach(function (k) { v.werte[k] = s[k]; v.ja[k] = ja[k]; }); kidsVor = v; }
  function alterNeu(s) {
    var alt = kidsVor && kidsVor.kids === s.kids ? kidsVor : null;
    KINDALTER.forEach(function (k) { if (alt) { s[k] = alt.werte[k]; if (alt.ja[k]) ja[k] = true; return; } if (k === 'kidsU6' || k === 'kids14') s[k] = 0; else if (s[k]) s[k] = false; delete ja[k]; });
  }

  // ---------- Werte setzen (wie die Bedienelemente des Formulars in app.js bind()) ----------
  function setze(f, v) {
    var s = S(), jungAlt = s.young, gleich = false;
    if (f.id === 'adults') {
      s.adults = Number(v);
      while (s.adults + s.kids + s.young > 12) { if (s.young > 0) s.young--; else s.kids--; }
      s.kidsU6 = Math.min(s.kidsU6 || 0, s.kids); s.kids14 = Math.min(s.kids14 || 0, s.kids - s.kidsU6);
    } else if (f.art === 'zaehler') {
      var kidsAlt = s.kids;
      // Kurzer Kern: erst jetzt Kinder → Sammelfrage noch einmal (dann mit den Antworten zu Kindern), gesetzte Haken bleiben
      if (kurz && f.id === 'kids' && !(s.kids > 0) && Number(v) > 0) delete ja.kurzLage;
      s[f.id] = Math.max(0, Math.min(f.max(s), Number(v) || 0));
      if (f.id === 'kids' || f.id === 'kidsU6') { s.kidsU6 = Math.min(s.kidsU6 || 0, s.kids); s.kids14 = Math.min(s.kids14 || 0, s.kids - s.kidsU6); }
      if (f.id === 'kids' && s.kids !== kidsAlt) alterNeu(s);
      if (f.id === 'kids14') s.kidsAlter = true; // wie im Formular: Frage „14 bis 17“ beantwortet
    } else if (f.id === 'plz') {
      gleich = String(s.plz || '') === String(v); // unverändert bestätigt: Ort, „Stimmt der Ort?“ und Mietenstufe bleiben (Liefer-Test 28.12.2026, Test [plz-ort-bleibt])
      if (!gleich) { // andere Postleitzahl: Ort und Mietenstufe der alten gelten nicht mehr und werden neu gefragt
        s.plz = v; s.plzPick = typeof Plz !== 'undefined' && Plz.marke27 ? Plz.marke27(v, '') : ''; s.plzOrt = ''; s.mietstufe = ''; ['plzPick', 'plzOrt', 'mietstufe', 'bundesland'].forEach(function (k) { delete ja[k]; });
      }
    } /* global Plz */
    else if (f.id === 'plzOrt') {
      s.plzOrt = v;
      var rp = plzInfo(s); if (v === 'ja' && rp && rp.sure && rp.stufe) s.mietstufe = String(rp.stufe); // bestätigt: Stufe aus der Liste
    }
    else if (f.id === 'plzPick') {
      s.plzPick = v;
      var c = (opts(f, s).filter(function (o) { return o[0] === v; })[0] || [])[2];
      if (c && c.stufe) s.mietstufe = String(c.stufe);
    } else s[f.id] = v;
    // „Nein“ ausdrücklich gewählt (leer heißt sonst auch „nicht gefragt“); danach neue Zahl der Kinder ab 18: gilt nicht mehr
    if (f.id === 'ausbildung') s.ausbildungNein = v === ''; else if (f.id === 'young' && s.young !== jungAlt) s.ausbildungNein = false;
    ja[f.id] = true;
    ctx.geaendert(gleich ? '' : f.id);
  }

  // ---------- Navigation ----------
  function naechste(id) {
    var l = liste(), i = -1;
    // Kurzer Kern: nach „Genauer rechnen“ nur die offenen Fragen (beantwortete nicht noch einmal); am Ende offene frühere Fragen
    // (z. B. erst durch eine spätere Antwort wirksam), dann gleich das Ergebnis (die Übersicht bleibt über „Zurück“ erreichbar)
    if (kurz && tief) l = l.filter(function (f) { return !ja[f.id] || f.id === id; });
    if (nachgeholt[id]) return ersteOffene() || 'ergebnis'; // nachgeholte frühere Frage beantwortet: nicht noch einmal durch alle folgenden
    for (var k = 0; k < l.length; k++) if (l[k].id === id) i = k;
    var ende = kurz ? ersteOffene() || 'ergebnis' : 'uebersicht';
    if (i < 0) { var all = FRAGEN.map(function (f) { return f.id; }), p = all.indexOf(id); l = l.filter(function (f) { return all.indexOf(f.id) > p; }); return l[0] ? l[0].id : ende; }
    return l[i + 1] ? l[i + 1].id : ende;
  }
  // ----- „Zurück“ -----
  function gibts(id) { return !fr(id) || liste().some(function (f) { return f.id === id; }); } // Frage noch wichtig? Andere Seiten gibt es immer
  function spurDa() { if (spur) return; var all = FRAGEN.map(function (f) { return f.id; }), p = all.indexOf(pos); spur = p < 0 ? [] : liste().map(function (f) { return f.id; }).filter(function (x) { return all.indexOf(x) < p; }); }
  function merke(id) { spurDa(); var i = spur.indexOf(id); if (i >= 0) spur.length = i; spur.push(id); }
  function hier() { return pos === 'uebersicht' && nurB ? 'abschnitt/' + nurB : pos; }
  function ausUebersicht() { spurDa(); return spur.indexOf('uebersicht') >= 0; } // „ändern“ in der Übersicht: nach der Antwort wieder dorthin
  // Wohin führt „Zurück“? '' = nirgends (erste Frage: hinaus auf dem Weg, auf dem man hereinkam)
  function davor() {
    if (pos === 'ergebnis') return 'uebersicht';
    if (pos === 'uebersicht' && !nurB) { var l = liste(); return l.length ? l[l.length - 1].id : ''; }
    spurDa(); for (var k = spur.length - 1; k >= 0; k--) if (gibts(spur[k])) return spur[k];
    return '';
  }
  function zurueck() {
    var ziel = davor(), von = pos; if (!ziel) return;
    if (pos === 'ergebnis') spur = [];
    else if (pos === 'uebersicht' && !nurB) spur = liste().map(function (f) { return f.id; }).slice(0, -1); // aus der Übersicht: letzte Frage, von dort normal weiter zurück
    else spur.length = spur.lastIndexOf(ziel);
    if (nurB && spur.indexOf('abschnitt/' + nurB) < 0) nurB = ''; // den Abschnitt verlassen
    if (ziel === 'uebersicht' || ziel.indexOf('abschnitt/') === 0) { nurB = ziel === 'uebersicht' ? '' : ziel.slice(10); geheZu('uebersicht'); if (fr(von)) zeileZeigen(von); } else geheZu(ziel);
  }
  function ersteOffene() { var l = liste().filter(function (f) { return !ja[f.id]; }); return l[0] ? l[0].id : ''; }
  // „Jetzt angeben“ (Ergebnis, Karte „Möglich · Angaben fehlen“): nächste der gewünschten Fragen, die gezeigt wird und noch offen ist
  function angebenNaechste(nach) {
    var all = FRAGEN.map(function (f) { return f.id; }), p = nach ? all.indexOf(nach) : -1, s = S();
    var l = liste().filter(function (f) { return zurErg.ids.indexOf(f.id) >= 0 && all.indexOf(f.id) > p && zurErg.offen(f.id, s); });
    return l[0] ? l[0].id : '';
  }
  function weiter(id) {
    warnOk = '';
    if (zurErg) { var nx = angebenNaechste(id); if (nx) merke(id); else spur = []; pos = nx || 'ergebnis'; var fertig = !nx, z = zurErg; if (fertig) zurErg = null; ctx.speichern(); render(true); if (fertig && z.zurueck) z.zurueck(); return; }
    var o;
    if (nurB) { // Abschnitt: seine offenen Fragen, dann seine Übersicht
      o = (liste().filter(function (f) { return f.b === nurB && !ja[f.id]; })[0] || {}).id;
      if (o) merke(id); else { spurDa(); var a = spur.indexOf('abschnitt/' + nurB); if (a >= 0) spur.length = a; }
      pos = o || 'uebersicht';
    } else if (ausUebersicht()) { o = ersteOffene(); if (o) merke(id); else spur = []; pos = o || 'uebersicht'; }
    else {
      var n = naechste(id); if (fr(n) && (nachgeholt[id] || FRAGEN.indexOf(fr(n)) < FRAGEN.indexOf(fr(id)))) nachgeholt[n] = true; else delete nachgeholt[n];
      merke(id); pos = n; spur = fr(n) ? spur.filter(function (x) { return x !== n; }) : [];
    }
    ctx.speichern(); render(true);
  }
  // Eine getippte, noch nicht mit „Weiter“ bestätigte Zahl geht beim Wechsel nicht verloren (Prüfer-Fund R1): gültig → übernehmen, ungültig → Hinweis am Feld und bleiben;
  // beim zweiten Tippen mit demselben Inhalt geht es trotzdem weiter (keine Sackgasse), die ungültige Eingabe zählt dann nicht
  function darfWeg() { return !eingabe || !box || !box.querySelector('#sfIn') || eingabe(); }
  // „ändern“ an einem Abschnitt (PC): alle seine Fragen mit Antwort; danach zurück dahin, wo man war
  function abschnittWeiter() {
    spurDa(); var von = spur[spur.length - 1], o = ersteOffene();
    if (o) spur.push(hier()); else spur = []; nurB = ''; uebY = 0; geheZu(o || (von === 'ergebnis' ? 'ergebnis' : 'uebersicht'));
  }
  // Aus einer mit „ändern“ geöffneten Frage zurück: dieselbe Zeile der Übersicht, nicht oben (Fund 28.12.2026, Test [klick-ziele])
  function zeileZeigen(id) {
    var y = uebY, los = function () {
      var b = pos === 'uebersicht' && box && box.querySelector('[data-aendern="' + id + '"]'); if (!b) return;
      for (var d = b.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
      try { b.focus({ preventScroll: true }); window.scrollTo(0, y); } catch (e) { b.focus(); }
    };
    los(); setTimeout(los, 60); // die Schritte links (PC) zeichnen sich erst danach
  }
  function geheZu(p, fokus) {
    if (nurB && p !== 'uebersicht' && !(fr(p) && fr(p).b === nurB)) nurB = '';
    var z = null; // „Jetzt angeben“: endet beim Ergebnis (dann zurueck()) oder bei einer anderen Frage („ändern“, Zurück)
    var abschnitt = !!nurB; if (zurErg && (p === 'ergebnis' || zurErg.ids.indexOf(p) < 0)) { if (p === 'ergebnis') z = zurErg; else if (abschnitt) ruht = zurErg; zurErg = null; }
    if (ruht && !abschnitt) { if (!zurErg && ruht.ids.indexOf(p) >= 0) zurErg = ruht; ruht = null; }
    pos = p; if (spur) { var h = hier(); spur = spur.filter(function (x) { return x !== h; }); } // jede Seite steht höchstens einmal im Stapel
    warnOk = ''; ctx.speichern(); render(fokus !== false); if (z && z.zurueck) z.zurueck(); }

  // ---------- Darstellung ----------
  function knopf(cls, txt, attrs) {
    return '<button type="button" class="' + cls + '"' + (attrs || '') + '>' + txt + '</button>';
  }
  // Leiste oben in „Deine Angaben“: Wahl des Weges (immer sichtbar, unabhängig von „Einfache Sprache“) und „Angaben löschen“
  // (die Rückfrage dazu baut die App, src/app.js). Auf der Auswahlseite nur „Angaben löschen“ (die Karten sind die Wahl).
  function leiste() {
    var h = '<div class="sf-leiste" id="sfLeiste">';
    if (weg && !(kurz && weg === 'schritt')) { // Kurzer Kern: Wechsel zu „Alles auf einer Seite“ in Einstellungen → Für Fachkräfte (Benchmark Nr. 8)
      h += '<div class="sf-umschalter" role="group" aria-label="' + esc(t('sf.wahl.h')) + '">' +
        knopf('chip', esc(t('sf.wahl.schritt')), ' id="sfWegSchritt" aria-pressed="' + (weg === 'schritt') + '"') +
        knopf('chip', esc(t('sf.wahl.alles')), ' id="sfWegAlles" aria-pressed="' + (weg === 'alles') + '"') + '</div>' +
        // Kurzer Check für Menschen mit Behinderung: dritte Wahl oben (Klick behandelt src/app.js über die Kennung einfachBtn)
        '<p class="es-link sf-kurz">' + knopf('linkbtn', '<span data-t="einfach.btn">' + esc(t('einfach.btn')) + '</span>', ' id="einfachBtn" aria-pressed="false"') + '</p>';
    } else if (weg) h += '<p class="es-link sf-kurz">' + knopf('linkbtn', '<span data-t="einfach.btn">' + esc(t('einfach.btn')) + '</span>', ' id="einfachBtn" aria-pressed="false"') + '</p>';
    // Startwahl ohne Angaben: nichts zu löschen (UX-Audit A, Aufgabe 11); die App blendet den Knopf ein, sobald es Angaben gibt (render in app.js)
    h += knopf('linkbtn sf-loeschen', esc(t('l.link')), ' id="clearLink"' + ((!weg || kurz) && !ctx.begonnen() ? ' hidden' : ''));
    // ctx.leisteZu (Pflege-Variante): Wegwahl, Kurzer Check und „Angaben löschen“ zugeklappt unter „Weitere Möglichkeiten“ (weniger auf einmal)
    if (ctx.leisteZu && weg) h = h.replace('<div class="sf-leiste" id="sfLeiste">', '<div class="sf-leiste sf-leiste-zu" id="sfLeiste"><details class="mehr sf-mehr"><summary>' + esc(t('sux.mehr')) + '</summary><div class="sf-mehr-innen">') + '</div></details>';
    return h + '</div>';
  }
  function leisteEinsetzen() {
    var k = box.querySelector('.sf-kopf');
    // SoLo Pflege & Rente: „Weitere Möglichkeiten“ in „Ihre Angaben“ ganz unten statt über der Überschrift (Bedienungsprüfung 05.12.2026, Fund 7)
    if (ctx.angabenKurz && pos === 'uebersicht') box.insertAdjacentHTML('beforeend', leiste());
    else if (k) k.insertAdjacentHTML('afterend', leiste()); else box.insertAdjacentHTML('afterbegin', leiste());
    var a = box.querySelector('#sfWegSchritt'), b = box.querySelector('#sfWegAlles');
    if (a) a.addEventListener('click', function () { if (weg !== 'schritt') setzeWeg('schritt', true); });
    if (b) b.addEventListener('click', function () { if (weg !== 'alles') setzeWeg('alles', true); });
  }
  // Zurück-Knopf im gemeinsamen Aussehen (src/navigation.js, Textknopf „← Zurück“ oben links); eigener Klick: eine Frage zurück
  function zurKnopf(attrs) {
    return knopf('linkbtn pa-zur', '<span class="nav-pfeil" aria-hidden="true">←</span> <span data-t="nav.zurueck">' + esc(t('nav.zurueck')) + '</span>', ' id="sfZurueck"' + (attrs || ''));
  }
  // anteil (0–1): dünner Balken unter der Zeile, wie im Kurzen Check und in der Pflege-Einschätzung
  function kopf(zurueckZu, bereich, anteil) {
    return '<div class="es-top pa-kopf sf-kopf"><div class="pa-zeile nav-kopf">' +
      (zurueckZu ? zurKnopf(' data-zu="' + esc(zurueckZu) + '"') : '<span></span>') +
      (bereich ? '<span class="es-prog sf-bereich">' + esc(bereich) + '</span>' : '') + '</div>' +
      (anteil != null ? '<div class="es-bar" aria-hidden="true"><span style="width:' + Math.round(100 * anteil) + '%"></span></div>' : '') + '</div>';
  }
  // Fortschritt nach Abschnitten (Haushalt, Gesundheit, …): die Zahl der Fragen schwankt je nach Antworten, die Abschnitte kaum
  // (GOV.UK: kurz „Teil 2 von 5“). Gezählt werden nur Abschnitte mit mindestens einer Frage für diesen Fall.
  function teil(f) {
    var bs = [];
    liste().forEach(function (x) { if (bs.indexOf(x.b) < 0) bs.push(x.b); });
    var n = bs.indexOf(f.b) + 1;
    return { n: n, m: bs.length, anteil: bs.length > 1 ? (n - 1) / bs.length : 0 };
  }
  // Antwort mit Kästchen (Mehrfachauswahl); der Haken erscheint über CSS bei .an
  // Mehrfachauswahl nach Themen: Überschrift nur, wenn in der Gruppe ein passender Punkt steht (z. B. Kinder-Punkte nur mit Kindern)
  function gruppiert(f, liste) {
    if (!f.gruppen) return liste;
    var aus = [], drin = {};
    f.gruppen.forEach(function (g) {
      var teil = liste.filter(function (x) { return g[1].indexOf(x[0]) >= 0; });
      if (!teil.length) return;
      aus.push({ kopf: g[0] }); teil.forEach(function (x) { aus.push(x); drin[x[0]] = true; });
    });
    return aus.concat(liste.filter(function (x) { return !drin[x[0]]; }));
  }
  function mehrInhalt(txt) { return '<span class="es-kasten" aria-hidden="true"></span><span>' + esc(txt) + '</span>'; }
  function hilfe(key) {
    if (!key) return '';
    return '<details class="sf-hilfe"><summary>' + esc(t('sf.warum')) + '</summary><p>' + esc(t(key)) + '</p></details>';
  }
  function anzeigeWert(f, s) {
    if (f.art === 'mehr') { var an = felder(f, s).filter(function (x) { return feldWert(f, s, x[0]); }); return an.length ? an.map(function (x) { return t(x[1]); }).join(' · ') : t('sf.nichts'); }
    if (f.art === 'zaehler') return String(s[f.id] || 0);
    if (f.info && f.info(s)) return f.info(s) + (s[f.id] === 'nein' ? ' – ' + t('sf.a.ortNein') : ''); // Wohnort und Mietenstufe in „Deine Angaben“
    var v = s[f.id];
    if (f.art === 'zahl') return v === '' || v == null ? t('sf.leer') : (f.euro ? ctx.euro(Number(v)) : String(v));
    var o = opts(f, s).filter(function (x) { return x[0] === v || String(x[0]) === String(v); })[0];
    return o ? label(o) : t('sf.leer');
  }

  // Kurz für die Schritte am PC: Zahlen nie ohne Beschriftung („Heizkosten: 100 €“); ohne kurze Beschriftung gar nicht
  var MITNAME = 'kids kidsU6 kids14 young gebJahr miete heizkosten plz ek1Brutto ek1Netto ek2Brutto ek2Netto zusatzRente unterhalt waisen kindEink uzBetrag vermoegen autoWert'.split(' ');
  function kurzWert(f, s) {
    if ((f.art !== 'zahl' && f.art !== 'zaehler') || (f.info && f.info(s))) return anzeigeWert(f, s);
    return MITNAME.indexOf(f.id) < 0 ? '' : (f.id === 'miete' && s.wohnart === 'eigentum' ? t('wohnart.eigen') : t('pc.k.' + f.id)) + ': ' + anzeigeWert(f, s);
  }

  function renderWahl() {
    box.innerHTML = '<h2 class="es-q" id="sfFrage" tabindex="-1">' + esc(t('sf.wahl.h')) + '</h2>' +
      '<p class="es-h">' + esc(t('sf.wahl.hint')) + '</p><div class="uk-raster sf-wahl">' +
      knopf('uk-karte sf-w1', '<span class="weg-sym" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 19h4v-4h4v-4h4V7h3"/></svg></span><span class="weg-txt"><b>' + esc(t('sf.wahl.schritt')) + '</b><span>' + esc(t('sf.wahl.schritt.t')) + '</span></span>', ' id="sfWahlSchritt"') +
      knopf('uk-karte sf-w2', '<span class="weg-sym" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h8"/></svg></span><span class="weg-txt"><b>' + esc(t('sf.wahl.alles')) + '</b><span>' + esc(t('sf.wahl.alles.t')) + '</span></span>', ' id="sfWahlAlles"') +
      // dritte Wahl: Kurzer Check für Menschen mit Behinderung (gleiche Logik wie bisher, Klick in src/app.js)
      knopf('uk-karte sf-w3', '<span class="weg-sym" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="4.5" r="2"/><path d="M12 7v6h5l2 6"/><path d="M9 10a6 6 0 1 0 6.5 9"/></svg></span><span class="weg-txt"><b data-t="einfach.btn">' + esc(t('einfach.btn')) + '</b><span>' + esc(t('sf.wahl.kurz.t')) + '</span></span>', ' id="einfachBtn" aria-pressed="false"') +
      '</div>';
    box.querySelector('#sfWahlSchritt').addEventListener('click', function () { setzeWeg('schritt', true); });
    box.querySelector('#sfWahlAlles').addEventListener('click', function () { setzeWeg('alles', true); });
  }

  function renderFrage(f) {
    var s = S();
    // Fortschritt: im kurzen Kern geschätzte Restzeit (Benchmark Nr. 11), sonst „Teil x von y“ (Pflege-Variante unverändert)
    var tl = kurz ? restZeit(f) : teil(f);
    var bereich = (kurz ? tl.txt + ' · ' : tl.n ? t('sf.teil', { n: tl.n, m: tl.m }) + ' · ' : '') + t('sf.b.' + f.b) + (f.wer && f.wer(s) ? ' · ' + f.wer(s) : '');
    var h = kopf(davor(), bereich, tl.anteil) +
      '<h2 class="es-q" id="sfFrage" tabindex="-1">' + esc(t(wert(f, s, f.q))) + '</h2>' +
      (f.info && f.info(s) ? '<p class="es-h sf-info"><strong>' + esc(f.info(s)) + '</strong></p>' : '') + (f.tipp ? '<p class="es-h sf-tipp">' + esc(t(wert(f, s, f.tipp))) + '</p>' : '') + hilfe(wert(f, s, f.h));
    if (f.art === 'wahl') {
      var o = opts(f, s), v = s[f.id];
      h += '<div class="es-wahl' + (f.klein || o.length > 5 ? ' es-klein' : '') + '" role="group" aria-labelledby="sfFrage"' + (f.deutsch ? ' lang="de"' : '') + '>' + o.map(function (x, i) {
        var an = ja[f.id] && String(x[0]) === String(v);
        return knopf('es-btn' + (an ? ' an' : ''), '<span>' + esc(label(x)) + '</span>', ' data-i="' + i + '" aria-pressed="' + (an ? 'true' : 'false') + '"');
      }).join('') + '</div>';
      if (ja[f.id]) h += '<div class="es-nav1">' + knopf('es-btn es-weiter', esc(t('sf.weiter')), ' id="sfWeiter"') + '</div>';
    } else if (f.art === 'mehr') {
      // Mehrfachauswahl sichtbar anders als Einfachauswahl (GOV.UK „Checkboxes“): Kästchen mit Haken, Zeile „Mehrere Antworten möglich“,
      // „Nichts davon“ als letzte Antwort nach „oder“ (springt weiter), dann „Weiter“
      var nichts = ja[f.id] && !felder(f, s).some(function (x) { return feldWert(f, s, x[0]); });
      h += '<p class="es-h es-mehrere" id="sfMehrere">' + esc(t('sf.mehrere')) + '</p>' +
        '<div class="es-wahl es-mehr" role="group" aria-labelledby="sfFrage" aria-describedby="sfMehrere">' + gruppiert(f, felder(f, s)).map(function (x) {
          if (x.kopf) return '<h3 class="sf-gruppe-h">' + esc(t(x.kopf)) + '</h3>';
          var an = feldWert(f, s, x[0]);
          return knopf('es-btn' + (an ? ' an' : ''), mehrInhalt(t(x[1])), ' role="checkbox" data-k="' + esc(x[0]) + '" aria-checked="' + an + '"');
        }).join('') + '<p class="es-oder" aria-hidden="true"><span>' + esc(t('sf.oder')) + '</span></p>' +
        knopf('es-btn es-nichts' + (nichts ? ' an' : ''), mehrInhalt(t('sf.nichts')), ' role="checkbox" id="sfNichts" aria-checked="' + !!nichts + '"') +
        '</div><div class="es-nav1">' + knopf('es-btn es-weiter', esc(t('sf.weiter')), ' id="sfWeiter"') + '</div>';
    } else if (f.art === 'zaehler') {
      h += '<div class="sf-zaehler" role="group" aria-labelledby="sfFrage" dir="ltr">' + knopf('es-btn', '−', ' id="sfMinus" aria-label="' + esc(t('sf.weniger')) + '"') +
        '<output id="sfZahl" aria-live="polite">' + (s[f.id] || 0) + '</output>' + knopf('es-btn', '+', ' id="sfPlus" aria-label="' + esc(t('sf.mehr')) + '"') + '</div>' +
        '<div class="es-nav1">' + knopf('es-btn es-weiter', esc(t('sf.weiter')), ' id="sfWeiter"') + '</div>';
    } else if (f.art === 'zahl') {
      var vz = s[f.id] == null || s[f.id] === '' ? '' : String(s[f.id]).replace('.', ',');
      h += '<div class="es-zahl"><input id="sfIn" type="text" inputmode="' + (f.euro ? 'decimal' : 'numeric') + '" autocomplete="off" aria-labelledby="sfFrage" value="' + esc(vz) + '"' + (f.ziffern ? ' maxlength="' + f.ziffern + '"' : '') + '>' + (f.euro ? '<span aria-hidden="true">€</span>' : '') + '</div>' +
        '<p class="warn" id="sfWarn" role="status" hidden></p><div class="es-nav1">' + knopf('es-btn es-weiter', esc(t('sf.weiter')), ' id="sfWeiter"') +
        (f.skip ? knopf('es-btn es-skip', esc(t(f.skip)), ' id="sfSkip"') : '') + '</div>';
    }
    // Erste Frage: „Das hilft beim Ausfüllen“ zum Aufklappen (kein eigener Bildschirm) und der Kurze Check für einen Menschen mit Behinderung
    // (früher dritte Karte der Wegwahl; Klick behandelt src/app.js über die Klasse einfach-start)
    if (kurz && !davor()) {
      h += '<details class="sf-hilfe sf-brauchst"><summary>' + esc(t('sf.brauchst.h')) + '</summary><ul>' +
        ['sf.brauchst.1', 'sf.brauchst.2', 'sf.brauchst.3', 'sf.brauchst.4'].map(function (k) { return '<li>' + esc(t(k)) + '</li>'; }).join('') + '</ul><p>' + esc(t('sf.brauchst.t')) + '</p></details>' +
        '<p class="es-link sf-kurz-start">' + knopf('linkbtn einfach-start', esc(t('einfach.btn')), ' id="sfKurzStart"') + '</p>';
    }
    box.innerHTML = h;
    binden(f);
  }

  function binden(f) {
    var s = S(), q = function (sel) { return box.querySelector(sel); }; eingabe = null; if (f.id === 'kids') kidsMerken();
    var zb = q('#sfZurueck'); if (zb) zb.addEventListener('click', function () { if (darfWeg()) zurueck(); });
    if (f.art === 'wahl') {
      var o = opts(f, s), weg2 = false;
      box.querySelectorAll('[data-i]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (weg2) return; weg2 = true;
          box.querySelectorAll('[data-i]').forEach(function (x) { x.classList.toggle('an', x === b); x.setAttribute('aria-pressed', String(x === b)); });
          setze(f, o[Number(b.getAttribute('data-i'))][0]);
          setTimeout(function () { weiter(f.id); }, VERZ);
        });
      });
      if (q('#sfWeiter')) q('#sfWeiter').addEventListener('click', function () { weiter(f.id); });
    } else if (f.art === 'mehr') {
      box.querySelectorAll('[data-k]').forEach(function (b) {
        b.addEventListener('click', function () {
          var k = b.getAttribute('data-k'), s2 = S(), an;
          if (f.set) { an = !feldWert(f, s2, k); f.set(s2, k, an); } else if (f.bezug) { s2.bezug = s2.bezug || {}; an = s2.bezug[k] = !s2.bezug[k]; } else an = s2[k] = !s2[k];
          b.classList.toggle('an', an); b.setAttribute('aria-checked', String(an));
          var n = q('#sfNichts'); n.classList.remove('an'); n.setAttribute('aria-checked', 'false');
          ja[f.id] = true; ctx.geaendert(f.id);
        });
      });
      q('#sfWeiter').addEventListener('click', function () { ja[f.id] = true; ctx.speichern(); weiter(f.id); });
      q('#sfNichts').addEventListener('click', function () {
        var s2 = S();
        f.felder.forEach(function (x) { if (f.set) f.set(s2, x[0], false); else if (f.bezug) { s2.bezug = s2.bezug || {}; s2.bezug[x[0]] = false; } else s2[x[0]] = false; });
        box.querySelectorAll('[data-k]').forEach(function (x) { x.classList.remove('an'); x.setAttribute('aria-checked', 'false'); });
        var n = q('#sfNichts'); n.classList.add('an'); n.setAttribute('aria-checked', 'true');
        ja[f.id] = true; ctx.geaendert(f.id); setTimeout(function () { weiter(f.id); }, VERZ);
      });
    } else if (f.art === 'zaehler') {
      var zeig = function () { q('#sfZahl').textContent = S()[f.id] || 0; };
      q('#sfMinus').addEventListener('click', function () { setze(f, (S()[f.id] || 0) - 1); zeig(); });
      q('#sfPlus').addEventListener('click', function () { setze(f, (S()[f.id] || 0) + 1); zeig(); });
      q('#sfWeiter').addEventListener('click', function () { setze(f, S()[f.id] || 0); weiter(f.id); });
    } else if (f.art === 'zahl') {
      var inp = q('#sfIn');
      var pruefe = function () { // gültige Zahl oder null (mit Hinweis am Feld)
        var raw = inp.value.trim(), v, w = q('#sfWarn');
        // Meldung am Feld (GOV.UK Error message): echte Fehler in Fehlerfarbe und mit aria-invalid; „ungewöhnlich hoch“ nur als Hinweis
        var melde = function (txt, echt) { w.textContent = txt; w.hidden = false; w.classList.toggle('fehler', !!echt); inp.setAttribute('aria-describedby', 'sfWarn'); if (echt) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); inp.focus(); };
        if (raw === '') { melde(t(f.ziffern === 4 ? 'sf.warn.geb' : f.ziffern === 5 ? 'sf.warn.plz' : 'sf.warn.zahl'), true); return; }
        if (f.ziffern) {
          var d = raw.replace(/\D/g, '');
          var gut = d.length === f.ziffern && (f.ziffern !== 4 || (Number(d) >= 1900 && Number(d) <= new Date().getFullYear()));
          if (!gut) { melde(t(f.ziffern === 4 ? 'sf.warn.geb' : 'sf.warn.plz'), true); return; }
          v = f.ziffern === 4 ? Number(d) : d;
        } else {
          v = ctx.parse(raw);
          if (v === '' || !(v >= 0)) { melde(t('sf.warn.zahl'), true); return; }
          // Ungewöhnlich hoch (z. B. 45000 statt 450): einmal nachfragen; beim zweiten Tippen auf Weiter gilt die Zahl
          var grenze = f.id === 'vermoegen' || f.id === 'autoWert' ? 1000000 : 15000;
          if (v > grenze && warnOk !== f.id + ':' + v) { warnOk = f.id + ':' + v; melde(t('sf.warn.hoch', { v: ctx.euro(v) }), false); return; }
        }
        // Zusätzliche Plausibilitätshinweise (ctx.plausibel, Pflege-Variante): freundlich, einmal; beim zweiten „Weiter“ gilt die Eingabe
        var pl = ctx.plausibel ? ctx.plausibel(f, v, S()) : '';
        if (pl && warnOk !== 'p:' + f.id + ':' + v) { warnOk = 'p:' + f.id + ':' + v; melde(pl, false); return; }
        return { v: v };
      };
      var ok = function () { var r = pruefe(); if (r) { setze(f, r.v); weiter(f.id); } }, start = inp.value.trim(), zweimal = null;
      eingabe = function () { var raw = inp.value.trim(), r; if (raw === start) return true; r = raw === zweimal && inp.getAttribute('aria-invalid') === 'true' ? null : pruefe(); if (r) { setze(f, r.v); return true; } if (raw === zweimal) return true; zweimal = raw; return false; };
      q('#sfWeiter').addEventListener('click', ok);
      inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') ok(); });
      if (q('#sfSkip')) q('#sfSkip').addEventListener('click', function () { setze(f, f.skipWert != null ? f.skipWert : ''); weiter(f.id); });
    }
  }

  // Antwort ohne Inhalt: „Nein“, 0, leer, „Nichts davon“ oder die erste Auswahl mit leerem Wert („keine“, „nein“)
  function leer(f, s) {
    if (f.art === 'mehr') return !felder(f, s).some(function (x) { return feldWert(f, s, x[0]); });
    var v = s[f.id];
    if (f.id === 'adults' || f.id === 'plzOrt') return false;
    return v === '' || v == null || v === false || v === 0 || v === '0';
  }
  function renderUebersicht() {
    var kurzUeb = !!ctx.angabenKurz; eingabe = null;
    var s = S(), l = liste().filter(function (f) { return !nurB || f.b === nurB; }), h = kopf(davor(), '') +
      '<h2 class="es-q" id="sfFrage" tabindex="-1">' + esc(t('sf.ueb.h')) + '</h2>' + (kurzUeb ? '' : '<p class="es-h">' + esc(t('sf.ueb.t')) + '</p>');
    var bereiche = [];
    l.forEach(function (f) { if (bereiche.indexOf(f.b) < 0) bereiche.push(f.b); });
    // Je Abschnitt eine Karte; Antworten mit „Nein“, 0 oder ohne Angabe zusammen zugeklappt (UX-Audit A, Aufgabe 6), „ändern“ bleibt je Zeile
    var zeile = function (f) {
      var wer = f.wer && f.wer(s) ? f.wer(s) + ': ' : '';
      return '<div class="sf-zeile"><dt>' + esc(wer + t(wert(f, s, f.q))) + '</dt><dd' + (f.deutsch ? ' lang="de"' : '') + '>' + esc(ja[f.id] ? anzeigeWert(f, s) : t('sf.offen')) + '</dd><dd class="sf-aendern">' +
        knopf('linkbtn', esc(t(ja[f.id] ? 'sf.aendern' : 'sf.beantworten')) + '<span class="vh"> ' + esc(t(wert(f, s, f.q))) + '</span>', ' data-aendern="' + esc(f.id) + '"') + '</dd></div>';
    };
    var karten = '';
    bereiche.forEach(function (b) {
      var fs = l.filter(function (f) { return f.b === b; });
      var rest = fs.filter(function (f) { return !nurB && ja[f.id] && leer(f, s); }), haupt = fs.filter(function (f) { return rest.indexOf(f) < 0; });
      karten += '<section class="sf-ueb-karte"><h3 class="sf-ueb-b">' + esc(t('sf.b.' + b)) + '</h3>' + (haupt.length ? '<dl class="sf-ueb">' + haupt.map(zeile).join('') + '</dl>' : '') +
        (rest.length ? '<details class="mehr sf-ueb-rest"><summary>' + esc(t('sf.ueb.rest', { n: rest.length })) + '</summary><dl class="sf-ueb">' + rest.map(zeile).join('') + '</dl></details>' : '') + '</section>';
    });
    var weiter = '<div class="es-nav1">' + knopf('es-btn es-weiter', esc(t(nurB ? 'sf.weiter' : 'sf.zumErgebnis')), ' id="sfErgebnis"') + '</div>';
    if (kurzUeb) {
      // SoLo Pflege & Rente (Bedienungsprüfung 05.12.2026, Fund 7: 280 Wörter vor dem Ergebnis): je Abschnitt eine Zeile mit den Antworten,
      // die etwas angeben (ohne „Nein“, 0 und leere Antworten), dann „Ergebnis zeigen“. Alle Fragen mit „ändern“ zugeklappt unter „Antworten ändern“.
      var kurzZeilen = bereiche.map(function (b) {
        // Mit kurzer Beschriftung, wo die Antwort allein nichts sagt („Geburtsjahr: 1950“, „Miete: 520 €“; ctx.kurzLabel, Verkaufsreife-Prüfung Pflege 05.12.2026)
        var w = l.filter(function (f) { return f.b === b && ja[f.id] && !leer(f, s) && s[f.id] !== 'nein'; }).map(function (f) {
          var v = anzeigeWert(f, s); if (!v) return '';
          var lab = ctx.kurzLabel ? ctx.kurzLabel(f) : '';
          return lab ? lab + ': ' + v : v;
        }).filter(Boolean);
        return w.length ? '<li><b>' + esc(t('sf.b.' + b)) + ':</b> ' + esc(w.join(' · ')) + '</li>' : '';
      }).join('');
      var rtl = document.documentElement.getAttribute('dir') === 'rtl';
      h += (kurzZeilen ? '<ul class="sf-ueb-kurz">' + kurzZeilen + '</ul>' : '') + weiter +
        '<details class="mehr sf-ueb-alle"><summary>' + esc(t('sux.ueb.aendern')) + (rtl ? '' : '<span aria-hidden="true"> ›</span>') + '</summary>' + karten + '</details>';
    } else h += karten + weiter;
    box.innerHTML = h;
    var zb = box.querySelector('#sfZurueck'); if (zb) zb.addEventListener('click', zurueck);
    box.querySelectorAll('[data-aendern]').forEach(function (b) { b.addEventListener('click', function () { if (nurB) { spurDa(); spur.push(hier()); } else spur = ['uebersicht']; uebY = window.scrollY || 0; geheZu(b.getAttribute('data-aendern')); }); });
    box.querySelector('#sfErgebnis').addEventListener('click', function () { if (nurB) abschnittWeiter(); else { spur = []; geheZu('ergebnis'); } });
  }

  function renderErgebnis() {
    box.innerHTML = '<div class="pa-kopf sf-kopf"><div class="pa-zeile nav-kopf">' + zurKnopf() + '</div></div>';
    box.querySelector('#sfZurueck').addEventListener('click', zurueck);
  }
  // Erstes Ergebnis nach dem kurzen Kern: „Genauer rechnen“ stellt die übrigen Fragen (die Karten zeigen ohne sie schon die vorsichtige Seite). Der Kasten steht unter
  // den Listen (#ergGenau, src/app.js kartenHtml). Kann eine offene Frage die Einstufung einer Hilfe ändern, steht der Satz auch oben (#genauOben, 28.12.2026)
  function genauZeigen() {
    var z = document.getElementById('ergGenau'), o = document.getElementById('genauOben'), ot = kurz && weg === 'schritt' && pos === 'ergebnis' ? offeneTief() : [];
    var satz = esc(ot.length === 1 ? t('sf.genau.t1') : t('sf.genau.t', { n: ot.length })), schon = document.getElementById('naechstUnterhalt');
    // Steht der offene Unterhalt schon im Kasten „Nächster Schritt“, nennt ihn die Zeile oben nicht noch einmal
    var rest = schon ? ot.filter(function (f) { return f.id !== 'unterhalt'; }) : ot, oben = rest.length > 0 && unsicher(rest);
    var los = function () { tief = true; var f = offeneTief()[0]; spur = f ? ['ergebnis'] : []; geheZu(f ? f.id : 'ergebnis'); };
    if (z) {
      z.hidden = !ot.length; z.innerHTML = ot.length ? '<div class="sf-genau"><p>' + satz + '</p>' + knopf('btn ghost', esc(t('sf.genau.btn')), ' id="sfGenau"') + '</div>' : '';
      if (ot.length) z.querySelector('#sfGenau').addEventListener('click', los);
    }
    if (o) {
      o.hidden = !oben; o.innerHTML = oben ? satz + ' ' + knopf('linkbtn', esc(t('sf.genau.btn')), ' id="sfGenauOben"') : '';
      if (oben) o.querySelector('#sfGenauOben').addEventListener('click', los);
    }
  }
  // Ändert eine Antwort auf eine der offenen Fragen die Stufe einer Hilfe oder den voraussichtlichen Weg?
  function unsicher(fragen) {
    if (!ctx.bewerte) return false;
    var s = S(), st = JSON.stringify(s), stufen = function (x) { var e = ctx.bewerte(x); return JSON.stringify([e.results.map(function (r) { return [r.id, r.level]; }), e.wege && e.wege.lage]); };
    try { var basis = stufen(s); return fragen.some(function (f) { return opts(f, s).some(function (a) { var c = JSON.parse(st); c[f.id] = a[0]; return stufen(c) !== basis; }); }); } catch (e) { return false; }
  }

  // Zeichnen und Klassen an der App setzen: sf-an = Formular ausblenden, sf-erg = Ergebnis zeigen
  function render(fokus) {
    if (!box) return;
    var app = ctx.app(), kurz = ctx.kurzAn && ctx.kurzAn();
    var wahl = !weg, schritt = weg === 'schritt';
    app.classList.toggle('sf-an', !kurz && (wahl || schritt));
    app.classList.toggle('sf-erg', !kurz && schritt && pos === 'ergebnis');
    app.classList.remove('sf-frage'); // auf einer Frageseite (unten gesetzt): Übersetzungshinweis ausblenden (src/template.html)
    box.hidden = !!kurz;
    if (kurz) return;
    if (!ctx.begonnen() && !geladenJa) { ja = {}; if (pos === 'uebersicht' || pos === 'ergebnis') pos = ''; }
    else if (!Object.keys(ja).length) liste().forEach(function (f) { ja[f.id] = true; }); // Angaben aus dem Formular (oder Beispiel): alle gezeigten Fragen gelten als beantwortet
    if (wahl) renderWahl();
    else if (!schritt) {
      box.innerHTML = ''; leisteEinsetzen(); genauZeigen();
      if (ctx.nachRender) ctx.nachRender();
      if (fokus) { var fk = ctx.formKopf(); if (fk) { fk.setAttribute('tabindex', '-1'); fk.focus({ preventScroll: true }); } }
      return;
    } else {
      if (pos !== 'uebersicht' && pos !== 'ergebnis') { var f = fr(pos); if (!f || !aktiv(f, S())) pos = ''; }
      if (!pos) spur = null; if (!pos) pos = ersteOffene() || (kurz ? 'ergebnis' : 'uebersicht');
      if (pos === 'uebersicht') renderUebersicht();
      else if (pos === 'ergebnis') renderErgebnis();
      else renderFrage(fr(pos));
      app.classList.toggle('sf-frage', (pos !== 'uebersicht' || !!nurB) && pos !== 'ergebnis');
    }
    leisteEinsetzen(); genauZeigen();
    // Frageseite: oben nur „Zurück“ und Fortschritt (UX-Audit A, Aufgabe 1). Wegwahl, Kurzer Check und „Angaben löschen“ stehen auf
    // der Startwahl, in „Deine Angaben“ und im Ergebnis; auf der Frage bleibt die Leiste im Dokument, aber verborgen.
    // Ergebnis (UX-Benchmark 1.12.2026, Nr. 3): keine Werkzeugleiste über dem Ergebnis; sie steht eine Seite zurück in „Deine Angaben“
    var lei = box.querySelector('#sfLeiste'); if (lei) lei.hidden = schritt && pos !== 'uebersicht' && !(pos === 'ergebnis' && ctx.leisteZu);
    if (fokus) {
      try { window.scrollTo(0, 0); } catch (e) {}
      var z = pos === 'ergebnis' && schritt ? ctx.ergebnisKopf() : box.querySelector('#sfFrage');
      if (z) { z.setAttribute('tabindex', '-1'); z.focus({ preventScroll: true }); }
    }
    if (ctx.nachRender) ctx.nachRender();
  }

  function setzeWeg(w, fokus) {
    wegFrei = false; nurB = ''; spur = null;
    weg = w === 'schritt' || w === 'alles' ? w : ''; zurErg = ruht = null;
    if (ctx.wegSpeichern) ctx.wegSpeichern(weg);
    render(false);
    if (fokus) {
      try { window.scrollTo(0, 0); } catch (e) {}
      var z = weg === 'alles' ? ctx.formKopf() : (pos === 'ergebnis' ? ctx.ergebnisKopf() : box.querySelector('#sfFrage'));
      if (z) { z.setAttribute('tabindex', '-1'); z.focus({ preventScroll: true }); }
    }
  }

  return {
    FRAGEN: FRAGEN,
    // ctx: t, state, begonnen(), geaendert(id), speichern(), app(), formKopf(), ergebnisKopf(), euro(v), parse(s), roman(n), plz(p), plzDa(), laender(), kurzAn(), wegSpeichern(w)
    // c.fragen(liste): eigene Fragenliste einer App-Variante (z. B. kürzerer Pfad in „SoLo Pflege“); ohne c.fragen gilt FRAGEN unverändert
    init: function (c, el) {
      ctx = c; box = el; if (c.verzoegerung != null) VERZ = c.verzoegerung;
      if (typeof c.fragen === 'function') FRAGEN = c.fragen(FRAGEN.slice());
      else if (c.kurz) { kurz = true; FRAGEN = kurzFragen(FRAGEN.slice()); }
    },
    // gespeicherte Wahl des Weges (pro Gerät); ohne Wahl: im Beratungsmodus gleich „Alles auf einer Seite“
    // Kurzer Kern: ohne Wahl gleich die erste Frage („Los geht's“ startet Frage 1, Benchmark Nr. 8); Beratungsmodus: Alles auf einer Seite
    wegLaden: function (w, beratung) { wegFrei = !(w === 'schritt' || w === 'alles'); weg = !wegFrei ? w : (beratung ? 'alles' : kurz ? 'schritt' : ''); render(false); },
    wegFrei: function () { return wegFrei; }, // keine eigene Wahl gespeichert (dann folgt der Weg dem Beratungsmodus)
    weg: function () { return weg; },
    setzeWeg: setzeWeg,
    zeigen: function (fokus) { render(!!fokus); },
    render: function () { render(false); },
    // Stand des Ablaufs (im Vorgang gespeichert, in lotse.state als Feld sf)
    // k: Haken der Sammelfrage, t: „Genauer rechnen“ gewählt (alte Stände ohne k/t: Haken folgen aus den Angaben)
    stand: function () { var o = { pos: pos, ja: Object.keys(ja).filter(function (k) { return ja[k]; }) }; if (kurz) { var kk = Object.keys(km).filter(function (k) { return km[k]; }); if (kk.length) o.k = kk; if (tief) o.t = 1; } return o; },
    plzNeu: function () { ['plzPick', 'plzOrt', 'mietstufe', 'bundesland'].forEach(function (k) { delete ja[k]; }); }, // andere Postleitzahl (Formular, Übernahme aus einem Antrag): Ort und Stufe neu fragen
    beantworten: function (ids) { ids.forEach(function (k) { if (fr(k)) ja[k] = true; }); }, // Angaben aus einem Antrag übernommen (src/akte-check-app.js): nur diese Fragen gelten als beantwortet
    laden: function (d) {
      ja = {}; spur = null; nachgeholt = {}; geladenJa = false; pos = ''; nurB = ''; eingabe = null; warnOk = ''; km = {}; tief = false; zurErg = ruht = null;
      if (d && typeof d === 'object') {
        if (Array.isArray(d.k)) d.k.forEach(function (k) { if (typeof k === 'string' && MERK[k]) km[k] = true; });
        tief = d.t === 1;
        if (Array.isArray(d.ja)) d.ja.forEach(function (k) { if (typeof k === 'string' && fr(k)) ja[k] = true; });
        geladenJa = Object.keys(ja).length > 0;
        if (typeof d.pos === 'string' && (d.pos === 'uebersicht' || d.pos === 'ergebnis' || fr(d.pos))) pos = d.pos;
      }
      render(false);
    },
    // Tiefe für die Navigation (src/navigation.js): 0 auf der ersten Frage, je Frage eins mehr, Übersicht und Ergebnis danach
    tiefe: function () {
      if (weg !== 'schritt' || (ctx.kurzAn && ctx.kurzAn()) || !box || !box.querySelector('#sfZurueck')) return 0;
      var l = liste().map(function (f) { return f.id; });
      if (pos === 'uebersicht') return l.length + 1;
      if (pos === 'ergebnis') return l.length + 2;
      return Math.max(1, l.indexOf(pos));
    },
    pos: function () { return pos; },
    darfWeg: function () { return pos === 'uebersicht' || pos === 'ergebnis' || darfWeg(); }, // vor einem Wechsel über die Leiste: getippte Zahl übernehmen oder mit Hinweis bleiben
    offen: function () { return !!ersteOffene(); }, // noch eine Frage offen?
    // PC-Ansicht (src/pc-ansicht.js): Abschnitte mit Stand; text = gegebene Antworten ohne „Nein“, 0 und Leeres
    bereiche: function () {
      if (weg !== 'schritt' || (ctx.kurzAn && ctx.kurzAn())) return []; var s = S(), aus = [], f0 = fr(pos);
      liste().forEach(function (f) { var x = aus.filter(function (y) { return y.b === f.b; })[0]; if (!x) aus.push(x = { b: f.b, titel: t('sf.b.' + f.b), ziel: f.id, offen: 0, werte: [] }); if (!ja[f.id]) x.offen++; else if (!leer(f, s) && s[f.id] !== 'nein') { var v = kurzWert(f, s); if (v) x.werte.push(v); } });
      return aus.map(function (x) { return { b: x.b, titel: x.titel, ziel: x.ziel, stand: (nurB || (f0 && f0.b)) === x.b ? 'jetzt' : x.offen ? 'offen' : 'fertig', text: x.offen ? '' : x.werte.slice(0, 2).join(' · ') }; });
    },
    aendern: function (id) { if (!fr(id) || !darfWeg()) return; 
      spurDa(); if (nurB) { var i = spur.indexOf('abschnitt/' + nurB); if (pos !== 'uebersicht' && i >= 0) spur.length = i; } else if (fr(pos)) merke(pos); else spur = [pos]; // zurück zur Seite, von der man kam
      nurB = fr(id).b; geheZu('uebersicht');
    },
    uebersicht: function () { if (!darfWeg()) return; nurB = ''; spur = []; geheZu('uebersicht'); },
    // „Jetzt angeben“ im Ergebnis: springt zur ersten gezeigten, noch offenen Frage aus ids (Reihenfolge wie im Ablauf), fragt die übrigen
    // offenen davon nacheinander und kehrt danach zum Ergebnis zurück (zurueck() danach, z. B. Karte zeigen). false: keine passende Frage.
    angeben: function (ids, offen, zurueck) {
      if (weg !== 'schritt' || (ctx.kurzAn && ctx.kurzAn())) return false;
      // Postleitzahl: den Ort (und die Mietenstufe) gleich mit abfragen, wenn sie dadurch offen sind
      var mit = ids.indexOf('plz') >= 0 ? ['plzOrt', 'plzPick', 'mietstufe', 'bundesland'] : [], o0 = offen || function () { return true; };
      zurErg = { ids: ids.concat(mit), offen: function (id, s) { return ids.indexOf(id) < 0 ? !ja[id] : o0(id, s); }, zurueck: zurueck };
      var ziel = angebenNaechste('') || (liste().filter(function (f) { return ids.indexOf(f.id) >= 0; })[0] || {}).id;
      if (!ziel) { zurErg = null; return false; }
      if (fr(pos)) merke(pos); else spur = [pos === 'uebersicht' ? hier() : 'ergebnis']; geheZu(ziel); return true;
    },
    kannAngeben: function (ids) { return weg === 'schritt' && !(ctx.kurzAn && ctx.kurzAn()) && liste().some(function (f) { return ids.indexOf(f.id) >= 0; }); },
    kurz: function () { return kurz; }, genauZeigen: function () { if (ctx) genauZeigen(); },
    // Zurück-Taste (Android): einen Schritt zurück; false, wenn es im Ablauf nichts zurückzugehen gibt
    zurueck: function () {
      if (weg !== 'schritt' || (ctx.kurzAn && ctx.kurzAn())) return false;
      var b = box && box.querySelector('#sfZurueck'); if (!b) return false;
      b.click(); return true;
    }
  };
})();
if (typeof module !== 'undefined') module.exports = Schritte;
