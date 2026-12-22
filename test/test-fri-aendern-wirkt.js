// [fri-aendern-wirkt] Fehlerart „stiller Nicht-Effekt“ (Prüfrunde 6 F3): „Datum ändern“ bot bei Fristen mit Zugangstag das Feld „Datum des Briefs“
// an, gerechnet wurde aber mit dem Zugang – die Änderung blieb ohne Wirkung und ohne Meldung; das Abzeichen sagte „Aus dem Datum des Briefs“.
// Auftrag: „Finde Fehler“. Für jede Grundlage (Widerspruch/Einspruch/Klage mit Briefdatum oder Zugangstag, Mitwirkung mit Erhalt, ungefähr,
// ab Briefdatum, Mahnbescheid mit Zustellung, fester Tag): Feld = das Datum, aus dem gerechnet wird; ein anderes Datum verändert das Fristende
// sichtbar; derselbe Tag ergibt die Meldung „Das Ende der Frist bleibt gleich“. Abzeichen bei Zugang/Erhalt: „aus dem Tag, an dem der Brief kam“.
// Aufruf: UMFANG=start node scripts/build.js && node test/test-fri-aendern-wirkt.js
'use strict';
const K = require('./kette-hilfe.js');
const DE = require('../src/lang/fristen/de.json');
const { ck, ende } = K.pruefer('fri-aendern-wirkt');
const iso = (k) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + k); return d.toISOString().slice(0, 10); };
const FAELLE = [
  ['Widerspruch, Briefdatum', { art: 'wid', stelle: 'jc', basis: { datum: iso(-3) } }, 'fri.feld.datum', 'fri.wort.gerechnet.t'],
  ['Widerspruch, Zugangstag (aus Bescheid-Prüfung)', { art: 'wid', stelle: 'wg', basis: { zugang: iso(-2) } }, 'fri.feld.bekommen', 'fri.wort.zugang.t'],
  ['Einspruch, Zugangstag', { art: 'ein', stelle: 'fk', basis: { zugang: iso(-2) } }, 'fri.feld.bekommen', 'fri.wort.zugang.t'],
  ['Klage gegen Widerspruchsbescheid, Briefdatum', { art: 'klage', stelle: 'jc', basis: { datum: iso(-3) } }, 'fri.feld.datum', 'fri.wort.gerechnet.t'],
  ['Mitwirkung mit Erhalt', { art: 'mit', stelle: 'jc', basis: { datum: iso(-5), erhalten: iso(-2), frist: '2W' } }, 'fri.feld.erhalten', 'fri.wort.zugang.t'],
  ['Mitwirkung ungefähr (nur Briefdatum)', { art: 'mit', stelle: 'jc', basis: { datum: iso(-5), frist: '2W' } }, 'fri.feld.erhalten', 'fri.wort.ungefaehr.t'],
  ['Anhörung ab Briefdatum', { art: 'anh', stelle: 'jc', basis: { datum: iso(-5), frist: '2W', abBrief: true } }, 'fri.feld.datum', 'fri.wort.gerechnet.t'],
  ['Mahnbescheid mit Zustellung', { art: 'mb', stelle: 'gericht', basis: { zugang: iso(-2) } }, 'fri.feld.zugang', 'fri.wort.zugang.t'],
  ['fester Tag (Zahlung)', { art: 'zahl', stelle: 'jc', bis: iso(10) }, 'fri.eigen.bis', 'fri.wort.fest.t']
];

(async () => {
  for (const [name, eintrag, feldKey, wortKey] of FAELLE) {
    const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start', breite: 390 }); await K.warte(250);
    const F = s.w.FristenOrdner;
    ck(`[fri-aendern-wirkt] ${name}: Vorbedingung gespeichert`, F.hinzu(Object.assign({ quelle: 'bescheid' }, eintrag)) === 'neu');
    s.w.__solo.unterseite('ordner', 'fristen'); await K.warte(150);
    let art = s.d.querySelector('#friListe article.fri-e');
    const bis0 = art.querySelector('.fri-bis').textContent;
    ck(`[fri-aendern-wirkt] ${name}: Abzeichen erklärt die richtige Grundlage`, (art.textContent || '').includes(DE[wortKey]), [DE[wortKey], (art.querySelector('.fri-wort-t') || {}).textContent]);
    const b = [...art.querySelectorAll('button')].find((x) => /Datum ändern/.test(x.textContent));
    ck(`[fri-aendern-wirkt] ${name}: „Datum ändern“ da`, !!b); if (!b) { s.w.close(); continue; }
    b.click(); await K.warte(30);
    let f = art.querySelector('form'), lab = f.querySelector('label').textContent, inp = f.querySelector('input');
    ck(`[fri-aendern-wirkt] ${name}: Feld ist das Datum, aus dem gerechnet wird (${feldKey})`, lab === DE[feldKey], [lab, DE[feldKey]]);
    // Nachprüfung Fable PR #377, Punkt 8: Hinweis am Feld „Brief bekommen am“ (nur eintragen, wenn später angekommen; Beleg aufheben)
    const hz = f.querySelector('.fri-bekommen-h');
    // Seit Paket 5 (K5): Widerspruch/Klage nur mit Briefdatum bieten „Brief bekommen am“ als zweites Feld mit Hinweis an
    const zweites = feldKey === 'fri.feld.datum' && ['wid', 'klage'].includes(eintrag.art);
    ck(`[fri-aendern-wirkt] ${name}: Hinweis am Feld nur bei „Brief bekommen am“`, feldKey === 'fri.feld.bekommen' ? !!hz && hz.textContent === DE['fri.feld.bekommen.h'] && f.querySelector('input').getAttribute('aria-describedby') === hz.id
      : zweites ? !!hz && f.querySelectorAll('input').length === 2 && f.querySelectorAll('input')[1].getAttribute('aria-describedby') === hz.id : !hz);
    // gleicher Tag → Meldung „bleibt gleich“
    const alt = inp.value;
    if (alt) {
      inp.value = alt; K.submit(s, f); await K.warte(60);
      art = s.d.querySelector('#friListe article.fri-e');
      ck(`[fri-aendern-wirkt] ${name}: derselbe Tag → Meldung „Das Ende der Frist bleibt gleich“`, !!art.querySelector('.fri-gleich'), art.textContent.slice(0, 120));
      [...art.querySelectorAll('button')].find((x) => /Datum ändern/.test(x.textContent)).click(); await K.warte(30);
      f = art.querySelector('form'); inp = f.querySelector('input');
    }
    // anderes Datum (eine Woche später) → Ende ändert sich sichtbar
    const neu = (() => { const d = new Date((alt || iso(0)) + 'T12:00:00'); d.setDate(d.getDate() + 7); return d.toISOString().slice(0, 10); })();
    inp.value = neu; K.submit(s, f); await K.warte(60);
    art = s.d.querySelector('#friListe article.fri-e');
    const bis1 = art.querySelector('.fri-bis').textContent;
    ck(`[fri-aendern-wirkt] ${name}: anderes Datum → Fristende sichtbar geändert`, bis1 !== bis0, [bis0, bis1]);
    ck(`[fri-aendern-wirkt] ${name}: keine Skriptfehler`, s.errors.length === 0, s.errors.slice(0, 2));
    s.w.close();
  }
  // [p5-zugang] Widerspruchsfrist ohne Zugangstag: Ankunftstag eintragen ergibt dieselbe Frist wie ein Eintrag mit Zugangstag (nicht 4 Tage später)
  {
    const d0 = iso(-10), z0 = iso(-3);
    const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start', breite: 390 }); await K.warte(250);
    const F = s.w.FristenOrdner;
    F.hinzu({ quelle: 'bescheid', art: 'wid', stelle: 'jc', basis: { datum: d0 } });
    s.w.__solo.unterseite('ordner', 'fristen'); await K.warte(150);
    let art = s.d.querySelector('#friListe article.fri-e');
    [...art.querySelectorAll('button')].find((x) => /Datum ändern/.test(x.textContent)).click(); await K.warte(30);
    let f = art.querySelector('form'), ins = f.querySelectorAll('input');
    ck('[p5-zugang] Feld „Brief bekommen am“ wird angeboten', ins.length === 2 && f.querySelectorAll('label')[1].textContent === DE['fri.feld.bekommen']);
    const bisVor = art.querySelector('.fri-bis').textContent;
    ins[1].value = iso(-12); K.submit(s, f); await K.warte(60);
    art = s.d.querySelector('#friListe article.fri-e');
    ck('[p5-zugang] Ankunft vor dem Briefdatum: nicht übernommen, Formular bleibt', !!art.querySelector('form') && art.querySelector('.fri-bis').textContent === bisVor);
    f = art.querySelector('form'); ins = f.querySelectorAll('input');
    ck('[p5-zugang] Fehlermeldung am Feld „Brief bekommen am“ passt', ins[1].getAttribute('aria-invalid') === 'true' && f.textContent.includes(DE['fri.zugang.vorDatum']), f.textContent.slice(0, 200));
    // Gegenprobe: zweites Feld leer → Frist unverändert
    ins[1].value = ''; K.submit(s, f); await K.warte(60);
    art = s.d.querySelector('#friListe article.fri-e');
    ck('[p5-zugang] zweites Feld leer: Frist unverändert', art.querySelector('.fri-bis').textContent === bisVor && !!art.querySelector('.fri-gleich'));
    // Gegenprobe: früher angekommen als die 4-Tage-Fiktion (1 Tag nach Briefdatum) → Frist bleibt (§ 37 Abs. 2 SGB X), nicht kürzer
    [...art.querySelectorAll('button')].find((x) => /Datum ändern/.test(x.textContent)).click(); await K.warte(30);
    f = art.querySelector('form'); ins = f.querySelectorAll('input'); ins[1].value = iso(-9); K.submit(s, f); await K.warte(60);
    art = s.d.querySelector('#friListe article.fri-e');
    ck('[p5-zugang] früher Zugang (vor dem 4. Tag): Frist nicht kürzer', art.querySelector('.fri-bis').textContent === bisVor, [bisVor, art.querySelector('.fri-bis').textContent]);
    [...art.querySelectorAll('button')].find((x) => /Datum ändern/.test(x.textContent)).click(); await K.warte(30);
    f = art.querySelector('form'); ins = f.querySelectorAll('input');
    ck('[p5-zugang] früher Zugang nicht gespeichert (Feld „Datum des Briefs“ bleibt)', ins.length === 2, ins.length);
    ins[1].value = z0; K.submit(s, f); await K.warte(60);
    const bis1 = s.d.querySelector('#friListe article.fri-e .fri-bis').textContent;
    const s2 = K.seite({ 'lotse.ack': '1' }, { fassung: 'start', breite: 390 }); await K.warte(250);
    s2.w.FristenOrdner.hinzu({ quelle: 'bescheid', art: 'wid', stelle: 'jc', basis: { datum: d0, zugang: z0 } });
    s2.w.__solo.unterseite('ordner', 'fristen'); await K.warte(150);
    const bis2 = s2.d.querySelector('#friListe article.fri-e .fri-bis').textContent;
    ck('[p5-zugang] gleiche Frist wie mit Zugangstag, später als nur mit Briefdatum', bis1 === bis2 && bis1 !== bisVor, [bisVor, bis1, bis2]);
    ck('[p5-zugang] keine Skriptfehler', !s.errors.length && !s2.errors.length, s.errors.concat(s2.errors).slice(0, 2));
    s.w.close(); s2.w.close();
  }
  ende();
})().catch((e) => { console.log('FAIL [fri-aendern-wirkt] Abbruch: ' + (e && e.stack)); process.exit(1); });
