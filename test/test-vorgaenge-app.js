// Vorgänge in der Oberfläche: nur in „Mein Ordner“ (Liste wie eine Profilauswahl, „+ Neuen Vorgang anlegen“, Bearbeiten),
// Beispiel überschreibt keinen gespeicherten Vorgang, Wechseln mit einem Tipp, Kopie, automatisch löschen, Speicherfehler, Wort „Profil“ nie sichtbar.
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const { webcrypto } = require('crypto');
const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'solo-start.html'), 'utf8');
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : x); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

function seite(mem, opt) {
  opt = opt || {};
  const errors = [];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true,
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      w.confirm = () => true;
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { if (opt.voll && k.startsWith('lotse.')) throw new Error('QuotaExceededError'); mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      w.addEventListener('error', (e) => errors.push(e.message));
    }
  });
  return { w: dom.window, d: dom.window.document, errors, mem };
}
const submit = (s, form) => form.dispatchEvent(new s.w.Event('submit', { bubbles: true, cancelable: true }));
const knopf = (s, root, text) => [...root.querySelectorAll('button')].find((b) => b.textContent === text);
// Wechseln mit einem Tipp auf die Zeile in „Mein Ordner“; Anlegen über „+“; Bearbeiten-Knöpfe in der Zeile eines Vorgangs
const wechsel = (s, name) => s.d.querySelector('#setHaushalte button.vg-zeile[data-vg-name="' + name + '"]').click();
const anlegen = (s, name) => { s.d.getElementById('vgPlus').click(); s.d.getElementById('vgNameNeu').value = name; submit(s, s.d.getElementById('vgNeuForm')); };
const bearbeiten = (s) => { const b = s.d.getElementById('vgBearb'); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); };
const zeileVon = (s, name) => s.d.querySelector('#setHaushalte [data-vg-name="' + name + '"]').closest('li');
const offenName = (s) => { const z = s.d.querySelector('#setHaushalte .vg-offen [data-vg-name]'); return z ? z.getAttribute('data-vg-name') : ''; };

(async () => {
  const alt = { s: { adults: 1, kids: 0, ek1Art: 'lohn', ek1Brutto: 2100, ek1Netto: 1600, miete: 640, mietstufe: '3', vermoegen: 500, bezug: {} }, p: { name: 'Erika Muster' }, e: true };
  const mem = { 'lotse.state': JSON.stringify(alt), 'lotse.ack': '1', 'lotse-lang': 'de' };
  const s = seite(mem);
  const d = s.d;
  ck('[vorgaenge] lädt ohne Skriptfehler', s.errors.length === 0, s.errors.join(' | '));
  ck('[vorgaenge] alter Speicherstand übernommen', d.getElementById('miete').value === '640' && d.getElementById('p-name').value === 'Erika Muster');
  ck('[vorgaenge] Vorgänge nur in „Mein Ordner“: kein Kürzel-Schild im Kopf, kein Kasten beim Ergebnis, keine Liste in den Einstellungen', !d.getElementById('vgChip') && !d.getElementById('vgMenu') && !d.getElementById('vgRes') && !d.querySelector('#v-einst .vg-liste') && !!d.getElementById('setHaushalte').closest('#ordnerHaupt') && !d.getElementById('setHaushalte').closest('.unterseite') && !d.getElementById('vgSperre'));
  ck('[vorgaenge] ein Vorgang: keine Liste, kein „Bearbeiten“, nur „+ Neuen Vorgang anlegen“ (einheitlich seit 13.12.2026)', !d.querySelector('#setHaushalte .vg-zeile[data-vg-name]') && !d.getElementById('vgBearb') && /Neuen Vorgang anlegen/.test(d.getElementById('vgPlus').textContent) && d.getElementById('vgH').classList.contains('vh'));
  ck('[vorgaenge] Automatisch löschen in den Einstellungen unter „Sicherheit und Daten“, kein Link mehr aus „Mein Ordner“ (13.12.2026)', !!d.querySelector('#es-sicher #setSicher #vgTage') && !/PIN/.test(d.getElementById('setSicher').textContent) && !!d.querySelector('#es-sicher #loeschListe #vgAlle') && !/niemand die Angaben wiederherstellen/.test(d.getElementById('setSicher').textContent) && !d.querySelector('#setHaushalte #vgTage') && !d.getElementById('vgZuSicher'));

  // Weiteren Vorgang anlegen: neuer leerer Vorgang, die bisherigen Angaben bleiben im ersten
  anlegen(s, '  Leer  ');
  await warte(50);
  ck('[vorgaenge] angelegt: neuer leerer Vorgang geöffnet, Name im Speicher', d.getElementById('miete').value === '' && /"Leer"/.test(mem['lotse.vorgaenge'] || '') && offenName(s) === 'Leer');
  ck('[vorgaenge] zwei Vorgänge: Liste mit Initialen-Kreis, geöffneter markiert, „Bearbeiten“, „+ Neuen Vorgang anlegen“', d.querySelectorAll('#setHaushalte .vg-zeile[data-vg-name]').length === 2 && d.querySelector('#setHaushalte .vg-offen [aria-current="true"]') && d.querySelector('#setHaushalte .vg-offen .vg-kreis').textContent === 'L' && !!d.getElementById('vgBearb') && /Neuen Vorgang anlegen/.test(d.getElementById('vgPlus').textContent) && !d.getElementById('vgH').classList.contains('vh'));
  ck('[vorgaenge] Umbenennen, Kopie und Löschen erst nach „Bearbeiten“', !knopf(s, zeileVon(s, 'Ohne Namen'), 'Umbenennen'));
  bearbeiten(s);
  ck('[vorgaenge] „Bearbeiten“ zeigt Umbenennen, Kopie, Löschen', ['Umbenennen', 'Kopie zum Ausprobieren', 'Löschen'].every((x) => !!knopf(s, zeileVon(s, 'Ohne Namen'), x)) && d.getElementById('vgBearb').textContent === 'Fertig');
  knopf(s, zeileVon(s, 'Ohne Namen'), 'Umbenennen').click();
  zeileVon(s, 'Ohne Namen').querySelector('.vg-umb input').value = 'Familie M.';
  submit(s, zeileVon(s, 'Ohne Namen').querySelector('.vg-umb'));
  knopf(s, zeileVon(s, 'Leer'), 'Löschen').click();
  ck('[vorgaenge] Löschen in „Bearbeiten“: dieselbe Rückfrage', /Nur „Leer“ löschen\?/.test(d.getElementById('loeschFrage').textContent));
  d.getElementById('loeschJa').click();
  await warte(50);
  ck('[vorgaenge] umbenannt und geöffneten gelöscht: „Familie M.“ mit den Angaben geöffnet, wieder ohne Liste', d.getElementById('miete').value === '640' && d.getElementById('p-name').value === 'Erika Muster' && !d.querySelector('#setHaushalte .vg-zeile[data-vg-name]') && /Familie M\./.test(mem['lotse.vorgaenge'] || '') && JSON.parse(mem['lotse.state']).s.miete === 640);

  // Beispiel darf den gespeicherten Vorgang nicht überschreiben
  d.getElementById('p1').click();
  await warte(400);
  const st = JSON.parse(mem['lotse.vorgaenge']).klar;
  const fam = st.liste.find((v) => v.name === 'Familie M.');
  ck('[vorgaenge] Beispiel öffnet einen neuen Vorgang', st.liste.length === 2 && st.aktiv !== fam.id);
  ck('[vorgaenge] gespeicherter Vorgang bleibt unverändert', JSON.parse(fam.daten['lotse.state']).s.miete === 640, fam.daten);
  ck('[vorgaenge] Beispiel ohne Antragsdaten des gespeicherten Vorgangs', d.getElementById('p-name').value === '');
  ck('[vorgaenge] zwei Vorgänge: der neue (ohne Namen) ist in der Liste markiert', offenName(s) === 'Ohne Namen');

  // Wechseln mit einem Tipp
  wechsel(s, 'Familie M.');
  ck('[vorgaenge] Wechsel lädt Angaben und Antragsdaten', d.getElementById('miete').value === '640' && d.getElementById('p-name').value === 'Erika Muster' && offenName(s) === 'Familie M.');

  await new Promise((r) => setTimeout(r, 50)); // testguete: ok nach dem Wechsel folgen die bisherigen Schlüssel erst nach lotse.vorgaenge
  wechsel(s, 'Ohne Namen');
  ck('[vorgaenge] anderer Vorgang: eigene (leere) Miete und kein Name', d.getElementById('miete').value !== '640' && d.getElementById('p-name').value === '');
  wechsel(s, 'Familie M.'); await new Promise((r) => setTimeout(r, 50)); // testguete: ok wie oben
  // Löschen: zwei klare Zeilen in Einstellungen → Sicherheit und Daten, jede sagt, was weg ist
  const c2 = d.getElementById('clear2'), va = d.getElementById('vgAlle');
  ck('[vorgaenge] Löschen: „Nur „Familie M.“ löschen“ nennt, was weg ist', /Nur „Familie M\.“ löschen/.test(c2.textContent) && /Fristen/.test(c2.textContent) && /Andere Vorgänge bleiben/.test(c2.textContent), c2.textContent);
  ck('[vorgaenge] Löschen: „Alles auf diesem Gerät löschen“ nennt die Vorgänge, Sprache bleibt', /Alles auf diesem Gerät löschen/.test(va.textContent) && !/PIN/.test(va.textContent) && /Vorgänge/.test(va.textContent) && /Sprache/.test(va.textContent));
  ck('[vorgaenge] im Leistungs-Check nur der Textknopf „Angaben löschen“ oben (mit Rückfrage)', !d.getElementById('clearBtn') && !!d.getElementById('clearLink'));
  [...d.querySelectorAll('[data-pick]')].slice(0, 1).forEach((cb) => { cb.checked = true; cb.dispatchEvent(new s.w.Event('change', { bubbles: true })); });
  d.getElementById('mappeMake').click(); // Haken gibt es nur in der Antragsmappe
  const hk = d.querySelector('#aufUnterlagen input[data-haken]'); hk.checked = true; hk.dispatchEvent(new s.w.Event('change', { bubbles: true }));
  ck('[vorgaenge] Haken der Checkliste gehören zum Vorgang', !!mem['lotse.haken'] && !!mem['lotse.pfaendung']);
  d.getElementById('mappeClose').click();
  d.querySelector('#appnav [data-ansicht="einst"]').click(); d.querySelector('#einstListe .zeile[data-seite="sicher"]').click();
  d.getElementById('clear2').click();
  const fr = d.getElementById('loeschFrage');
  ck('[vorgaenge] Rückfrage nennt, was weg ist, Knöpfe „Behalten“ und „Löschen“ (rot), keiner vorgewählt, Hinweis auf Rückgängig', fr && /Nur „Familie M\.“ löschen\?/.test(fr.textContent) && /Fristen/.test(fr.textContent) && /10 Sekunden/.test(fr.textContent) && d.activeElement === d.getElementById('loeschFrageT') && d.getElementById('loeschNein').textContent === 'Behalten' && d.getElementById('loeschJa').classList.contains('loesch-ja') && d.getElementById('loeschJa').textContent === 'Löschen', [fr && fr.textContent, d.activeElement && d.activeElement.id]);
  d.getElementById('loeschNein').click();
  ck('[vorgaenge] „Behalten“ löscht nichts', !d.getElementById('loeschFrage') && !!mem['lotse.haken'] && d.getElementById('miete').value === '640');
  d.getElementById('miete').value = '640'; d.getElementById('miete').dispatchEvent(new s.w.Event('change'));
  d.getElementById('p-name').value = 'Erika Muster'; d.getElementById('p-name').dispatchEvent(new s.w.Event('input'));
  await warte(400);

  // Kopie zum Ausprobieren
  bearbeiten(s);
  knopf(s, zeileVon(s, 'Familie M.'), 'Kopie zum Ausprobieren').click();
  d.getElementById('miete').value = '900'; d.getElementById('miete').dispatchEvent(new s.w.Event('change'));
  await warte(400);
  wechsel(s, 'Familie M.');
  ck('[vorgaenge] Kopie: Original unverändert', d.getElementById('miete').value === '640');
  ck('[vorgaenge] Kopie übernimmt den Namen im Antrag', JSON.parse(mem['lotse.vorgaenge']).klar.liste.filter((v) => /Erika Muster/.test(JSON.stringify(v.daten || {}))).length >= 1 && d.getElementById('p-name').value === 'Erika Muster');
  ck('[vorgaenge] drei Vorgänge in der Liste', d.querySelectorAll('#setHaushalte .vg-zeile[data-vg-name]').length === 3);
  ck('[vorgaenge] Wort „Profil“ nie in der Oberfläche', !/Profil/i.test(d.getElementById('setHaushalte').textContent));

  // Automatisch löschen: Datum sichtbar
  const sel = d.getElementById('vgTage'); sel.value = '30'; sel.dispatchEvent(new s.w.Event('change'));
  ck('[vorgaenge] automatisches Löschen: Datum „wird am … gelöscht“ sichtbar', d.querySelectorAll('#setHaushalte .vg-ablauf').length === 3 && /Wird am \d\d\.\d\d\.\d{4} gelöscht/.test(d.getElementById('setHaushalte').textContent));

  { const V = require('../src/vorgaenge.js'); ck('[vorgaenge] Korrektur 6: Haken, Haushalt und Ausziehen gehören zum Vorgang (DATEN), Beratungsmodus nicht', ['lotse.haken', 'lotse.haushalt', 'lotse.ausziehen'].every((k) => V.DATEN.includes(k)) && !V.DATEN.includes('lotse.beratung')); }

  // Automatisch löschen umstellen, geöffneter Vorgang ist abgelaufen: Rückfrage mit Anzahl, keine fremden Daten überschreiben
  {
    const m6 = { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.state': JSON.stringify({ s: { adults: 1, kids: 0, ek1Art: 'lohn', ek1Netto: 1500, miete: 111, bezug: {} }, p: {}, e: true }) };
    const a = seite(m6); await warte(50);
    a.w.dispatchEvent(new a.w.Event('pagehide')); await warte(50);
    const meta = JSON.parse(m6['lotse.vorgaenge']); const altId = meta.klar.aktiv, jetzt = Date.now();
    meta.klar.liste[0].geaendert = jetzt - 100 * 86400000;
    meta.klar.liste.push({ id: 'bbbbbbbbbbbb', name: 'Neu', erstellt: jetzt, geaendert: jetzt, daten: { 'lotse.state': JSON.stringify({ s: { adults: 1, kids: 0, miete: 222, bezug: {} }, p: {}, e: true }) } });
    m6['lotse.vorgaenge'] = JSON.stringify(meta);
    const b = seite(m6); let gefragt = '';
    b.w.confirm = (txt) => { gefragt = txt; return false; };
    const sel6 = b.d.getElementById('vgTage'); sel6.value = '30'; sel6.dispatchEvent(new b.w.Event('change'));
    ck('[vorgaenge] Frist umstellen: Rückfrage mit Anzahl', /Anzahl: 1/.test(gefragt), gefragt);
    ck('[vorgaenge] Frist umstellen: „Abbrechen“ lässt alles, Auswahl zurück', sel6.value === '0' && JSON.parse(m6['lotse.vorgaenge']).klar.liste.length === 2 && b.d.getElementById('miete').value === '111');
    b.w.confirm = () => true;
    sel6.value = '30'; sel6.dispatchEvent(new b.w.Event('change')); await warte(400);
    const nach = JSON.parse(m6['lotse.vorgaenge']).klar;
    ck('[vorgaenge] Frist umstellen: abgelaufener geöffneter Vorgang gelöscht, anderer geladen', nach.liste.length === 1 && nach.liste[0].name === 'Neu' && b.d.getElementById('miete').value === '222' && nach.aktiv !== altId);
    ck('[vorgaenge] Frist umstellen: Angaben des anderen Vorgangs nicht überschrieben', JSON.parse(m6['lotse.state']).s.miete === 222, m6['lotse.state']);
  }

  // Kopie mit langem Namen: „(Kopie)“ bleibt ganz
  {
    const m7 = { 'lotse.ack': '1', 'lotse-lang': 'de' }; const c = seite(m7);
    anlegen(c, 'Familie Mustermann-Lang'); await warte(50);
    ck('[vorgaenge] leerer erster Vorgang ohne Namen: „Anlegen“ gibt ihm nur den Namen (kein zweiter leerer)', JSON.parse(m7['lotse.vorgaenge']).klar.liste.length === 1);
    anlegen(c, 'B'); await warte(50); bearbeiten(c);
    knopf(c, zeileVon(c, 'Familie Mustermann-Lang'), 'Kopie zum Ausprobieren').click(); await warte(50);
    const namen = JSON.parse(m7['lotse.vorgaenge']).klar.liste.map((v) => v.name);
    ck('[vorgaenge] Kopiename: erst kürzen, dann „(Kopie)“', namen.some((x) => /\(Kopie\)$/.test(x) && x.length <= 24), namen);
  }

  // Löschen bestätigen: nur der geöffnete Vorgang, danach alles
  {
    const m9 = { 'lotse.ack': '1', 'lotse-lang': 'de' }; const e = seite(m9);
    anlegen(e, 'A'); await warte(30);
    e.d.getElementById('miete').value = '333'; e.d.getElementById('miete').dispatchEvent(new e.w.Event('change')); await warte(400);
    anlegen(e, 'B'); await warte(30);
    e.d.getElementById('clear2').click(); e.d.getElementById('loeschJa').click(); await warte(50);
    const l9 = JSON.parse(m9['lotse.vorgaenge']).klar.liste.map((v) => v.name);
    ck('[vorgaenge] „Nur „B“ löschen“: nur B weg, A wieder offen, Meldung', l9.join() === 'A' && e.d.getElementById('miete').value === '333' && e.d.getElementById('loeschMsg').textContent === '„B“ ist gelöscht.', [l9, e.d.getElementById('loeschMsg').textContent]);
    ck('[vorgaenge] nach dem Löschen: Leiste „Rückgängig“', !e.d.getElementById('undoBar').hidden && /„B“ ist gelöscht/.test(e.d.getElementById('undoText').textContent));
    e.d.getElementById('undoBtn').click(); await warte(50);
    ck('[vorgaenge] Rückgängig: B wieder da und geöffnet', JSON.parse(m9['lotse.vorgaenge']).klar.liste.map((v) => v.name).join() === 'A,B' && offenName(e) === 'B' && e.d.getElementById('undoBar').hidden);
    e.d.getElementById('clear2').click(); e.d.getElementById('loeschJa').click(); await warte(50);
    e.d.getElementById('vgAlle').click();
    ck('[vorgaenge] „Alles löschen“: Rückfrage sagt „nicht rückgängig“', /nicht rückgängig/.test(e.d.getElementById('loeschFrage').textContent));
    e.d.getElementById('loeschJa').click(); await warte(50);
    ck('[vorgaenge] „Alles löschen“: alle Vorgänge weg, App leer, Meldung, Sprache bleibt', e.d.getElementById('miete').value === '' && !/"A"/.test(m9['lotse.vorgaenge'] || '') && /Alles ist gelöscht/.test(e.d.getElementById('loeschMsg').textContent) && m9['lotse-lang'] === 'de');
  }

  // Speicher voll oder gesperrt
  const s4 = seite({ 'lotse.ack': '1', 'lotse-lang': 'de' }, { voll: true });
  anlegen(s4, 'X');
  await warte(20);
  const f = s4.d.getElementById('vgFehler');
  ck('[vorgaenge] Speicherfehler: sichtbare Meldung, kein Skriptfehler', f && !f.hidden && /Speicher voll oder gesperrt/.test(f.textContent) && s4.errors.length === 0, s4.errors.join(' | '));

  // Alle Sprachen: Texte vorhanden, kein „Profil“
  const I18N = require('../dist/i18n-start.js');
  const keys = Object.keys(I18N.de).filter((k) => k.startsWith('vg.'));
  Object.keys(I18N).forEach((l) => ck('[vorgaenge] alle Texte übersetzt: ' + l, keys.every((k) => typeof I18N[l][k] === 'string' && I18N[l][k]), keys.filter((k) => !I18N[l][k])));
  ck('[vorgaenge] deutsche Texte ohne „Profil“', keys.every((k) => !/Profil/i.test(I18N.de[k])));

  console.log(fails ? `\n${fails} von ${n} Prüfungen fehlgeschlagen` : `Vorgänge-Oberflächentest bestanden: ${n} Prüfungen`);
  process.exit(fails ? 1 : 0);
})();
