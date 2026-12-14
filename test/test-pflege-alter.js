// Fehlerart „Alter widersprüchlich/mehrdeutig“ (Opus-Prüfung 13.12.2026, ERNST): „1 Jahr, 8 Monate“ ergab 8 Monate (Kind bis 18 Monate,
// Pflegegrad eine Stufe höher); „1 Jahr, Monate leer“ wurde als 12 Monate angenommen. Jetzt: Monate = Alter in Monaten insgesamt, müssen zu
// den Jahren passen; sonst bzw. ohne Monate bei 1 Jahr nur „möglich“ (beide Pflegegrade), nie eine Annahme.
//  [pflege-alter]        Rechnung (erweiterungen/pflege.js alterAus/rechne) für alle Kombinationen Jahre/Monate
//  [pflege-alter-ui]     Pflege-Einschätzung (Assistent): Widerspruch wird beim Weiter abgefangen; Gutachten-Eingabe (Brief prüfen): Hinweis am Feld,
//                        Ergebnis „Pflegegrad X oder Pflegegrad Y (möglich)“; „= 1 Jahr und 8 Monate“ bei passender Eingabe
//  [alter-check]         Leistungs-Check: Kinder unter 6 / ab 14 nie mehr als Kinder insgesamt (Altersgruppen widerspruchsfrei)
// Grenzfall genau 18 Monate (§ 15 Abs. 7 SGB XI „bis zu 18 Monaten“): Sonderregel unter 18 vollen Monaten; geklärt in der Fable-Rechtsprüfung 14.12.2026
// (Tag der Vollendung des 18. Lebensmonats zählt noch, volle Monate → m < 18). Aufruf: node test/test-pflege-alter.js (vorher Builds: dist/solo-start.html)
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const P = require('../erweiterungen/pflege.js');
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 500) : ''); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));

// ---- Rechnung ----
const ST = { '3.1': 5, '3.2': 5, '3.8': 5 }, M5 = { '5.13': { woche: 1 } };
const rech = (j, m) => P.rechne({ stufen: ST, alterJahre: j, alterMonate: m, m5: M5 });
const sauber = rech('', 20), baby = rech('', 8);
ok('[pflege-alter] Vergleichswerte: 20 Monate ohne, 8 Monate mit Sonderregel (Pflegegrad +1)', !sauber.saeugling && baby.saeugling && baby.pg === sauber.pg + 1, [sauber.pg, baby.pg]);
const faelle = [
  // [Jahre, Monate, erwartet: 'sicher' (Monate) | 'baby' | 'offen-unklar' | 'offen-widerspruch']
  [1, 8, 'offen-widerspruch'], [1, 20, 20], [1, 12, 12], [1, 17, 17], [1, 18, 18], [1, '', 'offen-unklar'],
  [0, 8, 8], [0, 0, 0], [0, '', 'baby'], [0, 20, 'offen-widerspruch'], ['', 20, 20], ['', 8, 8], [3, '', 36], [2, '', 24]
];
for (const [j, m, soll] of faelle) {
  const a = P.alterAus({ alterJahre: j, alterMonate: m }), r = rech(j, m);
  const name = `Jahre „${j}“, Monate „${m}“`;
  if (typeof soll === 'number') ok(`[pflege-alter] ${name}: ${soll} Monate, Sonderregel ${soll < 18 ? 'ja' : 'nein'}`, a.monate === soll && !a.offen && r.saeugling === (soll < 18) && !r.alterOffen, [a, r.saeugling]);
  else if (soll === 'baby') ok(`[pflege-alter] ${name}: sicher unter 18 Monaten`, a.saeugling === true && !a.offen && r.saeugling, a);
  else {
    const grund = soll.split('-')[1];
    ok(`[pflege-alter] ${name}: offen (${grund}), keine Annahme, beide Pflegegrade`, a.offen === grund && a.saeugling == null && r.alterOffen && r.alterOffen.grund === grund && r.alterOffen.pgBis18 === baby.pg && r.alterOffen.pgAb18 === sauber.pg && r.alterMonate == null && !r.saeugling, r.alterOffen);
    const z = P.zusammenfassung({ stufen: ST, alterJahre: j, alterMonate: m, m5: M5 }, r).join(' ');
    ok(`[pflege-alter] ${name}: Zusammenfassung nennt beide als „möglich“`, z.includes(P.ALTER_OFFEN[grund]) && /möglich/.test(z), z.slice(0, 300));
  }
}

// ---- Oberfläche ----
function starte(html) {
  const errors = [], mem = { 'lotse.ack': '1' };
  const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      w.addEventListener('error', (e) => errors.push(e.message));
    } });
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
  const klick = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const setze = (id, v) => { $(id).value = v; $(id).dispatchEvent(new w.Event('input', { bubbles: true })); };
  const txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  return { w, d, $, klick, setze, txt, errors };
}

(async () => {
  const datei = path.join(__dirname, '..', 'dist', 'solo-start.html');
  if (!fs.existsSync(datei)) { console.log('FEHLER dist/solo-start.html fehlt (UMFANG=start node scripts/build.js)'); process.exit(1); }
  const html = fs.readFileSync(datei, 'utf8');
  // Assistent: Jahre 1, Monate 8 → Hinweis, bleibt auf der Altersfrage; Jahre 1, Monate 20 → weiter
  {
    const A = starte(html); await warte(60);
    A.klick(A.$('goPflege')); await warte(30); A.klick(A.$('pu-schaetzen') || A.$('pu-schaetzen-knopf')); await warte(30);
    const box = A.$('pflegeAssist');
    A.setze('pa-jahre', '1'); A.$('pa-monate').value = '8';
    A.klick(box.querySelector('.es-weiter')); await warte(10);
    const warn = box.querySelector('.warn');
    ok('[pflege-alter-ui] Assistent: 1 Jahr und „8 Monate“ → Hinweis „passen nicht zusammen“, keine nächste Frage', warn && !warn.hidden && /Jahre und Monate passen nicht zusammen/.test(warn.textContent) && A.$('pa-jahre'), warn && warn.textContent);
    ok('[pflege-alter-ui] Assistent: Feld heißt „Alter in Monaten insgesamt“', /Alter in Monaten insgesamt/.test(A.txt(box)));
    A.$('pa-monate').value = '20'; A.klick(box.querySelector('.es-weiter')); await warte(10);
    ok('[pflege-alter-ui] Assistent: 1 Jahr und 20 Monate → nächste Frage', !A.$('pa-jahre'));
    ok('[pflege-alter-ui] Assistent: keine Skriptfehler', A.errors.length === 0, A.errors);
  }
  // Gutachten-Eingabe (Brief prüfen → Pflegebescheid, von Hand)
  {
    const A = starte(html); await warte(60);
    A.klick(A.$('goBriefe')); A.klick(A.$('brief-pk')); if (A.$('elSelbst')) A.klick(A.$('elSelbst')); await warte(20);
    for (const k of P.KRITERIEN) { const el = A.$('pf-' + k.id); if (el) { el.value = String(ST[k.id] != null ? Math.min(ST[k.id], 3) : 0); el.dispatchEvent(new A.w.Event('change', { bubbles: true })); } }
    A.setze('pf-alter', '1'); A.setze('pf-monate', '8'); await warte(10);
    ok('[pflege-alter-ui] Gutachten: 1 Jahr und „8 Monate“ → Hinweis am Feld', /Jahre und Monate passen nicht zusammen/.test(A.txt(A.$('pf-monate-text'))), A.txt(A.$('pf-monate-text')));
    const erg = A.txt(A.$('pf-erg'));
    ok('[pflege-alter-ui] Gutachten: Ergebnis nur „möglich“ (beide Pflegegrade), keine Annahme', /oder Pflegegrad \d \(möglich\)/.test(erg) && /Bei einem Kind bis 18 Monate wäre/.test(erg), erg.slice(0, 300));
    A.setze('pf-monate', '20'); await warte(10);
    ok('[pflege-alter-ui] Gutachten: 20 Monate → „= 1 Jahr und 8 Monate“', A.txt(A.$('pf-monate-text')) === '= 1 Jahr und 8 Monate', A.txt(A.$('pf-monate-text')));
    A.setze('pf-monate', ''); await warte(10);
    ok('[pflege-alter-ui] Gutachten: 1 Jahr ohne Monate → Bitte um Monate (keine Annahme 12 Monate)', /Bei 1 Jahr ist nicht klar/.test(A.txt(A.$('pf-monate-text'))), A.txt(A.$('pf-monate-text')));
    ok('[pflege-alter-ui] Gutachten: keine Skriptfehler', A.errors.length === 0, A.errors);
  }
  // Leistungs-Check: Altersgruppen der Kinder widerspruchsfrei
  {
    const A = starte(html); await warte(60);
    const st = (k, dd) => A.klick(A.d.querySelector(`[data-step="${k}"][data-d="${dd}"]`));
    const z = (id) => +A.$(id).textContent;
    st('kids', 1); for (let i = 0; i < 3; i++) st('kidsU6', 1); for (let i = 0; i < 3; i++) st('kids14', 1);
    ok('[alter-check] Kinder unter 6 und ab 14 zusammen nie mehr als Kinder insgesamt', z('kidsU6') + z('kids14') <= z('kids'), [z('kids'), z('kidsU6'), z('kids14')]);
    st('kids', -1);
    ok('[alter-check] Weniger Kinder: Altersgruppen gehen mit zurück', z('kids') === 0 && z('kidsU6') === 0 && z('kids14') === 0, [z('kids'), z('kidsU6'), z('kids14')]);
  }
  console.log(f ? `${f} von ${n} Prüfungen fehlgeschlagen` : `Alle ${n} Prüfungen bestanden [pflege-alter]`);
  process.exit(f ? 1 : 0);
})();
