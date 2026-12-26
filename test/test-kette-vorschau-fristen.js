// [vfr-*] Bescheid-Prüfung (erweiterungen/vorschau.js): Fristen. Vollerhebung vorschau.js (Lauf 51169536328, Issue #409),
// Entscheidung David 22.12.2026: vor dem Pilot die Lücken bei Fristen schließen. Gebaute Start-Fassung (JSDOM), feste Uhr.
// Fehlerarten: falsche oder fehlende Frist, Frist ohne geprüftes Datum, falsche Art der gemerkten Frist, falsche Frist ersetzt.
// Aufruf: UMFANG=start node scripts/build.js && node test/test-kette-vorschau-fristen.js
'use strict';
const K = require('./kette-hilfe.js');
const { ck, ende } = K.pruefer('vorschau-fristen');
const txt = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : '');

// Feste Uhr (10.12.2026): mit echter Uhr wären die Fristen ab Januar 2027 anders
const UHR = new Date('2026-12-10T10:00:00').getTime(), ZEIT = '<script>(function(){var D=window.Date;class N extends D{constructor(){if(arguments.length)super(...arguments);else super(' + UHR + ');}static now(){return ' + UHR + ';}}window.Date=N;})()</script>', START = ZEIT + K.roh('start');

(async () => {
  const s = K.seite({ 'lotse.ack': '1' }, { html: START }); await K.warte(80);
  const $ = s.$, L = s.w.PruefpaketLesen;
  const setz = (id, v) => { const el = $(id); el.value = v; K.fire(s, el, 'input'); K.fire(s, el, 'change'); };
  const fristen = () => JSON.parse(s.mem['lotse.fristliste'] || '{"e":[]}').e.filter((x) => !x.erledigt);
  const box = () => $('bs-fristbox'), merkBtn = (root) => (root || box()).querySelector('.fri-merken-btn');
  const merk = async (root) => { merkBtn(root).click(); await K.warte(400); };
  const leeren = async () => { for (const x of fristen()) s.w.FristenOrdner.entfernen(x.id); await K.warte(10); };

  ck('[vfr-box] Fristkasten beim Jobcenter-Bescheid vorhanden, nur einmal', !!box() && s.d.querySelectorAll('#bs-fristbox').length === 1);

  // ---------- 1. Ohne Datum kein Knopf, mit Datum Frist und Knopf; gemerkte Frist = Widerspruch mit dem Briefdatum ----------
  setz('bs-datum', '');
  ck('[vfr-datum] ohne Datum: Hinweis, kein „Frist merken“', !merkBtn() && /Trag das Datum ein/.test(txt(box())), txt(box()).slice(0, 200));
  setz('bs-datum', '2026-12-01');
  ck('[vfr-datum] mit Datum: „Widerspruch bis 05.01.2027“ und Knopf', /Widerspruch bis 05\.01\.2027/.test(txt(box())) && !!merkBtn(), txt(box()).slice(0, 200));
  await merk();
  ck('[vfr-datum] gemerkt: Widerspruch, Jobcenter, Briefdatum', fristen().length === 1 && fristen()[0].art === 'wid' && fristen()[0].stelle === 'jc' && fristen()[0].basis.datum === '2026-12-01', fristen());
  // Datum berichtigt (gleiche Bescheidnummer): alte Frist ersetzt; andere Nummer: eigene Frist
  setz('bs-datum', '2026-12-02'); await merk();
  ck('[vfr-ersetzen] Datum berichtigt: nur die neue Frist', fristen().length === 1 && fristen()[0].basis.datum === '2026-12-02', fristen().map((x) => x.basis));
  setz('bs-bg', '99999//0054321'); setz('bs-datum', '2026-12-03'); await merk();
  ck('[vfr-ersetzen] anderer Bescheid (andere Nummer): eigene Frist, die erste bleibt', fristen().length === 2 && fristen().some((x) => x.basis.datum === '2026-12-02'), fristen().map((x) => x.basis));
  setz('bs-bg', ''); await leeren();

  // ---------- 2. Aus dem Brief gelesenes Datum: erst bestätigen, dann Frist [vfr-erkannt] ----------
  L.fuelle('jc', { felder: { 'bs-b-zahl': 843 }, datum: '2026-12-01' }, { erwachsene: [{ art: 'ohne', brutto: 0, netto: 0, alter: 40 }], kinder: [], weitere: {}, miete: 500, heiz: 80 }); await K.warte(20);
  const feld = $('bs-datum');
  if (feld.classList.contains('pp-erkannt')) {
    ck('[vfr-erkannt] gelesenes Datum: Frage statt Frist, kein Knopf', !merkBtn() && !/Widerspruch bis/.test(txt(box())), txt(box()).slice(0, 200));
    const ja = [...box().querySelectorAll('button')].find((b) => /stimmt|Ja/i.test(b.textContent));
    ck('[vfr-erkannt] Knopf zum Bestätigen da', !!ja, [...box().querySelectorAll('button')].map((b) => b.textContent));
    const offenVor = !!$('bs-erk-unten') && !$('bs-erk-unten').hidden;
    if (ja) { ja.click(); await K.warte(20); }
    ck('[vfr-erkannt] nur das Datum bestätigt, anderer gelesener Wert offen: Prüf-Hinweis bleibt', offenVor && !!$('bs-erk-unten') && !$('bs-erk-unten').hidden);
    ck('[vfr-erkannt] bestätigt: Frist und Knopf erscheinen, Datum gilt als geprüft', /Widerspruch bis 05\.01\.2027/.test(txt(box())) && !!merkBtn() && feld.dataset.ok === '1', txt(box()).slice(0, 200));
  } else ck('[vfr-erkannt] Testaufbau: Datum aus dem Brief ist als erkannt markiert', false, feld.className);
  { L.fuelle('jc', { felder: { 'bs-b-zahl': 843 }, datum: '2026-12-01' }, { erwachsene: [{ art: 'ohne', brutto: 0, netto: 0, alter: 40 }], kinder: [], weitere: {}, miete: 500, heiz: 80 }); await K.warte(20);
    setz('bs-b-zahl', '843'); await K.warte(10);
    const offen1 = !!$('bs-erk-unten') && !$('bs-erk-unten').hidden;
    const ja = [...box().querySelectorAll('button')].find((b) => /stimmt|Ja/i.test(b.textContent)); if (ja) { ja.click(); await K.warte(20); }
    ck('[vfr-erkannt] Datum als letzter gelesener Wert bestätigt: Prüf-Hinweis schließt', offen1 && (!$('bs-erk-unten') || $('bs-erk-unten').hidden), [offen1, s.d.querySelectorAll('#p-bescheid .pp-erkannt').length]); }

  // ---------- 2b. Private Pflegeversicherung gewählt: Fristen der anderen Stellen bleiben (Ankunftstag zählt, kein Privat-Text) [vfr-privat] ----------
  { const pv = $('pf-vers-p'); pv.checked = true; K.fire(s, pv, 'change'); await K.warte(10);
    L.fuelle('jc', { felder: { 'bs-b-regel': 563, 'bs-b-kdu': 580, 'bs-b-zahl': 1143 }, datum: '2026-12-01' }, { erwachsene: [{ art: 'ohne', brutto: 0, netto: 0, alter: 40 }], kinder: [], weitere: {}, miete: 500, heiz: 80 }); await K.warte(20);
    { const u = $('bs-erk-unten'); if (u && !u.hidden) $('bs-erk-ok').click(); await K.warte(20); }
    const ja = [...box().querySelectorAll('button')].find((b) => /stimmt|Ja/i.test(b.textContent)); if (ja) { ja.click(); await K.warte(20); }
    $('bs-wid-mach').click(); await K.warte(30); { const ja2 = $('bs-ersetzen-ja'); if (ja2) { ja2.click(); await K.warte(30); } }
    ck('[vfr-privat] Jobcenter-Hinweis nennt die Widerspruchsfrist, nicht den Satz zur privaten Pflegeversicherung', /Widerspruch bis 05\.01\.2027/.test(txt($('bs-frist'))) && !/private|Versicherungsunternehmen/i.test(txt($('bs-frist'))), txt($('bs-frist')).slice(0, 250));
    // Frist nach Briefdatum vorbei, Brief kam später an: Frist ab dem Ankunftstag
    await leeren(); setz('bs-datum', '2026-10-01'); setz('bs-zugang', '2026-11-20'); await K.warte(10);
    ck('[vfr-privat] Ankunftstag zählt auch bei gewählter privater Pflegeversicherung', /Widerspruch bis 21\.12\.2026/.test(txt(box())) && !!merkBtn(), txt(box()).slice(0, 250));
    if (merkBtn()) { await merk(); ck('[vfr-privat] gemerkt mit dem Ankunftstag', fristen().length === 1 && fristen()[0].basis.zugang === '2026-11-20', fristen()); }
    const g = $('pf-vers-g'); g.checked = true; K.fire(s, g, 'change'); setz('bs-zugang', ''); await leeren(); }

  // ---------- 2c. Brief nach einem Widerspruch: Frage „Widerspruchsbescheid?“ vor der Frist [vfr-wsb] ----------
  { await leeren(); setz('bs-datum', '2026-12-01'); const knopfText = txt($('bs-wid-mach'));
    L.datum('jc', '2026-12-01', true); await K.warte(20);
    ck('[vfr-wsb] Frage erscheint, keine Frist und kein Knopf, Ankunftstag verborgen', !!$('bs-wsb-frage') && !merkBtn() && $('bs-zugang-box').hidden && !/Widerspruch bis|Klage bis/.test(txt(box())), txt(box()).slice(0, 200));
    ck('[vfr-wsb] Knopf „Widerspruch“ unverändert (nicht „Frist vorbei“)', txt($('bs-wid-mach')) === knopfText, txt($('bs-wid-mach')));
    $('bs-wsb-ja').click(); await K.warte(20);
    ck('[vfr-wsb] „Ja“: Klage statt Widerspruch', /Klage bis 05\.01\.2027/.test(txt(box())) && !$('bs-wsb-frage'), txt(box()).slice(0, 200));
    if (merkBtn()) { await merk(); ck('[vfr-wsb] gemerkt als Klage', fristen().length === 1 && fristen()[0].art === 'klage', fristen()); }
    await leeren(); }

  // Pflege: dieselbe Frage
  { setz('pf-datum', '2026-12-01'); const kt = txt($('pf-wid-mach')); L.datum('pk', '2026-12-01', true); await K.warte(20);
    ck('[vfr-wsb] Pflege: Frage erscheint, Ankunftstag verborgen, Knopf unverändert', !!$('pf-wsb-frage') && $('pf-zugang-box').hidden && txt($('pf-wid-mach')) === kt, [!!$('pf-wsb-frage'), $('pf-zugang-box').hidden, txt($('pf-wid-mach'))]);
    $('pf-wsb-nein').click(); await K.warte(20); setz('pf-datum', ''); }
  // Monatsfrist: Belehrung nennt nebenbei „Widerspruchsbescheid“ oder „Einspruchsentscheidung“ – bleibt ein Widerspruch [vfr-andere]
  for (const zus of ['Über den Widerspruch entscheidet die Stelle durch Widerspruchsbescheid', 'eine Einspruchsentscheidung ergeht danach']) {
    await leeren(); $('an-text').value = 'Deutsche Rentenversicherung\nNürnberg, 01.12.2026\nBescheid über Ihre Rente\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach seiner Bekanntgabe Widerspruch erhoben werden, ' + zus + '.';
    $('an-lesen').click(); await K.warte(30);
    const ja = [...$('an-erg').querySelectorAll('button')].find((b) => /Datum stimmt/.test(b.textContent)); if (ja) { ja.click(); await K.warte(20); }
    if (merkBtn($('an-erg'))) await merk($('an-erg'));
    ck('[vfr-andere] Belehrung mit „' + zus.split(' ').pop() + '“: gemerkt als Widerspruch', fristen().length === 1 && fristen()[0].art === 'wid', [fristen().map((x) => x.art), txt($('an-erg')).slice(0, 150)]);
  }
  $('an-text').value = ''; $('an-lesen').click(); await leeren();

  // ---------- 3. Andere Briefart (Einladung, Anhörung, Mitwirkung): eigener Tag, richtige Art beim Merken [vfr-art] ----------
  const art = async (v) => { const r = s.d.querySelector(`input[name="bs-briefart"][value="${v}"]`); r.checked = true; K.fire(s, r, 'change'); await K.warte(10); };
  const anders = () => box().querySelector('.pp-art-anders'), bescheidTeil = () => box().querySelector('.pp-art-bescheid');
  const karte = box().closest('.card'), kopf0 = txt(karte.querySelector('h2'));
  for (const [v, labelRe, wannRe] of [['termin', /Wann ist der Termin/, /Termin am 20\.12\.2026/], ['anh', /Bis wann\?/, /Frist: bis 20\.12\.2026/], ['mit', /Bis wann\?/, /Frist: bis 20\.12\.2026/]]) {
    await art(v);
    ck(`[vfr-art] ${v}: Bescheid-Teil verborgen, eigener Teil sichtbar`, bescheidTeil().hidden && !anders().hidden && karte.closest('section').classList.contains('pp-anders'));
    ck(`[vfr-art] ${v}: Überschrift passt zur Briefart`, txt(karte.querySelector('h2')) !== kopf0, txt(karte.querySelector('h2')));
    ck(`[vfr-art] ${v}: Beschriftung des Tages`, labelRe.test(txt(anders().querySelector('label'))), txt(anders().querySelector('label')));
    ck(`[vfr-art] ${v}: Hinweis „Anhörung ist noch keine Entscheidung“ nur bei der Anhörung`, /noch keine Entscheidung/.test(txt(anders())) === (v === 'anh'));
    ck(`[vfr-art] ${v}: ohne Tag kein Knopf`, !merkBtn(anders()));
    setz('bs-art-tag', '2026-12-20');
    ck(`[vfr-art] ${v}: Tag eingetragen → richtige Zeile`, wannRe.test(txt(anders().querySelector('.frist-wann'))), txt(anders().querySelector('.frist-wann')));
    await merk(anders());
    ck(`[vfr-art] ${v}: gemerkt mit Art ${v}, Tag aus dem Brief`, fristen().length === 1 && fristen()[0].art === v && fristen()[0].bis === '2026-12-20' && fristen()[0].stelle === 'jc', fristen());
    const scan = karte.querySelector('h2 + p') || karte.querySelector('h2 + .pp-frist-box + p');
    ck(`[vfr-art] ${v}: Satz zum Scannen und Erklärungen verborgen`, (!scan || scan.hidden) && [...karte.querySelectorAll(':scope > details')].every((d) => d.hidden));
    await leeren();
  }
  // Andere Auswahl im Formular (nicht die Briefart) ändert die Briefart nicht
  { const fremd = s.d.createElement('input'); fremd.type = 'radio'; fremd.name = 'anderes'; fremd.value = 'bescheid'; box().querySelector('.pp-artwahl').append(fremd); fremd.checked = true; K.fire(s, fremd, 'change'); await K.warte(10);
    ck('[vfr-art] fremdes Auswahlfeld im Kasten: Briefart bleibt', !anders().hidden && bescheidTeil().hidden); fremd.remove(); }
  await art('bescheid');
  ck('[vfr-art] zurück zum Bescheid: Bescheid-Teil sichtbar, Überschrift wie vorher', !bescheidTeil().hidden && anders().hidden && txt(karte.querySelector('h2')) === kopf0 && !karte.closest('section').classList.contains('pp-anders'));
  { const scan = karte.querySelector('h2 + p') || karte.querySelector('h2 + .pp-frist-box + p'); ck('[vfr-art] zurück: Satz zum Scannen wieder sichtbar', !scan || !scan.hidden); }

  // ---------- 3b. „Anderer Brief“ mit Monatsfrist: Datum bestätigen, Frist, Stelle „andere“, keine Kopplung an das Pflege-Datum [vfr-andere] ----------
  { const RENTE = 'Deutsche Rentenversicherung\nNürnberg, 01.12.2026\nBescheid über Ihre Rente\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach seiner Bekanntgabe Widerspruch erhoben werden.';
    await leeren(); const pfd = $('pf-datum'); pfd.value = '2026-12-01'; pfd.classList.add('pp-erkannt');
    $('an-text').value = RENTE; $('an-lesen').click(); await K.warte(30);
    const erg = () => $('an-erg'), mfFeld = () => erg().querySelector('.pp-mf input[type=date]');
    ck('[vfr-andere] gelesenes Datum: erst „Datum stimmt“, keine Frist, kein Knopf', !!mfFeld() && mfFeld().classList.contains('pp-erkannt') && !merkBtn(erg()) && !/Widerspruch bis/.test(txt(erg())), txt(erg()).slice(0, 200));
    const ja = [...erg().querySelectorAll('button')].find((b) => /Datum stimmt/.test(b.textContent)); if (ja) { ja.click(); await K.warte(20); }
    ck('[vfr-andere] bestätigt: „Widerspruch bis 05.01.2027“ und Knopf', /Widerspruch bis 05\.01\.2027/.test(txt(erg())) && !!merkBtn(erg()), txt(erg()).slice(0, 250));
    ck('[vfr-andere] Bestätigen ändert das Pflege-Datum nicht (anderer Brief)', pfd.classList.contains('pp-erkannt'), pfd.className);
    if (merkBtn(erg())) { await merk(erg()); ck('[vfr-andere] gemerkt: Widerspruch, Stelle „andere“, Briefdatum', fristen().length === 1 && fristen()[0].art === 'wid' && fristen()[0].stelle === 'andere' && fristen()[0].basis.datum === '2026-12-01', fristen()); }
    pfd.classList.remove('pp-erkannt'); setz('pf-datum', '2026-11-20'); await K.warte(10);
    ck('[vfr-andere] Pflege-Datum geändert: Datum beim anderen Brief bleibt', mfFeld().value === '2026-12-01' && /Widerspruch bis 05\.01\.2027/.test(txt(erg())), [mfFeld().value, txt(erg()).slice(0, 120)]);
    setz('pf-datum', ''); $('an-text').value = ''; $('an-lesen').click(); await leeren(); }

  // ---------- 4. Pflege-Widerspruch: „Frist merken“ nur bei echter Frist (nicht bei Höherstufung, nicht bei privater Versicherung) [vfr-pflege] ----------
  { (s.$('goBriefe') || s.$('goBrief')).click(); await K.warte(30); $('brief-pk').click(); await K.warte(60);
    const mach = async () => { $('pf-wid-mach').click(); await K.warte(60); if ($('pf-ersetzen-ja')) { $('pf-ersetzen-ja').click(); await K.warte(60); } };
    await leeren(); setz('pf-datum', '2026-12-01'); await mach();
    ck('[vfr-pflege] Widerspruch: „Frist merken“ unter dem Hinweis', !!$('pf-merken'), txt($('pf-frist')).slice(0, 200));
    if ($('pf-merken')) { $('pf-merken').querySelector('.fri-merken-btn').click(); await K.warte(400);
      ck('[vfr-pflege] gemerkt: Widerspruch an die Pflegekasse mit Briefdatum', fristen().length === 1 && fristen()[0].art === 'wid' && fristen()[0].stelle === 'pk' && fristen()[0].basis.datum === '2026-12-01', fristen()); }
    await leeren(); const hh = $('pf-art-h'); hh.checked = true; K.fire(s, hh, 'change'); await mach();
    ck('[vfr-pflege] Höherstufung: kein „Frist merken“ (keine Frist)', !$('pf-merken') && /Keine Frist/.test(txt($('pf-frist'))), txt($('pf-frist')).slice(0, 120));
    const ww = $('pf-art-w') || [...s.d.querySelectorAll('input[name="' + hh.name + '"]')].find((x) => x !== hh); ww.checked = true; K.fire(s, ww, 'change');
    const pv = $('pf-vers-p'); pv.checked = true; K.fire(s, pv, 'change'); await mach();
    ck('[vfr-pflege] private Pflegeversicherung: kein „Frist merken“', !$('pf-merken'));
    const g = $('pf-vers-g'); g.checked = true; K.fire(s, g, 'change'); await leeren(); }

  ck('[vfr-*] keine Skriptfehler', !s.errors.length, s.errors.slice(0, 3));
  s.w.close();
  ende();
})();
