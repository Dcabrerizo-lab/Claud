// Tests: Fotos für die Texterkennung vorbereiten (src/bildlage.js). Künstliche „Briefseite“ mit Schriftzeilen (kurze dunkle Striche),
// gedreht um bekannte Winkel: Lage und Schräglage müssen erkannt werden, Drehen um 90/180/270 exakt, Bewertung der Erkennung.
'use strict';
const B = require('../src/bildlage.js');
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info) : ''); } };

function seite() {
  const w = 800, h = 1100, b = B.bild(w, h); b.d.fill(235);
  let s = 7;
  const zufall = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let y = 120; y < h - 120; y += 34) {
    let x = 90;
    while (x < w - 120) {
      const wl = 20 + Math.floor(zufall() * 60);
      for (let yy = y; yy < y + 14; yy++) for (let xx = x; xx < Math.min(w - 90, x + wl); xx++) if (zufall() < 0.55) b.d[yy * w + xx] = 30;
      x += wl + 12;
    }
  }
  return b;
}
const S = seite();
ok('gerade Seite: Winkel 0', B.lage(S).winkel === 0, B.lage(S));
for (const a of [-15, 8, 20]) {
  const l = B.lage(B.drehen(S, a));
  ok('schief ' + a + '°: zurückdrehen', Math.abs(l.winkel + a) <= 1, l);
}
const l90 = B.lage(B.drehen(S, 90));
ok('um 90° gedreht erkannt', Math.abs(Math.abs(l90.winkel) - 90) <= 1, l90);
const d4 = B.drehen(B.drehen(B.drehen(B.drehen(S, 90), 90), 90), 90);
ok('4 × 90° = Original', d4.w === S.w && d4.h === S.h && d4.d.every((v, i) => v === S.d[i]));
const v = B.vorbereiten(B.drehen(S, 12), 2400);
ok('vorbereiten: Schräglage', Math.abs(v.winkel + 12) <= 1, v.winkel);
ok('Bewertung: wenig gute Wörter unsicher', B.unsicher(B.bewerten([{ text: 'xx', confidence: 90 }])));
ok('Bewertung: besser', B.besser({ gut: 5, mittel: 80 }, { gut: 9, mittel: 60 }));
console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `Bildlage: alle ${n} Prüfungen bestanden`);
process.exit(f ? 1 : 0);
