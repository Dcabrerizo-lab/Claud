// Kleine Listen aus der Übergabe (25.12.2026), je Fehlerart mit Gegenprobe:
// [kl-frist] Frist aus einem Brief: Datum berichtigt und noch einmal gemerkt → nur die neue Frist; Briefdatum bleibt nach gespeichertem Ankunftstag änderbar ·
// [kl-fremd] vorhandene Frist eines anderen Briefs oder selbst eingetragene wird dabei nie ersetzt ·
// [kl-aufr] Aufrechnung beim Sozialamt: Grenze 30 % der Regelbedarfsstufe 1 je Person (§ 26 Abs. 2 SGB XII), nicht der eigenen Stufe ·
// [kl-konto] „Miete inkl. Strom“ mit Hinweis; Paar mit gleicher Einkommensart: einzelne Zeile zur Person mit dem näheren Betrag ·
// [kl-jung] Kind ab 18 „in Ausbildung“, danach „niemand in Ausbildung“: Kindergeld nicht „wahrscheinlich“
// Aufruf: UMFANG=start node scripts/build.js && node test/test-kleine-listen-2.js
'use strict';
const fs = require('fs'), path = require('path');
const K = require('./kette-hilfe.js'), Konto = require('../src/kontoauszug.js'), BL = require('../erweiterungen/brief-lesen.js'), R = require('../src/rules.js');
const { ck, ende } = K.pruefer('kl');
const lies = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const SPR = ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa', 'fa-AF', 'ps', 'so'];

// ---------- [kl-aufr] ----------
{
  const RB = R.RULES.regelbedarf, eu = (x) => x.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const brief = (kopf, rb, a) => { const g = rb + 500; return BL.lies(`${kopf}\nSehr geehrte Frau Muster,\nRegelbedarf ${eu(rb)} EUR\nUnterkunft und Heizung 500,00 EUR\nGesamtbedarf ${eu(g)} EUR\nAufrechnung ${eu(a)} EUR\nAuszahlung ${eu(g - a)} EUR`, null); };
  const sa = (rb, a) => brief('Stadt Musterstadt\nSozialamt\nDatum: 01.12.2026\nBescheid über Grundsicherung im Alter und bei Erwerbsminderung (SGB XII)', rb, a);
  const jc = (rb, a) => brief('Jobcenter Musterstadt\nDatum: 01.12.2026\nBescheid über Grundsicherungsgeld (SGB II)', rb, a);
  const st1 = RB.alleinstehend, st2 = RB.partner, mitte = Math.round(0.3 * (st1 + st2) / 2 * 100) / 100; // zwischen 30 % der Stufe 2 und der Stufe 1
  const x = sa(st2, mitte);
  ck('[kl-aufr] Sozialamt, Stufe 2: Aufrechnung bis 30 % der Stufe 1 ist nicht „mehr als üblich“', x.art === 'sa' && x.aufrechnung === mitte && !x.aufrHoch, [x.aufrechnung, x.aufrHoch]);
  const y = sa(st2, Math.ceil(0.3 * st1) + 1);
  const paar = sa(2 * st2, Math.floor(0.6 * st1 * 100) / 100), paarHoch = sa(2 * st2, Math.ceil(0.6 * st1) + 1), kind = sa(2 * st2 + RB.kind, Math.floor(0.6 * st1 * 100) / 100 + 20);
  ck('[kl-aufr] Sozialamt, Paar: bis 2 × 30 % der Stufe 1 nicht „mehr als üblich“, darüber schon', paar.aufrechnung > 0 && !paar.aufrHoch && paarHoch.aufrHoch > 0 && paarHoch.aufrechnung == null, [paar.aufrechnung, paar.aufrHoch, paarHoch.aufrHoch]);
  ck('[kl-aufr] Sozialamt, Paar mit Kind (Zahl der Personen unklar): kein „mehr als üblich“', kind.aufrechnung > 0 && !kind.aufrHoch, [kind.aufrechnung, kind.aufrHoch]);
  ck('[kl-aufr] Gegenprobe: über 30 % der Stufe 1 bleibt „mehr als üblich“', y.aufrechnung == null && y.aufrHoch > 0, [y.aufrechnung, y.aufrHoch]);
  const z = jc(st2, mitte);
  ck('[kl-aufr] Gegenprobe Jobcenter: 30 % des eigenen Regelbedarfs (§ 43 Abs. 2 SGB II)', z.art === 'jc' && z.aufrechnung == null && z.aufrHoch === mitte, [z.aufrechnung, z.aufrHoch]);
}
// ---------- [kl-konto] ----------
{
  const L = (t) => Konto.lesen(t, {}).vorschlaege;
  for (const t of ['Miete Dezember inkl. Strom Huber', 'Miete inkl Strom Dezember', 'Miete + Strom Dezember 2026', 'Miete und Strom', 'Miete inkl. Nebenkosten und Strom', 'Miete einschl. Strom', 'Strom und Miete Dezember', 'Miete (inkl. Strom)', 'Miete, Strom, Internet']) { const v = L(`02.12.2026 ${t} -650,00`)[0]; ck('[kl-konto] Hinweis auf Strom: ' + t, v.art === 'miete' && v.hinweise.includes('mieteStrom'), v); }
  for (const t of ['Miete Dezember Huber', 'Miete Dezember ohne Strom', 'Miete Stromstr. 5 Dezember', 'Miete Dezember Stromberg GmbH', 'Miete und Stromberg', 'Miete inkl. Heizstrom', 'Miete inkl. Allgemeinstrom', 'Stromberg und Miete']) { const v = L(`02.12.2026 ${t} -650,00`)[0]; ck('[kl-konto] Gegenprobe, kein Hinweis: ' + t, v.art === 'miete' && !v.hinweise.includes('mieteStrom'), v); }
  ck('[kl-konto] „Miete inkl. Strom Dezember“ nennt den Monat', !L('02.12.2026 Miete inkl. Strom Dezember -650,00')[0].hinweise.includes('einMonat'));
  ck('[kl-konto] Gegenprobe: „2 Wo.“ fragt weiter nach dem Monat', L('02.12.2026 Miete inkl. Strom Dezember 2 Wo. -650,00')[0].hinweise.includes('einMonat'));
}
// ---------- [kl-jung] Regeln ----------
{
  const V = { adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 1, brutto: 2000, netto: 1500, miete: 700, mietstufe: '3', vermoegen: 1000, gebJahr: 1980, ausbildung: '', bezug: {} };
  const e = (x) => { const o = R.evaluate(Object.assign({}, V, x)); return (id) => o.results.find((r) => r.id === id); }, jung = (r) => r.tx.some((t) => t[0] === 'kindergeld.jungOffen');
  let k = e({ ausbildungNein: true })('kindergeld'); ck('[kl-jung] nur Kind ab 18, „niemand in Ausbildung“ → möglich, mit Bitte zu prüfen', k.level === 'vielleicht' && jung(k), k);
  for (const x of [{}, { ausbildung: 'kind', ausbildungNein: true }, { ausbildung: 'kindBetrieb' }]) { k = e(x)('kindergeld'); ck('[kl-jung] Gegenprobe: bleibt wahrscheinlich ' + JSON.stringify(x), k.level === 'ja' && !jung(k), k); }
  k = e({ young: 0, kids: 1, ausbildungNein: true })('kindergeld'); ck('[kl-jung] Gegenprobe: Kind unter 18 → wahrscheinlich ohne Hinweis', k.level === 'ja' && !jung(k), k);
  const f = e({ kids: 1, ausbildungNein: true }); ck('[kl-jung] Kind unter 18 und Kind ab 18 → Kindergeld wahrscheinlich, mit Hinweis', f('kindergeld').level === 'ja' && jung(f('kindergeld')));
  const warum = (r) => r.tx.some((t) => t[0] === 'kiz.jungOffen');
  ck('[kl-jung] Kinderzuschlag dann nur möglich, mit Begründung', e({ kids: 1 })('kiz').level === 'ja' && f('kiz').level === 'vielleicht' && warum(f('kiz')), f('kiz'));
  // Bildung und Teilhabe hängt am Kinderzuschlag: Wird sie dadurch nur möglich, steht auch dort, warum
  let ab = 0; for (const adults of [1, 2]) for (const kids of [1, 2]) for (const netto of [900, 1500, 1900, 2200, 2600, 3000]) for (const miete of [500, 800, 1200]) {
    const x = { adults, kids, netto, brutto: Math.round(netto * 1.35), miete }, v = e(x), n = e(Object.assign({ ausbildungNein: true }, x));
    for (const id of ['kiz', 'but']) { const abgestuft = v(id).level === 'ja' && n(id).level !== 'ja'; if (abgestuft) ab++; if (abgestuft && !(n(id).level === 'vielleicht' && warum(n(id))) || warum(v(id))) ck(`[kl-jung] ${id} abgestuft → mit Begründung ${JSON.stringify(x)}`, false, n(id)); }
  }
  ck('[kl-jung] Abstufungen kommen vor und sind alle begründet (Kinderzuschlag, Bildung und Teilhabe)', ab > 5, ab);
  for (const l of SPR) { const z = JSON.parse(lies(`src/lang/${l}.json`)), n = (s) => s.replace(/\s/g, ' '); ck(`[kl-jung] ${l}: Text nennt die Frage wie im Check`, n(z['t.kindergeld.jungOffen']).includes(n(z['ausb.label'])) && z['t.kindergeld.jungOffen'].includes(z['ausb.0']) && n(z['t.kiz.jungOffen']).includes(n(z['ausb.label'])) && z['t.kiz.jungOffen'].includes(z['ausb.0']), [z['t.kindergeld.jungOffen'], z['t.kiz.jungOffen']]); }
}

(async () => {
  const DE = JSON.parse(lies('src/lang/fristen/de.json'));
  const heute = new Date(), iso = (n) => { const d = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() + n, 12); return d.toISOString().slice(0, 10); }, de = (i) => i.split('-').reverse().join('.'); // testguete: ok alle Tage relativ zu heute, Abstände größer als jede Wochenend- und Feiertagsverschiebung
  // ---------- [kl-frist] „Frist merken“ zweimal im selben Kasten ----------
  {
    const mem = { 'lotse.ack': '1' }, s = K.seite(mem, { fassung: 'start' }); await K.warte(250);
    const F = s.w.FristenOrdner, liste = () => JSON.parse(mem['lotse.fristliste'] || '{"e":[]}').e;
    for (const [name, text, neu] of [
      ['fester Tag', `Jobcenter Musterstadt\nDatum: ${de(iso(-3))}\nBitte reichen Sie die Unterlagen bis zum ${de(iso(20))} ein.`, iso(24)],
      ['Dauer', `Jobcenter Musterstadt\nDatum: ${de(iso(-12))}\nBitte reichen Sie die Unterlagen innerhalb von zwei Wochen ein.`, iso(-1)]]) {
      const vor = liste().length, box = F.briefKnopf(text, 'mit', 'jc'); s.d.body.appendChild(box);
      const b = box.querySelector('.fri-merken-btn'), i = box.querySelector('input[type=date]');
      b.click(); await K.warte(40); const alt = liste();
      ck(`[kl-frist] ${name}: Vorbedingung, eine Frist gemerkt`, alt.length === vor + 1, alt);
      i.value = neu; b.click(); await K.warte(40); const n = liste();
      ck(`[kl-frist] ${name}: Datum berichtigt, noch einmal gemerkt → nur die neue Frist`, n.length === vor + 1 && n[0].id !== alt[0].id && n[0].bis !== alt[0].bis, n);
      ck(`[kl-frist] ${name}: Meldung sagt, dass die alte ersetzt ist`, box.textContent.includes(DE['fri.ersetzt']), box.textContent.slice(0, 300));
      const zur = box.querySelector('.msg button'); if (zur) zur.click(); await K.warte(40);
      ck(`[kl-frist] ${name}: „Rückgängig“ holt die alte Frist zurück`, !!zur && liste().length === vor + 1 && liste().some((x) => x.id === alt[0].id), liste());
      box.remove();
    }
    const vor = liste().length;
    for (const t of [30, 40]) { const b = F.briefKnopf(`Jobcenter Musterstadt\nDatum: ${de(iso(-3))}\nBitte reichen Sie die Unterlagen bis zum ${de(iso(t))} ein.`, 'mit', 'jc'); s.d.body.appendChild(b); b.querySelector('.fri-merken-btn').click(); await K.warte(40); }
    ck('[kl-frist] Gegenprobe: zwei verschiedene Briefe → beide Fristen bleiben', liste().length === vor + 2, liste());
    ck('[kl-frist] keine Skriptfehler', !s.errors.length, s.errors.slice(0, 2)); s.w.close();
  }
  // ---------- [kl-fremd] „steht schon in Mein Ordner“: Die vorhandene Frist gehört einem anderen Brief oder ist selbst eingetragen, nie ersetzen ----------
  for (const [name, vorher] of [
    ['zweiter Brief, gleicher Tag', (F, s) => { const b = F.briefKnopf(`Jobcenter Musterstadt\nDatum: ${de(iso(-3))}\nBitte reichen Sie die Unterlagen bis zum ${de(iso(20))} ein.`, 'mit', 'jc'); s.d.body.appendChild(b); b.querySelector('.fri-merken-btn').click(); }],
    ['selbst eingetragene gleiche Frist', (F) => { F.hinzu({ art: 'mit', stelle: 'jc', basis: { fest: iso(20) }, quelle: 'hand' }); }]]) {
    const mem = { 'lotse.ack': '1' }, s = K.seite(mem, { fassung: 'start' }); await K.warte(250);
    const F = s.w.FristenOrdner, liste = () => JSON.parse(mem['lotse.fristliste'] || '{"e":[]}').e;
    vorher(F, s); await K.warte(40); const erste = liste();
    const box = F.briefKnopf(`Jobcenter Musterstadt\nDatum: ${de(iso(-3))}\nBitte reichen Sie den Mietvertrag bis zum ${de(iso(20))} ein.`, 'mit', 'jc'); s.d.body.appendChild(box);
    const b = box.querySelector('.fri-merken-btn'), i = box.querySelector('input[type=date]'), hat = () => liste().some((x) => x.id === erste[0].id && x.bis === erste[0].bis);
    b.click(); await K.warte(40); ck(`[kl-fremd] ${name}: Vorbedingung „steht schon“`, erste.length === 1 && liste().length === 1, liste());
    i.value = iso(24); b.click(); await K.warte(40);
    ck(`[kl-fremd] ${name}: Datum hier berichtigt → die vorhandene Frist bleibt, die neue kommt dazu`, liste().length === 2 && hat() && !box.textContent.includes(DE['fri.ersetzt']), liste());
    i.value = iso(28); b.click(); await K.warte(40);
    ck(`[kl-fremd] ${name}: noch einmal berichtigt → nur die eigene wird ersetzt`, liste().length === 2 && hat() && box.textContent.includes(DE['fri.ersetzt']), liste());
    box.querySelector('.msg button').click(); await K.warte(40); i.value = iso(32); b.click(); await K.warte(40);
    ck(`[kl-fremd] ${name}: nach „Rückgängig“ ersetzt die nächste die zurückgeholte`, liste().length === 2 && hat(), liste());
    s.w.close();
  }
  // ---------- [kl-frist] Briefdatum nach gespeichertem Ankunftstag ----------
  {
    const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start' }); await K.warte(250);
    s.w.FristenOrdner.hinzu({ art: 'wid', stelle: 'jc', basis: { datum: iso(-19) }, quelle: 'bescheid' });
    s.w.__solo.unterseite('ordner', 'fristen'); await K.warte(150);
    const art = () => s.d.querySelector('#friListe article.fri-e'), ende1 = () => art().querySelector('.fri-bis').textContent;
    const auf = async () => { [...art().querySelectorAll('button')].find((x) => /Datum ändern/.test(x.textContent)).click(); await K.warte(30); const f = art().querySelector('form'); return [f, ...f.querySelectorAll('input')]; };
    const nurBrief = ende1(); let [f, d, z] = await auf(); z.value = iso(-1); K.submit(s, f); await K.warte(60); const mitZ = ende1();
    ck('[kl-frist] Vorbedingung: späte Ankunft verlängert die Frist', mitZ !== nurBrief, [nurBrief, mitZ]);
    [f, d, z] = await auf();
    ck('[kl-frist] nach gespeichertem Ankunftstag: beide Tage im Formular, vorausgefüllt', !!z && d.value === iso(-19) && z.value === iso(-1), [d && d.value, z && z.value]);
    if (z) {
      d.value = iso(-17); K.submit(s, f); await K.warte(60); ck('[kl-frist] Briefdatum geändert, Ankunft gilt weiter → Ende gleich', ende1() === mitZ, ende1());
      [f, d, z] = await auf(); ck('[kl-frist] neues Briefdatum ist gespeichert', d.value === iso(-17) && z.value === iso(-1), [d.value, z.value]);
      z.value = ''; d.value = iso(-19); K.submit(s, f); await K.warte(60); ck('[kl-frist] Ankunftstag geleert → wieder ab Briefdatum', ende1() === nurBrief, [nurBrief, ende1()]);
    }
    ck('[kl-frist] keine Skriptfehler (Datum ändern)', !s.errors.length, s.errors.slice(0, 2)); s.w.close();
  }
  // ---------- [kl-konto] Paar, einzelne Zeile ----------
  {
    const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start' }); await K.warte(250);
    const e = s.d.createElement('script'); e.textContent = lies('src/kontoauszug.js') + ';window.Kontoauszug = Kontoauszug;'; s.d.body.appendChild(e);
    const pers = async (state, text) => {
      s.w.Kontoauszug.init({ t: (k) => k, lang: () => 'de', einfach: () => false, state: () => state, vorgang: () => 'x', uebernehmen: () => {} });
      s.w.Kontoauszug.oeffnen(); await K.warte(20); s.$('kaTextBtn').click(); s.$('kaText').value = text; s.$('kaSuchen').click(); await K.warte(20);
      const p = [...s.d.querySelectorAll('#ka [data-ka-person]')].map((x) => x.value).join(), an = [...s.d.querySelectorAll('#ka [data-ka-an]')].some((x) => x.checked); s.w.Kontoauszug.zuruecksetzen(); return p + (an ? ' Haken' : '');
    };
    const P = { adults: 2, ek1Art: 'lohn', ek1Netto: 1800, ek2Art: 'lohn', ek2Netto: 900 };
    ck('[kl-konto] beide mit Lohn, Auszug von Person 2 → Person 2, ohne Haken', await pers(P, '30.12.2026 Y AG Lohn Dezember +910,00') === '2');
    ck('[kl-konto] Gegenprobe: Auszug von Person 1 → Person 1', await pers(P, '30.12.2026 X GmbH Lohn Dezember +1.790,00') === '1');
    ck('[kl-konto] Gegenprobe: gleicher Betrag bei beiden → fragen', await pers(Object.assign({}, P, { ek2Netto: 1800 }), '30.12.2026 X GmbH Lohn Dezember +1.800,00') === '0');
    ck('[kl-konto] Gegenprobe: Betrag von Person 2 fehlt im Check → nichts geraten', await pers(Object.assign({}, P, { ek2Netto: '' }), '30.12.2026 Y AG Lohn Dezember +910,00') === '0');
    ck('[kl-konto] Betrag liegt zwischen beiden → fragen', await pers(P, '30.12.2026 X GmbH Lohn Dezember +1.340,00') === '0');
    const Z = Object.assign({}, P, { ek1bArt: 'lohn', ek1bBetrag: 556, ek2Netto: 620 });
    ck('[kl-konto] Zweitjob von Person 1 zählt beim Vergleich mit', await pers(Z, '30.12.2026 Mini GmbH Lohn Dezember +556,00') === '1');
    ck('[kl-konto] Zweitjob und Lohn von Person 2 fast gleich → fragen', await pers(Object.assign({}, Z, { ek2Netto: 570 }), '30.12.2026 Mini GmbH Lohn Dezember +563,00') === '0');
    // Noch keine Person: Haken gesperrt mit Erklärung, nach der Wahl frei; übernommen wird bei der gewählten Person
    let raus = null; s.w.Kontoauszug.init({ t: (k) => k, lang: () => 'de', einfach: () => false, state: () => P, vorgang: () => 'x', uebernehmen: (w) => { raus = w; } });
    s.w.Kontoauszug.oeffnen(); await K.warte(20); s.$('kaTextBtn').click(); s.$('kaText').value = '30.12.2026 X GmbH Lohn Dezember +1.340,00'; s.$('kaSuchen').click(); await K.warte(20);
    const cb = () => s.d.querySelector('#ka [data-ka-an]');
    ck('[kl-konto] ohne Person: Haken gesperrt, Hinweis da', cb().disabled && s.$('ka').textContent.includes(Konto.UI.personFrage[0]));
    const ps = s.d.querySelector('#ka [data-ka-person]'); ps.value = '2'; ps.dispatchEvent(new s.w.Event('change')); await K.warte(10);
    ck('[kl-konto] Person gewählt: Haken frei, noch nicht gesetzt, Hinweis weg', !cb().disabled && !cb().checked && !s.$('ka').textContent.includes(Konto.UI.personFrage[0]));
    cb().click(); s.$('kaOk').click(); await K.warte(20); ck('[kl-konto] Übernahme bei der gewählten Person', !!raus && raus.ek2Netto === 1340 && !('ek1Netto' in raus), raus);
    ck('[kl-konto] keine Skriptfehler', !s.errors.length, s.errors.slice(0, 2)); s.w.close();
  }
  // ---------- [kl-jung] ganze Kette im Check „Schritt für Schritt“, danach App neu geöffnet ----------
  {
    const S = JSON.parse(lies('src/lang/schritte/de.json')), H = JSON.parse(lies('src/lang/de.json')), mem = { 'lotse.ack': '1' };
    let s = K.seite(mem, { fassung: 'start' }); await K.warte(250); s.w.location.hash = '#leistungen'; await K.warte(150);
    const frage = () => (s.$('sfFrage') || {}).textContent || '', karte = () => { const c = [...s.d.querySelectorAll('#cards .card')].find((x) => /^\s*Kindergeld/.test(x.textContent)); return c ? c.textContent : ''; };
    const vorn = H['t.kindergeld.jungOffen'].slice(0, 60);
    for (let i = 0; i < 60 && frage() && !s.$('app').classList.contains('sf-erg'); i++) {
      const box = s.$('schritte'), q = frage(), wahl = [...box.querySelectorAll('[data-i]')];
      if (q === S['sf.q.young']) { s.$('sfPlus').click(); s.$('sfWeiter').click(); }
      else if (q === S['sf.q.lage']) { [...box.querySelectorAll('[data-k]')].filter((x) => /Ausbildung|Weitere Erwachsene/.test(x.textContent)).forEach((x) => x.click()); s.$('sfWeiter').click(); }
      else if (s.$('sfSkip')) s.$('sfSkip').click();
      else if (wahl.length) (wahl.find((x) => x.textContent.trim() === 'Nein') || wahl[0]).click();
      else (s.$('sfNichts') || s.$('sfWeiter')).click();
      for (let j = 0; j < 60 && frage() === q; j++) await K.warte(10);
    }
    const st = s.w.__solo.state(); ck('[kl-jung] Vorbedingung: Kind ab 18 gezählt, „Nein“ gewählt, Ergebnis da', st.young === 1 && st.ausbildung === '' && s.$('app').classList.contains('sf-erg'), [st.young, st.ausbildung, frage()]);
    ck('[kl-jung] Ergebnis: Karte Kindergeld bittet, beide Angaben zu prüfen', karte().includes(vorn), karte().slice(0, 200));
    ck('[kl-jung] keine Skriptfehler', !s.errors.length, s.errors.slice(0, 2)); await K.warte(1200); s.w.close();
    s = K.seite(mem, { fassung: 'start' }); await K.warte(500); s.w.location.hash = '#leistungen'; await K.warte(150);
    ck('[kl-jung] nach dem Neuöffnen gilt das „Nein“ noch', s.w.__solo.state().young === 1 && s.w.__solo.state().ausbildungNein === true, s.w.__solo.state().ausbildungNein); s.w.close();
  }
  ende();
})().catch((e) => { console.log('FAIL [kl] Abbruch: ' + (e && e.stack)); process.exit(1); });
