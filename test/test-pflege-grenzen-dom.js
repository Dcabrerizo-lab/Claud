// Fehlerart „Grad-/Grenzangaben bei Kindern bis 18 Monate“ (Fable-Nachprüfung 14.12.2026 zu PR #363, ERNST; gleiche Art wie F1 [pflege-naechster]):
// Skalen und Grenzen-Texte zeigten auch bei Kindern bis 18 Monate „PG 1“ bei 12,5 Punkten und „ab 90 Pflegegrad 5“. Für sie gilt: ab 12,5 Punkten
// Pflegegrad 2 … ab 70 Pflegegrad 5, keine 90er-Marke (§ 15 Abs. 7 SGB XI).
//  [pflege-naechster-ui]  Alle Ausgaben mit Grad-/Grenzangaben in der Oberfläche: Pflege-Einschätzung (Ergebnis: Skala, Grenzen-Text, „Bis Pflegegrad …“)
//                         und Gutachten-Prüfung (Brief → Pflegebescheid: Skala, „So rechnet die Pflegekasse“, Zusammenfassung) für Säuglinge in mehreren
//                         Punktbereichen; Gegenprobe Erwachsene (PG 1 … PG 5, 90er-Marke). Quelltext-Suche: keine feste Beschriftung „PG ${i + 1}“.
// Aufruf: node test/test-pflege-grenzen-dom.js (vorher UMFANG=start node scripts/build.js)
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const P = require('../erweiterungen/pflege.js');
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 500) : ''); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));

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
const marken = (box, sel) => [...box.querySelectorAll(sel)].map((m) => m.textContent.trim() + '@' + m.style.left);
const SOLL = (sae) => P.grenzen(sae).map((x) => `PG ${x.pg}@${x.ab}%`);
// Texte, die bei Säuglingen nie vorkommen dürfen
const VERBOTEN_SAE = [/ab 12,5 Punkten gibt es Pflegegrad 1/i, /ab 90 Pflegegrad 5/, /Bis Pflegegrad 1 fehlen/, /Pflegegrad 1 gibt es ab 12,5/];

(async () => {
  // Quelltext: keine feste Beschriftung der Skala mehr (jede Skala über P.grenzen)
  for (const datei of ['erweiterungen/pflege-assistent.js', 'erweiterungen/vorschau.js']) {
    const q = fs.readFileSync(path.join(__dirname, '..', datei), 'utf8');
    ok(`[pflege-naechster-ui] ${datei}: Skala nur über P.grenzen, keine feste Beschriftung „PG \${i + 1}“`, !/PG \$\{i \+ 1\}/.test(q) && !/GRAD_AB\.forEach/.test(q));
  }
  ok('[pflege-naechster-ui] P.grenzen: Säugling PG 2–5 ab 12,5/27/47,5/70, Erwachsene PG 1–5 mit 90', JSON.stringify(SOLL(true)) === JSON.stringify(['PG 2@12.5%', 'PG 3@27%', 'PG 4@47.5%', 'PG 5@70%'])
    && JSON.stringify(SOLL(false)) === JSON.stringify(['PG 1@12.5%', 'PG 2@27%', 'PG 3@47.5%', 'PG 4@70%', 'PG 5@90%']), [SOLL(true), SOLL(false)]);
  ok('[pflege-naechster-ui] „So rechnet die Pflegekasse“ für Säuglinge ohne Grenzen für Erwachsene', P.soGehts(true).every((t) => !VERBOTEN_SAE.some((re) => re.test(t))) && P.soGehts(true).some((t) => /ab 70 Pflegegrad 5/.test(t)) && P.soGehts(false) === P.SO_GEHTS);

  const datei = path.join(__dirname, '..', 'dist', process.env.SOLO_DATEI || 'solo-start.html');
  if (!fs.existsSync(datei)) { console.log('FEHLER dist fehlt: ' + datei + ' (UMFANG=start node scripts/build.js)'); process.exit(1); }
  const html = fs.readFileSync(datei, 'utf8');

  // ---- Pflege-Einschätzung: Ergebnis direkt anzeigen (wie test-oberflaeche-vr.js) ----
  const A = starte(html); await warte(60);
  const PA = A.w.eval("typeof PflegeAssistent !== 'undefined' ? PflegeAssistent : null");
  ok('[pflege-naechster-ui] Pflege-Einschätzung in der Start-Version vorhanden', !!PA);
  if (PA) {
    const m3 = P.KRITERIEN.filter((k) => k.m === 3).map((k) => k.id);
    // Säugling in verschiedenen Punktbereichen (Modul 3 in Stufen) und Gegenprobe Erwachsene
    const varianten = [0, 1, 2, 3].map((s) => ({ s, stufen: Object.fromEntries(m3.map((id) => [id, s])) }));
    for (const alter of [{ alterJahre: '0', alterMonate: '8', sae: true }, { alterJahre: '78', alterMonate: '', sae: false }]) {
      for (const v of varianten) {
        const box = A.d.createElement('div'); A.d.body.appendChild(box);
        const ant = Object.assign(PA.neu(), { alterJahre: alter.alterJahre, alterMonate: alter.alterMonate, vor: { 3: true }, stufen: v.stufen });
        const r = P.rechne(PA.eingabe(ant, null));
        PA.start(box, { antworten: ant, ergebnis: true });
        const name = `${alter.sae ? 'Kind 8 Monate' : 'Erwachsene'} (Modul 3 Stufe ${v.s}, ${r.gesamt} Punkte, PG ${r.pg})`;
        ok(`[pflege-naechster-ui] Einschätzung ${name}: als Säugling gerechnet = ${alter.sae}`, r.saeugling === alter.sae, r.saeugling);
        ok(`[pflege-naechster-ui] Einschätzung ${name}: Skala beschriftet wie P.grenzen`, JSON.stringify(marken(box, '.pa-mark')) === JSON.stringify(SOLL(alter.sae)), marken(box, '.pa-mark'));
        const t = A.txt(box);
        if (alter.sae) {
          ok(`[pflege-naechster-ui] Einschätzung ${name}: keine Grenzen für Erwachsene, nie „Pflegegrad 1“-Grenze`, !VERBOTEN_SAE.some((re) => re.test(t)), t.slice(0, 600));
          ok(`[pflege-naechster-ui] Einschätzung ${name}: Grenzen-Text für Kinder bis 18 Monate`, /Kinder bis 18 Monate: ab 12,5 Punkten Pflegegrad 2, ab 27 Pflegegrad 3, ab 47,5 Pflegegrad 4, ab 70 Pflegegrad 5\. Das ist eine Stufe höher/.test(t));
        } else {
          ok(`[pflege-naechster-ui] Gegenprobe ${name}: Grenzen-Text für Erwachsene`, /Ab 12,5 Punkten gibt es Pflegegrad 1, ab 27 Pflegegrad 2, ab 47,5 Pflegegrad 3, ab 70 Pflegegrad 4, ab 90 Pflegegrad 5/.test(t) && !/Kinder bis 18 Monate: ab 12,5/.test(t));
        }
        const m = /Bis Pflegegrad (\d) fehlen/.exec(t);
        if (m) ok(`[pflege-naechster-ui] Einschätzung ${name}: „Bis Pflegegrad ${m[1]}“ = gerechneter nächster Grad`, +m[1] === r.naechsterPg && +m[1] > r.pg, [m[1], r.naechsterPg, r.pg]);
        box.remove();
      }
    }
  }
  ok('[pflege-naechster-ui] Einschätzung: keine Skriptfehler', A.errors.length === 0, A.errors);

  // ---- Gutachten-Prüfung (Brief → Pflegebescheid, von Hand) ----
  for (const fall of [{ monate: '8', sae: true }, { monate: '', jahre: '78', sae: false }]) {
    for (const s of [0, 2, 3]) {
      const B = starte(html); await warte(60);
      B.klick(B.$('goBriefe')); B.klick(B.$('brief-pk')); if (B.$('elSelbst')) B.klick(B.$('elSelbst')); await warte(20);
      for (const k of P.KRITERIEN) { const el = B.$('pf-' + k.id); if (el) { el.value = String(k.m === 3 ? s : 0); el.dispatchEvent(new B.w.Event('change', { bubbles: true })); } }
      B.setze('pf-alter', fall.jahre || ''); B.setze('pf-monate', fall.monate); if (fall.sae) B.setze('pf-4K', 'nein'); await warte(10);
      const erg = B.$('pf-erg'), t = B.txt(erg);
      const name = `Gutachten ${fall.sae ? 'Kind 8 Monate' : 'Erwachsene'}, Modul 3 Stufe ${s}`;
      ok(`[pflege-naechster-ui] ${name}: Skala beschriftet wie P.grenzen`, JSON.stringify(marken(erg, '.mark')) === JSON.stringify(SOLL(fall.sae)), marken(erg, '.mark'));
      if (fall.sae) ok(`[pflege-naechster-ui] ${name}: keine Grenzen für Erwachsene (Skala, „So rechnet die Pflegekasse“, Zusammenfassung)`, !VERBOTEN_SAE.some((re) => re.test(t)) && /ab 47,5 Pflegegrad 4 und ab 70 Pflegegrad 5/.test(t), t.slice(0, 800));
      else ok(`[pflege-naechster-ui] Gegenprobe ${name}: Grenzen für Erwachsene`, /ab 70 Pflegegrad 4 und ab 90 Pflegegrad 5/.test(t), t.slice(0, 400));
      ok(`[pflege-naechster-ui] ${name}: keine Skriptfehler`, B.errors.length === 0, B.errors);
    }
  }

  // ---- Sprachdateien: Grenzen-Text für Kinder bis 18 Monate in 13 Sprachen + Einfacher Sprache, Grade 2–5, keine 90 ----
  const LANG = path.join(__dirname, '..', 'src', 'lang');
  const sprachen = fs.readdirSync(path.join(LANG, 'pflege')).filter((x) => x.endsWith('.json'));
  ok('[pflege-naechster-ui] 13 Sprachdateien Pflege', sprachen.length >= 13, sprachen.length);
  for (const d of sprachen) {
    const o = JSON.parse(fs.readFileSync(path.join(LANG, 'pflege', d), 'utf8')), v = o['pfl.ui.erg.grenzenKind'] || '';
    ok(`[pflege-naechster-ui] pflege/${d}: Grenzen-Text Kinder bis 18 Monate (12,5/27/47,5/70; Grad 2–5; keine 90)`, /12[,.]5/.test(v) && /27/.test(v) && /47[,.]5/.test(v) && /70/.test(v) && !/90/.test(v) && /18/.test(v), v);
  }
  const ein = JSON.parse(fs.readFileSync(path.join(LANG, 'einfach', 'pflege', 'pflege.json'), 'utf8'));
  const einT = JSON.stringify(ein).match(/"erg\.grenzenKind":"([^"]*)"/);
  ok('[pflege-naechster-ui] Einfache Sprache: eigener Grenzen-Text, kein Pflegegrad 1, keine 90', einT && /keinen Pflegegrad 1/.test(einT[1]) && /Pflegegrad 2 gibt es ab 12,5/.test(einT[1]) && !/90/.test(einT[1]), einT && einT[1]);

  console.log(f ? `${f} von ${n} Prüfungen fehlgeschlagen [pflege-naechster-ui]` : `Alle ${n} Prüfungen bestanden [pflege-naechster-ui]`);
  process.exit(f ? 1 : 0);
})();
