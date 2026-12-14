// Gesprächsansicht (zweisprachig) für Beratungsstellen (Wunsch David 03.12.2026, gehört zur Profi-Lizenz; src/klient.js Gespraech, src/app.js zs*).
// 1. Ohne Lizenz: Schalter ausgegraut (aria-disabled) mit Hinweis „Mit der Profi-Lizenz …“ und Kontakt, keine geteilte Ansicht.
// 2. Mit gültiger Testlizenz (test/profi-testlizenz.js) und Beratungsmodus: Schalter bedienbar; Ergebnis zweispaltig – links App-Sprache
//    (lang, dir), rechts Deutsch; gleiche Karten in gleicher Reihenfolge je Zeile; RTL; aufgeklappte Details gleich; Handy-Knopf;
//    keine doppelten IDs. Deutsch als App-Sprache, Beratungsmodus aus, abgelaufene Lizenz, Demo-Lizenz: aus.
// 3. Brief-Erklärung, Fristen-Übersicht und Pflege-Leistungen ebenfalls zweispaltig.
'use strict';
// Fassung: ohne Argument die Vollversion, mit Argument „start“ die ausgelieferte Start-Version (test/listen/oberflaeche.txt: „… start“, Landkarte A-Abläufe)
const FASSUNG_START = process.argv.includes('start');
const FASSUNG_DATEI = FASSUNG_START ? 'solo-start.html' : 'sozialleistungslotse.html';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const { testLizenzen, alsCode, webcrypto } = require('./profi-testlizenz.js');
const I18N = require('../dist/i18n.js');
const ROH = fs.readFileSync(path.join(__dirname, '..', 'dist', FASSUNG_DATEI), 'utf8');
let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 400) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
async function bis(fn, ms) { const ende = Date.now() + (ms || 3000); while (Date.now() < ende) { if (fn()) return true; await warte(20); } return !!fn(); }
const ARAB = /[؀-ۿ]/;

function starte(html, mem) {
  const errors = [];
  mem = Object.assign({ 'lotse.ack': '1' }, mem || {});
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      w.addEventListener('error', (e) => errors.push(e.message));
    }
  });
  const w = dom.window, d = w.document;
  return { w, d, errors, mem, $: (id) => d.getElementById(id), klick: (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })) };
}
// Musterhaushalt (verstecktes Beispiel p1) mit PLZ, wie tools/store-bilder.js
function muster(A) {
  A.klick(A.d.querySelector('#appnav button[data-ansicht="start"]')); A.klick(A.$('goLeistungen'));
  A.$('p1').click();
  A.$('plz').value = '04109'; A.$('plz').dispatchEvent(new A.w.Event('input', { bubbles: true })); A.$('plz').dispatchEvent(new A.w.Event('change', { bubbles: true }));
}
const zeilen = (box) => [...box.querySelectorAll('.zs-zeile:not(.zs-kopf)')];
const doppelteIds = (d) => { const s = new Set(), dup = []; d.querySelectorAll('[id]').forEach((e) => { if (s.has(e.id)) dup.push(e.id); s.add(e.id); }); return dup; };

function pruefeKarten(A, l, rtl) {
  const box = A.$('cards'), z = zeilen(box);
  check(`[${l}] Ergebnis zweispaltig (.zs-an, Zeilen mit zwei Spalten)`, box.classList.contains('zs-an') && z.length > 3 && z.every((r) => r.querySelector(':scope > .zs-links') && r.querySelector(':scope > .zs-rechts')), box.className);
  check(`[${l}] Spalten: links lang=${l} dir=${rtl ? 'rtl' : 'ltr'}, rechts lang=de dir=ltr`, z.every((r) => { const a = r.querySelector(':scope > .zs-links'), b = r.querySelector(':scope > .zs-rechts'); return a.getAttribute('lang') === l && a.getAttribute('dir') === (rtl ? 'rtl' : 'ltr') && b.getAttribute('lang') === 'de' && b.getAttribute('dir') === 'ltr'; }));
  const kopf = box.querySelector('.zs-kopf');
  check(`[${l}] Spaltenköpfe „Sprache der Ratsuchenden“ / „Deutsch“`, kopf && kopf.querySelector('.zs-links').textContent === I18N[l]['kb.gs.links'] && kopf.querySelector('.zs-rechts').textContent === I18N.de['kb.gs.rechts'], kopf && kopf.textContent);
  const li = [...box.querySelectorAll('.zs-links article.card')].map((a) => a.getAttribute('data-id'));
  const re = [...box.querySelectorAll('.zs-rechts article.card')].map((a) => a.getAttribute('data-id'));
  check(`[${l}] Gleiche Kartenanzahl und Reihenfolge links und rechts`, li.length > 3 && JSON.stringify(li) === JSON.stringify(re), [li, re]);
  check(`[${l}] Je Zeile dieselbe Karte nebeneinander`, z.filter((r) => r.querySelector('article.card')).every((r) => r.querySelector('.zs-links article').getAttribute('data-id') === r.querySelector('.zs-rechts article').getAttribute('data-id')));
  const pills = [...box.querySelectorAll('.zs-rechts .pill')].map((p) => p.textContent);
  check(`[${l}] Rechte Spalte auf Deutsch (Einstufung)`, pills.length > 0 && pills.every((p) => /wahrscheinlich|möglich|eher nicht|nicht prüfbar|Voraussichtlich|✓|~|✕|•/.test(p)) && pills.some((p) => p.includes(I18N.de['lvl.ja']) || p.includes(I18N.de['lvl.vielleicht'])), pills.slice(0, 4));
  const pl = [...box.querySelectorAll('.zs-links .pill')].map((p) => p.textContent);
  check(`[${l}] Linke Spalte in der App-Sprache (Einstufung)`, pl.length === pills.length && pl.some((p) => p.includes(I18N[l]['lvl.ja']) || p.includes(I18N[l]['lvl.vielleicht'])), pl.slice(0, 4));
  check(`[${l}] Keine doppelten IDs`, doppelteIds(A.d).length === 0, doppelteIds(A.d).slice(0, 5));
  check(`[${l}] Rechte Spalte ohne deutsche Zweitzeilen und ohne Eingabefelder-IDs der Originale`, !box.querySelector('.zs-rechts .de-netz') && !box.querySelector('.zs-rechts [id]:not([id^="zsde-"])'));
  // Handy: Knopf je Karte
  const r0 = z.find((r) => r.querySelector('article.card')), k = r0 && r0.querySelector(':scope > .zs-knopf');
  check(`[${l}] Handy-Knopf je Karte „Auf Deutsch zeigen“ (44 px, aria-pressed)`, z.filter((r) => r.querySelector(':scope > .zs-zelle > article')).every((r) => r.querySelector(':scope > .zs-knopf')) && k && k.textContent === I18N[l]['kb.gs.de'] && k.getAttribute('aria-pressed') === 'false');
  A.klick(k);
  check(`[${l}] Handy-Knopf: zeigt Deutsch, Text „zurück“`, r0.classList.contains('zs-de-zeigen') && k.textContent === I18N[l]['kb.gs.zurueck'] && k.getAttribute('aria-pressed') === 'true');
  A.klick(k);
  check(`[${l}] Handy-Knopf: wieder eigene Sprache`, !r0.classList.contains('zs-de-zeigen') && k.textContent === I18N[l]['kb.gs.de']);
}

(async () => {
  const T = await testLizenzen();
  const html = T.html(ROH);
  for (const l of Object.keys(I18N)) {
    const fehlt = ['kb.gs.schalter', 'kb.gs.t', 'kb.gs.nurFremd', 'kb.gs.lizenz', 'kb.gs.beratung', 'kb.gs.links', 'kb.gs.rechts', 'kb.gs.de', 'kb.gs.zurueck'].filter((k) => !I18N[l][k]);
    check('Texte ' + l + ' vollständig', fehlt.length === 0, fehlt);
  }
  const A = starte(html);
  await warte(50);
  const { $ } = A;
  try {
    A.w.__solo.lang('ar');
    muster(A); await warte(20);
    check('Musterhaushalt: Karten da', A.d.querySelectorAll('#cards article.card').length > 3);
    // ---------- 1. Ohne Lizenz ----------
    check('Schalter in Einstellungen › Für Fachkräfte', !!$('zsBtn') && !!$('zsBtn').closest('#es-fach') && $('zsBtn').textContent.includes(I18N.ar['kb.gs.schalter']));
    check('Ohne Lizenz: Schalter ausgegraut, kein Anfrage-Link (13.12.2026: ganzer Bereich für Ratsuchende ausgeblendet)', $('zsBtn').getAttribute('aria-disabled') === 'true' && !$('zsKontakt') && !!$('zsBtn').closest('[hidden]'));
    A.klick($('zsBtn'));
    check('Ohne Lizenz: Klick bewirkt nichts', $('zsBtn').getAttribute('aria-checked') === 'false' && !$('cards').classList.contains('zs-an') && A.mem['lotse.zweisprachig'] === undefined);
    A.klick($('beratungBtn')); await warte(10);
    check('Beratungsmodus ohne Lizenz: weiter aus', $('zsBtn').getAttribute('aria-disabled') === 'true' && !$('cards').classList.contains('zs-an'));
    // ---------- 2. Gültige Lizenz ----------
    $('plCode').value = alsCode(T.gueltig); A.klick($('plEinlesen'));
    await bis(() => A.w.SoloProfi.frei()); A.klick($('beratungBtn')); await warte(10); // Beratungsmodus erst mit gültiger Lizenz (13.12.2026)
    check('Gültige Lizenz: Schalter bedienbar', await bis(() => !$('zsBtn').hasAttribute('aria-disabled')), $('zsT').textContent);
    check('Gültige Lizenz, Schalter noch aus: keine geteilte Ansicht', !$('cards').classList.contains('zs-an'));
    A.klick($('zsBtn')); await warte(10);
    check('Schalter an: gespeichert, aria-checked', A.mem['lotse.zweisprachig'] === '1' && $('zsBtn').getAttribute('aria-checked') === 'true');
    pruefeKarten(A, 'ar', true);
    // Details auf beiden Seiten gleich
    const z1 = zeilen($('cards')).find((r) => r.querySelector('article.card'));
    const dl = z1.querySelector('.zs-links details.karte'), dr = z1.querySelector('.zs-rechts details.karte');
    dl.open = true;
    check('Aufklappen links: rechts ebenfalls offen', await bis(() => dr.open), [dl.open, dr.open]);
    dr.querySelector('details.karte-details').open = true;
    check('Details rechts aufklappen: links ebenfalls offen', await bis(() => dl.querySelector('details.karte-details').open));
    dl.open = false;
    check('Zuklappen links: rechts zu', await bis(() => !dr.open));
    check('Arabisch links, Deutsch rechts (Text)', ARAB.test(z1.querySelector('.zs-links').textContent) && !ARAB.test(z1.querySelector('.zs-rechts').textContent));
    // Sprache wechseln: Türkisch (links nach rechts)
    A.w.__solo.lang('tr'); await warte(10);
    pruefeKarten(A, 'tr', false);
    // Deutsch: aus, Hinweis „nur bei Fremdsprache“
    A.w.__solo.lang('de'); await warte(10);
    check('App auf Deutsch: keine geteilte Ansicht, Hinweis', !$('cards').classList.contains('zs-an') && !$('cards').querySelector('.zs-zeile') && $('zsT').textContent.includes(I18N.de['kb.gs.nurFremd']), $('zsT').textContent);
    A.w.__solo.lang('ar'); await warte(10);
    check('Zurück auf Arabisch: wieder zweispaltig', $('cards').classList.contains('zs-an'));
    // Beratungsmodus aus → aus
    A.klick($('beratungBtn')); await warte(20);
    check('Beratungsmodus aus: keine geteilte Ansicht, Hinweis Beratungsmodus', await bis(() => !$('cards').classList.contains('zs-an')) && $('zsBtn').getAttribute('aria-disabled') === 'true' && $('zsT').textContent === I18N.ar['kb.gs.beratung'], $('zsT').textContent);
    A.klick($('beratungBtn')); await warte(20);
    check('Beratungsmodus wieder an: zweispaltig', await bis(() => $('cards').classList.contains('zs-an')));

    // ---------- 3. Brief-Erklärung (Anhörung), Fristen, Pflege ----------
    A.klick(A.d.querySelector('#appnav button[data-ansicht="start"]')); A.klick($('goBriefe')); await warte();
    if ($('briefKacheln') && $('briefKacheln').hidden) { A.klick($('briefZurueck')); await warte(); }
    A.klick($('brief-ab')); await warte();
    A.klick($('elPaste')); $('elText').value = 'Jobcenter Musterstadt\nDatum: 01.12.2026\nAnhörung nach § 24 SGB X\nSie haben Gelegenheit, sich bis zum 20.12.2026 zu äußern.'; A.klick($('elLesen')); await warte(10);
    if ($('elJa')) A.klick($('elJa')); await warte(10);
    const eb = $('elErg');
    check('Brief-Erklärung zweispaltig: Erklärung links Arabisch, rechts Deutsch', eb.classList.contains('zs-an') && zeilen(eb).some((r) => r.querySelector('.zs-rechts').textContent.includes(I18N.de['bp.erkl.anh'].slice(0, 30))) && zeilen(eb).some((r) => ARAB.test(r.querySelector('.zs-links').textContent)), eb.textContent.slice(0, 300));
    check('Brief-Erklärung: Frist auf beiden Seiten', zeilen(eb).some((r) => r.querySelector('.zs-links .frist-wann') && r.querySelector('.zs-rechts .frist-wann') && /Frist|bis/i.test(r.querySelector('.zs-rechts .frist-wann').textContent)), eb.textContent.slice(0, 300));
    check('Brief-Erklärung: keine doppelten IDs', doppelteIds(A.d).length === 0, doppelteIds(A.d));
    // Pflege-Leistungen (Pflegegrad 3), falls die Pflege-Übersicht in dieser Sprache übersetzt ist
    A.klick(A.d.querySelector('#appnav button[data-ansicht="start"]')); A.klick($('goPflege')); await warte();
    if ($('pu-hilfe')) { A.klick($('pu-hilfe')); await warte(); const b3 = $('puInhalt').querySelector('.wahl[data-pg="3"]'); if (b3) A.klick(b3); await warte(10); }
    const pu = $('puInhalt');
    if (I18N.ar['pfl.text.1.1.0']) {
      const li = [...pu.querySelectorAll('.zs-links .pu-l')].map((x) => x.id), re = [...pu.querySelectorAll('.zs-rechts .pu-l')].map((x) => x.id.replace(/^zsde-/, ''));
      check('Pflege-Leistungen zweispaltig, gleiche Leistungen je Zeile', pu.classList.contains('zs-an') && li.length > 3 && JSON.stringify(li) === JSON.stringify(re), [li, re]);
    } else check('Pflege-Übersicht nur Deutsch: keine geteilte Ansicht', !pu.classList.contains('zs-an'));
    check('Pflege: keine doppelten IDs', doppelteIds(A.d).length === 0, doppelteIds(A.d));
    check('Keine Skriptfehler', A.errors.length === 0, A.errors);

    // ---------- Abgelaufene Lizenz → aus ----------
    A.klick(A.d.querySelector('#appnav button[data-ansicht="start"]')); A.klick($('goLeistungen'));
    A.klick($('plEntfernen')); await warte(20);
    check('Lizenz entfernt: keine geteilte Ansicht, Schalter ausgegraut', await bis(() => !$('cards').classList.contains('zs-an')) && $('zsBtn').getAttribute('aria-disabled') === 'true');
    $('plCode').value = T.abgelaufen; A.klick($('plEinlesen')); await bis(() => /\d/.test($('plStatus').textContent));
    await warte(30);
    check('Abgelaufene Lizenz: aus', !$('cards').classList.contains('zs-an') && $('zsBtn').getAttribute('aria-disabled') === 'true');
  } catch (e) { check('Ablauf ohne Ausnahme', false, String(e && e.stack)); }

  // ---------- Fristen-Übersicht und Start mit gespeicherter Lizenz ----------
  {
    const heute = new Date(Date.now() + 10 * 864e5).toISOString().slice(0, 10);
    const B = starte(html, { 'lotse.beratung': '1', 'lotse.profi': T.gueltig, 'lotse.zweisprachig': '1', 'lotse.lang': 'ar',
      'lotse.fristliste': JSON.stringify({ v: 1, e: [{ id: 'a1', art: 'zahl', stelle: 'vm', basis: { fest: heute }, quelle: 'brief', neu: 1 }], wb: {} }) });
    await warte(80);
    B.w.__solo.lang('ar');
    muster(B);
    check('Start mit gespeicherter Lizenz und Schalter: Ergebnis zweispaltig', await bis(() => B.$('cards').classList.contains('zs-an')), B.$('zsT').textContent);
    B.klick(B.d.querySelector('#appnav button[data-ansicht="ordner"]')); await warte(10);
    if (B.$('or-fristen')) B.klick(B.$('or-fristen')); await warte(10);
    const fl = B.$('friListe'), fz = zeilen(fl);
    check('Fristen-Übersicht zweispaltig: Frist links Arabisch, rechts Deutsch', fl.classList.contains('zs-an') && fz.some((r) => r.querySelector('.fri-e') && ARAB.test(r.querySelector('.zs-links').textContent) && /Vermieter/.test(r.querySelector('.zs-rechts').textContent)), fl.textContent.slice(0, 300));
    check('Fristen: Formular nur einmal (links, ohne Zwilling)', fl.querySelectorAll('form').length === 1 && !fl.querySelector('.zs-rechts form'));
    check('Fristen: keine doppelten IDs, keine Skriptfehler', doppelteIds(B.d).length === 0 && B.errors.length === 0, [doppelteIds(B.d), B.errors]);
  }
  // Demo-Lizenz (ungeänderte App): aus
  {
    const C = starte(ROH, { 'lotse.beratung': '1', 'lotse.zweisprachig': '1', 'lotse.profi': fs.readFileSync(path.join(__dirname, '..', 'erweiterungen', 'demo-lizenz.json'), 'utf8') });
    await warte(80);
    C.w.__solo.lang('ar'); muster(C); await warte(200);
    check('Demo-Lizenz: keine Gesprächsansicht, Schalter ausgegraut', !C.$('cards').classList.contains('zs-an') && C.$('zsBtn').getAttribute('aria-disabled') === 'true');
  }
  console.log(fehler ? `\n${fehler} von ${n} Prüfungen fehlgeschlagen` : `Gesprächsansicht: alle ${n} Prüfungen bestanden`);
  process.exit(fehler ? 1 : 0);
})();
