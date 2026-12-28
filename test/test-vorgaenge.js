// Vorgänge (Haushalte): Speichern/Laden, Kopie, Umbenennen, Löschen, automatisches Löschen, Übernahme alter Speicherstände (Migration) und Speicherfehler. Ohne Browser, mit WebCrypto aus Node.
'use strict';
const V = require('../src/vorgaenge.js');
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : x); } };
const TAG = 86400000;

// Gerätespeicher wie localStorage (synchron), mit Schalter für „Speicher voll“
function speicher(start) {
  const mem = Object.assign({}, start), s = { mem, voll: false, fehler: 0 };
  s.roh = {
    get: (k, cb) => cb(k in mem ? mem[k] : null),
    set: (k, v, fehler, ok) => { if (s.voll) { s.fehler++; if (fehler) fehler(); return; } mem[k] = String(v); if (ok) ok(); },
    remove: (k) => { delete mem[k]; }
  };
  return s;
}
function oeffne(s, extra) {
  const o = Object.assign({ fehler: () => { o.fehlerMeldung = (o.fehlerMeldung || 0) + 1; } }, extra || {});
  const t = V.tresor(s.roh, o); t.opt = o; return t;
}
const holen = (t, k) => { let r; t.get(k, (v) => { r = v; }); return r; };

(async () => {
  // Grundwerte
  ck('[vorgaenge] Name wird gekürzt und gesäubert', V.nameSauber('  Familie\u0000  M.  ') === 'Familie M.' && V.nameSauber('x'.repeat(40)).length === V.NAME_MAX);

  // Migration: alter Speicherstand ohne Vorgänge -> wird der geöffnete Vorgang, bleibt unter den alten Schlüsseln
  {
    const alt = { 'lotse.state': '{"s":{"adults":2},"p":{"name":"A"}}', 'lotse.pflegecheck': '{"antworten":null}', 'lotse.ack': '1' };
    const s = speicher(alt), t = oeffne(s);
    ck('[vorgaenge] migration: sofort bereit', t.bereit());
    ck('[vorgaenge] migration: alte Angaben übernommen', holen(t, 'lotse.state') === alt['lotse.state'] && holen(t, 'lotse.pflegecheck') === alt['lotse.pflegecheck']);
    ck('[vorgaenge] migration: ein Vorgang ohne Namen', t.liste().length === 1 && t.aktiv().name === '');
    ck('[vorgaenge] migration: alte Schlüssel bleiben unverändert', s.mem['lotse.state'] === alt['lotse.state'] && s.mem['lotse.ack'] === '1');
    t.umbenennen(t.aktiv().id, 'Familie M.'); await t.fertig();
    const t2 = oeffne(s);
    ck('[vorgaenge] migration: nach Neustart: Name und Angaben da', t2.aktiv().name === 'Familie M.' && holen(t2, 'lotse.state') === alt['lotse.state']);
    ck('[vorgaenge] migration: Angaben des geöffneten Vorgangs nicht doppelt gespeichert', !s.mem['lotse.vorgaenge'].includes('adults'));
  }

  // Speichern, neuer Vorgang, Wechseln, Kopie, Löschen
  {
    const s = speicher({}), t = oeffne(s);
    t.set('lotse.state', '{"s":{"miete":500}}'); t.umbenennen(t.aktiv().id, 'Haushalt 1');
    const id1 = t.aktiv().id;
    const id2 = t.neu('');
    ck('[vorgaenge] vorgang: neuer Vorgang ist leer', holen(t, 'lotse.state') === null);
    await t.fertig(); ck('[vorgaenge] vorgang: neuer Vorgang ist auch gespeichert leer, der vorige steht in lotse.vorgaenge', s.mem['lotse.state'] === undefined && s.mem['lotse.vorgaenge'].includes('500'));
    t.set('lotse.state', '{"s":{"miete":700}}'); t.set('lotse.pfaendung', '{"art":"lohn"}');
    ck('[vorgaenge] vorgang: zwei Vorgänge', t.liste().length === 2);
    t.oeffnen(id1);
    ck('[vorgaenge] vorgang: Wechsel schreibt erst lotse.vorgaenge, dann die Klartext-Schlüssel', holen(t, 'lotse.state') === '{"s":{"miete":500}}' && s.mem['lotse.state'] !== '{"s":{"miete":500}}');
    await t.fertig(); ck('[vorgaenge] vorgang: danach stehen beide richtig im Speicher', s.mem['lotse.state'] === '{"s":{"miete":500}}' && s.mem['lotse.vorgaenge'].includes('700'));
    await t.fertig(); await null;
    ck('[vorgaenge] vorgang: Wechsel lädt die Angaben des anderen Vorgangs', holen(t, 'lotse.state') === '{"s":{"miete":500}}' && JSON.parse(s.mem['lotse.vorgaenge']).klar.aktiv === id1 && s.mem['lotse.state'] === '{"s":{"miete":500}}' && s.mem['lotse.pfaendung'] === undefined);
    t.oeffnen(id2);
    ck('[vorgaenge] vorgang: Pfändung gehört zum Vorgang', holen(t, 'lotse.pfaendung') === '{"art":"lohn"}');
    const k = t.kopie(id1, 'Haushalt 1 (Kopie)');
    ck('[vorgaenge] kopie: Kopie geöffnet, gleiche Angaben', t.aktiv().id === k && holen(t, 'lotse.state') === '{"s":{"miete":500}}');
    t.set('lotse.state', '{"s":{"miete":999}}');
    t.oeffnen(id1);
    ck('[vorgaenge] kopie: Änderung an der Kopie ändert das Original nicht', holen(t, 'lotse.state') === '{"s":{"miete":500}}');
    ck('[vorgaenge] umbenennen: leerer Name abgelehnt', t.umbenennen(id1, '   ') === false && t.aktiv().name === 'Haushalt 1');
    t.loeschen(id1);
    ck('[vorgaenge] löschen: geöffneter Vorgang gelöscht, anderer geöffnet', t.liste().length === 2 && t.aktiv().id !== id1);
    await t.fertig();
    const t2 = oeffne(s);
    ck('[vorgaenge] laden: nach Neustart dieselben Vorgänge', t2.liste().map((v) => v.name).join('|') === t.liste().map((v) => v.name).join('|') && t2.aktiv().id === t.aktiv().id);
    t2.loeschen(t2.liste()[0].id); t2.loeschen(t2.liste()[0].id);
    ck('[vorgaenge] löschen: letzter Vorgang gelöscht: leerer Vorgang bleibt', t2.liste().length === 1 && holen(t2, 'lotse.state') === null);
  }

  // Alles löschen
  {
    const s = speicher({}), t = oeffne(s); t.set('lotse.state', '{"s":{"miete":812}}'); t.neu('B'); t.set('lotse.pfaendung', '{"art":"konto"}'); await t.fertig(); await t.allesLoeschen(); await t.fertig();
    ck('[vorgaenge] alles löschen: leer und bereit, nichts mehr gespeichert', t.bereit() && t.liste().length === 1 && !/812|konto/.test(JSON.stringify(s.mem)) && holen(t, 'lotse.state') === null, s.mem);
  }

  // Automatisches Löschen
  {
    let uhr = Date.UTC(2026, 10, 20);
    const s = speicher({}), t = oeffne(s, { jetzt: () => uhr });
    t.set('lotse.state', 'a'); t.umbenennen(t.aktiv().id, 'Alt');
    uhr += 20 * TAG; t.neu('Neu'); t.set('lotse.state', 'b');
    ck('[vorgaenge] ablauf: ohne Einstellung kein Löschdatum', t.liste().every((x) => x.ablauf === null));
    t.tage(30);
    ck('[vorgaenge] ablauf: Löschdatum = zuletzt geändert + 30 Tage', t.liste()[0].ablauf === Date.UTC(2026, 10, 20) + 30 * TAG);
    ck('[vorgaenge] ablauf: nur 0, 30, 90 erlaubt', t.tage(45) === 0 && t.tage(90) === 90 && t.tage(30) === 30);
    await t.fertig();
    uhr += 15 * TAG; // „Alt“ jetzt 35 Tage unverändert, „Neu“ 15 Tage
    let gemeldet = null; const t2 = oeffne(s, { jetzt: () => uhr, geloescht: (n, am) => { gemeldet = [n, am]; } });
    ck('[vorgaenge] ablauf: abgelaufener Vorgang beim Start gelöscht', t2.liste().map((x) => x.name).join() === 'Neu' && holen(t2, 'lotse.state') === 'b');
    ck('[vorgaenge] ablauf: Löschen beim Start wird gemeldet (Anzahl, Datum)', gemeldet && gemeldet[0] === 1 && gemeldet[1] === uhr, gemeldet);
    await t2.fertig(); uhr += 31 * TAG;
    const t3 = oeffne(s, { jetzt: () => uhr });
    ck('[vorgaenge] ablauf: alles abgelaufen: leer, Einstellung bleibt', t3.bereit() && t3.liste().length === 1 && !t3.aktiv().name && t3.tage() === 30);
  }

  // Uhrsprung: mehr als ein Jahr seit dem letzten Öffnen -> erst nachfragen
  {
    let uhr = Date.UTC(2026, 10, 20);
    const s = speicher({}), t = oeffne(s, { jetzt: () => uhr });
    t.set('lotse.state', 'a'); t.umbenennen(t.aktiv().id, 'A'); t.tage(30); await t.fertig();
    uhr += 400 * TAG;
    let frage = null; const t2 = oeffne(s, { jetzt: () => uhr, sprung: (ja) => { frage = ja; } });
    ck('[vorgaenge] uhr: Sprung über ein Jahr -> Rückfrage, noch nichts gelöscht', typeof frage === 'function' && t2.liste().length === 1 && t2.aktiv().name === 'A');
    frage();
    ck('[vorgaenge] uhr: nach „Ja“ abgelaufene Vorgänge gelöscht', t2.liste().length === 1 && t2.aktiv().name === '' && holen(t2, 'lotse.state') === null);
  }

  // Fristen (lotse.fristliste): gehört zum Vorgang, wird kopiert und gelöscht; ueberall() liest alle Vorgänge
  {
    const s = speicher({}), t = oeffne(s);
    ck('[vorgaenge] DATEN enthält lotse.fristliste', V.DATEN.indexOf('lotse.fristliste') >= 0);
    t.set('lotse.fristliste', '{"v":1,"e":[{"art":"eigen","titel":"Geheimfrist"}]}'); t.umbenennen(t.aktiv().id, 'A');
    const b = t.kopie(t.aktiv().id, 'B');
    ck('[vorgaenge] fristliste: Kopie kopiert', /Geheimfrist/.test(holen(t, 'lotse.fristliste')) && t.aktiv().id === b);
    t.neu('C');
    const u = t.ueberall('lotse.fristliste');
    ck('[vorgaenge] ueberall: alle Vorgänge, auch die nicht geöffneten', u.length === 3 && u.filter((x) => /Geheimfrist/.test(x.wert || '')).length === 2 && u.filter((x) => x.aktiv).length === 1 && u[2].aktiv && u[2].wert === null, u);
    t.loeschen(b);
    ck('[vorgaenge] fristliste: Löschen löscht', t.ueberall('lotse.fristliste').filter((x) => /Geheimfrist/.test(x.wert || '')).length === 1);
  }

  // Speicherfehler (voll oder gesperrt): Meldung statt Absturz, alte Daten bleiben
  {
    const s = speicher({ 'lotse.state': 'x' }), t = oeffne(s);
    s.voll = true;
    t.set('lotse.state', 'y'); t.umbenennen(t.aktiv().id, 'Z'); await t.fertig();
    ck('[vorgaenge] fehler: Speicherfehler gemeldet', t.opt.fehlerMeldung > 0);
    ck('[vorgaenge] fehler: alter Stand bleibt erhalten', s.mem['lotse.state'] === 'x');
  }

  {
    // Lesefehler (iOS: Datei vor dem ersten Entsperren nicht lesbar): nicht „leer“, nichts überschreiben, später erneut lesen
    const start = { 'lotse.state': '{"echt":1}', 'lotse.vorgaenge': JSON.stringify({ v: 1, tage: 0, klar: { aktiv: 'a1', liste: [{ id: 'a1', name: 'Echt', erstellt: 1, geaendert: 1, daten: null }] } }) };
    const s = speicher(start); let kaputt = 'lotse.vorgaenge', nochmal = null, meldungen = 0;
    s.roh.get = (k, cb, fehler) => { if (k === kaputt || kaputt === '*') { if (fehler) fehler(); else cb(null); return; } cb(k in s.mem ? s.mem[k] : null); };
    const t = oeffne(s, { lesefehler: (n) => { meldungen++; nochmal = n; } });
    const vorher = JSON.stringify(s.mem);
    ck('[lesefehler] Hauptschlüssel nicht lesbar: nicht bereit, gemeldet, set() nimmt nichts an', !t.bereit() && meldungen === 1 && typeof nochmal === 'function' && t.set('lotse.state', '{"leer":1}') === false);
    await t.fertig();
    ck('[lesefehler] nichts überschrieben', JSON.stringify(s.mem) === vorher);
    kaputt = 'lotse.haushalt'; nochmal();
    ck('[lesefehler] Datenschlüssel nicht lesbar: weiter nicht bereit, erneut gemeldet', !t.bereit() && meldungen === 2 && JSON.stringify(s.mem) === vorher);
    kaputt = null; nochmal();
    ck('[lesefehler] wieder lesbar: Angaben vollständig geladen', t.bereit() && holen(t, 'lotse.state') === '{"echt":1}' && t.aktiv().name === 'Echt');
    // Ohne Fehler-Rückruf (z. B. ältere Speicher-Hülle): wie bisher null = leer
    const s2 = speicher({ 'lotse.state': 'z' }); const t2 = oeffne(s2);
    ck('[lesefehler] normaler Speicher unverändert', t2.bereit() && holen(t2, 'lotse.state') === 'z');
  }

  // Vertriebsreife-Prüfung 12.12.2026, Fund 7: Uhrsprung als reine Regel (auch für die Profi-Lizenz, erweiterungen/profi.js)
  { const T0 = Date.UTC(2027, 0, 10), TG = 864e5;
    ck('[vr-lizenz-uhr] uhrSprung: mehr als einen Tag zurück = „zurueck“, ein Jahr vor = „vor“, sonst leer', V.uhrSprung(T0, T0 - 2 * TG) === 'zurueck' && V.uhrSprung(T0, T0 - TG / 2) === '' && V.uhrSprung(T0, T0 + 366 * TG) === 'vor' && V.uhrSprung(T0, T0 + 30 * TG) === '' && V.uhrSprung(0, T0) === ''); }

  console.log(fails ? `\n${fails} von ${n} Prüfungen fehlgeschlagen` : `Vorgänge-Test bestanden: ${n} Prüfungen`);
  process.exit(fails ? 1 : 0);
})();
