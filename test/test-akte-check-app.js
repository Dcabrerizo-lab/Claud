// „Diese Angaben auch für den Check nutzen?“ in der gebauten App SoLo Start [akte-check-app] (src/akte-check-app.js, src/antragsweg-app.js, src/antragsweg-lader.js). Auftrag: „Finde Fehler“.
//  - ergebnis:    über dem Ergebnis nur, wenn es etwas Neues gibt; „Bitte selbst ansehen“ zuerst, dann drei Gruppen; Eindeutiges vorgewählt, Widerspruch nie; ohne Auswahl kein Übernehmen
//  - uebernehmen: nur Bestätigtes im Check, neu gerechnet, Rückgängig; nur beantwortete Fragen gelten als beantwortet, der Rest bleibt offen
//  - spaeter:     „Jetzt nicht“ → klein „Ansehen“; Seite erst nach einer Änderung wieder, auch nach einem Neustart
//  - ende:        am Ende des Antrags dieselbe Seite; „Zurück“ und zweites Schließen führen hinaus
//  - wechsel:     anderer Vorgang sieht nichts davon; Merker im Vorgang, nie in der Weitergabe; Beratungsmodus gleich
// Aufruf: node test/test-akte-check-app.js (vorher UMFANG=start node scripts/build.js)
'use strict';
const K = require('./kette-hilfe.js'), TL = require('./profi-testlizenz.js'), A = require('../src/akte.js'), V = require('../src/vorgaenge.js'), WE = require('../src/weitergabe.js');
const { ck, ende } = K.pruefer('akte-check-app');
const J = JSON.stringify, d = new Date(), JAHR = d.getFullYear(), TAG = JAHR + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); // testguete: ok die App rechnet hier mit dem echten Tag (Alter der Kinder, Bestätigung des Haushalts)
const tx = (e) => (e ? e.textContent.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim() : '');
function akte(tu) {
  const lohn = (b) => [{ art: 'Lohn', betrag: b, turnus: 'monat' }];
  const a = { v: 1, zaehler: 3, personen: [{ id: 'p1', rolle: 'ich', vor: 'Mira', nach: 'Muster', geb: '01.03.1990', str: 'Musterweg', nr: '4', plz: '91054', ort: 'Erlangen', jn: {}, brutto: lohn('1.800') }, { id: 'p2', rolle: 'partner', geb: '02.04.1988', jn: {}, brutto: lohn('520') }, { id: 'p3', rolle: 'kind', geb: '15.06.' + (JAHR - 9), jn: {}, bruttoKeine: true }],
    autos: [], vermoegen: {}, wohnen: 'miete', pauschal: 'nein', grundmiete: '450', nebenkosten: '120', heizkosten: '110', sonstigeKosten: 'nein', gefragt: { wg: [{ id: 'anschrift' }, { id: 'wohnen' }] } };
  a.wohnungFuer = A.wohnort(a); A.bestaetige(a, 'haushalt', TAG); if (tu) tu(a); return a;
}
const CHECK = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, kidsAlter: true, young: 0, gebJahr: 1990, miete: 480, ek1Art: 'lohn', ek1Brutto: 1800, ek1Netto: '', bezug: {}, plz: '91054' };
const neu = async (a, mem, opt) => { const s = K.seite(Object.assign({ 'lotse.ack': '1', 'lotse-lang': 'de' }, a ? { 'lotse.akte': J(a) } : {}, mem), Object.assign({ fassung: 'start' }, opt)); await K.warte(120); return s; };
const karte = (s) => s.$('acKarte'), zeile = (s, f, wo) => (wo || karte(s)).querySelector('[data-ac="' + f + '"]'), st = (s) => JSON.parse(s.mem['lotse.state']).s, sf = (s) => JSON.parse(s.mem['lotse.state']).sf || {}, merk = (s) => (s.mem['lotse.akte-check'] ? JSON.parse(s.mem['lotse.akte-check']) : null);
const setze = async (s, o) => { s.w.__solo.set(Object.assign({}, CHECK, o)); s.w.__solo.speichern(); await K.bis(() => karte(s), 5000); };
const los = (s, wo) => (wo || karte(s)).querySelector('.ac-los'), waehle = (s, f, w, wo) => { const i = zeile(s, f, wo).querySelector('input[value="' + w + '"]'); i.checked = true; K.fire(s, i, 'change'); };
const aufhoeren = (s) => [...s.$('aw').querySelectorAll('button')].find((b) => /^Aufhören/.test(b.textContent)).click();
const blatt = async (s) => { s.w.AntragswegApp.oeffnen('wohngeld'); await K.bis(() => s.$('aw') && !s.$('aw').hidden, 8000); return s.$('aw'); };
(async () => {
  // ---------- ergebnis ----------
  let s = await neu(akte((a) => { a.personen[2].kiz = { elternteil: 'verstorben' }; })); await setze(s);
  ck('ergebnis: Seite steht über den Karten', !!karte(s) && karte(s) === s.$('cards').firstChild && /Diese Angaben auch für den Check nutzen\?/.test(tx(karte(s))) && /Stimmt das noch\?/.test(tx(karte(s))) && !!s.$('c-wohngeld'), tx(karte(s)));
  ck('ergebnis: „Bitte selbst ansehen“ zuerst, dann die drei Gruppen', [...karte(s).querySelectorAll('h3')].map(tx).join('|') === 'Bitte selbst ansehen|Wer hier lebt|Wohnung|Geld', [...karte(s).querySelectorAll('h3')].map(tx));
  ck('ergebnis: Widerspruch zeigt beide Werte, nichts gewählt; zweites Einkommen erst mit der zweiten Person', /Check\s*480 €.*Antrag\s*680 €/.test(tx(zeile(s, 'miete'))) && ![...karte(s).querySelectorAll('input[type="radio"]')].some((i) => i.checked) && zeile(s, 'einkommen2').hidden && !zeile(s, 'erwachsene').hidden, tx(zeile(s, 'miete')));
  const vor = J(st(s)); los(s).click(); await K.warte(50);
  ck('ergebnis: ohne Auswahl wird nichts übernommen, es steht da, was fehlt', J(st(s)) === vor && /Bitte wähle noch aus: .*Miete/.test(tx(karte(s).querySelector('.ac-meldung'))) && zeile(s, 'miete').classList.contains('fehlt'), tx(karte(s).querySelector('.ac-meldung')));
  waehle(s, 'erwachsene', 'akte'); ck('ergebnis: „zwei Personen“ gewählt: zweites Einkommen erscheint', !zeile(s, 'einkommen2').hidden);
  s.w.__solo.set(Object.assign({}, st(s))); await K.warte(60); ck('ergebnis: neu gezeichnet: Auswahl bleibt', !!karte(s) && zeile(s, 'erwachsene').querySelector('input[value="akte"]').checked);
  // ---------- uebernehmen ----------
  waehle(s, 'miete', 'check'); if (zeile(s, 'gebJahr')) waehle(s, 'gebJahr', 'akte'); los(s).click(); await K.warte(500);
  ck('uebernehmen: nur Bestätigtes ist im Check', st(s).adults === 2 && st(s).miete === 480 && st(s).ek2Brutto === 520 && st(s).ek2Art === 'lohn' && st(s).gebJahr === 1988, st(s)); ck('uebernehmen: danach keine Seite und kein Satz mehr', !karte(s), tx(karte(s)));
  ck('uebernehmen: Rückgängig wird angeboten', !s.$('undoBar').hidden && /Antrag/.test(tx(s.$('undoText'))));
  s.$('undoBtn').click(); await K.warte(500); ck('uebernehmen: Rückgängig stellt den Check wieder her, die Seite springt nicht wieder auf', J(st(s)) === vor && !!karte(s) && karte(s).className === 'ac-klein-satz', [vor, J(st(s)), karte(s) && karte(s).className]);
  ck('uebernehmen: keine Skriptfehler', !s.errors.length, s.errors); s.w.close();
  // Leerer Check: nur die übernommenen Fragen gelten als beantwortet
  s = await neu(akte((a) => { a.pauschal = 'ja'; a.pauschalmiete = '680'; a.personen[2].jn.wechselmodell = 'ja'; })); await new Promise((r) => s.w.AntragswegApp.laden(r)); const kb = s.d.createElement('div'); s.d.body.appendChild(kb); let fertig = 0;
  ck('uebernehmen: leerer Check: Eindeutiges ist vorgewählt', s.w.AkteCheckApp.seite(kb, () => { fertig++; }, false) === true && zeile(s, 'erwachsene', kb).querySelector('input').checked, tx(kb));
  ck('uebernehmen: Miete in einem Betrag ist nicht vorgewählt und fragt nach Strom', !zeile(s, 'miete', kb).querySelector('input').checked && /Ist der Betrag ohne Strom\?/.test(tx(zeile(s, 'miete', kb)))); los(s, kb).click(); await K.warte(500);
  ck('uebernehmen: leerer Check: Bestätigtes drin, der Rest bleibt eine offene Frage', fertig === 1 && st(s).adults === 2 && st(s).gebJahr === 1988 && !st(s).miete && ['adults', 'plz', 'gebJahr', 'ek1Art'].every((k) => sf(s).ja.includes(k)) && !['kids', 'miete', 'vermoegen', 'bezug'].some((k) => sf(s).ja.includes(k)), [st(s), sf(s)]);
  ck('uebernehmen: Bundesland aus der neuen Postleitzahl', st(s).bundesland === 'BY', st(s).bundesland); s.$('undoBtn').click(); await K.warte(500); ck('uebernehmen: Rückgängig: Check wieder leer', st(s).adults === 1 && !st(s).plz && !(sf(s).ja || []).length, [st(s), sf(s)]); s.w.close();
  // ---------- spaeter ----------
  s = await neu(akte()); await setze(s); karte(s).querySelector('.ac-spaeter').click(); await K.warte(400);
  ck('spaeter: nur noch der kleine Satz', !!karte(s) && karte(s).className === 'ac-klein-satz' && /Im Antrag stehen andere Angaben/.test(tx(karte(s))) && st(s).miete === 480); karte(s).querySelector('.ac-ansehen').click(); ck('spaeter: „Ansehen“ öffnet die Seite', !!los(s)); const mem = Object.assign({}, s.mem); s.w.close();
  s = await neu(null, mem); await K.bis(() => karte(s), 6000); ck('spaeter: nach dem Neustart weiter nur der Satz', !!karte(s) && karte(s).className === 'ac-klein-satz', tx(karte(s))); s.w.close();
  s = await neu(null, Object.assign({}, mem, { 'lotse.akte': J(akte((a) => { a.grundmiete = '500'; })) })); await K.bis(() => karte(s), 6000); ck('spaeter: neue Angabe im Antrag: Seite wieder da', !!karte(s) && !!los(s)); s.w.close();
  // ---------- ende ----------
  s = await neu(akte()); s.w.__solo.set(CHECK); s.w.__solo.speichern(); await K.warte(100); let aw = await blatt(s); aufhoeren(s);
  ck('ende: beim Schließen des Antrags kommt die Seite', !aw.hidden && /auch für den Check nutzen/.test(tx(aw)) && !!los(s, aw), tx(aw).slice(0, 200)); ['erwachsene', 'miete', 'gebJahr'].forEach((f) => { if (zeile(s, f, aw)) waehle(s, f, 'akte', aw); }); los(s, aw).click(); await K.warte(500);
  ck('ende: übernommen, Blatt zu', aw.hidden && st(s).miete === 680 && st(s).adults === 2, [aw.hidden, st(s).miete]); await blatt(s); aufhoeren(s); ck('ende: nichts Neues: Blatt schließt sofort', aw.hidden, tx(aw).slice(0, 200)); s.w.close();
  s = await neu(akte()); s.w.__solo.set(CHECK); s.w.__solo.speichern(); await K.warte(100); aw = await blatt(s); aufhoeren(s); s.w.AntragswegApp.zurueck(); await K.warte(400); ck('ende: „Zurück“ auf der Seite führt hinaus, nichts übernommen', aw.hidden && st(s).miete === 480 && !s.errors.length, s.errors);
  // ---------- wechsel ----------
  K.nav(s, 'ordner'); await K.warte(30); K.anlegen(s, 'Zweiter Fall'); await K.warte(300); s.w.__solo.set(CHECK); await K.warte(300); ck('wechsel: neuer Vorgang: nichts davon', !karte(s) && s.w.AkteCheckApp.stand().liste.length === 0, tx(karte(s))); s.w.close();
  ck('wechsel: Merker gehört zum Vorgang und geht nie mit', V.DATEN.includes('lotse.akte-check') && Array.isArray(WE.FELDER) && !WE.FELDER.some((x) => /akte/.test(J(x))));
  // Check gelöscht und neu begonnen: alte Entscheidungen gelten nicht weiter
  s = await neu(akte(), { 'lotse.akte-check': J({ v: 1, begonnen: true, gesehen: {}, entschieden: {} }) }); await setze(s); ['erwachsene', 'miete'].forEach((f) => waehle(s, f, 'check')); los(s).click(); await K.warte(400); const m1 = merk(s), leer = Object.assign({}, s.mem); delete leer['lotse.state']; s.w.close();
  s = await neu(null, leer); await new Promise((r) => s.w.AntragswegApp.laden(r)); ck('wechsel: Check neu begonnen: Seite wieder fällig', !!m1.entschieden.miete && s.w.AkteCheckApp.stand().faellig && s.w.AkteCheckApp.stand().liste.some((x) => x.feld === 'miete' && x.art === 'leer'), m1); s.w.close();
  // ---------- berater ----------
  const LIZ = await TL.testLizenzen(); s = await neu(akte(), {}, { html: LIZ.html(K.roh('start')) }); await TL.lizenzEinlesen(s.w, LIZ.gueltig); K.nav(s, 'einst'); if (s.$('beratungBtn').getAttribute('aria-checked') !== 'true') s.$('beratungBtn').click(); await setze(s); ck('berater: dieselbe Seite', !!los(s) && !!zeile(s, 'miete'));
  let mal = 0; const ab = s.w.AkteCheckApp.beiAenderung((x) => { mal = Array.isArray(x.liste) ? mal + 1 : -99; }); waehle(s, 'erwachsene', 'check'); waehle(s, 'miete', 'akte'); los(s).click(); await K.warte(400);
  ck('berater: Arbeitsplatz erfährt von der Übernahme', mal > 0 && s.w.AkteCheckApp.stand().faellig === false, mal); ab(); const m0 = mal; s.w.AkteCheckApp.nachAntwort(); await K.warte(300); ck('berater: abgemeldet ist abgemeldet', mal === m0);
  ck('berater: „eine Person“ behalten: kein zweites Einkommen im Check', st(s).adults === 1 && !st(s).ek2Art && st(s).miete === 680 && st(s).gebJahr === 1990, st(s)); s.w.__solo.set(Object.assign({}, st(s), { adults: 2 })); await K.bis(() => karte(s), 3000); ck('berater: später doch zwei Personen: zweites Einkommen wird gemeldet', !!karte(s) && !!zeile(s, 'einkommen2'), tx(karte(s)));
  ck('berater: keine Skriptfehler', !s.errors.length, s.errors); s.w.close();
  ende();
})().catch((e) => { console.log('FAIL [akte-check-app] Abbruch', e.stack); process.exit(1); });
