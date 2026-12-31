// Baut die Web-Version der Auslieferfassung: dist/i18n-start.js und dist/solo-start.html (UMFANG=voll nur noch für den Update-Test)
// aus src/template.html, src/sprachladen.js, src/rules.js, src/fmt.js, src/plz.js, src/vorgaenge.js, src/app.js und src/lang/*.json.
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const DIST = path.join(ROOT, 'dist');
const LANGS = ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'];

// Varianten der App aus demselben Code (Entscheidung David 24.11.2026): VARIANTE=pflege baut „SoLo Pflege“ für Menschen in Rente
// oder dauerhaft erwerbsgemindert und pflegende Angehörige. Name, App-Kennung und Dateiname stehen NUR hier
// (name: voller Name für Store, Titel, Startseite; kurzname: unter dem Symbol auf dem Handy, Capacitor appName; Entscheidung David 24.11.2026).
//  - sprachOrdner: zusätzliche Sprachdateien src/lang/<Ordner>/<Sprache>.json (dürfen Schlüssel der Grundfassung überschreiben, z. B. „lead“);
//    Einfache Sprache dazu in src/lang/<Ordner>/einfach.json. Fehlt eine Sprache, gilt Deutsch (t() in src/app.js).
//    „sie“ (nur SoLo Pflege, Entscheidung David 24.11.2026): Sie-Fassungen der übernommenen SoLo-Texte, zuletzt geladen; Liste: tools/sie-schluessel.js
//  - skripte: zusätzliche Skripte vor src/app.js (fehlende Dateien werden übersprungen)
//  - teile: src/variante/<Name>.html mit den Marken TEIL start, TEIL ansicht, TEIL stil
//  - ohne: Module src/<x>.js, die nicht eingebaut werden (dazu ihre Texte src/lang/<x>/, außer haushalt: dessen Texte nutzt auch „Geld“)
const VARIANTEN = {
  // Vorlesen (früher src/vorlesen.js) ist seit 08.12.2026 in beiden Apps entfernt (Entscheidung David, Version 1.11.1)
  solo: { name: 'SoLo', kurzname: 'SoLo', appId: 'com.Sozialleistungslotse', datei: 'sozialleistungslotse.html', i18n: 'i18n.js', sprachOrdner: [], skripte: [], teile: null, ohne: [] },
  pflege: {
    name: 'SoLo Pflege & Rente', kurzname: 'SoLo Pflege', titel: 'SoLo <span class="sub">Pflege &amp; Rente</span>', appId: 'com.Sozialleistungslotse.pflege', datei: 'solo-pflege.html', i18n: 'i18n-pflege.js',
    sprachOrdner: ['sen-ui', 'senioren', 'sen-ux', 'sen-fragen', 'sie'], skripte: ['senioren.js'], teile: 'pflege.html',
    // Paschtu und Somali bietet SoLo Pflege & Rente nicht an (Entscheidung David 05.12.2026, Verkaufsreife-Prüfung Pflege, Sprachen F1/F2): Die
    // Pflege-Einschätzung und die Seiten für Angehörige sind dort nicht übersetzt und nicht muttersprachlich geprüft. Nicht in der Sprachwahl,
    // keine Sprachdaten im Paket; gespeicherte Wahl ps/so → Deutsch mit Hinweis (src/app.js SPRACHEN_AUS). SoLo bleibt unverändert (13 Sprachen).
    // Wieder anbieten: Sprache hier streichen (und src/lang/senioren/, src/lang/sen-fragen/ ergänzen).
    sprachenAus: ['ps', 'so'],
    // Teile, die es in SoLo Pflege nicht gibt (Startgröße): Module und ihre Texte; src/app.js prüft window.Ausziehen/window.Haushalt
    // Ohne „Geld und Schulden“ (geld, schulden, haushalt) und „Ich ziehe aus“ (Entscheidung David 13.12.2026, „komplett raus, da wurde noch
    // nichts gespeichert“): Module und ihre Textordner fehlen im Paket. Antragsmappe (antraege) gibt es in Pflege ebenfalls nicht.
    ohne: ['ausziehen', 'haushalt', 'antraege', 'geld', 'schulden'],
    // Ausgeblendete Bereiche: gleicher Mechanismus wie UMFANG=start (UMFAENGE.aus, src/app.js BEREICHE_AUS) für die Teile, deren Code in
    // src/app.js steht (Ansichten Sparen, Pfändungsrechner, Startkachel, Adressen #sparen/#schulden/#pfaendung/#haushalt/#ausziehen, Suchziele,
    // Ordner-Zeilen, Querverweise). Inkasso/Mahnbescheid in der Suche führen zu „Anderer Brief“ (sucheJs). Test: test/test-ohne-geld.js
    aus: ['geld', 'ausziehen'],
    // Dokument-Scanner (docs/DOKUMENT-SCANNER.md): in SoLo Pflege & Rente aus, bis David ihn dort freigibt (in Start an, Entscheidung 13.12.2026)
    dokumentScanner: false,
    // Eigene Versionsnummer (Auftrag David 05.12.2026, docs/VARIANTE-PFLEGE.md „Version“): Start mit 1.0.0 statt der SoLo-Nummer aus package.json.
    // versionCodeAb: eigener Bereich für Play-Store-Bundles der Variante (ab 10001); SoLo zählt weiter darunter (nächster SoLo-Code: CLAUDE.md, derzeit 156).
    // App-Paket: build-app.js schreibt beides in variante.json, build.gradle übernimmt versionName und prüft den Bereich beim signierten Bau.
    version: '1.0.0', versionCodeAb: 10001
  }
};
// Umfang der App SoLo (Entscheidung David 02.12.2026): UMFANG=start baut die schlanke Fassung zum Markteintritt im Store mit den Bereichen
// „Welche Hilfen stehen mir zu?“, „Ich habe einen Brief bekommen“, „Pflege“ und „Mein Ordner“. Seit 13.12.2026 (Entscheidung David) wird als SoLo
// nur noch diese Fassung ausgeliefert (dazu SoLo Pflege & Rente); Standard ist seit 27.12.2026 start; UMFANG=voll nur noch für den Update-Test von 1.10.0, Code bleibt bis nach dem Pilot.
//  - aus: Bereiche, die diese Fassung ausblendet (Startkachel, Suche, Querverweise, Ordner-Zeilen, Adressen; src/app.js BEREICHE_AUS).
//    Bekannte Bereiche: 'geld' (Geld und Schulden mit Schulden-Liste, Pfändung, Haushaltsplan/Haushaltsbuch, Spartipps), 'ausziehen' („Ich ziehe aus“).
//    WIEDER EINBAUEN: Bereich aus „aus“ und die Module aus „ohne“ (unten) streichen, neu bauen.
//  - ordner: Teile von „Mein Ordner“, die diese Fassung zeigt (fehlt = alle; src/app.js ORDNER_TEILE). Start: 'fristen' (mit Erinnerung) und
//    'antraege' („Meine Anträge“ mit Antragsmappe, Widerspruchsfrist; Entscheidung David 02.12.2026), dazu 'ergebnis' (Zeile „Mein letztes Ergebnis“)
//    und 'pflege' (Zeile „Pflege-Einschätzung“; beide Entscheidung David 13.12.2026). Weitere bekannte Teile (ORDNER_TEILE_ALLE):
//    'vorgaenge' (Liste der Vorgänge, „Weiteren Vorgang anlegen“), 'haushalt', 'schulden', 'pfaendung', 'ausziehen' (Zeilen der Bereiche;
//    zusätzlich muss der Bereich in „aus“ fehlen). SPÄTER FREISCHALTEN: den Teil in die Liste schreiben (eine Zeile), neu bauen.
//    Immer sichtbar, weil technisch nötig: „Von der Beratung bekommen“ (Weitergabe), das Blatt von der Beratung, der Link zu Löschen;
//    die Vorgänge-Liste erscheint trotzdem im Beratungsmodus und sobald es mehr als einen Vorgang gibt (sonst kein Wechsel/Löschen möglich).
//  - sprachOrdner: Texte, die in dieser Fassung anders lauten (src/lang/start/<Sprache>.json und einfach.json; überschreiben die Grundfassung)
//  - sprachenAus: Sprachen, die diese Fassung nicht anbietet (nicht in der Sprachwahl, keine Sprachdaten im Paket; src/app.js SPRACHEN_AUS).
//    Gespeicherte Sprache aus dieser Liste → App startet auf Deutsch mit Hinweis. Zurzeit leer: Somali, Paschtu und Dari sind komplett in der
//    Start-Version (Entscheidung David 02.12.2026, ausdrücklich als Ausnahme ohne muttersprachliche Prüfung; hebt die Ausblendung aus PR #225 auf).
//    Mechanismus bleibt für später (Sprache eintragen = ausblenden).
//  - antragsweg: „Antrag ausfüllen lassen“ (src/antragsweg.js mit akte.js, pdf-ausfuellen.js, antragsweg-app.js; 25.12.2026): nur, wenn true (SoLo Start)
//  - datei, i18n: Dateinamen der Web-Version (dist/solo-start.html), damit die volle Fassung daneben bestehen bleibt
// Gilt nur für SoLo; SoLo Pflege & Rente nutzt UMFANG nicht, blendet aber über VARIANTEN.pflege.aus dieselben Bereiche aus (Geld, Ausziehen).
//  - ohne: Module (wie VARIANTEN.ohne), die diese Fassung gar nicht einbaut. Start (Entscheidung David 13.12.2026, „komplett raus, da wurde noch
//    nichts gespeichert“): Code und Texte von „Geld und Schulden“ (src/geld.js, src/schulden.js, src/haushalt.js) und „Ich ziehe aus“ (src/ausziehen.js)
//    fehlen im Paket; src/app.js prüft window.Geld/Schulden/Haushalt/Ausziehen. Teile in src/app.js selbst (Sparen, Pfändungsrechner) blendet „aus“ aus.
//    Kein Hinweis „Behalten/Löschen“ mehr (in diesen Fassungen wurde dort nie etwas gespeichert).
const OHNE_GELD = ['geld', 'schulden', 'haushalt', 'ausziehen'];
const UMFAENGE = {
  voll: { aus: [] },
  start: { antragsweg: true, aus: ['geld', 'ausziehen'], ohne: OHNE_GELD, ordner: ['fristen', 'antraege', 'aenderung', 'ergebnis', 'pflege'], sprachenAus: [], sprachOrdner: ['start'], datei: 'solo-start.html', i18n: 'i18n-start.js' }
};
const BEREICHE = ['geld', 'ausziehen'];
// Antrag ausfüllen lassen: Reihenfolge im Modul (docs/ANTRAGSFRAGEN.md): Akte und Rechenteile, Fragen-Tabellen (unterhaltsvorschuss vor bildung), Bildschirme; zuletzt src/antragsweg-app.js
const ANTRAGSWEG = ['gleich.js', 'gehoert.js', 'formular-stand.js', 'personen-stand.js', 'pdf-ausfuellen.js', 'akte.js', 'akte-anlagen.js', 'wohngeld-felder.js', 'wohngeld-eigentum.js', 'wohngeld-antrag.js', 'antrag-bogen.js', 'wbs-felder.js', 'wbs-antrag.js', 'uvg-felder.js', 'uvg-antrag.js', 'but-antrag.js', 'kindergeld-weitere.js', 'kindergeld-antrag.js', 'kiz-weitere.js', 'kinderzuschlag-antrag.js', 'kizkurz-antrag.js',
  'elterngeld-antrag.js', 'bafoeg-antrag.js', 'ausweis-antrag.js', 'pflegegrad-antrag.js', 'sozialhilfe-antrag.js', 'rundfunk-antrag.js', 'alg-antrag.js', 'asylblg-antrag.js', 'lpg-antrag.js', 'recht-antrag.js', 'jcmeldung-antrag.js', 'schriftzug.js', 'fragen/gemeinsam.js', 'fragen/jobcenter.js', 'fragen/weiterbewilligung.js', 'fragen/anlagen.js', 'fragen/verzeichnis.js', 'kindergeld-weitere-fragen.js', 'fragen/kindergeld.js', 'kiz-weitere-fragen.js', 'fragen/kinderzuschlag.js', 'fragen/kiz-kurz.js', 'fragen/elterngeld.js',
  'wohngeld-eigentum-fragen.js', 'fragen/wohngeld.js', 'fragen/wbs.js', 'fragen/rundfunk.js', 'fragen/sozialhilfe.js', 'fragen/unterhaltsvorschuss.js', 'fragen/bildung.js', 'fragen/bafoeg.js', 'fragen/ausweis.js', 'fragen/pflegegrad.js', 'fragen/arbeitslosengeld.js', 'fragen/asylbewerberleistungen.js', 'frage-bau.js', 'fragen/landespflegegeld.js', 'recht-fragen.js', 'fragen/beratungshilfe.js', 'fragen/prozesskostenhilfe.js', 'fragen/jcmeldung.js', 'fragen-bekannt.js', 'leistungen-bekannt.js', 'antrag-fertig.js', 'antrag-sprache.js', 'antrag-leseblatt.js', 'antragsfragen.js', 'belege.js', 'belege-seite.js', 'antragsweg.js', 'hauptantrag-fragen.js', 'formulare-paket.js', 'formular-stellen.js', 'formular-ansicht.js', 'formulare-seite.js', 'antrag-konto.js', 'akte-check.js', 'akte-check-app.js', 'rechenweg.js', 'rechenweg-app.js'];
// Dokument-Scanner (docs/DOKUMENT-SCANNER.md; Auftrag David 07.12.2026, in Start AN: Entscheidung David 13.12.2026): „Brief fotografieren“ öffnet in der App
// zuerst den Dokument-Scanner (Android: Google ML Kit Document Scanner über die Play-Dienste, iOS: VisionKit), danach Texterkennung wie bisher. Web unverändert.
// dokumentScanner: false = aus (bisherige Kamera, Hinweis- und Datenschutz-Absatz verborgen). Fehlt = an. SoLo Pflege & Rente: aus (VARIANTEN.pflege.dokumentScanner),
// bis David es dort freigibt. test/test-scanner-schalter.js prüft Schalter, Datenschutz-Absätze und Paketinhalt.
const ORDNER_TEILE_ALLE = ['fristen', 'antraege', 'aenderung', 'ergebnis', 'pflege', 'vorgaenge', 'haushalt', 'schulden', 'pfaendung', 'ausziehen'];
function umfang(u) {
  const name = u || process.env.UMFANG || 'start';
  if (!UMFAENGE[name]) throw new Error('Unbekannter UMFANG: ' + name + ' (bekannt: ' + Object.keys(UMFAENGE).join(', ') + ')');
  const x = UMFAENGE[name];
  x.aus.forEach((b) => { if (!BEREICHE.includes(b)) throw new Error('UMFANG ' + name + ': unbekannter Bereich ' + b); });
  (x.ordner || []).forEach((o) => { if (!ORDNER_TEILE_ALLE.includes(o)) throw new Error('UMFANG ' + name + ': unbekannter Ordner-Teil ' + o); });
  if ('dokumentScanner' in x && typeof x.dokumentScanner !== 'boolean') throw new Error('UMFANG ' + name + ': dokumentScanner muss true oder false sein');
  // Ausfüllhilfe (src/ausfuellhilfe.js, docs/AUSFUELLHILFE.md) und „Werte vom Kontoauszug übernehmen“ (src/kontoauszug.js, docs/KONTOAUSZUG.md):
  // false = aus (Modul nicht im Paket), fehlt = an. In SoLo Start an (Entscheidung David 13.12.2026), in SoLo Pflege & Rente immer aus.
  if ('ausfuellhilfe' in x && typeof x.ausfuellhilfe !== 'boolean') throw new Error('UMFANG ' + name + ': ausfuellhilfe muss true oder false sein');
  if ('kontoauszug' in x && typeof x.kontoauszug !== 'boolean') throw new Error('UMFANG ' + name + ': kontoauszug muss true oder false sein');
  (x.sprachenAus || []).forEach((l) => { if (!LANGS.includes(l) || l === 'de') throw new Error('UMFANG ' + name + ': unbekannte oder unzulässige Sprache ' + l); });
  return Object.assign({ id: name }, x);
}
function variante(v, u) {
  const name = v || process.env.VARIANTE || 'solo';
  if (!VARIANTEN[name]) throw new Error('Unbekannte VARIANTE: ' + name + ' (bekannt: ' + Object.keys(VARIANTEN).join(', ') + ')');
  const vari = Object.assign({ id: name }, VARIANTEN[name]);
  const um = name === 'solo' ? umfang(u) : Object.assign({}, umfang('voll'), vari.sprachenAus ? { sprachenAus: vari.sprachenAus } : {}, vari.aus ? { aus: vari.aus.slice() } : {}, 'dokumentScanner' in vari ? { dokumentScanner: vari.dokumentScanner } : {});
  um.aus.forEach((b) => { if (!BEREICHE.includes(b)) throw new Error('VARIANTE ' + name + ': unbekannter Bereich ' + b); });
  vari.umfang = um;
  vari.ohne = [...new Set(vari.ohne.concat(um.ohne || []))];
  if (um.id !== 'voll') {
    vari.sprachOrdner = vari.sprachOrdner.concat(um.sprachOrdner || []);
    if (um.datei) vari.datei = um.datei;
    if (um.i18n) vari.i18n = um.i18n;
  }
  return vari;
}

const read = (f) => fs.readFileSync(path.join(SRC, f), 'utf8');

// Kommentare aus den ausführbaren Skriptblöcken entfernen (Startgröße). Sicher: Die Kommentarstellen liefert der
// JavaScript-Parser espree (kommt mit ESLint), also nie Text in Zeichenketten oder Vorlagen. Lizenz-/Copyright-Kommentare bleiben.
// Datenblöcke (<script type="application/json">) bleiben unberührt. Lässt sich ein Block nicht parsen, bleibt er unverändert.
function ohneKommentare(html) {
  let espree;
  try { espree = require('espree'); } catch (e) { console.warn('Hinweis: espree fehlt, Kommentare bleiben (npm install)'); return html; }
  return html.replace(/<script>([\s\S]*?)<\/script>/g, (m, code) => {
    let ast;
    try { ast = espree.parse(code, { comment: true, range: true, ecmaVersion: 'latest', sourceType: 'script' }); } catch (e) {
      console.warn('Hinweis: Skriptblock nicht parsebar, Kommentare bleiben: ' + e.message); return m;
    }
    let aus = '', pos = 0;
    ast.comments.forEach((k) => {
      if (k.type === 'Block' && /^!|@license|@preserve|copyright|lizenz|license/i.test(k.value)) return;
      aus += code.slice(pos, k.range[0]) + (k.type === 'Block' ? (k.value.includes('\n') ? '\n' : ' ') : '');
      pos = k.range[1];
    });
    aus += code.slice(pos);
    // Leerraum außerhalb der Kommentare bleibt unverändert (Vorlagen-Zeichenketten könnten Leerzeilen enthalten; Zeilenumbrüche: ASI gleich)
    return '<script>' + aus + '</script>';
  });
}

// Einfache Sprache: src/lang/einfach/*.json (Dateien mit Unterstrich, z. B. _test.json, werden übersprungen) zu einem Objekt
// I18N_EINFACH zusammenführen. Nur Schlüssel, die es in de.json gibt; andere Schlüssel und Nicht-Texte werden mit Warnung verworfen.
// Wert "=": Der Standardtext ist schon einfach (kurze Beschriftung, Name, Betrag). Er wird nicht doppelt ausgeliefert;
// t() nimmt dann den Standardtext. So hat jeder Schlüssel einen Eintrag (Prüfung: test/test-einfach-vollstaendig.js).
function einfachSource(de, vari) {
  const dir = path.join(SRC, 'lang', 'einfach');
  const out = {};
  const zusatz = ((vari && vari.sprachOrdner) || []).map((o) => path.join(SRC, 'lang', o, 'einfach.json')).filter((f) => fs.existsSync(f));
  zusatz.forEach((f) => { const o = JSON.parse(fs.readFileSync(f, 'utf8')); Object.keys(o).forEach((k) => { if (Object.prototype.hasOwnProperty.call(de, k) && typeof o[k] === 'string' && o[k] !== '=') out[k] = o[k]; }); });
  if (fs.existsSync(dir)) {
    // Texte weggelassener Module und Texte anderer Varianten (z. B. einfach/senioren.json nur in SoLo Pflege) nicht ausliefern
    const aktiv = (vari && vari.sprachOrdner) || [];
    const fremd = [...new Set(Object.values(VARIANTEN).flatMap((v) => v.sprachOrdner))].filter((o) => !aktiv.includes(o));
    const ohne = (vari && vari.ohne || []).filter((m) => m !== 'haushalt' || ohneHaushaltTexte(vari)).concat(fremd);
    if (vari && vari.umfang && vari.umfang.dokumentScanner === false) ohne.push('scanner'); // einfach/scanner.json nur mit Dokument-Scanner
    // Schlüssel der Textordner weggelassener Module (src/lang/<Modul>/de.json): ohne Warnung überspringen, auch wenn sie in anderen einfach-Dateien stehen
    const ohneTexte = new Set(ohne.filter((m) => m !== 'haushalt' || ohneHaushaltTexte(vari)).flatMap((m) => { const f = path.join(SRC, 'lang', m, 'de.json'); return fs.existsSync(f) ? Object.keys(JSON.parse(fs.readFileSync(f, 'utf8'))) : []; }));
    fs.readdirSync(dir).filter((f) => f.endsWith('.json') && !f.startsWith('_') && !ohne.some((m) => f.startsWith(m))).sort().forEach((f) => {
      const o = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
      Object.keys(o).forEach((k) => {
        if (!Object.prototype.hasOwnProperty.call(de, k) && ohneTexte.has(k)) return; // Text eines Moduls, das diese Fassung nicht einbaut
        if (!Object.prototype.hasOwnProperty.call(de, k)) { console.warn('Warnung: Einfache Sprache (' + f + '): Schlüssel nicht in de.json: ' + k); return; }
        if (typeof o[k] !== 'string') { console.warn('Warnung: Einfache Sprache (' + f + '): Wert ist kein Text: ' + k); return; }
        if (o[k] === '=') return; // Standardtext gilt
        if (!(k in out)) out[k] = o[k]; // Variante (oben) hat Vorrang
      });
    });
  }
  return out;
}

// Pflege-Texte (src/lang/pflege), die nur SoLo ausliefert, nicht SoLo Pflege & Rente (dort bis zur muttersprachlichen Prüfung Deutsch mit Hinweis)
const PFLEGE_NUR_SOLO = ['so', 'ps'];
// Texte von Modulen, die eine Fassung nicht einbaut (VARIANTEN.ohne, UMFAENGE.ohne): Haushaltsplan-Texte nutzt auch „Geld“ (nur weg, wenn beide fehlen);
// aus der Schulden-Liste bleibt nichts (Entscheidung David 13.12.2026: auch kein Hinweis auf Schuldnerberatung in der Pflege-App)
const SCHULDEN_BLEIBT = [];
function ohneHaushaltTexte(vari) { return !!(vari && vari.ohne.includes('haushalt') && vari.ohne.includes('geld')); }
function sprachObjekte(vari) {
  const all = {};
  LANGS.forEach((l) => { all[l] = JSON.parse(read(path.join('lang', l + '.json'))); });
  // Haushaltsplan (src/haushalt.js): eigene Sprachdateien src/lang/haushalt/<Sprache>.json, Schlüssel „hb.*“ (getrennt, damit andere Arbeiten nicht kollidieren)
  // (auch von „Geld“ genutzt: fehlen beide Module, fehlen die Texte)
  if (!ohneHaushaltTexte(vari)) LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'haushalt', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // „Ich ziehe aus“ (src/ausziehen.js): eigene Sprachdateien src/lang/ausziehen/<Sprache>.json, Schlüssel „az.*“
  if (!(vari && vari.ohne.includes('ausziehen'))) LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'ausziehen', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Schulden-Liste (src/schulden.js): eigene Sprachdateien src/lang/schulden/<Sprache>.json, Schlüssel „sl.*“
  // Ohne Modul schulden nur SCHULDEN_BLEIBT: der Link „Beratungsstelle in Ihrer Nähe suchen“ (externes Verzeichnis) auf der Pflege-Seite „Geld zum Leben“
  LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'schulden', l + '.json'); if (!fs.existsSync(f)) return; const o = JSON.parse(fs.readFileSync(f, 'utf8')); if (vari && vari.ohne.includes('schulden')) Object.keys(o).forEach((k) => { if (!SCHULDEN_BLEIBT.includes(k)) delete o[k]; }); Object.assign(all[l], o); });
  // Fristen in „Mein Ordner“ (src/fristen.js): eigene Sprachdateien src/lang/fristen/<Sprache>.json, Schlüssel „fri.*“
  LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'fristen', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Nachträge aus der Prüfung mit frischen Augen (Brief prüfen, Ergebnis, Sprachwahl): src/lang/zusatz/<Sprache>.json (getrennt, damit parallele Arbeiten nicht kollidieren)
  LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'zusatz', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // „Meine Anträge“ in „Mein Ordner“ (src/antraege.js): src/lang/antraege/<Sprache>.json, Schlüssel „ant.*“ (nicht in SoLo Pflege)
  if (!(vari && vari.ohne.includes('antraege'))) LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'antraege', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Texte neuer Karten (Hilfe zum Lebensunterhalt, Landeserziehungsgeld; 25.11.2026): src/lang/karten/<Sprache>.json
  LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'karten', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Leistungs-Check Schritt für Schritt (src/schritte.js): eigene Sprachdateien src/lang/schritte/<Sprache>.json, Schlüssel „sf.*“
  LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'schritte', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // „Für Klient zusammenstellen“ (src/klient.js): eigene Sprachdateien src/lang/klient/<Sprache>.json, Schlüssel „kb.*“
  LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'klient', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Pflege (Übersicht, Erklärseite, Pflegegrad-Einschätzung): src/lang/pflege/<Sprache>.json, Schlüssel „pfl.*“
  // Somali und Paschtu nur in SoLo (Entscheidung David 02.12.2026); SoLo Pflege & Rente zeigt Pflege dort weiter auf Deutsch (eigene Entscheidung)
  LANGS.filter((l) => !(vari && vari.id === 'pflege' && PFLEGE_NUR_SOLO.includes(l))).forEach((l) => { const f = path.join(SRC, 'lang', 'pflege', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Suche auf der Startseite (src/suche.js): Texte src/lang/suche/<Sprache>.json, Schlüssel „su.*“
  LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'suche', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Ergebnisseite (Nächster Schritt, „Jetzt angeben“, Geprüft-Siegel; UX-Benchmark 1.12.2026): src/lang/ergebnis/<Sprache>.json, Schlüssel „erg.*“
  LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'ergebnis', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Sicherheitsnetz für Übersetzungen (src/denetz.js): Texte src/lang/denetz/<Sprache>.json, Schlüssel „dn.*“
  LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'denetz', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Anonyme Statistik für Beratungsstellen (src/statistik.js): src/lang/statistik/de.json, Schlüssel „st.*“; nur Deutsch (NUR_DEUTSCH)
  LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'statistik', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Berater-Startseite „Fälle“ (src/faelle.js, 13.12.2026): src/lang/faelle/<Sprache>.json, Schlüssel „bw.*“ (nur Berater, keine Einfache Sprache; nicht in SoLo Pflege & Rente: dort kein Beratungsmodus, keine Sie-Fassung nötig)
  if (!(vari && vari.id === 'pflege')) LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'faelle', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // PC-Ansicht für Ratsuchende (src/pc-ansicht.js, 25.12.2026): Schlüssel „pc.*“
  if (!(vari && vari.id === 'pflege')) LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'pc', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Ohne Bescheid-Prüfung (Ratsuchende, Entscheidung David 29.12.2026): src/lang/ohne/<Sprache>.json. Schlüssel „o.<Schlüssel>“ ersetzen in t() (src/app.js) den Standardtext,
  // solange Lizenz und Beratungsmodus fehlen. src/lang/ohne-namen/de.json: reine Umbenennungen „Frist“ → „Termin“, nur Deutsch (NUR_DEUTSCH)
  if (!(vari && vari.id === 'pflege')) LANGS.forEach((l) => { Object.assign(all[l], JSON.parse(read(path.join('lang', 'ohne', l + '.json')))); if (l === 'de') Object.assign(all.de, JSON.parse(read(path.join('lang', 'ohne-namen', 'de.json')))); });
  // Datenschutz und Sicherheit (Geräteschlüssel, Weitergabe-Code, Angebot „automatisch löschen“; Dezember 2026): src/lang/sicherheit/<Sprache>.json, Schlüssel „sich.*“ und „kw.code.*“, „kw.imp.code*“
  LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'sicherheit', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // „Lohnt sich mehr Arbeit?“ (src/mehrarbeit.js, ma.*) und Beratungsstellen per PLZ (src/beratung.js, bst.*): src/lang/funktionen/<Sprache>.json
  LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'funktionen', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Gemeinsame Bausteine (src/bausteine.js: Fehler, Hilfe, Leiste unten): src/lang/bausteine/<Sprache>.json, Schlüssel „fe.*“, „hilfe.*“
  LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'bausteine', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Zuständige Stellen bundesweit (src/behoerden.js, Portalverbund): src/lang/behoerden/<Sprache>.json, Schlüssel „beh.*“
  LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'behoerden', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Dokument-Scanner vor der Texterkennung (src/app.js DOKUMENT_SCANNER, docs/DOKUMENT-SCANNER.md): src/lang/scanner/<Sprache>.json, Schlüssel „el.seiten“
  if (!(vari && vari.umfang && vari.umfang.dokumentScanner === false)) LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'scanner', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Ausfüllhilfe: src/lang/ausfuellhilfe/<Sprache>.json, Schlüssel „afh.*“ (Deutsch und Einfache Sprache im Modul); nur, wenn das Modul im Paket ist
  if (!(vari && (vari.id !== 'solo' || (vari.umfang && vari.umfang.ausfuellhilfe === false)))) LANGS.forEach((l) => { const f = path.join(SRC, 'lang', 'ausfuellhilfe', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Kontoauszug: src/lang/kontoauszug/<Sprache>.json, Schlüssel „kto.*“ (nur Fremdsprachen; Deutsch und Einfache Sprache im Modul); nur mit Modul
  if (!(vari && (vari.id !== 'solo' || (vari.umfang && vari.umfang.kontoauszug === false)))) LANGS.filter((l) => l !== 'de').forEach((l) => { const f = path.join(SRC, 'lang', 'kontoauszug', l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); });
  // Variante (z. B. SoLo Pflege): eigene Texte, zuletzt (überschreiben die Grundfassung)
  ((vari && vari.sprachOrdner) || []).forEach((o) => LANGS.forEach((l) => { const f = path.join(SRC, 'lang', o, l + '.json'); if (fs.existsSync(f)) Object.assign(all[l], JSON.parse(fs.readFileSync(f, 'utf8'))); }));
  return all;
}
// Fachsprache für Beratungsstellen (src/lang/fach/de.json, nur Deutsch, nur SoLo): sachliche Fassung ohne Anrede; t() in src/app.js nimmt sie nur im Beratungsmodus am PC.
// Gleiche Platzhalter, Zahlen und Paragrafen wie der Grundtext (test/test-fachsprache.js). Fehlt ein Schlüssel hier, gilt der Grundtext.
function fachSource(de, vari) {
  if (vari && vari.id === 'pflege') return {};
  const o = JSON.parse(read(path.join('lang', 'fach', 'de.json')));
  return Object.fromEntries(Object.entries(o).filter(([k]) => Object.prototype.hasOwnProperty.call(de, k)));
}
// Alle 13 Sprachen vollständig (dist/i18n.js für die Tests)
function i18nSource(vari) {
  const all = sprachObjekte(vari);
  return 'const I18N = ' + JSON.stringify(all) + ';\nconst I18N_EINFACH = ' + JSON.stringify(einfachSource(all.de, vari)) + ';\nif (typeof module !== "undefined") module.exports = I18N;\n';
}

// Sprachen nur bei Bedarf (src/sprachladen.js, Entscheidung David 21.11.2026): im Startskript nur Deutsch vollständig, von den
// anderen Sprachen nur meta.* (Name, Schreibrichtung). Die übrigen Texte je Sprache:
//  - Web: JSON-Datenblöcke in derselben HTML-Datei (werden nicht ausgeführt, erst beim Wechsel geparst; „<“ maskiert, damit kein </script> entsteht)
//  - App (opts.native): Dateien lang/<Sprache>.js (schreibt scripts/build-app.js ins App-Paket)
function i18nGeteilt(native, vari) {
  const all = sprachObjekte(vari), start = {}, sprachen = {};
  const aus = (vari && vari.umfang && vari.umfang.sprachenAus) || []; // Umfang: ausgeblendete Sprachen nicht ausliefern (i18nSource für Tests bleibt vollständig)
  LANGS.filter((l) => !aus.includes(l)).forEach((l) => {
    if (l === 'de') { start.de = all.de; return; }
    start[l] = Object.fromEntries(Object.entries(all[l]).filter(([k]) => k.startsWith('meta.')));
    sprachen[l] = all[l];
  });
  // Einfache Sprache (nur Deutsch, nur nach Einschalten): Web als gepackter Datenblock am Dateiende (src/sprachladen.js, einfach()), spart ~230 KB beim Start
  const einfach = einfachSource(all.de, vari);
  const js = 'const I18N = ' + alsJson(JSON.stringify(start)) + ';\nconst I18N_EINFACH = ' + (native ? alsJson(JSON.stringify(einfach)) : '{}') + ';\nconst I18N_FACH = ' + alsJson(JSON.stringify(fachSource(all.de, vari))) + ';\n' +
    'const SPRACH_QUELLE = ' + JSON.stringify(native ? 'datei' : 'eingebettet') + ';\n' + read('sprachladen.js') + 'if (typeof module !== "undefined") module.exports = I18N;\n';
  const maske = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
  // Web: komprimiert (Deflate, Base64), entpackt in src/sprachladen.js (Leistungs-Benchmark 01.12.2026: Datei 7,6 → etwa 4,5 MB)
  const packe = (o) => { const roh = Buffer.from(JSON.stringify(o), 'utf8'); return JSON.stringify(['deflate-raw', roh.length, zlib.deflateRawSync(roh, { level: 9 }).toString('base64')]); };
  const bloecke = native ? '' : Object.keys(sprachen).map((l) => '<script type="application/json" id="solo-sprache-' + l + '">' + packe(sprachen[l]) + '</script>\n').join('') +
    '<script type="application/json" id="solo-daten-einfach">' + packe(einfach) + '</script>\n';
  const dateien = native ? Object.fromEntries(Object.keys(sprachen).map((l) => [l + '.js', 'SprachLaden.dazu(' + JSON.stringify(l) + ', ' + maske(sprachen[l]) + ');\n'])) : {};
  return { js, bloecke, dateien };
}

// src/lang/antragsweg/<Sprache>.json: { deutscher Text: Übersetzung }. Fehlt etwas, steht '' da und die App zeigt Deutsch (tools/antrag-texte.js nennt die Lücken)
function antragsTexte(vari) {
  const ordner = path.join(SRC, 'lang', 'antragsweg'), aus = (vari.umfang.sprachenAus) || [], sprachen = {}, alle = new Set();
  LANGS.filter((l) => l !== 'de' && !aus.includes(l) && fs.existsSync(path.join(ordner, l + '.json'))).forEach((l) => { sprachen[l] = JSON.parse(fs.readFileSync(path.join(ordner, l + '.json'), 'utf8')); Object.keys(sprachen[l]).forEach((k) => alle.add(k)); });
  const liste = [...alle].sort(), o = {}; if (!liste.length) return o; o['de-schluessel'] = liste;
  Object.keys(sprachen).forEach((l) => { o[l] = liste.map((k) => sprachen[l][k] || ''); }); return o;
}
// Optional: PLZ-Daten (content/plz-data.json). Fehlen sie, bleibt das PLZ-Feld ausgeblendet.
function plzData() { return jsonData('plz-data.json'); }
// Web (Startgröße 05.12.2026): Im Startskript nur der kleine Teil (stand, bl, blNamen) mit gepackt: true; die große
// Liste (plz, kreise, etwa 590 KB) als gepackter Datenblock solo-daten-plz vor den Skripten (beim Start schon im DOM, aber nicht geparst).
// src/plz.js entpackt ihn synchron bei der ersten Abfrage einer PLZ (offline, wie Sprachen und Portalverbund). App: genauso (index.html, seit 06.12.2026).
function plzGeteilt() {
  const roh = plzData();
  if (roh === 'null') return { start: 'null', block: '' };
  const o = JSON.parse(roh), gross = { plz: o.plz, kreise: o.kreise, stufen27: o.stufen27 }, klein = {};
  Object.keys(o).forEach((k) => { if (!(k in gross)) klein[k] = o[k]; });
  klein.gepackt = true;
  const b = Buffer.from(JSON.stringify(require('../src/plz.js').spalten(gross)), 'utf8'); // Spaltenform: kleiner, in der App wieder zusammengesetzt
  const block = '<script type="application/json" id="solo-daten-plz">' + JSON.stringify(['deflate-raw', b.length, zlib.deflateRawSync(b, { level: 9 }).toString('base64')]) + '</script>\n';
  return { start: JSON.stringify(klein), block };
}
// Optional: Behördenverzeichnis Bayern (content/behoerden-bayern.json). Fehlt es, nennt die App nur die Art der Stelle.
// Dazu Stellen außerhalb Bayerns (content/behoerden-deutschland.json: Name und Website, noch ohne Anschrift) als Feld „de“.
function behoerdenData() {
  const by = jsonData('behoerden-bayern.json');
  if (by === 'null') return by;
  const o = JSON.parse(by);
  const de = jsonData('behoerden-deutschland.json');
  if (de !== 'null') o.de = JSON.parse(de);
  return JSON.stringify(o);
}
// Bundesweit je Gemeinde aus dem Portalverbund (content/behoerden-pvog.json, tools/build-behoerden-pvog.js): als JSON-Datenblock
// (wird beim Start nicht geparst; src/behoerden.js liest ihn beim ersten Bedarf). Base64 enthält kein „<“.
function behoerdenPvogBlock() {
  const pv = jsonData('behoerden-pvog.json');
  if (pv === 'null') return '';
  // deflate (Stufe 9) + Base64 im Format der gepackten Sprachblöcke ["deflate-raw", Länge, Base64]: etwa 0,35 statt 1,1 MB in der Datei;
  // src/behoerden.js entpackt beim ersten Bedarf (synchron)
  const roh = Buffer.from(pv, 'utf8');
  const inhalt = JSON.stringify(['deflate-raw', roh.length, require('zlib').deflateRawSync(roh, { level: 9 }).toString('base64')]);
  return '<script type="application/json" id="solo-daten-behoerden">' + inhalt + '</script>\n';
}
// App (opts.native): eigene Datei daten/behoerden-pvog.json im Paket (scripts/build-app.js), Hinweis per <meta>; src/behoerden.js lädt sie
// beim ersten Bedarf aus dem Paket (ohne Netz). So zählt sie nicht zum Start (keine Inline-Datenblöcke unter der CSP der App).
function behoerdenPvogMeta() {
  return fs.existsSync(path.join(ROOT, 'content', 'behoerden-pvog.json')) ? '<meta name="solo-behoerden-pvog" content="daten/behoerden-pvog.json">\n' : '';
}
function jsonData(name) {
  const f = path.join(ROOT, 'content', name);
  return fs.existsSync(f) ? JSON.stringify(JSON.parse(fs.readFileSync(f, 'utf8'))) : 'null';
}

// Große Datenobjekte im Startskript als JSON.parse('…') statt als Objekt-Literal: V8 liest JSON deutlich schneller als JavaScript
// (v8.dev/blog/cost-of-javascript-2019, „JSON.parse“). Gleicher Inhalt; „<“ maskiert, damit nie </script> im Text steht.
// Zeichenkette in einfachen Anführungszeichen (JSON enthält viele " und kaum '): nur \\, ' und < maskieren; Zeilenumbrüche gibt es in JSON.stringify nicht.
function alsJson(json) { return json === 'null' ? 'null' : "JSON.parse('" + json.replace(/[\\'<\u2028\u2029]/g, (c) => (c === '<' ? '\\u003c' : c === '\u2028' ? '\\u2028' : c === '\u2029' ? '\\u2029' : '\\' + c)) + "')"; }

// Prüfpaket (Brief prüfen): Abschnitte, Stile und Bausteine aus erweiterungen/ – eine Quelle für App und Vorschau.
// Die Abschnitte stehen in erweiterungen/vorschau.html; die Stile werden auf .pp beschränkt, damit sie die App nicht verändern.
const ERW = (f) => fs.readFileSync(path.join(ROOT, 'erweiterungen', f), 'utf8');
const PP_ABSCHNITTE = ['p-pflege', 'p-bescheid', 'p-gsa', 'p-wg', 'p-kiz', 'p-nk', 'p-andere'];
function ppAbschnitt(html, id) {
  const a = html.indexOf('<section id="' + id + '"');
  if (a < 0) throw new Error('Prüfpaket: Abschnitt fehlt: ' + id);
  const e = html.indexOf('</section>', a);
  return html.slice(a, e + 10).replace(/ role="tabpanel" aria-labelledby="[^"]*"/, '').replace(/^(<section id="[^"]*")( hidden)?/, '$1 class="pp-teil" hidden');
}
// Einfacher Stil-Umschreiber: jede Regel bekommt .pp davor; Seitenregeln (:root, body, *, .wrap, Reiter) entfallen, die App hat eigene
function ppStile(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const raus = /^(:root|body|\*|\.wrap|h1|nav\b|nav\[|:focus-visible)/;
  const regel = (sel, body) => {
    const teile = sel.split(',').map((x) => x.trim()).filter((x) => x && !raus.test(x));
    return teile.length ? teile.map((x) => '.pp ' + x.replace(/^nav button, /, '')).join(', ') + ' {' + body + '}' : '';
  };
  let out = '', i = 0;
  while (i < css.length) {
    const auf = css.indexOf('{', i); if (auf < 0) break;
    const kopf = css.slice(i, auf).trim();
    if (kopf.startsWith('@media')) {
      let tiefe = 1, j = auf + 1; while (tiefe && j < css.length) { if (css[j] === '{') tiefe++; else if (css[j] === '}') tiefe--; j++; }
      const innen = css.slice(auf + 1, j - 1);
      if (!/prefers-color-scheme/.test(kopf)) { const r = ppStile(innen); if (r.trim()) out += kopf + ' {\n' + r + '}\n'; }
      i = j; continue;
    }
    const zu = css.indexOf('}', auf);
    const r = regel(kopf, css.slice(auf + 1, zu)); if (r) out += '  ' + r + '\n';
    i = zu + 1;
  }
  return out;
}
function pruefpaket() {
  const html = ERW('vorschau.html');
  const stil = html.match(/<style>([\s\S]*?)<\/style>/);
  if (!stil) throw new Error('Prüfpaket: Stile fehlen in vorschau.html');
  const teile = PP_ABSCHNITTE.map((id) => ppAbschnitt(html, id)).join('\n');
  // Einfache Sprache der Pflege-Einschätzung (src/lang/einfach/pflege/pflege.json, liest pflege-fragen.js als PFLEGE_EINFACH)
  const pe = path.join(SRC, 'lang', 'einfach', 'pflege', 'pflege.json');
  const pflegeEinfach = 'const PFLEGE_EINFACH = ' + (fs.existsSync(pe) ? JSON.stringify(JSON.parse(fs.readFileSync(pe, 'utf8'))) : 'null') + ';\n';
  const js = pflegeEinfach + ['pflege.js', 'pflege-fragen.js', 'pflege-assistent.js', 'brief-lesen.js', 'kostensenkung.js', 'pflege-import.js', 'bescheid-sgb2.js', 'bescheid-gsa.js', 'bescheid-wg.js', 'bescheid-kiz.js', 'fristen.js', 'widerspruch.js', 'nebenkosten.js', 'lizenz.js', 'profi.js', 'vorschau.js'].map(ERW).join('\n')
    // Profi-Lizenz (Entscheidung David 02.12.2026): nur der ÖFFENTLICHE Schlüssel kommt in die App
    .replace('/*PROFISCHLUESSEL*/null', () => JSON.stringify(JSON.parse(ERW('lizenz-schluessel.json'))))
    // Gesperrte Lizenznummern (tools/lizenz.js sperren, Weg A 13.12.2026): wirken mit jedem Update
    .replace('/*SPERRLISTE*/[]', () => JSON.stringify(JSON.parse(ERW('lizenz-sperrliste.json')).gesperrt.map(String)));
  return { teile, css: ppStile(stil[1]), js };
}

// Einfache Sprache für „Brief prüfen“: Wörterbuch src/lang/einfach/brief/brief.json (Schlüssel = deutscher Standardtext), liest vorschau.js als BRIEF_EINFACH
function briefEinfachJs() {
  const f = path.join(SRC, 'lang', 'einfach', 'brief', 'brief.json');
  if (!fs.existsSync(f)) return 'const BRIEF_EINFACH = null;\n';
  // nur eigene einfache Fassungen ausliefern; "=" (Standardtext gilt) braucht die App nicht
  const texte = Object.fromEntries(Object.entries(JSON.parse(fs.readFileSync(f, 'utf8')).texte).filter(([, v]) => v !== '='));
  return 'const BRIEF_EINFACH = ' + alsJson(JSON.stringify({ texte })) + ';\n';
}
// Sie-Ebene für „Brief prüfen“ (nur SoLo Pflege & Rente): Wörterbuch src/lang/sie/brief/brief.json (Schlüssel = deutscher Du-Text), liest vorschau.js als BRIEF_SIE
function briefSieJs(vari) {
  const f = path.join(SRC, 'lang', 'sie', 'brief', 'brief.json');
  if (!vari || !vari.sprachOrdner.includes('sie') || !fs.existsSync(f)) return 'const BRIEF_SIE = null;\n';
  return 'const BRIEF_SIE = ' + alsJson(JSON.stringify({ texte: JSON.parse(fs.readFileSync(f, 'utf8')).texte })) + ';\n';
}

// Alltagswörter und alte Namen für die Suche: src/lang/suche/woerter/<Sprache>.json ({ Ziel-ID: [Wörter] }), in src/suche.js eingesetzt
// Fassungen ohne „Geld und Schulden“ (UMFANG=start, SoLo Pflege & Rente): Wörter zu Inkasso und Mahnbescheid führen zu „Anderer Brief“ (dort stehen beide Briefarten erklärt)
// Weiche Trennstellen für deutsche Überschriften (src/trennung.js, Marke /*TRENNSTELLEN*/''): Tabelle aus allen deutschen Texten dieser
// Fassung (Grundtexte, Einfache Sprache, Vorlage, Prüfpaket), berechnet von tools/trennstellen.js (Wörterbuch dictionary-de)
function trennungJs(vari, extra) {
  const js = read('trennung.js');
  if (!js.includes("/*TRENNSTELLEN*/''")) throw new Error("Marke /*TRENNSTELLEN*/'' fehlt in src/trennung.js");
  const de = sprachObjekte(vari).de;
  const texte = [de, einfachSource(de, vari), read('template.html'), vari.teile ? read(path.join('variante', vari.teile)) : ''].concat((vari.skripte || []).filter((f) => fs.existsSync(path.join(SRC, f))).map((f) => read(f)), extra || []);
  const t = require(path.join(ROOT, 'tools', 'trennstellen.js')).tabelle(texte);
  return js.replace("/*TRENNSTELLEN*/''", () => JSON.stringify(t));
}
function sucheJs(vari) {
  const dir = path.join(SRC, 'lang', 'suche', 'woerter'), w = {};
  LANGS.forEach((l) => { const f = path.join(dir, l + '.json'); if (fs.existsSync(f)) w[l] = JSON.parse(fs.readFileSync(f, 'utf8')); });
  if (vari && vari.umfang && vari.umfang.aus.includes('geld')) Object.keys(w).forEach((l) => { w[l]['b-an'] = [...new Set((w[l]['b-an'] || []).concat(w[l]['g-inkasso'] || [], w[l]['g-mahn'] || []))]; });
  const js = read('suche.js');
  if (!js.includes('/*SUCHWOERTER*/null')) throw new Error('Marke /*SUCHWOERTER*/ fehlt in src/suche.js');
  return js.replace('/*SUCHWOERTER*/null', () => JSON.stringify(w));
}

// Sicherheitsnetz für Übersetzungen: zentrale Liste src/lang/denetz/wichtig.json in src/denetz.js einsetzen (Marke /*WICHTIG*/null)
// vari: Liste der wichtigen Schlüssel schon beim Bauen ermitteln (W.vorab, gleiche Regeln wie istWichtig in src/denetz.js), spart den ersten Sprachwechsel ~10–30 ms
function denetzJs(vari) {
  const js = read('denetz.js');
  if (!js.includes('/*WICHTIG*/null')) throw new Error('Marke /*WICHTIG*/ fehlt in src/denetz.js');
  const w = JSON.parse(read(path.join('lang', 'denetz', 'wichtig.json')));
  Object.keys(w).forEach((k) => { if (k.startsWith('_')) delete w[k]; });
  if (vari) {
    const de = sprachObjekte(vari).de, text = w.textmuster ? new RegExp(w.textmuster) : null;
    const sch = (w.schluessel || []).map((r) => new RegExp(r)), nie = (w.nie || []).map((r) => new RegExp(r));
    w.vorab = Object.keys(de).filter((key) => { const v = de[key]; return typeof v === 'string' && !!v && !nie.some((r) => r.test(key)) && (sch.some((r) => r.test(key)) || (!!text && text.test(v))); });
  }
  return js.replace('/*WICHTIG*/null', () => JSON.stringify(w));
}

// Teile der Variante in die Vorlage einsetzen (Marken in src/template.html); in der Grundfassung fallen die Marken weg
function varianteVorlage(html, vari) {
  let teile = { start: '', ansicht: '', stil: '' };
  if (vari.teile) {
    const q = fs.readFileSync(path.join(SRC, 'variante', vari.teile), 'utf8');
    for (const k of Object.keys(teile)) {
      const m = q.match(new RegExp('<!--TEIL ' + k + '-->\\n([\\s\\S]*?)(?=<!--TEIL |$)'));
      if (!m) throw new Error('Variante ' + vari.id + ': TEIL ' + k + ' fehlt in src/variante/' + vari.teile);
      teile[k] = m[1];
    }
  }
  // Impressum, Datenschutz-Kurzfassung und Hinweis in #legal: Die Variante ersetzt die SoLo-Absätze (Du-Form, Name „SoLo – Sozialleistungslotse“)
  // durch ihre eigenen (TEIL legal, TEIL hinweis). Die Vorlage bleibt unverändert; Lizenzen und Lizenztexte gelten für beide.
  if (vari.teile) {
    const q = fs.readFileSync(path.join(SRC, 'variante', vari.teile), 'utf8');
    const teil = (k) => { const m = q.match(new RegExp('<!--TEIL ' + k + '-->\\n([\\s\\S]*?)(?=<!--TEIL |$)')); return m ? m[1] : null; };
    const ersetze = (von, bis, x, was) => {
      const a = html.indexOf(von), b = a < 0 ? -1 : html.indexOf(bis, a);
      if (a < 0 || b < 0 || html.indexOf(von, a + 1) >= 0) throw new Error('Variante ' + vari.id + ': ' + was + ' in src/template.html nicht (eindeutig) gefunden');
      html = html.slice(0, a) + x + html.slice(b);
    };
    const legal = teil('legal'), hinweis = teil('hinweis');
    if (legal) ersetze('      <h3>Impressum (§ 5 DDG)</h3>\n', '      <h3>Lizenzen</h3>\n', legal, 'Impressum bis Lizenzen');
    if (hinweis) ersetze('      <h3>Hinweis</h3>\n      <p>SoLo gibt eine allgemeine Orientierung', '      </div>\n    </section>', hinweis, 'Abschnitt Hinweis');
  }
  const marken = [['<!--VAR-START-->\n', teile.start], ['<!--VAR-ANSICHT-->\n', teile.ansicht], ['/*VAR-STIL*/\n', teile.stil]];
  for (const [m, x] of marken) { if (!html.includes(m)) throw new Error('Marke ' + m.trim() + ' fehlt in src/template.html'); html = html.replace(m, () => x); }
  const js = vari.skripte.map((f) => (fs.existsSync(path.join(SRC, f)) ? read(f) : '')).join('\n');
  if (!html.includes('<script>\n/*VARJS*/\n</script>\n')) throw new Error('Marke /*VARJS*/ fehlt in src/template.html');
  html = html.replace('<script>\n/*VARJS*/\n</script>\n', () => (js.trim() ? '<script>\n' + js + '\n</script>\n' : ''));
  if (vari.titel) {
    const alt = '<span class="titel">SoLo <span class="sub">Sozial&shy;leistungs&shy;lotse</span></span>';
    if (!html.includes(alt)) throw new Error('Variante: App-Titel in src/template.html nicht gefunden');
    html = html.replace(alt, () => '<span class="titel">' + vari.titel + '</span>');
    if (!html.includes('<title>SoLo – Sozialleistungslotse</title>')) throw new Error('Variante: <title> in src/template.html nicht gefunden');
    html = html.replace('<title>SoLo – Sozialleistungslotse</title>', () => '<title>' + vari.name.replace(/&/g, '&amp;') + '</title>');
  }
  return html;
}

// opts.native: Store-App (Android/iOS) statt Web; opts.variante: 'solo' (Standard) oder 'pflege' (sonst Umgebungsvariable VARIANTE)
function render(opts = {}) {
  const vari = variante(opts.variante, opts.umfang);
  const pp = pruefpaket();
  const sprachTeile = i18nGeteilt(!!opts.native, vari);
  const parts = { rules: read('rules.js'), i18n: sprachTeile.js, fmt: read('fmt.js'), plz: read('plz.js'), behoerden: read('behoerden.js'), formulare: read('formulare.js'), ausfuellhilfe: read('ausfuellhilfe-daten.js') + read('ausfuellhilfe.js'), vorgaenge: read('vorgaenge.js'), haushalt: read('haushalt.js'), ausziehen: read('ausziehen.js'), fristen: read('fristen.js'), antraege: read('antraege.js'), schulden: read('schulden.js'), geld: read('geld.js'), schritte: read('schritte.js'), klient: read('klient.js'), suche: sucheJs(vari), denetz: denetzJs(vari), mehrarbeit: read('mehrarbeit.js'), beratung: read('beratung.js'), navigation: read('navigation.js') + read('spaeter.js'), bausteine: read('bausteine.js'), app: read('app.js') };
  // Design „Stil 4“ (src/design.js, Standard seit 14.12.2026) hinter den Bausteinen; nur SoLo (SoLo Pflege & Rente bleibt im bisherigen Aussehen)
  if (vari.id === 'solo') parts.bausteine += read('design.js') + read('menue.js'); // Menü mit drei Strichen und Auftakt
  if (opts.native) {
    if (!parts.app.includes('/*NATIVE*/ false')) throw new Error('Marker /*NATIVE*/ fehlt in src/app.js');
    parts.app = parts.app.replace('/*NATIVE*/ false', 'true');
  }
  // Weitergabe an den Klienten (src/weitergabe.js) mit QR-Code-Erzeugung (src/vendor/qrcode.js: qrcode-generator 2.0.4, MIT, Kazuhiko Arase), offline gebündelt
  parts.weitergabe = read('akte-auszug.js') + read('ort-geheim.js') + read('weitergabe.js'); parts.qrcode = read(path.join('vendor', 'qrcode.js'));
  // Gemeinsame Verschlüsselung (src/krypto.js) für Weitergabe und Vorgänge: steht vor beiden, im selben Skript wie die Weitergabe
  parts.app = trennungJs(vari, [pp.js, briefEinfachJs()]) + read('bildlage.js') + (vari && vari.id === 'pflege' ? '' : read('seitenrahmen.js') + read('fallzeit.js') + read('stat-beratung.js')) + read('statistik.js') + (vari && vari.id === 'pflege' ? '' : read('faelle.js')) + parts.app; // faelle.js (Berater-Startseite) nicht in SoLo Pflege & Rente: dort kein Beratungsmodus und keine bw.*-Texte (Zeile 211, test-sprachen-je-app)
  // Statistik für Beratungsstellen (src/statistik.js); Trennstellen (src/trennung.js) vor der App; Fotos für die Texterkennung im Browser vorbereiten (src/bildlage.js, von ocr() in src/app.js genutzt)
  parts.weitergabe = read('krypto.js') + read('geraet.js') + parts.weitergabe; // Geräteschlüssel (src/geraet.js): Speicher in src/app.js verschlüsselt
  vari.ohne.forEach((m) => { if (!(m in parts)) throw new Error('Variante: unbekanntes Modul ' + m); parts[m] = ''; });
  // Block „Variante Pflege“ in src/app.js nur in dieser Variante (Startgröße der Grundfassung); ohne ihn ruft varFilter nur Rules.hoechstens auf (Anzeige „bis etwa“ ohne Antwort zum Unterhalt)
  const vpA = parts.app.indexOf('  /*VAR-PFLEGE-ANFANG*/'), vpE = parts.app.indexOf('  /*VAR-PFLEGE-ENDE*/\n');
  const voA = parts.app.indexOf('  /*VAR-PFLEGE-ANFANG oben*/'), voE = parts.app.indexOf('  /*VAR-PFLEGE-ENDE oben*/\n');
  if (vpA < 0 || vpE < vpA || voA < 0 || voE < voA) throw new Error('Marken /*VAR-PFLEGE-ANFANG/ENDE*/ fehlen in src/app.js');
  if (vari.id !== 'pflege') {
    parts.app = parts.app.slice(0, vpA) + '  function varFilter(o) { return Rules.hoechstens(o); }\n' + parts.app.slice(vpE + '  /*VAR-PFLEGE-ENDE*/\n'.length);
    parts.app = parts.app.slice(0, voA) + parts.app.slice(voE + '  /*VAR-PFLEGE-ENDE oben*/\n'.length);
  }
  if (!parts.app.includes("/*VARIANTE*/ 'solo'")) throw new Error('Marker /*VARIANTE*/ fehlt in src/app.js');
  if (vari.id !== 'solo') parts.app = parts.app.replace("/*VARIANTE*/ 'solo'", () => JSON.stringify(vari.id));
  // Umfang (UMFANG=start): Name und Liste der ausgeblendeten Bereiche in src/app.js einsetzen
  if (!parts.app.includes("/*UMFANG*/ 'voll'") || !parts.app.includes('/*BEREICHE-AUS*/ []') || !parts.app.includes('/*ORDNER-TEILE*/ null') || !parts.app.includes('/*SPRACHEN-AUS*/ []')) throw new Error('Marker /*UMFANG*/, /*BEREICHE-AUS*/, /*ORDNER-TEILE*/ oder /*SPRACHEN-AUS*/ fehlt in src/app.js');
  if (vari.umfang.id !== 'voll') parts.app = parts.app.replace("/*UMFANG*/ 'voll'", () => JSON.stringify(vari.umfang.id)).replace('/*BEREICHE-AUS*/ []', () => JSON.stringify(vari.umfang.aus))
    .replace('/*ORDNER-TEILE*/ null', () => (vari.umfang.ordner ? JSON.stringify(vari.umfang.ordner) : 'null'))
    .replace('/*SPRACHEN-AUS*/ []', () => JSON.stringify(vari.umfang.sprachenAus || []));
  if (!parts.app.includes('/*DOKUMENT-SCANNER-AN*/ true')) throw new Error('Marker /*DOKUMENT-SCANNER-AN*/ fehlt in src/app.js');
  if (vari.umfang.dokumentScanner === false) parts.app = parts.app.replace('/*DOKUMENT-SCANNER-AN*/ true', 'false');
  // Ausfüllhilfe: nur SoLo und nur, wenn der Umfang sie nicht ausschaltet. Aus: Modul nicht ausliefern (src/app.js prüft window.Ausfuellhilfe)
  if (!parts.app.includes('/*AUSFUELLHILFE-AN*/ true')) throw new Error('Marker /*AUSFUELLHILFE-AN*/ fehlt in src/app.js');
  if (vari.id !== 'solo' || vari.umfang.ausfuellhilfe === false) { parts.app = parts.app.replace('/*AUSFUELLHILFE-AN*/ true', 'false'); parts.ausfuellhilfe = ''; }
  // Erst bei Bedarf (Startgröße; src/ausfuellhilfe-lader.js): beim Start nur der Lader; der Code als gepackter Datenblock (Web) bzw.
  // module/ausfuellhilfe.js (App, codeDateien → scripts/build-app.js). ohneInline() nimmt seine Prüfsumme in die CSP auf.
  const ausfuellhilfeCode = parts.ausfuellhilfe;
  if (ausfuellhilfeCode) parts.ausfuellhilfe = read('ausfuellhilfe-lader.js');
  // Kontoauszug: nur SoLo und nur, wenn der Umfang ihn nicht ausschaltet (src/app.js prüft window.Kontoauszug); erst bei Bedarf (src/kontoauszug-lader.js)
  if (!parts.app.includes('/*KONTOAUSZUG-AN*/ true')) throw new Error('Marker /*KONTOAUSZUG-AN*/ fehlt in src/app.js');
  parts.kontoauszug = read('kontoauszug.js');
  if (vari.id !== 'solo' || vari.umfang.kontoauszug === false) { parts.app = parts.app.replace('/*KONTOAUSZUG-AN*/ true', 'false'); parts.kontoauszug = ''; }
  const kontoauszugCode = parts.kontoauszug;
  if (kontoauszugCode) parts.kontoauszug = read('kontoauszug-lader.js');
  // Antrag ausfüllen lassen (src/antragsweg.js): nur mit umfang.antragsweg (SoLo Start); beim Start nur der Lader, Code erst bei Bedarf (src/antragsweg-lader.js)
  let antragswegCode = '', dabei = null;
  if (vari.id === 'solo' && vari.umfang.antragsweg === true) {
    const Q = require(path.join(SRC, 'ausfuellhilfe-daten.js')).QUELLEN, FA = require(path.join(SRC, 'pdf-ausfuellen.js')).FASSUNGEN, seiten = {};
    FA.filter((f) => f.antrag === 'ggeld').forEach((f) => { const u = f.url || (Q[f.q] || {}).url; if (!u) throw new Error('Amtsseite fehlt für Vordruck ' + f.id); if (!seiten[f.vordruck]) seiten[f.vordruck] = u; });
    const aw = read('antragsweg-app.js');
    if (!aw.includes('/*AMTSSEITEN*/{}')) throw new Error('Marke /*AMTSSEITEN*/{} fehlt in src/antragsweg-app.js');
    antragswegCode = ANTRAGSWEG.map(read).join('') + aw.replace('/*AMTSSEITEN*/{}', () => JSON.stringify(seiten));
    // Vordrucke mitliefern (Auftrag David 25.12.2026): Schalter VORDRUCKE_MITLIEFERN, Standard aus. Die PDFs liegen nie im Repo (tools/vordrucke-mitliefern.js); Mitliefern erlaubt (David 30.12.2026), veröffentlichen erst mit dem Absatz in der Datenschutzerklärung (E28)
    const vm = 'vordrucke' in opts ? opts.vordrucke : { art: process.env.VORDRUCKE_MITLIEFERN || '', ordner: process.env.VORDRUCKE_ORDNER, land: process.env.VORDRUCKE_LAND || '' };
    if (!aw.includes('/*ANSICHT*/ true')) throw new Error('Marke /*ANSICHT*/ true fehlt in src/antragsweg-app.js'); if (opts.ansicht === false) antragswegCode = antragswegCode.replace('/*ANSICHT*/ true', 'false'); // nur für den Test: „Formular ansehen“ ausgeschaltet
    if (!aw.includes('/*VORDRUCKE-DABEI*/ null')) throw new Error('Marke /*VORDRUCKE-DABEI*/ null fehlt in src/antragsweg-app.js');
    if (vm && vm.art && vm.art !== 'aus' && !opts.native) {
      if (!['daneben', 'innen'].includes(vm.art)) throw new Error('VORDRUCKE_MITLIEFERN: daneben, innen oder aus, nicht „' + vm.art + '“');
      dabei = require(path.join(ROOT, 'tools', 'vordrucke-mitliefern.js')).lade(vm.ordner, vm.land, new Function(antragswegCode + '; return AntragswegApp;')().DATEIEN, vm.heute); dabei.art = vm.art;
      if (dabei.abgelaufen.length) console.log('Abgelaufen, nicht mitgeliefert (neu holen): ' + dabei.abgelaufen.join(', '));
      antragswegCode = antragswegCode.replace('/*VORDRUCKE-DABEI*/ null', () => JSON.stringify(dabei.tabelle));
    }
    parts.app = read('arbeitsplatz.js') + read('pc-ansicht.js') + parts.app; // Arbeitsplatz am PC für Beratungsstellen: nur zusammen mit dem Antragsweg
    parts.ausfuellhilfe += read('antragsweg-lader.js') + read('rechenweg-lader.js') + read('bescheid-abgleich.js'); // Rechenweg und „Was wäre, wenn?“ (nur Beratungsmodus mit Lizenz): Code im selben Modul; Bescheid-Prüfung: Hinweis, wenn Antrag und Check auseinanderliegen
    parts.antraege += read('gleich.js') + read('aenderung.js') + read('antragsstand.js') + read('aenderung-app.js'); // „Das ändert sich für dich“ (nur SoLo Start; src/mehrarbeit.js steht im selben Skript dahinter)
  }
  // Variante mit ausgeblendeten Sprachen (SoLo Pflege & Rente: Paschtu, Somali), Umfang „voll“
  if (vari.umfang.id === 'voll' && (vari.umfang.sprachenAus || []).length) parts.app = parts.app.replace('/*SPRACHEN-AUS*/ []', () => JSON.stringify(vari.umfang.sprachenAus));
  // Variante mit ausgeblendeten Bereichen (SoLo Pflege & Rente: Geld und Schulden, Ich ziehe aus), Umfang „voll“
  if (vari.umfang.id === 'voll' && vari.umfang.aus.length) parts.app = parts.app.replace('/*BEREICHE-AUS*/ []', () => JSON.stringify(vari.umfang.aus));
  // App wie Web (Startgröße App-Paket, Entscheidung David 06.12.2026): große PLZ-Liste als gepackter Datenblock in index.html (wird nicht
  // ausgeführt, keine Skript-Ausnahme in der CSP nötig; scripts/build-app.js lässt nur application/json-Blöcke mit id solo-daten-* zu)
  const plzTeile = opts.plz === false ? { start: 'null', block: '' } : plzGeteilt();
  const vorlage = require(path.join(SRC, 'navigation.js')).vorlage(varianteVorlage(read('template.html'), vari)); // gemeinsamer Zurück-Knopf: Marken <!--ZURUECK ...-->
  if (/<!--ZURUECK/.test(vorlage)) throw new Error('Marke <!--ZURUECK--> mit falscher Schreibweise in src/template.html');
  if (!vorlage.includes('<script>\n/*I18N*/\n')) throw new Error('Marke <script> /*I18N*/ fehlt in src/template.html');
  const html = vorlage
    .replace('<script>\n/*I18N*/\n', () => (opts.plz === false ? '' : opts.native ? behoerdenPvogMeta() : behoerdenPvogBlock()) + plzTeile.block + '<script>\n/*I18N*/\n') // Datenblöcke vor den Skripten: beim Start schon im DOM
    .replace('/*RULES*/\n', () => parts.rules)
    .replace('/*I18N*/\n', () => parts.i18n)
    .replace('/*FMT*/\n', () => parts.fmt)
    .replace('/*PLZ*/\n', () => parts.plz)
    .replace('/*PLZDATA*/null', () => alsJson(plzTeile.start))
    .replace('/*BEHOERDEN*/\n', () => parts.behoerden)
    .replace('/*BEHOERDENDATA*/null', () => (opts.plz === false ? 'null' : alsJson(behoerdenData())))
    .replace('/*FORMULARE*/\n', () => parts.formulare)
    .replace('/*AUSFUELLHILFE*/\n', () => parts.ausfuellhilfe)
    .replace('/*KONTOAUSZUG*/\n', () => parts.kontoauszug)
    .replace('/*QRCODE*/\n', () => parts.qrcode)
    .replace('/*SCHRIFT*/\n', () => schriftCss(opts.native))
    .replace(/<!--AUFTAKT-->[\s\S]*?<!--\/AUFTAKT-->\n/, (m) => (vari.id === 'solo' ? m : ''))
    .replace('/*WEITERGABE*/\n', () => parts.weitergabe)
    .replace('/*VORGAENGE*/\n', () => parts.vorgaenge)
    .replace('/*HAUSHALT*/\n', () => parts.haushalt)
    .replace('/*AUSZIEHEN*/\n', () => parts.ausziehen)
    .replace('/*FRISTEN*/\n', () => parts.fristen)
    .replace('/*ANTRAEGE*/\n', () => parts.antraege)
    .replace('/*SCHULDEN*/\n', () => parts.schulden)
    .replace('/*GELD*/\n', () => parts.geld)
    .replace('/*NAVIGATION*/\n', () => parts.navigation)
    .replace('/*BAUSTEINE*/\n', () => parts.bausteine)
    .replace('/*SCHRITTE*/\n', () => parts.schritte)
    .replace('/*KLIENT*/\n', () => parts.klient)
    .replace('/*SUCHE*/\n', () => parts.suche)
    .replace('/*DENETZ*/\n', () => parts.denetz)
    .replace('/*MEHRARBEIT*/\n', () => parts.mehrarbeit)
    .replace('/*BERATUNG*/\n', () => parts.beratung)
    .replace('/*BERATUNGDATA*/null', () => (opts.plz === false ? 'null' : jsonData('beratung-bayern.json')))
    .replace('<!--PRUEFPAKET-->', () => pp.teile)
    .replace('<!--LIZENZTEXTE-->', () => read('lizenzen.html')) // volle Lizenztexte der Drittbibliotheken (Prüfung 2.12.2026)
    .replace('/*PPSTIL*/\n', () => pp.css)
    .replace('/*AFSTIL*/\n', () => (antragswegCode ? read('antragsfragen.css') + read('pc.css') + read('rechenweg.css') : '')) // Fragen-Bildschirm der Anträge
    .replace('/*PRUEFPAKET*/\n', () => briefEinfachJs() + briefSieJs(vari) + pp.js)
    .replace('/*APP*/\n', () => parts.app.replace("'/*VERSION*/'", () => JSON.stringify(vari.version || require(path.join(ROOT, 'package.json')).version)));
  const left = html.match(/\/\*(RULES|I18N|FMT|PLZ|PLZDATA|BEHOERDEN|BEHOERDENDATA|FORMULARE|AUSFUELLHILFE|KONTOAUSZUG|VORGAENGE|HAUSHALT|AUSZIEHEN|FRISTEN|ANTRAEGE|SCHULDEN|GELD|NAVIGATION|BAUSTEINE|SCHRITTE|KLIENT|SUCHE|DENETZ|MEHRARBEIT|BERATUNG|BERATUNGDATA|APP|PPSTIL|AFSTIL|PRUEFPAKET)\*\/|<!--PRUEFPAKET-->|<!--LIZENZTEXTE-->/);
  if (left) throw new Error('Platzhalter nicht ersetzt: ' + left[0]);
  const datenDateien = opts.native && opts.plz !== false && behoerdenPvogMeta() ? { 'behoerden-pvog.json': jsonData('behoerden-pvog.json') } : {};
  // Adressen der amtlichen Vordrucke für das Plugin Vordruck (App): JavaScript nennt beim Abruf nur das Kürzel
  if (opts.native && antragswegCode) datenDateien['vordruck-adressen.json'] = JSON.stringify(new Function(antragswegCode + '; return AntragswegApp.abrufListe();')());
  // Datenblöcke der Sprachen ans Ende (nach allen Skripten): Die Startseite steht, bevor der Browser sie gelesen hat (src/sprachladen.js wartet beim Start darauf)
  const codeDateien = {};
  if (opts.native && ausfuellhilfeCode) codeDateien['ausfuellhilfe.js'] = ausfuellhilfeCode;
  if (opts.native && kontoauszugCode) codeDateien['kontoauszug.js'] = kontoauszugCode;
  if (opts.native && antragswegCode) codeDateien['antragsweg.js'] = antragswegCode;
  // Modul erst bei Bedarf: App <meta name="solo-<name>" content="module/<name>.js">, Web gepackter Datenblock id="solo-daten-<name>"
  const spaeter = (name, code) => !code ? '' : opts.native ? '<meta name="solo-' + name + '" content="module/' + name + '.js">\n' :
    '<script type="application/json" id="solo-daten-' + name + '">' + (() => { const roh = Buffer.isBuffer(code) ? code : Buffer.from(code, 'utf8'); return JSON.stringify(['deflate-raw', roh.length, zlib.deflateRawSync(roh, { level: 9 }).toString('base64')]); })() + '</script>\n';
  // Übersetzungen des Antragswegs (src/antrag-sprache.js): eine Liste der deutschen Texte, je Sprache eine Liste in derselben Reihenfolge; geladen erst beim Öffnen
  const awt = antragswegCode ? antragsTexte(vari) : {};
  if (opts.native) Object.keys(awt).forEach((l) => { codeDateien['awt-' + l + '.js'] = 'AntragSprache.dazu(' + JSON.stringify(l) + ', ' + JSON.stringify(awt[l]).replace(/</g, '\\u003c') + ');\n'; });
  const awtTeile = opts.native ? (antragswegCode ? '<meta name="solo-awt" content="module">\n' : '') : Object.keys(awt).map((l) => spaeter('awt-' + l, JSON.stringify(awt[l]))).join('');
  // Repariertes pdf.js (tools/pdfjs-web.js) im Browser selbst ausliefern: gepackte Datenblöcke, src/app.js ladePdfjs() startet sie als blob-Adressen. In der App liegt es in www/pdfjs
  const pdfjsWeb = antragswegCode && !opts.native ? ['pdf.min', 'pdf.worker.min'].map((d) => spaeter(d === 'pdf.min' ? 'pdfjs' : 'pdfjs-worker', require('zlib').gunzipSync(fs.readFileSync(path.join(SRC, 'vendor', 'pdfjs', d + '.js.gz'))).toString('utf8'))).join('') : '';
  // PDF ausfüllen im Browser ohne Internet (30.12.2026): pdf-lib, bei besonderen Buchstaben fontkit und Noto Sans. Unveränderte npm-Dateien, Prüfsummen in test/test-sicherheit.js [pdf-dabei]
  const pdfWeb = antragswegCode && !opts.native ? [['pdflib', 'pdf-lib.min.js'], ['fontkit', 'fontkit.umd.min.js'], ['pdfschrift', 'NotoSans_400Regular.ttf']].map(([n, d]) => spaeter(n, zlib.gunzipSync(fs.readFileSync(path.join(SRC, 'vendor', 'pdf', d + '.gz'))))).join('') : '';
  const bloecke = spaeter('ausfuellhilfe', ausfuellhilfeCode) + spaeter('kontoauszug', kontoauszugCode) + spaeter('antragsweg', antragswegCode) + awtTeile + pdfjsWeb + pdfWeb + (dabei && dabei.art === 'innen' ? Object.keys(dabei.dateien).map((d) => '<script type="application/json" id="solo-vordruck-' + d + '">"' + dabei.dateien[d].toString('base64') + '"</script>\n').join('') : '') + (sprachTeile.bloecke || '');
  return { html: ohneKommentare(html) + (bloecke ? '\n' + bloecke : ''), i18n: i18nSource(vari), sprachDateien: sprachTeile.dateien, datenDateien, codeDateien, ausfuellhilfeCode, kontoauszugCode, antragswegCode, vordruckDateien: dabei && dabei.art === 'daneben' ? dabei.dateien : null, variante: vari };
}

// Sicherheitsrichtlinie der Web-Version (Sicherheitsprüfung 21.11.2026, S9; ohne 'unsafe-inline' seit Dezember 2026, Benchmark Sicherheit Punkt 11).
// Erlaubt genau das, was die Seite braucht:
//  - Skripte: die eigenen Blöcke der Datei nur über ihre SHA-256-Prüfsumme (beim Bauen berechnet, webCsp()): eingeschleuster Code in der
//    Seite (etwa durch einen Fehler beim Maskieren) läuft nicht. Ereignisattribute gibt es nicht (onsubmit wird zu data-kein-senden).
//    Von außen: Tesseract-Hauptskript (cdnjs) und pdf.js (jsDelivr), beide mit Prüfsumme (SRI, src/app.js).
//  - blob: Worker und Kern der Texterkennung sowie der pdf.js-Worker werden mit Prüfsumme geladen (fetch mit integrity) und aus blob-Adressen gestartet.
//  - 'wasm-unsafe-eval': nur WebAssembly (Kern der Texterkennung, JPEG-2000-Dekoder von pdf.js), kein eval für JavaScript (CVE-2024-4367).
//  - Stile behalten 'unsafe-inline' (style-Attribute und <style> der Vorlage; Stile führen keinen Code aus) – wie in der App.
//  - Keine Plugins, keine fremde Basisadresse, kein Absenden von Formularen.
function webCsp(hashes) {
  return "default-src 'self'; script-src 'self' " + hashes.join(' ') + " 'wasm-unsafe-eval' blob: https://cdnjs.cloudflare.com https://cdn.jsdelivr.net; " +
    "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob: https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; " +
    "worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'";
}
// Ereignisattribute ersetzen und die Prüfsummen aller ausführbaren Inline-Skripte bilden. Andere <script>-Formen als <script> (ausführbar)
// und <script type="application/json" …> (Daten, werden nicht ausgeführt) sind nicht erlaubt.
function ohneInline(html) {
  html = html.replace(/ onsubmit="return false"/g, ' data-kein-senden');
  const ereignis = html.replace(/<script>[\s\S]*?<\/script>/g, '').match(/<[a-z][^>]*\son[a-z]+\s*=\s*["']/i);
  if (ereignis) throw new Error('Web-Build: Ereignisattribut übrig (CSP ohne unsafe-inline): ' + ereignis[0].slice(0, 120));
  const fremd = html.match(/<script(?!>)(?! type="application\/json")[^>]*>/);
  if (fremd) throw new Error('Web-Build: unerwartetes <script>: ' + fremd[0]);
  const hashes = [];
  html.replace(/<script>([\s\S]*?)<\/script>/g, (m, code) => { const h = "'sha256-" + require('crypto').createHash('sha256').update(code, 'utf8').digest('base64') + "'"; if (!hashes.includes(h)) hashes.push(h); return m; });
  // Ausfüllhilfe und Kontoauszug (src/*-lader.js): der gepackte Code wird bei Bedarf als Skript-Element eingefügt; erlaubt über seine Prüfsumme
  ['ausfuellhilfe', 'kontoauszug', 'antragsweg'].forEach((name) => {
    const m = html.match(new RegExp('<script type="application/json" id="solo-daten-' + name + '">([^<]*)</script>'));
    if (m) { const j = JSON.parse(m[1]), code = zlib.inflateRawSync(Buffer.from(j[2], 'base64')).toString('utf8'); hashes.push("'sha256-" + require('crypto').createHash('sha256').update(code, 'utf8').digest('base64') + "'"); }
  });
  return { html, hashes };
}

// Oberflächen-Schrift Inter (SIL OFL 1.1; Lateinisch und Kyrillisch, alle Strichstärken in einer Datei; tools/schrift-inter.sh). Web: in der Datei, damit nichts nachgeladen wird; App: www/fonts
// Arabische Schriften zeigt das Gerät mit seiner eigenen Schrift.
const SCHRIFT = path.join(SRC, 'schrift', 'inter-solo.woff2');
function schriftCss(nativ) { return "@font-face { font-family: 'Inter SoLo'; font-style: normal; font-weight: 100 900; font-display: swap; src: url(" + (nativ ? 'fonts/inter-solo.woff2' : 'data:font/woff2;base64,' + fs.readFileSync(SCHRIFT).toString('base64')) + ") format('woff2'); }\n"; }

// Rahmen der eigenständigen Web-Datei. kopf: zusätzliche Zeilen im <head> (installierbare Web-App, scripts/build-pwa.js: Manifest und Symbole statt „data:,“)
function webDokument(html, csp, kopf) {
  return '<!doctype html>\n<html lang="de">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n<meta http-equiv="Content-Security-Policy" content="' + csp + '">\n<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">\n<meta name="theme-color" content="#12261f" media="(prefers-color-scheme: dark)">\n' + (kopf || '<link rel="icon" href="data:,">\n') + '</head>\n<body>\n' + html + '\n</body>\n</html>\n';
}

// Mitgelieferte Vordrucke neben die App legen; ohne Schalter verschwinden auch die eines früheren Baus
function legeVordrucke(ordner, dateien) {
  fs.rmSync(ordner, { recursive: true, force: true }); if (!dateien) return; fs.mkdirSync(ordner, { recursive: true });
  Object.keys(dateien).forEach((d) => fs.writeFileSync(path.join(ordner, d), dateien[d]));
  console.log(Object.keys(dateien).length + ' amtliche Vordrucke daneben: ' + ordner + ' – NICHT veröffentlichen, bis die Datenschutzerklärung ergänzt ist (E28)');
}
function build() {
  const r = render(), { i18n, variante: vari } = r;
  const { html, hashes } = ohneInline(r.html);
  const WEB_CSP = webCsp(hashes);
  fs.mkdirSync(DIST, { recursive: true });
  if (vari.umfang.antragsweg) legeVordrucke(path.join(DIST, 'vordrucke'), r.vordruckDateien);
  fs.writeFileSync(path.join(DIST, vari.i18n), i18n);
  // Eigenständige Datei (zum Öffnen im Browser, für die Webseite): mit Zeichensatz und Viewport. Ohne <meta charset> zeigt
  // Safari (WebKit) die Umlaute falsch; ohne Viewport ist die Seite auf dem Handy winzig. Die App setzt ihren Kopf selbst (build-app.js).
  const doc = webDokument(html, WEB_CSP);
  fs.writeFileSync(path.join(DIST, vari.datei), doc);
  const startTeil = html.replace(/<script type="application\/json" id="solo-(sprache|daten)-[^"]+">[^<]*<\/script>\n/g, '');
  console.log('Web-Build (' + vari.name + (vari.umfang.id !== 'voll' ? ', Umfang ' + vari.umfang.id : '') + '): dist/' + vari.datei, (Buffer.byteLength(doc) / 1024).toFixed(1), 'KB, davon beim Start geparst', (Buffer.byteLength(startTeil) / 1024).toFixed(1), 'KB (übrige Sprachen erst beim Wechsel)');
}

// Texte, die es bewusst nur auf Deutsch gibt (Entscheidung David 25.12.2026): Statistik der Beratungsstelle samt Knopf „Beratung abschließen“ und
// Kennzahl. t() nimmt in anderen Sprachen den deutschen Text; die Stellen tragen lang="de" dir="ltr". Tests auf Vollständigkeit nehmen genau diese aus.
const NUR_DEUTSCH = Object.keys(JSON.parse(fs.readFileSync(path.join(SRC, 'lang', 'statistik', 'de.json'), 'utf8'))).concat(['bw.kz.ende', 'bw.kpi.beratungen'], Object.keys(JSON.parse(fs.readFileSync(path.join(SRC, 'lang', 'ohne-namen', 'de.json'), 'utf8'))));
module.exports = { NUR_DEUTSCH, ANTRAGSWEG, legeVordrucke, render, i18nSource, i18nGeteilt, LANGS, ROOT, webCsp, ohneInline, webDokument, VARIANTEN, variante, UMFAENGE, umfang, ORDNER_TEILE_ALLE };
if (require.main === module) build();
