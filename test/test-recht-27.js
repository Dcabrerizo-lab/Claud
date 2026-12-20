// [recht-27] Funde der Fable-Rechtsprüfung vom 19.12.2026 zu den Werten 2027 und der Unterhaltsvorschuss 2027.
//  F1 Entlastungsbetrag: „bis 30. Juni nutzbar“ steht nicht mehr in § 45b SGB XI n. F. (BR-Drs. 727/26) -> keine Zusage ab 2027
//  F2 Mietenstufe: Orte mit anderem Namen in der Verordnung, Ortsteile, Inseln (Anlage zur WoGV, BR-Drs. 738/26) -> nicht die Stufe des Kreises
//  F3 Wohngeld-Bescheid mit Datum vor 2027, geprüft 2027: alte Mietenstufe (§ 41 Abs. 2 WoGG), nie ein erfundenes „zu wenig“
//  F5 25-Arbeitstage-Frist gilt 01.01. bis 30.04.2027 nicht (§ 142b Abs. 3 SGB XI n. F.)
//  F6 Verhinderungspflege durch Angehörige: Deckel ist der Höchstbetrag nach § 39, nicht der Jahresbetrag (§ 39b Abs. 3)
//  F7 Pflegegrad 1: Entlastungsbetrag in der Übersicht nur bis 30.06.2028 (§ 144 Abs. 8)
//  UVG: Mindestunterhalt 497 / 571 / 669 € (BGBl. 2026 I Nr. 376) minus Kindergeld 259 €
// Aufruf: UMFANG=start node scripts/build.js && node test/test-recht-27.js
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const R = require('../src/rules.js'), Plz = require('../src/plz.js'), BW = require('../erweiterungen/bescheid-wg.js');
Plz.init(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'plz-data.json'), 'utf8')));
let n = 0, fehler = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 500) : '')); } };
const SPR = ['de', 'en', 'fr', 'tr', 'ar', 'fa', 'fa-AF', 'pl', 'ro', 'ru', 'uk', 'so', 'ps'];
const L = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'lang', f), 'utf8'));

// ---------- UVG ----------
const uvg = (s, heute) => R.evaluate(Object.assign({ adults: 1, kids: 1, unterhaltFehlt: true, brutto: 1000, netto: 800, miete: 500, vermoegen: 0 }, s, { heute })).results.find((x) => x.id === 'uvg');
const bet = (h) => { const w = uvg({}, h).tx.find((x) => x[0] === 'uvg.ja')[1]; return [w.a, w.b, w.c].map((x) => (x && x.eur) || x); };
ck('[recht-27] UVG bis 31.12.2026: 227 / 299 / 394 €', JSON.stringify(bet(2026.99)) === '[227,299,394]', bet(2026.99));
ck('[recht-27] UVG ab 01.01.2027: 238 / 312 / 410 €', JSON.stringify(bet(2027)) === '[238,312,410]', bet(2027));
for (const [s, satz, alt] of [[{ kidsU6: 1 }, 238, 227], [{}, 312, 299], [{ kids14: 1, brutto: 1000 }, 410, 394]]) {
  const lv = (u, h) => uvg({ ...s, unterhalt: u }, h).level;
  ck(`[recht-27] UVG-Grenze ${satz} €: 1 € darunter möglich, genau auf und 1 € darüber nein; 2026 Grenze ${alt} €`, lv(satz - 1, 2027) === 'vielleicht' && lv(satz, 2027) === 'nein' && lv(satz + 1, 2027) === 'nein' && lv(alt, 2026.9) === 'nein' && lv(alt, 2027) === 'vielleicht');
}

// ---------- F2 Mietenstufen ----------
const st = (p, neu) => { const r = Plz.lookup(p, neu); return r && r.sure ? r.stufe : null; };
for (const [p, ort, a, b] of [['61348', 'Bad Homburg', 7, 7], ['25980', 'Gemeinde Sylt', 5, 6], ['16341', 'Panketal', 4, 5], ['63165', 'Mühlheim am Main', 5, 5], ['16567', 'Mühlenbecker Land', 3, 4], ['61191', 'Rosbach', 4, 4],
  ['46446', 'Emmerich', 2, 2], ['06886', 'Wittenberg', 3, 2], ['66763', 'Dillingen/Saar', 2, 2], ['27624', 'Geestland', 2, 2], ['15907', 'Lübben', 2, 2], ['66571', 'Eppelborn', null, 1], ['16352', 'Wandlitz', null, 3], ['22869', 'Schenefeld', 7, 7], ['14542', null, null, null],
  ['26548', 'Norderney', 5, 5], ['26571', 'Juist', 5, 5], ['26757', 'Borkum', 5, 5], ['26486', 'Wangerooge', 5, 5], ['26465', 'Langeoog', 5, 5], ['26474', 'Spiekeroog', 5, 5], ['26579', 'Baltrum', 5, 5], ['27498', 'Helgoland', 5, 5], ['25849', 'Pellworm', 5, 5], ['25938', 'Föhr', 5, 5], ['25946', 'Amrum', 5, 5], ['18565', 'Hiddensee', 5, 5]]) {
  if (!ort) continue;
  ck(`[plz-fest] ${p} ${ort}: Mietenstufe ab 2027 ${b}` + (a ? `, vorher ${a}` : ''), st(p, true) === b && (a == null || st(p, false) === a), [st(p, false), st(p, true)]);
}
ck('[plz-fest] Hallig Langeneß (Damm): keine feste Stufe, SoLo fragt', st('25863', true) === null);
{ // Jede Gemeinde der Verordnung kommt entweder bei einem Ort an oder steht als Alternative ihres Kreises: Der Bau meldet sonst „offen“
  const { execFileSync } = require('child_process'), os = require('os');
  for (const env of [{ PLZ_OUT: path.join(os.tmpdir(), `plz-${process.pid}.json`) }, { PLZ_OUT: path.join(os.tmpdir(), `plz27-${process.pid}.json`), WOGV_TXT: path.join(__dirname, '..', 'content', 'quellen', 'roh', 'wogv-2027.txt') }]) {
    const t = execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'build-plz-data.js')], { env: { ...process.env, ...env, ZEIGE_OFFEN: '1' }, encoding: 'utf8', maxBuffer: 1 << 26 });
    fs.unlinkSync(env.PLZ_OUT);
    // kreisfreie Städte bekommen ihre Stufe über den Kreis
    const offen = t.split('\n').filter((l) => /^offen /.test(l) && !/Offenbach am Main|Kaiserslautern|Neustadt \(a\. d\. Weinstr\.\)|Leipzig|Kiel/.test(l));
    ck('[plz-fest] keine Gemeinde der Verordnung ohne Zuordnung (' + (env.WOGV_TXT ? '2027' : '2023') + ')', offen.length === 0, offen);
  }
}
ck('[plz-alt] stufeAlt: Ehingen 2026 III, 2027 IV; selbst gewählte andere Stufe -> unbekannt', Plz.lookup('89584', false).candidates[0].stufe === 3 && Plz.lookup('89584', true).candidates[0].stufe === 4);

// ---------- F1, F5, F6: Texte ----------
for (const l of SPR) {
  const p = L(`pflege/${l}.json`), h = L(`haushalt/${l}.json`);
  for (const t of [p['pfl.pu.entl.m2.27'], p['pfl.pi.entl.2.27'], h['hb.hw.pflege.d.27']]) ck(`[recht-27] F1 ${l}: ab 2027 keine Zusage „bis 30. Juni des nächsten Jahres“`, !!t && !/30\D{0,12}(Juni|June|juin|Haziran|czerwca|iunie|июня|червня|يونيو|ژوئن|جون|Juun)(?!\D{0,6}2028)/i.test(t), t);
  ck(`[recht-27] F6 ${l}: Angehörige bis zum Höchstbetrag für Verhinderungspflege`, /\([^)]*Verhinderungspflege[^)]*\)\.$/.test(p['pfl.pu.verh.m4.27']) && p['pfl.pu.verh.m4.27'] === p['pfl.pi.verh.2.27']);
  const f = L(`ausfuellhilfe/${l === 'de' ? '_de-stand' : l}.json`)['afh.pflege.begutachtung.frist.was'];
  ck(`[recht-27] F5 ${l}: 25-Tage-Frist mit Ausnahme Januar bis April 2027`, /25/.test(f) && /2027/.test(f) && /30/.test(f), f);
}
{ const e = L('einfach/pflege-uebersicht.json'), h = L('einfach/haushalt.json');
  ck('[recht-27] F1/F6 Einfache Sprache', !/Juni(?! 2028)/.test(e['pfl.pu.entl.m2.27'] + e['pfl.pi.entl.2.27'] + h['hb.hw.pflege.d.27']) && /Betrag für Verhinderungspflege/.test(e['pfl.pu.verh.m4.27'])); }

const APP = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
// ---------- Opus-Prüfung 19.12.2026: Umstellung nur einmal, eigene Wahl bleibt ----------
{ const u = (p, pick, s) => Plz.umstellen27(p, pick, s, true), m = (p, pick) => Plz.marke27(p, pick, true);
  ck('[plz-einmal] alter Vorgang Ehingen III -> IV, danach Merker, kein zweites Umstellen', u('89584', 'Ehingen an der Donau|Alb-Donau-Kreis|3', '3').stufe === '4' && m('89584', '') === '27' && u('89584', '27', '3') === null);
  let falsch = []; const D = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'plz-data.json'), 'utf8'));
  for (const p of Object.keys(D.plz)) for (const c of Plz.lookup(p, true).candidates) { const k = `${c.label}|${c.kreis}|${c.stufe}`; if (c.stufe && (m(p, k) !== k || u(p, k, String(c.stufe)) !== null)) falsch.push(p + ' ' + k); }
  ck('[plz-einmal] jeder 2027 gewählte Ort bleibt stehen (alle PLZ)', falsch.length === 0, falsch.slice(0, 5));
  ck('[plz-einmal] vor 2027 kein Merker', Plz.marke27('89584', '', false) === ''); }
{ // Fund 5/7: alte Stufe unbekannt -> kein erfundenes „zu wenig“; Übergang ohne Begründung im Schreiben
  const r = BW.rechne({ personen: 1, stufe: 4, bruttokalt: 900, mitglieder: [{ art: 'rente', brutto: 1100, abzug: 10 }], datum: '2027-01-20' }, R, { jahr: 2026 });
  const x = BW.pruefe({ personen: 1, stufe: 5, stufeAltOffen: true, bruttokalt: 900, mitglieder: [{ art: 'rente', brutto: 1100, abzug: 10 }], datum: '2027-01-20', bescheid: { miete: r.miete, einkommen: r.einkommen, wohngeld: r.wohngeld } }, R);
  ck('[wg-stufe-alt] alte Stufe unbekannt: Bescheid nach der Stufe darunter nur „bitte prüfen“, ohne Grund fürs Schreiben', !x.posten.some((p) => p.wirkung === 'zuWenig') && x.posten.some((p) => p.frageRs === 'wguebergang') && !x.posten.some((p) => p.frageRs === 'wguebergang' && p.grund) && !(x.gruende || []).some((p) => p.grund && p.frageRs === 'wguebergang'), x.posten.map((p) => [p.key, p.wirkung, p.grund])); }

// ---------- F7 ----------
const entl = (pg, h) => R.pflegeFuer(pg, h).find((x) => x.id === 'entl');
ck('[recht-27] F7 Pflegegrad 1: Entlastungsbetrag bis Juni 2028 (Bestand), ab Juli 2028 nicht mehr; Pflegegrad 2 weiter', entl(1, 2026.9).wert === 131 && entl(1, 2027).wert === 393 && entl(1, 2028.49).wert === 393 && !entl(1, 2028.5) && entl(2, 2028.5).wert === 393);

// ---------- F3: Rechnung ----------
const fall = (x) => ({ personen: 1, stufe: 4, stufeAlt: 3, bruttokalt: 900, mitglieder: [{ art: 'rente', brutto: 1100, abzug: 10 }], ...x });
const probe = (datum, stufe, jahr) => { // richtiger Bescheid nach dem Recht des Jahres
  const r = BW.rechne(fall({ datum, stufe, stufeAlt: undefined }), R, { jahr });
  return BW.pruefe(fall({ datum, bescheid: { miete: r.miete, einkommen: r.einkommen, wohngeld: r.wohngeld } }), R);
};
{ const a = probe('2027-01-20', 3, 2026), b = probe('2027-01-20', 4, 2027);
  ck('[wg-stufe-alt] Bescheid vom Januar 2027 für Monate davor (alte Stufe III): nie „zu wenig“, sondern Frage nach dem Zeitraum', !(a.zuWenigImMonat > 0) && !a.posten.some((p) => p.wirkung === 'zuWenig'), a.posten.map((p) => [p.key, p.wirkung]));
  ck('[wg-stufe-alt] Bescheid nach neuem Recht (Stufe IV) passt', b.posten.every((p) => p.wirkung === 'passt' || p.wirkung === 'ok'), b.posten.map((p) => [p.key, p.wirkung]));
  const r = BW.rechne(fall({ datum: '2027-01-20', stufeAlt: undefined }), R), c = BW.pruefe(fall({ datum: '2027-01-20', bescheid: { miete: r.miete, einkommen: r.einkommen + 400, wohngeld: 60 } }), R);
  ck('[wg-stufe-alt] Gegenprobe: eingebauter Fehler (Einkommen 400 € zu hoch) wird weiter gefunden', c.posten.some((p) => p.wirkung === 'zuWenig'), c.posten.map((p) => [p.key, p.wirkung])); }

// ---------- F3: Oberfläche im Januar 2027 ----------
(async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'solo-start.html'), 'utf8'), mem = { 'lotse.ack': '1' };
  const dom = new JSDOM(html, { runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start', beforeParse(w) {
    const E = w.Date, v = E.UTC(2027, 0, 20, 10) - E.now();
    w.Date = class extends E { constructor(...a) { if (a.length) super(...a); else super(E.now() + v); } static now() { return E.now() + v; } };
    w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
    Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, x) => { mem[k] = String(x); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
    Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
  } });
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id), klick = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const warte = (ms) => new Promise((r) => setTimeout(r, ms)), setze = (id, v) => { $(id).value = v; for (const a of ['input', 'change']) $(id).dispatchEvent(new w.Event(a, { bubbles: true })); };
  await warte(50);
  ck('[wg-stufe-alt] Testuhr steht auf Januar 2027', w.eval('new Date().getFullYear()') === 2027); // testguete: ok Testuhr
  w.__solo.set({ adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 1100, ek1Netto: 980, miete: 700, heizkosten: 80, plz: '89584', mietstufe: '4', plzPick: 'Ehingen an der Donau|Alb-Donau-Kreis|4', vermoegen: 0, gebJahr: 1950 });
  klick($('goBriefe')); klick($('brief-wg')); klick($('elSelbst')); await warte(30);
  const ohne = $('wg-stufe').value; setze('wg-datum', '2026-12-10'); const alt = $('wg-stufe').value; setze('wg-datum', '2027-01-15'); const neu = $('wg-stufe').value;
  ck('[wg-stufe-alt] Vorbelegte Mietenstufe nach dem Datum des Bescheids: ohne Datum IV, 10.12.2026 III, 15.01.2027 IV', [ohne, alt, neu].join() === '4,3,4', [ohne, alt, neu]);
  const lese = () => w.eval('typeof Rules') && [...d.querySelectorAll('#wg-erg')].map((x) => x.textContent).join(' ');
  // Opus-Prüfung 19.12.2026, Fund 3: Im Bescheid von 2026 steht IV, der Nutzer wählt IV -> gerechnet wird mit IV, nicht mit III
  setze('wg-datum', '2026-12-10'); setze('wg-kalt', 900); setze('wg-b-miete', 400); const e3 = lese(); setze('wg-stufe', '4'); const e4 = lese();
  ck('[wg-stufe-alt] Selbst gewählte Stufe wird auch gerechnet (III und IV geben verschiedene Ergebnisse)', e3 !== e4 && $('wg-stufe').value === '4', [e3.slice(0, 200), e4.slice(0, 200)]);
  setze('wg-stufe', '3'); setze('wg-datum', '2027-01-16');
  ck('[wg-stufe-alt] Selbst gewählte Stufe bleibt stehen', $('wg-stufe').value === '3', $('wg-stufe').value);
  // Fund 4: Datum von Hand 2026, dann Brief von 2027 -> Stufe IV; Brief von 2026 -> Stufe III
  const brief = async (datum) => { klick($('goBriefe')); klick($('brief-wg')); w.__r9 = datum; w.eval("PruefpaketLesen.fuelle('wg', { felder: {}, datum: __r9 }, { erwachsene: [], kinder: [], stufe: '4', stufeAlt: '3' })"); await warte(20); return $('wg-stufe').value; }; // echter neuer Brief; „Werte selbst eingeben“ behält die eigene Wahl (Prüfrunde 9)
  const s27 = await brief('2027-01-12'), s26 = await brief('2026-12-10');
  ck('[wg-stufe-alt] Neuer Brief: Stufe richtet sich wieder nach dem Datum', [s27, s26].join() === '4,3', [s27, s26]);
  // Fund 1: gewählter Ort bleibt beim erneuten Aufbau stehen; von Hand gewählte alte Stufe wird nicht still ersetzt
  const BB = [String(st('71032', false)), String(st('71032', true))];
  const zustand = () => [$('mietstufe').value, w.__solo.state().plzPick];
  w.__solo.set({ adults: 1, kids: 0, plz: '16356', mietstufe: '2', plzPick: 'Seefeld|Landkreis Barnim|2', miete: 500 }); const z1 = zustand(); w.__solo.set(w.__solo.state()); const z2 = zustand();
  ck('[plz-einmal] 16356 Seefeld (Stufe bleibt II): Wahl bleibt nach erneutem Laden', z1.join() === '2,Seefeld|Landkreis Barnim|2' && z2.join() === z1.join(), [z1, z2]);
  w.__solo.set({ adults: 1, kids: 0, plz: '71032', mietstufe: BB[0], plzPick: '', miete: 500 }); const z3 = zustand(); $('mietstufe').value = BB[0]; $('mietstufe').dispatchEvent(new w.Event('change', { bubbles: true })); w.__solo.set(w.__solo.state()); const z4 = zustand();
  ck('[plz-einmal] Böblingen: alter Vorgang bekommt die neue Stufe; danach von Hand gewählte alte Stufe bleibt', BB[0] !== BB[1] && z3[0] === BB[1] && z4[0] === BB[0], [BB, z3, z4]);
  // Fund 2: Pflegegeld mit Betrag im Ergebnisblatt auch 2027
  ck('[recht-27] Ergebnisblatt und einfache Version kennen die Pflege-Sätze ab 2027', /'pflege\.pg1neu', 'pflege\.pg2neu'/.test(APP) && /pflege\\\.pg2\(neu\)\?/.test(APP));
  w.close();
  console.log(fehler ? `${fehler} von ${n} Prüfungen fehlgeschlagen` : `Recht 2027 (Funde der Rechtsprüfung, Unterhaltsvorschuss): ${n} Prüfungen bestanden`);
  process.exit(fehler ? 1 : 0);
})();
