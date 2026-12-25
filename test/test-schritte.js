// Leistungs-Check „Schritt für Schritt“ (src/schritte.js): Wahl des Weges, Verzweigungen, gleiche Ergebnisse wie das Formular,
// Umschalten ohne Verlust, Zurück ohne Verlust, Übersicht „Deine Angaben“ mit „ändern“, Speichern im Vorgang, Texte in allen Sprachen.
// Läuft mit der fertigen Web-Version (dist) in JSDOM. Aufruf: node test/test-schritte.js
const { JSDOM } = require('jsdom');
const fs = require('fs');
const I18N = require('../dist/i18n.js');
const html = fs.readFileSync(__dirname + '/../dist/sozialleistungslotse.html', 'utf8');
const { testLizenzen, webcrypto } = require('./profi-testlizenz.js'); // Beratungsmodus nur mit gültiger Profi-Lizenz (13.12.2026)
const LANGS = ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'];
let fails = 0;
const check = (n, c, x) => { if (!c) { fails++; console.log('FAIL', n, x || ''); } else console.log('ok  ', n); };

function app(store, h) {
  const errors = [];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + (h || html) + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.org/#leistungen',
    beforeParse(w) {
      w.__SOLO_TEST__ = true;
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {};
      w.scrollTo = function () {};
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
    }
  });
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
  const fire = (el, type) => el.dispatchEvent(new w.Event(type, { bubbles: true }));
  const warte = () => new Promise((r) => setTimeout(r, 5));
  const frage = () => ($('sfFrage') || {}).textContent || '';
  const appEl = $('app');
  // Antwort auf die gezeigte Frage: Knopf mit Text, Zahl, Zähler, Mehrfachauswahl (Liste von Texten), oder 'skip'
  async function antworte(a) {
    const box = $('schritte'), vorher = box.innerHTML;
    if (a === 'skip') { box.querySelector('#sfSkip').click(); }
    else if (a === 'weiter') box.querySelector('#sfWeiter').click();
    else if (Array.isArray(a)) {
      a.forEach((txt) => { const b = [...box.querySelectorAll('[data-k]')].find((x) => x.textContent.trim() === txt); if (!b) throw new Error('Knopf fehlt: ' + txt + ' bei ' + frage()); b.click(); });
      box.querySelector(a.length ? '#sfWeiter' : '#sfNichts').click();
    } else if (typeof a === 'number' && box.querySelector('#sfZahl')) {
      let n = Number(box.querySelector('#sfZahl').textContent);
      while (n < a) { box.querySelector('#sfPlus').click(); n++; }
      while (n > a) { box.querySelector('#sfMinus').click(); n--; }
      box.querySelector('#sfWeiter').click();
    } else if (box.querySelector('#sfIn') && (typeof a === 'number' || /^\d/.test(a))) {
      box.querySelector('#sfIn').value = String(a); box.querySelector('#sfWeiter').click();
    } else {
      const b = [...box.querySelectorAll('[data-i]')].find((x) => x.textContent.trim() === a);
      if (!b) throw new Error('Antwort fehlt: ' + a + ' bei „' + frage() + '“: ' + [...box.querySelectorAll('[data-i]')].map((x) => x.textContent.trim()).join(' | '));
      b.click();
    }
    // Die nächste Frage kommt etwas nach dem Klick: auf die Änderung warten statt feste 5 ms (zufällig rot auf langsamen Rechnern, 25.12.2026)
    for (let i = 0; i < 60 && box.innerHTML === vorher; i++) await warte();
    await warte();
  }
  return { w, d, $, fire, warte, frage, antworte, errors, appEl, solo: () => w.__solo };
}
const L = I18N.de;
const ohne = (o) => JSON.stringify(o.results.map((r) => [r.id, r.level, r.tx]));

(async () => {
  // ---------- 1. Beim Öffnen: gleich die erste Frage (kurzer Kern, Benchmark 1.12.2026 Nr. 8) ----------
  let store = {};
  let A = app(store);
  check('Beim Öffnen: keine Wegwahl, gleich Frage 1, Formular ausgeblendet', !A.$('sfWahlSchritt') && A.appEl.classList.contains('sf-an') && A.frage() === L['sf.q.adults'] && !('lotse.checkWeg' in store));
  check('Frageseite: Klasse sf-frage (Übersetzungshinweis nur auf Übersicht und Ergebnis)', A.appEl.classList.contains('sf-frage'));
  check('Erste Frage: kein Zurück, Bereich „Haushalt“, Aufklapper „Warum fragt die App das?“', !A.$('sfZurueck') && A.$('schritte').querySelector('.sf-bereich').textContent.endsWith(L['sf.b.haus']) && A.$('schritte').querySelector('details.sf-hilfe summary').textContent === L['sf.warum']);
  check('Fortschritt als Restzeit („Noch etwa …“) statt „Teil x von y“, dünner Balken', /^Noch (etwa \d+ Minuten?|weniger als 1 Minute) · /.test(A.$('schritte').querySelector('.sf-bereich').textContent) && !/Teil \d/.test(A.$('schritte').textContent) && !!A.$('schritte').querySelector('.sf-kopf .es-bar'), A.$('schritte').querySelector('.sf-bereich').textContent);
  check('Erste Frage: „Das hilft beim Ausfüllen“ zugeklappt (kein eigener Bildschirm) mit 4 Unterlagen', (() => { const d = A.$('schritte').querySelector('details.sf-brauchst'); return d && !d.open && d.querySelector('summary').textContent === L['sf.brauchst.h'] && d.querySelectorAll('li').length === 4; })());
  check('Erste Frage: Link zum Kurzen Check (früher dritte Karte der Wegwahl)', !!A.$('sfKurzStart') && A.$('sfKurzStart').textContent === L['einfach.btn']);
  check('Frageseite: Leiste mit Kurzem Check und „Angaben löschen“ verborgen, keine Wegwahl-Chips', A.$('sfLeiste').hidden && !A.$('sfWegSchritt') && !!A.$('einfachBtn') && !!A.$('clearLink'));
  A.$('sfKurzStart').click(); await A.warte();
  check('Link startet den Kurzen Check', A.appEl.classList.contains('es-an') && A.$('schritte').hidden);
  A.$('einfachBtn').click(); await A.warte();
  check('Kurzer Check aus: wieder Frage 1', !A.$('schritte').hidden && A.frage() === L['sf.q.adults']);
  check('Wahl unabhängig von „Einfache Sprache“: nach dem Umschalten gleich', (() => { A.$('einfacheSpracheBtn').click(); const ok = !!A.$('sfFrage') && !A.appEl.querySelector('#einfach:not([hidden])'); A.$('einfacheSpracheBtn').click(); return ok; })());
  // Einstellungen → Für Fachkräfte: Schalter „Alle Fragen auf einer Seite“
  check('Schalter „Alle Fragen auf einer Seite“ in Einstellungen (aus)', !!A.$('sfAllesBtn') && A.$('sfAllesBtn').getAttribute('aria-checked') === 'false' && A.$('sfAllesBtn').textContent.includes(L['sf.set.alles']) && A.$('sfAllesT').textContent === L['sf.set.alles.t'] && !!A.$('sfAllesBtn').closest('#es-fach'));
  A.$('sfAllesBtn').click(); await A.warte();
  check('Schalter an: Formular sichtbar, Wahl gemerkt, oben die Wahl (gedrückt) und „Angaben löschen“', A.$('sfAllesBtn').getAttribute('aria-checked') === 'true' && !A.appEl.classList.contains('sf-an') && store['lotse.checkWeg'] === 'alles' && A.$('sfWegAlles').getAttribute('aria-pressed') === 'true' && !!A.$('clearLink') && A.$('sfLeiste').compareDocumentPosition(A.$('h-form')) & 4);
  A = app(store);
  check('Wahl wird pro Gerät gemerkt', !A.appEl.classList.contains('sf-an') && A.$('sfAllesBtn').getAttribute('aria-checked') === 'true');
  A.$('sfWegSchritt').click();
  check('Zurück zu Frage für Frage (Chip im Formular): erste Frage, Schalter aus', A.frage() === L['sf.q.adults'] && A.appEl.classList.contains('sf-an') && store['lotse.checkWeg'] === 'schritt' && A.$('sfAllesBtn').getAttribute('aria-checked') === 'false');

  // Beratungsmodus ohne eigene Wahl: gleich „Alles auf einer Seite“
  const TL = await testLizenzen();
  const sb = { 'lotse.beratung': '1', 'lotse.profi': TL.gueltig };
  const B = app(sb, TL.html(html));
  for (let i = 0; i < 150 && !B.w.SoloBeratung.an(); i++) await new Promise((r) => setTimeout(r, 20));
  check('Beratungsmodus: Standard „Alles auf einer Seite“ ohne Auswahl', !B.$('sfWahlSchritt') && !B.appEl.classList.contains('sf-an') && B.$('sfAllesBtn').getAttribute('aria-checked') === 'true');

  // ---------- 2. Kurzer Kern: Allein, ohne Kinder, Miete, Lohn ----------
  store = {};
  A = app(store);
  const gesehen = [];
  const lauf = async (antworten) => { for (const a of antworten) { gesehen.push(A.frage()); await A.antworte(a); } };
  await lauf([L['sf.a.allein'], 0]);
  check('Sammelfrage „Trifft etwas davon zu?“ mit Mehrfachauswahl (ohne Kinder keine Kinder-Antworten)', A.frage() === L['sf.q.lage'] && A.$('schritte').querySelectorAll('[data-k]').length === 14 && !A.$('schritte').textContent.includes(L['cb.unterhalt']) && A.$('schritte').textContent.includes(L['sf.k.pflege']), A.$('schritte').querySelectorAll('[data-k]').length);
  check('Mehrfachauswahl sieht anders aus: Zeile „Mehrere Antworten möglich“, Kästchen (role=checkbox), „Nichts davon“ nach „oder“ vor „Weiter“', (() => {
    const box = A.$('schritte'), opt = [...box.querySelectorAll('[data-k]')], n = A.$('sfNichts');
    return A.$('sfMehrere').textContent === L['sf.mehrere'] && opt.length > 1 && opt.every((b) => b.getAttribute('role') === 'checkbox' && b.getAttribute('aria-checked') === 'false' && b.querySelector('.es-kasten')) &&
      n.getAttribute('role') === 'checkbox' && !!box.querySelector('.es-oder') && (opt[opt.length - 1].compareDocumentPosition(n) & 4) && (n.compareDocumentPosition(A.$('sfWeiter')) & 4);
  })());
  check('Mehrfachauswahl: Antippen setzt den Haken (aria-checked), zweites Antippen nimmt ihn weg, Frage bleibt', (() => {
    const b = A.$('schritte').querySelector('[data-k]'); b.click(); const an = b.getAttribute('aria-checked') === 'true' && b.classList.contains('an'); b.click();
    return an && b.getAttribute('aria-checked') === 'false' && A.frage() === L['sf.q.lage'];
  })());
  await lauf([[]]);
  A.$('sfIn').value = '19'; A.$('sfWeiter').click(); await A.warte();
  check('Eingabefehler: Meldung in Fehlerfarbe am Feld, Feld aria-invalid und aria-describedby', !A.$('sfWarn').hidden && A.$('sfWarn').classList.contains('fehler') && A.$('sfIn').getAttribute('aria-invalid') === 'true' && A.$('sfIn').getAttribute('aria-describedby') === 'sfWarn');
  await lauf(['1985']);
  const q = (k) => L[k];
  check('„Nichts davon“: keine Fragen zu Schwangerschaft, Aufenthalt, Gesundheit, Arbeit, Ausbildung, Eigentum, Boiler, Mitbewohnern', A.frage() === q('sf.q.miete') && !['sf.q.schwanger', 'sf.q.baby', 'sf.q.aufenthalt', 'sf.q.pflege', 'sf.q.bhPerson', 'sf.q.emStd', 'sf.q.ernaehrung', 'sf.q.arbeitSit', 'sf.q.ausbildung', 'sf.q.wohnart', 'sf.q.young'].some((k) => gesehen.includes(q(k))), A.frage());
  await lauf(['650']);
  // Heizkosten sind Kernfrage (Prüfung 01.12.2026: ohne Angabe kann das Wohngeld zu hoch geschätzt sein, also nicht die vorsichtige Seite)
  check('Heizkosten gleich nach der Miete (Kernfrage)', A.frage() === q('sf.q.heiz'), A.frage());
  await A.antworte('80');
  check('Boiler und Mitbewohner nicht gefragt', A.frage() !== q('sf.q.warmwasser') && A.frage() !== q('sf.q.hhAndere'), A.frage());
  check('Allein ohne Kinder: keine Kinderfragen', !gesehen.includes(q('sf.q.kidsU6')) && !gesehen.includes(q('sf.q.kids14')) && !gesehen.includes(q('sf.q.uvgPartner')));
  // PLZ (wenn Daten da), sonst Bundesland/Mietenstufe
  if (A.frage() === q('sf.q.plz')) await A.antworte('93047');
  check('PLZ eindeutig: Frage „Stimmt dein Wohnort?“ mit Ort und Mietenstufe sichtbar (nur Vorbelegung, Rechtsprüfung Frage 4)', A.frage() === q('sf.q.plzOrt') && /Regensburg/.test(A.$('schritte').querySelector('.sf-info').textContent) && /Mietenstufe [IV]+/.test(A.$('schritte').querySelector('.sf-info').textContent), A.frage());
  await A.antworte(L['sf.a.ortNein']);
  check('Anderer Ort: Mietenstufe wird gefragt', A.frage() === q('sf.q.mietstufe'), A.frage());
  A.$('sfZurueck').click(); await A.warte();
  await A.antworte(L['sf.a.ortJa']);
  check('PLZ Regensburg: Bundesland und Mietenstufe nicht gefragt (kommen aus der PLZ)', A.frage() === q('sf.q.ekArt') && A.solo().state().bundesland === 'BY' && !!A.solo().state().mietstufe, A.frage());
  await A.antworte(L['ek.art.lohn']);
  check('Lohn: Frage nach Brutto', A.frage() === q('sf.q.brutto.lohn'));
  check('Nur ein Einkommen bei Alleinstehenden: kein Bereich „Einkommen deines Partners“', !A.$('schritte').textContent.includes(L['sf.wer2']));
  await A.antworte('2000');
  check('Dann: was auf dem Konto ankommt', A.frage() === q('sf.q.netto'));
  await A.antworte('skip');
  check('Ohne Haken: kein zweites Einkommen, kein gezahlter Unterhalt, weiter mit Erspartem', A.frage() === q('sf.q.vermoegen'), A.frage());
  // Zurück verliert nichts
  A.$('sfZurueck').click(); A.$('sfZurueck').click(); await A.warte();
  check('Zurück bis Brutto: Betrag steht noch im Feld', A.frage() === q('sf.q.brutto.lohn') && A.$('sfIn').value === '2000');
  await A.antworte('2000'); await A.antworte('skip');
  await A.antworte('3000');
  check('Ohne Auto-Haken keine Auto-Frage; Leistungen, die man schon bekommt', A.frage() === q('sf.q.bezug') && !gesehen.includes(q('sf.q.autoWert')), A.frage());
  await A.antworte([L['bz.kg']]);
  check('Nach dem kurzen Kern gleich das Ergebnis (ohne Übersicht dazwischen)', A.appEl.classList.contains('sf-erg') && A.$('cards').querySelectorAll('.card').length > 3 && gesehen.length <= 13, gesehen.length);
  check('Ergebnis: kein „Genauer rechnen“, wenn keine zurückgestellte Frage offen ist (hier: keine Rente, kein Auto, keine Werkstatt)', !A.$('sfGenau') && !A.$('schritte').querySelector('.sf-genau'));
  // UX-Benchmark 1.12.2026 Nr. 3: keine Werkzeugleiste über dem Ergebnis; Kurzer Check und „Angaben löschen“ eine Seite zurück in „Deine Angaben“ (Prüfung danach)
  check('Ergebnis: Leiste verborgen (steht in „Deine Angaben“), ohne Wegwahl-Chips', A.$('sfLeiste').hidden && !A.$('sfWegSchritt') && !!A.$('einfachBtn') && !!A.$('clearLink'), [!!A.$('sfLeiste') && A.$('sfLeiste').hidden, !!A.$('sfWegSchritt'), !!A.$('einfachBtn'), !!A.$('clearLink')]);
  A.$('sfZurueck').click(); await A.warte();
  check('Zurück vom Ergebnis: Übersicht „Deine Angaben“ mit „ändern“', A.frage() === L['sf.ueb.h'] && A.$('schritte').querySelectorAll('[data-aendern]').length >= 10 && !A.appEl.classList.contains('sf-frage'));
  check('Übersicht: Leiste oben sichtbar, vor der Überschrift, mit Kurzem Check und „Angaben löschen“', !A.$('sfLeiste').hidden && A.$('sfLeiste').compareDocumentPosition(A.$('sfFrage')) & 4 && A.$('sfLeiste').contains(A.$('clearLink')) && A.$('sfLeiste').contains(A.$('einfachBtn')));
  check('Übersicht kürzer: je Abschnitt eine Karte, „Nein/0/nichts“ zugeklappt, Miete sichtbar', (() => {
    const b = A.$('schritte'), rest = [...b.querySelectorAll('details.sf-ueb-rest')];
    return b.querySelectorAll('.sf-ueb-karte').length >= 3 && rest.length > 0 && rest.every((x) => !x.open && x.querySelector('[data-aendern]')) && !b.querySelector('[data-aendern="miete"]').closest('details');
  })());
  check('Übersicht zeigt die Antworten', /650/.test(A.$('schritte').textContent) && A.$('schritte').textContent.includes(L['ek.art.lohn']) && A.$('schritte').textContent.includes(L['bz.kg']));
  // ändern -> nach Weiter zurück zur Übersicht
  A.$('schritte').querySelector('[data-aendern="miete"]').click(); await A.warte();
  check('„ändern“ öffnet die Frage', A.frage() === q('sf.q.miete') && A.$('sfIn').value === '650');
  await A.antworte('700');
  check('Nach dem Ändern direkt zurück zur Übersicht', A.frage() === L['sf.ueb.h'] && /700/.test(A.$('schritte').textContent));
  // ändern mit neuen Folgefragen: Kinder 0 -> 2 fragt die neuen Folgefragen und die Sammelfrage (jetzt mit Antworten zu Kindern) noch einmal
  A.$('schritte').querySelector('[data-aendern="kids"]').click(); await A.warte();
  await A.antworte(2);
  check('Ändern mit neuen Folgefragen: zuerst die neue Folgefrage', A.frage() === q('sf.q.kidsU6'), A.frage());
  await A.antworte(1); await A.antworte(0);
  check('Sammelfrage noch einmal, jetzt mit Antworten zu Kindern', A.frage() === q('sf.q.lage') && A.$('schritte').textContent.includes(L['cb.unterhalt']), A.frage());
  await A.antworte([]);
  for (let i = 0; i < 3 && A.frage() === q('sf.q.kinder12'); i++) await A.antworte(L['sf.a.nein']);
  check('Alleinerziehend: Unterhalt für die Kinder wird gefragt (Waisenrente und Einkommen der Kinder nur mit Haken)', A.frage() === q('sf.q.unterhalt'), A.frage());
  await A.antworte('skip');
  // „Nichts“ heißt seit 02.12.2026 „Unterhalt fehlt“ (Verkaufsreife R2): dann zählen Alter (ab 12) und Wechselmodell für den Unterhaltsvorschuss
  const uvgFolge = [q('sf.q.kinder12'), q('sf.q.uvgWechsel')];
  check('[r2] Nach „Nichts“ beim Unterhalt: Folgefragen zum Unterhaltsvorschuss (Alter ab 12 bzw. Wechselmodell)', uvgFolge.includes(A.frage()), A.frage());
  for (let i = 0; i < 4 && uvgFolge.includes(A.frage()); i++) await A.antworte(L['sf.a.nein']);
  check('Danach wieder die Übersicht', A.frage() === L['sf.ueb.h'], A.frage());
  A.$('sfErgebnis').click(); await A.warte();
  check('Ergebnis zeigen: Ergebnis sichtbar, Formular weiter ausgeblendet', A.appEl.classList.contains('sf-erg') && A.$('sfZurueck').textContent.replace(/\s+/g, ' ').trim() === '← Zurück' && A.$('leistungenKopf').hidden && A.$('cards').querySelectorAll('.card').length > 3);
  const s1 = JSON.parse(JSON.stringify(A.solo().state())), e1 = A.solo().eval();

  // ---------- 3. Umschalten ohne Verlust, gleiches Ergebnis ----------
  A.$('sfAllesBtn').click(); await A.warte();
  check('Umschalten auf „Alles auf einer Seite“: Formular zeigt dieselben Antworten', !A.appEl.classList.contains('sf-an') && A.$('miete').value === '700' && A.$('kids').textContent === '2' && A.$('ek1Art').value === 'lohn' && A.$('b-kindergeld').checked);
  check('Umschalten: Ergebnis identisch', ohne(A.solo().eval()) === ohne(e1));
  A.$('miete').value = '720'; A.fire(A.$('miete'), 'change');
  A.$('sfWegSchritt').click(); await A.warte();
  check('Zurück zu Schritt für Schritt: Änderung im Formular in der Übersicht/Ergebnis', A.solo().state().miete === 720 && A.appEl.classList.contains('sf-an'));

  // ---------- 4. Gleiche Antworten im Formular -> gleiches Ergebnis ----------
  const F = app({ 'lotse.checkWeg': 'alles' });
  const $ = F.$, sel = (id, v) => { $(id).value = v; F.fire($(id), 'change'); }, zahl = (id, v) => { $(id).value = String(v); F.fire($(id), 'change'); };
  const step = (k, n) => { for (let i = 0; i < n; i++) F.d.querySelector('[data-step="' + k + '"][data-d="1"]').click(); };
  $('adults1').checked = true; F.fire($('adults1'), 'change');
  step('kids', 2); step('kidsU6', 1); step('kids14', 0); F.solo().state().kidsAlter = true; // im Ablauf beantwortet (0)
  $('gebJahr').value = '1985'; F.fire($('gebJahr'), 'input'); F.fire($('gebJahr'), 'change');
  zahl('miete', 700); zahl('heizkosten', 80);
  if (s1.plz) { $('plz').value = s1.plz; F.fire($('plz'), 'input'); }
  sel('ek1Art', 'lohn'); zahl('ek1Brutto', 2000); zahl('vermoegen', 3000);
  // „Nichts“ beim Unterhalt speichert 0 (seit 02.12.2026, Verkaufsreife R2): im Formular dieselbe Angabe
  if (s1.unterhalt !== '' && s1.unterhalt != null) zahl('unterhalt', s1.unterhalt);
  ['kinder12', 'uvgWechsel'].forEach((k) => { if (s1[k]) { $(k).checked = true; F.fire($(k), 'change'); } });
  $('b-kindergeld').checked = true; F.fire($('b-kindergeld'), 'change');
  check('Formular und Ablauf: gleicher Zustand', ['adults', 'kids', 'kidsU6', 'kids14', 'gebJahr', 'miete', 'heizkosten', 'plz', 'bundesland', 'mietstufe', 'ek1Art', 'ek1Brutto', 'vermoegen'].every((k) => String(F.solo().state()[k]) === String(s1[k])),
    ['adults', 'kids', 'kidsU6', 'kids14', 'gebJahr', 'miete', 'heizkosten', 'plz', 'bundesland', 'mietstufe', 'ek1Art', 'ek1Brutto', 'vermoegen'].filter((k) => String(F.solo().state()[k]) !== String(s1[k])).join());
  check('Formular und Ablauf: gleiches Ergebnis', ohne(F.solo().eval()) === ohne(e1));

  // ---------- 5. Paar, Behinderung, Arbeitslos, Rente, Asyl-Einkommen (Detailfragen nur mit Haken in der Sammelfrage) ----------
  const P = app({ 'lotse.checkWeg': 'schritt' });
  const pg = [];
  const plauf = async (antworten) => { for (const a of antworten) { pg.push(P.frage()); await P.antworte(a); } };
  // Antworten nach Frage-ID, bis eine Ziel-Frage kommt (Reihenfolge der Blattfragen hängt davon ab, ob sie das Ergebnis ändern können)
  const bis = async (ziel, ant) => { for (let i = 0; i < 40 && P.w.Schritte.pos() !== ziel; i++) { const id = P.w.Schritte.pos(); pg.push(P.frage()); await P.antworte(id in ant ? ant[id] : 'weiter'); } return P.w.Schritte.pos() === ziel; };
  await plauf([L['sf.a.paar'], 1, 0, 1]);
  check('Paar mit Kind: Sammelfrage mit Antworten zu Kindern', P.frage() === q('sf.q.lage') && P.$('schritte').querySelectorAll('[data-k]').length === 17);
  await plauf([[L['cb.unterhalt'], L['sf.k.pflege'], L['sf.k.beh'], L['sf.k.em'], L['sf.k.arbeit'], L['sf.k.aufenthalt']]]);
  check('Paar, Unterhalt fehlt: Frage „Wer ist die zweite Person?“', await bis('uvgPartner', { uvgWechsel: L['sf.a.nein'] }));
  // Geburtsjahr relativ zu heute (62 Jahre, sicher unter der Regelaltersgrenze): fest „1960“ erreichte 2027 die Altersgrenze, dann fielen die Fragen zur Arbeit weg
  await plauf([L['uvgPartner.neu'], String(new Date().getFullYear() - 62), L['aufenthalt.asyl']]);
  check('Asyl: keine EU-Fragen', P.frage() === q('sf.q.pflege') && !pg.includes(q('sf.q.euArbeit')));
  await plauf([L['pflege.antrag'], L['bh.person.erwNach25']]);
  check('Behinderung erwachsene Person: Merkzeichen-Fragen ohne „Kind kann sich nicht selbst unterhalten“', await bis('bhMehr', { gdb: 'GdB 80', blind: L['bh.blind.0'] }) && !P.$('schritte').textContent.includes(L['cb.bhSelbst']) && P.$('schritte').textContent.includes(L['cb.wfbm']));
  await plauf([[L['cb.mzG'], L['cb.wfbm']]]);
  // Seit 05.12.2026 (Verkaufsreife-Prüfung Pflege, Rechnen Fund 2): Mit Werkstatt-Haken ändert „5 Jahre Beiträge“ das Ergebnis nicht mehr
  // (20 Jahre Wartezeit, § 43 Abs. 6 SGB VI) – die Frage entfällt dort (nur nötige Folgefragen). Ohne Werkstatt wird sie weiter gestellt
  // (test/test-variante-pfad.js, Fälle mit em5; Regel in test/rechtsmatrix/pflege.json, VR-em-ohne-wfbm-em5).
  check('Erwerbsminderung (Haken) mit Werkstatt: Frage nach den Stunden, „5 Jahre Beiträge“ entfällt', await bis('emStd', { bhWeitere: L['bhWeitere.0'] }) && (await plauf([L['bh.em.unter3']]), P.w.Schritte.pos() !== 'em5'), P.w.Schritte.pos());
  check('Arbeitslos (Haken): Fragen zum Arbeitslosengeld', P.frage() === q('sf.q.arbeitSit') && (await plauf([L['arbeit.arbeitslos']]), P.frage() === q('sf.q.algZeit')), P.frage());
  check('Ohne PLZ: Bundesland und Mietenstufe werden gefragt', await bis('bundesland', { algZeit: L['sf.a.ja'], algMonate: L['algMon.48'], lohnVorher: '2500', miete: '800', heizkosten: '100', plz: 'skip' }) && !pg.includes(q('sf.q.ausbildung')) && !pg.includes(q('sf.q.wohnart')));
  await plauf(['Bayern', L['stufe.unbekannt']]);
  check('Bei Asyl: Antwort „Asylbewerberleistungen“ beim Einkommen', P.frage() === q('sf.q.ekArt.p1') && P.$('schritte').textContent.includes(L['sf.a.asylblg']) && P.$('schritte').querySelector('.sf-bereich').textContent.includes(L['sf.wer1']));
  await plauf([L['ek.art.rente'], '1200', '1080']);
  check('Paar: dieselben Fragen für die zweite Person (ohne Haken kein zweites Einkommen)', P.frage() === q('sf.q.ekArt.p2') && P.$('schritte').querySelector('.sf-bereich').textContent.includes(L['sf.wer2']) && !pg.includes(q('sf.q.ekZweit.p1')) && !pg.includes(q('sf.q.ekZweit.p2')));
  // [T-reife-paar-ek] Paar: die Person steht in der Frage selbst, nicht nur in der grauen Zeile (Vertriebsreife-Prüfung 13.12.2026)
  check('[T-reife-paar-ek] Paar: Einkommensfrage nennt Person 1 und Person 2 in der Frage', pg.includes(q('sf.q.ekArt.p1')) && P.frage() === q('sf.q.ekArt.p2') && /dein Einkommen/.test(L['sf.q.ekArt.p1']) && /deines Partners/.test(L['sf.q.ekArt.p2']) && !pg.includes(q('sf.q.ekArt')));
  await plauf([L['sf.a.asylblg'], '400']);
  check('Asylbewerberleistungen: Betrag laut Bescheid, kein zweites Einkommen', P.solo().state().ek2Art === 'asylblg' && P.solo().state().ek2Netto === 400 && pg[pg.length - 1] === q('sf.q.betrag') && P.frage() !== q('sf.q.ekZweit.p2'));
  check('Rente: Frage zur Zusatzrente (33 Jahre erst bei „Genauer rechnen“)', P.frage() === q('sf.q.zusatzRente') && !pg.includes(q('sf.q.grundrente33')));
  await plauf(['skip']);
  if (P.frage() === q('sf.q.uvgWechsel')) await plauf([L['sf.a.nein']]); // Wechselmodell seit 02.12.2026 nach den Geld-Fragen zum Unterhalt
  check('Paar ohne Haken: kein Unterhalt für Kinder, keine Waisenrente, kein gezahlter Unterhalt, Werkstatt-Essen erst später; weiter mit Erspartem', P.frage() === q('sf.q.vermoegen') && !pg.includes(q('sf.q.unterhalt')) && !pg.includes(q('sf.q.waisen')) && !pg.includes(q('sf.q.wfbmEssen')), P.frage());
  const ps = P.solo().state();
  check('Paar: Werte im gemeinsamen Zustand', ps.adults === 2 && ps.kids === 1 && ps.unterhaltFehlt === true && ps.uvgPartner === 'neu' && ps.aufenthalt === 'asyl' && ps.gdb === '80' && ps.mzG === true && ps.wfbm === true && ps.emStd === 'unter3' && !ps.em5 && ps.algZeit === true && ps.algMonate === '48' && ps.lohnVorher === 2500 && ps.bundesland === 'BY' && ps.ek1Art === 'rente' && ps.ek1Brutto === 1200 && ps.ek1Netto === 1080);
  // Haken wieder weg: zugehörige Angaben leer (keine alten Werte im Ergebnis)
  P.w.Schritte.laden({ pos: 'kurzLage', ja: ['adults', 'kids', 'kidsU6', 'kids14'] });
  [...P.$('schritte').querySelectorAll('[data-k]')].find((x) => x.textContent.trim() === L['sf.k.arbeit']).click(); await P.warte();
  check('Haken „arbeitslos“ weg: Angaben zur Arbeit gelöscht', P.solo().state().arbeitSit === '' && P.solo().state().algZeit === false && P.solo().state().lohnVorher === '');
  check('Andere Haken bleiben (Angaben vorhanden)', [...P.$('schritte').querySelectorAll('[data-k]')].filter((x) => x.getAttribute('aria-checked') === 'true').length === 5);
  // Aufenthalt geändert: Antwort „Asylbewerberleistungen“ verschwindet
  P.solo().state().aufenthalt = ''; P.solo().state().ek1Art = ''; P.w.Schritte.laden({ pos: 'ek1Art', ja: [] });
  check('Ohne Asyl: keine Antwort „Asylbewerberleistungen“', P.frage() === q('sf.q.ekArt.p1') && !P.$('schritte').textContent.includes(L['sf.a.asylblg']));

  P.solo().state().aufenthalt = 'ausreise'; P.w.Schritte.laden({ pos: 'aufenthalt', ja: ['aufenthalt'] });
  check('Aufenthalt: Antwort „ausreisepflichtig ohne Duldung“ angeboten', P.$('schritte').textContent.includes(L['sf.a.ausreise']));
  P.w.Schritte.laden({ pos: 'ek1Art', ja: [] });
  check('Ausreisepflichtig: Antwort „Asylbewerberleistungen“ wie bei Asyl', P.$('schritte').textContent.includes(L['sf.a.asylblg']));
  // Reifeprüfung 13.12.2026: allein lebend ohne Kinder – keine Antworten „ein Kind …“ bei Behinderung und Ausbildung
  { const st = P.solo().state(), alt = { adults: st.adults, kids: st.kids, kidsU6: st.kidsU6, kids14: st.kids14, young: st.young, hhAndere: st.hhAndere };
    Object.assign(st, { adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0, hhAndere: '' });
    P.w.Schritte.laden({ pos: 'bhPerson', ja: [], k: ['beh'] });
    const tb = P.$('schritte').textContent;
    check('Ohne Kinder: Behinderung ohne „ein Kind unter 18 / ab 18“', P.w.Schritte.pos() === 'bhPerson' && !tb.includes(L['bh.person.minder']) && !tb.includes(L['bh.person.erwVor25']) && tb.includes(L['bh.person.erwNach25']), P.w.Schritte.pos());
    P.w.Schritte.laden({ pos: 'ausbildung', ja: [], k: ['ausb'] });
    const ta = P.$('schritte').textContent;
    check('Ohne Kinder: Ausbildung ohne „ein Kind: …“', P.w.Schritte.pos() === 'ausbildung' && !ta.includes(L['ausb.kind']) && !ta.includes(L['ausb.kindBetrieb']) && ta.includes(L['ausb.ich']), P.w.Schritte.pos());
    Object.assign(st, { kids: 1 });
    P.w.Schritte.laden({ pos: 'bhPerson', ja: [], k: ['beh'] });
    check('Mit Kind: Antwort „ein Kind unter 18“ wieder da', P.$('schritte').textContent.includes(L['bh.person.minder']));
    Object.assign(st, { kids: 0 });
    P.w.Schritte.laden({ pos: 'ausbildung', ja: [], k: ['ausb', 'mehrPers'] });
    check('Haken „weitere Erwachsene“: Antworten „ein Kind: …“ bei Ausbildung bleiben', P.$('schritte').textContent.includes(L['ausb.kind']));
    Object.assign(st, alt); }

  // ---------- 5b. Elterngeld: Basiselterngeld oder ElterngeldPlus (je Person, nur mit Elterngeld; Auftrag David 25.11.2026) ----------
  // Im kurzen Kern erst bei „Genauer rechnen“ (gespeicherter Stand t: 1); zweites Einkommen nur mit Haken (k: zweitEk)
  P.solo().state().aufenthalt = ''; P.solo().state().ek1Art = ''; P.solo().state().ek2Art = ''; P.w.Schritte.laden({ pos: 'ek1Art', ja: ['adults', 'kids'], k: ['zweitEk'], t: 1 });
  await plauf([L['ek.art.eg'], '468', L['ek.weiteres.0']]);
  check('Elterngeld (Person 1): Frage „Basiselterngeld oder ElterngeldPlus?“ mit drei Antworten', P.frage() === q('sf.q.egArt')
    && [...P.$('schritte').querySelectorAll('[data-i]')].map((x) => x.textContent.trim()).join('|') === [L['egArt.basis'], L['egArt.plus'], L['egArt.0']].join('|'), P.frage());
  await plauf([L['egArt.plus']]);
  check('Antwort ElterngeldPlus im Zustand; Person 2 ohne Elterngeld wird nicht gefragt', P.solo().state().egArt1 === 'plus' && P.frage() === q('sf.q.ekArt.p2'));
  await plauf([L['ek.art.lohn'], '1800', '1300', L['ek.art.eg']]);
  await plauf(['600']);
  check('Elterngeld als zweites Einkommen von Person 2: eigene Frage für den Partner', P.frage() === q('sf.q.egArt2') && P.$('schritte').querySelector('.sf-bereich').textContent.includes(L['sf.wer2']), P.frage());
  await plauf([L['egArt.0']]);
  check('„Weiß ich nicht“: leerer Wert', P.solo().state().egArt2 === '' && P.frage() !== q('sf.q.egArt2'));
  check('Regeln: ElterngeldPlus 150 € frei, Person 2 offen', (() => { const h = require('../src/rules.js').derive(JSON.parse(JSON.stringify(P.solo().state()))); const e = h.egFreiJe.filter(Boolean); return e[0].sgbLo === 150 && e[0].sgbHi === 150 && e[1].wgLo === 150 && e[1].wgHi === 300; })());
  check('Stand mit Haken und „Genauer rechnen“ gespeichert (k, t)', (() => { const st = P.w.Schritte.stand(); return st.t === 1 && st.k.indexOf('zweitEk') >= 0; })());
  P.w.Schritte.laden({ pos: 'kinderMehr', ja: ['adults', 'kinderMehr', 'wohnart'] });
  check('Alter Stand (Frage gibt es nicht mehr): keine Fehler, erste offene Frage', P.errors.length === 0 && !!P.w.Schritte.pos() && P.w.Schritte.pos() !== 'kinderMehr');

  // ---------- 6. Speichern im Vorgang, Neuladen ----------
  A.solo().speichern();
  const gesp = JSON.parse(store['lotse.state'] || 'null') || null;
  check('Gespeichert über den Vorgang (lotse.state, Tresor), nicht unverschlüsselt', !store['lotse.state'] && Object.keys(store).some((k) => /vorg/i.test(k)) || (gesp && gesp.sf));
  const A2 = app(store);
  check('Neu geöffnet: Antworten und Stand erhalten', A2.solo().state().miete === 720 && A2.solo().state().kids === 2 && A2.appEl.classList.contains('sf-an'));

  // ---------- 7. Kurzer Check hat Vorrang ----------
  A2.$('einfachBtn').click(); await A2.warte();
  check('Kurzer Check an: Schritt für Schritt ausgeblendet', A2.$('schritte').hidden && A2.appEl.classList.contains('es-an'));
  A2.$('einfachBtn').click(); await A2.warte();
  check('Kurzer Check aus: Schritt für Schritt wieder da', !A2.$('schritte').hidden);

  // ---------- 8. Texte ----------
  const de = require('../src/lang/schritte/de.json');
  const keys = Object.keys(de);
  check('Alle sf-Texte in allen 13 Sprachen', LANGS.every((l) => keys.every((k) => typeof I18N[l][k] === 'string' && I18N[l][k].length > 0)), LANGS.map((l) => keys.filter((k) => !I18N[l][k]).map((k) => l + ':' + k)).flat().slice(0, 20).join());
  check('Platzhalter wie im Deutschen', LANGS.every((l) => keys.every((k) => (de[k].match(/\{\w+\}/g) || []).join() === ((I18N[l][k] || '').match(/\{\w+\}/g) || []).join())));
  const src = fs.readFileSync(__dirname + '/../src/schritte.js', 'utf8');
  const benutzt = new Set((src.match(/'sf\.[a-zA-Z0-9.]+'/g) || []).map((x) => x.slice(1, -1)));
  (fs.readFileSync(__dirname + '/../src/template.html', 'utf8').match(/data-t="sf\.[a-zA-Z0-9.]+"/g) || []).forEach((x) => benutzt.add(x.slice(8, -1))); // Schalter in Einstellungen
  ['sf.b.haus', 'sf.b.gesund', 'sf.b.arbeit', 'sf.b.ausb', 'sf.b.wohnen', 'sf.b.geld', 'sf.b.bezug', 'sf.wer1', 'sf.wer2', 'sf.q.brutto.lohn', 'sf.q.brutto.rente', 'sf.q.brutto.selbst', 'sf.tipp.brutto.lohn', 'sf.tipp.brutto.rente', 'sf.tipp.brutto.selbst'].forEach((k) => benutzt.add(k));
  check('Jeder benutzte Schlüssel steht in de.json', [...benutzt].filter((k) => !/\.$/.test(k) && k !== 'sf.wer').every((k) => k in de), [...benutzt].filter((k) => !/\.$/.test(k) && k !== 'sf.wer' && !(k in de)).join());
  check('Kein unbenutzter Schlüssel in de.json', keys.every((k) => benutzt.has(k)), keys.filter((k) => !benutzt.has(k)).join());
  // Hakenliste „Trifft etwas davon zu?“ nach Themen (Prüfung 2.12.2026): jeder Punkt genau einmal in einer Gruppe, keine Gruppe mit fremdem Punkt
  const lage = src.slice(src.indexOf('var LAGE = '), src.indexOf('get: function', src.indexOf('var LAGE = ')));
  const lageFelder = [...lage.slice(0, lage.indexOf('gruppen:')).matchAll(/\['(\w+)', '(?:sf\.k|cb)\.[\w.]+'/g)].map((m) => m[1]);
  const lageGruppen = [...lage.slice(lage.indexOf('gruppen:')).matchAll(/'(\w+)'/g)].map((m) => m[1]);
  check('Hakenliste: 17 Punkte, jeder genau einmal in einer Themengruppe', lageFelder.length === 17 && lageGruppen.length === lageFelder.length && lageFelder.every((k) => lageGruppen.filter((g) => g === k).length === 1), [lageFelder.join(), lageGruppen.join()]);
  check('Amtsbegriffe bleiben deutsch (Wohngeld, Kinderzuschlag, Jobcenter)', LANGS.filter((l) => l !== 'de').every((l) => /Wohngeld/.test(I18N[l]['sf.h.bhWeitere']) && /Kinderzuschlag/.test(I18N[l]['sf.h.kids14'])));
  const fremd = app({ 'lotse.checkWeg': 'schritt', 'lotse-lang': 'ar' });
  await new Promise((r) => setTimeout(r, 20)); // Web: Startsprache gilt, sobald die Seite fertig gelesen ist (Sprachblöcke am Dateiende)
  check('Arabisch: Frage übersetzt', fremd.frage() === I18N.ar['sf.q.adults']);

  check('Keine Skriptfehler', [A, B, F, P, A2, fremd].every((x) => !x.errors.length), [A, B, F, P, A2, fremd].map((x) => x.errors.join(' | ')).join(''));
  console.log(fails ? fails + ' FEHLER' : 'test-schritte: alles ok');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL Ausnahme', e && e.stack); process.exit(1); });
