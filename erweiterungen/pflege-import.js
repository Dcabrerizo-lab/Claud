// Text aus einem Pflegegutachten lesen (Erweiterung, nicht Teil der App 1.2.0)
// Eingabe: Text aus der Texterkennung (Foto/Scan) oder aus einem PDF. Gesucht wird je Kriterium der Name aus Anlage 1
// und die danach folgende Bewertung. Alles Erkannte ist nur ein Vorschlag: Der Nutzer bestätigt jede Zahl, bevor gerechnet wird.
// Robust gegen Texterkennung und PDF-Spalten (Muster: Formulargutachten der BRi, md-nord.de, abgerufen 21.11.2026; in der Fassung vom 26.08.2026 Kap. 7.2, bis 30.09.2026 Kap. 6.2,
// Kriteriennummern unverändert, md-bund.de, Abruf 03.12.2026):
// Umlaute fehlen oft („selbstandig“), Namen sind mit der Kriteriennummer dazwischen umbrochen („Sitzpo- / 4.1.2 / sition“),
// statt des Worts steht nur der Punktwert in der Spalte. Dann zählt die Nummer „4.<Modul>.<Kriterium>“ und genau ein Punktwert.
const PflegeImport = (function () {
  'use strict';
  const norm = (s) => String(s || '')
    .replace(/­/g, '') // weiches Trennzeichen
    .replace(/-[ \t]*\r?\n\s*(?=[a-zäöüß])/g, '') // Silbentrennung am Zeilenende (nur wenn ein Wortteil folgt)
    .replace(/[„“”"]/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase()
    // Texterkennung verliert Umlaute; neue Schreibung „selbstständig“ wie „selbständig“
    .replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ß/g, 'ss')
    .replace(/selbstst/g, 'selbst')
    // Texterkennung: „Überwiegeng“, „UNnselbständig“
    .replace(/\buberwie[a-z]*/g, 'uberwiegend').replace(/\bun+selbst/g, 'unselbst')
    // verstümmeltes „überwiegend“ direkt vor „(un)selbständig“ („Twiegend Selbständig“, „äegend UNnselbständig“)
    .replace(/\b[a-z]*(?:wieg|iegen|egend)[a-z]*(?=\s+(?:un)?selbst)/g, 'uberwiegend');
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // Namen tolerant: Leerraum flexibel, Klammerzusätze optional
  const muster = (name) => esc(norm(name).replace(/\s*\(.*?\)\s*/g, ' ').trim()).replace(/\\? /g, '\\s*');
  // Nächste Kriteriennummer („1.2“, „4.1.2“, „F 4.1.2“): dort endet die Bewertung des vorigen Kriteriums
  const NAECHSTE = /(?:^|[\s(])(?:k?f\s?)?(?:4\.)?[1-6]\.\d{1,2}(?=[\s.,;)]|$)/;
  // Verweis statt Bewertung: „… entweder unter 4.3.2 oder …“, „entfällt (4.4.13 entfällt)“
  const VERWEIS = /\(\s*(?:k?f\s?)?4\.[1-6]\.\d|\b(?:unter|siehe|vgl\.?)\s+(?:k?f\s?)?4\.[1-6]/;
  const SEITE = /seite \d+ von \d+/g;

  // Alle Stufen-Wörter eines Textstücks, längste zuerst gesucht. nein: „nicht“ oder „kein“ direkt davor
  function stufenWoerter(t, k, Pflege) {
    const liste = Pflege.SKALA[k.s].stufen.map((s, i) => ({ s: norm(s).replace(/\s*\(.*?\)\s*/g, ' ').trim(), i })).sort((a, b) => b.s.length - a.s.length);
    const stufen = new Set(); let nein = false, rest = t;
    const nimm = (re, i) => { rest = rest.replace(re, (ganz, vor) => { if (/\b(?:nicht|kein(?:e|er|en)?)\s*$/.test(vor || '')) nein = true; stufen.add(i); return (vor || '') + '#'; }); };
    const VOR = '((?:^|[^a-z])(?:(?:nicht|kein(?:e|er|en)?)\\s+)?)'; // ohne Lookbehind (Safari erst ab 16.4)
    for (const x of liste) nimm(new RegExp(VOR + esc(x.s), 'g'), x.i);
    if (k.s === 'sel') for (const [r, i] of [['uberw\\.?\\s*unselbst', 2], ['uberw\\.?\\s*selbst', 1], ['unselbst', 3], ['selbst', 0]]) nimm(new RegExp(VOR + r, 'g'), i);
    return { stufen: [...stufen], nein };
  }
  // Kästchen zwischen den Stufen-Wörtern („☐ selbständig ☐ überwiegend selbständig ☒ …“, auch [x], (x) und O/X; Prüfrunde 8 F8).
  // undefined: keine Kästchen im Text; null: nicht eindeutig; sonst die Stufe am einzigen Kreuz.
  function ausKaestchenText(nach, k, Pflege) {
    let t = nach.replace(/\[\s*([x✓✔]?)\s*\]/g, (a, x) => (x ? ' ☒ ' : ' ☐ ')).replace(/\(\s*(x?)\s*\)/g, (a, x) => (x ? ' ☒ ' : ' ☐ '));
    if ((t.match(/(?:^|\s)[o0](?=\s+[a-z])/g) || []).length && (t.match(/(?:^|\s)x(?=\s+[a-z])/g) || []).length) t = t.replace(/(^|\s)[o0](?=\s+[a-z])/g, '$1☐').replace(/(^|\s)x(?=\s+[a-z])/g, '$1☒');
    const teile = t.split(BOXZ);
    if (teile.length < 3) return undefined;
    const boxen = [], texte = [teile[0]];
    for (let i = 1; i < teile.length; i += 2) { boxen.push(AN.includes(teile[i])); texte.push(teile[i + 1] || ''); }
    const w = texte.map((x) => stufenWoerter(x.replace(/\([^)]*\)?/g, ' ').replace(/\bnicht taglich\b/g, ' '), k, Pflege).stufen);
    if (!w.some((x) => x.length)) return boxen.length > 1 ? null : undefined;
    // Wort nach dem Kästchen oder Wort vor dem Kästchen; jedes Kästchen braucht genau eine eigene Stufe
    const worte = !w[0].length ? w.slice(1) : !w[w.length - 1].length ? w.slice(0, -1) : null;
    if (boxen.length === 1 && boxen[0] && !w[0].length && w[1].length === 1) return w[1][0]; // nur die angekreuzte Stufe gelesen
    if (!worte || boxen.length < 2 || boxen.filter(Boolean).length !== 1 || worte.some((x) => x.length !== 1) || new Set(worte.map((x) => x[0])).size !== worte.length) return null;
    return worte[boxen.indexOf(true)][0];
  }
  function stufeIn(nach, k, Pflege) {
    // Erläuterungen in Klammern sind keine Bewertung („häufig (… nicht täglich)“: „täglich“ zählt nicht)
    const kreuz = ausKaestchenText(nach, k, Pflege);
    if (kreuz !== undefined) return kreuz;
    nach = nach.replace(/\([^)]*\)?/g, ' ').replace(/\bnicht taglich\b/g, ' ');
    // Stehen mehrere verschiedene Stufen da oder ist die Stufe verneint („nicht selbständig möglich“), ist es keine Bewertung: nie die erste nehmen
    // (Prüfrunde 8 F8, 19.12.2026, Fehlerart „Formular mit allen Stufen gelesen als selbständig“). Test [pf-r8]
    // Freitext nach der Bewertung („überwiegend selbständig. Dreht sich selbständig, …“): es zählt der erste Satz, wenn er genau eine Stufe nennt
    const satz1 = nach.split(/[.;](?:\s|$)/)[0]; if (satz1 !== nach) { const e = stufenWoerter(satz1, k, Pflege); if (!e.nein && e.stufen.length === 1) nach = satz1; }
    const alle = stufenWoerter(nach, k, Pflege);
    if (alle.nein || alle.stufen.length > 1) return null;
    // Mehrere einzelne Ziffern („0 1 2 3“): leere Formularzeile, die Wörter danach gehören zur nächsten Spaltenüberschrift
    const z = [...new Set((nach.match(/(?:^|\s)\d(?=\s|$)/g) || []).map((x) => +x.trim()))];
    if (z.length > 1) return null;
    // längste Stufenbezeichnung zuerst (sonst passt „selbständig“ auch in „überwiegend selbständig“)
    const sk = Pflege.SKALA[k.s].stufen.map((s, i) => ({ s: norm(s).replace(/\s*\(.*?\)\s*/g, ' ').trim(), i })).sort((a, b) => b.s.length - a.s.length);
    let best = null;
    for (const x of sk) {
      // nur ganze Wörter: „selbständig“ nicht in einem verstümmelten „…unselbständig“ finden
      const r = new RegExp('(?:^|[^a-z])' + esc(x.s)).exec(nach);
      const p = r ? r.index + r[0].length - x.s.length : -1;
      if (p >= 0 && (best == null || p < best.p || (p === best.p && x.s.length > best.len))) best = { p, i: x.i, len: x.s.length };
    }
    // Kurzformen in Gutachten: „überw. selbständig“, „überw. unselbständig“
    if (k.s === 'sel') {
      const kurz = [[/uberw\.?\s*unselbst/, 2], [/uberw\.?\s*selbst/, 1], [/\bunselbst/, 3], [/\bselbst/, 0]];
      for (const [r, i] of kurz) { const mm = r.exec(nach); if (mm && (best == null || mm.index < best.p)) best = { p: mm.index, i, len: mm[0].length }; }
    }
    if (best) return best.i;
    // Nur der Punktwert in der Spalte: genau eine einzelne Ziffer (ein leeres Formular zeigt alle Werte „0 1 2 3“ und bleibt leer)
    if (z.length !== 1) return null;
    const sk2 = Pflege.SKALA[k.s];
    const i = sk2.punkte.findIndex((p) => p * (k.faktor || 1) === z[0]);
    return i >= 0 ? i : null;
  }
  function fenster(t, ab) {
    let nach = t.slice(ab, ab + 160);
    if (VERWEIS.test(nach.slice(0, 60))) return '';
    const m = NAECHSTE.exec(nach);
    if (m) nach = nach.slice(0, m.index);
    // Spaltenköpfe, Erläuterungen und Summen danach gehören nicht mehr zum Kriterium
    const ende = /\b(?:versorgung|erlauterung|summe der einzelpunkte|gewichtete punkte|die fahigkeit ist|modul [1-6])\b/.exec(nach);
    if (ende) nach = nach.slice(0, ende.index);
    return nach;
  }

  // ---------------------------------------------------------------
  // Formulargutachten mit Kästchen (Muster eines ausgefüllten Formulars, 03.12.2026): je Kriterium eine Zeile
  // „4.1.1 Positionswechsel im Bett ☒ ☐ ☐ ☐“ unter der Spaltenzeile „0 1 2 3“ (Modul 3 Häufigkeiten: „0 1 3 5“).
  // Stufe = Spalte des einzigen Kreuzes. Kein Kreuz, mehrere Kreuze, andere Zahl von Kästchen, keine passende Spaltenzeile
  // oder Name passt nicht zur Nummer → nicht übernehmen (auch nicht aus dem übrigen Text raten). Modul 5 und 4.4.13 nie aus Kästchen.
  // Texterkennung: angekreuzt ☒ ☑ ⊠ ■ ▣ ✗ ✘ ✓ ✔ X x [x] (x), leer ☐ □ ▢ ◻ [ ] ( ).
  const AN = '☒☑⊠■▣✗✘✓✔', AUS = '☐□▢◻';
  const BOXZ = new RegExp('([' + AN + AUS + '])', 'g');
  const kompakt = (s) => norm(s).replace(/\s*\(.*?\)\s*/g, ' ').replace(/[^a-z]/g, '');
  const woerter = (s) => norm(s).replace(/\s*\(.*?\)\s*/g, ' ').split(/[^a-z]+/).filter((w) => w.length >= 5);
  // Name in der Zeile muss zur Nummer passen: ein langes Wort des amtlichen Namens steht darin oder umgekehrt („Fortbewegung … Wohnbereichs“, „Sich beschäftigen“)
  function nameOk(zeile, k) {
    const z = kompakt(zeile), n = kompakt(k.name);
    if (!z) return false;
    return woerter(k.name).some((w) => z.includes(w)) || woerter(zeile).some((w) => n.includes(w));
  }
  function kaestchen(text, Pflege) {
    const stufen = {}, unklar = new Set();
    let kopf = null, vorige = '';
    for (const roh of String(text || '').split(/\r?\n/)) {
      const zeile = roh.replace(/\[\s*([xX✓✔]?)\s*\]/g, (a, x) => (x ? ' ☒ ' : ' ☐ ')).replace(/\(\s*([xX]?)\s*\)/g, (a, x) => (x ? ' ☒ ' : ' ☐ ')).replace(BOXZ, ' $1 ');
      const tok = zeile.trim().split(/\s+/).filter(Boolean);
      // Spaltenzeile: endet mit genau vier einzelnen Ziffern, davor nur Wörter („Nr. Kriterium 0 1 2 3“)
      if (tok.length >= 4 && tok.slice(-4).every((x) => /^\d$/.test(x)) && !tok.slice(0, -4).some((x) => /\d/.test(x))) { kopf = tok.slice(-4).map(Number); vorige = roh; continue; }
      const m = /^(?:k?f\s?)?4\.([1-6])\.(\d{1,2})$/i.exec(tok[0] || '');
      if (!m) { vorige = roh; continue; }
      const k = Pflege.KRITERIEN.find((x) => x.id === m[1] + '.' + m[2]);
      let n = tok.length, kreuz = [];
      while (n > 1 && (AN.includes(tok[n - 1]) || AUS.includes(tok[n - 1]) || /^[xX]$/.test(tok[n - 1]))) n--;
      const boxen = tok.slice(n);
      if (!k || !boxen.length) { vorige = roh; continue; }
      boxen.forEach((b, i) => { if (!AUS.includes(b)) kreuz.push(i); });
      const name = tok.slice(1, n).join(' ');
      const sk = Pflege.SKALA[k.s];
      let i = null;
      if (k.s !== 'sonde' && boxen.length === sk.punkte.length && kreuz.length === 1 && kopf && (nameOk(name, k) || (!/[a-z]/i.test(name) && nameOk(vorige, k)))) {
        // Spalte → Stufe über die Punkte der Spaltenzeile (0 1 2 3 bzw. 0 1 3 5); jede Stufe genau einmal, sonst unklar
        const map = kopf.map((p) => sk.punkte.indexOf(p));
        if (map.every((x) => x >= 0) && new Set(map).size === map.length) i = map[kreuz[0]];
      }
      if (i == null || (stufen[k.id] != null && stufen[k.id] !== i)) { unklar.add(k.id); delete stufen[k.id]; } else if (!unklar.has(k.id)) stufen[k.id] = i;
      vorige = roh;
    }
    return { stufen, unklar };
  }

  // Summen und gewichtete Punkte, die das Gutachten selbst nennt („Summe der Einzelpunkte Modul 1: 5 Punkte“, „Gewichtete Punkte Modul 1: 2,50“).
  // Widersprüchliche Angaben zum selben Modul → keine Angabe.
  function angabenAus(t) {
    const a = {}, schlecht = new Set();
    const merke = (m, feld, wert) => { a[m] = a[m] || {}; if (a[m][feld] != null && a[m][feld] !== wert) schlecht.add(m + feld); a[m][feld] = wert; };
    let x;
    // Dezimalzeichen Komma oder Punkt („11.25“ darf nicht als 11 gelesen werden); danach keine weitere Ziffer
    const su = /summe der einzelpunkte (?:im |in )?modul ([1-6])\s*:?\s*(\d{1,2}(?:[.,]\d+)?)(?![.,]?\d)/g;
    while ((x = su.exec(t))) merke(x[1], 'summe', /[.,]/.test(x[2]) && !/[.,]0+$/.test(x[2]) ? NaN : parseInt(x[2], 10));
    const ge = /gewichtete punkte (?:im |in )?modul ([1-6])\s*:?\s*(\d{1,3}(?:[.,]\d{1,2})?)(?![.,]?\d)/g;
    while ((x = ge.exec(t))) merke(x[1], 'gewichtet', +x[2].replace(',', '.'));
    for (const s of schlecht) delete a[s[0]][s.slice(1)];
    return a;
  }
  // Höchste Summe je Modul nach Anlage 2 zu § 15 SGB XI (gesetze-im-internet.de/sgb_11/anlage_2.html, Abruf 03.12.2026)
  const MAX = { 1: 15, 2: 33, 3: 65, 4: 54, 5: 15, 6: 18 };
  // Gegenrechnung: Passen die gewichteten Punkte im Gutachten zur Summe, die das Gutachten selbst nennt? Nur eindeutige Fälle
  // (ganze Summe im gültigen Bereich, beide Angaben vorhanden). Ergebnis: [{ modul, summe, gutachten, anlage2 }]
  // Die Tabelle gilt auch für Kinder („Gewichtung der Summe der Einzelpunkte … analog der Beurteilung Erwachsener“, BRi vom 26.08.2026,
  // Kapitel 6; bei Kindern bis 18 Monate 20 Einzelpunkte für KF 4.4.0, Anlage 1 Ziffer 4.K). md-bund.de, Abruf 03.12.2026.
  // Kinder bis 18 Monate: welche Bereiche nicht bewertet werden, steht in den Begutachtungs-Richtlinien; Punktgrenzen § 15 Abs. 7 SGB XI
  // (https://www.gesetze-im-internet.de/sgb_11/__15.html, abgerufen 13.12.2026).
  // Lieber kein Hinweis als ein falscher (unabhängige Prüfung 03.12.2026):
  // 1. Der gewichtete Wert im Gutachten muss ein Wert aus der Tabelle des Moduls sein (sonst eher ein Lesefehler: „2 50“, „11“ statt „11,25“).
  // 2. Module 2 und 3 haben nur einen gemeinsamen Wert, den höheren (§ 15 Abs. 3 Satz 2 SGB XI). Manche Gutachten schreiben beim
  //    niedrigeren Modul 0 („entfällt“) oder bei beiden den gemeinsamen Wert. Das ist kein Fehler. Fehlt die Angabe zum anderen Modul,
  //    wird nur gemeldet, was in keinem Fall stimmen kann (mehr als 0, aber weniger als nach der Tabelle).
  // neu: true = Antrag ab 2027 (Anlage 2 neu), false = altes Recht, null = nicht bekannt: gemeldet wird nur, was nach beiden Fassungen nicht stimmt
  function gegenrechnung(angaben, Pflege, neu) {
    if (neu === null) { const n = gegenrechnung(angaben, Pflege, true); return gegenrechnung(angaben, Pflege, false).filter((x) => n.some((y) => y.modul === x.modul)); }
    const out = [], soll = {}, gleich = (x, y) => Math.abs(x - y) <= 0.001;
    for (const m of [1, 2, 3, 4, 5, 6]) {
      const a = angaben && angaben[m];
      if (!a || !Number.isInteger(a.summe) || !Number.isFinite(a.gewichtet) || a.summe < 0 || a.summe > MAX[m]) continue;
      soll[m] = Pflege.ANLAGE2[m].gew[Pflege.bereich(m, a.summe, neu)];
    }
    // Summe des anderen Moduls genügt für den gemeinsamen Wert der Module 2 und 3 (auch ohne dessen gewichtete Angabe)
    const sollNurSumme = (m) => { const a = angaben && angaben[m]; return a && Number.isInteger(a.summe) && a.summe >= 0 && a.summe <= MAX[m] ? Pflege.ANLAGE2[m].gew[Pflege.bereich(m, a.summe, neu)] : null; };
    for (const m of [1, 2, 3, 4, 5, 6]) {
      if (soll[m] == null) continue;
      const g = angaben[m].gewichtet;
      if (gleich(soll[m], g) || !Pflege.ANLAGE2[m].gew.some((w) => gleich(w, g))) continue;
      if (m === 2 || m === 3) {
        const o = sollNurSumme(m === 2 ? 3 : 2);
        if (g > soll[m] && (o == null || gleich(o, g))) continue; // gemeinsamer Wert aus dem anderen Modul
        if (gleich(g, 0) && (o == null || o >= soll[m] - 0.001)) continue; // „entfällt“, das andere Modul zählt
      }
      out.push({ modul: m, summe: angaben[m].summe, gutachten: g, anlage2: soll[m] });
    }
    return out;
  }

  // ---------------------------------------------------------------
  // Modul 5 (Umgang mit Krankheit und Therapie): keine Stufen, sondern Häufigkeiten je Maßnahme (Anlage 1 zu § 15 SGB XI, Ziffer 5;
  // gesetze-im-internet.de/sgb_11/anlage_1.html, Abruf 05.12.2026). Bis 05.12.2026 las der Import Modul 5 gar nicht: Das Ergebnis rechnete
  // dann still mit 0 Punkten für diesen Bereich (Verkaufsprüfung Pflege 05.12.2026, Fund 2: 40 statt 45 Punkte).
  // Gelesen wird nur eine Zeile „4.5.<Nr> <Name> … <Zahl>x täglich|wöchentlich|monatlich“ (auch „2-mal pro Woche“), deren Name zur Nummer passt.
  // Alles andere bleibt offen: Zeile mit Zahlen, aber ohne lesbare Häufigkeit, anderer Name, zwei verschiedene Lesarten → „unklar“.
  // Die App fragt dann nach und zeigt kein Ergebnis, bis Bereich 5 bestätigt ist (erweiterungen/vorschau.js, pfSperre).
  const M5_HAEUFIG = /(\d{1,2})\s*(?:x|×|-?\s?mal)\s*(?:pro\s|je\s|am\s|in der\s|im\s)?(tag(?:lich)?|woche(?:ntlich)?|monat(?:lich)?)(?![a-z])/g;
  const M5_NAECHSTE = /(?:^|[\s(])(?:k?f\s?)?4\.[1-6]\.(?:\d{1,2}|k)(?=[\s.,;:)]|$)/;
  const M5_WORT = /\b(?:taglich|wochentlich|monatlich|tgl|[a-z]+mal)\b|\b(?:pro|je|am|im|in der) (?:tag|woche|monat)\b/;
  const M5_ZWEIFEL = /=|\b(?:nicht|kein|keine|fruher|bisher|vorher|zuvor|bis|ca|circa|etwa|ungefahr|maximal|max|hochstens|mindestens|bedarf|gelegentlich|selten|oder|statt|sondern|alle|jeden|selbstandig|entfallt)\b/;
  function modul5Aus(t, Pflege) {
    const werte = {}, gefunden = [], unklar = new Set();
    const alle = (Pflege.M5A || []).concat(Pflege.M5B || [], Pflege.M5C || []);
    const nr = /(?:^|\s)(?:k?f\s?)?4\.5\.(\d{1,2}|k)(?=\s)/g;
    let m;
    while ((m = nr.exec(t))) {
      const id = '5.' + m[1].toUpperCase();
      let nach = t.slice(m.index + m[0].length, m.index + m[0].length + 260).replace(SEITE, ' ');
      // Ende der Zeile: nur die nächste Nummer „4.x.y“ (nicht „2.5 mg“: Das bliebe sonst als abgeschnittener Rest ungeprüft; Zweitprüfung 05.12.2026)
      const n2 = M5_NAECHSTE.exec(nach); if (n2) nach = nach.slice(0, n2.index);
      const ende = /\b(?:umrechnung|erlauterung|summe der|gewichtete punkte|modul [1-6])\b/.exec(nach); if (ende) nach = nach.slice(0, ende.index);
      // 5.16 (Diät, Verhaltensvorschriften) hat Stufen und wird nicht gelesen: Im leeren Formular stehen dort alle Stufen nebeneinander.
      // Die App lässt Bereich 5 deshalb immer bestätigen, außer die Punkte des Gutachtens für Modul 5 passen zu den gelesenen Zeilen.
      if (id === '5.16') continue;
      const k = alle.find((x) => x[0] === id);
      const ohneKlammer = nach.replace(/\([^)]*\)?/g, ' ');
      const h = {}; let doppelt = false, x;
      M5_HAEUFIG.lastIndex = 0;
      // Dieselbe Einheit zweimal („1x monatlich Hausarzt, 1x monatlich Neurologe“): nicht eine davon nehmen, sondern offen lassen
      while ((x = M5_HAEUFIG.exec(ohneKlammer))) { const e = x[2][0] === 't' ? 'tag' : x[2][0] === 'w' ? 'woche' : 'monat'; if (h[e] != null) doppelt = true; h[e] = +x[1]; }
      const hat = Object.keys(h).length > 0;
      // leere Zeile des Formulars: keine Hilfe eingetragen. Aber „zweimal täglich“ (Zahlwort) ist eine Angabe, die SoLo nicht lesen kann → offen
      if (!hat && !/\d/.test(ohneKlammer) && !M5_WORT.test(ohneKlammer)) continue;
      // Im Zweifel leer (Zweitprüfung 05.12.2026): Bleibt neben den gelesenen Häufigkeiten noch eine Ziffer übrig („1,5x“, „1-2x“, „1 bis 2x“,
      // „7x / Woche“, „seit 6 Monaten“, „500 mg“) oder schränkt ein Wort die Angabe ein („nicht mehr“, „früher“, „bis zu“, „ca.“, „bei Bedarf“,
      // „selbständig“, „entfällt“, „=“ als Umrechnung), wird die Zeile nicht übernommen.
      const rest = ohneKlammer.replace(M5_HAEUFIG, ' ');
      const zweifel = /\d/.test(rest) || M5_ZWEIFEL.test(ohneKlammer);
      // 5.12 kennt „täglich“ nur als Häkchen, 5.13 bis 5.15 und 5.K nur pro Woche und pro Monat
      const c = (Pflege.M5C || []).some((z) => z[0] === id);
      const passt = k && nameOk(nach, { name: k[1] }) && hat && !doppelt && !zweifel && !(c && h.tag != null && (id !== '5.12' || h.tag !== 1)) && Object.values(h).every((v) => v > 0);
      const wert = passt ? (id === '5.12' && h.tag ? { taeglich: true, woche: h.woche, monat: h.monat } : h) : null;
      if (!wert || (werte[id] && JSON.stringify(werte[id]) !== JSON.stringify(wert))) { unklar.add(id); continue; }
      if (!werte[id]) { werte[id] = wert; gefunden.push(id); }
    }
    for (const id of unklar) { delete werte[id]; const i = gefunden.indexOf(id); if (i >= 0) gefunden.splice(i, 1); }
    return { werte, gefunden, unklar: [...unklar] };
  }
  // Gesamtpunkte, die das Gutachten oder der Bescheid selbst nennt („Gesamtpunktzahl … 38,75 Punkte“, „erreichen Sie 10,00 Gesamtpunkte“).
  // Nicht die Grenzen („ab 12,5 Gesamtpunkten“). Mehrere verschiedene Werte → keine Angabe.
  function gesamtAus(t) {
    const w = new Set(); let x;
    const a = /(?:gesamtpunkt(?:zahl|wert)|summe der gewichteten punkte)\b[^0-9§]{0,70}?(\d{1,3}(?:[.,]\d{1,2})?)(?![.,]?\d)(?!\s*(?:bis|und mehr|oder mehr|-\s*\d))/g;
    while ((x = a.exec(t))) { if (!/\b(?:ab|bis|unter|von|mindestens)\s*$/.test(t.slice(Math.max(0, x.index + x[0].length - x[1].length - 14), x.index + x[0].length - x[1].length))) w.add(+x[1].replace(',', '.')); }
    const b = /(\d{1,3}(?:[.,]\d{1,2})?)\s*gesamtpunkte/g;
    while ((x = b.exec(t))) { if (!/\b(?:ab|bis|unter|von|mindestens)\s*$/.test(t.slice(Math.max(0, x.index - 14), x.index))) w.add(+x[1].replace(',', '.')); }
    const gut = [...w].filter((v) => v >= 0 && v <= 100);
    return gut.length === 1 && w.size === 1 ? gut[0] : null;
  }

  // Festgestellter Pflegegrad aus dem Bescheid. Nie den erstbesten nehmen (Prüfrunde 8 F9, 19.12.2026, Nachprüfung #402 Fund 3): Verschiedene Grade im
  // Text → leer und unklar (der Nutzer trägt ihn ein). Ein einziger Grad zählt, wenn ein Satz ihn feststellt (bewilligt, festgestellt, erhalten …)
  // und nichts dagegen spricht; steht er nur in einem ablehnenden, verneinten oder bedingten Satz oder lehnt der Brief etwas ab → leer. Test [pf-r8]
  // Ankreuzzeile: Kästchen vor oder nach dem Wort, der angekreuzte Grad geht vor, leere zählen nicht. (ohne Lookbehind, Safari erst ab 16.4)
  function pflegegradAus(roh) {
    const t = roh.replace(/\[\s*([x✓✔]?)\s*\]/g, (a, x) => (x ? ' ☒ ' : ' ☐ ')).replace(/(\d)\.\s(?=(?:januar|februar|marz|april|mai|juni|juli|august|september|oktober|november|dezember|\d))/g, '$1 ');
    const grade = new Set(), kreuz = new Set(); let gut = false, gegen = false, bleibt = false, m, hinter = null;
    const re = /pflegegrad(?:es|s)?\s*:?\s*([1-5])\b(?:\s*(?:auf|zu|in|nach|→|->)\s*(?:den\s*)?(?:pflegegrad\s*)?([1-5])\b)?/g;
    const box = (x) => (x && AN.includes(x) ? 1 : x && AUS.includes(x) ? 0 : null);
    while ((m = re.exec(t))) {
      const vorT = t.slice(0, m.index), nachT = t.slice(re.lastIndex), v = box(vorT.trim().slice(-1)), n = box(nachT.trim().charAt(0));
      if (hinter === null && (v !== null || n !== null)) hinter = v === null; // steht vor dem ersten Grad kein Kästchen, gehören die Kästchen dahinter
      const b = hinter === null ? null : hinter ? n : v;
      if (b === 0) continue;
      if (b === 1) kreuz.add(+m[1]);
      grade.add(+m[1]); if (m[2]) grade.add(+m[2]);
      const satz = vorT.split(/[.;!?](?:\s|$)/).pop().slice(-120) + m[0] + nachT.split(/[.;!?](?:\s|$)/)[0];
      if (/\bbleibt (?:es )?bei (?:dem |ihrem )?pflegegrad/.test(satz)) { bleibt = true; continue; }
      const nein = /\b(?:nicht|kein(?:e|en|er|em)?|ohne|lehn\w*|ablehn\w*|abgelehnt|abzulehnen|beantrag\w*|antrag auf|aufgehoben|aufzuheben|mindestens|erforderlich|erst ab|notwendig|widerspruch|bisher\w*|fruher\w*|waren|war|zuletzt|vorher\w*|entfall\w*|entfallt|wunsch\w*|gewunscht\w*|mochten?|personen (?:mit|die|ab)|wer|wenn|um|mussen?|musste\w*)\b|mit bescheid vom|\b(?:ab|bis|unter|von|mit) \d+(?:[.,]\d+)?(?: bis (?:unter )?\d+(?:[.,]\d+)?)? (?:gesamt)?punkt/.test(satz);
      // bedingt, früher, gewünscht, aufgehoben: kein festgestellter Grad (zweite Nachprüfung #402, Fund 3)
      if (nein) gegen = true;
      else if (/bewillig|festgestellt|feststell|erhalten|erhalt\b|\bgilt\b|ergebnis|eingestuft|einstuf|zugeordnet|anerkannt|zuerkannt|erfullen|erfullt|liegt vor|liegen vor|haben sie|besteht\b|entspricht/.test(satz)) gut = true;
    }
    if (kreuz.size === 1) return { pg: [...kreuz][0], unklar: [] };
    // Lehnt der Brief irgendwo ab, hebt auf oder verneint die Pflegebedürftigkeit, reicht auch ein feststellender Satz nicht; nur „es bleibt bei“ geht vor
    const ablehnend = /\b(?:lehnen wir|wir lehnen|lehnt|ablehnen|abgelehnt|abzulehnen|ablehnung|aufgehoben|aufzuheben|heben wir|wir heben|entfallt|nicht entsprechen|nicht mehr)\b|keine? (?:pflegebedurftigkeit|pflegegrad|anspruch)/.test(t);
    if (grade.size === 1 && !kreuz.size && (bleibt || (!ablehnend && (gut || !gegen)))) return { pg: [...grade][0], unklar: [] };
    return { pg: null, unklar: [...grade].sort() };
  }

  function lies(text, Pflege) {
    const kasten = kaestchen(text, Pflege);
    // Spaltenköpfe von 4.4.13 („Versorgung selbständig“, „Versorgung mit Hilfe …“) sind keine Bewertung des Kriteriums davor
    const t = norm(text).replace(SEITE, ' ').replace(/versorgung (?:selbstandig|mit hilfe)/g, ' ');
    const stufen = {}, gefunden = [], fehlend = [];
    const unklar = [];
    for (const k of Pflege.KRITERIEN) {
      if (kasten.stufen[k.id] != null) { stufen[k.id] = kasten.stufen[k.id]; gefunden.push(k.id); continue; }
      if (kasten.unklar.has(k.id)) { unklar.push(k.id); fehlend.push(k.id); continue; }
      // Jede Fundstelle des Namens prüfen: Der Name kommt auch in Erläuterungen vor („z. B. nächtliche Unruhe … unter 4.3.2“)
      const re = new RegExp(muster(k.name), 'g');
      let i = null, m;
      while (i == null && (m = re.exec(t))) i = stufeIn(fenster(t, m.index + m[0].length), k, Pflege);
      if (i == null) {
        // Nummer aus dem Formulargutachten: Kriterium „1.2“ steht dort als „4.1.2“
        const nr = new RegExp('(?:^|\\s)(?:k?f\\s?)?4\\.' + esc(k.id) + '(?=\\s)', 'g');
        let mm;
        while (i == null && (mm = nr.exec(t))) i = stufeIn(fenster(t, mm.index + mm[0].length), k, Pflege);
      }
      if (i != null) { stufen[k.id] = i; gefunden.push(k.id); } else fehlend.push(k.id);
    }
    // Feststellungen zur Inkontinenz und Pflegegrad aus dem Bescheid. Die Namen der Kriterien 4.11/4.12 enthalten selbst „Harninkontinenz“,
    // „Dauerkatheter“, „Stoma“ und werden deshalb vorher entfernt; gezählt wird nur eine ausdrückliche Feststellung.
    let rest = t;
    for (const k of Pflege.KRITERIEN) rest = rest.replace(new RegExp(muster(k.name), 'g'), ' ');
    const inkontinenz = { harn: /harn\w*\s*:?\s*(?:ist\s*)?(?:uberwiegend|vollstandig)\s*inkontinent|(?:uberwiegend|vollstandig)\s*harninkontinent|(?:uberwiegend|vollstandig)\s*inkontinent[^.]{0,30}\bharn|\burostoma\b[^.]{0,20}\b(?:vorhanden|angelegt)|dauerkatheter[^.]{0,20}\b(?:vorhanden|liegt|angelegt)/.test(rest),
      stuhl: /stuhl\w*\s*:?\s*(?:ist\s*)?(?:uberwiegend|vollstandig)\s*inkontinent|(?:uberwiegend|vollstandig)\s*stuhlinkontinent|(?:uberwiegend|vollstandig)\s*inkontinent[^.]{0,30}\bstuhl|\b(?:colo|ileo)?stoma\b[^.]{0,20}\b(?:vorhanden|angelegt)/.test(rest) };
    // Bewertet das Gutachten 4.4.11 bzw. 4.4.12 mit Hilfebedarf (Kreuz gelesen, Stufe über „selbständig“), hat der Gutachter Hilfe bei den
    // Folgen einer Inkontinenz bzw. bei Katheter/Stoma festgestellt; die Punkte zählen nur dann (Anlage 1 zu § 15 SGB XI, Modul 4, Ziffern 4.11/4.12,
    // pflege.js). Sonst stünde im Widerspruch „im Gutachten nicht angegeben“, obwohl das Gutachten es bewertet (Prozesstest 13.12.2026, Fund 1).
    // „selbständig“ allein ist keine Feststellung (Kriteriennamen allein auch nicht); nicht gelesene Felder setzen den Haken nie.
    if (stufen['4.11'] > 0) inkontinenz.harn = true;
    if (stufen['4.12'] > 0) inkontinenz.stuhl = true;
    const pgT = pflegegradAus(t);
    const angaben = angabenAus(t);
    const m5 = modul5Aus(t, Pflege);
    return { stufen, gefunden, fehlend, unklar, inkontinenz, pgBescheid: pgT.pg, pgUnklar: pgT.unklar, angaben, abweichungen: gegenrechnung(angaben, Pflege, typeof Rules !== 'undefined' && Rules.pf27 && Rules.pf27() ? null : false), /* global Rules */
      m5: m5.werte, m5Gefunden: m5.gefunden, m5Unklar: m5.unklar, gesamt: gesamtAus(t) };
  }
  return { lies, norm, gegenrechnung };
})();
if (typeof module !== 'undefined') module.exports = PflegeImport;
