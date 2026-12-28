// Mutationstest für Abläufe (Qualitätstor Punkt 3, Auftrag David 13.12.2026): baut absichtlich kleine Fehler in den Code der Abläufe
// (Weitergabe, Klient-Blatt, Vorschau/Bescheid-Prüfung, Widerspruch, Fristen, Vorgänge) und prüft, ob die Ablauf-Tests sie finden.
// Vorbild: tools/mutationstest.js (Regeln) und tools/fallbibliothek-abdeckung.js (automatisch erzeugte Fehler mit festem Startwert).
//
// Fehlerarten (automatisch aus dem Quelltext, nur außerhalb von Kommentaren und Zeichenketten):
//   Vergleiche umkehren (=== ↔ !==, < ↔ >=, > ↔ <=), Bedingungen negieren (if (x) → if (!(x))), && ↔ ||, Werte vertauschen (true ↔ false, 0 ↔ 1)
// Ablauf: Kopie des Projekts in einen Temp-Ordner (node_modules, content, app verlinkt) → je Fehler: Datei ändern, alle drei Fassungen neu
// bauen, Ablauf-Tests parallel laufen lassen (test/test-kette-*.js, test/test-weitergabe-*.js, test/test-zufallsreisen.js, test/test-grundregeln.js
// und die Oberflächen-Tests (JSDOM) genau dieser Module: Fristen, Vorgänge/PIN, Vorgangswechsel, Klient-Blatt, Gesprächsansicht, Profi, Ansicht für
// Ratsuchende – seit 14.12.2026, Issue #357: sie bedienen dieselben Abläufe über die Oberfläche und fanden Fehler, die die Ketten-Tests nicht sahen;
// dazu die schnellen Modultests von Fristen und Vorgängen: test-fristen, test-fristen-sprachneutral, test-vorgaenge, test-vorgang-pin, je unter 2 s).
// Seit 19.12.2026 auch die übrigen Tests genau dieser Module, die vorher fehlten: vorgang-speichern, weitergabe, fri-wort-alt,
// dazu die Modultests test-kette-{tresor-schutz,klient-modul,fristen-modul,weitergabe-modul} (Vollerhebung 18.12.2026 zählte deshalb Fehler als unentdeckt, die ein vorhandener Test findet).
// Seit 21.12.2026 (Issue #409) für Fehler in erweiterungen/vorschau.js zusätzlich die Tests der Prüfrunden 8 und 9, Miet-Frage und Bescheid-Fehlerarten
// (NACHTESTS): Sie bedienen genau dieses Modul, fehlten hier aber, die Vollerhebung zählte deshalb gefundene Fehler als unentdeckt. Sie dauern
// je bis zu 7 Minuten und laufen erst, wenn kein Ablauf-Test den Fehler gemerkt hat.
// Entdeckt = ein Test wird rot (oder hängt länger als MUT_ZEIT). Mutationsquote = entdeckt / geprüft. Überlebende mit Datei:Zeile.
//
// Aufruf: node tools/mutation-ablaeufe.js
//   MUT_ANZAHL   Zahl der Fehler (Stichprobe, Standard 48; 0 = alle)       MUT_SEED   Startwert der Stichprobe (Standard 20261213)
//   SHARD=k/n    nur jeder n-te Fehler (CI-Matrix)                         MUT_PARALLEL  Tests gleichzeitig (Standard 4)
//   MUT_MINDEST  Mindestquote in % (Standard 90; darunter Ausgang 1)        MUT_BERICHT   Markdown-Bericht in diese Datei
//   MUT_ZEIT     Zeitlimit je Test in s (Standard 420)                     MUT_LISTE=1   nur die Fehlerliste zeigen
//   MUT_NUR      nur die Fehler dieser Stellen, z. B. "src/klient.js:129,erweiterungen/widerspruch.js:45:12" (alle Fehlerarten der Zeile bzw. nur Spalte 12;
//                Nachweis, dass ein neuer Test genau diese Überlebenden findet; ersetzt die Stichprobe)
//   MUT_JSON     Ergebnis zusätzlich maschinenlesbar in diese Datei (für die Gesamtquote)
//   MUT_GESAMT=<Ordner>  nur zusammenfassen: alle mutation-ablaeufe-*.json im Ordner → Gesamtquote über alle Teile, Bericht (MUT_BERICHT),
//                Ausgang 1 unter MUT_MINDEST. Bewertet wird die GESAMTquote eines Laufs (Entscheidung David 14.12.2026), nicht jeder Teil
//                einzeln: ein Teil hat nur 32 Fehler, dort schwankt die Quote stark. Probe in CI: 128 Fehler je Lauf (4 Teile × 32).
//   MUT_DATEI    Vollerhebung einer Datei: alle Fehler dieser Datei (ersetzt die Stichprobe; mit SHARD=k/n auf Teile verteilt; Workflow
//                mutation-voll.yml). Mit MUT_GESAMT zusätzlich MUT_UEBER=<Datei>: Liste aller Überlebenden als „datei:zeile:spalte“ (für MUT_STELLEN)
//   MUT_TESTS    nur diese Ablauf-Tests, z. B. "test-kette-fristen.js,test-weitergabe-teile.js" (lokales Nachstellen, spart Zeit; nie in CI)
//
//   MUT_SATZ=antraege  zweiter Satz „Anträge“ (Prüfkonzept Abgabe, David 27.12.2026): Fehler in den Teilen, die Anträge ausfüllen (DATEIEN_ANTRAEGE).
//                Eigene Quote, ebenfalls mindestens 90 %, damit die Quote der Abläufe vergleichbar bleibt. Je Datei zuerst die schnellen
//                Modultests (VORTESTS, lesen src/ direkt, ohne Bau), dann die Ketten des Antragswegs in der gebauten Start-Fassung.
//                MUT_DATEI mit einer Antragsdatei wählt diesen Satz von selbst.
//
// Gleichwertige Fehler (kein beobachtbarer Unterschied, z. B. Schutzabfrage, die über die Oberfläche nie erreicht wird, oder Code nur
// für die native App): tools/mutation-ablaeufe-gleichwertig.json, je Eintrag Datei, Zeilentext (getrimmt, statt Zeilennummer, damit
// Einträge Verschiebungen überstehen), Fehlerart und Begründung. Sie werden nicht gezogen und nicht gezählt. Nur mit Begründung eintragen.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execSync, spawn } = require('child_process');
const { zufall } = require('../test/zufall.js');

const ROOT = path.join(__dirname, '..');
const DATEIEN_ABLAEUFE = ['src/weitergabe.js', 'src/klient.js', 'erweiterungen/vorschau.js', 'erweiterungen/widerspruch.js', 'src/fristen.js', 'src/vorgaenge.js', 'src/antragsweg-app.js']; // antragsweg-app.js seit 25.12.2026 (Ketten test-kette-antraege*.js, test-kette-absender.js)
// Alles, was eine Angabe in einen Antrag bringt: Haushaltsakte, Fragen, Rechenteil je Antrag, PDF, Antrag ohne Vordruck
const DATEIEN_ANTRAEGE = ['src/akte.js', 'src/akte-anlagen.js', 'src/antragsweg.js', 'src/antragsfragen.js', 'src/antrag-fertig.js', 'src/pdf-ausfuellen.js']
  .concat(fs.readdirSync(path.join(ROOT, 'src')).filter((f) => /^[a-z]+-antrag\.js$/.test(f)).sort().map((f) => 'src/' + f));
const ANTRAEGE = process.env.MUT_SATZ === 'antraege' || DATEIEN_ANTRAEGE.includes(process.env.MUT_DATEI || '');
if (process.env.MUT_SATZ && !['ablaeufe', 'antraege'].includes(process.env.MUT_SATZ)) { console.log('MUT_SATZ unbekannt: ' + process.env.MUT_SATZ + ' (erlaubt: ablaeufe, antraege)'); process.exit(2); }
const DATEIEN = ANTRAEGE ? DATEIEN_ANTRAEGE : DATEIEN_ABLAEUFE, TITEL = ANTRAEGE ? 'Mutationstest Anträge' : 'Mutationstest Abläufe', KATALOG_ID = ANTRAEGE ? 'qt-mutation-antraege' : 'qt-mutation-ablaeufe';
const ANZAHL = process.env.MUT_ANZAHL === undefined ? 48 : Number(process.env.MUT_ANZAHL);
const SEED = Number(process.env.MUT_SEED) || 20261213;
const PARALLEL = Number(process.env.MUT_PARALLEL) || 4;
const MINDEST = process.env.MUT_MINDEST === undefined ? 90 : Number(process.env.MUT_MINDEST);
// ---------- Gesamtquote aus den Teilen (CI-Job „Gesamtquote“) ----------
if (process.env.MUT_GESAMT) {
  const TEILE = Number(process.env.MUT_TEILE) || 4, ord = process.env.MUT_GESAMT, teile = fs.existsSync(ord) ? fs.readdirSync(ord).filter((f) => /^mutation-(ablaeufe|antraege)-.*\.json$/.test(f)).sort() : [];
  const alle = teile.map((f) => JSON.parse(fs.readFileSync(path.join(ord, f), 'utf8')));
  const erg = [].concat(...alle.map((t) => t.ergebnis));
  const ent = erg.filter((x) => x.entdeckt).length, quote = erg.length ? Math.round(1000 * ent / erg.length) / 10 : 0;
  const dateien = [...new Set(erg.map((x) => x.datei))];
  const ueber = erg.filter((x) => !x.entdeckt);
  const fehlt = alle.length < TEILE && alle.length ? ' (nur ' + alle.length + ' Teile geliefert)' : '';
  const md = ['# ' + TITEL + ' – Gesamtquote', '', 'Stand: ' + new Date().toISOString().slice(0, 10) + ', Startwert ' + (alle[0] ? alle[0].seed : '?') + ', ' + erg.length + ' eingebaute Fehler aus ' + alle.length + ' Teilen' + fehlt, '',
    '**Mutationsquote gesamt: ' + quote + ' %** (' + ent + ' von ' + erg.length + ' entdeckt; Mindestwert ' + MINDEST + ' %, bewertet wird die Gesamtquote des Laufs)', '',
    '| Teil | geprüft | entdeckt | Quote |', '|---|---|---|---|'].concat(alle.map((t) => { const e = t.ergebnis.filter((x) => x.entdeckt).length; return '| ' + t.teil + ' | ' + t.ergebnis.length + ' | ' + e + ' | ' + (t.ergebnis.length ? Math.round(1000 * e / t.ergebnis.length) / 10 : 0) + ' % |'; }),
    ['', '| Datei | geprüft | entdeckt |', '|---|---|---|'], dateien.map((d) => { const x = erg.filter((e) => e.datei === d); return '| ' + d + ' | ' + x.length + ' | ' + x.filter((e) => e.entdeckt).length + ' |'; }),
    ['', ueber.length ? '## Überlebende Fehler (kein Test merkt sie)' : 'Alle eingebauten Fehler wurden entdeckt.', ''], ueber.map((x) => '- `' + x.datei + ':' + x.zeile + '` ' + x.art + ': `' + x.alt + '` → `' + x.neu + '`'),
    ['', 'Abarbeiten: Ablauf-Tests für ganze Module ergänzen (test/test-kette-bild-*.js) oder gleichwertige Fehler begründen; lokal nachmessen mit MUT_NUR (Abläufe auch tools/mutation-schnell.js, MUT_STELLEN). Katalog `' + KATALOG_ID + '`.']).join('\n');
  if (process.env.MUT_BERICHT) fs.writeFileSync(process.env.MUT_BERICHT, md + '\n');
  if (process.env.MUT_UEBER) fs.writeFileSync(process.env.MUT_UEBER, ueber.map((x) => x.datei + ':' + x.zeile + ':' + x.spalte + '  ' + x.art + '  | ' + (x.text || '').slice(0, 160)).join('\n') + (ueber.length ? '\n' : '')); // leer = kein Issue (Issue #389 kam trotz 0 Überlebender)
  console.log(md);
  process.exit(!erg.length || alle.length < TEILE || quote < MINDEST ? 1 : 0);
}
const ZEIT = (Number(process.env.MUT_ZEIT) || 420) * 1000;
// Ablauf-Tests im Mutationslauf etwas kürzer (gleiche Regeln, weniger Zufallsschritte)
const TEST_ENV = { ZUFALLSREISEN_SEEDS: process.env.ZUFALLSREISEN_SEEDS || '1', ZUFALLSREISEN_SCHRITTE: process.env.ZUFALLSREISEN_SCHRITTE || '150', GRUNDREGELN_N: process.env.GRUNDREGELN_N || '12' };

// ---------- Fehler erzeugen ----------
// Stellen außerhalb von Kommentaren, Zeichenketten und Regex-ähnlichen Literalen einer Zeile (einfacher Scanner, je Zeile)
function codeMaske(zeile, imBlock) {
  const m = new Array(zeile.length).fill(false);
  let q = null, block = imBlock;
  for (let i = 0; i < zeile.length; i++) {
    const c = zeile[i], n = zeile[i + 1];
    if (block) { if (c === '*' && n === '/') { block = false; i++; } continue; }
    if (q) { if (c === '\\') { i++; continue; } if (c === q) q = null; continue; }
    if (c === '/' && n === '/') break;
    if (c === '/' && n === '*') { block = true; i++; continue; }
    if (c === '"' || c === "'" || c === '`') { q = c; continue; }
    m[i] = true;
  }
  return { m, block };
}
const OPS = [
  [' === ', ' !== ', 'Vergleich umgekehrt'], [' !== ', ' === ', 'Vergleich umgekehrt'],
  [' < ', ' >= ', 'Vergleich umgekehrt'], [' > ', ' <= ', 'Vergleich umgekehrt'], [' <= ', ' > ', 'Vergleich umgekehrt'], [' >= ', ' < ', 'Vergleich umgekehrt'],
  [' && ', ' || ', 'Bedingung vertauscht'], [' || ', ' && ', 'Bedingung vertauscht'],
  ['true', 'false', 'Wert vertauscht', true], ['false', 'true', 'Wert vertauscht', true], ['0', '1', 'Wert vertauscht', true], ['1', '0', 'Wert vertauscht', true]
];
const GLEICH_DATEI = path.join(ROOT, 'tools', 'mutation-ablaeufe-gleichwertig.json');
const GLEICH = fs.existsSync(GLEICH_DATEI) ? JSON.parse(fs.readFileSync(GLEICH_DATEI, 'utf8')).eintraege.filter((g) => DATEIEN.includes(g.datei)) : [];
const gleichSchluessel = (datei, text, art, nr, mal) => datei + '\u0000' + text + '\u0000' + art + '\u0000' + (nr || 0) + '\u0000' + (mal || 0);
// Steht derselbe Zeilentext mehrmals in der Datei, meint ein Eintrag nur EIN Vorkommen („mal“: 0 = erstes, 1 = zweites …) und muss es nennen. Sonst
// nähme er auch echte, ungetestete Fehler an den anderen Stellen aus (Prüfer-Fund #394: fünf Einträge verdeckten Datenverlust-Fehler).
const mehrfach = {};
for (const datei of DATEIEN) if (fs.existsSync(path.join(ROOT, datei))) fs.readFileSync(path.join(ROOT, datei), 'utf8').split('\n').forEach((z) => { const k = datei + '\u0000' + z.trim(); mehrfach[k] = (mehrfach[k] || 0) + 1; });
const unklar = GLEICH.filter((g) => mehrfach[g.datei + '\u0000' + g.zeile] > 1 && g.mal === undefined);
if (unklar.length) { console.log('FEHLER: Einträge in tools/mutation-ablaeufe-gleichwertig.json ohne „mal“, Zeilentext kommt mehrmals vor: ' + unklar.map((g) => g.datei + ' „' + g.zeile.slice(0, 60) + '“').join('; ')); process.exit(2); }
const GLEICH_SET = new Set(GLEICH.map((g) => gleichSchluessel(g.datei, g.zeile, g.art, g.nr, g.mal)));
const gleichGenutzt = new Set();
function fehlerListe() {
  const alle = [];
  for (const datei of DATEIEN) {
    const p = path.join(ROOT, datei);
    if (!fs.existsSync(p)) continue;
    const zeilen = fs.readFileSync(p, 'utf8').split('\n');
    const gesehen = {}; // Zeilentext → wie oft schon gesehen (mal)
    let block = false;
    zeilen.forEach((z, i) => {
      const { m, block: b } = codeMaske(z, block); block = b;
      const t = z.trim();
      const mal = gesehen[t] = (t in gesehen ? gesehen[t] + 1 : 0);
      if (!t || t.startsWith('//') || t.startsWith('*') || /^(['"]use strict['"]|module\.exports|if \(typeof module)/.test(t)) return;
      const ok = (a, len) => { for (let k = a; k < a + len; k++) if (!m[k]) return false; return true; };
      for (const [alt, neu, art, wort] of OPS) {
        let a = -1;
        while ((a = z.indexOf(alt, a + 1)) >= 0) {
          if (!ok(a, alt.length)) continue;
          if (wort && (/[\w.$]/.test(z[a - 1] || '') || /[\w.$]/.test(z[a + alt.length] || ''))) continue; // nur ganze Wörter/Zahlen (nicht 10, 0.5, x1)
          alle.push({ datei, zeile: i + 1, spalte: a, alt, neu, art: art + ' (' + alt.trim() + ' → ' + neu.trim() + ')', text: t, mal });
        }
      }
      // Bedingung negieren: if (…) → if (!(…))
      let a = -1;
      while ((a = z.indexOf('if (', a + 1)) >= 0) {
        if (!ok(a, 4) || /[\w$]/.test(z[a - 1] || '')) continue;
        let tiefe = 0, e = -1;
        for (let k = a + 3; k < z.length; k++) { if (!m[k]) continue; if (z[k] === '(') tiefe++; else if (z[k] === ')') { tiefe--; if (tiefe === 0) { e = k; break; } } }
        if (e < 0) continue;
        alle.push({ datei, zeile: i + 1, spalte: a, alt: z.slice(a, e + 1), neu: 'if (!(' + z.slice(a + 4, e) + '))', art: 'Bedingung negiert', text: t, mal });
      }
    });
  }
  // nr: die wievielte Stelle gleicher Art in derselben Zeile (0, 1, …), damit ein Eintrag genau einen Fehler meint
  const zaehl = {};
  for (const f of alle) { const k = f.datei + ':' + f.zeile + ':' + f.art; f.nr = zaehl[k] = (k in zaehl ? zaehl[k] + 1 : 0); }
  return alle.filter((f) => { const k = gleichSchluessel(f.datei, f.text, f.art, f.nr, f.mal); if (!GLEICH_SET.has(k)) return true; gleichGenutzt.add(k); return false; });
}
// Stichprobe: reproduzierbar gemischt, abwechselnd aus den Dateien (jede Datei kommt vor)
function stichprobe(alle) {
  if (!ANZAHL) return alle;
  const rnd = zufall(SEED), jeDatei = {};
  for (const f of alle) (jeDatei[f.datei] = jeDatei[f.datei] || []).push(f);
  for (const k of Object.keys(jeDatei)) { const a = jeDatei[k]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }
  const out = [], keys = DATEIEN.filter((d) => jeDatei[d]);
  for (let r = 0; out.length < ANZAHL && keys.some((k) => jeDatei[k].length > r); r++) for (const k of keys) if (jeDatei[k][r] && out.length < ANZAHL) out.push(jeDatei[k][r]);
  return out;
}
function anwenden(text, f) {
  const z = text.split('\n'), zeile = z[f.zeile - 1];
  if (zeile.slice(f.spalte, f.spalte + f.alt.length) !== f.alt) return null;
  z[f.zeile - 1] = zeile.slice(0, f.spalte) + f.neu + zeile.slice(f.spalte + f.alt.length);
  return z.join('\n');
}

const SHARD = /^(\d+)\/(\d+)$/.exec(process.env.SHARD || '1/1');
const ALLE = fehlerListe();
const NUR = process.env.MUT_NUR ? new Set(process.env.MUT_NUR.split(',').map((x) => x.trim()).filter(Boolean)) : null;
const VOLL = process.env.MUT_DATEI || '';
if (VOLL && DATEIEN.indexOf(VOLL) < 0) { console.log('MUT_DATEI unbekannt: ' + VOLL + ' (erlaubt: ' + DATEIEN.join(', ') + ')'); process.exit(2); }
const AUSWAHL = (NUR ? ALLE.filter((f) => NUR.has(f.datei + ':' + f.zeile) || NUR.has(f.datei + ':' + f.zeile + ':' + f.spalte)) : VOLL ? ALLE.filter((f) => f.datei === VOLL) : stichprobe(ALLE)).filter((_, i) => i % +SHARD[2] === +SHARD[1] - 1);
// Veraltete Einträge der Ausnahmeliste (Zeile gibt es nicht mehr) melden, damit die Liste sauber bleibt
const gleichAlt = GLEICH.filter((g) => !gleichGenutzt.has(gleichSchluessel(g.datei, g.zeile, g.art, g.nr, g.mal)));
if (gleichAlt.length) console.log('Hinweis: ' + gleichAlt.length + ' Einträge in tools/mutation-ablaeufe-gleichwertig.json passen auf keine Stelle mehr: ' + gleichAlt.map((g) => g.datei + ' „' + g.zeile.slice(0, 50) + '“').join('; '));
// synchron schreiben: process.exit schneidet sonst die Ausgabe in eine Pipe ab (tools/mutation-schnell.js, tools/abdeckung-ablaeufe.js lesen sie)
if (process.env.MUT_LISTE === '1') { fs.writeSync(1, [ALLE.length + ' mögliche Fehler (' + GLEICH.length + ' gleichwertige ausgenommen), Stichprobe ' + AUSWAHL.length + ':'].concat(AUSWAHL.map((f) => f.datei + ':' + f.zeile + ' Sp. ' + f.spalte + ' Nr. ' + f.nr + '  ' + f.art + '  | ' + f.text.slice(0, 140))).join('\n') + '\n'); process.exit(0); }

// ---------- Temp-Kopie, Bauen, Testen ----------
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-ablauf-'));
const LINK = new Set(['node_modules', 'content', 'app', '.git']);
for (const e of fs.readdirSync(ROOT)) {
  if (LINK.has(e)) { if (e !== '.git') fs.symlinkSync(path.join(ROOT, e), path.join(tmp, e)); continue; }
  fs.cpSync(path.join(ROOT, e), path.join(tmp, e), { recursive: true });
}
const ABLAUF_TESTS = /^test-(kette-.*|weitergabe-.*|zufallsreisen|grundregeln|fristen-dom|fristen|fristen-sprachneutral|vorgaenge|vorgang-pin|vorgaenge-app|vorgang-pin-dom|vorgang-wechsel-dom|vorgang-speichern|weitergabe|fri-wort-alt|klient-dom|gespraech-dom|profi-dom|ansicht-ratsuchende|ansicht-rs-leck|statistik-dom)\.js$/;
// Nachtests je Datei (kurze zuerst): „Datei“ oder „Datei Argument“ (Teil eines langen Tests); eigenes, längeres Zeitlimit
// src/antragsweg-app.js verbindet Antrag und App: Das sehen nur Tests in der gebauten App, die meisten im echten Browser (vorher prüfte es hier keiner: 2 von 13 im Lauf 52188906327)
const NACHTESTS = { 'src/antragsweg-app.js': ['test-antraege-einbau.js', 'test-gericht-schalter.js', 'test-formular-stand.js', 'test-akte-check-app.js', 'test-ort-geheim.js', 'test-antrag-wahl-browser.js', 'test-antrag-vorab-browser.js', 'test-belege-browser.js', 'test-antragsweg-app-browser.js', 'test-ort-geheim-browser.js', 'test-antraege-einbau-browser.js'],
  'erweiterungen/vorschau.js': ['test-reife-pflege-1213.js', 'test-miet-frage.js', 'test-fehlerarten-bescheid.js', 'test-pflege-r8.js', 'test-runde9-bescheid.js 1', 'test-runde9-bescheid.js 2', 'test-runde9.js'] };
const NACH_ZEIT = Math.max(ZEIT, 1200 * 1000);
// Satz „Anträge“: schnelle Modultests je Datei, der eigene Test der Datei zuerst; langsame ans Ende
const VOR_ALLE = ['test-antrag-genau.js', 'test-akte.js', 'test-akte-anlagen.js', 'test-antragsweg.js', 'test-pdf-ausfuellen.js', 'test-akte-auszug.js', 'test-fragen-jobcenter.js', 'test-antrag-fertig.js'];
const VOR_LANG = ['test-fragen-rueckzug.js', 'test-antragsfragen-schleife.js', 'test-antragsweg-umzug-zufall.js', 'test-antragsweg-bekannt.js', 'test-antragsfragen.js 1/5', 'test-antragsfragen.js 2/5', 'test-antragsfragen.js 3/5', 'test-antragsfragen.js 4/5', 'test-antragsfragen.js 5/5'];
const REFERENZ = { alg: 'arbeitslosengeld', asylblg: 'asylbewerberleistungen', but: 'bildung', uvg: 'unterhaltsvorschuss', lpg: 'landespflegegeld', recht: 'beratungshilfe,prozesskostenhilfe', kinderzuschlag: 'kinderzuschlag,kizkurz' };
const FRAGEN_TEST = { alg: 'arbeitslosengeld', asylblg: 'asylbewerberleistungen', but: 'bildung', uvg: 'unterhaltsvorschuss' };
// Breite Haushalte und Herkunft (28.12.2026): der eigene Antrag; bei gemeinsam genutzten Dateien erst die Einheiten, die sie nennen, dann alle in Vierteln
const EINHEITEN = ANTRAEGE ? [].concat(...['breite-antraege.js', 'breite-schirme.js', 'breite-pdf.js', 'breite-akte.js'].map((q) => require(path.join(tmp, 'test', q)).einheiten((p) => require(path.join(tmp, 'src', p))))) : [];
const VIERTEL = ['1/4', '2/4', '3/4', '4/4'].map((t) => 'test-antrag-breite.js ' + t);
const breit = (datei, a) => { const u = EINHEITEN.filter((x) => x.dateien.includes('src/' + datei.replace(/^src\//, ''))).map((x) => x.name); return [].concat(u.length ? 'test-antrag-breite.js ' + u.join() : [], 'test-antrag-herkunft.js' + (a && u.length ? ' ' + u.join() : '')); };
const vortests = (datei) => {
  if (!ANTRAEGE) return [];
  const k = path.basename(datei, '.js'), a = /^(\w+)-antrag$/.exec(k);
  const eigene = ['test-' + k + '.js'].concat(a ? ['test-fragen-' + (FRAGEN_TEST[a[1]] || a[1]) + '.js'] : []).filter((t) => fs.existsSync(path.join(tmp, 'test', t)));
  // Referenz-Haushalte (27.12.2026): der eigene Antrag, bei gemeinsam genutzten Dateien alle
  const ref = 'test-antrag-referenz.js' + (a ? ' ' + (REFERENZ[a[1]] || a[1]) : '');
  return [...new Set(eigene.filter((t) => t !== 'test-antragsfragen.js').concat(breit(datei, a), VOR_ALLE, ref, a ? [] : VIERTEL, VOR_LANG))].filter((t) => !NUR_TESTS || NUR_TESTS.has(t.split(' ')[0]));
};
if (ANTRAEGE) for (const t of VOR_ALLE.concat(VOR_LANG)) if (!fs.existsSync(path.join(tmp, 'test', t.split(' ')[0]))) { console.log('FEHLER: Vortest fehlt: ' + t); process.exit(2); }
const KETTEN_ANTRAEGE = /^test-kette-(antraege.*|absender)\.js$/;
const NUR_TESTS = process.env.MUT_TESTS ? new Set(process.env.MUT_TESTS.split(',').map((x) => x.trim())) : null;
const FREMD = 'test-weitergabe-verneint.js'; // prüft nur src/akte-auszug.js (Satz „Anträge“ hat eigene Tests), dauert länger als das Zeitlimit
const TESTS = fs.readdirSync(path.join(tmp, 'test')).filter((f) => f !== FREMD && (ANTRAEGE ? KETTEN_ANTRAEGE : ABLAUF_TESTS).test(f) && (!NUR_TESTS || NUR_TESTS.has(f))).sort()
  // langsame zuerst starten (laufen parallel)
  .sort((a, b) => { const L = ['test-ansicht-rs-leck.js', 'test-zufallsreisen.js', 'test-weitergabe-rueckweg.js', 'test-grundregeln.js', 'test-kette-pflege.js']; const x = (t) => (L.indexOf(t) < 0 ? 99 : L.indexOf(t)); return x(a) - x(b); });
const nachtests = (datei) => (NACHTESTS[datei] || []).filter((t) => !NUR_TESTS || NUR_TESTS.has(t.split(' ')[0]));
for (const t of [].concat(...Object.values(NACHTESTS))) if (!fs.existsSync(path.join(tmp, 'test', t.split(' ')[0]))) { console.log('FEHLER: Nachtest fehlt: ' + t); process.exit(2); }
const bauen = () => { for (const env of [{ UMFANG: 'start' }]) execSync('node scripts/build.js', { cwd: tmp, stdio: 'ignore', env: Object.assign({}, process.env, env) }); };
function testLauf(t, zeit = ZEIT) {
  return new Promise((res) => {
    const t0 = Date.now(), k = spawn(process.execPath, ['-r', './test/haenger.js', ...('test/' + t).split(' ')], { cwd: tmp, stdio: 'ignore', env: Object.assign({}, process.env, TEST_ENV) });
    const uhr = setTimeout(() => { k.kill('SIGKILL'); res({ t, rot: true, zeit: true }); }, zeit);
    k.on('exit', (code) => { clearTimeout(uhr); if (code === 0) DAUER[t] = Math.max(DAUER[t] || 0, Date.now() - t0); res({ t, rot: code !== 0 }); });
    laufend.add(k); k.on('exit', () => laufend.delete(k));
  });
}
const laufend = new Set(), DAUER = {}; // DAUER: längster grüner Lauf je Test. Braucht ein Test schon ohne Fehler lange, zählt das Zeitlimit allein nicht als entdeckt: Er bekommt die dreifache Zeit
// Alle Tests, höchstens PARALLEL gleichzeitig; beim ersten roten Test werden die übrigen abgebrochen (Ergebnis steht fest).
// Bestätigung allein: Ein roter Test läuft noch einmal ohne Last. Ist er dann grün, war er nur unter Last wackelig (feste Wartezeiten,
// GitHub-Lauf 49222975327: test-kette-check.js im Grundlauf rot) – dann laufen die abgebrochenen Tests weiter. So zählt kein wackeliger
// Test als „entdeckt“, und der Grundlauf bricht nicht grundlos ab.
async function alleTests(tests = TESTS, zeit = ZEIT) {
  const fertig = new Set();
  for (let runde = 0; runde < 4; runde++) {
    const reihe = tests.filter((t) => !fertig.has(t)); let rot = null;
    const arbeiter = async () => {
      while (reihe.length && !rot) {
        const t = reihe.shift(), r = await testLauf(t, zeit);
        if (rot) return; // von uns abgebrochen: nächste Runde
        if (r.rot) { rot = r; laufend.forEach((k) => k.kill('SIGKILL')); } else fertig.add(t);
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, arbeiter));
    if (!rot) return null;
    const b = await testLauf(rot.t, rot.zeit && DAUER[rot.t] > zeit / 4 ? zeit * 3 : zeit);
    if (b.rot) return b;
    console.log('  Hinweis: ' + rot.t + ' war unter Last rot, allein grün – weiter');
    fertig.add(rot.t);
  }
  return null;
}

(async () => {
  const t0 = Date.now();
  console.log(TITEL + ': ' + ALLE.length + ' mögliche Fehler in ' + DATEIEN.length + ' Dateien, geprüft ' + AUSWAHL.length + (+SHARD[2] > 1 ? ' (Teil ' + SHARD[1] + '/' + SHARD[2] + ')' : '') + ', Startwert ' + SEED);
  console.log('Ablauf-Tests: ' + TESTS.join(', '));
  bauen();
  const nachDateien = [...new Set(AUSWAHL.map((f) => f.datei))].filter((d) => nachtests(d).length);
  if (nachDateien.length) console.log('Nachtests: ' + nachDateien.map((d) => d + ' → ' + nachtests(d).join(', ')).join('; '));
  const vorDateien = [...new Set([].concat(...[...new Set(AUSWAHL.map((f) => f.datei))].map(vortests)))];
  if (vorDateien.length) console.log('Vortests: ' + vorDateien.join(', '));
  const grund = (vorDateien.length && await alleTests(vorDateien)) || await alleTests() || await alleTests([...new Set([].concat(...nachDateien.map(nachtests)))], NACH_ZEIT);
  if (grund) {
    console.log('Ohne Fehler laufen die Ablauf-Tests nicht durch (rot: ' + grund.t + (grund.zeit ? ', Zeitlimit' : '') + ') – erst reparieren.');
    fs.rmSync(tmp, { recursive: true, force: true }); process.exit(1);
  }
  const ORIG = {}, ergebnis = [];
  for (const f of AUSWAHL) {
    const p = path.join(tmp, f.datei);
    ORIG[f.datei] = ORIG[f.datei] || fs.readFileSync(p, 'utf8');
    const neu = anwenden(ORIG[f.datei], f);
    if (neu === null) { console.log('UNGÜLTIG: ' + f.datei + ':' + f.zeile); continue; }
    fs.writeFileSync(p, neu);
    let r;
    try { r = ANTRAEGE ? await alleTests(vortests(f.datei)) : null; if (!r) bauen(); r = r || await alleTests() || await alleTests(nachtests(f.datei), NACH_ZEIT); } catch (e) { r = { t: 'Bau', rot: true }; } // Bau bricht ab = Fehler sofort sichtbar
    fs.writeFileSync(p, ORIG[f.datei]);
    ergebnis.push({ f, r });
    console.log((r ? 'entdeckt' : 'NICHT ENTDECKT') + ': ' + f.datei + ':' + f.zeile + ' ' + f.art + (r ? ' (von ' + r.t + (r.zeit ? ', Zeitlimit' : '') + ')' : ''));
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  const entdeckt = ergebnis.filter((x) => x.r).length, quote = ergebnis.length ? Math.round(1000 * entdeckt / ergebnis.length) / 10 : 100;
  const ueber = ergebnis.filter((x) => !x.r);
  const md = ['# ' + TITEL, '', 'Stand: ' + new Date().toISOString().slice(0, 10) + ', Startwert ' + SEED + ', ' + ergebnis.length + ' eingebaute Fehler' + (+SHARD[2] > 1 ? ' (Teil ' + SHARD[1] + '/' + SHARD[2] + ')' : '') + ', Dauer ' + Math.round((Date.now() - t0) / 60000) + ' min', '',
    '**Mutationsquote: ' + quote + ' %** (' + entdeckt + ' von ' + ergebnis.length + ' entdeckt; ' + (+SHARD[2] > 1 ? 'Teilergebnis – bewertet wird die Gesamtquote aller Teile, Mindestwert 90 %' : 'Mindestwert ' + MINDEST + ' %') + ')', '',
    '| Datei | geprüft | entdeckt |', '|---|---|---|'].concat(DATEIEN.map((d) => { const x = ergebnis.filter((e) => e.f.datei === d); return '| ' + d + ' | ' + x.length + ' | ' + x.filter((e) => e.r).length + ' |'; }),
    ['', ueber.length ? '## Überlebende Fehler (kein Test merkt sie)' : 'Alle eingebauten Fehler wurden entdeckt.', ''], ueber.map((x) => '- `' + x.f.datei + ':' + x.f.zeile + '` ' + x.f.art + ': `' + x.f.alt.slice(0, 80) + '` → `' + x.f.neu.slice(0, 80) + '`'),
    ['', 'Nachstellen: `MUT_SEED=' + SEED + ' MUT_ANZAHL=' + ANZAHL + ' ' + (ANTRAEGE ? 'MUT_SATZ=antraege ' : '') + 'node tools/mutation-ablaeufe.js`. Abarbeiten: je Überlebendem einen Test ergänzen (oder als gleichwertig begründen), Katalog `' + KATALOG_ID + '`.']).join('\n');
  if (process.env.MUT_BERICHT) fs.writeFileSync(process.env.MUT_BERICHT, md + '\n');
  if (process.env.MUT_JSON) fs.writeFileSync(process.env.MUT_JSON, JSON.stringify({ teil: SHARD[1] + '/' + SHARD[2], seed: SEED, ergebnis: ergebnis.map((x) => ({ datei: x.f.datei, zeile: x.f.zeile, spalte: x.f.spalte, art: x.f.art, alt: x.f.alt.slice(0, 80), neu: x.f.neu.slice(0, 80), text: (x.f.text || '').slice(0, 160), entdeckt: !!x.r, von: x.r ? x.r.t : null })) }) + '\n');
  console.log('\n' + md);
  process.exit(quote < MINDEST ? 1 : 0);
})().catch((e) => { console.log('ABSTURZ', e.stack); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (x) { /* egal */ } process.exit(1); });
