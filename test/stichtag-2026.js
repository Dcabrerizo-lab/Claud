'use strict';
// Stichtag für Tests, deren Sollwerte die Beträge von 2026 sind (Werte-Umstellung 2027, David 19.12.2026): Läuft der Test erst 2027 oder
// später, steht die Uhr auf dem 19.12.2026. Sonst würden diese Tests im Januar rot, obwohl die App richtig mit den Werten 2027 rechnet.
// Die Werte 2027 prüfen eigene Tests (test-wg-27.js, test-pflege-27.js, test-netto.js) und die Läufe mit HEUTE=2027.05. Nur Datum, keine Regeln.
const Echt = Date;
if (new Echt().getFullYear() > 2026) {
  const versatz = Echt.UTC(2026, 11, 19, 9) - Echt.now();
  globalThis.Date = class extends Echt {
    constructor(...a) { if (a.length) super(...a); else super(Echt.now() + versatz); }
    static now() { return Echt.now() + versatz; }
  };
}
