// Kein nackter Textname auf dem Bildschirm [nackte-textnamen] (Auftrag 28.12.2026, Fund: In der Hilfe für Fachkräfte stand „hilfe.fach.6“, weil der Text gelöscht war, die Zeile aber nicht).
// SoLo Start, alle Seiten und Unterseiten samt Hilfe, Briefen, Antragsmappe und Klientenblatt, auch gerade zugeklappte Teile, Beschriftungen für Bildschirmleser und Platzhalter in Feldern:
// drei Rollen (Ratsuchende, Beratung, Klientenansicht) in 13 Sprachen, Deutsch auch in Einfacher Sprache. Gemeldet wird jedes Wort, das wie ein Textname aussieht („hilfe.fach.6“), und jedes leere data-t.
// Ergänzt test/test-sprachen-je-app.js (jeder im Code genannte Schlüssel hat einen Text): Dort fallen zusammengesetzte Namen nicht auf.
// Aufruf (nach node scripts/build.js): node test/test-nackte-textnamen.js
'use strict';
const K = require('./kette-hilfe.js'), TL = require('./profi-testlizenz.js'), I18N = require('../dist/i18n-start.js');
const { ck, ende } = K.pruefer('nackte-textnamen');
const RAUM = new Set(Object.keys(I18N.de).filter((k) => /^[a-zA-Z][\w-]*\.\S/.test(k)).map((k) => k.split('.')[0]));
// „a.b“ oder „a.b.c“ mit einem bekannten Anfang; Internetadressen und Dateinamen nicht
const NAME = /(?:^|[^\w./@-])([a-zA-Z][\w-]*(?:\.[\w-]+)+)/g, ENDUNG = /\.(de|com|org|net|eu|at|io|dev|bayern|berlin|nrw|pdf|html|solo|json|csv|js|png|jpg)$/i;
const nackt = (text) => [...String(text).matchAll(NAME)].map((m) => m[1]).filter((x) => RAUM.has(x.split('.')[0]) && !ENDUNG.test(x) && (x in I18N.de || /^[a-z]+(\.[a-zA-Z0-9]+)+$/.test(x)));
// Der Text je Element (nicht zusammengezogen: „Ende.Anfang“ zweier Absätze wäre sonst ein falscher Fund)
function funde(s) {
  const aus = new Set(), d = s.d, lauf = d.createTreeWalker(d.body, 4); let n;
  while ((n = lauf.nextNode())) { const e = n.parentElement; if (e && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(e.tagName)) nackt(n.data.replace(/\u00ad/g, '')).forEach((x) => aus.add(x + ' in ' + ((e.closest('[id]') || {}).id || e.tagName))); }
  d.body.querySelectorAll('[aria-label],[title],[placeholder],[alt]').forEach((e) => ['aria-label', 'title', 'placeholder', 'alt'].forEach((a) => nackt(e.getAttribute(a) || '').forEach((x) => aus.add(x + ' in ' + a + ' von ' + (e.id || e.tagName)))));
  d.body.querySelectorAll('[data-t]').forEach((e) => { if (!e.textContent.trim() && !e.children.length) aus.add('leer: ' + e.getAttribute('data-t')); });
  return [...aus];
}
const CHECK = { adults: 2, kids: 2, kidsU6: 1, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 1900, ek1Netto: 1450, ek2Art: 'ohne', miete: 850, heizkosten: 100, vermoegen: 500, bezug: {}, plz: '91054', pflege: true, gdb: 50 };
const SEITEN = [['start', ''], ['leistungen', ''], ['briefe', ''], ['pflegestart', ''], ['pflegeinfo', ''], ['ordner', ''], ['ordner', 'fristen'], ['ordner', 'antraege'], ['einst', ''], ['einst', 'anzeige'], ['einst', 'erinnern'], ['einst', 'sicher'], ['einst', 'fach'], ['einst', 'about']];
(async () => {
  ck('Gegenprobe: ein nackter Name fällt auf, Adresse und Satzende nicht', nackt('Siehe hilfe.fach.6 hier').join() === 'hilfe.fach.6' && !nackt('hilfe.de und www.hilfe.info. Ende').length, [nackt('Siehe hilfe.fach.6 hier'), nackt('hilfe.de und www.hilfe.info. Ende')]);
  const l = await TL.testLizenzen(), html = l.html(K.roh('start')), profi = { 'lotse.beratung': '1', 'lotse.profi': l.gueltig };
  for (const [rolle, extra, breite] of [['Ratsuchende', {}, 390], ['Beratung', profi, 1280], ['Klientenansicht', Object.assign({ 'lotse.rsAnsicht': '1' }, profi), 1280]]) {
    const s = K.seite(Object.assign({ 'lotse.ack': '1', 'lotse-lang': 'de' }, extra), { fassung: 'start', breite, html });
    await K.bis(() => s.w.__solo && s.w.SoloProfi && s.w.SoloProfi.geladen(), 15000); if (extra['lotse.beratung']) await K.bis(() => extra['lotse.rsAnsicht'] ? !s.$('rsZurueckZeile').hidden : s.w.SoloBeratung.an(), 8000);
    s.w.__solo.set(CHECK); await K.warte(60);
    for (const sprache of ['de', 'de-einfach'].concat(Object.keys(I18N).filter((x) => x !== 'de'))) {
      if (sprache === 'de-einfach') { const b = s.$('einfacheSpracheBtn'); if (b.getAttribute('aria-checked') !== 'true') b.click(); await K.warte(60); } else { if (s.$('einfacheSpracheBtn').getAttribute('aria-checked') === 'true') s.$('einfacheSpracheBtn').click(); s.w.__solo.lang(sprache); await K.bis(() => s.d.documentElement.lang === sprache, 8000); await K.warte(40); }
      const alle = new Map(), sammle = (wo) => funde(s).forEach((x) => { if (!alle.has(x)) alle.set(x, wo); }); for (const [a, u] of SEITEN) { s.w.__solo.unterseite(a, u); await K.warte(5); sammle(a + (u ? '/' + u : '')); }
      s.w.__solo.unterseite('briefe', ''); for (const b of ['jc', 'sa', 'wg', 'fk', 'pk', 'vm', 'an', 'af']) { const k = s.$('brief-' + b); if (k) { k.click(); await K.warte(5); sammle('briefe/' + b); s.w.__solo.unterseite('start', ''); s.w.__solo.unterseite('briefe', ''); } }
      s.w.__solo.unterseite('leistungen', ''); if (s.$('mappeMake')) { s.$('mappeMake').click(); await K.warte(10); sammle('Antragsmappe'); s.$('mappeClose').click(); } if (rolle === 'Beratung' && s.$('kbOpen')) { s.$('kbOpen').click(); await K.warte(10); sammle('Blatt für den Klienten'); s.$('kbClose').click(); }
      ck(rolle + ', ' + sprache + ': kein nackter Textname, kein leerer Text', !alle.size, [...alle].slice(0, 8));
    }
    ck(rolle + ': keine Skriptfehler', !s.errors.length, s.errors.slice(0, 2)); s.w.close();
  }
  // Gegenprobe am echten Aufbau: eine Zeile mit gelöschtem Text wird gefunden
  { const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start', html: html.replace('<li data-t="hilfe.fach.5"></li>', '<li data-t="hilfe.fach.5"></li><li data-t="hilfe.fach.99"></li>') }); await K.warte(80); ck('Gegenprobe: Zeile ohne Text in der Hilfe wird gemeldet', funde(s).some((x) => /hilfe\.fach\.99/.test(x)), funde(s)); s.w.close(); }
  ende();
})().catch((e) => { console.log('FAIL [nackte-textnamen] Abbruch: ' + (e && e.stack)); process.exit(1); });
