// Leistungs-Check Frage für Frage: Postleitzahl und nachgeholte Fragen (Liefer-Test 28.12.2026)
//  - [plz-ort-bleibt] Postleitzahl unverändert bestätigt: Ort, eigene Mietenstufe und „Stimmt der Ort?“ bleiben, der Ort ist markiert. Andere Postleitzahl: Ort und Mietenstufe der alten sind weg
//    und werden neu gefragt (in beiden Wegen, sonst rechnete das Wohngeld mit der Stufe des alten Orts).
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
  await klick('#sfZurueck'); while (pos() !== 'plz') await klick('#sfZurueck'); await klick('#sfWeiter');
  ck('[plz-ort-bleibt] zurück und vor: derselbe Ort ist markiert', pos() === 'plzPick' && st().plzPick === ort && orte().filter((b) => b.getAttribute('aria-pressed') === 'true').length === 1 && orte()[1].getAttribute('aria-pressed') === 'true', [pos(), st().plzPick]);
  await setze({ plz: '91054', plzPick: ort, mietstufe: stufe }, 'uebersicht', alleJa); await klick('[data-aendern="plz"]'); await klick('#sfWeiter');
  ck('[plz-ort-bleibt] „ändern“ unverändert bestätigt: Ort und Stufe bleiben, keine Frage nach der Mietenstufe', st().plzPick === ort && st().mietstufe === stufe && pos() === 'uebersicht', [pos(), st().plzPick, st().mietstufe]);
  await setze({ plz: '90402', plzOrt: 'nein', mietstufe: '3' }, 'plz', alleJa); await klick('#sfWeiter'); ck('[plz-ort-bleibt] eigene Mietenstufe („Ort stimmt nicht“) bleibt bei gleicher Postleitzahl', st().mietstufe === '3' && st().plzOrt === 'nein', [st().mietstufe, st().plzOrt]);
  // Gegenprobe: andere Postleitzahl
  await setze({ plz: '90402', mietstufe: '5', plzOrt: 'ja' }, 'uebersicht', alleJa); await klick('[data-aendern="plz"]'); s.$('sfIn').value = '91054'; await klick('#sfWeiter');
  ck('[plz-ort-bleibt] andere Postleitzahl mit mehreren Orten: alte Mietenstufe weg, SoLo fragt den Ort', pos() === 'plzPick' && !st().mietstufe && !orte().some((b) => b.getAttribute('aria-pressed') === 'true'), [pos(), st().mietstufe]);
  await setze({ plz: '91054', plzPick: ort, mietstufe: stufe }, 'uebersicht', alleJa); await klick('[data-aendern="plz"]'); s.$('sfIn').value = '90402'; await klick('#sfWeiter'); ck('[plz-ort-bleibt] andere Postleitzahl mit einem Ort: Stufe des neuen Orts', st().mietstufe === '5' && st().plzPick !== ort, [st().mietstufe, st().plzPick]);
  S.setzeWeg('alles', false); s.w.__solo.set(Object.assign({}, BASIS, { plz: '90402', mietstufe: '5' })); K.tippe(s, 'plz', '91054'); await K.warte(300); ck('[plz-ort-bleibt] Alles auf einer Seite: alte Mietenstufe weg', st().plz === '91054' && !st().mietstufe && s.$('mietstufe').value === '', [st().plz, st().mietstufe]);
  s.$('plzPick').value = ort; K.fire(s, s.$('plzPick'), 'change'); K.tippe(s, 'plz', '91054'); await K.warte(300); ck('[plz-ort-bleibt] Alles auf einer Seite: gleiche Postleitzahl behält den Ort', st().plzPick === ort && st().mietstufe === stufe, [st().plzPick, st().mietstufe]);
  // ---------- nachgeholte Fragen, Zufall ----------
  let z = 20261228; const rnd = (n) => { z = lcg(z); return Math.floor(z / 2147483648 * n); }; let nachgeholt = 0, kinder12 = 0; S.setzeWeg('schritt', false);
  for (let i = 0; i < 60; i++) {
    s.w.__solo.set({ bezug: {} }); S.laden({ pos: 'adults', ja: [] }); await K.warte(4); const gesehen = [], idx = (id) => S.stand && alleJa.indexOf(id); let vor = '', schritte = 0;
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
  }
  ck('[nachgefragt] Zufallshaushalte erreichen den Fall (sonst prüft der Test nichts)', nachgeholt > 0, { nachgeholt, kinder12 }); console.log('Nachgeholte Fragen: ' + nachgeholt + ', davon „12 Jahre oder älter“: ' + kinder12);
  ck('keine Skriptfehler', !s.errors.length, s.errors); ende();
})().catch((e) => { console.log('FAIL [check-rueckwege] Abbruch: ' + (e && e.stack)); process.exit(1); });
