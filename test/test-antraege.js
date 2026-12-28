// „Meine Anträge“ (src/antraege.js) und „Erinnerung auf dem Handy“ (src/fristen.js), Benchmark 01.12.2026:
//  A) Rechnung: Rechtsweg je Leistung, frühester Tag einer Untätigkeitsklage (§ 88 SGG: 6 Monate Antrag, 3 Monate Widerspruch;
//     § 75 VwGO: 3 Monate), 4 Tage Postlauf, Wochenende; Laden mit Prüfung; Musterschreiben „Sachstandsanfrage“ (Deutsch, förmlich).
//  B) Oberfläche (JSDOM, nur die beiden Module): Liste aus der Antragsmappe, alter Stand (Haken „Abschicken“), Stand ändern, Datum in der Zukunft,
//     Untätigkeits-Hinweis, Widerspruchsfrist aus dem Bescheid nur auf Knopfdruck in die Fristen, Entfernen mit Rückgängig, Text statt HTML.
//  C) Erinnerung auf dem Handy: höchstens eine Mitteilung je Tag (7 und 2 Tage vorher, am Tag, 9 Uhr), kein Inhalt im Text, Zustimmung erst beim
//     ersten „Frist merken“, Erlaubnis verweigert, Schalter aus, gesperrte Vorgänge aus dem Merker, Browser nur Hinweis.
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, '..', 'src');
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : JSON.stringify(x)); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const zwei = (x) => (x < 10 ? '0' : '') + x;
const tagIn = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()); };

// ---------- A) Rechnung ----------
globalThis.FristenOrdner = require('../src/fristen.js');
const A = require('../src/antraege.js');
ck('[ant] Rechtsweg: Grundsicherungsgeld Sozialgericht, Wohngeld Verwaltungsgericht, Kindergeld offen (Finanzrechtsweg)', A.rechtsweg('ggeld') === 'sgg' && A.rechtsweg('wohngeld') === 'vwgo' && A.rechtsweg('kindergeld') === null && A.rechtsweg('elterngeld') === 'sgg' && A.rechtsweg('uvg') === 'vwgo' && A.rechtsweg('blindengeld') === null);
// Eingliederungshilfe: SGB IX → Sozialgericht, Jugendamt (§ 35a SGB VIII) → Verwaltungsgericht; die App kennt den Träger nicht (Prüfung 01.12.2026)
ck('[ant] Rechtsweg: Eingliederungshilfe offen (Sozialgericht oder, beim Jugendamt, Verwaltungsgericht): kein Klage-Datum', A.rechtsweg('eingl') === null && A.untaetigAb('eingl', { s: 'ab', ab: '2026-01-05' }) === null);
ck('[ant] Jede Leistung höchstens in einem Rechtsweg, nur bekannte Karten', (() => { const k = require('./karten.js'), s = A.RECHTSWEG.sgg, v = A.RECHTSWEG.vwgo; return s.concat(v).every((id) => k.includes(id)) && !s.some((id) => v.includes(id)); })());
const u = (id, e) => (A.untaetigAb(id, e) || {}).tag || null;
ck('[ant] § 88 Abs. 1 SGG: 6 Monate ab Eingang (abgeschickt + 4 Tage), Klage ab dem Tag danach', u('ggeld', { s: 'ab', ab: '2026-01-10' }) === '2026-07-15', u('ggeld', { s: 'ab', ab: '2026-01-10' }));
ck('[ant] § 75 VwGO: 3 Monate ab Antrag', u('wohngeld', { s: 'ab', ab: '2026-01-10' }) === '2026-04-15');
ck('[ant] § 88 Abs. 2 SGG: 3 Monate ab Widerspruch', u('kiz', { s: 'wid', wid: '2026-01-10' }) === '2026-04-15' && A.untaetigAb('kiz', { s: 'wid', wid: '2026-01-10' }).monate === 3);
// Landes-VwVfG (Wohnberechtigungsschein, Rundfunkbeitrag): Widerspruchsfrist vorsichtig ab dem 3. Tag; SGB X und Klage-Datum weiter 4 Tage
{
  const F = globalThis.FristenOrdner;
  ck('[ant] Widerspruchsfrist Landesbehörde: 3 Tage Postlauf (früheres Ende), SGB X 4 Tage', F.widerspruch('2026-01-13', null, null, 3).bis === '2026-02-16' && F.widerspruch('2026-01-13').bis === '2026-02-17', [F.widerspruch('2026-01-13', null, null, 3).bis, F.widerspruch('2026-01-13').bis]);
  ck('[ant] Gemerkte Frist behält die 3 Tage (eintragSauber), nur bei Widerspruch', F.eintragSauber({ art: 'wid', basis: { datum: '2026-01-13', post: 3 } }).basis.post === 3 && !('post' in F.eintragSauber({ art: 'mit', basis: { datum: '2026-01-13', post: 3 } }).basis) && F.rechne(F.eintragSauber({ art: 'wid', basis: { datum: '2026-01-13', post: 3 } })).bis === '2026-02-16');
  ck('[ant] Klage-Datum Rundfunkbeitrag bleibt mit 4 Tagen (späteres Datum = sichere Seite)', u('rundfunk', { s: 'ab', ab: '2026-01-10' }) === '2026-04-15');
}
ck('[ant] Ende am Samstag → Montag, Klage ab Dienstag', u('ggeld', { s: 'ab', ab: '2026-02-11' }) === '2026-08-18');
ck('[ant] Monatsende: 31. → 28. Februar (Sonntag) → Montag, Klage ab Dienstag', u('ggeld', { s: 'ab', ab: '2026-08-27' }) === '2027-03-02', u('ggeld', { s: 'ab', ab: '2026-08-27' }));
ck('[ant] Kein Tag ohne Datum, bei offenem Rechtsweg, bei „vorbereitet“ und „Bescheid da“', u('ggeld', { s: 'ab', ab: null }) === null && u('kindergeld', { s: 'ab', ab: '2026-01-10' }) === null && u('ggeld', { s: 'vor' }) === null && u('ggeld', { s: 'bescheid', bescheid: '2026-01-10', ab: '2026-01-01' }) === null);
const nm = A.normiere(JSON.stringify({ v: 1, a: { wohngeld: { s: 'ab', ab: '2026-02-30' }, kiz: { s: 'quatsch' }, 'x<y': { s: 'ab' }, ggeld: { s: 'wid', wid: '2026-03-01', ab: '2026-01-01', boese: '<b>' } } }));
ck('[ant] Laden mit Prüfung: ungültiges Datum → leer, unbekannter Stand und Schlüssel weg, fremde Felder weg', JSON.stringify(nm.a) === JSON.stringify({ wohngeld: { s: 'ab', ab: null, bescheid: null, wid: null }, ggeld: { s: 'wid', ab: '2026-01-01', bescheid: null, wid: '2026-03-01' } }), nm.a);
ck('[ant] Laden: Unsinn ergibt leere Liste', JSON.stringify(A.normiere('{kaputt').a) === '{}' && JSON.stringify(A.normiere(null).a) === '{}');
const b1 = A.brief('wohngeld', { s: 'ab', ab: '2026-01-10' }, { leistung: 'Wohngeld', ich: ['Maria Muster', 'Weg 1', '91000 Ort'], ort: 'Ort', an: ['Landratsamt', 'Straße 2'], datum: '1.3.2026', heute: '2026-03-01' });
ck('[ant] Musterschreiben: förmlich, Betreff mit Leistung und Datum, Absender, Empfänger, ohne Klage-Hinweis vor Ablauf', /^Maria Muster\nWeg 1\n91000 Ort\n\n\nLandratsamt\nStraße 2\n\nOrt, 1\.3\.2026/.test(b1) && /Sachstandsanfrage zu meinem Antrag auf Wohngeld vom 10\.1\.2026/.test(b1) && /Sehr geehrte Damen und Herren,/.test(b1) && !/Untätigkeitsklage/.test(b1) && /Mit freundlichen Grüßen/.test(b1), b1);
const b2 = A.brief('wohngeld', { s: 'ab', ab: '2026-01-10' }, { leistung: 'Wohngeld', heute: '2026-04-15' });
ck('[ant] Musterschreiben nach Ablauf: Hinweis auf Untätigkeitsklage mit Paragraf, Lücken für fehlende Angaben', /mehr als drei Monate/.test(b2) && /§ 75 VwGO/.test(b2) && /\[Name, Anschrift\]/.test(b2) && /\[Name und Anschrift der Stelle\]/.test(b2));
const b3 = A.brief('ggeld', { s: 'wid', wid: null }, { leistung: 'Grundsicherungsgeld', heute: '2026-04-15' });
ck('[ant] Musterschreiben Widerspruch: Widerspruchsbescheid, ohne Datum Lücke, kein Klage-Satz ohne Datum', /Widerspruchsbescheid/.test(b3) && /vom \[Datum\]/.test(b3) && !/§ 88/.test(b3));

// ---------- B/C) Oberfläche ----------
const lies = (f) => JSON.parse(fs.readFileSync(path.join(SRC, 'lang', f), 'utf8'));
const TEXTE = Object.assign({}, lies('fristen/de.json'), lies('antraege/de.json'));
const NAMES = { wohngeld: 'Wohngeld', ggeld: 'Grundsicherungsgeld', kindergeld: 'Kindergeld' };
const KOERPER = '<div id="v-ordner"><div id="ordnerAntraege"><h2 id="antH">x</h2><p id="antMsg"></p><div id="antListe"></div></div>' +
  '<div id="ordnerFristen"><h2 id="friH">x</h2><p id="friMsg"></p><div id="friListe"></div></div></div>' +
  '<div id="friSet"><button id="friHinweisBtn" aria-checked="true"></button><button id="friPushBtn" aria-checked="false" hidden></button><p id="friPushWeb"></p><p id="friPushMsg"></p></div><div id="v-start"></div><div id="box"></div>';
function plugin(erlaubt) {
  const p = { calls: [], pending: [] };
  p.requestPermissions = () => { p.calls.push(['req']); return Promise.resolve({ display: erlaubt ? 'granted' : 'denied' }); };
  p.createChannel = (o) => { p.calls.push(['kanal', o]); return Promise.resolve(); };
  p.getPending = () => Promise.resolve({ notifications: p.pending.map((x) => ({ id: x.id })) });
  p.cancel = (o) => { p.calls.push(['cancel', o.notifications.length]); p.pending = []; return Promise.resolve(); };
  p.schedule = (o) => { p.calls.push(['schedule', o.notifications]); p.pending = o.notifications.slice(); return Promise.resolve({ notifications: [] }); };
  p.addListener = (e) => { p.calls.push(['listen', e]); };
  return p;
}
function seite(o) {
  o = o || {};
  const dom = new JSDOM('<!doctype html><html><body>' + KOERPER + '</body></html>', { runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window;
  w.__plugin = o.plugin || null;
  w.eval(fs.readFileSync(path.join(SRC, 'fristen.js'), 'utf8') + '\nwindow.FristenOrdner = FristenOrdner;');
  w.eval(fs.readFileSync(path.join(SRC, 'antraege.js'), 'utf8') + '\nwindow.Antraege = Antraege;');
  const mem = Object.assign({}, o.mem || {}), roh = Object.assign({}, o.roh || {});
  const t = (k, p) => { let s = TEXTE[k] == null ? k : TEXTE[k]; Object.keys(p || {}).forEach((x) => { s = s.split('{' + x + '}').join(String(p[x])); }); return s; };
  const datum = (d) => d.getDate() + '.' + (d.getMonth() + 1) + '.' + d.getFullYear();
  const st = { haken: o.haken || {}, gew: o.gew || ['wohngeld', 'ggeld'], neu: 0 };
  w.FristenOrdner.speicherOrt({ laden: (cb) => cb(mem['lotse.fristliste'] || null), schreiben: (x, cb) => { mem['lotse.fristliste'] = x; cb(null); } });
  w.FristenOrdner.init({ t, lang: () => 'de', datum, roh: { get: (k, cb) => cb(k in roh ? roh[k] : null), set: (k, v) => { roh[k] = v; }, remove: (k) => { delete roh[k]; } },
    alle: o.alle || (() => [{ id: 'a', name: 'A', aktiv: true }]), mitteilung: () => (o.plugin === undefined ? null : o.plugin), zeigeListe: () => { st.liste = true; } });
  w.Antraege.speicherOrt({ laden: (cb) => cb(mem['lotse.antraege'] || null), schreiben: (x, cb) => { mem['lotse.antraege'] = x; cb(null); } });
  w.Antraege.uhr(o.heute || '2026-12-01');
  w.Antraege.init({ t, datum, neu: () => { st.neu++; }, gewaehlt: () => st.gew, altAbgeschickt: () => !!st.haken['mappe|abschicken'],
    erstellt: (id) => (o.erstellt || []).includes(id), mappeBegonnen: () => Object.keys(st.haken).length > 0, name: (id) => o.name || NAMES[id] || id, nameDe: (id) => NAMES[id] || id,
    empfaenger: () => ['Landratsamt Muster', '____________________'], absender: () => ({ zeilen: ['Maria Muster'], ort: 'Musterstadt' }),
    textAusgeben: (text, titel) => { st.aus = { text, titel }; }, mappe: (id) => { st.mappe = id; } });
  const $ = (id) => w.document.getElementById(id);
  const klick = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const knopf = (wurzel, text) => [...wurzel.querySelectorAll('button')].find((b) => b.textContent.trim() === text);
  return { w, d: w.document, $, klick, knopf, mem, roh, st };
}

(async () => {
  // ----- B) Meine Anträge -----
  {
    const s = seite();
    ck('[vorbereitet-echt] Kurzstand: nur gewählt zählt nicht als „Vorbereitet“, dort steht „2 ausgewählt“', s.w.Antraege.stand().text === '2 ausgewählt' && s.w.Antraege.stand().n === 2 && s.w.Antraege.liste().every((x) => x.fertig === false), s.w.Antraege.stand());
    { const e = seite({ erstellt: ['wohngeld'] }); ck('[vorbereitet-echt] Formular oder Schreiben erzeugt: genau dieser Antrag zählt', e.w.Antraege.stand().text === 'Vorbereitet: 1' && e.w.Antraege.liste().find((x) => x.id === 'wohngeld').fertig === true, e.w.Antraege.stand()); }
    { const e = seite({ mem: { 'lotse.antraege': JSON.stringify({ v: 1, a: { ggeld: { s: 'ab', ab: '2026-11-01' } } }) } }); ck('[vorbereitet-echt] abgeschickt zählt weiter, nur Gewähltes daneben nicht', e.w.Antraege.stand().text === 'Abgeschickt: 1', e.w.Antraege.stand()); }
    ck('[ant] „Als Nächstes“: ohne begonnene Mappe nichts', s.w.Antraege.naechstes() === null);
    s.w.Antraege.render();
    const arts = s.d.querySelectorAll('#antListe .ant-e');
    ck('[ant] Liste: eine Karte je Leistung, Fortschritt in 4 Schritten, aktueller Schritt markiert', arts.length === 2 && arts[0].querySelectorAll('.ant-schritte li').length === 4 && arts[0].querySelector('li[aria-current="step"]').textContent.includes('Ausgewählt'));
    // Ordner und Seite „Meine Anträge“ sagen dasselbe (Prüferfund 28.12.2026: Ordner „ausgewählt“, Seite „Vorbereitet … Antrag abschicken“)
    for (const [was, o, soll] of [['nur gewählt', {}, [0, 0]], ['einer erzeugt', { erstellt: ['wohngeld'] }, [1, 0]], ['Stand selbst gesetzt', { mem: { 'lotse.antraege': JSON.stringify({ v: 1, a: { ggeld: { s: 'vor' } } }) } }, [0, 1]]]) { const e = seite(o); e.w.Antraege.render(); const karte = (id) => { const k = e.$('ant-' + id), vor = /Vorbereitet/.test(k.querySelector('li[aria-current="step"]').textContent), st = k.querySelector('.ant-stand').textContent; return [vor, st === TEXTE[vor ? 'ant.st.vor' : 'ant.st.gew']]; }, zahl = +(/Vorbereitet: (\d)/.exec(e.w.Antraege.stand().text) || [0, 0])[1], k = ['wohngeld', 'ggeld'].map(karte);
      ck('[vorbereitet-echt] ' + was + ': Ordner und Seite sagen dasselbe', k.every((x) => x[1]) && k.map((x) => +x[0]).join() === soll.join() && zahl === soll[0] + soll[1], [k, zahl]); }
    ck('[ant] Vorbereitet: Knopf „Zur Antragsmappe“ öffnet die Mappe mit dieser Leistung', (s.klick(s.knopf(arts[0], 'Zur Antragsmappe')), s.st.mappe === 'wohngeld'));
    ck('[ant] Ohne eigenen Stand kein „Aus der Liste nehmen“', !s.knopf(arts[0], 'Aus der Liste nehmen'));
    // Stand ändern → abgeschickt (Datum in der Zukunft wird abgelehnt)
    const art = s.$('ant-ggeld');
    s.klick(s.knopf(art, 'Stand ändern'));
    const f = art.querySelector('form');
    ck('[ant] Formular: vier Möglichkeiten, Datumsfeld erst ab „Abgeschickt“', f.querySelectorAll('input[type=radio]').length === 4 && f.querySelector('.field').hidden);
    const r = s.$('antS-ggeld-ab'); r.checked = true; r.dispatchEvent(new s.w.Event('change'));
    ck('[ant] Formular: „Abgeschickt am“ mit Datumsfeld', !f.querySelector('.field').hidden && f.querySelector('label[for="antDatum-ggeld"]').textContent === 'Abgeschickt am');
    s.$('antDatum-ggeld').value = '2026-12-05';
    f.dispatchEvent(new s.w.Event('submit', { cancelable: true }));
    ck('[ant] Datum in der Zukunft: Hinweis, nichts gespeichert', f.querySelector('.msg').textContent === TEXTE['ant.datum.zukunft'] && !(s.mem['lotse.antraege'] || '').includes('"ab"'));
    s.$('antDatum-ggeld').value = '2026-05-01';
    f.dispatchEvent(new s.w.Event('submit', { cancelable: true }));
    const gesp = JSON.parse(s.mem['lotse.antraege']);
    ck('[ant] Gespeichert je Vorgang (lotse.antraege): Stand und Datum', gesp.a.ggeld.s === 'ab' && gesp.a.ggeld.ab === '2026-05-01' && !gesp.a.wohngeld, gesp);
    const a2 = s.$('ant-ggeld');
    ck('[ant] Nach dem Speichern: Stand mit Datum, Meldung, Fokus auf der Überschrift', a2.querySelector('.ant-stand').textContent === 'Abgeschickt am 1.5.2026.' && s.$('antMsg').textContent.includes('Gespeichert') && s.d.activeElement === a2.querySelector('h3'));
    ck('[ant] Seit mehr als 6 Monaten (Sozialgericht): Warnung „Schon lange keine Antwort“, frühester Tag 6.11.2026', !!a2.querySelector('.ant-ut-jetzt') && a2.querySelector('.ant-ut-det').textContent.includes('6.11.2026') && a2.querySelector('.ant-ut-det').textContent.includes('§ 88 Abs. 1 SGG'));
    ck('[ant] Kurzstand und „Als Nächstes“ melden die lange Wartezeit', s.w.Antraege.stand().warn && s.w.Antraege.naechstes().warn && s.w.Antraege.naechstes().titel === 'Lange keine Antwort: Grundsicherungsgeld' && /Seit 214 Tagen/.test(s.w.Antraege.naechstes().datum), s.w.Antraege.naechstes());
    // Musterschreiben füllt sich beim Aufklappen (Absender, nur sichere Empfänger-Zeilen), Ausgabe über die App
    const bd = a2.querySelector('.ant-brief'); bd.open = true; bd.dispatchEvent(new s.w.Event('toggle'));
    const ta = a2.querySelector('.ant-brief-text');
    ck('[ant] Musterschreiben: Absender, Empfänger ohne Lücken-Zeile, Leistung deutsch, Klage-Satz nach Ablauf', /^Maria Muster/.test(ta.value) && /Landratsamt Muster/.test(ta.value) && !/____/.test(ta.value) && /Antrag auf Grundsicherungsgeld vom 1\.5\.2026/.test(ta.value) && /§ 88 SGG/.test(ta.value) && ta.lang === 'de', ta.value);
    s.klick(s.knopf(bd, 'Drucken oder teilen'));
    ck('[ant] „Drucken oder teilen“ gibt den Brief aus', s.st.aus && s.st.aus.titel === 'Sachstandsanfrage' && s.st.aus.text === ta.value);
    // „Stand ändern“ bei abgeschicktem Antrag: Untätigkeits-Kasten mit eigener Knopfzeile steht davor; das Formular kommt unter die
    // Knopfzeile der Karte (vorher NotFoundError in insertBefore, Formular öffnete nicht; Zufalls-Klicktest Firefox/WebKit 05.12.2026)
    {
      const fehlerVorher = [];
      try { s.klick(s.knopf(a2, 'Stand ändern')); } catch (e) { fehlerVorher.push(e.message); }
      const fa = a2.querySelector(':scope > form');
      ck('[ant] Abgeschickt mit Untätigkeits-Kasten: „Stand ändern“ öffnet das Formular direkt unter der eigenen Knopfzeile', !fehlerVorher.length && !!fa && fa.previousElementSibling && fa.previousElementSibling.querySelector('.ant-aendern-btn'), fehlerVorher);
      s.klick(s.knopf(a2, 'Stand ändern'));
      ck('[ant] Zweiter Klick auf „Stand ändern“ schließt das Formular wieder', !a2.querySelector('form'));
    }
    // Bescheid da → Widerspruchsfrist, merken nur auf Knopfdruck
    s.klick(s.knopf(s.$('ant-wohngeld'), 'Stand ändern'));
    const f2 = s.$('ant-wohngeld').querySelector('form'), r2 = s.$('antS-wohngeld-bescheid'); r2.checked = true; r2.dispatchEvent(new s.w.Event('change'));
    s.$('antDatum-wohngeld').value = '2026-11-20'; f2.dispatchEvent(new s.w.Event('submit', { cancelable: true }));
    const aw = s.$('ant-wohngeld');
    ck('[ant] Bescheid da: Frist zum Wehren ausgerechnet (4. Tag + 1 Monat = 24.12.2026)', aw.querySelector('.ant-wid').textContent.includes('24.12.2026'), aw.querySelector('.ant-wid').textContent);
    ck('[ant] Widerspruchsfrist steht erst nach Knopfdruck in den Fristen', !s.mem['lotse.fristliste'] || !s.mem['lotse.fristliste'].includes('wid'));
    s.klick(aw.querySelector('.fri-merken-btn'));
    const fl = JSON.parse(s.mem['lotse.fristliste']).e;
    ck('[ant] „Frist merken“: Widerspruch Wohngeld (Stelle wg), Ende 24.12.2026, Quelle antrag', fl.length === 1 && fl[0].art === 'wid' && fl[0].stelle === 'wg' && fl[0].bis === '2026-12-24' && fl[0].quelle === 'antrag', fl);
    // Entfernen mit Rückgängig
    s.klick(s.knopf(s.$('ant-wohngeld'), 'Aus der Liste nehmen'));
    ck('[ant] Aus der Liste nehmen: eigener Stand weg, gewählte Leistung wieder „Ausgewählt“', !JSON.parse(s.mem['lotse.antraege']).a.wohngeld && s.$('ant-wohngeld').querySelector('.ant-stand').textContent === TEXTE['ant.st.gew']);
    s.klick(s.knopf(s.$('antMsg'), TEXTE['fri.rueck']));
    ck('[ant] Rückgängig stellt den Stand wieder her', JSON.parse(s.mem['lotse.antraege']).a.wohngeld.s === 'bescheid');
    // Stand bleibt auch, wenn die Leistung nicht mehr gewählt ist
    s.st.gew = []; s.w.Antraege.render();
    ck('[ant] Eigener Stand bleibt sichtbar, auch wenn die Leistung in der Mappe abgewählt ist', s.d.querySelectorAll('#antListe .ant-e').length === 2);
  }
  {
    // Alter Stand: Haken „Abschicken“ der Mappe → abgeschickt (ohne Datum), „Als Nächstes“ nur bei begonnener Mappe
    const s = seite({ haken: { 'mappe|abschicken': true } });
    ck('[ant] Migration: Haken „Abschicken“ → alle gewählten „Abgeschickt“ (ohne Datum), nichts umgeschrieben', s.w.Antraege.stand().text === 'Abgeschickt: 2' && !s.mem['lotse.antraege']);
    s.w.Antraege.render();
    ck('[ant] Abgeschickt ohne Datum: Bitte um das Datum, kein Klage-Datum', s.$('ant-ggeld').querySelector('.ant-stand').textContent === TEXTE['ant.st.ab.ohne'] && !/frühestens/.test(s.$('ant-ggeld').textContent));
    const s2 = seite({ haken: { 'wohngeld|u.miete': true } });
    ck('[ant] „Als Nächstes“ bei begonnener Mappe, nur ausgewählt: Antrag ausfüllen', s2.w.Antraege.naechstes().titel === 'Antrag ausfüllen: Wohngeld'); { const e = seite({ haken: { 'wohngeld|u.miete': true }, erstellt: ['ggeld'] }); ck('[ant] „Als Nächstes“: Erzeugtes zuerst abschicken', e.w.Antraege.naechstes().titel === 'Antrag abschicken: Grundsicherungsgeld'); }
    const s3 = seite({ gew: ['kindergeld'], mem: { 'lotse.antraege': JSON.stringify({ v: 1, a: { kindergeld: { s: 'ab', ab: '2026-01-01' } } }) } });
    s3.w.Antraege.render();
    ck('[ant] Kindergeld (anderer Rechtsweg): kein Klage-Datum, Hinweis auf Beratung', !s3.$('ant-kindergeld').querySelector('.ant-ut-jetzt') && s3.$('ant-kindergeld').textContent.includes(TEXTE['ant.ut.offen']) && s3.w.Antraege.naechstes() === null);
    const s4 = seite({ name: '<img src=x onerror="window.__xss=1">' });
    s4.w.Antraege.render();
    ck('[ant] Namen nur als Text', !s4.d.querySelector('#antListe img') && s4.d.querySelector('#antListe h3').textContent.startsWith('<img'));
    ck('[ant] Leere Liste: kurzer Hinweis', (() => { const s5 = seite({ gew: [] }); s5.w.Antraege.render(); return s5.w.Antraege.stand() === null && s5.$('antListe').textContent === TEXTE['ant.leer']; })());
  }

  {
    // Pflege: Klage-Datum mit Hinweis auf die private Pflegeversicherung (kein Verwaltungsakt, § 88 SGG gilt dort nicht)
    const s = seite({ gew: ['pflege', 'ggeld'], mem: { 'lotse.antraege': JSON.stringify({ v: 1, a: { pflege: { s: 'ab', ab: '2026-03-02' }, ggeld: { s: 'ab', ab: '2026-03-02' } } }) } });
    s.w.Antraege.render();
    ck('[ant] Pflege: Hinweis „Privat pflegeversichert?“ beim Klage-Datum, nicht bei anderen Leistungen', s.$('ant-pflege').querySelector('.ant-ut-privat') && s.$('ant-pflege').querySelector('.ant-ut-privat').textContent === TEXTE['ant.ut.privat'] && !s.$('ant-ggeld').querySelector('.ant-ut-privat'));
  }

  // ----- C) Erinnerung auf dem Handy -----
  {
    const s = seite({ plugin: plugin(true) });
    const F = s.w.FristenOrdner;
    const jetzt = new Date(2026, 11, 1, 8, 0);
    const tm = F.pushTermine(['2026-12-10', '2026-12-10', '2026-12-03'], jetzt);
    ck('[push] Termine: 7 und 2 Tage vorher und am Tag, je Tag höchstens eine Mitteilung, sortiert', JSON.stringify(tm.map((x) => x.tag)) === JSON.stringify(['2026-12-01', '2026-12-03', '2026-12-08', '2026-12-10']) && new Set(tm.map((x) => x.id)).size === 4, tm.map((x) => x.tag));
    const t3 = tm.find((x) => x.tag === '2026-12-03');
    ck('[push] Mehrere Fristen an einem Tag zusammengefasst', t3.body === 'Heute endet eine Frist. In 7 Tagen enden 2 Fristen (Do., 10.12.2026). ' + TEXTE['fri.push.mehr'], t3.body);
    ck('[push] Heute nach 9 Uhr: keine Mitteilung mehr für heute', !F.pushTermine(['2026-12-03'], new Date(2026, 11, 1, 10, 0)).some((x) => x.tag === '2026-12-01'));
    ck('[push] Vergangene Tage: nichts', F.pushTermine(['2026-11-20'], jetzt).length === 0);
    ck('[push] Höchstens 60 geplante Mitteilungen (iOS erlaubt 64)', F.pushTermine(Array.from({ length: 40 }, (_, i) => { const d = new Date(2027, 0, 1 + i * 3); return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()); }), jetzt).length === 60);
    // Zustimmung erst beim ersten „Frist merken“
    await warte(50);
    ck('[push] App: Schalter sichtbar (aus), kein Browser-Hinweis, noch nicht gefragt, nichts geplant', !s.$('friPushBtn').hidden && s.$('friPushBtn').getAttribute('aria-checked') === 'false' && s.$('friPushWeb').hidden && F.pushStatus() === null && !seiteCalls(s).some((c) => c[0] === 'schedule'));
    const box = s.$('box');
    box.appendChild(F.knopf(() => ({ art: 'eigen', titel: 'Geheime Sache', bis: tagIn(10) })));
    s.klick(box.querySelector('.fri-merken-btn'));
    const frage = box.querySelector('.fri-push-frage');
    ck('[push] Nach dem ersten „Frist merken“: Frage mit „Ja, erinnern“ und „Nein, danke“', !!frage && !!s.knopf(frage, 'Ja, erinnern') && !!s.knopf(frage, 'Nein, danke'));
    s.klick(s.knopf(frage, 'Ja, erinnern'));
    await warte(400);
    const pl = seiteCalls(s);
    const sch = pl.filter((c) => c[0] === 'schedule').pop();
    ck('[push] „Ja“: Erlaubnis geholt, Kanal „Fristen“, gespeichert (lotse.fristPush = 1)', pl.some((c) => c[0] === 'req') && pl.some((c) => c[0] === 'kanal' && c[1].name === 'Fristen') && s.roh['lotse.fristPush'] === '1');
    ck('[push] Geplant: 3 Mitteilungen um 9 Uhr, ungenau (keine Berechtigung für genaue Wecker), Kanal fristen', sch && sch[1].length === 3 && sch[1].every((x) => x.schedule.at.getHours() === 9 && x.isExactNotification === false && x.channelId === 'fristen' && x.schedule.allowWhileIdle), sch && sch[1].map((x) => [x.schedule.at, x.body]));
    ck('[push] Text ohne Inhalt der Frist (nur Anzahl und Datum)', sch && sch[1].every((x) => !/Geheim/.test(x.body) && !/Geheim/.test(x.title)) && sch[1][0].title === TEXTE['fri.push.titel']);
    ck('[push] Antwort sichtbar, Frage nicht noch einmal', box.querySelector('.fri-push-q').textContent === TEXTE['fri.push.an'] && !box.querySelector('.fri-push-frage .btns'));
    box.appendChild(F.knopf(() => ({ art: 'eigen', titel: 'Zweite', bis: tagIn(20) })));
    s.klick([...box.querySelectorAll('.fri-merken-btn')].pop());
    await warte(400);
    const sch2 = seiteCalls(s).filter((c) => c[0] === 'schedule').pop();
    ck('[push] Neue Frist: alte Mitteilungen gelöscht und alle neu geplant (6)', seiteCalls(s).filter((c) => c[0] === 'cancel').length >= 1 && sch2[1].length === 6, sch2 && sch2[1].length);
    ck('[push] Schalter zeigt „an“', s.$('friPushBtn').getAttribute('aria-checked') === 'true');
    const nSch = seiteCalls(s).filter((c) => c[0] === 'schedule').length;
    s.klick(s.$('friPushBtn'));
    await warte(400);
    ck('[push] Schalter aus: alles gelöscht, nichts neu geplant, gespeichert', s.roh['lotse.fristPush'] === '0' && seiteCalls(s).filter((c) => c[0] === 'schedule').length === nSch && s.w.__plugin.pending.length === 0);
  }
  {
    // Erlaubnis verweigert
    const s = seite({ plugin: plugin(false) });
    await warte(50);
    const box = s.$('box');
    box.appendChild(s.w.FristenOrdner.knopf(() => ({ art: 'eigen', titel: 'X', bis: tagIn(10) })));
    s.klick(box.querySelector('.fri-merken-btn'));
    s.klick(s.knopf(box.querySelector('.fri-push-frage'), 'Ja, erinnern'));
    await warte(400);
    ck('[push] Erlaubnis verweigert: aus, Hinweis auf die Einstellungen des Handys, nichts geplant', s.roh['lotse.fristPush'] === '0' && box.querySelector('.fri-push-q').textContent === TEXTE['fri.push.verweigert'] && !seiteCalls(s).some((c) => c[0] === 'schedule'));
    // „Nein, danke“
    const s2 = seite({ plugin: plugin(true) });
    await warte(50);
    s2.$('box').appendChild(s2.w.FristenOrdner.knopf(() => ({ art: 'eigen', titel: 'X', bis: tagIn(10) })));
    s2.klick(s2.$('box').querySelector('.fri-merken-btn'));
    s2.klick(s2.knopf(s2.$('box').querySelector('.fri-push-frage'), 'Nein, danke'));
    ck('[push] „Nein, danke“: gespeichert (0), Frage weg, keine Erlaubnis geholt', s2.roh['lotse.fristPush'] === '0' && !s2.$('box').querySelector('.fri-push-frage') && !seiteCalls(s2).some((c) => c[0] === 'req'));
  }
  {
    // Mehrere Vorgänge: Erinnerungen für alle; der frühere Merker mit Enddaten (lotse.fristPushTage) wird gelöscht
    const zu = tagIn(30);
    const s = seite({ plugin: plugin(true), roh: { 'lotse.fristPush': '1', 'lotse.fristPushTage': JSON.stringify({ b: [zu] }) },
      mem: { 'lotse.fristliste': JSON.stringify({ v: 1, e: [{ id: 'e1', art: 'eigen', titel: 'T', basis: { fest: tagIn(15) }, quelle: 'hand', neu: 1 }] }) },
      alle: () => [{ id: 'a', name: 'A', aktiv: true }, { id: 'b', name: 'B', aktiv: false, fristliste: JSON.stringify({ v: 1, e: [{ id: 'e2', art: 'eigen', titel: 'U', basis: { fest: zu }, quelle: 'hand', neu: 1 }] }) }] });
    await warte(500);
    const sch = seiteCalls(s).filter((c) => c[0] === 'schedule').pop();
    const tage = sch ? sch[1].map((x) => x.id) : [];
    ck('[push] Beim Start geplant, auch für den anderen Vorgang; alter Merker mit Enddaten weg', sch && sch[1].length === 6 && tage.includes(Number(zu.replace(/-/g, ''))) && !('lotse.fristPushTage' in s.roh), [tage, s.roh['lotse.fristPushTage']]);
    ck('[push] Tippen auf die Mitteilung öffnet die Fristen', seiteCalls(s).some((c) => c[0] === 'listen' && c[1] === 'localNotificationActionPerformed'));
  }
  {
    // Browser: kein Schalter, Hinweis, keine Frage
    const s = seite();
    await warte(50);
    s.$('box').appendChild(s.w.FristenOrdner.knopf(() => ({ art: 'eigen', titel: 'X', bis: tagIn(10) })));
    s.klick(s.$('box').querySelector('.fri-merken-btn'));
    s.$('ordnerFristen').hidden = false; s.w.FristenOrdner.render();
    ck('[push] Browser: Schalter versteckt, Hinweis „nur in der App“, keine Frage, Hinweis unter den Fristen', s.$('friPushBtn').hidden && !s.$('friPushWeb').hidden && !s.$('box').querySelector('.fri-push-frage') && !!s.$('friListe').querySelector('.fri-push-webhinweis'));
  }

  console.log(fails ? `\n${fails} von ${n} Prüfungen fehlgeschlagen` : `Anträge- und Erinnerungs-Test bestanden: ${n} Prüfungen`);
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FEHLER', e && e.stack); process.exit(1); });

function seiteCalls(s) { return s.w.__plugin ? s.w.__plugin.calls : []; }
