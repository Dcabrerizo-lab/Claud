// [r9] Prüfrunde 9 (20.12.2026), je Fehlerart mit eingebautem Fehler und Gegenprobe ohne Fehler:
// Werte 2027: r9-wg27 (Freibetrag altes/neues Recht), r9-netto (Netto-Helfer und Brutto-Schätzung im laufenden Jahr), r9-ort (Mietenstufe eines
// gewählten Orts), r9-lohnvorher (früherer Lohn), r9-wgmini (Minijob-Kennung nach dem Datum des Bescheids), r9-silvester (App bleibt offen).
// Prozessketten: r9-rest (nichts vom vorigen Brief: Datum, Ankunftstag, Beträge, Schreiben, Frist), r9-person (Brief einer anderen Person),
// r9-gemischt (Paar Jobcenter/Sozialamt), r9-wgpers (Personenzahl im Wohngeldbescheid), r9-leeren (nichts vom vorigen Vorgang), r9-frist
// (zweiter Bescheid vom selben Tag), r9-check (berichtigte Angaben aus dem Check kommen an), r9-kiz1 (ein Elternteil).
// Aufruf: UMFANG=start node scripts/build.js && node test/test-runde9.js
'use strict';
process.env.TZ = process.env.TZ || 'Europe/Berlin';
const K = require('./kette-hilfe.js'), T = require('./profi-testlizenz.js'), B = require('./kette-bescheid/briefe.js');
const R = require('../src/rules.js'), Plz = require('../src/plz.js'), W = require('../erweiterungen/bescheid-wg.js'), J = require('../erweiterungen/bescheid-sgb2.js'), G = require('../erweiterungen/bescheid-gsa.js');
const { ck, ende } = K.pruefer('r9');

// App mit stellbarer Uhr (Date und Date.now); s.uhr(iso) stellt sie um
async function app(iso, opt) {
  opt = opt || {};
  let html = K.roh('start'), lic;
  if (opt.profi) { lic = await T.testLizenzen(); html = lic.html(html); }
  const ms = (x) => new Date(x).getTime();
  html = '<script>(function(){var D=window.Date;window.__UHR=' + ms(iso) + ';class N extends D{constructor(){if(arguments.length)super(...arguments);else super(window.__UHR);}static now(){return window.__UHR;}}window.Date=N;})()</script>' + html;
  const s = K.seite(opt.mem || { 'lotse.ack': '1' }, { html }); await K.warte(150);
  s.uhr = (x) => { s.w.__UHR = ms(x); };
  s.k = (x) => { const e = typeof x === 'string' ? s.$(x) : x; if (!e) throw new Error('kein Element ' + x); e.dispatchEvent(new s.w.MouseEvent('click', { bubbles: true, cancelable: true })); };
  s.setze = (id, v) => K.tippe(s, id, v);
  s.txt = (id) => (s.$(id) ? K.sichtbar(s.$(id)).trim() : '');
  if (opt.profi) { await T.lizenzEinlesen(s.w, lic.gueltig); await K.bis(() => s.$('beratungBtn')); if (!s.w.SoloBeratung.an()) s.k('beratungBtn'); await K.warte(30); }
  s.lies = (text) => { s.k('goBriefe'); if (s.$('elPasteBox').hidden) s.k('elPaste'); s.$('elText').value = text; s.k('elLesen'); if (!s.$('elJa')) throw new Error('nicht erkannt'); s.k('elJa'); };
  s.ok = (p) => { const u = s.$(p + '-erk-unten'); if (u && !u.hidden) s.k(p + '-erk-ok'); };
  s.frist = (p) => { const x = s.$(p + '-fristbox').querySelector('.frist-wann'); return x ? x.textContent : ''; };
  s.schreiben = (p) => { s.k(p + '-wid-mach'); return s.$(p + '-wid-text').value; };
  s.gruende = (p) => s.schreiben(p).split('\n').filter((z) => /^\d\. /.test(z));
  return s;
}
const TAGE = { bs: 'jc', ga: 'sa', wg: 'wg', kz: 'kz' };
const JETZT = '2026-12-20T10:00:00', vor = (n) => new Date(new Date(JETZT).getTime() - n * 864e5).toISOString().slice(0, 10), de = (i) => i.split('-').reverse().join('.');
// Musterbriefe mit festem Datum (oder ohne), Name und Nummer
const WERTE = { jc: { regel: 563, ae: 0, gm: 450, heiz: 100, eink: 0, kg: 0 }, sa: { regel: 563, gm: 450, heiz: 100, eink: 0 }, wg: { kalt: 600, miete: 600, eink: 900, wg: 200, n: 1 }, kz: { kiz: 200, wohn: 700, bedarf: 1304.68, eink: 1400 } };
const NR = { jc: ['73514//0012345', '73514//0099999'], sa: ['50-GSiA-4711', '50-GSiA-9999'], wg: ['WG-2026/0815', 'WG-2026/0999'], kz: ['123FK456789', '123FK999999'] };
function brief(p, datum, o) {
  const a = TAGE[p]; let t = B[a](Object.assign({}, WERTE[a], (o || {}).werte));
  t = datum ? t.split(B.DATUM.de).join(de(datum)) : t.replace(/Datum: .*\n/, '');
  if ((o || {}).person2) t = t.replace(/(?:Frau|Herrn)\n(?:Maria|Erna|Ali) Beispiel/, 'Herrn\nJonas Muster').replace(/Sehr geehrter? (?:Frau|Herr) Beispiel/, 'Sehr geehrter Herr Muster').split(NR[a][0]).join(NR[a][1]);
  return t;
}

// ---------- Rechenkerne ----------
function kerne() {
  // r9-wg27: Bescheid vom Januar 2027 für Monate aus 2026, richtig nach altem Recht; Freibetrag zählt in einem der beiden Rechte nicht
  let n = 0; const falsch = [], blind = [];
  for (const stufe of [1, 4, 6]) for (const kalt of [400, 700]) for (const [alt, neu] of [[0, 1], [1, 0]]) for (const brutto of [900, 1100, 1300]) {
    const f = { personen: 1, stufe, stufeAlt: stufe, bruttokalt: kalt, mitglieder: [{ art: 'rente', brutto, abzug: 10 }], datum: '2027-01-20' };
    const r = W.rechne(Object.assign({}, f, { schwerbehindert: alt }), R, { jahr: 2026 });
    const x = W.pruefe(Object.assign({}, f, { schwerbehindert: neu, bescheid: { miete: r.miete, einkommen: r.einkommen, wohngeld: r.wohngeld } }), R); n++;
    if (x.zuWenigImMonat || x.posten.some((p) => p.wirkung === 'zuWenig' || p.grund)) falsch.push([stufe, kalt, alt, neu, brutto]);
    // Gegenprobe: Einkommen um 120 € zu hoch passt zu keinem Recht
    const y = W.pruefe(Object.assign({}, f, { schwerbehindert: neu, bescheid: { miete: r.miete, einkommen: W.rechne(Object.assign({}, f, { schwerbehindert: 0 }), R, { jahr: 2026 }).einkommen + 120 } }), R);
    if (!y.posten.some((p) => p.key === 'einkommen' && p.wirkung === 'zuWenig' && p.grund)) blind.push([stufe, kalt, alt, neu, brutto]);
  }
  ck('[r9-wg27] richtiger Bescheid nach altem Recht: nie ein Grund, nur „bitte prüfen“ (' + n + ' Fälle)', falsch.length === 0, falsch.slice(0, 3));
  ck('[r9-wg27] Gegenprobe: zu hohes Einkommen wird weiter sicher gefunden', blind.length === 0, blind.slice(0, 3));
  // r9-wgpers
  const f = { personen: 3, stufe: 3, bruttokalt: 700, mitglieder: [{ art: 'lohn', brutto: 2000, abzug: 30 }], datum: '2026-12-10' }, r2 = W.rechne(Object.assign({}, f, { personen: 2 }), R), r3 = W.rechne(f, R);
  const b = (r, personen) => W.pruefe(Object.assign({}, f, { bescheid: { personen, miete: r.miete, einkommen: r.einkommen, wohngeld: r.wohngeld } }), R);
  const kind = b(r2, 2), gut = b(r3, 3);
  ck('[r9-wgpers] Bescheid mit 2 statt 3 Personen: „bitte prüfen“ mit Grund Personenzahl, keine sichere Zahl', kind.posten.some((p) => p.key === 'personen' && p.wirkung === 'pruefen' && /2 Personen.*3 Personen/.test(p.grund)) && kind.posten.some((p) => p.key === 'wohngeld' && p.wirkung === 'pruefen') && kind.zuWenigImMonat === 0 && kind.gruende.length === 1 && !kind.posten.some((p) => p.key === 'formel' && p.wirkung !== 'passt'), kind.posten.map((p) => [p.key, p.wirkung]));
  const kw = W.pruefe({ personen: 2, stufe: 3, bruttokalt: 700, alleinerziehend: true, mitglieder: [{ art: 'ohne', unterhalt: 394 }], datum: '2026-12-10', bescheid: { personen: 1, einkommen: 394, bruttokalt: 350 } }, R);
  ck('[r9-wgpers] Wohngeld nur für das Kind (Elternteil mit Grundsicherungsgeld): einziger Grund ist die Personenzahl', kw.gruende.length === 1 && kw.gruende[0].key === 'personen' && !kw.posten.some((p) => p.wirkung === 'zuWenig'), kw.gruende.map((p) => p.key));
  ck('[r9-wgpers] Gegenprobe: gleiche Personenzahl → alles passt', gut.posten.every((p) => p.wirkung === 'passt') && !gut.posten.some((p) => p.key === 'personen'));
  // r9-gemischt: Bescheid nur mit dem Anteil einer Person
  const rb = R.RULES.regelbedarf.partner, pj = (besch, x) => J.pruefe(Object.assign({ personen: [{ rolle: 'erw', alter: 60 }, { rolle: 'erw', alter: 70, sonstiges: 620 }], miete: { tatsaechlich: 600, heizung: 100 }, bescheid: besch, datum: '2026-12-10' }, x), R);
  const ps = (besch, x) => G.pruefe(Object.assign({ personen: [{ renteNetto: 620 }, {}], miete: { tatsaechlich: 600, heizung: 100 }, bescheid: besch, datum: '2026-12-10' }, x), R);
  for (const [name, p] of [['Jobcenter', pj], ['Sozialamt', ps]]) {
    const m = p({ regel: rb, kdu: 350, einkommen: 0, zahlbetrag: rb + 350 }), ohne = p({ kdu: 350, zahlbetrag: 100 }, { gemischt: true });
    ck(`[r9-gemischt] ${name}: Regelbedarf nur für eine Person → kein Grund, nur „bitte prüfen“`, m.zuWenigImMonat === 0 && m.gruende.length === 0 && !m.posten.some((x) => x.grund || x.wirkung === 'zuWenig') && m.posten.some((x) => x.frageRs === 'gemischt'), m.posten.map((x) => [x.key, x.wirkung]));
    ck(`[r9-gemischt] ${name}: ohne Regelbedarf entscheidet der Check`, ohne.gruende.length === 0 && ohne.zuWenigImMonat === 0);
    const g = p({ regel: 2 * rb - 60 });
    ck(`[r9-gemischt] Gegenprobe ${name}: Regelbedarf für beide zu niedrig bleibt sicher „zu wenig“`, g.posten.some((x) => x.key === 'regel' && x.wirkung === 'zuWenig' && x.grund) && g.zuWenigImMonat > 0);
  }
  // r9-lohnvorher
  const S = { adults: 1, kids: 0, gebJahr: 1985, algZeit: true, algMonate: 24, krankWochen: 'laeuft', vermoegen: 0, miete: 500, einkommen: [] };
  const karte = (sit, lohn, heute) => R.evaluate(Object.assign({}, S, { arbeitSit: sit, lohnVorher: lohn, heute })).results.find((x) => x.id === (sit === 'krank' ? 'krankengeld' : 'alg1'));
  const sp = (k) => { const x = k.tx.find((t) => t[0] === 'schaetz.spanne'); return x ? [x[1].a.eur, x[1].b.eur] : null; };
  for (const sit of ['krank', 'arbeitslos']) {
    const a = karte(sit, 620, 2026.9), z = karte(sit, 620, 2027.0), m = karte(sit, 590, 2027.0), u = karte(sit, 640, 2027.0);
    ck(`[r9-lohnvorher] ${sit}: 620 € (2026 versichert, 2027 Minijob) im Januar „möglich“ mit beiden Grenzen und Betrag`, a.level === 'ja' && z.level === 'vielleicht' && z.tx[0][0] === 'mini.uebergang' && z.tx[0][1].alt.eur === R.RULES.minijob && z.tx[0][1].mini.eur === R.RULES.minijob2027 && !!sp(z), [a.level, z.level, z.tx]);
    ck(`[r9-lohnvorher] Gegenproben ${sit}: 590 € bleibt Minijob, 640 € bleibt „wahrscheinlich“`, m.tx[0][0] === (sit === 'krank' ? 'krank.minijob' : 'alg1.minijob') && u.level === 'ja' && !u.tx.some((t) => t[0] === 'mini.uebergang'));
    const h26 = sp(karte(sit, 9500, 2026.9)), h27 = sp(karte(sit, 9500, 2027.0));
    ck(`[r9-lohnvorher] ${sit}: hoher Lohn, Spanne 2027 reicht von der Grenze 2026 bis zur Grenze 2027`, h27[0] <= h26[0] && h27[1] > h26[1], [h26, h27]);
  }
  // r9-ort
  let orte = 0, paare = 0; const bad = []; const D = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'content', 'plz-data.json'), 'utf8')); Plz.init(D);
  for (const p of Object.keys(D.plz)) {
    const a = Plz.lookup(p, false), nn = Plz.lookup(p, true);
    for (const c of a.alternatives) {
      const pick = c.label + '|' + c.kreis + '|' + c.stufe; if (a.candidates.some((x) => x.label + '|' + x.kreis + '|' + x.stufe === pick)) continue;
      const soll = [...new Set(nn.orte.filter((x) => x.label === c.label && x.kreis === c.kreis).map((x) => x.stufe))], u = Plz.umstellen27(p, pick, String(c.stufe), true); orte++;
      const neu = u ? u.stufe : String(c.stufe);
      if (soll.length === 1 && String(soll[0]) !== String(c.stufe)) paare++;
      if (soll.length === 1 ? neu !== String(soll[0]) : neu !== '' && !soll.includes(+neu)) bad.push([p, pick, neu, soll]);
      if (u && u.pick && (Plz.marke27(p, u.pick, true) !== u.pick || Plz.umstellen27(p, u.pick, u.stufe, true))) bad.push(['zweimal', p, pick]);
    }
  }
  ck('[r9-ort] jeder unter „größere Gemeinde“ gewählte Ort bekommt 2027 seine neue Stufe, nur einmal umgestellt (alle PLZ)', orte > 10000 && paare > 1000 && bad.length === 0, [orte, paare, bad.slice(0, 3)]);
  ck('[r9-ort] Gegenproben: vor 2027 nichts, danach selbst geänderte Stufe bleibt', Plz.umstellen27('14464', 'Rangsdorf|Landkreis Teltow-Fläming|3', '3', false) === null && Plz.umstellen27('14464', 'Rangsdorf|Landkreis Teltow-Fläming|3', '5', true) === null);
}

// ---------- Werte 2027 in der App ----------
async function werte() {
  for (const [iso, jahr] of [['2026-12-31T22:30:00', 2026.95], ['2027-01-05T10:00:00', 2027.0]]) {
    const s = await app(iso);
    for (const b of [620, 1500, 3000, 6000]) {
      s.w.__solo.set({ adults: 1, kids: 0, ek1Art: 'lohn', ek1Brutto: b, ek1Netto: '', miete: 500, gebJahr: 1990 });
      const soll = Math.round(R.nettoLohn(b, Object.assign(R.lohnAnnahmen({ adults: 1, kids: 0, young: 0, heute: jahr }, 1), { heute: jahr })).netto);
      s.$('ek1Nh').hidden = true; s.k('ek1NhBtn'); for (let i = 0; i < 2; i++) { const l = s.$('ek1Nh').querySelectorAll('button.wahl'); s.k(l[l.length - 1]); }
      const u = [...s.$('ek1Nh').querySelectorAll('button')].find((x) => x.className === 'btn'); s.k(u);
      ck(`[r9-netto] ${iso.slice(0, 10)}: Netto-Helfer ${b} € wie der Check (${soll} €)`, s.$('ek1Netto').value === String(soll), s.$('ek1Netto').value);
    }
    s.w.__solo.set({ adults: 1, kids: 1, kidsU6: 0, ek1Art: 'lohn', ek1Brutto: '', ek1Netto: 628, miete: 500, gebJahr: 1990 });
    ck(`[r9-netto] ${iso.slice(0, 10)}: Brutto aus 628 € netto`, jahr < 2027 ? +s.w.__solo.state().brutto > 628 : +s.w.__solo.state().brutto === 628, s.w.__solo.state().brutto);
    ck('[r9-netto] keine Skriptfehler', s.errors.length === 0, s.errors);
  }
  { // Silvester: App bleibt offen
    const s = await app('2026-12-31T22:30:00'); s.w.__solo.set({ adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 1100, ek1Netto: 980, miete: 900, heizkosten: 80, plz: '71032', mietstufe: '6', gebJahr: 1955 });
    const a = s.w.__solo.state().mietstufe; s.uhr('2027-01-01T09:00:00'); s.d.dispatchEvent(new s.w.Event('visibilitychange')); await K.warte(30);
    ck('[r9-silvester] Böblingen: Stufe VI am 31.12., nach der Rückkehr am 01.01. VII', a === '6' && s.w.__solo.state().mietstufe === '7' && /Mietenstufe VII/.test(s.$('cards').textContent), [a, s.w.__solo.state().mietstufe]);
    const t = await app('2026-12-31T22:30:00'); t.w.__solo.set({ adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 1100, ek1Netto: 980, miete: 900, plz: '71032', mietstufe: '4', plzOrt: 'nein', gebJahr: 1955 });
    t.uhr('2027-01-01T09:00:00'); t.d.dispatchEvent(new t.w.Event('visibilitychange'));
    ck('[r9-silvester] Gegenprobe: selbst gewählte Stufe IV bleibt', t.w.__solo.state().mietstufe === '4');
  }
  { // Ort unter „größere Gemeinde“ gewählt, im Januar geöffnet
    const mem = { 'lotse.ack': '1' }, s = await app('2026-12-20T10:00:00', { mem }); s.w.__solo.set({ adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 1100, ek1Netto: 980, miete: 700, gebJahr: 1955 });
    s.setze('plz', '14464'); const sel = s.d.querySelector('#plzOut .plz-alt select'), o = [...sel.options].find((x) => /^Rangsdorf/.test(x.textContent)); sel.value = o.value; K.fire(s, sel, 'change');
    ck('[r9-ort] Dezember: Rangsdorf III', s.w.__solo.state().mietstufe === '3'); s.w.__solo.speichern(); await K.warte(400);
    const t = await app('2027-01-04T10:00:00', { mem }); await K.warte(100);
    ck('[r9-ort] Januar: Rangsdorf IV', t.w.__solo.state().mietstufe === '4', t.w.__solo.state().mietstufe);
  }
  { // Minijob-Kennung folgt dem Datum des Bescheids (eingetragen von Hand, Januar 2027)
    const s = await app('2027-01-10T10:00:00'); s.w.__solo.set({ adults: 1, kids: 1, kidsU6: 1, ek1Art: 'lohn', ek1Brutto: 620, ek1Netto: 620, miete: 700, heizkosten: 80, mietstufe: '3', gebJahr: 1990 });
    s.k('goBriefe'); s.k('brief-wg'); s.k('elSelbst'); const tr = () => s.$('wg-mitglieder').children[0], st = () => [tr().dataset.minijob || '', tr().querySelectorAll('select')[1].value];
    const ohne = st(); s.setze('wg-datum', '2026-12-15'); const alt = st(); s.setze('wg-datum', '2027-01-08'); const neu = st();
    ck('[r9-wgmini] Lohn 620 €: ohne Datum und 2027 Minijob (0 %), Datum 12/2026 kein Minijob (20 %)', ohne.join() === '1,0' && alt.join() === ',20' && neu.join() === '1,0', [ohne, alt, neu]);
    const ab = tr().querySelectorAll('select')[1]; ab.value = '30'; K.fire(s, ab, 'change'); s.setze('wg-datum', '2026-12-15');
    ck('[r9-wgmini] Gegenprobe: selbst gewählter Abzug bleibt', tr().querySelectorAll('select')[1].value === '30');
  }
}

// ---------- Prozessketten ----------
async function rest(profi) {
  for (const p of Object.keys(TAGE)) {
    const s = await app(JETZT, { profi }), N = `${p}${profi ? ' Profi' : ''}`;
    s.lies(brief(p, vor(80))); s.ok(p); const vorbei = s.frist(p);
    s.setze(p + '-zugang', vor(10)); const mitZ = s.frist(p); const t1 = s.schreiben(p);
    ck(`[r9-rest] ${N}: Vorbedingung Frist vorbei, mit Ankunftstag wieder offen, Schreiben da`, /vorbei/.test(vorbei) && /Widerspruch bis/.test(mitZ) && t1.includes(de(vor(80))), [vorbei, mitZ]);
    s.lies(brief(p, vor(50)));
    ck(`[r9-rest] ${N}: neuer Brief → altes Schreiben, Fristtext und Ankunftstag weg`, s.$(p + '-wid-text').hidden && !s.$(p + '-wid-text').value && !s.$(p + '-frist').textContent && !s.$(p + '-zugang').value);
    s.ok(p); ck(`[r9-rest] ${N}: Frist von Brief 2 ist vorbei, nicht vom Ankunftstag des ersten`, /vorbei/.test(s.frist(p)) && s.schreiben(p).includes(de(vor(50))), s.frist(p));
    // ohne erkanntes Datum: von Hand eingetragenes Datum und Beträge des vorigen Briefs bleiben nicht stehen
    s.lies(brief(p, null)); s.setze(p + '-datum', vor(20)); const bFeld = { bs: 'bs-b-ae', ga: 'ga-b-g', wg: 'wg-b-kalt', kz: 'kz-b-wohn' }[p]; s.setze(bFeld, '150');
    const ohneB = brief(p, null).replace(/Bruttokaltmiete.*\n/, '').replace(/Wohnkosten insgesamt.*\n/, ''); s.lies(ohneB);
    ck(`[r9-rest] ${N}: Brief ohne Datum → Feld leer mit Hinweis, Handbetrag weg`, !s.$(p + '-datum').value && !s.$(p + '-datum-fehlt').hidden && s.$(bFeld).value === '', [s.$(p + '-datum').value, s.$(bFeld).value]);
    // Datum ändern: nur eine Frist, kein altes Schreiben
    s.setze(p + '-datum', vor(20)); s.ok(p); s.schreiben(p); s.setze(p + '-datum', vor(5));
    ck(`[r9-rest] ${N}: Datum geändert → altes Schreiben und alter Fristtext weg, neues nennt das neue Datum`, s.$(p + '-wid-text').hidden && !s.$(p + '-frist').textContent && s.schreiben(p).includes(de(vor(5))));
    const oben = /\d\d\.\d\d\.\d{4}/.exec(s.frist(p))[0]; ck(`[r9-rest] ${N}: oben und unten dieselbe Frist`, s.$(p + '-frist').textContent.includes(oben), [oben, s.$(p + '-frist').textContent]);
    // „Meine Anträge“ mit anderem Datum
    s.setze(p + '-datum', vor(80)); s.setze(p + '-zugang', vor(10)); s.schreiben(p); const art = { bs: 'jc', ga: 'sa', wg: 'wg', kz: 'fk' }[p];
    s.w.PruefpaketLesen.datum(art, vor(4));
    ck(`[r9-rest] ${N}: neues Datum aus „Meine Anträge“ gilt, Ankunftstag und Schreiben weg`, s.$(p + '-datum').value === vor(4) && !s.$(p + '-zugang').value && s.$(p + '-wid-text').hidden && /Widerspruch bis/.test(s.frist(p)), s.$(p + '-datum').value);
    s.setze({ bs: 'bs-b-kdu', ga: 'ga-b-kdu', wg: 'wg-b-wg', kz: 'kz-b-kiz' }[p], '123'); s.w.PruefpaketLesen.datum(art, vor(4));
    ck(`[r9-rest] ${N}: Gegenprobe gleiches Datum → nichts gelöscht`, s.$({ bs: 'bs-b-kdu', ga: 'ga-b-kdu', wg: 'wg-b-wg', kz: 'kz-b-kiz' }[p]).value === '123');
    ck(`[r9-rest] ${N}: keine Skriptfehler`, s.errors.length === 0, s.errors);
  }
}
const CHECK = { adults: 1, kids: 0, ek1Art: 'lohn', ek1Brutto: 1000, ek1Netto: 800, miete: 850, heizkosten: 100, mietstufe: '3', gebJahr: 1990, vermoegen: 100, plz: '90419' };
const NAMEN = { bs: 'Maria Beispiel', ga: 'Erna Beispiel', wg: 'Ali Beispiel', kz: 'Maria Beispiel' }, MIETE = { bs: 'bs-miete', ga: 'ga-miete', wg: 'wg-kalt', kz: 'kz-wohn' };
async function person(profi) {
  for (const p of Object.keys(TAGE)) {
    const s = await app(JETZT, { profi }), N = `${p}${profi ? ' Profi' : ''}`, kind = p === 'kz' ? { kids: 1, kidsU6: 1, kidsAlter: true } : {};
    s.w.__solo.set(Object.assign({}, CHECK, kind)); for (const [i, v] of [['p-name', NAMEN[p]], ['p-strasse', 'Testweg 1'], ['p-ort', '90419 Nürnberg']]) s.setze(i, v);
    s.lies(brief(p, vor(9))); s.ok(p);
    ck(`[r9-person] ${N}: Gegenprobe eigener Brief → Name im Schreiben, Angaben aus dem Check, kein Hinweis`, s.schreiben(p).startsWith(NAMEN[p] + '\nTestweg 1') && s.$(MIETE[p]).value !== '' && !s.$(p + '-fremd'), s.schreiben(p).slice(0, 60));
    s.lies(brief(p, vor(9), { person2: true })); s.ok(p); const t = s.schreiben(p);
    ck(`[r9-person] ${N}: Brief an Jonas Muster → weder Name noch Anschrift der ersten Person, keine Angaben, keine Gründe, Hinweis`, !t.includes(NAMEN[p]) && !t.includes('Testweg') && t.includes(NR[TAGE[p]][1]) && s.$(MIETE[p]).value === '' && !/^\d\. /m.test(t) && !!s.$(p + '-fremd'), t.slice(0, 200));
    // Paket 1, Punkt 10 (21.12.2026): Das gespeicherte Schreiben zum ersten Brief wird nur nach Nachfrage ersetzt (Test [p1-ersetzen])
    s.k(p + '-fremd-aus'); s.schreiben(p); if (s.$(p + '-ersetzen-ja')) s.k(p + '-ersetzen-ja'); const u = s.$(p + '-wid-text').value;
    ck(`[r9-person] ${N}: „gehört zum selben Haushalt“ → Angaben und Name wieder da, Brief bleibt`, u.startsWith(NAMEN[p]) && s.$(MIETE[p]).value !== '' && u.includes(NR[TAGE[p]][1]) && !s.$(p + '-fremd'), u.slice(0, 80));
    s.lies(brief(p, vor(9), { person2: true })); ck(`[r9-person] ${N}: danach nicht noch einmal gefragt`, !s.$(p + '-fremd'));
    ck(`[r9-person] ${N}: Name im Vorgang unverändert`, s.$('p-name').value === NAMEN[p] && s.errors.length === 0, s.errors);
  }
  { // eigene Eingaben der ersten Person kommen zurück; verlesener Buchstabe ist keine andere Person
    const s = await app(JETZT, { profi }); s.w.__solo.set(CHECK); s.setze('p-name', 'Maria Beispiel'); s.lies(brief('bs', vor(9))); s.ok('bs'); s.setze('bs-miete', '777');
    s.lies(brief('bs', vor(9), { person2: true })); const weg = s.$('bs-miete').value; s.lies(brief('bs', vor(8)));
    ck('[r9-person] eigene Eingabe liegt beim fremden Brief beiseite und kommt danach zurück', weg === '' && s.$('bs-miete').value === '777', [weg, s.$('bs-miete').value]);
  }
  // Nachprüfung: Name im Anschriftenfeld gegen den Absender (Schreibweisen, Behördenkopf, Ehepaar, ähnliche Vornamen)
  if (!profi) {
    const kopf = (zeilen, anr) => 'Wohngeldbescheid\n' + zeilen.join('\n') + '\nTestweg 1\n90419 Nürnberg\nAktenzeichen: WG-1\n\nSehr geehrte' + anr + ',\nWohngeld monatlich: 200,00 EUR';
    const AMT = ['Landeshauptstadt Dresden', 'Der Oberbürgermeister', 'Fachbereich Soziales', 'Sozialreferat München', 'Hansestadt Lübeck', 'Soziale Leistungen', 'Musterland Nord'];
    const gleich = [['Maria Beispiel', ['Frau', 'Maria Beispicl'], 'Frau Beispiel'], ['Ayşe Öztürk', ['Frau Ayse Ozturk'], 'Frau Ozturk'], ['Ayse Oeztuerk', ['Frau', 'Ayşe Öztürk'], 'Frau Öztürk'], ['Omar Al-Hassan', ['Herrn', 'Omar Alhassan'], 'r Herr Alhassan'], ['Çağla Çağlar', ['Frau', 'Cagla Caglar'], 'Frau Caglar'],
      ['Beispiel, Maria', ['Frau', 'Dr. Maria Beispiel'], 'Frau Dr. Beispiel'], ['Maria Beispiel', ['Familie Beispiel'], ' Damen und Herren'], ['Maria Beispiel', ['Herrn Karl Beispiel', 'Frau Maria Beispiel'], ' Damen und Herren'], ['Maria Beispiel', ['Frau Maria Beispiel', 'Herrn Karl Beispiel'], ' Damen und Herren'], ['Maria Beispiel', ['MARIA BEISPIEL'], 'Frau Beispiel']];
    const anders = [['Maria Beispiel', ['Herrn', 'Mario Beispiel'], 'r Herr Beispiel'], ['Andrea Beispiel', ['Herrn', 'Andreas Beispiel'], 'r Herr Beispiel'], ['Maria Beispiel', ['Herrn', 'Jonas Beispiel'], 'r Herr Beispiel'], ['Maria Beispiel', ['Jonas Muster'], 'r Herr Muster']];
    const falsch = [], pruef = async (ich, text, soll) => { const s = await app(JETZT); s.setze('p-name', ich); s.w.PruefpaketLesen.fuelle('wg', { felder: { 'wg-b-wg': 200 } }, null, { text }); if (!!s.$('wg-fremd') !== soll) falsch.push([ich, text.split('\n').slice(0, 6).join(' / ')]); };
    for (const [ich, z, an] of gleich) { await pruef(ich, kopf(z, an), false); }
    for (const [ich, z, an] of anders) { await pruef(ich, kopf(z, an), true); }
    for (const a of AMT) { const b = a + '\nDr.-Külz-Ring 19\n01067 Dresden\n'; await pruef('Maria Beispiel', b + kopf(['Frau', 'Maria Beispiel'], 'Frau Beispiel'), false); await pruef('Maria Beispiel', b + kopf(['Herrn', 'Jonas Muster'], 'r Herr Muster'), true); if (a !== 'Musterland Nord') await pruef('Maria Beispiel', b + 'Sehr geehrte Damen und Herren,', false); } // unbekannter Kopf ohne eigenen Namen: lieber nachfragen
    const ich = 'Maria Beispiel', SCHMIDT = 'Auskunft erteilt\nFrau Schmidt\nLindenstraße 3\n90402 Nürnberg\n', dh = ' Damen und Herren';
    await pruef(ich, kopf(['Jonas Muster'], dh), true); await pruef(ich, kopf(['Jonas Muster'], dh).replace(/Sehr geehrte Damen und Herren/, 'Guten Tag Jonas Muster'), true); await pruef(ich, kopf(['Maria Beispiel'], dh), false);
    await pruef(ich, SCHMIDT + kopf(['Frau', 'Maria Beispiel'], 'Frau Beispiel'), false); await pruef(ich, SCHMIDT + kopf(['Maria Beispiel'], dh), false); await pruef(ich, SCHMIDT + kopf(['Herrn', 'Jonas Muster'], 'r Herr Muster'), true); await pruef(ich, SCHMIDT + kopf(['Jonas Muster'], dh), true);
    for (const name of ['ماريا بايشبيل', 'Мария Байшпиль', 'Марія Байшпіль']) for (const p of Object.keys(TAGE)) { // Absender in anderer Schrift
      const s = await app(JETZT); s.w.__solo.set(Object.assign({}, CHECK, p === 'kz' ? { kids: 1, kidsU6: 1, kidsAlter: true } : {})); s.setze('p-name', name); s.lies(brief(p, vor(9))); const a = !!s.$(p + '-fremd'); s.lies(brief(p, vor(9), { person2: true })); s.ok(p);
      ck(`[r9-person] ${p}: Absender „${name}“ – eigener Brief eigen, Brief an Jonas Muster fremd`, !a && !!s.$(p + '-fremd') && !s.schreiben(p).includes(name), [a, !!s.$(p + '-fremd')]);
    }
    { // unbekannter Briefkopf bestätigt: zählt danach nicht als eigener Name
      const s = await app(JETZT), KOPF = 'Musterland Nord\nRingstraße 19\n01067 Dresden\n', lies = (t) => { s.w.PruefpaketLesen.fuelle('wg', { felder: { 'wg-b-wg': 200 } }, null, { text: t }); return !!s.$('wg-fremd'); }; s.setze('p-name', ich);
      const a = lies(KOPF + 'Sehr geehrte Damen und Herren,'); if (a) s.k('wg-fremd-aus'); const b = lies(KOPF + kopf(['Jonas Muster'], dh)), c = lies(KOPF + kopf(['Maria Beispiel'], dh));
      ck('[r9-person] bestätigter Briefkopf macht spätere Briefe anderer Personen nicht zu eigenen', b && !c, [a, b, c]);
    }
    { // Ehepaar ohne eingetragenen Absender: beide bestätigt, dann keine Frage mehr; dritte Person weiter erkannt
      const s = await app(JETZT), lies = (z, an, nr) => { s.w.PruefpaketLesen.fuelle('wg', { felder: { 'wg-b-wg': 200, 'wg-az': nr } }, null, { text: kopf(z, an) }); return !!s.$('wg-fremd'); };
      const m = () => lies(['Frau', 'Maria Beispiel'], 'Frau Beispiel', 'A1'), k = () => lies(['Herrn', 'Peter Beispiel'], 'r Herr Beispiel', 'B2'); const r = [m(), k()]; s.k('wg-fremd-aus'); r.push(k(), m(), lies(['Herrn', 'Jonas Muster'], 'r Herr Muster', 'C3'), m());
      ck('[r9-person] Ehepaar ohne Absender: nach „selber Haushalt“ beide eigen, Dritte fremd', r.join() === 'false,true,false,false,true,false', r);
    }
    { // Tabelle: Anschriftenfeld × Anrede × Nummer × weiteres Feld, jeweils erst der eigene Brief, dann der einer anderen Person, deren zweites Foto, dann wieder der eigene
      const s = await app(JETZT), bad = []; let n = 0;
      const FELD = { getrennt: (v, a) => [a, v], zusammen: (v, a) => [a + ' ' + v], ohne: (v) => [v] };
      const ANREDE = { name: (nach, h) => (h ? 'r Herr ' : ' Frau ') + nach, damen: () => ' Damen und Herren', kundin: () => ' Kundin, sehr geehrter Kunde' };
      const NRN = { eigene: ['A-1', 'B-2'], gleich: ['50.31 Wo', '50.31 Wo'], keine: ['', ''] };
      const EXTRA = { nichts: (t) => t, kopf: (t) => 'Musterland Nord\nRingstraße 19\n01067 Dresden\n' + t, kontaktOben: (t) => 'Auskunft erteilt\nFrau Petra Schmidt\nLindenstraße 3\n90402 Nürnberg\n' + t, kontaktUnten: (t) => t.replace('\nSehr', '\nAuskunft erteilt\nFrau Petra Schmidt\nLindenstraße 3\n90402 Nürnberg\nSehr') };
      const text = (f, a, e, ich2) => EXTRA[e]('Wohngeldbescheid\n' + FELD[f](ich2 ? 'Jonas Muster' : 'Maria Beispiel', ich2 ? 'Herrn' : 'Frau').join('\n') + '\nTestweg 1\n90419 Nürnberg\n\nSehr geehrte' + ANREDE[a](ich2 ? 'Muster' : 'Beispiel', ich2) + ',\nWohngeld monatlich: 200,00 EUR');
      const lies = (t, nr) => { s.w.PruefpaketLesen.fuelle('wg', { felder: Object.assign({ 'wg-b-wg': 200 }, nr ? { 'wg-az': nr } : {}) }, null, { text: t }); return !!s.$('wg-fremd'); };
      for (const abs of [true, false]) for (const f in FELD) for (const a in ANREDE) for (const k in NRN) for (const e in EXTRA) {
        s.w.PruefpaketLeeren(); s.setze('p-name', abs ? 'Maria Beispiel' : ''); n++;
        const eins = lies(text(f, a, e), NRN[k][0]), zwei = lies(text(f, a, e, true), NRN[k][1]); if (zwei) s.setze('wg-kalt', '555');
        const drei = lies(text(f, a, e, true).replace('Jonas', 'Jcnos'), NRN[k][1]), bleibt = s.$('wg-kalt').value, vier = lies(text(f, a, e), NRN[k][0]);
        const fall = [abs ? 'Absender' : 'ohne Absender', f, a, k, e, [eins, zwei, drei, vier], bleibt].join(' ');
        if (eins || vier) bad.push('eigener fremd: ' + fall); if (abs && (!zwei || !drei)) bad.push('fremder eigen: ' + fall);
        if (!abs && !zwei && (k === 'eigene' || a === 'name')) bad.push('fremder eigen: ' + fall); // ohne Absender braucht es die Nummer oder die Anrede als Beleg
        if (k === 'eigene' && zwei && bleibt !== '555') bad.push('Eingabe weg: ' + fall);
        if (abs && zwei) { // Knopf beim zweiten Brief, danach eine dritte Person
          lies(text(f, a, e, true), NRN[k][1]); s.k('wg-fremd-aus'); const d = lies(text(f, a, e, true).replace('Jonas Muster', 'Tim Anders').replace('Herr Muster', 'Herr Anders'), k === 'eigene' ? 'C-3' : NRN[k][0]); if (!d) bad.push('Dritter nach Knopf eigen: ' + fall);
        }
      }
      ck(`[r9-person] Tabelle mit ${n} Briefformen: eigener nie fremd, fremder nie eigen, Eingaben bleiben`, n === 216 && bad.length === 0, [bad.length, bad.slice(0, 12)]);
    }
    ck('[r9-person] Schreibweisen, Behördenkopf, Ehepaar, ähnliche Vornamen richtig zugeordnet', falsch.length === 0, falsch);
  }
  for (const p of Object.keys(TAGE)) { // zweites Foto ohne lesbaren Namen, eigene Eingaben im Brief der anderen Person
    const s = await app(JETZT, { profi }), kind = p === 'kz' ? { kids: 1, kidsU6: 1, kidsAlter: true } : {}, N = `${p}${profi ? ' Profi' : ''}`, ohneName = (t) => t.replace(/(?:Herrn|Frau)\n[^\n]+\n[^\n]+\n\d{5} Nürnberg\n/, '').replace(/Sehr geehrter? (?:Frau|Herr) \w+/, 'Sehr geehrte Damen und Herren');
    s.w.__solo.set(Object.assign({}, CHECK, kind)); s.setze('p-name', NAMEN[p]); s.lies(brief(p, vor(9))); s.lies(brief(p, vor(9), { person2: true })); s.setze(MIETE[p], '333');
    s.lies(ohneName(brief(p, vor(9), { person2: true }))); s.ok(p); const a = [!!s.$(p + '-fremd'), s.$(MIETE[p]).value];
    ck(`[r9-person] ${N}: derselbe fremde Brief noch einmal, Name unleserlich → bleibt fremd, eigene Eingaben bleiben`, a.join() === 'true,333' && !s.schreiben(p).includes(NAMEN[p]), a);
    s.k(p + '-fremd-aus'); ck(`[r9-person] ${N}: „selber Haushalt“ behält das Eingetragene`, s.$(MIETE[p]).value === '333' && s.schreiben(p).startsWith(NAMEN[p]), s.$(MIETE[p]).value);
    const t = await app(JETZT, { profi }); t.w.__solo.set(Object.assign({}, CHECK, kind)); t.setze('p-name', NAMEN[p]); t.lies(brief(p, vor(9))); t.lies(brief(p, vor(9), { person2: true })); t.setze(MIETE[p], '333'); t.lies(ohneName(brief(p, vor(9))));
    ck(`[r9-person] ${N}: danach der eigene Brief ohne lesbaren Namen, eigene Nummer → wieder eigene Angaben`, !t.$(p + '-fremd') && t.$(MIETE[p]).value === (p === 'kz' ? '850' : '750'), [!!t.$(p + '-fremd'), t.$(MIETE[p]).value]);
  }
}
async function kette() {
  { // r9-wgpers und r9-check in der App
    const s = await app(JETZT, { profi: true }); s.w.__solo.set(Object.assign({}, CHECK, { kids: 2, kidsU6: 1, kidsAlter: true })); s.lies(brief('wg', vor(9), { werte: { n: 2 } })); s.ok('wg');
    ck('[r9-wgpers] App: eigene Personenzahl 3 bleibt, 2 steht beim Bescheid, Grund im Schreiben', s.$('wg-n').value === '3' && s.$('wg-b-n').value === '2' && s.gruende('wg').some((z) => /2 Personen berücksichtigt/.test(z)), [s.$('wg-n').value, s.$('wg-b-n').value]);
    ck('[r9-wgpers] Anzeige ohne Euro', !/[23],00 €.{0,20}Personen|Personen im Haushalt.{0,60}\b[23],00/.test(s.txt('wg-erg')));
    const t = await app(JETZT); t.lies(brief('wg', vor(9))); ck('[r9-wgpers] ohne Check: keine Personenzahl vorgegeben', t.$('wg-n').value === '');
  }
  for (const p of Object.keys(TAGE)) {
    const s = await app(JETZT), kind = p === 'kz' ? { kids: 1, kidsU6: 1, kidsAlter: true } : {}; s.w.__solo.set(Object.assign({}, CHECK, kind)); s.lies(brief(p, vor(9))); s.ok(p); const a = s.$(MIETE[p]).value;
    s.w.__solo.set(Object.assign({}, CHECK, kind, { miete: 650 })); s.lies(brief(p, vor(9)));
    ck(`[r9-check] ${p}: im Check berichtigte Miete kommt an`, a === (p === 'kz' ? '850' : '750') && s.$(MIETE[p]).value === (p === 'kz' ? '650' : '550'), [a, s.$(MIETE[p]).value]);
    s.setze(MIETE[p], '612'); s.lies(brief(p, vor(9))); ck(`[r9-check] ${p}: Gegenprobe selbst geänderte Miete bleibt`, s.$(MIETE[p]).value === '612');
  }
  for (const profi of [false, true]) { // eigene Änderung an der Einkommenszeile überlebt Datumswechsel und zweites Foto
    const s = await app(JETZT, { profi }); s.w.__solo.set(CHECK); s.lies(brief('wg', vor(9))); const b = () => s.$('wg-mitglieder').querySelector('input'); b().value = '1300'; K.fire(s, b(), 'input');
    s.setze('wg-datum', vor(12)); s.lies(brief('wg', vor(9))); ck('[r9-check] Wohngeld: selbst geändertes Einkommen bleibt nach Datumswechsel und neuem Foto', b().value === '1300', b().value);
  }
  { // selbst gewählte Mietenstufe überlebt das zweite Foto und den Knopf „selber Haushalt“
    const s = await app(JETZT); s.w.__solo.set(Object.assign({}, CHECK, { mietstufe: '6' })); s.setze('p-name', 'Ali Beispiel'); s.lies(brief('wg', vor(9))); const vorher = s.$('wg-stufe').value; s.setze('wg-stufe', '3'); s.lies(brief('wg', vor(9))); const a = s.$('wg-stufe').value;
    s.lies(brief('wg', vor(12))); ck('[r9-check] Wohngeld: selbst gewählte Stufe eines anderen Orts bleibt auch bei einem Bescheid mit anderem Datum', s.$('wg-stufe').value === '3', s.$('wg-stufe').value);
    s.lies(brief('wg', vor(9), { person2: true })); const leer = s.$('wg-stufe').value; s.setze('wg-stufe', '2'); s.k('wg-fremd-aus');
    ck('[r9-check] Wohngeld: selbst gewählte Mietenstufe bleibt', [vorher, a, leer, s.$('wg-stufe').value].join() === '6,3,,2', [vorher, a, leer, s.$('wg-stufe').value]);
  }
  { // Jobcenter: Tabelle selbst geändert, zweites Foto → Miete und Heizung aus dem Check bleiben; Auswahl und Haken bleiben
    const s = await app(JETZT); s.w.__solo.set(Object.assign({}, CHECK, { kids: 1, kidsU6: 1, kidsAlter: true })); s.lies(brief('bs', vor(9))); const i = s.$('bs-personen').querySelectorAll('input')[1]; i.value = '1234'; K.fire(s, i, 'input'); s.lies(brief('bs', vor(9)));
    ck('[r9-check] Jobcenter: geänderte Tabelle, zweites Foto → Miete und Heizung bleiben', s.$('bs-miete').value === '750' && s.$('bs-heiz').value === '100' && s.$('bs-personen').querySelectorAll('input')[1].value === '1234', [s.$('bs-miete').value, s.$('bs-heiz').value]);
    const t = await app(JETZT); t.w.__solo.set(Object.assign({}, CHECK, { kids: 1, kidsU6: 1, kidsAlter: true })); t.lies(brief('wg', vor(9))); const vorher = t.$('wg-ae').checked; t.$('wg-ae').checked = false; K.fire(t, t.$('wg-ae'), 'change'); t.lies(brief('wg', vor(9)));
    ck('[r9-check] Wohngeld: selbst entfernter Haken „alleinerziehend“ bleibt weg', vorher && !t.$('wg-ae').checked);
  }
  { // Einkommen im Check berichtigt: Tabellen neu
    const s = await app(JETZT); s.w.__solo.set(CHECK); s.lies(brief('bs', vor(9))); s.w.__solo.set(Object.assign({}, CHECK, { ek1Brutto: 1400, ek1Netto: 1100 })); s.lies(brief('bs', vor(9)));
    ck('[r9-check] Jobcenter: berichtigter Lohn kommt an, eine Zeile', s.$('bs-personen').children.length === 1 && s.$('bs-personen').querySelectorAll('input')[1].value === '1400');
  }
  for (const [adults, soll] of [[1, '1'], [2, '2']]) {
    const s = await app(JETZT); s.w.__solo.set(Object.assign({}, CHECK, { adults, kids: 1, kidsU6: 1, ek2Art: 'ohne' })); s.k('goBriefe'); s.k('brief-fk'); s.k('elSelbst');
    ck(`[r9-kiz1] Kinderzuschlag: ${adults} Elternteil(e) aus dem Check`, s.$('kz-zahl').value === soll, s.$('kz-zahl').value);
  }
  { const s = await app(JETZT); s.k('goBriefe'); s.k('brief-fk'); s.k('elSelbst'); s.k('kz-plus'); ck('[r9-kiz1] ohne Check: nie still zwei Eltern', s.$('kz-zahl').value === '' && /Eltern im Haushalt/.test(s.$('kz-erg').textContent), s.$('kz-erg').textContent.slice(0, 200)); }
  { // r9-leeren
    const s = await app(JETZT, { profi: true }); K.nav(s, 'ordner'); K.anlegen(s, 'Fall A');
    s.w.__solo.set({ adults: 1, kids: 1, kidsU6: 1, kidsAlter: true, baby: 'da', egArt1: 'basis', egVor: 2000, egKinder: 1, ek1Art: 'eg', ek1Netto: 900, miete: 900, heizkosten: 100, mietstufe: '6', vermoegen: 500, gebJahr: 1990 });
    for (const a of ['wg', 'fk', 'sa', 'jc']) { s.k('goBriefe'); s.k('brief-' + a); s.k('elSelbst'); } const da = [s.$('wg-stufe').value, s.$('kz-s1').dataset.egBetrag, s.$('ga-sonst1').dataset.egBetrag];
    K.nav(s, 'ordner'); K.anlegen(s, 'Fall B'); s.k('goBriefe'); s.k('brief-wg'); s.setze('wg-datum', vor(9));
    ck('[r9-leeren] Vorbedingung: Fall A mit Stufe VI und Elterngeld', da.join() === '6,900,900', da);
    ck('[r9-leeren] neuer Vorgang: keine Mietenstufe, keine Elterngeld-Marke, kein Hinweis aus Fall A', s.$('wg-stufe').value === '' && !s.d.querySelector('[data-eg-betrag]') && !s.d.querySelector('[data-aus-check]') && !['bs', 'ga', 'kz'].some((p) => s.$(p + '-eg-hinweis') && !s.$(p + '-eg-hinweis').hidden), s.$('wg-stufe').value);
  }
  { // r9-frist
    const s = await app(JETZT), merk = () => { s.k(s.$('bs-fristbox').querySelector('.fri-merken-btn')); return s.$('bs-fristbox').querySelector('.fri-merken .msg').textContent; };
    const offen = () => { K.nav(s, 'ordner'); s.k('or-fristliste'); return [...s.d.querySelectorAll('#friListe .fri-e button')].filter((x) => /Erledigt/.test(x.textContent)); };
    s.lies(brief('bs', vor(9))); s.ok('bs'); merk(); s.lies(brief('bs', vor(9))); s.ok('bs'); const zwei = merk();
    ck('[r9-frist] Gegenprobe: gleiche offene Frist nicht doppelt', /schon/.test(zwei) && offen().length === 1, zwei);
    s.k(offen()[0]); s.lies(brief('bs', vor(9), { person2: true })); s.ok('bs'); const neu = merk();
    ck('[r9-frist] erste erledigt, zweiter Bescheid vom selben Tag: neue offene Frist', /gemerkt/i.test(neu) && offen().length === 1, neu);
  }
}
// ---------- Zusatzrunde ----------
async function zusatz() {
  const f = (x) => x.replace(/\s+/g, ' ');
  for (const profi of [false, true]) {
    for (const p of Object.keys(TAGE)) for (const [tage, zugang, was] of [[20, 0, 'läuft'], [60, 0, 'vorbei'], [60, 10, 'läuft']]) { // Widerspruchsbescheid: Frist läuft / vorbei / mit Ankunftstag
      const s = await app(JETZT, { profi }), N = `${p}${profi ? ' Profi' : ''} ${tage} Tage${zugang ? ' mit Ankunftstag' : ''}`; s.lies(brief(p, vor(9))); s.ok(p); s.schreiben(p);
      const r = { felder: {}, datum: vor(tage), unterart: 'wsb' }; s.w.PruefpaketLesen.fuelle({ bs: 'jc', ga: 'sa', wg: 'wg', kz: 'fk' }[p], r, null); s.$(p + '-datum').dataset.ok = '1'; K.fire(s, s.$(p + '-datum'), 'change'); if (zugang) s.setze(p + '-zugang', vor(zugang));
      const t = s.txt(p + '-fristbox'), knopf = s.$(p + '-wid-mach');
      ck(`[r9-wsb] ${N}: Frist ${was}, Klage, nie „Widerspruch“ oder Überprüfung`, (was === 'läuft' ? /Klage bis \d/.test(t) : /abgelaufen/.test(t)) && /Das ist ein Widerspruchsbescheid/.test(t) && !/Widerspruch bis|Frist für den Widerspruch/.test(t) && !s.$(p + '-ue-mach') && knopf.hidden && s.$(p + '-wid-text').hidden, t.slice(0, 300));
      s.lies(brief(p, vor(60))); s.ok(p); ck(`[r9-wsb] ${N}: Gegenprobe normaler Bescheid danach → Widerspruch/Überprüfung wieder da`, !knopf.hidden && !!s.$(p + '-ue-mach') && /Frist für den Widerspruch/.test(s.frist(p)), s.frist(p));
    }
    // „Meine Anträge“: Bescheid nach eingelegtem Widerspruch → fragen
    for (const antwort of ['ja', 'nein']) {
      const s = await app(JETZT, { profi }); s.w.__solo.set(CHECK); K.nav(s, 'ordner'); s.k('or-antraege'); await K.warte(30); const a = () => s.d.querySelector('#ant-ggeld');
      const stand = (st, dat) => { s.k(a().querySelector('.ant-aendern-btn')); const r = s.$('antS-ggeld-' + st); r.checked = true; K.fire(s, r, 'change'); s.$('antDatum-ggeld').value = dat; K.submit(s, a().querySelector('form')); };
      if (antwort === 'ja') { stand('bescheid', vor(9)); s.k(a().querySelector('.ant-bescheid')); ck('[r9-wsb] Gegenprobe ohne Widerspruch davor: keine Frage, „Widerspruch bis“', !s.$('bs-wsb-frage') && /Widerspruch bis/.test(s.frist('bs'))); K.nav(s, 'ordner'); s.k('or-antraege'); }
      stand('bescheid', vor(110)); stand('wid', antwort === 'ja' ? '' : vor(100)); stand('bescheid', vor(8)); s.k(a().querySelector('.fri-merken-btn')); const gemerkt = (s.mem['lotse.fristliste'] || '') + JSON.stringify(s.mem);
      s.k(a().querySelector('.ant-bescheid')); const offen = !!s.$('bs-wsb-frage') && s.$('bs-wid-mach').hidden && !/bis \d/.test(s.txt('bs-fristbox')); s.k('bs-wsb-' + antwort); const t = s.frist('bs');
      ck(`[r9-wsb] Bescheid nach eingelegtem Widerspruch${profi ? ' Profi' : ''}: Frage, „${antwort}“ → ${antwort === 'ja' ? 'Klage' : 'Widerspruch'}; Frist aus „Meine Anträge“ ohne das Wort Widerspruch`, offen && (antwort === 'ja' ? /Klage bis/.test(t) && s.$('bs-wid-mach').hidden : /Widerspruch bis/.test(t) && !s.$('bs-wid-mach').hidden) && /Frist aus einem Brief/.test(a() ? (K.nav(s, 'ordner'), s.k('or-fristliste'), s.txt('friListe')) : ''), [offen, t, gemerkt.length]);
    }
    { // Pflege: Frage sichtbar, „Höherstufung“ wählbar, Antwort führt weiter; eingelesener Widerspruchsbescheid: Hinweis sichtbar
      const s = await app(JETZT, { profi }), sicht = (id) => { const e = s.$(id); return !!e && !e.closest('[hidden]'); }; s.k('goBriefe'); s.k('brief-pk'); s.k('elSelbst'); s.w.PruefpaketLesen.datum('pk', vor(8), true);
      const a = [sicht('pf-wsb-frage'), sicht('pf-art-h'), sicht('pf-wid-mach')]; s.k('pf-wsb-ja'); const b = [sicht('pf-vorbei') && /nur die Klage/.test(s.txt('pf-vorbei')), sicht('pf-art-h'), sicht('pf-wid-mach')]; s.k('pf-art-h'); s.$('pf-art-h').checked = true; K.fire(s, s.$('pf-art-h'), 'change'); const c = sicht('pf-wid-mach');
      s.$('pf-art-w').checked = true; K.fire(s, s.$('pf-art-w'), 'change'); s.w.PruefpaketLesen.datum('pk', vor(8), true); const d = sicht('pf-wsb-frage'); s.k('pf-wsb-nein'); const e = sicht('pf-wid-mach');
      ck(`[r9-wsb] Pflege${profi ? ' Profi' : ''}: Frage und Hinweis sichtbar, Höherstufung bleibt, „Ja“ berichtigen, „Nein“ → Widerspruch`, a.join() === 'true,true,false' && b.join() === 'true,true,false' && c && d && e, [a, b, c, d, e]);
      const t = await app(JETZT, { profi }); t.k('goBriefe'); t.k('brief-jc'); t.w.PruefpaketLesen.datum('jc', null, true); const leer = !!t.$('bs-wsb-frage'); t.setze('bs-datum', vor(8)); ck(`[r9-wsb] ohne Bescheiddatum${profi ? ' Profi' : ''}: Frage kommt, sobald das Datum eingetragen ist`, !leer && !!t.$('bs-wsb-frage'), leer);
    }
    { // Schreiben zum Brief einer anderen Person kommt nicht in den Vorgang (und so nicht in die Weitergabe)
      const s = await app(JETZT, { profi }), text = () => { let x = ''; s.w.SoloMehr.speicher.get('lotse.schreiben', (v) => { x = v || ''; }); return x; }; s.w.__solo.set(CHECK); s.setze('p-name', NAMEN.bs); s.lies(brief('bs', vor(9))); s.ok('bs'); s.schreiben('bs'); await K.warte(400); const a = text();
      s.lies(brief('bs', vor(9), { person2: true })); s.ok('bs'); s.schreiben('bs'); await K.warte(400); const b = text(); s.k('bs-fremd-aus'); s.schreiben('bs'); const frage = !!s.$('bs-ersetzen'); if (frage) s.k('bs-ersetzen-ja'); await K.warte(400); const c = text(); // Paket 1, Punkt 10: erst nach „Ersetzen“
      ck(`[r9-person] gespeichertes Schreiben${profi ? ' Profi' : ''}: eigenes bleibt, fremdes nicht gespeichert, nach „selber Haushalt“ schon`, a.includes(NR.jc[0]) && b.includes(NR.jc[0]) && !b.includes(NR.jc[1]) && frage && c.includes(NR.jc[1]), [a.length, b.length, c.length, frage]);
    }
  }
  for (const [plz, ort, alt, neu] of [['71032', '', '6', '400'], ['14464', 'Rangsdorf', '3', '300']]) { // „Für Klient zusammenstellen“ mit einem noch nicht geöffneten Vorgang
    const mem = { 'lotse.ack': '1' }, s = await app('2026-12-20T10:00:00', { profi: true, mem }), OPT = { adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 1100, ek1Netto: 980, miete: 900, heizkosten: 80, gebJahr: 1955, vermoegen: 0 };
    K.nav(s, 'ordner'); K.anlegen(s, 'Alt'); await K.warte(50); s.w.__solo.set(OPT); s.setze('plz', plz); if (ort) { const sel = s.d.querySelector('#plzOut .plz-alt select'); sel.value = [...sel.options].find((x) => x.textContent.startsWith(ort)).value; K.fire(s, sel, 'change'); }
    const st = s.w.__solo.state().mietstufe; s.w.__solo.speichern(); await K.warte(400); K.nav(s, 'ordner'); K.anlegen(s, 'Neu'); await K.warte(50); s.w.__solo.set(Object.assign({}, OPT, { miete: 500 })); s.w.__solo.speichern(); await K.warte(500);
    const t = await app('2027-01-05T10:00:00', { profi: true, mem }); await K.warte(200); t.k('kbOpen'); await K.warte(50); const vs = [...t.d.querySelectorAll('#kbWahl select')].find((x) => /Alt/.test(x.textContent)); vs.value = [...vs.options].find((x) => /Alt/.test(x.textContent)).value; K.fire(t, vs, 'change'); await K.warte(200);
    const blatt = (/Wohngeld.{0,200}/.exec([...t.d.querySelectorAll('#kbSeite *')].map((x) => (x.children.length ? '' : x.textContent)).filter(Boolean).join(' ')) || [''])[0];
    ck(`[r9-klient] Blatt im Januar für ${ort || plz}, Vorgang nicht geöffnet: neue Mietenstufe (ab ${neu} €)`, st === alt && blatt.includes(neu), [st, blatt]);
  }
  { // [klient-unterhalt-bis] Unterhalt nicht beantwortet: Das Blatt nennt für einen nicht geöffneten Vorgang dieselbe Obergrenze wie für den geöffneten, nie eine Untergrenze (Prüferfund 26.12.2026)
    const s = await app(JETZT, { profi: true }), OPT = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, kidsAlter: true, young: 0, ek1Art: 'lohn', ek1Brutto: 1500, ek1Netto: 1200, miete: 620, vermoegen: 0, unterhalt: '', gebJahr: 1990 };
    for (const n of ['Alt', 'Neu']) { K.nav(s, 'ordner'); K.anlegen(s, n); await K.warte(50); s.w.__solo.set(OPT); s.setze('plz', '91054'); s.w.__solo.speichern(); await K.warte(400); }
    s.k('kbOpen'); await K.warte(50); const blatt = () => [...s.d.querySelectorAll('#kbSeite *')].map((x) => (x.children.length ? '' : x.textContent)).filter((x) => /€/.test(x)).join(' | '), offen = blatt();
    const vs = [...s.d.querySelectorAll('#kbWahl select')].find((x) => /Alt/.test(x.textContent)); vs.value = [...vs.options].find((x) => /Alt/.test(x.textContent)).value; K.fire(s, vs, 'change'); await K.warte(200); const zu = blatt();
    ck('[klient-unterhalt-bis] nicht geöffneter Vorgang: gleiches Blatt wie der geöffnete, Beträge als „bis“', /bis (etwa|ca\.)/.test(offen) && offen === zu, [offen.slice(0, 200), zu.slice(0, 200)]);
  }
  { // Seiten der Pflege über Silvester offen
    const s = await app('2026-12-31T20:00:00'); s.w.__solo.set({ adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 1100, ek1Netto: 980, miete: 500, gebJahr: 1950, pflegegrad: '3', plz: '90419' }); s.k(s.$('c-pflege').querySelectorAll('.pi-link')[2]);
    const a = f(s.$('pflegeInfo').textContent); s.uhr('2027-01-04T10:00:00'); s.d.dispatchEvent(new s.w.Event('visibilitychange')); await K.warte(30); const b = f(s.$('pflegeInfo').textContent);
    const t = await app('2027-01-04T10:00:00'); t.w.__solo.set({ adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 1100, ek1Netto: 980, miete: 500, gebJahr: 1950, pflegegrad: '3', plz: '90419' }); t.k(t.$('c-pflege').querySelectorAll('.pi-link')[2]);
    ck('[r9-silvester] Erklärseite der Pflegekasse bleibt offen: im Januar dieselben Werte wie nach Neustart', a !== b && b === f(t.$('pflegeInfo').textContent), b.slice(0, 200));
  }
}
// ---------- Abschlussrunde 9: Angaben aus dem Check mit offenem Betrag ----------
// r9-uvg (Unterhaltsvorschuss), r9-wechsel (Kind zum Teil beim anderen Elternteil), r9-angaben (jede Check-Angabe, die Rechenwerte ändert, kommt
// in der Bescheid-Prüfung an oder wird dort genannt)
const KZ = require('../erweiterungen/bescheid-kiz.js');
const AE = { adults: 1, kids: 1, kidsU6: 1, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 1500, ek1Netto: 1150, miete: 850, heizkosten: 100, mietstufe: '3', gebJahr: 1990, vermoegen: 100, plz: '90419' };
async function offen(profi) {
  const N = profi ? ' Profi' : '', frei = R.sgb2Freibetrag(1500, true), r2 = (x) => Math.round(x * 100) / 100, RB = R.RULES.regelbedarf;
  const geld = (e) => ({ sicher: /zu wenig/.test(e) });
  for (const [iso, dat] of [['2026-12-20T10:00:00', '2026-12-10'], ['2027-01-20T10:00:00', '2027-01-12']]) {
    const j = +dat.slice(0, 4), u5 = R.uvgSatz(j + 0.05).bis5, kg = R.kindergeldFuer(j + 0.05), J2 = ` ${j}${N}`;
    // Musterbescheid je Amt: u = Unterhaltsvorschuss im Bescheid (je Kind), n Kinder unter 6, w = Wechselmodell, f = eingebauter Fehler (Einkommen zu hoch)
    const muster = (p, o) => {
      const n = o.n || 1, u = (o.u || 0) * n, ae = r2(0.36 * RB.alleinstehend * (o.w ? 0.5 : 1));
      if (p === 'bs') return { regel: r2(RB.alleinstehend + n * RB.kind0 * (o.regel || 1)), ae: o.ohneAE ? 0 : ae, gm: 750, heiz: 100, eink: r2(1150 - frei + u + (o.f || 0)), kg: n * kg };
      if (p === 'wg') { const m = (x) => W.rechne({ personen: 1 + n, stufe: 3, bruttokalt: 750, alleinerziehend: true, mitglieder: [{ art: 'lohn', brutto: 1500, abzug: 20 }, { art: 'ohne', unterhalt: x }], datum: dat }, R), r = m(u + (o.f || 0)); return { kalt: 750, miete: r.miete, eink: r.einkommen, wg: r.wohngeld, n: 1 + n }; }
      const k = KZ.rechne({ eltern: [{ brutto: 1500, netto: 1150 }], kinder: Array.from({ length: n }, () => ({ alter: 3, unterhalt: (o.u || 0) + (o.f || 0) / n })), wohnkosten: 850, datum: dat, wechselHalb: !!o.w }, R);
      return { kiz: r2(o.w ? KZ.rechne({ eltern: [{ brutto: 1500, netto: 1150 }], kinder: [{ alter: 3, unterhalt: 0 }], wohnkosten: 850, datum: dat }, R).summeKinder - (o.f || 0) : k.kiz), wohn: 850, bedarf: r2(k.bedarf - (o.ohneAE ? ae : 0)), eink: k.einkEltern };
    };
    const lauf = async (p, check, o) => { const s = await app(iso, { profi }); s.w.__solo.set(Object.assign({}, AE, check)); s.lies(brief(p, dat, { werte: muster(p, o) })); s.ok(p); if (p === 'kz') { const m = s.$('kz-b-jahre'); m.value = 'beide'; K.fire(s, m, 'input'); K.fire(s, m, 'change'); } /* Monate wählt die Person ([kiz-monate]) */ const a = s.txt(p + '-erg'); return { s, erg: a, g: s.gruende(p), frage: (k) => new RegExp(k).test(a) }; };
    const UF = /Bekommt ein Kind Unterhaltsvorschuss/, WF = /zum Teil beim anderen Elternteil|beim anderen Elternteil, und wie/;
    for (const p of ['bs', 'wg', 'kz']) {
      const faelle = [['Unterhalt fehlt', { unterhaltFehlt: true }, { u: u5 }], ['nichts angegeben', {}, { u: u5 }], ['100 € Unterhalt, Rest Vorschuss', { unterhalt: 100, unterhaltFehlt: true }, { u: u5 }], ['zwei Kinder', { kids: 2, kidsU6: 2, unterhaltFehlt: true }, { u: u5, n: 2 }]];
      const schlecht = [];
      for (const [name, check, o] of faelle) { const x = await lauf(p, check, o); if (x.g.length || geld(x.erg).sicher || !UF.test(x.erg) || x.s.errors.length) schlecht.push([name, x.g, x.erg.slice(0, 160)]); }
      ck(`[r9-uvg] ${TAGE[p]}${J2}: richtiger Bescheid mit Unterhaltsvorschuss → kein Grund, nichts „zu wenig“, dafür die Frage`, schlecht.length === 0, schlecht);
      const gross = await lauf(p, { unterhaltFehlt: true }, { u: u5, f: 400 }), bezahlt = await lauf(p, { unterhalt: 450 }, { u: 450, f: 200 });
      const zeigt = (x) => (profi ? /zu wenig/.test(x.erg) || x.g.length > 0 : /weicht/.test(x.erg));
      ck(`[r9-uvg] Gegenproben ${TAGE[p]}${J2}: weit zu viel Einkommen wird gefunden, voll gezahlter Unterhalt stellt die Frage nicht`, zeigt(gross) && zeigt(bezahlt) && !UF.test(bezahlt.erg), [gross.erg.slice(0, 200), bezahlt.erg.slice(0, 200)]);
      if (profi && p === 'bs') ck(`[r9-uvg] Gegenprobe jc${J2}: sicher ist nur der Teil über dem höchsten Unterhaltsvorschuss`, gross.g.length === 1 && bezahlt.g.length >= 1 && !gross.erg.includes('Vermutlich 627'), [gross.g, gross.erg.slice(0, 120)]);
      // Frage beantwortet: eingetragen → passt; 0 → wieder sicher
      const feld = (s) => (p === 'bs' ? s.$('bs-personen').children[1].querySelectorAll('input')[3] : p === 'kz' ? s.$('kz-kinder').children[0].querySelectorAll('input')[1] : s.$('wg-mitglieder').children[0].querySelectorAll('input')[1]);
      const x = await lauf(p, { unterhaltFehlt: true }, { u: u5 }), ein = (v) => { const el = feld(x.s); el.value = String(v); K.fire(x.s, el, 'input'); return x.s.txt(p + '-erg'); };
      const mit = ein(u5), null0 = ein(0);
      ck(`[r9-uvg] ${TAGE[p]}${J2}: Betrag beim Kind eingetragen → passt; 0 eingetragen → sicher „zu wenig“`, !UF.test(mit) && (profi ? !/zu wenig/.test(mit) : /stimmt mit der allgemeinen Rechnung/.test(mit)) && !UF.test(null0) && (profi ? /zu wenig/.test(null0) : /weicht/.test(null0)), [mit.slice(0, 200), null0.slice(0, 200)]);
      if (p === 'bs') { // zwei Kinder nur mit Altersgruppe (3 und 8 Jahre): beide Rechnungen mit denselben Altersstufen
        const a = await app(iso, { profi }); a.w.__solo.set(Object.assign({}, AE, { kids: 2, kidsU6: 1, unterhaltFehlt: true })); a.lies(brief('bs', dat, { werte: { regel: RB.alleinstehend + RB.kind0, ae: r2(0.36 * RB.alleinstehend), gm: 750, heiz: 100, eink: r2(1150 - frei), kg: 2 * kg } })); a.ok('bs');
        const soll = (RB.alleinstehend + RB.kind0 + RB.kind).toLocaleString('de-DE', { minimumFractionDigits: 2 });
        ck(`[r9-uvg] jc${J2}: ein Kind fehlt im Regelbedarf → sicher, mit dem richtigen Regelbedarf aller Altersstufen`, a.txt('bs-erg').includes(soll) && (!profi || a.gruende('bs').some((x) => x.includes(soll))), [soll, a.txt('bs-erg').slice(0, 300)]);
      }
      if (p === 'wg' && j === 2027) { const a = await lauf(p, { unterhaltFehlt: true }, { u: u5 }), el = feld(a.s); el.value = String(R.uvgSatz(2026.5).bis5); K.fire(a.s, el, 'input'); ck(`[r9-uvg] wg${J2}: alter Satz aus 2026 eingetragen, Bescheid mit dem neuen → kein Grund`, !a.s.gruende(p).length && !/zu wenig/.test(a.s.txt(p + '-erg')), a.s.txt(p + '-erg').slice(0, 200)); }
      if (p !== 'wg') { // Einträge je Kind: Teil-Unterhalt, Waisenrente, nur ein Kind eingetragen – der Rest bleibt offen, kein Grund
        const u17 = R.uvgSatz(j + 0.05).bis17, rows = (s) => [...s.$(p === 'bs' ? 'bs-personen' : 'kz-kinder').children].filter((tr) => p === 'kz' || tr.dataset.rolle === 'kind');
        const bad = [], blind = [];
        for (const [name, check, alter, je, ein] of [
          ['2 Kinder, je 50 € Unterhalt', { kids: 2, kidsU6: 2, unterhalt: 100, unterhaltFehlt: true }, [2, 4], [u5, u5], [50, 50]],
          ...(j === 2027 ? [['alter Satz aus 2026 eingetragen', { unterhaltFehlt: true }, [3], [u5], [R.uvgSatz(2026.5).bis5]]] : []),
          ['Kind gerade 6, Satz bis 5 eingetragen', { unterhaltFehlt: true }, [6], [R.uvgSatz(j + 0.05).bis11], [u5]],
          ['Waisenrente 150 €', { waisen: 150, unterhaltFehlt: true }, [3], [u5], [150]],
          ['Kinder 2 und 15, nur das kleine eingetragen', { kids: 2, kidsU6: 1, kids14: 1, unterhaltFehlt: true }, [2, 15], [u5, u17], [u5, '']],
          ['Kinder 2 und 12, nur das kleine eingetragen', { kids: 2, kidsU6: 1, kinder12: true, unterhaltFehlt: true }, [2, 12], [u5, u17], [u5, '']]]) {
          for (const zuviel of [0, 600]) {
            const s = await app(iso, { profi }); s.w.__solo.set(Object.assign({}, AE, check)); const summe = je.reduce((a, x) => a + x, 0), n = alter.length;
            const mehr = r2(0.36 * RB.alleinstehend), regel = alter.reduce((a, x) => a + (x < 6 ? RB.kind0 : x < 14 ? RB.kind : RB.kind14), RB.alleinstehend);
            const k = KZ.rechne({ eltern: [{ brutto: 1500, netto: 1150 }], kinder: alter.map((a, i) => ({ alter: a, unterhalt: je[i] })), wohnkosten: 850, datum: dat }, R);
            s.lies(brief(p, dat, { werte: p === 'bs' ? { regel, ae: mehr, gm: 750, heiz: 100, eink: r2(1150 - frei + summe + zuviel), kg: n * kg } : { kiz: zuviel ? 1 : k.kiz, wohn: 850, bedarf: k.bedarf, eink: k.einkEltern } })); s.ok(p);
            rows(s).forEach((tr, i) => { const el = tr.querySelectorAll('input'), b = el[p === 'bs' ? 3 : 1]; el[0].value = String(alter[i]); b.value = String(ein[i]); K.fire(s, el[0], 'input'); K.fire(s, b, 'input'); });
            if (s.$(p + '-ungepr-ok')) { s.$(p + '-ungepr-ok').checked = true; K.fire(s, s.$(p + '-ungepr-ok'), 'change'); }
            const e = s.txt(p + '-erg'), g = s.gruende(p);
            if (!zuviel && (g.length || /zu wenig|fehlen noch/.test(e) || !UF.test(e))) bad.push([name, g, e.slice(0, 200)]);
            if (zuviel && (/fehlen noch/.test(e) || !(profi ? g.length : /weicht/.test(e)))) blind.push([name, e.slice(0, 200)]);
          }
        }
        ck(`[r9-uvg] ${TAGE[p]}${J2}: Teilbeträge beim Kind eingetragen (Unterhalt, Waisenrente, nur ein Kind) → Rest bleibt offen, kein Grund`, bad.length === 0, bad);
        ck(`[r9-uvg] Gegenprobe ${TAGE[p]}${J2}: großer Fehler wird auch dann gefunden`, blind.length === 0, blind);
      }
      if (p === 'wg') continue;
      const w = await lauf(p, { unterhaltFehlt: true, uvgWechsel: true }, { w: true }), ohne = await lauf(p, { unterhaltFehlt: true, uvgWechsel: true }, { w: true, ohneAE: true }), normal = await lauf(p, { unterhalt: 450 }, { w: true, u: p === 'bs' ? 450 : 0 });
      ck(`[r9-wechsel] ${TAGE[p]}${J2}: halber Mehrbedarf im Wechselmodell → kein Grund, dafür die Frage`, !w.g.length && !geld(w.erg).sicher && WF.test(w.erg) && !UF.test(w.erg), [w.g, w.erg.slice(0, 250)]);
      ck(`[r9-wechsel] Gegenproben ${TAGE[p]}${J2}: ganz ohne Mehrbedarf bleibt es eine sichere Abweichung; genau der halbe ohne Angabe im Check → Frage, kein Grund`, zeigt(ohne) && (!profi || ohne.g.length > 0) && !normal.g.length && WF.test(normal.erg) && !/zu wenig/.test(normal.erg), [ohne.erg.slice(0, 200), ohne.g, normal.erg.slice(0, 200)]);
      if (p === 'bs') { const t = await lauf(p, { unterhaltFehlt: true, uvgWechsel: true }, { w: true, regel: 0.5 }); ck(`[r9-wechsel] jc${J2}: Kind nur anteilig im Regelbedarf → kein Grund`, !t.g.length && WF.test(t.erg), [t.g, t.erg.slice(0, 200)]); }
    }
  }
  // r9-angaben: jede Angabe ändert den Check und steht danach in der Prüfung (Feld) oder in der Liste „nicht geprüft“
  const P1 = { adults: 1, kids: 0, ek1Art: 'lohn', ek1Brutto: 1000, ek1Netto: 800, miete: 850, heizkosten: 100, mietstufe: '3', gebJahr: 1990, vermoegen: 100, plz: '90419' }, RENTE = Object.assign({}, P1, { gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 620 });
  for (const [p, basis, plus, beleg] of [
    ['bs', P1, { schwanger: true }, /13\. Woche gilt/], ['bs', P1, { warmwasser: true }, 'bs-ww'], ['bs', P1, { ernaehrung: true }, /Mehrbedarf \(laut Check/], ['bs', P1, { teilhabe: true, bhPerson: 'erwNach25', gdb: '50' }, /Mehrbedarf \(laut Check/],
    ['ga', RENTE, { warmwasser: true }, 'ga-ww'], ['ga', RENTE, { mzG: true, gdb: '50', bhPerson: 'erwNach25' }, /Merkzeichen G \(laut Check/], ['ga', RENTE, { ernaehrung: true }, /Mehrbedarf \(laut Check/],
    ['wg', P1, { gdb: '100', bhPerson: 'erwNach25' }, /Schwerbehinderung oder Pflegegrad \(laut Check/], ['wg', P1, { gdb: '50', pflegegrad: '2', bhPerson: 'erwNach25' }, /Schwerbehinderung oder Pflegegrad/], ['wg', P1, { pflegegrad: '3' }, /Schwerbehinderung oder Pflegegrad/], ['wg', P1, { bhWeitere: '1', gdb: '20', bhPerson: 'erwNach25' }, /Schwerbehinderung oder Pflegegrad/],
    ['kz', AE, { unterhalt: 450, schwanger: true }, /Mehrbedarf \(laut Check/], ['kz', AE, { unterhalt: 450, warmwasser: true }, /Mehrbedarf \(laut Check/]]) {
    const da = async (check) => { const s = await app('2026-12-20T10:00:00', { profi }); s.w.__solo.set(check); s.lies(brief(p, '2026-12-10')); s.ok(p); const sec = s.txt(p + '-erg'); return { s, ja: typeof beleg === 'string' ? s.$(beleg).checked : beleg.test(sec) }; };
    const a = await da(Object.assign({}, basis, plus)), b = await da(basis);
    ck(`[r9-angaben] ${TAGE[p]}${N}: ${JSON.stringify(plus)} kommt an oder wird genannt; ohne die Angabe nicht`, a.ja && !b.ja && !a.s.errors.length, [a.ja, b.ja, a.s.txt(p + '-erg').slice(0, 200)]);
  }
  { // Angabe im Check zurückgenommen und neuer Vorgang: nichts bleibt; selbst geändertes Häkchen bleibt
    const s = await app('2026-12-20T10:00:00', { profi }); s.w.__solo.set(Object.assign({}, P1, { warmwasser: true })); s.lies(brief('bs', '2026-12-10')); s.ok('bs'); const an = s.$('bs-ww').checked;
    s.w.__solo.set(Object.assign({}, P1, { warmwasser: false })); s.lies(brief('bs', '2026-12-11')); const aus = s.$('bs-ww').checked; s.$('bs-ww').checked = true; K.fire(s, s.$('bs-ww'), 'change'); s.lies(brief('bs', '2026-12-12'));
    ck(`[r9-angaben] Warmwasser${N}: im Check zurückgenommen → Häkchen weg; selbst gesetzt → bleibt`, an && !aus && s.$('bs-ww').checked);
  }
  { // Fund 4: fremder Brief ohne lesbares Datum, dann „Bescheid prüfen“ aus „Meine Anträge“
    const s = await app(JETZT, { profi }); s.w.__solo.set(CHECK); s.lies(brief('bs', vor(20))); s.ok('bs'); s.lies(brief('bs', null, { person2: true })); const f = s.w.PruefpaketLesen.fremd('bs'), nr = s.$('bs-bg').value;
    s.w.PruefpaketLesen.datum('jc', vor(9));
    ck(`[r9-person] fremder Brief ohne Datum, dann eigener Bescheid aus „Meine Anträge“${N}: fremde Nummer und Beträge weg, eigenes Datum da`, f && nr === NR.jc[1] && !s.w.PruefpaketLesen.fremd('bs') && s.$('bs-bg').value === '' && s.$('bs-b-regel').value === '' && s.$('bs-datum').value === vor(9), [f, nr, s.$('bs-bg').value]);
  }
}
(async () => { kerne(); await werte(); await zusatz(); for (const p of [false, true]) { await rest(p); await person(p); await offen(p); } await kette(); ende(); })().catch((e) => { console.log('FEHLER', e); process.exit(1); });
