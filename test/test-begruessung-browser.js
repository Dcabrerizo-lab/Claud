// Kopf der Startseite („Hallo“, Hilfe, Zahnrad) auf schmalen Handys, Marke [begruessung]. Fund Issue #383 (Bildvergleich 16.12.2026): Russisch
// „Здравствуйте“ brach bei 360 px mitten im Wort um. Fehlerart: ein langes Grußwort passt nicht neben die Knöpfe.
// Geprüft in allen 13 Sprachen × 320/360/412 px × Schrift 100/200 %: kein Wort der Begrüßung über zwei Zeilen, nichts ragt aus dem Bildschirm,
// Gruß und Knöpfe überlappen nicht, Hilfe und Zahnrad mindestens 44 px. Dazu Probe mit einem längeren Grußwort (Reserve für breitere Schriften)
// und Gegenprobe: mit der alten Regel (overflow-wrap: anywhere, kein Umbruch der Zeile) schlägt die Messung an.
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const DATEI = path.join(__dirname, '..', 'dist', 'solo-start.html');
const SPRACHEN = fs.readdirSync(path.join(__dirname, '..', 'src', 'lang', 'bausteine')).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
let n = 0, fehler = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL [begruessung] ' + name + (info === undefined ? '' : ' -> ' + JSON.stringify(info))); } };

// Misst den Kopf; text = Grußwort ersetzen (Probe)
const messen = (text) => {
  const h = document.querySelector('#dwStart .dw-hallo'), kopf = h && h.parentElement;
  if (!h || !h.getClientRects().length) return { fehlt: true };
  const vorher = h.textContent;
  if (text) h.textContent = text;
  const geteilt = [], k = h.firstChild, s = h.textContent, re = /\S+/g; let m;
  while ((m = re.exec(s))) {
    const oben = new Set();
    for (let i = m.index; i < m.index + m[0].length; i++) { const r = document.createRange(); r.setStart(k, i); r.setEnd(k, i + 1); const b = r.getBoundingClientRect(); if (b.width > 0.5) oben.add(Math.round(b.top / 4)); }
    if (oben.size > 1) geteilt.push(m[0]);
  }
  const rg = document.createRange(); rg.selectNodeContents(h); const t = rg.getBoundingClientRect();
  const knoepfe = [...kopf.querySelectorAll('button')].filter((b) => b.getClientRects().length).map((b) => b.getBoundingClientRect());
  const raus = [t, ...knoepfe].some((r) => r.left < -0.5 || r.right > innerWidth + 0.5);
  const ueber = knoepfe.some((r) => Math.min(r.right, t.right) - Math.max(r.left, t.left) > 1 && Math.min(r.bottom, t.bottom) - Math.max(r.top, t.top) > 1);
  const klein = knoepfe.some((r) => r.width < 43.5 || r.height < 43.5);
  const erg = { gruss: s, breite: Math.round(t.width), hoehe: Math.round(kopf.getBoundingClientRect().height), schrift: getComputedStyle(h).fontSize, knoepfe: knoepfe.length, geteilt, raus, ueber, klein };
  h.textContent = vorher;
  return erg;
};
const gut = (e) => !e.fehlt && e.knoepfe === 2 && !e.geteilt.length && !e.raus && !e.ueber && !e.klein;

(async () => {
  check('13 Sprachen', SPRACHEN.length === 13, SPRACHEN);
  check('solo-start.html gebaut', fs.existsSync(DATEI), 'UMFANG=start node scripts/build.js');
  const browser = await chromium.launch(process.env.CHROME_PFAD ? { executablePath: process.env.CHROME_PFAD } : {});
  for (const sprache of SPRACHEN) for (const gross of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 780 }, locale: 'de-DE', hasTouch: true, isMobile: true });
    await ctx.addInitScript((l) => { try { localStorage.setItem('lotse-lang', l); localStorage.setItem('lotse.ack', '1'); } catch (e) { /* ohne Speicher */ } }, sprache);
    const page = await ctx.newPage();
    await page.goto('file://' + DATEI + '#start');
    const soll = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'lang', 'bausteine', sprache + '.json'), 'utf8'))['dw.hallo'];
    await page.waitForFunction((x) => { const h = document.querySelector('#dwStart .dw-hallo'); return h && h.textContent === x && h.getClientRects().length; }, soll, { timeout: 15000 }).catch(() => check(sprache + ': Begrüßung „' + soll + '“ erscheint', false));
    if (gross) { await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; window.dispatchEvent(new Event('resize')); }); await page.waitForFunction(() => document.documentElement.classList.contains('schrift-gross')); }
    for (const breite of [320, 360, 412]) {
      await page.setViewportSize({ width: breite, height: 780 });
      const wo = sprache + ' ' + breite + ' px, Schrift ' + (gross ? '200' : '100') + ' %';
      const e = await page.evaluate(messen, null);
      if (process.env.ZEIGE) console.log(wo, JSON.stringify(e));
      check(wo, gut(e), e);
    }
    if (sprache === 'ru') {
      await page.setViewportSize({ width: 360, height: 780 });
      if (!gross) { const p = await page.evaluate(messen, 'Здравствуйтеее'); check('Probe: noch längeres Grußwort bleibt ganz', gut(p), p); }
      if (process.env.BILD) await page.screenshot({ path: process.env.BILD + '-' + (gross ? 200 : 100) + '.png' });
      await page.addStyleTag({ content: '.dw-kopf { flex-wrap: nowrap !important; } .dw-hallo { min-width: 0 !important; font-size: var(--fs-xxl) !important; overflow-wrap: anywhere !important; letter-spacing: .1em; }' });
      const g = await page.evaluate(messen, null);
      check('Gegenprobe: alte Regel wird erkannt (Schrift ' + (gross ? 200 : 100) + ' %)', g.geteilt.length === 1, g);
    }
    await ctx.close();
  }
  await browser.close();
  console.log('test-begruessung-browser: ' + (n - fehler) + '/' + n + ' ok');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
