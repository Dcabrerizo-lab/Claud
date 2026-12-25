// „Hat sich etwas geändert?“ (src/aenderung.js, Rechenteil; Ideen von David 25.12.2026): Momentaufnahme je Antrag, Vergleich mit den Angaben von heute, was zu tun ist.
//  [aend-auszug]  Die gespeicherten Felder reichen: gleiche Lage wie mit dem ganzen Check, für jede Leistung in jedem Fall der Fallbibliothek; Datensparsamkeit
//  [aend-gleich]  Gegenprobe: ohne Änderung keine Meldung (jeder Fall der Fallbibliothek); Rundung und kleine Beträge melden nichts
//  [aend-faelle]  Miete, Lohn, Kind geboren, 6/18/25, Partner, Umzug, drei kleine Mieterhöhungen, Wege, Bewilligung endet, neue Werte
//  [aend-folge]   Was zu tun ist, Schwellen § 27 WoGG, Kinderzuschlag nur alle sechs Monate, Quellen mit Datum
//  [aend-melden]  Meldepflicht wird nie verschwiegen (Prüfung 25.12.2026, E1–E5), Regel über die Fallbibliothek
//  [aend-bescheid] [aend-kinder] [aend-unklar]  Nachprüfung 25.12.2026 (N1–N3): Bescheid zum richtigen Antrag, andere Kinder, nicht vergleichbare Beträge
//  [aend-ablage]  Ablage in „Meine Anträge“, alte Einträge, fremde Daten; [aend-weitergabe] geht nie mit
'use strict';
const fs = require('fs'), path = require('path');
globalThis.FristenOrdner = require('../src/fristen.js');
const A = require('../src/aenderung.js');
const Ant = require('../src/antraege.js');
const W = require('../src/weitergabe.js');
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : JSON.stringify(x).slice(0, 700)); } };
const T0 = '2026-08-10', T1 = '2026-11-20';
// Alleinerziehend, Kind 8, Lohn; Mietenstufe VI, damit die Miete unter dem Höchstbetrag liegt und Änderungen wirken
const B = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, kidsAlter: true, young: 0, art1: 'lohn', brutto: 2000, netto: 1500, miete: 480, vermoegen: 1000, mietstufe: 6, bundesland: 'BY', unterhalt: 300, gebJahr: 1990, bezug: {} };
const mit = (o) => Object.assign({}, B, o);
const gem = (ids, inp, tag, stand) => { const a = {}; [].concat(ids).forEach((id) => { a[id] = A.eintrag(null, A.merken(inp || B, id, tag || T0, stand || 'bewilligt')); }); return { v: 1, a }; };
const v = (ids, neu, o) => { o = o || {}; const g = gem(ids, o.alt, o.von, o.stand), r = A.vergleiche(g, neu, o.tag || T1, o.opt); r.je = {}; r.eintraege.forEach((e) => { r.je[e.leistung] = e; }); return r; };
const keys = (e) => e.aenderungen.map((x) => x.key.replace('aend.f.', '')), zeit = (e) => e.zeit.map((x) => x.key.replace('aend.zeit.', '')), tun = (e) => e.folge.map((x) => x.tun);
const kurz = (r) => r.eintraege.map((e) => [e.leistung, e.art, keys(e), zeit(e), tun(e), e.vorher && [e.vorher.z, e.vorher.lo, e.vorher.hi], [e.nachher.z, e.nachher.lo, e.nachher.hi]]);

// ---------- [aend-auszug], [aend-gleich] über die Fallbibliothek ----------
{
  const D = path.join(__dirname, 'fallbibliothek'), falsch = [], laut = [], fremd = new Set(); let faelle = 0;
  fs.readdirSync(D).filter((f) => /^faelle.*\.json$/.test(f)).forEach((f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')).faelle.forEach((x) => {
    const i = x.eingaben; if (!i || typeof i !== 'object') return;
    faelle++; Object.keys(i).forEach((k) => { if (k !== 'bezug' && !A.ALLE.includes(k)) fremd.add(k); });
    const ganz = A.lage(i, T0).je;
    Object.keys(ganz).forEach((id) => { if (A.FELDER[id] && JSON.stringify(A.lage(A.auszug(i, id), T0).je[id]) !== JSON.stringify(ganz[id])) falsch.push(x.id + ' ' + id); });
    if (JSON.stringify(A.lage(A.auszug(i, 'wohngeld'), T0).je) !== JSON.stringify(ganz)) falsch.push(x.id + ' ganz');
    const r = v(['wohngeld', 'kindergeld', 'uvg', 'pflege'], i, { alt: i }); if (!r.nichts) laut.push([x.id, kurz(r)]);
  }));
  ck('[aend-auszug] genug Fälle', faelle > 400, faelle);
  ck('[aend-auszug] Auszug ergibt je Leistung dieselbe Lage wie der ganze Check', !falsch.length, falsch);
  ck('[aend-auszug] jede Angabe des Checks ist bekannt', !fremd.size, [...fremd]);
  ck('[aend-gleich] ohne Änderung meldet kein Fall etwas', !laut.length, laut);
  const rules = fs.readFileSync(path.join(__dirname, '..', 'src', 'rules.js'), 'utf8'), gelesen = new Set([...rules.matchAll(/\binp\.(\w+)/g)].map((m) => m[1]));
  ck('[aend-auszug] neue Angabe in src/rules.js fehlt in src/aenderung.js', ![...gelesen].some((k) => !['heute', 'bezug', 'ohneWege'].includes(k) && !A.ALLE.includes(k)), [...gelesen].filter((k) => !A.ALLE.includes(k)));
}
{
  const m = A.merken(mit({ gdb: '50', name: 'Maria', geb: '1990-01-01' }), 'kindergeld', T0, 'abgeschickt');
  ck('[aend-auszug] datensparsam: Kindergeld merkt weder Miete noch Vermögen noch Behinderung, nie Namen', !['miete', 'vermoegen', 'gdb', 'name', 'geb', 'bezug', 'netto'].some((k) => k in m.f) && m.f.kids === 1, m);
  ck('[aend-auszug] unbrauchbare Eingaben: null', A.merken(null, 'wohngeld', T0, 'bewilligt') === null && A.merken(B, 'wohngeld', '2026-02-30', 'bewilligt') === null && A.merken(B, 'wohngeld', T0, 'quatsch') === null && A.merken(B, '<b>', T0, 'bewilligt') === null);
  ck('[aend-auszug] { angaben } und Angaben direkt sind gleich', JSON.stringify(A.merken({ angaben: B }, 'kiz', T0, 'bewilligt')) === JSON.stringify(A.merken(B, 'kiz', T0, 'bewilligt')));
}

// ---------- [aend-faelle] ----------
const alles = ['wohngeld', 'kiz', 'kindergeld'];
{
  const r = v(alles, mit({ miete: 620 })), w = r.je.wohngeld;
  ck('[aend-faelle] Miete rauf: Wohngeld könnte höher sein, Grund Miete alt → neu', w.art === 'mehr' && keys(w).join() === 'miete' && w.aenderungen[0].alt === 480 && w.aenderungen[0].neu === 620, kurz(r));
  ck('[aend-faelle] Miete rauf: Kindergeld unverändert, ohne Grund', r.je.kindergeld.art === 'gleich' && !r.je.kindergeld.aenderungen.length);
  ck('[aend-folge] Miete über 10 %: Antrag auf mehr Wohngeld möglich', tun(w).join() === 'erhoehung,melden' && !w.folge[0].vielleicht && w.folge[1].vielleicht && w.folge[0].recht[0].norm === '§ 27 WoGG', w.folge);
}
{
  const r = v(alles, mit({ brutto: 2900, netto: 2000 }));
  ck('[aend-faelle] Lohn rauf: Wohngeld und Kinderzuschlag könnten sinken oder wegfallen', r.je.wohngeld.art === 'weniger' && r.je.kiz.art === 'weniger' && keys(r.je.wohngeld).join() === 'einkommen', kurz(r));
  ck('[aend-folge] Lohn über 15 % rauf: Wohngeld melden (§ 27 WoGG)', tun(r.je.wohngeld).join() === 'melden' && !r.je.wohngeld.folge[0].vielleicht, r.je.wohngeld.folge);
  ck('[aend-folge] Lohn rauf: Kinderzuschlag zählt erst beim nächsten Antrag, melden im Zweifel', tun(r.je.kiz).join() === 'spaeter,melden' && r.je.kiz.folge[1].vielleicht, r.je.kiz.folge);
  const d = v(alles, mit({ brutto: 1650, netto: 1290 }));
  ck('[aend-faelle] Lohn runter: Wohngeld könnte höher sein', d.je.wohngeld.art === 'mehr' && tun(d.je.wohngeld)[0] === 'erhoehung', kurz(d));
  const j = v(alles, mit({ brutto: 0, netto: 0, art1: 'ohne' }));
  ck('[aend-faelle] Lohn weg: Grundsicherungsgeld neu möglich, Wohngeld nur noch auf dem anderen Weg, nie beides nebeneinander', j.je.ggeld && j.je.ggeld.art === 'neu' && !j.je.ggeld.beantragt && j.je.wohngeld.art === 'weniger' && j.je.wohngeld.weg && j.je.wohngeld.statt.includes('ggeld') && tun(j.je.wohngeld)[0] === 'weg' && tun(j.je.ggeld).join() === 'antrag,weg', kurz(j));
  const z = v('ggeld', B, { alt: mit({ brutto: 0, netto: 0, art1: 'ohne' }) });
  ck('[aend-faelle] Arbeit gefunden: statt Grundsicherungsgeld kommen Wohngeld und Kinderzuschlag in Frage, Jobcenter melden', z.je.ggeld.art === 'weniger' && z.je.ggeld.weg && z.je.wohngeld.art === 'neu' && z.je.kiz.art === 'neu' && tun(z.je.ggeld).includes('melden'), kurz(z));
}
{
  const r = v(alles, mit({ kids: 2, kidsU6: 1 }));
  ck('[aend-faelle] Kind geboren: Kindergeld und Wohngeld könnten höher sein', r.je.kindergeld.art === 'mehr' && r.je.wohngeld.art === 'mehr' && keys(r.je.kindergeld).join() === 'kindDazu', kurz(r));
  ck('[aend-folge] Kind geboren: Kindergeld beantragen und melden (§ 68 EStG)', tun(r.je.kindergeld).join() === 'antrag,melden' && r.je.kindergeld.folge[1].recht[0].norm === '§ 68 Abs. 1 EStG', r.je.kindergeld.folge);
}
{ // Alter der Kinder aus den Geburtsdaten, ohne neue Eingabe
  const U = mit({ kidsU6: 1, unterhalt: '', unterhaltFehlt: true });
  const r = v(['uvg', 'kindergeld'], U, { alt: U, opt: { kinder: ['2020-10-05'] } });
  ck('[aend-faelle] Kind wird 6: Unterhaltsvorschuss könnte höher sein, ohne neue Eingabe', r.je.uvg.art === 'mehr' && zeit(r.je.uvg).includes('kind6') && r.je.kindergeld.art === 'gleich', kurz(r));
  const V = mit({ kids14: 1, unterhalt: '', unterhaltFehlt: true, kinder12: true });
  const r18 = v(['uvg', 'kindergeld', 'wohngeld'], V, { alt: V, opt: { kinder: ['2008-10-05'] } });
  ck('[aend-faelle] Kind wird 18: Unterhaltsvorschuss fällt weg, Kindergeld könnte wegfallen, mit Hinweis', r18.je.uvg.art === 'weniger' && r18.je.uvg.wegfall && r18.je.kindergeld.art === 'weniger' && r18.je.kindergeld.hinweise.includes('aend.h.kind18'), kurz(r18));
  const g14 = (tag) => A.altern(B, ['2012-10-05'], T0, tag).a.kids14, g12 = (tag) => A.altern(B, ['2014-10-05'], T0, tag);
  ck('[aend-faelle] Altersgruppen genau am Geburtstag: 12 und 14', g14('2026-10-04') === 0 && g14('2026-10-05') === 1 && !g12('2026-10-04').a.kinder12 && g12('2026-10-05').a.kinder12 && g12('2026-10-05').feiern[0].alter === 12);
  const S = Object.assign({}, V, { ausbildung: 'kind' }), rs = v('kindergeld', S, { alt: S, opt: { kinder: ['2008-10-05'] } });
  ck('[aend-faelle] Kind wird 18 und ist in der Ausbildung: Kindergeld unverändert, Hinweis bleibt', rs.je.kindergeld.art === 'gleich' && rs.je.kindergeld.hinweise.includes('aend.h.kind18') && !rs.nichts, kurz(rs));
  ck('[aend-melden] E1 Kind wird 18, Betrag gleich: trotzdem „vielleicht melden“', rs.je.kindergeld.folge.length === 1 && rs.je.kindergeld.folge[0].tun === 'melden' && rs.je.kindergeld.folge[0].vielleicht, rs.je.kindergeld.folge);
  const Y = mit({ kids: 0, young: 1, ausbildung: 'kind', unterhalt: '' }), r25 = v(['kindergeld', 'wohngeld'], Y, { alt: Y, opt: { kinder: ['2001-10-05'] } });
  ck('[aend-faelle] Kind wird 25: Kindergeld fällt weg; Wohngeld ohne Behauptung', r25.je.kindergeld.art === 'weniger' && r25.je.kindergeld.wegfall && r25.je.wohngeld.art === 'gleich' && r25.je.wohngeld.hinweise.includes('aend.h.kind25'), kurz(r25));
  ck('[aend-faelle] Geburtsdaten passen nicht zur Zahl der Kinder: Angaben bleiben', v('kindergeld', B, { opt: { kinder: ['2010-10-05', '2015-10-05', '2016-10-05'] } }).nichts);
  ck('[aend-faelle] 25-jähriges Kind, das nie mitgezählt war: nicht „ist 25 geworden“', !zeit(v('kindergeld', B, { opt: { kinder: ['2001-10-05', '2018-05-01'] } }).je.kindergeld).includes('kind25'));
  const j = v('kindergeld', B, { von: '2025-10-01' });
  ck('[aend-faelle] Ein Jahr alt, Kinder ohne Geburtsdatum: nur die Bitte, das Alter zu prüfen', j.je.kindergeld.art === 'gleich' && j.je.kindergeld.hinweise.join() === 'aend.h.alterPruefen');
  ck('[aend-auszug] Geburtsdaten der Kinder werden nie gespeichert', !/2020-10-05/.test(JSON.stringify(gem('uvg', U))));
}
{
  const ein = v(alles, mit({ adults: 2, art2: 'lohn', brutto: 4200, brutto2: 2200, netto: 3050, uvgPartner: 'neu' }));
  ck('[aend-faelle] Partner zieht ein: Grund genannt, Wohngeld und Kinderzuschlag könnten wegfallen', keys(ein.je.wohngeld).includes('partnerDazu') && ein.je.wohngeld.art === 'weniger' && ein.je.kiz.art === 'weniger', kurz(ein));
  ck('[aend-folge] Partner zieht ein: beim Kinderzuschlag auch im laufenden Zeitraum melden', tun(ein.je.kiz).join() === 'melden' && !ein.je.kiz.folge[0].vielleicht, ein.je.kiz.folge);
  const P = mit({ adults: 2, art2: 'lohn', brutto: 4200, brutto2: 2200, netto: 3050 }), aus = v('kindergeld', B, { alt: P });
  ck('[aend-faelle] Partner zieht aus: Wohngeld neu möglich, Grund genannt', aus.je.wohngeld && aus.je.wohngeld.art === 'neu' && keys(aus.je.wohngeld).includes('partnerWeg') && tun(aus.je.wohngeld)[0] === 'antrag', kurz(aus));
}
{
  const alt = mit({ plz: '90542' }), r = v('wohngeld', mit({ plz: '80331', mietstufe: 7, miete: 800 }), { alt });
  ck('[aend-faelle] Umzug: genannt, mit Hinweis', keys(r.je.wohngeld).includes('umzug') && r.je.wohngeld.hinweise.includes('aend.h.umzug') && r.je.wohngeld.art === 'mehr', kurz(r));
  ck('[aend-faelle] Gleiche Postleitzahl, neue Mietenstufe: kein Umzug', keys(v('wohngeld', mit({ plz: '90542', mietstufe: 7 }), { alt }).je.wohngeld).join() === 'mietstufe');
}
{
  const s = [505, 530, 555].map((miete) => v('wohngeld', mit({ miete })).je.wohngeld);
  ck('[aend-gleich] Eine kleine Mieterhöhung: noch keine Meldung', s[0].art === 'gleich', s.map((x) => [x.art, x.nachher]));
  ck('[aend-faelle] Drei kleine Mieterhöhungen zählen zusammen, gegen den Stand des Antrags', s[2].art === 'mehr' && s[2].aenderungen[0].alt === 480, s.map((x) => [x.art, x.vorher, x.nachher]));
  let g = gem('wohngeld'); [505, 530].forEach((miete) => { A.vergleiche(g, mit({ miete }), T1); });
  ck('[aend-faelle] Vergleichen ändert den gemerkten Stand nicht', JSON.stringify(g) === JSON.stringify(gem('wohngeld')));
}
{ // Rundung und Spanne
  const e = (z, lo, hi) => ({ z, lo, hi }), r = (a, b) => A.richtung(a, b).r;
  ck('[aend-gleich] 10 € (Rundung) nie, 20 € schon', r(e('ja', 100, 100), e('ja', 110, 110)) === 'gleich' && r(e('ja', 100, 100), e('ja', 90, 90)) === 'gleich' && r(e('ja', 100, 100), e('ja', 120, 120)) === 'mehr' && r(e('ja', 100, 100), e('ja', 80, 80)) === 'weniger');
  ck('[aend-gleich] Spanne wird nur breiter: nichts', r(e('ja', 100, 200), e('ja', 60, 300)) === 'gleich');
  ck('[aend-gleich] Nur bekannte Enden zählen („bis …“)', r(e('ja', 100, 100), e('ja', null, 100)) === 'gleich' && r(e('ja', 160, 160), e('ja', null, 50)) === 'weniger' && r(e('ja', null, 50), e('ja', 80, null)) === 'gleich');
  ck('[aend-gleich] Fehlende Angabe oder unklarer Weg ist keine Änderung', r(e('nein'), e('fehlt')) === 'gleich' && r(e('fehlt'), e('ja', 100, 100)) === 'gleich' && r(e('anders'), e('offen', 50, 50)) === 'unklar' && r(e('anders'), e('anders')) === 'gleich' && r(e('nein'), e('offen')) === 'neu');
  ck('[aend-gleich] Neu, aber nur ein paar Euro: noch keine Meldung', r(e('nein'), e('ja', 0, 12)) === 'gleich' && r(e('nein'), e('ja', 0, 40)) === 'neu');
  const leer = v('wohngeld', mit({ miete: '' })).je.wohngeld;
  ck('[aend-gleich] Miete gelöscht: „Angabe fehlt“ statt „fällt weg“', leer.art === 'gleich' && leer.hinweise.includes('aend.h.angabeFehlt'), leer);
  ck('[aend-gleich] Cent beim Lohn, Text statt Zahl', v(alles, mit({ brutto: 2000.4, miete: '480', mietstufe: '6' })).nichts, kurz(v(alles, mit({ brutto: 2000.4, miete: '480', mietstufe: '6' }))));
  ck('[aend-gleich] Haken „bekomme ich schon“ ist keine Änderung', v(alles, mit({ bezug: { wohngeld: true, kiz: true, kindergeld: true } })).nichts, kurz(v(alles, mit({ bezug: { wohngeld: true, kiz: true, kindergeld: true } }))));
}
{ // ohne neue Eingabe: Zeit
  const g = gem('kiz'); g.a.kiz.merk = A.bescheid(g.a.kiz.merk, 'kiz', { betrag: 160, von: '2026-08-01', bis: '2027-01-31' });
  ck('[aend-faelle] Betrag und Zeitraum aus dem Bescheid gemerkt, Angaben bleiben', g.a.kiz.merk.betrag === 160 && g.a.kiz.merk.bis === '2027-01-31' && g.a.kiz.merk.f.miete === 480);
  ck('[aend-faelle] Bewilligung endet: 60 Tage vorher ein Hinweis, früher nicht', A.vergleiche(g, B, '2026-11-20').nichts && zeit(A.vergleiche(g, B, '2026-12-10').eintraege[0]).includes('endet') && zeit(A.vergleiche(g, B, '2027-02-01').eintraege[0]).includes('abgelaufen'));
  const U = mit({ kids: 2, unterhalt: '', unterhaltFehlt: true }), j = v('uvg', U, { alt: U, von: '2026-12-01', tag: '2027-01-05' });
  ck('[aend-faelle] Jahreswechsel: neue Werte beim Unterhaltsvorschuss, ohne neue Eingabe', j.je.uvg.art === 'mehr' && zeit(j.je.uvg).join() === 'neueWerte' && !j.je.uvg.aenderungen.length, kurz(j));
  const alt = { adults: 1, kids: 0, art1: 'rente', brutto: 700, netto: 620, miete: 450, vermoegen: 0, mietstufe: 3, gebJahr: 1960 }, re = v('gsa', alt, { alt, tag: '2027-06-01' });
  ck('[aend-faelle] Rentenalter erreicht: ohne neue Eingabe genannt', zeit(re.je.gsa).includes('rentenalter'), kurz(re));
  const g2 = gem('wohngeld'); g2.a.wohngeld.merk.erg = { z: 'ja', lo: 10, hi: 20 };
  ck('[aend-faelle] SoLo rechnet anders als damals: eigener Grund, keine erfundene Angabe', zeit(A.vergleiche(g2, B, T1).eintraege[0]).join() === 'rechenstand');
  { const u = A.vergleiche(gem('wohngeld'), mit({ miete: 620 }), '2026-01-01'); ck('[aend-gleich] Uhr zurückgestellt: nicht vergleichbar, nie „nichts geändert“', !u.nichts && !u.eintraege.length && u.ohneMerk.join() === 'wohngeld'); }
}
{ // Stand des Antrags
  const st = (stand, neu) => v('wohngeld', neu, { stand }).je.wohngeld;
  ck('[aend-folge] nur vorbereitet: Antrag anpassen', tun(st('vorbereitet', mit({ miete: 620 }))).join() === 'anpassen');
  ck('[aend-folge] schon abgeschickt: melden nach § 60 SGB I', tun(st('abgeschickt', mit({ miete: 620 }))).join() === 'melden' && st('abgeschickt', mit({ miete: 620 })).folge[0].recht[0].norm.startsWith('§ 60'));
  ck('[aend-folge] abgelehnt: jetzt neu möglich; nichts zu verlieren', st('abgelehnt', mit({ miete: 620 })).art === 'neu' && tun(st('abgelehnt', mit({ miete: 620 }))).join() === 'antrag' && st('abgelehnt', mit({ brutto: 2900, netto: 2000 })).art === 'gleich');
}

// ---------- [aend-folge] ----------
{
  const D = (o) => require('../src/rules.js').derive(Object.assign({ heute: 2026.8 }, B, o)), s = (o) => A.wohngeldSchwelle(D({}), D(o));
  ck('[aend-folge] § 27 WoGG: 10 % und 15 %, nahe daran „knapp“', s({ brutto: 1900 }).mehr === 'nein' && s({ brutto: 1800 }).mehr === 'knapp' && s({ brutto: 1700 }).mehr === 'ja' && s({ brutto: 2200 }).melden === 'nein' && s({ brutto: 2300 }).melden === 'knapp' && s({ brutto: 2400 }).melden === 'ja');
  ck('[aend-folge] Personen: mehr → Antrag, weniger → melden', s({ kids: 2 }).mehr === 'ja' && s({ kids: 0 }).melden === 'ja');
  const f = (l, r, o) => A.folge(l, r, o);
  ck('[aend-folge] Wohngeld höher, aber unter der Schwelle: erst beim nächsten Antrag', f('wohngeld', 'mehr', { laeuft: true, schwelle: { mehr: 'nein' } })[0].tun === 'spaeter');
  ck('[aend-folge] Ab 2027 kommt die Fassung mit drei Monaten dazu, vorher nicht', f('wohngeld', 'weniger', { tag: '2027-02-01', schwelle: { melden: 'ja' } })[0].recht.length === 2 && f('wohngeld', 'weniger', { tag: '2026-12-01', schwelle: { melden: 'ja' } })[0].recht.length === 1);
  const still = v('wohngeld', mit({ brutto: 2400, netto: 1500 }), { alt: mit({ miete: 480 }) }).je.wohngeld;
  ck('[aend-folge] Einkommen über 15 % höher: melden steht immer dabei', tun(still).includes('melden'), kurz({ eintraege: [still] }));
  ck('[aend-folge] ohne Beleg keine Pflicht behaupten: nachfragen', ['wbs', 'rundfunk', 'blindengeld', 'lpg'].every((l) => { const x = f(l, 'weniger')[0]; return x.tun === 'fragen' && x.vielleicht && !x.recht[0].belegt; }));
  ck('[aend-folge] unverändert: nichts zu tun', !f('wohngeld', 'gleich').length);
  const R = A.RECHT;
  ck('[aend-folge] jede Quelle amtlich, mit Abrufdatum; unbelegt ohne Zahl', Object.keys(R).every((k) => { const x = R[k]; return x.belegt ? /^https:\/\/(www\.gesetze-im-internet\.de|dserver\.bundestag\.de)\//.test(x.url) && /^\d{4}-\d\d-\d\d$/.test(x.abruf) : !Object.values(x).some((y) => typeof y === 'number'); }));
  const benutzt = new Set(); ['wohngeld', 'kiz', 'kindergeld', 'uvg', 'ggeld', 'wbs'].forEach((l) => ['neu', 'mehr', 'weniger'].forEach((r) => [{}, { stand: 'vorbereitet' }, { stand: 'abgeschickt' }, { weg: true }, { laeuft: true, schwelle: { mehr: 'nein', melden: 'nein' } }].forEach((o) => f(l, r, o).forEach((x) => benutzt.add(x.key)))));
  ck('[aend-folge] Text zu jedem Schlüssel, nie „lohnt sich“ oder feste Zusage', [...benutzt].every((k) => A.TEXTE[k]) && !Object.values(A.TEXTE).some((t) => /lohnt|steht dir zu|bekommst du|sicher/i.test(t)));
  const q = fs.readFileSync(path.join(__dirname, '..', 'src', 'aenderung.js'), 'utf8'), fehlt = [...q.matchAll(/'(aend\.(?:h|zeit|t)\.\w+)'/g)].map((m) => m[1]).filter((k) => !A.TEXTE[k] && !['aend.zeit.kind', 'aend.t.'].includes(k));
  ck('[aend-folge] alle Hinweis-Schlüssel haben einen Vorschlagstext', !fehlt.length, fehlt);
}

// ---------- [aend-melden] Prüfung 25.12.2026 (E1–E5): eine Meldepflicht wird nie verschwiegen ----------
const mv = (e) => e.folge.filter((x) => /^(melden|fragen)$/.test(x.tun)).map((x) => (x.vielleicht ? '?' : '!') + x.tun).join();
{ // Regel über die Fallbibliothek: abgeschickt oder bewilligt + Angabe geändert → nie leer, nie „nichts geändert“
  const plus = (x, k, d) => Object.assign({}, x, { [k]: (Number(x[k]) || 0) + d }), leer = [];
  const wege = [
    ['brutto', (x) => (Array.isArray(x.einkommen) ? Object.assign({}, x, { einkommen: x.einkommen.concat([{ art: 'lohn', b: 137, n: 120, p: 1 }]) }) : plus(plus(x, 'brutto', 137), 'netto', 100))],
    ['miete', (x) => plus(x, 'miete', 7)], ['vermoegen', (x) => plus(x, 'vermoegen', 900)], ['adults', (x) => Object.assign({}, x, { adults: x.adults === 2 ? 1 : 2 })], ['kids', (x) => plus(x, 'kids', 1)],
    ['kids', (x) => (x.kids > 1 ? Object.assign({}, x, { kids: x.kids - 1, kidsU6: 0, kids14: 0 }) : plus(x, 'kids', 1))], ['plz', (x) => Object.assign({}, x, { plz: '91054' })], ['pflegegrad', (x) => Object.assign({}, x, { pflegegrad: x.pflegegrad === '4' ? '3' : '4' })]
  ];
  const ids = ['wohngeld', 'kiz', 'ggeld', 'kindergeld', 'uvg', 'pflege', 'elterngeld', 'alg1', 'gsa', 'bafoeg', 'wbs']; let nr = 0, zahl = 0;
  const D = path.join(__dirname, 'fallbibliothek');
  fs.readdirSync(D).filter((f) => /^faelle.*\.json$/.test(f)).forEach((f) => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8')).faelle.forEach((x) => {
    if (!x.eingaben || typeof x.eingaben !== 'object') return;
    const alt = Object.assign({ plz: '90542' }, x.eingaben);
    for (let k = 0; k < 3; k++) {
      nr++; const id = ids[nr % ids.length], [feld, mach] = wege[Math.floor(nr / ids.length) % wege.length]; if (!(A.FELDER[id] || A.ALLE).includes(feld) || (id === 'kindergeld' && feld === 'brutto')) continue;
      const stand = nr % 2 ? 'bewilligt' : 'abgeschickt', r = v(id, mach(alt), { alt, stand }); zahl++;
      const personen = feld === 'adults' || feld === 'kids', m = mv(r.je[id]);
      if (r.nichts || !m || (personen && !['wbs'].includes(id) && !m.includes('!'))) leer.push([x.id, id, feld, stand, m]);
    }
  }));
  ck('[aend-melden] Regel: geändert → nie leer; andere Personen → ohne „vielleicht“', zahl > 800 && !leer.length, [zahl, leer.length, leer.slice(0, 12)]);
}
{ // E1 Betrag und Pflicht getrennt
  const GG = mit({ brutto: 600, netto: 560, unterhalt: 0, unterhaltFehlt: true }), gg = (o, st) => v('ggeld', mit(Object.assign({}, GG, o)), { alt: GG, stand: st }).je.ggeld;
  ck('[aend-melden] E1 Vermögen steigt, Betrag gleich: vielleicht melden, mit Hinweis', gg({ vermoegen: 9000 }).art === 'gleich' && mv(gg({ vermoegen: 9000 })) === '?melden' && gg({ vermoegen: 9000 }).hinweise.includes('aend.h.meldenTrotzdem'));
  ck('[aend-melden] E1 auch bei abgeschickt', mv(gg({ vermoegen: 9000 }, 'abgeschickt')) === '?melden');
  const AL = mit({ art1: 'alg', arbeitSit: 'arbeitslos', lohnVorher: 2500 });
  ck('[aend-melden] E1 Arbeitslosengeld läuft, neue Arbeit: melden', mv(v('alg1', mit({ arbeitSit: '' }), { alt: AL }).je.alg1).includes('melden'));
  const K = mit({ kids14: 1, kinder12: true }), k18 = v(['kiz', 'wohngeld'], K, { alt: K, opt: { kinder: ['2008-10-05'] } });
  ck('[aend-melden] E1 Kind wird 18: melden auch ohne neue Eingabe', !k18.nichts && mv(k18.je.kiz).includes('melden') && mv(k18.je.wohngeld).includes('melden'), kurz(k18));
  const Y = mit({ kids: 0, young: 1, unterhalt: '' }), k25 = v('wohngeld', Y, { alt: Y, opt: { kinder: ['2001-10-05'] } }).je.wohngeld;
  ck('[aend-melden] E1 Kind wird 25: Wohngeld nur „vielleicht“ (wohnt vielleicht weiter dort)', mv(k25) === '?melden', k25.folge);
  const U6 = mit({ kidsU6: 1 }); ck('[aend-gleich] Kind wird 6, sonst nichts: keine Meldepflicht erfinden', !mv(v('kindergeld', U6, { alt: U6, opt: { kinder: ['2020-10-05'] } }).je.kindergeld));
  ck('[aend-gleich] Lohn ändert sich: beim Kindergeld nichts, mit Aufenthalt aus der EU schon', v('kindergeld', mit({ brutto: 2500 })).nichts && mv(v('kindergeld', mit({ brutto: 0, art1: 'ohne', aufenthalt: 'eu' }), { alt: mit({ aufenthalt: 'eu' }) }).je.kindergeld).includes('melden'));
}
{ // E2 Wohngeld: Schwelle unabhängig von der Richtung
  const K2 = mit({ kids: 2, brutto: 2600, netto: 1850 }), w = v('wohngeld', mit({ brutto: 1500, netto: 1200 }), { alt: K2 }).je.wohngeld;
  ck('[aend-melden] E2 Kind zieht aus und Lohn sinkt: mehr Wohngeld möglich UND melden', w.art === 'mehr' && tun(w).includes('erhoehung') && mv(w) === '!melden', w.folge);
  const t = v('wohngeld', mit({ kids: 1, adults: 2, art2: 'ohne' }), { alt: mit({ kids: 2 }) }).je.wohngeld;
  ck('[aend-melden] E2 Kind aus, Partner ein (gleich viele Personen): melden', mv(t) === '!melden', t.folge);
  const a = v('wohngeld', mit({ brutto: 2020, netto: 1510 }), { stand: 'abgeschickt' }).je.wohngeld;
  ck('[aend-melden] E2 abgeschickt: § 60 SGB I', mv(a) === '?melden' && a.folge[0].recht[0].norm.startsWith('§ 60'), a.folge);
}
{ // E3 Umzug
  const alt = mit({ plz: '90542' });
  [mit({ plz: '91054' }), mit({ plz: '91054', miete: 510 }), mit({ plz: '91054', miete: 400 })].forEach((neu, i) => { const w = v('wohngeld', neu, { alt }).je.wohngeld; ck('[aend-melden] E3 Umzug ' + i + ': melden und neuer Antrag, nie „später“', tun(w).join() === 'melden,antrag' && mv(w) === '!melden' && w.folge[0].recht[0].norm === '§ 28 WoGG', w.folge); });
  ck('[aend-melden] E3 Umzug: auch die anderen Stellen', ['kindergeld', 'uvg', 'pflege', 'kiz'].every((id) => mv(v(id, mit({ plz: '91054', pflegegrad: '2' }), { alt: mit({ plz: '90542', pflegegrad: '2' }) }).je[id]).includes('melden')));
  const w = (o, opt) => v('wohngeld', mit(o), { alt, opt }).je.wohngeld;
  ck('[aend-melden] E3 andere Miete, gleiche Postleitzahl: „Bist du umgezogen?“', w({ plz: '90542', miete: 500 }).hinweise.includes('aend.h.umgezogen'));
  ck('[aend-melden] E3 Antwort Ja → neuer Antrag; Nein → keine Frage, kein Umzug', tun(w({ plz: '90542', miete: 500 }, { umgezogen: true })).join() === 'melden,antrag' && !w({ plz: '90542', miete: 500 }, { umgezogen: false }).hinweise.some((h) => /umg?ez|umzug/.test(h)) && !tun(w({ plz: '91054' }, { umgezogen: false })).includes('antrag'));
  const an = (str, nr) => ({ str, nr, plz: '90542', ort: 'Eckental' }), m = A.merken({ angaben: alt, anschrift: an('Hauptstraße', '1') }, 'wohngeld', T0, 'bewilligt'), g = { wohngeld: A.eintrag(null, m) }, x = (a) => A.vergleiche(g, mit({ plz: '90542', miete: 500 }), T1, { anschrift: a }).eintraege.find((e) => e.leistung === 'wohngeld');
  ck('[aend-melden] E3 Umzug im selben Ort über die Anschrift erkannt, andere Schreibweise nicht', tun(x(an('Bergweg', '3'))).join() === 'melden,antrag' && !x(an('Hauptstr.', '1')).hinweise.some((h) => /umzug|umgezogen/.test(h)));
  ck('[aend-auszug] Anschrift nur als Prüfzahl', /^[0-9a-f]{8}$/.test(m.ort) && !/Haupt/i.test(JSON.stringify(m)));
}
{ // E4
  const w = v('wohngeld', mit({ brutto: 0, netto: 0, art1: 'ohne' })).je.wohngeld, x = w.folge.find((y) => y.tun === 'meldenWechsel');
  ck('[aend-melden] E4 Wohngeld → Grundsicherungsgeld: der Wohngeldstelle sofort sagen (§ 28 WoGG)', !!x && x.recht[0].norm === '§ 28 WoGG' && !x.vielleicht && /sofort der Wohngeldstelle/.test(A.TEXTE[x.key]));
}
{ // E5 Stand und Folgeantrag
  const auf = (s, stand) => { const x = A.standAus({ s }, { stand }); return x.stand + (x.unsicher ? '?' : ''); };
  ck('[aend-melden] E5 der weitere Stand gilt; „Bescheid da“ nie als vorbereitet', auf('bescheid', 'vorbereitet') === 'bewilligt?' && auf('bescheid', 'abgeschickt') === 'bewilligt?' && auf('ab', 'vorbereitet') === 'abgeschickt' && auf('ab', 'bewilligt') === 'bewilligt' && auf('vor', 'abgeschickt') === 'abgeschickt' && auf('wid', 'bewilligt') === 'bewilligt' && auf('wid', 'abgelehnt') === 'abgeschickt' && auf('wid', 'vorbereitet') === 'bewilligt?' && auf('bescheid', 'abgelehnt') === 'abgelehnt' && auf('vor', 'vorbereitet') === 'vorbereitet');
  const hoch = mit({ brutto: 2900, netto: 2000 }), bew = A.eintrag(null, A.merken(B, 'wohngeld', T0, 'bewilligt')), ui = gem('wohngeld', B, T0, 'vorbereitet'); ui.a.wohngeld.s = 'bescheid';
  ck('[aend-melden] E5 „Bescheid da“ ohne Ergebnis: melden mit „vielleicht“', mv(A.vergleiche(ui, hoch, T1).eintraege[0]) === '?melden');
  const zwei = A.eintrag(bew, A.merken(mit({ miete: 500 }), 'wohngeld', '2026-10-01', 'vorbereitet'));
  ck('[aend-ablage] E5 Folgeantrag getrennt, Bewilligung bleibt', zwei.merk.stand === 'bewilligt' && zwei.merk.f.miete === 480 && zwei.merkNeu.f.miete === 500);
  const r = A.vergleiche({ wohngeld: zwei }, hoch, T1).eintraege.filter((x) => x.leistung === 'wohngeld');
  ck('[aend-melden] E5 beide verglichen: laufende Bewilligung melden, Folgeantrag anpassen', r.length === 2 && mv(r.find((x) => !x.folgeantrag)) === '!melden' && tun(r.find((x) => x.folgeantrag)).join() === 'anpassen', r.map((x) => [x.folgeantrag, tun(x)]));
  const weg = A.eintrag(bew, A.merken(mit({ miete: 500 }), 'wohngeld', '2026-10-01', 'abgeschickt')), da = A.mitBescheid(weg, 'wohngeld', { stand: 'bewilligt', betrag: 150, von: '2026-11-01', bis: '2027-10-31' });
  ck('[aend-ablage] E5 neuer Bescheid tauscht', da.merk.f.miete === 500 && da.merk.betrag === 150 && !('merkNeu' in da) && zwei.merk.f.miete === 480);
  const nein = A.mitBescheid(weg, 'wohngeld', { stand: 'abgelehnt' });
  ck('[aend-ablage] E5 Erhöhung abgelehnt: alte Bewilligung gilt weiter', nein.merk.stand === 'bewilligt' && nein.merk.f.miete === 480 && !('merkNeu' in nein));
  const ab = A.eintrag(zwei, A.merken(mit({ miete: 510 }), 'wohngeld', '2026-10-05', 'abgeschickt')), spaet = A.eintrag(ab, A.merken(mit({ miete: 520 }), 'wohngeld', '2026-10-06', 'vorbereitet'));
  ck('[aend-ablage] E5 abgeschickter Folgeantrag wird nicht von einem vorbereiteten überschrieben', spaet.merkNeu.f.miete === 510 && spaet.merk.f.miete === 480);
  ck('[aend-ablage] merkNeu übersteht Speichern und Laden', JSON.stringify(Ant.normiere({ v: 1, a: { wohngeld: zwei } }).a.wohngeld.merkNeu) === JSON.stringify(zwei.merkNeu));
  const raus = W.vorgangBauen({ 'lotse.antraege': JSON.stringify({ v: 1, a: { wohngeld: zwei } }) }, {}, {}), rein = W.pruefen({ s: 1, typ: 'vorgang', name: 'x', datum: null, daten: { 'lotse.antraege': JSON.stringify({ v: 1, a: { wohngeld: zwei } }) } });
  ck('[aend-weitergabe] merk und merkNeu gehen nicht mit und werden beim Empfang entfernt', !/merk/.test(JSON.stringify(raus)) && !!rein && !/merk/.test(JSON.stringify(rein)) && JSON.parse(rein.daten['lotse.antraege']).a.wohngeld.s === 'bescheid');
}
{ // N1 Bescheid zum richtigen Antrag
  const m = (miete, tag, st) => A.merken(mit({ miete }), 'wohngeld', tag, st), bew = { stand: 'bewilligt', betrag: 90 }, nein = { stand: 'abgelehnt' };
  const offen = A.eintrag(null, m(480, T0, 'abgeschickt')), offenVor = A.eintrag(offen, m(500, '2026-10-01', 'vorbereitet')), beide = A.eintrag(offen, m(500, '2026-10-01', 'abgeschickt')), da = A.eintrag(A.eintrag(null, m(480, T0, 'bewilligt')), m(500, '2026-10-01', 'vorbereitet'));
  const lies = (e) => (typeof e === 'string' ? e : [e.s, e.merk && e.merk.stand + e.merk.f.miete, e.merkNeu && e.merkNeu.stand + e.merkNeu.f.miete].join('|')), b = (e, d, zu) => lies(A.mitBescheid(e, 'wohngeld', d, zu));
  ck('[aend-bescheid] N1 Folgeantrag nur vorbereitet: Bescheid gehört zum abgeschickten Antrag', b(offenVor, bew) === 'bescheid|bewilligt480|vorbereitet500' && b(offenVor, nein) === 'bescheid|abgelehnt480|vorbereitet500', [b(offenVor, bew), b(offenVor, nein)]);
  ck('[aend-bescheid] N1 Daten zum laufenden Bescheid nachgetragen: Folgeantrag bleibt', b(da, bew) === 'bescheid|bewilligt480|vorbereitet500' && A.mitBescheid(da, 'wohngeld', bew).merk.betrag === 90);
  ck('[aend-bescheid] N1 beide offen: „unklar“, nie raten; mit Antwort richtig', b(beide, bew) === 'unklar' && b(beide, nein) === 'unklar' && b(beide, bew, 'alt') === 'bescheid|bewilligt480|abgeschickt500' && b(beide, bew, 'neu') === 'bescheid|bewilligt500|abgeschickt480' && b(beide, nein, 'neu') === 'ab|abgeschickt480|', [b(beide, bew, 'alt'), b(beide, bew, 'neu'), b(beide, nein, 'neu')]);
  const hoch = mit({ brutto: 2900, netto: 2000 }), danach = A.vergleiche({ wohngeld: A.mitBescheid(offenVor, 'wohngeld', bew) }, hoch, T1).eintraege.find((x) => x.leistung === 'wohngeld' && !x.folgeantrag);
  ck('[aend-bescheid] N1 danach wird gegen den bewilligten Stand verglichen und gemeldet', danach.stand === 'bewilligt' && mv(danach) === '!melden');
  const un = Object.assign({}, offen, { s: 'bescheid' });
  ck('[aend-bescheid] „Bescheid da“, dann abgelehnt: abgelehnt gilt, nur echte Bewilligung ist geschützt', b(un, nein) === 'bescheid|abgelehnt480|' && lies(A.eintrag(un, m(480, T0, 'abgelehnt'))) === 'bescheid|abgelehnt480|' && b(A.eintrag(null, m(480, T0, 'bewilligt')), nein) === 'bescheid|bewilligt480|');
  const f = Ant.ausFormular(da, 'ab', '2026-10-05'), nurS = A.vergleiche({ wohngeld: Object.assign({}, da, { s: 'ab' }) }, hoch, T1).eintraege.find((x) => x.folgeantrag);
  ck('[aend-bescheid] Eintrag „abgeschickt“ neben entschiedenem Stand: Folgeantrag gilt als abgeschickt', nurS.stand === 'abgeschickt' && mv(nurS) === '!melden');
  ck('[aend-bescheid] neuer Bescheid direkt gemerkt: anderer Folgeantrag bleibt', lies(A.eintrag(da, m(490, '2026-09-01', 'bewilligt'))) === 'bescheid|bewilligt490|vorbereitet500');
  ck('[aend-bescheid] Formular „abgeschickt“: vorbereiteter Folgeantrag zieht mit, danach nimmt er den Bescheid', lies(f) === 'ab|bewilligt480|abgeschickt500' && b(f, bew) === 'bescheid|bewilligt500|' && da.merkNeu.stand === 'vorbereitet' && lies(Ant.ausFormular(offenVor, 'ab', '2026-08-11')) === 'ab|abgeschickt480|vorbereitet500', lies(f));
}
{ // N2 andere Kinder sind kein Älterwerden
  const U3 = mit({ kidsU6: 1 }), k = (id, neu, opt, o) => v(id, neu, Object.assign({ opt }, o)), frage = (e) => e.hinweise.includes('aend.h.dieselbenKinder');
  ['kindergeld', 'wohngeld', 'uvg', 'kiz'].forEach((id) => {
    const t = k(id, U3, { kinder: ['2023-05-01'] }), o = k(id, U3);
    ck('[aend-kinder] N2 ' + id + ': Kind 8 weg, Kind 3 da → melden und fragen, auch ohne Geburtsdaten', !t.nichts && mv(t.je[id]).includes('melden') && frage(t.je[id]) && mv(o.je[id]).includes('melden') && frage(o.je[id]), [t.je[id].folge, o.je[id].hinweise]);
  });
  const baby = k('kindergeld', U3, { kinder: ['2026-10-01'] }).je.kindergeld;
  ck('[aend-kinder] N2 Kind zieht aus, Baby kommt: Kindergeld beantragen und ohne „vielleicht“ melden (§ 68 Abs. 1 EStG)', tun(baby).join() === 'antrag,melden' && mv(baby) === '!melden' && baby.folge[1].recht[0].norm === '§ 68 Abs. 1 EStG', baby.folge);
  const still = k('kindergeld', B, { kinder: ['2020-10-05'] }, { alt: B });
  ck('[aend-kinder] N2 gleiche Altersgruppe, aber damals passte das Kind nicht: fragen', frage(still.je.kindergeld) && mv(still.je.kindergeld) === '?melden', kurz(still));
  ck('[aend-kinder] N2 Antwort: dieselben → keine Meldung; andere → melden ohne „vielleicht“', k('kindergeld', U3, { kinder: ['2023-05-01'], dieselbenKinder: true }).nichts && mv(k('kindergeld', U3, { kinder: ['2023-05-01'], dieselbenKinder: false }).je.kindergeld) === '!melden');
  ck('[aend-kinder] Gegenprobe: echtes Älterwerden (6, 12, 14) fragt nicht', [['2020-10-05', { kidsU6: 1 }], ['2014-10-05', {}], ['2012-10-05', { kinder12: true }]].every(([g, o]) => ((x) => !frage(x) && !x.folge.length)(k('kindergeld', mit(o), { kinder: [g] }, { alt: mit(o) }).je.kindergeld)));
  ck('[aend-kinder] Gegenprobe: Alter damals nicht angegeben, Zahl passt → keine Frage', (() => { const a = mit({ kidsAlter: false }); return !frage(k('kindergeld', a, { kinder: ['2023-05-01'] }, { alt: a }).je.kindergeld); })());
}
{ // N3 nie „kein großer Unterschied“, wenn nichts verglichen werden konnte
  const falsch = [], paare = [['ggeld', mit({ brutto: 3800, netto: 2600 }), mit({ brutto: 4300, netto: 2900 })], ['alg1', mit({ art1: 'alg', arbeitSit: 'arbeitslos', lohnVorher: 2500 }), mit({ arbeitSit: '' })], ['bafoeg', B, mit({ brutto: 2400, netto: 1700 })], ['ggeld', B, mit({ brutto: 1900, netto: 1450 })], ['pflegeplus', mit({ pflegegrad: '2' }), mit({ pflegegrad: '3' })]];
  paare.forEach(([id, alt, neu]) => { const x = v(id, neu, { alt }).je[id]; if (x.hinweise.includes('aend.h.meldenTrotzdem') || !x.hinweise.includes('aend.h.nichtBerechenbar')) falsch.push([id, x.vorher, x.nachher, x.hinweise]); });
  ck('[aend-unklar] N3 nicht vergleichbar: „kann den Unterschied nicht berechnen“', !falsch.length, falsch);
  const GG = mit({ brutto: 600, netto: 560, unterhalt: 0, unterhaltFehlt: true }), x = v('ggeld', mit(Object.assign({}, GG, { brutto: 1200, netto: 950 })), { alt: GG }).je.ggeld;
  ck('[aend-unklar] N3 offen → anders: „unklar“, nicht „unverändert“, mit Beratung und melden', x.vorher.z === 'offen' && x.nachher.z === 'anders' && x.art === 'unklar' && tun(x).join() === 'weg,melden' && mv(x) === '?melden' && x.hinweise.includes('aend.h.wegUnklar') && x.hinweise.includes('aend.h.nichtBerechenbar'), x);
  ck('[aend-unklar] Mietenstufe wechselt ohne Anschrift: auch bei anderen Leistungen nach dem Umzug fragen', v('ggeld', mit({ mietstufe: 7 })).je.ggeld.hinweise.includes('aend.h.umgezogenAndere') && !v('ggeld', mit({ mietstufe: 7 }), { opt: { umgezogen: false } }).je.ggeld.hinweise.some((h) => /umgezogen/.test(h)));
}
{ // Kinderzuschlag, Schwellen, Fassung 2027
  const k = (neu, o) => v('kiz', neu, o).je.kiz, runter = mit({ brutto: 1700, netto: 1300 });
  ck('[aend-folge] Kinderzuschlag: „später“ nur bei Einkommen oder Miete in den sechs Monaten', tun(k(runter)).join() === 'spaeter,melden' && tun(k(runter, { tag: '2027-02-10' })).join() === 'antrag,melden' && tun(k(runter, { tag: '2027-01-31' })).includes('spaeter'), [k(runter).folge, k(runter, { tag: '2027-02-10' }).folge]);
  ck('[aend-folge] Kinderzuschlag: Partner zieht ein → nie „später“', !tun(k(mit({ adults: 2, art2: 'ohne', uvgPartner: 'neu' }))).includes('spaeter'));
  const n = v('wohngeld', B, { alt: mit({ brutto: 2900, netto: 2000 }) }).je.wohngeld;
  ck('[aend-melden] „neu möglich“ bei schon bewilligt: Antrag und melden', n.art === 'neu' && tun(n).join() === 'antrag,melden', n);
  const D = (o) => require('../src/rules.js').derive(Object.assign({ heute: 2026.8 }, B, o)), s = (o, a) => A.wohngeldSchwelle(D(a || {}), D(o));
  ck('[aend-folge] Schwelle zählt Zinsen; Zusatzrente nur „knapp“ (kann in der Rente stecken)', s({ kapErtrag: 12000 }).melden === 'ja' && s({ zusatzRente: 600 }).melden === 'knapp');
  ck('[aend-folge] Heizkosten erst jetzt eingetragen: höchstens „knapp“', s({ heizkosten: 200 }).melden === 'knapp' && s({ heizkosten: 200 }, { heizkosten: 60 }).melden === 'ja');
  const H = mit({ brutto: 2900, netto: 2000 }), j27 = v('wohngeld', H, { tag: '2027-02-01' }).je.wohngeld.folge.find((x) => x.tun === 'melden');
  ck('[aend-folge] ab 2027 „wenn es mindestens drei Monate so bleibt“', j27.key === 'aend.t.meldenDrei' && /drei Monate so bleibt/.test(A.TEXTE[j27.key]) && v('wohngeld', H).je.wohngeld.folge.find((x) => x.tun === 'melden').key === 'aend.t.melden');
  ck('[aend-folge] Asylbewerberleistungen: melden, Quelle § 9 Abs. 3 AsylbLG noch als offen gekennzeichnet', A.folge('asylblg', 'weniger')[0].tun === 'melden' && A.folge('asylblg', 'weniger')[0].recht[0].norm === '§ 9 Abs. 3 AsylbLG' && !A.RECHT.asylblg9.belegt);
}

// ---------- [aend-ablage], [aend-weitergabe] ----------
{
  const alt = { v: 1, a: { wohngeld: { s: 'ab', ab: '2026-08-10', bescheid: null, wid: null }, kiz: { s: 'vor' } } }, r = A.vergleiche(alt, mit({ miete: 620 }), T1);
  ck('[aend-ablage] alte Einträge ohne Momentaufnahme: genannt, nie „nichts geändert“', !r.nichts && !r.eintraege.length && r.ohneMerk.join() === 'wohngeld,kiz', r);
  ck('[aend-ablage] „Meine Anträge“ lädt alte Einträge unverändert', JSON.stringify(Ant.normiere(JSON.stringify(alt)).a.wohngeld) === JSON.stringify(alt.a.wohngeld));
  const e = A.eintrag(alt.a.wohngeld, A.merken(B, 'wohngeld', T0, 'abgeschickt')), d = { v: 1, a: { wohngeld: e } }, zu = Ant.normiere(JSON.stringify(d));
  ck('[aend-ablage] Momentaufnahme übersteht Speichern und Laden, Vergleich danach gleich', JSON.stringify(zu.a.wohngeld.merk) === JSON.stringify(e.merk) && JSON.stringify(A.vergleiche(zu, mit({ miete: 620 }), T1)) === JSON.stringify(A.vergleiche(d, mit({ miete: 620 }), T1)));
  ck('[aend-ablage] Stand geht nie zurück, Daten bleiben', (() => { const w = A.eintrag({ s: 'wid', ab: '2026-01-01', bescheid: '2026-02-01', wid: '2026-02-10' }, A.merken(B, 'wohngeld', T0, 'abgeschickt')); return w.s === 'wid' && w.ab === '2026-01-01' && w.wid === '2026-02-10'; })());
  const boese = Ant.normiere({ v: 1, a: { wohngeld: { s: 'ab', merk: { v: 1, tag: T0, stand: 'bewilligt', f: { miete: '<img>', boese: 1, kids: 1, einkommen: [{ art: 'lohn', b: 100, name: 'Maria' }] }, erg: { z: '<b>', lo: -5 }, m: ['<b>', '~kiz'], betrag: 1e9, von: '2026-09-01', bis: '2026-08-01' } }, kiz: { s: 'ab', merk: { v: 2 } } } }).a;
  ck('[aend-ablage] fremde Daten: nur bekannte Felder und Werte', JSON.stringify(boese.wohngeld.merk) === JSON.stringify({ v: 1, tag: T0, stand: 'bewilligt', f: { kids: 1, einkommen: [{ art: 'lohn', b: 100 }] }, erg: null, m: ['~kiz'], von: '2026-09-01' }) && !('merk' in boese.kiz), boese);
  ck('[aend-ablage] unbrauchbare Eingaben: leeres Ergebnis, aber nie „nichts geändert“', [A.vergleiche(null, B, T1), A.vergleiche(alt, null, T1), A.vergleiche(alt, B, 'x')].every((x) => !x.nichts && !x.eintraege.length));
  const daten = { 'lotse.antraege': JSON.stringify(d) }, raus = W.vorgangBauen(daten, {}, { name: 'x' });
  ck('[aend-weitergabe] Momentaufnahme (Miete, Einkommen) geht nie mit, der Antrag schon', !!raus && !/merk|480/.test(raus.daten['lotse.antraege']) && JSON.parse(raus.daten['lotse.antraege']).a.wohngeld.s === 'ab' && /merk/.test(daten['lotse.antraege']), raus);
}

console.log(fails ? fails + ' von ' + n + ' Prüfungen fehlgeschlagen' : '[aenderung] bestanden: ' + n + ' Prüfungen');
process.exit(fails ? 1 : 0);
