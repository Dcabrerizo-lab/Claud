// Großer Testsatz für „Brief prüfen → Foto“ ohne echte Daten (Auftrag Fotoerkennung, 07.12.2026).
// Erzeugt mit festem Zufalls-Seed erfundene Amtsbriefe (Jobcenter, Sozialamt, Wohngeld, Kinderzuschlag, Kindergeld, Pflegekasse,
// Rentenversicherung, Anhörung, Mitwirkung, Meldetermin, Mahnbescheid, Inkasso, Betriebskosten) mit Soll-Werten und liefert je Seite den
// Text so, wie Google ML Kit ihn auf dem Gerät liefert: einzelne Zeilen („Stücke“) mit vier Eckpunkten im Foto, in Blöcken geordnet.
// Nachgebildet sind: Tabellen mit Bezeichnung und Betrag in getrennten Spalten (rechtsbündig, Euro-Zeichen getrennt, Spalte „Gesamt“ und
// Personen), Infoblock mit Bezeichnung und Wert in Spalten, Schriften (Höhe, Breite, Zeilenabstand), Logo-Reste, Fußzeilen, mehrere
// Seiten, Schräglage, quer fotografiert (90°), Knick (Zeilen am rechten Rand höher oder tiefer), Grundlinie der Betragsspalte versetzt,
// Lesefehler (l/I/1, O/0, ü/ű, rn/m, Komma verloren), verlorene Stücke (Schatten).
// Nicht nachgebildet: vertauschte Ziffern (8 statt 3) – dagegen helfen nur Summenprüfungen und die Markierung „Bitte prüfen“.
// Alle Namen, Stellen, Nummern und Beträge sind erfunden („Musterstadt“, „Beispiel“, IBAN DE00 …); die Beträge folgen keiner echten Berechnung.
//
//  const G = require('./brief-generator.js')
//  G.erzeuge({ seed, anzahl })            -> [{ nr, typ, titel, soll, seiten: [{ aufnahme, stuecke: [{ t, p: [x0,y0, …, x3,y3] }] }] }]
//  G.pluginZeilen(stuecke)                -> Zeilen wie das Android-Plugin bis PR #267 (TextRecognitionPlugin.java, Lage nach Höhe)
//  G.auswerten(briefe, weg)               -> { briefe: [{ nr, typ, pruef }], summe } ; weg(stuecke) -> Text einer Seite
//  node tools/brief-generator.js [--seed N] [--anzahl N] [--bericht] [--svg <ordner>]
'use strict';
const fs = require('fs');
const path = require('path');
const BriefLesen = require('../erweiterungen/brief-lesen.js');

// ---------- Zufall (mulberry32, fester Seed) ----------
function zufall(seed) {
  let a = seed >>> 0;
  const r = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  r.wahl = (a1) => a1[Math.floor(r() * a1.length)];
  r.ja = (p) => r() < p;
  r.spanne = (lo, hi) => lo + r() * (hi - lo);
  return r;
}
const rund = (x) => Math.round(x * 100) / 100;
function eur(x) {
  const [g, c] = rund(x).toFixed(2).split('.');
  return g.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + c;
}
const de = (iso) => iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.' + iso.slice(0, 4);
const plusTage = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const deLang = (iso) => +iso.slice(8, 10) + '. ' + MONATE[+iso.slice(5, 7) - 1] + ' ' + iso.slice(0, 4);

// ---------- Seite: Zeilen aus Zellen (Seitenkoordinaten A4 bei 150 dpi: 1240 × 1754) ----------
const BREITE = 1240, HOEHE = 1754, LINKS = 150, RECHTS = 1090;
function neueSeite(stil) { return { stil, y: 110, zeilen: [] }; }
// zellen: [{ t, x, a: 'l'|'r', f (Schriftfaktor), spalte (Name für den Versatz der Grundlinie) }]
function zeile(s, zellen, f) {
  const h = s.stil.h * (f || 1);
  s.zeilen.push({ y: s.y + h / 2, h, zellen: zellen.filter((z) => z && z.t) });
  s.y += s.stil.pitch * (f || 1);
}
function leer(s, n) { s.y += s.stil.pitch * (n == null ? 1 : n); }
function absatz(s, text, x) {
  const x0 = x || LINKS, max = Math.floor((RECHTS - x0) / s.stil.cw);
  let z = '';
  for (const w of text.split(/\s+/)) {
    if ((z + ' ' + w).trim().length > max) { zeile(s, [{ t: z, x: x0 }]); z = w; } else z = (z + ' ' + w).trim();
  }
  if (z) zeile(s, [{ t: z, x: x0 }]);
}

// ---------- Foto: Verzerrung und Texterkennung (ML Kit) ----------
const AUFNAHMEN = ['gerade', 'gerade', 'gerade', 'gerade', 'schief', 'schief', 'schief', 'geknickt', 'geknickt', 'schatten', 'quer'];
function neuesFoto(r, aufnahme) {
  const grad = Math.PI / 180, vz = r.ja(0.5) ? 1 : -1;
  // kappa: Perspektive (Handy nicht parallel zum Blatt): Die Schräglage ändert sich von oben nach unten um kappa (Bogenmaß über die Blatthöhe).
  // Echte Fotos (Fototest 03.12.2026, M05 gerade): oben stehen Bezeichnung und Betrag auf einer Höhe, unten schon eine halbe Zeile versetzt.
  const f = { aufnahme, theta: 0, kappa: r.spanne(-1.2, 1.2) * grad, knick: null, versatz: 0.15, zitter: 0.04, rate: 0.01, verlust: 0, spalten: new Map() };
  if (aufnahme === 'gerade') f.theta = r.spanne(-0.6, 0.6) * grad;
  if (aufnahme === 'schief') { f.theta = vz * r.spanne(1.5, 4.5) * grad; f.kappa = r.spanne(-2.5, 2.5) * grad; f.versatz = 0.3; f.zitter = 0.06; f.rate = 0.02; }
  if (aufnahme === 'geknickt') { f.theta = r.spanne(-1.5, 1.5) * grad; f.knick = { x: r.spanne(450, 850), a: vz * r.spanne(0.3, 0.75) }; f.versatz = 0.3; f.rate = 0.02; }
  if (aufnahme === 'schatten') { f.theta = r.spanne(-1, 1) * grad; f.versatz = 0.2; f.rate = 0.05; f.verlust = 0.02; }
  if (aufnahme === 'quer') { f.theta = (vz * 90 + r.spanne(-1, 1)) * grad; }
  return f;
}
// Lesefehler in Wörtern (nicht in jedem Wort, Rate je Foto)
function stoereWort(w, r) {
  const ops = [
    (x) => x.replace(/^I/, 'l'), (x) => x.replace(/l/, 'I'), (x) => x.replace(/ü/, r.wahl(['ű', 'u', 'ü'])), (x) => x.replace(/ö/, r.wahl(['ô', 'o'])),
    (x) => x.replace(/ä/, r.wahl(['ā', 'a'])), (x) => x.replace(/m/, 'rn'), (x) => x.replace(/rn/, 'm'), (x) => x.replace(/i/, 'l'), (x) => x.replace(/e/, 'c'),
    (x) => x.replace(/f/, 'l'), (x) => (x.length > 5 ? x.slice(0, 3) + x.slice(4) : x)
  ];
  const n = r.wahl(ops)(w);
  return n === w ? r.wahl(ops)(w) : n;
}
function verlesen(t, r, rate) {
  let x = t.replace(/[A-Za-zÄÖÜäöüß]{3,}/g, (w) => (r() < rate ? stoereWort(w, r) : w));
  // Ziffern: O statt 0, l statt 1 (die App gleicht das aus), selten verlorenes Komma bei Beträgen (die App darf dann nichts Falsches lesen)
  x = x.replace(/\d[\d.]*,\d{2}/g, (z) => (r() < rate / 3 ? z.replace(',', '') : r() < rate ? z.replace(/0/, 'O').replace(/1(?=\d)/, 'l') : z));
  return x;
}
// Zeilen einer Seite → ML-Kit-Zeilen (Stücke) mit Eckpunkten im Foto
function mlkit(s, foto, r) {
  const st = s.stil, out = [];
  for (const z of s.zeilen) {
    // Zellen einer Zeile, die eng beieinander stehen (Wortabstand), liest ML Kit als eine Zeile
    const boxen = z.zellen.map((c) => {
      const w = c.t.length * st.cw * (c.f || 1), x1 = c.a === 'r' ? c.x - w : c.x;
      return { t: c.t, x1, x2: x1 + w, h: z.h * (c.f || 1), spalte: c.spalte || (c.a === 'r' ? 'r' + Math.round(c.x / 60) : 'l' + Math.round(c.x / 60)) };
    }).sort((a, b) => a.x1 - b.x1);
    const teile = [];
    for (const b of boxen) {
      const l = teile[teile.length - 1];
      if (l && b.x1 - l.x2 < 0.9 * z.h && !b.trenn) { l.t += ' ' + b.t; l.x2 = b.x2; } else teile.push(Object.assign({}, b));
    }
    for (const b of teile) {
      if (foto.verlust && r() < foto.verlust) continue;
      // Grundlinie je Spalte leicht versetzt (andere Schrift, Wölbung des Blatts): gleich für alle Zeilen dieser Spalte
      if (!foto.spalten.has(b.spalte)) foto.spalten.set(b.spalte, r.spanne(-foto.versatz, foto.versatz));
      const dy = foto.spalten.get(b.spalte) * b.h, hh = b.h * r.spanne(0.9, 1.1) / 2;
      const ecken = [[b.x1, z.y + dy - hh], [b.x2, z.y + dy - hh], [b.x2, z.y + dy + hh], [b.x1, z.y + dy + hh]];
      out.push({ t: verlesen(b.t, r, foto.rate), ecken, x1: b.x1, y: z.y });
    }
  }
  // Logo-Reste und Rauschen
  const rauschen = r.int(0, 3);
  for (let i = 0; i < rauschen; i++) {
    const x = r.wahl([LINKS - 60, 900, 1000]), y = r.wahl([60, 80, HOEHE - 60]), t = r.wahl(['ES', 'Feng', '▲▲', 'n', 'ww', 'Iı', '|', 'm']);
    out.push({ t, ecken: [[x, y - 10], [x + t.length * 14, y - 10], [x + t.length * 14, y + 10], [x, y + 10]], x1: x, y });
  }
  // Verzerrung: Knick (rechts vom Knick wandert die Zeile nach oben oder unten), Drehung um die Blattmitte, Zittern der Eckpunkte
  const cx = BREITE / 2, cy = HOEHE / 2;
  for (const p of out) {
    const h = Math.abs(p.ecken[3][1] - p.ecken[0][1]);
    p.p = [];
    for (const [x0, y0] of p.ecken) {
      const w = foto.theta + foto.kappa * (y0 - cy) / HOEHE, c = Math.cos(w), sn = Math.sin(w);
      let y = y0;
      if (foto.knick && x0 > foto.knick.x) y += foto.knick.a * st.h * (x0 - foto.knick.x) / (BREITE - foto.knick.x);
      const x = x0 + r.spanne(-1, 1) * foto.zitter * h; y += r.spanne(-1, 1) * foto.zitter * h;
      p.p.push(Math.round((cx + (x - cx) * c - (y - cy) * sn) * 10) / 10, Math.round((cy + (x - cx) * sn + (y - cy) * c) * 10) / 10);
    }
  }
  // Reihenfolge wie ML Kit: in Blöcken (linke Spalte, Mitte, rechte Spalte), darin von oben nach unten
  const block = (p) => (p.x1 < 500 ? 0 : p.x1 < 860 ? 1 : 2);
  out.sort((a, b) => block(a) - block(b) || a.y - b.y || a.x1 - b.x1);
  return out.map((p) => ({ t: p.t, p: p.p }));
}

// ---------- Nachbildung des Android-Plugins bis PR #267 (TextRecognitionPlugin.java, ergebnis()) ----------
function pluginZeilen(stuecke) {
  const pts = (s) => [[s.p[0], s.p[1]], [s.p[2], s.p[3]], [s.p[4], s.p[5]], [s.p[6], s.p[7]]];
  const winkel = [];
  for (const s of stuecke) {
    const p = pts(s), br = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), ho = Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1]);
    if (br < 4 * Math.max(1, ho)) continue;
    winkel.push(Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]));
  }
  winkel.sort((a, b) => a - b);
  let w = winkel.length ? winkel[Math.floor(winkel.length / 2)] : 0; if (Math.abs(w) > 30 * Math.PI / 180) w = 0;
  const cos = Math.cos(w), sin = Math.sin(w);
  const st = stuecke.map((s) => {
    const p = pts(s), lx = (p[0][0] + p[3][0]) / 2, ly = (p[0][1] + p[3][1]) / 2;
    const mx = (p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, my = (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4;
    return { t: s.t, x: lx * cos + ly * sin, y: my * cos - mx * sin, h: Math.max(1, Math.hypot(p[3][0] - p[0][0], p[3][1] - p[0][1])) };
  }).sort((a, b) => a.y - b.y);
  const reihen = [];
  for (const s of st) {
    const l = reihen[reihen.length - 1];
    if (l && Math.abs(s.y - l[0].y) <= Math.min(s.h, l[0].h) / 2) l.push(s); else reihen.push([s]);
  }
  return reihen.map((rh) => rh.sort((a, b) => a.x - b.x).map((s) => s.t).join(' '));
}

// ---------- Briefe ----------
const ORTE = ['Musterstadt', 'Beispielstadt', 'Probeheim', 'Testhausen', 'Musterdorf', 'Beispielfeld'];
const VORNAMEN = [['Herrn', 'Max'], ['Frau', 'Erika'], ['Herrn', 'Paul'], ['Frau', 'Lena'], ['Frau', 'Gisela'], ['Herrn', 'Herbert'], ['Frau', 'Mia'], ['Herrn', 'Jonas']];
const NACHNAMEN = ['Beispiel', 'Muster', 'Probe', 'Testmann', 'Exempel', 'Vorlage'];
function stilNeu(r) {
  const h = r.int(20, 28);
  return { h, cw: h * r.spanne(0.46, 0.56), pitch: h * r.spanne(1.45, 1.8), info: r.wahl(['spalten', 'spalten', 'doppelpunkt', 'ort']), eur: r.wahl(['EUR', '€', ' €', 'EUR']), eurGetrennt: r.ja(0.3), tab: r.wahl(['zwei', 'zwei', 'getrennt', 'kopf']) };
}
// Briefkopf: Stelle, Rücksendezeile, Anschrift links, Infoblock rechts (je nach Stil in Spalten, mit Doppelpunkt oder „Ort, Datum“)
function kopf(s, r, k) {
  const st = s.stil;
  zeile(s, [{ t: k.stelle, x: LINKS, f: 1.35 }], 1.35);
  for (const u of k.unter || []) zeile(s, [{ t: u, x: LINKS }]);
  leer(s, 0.6);
  zeile(s, [{ t: k.ruecksende, x: LINKS, f: 0.75 }], 0.8);
  const links = [k.anrede, k.name, k.strasse, k.plz + ' ' + k.ort];
  const info = k.info.slice();
  const rechts = [];
  for (const [b, w] of info) {
    if (st.info === 'spalten') rechts.push([{ t: b, x: 760, spalte: 'infoB' }, { t: w, x: 980, spalte: 'infoW' }]);
    else rechts.push([{ t: b + ': ' + w, x: 760, spalte: 'infoB' }]);
  }
  if (st.info === 'ort') rechts.push([{ t: k.ort0 + ', ' + de(k.datum), x: RECHTS, a: 'r', spalte: 'infoW' }]);
  else if (st.info === 'spalten') rechts.push([{ t: 'Datum', x: 760, spalte: 'infoB' }, { t: de(k.datum), x: 980, spalte: 'infoW' }]);
  else rechts.push([{ t: 'Datum: ' + de(k.datum), x: 760, spalte: 'infoB' }]);
  if (k.seiten) rechts.push([{ t: 'Seite 1 von ' + k.seiten, x: 760, spalte: 'infoB' }]);
  const n = Math.max(links.length + 1, rechts.length);
  for (let i = 0; i < n; i++) {
    const li = i - (n - links.length);
    zeile(s, [li >= 0 ? { t: links[li], x: LINKS } : null, ...(rechts[i] || [])]);
  }
  leer(s, 1);
}
function folgekopf(s, k, seite, seiten) {
  zeile(s, [{ t: k.kurz + ' · ' + k.nummer + ' · Bescheid vom ' + de(k.datum), x: LINKS, f: 0.8 }], 0.9);
  zeile(s, [{ t: 'Seite ' + seite + ' von ' + seiten, x: LINKS, f: 0.8 }], 0.9);
  leer(s, 0.8);
}
function fuss(s, r, stelle, ort) {
  s.y = Math.max(s.y + s.stil.pitch, HOEHE - 7 * s.stil.pitch * 0.8);
  zeile(s, [{ t: 'Dienstgebäude', x: LINKS, f: 0.75 }, { t: 'Öffnungszeiten', x: 520, f: 0.75 }, { t: 'Bankverbindung', x: 880, f: 0.75 }], 0.8);
  zeile(s, [{ t: stelle, x: LINKS, f: 0.75 }, { t: 'Mo-Fr 08:00-12:00 Uhr', x: 520, f: 0.75 }, { t: 'Musterbank ' + ort, x: 880, f: 0.75 }], 0.8);
  zeile(s, [{ t: 'Amtsweg ' + r.int(1, 30), x: LINKS, f: 0.75 }, { t: 'Telefon 0000 000000-0', x: 520, f: 0.75 }, { t: 'IBAN DE00 0000 0000 0000 0000 00', x: 880, f: 0.75 }], 0.8);
  zeile(s, [{ t: '99999 ' + ort, x: LINKS, f: 0.75 }, { t: 'www.' + ort.toLowerCase() + '.example', x: 520, f: 0.75 }, { t: 'BIC MUSTDEXXXXX', x: 880, f: 0.75 }], 0.8);
  zeile(s, [{ t: 'Fiktives Muster – Testdokument SoLo – alle Stellen, Namen, Nummern und Bankdaten sind erfunden', x: LINKS, f: 0.7 }], 0.8);
}
// Betragstabelle: Bezeichnung links, Betrag rechtsbündig (Stil: in einer Zelle mit Währung, Währung getrennt, Kopfzeile „Betrag in EUR“ ohne Währung)
function tabelle(s, r, kopfzeile, reihen) {
  const st = s.stil, xr = st.tab === 'getrennt' ? 980 : RECHTS;
  if (st.tab === 'kopf') zeile(s, [{ t: kopfzeile, x: LINKS, spalte: 'tabL' }, { t: 'Betrag in EUR', x: RECHTS, a: 'r', spalte: 'tabR' }]);
  else zeile(s, [{ t: kopfzeile, x: LINKS, spalte: 'tabL' }, { t: 'Betrag', x: xr, a: 'r', spalte: 'tabR' }]);
  for (const [b, w] of reihen) {
    if (w == null) { zeile(s, [{ t: b, x: LINKS, spalte: 'tabL' }]); continue; }
    const betrag = eur(w);
    if (st.tab === 'kopf') zeile(s, [{ t: b, x: LINKS, spalte: 'tabL' }, { t: betrag, x: RECHTS, a: 'r', spalte: 'tabR' }]);
    else if (st.tab === 'getrennt') zeile(s, [{ t: b, x: LINKS, spalte: 'tabL' }, { t: betrag, x: 980, a: 'r', spalte: 'tabR' }, { t: st.eur.trim(), x: 1000, spalte: 'tabE' }]);
    else zeile(s, [{ t: b, x: LINKS, spalte: 'tabL' }, { t: betrag + (st.eur === '€' ? '€' : ' ' + st.eur.trim()), x: RECHTS, a: 'r', spalte: 'tabR' }]);
  }
}
function belehrung(s, stelle, adr, wie) {
  zeile(s, [{ t: 'Rechtsbehelfsbelehrung', x: LINKS, f: 1.1 }], 1.1);
  absatz(s, `Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe ${wie || 'Widerspruch'} erhoben werden. Der ${wie || 'Widerspruch'} ist schriftlich oder zur Niederschrift bei der im Briefkopf genannten Stelle einzulegen: ${stelle}, ${adr}.`);
}
function gruss(s, r, stelle) {
  leer(s, 0.5); zeile(s, [{ t: 'Mit freundlichen Grüßen', x: LINKS }]); zeile(s, [{ t: 'Im Auftrag', x: LINKS }]); zeile(s, [{ t: r.wahl(NACHNAMEN) + 'mann', x: LINKS }]);
  if (r.ja(0.5)) zeile(s, [{ t: 'Dieses Schreiben wurde maschinell erstellt und ist ohne Unterschrift gültig.', x: LINKS }]);
}

function person(r) { const [anrede, vn] = r.wahl(VORNAMEN); const nn = r.wahl(NACHNAMEN); return { anrede, name: vn + ' ' + nn, nn, strasse: r.wahl(['Musterweg', 'Lindenallee', 'Am Beispielgraben', 'Probegasse']) + ' ' + r.int(1, 40) + r.wahl(['', '', 'a']), plz: '99999', ort: r.wahl(ORTE) }; }
const anredeSatz = (p) => (p.anrede === 'Frau' ? 'Sehr geehrte Frau ' : 'Sehr geehrter Herr ') + p.nn + ',';
function briefDatum(r) { return plusTage('2026-09-01', r.int(0, 90)); }
function stelleKopf(r, art, ort) {
  if (art === 'jc') return { stelle: 'Jobcenter ' + ort, unter: ['Grundsicherung für Arbeitsuchende'], soll: 'Jobcenter ' + ort, kurz: 'Jobcenter ' + ort, adr: 'Amtsweg 1, 99999 ' + ort };
  if (art === 'sa') return r.ja(0.5) ? { stelle: 'Stadt ' + ort, unter: ['Amt für Soziales', 'Grundsicherung im Alter und bei Erwerbsminderung'], soll: 'Stadt ' + ort, kurz: 'Stadt ' + ort + ' Amt für Soziales', adr: 'Rathausplatz 2, 99999 ' + ort }
    : { stelle: 'Landratsamt ' + ort, unter: ['Sozialamt'], soll: 'Landratsamt ' + ort, kurz: 'Landratsamt ' + ort + ' Sozialamt', adr: 'Kreisweg 3, 99999 ' + ort };
  if (art === 'wg') return { stelle: 'Stadt ' + ort, unter: ['Amt für Wohnen', 'Wohngeldstelle'], soll: 'Stadt ' + ort, kurz: 'Stadt ' + ort + ' Wohngeldstelle', adr: 'Rathausplatz 2, 99999 ' + ort };
  if (art === 'fk') return { stelle: 'Familienkasse ' + ort, unter: [], soll: 'Familienkasse ' + ort, kurz: 'Familienkasse ' + ort, adr: 'Postfach 00 00, 99999 ' + ort };
  if (art === 'pk') return { stelle: 'Muster-Pflegekasse', unter: ['bei der Muster-Krankenkasse'], soll: 'Muster-Pflegekasse', kurz: 'Muster-Pflegekasse', adr: 'Kassenweg 5, 99999 ' + ort };
  if (art === 'vm') return { stelle: 'Hausverwaltung ' + r.wahl(['Muster GmbH', 'Beispiel & Partner', 'Probe Immobilien']), unter: ['im Auftrag Ihres Vermieters'], kurz: 'Hausverwaltung', adr: 'Verwalterweg 8, 99999 ' + ort };
  return null;
}
const bgNr = (r) => '99999//' + String(r.int(1, 99999)).padStart(7, '0');

// Jeder Typ: (r) -> { titel, soll, seiten: [Seite …] }
const TYPEN = {
  jc(r, st) {
    const ort = r.wahl(ORTE), p = person(r), d = briefDatum(r), k = stelleKopf(r, 'jc', ort), bg = bgNr(r);
    const form = r.wahl(['allein', 'paar', 'paarKind', 'aeKind']);
    const kinder = form === 'paarKind' || form === 'aeKind' ? 1 : 0;
    const kindRb = r.wahl([357, 390, 471]);
    const pers = form === 'allein' ? [563] : form === 'paar' ? [506, 506] : form === 'paarKind' ? [506, 506, kindRb] : [563, kindRb];
    const regel = pers.reduce((a, b) => a + b, 0);
    const ae = form === 'aeKind' ? 67.56 : 0;
    const gm = r.int(280, 720) + (r.ja(0.3) ? r.int(1, 99) / 100 : 0), nk = r.int(60, 190), heiz = r.int(45, 150) + (r.ja(0.4) ? r.int(1, 99) / 100 : 0);
    const kdu = rund(gm + nk + heiz), ges = rund(regel + ae + kdu);
    const erwerb = r.ja(0.5) ? r.int(100, 650) + r.int(0, 99) / 100 : 0, kg = kinder ? 259 : 0, ein = rund(erwerb + kg);
    const zahl = rund(ges - ein);
    const seiten = [], s1 = neueSeite(st);
    kopf(s1, r, { stelle: k.stelle, unter: k.unter, ruecksende: k.stelle + ' · Amtsweg 1 · 99999 ' + ort, ...p, ort0: ort, datum: d, seiten: 2, info: [['Mein Zeichen', '412-BG ' + r.int(10000, 99999)], ['BG-Nummer', bg]] });
    zeile(s1, [{ t: 'Bescheid über die Bewilligung von Leistungen zur Sicherung des Lebensunterhalts nach dem', x: LINKS }]);
    zeile(s1, [{ t: 'Zweiten Buch Sozialgesetzbuch (SGB II) – Grundsicherungsgeld', x: LINKS }]);
    leer(s1, 0.5); zeile(s1, [{ t: anredeSatz(p), x: LINKS }]);
    const von = plusTage(d, 30 - +d.slice(8, 10) + 1);
    absatz(s1, `auf Ihren Antrag bewillige ich Ihnen und den mit Ihnen in der Bedarfsgemeinschaft lebenden Personen Leistungen für die Zeit vom ${de(von)} bis ${de(plusTage(von, 364))} in folgender Höhe:`);
    zeile(s1, [{ t: 'Zeitraum', x: LINKS, spalte: 'tabL' }, { t: 'monatlicher Gesamtbetrag', x: 700, spalte: 'tabM' }]);
    zeile(s1, [{ t: de(von) + ' bis ' + de(plusTage(von, 364)), x: LINKS, spalte: 'tabL' }, { t: eur(zahl) + ' EUR', x: 700, spalte: 'tabM' }]);
    absatz(s1, 'Die Berechnung entnehmen Sie bitte dem beigefügten Berechnungsbogen.');
    belehrung(s1, k.stelle, k.adr); gruss(s1, r); fuss(s1, r, k.stelle, ort); seiten.push(s1);
    const s2 = neueSeite(st);
    folgekopf(s2, { kurz: k.kurz, nummer: 'BG-Nummer ' + bg, datum: d }, 2, 2);
    zeile(s2, [{ t: 'Berechnungsbogen für die Bedarfsgemeinschaft', x: LINKS, f: 1.15 }], 1.15);
    const reihen = [['Regelbedarf', regel, pers]];
    if (ae) reihen.push(['Mehrbedarf für Alleinerziehende', ae, pers.map((x, i) => (i === 0 ? ae : 0))]);
    const teil = (x) => { const n = pers.length, b = Math.floor(x * 100 / n) / 100, a = pers.map(() => b); a[0] = rund(x - b * (n - 1)); return a; };
    reihen.push(['Grundmiete', gm, teil(gm)], ['Nebenkosten', nk, teil(nk)], ['Heizkosten', heiz, teil(heiz)], ['Kosten der Unterkunft und Heizung', kdu, teil(kdu)]);
    reihen.push(['Gesamtbedarf', ges, null]);
    if (erwerb) reihen.push(['Einkommen aus Erwerbstätigkeit (bereinigt)', erwerb, null]);
    if (kg) reihen.push(['Kindergeld', kg, null]);
    reihen.push(['zu berücksichtigendes Gesamteinkommen', ein, null], [r.wahl(['Zahlbetrag monatlich', 'Leistungsanspruch', 'Zahlbetrag']), zahl, null]);
    if (pers.length > 1 && r.ja(0.5)) {
      // Spalten Gesamt und je Person (Gesamt vorn, wie der Berechnungsbogen der BA)
      const xs = [700, 840, 980, 1120].slice(0, pers.length + 1);
      zeile(s2, [{ t: 'Beträge in EUR', x: LINKS, spalte: 'tabL' }, { t: 'Gesamt', x: xs[0], a: 'r', spalte: 'g0' }, ...pers.map((_, i) => ({ t: 'Person ' + (i + 1), x: xs[i + 1], a: 'r', spalte: 'g' + (i + 1) }))]);
      for (const [b, w, je] of reihen) {
        const v = je || teil(w);
        zeile(s2, [{ t: b, x: LINKS, spalte: 'tabL' }, { t: eur(w), x: xs[0], a: 'r', spalte: 'g0' }, ...v.map((x, i) => ({ t: eur(x), x: xs[i + 1], a: 'r', spalte: 'g' + (i + 1) }))]);
      }
    } else tabelle(s2, r, 'Bedarfe und Einkommen', reihen.map(([b, w]) => [b, w]));
    gruss(s2, r); fuss(s2, r, k.stelle, ort); seiten.push(s2);
    const felder = { 'bs-b-regel': regel, 'bs-b-kdu': kdu, 'bs-b-eink': rund(ein - kg), 'bs-b-zahl': zahl, 'bs-heiz': heiz, 'bs-miete': rund(gm + nk), 'bs-bg': bg, 'bs-jc': k.soll };
    if (ae) felder['bs-b-ae'] = ae;
    if (kg) felder['bs-b-kg'] = kg;
    return { titel: 'Jobcenter – Bewilligung (' + form + ')', soll: { art: 'jc', vorschlag: { absender: 'jc', art: 'bescheid' }, datum: d, felder }, seiten };
  },
  sa(r, st) {
    const ort = r.wahl(ORTE), p = person(r), d = briefDatum(r), k = stelleKopf(r, 'sa', ort), az = '50.3-GS-' + r.int(1000, 9999);
    const regel = 563, gm = r.int(250, 520), nk = r.int(50, 140), heiz = r.int(40, 120) + (r.ja(0.5) ? r.int(1, 99) / 100 : 0);
    const kdu = rund(gm + nk + heiz), ges = rund(regel + kdu), rente = rund(r.int(250, Math.floor(ges) - 60) + r.int(0, 99) / 100), zahl = rund(ges - rente);
    const s1 = neueSeite(st);
    kopf(s1, r, { stelle: k.stelle, unter: k.unter, ruecksende: k.kurz + ' · ' + k.adr, ...p, ort0: ort, datum: d, seiten: 1, info: [['Aktenzeichen', az], ['Sachbearbeitung', 'Frau Beispielfrau']] });
    zeile(s1, [{ t: 'Bescheid über Grundsicherung im Alter und bei Erwerbsminderung nach dem Zwölften Buch', x: LINKS }]);
    zeile(s1, [{ t: 'Sozialgesetzbuch (SGB XII)', x: LINKS }]);
    leer(s1, 0.4); zeile(s1, [{ t: anredeSatz(p), x: LINKS }]);
    absatz(s1, 'auf Ihren Antrag erhalten Sie Leistungen der Grundsicherung im Alter und bei Erwerbsminderung. Die Leistung wird für zwölf Monate bewilligt.');
    zeile(s1, [{ t: 'Berechnung des monatlichen Anspruchs', x: LINKS, f: 1.1 }], 1.1);
    const ein = r.wahl(['Einzusetzendes Einkommen', 'anzurechnendes Einkommen', 'Einkommen insgesamt']);
    tabelle(s1, r, 'Bedarf', [['Regelsatz (Regelbedarfsstufe 1)', regel], ['Grundmiete', gm], ['Nebenkosten', nk], ['Heizkosten', heiz], ['Kosten der Unterkunft und Heizung', kdu], ['Gesamtbedarf', ges], ['Altersrente (Zahlbetrag)', rente], [ein, rente], ['Zahlbetrag', zahl]]);
    absatz(s1, 'Der Betrag wird monatlich im Voraus auf Ihr Konto überwiesen.');
    belehrung(s1, k.kurz, k.adr); gruss(s1, r); fuss(s1, r, k.kurz, ort);
    return { titel: 'Sozialamt – Grundsicherung im Alter', soll: { art: 'sa', vorschlag: { absender: 'sa', art: 'bescheid' }, datum: d, felder: { 'ga-b-regel': regel, 'ga-b-kdu': kdu, 'ga-b-eink': rente, 'ga-b-zahl': zahl, 'ga-heiz': heiz, 'ga-miete': rund(gm + nk), 'ga-az': az, 'ga-stelle': k.soll } }, seiten: [s1] };
  },
  wg(r, st) {
    const ort = r.wahl(ORTE), p = person(r), d = briefDatum(r), k = stelleKopf(r, 'wg', ort), az = '50.2-WG-2026/' + String(r.int(1, 99999)).padStart(5, '0');
    const n = r.int(1, 5), kalt = r.int(380, 950), hb = r.int(450, 900), komp = rund(n * 1.4 * 10 + n * 0.4 * 10);
    const miete = rund(Math.min(kalt, hb) + komp), monat = rund(r.int(700, 2600) + r.int(0, 99) / 100), jahr = rund(monat * 12), wg = r.int(30, 460);
    const s1 = neueSeite(st);
    kopf(s1, r, { stelle: k.stelle, unter: k.unter, ruecksende: k.kurz + ' · ' + k.adr, ...p, ort0: ort, datum: d, seiten: 1, info: [['Aktenzeichen', az], ['Zimmer', '1.' + r.int(10, 40)]] });
    zeile(s1, [{ t: 'Wohngeldbescheid', x: LINKS, f: 1.2 }], 1.2);
    leer(s1, 0.4); zeile(s1, [{ t: anredeSatz(p), x: LINKS }]);
    absatz(s1, `aufgrund Ihres Antrags wird Ihnen nach dem Wohngeldgesetz (WoGG) Wohngeld in Höhe von ${eur(wg)} EUR monatlich bewilligt.`);
    zeile(s1, [{ t: 'Grundlagen der Berechnung', x: LINKS, f: 1.1 }], 1.1);
    const reihen = [['Bruttokaltmiete laut Mietbescheinigung', kalt], ['Höchstbetrag nach § 12 WoGG', hb], ['Heizkosten- und Klimakomponente', komp], ['Zu berücksichtigende Miete', miete], ['Jahreseinkommen des Haushalts', jahr], ['Monatliches Gesamteinkommen', monat]];
    zeile(s1, [{ t: 'Zahl der zu berücksichtigenden Haushaltsmitglieder', x: LINKS, spalte: 'tabL' }, { t: String(n), x: RECHTS, a: 'r', spalte: 'tabR' }]);
    tabelle(s1, r, 'Grundlage', reihen);
    belehrung(s1, k.kurz, k.adr); gruss(s1, r); fuss(s1, r, k.kurz, ort);
    return { titel: 'Wohngeldbescheid', soll: { art: 'wg', vorschlag: { absender: 'wg', art: 'bescheid' }, datum: d, felder: { 'wg-b-wg': wg, 'wg-b-miete': miete, 'wg-b-eink': monat, 'wg-kalt': kalt, 'wg-n': n, 'wg-az': az, 'wg-stelle': k.soll } }, seiten: [s1] };
  },
  fk(r, st) {
    const ort = r.wahl(ORTE), p = person(r), d = briefDatum(r), k = stelleKopf(r, 'fk', ort), kgnr = '999FK' + r.int(100000, 999999);
    const eltern = r.ja(0.6) ? 1012 : 563, anteil = r.int(300, 700), bedarf = eltern + anteil, eink = rund(r.int(900, 2600) + r.int(0, 99) / 100), wohn = r.int(anteil + 100, anteil + 500);
    const kinder = r.int(1, 3), je = r.int(20, 297), kiz = je * kinder;
    const s1 = neueSeite(st);
    kopf(s1, r, { stelle: k.stelle, unter: k.unter, ruecksende: k.stelle + ' · ' + k.adr, ...p, ort0: ort, datum: d, seiten: 2, info: [['Kindergeldnummer', kgnr], ['Ansprechpartner', 'Service-Team ' + r.int(1, 9)]] });
    zeile(s1, [{ t: 'Bescheid über Kinderzuschlag nach § 6a Bundeskindergeldgesetz (BKGG)', x: LINKS }]);
    leer(s1, 0.4); zeile(s1, [{ t: anredeSatz(p), x: LINKS }]);
    absatz(s1, 'auf Ihren Antrag wird Ihnen Kinderzuschlag bewilligt. Der Bewilligungszeitraum beträgt sechs Monate.');
    absatz(s1, 'Mit dem Kinderzuschlag haben Ihre Kinder auch Anspruch auf Leistungen für Bildung und Teilhabe.');
    belehrung(s1, k.stelle, k.adr); gruss(s1, r); fuss(s1, r, k.stelle, ort);
    const s2 = neueSeite(st);
    folgekopf(s2, { kurz: k.stelle, nummer: 'Kindergeldnummer ' + kgnr, datum: d }, 2, 2);
    zeile(s2, [{ t: 'Anlage: Berechnung des Kinderzuschlags', x: LINKS, f: 1.1 }], 1.1);
    tabelle(s2, r, 'Berechnung', [['Regelbedarfe der Eltern', eltern], ['Anteil der Eltern an den Wohnkosten', anteil], ['Gesamtbedarf der Eltern', bedarf], ['Einkommen der Eltern (bereinigt)', eink], ['Wohnkosten insgesamt', wohn], ['Gesamtbetrag Kinderzuschlag', kiz]]);
    fuss(s2, r, k.stelle, ort);
    return { titel: 'Familienkasse – Kinderzuschlag', soll: { art: 'fk', vorschlag: { absender: 'fk', art: 'bescheid' }, datum: d, felder: { 'kz-b-bedarf': bedarf, 'kz-b-eink': eink, 'kz-b-kiz': kiz, 'kz-wohn': wohn, 'kz-kgnr': kgnr } }, seiten: [s1, s2] };
  },
  kg(r, st) {
    const ort = r.wahl(ORTE), p = person(r), d = briefDatum(r), k = stelleKopf(r, 'fk', ort), kgnr = '999FK' + r.int(100000, 999999);
    const s1 = neueSeite(st);
    kopf(s1, r, { stelle: k.stelle, unter: [], ruecksende: k.stelle + ' · ' + k.adr, ...p, ort0: ort, datum: d, seiten: 1, info: [['Kindergeldnummer', kgnr]] });
    zeile(s1, [{ t: 'Bescheid über die Aufhebung der Festsetzung des Kindergeldes', x: LINKS }]);
    leer(s1, 0.4); zeile(s1, [{ t: anredeSatz(p), x: LINKS }]);
    absatz(s1, `die Festsetzung des Kindergeldes für Ihr Kind wird ab ${MONATE[r.int(0, 11)]} 2026 nach § 70 Abs. 2 Einkommensteuergesetz (EStG) aufgehoben, weil die Ausbildung beendet ist.`);
    zeile(s1, [{ t: 'Rechtsbehelfsbelehrung', x: LINKS, f: 1.1 }], 1.1);
    absatz(s1, `Gegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Einspruch eingelegt werden. Der Einspruch ist bei der ${k.stelle} schriftlich einzureichen.`);
    gruss(s1, r); fuss(s1, r, k.stelle, ort);
    return { titel: 'Familienkasse – Kindergeld Aufhebung', soll: { art: 'kg', vorschlag: { absender: 'fk', art: 'kg' }, datum: d, felder: {} }, seiten: [s1] };
  },
  pk(r, st) {
    const ort = r.wahl(ORTE), p = person(r), d = briefDatum(r), k = stelleKopf(r, 'pk', ort), vnr = r.wahl(['X', 'A', 'M']) + r.int(100000000, 999999999);
    const s1 = neueSeite(st);
    kopf(s1, r, { stelle: k.stelle, unter: k.unter, ruecksende: k.stelle + ' · ' + k.adr, ...p, ort0: ort, datum: d, seiten: 1, info: [['Versichertennummer', vnr], ['Ansprechpartnerin', 'Frau Muster']] });
    zeile(s1, [{ t: 'Bescheid über Ihren Antrag auf Leistungen der Pflegeversicherung', x: LINKS }]);
    leer(s1, 0.4); zeile(s1, [{ t: anredeSatz(p), x: LINKS }]);
    const pg = r.int(1, 4);
    absatz(s1, `der Medizinische Dienst hat Sie in Ihrer Wohnung begutachtet. Nach dem Ergebnis der Begutachtung liegt bei Ihnen Pflegegrad ${pg} vor (§ 15 SGB XI).`);
    absatz(s1, 'Das Gutachten liegt diesem Bescheid bei.');
    belehrung(s1, k.stelle, k.adr); gruss(s1, r); fuss(s1, r, k.stelle, ort);
    return { titel: 'Pflegekasse – Bescheid Pflegegrad', soll: { art: 'pk', vorschlag: { absender: 'pk', art: 'pflege' }, datum: d, felder: { 'pf-vnr': vnr, 'pf-kasse': k.soll } }, seiten: [s1] };
  },
  drv(r, st) {
    const ort = r.wahl(ORTE), p = person(r), d = briefDatum(r), stelle = 'Deutsche Muster-Rentenversicherung';
    const s1 = neueSeite(st);
    kopf(s1, r, { stelle, unter: ['Regionalträger Musterland'], ruecksende: stelle + ' · 99999 ' + ort, ...p, ort0: ort, datum: d, seiten: 1, info: [['Versicherungsnummer', '99 ' + r.int(100000, 999999) + ' B 999']] });
    zeile(s1, [{ t: 'Rentenbescheid', x: LINKS, f: 1.2 }], 1.2); zeile(s1, [{ t: 'Regelaltersrente', x: LINKS }]);
    leer(s1, 0.4); zeile(s1, [{ t: anredeSatz(p), x: LINKS }]);
    const br = rund(r.int(700, 1900) + r.int(0, 99) / 100), kv = rund(br * 0.1235);
    absatz(s1, 'auf Ihren Antrag erhalten Sie von uns Regelaltersrente. Sie wird laufend am Ende eines jeden Monats gezahlt.');
    tabelle(s1, r, 'Rente', [['Rente brutto', br], ['Beitragsanteil Kranken-/Pflegeversicherung', kv], ['Zahlbetrag', rund(br - kv)]]);
    belehrung(s1, stelle, '99999 ' + ort); gruss(s1, r); fuss(s1, r, stelle, ort);
    return { titel: 'Rentenversicherung – Rentenbescheid', soll: { art: null, vorschlag: { absender: 'an', art: 'bescheid' }, datum: d, felder: {} }, seiten: [s1] };
  },
  anh(r, st) {
    const art = r.wahl(['jc', 'jc', 'sa']), ort = r.wahl(ORTE), p = person(r), d = briefDatum(r), k = stelleKopf(r, art, ort), frist = plusTage(d, r.int(14, 21));
    const s1 = neueSeite(st);
    kopf(s1, r, { stelle: k.stelle, unter: k.unter, ruecksende: k.kurz + ' · ' + k.adr, ...p, ort0: ort, datum: d, seiten: 1, info: art === 'jc' ? [['BG-Nummer', bgNr(r)]] : [['Aktenzeichen', '50.3-GS-' + r.int(1000, 9999)]] });
    zeile(s1, [{ t: 'Anhörung nach § 24 Zehntes Buch Sozialgesetzbuch (SGB X)', x: LINKS }]);
    leer(s1, 0.4); zeile(s1, [{ t: anredeSatz(p), x: LINKS }]);
    const m = r.int(1, 3), g = r.int(600, 1100), z0 = r.int(300, 590);
    absatz(s1, `nach meinen Erkenntnissen haben Sie Leistungen in Höhe von ${eur((g - z0) * m)} Euro zu Unrecht bezogen. Sie haben eine Beschäftigung aufgenommen und dies nicht mitgeteilt.`);
    zeile(s1, [{ t: 'Monat', x: LINKS }, { t: 'gezahlt', x: 600 }, { t: 'zustehend', x: 760 }, { t: 'Überzahlung', x: 930 }]);
    for (let i = 0; i < m; i++) zeile(s1, [{ t: MONATE[7 + i] + ' 2026', x: LINKS }, { t: eur(g), x: 700, a: 'r' }, { t: eur(z0), x: 860, a: 'r' }, { t: eur(g - z0), x: 1060, a: 'r' }]);
    absatz(s1, 'Es ist beabsichtigt, die Entscheidung über die Bewilligung für diesen Zeitraum teilweise aufzuheben und den Betrag von Ihnen zurückzufordern.');
    absatz(s1, r.ja(0.5) ? `Bevor ich entscheide, erhalten Sie Gelegenheit, sich bis zum ${de(frist)} zu den für die Entscheidung erheblichen Tatsachen zu äußern.` : `Sie können sich bis zum ${deLang(frist)} schriftlich zu dem Sachverhalt äußern.`);
    absatz(s1, 'Äußern Sie sich nicht, entscheide ich nach Aktenlage.');
    gruss(s1, r); fuss(s1, r, k.kurz, ort);
    return { titel: 'Anhörung', soll: { art: 'anh', vorschlag: { absender: art, art: 'anh' }, datum: d, frist: { ende: frist }, felder: {} }, seiten: [s1] };
  },
  mit(r, st) {
    const art = r.wahl(['jc', 'jc', 'wg']), ort = r.wahl(ORTE), p = person(r), d = briefDatum(r), k = stelleKopf(r, art, ort), frist = plusTage(d, r.int(10, 21));
    const s1 = neueSeite(st);
    kopf(s1, r, { stelle: k.stelle, unter: k.unter, ruecksende: k.kurz + ' · ' + k.adr, ...p, ort0: ort, datum: d, seiten: 1, info: art === 'jc' ? [['BG-Nummer', bgNr(r)]] : [['Aktenzeichen', '50.2-WG-2026/' + r.int(10000, 99999)]] });
    zeile(s1, [{ t: 'Aufforderung zur Mitwirkung', x: LINKS, f: 1.1 }], 1.1);
    leer(s1, 0.4); zeile(s1, [{ t: anredeSatz(p), x: LINKS }]);
    absatz(s1, 'für die Bearbeitung Ihres Antrags benötige ich noch folgende Unterlagen:');
    for (const u of ['Kontoauszüge der letzten drei Monate', 'Nachweis über das Einkommen', 'aktuelle Mietbescheinigung'].slice(0, r.int(1, 3))) zeile(s1, [{ t: '• ' + u, x: LINKS + 30 }]);
    absatz(s1, r.ja(0.5) ? `Bitte reichen Sie die Unterlagen bis zum ${de(frist)} ein (§§ 60, 66 SGB I).` : `Bitte reichen Sie die Unterlagen bis zum ${deLang(frist)} ein. Rechtsgrundlage: §§ 60, 66 SGB I.`);
    absatz(s1, 'Wenn Sie die Unterlagen nicht einreichen, kann die Leistung ganz oder teilweise versagt werden.');
    gruss(s1, r); fuss(s1, r, k.kurz, ort);
    return { titel: 'Aufforderung zur Mitwirkung', soll: { art: 'mit', vorschlag: { absender: art, art: 'mit' }, datum: d, frist: { ende: frist }, felder: {} }, seiten: [s1] };
  },
  termin(r, st) {
    const ort = r.wahl(ORTE), p = person(r), d = briefDatum(r), k = stelleKopf(r, 'jc', ort), tag = plusTage(d, r.int(7, 16)), uhr = r.wahl(['08:30', '09:30', '10:15', '13:00']);
    const s1 = neueSeite(st);
    kopf(s1, r, { stelle: k.stelle, unter: k.unter, ruecksende: k.kurz + ' · ' + k.adr, ...p, ort0: ort, datum: d, seiten: 1, info: [['BG-Nummer', bgNr(r)]] });
    zeile(s1, [{ t: 'Einladung', x: LINKS, f: 1.2 }], 1.2);
    leer(s1, 0.4); zeile(s1, [{ t: anredeSatz(p), x: LINKS }]);
    absatz(s1, `bitte kommen Sie am ${de(tag)} um ${uhr} Uhr in das ${k.stelle}, Zimmer ${r.int(100, 400)}. Ich möchte mit Ihnen über Ihre berufliche Situation sprechen.`);
    absatz(s1, 'Rechtsgrundlage: § 59 SGB II in Verbindung mit § 309 SGB III. Bringen Sie bitte diese Einladung und Ihren Ausweis mit.');
    gruss(s1, r); fuss(s1, r, k.kurz, ort);
    return { titel: 'Einladung zum Meldetermin', soll: { art: 'termin', vorschlag: { absender: 'jc', art: 'termin' }, datum: d, frist: { ende: tag }, felder: {} }, seiten: [s1] };
  },
  mb(r, st) {
    const ort = r.wahl(ORTE), p = person(r), d = briefDatum(r), gn = '26-' + r.int(1000000, 9999999) + '-0-' + r.int(1, 9), hf = rund(r.int(80, 2400) + r.int(0, 99) / 100);
    const s1 = neueSeite(st);
    kopf(s1, r, { stelle: 'Amtsgericht ' + ort, unter: ['– Zentrales Mahngericht –'], ruecksende: 'Amtsgericht ' + ort + ' · Justizweg 3 · 99999 ' + ort, ...p, ort0: ort, datum: d, seiten: 1, info: [['Geschäftsnummer', gn]] });
    zeile(s1, [{ t: 'Mahnbescheid', x: LINKS, f: 1.3 }], 1.3);
    zeile(s1, [{ t: 'Antragsteller: ' + r.wahl(['Versandhaus Beispiel GmbH', 'Energieversorgung Muster GmbH', 'Probe Telekom AG']), x: LINKS }]);
    zeile(s1, [{ t: 'Antragsgegner: ' + p.name + ', ' + p.strasse + ', 99999 ' + p.ort, x: LINKS }]);
    tabelle(s1, r, 'Bezeichnung des Anspruchs', [['Hauptforderung', hf], ['Mahnkosten des Antragstellers', 5], ['Gerichtskosten', 36]]);
    absatz(s1, 'Der Antragsteller macht gegen Sie den vorstehend bezeichneten Anspruch geltend. Das Gericht hat nicht geprüft, ob dem Antragsteller der Anspruch zusteht.');
    absatz(s1, 'Es fordert Sie hiermit auf, innerhalb von zwei Wochen seit der Zustellung dieses Bescheids die Beträge zu begleichen oder dem Gericht mitzuteilen, ob Sie dem Anspruch widersprechen. Ohne Widerspruch kann ein Vollstreckungsbescheid erlassen werden (§§ 688, 692 ZPO).');
    fuss(s1, r, 'Amtsgericht ' + ort, ort);
    return { titel: 'Mahnbescheid', soll: { art: null, vorschlag: { absender: 'an', art: 'mb' }, datum: d, felder: {} }, seiten: [s1] };
  },
  inkasso(r, st) {
    const ort = r.wahl(ORTE), p = person(r), d = briefDatum(r), az = '2026-' + r.int(100000, 999999), hf = rund(r.int(40, 900) + r.int(0, 99) / 100), frist = plusTage(d, 14);
    const s1 = neueSeite(st), stelle = r.wahl(['Muster-Inkasso GmbH', 'Beispiel Forderungsmanagement Inkasso GmbH']);
    kopf(s1, r, { stelle, unter: ['Forderungsmanagement'], ruecksende: stelle + ' · Postfach 00 00 · 99999 ' + ort, ...p, ort0: ort, datum: d, seiten: 1, info: [['Aktenzeichen', az]] });
    zeile(s1, [{ t: 'Forderung der Versandhaus Beispiel GmbH – Zahlungsaufforderung', x: LINKS }]);
    leer(s1, 0.4); zeile(s1, [{ t: anredeSatz(p), x: LINKS }]);
    absatz(s1, 'unsere Auftraggeberin hat uns mit dem Einzug der folgenden Forderung beauftragt.');
    const mk = 2.5, zi = rund(r.int(1, 15) + r.int(0, 99) / 100), iv = 30.9;
    tabelle(s1, r, 'Forderungsaufstellung', [['Hauptforderung', hf], ['Mahnkosten der Auftraggeberin', mk], ['Verzugszinsen', zi], ['Inkassovergütung', iv], ['Gesamtforderung', rund(hf + mk + zi + iv)]]);
    absatz(s1, `Bitte überweisen Sie den Gesamtbetrag bis zum ${de(frist)} auf das unten genannte Konto. Sollte die Zahlung ausbleiben, werden wir einen gerichtlichen Mahnbescheid beantragen.`);
    gruss(s1, r); fuss(s1, r, stelle, ort);
    return { titel: 'Inkasso-Mahnung', soll: { art: null, vorschlag: { absender: 'an', art: 'inkasso' }, datum: d, felder: {} }, seiten: [s1] };
  },
  vm(r, st) {
    const ort = r.wahl(ORTE), p = person(r), d = briefDatum(r), k = stelleKopf(r, 'vm', ort);
    const gf = r.wahl([320, 480, 600, 750, 900]), wf = r.int(38, 95), jahr = r.wahl([2024, 2025]);
    const alle = [['Grundsteuer', 900, 1800], ['Müllabfuhr', 600, 1400], ['Hausmeister', 1500, 3200], ['Gebäudeversicherung', 800, 1600], ['Allgemeinstrom', 200, 600], ['Wasser und Abwasser', 1500, 3200], ['Hausreinigung', 700, 1500]];
    const posten = alle.filter(() => r.ja(0.75)).map(([b, lo, hi]) => { const g = r.int(lo, hi); return [b, g, rund(g * wf / gf)]; });
    if (!posten.length) posten.push(['Grundsteuer', 1240, rund(1240 * wf / gf)]);
    const heiz = rund(r.int(400, 1300) + r.int(0, 99) / 100), summe = rund(posten.reduce((a, x) => a + x[2], 0) + heiz), m = r.int(100, 260), voraus = m * 12, diff = rund(summe - voraus);
    const s1 = neueSeite(st);
    kopf(s1, r, { stelle: k.stelle, unter: k.unter, ruecksende: k.stelle + ' · ' + k.adr, ...p, ort0: ort, datum: d, seiten: 1, info: [['Mieter-Nr.', '00' + r.int(10, 99) + '-0' + r.int(1, 9)], ['Objekt', p.strasse]] });
    zeile(s1, [{ t: 'Betriebskostenabrechnung ' + jahr, x: LINKS, f: 1.2 }], 1.2);
    leer(s1, 0.3); zeile(s1, [{ t: anredeSatz(p), x: LINKS }]);
    absatz(s1, 'im Auftrag Ihres Vermieters erhalten Sie die Abrechnung der Betriebskosten für Ihre Wohnung.');
    zeile(s1, [{ t: `Abrechnungszeitraum: 01.01.${jahr} bis 31.12.${jahr}`, x: LINKS }]);
    zeile(s1, [{ t: `Gesamtwohnfläche: ${eur(gf)} m²`, x: LINKS }]);
    zeile(s1, [{ t: `Ihre Wohnfläche: ${eur(wf)} m²`, x: LINKS }]);
    const e = st.eur === '€' ? '€' : ' €';
    zeile(s1, [{ t: 'Kostenart', x: LINKS, spalte: 'tabL' }, { t: 'Umlageschlüssel', x: 520, spalte: 'tabU' }, { t: 'Gesamtkosten', x: 900, a: 'r', spalte: 'tabG' }, { t: 'Ihr Anteil', x: RECHTS, a: 'r', spalte: 'tabR' }]);
    for (const [b, g, a] of posten) zeile(s1, [{ t: b, x: LINKS, spalte: 'tabL' }, { t: 'Wohnfläche', x: 520, spalte: 'tabU' }, { t: eur(g) + e, x: 900, a: 'r', spalte: 'tabG' }, { t: eur(a) + e, x: RECHTS, a: 'r', spalte: 'tabR' }]);
    const hz = r.wahl(['Heiz- und Warmwasserkosten laut Abrechnung', 'Heizkosten laut Heizkostenabrechnung']);
    zeile(s1, [{ t: hz, x: LINKS, spalte: 'tabL' }, { t: 'Verbrauch', x: 700, spalte: 'tabU2' }, { t: eur(heiz) + e, x: RECHTS, a: 'r', spalte: 'tabR' }]);
    zeile(s1, [{ t: 'Summe Ihrer Kosten', x: LINKS, spalte: 'tabL' }, { t: eur(summe) + e, x: RECHTS, a: 'r', spalte: 'tabR' }]);
    zeile(s1, [{ t: `Ihre Vorauszahlungen gesamt (12 x ${eur(m)} €)`, x: LINKS, spalte: 'tabL' }, { t: eur(voraus) + e, x: RECHTS, a: 'r', spalte: 'tabR' }]);
    zeile(s1, [{ t: diff >= 0 ? 'Nachzahlung' : 'Guthaben', x: LINKS, spalte: 'tabL' }, { t: eur(Math.abs(diff)) + e, x: RECHTS, a: 'r', spalte: 'tabR' }]);
    absatz(s1, diff >= 0 ? 'Bitte überweisen Sie die Nachzahlung innerhalb von 30 Tagen nach Erhalt dieser Abrechnung.' : 'Das Guthaben überweisen wir Ihnen in den nächsten Tagen.');
    gruss(s1, r); fuss(s1, r, k.stelle, ort);
    return { titel: 'Betriebskostenabrechnung', soll: { art: 'vm', vorschlag: { absender: 'vm', art: 'abrechnung' }, datum: d, felder: { 'nk-voraus': voraus, 'nk-heiz': heiz, 'nk-von': jahr + '-01-01', 'nk-bis': jahr + '-12-31', 'nk-wfl': wf, 'nk-gfl': gf }, posten: posten.map(([b, g, a]) => [b, g, a]) }, seiten: [s1] };
  }
};

// anzahl Briefe, Typen reihum, je Seite ein Foto mit zufälliger Aufnahmeart
function erzeuge(opt) {
  opt = opt || {};
  const r = zufall(opt.seed == null ? 20261207 : opt.seed), anzahl = opt.anzahl || 208, typen = Object.keys(TYPEN), out = [];
  for (let i = 0; i < anzahl; i++) {
    const typ = typen[i % typen.length], st = stilNeu(r), b = TYPEN[typ](r, st);
    const seiten = b.seiten.map((s) => { const aufnahme = r.wahl(AUFNAHMEN), foto = neuesFoto(r, aufnahme); return { aufnahme, stuecke: mlkit(s, foto, r), seite: s }; });
    out.push({ nr: 'G' + String(i + 1).padStart(3, '0'), typ, titel: b.titel, soll: b.soll, seiten });
  }
  return out;
}

// ---------- Vergleich mit dem Soll (wie tools/fotos-vergleich.js, plus Posten und Namen der Stelle) ----------
const STELLE = /-(jc|stelle|kasse|verm)$/;
function isoAusFrist(s) { const m = /(\d{1,2})\.(\d{1,2})\.(20\d{2})/.exec(BriefLesen.datumNorm(String(s || ''))); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null; }
function pruefe(text, soll) {
  const t = String(text || ''), e = BriefLesen.erkenne(t), vs = BriefLesen.vorschlag(t, null), r = BriefLesen.lies(t, null, { foto: true });
  const pr = [];
  const cmp = (name, ist, s, art, gleich) => pr.push({ name, art, ist: ist == null ? null : ist, soll: s, status: ist == null || ist === '' ? 'leer' : (gleich ? gleich(ist, s) : JSON.stringify(ist) === JSON.stringify(s)) ? 'ok' : 'falsch' });
  cmp('art', e.art === null ? 'null' : e.art, soll.art === null ? 'null' : soll.art, 'merkmal');
  cmp('vorschlag', vs.absender + '/' + vs.art, soll.vorschlag.absender + '/' + soll.vorschlag.art, 'merkmal');
  cmp('datum', r.datum || null, soll.datum, 'merkmal');
  if (soll.frist && soll.frist.ende) { const f = BriefLesen.fristFuer(t, vs.art); cmp('frist', isoAusFrist(f && f.frist), soll.frist.ende, 'merkmal'); }
  // Felder nur bei passender Art (sonst liest die App keine Werte; das zählt beim Merkmal „art“)
  for (const [k, w] of Object.entries(soll.felder || {})) {
    const ist = e.art === soll.art || (r.art === soll.art) ? r.felder[k] : null;
    // Name der Stelle: länger, aber richtig (Abteilung dahinter, ohne Ziffern) gilt als richtig
    cmp(k, ist == null ? null : ist, w, 'feld', STELLE.test(k) ? (a, b) => a === b || (String(a).startsWith(b + ' ') && !/\d/.test(a)) : null);
  }
  // bs-b-mehr: Mehrbedarfszeile mit unleserlicher Art, Betrag stimmt
  for (const [k, w] of Object.entries(r.felder || {})) if (!(k in (soll.felder || {})) && typeof w === 'number' && !(k === 'bs-b-mehr' && w === (soll.felder || {})['bs-b-ae'])) pr.push({ name: k, art: 'feld', ist: w, soll: null, status: 'falsch', extra: true });
  if (soll.posten) {
    const sp = soll.posten.map((x) => ({ bez: x[0], gesamt: x[1], anteil: x[2] }));
    for (const p of r.posten || []) {
      // Bezeichnung über die ersten 6 Buchstaben (Lesefehler „Müllabluhr“ ändern die Werte nicht)
      const s = sp.find((x) => x.bez.toLowerCase().slice(0, 6) === p.bez.toLowerCase().slice(0, 6));
      pr.push({ name: 'posten', art: 'posten', ist: p, soll: s || null, status: s && (p.gesamt === '' || p.gesamt === s.gesamt) && p.anteil === s.anteil ? 'ok' : 'falsch' });
    }
    const gelesen = (r.posten || []).length;
    for (let i = gelesen; i < sp.length; i++) pr.push({ name: 'posten', art: 'posten', ist: null, soll: sp[i], status: 'leer' });
  }
  return { pruef: pr, r };
}
// weg(stuecke) -> Text einer Seite; Ergebnis je Brief (alle Seiten zusammen, wie ein Nutzer, der Seite für Seite fotografiert)
function auswerten(briefe, weg) {
  const out = [];
  for (const b of briefe) {
    const text = b.seiten.map((s) => weg(s.stuecke)).join('\n');
    out.push({ nr: b.nr, typ: b.typ, aufnahmen: b.seiten.map((s) => s.aufnahme), text, ...pruefe(text, b.soll) });
  }
  const summe = (filter) => { const z = { ok: 0, leer: 0, falsch: 0 }; out.forEach((b) => b.pruef.filter(filter).forEach((p) => z[p.status]++)); return z; };
  return { briefe: out, felder: summe((p) => p.art === 'feld'), merkmale: summe((p) => p.art === 'merkmal'), posten: summe((p) => p.art === 'posten') };
}
const anteil = (z) => { const n = z.ok + z.leer + z.falsch; return n ? (100 * z.ok / n).toFixed(1).replace('.', ',') + ' %' : '–'; };
// Markdown: je Briefart und je Feld gelesen/leer/falsch
function bericht(a, titel) {
  const z = ['### ' + titel, '', `Einzelwerte (Felder): gelesen ${a.felder.ok} · leer ${a.felder.leer} · falsch ${a.felder.falsch} (${anteil(a.felder)}); Merkmale (Art, Vorschlag, Datum, Frist): ok ${a.merkmale.ok} · leer ${a.merkmale.leer} · falsch ${a.merkmale.falsch}; Posten Nebenkosten: ok ${a.posten.ok} · leer ${a.posten.leer} · falsch ${a.posten.falsch}`, ''];
  const je = (key) => { const m = new Map(); for (const b of a.briefe) for (const p of b.pruef) { const k = key(b, p); if (!k) continue; const x = m.get(k) || { ok: 0, leer: 0, falsch: 0 }; x[p.status]++; m.set(k, x); } return m; };
  z.push('| Briefart | Briefe | Felder gelesen | leer | falsch | Art/Vorschlag/Datum/Frist ok | leer | falsch |', '|---|---|---|---|---|---|---|---|');
  const typen = [...new Set(a.briefe.map((b) => b.typ))];
  const f = je((b, p) => (p.art === 'feld' ? b.typ : null)), m = je((b, p) => (p.art === 'merkmal' ? b.typ : null));
  for (const t of typen) { const x = f.get(t) || { ok: 0, leer: 0, falsch: 0 }, y = m.get(t) || { ok: 0, leer: 0, falsch: 0 }; z.push(`| ${t} | ${a.briefe.filter((b) => b.typ === t).length} | ${x.ok} | ${x.leer} | ${x.falsch} | ${y.ok} | ${y.leer} | ${y.falsch} |`); }
  z.push('', '| Feld / Merkmal | gelesen | leer | falsch |', '|---|---|---|---|');
  const g = je((b, p) => p.name);
  for (const [k, x] of [...g.entries()].sort()) z.push(`| ${k} | ${x.ok} | ${x.leer} | ${x.falsch} |`);
  const falsch = a.briefe.flatMap((b) => b.pruef.filter((p) => p.status === 'falsch').map((p) => `${b.nr} ${b.typ} (${b.aufnahmen.join(', ')}): ${p.name} ${JSON.stringify(p.ist)} statt ${JSON.stringify(p.soll)}`));
  if (falsch.length) z.push('', 'Falsch gelesen:', '', ...falsch.slice(0, 40).map((x) => '- ' + x));
  return z.join('\n');
}

// Optional: Seiten als SVG (für einen späteren Lauf im Emulator; nicht Teil der normalen CI)
function svg(seite) {
  const esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const t = seite.zeilen.flatMap((z) => z.zellen.map((c) => `<text x="${c.x}" y="${Math.round(z.y + z.h * 0.35)}" font-size="${Math.round(z.h * (c.f || 1))}" font-family="DejaVu Sans, Arial" text-anchor="${c.a === 'r' ? 'end' : 'start'}">${esc(c.t)}</text>`));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${BREITE}" height="${HOEHE}" viewBox="0 0 ${BREITE} ${HOEHE}"><rect width="100%" height="100%" fill="#fff"/>${t.join('')}</svg>`;
}

module.exports = { erzeuge, pluginZeilen, auswerten, pruefe, bericht, svg, zufall, TYPEN };

if (require.main === module) {
  const a = process.argv.slice(2), arg = (n, d) => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : d; };
  const briefe = erzeuge({ seed: +arg('--seed', 20261207), anzahl: +arg('--anzahl', 208) });
  if (a.includes('--svg')) {
    const dir = arg('--svg'); fs.mkdirSync(dir, { recursive: true });
    for (const b of briefe) b.seiten.forEach((s, i) => fs.writeFileSync(path.join(dir, `${b.nr}-${i + 1}.svg`), svg(s.seite)));
    fs.writeFileSync(path.join(dir, 'soll.json'), JSON.stringify(briefe.map((b) => ({ nr: b.nr, typ: b.typ, soll: b.soll, seiten: b.seiten.length })), null, 1));
    console.log(`${briefe.length} Briefe als SVG in ${dir}`);
  } else {
    const vorher = auswerten(briefe, (st) => pluginZeilen(st).join('\n'));
    const nachher = BriefLesen.zeilenNachLage ? auswerten(briefe, (st) => BriefLesen.zeilenNachLage(st).join('\n')) : null;
    console.log(bericht(vorher, 'Plugin bis PR #267 (Zeilen nach Höhe)'));
    if (nachher) console.log('\n' + bericht(nachher, 'Zeilen nach Lage (BriefLesen.zeilenNachLage)'));
  }
}
