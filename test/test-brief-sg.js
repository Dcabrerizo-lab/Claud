// „Ich habe einen Brief bekommen“: Punkte der Verkaufsprüfung (03.12.2026), gebaute App im Speicher (SoLo und SoLo Pflege & Rente) in JSDOM.
// 1. Frist erst nach Bestätigung des Briefdatums (Bescheid, Pflegebescheid; Dauer-Frist in „Frist merken“ nur mit geprüftem Datum im Feld).
// 2. Hinweis § 39 SGB II (Widerspruch hält Aufhebung/Minderung nicht auf) in 13 Sprachen, Einfach und Sie; in der App nach der Bestätigung.
// 4. Pflegebescheid: „Frist merken“.
// 6. Erklärungen zu Anhörung, Mitwirkung, Einladung, Kindergeld (bp.erkl.*) in 13 Sprachen, Einfach, Sie; gleich wie BriefLesen.ERKLAERUNG.
// 7. SoLo Pflege & Rente: „Brief prüfen“ ohne Du-Anrede (Standard und Einfache Sprache), Wörterbuch src/lang/sie/brief/brief.json vollständig.
// Hinweis „So geht es weiter“ unter den Schreiben (bp.abgeben.*) übersetzt.
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const { webcrypto } = require('crypto');
const { render } = require('../scripts/build.js');
const S = require('../tools/sie-schluessel.js');
const BL = require('../erweiterungen/brief-lesen.js');
const briefe = require('./erweiterungen/muster/briefe-pruefung.js');

const ROOT = path.join(__dirname, '..');
const LANGS = ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'];
const SIE_LANGS = ['de', 'einfach', 'tr', 'ru', 'uk', 'pl', 'ro', 'fr'];
const lies = (...p) => JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'lang', ...p), 'utf8'));
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 400) : ''); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));
const ph = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join();
const zahlen = (s) => (String(s).replace(/\{\w+\}/g, '').match(/\d+(?:[.,]\d+)*/g) || []).sort().join();

// ---------- Texte (statisch) ----------
const Z = Object.fromEntries(LANGS.map((l) => [l, lies('zusatz', l + '.json')]));
const EZ = lies('einfach', 'zusatz.json');
const SIE = Object.fromEntries(SIE_LANGS.map((l) => [l, lies('sie', l + '.json')]));
const W = lies('einfach', 'brief', 'brief.json').texte;
// 2. § 39 SGB II
for (const k of ['bp.ua.jc.aufhebung', 'bp.ua.jc.minderung']) {
  for (const l of LANGS) ok(`[brief-sg] P2: ${k} ${l}: vorhanden mit § 39 SGB II`, typeof Z[l][k] === 'string' && /§ 39 SGB II/.test(Z[l][k]), Z[l][k]);
  ok(`[brief-sg] P2: ${k} Einfach: mit § 39 SGB II`, /§ 39 SGB II/.test(EZ[k]), EZ[k]);
  ok(`[brief-sg] P2: ${k} Sie (Deutsch, Einfach): mit § 39 SGB II, ohne Du`, ['de', 'einfach'].every((l) => /§ 39 SGB II/.test(SIE[l][k]) && !S.hatDu(SIE[l][k])));
}
// 6. Erklärungen
for (const art of ['anh', 'mit', 'termin', 'kg']) {
  const k = 'bp.erkl.' + art;
  ok(`[brief-sg] P6: ${k}: Deutsch gleich BriefLesen.ERKLAERUNG`, Z.de[k] === BL.ERKLAERUNG[art]);
  ok(`[brief-sg] P6: ${k}: Einfach gleich Wörterbuch Brief`, EZ[k] === W[BL.ERKLAERUNG[art]]);
  for (const l of LANGS) {
    ok(`[brief-sg] P6: ${k} ${l}: übersetzt, Platzhalter und Zahlen wie im Deutschen`, typeof Z[l][k] === 'string' && (l === 'de' || Z[l][k] !== Z.de[k]) && zahlen(Z[l][k]) === zahlen(Z.de[k]), Z[l][k]);
  }
  for (const l of SIE_LANGS) ok(`[brief-sg] P6: ${k} Sie ${l}: vorhanden, Zahlen gleich`, typeof SIE[l][k] === 'string' && zahlen(SIE[l][k]) === zahlen(l === 'einfach' ? EZ[k] : Z[l][k]), SIE[l][k]);
  ok(`[brief-sg] P6: ${k} Sie Deutsch/Einfach ohne Du`, !S.hatDu(SIE.de[k]) && !S.hatDu(SIE.einfach[k]));
}
// Persisch, Dari, Paschtu: höflich (keine Du-Formen تو / ته)
for (const l of ['fa', 'fa-AF', 'ps']) {
  for (const k of ['bp.erkl.anh', 'bp.erkl.mit', 'bp.erkl.termin', 'bp.erkl.kg', 'bp.abgeben.amt']) {
    ok(`[brief-sg] P6: ${k} ${l}: höfliche Anrede`, l === 'ps' ? /(ئ|یاست)(\s|[.،؛)]|$)/.test(Z[l][k]) && !/(^|\s)ته\s+(باید|کولای|غواړې|لرې)/.test(Z[l][k]) : !/(^|\s)(تو|ات را)(\s|$)/.test(Z[l][k]), Z[l][k]);
  }
}
for (const k of ['bp.abgeben.amt', 'bp.abgeben.vermieter', 'bp.abgeben.beratung']) {
  for (const l of LANGS) ok(`[brief-sg] Pabgeben: ${k} ${l}: vorhanden`, typeof Z[l][k] === 'string' && Z[l][k].length > 20);
  ok(`[brief-sg] Pabgeben: ${k}: Einfach und Sie`, typeof EZ[k] === 'string' && !S.hatDu(SIE.de[k]) && !S.hatDu(SIE.einfach[k]));
}
// 7. Wörterbuch der Sie-Ebene für „Brief prüfen“
const SB = lies('sie', 'brief', 'brief.json').texte;
const erkl = new Set(Object.values(BL.ERKLAERUNG));
const duTexte = [];
for (const [k, v] of Object.entries(W)) { if (erkl.has(k)) continue; if (S.hatDu(k)) duTexte.push(k); if (v !== '=' && S.hatDu(v)) duTexte.push(v); }
const fehlt = duTexte.filter((x) => !(x in SB));
ok('[brief-sg] P7: Jeder Du-Text aus „Brief prüfen“ (Standard und Einfach) hat eine Sie-Fassung', fehlt.length === 0, fehlt.slice(0, 5));
ok('[brief-sg] P7: Keine Sie-Einträge für Texte, die es nicht gibt', Object.keys(SB).every((k) => duTexte.includes(k)), Object.keys(SB).filter((k) => !duTexte.includes(k)).slice(0, 5));
for (const [k, v] of Object.entries(SB)) {
  ok('[brief-sg] P7: Sie-Fassung ohne Du: ' + k.slice(0, 50), typeof v === 'string' && !S.hatDu(v), v);
  ok('[brief-sg] P7: Sie-Fassung mit gleichen Platzhaltern und Zahlen: ' + k.slice(0, 50), ph(k) === ph(v) && zahlen(k) === zahlen(v), [k, v]);
}

// ---------- App (JSDOM) ----------
const solo = render({ variante: 'solo' }), pflege = render({ variante: 'pflege' });
ok('[brief-sg] P7: Sie-Wörterbuch nur in SoLo Pflege & Rente', /const BRIEF_SIE = null;/.test(solo.html) && !/const BRIEF_SIE = null;/.test(pflege.html) && /const BRIEF_SIE = JSON\.parse/.test(pflege.html));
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
  // Brief einlesen wie ein Nutzer: Brief-Seite, ggf. Kachel, Text einfügen, „Ja“
  async function brief(text, kachel) {
    if ($('v-briefe').hidden) { klick(d.querySelector('#appnav button[data-ansicht="start"]')); await warte(); klick($('goBriefe')); await warte(); }
    if ($('briefKacheln').hidden) { klick($('briefZurueck')); await warte(); } // offene Kachel schließen: zurück zur Absender-Auswahl
    if ($('v-briefe').hidden) { klick(d.querySelector('#appnav button[data-ansicht="start"]')); await warte(); klick($('goBriefe')); await warte(); }
    if (kachel && $('brief-' + kachel)) klick($('brief-' + kachel));
    await warte();
    klick($('elPaste')); $('elText').value = text; klick($('elLesen')); await warte(10);
    klick($('elJa')); await warte(10);
  }
  const sichtbar = (el) => el && !el.closest('[hidden]');
  return { w, d, $, klick, brief, errors, mem, sichtbar };
}
const B = (nr) => briefe.find((b) => b.id.startsWith(nr + ' ')).text;
// Bescheide mit Widerspruchsfrist: Briefdatum relativ zu heute (3 Tage vorher), sonst ist die Frist nach dem 05.01.2027 abgelaufen und die App
// zeigt kein „Widerspruch bis …“ mehr (test/erweiterungen/muster/daten-relativ.js)
const R = require('./erweiterungen/muster/daten-relativ.js');
const Bfrisch = (nr) => { const b = briefe.find((x) => x.id.startsWith(nr + ' ')); return b.text.replace(b.soll.datum.split('-').reverse().join('.'), R.D.BRIEFDATUM); };
const datumOk = async (a) => { for (let i = 0; i < 4; i++) { await warte(10); a.d.querySelectorAll('.pp-datum-ok').forEach((x) => { if (a.sichtbar(x) && x.isConnected) a.klick(x); }); } await warte(10); };

(async () => {
  await warte(30);
  // 1. + 2. JC-Aufhebungsbescheid: vor der Bestätigung weder Frist noch Hinweis; danach „Widerspruch bis“ und § 39 SGB II
  {
    const a = app(solo.html, { 'lotse.ack': '1' }); await warte(50);
    ok('App lädt ohne Skriptfehler', !a.errors.length, a.errors);
    await a.brief(Bfrisch('20'), 'jc');
    const box = a.$('bs-fristbox');
    // Seit 13.12.2026 (Vertriebsreife-Prüfung): Bei der Rückforderung steht der Hinweis § 39 SGB II mit dem Betrag schon oben (rfAnsicht), nicht unter der Frist
    ok('[brief-sg] P1: Vor der Bestätigung des Briefdatums: Frage „Stimmt es?“, keine Frist, kein „Frist merken“, § 39-Hinweis nur oben', box && box.querySelector('.pp-datum-frage') && !box.querySelector('.frist-wann') && !box.querySelector('.fri-merken') && !box.querySelector('.pp-frist-aus .pp-ua'), box && box.textContent.slice(0, 300));
    await datumOk(a);
    ok('[brief-sg] P1: Nach der Bestätigung: „Widerspruch bis …“', /Widerspruch bis \d\d\.\d\d\.\d{4}/.test(box.textContent), box.textContent.slice(0, 200));
    const ua = box.querySelector('.pp-ua');
    ok('[brief-sg] P2: Aufhebung: Hinweis „Widerspruch hält die Aufhebung nicht auf (§ 39 SGB II)“', ua && ua.dataset.ua === 'aufhebung' && /§ 39 SGB II/.test(ua.textContent), ua && ua.textContent);
    // [T-reife-rueckforderung] Rückforderungsbescheid: Überschrift, Betrag, Hinweis und Frist ganz oben; Rechner aufklappbar (Vertriebsreife-Prüfung 13.12.2026)
    {
      const sec = a.$('p-bescheid'), karte = sec.querySelector('.card'), h2 = karte.querySelector('h2'), form = a.$('bs-form'), kn = a.$('bs-rf-rechner');
      const zu = (el) => a.w.getComputedStyle(el).display === 'none';
      ok('[T-reife-rueckforderung] Überschrift „Aufhebung oder Rückforderung“ statt „Bescheid Grundsicherungsgeld prüfen“', h2.getAttribute('data-t') === 'bp.rf.h' && h2.textContent === Z.de['bp.rf.h'], h2.textContent);
      ok('[T-reife-rueckforderung] Frist-Kasten direkt unter der Überschrift (vor Scan-Satz und Einlesen)', h2.nextElementSibling === box);
      const bt = box.querySelector('.pp-rf-betrag');
      ok('[T-reife-rueckforderung] Rückforderungsbetrag ganz oben im Kasten', bt && /1\.240,00\s€/.test(bt.textContent) && box.firstElementChild === a.$('bs-rf'), bt && bt.textContent);
      ok('[T-reife-rueckforderung] Hinweis (Beratung) oben, genau einmal', a.$('bs-rf').querySelector('.pp-ua') && box.querySelectorAll('.pp-ua').length === 1);
      ok('[T-reife-rueckforderung] Frist „Widerspruch bis“ im selben Kasten, Fristlogik unverändert', /Widerspruch bis \d\d\.\d\d\.\d{4}/.test(box.querySelector('.pp-frist-aus').textContent));
      ok('[T-reife-rueckforderung] Rechner eingeklappt, Knopf „Bewilligte Beträge nachrechnen“', sec.classList.contains('pp-rf') && zu(form) && kn && kn.getAttribute('aria-expanded') === 'false' && kn.textContent === Z.de['bp.rf.rechner']);
      a.klick(kn); await warte();
      ok('[T-reife-rueckforderung] Knopf klappt den Rechner auf', !zu(form) && kn.getAttribute('aria-expanded') === 'true');
      ok('[T-reife-rueckforderung] Widerspruch vorbereiten bleibt sichtbar', !!a.$('bs-wid-mach') && !zu(a.$('bs-wid-mach').closest('.card')));
      // Art „Einladung“ gewählt: keine Rückforderungsansicht, Überschrift der Einladung; zurück zu „Bescheid“: wieder Rückforderung
      const art = (v) => { const r = a.d.querySelector('input[name="bs-briefart"][value="' + v + '"]'); r.checked = true; r.dispatchEvent(new a.w.Event('change', { bubbles: true })); };
      art('termin'); await warte();
      ok('[T-reife-rueckforderung] Art „Einladung“: Überschrift der Einladung, keine Rückforderung oben', h2.getAttribute('data-t') === 'bp.art.termin.h' && !sec.classList.contains('pp-rf') && !a.$('bs-rf'), h2.textContent);
      art('bescheid'); await warte();
      ok('[T-reife-rueckforderung] zurück zu „Bescheid“: Rückforderung wieder oben', h2.getAttribute('data-t') === 'bp.rf.h' && sec.classList.contains('pp-rf') && h2.nextElementSibling === box && !!a.$('bs-rf'), h2.textContent);
      // Normaler Bescheid danach: alte Ansicht zurück
      await a.brief(Bfrisch('20').replace(/Aufhebungs- und Erstattungsbescheid\n/, 'Bescheid\n').replace(/wird für die Zeit[^\n]*\n/, 'wird bewilligt.\n').replace(/Die zu Unrecht[^\n]*\n/, '').replace(/Bitte überweisen[^\n]*\n/, ''), 'jc');
      ok('[T-reife-rueckforderung] anderer Bescheid danach: Überschrift und Rechner wie gewohnt', !sec.classList.contains('pp-rf') && h2.getAttribute('data-t') === 'bp.jc.h' && !a.$('bs-rf') && !a.$('bs-rf-rechner') && !zu(form), [sec.className, h2.textContent]);
    }
    await a.brief(Bfrisch('20'), 'jc'); await datumOk(a);
    // Minderung in Einfacher Sprache
    a.klick(a.$('einfacheSpracheBtn')); await warte(150);
    await a.brief(Bfrisch('21'), 'jc'); await datumOk(a);
    const ua2 = a.$('bs-fristbox').querySelector('.pp-ua');
    ok('[brief-sg] P2: Minderung, Einfache Sprache: Hinweis mit § 39 SGB II', ua2 && ua2.textContent === EZ['bp.ua.jc.minderung'], ua2 ? ua2.textContent : a.$('bs-fristbox').textContent.slice(0, 400));
    // 6. Anhörung, Mitwirkung, Einladung in Einfacher Sprache über den Text-Schlüssel
    for (const [nr, art] of [['14', 'anh'], ['16', 'mit'], ['23', 'termin']]) {
      await a.brief(B(nr), 'ab');
      const p = a.d.querySelector('#elErg .el-erkl p[data-t]');
      ok(`[brief-sg] P6: ${art}: Erklärung über bp.erkl.${art} (Einfache Sprache)`, p && p.getAttribute('data-t') === 'bp.erkl.' + art && p.textContent === EZ['bp.erkl.' + art], p && p.textContent.slice(0, 120));
    }
    // 1. Mitwirkung mit Dauer („innerhalb von zwei Wochen“): Briefdatum zum Prüfen im Feld
    a.klick(a.$('einfacheSpracheBtn')); await warte(150);
    await a.brief('Jobcenter Musterstadt\nDatum: 01.12.2026\nAufforderung zur Mitwirkung\nBitte reichen Sie die Unterlagen innerhalb von zwei Wochen ab Datum dieses Schreibens ein.\n§§ 60, 66 SGB I', 'ab');
    const fd = a.d.querySelector('#elErg input.fri-datum');
    ok('[brief-sg] P1: Dauer-Frist ab Briefdatum: Datum steht zum Prüfen im Feld „Frist merken“, keine fertige Frist vorher', fd && fd.value === '2026-12-01' && !/15\.12\.2026/.test(a.$('elErg').textContent), a.$('elErg').textContent.slice(0, 300));
    // 4. Pflegebescheid: Frist erst nach Bestätigung, dann „Frist merken“
    await a.brief(Bfrisch('19'), 'pk');
    const erg = a.$('elErg');
    ok('[brief-sg] P4: Pflegebescheid: vor der Bestätigung kein „Frist merken“', erg.querySelector('.pp-mf') && !erg.querySelector('.fri-merken') && erg.querySelector('.pp-datum-frage'), erg.textContent.slice(0, 300));
    await datumOk(a);
    const mk = erg.querySelector('.fri-merken-btn');
    ok('[brief-sg] P4: Pflegebescheid: nach der Bestätigung „Widerspruch bis …“ und Knopf „Frist merken“', mk && /Widerspruch bis/.test(erg.textContent), erg.textContent.slice(0, 300));
    a.klick(mk); await warte(5);
    const liste = JSON.parse(a.mem['lotse.fristliste'] || '{"e":[]}').e;
    ok('[brief-sg] P4: Pflegebescheid: gemerkt als Widerspruch an die Pflegekasse', liste.some((e) => e.art === 'wid' && e.stelle === 'pk'), liste);
    // „So geht es weiter“ unter dem Schreiben: Text-Schlüssel
    a.klick(a.$('briefZurueck')); a.klick(a.$('brief-sa')); a.klick(a.$('elSelbst')); await warte(); a.klick(a.$('ga-beispiel')); await warte(); a.klick(a.$('ga-wid-mach')); await warte(10);
    const hw = a.d.querySelector('#p-gsa .schreiben-hinweis[data-t="bp.abgeben.amt"]');
    ok('[brief-sg] Pabgeben: Hinweis unter dem Widerspruch über bp.abgeben.amt', hw && hw.getAttribute('data-t') === 'bp.abgeben.amt' && hw.textContent === Z.de['bp.abgeben.amt'], hw && hw.textContent);
  }
  // 6. Andere Sprache: Erklärung übersetzt
  {
    const a = app(solo.html, { 'lotse.ack': '1', 'lotse-lang': 'en' }); await warte(80);
    await a.brief(B('14'), 'ab'); await warte(20);
    const p = a.d.querySelector('#elErg .el-erkl p[data-t]');
    ok('[brief-sg] P6: Englisch: Erklärung zur Anhörung auf Englisch', p && p.textContent === Z.en['bp.erkl.anh'], p && p.textContent.slice(0, 120));
  }
  // 7. SoLo Pflege & Rente: kein Du in „Brief prüfen“ (alle Musterbriefe, Beispiele, Standard und Einfache Sprache)
  const AUSNAHME = [/„Bitte setz dich“/]; // Beispielsatz an die gepflegte Person, keine Anrede des Nutzers
  for (const einfach of [false, true]) {
    const a = app(pflege.html, { 'lotse.ack': '1' }); await warte(50);
    if (einfach) { a.klick(a.$('einfacheSpracheBtn')); await warte(150); }
    const du = new Map(), alleT = new Set();
    const sammle = (wo) => {
      const tw = a.d.createTreeWalker(a.$('v-briefe'), 4);
      for (let t = tw.nextNode(); t; t = tw.nextNode()) {
        const el = t.parentElement; if (el.closest('textarea, script, style, [hidden], option')) continue;
        const s = t.nodeValue.replace(/\s+/g, ' ').trim();
        if (s) alleT.add(s);
        if (s && S.hatDu(s) && !AUSNAHME.some((re) => re.test(s)) && !du.has(s)) du.set(s, wo);
      }
    };
    for (const b of briefe) {
      await a.brief(b.text, b.kachel && b.kachel !== 'ab' ? b.kachel : null); sammle(b.id);
      await datumOk(a); a.d.querySelectorAll('.pp-erk-ok, [id$="-erk-ok"]').forEach((x) => a.klick(x)); await warte(5); sammle(b.id + ' bestätigt');
    }
    for (const [k, bsp, mach] of [['sa', 'ga-beispiel', 'ga-wid-mach'], ['wg', 'wg-beispiel', 'wg-wid-mach'], ['vm', 'nk-beispiel', 'nk-mach'], ['pk', 'pf-beispiel', 'pf-wid-mach']]) {
      a.klick(a.$('goBriefe')); if (a.$('briefKacheln').hidden && a.sichtbar(a.$('briefZurueck'))) a.klick(a.$('briefZurueck'));
      a.klick(a.$('brief-' + k)); a.klick(a.$('elSelbst')); await warte(); a.klick(a.$(bsp)); await warte(10); sammle('Beispiel ' + k);
      if (a.$(mach)) { a.klick(a.$(mach)); await warte(10); sammle('Beispiel ' + k + ' Schreiben'); }
    }
    ok(`[brief-sg] P7: SoLo Pflege & Rente${einfach ? ', Einfache Sprache' : ''}: Durchlauf hat die Prüfungen erreicht (über 400 Texte, Sie-Fassungen sichtbar)`, alleT.size > 400 && [...alleT].some((x) => /Ihre Einschätzung|Tragen Sie|Kennen Sie/.test(x)), alleT.size);
    ok(`[brief-sg] P7: SoLo Pflege & Rente${einfach ? ', Einfache Sprache' : ''}: „Brief prüfen“ ohne Du-Anrede`, du.size === 0, [...du].slice(0, 6));
    ok(`[brief-sg] P7: SoLo Pflege & Rente${einfach ? ', Einfache Sprache' : ''}: ohne Skriptfehler`, !a.errors.length, a.errors);
  }
  // Gegenprobe: SoLo duzt weiter
  {
    const a = app(solo.html, { 'lotse.ack': '1' }); await warte(50);
    a.klick(a.$('goBriefe')); a.klick(a.$('brief-wg')); a.klick(a.$('elSelbst')); await warte();
    ok('[brief-sg] P7: SoLo bleibt beim Du', /Das steht in deinem Bescheid/.test(a.$('p-wg').textContent));
  }
  console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `[brief-sg] Brief prüfen (Verkaufsprüfung): alle ${n} Prüfungen bestanden`);
  process.exit(f ? 1 : 0);
})();
