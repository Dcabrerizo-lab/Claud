// Fehlerart „abgeleiteter Wert ohne Markierung“ (Opus-Prüfung 13.12.2026, Fund 8): Ein Wert, den SoLo aus zwei gelesenen Beträgen ausrechnet
// (Jobcenter: Einkommen = Gesamteinkommen − Kindergeld; Miete ohne Heizung = Grundmiete + Nebenkosten bzw. Unterkunft − Heizkosten; Wohngeld:
// Gesamtmiete − Heizkosten), steht so nicht im Brief. Er muss in r.abgeleitet stehen (vorschau.js: immer „Bitte prüfen“) und seine Herkunft zeigt
// die Rechnung mit beiden Beträgen. Teil 1: jede Ableitung einzeln (Text und Foto). Teil 2: über den ganzen Generator-Testsatz – jeder Betrag,
// der in keiner Zeile des Briefs steht, muss als abgeleitet markiert sein (sonst unbemerkt neue Ableitung). Teil 3: Anzeige in „Brief prüfen“.
// Aufruf: node test/test-abgeleitet.js
'use strict';
global.BriefLesen = require('../erweiterungen/brief-lesen.js');
const L = global.BriefLesen;
const G = require('../tools/brief-generator.js');
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 500) : ''); } };

const pruefeAbl = (name, r, id, wert, teile) => {
  ok(`[abgeleitet] ${name}: Wert ${wert}`, r.felder[id] === wert, r.felder[id]);
  ok(`[abgeleitet] ${name}: als abgeleitet markiert`, (r.abgeleitet || []).includes(id), r.abgeleitet);
  const h = (r.herkunft || {})[id] || '';
  ok(`[abgeleitet] ${name}: Herkunft zeigt die Rechnung`, teile.every((t) => h.includes(t)) && /[−+]/.test(h) && /=/.test(h), h);
};

// ---------- Teil 1: jede Ableitung ----------
const JC = (zusatz) => ['Jobcenter Musterstadt', 'Datum: 01.12.2026', 'Bescheid über Grundsicherungsgeld', 'Berechnungsbogen',
  'Regelbedarf 563,00', 'Grundmiete 400,00', 'Nebenkosten 80,00', 'Heizkosten 70,00', 'Kosten der Unterkunft und Heizung 550,00',
  'Gesamtbedarf 1.113,00', 'Kindergeld 255,00', 'zu berücksichtigendes Gesamteinkommen 655,00', 'Zahlbetrag 458,00'].concat(zusatz || []).join('\n');
for (const foto of [false, true]) {
  const r = L.lies(JC(), 'jc', { foto });
  const w = foto ? 'Foto' : 'Text';
  pruefeAbl(`Jobcenter ${w}: Einkommen ohne Kindergeld`, r, 'bs-b-eink', 400, ['655,00', '255,00', '400,00', 'Kindergeld']);
  pruefeAbl(`Jobcenter ${w}: Miete ohne Heizung`, r, 'bs-miete', 480, ['400,00', '80,00', '480,00']);
  ok(`[abgeleitet] Jobcenter ${w}: direkt gelesene Werte nicht als abgeleitet`, !r.abgeleitet.includes('bs-b-regel') && !r.abgeleitet.includes('bs-heiz') && !r.abgeleitet.includes('bs-b-kg'), r.abgeleitet);
}
// Miete aus Unterkunft − Heizung (keine Grundmiete)
{
  const t = ['Jobcenter Musterstadt', 'Datum: 01.12.2026', 'Bescheid über Grundsicherungsgeld', 'Regelbedarf 563,00', 'Heizkosten 70,00',
    'Kosten der Unterkunft und Heizung 550,00', 'Gesamtbedarf 1.113,00', 'Zahlbetrag 1.113,00'].join('\n');
  const r = L.lies(t, 'jc', {});
  pruefeAbl('Jobcenter: Miete = Unterkunft − Heizung', r, 'bs-miete', 480, ['550,00', '70,00', '480,00']);
}
// Grundsicherung im Alter: Miete aus Grundmiete + Nebenkosten
{
  const t = ['Stadt Musterstadt Amt für Soziales', 'Datum 01.12.2026', 'Bescheid über Grundsicherung im Alter und bei Erwerbsminderung',
    'Regelsatz (Regelbedarfsstufe 1) 563,00', 'Grundmiete 380,00', 'Nebenkosten 75,00', 'Heizkosten 65,00', 'Kosten der Unterkunft und Heizung 520,00',
    'Gesamtbedarf 1.083,00', 'Einzusetzendes Einkommen 742,18', 'Zahlbetrag 340,82'].join('\n');
  pruefeAbl('Grundsicherung: Miete = Grundmiete + Nebenkosten', L.lies(t, 'sa', {}), 'ga-miete', 455, ['380,00', '75,00', '455,00']);
}
// Wohngeld: Miete ohne Heizkosten aus Gesamtmiete − Heizkosten
{
  const t = ['Stadt Erlangen Wohngeldstelle', 'Datum: 01.12.2026', 'Wohngeldbescheid', 'monatliche Gesamtmiete 720,00',
    'Kosten des Betriebs der zentralen Heizung 90,00', 'Wohngeld monatlich 210,00'].join('\n');
  pruefeAbl('Wohngeld: Miete ohne Heizung = Gesamtmiete − Heizkosten', L.lies(t, 'wg', {}), 'wg-kalt', 630, ['720,00', '90,00', '630,00']);
}
// Gegenprobe: ohne Kindergeld-Zeile ist das Einkommen direkt gelesen, nicht abgeleitet
{
  const t = JC().replace('Kindergeld 255,00\n', '').replace('Gesamteinkommen 655,00', 'Gesamteinkommen 400,00');
  const r = L.lies(t, 'jc', {});
  ok('[abgeleitet] Gegenprobe: Einkommen ohne Kindergeld-Zeile direkt gelesen, nicht abgeleitet', r.felder['bs-b-eink'] === 400 && !r.abgeleitet.includes('bs-b-eink'), [r.felder['bs-b-eink'], r.abgeleitet]);
}

// ---------- Teil 2: ganze Fehlerart über den Generator-Testsatz ----------
// Jeder gelesene Betrag muss in einer Zeile des Briefs stehen oder als abgeleitet markiert sein.
// wie das Brieflesen normalisiert (Lesefehler l/O, Komma als Punkt): L.betraege je Zeile; dazu Ziffern ohne Trennzeichen (verlorenes Komma „2.65200“)
const imText = (text, v) => text.split('\n').some((l) => (L.betraege(l) || []).some((b) => Math.abs(b - v) < 0.005)) ||
  text.replace(/(?<=\d)[lI]|[lI](?=[\d,.])/g, '1').replace(/(?<=[\d,.])[Oo]|[Oo](?=[\d,.])/g, '0').replace(/[.,]/g, '').includes(String(Math.round(v * 100)));
let geprueft = 0, abgel = 0;
const ohne = [];
for (const seed of [20261207, 131, 132]) {
  for (const b of G.erzeuge({ seed, anzahl: 208 })) {
    for (const weg of [(st) => L.zeilenNachLage(st).join('\n'), (st) => G.pluginZeilen(st).join('\n')]) {
      const text = b.seiten.map((s) => weg(s.stuecke)).join('\n');
      const r = L.lies(text, null, { foto: true });
      for (const [id, v] of Object.entries(r.felder || {})) {
        if (typeof v !== 'number' || /-n$|-wfl$|-gfl$/.test(id)) continue; // Personenzahl und Flächen sind keine Euro-Beträge
        geprueft++;
        if ((r.abgeleitet || []).includes(id)) { abgel++; continue; }
        if (!imText(text, v)) ohne.push(b.nr + '/' + seed + ' ' + id + '=' + v);
      }
    }
  }
}
ok(`[abgeleitet] Generator (3 Seeds, beide Wege, ${geprueft} Beträge, davon ${abgel} abgeleitet): jeder Betrag steht im Brief oder ist als abgeleitet markiert`, ohne.length === 0, ohne.slice(0, 10));
ok('[abgeleitet] Generator: Ableitungen kommen im Testsatz vor (Test greift)', abgel > 20, abgel);

console.log(f ? `[abgeleitet] ${f} von ${n} Prüfungen FEHLGESCHLAGEN` : `[abgeleitet] abgeleitete Werte immer markiert: alle ${n} Prüfungen bestanden`);
process.exit(f ? 1 : 0);
