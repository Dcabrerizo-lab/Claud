// Prozesskette „Leistungs-Check → Ergebnis → Karte → Antragsmappe → Meine Anträge → Bescheid → Frist merken → Fristen“ am Stück, über die
// Bedienung (Frage für Frage), in allen drei Fassungen (Voll, Start, Pflege & Rente/Sie-Form; Pflege ohne „Meine Anträge“). Gebaute App im
// Speicher (JSDOM). Dazu: Zurück ohne Verlust, Wechsel auf „Alles auf einer Seite“ ohne Verlust, PLZ mit zwei Orten (zuständige Stelle erst
// nach der Wahl des Orts), Angaben löschen, Arabisch.
// Eingebaute Fehler und Gegenproben: Bescheid mit abgelaufener Widerspruchsfrist (kein „musst du dich bis … wehren“, kein „Frist merken“,
// Fund [kette-check] F3 der Prüfung Prozessketten 13.12.2026), Bescheid von gestern (Frist merken → Fristen-Seite mit Stelle Jobcenter),
// „Abgeschickt am“ in der Zukunft (abgelehnt).
// Aufruf: node test/test-kette-check.js
'use strict';
const { JSDOM } = require('jsdom');
const { webcrypto } = require('crypto');
const { render } = require('../scripts/build.js');

let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 400) : ''); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));
const zwei = (x) => (x < 10 ? '0' : '') + x;
const tagIn = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()); };

function app(html, mem) {
  const errors = [];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {}; w.confirm = () => true;
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
    }
  });
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
  const klick = (el) => el && el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const sicht = (el) => !!el && el.isConnected && !el.closest('[hidden]');
  const nav = async (a) => { klick(d.querySelector('#appnav button[data-ansicht="' + a + '"]')); await warte(); };
  const frage = () => (sicht($('sfFrage')) ? $('sfFrage').textContent.trim() : null);
  const opts = () => [...d.querySelectorAll('#v-leistungen [data-i]')].filter(sicht);
  return { w, d, $, klick, sicht, nav, frage, opts, errors, mem, txt: (id) => ($(id) ? $(id).textContent.replace(/\s+/g, ' ') : '') };
}

// Antworten je Frage (Du und Sie): [Muster der Frage, Antwort]. Zahl = Eingabe, 'n+' = Zähler n-mal plus, 'NICHTS' = „Nichts davon“, Text = Knopf
const ANTW = [
  [/allein oder mit Partner/i, 'Allein'], [/Trifft etwas davon zu/i, 'NICHTS'],
  [/Jahr .*geboren/i, '1990'], [/Miete/i, '800'], [/Heizkosten/i, '100'], [/Postleitzahl/i, '91054'], [/welchem Ort/i, 'Erlangen (Stadt'],
  [/Einkommen im Monat/i, 'Lohn'], [/vor Abzügen/i, '1800'], [/auf dem Konto an/i, '1350'], [/Erspartes/i, '500'], [/bekommt|bekommen Sie/i, 'NICHTS']
];
async function beantworte(A, protokoll) {
  const { $, klick } = A;
  for (let i = 0; i < 45; i++) {
    await warte(5);
    if (A.sicht($('sfErgebnis'))) return 'uebersicht';
    const q = A.frage(); if (!q) return 'ende';
    protokoll.push(q);
    const a = (ANTW.find((x) => x[0].test(q)) || [])[1];
    if (a === 'NICHTS' && A.sicht($('sfNichts'))) { klick($('sfNichts')); await warte(5); klick($('sfWeiter')); }
    else if (a && /^\d\+$/.test(a) && A.sicht($('sfPlus'))) { for (let k = 0; k < +a[0]; k++) klick($('sfPlus')); klick($('sfWeiter')); }
    else if (a && /^\d+$/.test(a) && A.sicht($('sfIn'))) { $('sfIn').value = a; $('sfIn').dispatchEvent(new A.w.Event('input', { bubbles: true })); klick($('sfWeiter')); }
    else if (a && A.opts().some((b) => b.textContent.includes(a))) { klick(A.opts().find((b) => b.textContent.includes(a))); await warte(300); if (A.sicht($('sfWeiter')) && A.frage() === q) klick($('sfWeiter')); }
    else if (A.sicht($('sfSkip'))) klick($('sfSkip'));
    else if (A.sicht($('sfWeiter'))) klick($('sfWeiter'));
    else if (A.sicht($('sfNichts'))) { klick($('sfNichts')); await warte(5); klick($('sfWeiter')); }
    else if (A.opts().length) { klick(A.opts()[A.opts().length > 1 ? 1 : 0]); await warte(300); if (A.sicht($('sfWeiter')) && A.frage() === q) klick($('sfWeiter')); }
    await warte(300);
    if (A.sicht($('sfWarn')) && A.frage() === q) { if (A.sicht($('sfSkip'))) klick($('sfSkip')); else klick($('sfWeiter')); await warte(300); }
  }
  return 'haengt';
}

(async () => {
  const FASSUNGEN = [['Voll', {}, false, true], ['Start', { variante: 'solo', umfang: 'start' }, false, true], ['Pflege & Rente', { variante: 'pflege' }, true, false]];
  for (const [name, opt, sie, antraege] of FASSUNGEN) {
    const T = (x) => `[kette-check] ${name}: ${x}`;
    const mem = { 'lotse.ack': '1' }, html = render(opt).html;
    const A = app(html, mem), { $, d, klick } = A;
    await warte(30);
    await A.nav('start');
    if (A.sicht($('goLeistungen'))) klick($('goLeistungen')); else { klick($('goSelbst')); await warte(); klick($('sen-selbst-check')); }
    await warte(20);
    if (A.sicht($('sfWegSchritt'))) { klick($('sfWegSchritt')); await warte(20); }
    if (!A.frage() && d.querySelector('#v-leistungen .sf-w1')) { klick(d.querySelector('#v-leistungen .sf-w1')); await warte(20); }
    ok(T('Check startet mit der ersten Frage'), /allein|Partner/i.test(A.frage() || ''), A.frage());
    ok(T('Erste Frage in der richtigen Anrede'), sie ? !/\b(du|dir|dich)\b/i.test(A.frage()) : /\bdu\b/i.test(A.frage()), A.frage());

    // Zurück ohne Verlust: Allein → Kinder 2 → Zurück → Zurück → Kinder-Zahl noch da
    klick(A.opts().find((b) => /Allein/.test(b.textContent))); await warte(320);
    if (/Kinder unter 18/i.test(A.frage() || '')) {
      klick($('sfPlus')); klick($('sfPlus')); klick($('sfWeiter')); await warte(320);
      klick($('sfZurueck')); await warte(50);
      ok(T('Zurück: Kinder-Frage zeigt die eingegebene Zahl (2)'), /Kinder unter 18/i.test(A.frage()) && $('sfZahl').textContent.trim() === '2', [A.frage(), $('sfZahl') && $('sfZahl').textContent]);
      klick($('sfMinus')); klick($('sfMinus')); klick($('sfZurueck')); await warte(50);
      ok(T('Zurück zur ersten Frage: „Allein“ bleibt gewählt'), A.opts().some((b) => /Allein/.test(b.textContent) && b.getAttribute('aria-pressed') === 'true'));
    }
    const prot = [];
    const r = await beantworte(A, prot);
    ok(T('Alle Fragen beantwortbar bis zur Übersicht oder zum Ergebnis'), r === 'uebersicht' || (r === 'ende' && A.sicht($('ergebnis'))), [r, prot.slice(-3)]);
    ok(T('Ort-Frage bei PLZ mit zwei Orten gestellt'), prot.some((q) => /welchem Ort/i.test(q)), prot);
    if (r === 'uebersicht') klick($('sfErgebnis'));
    await warte(80);
    const erg = A.txt('ergebnis');
    ok(T('Ergebnis: Hilfen gezählt, Hinweis „keine Rechtsberatung“'), /möglich|wahrscheinlich/i.test(erg) && /keine Rechtsberatung/.test(erg), erg.slice(0, 200));
    // Karte aufklappen: zuständige Stelle passend zum gewählten Ort (Stadt Erlangen, nicht Landkreis)
    d.querySelectorAll('#cards details').forEach((x) => { x.open = true; x.dispatchEvent(new A.w.Event('toggle')); });
    await warte(30);
    const zust = (A.txt('cards').match(/Zuständig: [^,]+/g) || []);
    ok(T('Karte: zuständige Stelle zum gewählten Ort (Stadt Erlangen), nie Landkreis Erlangen-Höchstadt'), zust.length > 0 && !zust.some((z) => /Erlangen-Höchstadt/.test(z)), zust.slice(0, 6));

    // Wechsel auf „Alles auf einer Seite“ ohne Verlust (Einstellungen → Für Fachkräfte)
    if ($('sfAllesBtn')) {
      await A.nav('einst'); klick($('sfAllesBtn')); await warte(30);
      await A.nav('start'); if (A.sicht($('goLeistungen'))) klick($('goLeistungen')); else { klick($('goSelbst')); await warte(); klick($('sen-selbst-check')); }
      await warte(40);
      ok(T('Alles auf einer Seite: Miete 800, PLZ 91054 übernommen'), $('miete').value.replace(/\D/g, '') === '800' && $('plz').value === '91054', [$('miete').value, $('plz').value]);
      await A.nav('einst'); klick($('sfAllesBtn')); await warte(30);
    }

    if (antraege) {
      // Antragsmappe → Meine Anträge → Stand setzen
      await A.nav('start'); klick($('goLeistungen')); await warte(40);
      if (A.sicht($('sfErgebnis'))) { klick($('sfErgebnis')); await warte(60); }
      const av = [...d.querySelectorAll('#ergebnis button')].filter(A.sicht).filter((b) => /Antrag vorbereiten/.test(b.textContent)).pop();
      klick(av); await warte(60);
      ok(T('Antragsmappe offen mit Wahl der Leistung'), A.sicht($('mappe')) && /Antragsmappe/.test(A.txt('mappe')) && /Grundsicherungsgeld/.test(A.txt('mappe')), A.txt('mappe').slice(0, 120));
      klick($('mappeClose')); await warte(20);
      await A.nav('ordner');
      const ka = [...d.querySelectorAll('#ordnerHaupt button, #ordnerHaupt a')].filter(A.sicht).find((b) => /Meine Anträge/.test(b.textContent));
      klick(ka); await warte(30);
      ok(T('Meine Anträge: Grundsicherungsgeld vorbereitet'), /Grundsicherungsgeld/.test(A.txt('antListe')) && /Vorbereitet/.test(A.txt('antListe')), A.txt('antListe').slice(0, 200));
      const stand = async (wert, datum) => {
        if (!$('antS-ggeld-' + wert)) klick([...d.querySelectorAll('#ant-ggeld button')].find((b) => /Stand ändern/.test(b.textContent)));
        await warte(10);
        klick($('antS-ggeld-' + wert)); $('antS-ggeld-' + wert).checked = true; $('antS-ggeld-' + wert).dispatchEvent(new A.w.Event('change', { bubbles: true })); await warte(10);
        const dt = [...d.querySelectorAll('#ant-ggeld input[type=date]')].filter(A.sicht).pop(); if (dt) dt.value = datum;
        klick([...d.querySelectorAll('#ant-ggeld button')].find((b) => /Speichern/.test(b.textContent))); await warte(20);
      };
      await stand('ab', tagIn(30));
      ok(T('„Abgeschickt am“ in der Zukunft: abgelehnt'), /Zukunft/.test(A.txt('ant-ggeld')), A.txt('ant-ggeld').slice(-200));
      await stand('ab', tagIn(-60));
      ok(T('Abgeschickt vor 60 Tagen gespeichert, Wartezeit genannt'), /Abgeschickt am/.test(A.txt('ant-ggeld')) && /60 Tagen/.test(A.txt('ant-ggeld')), A.txt('ant-ggeld').slice(0, 300));
      await stand('bescheid', tagIn(-90));
      const alt = A.txt('ant-ggeld');
      ok(T('F3: Bescheid mit abgelaufener Frist: „nach dieser Rechnung … vorbei“, Frist kann bei späterem Zugang noch laufen (Fable 13.12.2026), kein „musst du dich bis … wehren“, kein „Frist merken“'), /Nach dieser Rechnung ist die Frist, um dich gegen den Bescheid zu wehren, seit dem [\d.]+ vorbei/.test(alt) && /kann sie noch laufen/.test(alt) && !/abgelaufen \(ausgerechnet\)/.test(alt) && !/musst du dich bis/.test(alt) && !d.querySelector('#ant-ggeld .fri-merken-btn'), alt.slice(0, 400));
      await stand('bescheid', tagIn(-1));
      const neu = A.txt('ant-ggeld');
      ok(T('Gegenprobe: Bescheid von gestern: „wehren bis …“ und „Frist merken“'), /musst du dich bis/.test(neu) && !!d.querySelector('#ant-ggeld .fri-merken-btn'), neu.slice(0, 300));
      klick(d.querySelector('#ant-ggeld .fri-merken-btn')); await warte(20);
      const fl = JSON.parse(mem['lotse.fristliste'] || '{"e":[]}').e;
      ok(T('Frist aus dem Bescheid: Widerspruch, Stelle Jobcenter, ein Monat nach Bekanntgabe'), fl.length === 1 && fl[0].art === 'wid' && fl[0].stelle === 'jc' && fl[0].bis > tagIn(25), fl);
      await A.nav('ordner'); klick($('or-fristen')); await warte(20);
      ok(T('Fristen-Seite zeigt „Widerspruch … (Jobcenter)“'), /Widerspruch gegen den Bescheid \(Jobcenter\)/.test(A.txt('friListe')), A.txt('friListe').slice(0, 200));
    }

    // Arabisch: Ergebnis übersetzt
    await A.nav('einst'); const sel = $('lang'); sel.value = 'ar'; sel.dispatchEvent(new A.w.Event('change', { bubbles: true })); await warte(80);
    await A.nav('start'); if (A.sicht($('goLeistungen'))) klick($('goLeistungen')); else { klick($('goSelbst')); await warte(); klick($('sen-selbst-check')); }
    await warte(40); if (A.sicht($('sfErgebnis'))) { klick($('sfErgebnis')); await warte(60); }
    ok(T('Arabisch: Ergebnis in arabischer Schrift'), /[؀-ۿ]{4}/.test(A.txt('ergebnis')), A.txt('ergebnis').slice(0, 120));
    sel.value = 'de'; sel.dispatchEvent(new A.w.Event('change', { bubbles: true })); await warte(60);

    // Angaben löschen: Zustand leer
    const cl = $('clearLink') || $('clear2');
    if (cl) { klick(cl); await warte(10); klick($('loeschJa')); await warte(30); const s = JSON.parse(mem['lotse.state'] || '{"s":{}}').s || {}; ok(T('Angaben löschen: Miete und PLZ weg'), !s.miete && !s.plz, s); }
    ok(T('Keine Skriptfehler'), !A.errors.length, A.errors);
  }
  console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `Prozesskette Leistungs-Check bestanden: ${n} Prüfungen`);
  process.exit(f ? 1 : 0);
})();
