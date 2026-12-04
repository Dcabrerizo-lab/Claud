#!/usr/bin/env node
// Wöchentliche Link-Prüfung (GitHub Actions, Workflow „Link-Prüfung“, .github/workflows/link-pruefung.yml).
// Sammelt alle externen Links der App und prüft sie online: HTTP-Status, Weiterleitungsziel, bei PDFs Typ und Größe,
// bei Seiten den Titel (Fingerabdruck). Befunde: 4xx/5xx, Weiterleitung auf andere Domain oder auf die Startseite
// (typisch für entfernte Formulare), geänderter Titel bei Formularseiten, „PDF“ liefert kein PDF mehr.
// Seiten mit Bot-Schutz werden als „nicht prüfbar“ gemeldet (nie verschwiegen); begründete Ausnahmen: tools/link-pruefung-ausnahmen.json.
// Titel-Vergleich gegen tools/link-pruefung-titel.json (gespeicherte Titel der Formularseiten; neu erzeugen: siehe docs/PRUEFUNGEN.md).
//
// Aufruf:
//   node tools/link-pruefung.js --sammeln                 nur sammeln und auflisten (ohne Netz)
//   node tools/link-pruefung.js [--json f] [--md f] [--issue] [--parallel 10] [--grenze N] [--nur app|beleg|doku] [--nur-domain host]
//     --nur-gii: nur gesetze-im-internet.de (von GitHub aus nicht erreichbar; lokal in einer Sitzung prüfen)
//     --issue: Issue mit Label „pruefung-links“ anlegen/aktualisieren (GITHUB_TOKEN, GITHUB_REPOSITORY), ohne Befund schließen.
//     --titel-neu f: aktuelle Titel der Formularseiten als neue Vergleichsdatei schreiben.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const KENNUNG = 'Mozilla/5.0 (compatible; SoLo-Linkpruefung/1.0; Projekt Sozialleistungslotse, woechentliche Linkpruefung)';
const ZEITLIMIT = 20000; // ms je Anfrage
const PAUSE_DOMAIN = 1500; // ms zwischen zwei Anfragen an dieselbe Domain
const WIEDERHOLUNGEN = 2;
const DOMAIN_AUS = 3; // Netzfehler in Folge, ab denen eine Domain als „antwortet nicht“ gilt (spart bei toten Servern je Link 75 s)
const LINK_GESAMT = 180000; // ms je Link insgesamt (bis 10 Weiterleitungen × 3 Versuche × 20 s wären sonst möglich)
const MAX_KOERPER = 256 * 1024; // so viel einer Seite wird gelesen (für den Titel)
const LABEL = 'pruefung-links';

// ---------------------------------------------------------------- Sammeln
const URL_RE = /https?:\/\/[^\s"'<>`\\)\]{}|^]+/g;

function sauber(u) {
  let x = u.replace(/&amp;/g, '&');
  // Satzzeichen am Ende gehören nicht zum Link (z. B. „…/__6.html,“ in Quellenkommentaren)
  for (;;) {
    const y = x.replace(/[.,;:!?*'’”“]+$/, '');
    if (y === x) break;
    x = y;
  }
  return x;
}

function ladeAusnahmen(root) {
  const f = path.join(root || ROOT, 'tools', 'link-pruefung-ausnahmen.json');
  const a = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
  return {
    ignorieren: (a.ignorieren || []).map((x) => ({ re: new RegExp(x.muster), grund: x.grund })),
    nichtPruefbar: (a.nicht_pruefbar || []).map((x) => ({ domain: x.domain, grund: x.grund, nurNetz: !!x.nur_netzfehler })),
    weiterleitungOk: (a.weiterleitung_ok || []).map((x) => ({ von: new RegExp(x.von), nach: new RegExp(x.nach), grund: x.grund })),
    keinFormular: (a.kein_formular || []).map((x) => ({ re: new RegExp(x.muster), grund: x.grund })),
  };
}

// Links, die nur als Bausteine im Code stehen (Vorlage zum Zusammensetzen) oder keine Webseiten sind
function istBaustein(u) {
  if (/[=@]$/.test(u) || u.includes('${') || u.includes('%s') || u.includes('…')) return 'Vorlage (wird im Code ergänzt)';
  let p;
  try { p = new URL(u); } catch (e) { return 'kein gültiger Link'; }
  if (!p.hostname.includes('.')) return 'kein öffentlicher Host';
  if (/^(localhost|127\.|10\.|192\.168\.)/.test(p.hostname) || /(^|\.)(example\.(com|org|de)|test|invalid)$/.test(p.hostname)) return 'Beispiel-Adresse';
  return null;
}

// Zeilen-/Blockkommentare in JS und HTML erkennen (einfach, für Quellenangaben genügt das)
function kommentarBereiche(text, art) {
  const ber = [];
  if (art === 'html') {
    const re = /<!--[\s\S]*?-->/g; let m;
    while ((m = re.exec(text))) ber.push([m.index, m.index + m[0].length]);
    // eingebettete Skripte: JS-Kommentare darin ebenso
    const s = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
    while ((m = s.exec(text))) for (const [a, b] of kommentarBereiche(m[1], 'js')) ber.push([m.index + m[0].indexOf(m[1]) + a, m.index + m[0].indexOf(m[1]) + b]);
    return ber;
  }
  if (art !== 'js') return ber;
  let i = 0, str = null;
  while (i < text.length) {
    const c = text[i], n = text[i + 1];
    if (str) {
      if (c === '\\') { i += 2; continue; }
      if (c === str || (c === '\n' && str !== '`')) str = null;
      i++; continue;
    }
    if (c === '"' || c === "'" || c === '`') { str = c; i++; continue; }
    if (c === '/' && n === '/') { const e = text.indexOf('\n', i); const end = e < 0 ? text.length : e; ber.push([i, end]); i = end; continue; }
    if (c === '/' && n === '*') { const e = text.indexOf('*/', i + 2); const end = e < 0 ? text.length : e + 2; ber.push([i, end]); i = end; continue; }
    // Regex-Literale grob überspringen (nach Operator/Klammer), damit „/'/“ keine Zeichenkette öffnet
    if (c === '/' && /[(,=:[!&|?{};]\s*$/.test(text.slice(Math.max(0, i - 20), i))) {
      let j = i + 1, klasse = false;
      while (j < text.length && text[j] !== '\n') {
        if (text[j] === '\\') { j += 2; continue; }
        if (text[j] === '[') klasse = true; else if (text[j] === ']') klasse = false;
        else if (text[j] === '/' && !klasse) break;
        j++;
      }
      if (text[j] === '/') { i = j + 1; continue; }
    }
    i++;
  }
  return ber;
}

function zeileVon(text, idx) { let z = 1; for (let i = text.indexOf('\n'); i >= 0 && i < idx; i = text.indexOf('\n', i + 1)) z++; return z; }

// JSON durchlaufen: Fundstelle mit Schlüsselpfad (z. B. kreise.09161.web oder o[12][3])
function jsonLinks(obj, pfad, aus) {
  if (typeof obj === 'string') { const m = obj.match(URL_RE); if (m) for (const u of m) aus.push({ roh: u, pfad }); }
  else if (Array.isArray(obj)) obj.forEach((v, i) => jsonLinks(v, pfad + '[' + i + ']', aus));
  else if (obj && typeof obj === 'object') for (const k of Object.keys(obj)) jsonLinks(obj[k], pfad ? pfad + '.' + k : k, aus);
}

function alleDateien(dir, filter) {
  if (!fs.existsSync(dir)) return [];
  const aus = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) aus.push(...alleDateien(f, filter));
    else if (filter(e.name)) aus.push(f);
  }
  return aus.sort();
}

// Welche Dateien werden durchsucht? bereich „app“ (App-Inhalt) oder „doku“ (nur Doku)
function quellDateien(root) {
  const r = (p) => path.join(root, p);
  const nurHier = (d, filter) => (fs.existsSync(r(d)) ? fs.readdirSync(r(d)).filter(filter).sort().map((n) => path.join(r(d), n)) : []);
  const app = [
    ...nurHier('src', (n) => /\.(js|html)$/.test(n)),
    ...nurHier('src/variante', (n) => /\.html$/.test(n)),
    ...alleDateien(r('src/lang'), (n) => n.endsWith('.json')),
    ...nurHier('erweiterungen', (n) => /\.(js|json)$/.test(n)),
    ...nurHier('content', (n) => n.endsWith('.json')), // content/quellen/ = Rohabrufe, nicht in der App
  ];
  const doku = alleDateien(r('docs'), (n) => /\.(md|html|txt|csv)$/.test(n));
  return { app, doku };
}

function sammeln(root, opt) {
  root = root || ROOT;
  const aus = (opt && opt.ausnahmen) || ladeAusnahmen(root);
  const links = new Map();
  const ignoriert = [];
  const dazu = (rohUrl, bereich, fund) => {
    const url = sauber(rohUrl);
    const b = istBaustein(url);
    const ig = !b && aus.ignorieren.find((x) => x.re.test(url));
    if (b || ig) { ignoriert.push({ url, grund: b || ig.grund, fund }); return; }
    if (!links.has(url)) links.set(url, { url, fundstellen: [] });
    links.get(url).fundstellen.push(Object.assign({ bereich }, fund));
  };
  const { app, doku } = quellDateien(root);
  for (const [bereich, liste] of [['app', app], ['doku', doku]]) {
    for (const f of liste) {
      const rel = path.relative(root, f).split(path.sep).join('/');
      const text = fs.readFileSync(f, 'utf8');
      if (f.endsWith('.json')) {
        let obj; try { obj = JSON.parse(text); } catch (e) { obj = null; }
        if (obj) { const l = []; jsonLinks(obj, '', l); for (const x of l) dazu(x.roh, bereich, { datei: rel, ort: x.pfad, art: 'daten' }); continue; }
      }
      const art = f.endsWith('.js') ? 'js' : f.endsWith('.html') ? 'html' : 'text';
      const kom = bereich === 'app' ? kommentarBereiche(text, art) : [];
      let m; URL_RE.lastIndex = 0;
      while ((m = URL_RE.exec(text))) {
        const imKommentar = kom.some(([a, b]) => m.index >= a && m.index < b);
        dazu(m[0], bereich, { datei: rel, ort: String(zeileVon(text, m.index)), art: bereich === 'doku' ? 'doku' : imKommentar ? 'kommentar' : 'text' });
      }
    }
  }
  // Gruppe je Link: „app“ (Text oder Daten der App), „beleg“ (nur Quellenkommentar im Code), „doku“ (nur in docs/)
  for (const l of links.values()) {
    const arten = new Set(l.fundstellen.map((x) => x.art));
    l.gruppe = arten.has('text') || arten.has('daten') ? 'app' : arten.has('kommentar') ? 'beleg' : 'doku';
    l.formular = istFormular(l, aus);
  }
  return { links: [...links.values()].sort((a, b) => a.url.localeCompare(b.url)), ignoriert };
}

// Formularseite: Titel wird gegen den gespeicherten verglichen (entfernte Formulare zeigen oft eine andere Seite)
function istFormular(l, aus) {
  if (aus && aus.keinFormular.some((x) => x.re.test(l.url))) return false;
  if (/\.pdf($|[?#])/i.test(l.url)) return true;
  if (/formular|antrag|antraege|vordruck|download|merkblatt/i.test(l.url)) return true;
  return l.fundstellen.some((f) => /^src\/(formulare|antraege)\.js$/.test(f.datei) && f.art !== 'kommentar');
}

// ---------------------------------------------------------------- Bewerten (ohne Netz testbar)
function basisDomain(host) {
  const t = host.toLowerCase().replace(/\.$/, '').split('.');
  if (t.length <= 2) return t.join('.');
  const zweit = ['co', 'com', 'org', 'gov', 'gv', 'or', 'ac'];
  return t.slice(zweit.includes(t[t.length - 2]) ? -3 : -2).join('.');
}
const STARTSEITE = /^\/?(index\.(html?|php|jsp|aspx?)|start(seite)?(\.html?)?|home(page)?(\.html?)?|portal|de|de\/(index\.html?|start(seite)?\.html?|startseite)?)?\/?$/i;
const FEHLERSEITE = /(^|\/)(404|error|fehler|fehlerseite|seite-nicht-gefunden|not-?found|page-not-found)([./-]|$)/i;

function istStartseite(vonUrl, nachUrl) {
  let a, b; try { a = new URL(vonUrl); b = new URL(nachUrl); } catch (e) { return false; }
  const vonTief = !STARTSEITE.test(a.pathname) || a.search.length > 1;
  return vonTief && STARTSEITE.test(b.pathname) && b.search.length <= 1;
}

const KEINE_VERBINDUNG = /CONNECT_TIMEOUT|Zeitlimit|ETIMEDOUT|ECONNRESET|Domain antwortet nicht|SocketError|other side closed|UND_ERR_SOCKET/;
const NP_VERBINDUNG = 'keine Verbindung von GitHub aus (Zeitlimit/Abbruch, auch beim zweiten Versuch; oft Sperre für Server außerhalb Deutschlands) – im Browser prüfen';
const titelNorm = (t) => String(t || '').replace(/\s+/g, ' ').trim();
const fingerabdruck = (t) => crypto.createHash('sha1').update(titelNorm(t).toLowerCase()).digest('hex').slice(0, 10);

// Ergebnis eines Abrufs (erg) -> Befunde [{typ, text}] und ggf. nichtPruefbar-Grund
function bewerten(link, erg, opt) {
  const aus = (opt && opt.ausnahmen) || { nichtPruefbar: [], weiterleitungOk: [] };
  const titelAlt = (opt && opt.titel) || {};
  const befunde = [];
  let host = ''; try { host = new URL(link.url).hostname; } catch (e) { /* bleibt leer */ }
  const ausnahme = aus.nichtPruefbar.find((x) => host === x.domain || host.endsWith('.' + x.domain));
  const np = (grund) => ({ befunde: [], nichtPruefbar: grund });
  if (erg.fehler) {
    if (ausnahme) return np(ausnahme.grund);
    if (/ENOTFOUND|EAI_AGAIN.*dauerhaft/.test(erg.fehler)) befunde.push({ typ: 'tot', text: 'Domain nicht gefunden (' + erg.fehler + ')' });
    // Zertifikatskette unvollständig: Browser ergänzen sie meist selbst (AIA), Node nicht → kein Befund
    else if (/UNABLE_TO_VERIFY_LEAF_SIGNATURE|UNABLE_TO_GET_ISSUER_CERT/.test(erg.fehler)) return np('Zertifikatskette des Servers unvollständig (Browser ergänzen sie meist) – im Browser prüfen');
    else if (/CERT|SSL|TLS/.test(erg.fehler)) befunde.push({ typ: 'zertifikat', text: 'Zertifikat/Verschlüsselung fehlerhaft, Browser warnt (' + erg.fehler.slice(0, 90) + ')' });
    // Keine Verbindung (Zeitlimit, Abbruch): im ersten Lauf (03.12.2026) bei rund 40 deutschen Behördenservern, die im Browser
    // gehen; viele sperren Rechenzentren außerhalb Deutschlands. Daher „nicht prüfbar“ (aufgelistet, nie verschwiegen), kein Befund.
    else if (KEINE_VERBINDUNG.test(erg.fehler)) return np(NP_VERBINDUNG);
    else befunde.push({ typ: 'nicht-erreichbar', text: erg.fehler });
    return { befunde };
  }
  const s = erg.status;
  if (erg.botSchutz) return np((ausnahme ? ausnahme.grund + '; ' : '') + erg.botSchutz);
  if (s >= 400) {
    if (ausnahme && !ausnahme.nurNetz) return np(ausnahme.grund + ' (heute: HTTP ' + s + ')');
    // 428 (rhein-erft-kreis.de, 03.12.2026): Sperre für automatische Abrufe, im Browser erreichbar
    if (s === 401 || s === 403 || s === 428 || s === 429) return np('HTTP ' + s + ': Zugriff für automatische Abrufe verweigert (Bot-Schutz o. Ä.), von Hand prüfen');
    befunde.push({ typ: s === 404 || s === 410 ? 'tot' : 'fehler', text: 'HTTP ' + s });
    return { befunde };
  }
  const ziel = erg.ziel || link.url;
  if (ziel !== link.url) {
    const ok = aus.weiterleitungOk.find((x) => x.von.test(link.url) && x.nach.test(ziel));
    let a = '', b = '', pfadZiel = '';
    try { a = new URL(link.url).hostname; const z = new URL(ziel); b = z.hostname; pfadZiel = z.pathname; } catch (e) { /* ungültig */ }
    if (!ok) {
      if (FEHLERSEITE.test(pfadZiel)) befunde.push({ typ: 'tot', text: 'Weiterleitung auf Fehlerseite: ' + ziel });
      // Startseite einer Gemeinde/Stelle auf neue Domain umgezogen: Link funktioniert, nur Hinweis (erster Lauf: rund 60 solche Fälle)
      else if (basisDomain(a) !== basisDomain(b) && STARTSEITE.test(new URL(link.url).pathname) && new URL(link.url).search.length <= 1) befunde.push({ typ: 'umzug', text: 'Startseite umgezogen nach ' + ziel + ' (Link funktioniert)' });
      else if (basisDomain(a) !== basisDomain(b)) befunde.push({ typ: 'fremde-domain', text: 'Weiterleitung auf andere Domain: ' + ziel });
      else if (istStartseite(link.url, ziel)) befunde.push({ typ: 'startseite', text: 'Weiterleitung auf Startseite (Seite/Formular entfernt?): ' + ziel });
    }
  }
  if (/\.pdf($|[?#])/i.test(link.url) && erg.typ && !/pdf|octet-stream/i.test(erg.typ)) befunde.push({ typ: 'kein-pdf', text: 'liefert kein PDF mehr, sondern ' + erg.typ.split(';')[0] });
  if (link.formular && erg.titel != null && titelAlt[link.url] != null && fingerabdruck(titelAlt[link.url]) !== fingerabdruck(erg.titel)) {
    befunde.push({ typ: 'titel', text: 'Titel geändert: „' + titelNorm(titelAlt[link.url]) + '“ → „' + titelNorm(erg.titel) + '“' });
  }
  return { befunde };
}

// ---------------------------------------------------------------- Abrufen (Netz)
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const letzterAbruf = new Map();
async function domainPause(host) {
  for (;;) {
    const t = letzterAbruf.get(host) || 0, jetzt = Date.now();
    if (jetzt - t >= PAUSE_DOMAIN) { letzterAbruf.set(host, jetzt); return; }
    await warte(PAUSE_DOMAIN - (jetzt - t));
  }
}

function botSchutz(status, h, koerper) {
  const server = (h.get('server') || '').toLowerCase();
  const k = (koerper || '').slice(0, 20000);
  if (h.get('cf-mitigated') || (status >= 400 && /cloudflare/.test(server) && /just a moment|attention required|cf-chl|challenge/i.test(k))) return 'Bot-Schutz (Cloudflare-Abfrage)';
  if (status >= 400 && (/akamaighost/.test(server) || /Reference&#32;&#35;|errors\.edgesuite\.net/.test(k)) && /access denied/i.test(k)) return 'Bot-Schutz (Akamai: Access Denied)';
  if (h.get('x-iinfo') || /incapsula|_Incapsula_Resource/i.test(k)) return 'Bot-Schutz (Imperva/Incapsula)';
  if (status >= 400 && /captcha|are you a robot|bot protection|request rejected|support id is/i.test(k)) return 'Bot-Schutz (Captcha/WAF-Sperrseite)';
  if (status < 400 && /<title>\s*(just a moment|attention required|access denied|request rejected)/i.test(k)) return 'Bot-Schutz (Sperrseite statt Inhalt)';
  return null;
}

function zeichensatz(typ, bytes) {
  const m = /charset=["']?([\w-]+)/i.exec(typ || '') || /<meta[^>]+charset=["']?([\w-]+)/i.exec(bytes.toString('latin1').slice(0, 4000));
  const cs = (m ? m[1] : 'utf-8').toLowerCase();
  try { return new TextDecoder(cs === 'iso-8859-1' || cs === 'latin1' ? 'windows-1252' : cs).decode(bytes); } catch (e) { return new TextDecoder('utf-8').decode(bytes); }
}
function entities(t) {
  return t.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/&auml;/g, 'ä').replace(/&ouml;/g, 'ö').replace(/&uuml;/g, 'ü').replace(/&Auml;/g, 'Ä').replace(/&Ouml;/g, 'Ö').replace(/&Uuml;/g, 'Ü').replace(/&szlig;/g, 'ß').replace(/&ndash;/g, '–').replace(/&mdash;/g, '—');
}

// Eine Anfrage (ohne automatisches Folgen), mit Zeitlimit und Wiederholungen bei Netzfehlern/5xx/429
async function anfrage(url, methode) {
  let letzter;
  for (let v = 0; v <= WIEDERHOLUNGEN; v++) {
    if (v) await warte(5000 * v);
    const host = new URL(url).hostname;
    await domainPause(host);
    const ac = new AbortController();
    const t = setTimeout(() => ac.abort(), ZEITLIMIT);
    try {
      const r = await fetch(url, { method: methode, redirect: 'manual', signal: ac.signal, headers: { 'User-Agent': KENNUNG, Accept: 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8', 'Accept-Language': 'de,en;q=0.5' } });
      let koerper = null, groesse = null;
      if (methode === 'GET' && r.body) {
        const teile = []; let n = 0;
        const leser = r.body.getReader();
        for (;;) { const { done, value } = await leser.read(); if (done) break; teile.push(value); n += value.length; if (n >= MAX_KOERPER) { await leser.cancel().catch(() => {}); break; } }
        const buf = Buffer.concat(teile.map((x) => Buffer.from(x)));
        groesse = n >= MAX_KOERPER ? null : n;
        koerper = /html|xml|text/i.test(r.headers.get('content-type') || '') || !r.headers.get('content-type') ? zeichensatz(r.headers.get('content-type'), buf) : '';
      } else if (r.body) await r.body.cancel().catch(() => {});
      clearTimeout(t);
      letzter = { status: r.status, headers: r.headers, koerper, groesse };
      if ((r.status === 429 || r.status === 502 || r.status === 503 || r.status === 504) && v < WIEDERHOLUNGEN && !botSchutz(r.status, r.headers, koerper)) continue;
      return letzter;
    } catch (e) {
      clearTimeout(t);
      const c = e.cause || {};
      letzter = { fehler: e.name === 'AbortError' ? 'Zeitlimit ' + ZEITLIMIT / 1000 + ' s überschritten' : (c.code || e.code || e.name) + (c.message ? ': ' + c.message : e.message ? ': ' + e.message : '') };
      // Netzfehler (DNS, Zeitlimit, Verbindung) nicht sofort wiederholen: alle Fehler bekommen nach einer Minute einen zweiten Versuch
      // (main). Sofortiges Wiederholen kostete im ersten Lauf bei toten Servern 75 s je Link und ließ den Lauf über eine Stunde laufen.
      return letzter;
    }
  }
  return letzter;
}

const BINAER = /\.(pdf|zip|gz|wasm|docx?|xlsx?|odt|ods|traineddata(\.gz)?|js)($|[?#])/i;
async function pruefeLink(link) {
  let url = link.url, methode = BINAER.test(url) ? 'HEAD' : 'GET';
  const kette = [];
  for (let hop = 0; hop < 10; hop++) {
    const r = await anfrage(url, methode);
    if (r.fehler) {
      if (methode === 'HEAD' && !/Zeitlimit/.test(r.fehler)) { methode = 'GET'; continue; }
      return { fehler: r.fehler, kette };
    }
    const loc = r.headers.get('location');
    if (r.status >= 300 && r.status < 400 && loc) {
      kette.push({ status: r.status, url });
      try { url = new URL(loc, url).href; } catch (e) { return { fehler: 'ungültige Weiterleitung: ' + loc, kette }; }
      continue;
    }
    if (methode === 'HEAD' && r.status >= 400) { methode = 'GET'; continue; } // manche Server können kein HEAD
    const typ = r.headers.get('content-type') || '';
    const laenge = Number(r.headers.get('content-length')) || r.groesse || null;
    const erg = { status: r.status, ziel: url, kette, typ, methode };
    const bs = botSchutz(r.status, r.headers, r.koerper);
    if (bs) erg.botSchutz = bs;
    if (/pdf/i.test(typ) || /\.pdf($|[?#])/i.test(link.url)) erg.groesse = laenge;
    if (r.koerper && /html/i.test(typ)) {
      const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(r.koerper);
      erg.titel = m ? titelNorm(entities(m[1])) : '';
      erg.fingerabdruck = fingerabdruck(erg.titel);
    }
    return erg;
  }
  return { fehler: 'mehr als 10 Weiterleitungen', kette };
}

// Domains parallel, innerhalb einer Domain nacheinander mit Pause
async function allePruefen(links, parallel, fortschritt) {
  const jeDomain = new Map();
  for (const l of links) { let h = '?'; try { h = new URL(l.url).hostname; } catch (e) { /* bleibt ? */ } if (!jeDomain.has(h)) jeDomain.set(h, []); jeDomain.get(h).push(l); }
  const reihen = [...jeDomain.values()].sort((a, b) => b.length - a.length); // große Domains zuerst
  let fertig = 0, letzteMeldung = Date.now();
  const inArbeit = new Set();
  const uhr = setInterval(() => { if (Date.now() - letzteMeldung > 60000) console.log('… seit über 60 s kein Link fertig, in Arbeit: ' + [...inArbeit].join(' ')); }, 60000);
  const arbeiter = async () => {
    for (let r = reihen.shift(); r; r = reihen.shift()) {
      let netzFehler = 0; // Domain antwortet gar nicht: nach DOMAIN_AUS Netzfehlern in Folge den Rest der Domain nicht mehr abfragen
      for (const l of r) {
        if (netzFehler >= DOMAIN_AUS) { l.ergebnis = { fehler: 'Domain antwortet nicht (' + DOMAIN_AUS + ' Links derselben Domain ohne Antwort), nicht einzeln abgefragt' }; fertig++; continue; }
        inArbeit.add(l.url);
        // Wächter: ein Link darf höchstens LINK_GESAMT dauern (erster Lauf 03.12.2026 blieb bei 3000/3127 hängen, bis er abgebrochen wurde)
        let wt;
        const waechter = new Promise((ok) => { wt = setTimeout(() => ok({ fehler: 'Zeitlimit gesamt ' + LINK_GESAMT / 1000 + ' s überschritten (Server antwortet nicht vollständig)' }), LINK_GESAMT); });
        l.ergebnis = await Promise.race([pruefeLink(l).catch((e) => ({ fehler: 'Programmfehler: ' + e.message })), waechter]);
        clearTimeout(wt); inArbeit.delete(l.url);
        netzFehler = l.ergebnis.fehler && !/ENOTFOUND/.test(l.ergebnis.fehler) ? netzFehler + 1 : 0;
        fertig++; letzteMeldung = Date.now(); if (fortschritt && fertig % 100 === 0) fortschritt(fertig, links.length);
      }
    }
  };
  await Promise.all(Array.from({ length: parallel }, arbeiter));
  clearInterval(uhr);
}

// ---------------------------------------------------------------- Bericht
const GRUPPEN = { app: 'In der App (Text oder App-Daten)', beleg: 'Quellenangaben im Code (Kommentare)', doku: 'nur Doku (docs/)' };
const TYPEN = { tot: 'tot', 'kein-pdf': 'kein PDF', startseite: 'Startseite', 'fremde-domain': 'andere Domain', titel: 'Titel geändert', zertifikat: 'Zertifikat', fehler: 'Serverfehler', 'nicht-erreichbar': 'nicht erreichbar', umzug: 'umgezogen' };
const RANG = Object.keys(TYPEN);
const istEcht = (b) => b.typ !== 'umzug'; // „umgezogen“ = nur Hinweis, löst kein Issue aus
const zelle = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
function fundText(l, max) {
  const rang = (x) => (x.bereich === 'doku' ? 2 : x.art === 'kommentar' ? 1 : 0);
  const f = l.fundstellen.slice().sort((a, b) => rang(a) - rang(b)).map((x) => x.datei + (x.ort ? (x.art === 'daten' ? ' ' + x.ort : ':' + x.ort) : ''));
  const u = [...new Set(f)];
  return u.slice(0, max).map((x) => '`' + x + '`').join(', ') + (u.length > max ? ' (+' + (u.length - max) + ' weitere)' : '');
}

function bericht(links, meta) {
  const rang = (l) => Math.min(...l.befunde.filter(istEcht).map((b) => RANG.indexOf(b.typ)));
  const mitBefund = links.filter((l) => l.befunde && l.befunde.some(istEcht)).sort((a, b) => rang(a) - rang(b) || a.url.localeCompare(b.url));
  const hinweise = links.filter((l) => l.befunde && l.befunde.length && !l.befunde.some(istEcht));
  const np = links.filter((l) => l.nichtPruefbar);
  const z = [];
  z.push('<!-- solo-link-pruefung -->');
  z.push('## Link-Prüfung ' + meta.datum);
  z.push('');
  z.push('Geprüft: **' + links.length + '** Links (' + Object.keys(GRUPPEN).map((g) => GRUPPEN[g] + ': ' + links.filter((l) => l.gruppe === g).length).join(', ') + '). ' +
    'Befunde: **' + mitBefund.length + '**, Hinweise: **' + hinweise.length + '**, nicht prüfbar: **' + np.length + '**.' + (meta.lauf ? ' Lauf: ' + meta.lauf + ' (Artefakt `link-pruefung` mit allen Ergebnissen als JSON).' : ''));
  z.push('');
  z.push('So lesen: „tot“ = Seite fehlt (404/410, Fehlerseite, Domain weg). „andere Domain“/„Startseite“ = Weiterleitung, oft ein entferntes Formular. ' +
    '„Titel geändert“ = Formularseite zeigt heute einen anderen Titel. „Zertifikat“ = Browser zeigt eine Sicherheitswarnung. „Serverfehler“/„nicht erreichbar“ = auch beim zweiten Versuch eine Minute später Fehler (kann vorübergehend sein). „Nicht prüfbar“ = keine Verbindung von GitHub aus oder Bot-Schutz, kein Befund. ' +
    'Ersetzen nur mit amtlicher Quelle; danach docs/PRUEFLISTE.md angleichen.');
  for (const g of Object.keys(GRUPPEN)) {
    const liste = mitBefund.filter((l) => l.gruppe === g);
    if (!liste.length) continue;
    z.push('', '### Befunde – ' + GRUPPEN[g] + ' (' + liste.length + ')', '', '| Link | Befund | Fundstellen |', '|---|---|---|');
    for (const l of liste) z.push('| ' + zelle(l.url) + ' | ' + zelle(l.befunde.map((b) => '**' + TYPEN[b.typ] + '**: ' + b.text).join('; ')) + ' | ' + zelle(fundText(l, 3)) + ' |');
  }
  if (hinweise.length) {
    z.push('', '<details><summary>Hinweise: Startseite auf neue Domain umgezogen, Link funktioniert (' + hinweise.length + ')</summary>', '', '| Link | Hinweis | Fundstellen |', '|---|---|---|');
    for (const l of hinweise) z.push('| ' + zelle(l.url) + ' | ' + zelle(l.befunde.map((b) => b.text).join('; ')) + ' | ' + zelle(fundText(l, 2)) + ' |');
    z.push('', '</details>');
  }
  if (np.length) {
    // Domains mit vielen Links in einer Zeile zusammenfassen (z. B. gesetze-im-internet.de mit über 100 Links)
    const jeDomain = new Map();
    for (const l of np) { let h = '?'; try { h = new URL(l.url).hostname; } catch (e) { /* bleibt ? */ } const k = h + '\n' + l.nichtPruefbar; if (!jeDomain.has(k)) jeDomain.set(k, []); jeDomain.get(k).push(l); }
    z.push('', '### Nicht prüfbar (' + np.length + ') – von Hand im Browser ansehen', '', '| Link | Grund | Fundstellen |', '|---|---|---|');
    for (const [k, liste] of jeDomain) {
      if (liste.length >= 4) z.push('| ' + zelle(k.split('\n')[0]) + ' (' + liste.length + ' Links, Liste im Artefakt) | ' + zelle(liste[0].nichtPruefbar) + ' | ' + zelle(fundText({ fundstellen: liste.flatMap((l) => l.fundstellen) }, 2)) + ' |');
      else for (const l of liste) z.push('| ' + zelle(l.url) + ' | ' + zelle(l.nichtPruefbar) + ' | ' + zelle(fundText(l, 2)) + ' |');
    }
  }
  if (!mitBefund.length && !np.length && !hinweise.length) z.push('', 'Keine Befunde.');
  let s = z.join('\n');
  if (s.length > 60000) s = s.slice(0, 59000).replace(/\n[^\n]*$/, '') + '\n\n… gekürzt (GitHub-Grenze). Vollständig im Artefakt `link-pruefung`.';
  return s;
}

// ---------------------------------------------------------------- Issue (GitHub)
async function gh(methode, pfad, body) {
  const r = await fetch('https://api.github.com/repos/' + process.env.GITHUB_REPOSITORY + pfad, {
    method: methode, headers: { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN, Accept: 'application/vnd.github+json', 'User-Agent': 'solo-link-pruefung' },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok && !(methode === 'POST' && pfad === '/labels' && r.status === 422)) throw new Error('GitHub ' + methode + ' ' + pfad + ': ' + r.status + ' ' + (await r.text()).slice(0, 300));
  return r.status === 204 ? null : r.json();
}
async function issueMelden(text, hatBefund, datum) {
  if (!process.env.GITHUB_TOKEN || !process.env.GITHUB_REPOSITORY) { console.log('Kein GITHUB_TOKEN/GITHUB_REPOSITORY: Issue übersprungen.'); return; }
  await gh('POST', '/labels', { name: LABEL, color: 'd93f0b', description: 'Wöchentliche Link-Prüfung (tools/link-pruefung.js)' });
  const offen = (await gh('GET', '/issues?state=open&labels=' + LABEL + '&per_page=10')).filter((i) => !i.pull_request);
  const titel = 'Link-Prüfung: Befunde (Stand ' + datum + ')';
  if (hatBefund) {
    if (offen.length) { await gh('PATCH', '/issues/' + offen[0].number, { title: titel, body: text }); console.log('Issue #' + offen[0].number + ' aktualisiert.'); }
    else { const i = await gh('POST', '/issues', { title: titel, body: text, labels: [LABEL] }); console.log('Issue #' + i.number + ' angelegt.'); }
  } else {
    for (const i of offen) {
      await gh('POST', '/issues/' + i.number + '/comments', { body: 'Link-Prüfung ' + datum + ': keine Befunde mehr. Issue wird geschlossen.' });
      await gh('PATCH', '/issues/' + i.number, { state: 'closed', state_reason: 'completed' });
      console.log('Issue #' + i.number + ' geschlossen.');
    }
  }
}

// ---------------------------------------------------------------- Hauptprogramm
async function main(argv) {
  const opt = { parallel: 10 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--sammeln') opt.sammeln = true;
    else if (a === '--issue') opt.issue = true;
    else if (a === '--nur-gii') opt.nurDomain = 'gesetze-im-internet.de';
    else if (a === '--nur-domain') opt.nurDomain = argv[++i];
    else if (['--json', '--md', '--parallel', '--grenze', '--nur', '--titel-neu'].includes(a)) opt[a.slice(2).replace('-n', 'N')] = argv[++i];
    else { console.log('Unbekannt: ' + a); return 2; }
  }
  const ausnahmen = ladeAusnahmen();
  const { links, ignoriert } = sammeln(ROOT, { ausnahmen });
  let auswahl = opt.nur ? links.filter((l) => l.gruppe === opt.nur) : links;
  if (opt.nurDomain) auswahl = auswahl.filter((l) => { try { const h = new URL(l.url).hostname; return h === opt.nurDomain || h.endsWith('.' + opt.nurDomain); } catch (e) { return false; } });
  if (opt.grenze) auswahl = auswahl.slice(0, Number(opt.grenze));
  const zaehl = (g) => links.filter((l) => l.gruppe === g).length;
  console.log('Gesammelt: ' + links.length + ' Links (App ' + zaehl('app') + ', Code-Belege ' + zaehl('beleg') + ', Doku ' + zaehl('doku') + '), ignoriert ' + ignoriert.length + ', Formularseiten ' + links.filter((l) => l.formular).length);
  if (opt.sammeln) {
    for (const l of auswahl) console.log(l.gruppe.padEnd(5) + (l.formular ? ' F ' : '   ') + l.url + '  ← ' + fundText(l, 2).replace(/`/g, ''));
    return 0;
  }
  const titelDatei = path.join(ROOT, 'tools', 'link-pruefung-titel.json');
  const titel = fs.existsSync(titelDatei) ? JSON.parse(fs.readFileSync(titelDatei, 'utf8')).titel || {} : {};
  const start = Date.now();
  await allePruefen(auswahl, Number(opt.parallel) || 10, (n, g) => console.log('… ' + n + '/' + g + ' (' + Math.round((Date.now() - start) / 1000) + ' s)'));
  // Zweiter Versuch nach einer Minute für vorübergehende Fehler (Zeitlimit, 5xx), damit kurze Ausfälle keinen Alarm geben
  const nochmal = auswahl.filter((l) => (l.ergebnis.fehler && !/ENOTFOUND/.test(l.ergebnis.fehler)) || l.ergebnis.status >= 500);
  if (nochmal.length) { console.log('Zweiter Versuch für ' + nochmal.length + ' Links in 60 s …'); await warte(60000); await allePruefen(nochmal, 6); }
  for (const l of auswahl) Object.assign(l, bewerten(l, l.ergebnis, { ausnahmen, titel }));
  const datum = new Date().toLocaleDateString('de-DE', { timeZone: 'Europe/Berlin' });
  const lauf = process.env.GITHUB_RUN_ID ? process.env.GITHUB_SERVER_URL + '/' + process.env.GITHUB_REPOSITORY + '/actions/runs/' + process.env.GITHUB_RUN_ID : '';
  const text = bericht(auswahl, { datum, lauf });
  const befunde = auswahl.filter((l) => l.befunde.some(istEcht)).length;
  console.log('\n' + text);
  if (opt.json) fs.writeFileSync(opt.json, JSON.stringify({ datum, dauerSekunden: Math.round((Date.now() - start) / 1000), links: auswahl, ignoriert }, null, 1));
  if (opt.md) fs.writeFileSync(opt.md, text + '\n');
  if (opt.titelNeu) {
    const neu = {};
    for (const l of auswahl) if (l.formular && l.ergebnis && l.ergebnis.titel && !l.befunde.some((b) => b.typ !== 'titel')) neu[l.url] = l.ergebnis.titel;
    fs.writeFileSync(opt.titelNeu, JSON.stringify({ stand: datum, hinweis: 'Titel der Formularseiten beim letzten bestätigten Lauf (tools/link-pruefung.js --titel-neu)', titel: neu }, null, 1) + '\n');
  }
  if (opt.issue) await issueMelden(text, befunde > 0, datum);
  return 0;
}

module.exports = { sammeln, sauber, istBaustein, kommentarBereiche, bewerten, basisDomain, istStartseite, istFormular, fingerabdruck, bericht, ladeAusnahmen };
if (require.main === module) main(process.argv.slice(2)).then((c) => process.exit(c), (e) => { console.error(e); process.exit(2); });
