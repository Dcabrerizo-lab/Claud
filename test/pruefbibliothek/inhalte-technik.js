// Prüfbibliothek Inhalte – Technik (Auftrag David 12.12.2026, Funde der Vertriebsreife 12.12.2026 als dauerhafte Prüfung).
// Ergänzt (nicht doppelt): test/test-sicherheit.js (CSP, SRI nur Vollversion), test/test-vorgaenge-app.js (Löschen in der Oberfläche, Vollversion),
// test/test-altstaende.js (alte Stände, Vollversion), test/dom-test.js und test/test-variante-pflege.js (Startgröße Voll und Pflege).
//  1. [pb-bauwaechter] tools/paket-bauen.sh bricht ab, wenn erweiterungen/lizenz-schluessel.json "demo": true hat (Schalter für bewusste Testbauten)
//  2. [pb-loeschen] je Fassung in JSDOM: alter Stand (nur lotse.state, wie vor den Vorgängen) wird übernommen (Datenmigration), danach
//     „Alles löschen“: KEIN lotse.*-Schlüssel bleibt. Die Schlüssel werden aus dem Code abgeleitet (src/*.js, erweiterungen/*.js); ein neuer
//     Schlüssel ohne Lösch-Eintrag ist rot. Bewusst bleibende Einstellungen stehen mit Grund in BLEIBT.
//  3. [pb-csv] jede CSV-Ausgabe (text/csv, .csv) geht durch einen Formelschutz; jeder Formelschutz entschärft =, +, -, @, Tab, Zeilenumbruch (OWASP)
//  4. [pb-netz] je Fassung (Web-Datei): keine automatisch geladenen Fremdquellen (img/link/script/iframe/CSS url mit http), keine Netz-APIs
//     außer fetch für die zwei geprüften Quellen (cdnjs, jsDelivr: Texterkennung und PDF, nur auf Knopfdruck), connect-src nur diese
//  5. [pb-startgroesse] Start-Version: beim Start geparster Teil unter 4 MB (Voll: dom-test.js, Pflege: test-variante-pflege.js)
// Aufruf: node test/pruefbibliothek/inhalte-technik.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const { webcrypto } = require('crypto');
const G = require('./inhalte-gemeinsam.js');
const SG = require(path.join(G.WURZEL, 'tools', 'startgroesse.js'));
const { pruefe, ende } = G.sammler('pb-technik');
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

// Einstellungen, die „Alles löschen“ mit Absicht stehen lässt (Grund aus src/app.js angabenLoeschen). Neue Einträge nur mit Entscheidung.
// Die App sagt dazu (l.alleWas): „Weg sind: alle Vorgänge mit allen Angaben und die PIN. Sprache, Anzeige und ‚Automatisch löschen‘ bleiben.“
// Start/Voll mit gültiger Profi-Lizenz zusätzlich (l.alleWasProfi): „Auch die Lizenz für Fachkräfte ist weg (Lizenzdatei neu einlesen).“
const BLEIBT = {
  'lotse-lang': 'Sprache der Oberfläche (keine Angabe zur Person)',
  'lotse.lang': 'Sprache der Oberfläche (keine Angabe zur Person)',
  'lotse.thema': 'Anzeige: hell/dunkel',
  'lotse.einfachSprache': 'Anzeige: Einfache Sprache',
  'lotse.zweisprachig': 'Anzeige: zweisprachige Ausgabe',
  'lotse.deNetz': 'Anzeige: wichtige Sätze auch auf Deutsch',
  'lotse.checkWeg': 'Anzeige: Fragebogen Schritt für Schritt oder auf einer Seite',
  'lotse.beratung': 'Anzeige: Beratungsmodus (Paragrafen zeigen); die Profi-Lizenz wird gelöscht',
  'lotse.auftakt': 'Merker nur bis zum Schließen (sessionStorage): Startbild mit Logo schon gezeigt; keine Angaben',
  'lotse.offen': 'Merker nur bis zum Schließen (sessionStorage): Zufallskennung des geöffneten Vorgangs, damit Neuladen ihn behält; keine Angaben',
  'lotse.autoGefragt': '„Automatisch löschen“: Merker, dass die App danach gefragt hat (gehört zur Einstellung, die bleibt)',
  'lotse.vorgaenge': '„Automatisch löschen“ (tage) und der neue leere Vorgang ohne Namen und Daten (wird unten geprüft)'
};

const quellen = () => fs.readdirSync(path.join(G.WURZEL, 'src')).filter((f) => f.endsWith('.js')).map((f) => 'src/' + f)
  .concat(fs.readdirSync(path.join(G.WURZEL, 'erweiterungen')).filter((f) => f.endsWith('.js')).map((f) => 'erweiterungen/' + f));

(async () => {
  // 1. Bauwächter
  {
    const sh = G.lies('tools/paket-bauen.sh');
    const f = [];
    if (!/lizenz-schluessel\.json/.test(sh)) f.push('tools/paket-bauen.sh: liest erweiterungen/lizenz-schluessel.json nicht');
    if (!/demo/.test(sh) || !/exit\s+[1-9]/.test(sh)) f.push('tools/paket-bauen.sh: kein Abbruch bei "demo": true');
    if (!/\$\{?TESTBAU\b/.test(sh)) f.push('tools/paket-bauen.sh: kein Schalter TESTBAU=1 für bewusste Testbauten');
    // Verhalten: Trockenlauf mit dem Demo-Schlüssel bricht ab, mit TESTBAU=1 nicht (der Schlüssel im Repo ist bis zum Verkauf der Demo-Schlüssel)
    if (JSON.parse(G.lies('erweiterungen/lizenz-schluessel.json')).demo === true) {
      const lauf = (env) => require('child_process').spawnSync('bash', ['tools/paket-bauen.sh', '156', '/tmp/pb-bauwaechter', '-', '-'], { cwd: G.WURZEL, encoding: 'utf8', env: Object.assign({}, process.env, { TROCKEN: '1' }, env) });
      const ohne = lauf({}), mit = lauf({ TESTBAU: '1' });
      if (ohne.status === 0 || !/DEMO-LIZENZSCHLÜSSEL/.test(ohne.stdout)) f.push('tools/paket-bauen.sh: Trockenlauf mit Demo-Schlüssel bricht nicht ab (Status ' + ohne.status + ')');
      if (mit.status !== 0) f.push('tools/paket-bauen.sh: Trockenlauf mit TESTBAU=1 bricht ab: ' + (mit.stdout + mit.stderr).trim().split('\n').pop());
    }
    pruefe('bau-demo', '[pb-bauwaechter] Paketbau bricht bei Demo-Lizenzschlüssel ab (Schalter für Testbauten)', f);
  }

  // 2. Alles löschen + Datenmigration, je Fassung
  const KEYS = new Set();
  for (const q of quellen()) for (const m of G.lies(q).matchAll(/['"`](lotse[.-][A-Za-z0-9_.-]*[A-Za-z0-9_])['"`]/g)) KEYS.add(m[1]);
  const { render } = G.build;
  for (const app of G.APPS) {
    const html = render({ variante: app.variante, umfang: app.umfang }).html;
    const alt = { s: { adults: 1, kids: 0, ek1Art: 'lohn', ek1Brutto: 2100, ek1Netto: 1600, miete: 640, mietstufe: '3', vermoegen: 500, bezug: {} }, p: { name: 'Erika Muster' }, e: true };
    const mem = { 'lotse.state': JSON.stringify(alt), 'lotse.ack': '1', 'lotse-lang': 'de' };
    const errors = [];
    const oeffne = (m) => new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
      runScripts: 'dangerously', pretendToBeVisual: true,
      beforeParse(w) {
        w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {}; w.confirm = () => true; w.alert = () => {};
        Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
        Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; }, clear: () => { for (const k of Object.keys(m)) delete m[k]; }, key: (i) => Object.keys(m)[i] || null, get length() { return Object.keys(m).length; } }, configurable: true });
        w.addEventListener('error', (e) => errors.push(e.message));
      }
    });
    const dom = oeffne(mem);
    const d = dom.window.document;
    await warte(150);
    const miete = d.getElementById('miete');
    // Pflege fragt die Miete nicht im Formular „miete“ ab: dann gilt die Übernahme im Speicher (Vorgang mit den alten Angaben)
    const imSpeicher = /640/.test(mem['lotse.vorgaenge'] || '') || /640/.test(mem['lotse.state'] || '');
    pruefe('migration-' + app.id, `[pb-loeschen] ${app.name}: alter Stand (nur lotse.state) wird ohne Skriptfehler übernommen`,
      [].concat(errors.length ? ['Skriptfehler: ' + errors.slice(0, 3).join(' | ')] : [], (miete && miete.value === '640') || imSpeicher ? [] : ['Miete 640 aus dem alten Stand fehlt (Feld: ' + (miete ? miete.value : '–') + ')']));
    // Jeden Schlüssel aus dem Code belegen, dann „Alles löschen“ wie in der Oberfläche
    for (const k of KEYS) if (!(k in mem) && !/\.$/.test(k)) mem[k] = k === 'lotse-lang' ? 'de' : '1';
    const btn = d.getElementById('vgAlle');
    if (!btn) { pruefe('loeschen-' + app.id, `[pb-loeschen] ${app.name}: Knopf „Alles löschen“ (#vgAlle) vorhanden`, ['#vgAlle fehlt']); continue; }
    btn.click();
    // Die Zeile „Alles löschen“ nennt die Profi-Lizenz nur, wenn eine gültige eingelesen ist (Opus-Prüfung PR #337; seit 13.12.2026 sehen
    // Ratsuchende ohne Lizenz nichts für Berater, test/test-ansicht-ratsuchende.js [ansicht-rs]). Hier ist lotse.profi ungültig ('1'): ohne Hinweis
    { const txt = btn.textContent, mitLizenz = /Lizenz für Fachkräfte/.test(txt);
      pruefe('loeschen-lizenz-' + app.id, `[pb-loeschen] ${app.name}: Zeile „Alles löschen“ ohne gültige Lizenz ohne Hinweis auf die Lizenz für Fachkräfte`, mitLizenz ? ['l.alleWasProfi erscheint ohne gültige Lizenz'] : []); }
    const ja = d.getElementById('loeschJa'); if (ja) ja.click();
    await warte(120);
    const restVon = (m) => {
      const rest = Object.keys(m).filter((k) => /^lotse[.-]/.test(k) && !(k in BLEIBT)).sort();
      // lotse.vorgaenge darf nur die Einstellung „Automatisch löschen“ und den neuen, leeren Vorgang enthalten (ohne Namen, ohne Daten)
      if ('lotse.vorgaenge' in m) {
        let o = null; try { o = JSON.parse(m['lotse.vorgaenge']); } catch (e) {}
        const leer = (v) => v && !v.name && !v.sperre && (v.daten == null || Object.keys(v.daten).length === 0);
        const ok = o && Object.keys(o).every((x) => ['v', 'tage', 'zuletzt', 'klar'].includes(x)) && (!o.klar || (Array.isArray(o.klar.liste) && o.klar.liste.length <= 1 && o.klar.liste.every(leer)));
        if (!ok) rest.push('lotse.vorgaenge (mehr als „Automatisch löschen“ und ein leerer Vorgang)');
      }
      return rest;
    };
    pruefe('loeschen-' + app.id, `[pb-loeschen] ${app.name}: „Alles löschen“ entfernt jeden der ${KEYS.size} lotse-Schlüssel aus dem Code (außer: ${Object.keys(BLEIBT).join(', ')})`, restVon(mem).map((k) => k + ': bleibt nach „Alles löschen“'));
    dom.window.close();
    // PIN vergessen (Sperrbildschirm › „Alles löschen und neu beginnen“, .vg-vergessen) löscht genauso viel wie „Alles löschen“
    // (Opus-Prüfung PR #337: vorher nur die Vorgänge, Fristen, Merker und Profi-Lizenz blieben)
    {
      const m2 = { 'lotse.state': JSON.stringify(alt), 'lotse.ack': '1', 'lotse-lang': 'de' }, f = [];
      const d1 = oeffne(m2); await warte(150);
      const sw = d1.window.document.getElementById('vgPinSchalter');
      if (sw) {
        sw.click();
        const doc = d1.window.document, p1 = doc.getElementById('vgPin1'), p2 = doc.getElementById('vgPin2');
        if (p1 && p2) { p1.value = '258013'; p2.value = '258013'; doc.getElementById('vgPinForm').dispatchEvent(new d1.window.Event('submit', { bubbles: true, cancelable: true })); }
        for (let i = 0; i < 100 && !/"pin"/.test(m2['lotse.vorgaenge'] || ''); i++) await warte(50);
      }
      d1.window.close();
      if (!/"pin"/.test(m2['lotse.vorgaenge'] || '')) f.push('PIN ließ sich im Test nicht festlegen (#vgPinSchalter, #vgPin1/2)');
      else {
        for (const k of KEYS) if (!(k in m2) && !/\.$/.test(k)) m2[k] = k === 'lotse-lang' ? 'de' : '1';
        // Ansicht für Ratsuchende (lotse.rsAnsicht = '1') bewusst ohne „PIN vergessen → alles löschen“ (Entscheidung 13.12.2026, src/app.js
        // angabenLoeschen/vgSperre, test/test-ansicht-ratsuchende.js [ansicht-rs-sicher]): Gegenprobe unten. Der normale Fall läuft mit '0' –
        // vorher belegte dieser Test auch lotse.rsAnsicht mit '1' und hielt das gewollte Nicht-Löschen für einen Fehler (13.12.2026).
        const m3 = Object.assign({}, m2, { 'lotse.rsAnsicht': '1' });
        m2['lotse.rsAnsicht'] = '0';
        const d2 = oeffne(m2); await warte(150);
        const wb = d2.window.document.querySelector('#vgSperre .vg-vergessen button');
        if (!wb) f.push('Sperrbildschirm ohne Knopf in .vg-vergessen');
        else { wb.click(); await warte(150); restVon(m2).forEach((k) => f.push(k + ': bleibt nach „PIN vergessen – alles löschen“')); }
        d2.window.close();
        const d3 = oeffne(m3); await warte(150);
        const doc3 = d3.window.document, vg3 = doc3.getElementById('vgVergessen'), wb3 = doc3.querySelector('#vgSperre .vg-vergessen button');
        if (app.variante === 'pflege') {
          // SoLo Pflege & Rente hat keine Ansicht für Ratsuchende (keine Lizenz): ein gemerktes lotse.rsAnsicht = '1' (gemeinsamer Web-Speicher)
          // wirkt nicht, „PIN vergessen“ löscht wie sonst (src/app.js Store.get('lotse.rsAnsicht'), tools/sie-schluessel.js)
          if (!vg3 || vg3.hidden || !wb3) f.push('Pflege mit gemerktem lotse.rsAnsicht: „PIN vergessen“ fehlt (Ansicht für Ratsuchende darf dort nicht wirken)');
          else { wb3.click(); await warte(150); if (/"pin"/.test(m3['lotse.vorgaenge'] || '')) f.push('Pflege mit gemerktem lotse.rsAnsicht: „PIN vergessen“ hat nicht gelöscht'); }
        } else {
          if (vg3 && !vg3.hidden) f.push('Ansicht für Ratsuchende: „PIN vergessen“ auf dem Sperrbildschirm sichtbar');
          if (wb3) { wb3.click(); await warte(150); }
          if (!/"pin"/.test(m3['lotse.vorgaenge'] || '') || m3['lotse.profi'] !== '1') f.push('Ansicht für Ratsuchende: „PIN vergessen“ hat Vorgänge oder Lizenz gelöscht');
        }
        d3.window.close();
      }
      pruefe('pin-vergessen-' + app.id, `[pb-loeschen] ${app.name}: „PIN vergessen – alles löschen“ entfernt dieselben Schlüssel wie „Alles löschen“`, f);
    }
  }

  // 3. CSV-Formelschutz
  {
    const f = [];
    for (const q of quellen()) {
      const s = G.lies(q);
      if (!/text\/csv|\.csv['"]/.test(s)) continue;
      const schutz = [...s.matchAll(/function (csv\w*Feld|\w*[Ff]ormel\w*)\s*\(([^)]*)\)\s*\{([^\n]*)\}/g)];
      if (!schutz.length) { f.push(q + ': CSV-Ausgabe ohne Formelschutz-Funktion'); continue; }
      for (const m of schutz) {
        const fn = new Function(m[2], m[3]);
        const boese = ['=1+1', '+1', '-1+1', '@SUMME(A1)', '\t=1', '\r=1', '=HYPERLINK("http://x")'];
        const durch = boese.filter((b) => { const r = String(fn(b)).replace(/^"/, ''); return /^[=+\-@\t\r]/.test(r); });
        if (durch.length) f.push(`${q} ${m[1]}: lässt Formel durch: ${durch.map((x) => JSON.stringify(x)).join(', ')}`);
      }
      // jede CSV-Zeile läuft über die Schutzfunktion: in Dateien mit CSV-Ausgabe kein .join(';') auf Daten ohne vorheriges map(Schutz)
      const name = schutz[0][1];
      const roh = [...s.matchAll(/\]\.join\(';'\)/g)].filter((m) => !new RegExp('map\\(' + name + '\\)\\s*$').test(s.slice(Math.max(0, m.index - 200), m.index + 1).replace(/\]$/, '')));
      const ohne = [...s.matchAll(/\.join\(';'\)/g)].filter((m) => !s.slice(Math.max(0, m.index - 30), m.index).includes('map(' + name + ')')).length;
      if (ohne && roh.length) f.push(`${q}: ${ohne} CSV-Zeile(n) mit join(';') ohne map(${name}) davor – Felder prüfen`);
    }
    pruefe('csv', '[pb-csv] CSV-Ausgaben mit Formelschutz (=, +, -, @, Tab, CR)', f);
  }

  // 4. Keine Fremdverbindungen, je Fassung (Web-Datei, gebaut wie scripts/build.js build())
  for (const app of G.APPS) {
    const html = render({ variante: app.variante, umfang: app.umfang }).html;
    const f = [];
    const code = html.replace(/<script type="application\/json"[^>]*>[^<]*<\/script>/g, '');
    for (const m of code.matchAll(/<(img|script|link|iframe|audio|video|source|embed|object)\b[^>]*\b(src|href|data)\s*=\s*["']https?:/gi)) if (!(m[1].toLowerCase() === 'link' && /rel=["'](?!stylesheet|preload|prefetch|preconnect|icon|manifest)/i.test(m[0]))) f.push('lädt automatisch: ' + m[0].slice(0, 120));
    for (const m of code.matchAll(/url\(\s*['"]?https?:[^)]*\)|@import\s+['"]?https?:/gi)) f.push('CSS lädt aus dem Netz: ' + m[0].slice(0, 100));
    for (const api of ['navigator.sendBeacon', 'new WebSocket', 'new EventSource', 'new XMLHttpRequest', 'importScripts(']) {
      // XMLHttpRequest nur für eigene Datendateien im App-Paket (src/behoerden.js pvDatei: Adresse muss „daten/….json“ sein)
      for (let i = code.indexOf(api); i >= 0; i = code.indexOf(api, i + 1)) if (!(api === 'new XMLHttpRequest' && /\^daten\\\/\[a-z-\]\+\\\.json\$/.test(code.slice(Math.max(0, i - 300), i)))) f.push('Netz-API im Code: ' + api);
    }
    const hosts = new Set();
    for (const m of code.matchAll(/fetch\(\s*['"`](https?:\/\/[^/'"`]+)/g)) hosts.add(m[1]);
    for (const m of code.matchAll(/['"](https:\/\/[^/'"]+)\/[^'"]*\.(?:m?js|wasm|traineddata(?:\.gz)?)['"]/g)) hosts.add(m[1]);
    const fremd = [...hosts].filter((h) => !['https://cdnjs.cloudflare.com', 'https://cdn.jsdelivr.net'].includes(h));
    if (fremd.length) f.push('Programm/Daten von fremden Quellen: ' + fremd.join(', '));
    const csp = G.build.webCsp(G.build.ohneInline(html).hashes);
    const connect = ((csp.split(';').map((x) => x.trim()).find((x) => x.startsWith('connect-src ')) || '').split(/\s+/).slice(1)).filter((x) => /^https?:/.test(x));
    const connFremd = connect.filter((h) => !['https://cdnjs.cloudflare.com', 'https://cdn.jsdelivr.net'].includes(h));
    if (connFremd.length) f.push('CSP connect-src erlaubt fremde Quellen: ' + connFremd.join(' '));
    pruefe('netz-' + app.id, `[pb-netz] ${app.name}: keine Fremdverbindungen (nur cdnjs/jsDelivr auf Knopfdruck)`, f);
  }

  // 5. Startgröße Start-Version
  {
    const html = render({ umfang: 'start' }).html;
    const start = Buffer.byteLength(html.replace(/<script type="application\/json" id="solo-(sprache|daten)-[^"]+">[^<]*<\/script>\n/g, ''), 'utf8');
    SG.warnung(start, 'SoLo Start-Version Web (beim Start geparster Teil)');
    pruefe('startgroesse-start', `[pb-startgroesse] SoLo Start-Version: beim Start geparster Teil unter 4 MB (${SG.kb(start)})`, SG.unterGrenze(start) ? [] : [SG.kb(start)]);
  }
  ende('Technik je Fassung');
})().catch((e) => { console.log('ROT  [pb-technik] Absturz: ' + (e && e.stack || e)); process.exit(1); });
