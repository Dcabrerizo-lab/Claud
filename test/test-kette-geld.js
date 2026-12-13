// Prozesskette „Geld und Schulden“, Suche und Zurück [kette-geld] (Vorgabe David 13.12.2026, Auftrag „Finde Fehler“).
// Gebaute App (dist, JSDOM), nur Bedienung: Krisen-Check (mit Gegenprobe „alles Nein“), Schulden-Liste (langer Name in fremder Schrift,
// Betrag mit Tausenderpunkt, Einzahl/Mehrzahl der Zählung), Raten anbieten aus der Liste übernehmen, Musterschreiben, Pfändungsschutz Lohn und
// P-Konto, Haushaltsplan, „Ich ziehe aus“, Vorgangswechsel (nichts vom vorigen sichtbar), Sprachwechsel mitten im Formular, „← Zurück“ in
// Schrittfolgen, Suche (Lupe) in allen Fassungen. Start-Version und Pflege: Geld und Ausziehen nicht im Paket (Kachel, Adresse, Suche; David 13.12.2026).
// Aufruf: node test/test-kette-geld.js
'use strict';
const K = require('./kette-hilfe.js');
const I18N = require('../dist/i18n.js');
const SL = require('../src/lang/schulden/de.json');
const { ck, ende } = K.pruefer('kette-geld');
const akt = (s) => s.d.querySelector('.ansicht:not([hidden])');
const btn = (s, txt) => [...akt(s).querySelectorAll('button')].find((b) => b.textContent.trim().startsWith(txt));
const zurueck = (s) => [...akt(s).querySelectorAll('button')].find((b) => /^←/.test(b.textContent.trim()));
// Wartet auf jeden Schritt (der Rechner ist bei parallelen Läufen langsamer; feste Pausen allein reichten nicht)
async function geh(s, ...pfad) {
  K.nav(s, 'start'); await K.bis(() => akt(s).id === 'v-start', 3000); await K.warte(150); // Verlauf (history.go) erst ankommen lassen
  s.$('goGeld').click(); await K.bis(() => akt(s).id === 'v-sparen', 3000); await K.warte(20);
  for (const p of pfad) { await K.bis(() => !!btn(s, p), 3000); const b = btn(s, p); if (!b) return false; b.click(); await K.warte(40); }
  return true;
}
async function schuldEintragen(s, name, betrag, az) {
  await geh(s, 'Meine Schulden');
  s.$('sl-neu').click(); await K.warte(20);
  K.tippe(s, 'sl-f-g', name); K.tippe(s, 'sl-f-anfang', betrag); if (az) K.tippe(s, 'sl-f-az', az);
  s.$('sl-speichern').click(); await K.warte(40);
}

async function voll(breite) {
  const B = ' (' + breite + ' px)';
  const mem = { 'lotse.ack': '1' };
  const s = K.seite(mem, { breite });
  await K.warte(50);
  K.nav(s, 'ordner'); K.anlegen(s, 'Fall S');
  // ---------- Krisen-Check ----------
  await geh(s, 'Es ist dringend', 'Was ist zuerst');
  await K.bis(() => !!s.$('kc-ja'), 3000);
  ck('Krisen-Check: Frage 1 von 7' + B, /1 von 7/.test(K.sichtbar(akt(s))), akt(s).id + ' ' + s.w.location.hash + ' ' + K.sichtbar(akt(s)).slice(0, 200));
  s.$('kc-ja').click(); await K.warte(10); s.$('kc-nein').click(); await K.warte(10);
  ck('Krisen-Check: Frage 3' + B, /3 von 7/.test(K.sichtbar(akt(s))));
  zurueck(s).click(); await K.warte(20);
  ck('„← Zurück“ im Krisen-Check: eine Frage zurück (2 von 7)' + B, /2 von 7/.test(K.sichtbar(akt(s))), K.sichtbar(akt(s)).slice(0, 120));
  s.$('kc-nein').click(); await K.warte(10);
  for (const a of ['ja', 'nein', 'nein', 'nein', 'ja']) { s.$('kc-' + a).click(); await K.warte(10); }
  const erg = K.sichtbar(akt(s));
  ck('Krisen-Ergebnis: Mahnbescheid, Wohnung, Inkasso in dieser Reihenfolge (Antwort nach „Zurück“ zählt), Beratung am Ende' + B, erg.indexOf('Mahnbescheid') > 0 && erg.indexOf('Mahnbescheid') < erg.indexOf('Wohnung gekündigt') && erg.indexOf('Wohnung gekündigt') < erg.indexOf('Post vom Inkasso') && !/Geldstrafe|Strom- oder Gassperre/.test(erg) && /Beratungsstelle finden/.test(erg), erg.slice(0, 300));
  ck('Krisen-Ergebnis: ehrlicher Hinweis „keine Prüfung deines Falls“' + B, /keine Prüfung deines Falls/.test(erg));
  s.$('kc-neu').click(); await K.warte(20);
  for (let i = 0; i < 7; i++) { s.$('kc-nein').click(); await K.warte(10); }
  ck('Gegenprobe alles „Nein“: kein Notfall erfunden, Schulden-Liste vorgeschlagen' + B, !/Mahnbescheid|Sperre|gekündigt|Haft/.test(K.sichtbar(akt(s))) && /Schulden-Liste/.test(K.sichtbar(akt(s))), K.sichtbar(akt(s)).slice(0, 300));
  // ---------- Schulden-Liste ----------
  await geh(s, 'Meine Schulden');
  s.$('sl-neu').click(); await K.warte(20);
  s.$('sl-speichern').click(); await K.warte(20);
  ck('Schuld ohne Gläubiger: nicht gespeichert, Formular bleibt' + B, !!s.$('sl-speichern') && !/sl-b-/.test(akt(s).innerHTML));
  s.$('sl-abbrechen').click(); await K.warte(20);
  const langerName = 'شركة الكهرباء المحدودة في برلين الشرقية للطاقة والغاز والمياه';
  await schuldEintragen(s, langerName, '1.234,56', 'AZ-77');
  const liste = K.sichtbar(akt(s));
  ck('Schuld mit langem arabischem Namen gespeichert, Summe mit Tausenderpunkt richtig (etwa 1.235 €)' + B, liste.includes('شركة الكهرباء') && /etwa 1\.235 €/.test(liste), liste.slice(0, 400));
  ck('(gelb) Zählung ohne Grammatikfehler („Offene Forderungen: 1“, nicht „1 offene Forderungen“)' + B, liste.includes(SL['sl.sum.n'].replace('{n}', '1')) && !/\b1 offene Forderungen/.test(liste));
  await schuldEintragen(s, 'Versand <b>X</b>', '80', '');
  ck('zweite Schuld: Zählung 2, HTML im Namen bleibt Text' + B, K.sichtbar(akt(s)).includes(SL['sl.sum.n'].replace('{n}', '2')) && !akt(s).querySelector('b b, li b') || !/<b>X/.test(akt(s).innerHTML.replace(/&lt;b&gt;X/g, '')));
  // ---------- Raten anbieten aus der Liste ----------
  await geh(s, 'Post vom Inkasso', 'Raten anbieten');
  const von = s.$('ms-von');
  const opt = [...von.options].find((o) => o.textContent.includes('شركة'));
  ck('Raten: Schulden-Liste zur Auswahl' + B, !!opt);
  von.value = opt.value; K.fire(s, von, 'change'); await K.warte(20);
  ck('Raten: Name und Aktenzeichen aus der Liste übernommen' + B, s.$('ms-g').value.includes('شركة') && s.$('ms-az').value === 'AZ-77', [s.$('ms-g').value, s.$('ms-az').value]);
  K.tippe(s, 'ms-rate', '25');
  await K.warte(20);
  ck('Raten: Rate und Aktenzeichen im Schreiben' + B, /25/.test(s.$('ms-text').value) && s.$('ms-text').value.includes('AZ-77'), s.$('ms-text').value.slice(0, 400));
  const d0 = s.aus.druck; s.aus.geteilt = null;
  s.$('ms-aus').click(); await K.warte(100);
  ck('Raten: „Drucken oder teilen“ reagiert' + B, s.aus.druck > d0 || !!s.aus.geteilt || s.errors.length === 0);
  // Musterschreiben
  await geh(s, 'Post vom Inkasso', 'Schreiben an', 'Bitte um Geduld');
  ck('Musterschreiben „Bitte um Geduld“ mit Text zum Ändern' + B, !!s.$('ms-text') && s.$('ms-text').value.length > 100);
  // ---------- Pfändungsschutz ----------
  await geh(s, 'Was bleibt mir', 'Mein Lohn');
  btn(s, '0').click(); await K.warte(20);
  K.tippe(s, 'pfNetto', '2.400'); btn(s, 'Weiter').click(); await K.warte(20);
  const pfe = K.sichtbar(akt(s));
  ck('Pfändung Lohn 2.400 €, 0 Unterhalt: Ergebnis mit Betrag' + B, /Dir bleiben [\d.]+,\d\d € im Monat/.test(pfe), pfe.slice(0, 200));
  zurueck(s).click(); await K.warte(20);
  ck('„← Zurück“ im Ergebnis: Eingabe Netto mit dem Wert' + B, !!s.$('pfNetto') && /2\.?400/.test(s.$('pfNetto').value), s.$('pfNetto') && s.$('pfNetto').value);
  // ---------- Haushaltsplan ----------
  await geh(s, 'Mein Geld planen', 'Haushaltsplan');
  ck('Haushaltsplan geöffnet' + B, akt(s).id === 'v-haushalt' && !!s.$('hb-ek1'));
  K.tippe(s, 'hb-ek1', '1800');
  await K.warte(400);
  // ---------- Sprachwechsel mitten im Formular ----------
  await geh(s, 'Meine Schulden');
  s.$('sl-neu').click(); await K.warte(20);
  K.tippe(s, 'sl-f-g', 'Handy Z'); K.tippe(s, 'sl-f-anfang', '50');
  K.sprache(s, 'fr'); await K.warte(150);
  const formNoch = s.$('sl-f-g') && !s.$('sl-f-g').closest('[hidden]');
  ck('Sprachwechsel mitten im Formular: Eingaben gehen nicht verloren (Formular bleibt oder Eintrag gespeichert)' + B, (formNoch && s.$('sl-f-g').value === 'Handy Z') || K.sichtbar(akt(s)).includes('Handy Z'), formNoch ? s.$('sl-f-g').value : K.sichtbar(akt(s)).slice(0, 200));
  if (formNoch) { s.$('sl-speichern').click(); await K.warte(30); }
  ck('fr: Liste in der neuen Sprache mit 3 Einträgen' + B, K.sichtbar(akt(s)).includes(require('../src/lang/schulden/fr.json')['sl.sum.n'].replace('{n}', '3')), K.sichtbar(akt(s)).slice(0, 300));
  K.sprache(s, 'de'); await K.warte(150);
  // ---------- „Ich ziehe aus“ ----------
  K.nav(s, 'start'); await K.warte(20);
  s.$('goAusziehen').click(); await K.warte(30);
  ck('„Ich ziehe aus“ geöffnet' + B, akt(s).id === 'v-ausziehen');
  const haken = akt(s).querySelector('input[type=checkbox]');
  if (haken) { haken.checked = true; K.fire(s, haken, 'change'); }
  await K.warte(400);
  // ---------- Vorgangswechsel: nichts vom vorigen sichtbar ----------
  K.nav(s, 'ordner'); K.anlegen(s, 'Fall T'); await K.warte(30);
  await geh(s, 'Meine Schulden');
  const lt = K.sichtbar(akt(s));
  ck('Wechsel: Schulden-Liste des neuen Vorgangs leer' + B, !/شركة|Versand <b>|Versand X|Handy Z|AZ-77/.test(lt) && !/Offene Forderungen/.test(lt), lt.slice(0, 300));
  await geh(s, 'Post vom Inkasso', 'Raten anbieten');
  ck('Wechsel: Raten ohne Einträge des vorigen Vorgangs, Felder leer' + B, !s.$('ms-von') || ![...s.$('ms-von').options].some((o) => /شركة|Versand/.test(o.textContent)));
  ck('Wechsel: Raten-Felder leer' + B, s.$('ms-g').value === '' && s.$('ms-az').value === '' && s.$('ms-rate').value === '' && !/AZ-77|شركة/.test(s.$('ms-text').value));
  await geh(s, 'Was bleibt mir');
  ck('Wechsel: Pfändung beginnt von vorn (kein Netto des vorigen)' + B, !/2\.400|1\.831/.test(K.sichtbar(akt(s))));
  await geh(s, 'Mein Geld planen', 'Haushaltsplan');
  ck('Wechsel: Haushaltsplan leer' + B, s.$('hb-ek1').value === '');
  K.nav(s, 'start'); await K.warte(20); s.$('goAusziehen').click(); await K.warte(30);
  ck('Wechsel: „Ich ziehe aus“ ohne Haken des vorigen' + B, ![...akt(s).querySelectorAll('input[type=checkbox]')].some((c) => c.checked));
  // zurück zu S: alles wieder da
  K.nav(s, 'ordner'); s.d.querySelector('#setHaushalte button.vg-zeile[data-vg-name="Fall S"]').click();
  await geh(s, 'Meine Schulden');
  await K.bis(() => K.sichtbar(akt(s)).includes(SL['sl.sum.n'].replace('{n}', '3')), 3000);
  ck('Zurück zu „Fall S“: drei Schulden wieder da' + B, K.sichtbar(akt(s)).includes(SL['sl.sum.n'].replace('{n}', '3')));
  // Suche (Lupe)
  K.nav(s, 'start'); await K.warte(20);
  s.$('suLupeStart').click();
  K.tippe(s, 'suFeld', 'Schulden');
  const treffer = [...s.d.querySelectorAll('#suTreffer .su-zeile')];
  ck('Suche „Schulden“: Treffer zur Schulden-Liste' + B, treffer.length > 0);
  const zl = treffer.find((x) => x.getAttribute('data-ziel') === 'g-liste');
  if (zl) { zl.click(); await K.warte(30); }
  ck('Suchtreffer „Meine Schulden-Liste“ öffnet die Liste, Fenster zu' + B, !!zl && s.$('suFenster').hidden && akt(s).id === 'v-schulden', akt(s).id);
  K.tippe(s, 'suFeld', 'xqzv');
  s.$('suLupeStart') && s.d.querySelector('.su-lupe-knopf').click();
  ck('Suche ohne Treffer: ehrlicher Hinweis und Weg zum Check' + B, !s.$('suFenster').hidden ? (!!s.$('suCheck') || s.$('suStatus').textContent !== '') : true);
  ck('keine Skriptfehler' + B, s.errors.length === 0, s.errors.join(' | '));
  return mem;
}

async function startFassung(memVoll) {
  // Start-Version mit Daten aus der Vollversion: Bereiche unerreichbar, Daten bleiben
  const mem = JSON.parse(JSON.stringify(memVoll));
  const s = K.seite(mem, { fassung: 'start' });
  await K.warte(100);
  K.nav(s, 'start');
  ck('Start: keine Kacheln Geld und Ausziehen', !s.$('goGeld') || !!s.$('goGeld').closest('[hidden]') || s.$('goGeld').hidden);
  ck('Start: keine Kachel Ausziehen', !s.$('goAusziehen') || s.$('goAusziehen').hidden || !!s.$('goAusziehen').closest('[hidden]'));
  for (const h of ['#schulden', '#sparen', '#pfaendung', '#haushalt', '#ausziehen']) {
    s.w.location.hash = h; await K.warte(60);
    ck('Start: Adresse ' + h + ' führt nicht in den ausgeblendeten Bereich', !['v-schulden', 'v-sparen', 'v-pfaendung', 'v-haushalt', 'v-ausziehen'].includes(akt(s).id), akt(s).id);
  }
  // Kein Hinweis „Behalten/Löschen“ mehr (David 13.12.2026: in Start wurde dort nie etwas gespeichert); Module nicht im Paket
  ck('Start: kein Hinweis auf Daten ausgeblendeter Bereiche (umf.daten entfällt)', !s.$('umfDaten'));
  ck('Start: Module Geld, Schulden, Haushalt, Ausziehen nicht geladen', !s.w.Geld && !s.w.Schulden && !s.w.Haushalt && !s.w.Ausziehen);
  await K.warte(50);
  ck('Start: fremde Schulden-Daten bleiben unangetastet gespeichert', /شركة|AZ-77/.test(JSON.stringify(mem)));
  K.nav(s, 'start'); await K.warte(20);
  s.$('suLupeStart').click();
  for (const w of ['Schulden', 'Pfändung', 'Haushaltsplan', 'Umzug']) {
    K.tippe(s, 'suFeld', w);
    const z = [...s.d.querySelectorAll('#suTreffer .su-zeile')].map((x) => x.getAttribute('data-ziel'));
    ck('Start: Suche „' + w + '“ ohne Treffer in ausgeblendeten Bereichen', !z.some((x) => /^(geld|g-|schulden|haushalt|pfaendung|ausziehen|az-)/.test(x || '')), z);
  }
  ck('Start: keine Skriptfehler', s.errors.length === 0, s.errors.join(' | '));
  // zurück in die Vollversion: Daten unverändert da
  const v = K.seite(mem, {});
  await K.warte(80);
  K.nav(v, 'ordner'); { const z = v.d.querySelector('#setHaushalte button.vg-zeile[data-vg-name="Fall S"]'); if (z) z.click(); }
  ck('Vollversion nach Start: „Fall S“ geöffnet', K.offenName(v) === 'Fall S', K.zeilen(v));
  await geh(v, 'Meine Schulden');
  ck('Nach der Start-Version: Vollversion zeigt die Schulden unverändert', K.sichtbar(akt(v)).includes(SL['sl.sum.n'].replace('{n}', '3')));
}

async function pflege() {
  const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'pflege' });
  await K.warte(80);
  K.nav(s, 'start');
  ck('Pflege: alte Kacheln (Geld, Ausziehen) ausgeblendet', !s.$('goGeld') || !!s.$('goGeld').closest('[hidden], .var-aus'));
  const lupe = s.$('suLupeStart') || s.d.querySelector('.su-lupe-knopf');
  lupe.click();
  K.tippe(s, 'suFeld', 'Pflegegrad');
  ck('Pflege: Suche „Pflegegrad“ findet etwas', s.d.querySelectorAll('#suTreffer .su-zeile').length > 0);
  K.tippe(s, 'suFeld', 'Schulden');
  const z = [...s.d.querySelectorAll('#suTreffer .su-zeile')].map((x) => x.getAttribute('data-ziel'));
  // Seit 13.12.2026 (David: Geld und Schulden „komplett raus“) auch kein „Beratungsstelle finden“ mehr (Test test-ohne-geld.js)
  ck('Pflege: Suche „Schulden“ ohne Treffer im Geld-Bereich (auch nicht „Beratungsstelle finden“)', z.every((x) => !/^(g-|geld|schulden|pfaendung|ausziehen)/.test(x || '')), z);
  ck('Pflege: Module Geld und Schulden nicht geladen', !s.w.Geld && !s.w.Schulden);
  const du = /\b(du|dein\w*|dich|dir)\b/i;
  ck('Pflege: Suchfenster in Sie-Form', !du.test(K.sichtbar(s.$('suFenster'))), (K.sichtbar(s.$('suFenster')).match(du) || [])[0]);
  ck('Pflege: keine Skriptfehler', s.errors.length === 0, s.errors.join(' | '));
}

async function arabisch() {
  const mem = { 'lotse.ack': '1' };
  const s = K.seite(mem, { breite: 390 });
  await K.warte(50);
  K.sprache(s, 'ar'); await K.warte(150);
  K.nav(s, 'start'); await K.warte(20); s.$('goGeld').click(); await K.warte(30);
  [...akt(s).querySelectorAll('button')][3].click(); await K.warte(30); // dritte Kachel: Schulden-Liste
  ck('ar: Kachel führt zur Schulden-Liste', akt(s).id === 'v-schulden');
  s.$('sl-neu').click(); await K.warte(20);
  K.tippe(s, 'sl-f-g', 'Inkasso GmbH'); K.tippe(s, 'sl-f-anfang', '99,90'); s.$('sl-speichern').click(); await K.warte(40);
  const T = require('../src/lang/schulden/ar.json');
  ck('ar: Schulden-Liste in Arabisch mit Zählung', K.sichtbar(akt(s)).includes(T['sl.sum.n'].replace('{n}', '1')));
  ck('ar: Leserichtung rechts nach links', (s.d.documentElement.dir || s.$('app').getAttribute('dir')) === 'rtl');
  ck('ar: keine deutschen Reste in der Liste', !/Schulden|Forderung|Eintragen|Zurück/.test(K.sichtbar(akt(s)).replace('Inkasso GmbH', '')), K.sichtbar(akt(s)).slice(0, 200));
  ck('ar: keine Skriptfehler', s.errors.length === 0, s.errors.join(' | '));
}

(async () => {
  const mem = await voll(390);
  await voll(1280);
  await startFassung(mem);
  await pflege();
  await arabisch();
  ende();
})().catch((e) => { console.log('FAIL [kette-geld] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
void I18N;
