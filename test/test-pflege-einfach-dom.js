// Einfache Sprache im Bereich Pflege (Verkaufsprüfung 03.12.2026): Pflege-Übersicht „Was steht mir zu?“ (pfl.pu.*), Erklärseite (pfl.pi.*),
// Pflegegrad-Einschätzung und Ergebnis (übrige pfl.*, src/lang/einfach/pflege/pflege.json).
//  1. Schlüssel: Jeder Text in src/lang/pflege/de.json hat eine einfache Fassung (Text oder "=").
//     pfl.pu.* / pfl.pi.* in src/lang/einfach/*.json, die übrigen in src/lang/einfach/pflege/pflege.json (Aufbau wie dort, siehe test-einfach-vollstaendig.js).
//     Keine Zahl fällt weg, keine neue Zahl (bis 12 als Ziffer erlaubt), Platzhalter gleich (Beträge kommen aus den Rechenregeln).
//  2. Oberfläche, Start-Version (UMFANG=start) in JSDOM: Ist „Einfache Sprache“ an, zeigt keine Pflege-Seite einen Standardtext, für den es eine
//     eigene einfache Fassung gibt (Übersicht bei Pflegegrad 0 bis 5 samt „Mehr dazu“ und „Weitere“, Erklärseite, Einschätzung, Ergebnis).
//     Schalter wirkt auch, wenn die Seite schon offen ist (Übersicht neu gezeichnet, Erklärseite neu gebaut); aus = wieder Standardtext.
//     Beträge auf der Übersicht sind in beiden Fassungen gleich.
// Aufruf: node test/test-pflege-einfach-dom.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const ROOT = path.join(__dirname, '..');
const LANG = path.join(ROOT, 'src', 'lang');
let n = 0, fails = 0;
const check = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [pflege-einfach-dom] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 600))); } };

// ---------- 1. Schlüssel ----------
const DE = JSON.parse(fs.readFileSync(path.join(LANG, 'pflege', 'de.json'), 'utf8'));
const EIN = {};
fs.readdirSync(path.join(LANG, 'einfach')).filter((f) => f.endsWith('.json') && !f.startsWith('_')).forEach((f) => Object.assign(EIN, JSON.parse(fs.readFileSync(path.join(LANG, 'einfach', f), 'utf8'))));
const PE = JSON.parse(fs.readFileSync(path.join(LANG, 'einfach', 'pflege', 'pflege.json'), 'utf8'));
// pfl.<teil>.<rest> → Wert in pflege.json (text["1.1"][0], m5["5.1"], ui["erg.titel"], antworten.sel[0] …); pfl.m5Oft.* baut pflege-fragen.js selbst
function peWert(k) {
  const m = k.match(/^pfl\.([^.]+)(?:\.(.+))?$/); if (!m || PE[m[1]] === undefined) return undefined;
  const o = PE[m[1]]; if (m[2] === undefined) return typeof o === 'string' ? o : undefined;
  if (o && typeof o === 'object' && !Array.isArray(o) && typeof o[m[2]] === 'string') return o[m[2]];
  const i = m[2].lastIndexOf('.'); const a = i < 0 ? o : o[m[2].slice(0, i)]; const j = Number(i < 0 ? m[2] : m[2].slice(i + 1));
  return Array.isArray(a) && typeof a[j] === 'string' ? a[j] : undefined;
}
const einfachVon = (k) => (/^pfl\.p[ui]\./.test(k) ? EIN[k] : (/^pfl\.m5Oft\./.test(k) && k !== 'pfl.m5Oft.5.12' ? '(pflege-fragen.js)' : peWert(k)));
const ph = (s) => (s.match(/\{[\w:.]+\}/g) || []).sort().join();
const zahlen = (s) => s.replace(/\{[\w:.]+\}/g, '').match(/\d+(?:[.,]\d+)*/g) || [];
const klein = (z) => /^\d+$/.test(z) && Number(z) <= 12;
const ohne = [], zahlFehlt = [], zahlNeu = [], platz = [];
let eigene = 0;
for (const k of Object.keys(DE)) {
  if (!DE[k]) continue;
  const e = einfachVon(k);
  if (typeof e !== 'string' || !e.trim()) { ohne.push(k); continue; }
  if (e === '=' || e === '(pflege-fragen.js)') continue;
  eigene++;
  if (ph(DE[k]) !== ph(e)) platz.push(k);
  const z0 = zahlen(DE[k]), z1 = zahlen(e);
  if (z0.some((z) => !z1.includes(z))) zahlFehlt.push(k + ': ' + z0.filter((z) => !z1.includes(z)).join(' '));
  if (z1.some((z) => !z0.includes(z) && !klein(z))) zahlNeu.push(k);
}
check('Schlüssel: alle Pflege-Texte mit einfacher Fassung (' + Object.keys(DE).length + ')', ohne.length === 0, ohne.slice(0, 20));
check('Schlüssel: Übersicht und Erklärseite (pfl.pu.*, pfl.pi.*) vollständig, mindestens 148', Object.keys(DE).filter((k) => /^pfl\.p[ui]\./.test(k) && typeof EIN[k] === 'string').length >= 148);
check('Schlüssel: keine Zahl weggefallen (Beträge, Fristen, Prozent)', zahlFehlt.length === 0, zahlFehlt.slice(0, 10));
check('Schlüssel: keine neue Zahl', zahlNeu.length === 0, zahlNeu.slice(0, 10));
check('Schlüssel: Platzhalter gleich', platz.length === 0, platz.slice(0, 10));
check('Schlüssel: keine einfache Fassung für Pflege-Schlüssel, die es nicht (mehr) gibt', Object.keys(EIN).filter((k) => /^pfl\./.test(k) && !(k in DE)).length === 0, Object.keys(EIN).filter((k) => /^pfl\./.test(k) && !(k in DE)));

// ---------- 2. Oberfläche (Start-Version) ----------
const { render } = require(path.join(ROOT, 'scripts', 'build.js'));
const start = render({ umfang: 'start' });
check('Bau: Start-Version', /var UMFANG = "start";/.test(start.html));
// Standardtexte, die in Einfacher Sprache anders lauten: dürfen bei eingeschaltetem Schalter nirgends sichtbar sein.
// Platzhalter werden zu „beliebig“; nur Texte mit genug festem Wortlaut zählen (kurze Beschriftungen wie „Geld“ wären mehrdeutig).
const verboten = [];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const alsMuster = (s) => new RegExp('^' + s.split(/\{[\w:.]+\}/).map(esc).join('.+?') + '$');
for (const k of Object.keys(DE)) {
  const e = einfachVon(k);
  if (typeof e !== 'string' || e === '=' || e === '(pflege-fragen.js)' || e === DE[k]) continue;
  if (DE[k].replace(/\{[\w:.]+\}/g, '').length < 12) continue;
  verboten.push({ k, re: alsMuster(DE[k].trim()) });
}

function app(store) {
  const errors = [];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + start.html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true;
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {}; w.print = function () {}; w.confirm = () => true;
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
    }
  });
  return { w: dom.window, d: dom.window.document, errors, store };
}
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
// sichtbare Texte (auch in zugeklappten details: die Person kann sie aufklappen); ohne hidden-Teile
function texte(s, el) {
  const out = []; const tw = s.d.createTreeWalker(el, s.w.NodeFilter.SHOW_TEXT); let x;
  while ((x = tw.nextNode())) { const t = x.nodeValue.replace(/\s+/g, ' ').trim(); if (t && !x.parentElement.closest('script,style,[hidden]')) out.push(t); }
  // Elemente mit mehreren Textknoten (z. B. Tabellenzelle „Budget · …“) auch als Ganzes
  el.querySelectorAll('p,li,h2,h3,summary,td,th,button,label,span,b').forEach((e) => { if (!e.closest('[hidden]')) out.push(e.textContent.replace(/\s+/g, ' ').trim()); });
  return out;
}
const standardSichtbar = (liste) => { const f = []; liste.forEach((t) => verboten.forEach((v) => { if (v.re.test(t)) f.push(v.k + ' = ' + t.slice(0, 90)); })); return [...new Set(f)]; };
const hashZu = (s, a) => { s.w.location.hash = '#' + a; s.w.dispatchEvent(new s.w.HashChangeEvent('hashchange')); };
// Erklärseite über die Adresse öffnen: erst warten, bis die Navigation den Verlauf abgeglichen hat (popstate kommt später, auf langsamen Rechnern später)
async function erklaerseite(s) {
  s.d.getElementById('goLeistungen').click();
  for (let i = 0; i < 100 && s.w.location.hash !== '#leistungen'; i++) await warte(10);
  await warte(20);
  for (let i = 0; i < 5 && s.d.getElementById('app').getAttribute('data-ansicht') !== 'pflegeinfo'; i++) { hashZu(s, 'pflegeinfo'); await warte(40); }
}
const box = (s) => s.d.getElementById('puInhalt');
const zurueck = (s) => s.d.querySelector('#v-pflegestart [data-nav-zurueck]').click();
const betraege = (s) => [...box(s).querySelectorAll('.pu-betrag b')].map((b) => b.textContent.replace(/\s+/g, ' ').trim()); // Betrag ohne Einheit (die Einheit darf einfacher heißen)

// Alle Pflege-Seiten durchgehen und sichtbare Texte je Seite sammeln
async function rundgang(s) {
  const seiten = {}, betr = {};
  s.d.getElementById('goPflege').click(); seiten.auswahl = texte(s, box(s));
  s.d.getElementById('pu-hilfe').click(); seiten.pflegegrad = texte(s, box(s));
  for (const pg of ['0', '1', '2', '3', '4', '5']) {
    box(s).querySelector('.wahl[data-pg="' + pg + '"]').click();
    seiten['uebersicht' + pg] = texte(s, box(s)); betr[pg] = betraege(s);
    zurueck(s);
  }
  await warte(30); // „Zurück“ geht über den Verlauf (popstate kommt später)
  await erklaerseite(s);
  check('Rundgang: Erklärseite offen', s.d.getElementById('app').getAttribute('data-ansicht') === 'pflegeinfo');
  seiten.erklaerseite = texte(s, s.d.getElementById('pflegeInfo'));
  s.d.getElementById('goPflege').click(); s.d.getElementById('pu-schaetzen').click();
  const pa = s.d.getElementById('pflegeAssist'); const titel = () => (s.d.getElementById('pa-q') || {}).textContent || '';
  seiten.einschaetzung = [];
  let schritte = 0;
  for (; schritte < 200 && !/^Wahrscheinlich/.test(titel()); schritte++) {
    seiten.einschaetzung.push(...texte(s, pa));
    const inp = s.d.getElementById('pa-jahre');
    const weiter = () => [...pa.querySelectorAll('button')].find((b) => /Weiter/.test(b.textContent)).click();
    if (inp) { inp.value = '84'; weiter(); continue; }
    if (pa.querySelector('[data-m5]')) { pa.querySelector('[data-m5="5.1"]').click(); weiter(); continue; }
    const k = [...pa.querySelectorAll('.es-wahl .es-btn')];
    if (!k.length) break;
    if (/^Ja$/.test(k[0].textContent.trim())) k[0].click(); else k[schritte % k.length].click(); // verschiedene Antworten, damit Hinweise und Folgefragen kommen
  }
  seiten.ergebnis = texte(s, pa);
  return { seiten, betr, titel: titel(), schritte };
}

(async () => {
  const std = app({}), ein = app({ 'lotse.einfachSprache': '1' });
  await warte(80);
  const a = await rundgang(std), b = await rundgang(ein);
  check('Keine Skriptfehler', std.errors.length === 0 && ein.errors.length === 0, std.errors.concat(ein.errors));
  check('Rundgang: Einschätzung bis zum Ergebnis (beide Fassungen)', /^Wahrscheinlich/.test(a.titel) && /^Wahrscheinlich/.test(b.titel) && b.schritte > 40, [a.titel, b.titel, b.schritte]);
  check('Gegenprobe: Ohne Schalter sind Standardtexte sichtbar (Prüfung greift)', standardSichtbar([].concat(...Object.values(a.seiten))).length > 100);
  for (const seite of Object.keys(b.seiten)) {
    const f = standardSichtbar(b.seiten[seite]);
    check('Einfache Sprache an: ' + seite + ' ohne Standardtext (' + b.seiten[seite].length + ' Texte)', f.length === 0 && b.seiten[seite].length > 0, f.slice(0, 8));
    if (!/auswahl|pflegegrad/.test(seite)) check('Einfache Sprache an: ' + seite + ' unterscheidet sich vom Standard', b.seiten[seite].join('|') !== a.seiten[seite].join('|'));
  }
  check('Übersicht: Beträge in beiden Fassungen gleich (Pflegegrad 0 bis 5)', JSON.stringify(a.betr) === JSON.stringify(b.betr) && a.betr['3'].length >= 5, [a.betr['3'], b.betr['3']]);
  check('Übersicht: Pflegegeld 599 € bei Pflegegrad 3 auch in Einfacher Sprache', b.betr['3'].includes('599 €'), b.betr['3']);

  // Schalter, während eine Pflege-Seite offen ist (auch nach dem Nachladen der einfachen Texte): Übersicht und Erklärseite neu
  const s = app({}); await warte(80);
  await erklaerseite(s);
  const leadStd = s.d.querySelector('#pflegeInfo .lead').textContent;
  s.d.getElementById('goPflege').click(); s.d.getElementById('pu-hilfe').click(); box(s).querySelector('.wahl[data-pg="2"]').click();
  const wichtigStd = s.d.querySelector('#pu-l-geld .pu-wichtig').textContent;
  check('Schalter: vorher Standardtext (Übersicht, Erklärseite)', wichtigStd === DE['pfl.pu.geld.w'] && leadStd === DE['pfl.pi.lead']);
  s.d.getElementById('einfacheSpracheBtn').click(); await warte(30);
  check('Schalter an, Übersicht offen: sofort Einfache Sprache', s.store['lotse.einfachSprache'] === '1' && s.d.getElementById('app').getAttribute('data-ansicht') === 'pflegestart' && s.d.querySelector('#pu-l-geld .pu-wichtig').textContent === EIN['pfl.pu.geld.w'], s.d.querySelector('#pu-l-geld .pu-wichtig').textContent);
  await erklaerseite(s);
  check('Schalter an: Erklärseite neu gebaut (nicht der alte Standardtext)', s.d.querySelector('#pflegeInfo .lead').textContent === EIN['pfl.pi.lead'], s.d.querySelector('#pflegeInfo .lead').textContent);
  check('Schalter: Erklärseite offen', s.d.getElementById('app').getAttribute('data-ansicht') === 'pflegeinfo');
  s.d.getElementById('einfacheSpracheBtn').click(); await warte(30);
  // Jeder Link der Tabelle öffnet seinen eigenen Abschnitt; „Tages- und Nachtpflege“ führte zum Pflegedienst (Fund 28.12.2026, Test [klick-ziele])
  { const tab = [...s.d.querySelectorAll('#pflegeInfo .pi-link-tab')], ziel = tab.map((b) => { s.d.querySelectorAll('#pflegeInfo details').forEach((d) => { d.open = false; }); b.click(); return [...s.d.querySelectorAll('#pflegeInfo details')].filter((d) => d.open).map((d) => d.id).join(); });
    check('Erklärseite: jeder Link öffnet den passenden Abschnitt', ziel.join(' ') === 'pi-geld pi-dienst pi-entl pi-verh pi-tages pi-hilfs pi-hilfs pi-heim' && s.d.querySelectorAll('#pi-tages p').length === 4, ziel); }
  check('Schalter aus, Erklärseite offen: wieder Standardtext', s.d.querySelector('#pflegeInfo .lead').textContent === DE['pfl.pi.lead'], s.d.querySelector('#pflegeInfo .lead').textContent);
  check('Keine Skriptfehler (Schalter)', s.errors.length === 0, s.errors);

  console.log(fails ? fails + ' FEHLER (Pflege, Einfache Sprache)' : '[pflege-einfach-dom] ' + n + ' Prüfungen: alle Pflege-Texte mit einfacher Fassung (' + eigene + ' eigene), Schalter wirkt in der Start-Version auf Übersicht, Erklärseite, Einschätzung und Ergebnis (' + verboten.length + ' Standardtexte geprüft)');
  process.exit(fails ? 1 : 0);
})().catch((err) => { console.log('FAIL [pflege-einfach-dom] Abbruch: ' + (err && err.stack || err)); process.exit(1); });
