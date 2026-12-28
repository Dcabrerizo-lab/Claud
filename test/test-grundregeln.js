// Grundregeln über Zufallsfälle für Abläufe (Qualitätstor, Auftrag David 13.12.2026). Statt einzelner Beispiele gelten Regeln, die für
// JEDEN Fall stimmen müssen; die Fälle erzeugt ein reproduzierbarer Zufall (Startwert in der Ausgabe):
//  (a) Sprache egal: zufällige Haushalte in der fertigen App (dist, JSDOM, alle drei Fassungen) → Fingerabdruck des Ergebnisses
//      (Leistung, Einstufung, Beträge in Euro) auf Deutsch, Arabisch und Türkisch gleich.
//  (b) Weitergabe: ganzer Vorgang (Angaben, Name und Anschrift auch in arabischer Schrift, Fristen, Haken) verschlüsselt eingepackt, als
//      SoLo-Datei und zurück → identischer Inhalt; falscher Code → nie ein Inhalt.
//  (c) Bescheid-Prüfung (Grundsicherungsgeld, Wohngeld, Kinderzuschlag, Grundsicherung im Alter): Bescheid = eigene Rechnung → nie eine
//      Abweichung, kein Grund für einen Widerspruch; ein Betrag gekürzt → immer eine Abweichung.
//      Hängt von der Korrektur im Zweig claude/kette-bescheid ab (test/test-kette-bescheid.js): solange WARTET_AUF_KETTE_BESCHEID = true,
//      meldete dieser Teil Funde nur als Warnung (seit dem Merge: false, Funde sind rot).
//  (d) Widerspruch (erweiterungen/widerspruch.js, alle Arten, Privat = fristwahrend ohne Begründung, Profi = mit Punkten): immer Bescheiddatum,
//      Empfänger, Absender und Datum (oder sichtbarer Platzhalter), nie eine leere Begründungsliste und nie ein leerer Punkt.
// Aufruf: node test/test-grundregeln.js [Anzahl je Teil, Standard 30] (GRUNDREGELN_SEED für einen anderen Startwert)
'use strict';
// Scharf seit 13.12.2026: claude/kette-bescheid ist in diesem Stand (über claude/weitergabe-rueckweg) zusammengeführt
const WARTET_AUF_KETTE_BESCHEID = false;
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const { webcrypto } = require('crypto');
const { zufall } = require('./zufall.js');
const Rules = require('../src/rules.js');
const W = require('../src/weitergabe.js');
const Wid = require('../erweiterungen/widerspruch.js');
const BESCHEID = { sgb2: require('../erweiterungen/bescheid-sgb2.js'), wohngeld: require('../erweiterungen/bescheid-wg.js'), kiz: require('../erweiterungen/bescheid-kiz.js'), gsa: require('../erweiterungen/bescheid-gsa.js') };

const N = Number(process.argv[2]) || Number(process.env.GRUNDREGELN_N) || 30;
const SEED = Number(process.env.GRUNDREGELN_SEED) || 20261213;
let fails = 0, warnungen = 0, n = 0;
const check = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [grundregeln] ' + name + (x === undefined ? '' : ' ' + (typeof x === 'string' ? x : JSON.stringify(x)).slice(0, 600))); } };
const warnOder = (name, c, x) => { if (!WARTET_AUF_KETTE_BESCHEID) return check(name, c, x); n++; if (!c) { warnungen++; console.log('::warning title=Grundregeln (c) wartet auf kette-bescheid::' + name + ' ' + JSON.stringify(x).slice(0, 400)); } };
const DIST = path.join(__dirname, '..', 'dist');
const FASSUNGEN = { start: 'solo-start.html' };

// Zufallshaushalt in der Form der gespeicherten Angaben (wie test/test-einkommen-app.js, test/test-anzeige.js)
function haushalt(rnd) {
  const pick = (a) => a[Math.floor(rnd() * a.length)], geld = (max, s) => Math.round(rnd() * max / s) * s;
  const adults = rnd() < 0.5 ? 1 : 2, kids = pick([0, 0, 1, 2, 3]), kidsU6 = Math.floor(rnd() * (kids + 1));
  const art = () => pick(['lohn', 'lohn', 'rente', 'alg', 'ohne']);
  const e = { adults, kids, kidsU6, kids14: Math.floor(rnd() * (kids - kidsU6 + 1)), young: pick([0, 0, 1]), bezug: {},
    miete: pick([0, geld(900, 10) + 250, geld(1500, 10) + 400]), heizkosten: pick(['', geld(150, 10) + 40]), mietstufe: pick(['', '2', '3', '4', '6']),
    vermoegen: pick([0, geld(9000, 100), 15000, 60000]), gebJahr: pick([1950, 1958, 1962, 1975, 1988, 1999]), bundesland: pick(['', 'BY', 'NW', 'BE']),
    pflegegrad: pick(['', '', '', '1', '3']), ek1Art: art() };
  if (e.ek1Art !== 'ohne') { e.ek1Brutto = pick([450, 603, 1200, 2100, 3400, geld(4000, 10)]); e.ek1Netto = e.ek1Art === 'lohn' || e.ek1Art === 'rente' ? Math.round(e.ek1Brutto * 0.75) : e.ek1Brutto; }
  if (adults === 2) { e.ek2Art = art(); if (e.ek2Art !== 'ohne') { e.ek2Brutto = pick([300, 900, 1800]); e.ek2Netto = Math.round(e.ek2Brutto * 0.8); } }
  return e;
}

function seite(html) {
  const mem = { 'lotse.ack': '1', 'lotse-lang': 'de' }, errors = [];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start', virtualConsole: new VirtualConsole(),
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      w.addEventListener('error', (e) => errors.push(e.message));
    }
  });
  return { w: dom.window, d: dom.window.document, errors };
}
// Fingerabdruck: je Leistung Kennung, Einstufung und die Euro-Beträge der Karte (Ziffern ohne Trennzeichen, sortiert; „1.234,50 €“ = „€1,234.50“)
const ZIFFERN = { '٠': 0, '١': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6, '٧': 7, '٨': 8, '٩': 9, '۰': 0, '۱': 1, '۲': 2, '۳': 3, '۴': 4, '۵': 5, '۶': 6, '۷': 7, '۸': 8, '۹': 9 };
function fingerabdruck(d, w) {
  const karten = [...d.querySelectorAll('#cards article.card')];
  if (!karten.length) return 'eval:' + JSON.stringify(w.__solo.eval().results.map((r) => [r.id, r.level, r.hl]));
  return karten.map((a) => {
    const pill = a.querySelector('.pill'), lv = pill ? [...pill.classList].filter((c) => c !== 'pill').sort().join('.') : '-';
    const txt = a.textContent.replace(/[٠-٩۰-۹]/g, (z) => ZIFFERN[z]).replace(/[⁦-⁩‎‏  ]/g, ' ');
    const euro = (txt.match(/\d[\d.,]*\s?€|€\s?\d[\d.,]*/g) || []).map((x) => x.replace(/\D/g, '')).sort().join('/');
    return a.getAttribute('data-id') + ':' + lv + ':' + euro;
  }).join(' | ');
}

(async () => {
  const t0 = Date.now();
  // ---------- (a) Sprache egal ----------
  for (const f of Object.keys(FASSUNGEN)) {
    const S = seite(fs.readFileSync(path.join(DIST, FASSUNGEN[f]), 'utf8'));
    await new Promise((r) => setTimeout(r, 50));
    const rnd = zufall(SEED + f.length);
    let abw = 0, erste = null, karten = 0;
    const faelle = Array.from({ length: N }, () => haushalt(rnd)), fp = { de: [], ar: [], tr: [] };
    for (const l of ['de', 'ar', 'tr']) {
      S.w.__solo.lang(l);
      for (const e of faelle) { S.w.__solo.set(e); fp[l].push(fingerabdruck(S.d, S.w)); if (l === 'de') karten += S.d.querySelectorAll('#cards article.card').length; await new Promise((r) => setImmediate(r)); }
    }
    faelle.forEach((e, i) => { if (fp.de[i] !== fp.ar[i] || fp.de[i] !== fp.tr[i]) { abw++; if (!erste) erste = { fall: e, de: fp.de[i].slice(0, 300), ar: fp.ar[i].slice(0, 300), tr: fp.tr[i].slice(0, 300) }; } });
    check('(a) ' + f + ': ' + N + ' Zufallshaushalte, Ergebnis (Leistung, Einstufung, Beträge) auf de/ar/tr gleich (Startwert ' + (SEED + f.length) + ')', abw === 0, erste);
    check('(a) ' + f + ': Ergebniskarten wirklich verglichen', f === 'pflege' || karten > N, karten);
    check('(a) ' + f + ': keine Skriptfehler', S.errors.length === 0, S.errors.slice(0, 3).join(' | '));
    S.w.close();
  }

  // ---------- (b) Weitergabe hin und zurück ----------
  {
    const rnd = zufall(SEED + 11), pick = (a) => a[Math.floor(rnd() * a.length)];
    const NAMEN = ['Erika Muster', 'فاطمة الأحمد', 'Ayşe Yılmaz', 'Олена Коваль', 'Zoë-Marie Ö\'Brien', '<b>X</b> & "Y"'];
    let falsch = 0, gleich = 0, erste = null, codeFehler = 0;
    const NB = Math.max(6, Math.round(N / 3));
    for (let i = 0; i < NB; i++) {
      const s = haushalt(rnd), p = { name: pick(NAMEN), strasse: 'Musterweg ' + (1 + Math.floor(rnd() * 99)), ort: pick(['90542 Eckental', '10115 Berlin', '']) };
      const daten = { 'lotse.state': JSON.stringify({ s, p, e: true }) };
      if (rnd() < 0.6) daten['lotse.fristliste'] = JSON.stringify({ v: 1, e: Array.from({ length: 1 + Math.floor(rnd() * 4) }, (_, k) => ({ id: 'f' + k, art: 'widerspruch', datum: '2026-12-' + String(10 + k).padStart(2, '0'), titel: pick(['Wohngeld', 'Jobcenter', 'Pflegekasse']) })) });
      if (rnd() < 0.5) daten['lotse.haken'] = JSON.stringify({ ['u' + i]: true });
      const inhalt = W.vorgangBauen(daten, {}, { name: pick(NAMEN), datum: '2026-12-13', l: pick(['de', 'ar', 'tr']) });
      if (!inhalt) { falsch++; erste = erste || { grund: 'nichts gebaut', daten }; continue; }
      const soll = W.pruefen(inhalt);
      const code = W.codeVorschlag();
      const datei = W.datei(await W.packen(inhalt, code));
      const zurueck = await W.auspacken(W.ausDatei(datei), code.toLowerCase().replace(/-/g, ' '));
      if (JSON.stringify(zurueck) === JSON.stringify(soll) && soll.daten['lotse.state'] === inhalt.daten['lotse.state']) gleich++; else { falsch++; erste = erste || { soll, zurueck }; }
      try { await W.auspacken(W.ausDatei(datei), W.codeVorschlag()); codeFehler++; } catch (e) { /* richtig: falscher Code öffnet nichts */ }
    }
    check('(b) Weitergabe: ' + NB + ' zufällige ganze Vorgänge hin und zurück → identischer Inhalt (Angaben, Name/Anschrift, Fristen, Haken)', falsch === 0 && gleich === NB, erste);
    check('(b) Weitergabe: falscher Code öffnet nie einen Vorgang', codeFehler === 0, codeFehler);
  }

  // ---------- (c) Bescheid-Prüfung ----------
  {
    const rnd = zufall(SEED + 23), pick = (a) => a[Math.floor(rnd() * a.length)], geld = (max, s) => Math.round(rnd() * max / s) * s;
    const fall = {
      sgb2: () => ({ personen: [{ rolle: 'erw', alter: pick([25, 34, 50]), brutto: pick([0, 0, 520, 1000, 1500]), netto: 0 }].map((x) => Object.assign(x, { netto: Math.round(x.brutto * 0.8) })).concat(rnd() < 0.4 ? [{ rolle: 'erw', alter: 40 }] : [], Array.from({ length: pick([0, 1, 2]) }, () => ({ rolle: 'kind', alter: pick([2, 6, 9, 15, 19]) }))), miete: { tatsaechlich: geld(600, 10) + 300, heizung: geld(120, 10) + 40 } }),
      wohngeld: () => ({ personen: pick([1, 2, 3, 4]), stufe: pick([1, 3, 5]), bruttokalt: geld(500, 10) + 300, mitglieder: [{ art: pick(['lohn', 'rente']), brutto: geld(1600, 10) + 600 }] }),
      // Zeitraum bekannt (vor oder nach dem Wechsel des Höchstbetrags); ohne ihn heißt es ab Dezember 2026 „bitte prüfen“ (test-kiz.js [kiz-2027])
      kiz: () => Object.assign(rnd() < 0.5 ? { datum: '2026-09-08' } : { datum: '2027-03-02', zeit: { von: '2027-01-01', bis: '2027-06-30' } }, { eltern: [{ brutto: geld(1500, 10) + 900, netto: 0 }].map((x) => Object.assign(x, { netto: Math.round(x.brutto * 0.78) })), kinder: Array.from({ length: pick([1, 2, 3]) }, () => ({ alter: pick([3, 8, 12, 16]) })), wohnkosten: geld(500, 10) + 450 }),
      gsa: () => ({ personen: [{ renteNetto: geld(900, 10) + 300 }].concat(rnd() < 0.3 ? [{ renteNetto: geld(500, 10) }] : []), miete: { tatsaechlich: geld(400, 10) + 300, heizung: geld(90, 10) + 40 } })
    };
    const abweichend = (r) => (r.posten || []).filter((p) => p.wirkung && p.wirkung !== 'passt' && p.wirkung !== 'info').concat(r.zahlbetrag && r.zahlbetrag.diff ? [{ key: 'zahlbetrag', wirkung: 'diff' }] : []);
    for (const art of Object.keys(BESCHEID)) {
      const B = BESCHEID[art];
      let erfunden = null, ueberseh = null, geprueft = 0;
      for (let i = 0; i < N; i++) {
        const f = fall[art]();
        // Bescheid = eigene Rechnung: alle erwarteten Posten (zwei Runden, weil manche Posten erst mit einem Eintrag erscheinen)
        let bescheid = {};
        for (let runde = 0; runde < 3; runde++) {
          const r = B.pruefe(Object.assign({}, f, { bescheid }), Rules);
          const rr = r.rechnung || {};
          if (art === 'wohngeld') bescheid = Object.assign({ miete: rr.miete, einkommen: rr.einkommen, wohngeld: rr.wohngeld }, bescheid);
          if (art === 'kiz') bescheid = Object.assign({ kiz: rr.kiz }, bescheid);
          if (r.erwartet && r.erwartet.zahlbetrag != null && bescheid.zahlbetrag == null) bescheid.zahlbetrag = r.erwartet.zahlbetrag;
          (r.posten || []).forEach((p) => { if (p.key && typeof p.erwartet === 'number' && bescheid[p.key] == null) bescheid[p.key] = p.erwartet; });
        }
        const r1 = B.pruefe(Object.assign({}, f, { bescheid }), Rules);
        geprueft++;
        if ((abweichend(r1).length || (r1.gruende || []).length) && !erfunden) erfunden = { fall: f, bescheid, abw: abweichend(r1).map((p) => p.key + ':' + p.wirkung), gruende: (r1.gruende || []).map((g) => g.key) };
        // ein Betrag gekürzt (Leistung, Regelbedarf, Unterkunft …): mindestens 30 € und 15 % weniger
        const kandidaten = Object.keys(bescheid).filter((k) => typeof bescheid[k] === 'number' && bescheid[k] >= 60 && k !== 'einkommen' && k !== 'formel');
        if (!kandidaten.length) continue;
        const k = pick(kandidaten), gekuerzt = Object.assign({}, bescheid, { [k]: Math.round((bescheid[k] * 0.85 - 30) * 100) / 100 });
        const r2 = B.pruefe(Object.assign({}, f, { bescheid: gekuerzt }), Rules);
        if (!abweichend(r2).length && !ueberseh) ueberseh = { fall: f, gekuerzt: k, von: bescheid[k], auf: gekuerzt[k] };
      }
      warnOder('(c) ' + art + ': Bescheid = eigene Rechnung → nie eine Abweichung, kein Widerspruchsgrund (' + geprueft + ' Fälle)', !erfunden, erfunden);
      warnOder('(c) ' + art + ': ein Betrag gekürzt → immer eine Abweichung', !ueberseh, ueberseh);
    }
  }

  // ---------- (d) Widerspruch: Pflichtangaben, nie leere Begründung ----------
  {
    const rnd = zufall(SEED + 37), pick = (a) => a[Math.floor(rnd() * a.length)];
    const ARTEN = ['sgb2', 'wohngeld', 'kiz', 'gsa', 'pflege'];
    const punkteVon = (art) => {
      if (art === 'pflege') return pick([[], ['4.1.1 Positionswechsel im Bett: im Gutachten „selbständig“, tatsächlich „überwiegend unselbständig“. Nachts zweimal Hilfe.'], ['a', 'b c']]);
      const B = BESCHEID[art] || BESCHEID.sgb2;
      const r = art === 'sgb2' ? B.pruefe({ personen: [{ rolle: 'erw', alter: 34, brutto: 1000, netto: 800 }, { rolle: 'kind', alter: 4 }], miete: { tatsaechlich: 700, heizung: 100 }, bescheid: { regel: 900, mehrAE: 50, kdu: 700, einkommen: 600, kindergeld: 259, zahlbetrag: 800 } }, Rules) : null;
      return r ? pick([Wid.punkteSGB2(r), [], Wid.punkteSGB2(r).slice(0, 1)]) : pick([[], ['Die Miete ist zu niedrig angesetzt (§ 11 WoGG): 650 € statt 590 €.']]);
    };
    const leer = [], fehlt = [];
    for (let i = 0; i < Math.max(60, N * 4); i++) {
      const art = pick(ARTEN), profi = rnd() < 0.5;
      const absender = pick([{ name: 'Erika Muster', strasse: 'Musterweg 1', ort: '90542 Eckental' }, { name: 'فاطمة الأحمد', strasse: '', ort: '10115 Berlin' }, {}]);
      const stelle = pick([{ name: 'Jobcenter Erlangen-Höchstadt', strasse: 'Musterstr. 2', ort: '91052 Erlangen' }, { name: 'Pflegekasse' }, {}]);
      const w = { art, absender, stelle, bescheidDatum: pick(['2026-11-20', '2026-12-01', '']), heute: '2026-12-13', zeichen: pick(['', '123A456']),
        punkte: profi ? punkteVon(art) : [], fristwahrend: !profi, ueberpruefung: rnd() < 0.15, hilfsweise44: rnd() < 0.2, akteneinsicht: rnd() < 0.3, unterlagenNachreichen: rnd() < 0.3,
        vertreten: art === 'pflege' && rnd() < 0.3 ? { person: pick(['Max Muster, geb. 01.01.1940', '']) } : undefined,
        pflege: art === 'pflege' ? { pgBescheid: pick([1, 2, 3]), pgZiel: pick([null, 3, 4]) } : undefined };
      const t = Wid.text(w), zeilen = t.split('\n');
      const fall = { art, profi, w: JSON.stringify(w).slice(0, 300) };
      // Pflichtangaben: Absender, Empfänger, Datum, Bescheiddatum – jeweils der Wert oder ein sichtbarer Platzhalter
      if (absender.name ? !t.startsWith(absender.name) : !t.startsWith('[Name, Anschrift]')) fehlt.push(['Absender', fall]);
      if (stelle.name ? !t.includes('\n' + stelle.name) : !/\[(Stelle|Pflegekasse), Anschrift\]/.test(t)) fehlt.push(['Empfänger', fall]);
      if (!t.includes('13.12.2026')) fehlt.push(['Datum', fall]);
      const bd = w.bescheidDatum ? w.bescheidDatum.split('-').reverse().join('.') : '…';
      if (!t.includes('vom ' + bd)) fehlt.push(['Bescheiddatum', fall]);
      if (!/Mit freundlichen Grüßen/.test(t) || !/_{10,}/.test(t)) fehlt.push(['Unterschrift', fall]);
      // nie leere Begründungsliste: nach „Insbesondere:“ / „Folgende Kriterien …:“ steht Punkt 1 mit Text; kein Punkt ohne Text
      const kopf = zeilen.findIndex((z) => /Insbesondere:$|zu niedrig bewertet:$/.test(z));
      if (kopf >= 0 && !(zeilen.slice(kopf + 1).find((z) => z.trim()) || '').match(/^1\. \S/)) leer.push(['Liste ohne Punkt', fall]);
      if (zeilen.some((z) => /^\d+\.\s*$/.test(z))) leer.push(['leerer Punkt', fall]);
      if (!profi && /^\d+\. /m.test(t) && !w.pflege) leer.push(['Privat mit Begründungspunkten', fall]);
    }
    // Robustheit: leere oder nur aus Leerzeichen bestehende Punkte (z. B. gelöschte eigene Beschreibung) werden nie zu „1. “
    for (const art of ARTEN) for (const punkte of [[''], ['  '], ['', 'Grund A'], [null, 'Grund B']]) {
      const t = Wid.text({ art, absender: {}, stelle: {}, bescheidDatum: '2026-12-01', heute: '2026-12-13', punkte, pflege: art === 'pflege' ? { pgBescheid: 2 } : undefined });
      if (t.split('\n').some((z) => /^\d+\.\s*$/.test(z))) leer.push(['leerer Punkt bei Eingabe ' + JSON.stringify(punkte), { art }]);
      const kopf = t.split('\n').findIndex((z) => /Insbesondere:$|zu niedrig bewertet:$/.test(z));
      if (kopf >= 0 && !(t.split('\n').slice(kopf + 1).find((z) => z.trim()) || '').match(/^1\. \S/)) leer.push(['Liste ohne Punkt bei Eingabe ' + JSON.stringify(punkte), { art }]);
    }
    check('(d) Widerspruch: immer Absender, Empfänger, Datum, Bescheiddatum, Unterschrift (Wert oder Platzhalter)', !fehlt.length, fehlt.slice(0, 3));
    check('(d) Widerspruch: nie leere Begründungsliste, nie ein leerer Punkt, Privat ohne Begründung', !leer.length, leer.slice(0, 3));
  }

  console.log('[grundregeln] ' + n + ' Regeln geprüft in ' + Math.round((Date.now() - t0) / 1000) + ' s' + (warnungen ? ', ' + warnungen + ' Warnung(en) in (c) (wartet auf kette-bescheid)' : '') + (fails ? ', ' + fails + ' FEHLER' : ', alle erfüllt'));
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
