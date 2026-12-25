// [kette-bescheid-abgleich] Antrag und Check verschieden (Fund der Prozesskette [kette-antraege], 25.12.2026, ernst): Die Bescheid-Prüfung rechnet mit dem Check. Steht im Antrag etwas
// anderes, wäre „stimmt überein“ eine falsche Entwarnung. Erwartet: Hinweis über der Prüfung und direkt über dem Ergebnis, mit Knöpfen; ohne Unterschied nichts (Gegenprobe).
// Jede Bescheidart × privat/Beratung × Art des Unterschieds (Personen, Miete, Heizung, Einkommen), dazu Klären, Vorgangswechsel, Löschen, Antrag schließen.
// Aufruf: node test/test-kette-bescheid-abgleich.js   (vorher UMFANG=start node scripts/build.js)
'use strict';
const K = require('./kette-hilfe.js'), A = require('./kette-antraege-hilfe.js'), T = require('./profi-testlizenz.js'), BA = require('../src/bescheid-abgleich.js'), AC = require('../src/akte-check.js'), { ck, ende } = K.pruefer('kette-bescheid-abgleich'), { klick } = A, { bis, warte } = K;
const P = [{ vor: 'Maria', nach: 'Beispiel', geb: '04.05.1990' }, { vor: 'Leo', nach: 'Beispiel', geb: '14.03.2018' }], MIETE = { grundmiete: '650', nebenkosten: '100', heizkosten: '100', brutto: '1000', netto: '800', personenWohnung: '2' };
const STATE = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 1000, ek1Netto: 800, miete: 850, heizkosten: 100, mietstufe: '3', vermoegen: 500, gebJahr: 1990, plz: '90419', bezug: { kindergeld: true } };
const ARTEN = { jc: ['bs', 'p-bescheid'], sa: ['ga', 'p-gsa'], wg: ['wg', 'p-wg'], fk: ['kz', 'p-kiz'] };
// [Name, Änderung am Check, erwarteter Text, echter Widerspruch]
const FAELLE = [['Miete', { miete: 700 }, /Miete mit Nebenkosten und Heizung: im Antrag 850 €, im Check 700 €\./, true], ['Personen: Partner', { adults: 2, ek2Art: 'ohne' }, /im Antrag eine Person, im Check zwei Personen\./, true],
  ['Personen: Kinder', { kids: 2 }, /Kinder im Haushalt: im Antrag 1 Kind .*, im Check 2 Kinder/, true], ['Heizung', { heizkosten: 40 }, /Heizkosten: im Antrag ein anderer Betrag, im Check 40 €\./, true], ['Einkommen: keins im Check', { ek1Art: 'ohne', ek1Brutto: '', ek1Netto: '' }, /Einkommen: Im Antrag stehen Einnahmen/, false]];
const hinweis = (s) => s.$('baHinweis'), ueber = (s) => s.$('baErgebnis'), da = (s) => !!hinweis(s) && !!ueber(s), glatt = (t) => t.replace(/\u00a0|\u202f/g, ' '), klein = (s) => (hinweis(s) ? glatt(hinweis(s).textContent) : 'kein Hinweis').slice(0, 400);
async function brief(s, art) { K.nav(s, 'start'); klick(s, s.$('goBriefe')); klick(s, s.$('brief-' + art)); await warte(15); }
async function seite(rolle, lic, state) { const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start', html: rolle === 'profi' ? lic.html(K.roh('start')) : undefined }); await A.vorbereiten(s);
  if (rolle === 'profi') { await bis(() => s.$('plCode')); s.$('plCode').value = lic.gueltig; klick(s, s.$('plEinlesen')); await bis(() => s.w.SoloProfi.frei()); await bis(() => s.$('beratungBtn')); klick(s, s.$('beratungBtn')); }
  await A.check(s, state || STATE); return s; }
const antrag = async (s) => { await A.direkt(s, 'ggeld'); const r = A.jobcenter(s, P, MIETE, { familie: ['ledig', 'Alle Kinder sind meine eigenen', 'beziehung:leiblich:1'] }); A.zu(s); await A.gespeichert(s); return r; };
// ---------- Regeln (rein) ----------
{ const U = (l) => ({ unterschiede: () => l, wort: AC.wort }), x = (o) => Object.assign({ feld: 'miete', titel: 'Miete', art: 'widerspruch', imCheck: 750, inAkte: 920, frage: '', nurMit: '' }, o), v = (l, s) => BA.vergleich(U(l), s || {}, {}, '2026-12-25');
  ck('Widerspruch: beide Werte im Satz', glatt(v([x()]).zeilen[0]) === 'Miete: im Antrag 920 €, im Check 750 €.' && v([x()]).klar, v([x()])); ck('nichts verschieden: kein Hinweis', v([]) === null);
  ck('Im Check noch leer: kein Hinweis, die Prüfung fragt selbst', v([x({ art: 'leer', imCheck: null }), x({ art: 'unklar', imCheck: null })]) === null); ck('anderes Feld (Postleitzahl): kein Hinweis', v([x({ feld: 'plz' })]) === null);
  const u = v([x({ art: 'unklar', frage: 'Im Antrag stehen verschiedene Mieten.' })]); ck('unklar: milder, ohne erfundenen Betrag', u && !u.klar && !/920/.test(u.zeilen[0]), u); ck('Heizkosten im Check leer: kein Hinweis', v([x({ feld: 'heizkosten', art: 'hinweis' })], { heizkosten: '' }) === null);
  const E = { unterschiede: (c, d, t, o) => (o.entschieden ? [] : [x({ setzt: { miete: 920 } }), x({ feld: 'heizkosten', art: 'hinweis', setzt: null })]), wort: AC.wort }, e = BA.vergleich(E, { heizkosten: 40 }, {}, '2026-12-25', {}); ck('entschieden zählt nur bei einer echten Wahl, „Gesehen“ nicht', e && e.zeilen.length === 1 && /Miete: im Antrag ein anderer/.test(e.zeilen[0]), e);
  const F = Object.keys(BA.FELDER), bekannt = Object.keys(AC.TITEL).concat(Object.keys(AC.THEMEN)); ck('jedes Feld gibt es im Vergleich', F.every((f) => bekannt.includes(f)), F.filter((f) => !bekannt.includes(f))); }
(async () => {
  const lic = await T.testLizenzen();
  for (const rolle of ['privat', 'profi']) {
    const s = await seite(rolle, lic), r = await antrag(s); ck(rolle + ': Antrag ausgefüllt', !r.spaeter.length && A.akte(s).personen.length === 2, r.spaeter);
    for (const art of Object.keys(ARTEN)) {
      const [p, teil] = ARTEN[art], t = rolle + '/' + art + ': '; await A.check(s, STATE); await brief(s, art); ck(t + 'Gegenprobe ohne Unterschied: kein Hinweis', !s.$(teil).hidden && !hinweis(s) && !ueber(s), klein(s));
      for (const [name, o, re, klar] of FAELLE) {
        await A.check(s, Object.assign({}, STATE, o)); await brief(s, art); ck(t + name + ': Hinweis mit beiden Angaben', da(s) && re.test(klein(s)), klein(s)); if (!da(s)) continue;
        ck(t + name + ': steht vor der Prüfung, ein zweiter direkt über dem Ergebnis', s.$('checkBox').firstElementChild === hinweis(s) && ueber(s).nextElementSibling === s.$(p + '-erg'));
        if (klar) ck(t + name + ': sagt klar, dass die Prüfung sonst nicht stimmt', /Kläre das zuerst, sonst stimmt die Prüfung nicht/.test(hinweis(s).textContent) && /kann falsch sein/.test(ueber(s).textContent), klein(s));
        ck(t + name + ': Knöpfe da', ['baAntrag', 'baAnsehen'].every((id) => s.$(id)) && !!(s.$('baKlaeren') || s.$('baCheck')));
      }
      await A.check(s, STATE); await brief(s, art); ck(t + 'im Check berichtigt: Hinweis weg', !hinweis(s) && !ueber(s), klein(s));
    }
    await brief(s, 'pk'); ck(rolle + ': Pflegekasse ohne Hinweis', !hinweis(s)); ck(rolle + ': keine Skriptfehler', !s.errors.length, s.errors.slice(0, 2)); s.w.close();
    // Einkommen mit Betrag: aus dem Wohngeldantrag (der Jobcenter-Antrag fragt keinen Betrag)
    const e = await seite(rolle, lic, Object.assign({}, STATE, { ek1Brutto: 1600, ek1Netto: 1200 })); await A.direkt(e, 'wohngeld'); const g = A.fragen(e, P, { familienstand: 'ledig', gesamtmiete: '850', brutto: [{ art: 'Lohn', betrag: '1000', turnus: 'monat' }] }, 1); A.zu(e); await A.gespeichert(e); ck(rolle + ': Wohngeldantrag ausgefüllt', !!g.ende && !g.fehler.length, g.fehler);
    for (const art of Object.keys(ARTEN)) { await brief(e, art); ck(rolle + '/' + art + ': Einkommen mit beiden Beträgen', da(e) && /Dein Einkommen: im Antrag [^,]*1\.000 €[^,]*, im Check [^,]*1\.600 €/.test(klein(e)), klein(e)); } e.w.close();
  }
  // ---------- Klären ----------
  const s = await seite('privat', lic, Object.assign({}, STATE, { miete: 700 })); await brief(s, 'jc'); ck('ohne Antrag: kein Hinweis', !hinweis(s)); await antrag(s); await brief(s, 'jc'); ck('nach dem Antrag: Hinweis', da(s), klein(s));
  klick(s, s.$('baAnsehen')); ck('„Ansehen“ führt zum Hinweis', hinweis(s).contains(s.d.activeElement));
  klick(s, s.$('baAntrag')); await bis(() => A.offen(s) && A.titel(s)); ck('„Antrag öffnen“ öffnet den Antrag', A.offen(s)); await A.check(s, STATE); A.zu(s); await warte(15); ck('Antrag zu, jetzt gleich: Hinweis weg', !hinweis(s) && !ueber(s), klein(s));
  const HEIZ = Object.assign({}, STATE, { heizkosten: 40 }), M700 = Object.assign({}, STATE, { miete: 700 }), waehle = (feld, w) => { const e = hinweis(s).querySelector('[data-ac="' + feld + '"] input[value="' + w + '"]'); if (!e) return false; e.checked = true; K.fire(s, e, 'change'); return true; }, mieteJetzt = () => JSON.parse(A.daten(s)['lotse.state']).s.miete, los = () => klick(s, hinweis(s).querySelector('.ac-los'));
  await A.check(s, HEIZ); await brief(s, 'jc'); klick(s, s.$('baCheck')); await warte(10); ck('nur die Heizung: „Im Check ändern“ führt zum Check', !s.$('v-leistungen').hidden && s.$('v-briefe').hidden); ck('dort bei den Heizkosten', s.w.Schritte.weg() !== 'schritt' || s.w.Schritte.pos() === 'heizkosten', [s.w.Schritte.weg(), s.w.Schritte.pos()]);
  await A.check(s, M700); await brief(s, 'jc'); klick(s, s.$('elSelbst')); await warte(10); ck('Prüfung hat zuerst die Miete aus dem Check', s.$('bs-miete').value === '600', s.$('bs-miete').value); klick(s, s.$('baKlaeren')); ck('„Jetzt klären“: beide Werte zur Wahl, nichts vorgewählt', /850/.test(klein(s)) && /700/.test(klein(s)) && !hinweis(s).querySelector('[data-ac="miete"] input:checked'), klein(s)); ck('Ergebnis-Hinweis bleibt, solange nichts gewählt ist', !!ueber(s));
  los(); ck('ohne Wahl: Meldung, Hinweis bleibt', /Bitte wähle noch aus/.test(klein(s)) && da(s), klein(s));
  ck('Antrag wählen', waehle('miete', 'akte')); los(); await bis(() => mieteJetzt() === 850, 2000); ck('Wert aus dem Antrag: Check geändert, Hinweis weg', !da(s) && !ueber(s) && mieteJetzt() === 850, [klein(s), mieteJetzt()]); ck('Bescheid-Prüfung: alte Miete weg', s.$('bs-miete').value === '' && s.$('bs-heiz').value === '' /* „davon Heizkosten“ gehörte zur alten Miete, ohne sie fragt die Prüfung die Miete neu */, [s.$('bs-miete').value, s.$('bs-heiz').value]);
  await A.check(s, M700); await brief(s, 'jc'); klick(s, s.$('baKlaeren')); waehle('miete', 'check'); los(); await bis(() => A.offen(s), 3000); ck('Check stimmt: Die Frage nach der Miete geht im Antrag auf, nichts wird still geändert', A.offen(s) && s.w.__solo.state().miete === 700 && !(await A.akte(s)).checkEntschieden, A.titel(s));
  A.zu(s); await warte(20); ck('Antrag nicht geändert: Hinweis bleibt', da(s) && /Miete mit/.test(klein(s)), klein(s));
  await A.check(s, Object.assign({}, STATE, { miete: 600 })); await brief(s, 'jc'); ck('Miete im Check wieder geändert: Hinweis kommt wieder', da(s), klein(s));
  await A.check(s, Object.assign({}, HEIZ, { miete: 650 })); await brief(s, 'jc'); klick(s, s.$('baKlaeren')); waehle('miete', 'akte'); await A.check(s, HEIZ); await brief(s, 'jc'); ck('nur noch die Heizung offen', da(s) && !/Miete mit/.test(klein(s)), klein(s)); s.w.AkteCheckApp.seite(hinweis(s).appendChild(s.d.createElement('div')), null, false); los(); await warte(50); await brief(s, 'jc'); ck('nur angesehen, nicht geändert (Heizung): Warnung bleibt', da(s) && /Heizkosten/.test(klein(s)) && !/Miete mit/.test(klein(s)), klein(s));
  // ---------- Vorgangswechsel, Löschen ----------
  s.w.__solo.vgAnlegen('Zweiter'); await bis(() => s.w.__solo.aktiv() === 'Zweiter'); await A.gespeichert(s); ck('anderer Vorgang: nichts vom vorigen', !hinweis(s) && !ueber(s)); await A.check(s, STATE); await brief(s, 'jc'); ck('zweiter Vorgang ohne Antrag: kein Hinweis', !hinweis(s));
  await s.w.__solo.loeschen(true); await A.gespeichert(s); await warte(20); ck('alles gelöscht: kein Rest', !hinweis(s) && !ueber(s)); ck('keine Skriptfehler', !s.errors.length, s.errors.slice(0, 2)); s.w.close(); ende();
})().catch((e) => { ck('Abbruch', false, e.stack); ende(); });
