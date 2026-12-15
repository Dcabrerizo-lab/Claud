// Kette „Kontoauszug → Leistungs-Check → Ergebnis“ (Prozesskette, Vorgabe David 13.12.2026), Marke [kette-kontoauszug].
// Geprüft an der ausgelieferten Fassung SoLo Start (dist/solo-start.html), ohne Lizenz (Ratsuchende). Auftrag an diesen Test: „Finde Fehler“.
//  Gegenprobe ohne Fehler: sauberer Auszug → Werte mit Herkunft, kein Hinweis erfunden, Ergebnis gleich wie bei selbst eingetragenen Werten
//  Eingebaute Fehler (je Fehlerart):
//   [kette-kontoauszug-zwei]   zwei Zahlungen als Miete → Hinweis vor dem Zusammenzählen; nur angehakte zählen
//   [kette-kontoauszug-rueck]  Rücklastschrift der Miete → weder Rückbuchung noch zurückgebuchte Miete zählen, Hinweis „zurückgebucht“
//   [kette-kontoauszug-falsch] falsche/zweideutige Buchungen: Steuererstattung ist kein Lohn, „Agentur für Arbeit“ bleibt unklar ohne Haken,
//                              Rückzahlung einer Rente (Ausgang) zählt nicht, Nachzahlung wird nicht als Monatsbetrag vorgeschlagen
//   [kette-kontoauszug-art9]   Buchungen zu Gesundheit, Religion, Gewerkschaft, Partei werden nie angezeigt und nie gespeichert;
//                              Gehalt eines Klinikums bleibt als Lohn, aber ohne Buchungstext
//   [kette-kontoauszug-lauf]  Bild wird noch gelesen, Blatt zurückgesetzt (Vorgangswechsel) und neu geöffnet → altes Ergebnis verworfen
//  Danach: nichts vom vorigen Auszug sichtbar, keine Buchungstexte im Speicher, keine Skriptfehler, Zurück schließt das Blatt.
// Aufruf: node test/test-kette-kontoauszug.js   (vorher UMFANG=start node scripts/build.js)
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const DATEI = path.join(__dirname, '..', 'dist', process.env.SOLO_DATEI || 'solo-start.html');
let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER [kette-kontoauszug] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 600) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));

function starte(html) {
  const errors = [], mem = { 'lotse.ack': '1', 'lotse.checkWeg': 'alles' };
  const dom = new JSDOM(html, {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#leistungen',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      w.addEventListener('error', (e) => errors.push(e.message));
    }
  });
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
  const klick = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const zeilen = () => [...d.querySelectorAll('#ka .ka-zeile')];
  const zeile = (art) => d.querySelector('#ka .ka-zeile[data-art="' + art + '"]');
  const alle = (art) => [...d.querySelectorAll('#ka .ka-zeile[data-art="' + art + '"]')];
  const hak = (li) => { const c = li.querySelector('input[data-ka-an]'); c.checked = true; c.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const lies = async (text) => {
    klick(d.querySelector('[data-ka-einstieg]')); await warte(5);
    klick($('kaTextBtn')); $('kaText').value = text; klick($('kaSuchen')); await warte(5);
  };
  return { w, d, $, klick, zeilen, zeile, alle, hak, lies, errors, mem };
}
// frische Kopie je Durchlauf (__solo.set übernimmt das bezug-Objekt, sonst wandern Haken in den nächsten Durchlauf)
const leer = () => JSON.parse(JSON.stringify(LEER));
const LEER = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, young: 0, ek1Art: '', miete: '', heizkosten: '', bezug: {}, plz: '91054', bundesland: 'BY', mietstufe: '3', vermoegen: 500 };

(async () => {
  if (!fs.existsSync(DATEI)) { console.log('FEHLER: ' + DATEI + ' fehlt (UMFANG=start node scripts/build.js)'); process.exit(1); }
  const html = fs.readFileSync(DATEI, 'utf8');

  // ===== Gegenprobe ohne Fehler =====
  {
    const a = starte(html); await warte(30);
    a.w.__solo.set(leer()); await warte(10);
    const knopf = a.d.querySelector('[data-ka-einstieg]');
    check('Start ohne Lizenz: Knopf „Werte vom Kontoauszug übernehmen“ sichtbar', !!knopf && !knopf.closest('[hidden]'));
    await a.lies(`02.01.2026 Gutschrift Muster Logistik GmbH Lohn Dezember 1.850,00
02.02.2026 Gutschrift Muster Logistik GmbH Lohn Januar 1.850,00
03.01.2026 Dauerauftrag Hausverwaltung Beispiel Miete Januar -650,00
03.02.2026 Dauerauftrag Hausverwaltung Beispiel Miete Februar -650,00
04.01.2026 Lastschrift Gasversorgung Nord Abschlag Erdgas -80,00
04.02.2026 Lastschrift Gasversorgung Nord Abschlag Erdgas -80,00
08.01.2026 Gutschrift Familienkasse KINDERGELD 255,00
08.02.2026 Gutschrift Familienkasse KINDERGELD 255,00`);
    const txt = a.$('ka').textContent;
    check('Gegenprobe: Lohn, Miete, Heizung, Kindergeld erkannt', ['lohn', 'miete', 'heizung', 'kindergeld'].every((x) => a.zeile(x)), a.zeilen().map((z) => z.getAttribute('data-art')));
    check('Gegenprobe: kein „unklar“ erfunden, kein Hinweis auf Rückbuchung, zwei Mieten oder ausgeblendete Buchungen', !a.zeile('unklar') && !/zurückgebucht|mehr als eine Zahlung als Miete|bewusst nicht an/.test(txt), txt.slice(0, 400));
    check('Herkunft je Zeile: „Vom Kontoauszug: Buchungen am …“ mit den Daten', /Vom Kontoauszug: Buchungen am 02\.01\.2026, 02\.02\.2026/.test(a.zeile('lohn').textContent) && /Vom Kontoauszug: Buchungen am 03\.01\.2026, 03\.02\.2026/.test(a.zeile('miete').textContent));
    check('Bestätigung: nichts vorab angehakt', a.zeilen().every((z) => !z.querySelector('input[data-ka-an]').checked));
    ['lohn', 'miete', 'heizung', 'kindergeld'].forEach((x) => a.hak(a.zeile(x)));
    a.klick(a.$('kaOk')); await warte(10);
    const s = a.w.__solo.state();
    check('Übernommen: Lohn netto 1850, Miete 650+80, Heizung 80, Kindergeld-Haken', s.ek1Art === 'lohn' && s.ek1Netto === 1850 && s.miete === 730 && s.heizkosten === 80 && s.bezug.kindergeld === true, [s.ek1Art, s.ek1Netto, s.miete, s.heizkosten, s.bezug]);
    const ergA = JSON.stringify(a.w.__solo.eval().results.map((r) => [r.id, r.level, r.amount]));
    // dieselben Werte selbst eingetragen → gleiches Ergebnis
    const b = starte(html); await warte(30);
    b.w.__solo.set(Object.assign(leer(), { ek1Art: 'lohn', ek1Netto: 1850, miete: 730, heizkosten: 80, bezug: { kindergeld: true } })); await warte(10);
    const ergB = JSON.stringify(b.w.__solo.eval().results.map((r) => [r.id, r.level, r.amount]));
    check('Kette bis zum Ergebnis: Ergebnis wie bei selbst eingetragenen Werten', ergA === ergB && ergA.length > 10, [ergA.slice(0, 200), ergB.slice(0, 200)]);
    check('Ergebnis-Bereich zeigt Karten (kein Abbruch der Kette)', a.d.querySelectorAll('#results .card, #results [data-leistung], #results article').length > 0 || !!a.$('h-res'));
    a.w.__solo.speichern(); await warte(5);
    const gesp = Object.values(a.mem).join('\n');
    check('Speicher: keine Buchungstexte, Namen oder Daten aus dem Auszug', !/Muster Logistik|Hausverwaltung Beispiel|Gasversorgung|Familienkasse|02\.01\.2026/.test(gesp));
    // nochmals öffnen: nichts vom vorigen Auszug sichtbar
    a.klick(a.d.querySelector('[data-ka-einstieg]')); await warte(5);
    check('Neu geöffnet: Eingabeseite, nichts vom vorigen Auszug', !!a.$('kaTextBtn') && !a.d.querySelector('#ka .ka-zeile') && !/Muster Logistik|1\.850/.test(a.$('ka').textContent));
    if (a.w.SoloNav && a.w.SoloNav.zurueck) a.w.SoloNav.zurueck(); else a.klick(a.d.querySelector('#ka button'));
    await warte(5);
    check('Zurück schließt das Blatt (Weg zurück)', a.$('ka').hidden);
    check('Gegenprobe: keine Skriptfehler', a.errors.length === 0 && b.errors.length === 0, a.errors.concat(b.errors));
    a.w.close(); b.w.close();
  }

  // ===== [kette-kontoauszug-zwei] zwei Mieten =====
  {
    const a = starte(html); await warte(30); a.w.__solo.set(leer()); await warte(10);
    await a.lies(`03.01.2026 Dauerauftrag Vermieter Huber Miete Wohnung -600,00
05.01.2026 Dauerauftrag Hausverwaltung Kraus Nebenkosten -120,00`);
    const m = a.alle('miete');
    check('[kette-kontoauszug-zwei] zwei Miet-Zeilen, beide mit Hinweis vor dem Zusammenzählen', m.length === 2 && m.every((z) => /mehr als eine Zahlung als Miete/.test(z.textContent)), m.map((z) => z.textContent.slice(0, 120)));
    a.hak(m.find((z) => /600,00/.test(z.querySelector('.ka-name').textContent)));
    a.klick(a.$('kaOk')); await warte(10);
    check('[kette-kontoauszug-zwei] nur die angehakte Miete zählt (600, nicht 720)', a.w.__solo.state().miete === 600, a.w.__solo.state().miete);
    await a.lies(`03.01.2026 Dauerauftrag Vermieter Huber Miete Wohnung -600,00
05.01.2026 Dauerauftrag Hausverwaltung Kraus Nebenkosten -120,00`);
    a.alle('miete').forEach(a.hak); a.klick(a.$('kaOk')); await warte(10);
    check('[kette-kontoauszug-zwei] beide angehakt: zusammengezählt 720', a.w.__solo.state().miete === 720, a.w.__solo.state().miete);
    check('[kette-kontoauszug-zwei] keine Skriptfehler', a.errors.length === 0, a.errors);
    a.w.close();
  }

  // ===== [kette-kontoauszug-rueck] Rücklastschrift =====
  {
    const a = starte(html); await warte(30); a.w.__solo.set(leer()); await warte(10);
    await a.lies(`03.01.2026 Lastschrift Wohnbau eG Miete Januar -650,00
06.01.2026 Rücklastschrift Wohnbau eG Miete Januar 650,00
03.02.2026 Lastschrift Wohnbau eG Miete Februar -650,00
02.01.2026 Gutschrift Muster GmbH Gehalt 1.500,00
02.02.2026 Gutschrift Muster GmbH Gehalt 1.500,00`);
    const m = a.zeile('miete');
    check('[kette-kontoauszug-rueck] Miete 650,00 € (weder 0, 325 noch 1.300), Hinweis „zurückgebucht“', !!m && /Miete: 650,00 €/.test(m.querySelector('.ka-name').textContent) && /zurückgebucht/.test(m.textContent), m && m.textContent.slice(0, 300));
    check('[kette-kontoauszug-rueck] Rückbuchung selbst wird nicht als Eingang vorgeschlagen', !a.alle('unklar').some((z) => /650,00/.test(z.textContent)) && a.alle('miete').length === 1);
    a.hak(m); a.klick(a.$('kaOk')); await warte(10);
    check('[kette-kontoauszug-rueck] übernommen: Miete 650', a.w.__solo.state().miete === 650);
    // nur zurückgebuchte Miete: als „unklar“ zum Prüfen, ohne Haken
    await a.lies(`03.03.2026 Lastschrift Wohnbau eG Miete März -650,00
06.03.2026 Rücklastschrift Wohnbau eG Miete März 650,00`);
    const u = a.zeile('unklar');
    check('[kette-kontoauszug-rueck] nur zurückgebuchte Miete: Zeile „unklar“ mit Hinweis, Haken gesperrt', !!u && /zurückgebucht/.test(u.textContent) && u.querySelector('input[data-ka-an]').disabled && !a.zeile('miete'));
    a.klick(a.$('kaOk')); await warte(5);
    check('[kette-kontoauszug-rueck] ohne Haken nichts geändert (Miete bleibt 650)', a.w.__solo.state().miete === 650 && /mindestens einen Haken/.test(a.$('kaMsg').textContent));
    check('[kette-kontoauszug-rueck] keine Skriptfehler', a.errors.length === 0, a.errors);
    a.w.close();
  }

  // ===== [kette-kontoauszug-falsch] falsche und zweideutige Buchungen =====
  {
    const a = starte(html); await warte(30); a.w.__solo.set(leer()); await warte(10);
    await a.lies(`10.01.2026 Gutschrift Finanzamt Erlangen Lohnsteuererstattung 2025 300,00
12.01.2026 Gutschrift Agentur für Arbeit 400,00
15.01.2026 Überweisung an Deutsche Rentenversicherung Rückzahlung Rente -120,00
20.01.2026 Gutschrift Wohnbau eG Nebenkostennachzahlung Erstattung 85,00
25.01.2026 Gutschrift Muster GmbH Gehalt Nachzahlung 400,00`);
    check('[kette-kontoauszug-falsch] Steuererstattung ist kein Lohn', !a.zeile('lohn') || !/300,00/.test(a.zeile('lohn').textContent));
    const ag = a.zeilen().find((z) => /Agentur für Arbeit/.test(z.textContent) && /Was ist es genau|Arbeitslosengeld, Kindergeld oder Grundsicherungsgeld/.test(z.textContent));
    check('[kette-kontoauszug-falsch] „Agentur für Arbeit“ bleibt unklar, Haken gesperrt', !!ag && ag.getAttribute('data-art') === 'unklar' && ag.querySelector('input[data-ka-an]').disabled);
    check('[kette-kontoauszug-falsch] Rückzahlung einer Rente (Ausgang) wird nicht vorgeschlagen', !a.zeile('rente') && !/120,00/.test(a.$('ka').textContent));
    check('[kette-kontoauszug-falsch] Nachzahlung wird nicht als Monatsbetrag Lohn vorgeschlagen', !a.zeile('lohn') && /einmaligen Zahlung/.test(a.$('ka').textContent));
    a.klick(a.$('kaOk')); await warte(5);
    const s = a.w.__solo.state();
    check('[kette-kontoauszug-falsch] ohne Wahl nichts übernommen', s.ek1Art === '' && !(s.miete > 0) && !Object.keys(s.bezug || {}).some((k) => s.bezug[k]), [s.ek1Art, s.miete, s.bezug]);
    check('[kette-kontoauszug-falsch] keine Skriptfehler', a.errors.length === 0, a.errors);
    a.w.close();
  }

  // ===== [kette-kontoauszug-art9] besondere Kategorien (Art. 9 DSGVO) =====
  {
    const a = starte(html); await warte(30); a.w.__solo.set(leer()); await warte(10);
    await a.lies(`02.01.2026 Gutschrift Klinikum Musterstadt Gehalt Dezember 2.100,00
05.01.2026 Lastschrift Apotheke am Markt -23,50
06.01.2026 Lastschrift ver.di Mitgliedsbeitrag -15,00
07.01.2026 Dauerauftrag Kath. Kirchengemeinde St. Martin Spende -20,00
08.01.2026 Lastschrift Psychotherapie Praxis Dr. Muster -60,00
09.01.2026 Dauerauftrag Partei Mitgliedsbeitrag SPD Ortsverein -10,00
10.01.2026 Gutschrift AOK Krankengeld 900,00
11.01.2026 Gutschrift Physiopraxis Erstattung 30,00
03.01.2026 Dauerauftrag Hausverwaltung Kirchenstraße 5 Miete -700,00`);
    const txt = [...a.d.querySelectorAll('#ka .ka-zeile')].map((z) => z.textContent).join(' | '), txtAlle = a.$('ka').textContent;
    check('[kette-kontoauszug-art9] keine Art.-9-Buchung sichtbar (Apotheke, Gewerkschaft, Kirche, Therapie, Partei, Physio)', !/Apotheke|ver\.di|Kirchengemeinde|Psychotherapie|SPD|Partei|Physio|23,50|15,00|20,00|60,00|10,00|30,00/.test(txt), txt.slice(0, 600));
    check('[kette-kontoauszug-art9] allgemeiner Hinweis „bewusst nicht an“ ohne Einzelheiten', /zeigt SoLo bewusst nicht an/.test(txtAlle) && !/Apotheke|ver\.di|Kirchengemeinde|Klinikum|AOK/.test(txtAlle));
    const l = a.zeile('lohn');
    check('[kette-kontoauszug-art9] Gehalt vom Klinikum: Lohn 2.100,00 € mit Herkunft, Buchungstext ausgeblendet', !!l && /2\.100,00 €/.test(l.textContent) && /Buchung am 02\.01\.2026/.test(l.textContent) && /ausgeblendet/.test(l.textContent) && !/Klinikum/.test(txt));
    const kg = a.zeile('kg');
    check('[kette-kontoauszug-art9] Krankengeld: Betrag ja, Buchungstext nie (kein „AOK“)', !!kg && /900,00/.test(kg.textContent) && !/AOK/.test(txt));
    check('[kette-kontoauszug-art9] Straßenname („Kirchenstraße“) blendet die Miete nicht aus', !!a.zeile('miete') && /700,00/.test(a.zeile('miete').textContent));
    a.hak(l); a.hak(a.zeile('miete')); a.klick(a.$('kaOk')); await warte(10);
    a.w.__solo.speichern(); await warte(5);
    const gesp = Object.values(a.mem).join('\n');
    check('[kette-kontoauszug-art9] Speicher: keine Art.-9-Angaben, kein Arbeitgeber', !/Apotheke|ver\.di|Kirche|Psycho|SPD|Partei|Klinikum|AOK|Physio/i.test(gesp));
    check('[kette-kontoauszug-art9] übernommen: Lohn 2100, Miete 700', a.w.__solo.state().ek1Netto === 2100 && a.w.__solo.state().miete === 700);
    // nur Art.-9-Buchungen: Ausgaben weg; Eingänge ohne eindeutige Art nur als „unklar“ mit Betrag und Datum, ohne Text, Haken gesperrt
    await a.lies('05.02.2026 Gutschrift Kirchengemeinde St. Martin 50,00\n06.02.2026 Gutschrift IG Metall Streikgeld 80,00\n07.02.2026 Lastschrift Apotheke am Markt -23,50\n08.02.2026 Gutschrift AOK Pflegegeld 347,00');
    const nurA9 = a.alle('unklar');
    check('[kette-kontoauszug-art9] nur Art.-9-Buchungen: kein Buchungstext, Ausgabe weg, Eingänge als „unklar“ ohne Text mit Herkunft, Haken gesperrt, Hinweis', !/Apotheke|IG Metall|Kirchengemeinde|Pflegegeld|AOK|23,50/.test(a.$('ka').textContent) && nurA9.length === 3 && nurA9.every((z) => /ausgeblendet/.test(z.textContent) && /Buchung am/.test(z.textContent) && z.querySelector('input[data-ka-an]').disabled) && /bewusst nicht an/.test(a.$('ka').textContent), nurA9.map((z) => z.textContent.slice(0, 80)));
    check('[kette-kontoauszug-art9] keine Skriptfehler', a.errors.length === 0, a.errors);
    a.w.close();
  }

  // ===== [kette-kontoauszug-lauf] Fehlerart „Daten anderer Vorgänge sichtbar“: Das Bild des Auszugs wird noch gelesen, das Blatt wird
  // zurückgesetzt (Vorgangswechsel) und im neuen Vorgang wieder geöffnet → das späte Ergebnis des alten Bildes darf dort nicht erscheinen.
  // Gegenprobe ohne Zurücksetzen: die Werte erscheinen.
  for (const wechsel of [true, false]) {
    const a = starte(html); await warte(30);
    a.w.__solo.set(leer()); await warte(10);
    const text = '02.01.2026 Gutschrift Muster Logistik GmbH Lohn Dezember 1.850,00\n02.02.2026 Gutschrift Muster Logistik GmbH Lohn Januar 1.850,00\n03.01.2026 Dauerauftrag Hausverwaltung Beispiel Miete Januar -650,00';
    const erg = { data: { text, words: text.split(/\s+/).map((t) => ({ text: t, confidence: 95 })) } };
    const wartend = []; let los = false;
    a.w.Tesseract = { createWorker: () => Promise.resolve({ recognize: () => (los ? Promise.resolve(erg) : new Promise((r) => wartend.push(r))), terminate: () => Promise.resolve() }) };
    const wc = require('crypto').webcrypto; Object.defineProperty(a.w, 'crypto', { value: { subtle: wc.subtle, getRandomValues: (x) => wc.getRandomValues(x) }, configurable: true }); // Prüfsummen der Texterkennungs-Dateien
    a.w.URL.createObjectURL = () => 'blob:test'; a.w.URL.revokeObjectURL = () => {};
    a.w.fetch = () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new TextEncoder().encode('/*w*/return"string"==typeof t?t:t.data}/*e*/').buffer) });
    a.klick(a.d.querySelector('[data-ka-einstieg]')); await warte(5);
    const fi = a.$('kaBild');
    Object.defineProperty(fi, 'files', { value: [new a.w.Blob(['jpeg'], { type: 'image/jpeg' })], configurable: true });
    fi.dispatchEvent(new a.w.Event('change', { bubbles: true }));
    for (let i = 0; i < 200 && !wartend.length; i++) await warte(10);
    if (wechsel) { a.w.Kontoauszug.zuruecksetzen(); await warte(5); a.klick(a.d.querySelector('[data-ka-einstieg]')); await warte(5); }
    los = true; wartend.splice(0).forEach((r) => r(erg));
    for (let i = 0; i < 100 && !a.zeilen().length; i++) await warte(10);
    if (wechsel) check('[kette-kontoauszug-lauf] Blatt zurückgesetzt und neu geöffnet: spätes Ergebnis des alten Bildes erscheint nicht, Knöpfe frei', a.zeilen().length === 0 && !a.$('kaOk') && ![...a.d.querySelectorAll('#ka .ka-wege button')].some((b) => b.disabled), a.$('ka') && a.$('ka').textContent.slice(0, 200));
    else check('[kette-kontoauszug-lauf] Gegenprobe ohne Zurücksetzen: Lohn und Miete aus dem Bild vorgeschlagen', !!a.zeile('lohn') && !!a.zeile('miete'), [a.$('kaMsg') && a.$('kaMsg').textContent, a.zeilen().length]);
    check('[kette-kontoauszug-lauf] keine Skriptfehler', a.errors.length === 0, a.errors);
    a.w.close();
  }

  console.log(fehler ? 'kette-kontoauszug: ' + fehler + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN' : 'kette-kontoauszug: alle ' + n + ' Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('FEHLER [kette-kontoauszug] Absturz ' + (e && e.stack)); process.exit(1); });
