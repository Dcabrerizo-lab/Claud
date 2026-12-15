// Prozesskette „Frist eines Bescheids“ [kette-monatsfrist] (Mutationstest Abläufe, Issue #357, 14.12.2026): Kasten „Widerspruch bis …“ aus
// „Brief prüfen“ (erweiterungen/vorschau.js monatsFrist) in der gebauten Start-Fassung (JSDOM). Kein Ablauf-Test führte ihn bisher aus
// (Abdeckungsmessung 14.12.2026). Geprüft: erkanntes Datum erst bestätigen, sonst eintragen; Datum in der Zukunft und abgelaufene Frist mit
// Hinweis statt Frist; Rechtsbehelf je Brief: Widerspruch, Einspruch (Familienkasse), Klage (Belehrung nennt nur Klage, Widerspruchsbescheid,
// Einspruchsentscheidung); private Pflegeversicherung ohne Monatsfrist; fehlende Rechtsbehelfsbelehrung; „Frist merken“ speichert Art,
// Stelle und Datum. Fehlerarten „falsche Frist“, „falscher Rechtsbehelf“ (ernst, Qualitätstor).
// Aufruf: node test/test-kette-monatsfrist.js
'use strict';
const K = require('./kette-hilfe.js');
const { ck, ende } = K.pruefer('kette-monatsfrist');
const DE = require('../dist/i18n-start.js').de;
const zwei = (x) => (x < 10 ? '0' : '') + x;
const tagIn = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()); };
const de = (s) => s.split('-').reverse().join('.');

(async () => {
  const mem = { 'lotse.ack': '1' };
  const s = K.seite(mem, { fassung: 'start' });
  await K.warte(80);
  const PF = s.w.PruefpaketFrist, F = s.w.eval('typeof Fristen !== "undefined" ? Fristen : null'), BL = s.w.eval('typeof BriefLesen !== "undefined" ? BriefLesen : null');
  ck('Frist-Kasten und Rechnung in der Start-Fassung vorhanden', !!PF && typeof PF.monat === 'function' && !!F && !!BL);
  const neu = (opt) => { const box = s.d.createElement('div'); s.d.body.appendChild(box); const k = PF.monat(box, opt); return { box, k }; };
  const wann = (b) => { const p = b.querySelector('.frist .frist-wann'); return p ? p.textContent : ''; };
  const D = tagIn(-6), ende6 = F.widerspruch({ datum: D }).fristende;
  ck('Referenz: Ende = 4. Tag + 1 Monat, Werktag (erweiterungen/fristen.js)', ende6 > D);

  // 1. erkanntes Datum: erst bestätigen
  {
    const { box } = neu({ datum: D, stelle: 'pk', zeile: 'Gegen diesen Bescheid kann innerhalb eines Monats Widerspruch erhoben werden.' });
    ck('[mf-datum] erkanntes Datum: Rückfrage mit dem Datum, noch keine Frist', !!box.querySelector('.pp-datum-frage') && box.textContent.includes(de(D)) && !box.querySelector('.frist'), box.textContent.slice(0, 200));
    ck('[mf-datum] Beleg aus dem Brief angezeigt', box.textContent.includes('Gegen diesen Bescheid kann innerhalb eines Monats Widerspruch erhoben werden.'));
    box.querySelector('.pp-datum-ok').click(); await K.warte(10);
    ck('[mf-wort] bestätigt: „Widerspruch bis <Ende>“ mit Rechenweg', wann(box) === DE['bp.wid.bis'].replace('{datum}', de(ende6)) && !box.querySelector('.pp-datum-frage'), wann(box));
    ck('[mf-wort] kein Widerspruchsbescheid-/Einspruchsentscheidungs-Text', !box.querySelector('.pp-wsb, .pp-esb'));
    const knopf = [...box.querySelectorAll('button')].find((b) => b.classList.contains('fri-merken-btn'));
    ck('[mf-merken] „Frist merken“ vorhanden', !!knopf);
    if (knopf) { knopf.click(); await K.warte(30); }
    const e = JSON.parse(mem['lotse.fristliste'] || '{"e":[]}').e;
    ck('[mf-merken] gemerkt: Widerspruch, Pflegekasse, Briefdatum', e.length === 1 && e[0].art === 'wid' && e[0].stelle === 'pk' && e[0].basis.datum === D && e[0].bis === ende6, e);
  }
  // 2. ohne erkanntes Datum: Hinweis, dann Eingabe ohne Rückfrage
  {
    const { box } = neu({ stelle: 'andere' });
    ck('[mf-datum] ohne Datum: Bitte um das Datum, keine Frist', box.textContent.includes(DE['bp.mf.leer']) && !box.querySelector('.frist'));
    const f = box.querySelector('input[type=date]'); f.value = D; K.fire(s, f, 'input'); await K.warte(10);
    ck('[mf-datum] eingetragen: gleich die Frist, keine Rückfrage', wann(box) === DE['bp.wid.bis'].replace('{datum}', de(ende6)) && !box.querySelector('.pp-datum-frage'));
    f.value = tagIn(3); K.fire(s, f, 'input'); await K.warte(10);
    ck('[mf-datum] Datum in der Zukunft: Hinweis, keine Frist', box.textContent.includes(DE['bp.datum.zukunft']) && !box.querySelector('.frist'));
    f.value = tagIn(-90); K.fire(s, f, 'input'); await K.warte(10);
    const alt = F.widerspruch({ datum: tagIn(-90) }).fristende;
    ck('[mf-vorbei] abgelaufen: Hinweis mit dem Enddatum, keine Frist', box.textContent.includes(DE['bp.mf.vorbei'].split('{datum}')[0]) && box.textContent.includes(de(alt)) && !box.querySelector('.frist'), box.textContent.slice(0, 300));
    f.value = 'kaputt'; K.fire(s, f, 'input'); await K.warte(10);
    ck('[mf-datum] ungültiges Datum: wieder die Bitte um das Datum', box.textContent.includes(DE['bp.mf.leer']));
    f.value = D; K.fire(s, f, 'input'); await K.warte(10);
    const kn = [...box.querySelectorAll('button')].find((b) => b.classList.contains('fri-merken-btn')); if (kn) { kn.click(); await K.warte(30); }
    const e = JSON.parse(mem['lotse.fristliste']).e;
    ck('[mf-merken] andere Stelle: als „andere“ gemerkt', e.some((x) => x.stelle === 'andere' && x.art === 'wid' && x.basis.datum === D), e);
  }
  // 3. Rechtsbehelf je Brief
  const faelle = [
    // Letzte Spalte: gespeicherte Art (Prüfrunde 6 F1, Fehlerart „Wort des Rechtsbehelfs geht beim Speichern verloren“: gespeichert wird das Wort
    // aus dem Kopf – ein = Einspruch, klageein = Klage gegen die Einspruchsentscheidung, klagebe = Klage ohne Vorverfahren; vorher immer wid/klage)
    ['Belehrung nennt nur Klage', { zeile: 'Gegen diesen Bescheid kann innerhalb eines Monats Klage beim Sozialgericht erhoben werden.' }, 'bp.klage.bis', false, 'klagebe'],
    ['Belehrung nennt Klage gegen den Widerspruchsbescheid', { zeile: 'Gegen diesen Widerspruchsbescheid kann Klage erhoben werden.' }, 'bp.klage.bis', false, 'klage'],
    ['Belehrung nennt Widerspruch und Klage', { zeile: 'Widerspruch ist zulässig; danach Klage.' }, 'bp.wid.bis', false, 'wid'],
    ['Belehrung nennt Einspruch', { zeile: 'Gegen diesen Bescheid ist der Einspruch zulässig.' }, 'bp.ein.bis', false, 'ein'],
    ['Familienkasse (Einspruch)', { einspruch: true, stelle: 'fk' }, 'bp.ein.bis', false, 'ein'],
    ['Widerspruchsbescheid', { wsb: true, stelle: 'pk' }, 'bp.klage.bis', 'wsb', 'klage'],
    ['Einspruchsentscheidung', { einspruch: true, esb: true, stelle: 'fk' }, 'bp.klage.bis', 'esb', 'klageein'],
    ['Familienkasse mit „Widerspruchsbescheid“-Merker (gilt dort nicht)', { einspruch: true, wsb: true, stelle: 'fk' }, 'bp.ein.bis', false, 'ein'],
    ['Widerspruchsbescheid aus dem Brieftext', { text: 'Widerspruchsbescheid\n\nIhr Widerspruch vom 01.10.2026 wird zurückgewiesen.\nGegen diesen Widerspruchsbescheid kann innerhalb eines Monats Klage erhoben werden.', stelle: 'andere' }, 'bp.klage.bis', 'wsb', 'klage']
  ];
  for (const [name, opt, kopf, extra, artSoll] of faelle) {
    const { box } = neu(Object.assign({ datum: null }, opt));
    const f = box.querySelector('input[type=date]'); f.value = D; K.fire(s, f, 'input'); await K.warte(10);
    ck('[mf-wort] ' + name + ': ' + DE[kopf].split(' ')[0], wann(box) === DE[kopf].replace('{datum}', de(ende6)), wann(box));
    ck('[mf-wort] ' + name + ': Zusatztext Widerspruchsbescheid/Einspruchsentscheidung nur dort', !!box.querySelector('.pp-wsb') === (extra === 'wsb') && !!box.querySelector('.pp-wsb-hilfe') === (extra === 'wsb') && !!box.querySelector('.pp-esb') === (extra === 'esb') && !!box.querySelector('.pp-esb-hilfe') === (extra === 'esb'));
    const vor = (JSON.parse(mem['lotse.fristliste'] || '{"e":[]}').e || []).length;
    const kn = [...box.querySelectorAll('button')].find((b) => b.classList.contains('fri-merken-btn')); if (kn) { kn.click(); await K.warte(30); }
    const liste = JSON.parse(mem['lotse.fristliste']).e, neuE = liste.length > vor ? liste.find((x) => x.basis && x.basis.datum === D && x.art === artSoll && x.stelle === (opt.stelle === 'pk' ? 'pk' : opt.stelle === 'fk' ? 'fk' : 'andere')) : null;
    ck('[mf-merken] ' + name + ': gemerkt als ' + artSoll + ', Stelle ' + (opt.stelle || 'andere') + ' (oder schon da)', !!neuE || liste.length === vor, liste.slice(-2));
  }
  // 4. private Pflegeversicherung: keine Monatsfrist
  {
    const { box } = neu({ datum: D, text: 'Ihre private Pflegepflichtversicherung\nGutachten von Medicproof', stelle: 'pk' });
    ck('[mf-privat] private Pflegeversicherung: Hinweis, kein Datumsfeld, keine Frist', !!box.querySelector('.pp-pv') && !box.querySelector('input[type=date]') && !box.querySelector('.frist'));
    const { box: b2 } = neu({ datum: D, text: 'Ihre private Pflegepflichtversicherung', einspruch: true, stelle: 'fk' });
    ck('[mf-privat] Familienkasse (Einspruch) nie als private Pflegeversicherung', !b2.querySelector('.pp-pv') && !!b2.querySelector('input[type=date]'));
  }
  // 5. fehlende Rechtsbehelfsbelehrung: Hinweis genau dann, wenn BriefLesen sie vermisst
  {
    const T = ['Bescheid\nÜber Ihren Antrag vom 01.10.2026 wird wie folgt entschieden: Sie erhalten monatlich 300 Euro.\nMit freundlichen Grüßen', 'Bescheid über Wohngeld vom 01.11.2026\nSie erhalten ab 01.11.2026 monatlich 120 Euro Wohngeld.\nMit freundlichen Grüßen\nIhre Wohngeldstelle'];
    let wahr = 0;
    for (const text of T.concat(['Bescheid\nSie erhalten 300 Euro.\nGegen diesen Bescheid kann innerhalb eines Monats Widerspruch erhoben werden.'])) {
      const soll = !!BL.ohneBelehrung(text); if (soll) wahr++;
      const { box } = neu({ text, stelle: 'andere' });
      const f = box.querySelector('input[type=date]'); f.value = D; K.fire(s, f, 'input'); await K.warte(10);
      const frist = box.querySelector('.frist');
      ck('[mf-rbb] Hinweis „Belehrung fehlt“ genau, wenn sie fehlt (' + (soll ? 'fehlt' : 'da') + ')', !!frist && (frist.children.length > 3) === soll, frist && frist.children.length);
    }
    ck('[mf-rbb] mindestens ein Brief ohne Belehrung geprüft', wahr >= 1, wahr);
  }
  // 6. Einspruchsentscheidung aus dem Brieftext (Familienkasse)
  {
    const text = 'Einspruchsentscheidung\n\nIhr Einspruch vom 01.10.2026 wird als unbegründet zurückgewiesen.\nGegen diese Einspruchsentscheidung kann Klage beim Finanzgericht erhoben werden.';
    const soll = BL.unterart(text) === 'esb';
    const { box } = neu({ text, einspruch: true, stelle: 'fk' });
    const f = box.querySelector('input[type=date]'); f.value = D; K.fire(s, f, 'input'); await K.warte(10);
    ck('[mf-wort] Einspruchsentscheidung aus dem Text: Klage statt Einspruch', soll && wann(box) === DE['bp.klage.bis'].replace('{datum}', de(ende6)) && !!box.querySelector('.pp-esb'), [soll, wann(box)]);
    const { box: b2 } = neu({ text, stelle: 'andere' });
    const f2 = b2.querySelector('input[type=date]'); f2.value = D; K.fire(s, f2, 'input'); await K.warte(10);
    // Geändert nach der Fable-Nachprüfung PR #377 (Fund 1, ernst): Eine Einspruchsentscheidung ist auch auf anderem Weg (z. B. Finanzamt über
    // „Anderer Brief“) keine Einspruchs-, sondern eine Klagefrist (§ 348 Nr. 1 AO, § 44 Abs. 1, § 47 Abs. 1 FGO). Vorher erwartete der Test hier
    // „keine Einspruchsentscheidung“ – dann wurde sie über /Einspruch/ als Einspruch gespeichert (falscher Rechtsbehelf).
    ck('[mf-wort] gleicher Text auf anderem Weg (ohne Familienkasse): ebenfalls Klage gegen die Einspruchsentscheidung', wann(b2) === DE['bp.klage.bis'].replace('{datum}', de(ende6)) && !!b2.querySelector('.pp-esb'), wann(b2));
  }
  // 7. Pflegekasse: Datum oben und Datum im Schreiben (pf-datum) bleiben gleich (Prozesstest 13.12.2026, Fund 2)
  {
    const pfd = s.$('pf-datum'); pfd.value = ''; pfd.classList.remove('pp-erkannt');
    const { box } = neu({ stelle: 'pk' });
    const f = box.querySelector('input[type=date]'); f.value = D; K.fire(s, f, 'input'); await K.warte(10);
    ck('[mf-pk-sync] Pflegekasse: eingetragenes Datum steht auch im Schreiben', pfd.value === D, pfd.value);
    pfd.value = '2026-01-02';
    const { box: b3 } = neu({ stelle: 'andere' });
    const f3 = b3.querySelector('input[type=date]'); f3.value = tagIn(-8); K.fire(s, f3, 'input'); await K.warte(10);
    ck('[mf-pk-sync] andere Stelle: Datum im Pflege-Schreiben unverändert', pfd.value === '2026-01-02');
    pfd.value = ''; pfd.classList.add('pp-erkannt');
    const { box: b4 } = neu({ stelle: 'pk', datum: D });
    ck('[mf-pk-sync] erkanntes Datum vor dem Bestätigen: schon im Schreiben, dort noch als „erkannt“ markiert', pfd.value === D && pfd.classList.contains('pp-erkannt'));
    b4.querySelector('.pp-datum-ok').click(); await K.warte(10);
    ck('[mf-pk-sync] bestätigt: Markierung „erkannt“ auch im Schreiben weg', pfd.value === D && !pfd.classList.contains('pp-erkannt'));
    pfd.value = '';
  }
  // 8. andere Sprache: Kasten übersetzt (vertauschte Textschlüssel fielen im Deutschen nicht auf)
  {
    K.nav(s, 'einst'); K.sprache(s, 'en'); await K.bis(() => s.d.documentElement.lang === 'en', 4000); await K.warte(30);
    const EN = require('../dist/i18n-start.js').en;
    for (const [opt, kopf] of [[{ stelle: 'andere' }, 'bp.wid.bis'], [{ einspruch: true, stelle: 'fk' }, 'bp.ein.bis'], [{ wsb: true, stelle: 'pk' }, 'bp.klage.bis']]) {
      const { box } = neu(opt);
      const f = box.querySelector('input[type=date]'); f.value = D; K.fire(s, f, 'input'); await K.warte(10);
      ck('[mf-sprache] Englisch: ' + kopf, wann(box) === EN[kopf].replace('{datum}', de(ende6)), wann(box));
    }
  }
  ck('[kette-monatsfrist] keine Skriptfehler', s.errors.length === 0, s.errors);
  ende();
})().catch((e) => { console.log('FAIL [kette-monatsfrist] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
