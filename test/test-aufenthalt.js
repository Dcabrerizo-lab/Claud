// Aufenthalt „Asylverfahren oder Duldung“ (aufenthalt = 'asyl'): Ausschlüsse und Hinweise je Karte, jede Erwartung aus dem Gesetz
// (alle Fundstellen am 20.11.2026 auf gesetze-im-internet.de bzw. gesetze-bayern.de abgerufen):
//  - WBS: § 27 Abs. 2 WoFG, Art. 14 Abs. 2 BayWoFG -> „unwahrscheinlich“ mit Hinweis auf Ausnahmen (Entscheidung David, 20.11.2026)
//  - Wohngeld: § 3 Abs. 5 Satz 1 Nr. 2 und 4 WoGG (Duldung, Gestattung berechtigt), § 7 Abs. 1 Satz 1 Nr. 8 WoGG (nur AsylbLG-Bezug schließt aus)
//  - Bildung und Teilhabe: § 3 Abs. 4 AsylbLG -> nie „nein“ allein wegen Asyl
//  - BAföG: § 8 Abs. 2a und 3 BAföG; BAB: § 60 Abs. 3 SGB III; Arbeitslosengeld: § 138 Abs. 5 Nr. 1 SGB III
//  - Hilfe zur Pflege: § 23 Abs. 2 SGB XII; Eingliederungshilfe: § 100 Abs. 2 SGB IX; Kindergeld bei Behinderung: § 62 Abs. 2 EStG
//  - Ausweis: § 2 Abs. 2 SGB IX („rechtmäßig“), BSG 29.04.2010, B 9 SB 2/09 R; Landesblindengeld: § 9 Abs. 1 AsylbLG („vergleichbare Landesgesetze“)
//  - EU ohne Arbeit unter 5 Jahren: Hilfe zur Pflege, Blindenhilfe § 23 Abs. 3 SGB XII; BAföG § 8 Abs. 1 Nr. 2 bis 4 BAföG
//  - Krankengeld bei Rente: § 50 Abs. 1 und 2 SGB V
//  - Einkommensart Asylbewerberleistungen: Wohngeld § 7 Abs. 1 Satz 1 Nr. 8 WoGG, Bildung und Teilhabe § 3 Abs. 4 AsylbLG, Kita § 90 Abs. 4
//    SGB VIII, Rundfunk § 4 Abs. 1 Nr. 4 RBeitrStV (bravors.brandenburg.de/vertraege/rbstv/5, Abruf 20.11.2026)
'use strict';
const R = require('./rules-de.js');
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : JSON.stringify(x)); } };
const base = { adults: 1, kids: 0, young: 0, brutto: 0, brutto2: '', netto: '', miete: 0, vermoegen: 0, gebJahr: 1990, heute: 2026.8, bezug: {} };
const res = (o) => { const m = {}; R.evaluate({ ...base, ...o }).results.forEach((x) => { m[x.id] = x; }); return m; };
const keys = (x) => x.tx.map((a) => a[0]);
// Gleicher Haushalt ohne und mit Asyl
const paar = (o, id) => [res(o)[id], res({ ...o, aufenthalt: 'asyl' })[id]];

// Wohnberechtigungsschein
for (const land of ['', 'BY', 'NW', 'BE']) {
  const [o, a] = paar({ art1: 'lohn', brutto: 900, netto: 700, miete: 500, bundesland: land }, 'wbs');
  ck('[wbs-asyl] WBS bei Asyl „unwahrscheinlich“ mit Hinweis auf Ausnahmen und Wohnungsamt (' + (land || 'ohne Land') + ')', o.level === 'ja' && a.level === 'nein' && keys(a)[0] === 'wbs.asyl', [o.level, a]);
}

// Wohngeld: nicht pauschal ausgeschlossen, höchstens „möglich“
{
  const hh = { adults: 1, kids: 2, kidsU6: 1, art1: 'lohn', brutto: 2300, netto: 1700, miete: 850, mietstufe: '4' };
  const [o, a] = paar(hh, 'wohngeld');
  ck('[wg-asyl] Wohngeld bei Asyl und Arbeit ohne Asylbewerberleistungen: normal gerechnet, auch „wahrscheinlich“ (§ 3 Abs. 5 WoGG), Hinweis vorn', o.level === 'ja' && a.level === 'ja' && keys(a)[0] === 'wohngeld.asyl', [o.level, a.level, keys(a)]);
  const [o2, a2] = paar({ ...hh, brutto: 9000, netto: 6000 }, 'wohngeld');
  ck('[wg-asyl] Wohngeld bei Asyl und hohem Einkommen: bleibt „unwahrscheinlich“', o2.level === 'nein' && a2.level === 'nein');
}

// Bildung und Teilhabe
{
  const [o, a] = paar({ adults: 2, kids: 2, kidsU6: 1, art1: 'ohne', brutto: 0, netto: 0, miete: 700 }, 'but');
  ck('[but-asyl] Bildung und Teilhabe bei Asyl mit Kindern: „möglich“ (§ 3 Abs. 4 AsylbLG), nicht „nein“', a.level === 'vielleicht' && keys(a)[0] === 'but.asyl' && keys(a).includes('but.kita'), [o.level, a]);
  ck('[but-asyl] Bildung und Teilhabe bei Asyl ohne Kinder: nein', res({ aufenthalt: 'asyl' }).but.level === 'nein');
}

// BAföG
{
  const [o, a] = paar({ adults: 2, kids: 0, young: 1, ausbildung: 'kind', art1: 'lohn', brutto: 1200, netto: 950 }, 'bafoeg');
  ck('[bafoeg-asyl] BAföG bei Asyl: „wahrscheinlich“ wird „möglich“ mit Hinweis (Gestattung, Duldung erst nach 15 Monaten)', o.level === 'ja' && a.level === 'vielleicht' && keys(a)[0] === 'bafoeg.asyl', [o.level, a]);
}

// Berufsausbildungsbeihilfe
{
  const a = res({ ausbildung: 'ich', babBetrieb: true, babWohnt: true, aufenthalt: 'asyl' }).bab;
  const k = res({ adults: 2, young: 1, ausbildung: 'kindBetrieb', aufenthalt: 'asyl' }).bab;
  const o = res({ ausbildung: 'ich', babBetrieb: true, babWohnt: true }).bab;
  ck('[bab-asyl] BAB bei Asyl: „möglich“ mit Hinweis (Gestattung nein, Duldung nach 15 Monaten, § 60 Abs. 3 SGB III)', a.level === 'vielleicht' && keys(a)[0] === 'bab.asyl' && k.level === 'vielleicht' && keys(k)[0] === 'bab.asyl' && !keys(o).includes('bab.asyl'), [a, k]);
}

// Hilfe zur Pflege
{
  const hh = { art1: 'rente', brutto: 900, netto: 900, miete: 500, gebJahr: 1950, pflegegrad: '3' };
  const [o, a] = paar(hh, 'hzp');
  ck('[hzp-asyl] Hilfe zur Pflege bei Asyl: „möglich“ mit eigenem Hinweis statt Einkommensgrenze', o.level === 'vielleicht' && keys(o)[0] === 'hzp.unter' && a.level === 'vielleicht' && keys(a)[0] === 'hzp.asyl', [keys(o), keys(a)]);
  const [, av] = paar({ ...hh, vermoegen: 40000 }, 'hzp');
  ck('[hzp-asyl] Hilfe zur Pflege bei Asyl und hohem Vermögen: nein', av.level === 'nein');
}

// Eingliederungshilfe
{
  const [o, a] = paar({ bhPerson: 'ich', gdb: '80' }, 'eingl');
  ck('[eingl-asyl] Eingliederungshilfe bei Asyl: eigener Hinweis (§ 100 Abs. 2 SGB IX, 36 Monate)', keys(o)[0] === 'eingl.erw' && a.level === 'vielleicht' && keys(a)[0] === 'eingl.asyl', [keys(o), keys(a)]);
}

// Kindergeld bei Behinderung
{
  const [o, a] = paar({ adults: 2, bhPerson: 'erwVor25', bhSelbst: true, gdb: '80' }, 'kgBeh');
  ck('[kgbeh-asyl] Kindergeld bei Behinderung und Asyl: höchstens „möglich“ wie Kindergeld (§ 62 Abs. 2 EStG)', o.level === 'ja' && a.level === 'vielleicht' && keys(a)[0] === 'kindergeld.asyl', [o.level, a]);
}

// Arbeitslosengeld
{
  const [o, a] = paar({ art1: 'ohne', arbeitSit: 'arbeitslos', algZeit: true, lohnVorher: 2800 }, 'alg1');
  ck('[alg-asyl] Arbeitslosengeld bei Asyl: höchstens „möglich“ mit Hinweis auf Arbeitserlaubnis (§ 138 Abs. 5 Nr. 1 SGB III)', o.level === 'ja' && a.level === 'vielleicht' && keys(a)[0] === 'alg1.asyl', [o.level, a]);
}

// Landesblindengeld und Schwerbehindertenausweis
for (const land of ['', 'NW']) {
  const [o, a] = paar({ bhPerson: 'ich', gdb: '100', blind: 'blind', bundesland: land }, 'blindengeld');
  ck('[blindengeld-asyl] Landesblindengeld bei Asyl: höchstens „möglich“ (§ 9 Abs. 1 AsylbLG unklar) (' + (land || 'Bayern') + ')', o.level === 'ja' && a.level === 'vielleicht' && keys(a)[0] === 'blindengeld.asyl', [o.level, a]);
}
{
  const [o, a] = paar({ bhPerson: 'ich', gdb: '60' }, 'ausweis');
  ck('[ausweis-asyl] Schwerbehindertenausweis bei Asyl: höchstens „möglich“ (§ 2 Abs. 2 SGB IX „rechtmäßig“)', o.level === 'ja' && a.level === 'vielleicht' && keys(a)[0] === 'ausweis.asyl', [o.level, a]);
}

// EU-Bürger ohne Arbeit, unter 5 Jahren (euAusschluss): Hilfe zur Pflege und Blindenhilfe wie Grundsicherung im Alter
// (§ 23 Abs. 3 SGB XII, https://www.gesetze-im-internet.de/sgb_12/__23.html, Abruf 20.11.2026)
{
  const eu = { art1: 'rente', brutto: 700, netto: 700, miete: 450, gebJahr: 1950, pflegegrad: '3', bhPerson: 'ich', gdb: '100', blind: 'blind', aufenthalt: 'eu' };
  const ohne = res({ ...eu, euArbeit: 'nein', euJahre: 'unter5' }), arbeit = res({ ...eu, euArbeit: 'ja', euJahre: 'unter5' }), fuenf = res({ ...eu, euArbeit: 'nein', euJahre: 'ab5' });
  for (const id of ['hzp', 'blh']) {
    ck('[' + id + '-eu] ' + id + ' bei EU ohne Arbeit unter 5 Jahren: gleiche Stufe wie Grundsicherung im Alter, Hinweis § 23 Abs. 3 SGB XII', ohne[id].level === 'nein' && ohne[id].level === ohne.gsa.level && keys(ohne[id])[0] === 'sh.eu', [ohne[id], ohne.gsa.level]);
    ck('[' + id + '-eu] ' + id + ' bei EU mit Arbeit oder nach 5 Jahren: kein Ausschluss', arbeit[id].level !== 'nein' && fuenf[id].level !== 'nein' && !keys(arbeit[id]).includes('sh.eu'), [arbeit[id], fuenf[id]]);
  }
}

// BAföG bei EU-Bürgern ohne Arbeit: höchstens „möglich“ (§ 8 Abs. 1 Nr. 2 bis 4 BAföG)
{
  const hh = { adults: 2, kids: 0, young: 1, ausbildung: 'kind', art1: 'ohne', brutto: 0, netto: 0, miete: 600, aufenthalt: 'eu' };
  const o = res({ ...hh, aufenthalt: '' }).bafoeg, a = res({ ...hh, euArbeit: 'nein', euJahre: 'unter5' }).bafoeg, j = res({ ...hh, euArbeit: 'ja' }).bafoeg;
  ck('[bafoeg-eu] BAföG bei EU ohne Arbeit: „wahrscheinlich“ wird „möglich“ mit Hinweis', o.level === 'ja' && a.level === 'vielleicht' && keys(a)[0] === 'bafoeg.eu', [o.level, a]);
  ck('[bafoeg-eu] BAföG bei EU mit Arbeit: kein Hinweis', !keys(j).includes('bafoeg.eu'), j);
}

// Krankengeld bei Rente (§ 50 Abs. 1 und 2 SGB V, https://www.gesetze-im-internet.de/sgb_5/__50.html, Abruf 20.11.2026)
{
  const hh = { arbeitSit: 'krank', krankWochen: 'laeuft', lohnVorher: 2800 };
  const l = res({ ...hh, art1: 'lohn', brutto: 2800, netto: 2000 }).krankengeld, r = res({ ...hh, art1: 'rente', brutto: 1200, netto: 1200 }).krankengeld;
  ck('[krank-rente] Krankengeld mit Lohn: „wahrscheinlich“', l.level === 'ja' && !keys(l).includes('krank.rente'), l);
  ck('[krank-rente] Krankengeld bei Rente: höchstens „möglich“, Hinweis vorn (Vollrente endet, Teilrente gekürzt)', r.level === 'vielleicht' && /^krank\.rente(27)?$/.test(keys(r)[0]), r);
}

// Einkommensart „Asylbewerberleistungen“ (nur mit Aufenthalt „asyl“)
{
  const hh = { adults: 1, kids: 2, kidsU6: 1, art1: 'asylblg', brutto: 0, netto: 0, miete: 600, mietstufe: '3', aufenthalt: 'asyl' };
  const b = res(hh), ohneAsyl = res({ ...hh, aufenthalt: '' });
  ck('[asyl-bezug] Wohngeld bei Asylbewerberleistungen: „unwahrscheinlich“, Hinweis Sozialamt (§ 7 Abs. 1 Satz 1 Nr. 8 WoGG)', b.wohngeld.level === 'nein' && keys(b.wohngeld)[0] === 'wohngeld.asylBezug', b.wohngeld);
  ck('[asyl-bezug] Bildung und Teilhabe bei Asylbewerberleistungen: „bekommst du“ über das Sozialamt, Kita ohne Beitrag (§ 3 Abs. 4 AsylbLG, § 90 Abs. 4 SGB VIII)', b.but.level === 'ja' && keys(b.but)[0] === 'but.asylBezug' && keys(b.but).includes('but.kita'), b.but);
  ck('[asyl-bezug] Bildung und Teilhabe bei Asylbewerberleistungen mit Schulkind: Hort ohne Beitrag (§ 90 Abs. 4, § 22 Abs. 1 SGB VIII)', keys(b.but).includes('but.hort') && !keys(res({ ...hh, kids: 1, kidsU6: 1 }).but).includes('but.hort'), b.but);
  ck('[asyl-bezug] Rundfunkbeitrag bei Asylbewerberleistungen: Befreiung „bekommst du“ (§ 4 Abs. 1 Nr. 4 RBeitrStV)', b.rundfunk.level === 'ja' && keys(b.rundfunk)[0] === 'rundfunk.asyl', b.rundfunk);
  ck('[asyl-bezug] Karte Asylbewerberleistungen: „bekommst du schon“', b.asylblg.level === 'na' && keys(b.asylblg)[0] === 'asyl.na', b.asylblg);
  ck('[asyl-bezug] Ohne Aufenthalt „asyl“ zählt die Auswahl nicht (wie „kein Einkommen“)', ohneAsyl.asylblg.level === 'nein' && ohneAsyl.wohngeld.tx[0][0] !== 'wohngeld.asylBezug' && ohneAsyl.rundfunk.level !== 'ja', [ohneAsyl.wohngeld, ohneAsyl.rundfunk.level]);
  const zwei = res({ ...hh, adults: 2, art1: 'lohn', brutto: 1500, netto: 1150, art2: 'asylblg', brutto2: 0 });
  ck('[asyl-bezug] Asylbewerberleistungen bei der zweiten Person: Wohngeld ausgeschlossen', zwei.wohngeld.level === 'nein' && keys(zwei.wohngeld)[0] === 'wohngeld.asylBezug', zwei.wohngeld);
}

// Ausreisepflichtig ohne Duldung (aufenthalt = 'ausreise'): wie Asyl, aber kein Wohngeld (§ 3 Abs. 5 Satz 1 WoGG nennt es nicht,
// https://www.gesetze-im-internet.de/wogg/__3.html, Abruf 20.11.2026) und kein WBS (§ 27 Abs. 2 WoFG)
{
  const hh = { adults: 1, kids: 2, kidsU6: 1, art1: 'lohn', brutto: 2300, netto: 1700, miete: 850, mietstufe: '4' };
  const a = res({ ...hh, aufenthalt: 'asyl' }), x = res({ ...hh, aufenthalt: 'ausreise' });
  ck('[ausreise] Wohngeld ausreisepflichtig ohne Duldung: „unwahrscheinlich“ mit eigenem Hinweis, Asyl/Duldung dagegen gerechnet', x.wohngeld.level === 'nein' && keys(x.wohngeld)[0] === 'wohngeld.ausreise' && a.wohngeld.level === 'ja', [x.wohngeld, a.wohngeld.level]);
  ck('[ausreise] WBS ausreisepflichtig ohne Duldung: „unwahrscheinlich“ ohne Ausnahme-Hinweis', x.wbs.level === 'nein' && keys(x.wbs)[0] === 'wbs.ausreise', x.wbs);
  const gleich = ['ggeld', 'gsa', 'kiz', 'asylblg', 'but', 'bafoeg', 'alg1', 'hzp', 'eingl', 'ausweis', 'rundfunk', 'uvg'].filter((id) => a[id].level !== x[id].level);
  ck('[ausreise] Sonst wie Asylverfahren oder Duldung', gleich.length === 0, gleich);
  const b = res({ ...hh, art1: 'asylblg', brutto: 0, netto: 0, aufenthalt: 'ausreise' });
  ck('[ausreise] Einkommensart Asylbewerberleistungen auch bei Ausreisepflicht (§ 1 Abs. 1 Nr. 5 AsylbLG)', b.asylblg.level === 'na' && b.rundfunk.level === 'ja', [b.asylblg.level, b.rundfunk.level]);
}

// Funde AWO/Paritätischer/DRK (03.12.2026), Wortlaut auf gesetze-im-internet.de abgerufen am 03.12.2026:
//  - Humanitäre Aufenthaltserlaubnis (aufenthalt = 'human'): § 1 Abs. 1 Nr. 3 AsylbLG, § 7 Abs. 1 Satz 2 Nr. 3 SGB II, § 23 Abs. 2 SGB XII,
//    § 62 Abs. 2 EStG, § 1 Abs. 7 BEEG, § 1 Abs. 2a UVG, § 6a Abs. 1 Nr. 1 BKGG, § 8 Abs. 2 BAföG -> höchstens „möglich“ mit Hinweis vorn
//  - Ausreisepflichtig ohne Duldung: § 1 Abs. 4, § 1a Abs. 1 AsylbLG -> Asylbewerberleistungen höchstens „möglich“
//  - § 9 Abs. 3 SGB II (schwanger oder Kind unter 6 bei den Eltern), § 21 Abs. 6 SGB II (Umgangskosten), § 28 Abs. 4, 5 und § 37 Abs. 1 Satz 2
//    SGB II (Schulweg, Lernförderung), § 27 Abs. 1 WoGG (neu beantragen), §§ 2, 4, 5 MuKStiftG, § 7 Abs. 1 Satz 2 Nr. 2 SGB II (EU, Kinder in der Schule)
{
  const arm = { adults: 1, kids: 2, kidsU6: 1, art1: 'ohne', brutto: 0, netto: 0, miete: 600, mietstufe: '3' };
  const o = res(arm), m = res({ ...arm, aufenthalt: 'human' });
  ck('[human] Ohne Angabe: Grundsicherungsgeld „wahrscheinlich“ (Vergleich)', o.ggeld.level === 'ja', o.ggeld.level);
  ck('[human] Grundsicherungsgeld höchstens „möglich“, Hinweis AsylbLG vorn (§ 1 Abs. 1 Nr. 3 AsylbLG)', m.ggeld.level === 'vielleicht' && keys(m.ggeld)[0] === 'human.sozial', m.ggeld);
  ck('[human] Kindergeld höchstens „möglich“, Hinweis vorn (§ 62 Abs. 2 EStG)', o.kindergeld.level === 'ja' && m.kindergeld.level === 'vielleicht' && keys(m.kindergeld)[0] === 'human.familie', m.kindergeld);
  ck('[human] Asylbewerberleistungen „möglich“ statt „unwahrscheinlich“', o.asylblg.level === 'nein' && m.asylblg.level === 'vielleicht' && keys(m.asylblg)[0] === 'human.sozial', m.asylblg);
  ck('[human] Bildung und Teilhabe bleibt offen (§ 3 Abs. 4 AsylbLG bzw. SGB II)', m.but.level !== 'nein', m.but.level);
  const eg = res({ ...arm, kids: 1, kidsU6: 1, baby: 'da', egVor: 1500, aufenthalt: 'human' }).elterngeld;
  ck('[human] Elterngeld höchstens „möglich“, Hinweis vorn (§ 1 Abs. 7 BEEG)', eg.level === 'vielleicht' && keys(eg)[0] === 'human.familie', eg);
  const uvE = { adults: 1, kids: 1, art1: 'lohn', brutto: 1500, netto: 1200, miete: 700, unterhaltFehlt: true };
  const uo = res(uvE).uvg, uv = res({ ...uvE, aufenthalt: 'human' }).uvg;
  ck('[human] Unterhaltsvorschuss höchstens „möglich“, Hinweis vorn (§ 1 Abs. 2a UVG)', uo.level === 'ja' && uv.level === 'vielleicht' && keys(uv)[0] === 'human.familie', [uo.level, uv]);
  const kz = res({ adults: 2, kids: 2, kidsU6: 1, art1: 'lohn', brutto: 2600, netto: 1950, miete: 900, mietstufe: '4', aufenthalt: 'human' }).kiz;
  ck('[human] Kinderzuschlag höchstens „möglich“, Hinweis vorn (§ 6a Abs. 1 Nr. 1 BKGG)', kz.level === 'vielleicht' && keys(kz)[0] === 'human.familie', kz);
  const [bo, bm] = [res({ adults: 2, kids: 0, young: 1, ausbildung: 'kind', art1: 'lohn', brutto: 1200, netto: 950 }).bafoeg, res({ adults: 2, kids: 0, young: 1, ausbildung: 'kind', art1: 'lohn', brutto: 1200, netto: 950, aufenthalt: 'human' }).bafoeg];
  ck('[human] BAföG höchstens „möglich“ mit Hinweis (§ 8 Abs. 2 BAföG)', bo.level === 'ja' && bm.level === 'vielleicht' && keys(bm)[0] === 'human.bafoeg', [bo.level, bm]);
  const alt = res({ art1: 'rente', brutto: 600, netto: 600, miete: 500, gebJahr: 1950, aufenthalt: 'human' }).gsa;
  ck('[human] Grundsicherung im Alter höchstens „möglich“, Hinweis vorn (§ 23 Abs. 2 SGB XII)', alt.level === 'vielleicht' && keys(alt)[0] === 'human.sozial', alt);
  const hhW = { adults: 1, kids: 1, art1: 'lohn', brutto: 1200, netto: 950, miete: 600, mietstufe: '3' };
  // Gelber Fund Opus 07.12.2026: WBS bei humanitärer Erlaubnis nur bei Wohnsitz auf längere Dauer (§ 27 Abs. 2 WoFG, Art. 14 Abs. 2 BayWoFG)
  for (const extra of [{}, { land: 'NW' }]) {
    const wo = res({ ...hhW, ...extra }).wbs, wm = res({ ...hhW, ...extra, aufenthalt: 'human' }).wbs;
    ck('[human] WBS höchstens „möglich“, Hinweis vorn' + (extra.land ? ' (NRW)' : ' (Bayern)'), wo.level === 'ja' && wm.level === 'vielleicht' && keys(wm)[0] === 'wbs.human', [wo.level, wm]);
  }
  const b = res({ ...arm, art1: 'asylblg', aufenthalt: 'human' });
  ck('[human] Mit Asylbewerberleistungen: Grundsicherungsgeld „unwahrscheinlich“, Wohngeld ausgeschlossen, Karte „bekommst du schon“', b.ggeld.level === 'nein' && keys(b.ggeld)[0] === 'human.sozial' && b.wohngeld.level === 'nein' && b.asylblg.level === 'na', [b.ggeld, b.wohngeld.level, b.asylblg.level]);
  // Eingliederungshilfe (§ 100 Abs. 1 und 2 SGB IX, § 1 Abs. 1 Nr. 3, § 2 Abs. 1 AsylbLG; gesetze-im-internet.de, Abruf 06.12.2026)
  const I18N0 = require('../src/lang/de.json');
  const ei = res({ ...arm, bhPerson: 'ich', gdb: '80', aufenthalt: 'human' }).eingl, eo = res({ ...arm, bhPerson: 'ich', gdb: '80' }).eingl;
  ck('[human-eingl] Eingliederungshilfe „möglich“, Hinweis auf § 100 SGB IX vorn, danach der normale Text', ei.level === 'vielleicht' && keys(ei)[0] === 'human.eingl' && keys(ei)[1] === keys(eo)[0] && /§ 100 Abs\. 2 SGB IX/.test(I18N0['t.human.eingl']) && /§ 100 Abs\. 1 SGB IX/.test(I18N0['t.human.eingl']), [ei, eo]);
  const eiA = res({ ...arm, bhPerson: 'ich', gdb: '80', art1: 'asylblg', aufenthalt: 'human' }).eingl;
  ck('[human-eingl] Mit Asylbewerberleistungen: derselbe Hinweis (§ 100 Abs. 2 SGB IX, nach 36 Monaten § 2 AsylbLG), nie „nein“', eiA.level === 'vielleicht' && keys(eiA)[0] === 'human.eingl' && /36 Monaten/.test(I18N0['t.human.eingl']), eiA);
  // WBS seit 10.12.2026 höchstens „möglich“ (§ 27 Abs. 2 WoFG: Wohnsitz auf längere Dauer, eigene Prüfung oben); Wohngeld unverändert
  ck('[human] Wohngeld unverändert (keine Sonderregel im WoGG für diese Titel)', m.wohngeld.level === o.wohngeld.level, [o.wohngeld.level, m.wohngeld.level]);
  // Prüfung 03.12.2026: Landesblindengeld (§ 9 Abs. 1 AsylbLG) höchstens „möglich“; Hilfe zur Pflege und Blindenhilfe (§ 23 Abs. 2 SGB XII) mit Hinweis vorn, nie „nein“ allein deswegen
  const bl = { art1: 'rente', brutto: 600, netto: 600, miete: 500, gebJahr: 1950, blind: 'blind', pflegegrad: '3' };
  const [blO, blM, blB] = [res(bl), res({ ...bl, aufenthalt: 'human' }), res({ ...bl, aufenthalt: 'human', art1: 'asylblg' })];
  ck('[human] Landesblindengeld höchstens „möglich“ mit Hinweis (§ 9 Abs. 1 AsylbLG)', blO.blindengeld.level === 'ja' && blM.blindengeld.level === 'vielleicht' && keys(blM.blindengeld)[0] === 'blindengeld.asyl' && blB.blindengeld.level === 'vielleicht', [blO.blindengeld.level, blM.blindengeld, blB.blindengeld.level]);
  for (const id of ['hzp', 'blh']) ck('[human] ' + id + ': Hinweis AsylbLG vorn, Stufe nicht „wahrscheinlich“ und nicht schlechter als ohne Auswahl', (blO[id].level === 'nein' ? blM[id].level === 'nein' : blM[id].level === 'vielleicht' && keys(blM[id])[0] === 'human.sozial' && blB[id].level === 'vielleicht'), [blO[id].level, blM[id], blB[id].level]);
  const ohne = res({ ...arm, aufenthalt: '' });
  ck('[human] Ohne Auswahl kein Hinweis human.*', !Object.values(ohne).some((x) => keys(x).some((k) => /^human\./.test(k))));
}
{
  const ohne = { adults: 1, art1: 'ohne', brutto: 0, netto: 0, miete: 500, mietstufe: '3' };
  const a = res({ ...ohne, aufenthalt: 'asyl' }).asylblg, x = res({ ...ohne, aufenthalt: 'ausreise' }).asylblg;
  ck('[ausreise-asylblg] Ohne Einkommen: Asyl „wahrscheinlich“, ausreisepflichtig höchstens „möglich“ mit Hinweis (§ 1 Abs. 4, § 1a Abs. 1 AsylbLG)', a.level === 'ja' && x.level === 'vielleicht' && keys(x)[0] === 'asyl.ausreise', [a.level, x]);
  ck('[ausreise-asylblg] Der Hinweis fehlt bei Asylverfahren oder Duldung', !keys(a).includes('asyl.ausreise'));
}
{
  const eltern = { adults: 1, kids: 0, art1: 'ohne', brutto: 0, netto: 0, miete: 0, wohnform: 'eltern', gebJahr: 2004, heute: 2026.8 };
  const n = res(eltern).ggeld, s = res({ ...eltern, schwanger: true }).ggeld, k = res({ ...eltern, kids: 1, kidsU6: 1 }).ggeld, alt = res({ ...eltern, gebJahr: 1995, schwanger: true }).ggeld;
  ck('[u25-9-3] Unter 25 bei den Eltern: Hinweis Bedarfsgemeinschaft der Eltern', keys(n).includes('ggeld.u25Eltern') && !keys(n).includes('ggeld.u25Ausnahme'), keys(n));
  ck('[u25-9-3] Schwanger unter 25 bei den Eltern: Einkommen der Eltern zählt nicht (§ 9 Abs. 3 SGB II), weiter höchstens „möglich“', keys(s).includes('ggeld.u25Ausnahme') && !keys(s).includes('ggeld.u25Eltern') && s.level !== 'ja', [s.level, keys(s)]);
  ck('[u25-9-3] Mit eigenem Kind unter 6 bei den Eltern: Ausnahme § 9 Abs. 3 SGB II', keys(k).includes('ggeld.u25Ausnahme') && k.level !== 'ja', [k.level, keys(k)]);
  ck('[u25-9-3] Ab 25 bleibt der Hinweis § 9 Abs. 5 SGB II', keys(alt).includes('ggeld.u25Eltern'), keys(alt));
}
{
  const ae = res({ adults: 1, kids: 1, kidsU6: 0, art1: 'ohne', brutto: 0, netto: 0, miete: 500, mietstufe: '3' });
  ck('[umgang] Alleinerziehend mit Grundsicherungsgeld: Hinweis Umgangskosten (§ 21 Abs. 6 SGB II), Stufe unverändert', keys(ae.ggeld).includes('ggeld.umgang'), keys(ae.ggeld));
  ck('[umgang] Paar ohne Unterhaltszahlung: kein Hinweis', !keys(res({ adults: 2, kids: 1, art1: 'ohne', brutto: 0, netto: 0, miete: 600, mietstufe: '3' }).ggeld).includes('ggeld.umgang'));
  ck('[lern] Bildung und Teilhabe mit Schulkind: Lernförderung und Schulweg (§ 28 Abs. 4, 5, § 37 Abs. 1 Satz 2 SGB II)', keys(ae.but).includes('but.lern'), keys(ae.but));
  const klein = res({ adults: 1, kids: 1, kidsU6: 1, art1: 'ohne', brutto: 0, netto: 0, miete: 500, mietstufe: '3' }).but;
  ck('[lern] Nur Kinder unter 6: kein Hinweis Lernförderung', !keys(klein).includes('but.lern'), keys(klein));
  const sw = res({ adults: 1, kids: 0, art1: 'ohne', brutto: 0, netto: 0, miete: 500, mietstufe: '3', schwanger: true, baby: 'bald' });
  ck('[stiftung] Schwanger: Bundesstiftung Mutter und Kind beim Grundsicherungsgeld und beim Mutterschaftsgeld ohne Arbeit (§§ 2, 4, 5 MuKStiftG)', keys(sw.ggeld).includes('mehr.stiftung') && keys(sw.mutter).includes('mehr.stiftung'), [keys(sw.ggeld), keys(sw.mutter)]);
  ck('[stiftung] Kind schon geboren: kein Stiftungs-Hinweis beim Mutterschaftsgeld (nur werdende Mütter, § 2 Abs. 1 MuKStiftG)', !keys(res({ adults: 1, kids: 1, kidsU6: 1, art1: 'ohne', brutto: 0, netto: 0, baby: 'da' }).mutter).includes('mehr.stiftung'));
  const wg = res({ adults: 1, kids: 1, art1: 'lohn', brutto: 1800, netto: 1350, miete: 700, mietstufe: '3', bezug: { wohngeld: true } }).wohngeld;
  ck('[wg-neu] Wohngeld läuft: Hinweis neu beantragen (§ 27 Abs. 1 WoGG)', wg.level === 'na' && keys(wg).includes('wohngeld.neu'), wg);
  const eu = res({ adults: 1, kids: 1, art1: 'ohne', brutto: 0, netto: 0, miete: 500, mietstufe: '3', aufenthalt: 'eu', euArbeit: 'ja', euJahre: 'unter5' }).ggeld;
  ck('[eu-schule] EU-Bürger, früher Arbeit, Kinder: Hinweis Schule nach dem Hinweis zur früheren Arbeit, höchstens „möglich“', eu.level === 'vielleicht' && keys(eu).indexOf('ggeld.euSchule') > keys(eu).indexOf('ggeld.euFrueher') && keys(eu).indexOf('ggeld.euFrueher') >= 0, [eu.level, keys(eu)]);
  ck('[eu-schule] Ohne Kinder kein Hinweis Schule', !keys(res({ adults: 1, art1: 'ohne', brutto: 0, netto: 0, miete: 500, mietstufe: '3', aufenthalt: 'eu', euArbeit: 'ja', euJahre: 'unter5' }).ggeld).includes('ggeld.euSchule'));
}

{
  const I = require('../src/lang/de.json');
  const kg = res({ adults: 1, kids: 1, art1: 'ohne', brutto: 0, netto: 0, aufenthalt: 'asyl' }).kindergeld;
  ck('[beschduldung] Kindergeld und Elterngeld bei Asyl/Duldung: Hinweis nennt die Beschäftigungsduldung (§ 62 Abs. 2 Nr. 5 EStG, § 1 Abs. 7 Satz 1 Nr. 5 BEEG)', keys(kg)[0] === 'kindergeld.asyl' && /Beschäftigungsduldung/.test(I['t.kindergeld.asyl']) && /Beschäftigungsduldung/.test(I['t.eg.asyl']), keys(kg));
  ck('[asyl-ja] Leistungsform im Text: Geld, Sachleistung oder Bezahlkarte (§ 3 Abs. 3, 5 AsylbLG); kein Ukraine-Stichtag-Satz mehr', /Bezahlkarte/.test(I['t.asyl.ja']) && !/Ukraine/.test(I['t.asyl.analog']));
}

// Jeder Hinweis-Schlüssel hat einen deutschen Text
{
  const I18N = require('../src/lang/de.json');
  const neu = ['wbs.asyl', 'wohngeld.asyl', 'but.asyl', 'bafoeg.asyl', 'bab.asyl', 'hzp.asyl', 'eingl.asyl', 'alg1.asyl', 'blindengeld.asyl', 'ausweis.asyl', 'blh.asyl', 'sh.eu', 'bafoeg.eu', 'krank.rente', 'wohngeld.asylBezug', 'but.asylBezug', 'asyl.na', 'wohngeld.ausreise', 'wbs.ausreise', 'human.sozial', 'human.familie', 'human.bafoeg', 'human.eingl', 'asyl.ausreise', 'mehr.stiftung', 'ggeld.euSchule', 'ggeld.umgang', 'but.lern', 'ggeld.u25Ausnahme', 'wohngeld.neu'];
  ck('Alle Asyl-Hinweise haben einen Text', neu.every((k) => typeof I18N['t.' + k] === 'string' && I18N['t.' + k].length > 20), neu.filter((k) => !I18N['t.' + k]));
  ck('Karte Familienversicherung ist entfernt (keine Texte mehr)', !Object.keys(I18N).some((k) => /famvers/.test(k)) && !R.evaluate({ ...base }).results.some((x) => x.id === 'famvers'));
}

console.log((fails ? 'FEHLER ' : '') + '[aufenthalt] ' + (n - fails) + '/' + n + ' Prüfungen zum Aufenthalt (Asylverfahren/Duldung) bestanden');
if (fails) process.exit(1);
