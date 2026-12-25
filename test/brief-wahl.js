'use strict';
// Hilfe für Browser-Tests (Playwright): Die Absender-Liste auf der Brief-Startseite ist zugeklappt (Entscheidung David 25.12.2026).
// kachel(p, '#brief-jc') klappt sie bei Bedarf auf und tippt dann auf die Kachel, wie ein Nutzer.
async function wahlAuf(p) {
  if (await p.isVisible('#briefWahlBtn') && (await p.getAttribute('#briefWahlBtn', 'aria-expanded')) !== 'true') await p.click('#briefWahlBtn');
}
async function kachel(p, sel) { await wahlAuf(p); await p.click(sel); }
module.exports = { kachel, wahlAuf };
