// Abhängigkeitstest: Welche Angabe verändert welches Ergebnis?
// Für viele zufällige Haushalte wird jeweils EINE Angabe geändert (z. B. Aufenthalt, Alter, Pflegegrad) und alles andere
// gleich gelassen. Ändert sich dadurch die Einstufung einer Karte, hängt die Karte von dieser Angabe ab.
// Das Ergebnis wird mit der Soll-Tabelle test/abhaengigkeiten.json verglichen (jede Zeile mit Rechtsgrundlage):
//  - Soll „hängt ab“, aber die Karte reagiert nie         → FEHLER (Voraussetzung vergessen, z. B. Aufenthalt beim WBS)
//  - Karte reagiert, aber in der Soll-Tabelle steht nichts → FEHLER (neue, ungeprüfte Abhängigkeit: Tabelle prüfen und ergänzen)
//  - Ausschluss-Regeln (z. B. „Asyl → nie wahrscheinlich“, „hoechstens“) und Mindest-Regeln („mindestens“, optional nur mit Kindern
//    oder nur „wenn“ weitere Angaben passen)
//    werden für jeden Haushalt geprüft
// Bekannte, schon vorgemerkte Lücken stehen in „bekannt“ und werden nur gemeldet (mit Verweis auf den Entwurf).
// Aufruf: node test/test-abhaengigkeiten.js [Anzahl Haushalte, Standard 1500]   ·   --tabelle  gibt die beobachtete Tabelle aus
'use strict';
const { lcg } = require('./zufall.js'); // exakter 32-Bit-Zufall (01.12.2026), vorher Gleitkomma mit Periode 10.466
// ohneWege: Eigenschaften je Leistung; die zwei Wege (Grundsicherungsgeld oder Wohngeld und Kinderzuschlag) koppeln Leistungen absichtlich
// und haben eigene Tests in test/test.js
const Rules0 = require('../src/rules.js');
const Rules = Object.assign({}, Rules0, { evaluate: (e) => Rules0.evaluate(Object.assign({ ohneWege: true }, e)) });
const KARTEN = require('./karten.js');
const SOLL = require('./abhaengigkeiten.json');

const N = Number(process.argv.find((a) => /^\d+$/.test(a))) || 1500;
const ZEIGEN = process.argv.includes('--tabelle');
const HEUTE = Number(process.env.HEUTE) || 2026.8;
let seed = 9137;
const rnd = () => { seed = lcg(seed); return seed / 2147483648; };
const pick = (a) => a[Math.floor(rnd() * a.length)];

function zufall() {
  const adults = rnd() < 0.5 ? 1 : 2;
  const kids = pick([0, 0, 1, 2, 3]);
  const art1 = pick(['lohn', 'lohn', 'rente', 'alg', 'unt', 'ohne']);
  const art2 = adults === 2 ? pick(['lohn', 'rente', 'unt', 'ohne']) : '';
  const b1 = art1 === 'ohne' ? 0 : Math.round(rnd() * 3500);
  const b2 = art2 && art2 !== 'ohne' ? Math.round(rnd() * 2500) : 0;
  const q = (a) => (a === 'lohn' ? 0.72 : 1);
  // Asylbewerberleistungen (asylblg) ohne weiteren Zufallswert: bei „ohne“ und ungerader Kinderzahl. Zählt nur mit Aufenthalt „asyl“,
  // sonst wie „ohne“ – die übrigen Beobachtungen bleiben gleich
  return {
    adults, kids, kidsU6: Math.floor(rnd() * (kids + 1)), young: pick([0, 0, 1]),
    art1: art1 === 'ohne' && kids % 2 === 1 ? 'asylblg' : art1, art2, brutto: b1 + b2, brutto2: adults === 2 ? b2 : '', netto: Math.round(b1 * q(art1) + b2 * q(art2)),
    miete: pick([0, 300 + Math.round(rnd() * 1200)]), mietstufe: pick(['', '1', '3', '5', '7']),
    vermoegen: pick([0, 0, 3000, 9000, 14000, 40000, 70000]),
    gebJahr: pick(['', 1950, 1958, 1965, 1980, 1995, 2003]), heute: HEUTE,
    unterhaltFehlt: kids > 0 && rnd() < 0.4, unterhalt: kids > 0 && rnd() < 0.3 ? Math.round(rnd() * 600) : '',
    pflegegrad: pick(['', '', '', '1', '2', '3', '4', '5']),
    bhPerson: pick(['', '', 'erwNach25', 'erwVor25', 'minder']), gdb: pick(['', '30', '50', '60', '80', '100', 'H']),
    blind: pick(['', '', '', 'blind', 'hoch']), mzG: rnd() < 0.2,
    ausbildung: pick(['', '', '', 'ich', 'kind', 'kindBetrieb']), aufenthalt: '', babBetrieb: rnd() < 0.5, babWohnt: rnd() < 0.5,
    bhSelbst: rnd() < 0.5, wfbm: rnd() < 0.1, kindKrank: rnd() < 0.2,
    baby: pick(['', '', '', 'da', 'bald']), egVor: pick(['', 0, 900, 2000]),
    // Haken „Ein Kind ist 12 oder älter“ (Grenze 600 € beim Unterhaltsvorschuss, § 1 Abs. 1a UVG; Vollprüfung familie B22)
    kinder12: kids > 0 && rnd() < 0.3,
    wohnart: rnd() < 0.1 ? 'eigentum' : '', hhAndere: pick(['', '', '', 'wg', 'verwandte']), autoWert: pick(['', '', 7000, 20000]), autoBraucht: rnd() < 0.3,
    euArbeit: pick(['', 'ja', 'nein']), euJahre: pick(['', 'unter5', 'ab5']),
    arbeitSit: pick(['', '', '', 'arbeitslos', 'krank']), algZeit: rnd() < 0.7, krankWochen: pick(['', 'unter6', 'laeuft', 'ende']), lohnVorher: pick(['', 1500, 2800, 4500]),
    bundesland: pick(['', 'BY', 'BY', 'NW', 'BE']), bezug: {}
  };
}

// Angaben, die einzeln verändert werden: Name → Liste möglicher Werte (der Haushalt wird auf jeden Wert gesetzt)
const MERKMALE = {
  aufenthalt: ['', 'eu', 'asyl', 'ausreise', 'human'],
  alter: ['', 1950, 1958, 1965, 1980, 1995, 2003],
  ausbildung: ['', 'ich', 'kind', 'kindBetrieb'],
  // Ausbildung im Betrieb und Wohnen außerhalb der Eltern (BAB, § 60 SGB III)
  bab: ['', 'betrieb', 'betriebWohnt'],
  bhPerson: ['', 'ich', 'minder', 'erwVor25', 'erwNach25'],
  wfbm: [false, true],
  kindKrank: [false, true],
  einkommen2: [0, 500, 1500],
  pflegegrad: ['', '1', '2', '3', '5'],
  behinderung: ['', '30', '50', '80', '100', 'H'],
  blind: ['', 'blind', 'hoch'],
  kinder: [0, 1, 3],
  baby: ['', 'da', 'bald'],
  wohnart: ['', 'eigentum'],
  vermoegen: [0, 9000, 70000],
  bundesland: ['', 'BY', 'NW', 'BE'],
  arbeit: ['', 'arbeitslos', 'krank'],
  einkommen: [0, 900, 2500, 6000],
  miete: [0, 500, 1400]
};
function setze(e, m, v) {
  const x = { ...e, bezug: {} };
  if (m === 'alter') x.gebJahr = v;
  else if (m === 'behinderung') x.gdb = v;
  else if (m === 'kinder') { x.kids = v; x.kidsU6 = Math.min(x.kidsU6, v); if (!v) { x.unterhaltFehlt = false; x.unterhalt = ''; } }
  else if (m === 'arbeit') x.arbeitSit = v;
  else if (m === 'bab') { x.babBetrieb = v !== ''; x.babWohnt = v === 'betriebWohnt'; }
  else if (m === 'einkommen2') {
    // Einkommen der 2. Person (Lohn); bei Alleinstehenden ohne Wirkung
    if (x.adults === 2) { const b1 = x.brutto - (Number(x.brutto2) || 0), n1 = x.art1 === 'lohn' ? 0.72 : 1; x.art2 = v ? 'lohn' : 'ohne'; x.brutto2 = v; x.brutto = b1 + v; x.netto = Math.round(b1 * n1 + v * 0.72); }
  }
  else if (m === 'bundesland') x.bundesland = v;
  else if (m === 'einkommen') { x.art1 = v ? 'lohn' : 'ohne'; x.art2 = x.adults === 2 ? 'ohne' : ''; x.brutto = v; x.brutto2 = x.adults === 2 ? 0 : ''; x.netto = Math.round(v * 0.72); }
  else x[m] = v;
  return x;
}
// Wohngeldreform 2027 (wgReform27 in src/rules.js): Bis die neuen Werte eingepflegt sind (Schalter R.wogg2027, Rules.wg27), ist Wohngeld ab 2027 höchstens
// „möglich“. Angaben, die nur „wahrscheinlich“ zu „möglich“ machen, ändern die Stufe dann nicht, wohl aber den Hinweis. Für die Paare in
// SOLL.stand2027 zählt in dieser Zeit deshalb der genannte Hinweis als Reaktion. Gelten die neuen Regeln (seit 19.12.2026), gilt automatisch wieder die Stufe.
const REFORM27 = HEUTE >= 2027 && !Rules.wg27(HEUTE);
const TEXT27 = REFORM27 ? SOLL.stand2027 : [];
const stufen = (e) => {
  const m = {};
  Rules.evaluate(e).results.forEach((r) => {
    m[r.id] = r.level;
    TEXT27.forEach((t) => { if (t.karte === r.id) m[r.id + '|' + t.merkmal] = (r.tx || []).some((x) => x && x[0] === t.hinweis); });
  });
  return m;
};

// Beobachtung
const beob = {}; KARTEN.forEach((k) => { beob[k] = {}; });
const fehler = [];
const ausschlussVerstoss = {};
// Feste Zusatzhaushalte für seltene Abhängigkeiten, die der Zufall leicht verfehlt (nach den Zufallshaushalten, ändern deren Folge nicht):
// WBS und Pflegegrad wirken nur zusammen mit GdB 50 bis 99 knapp an der höchsten Grenze (Freibetrag nach dem Muster § 24 WoFG).
// Seit dem Arbeitnehmer-Pauschbetrag beim WBS (Abgleich Runde 2, H2, 21.11.2026) traf der Zufall diesen Fall nicht mehr.
const FEST = [
  { adults: 1, kids: 0, kidsU6: 0, young: 0, art1: 'lohn', art2: '', brutto: 3800, brutto2: '', netto: 2500, miete: 600, mietstufe: '3', vermoegen: 0, gebJahr: 1980,
    heute: HEUTE, unterhaltFehlt: false, unterhalt: '', pflegegrad: '', bhPerson: 'ich', gdb: '80', blind: '', mzG: false, ausbildung: '', aufenthalt: '',
    babBetrieb: false, babWohnt: false, bhSelbst: false, wfbm: false, kindKrank: false, baby: '', egVor: '', wohnart: '', hhAndere: '', autoWert: '',
    autoBraucht: false, euArbeit: '', euJahre: '', arbeitSit: '', algZeit: false, krankWochen: '', lohnVorher: '', bundesland: 'BY', bezug: {} },
  // Bildung und Teilhabe folgt dem Wohngeld; Pflegegrad mit GdB 60 gibt dort den Freibetrag nach § 17 Nr. 1 WoGG (knapp an der Grenze)
  { adults: 1, kids: 1, kidsU6: 1, young: 0, art1: 'lohn', art2: '', brutto: 2500, brutto2: '', netto: 1800, miete: 900, mietstufe: '3', vermoegen: 0, gebJahr: 1980,
    heute: HEUTE, unterhaltFehlt: false, unterhalt: '', pflegegrad: '', bhPerson: 'ich', gdb: '60', blind: '', mzG: false, ausbildung: '', aufenthalt: '',
    babBetrieb: false, babWohnt: false, bhSelbst: false, wfbm: false, kindKrank: false, baby: '', egVor: '', wohnart: '', hhAndere: '', autoWert: '',
    autoBraucht: false, euArbeit: '', euJahre: '', arbeitSit: '', algZeit: false, krankWochen: '', lohnVorher: '', bundesland: 'BY', bezug: {} },
  // Wohngeld und Ausbildung im Betrieb (§ 20 Abs. 2 WoGG: Ausschluss nur, wenn BAföG oder BAB dem Grunde nach zusteht)
  { adults: 1, kids: 0, kidsU6: 0, young: 0, art1: 'lohn', art2: '', brutto: 900, brutto2: '', netto: 700, miete: 500, mietstufe: '3', vermoegen: 0, gebJahr: 2003,
    heute: HEUTE, unterhaltFehlt: false, unterhalt: '', pflegegrad: '', bhPerson: '', gdb: '', blind: '', mzG: false, ausbildung: 'ich', aufenthalt: '',
    babBetrieb: false, babWohnt: false, bhSelbst: false, wfbm: false, kindKrank: false, baby: '', egVor: '', wohnart: '', hhAndere: '', autoWert: '',
    autoBraucht: false, euArbeit: '', euJahre: '', arbeitSit: '', algZeit: false, krankWochen: '', lohnVorher: '', bundesland: 'BY', bezug: {} },
  // Unterhaltsvorschuss ab 12 ohne 600 € eigenes Einkommen hängt am Grundsicherungsgeld des Kindes (§ 1 Abs. 1a Nr. 1 UVG): Werkstatt-Haken beim
  // Elternteil -> Sozialamt, offen; beim Kind -> Grundsicherungsgeld scheitert am Vermögen, sicher (bhPerson). Ausbildung mit oder ohne
  // Berufsausbildungsbeihilfe (§ 7 Abs. 5 SGB II) ebenso (bab). Beide fand der Zufall mit voller Periode erst ab etwa 10.000 Haushalten (01.12.2026).
  { adults: 1, kids: 2, kidsU6: 2, young: 0, art1: 'ohne', art2: '', brutto: 0, brutto2: '', netto: 0, miete: 306, mietstufe: '3', vermoegen: 70000, gebJahr: '',
    heute: HEUTE, unterhaltFehlt: true, unterhalt: '', pflegegrad: '', bhPerson: '', gdb: '30', blind: '', mzG: true, ausbildung: '', aufenthalt: '',
    babBetrieb: false, babWohnt: true, bhSelbst: true, wfbm: true, kindKrank: false, baby: 'da', egVor: 900, kinder12: true, wohnart: '', hhAndere: 'verwandte', autoWert: 7000,
    autoBraucht: false, euArbeit: '', euJahre: 'unter5', arbeitSit: '', algZeit: false, krankWochen: 'laeuft', lohnVorher: 4500, bundesland: 'BY', bezug: {} },
  { adults: 1, kids: 3, kidsU6: 2, young: 1, art1: 'lohn', art2: '', brutto: 245, brutto2: '', netto: 176, miete: 1490, mietstufe: '7', vermoegen: 40000, gebJahr: 2003,
    heute: HEUTE, unterhaltFehlt: true, unterhalt: '', pflegegrad: '5', bhPerson: 'erwNach25', gdb: '60', blind: '', mzG: false, ausbildung: 'ich', aufenthalt: '',
    babBetrieb: false, babWohnt: true, bhSelbst: false, wfbm: false, kindKrank: true, baby: 'da', egVor: '', kinder12: true, wohnart: '', hhAndere: '', autoWert: 20000,
    autoBraucht: true, euArbeit: 'nein', euJahre: 'unter5', arbeitSit: '', algZeit: true, krankWochen: 'ende', lohnVorher: 4500, bundesland: 'BE', bezug: {} }
];
for (let i = 0; i < N + FEST.length; i++) {
  const basis = i < N ? zufall() : FEST[i - N];
  for (const [m, werte] of Object.entries(MERKMALE)) {
    const erg = werte.map((v) => { const e = setze(basis, m, v); return { v, e, s: stufen(e) }; });
    for (const k of KARTEN) {
      const set = new Set(erg.map((x) => x.s[k]));
      const text = TEXT27.some((t) => t.karte === k && t.merkmal === m) && new Set(erg.map((x) => x.s[k + '|' + m])).size > 1;
      if (set.size > 1 || text) beob[k][m] = (beob[k][m] || 0) + 1;
    }
    // Ausschluss-Regeln: bei diesem Merkmalswert darf die Karte höchstens die genannte Stufe haben
    for (const x of erg) {
      for (const regel of SOLL.ausschluesse) {
        if (regel.merkmal !== m || regel.wert !== x.v) continue;
        for (const k of regel.karten) {
          const RANG = { nein: 0, na: 0, vielleicht: 1, ja: 2 };
          if (regel.nurMitKindern && !(x.e.kids > 0)) continue;
          // wenn: weitere Bedingungen an den Haushalt (Feld → erlaubte Werte), z. B. EU-Bürger ohne Arbeit und unter 5 Jahren
          if (regel.wenn && !Object.entries(regel.wenn).every(([f, w]) => w.includes(x.e[f]))) continue;
          const zuHoch = regel.hoechstens && RANG[x.s[k]] > RANG[regel.hoechstens], zuNiedrig = regel.mindestens && RANG[x.s[k]] < RANG[regel.mindestens];
          if (zuHoch || zuNiedrig) {
            const key = k + ' bei ' + m + '=' + x.v;
            if (!ausschlussVerstoss[key]) ausschlussVerstoss[key] = { anzahl: 0, stufe: x.s[k], regel };
            ausschlussVerstoss[key].anzahl++;
          }
        }
      }
    }
  }
}

if (ZEIGEN) {
  const out = {};
  KARTEN.forEach((k) => { out[k] = Object.keys(beob[k]).sort(); });
  console.log(JSON.stringify(out, null, 1));
  process.exit(0);
}

// Vergleich mit der Soll-Tabelle
const bekannt = (k, m) => (SOLL.bekannt || []).find((b) => b.karte === k && b.merkmal === m);
const meldungen = [];
for (const k of KARTEN) {
  const soll = SOLL.karten[k];
  if (!soll) { fehler.push('Karte ' + k + ' fehlt in test/abhaengigkeiten.json'); continue; }
  for (const m of Object.keys(MERKMALE)) {
    const istAb = !!beob[k][m], sollAb = soll.haengtAb.includes(m);
    if (sollAb && !istAb) {
      const b = bekannt(k, m);
      if (b) meldungen.push('Bekannte Lücke: ' + k + ' beachtet „' + m + '“ noch nicht (' + b.entwurf + ')');
      else fehler.push(k + ': muss laut Tabelle von „' + m + '“ abhängen (' + (soll.quelle || '') + '), reagiert aber nie darauf. Voraussetzung vergessen?');
    }
    if (istAb && !sollAb) fehler.push(k + ': hängt von „' + m + '“ ab (' + beob[k][m] + ' Haushalte), steht aber nicht in der Tabelle. Rechtsgrundlage prüfen und Tabelle ergänzen.');
  }
}
for (const [key, v] of Object.entries(ausschlussVerstoss)) {
  const k = key.split(' ')[0], b = bekannt(k, v.regel.merkmal + '=' + v.regel.wert);
  const txt = key + ': Stufe „' + v.stufe + '“ in ' + v.anzahl + ' Haushalten, erlaubt ' + (v.regel.hoechstens ? 'höchstens „' + v.regel.hoechstens : 'mindestens „' + v.regel.mindestens) + '“ (' + v.regel.quelle + ')';
  if (b) meldungen.push('Bekannte Lücke: ' + txt + ' (' + b.entwurf + ')'); else fehler.push(txt);
}

meldungen.forEach((x) => console.log('  Hinweis: ' + x));
if (fehler.length) {
  console.error('Abhängigkeitstest: ' + fehler.length + ' Fehler');
  fehler.forEach((f) => console.error('  - ' + f));
  process.exit(1);
}
console.log('Abhängigkeitstest bestanden: ' + N + ' Haushalte × ' + Object.keys(MERKMALE).length + ' Angaben × ' + KARTEN.length + ' Karten' + (meldungen.length ? ' (' + meldungen.length + ' bekannte Lücken)' : ''));
