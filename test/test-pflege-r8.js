// [pf-r8] Prüfrunde 8, Teil Pflege (19.12.2026): neun Fehlerarten in der Gutachten-Prüfung, je mit eingebautem Fehler und Gegenprobe ohne Fehler.
// 1 Spannen in Bereich 5 · 2 eigene Antworten sind kein Gutachten (Höherstufung) · 3 Schreiben ohne Gutachten-Werte · 4 Module 2/3 als ein Wert ·
// 5 Rest des vorigen Briefs · 6 eine Frist, nicht zwei · 7 Kinder bis 18 Monate (4.K) und Sonderregel Pflegegrad 5 · 8 Kästchen zwischen Stufen-Wörtern ·
// 9 mehrdeutiger Pflegegrad im Text. Aufruf: UMFANG=start node scripts/build.js && node test/test-pflege-r8.js
'use strict';
const fs = require('fs'), path = require('path');
const K = require('./kette-hilfe.js'), T = require('./profi-testlizenz.js');
const P = require('../erweiterungen/pflege.js'), F = require('../erweiterungen/pflege-fragen.js'), I = require('../erweiterungen/pflege-import.js');
const { ck, ende } = K.pruefer('pf-r8');
const ROH = fs.readFileSync(path.join(__dirname, 'erweiterungen/muster/feste/pk-bescheid-gutachten-kette.txt'), 'utf8').replace('oder über Sonde', 'oder über Sonde entfällt');
const brieftext = (d) => ROH.replace(/\{BRIEFDATUM\}/g, d);
const txt = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : '');
const Z = (o) => Object.assign(Object.fromEntries(P.KRITERIEN.map((k) => [k.id, 0])), o);
const EIG = (o) => Object.assign({ stufen: Z(), m5: {}, inkontinenz: {}, alterJahre: '80', alterMonate: '' }, o);

async function app(profi, mem) {
  let html = K.roh('start'), lic;
  if (profi) { lic = await T.testLizenzen(); html = lic.html(html); }
  const t0 = new Date('2026-12-19T12:00:00Z').getTime();
  html = '<script>(function(){var D=window.Date;function N(){var a=[].slice.call(arguments);if(!(this instanceof N))return new D(' + t0 + ').toString();return a.length?new (Function.prototype.bind.apply(D,[null].concat(a)))():new D(' + t0 + ');}N.prototype=D.prototype;N.now=function(){return ' + t0 + '};N.UTC=D.UTC;N.parse=D.parse;window.Date=N;})()</script>' + html;
  const s = K.seite(Object.assign({ 'lotse.ack': '1' }, mem), { html }); await K.warte(200);
  if (profi) { K.nav(s, 'einst'); await K.warte(30); s.$('plCode').value = lic.gueltig; s.$('plEinlesen').click(); await K.bis(() => s.w.SoloProfi.frei(), 4000); s.w.__solo.beratung(true); K.nav(s, 'start'); await K.warte(30); }
  s.$('goBriefe') ? s.$('goBriefe').click() : s.$('goBrief').click(); await K.warte(30); s.$('brief-pk').click(); await K.warte(60);
  return s;
}
async function brief(s, t) {
  if (s.$('elPasteBox').hidden) s.$('elPaste').click();
  s.$('elText').value = t; s.$('elLesen').click();
  await K.bis(() => s.$('elJa') && !s.$('elJa').closest('[hidden]'), 3000); s.$('elJa').click(); await K.warte(120);
}
function bestaetigen(s) {
  const ok = s.d.querySelector('#elErg .pp-datum-ok'); if (ok) ok.click();
  if (s.$('pf-erk-ok')) s.$('pf-erk-ok').click(); if (s.$('pf-m5-ok')) s.$('pf-m5-ok').click();
}
const fuell = (s, st) => { for (const k of P.KRITERIEN) s.$('pf-' + k.id).value = String(st[k.id] || 0); K.fire(s, s.$('pf-form2'), 'input'); };
let frageOk = false; const unerwartet = []; // Nachfrage vor dem Ersetzen (Teil 12): sonst nur dort, wo ein Brief einer anderen Person kommt
const schreiben = (s) => { s.$('pf-wid-mach').click(); if (s.$('pf-ersetzen-ja')) { if (!frageOk) unerwartet.push(new Error().stack.split('\n')[2].trim()); s.$('pf-ersetzen-ja').click(); } return s.$('pf-wid-text').value; };
const eigene = (s, e) => s.w.PruefpaketPflege.eigene(e);
const haken = (s, id) => { s.$(id).checked = true; K.fire(s, s.$(id), 'change'); };

// ---- 1: jede Antwort in Bereich 5 gegen jede passende und eine zu niedrige Häufigkeit ----
async function spannen(s) {
  ck('1: jede Antwortliste hat zu jeder Antwort eine Spanne', ['5.1', '5.12', '5.13'].every((id) => F.m5Antworten(id).every((a) => { const x = F.m5Spanne(id, a.wert); return x && x.ab && x.text; })) && F.m5Spanne('5.1', { tag: 17 }) === null);
  const FAELLE = [ // [Kriterium, Antwort, passende Angaben im Gutachten, zu niedrige Angabe]
    ['5.1', 0, [{ monat: 1 }, { monat: 3 }], {}], ['5.1', 1, [{ woche: 1 }, { monat: 4 }, { woche: 3 }], { monat: 1 }], ['5.1', 2, [{ tag: 1 }, { woche: 7 }], { woche: 2 }],
    ['5.1', 3, [{ tag: 2 }, { tag: 3 }], { tag: 1 }], ['5.8', 4, [{ tag: 4 }, { tag: 8 }], { tag: 3 }], ['5.13', 0, [{ monat: 1 }], {}], ['5.14', 1, [{ monat: 2 }, { monat: 3 }], { monat: 1 }],
    ['5.14', 2, [{ woche: 1 }, { monat: 4 }], { monat: 2 }], ['5.15', 3, [{ woche: 2 }, { woche: 5 }], { woche: 1 }], ['5.12', 0, [{ woche: 1 }, { woche: 3 }], {}]];
  let falsch = [], verpasst = [], zahl = [];
  for (const [id, i, gut, wenig] of FAELLE) {
    const antwort = F.m5Antworten(id)[i];
    eigene(s, EIG({ m5: { [id]: antwort.wert } })); fuell(s, Z());
    const setz = (v) => { for (const x of ['tag', 'woche', 'monat']) if (s.$(`pf-${id}-${x}`)) s.$(`pf-${id}-${x}`).value = v[x] || ''; K.fire(s, s.$('pf-form2'), 'input'); };
    const karte = () => s.$('pf-wid-liste').querySelector(`[data-id="${id}"]`);
    for (const v of gut) { setz(v); if (karte() || !/Bei keiner Frage/.test(txt(s.$('pf-ab-info'))) || /In [1-6] von 6/.test(txt(s.$('pf-vgl')))) falsch.push([id, antwort.text, v]); }
    setz(wenig); if (!karte()) verpasst.push([id, antwort.text, wenig]); else if (!karte().dataset.soll || karte().dataset.soll.toLowerCase() !== antwort.text.toLowerCase()) zahl.push(karte().dataset.soll);
    setz({});
  }
  ck('1: passende Häufigkeit im Gutachten ist keine Abweichung (Karte, Satz, Tabelle)', !falsch.length, falsch);
  ck('1 (eingebauter Fehler): zu niedrige Häufigkeit wird gefunden', !verpasst.length, verpasst);
  ck('1: genannt wird die gegebene Antwort, keine erfundene genaue Zahl', !zahl.length, zahl);
}
// ---- 4: Module 2 und 3 ----
async function modul23(s, profi) {
  eigene(s, EIG({ stufen: Z({ '2.1': 3, '2.2': 3, '3.1': 2 }) })); fuell(s, Z({ '2.1': 3, '3.1': 2 }));
  ck('4: gemeinsamer Wert gleich → keine Abweichung in der Tabelle', /In keinem Bereich/.test(txt(s.$('pf-vgl'))) && !s.$('pf-vgl').querySelector('tr.pv-mehr'), txt(s.$('pf-vgl')).slice(0, 400));
  if (profi) ck('4: Schreiben ohne erfundene Modul-Abweichung', !/Modul 2|Modul 3|Module 2/.test(schreiben(s)));
  eigene(s, EIG({ stufen: Z({ '2.1': 3, '2.2': 3, '2.3': 3, '2.4': 3, '3.1': 3, '3.2': 3 }) })); fuell(s, Z({ '2.1': 3, '2.2': 3, '2.3': 3, '2.4': 3, '3.1': 2 }));
  ck('4 (eingebauter Fehler): Unterschied zum gemeinsamen Wert +3,75, nicht +15', /\+3,75/.test(txt(s.$('pf-vgl'))) && !/\+15|\+7,5/.test(txt(s.$('pf-vgl'))), txt(s.$('pf-vgl')).slice(0, 400));
  if (profi) { const w = schreiben(s); ck('4: Schreiben nennt 11,25 / 15 für Module 2 und 3', /Module 2 und 3 \([^)]*\): 11,25 \/ 15/.test(w) && !/: 0 \/ 15/.test(w), w.slice(400, 1500)); }
}
// ---- 2 und 3: Höherstufung und Schreiben ohne Gutachten ----
async function ohneGutachten(profi) {
  const s = await app(profi), g = EIG({ stufen: Z({ '1.3': 2, '1.5': 3, '4.3': 3, '4.4': 3, '4.8': 1 }), m5: { '5.1': { tag: 3 } }, pgBescheid: 1, recht27: false });
  s.w.PruefpaketPflege.setze(g, 'hoeher'); await K.warte(30);
  const erg = txt(s.$('pf-erg')), n = profi ? 'Profi' : 'privat';
  ck(`2 ${n}: eigene Antworten nie als „das sagt das Gutachten“, kein „Rechenfehler“`, !/das sagt das Gutachten|Rechenfehler|Im Bescheid steht/.test(erg) && P.KRITERIEN.every((k) => s.$('pf-' + k.id).value === ''), erg.slice(0, 300));
  const karten = [...s.$('pf-wid-liste').children];
  ck(`2 ${n}: eigene Antworten mit Hilfebedarf als Karten, ohne Haken, letzter Stand „nicht eingetragen“`, karten.length === 6 && karten.every((z) => !z.querySelector('.pw-mit').checked && /nicht eingetragen/.test(txt(z.querySelector('.pw-ist')))) && !!s.$('pf-hoch-ohne'), karten.map(txt).slice(0, 2));
  let w = schreiben(s);
  ck(`2 ${n}: ohne Auswahl keine leere Liste „Folgendes hat sich verändert“`, /Antrag auf Höherstufung/.test(w) && !/Folgendes hat sich verändert/.test(w), w.slice(0, 800));
  karten[0].querySelector('.pw-mit').checked = true; karten[5].querySelector('.pw-mit').checked = true;
  if (profi) { w = schreiben(s); ck('2 Profi: gewählte Veränderung ohne erfundenen früheren Wert, Pflegegrad aus dem Check', /derzeit ist Pflegegrad 1 festgestellt/.test(w) && /1\.3 Umsetzen: heute „überwiegend unselbständig“/.test(w) && /heute 2- bis 3-mal am Tag/.test(w) && !/bei der letzten Begutachtung/.test(w), w.slice(200, 1200)); }
  else { s.$('pf-ber-mach').click(); const l = s.$('pf-ber-text').value; ck('2 privat: Liste für die Beratung nennt den früheren Wert „nicht eingetragen“', /1\.3 Umsetzen: bei der letzten Begutachtung nicht eingetragen, heute/.test(l) && !/Noch keine Bewertung ausgewählt/.test(l), l.slice(0, 600)); }
  // Gegenprobe: danach das letzte Gutachten eintragen → Vergleich mit echten Werten, Karten mit Haken
  fuell(s, Z({ '1.3': 1, '1.5': 3, '4.3': 3, '4.4': 3, '4.8': 1 })); await K.warte(20);
  ck(`2 ${n} Gegenprobe: mit Gutachten nur echte Abweichungen`, [...s.$('pf-wid-liste').children].map((z) => z.dataset.id).sort().join() === '1.3,5.1' && !s.$('pf-hoch-ohne'), [...s.$('pf-wid-liste').children].map((z) => z.dataset.id));
  // 3: Widerspruch, Formular leer, eine Bewertung von Hand
  s.$('pf-leeren').click(); eigene(s, null); K.tippe(s, 'pf-datum', '2026-12-10'); s.$('pf-wid-plus').click();
  const z = s.$('pf-wid-liste').lastElementChild, [k, so] = z.querySelectorAll('select'); k.value = '1.4'; K.fire(s, k, 'change'); so.value = '3'; K.fire(s, so, 'change'); z.querySelector('textarea').value = 'Geht nur gestützt.';
  if (profi) {
    w = schreiben(s); ck('3: Widerspruch ohne Gutachten-Werte erfindet weder Bewertung noch Pflegegrad, eigener Text bleibt', !/im Gutachten „|Pflegegrad 0|kein Pflegegrad/.test(w) && /1\.4 [^:]*: tatsächlich „unselbständig“\. Geht nur gestützt\./.test(w), w.slice(300, 1000));
    haken(s, 'pf-art-h'); w = schreiben(s); ck('3: Höherstufung ohne Gutachten-Werte ebenso', !/bei der letzten Begutachtung „/.test(w) && /heute „unselbständig“/.test(w), w.slice(200, 900));
    K.tippe(s, 'pf-pgb', '0'); haken(s, 'pf-art-w'); w = schreiben(s); ck('3: „kein Pflegegrad“ statt „Pflegegrad 0“', /Festgestellt wurde kein Pflegegrad\./.test(w), w.slice(300, 600));
  }
  ck(`2/3 ${n}: keine Skriptfehler`, !s.errors.length, s.errors.slice(0, 2)); s.w.close();
}
// ---- Nachprüfung #402, Fund 1: Karte mit eigenem Text, Gutachten danach ergänzt ----
async function veralteteKarte() {
  const s = await app(true); eigene(s, EIG({ m5: { '5.1': { tag: 3 } }, inkontinenz: { harn: true } })); fuell(s, Z()); K.tippe(s, 'pf-datum', '2026-12-10');
  const karte = (id) => s.$('pf-wid-liste').querySelector(`[data-id="${id}"]`);
  karte('5.1').querySelector('textarea').value = 'Morgens und abends Tabletten.';
  ck('1b: vorher „keine Hilfe“ im Schreiben', /im Gutachten keine Hilfe, tatsächlich 2- bis 3-mal am Tag/.test(schreiben(s)));
  s.$('pf-5.1-tag').value = '2'; K.fire(s, s.$('pf-form2'), 'input');
  ck('1b: Gutachten ergänzt → Text bleibt auf der Seite mit aktuellem Wert, nicht mehr im Schreiben', !!karte('5.1') && /2-mal am Tag/.test(txt(karte('5.1').querySelector('.pw-ist'))) && !/5\.1 |Tabletten/.test(schreiben(s)), schreiben(s).slice(300, 900));
  // eigene Einschätzung korrigiert: Karten und Schreiben folgen (zweite Nachprüfung, Fund 4)
  eigene(s, EIG({ stufen: Z({ '1.3': 3, '1.5': 3 }), m5: { '5.1': { tag: 3 } } })); for (const id of ['1.3', '1.5']) karte(id).querySelector('textarea').value = 'Text ' + id;
  eigene(s, EIG({ stufen: Z({ '1.3': 1 }), m5: { '5.1': { tag: 3 } } }));
  { const w = schreiben(s); ck('1c: geänderte eigene Antwort im Schreiben, weggefallene nicht mehr, Text bleibt auf der Seite', /1\.3 Umsetzen: im Gutachten „selbständig“, tatsächlich „überwiegend selbständig“\. Text 1\.3/.test(w) && !/Text 1\.5/.test(w) && !!karte('1.5'), w.slice(300, 1000)); }
  s.$('pf-5.1-tag').value = '1'; K.fire(s, s.$('pf-form2'), 'input');
  ck('1b: wieder niedriger → aktueller Wert im Schreiben', /im Gutachten 1-mal am Tag, tatsächlich 2- bis 3-mal am Tag\. Morgens/.test(schreiben(s)), schreiben(s).slice(300, 900));
  for (const k of P.KRITERIEN) s.$('pf-' + k.id).value = ''; s.$('pf-5.1-tag').value = ''; haken(s, 'pf-art-h'); haken(s, 'pf-art-w');
  ck('1b: Gutachten ganz leer → nie „im Gutachten nicht eingetragen“ oder „keine Hilfe“', !/im Gutachten (nicht eingetragen|keine Hilfe)/.test(schreiben(s)), schreiben(s).slice(300, 900));
  s.w.close();
}
// ---- 5 und 6: zweiter Brief, Datum ----
const ABLEHNUNG = 'AOK Testland Pflegekasse\nVersichertennummer Z111111111\nDatum 15.12.2026\n\nBescheid: Ablehnung von Leistungen der Pflegeversicherung\nSehr geehrte Damen und Herren,\nIhren Antrag auf Leistungen der Pflegeversicherung lehnen wir ab. Eine Pflegebedürftigkeit liegt nach dem Gutachten des Medizinischen Dienstes nicht vor.\nRechtsbehelfsbelehrung\nGegen diesen Bescheid können Sie innerhalb eines Monats Widerspruch erheben.';
async function zweiterBrief(profi) {
  const s = await app(profi), n = profi ? 'Profi' : 'privat';
  eigene(s, EIG({ stufen: Z({ '1.3': 3, '1.5': 3, '4.3': 3, '4.4': 3, '6.1': 3 }) }));
  await brief(s, brieftext('10.12.2026')); bestaetigen(s); schreiben(s); if (!profi) s.$('pf-ber-mach').click();
  ck(`5 ${n}: erster Brief gelesen (Pflegegrad 2, Schreiben da)`, s.$('pf-pgb').value === '2' && !s.$('pf-wid-text').hidden && s.$('pf-wid-liste').children.length > 0, [s.$('pf-pgb').value, s.$('pf-wid-liste').children.length]);
  s.$('pf-wid-liste').querySelector('textarea').value = 'Text zum ersten Bescheid';
  // derselbe Brief noch einmal (neues Foto): eigener Text bleibt
  await brief(s, brieftext('10.12.2026'));
  ck(`5 ${n} Gegenprobe: derselbe Brief noch einmal → eigener Text bleibt, altes Schreiben ist weg`, [...s.$('pf-wid-liste').querySelectorAll('textarea')].some((t) => t.value === 'Text zum ersten Bescheid') && s.$('pf-wid-text').hidden && s.$('pf-ber').hidden);
  bestaetigen(s); schreiben(s);
  await brief(s, ABLEHNUNG);
  ck(`5 ${n}: Bescheid einer anderen Kasse ohne Pflegegrad → Pflegegrad, Schreiben, Frist, Liste und Karten des ersten weg`, s.$('pf-pgb').value === '' && s.$('pf-wid-text').hidden && s.$('pf-wid-text').value === '' && txt(s.$('pf-frist')) === '' && s.$('pf-ber').hidden && s.$('pf-datum').value === '2026-12-15' && !/X999999999/.test(s.$('pf-vnr').value), [s.$('pf-pgb').value, s.$('pf-datum').value, s.$('pf-vnr').value, txt(s.$('pf-frist'))]);
  const karte1 = () => [...s.$('pf-wid-liste').children].find((z) => z.querySelector('textarea').value === 'Text zum ersten Bescheid');
  ck(`5 ${n}: eigener Text bleibt, aber ohne Haken und mit Hinweis; nicht im neuen Schreiben`, !!karte1() && !karte1().querySelector('.pw-mit').checked && /anderen Fall/.test(txt(s.$('pf-gegen'))) && (bestaetigen(s), !/Text zum ersten Bescheid/.test(schreiben(s))), [!!karte1(), txt(s.$('pf-gegen')).slice(0, 200)]);
  // gleiche Versichertennummer, anderes Datum, Kasse anders geschrieben: gleicher Fall, Text und Haken bleiben
  karte1().querySelector('.pw-mit').checked = true;
  // anderer Fall ohne die Seite mit der Belehrung: Nummer reicht
  s.$('pf-pgb').value = '2';
  await brief(s, brieftext('20.12.2026').replace('X999999999', 'Y987654321').replace(/Rechtsbehelfsbelehrung[\s\S]*?einzulegen\./, '').replace(/☒ Pflegegrad 2/g, '').replace(/Pflegegrad 2/g, 'Leistungen'));
  ck(`5 ${n}: andere Nummer ohne Belehrung → Pflegegrad weg, Text ohne Haken`, s.$('pf-pgb').value !== '2' && !!karte1() && !karte1().querySelector('.pw-mit').checked, [s.$('pf-pgb').value, s.$('pf-vnr').value]);
  await brief(s, ABLEHNUNG); karte1().querySelector('.pw-mit').checked = true;
  await brief(s, ABLEHNUNG.replace('15.12.2026', '17.12.2026').replace('AOK Testland Pflegekasse', 'AOK Testland'));
  ck(`5 ${n} Gegenprobe: gleiche Nummer, Kasse anders gelesen → Text und Haken bleiben`, !!karte1() && karte1().querySelector('.pw-mit').checked);
  s.w.close();
  if (profi) return;
  const a = await app(false); await brief(a, brieftext('10.12.2026')); bestaetigen(a);
  const oben = () => txt(a.d.querySelector('#elErg .frist-wann'));
  ck('6: Frist oben nach dem Briefdatum', /14\.01\.2027/.test(oben()), oben());
  K.tippe(a, 'pf-datum', '2026-12-01'); schreiben(a);
  ck('6: Datum unten geändert → oben dieselbe Frist', /05\.01\.2027/.test(oben()) && /05\.01\.2027/.test(txt(a.$('pf-frist'))), [oben(), txt(a.$('pf-frist'))]);
  [...a.d.querySelectorAll('#elErg button')].find((b) => /merken/i.test(b.textContent)).click(); await K.warte(60);
  ck('6: „Frist merken“ speichert das geänderte Datum', /2026-12-01/.test(a.mem['lotse.fristliste'] || '') && !/2026-12-10/.test(a.mem['lotse.fristliste'] || ''), a.mem['lotse.fristliste']);
  haken(a, 'pf-art-h'); K.tippe(a, 'pf-datum', '2026-05-01');
  ck('6 Gegenprobe: bei Höherstufung ist das Datum die letzte Begutachtung, die Frist oben bleibt', /05\.01\.2027/.test(oben()), oben());
  ck('5/6: keine Skriptfehler', !a.errors.length, a.errors.slice(0, 2)); a.w.close();
}
// ---- 7: Kinder bis 18 Monate und Sonderregel ----
async function kinder(s) {
  const setz = (alter, monate) => { s.$('pf-alter').value = alter; s.$('pf-monate').value = monate; K.fire(s, s.$('pf-form'), 'input'); };
  eigene(s, null); fuell(s, Z({ '3.2': 3 })); setz('0', '10');
  ck('7: Kind 10 Monate ohne Angabe zu 4.K → Frage statt Ergebnis', !s.$('pf-4K-box').hidden && !!s.d.querySelector('.pf-4K-offen') && !/das sagt das Gutachten/.test(txt(s.$('pf-erg'))), txt(s.$('pf-erg')).slice(0, 200));
  K.tippe(s, 'pf-4K', 'ja'); ck('7: 4.K „ja“ → 41,25 Punkte, Pflegegrad 3', /Pflegegrad 3 · 41,25/.test(txt(s.$('pf-erg'))), txt(s.$('pf-erg')).slice(0, 200));
  K.tippe(s, 'pf-4K', 'nein'); ck('7 Gegenprobe: 4.K „nein“ → 11,25 Punkte', /11,25 von 100/.test(txt(s.$('pf-erg'))), txt(s.$('pf-erg')).slice(0, 200));
  eigene(s, { stufen: Object.fromEntries(P.KRITERIEN.filter((k) => k.m === 3).map((k) => [k.id, k.id === '3.2' ? 3 : 0])), m5: {}, inkontinenz: {}, k4K: true, alterJahre: '0', alterMonate: '10' });
  ck('7 (eingebauter Fehler): Gutachten „nein“, eigene Angabe „ja“ → Karte 4.K', !!s.$('pf-wid-liste').querySelector('[data-id="4.K"]'));
  K.tippe(s, 'pf-4K', 'ja'); ck('7 Gegenprobe: beide „ja“ → keine Abweichung', !s.$('pf-wid-liste').querySelector('[data-id="4.K"]') && /In keinem Bereich/.test(txt(s.$('pf-vgl'))), txt(s.$('pf-vgl')).slice(0, 300));
  eigene(s, null); setz('50', ''); ck('7: Erwachsene → keine Frage nach 4.K', s.$('pf-4K-box').hidden && !s.d.querySelector('.pf-4K-offen'));
  K.tippe(s, 'pf-pgb', '5'); ck('7: Bescheid Pflegegrad 5 mit wenig Punkten → Hinweis auf die Sonderregel', !!s.d.querySelector('.pf-bk-hinweis'));
  s.$('pf-bk').checked = true; K.fire(s, s.$('pf-bk'), 'change'); ck('7: besondere Bedarfskonstellation angekreuzt → Pflegegrad 5, passt zum Bescheid', /Pflegegrad 5 ·/.test(txt(s.$('pf-erg'))) && /Das passt zum Pflegegrad/.test(txt(s.$('pf-erg'))) && !s.d.querySelector('.pf-bk-hinweis'), txt(s.$('pf-erg')).slice(0, 300));
  s.$('pf-leeren').click(); ck('7: „Alles leeren“ nimmt 4.K und den Haken mit', s.$('pf-4K').value === '' && !s.$('pf-bk').checked);
}
// ---- 8 und 9: Einlesen ----
function einlesen() {
  const ZEICHEN = { kasten: ['☐ ', '☒ '], klammer: ['[ ] ', '[x] '], rund: ['( ) ', '(x) '], buchstabe: ['O ', 'X '] };
  for (const [art, [leer, an]] of Object.entries(ZEICHEN)) {
    const falsch = [];
    for (const k of P.KRITERIEN.filter((x) => x.s !== 'sonde')) for (let i = 0; i < 4; i++) for (const trenn of ['   ', '\n']) {
      const t = `4.${k.id} ${k.name}${trenn}${P.SKALA[k.s].stufen.map((x, j) => (j === i ? an : leer) + x).join(trenn)}\n`;
      const g = I.lies(t, P).stufen[k.id]; if (g !== i && g != null) falsch.push([k.id, i, g]); else if (g == null && art === 'kasten' && trenn !== '\n') falsch.push([k.id, i, 'nicht gelesen']);
    }
    ck(`8: Kästchen vor den Stufen-Wörtern (${art}): nie eine falsche Stufe`, !falsch.length, falsch.slice(0, 5));
  }
  const st = (t) => I.lies('1.1 Positionswechsel im Bett ' + t, P).stufen['1.1'];
  ck('8: kein oder zwei Kreuze, alle Stufen ohne Kreuz, verneinte Stufe → nicht gelesen', ['☐ selbständig ☐ überwiegend selbständig ☐ überwiegend unselbständig ☐ unselbständig', '☒ selbständig ☒ überwiegend selbständig ☐ überwiegend unselbständig ☐ unselbständig', 'selbständig überwiegend selbständig überwiegend unselbständig unselbständig', 'nicht selbständig möglich'].every((t) => st(t) === undefined));
  ck('8: „nicht täglich, selten“ ist nicht „täglich“', I.lies('3.2 Nächtliche Unruhe nicht täglich, selten', P).stufen['3.2'] === 1);
  ck('8 Gegenprobe: einzelne Stufe wird weiter gelesen', P.SKALA.sel.stufen.every((x, i) => st(x) === i) && st('überw. unselbständig') === 2);
  const pg = (t) => I.lies(t, P);
  for (const [t, unklar] of [['Höherstufung in Pflegegrad 3 beantragt. Wir bewilligen Pflegegrad 2.', '2,3'], ['Die Voraussetzungen für den Pflegegrad 1 sind nicht erfüllt.', '1'], ['Pflegegrad 2 auf 3 erhöht.', '2,3'], ['Der Bescheid über Pflegegrad 3 wird aufgehoben, jetzt Pflegegrad 2.', '2,3'], ['Es liegt kein Pflegegrad 2 vor.', '2'],
    ...['Ihren Antrag auf Einstufung in Pflegegrad 3 lehnen wir ab.', 'Die Zuerkennung von Pflegegrad 3 müssen wir leider ablehnen.', 'Leistungen nach Pflegegrad 3 lehnen wir ab.', 'Pflegegrad 3 können wir nicht gewähren.', 'Der Pflegegrad 3 kann nicht anerkannt werden.', 'Ein Anspruch nach Pflegegrad 3 besteht nicht.', 'Für den Pflegegrad 3 sind mindestens 47,5 Punkte erforderlich. Sie erreichen 10,00 Punkte.', 'Pflegegrad 3 gibt es ab 47,5 Punkten.', 'Wir lehnen Ihren Antrag ab. Beantragt: Pflegegrad 3', 'Pflegegrad 3 ab dem 1. Januar 2027 lehnen wir ab.', 'Ihren Antrag lehnen wir ab. Pflegegrad 3 erhalten Personen mit 47,5 bis unter 70 Punkten. Bei Ihnen wurden 10 Punkte ermittelt.', 'Bisher haben Sie Leistungen nach Pflegegrad 3 erhalten. Nach der erneuten Begutachtung liegt keine Pflegebedürftigkeit mehr vor.', 'Mit Bescheid vom 01.02.2025 wurde Pflegegrad 3 festgestellt. Diesen Bescheid heben wir auf.', 'Ihr bisheriger Pflegegrad 3 entfällt.', 'Sie waren bisher in Pflegegrad 3 eingestuft. Künftig besteht kein Anspruch.', 'Sie wünschen die Einstufung in Pflegegrad 3. Dem können wir nicht entsprechen.', 'Um Pflegegrad 3 zu erhalten, müssen 47,5 Punkte erreicht werden.'].map((x) => [x, '3'])]) {
    const r = pg(t); ck(`9: „${t}“ → leer und nachfragen`, r.pgBescheid === null && r.pgUnklar.join() === unklar, [r.pgBescheid, r.pgUnklar]); }
  ck('9 Gegenprobe: eindeutiger oder angekreuzter Pflegegrad wird gelesen', pg('Wir bewilligen Ihnen Pflegegrad 2. Ergebnis: Pflegegrad 2').pgBescheid === 2 && pg('☐ Pflegegrad 1 ☒ Pflegegrad 3 ☐ Pflegegrad 4').pgBescheid === 3 && pg('Kein Grad genannt').pgUnklar.length === 0);
  ck('9 Gegenprobe: Kästchen hinter dem Wort', pg('Pflegegrad 1 ☐ Pflegegrad 2 ☒ Pflegegrad 3 ☐').pgBescheid === 2 && pg('Pflegegrad 1 [ ] Pflegegrad 2 [x] Pflegegrad 3 [ ]').pgBescheid === 2 && pg('[ ] Pflegegrad 1 [x] Pflegegrad 2 [ ] Pflegegrad 3').pgBescheid === 2);
  { const l = ['Sie erfüllen die Voraussetzungen des Pflegegrades 3.', 'Die Voraussetzungen für den Pflegegrad 3 sind erfüllt.', 'Es bleibt bei Pflegegrad 3, die Höherstufung wird abgelehnt.', 'Ab dem 1. Januar 2027 erhalten Sie Leistungen nach Pflegegrad 3.', 'Festgestellter Pflegegrad: 3', 'Sie haben Pflegegrad 3. Das Pflegegeld wird nicht rückwirkend gezahlt.'].filter((x) => pg(x).pgBescheid !== 3); ck('9 Gegenprobe: übliche Bescheid-Sätze werden gelesen', !l.length, l); }
  ck('8 Gegenprobe: Freitext nach der Bewertung, einzelnes Kreuz', st('überwiegend selbständig. Dreht sich selbständig, braucht Hilfe') === 1 && st('☒ überwiegend unselbständig') === 2 && st('☐ überwiegend unselbständig') === undefined);
}
async function mehrdeutig() {
  const s = await app(true); await brief(s, brieftext('10.12.2026').replace('nach dem Gutachten', 'Sie haben die Höherstufung in Pflegegrad 3 beantragt. Nach dem Gutachten'));
  // Das Muster kreuzt Pflegegrad 2 an: gelesen wird der angekreuzte, nie der beantragte
  ck('9 Kette: beantragter Pflegegrad 3 wird nie als festgestellt übernommen', s.$('pf-pgb').value !== '3', s.$('pf-pgb').value);
  const ohne = brieftext('10.12.2026').replace(/☒ Pflegegrad 2/g, 'Pflegegrad 2').replace('nach dem Gutachten', 'Sie haben die Höherstufung in Pflegegrad 3 beantragt. Nach dem Gutachten');
  await brief(s, ohne); ck('9 Kette: mehrere Grade ohne Kreuz → Feld leer und Hinweis', s.$('pf-pgb').value === '' && /nicht eindeutig/.test(txt(s.$('pf-gegen'))), [s.$('pf-pgb').value, txt(s.$('pf-gegen')).slice(0, 300)]);
  s.w.close();
}
// ---- Weitere Runde 8: Höherstufung überschreibt den gespeicherten Widerspruch nicht; neuer Bescheid stellt „Widerspruch“ ein ----
async function gespeichert() {
  const s = await app(true); eigene(s, EIG({ stufen: Z({ '1.3': 3, '4.4': 3 }) })); await brief(s, brieftext('10.12.2026')); bestaetigen(s);
  s.$('pf-wid-liste').querySelector('textarea').value = 'Eigener Alltagstext.'; schreiben(s); await K.warte(450);
  const liste = () => JSON.parse(s.mem['lotse.schreiben'] || '{"e":[]}').e;
  ck('10: Widerspruch gespeichert', liste().length === 1 && liste()[0].art === 'pf' && /Eigener Alltagstext/.test(liste()[0].text), liste());
  haken(s, 'pf-art-h'); schreiben(s); await K.warte(450);
  ck('10: Höherstufung daneben gespeichert, Widerspruch mit eigenem Text bleibt', liste().map((x) => x.art).sort().join() === 'pf,pfh' && /Eigener Alltagstext/.test(liste().find((x) => x.art === 'pf').text) && /^Antrag auf Höherstufung/m.test(liste().find((x) => x.art === 'pfh').text), liste().map((x) => x.art));
  haken(s, 'pf-art-w'); s.$('pf-wid-liste').querySelector('textarea').value = 'Es ist schlechter.\nAntrag auf Höherstufung des Pflegegrades hatte ich gestellt.\nAntrag auf Höherstufung des Pflegegrades'; schreiben(s); await K.warte(450);
  ck('10: „Antrag auf Höherstufung“ im eigenen Text macht den Widerspruch nicht zum Antrag', liste().map((x) => x.art).sort().join() === 'pf,pfh' && /Es ist schlechter/.test(liste().find((x) => x.art === 'pf').text) && !/Es ist schlechter/.test(liste().find((x) => x.art === 'pfh').text), liste().map((x) => [x.art, x.text.slice(0, 200)]));
  ck('10: in allen Sprachen ein eigener Name', ['de', 'en', 'fr', 'tr', 'ar', 'fa', 'fa-AF', 'pl', 'ro', 'ru', 'uk', 'so', 'ps'].every((l) => { const j = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'lang', 'klient', l + '.json'), 'utf8')); return j['kw.schreiben.pfh'] && j['kw.schreiben.pfh'] !== j['kw.schreiben.pf']; }));
  await brief(s, brieftext('15.12.2026')); ck('10: neuer Bescheid → Widerspruch ist gewählt, Datum heißt „Datum des Bescheids“', s.$('pf-art-w').checked && /Datum des Bescheids/.test(txt(s.$('pf-datum-label'))), txt(s.$('pf-datum-label')));
  ck('10: keine Skriptfehler', !s.errors.length, s.errors.slice(0, 2)); s.w.close();
}
// ---- Abschlussrunde 8: Brief einer zweiten Person im selben Vorgang ----
async function zweitePerson(profi) {
  const s = await app(profi), n = profi ? 'Profi' : 'privat', dritt = (nr, d) => brieftext(d).replace(/X999999999/g, nr);
  const eig = EIG({ stufen: Z({ '1.3': 3, '1.5': 3, '4.4': 3, '6.1': 3 }), alterJahre: '82' });
  eigene(s, eig); await brief(s, brieftext('10.12.2026')); bestaetigen(s); haken(s, 'pf-wer-v'); s.$('pf-gepflegt').value = 'Erna Muster, geb. 01.02.1944';
  const gruende = () => (profi ? schreiben(s) : (s.$('pf-ber-mach').click(), s.$('pf-ber-text').value));
  ck(`11 ${n} Gegenprobe: erste Person mit Gründen und Namen, kein Hinweis`, /1\.3 /.test(gruende()) && /Erna Muster/.test(schreiben(s)) && !s.$('pf-fremd'), gruende().slice(0, 400));
  await brief(s, dritt('Y123456789', '12.12.2026')); bestaetigen(s);
  const w = schreiben(s);
  ck(`11 ${n}: andere Versichertennummer → Hinweis, kein Name, kein Alter, keine Gründe der vorigen Person`, !!s.$('pf-fremd') && !/Erna/.test(w) && /Y123456789/.test(w) && !/1\.3 /.test(gruende()) && s.$('pf-alter').value === '' && !/Pflegegrad selbst einschätzen/.test(txt(s.$('pf-ab-info'))), [w.slice(0, 400), gruende().slice(0, 300)]);
  eigene(s, eig); ck(`11 ${n}: Kachel neu geöffnet (Einschätzung wird übergeben) → weiter kein Vergleich`, s.$('pf-wid-liste').children.length === 0 && s.$('pf-alter').value === '');
  s.$('pf-fremd-aus').click();
  ck(`11 ${n}: „Es ist dieselbe Person“ holt Einschätzung, Name und Alter zurück`, !s.$('pf-fremd') && s.$('pf-alter').value === '82' && /Erna/.test(s.$('pf-gepflegt').value) && /1\.3 /.test(gruende()), [s.$('pf-alter').value, s.$('pf-gepflegt').value]);
  await brief(s, dritt('Z111111111', '14.12.2026')); bestaetigen(s); await brief(s, dritt('Y123456789', '12.12.2026')); bestaetigen(s);
  ck(`11 ${n}: zurück zum Brief der ersten Person → Angaben wieder da`, !s.$('pf-fremd') && /Erna/.test(s.$('pf-gepflegt').value) && /1\.3 /.test(gruende()));
  ck(`11 ${n}: keine Skriptfehler`, !s.errors.length, s.errors.slice(0, 2)); s.w.close();
  // Nachbarwege: jedes Schreiben nennt nur die Person, zu der der Brief gehört
  const start = async () => { const a = await app(profi); eigene(a, eig); haken(a, 'pf-wer-v'); return a; };
  const lesen = async (a, nr, d, text) => { await brief(a, text || dritt(nr, d)); bestaetigen(a); };
  const name = (a, x) => { a.$('pf-gepflegt').value = x; }, alles = (a) => schreiben(a) + (profi ? '' : (a.$('pf-ber-mach').click(), a.$('pf-ber-text').value));
  { // A → B (Karl eingetragen) → C → A → B
    const a = await start(); await lesen(a, 'X999999999', '10.12.2026'); name(a, 'Erna'); await lesen(a, 'Y123456789', '12.12.2026'); name(a, 'Karl'); a.$('pf-alter').value = '40';
    await lesen(a, 'Z111111111', '14.12.2026'); ck(`11 ${n}: A→B→C: C ohne Namen und Alter von A und B`, !/Erna|Karl|1\.3 /.test(alles(a)) && a.$('pf-alter').value === '');
    await lesen(a, 'X999999999', '10.12.2026'); ck(`11 ${n}: zurück zu A: Erna mit ihren Gründen, kein Karl`, /Erna/.test(schreiben(a)) && !/Karl/.test(schreiben(a)) && /1\.3 /.test(alles(a)) && !a.$('pf-fremd') && a.$('pf-alter').value === '82');
    a.w.PruefpaketPflege.setze(Object.assign({ pgBescheid: 2 }, eig), 'hoeher'); await lesen(a, 'Y123456789', '12.12.2026'); eigene(a, eig); await lesen(a, 'X999999999', '10.12.2026'); ck(`11 ${n}: Höherstufung für A, B, Kachel neu geöffnet, A → kein Fehlalarm`, !a.$('pf-fremd') && /Erna/.test(schreiben(a)));
    await lesen(a, 'Y123456789', '12.12.2026'); ck(`11 ${n}: wieder B: Karl, 40, ohne Gründe von A`, /Karl/.test(schreiben(a)) && !/Erna|1\.3 /.test(alles(a)) && a.$('pf-alter').value === '40');
    // Höherstufung aus der Einschätzung, während B offen ist: Antrag nur für A
    a.w.PruefpaketPflege.setze(Object.assign({ pgBescheid: 2 }, eig), 'hoeher'); const w2 = schreiben(a);
    ck(`11 ${n}: Höherstufung aus der Einschätzung: Erna, nichts von B`, /Erna/.test(w2) && !/Karl|Y123456789/.test(w2) && !a.$('pf-fremd') && P.KRITERIEN.every((k) => a.$('pf-' + k.id).value === ''), w2.slice(0, 400)); a.w.close(); }
  { // erster Brief ohne lesbare Nummer, zweiter von anderer Kasse mit Nummer
    const a = await start(); await lesen(a, '', '', brieftext('10.12.2026').replace(/Versichertennummer[^\n]*\n/g, '')); name(a, 'Erna'); const nr = a.$('pf-vnr').value;
    await lesen(a, '', '', ABLEHNUNG); ck(`11 ${n}: erster Brief ohne Nummer, dann andere Kasse → fremd, nichts von Erna`, nr === '' && !!a.$('pf-fremd') && !/Erna|1\.3 /.test(alles(a)), [nr, alles(a).slice(0, 300)]); a.w.close(); }
  { // nur das Gutachten einer anderen Kasse (ohne Belehrung), eine der Nummern fehlt
    const ohneNr = (t) => t.replace(/Versichertennummer[^\n]*\n/g, ''), nurG = (t) => t.replace(/Rechtsbehelfsbelehrung[\s\S]*?einzulegen\./, '').replace(/Muster-Pflegekasse/g, 'Techniker Pflegekasse').replace(/Muster-Krankenkasse/g, 'Techniker Krankenkasse');
    for (const [was, x, y] of [['A ohne Nummer', ohneNr(brieftext('10.12.2026')), nurG(dritt('Y123456789', '12.12.2026'))], ['B ohne Nummer', brieftext('10.12.2026'), ohneNr(nurG(brieftext('12.12.2026')))]]) {
      const a = await start(); await lesen(a, '', '', x); name(a, 'Erna'); await lesen(a, '', '', y);
      ck(`11 ${n}: ${was}, zweites nur Gutachten einer anderen Kasse → fremd, nichts von Erna`, !!a.$('pf-fremd') && !/Erna|1\.3 /.test(alles(a)), alles(a).slice(0, 300)); a.w.close(); } }
  { // erster Brief ohne Nummer, dann derselbe Fall mit Nummer: gleiche Person
    const a = await start(); await lesen(a, '', '', brieftext('10.12.2026').replace(/Versichertennummer[^\n]*\n/g, '')); name(a, 'Erna');
    await lesen(a, 'X999999999', '10.12.2026'); ck(`11 ${n} Gegenprobe: Nummer erst im zweiten Brief lesbar → dieselbe Person`, !a.$('pf-fremd') && /Erna/.test(schreiben(a)) && /1\.3 /.test(alles(a))); a.w.close(); }
  { // Alles leeren, dann B; auch aus dem fremden Zustand
    const a = await start(); await lesen(a, 'X999999999', '10.12.2026'); name(a, 'Erna'); a.$('pf-leeren').click(); haken(a, 'pf-wer-v');
    await lesen(a, 'Y123456789', '12.12.2026'); ck(`11 ${n}: „Alles leeren“, dann B → fremd, nichts von Erna`, !!a.$('pf-fremd') && !/Erna|1\.3 /.test(alles(a)));
    a.$('pf-leeren').click(); haken(a, 'pf-wer-v'); ck(`11 ${n}: „Alles leeren“ bei B: Hinweis weg, Formular leer`, !a.$('pf-fremd') && a.$('pf-alter').value === '' && a.$('pf-vnr').value === '');
    await lesen(a, 'Y123456789', '12.12.2026'); ck(`11 ${n}: B noch einmal nach „Alles leeren“ → weiter fremd`, !!a.$('pf-fremd') && !/Erna|1\.3 /.test(alles(a))); a.w.close(); }
  { // neue Einschätzung, während B offen ist
    const a = await start(); await lesen(a, 'X999999999', '10.12.2026'); name(a, 'Erna'); await lesen(a, 'Y123456789', '12.12.2026');
    const neu = EIG({ stufen: Z({ '1.1': 3, '1.2': 3 }), alterJahre: '40' }); eigene(a, neu);
    ck(`11 ${n}: neue Einschätzung bei offenem Brief B: erst nach Bestätigung verglichen`, !!a.$('pf-fremd') && !/1\.1 /.test(alles(a)));
    await lesen(a, 'X999999999', '10.12.2026'); ck(`11 ${n}: danach A: keine Gründe aus der neuen Einschätzung`, !/1\.1 |1\.3 /.test(alles(a)) && /Erna/.test(schreiben(a)));
    await lesen(a, 'Y123456789', '12.12.2026'); a.$('pf-fremd-aus').click(); ck(`11 ${n}: B bestätigt → Gründe der neuen Einschätzung, nicht Ernas Name`, /1\.1 /.test(alles(a)) && !/Erna/.test(alles(a)) && !a.$('pf-fremd')); ck(`11 ${n}: Nachbarwege ohne Skriptfehler`, !a.errors.length, a.errors.slice(0, 2)); a.w.close(); }
}
// ---- 12: Nachfrage, bevor das gespeicherte Schreiben einer anderen Person ersetzt wird (Entscheidung David 20.12.2026) ----
async function ersetzen(profi) {
  const s = await app(profi), n = profi ? 'Profi' : 'privat', dritt = (nr, d) => brieftext(d).replace(/X999999999/g, nr);
  const liste = () => JSON.parse(s.mem['lotse.schreiben'] || '{"e":[]}').e, text = (art) => (liste().find((x) => x.art === art) || { text: '' }).text;
  const mach = async () => { s.$('pf-wid-mach').click(); await K.warte(450); }, frage = () => s.$('pf-ersetzen');
  await brief(s, brieftext('10.12.2026')); bestaetigen(s); await mach(); ck(`12 ${n} Gegenprobe: erstes Schreiben ohne Frage gespeichert`, !frage() && /X999999999/.test(text('pf')));
  await mach(); ck(`12 ${n} Gegenprobe: dieselbe Person noch einmal → keine Frage`, !frage() && /X999999999/.test(text('pf')));
  await brief(s, dritt('Y123456789', '12.12.2026')); bestaetigen(s); await mach();
  ck(`12 ${n}: andere Person → Frage, kein neues Schreiben, das alte bleibt`, !!frage() && /andere Person/.test(txt(frage())) && s.$('pf-wid-text').hidden && /X999999999/.test(text('pf')) && !/Y123456789/.test(text('pf')), text('pf').slice(0, 300));
  s.$('pf-ersetzen-nein').click(); await K.warte(450); ck(`12 ${n}: „Abbrechen“ → Frage weg, altes Schreiben bleibt`, !frage() && s.$('pf-wid-text').hidden && /X999999999/.test(text('pf')));
  haken(s, 'pf-art-h'); await mach(); ck(`12 ${n} Gegenprobe: Höherstufung hat einen eigenen Platz → keine Frage`, !frage() && /Y123456789/.test(text('pfh')) && /X999999999/.test(text('pf')));
  haken(s, 'pf-art-w'); await mach(); s.$('pf-ersetzen-ja').click(); await K.warte(450);
  ck(`12 ${n}: „Ersetzen“ → neues Schreiben da und gespeichert`, !frage() && !s.$('pf-wid-text').hidden && /Y123456789/.test(text('pf')) && !/X999999999/.test(text('pf')));
  await mach(); ck(`12 ${n}: danach keine zweite Frage`, !frage());
  // schnell hintereinander: das erste Schreiben ist noch nicht gespeichert (300 ms)
  s.$('pf-wid-mach').click(); K.tippe(s, 'pf-vnr', 'Z111111111'); s.$('pf-wid-mach').click(); ck(`12 ${n}: Nummer von Hand geändert, ohne Pause → Frage`, !!frage());
  await brief(s, dritt('Y123456789', '12.12.2026')); bestaetigen(s); ck(`12 ${n}: neuer Brief nimmt die Frage weg`, !frage());
  haken(s, 'pf-art-h'); K.tippe(s, 'pf-vnr', 'Z111111111'); await mach(); ck(`12 ${n}: auch bei der Höherstufung gefragt`, !!frage() && /Y123456789/.test(text('pfh')));
  // ohne Nummern: Name entscheidet
  haken(s, 'pf-art-w'); haken(s, 'pf-wer-v'); K.tippe(s, 'pf-vnr', ''); s.$('pf-gepflegt').value = 'Erna Muster'; s.$('pf-wid-mach').click(); if (frage()) s.$('pf-ersetzen-ja').click(); await K.warte(450);
  s.$('pf-gepflegt').value = 'Erna Muster, geb. 01.02.1944'; await mach(); ck(`12 ${n} Gegenprobe: Geburtsdatum ergänzt → dieselbe Person`, !frage() && /1944/.test(text('pf')));
  s.$('pf-gepflegt').value = 'Karl Beispiel'; await mach(); ck(`12 ${n}: ohne Nummer, anderer Name → Frage`, !!frage() && /Erna/.test(text('pf')));
  // für sich geschrieben, dann „im Namen von …“ angekreuzt: gleicher Bescheid = Berichtigung, anderer Bescheid = andere Person
  s.$('pf-ersetzen-nein').click(); s.$('pf-name').value = 'Petra Muster'; haken(s, 'pf-wer-s'); s.$('pf-wid-mach').click(); if (frage()) s.$('pf-ersetzen-ja').click(); await K.warte(450);
  haken(s, 'pf-wer-v'); s.$('pf-gepflegt').value = 'Erna Beispiel'; await mach(); ck(`12 ${n} Gegenprobe: Vertretung nachgetragen, gleicher Bescheid → keine Frage`, !frage() && /Erna Beispiel/.test(text('pf')));
  haken(s, 'pf-wer-s'); K.tippe(s, 'pf-datum', '2026-12-16'); await mach(); ck(`12 ${n}: eigenes Schreiben zu einem anderen Bescheid → Frage`, !!frage() && /Erna Beispiel/.test(text('pf')));
  // Prüfung #406: im Zweifel fragen, auch ohne Nummer und Datum
  const felder = (f) => { for (const [id, v] of Object.entries(Object.assign({ 'pf-name': '', 'pf-gepflegt': '', 'pf-vnr': '', 'pf-kasse': '', 'pf-datum': '' }, f))) K.tippe(s, id, v); };
  const speichere = async () => { await mach(); if (frage()) { s.$('pf-ersetzen-ja').click(); await K.warte(450); } };
  for (const [art, f] of [['pf', 'pf-art-w'], ['pfh', 'pf-art-h']]) {
    haken(s, f); haken(s, 'pf-wer-v'); felder({ 'pf-name': 'Petra Muster', 'pf-gepflegt': 'Erna Beispiel' }); await speichere();
    haken(s, 'pf-wer-s'); await mach(); ck(`12 ${n} ${art}: im Namen von Erna, dann für sich, ohne Datum → Frage`, !!frage() && /Erna Beispiel/.test(text(art)), text(art).slice(0, 200));
    haken(s, 'pf-wer-v'); ck(`12 ${n} ${art}: Angabe geändert → offene Frage weg`, !frage());
    K.tippe(s, 'pf-vnr', 'X111111111'); await mach(); ck(`12 ${n} ${art} Gegenprobe: Nummer nachgetragen, gleicher Name → keine Frage`, !frage() && /X111111111/.test(text(art)));
    K.tippe(s, 'pf-gepflegt', 'Karl Beispiel'); await mach(); ck(`12 ${n} ${art}: gleiche Nummer, anderer Name → Frage`, !!frage() && /Erna/.test(text(art)));
    haken(s, 'pf-wer-s'); K.tippe(s, 'pf-name', ''); await mach(); ck(`12 ${n} ${art}: gleiche Nummer, jetzt für sich, eigener Name leer → Frage`, !!frage() && /Erna/.test(text(art)));
    K.tippe(s, 'pf-vnr', ''); await mach(); ck(`12 ${n} ${art}: für sich, alle Felder leer → Frage`, !!frage() && /Erna/.test(text(art))); haken(s, 'pf-wer-v'); K.tippe(s, 'pf-vnr', 'X111111111');
    if (art === 'pf') { haken(s, 'pf-vers-p'); ck(`12 ${n}: „privat versichert“ → offene Frage weg`, !frage()); haken(s, 'pf-vers-g'); }
    K.tippe(s, 'pf-gepflegt', 'Erna Beispiel'); K.tippe(s, 'pf-datum', '2026-12-10'); await mach(); ck(`12 ${n} ${art} Gegenprobe: Datum nachgetragen → keine Frage`, !frage() && /10\.12\.2026/.test(text(art)));
    K.tippe(s, 'pf-vnr', 'X111111112'); await mach(); ck(`12 ${n} ${art} Gegenprobe: Nummer berichtigt, gleicher Name und Bescheid → keine Frage`, !frage() && /X111111112/.test(text(art))); }
  // anderer Vorgang: eigener Platz, keine Frage, nichts vom vorigen sichtbar
  s.w.__solo.vgAnlegen('Zweiter Vorgang'); await K.warte(200); ck(`12 ${n}: anderer Vorgang → Frage weg`, !frage());
  ck(`12 ${n}: in allen Sprachen übersetzt`, ['de', 'en', 'fr', 'tr', 'ar', 'fa', 'fa-AF', 'pl', 'ro', 'ru', 'uk', 'so', 'ps'].every((l) => { const j = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'lang', 'zusatz', l + '.json'), 'utf8')); return ['t', 'ja', 'nein'].every((k) => j['pf.ers.' + k]) && j['pf.ers.t'].includes(j['pf.ers.ja']) && j['pf.ers.t'].includes(j['pf.ers.nein']); }));
  ck(`12 ${n}: keine Skriptfehler`, !s.errors.length, s.errors.slice(0, 2)); s.w.close();
}
// nach Neustart zählt nur, was im gespeicherten Schreiben steht
async function ersetzenNeustart(profi) {
  const n = profi ? 'Profi' : 'privat', ohneNr = (t) => t.replace(/Versichertennummer[^\n]*\n/g, '');
  const text = (s) => (JSON.parse(s.mem['lotse.schreiben'] || '{"e":[]}').e[0] || { text: '' }).text;
  const lese = async (s, t) => { await brief(s, t); bestaetigen(s); s.$('pf-wid-mach').click(); await K.warte(450); };
  const a = await app(profi); await lese(a, brieftext('10.12.2026')); const mem = Object.assign({}, a.mem);
  await lese(a, ohneNr(brieftext('12.12.2026'))); ck(`12 ${n}: gleiche Kasse, zweiter Brief ohne Nummer, anderes Datum → Frage`, !!a.$('pf-ersetzen') && /X999999999/.test(text(a)), text(a).slice(0, 200)); a.w.close();
  for (const [was, t, erwartet] of [['anderer Bescheid ohne Nummer', ohneNr(brieftext('02.12.2026')), true], ['andere Nummer', brieftext('12.12.2026').replace(/X999999999/g, 'Y123456789'), true], ['Gegenprobe derselbe Bescheid', brieftext('10.12.2026'), false], ['Gegenprobe derselbe Bescheid, Nummer nicht gelesen', ohneNr(brieftext('10.12.2026')), false]]) {
    const s = await app(profi, mem), da = /X999999999/.test(text(s)); await lese(s, t); ck(`12 ${n} nach Neustart: ${was} → ${erwartet ? 'Frage' : 'keine Frage'}`, da && !!s.$('pf-ersetzen') === erwartet && (!erwartet || /X999999999/.test(text(s))), [da, text(s).slice(0, 200)]); s.w.close(); }
  { // Höherstufung aus der Einschätzung, ohne Brief: erst leer, dann Angaben ergänzt; nach Neustart für jemand anderen
    const g = Object.assign({ pgBescheid: 2 }, EIG({ stufen: Z({ '1.3': 3 }) })), h1 = await app(profi), mach = async (s) => { s.$('pf-wid-mach').click(); await K.warte(450); };
    h1.w.PruefpaketPflege.setze(g, 'hoeher'); haken(h1, 'pf-wer-v'); await mach(h1); K.tippe(h1, 'pf-gepflegt', 'Erna Beispiel'); await mach(h1); K.tippe(h1, 'pf-vnr', 'X999999999'); await mach(h1); K.tippe(h1, 'pf-datum', '2026-05-10'); await mach(h1);
    ck(`12 ${n} Gegenprobe: leeres Schreiben, danach Angaben ergänzt → keine Frage`, !h1.$('pf-ersetzen') && /X999999999/.test(text(h1)) && /10\.05\.2026/.test(text(h1)), text(h1).slice(0, 300));
    // Seit F7 Schritt 2 stehen die Eingaben nach dem Neustart wieder da: dann ist es weiter der Antrag für Erna, erst ein anderer Name ist jemand anderes
    { const h3 = await app(profi, Object.assign({}, h1.mem)); h3.w.PruefpaketPflege.setze(g, 'hoeher'); const da = h3.$('pf-gepflegt').value; await mach(h3); const ohne = !h3.$('pf-ersetzen'); K.tippe(h3, 'pf-gepflegt', 'Karl Beispiel'); await mach(h3);
      ck(`12 ${n} nach Neustart: Angaben wieder da, gleiche Person → keine Frage, anderer Name → Frage`, da === 'Erna Beispiel' && ohne && !!h3.$('pf-ersetzen') && /Erna Beispiel/.test(text(h3)), [da, ohne]); h3.w.close(); }
    delete h1.mem['lotse.pruefung']; // älterer oder empfangener Vorgang ohne gespeicherte Eingaben: es zählt nur das Schreiben
    const h2 = await app(profi, h1.mem); h2.w.PruefpaketPflege.setze(g, 'hoeher'); h2.$('pf-name').value = 'Karl Beispiel'; await mach(h2);
    ck(`12 ${n} nach Neustart: Höherstufung aus der Einschätzung für jemand anderen → Frage`, !!h2.$('pf-ersetzen') && /X999999999/.test(text(h2))); h1.w.close(); h2.w.close(); }
  const s = await app(profi); eigene(s, EIG({ stufen: Z({ '1.3': 3 }) })); await lese(s, brieftext('10.12.2026')); await brief(s, brieftext('12.12.2026').replace(/X999999999/g, 'Y123456789')); bestaetigen(s); s.$('pf-fremd-aus').click(); s.$('pf-wid-mach').click(); await K.warte(450);
  ck(`12 ${n} Gegenprobe: „Es ist dieselbe Person“ getippt → keine Frage`, !s.$('pf-ersetzen') && /Y123456789/.test(text(s))); s.w.close();
}
(async () => {
  einlesen();
  for (const profi of [false, true]) { const s = await app(profi); if (!profi) { await spannen(s); await kinder(s); } s.$('pf-leeren').click(); await modul23(s, profi); ck(`Teil ${profi ? 'Profi' : 'privat'}: keine Skriptfehler`, !s.errors.length, s.errors.slice(0, 2)); s.w.close(); await ohneGutachten(profi); frageOk = true; await zweiterBrief(profi); frageOk = false; }
  await veralteteKarte(); await mehrdeutig(); await gespeichert(); ck('12: in den Teilen mit nur einer Person keine unnötige Nachfrage', !unerwartet.length, unerwartet);
  frageOk = true; for (const p of [false, true]) { await zweitePerson(p); await ersetzen(p); await ersetzenNeustart(p); }
  ende();
})().catch((e) => { console.log('FAIL [pf-r8] Abbruch: ' + (e && e.stack)); process.exit(1); });
