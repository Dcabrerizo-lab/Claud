// ENTWURF, nicht Teil der App: zeichnet die Ergebnisseite im Browser um und macht Vorher-Nachher-Bilder (David entscheidet, 27.12.2026).
// Aufruf: node docs/entwurf-ergebnis/entwurf.js <Ordner für die Bilder>   (vorher UMFANG=start node scripts/build.js)
/* global document */
'use strict';
const S = require('../../test/pruefbibliothek/seiten.js'), path = require('path'), ZIEL = process.argv[2] || '.';
const CSS = `
#cards .en-h{margin:22px 0 6px;font-size:1.05rem;font-weight:600}
#cards .en-liste{background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:0 16px}
#cards .en-liste article.card{border:0!important;border-radius:0;background:none;box-shadow:none;margin:0;padding:0;border-inline-start:0!important}
#cards .en-liste article.card::before{display:none!important}
#cards .en-liste article.card + article.card{border-top:1px solid var(--line)!important}
#cards .en-liste details.karte>summary{display:flex!important;align-items:center;gap:10px;padding:12px 0!important;min-height:48px}
#cards .en-liste details.karte>summary header{display:contents}
#cards .en-liste details.karte>summary header>div{flex:1 1 auto;min-width:0}
#cards .en-liste details.karte>summary h3{margin:0;font-size:1rem;font-weight:500}
#cards .en-liste details.karte>summary .pill,#cards .en-liste details.karte>summary .karte-mehr{display:none!important}
#cards .en-liste details.karte>summary .head2{margin:0;flex:0 1 auto;text-align:end;color:var(--ink);font-weight:600;white-space:nowrap;font-size:.95rem}
#cards .en-liste details.karte>summary::after{content:""!important;display:block!important;flex:none;width:8px;height:8px;border:solid var(--muted);border-width:2px 2px 0 0;transform:rotate(45deg);margin-inline-end:3px}
#cards .en-liste details.karte>:not(summary){margin-inline:0!important}
#cards .en-liste article.card:not(:has(> details.karte[open])) .pa-karte-knopf{display:none}
#cards details.en-moeglich{margin-top:14px;background:var(--surface);border:1px solid var(--line);border-radius:18px;padding:0 16px}
#cards details.en-moeglich>summary{padding:14px 0;font-weight:600;min-height:48px;cursor:pointer}
#cards details.en-moeglich .en-liste{border:0;padding:0;border-radius:0;border-top:1px solid var(--line)}
#cards .en-achtung{margin:14px 0 0;background:var(--surface);border:1px solid var(--line);border-inline-start:4px solid var(--warn-line,#8a5a00);border-radius:12px;padding:12px 14px}
#cards .en-achtung p{margin:0}#cards .en-achtung p+p{margin-top:6px}
#cards .en-genau{margin:14px 0 0}
#cards .en-h{display:flex;justify-content:space-between;align-items:baseline;gap:10px}#cards .en-mon{font-weight:400;font-size:.9rem;color:var(--muted)}
.en-gr,.en-grd>summary{margin:10px 0 4px;padding:6px 14px;font-weight:600;cursor:pointer}`;
// Läuft im Browser: ordnet nur um, kein Text wird erfunden
function umbauen(css) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const box = document.getElementById('cards'), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }, txt = (e) => (e ? e.textContent.replace(/\u00ad/g, '').trim() : '');
  const karten = [...box.querySelectorAll('article.card')], art = (k) => (k.querySelector('.pill.ja') ? 'ja' : k.querySelector('.pill') && !k.closest('details:not(.karte)') ? 'mg' : '');
  const pc = innerWidth > 1000;
  if (!pc) karten.forEach((k) => { const h = k.querySelector('summary .head2'); if (!h) return; const b = h.textContent.split(' · ').find((x) => /€/.test(x)); if (b) h.textContent = b.replace(/ im Monat/, '').trim(); else h.remove(); });
  const ja = karten.filter((k) => art(k) === 'ja'), mg = karten.filter((k) => art(k) === 'mg'), oben = box.querySelector('#naechst'), beachte = box.querySelector('#together');
  const achtung = el('div', 'en-achtung'); if (beachte) [...beachte.querySelectorAll('li')].forEach((l) => achtung.appendChild(el('p', '', txt(l))));
  const wege = [...box.children].find((x) => /^Entweder/.test(txt(x))); if (wege) { const p = [...wege.querySelectorAll('p')].filter((x) => !x.closest('article,details'))[0]; if (p) achtung.appendChild(el('p', '', txt(p))); }
  let nach = oben; const setze = (e) => { nach.after(e); nach = e; };
  if (achtung.children.length) setze(achtung); if (beachte) beachte.remove();
  if (pc) { // PC: Die Liste links bleibt, nur in zwei Gruppen statt mit dem Wort an jeder Zeile
    if (wege) { const mehr = [...wege.querySelectorAll('details')].find((x) => /^Mehr zu/.test(txt(x))); if (mehr) achtung.appendChild(mehr); const k = wege.querySelector('article.card'); if (k) ja[ja.length - 1].after(k); wege.remove(); } const g0 = [...document.querySelectorAll('.app *')].find((x) => x.children.length < 4 && /^Das ist ein erstes Ergebnis/.test(txt(x)) && x.querySelector('button')); if (g0) { const gut = [...box.children].find((x) => /^Gut zu wissen/.test(txt(x))); if (gut) { g0.classList.add('en-genau'); gut.before(g0); } } return;
  }
  const kopf = el('h3', 'en-h', 'Wahrscheinlich (' + ja.length + ')'); kopf.appendChild(el('span', 'en-mon', 'Beträge im Monat')); setze(kopf); const l1 = el('div', 'en-liste'); ja.forEach((k) => l1.appendChild(k)); setze(l1);
  const d = el('details', 'en-moeglich'), l2 = el('div', 'en-liste'); d.appendChild(el('summary', '', 'Möglich (' + mg.length + ')')); mg.forEach((k) => l2.appendChild(k)); d.appendChild(l2); setze(d);
  if (wege) { if (wege.querySelector('details')) { const m = wege.querySelector('details'); m.classList.add('en-genau'); achtung.appendChild(m); } wege.remove(); }
  const fest = document.querySelector('.erg-fest'); if (fest) fest.remove(); // zweiter gleicher Hauptknopf
  // „Genauer rechnen“ unter die Liste, als Nebenknopf
  const g = [...document.querySelectorAll('.app *')].find((x) => x.children.length < 4 && /^Das ist ein erstes Ergebnis/.test(txt(x)) && x.querySelector('button')); if (g) { g.classList.add('en-genau'); setze(g); }
  // Gleichartige Hinweiszeilen zusammen unter „Mehr dazu“
  const rest = [...box.children].filter((x) => x.compareDocumentPosition(nach) & 2 && /^(Gut zu wissen|Lohnt sich)/.test(txt(x))); if (rest.length > 1) { const m = el('details', 'en-moeglich'); m.appendChild(el('summary', '', 'Mehr dazu')); rest[0].before(m); rest.forEach((x) => m.appendChild(x)); }
}
// PC, nach dem Neuzeichnen der App: Liste links in zwei Gruppen
function gruppieren() {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; }, txt = (e) => e.textContent.replace(/\u00ad/g, '').trim();
  const li = document.getElementById('pcErg'), z = [...li.querySelectorAll('*')].filter((x) => x.children.length === 0 && /^(Wahrscheinlich|Möglich)$/.test(txt(x))), knopf = (x) => { let e = x; while (e.parentElement && [...e.parentElement.querySelectorAll('*')].filter((y) => z.includes(y)).length === 1) e = e.parentElement; return e; };
  const j = z.filter((x) => txt(x) === 'Wahrscheinlich').map(knopf), m = z.filter((x) => txt(x) === 'Möglich').map(knopf); if (j[0]) j[0].before(el('p', 'en-gr', 'Wahrscheinlich (' + j.length + ')')); if (m[0]) { const d = el('details', 'en-grd'); d.appendChild(el('summary', '', 'Möglich (' + m.length + ')')); m[0].before(d); m.forEach((x) => d.appendChild(x)); } z.forEach((x) => x.remove());
}
const mass = () => { const da = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && e.checkVisibility({ visibilityProperty: true }) && !(e.closest('details:not([open])') && !e.closest('summary')) && !e.closest('.vh'); }; const w = document.createTreeWalker(document.body, 4); let t = ''; while (w.nextNode()) { const e = w.currentNode.parentElement; if (e && !/^(SCRIPT|STYLE|OPTION|NOSCRIPT)$/.test(e.tagName) && da(e)) t += ' ' + w.currentNode.textContent; } return [t.replace(/\u00ad/g, '').split(/\s+/).filter((x) => /\p{L}/u.test(x)).length + ' Wörter', Math.round(document.documentElement.scrollHeight / innerHeight * 10) / 10 + ' Bildschirme', [...document.querySelectorAll('.app .btn')].filter(da).length + ' Knöpfe']; };
(async () => {
  const b = await S.starte();
  for (const [n, breite, hoehe] of [['handy', 390, 844], ['pc', 1366, 768]]) {
    const s = await S.sitzung(b, 'start', { breite, hoehe }), p = s.page; s.basis['lotse.checkWeg'] = 'schritt'; s.basis['CapacitorStorage.lotse.checkWeg'] = 'schritt';
    await S.geheZu(s, { seite: 'x', hash: 'leistungen', speicher: S.MIT_HH }); await p.waitForTimeout(500); // testguete: ok nur Bilder
    const l = p.locator('button:has-text("Ergebnis"),a:has-text("Ergebnis")').filter({ visible: true }).first(); if (await l.count()) { await l.click(); await p.waitForTimeout(600); }
    const bild = async (x) => { console.log(n, x, (await p.evaluate(mass)).join(', ')); await p.evaluate(() => document.querySelectorAll('header,#mnKopf').forEach((e) => { if (getComputedStyle(e).position === 'sticky' || getComputedStyle(e).position === 'fixed') e.style.position = 'relative'; })); await p.screenshot({ path: path.join(ZIEL, n + '-' + x + '.png'), fullPage: true }); };
    await bild('vorher'); await p.evaluate(umbauen, CSS); await p.waitForTimeout(500); if (n === 'pc') await p.evaluate(gruppieren); await bild('nachher');
    await p.evaluate(() => { document.querySelectorAll('.en-moeglich, .en-grd').forEach((x) => { x.open = true; }); if (innerWidth < 1000) document.querySelector('#c-wohngeld details.karte').open = true; }); await p.waitForTimeout(200); await bild('nachher-aufgeklappt'); await s.ctx.close();
  }
  await b.close(); process.exit();
})().catch((e) => { console.error(e); process.exit(1); });
