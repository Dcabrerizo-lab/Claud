// „Lohnt sich mehr Arbeit?“ (src/mehrarbeit.js) und Beratungsstellen per PLZ (src/beratung.js) in der echten Oberfläche (dist, JSDOM):
// Kasten nur mit Lohn und passender Leistung, Rechnung erst beim Aufklappen, Tabelle mit drei Stufen, eigener Betrag als vierte Zeile,
// Werte wie Mehrarbeit.rechne (keine zweite Rechnung), Beratungsstellen: Bayern mit Liste je Kreis, außerhalb nur Suchlinks, ohne PLZ Hinweis,
// alle 13 Sprachen ohne Rohschlüssel, nur https- und tel-Verweise. Reine Rechnung: test/test-beratung-plz.js, test/test-rechtsmatrix-mehrarbeit.js.
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'sozialleistungslotse.html'), 'utf8');
const Rules = require('../src/rules.js'), M = require('../src/mehrarbeit.js');
let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info) : '')); } };
const mem = {}; const errors = [];
const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
  runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
  beforeParse(w) {
    w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
    Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
    Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
    w.addEventListener('error', (e) => errors.push(e.message));
  }
});
const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
const tx = (e) => (e ? e.textContent.replace(/[  ]/g, ' ') : '');
const auf = (det) => { det.open = true; det.dispatchEvent(new w.Event('toggle')); };
const FALL = { adults: 1, kids: 0, young: 0, art1: 'lohn', brutto: 520, miete: 500, mietstufe: '3', bundesland: 'BY', gebJahr: 1990, vermoegen: 0, plz: '90542', bezug: {} };
setTimeout(() => {
  try {
    w.__solo.lang('de');
    w.__solo.set(FALL);
    const det = $('mehrarbeit');
    check('Kasten „Lohnt sich mehr Arbeit?“ da (Lohn, Grundsicherungsgeld)', !!det && /Lohnt sich mehr Arbeit/.test(tx(det.querySelector('summary'))));
    check('Rechnung erst beim Aufklappen (Inhalt leer)', !!$('maInhalt') && $('maInhalt').innerHTML === '');
    auf(det);
    const zeilen = () => [...d.querySelectorAll('#maErg tbody tr')];
    check('Drei Stufen +100/+300/+500', zeilen().length === 3 && /\+100/.test(tx(zeilen()[0].querySelector('th'))) && /\+500/.test(tx(zeilen()[2].querySelector('th'))), zeilen().map(tx));
    const soll = M.rechne(w.__solo.eval().h ? Object.assign({}, FALL) : FALL, Rules, [100, 300, 500]);
    // gleiche Werte wie die reine Rechnung (gerundet auf volle Euro)
    const bleibt = zeilen().map((z) => tx(z.querySelectorAll('td')[2].querySelector('strong')));
    check('Bleibt wie Mehrarbeit.rechne', bleibt.every((b, i) => b.replace(/\D/g, '') === String(Math.round(Math.abs(soll.zeilen[i].bleibt)))), { bleibt, soll: soll.zeilen.map((z) => z.bleibt) });
    check('Balken nur Schmuck (aria-hidden), Tabelle in beschrifteter Region', d.querySelectorAll('#maErg .ma-bar[aria-hidden="true"]').length === 3 && !!d.querySelector('#maInhalt .tablewrap[role="region"][aria-label]'));
    check('Hinweis „Schätzung“ und „So rechnet SoLo“ mit § 11b', /Schätzung/.test(tx($('maInhalt'))) && /§ 11b SGB II/.test(tx($('maInhalt'))));
    // eigener Betrag: vierte Zeile, Feld bleibt (kein Neuaufbau der Felder)
    const f = $('maBetrag'); f.value = '1000'; f.dispatchEvent(new w.Event('input', { bubbles: true }));
    check('Eigener Betrag 1.000 €: vierte Zeile', zeilen().length === 4 && /1\.000/.test(tx(zeilen()[3].querySelector('th'))), zeilen().map(tx));
    check('Feld bleibt dasselbe Element', $('maBetrag') === f);
    f.value = ''; f.dispatchEvent(new w.Event('input', { bubbles: true }));
    const s = $('maStd'), l = $('maLohn'); s.value = '5'; s.dispatchEvent(new w.Event('input', { bubbles: true })); l.value = '14'; l.dispatchEvent(new w.Event('input', { bubbles: true }));
    check('Stunden × Lohn: 5 × 14 € × 52 / 12 = 303 €', zeilen().length === 4 && zeilen().some((z) => /\+303/.test(tx(z.querySelector('th')))), zeilen().map(tx));
    // aufgeklappt bleibt aufgeklappt nach erneutem Rechnen
    w.__solo.set(Object.assign({}, FALL, { brutto: 600 }));
    check('Nach Neuberechnung weiter offen und gefüllt', $('mehrarbeit').open && zeilen().length >= 3);
    // Wechsel des Wegs
    w.__solo.set({ adults: 1, kids: 1, kidsU6: 1, young: 0, art1: 'lohn', brutto: 1100, miete: 500, mietstufe: '3', bundesland: 'BY', gebJahr: 1990, vermoegen: 0, plz: '90542', bezug: {} });
    auf($('mehrarbeit'));
    check('Wechsel Grundsicherungsgeld → Wohngeld + Kinderzuschlag wird genannt', /statt Grundsicherungsgeld/.test(tx($('maErg'))) && /neuen Antrag/.test(tx($('maErg'))), tx($('maErg')));
    // kein Kasten ohne Lohn oder ohne passende Leistung
    w.__solo.set(Object.assign({}, FALL, { art1: 'rente', brutto: 900, gebJahr: 1950 }));
    check('Rente: kein Kasten', !$('mehrarbeit'));
    w.__solo.set(Object.assign({}, FALL, { brutto: 6000 }));
    check('Hoher Lohn ohne Leistung: kein Kasten', !$('mehrarbeit'));

    // ---------- Beratungsstellen ----------
    w.__solo.set(FALL);
    const ber = () => $('beratung');
    check('Kasten Beratung mit Überschrift', !!ber() && /Kostenlose Beratung in deiner Nähe/.test(tx(ber())));
    const teile = () => [...ber().querySelectorAll('details.bst')];
    check('Vier Bereiche (Schulden, Pflege, EUTB, Sozialberatung)', teile().length === 4, teile().map((x) => tx(x.querySelector('summary'))));
    check('90542 (Landkreis Erlangen-Höchstadt): Pflegestützpunkt aus der Liste', /Pflegestützpunkt Landkreis Erlangen-Höchstadt/.test(tx(teile()[1])) && /Ohmstraße 2/.test(tx(teile()[1])));
    check('Schuldnerberatung mit Anzahl und Quelle mit Stand', /\(\d+\)/.test(tx(teile()[0].querySelector('summary'))) && /Staatsministerium für Familie, Arbeit und Soziales/.test(tx(teile()[0])) && /Stand \d{1,2}\.\d{1,2}\.20\d\d/.test(tx(teile()[0])));
    check('Nur https- und tel-Verweise', [...ber().querySelectorAll('a')].every((a) => /^(https:\/\/|tel:\+?\d+$)/.test(a.getAttribute('href'))) && ber().querySelectorAll('a[href^="tel:"]').length > 0);
    check('Pflegekasse und „jede EUTB“; Paragraf (§ 7a SGB XI) nur im Beratungsmodus', /bei deiner Pflegekasse/.test(tx(ber())) && !/§/.test(tx(ber())) && /jede EUTB/.test(tx(ber())));
    w.__solo.set(Object.assign({}, FALL, { plz: '10115', bundesland: 'BE' }));
    check('Berlin: keine Liste, Hinweis „nur für Bayern“ und Suchlinks', !ber().querySelector('.bst-liste') && /nur für Bayern/.test(tx(ber())) && ber().querySelectorAll('a[href^="https://"]').length === 4);
    w.__solo.set(Object.assign({}, FALL, { plz: '' }));
    check('Ohne PLZ: Hinweis auf die Postleitzahl', /Postleitzahl/.test(tx(ber())) && !ber().querySelector('.bst-liste'));
    // Landkreis ohne Pflegestützpunkt im Verzeichnis (Landkreis Passau, 94032 ist Stadt Passau → 94127 Neuburg am Inn)
    w.__solo.set(Object.assign({}, FALL, { plz: '94127' }));
    check('Kreis ohne Pflegestützpunkt: Hinweis „keine solche Stelle“ und Link zur ganzen Liste', /keine solche Stelle/.test(tx(teile()[1])) && /Ganze Liste/.test(tx(teile()[1])), tx(teile()[1]));

    // ---------- Sprachen ----------
    w.__solo.set(FALL); auf($('mehrarbeit'));
    for (const id of ['maBetrag', 'maStd', 'maLohn']) { $(id).value = ''; $(id).dispatchEvent(new w.Event('input', { bubbles: true })); }
    // Sprache nur noch in den Einstellungen (#lang, Knopf oben entfällt 13.12.2026); Einfache Sprache über den Schalter dort
    const sprache = (l) => {
      const es = l === 'de-einfach', an = $('einfacheSpracheBtn').getAttribute('aria-checked') === 'true';
      const k = $('lang'); k.value = es ? 'de' : l; k.dispatchEvent(new w.Event('change', { bubbles: true }));
      if (es !== an && (es || k.value === 'de')) $('einfacheSpracheBtn').click();
    };
    for (const l of ['en', 'ar', 'fa', 'fa-AF', 'fr', 'pl', 'ps', 'ro', 'ru', 'so', 'tr', 'uk', 'de-einfach']) {
      sprache(l); w.__solo.set(FALL); auf($('mehrarbeit'));
      const t = tx($('mehrarbeit')) + tx(ber());
      const roh = t.match(/\b(ma|bst)\.[a-z][a-zA-Z.]*/g);
      check(l + ': keine Rohschlüssel, drei Zeilen', !roh && !!$('maErg') && d.querySelectorAll('#maErg tbody tr').length === 3, roh || d.querySelectorAll('#maErg tbody tr').length);
    }
    check('Einfache Sprache: eigener Text', /Mehr arbeiten: Wie viel Geld bleibt dir/.test(tx($('mehrarbeit'))) && /Hilfe bei Schulden/.test(tx(ber())));
    sprache('de');
    check('Keine Skriptfehler', errors.length === 0, errors);
  } catch (e) { fehler++; console.log('FAIL Ausnahme: ' + e.stack); }
  console.log(fehler ? `${fehler} von ${n} Prüfungen fehlgeschlagen` : `[funktionen-dom] alle ${n} Prüfungen bestanden`);
  process.exit(fehler ? 1 : 0);
}, 50);
