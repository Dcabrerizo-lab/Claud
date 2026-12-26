// [kette-bild-pflege] Pflegegutachten-Prüfung (erweiterungen/vorschau.js, Teil „Pflege“) modulweit in SoLo Start (dist/solo-start.html), mit
// festem Bild je Schritt (test/kette-bild/hilfe.js) und ausdrücklichen Regeln. Qualitätstor Punkt 3, Issue #357: Der Mutationstest der Abläufe
// zeigte viele Fehler im Pflege-Teil, die kein Test bemerkte (Vergleich, Lücken, Widerspruch Profi, Übernehmen, Frist vorbei → Überprüfung).
// Rollen: privat (ohne Lizenz) und Beratung (Profi-Testlizenz, test/profi-testlizenz.js). Eingebaute Fehler: Module 1 und 4 im Gutachten
// niedriger als die eigene Einschätzung, Kriterium fehlt (4.13), Gesamtpunktzahl des Gutachtens weicht ab, Frist vorbei, private
// Pflegeversicherung, Widerspruchsbescheid. Gegenprobe: eigene Einschätzung = Gutachten → keine Abweichung, kein Grund im Schreiben.
// Aufruf: node test/test-kette-bild-pflege.js   (Referenz neu: BILD_NEU=1, nur nach geprüfter Änderung)
'use strict';
const H = require('./kette-bild/hilfe.js');
const fs = require('fs');
const path = require('path');
const P = require('../erweiterungen/pflege.js');
const PI = require('../erweiterungen/pflege-import.js');
const T = require('./profi-testlizenz.js');
const { check, ende } = H.pruefer('[kette-bild-pflege]');
const gleich = (name, ist, soll) => check('[kette-bild-pflege] ' + name, JSON.stringify(ist) === JSON.stringify(soll), { ist, soll });
const { warte, bis, bild } = H;
const deVor = (tage) => { const d = new Date(Date.now() - tage * 864e5); return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }); };
const isoVor = (tage) => { const d = new Date(Date.now() - tage * 864e5); return d.toLocaleDateString('sv-SE'); };
const MUSTER = path.join(__dirname, 'erweiterungen', 'muster', 'feste');
const brief = (datei, tage) => fs.readFileSync(path.join(MUSTER, datei), 'utf8').replace(/\{BRIEFDATUM\}/g, deVor(tage));
const BRIEF = brief('pk-bescheid-gutachten-kette.txt', 8);
const GUT = PI.lies(BRIEF, P);
// eigene Einschätzung: Module 1 und 4 höher (Pflegegrad 3); Gegenprobe: genau wie das Gutachten (4.13 im Muster leer → 0)
const EIGEN = Object.assign({}, GUT.stufen, { '1.3': 2, '1.4': 2, '4.1': 1, '4.2': 1, '4.3': 3, '4.5': 2, '4.8': 1, '4.9': 1, '4.13': 0 });
const GLEICH = Object.assign({}, GUT.stufen, { '4.13': 0 });

const fire = (A, el, type) => el.dispatchEvent(new A.w.Event(type, { bubbles: true }));
// Einschätzung über die Oberfläche beantworten (wie test/test-kette-pflege.js), Antwort je Kriterium aus stufen
const PA = (() => { global.Pflege = P; global.PflegeFragen = require('../erweiterungen/pflege-fragen.js'); return require('../erweiterungen/pflege-assistent.js'); })();
async function einschaetzen(A, stufen, plan) {
  const { $ } = A, box = () => $('pflegeAssist');
  const ant = Object.assign(PA.neu(), { alterJahre: String(plan.alter), alterMonate: '' });
  for (let i = 0; i < 200; i++) {
    const s = PA.schritte(ant)[ant.pos];
    if (s.art === 'ergebnis') break;
    const b = box();
    if (s.art === 'alter') { b.querySelector('#pa-jahre').value = String(plan.alter); fire(A, b.querySelector('#pa-jahre'), 'input'); b.querySelector('.es-weiter').click(); ant.pos++; continue; }
    if (s.art === 'm5liste') { for (const id of plan.m5 || []) { const cb = b.querySelector(`input[data-m5="${id}"]`); cb.checked = true; fire(A, cb, 'change'); ant.m5Hilfe[id] = true; } b.querySelector('.es-weiter').click(); ant.pos++; continue; }
    const knoepfe = [...b.querySelectorAll('.es-wahl .es-btn')];
    let i0;
    if (s.art === 'vor') { i0 = 0; ant.vor[s.m] = true; } else if (s.art === 'bk') { i0 = 1; ant.bk = false; } else if (s.art === 'k4K') { i0 = 1; ant.k4K = false; } else if (s.art === 'ink') { i0 = plan.ink; ant.ink = i0; ant.inkontinenz = { harn: i0 === 1 || i0 === 3, stuhl: i0 === 2 || i0 === 3 }; } else if (s.art === 'm5') { i0 = plan.m5wahl != null ? plan.m5wahl : 1; ant.m5Wahl[s.id] = i0; } else { i0 = stufen[s.id] != null ? stufen[s.id] : 0; ant.stufen[s.id] = i0; }
    if (!knoepfe[i0]) throw new Error('Kein Knopf ' + i0 + ' bei ' + JSON.stringify(s));
    knoepfe[i0].click(); ant.pos++;
  }
}
async function mitEinschaetzung(A, stufen, plan) {
  const { $ } = A;
  A.klick($('goPflege')); await warte(30);
  A.klick($('pu-schaetzen') || $('pu-schaetzen-knopf')); await warte(30);
  await einschaetzen(A, stufen, plan);
  A.klick($('pflegeAssist').querySelector('.pa-k-gutachten')); await warte(60);
}
async function einlesen(A, text) {
  const { $ } = A;
  if (!$('elPasteBox') || $('elPasteBox').hidden) A.klick($('elPaste'));
  $('elText').value = text; A.klick($('elLesen'));
  await bis(() => $('elJa') && !$('elJa').closest('[hidden]'));
  A.klick($('elJa'));
  await bis(() => $('pf-erg') && A.txt('pf-erg').length > 0);
  await warte(60);
}
function offeneStellen(A) {
  const { $, d } = A;
  const ok = d.querySelector('#elErg .pp-datum-ok'); if (ok) A.klick(ok);
  if ($('pf-erk-ok') && !$('pf-erk-unten').hidden) A.klick($('pf-erk-ok'));
  if ($('pf-4.13').value === '') A.setze('pf-4.13', '0', 'change');
  if ($('pf-m5-ok')) A.klick($('pf-m5-ok'));
}
const karten = (A) => [...A.$('pf-wid-liste').children].map((z) => z.dataset.id).sort();
const pflegeBild = (A) => bild(A.$('p-pflege'));

async function privat(ref, lic) {
  void lic;
  const A = H.starte('solo-start.html'); await warte(150);
  const { $ } = A;
  check('[kette-bild-pflege] privat: lädt ohne Skriptfehler', !A.errors.length, A.errors);
  // 1. Ohne eigene Einschätzung: Brief einlesen, Werte prüfen, Lücke 4.13, Ergebnis
  A.klick($('goBriefe')); await warte(20);
  await einlesen(A, BRIEF);
  ref.schritt('privat 1: Bescheid mit Gutachten eingelesen (Werte noch nicht bestätigt)', pflegeBild(A));
  check('[kette-bild-pflege] privat: vor „Werte stimmen“ kein Ergebnis', /erkannten Werte prüfen/.test(A.txt('pf-erg')) && !/das sagt das Gutachten/.test(A.txt('pf-erg')), A.txt('pf-erg').slice(0, 200));
  const ok = A.d.querySelector('#elErg .pp-datum-ok'); if (ok) A.klick(ok);
  A.klick($('pf-erk-ok')); await warte(30);
  ref.schritt('privat 2: Werte bestätigt, 4.13 fehlt', pflegeBild(A));
  check('[kette-bild-pflege] privat: Lücke 4.13 genannt, kein Ergebnis mit Lücke', /Es fehlen noch Bewertungen/.test(A.txt('pf-erg')) && /4\.13/.test(A.txt('pf-erg')) && !/das sagt das Gutachten/.test(A.txt('pf-erg')));
  A.klick($('pf-wid-mach')); await warte(20);
  ref.schritt('privat 2b: Widerspruch mit Lücke (nur fristwahrend)', pflegeBild(A));
  check('[kette-bild-pflege] privat: Schreiben mit Lücke ohne Gründe, fristwahrend', /Die Begründung reiche ich nach/.test($('pf-wid-text').value) && !/Folgende Kriterien/.test($('pf-wid-text').value), $('pf-wid-text').value);
  A.setze('pf-4.13', '0', 'change'); if ($('pf-m5-ok')) A.klick($('pf-m5-ok')); await warte(30);
  ref.schritt('privat 3: vollständig, Ergebnis des Gutachtens', pflegeBild(A));
  const erg = A.txt('pf-erg');
  const r = P.rechne(Object.assign({}, GUT, { stufen: GLEICH }));
  check(`[kette-bild-pflege] privat: Ergebnis Pflegegrad ${r.pg} mit ${String(r.gesamt).replace('.', ',')} Punkten (pflege.js)`, new RegExp(`Pflegegrad ${r.pg} · ${String(r.gesamt).replace('.', ',')} von 100`).test(erg), erg.slice(0, 300));
  check('[kette-bild-pflege] privat: abweichende Gesamtpunktzahl des Gutachtens genannt', /Im Gutachten steht als Gesamtpunktzahl: 38,75/.test(erg));
  check('[kette-bild-pflege] privat: ohne eigene Einschätzung Knopf „Pflegegrad selbst einschätzen“', !!$('pf-eigen-start'));
  // 2. Übernehmen aus „Was für Pflegegrad … fehlt“: mit Medikamenten 8-mal am Tag (Bereich 5) Pflegegrad 3 mit 50 Punkten; die Möglichkeiten
  // für Pflegegrad 4 sind dann Bewertungen (pflege.js hebel) und lassen sich übernehmen
  A.setze('pf-5.1-tag', '8'); await warte(20);
  ref.schritt('privat 3b: Medikamente 8-mal am Tag', pflegeBild(A));
  check('[kette-bild-pflege] privat: Bereich 5 mit 8-mal am Tag → Pflegegrad 3, 50 Punkte', /Pflegegrad 3 · 50 von 100/.test(A.txt('pf-erg')), A.txt('pf-erg').slice(0, 200));
  const ueb = [...$('pf-erg').querySelectorAll('.opt button')];
  if (ueb.length) { A.klick(ueb[0]); await warte(20); }
  ref.schritt('privat 4: Möglichkeit 1 für den Widerspruch übernommen', pflegeBild(A));
  check('[kette-bild-pflege] privat: Übernehmen legt je Bewertung der Möglichkeit 1 eine Karte an (3.1, 4.8, 6.1)', ueb.length > 0 && karten(A).join() === '3.1,4.8,6.1', [ueb.length, karten(A)]);
  A.klick($('pf-wid-mach')); await warte(20);
  ref.schritt('privat 5: Widerspruch privat (fristwahrend ohne Begründung)', pflegeBild(A));
  const t = $('pf-wid-text').value;
  check('[kette-bild-pflege] privat: Widerspruch ohne Begründung und ohne Ziel-Pflegegrad', /Die Begründung reiche ich nach/.test(t) && !/Pflegegrad 3/.test(t) && !/Folgende Kriterien/.test(t), t);
  check('[kette-bild-pflege] privat: Frist 1 Monat nach Bekanntgabe genannt', /Widerspruch bis/.test(A.txt('pf-frist')), A.txt('pf-frist'));
  A.klick($('pf-ber-mach')); await warte(20);
  ref.schritt('privat 6: Liste für die Beratung', pflegeBild(A));
  check('[kette-bild-pflege] privat: Liste für die Beratung mit den gewählten Bewertungen', !$('pf-ber-text').hidden && $('pf-ber-text').value.length > 50, $('pf-ber-text').value);
  // 3. Höherstufung, Vertretung, privat versichert
  A.klick($('pf-art-h')); fire(A, $('pf-art-h'), 'change'); await warte(20);
  A.klick($('pf-wid-mach')); await warte(20);
  ref.schritt('privat 7: Antrag auf Höherstufung (ohne Begründung)', pflegeBild(A));
  check('[kette-bild-pflege] privat: Höherstufung ohne Frist, ohne Ziel-Pflegegrad', /Keine Frist/.test(A.txt('pf-frist')) && !/Pflegegrad 3/.test($('pf-wid-text').value), A.txt('pf-frist'));
  A.klick($('pf-art-w')); fire(A, $('pf-art-w'), 'change');
  A.klick($('pf-wer-v')); fire(A, $('pf-wer-v'), 'change'); A.setze('pf-gepflegt', 'Erna Beispiel');
  A.klick($('pf-wid-mach')); await warte(20);
  ref.schritt('privat 8: Widerspruch im Namen der gepflegten Person', pflegeBild(A));
  check('[kette-bild-pflege] privat: Vertretung → Hinweis Vollmacht und Name im Schreiben', /Vollmacht/.test(A.txt('pf-frist')) && /Erna Beispiel/.test($('pf-wid-text').value), A.txt('pf-frist'));
  await warte(400); // gespeichert wird 300 ms nach dem Erstellen; danach nimmt jede Änderung das Schreiben nur von der Seite, im Vorgang bleibt es [pf-alt]
  A.klick($('pf-vers-p')); fire(A, $('pf-vers-p'), 'change'); await warte(20);
  ref.schritt('privat 9: privat versichert gewählt', pflegeBild(A));
  A.klick($('pf-vers-g')); fire(A, $('pf-vers-g'), 'change'); A.klick($('pf-wer-s')); fire(A, $('pf-wer-s'), 'change');
  // 4. Handeingabe: Kind unter 2 Jahren, Inkontinenz, Bereich 5
  A.setze('pf-alter', '1'); A.setze('pf-monate', '8'); await warte(20);
  ref.schritt('privat 10: Alter 1 Jahr 8 Monate', pflegeBild(A));
  A.setze('pf-monate', '30'); await warte(10);
  ref.schritt('privat 10b: Monate widersprüchlich', pflegeBild(A));
  // Alter in Monaten insgesamt: Anzeige „= x Jahr(e) und y Monat(e)“ (Singular/Plural), nur bis 23 Monate und passend zu den Jahren
  for (const [j, mo, soll] of [['1', '20', '= 1 Jahr und 8 Monate'], ['0', '1', '= 0 Jahre und 1 Monat'], ['1', '13', '= 1 Jahr und 1 Monat'], ['1', '23', '= 1 Jahr und 11 Monate'], ['0', '0', '= 0 Jahre und 0 Monate'], ['1', '', null], ['0', '12', null]]) {
    A.setze('pf-alter', j); A.setze('pf-monate', mo); A.setze('pf-4K', j === '0' ? 'nein' : ''); await warte(5);
    const t = A.txt('pf-monate-text');
    ref.schritt(`privat 10c: ${j} Jahre, ${mo || 'leer'} Monate`, pflegeBild(A));
    check(`[kette-bild-pflege] privat: Alter ${j} Jahre / ${mo || 'leer'} Monate → ${soll || 'Hinweis oder leer'}`, soll ? t === soll && !$('pf-monate-text').classList.contains('pp-fehlt-hinweis') : t !== '= 1 Jahr und 0 Monate' && !/^= 0 Jahre und 12/.test(t), t);
  }
  A.setze('pf-alter', '84'); A.setze('pf-monate', '');
  A.setze('pf-stuhl', true, 'change'); A.setze('pf-4.12', '3', 'change');
  for (const [id, v] of [['5.1', { tag: '3' }], ['5.4', { woche: '2' }], ['5.10', { monat: '2' }]]) for (const [x, w] of Object.entries(v)) { const el = $(`pf-${id}-${x}`); if (el) A.setze(el, w); }
  A.setze('pf-5.16', '2', 'change'); await warte(20);
  if ($('pf-5.12-taeglich')) { A.setze('pf-5.12-taeglich', true, 'change'); await warte(10); ref.schritt('privat 11a: 5.12 täglich', pflegeBild(A)); }
  ref.schritt('privat 11: Stuhlinkontinenz und Bereich 5 eingetragen', pflegeBild(A));
  A.setze('pf-pgb', '4', 'change'); await warte(10);
  ref.schritt('privat 12: Pflegegrad im Bescheid 4 (großer Abstand)', pflegeBild(A));
  { const m = /Pflegegrad (\d)/.exec(A.txt($('pf-erg').querySelector('.big'))), pg = m ? +m[1] : 0;
    check('[kette-bild-pflege] privat: Warnung genau bei Abstand ≥ 2 zwischen Bescheid (4) und Rechnung (' + pg + ')', /So ein großer Unterschied/.test(A.txt('pf-erg')) === (Math.abs(4 - pg) >= 2), A.txt('pf-erg').slice(0, 300));
    A.setze('pf-pgb', String(pg + 1), 'change'); await warte(10);
    check('[kette-bild-pflege] privat: keine Warnung bei Abstand 1', !/So ein großer Unterschied/.test(A.txt('pf-erg')));
    A.setze('pf-pgb', '4', 'change'); }
  // Vorgangswechsel (PruefpaketLeeren): Bereich 5 ganz leer – Haken „täglich“ aus, Häufigkeiten leer (nie Werte der vorigen Person)
  {
    const m5 = () => [...$('pf-module').querySelectorAll('input')];
    check('[kette-bild-pflege-rest] vorher: Haken und Häufigkeiten in Bereich 5 gesetzt', m5().some((x) => x.type === 'checkbox' && x.checked) && m5().some((x) => x.type !== 'checkbox' && x.value !== ''));
    A.w.PruefpaketLeeren(); await warte(10);
    check('[kette-bild-pflege-rest] nach dem Vorgangswechsel: alle Haken aus, alle Häufigkeiten leer, kein Ergebnis', m5().every((x) => (x.type === 'checkbox' ? !x.checked : x.value === '')) && !/das sagt das Gutachten/.test(A.txt('pf-erg')), m5().filter((x) => (x.type === 'checkbox' ? x.checked : x.value !== '')).map((x) => x.id));
    ref.schritt('privat 12b: Vorgangswechsel (alles geleert)', pflegeBild(A));
  }
  // „Wer schreibt?“ gehört zum Absender: eine Angehörige schreibt auch den nächsten Brief im Namen der gepflegten Person (Prüfer #364)
  A.klick($('pf-wer-v')); fire(A, $('pf-wer-v'), 'change'); A.setze('pf-gepflegt', 'Erna Beispiel');
  A.klick($('pf-art-h')); fire(A, $('pf-art-h'), 'change');
  A.klick($('pf-leeren')); await warte(20);
  ref.schritt('privat 13: geleert', pflegeBild(A));
  check('[kette-bild-pflege-rest] „Alles leeren“: „Wer schreibt?“ und gepflegte Person bleiben, Art zurück auf Widerspruch', $('pf-wer-v').checked && $('pf-gepflegt').value === 'Erna Beispiel' && $('pf-art-w').checked && A.txt('pf-copy-msg') === '', [$('pf-wer-v').checked, $('pf-gepflegt').value, $('pf-art-w').checked]);
  check('[kette-bild-pflege-rest] privat: „Alles leeren“ entfernt Werte, Karten, Schreiben, Frist und die Angaben des Briefs (Kasse, Datum, Nummer)', $('pf-wid-liste').children.length === 0 && $('pf-wid-text').hidden && $('pf-wid-text').value === '' && $('pf-1.1').value === '' && $('pf-datum').value === '' && $('pf-kasse').value === '' && $('pf-vnr').value === '' && A.txt('pf-frist') === '' && $('pf-ber').hidden, [$('pf-wid-liste').children.length, $('pf-datum').value, $('pf-kasse').value, A.txt('pf-frist')]);
  // Fehlerart „Rest des vorigen Briefs“: nach dem Leeren von Hand eintragen → das Schreiben enthält nichts vom vorigen Brief
  A.setze('pf-datum', '2026-12-01', 'change');
  // Gespeichert ist das Schreiben für Erna Beispiel (Schritt 8). Es ist längst von der Seite verschwunden (Angaben geändert, [pf-alt]), liegt aber noch im Vorgang.
  // Andere Person → Nachfrage, das gespeicherte bleibt; dieselbe Person → keine Frage (Entscheidung David 20.12.2026)
  const gespeichert = () => A.w.SoloMehr.schreibenText('pf');
  A.setze('pf-gepflegt', 'Otto Anders'); A.klick($('pf-wid-mach')); await warte(10);
  check('[kette-bild-pflege-rest] privat: anderer Bescheid von Hand für eine andere Person → Nachfrage vor dem Ersetzen, noch kein neues Schreiben, das gespeicherte bleibt', !!$('pf-ersetzen-ja') && $('pf-wid-text').hidden && /Erna Beispiel/.test(gespeichert()) && !/Otto/.test(gespeichert()), gespeichert().slice(0, 300));
  if ($('pf-ersetzen-nein')) A.klick($('pf-ersetzen-nein')); A.setze('pf-gepflegt', 'Erna Beispiel'); A.klick($('pf-wid-mach')); await warte(10);
  check('[kette-bild-pflege-rest] privat Gegenprobe: dieselbe Person → keine Nachfrage, neues Schreiben da', !$('pf-ersetzen-ja') && !$('pf-wid-text').hidden);
  check('[kette-bild-pflege-rest] privat: nach dem Leeren kein Rest im Schreiben (keine Kasse, keine Nummer, Frist aus dem neuen Datum)', !/Muster-Pflegekasse|X999999999/.test($('pf-wid-text').value) && /Widerspruch bis 05\.01\.2027/.test(A.txt('pf-frist')), [A.txt('pf-frist'), $('pf-wid-text').value.slice(0, 300)]);
  ref.schritt('privat 13b: nach dem Leeren von Hand Datum 01.12.2026', pflegeBild(A));
  check('[kette-bild-pflege-rest] zweiter Brief der Angehörigen: im Namen der gepflegten Person (nicht Ich-Form der gepflegten Person), Vollmacht-Hinweis', /Erna Beispiel/.test($('pf-wid-text').value) && /Vollmacht/.test(A.txt('pf-frist')), [$('pf-wid-text').value.slice(0, 400), A.txt('pf-frist')]);
  A.klick($('pf-wer-s')); fire(A, $('pf-wer-s'), 'change'); A.setze('pf-gepflegt', '');
  A.klick($('pf-beispiel')); await warte(20);
  ref.schritt('privat 13c: Beispiel-Gutachten', pflegeBild(A));
  check('[kette-bild-pflege] privat: Beispiel-Gutachten ergibt Pflegegrad 2 (wie im Beispiel)', /Pflegegrad 2/.test(A.txt($('pf-erg').querySelector('.big'))), A.txt('pf-erg').slice(0, 200));
  A.klick($('pf-leeren')); await warte(10);
  // 5. Frist vorbei → Überprüfung; Zugang später → Frist läuft wieder
  await einlesen(A, brief('pk-bescheid-gutachten-kette.txt', 70)); offeneStellen(A); await warte(30);
  ref.schritt('privat 14: Bescheid vor 70 Tagen (Frist vorbei)', pflegeBild(A));
  check('[kette-bild-pflege] privat: Frist vorbei → Kasten mit „Überprüfung beantragen“', !!$('pf-ue-mach') && !$('pf-zugang-box').hidden, A.txt('pf-vorbei').slice(0, 200));
  A.klick($('pf-ue-mach')); await warte(20);
  check('[kette-bild-pflege-rest] privat: Überprüfung für sich, gespeichert ist das Schreiben für Erna Beispiel → Nachfrage', !!$('pf-ersetzen-ja') && $('pf-wid-text').hidden && /Erna Beispiel/.test(gespeichert()), gespeichert().slice(0, 300));
  if ($('pf-ersetzen-ja')) A.klick($('pf-ersetzen-ja')); await warte(20);
  ref.schritt('privat 15: Überprüfungsantrag', pflegeBild(A));
  check('[kette-bild-pflege] privat: Überprüfungsantrag (§ 44 SGB X), kein „hilfsweise“', /44 SGB X/.test($('pf-wid-text').value) && !/hilfsweise/i.test($('pf-wid-text').value), $('pf-wid-text').value.slice(0, 600));
  A.klick($('pf-wid-mach')); await warte(20);
  check('[kette-bild-pflege] privat: „Trotzdem Widerspruch“ mit hilfsweise Überprüfung', /hilfsweise/i.test($('pf-wid-text').value), $('pf-wid-text').value.slice(0, 600));
  ref.schritt('privat 16: trotzdem Widerspruch', pflegeBild(A));
  A.setze('pf-zugang', isoVor(20)); await warte(20);
  A.klick($('pf-wid-mach')); await warte(20);
  ref.schritt('privat 17: Zugang vor 20 Tagen eingetragen', pflegeBild(A));
  check('[kette-bild-pflege] privat: späterer Zugang → Frist läuft, reiner Widerspruch', !/hilfsweise/i.test($('pf-wid-text').value) && /Widerspruch bis/.test(A.txt('pf-frist')), A.txt('pf-frist'));
  // Bereich 5 sauber gelesen und passend zur Punktzahl des Gutachtens (1 Punkt → 5 gewichtete Punkte, Anlage 2 zu § 15 SGB XI): keine Nachfrage;
  // Gegenprobe: dieselben Zeilen, aber im Gutachten 10 gewichtete Punkte → „Bereich 5 bitte prüfen“
  {
    const ohneUnklar = BRIEF.replace(/^4\.5\.3 .*\n/m, '').replace(/^4\.5\.12 .*\n/m, '');
    A.klick($('pf-leeren')); await einlesen(A, ohneUnklar); offeneStellen(A); await warte(20);
    ref.schritt('privat 17b: Bereich 5 gelesen, Punkte passen', pflegeBild(A));
    check('[kette-bild-pflege] Bereich 5 gelesen und passend: keine Nachfrage „Bereich 5 bitte prüfen“, Ergebnis da', !A.d.querySelector('#pf-erg .pf-m5-offen') && /das sagt das Gutachten/.test(A.txt('pf-erg')), A.txt('pf-erg').slice(0, 300));
    A.klick($('pf-leeren')); await einlesen(A, ohneUnklar.replace('Gewichtete Punkte Modul 5: 5,00', 'Gewichtete Punkte Modul 5: 10,00'));
    const d0 = A.d.querySelector('#elErg .pp-datum-ok'); if (d0) A.klick(d0);
    if ($('pf-erk-ok') && !$('pf-erk-unten').hidden) A.klick($('pf-erk-ok'));
    if ($('pf-4.13').value === '') A.setze('pf-4.13', '0', 'change');
    await warte(20);
    ref.schritt('privat 17c: Bereich 5 gelesen, Punkte passen nicht', pflegeBild(A));
    check('[kette-bild-pflege] Gegenprobe: Punkte für Bereich 5 passen nicht → „Bereich 5 bitte prüfen“ mit beiden Zahlen, kein Ergebnis', !!A.d.querySelector('#pf-erg .pf-m5-offen') && /10 gewichtete Punkte/.test(A.txt('pf-erg')) && !/das sagt das Gutachten/.test(A.txt('pf-erg')), A.txt('pf-erg').slice(0, 400));
  }
  // 6. andere Pflege-Briefe
  for (const [datei, titel] of [['pk-bescheid-ohne-gutachten.txt', 'ohne Gutachten'], ['pk-einladung-begutachtung.txt', 'Einladung zur Begutachtung'], ['pk-bescheid-mit-gutachten.txt', 'mit Gutachten (Muster 2)']]) {
    A.klick($('pf-leeren')); await einlesen(A, brief(datei, 8)); offeneStellen(A); await warte(20);
    ref.schritt('privat 18: ' + titel, pflegeBild(A));
  }
  check('[kette-bild-pflege] privat: keine Skriptfehler im ganzen Ablauf', !A.errors.length, A.errors);
  A.w.close();
}

async function mitEigen(ref, lic, rolle, eigenStufen, titel) {
  const A = H.starte('solo-start.html', rolle === 'profi' ? { lizenz: lic, crypto: T.webcrypto } : { crypto: T.webcrypto }); await warte(150);
  const { $ } = A;
  if (rolle === 'profi') {
    await bis(() => $('plCode'), 8000); $('plCode').value = lic.gueltig; A.klick($('plEinlesen'));
    await bis(() => /Test-Beratungsstelle/.test(A.txt('plStatus')), 8000); await bis(() => A.w.SoloProfi && A.w.SoloProfi.frei(), 8000);
    await bis(() => $('beratungBtn'), 8000); A.klick($('beratungBtn'));
    check(`[kette-bild-pflege] ${titel}: Profi-Lizenz aktiv`, /Test-Beratungsstelle/.test(A.txt('plStatus')), A.txt('plStatus'));
  }
  await mitEinschaetzung(A, eigenStufen, { alter: 82, ink: 1 });
  ref.schritt(titel + ' 1: eigene Einschätzung übernommen, noch ohne Gutachten', pflegeBild(A));
  check(`[kette-bild-pflege] ${titel}: eigene Einschätzung oben`, /Deine Einschätzung in SoLo/.test(A.txt('pf-eigen-oben')), A.txt('pf-eigen-oben'));
  await einlesen(A, BRIEF); offeneStellen(A); await warte(40);
  ref.schritt(titel + ' 2: Gutachten eingelesen und vollständig', pflegeBild(A));
  return A;
}

(async () => {
  const lic = await T.testLizenzen();
  const ref = H.referenz('pflege');
  await privat(ref, lic);
  // Privat mit eigener Einschätzung: Vergleich, Karten (eingebaute Abweichungen Module 1 und 4)
  {
    const A = await mitEigen(ref, lic, 'privat', EIGEN, 'privat-eigen');
    const { $ } = A;
    check('[kette-bild-pflege] privat-eigen: Vergleich zeigt 2 von 6 Bereichen niedriger', /In 2 von 6 Bereichen/.test(A.txt('pf-vgl')) && A.d.querySelectorAll('#pf-vgl tr.pv-mehr[data-m]').length === 2, A.txt('pf-vgl'));
    check('[kette-bild-pflege] privat-eigen: genau die 8 abweichenden Kriterien als Karten', karten(A).join() === ['1.3', '1.4', '4.1', '4.2', '4.3', '4.5', '4.8', '4.9'].sort().join(), karten(A));
    check('[kette-bild-pflege] privat-eigen: Satz „Bei 8 Fragen ist das Gutachten niedriger“', /Bei 8 Fragen ist das Gutachten niedriger/.test(A.txt('pf-vergleich')), A.txt('pf-vergleich'));
    A.klick($('pf-wid-mach')); await warte(20);
    ref.schritt('privat-eigen 3: Widerspruch privat', pflegeBild(A));
    check('[kette-bild-pflege] privat-eigen: kein Grund, kein Ziel-Pflegegrad im privaten Schreiben', !/Folgende Kriterien/.test($('pf-wid-text').value) && !/Pflegegrad 3/.test($('pf-wid-text').value));
    // Gutachten-Wert ändern: Karte 1.3 verschwindet, wenn das Gutachten gleich hoch ist
    A.setze('pf-1.3', '2', 'change'); await warte(20);
    ref.schritt('privat-eigen 4: 1.3 im Gutachten wie eigene Einschätzung', pflegeBild(A));
    check('[kette-bild-pflege] privat-eigen: leere automatische Karte 1.3 verschwindet', !karten(A).includes('1.3'), karten(A));
    A.w.close();
  }
  // Beratung: Begründung, Ziel-Pflegegrad, Modul-Liste, Gesamtpunkte
  {
    const A = await mitEigen(ref, lic, 'profi', EIGEN, 'profi');
    const { $ } = A;
    const zs = [...$('pf-wid-liste').querySelectorAll('textarea')];
    if (zs[0]) A.setze(zs[0], 'Sie braucht beim Umsetzen jedes Mal Hilfe.');
    A.klick($('pf-wid-mach')); await warte(20);
    ref.schritt('profi 3: Widerspruch mit Begründung', pflegeBild(A));
    const t = $('pf-wid-text').value;
    check('[kette-bild-pflege] profi: Begründung mit den Kriterien, Ziel Pflegegrad 3, Modul-Liste, Akteneinsicht', /Folgende Kriterien/.test(t) && /Pflegegrad 3/.test(t) && /Zusammengefasst nach Modulen/.test(t) && /Akteneinsicht/.test(t) && /Sie braucht beim Umsetzen jedes Mal Hilfe\./.test(t), t);
    check('[kette-bild-pflege] profi: abweichende Gesamtpunktzahl im Schreiben (38,75)', /38,75/.test(t), t);
    check('[kette-bild-pflege] profi: Info nennt die Punkte-Rechnung', /ergäbe die Punkte-Rechnung Pflegegrad 3/.test(A.txt('pf-frist')), A.txt('pf-frist'));
    // Karte abwählen: nicht mehr im Schreiben
    const mit = [...$('pf-wid-liste').querySelectorAll('.pw-mit')];
    mit.forEach((c) => { c.checked = false; });
    A.klick($('pf-wid-mach')); await warte(20);
    ref.schritt('profi 4: alle Karten abgewählt', pflegeBild(A));
    check('[kette-bild-pflege] profi: ohne gewählte Karte fristwahrend, ohne Kriterien', !/Folgende Kriterien/.test($('pf-wid-text').value) && /Noch keine Bewertung mit höherer Stufe gewählt/.test(A.txt('pf-frist')), A.txt('pf-frist'));
    mit.forEach((c) => { c.checked = true; });
    // selbst hinzufügen
    A.klick($('pf-wid-plus')); await warte(10);
    const neu = $('pf-wid-liste').lastElementChild, sel = neu.querySelectorAll('select');
    A.setze(sel[0], '6.1', 'change'); A.setze(sel[1], '3', 'change');
    A.klick($('pf-wid-mach')); await warte(20);
    ref.schritt('profi 5: eigene Karte 6.1 hinzugefügt', pflegeBild(A));
    check('[kette-bild-pflege] profi: selbst hinzugefügte Bewertung 6.1 im Schreiben', /6\.1/.test($('pf-wid-text').value), $('pf-wid-text').value.slice(0, 800));
    A.klick($('pf-art-h')); fire(A, $('pf-art-h'), 'change'); A.klick($('pf-wid-mach')); await warte(20);
    ref.schritt('profi 6: Höherstufung mit Begründung', pflegeBild(A));
    check('[kette-bild-pflege] profi: Höherstufung mit Punkten, ohne Frist', /Höherstufung/.test($('pf-wid-text').value) && /Keine Frist/.test(A.txt('pf-frist')), $('pf-wid-text').value.slice(0, 400));
    A.w.close();
  }
  // Von Bereich 2 und 3 zählt nur der höhere (§ 15 Abs. 3 SGB XI): eigene Einschätzung zählt Bereich 3, das Gutachten Bereich 2
  {
    const M3 = Object.assign({}, GLEICH); P.KRITERIEN.filter((k) => k.m === 3).forEach((k) => { M3[k.id] = 3; });
    const A = await mitEigen(ref, lic, 'privat', M3, 'privat-m3');
    const zeile = (m) => [...A.d.querySelectorAll(`#pf-vgl tr[data-m="${m}"] td`)].map((x) => A.txt(x));
    const summe = [...A.d.querySelectorAll('#pf-vgl tr.pv-summe td')].map((x) => A.txt(x));
    gleich('privat-m3: Bereich 2 (eigen zählt nicht, Gutachten 7,5, kein eigener Unterschied)', zeile(2).slice(1), ['zählt nicht', '7,5', '–']);
    gleich('privat-m3: Bereich 3 (eigen 15, Gutachten zählt nicht, Unterschied zum gemeinsamen Wert +7,5; Prüfrunde 8 F4)', zeile(3).slice(1), ['15', 'zählt nicht', '+7,5']);
    const zahl = (t) => (t === 'zählt nicht' ? 0 : +t.replace('−', '-').replace('+', '').replace(',', '.'));
    const sp = (i) => [1, 2, 3, 4, 5, 6].reduce((a, m) => a + zahl(zeile(m)[i]), 0);
    const r2 = (x) => Math.round(x * 100) / 100;
    check('[kette-bild-pflege] privat-m3: „Zusammen“ = Summe der zählenden Bereiche (eigen und Gutachten), Unterschied = Differenz', r2(sp(1)) === zahl(summe[0]) && r2(sp(2)) === zahl(summe[1]) && r2(zahl(summe[0]) - zahl(summe[1])) === zahl(summe[2]) && summe[1] === '45', [sp(1), sp(2), summe]);
    check('[kette-bild-pflege] privat-m3: genau Bereich 3 fett markiert, Satz „In 1 von 6 Bereichen“', A.d.querySelectorAll('#pf-vgl tr.pv-mehr[data-m]').length === 1 && !!A.d.querySelector('#pf-vgl tr.pv-mehr[data-m="3"]') && /In 1 von 6 Bereichen/.test(A.txt('pf-vgl')), A.txt('pf-vgl'));
    A.w.close();
  }
  // Gegenprobe: eigene Einschätzung = Gutachten → keine Abweichung, kein erfundener Grund
  {
    const A = await mitEigen(ref, lic, 'profi', GLEICH, 'gegenprobe');
    const { $ } = A;
    check('[kette-bild-pflege] gegenprobe: keine Karte, kein Bereich niedriger', karten(A).length === 0 && /In keinem Bereich/.test(A.txt('pf-vgl')), [karten(A), A.txt('pf-vgl')]);
    A.klick($('pf-wid-mach')); await warte(20);
    ref.schritt('gegenprobe 3: Widerspruch ohne Abweichung', pflegeBild(A));
    check('[kette-bild-pflege] gegenprobe: Schreiben ohne Kriterien, ohne Ziel-Pflegegrad, fristwahrend', !/Folgende Kriterien/.test($('pf-wid-text').value) && !/Pflegegrad 3/.test($('pf-wid-text').value) && /Die Begründung reiche ich nach/.test($('pf-wid-text').value), $('pf-wid-text').value);
    A.w.close();
  }
  ref.pruefe(check);
  ende();
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
