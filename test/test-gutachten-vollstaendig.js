// Gutachten-Vollständigkeit (Block B, Punkt 3; Übergabe 05.12.2026): Der Gutachten-Import liest alle sechs Module (Bereiche). Fehlt ein Bereich
// oder eine einzelne Bewertung, bleibt das Ergebnis gesperrt und die App nennt, was fehlt – nie eine stille Punktzahl mit Lücke
// (Verkaufsprüfung Pflege 05.12.2026, Fund 2). Läuft gegen PflegeImport (erweiterungen/pflege-import.js) und die gebaute App im Speicher
// (JSDOM, SoLo Start-Version und SoLo Pflege & Rente).
// Grundlage: erfundenes Gutachten test/erweiterungen/muster/pflege-rot/G1-gutachten-modul5.txt, hier vollständig gemacht
// (4.4.13 „entfällt“, Bereich 5 nur 4.5.1 einmal täglich = 1 Einzelpunkt = 5 gewichtete Punkte, gewichtete Punkte nach Anlage 2).
// Rechnung: § 15 SGB XI mit Anlage 1 und 2 (gesetze-im-internet.de, Abruf 03.12.2026): Summen 5 / 8 / 2 / 12 / 1 / 6 → gewichtet
// 5 + 7,5 (höherer Wert aus Modul 2/3) + 20 + 5 + 7,5 = 45 Punkte → Pflegegrad 2 (27 bis unter 47,5).
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const { webcrypto } = require('crypto');
const { render } = require('../scripts/build.js');
const P = require('../erweiterungen/pflege.js');
const I = require('../erweiterungen/pflege-import.js');

let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 500) : ''); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));

const G1 = fs.readFileSync(path.join(__dirname, 'erweiterungen', 'muster', 'pflege-rot', 'G1-gutachten-modul5.txt'), 'utf8');
const VOLL = G1.replace(/^4\.4\.13 +Ernährung parenteral oder über Sonde *$/m, '4.4.13   Ernährung parenteral oder über Sonde   entfällt')
  .replace(/^4\.5\.3 .*\n/m, '').replace(/^4\.5\.12 .*\n/m, '')
  // G1 enthält absichtlich falsche gewichtete Punkte (Modul 1 und 6, Test der Gegenrechnung); hier die Werte nach Anlage 2
  .replace('Gewichtete Punkte Modul 1: 2,50', 'Gewichtete Punkte Modul 1: 5,00').replace('Gewichtete Punkte Modul 6: 3,75', 'Gewichtete Punkte Modul 6: 7,50')
  .replace(/38,75 Punkte/, '45,00 Punkte');
ok('Vorlage: 4.4.13 und Bereich 5 angepasst', VOLL !== G1 && /4\.4\.13 .*entfällt/.test(VOLL) && !/^4\.5\.3 /m.test(VOLL));
// Bereich m ganz entfernen (Überschrift, Kriterien, Summenzeile), bzw. eine einzelne Bewertung
const ohneBereich = (m) => VOLL.split('\n').filter((z) => !new RegExp(`^4\\.${m}(\\.|\\s)`).test(z) && !new RegExp(`Modul ${m}\\b`).test(z)).join('\n');
const ohneZeile = (id) => VOLL.split('\n').filter((z) => !z.startsWith('4.' + id + ' ')).join('\n');
const KRIT = (m) => P.KRITERIEN.filter((k) => k.m === m).map((k) => k.id);

// ---------- 1. Import (ohne Oberfläche) ----------
{
  const r = I.lies(VOLL, P);
  ok('[Import] vollständiges Gutachten: alle 48 Bewertungen der Bereiche 1–4 und 6 gelesen, keine fehlt', r.gefunden.length === 48 && r.fehlend.length === 0, [r.gefunden.length, r.fehlend]);
  ok('[Import] vollständiges Gutachten: Bereich 5 gelesen und passt zu den gewichteten Punkten des Gutachtens', (r.m5Gefunden || []).join() === '5.1' && !(r.m5Unklar || []).length && r.angaben[5] && r.angaben[5].gewichtet === 5);
  const g = P.rechne({ alter: 82, stufen: r.stufen, m5: r.m5, inkontinenz: r.inkontinenz || {} });
  ok('[Import] vollständiges Gutachten: 45 Punkte, Pflegegrad 2 (§ 15 SGB XI, Anlage 2)', g && Math.abs(g.gesamt - 45) < 1e-9 && g.pg === 2, g && [g.gesamt, g.pg]);
  for (const m of [1, 2, 3, 4, 6]) {
    const x = I.lies(ohneBereich(m), P);
    ok(`[Import] ohne Bereich ${m}: alle ${KRIT(m).length} Bewertungen des Bereichs als fehlend gemeldet, die anderen gelesen`, KRIT(m).every((id) => x.fehlend.includes(id)) && x.fehlend.length === KRIT(m).length, x.fehlend);
  }
  const x5 = I.lies(ohneBereich(5), P);
  ok('[Import] ohne Bereich 5: keine Angaben zu Bereich 5 (wird von der App erfragt)', !(x5.m5Gefunden || []).length && !(x5.angaben && x5.angaben[5]) && x5.gefunden.length === 48, [x5.m5Gefunden, x5.angaben && x5.angaben[5]]);
}

// ---------- 2. Oberfläche ----------
function app(html) {
  const errors = [], mem = { 'lotse.ack': '1' };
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
  async function zurStart() { klick(d.querySelector('#appnav button[data-ansicht="start"]')); await warte(); klick($('goBriefe')); await warte(); }
  // Gutachten einlesen (Kachel Pflegekasse, Text einfügen, „Ja“), dann „Werte stimmen“
  async function gutachten(text) {
    if ($('v-briefe').hidden) await zurStart();
    if ($('briefKacheln').hidden) { klick($('briefZurueck')); await warte(); }
    if ($('v-briefe').hidden || $('briefKacheln').hidden) await zurStart();
    klick($('brief-pk')); await warte();
    klick($('elPaste')); $('elText').value = text; klick($('elLesen')); await warte(10);
    klick($('elJa')); await warte(10);
    klick($('pf-erk-ok')); await warte(20);
    return $('pf-erg');
  }
  return { w, d, $, klick, gutachten, errors };
}
const gesperrt = (erg) => !erg.querySelector('.big') && !/von 100 Punkten|fehlen [\d,]+ Punkte|Was für Pflegegrad/.test(erg.textContent);

(async () => {
  for (const [name, opt] of [['SoLo Start', { variante: 'solo', umfang: 'start' }], ['SoLo Pflege & Rente', { variante: 'pflege' }]]) {
    const a = app(render(opt).html); await warte(60);
    const T = (s) => `[${name}] ${s}`;
    let erg = await a.gutachten(VOLL);
    ok(T('vollständiges Gutachten: Ergebnis Pflegegrad 2 mit 45 von 100 Punkten, keine Sperre, keine Abweichung zum Gutachten'), !!erg.querySelector('.big') && /Pflegegrad 2/.test(erg.querySelector('.big').textContent) && /· 45 von 100 Punkten/.test(erg.textContent) && !/Die Zahlen sind verschieden/.test(erg.textContent) && !erg.querySelector('.pf-luecke, .pf-m5-offen'), erg.textContent.slice(0, 300));
    for (const m of [1, 2, 3, 4, 6]) {
      erg = await a.gutachten(ohneBereich(m));
      const l = erg.querySelector('.pf-luecke');
      ok(T(`ohne Bereich ${m}: Ergebnis gesperrt, Hinweis nennt Bereich ${m} und ${KRIT(m).length} fehlende Bewertungen`), gesperrt(erg) && !!l && new RegExp(`Bereich ${m}: ${P.MODUL[m].kurz}`).test(l.textContent) && new RegExp(`Nicht gelesene Bewertungen: ${KRIT(m).length}\\.`).test(l.textContent), erg.textContent.slice(0, 300));
      ok(T(`ohne Bereich ${m}: fehlende Felder markiert`), KRIT(m).every((id) => a.$('pf-' + id).classList.contains('pp-fehlt')));
      // Einzelne Bewertung fehlt (erstes Kriterium des Bereichs)
      const id = KRIT(m)[0];
      erg = await a.gutachten(ohneZeile(id));
      ok(T(`ohne Bewertung ${id}: Ergebnis gesperrt, ${id} wird genannt`), gesperrt(erg) && !!erg.querySelector('.pf-luecke') && erg.querySelector('.pf-luecke').textContent.includes(id), erg.textContent.slice(0, 300));
      // Nachgetragen: Ergebnis kommt (die Sperre ist kein Dauerzustand)
      a.$('pf-' + id).value = '0'; a.$('pf-' + id).dispatchEvent(new a.w.Event('change', { bubbles: true })); await warte(10);
      ok(T(`ohne Bewertung ${id}: nach dem Eintragen Ergebnis da`), !!a.$('pf-erg').querySelector('.big'), a.$('pf-erg').textContent.slice(0, 200));
    }
    erg = await a.gutachten(ohneBereich(5));
    ok(T('ohne Bereich 5: Ergebnis gesperrt, Hinweis „keine Angaben zum Bereich 5“ mit Bestätigung'), gesperrt(erg) && !!erg.querySelector('.pf-m5-offen') && /keine Angaben zum Bereich 5/.test(erg.textContent) && !!a.$('pf-m5-ok'), erg.textContent.slice(0, 300));
    a.klick(a.$('pf-m5-ok')); await warte(20);
    ok(T('ohne Bereich 5: erst nach ausdrücklichem „Bereich 5 stimmt jetzt“ ein Ergebnis'), !!a.$('pf-erg').querySelector('.big'));
    // Mehrere Bereiche fehlen: alle werden genannt
    erg = await a.gutachten(ohneBereich(1).split('\n').filter((z) => !/^4\.6(\.|\s)|Modul 6\b/.test(z)).join('\n'));
    ok(T('ohne Bereiche 1 und 6: beide genannt, gesperrt'), gesperrt(erg) && /Bereich 1:/.test(erg.textContent) && /Bereich 6:/.test(erg.textContent));
    ok(T('ohne Skriptfehler'), !a.errors.length, a.errors);
  }
  console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `[gutachten-vollstaendig] Fehlender Bereich sperrt das Ergebnis: alle ${n} Prüfungen bestanden`);
  process.exit(f ? 1 : 0);
})();
