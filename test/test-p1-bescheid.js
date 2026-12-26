// [p1-…] Paket 1 „Brief prüfen / Bescheid prüfen“ (Vertriebsfassung, 21.12.2026): Korrekturen an Jobcenter (bs), Sozialamt (ga), Wohngeld (wg), Kinderzuschlag (kz).
// Je Fehlerart ein eingebauter Fehler, der gefunden wird, und eine Gegenprobe ohne Fehler (nie ein erfundener Grund, nie eine falsche Zahl).
// p1-leer (leere Felder nie „passt“), p1-zeilen („Unterkunft“/„Heizung“ getrennt), p1-null (Zahlbetrag 0 €: kein Wohnkosten-Grund ohne Geld),
// p1-aufr (Aufrechnung ist kein „zu wenig“), p1-tats („Tatsächliche Kosten“ nur mit passendem Gesamtbedarf), p1-kiz-rund (§ 11 Abs. 2 BKGG),
// p1-wg-ae / p1-wg-hoechst (Wohngeld), p1-bg / p1-spalten / p1-kiz-kind (Lesen), p1-zeitraum (kurze Bewilligung), p1-ersetzen / p1-frist (zweites
// Schreiben, zweite Frist), p1-haken („nicht geprüft“ nach dem Haken), p1-hlu (Hilfe zum Lebensunterhalt), p1-mind („mindestens“ bei möglichem Unterhaltsvorschuss).
// Aufruf: UMFANG=start node scripts/build.js && node test/test-p1-bescheid.js
'use strict';
process.env.TZ = process.env.TZ || 'Europe/Berlin';
const K = require('./kette-hilfe.js'), T = require('./profi-testlizenz.js'), B = require('./kette-bescheid/briefe.js'), R = require('../src/rules.js');
const L = require('../erweiterungen/brief-lesen.js'), S2 = require('../erweiterungen/bescheid-sgb2.js'), KZ = require('../erweiterungen/bescheid-kiz.js'), W = require('../erweiterungen/bescheid-wg.js');
const WS = require('../erweiterungen/widerspruch.js');
const { ck, ende } = K.pruefer('p1');
const RB = R.RULES.regelbedarf.alleinstehend, eu = (x) => x.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), r2 = (x) => Math.round(x * 100) / 100;
const DAT = '20.12.2026', KOPF = `Jobcenter Musterstadt\nBG-Nummer: 73514//0012345\nDatum: 10.12.2026\nBewilligungsbescheid über Leistungen zur Sicherung des Lebensunterhalts nach dem SGB II\n`;
const SA_KOPF = (leistung) => `Stadt Musterstadt, Sozialamt\nAktenzeichen: 50-GS-4711\nDatum: 10.12.2026\nBescheid über ${leistung} nach dem SGB XII\n`;
const lj = (t) => L.lies(KOPF + t, 'jc');

async function app(check, p, text, o) {
  o = o || {};
  let html = K.roh('start'), lic;
  if (o.profi) { lic = await T.testLizenzen(); html = lic.html(html); }
  html = '<script>(function(){var D=window.Date;window.__UHR=' + new Date(DAT.split('.').reverse().join('-') + 'T10:00:00').getTime() + ';class N extends D{constructor(){if(arguments.length)super(...arguments);else super(window.__UHR);}static now(){return window.__UHR;}}window.Date=N;})()</script>' + html;
  const s = K.seite({ 'lotse.ack': '1' }, { html }); await K.warte(120);
  const k = (id) => s.$(id).dispatchEvent(new s.w.MouseEvent('click', { bubbles: true, cancelable: true }));
  if (o.profi) { await T.lizenzEinlesen(s.w, lic.gueltig); await K.bis(() => s.$('beratungBtn')); if (!s.w.SoloBeratung.an()) k('beratungBtn'); await K.warte(30); }
  s.w.__solo.set(Object.assign({ adults: 1, kids: 0, mietstufe: '3', gebJahr: 1985, vermoegen: 100, heizkosten: 100 }, check));
  const lies = (t) => { k('goBriefe'); if (s.$('elPasteBox').hidden) k('elPaste'); s.$('elText').value = t; k('elLesen'); k('elJa'); const u = s.$(p + '-erk-unten'); if (u && !u.hidden) k(p + '-erk-ok'); };
  lies(text);
  const haken = () => { const c = s.$(p + '-ungepr-ok'); if (c && !c.checked) { c.checked = true; K.fire(s, c, 'change'); } };
  if (o.haken !== false) haken();
  const erg = () => K.sichtbar(s.$(p + '-erg')).replace(/\s+/g, ' ').trim();
  const wid = () => { k(p + '-wid-mach'); return s.$(p + '-wid-text').value; };
  const gruende = () => wid().split('\n').filter((z) => /^\d\. /.test(z));
  const gespeichert = () => (JSON.parse(s.mem['lotse.schreiben'] || '{"e":[]}').e.find((x) => x.art === p) || { text: '' }).text;
  const fristen = () => JSON.parse(s.mem['lotse.fristliste'] || '{"e":[]}').e;
  return { s, k, lies, erg, wid, gruende, gespeichert, fristen, haken, tipp: (id, v) => K.tippe(s, id, v) };
}

async function lauf() {
  // ---------- 1: leere Felder nach dem Lesen (Fehlerart „leeres Feld gilt als passt“) ----------
  const nurZahl = (zahl) => `${KOPF}auf Ihren Antrag bewillige ich Ihnen Leistungen.\nZahlbetrag monatlich ${eu(zahl)} Euro\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.`;
  for (const profi of [false, true]) {
    const n = profi ? 'Profi' : 'privat', a = await app({ miete: 600, ek1Art: 'ohne' }, 'bs', nurZahl(RB + 600), { profi });
    const e = a.erg();
    ck(`[p1-leer] Jobcenter ${n}: nur Zahlbetrag gelesen → nennt die nicht geprüften Beträge`, /Nicht geprüft, weil der Betrag aus dem Bescheid fehlt: Regelbedarfe, Unterkunft und Heizung/.test(e), e.slice(0, 300));
    ck(`[p1-leer] Jobcenter ${n}: nie „stimmt überein“ oder „Alles passt“ bei leeren Feldern`, !/stimmt mit der allgemeinen Rechnung überein|Alles passt/.test(e), e.slice(0, 300));
    ck(`[p1-leer] Jobcenter ${n}: keine Skriptfehler`, !a.s.errors.length, a.s.errors.slice(0, 2)); a.s.w.close();
    const g = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', B.jc({ regel: RB, gm: 500, heiz: 100, eink: 0, kg: 0 }), { profi });
    const ge = g.erg();
    ck(`[p1-leer] Gegenprobe Jobcenter ${n}: vollständiger richtiger Bescheid → kein Hinweis auf leere Felder, ${profi ? '„Alles passt“' : '„stimmt überein“'}`, !/Betrag aus dem Bescheid fehlt/.test(ge) && (profi ? /Alles passt/.test(ge) : /stimmt mit der allgemeinen Rechnung überein/.test(ge)), ge.slice(0, 300)); g.s.w.close();
  }
  { // Wohngeld und Kinderzuschlag: Bescheid ohne Berechnung (nur Betrag)
    const wgT = B.wg({ kalt: 600, miete: 700, eink: 1200, wg: 300, n: 1 }).replace(/zu berücksichtigende Miete.*\n/, '').replace(/monatliches Gesamteinkommen.*\n/, '');
    const a = await app({ miete: 600, ek1Art: 'lohn', ek1Brutto: 1500, ek1Netto: 1130 }, 'wg', wgT, {});
    ck('[p1-leer] Wohngeld privat: nur Wohngeld gelesen → Miete und Einkommen „nicht geprüft“, kein „stimmt überein“', /fehlt: Zu berücksichtigende Miete, Gesamteinkommen im Monat/.test(a.erg()) && !/stimmt mit der allgemeinen Rechnung überein/.test(a.erg()), a.erg().slice(0, 300)); a.s.w.close();
    const kzT = B.kz({ wohn: 700, bedarf: 1000, eink: 1000, kiz: 297 }).replace(/Gesamtbedarf der Eltern.*\n/, '').replace(/zu berücksichtigendes Einkommen.*\n/, '');
    const b = await app({ kids: 1, kidsAlter: true, kid1Alter: 8, miete: 600, ek1Art: 'lohn', ek1Brutto: 1500, ek1Netto: 1130 }, 'kz', kzT, {});
    ck('[p1-leer] Kinderzuschlag privat: nur Betrag gelesen → Bedarf und Einkommen „nicht geprüft“', /fehlt: Bedarf der Eltern, Einkommen der Eltern/.test(b.erg()) && !/stimmt mit der allgemeinen Rechnung überein/.test(b.erg()), b.erg().slice(0, 300)); b.s.w.close();
  }

  // ---------- 2: getrennte Zeilen „Unterkunft“ und „Heizung“ ohne Summe ----------
  { const f = lj(`Regelbedarf ${eu(RB)}\nUnterkunft 475,00\nHeizung 85,00\nZahlbetrag ${eu(RB + 560)}`).felder;
    ck('[p1-zeilen] „Unterkunft 475,00“ und „Heizung 85,00“ → Miete ohne Heizung 475 €, Heizung 85 €', f['bs-miete'] === 475 && f['bs-heiz'] === 85 && f['bs-b-kdu'] == null, f);
    const g = lj(`Regelbedarf ${eu(RB)}\nUnterkunft 475,00\nHeizung 85,00\nGesamtbedarf ${eu(RB + 560)}\nZahlbetrag ${eu(RB + 560)}`);
    ck('[p1-zeilen] mit Gesamtbedarf: Summe 560 € (abgeleitet, bitte prüfen)', g.felder['bs-b-kdu'] === 560 && g.abgeleitet.includes('bs-b-kdu'), g.felder);
    const sa = L.lies(SA_KOPF('Grundsicherung im Alter und bei Erwerbsminderung') + `Regelbedarf ${eu(RB)}\nUnterkunft 475,00\nHeizkosten 85,00\nanzurechnendes Einkommen 620,00\nZahlbetrag ${eu(RB + 560 - 620)}`, 'sa').felder;
    ck('[p1-zeilen] Sozialamt: ebenso', sa['ga-miete'] === 475 && sa['ga-heiz'] === 85, sa);
    const txt = (u) => `${KOPF}Regelbedarf ${eu(RB)}\nUnterkunft ${eu(u)}\nHeizung 85,00\nZahlbetrag ${eu(RB + u + 85)}\n`;
    const a = await app({ miete: 735, heizkosten: 85, ek1Art: 'ohne' }, 'bs', txt(475), { profi: true });
    ck('[p1-zeilen] in der App: gekürzte Miete → Fragen zur Miete erscheinen', !!a.s.$('bs-mf-aus-nein') && /Unterkunft und Heizung/.test(a.erg()), a.erg().slice(0, 300)); a.s.w.close();
    const b = await app({ miete: 650, heizkosten: 85, ek1Art: 'ohne' }, 'bs', txt(650), { profi: true });
    ck('[p1-zeilen] Gegenprobe: ganze Miete anerkannt → keine Miet-Fragen, kein Grund', !b.s.$('bs-mf-aus-nein') && !b.gruende().length, b.erg().slice(0, 300)); b.s.w.close(); }

  // ---------- 3: Zahlbetrag 0 € – kein Wohnkosten-Grund, wenn die Kürzung kein Geld kostet ----------
  { const t0 = (eink, zahl) => `${KOPF}Regelbedarf ${eu(RB)}\nKosten der Unterkunft in Höhe von 475,00 EUR zuzüglich 85,00 EUR Heizkosten (insgesamt 560,00 EUR)\nGesamtbedarf ${eu(RB + 560)}\nanzurechnendes Einkommen ${eu(eink)}\nZahlbetrag ${eu(zahl)}\n`;
    const hoch = { miete: 735, heizkosten: 85, ek1Art: 'lohn', ek1Brutto: 2500, ek1Netto: 1848 }, ein = r2(1848 - R.sgb2Freibetrag(2500, false));
    const a = await app(hoch, 'bs', t0(ein, 0), { profi: true });
    ck('[p1-null] Zahlbetrag 0 €, auch mit ganzer Miete kein Geld → kein Grund „Unterkunft und Heizung“ im Schreiben', !a.gruende().some((g) => /Unterkunft/.test(g)) && /Unterkunft und Heizung/.test(a.erg()), [a.gruende(), a.erg().slice(0, 200)]);
    for (const id of ['bs-mf-aus-nein', 'bs-mf-jahr-nein', 'bs-mf-brief-nein', 'bs-mf-grenze-weiss']) if (a.s.$(id)) a.k(id);
    ck('[p1-null] nach den Miet-Fragen: weiter kein Grund ohne Betrag', !a.gruende().some((g) => /Unterkunft|Miete/.test(g)), a.gruende()); a.s.w.close();
    const niedrig = { miete: 735, heizkosten: 85, ek1Art: 'lohn', ek1Brutto: 600, ek1Netto: 600 }, e2 = r2(600 - R.sgb2Freibetrag(600, false));
    const b = await app(niedrig, 'bs', t0(e2, r2(RB + 560 - e2)), { profi: true });
    ck('[p1-null] Gegenprobe: Kürzung kostet Geld → Grund „Unterkunft und Heizung“ mit Beträgen', b.gruende().some((g) => /Unterkunft und Heizung.*560,00 €.*735,00 €/.test(g)), b.gruende()); b.s.w.close();
    const res = { posten: [{ key: 'kdu', wirkung: 'pruefen', grund: 'x', fragen: ['f'] }], gruende: [], zuWenigImMonat: 0 };
    const m = S2.mitMietFrage(res, { stand: 'pruefen', grund: 'anspruch' }, { sa: false, anerkannt: 475 });
    ck('[p1-null] mitMietFrage „anspruch“: Grund weg, Frage bleibt', m.posten[0].grund == null && m.posten[0].wirkung === 'pruefen' && m.gruende.length === 0, m.posten[0]); }

  // ---------- 4: Aufrechnung ----------
  { const t = (zeilen) => lj(`Regelbedarf ${eu(RB)}\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf ${eu(RB + 600)}\n` + zeilen);
    const a = t('Aufrechnung Darlehen -56,30\nAuszahlungsbetrag ' + eu(RB + 600 - 56.3)), b = t(`Gesamtanspruch ${eu(RB + 600)}\nAufrechnung -56,30\nAuszahlungsbetrag ${eu(RB + 600 - 56.3)}`), c = t(`Zahlbetrag ${eu(RB + 600)}`);
    ck('[p1-aufr] nur Auszahlungsbetrag nach der Aufrechnung → Anspruch = Auszahlung + Aufrechnung (abgeleitet)', a.felder['bs-b-zahl'] === RB + 600 && a.abgeleitet.includes('bs-b-zahl') && a.aufrechnung === 56.3, [a.felder, a.aufrechnung]);
    ck('[p1-aufr] Zeile „Gesamtanspruch“ geht vor dem Auszahlungsbetrag', b.felder['bs-b-zahl'] === RB + 600 && !b.abgeleitet.includes('bs-b-zahl'), b.felder);
    ck('[p1-aufr] Gegenprobe: ohne Aufrechnung keine Angabe dazu', c.aufrechnung === undefined && c.felder['bs-b-zahl'] === RB + 600, c);
    const P = (wirkung, diff) => [{ key: 'zahlbetrag', wirkung, diff, grund: 'g' }];
    let x = P('zuWenig', 56.3); S2.aufrechnung(x, 56.3); ck('[p1-aufr] Unterschied = Aufrechnung → passt', x[0].wirkung === 'passt' && !x[0].grund);
    x = P('zuWenig', 30); S2.aufrechnung(x, 56.3); ck('[p1-aufr] Unterschied kleiner → bitte prüfen ohne Grund', x[0].wirkung === 'pruefen' && !x[0].grund && x[0].frageRs === 'aufr');
    x = P('zuWenig', 150); S2.aufrechnung(x, 56.3); ck('[p1-aufr] Gegenprobe: Unterschied größer als die Aufrechnung → bleibt „zu wenig“', x[0].wirkung === 'zuWenig' && x[0].grund === 'g');
    const brief = (regel) => `${KOPF}Regelbedarf ${eu(regel)}\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf ${eu(regel + 600)}\nAufrechnung -56,30\nAuszahlungsbetrag ${eu(regel + 600 - 56.3)}\n`;
    for (const profi of [false, true]) {
      const n = profi ? 'Profi' : 'privat', p = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', brief(RB), { profi });
      ck(`[p1-aufr] ${n}: richtiger Bescheid mit Aufrechnung → kein „zu wenig“, Hinweis auf die Aufrechnung`, !/zu wenig|weicht/.test(p.erg()) && /Aufrechnung von 56,30 €/.test(p.erg()) && !p.gruende().length, p.erg().slice(0, 300));
      p.tipp('bs-b-zahl', String(r2(RB + 600 - 56.3)));
      ck(`[p1-aufr] ${n}: Auszahlungsbetrag von Hand eingetragen → kein „zu wenig“`, !/zu wenig|weicht/.test(p.erg()) && !p.gruende().length, p.erg().slice(0, 300)); p.s.w.close();
      const q = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', brief(RB - 100), { profi });
      ck(`[p1-aufr] Gegenprobe ${n}: Regelbedarf 100 € zu niedrig → wird trotz Aufrechnung gefunden`, profi ? /zu wenig/.test(q.erg()) && q.gruende().length > 0 : /weicht/.test(q.erg()), q.erg().slice(0, 300)); q.s.w.close();
    } }

  // ---------- Prüfung PR #420: Aufrechnung nie doppelt, Gesamtforderung nie als Monatsbetrag (E1, E2) ----------
  { const bb = (zeilen, regel) => `${KOPF}Regelbedarf ${eu(regel || RB)}\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf ${eu((regel || RB) + 600)}\n` + zeilen;
    const C = { miete: 500, heizkosten: 100, ek1Art: 'ohne' };
    for (const profi of [false, true]) {
      const n = profi ? 'Profi' : 'privat';
      for (const [name, z] of [['A1 Gesamtanspruch 30 € zu niedrig', `Gesamtanspruch ${eu(RB + 570)}\nAufrechnung -56,30\nAuszahlungsbetrag ${eu(RB + 570 - 56.3)}`],
        ['A2 Gesamtanspruch genau um die Aufrechnung zu niedrig', `Gesamtanspruch ${eu(RB + 600 - 56.3)}\nAufrechnung -56,30\nAuszahlungsbetrag ${eu(RB + 600 - 112.6)}`],
        ['A3 Zahlbetrag vor der Aufrechnung 30 € zu niedrig', `Zahlbetrag ${eu(RB + 570)}\nAufrechnung -56,30\nverbleibender Auszahlungsbetrag ${eu(RB + 570 - 56.3)}`]]) {
        const a = await app(C, 'bs', bb(z), { profi }), e = a.erg();
        // A2: Fehlbetrag so groß wie die Aufrechnung, aber der Anspruch ist ausdrücklich gelesen → kein Netz-Fall, Grund bleibt (Nachprüfung PR #420)
        const netzFall = false;
        ck(`[p1-aufr] ${n} ${name} → Aufrechnung nicht noch einmal abgezogen, Fehlbetrag wird ${netzFall ? 'als „bitte prüfen“ ' : ''}gefunden`, !/stimmt mit der allgemeinen Rechnung überein|Alles passt/.test(e) && (netzFall ? /Der Unterschied entspricht/.test(e) && !a.gruende().length : profi ? /zu wenig/.test(e) && a.gruende().length > 0 : /weicht/.test(e)), e.slice(0, 300)); a.s.w.close();
      }
      const g = await app(C, 'bs', bb(`Gesamtanspruch ${eu(RB + 600)}\nAufrechnung -56,30\nAuszahlungsbetrag ${eu(RB + 543.7)}`), { profi });
      ck(`[p1-aufr] Gegenprobe ${n}: richtiger Gesamtanspruch mit Aufrechnung → kein Fehlbetrag`, !/zu wenig|weicht dein/.test(g.erg()) && !g.gruende().length, g.erg().slice(0, 300)); g.s.w.close();
      const w = await app(C, 'bs', bb(`Aufrechnung Gesamtforderung 1.500,00\nAuszahlungsbetrag ${eu(RB + 600 - 256.3)}`), { profi }); w.tipp('bs-b-zahl', String(r2(RB + 600 - 256.3)));
      ck(`[p1-aufr] ${n}: „Aufrechnung Gesamtforderung 1.500,00“ ist keine Monatsaufrechnung → echter Fehlbetrag 256,30 € wird gefunden`, !/1\.500,00 € im Monat/.test(w.erg()) && (profi ? /zu wenig/.test(w.erg()) : /weicht/.test(w.erg())), w.erg().slice(0, 300)); w.s.w.close();
    }
    const f = (z) => lj(`Regelbedarf ${eu(RB)}\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf ${eu(RB + 600)}\n` + z);
    ck('[p1-aufr] Lesen: Gesamtforderung, Restbetrag und Beträge über 30 % des Regelbedarfs sind keine Monatsaufrechnung', [f('Aufrechnung Gesamtforderung 1.500,00\nZahlbetrag 1.163,00'), f('Aufrechnung Restbetrag 800,00\nZahlbetrag 1.163,00'), f('Aufrechnung 400,00\nZahlbetrag 1.163,00')].every((x) => x.aufrechnung === undefined));
    ck('[p1-aufr] Gegenprobe Lesen: „monatliche Tilgung 56,30“ neben der Gesamtforderung ist die Aufrechnung', f('Aufrechnung Gesamtforderung 1.500,00\nmonatliche Tilgung 56,30\nAuszahlungsbetrag ' + eu(RB + 543.7)).aufrechnung === 56.3); }
  // ---------- Prüfung PR #420: „Unterkunft … Heizung …“ in einer Zeile (E3) ----------
  { const f = lj(`Regelbedarf ${eu(RB)}\nUnterkunft 475,00 Heizung 85,00\nZahlbetrag ${eu(RB + 560)}`).felder;
    ck('[p1-zeilen] eine Zeile „Unterkunft 475,00 Heizung 85,00“ → nie Unterkunft = 85', f['bs-b-kdu'] !== 85 && f['bs-miete'] !== 85, f);
    for (const profi of [false, true]) { const a = await app({ miete: 475, heizkosten: 85, ek1Art: 'ohne' }, 'bs', `${KOPF}Regelbedarf ${eu(RB)}\nUnterkunft 475,00 Heizung 85,00\nZahlbetrag ${eu(RB + 560)}\n`, { profi });
      ck(`[p1-zeilen] ${profi ? 'Profi' : 'privat'}: kein erfundener Grund „Anerkannt sind 85,00 €“`, !a.gruende().some((g) => /85,00 €/.test(g)) && !/Im Bescheid: 85,00 €/.test(a.erg()), [a.gruende(), a.erg().slice(0, 200)]); a.s.w.close(); } }
  // ---------- Nachprüfung PR #420: Schreibweisen der Aufrechnung (N-E3), Zahlbetrag über der Aufrechnungszeile (N-E2) ----------
  { const Au = eu(RB + 600 - 56.3), f = (z) => lj(`Regelbedarf ${eu(RB)}\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf ${eu(RB + 600)}\n` + z);
    for (const w of ['Einbehalt 56,30', 'Minderung wegen Darlehen 56,30', 'Abzug Erstattung 56,30', 'abzgl. Aufrechnung 56,30', 'Darlehensrückzahlung 56,30', 'monatliche Tilgung Mietkautionsdarlehen 56,30']) {
      const x = f(`${w}\nAuszahlungsbetrag ${Au}`); ck(`[p1-aufr] Lesen „${w}“ → Aufrechnung, Anspruch 1.163 €`, x.aufrechnung === 56.3 && x.felder['bs-b-zahl'] === RB + 600, [x.aufrechnung, x.felder['bs-b-zahl']]);
    }
    const ueber = f(`Zahlbetrag ${Au}\nAufrechnung -56,30`);
    ck('[p1-aufr] Zahlbetrag steht über der Aufrechnung, Brief geht mit Aufrechnung auf → Anspruch = Zahlbetrag + Aufrechnung', ueber.felder['bs-b-zahl'] === RB + 600 && ueber.anspruch === RB + 600, ueber.felder);
    const vor = f(`Zahlbetrag ${eu(RB + 570)}\nAufrechnung -56,30`);
    ck('[p1-aufr] Gegenprobe: Zahlbetrag über der Aufrechnung, geht nicht auf → bleibt wie gelesen (Fehlbetrag sichtbar)', vor.felder['bs-b-zahl'] === RB + 570, vor.felder);
    for (const profi of [false, true]) for (const [name, z] of [['Zahlbetrag über der Aufrechnung', `Zahlbetrag ${Au}\nAufrechnung -56,30`], ['abzgl. Aufrechnung', `abzgl. Aufrechnung 56,30\nAuszahlungsbetrag ${Au}`], ['Minderung wegen Darlehen', `Minderung wegen Darlehen 56,30\nAuszahlungsbetrag ${Au}`]]) {
      const a = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', `${KOPF}Regelbedarf ${eu(RB)}\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf ${eu(RB + 600)}\n${z}\n`, { profi });
      ck(`[p1-aufr] ${profi ? 'Profi' : 'privat'} ${name}: richtiger Bescheid → kein „zu wenig“, kein Grund`, !/zu wenig|weicht dein/.test(a.erg()) && !a.gruende().length, [a.erg().slice(0, 250), a.gruende()]); a.s.w.close();
    } }
  // ---------- Nachprüfung PR #420: Aufrechnung im Haushalt mit zwei Erwachsenen (M1, M2) ----------
  { const P2 = R.RULES.regelbedarf.partner, kopf2 = `Bedarfe Person 1 Person 2\nRegelbedarf ${eu(P2)} ${eu(P2)}\nKosten der Unterkunft und Heizung 350,00 350,00\nGesamtbedarf ${eu(2 * P2 + 700)}\n`, A2 = r2(0.6 * P2);
    const m1 = lj(kopf2 + `Aufrechnung -${eu(A2)}\nAuszahlungsbetrag ${eu(2 * P2 + 700 - A2)}`), m2 = lj(kopf2 + `Aufrechnung -50,60 -50,60\nAuszahlungsbetrag ${eu(2 * P2 + 700 - 101.2)}`);
    ck('[p1-aufr] zwei Erwachsene: 2 × 30 % des Regelbedarfs ist eine Aufrechnung, Anspruch = Gesamtbedarf', m1.aufrechnung === A2 && m1.felder['bs-b-zahl'] === 2 * P2 + 700, [m1.aufrechnung, m1.felder['bs-b-zahl']]);
    ck('[p1-aufr] Aufrechnung in Spalten je Person → Summe 101,20 €', m2.aufrechnung === 101.2 && m2.felder['bs-b-zahl'] === 2 * P2 + 700, [m2.aufrechnung, m2.felder['bs-b-zahl']]);
    const m3 = lj(kopf2.replace(/Regelbedarf [^\n]*/, `Regelbedarf ${eu(P2)} ${eu(P2)} ${eu(2 * P2)}`) + `Aufrechnung -50,60 -50,60 -40,00\nAuszahlungsbetrag ${eu(2 * P2 + 700 - 101.2)}`);
    const m4 = lj(kopf2.replace(/Regelbedarf [^\n]*/, `Regelbedarf ${eu(P2)} ${eu(P2)} ${eu(2 * P2)}`) + `Aufrechnung -50,60 -50,60 -101,20\nAuszahlungsbetrag ${eu(2 * P2 + 700 - 101.2)}`);
    ck('[p1-aufr] Gegenprobe: Spalten je Person mit Spalte „Gesamt“ → 101,20 €', m4.aufrechnung === 101.2, m4.aufrechnung);
    ck('[p1-aufr] Spalten der Aufrechnung passen nicht zum Regelbedarf → kein Betrag, Zahlbetrag wird nachgefragt', m3.aufrechnung == null && m3.felder['bs-b-zahl'] == null && m3.unsicher.includes('bs-b-zahl'), [m3.aufrechnung, m3.felder['bs-b-zahl']]);
    const g1 = lj(`Regelbedarf ${eu(RB)}\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf ${eu(RB + 600)}\nAufrechnung -${eu(A2)}\nAuszahlungsbetrag ${eu(RB + 600 - A2)}`);
    ck('[p1-aufr] Gegenprobe eine Person: 303,60 € liegt über 30 % → keine Aufrechnung', g1.aufrechnung == null, g1.aufrechnung);
    const f1 = lj(`Regelbedarf ${eu(RB)}\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf ${eu(RB + 600)}\nZahlbetrag ${eu(RB + 600 - 56.3)}\nAufrechnung -56,30\nAuszahlungsbetrag ${eu(RB + 600 - 112.6)}`);
    ck('[p1-aufr] Zahlbetrag über der Aufrechnung, eigene Zeile „Auszahlungsbetrag“ darunter → Zahlbetrag ist der Anspruch (Fehlbetrag bleibt sichtbar)', f1.felder['bs-b-zahl'] === r2(RB + 600 - 56.3), f1.felder['bs-b-zahl']);
    // Sofortzuschlag (§ 72 SGB II) im Zahlbetrag: Anspruch = Gesamtbedarf − Einkommen + Sofortzuschlag (Prüfung PR #420, S1)
    const sz = (aus) => lj(`Regelbedarf ${eu(RB)}\nRegelbedarf Kind 390,00\nKosten der Unterkunft und Heizung 700,00\nGesamtbedarf ${eu(RB + 1090)}\nKindergeld 259,00\nzu berücksichtigendes Gesamteinkommen 259,00\nSofortzuschlag 25,00\nAufrechnung -56,30\nAuszahlungsbetrag ${eu(aus)}`);
    const s1 = sz(RB + 1090 - 259 + 25 - 56.3), s2 = sz(RB + 1090 - 259 + 25 - 56.3 - 30);
    ck('[p1-aufr] Sofortzuschlag und Aufrechnung: Anspruch = Auszahlung + Aufrechnung (mit Sofortzuschlag)', s1.aufrechnung === 56.3 && s1.felder['bs-b-zahl'] === r2(RB + 1090 - 259 + 25) && s1.anspruch === s1.felder['bs-b-zahl'], [s1.felder['bs-b-zahl'], s1.anspruch]);
    ck('[p1-aufr] Gegenprobe Sofortzuschlag: Auszahlung 30 € zu niedrig → kein passend gerechneter Anspruch, Zahlbetrag wird nachgefragt', s2.felder['bs-b-zahl'] !== r2(RB + 1090 - 259 + 25) && !s2.abgeleitet.includes('bs-b-zahl') && s2.unsicher.includes('bs-b-zahl'), [s2.felder['bs-b-zahl'], s2.unsicher]);
    for (const profi of [false, true]) {
      const C = { adults: 2, miete: 600, heizkosten: 100, ek1Art: 'ohne', ek2Art: 'ohne' };
      for (const [name, z, A] of [['M1 2 × 30 %', `Aufrechnung -${eu(A2)}\nAuszahlungsbetrag ${eu(2 * P2 + 700 - A2)}`, A2], ['M2 Spalten', `Aufrechnung -50,60 -50,60\nAuszahlungsbetrag ${eu(2 * P2 + 700 - 101.2)}`, 101.2]]) {
        const a = await app(C, 'bs', KOPF + kopf2 + z + '\n', { profi });
        ck(`[p1-aufr] ${profi ? 'Profi' : 'privat'} ${name}: kein „zu wenig“, Hinweis mit ${eu(A)} €`, !/zu wenig|weicht dein/.test(a.erg()) && new RegExp('Aufrechnung von ' + eu(A).replace('.', '\\.') + ' €').test(a.erg()) && !a.gruende().length, a.erg().slice(0, 300));
        a.tipp('bs-b-zahl', String(r2(2 * P2 + 700 - A)));
        ck(`[p1-aufr] ${profi ? 'Profi' : 'privat'} ${name}: Auszahlung von Hand → kein „zu wenig“`, !/zu wenig|weicht dein/.test(a.erg()) && !a.gruende().length, a.erg().slice(0, 300)); a.s.w.close();
      }
    } }
  // ---------- Nachprüfung PR #420: Aufrechnung über der Grenze (P8, S4) und Direktzahlung an Dritte (P9) ----------
  { const bb = (z, regel) => `Regelbedarf ${eu(regel || RB)}\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf ${eu((regel || RB) + 600)}\n` + z;
    const p8 = lj(bb(`Aufrechnung 200,00\nAuszahlungsbetrag ${eu(RB + 400)}`));
    ck('[p1-aufr] Aufrechnung über 30 % (200 €) → Zahlbetrag nie die Auszahlung: leer, nachfragen, Hinweis', p8.felder['bs-b-zahl'] == null && p8.unsicher.includes('bs-b-zahl') && p8.aufrHoch === 200, [p8.felder['bs-b-zahl'], p8.aufrHoch]);
    const s4 = L.lies(SA_KOPF('Grundsicherung im Alter und bei Erwerbsminderung') + 'Bedarfe Person 1 Person 2\nRegelbedarf 506,00 506,00\nKosten der Unterkunft und Heizung 300,00 300,00\nGesamtbedarf 1.612,00\nanzurechnendes Einkommen 600,00 400,00\nAufrechnung -320,00\nAuszahlungsbetrag 292,00', 'sa');
    ck('[p1-aufr] Sozialamt, Ehepaar, Aufrechnung 320 € über der Grenze → Zahlbetrag leer', s4.felder['ga-b-zahl'] == null && s4.unsicher.includes('ga-b-zahl'), s4.felder['ga-b-zahl']);
    const vorHoch = lj(bb(`Zahlbetrag ${eu(RB + 570)}\nAufrechnung 200,00\nverbleibend ${eu(RB + 370)}`));
    ck('[p1-aufr] Gegenprobe: Zahlbetrag über der hohen Aufrechnung ist der Anspruch → bleibt (Fehlbetrag sichtbar)', vorHoch.felder['bs-b-zahl'] === RB + 570, vorHoch.felder['bs-b-zahl']);
    for (const profi of [false, true]) {
      const a = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', KOPF + bb(`Aufrechnung 200,00\nAuszahlungsbetrag ${eu(RB + 400)}`) + '\n', { profi });
      ck(`[p1-aufr] ${profi ? 'Profi' : 'privat'} Aufrechnung 200 €: kein erfundenes „zu wenig“, Hinweis „mehr als üblich“`, !/zu wenig|weicht dein/.test(a.erg()) && !a.gruende().length && /Aufrechnung von 200,00 € im Monat\. Das ist mehr als üblich/.test(a.erg()), [a.erg().slice(0, 300), a.gruende()]); a.s.w.close();
    }
    const d = (z, regel) => lj(bb(z, regel));
    const p9 = d(`abzüglich Direktzahlung an Vermieter 600,00\nAuszahlungsbetrag ${eu(RB)}`), p9b = d(`Zahlung an Energieversorger 60,00\nAuszahlungsbetrag ${eu(RB + 540)}`);
    ck('[p1-direkt] Direktzahlung an Vermieter bzw. Energieversorger: Anspruch = Auszahlung + Direktzahlung (abgeleitet)', p9.felder['bs-b-zahl'] === RB + 600 && p9.abgeleitet.includes('bs-b-zahl') && p9b.felder['bs-b-zahl'] === RB + 600, [p9.felder['bs-b-zahl'], p9b.felder['bs-b-zahl']]);
    const p9c = d(`abzüglich Direktzahlung an Vermieter 600,00\nAuszahlungsbetrag ${eu(RB - 30)}`);
    ck('[p1-direkt] Gegenprobe: geht nicht auf → Zahlbetrag leer und nachfragen, nie die Auszahlung als Anspruch', p9c.felder['bs-b-zahl'] == null && p9c.unsicher.includes('bs-b-zahl'), p9c.felder['bs-b-zahl']);
    for (const profi of [false, true]) {
      const a = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', KOPF + bb(`abzüglich Direktzahlung an Vermieter 600,00\nAuszahlungsbetrag ${eu(RB)}`) + '\n', { profi });
      ck(`[p1-direkt] ${profi ? 'Profi' : 'privat'}: Direktzahlung an Vermieter → kein „600 € zu wenig“, kein Grund`, !/zu wenig|weicht dein/.test(a.erg()) && !a.gruende().length, [a.erg().slice(0, 300), a.gruende()]); a.s.w.close();
      const b = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', KOPF + bb(`abzüglich Direktzahlung an Vermieter 600,00\nAuszahlungsbetrag ${eu(RB - 100)}`, RB - 100) + '\n', { profi });
      ck(`[p1-direkt] Gegenprobe ${profi ? 'Profi' : 'privat'}: Regelbedarf 100 € zu niedrig → wird trotz Direktzahlung gefunden`, profi ? /zu wenig/.test(b.erg()) && b.gruende().length > 0 : /weicht/.test(b.erg()), b.erg().slice(0, 300)); b.s.w.close();
    } }
  // ---------- Nachprüfung PR #420: Direktzahlung in allen Schreibweisen (D3/D7), hohe Aufrechnung von Hand (P8), Sicherheitsnetz für die ganze Fehlerart ----------
  { const G = `Regelbedarf ${eu(RB)}\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf ${eu(RB + 600)}\n`;
    for (const z of [`Miete direkt an Vermieter 600,00\nAuszahlungsbetrag ${eu(RB)}`, `Überweisung der Miete an den Vermieter 600,00\nAuszahlung an Sie ${eu(RB)}`, `davon Zahlung der Miete an Vermieter 600,00\nZahlbetrag an Sie ${eu(RB)}`, `Direktzahlung an Vermieter 500,00\nDirektzahlung an Energieversorger 100,00\nAuszahlungsbetrag ${eu(RB)}`, `Zahlung an Stadtwerke (Abschlag Heizung) 100,00\nAuszahlungsbetrag ${eu(RB + 500)}`]) {
      const f = lj(G + z); ck(`[p1-direkt] Lesen „${z.split('\n')[0]}“ → Anspruch 1.163 €, Direktzahlung erkannt`, f.felder['bs-b-zahl'] === RB + 600 && f.direkt > 0, [f.felder['bs-b-zahl'], f.direkt]);
    }
    for (const profi of [false, true]) for (const z of [`Miete direkt an Vermieter 600,00\nAuszahlungsbetrag ${eu(RB)}`, `davon Zahlung der Miete an Vermieter 600,00\nZahlbetrag an Sie ${eu(RB)}`]) {
      const a = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', KOPF + G + z + '\n', { profi });
      ck(`[p1-direkt] ${profi ? 'Profi' : 'privat'} „${z.split('\n')[0]}“: kein „zu wenig“, kein Grund, Hinweis „geht direkt an andere“`, !/zu wenig|weicht dein/.test(a.erg()) && !a.gruende().length && /Ein Teil \(600,00 €\) geht direkt an andere/.test(a.erg()), [a.erg().slice(0, 300), a.gruende()]); a.s.w.close();
    }
    for (const profi of [false, true]) {
      const a = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', KOPF + G + `Aufrechnung 200,00\nAuszahlungsbetrag ${eu(RB + 400)}\n`, { profi }); a.tipp('bs-b-zahl', String(RB + 400));
      ck(`[p1-aufr] ${profi ? 'Profi' : 'privat'} hohe Aufrechnung, Auszahlung von Hand eingetragen → nie ein Grund, nie „zu wenig“`, !a.gruende().length && !/zu wenig|weicht dein/.test(a.erg()), [a.erg().slice(0, 300), a.gruende()]); a.s.w.close();
    }
    const sa = await app({ gebJahr: 1950, miete: 500, heizkosten: 100, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 700 }, 'ga', SA_KOPF('Grundsicherung im Alter und bei Erwerbsminderung') + 'Regelbedarf 563,00\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf 1.163,00\nanzurechnendes Einkommen 700,00\nAufrechnung -200,00\nAuszahlungsbetrag 263,00\n', {});
    ck('[p1-aufr] Sozialamt: Hinweis zur hohen Aufrechnung mit Grenze § 26 Abs. 2 SGB XII (Fable-Prüfung Paket 5, A3)', /Aufrechnung von 200,00 € im Monat\. Das ist mehr als üblich \(beim Sozialamt meist höchstens 30 % der Regelbedarfsstufe 1\)/.test(sa.erg()), sa.erg().slice(0, 300)); sa.s.w.close();
    // Sicherheitsnetz: Schreibweisen, die kein Muster kennt – der Fehlbetrag entspricht einer Zeile im Brief → nie ein Grund
    const UNBEKANNT = [['Pfändung', 120], ['Erstattungsanspruch Krankenkasse', 75], ['Abschlag Abfall direkt', 40], ['Abtretung an Inkasso', 90], ['Weiterleitung Kita-Beitrag', 35], ['Vorschuss-Verrechnung', 60], ['abgeführt an Beitragsservice', 18.36], ['Unterhaltspfändung', 150]];
    for (const profi of [false, true]) {
      for (const [w, x] of UNBEKANNT) {
        const a = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', KOPF + G + `${w} ${eu(x)}\nAuszahlungsbetrag ${eu(r2(RB + 600 - x))}\n`, { profi });
        ck(`[p1-netz] ${profi ? 'Profi' : 'privat'} „${w} ${eu(x)}“: Unterschied = Betrag im Brief → kein Grund, „bitte prüfen“`, !a.gruende().length && !/Vermutlich/.test(a.erg()) && /Der Unterschied entspricht einem Betrag im Bescheid/.test(a.erg()), [a.erg().slice(0, 300), a.gruende()]); a.s.w.close();
      }
      const zwei = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', KOPF + G + `Pfändung 120,00\nAbtretung an Inkasso 90,00\nAuszahlungsbetrag ${eu(RB + 390)}\n`, { profi });
      ck(`[p1-netz] Gegenprobe ${profi ? 'Profi' : 'privat'}: nur die Summe zweier Zeilen = Unterschied → keine Paarsummen, bleibt „zu wenig“`, !/Der Unterschied entspricht/.test(zwei.erg()) && (profi ? zwei.gruende().length > 0 : /weicht/.test(zwei.erg())), zwei.gruende()); zwei.s.w.close();
      const gp = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', KOPF + G + `Pfändung 120,00\nAuszahlungsbetrag ${eu(RB + 523)}\n`, { profi });
      ck(`[p1-netz] Gegenprobe ${profi ? 'Profi' : 'privat'}: Fehlbetrag 77 € ohne passende Zeile → bleibt „zu wenig“${profi ? ' mit Grund' : ''}`, profi ? /zu wenig/.test(gp.erg()) && gp.gruende().length > 0 : /weicht/.test(gp.erg()) && !/Der Unterschied entspricht/.test(gp.erg()), [gp.erg().slice(0, 300), gp.gruende()]); gp.s.w.close();
      const sn = await app({ gebJahr: 1950, miete: 500, heizkosten: 100, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 700 }, 'ga', SA_KOPF('Grundsicherung im Alter und bei Erwerbsminderung') + 'Regelbedarf 563,00\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf 1.163,00\nanzurechnendes Einkommen 700,00\nPfändung 120,00\nAuszahlungsbetrag 343,00\n', { profi });
      ck(`[p1-netz] Sozialamt ${profi ? 'Profi' : 'privat'}: Unterschied = Zeile „Pfändung“ → kein Grund`, !sn.gruende().length && /Der Unterschied entspricht/.test(sn.erg()), [sn.erg().slice(0, 300), sn.gruende()]); sn.s.w.close();
    } }
  // ---------- Nachprüfung PR #420: Sicherheitsnetz darf echte Fehlbeträge nicht verschlucken ----------
  { const fb = R.sgb2Freibetrag(1200, false), ein = r2(950 - fb);
    const brief = (d, extra) => `${KOPF}Regelbedarf ${eu(RB)}\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf ${eu(RB + 600)}\nBruttoeinkommen 1.200,00\nNettoeinkommen 950,00\nAbsetzbetrag nach § 11b Abs. 2 SGB II 100,00\nFahrtkosten 35,00\nWerbungskostenpauschale 15,33\n${extra || ''}Erwerbstätigenfreibetrag ${eu(r2(fb - 100))}\nanzurechnendes Einkommen ${eu(ein)}\nZahlbetrag ${eu(r2(RB + 600 - ein - d))}\n`;
    ck('[p1-netz] Einkommensbereinigung (Fahrtkosten, Werbungskosten, Absetzbetrag, Freibetrag) zählt nie als Netz-Betrag', !(L.lies(brief(0), 'jc').weitere || []).length, L.lies(brief(0), 'jc').weitere);
    for (const d of [15, 30, 50, 100]) {
      const a = await app({ miete: 500, heizkosten: 100, ek1Art: 'lohn', ek1Brutto: 1200, ek1Netto: 950 }, 'bs', brief(d), { profi: true });
      ck(`[p1-netz] Gegenprobe: echter Fehlbetrag ${d} € neben Fahrtkosten/Werbungskosten → Grund bleibt`, a.gruende().length > 0 && !/Der Unterschied entspricht/.test(a.erg()), [a.gruende(), a.erg().slice(0, 200)]); a.s.w.close();
    }
    // Zeilen, die Geld dazugeben, zählen nie (t15): echter Fehlbetrag in gleicher Höhe bleibt ein Grund
    const GJ = `${KOPF}Regelbedarf ${eu(RB)}\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf ${eu(RB + 600)}\n`;
    for (const [n, z, x] of [['N1', 'Hinweis: Nachzahlung 50,00', 50], ['N4', 'Einmalige Leistung Erstausstattung 100,00', 100], ['N7', 'Erstattung Mietkaution an Sie 100,00', 100]]) {
      const a = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', GJ + `${z}\nZahlbetrag ${eu(RB + 600 - x)}\n`, { profi: true });
      ck(`[p1-netz] Gegenprobe ${n} „${z}“: Zeile gibt Geld dazu → echter Fehlbetrag ${x} € bleibt mit Grund`, a.gruende().length > 0 && !/Der Unterschied entspricht/.test(a.erg()), [a.gruende(), a.erg().slice(0, 200)]); a.s.w.close();
    }
    { const a = await app({ gebJahr: 1950, miete: 500, heizkosten: 100, ek1Art: 'rente', ek1Brutto: 620, ek1Netto: 620 }, 'ga', SA_KOPF('Grundsicherung im Alter und bei Erwerbsminderung') + `Regelbedarf ${eu(RB)}\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf ${eu(RB + 600)}\nanzurechnendes Einkommen 620,00\nBarbetrag 50,00\nZahlbetrag ${eu(RB + 600 - 620 - 50)}\n`, { profi: true });
      ck('[p1-netz] Gegenprobe S3 Sozialamt „Barbetrag 50,00“ → echter Fehlbetrag bleibt mit Grund', a.gruende().length > 0 && !/Der Unterschied entspricht/.test(a.erg()), [a.gruende(), a.erg().slice(0, 200)]); a.s.w.close(); }
    const mb = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', `${KOPF}Regelbedarf ${eu(RB)}\nKosten der Unterkunft und Heizung 600,00\nMehrbedarf Ernährung 50,00\nGesamtbedarf ${eu(RB + 650)}\nZahlbetrag ${eu(RB + 600)}\n`, { profi: true });
    ck('[p1-netz] Gegenprobe: Mehrbedarf in Höhe des Unterschieds zählt nie als Netz-Betrag', !/Der Unterschied entspricht/.test(mb.erg()), mb.erg().slice(0, 300)); mb.s.w.close();
    const UNB = [['Pfändung', 120], ['Erstattungsanspruch Krankenkasse', 75], ['Abschlag Abfall direkt', 40], ['Abtretung an Inkasso', 90], ['Weiterleitung Kita-Beitrag', 35], ['Vorschuss-Verrechnung', 60], ['abgeführt an Beitragsservice', 18.36], ['Unterhaltspfändung', 150]];
    for (const [w, x] of UNB) { const f = L.lies(KOPF + `Regelbedarf ${eu(RB)}\nKosten der Unterkunft und Heizung 600,00\nGesamtbedarf ${eu(RB + 600)}\n${w} ${eu(x)}\nAuszahlungsbetrag ${eu(r2(RB + 600 - x))}`, 'jc'); ck(`[p1-netz] Lesen „${w}“ → Netz-Betrag ${eu(x)} (Stichwort oder Position)`, (f.weitere || []).includes(x), f.weitere); } }
  // ---------- Nachprüfung PR #420: „Unterkunft“ nur mit genau einem Betrag (N-E1) ----------
  { const z = (t) => lj(`Regelbedarf ${eu(RB)}\n` + t).felder;
    for (const [w, x] of [['Unterkunft 475,00 Nebenkosten 60,00', 60], ['Unterkunft 475,00 Warmwasser 13,00', 13], ['Unterkunft 475,00 Heizkosten 85,00', 85]]) {
      const f = z(`${w}\nHeizung 85,00\nZahlbetrag ${eu(RB + 620)}`);
      ck(`[p1-zeilen] „${w}“ (zwei Beträge) → nie Miete oder Unterkunft = ${x}`, f['bs-miete'] !== x && f['bs-b-kdu'] !== x, f);
    }
    const h = z(`Unterkunft inkl. Heizkosten 560,00\nZahlbetrag ${eu(RB + 560)}`);
    ck('[p1-zeilen] „Unterkunft inkl. Heizkosten 560,00“ → Unterkunft und Heizung 560, nicht Heizkosten 560', h['bs-b-kdu'] === 560 && h['bs-heiz'] == null, h);
    for (const profi of [false, true]) for (const [w, c] of [['Unterkunft 475,00 Nebenkosten 60,00\nHeizung 85,00', { miete: 535, heizkosten: 85 }], ['Unterkunft 475,00 Warmwasser 13,00\nHeizung 85,00', { miete: 475, heizkosten: 85 }]]) {
      const a = await app(Object.assign({ ek1Art: 'ohne' }, c), 'bs', `${KOPF}Regelbedarf ${eu(RB)}\n${w}\nZahlbetrag ${eu(RB + 620)}\n`, { profi });
      ck(`[p1-zeilen] ${profi ? 'Profi' : 'privat'} „${w.split('\n')[0]}“: kein erfundener Grund mit 60 € oder 13 €`, !a.gruende().some((g) => /\b(60|13),00 €/.test(g)) && !['60', '13'].includes(a.s.$('bs-b-miete').value) && !['60', '13'].includes(a.s.$('bs-b-kdu').value), [a.gruende(), a.s.$('bs-b-miete').value, a.s.$('bs-b-kdu').value]); a.s.w.close();
    } }
  // ---------- 5: „Tatsächliche Kosten der Unterkunft“ allein ----------
  { const k = (t) => lj(`Regelbedarf ${eu(RB)}\n` + t).felder['bs-b-kdu'];
    ck('[p1-tats] nur „Tatsächliche Kosten der Unterkunft 700“, Zahlbetrag passt nicht dazu → leer', k(`Tatsächliche Kosten der Unterkunft 700,00\nZahlbetrag ${eu(RB + 600)}`) === undefined);
    ck('[p1-tats] passt zum Gesamtbedarf → 700', k(`Tatsächliche Kosten der Unterkunft 700,00\nGesamtbedarf ${eu(RB + 700)}\nZahlbetrag ${eu(RB + 700)}`) === 700);
    ck('[p1-tats] ohne Gesamtbedarf, Zahlbetrag mit Einkommen passt → 700', k(`Tatsächliche Kosten der Unterkunft 700,00\nanzurechnendes Einkommen 200,00\nZahlbetrag ${eu(RB + 500)}`) === 700);
    ck('[p1-tats] Kürzung im Satz, Gesamtbedarf mit 600 → nicht 700', k(`Tatsächliche Kosten der Unterkunft 700,00\nGesamtbedarf ${eu(RB + 600)}\nZahlbetrag ${eu(RB + 600)}`) !== 700); }

  // ---------- 6: Kinderzuschlag auf volle Euro (§ 11 Abs. 2 BKGG) ----------
  { const f = { eltern: [{ brutto: 1500, netto: 1130 }], kinder: [{ alter: 8, unterhalt: 0 }, { alter: 10, unterhalt: 0 }], wohnkosten: 700, datum: '2026-12-10' }, roh = KZ.rechne(f, R).kiz;
    const p = KZ.pruefe(Object.assign({}, f, { bescheid: { kiz: Math.round(roh) } }), R), kp = p.posten.find((x) => x.key === 'kiz');
    ck('[p1-kiz-rund] Vergleich mit dem auf Euro gerundeten Betrag, passt', kp.erwartet === Math.round(roh) && kp.wirkung === 'passt', [roh, kp]);
    ck('[p1-kiz-rund] kaufmännisch: 0,50 nach oben, 0,49 nach unten', KZ.euro(735.5) === 736 && KZ.euro(735.49) === 735);
    const q = KZ.pruefe(Object.assign({}, f, { bescheid: { kiz: Math.round(roh) - 30, einkommen: KZ.rechne(f, R).einkEltern } }), R).posten.find((x) => x.key === 'kiz');
    ck('[p1-kiz-rund] Gegenprobe: 30 € zu wenig → zu wenig', q.wirkung === 'zuWenig', q); }

  // ---------- 7: Wohngeld ----------
  { const f = { personen: 2, stufe: 3, bruttokalt: 600, alleinerziehend: true, mitglieder: [{ art: 'lohn', brutto: 1500, abzug: 20, abzugOffen: true, person: '1' }], datum: '2026-12-10' };
    const mit = W.rechne(f, R), ohneH = W.rechne(Object.assign({}, f, { alleinerziehend: false }), R, { egHoch: true });
    const pr = (eink, wg) => W.pruefe(Object.assign({}, f, { bescheid: { miete: mit.miete, einkommen: eink, wohngeld: wg } }), R).posten;
    const x = pr(ohneH.einkommen, ohneH.wohngeld);
    ck('[p1-wg-ae] offener Abzug, Freibetrag für Alleinerziehende fehlt → bitte prüfen mit Frage, kein Grund', x.find((p) => p.key === 'einkommen').wirkung === 'pruefen' && x.find((p) => p.key === 'einkommen').frageRs === 'wgae' && !x.some((p) => p.grund), x);
    const y = pr(mit.einkommen, mit.wohngeld);
    ck('[p1-wg-ae] Gegenprobe: mit Freibetrag → passt', y.every((p) => p.wirkung === 'passt'), y);
    const w = (t) => L.lies('Stadt Musterstadt - Wohngeldstelle\nAktenzeichen: WG-1\nDatum: 10.12.2026\nWohngeldbescheid\n' + t + '\nWohngeld monatlich: 250,00 EUR', 'wg').felder['wg-b-miete'];
    ck('[p1-wg-hoechst] nur „Höchstbetrag“ und „Heizkostenentlastung“ (auch in einer Zeile oder „einschließlich“) → keine Miete', [w('Höchstbetrag 599,00 EUR\nHeizkostenentlastung 110,00 EUR'), w('Höchstbetrag 599,00 EUR Heizkostenentlastung 110,00 EUR'), w('Höchstbetrag einschließlich Heizkostenentlastung 709,00 EUR')].every((v) => v === undefined));
    ck('[p1-wg-hoechst] Gegenprobe: „zu berücksichtigende Miete“ wird gelesen', w('Höchstbetrag 599,00 EUR\nzu berücksichtigende Miete 650,00 EUR') === 650); }

  // ---------- 8: Lesen ----------
  { const bg = (t) => L.lies('Jobcenter Musterstadt\nDatum: 10.12.2026\nBewilligungsbescheid SGB II\n' + t + '\nRegelbedarf 563,00', 'jc').felder['bs-bg'];
    ck('[p1-bg] BG-Nummer mit „BG“ in der Mitte (andere Längen, Bindestriche)', bg('BG-Nummer: 735BG12345') === '735BG12345' && bg('BG-Nr.: 73514-BG-0012345') === '73514BG0012345' && bg('BG-Nummer: 12345BG67890') === '12345BG67890', [bg('BG-Nummer: 735BG12345'), bg('BG-Nr.: 73514-BG-0012345')]);
    ck('[p1-bg] Gegenprobe: bekannte Formen bleiben', bg('BG-Nummer: 73514//0012345') === '73514//0012345' && bg('82746BG0033542') === '82746BG0033542');
    const sp = lj('Bedarfe Person 1 Person 2\nRegelbedarf 506,00 506,00\nMehrbedarf Ernährung 56,30 0,00\nKosten der Unterkunft und Heizung 350,00 350,00\nGesamtbedarf 1.768,30\nZahlbetrag 1.768,30').felder;
    ck('[p1-spalten] Spalten je Person mit „Mehrbedarf Ernährung“ → Regelbedarf 1.012 und Unterkunft 700, Ernährung ohne Feld', sp['bs-b-regel'] === 1012 && sp['bs-b-kdu'] === 700 && sp['bs-b-mehr'] == null, sp);
    const sp0 = lj('Bedarfe Person 1 Person 2\nRegelbedarf 506,00 506,00\nKosten der Unterkunft und Heizung 350,00 350,00\nGesamtbedarf 1.800,00\nZahlbetrag 1.800,00').felder;
    ck('[p1-spalten] Gegenprobe: Summe geht nicht auf → leer', sp0['bs-b-regel'] == null && sp0['bs-b-kdu'] == null, sp0);
    const fk = (t) => L.lies('Familienkasse Bayern Nord\nKindergeldnummer: 123FK456789\nDatum: 10.12.2026\nBescheid über Kinderzuschlag\n' + t, 'fk');
    const a = fk('Kinderzuschlag für Lena: 297,00 Euro monatlich\nKinderzuschlag für Tim: 250,00 Euro monatlich'), b = fk('Kind Lena Kinderzuschlag monatlich 297,00 Euro\nKind Tim Kinderzuschlag monatlich 250,00 Euro'), c = fk('Kinderzuschlag je Kind 297,00 Euro'), d = fk('Kinderzuschlag monatlich insgesamt 594,00 Euro (297,00 Euro je Kind)');
    ck('[p1-kiz-kind] nur Beträge je Kind → Summe 547 € (abgeleitet), nie nur der erste', a.felder['kz-b-kiz'] === 547 && b.felder['kz-b-kiz'] === 547 && a.abgeleitet.includes('kz-b-kiz'), [a.felder, b.felder]);
    ck('[p1-kiz-kind] „je Kind“ ohne Zahl der Kinder → leer, wird nachgefragt', c.felder['kz-b-kiz'] == null && c.unsicher.includes('kz-b-kiz'), c);
    ck('[p1-kiz-kind] Gegenprobe: Zeile „insgesamt“ bleibt', d.felder['kz-b-kiz'] === 594, d.felder);
    const m1 = fk('Kinderzuschlag für Januar 2027: 547,00 Euro\nKinderzuschlag für Februar 2027: 547,00 Euro'), m2 = fk('Kinderzuschlag für Ihr Kind Lena 297,00 Euro\nKinderzuschlag für Ihr Kind Tim 250,00 Euro');
    ck('[p1-kiz-kind] Monate sind keine Kinder: nie 1.094 €', m1.felder['kz-b-kiz'] !== 1094, m1.felder);
    ck('[p1-kiz-kind] „für Ihr Kind Lena“ zählt als Kind', m2.felder['kz-b-kiz'] === 547, m2.felder);
    ck('[p1-kiz-kind] Gegenprobe: eine Zeile „für Lena und Tim monatlich 547,00“ ist der Betrag für alle', fk('Kinderzuschlag für Lena und Tim monatlich 547,00 Euro').felder['kz-b-kiz'] === 547);
    for (const t of ['Kinderzuschlag für Mai: 297,00 Euro monatlich\nKinderzuschlag für August: 250,00 Euro monatlich', 'Kind Mai Kinderzuschlag monatlich 297,00 Euro\nKind August Kinderzuschlag monatlich 250,00 Euro', 'Kinderzuschlag für Lena: 297,00 Euro monatlich\nKinderzuschlag für Mai: 250,00 Euro monatlich', 'Kinderzuschlag für Juli 2027 297,00 Euro\nKinderzuschlag für August 2027 297,00 Euro', 'Kinderzuschlag für Kalendermonat 547,00 Euro\nKinderzuschlag für Folgemonate 547,00 Euro']) {
      const x = fk(t).felder['kz-b-kiz']; ck(`[p1-kiz-kind] mehrere Zeilen „für …“ ohne sichere Namen → nie die erste Zeile allein, nie summiert, leer: ${t.split('\n')[0]}`, x == null, x);
    } }

  // ---------- 9: kurzer Bewilligungszeitraum ----------
  { const z = (satz) => lj(`auf Ihren Antrag bewillige ich Ihnen Leistungen ${satz}.\nRegelbedarf 563,00`).zeitraum;
    ck('[p1-zeitraum] „für die Zeit vom 01.11.2026 bis 30.04.2027“ → 6 Monate', JSON.stringify(z('für die Zeit vom 01.11.2026 bis 30.04.2027')) === JSON.stringify({ von: '2026-11-01', bis: '2027-04-30', monate: 6 }));
    ck('[p1-zeitraum] nicht sicher (zwei verschiedene Zeiträume, kein Monatsende) → nichts', z('für die Zeit vom 01.11.2026 bis 30.04.2027 und für die Zeit vom 01.05.2027 bis 31.10.2027') === undefined && z('für die Zeit vom 15.11.2026 bis 30.04.2027') === undefined);
    const txt = (bis) => B.jc({ regel: RB, gm: 500, heiz: 100, eink: 0, kg: 0 }).replace('bis 31.10.2027', 'bis ' + bis);
    const a = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', txt('30.04.2027'), {});
    ck('[p1-zeitraum] in der App: 6 Monate → Hinweis mit Zeitraum und neuem Antrag', /Bewilligt nur für die Zeit vom 01\.11\.2026 bis 30\.04\.2027/.test(a.erg()), a.erg().slice(0, 400)); a.s.w.close();
    const b = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', txt('31.10.2027'), {});
    ck('[p1-zeitraum] Gegenprobe: 12 Monate → kein Hinweis', !/Bewilligt nur für/.test(b.erg()), b.erg().slice(0, 300)); b.s.w.close(); }

  // ---------- 10: zweites Schreiben und zweite Frist ----------
  for (const profi of [false, true]) {
    const n = profi ? 'Profi' : 'privat', A = B.jc({ regel: RB, gm: 500, heiz: 100, eink: 0, kg: 0 }), Bt = A.replace(/73514\/\/0012345/g, '99999//0054321');
    const a = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', A, { profi });
    a.wid(); await K.warte(450); ck(`[p1-ersetzen] ${n} Gegenprobe: erstes Schreiben ohne Frage gespeichert`, !a.s.$('bs-ersetzen') && /73514\/\/0012345/.test(a.gespeichert()));
    a.wid(); await K.warte(450); ck(`[p1-ersetzen] ${n} Gegenprobe: derselbe Bescheid noch einmal → keine Frage`, !a.s.$('bs-ersetzen'));
    a.lies(Bt); a.haken(); a.wid(); await K.warte(450);
    ck(`[p1-ersetzen] ${n}: anderer Bescheid (andere Nummer) → Frage, altes Schreiben bleibt`, !!a.s.$('bs-ersetzen') && a.s.$('bs-wid-text').hidden && /73514\/\/0012345/.test(a.gespeichert()), a.gespeichert().slice(0, 200));
    a.k('bs-ersetzen-nein'); await K.warte(450); ck(`[p1-ersetzen] ${n}: „Abbrechen“ → Frage weg, altes Schreiben bleibt`, !a.s.$('bs-ersetzen') && /73514\/\/0012345/.test(a.gespeichert()));
    a.wid(); a.k('bs-ersetzen-ja'); await K.warte(450); ck(`[p1-ersetzen] ${n}: „Ersetzen“ → neues Schreiben gespeichert`, !a.s.$('bs-ersetzen') && !a.s.$('bs-wid-text').hidden && /99999\/\/0054321/.test(a.gespeichert()));
    ck(`[p1-ersetzen] ${n}: keine Skriptfehler`, !a.s.errors.length, a.s.errors.slice(0, 2)); a.s.w.close();
  }
  // [vf-fremd] Zwei Bescheide mit demselben Datum: die zweite „Frist merken“ findet dieselbe Frist schon vor („da“). Wird danach das Datum
  // des zweiten berichtigt, darf die Frist des ersten nicht gelöscht werden (Stand Nacht 26.12., vorschau.js fristOpt)
  { const A = B.jc({ regel: RB, gm: 500, heiz: 100, eink: 0, kg: 0 }), a = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', A, {});
    const merk = async () => { a.s.$('bs-fristbox').querySelector('.fri-merken-btn').click(); await K.warte(200); };
    await merk(); const d1 = a.s.$('bs-datum').value;
    a.tipp('bs-bg', '99999//0054321'); await K.warte(100); await merk();
    ck('[vf-zwei] zweiter Bescheid (andere Nummer), gleiches Datum: eigene Frist', a.fristen().length === 2 && a.fristen().every((f) => f.basis.datum === d1) && new Set(a.fristen().map((f) => f.schluessel)).size === 2, a.fristen());
    { const l = JSON.parse(a.s.mem['lotse.fristliste']); const erst = l.e.find((f) => /0012345/.test(f.schluessel || '')) || l.e[l.e.length - 1];
      ck('[vf-zwei] Frist des ersten Bescheids gehört zur ersten Nummer', !!erst && /0012345$/.test(erst.schluessel || ''), l.e.map((f) => f.schluessel)); }
    a.tipp('bs-datum', '2026-12-11'); await K.warte(100); await merk();
    ck('[vf-fremd] Datum des zweiten berichtigt: nur dessen Frist ersetzt, die des ersten bleibt', a.fristen().length === 2 && a.fristen().some((f) => f.basis.datum === d1) && a.fristen().some((f) => f.basis.datum === '2026-12-11'), a.fristen().map((f) => f.basis.datum));
    ck('[vf-fremd] keine Skriptfehler', !a.s.errors.length, a.s.errors.slice(0, 2)); a.s.w.close(); }
  // [vf-fremd] Ohne Bescheid-Nummer: dieselbe Frist steht schon (z. B. von Hand angelegt) → „da“; beim Berichtigen des Datums bleibt sie
  { const A = B.jc({ regel: RB, gm: 500, heiz: 100, eink: 0, kg: 0 }), a = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', A, {});
    const merk = async () => { a.s.$('bs-fristbox').querySelector('.fri-merken-btn').click(); await K.warte(200); };
    a.tipp('bs-bg', ''); await K.warte(100); const d1 = a.s.$('bs-datum').value;
    a.s.w.FristenOrdner.hinzu({ art: 'wid', stelle: 'jc', basis: { datum: d1 }, quelle: 'hand' }); await K.warte(400);
    await merk(); ck('[vf-fremd] ohne Nummer, Frist schon da: keine zweite', a.fristen().length === 1, a.fristen());
    a.tipp('bs-datum', '2026-12-11'); await K.warte(100); await merk();
    ck('[vf-fremd] ohne Nummer, Datum berichtigt: vorhandene Frist bleibt, neue kommt dazu', a.fristen().length === 2 && a.fristen().some((f) => f.basis.datum === d1 && f.quelle === 'hand'), a.fristen().map((f) => [f.basis.datum, f.quelle]));
    ck('[vf-fremd] ohne Nummer: keine Skriptfehler', !a.s.errors.length, a.s.errors.slice(0, 2)); a.s.w.close(); }
  { const A = B.jc({ regel: RB, gm: 500, heiz: 100, eink: 0, kg: 0 }), a = await app({ miete: 500, heizkosten: 100, ek1Art: 'ohne' }, 'bs', A, {});
    const merk = async () => { a.s.$('bs-fristbox').querySelector('.fri-merken-btn').click(); await K.warte(200); };
    await merk(); ck('[p1-frist] Gegenprobe: erste Frist gemerkt', a.fristen().length === 1);
    a.tipp('bs-datum', '2026-12-11'); await K.warte(100); await merk();
    ck('[p1-frist] Datum berichtigt, noch einmal gemerkt → nur die neue Frist im Ordner', a.fristen().length === 1 && a.fristen()[0].basis.datum === '2026-12-11' && /ersetzt/.test(a.s.$('bs-fristbox').textContent), a.fristen());
    const rk = [...a.s.$('bs-fristbox').querySelectorAll('button')].find((b) => /Rückgängig/.test(b.textContent)); if (rk) rk.click(); await K.warte(100);
    ck('[p1-frist] „Rückgängig“ → die alte Frist ist wieder da', a.fristen().length === 1 && a.fristen()[0].basis.datum === B.DATUM.iso, a.fristen());
    // [vf-fremd] Nach „Rückgängig“ ist die zurückgeholte Frist wieder die eigene (zurueck): erneutes Berichtigen mit gleicher Nummer ersetzt sie
    a.tipp('bs-datum', '2026-12-10'); await K.warte(100); await merk();
    ck('[vf-fremd] nach „Rückgängig“ gleiche Nummer berichtigt → genau eine Frist, „ersetzt“', a.fristen().length === 1 && a.fristen()[0].basis.datum === '2026-12-10' && /ersetzt/.test(a.s.$('bs-fristbox').textContent), a.fristen().map((f) => f.basis.datum));
    { const rk3 = [...a.s.$('bs-fristbox').querySelectorAll('button')].find((b) => /Rückgängig/.test(b.textContent)); if (rk3) rk3.click(); await K.warte(100); }
    a.tipp('bs-datum', '2026-12-08'); a.tipp('bs-bg', '99999//0054321'); await K.warte(100); await merk();
    ck('[p1-frist] von Hand anderer Bescheid (andere Nummer) → eigene Frist, die erste bleibt', a.fristen().length === 2 && a.fristen().some((f) => f.basis.datum === B.DATUM.iso), [a.fristen().map((f) => f.basis.datum), a.s.$('bs-datum').value]);
    a.lies(A.replace(/Datum: [\d.]+/, 'Datum: 15.12.2026')); await K.warte(100); await merk();
    ck('[p1-frist] Gegenprobe: neuer Brief mit anderem Datum → weitere Frist, die anderen bleiben', a.fristen().length === 3, a.fristen().map((f) => f.basis.datum)); a.s.w.close(); }

  // ---------- 11: Haken „nicht geprüft“ ----------
  { // Wohngeld, Person 2 ohne Angabe im Check (steht unter „nicht geprüft“, wie [r9-person-eink])
    const f = { personen: 2, stufe: 3, bruttokalt: 600, mitglieder: [{ art: 'lohn', brutto: 1500, abzug: 20 }, { art: 'ohne', unterhalt: 400 }], datum: '2026-12-10' }, r = W.rechne(f, R);
    const a = await app({ adults: 2, ek1Art: 'lohn', ek1Brutto: 1500, ek1Netto: 1130, miete: 700 }, 'wg', B.wg({ kalt: 600, miete: r.miete, eink: r.einkommen, wg: r.wohngeld, n: 2 }), { haken: false });
    ck('[p1-haken] Gegenprobe: ohne Haken steht die Angabe unter „nicht geprüft“', /nicht geprüft: Einkommen von Person 2/i.test(a.erg()), a.erg().slice(0, 300));
    a.haken(); const e = a.erg();
    ck('[p1-haken] nach dem Haken: nicht mehr „Nicht geprüft: Einkommen von Person 2“, sondern „Selbst eingetragen oder … geklärt“', !/[Nn]icht geprüft: Einkommen von Person 2/.test(e) && /Selbst eingetragen oder mit einer Beratung geklärt: Einkommen von Person 2/.test(e), e.slice(0, 400)); a.s.w.close(); }

  // ---------- 12: Hilfe zum Lebensunterhalt, „mindestens“ ----------
  { const t = (leistung) => SA_KOPF(leistung) + `Regelbedarf ${eu(RB)}\nKosten der Unterkunft und Heizung 560,00\nanzurechnendes Einkommen 620,00\nZahlbetrag ${eu(RB + 560 - 620)}\n`;
    ck('[p1-hlu] Brief nennt „Hilfe zum Lebensunterhalt“ → erkannt', L.lies(t('Hilfe zum Lebensunterhalt'), 'sa').leistung === 'hlu' && L.lies(t('Grundsicherung im Alter und bei Erwerbsminderung'), 'sa').leistung === 'gsa');
    ck('[p1-hlu] Schreiben: Hilfe zum Lebensunterhalt heißt nicht „Grundsicherung“', /Hilfe zum Lebensunterhalt/.test(WS.text({ art: 'gsa', sgb12: 'hlu', bescheidDatum: '2026-12-10', heute: '2026-12-20', punkte: [], fristwahrend: true })) && !/Grundsicherung/.test(WS.text({ art: 'gsa', sgb12: 'hlu', bescheidDatum: '2026-12-10', heute: '2026-12-20', punkte: [], fristwahrend: true })));
    const C = { gebJahr: 1950, miete: 460, heizkosten: 100, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 620 };
    const a = await app(C, 'ga', t('Hilfe zum Lebensunterhalt'), {}), w1 = a.wid();
    ck('[p1-hlu] in der App: Widerspruch gegen den Bescheid über Hilfe zum Lebensunterhalt', /Widerspruch gegen den Bescheid über Hilfe zum Lebensunterhalt/.test(w1) && !/Grundsicherung im Alter/.test(w1), w1.split('\n').slice(6, 8)); a.s.w.close();
    const b = await app(C, 'ga', t('Grundsicherung im Alter und bei Erwerbsminderung'), {}), w2 = b.wid();
    ck('[p1-hlu] Gegenprobe: Grundsicherung im Alter bleibt', /Grundsicherung im Alter und bei Erwerbsminderung/.test(w2), w2.split('\n').slice(6, 8)); b.s.w.close(); }
  { const uv = R.uvgSatz(2026.95).bis11, f0 = { eltern: [{ brutto: 1500, netto: 1130 }], kinder: [{ alter: 8, unterhalt: 0 }], wohnkosten: 700, datum: '2026-12-10' };
    const mitUv = KZ.rechne(Object.assign({}, f0, { kinder: [{ alter: 8, unterhalt: uv }] }), R), ohneUv = KZ.rechne(f0, R);
    const C = { kids: 1, kidsAlter: true, unterhaltFehlt: true, miete: 600, ek1Art: 'lohn', ek1Brutto: 1500, ek1Netto: 1130 };
    const text = (kiz) => B.kz({ wohn: 700, bedarf: mitUv.bedarf, eink: mitUv.einkEltern, kiz });
    if (mitUv.kiz > 40) {
      const a = await app(C, 'kz', text(Math.round(mitUv.kiz) - 30), { profi: true }); a.tipp('kk-a-1', '8'); const e = a.erg();
      ck('[p1-mind] möglicher Unterhaltsvorschuss, auch dann zu wenig → „mindestens“ beim Betrag, „bis zu“ in der Rechnung', /mindestens/.test(e) && (ohneUv.kiz - mitUv.kiz < 1 || /Kinderzuschlag bis zu/.test(e)), e.slice(0, 500)); a.s.w.close();
      const b = await app(Object.assign({}, C, { unterhaltFehlt: false }), 'kz', text(Math.round(ohneUv.kiz) - 30), { profi: true }); b.tipp('kk-a-1', '8');
      ck('[p1-mind] Gegenprobe: ohne möglichen Unterhaltsvorschuss kein „mindestens“', !/mindestens/.test(b.erg()), b.erg().slice(0, 300)); b.s.w.close();
    } else ck('[p1-mind] Testfall hat Kinderzuschlag mit Unterhaltsvorschuss', false, mitUv);
    const liste = WS.beratungsliste({ art: 'kiz', bescheidDatum: '2026-12-10', heute: '2026-12-20', posten: [{ name: 'Kinderzuschlag', bescheid: 100, erwartet: 200, mindestens: true }], alle: [], eur: (x) => x + ' €' });
    ck('[p1-mind] Liste für die Beratung: „allgemeine Rechnung mindestens …“', /allgemeine Rechnung mindestens 200 €/.test(liste), liste); }
}
lauf().then(ende, (e) => { console.log('FAIL [p1] Abbruch: ' + (e && e.stack)); process.exit(1); });
