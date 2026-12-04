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

  function stufeIn(nach, k, Pflege) {
    // Erläuterungen in Klammern sind keine Bewertung („häufig (… nicht täglich)“: „täglich“ zählt nicht)
    nach = nach.replace(/\([^)]*\)?/g, ' ');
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
  // Lieber kein Hinweis als ein falscher (unabhängige Prüfung 03.12.2026):
  // 1. Der gewichtete Wert im Gutachten muss ein Wert aus der Tabelle des Moduls sein (sonst eher ein Lesefehler: „2 50“, „11“ statt „11,25“).
  // 2. Module 2 und 3 haben nur einen gemeinsamen Wert, den höheren (§ 15 Abs. 3 Satz 2 SGB XI). Manche Gutachten schreiben beim
  //    niedrigeren Modul 0 („entfällt“) oder bei beiden den gemeinsamen Wert. Das ist kein Fehler. Fehlt die Angabe zum anderen Modul,
  //    wird nur gemeldet, was in keinem Fall stimmen kann (mehr als 0, aber weniger als nach der Tabelle).
  function gegenrechnung(angaben, Pflege) {
    const out = [], soll = {}, gleich = (x, y) => Math.abs(x - y) <= 0.001;
    for (const m of [1, 2, 3, 4, 5, 6]) {
      const a = angaben && angaben[m];
      if (!a || !Number.isInteger(a.summe) || !Number.isFinite(a.gewichtet) || a.summe < 0 || a.summe > MAX[m]) continue;
      soll[m] = Pflege.ANLAGE2[m].gew[Pflege.bereich(m, a.summe)];
    }
    // Summe des anderen Moduls genügt für den gemeinsamen Wert der Module 2 und 3 (auch ohne dessen gewichtete Angabe)
    const sollNurSumme = (m) => { const a = angaben && angaben[m]; return a && Number.isInteger(a.summe) && a.summe >= 0 && a.summe <= MAX[m] ? Pflege.ANLAGE2[m].gew[Pflege.bereich(m, a.summe)] : null; };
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
    // Pflegegrad: nicht aus einer leeren Ankreuzzeile („☐ Pflegegrad 3 …“)
    const pg = /(?<!(?:[☐□▢◻]|\[\s*\])\s*)pflegegrad\s*:?\s*([1-5])\b/.exec(t);
    const angaben = angabenAus(t);
    return { stufen, gefunden, fehlend, unklar, inkontinenz, pgBescheid: pg ? +pg[1] : null, angaben, abweichungen: gegenrechnung(angaben, Pflege) };
  }
  return { lies, norm, gegenrechnung };
})();
if (typeof module !== 'undefined') module.exports = PflegeImport;
