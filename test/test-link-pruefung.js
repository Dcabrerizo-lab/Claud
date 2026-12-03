// Offline-Test der Link-Prüfung (tools/link-pruefung.js): Sammeln aus einem Muster-Projekt und Bewertung erfundener Abrufergebnisse.
// Kein Netz. Die Online-Prüfung selbst läuft wöchentlich im Workflow „Link-Prüfung“.
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const L = require('../tools/link-pruefung.js');

let n = 0;
const ok = (b, msg) => { n++; assert.ok(b, msg); };

// --- Muster-Projekt
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'linkpr-'));
const schreib = (p, s) => { fs.mkdirSync(path.dirname(path.join(tmp, p)), { recursive: true }); fs.writeFileSync(path.join(tmp, p), s); };
schreib('src/template.html', '<a href="https://www.example-amt.de/antrag.pdf">Antrag</a>\n<!-- Quelle: https://www.beleg.de/html-kommentar -->\n<svg xmlns="http://www.w3.org/2000/svg"></svg>');
schreib('src/app.js', [
  "const a = 'https://www.seite.de/info'; // Quelle: https://www.gesetze-im-internet.de/sgb_2/__7.html,",
  "/* Block: https://www.beleg.de/block */",
  "const b = 'https://duckduckgo.com/?q=' + q;",
  "const c = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@' + v;",
  "const re = /x'y/; const d = 'https://www.seite.de/nach-regex';",
].join('\n'));
schreib('src/lang/de.json', JSON.stringify({ hilfe: 'Mehr unter https://www.seite.de/info.' }));
schreib('src/lang/sie/de.json', JSON.stringify({ x: 'https://www.sie-ebene.de/' }));
schreib('erweiterungen/fristen.js', "// https://www.beleg.de/block\nconst u = 'https://www.erw.de/seite';");
schreib('content/behoerden.json', JSON.stringify({ kreise: { '09162': { web: 'https://www.muenchen.de', quelle: 'https://stadt.muenchen.de/impressum.html' } }, o: [['Amt', [], 0, 'https://formulare.amt.de/x']] }));
schreib('content/quellen/roh/seite.html', 'https://www.roh-nicht-in-app.de/');
schreib('docs/QUELLEN.md', 'Siehe https://www.nur-doku.de/seite) und https://www.seite.de/info');
schreib('tools/link-pruefung-ausnahmen.json', JSON.stringify({ ignorieren: [{ muster: '^https?://www\\.w3\\.org/', grund: 'Namensraum' }] }));

const { links, ignoriert } = L.sammeln(tmp);
const by = Object.fromEntries(links.map((l) => [l.url, l]));
ok(by['https://www.example-amt.de/antrag.pdf'] && by['https://www.example-amt.de/antrag.pdf'].gruppe === 'app', 'Link aus template.html');
ok(by['https://www.example-amt.de/antrag.pdf'].formular, 'PDF gilt als Formular');
ok(by['https://www.beleg.de/html-kommentar'].gruppe === 'beleg', 'HTML-Kommentar = Beleg');
ok(by['https://www.gesetze-im-internet.de/sgb_2/__7.html'], 'Komma am Ende entfernt');
ok(by['https://www.gesetze-im-internet.de/sgb_2/__7.html'].gruppe === 'beleg', 'Zeilenkommentar = Beleg');
ok(by['https://www.beleg.de/block'].gruppe === 'beleg' && by['https://www.beleg.de/block'].fundstellen.length === 2, 'Blockkommentar und Erweiterung zusammengefasst');
const info = by['https://www.seite.de/info'];
ok(info.gruppe === 'app' && info.fundstellen.some((f) => f.datei === 'src/lang/de.json' && f.ort === 'hilfe'), 'Sprachdatei mit Schlüssel, Punkt am Ende entfernt');
ok(info.fundstellen.some((f) => f.bereich === 'doku'), 'Doku-Fundstelle beim selben Link');
ok(by['https://www.seite.de/nach-regex'] && by['https://www.seite.de/nach-regex'].gruppe === 'app', 'Regex-Literal öffnet keine Zeichenkette');
ok(by['https://www.sie-ebene.de/'], 'Unterordner von src/lang');
ok(by['https://www.erw.de/seite'].gruppe === 'app', 'erweiterungen/');
ok(by['https://formulare.amt.de/x'].fundstellen[0].ort === 'o[0][3]', 'JSON-Pfad in Arrays');
ok(by['https://stadt.muenchen.de/impressum.html'].fundstellen[0].ort === 'kreise.09162.quelle', 'JSON-Pfad in Objekten');
ok(!by['https://www.roh-nicht-in-app.de/'], 'content/quellen/ wird nicht gesammelt');
ok(by['https://www.nur-doku.de/seite'] && by['https://www.nur-doku.de/seite'].gruppe === 'doku', 'Doku eigener Abschnitt, Klammer abgeschnitten');
ok(!by['http://www.w3.org/2000/svg'] && ignoriert.some((x) => /w3\.org/.test(x.url)), 'Ausnahme w3.org ignoriert');
ok(!Object.keys(by).some((u) => u.startsWith('https://duckduckgo.com') || u.includes('pdfjs-dist')), 'Vorlagen (= / @ am Ende) ignoriert');
fs.rmSync(tmp, { recursive: true, force: true });

// --- Bewertung (erfundene Abrufergebnisse)
const lk = (url, formular) => ({ url, formular: !!formular, fundstellen: [] });
const b = (url, erg, opt, formular) => L.bewerten(lk(url, formular), erg, opt);
ok(b('https://a.de/x', { status: 200, ziel: 'https://a.de/x' }).befunde.length === 0, '200 ohne Befund');
ok(b('https://a.de/x', { status: 404, ziel: 'https://a.de/x' }).befunde[0].typ === 'tot', '404 tot');
ok(b('https://a.de/x', { status: 500 }).befunde[0].typ === 'fehler', '500 Fehler');
ok(/HTTP 403/.test(b('https://a.de/x', { status: 403 }).nichtPruefbar), '403 nicht prüfbar');
ok(/Cloudflare/.test(b('https://a.de/x', { status: 200, botSchutz: 'Bot-Schutz (Cloudflare-Abfrage)' }).nichtPruefbar), 'Bot-Schutz nicht prüfbar');
ok(b('https://a.de/x', { fehler: 'ENOTFOUND: x' }).befunde[0].typ === 'tot', 'DNS weg = tot');
ok(/keine Verbindung/.test(b('https://a.de/x', { fehler: 'Zeitlimit 20 s überschritten' }).nichtPruefbar), 'Zeitlimit = nicht prüfbar, kein Befund');
ok(/keine Verbindung/.test(b('https://a.de/x', { fehler: 'UND_ERR_CONNECT_TIMEOUT: Connect Timeout Error' }).nichtPruefbar), 'Verbindungs-Zeitlimit nicht prüfbar');
ok(b('https://a.de/x', { fehler: 'DEPTH_ZERO_SELF_SIGNED_CERT: self-signed certificate' }).befunde[0].typ === 'zertifikat', 'Zertifikatsfehler ist Befund');
ok(b('https://a.de/x', { fehler: 'ECONNREFUSED: x' }).befunde[0].typ === 'nicht-erreichbar', 'Verbindung abgelehnt ist Befund');
const gii = L.ladeAusnahmen();
const giiF = b('https://www.gesetze-im-internet.de/sgb_2/__7.html', { fehler: 'Domain antwortet nicht (3 Links …)' }, { ausnahmen: gii });
ok(/von GitHub nicht prüfbar/.test(giiF.nichtPruefbar) && /--nur-gii/.test(giiF.nichtPruefbar) && !giiF.befunde.length, 'gesetze-im-internet.de: von GitHub nicht prüfbar, nicht tot');
ok(b('https://www.gesetze-im-internet.de/sgb_2/__7x.html', { status: 404 }, { ausnahmen: gii }).befunde[0].typ === 'tot', 'gesetze-im-internet.de: 404 (lokaler Lauf) bleibt tot');
ok(b('http://www.hagnau.de', { status: 200, ziel: 'https://www.gemeinde-hagnau.de/willkommen' }).befunde[0].typ === 'umzug', 'Startseite auf neue Domain = Hinweis');
ok(b('http://jobcenter-ge.de/tuebingen', { status: 200, ziel: 'https://www.arbeitsagentur.de/grundsicherung' }).befunde[0].typ === 'fremde-domain', 'tiefer Link auf andere Domain bleibt Befund');
const aus = { nichtPruefbar: [{ domain: 'a.de', grund: 'blockt Bots' }], weiterleitungOk: [{ von: /^https:\/\/c\.de\//, nach: /^https:\/\/d\.de\//, grund: 'Umzug' }] };
ok(/blockt Bots/.test(b('https://www.a.de/x', { fehler: 'Zeitlimit' }, { ausnahmen: aus }).nichtPruefbar), 'Ausnahme-Domain mit Grund');
ok(b('https://www.a.de/x', { status: 200, ziel: 'https://b.de/y' }).befunde[0].typ === 'fremde-domain', 'andere Domain');
ok(b('https://c.de/x', { status: 200, ziel: 'https://d.de/y' }, { ausnahmen: aus }).befunde.length === 0, 'erlaubte Weiterleitung');
ok(b('http://a.de/x', { status: 200, ziel: 'https://www.a.de/x' }).befunde.length === 0, 'http→https, www kein Befund');
ok(b('https://stmb.bayern.de/a', { status: 200, ziel: 'https://www.bauministerium.bayern.de/a' }).befunde.length === 0, 'gleiche Basisdomain');
ok(b('https://a.de/formulare/antrag.html', { status: 200, ziel: 'https://a.de/' }).befunde[0].typ === 'startseite', 'Weiterleitung auf Startseite');
ok(b('https://a.de/formulare/antrag.html', { status: 200, ziel: 'https://a.de/index.php' }).befunde[0].typ === 'startseite', 'Startseite index.php');
ok(b('https://a.de/', { status: 200, ziel: 'https://a.de/index.html' }).befunde.length === 0, 'Startseite → Startseite kein Befund');
ok(b('https://a.de/x', { status: 200, ziel: 'https://a.de/fehler/404.html' }).befunde[0].typ === 'tot', 'Weiterleitung auf Fehlerseite');
ok(b('https://a.de/f.pdf', { status: 200, ziel: 'https://a.de/f.pdf', typ: 'text/html; charset=utf-8' }).befunde[0].typ === 'kein-pdf', 'PDF liefert HTML');
ok(b('https://a.de/f.pdf', { status: 200, ziel: 'https://a.de/f.pdf', typ: 'application/pdf' }).befunde.length === 0, 'PDF ok');
const titel = { 'https://a.de/antrag': 'Antrag auf Wohngeld' };
ok(b('https://a.de/antrag', { status: 200, titel: 'Antrag  auf wohngeld' }, { titel }, true).befunde.length === 0, 'Titel gleich (Groß/Klein, Leerzeichen egal)');
ok(b('https://a.de/antrag', { status: 200, titel: 'Seite nicht gefunden' }, { titel }, true).befunde[0].typ === 'titel', 'Titel geändert');
ok(b('https://a.de/antrag', { status: 200, titel: 'Seite nicht gefunden' }, { titel }, false).befunde.length === 0, 'Titel nur bei Formularseiten');
ok(L.basisDomain('www.service.gov.uk') === 'service.gov.uk' && L.basisDomain('x.y.bayern.de') === 'bayern.de', 'Basisdomain');

// --- Bericht
const r = L.bericht([Object.assign(lk('https://a.de/x'), { gruppe: 'app', fundstellen: [{ datei: 'src/app.js', ort: '3', art: 'text', bereich: 'app' }], befunde: [{ typ: 'tot', text: 'HTTP 404' }] }),
  Object.assign(lk('https://b.de/|y'), { gruppe: 'doku', fundstellen: [], befunde: [], nichtPruefbar: 'HTTP 403' })], { datum: '1.1.2027' });
ok(r.includes('| https://a.de/x | **tot**: HTTP 404 | `src/app.js:3` |'), 'Tabellenzeile');
ok(r.includes('https://b.de/\\|y') && r.includes('Nicht prüfbar (1)'), 'nicht prüfbar mit maskiertem |');
const viele = Array.from({ length: 5 }, (_, i) => Object.assign(lk('https://www.gesetze-im-internet.de/' + i), { gruppe: 'beleg', fundstellen: [{ datei: 'src/rules.js', ort: String(i), art: 'kommentar', bereich: 'app' }], befunde: [], nichtPruefbar: 'von GitHub nicht prüfbar' }));
const um = Object.assign(lk('http://www.a.de'), { gruppe: 'app', fundstellen: [], befunde: [{ typ: 'umzug', text: 'Startseite umgezogen' }] });
const r2 = L.bericht([...viele, um], { datum: '1.1.2027' });
ok(r2.includes('www.gesetze-im-internet.de (5 Links') && !r2.includes('gesetze-im-internet.de/3 '), 'nicht prüfbar je Domain zusammengefasst');
ok(r2.includes('Befunde: **0**, Hinweise: **1**') && r2.includes('<details>'), '[Umzug] Umzug nur als Hinweis');

// --- echte Sammlung im Repo: plausibel und ohne Fehler
const echt = L.sammeln();
ok(echt.links.length > 500, 'Repo: viele Links gesammelt (' + echt.links.length + ')');
ok(!echt.links.some((l) => l.url === 'https://www.teilhabeberatung.de/beratung/' || l.url.includes('…')), 'Repo: Präfixe und Platzhalter nicht geprüft');
ok(/HTTP 428/.test(b('https://a.de/x', { status: 428 }).nichtPruefbar), '428 nicht prüfbar');
ok(echt.links.every((l) => /^https?:\/\/[^/\s]+\.[^/\s]+/.test(l.url) && !/[.,;]$/.test(l.url)), 'Repo: alle Links sauber');
// --- berichtigte Adressen (docs/PRUEFLISTE.md): Daten der App enthalten keine Tippfehler-Domains mehr
const ber = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'beratung-bayern.json'), 'utf8')).s.map((x) => x[x.length - 1]).filter((w) => /^https?:/.test(w));
ok(ber.length > 100 && ber.every((w) => { const h = new URL(w).hostname; return !/^www-/.test(h) && /\.[a-z]{2,}$/.test(h); }), '[link-tippfehler] Beratungsstellen: keine Webadresse mit „www-“ oder ohne Endung');
ok(['https://www.caritas-wm-sog.de', 'https://www.caritas-bamberg-forchheim.de', 'https://www.schuldner-insolvenzberatung-caritas-muenchen-suedost.de'].every((w) => ber.includes(w)), '[link-tippfehler] die drei berichtigten Adressen stehen in den App-Daten');
const frg = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'behoerden-bayern.json'), 'utf8'));
const frgE = (frg.kreise || frg)['09272'];
ok(frgE && frgE.web === 'https://www.freyung-grafenau.de/' && new URL(frgE.quelle).hostname === new URL(frgE.web).hostname, '[lra-frg] Landratsamt Freyung-Grafenau: Website = Domain des Impressums (Quelle)');
console.log('Link-Prüfung (offline): ' + n + ' Prüfungen bestanden.');
