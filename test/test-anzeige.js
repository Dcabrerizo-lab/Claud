// Anzeige = Rechnung: Zufallshaushalte laufen durch die echte Oberfläche (dist, JSDOM), in allen 13 Sprachen.
// Geprüft wird, dass jede Karte genau die Einstufung, Überschrift und den Text (mit allen Beträgen) zeigt, die die Rechnung
// ergibt, in der richtigen Reihenfolge, und dass nirgends Kaputtes steht (NaN, undefined, {platzhalter}, negative Beträge, Rohschlüssel).
// Aufruf: node test/test-anzeige.js [Anzahl Haushalte, Standard 240]
const { lcg } = require('./zufall.js'); // exakter 32-Bit-Zufall (01.12.2026), vorher Gleitkomma mit Periode 10.466
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');
const I18N = require('../dist/i18n-start.js');
const Fmt = require('../src/fmt.js');
const Rules = require('../src/rules.js');
const N = Number(process.argv[2]) || 240;
const LANGS = ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'];
const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'solo-start.html'), 'utf8');
const fehler = [];
const errors = [];
// Beratungsmodus nur mit gültiger Profi-Lizenz (13.12.2026): Testlizenz gespeichert, App erst nach dem Erzeugen der Lizenz starten
const { testLizenzen, webcrypto } = require('./profi-testlizenz.js');
let dom, w, d;

// Zufall mit festem Startwert (Fehler sind reproduzierbar)
let seed = Number(process.env.ANZEIGE_SEED) || 4711; // andere Zufallsfälle: ANZEIGE_SEED=<Zahl>
const rnd = () => { seed = lcg(seed); return seed / 2147483648; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const geld = (max, schritt) => Math.round(rnd() * max / schritt) * schritt;
function haushalt() {
  const adults = rnd() < 0.6 ? 1 : 2, kids = pick([0, 0, 1, 2, 3]), young = pick([0, 0, 0, 1]);
  const kidsU6 = kids ? Math.floor(rnd() * (kids + 1)) : 0;
  const art = () => pick(['lohn', 'lohn', 'rente', 'alg', 'kg', 'eg', 'wfbm', 'ohne', 'selbst']);
  const ek1Art = art(), ek2Art = adults === 2 ? art() : '';
  const b1 = ek1Art === 'ohne' ? '' : geld(4500, 10), b2 = ek2Art && ek2Art !== 'ohne' ? geld(3000, 10) : '';
  const netto = (b) => (b === '' ? '' : (rnd() < 0.3 ? '' : Math.round(b * (0.6 + rnd() * 0.25))));
  return {
    adults, kids, kidsU6, kids14: kids - kidsU6 > 0 ? Math.floor(rnd() * (kids - kidsU6 + 1)) : 0, young,
    ek1Art, ek1Brutto: b1, ek1Netto: netto(b1), ek2Art, ek2Brutto: b2, ek2Netto: netto(b2),
    miete: rnd() < 0.1 ? '' : geld(1600, 10), mietstufe: pick(['', '1', '2', '3', '4', '5', '6', '7']),
    vermoegen: rnd() < 0.1 ? '' : pick([0, 2000, 8000, 15000, 40000, 90000]),
    gebJahr: pick(['', 1940, 1955, 1960, 1975, 1990, 2003]), bundesland: pick(['', 'BY', 'BY', 'NW', 'BE', 'HE', 'SN']),
    unterhalt: kids && rnd() < 0.3 ? geld(800, 10) : '', unterhaltFehlt: kids > 0 && rnd() < 0.4, kinder12: kids > 0 && rnd() < 0.3,
    kindEink: kids + young > 0 && rnd() < 0.2 ? geld(1000, 10) : '',
    uzBetrag: rnd() < 0.15 ? geld(900, 10) : '', uzAn: pick(['', 'k1', 'k2', 'ex', 'exk']), uzTitel: rnd() < 0.5,
    arbeitSit: pick(['', '', '', 'arbeitslos', 'krank']), algZeit: rnd() < 0.7, algMonate: pick(['', '12', '24', '36']),
    krankWochen: pick(['', 'unter6', 'laeuft', 'ende']), lohnVorher: pick(['', 1500, 2800, 4500, 7000]),
    baby: pick(['', '', '', 'bald', 'da']), egVor: pick(['', 0, 900, 2000]), egKinder: pick(['', '', '2', '3']), egNach: pick(['', '', 600, 2500]), aufenthalt: rnd() < 0.05 ? 'asyl' : rnd() < 0.08 ? 'eu' : '',
    ausbildung: pick(['', '', '', 'ich', 'kind', 'kindBetrieb']), pflegegrad: pick(['', '', '', 'antrag', '1', '2', '3', '5']),
    bhPerson: pick(['', '', '', 'ich', 'minder', 'erwVor25', 'erwNach25']), gdb: pick(['', '', '50', '80', '100', 'antrag']),
    blind: pick(['', '', '', '', 'blind', 'hoch']), emStd: pick(['', '', '', 'unter3', '3bis6', 'unklar']),
    schwanger: rnd() < 0.05, warmwasser: rnd() < 0.1,
    wohnart: rnd() < 0.1 ? 'eigentum' : '', hhAndere: pick(['', '', '', 'wg', 'verwandte']), autoWert: pick(['', '', 7000, 20000]), autoBraucht: rnd() < 0.3,
    euArbeit: pick(['', 'ja', 'nein']), euJahre: pick(['', 'unter5', 'ab5']),
    bezug: rnd() < 0.15 ? { [pick(['grundsicherungsgeld', 'sozialamt', 'wohngeld', 'kiz', 'kindergeld'])]: true } : {}
  };
}

// Erwarteter Text einer Karte, unabhängig von der App aus den Sprachdateien gebaut
// Beratungsmodus aus (Laienansicht): Paragrafen in Klammern ausgeblendet; an: Text unverändert. Jeder zweite Haushalt mit Beratungsmodus.
let beratung = false;
function text(lang, key, p) {
  const s0 = textRoh(lang, key, p);
  return s0 == null || beratung ? s0 : Fmt.ohnePara(s0);
}
function textRoh(lang, key, p) {
  const dl = I18N[lang] || I18N.de;
  let s = Object.prototype.hasOwnProperty.call(dl, key) ? dl[key] : (Object.prototype.hasOwnProperty.call(I18N.de, key) ? I18N.de[key] : null);
  if (s == null) return null; // Schlüssel fehlt: wird als Fehler gemeldet
  const rtl = dl['meta.dir'] === 'rtl';
  s = s.replace(/\{eur:(\d+(?:\.\d+)?)\}/g, (m, n) => Fmt.euro(Number(n), lang, rtl));
  if (p) s = s.replace(/\{(\w+)\}/g, (m, k) => (!Object.prototype.hasOwnProperty.call(p, k) ? m : (p[k] && typeof p[k] === 'object' && 'eur' in p[k] ? Fmt.euro(p[k].eur, lang, rtl) : typeof p[k] === 'number' && p[k] % 1 !== 0 ? Fmt.zahl(p[k], lang) : p[k])));
  return s;
}
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
const melde = (art, info) => { if (fehler.filter((f) => f.art === art).length < 3) fehler.push({ art, info }); else fehler.push({ art }); };

// Kaputtes auf dem Bildschirm
const KAPUTT = [/\bNaN\b/, /\bundefined\b/, /\bInfinity\b/, /\bnull\b/, /\[object Object\]/, /\{[a-zA-Z]\w*(:\d+)?\}/, /[-−]\s?\d[\d.,]*\s?€|€\s?[-−]\d/, /(^|\s)(t|h|lvl|s|u|z|n|steps|plan|zuk|uz)\.[a-zA-Z][\w.]*\b/];

let geprueft = 0, karten = 0;
const t0 = Date.now();
// Nach jeder Seite einmal die Ereignisschleife laufen lassen: sonst bleiben MutationObserver-Einträge (und mit ihnen alle alten
// Kartenknoten) liegen, bis die Schleife endet – in CI über 4 GB Speicher (SIGABRT, 01.12.2026). Geprüft wird genau dasselbe.
const luft = () => new Promise((r) => setImmediate(r));
(async () => {
const TL = await testLizenzen();
dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + TL.html(html) + '</body></html>', {
  runScripts: 'dangerously', pretendToBeVisual: true,
  beforeParse(w) { // eslint-disable-line no-shadow
    w.__SOLO_TEST__ = true;
    w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
    const mem = { 'lotse.profi': TL.gueltig };
    Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
    Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
    w.addEventListener('error', (e) => errors.push(e.message));
  }
});
w = dom.window; d = w.document;
for (let k = 0; k < 300 && !(w.SoloProfi && w.SoloProfi.frei()); k++) await new Promise((r) => setTimeout(r, 10));
for (let i = 0; i < N; i++) {
  const e = haushalt();
  const langs = i % 12 === 0 ? LANGS : [LANGS[i % LANGS.length]];
  const kinderHH = (x) => { const z = Rules.haushaltZahlen(x); return z.kids + z.young; };
  for (const lang of langs) {
    await luft();
    w.__solo.lang(lang);
    beratung = i % 2 === 1; w.__solo.beratung(beratung);
    w.__solo.set(e);
    geprueft++;
    const roh = w.__solo.eval(), out = Rules.hoechstens(roh); // Anzeige: Unterhalt nicht beantwortet → „bis etwa“ (eigene Prüfung: [unterhalt-bis])
    const dl = I18N[lang];
    const fall = { lang, e: JSON.stringify(e).slice(0, 400) };
    // Reihenfolge und Vollständigkeit: erst alles Zutreffende, dann die „nein“ im aufklappbaren Bereich (unpassende Leistungen für besondere Lagen zuletzt); Landesleistungen außerhalb des Landes gar nicht
    // Seit 28.12.2026 je Stufe eine Liste (wahrscheinlich, möglich, schon vorhanden), darin die Reihenfolge der Rechnung; danach die unpassenden
    const alleReihe = w.__solo.reihe(out.results, out.wege || null), stufeVon = Object.fromEntries(out.results.map((r) => [r.id, r.level]));
    const genannt = (id) => Number(!!d.querySelector('#gr-genannt > #c-' + id)); // oben genannte mögliche Hilfen stehen vor den übrigen, sonst gleiche Reihenfolge
    const erwartet = ['ja', 'vielleicht', 'na'].flatMap((l) => out.results.filter((r) => r.level === l && !(r.id === 'rundfunk' && r.an)).map((r) => r.id).sort((x, y) => genannt(y) - genannt(x))).concat(alleReihe.filter((id) => stufeVon[id] === 'nein'));
    const ist = [...d.querySelectorAll('#cards article.card')].map((a) => a.getAttribute('data-id'));
    if (ist.join() !== erwartet.join()) melde('Karten fehlen oder Reihenfolge falsch', { ...fall, ist: ist.join(), erwartet: erwartet.join() });
    // Unabhängig von der App-Funktion: jede Leistung genau einmal, alle passenden vor allen unpassenden
    const gekoppelt = (r) => r.id === 'rundfunk' && !!r.an; // Zeile bei der Leistung, die befreit, statt eigener Karte ([rf-koppeln])
    if (out.results.some(gekoppelt) !== !!d.querySelector('#cards .karte-rf')) melde('Rundfunkbeitrag: weder Karte noch Zeile oder beides', { ...fall, ist: ist.join() });
    const ids = out.results.filter((r) => !(r.level === 'nein' && r.hl === 'land') && !gekoppelt(r)).map((r) => r.id).sort().join(), lv = Object.fromEntries(out.results.map((r) => [r.id, r.level]));
    if ([...ist].sort().join() !== ids) melde('Karten fehlen oder doppelt', { ...fall, ist: ist.join() });
    for (const r of out.results) if (r.level === 'nein' && r.hl === 'land' && d.getElementById('c-' + r.id)) melde('Landesleistung außerhalb des Landes angezeigt', { ...fall, id: r.id });
    const ersteNein = ist.findIndex((id) => lv[id] === 'nein');
    if (ersteNein >= 0 && ist.slice(ersteNein).some((id) => lv[id] !== 'nein')) melde('Passende Karte steht bei den unpassenden', { ...fall, ist: ist.join() });
    for (const r of out.results) {
      karten++;
      const a = d.getElementById('c-' + r.id);
      if (!a) continue;
      const pill = a.querySelector('.pill');
      if (!pill.classList.contains(r.level)) melde('Einstufung (Farbe) passt nicht', { ...fall, id: r.id, ist: pill.className, soll: r.level });
      if (norm(pill.textContent).indexOf(norm(dl['lvl.' + r.level])) < 0) melde('Einstufung (Text) passt nicht', { ...fall, id: r.id, ist: pill.textContent });
      let h2 = text(lang, 'h.' + r.hl);
      // Passende Leistung: zweite Zeile = besonderer Grund (falls nicht nur „wahrscheinlich/möglich“) · ungefährer Betrag (falls berechnet) · Art der Stelle
      if (h2 != null && (r.level === 'ja' || r.level === 'vielleicht')) {
        const BK = { 'schaetz.eins': 'karte.betrag.eins', 'schaetz.spanne': 'karte.betrag.spanne', 'schaetz.bis': 'karte.betrag.bis', 'schaetz.mind': 'karte.betrag.mind' };
        const teile = [];
        if (r.hl !== 'ja' && r.hl !== 'vielleicht') teile.push(h2);
        const b = r.tx.find((x) => BK[x[0]]);
        if (b) teile.push(text(lang, BK[b[0]], b[1]));
        // Kindergeld: fester Betrag für alle Kinder (259 € je Kind) in der Kopfzeile (UX-Prüfung 21.11.2026)
        // Kinder wie im Check (Rules.haushaltZahlen = derive: „Baby ist da“ zählt als Kind; Prüfrunde 5 F3, vorher Rohwert e.kids)
        else if (r.id === 'kindergeld' && r.level === 'ja' && r.tx[0][0] === 'kindergeld.ja' && kinderHH(e) > 0) teile.push(text(lang, 'karte.betrag.fest', { a: { eur: r.tx[0][1].kg.eur * kinderHH(e) } }));
        // Pflegegeld nach Pflegegrad und Blindengeld ohne Abzug: der Betrag aus dem Kartentext steht auch in der Zeile (28.12.2026)
        else if (r.level === 'ja' && r.id === 'pflege' && r.tx[0][0] === 'pflege.pg2') teile.push(text(lang, 'karte.betrag.fest', { a: r.tx[0][1].geld }));
        else if (r.level === 'ja' && r.id === 'blindengeld' && r.tx[0][0] === 'blindengeld.blind' && !r.tx.some((x) => x[0] === 'blindengeld.pflege')) teile.push(text(lang, 'karte.betrag.fest', { a: r.tx[0][1].betrag }));
        const zl = Rules.zustLand(r.id, e.bundesland);
        if (zl) teile.push(zl); else if (Object.prototype.hasOwnProperty.call(I18N.de, 'zu.' + r.id)) teile.push(text(lang, 'zu.' + r.id));
        if (teile.length) h2 = teile.join(' · ');
        // „Möglich · Angaben fehlen noch“: die Karte nennt die fehlenden Angaben (UX-Benchmark 1.12.2026)
        const fehlt = r.hl === 'angabeFehlt' ? r.tx.map((x) => x[0]).filter((k) => /^fehlt\.(einkommen|vermoegen|miete|unterhalt)$/.test(k)).map((k) => text(lang, 'erg.f.' + k.slice(6))) : [];
        if (fehlt.length) h2 = text(lang, 'erg.fehlt', { liste: fehlt.join(', ') });
      }
      if (h2 == null) melde('Überschrift fehlt in der Sprachdatei', { ...fall, key: 'h.' + r.hl });
      else if (norm(a.querySelector('.head2').textContent) !== norm(h2)) melde('Überschrift passt nicht', { ...fall, id: r.id, ist: a.querySelector('.head2').textContent, soll: h2 });
      const teile = r.tx.map((x) => text(lang, 't.' + x[0], x[1]));
      const fehltKey = r.tx.filter((x, j) => teile[j] == null).map((x) => 't.' + x[0]);
      if (fehltKey.length) { melde('Text fehlt in der Sprachdatei', { ...fall, id: r.id, keys: fehltKey.join() }); continue; }
      // Aufgeklappte Karte: Kernsatz sichtbar, alle weiteren Sätze unter „Mehr dazu“ (UX-Prüfung 21.11.2026)
      const txt = a.querySelector('.body');
      const body = txt && { textContent: [...txt.querySelectorAll('.txt .kern, .karte-details .punkte > li')].map((x) => x.textContent).join(' ') };
      const soll = teile;
      if (!body || norm(body.textContent) !== norm(soll.join(' '))) melde('Kartentext passt nicht zur Rechnung', { ...fall, id: r.id, ist: body && body.textContent.slice(0, 300), soll: soll.join(' ').slice(0, 300) });
      // Jeder Betrag, für den der Text einen Platzhalter hat, steht so auf der Karte; Platzhalter des deutschen Textes gibt es auch in der Übersetzung
      r.tx.forEach((x) => {
        const roh = (l) => { const t2 = (I18N[l] || {})['t.' + x[0]]; return t2 == null ? I18N.de['t.' + x[0]] : t2; };
        const ph = (s2) => new Set((String(s2).match(/\{(\w+)\}/g) || []).map((m) => m.slice(1, -1)));
        const phDe = ph(roh('de')), phL = ph(roh(lang));
        phDe.forEach((k) => { if (!phL.has(k)) melde('Platzhalter fehlt in der Übersetzung', { ...fall, key: 't.' + x[0], k }); });
        Object.keys(x[1] || {}).forEach((k) => {
        const v = x[1][k];
        if (phL.has(k) && v && typeof v === 'object' && 'eur' in v) {
          if (!isFinite(v.eur) || v.eur < 0) melde('Betrag ungültig oder negativ', { ...fall, id: r.id, key: x[0], k, v: v.eur });
          const s = Fmt.euro(v.eur, lang, dl['meta.dir'] === 'rtl');
          if (body && norm(body.textContent).indexOf(norm(s)) < 0) melde('Betrag fehlt auf der Karte', { ...fall, id: r.id, key: x[0], betrag: s });
        }
        });
      });
    }
    // Beratungsmodus: Rechtsgrundlage in jeder Karte; Laienansicht: keine Rechtsgrundlage und kein Paragraf im Kartentext
    for (const r of out.results) {
      const a = d.getElementById('c-' + r.id); if (!a) continue;
      const rg = a.querySelector('.recht');
      if (beratung ? !(rg && rg.textContent.indexOf(r.recht) >= 0) : !!rg) melde('Rechtsgrundlage passt nicht zum Beratungsmodus', { ...fall, id: r.id, beratung });
      if (!beratung && /§|Art\. \d/.test(a.querySelector('.body').textContent)) melde('Paragraf in der Laienansicht', { ...fall, id: r.id, fund: a.querySelector('.body').textContent.match(/.{0,40}(§|Art\. \d).{0,20}/)[0] });
    }
    const hinweise = [...d.querySelectorAll('#gutWissen li, #together li')].map((x) => x.textContent).join(' ');
    if (!beratung && /§|Art\. \d/.test(hinweise)) melde('Paragraf in „Gut zu wissen“ oder „Beachten“ (Laienansicht)', { ...fall, fund: hinweise.slice(0, 200) });
    // Zählung oben = Karten
    const n = { ja: 0, vielleicht: 0 };
    out.results.forEach((r) => { if (r.level in n && !gekoppelt(r)) n[r.level]++; });
    const zahl = norm(d.getElementById('count').textContent);
    const sollZahl = norm([n.ja ? text(lang, 'c.ja', { n: n.ja }) : '', n.vielleicht ? text(lang, 'c.vielleicht', { n: n.vielleicht }) : ''].filter(Boolean).join(' · ') || text(lang, 'c.none'));
    if (zahl !== sollZahl) melde('Zählung oben passt nicht', { ...fall, ist: zahl, soll: sollZahl });
    // Hinweise „Das solltest du beachten“ = Rechnung
    const tog = [...d.querySelectorAll('#together li')].map((li) => norm(li.textContent));
    // Zwei Wege (Grundsicherungsgeld oder Wohngeld/Kinderzuschlag; Grundsicherung im Alter oder Wohngeld) stehen als Rahmen #wege über den Karten
    if (!!out.wege !== !!d.getElementById('wege')) melde('Rahmen „Entweder oder“ passt nicht zur Rechnung', { ...fall, soll: !!out.wege });
    // [erg-inhalt] Zuklappen und kürzen, nie weglassen (David 28.12.2026): Jede Leistung steht in der Liste ihrer Stufe, höchstens eine Gruppe davor zugeklappt
    const wVor = out.wege ? (out.wege.lage === 'aVor' ? 'a' : out.wege.lage === 'bUeblich' ? 'b' : '') : '';
    const LISTE = { ja: '#h-gr-ja + .erg-liste', vielleicht: ':is(#gr-genannt, #gr-vielleicht > .erg-liste)', na: '#gr-na > .erg-liste' }, je = { ja: 0, vielleicht: 0, na: 0 };
    for (const r of out.results) {
      if (!(r.level in LISTE) || gekoppelt(r)) continue; je[r.level]++;
      const a = d.getElementById('c-' + r.id); if (!a || !a.matches('#cards ' + LISTE[r.level] + ' > article')) { melde('[erg-inhalt] Leistung steht nicht in der Liste ihrer Stufe', { ...fall, id: r.id, stufe: r.level }); continue; }
      const zeile = norm(a.querySelector('summary').textContent); if (!zeile.replace(/\u00ad/g, '').includes(norm(r.name))) melde('[erg-inhalt] Name fehlt in der Zeile', { ...fall, id: r.id });
      if (norm(a.querySelector('.karte-stelle') ? a.querySelector('.karte-stelle').textContent : '') === '') melde('[erg-inhalt] Stelle fehlt', { ...fall, id: r.id });
      const hinten = out.wege && (out.wege.a.includes(r.id) ? 'b' : out.wege.b.includes(r.id) ? 'a' : ''), oder = a.querySelector('.weg-oder-z');
      if (!!oder !== !!(hinten && wVor !== (hinten === 'b' ? 'a' : 'b'))) melde('[erg-inhalt] „oder …“ an der falschen Zeile', { ...fall, id: r.id, wege: out.wege });
    }
    const titel = { ja: d.querySelector('#h-gr-ja > span'), vielleicht: d.querySelector('#h-gr-vielleicht > span') || d.querySelector('#gr-vielleicht > summary'), na: d.querySelector('#gr-na > summary') };
    for (const l of Object.keys(je)) if (je[l] ? !titel[l] || norm(titel[l].textContent) !== norm(text(lang, 'lvl.' + l)) + ' (' + je[l] + ')' : titel[l]) melde('[erg-inhalt] Zahl über der Liste passt nicht', { ...fall, stufe: l, soll: je[l], ist: titel[l] && titel[l].textContent });
    if (d.querySelector('#achtung details .wege-lage, details #together, details > #naechst, #wege details .weg-nicht')) melde('[erg-inhalt] Ernster Hinweis ist zugeklappt', fall);
    if (!je.ja && je.vielleicht && (!d.getElementById('gr-vielleicht') || !d.getElementById('gr-vielleicht').open)) melde('[erg-inhalt] Nur mögliche Hilfen, aber die Liste ist zu', fall);
    const obenId = d.querySelector('#naechst [data-antrag]'), obenK = obenId && obenId.getAttribute('data-antrag') && d.getElementById('c-' + obenId.getAttribute('data-antrag'));
    if (obenK && obenK.closest('details.erg-gruppe:not([open])')) melde('[erg-inhalt] Empfohlene Hilfe steckt in der zugeklappten Liste', { ...fall, id: obenK.id });
    // Was oben beim Namen steht (Überschrift und Satz im Kasten, ernste Hinweise, die zwei Wege), ist darunter sichtbar, auch wenn Angaben fehlen
    const obenT = [...d.querySelectorAll('#naechst h3, #naechst > p, #together li, #wege h4, #wege .wege-lage')].map((x) => norm(x.textContent)).join(' '), zuV = (id) => !!d.querySelector('#gr-vielleicht:not([open]) #c-' + id), weit = d.querySelector('#gr-genannt') && d.querySelector('#gr-vielleicht > summary');
    for (const r of out.results) if (r.level === 'vielleicht' && !gekoppelt(r) && zuV(r.id) && ((lang === 'de' && obenT.includes(norm(r.name))) || (out.wege && out.wege.a.concat(out.wege.b).includes(r.id)))) melde('[erg-inhalt] Oben genannte Hilfe steckt in der zugeklappten Liste', { ...fall, id: r.id });
    // „Am meisten bringt dir“ nie mit einem kleineren Betrag als an einer Zeile darunter (nur Deutsch: Zahlen lesen; „mindestens“ ist keine Obergrenze)
    const eur = (x) => Math.max(0, ...(x.match(/\d[\d.]*(?=\s*€)/g) || []).map((y) => Number(y.replace(/\./g, '')))), hMeist = d.querySelector('#naechst.mit-meist h3');
    if (lang === 'de' && hMeist && !/mindestens/.test(hMeist.textContent)) for (const x of d.querySelectorAll('.erg-h + .erg-liste .h2-b, #gr-vielleicht .h2-b')) if (eur(x.textContent) > eur(hMeist.textContent)) melde('[erg-inhalt] „Am meisten“ nennt weniger als eine Zeile darunter', { ...fall, oben: hMeist.textContent, zeile: x.closest('article').id + ' ' + x.textContent });
    if (weit && norm(weit.textContent) !== norm(text(lang, 'f.pickWeitere', { n: je.vielleicht - d.querySelectorAll('#gr-genannt > article').length }))) melde('[erg-inhalt] Zahl bei „Weitere Hilfen“ passt nicht', { ...fall, ist: weit.textContent });
    // Zugeklappte Zeilen zeigen nur den Betrag: „im Monat“ steht dann einmal über jeder Liste mit Beträgen
    for (const li of d.querySelectorAll('#h-gr-ja + .erg-liste, #gr-genannt, #gr-vielleicht > .erg-liste')) if (li.querySelector('.h2-b') && !(li.querySelector('.erg-mon-z') || (li.previousElementSibling && li.previousElementSibling.querySelector('.erg-mon')))) melde('[erg-inhalt] „im Monat“ fehlt über der Liste', { ...fall, liste: li.id || li.parentElement.id });
    // Offener Unterhalt entscheidet über den Unterhaltsvorschuss: steht auch oben, mit Knopf
    if (out.results.some((r) => r.level === 'vielleicht' && r.tx.some((x) => x[0] === 'fehlt.unterhalt')) && !(d.getElementById('naechst') && norm(d.getElementById('naechst').textContent).includes(norm(text(lang, 'erg.f.unterhalt'))))) melde('[erg-inhalt] Offener Unterhalt fehlt oben', fall);
    if (je.ja + je.vielleicht && d.querySelectorAll('#cards #mappeMake').length !== 1) melde('[erg-inhalt] „Antrag vorbereiten“ fehlt oder doppelt', fall);
    if (out.wege) {
      const wg = norm(d.getElementById('wege').textContent), w0 = out.wege, wn = (s) => (w0.rente ? text(lang, s === 'a' ? 'weg.rA' : w0.em ? 'weg.rBem' : 'weg.rB') : text(lang, s === 'b' ? 'weg.b' : w0.a.includes('kiz') ? (w0.a.includes('wohngeld') ? 'weg.a' : 'weg.aKiz') : 'weg.a0'));
      const muss = [wn('a'), wn('b'), text(lang, 'weg.mehr'), text(lang, 'weg.abgelehnt')].concat(w0.rente ? [] : [text(lang, w0.lage === 'wahl' ? 'weg.dringendWahl' : 'weg.dringend')], w0.aBetrag && w0.bBetrag ? [text(lang, 'weg.nichtZaehlen')] : [], wVor ? [text(lang, 'weg.pill')] : []);
      [w0.aBetrag, w0.bBetrag].forEach((b) => { if (b) muss.push(Fmt.euro((b.mind && !b.bis && b.lo.eur > 0 ? b.lo : b.hi).eur /* „mindestens“ nennt die untere Zahl */, lang, dl['meta.dir'] === 'rtl')); });
      muss.forEach((x) => { if (!wg.includes(norm(x))) melde('[erg-inhalt] Kasten „Entweder – oder“ unvollständig', { ...fall, fehlt: x, wege: w0 }); });
    }
    if (i % 12 < 2 && je.ja + je.vielleicht) { // Ergebnisblatt zum Mitgeben: alle Leistungen und alle ernsten Hinweise
      d.getElementById('ebOpen').click(); const eb = norm(d.getElementById('ebSeite').textContent).replace(/\u00ad/g, '');
      for (const r of out.results) if ((r.level === 'ja' || r.level === 'vielleicht') && !gekoppelt(r) && !eb.includes(norm(r.name))) melde('[erg-inhalt] Ergebnisblatt: Leistung fehlt', { ...fall, id: r.id });
      tog.concat(out.wege ? [norm(text(lang, 'weg.nichtZaehlen'))] : []).forEach((x) => { if (!eb.includes(x.replace(/\u00ad/g, ''))) melde('[erg-inhalt] Ergebnisblatt: Hinweis fehlt', { ...fall, hinweis: x }); });
      d.getElementById('ergBlatt').hidden = true; d.getElementById('app').classList.remove('pm');
    }
    const wegZ = out.wege ? (out.wege.rente ? 'z.gsaWg' : 'z.ggVsWg') : '';
    const KARTE = { 'z.wgKiz': ['wohngeld', 'kiz'], 'z.kgZuerst': ['kiz', 'kindergeld'], 'z.ggBezug': ['wohngeld', 'kiz', 'but'] }, ALLE = ['z.stichtag', 'z.verfahren', 'z.grenzen'];
    const sollTog = out.zusammen.filter((z) => z[0] !== wegZ && !KARTE[z[0]] && !ALLE.includes(z[0])).map((z) => norm(text(lang, z[0], z[1]) || '?' + z[0]));
    // Hinweise zu einer Leistung stehen in deren Karte, Hinweise für alle Anträge in „Gut zu wissen“
    for (const z of out.zusammen) for (const id of (KARTE[z[0]] || [])) { const a = d.getElementById('c-' + id); if (a && !norm(a.textContent).includes(norm(text(lang, z[0], z[1])))) melde('Hinweis fehlt in der Karte', { ...fall, id, hinweis: z[0] }); }
    const gut = [...d.querySelectorAll('#gutWissen li')].map((li) => norm(li.textContent)), sollGut = out.zusammen.filter((z) => ALLE.includes(z[0])).map((z) => norm(text(lang, z[0], z[1])));
    if (gut.join('|') !== sollGut.join('|')) melde('„Gut zu wissen“ passt nicht', { ...fall, ist: gut.join(' | ').slice(0, 200) });
    if (tog.join('|') !== sollTog.join('|')) melde('Hinweise „beachten“ passen nicht', { ...fall, ist: tog.join(' | ').slice(0, 200), soll: sollTog.join(' | ').slice(0, 200) });
    // Speichern und Laden: gespeicherter Stand ergibt nach dem Laden genau dasselbe Ergebnis
    if (i % 3 === 0) {
      w.__solo.speichern();
      const gesp = JSON.parse(w.localStorage.getItem('lotse.state') || 'null');
      const vorher = JSON.stringify(roh.results.map((r) => [r.id, r.level, r.tx]));
      if (!gesp || !gesp.s) melde('Speichern: kein Speicherstand', fall);
      else {
        w.__solo.set(gesp.s);
        const nachher = JSON.stringify(w.__solo.eval().results.map((r) => [r.id, r.level, r.tx]));
        if (nachher !== vorher) melde('Speichern und Laden ändert das Ergebnis', { ...fall, vorher: vorher.slice(0, 200), nachher: nachher.slice(0, 200) });
      }
    }
    // Kaputtes irgendwo im Ergebnis (Karten, Übersicht, Hinweise, Auswahl für die Antragsmappe)
    const alles = ['ergebnis', 'pick'].map((id) => d.getElementById(id)).filter(Boolean).map((x) => x.textContent).join('\n');
    KAPUTT.forEach((re) => { const m = alles.match(re); if (m) melde('Kaputte Anzeige: ' + re, { ...fall, fund: alles.slice(Math.max(0, m.index - 60), m.index + 60) }); });
  }
}
// [var-angaben] SoLo rechnet nicht mit Angaben, die nur SoLo Pflege & Rente fragt (pflegeOrt, emDauer, paarAlter; z. B. aus einer Weitergabe von
// der Pflege-App): Sie werden beim Laden und vor jeder Rechnung entfernt (ohneVarAngaben in src/app.js). Bis 12.12.2026 zeigten Karten mit
// pflegeOrt "heim" rohe Schlüssel (t.pflege.heim, t.hzp.heimKasse …), deren Texte nur die Pflege-App lädt (gefunden mit test/test-fallbibliothek-oberflaeche.js).
{
  w.__solo.lang('de');
  w.__solo.set({ adults: 2, kids: 0, gebJahr: 1950, pflegegrad: '3', pflegeOrt: 'heim', emStd: 'unter3', emDauer: 'ja', paarAlter: 'ja', miete: 600, vermoegen: 0, bezug: {} });
  const st = w.__solo.state(), h = w.__solo.eval().h;
  if (['pflegeOrt', 'emDauer', 'paarAlter'].some((k) => k in st) || h.pflegeHeim || h.paarAlter || h.emDauer) melde('[var-angaben] SoLo übernimmt Angaben, die nur die Pflege-App fragt', { pflegeOrt: st.pflegeOrt, emDauer: st.emDauer, paarAlter: st.paarAlter, pflegeHeim: h.pflegeHeim });
  const txt = d.getElementById('ergebnis').textContent;
  const roh = txt.match(/\bt\.(pflege|pflegeplus|hzp)\.heim\w*/);
  if (roh) melde('[var-angaben] Rohschlüssel nach Angaben aus der Pflege-App', roh[0]);
}
if (errors.length) melde('Skriptfehler', errors.slice(0, 3).join(' | '));

// Betragsformat je Sprache (Stichproben): Tausender, Cent, Eurozeichen
const FMT = { de: ['1.234 €', '242,70 €'], en: ['€1,234', '€242.70'], pl: ['1234 €', '242,70 €'] };
Object.keys(FMT).forEach((l) => { const a = Fmt.euro(1234, l), b = Fmt.euro(242.7, l); if (norm(a).replace(/\s/g, ' ') !== FMT[l][0].replace(/\s/g, ' ') && !(l === 'pl' && /^1\s?234\s?€$/.test(norm(a)))) melde('Betragsformat ' + l, { ist: a, soll: FMT[l][0] }); if (norm(b) !== FMT[l][1]) melde('Betragsformat ' + l + ' (Cent)', { ist: b, soll: FMT[l][1] }); });

const arten = {};
fehler.forEach((f) => { arten[f.art] = (arten[f.art] || 0) + 1; });
if (fehler.length) {
  console.log('FEHLER Anzeige-Test:');
  Object.keys(arten).forEach((a) => { console.log('- ' + a + ': ' + arten[a] + 'x'); const b = fehler.find((f) => f.art === a && f.info); if (b) console.log('  Beispiel: ' + JSON.stringify(b.info).slice(0, 900)); });
  process.exit(1);
}
console.log('[anzeige-rechnung] Anzeige-Test bestanden: ' + geprueft + ' Seiten (' + N + ' Haushalte, 13 Sprachen), ' + karten + ' Karten mit Einstufung, Überschrift, Text und jedem Betrag wie berechnet; Speichern und Laden ohne Änderung, keine kaputte Anzeige (' + Math.round((Date.now() - t0) / 1000) + ' s)');
process.exit(0);
})().catch((e) => { console.log('FEHLER', e && e.stack); process.exit(1); });
