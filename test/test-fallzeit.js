// „Zeit je Fall“ (src/fallzeit.js): [fz-zeit] zählt nur aktive Zeit, [fz-schutz] Standard aus, nur mit Lizenz, nur Minuten, kein Rückschluss auf einzelne Fälle, geht nie mit.
'use strict';
const F = require('../src/fallzeit.js');
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : JSON.stringify(x)); } };
const S = 1000, M = 60 * S;
function neu(o) {
  const z = { t: 5000, d: null, darf: true, voll: false };
  F.verbinden(Object.assign({ darf: () => z.darf, lesen: () => (z.d ? JSON.parse(z.d) : null), schreiben: (d) => { if (z.voll) return false; z.d = JSON.stringify(d); return true; }, jetzt: () => z.t }, o));
  z.arbeite = (min) => { for (let i = 0; i < min * 2; i++) { z.t += 30 * S; F.eingabe(); } };
  return z;
}
{
  const z = neu();
  ck('[fz-schutz] Standard aus: es wird nichts gezählt und nichts gespeichert', !F.aktiv() && F.oeffnen('a') === false && (z.arbeite(10), F.minuten('a') === null) && z.d === null);
  F.einschalten(true); F.oeffnen('a'); z.arbeite(10);
  ck('[fz-zeit] 10 Minuten gearbeitet', F.minuten('a') === 10, F.minuten('a'));
  z.t += 60 * M; F.eingabe();
  ck('[fz-zeit] eine Stunde ohne Eingabe: nur 2 Minuten zählen', F.minuten('a') === 12, F.minuten('a'));
  z.arbeite(3); F.sperre(); z.t += 30 * M; F.eingabe(); z.t += M; F.eingabe();
  ck('[fz-zeit] gesperrt: nichts zählt, bis der Vorgang wieder geöffnet ist', F.minuten('a') === 15, F.minuten('a'));
  F.oeffnen('a'); z.arbeite(1); F.hintergrund(); z.t += 10 * M; F.oeffnen('a'); z.arbeite(1);
  ck('[fz-zeit] Hintergrund zählt nicht', F.minuten('a') === 17, F.minuten('a'));
  F.oeffnen('b'); z.arbeite(4); F.oeffnen('a');
  ck('[fz-zeit] je Vorgang getrennt', F.minuten('b') === 4 && F.minuten('a') === 17);
  z.t -= 90 * M; F.eingabe(); z.arbeite(1);
  ck('[fz-zeit] Uhr zurückgestellt: nie weniger, nie Sprünge', F.minuten('a') === 18, F.minuten('a'));
  F.schliessen(); z.t += 5 * M;
  ck('[fz-zeit] kein Vorgang offen', F.minuten('a') === 18);
}
{
  const z = neu(); F.einschalten(true);
  for (let i = 0; i < 6; i++) { F.oeffnen('a'); z.t += 20 * S; F.schliessen(); }
  ck('[fz-zeit] kurze Stücke gehen nicht verloren (6 × 20 Sekunden = 2 Minuten)', F.minuten('a') === 2, F.minuten('a'));
  z.voll = true; F.oeffnen('a'); z.arbeite(2); F.schliessen(); z.voll = false; F.oeffnen('a'); z.arbeite(1); F.schliessen();
  ck('[fz-zeit] Speichern ging nicht: Zeit wird nachgetragen', F.minuten('a') === 5, F.minuten('a'));
  ck('[fz-schutz] gespeichert sind nur ganze Minuten je Vorgang', z.d === '{"v":1,"an":true,"f":{"a":5}}', z.d);
  F.oeffnen('a'); z.arbeite(1); z.darf = false; z.arbeite(20); F.schliessen();
  ck('[fz-schutz] Lizenz abgelaufen oder Ansicht für Ratsuchende: nichts zählt, nichts sichtbar, Einschalten geht nicht', F.minuten('a') === null && F.einschalten(true) === false && F.oeffnen('a') === false);
  z.darf = true; const vor = F.minuten('a'); F.einschalten(false); F.oeffnen('a'); z.arbeite(9);
  ck('[fz-schutz] ausgeschaltet: nichts zählt, alle Minuten gelöscht', vor > 0 && F.minuten('a') === null && z.d === '{"v":1,"an":false,"f":{}}' && (F.einschalten(true), F.minuten('a') === 0), [vor, z.d]);
  F.oeffnen('a'); z.arbeite(1); z.t += 50 * S; F.eingabe(); F.loeschen('a'); z.arbeite(3); F.oeffnen('a'); z.t += 20 * S; F.schliessen();
  ck('[fz-schutz] Vorgang gelöscht: Minuten weg und kommen nicht wieder', F.minuten('a') === 0 && !/"a"/.test(z.d), z.d);
}
{
  const z = neu(); F.einschalten(true);
  [11, 12, 30, 40].forEach((m, i) => { F.oeffnen('f' + i); z.arbeite(m); F.schliessen(); });
  ck('[fz-schutz] keine Funktion gibt alle Fälle oder Fachkräfte aus', Object.keys(F).sort().join() === 'aktiv,allesLoeschen,eingabe,einschalten,gueltig,hintergrund,laeuft,loeschen,minuten,oeffnen,schliessen,sperre,verbinden,zurueck');
  F.allesLoeschen(); ck('[fz-schutz] alles löschen', z.d === '{"v":1,"an":true,"f":{}}', z.d);
  ck('[fz-schutz] kaputte oder fremde Daten: leer und aus', [null, 'x', { v: 2 }, { v: 1, an: 1, f: { a: 3 } }, { v: 1, f: [] }].every((d) => F.gueltig(d).an === false) && JSON.stringify(F.gueltig({ v: 1, an: true, name: 'M', f: { a: 3, b: -1, c: 1.5, 'x<y': 3, d: 'z' } })) === '{"v":1,"an":true,"f":{"a":3}}');
  F.oeffnen('a'); ck('[fz-schutz] Rückgängig: Minuten wieder da, unbekannte Werte nicht', F.zurueck('a', 7) && F.minuten('a') === 7 && !F.zurueck('a', -1) && !F.zurueck('', 3) && F.laeuft('a') && !F.laeuft('b'));
  globalThis.FristenOrdner = require('../src/fristen.js'); const W = require('../src/weitergabe.js');
  ck('[fz-schutz] geht bei der Weitergabe nie mit und wird nie angenommen', W.vorgangBauen({ 'lotse.fallzeit': '{"v":1,"an":true,"f":{"a":3}}' }, {}, {}) === null && W.pruefen({ s: 1, typ: 'vorgang', name: 'x', datum: null, daten: { 'lotse.fallzeit': '{"v":1,"an":true,"f":{"a":3}}' } }) === null);
}
// [fz-tresor] Speicherort: verschlüsselt neben den Vorgängen; Löschen (Hand, 30/90 Tage, alles) nimmt die Minuten mit
(async () => {
  const { webcrypto } = require('crypto'); if (!globalThis.crypto) globalThis.crypto = webcrypto;
  const V = require('../src/vorgaenge.js'), mem = {}, R = { get: (k, cb) => cb(k in mem ? mem[k] : null), set: (k, v, fe, ok) => { mem[k] = String(v); if (ok) ok(); }, remove: (k) => { delete mem[k]; } };
  let zeit = 1e12; const T = V.tresor(R, { iter: 1000, jetzt: () => zeit }); await T.fertig();
  const A = T.neu('Erika'), B = T.neu('Bernd'); T.zeitSetzen({ v: 1, an: true, f: { [A]: 12, [B]: 30, fremd: 9 } }); await T.fertig();
  ck('[fz-tresor] nur Minuten vorhandener Vorgänge, kein eigener Schlüssel', JSON.stringify(T.zeit().f) === JSON.stringify({ [A]: 12, [B]: 30 }) && !('lotse.fallzeit' in mem), T.zeit());
  const sich = T.sicherung(); T.loeschen(B); await T.fertig(); ck('[fz-tresor] Vorgang gelöscht: Minuten weg', !(B in T.zeit().f) && T.zeit().f[A] === 12);
  T.zurueck(sich); await T.fertig(); ck('[fz-tresor] Rückgängig holt den Vorgang, nicht die Minuten', T.liste().some((v) => v.id === B) && !(B in T.zeit().f));
  ck('[fz-tresor] Weitergabe-Daten ohne Minuten', !JSON.stringify(T.ueberall('lotse.state').map((x) => Object.assign({}, x, { id: '' }))).includes('12') /* ohne die zufälligen Kennungen aller Vorgänge, die selbst „12“ enthalten können */ && V.DATEN.every((k) => !/zeit/.test(k)));
  await T.pinSetzen('204816'); await T.fertig(); ck('[fz-tresor] mit PIN verschlüsselt', !JSON.stringify(mem).includes('"zeit"') && !JSON.stringify(mem).includes(A));
  const T2 = V.tresor(R, { iter: 1000, jetzt: () => zeit }); ck('[fz-tresor] gesperrt: nicht lesbar, nicht schreibbar', T2.zeit() === null && T2.zeitSetzen({ v: 1, an: true, f: {} }) === false);
  await T2.entsperren('204816'); T2.oeffnen(B); T2.tage(30); await T2.fertig(); zeit += 20 * 864e5; T2.set('lotse.state', '{"s":{"adults":2}}'); await T2.fertig(); T2.zeitSetzen({ v: 1, an: true, f: { [A]: 12, [B]: 5 } }); await T2.fertig(); zeit += 15 * 864e5; T2.tage(30); await T2.fertig();
  ck('[fz-tresor] automatisch gelöscht nach 30 Tagen: Minuten weg, die des jüngeren Vorgangs bleiben', !T2.liste().some((v) => v.id === A) && JSON.stringify(T2.zeit().f) === JSON.stringify({ [B]: 5 }), [T2.liste(), T2.zeit()]);
  T2.allesLoeschen(); await T2.fertig(); ck('[fz-tresor] „Alles löschen“: nichts mehr da', T2.zeit() === null);
  console.log(fails ? fails + ' von ' + n + ' Prüfungen fehlgeschlagen' : '[fallzeit] bestanden: ' + n + ' Prüfungen');
  process.exit(fails ? 1 : 0);
})();
