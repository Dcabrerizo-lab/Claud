// [klick-ziele] Jeder Klick führt dorthin, wo er soll (Auftrag David 27.12.2026: „Werden auch die Wege geprüft? Dass jeder Klick dich dahin bringt, wo er soll.“).
// Die Zieltabelle test/daten/klick-ziele.json sagt zu jedem Knopf, Link, Reiter und Menüpunkt, welches Ziel seine Beschriftung verspricht (aus Beschriftung und docs/, nicht aus dem
// heutigen Verhalten abgeschrieben). Der Test geht in jeder Lage (LAGEN) alle Seiten durch, klickt jeden Knopf wirklich an und vergleicht: Seite, Reiter, Antrag, Überschrift, Vorgang.
// Danach zurück (abwechselnd „← Zurück“, Zurück-Taste von Android, Browser): dieselbe Seite, dieselbe Stelle, derselbe Vorgang, nichts verloren.
// Rot auch bei: Knopf ohne Eintrag in der Tabelle, Knopf ohne Wirkung, Knopf verdeckt, gleiche Beschriftung mit verschiedenem Ziel auf einer Seite, Link nach außen passt nicht zur Beschriftung.
// Benutzt die vorhandene Mechanik: Knöpfe finden aus tools/freigabe/klick-abdeckung.js, Sitzung und Lizenz aus test/pruefbibliothek/seiten.js.
// Aufruf: node test/test-klick-ziele.js [--lage leer,check] [--breite 390,1366] [--teil 1/8] [--seite Muster] [--zeit Sekunden je Lage] [--zugleich 3] [--sammeln Datei]   (vorher node scripts/build.js)
/* global window, document, getComputedStyle, Antragsfragen, HTMLAnchorElement, HTMLInputElement */
'use strict';
const fs = require('fs'), path = require('path');
const KLICK = require('../tools/freigabe/klick-abdeckung.js'), S = require('./pruefbibliothek/seiten.js');
const LAGEN = require('./klick-lagen.js');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const TABELLE = JSON.parse(fs.readFileSync(path.join(__dirname, 'daten', 'klick-ziele.json'), 'utf8'));
const ZEIT = Number(arg('zeit', 1500)) * 1000, NUR = arg('seite', '') ? new RegExp(arg('seite', '')) : null, SAMMELN = arg('sammeln', ''), TIEFE = Number(arg('tiefe', 8));

// ---------- im Browser ----------
// Wo bin ich? Seite (Ebene der App), Blatt, Reiter im Fall, Antrag mit seiner Seite, Vorgang, sichtbare Überschriften
function ort() {
  const $ = (id) => document.getElementById(id), sicht = (e) => !!e && e.getClientRects().length > 0 && !e.closest('[hidden]') && getComputedStyle(e).visibility !== 'hidden';
  const app = $('app'), L = window.__fvLage(), pm = app.classList.contains('pm'), aw = window.AntragswegApp && window.AntragswegApp.offenId && $('aw') && sicht($('aw')) ? window.AntragswegApp.offenId() || 'auswahl' : '';
  const r = document.querySelector('#apKopf [aria-current="page"]'), reiter = sicht(r) ? r.id.replace('apR-', '') : '';
  let pfad = app.getAttribute('data-ansicht'); try { const p = window.Navigation.pfad(); if (p && p.split('/')[0] === pfad) pfad = p; } catch (e) { /* noch nicht bereit */ }
  const af = aw && typeof Antragsfragen !== 'undefined' && Antragsfragen.seite ? String(Antragsfragen.seite() || '') : '';
  const wurzel = L.blatt && L.blatt[0] !== '.' && $(L.blatt) || (aw && $('aw')) || document;
  const h = [...wurzel.querySelectorAll('h1,h2,h3,summary,legend,.es-q,#sfFrage,#pa-q')].filter(sicht).map((e) => e.textContent.replace(/\u00ad/g, '').trim().replace(/\s+/g, ' ').slice(0, 80)).filter(Boolean);
  const f = document.activeElement;
  // Hilfe und Suche sind überall dasselbe Fenster
  return { seite: /^(hilfeFenster|suFenster)$/.test(L.blatt) ? '[' + L.blatt + ']' : pfad + (L.blatt ? ' [' + L.blatt + ']' : pm && !aw ? ' [mappe]' : '') + (reiter ? ' @' + reiter : '') + (aw ? ' :' + aw + (af ? '/' + af.replace(/\d+/g, 'n').slice(0, 40) : '') : ''), h, vorgang: window.__solo && window.__solo.aktiv ? window.__solo.aktiv() : '', y: Math.round(window.scrollY), menue: !!(window.Menue && window.Menue.offen()),
    fokus: f && f !== document.body ? (f.id ? '#' + f.id : f.tagName.toLowerCase() + ' ' + (f.textContent || '').trim().slice(0, 30)) : '' };
}
// Alles, was eine Person bemerken könnte: Text, Zustände, Eingaben, Rollstelle, und was die App nach außen gibt
function spur() {
  const z = [...document.querySelectorAll('[aria-expanded],[aria-pressed],[aria-checked],[aria-current],[aria-selected],details,input,select,textarea')].map((e) => [e.getAttribute('aria-expanded'), e.getAttribute('aria-pressed'), e.getAttribute('aria-checked'), e.getAttribute('aria-current'), e.getAttribute('aria-selected'), e.open, e.checked, e.value].join()).join('|');
  const f = document.activeElement;
  return { text: document.body.innerText.replace(/\s+/g, ' '), z, kl: document.documentElement.className + document.getElementById('app').className, y: Math.round(window.scrollY), feld: f && /^(INPUT|SELECT|TEXTAREA)$/.test(f.tagName) ? f.id || f.name : '', aus: JSON.stringify(window.__aus || {}) };
}

// ---------- Tabelle ----------
const kurz = (d) => (d.id ? '#' + d.id : d.kn ? '[' + d.kn + ']' : d.tk ? 't:' + d.tk : '„' + d.text + '“');
const name = (d) => kurz(d) + (d.text && !kurz(d).startsWith('„') ? ' „' + d.text + '“' : '') + (d.nr ? ' (' + (d.nr + 1) + '.)' : '');
TABELLE.ziele.forEach((e, i) => { e.nr = i; e.r = new RegExp('^(?:' + e.k + ')$', 'u'); e.ra = e.auf ? new RegExp(e.auf, 'u') : null; e.rt = e.text ? new RegExp('^(?:' + e.text + ')$', 'u') : null; e.rl = e.lage ? new RegExp('^(?:' + e.lage + ')$') : null; });
const eintrag = (d, seite, lage) => TABELLE.ziele.find((e) => (!e.ra || e.ra.test(seite)) && (!e.rl || e.rl.test(lage)) && (e.r.test(kurz(d)) || (d.kn && e.r.test('[' + d.kn + ']')) || (d.tk && e.r.test('t:' + d.tk)) || e.r.test('„' + d.text + '“') || (d.kl && d.kl.split(/\s+/).some((c) => e.r.test('.' + c)))) && (!e.rt || e.rt.test(d.text)));
const passtSeite = (muster, seite) => new RegExp('^(?:' + muster + ')$', 'u').test(seite);

let bau = Promise.resolve(); // Lagen nacheinander herstellen (eine Test-Lizenz für alle), dann zugleich prüfen
async function lauf(browser, lage, breite) {
  const t0 = Date.now(), wo = lage + ' ' + breite, funde = [], liste = [], zahl = { klicks: 0, seiten: 0, zurueck: 0, starts: 0, offen: 0, aussen: 0 }, benutzt = new Set();
  const s = await S.sitzung(browser, 'start', { breite, hoehe: breite < 1024 ? 800 : 768 }), { page } = s;
  await s.ctx.addInitScript(() => {
    const a = window.__aus = {}, mehr = (k) => { a[k] = (a[k] || 0) + 1; };
    window.print = () => mehr('drucken'); window.open = (u) => { mehr('fenster ' + u); return null; };
    try { navigator.share = () => { mehr('teilen'); return Promise.resolve(); }; navigator.clipboard.writeText = () => { mehr('kopieren'); return Promise.resolve(); }; } catch (e) { /* schreibgeschützt */ }
    const kl = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download || !this.isConnected) { mehr('speichern'); return undefined; } return kl.call(this); };
    HTMLInputElement.prototype.click = ((alt) => function () { if (this.type === 'file') { mehr('datei'); return undefined; } return alt.call(this); })(HTMLInputElement.prototype.click);
  });
  const fund = (art, seite, d, soll, ist) => { funde.push({ art, seite, knopf: d ? name(d) : '', soll, ist, wo }); if (process.env.KZ_LOG) console.log('  FUND ' + [art, seite, d ? name(d) : '', soll, ist].join(' | ')); };
  // Lage einmal wie eine Person herstellen, dann den Speicher des Geräts festhalten; jeder Neustart beginnt genau dort
  const L = LAGEN[lage], z = await (bau = bau.catch(() => {}).then(() => L.bauen(s, S))), start = await page.evaluate(() => Promise.resolve(window.__solo.fertig()).then(() => Object.assign({}, localStorage)));
  const url = z && z.url || s.url;
  const O = () => page.evaluate(ort);
  const ruhe = async () => { let a = '', n = 0; for (let i = 0; i < 25; i++) { await page.waitForTimeout(60); const b = await page.evaluate(ort).then((o) => o.seite + o.y + o.h.join(), () => '?'); if (b === a) { if (++n >= 2) break; } else n = 0; a = b; } };
  const neu = async () => {
    const tn = Date.now(); zahl.starts++; await page.goto(s.leer);
    await page.evaluate((o) => { window.name = 'PBSET:' + JSON.stringify(o); }, start);
    await page.goto(url); await page.waitForFunction(() => window.__solo && window.__solo.vgListe && document.getElementById('miete')); await page.waitForTimeout(250);
    await page.evaluate(() => { const b = document.getElementById('firstOk'); if (b && b.getClientRects().length) b.click(); });
    if (L.danach) await L.danach(s); await ruhe(); if (process.env.KZ_LOG) console.log('   neu ' + (Date.now() - tn) + ' ms');
  };
  const klick = async (d) => {
    if (!(await page.evaluate(KLICK.finde, d))) return '';
    const l = page.locator('[data-fv="1"]').first(); await l.scrollIntoViewIfNeeded({ timeout: 800 }).catch(() => {});
    try { await l.click({ timeout: 1200 }); return 'ja'; } catch (e) { if (!(await l.count())) return 'ja'; try { await l.evaluate((x) => x.click()); return 'verdeckt'; } catch (x) { return ''; } }
  };
  const seiten = new Map(), reihe = [], gesehen = new Map();
  const merke = async (weg, o) => { const els = await page.evaluate(KLICK.elemente); const x = { key: o.seite, weg, els, o }; seiten.set(o.seite, x); reihe.push(x); return x; };
  const hin = async (x) => { await neu(); for (const d of x.weg) { if (!(await klick(d))) return false; await ruhe(); } return (await O()).seite === x.key; };
  await neu(); await merke([], await O());
  for (let i = 0; i < reihe.length; i++) {
    const x = reihe[i]; zahl.seiten++;
    if (Date.now() - t0 > ZEIT) { zahl.offen += x.els.length; continue; }
    if (!(await hin(x))) { fund('weg', x.key, x.weg[x.weg.length - 1], 'zweimal derselbe Weg führt zur selben Seite', (await O()).seite); continue; }
    let basis = await page.evaluate(spur);
    const texte = new Map();
    for (const d of x.els) {
      if (Date.now() - t0 > ZEIT) { zahl.offen++; continue; }
      const e = eintrag(d, x.key, lage); if (e) benutzt.add(e.nr);
      const zeile = { seite: x.key, knopf: name(d), kl: d.kl, art: d.art, href: d.href, global: d.global }; if (SAMMELN) liste.push(zeile);
      if (!e) fund('ohne Eintrag', x.key, d, 'Eintrag in test/daten/klick-ziele.json', d.href || '');
      if (d.extern) { zahl.aussen++; if (e && !(e.art === 'datei' ? !d.href : e.art === 'aussen' && new RegExp(e.ziel, 'i').test(d.href))) fund('außen', x.key, d, e.art + ' ' + (e.ziel || ''), d.href); zeile.nach = 'außen ' + d.href; continue; }
      // Gleiche Knöpfe (Menü, Kopfzeile) je Lage auf höchstens drei Seiten, gleichartige Zeilen einer Liste zweimal
      const kopie = (d.global ? 'global|' : x.key.replace(/ :.*$/, (m) => m.replace(/\/.*/, '')) + '|') + (e && e.gruppe ? e.nr : kurz(d)), mal = gesehen.get(kopie) || 0; gesehen.set(kopie, mal + 1);
      if (mal >= (d.global ? 3 : 2) || (e && e.art === 'nicht')) { zeile.nach = 'schon geprüft'; continue; }
      if (NUR && !NUR.test(x.key) && i > 0) continue;
      const vor = await O(); let ging = await klick(d);
      if (!ging) { if (await hin(x)) { basis = await page.evaluate(spur); ging = await klick(d); } if (!ging) { zeile.nach = 'nicht mehr da'; continue; } }
      zahl.klicks++; const tk = Date.now(); await ruhe(); const o = await O(), nach = await page.evaluate(spur);
      if (s.fehler.length) { fund('Skriptfehler', x.key, d, 'kein Fehler', s.fehler.splice(0).join(' ')); }
      if (ging === 'verdeckt') fund('verdeckt', x.key, d, 'frei anklickbar', 'etwas liegt darüber');
      const gleich = nach.text === basis.text && nach.z === basis.z && nach.kl === basis.kl && nach.aus === basis.aus && nach.feld === basis.feld && Math.abs(nach.y - vor.y) < 40;
      zeile.nach = o.seite + (o.seite === x.key ? gleich ? ' (nichts)' : ' (ändert sich)' : '') + ' | ' + o.h.slice(0, 4).join(' / ') + (nach.aus !== basis.aus ? ' | ' + nach.aus : '') + (nach.feld !== basis.feld ? ' | Feld ' + nach.feld : ''); zeile.vorgang = o.vorgang; if (process.env.KZ_LOG) console.log(Math.round((Date.now() - t0) / 1000) + ' s (' + (Date.now() - tk) + ' ms) ' + x.key + ' › ' + name(d) + ' → ' + zeile.nach.slice(0, 160));
      if (e) {
        const ziel = e.ziel || (e.art === 'bleibt' || e.art === 'waehlt' || e.art === 'klappt' || e.art === 'macht' ? null : '');
        if (e.art === 'geht' && !passtSeite(e.ziel, o.seite)) fund('Ziel', x.key, d, e.ziel, o.seite + ' | ' + o.h.slice(0, 3).join(' / '));
        else if (!['geht', 'zurueck'].includes(e.art) && o.seite !== x.key && !(ziel && passtSeite(ziel, o.seite))) fund('Ziel', x.key, d, 'bleibt auf der Seite', o.seite + ' | ' + o.h.slice(0, 3).join(' / '));
        if (e.h && !o.h.some((t) => new RegExp(e.h, 'iu').test(t))) fund('Überschrift', x.key, d, e.h, o.h.slice(0, 6).join(' / '));
        if (gleich && o.seite === x.key && !e.wirkungslos) fund('ohne Wirkung', x.key, d, 'etwas passiert', 'nichts');
        if (e.aus && nach.aus === basis.aus) fund('ohne Wirkung', x.key, d, e.aus, 'nichts gespeichert, gedruckt, geteilt oder kopiert');
        if (!e.vorgang && o.vorgang !== vor.vorgang) fund('Vorgang', x.key, d, 'Vorgang „' + vor.vorgang + '“ bleibt offen', '„' + o.vorgang + '“');
        const alt = texte.get(d.text); if (d.text && alt && alt.ziel !== o.seite && !e.gruppe && !alt.gruppe) fund('gleiche Beschriftung', x.key, d, alt.ziel, o.seite); if (d.text && !alt) texte.set(d.text, { ziel: o.seite, gruppe: e.gruppe });
      }
      if (o.seite !== x.key) {
        if (!seiten.has(o.seite) && x.weg.length < TIEFE) await merke([...x.weg, d], o);
        // Zurück: woher ich kam, gleiche Stelle, gleicher Vorgang. Hauptbereiche des Menüs (Start, Mein Ordner …) sind keine Ebene tiefer
        if (e && e.zurueck !== false && e.art === 'geht' && !d.global) {
          const wie = ['Knopf', 'Taste', 'Browser'][zahl.zurueck++ % 3], kn = page.locator('[data-nav-zurueck]').locator('visible=true').first();
          if (wie === 'Knopf' && await kn.isVisible().catch(() => false)) await kn.click({ timeout: 1000 }).catch(() => {}); else if (wie === 'Browser') await page.goBack({ timeout: 1500 }).catch(() => {}); else await page.evaluate(() => { if (window.__fvZurueck) window.__fvZurueck(); });
          await ruhe(); const r = await O(), soll = e.zurueck || null;
          if (soll ? !passtSeite(soll, r.seite) : r.seite !== x.key) fund('Zurück (' + wie + ')', x.key, d, soll || x.key, 'von ' + o.seite + ' nach ' + r.seite);
          else if (r.vorgang !== vor.vorgang) fund('Zurück (' + wie + ')', x.key, d, 'Vorgang „' + vor.vorgang + '“', '„' + r.vorgang + '“');
          else { const y0 = d.y0 || 0; if (y0 > 0 && Math.abs(r.y - y0) > 200) fund('Zurück (' + wie + ')', x.key, d, 'gleiche Stelle ' + y0, 'Stelle ' + r.y); }
        }
      }
      const jetzt = await page.evaluate(spur).catch(() => null);
      if (!jetzt || jetzt.text !== basis.text || jetzt.z !== basis.z || jetzt.kl !== basis.kl) { if (!(await hin(x))) { fund('weg', x.key, d, 'Seite wieder erreichbar', (await O()).seite); break; } basis = await page.evaluate(spur); } else basis = jetzt;
    }
  }
  await s.ctx.close();
  return { lage, breite, funde, liste, zahl, benutzt, dauer: Math.round((Date.now() - t0) / 1000) };
}

(async () => {
  if (!fs.existsSync(S.appDatei('start'))) { console.error('Fehlt: dist/solo-start.html (node scripts/build.js)'); process.exit(2); }
  let l = []; Object.keys(LAGEN).forEach((x) => (LAGEN[x].breiten || [390, 1366]).forEach((b) => l.push([x, b])));
  if (arg('lage')) l = l.filter((x) => arg('lage').split(',').includes(x[0])); if (arg('breite')) l = l.filter((x) => arg('breite').split(',').includes(String(x[1])));
  if (arg('teil')) { const [k, n] = arg('teil').split('/').map(Number); l = l.filter((x, i) => i % n === k - 1); }
  const browser = await S.starte(), alle = [], aus = [];
  const eine = async ([x, b]) => {
    const r = await lauf(browser, x, b); alle.push(...r.funde); aus.push(...r.liste.map((y) => Object.assign({ lage: x, breite: b }, y)));
    console.log('[klick-ziele] ' + x + ' ' + b + ' px: ' + r.zahl.klicks + ' Klicks auf ' + r.zahl.seiten + ' Seiten, ' + r.zahl.zurueck + '-mal zurück, ' + r.zahl.aussen + ' Links nach außen verglichen, ' + r.zahl.starts + ' Neustarts, ' + r.dauer + ' s' + (r.zahl.offen ? ' · OFFEN (Zeit): ' + r.zahl.offen : ''));
    if (r.zahl.offen) alle.push({ art: 'Zeit', seite: '', knopf: '', soll: 'alle Knöpfe geklickt', ist: r.zahl.offen + ' offen', wo: x + ' ' + b });
    if (SAMMELN) fs.writeFileSync(SAMMELN, JSON.stringify({ liste: aus, funde: alle }, null, 1));
  };
  const reihe = l.slice(), platz = async () => { while (reihe.length) await eine(reihe.shift()); };
  await Promise.all(Array.from({ length: Number(arg('zugleich', 1)) }, platz));
  await browser.close();
  const g = new Map(); alle.forEach((f) => { const k = [f.art, f.seite, f.knopf, f.soll, f.ist].join('|'); const y = g.get(k) || Object.assign({ orte: [] }, f); y.orte.push(f.wo); g.set(k, y); });
  g.forEach((f) => console.log('FAIL [klick-ziele] ' + f.art + ' · ' + f.seite + ' · ' + f.knopf + ' · sollte: ' + f.soll + ' · war: ' + f.ist + '  (' + f.orte.join(', ') + ')'));
  console.log(g.size ? '[klick-ziele] ' + g.size + ' Funde' : '[klick-ziele] jeder Klick führt ans richtige Ziel'); process.exit(g.size ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
