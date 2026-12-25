// Antragsweg in der App-Sprache (src/antrag-sprache.js) und zweisprachiges Lese-Blatt (src/antrag-leseblatt.js), Marke [antrag-sprache]. JSDOM, ohne Browser.
//  - Anzeige übersetzt, gespeichert und ins Formular geschrieben wird immer der deutsche Wert; Eingaben der Person werden nie übersetzt
//  - fehlt eine Übersetzung: deutscher Text mit lang="de"; Blatt zum Abschreiben und Brief bleiben deutsch
//  - Sprachdateien src/lang/antragsweg/: gleiche Platzhalter, Zahlen und Fragezeichen wie der deutsche Text; amtliche Begriffe bleiben stehen
//  - Lücken je Sprache nennt: node tools/antrag-texte.js. Mit STRENG=1 ist jede Lücke gegenüber den anderen Sprachen ein Fehler
// Aufruf: node test/test-antrag-sprache.js
'use strict';
const fs = require('fs'), path = require('path'), { JSDOM } = require('jsdom'), ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src'), ORT = path.join(SRC, 'lang', 'antragsweg');
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [antrag-sprache] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 700))); } };
const dom = new JSDOM('<!doctype html><html lang="de"><body><main id="w"></main></body></html>'); const document = global.document = dom.window.document; global.window = dom.window; global.MutationObserver = dom.window.MutationObserver; dom.window.scrollTo = () => {};
const AS = require(path.join(SRC, 'antrag-sprache.js')), LB = require(path.join(SRC, 'antrag-leseblatt.js')), F = require(path.join(SRC, 'antragsfragen.js')), A = require(path.join(SRC, 'akte.js')), { FragenProbe } = require('./fragen-probe.js');
const SPRACHEN = ['en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa', 'fa-AF', 'ps', 'so'], D = {}; SPRACHEN.forEach((l) => { const d = path.join(ORT, l + '.json'); D[l] = fs.existsSync(d) ? JSON.parse(fs.readFileSync(d, 'utf8')) : null; });
const ruhe = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); await new Promise((r) => setTimeout(r, 0)); };

(async () => {
  // ---------- Übersetzen: genau, Muster, mehrere Sätze, Eigenes ----------
  AS.dazu('xx', { Kind: 'KIND', 'Wohnt {1} bei dir?': 'LIVES {1} WITH-YOU?', 'Hat {n} ein Konto?': 'ACCOUNT {n}?', 'Weiß ich nicht': 'DUNNO', 'Ein Satz.': 'ONE.', 'Noch ein Satz.': 'TWO.', Ja: 'YES', Miete: 'RENT', Lohn: 'WAGE', 'Diese Person': 'THIS-PERSON', '{1} und {2}': '{1} & {2}', Hinzufügen: 'ADD', '{1} Euro': '{1} EUR', 'Hatte {1} {2} Geld?': 'MONEY {2} {1}?', 'im Jahr {1}': 'IN {1}' });
  const u = (s, e) => AS.uebersetze('xx', s, e || {});
  ck('genau und Muster', u('Kind') === 'KIND' && u('Wohnt Leo bei dir?') === 'LIVES Leo WITH-YOU?' && u('Hat Diese Person ein Konto?') === 'ACCOUNT THIS-PERSON?', [u('Wohnt Leo bei dir?'), u('Hat Diese Person ein Konto?')]);
  ck('Name bleibt Name, auch wenn er wie ein Wort der App heißt', u('Wohnt Miete bei dir?', { Miete: true }) === 'LIVES Miete WITH-YOU?', u('Wohnt Miete bei dir?', { Miete: true }));
  ck('Sätze einzeln, Aufzählung, Zeichen davor', u('Ein Satz. Noch ein Satz.') === 'ONE. TWO.' && u('Miete, Lohn') === 'RENT, WAGE' && u('Miete; Lohn') === 'RENT; WAGE' && u('+ Hinzufügen') === '+ ADD' && u('1.250,50 Euro') === '1.250,50 EUR', [u('Miete; Lohn'), u('+ Hinzufügen')]);
  ck('Unbekanntes: null statt halber Aufzählung, Freitext nie', u('Miete, Quatsch') === null && u('Ganz anderer Text') === null && u('12.05.2026') === null, [u('Miete, Quatsch')]);
  ck('Muster fast nur aus Platzhaltern nur mit bekannten Teilen', u('Anna und Ben') === null && u('Miete und Lohn') === 'RENT & WAGE', [u('Anna und Ben'), u('Miete und Lohn')]);

  ck('Name aus zwei Wörtern wird nicht zerschnitten', u('Hatte Anna Maria im Jahr 2025 Geld?', { 'Anna Maria': true }) === 'MONEY IN 2025 Anna Maria?' && u('Hatte Diese Person im Jahr 2025 Geld?') === 'MONEY IN 2025 THIS-PERSON?', [u('Hatte Anna Maria im Jahr 2025 Geld?', { 'Anna Maria': true }), u('Hatte Diese Person im Jahr 2025 Geld?')]); ck('Groß und klein am Anfang', u('miete') === 'RENT');
  // Fund 25.12.2026: Meldefrist halb übersetzt, weil ein Platzhalter die nächsten Sätze verschluckte; Aufzählung mit Komma im Teil; „der andere Elternteil“ fest im Muster
  const F2 = { 'Melden: spätestens am {1}. Möglich ab {2}.': 'REPORT BY {1}. FROM {2}.', 'Das geht online. Du brauchst eine PIN.': 'ONLINE. PIN.', 'Wichtig: {1}': 'IMPORTANT: {1}', 'Danach kommt noch etwas.': 'MORE.', '{1} bis {2}': '{1} TO {2}', Betrag: 'AMOUNT', 'Enthalten, der Betrag ist bekannt': 'INCLUDED', Euro: 'EUR', 'Wo lebt der andere Elternteil von {1}?': 'WHERE {1}?', 'Der Monat geht vom {1}.': 'MONTH {1}.' };
  AS.dazu('f2', F2); const f2 = (t, e) => AS.uebersetze('f2', t, e || {});
  ck('kein Platzhalter verschluckt einen ganzen Satz', f2('Melden: spätestens am 01.02.2027. Möglich ab 01.11.2026. Das geht online. Du brauchst eine PIN.') === 'REPORT BY 01.02.2027. FROM 01.11.2026. ONLINE. PIN.' && f2('Wichtig: Melden: spätestens am 01.02.2027. Möglich ab 01.11.2026. Das geht online. Du brauchst eine PIN. Danach kommt noch etwas.') === 'IMPORTANT: REPORT BY 01.02.2027. FROM 01.11.2026. ONLINE. PIN. MORE.', [f2('Melden: spätestens am 01.02.2027. Möglich ab 01.11.2026. Das geht online. Du brauchst eine PIN.'), f2('Wichtig: Melden: spätestens am 01.02.2027. Möglich ab 01.11.2026. Das geht online. Du brauchst eine PIN. Danach kommt noch etwas.')]);
  ck('Zeitraum im Platzhalter, Komma im Teil der Aufzählung, fester Ausdruck im Muster', f2('Der Monat geht vom 03.01.2026 bis 02.02.2026.') === 'MONTH 03.01.2026 TO 02.02.2026.' && f2('Betrag: Enthalten, der Betrag ist bekannt, 6,50 Euro') === 'AMOUNT: INCLUDED, 6,50 EUR' && f2('Wo lebt der andere Elternteil von Mia?') === 'WHERE Mia?', [f2('Der Monat geht vom 03.01.2026 bis 02.02.2026.'), f2('Betrag: Enthalten, der Betrag ist bekannt, 6,50 Euro'), f2('Wo lebt der andere Elternteil von Mia?')]);

  // ---------- Fragen-Bildschirm auf Arabisch: Anzeige übersetzt, Werte deutsch ----------
  const w = document.getElementById('w'), klick = (e) => e.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true })), alle = (s) => [...w.querySelectorAll(s)];
  if (D.ar) {
    AS.dazu('ar', D.ar); const akte = A.kennungen({ v: 1, zaehler: 0, autos: [], vermoegen: {}, personen: [{ rolle: 'ich', jn: {}, vor: 'Kind', nach: 'Beispiel', geb: '04.05.1990', str: 'Musterweg', nr: '4', plz: '91054', ort: 'Musterstadt' }, { rolle: 'kind', jn: {}, vor: 'Leo', nach: 'Beispiel', geb: '14.03.2018' }] });
    const ctx = { akte, antraege: [FragenProbe], tag: () => '2027-01-15', land: () => '', vorgang: () => 'A', speichern: () => {}, pdf: { pdfjs: () => Promise.resolve({}), vordruck: () => Promise.resolve(null), ausgeben: () => {} } };
    const zu = AS.anzeigen(w, 'ar', () => AS.eigene(akte)); F.oeffnen(w, ctx); await ruhe();
    ck('von rechts nach links, Überschrift übersetzt', w.dir === 'rtl' && w.lang === 'ar' && w.querySelector('h2').textContent === D.ar['Wer lebt bei dir?'], w.querySelector('h2').textContent);
    ck('Eingaben unverändert', w.querySelector('input').value === 'Kind'); const ent = alle('button').find((b) => b.textContent === D.ar.Entfernen); klick(ent); await ruhe();
    ck('Entfernen fragt auch übersetzt erst nach (Knopf vergleicht seinen deutschen Text)', akte.personen.length === 2 && ent.textContent === D.ar['Wirklich entfernen? Alle Angaben zu dieser Person werden gelöscht.'], [akte.personen.length, ent.textContent]); klick(ent); await ruhe(); ck('zweites Tippen entfernt', akte.personen.length === 1);
    klick(w.querySelector('.aw-weiter')); await ruhe(); const ja = alle('[data-af] button').find((b) => b.textContent === D.ar.Ja); klick(ja); await ruhe(); ck('Antwort gespeichert wie auf Deutsch', akte.probe && akte.probe.folge === 'ja', akte.probe);
    ck('nicht übersetzter Text bleibt deutsch und ist so ausgezeichnet', alle('legend, label').some((e) => e.lang === 'de' && /[a-z]{3}/.test(e.textContent)), w.innerHTML.slice(0, 600));
    for (let i = 0; i < 40 && F.seite() !== 'schluss:probe'; i++) { const s = alle('.aw-unten .aw-link')[0]; klick(s || w.querySelector('.aw-weiter')); await ruhe(); }
    ck('Schluss erreicht', F.seite() === 'schluss:probe', F.seite()); ck('deutscher Text bleibt lesbar für das Lese-Blatt', /^(Fast|Noch nicht) fertig$/.test(AS.deutsch(w.querySelector('h2')).trim()), AS.deutsch(w.querySelector('h2')));
    // ---------- Lese-Blatt ----------
    const d = LB.sammeln({ box: w, modul: F, tabelle: FragenProbe, name: 'Kindergeld', stelle: 'Familienkasse' }), b = LB.blatt(d, 'ar', AS.eigene(akte)), t = b.textContent;
    ck('Lese-Blatt: oben „nicht abgeben“ in beiden Sprachen', b.firstChild.children.length === 2 && b.firstChild.children[0].textContent === 'Nur zum Lesen, nicht abgeben' && b.firstChild.children[1].textContent === D.ar['Nur zum Lesen, nicht abgeben'] && b.firstChild.children[1].dir === 'rtl' && b.firstChild.children[0].dir === 'ltr', b.firstChild.outerHTML);
    ck('Lese-Blatt: Fehlendes, selbst eintragen, Unterschrift, Stelle', d.tun.length >= 2 && ['Was noch zu tun ist', 'Diese Angaben fehlen noch', 'Unterschrift', 'Hier gibst du den Antrag ab', 'Familienkasse'].every((x) => t.includes(x)), d.tun);
    ck('Lese-Blatt: keine IBAN, keine Steuer-ID bei den Antworten', !d.gruppen.some((g) => g.zeilen.some((z) => /IBAN|Steuer-ID/.test(z[0])))); ck('jede Antwort steht mit Frage da', d.gruppen.length > 0 && d.gruppen.every((g) => g.zeilen.every((z) => z[0] && z[1])), d.gruppen);
    // Blatt zum Abschreiben bleibt deutsch
    const kn = alle('.aw-unten .aw-zwei, .aw-unten .aw-weiter').pop(); AS.dazu('zz', {}); ck('Sprache ohne Texte: nichts übersetzt', AS.uebersetze('zz', 'Ja') === null); void kn; const p = document.createElement('div'); p.className = 'aw-blatt'; p.textContent = 'Ja'; w.appendChild(p); await ruhe(); ck('Teile zum Abschreiben und Briefe bleiben deutsch', p.textContent === 'Ja' && p.lang === 'de' && p.dir === 'ltr', p.outerHTML);
    const ta = document.createElement('p'); ta.appendChild(document.createElement('textarea')); w.appendChild(ta); await ruhe(); ck('Freitext: Hinweis „bitte auf Deutsch“ in der App-Sprache', ta.textContent === D.ar['Bitte auf Deutsch schreiben. Dieser Text kommt so in den Antrag.'], ta.textContent);
    zu(); const q = document.createElement('p'); q.textContent = 'Ja'; w.appendChild(q); await ruhe(); ck('beendet: nichts wird mehr verändert', q.textContent === 'Ja'); F.zuruecksetzen();
  }

  // ---------- Sprachdateien ----------
  const platz = (s) => (s.match(/\{\w+\}/g) || []).sort().join(), zahlen = (s) => (s.replace(/[۰-۹]/g, (c) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(c)).replace(/[٠-٩]/g, (c) => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\{\w+\}/g, '').match(/\d+/g) || []).filter((x, i, l) => l.indexOf(x) === i).sort().join();
  const BEGRIFF = /\b(Familienkasse|Jobcenter|Jugendamt|Sozialamt|BAföG|SGB|IBAN|Wohngeld|Kinderzuschlag|Kindergeld|Elterngeld|Unterhaltsvorschuss)\b/g;
  // höfliche Form in fa, fa-AF, ps ist gewollt; sonst Du-Form: typische Höflichkeitsformen dürfen nicht vorkommen
  const SIE = { fr: /\b(vous avez|votre|veuillez|vos)\b/i, tr: /(?:^|\s)(Lütfen \S+(?:ınız|iniz|unuz|ünüz)|sizin)(?=\s|[.,?]|$)/i, pl: /\b(Pani|Pana|Państwo|Proszę)\b/, ro: /\b(dumneavoastră|dvs)\b/i, ru: /(?:^|\s)(Вам|Ваш\S*|пожалуйста, \S+те)(?=\s|[.,?]|$)/, uk: /(?:^|\s)(Вам|Ваш\S*)(?=\s|[.,?]|$)/ };
  const schluessel = new Set(); SPRACHEN.forEach((l) => Object.keys(D[l] || {}).forEach((k) => schluessel.add(k)));
  SPRACHEN.forEach((l) => { const o = D[l]; ck(l + ': Datei da', !!o); if (!o) return; const f = [];
    Object.keys(o).forEach((d) => { const t = o[d]; if (typeof t !== 'string' || !t.trim()) { f.push('leer: ' + d); return; } if (platz(d) !== platz(t)) f.push('Platzhalter: ' + d + ' → ' + t); if (zahlen(d) !== zahlen(t)) f.push('Zahl: ' + d + ' → ' + t); if (/\?$/.test(d) !== /[?؟]$/.test(t)) f.push('Fragezeichen: ' + d + ' → ' + t); (d.match(BEGRIFF) || []).forEach((b) => { if (!t.includes(b)) f.push('Begriff ' + b + ': ' + t); }); if (SIE[l] && SIE[l].test(t) && !/^Sehr geehrte/.test(d)) f.push('Sie-Form: ' + t); });
    ck(l + ': Platzhalter, Zahlen, Fragezeichen, Begriffe, Anrede', !f.length, f.slice(0, 6)); const fehlt = [...schluessel].filter((k) => !o[k]); if (fehlt.length && !process.env.STRENG) console.log('Hinweis: ' + l + ' fehlen ' + fehlt.length + ' Texte (dort steht Deutsch; node tools/antrag-texte.js)'); else ck(l + ': gleich viele Texte wie die anderen Sprachen', !fehlt.length, [fehlt.length, fehlt.slice(0, 5)]); });
  console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (antrag-sprache)' : 'Antragsweg in 12 Sprachen: alle ' + n + ' Prüfungen bestanden (' + schluessel.size + ' Texte je Sprache)'); process.exit(rot ? 1 : 0);
})().catch((e) => { console.log('FAIL [antrag-sprache] Abbruch: ' + (e && e.stack)); process.exit(1); });
