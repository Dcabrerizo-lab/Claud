// Erzeugt src/wohngeld-felder.js: Schlüssel → Formularfeld je Fassung des Wohngeldantrags (Mietzuschuss).
// Aufruf: node tools/wohngeld-felder.js <Ordner mit den amtlichen PDFs> [pdfjs-Ordner]
// Die Zuordnungen A1, B, C sind von Hand gelesen (Beschriftung neben dem Feld, 25.12.2026). A2 (Berlin, Sachsen) hat dieselben Seiten mit teils
// anderen Feldnamen: Sie wird über die Lage der Felder aus A1 abgeleitet. Die PDFs kommen nie ins Repo.
const fs = require('fs'), path = require('path');
const ORD = process.argv[2], JS = process.argv[3] || path.join(__dirname, '../app/node_modules/pdfjs-dist');
const M = (n) => 'MZ1.' + n;
function a1() {
  const f = {}, T = 'MZ1.3-ET_', D = 'MZ1.3-DA_';
  f.erst = ['MZ1.3-CB_AllgAntragstyp', 'Erstantrag/Weiterleistungsantrag ab Datum'];
  Object.assign(f, { nach: T + 'PersAngFamilienname', vor: T + 'PersAngVornamen', gebort: T + 'PersAngGeburtsort', staat: T + 'PersAngStaatsangehörigkeit', geb: D + 'PersAngGeburtsdatum', tel: T + 'PersAngTelefonnummer' });
  const g = (v, n, m) => { f[v + 'g_m'] = [n, m || 'männlich']; f[v + 'g_w'] = [n, 'weiblich']; f[v + 'g_d'] = [n, 'divers']; f[v + 'g_k'] = [n, 'keine Angabe']; };
  g('', M('1-RB_PersAngGeschlecht'));
  const fs1 = M('1-RB_PersAngFamStand'); Object.entries({ ledig: 'Ledig', verheiratet: 'verheiratet', getrennt: 'getrennt lebend', eingetragen: 'eingetragene Lebensgemeinschaft', geschieden: 'geschieden', verwitwet: 'verwitwet', gemeinschaft: 'nichteheliche Lebensgemeinschaft' }).forEach(([k, v]) => { f['fs_' + k] = [fs1, v]; });
  Object.entries({ an: 'Arbeitnehmer', se: 'Selbständiger', az: 'Azubi', al: 'Arbeitslos', re: 'Rentner', so: 'Nichterwerbsperson' }).forEach(([k, v]) => { f['er_' + k] = 'MZ1.3-CB_PersAngErwerb' + v; });
  Object.assign(f, { str: T + 'WohnungAnschriftStraße', hnr: T + 'WohnungAnschriftHausnummer', plz: T + 'WohnungAnschriftPostleitzahl', ort: T + 'WohnungAnschriftWohnort', jetztStr: T + 'WohnungZKAnschriftStraße', jetztNr: T + 'WohnungZKAnschriftHausnummer', jetztPlz: T + 'WohnungZKAnschriftPostleitzahl', jetztOrt: T + 'WohnungZKAnschriftWohnort', einzug: D + 'WohnungZKAnschriftEinzugsdatum' });
  const jn = (k, n) => { f[k + 'j'] = [n, 'Ja']; f[k + 'n'] = [n, 'Nein']; };
  jn('f3', M('3-RB_WohnungGefördert')); jn('f4', M('4-RB_WohnungAndereWohnung')); jn('f5', M('5-RB_WohnungZweitwohnsitz')); jn('f6', M('6-RB_DrittStaatKostentragen')); jn('f7', M('7-RB_WeiterePersonen')); jn('f8', M('8-RB_VerändHHMVerstorben')); jn('f9', M('9-RB_VerändHHMAnzahl')); jn('f10', M('10-RB_TransfLeistung'));
  jn('f13', M('13-RB_FreiBWerb')); jn('f14', M('14-RB_FreiBKinderbetreu')); jn('f15', M('5-RB_FreiBSchwerBe')); jn('f16', M('16-RB_FreiBUnterh')); jn('f17', M('17-RB_SonstEinUnterh')); jn('f18', M('18-RB_SonstEinEinm')); jn('f20', M('20-RB_SonstEinVermögen')); jn('f21v', M('21-RB_IchBinVerwandtVer')); jn('f26', M('26-RB_MieteAnderePers'));
  const dr = (k, n, w, m) => { f[k + 'n'] = [n, 'Nein']; f[k + 'w'] = [n, w]; f[k + 'm'] = [n, m]; }; dr('f19', M('19-RB_SonstEinErh'), 'Ja, verrigern', 'Ja, erhöhen'); dr('f27', M('24-RB_MieteVerÄnd'), 'Ja, verringern', 'Ja, erhöhen');
  for (let h = 1; h <= 4; h++) { const H = T + ' HaushaltHHM' + h; Object.assign(f, { ['h' + h + 'nach']: T + 'HaushaltHHM' + h + 'Familienname', ['h' + h + 'vor']: H + 'Vornamen', ['h' + h + 'gebort']: H + 'Geburtsort', ['h' + h + 'staat']: H + (h < 3 ? 'Staatsangehörigkeiten' : 'Staatsangehörigkeit2'), ['h' + h + 'geb']: D + ' HaushaltHHM' + h + (h < 4 ? 'Geburtsdatum' : 'Geburtsname'), ['h' + h + 'fs']: H + 'FamStand', ['h' + h + 'zu']: H + 'VerhältnisAngP', ['h' + h + 'er']: H + 'ErwerbStatus' }); g('h' + h, h < 4 ? 'HaushaltHHM' + h + 'Geschlecht' : M('6-RB_HHMTodHaushaltHHM4Geschlecht'), h === 2 ? 'Auswahl1' : ''); }
  for (let e = 0; e < 5; e++) { const E = T + 'EinnahmeHHM' + (e + 1); f['e' + e + 'nach'] = E + 'Familienname'; f['e' + e + 'vor'] = E + 'Vorname'; for (let z = 1; z <= 4; z++) { f['e' + e + 'a' + z] = E + 'Art' + z; f['e' + e + 'b' + z] = E + 'Art' + z + 'Brutto'; f['e' + e + 't' + z] = E + 'Art' + z + 'Turnus'; } }
  const ib = M('21-RB_IchBin'); f.ib_haupt = [ib, 'Hauptmieter/Hauptmieterin']; f.ib_unter = [ib, 'Untermieter/Untermieterin']; f.ib_heim = [ib, 'Heimbewohner/Heimbewohnerin oder Bewohner/Bewohnerin in besonderer Wohnform']; f.ib_eigenesMfh = [ib, 'Bewohner/Bewohnerin von Wohnraum im eigenen Mehrfamilienhaus (Haus mit mehr als 2 Wohnungen) ']; f.ib_sonst = [ib, 'Sonstiges (zum Beispiel Inhaber/Inhaberin einer Genossenschaftswohnung oder eines mietähnlichen Dauerwohnrechts)'];
  f.flaeche = T + 'MieteGrößeWohnung'; f.miete = T + 'MieteGesamt';
  Object.entries({ hz: 'Heizkostem', ww: 'Warmwasser', ga: 'Garage', sv: 'Service', st: 'Haushaltsenergie' }).forEach(([k, v]) => { jn(k, M('24-RB_MonatMiete' + v)); f[k + 'b'] = T + 'MonatMiete' + v + 'Betrag'; f[k + 'o'] = 'MZ1.3-CB_MonatMiete' + v + 'JaGesond'; });
  jn('dr', M('25-RB_MieteDritte')); f.drb = T + 'MieteDritteBetrag'; f.zahlMich = [M('30-RB_Zahlung'), 'An Mich'];
  f.iban = Array.from({ length: 22 }, (_, i) => 'MZ1.3-AN_IBAN' + (i + 1)); return f;
}
// Fassung B: Namen sind fortlaufende Zahlen
function b() {
  const f = { erst: 1, nach: 7, vor: 8, gebort: 10, geb: 11, staat: 12, g_m: 13, g_w: 14, g_d: 15, g_k: 16, tel: 17, fs_ledig: 19, fs_verheiratet: 20, fs_getrennt: 21, fs_eingetragen: 22, fs_geschieden: 23, fs_verwitwet: 24, fs_gemeinschaft: 25, er_an: 26, er_se: 27, er_az: 28, er_re: 29, er_al: 30, er_so: 31,
    str: 32, hnr: 33, plz: 34, ort: 35, jetztStr: 36, jetztNr: 37, jetztPlz: 38, jetztOrt: 39, einzug: 40, f19n: 312, f19w: 313, f19m: 314, ib_haupt: 337, ib_unter: 338, ib_heim: 339, ib_eigenesMfh: 340, ib_sonst: 341, flaeche: 345, miete: 346, drn: 367, drj: 368, drb: 369, f27n: 377, f27w: 378, f27m: 379, zahlMich: 396 };
  Object.entries({ f3: 41, f4: 43, f5: 45, f6: 99, f7: 107, f8: 113, f9: 127, f10: 132, f13: 242, f14: 250, f15: 258, f16: 272, f17: 290, f18: 300, f20: 327, f21v: 343, f26: 371 }).forEach(([k, n]) => { f[k + 'n'] = n; f[k + 'j'] = n + 1; });
  [47, 60, 73, 86].forEach((n, i) => { const h = 'h' + (i + 1); ['nach', 'vor', '', 'gebort', 'geb', 'staat', 'g_m', 'g_w', 'g_d', 'g_k', 'fs', 'zu', 'er'].forEach((k, j) => { if (k) f[h + k] = n + j; }); });
  [157, 174, 191, 208, 225].forEach((n, e) => { f['e' + e + 'nach'] = n; f['e' + e + 'vor'] = n + 1; for (let z = 1; z <= 4; z++) ['a', 'b', 't'].forEach((k, j) => { f['e' + e + k + z] = n + 2 + (z - 1) * 3 + j; }); });
  [['hz', 347], ['ww', 351], ['ga', 355], ['sv', 359], ['st', 363]].forEach(([k, n]) => { f[k + 'n'] = n; f[k + 'j'] = n + 1; f[k + 'b'] = n + 2; f[k + 'o'] = n + 3; });
  Object.keys(f).forEach((k) => { f[k] = String(f[k]); }); f.iban = ['401', '402', '403']; return f;
}
// Fassung C: Namen nennen Seite und Lage
function c() {
  const t = (p, x, y) => 'TEXTFIELD.p' + p + '.x' + x + '.y' + y, k = (p, x, y) => 'CHECKBOX.p' + p + '.x' + x + '.y' + y, f = {};
  Object.assign(f, { erst: k(1, 22, 24), nach: t(1, 30, 87), vor: t(1, 116, 87), gebort: t(1, 116, 95), geb: t(1, 30, 103), staat: t(1, 116, 103), tel: t(1, 30, 121), fs_ledig: k(1, 30, 142), fs_verheiratet: k(1, 60, 142), fs_getrennt: k(1, 90, 142), fs_eingetragen: k(1, 128, 142), fs_geschieden: k(1, 30, 148), fs_verwitwet: k(1, 60, 148), fs_gemeinschaft: k(1, 128, 148),
    er_an: k(1, 30, 160), er_se: k(1, 90, 160), er_az: k(1, 128, 160), er_re: k(1, 30, 166), er_al: k(1, 90, 166), er_so: k(1, 128, 166), str: t(1, 30, 209), hnr: t(1, 116, 209), plz: t(1, 30, 217), ort: t(1, 116, 217), jetztStr: t(1, 30, 235), jetztNr: t(1, 116, 235), jetztPlz: t(1, 30, 243), jetztOrt: t(1, 116, 243), einzug: t(1, 30, 251),
    f19n: k(9, 30, 34), f19w: k(9, 60, 34), f19m: k(9, 96, 34), f27n: k(10, 30, 252), f27w: k(10, 60, 252), f27m: k(10, 96, 252), ib_haupt: k(10, 30, 22), ib_unter: k(10, 116, 22), ib_heim: k(10, 30, 30), ib_eigenesMfh: k(10, 116, 30), ib_sonst: k(10, 30, 38), flaeche: t(10, 30, 75), miete: t(10, 30, 93), drn: k(10, 30, 196), drj: k(10, 60, 196), drb: t(10, 90, 197), zahlMich: k(11, 30, 121), iban: [t(11, 30, 159)] });
  const g = (v, p, y) => { [['m', 30], ['w', 60], ['d', 90], ['k', 118]].forEach(([q, x]) => { f[v + 'g_' + q] = k(p, x, y); }); }; g('', 1, 112);
  Object.entries({ f3: [1, 268], f4: [2, 22], f5: [2, 38], f6: [3, 89], f7: [3, 155], f8: [3, 215], f9: [4, 34], f10: [4, 156], f13: [7, 34], f14: [7, 88], f15: [7, 154], f16: [7, 234], f17: [8, 110], f18: [8, 182], f20: [9, 164], f21v: [10, 58], f26: [10, 214] }).forEach(([q, [p, y]]) => { f[q + 'n'] = k(p, 30, y); f[q + 'j'] = k(p, 60, y); });
  [[2, 97], [2, 155], [2, 213]].forEach(([p, y], i) => { const h = 'h' + (i + 1); Object.assign(f, { [h + 'nach']: t(p, 30, y), [h + 'vor']: t(p, 116, y), [h + 'gebort']: t(p, 116, y + 8), [h + 'geb']: t(p, 30, y + 16), [h + 'staat']: t(p, 116, y + 16), [h + 'fs']: t(p, 30, y + 34), [h + 'zu']: t(p, 30, y + 42), [h + 'er']: t(p, 116, y + 42) }); g(h, p, y + 25); });
  Object.assign(f, { h4nach: t(2, 30, 271), h4vor: t(2, 116, 271), h4gebort: t(3, 116, 15), h4geb: t(3, 30, 23), h4staat: t(3, 116, 23), h4fs: t(3, 30, 40), h4zu: t(3, 30, 48), h4er: t(3, 116, 48) }); g('h4', 3, 31);
  const e = [[[5, 197], [5, 205], [5, 213], [5, 221], [5, 229]], [[5, 255], [5, 263], [5, 271], [6, 15], [6, 23]], [[6, 49], [6, 57], [6, 65], [6, 73], [6, 81]], [[6, 107], [6, 115], [6, 123], [6, 131], [6, 139]], [[6, 165], [6, 173], [6, 181], [6, 189], [6, 197]]];
  e.forEach((l, n) => { f['e' + n + 'nach'] = t(l[0][0], 30, l[0][1]); f['e' + n + 'vor'] = t(l[0][0], 116, l[0][1]); for (let z = 1; z <= 4; z++) [['a', 30], ['b', 116], ['t', 160]].forEach(([q, x]) => { f['e' + n + q + z] = t(l[z][0], x, l[z][1]); }); });
  [['hz', 114], ['ww', 128], ['ga', 142], ['sv', 160], ['st', 178]].forEach(([q, y]) => { f[q + 'n'] = k(10, 30, y); f[q + 'j'] = k(10, 60, y); f[q + 'o'] = k(10, 136, y); f[q + 'b'] = t(10, 90, y + 1); }); return f;
}
// Bayern, eigener Vordruck
function by() {
  const f = {}, E = 'Erstantrag_Weiterleistungsantrag_Erhöhungsantrag', F = 'Familienstand', T = 'Tätigkeit', jn = (k, n, j) => { f[k + 'j'] = [n, j || 'j']; f[k + 'n'] = [n, 'n']; }, g = (v, n) => { f[v + 'g_w'] = [n, 'w']; f[v + 'g_m'] = [n, 'm']; f[v + 'g_d'] = [n, 'u']; f[v + 'g_k'] = [n, 'ka']; };
  Object.assign(f, { erst: [E, 'erst'], nach: 'Name_Antragsteller', vor: 'Vorname_Antragsteller', geb: 'Geburtsdatum_Antragsteller', gebort: 'Geburtsort_Antragsteller', staat: 'Staatsangehörigkeit_Antragsteller', tel: 'Telefonnummer freiwillige Angabe_Antragsteller', anschrift: 'Anschrift Straße Hausnr ggf Wohnungsnr Postleitzahl Ort',
    fs_ledig: [F, 'ledig'], fs_verheiratet: [F, 'verheiratet'], fs_getrennt: [F, 'getrennt lebend'], fs_geschieden: [F, 'geschieden'], fs_verwitwet: [F, 'verwitwet'], fs_eingetragen: [F, 'eingetragene Lebenspartnerschaft'], fs_gemeinschaft: [F, 'nichteheliche Lebensgemeinschaft'],
    er_an: [T, 'Arbeitnehmer'], er_se: [T, 'Selbständiger'], er_be: [T, 'Beamter'], er_az: [T, 'Student oder Auszubildender'], er_re: [T, 'Rentner'], er_al: [T, 'arbeitslos'], er_so: [T, 'aus sonstigen Gründen nicht erwerbstätig'],
    neu: 'Wenn ja neue Anschrift Straße Hausnr ggf Wohnungsnr Postleitzahl Ort', einzug: 'Ab wann', flaeche: 'Gesamtfläche des Wohnraums24', miete: 'Euro25', hz: 'Kosten_Heizung_Warmwasser', hzb: 'EuroHeiz', st: 'Kosten der Haushaltsenergie StromGasverbrauch für HaushaltsgeräteBeleuchtung', stb: 'Euro_haushenerg', ga: 'Garage-Stellplatz-Carport', gab: 'Euro_garagen',
    sv: 'Sonstige-Kosten', svt: 'Text_Sonstige_Kosten', svb: 'Euro_Sonstige_Kosten', ib_haupt: 'Hauptmieterin22', ib_unter: 'Untermieterin', ib_heim: 'Heimbewohnerin', ib_eigenesMfh: 'Bewohnerin von Wohnraum im eigenen Mehrfamilienhaus Haus mit mehr als zwei Wohnungen', ib_sonst: 'sonstiger Nutzungsberechtigter z B Inhaberin einer Genossenschaftswohnung oder eines mietähnlichen Dauerwohnrechts',
    zahlMich: ['michfolgenden PersonLeistungsträger Name Vorname Anschrift', 'mich'], iban: ['IBAN'], b16n: ['ja-nein16', 'n'], b16w: ['ja-nein16', 'ver'], b16m: ['ja-nein16', 'erh'] });
  g('', 'Geschlecht1'); jn('b2', 'janein-2'); jn('b3', 'janein-3'); jn('b3z', 'janein-3-1'); jn('b5', 'janein-5-1'); ['6', '7', '8', '9', '10', '11', '12', '14', '15', '18', '20', '21'].forEach((n) => jn('b' + n, 'janein-' + n)); jn('b14k', 'janein-14-1'); jn('b17', 'janein-17', 'ja'); jn('b23', 'janein_23'); jn('b26', 'janein_26'); jn('b28', 'janein_28'); jn('b29', 'janien29'); jn('b30', 'janein_30'); jn('b31', 'janein_31');
  for (let i = 1; i <= 5; i++) { const h = 'h' + i, R = 'Row' + i; Object.assign(f, { [h + 'name']: 'Name Vorname ggf Geburtsname' + R, [h + 'geb']: 'Geburtsdatum' + R, [h + 'gebort']: 'Geburtsort' + R, [h + 'fs']: 'Familienstand' + R, [h + 'staat']: 'Staatsangehörigkeit' + R, [h + 'zu']: 'Verhältnis zur antragstellenden Person' + R, [h + 'er']: 'Derzeit ausgeübte Tätigkeit' + R }); g(h, 'Geschlecht4-' + i); }
  for (let i = 0; i < 6; i++) { const e = 'e' + i, n = '13-' + (i + 1); Object.assign(f, { [e + 'name']: i ? n + ' Haushaltsmitglied' : '13_1_antragsteller', [e + 'a1']: n + '-1', [e + 'b1']: n + '-2', [e + 'a2']: n + '-3', [e + 'b2']: n + '-4' }); }
  return f;
}
(async () => {
  const P = await import('file://' + path.resolve(JS, 'legacy/build/pdf.mjs')), W = require('../src/wohngeld-antrag.js');
  const lies = async (n) => W.widgets(await P.getDocument({ data: new Uint8Array(fs.readFileSync(path.join(ORD, n + '.pdf'))), verbosity: 0 }).promise);
  const pr = async (...l) => { const o = {}; for (const n of l) { const x = W.fingerabdruck(await lies(n)); (o[x.anzahl + ' ' + x.hash] = o[x.anzahl + ' ' + x.hash] || []).push(n); } console.log(o); return Object.keys(o).map((s) => [+s.split(' ')[0], s.split(' ')[1]]); };
  const A = a1(), wa = await lies('SL'), wb = await lies('BE'), a2 = {};
  const seite = (w, l) => w.seite - Math.min(...l.map((x) => x.seite)), such = (n, v) => wa.filter((w) => w.name === n && (v == null || w.aus === v));
  const um = (z, k) => { const l = Array.isArray(z) ? such(z[0], z[1]) : such(z); if (l.length !== 1) throw new Error('A1 ' + k + ' ' + JSON.stringify(z) + ' ' + l.length); const o = l[0], nah = (d) => wb.filter((x) => x.art === o.art && seite(x, wb) === seite(o, wa) && Math.abs(x.rect[0] - o.rect[0]) <= 6 && Math.abs(x.rect[1] - o.rect[1]) <= d); let q = nah(6); if (!q.length) q = nah(11); /* „Sonstiges“ in Frage 21 steht 10 Punkte tiefer */ if (q.length !== 1) throw new Error('A2 ' + k + ' ' + q.length); return q[0].art === 'K' ? [q[0].name, q[0].aus] : q[0].name; };
  Object.keys(A).forEach((k) => { a2[k] = k === 'iban' ? A.iban.map((n) => um(n, k)) : um(A[k], k); });
  delete a2.h1fs; delete a2.h4fs; // Fehler im amtlichen PDF (Berlin, Dresden): beide Kästchen heißen gleich, der Familienstand von Person 1 stünde auch bei Person 4 → von Hand
  const eins = (f, w, n) => { Object.keys(f).forEach((k) => (k === 'iban' ? f.iban : [f[k]]).forEach((z) => { const l = w.filter((x) => (Array.isArray(z) ? x.name === z[0] && x.aus === z[1] : x.name === z)); if (l.length !== 1) throw new Error(n + ' ' + k + ' ' + JSON.stringify(z) + ' ' + l.length); })); const s = Object.values(f).flatMap((z) => (Array.isArray(z) && z.length > 2 ? z : [z])).map((z) => JSON.stringify(z)); if (new Set(s).size !== s.length) throw new Error(n + ': Feld doppelt'); };
  const B = b(), C = c(); eins(B, await lies('RP'), 'B'); eins(C, await lies('TH'), 'C'); eins(A, wa, 'A1'); eins(a2, wb, 'A2'); const Y = by(); eins(Y, await lies('BY'), 'BY');
  const Fs = [
    { id: 'BUND-A1', name: 'Bundesmuster, Fassung v2.3', laender: ['BW', 'BB', 'SL'], pruef: await pr('SL', 'a_BW', 'a_BB'), iban: Array(22).fill(1), felder: A },
    { id: 'BUND-A2', name: 'Bundesmuster, Fassung Berlin und Sachsen', laender: ['BE', 'SN'], pruef: await pr('BE', 'DDMiet'), iban: Array(22).fill(1), felder: a2 },
    { id: 'BUND-B', name: 'Bundesmuster 01/2023', laender: ['HE', 'MV', 'RP'], pruef: await pr('RP', 'a_HE', 'a_MV', 'HE'), iban: [4, 8, 10], felder: B },
    { id: 'BUND-C', name: 'Bundesmuster, Formularservice', laender: ['NI', 'TH'], pruef: await pr('TH', 'a_NI'), iban: [22], felder: C },
    { id: 'BY-2023-01', art: 'BY', name: 'Bayern, Stand Januar 2023', laender: ['BY'], pruef: await pr('BY'), iban: [22], felder: Y }
  ];
  const kopf = '// ERZEUGT von tools/wohngeld-felder.js – nicht von Hand ändern. Schlüssel (src/wohngeld-antrag.js) → Formularfeld; [Name, Wert] = Kreuz mit mehreren Kästchen.\n// pruef: Fingerabdruck der amtlichen Datei [Zahl der Felder, Prüfwert]; geladen am 25.12.2026, Quellen: docs/VORDRUCKE-LAENDER.md\n';
  fs.writeFileSync(path.join(__dirname, '../src/wohngeld-felder.js'), kopf + 'var WohngeldFelder = { FASSUNGEN: [\n' + Fs.map((x) => '  ' + JSON.stringify(x)).join(',\n') + '\n] };\nif (typeof module !== \'undefined\' && module.exports) module.exports = WohngeldFelder;\n');
  console.log('Schlüssel', Object.keys(A).length, Object.keys(B).length, Object.keys(C).length, 'fehlt B', Object.keys(A).filter((k) => !B[k]), 'fehlt C', Object.keys(A).filter((k) => !C[k]));
})().catch((e) => { console.error(e.message); process.exit(1); });
