// Kleine Listen, dritter Teil (26.12.2026), je Fehlerart mit Gegenprobe:
// [kl3-brief] Jobcenter/Sozialamt: „Bedarf für Unterkunft“, „- Unterkunft“ und „Heizung“ in eigenen Zeilen sind die Miete ·
// [kl3-konto] Kontoauszug: Betrag erst am Ende der zweiten Zeile (nur eindeutig ohne Hinweis, sonst „unklar“); „Strom inkl.“, „Heizung und Strom“ in der Miete ·
// [kl3-frist] nach dem Neuladen denselben Brief berichtigt gemerkt → eine Frist; anderer Brief mit demselben Tag bleibt ·
// [kl3-sprache] Statistik: „unter 3“ bei einer Sprache lässt sich nicht aus der Zahl der Vorgänge ausrechnen
// Aufruf: UMFANG=start node scripts/build.js && node test/test-kleine-listen-3.js
'use strict';
const K = require('./kette-hilfe.js'), Konto = require('../src/kontoauszug.js'), BL = require('../erweiterungen/brief-lesen.js'), R = require('../src/rules.js'), S = require('../src/statistik.js');
const { ck, ende } = K.pruefer('kl3');

// ---------- [kl3-brief] ----------
{
  const RB = R.RULES.regelbedarf.alleinstehend, eu = (x) => x.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const jc = (t) => BL.lies(`Jobcenter Musterstadt\nDatum: 10.12.2026\nBescheid über Grundsicherungsgeld (SGB II)\nRegelbedarf ${eu(RB)}\n${t}`, 'jc'), sa = (t) => BL.lies(`Stadt Musterstadt, Sozialamt\nDatum: 10.12.2026\nBescheid über Grundsicherung im Alter nach dem SGB XII\nRegelbedarf ${eu(RB)}\n${t}`, 'sa');
  for (const [u, h] of [['Unterkunft', 'Heizung'], ['Bedarf für Unterkunft', 'Bedarf für Heizung'], ['Kosten für Unterkunft', 'Kosten für Heizung'], ['Leistungen für Unterkunft', 'Leistungen für Heizung'], ['Kosten für die Unterkunft', 'Kosten für die Heizung'], ['- Unterkunft', '- Heizung'], ['• Bedarf für Unterkunft', '• Bedarf für Heizung']]) for (const [name, l, v] of [['Jobcenter', jc, 'bs'], ['Sozialamt', sa, 'ga']]) {
    const f = l(`${u} 475,00\n${h} 85,00`).felder; ck(`[kl3-brief] ${name} „${u}“/„${h}“ ohne Summe → Miete 475, Heizung 85, keine Gesamtsumme`, f[v + '-miete'] === 475 && f[v + '-heiz'] === 85 && f[v + '-b-kdu'] === undefined, f);
    const g = l(`${u} 475,00\n${h} 85,00\nGesamtbedarf ${eu(RB + 560)}`).felder; ck(`[kl3-brief] ${name} „${u}“ mit passendem Gesamtbedarf → 560`, g[v + '-b-kdu'] === 560 && g[v + '-miete'] === 475, g);
  }
  const zwei = jc('Bedarf für Unterkunft 475,00 Nebenkosten 60,00').felder; ck('[kl3-brief] Gegenprobe: zwei Beträge in der Zeile → nie die Unterkunft', zwei['bs-b-kdu'] === undefined && zwei['bs-miete'] === undefined, zwei);
  const tats = jc('Ihre tatsächlichen Aufwendungen für Unterkunft 700,00'); ck('[kl3-brief] Gegenprobe: „tatsächliche Aufwendungen“ allein → nicht als anerkannt übernommen', tats.felder['bs-b-kdu'] === undefined && tats.felder['bs-miete'] === undefined, tats.felder);
}
// ---------- [kl3-konto] ----------
{
  const L = (t) => Konto.lesen(t).vorschlaege, art = (t, a) => L(t).filter((v) => v.art === a);
  const gut = (v, betrag, tag) => v.length === 1 && v[0].betrag === betrag && v[0].daten.join() === tag && !v[0].hinweise.length;
  const zwei = '01.12.2026 Gutschrift\nX GmbH Lohn Dezember 1.850,00\n02.12.2026 Dauerauftrag\nHuber Miete Dezember 650,00\nKontostand am 31.12.2026 1.200,00', ohneRand = zwei.replace(/\nKontostand.*$/, ''), drei = '01.12.2026 Gutschrift\nX GmbH\nLohn Dezember +1.850,00\n02.12.2026 Dauerauftrag\nHuber\nMiete Dezember -650,00\nKontostand am 31.12.2026 1.200,00';
  for (const [n, t] of [['zwei Zeilen ohne Vorzeichen', zwei], ['drei Zeilen, Kontostand am Ende', drei]]) { ck(`[kl3-konto] ${n}: Lohn mit eigenem Tag, ohne Hinweis`, gut(art(t, 'lohn'), 1850, '01.12.2026'), L(t)); ck(`[kl3-konto] ${n}: Miete mit eigenem Tag, ohne Hinweis`, gut(art(t, 'miete'), 650, '02.12.2026'), L(t)); }
  ck('[kl3-konto] ohne Kopf- oder Kontostand-Zeile am Rand (Auszug abgeschnitten, Datum könnte darunter stehen): „unklar“, kein sicherer Tag', L(ohneRand).length === 2 && L(ohneRand).every((v) => v.art === 'unklar' && v.vermutung === 'betragPruefen'), L(ohneRand));
  ck('[kl3-konto] Text der nächsten Buchung steht nie bei der vorigen', !/Dauerauftrag|Huber/.test(art(zwei, 'lohn')[0].text), art(zwei, 'lohn'));
  const misch = '01.12.2026 X GmbH Lohn Dezember +1.850,00\n02.12.2026 Huber\nMiete Dezember -650,00';
  ck('[kl3-konto] gemischter Aufbau: nicht eindeutig → „unklar“ mit Bitte zu prüfen', !art(misch, 'miete').length && art(misch, 'unklar').some((v) => v.betrag === 650 && v.vermutung === 'betragPruefen') && gut(art(misch, 'lohn'), 1850, '01.12.2026'), L(misch));
  const rest = '01.12.2026 Huber\nMiete Dezember -650,00\nReferenz ABC\n02.12.2026 Stadtwerke\nErdgas Abschlag -80,00';
  ck('[kl3-konto] Text auch unter dem Betrag: nicht eindeutig → „unklar“', L(rest).length === 2 && L(rest).every((v) => v.art === 'unklar'), L(rest));
  const norm = '01.12.2026 X GmbH Lohn Dezember +1.850,00\n01.12.2026 SEPA Gutschrift\nKaltmiete 500,00 Nebenkosten 150,00'; ck('[kl3-konto] Gegenprobe: gleicher Tag darunter bleibt Text der Buchung', gut(art(norm, 'lohn').map((v) => Object.assign({}, v, { hinweise: v.hinweise.filter((h) => h !== 'betragPruefen') })), 1850, '01.12.2026') && L(norm).length === 1, L(norm));
  const unter = 'X GmbH Lohn Dezember +1.850,00\n01.12.2026 Gutschrift\nHuber Miete Dezember -650,00\n02.12.2026 Dauerauftrag'; ck('[kl3-konto] Gegenprobe: Datum immer unter dem Betrag bleibt dort', art(unter, 'lohn')[0].daten.join() === '01.12.2026' && art(unter, 'miete')[0].daten.join() === '02.12.2026', L(unter));
  for (const t of ['Miete Dezember Strom inkl.', 'Miete Dezember (Strom inklusive)', 'Warmmiete Dezember Strom enthalten', 'Miete Dezember inkl. Nebenkosten, Heizung und Strom']) { const v = L(`02.12.2026 ${t} -650,00`)[0]; ck('[kl3-konto] Miete mit Hinweis auf Strom: ' + t, v.art === 'miete' && v.hinweise.join() === 'mieteStrom', v); }
  for (const t of ['Miete Dezember ohne Strom inkl. Nebenkosten', 'Miete Dezember Strom nicht enthalten', 'Miete Dezember Stromberg inkl. Nebenkosten']) { const v = L(`02.12.2026 ${t} -650,00`)[0]; ck('[kl3-konto] Gegenprobe, kein Hinweis: ' + t, v.art === 'miete' && !v.hinweise.includes('mieteStrom'), v); }
  ck('[kl3-konto] Gegenprobe: Strom und Gas ohne Miete bleibt „unklar“', L('02.12.2026 Stadtwerke Strom und Gas Abschlag -120,00')[0].vermutung === 'vStromGas');
}
// ---------- [kl3-sprache] ----------
{
  const SP = ['de', 'tr', 'ar'], monat = (w) => { const o = { 'beratung|neu': w.reduce((a, b) => a + b, 0) }; SP.forEach((l, i) => { if (w[i]) o['sprache|' + l] = w[i]; }); return o; };
  const lies = (m, mo) => S.csv(m, '2026').split('\r\n').map((z) => z.split(';')).filter((z) => z[0] === mo && /App-Sprache/.test(z[1])).map((z) => [z[2], z[3]]);
  const werte = (t) => { if (t === 'unter 3') return [1, 2]; const m = /^mindestens (\d+)$/.exec(t); if (m) return Array.from({ length: 20 }, (x, i) => +m[1] + i); return [+t]; };
  // Mitlesende kennen die Zahl der Vorgänge: Kein „unter 3“ darf dann nur noch einen Wert haben (Monat und Jahr, alle Fälle 0 bis 7)
  let leck = [], faelle = 0, fehlt = [];
  for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) for (let c = 0; c < 8; c++) {
    const w = [a, b, c], n = a + b + c; if (!n) continue; faelle++;
    for (const mo of ['2026-01', '2026 gesamt']) {
      const z = lies({ '2026-01': monat(w) }, mo), je = z.map((x) => werte(x[1])), moegl = z.map(() => new Set());
      const geh = (i, su, l) => { if (i === je.length) { if (su === n) l.forEach((x, k) => moegl[k].add(x)); return; } for (const x of je[i]) if (su + x <= n) geh(i + 1, su + x, l.concat(x)); }; geh(0, 0, []);
      z.forEach((x, i) => { if (x[1] === 'unter 3' && !/zusammen/.test(x[0]) && moegl[i].size < 2) leck.push([mo, w.join('/'), z]); if (!moegl[i].size) fehlt.push([mo, w.join('/'), z]); });
    }
  }
  ck('[kl3-sprache] „unter 3“ nie aus der Zahl der Vorgänge ausrechenbar (alle Fälle, Monat und Jahr)', faelle === 511 && !leck.length, leck.slice(0, 3));
  ck('[kl3-sprache] jede Anzeige passt zu den echten Zahlen', !fehlt.length, fehlt.slice(0, 3));
  const m2 = { '2026-01': monat([9, 1, 5]), '2026-02': monat([4, 4, 0]) }; ck('[kl3-sprache] zweiter Wert nur als „mindestens 3“, auch im Jahr nur Untergrenze', lies(m2, '2026-01').map((x) => x[1]).sort().join() === '9,mindestens 3,unter 3' && lies(m2, '2026 gesamt').find((x) => x[0] === 'Arabisch')[1] === 'mindestens 3', lies(m2, '2026 gesamt'));
  const m3 = { '2026-01': monat([1, 1, 1]), '2026-02': monat([10, 0, 0]) }; ck('[kl3-sprache] ohne passenden zweiten Wert: Monat ohne Aufteilung, Jahr nur Untergrenze', lies(m3, '2026-01').length === 1 && lies(m3, '2026-01')[0][1] === '3' && lies(m3, '2026 gesamt').find((x) => x[0] === 'Deutsch')[1] === 'mindestens 10', lies(m3, '2026 gesamt'));
  ck('[kl3-sprache] Gegenprobe: lauter Werte ab 3 bleiben genau', lies({ '2026-01': monat([9, 3, 5]) }, '2026 gesamt').map((x) => x[1]).sort().join() === '3,5,9');
  const pdf = JSON.stringify(S.pdfSeiten(m2, '2026', 1)); ck('[kl3-sprache] Jahresübersicht (PDF) zeigt dasselbe', /Arabisch: mindestens 3 im Jahr \(Jan mindestens 3\)/.test(pdf), pdf.slice(0, 900));
  ck('[kl3-sprache] Datei für die Leitung bleibt genau', JSON.parse(S.datei({ v: 1, an: true, g: 'abcdef12', m: m2 }, '2026-02')).m['2026-01']['sprache|ar'] === 5);
}

(async () => {
  // ---------- [kl3-frist] ----------
  const heute = new Date(), iso = (n) => new Date(heute.getFullYear(), heute.getMonth(), heute.getDate() + n, 12).toISOString().slice(0, 10), de = (i) => i.split('-').reverse().join('.'); // testguete: ok die App rechnet hier mit dem echten Datum, alle Tage sind relativ dazu
  const FEST = `Jobcenter Musterstadt\nDatum: ${de(iso(-3))}\nBitte reichen Sie die Unterlagen bis zum ${de(iso(20))} ein.`, DAUER = `Jobcenter Musterstadt\nDatum: ${de(iso(-12))}\nBitte reichen Sie die Unterlagen innerhalb von zwei Wochen ein.`;
  const mem = { 'lotse.ack': '1' }, liste = () => JSON.parse(mem['lotse.fristliste'] || '{"e":[]}').e; let s = null;
  const neu = async () => { const alt = s ? s.w : null; s = K.seite(mem, { fassung: 'start' }); if (alt) alt.close(); await K.warte(250); };
  const kasten = (text) => { const b = s.w.FristenOrdner.briefKnopf(text, 'mit', 'jc'); s.d.body.appendChild(b); return { b, feld: b.querySelector('input[type=date]'), merken: async () => { b.querySelector('.fri-merken-btn').click(); await K.warte(40); } }; };
  for (const [name, text, tag] of [['fester Tag', FEST, iso(24)], ['Dauer', DAUER, iso(-1)]]) for (const vorher of [true, false]) {
    delete mem['lotse.fristliste']; await neu(); let k = kasten(text); await k.merken(); const alt = liste(); await neu();
    ck(`[kl3-frist] ${name}: Vorbedingung, Frist nach dem Neuladen da, kein Brieftext gespeichert`, alt.length === 1 && liste().length === 1 && !/Unterlagen|Musterstadt/.test(mem['lotse.fristliste']), liste());
    k = kasten(text); if (vorher) { await k.merken(); ck(`[kl3-frist] ${name}: noch einmal gemerkt → weiter eine Frist`, liste().length === 1 && liste()[0].id === alt[0].id, liste()); }
    k.feld.value = tag; await k.merken();
    ck(`[kl3-frist] ${name}, ${vorher ? 'erst noch einmal gemerkt' : 'gleich'} berichtigt → eine Frist, die neue`, liste().length === 1 && liste()[0].bis !== alt[0].bis, liste());
    k.b.querySelector('.msg button').click(); await K.warte(40); ck(`[kl3-frist] ${name}: „Rückgängig“ holt die alte zurück`, liste().length === 1 && liste()[0].id === alt[0].id, liste());
    ck(`[kl3-frist] ${name}: keine Skriptfehler`, !s.errors.length, s.errors.slice(0, 2));
  }
  { // Gegenprobe: anderer Brief mit demselben Tag, nach dem Neuladen
    delete mem['lotse.fristliste']; await neu(); await kasten(FEST).merken(); const alt = liste(); await neu();
    const k = kasten(FEST.replace('die Unterlagen', 'den Mietvertrag')); await k.merken(); k.feld.value = iso(24); await k.merken();
    ck('[kl3-frist] Gegenprobe: anderer Brief, gleicher Tag → seine Frist bleibt', liste().length === 2 && liste().some((x) => x.id === alt[0].id), liste());
  }
  { // Gegenprobe: im Ordner berichtigt, Brief unverändert noch einmal gemerkt → nichts still ersetzen
    delete mem['lotse.fristliste']; await neu(); await kasten(FEST).merken(); const j = JSON.parse(mem['lotse.fristliste']); j.e[0].basis.fest = j.e[0].bis = iso(15); mem['lotse.fristliste'] = JSON.stringify(j); await neu();
    await kasten(FEST).merken(); ck('[kl3-frist] Gegenprobe: früher berichtigte Frist wird vom unveränderten Brief nicht ersetzt', liste().some((x) => x.bis === iso(15)), liste());
  }
  { // Ein Brief, zwei Fristen: Termin gemerkt, neu geladen, Unterlagen-Frist aus demselben Brief mit geändertem Tag → der Termin bleibt (Prüfer 26.12.2026)
    const T = `Jobcenter Musterstadt\nDatum: ${de(iso(-3))}\nBitte kommen Sie zum Termin am ${de(iso(16))} um 10 Uhr.\nBitte reichen Sie die Unterlagen bis zum ${de(iso(9))} ein.`, k2 = (art) => { const b = s.w.FristenOrdner.briefKnopf(T, art, 'jc'); s.d.body.appendChild(b); return { feld: b.querySelector('input[type=date]'), merken: async () => { b.querySelector('.fri-merken-btn').click(); await K.warte(40); } }; };
    for (const [a, b] of [['termin', 'mit'], ['mit', 'termin']]) { delete mem['lotse.fristliste']; await neu(); await k2(a).merken(); const alt = liste(); await neu(); const k = k2(b); k.feld.value = iso(12); await k.merken(); ck(`[kl3-frist] ein Brief, zwei Fristen (${a}, dann ${b} berichtigt): beide da`, alt.length === 1 && liste().length === 2 && liste().some((x) => x.id === alt[0].id), liste()); }
  }
  s.w.close(); ende();
})();
