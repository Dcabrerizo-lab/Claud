// Leistungs-Check Frage für Frage: Postleitzahl und nachgeholte Fragen (Liefer-Test 28.12.2026)
//  - [plz-ort-bleibt] Postleitzahl unverändert bestätigt: Ort, eigene Mietenstufe und „Stimmt der Ort?“ bleiben, der Ort ist markiert. Andere Postleitzahl: Ort und Mietenstufe der alten sind weg
//    und werden neu gefragt (in beiden Wegen, sonst rechnete das Wohngeld mit der Stufe des alten Orts).
//  - [zurueck-verlauf] „Zurück“ führt aus jeder Lage bis zur ersten Frage, keine Frage kommt dabei zweimal; danach geht es wieder vor bis zum Ergebnis (Prüfer-Fund 28.12.2026: lief im Kreis).
//  - [nachgefragt] Wird eine frühere Frage erst durch eine spätere Antwort wichtig, führt „Zurück“ zu der Frage, von der man kam, und danach kommt keine schon beantwortete noch einmal. Zufallshaushalte.
// Aufruf (nach node scripts/build.js): node test/test-check-rueckwege.js
'use strict';
const K = require('./kette-hilfe.js'), { lcg } = require('./zufall.js');
const { ck, ende } = K.pruefer('check-rueckwege');
const BASIS = { adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 1500, ek1Netto: 1150, miete: 600, vermoegen: 1000, gebJahr: 1985, bezug: {} };
(async () => {
  const s = K.seite({ 'lotse.ack': '1', 'lotse.checkWeg': 'schritt' }, { fassung: 'start' }); await K.bis(() => s.w.__solo && s.w.__solo.set && s.w.Schritte); await K.warte(100); K.nav(s, 'start'); s.$('goLeistungen').click(); await K.warte(30);
  const S = s.w.Schritte, st = () => s.w.__solo.state(), pos = () => S.pos(), klick = async (q) => { const e = typeof q === 'string' ? s.d.querySelector('#schritte ' + q) : q; if (!e) throw new Error('fehlt: ' + q + ' bei ' + pos()); e.click(); await K.warte(4); };
  const setze = async (x, p, ja) => { s.w.__solo.set(Object.assign({}, BASIS, x)); S.laden({ pos: p, ja }); await K.warte(10); };
  const alleJa = S.FRAGEN.flatMap((f) => (f.id === 'kinderMehr' ? ['kurzLage', 'kinder12'] : [f.id])), orte = () => [...s.d.querySelectorAll('#schritte .es-wahl .es-btn')];
  // ---------- Postleitzahl mit mehreren Orten ----------
  await setze({}, 'plz', alleJa.filter((x) => !/^plz|mietstufe/.test(x))); s.$('sfIn').value = '91054'; await klick('#sfWeiter'); ck('[plz-ort-bleibt] Vorbedingung: 91054 fragt nach dem Ort', pos() === 'plzPick' && orte().length > 1, pos());
  await klick(orte()[1]); const ort = st().plzPick, stufe = st().mietstufe; ck('[plz-ort-bleibt] Ort und Mietenstufe gewählt', !!ort && !!stufe, [ort, stufe]);
  await klick('#sfZurueck'); for (let k = 0; k < 9 && pos() !== 'plz'; k++) await klick('#sfZurueck'); await klick('#sfWeiter');
  ck('[plz-ort-bleibt] zurück und vor: derselbe Ort ist markiert', pos() === 'plzPick' && st().plzPick === ort && orte().filter((b) => b.getAttribute('aria-pressed') === 'true').length === 1 && orte()[1].getAttribute('aria-pressed') === 'true', [pos(), st().plzPick]);
  await setze({ plz: '91054', plzPick: ort, mietstufe: stufe }, 'uebersicht', alleJa); await klick('[data-aendern="plz"]'); await klick('#sfWeiter');
  ck('[plz-ort-bleibt] „ändern“ unverändert bestätigt: Ort und Stufe bleiben, keine Frage nach der Mietenstufe', st().plzPick === ort && st().mietstufe === stufe && pos() === 'uebersicht', [pos(), st().plzPick, st().mietstufe]);
  await setze({ plz: '90402', plzOrt: 'nein', mietstufe: '3' }, 'plz', alleJa); await klick('#sfWeiter'); ck('[plz-ort-bleibt] eigene Mietenstufe („Ort stimmt nicht“) bleibt bei gleicher Postleitzahl', st().mietstufe === '3' && st().plzOrt === 'nein', [st().mietstufe, st().plzOrt]);
  // Gegenprobe: andere Postleitzahl
  await setze({ plz: '90402', mietstufe: '5', plzOrt: 'ja' }, 'uebersicht', alleJa); await klick('[data-aendern="plz"]'); s.$('sfIn').value = '91054'; await klick('#sfWeiter');
  ck('[plz-ort-bleibt] andere Postleitzahl mit mehreren Orten: alte Mietenstufe weg, SoLo fragt den Ort', pos() === 'plzPick' && !st().mietstufe && !orte().some((b) => b.getAttribute('aria-pressed') === 'true'), [pos(), st().mietstufe]);
  await setze({ plz: '91054', plzPick: ort, mietstufe: stufe }, 'uebersicht', alleJa); await klick('[data-aendern="plz"]'); s.$('sfIn').value = '90402'; await klick('#sfWeiter'); ck('[plz-ort-bleibt] andere Postleitzahl mit einem Ort: Stufe des neuen Orts', st().mietstufe === '5' && st().plzPick !== ort, [st().mietstufe, st().plzPick]);
  S.setzeWeg('alles', false); s.w.__solo.set(Object.assign({}, BASIS, { plz: '90402', mietstufe: '5' })); K.tippe(s, 'plz', '91054'); await K.warte(300); ck('[plz-ort-bleibt] Alles auf einer Seite: alte Mietenstufe weg', st().plz === '91054' && !st().mietstufe && s.$('mietstufe').value === '', [st().plz, st().mietstufe]);
  // Unbekannt, unvollständig, leer: Stufe des alten Orts darf nicht weiterrechnen (Prüfer-Fund 28.12.2026)
  for (const p of ['99999', '01000', '9040', '']) {
    s.w.__solo.set(Object.assign({}, BASIS, { adults: 2, kids: 2, ek1Brutto: 2400, ek1Netto: 1800, miete: 1100, plz: '90402', mietstufe: '5', bundesland: 'BY' })); await K.warte(20); const betrag = () => { const b = s.d.querySelector('#c-wohngeld .h2-b'); return b ? b.textContent : ''; }, vorher = betrag(); K.tippe(s, 'plz', p); await K.warte(300);
    s.w.__solo.set(Object.assign({}, st(), { plz: p })); const nachher = betrag(); const frisch = Object.assign({}, st(), { plz: p, mietstufe: '', plzPick: '', plzOrt: '' }); s.w.__solo.set(frisch); await K.warte(20);
    ck('[plz-ort-bleibt] Alles auf einer Seite, dann „' + p + '“: keine alte Stufe, Betrag wie ohne Ort', !!vorher && !st().mietstufe && s.$('mietstufe').value === '' && nachher === betrag(), [vorher, nachher, betrag(), st().mietstufe]);
  }
  s.w.__solo.set(Object.assign({}, BASIS, { plz: '91054' })); await K.warte(20);
  s.$('plzPick').value = ort; K.fire(s, s.$('plzPick'), 'change'); K.tippe(s, 'plz', '91054'); await K.warte(300); ck('[plz-ort-bleibt] Alles auf einer Seite: gleiche Postleitzahl behält den Ort', st().plzPick === ort && st().mietstufe === stufe, [st().plzPick, st().mietstufe]);
  // ---------- nachgeholte Fragen, Zufall ----------
  let z = 20261228; const rnd = (n) => { z = lcg(z); return Math.floor(z / 2147483648 * n); }; let nachgeholt = 0, kinder12 = 0, mitNachgeholt = 0;
  // „Zurück“ bis zur ersten Frage: keine Frage zweimal
  const zurueckBisAnfang = async () => { const weg = [pos()]; let zweimal = ''; for (let k = 0; k < 120 && s.d.querySelector('#schritte #sfZurueck'); k++) { await klick('#sfZurueck'); if (weg.includes(pos())) { zweimal = pos(); break; } weg.push(pos()); } return { weg, zweimal, ok: !zweimal && pos() === 'adults' }; };
  S.setzeWeg('schritt', false);
  for (let i = 0; i < 8; i++) {
    s.w.__solo.set({ bezug: {} }); S.laden({ pos: 'adults', ja: [] }); await K.warte(4); const gesehen = [], idx = (id) => S.stand && alleJa.indexOf(id); let vor = '', schritte = 0; const nVor = nachgeholt;
    while (pos() !== 'ergebnis' && pos() !== 'uebersicht' && schritte++ < 70) {
      const p = pos();
      if (gesehen.includes(p)) { ck('[nachgefragt] keine beantwortete Frage kommt noch einmal', false, { i, p, vor, gesehen }); break; }
      if (vor && idx(p) < idx(vor)) { nachgeholt++; if (p === 'kinder12') kinder12++; await klick('#sfZurueck'); if (pos() !== vor) { ck('[nachgefragt] „Zurück“ führt zur vorigen Frage', false, { i, von: p, ist: pos(), soll: vor }); break; } await klick('#sfWeiter'); if (pos() !== p) { ck('[nachgefragt] und wieder vor zur nachgeholten Frage', false, { i, ist: pos(), soll: p }); break; } }
      gesehen.push(p); vor = p; const w = orte().filter((b) => b.id !== 'sfNichts'), e = s.d.querySelector('#schritte #sfIn');
      if (e) { e.value = p === 'plz' ? '90402' : p === 'gebJahr' ? String(1950 + rnd(50)) : String([0, 300, 700, 1200][rnd(4)]); await klick('#sfWeiter'); if (pos() === p) await klick('#sfWeiter'); }
      else if (s.d.querySelector('#schritte #sfPlus')) { for (let k = rnd(3); k > 0; k--) await klick('#sfPlus'); await klick('#sfWeiter'); }
      else if (s.d.querySelector('#schritte .es-mehr')) { for (const b of w) if (rnd(5) === 0) { b.click(); await K.warte(2); } await klick('#sfWeiter'); }
      else { await klick(w[rnd(w.length)]); if (pos() === p && s.d.querySelector('#schritte #sfWeiter')) await klick('#sfWeiter'); }
    }
    // Haushalt mit nachgeholter Frage: Hier lief „Zurück“ vom Ergebnis aus im Kreis (bezug, vermoegen, uvgWechsel, kinder12, bezug …)
    if (nachgeholt > nVor) { mitNachgeholt++; const z0 = await zurueckBisAnfang(); if (!z0.ok) ck('[zurueck-verlauf] nach einer nachgeholten Frage: bis zur ersten Frage, keine zweimal', false, { i, zweimal: z0.zweimal, ende: pos(), weg: z0.weg.slice(0, 12) }); }
  }
  // „Zurück“ aus jeder Lage: am Ende und mittendrin
  let laeufe = 0, laengster = 0;
  const beantworte = async (p) => { const e = s.d.querySelector('#schritte #sfIn'), w = orte().filter((b) => b.id !== 'sfNichts'); if (e) { if (!e.value) e.value = p === 'plz' ? ['90402', '91054', '99999'][rnd(3)] : p === 'gebJahr' ? String(1950 + rnd(50)) : String([0, 300, 700, 1200][rnd(4)]); await klick('#sfWeiter'); if (pos() === p) await klick('#sfWeiter'); } else if (s.d.querySelector('#schritte #sfPlus')) { if (rnd(2)) await klick('#sfPlus'); await klick('#sfWeiter'); } else if (s.d.querySelector('#schritte .es-mehr')) { for (const b of w) if (rnd(4) === 0) { b.click(); await K.warte(2); } await klick('#sfWeiter'); } else { await klick(w[rnd(w.length)]); if (pos() === p && s.d.querySelector('#schritte #sfWeiter')) await klick('#sfWeiter'); } };
  const fertig = () => pos() === 'ergebnis' || pos() === 'uebersicht';
  for (let i = 0; i < 14; i++) {
    s.w.__solo.set({ bezug: {} }); S.laden({ pos: 'adults', ja: [] }); await K.warte(4); const halt = i % 2 ? 5 + rnd(25) : 99; for (let k = 0; k < halt && !fertig(); k++) await beantworte(pos());
    if (i % 5 === 4) { const sp = S.stand(); S.laden(sp); await K.warte(4); } // neu geladen: ohne Verlauf
    const { weg, zweimal } = await zurueckBisAnfang();
    laeufe++; laengster = Math.max(laengster, weg.length); if (zweimal || pos() !== 'adults') ck('[zurueck-verlauf] bis zur ersten Frage, keine zweimal', false, { i, zweimal, ende: pos(), weg });
    let k = 0; const vor = []; while (!fertig() && k++ < 90) { vor.push(pos()); await beantworte(pos()); } if (!fertig()) ck('[zurueck-verlauf] danach wieder vor bis zum Ergebnis', false, { i, vor });
  }
  ck('[zurueck-verlauf] ' + laeufe + ' Läufe ohne Kreis (längster Weg zurück sagt, ob genug geprüft wurde)', laengster > 15, laengster);
  // ---------- Zufallslauf über alle Arten von Bewegung, danach nur noch „Zurück“ ----------
  // Regel: docs/SEITEN-AUFBAU.md. „Zurück“ endet immer an der ersten Frage; auf dem Weg keine Seite zweimal und keine Frage übersprungen. Ab der Übersicht zählt es neu (dort beginnt die feste Reihenfolge).
  const uebersichtIds = () => [...s.d.querySelectorAll('#schritte [data-aendern]')].map((b) => b.getAttribute('data-aendern')), ganze = () => pos() === 'uebersicht' && !s.$('app').classList.contains('sf-frage'), ort1 = () => (pos() === 'uebersicht' && !ganze() ? 'abschnitt ' + uebersichtIds().join() : pos());
  const nurZurueck = async () => {
    let weg = [ort1()], liste = null, ueb = 0; const alle = [ort1()];
    for (let k = 0; k < 130; k++) {
      if (ganze()) { if (++ueb > 1) return { was: 'zweimal in der Übersicht', alle }; liste = uebersichtIds().sort((a, b) => alleJa.indexOf(a) - alleJa.indexOf(b)); /* die Übersicht ordnet nach Abschnitten */ weg = ['uebersicht']; }
      if (!s.d.querySelector('#schritte #sfZurueck')) break; await klick('#sfZurueck'); const o = ort1(); alle.push(o); if (o !== 'uebersicht' && weg.includes(o)) return { was: 'Seite zweimal: ' + o, alle }; weg.push(o);
    }
    if (pos() !== 'adults') return { was: 'endet nicht an der ersten Frage', alle };
    const start = alle.find((x) => alleJa.includes(x)); if (!liste) { S.uebersicht(); await K.warte(4); const ja = S.stand().ja; liste = uebersichtIds().filter((x) => ja.includes(x) && alleJa.indexOf(x) <= alleJa.indexOf(start)); S.laden(Object.assign(S.stand(), { pos: 'adults' })); await K.warte(4); } else if (weg.slice(1).reverse().join() !== liste.join()) return { was: 'nach der Übersicht nicht die ganze Reihenfolge', alle, liste };
    const fehlt = liste.filter((x) => !weg.includes(x)); return fehlt.length ? { was: 'übersprungen: ' + fehlt.join(), alle } : null;
  };
  const ARTEN = { weiter: 0, zurueck: 0, browser: 0, aendern: 0, seitenliste: 0, uebersicht: 0, neuladen: 0, fall: 0, angeben: 0 }, KIND = Object.assign({}, BASIS, { kids: 1, kidsAlter: true, plz: '90402', mietstufe: '5', ek1Brutto: 900, ek1Netto: 720 });
  // Feste Reisen des Prüfers zuerst
  const FEST = [['Übersicht, „ändern“, nur Zurück', async () => { S.laden({ pos: 'uebersicht', ja: alleJa }); await K.warte(4); await klick('[data-aendern="miete"]'); ck('[zurueck-verlauf] aus „ändern“ zuerst genau zur Übersicht', (await klick('#sfZurueck'), ganze()), pos()); }],
    ['ganz zurück, Übersicht, dann Zurück', async () => { S.laden({ pos: 'miete', ja: alleJa }); await K.warte(4); for (let k = 0; k < 90 && s.d.querySelector('#schritte #sfZurueck'); k++) await klick('#sfZurueck'); S.uebersicht(); await K.warte(4); }],
    ['Abschnitt aus der Seitenliste bei offener Übersicht', async () => { S.laden({ pos: 'uebersicht', ja: alleJa }); await K.warte(4); S.aendern('miete'); await K.warte(4); ck('[zurueck-verlauf] Vorbedingung: Abschnitt offen', !ganze() && pos() === 'uebersicht'); await klick('#sfZurueck'); ck('[zurueck-verlauf] Abschnitt: „Zurück“ zur Übersicht, von der man kam', ganze()); }],
    ['Abschnitt aus der Seitenliste mitten in den Fragen', async () => { S.laden({ pos: 'miete', ja: alleJa }); await K.warte(4); S.aendern('kids'); await K.warte(4); await klick('#sfZurueck'); ck('[zurueck-verlauf] Abschnitt: „Zurück“ zur Frage, von der man kam', pos() === 'miete', pos()); }],
    ['eigener Abschnitt aus der Seitenliste', async () => { S.laden({ pos: 'miete', ja: alleJa }); await K.warte(4); S.aendern('miete'); await K.warte(4); await klick('#sfZurueck'); ck('[zurueck-verlauf] eigener Abschnitt: „Zurück“ zur Frage', pos() === 'miete', pos()); await klick('#sfWeiter'); ck('[zurueck-verlauf] danach normal weiter, nicht in den Abschnitt', pos() !== 'uebersicht', pos()); }]];
  // „Jetzt angeben“, dazwischen ein Abschnitt aus der Seitenliste: „Zurück“ und „Weiter“ führen wieder zum Ergebnis (Prüfer-Hinweis 28.12.2026)
  for (const umweg of ['kids', 'miete', 'vermoegen']) {
    s.w.__solo.set(KIND); S.laden({ pos: 'ergebnis', ja: alleJa }); await K.warte(4); let fertigGemeldet = 0; S.angeben(['miete'], null, () => { fertigGemeldet++; }); await K.warte(4); S.aendern(umweg); await K.warte(4); const imAbschnitt = pos() === 'uebersicht' && !ganze(); await klick('#sfZurueck'); const wieder = pos(); await klick('#sfWeiter');
    ck('[zurueck-verlauf] „Jetzt angeben“ → Abschnitt ' + umweg + ' → Zurück → Weiter: Ergebnis', imAbschnitt && wieder === 'miete' && pos() === 'ergebnis' && fertigGemeldet === 1, [imAbschnitt, wieder, pos(), fertigGemeldet]); }
  { s.w.__solo.set(KIND); S.laden({ pos: 'ergebnis', ja: alleJa }); await K.warte(4); S.angeben(['miete']); await K.warte(4); S.aendern('kids'); await K.warte(4); S.uebersicht(); await K.warte(4); await klick('[data-aendern="miete"]'); await klick('#sfWeiter'); ck('[zurueck-verlauf] Gegenprobe: danach „ändern“ aus der Übersicht führt zur Übersicht, nicht zum Ergebnis', ganze(), pos()); }
  for (const [was, tun] of FEST) { s.w.__solo.set(KIND); await tun(); const f = await nurZurueck(); ck('[zurueck-verlauf] ' + was, !f, f); }
  s.w.__solo.set(KIND); s.w.__solo.speichern(); await K.warte(30); const faelle = [s.w.__solo.vgListe()[0].id]; s.w.__solo.vgAnlegen('Zweiter'); await K.warte(60); s.w.__solo.set(KIND); s.w.__solo.speichern(); await K.warte(30); faelle.push(s.w.__solo.vgListe().map((v) => v.id).find((x) => x !== faelle[0]));
  // Wirklich neuer Fall über die Oberfläche: __solo.set markiert alles als beantwortet und zeigte einen neuen Fall nie (Prüfer-Hinweis 28.12.2026)
  let neu = 0, neuNachgeholt = 0; const neuerFall = async () => { s.w.__solo.vgAnlegen('Neu ' + (++neu)); await K.warte(30); s.w.__solo.unterseite('leistungen', ''); await K.warte(10); if (pos() !== 'adults' || S.stand().ja.length) ck('[zurueck-verlauf] neuer Fall: erste Frage, nichts beantwortet', false, [pos(), S.stand().ja]); };
  let gelaufen = 0; const LAEUFE = Number(process.argv[2]) || 24;
  for (let i = 0; i < LAEUFE; i++) {
    const frisch = i % 4 === 0; if (frisch) await neuerFall(); else { s.w.__solo.set(KIND); S.laden({ pos: ['miete', 'uebersicht', 'ergebnis'][i % 4 - 1], ja: alleJa }); await K.warte(4); } const spur = [];
    if (frisch) for (let k = 0, vor = ''; k < (i % 8 ? 12 + rnd(40) : 99) && !fertig(); k++) { const p = pos(); if (vor && alleJa.indexOf(p) < alleJa.indexOf(vor)) neuNachgeholt++; vor = p; await beantworte(p); } // mal bis zum Ende, mal unterwegs, dann alle Bewegungen durcheinander
    for (let n = 4 + rnd(9); n > 0; n--) {
      const d = rnd(100), q = s.d.querySelector('#schritte #sfZurueck'); let art = '';
      if (d < 38) { art = 'weiter'; if (pos() === 'ergebnis') continue; if (pos() === 'uebersicht') await klick('#sfErgebnis'); else await beantworte(pos()); }
      else if (d < 52) { if (!q) continue; art = 'zurueck'; await klick(q); }
      else if (d < 57) { if (!q) continue; art = 'browser'; const soll = q.getAttribute('data-zu') || 'uebersicht'; s.w.history.back(); await K.warte(60); if (pos() !== soll && pos() !== 'uebersicht') ck('[zurueck-verlauf] Browser-Zurück wie der Knopf', false, { i, spur, ist: pos(), soll }); }
      else if (d < 70) { const l = uebersichtIds(); if (pos() !== 'uebersicht' || !l.length) { S.uebersicht(); art = 'uebersicht'; await K.warte(4); } else { art = 'aendern'; await klick('[data-aendern="' + l[rnd(l.length)] + '"]'); } }
      else if (d < 82) { art = 'seitenliste'; S.aendern(['kids', 'miete', 'ek1Art', 'vermoegen', 'gebJahr'][rnd(5)]); await K.warte(4); }
      else if (d < 88) { art = 'neuladen'; S.laden(S.stand()); await K.warte(4); }
      else if (d < 93) { art = 'fall'; s.w.__solo.speichern(); await K.warte(10); const andere = faelle.find((x) => x !== s.w.__solo.vgListe().map((v) => v.id)[0]); s.w.__solo.vgOeffnen(andere); await K.warte(40); if (pos() === '') S.laden({ pos: 'miete', ja: alleJa }); await K.warte(4); }
      else { if (pos() !== 'ergebnis') continue; art = 'angeben'; S.angeben(['vermoegen', 'miete']); await K.warte(4); }
      ARTEN[art]++; spur.push(art + ':' + pos());
    }
    gelaufen++; const f = await nurZurueck(); if (f) ck('[zurueck-verlauf] Zufallslauf, dann nur „Zurück“', false, { i, was: f.was, spur, alle: f.alle.slice(0, 40), liste: f.liste });
  }
  ck('[zurueck-verlauf] jede Art von Bewegung kam vor', LAEUFE < 20 || Object.values(ARTEN).every((x) => x > 0), ARTEN); ck('[zurueck-verlauf] wirklich neue Fälle im gemeinsamen Lauf, auch mit nachgeholter Frage', neu >= LAEUFE / 4 && (LAEUFE < 20 || neuNachgeholt > 0), { neu, neuNachgeholt }); console.log('Zufallsläufe: ' + gelaufen + ' ' + JSON.stringify(ARTEN) + ', neue Fälle ' + neu + ', darin nachgeholte Fragen ' + neuNachgeholt);
  // „Jetzt angeben“ für die Postleitzahl fragt den Ort gleich mit
  s.w.__solo.set(Object.assign({}, BASIS, { plz: '90402', mietstufe: '5' })); S.laden({ pos: 'ergebnis', ja: alleJa }); await K.warte(4); S.angeben(['plz']); await K.warte(4); s.$('sfIn').value = '91054'; await klick('#sfWeiter'); ck('[plz-ort-bleibt] „Jetzt angeben“: nach der Postleitzahl kommt die Frage nach dem Ort', pos() === 'plzPick', pos()); await klick(orte()[0]); ck('[plz-ort-bleibt] „Jetzt angeben“: danach zurück zum Ergebnis, Stufe gesetzt', pos() === 'ergebnis' && !!st().mietstufe, [pos(), st().mietstufe]);
  ck('[zurueck-verlauf] mindestens drei Haushalte mit nachgeholter Frage geprüft', mitNachgeholt >= 3, mitNachgeholt);
  ck('[nachgefragt] Zufallshaushalte erreichen den Fall (sonst prüft der Test nichts)', nachgeholt > 0, { nachgeholt, kinder12 }); console.log('Nachgeholte Fragen: ' + nachgeholt + ', davon „12 Jahre oder älter“: ' + kinder12);
  ck('keine Skriptfehler', !s.errors.length, s.errors); ende();
})().catch((e) => { console.log('FAIL [check-rueckwege] Abbruch: ' + (e && e.stack)); process.exit(1); });
