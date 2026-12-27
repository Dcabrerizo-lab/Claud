// Gemeinsame Regeln und Schreiben, die früher nur in den Tests von „SoLo Pflege & Rente“ standen (test-variante-gruen.js, test-variante-pfad.js,
// entfallen 27.12.2026). Sie gelten in src/rules.js und erweiterungen/widerspruch.js auch für die Auslieferfassung:
// Pflegeheim (§§ 37, 43 SGB XI), Erwerbsminderung auf Dauer/auf Zeit (§ 41 Abs. 3 SGB XII), Paar mit jüngerer Person, Werkstatt, laufendes Wohngeld,
// Widerspruch und Höherstufung bei der Pflege. Aufruf: node test/test-zusatzangaben.js
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const Rules = require(path.join(ROOT, 'src', 'rules.js'));
const Widerspruch = require(path.join(ROOT, 'erweiterungen', 'widerspruch.js'));
const K = require('./kette-hilfe.js');
const DE = require('../dist/i18n-start.js').de;

let fails = 0, n = 0;
const check = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : JSON.stringify(x)); } };
const karte = (out, id) => out.results.find((r) => r.id === id);
const keys = (r) => r.tx.map((t) => t[0]);
const betrag = (r) => r.tx.some((t) => /^(schaetz\.|bedarf)/.test(t[0]));

// ---------- Regeln (ohne Oberfläche) ----------
const H = 2026.9;
const rentner = { adults: 1, gebJahr: 1950, einkommen: [{ art: 'rente', b: 1000, n: 880 }], miete: 520, heizkosten: 80, mietstufe: '4', vermoegen: 0, bezug: {}, bundesland: 'BY', heute: H };
{
  const zu = Rules.evaluate({ ...rentner, pflegegrad: '3', pflegeOrt: 'zuhause' }), ohne = Rules.evaluate({ ...rentner, pflegegrad: '3' });
  check('Zu Hause: Ergebnis wie ohne die Frage', JSON.stringify(zu.results) === JSON.stringify(ohne.results));
  check('Zu Hause, Pflegegrad 3: Pflegegeld „wahrscheinlich“', karte(zu, 'pflege').level === 'ja');
  const heim = Rules.evaluate({ ...rentner, pflegegrad: '3', pflegeOrt: 'heim' });
  const pf = karte(heim, 'pflege'), hz = karte(heim, 'hzp');
  check('[gr-heim] Heim, Pflegegrad 3: Pflegegeld nicht „wahrscheinlich“, sondern „Voraussetzung nicht erfüllt“', pf.level === 'nein' && pf.hl === 'vorausFehlt' && keys(pf).join() === 'pflege.heim', [pf.level, keys(pf)]);
  check('Heim, Pflegegrad 3: Leistungsbetrag 1.319 € (§ 43 Abs. 2 SGB XI)', pf.tx[0][1].betrag.eur === 1319 && pf.tx[0][1].pg === 3, pf.tx[0][1]);
  check('Heim: Verhinderungspflege und Pflegehilfsmittel nicht passend', karte(heim, 'pflegeplus').level === 'nein' && keys(karte(heim, 'pflegeplus')).join() === 'pflegeplus.heim');
  check('[gr-heim-hzp] Heim: Hilfe zur Pflege „möglich“ mit Heimbetrag und Zuschlägen 15/30/50/75 % (§ 43c SGB XI)', hz.level === 'vielleicht' && keys(hz)[0] === 'hzp.heimKasse' && hz.tx[0][1].betrag.eur === 1319 &&
    [hz.tx[0][1].z1, hz.tx[0][1].z2, hz.tx[0][1].z3, hz.tx[0][1].z4].join() === '15,30,50,75' && keys(hz).includes('hzp.barbetrag') && !keys(hz).includes('hzp.unter') && !keys(hz).includes('hzp.ueber'), hz.tx);
  ['gsa', 'wohngeld'].forEach((id) => { const r = karte(heim, id); check('[gr-heim-lu] Heim: ' + id + ' höchstens „möglich“, ohne Betrag, Hinweis vorn', r.level === 'vielleicht' && !betrag(r) && /pflegeheim$/.test(keys(r)[0]), [r.level, keys(r)]); });
  check('Heim: keine Beträge im Satz „nur eines davon“', !heim.wege || (heim.wege.aBetrag === null && heim.wege.bBetrag === null), heim.wege);
  [[2, 805], [4, 1855], [5, 2096]].forEach(([pg, eur]) => check('Heim, Pflegegrad ' + pg + ': ' + eur + ' €', karte(Rules.evaluate({ ...rentner, pflegegrad: String(pg), pflegeOrt: 'heim' }), 'pflege').tx[0][1].betrag.eur === eur));
  const h1 = Rules.evaluate({ ...rentner, pflegegrad: '1', pflegeOrt: 'heim' });
  check('Heim, Pflegegrad 1: Zuschuss 131 € (§ 43 Abs. 3 SGB XI), nicht „wahrscheinlich“', karte(h1, 'pflege').level === 'nein' && keys(karte(h1, 'pflege')).join() === 'pflege.heim1' && karte(h1, 'pflege').tx[0][1].betrag.eur === 131);
  check('Heim ohne Pflegegrad: Angabe wirkt nicht', JSON.stringify(Rules.evaluate({ ...rentner, pflegeOrt: 'heim' }).results) === JSON.stringify(Rules.evaluate(rentner).results));
  const reich = Rules.evaluate({ ...rentner, pflegegrad: '3', pflegeOrt: 'heim', vermoegen: 30000 });
  check('Heim, Vermögen über dem Schonbetrag: Hilfe zur Pflege weiter „nein“ wegen Vermögen', karte(reich, 'hzp').level === 'nein' && karte(reich, 'hzp').hl === 'vermHoch');
}
const em = { adults: 1, gebJahr: 1975, einkommen: [{ art: 'rente', b: 800, n: 704 }], miete: 430, mietstufe: '3', vermoegen: 0, bezug: {}, emStd: 'unter3', em5: true, heute: H };
{
  const ohne = Rules.evaluate(em), ja = Rules.evaluate({ ...em, emDauer: 'ja' }), nein = Rules.evaluate({ ...em, emDauer: 'nein' }), weiss = Rules.evaluate({ ...em, emDauer: 'weiss' });
  check('Volle Erwerbsminderung ohne Angabe zur Dauer: wie bisher „wahrscheinlich“ mit Hinweis', karte(ohne, 'gsa').level === 'ja' && keys(karte(ohne, 'gsa')).includes('gsa.emDauer'));
  check('Auf Dauer: Grundsicherung „wahrscheinlich“ mit Betrag, ohne den Hinweis „nur bei Dauer“', karte(ja, 'gsa').level === 'ja' && betrag(karte(ja, 'gsa')) && !keys(karte(ja, 'gsa')).includes('gsa.emDauer'));
  check('Auf Dauer: keine Hilfe zum Lebensunterhalt (Grundsicherung geht vor)', karte(ja, 'hlu').level === 'nein' && keys(karte(ja, 'hlu')).join() === 'hlu.gsaVorrang');
  check('[gr-em-dauer] Auf Zeit: keine Grundsicherung bei Erwerbsminderung (§ 41 Abs. 3 SGB XII)', karte(nein, 'gsa').level === 'nein' && karte(nein, 'gsa').hl === 'vorausFehlt' && keys(karte(nein, 'gsa')).join() === 'gsa.emBefristet');
  check('Auf Zeit: Hilfe zum Lebensunterhalt „möglich“ mit Betrag', karte(nein, 'hlu').level === 'vielleicht' && keys(karte(nein, 'hlu'))[0] === 'hlu.emZeit' && betrag(karte(nein, 'hlu')), keys(karte(nein, 'hlu')));
  check('Weiß nicht: Grundsicherung höchstens „möglich“, Hinweis bleibt', karte(weiss, 'gsa').level === 'vielleicht' && keys(karte(weiss, 'gsa')).includes('gsa.emDauer'));
  const werk = { ...em, wfbm: true, einkommen: [{ art: 'wfbm', b: 0, n: 240 }] };
  check('Werkstatt: Angabe zur Dauer wirkt nicht', JSON.stringify(Rules.evaluate({ ...werk, emDauer: 'nein' }).results) === JSON.stringify(Rules.evaluate(werk).results));
  const alt = { ...rentner, emStd: 'unter3' };
  check('Ab der Altersgrenze: Angabe zur Dauer wirkt nicht', JSON.stringify(Rules.evaluate({ ...alt, emDauer: 'nein' }).results) === JSON.stringify(Rules.evaluate(alt).results));
  check('Teilweise Erwerbsminderung: Angabe zur Dauer wirkt nicht', JSON.stringify(Rules.evaluate({ ...em, emStd: '3bis6', emDauer: 'nein' }).results) === JSON.stringify(Rules.evaluate({ ...em, emStd: '3bis6' }).results));
}
const paar = { adults: 2, gebJahr: 1956, einkommen: [{ art: 'rente', b: 1000, n: 880, p: 1 }, { art: 'ohne', b: 0, n: 0, p: 2 }], miete: 600, mietstufe: '3', vermoegen: 0, bezug: {}, heute: H };
{
  const ohne = Rules.evaluate(paar), ja = Rules.evaluate({ ...paar, paarAlter: 'ja' }), nein = Rules.evaluate({ ...paar, paarAlter: 'nein' }), weiss = Rules.evaluate({ ...paar, paarAlter: 'weiss' });
  check('Paar ohne Angabe: Grundsicherung wie bisher', karte(ohne, 'gsa').level === 'ja');
  check('Paar, beide im Rentenalter: Grundsicherung „wahrscheinlich“ mit Betrag', karte(ja, 'gsa').level === 'ja' && betrag(karte(ja, 'gsa')));
  check('Paar, beide im Rentenalter: kein Grundsicherungsgeld, keine Erwerbsminderungsrente', karte(ja, 'ggeld').level === 'nein' && karte(ja, 'emrente').level === 'nein' && keys(karte(ja, 'emrente')).join() === 'emrente.alter', [keys(karte(ja, 'ggeld')), keys(karte(ja, 'emrente'))]);
  check('[gr-paar-alter] Paar, eine Person jünger: Grundsicherung höchstens „möglich“, ohne Betrag, Hinweis gemischtes Paar', karte(nein, 'gsa').level === 'vielleicht' && !betrag(karte(nein, 'gsa')) && keys(karte(nein, 'gsa'))[0] === 'ggeld.gemischt', keys(karte(nein, 'gsa')));
  check('Paar, eine Person jünger: Grundsicherungsgeld bleibt „möglich“', karte(nein, 'ggeld').level === 'vielleicht');
  check('Paar, weiß nicht: Grundsicherung höchstens „möglich“ mit Hinweis', karte(weiss, 'gsa').level === 'vielleicht' && keys(karte(weiss, 'gsa')).includes('gsa.paarWeiss'));
  check('Allein: Angabe zum Paar wirkt nicht', JSON.stringify(Rules.evaluate({ ...rentner, paarAlter: 'nein' }).results) === JSON.stringify(Rules.evaluate(rentner).results));
  const jung = { ...paar, gebJahr: 1975 };
  check('Paar unter der Altersgrenze: Angabe wirkt nicht', JSON.stringify(Rules.evaluate({ ...jung, paarAlter: 'nein' }).results) === JSON.stringify(Rules.evaluate(jung).results));
}

// ---------- Schreiben (ohne Oberfläche) ----------
{
  const basis = { art: 'pflege', absender: { name: 'Erika Muster', strasse: 'Weg 1', ort: '91207 Lauf' }, stelle: { name: 'Pflegekasse' }, bescheidDatum: '2026-11-20', heute: '2026-12-05' };
  const fw = Widerspruch.text({ ...basis, punkte: [], fristwahrend: true });
  check('Widerspruch fristwahrend: „Die Begründung reiche ich nach.“', /hiermit lege ich Widerspruch gegen den oben genannten Bescheid ein\./.test(fw) && /\nDie Begründung reiche ich nach\.\n/.test(fw));
  check('Widerspruch fristwahrend: keine Begründung, kein Pflegegrad, keine Punkte, keine Bitte um neue Begutachtung', !/Begründung:|Pflegegrad \d|Punkte|Modul|zu niedrig|Begutachtung|beantrage die Feststellung/.test(fw), fw);
  const voll = Widerspruch.text({ ...basis, pflege: { pgBescheid: 2, pgZiel: 3 }, punkte: ['4.1 Waschen: …'] });
  check('SoLo unverändert: Widerspruch mit Begründung und Ziel-Pflegegrad', /Ich beantrage die Feststellung von Pflegegrad 3\./.test(voll) && /Begründung: Folgende Kriterien/.test(voll) && /erneute Begutachtung/.test(voll));
  { const ow = Widerspruch.text({ ...basis, pflege: { pgBescheid: 2 }, punkte: [] }); check('Pflege-Widerspruch ohne Punkte: fristwahrend, kein erfundener Grund (Prozesstest 13.12.2026, Fund 3)', /Die Begründung reiche ich nach\./.test(ow) && !/Folgende Kriterien|beantrage die Feststellung/.test(ow), ow); }
  const ha = Widerspruch.hoeherstufung({ absender: basis.absender, stelle: basis.stelle, heute: '2026-12-05', pgJetzt: 2, seit: '2025-03-01', nurAntrag: true });
  check('Höherstufung als reiner Antrag: Antrag und neue Begutachtung, keine Liste der Veränderungen, kein Pflegegrad', /Antrag auf Höherstufung des Pflegegrades/.test(ha) && /ich beantrage die Höherstufung des Pflegegrades und dafür eine erneute Begutachtung\./.test(ha) && !/Folgendes hat sich verändert|Pflegegrad \d|Ärztliche Unterlagen/.test(ha), ha);
  check('SoLo unverändert: Höherstufung mit Veränderungen', /Folgendes hat sich verändert:/.test(Widerspruch.hoeherstufung({ absender: basis.absender, stelle: basis.stelle, heute: '2026-12-05', pgJetzt: 2, punkte: ['x'], arzt: true })));
  const li = Widerspruch.beratungslistePflege({ hoeher: false, datum: '2026-11-20', heute: '2026-12-05', pg: 2, posten: [{ name: '4.1 Waschen des vorderen Oberkörpers', gutachten: '„überwiegend selbständig“', eigen: '„überwiegend unselbständig“', alltag: 'Braucht jedes Mal Hilfe.' }] });
  check('Liste für die Beratung: Überschrift, beide Angaben, Beschreibung, Fragen, Hinweis', /^Das sollte eine Beratung prüfen: Widerspruch gegen den Pflegebescheid/.test(li) && li.includes('im Gutachten „überwiegend selbständig“, meine Einschätzung „überwiegend unselbständig“') && li.includes('Im Alltag: Braucht jedes Mal Hilfe.') && /Fragen an die Beratung:/.test(li) && /keine Rechtsberatung und keine Bewertung des Gutachtens/.test(li));
  check('Liste für die Beratung: keine Punkte, kein Ziel-Pflegegrad, kein „zu niedrig“', !/Punkte|zu niedrig|Pflegegrad 3|ergäbe|Anspruch/.test(li), li);
}

// „Zum Ergebnis“ (src/app.js, Technik 3): beobachtet mit IntersectionObserver statt bei jedem Scrollen zu messen; Rückfall scroll/resize
{
  const app = fs.readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8');
  const io = (app.match(/^ *if \(window\.IntersectionObserver && \$\('ergebnis'\)\) \{ jumpIO = .*\n/m) || [''])[0];
  const hoer = (app.match(/^ *window\.addEventListener\('scroll', jumpPruefen, \{ passive: true \}\);\n *window\.addEventListener\('resize', jumpPruefen\);\n/m) || [''])[0];
  const fn = (app.match(/^ *var jumpIO;.*\n *function jumpPruefen\(ev\) \{.*\n *function jumpSetzen\(r\) \{.*\}\n/m) || [''])[0];
  check('[app-jump] IntersectionObserver mit Rückfall in src/app.js gefunden', !!io && !!hoer && !!fn);
  const lauf = (mitIO) => {
    const cls = {}, hoerer = {}, beob = [];
    let gemessen = 0;
    const el = { ergebnis: { getBoundingClientRect: () => { gemessen++; return { top: 100, height: 50 }; } }, jump: { classList: { toggle: (c, an) => { cls[c] = an; } } } };
    const win = { innerHeight: 1000, addEventListener: (e, f) => { hoerer[e] = f; } };
    if (mitIO) win.IntersectionObserver = function (cb, opt) { this.observe = (x) => beob.push({ cb, opt, x }); };
    new Function('window', '$', fn + io + hoer)(win, (id) => el[id]);
    hoerer.scroll({ type: 'scroll' }); hoerer.resize({ type: 'resize' });
    return { cls, beob, gemessen };
  };
  const a = lauf(true);
  check('[app-jump] mit IntersectionObserver: Scrollen misst nicht, Bereich obere 60 %', a.gemessen === 0 && a.beob.length === 1 && a.beob[0].opt.rootMargin === '0px 0px -40% 0px', a);
  a.beob[0].cb([{ boundingClientRect: { top: 700, height: 50 } }]); const unten = a.cls['am-ergebnis'];
  a.beob[0].cb([{ boundingClientRect: { top: -300, height: 50 } }]); const oben = a.cls['am-ergebnis'];
  a.beob[0].cb([{ boundingClientRect: { top: 0, height: 0 } }]);
  check('[app-jump] Ergebnis unten: aus; darüber gescrollt: an; ausgeblendet: aus', unten === false && oben === true && a.cls['am-ergebnis'] === false);
  const b = lauf(false);
  check('[app-jump] ohne IntersectionObserver: Rückfall, scroll und resize messen wie bisher', b.gemessen === 2 && b.beob.length === 0 && b.cls['am-ergebnis'] === true);
}

// ---------- In der App (Verkaufsreife-Prüfung 05.12.2026, Funde 1, 2, 8, 10) ----------
(async () => {
  const s = K.seite({ 'lotse.ack': '1', 'lotse-lang': 'de' }, { breite: 390 }), { w, d } = s;
  await K.warte(80);
  const leer = JSON.parse(JSON.stringify(w.__solo.state()));
  const stelle = (st, id) => { w.__solo.set(Object.assign(JSON.parse(JSON.stringify(leer)), st)); return w.__solo.eval().results.find((r) => r.id === id); };
  // § 7 Abs. 1 Satz 1 Nr. 5 WoGG: Wohngeld läuft schon -> Grundsicherung höchstens „möglich“, Hinweis vorn
  const rentnerin = { gebJahr: 1952, ek1Art: 'rente', ek1Brutto: 1100, ek1Netto: 968, miete: 480, plz: '91207', plzOrt: 'ja', mietstufe: '3', vermoegen: 2000 };
  const ohne = stelle(rentnerin, 'gsa');
  check('[vr-rechnen-1] Rentnerin ohne laufendes Wohngeld: kein Bezugs-Hinweis', !!ohne && ohne.level === 'ja' && !ohne.tx.some((t) => t[0] === 'weg.wgBezug'), ohne && [ohne.level, ohne.tx]);
  const mit = stelle(Object.assign({}, rentnerin, { bezug: { wohngeld: true } }), 'gsa');
  check('[vr-rechnen-1] Rentnerin bezieht Wohngeld: Grundsicherung höchstens „möglich“, Hinweis steht vorn', !!mit && mit.level === 'vielleicht' && mit.tx[0][0] === 'weg.wgBezug', mit && [mit.level, mit.tx]);
  // § 43 Abs. 6, § 50 Abs. 2 SGB VI: Werkstatt und „5 Jahre eingezahlt“ -> nicht „Die Wartezeit ist erfüllt“
  const werk = { gebJahr: 1996, emStd: 'unter3', em5: true, bhPerson: 'erwVor25', gdb: '100', wfbm: true, ek1Art: 'wfbm', ek1Netto: 240, wohnform: 'eltern', vermoegen: 0 };
  const emW = stelle(werk, 'emrente');
  check('[vr-rechnen-2] Werkstatt, 5 Jahre eingezahlt: Erwerbsminderungsrente „möglich“ mit Werkstatt-Hinweis', !!emW && emW.level === 'vielleicht' && emW.tx.some((t) => t[0] === 'emrente.werkstatt') && !emW.tx.some((t) => t[0] === 'emrente.ja'), emW && [emW.level, emW.tx]);
  const emO = stelle(Object.assign({}, werk, { wfbm: false, ek1Art: 'ohne', ek1Netto: '', wohnform: '' }), 'emrente');
  check('[vr-rechnen-2] Ohne Werkstatt, 5 Jahre eingezahlt: „wahrscheinlich“', !!emO && emO.level === 'ja' && emO.tx.some((t) => t[0] === 'emrente.ja'), emO && [emO.level, emO.tx]);
  // § 228 Abs. 4 SGB IX: Wertmarke nur mit H oder Bl kostenlos, nicht mit aG
  check('[vr-rechnen-8] Wertmarke kostenlos: Satz nennt aG nicht', !/aG/.test(DE['t.ausweis.frei']) && /Wertmarke/.test(DE['t.ausweis.frei']), DE['t.ausweis.frei']);
  w.__solo.set(Object.assign(JSON.parse(JSON.stringify(leer)), { gebJahr: 1964, bhPerson: 'erwNach25', gdb: '50', ek1Art: 'lohn', ek1Brutto: 2500, ek1Netto: 1800, miete: 600, mietstufe: '3', vermoegen: 0 }));
  await K.warte(60);
  const sr = d.querySelector('#cards article[data-id="srente"]');
  check('[vr-rechnen-10] Altersrente für schwerbehinderte Menschen: „10,8 %“ mit Komma', !!sr && sr.textContent.includes('10,8 %') && !sr.textContent.includes('10.8'), sr && sr.textContent.slice(0, 300));
  check('keine Skriptfehler', s.errors.length === 0, s.errors);
  console.log(fails ? fails + ' von ' + n + ' FEHLGESCHLAGEN' : 'Zusatzangaben: ' + n + ' Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})();
