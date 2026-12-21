// [kette-andere-brief] „Anderer Brief“ in „Brief prüfen“ (erweiterungen/vorschau.js zeigeAndere) und Rechtsbehelf im Frist-Kasten
// (monatsFrist) an Stellen, die die übrigen Ablauf-Tests nicht sehen. Gebaute Start-Fassung (JSDOM). Qualitätstor Punkt 3, Vollerhebung
// vorschau.js (Issue #409). Fehlerarten „falsche Frist“, „falscher Rechtsbehelf“ (ernst):
//  - Bescheid mit Monatsfrist auch als „innerhalb von 1 Monat“ → Frist-Kasten mit Bescheiddatum statt bloßer Fristzeile
//  - private Pflegeversicherung: Hinweis ohne Monatsfrist; feste Frist im Brief bleibt merkbar
//  - mehrere Fristen: erste oben, die übrigen unter „Weitere Fristen im Brief“; „Frist merken“ speichert Tag (zweistellig) und Art
//    (Zahlung, Widerspruch, sonst allgemeine Frist); Frist ohne festen Tag („2 Wochen“): kein Knopf, kein Skriptfehler
//  - Mahn- und Vollstreckungsbescheid: nur der Knopf mit dem Tag der Zustellung, nie der feste Tag aus dem Brief
//  - „Das sieht aus wie …“ nur bei Briefarten mit eigener Prüfung (nie „undefined“, z. B. Kindergeld)
//  - Kindergeld nach dem BKGG ohne Fristzeile: Widerspruch aus dem Brieftext, nicht Einspruch
// Aufruf: node test/test-kette-andere-brief.js
'use strict';
const K = require('./kette-hilfe.js');
const { ck, ende } = K.pruefer('kette-andere-brief');
const DE = require('../dist/i18n-start.js').de;
const de = (s) => s.split('-').reverse().join('.');

(async () => {
  const mem = { 'lotse.ack': '1' };
  const s = K.seite(mem, { fassung: 'start' });
  await K.warte(80);
  const A = s.w.PruefpaketAndere, PF = s.w.PruefpaketFrist, F = s.w.eval('typeof Fristen !== "undefined" ? Fristen : null');
  ck('„Anderer Brief“ und Frist-Kasten in der Start-Fassung vorhanden', !!A && typeof A.zeige === 'function' && !!PF && !!F);
  const zeige = (text, mitWechsel) => { const box = s.d.createElement('div'); s.d.body.appendChild(box); const gew = []; A.zeige(text, { box, wechseln: mitWechsel === false ? null : (a) => gew.push(a) }); return { box, gew }; };
  const merken = (box) => [...box.querySelectorAll('button.fri-merken-btn')];
  // nur die seit dem letzten leeren() neu gemerkten Fristen (die Liste im Ordner bleibt bestehen)
  const alle = () => JSON.parse(mem['lotse.fristliste'] || '{"e":[]}').e;
  let vorher = new Set();
  const leeren = () => { vorher = new Set(alle().map((e) => e.id)); };
  const gemerkt = () => alle().filter((e) => !vorher.has(e.id));
  const t = (b) => b.textContent.replace(/\s+/g, ' ');

  // 1. Monatsfrist als „1 Monat“: Frist-Kasten mit dem Datum des Bescheids
  {
    const { box } = zeige('Deutsche Rentenversicherung Bund\nBescheid\nDatum: 01.12.2026\nGegen diesen Bescheid kann innerhalb von 1 Monat nach Bekanntgabe Widerspruch erhoben werden.');
    ck('„innerhalb von 1 Monat“: Frist-Kasten mit Datumsfeld (Bescheiddatum vorgeschlagen), keine bloße Fristzeile', !!box.querySelector('.pp-mf input[type=date]') && box.querySelector('.pp-mf input[type=date]').value === '2026-12-01' && !/Frist im Brief:/.test(t(box)), t(box).slice(0, 200));
    const ok = box.querySelector('.pp-datum-ok'); if (ok) { ok.click(); await K.warte(10); }
    const soll = DE['bp.wid.bis'].replace('{datum}', de(F.widerspruch({ datum: '2026-12-01' }).fristende));
    ck('… bestätigt: „Widerspruch bis …“', !!box.querySelector('.frist-wann') && box.querySelector('.frist-wann').textContent === soll, box.querySelector('.frist-wann') && box.querySelector('.frist-wann').textContent);
  }
  // 2. Private Pflegeversicherung: Hinweis, keine Monatsfrist; ihre feste Frist bleibt merkbar
  {
    const { box } = zeige('Ihre private Pflegepflichtversicherung\nGutachten von Medicproof\nBitte senden Sie den Fragebogen bis zum 20.01.2027 zurück.');
    ck('private Pflegeversicherung: Hinweis, kein Datumsfeld, kein „Widerspruch bis“', !!box.querySelector('.pp-pv') && !box.querySelector('.pp-mf input[type=date]') && !/Widerspruch bis/.test(t(box)), t(box).slice(0, 200));
    leeren(); const k = merken(box); if (k.length) { k[0].click(); await K.warte(20); }
    const e = gemerkt();
    ck('… feste Frist gemerkt: allgemeine Frist zum 20.01.2027', k.length === 1 && e.length === 1 && e[0].art === 'frist' && e[0].bis === '2027-01-20', e);
  }
  // 3. Mehrere Fristen, fester Tag, Art der Frist
  {
    const { box } = zeige('Stadtwerke Musterstadt\nBitte zahlen Sie den Betrag bis zum 5.1.2027.\nBitte reichen Sie die Unterlagen bis zum 22.01.2027 ein.');
    const det = box.querySelector('details');
    ck('zwei Fristen: erste oben, zweite unter „Weitere Fristen im Brief“', /Frist im Brief: 5\.1\.2027/.test(t(box)) && !!det && /Weitere Fristen im Brief/.test(det.textContent) && /22\.01\.2027/.test(det.textContent) && !/5\.1\.2027/.test(det.textContent), t(box).slice(0, 300));
    leeren(); const k = merken(box); if (k.length) { k[0].click(); await K.warte(20); }
    const e = gemerkt();
    ck('… „Frist merken“: Zahlung, Tag zweistellig (2027-01-05)', k.length === 1 && e.length === 1 && e[0].art === 'zahl' && e[0].bis === '2027-01-05', e);
    const { box: b1 } = zeige('Stadtwerke Musterstadt\nBitte reichen Sie die Unterlagen bis zum 22.01.2027 ein.');
    ck('eine Frist: keine „Weiteren Fristen“', !b1.querySelector('details') && /Frist im Brief: 22\.01\.2027/.test(t(b1)));
    leeren(); const k1 = merken(b1); if (k1.length) { k1[0].click(); await K.warte(20); }
    ck('… allgemeine Frist', k1.length === 1 && gemerkt().length === 1 && gemerkt()[0].art === 'frist' && gemerkt()[0].bis === '2027-01-22', gemerkt());
    const { box: b2 } = zeige('Hausverwaltung Muster\nGegen die Kündigung können Sie bis zum 31.01.2027 Widerspruch einlegen.');
    leeren(); const k2 = merken(b2); if (k2.length) { k2[0].click(); await K.warte(20); }
    ck('Widerspruch mit festem Tag (kein Bescheid): Art Widerspruch', k2.length === 1 && gemerkt().length === 1 && gemerkt()[0].art === 'wid' && gemerkt()[0].bis === '2027-01-31', gemerkt());
    const f0 = s.errors.length;
    const { box: b3 } = zeige('Bitte reichen Sie die Unterlagen innerhalb von 2 Wochen ein.');
    ck('Frist ohne festen Tag („2 Wochen“): angezeigt, kein „Frist merken“, kein Skriptfehler', /Frist im Brief: 2 Wochen/.test(t(b3)) && merken(b3).length === 0 && s.errors.length === f0, s.errors.slice(f0));
  }
  // 4. Mahn- und Vollstreckungsbescheid: nur Knopf mit dem Tag der Zustellung (gelber Umschlag), nie der feste Tag aus dem Brief
  for (const [name, text, art] of [
    ['Mahnbescheid', 'Amtsgericht Coburg – Mahngericht\nMahnbescheid\nAntragsgegner: Max Muster\nWiderspruch bis zum 15.01.2027 nach Zustellung.', 'mb'],
    ['Vollstreckungsbescheid', 'Amtsgericht Coburg\nVollstreckungsbescheid\nAuf der Grundlage des Mahnbescheids. Einspruch bis zum 15.01.2027 möglich.', 'vb']]) {
    const { box } = zeige(text);
    const k = merken(box);
    ck(name + ': genau ein „Frist merken“, mit Feld für den Tag der Zustellung', k.length === 1 && !!k[0].closest('.fri-merken').querySelector('input[type=date]'), k.length);
    leeren();
    const feld = k[0] && k[0].closest('.fri-merken').querySelector('input[type=date]');
    if (feld) { feld.value = '2026-12-10'; K.fire(s, feld, 'input'); K.fire(s, feld, 'change'); k[0].click(); await K.warte(20); }
    const e = gemerkt();
    ck(name + ': gemerkt ab Zustellung, nicht der Tag aus dem Brief', e.length === 1 && e[0].art === art && e[0].basis && e[0].basis.zugang === '2026-12-10' && e[0].bis !== '2027-01-15', e);
  }
  // 5. „Das sieht aus wie …“ nur bei Briefarten mit eigener Prüfung
  {
    const kg = 'Familienkasse Bayern Nord\nBescheid über Kindergeld\nDatum: 01.12.2026\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Einspruch eingelegt werden.\n§ 62 EStG';
    const { box } = zeige(kg);
    ck('Kindergeld (keine eigene Prüfung): kein „Das sieht aus wie“, nie „undefined“', !/Das sieht aus wie/.test(t(box)) && !/undefined/.test(t(box)), t(box).slice(-300));
    const wg = 'Stadt Musterstadt – Wohngeldstelle\nWohngeldbescheid\nDatum: 01.12.2026\nWohngeld in Höhe von 210,00 Euro monatlich.\nGegen diesen Bescheid kann innerhalb eines Monats Widerspruch erhoben werden.';
    const { box: b2, gew } = zeige(wg);
    const knopf = [...b2.querySelectorAll('button')].find((b) => b.textContent === 'Diesen Brief genauer prüfen');
    ck('Wohngeldbescheid: „Das sieht aus wie: Wohngeldbescheid“ mit Knopf', /Das sieht aus wie: Wohngeldbescheid\./.test(t(b2)) && !!knopf, t(b2).slice(-300));
    if (knopf) knopf.click();
    ck('… Knopf wechselt zur Wohngeld-Prüfung', gew.length === 1 && gew[0] === 'wg', gew);
    const { box: b3 } = zeige(wg, false);
    ck('… ohne Wechsel-Möglichkeit: kein Knopf', !/Das sieht aus wie/.test(t(b3)));
  }
  // 6. Kindergeld nach dem BKGG (Widerspruch, Sozialgericht) ohne Fristzeile: Rechtsbehelf aus dem Brieftext
  {
    const box = s.d.createElement('div'); s.d.body.appendChild(box);
    const text = 'Familienkasse Bayern Nord\nBescheid über Kindergeld nach dem Bundeskindergeldgesetz\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden. Klage beim Sozialgericht.';
    PF.monat(box, { einspruch: true, text, stelle: 'fk' });
    const feld = box.querySelector('input[type=date]'); feld.value = '2026-12-01'; K.fire(s, feld, 'input'); await K.warte(10);
    const soll = DE['bp.wid.bis'].replace('{datum}', de(F.widerspruch({ datum: '2026-12-01' }).fristende));
    ck('BKGG ohne Fristzeile: „Widerspruch bis …“, nicht Einspruch', box.querySelector('.frist-wann') && box.querySelector('.frist-wann').textContent === soll, box.querySelector('.frist-wann') && box.querySelector('.frist-wann').textContent);
    const box2 = s.d.createElement('div'); s.d.body.appendChild(box2);
    PF.monat(box2, { einspruch: true, text: 'Familienkasse Bayern Nord\nBescheid über Kindergeld\nGegen diesen Bescheid kann innerhalb eines Monats Einspruch eingelegt werden.', stelle: 'fk' });
    const f2 = box2.querySelector('input[type=date]'); f2.value = '2026-12-01'; K.fire(s, f2, 'input'); await K.warte(10);
    ck('Gegenprobe Einkommensteuergesetz: „Einspruch bis …“', box2.querySelector('.frist-wann') && box2.querySelector('.frist-wann').textContent === DE['bp.ein.bis'].replace('{datum}', de(F.widerspruch({ datum: '2026-12-01' }).fristende)));
  }
  ck('keine Skriptfehler', s.errors.length === 0, s.errors);
  ende();
})().catch((e) => { console.log('FAIL [kette-andere-brief] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
