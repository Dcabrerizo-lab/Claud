// Andere Zahl der Kinder im Check: Die Altersfragen kommen neu, alte Alter bleiben nie stehen [kinderzahl] (Prüfer-Fund M2, 25.12.2026; src/schritte.js alterNeu).
// Fehlerart „Folgeangabe überlebt die Änderung und verfälscht Beträge“. Handy und PC, gebaute App SoLo Start.
// Aufruf: node test/test-kinderzahl.js (vorher UMFANG=start node scripts/build.js)
'use strict';
const K = require('./kette-hilfe.js'), { ck, ende } = K.pruefer('kinderzahl');
const ST = { adults: 1, kids: 2, kidsU6: 1, kids14: 1, kidsAlter: true, young: 0, ek1Art: 'lohn', ek1Brutto: 900, ek1Netto: 750, miete: 620, vermoegen: 0, bezug: {}, plz: '91054', bundesland: 'BY', mietstufe: '3' };
const JA = ['adults', 'kids', 'kidsU6', 'kids14', 'kurzLage', 'gebJahr', 'miete', 'ek1Art', 'vermoegen'], klick = (e) => { if (!e) throw new Error('Knopf fehlt'); e.click(); };
const angaben = (s) => JSON.parse(s.mem['lotse.state']).s;
(async () => {
  for (const breite of [390, 1280]) {
    const T = '[' + breite + '] ', auf = async () => { const s = K.seite({ 'lotse.ack': '1', 'lotse.checkWeg': 'schritt', 'lotse.state': JSON.stringify({ s: ST, p: {}, sf: { pos: 'kids', ja: JA } }) }, { fassung: 'start', breite }); await K.warte(150); klick(s.$('goLeistungen')); await K.bis(() => s.$('sfPlus')); return s; };
    { const s = await auf(); klick(s.$('sfPlus')); klick(s.$('sfWeiter')); await K.bis(() => s.w.Schritte.pos() === 'kidsU6'); await K.warte(900); const a = angaben(s), ja = s.w.Schritte.stand().ja; ck(T + '2 → 3 Kinder: „unter 6“ wird neu gefragt', s.w.Schritte.pos() === 'kidsU6' && !ja.includes('kidsU6') && !ja.includes('kids14'), [s.w.Schritte.pos(), ja]);
      ck(T + 'alte Alter weg', a.kids === 3 && !a.kidsU6 && !a.kids14 && !a.kidsAlter, a); klick(s.$('sfPlus')); klick(s.$('sfWeiter')); await K.bis(() => s.w.Schritte.pos() === 'kids14'); klick(s.$('sfWeiter')); await K.warte(60); await K.warte(900); const b = angaben(s); ck(T + 'neue Antworten gelten', b.kidsU6 === 1 && b.kids14 === 0 && b.kidsAlter === true, b); ck(T + 'kein Skriptfehler', !s.errors.length, s.errors); s.w.close(); }
    { const s = await auf(); klick(s.$('sfPlus')); klick(s.$('sfMinus')); klick(s.$('sfWeiter')); await K.warte(60); await K.warte(900); const a = angaben(s), ja = s.w.Schritte.stand().ja; ck(T + 'hin und zurück (2 → 3 → 2): Antworten bleiben', a.kids === 2 && a.kidsU6 === 1 && a.kids14 === 1 && a.kidsAlter === true && ja.includes('kidsU6') && ja.includes('kids14'), a); s.w.close(); }
    { const s = await auf(); klick(s.$('sfMinus')); klick(s.$('sfMinus')); klick(s.$('sfWeiter')); await K.warte(60); await K.warte(900); const a = angaben(s); ck(T + 'kein Kind mehr: keine Alter übrig, keine Altersfrage', a.kids === 0 && !a.kidsU6 && !a.kids14 && !/^kids/.test(s.w.Schritte.pos()), [a, s.w.Schritte.pos()]); s.w.close(); }
  }
  ende();
})().catch((e) => { ck(e.stack.split('\n').slice(0, 5).join(' | '), false); ende(); });
