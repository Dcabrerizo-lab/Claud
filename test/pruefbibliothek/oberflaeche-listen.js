#!/usr/bin/env node
// Prüfbibliothek Oberfläche – Listen mit 0 und 50 Einträgen (Auftrag David 12.12.2026; Entwurfs-Prüfliste Nr. 2 „Mengen 0 – 1 – 50“).
// Marke [pb-listen]. Je Fassung (Start, Voll, Pflege) die Listen Fristen, Meine Anträge und Vorgänge leer und voll (Fristen 50 = Höchstzahl
// in src/fristen.js MAX, Anträge alle Leistungen, Vorgänge 50) mit langen Titeln/Namen öffnen und prüfen:
//   - leer: kein leerer Kasten (Rahmen/Fläche ohne Text), ein Hinweis statt nichts
//   - voll: Einträge sichtbar (alle oder „mehr zeigen“), ab 8 Einträgen eine Suche/Filter (Entwurfs-Prüfliste Nr. 2: „fehlende Suche“)
//   - beides: alle Seiten-Prüfungen aus seiten.js (Überlauf, Tippziele, verdeckt, rohe Schlüssel/NaN, Anrede …), axe, Skriptfehler
// Fassungen ohne eine Liste (Vorgänge nicht in der Start-Version; „Meine Anträge“ nicht in Pflege & Rente, dort nur die Antragsmappe) werden übersprungen und im Bericht genannt.
// Aufruf: node test/pruefbibliothek/oberflaeche-listen.js [start,voll,pflege]
'use strict';
const P = require('./seiten.js');
const FS = P.fassungenAusArgs(process.argv.slice(2));

const tag = (n) => { const d = new Date(Date.now() + n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const LANG = 'Donaudampfschifffahrtskapitänsmütze';
const fristen = (n) => JSON.stringify({ v: 1, e: Array.from({ length: n }, (_, i) => (i % 5 === 0
  ? { id: 'pb' + i, art: 'wid', stelle: ['jc', 'wg', 'fk', 'pk', 'sa'][i % 5] || 'jc', basis: { datum: tag(-10 - i), zugang: tag(-8 - i) }, neu: i }
  : { id: 'pb' + i, art: 'eigen', titel: 'PB-Frist ' + i + ' ' + LANG + ' mit langem Titel zum Testen', basis: { fest: tag(i - 5) }, neu: i })) });
const KARTEN = require('../karten.js');
// Anträge: erkannt am Knopf „Aus der Liste nehmen“ je Eintrag (ant.entfernen)
const antraege = (n) => JSON.stringify({ v: 1, a: Object.fromEntries(KARTEN.slice(0, n).map((id, i) => [id, { s: ['vor', 'ab', 'bescheid', 'wid'][i % 4], ab: tag(-30 - i), bescheid: i % 4 >= 2 ? tag(-10) : null, wid: i % 4 === 3 ? tag(-5) : null }])) });
const vorgaenge = (n) => { const liste = Array.from({ length: n }, (_, i) => ({ id: 'pb' + String(i).padStart(10, '0'), name: ('PB ' + i + ' ' + LANG).slice(0, 24), erstellt: 1, geaendert: 1000 + i, daten: i ? {} : null })); return JSON.stringify({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: liste[0].id, liste } }); };

// Wo steht die Liste je Fassung? hash + Klickweg (Voll/Pflege: „Meine Anträge“ erst mit Ergebnis im Ordner, darum mit Haushalt); marke = Text, an dem Einträge erkannt werden
const LISTEN = [
  { id: 'fristen', name: 'Fristen', schluessel: 'lotse.fristliste', daten: fristen, voll: 50, marke: 'PB-Frist', wo: { start: { hash: 'ordner', klick: ['?#or-fristen, #or-fristliste'] }, voll: { hash: 'ordner', klick: ['?#or-fristen, #or-fristliste'] }, pflege: { hash: 'ordner', klick: ['?#or-fristen, #or-fristliste'] } } },
  { id: 'antraege', name: 'Meine Anträge', schluessel: 'lotse.antraege', daten: antraege, voll: KARTEN.length, marke: 'Aus der Liste nehmen', wo: { start: { hash: 'ordner', klick: ['?#or-antraege, #or-ant-naechst'] }, voll: { hash: 'ordner', haushalt: true, klick: ['#or-antraege'] } } },
  { id: 'vorgaenge', name: 'Vorgänge', schluessel: 'lotse.vorgaenge', daten: vorgaenge, voll: 50, marke: 'PB ', wo: { voll: { hash: 'ordner' }, pflege: { hash: 'ordner' } } }
];

function listenPruefung(opt) {
  const out = [];
  const sichtbar = (e) => { const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && !e.closest('[hidden]'); };
  const wurzel = document.querySelector('.ansicht:not([hidden])') || document.body;
  // leerer Kasten: sichtbarer Kasten mit Rahmen oder eigener Fläche, mindestens 40 px hoch, ohne Text und ohne Bedienelement/Bild
  [...wurzel.querySelectorAll('div, section, ul, ol, li, article, fieldset')].filter(sichtbar).forEach((e) => {
    const c = getComputedStyle(e), r = e.getBoundingClientRect();
    const kasten = (parseFloat(c.borderTopWidth) > 0 && c.borderTopStyle !== 'none') || (c.backgroundColor !== 'rgba(0, 0, 0, 0)' && c.backgroundColor !== getComputedStyle(e.parentElement).backgroundColor);
    if (!kasten || r.height < 40 || r.width < 60) return;
    if ((e.innerText || '').trim() || e.querySelector('button, a, input, select, img, svg, canvas, textarea')) return;
    out.push({ art: 'leer', text: 'leerer Kasten ohne Text: ' + e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/)[0] : '') + ' (' + Math.round(r.width) + '×' + Math.round(r.height) + ' px)' });
  });
  const text = wurzel.innerText || '';
  const n = opt.marke ? text.split(opt.marke).length - 1 : 0;
  const mehr = [...wurzel.querySelectorAll('button, summary, a')].filter(sichtbar).some((b) => /mehr|alle (anzeigen|zeigen)|weitere/i.test(b.innerText || ''));
  const suche = [...wurzel.querySelectorAll('input[type=search], input[type=text], [role=searchbox]')].some(sichtbar);
  return { funde: out, n, mehr, suche, woerter: text.split(/\s+/).filter(Boolean).length };
}

// Listen laden aus dem verschlüsselten Speicher (asynchron): warten, bis sich der Text 2-mal hintereinander nicht mehr ändert (höchstens 5 s)
async function ruhig(s) {
  for (let i = 0, alt = -1, gleich = 0; i < 20 && gleich < 2; i++) { await s.page.waitForTimeout(250); const l = await s.page.evaluate(() => document.body.innerText.length); gleich = l === alt ? gleich + 1 : 0; alt = l; }
}

(async () => {
  const t0 = Date.now();
  P.pruefeDist(FS);
  const sm = P.sammler('pb-listen', 'Prüfbibliothek Oberfläche – Listen mit 0 und 50 Einträgen');
  const browser = await P.starte();
  for (const f of FS) {
    const t1 = Date.now(), F = P.FASSUNGEN[f];
    const s = await P.sitzung(browser, f, { breite: 390, sprache: 'de' });
    const ohne = [];
    let n = 0;
    for (const L of LISTEN) {
      const wo = L.wo[f];
      if (!wo) { ohne.push(L.name); continue; }
      for (const menge of [0, L.voll]) {
        const seite = { seite: L.name + ' (' + menge + ')', hash: wo.hash, weg: [], speicher: Object.assign({}, wo.haushalt ? P.MIT_HH : {}, menge ? { [L.schluessel]: L.daten(menge) } : {}) };
        const r = await P.geheZu(s, seite).catch((e) => ({ ok: false, grund: String(e.message).split('\n')[0] }));
        if (!r.ok) { sm.fund(f, seite.seite, { art: 'karte', text: 'Liste nicht erreichbar: ' + r.grund }); continue; }
        // erst warten, bis die Listen aus dem Speicher geladen sind, dann zur Unterseite (ein Tippen vor dem Laden ist ein anderer Fall)
        await ruhig(s);
        let fehlt = '';
        for (const k of wo.klick || []) { const opt = k[0] === '?', sel = opt ? k.slice(1) : k; await s.page.waitForSelector(sel, { state: 'visible', timeout: 2000 }).catch(() => {}); if (!(await P.klick(s, { sel })) && !opt) { fehlt = sel; break; } }
        if (fehlt) { sm.fund(f, seite.seite, { art: 'karte', text: 'Liste nicht erreichbar: Element fehlt: ' + fehlt }); continue; }
        await ruhig(s);
        n++;
        await s.page.evaluate((src) => { window.__pbPruefe = new Function('return (' + src + ')')(); }, P.pruefeSeite.toString());
        const e = await s.page.evaluate((o) => window.__pbPruefe(o), { tipp: F.tipp, anrede: F.anrede, sprache: 'de', fach: [], startseite: false });
        e.funde.filter((b) => b.art !== 'sackgasse').forEach((b) => sm.fund(f, seite.seite, b));
        (await P.bild(s)).forEach((b) => (b.art === 'hinweis' ? sm.hinweis(f, seite.seite, 'gekürzt', b.text) : sm.fund(f, seite.seite, b)));
        (await P.axe(s).catch(() => [])).forEach((b) => sm.fund(f, seite.seite, b));
        const l = await s.page.evaluate(listenPruefung, { marke: L.marke });
        l.funde.forEach((b) => sm.fund(f, seite.seite, b));
        if (menge) {
          if (L.marke && l.n === 0) sm.fund(f, seite.seite, { art: 'liste', text: L.name + ': keiner der ' + menge + ' gespeicherten Einträge sichtbar' });
          else if (L.marke && l.n < Math.min(menge, 8) && !l.mehr) sm.fund(f, seite.seite, { art: 'liste', text: L.name + ': nur ' + l.n + ' von ' + menge + ' Einträgen sichtbar, kein „mehr zeigen“' });
          if (!l.suche) sm.fund(f, seite.seite, { art: 'suche', text: L.name + ': ' + menge + ' Einträge ohne Suche/Filter (Entwurfs-Prüfliste Nr. 2)' });
          sm.hinweis(f, seite.seite, 'menge', L.name + ': ' + l.n + ' von ' + menge + ' Einträgen auf der Seite, Seite ' + l.woerter + ' Wörter');
        }
        if (s.fehler.length) { [...new Set(s.fehler)].forEach((x) => sm.fund(f, seite.seite, { art: 'fehler', text: x })); s.fehler.length = 0; }
      }
    }
    await s.ctx.close();
    sm.gelaufen(f);
    sm.lauf(F.name + ': ' + n + ' Listenansichten in ' + P.zeit(t1) + (ohne.length ? ' (gibt es nicht: ' + ohne.join(', ') + ')' : ''));
  }
  await browser.close();
  sm.lauf('Gesamtdauer ' + P.zeit(t0));
  process.exit(sm.ende());
})().catch((e) => { console.error(e); process.exit(2); });
