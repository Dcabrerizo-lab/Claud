// [sperre-sprache] Fehlerart „Oberfläche vor dem Laden der Sprache gebaut und nicht neu beschriftet“ (Prüfrunde 6 F2, vor dem Pilot): Der
// Sperrbildschirm der App-PIN war nach einem Neustart immer Deutsch und links-nach-rechts – eine Person ohne Deutsch tippt womöglich „Alles löschen“.
// Je Sprache (13 Sprachen): Sprache wählen → PIN festlegen → Neustart → Überschrift, Text, Feld, „Entsperren“, „PIN vergessen?“ und
// „Alles löschen …“ in der App-Sprache (Texte vg.sperre.*), lang und dir (rtl bei ar, fa, fa-AF, ps). Gegenprobe Deutsch.
// Aufruf: UMFANG=start node scripts/build.js && node test/test-sperre-sprache.js
'use strict';
const K = require('./kette-hilfe.js');
const I18N = require('../dist/i18n-start.js');
const { ck, ende } = K.pruefer('sperre-sprache');
const PIN = '482915';
const RTL = ['ar', 'fa', 'fa-AF', 'ps'];
const norm = (x) => String(x || '').replace(/\s+/g, ' ').trim();

(async () => {
  for (const lang of ['de', 'en', 'tr', 'ar', 'fa', 'fa-AF', 'ps', 'ru', 'uk', 'pl', 'ro', 'fr', 'so']) {
    const mem = { 'lotse.ack': '1' };
    let s = K.seite(mem, { fassung: 'start', breite: 390 }); await K.warte(250);
    if (lang !== 'de') { K.sprache(s, lang); await K.warte(500); }
    s.w.location.hash = '#einst'; await K.warte(150);
    s.$('vgPinSchalter').click(); await K.warte(40);
    s.$('vgPin1').value = PIN; s.$('vgPin2').value = PIN; K.submit(s, s.$('vgPin1').closest('form'));
    const an = await K.bis(() => s.$('vgPinSchalter').getAttribute('aria-checked') === 'true', 15000);
    ck(`[sperre-sprache] ${lang}: Vorbedingung PIN festgelegt`, an);
    await K.warte(300); s.w.close();
    s = K.seite(mem, { fassung: 'start', breite: 390 });
    await K.bis(() => s.$('vgSperre') && !s.$('vgSperre').hidden && s.$('vgSperre').getAttribute('lang') === lang, 8000); await K.warte(300);
    const box = s.$('vgSperre'), T = I18N[lang] || {};
    ck(`[sperre-sprache] ${lang}: Sperrbildschirm da`, !!box && !box.hidden);
    if (!box) { s.w.close(); continue; }
    ck(`[sperre-sprache] ${lang}: lang und dir richtig`, box.getAttribute('lang') === lang && box.getAttribute('dir') === (RTL.includes(lang) ? 'rtl' : 'ltr'), [box.getAttribute('lang'), box.getAttribute('dir')]);
    const text = norm(box.textContent);
    for (const k of ['vg.sperre.h', 'vg.sperre.t', 'vg.sperre.los', 'vg.sperre.vergessen', 'vg.sperre.loeschen', 'vg.pin.feld']) {
      ck(`[sperre-sprache] ${lang}: ${k} in der App-Sprache`, !!T[k] && text.includes(norm(T[k])), [T[k], text.slice(0, 160)]);
    }
    if (lang !== 'de') ck(`[sperre-sprache] ${lang}: kein deutscher Text „Entsperren“/„Alles löschen“`, !/Entsperren|Alles löschen/.test(text) || /Entsperren|Alles löschen/.test(norm(T['vg.sperre.los']) + norm(T['vg.sperre.loeschen'])), text.slice(0, 200));
    // Nachprüfung Fable PR #377, Punkt 10: laufende Wartemeldung (nach zu vielen Versuchen) wird beim Sprachwechsel mit der Restzeit neu beschriftet
    if (lang === 'de') {
      const msg = s.$('vgSperreMsg'); msg.setAttribute('data-warte-bis', String(Date.now() + 60000)); msg.textContent = I18N.de['vg.sperre.warten'].replace('{s}', '60');
      s.w.__solo.lang('ar'); await K.bis(() => s.$('vgSperre').getAttribute('lang') === 'ar', 8000); await K.warte(100);
      const soll = I18N.ar['vg.sperre.warten'].split('{s}')[0].trim();
      ck('[sperre-sprache] Wartemeldung beim Sprachwechsel neu beschriftet (de → ar)', !!soll && msg.textContent.includes(soll) && /\d/.test(msg.textContent), msg.textContent);
    }
    ck(`[sperre-sprache] ${lang}: keine Skriptfehler`, s.errors.length === 0, s.errors.slice(0, 2));
    s.w.close();
  }
  ende();
})().catch((e) => { console.log('FAIL [sperre-sprache] Abbruch: ' + (e && e.stack)); process.exit(1); });
