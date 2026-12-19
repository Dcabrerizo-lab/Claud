// [wg-reform27-check] Wohngeldreform 2027 im Check selbst (Nachprüfung Fable PR #373, Gesetzes-Wächter, Stand 15.12.2026): Bundestag-Beschluss
// 11.12.2026 (BT-Drs. 21/8284, Beschlussempfehlung 21/9694), Bundesrat 18.12.2026, Inkrafttreten geplant 01.01.2027. Bis die neuen Werte nach
// Verkündung eingepflegt und durch Fable geprüft sind (Rules.RULES.wohngeld.werte2027), gilt ab Rechendatum 01.01.2027:
//  - Karte Wohngeld: „wahrscheinlich“ → „möglich“, kein geschätzter Betrag, Hinweis wohngeld.reform27 vorn; „eher nicht“/Ausschluss bleiben;
//    Gegenprobe Rechendatum 12/2026 unverändert (Betrag, „wahrscheinlich“).
//  - Zeile Wohngeld-Höchstbetrag (Miete) mit Hinweis wgmax.reform27; Gegenprobe 2026 ohne.
//  - Wohngeld-Bescheid-Prüfung ohne Datum des Bescheids: heutiges Datum → ab 2027 Vorbehalt, 2026 nicht.
//  - Texte in 13 Sprachen und Einfacher Sprache.
// Seit 19.12.2026 sind die neuen Regeln eingepflegt und eingeschaltet (R.wogg2027, Tests [wg-27]). Dieser Test prüft die Vorsicht weiter für den
// Fall, dass der Schalter wieder aus ist (Gesetz nicht verkündet, Weitergabe nach außen): alles hier läuft mit ausgeschaltetem Schalter.
// Aufruf: UMFANG=start node scripts/build.js && node test/test-wg-reform27.js
'use strict';
const K = require('./kette-hilfe.js');
const R = require('../src/rules.js');
const W = require('../erweiterungen/bescheid-wg.js');
const fs = require('fs'), path = require('path');
R.RULES.wogg2027 = { verkuendet: false };
const { ck, ende } = K.pruefer('wg-reform27-check');
const S = { adults: 1, kids: 1, kidsU6: 1, miete: 700, heizkosten: 80, mietstufe: '3', plz: '90419', vermoegen: 500, gebJahr: 1990, einkommen: [{ art: 'lohn', b: 1800, n: 1300, p: 1 }] };
const wg = (s, heute) => R.evaluate(Object.assign({}, s, { heute })).results.find((x) => x.id === 'wohngeld');
const keys = (r) => r.tx.map((x) => x[0]);

function regeln() {
  ck('[wg-reform27-check] Vorbedingung: Schalter aus', R.wg27(2027.5) === false);
  const a = wg(S, 2026.9), b = wg(S, 2027.0), c = wg(S, 2027.5);
  ck('[wg-reform27-check] Gegenprobe 12/2026: „wahrscheinlich“ mit Betrag, kein Reform-Hinweis', a.level === 'ja' && keys(a).some((k) => /^schaetz\./.test(k)) && !keys(a).includes('wohngeld.reform27'), keys(a));
  for (const [n, r] of [['01/2027', b], ['06/2027', c]]) {
    ck(`[wg-reform27-check] ${n}: nur „möglich“, Hinweis vorn, kein Betrag, kein „wahrscheinlich“-Text`, r.level === 'vielleicht' && keys(r)[0] === 'wohngeld.reform27' && !keys(r).some((k) => /^schaetz\./.test(k)) && !keys(r).includes('wohngeld.ja'), keys(r));
  }
  const hoch = Object.assign({}, S, { einkommen: [{ art: 'lohn', b: 6000, n: 3800, p: 1 }] });
  ck('[wg-reform27-check] „eher nicht“ (Einkommen zu hoch) bleibt „eher nicht“, aber mit Hinweis auf die Reform und „Stand 2026“', wg(hoch, 2027.0).level === 'nein' && keys(wg(hoch, 2027.0))[0] === 'wohngeld.reform27nein' && keys(wg(hoch, 2027.0)).includes('wohngeld.stand2026') && !keys(wg(hoch, 2026.9)).includes('wohngeld.reform27nein'), keys(wg(hoch, 2027.0)));
  // Nachprüfung Fable PR #375 (A3)
  ck('[wg-reform27-check] 2027: Grenze/Mietenstufe direkt danach mit „Stand 2026“', (() => { const k = keys(b); const i = k.findIndex((x) => /^wohngeld\.grenze/.test(x)); return i >= 0 && k[i + 1] === 'wohngeld.stand2026'; })(), keys(b));
  ck('[wg-reform27-check] 2027: früheres „wahrscheinlich“ ohne „Grenzbereich“-Text (wohngeld.vielleicht)', !keys(b).includes('wohngeld.vielleicht'), keys(b));
  ck('[wg-reform27-check] Dezember 2026: Vorab-Hinweis für Anträge, die erst 2027 entschieden werden (§ 41 Abs. 1 WoGG); Betrag bleibt', keys(wg(S, 2026 + 11 / 12)).includes('wohngeld.reform27bald') && keys(wg(S, 2026 + 11 / 12)).some((k) => /^schaetz\./.test(k)));
  ck('[wg-reform27-check] Gegenprobe November 2026: kein Vorab-Hinweis', !keys(wg(S, 2026 + 10 / 12)).includes('wohngeld.reform27bald'));
  // Wege-Vergleich: ab 2027 kein Vorrang des Wohngelds aus alten Werten
  const P = { adults: 2, kids: 2, kidsU6: 1, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 2600, ek1Netto: 2000, brutto: 2600, netto: 2000, miete: 900, heizkosten: 80, plz: '90419', mietstufe: '4', gebJahr: 1990, vermoegen: 0, bezug: {} };
  const gg = (heute) => { const r = R.evaluate(Object.assign({}, P, { heute })); return [r.results.find((x) => x.id === 'ggeld'), r.wege && r.wege.lage]; };
  ck('[wg-reform27-check] Vorbedingung 2026: Grundsicherungsgeld nachrangig (Vorrang Wohngeld/Kinderzuschlag)', gg(2026.5)[0].hl === 'vorrang', gg(2026.5)[1]);
  ck('[wg-reform27-check] 2027: kein Vorrang aus alten Wohngeldwerten, beide Wege offen', gg(2027.0)[0].hl !== 'vorrang' && gg(2027.0)[1] === 'unklar', [gg(2027.0)[0].hl, gg(2027.0)[1]]);
  const bezug = Object.assign({}, S, { bezug: { grundsicherungsgeld: true } });
  ck('[wg-reform27-check] Ausschluss (Grundsicherungsgeld) bleibt ab 2027 unverändert', wg(bezug, 2027.0).level === 'nein');
}

function bescheid() {
  const e = (datum) => ({ datum, personen: 2, stufe: 3, bruttokalt: 600, mitglieder: [{ art: 'lohn', brutto: 1600, abzug: 30 }], bescheid: { wohngeld: 50, miete: 400 } });
  const amJahr = (jahr, fn) => { const D = global.Date, t = new D(jahr + '-02-10T12:00:00Z').getTime(); class F extends D { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } } global.Date = F; try { return fn(); } finally { global.Date = D; } };
  const r26 = amJahr(2026, () => W.pruefe(e(''), R)), r27 = amJahr(2027, () => W.pruefe(e(''), R));
  ck('[wg-reform27-check] Bescheid-Prüfung ohne Datum, heute 2026: kein Vorbehalt (Abweichung sicher)', !r26.wgReform && r26.posten.some((p) => p.wirkung === 'zuWenig'), r26.posten.map((p) => p.wirkung));
  ck('[wg-reform27-check] Bescheid-Prüfung ohne Datum, heute 2027: Vorbehalt, nur „bitte prüfen“', r27.wgReform === true && !r27.posten.some((p) => p.wirkung === 'zuWenig' || p.wirkung === 'zuViel') && !r27.zuWenigImMonat);
  const r3 = W.pruefe(e('01.01.2027'), R);
  ck('[wg-reform27-check] Bescheid-Prüfung Datum TT.MM.JJJJ (01.01.2027): Vorbehalt', r3.wgReform === true);
  ck('[wg-reform27-check] Gegenprobe Datum 31.12.2026: kein Vorbehalt (§ 41 Abs. 2 WoGG: vor Inkrafttreten entschieden)', !W.pruefe(e('2026-12-31'), R).wgReform);
}

async function oberflaeche() {
  for (const jahr of [2026, 2027]) {
    const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start' }); await K.warte(80);
    const D = s.w.Date, t = new D(jahr + '-02-10T12:00:00Z').getTime();
    class F extends D { constructor(...a) { if (a.length) super(...a); else super(t); } static now() { return t; } }
    s.w.Date = F; s.w.eval('Rules.RULES.wogg2027 = { verkuendet: false }');
    s.w.__solo.set({ adults: 1, kids: 1, kidsU6: 1, miete: '700', heizkosten: '80', plz: '90419', mietstufe: '3', ek1Art: 'lohn', ek1Brutto: '1800', ek1Netto: '1300', vermoegen: '500', gebJahr: 1990, bezug: {} }); await K.warte(30);
    const mg = s.$('mieteGrenze') ? s.$('mieteGrenze').textContent : '', hinweis = /Wohngeldreform/.test(mg);
    ck(`[wg-reform27-check] Höchstbetrag-Zeile ${jahr}: Hinweis Wohngeldreform ${jahr >= 2027 ? 'da' : 'nicht da'}`, !!mg && hinweis === (jahr >= 2027), mg.slice(0, 220));
    const k = s.d.querySelector('[data-id="wohngeld"]'), kt = k ? k.textContent.replace(/\s+/g, ' ') : '';
    ck(`[wg-reform27-check] Karte Wohngeld ${jahr}: ${jahr >= 2027 ? 'Hinweis, kein Betrag' : 'Betrag, kein Hinweis'}`, jahr >= 2027 ? /Bundestag/.test(kt) && !/€ im Monat/.test(kt.split('·')[0]) : !/Bundestag hat für 2027/.test(kt), kt.slice(0, 220));
    ck(`[wg-reform27-check] ${jahr}: keine Skriptfehler`, s.errors.length === 0, s.errors.slice(0, 2));
    s.w.close();
  }
}

function texte() {
  const L = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'lang', f), 'utf8'));
  const de = L('de.json'), ein = Object.assign({}, L('einfach/mietgrenze.json'));
  for (const k of ['t.wohngeld.reform27', 'wgmax.reform27', 't.wohngeld.reform27nein', 't.wohngeld.stand2026', 't.wohngeld.reform27bald']) {
    ck(`[wg-reform27-check] ${k}: Deutsch und Einfache Sprache`, typeof de[k] === 'string' && typeof ein[k] === 'string' && /Bundestag|2027|2026/.test(de[k]));
    for (const l of ['en', 'fr', 'tr', 'ar', 'fa', 'fa-AF', 'pl', 'ro', 'ru', 'uk', 'so', 'ps']) { const o = L(l + '.json'); ck(`[wg-reform27-check] ${k}: ${l} übersetzt, Amtsbegriff Wohngeld`, typeof o[k] === 'string' && o[k] !== de[k] && (/Wohngeld/.test(o[k]) || k === 't.wohngeld.stand2026') && /202[67]|۲۰۲[۶۷]/.test(o[k]), o[k]); }
  }
}

(async () => {
  regeln(); bescheid(); texte();
  await oberflaeche();
  ende();
})().catch((e) => { console.log('FAIL [wg-reform27-check] Abbruch: ' + (e && e.stack)); process.exit(1); });
