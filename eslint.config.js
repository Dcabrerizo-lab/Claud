// Minimal-Lint mit nur drei Regeln: nicht deklarierte Namen (Tippfehler), unbenutzte Variablen und doppelte Funktionsnamen.
// Bewusst keine Stilregeln, keine Umformatierung. Aufruf: npm run lint
'use strict';
const globals = require('globals');

// Zwei Funktionen mit demselben Namen im selben Bereich: Die spätere ersetzt die frühere still (Fund 26.12.2026: „merken“ in src/antragsfragen.js, SoLo vergaß beantwortete Fragen)
const doppelteFunktion = { create(kontext) { const pruefe = (bereich) => { bereich.variables.forEach((v) => { if (v.defs.length > 1 && v.defs.some((d) => d.type === 'FunctionName')) kontext.report({ node: v.defs[1].name, message: 'Funktionsname „' + v.name + '“ ist im selben Bereich schon vergeben.' }); }); bereich.childScopes.forEach(pruefe); }; return { 'Program:exit'(k) { pruefe(kontext.sourceCode.getScope(k)); } }; } };

const regeln = {
  'solo/doppelte-funktion': 'error',
  'no-undef': 'error',
  'no-unused-vars': ['error', { args: 'none', caughtErrors: 'none' }],
};

// Namen, die eine Datei der App/Erweiterungen bereitstellt und eine andere nutzt
// (im Browser werden die Dateien zu einer Seite zusammengefügt, in Node per require geladen)
const appNamen = Object.fromEntries([
  'Weitergabe', // src/weitergabe.js (QR-Code und SoLo-Datei)
  'AkteCheckApp', // src/akte-check-app.js (Angaben aus dem Antrag auch für den Check)
  'Spaeter', // src/spaeter.js („Aufhören und später weitermachen“)
  'Arbeitsplatz', 'PcAnsicht', 'Rahmen', // src/arbeitsplatz.js, src/pc-ansicht.js, src/seitenrahmen.js
  'Faelle', // src/faelle.js (Berater-Startseite „Fälle“)
  'AntragFertig', // src/antrag-fertig.js (fertiger Antrag ohne amtliches Formular)
  'OrtGeheim', // src/ort-geheim.js (Wohnort vor dem anderen Elternteil geheim? eine Regel)
  'Fallzeit', 'StatBeratung', // src/fallzeit.js, src/stat-beratung.js (Beratung abschließen)
  'BescheidAbgleich', // src/bescheid-abgleich.js (Hinweis vor der Bescheid-Prüfung)
  'FormularStand', // src/formular-stand.js (passt ein erzeugtes Formular noch zu den Angaben?)
  'Statistik', // src/statistik.js (anonyme Statistik für Beratungsstellen)
  'Krypto', // src/krypto.js (gemeinsame Verschlüsselung für Vorgänge und Weitergabe)
  'Geraet', // src/geraet.js (Geräteschlüssel: gespeicherte Angaben immer verschlüsselt)
  'Kontoauszug', // src/kontoauszug.js (Werte vom Kontoauszug übernehmen)
  'Rules', 'Fmt', 'Plz', 'Behoerden', 'Formulare', 'Ausfuellhilfe', 'AusfuellhilfeDaten', 'AntragswegApp', 'Antragsweg', 'Belege', 'BelegeSeite', 'Akte', 'PdfAusfuellen', 'I18N', 'I18N_EINFACH', 'I18N_FACH', 'PFLEGE_EINFACH',
  'BriefLesen', 'PflegeAssistent', 'Pflege', 'PflegeFragen', 'PflegeImport',
  'BescheidGSA', 'BescheidKiZ', 'BescheidSGB2', 'BescheidWG', 'Fristen', 'Nebenkosten',
  'Widerspruch', 'Lizenz', 'Profi', 'BRIEF_EINFACH', 'BRIEF_SIE', 'Haushalt', 'Ausziehen', 'Schulden', 'Geld', 'Navigation', 'Schritte', 'FristenOrdner', 'Antraege', 'Aenderung', 'AenderungApp', 'AntragsStand', 'Klient', 'Suche', 'Bausteine', 'DeNetz', 'Mehrarbeit', 'Beratung', 'LIZENZ_SCHLUESSEL', 'DEMO_LIZENZ', 'Vorgaenge',
  'Rechenweg', 'RechenwegApp', 'RechenwegKarten', 'Mehrarbeit', // src/rechenweg*.js, src/mehrarbeit.js
  'Bildlage', // src/bildlage.js (Fotos für die Texterkennung im Browser vorbereiten)
  'SprachLaden', 'SPRACH_QUELLE', // src/sprachladen.js (Sprachen nur bei Bedarf; SPRACH_QUELLE setzt scripts/build.js)
].map((n) => [n, 'readonly']));

module.exports = [
  { plugins: { solo: { rules: { 'doppelte-funktion': doppelteFunktion } } } },
  { linterOptions: { reportUnusedDisableDirectives: 'off' } },
  {
    // App und Erweiterungen: Browser/WebView und Node (Tests)
    files: ['src/*.js', 'src/fragen/*.js', 'erweiterungen/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: { ...globals.browser, ...globals.commonjs, ...appNamen },
    },
    rules: regeln,
  },
  {
    // Installierbare Web-App (scripts/build-pwa.js): Seite (Browser) und Service Worker
    files: ['src/pwa/registrierung.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.browser } },
    rules: regeln,
  },
  {
    files: ['src/pwa/sw.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'script', globals: { ...globals.serviceworker } },
    rules: regeln,
  },
  {
    // lizenz.js nutzt in Node Buffer (mit typeof-Prüfung, im Browser btoa/atob)
    files: ['erweiterungen/lizenz.js'],
    languageOptions: { globals: { Buffer: 'readonly' } },
  },
  {
    // Werkzeuge, Build-Skripte und Tests: Node
    files: ['scripts/*.js', 'tools/*.js', 'test/*.js', 'test/erweiterungen/*.js', 'eslint.config.js'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
    rules: regeln,
  },
  {
    // Browsertests (Playwright): Code in page.evaluate() läuft in der Seite
    files: ['test/a11y.js', 'test/a11y-pflege.js', 'test/a11y-pruefen.js', 'test/app-test.js', 'test/app-test-pflege.js', 'test/app-test-scanner.js', 'test/app-test-vordruck.js', 'test/test-antrag-wahl-browser.js', 'test/test-formulare-sofort-browser.js', 'test/test-antrag-sprache-browser.js', 'test/test-antrag-vorab-browser.js', 'test/e2e-*.js', 'test/test-trennung-browser.js', 'test/test-begruessung-browser.js', 'test/test-lizenz-neustart-browser.js', 'test/test-antraege-einbau-browser.js', 'test/test-vordrucke-mitliefern-browser.js', 'test/antraege-fahrer.js', 'test/test-antragsweg-app-browser.js', 'test/test-aenderung-app-browser.js', 'test/test-ort-geheim-browser.js', 'test/test-mappe-sprache-browser.js', 'test/test-sprachwechsel-ruhe-browser.js', 'test/test-pc-knoepfe-browser.js', 'test/test-belege-browser.js', 'test/test-pflege-stufen-browser.js', 'test/erweiterungen/e2e-*.js',
      'tools/emulator-bedienung.js', 'tools/emulator-fotos.js', 'tools/netz-bedienung.js', 'tools/store-bilder.js'],
    languageOptions: { globals: { ...globals.browser, ...appNamen } },
  },
  {
    // Bekannte unbenutzte Reste in Dateien, die parallel bearbeitet werden: nur Warnung, nicht hier aufräumen.
    // app.js: resultText, istPdf, lastEs, STORE_SCHLUESSEL; formulare.js: selbe, anschrift, leer, k; plz.js: stufeLabel
    files: ['src/app.js', 'src/formulare.js', 'src/plz.js'],
    rules: { 'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }] },
  },
];
