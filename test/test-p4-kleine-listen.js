// Fahrplan Paket 4 (21.12.2026): kleine Listen aus den Prüfrunden 8 und 9, je Fehlerart mit Gegenprobe.
// [p4-datum] Tag nach der Uhr des Geräts, nie nach Weltzeit · [p4-texte] „Mein Ordner“ heißt in jeder Sprache wie in der Navigation ·
// [p4-ordner] Meldung nach dem Löschen, Höherstufung ist kein Widerspruch (doppelter Name beim Empfangen: test/test-weitergabe-dom.js) ·
// [p4-konto] Kontoauszug · [p4-pflege] Alter des Kindes nach „Alles leeren“ (Wechsel der Art: test/test-kette-pflege.js) ·
// [p4-stat] steht in test/test-statistik-dom.js
// Aufruf: UMFANG=start node scripts/build.js && node test/test-p4-kleine-listen.js
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const K = require('./kette-hilfe.js'), Konto = require('../src/kontoauszug.js'), V = require('../src/vorgaenge.js');
global.Pflege = require('../erweiterungen/pflege.js'); global.PflegeFragen = require('../erweiterungen/pflege-fragen.js');
const PA = require('../erweiterungen/pflege-assistent.js');
const { ck, ende } = K.pruefer('p4');
const J = JSON.stringify, wurzel = path.join(__dirname, '..');
const lies = (f) => fs.readFileSync(path.join(wurzel, f), 'utf8');

// ---------- [p4-datum] ----------
{
  const dateien = ['erweiterungen/brief-lesen.js', 'erweiterungen/vorschau.js', 'src/senioren.js', 'src/fristen.js', 'src/faelle.js', 'src/statistik.js', 'src/antraege.js'];
  const treffer = dateien.flatMap((f) => lies(f).split('\n').map((z, i) => [f + ':' + (i + 1), z]).filter(([, z]) => /(?:new Date\(\)|\(jetzt \|\| new Date\(\)\))\.toISOString\(\)/.test(z)).map(([o]) => o));
  ck('[p4-datum] kein „heute“ über toISOString (Weltzeit)', !treffer.length, treffer);
  // 00:30 Uhr deutscher Zeit am 22.12.: Ein Brief mit diesem Datum liegt nicht in der Zukunft
  const lauf = (iso) => execFileSync(process.execPath, ['-e', `const D=Date,U=new D('${iso}').getTime();global.Date=class extends D{constructor(...a){a.length?super(...a):super(U)}static now(){return U}};
    const B=require('./erweiterungen/brief-lesen.js');const L=B.lies||B.BriefLesen.lies;process.stdout.write(String(L('Jobcenter Musterstadt\\nMusterstadt, 22.12.2026\\nBescheid über Grundsicherungsgeld\\nSehr geehrte Frau Muster,\\nIhnen wird Grundsicherungsgeld bewilligt.').datum))`], { cwd: wurzel, env: Object.assign({}, process.env, { TZ: 'Europe/Berlin' }) }).toString();
  ck('[p4-datum] 00:30 Uhr: heutiges Briefdatum wird gelesen', lauf('2026-12-21T23:30:00Z') === '2026-12-22', lauf('2026-12-21T23:30:00Z'));
  ck('[p4-datum] Gegenprobe 23:30 Uhr: morgiges Datum wird nicht gelesen', lauf('2026-12-21T22:30:00Z') !== '2026-12-22', lauf('2026-12-21T22:30:00Z'));
}
// ---------- [p4-texte] ----------
for (const l of ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa', 'fa-AF', 'ps', 'so']) {
  const z = JSON.parse(lies(`src/lang/zusatz/${l}.json`)), h = JSON.parse(lies(`src/lang/${l}.json`));
  for (const k of ['pf.r8.fremd', 'bp.fremd', 'pf.ers.t']) ck(`[p4-texte] ${l} ${k}: Ordner heißt wie in der Navigation`, z[k].includes(h['nav.ordner']) && (l === 'de' || !z[k].includes('Mein Ordner')), z[k]);
  ck(`[p4-texte] ${l}: Mietenstufe ohne altes Jahr (ab 2027 gelten neue Stufen)`, !/20\d\d/.test(h['wgmax.d.stufe']), h['wgmax.d.stufe']);
}
// ---------- [p4-konto] ----------
{
  const L = (t) => Konto.lesen(t).vorschlaege;
  // Im Zweifel bleibt die Frage nach dem Monat (Prüfer-Fund PR #422): Text hinter dem Monat kann den Betrag ändern
  for (const t of ['Miete Dezember bis 15. Huber', 'Miete Dezember Akonto Huber', 'Miete Dezember Huber gemindert', 'Heizung Dezember Heizoel Lieferung Huber', 'Miete Huber', 'Miete Januar Huber 2 Wo.']) { const v = L(`02.12.2026 ${t} -650,00`)[0]; ck('[p4-konto] Frage nach dem Monat bleibt: ' + t, v.hinweise.includes('einMonat'), v); }
  { const v = L('15.12.2026 Lohn Dezember Akonto X GmbH +300,00')[0]; ck('[p4-konto] Frage nach dem Monat bleibt: Lohn Akonto', v.hinweise.includes('einMonat'), v); }
  { const v = L('02.12.2026 X GmbH Lohn Dezember 2 Wo. +650,00')[0]; ck('[p4-konto] „2 Wo.“ ist kein ganzer Monat', v.hinweise.includes('einMonat'), v); }
  ck('[p4-konto] Verdienstausfall ist kein Lohn', L('02.12.2026 Verdienstausfall Muster Versicherung +900,00')[0].art === 'unklar');
  ck('[p4-konto] Gegenprobe: Verdienstabrechnung bleibt Lohn', L('02.12.2026 X GmbH Verdienstabrechnung 12/2026 +900,00')[0].art === 'lohn');
  const rueck = L('02.12.2026 Huber Miete Dezember -650,00\n05.12.2026 Rücklastschrift Huber mangels Deckung Konto des Zahlungspflichtigen gesperrt Entgelt der Bank +650,00');
  ck('[p4-konto] Rücklastschrift mit langem Grundtext: zurückgebuchte Miete zählt nicht', !rueck.some((v) => v.art === 'miete') && rueck.some((v) => v.vermutung === 'vRueck'), rueck);
  const fremd = L('02.12.2026 Huber Miete Dezember -650,00\n05.12.2026 Rücklastschrift Stadtwerke Erdgas mangels Deckung +650,00');
  ck('[p4-konto] Gegenprobe: anderer Name wird nicht mit der Miete gepaart', fremd.some((v) => v.art === 'miete' && v.betrag === 650), fremd);
  const kontor = L('02.12.2026 Huber Miete Dezember -650,00\n05.12.2026 Rücklastschrift Kontor GmbH +650,00');
  ck('[p4-konto] Gegenprobe: Firma „Kontor“ ist kein Fülltext, die Miete zählt weiter', kontor.some((v) => v.art === 'miete' && v.betrag === 650), kontor);
  const mi = L('01.12.2026 Bäckerei Muster 4,20\n02.12.2026 Miete inkl. Nebenkosten Huber 650,00');
  ck('[p4-konto] „Miete inkl. Nebenkosten“ ohne Vorzeichen bleibt Miete', mi.some((v) => v.art === 'miete' && v.betrag === 650), mi);
  const teil = L('02.12.2026 Huber Miete Dezember -650,00\nKaltmiete 500,00 Nebenkosten 150,00');
  ck('[p4-konto] Gegenprobe: Teilbeträge unter der Miete zählen nicht doppelt', teil.length === 1 && teil[0].betrag === 650, teil);
  const teil2 = L('02.12.2026 Huber Überweisung -650,00\nMiete inkl. Nebenkosten 650,00');
  ck('[p4-konto] Gegenprobe: Text unter der Buchung ohne eigenes Datum zählt nicht doppelt', teil2.filter((v) => v.art === 'miete').reduce((a, v) => a + v.betrag, 0) === 650, teil2);
  const teil3 = L('02.12.2026 Huber Überweisung -650,00\n02.12.2026 Miete inkl. Nebenkosten 650,00');
  ck('[p4-konto] Gegenprobe: dieselbe Buchung mit wiederholtem Datum zählt nicht doppelt', teil3.filter((v) => v.art === 'miete').reduce((a, v) => a + v.betrag, 0) === 650, teil3);
  const saldo = L('02.12.2026 X GmbH Lohn Dezember 1.850,00 -312,40');
  ck('[p4-konto] Lohn neben negativem Saldo: Betrag der Buchung, weiter „bitte prüfen“', saldo.length === 1 && saldo[0].betrag === 1850 && saldo[0].art === 'unklar' && saldo[0].vermutung === 'betragPruefen', saldo);
  const std = L('02.12.2026 X GmbH Lohn Dezember 40,00 Std 1.850,00 -312,40');
  ck('[p4-konto] mehrere Beträge vor dem Saldo: der direkt davor', std[0].betrag === 1850 && std[0].art === 'unklar', std);
}

// ---------- Oberfläche ----------
(async () => {
  const UHR = new Date('2026-12-01T10:00:00').getTime(), vA = V.neu('Fall A', {}, UHR), vB = V.neu('Fall B', {}, UHR);
  const schreiben = (art) => J({ v: 1, e: [{ art, text: 'Text', datum: '2026-12-01' }] });
  const kind = PA.neu(); kind.alterJahre = '3';
  // Angaben des geöffneten Vorgangs liegen beim Start unter den eigenen Schlüsseln (src/vorgaenge.js)
  const dat = { 'lotse.schreiben': schreiben('pfh'), 'lotse.pflegecheck': J({ antworten: kind, schaetzung: null }) };
  const s = K.seite({ ...dat, 'lotse.ack': '1', 'lotse.vorgaenge': J({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: vA.id, liste: [vA, vB] } }) }, { html: K.roh('start') }); await K.warte(150);
  const klick = (e) => e.dispatchEvent(new s.w.MouseEvent('click', { bubbles: true, cancelable: true })), t = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : '');
  const so = s.w.__solo;
  klick(s.d.querySelector('#appnav [data-ansicht="ordner"]')); await K.warte(80);
  const zeile = () => t(s.$('or-schreiben') && s.$('or-schreiben').querySelector('b'));
  ck('[p4-ordner] nur Höherstufung: Zeile heißt nicht „Widersprüche“', zeile() === 'Antrag auf Höherstufung des Pflegegrades', zeile());
  const F = s.w.Faelle._intern;
  ck('[p4-ordner] Marke „Bescheid“: nicht bei reiner Höherstufung, aber beim Widerspruch', F.widerspruchDa(schreiben('pfh')) === false && F.widerspruchDa(schreiben('pf')) === true && F.widerspruchDa(null) === false);
  so.vgOeffnen(vB.id); await K.warte(60);
  ck('Vorbedingung: Meldung „ist geöffnet“ steht da', /Fall B/.test(t(s.$('vgMsg'))), t(s.$('vgMsg')));
  klick(s.$('vgBearb')); await K.warte(30);
  const weg = [...s.d.querySelectorAll('#setHaushalte .vg-weg')].find((b) => /Fall B/.test(b.getAttribute('aria-label'))); klick(weg); await K.warte(30);
  const ja = s.$('loeschJa'); ck('Vorbedingung: Rückfrage beim Löschen', !!ja, t(weg.closest('li')));
  if (ja) klick(ja); await K.warte(80);
  ck('[p4-ordner] nach dem Löschen steht nicht mehr „Fall B ist geöffnet“', so.vgListe().length === 1 && !/Fall B/.test(t(s.$('vgMsg'))), [so.vgListe().length, t(s.$('vgMsg'))]);
  klick(s.$('goBriefe')); klick(s.$('brief-pk')); await K.warte(80);
  ck('Vorbedingung: Alter des Kindes aus der eigenen Einschätzung', s.$('pf-alter').value === '3', s.$('pf-alter').value);
  klick(s.$('pf-leeren')); await K.warte(40);
  ck('[p4-pflege] „Alles leeren“: Alter des Kindes bleibt (sonst Rechnung wie bei Erwachsenen)', s.$('pf-alter').value === '3', s.$('pf-alter').value);
  // Paar: Vorbelegung und Haken beim Wechsel der Art
  const kto = async (state, text) => {
    s.w.Kontoauszug.init({ t: (k) => k, lang: () => 'de', einfach: () => false, state: () => state, vorgang: () => 'x', uebernehmen: () => {} });
    s.w.Kontoauszug.oeffnen(); await K.warte(20); klick(s.$('kaTextBtn')); s.$('kaText').value = text; klick(s.$('kaSuchen')); await K.warte(20);
  };
  const pers = () => [...s.d.querySelectorAll('#ka [data-ka-person]')].map((e) => e.value).join();
  await K.bis(() => s.w.Kontoauszug, 1000);
  if (!s.w.Kontoauszug) { const e = s.d.createElement('script'); e.textContent = lies('src/kontoauszug.js') + ';window.Kontoauszug = Kontoauszug;'; s.d.body.appendChild(e); }
  await kto({ adults: 2, ek1Art: 'lohn', ek1Netto: 1800, ek2Art: 'rente', ek2Netto: 900 }, '30.12.2026 Rente Deutsche Rentenversicherung Dezember +900,00');
  ck('[p4-konto] Rente steht im Check nur bei Person 2: beim zweiten Einlesen fragen, nie still bei Person 1 (bis 26.12.2026 stand hier Person 2; Entscheidung: nichts vorbelegen)', pers() === '0', pers()); s.w.Kontoauszug.zuruecksetzen();
  const paar = async (name, state, text, soll) => { await kto(Object.assign({ adults: 2 }, state), text); ck('[p4-konto] Paar: ' + name, pers() === soll && ![...s.d.querySelectorAll('#ka [data-ka-an]')].some((e) => e.checked), pers()); s.w.Kontoauszug.zuruecksetzen(); };
  const lohn2 = '30.12.2026 X GmbH Gehalt Dezember +1.850,00\n30.12.2026 Y AG Lohn Dezember +300,00';
  await paar('Check leer: fragen, nichts raten (bis 26.12.2026 stand hier Person 1; Entscheidung: nicht mehr vorbelegen)', {}, lohn2, '0,0');
  await paar('beide „ohne Einkommen“, aber Lohn auf dem Auszug: fragen', { ek1Art: 'ohne', ek2Art: 'ohne' }, lohn2, '0,0');
  await paar('Person 2 ohne Einkommen, Gehalt und Minijob bleiben bei Person 1', { ek1Art: 'lohn', ek1Netto: 2150, ek2Art: 'ohne' }, lohn2, '1,1');
  await paar('Lohn nur bei Person 1, Person 2 mit Rente: fragen', { ek1Art: 'lohn', ek1Netto: 1850, ek2Art: 'rente', ek2Netto: 900 }, lohn2, '0,0');
  await paar('Lohn nur bei Person 1, Person 2 noch ohne Angabe: fragen', { ek1Art: 'lohn', ek1Netto: 1850 }, lohn2, '0,0');
  await paar('Lohn nirgends, Rente nur als zweites Einkommen von Person 1: fragen', { ek1Art: 'selbst', ek1Netto: 500, ek1bArt: 'rente', ek1bBetrag: 900, ek2Art: 'elterngeld', ek2Netto: 300 }, '30.12.2026 Rente Deutsche Rentenversicherung Dezember +900,00\n30.12.2026 Y AG Lohn Dezember +300,00', '0,0');
  await paar('Lohn nur bei Person 2, Person 1 mit Rente: fragen', { ek1Art: 'rente', ek1Netto: 900, ek2Art: 'lohn', ek2Netto: 2150 }, lohn2, '0,0');
  await paar('Lohn nur bei Person 2, Person 1 ohne Einkommen: Person 2', { ek1Art: 'ohne', ek2Art: 'lohn', ek2Netto: 2150 }, lohn2, '2,2');
  await paar('Lohn bei beiden: nach dem Betrag', { ek1Art: 'lohn', ek1Netto: 300, ek2Art: 'lohn', ek2Netto: 1850 }, lohn2, '2,1');
  await paar('Weihnachtsgeld wird nicht auf Person 2 verteilt', { ek1Art: 'lohn', ek1Netto: 1850, ek2Art: 'lohn', ek2Netto: 900 }, '30.12.2026 X GmbH Gehalt Dezember +1.850,00\n30.12.2026 Y AG Lohn Weihnachtsgeld +900,00', '1,0'); // 0 = SoLo fragt nach der Person
  await kto({ adults: 2 }, lohn2);
  const sel = s.d.querySelector('#ka [data-ka-art]'); sel.value = 'rente'; sel.dispatchEvent(new s.w.Event('change')); await K.warte(10);
  ck('[p4-konto] andere Art gewählt: kein Haken ohne Zutun', !s.d.querySelector('#ka [data-ka-an="0"]').checked); s.w.Kontoauszug.zuruecksetzen();
  await kto({ adults: 1, ek1Art: 'lohn', ek1Netto: 1800 }, '30.12.2026 X GmbH Gehalt Dezember +1.850,00');
  ck('[p4-konto] Gegenprobe: allein lebend ohne Auswahl der Person', s.d.querySelectorAll('#ka .ka-zeile').length === 1 && pers() === ''); s.w.Kontoauszug.zuruecksetzen();
  ck('keine Skriptfehler', !s.errors.length, s.errors.slice(0, 3));
  ende();
})().catch((e) => { console.log('FAIL [p4] Abbruch: ' + (e && e.stack)); process.exit(1); });
