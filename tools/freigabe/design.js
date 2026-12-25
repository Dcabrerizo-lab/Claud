#!/usr/bin/env node
// Freigabe-Prüfung 12 „Design-Einheitlichkeit“ (Auftrag David 05.12.2026, docs/FREIGABE-CHECKLISTE.md): öffnet die Hauptseiten einer App
// (390 px, hell und dunkel), sammelt die berechneten Stile (getComputedStyle) aller sichtbaren Elemente und meldet Ausreißer:
//   - Farben: jede Schrift-, Hintergrund- und Randfarbe muss aus der Palette in :root stammen (src/template.html, „alle Farben der App stehen
//     hier“, docs/FARBEN.md). Erlaubt sind auch dieselbe Farbe mit Transparenz und Mischungen zweier Palettenfarben (color-mix, Abstufungen).
//     Farbe außerhalb → Befund (rot).
//   - Knöpfe: gleiche Knopfart (Klassen btn, btn ghost, chip, linkbtn, sk, weg, zeile …) muss gleich aussehen (Rundung, Schriftgröße/-stärke,
//     Mindesthöhe). Mehrere Fassungen einer Knopfart → Hinweis (gelb), mit Beispielen.
//   - Karten: Rundungen der Kartenarten (card, sk, zeile, fieldset, details …) → wie Knöpfe.
//   - Schriftstufen: Schriftgrößen, die nur sehr selten vorkommen (weniger als 3 Elemente und mehr als 1 px von jeder häufigen Stufe weg) → Hinweis.
//   - Abstände: Innenabstände von Knöpfen und Karten, die nicht auf dem 2-px-Raster liegen und selten sind → Hinweis.
// Bewusste Ausnahmen stehen begründet in AUSNAHMEN (unten): eigene Knopf-/Kartenart, nur Form vergleichen oder gar nicht vergleichen.
//   Erst CSS angleichen; eine Ausnahme nur, wenn der Unterschied gewollt ist (Hauptaktion, Textlink, kompakte Liste …).
// Aufruf: node tools/freigabe/design.js [--datei sozialleistungslotse.html|solo-pflege.html] [--aus <Ordner>]
// Rückgabe: 0 grün, 1 rot, 3 gelb, 2 Fehler. Bericht: <aus>/design-<app>.md und .json
/* global window, document, getComputedStyle */
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const WURZEL = path.join(__dirname, '..', '..');
const DATEI = arg('datei', 'sozialleistungslotse.html');
const APP = 'file://' + path.join(WURZEL, 'dist', DATEI);
const KURZ = DATEI.includes('pflege') ? 'pflege' : 'solo';
const NAME = KURZ === 'pflege' ? 'SoLo Pflege & Rente' : 'SoLo';
const AUS = path.resolve(arg('aus', path.join(WURZEL, 'freigabe-aus')));
if (!fs.existsSync(APP.slice(7))) { console.error('Fehlt: dist/' + DATEI); process.exit(2); }

const HH = { adults: 2, kids: 2, kidsU6: 1, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: '2400', ek1Netto: '1750', ek2Art: 'rente', ek2Brutto: '700', ek2Netto: '640', miete: '850', plz: '90402', vermoegen: '2000', gebJahr: '1962', pflegegrad: '2', bezug: {} };
// Hauptseiten: Adresse (#ansicht) und danach zu klickende Elemente
const SEITEN = {
  solo: [
    { id: 'start', hash: 'start' }, { id: 'leistungen', hash: 'leistungen', haushalt: true }, { id: 'briefe', hash: 'briefe' }, { id: 'brief-jobcenter', hash: 'briefe', klick: ['#briefWahlBtn', '#brief-jc'] },
    { id: 'pflegestart', hash: 'pflegestart' }, { id: 'ordner', hash: 'ordner' }, { id: 'ordner-fristen', hash: 'ordner', klick: ['#orFristNeu'] },
    { id: 'ordner-antraege', hash: 'ordner', haushalt: true, speicher: { 'lotse.antraege': '{"v":1,"a":{"wohngeld":{"s":"vor"}}}' }, klick: ['#or-antraege'] },
    { id: 'einst', hash: 'einst' }, ...['sicher', 'anzeige', 'erinnern', 'fach', 'about'].map((s) => ({ id: 'einst-' + s, hash: 'einst', klick: ['#einstListe .zeile[data-seite="' + s + '"]'] })),
    { id: 'mappe', hash: 'leistungen', haushalt: true, klick: ['#mappeMake'] }
  ],
  pflege: [
    { id: 'start', hash: 'start' }, { id: 'selbst', hash: 'start', klick: ['#goSelbst'] }, { id: 'angehoerige', hash: 'start', klick: ['#goAngeh'] },
    { id: 'check', hash: 'start', klick: ['#goSelbst', '#sen-selbst-check'] }, { id: 'pflegegrad', hash: 'start', klick: ['#goSelbst', '#sen-selbst-pflege'] },
    { id: 'briefe', hash: 'briefe' }, { id: 'leistungen', hash: 'leistungen', haushalt: true },
    { id: 'ordner', hash: 'ordner' }, { id: 'ordner-frist-neu', hash: 'ordner', klick: ['#orFristNeu'] },
    { id: 'einst', hash: 'einst' }, ...['sicher', 'anzeige', 'erinnern', 'fach', 'about'].map((s) => ({ id: 'einst-' + s, hash: 'einst', klick: ['#einstListe .zeile[data-seite="' + s + '"]'] }))
  ]
}[KURZ];

// Bewusste Ausnahmen (Freigabe-Prüfung 12, Design-Runde 06.12.2026). Je Eintrag: wo (CSS-Selektor), grund und eins von
//   art: eigene Knopf-/Kartenart (wird nur mit sich selbst verglichen), form: nur Rundung und Mindesthöhe vergleichen, weg: nicht vergleichen.
const AUSNAHMEN = [
  { wo: '#elScan', weg: true, grund: 'Hauptaktion „Brief scannen“: bewusst größer (Höhe 56–60 px, Schrift 1,05–1,08em), UX-Audit B' },
  { wo: '.el-start #elPaste, .el-start #elPdf', art: 'Textlink-Knopf (Brief prüfen)', grund: '„oder Text einfügen / PDF“ unter dem Scan-Knopf als unterstrichener Link, Entscheidung David 02.12.2026' },
  { wo: '.empf-im-brief a.btn', art: 'btn.ghost (Suchlink im Brief)', grund: 'Suchlink im Brief möglichst einzeilig (0,95em), UX-Nachprüfung 22.11.2026 Nr. 4' },
  { wo: 'a.var-tel', art: 'Telefon-Knopf (Pflege)', grund: 'zweizeiliger Telefon-Knopf mit Nummer, Rundung 16 px wie Kacheln (src/variante/pflege.html)' },
  { wo: '.var-pflege .pa-karte-knopf .btn', art: 'Kartenknopf volle Breite (Pflege)', grund: 'Knopf über die ganze Kartenbreite, Rundung wie Bedienelemente (--r-ctl)' },
  { wo: '.btns > .btn:not(.ghost):not(.klein):not(.small)', art: 'btn (Hauptknopf in Knopfreihe)', grund: 'Hauptknopf in einer Knopfreihe 52 px, einzelne Knöpfe 48 px (src/template.html „.btns > .btn:not(.ghost):not(.klein)“)' },
  { wo: '.linkbtn:not(.pa-zur)', form: true, grund: 'Textlinks erben Schriftgröße und -stärke des umgebenden Textes (font: inherit), verglichen werden Rundung und Höhe' },
  { wo: '.brief-liste .zeile', art: 'zeile (Absenderliste kompakt)', grund: 'Absenderliste auf „Briefe“ bewusst kompakt (52 px), damit alle Absender ohne Blättern sichtbar sind' }
];

// Läuft in der Seite: Palette und Stile einsammeln
function sammeln(AUSNAHMEN) {
  const ausnahme = (e) => AUSNAHMEN.find((a) => { try { return e.matches(a.wo); } catch (x) { return false; } });
  const ausgenommen = [];
  const probe = document.createElement('div'); document.body.appendChild(probe);
  const rgb = (v) => { probe.style.color = ''; probe.style.color = v; const c = getComputedStyle(probe).color; const m = c.match(/[\d.]+/g); return m ? m.map(Number) : null; };
  const palette = [];
  const root = getComputedStyle(document.documentElement);
  const namen = new Set();
  for (const sh of document.styleSheets) { let rules; try { rules = sh.cssRules; } catch (e) { continue; } for (const r of rules) { const walk = (r) => { if (r.style) for (const p of r.style) if (p.startsWith('--')) namen.add(p); if (r.cssRules) for (const x of r.cssRules) walk(x); }; walk(r); } }
  namen.forEach((n) => { const v = root.getPropertyValue(n).trim(); if (!v || /^(\d|var\(|'|")/.test(v) && !/^#|rgb|hsl/.test(v)) return; const c = rgb(v); if (c && c.length >= 3) palette.push({ n, c }); });
  [[255, 255, 255], [0, 0, 0]].forEach((c) => palette.push({ n: c[0] ? 'weiß' : 'schwarz', c }));
  probe.remove();
  const sichtbar = (e) => { const r = e.getClientRects(); if (!r.length || r[0].width < 1 || r[0].height < 1) return false; for (let x = e; x && x !== document.body; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity === 0) return false; } return !e.closest('[hidden]'); };
  const name = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 3).join('.') : '');
  const els = [...document.querySelectorAll('body *')].filter((e) => !['SCRIPT', 'STYLE', 'TEMPLATE', 'BR', 'OPTION', 'svg', 'path', 'circle', 'rect', 'line', 'polyline', 'g'].includes(e.tagName) && !(e instanceof SVGElement) && sichtbar(e));
  const farben = [], schrift = [], knoepfe = [], karten = [];
  const hatText = (e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim());
  els.forEach((e) => {
    const c = getComputedStyle(e);
    if (hatText(e)) { farben.push({ art: 'Schrift', w: c.color, e: name(e) }); schrift.push({ px: parseFloat(c.fontSize), e: name(e) }); }
    if (c.backgroundColor && !/rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor)) farben.push({ art: 'Fläche', w: c.backgroundColor, e: name(e) });
    ['Top', 'Right', 'Bottom', 'Left'].forEach((s) => { if (parseFloat(c['border' + s + 'Width']) > 0 && c['border' + s + 'Style'] !== 'none') farben.push({ art: 'Rand', w: c['border' + s + 'Color'], e: name(e) }); });
    const cls = typeof e.className === 'string' ? e.className.trim().split(/\s+/) : [];
    if (e.matches('button, a.btn, [role=button], label.chip, summary')) {
      let art = ['btn', 'ghost', 'chip', 'linkbtn', 'sk', 'sk-haupt', 'weg', 'zeile', 'es-btn', 'pa-zur', 'sen-zeile', 'sen-weiter', 'small', 'klein'].filter((k) => cls.includes(k)).join('.') || (e.closest('#appnav') ? 'leiste' : '');
      const a = art && ausnahme(e);
      if (a) { ausgenommen.push(a.wo); if (a.art) art = a.art; }
      if (art && !(a && a.weg)) knoepfe.push({ art, stil: (a && a.form ? [c.borderRadius, c.minHeight] : [c.borderRadius, c.fontSize, c.fontWeight, c.minHeight]).join(' / '), pad: [c.paddingTop, c.paddingRight].join(' '), e: name(e) });
    }
    if (e.matches('.card, .sk, .zeile, form > fieldset, details.optblock, .es-karte, .weg, .kasten, .hinweis, .together')) {
      let art = ['card', 'sk', 'zeile', 'es-karte', 'weg', 'kasten', 'hinweis', 'together', 'optblock'].filter((k) => cls.includes(k)).join('.') || e.tagName.toLowerCase();
      const a = ausnahme(e);
      if (a) { ausgenommen.push(a.wo); if (a.art) art = a.art; if (a.weg) return; }
      karten.push({ art, stil: c.borderRadius, pad: [c.paddingTop, c.paddingRight].join(' '), e: name(e) });
    }
  });
  return { palette, farben, schrift, knoepfe, karten, ausgenommen };
}

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {});
  const alle = { palette: new Map(), farben: [], schrift: [], knoepfe: [], karten: [] }, genutzt = new Map();
  const fehler = [];
  for (const schema of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 800 }, locale: 'de-DE', colorScheme: schema, reducedMotion: 'reduce' });
    await ctx.addInitScript(() => { window.SOLO_TRENNUNG = true; }); // weiche Trennstellen wie beim Nutzer (src/trennung.js)
    await ctx.addInitScript(() => { try { localStorage.setItem('lotse.ack', '1'); localStorage.setItem('lotse.checkWeg', 'alles'); localStorage.setItem('CapacitorStorage.lotse.checkWeg', 'alles'); } catch (e) { /* ohne Speicher */ } });
    const page = await ctx.newPage();
    for (const s of SEITEN) {
      try {
        await page.goto('about:blank');
        await page.goto(APP + '#' + s.hash);
        await page.evaluate(([hh, mit, sp]) => { try { localStorage.setItem('lotse.state', JSON.stringify(mit ? { s: hh, p: {}, e: true } : { s: {}, p: {} })); Object.keys(sp).forEach((k) => localStorage.setItem(k, sp[k])); } catch (e) { /* ohne Speicher */ } }, [HH, !!s.haushalt, s.speicher || {}]);
        await page.reload(); await page.waitForTimeout(350);
        for (const k of s.klick || []) { await page.waitForSelector(k, { state: 'attached', timeout: 3000 }).catch(() => {}); const ok = await page.evaluate((sel) => { const b = document.querySelector(sel); if (!b) return false; b.click(); return true; }, k); if (!ok) throw new Error('nicht gefunden: ' + k); await page.waitForTimeout(250); }
        const r = await page.evaluate(sammeln, AUSNAHMEN);
        r.ausgenommen.forEach((w) => genutzt.set(w, (genutzt.get(w) || 0) + 1));
        r.palette.forEach((p) => alle.palette.set(p.c.slice(0, 3).join(','), p.n));
        const wo = schema === 'dark' ? s.id + ' (dunkel)' : s.id;
        ['farben', 'schrift', 'knoepfe', 'karten'].forEach((k) => r[k].forEach((x) => alle[k].push(Object.assign(x, { seite: wo }))));
      } catch (e) { fehler.push(s.id + ' (' + schema + '): ' + String(e.message).split('\n')[0]); }
    }
    await ctx.close();
  }
  await browser.close();

  // ---------- Auswertung ----------
  const pal = [...alle.palette.keys()].map((k) => k.split(',').map(Number));
  const abst = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2]));
  const naechste = (c) => pal.reduce((m, p) => Math.min(m, abst(c, p)), 999);
  // Mischung zweier Palettenfarben (color-mix, Transparenz auf Fläche): c liegt auf der Strecke p–q (Abweichung höchstens 4)
  const mischung = (c) => { for (let i = 0; i < pal.length; i++) for (let j = i + 1; j < pal.length; j++) { const p = pal[i], q = pal[j]; const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; const l = d[0] * d[0] + d[1] * d[1] + d[2] * d[2]; if (!l) continue; const t = Math.max(0, Math.min(1, ((c[0] - p[0]) * d[0] + (c[1] - p[1]) * d[1] + (c[2] - p[2]) * d[2]) / l)); if (abst(c, [p[0] + t * d[0], p[1] + t * d[1], p[2] + t * d[2]]) <= 4) return true; } return false; };
  const befunde = [], hinweise = [];
  const farbGruppen = new Map();
  alle.farben.forEach((f) => {
    const m = f.w.match(/[\d.]+/g); if (!m) return;
    const c = m.slice(0, 3).map(Number), a = m.length > 3 ? Number(m[3]) : 1;
    if (a === 0) return;
    if (naechste(c) <= 3 || mischung(c)) return;
    const k = f.art + '|' + 'rgb(' + c.join(', ') + ')';
    const g = farbGruppen.get(k) || { art: f.art, farbe: 'rgb(' + c.join(', ') + ')', hex: '#' + c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join(''), n: 0, bsp: new Set() };
    g.n++; if (g.bsp.size < 3) g.bsp.add(f.seite + ': ' + f.e); farbGruppen.set(k, g);
  });
  farbGruppen.forEach((g) => befunde.push({ art: 'Farbe außerhalb der Palette', text: g.art + ' ' + g.hex + ' (' + g.n + '×, nächste Palettenfarbe ' + naechste(g.farbe.match(/[\d.]+/g).map(Number)) + ' Stufen entfernt)', bsp: [...g.bsp] }));
  // Knopf- und Kartenarten: mehrere Fassungen?
  const fassungen = (liste, titel) => {
    const proArt = new Map();
    liste.forEach((x) => { const m = proArt.get(x.art) || new Map(); const v = m.get(x.stil) || { n: 0, bsp: new Set() }; v.n++; if (v.bsp.size < 2) v.bsp.add(x.seite + ': ' + x.e); m.set(x.stil, v); proArt.set(x.art, m); });
    proArt.forEach((m, art) => {
      if (m.size < 2) return;
      const sortiert = [...m.entries()].sort((a, b) => b[1].n - a[1].n);
      const haupt = sortiert[0];
      sortiert.slice(1).forEach(([stil, v]) => hinweise.push({ art: titel, text: '„' + art + '“: ' + stil + ' (' + v.n + '×) statt üblich ' + haupt[0] + ' (' + haupt[1].n + '×)', bsp: [...v.bsp] }));
    });
  };
  fassungen(alle.knoepfe, 'Knopfstil abweichend (Rundung / Schriftgröße / Stärke / Mindesthöhe)');
  fassungen(alle.karten, 'Kartenstil abweichend (Rundung)');
  // Schriftstufen
  const stufen = new Map();
  alle.schrift.forEach((s) => { const k = Math.round(s.px * 10) / 10; const v = stufen.get(k) || { n: 0, bsp: new Set() }; v.n++; if (v.bsp.size < 2) v.bsp.add(s.seite + ': ' + s.e); stufen.set(k, v); });
  const haeufig = [...stufen.entries()].filter(([, v]) => v.n >= 3).map(([k]) => k);
  stufen.forEach((v, px) => { if (v.n < 3 && !haeufig.some((h) => Math.abs(h - px) <= 1)) hinweise.push({ art: 'Seltene Schriftgröße', text: px + ' px (' + v.n + '×)', bsp: [...v.bsp] }); });
  // Abstände (Innenabstand Knöpfe/Karten): nicht auf dem 2-px-Raster und selten
  const pads = new Map();
  [...alle.knoepfe, ...alle.karten].forEach((x) => x.pad.split(' ').forEach((p) => { const v = parseFloat(p); if (!isFinite(v)) return; const k = Math.round(v * 10) / 10; const e = pads.get(k) || { n: 0, bsp: new Set() }; e.n++; if (e.bsp.size < 2) e.bsp.add(x.seite + ': ' + x.e); pads.set(k, e); }));
  pads.forEach((v, px) => { if (v.n < 3 && Math.abs(px / 2 - Math.round(px / 2)) > 0.05) hinweise.push({ art: 'Abstand außerhalb des 2-px-Rasters', text: px + ' px Innenabstand (' + v.n + '×)', bsp: [...v.bsp] }); });
  fehler.forEach((f) => hinweise.push({ art: 'Seite nicht geprüft', text: f, bsp: [] }));

  const ampel = befunde.length ? 'rot' : hinweise.length ? 'gelb' : 'gruen';
  let md = `## 12 Design-Einheitlichkeit – ${NAME}\n\n`;
  md += `Seiten: ${SEITEN.length} (hell und dunkel, 390 px) · Palettenfarben: ${pal.length} · Farbangaben geprüft: ${alle.farben.length} · Knöpfe: ${alle.knoepfe.length} · Karten: ${alle.karten.length} · Schriftstufen: ${[...stufen.keys()].sort((a, b) => a - b).join(', ')} px\n\n`;
  md += befunde.length ? `**${befunde.length} Befund(e)**\n\n| Art | Befund | Beispiele |\n|---|---|---|\n` + befunde.slice(0, 80).map((b) => `| ${b.art} | ${b.text} | ${b.bsp.join('<br>').replace(/\|/g, '\\|')} |`).join('\n') + '\n\n' : '**Kein Befund** (alle Farben aus der Palette).\n\n';
  const ausn = AUSNAHMEN.filter((a) => genutzt.has(a.wo));
  if (ausn.length) md += `### Bewusste Ausnahmen (${ausn.length}, in tools/freigabe/design.js begründet)\n\n| Wo | Behandlung | Grund |\n|---|---|---|\n` + ausn.map((a) => `| \`${a.wo}\` (${genutzt.get(a.wo)}×) | ${a.weg ? 'nicht verglichen' : a.form ? 'nur Rundung und Höhe' : 'eigene Art „' + a.art + '“'} | ${a.grund} |`).join('\n') + '\n\n';
  if (hinweise.length) md += `### Hinweise (${hinweise.length}, bitte ansehen)\n\n| Art | Hinweis | Beispiele |\n|---|---|---|\n` + hinweise.slice(0, 120).map((b) => `| ${b.art} | ${b.text} | ${b.bsp.join('<br>').replace(/\|/g, '\\|')} |`).join('\n') + '\n';
  fs.mkdirSync(AUS, { recursive: true });
  fs.writeFileSync(path.join(AUS, 'design-' + KURZ + '.md'), md);
  fs.writeFileSync(path.join(AUS, 'design-' + KURZ + '.json'), JSON.stringify({ ampel, befunde, hinweise }, null, 1));
  console.log(md.split('\n').slice(0, 80).join('\n'));
  process.exit(ampel === 'rot' ? 1 : ampel === 'gelb' ? 3 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
