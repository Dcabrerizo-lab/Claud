// SoLo Pflege & Rente, Auftrag „alles auf grün“ (Verkaufsreife-Prüfung Pflege 05.12.2026: Rechnen Funde 4 bis 7 und 9, Sprachen F1/F2, Recht R2/R5)
// 1. Drei Zusatzfragen im kurzen Fragepfad: Pflege zu Hause oder im Heim, Erwerbsminderung auf Dauer oder auf Zeit, Paar beide im Rentenalter.
//    Folgen in den Regeln: im Heim kein Pflegegeld (§§ 37, 43 SGB XI), befristet keine Grundsicherung bei Erwerbsminderung (§ 41 Abs. 3 SGB XII),
//    Paar mit jüngerer Person höchstens „möglich“. Ohne diese Angaben rechnet alles wie vorher (SoLo unverändert).
// 2. Hinweis auf das Jobcenter unter den Karten, wenn die Regeln Grundsicherungsgeld „wahrscheinlich“ oder „möglich“ ergeben (ohne Betrag).
// 3. Kindergeld für erwachsene Kinder mit Behinderung auch ohne „Kinder unter 25“ (§ 32 Abs. 4 Satz 1 Nr. 3 EStG).
// 4. Paschtu und Somali nicht in der Sprachwahl der Variante; gespeicherte Wahl → Deutsch mit Hinweis in Sie-Form. SoLo behält 13 Sprachen.
// 5. „Mit Claude auswerten“ bleibt in der Variante aus, auch wenn die Seite in Claude läuft.
// 6. Widerspruch gegen den Pflegebescheid nur fristwahrend ohne Begründung, Höherstufung als reiner Antrag, dazu die Liste für die Beratung.
// Aufruf: node test/test-variante-gruen.js
'use strict';
const { JSDOM } = require('jsdom');
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const build = require(path.join(ROOT, 'scripts', 'build.js'));
const Rules = require(path.join(ROOT, 'src', 'rules.js'));
const Widerspruch = require(path.join(ROOT, 'erweiterungen', 'widerspruch.js'));

let fails = 0, n = 0;
const check = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : JSON.stringify(x)); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));
const lade = (variante, opt) => {
  const o = opt || {}, store = o.store || {}, errors = [];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + build.render({ variante }).html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.org/',
    beforeParse(w) {
      w.__SOLO_TEST__ = true;
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
      if (o.claude) w.claude = { use: () => Promise.resolve({ limits: () => Promise.resolve({ images: 1 }) }) }; // Seite läuft in Claude: Bild-Auswertung wäre möglich
    }
  });
  return { w: dom.window, d: dom.window.document, $: (id) => dom.window.document.getElementById(id), store, errors };
};
const karte = (out, id) => out.results.find((r) => r.id === id);
// „Ich habe einen Brief bekommen“ → Pflegekasse → selbst eintragen (baut die Felder der Gutachten-Prüfung)
const oeffnePk = async (a) => { a.$('goBriefe').click(); await warte(10); a.$('brief-pk').click(); await warte(10); if (a.$('elSelbst')) a.$('elSelbst').click(); await warte(20); };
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

// ---------- Oberfläche der Variante ----------
(async () => {
  const P = lade('pflege', { claude: true });
  const { w, d, $ } = P;
  await warte(40);
  check('Variante: keine Skriptfehler beim Laden', P.errors.length === 0, P.errors);
  const V = w.__soloVariante, de0 = new Function('module', build.i18nSource(build.variante('pflege')) + ';return I18N;')({}).de;
  // 4. Sprachen
  const wahl = [...d.querySelectorAll('#lang option')].map((e) => e.value), wahlOben = []; // Sprachknopf oben entfällt (13.12.2026)
  check('[gr-sprachen] Sprachwahl der Variante: ohne Paschtu und Somali', wahl.length >= 11 && !wahl.includes('ps') && !wahl.includes('so') && wahl.includes('fa-AF') && wahl.includes('ar') && !wahlOben.includes('ps') && !wahlOben.includes('so'), [wahl, wahlOben]);
  check('Variante: keine Sprachdaten für Paschtu und Somali im Paket', !w.eval('typeof I18N.ps') .includes('object') && w.eval('typeof I18N.so') === 'undefined' && w.eval('typeof I18N["fa-AF"]') === 'object');
  check('Bau: SPRACHEN_AUS ["ps","so"] nur in der Variante', build.variante('pflege').umfang.sprachenAus.join() === 'ps,so' && !(build.variante('solo').umfang.sprachenAus || []).length && !(build.variante('solo', 'start').umfang.sprachenAus || []).length);
  // 5. Claude
  check('[gr-claude] Variante: „Mit Claude auswerten“ bleibt verborgen, auch wenn die Seite in Claude läuft', !!$('sc-claudeBox') && $('sc-claudeBox').hidden === true);
  check('Variante: Sätze zu Claude im Datenschutz-Hinweis ausgeblendet', $('legalClaude').hidden && $('legalClaudeSatz').hidden);
  // 1. Fragen
  const FR = V.fragen(w.Schritte.FRAGEN.slice()), ids = FR.map((f) => f.id), fr = (id) => FR.find((f) => f.id === id);
  check('Frage „zu Hause oder Heim“ direkt nach dem Pflegegrad', ids.indexOf('pflegeOrt') === ids.indexOf('pflegegrad') + 1);
  check('Frage „auf Dauer“ direkt nach der Erwerbsminderung', ids.indexOf('emDauer') === ids.indexOf('emStd') + 1);
  check('Frage „beide im Rentenalter“ direkt nach dem Geburtsjahr', ids.indexOf('paarAlter') === ids.indexOf('gebJahr') + 1);
  w.__solo.set({}); const leer = JSON.parse(JSON.stringify(w.__solo.state()));
  const st = (x) => Object.assign(JSON.parse(JSON.stringify(leer)), x);
  check('Heim-Frage nur mit Pflegegrad 1 bis 5', !fr('pflegeOrt').wenn(st({})) && !fr('pflegeOrt').wenn(st({ pflegegrad: 'antrag' })) && fr('pflegeOrt').wenn(st({ pflegegrad: '1' })) && fr('pflegeOrt').wenn(st({ pflegegrad: '5' })));
  check('Heim-Frage: zwei Antworten', JSON.stringify(fr('pflegeOrt').opts.map((o) => o[0])) === '["zuhause","heim"]');
  check('Dauer-Frage nur bei voller Erwerbsminderung unter der Altersgrenze, nicht in der Werkstatt', fr('emDauer').wenn(st({ gebJahr: 1975, emStd: 'unter3' })) && !fr('emDauer').wenn(st({ gebJahr: 1975, emStd: '3bis6' })) && !fr('emDauer').wenn(st({ gebJahr: 1975, emStd: 'unter3', wfbm: true })) && !fr('emDauer').wenn(st({ gebJahr: 1945, emStd: 'unter3' })));
  check('Dauer-Frage und Paar-Frage mit „weiß nicht“', fr('emDauer').opts.some((o) => o[0] === 'weiss') && fr('paarAlter').opts.some((o) => o[0] === 'weiss'));
  check('Paar-Frage nur beim Paar mit ältester Person im Rentenalter', fr('paarAlter').wenn(st({ adults: 2, gebJahr: 1950 })) && !fr('paarAlter').wenn(st({ adults: 1, gebJahr: 1950 })) && !fr('paarAlter').wenn(st({ adults: 2, gebJahr: 1980 })) && !fr('paarAlter').wenn(st({ adults: 2 })));
  check('Paar, beide im Rentenalter: keine Frage zur Erwerbsminderung mehr', !fr('emStd').wenn(st({ adults: 2, gebJahr: 1950, paarAlter: 'ja' })) && fr('emStd').wenn(st({ adults: 2, gebJahr: 1950, paarAlter: 'nein' })) && fr('emStd').wenn(st({ adults: 2, gebJahr: 1950 })));
  ['sux.q.ort', 'sux.h.ort', 'sux.a.ortHaus', 'sux.a.ortHeim', 'sux.q.emDauer', 'sux.h.emDauer', 'sux.a.emDauerJa', 'sux.a.emDauerNein', 'sux.q.paarAlter', 'sux.h.paarAlter', 'sux.a.paarJa', 'sux.a.paarNein', 'sux.h.bhPerson', 'sux.jc.hinweis', 'sux.hoeher.text',
    't.pflege.heim', 't.pflege.heim1', 't.pflegeplus.heim', 't.hzp.heimKasse', 't.gsa.pflegeheim', 't.wohngeld.pflegeheim', 't.gsa.emBefristet', 't.gsa.paarWeiss'].forEach((k) => {
    check('Text ' + k + ' vorhanden, ohne Du', typeof de0[k] === 'string' && de0[k].length > 3 && !/(^|[^\wäöüß])(du|dich|dir|dein\w*)(?![\wäöüß])/i.test(de0[k]), de0[k]);
  });
  check('Fragen kurz und in Sie-Form', /Sie/.test(de0['sux.q.paarAlter']) && ['sux.q.ort', 'sux.q.emDauer', 'sux.q.paarAlter'].every((k) => de0[k].length <= 60 && /\?$/.test(de0[k])));
  const soloDe = new Function('module', build.i18nSource(build.variante('solo')) + ';return I18N;')({}).de;
  check('SoLo: Texte der Zusatzfragen nicht im Paket', !('sux.q.ort' in soloDe) && !('t.pflege.heim' in soloDe));
  // Oberfläche: Heim
  const rentnerin = { gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 1000, ek1Netto: 880, miete: 520, heizkosten: 80, mietstufe: '4', vermoegen: 0, bundesland: 'BY' };
  w.__solo.set(st({ ...rentnerin, pflegegrad: '3', pflegeOrt: 'heim' })); await warte(40);
  const cPf = d.querySelector('#cards article[data-id="pflege"]'), cHz = d.querySelector('#cards article[data-id="hzp"]');
  check('Oberfläche, Heim: Karte Pflegegeld nicht „Wahrscheinlich“', !!cPf && !cPf.querySelector('.pill.ja') && cPf.textContent.includes('1.319'), cPf && cPf.textContent.slice(0, 200));
  check('Oberfläche, Heim: Karte Hilfe zur Pflege nennt Heimbetrag und Zuschlag', !!cHz && cHz.textContent.includes('1.319') && cHz.textContent.includes('15 %') && cHz.textContent.includes('75 %'), cHz && cHz.textContent.slice(0, 300));
  check('Oberfläche: kein unersetzter Platzhalter', !/\{\w+\}/.test($('cards').textContent), ($('cards').textContent.match(/\{\w+\}/g) || []).slice(0, 5));
  w.__solo.set(st({ ...rentnerin, pflegegrad: '3', pflegeOrt: 'heim', emStd: '', adults: 1 })); await warte(20);
  w.__solo.set(st({ ...rentnerin, pflegegrad: '', pflegeOrt: 'heim' })); await warte(40);
  check('Ohne Pflegegrad wird die Heim-Angabe gelöscht', !w.__solo.state().pflegeOrt, w.__solo.state().pflegeOrt);
  // 2. Jobcenter-Hinweis
  const teil = { gebJahr: 1975, emStd: '3bis6', em5: true, ek1Art: 'rente', ek1Brutto: 455, ek1Netto: 400, miete: 450, mietstufe: '3', vermoegen: 0 };
  w.__solo.set(st(teil)); await warte(40);
  const gg = karte(w.__solo.eval(), 'ggeld');
  check('Teilweise Erwerbsminderung, Rente 400 €: Regeln ergeben Grundsicherungsgeld', gg.level === 'ja' || gg.level === 'vielleicht', gg.level);
  check('… Karte Grundsicherungsgeld bleibt in der Variante weg', !d.querySelector('#cards article[data-id="ggeld"]'));
  check('[gr-jobcenter] … Hinweis auf das Jobcenter unter den Karten, ohne Betrag', !!$('varJcHinweis') && $('varJcHinweis').textContent === de0['sux.jc.hinweis'] && !/€/.test($('varJcHinweis').textContent) && /§ 7 Abs\. 4 SGB II/.test($('varJcHinweis').textContent) && /Jobcenter/.test($('varJcHinweis').textContent) && /kann/.test($('varJcHinweis').textContent));
  w.__solo.set(st(rentnerin)); await warte(40);
  check('Rentnerin über der Altersgrenze: kein Jobcenter-Hinweis', !$('varJcHinweis'));
  w.__solo.set(st({ adults: 2, gebJahr: 1956, ek1Art: 'rente', ek1Brutto: 1000, ek1Netto: 880, ek2Art: 'ohne', miete: 600, mietstufe: '3', vermoegen: 0, paarAlter: 'ja' })); await warte(40);
  check('Paar, beide im Rentenalter: kein Jobcenter-Hinweis', !$('varJcHinweis'));
  w.__solo.set(st({ adults: 2, gebJahr: 1956, ek1Art: 'rente', ek1Brutto: 1000, ek1Netto: 880, ek2Art: 'ohne', miete: 600, mietstufe: '3', vermoegen: 0, paarAlter: 'nein' })); await warte(40);
  check('Paar, eine Person jünger: Jobcenter-Hinweis', !!$('varJcHinweis'));
  // 3. Kindergeld für erwachsene Kinder mit Behinderung über 25
  w.__solo.set(st({ ...rentnerin, bhPerson: 'erwVor25', gdb: '100' })); await warte(40);
  const kg = karte(V.filter(w.__solo.eval()), 'kgBeh');
  check('[gr-kgbeh] Rentnerin mit erwachsenem Kind mit Behinderung (ohne „Kinder unter 25“): Karte Kindergeld „möglich“', !!kg && kg.level === 'vielleicht' && !!d.querySelector('#cards article[data-id="kgBeh"]'), kg && kg.level);
  check('Hinweis zur Frage nennt „älter als 25“ und „vor dem 25. Geburtstag“', fr('bhPerson').h === 'sux.h.bhPerson' && /vor dem 25\. Geburtstag/.test(de0['sux.h.bhPerson']) && /älter als 25 Jahre/.test(de0['sux.h.bhPerson']));
  w.__solo.set(st({ ...rentnerin, bhPerson: 'erwNach25', gdb: '100' })); await warte(40);
  check('Behinderung erst nach dem 25. Geburtstag: keine Karte Kindergeld', !d.querySelector('#cards article[data-id="kgBeh"]'));
  // 6. Widerspruch und Höherstufung in der Oberfläche
  check('Prüfpaket kennt die Variante', w.SoloMehr.variante === 'pflege');
  await oeffnePk(P);
  $('pf-name').value = 'Erika Muster'; $('pf-datum').value = '2026-11-28'; $('pf-art-w').checked = true; $('pf-art-w').dispatchEvent(new w.Event('change', { bubbles: true }));
  $('pf-wid-plus').click(); await warte(10);
  const zeile = $('pf-wid-liste').lastElementChild; zeile.querySelector('textarea').value = 'Sie braucht jeden Morgen Hilfe beim Waschen.';
  const sel = zeile.querySelectorAll('select'); sel[sel.length - 1].value = '2';
  check('Karte: Haken heißt „In die Liste für die Beratung aufnehmen“', /In die Liste für die Beratung aufnehmen/.test(zeile.textContent) && !/In das Schreiben aufnehmen/.test(zeile.textContent));
  check('Knopf „Liste für die Beratung“ sichtbar', !!$('pf-ber-mach') && !$('pf-ber-mach').hidden);
  $('pf-wid-mach').click(); await warte(20);
  const brief = $('pf-wid-text').value;
  check('[gr-widerspruch] Oberfläche: Widerspruch fristwahrend ohne Begründung', /hiermit lege ich Widerspruch/.test(brief) && /Die Begründung reiche ich nach\./.test(brief) && !/Begründung:|Waschen|Pflegegrad \d|zu niedrig|Punkte/.test(brief), brief);
  check('Oberfläche: Hinweis „hat noch keine Begründung … Beratungsstelle“, kein errechneter Pflegegrad', /noch keine Begründung/.test($('pf-frist').textContent) && /Beratungsstelle/.test($('pf-frist').textContent) && !/ergäbe|Punkte-Rechnung/.test($('pf-frist').textContent), $('pf-frist').textContent);
  $('pf-ber-mach').click(); await warte(20);
  const liste = $('pf-ber-text').value;
  check('Oberfläche: Liste für die Beratung mit der eigenen Beschreibung', !$('pf-ber').hidden && /^Das sollte eine Beratung prüfen: Widerspruch/.test(liste) && liste.includes('Sie braucht jeden Morgen Hilfe beim Waschen.') && !/Punkte|zu niedrig|ergäbe/.test(liste), liste);
  $('pf-art-h').checked = true; $('pf-art-h').dispatchEvent(new w.Event('change', { bubbles: true })); await warte(10);
  $('pf-wid-mach').click(); await warte(20);
  const antrag = $('pf-wid-text').value;
  check('[gr-hoeherstufung] Oberfläche: Höherstufung als reiner Antrag', /Antrag auf Höherstufung des Pflegegrades/.test(antrag) && /ich beantrage die Höherstufung/.test(antrag) && !/Folgendes hat sich verändert|Waschen|Pflegegrad \d/.test(antrag), antrag);
  check('Oberfläche: Hinweis zur Höherstufung ohne errechneten Pflegegrad', /keine Begründung/.test($('pf-frist').textContent) && !/ergäbe|Punkte-Rechnung/.test($('pf-frist').textContent), $('pf-frist').textContent);
  check('Variante: keine Skriptfehler am Ende', P.errors.length === 0, P.errors);

  // 4. Gespeicherte Sprache Paschtu / Somali → Deutsch mit Hinweis in Sie-Form
  for (const l of ['ps', 'so']) {
    const G = lade('pflege', { store: { 'lotse-lang': l } }); await warte(40);
    const hin = G.$('sprachFehler');
    check('Gespeicherte Sprache ' + l + ': App zeigt Deutsch, Deutsch ist gespeichert', G.$('app').getAttribute('lang') === 'de' && G.store['lotse-lang'] === 'de', [G.$('app').getAttribute('lang'), G.store['lotse-lang']]);
    check('Gespeicherte Sprache ' + l + ': kurzer Hinweis in Sie-Form', !!hin && hin.getAttribute('data-sprache-aus') === l && /Die App zeigt Deutsch\. Sie können in den Einstellungen eine andere Sprache wählen\./.test(hin.textContent) && !/\b(Du|du)\b/.test(hin.textContent), hin && hin.textContent);
    check('Gespeicherte Sprache ' + l + ': keine Skriptfehler', G.errors.length === 0, G.errors);
    G.w.close();
  }
  w.close();

  // ---------- SoLo bleibt unverändert ----------
  const S = lade('solo', { store: { 'lotse-lang': 'ps' }, claude: true }); await warte(60);
  check('SoLo: keine Skriptfehler', S.errors.length === 0, S.errors);
  check('SoLo: gespeichertes Paschtu bleibt, kein Hinweis', S.store['lotse-lang'] === 'ps' && !(S.$('sprachFehler') && S.$('sprachFehler').getAttribute('data-sprache-aus')));
  check('SoLo: 13 Sprachen im Paket', ['ps', 'so', 'fa-AF', 'ar', 'en'].every((l) => S.w.eval('typeof I18N[' + JSON.stringify(l) + ']') === 'object'));
  check('SoLo: „Mit Claude auswerten“ erscheint weiter, wenn die Seite in Claude läuft', !!S.$('sc-claudeBox') && S.$('sc-claudeBox').hidden === false);
  check('SoLo: Prüfpaket kennt die Variante „solo“', S.w.SoloMehr.variante === 'solo');
  await oeffnePk(S);
  S.$('pf-art-w').checked = true; S.$('pf-art-w').dispatchEvent(new S.w.Event('change', { bubbles: true }));
  S.$('pf-wid-mach').click(); await warte(20);
  // Seit der Vertriebsreife-Prüfung 12.12.2026 (Recht ROT): auch SoLo ohne Profi-Lizenz nur fristwahrend (test/test-vertriebsreife-app.js)
  check('SoLo ohne Profi-Lizenz: Pflege-Widerspruch fristwahrend wie in der Pflege-App, Knopf „Liste für die Beratung“', /Die Begründung reiche ich nach\./.test(S.$('pf-wid-text').value) && !/Begründung:/.test(S.$('pf-wid-text').value) && S.$('pf-ber-mach').hidden === false, S.$('pf-wid-text').value.slice(0, 600));
  S.w.close();
  fs.existsSync(ROOT); // (keine Dateien geschrieben)
  console.log(fails ? fails + ' von ' + n + ' Prüfungen fehlgeschlagen' : 'Variante Pflege, „alles auf grün“ (Fragen, Karten, Sprachen, Schreiben): alle ' + n + ' Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
