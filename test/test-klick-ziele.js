// [klick-ziele] Jeder Klick führt dorthin, wo er soll (Auftrag David 27.12.2026: „Werden auch die Wege geprüft? Dass jeder Klick dich dahin bringt, wo er soll.“).
// Die Zieltabelle test/daten/klick-ziele.json sagt zu jedem Knopf, Link, Reiter und Menüpunkt, welches Ziel seine Beschriftung verspricht (aus Beschriftung und docs/, nicht aus dem
// heutigen Verhalten abgeschrieben). Der Test geht in jeder Lage (LAGEN) alle Seiten durch, klickt jeden Knopf wirklich an und vergleicht: Seite, Reiter, Antrag, Überschrift, Vorgang.
// Danach zurück (abwechselnd „← Zurück“, Zurück-Taste von Android, Browser): dieselbe Seite, dieselbe Stelle, derselbe Vorgang, nichts verloren.
// Rot auch bei: Knopf ohne Eintrag in der Tabelle, Knopf ohne Wirkung, Knopf verdeckt, gleiche Beschriftung mit verschiedenem Ziel auf einer Seite, Link nach außen passt nicht zur Beschriftung.
// Benutzt die vorhandene Mechanik: Knöpfe finden aus tools/freigabe/klick-abdeckung.js, Sitzung und Lizenz aus test/pruefbibliothek/seiten.js.
// Aufruf: node test/test-klick-ziele.js [--lage leer,check] [--breite 390,1366] [--teil 1/8] [--seite Muster] [--zeit Sekunden je Lage] [--zugleich 3] [--sammeln Datei] [--auswerten Ordner mit den gesammelten Dateien] [--suche 1 (nur mit --lage nötig)]   (vorher node scripts/build.js)
/* global window, document, getComputedStyle, Antragsfragen, HTMLAnchorElement, HTMLInputElement, Suche, Rules, innerWidth, innerHeight */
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
  let af = aw && typeof Antragsfragen !== 'undefined' && Antragsfragen.seite ? String(Antragsfragen.seite() || '') : ''; const awh = aw ? ((document.querySelector('#aw .aw h2') || {}).textContent || '').replace(/\u00ad/g, '') : '';
  // Seiten im Antrag, die der Fragen-Bildschirm nicht selbst kennt, am Namen erkennen; Grundsicherungsgeld (eigene Seiten) ganz am Namen
  af = /^Konto und Nummern/.test(awh) ? 'konto' : /^Formulare vom Amt holen/.test(awh) ? 'holen' : /^Lese-Blatt/.test(awh) ? 'leseblatt' : /^Heute schon/.test(awh) ? 'vorab' : af || (aw === 'wahl' ? '' : awh);
  const wurzel = L.blatt && L.blatt[0] !== '.' && $(L.blatt) || (aw && $('aw')) || document;
  const h = [...wurzel.querySelectorAll('h1,h2,h3,summary,legend,.es-q,#sfFrage,#pa-q')].filter(sicht).map((e) => e.textContent.replace(/\u00ad/g, '').trim().replace(/\s+/g, ' ').slice(0, 80)).filter(Boolean);
  const f = document.activeElement;
  // Hilfe und Suche sind überall dasselbe Fenster
  return { seite: /^(hilfeFenster|suFenster)$/.test(L.blatt) ? '[' + L.blatt + ']' : pfad + (L.blatt ? ' [' + L.blatt + ']' : pm && !aw ? ' [mappe]' : '') + (reiter ? ' @' + reiter : '') + (aw ? ' :' + aw + (af ? '/' + af.replace(/\/{2,}/g, '').replace(/\d+/g, 'n').slice(0, 40) : '') : ''), h, vorgang: window.__solo && window.__solo.aktiv ? window.__solo.aktiv() : '', y: Math.round(window.scrollY), vorn: ([...wurzel.querySelectorAll('h2,h3,summary')].filter((e) => sicht(e) && e.getBoundingClientRect().top >= 50 && e.getBoundingClientRect().top < innerHeight).concat(f && f.tagName === 'SUMMARY' && f.getBoundingClientRect().top >= 50 && f.getBoundingClientRect().top < innerHeight - 30 ? [f] : []).pop() || { textContent: '' }).textContent.replace(/\u00ad/g, '').trim(), menue: !!(window.Menue && window.Menue.offen()),
    fokus: f && f !== document.body ? (f.id ? '#' + f.id : f.tagName.toLowerCase() + ' ' + (f.textContent || '').trim().slice(0, 30)) : '' };
}
// Alles, was eine Person bemerken könnte: Text, Zustände, Eingaben, Rollstelle, und was die App nach außen gibt
function spur() {
  const z = [...document.querySelectorAll('[aria-expanded],[aria-pressed],[aria-checked],[aria-current],[aria-selected],details,input,select,textarea')].map((e) => [e.getAttribute('aria-expanded'), e.getAttribute('aria-pressed'), e.getAttribute('aria-checked'), e.getAttribute('aria-current'), e.getAttribute('aria-selected'), e.open, e.checked, e.value].join()).join('|');
  const f = document.activeElement; // vorn: der angesprungene Abschnitt (Fokus), er muss im Bild sein
  return { text: document.body.innerText.replace(/\s+/g, ' '), z, kl: document.documentElement.className + document.getElementById('app').className, y: Math.round(window.scrollY), feld: f && /^(INPUT|SELECT|TEXTAREA)$/.test(f.tagName) ? f.id || f.name : '', aus: JSON.stringify(window.__aus || {}), meldung: [...document.querySelectorAll('#aw .aw-meldung[role="alert"]')].some((e) => e.getClientRects().length && e.textContent.trim()) };
}

// ---------- Tabelle ----------
const kurz = (d) => (d.id ? '#' + d.id : d.kn ? '[' + d.kn + ']' : d.tk ? 't:' + d.tk : '„' + d.text + '“');
const name = (d) => kurz(d) + (d.text && !kurz(d).startsWith('„') ? ' „' + d.text + '“' : '') + (d.nr ? ' (' + (d.nr + 1) + '.)' : '');
TABELLE.ziele.forEach((e, i) => { e.nr = i; e.r = new RegExp('^(?:' + e.k + ')$', 'u'); e.ra = e.auf ? new RegExp(e.auf, 'u') : null; e.rt = e.text ? new RegExp('^(?:' + e.text + ')$', 'u') : null; e.rl = e.lage ? new RegExp('^(?:' + e.lage + ')$') : null; });
const eintrag = (d, seite, lage) => TABELLE.ziele.find((e) => (!e.tag || e.tag === d.tag) && (!e.ra || e.ra.test(seite)) && (!e.rl || e.rl.test(lage)) && (e.r.test(kurz(d)) || (d.kn && e.r.test('[' + d.kn + ']')) || (d.id && e.r.test('#' + d.id)) || (d.tk && e.r.test('t:' + d.tk)) || e.r.test('„' + d.text + '“') || (d.kl && d.kl.split(/\s+/).some((c) => e.r.test('.' + c)))) && (!e.rt || e.rt.test(d.text)));
// Auswahlfelder und Aufklapper versprechen kein Ziel: Sie müssen etwas bewirken und auf der Seite bleiben. Alles andere braucht einen eigenen Eintrag
const VON_SELBST = [{ nr: -1, art: 'klappt', p: (d) => d.tag === 'summary' }, { nr: -2, art: 'waehlt', p: (d) => /^(checkbox|radio|switch)$/.test(d.art) }, { nr: -3, art: 'waehlt', gruppe: true, p: (d) => /^af(-id)?=/.test(d.kn) || / af-id=/.test(d.kn) }];
const regel = (d, seite, lage) => eintrag(d, seite, lage) || VON_SELBST.find((e) => e.p(d));
// „← Zurück“: dorthin, woher ich kam, oder eine Ebene hoch (docs/SEITEN-AUFBAU.md, Regel 9)
const hochVon = (k) => k.replace(/ [:@].*$/, '').replace(/\/[^/]*$/, '');
// Ziel ohne „@Reiter“ gilt mit jedem Reiter im Fall; $1 kommt aus der Kennung (aw-wahl=wohngeld → :wohngeld)
const passtSeite = (muster, seite) => new RegExp('^(?:' + muster + ')$', 'u').test(muster.includes('@') ? seite : seite.replace(/ @\w+/, ''));
const zielVon = (e, d, seite) => { if (e.ziel && e.ziel.includes('$antrag')) return e.ziel.replace('$antrag', (/ :(\w+)/.exec(seite) || [])[1] || '-');  const m = e.ziel && e.ziel.includes('$1') && [kurz(d), '[' + d.kn + ']'].map((x) => e.r.exec(x)).find((x) => x); return m ? e.ziel.replace('$1', m.slice(1).find((x) => x) || '') : e.ziel; };

// Ein einzelner Knopf auf einer Seite. Im Fall (@Reiter) sind die Fragen des Checks dieselben wie ohne Fall
const einzelKey = (seite, d) => seite.replace(/^.* :(\w+).*$/, ':$1').replace(/^(leistungen\/sf-\w+) @\w+/, '$1') + '|' + name(d);
// Begründete Ausnahmen („ausnahmen“ in der Tabelle): derselbe Knopf je Zeile einer Datenliste oder an anderer Stelle einzeln geprüft
const ausnahme = (seite, d) => (TABELLE.ausnahmen || []).find((a) => new RegExp(a.seite).test(seite) && new RegExp(a.knopf).test(typeof d === 'string' ? d : name(d)));
const antwort = (seite, d) => (/ :/.test(seite) ? /^af(-id)?=/.test(d.kn) || / af-id=/.test(d.kn) : /leistungen\/sf-/.test(seite) && /^(i|k)=/.test(d.kn));
const LAGE_NAMEN = /^(Ich|Mama|Oma|Fall (Mira|Okan|Lena))$/; // Vorgänge der Lagen (test/klick-lagen.js)
let bau = Promise.resolve(); // Lagen nacheinander herstellen (eine Test-Lizenz für alle), dann zugleich prüfen
async function lauf(browser, lage, breite) {
  const wie = LAGEN[lage].wie || lage; // Name der Lage in der Zieltabelle
  const t0 = Date.now(), wo = lage + ' ' + breite, funde = [], liste = [], zahl = { klicks: 0, seiten: 0, zurueck: 0, starts: 0, offen: 0, antworten: 0, antwortBleibt: 0, antwortZurueck: 0, aussen: 0, feld: 0, gleich: 0, nicht: 0, weg: 0, ohneStelle: 0 }, benutzt = new Set(); // testguete: ok nur Laufzeit
  const s = await S.sitzung(browser, 'start', { breite, hoehe: breite < 1024 ? 800 : 768 }), { page } = s; let fragen = 0; page.on('dialog', () => { fragen++; }); // Rückfrage des Browsers („wirklich zurücksetzen?“) ist eine Wirkung; abgelehnt wird sie in seiten.js
  await s.ctx.addInitScript(() => {
    // Stelle im Moment des Klicks: Verdeckt eine feste Leiste den Knopf, rollt Playwright vor dem Klick noch einmal nach
    window.addEventListener('click', (ev) => { const z = document.querySelector('[data-fv="1"]'); if (z && (ev.target === z || z.contains(ev.target))) window.__kzStelle = { y0: Math.round(window.scrollY), top0: z.getBoundingClientRect().top, hoch0: document.documentElement.scrollHeight }; }, true);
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
  const ruhe = async () => { let a = '', n = 0; for (let i = 0; i < 25; i++) { await page.waitForTimeout(60); const b = await page.evaluate(ort).then((o) => o.seite + o.y + o.h.join(), () => '?'); if (b === a) { if (++n >= 2) break; } else n = 0; a = b; } }; // testguete: ok fragt wiederholt ab, bis die Seite ruhig ist
  const neu = async () => {
    const tn = Date.now(); zahl.starts++; await page.goto(s.leer).catch(async (e) => { if (!/ERR_ABORTED/.test(e.message)) throw e; await page.waitForTimeout(500); await page.goto(s.leer); }); /* der letzte Klick lud die Seite gerade selbst neu: einmal wiederholen */ // testguete: ok nur Laufzeit
    await page.evaluate((o) => { window.name = 'PBSET:' + JSON.stringify(o); }, start);
    await page.goto(url); await page.waitForFunction(() => window.__solo && window.__solo.vgListe && document.getElementById('miete')); await page.waitForTimeout(250); // testguete: ok fragt wiederholt ab, bis die Seite ruhig ist
    await page.evaluate(() => { const b = document.getElementById('firstOk'); if (b && b.getClientRects().length) b.click(); });
    if (L.danach) await L.danach(s); await ruhe(); if (process.env.KZ_LOG) console.log('   neu ' + (Date.now() - tn) + ' ms'); // testguete: ok nur Laufzeit
  };
  const stelleMerken = async (d) => Object.assign(d, { y0: null, top0: null, hoch0: null }, await page.evaluate(() => window.__kzStelle).catch(() => null)); // null = nicht gemessen
  const klick = async (d) => {
    fragen = 0;
    if (!(await page.evaluate(KLICK.finde, d))) { // Punkt hinter „Weitere anzeigen“ derselben Liste: erst aufklappen
      if (!(await page.evaluate((kn) => { const p = (/af-id=([^#\]]*#[^:\]]*(?::[^:\]]*)*):[^:\]]*$/.exec(kn || '') || [])[1], b = p && [...document.querySelectorAll('#aw [data-af-id]')].find((x) => x.getAttribute('data-af-id') === p + ':weitere' && x.getClientRects().length); if (b) b.click(); return !!b; }, d.kn))) return '';
      await ruhe(); if (!(await page.evaluate(KLICK.finde, d))) return '';
    }
    const l = page.locator('[data-fv="1"]').first(); await l.scrollIntoViewIfNeeded({ timeout: 800 }).catch(() => {}); d.schon = await l.evaluate((x) => x.getAttribute('aria-pressed') === 'true' || !!x.checked || !!(x.tagName === 'SUMMARY' && x.closest('.pc-liste-an #cards article:not(.pc-aus) > details.karte[open]') === x.parentElement) /* PC: gewählte Hilfe steht rechts und bleibt offen, Test [pc-karte-offen] */).catch(() => false); await page.evaluate((id) => { window.__kzStelle = null; if (id === 'loeschJa') window.__SOLO_FRISCH__ = true; }, d.id); // Löschen wie in der echten App: danach ist ein leerer Vorgang offen (src/vorgaenge.js sitzung)
    try { await l.click({ timeout: 1200 }); await stelleMerken(d); return 'ja'; } catch (e) { if (!(await l.count())) { await stelleMerken(d); return 'ja'; } try { await l.evaluate((x) => x.click()); await stelleMerken(d); return 'verdeckt'; } catch (x) { return ''; } }
  };
  // Eine Antwort: ausgewählt, weiter geht es zu einer anderen Seite, „Zurück“ führt wieder her und die Antwort steht noch da. Welche Folgefrage fachlich richtig ist, prüfen die Tests der Fragen (test-fragen-…, test-schritte.js)
  const gewaehlt = async (d) => (await page.evaluate(KLICK.finde, d)) ? page.locator('[data-fv="1"]').first().evaluate((x) => { const a = ['aria-pressed', 'aria-checked', 'aria-selected'].map((y) => x.getAttribute(y)).find((y) => y !== null); return a ? a === 'true' : 'checked' in x && /checkbox|radio/.test(x.type) ? x.checked : null; }) : null; // null: kein Merkmal
  const genau = (o) => o.seite + '|' + o.h.filter((t) => !/^Fertig: \d+$/.test(t)).slice(0, 3).join('|');
  const antwortPruefen = async (x, d, o) => {
    zahl.antworten++; let hier = null, dort = o;
    if (o.seite === x.key) { // im Antrag: erst wählen, dann „Weiter“
      const w = await gewaehlt(d); if (w === false && !d.schon && !(TABELLE.antwortAnders || []).some((a) => new RegExp(a.knopf).test(name(d)))) { if (process.env.KZ_LOG) console.log('  gewählt: ' + await page.evaluate(() => [...document.querySelectorAll('#aw [aria-pressed="true"]')].map((e) => (e.getAttribute('data-af-id') || '').split('#')[1] + '|' + e.className).join(' ')) + ' · ' + await page.evaluate(() => document.querySelectorAll('[data-fv="1"]').length)); fund('Antwort', x.key, d, 'ausgewählt', 'nicht ausgewählt'); return; } hier = await O();
      const k = page.locator('#aw .aw-weiter, #sfWeiter').locator('visible=true').first(); if (d.schon || !(await k.count()) || !(await k.isEnabled())) return; await k.click({ timeout: 1200 }).catch(() => {}); await ruhe(); dort = await O(); if (genau(dort) === genau(hier)) { zahl.antwortBleibt++; return; } // auf der Seite fehlt noch etwas anderes
    }
    if (/sf-(ergebnis|uebersicht)/.test(dort.seite)) return; // Von dort führt „Zurück“ nach der festen Regel zur Übersicht
    await page.evaluate(() => { if (window.__fvZurueck) window.__fvZurueck(); }); await ruhe(); const r = await O(); zahl.antwortZurueck++;
    if (hier ? genau(r) !== genau(hier) : r.seite !== x.key) { fund('Antwort: Zurück', x.key, d, hier ? genau(hier) : x.key, 'von ' + dort.seite + ' nach ' + genau(r)); return; }
    if (!d.schon && (await gewaehlt(d)) === false && !(TABELLE.antwortAnders || []).some((a) => new RegExp(a.knopf).test(name(d)))) fund('Antwort: Zurück', x.key, d, 'Antwort steht noch da', 'nicht mehr ausgewählt');
  };
  const seiten = new Map(), reihe = [], gesehen = new Map(), bekannt = new Map(), weg0 = L.nur ? new RegExp(L.nur) : null, erste = new Map(); // erste: Seiten, die direkt von der ersten abgehen
  // Teil einer Lage (test/klick-lagen.js haelfte, teile): feste Zuordnung nach dem Namen der Seite, in allen Läufen gleich; der Startwert verteilt die großen Seiten (Ergebnis, Anträge, Briefe, Ordner) gleichmäßig
  const andere = (seite, weg) => { if (L.haelfte === undefined) return false; if (weg.length === 1) erste.set(seite, [...seite].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 519) % L.teile); return erste.has(seite) && erste.get(seite) !== L.haelfte; };
  const holen = async (seite) => (await page.evaluate(KLICK.elemente)).map((d) => (d.global && / :/.test(seite) && !/^(#(mn|nav|ap|pc)|\[ansicht=)/.test(kurz(d)) ? Object.assign(d, { global: false }) : d)); // Ein Antrag liegt außerhalb der Ansichten: Seine Knöpfe gehören zu dieser Seite, nicht zu jeder
  // Seiten in einem Antrag klicken die Lagen „ende-…“ ganz durch; sonst nur die erste, auf der man landet (sonst ginge jede Lage durch alle 20 Anträge)
  const nurKurz = (seite, von) => !/^ende-/.test(lage) && / :/.test(seite) && / :/.test(von || '');
  const merke = async (weg, o, von, tief = 0) => { const els = await holen(o.seite); const x = { key: o.seite, tief, weg, els, o, von, ueber: weg.length ? kurz(weg[weg.length - 1]) : '' }; /* ueber: Knopf, der hierher führte */ seiten.set(o.seite, x); if (process.env.KZ_SEITEN) console.log('   Seite ' + weg.length + ' ' + o.seite + (andere(o.seite, weg) ? ' (anderer Teil)' : '')); if (!weg.length || (!andere(o.seite, weg) && (!weg0 || weg0.test(o.seite)) && !nurKurz(o.seite, von))) reihe.push(x); bekannt.set(o.seite, new Set(els.map(name))); return x; };
  // Dieselbe Seite zeigt nach dem Klick neue Knöpfe (aufgeklappt, gewählt, nächster Schritt): auch die kommen dran, jeder einmal
  let bisher = []; // Antworten, die auf dieser Seite seit dem letzten Aufbau schon gewählt sind: Manche Knöpfe gibt es nur mit ihnen zusammen
  const mehr = async (x, d) => { const da = bekannt.get(x.key), els = (await holen(x.key)).filter((e) => !e.global && !da.has(name(e))); els.forEach((e) => da.add(name(e))); if (els.length && !(/ :/.test(x.key) && !/^ende-/.test(lage)) && x.tief < (L.tiefe ? L.tiefe + 1 : TIEFE)) reihe.push({ key: x.key, tief: x.tief + 1, weg: [...x.weg, ...bisher, d], els, o: x.o, von: x.von }); };
  const hin = async (x) => { bisher = []; await neu(); for (const d of x.weg) { if (!(await klick(d))) return false; await ruhe(); } return (await O()).seite === x.key; };
  // Ohne Wirkung zählt erst, wenn derselbe Klick auf der frisch aufgebauten Seite wieder nichts bewirkt (ein Neuzeichnen im selben Moment ist kein toter Knopf)
  const nochmal = async (x, d) => { if (!(await hin(x))) return false; const a = await page.evaluate(spur); if (!(await klick(d))) return false; await ruhe(); const b = await page.evaluate(spur); return a.text !== b.text || a.kl !== b.kl || a.aus !== b.aus || a.feld !== b.feld; };
  await neu(); await merke([], await O());
  for (let i = 0; i < reihe.length; i++) {
    const x = reihe[i]; zahl.seiten++;
    // Kennung eines Knopfs: Seite (ohne Antragsseite) und Knopf, bei Listen der Eintrag der Tabelle. Zähler „gesehen“ zählt nur echte Klicks
    const kenn = (d, e) => (d.global ? 'global|' : x.key.replace(/ :.*$/, (m) => m.replace(/\/.*/, '')) + '|') + (e && e.gruppe ? '=' + e.nr : kurz(d));
    const istFeld = (d, e) => !(L.voll === true || (L.voll && new RegExp(L.voll).test(x.key + ' · ' + kurz(d)))) && e && /^(macht|waehlt)$/.test(e.art) && !d.global && (e.nr < 0 || /^(leistungen|briefe\/|pflege)/.test(x.key)) && !/mappe| :/.test(x.key);
    // Jeder verschiedene Knopf einmal (David 28.12.2026): auch jeder Eintrag einer Liste, jede Antwort, jeder von mehreren gleich benannten. Antworten im Check in den Lagen „voll“, im Antrag in „ende-…“, sonst nur zwei Vertreter
    const einzeln = (d) => !d.global && !ausnahme(x.key, d) && (/ :/.test(x.key) ? /^ende-/.test(lage) || (/ :formulare\/Deine/.test(x.key) && /^(check|berater1)$/.test(lage)) || (lage === 'antrag' && /#(familienstand|neben):/.test(kurz(d))) : !/leistungen\/sf-(?!ergebnis)/.test(x.key) || L.voll === true) && !gesehen.has('1|' + einzelKey(x.key, d));
    // warum nicht geklickt: '' = klicken. „gleich“ = derselbe Knopf wurde in dieser Lage schon oft genug wirklich geklickt; „feld“ = nur in den Lagen „voll“
    const lass = (d, e) => (d.extern ? 'extern' : istFeld(d, e) ? 'feld' : e && e.art === 'nicht' ? 'nicht' : (gesehen.get(kenn(d, e)) || 0) >= (d.global ? 3 : 2) && !einzeln(d) ? 'gleich' : '');
    const zeig = (d, e, status) => { const z = { seite: x.key, knopf: name(d), kenn: kenn(d, e), einzel: einzelKey(x.key, d), status, kl: d.kl, art: d.art, href: d.href, global: d.global }; if (SAMMELN) liste.push(z); return z; };
    if (x.weg.length && x.els.every((d) => { const e = regel(d, x.key, wie); return e && /^(feld|gleich|nicht)$/.test(lass(d, e)); })) { x.els.forEach((d) => { const e = regel(d, x.key, wie), w = lass(d, e); zahl[w]++; zeig(d, e, w); }); continue; } // nichts Neues: Seite nicht noch einmal aufbauen
    if (Date.now() - t0 > ZEIT) { zahl.offen += x.els.length; x.els.forEach((d) => zeig(d, regel(d, x.key, wie), 'offen')); continue; } // testguete: ok nur Laufzeit
    if (!(await hin(x))) { fund('weg', x.key, x.weg[x.weg.length - 1], 'zweimal derselbe Weg führt zur selben Seite', (await O()).seite); continue; }
    let basis = await page.evaluate(spur);
    const texte = new Map(); let verstellt = false; // Antworten der Seite schon durchprobiert: vor dem nächsten anderen Knopf neu aufbauen, sonst führt derselbe Weg woandershin
    for (const d of x.els) {
      if (Date.now() - t0 > ZEIT) { zahl.offen++; zeig(d, regel(d, x.key, wie), 'offen'); continue; } // testguete: ok nur Laufzeit
      const e = regel(d, x.key, wie); if (e) benutzt.add(e.nr);
      const warum = lass(d, e), zeile = zeig(d, e, warum || 'offen');
      if (!e) fund('ohne Eintrag', x.key, d, 'Eintrag in test/daten/klick-ziele.json', d.href || '');
      if (d.extern) { zahl.aussen++; if (e && !(e.art === 'datei' ? !d.href : e.art === 'aussen' && new RegExp(e.ziel, 'i').test(d.href))) fund('außen', x.key, d, e.art + ' ' + (e.ziel || ''), d.href); zeile.nach = 'außen ' + d.href; continue; }
      if (warum) { zahl[warum]++; continue; }
      if (NUR && !NUR.test(x.key) && i > 0) continue;
      if (verstellt && !antwort(x.key, d)) { verstellt = false; if (!(await hin(x))) { fund('weg', x.key, d, 'Seite wieder erreichbar', (await O()).seite); break; } basis = await page.evaluate(spur); }
      const vor = await O(), einzelnWar = einzeln(d); let ging = await klick(d);
      if (!ging) { if (await hin(x)) { basis = await page.evaluate(spur); ging = await klick(d); } if (!ging) { zeile.status = 'weg'; zahl.weg++; continue; } }
      zahl.klicks++; zeile.status = 'geklickt'; gesehen.set(zeile.kenn, (gesehen.get(zeile.kenn) || 0) + 1); gesehen.set('1|' + einzelKey(x.key, d), 1); const tk = Date.now(); await ruhe(); const o = await O(), nach = await page.evaluate(spur); // testguete: ok nur Laufzeit
      if (s.fehler.length) { fund('Skriptfehler', x.key, d, 'kein Fehler', s.fehler.splice(0).join(' ')); }
      if (ging === 'verdeckt') fund('verdeckt', x.key, d, 'frei anklickbar', 'etwas liegt darüber');
      const gleich = nach.text === basis.text && nach.z === basis.z && nach.kl === basis.kl && nach.aus === basis.aus && nach.feld === basis.feld && Math.abs(nach.y - vor.y) < 40 && !fragen && !nach.meldung && !(nach.feld && / felder=/.test(d.kn || '')); // Hinweis „Eine Angabe fehlt noch“ steht schon da; „Jetzt angeben“: Das Feld ist schon angesprungen
      zeile.nach = o.seite + (o.seite === x.key ? gleich ? ' (nichts)' : ' (ändert sich)' : '') + ' | ' + o.h.slice(0, 4).join(' / ') + (nach.aus !== basis.aus ? ' | ' + nach.aus : '') + (nach.feld !== basis.feld ? ' | Feld ' + nach.feld : ''); zeile.vorgang = o.vorgang; if (process.env.KZ_LOG) console.log(Math.round((Date.now() - t0) / 1000) + ' s (' + (Date.now() - tk) + ' ms) ' + x.key + ' › ' + name(d) + ' → ' + zeile.nach.slice(0, 160)); // testguete: ok nur Laufzeit
      if (e) {
        const ziel = zielVon(e, d, x.key);
        if (e.art === 'geht' && !passtSeite(ziel, o.seite)) fund('Ziel', x.key, d, ziel, o.seite + ' | ' + o.h.slice(0, 3).join(' / '));
        else if (!['geht', 'zurueck'].includes(e.art) && o.seite !== x.key && !(ziel && passtSeite(ziel, o.seite))) fund('Ziel', x.key, d, 'bleibt auf der Seite', o.seite + ' | ' + o.h.slice(0, 3).join(' / '));
        if (e.art === 'zurueck' && x.von && o.seite !== x.von) {
          // genau: über so einen Knopf hergekommen (z. B. „ändern“) → nur zurück zur Seite davor. Sonst auch das Ziel der Tabelle oder eine Ebene hoch
          const nurDavor = !!e.genau && new RegExp(e.genau).test(x.ueber);
          if (nurDavor || !(passtSeite(ziel || '-', o.seite) || o.seite.replace(/ [:@].*$/, '') === hochVon(x.key))) fund('Zurück (Knopf)', x.key, d, x.von, o.seite);
        }
        if (e.genau && !new RegExp(e.genau).test(x.ueber) && o.seite === x.von && !passtSeite(ziel + '|leistungen', o.seite)) fund('Zurück (Knopf)', x.key, d, 'vorige Frage: ' + ziel, o.seite);
        if (e.oben && !new RegExp(e.oben, 'u').test(o.vorn)) fund('Stelle', x.key, d, e.oben, o.vorn);
        if (e.h === '$' && !(o.seite === x.key && nach.meldung && e.k === '.aw-thema') /* Thema braucht erst eine Antwort hier: Die Seite sagt, was fehlt */) { const soll = d.text.replace(/\u00ad/g, '').replace(/: Alle(\s*\(\d+\))?$/, '').replace(/^(ändern|ansehen|Erklärung:|Ändern:) /, '').replace(/ ›$/, '').replace(/\s*\(\d+\)$/, ''), teil = soll.split(': '); if (!o.h.some((t) => t.includes(soll.slice(0, 40)) || (teil[1] && t.includes(teil[1])))) fund('Überschrift', x.key, d, soll, o.h.slice(0, 6).join(' / ')); }
        else if (e.h && !o.h.some((t) => new RegExp(e.h, 'iu').test(t))) fund('Überschrift', x.key, d, e.h, o.h.slice(0, 6).join(' / '));
        if (gleich && o.seite === x.key && !e.wirkungslos && !d.schon /* schon gewählt */ && !(await nochmal(x, d))) fund('ohne Wirkung', x.key, d, 'etwas passiert', 'nichts');
        if (e.aus && nach.aus === basis.aus) fund('ohne Wirkung', x.key, d, e.aus, 'nichts gespeichert, gedruckt, geteilt oder kopiert');
        if (e.leer ? o.vorgang !== vor.vorgang && LAGE_NAMEN.test(o.vorgang) : !e.vorgang && o.vorgang !== vor.vorgang) fund('Vorgang', x.key, d, e.leer ? 'nach dem Löschen kein anderer Vorgang offen' : 'Vorgang „' + vor.vorgang + '“ bleibt offen', '„' + o.vorgang + '“');
        const alt = texte.get(d.text); if (d.text && alt && alt.ziel !== o.seite && !e.gruppe && !alt.gruppe) fund('gleiche Beschriftung', x.key, d, alt.ziel, o.seite); if (d.text && !alt) texte.set(d.text, { ziel: o.seite, gruppe: e.gruppe });
      }
      if (o.seite === x.key) await mehr(x, d);
      if (e && antwort(x.key, d) && einzelnWar) { await antwortPruefen(x, d, o); if (o.seite === x.key) bisher.push(d); const da = await O().catch(() => null); if (da && da.seite === x.key) { basis = await page.evaluate(spur); verstellt = true; continue; } if (!(await hin(x))) { fund('weg', x.key, d, 'Seite wieder erreichbar', (await O()).seite); break; } basis = await page.evaluate(spur); continue; }
      else {
        if (!seiten.has(o.seite) && x.tief < (L.tiefe || TIEFE)) await merke([...x.weg, ...bisher, d], o, x.key, x.tief + 1);
        // Zurück: woher ich kam, gleiche Stelle, gleicher Vorgang. Hauptbereiche des Menüs (Start, Mein Ordner …) sind keine Ebene tiefer
        if (e && e.zurueck !== false && e.art === 'geht' && !d.global) {
          const wie = ['Knopf', 'Taste', 'Browser'][zahl.zurueck++ % 3], kn = page.locator('[data-nav-zurueck]').locator('visible=true').first();
          if (wie === 'Knopf' && await kn.isVisible().catch(() => false)) await kn.click({ timeout: 1000 }).catch(() => {}); else if (wie === 'Browser') await page.goBack({ timeout: 1500 }).catch(() => {}); else await page.evaluate(() => { if (window.__fvZurueck) window.__fvZurueck(); });
          await ruhe(); const r = await O(), soll = e.zurueck || null;
          if (r.seite !== x.key && !(soll && passtSeite(soll, r.seite))) fund('Zurück (' + wie + ')', x.key, d, soll || x.key, 'von ' + o.seite + ' nach ' + r.seite);
          else if (r.vorgang !== (e.vorgang ? o : vor).vorgang) /* „Fall öffnen“ wechselt den Vorgang gewollt: Er bleibt danach offen */ fund('Zurück (' + wie + ')', x.key, d, 'Vorgang „' + vor.vorgang + '“', '„' + r.vorgang + '“');
          else { const y0 = d.y0; if (y0 === null) zahl.ohneStelle++; if (r.seite === x.key && y0 > 0 && Math.abs(r.y - y0) > 60) { // gleiche Rollhöhe oder derselbe Knopf an derselben Stelle des Bildschirms
            const k = await page.evaluate(KLICK.finde, d) ? await page.locator('[data-fv="1"]').first().evaluate((e) => Math.round(e.getBoundingClientRect().top)) : null;
            const hoch = await page.evaluate(() => [document.documentElement.scrollHeight, innerHeight]), kuerzer = Math.abs(hoch[0] - d.hoch0) > 60 && k !== null && k >= 0 && k < hoch[1]; // Seite zeigt inzwischen anderes (z. B. bestätigt) und ist kürzer: Der Knopf muss zu sehen sein
            if (!kuerzer && (k === null || Math.abs(k - d.top0) > 60)) fund('Zurück (' + wie + ')', x.key, d, 'gleiche Stelle ' + y0 + ' (Knopf bei ' + Math.round(d.top0) + ', Seite ' + d.hoch0 + ' hoch)', 'Stelle ' + r.y + ' (Knopf bei ' + k + ', Seite ' + await page.evaluate(() => document.documentElement.scrollHeight) + ' hoch)'); } }
        }
      }
      const jetzt = await page.evaluate(spur).catch(() => null);
      if (!jetzt || jetzt.text !== basis.text || jetzt.z !== basis.z || jetzt.kl !== basis.kl) { if (!(await hin(x))) { fund('weg', x.key, d, 'Seite wieder erreichbar', (await O()).seite); break; } basis = await page.evaluate(spur); } else basis = jetzt;
    }
  }
  await s.ctx.close();
  return { lage, breite, funde, liste, zahl, benutzt, dauer: Math.round((Date.now() - t0) / 1000) }; // testguete: ok nur Laufzeit
}

// ---------- Suche: Jeder Treffer führt zu der Stelle, die so heißt, und sie ist ohne Rollen zu sehen; zurück geht es zur Suche ----------
async function suche(browser) {
  const funde = [];
  for (const [lage, breite] of [['leer', 390], ['check', 390], ['check', 1366], ['berater1', 390], ['berater1', 1366]].filter((x) => !arg('breite') || arg('breite').split(',').includes(String(x[1])))) {
    const s = await S.sitzung(browser, 'start', { breite, hoehe: breite < 1024 ? 800 : 768 }), p = s.page; await LAGEN[lage].bauen(s, S); let n = 0;
    // Titel jedes Ziels, wie er in der Trefferliste steht: jedes Ziel über seinen Namen suchen
    const ziele = await p.evaluate(() => Suche.index({ lang: 'de', titel: (z) => z[2] }).map((x) => [x.id, x.titel.startsWith('N:') ? Rules.NAMES[x.titel.slice(2)] : window.SoloMehr.t(x.titel, '')]).filter((x) => typeof x[1] === 'string' && x[1] && !/^(geld|g-|a-|ausziehen)/.test(x[0])));
    for (const [id, titel] of ziele) {
      const fund = (soll, ist) => funde.push({ art: 'Suche', seite: '[suFenster]', knopf: '„' + titel + '“', soll, ist, wo: lage + ' ' + breite });
      await p.evaluate(() => { document.querySelector('#appnav [data-ansicht="start"]').click(); }); await p.waitForTimeout(120); await p.evaluate(() => document.getElementById('navSuche').click()); await p.fill('#suFeld', titel); await p.waitForTimeout(60); // testguete: ok fragt wiederholt ab, bis die Seite ruhig ist
      const t = p.locator('#suTreffer [data-ziel="' + id + '"]'); if (!(await t.count())) { if (/^(berater|brief$)/.test(lage) ? id !== 'bescheid' : !/^(e-fach|brief|b-.*|p-gutachten)$/.test(id)) fund('Treffer ' + id, 'nicht gefunden'); await p.evaluate(() => document.getElementById('suZu').click()); continue; }
      await t.click(); n++; const k = TABELLE.suche[id] ? id : id.split('-')[0] + '-', e = TABELLE.suche[k]; if (!e) { fund('Eintrag unter „suche“ in klick-ziele.json', id); continue; }
      const x = id.slice(k.length), ziel = e.ziel.replace('$1', x), oben = ((k === 'l-' || k === 'mappe' || k === 'o-ergebnis') && lage === 'leer' ? '#h-form' /* noch kein Ergebnis: der Check */ : k === 'l-' && x === 'rundfunk' ? '#c-rundfunk > details > summary, article:has(.karte-rf) > details > summary' : e.oben.replace('$1', x));
      let gut = false, o = null; for (let i = 0; i < 40 && !gut; i++) { await p.waitForTimeout(50); /* testguete: ok (fragt wiederholt ab) */ o = await p.evaluate(ort); gut = passtSeite(ziel, o.seite) && await p.evaluate((q) => [...document.querySelectorAll(q)].some((e) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; const x = (Math.max(r.left, 0) + Math.min(r.right, innerWidth)) / 2, y = Math.max(r.top, 0) + Math.min(20, r.height / 2), z = y < innerHeight && document.elementFromPoint(x, y); return !!z && (e.contains(z) || z.contains(e)); }), oben); }
      if (!gut) fund(ziel + ', zu sehen: ' + oben, o.seite + ' | ' + o.h.slice(0, 4).join(' / ') + ' | Fokus ' + o.fokus);
      await p.evaluate(() => { if (window.__fvZurueck) window.__fvZurueck(); }); await p.waitForTimeout(150); o = await p.evaluate(ort); if (!/^(start|\[suFenster\])/.test(o.seite)) fund('Zurück: Suche', o.seite); // testguete: ok fragt wiederholt ab, bis die Seite ruhig ist
    }
    console.log('[klick-ziele] Suche ' + lage + ' ' + breite + ' px: ' + n + ' Treffer angetippt'); if (s.fehler.length) funde.push({ art: 'Skriptfehler', seite: '[suFenster]', knopf: '', soll: 'kein Fehler', ist: s.fehler.join(' '), wo: lage + ' ' + breite }); await s.ctx.close();
  }
  return funde;
}

// ---------- Gesamtauswertung aller Teile: Kein Knopf darf nirgends geklickt worden sein ----------
function auswerten(ordner) {
  const m = new Map(), einz = new Map(), lagen = new Set(), zahl = {};
  fs.readdirSync(ordner, { recursive: true }).filter((f) => /\.json$/.test(f)).forEach((f) => JSON.parse(fs.readFileSync(path.join(ordner, f), 'utf8')).liste.forEach((z) => {
    lagen.add(z.lage + ' ' + z.breite); if (!z.global || z.status !== 'gleich') { const e = (z.breite < 1024 ? 'Handy' : 'PC') + '|' + (z.global ? 'überall' : z.einzel.split('|')[0]) + '|' + z.knopf, y = einz.get(e) || { pc: z.breite < 1024 ? 'Handy' : 'PC', z, st: new Set(), wo: new Set() }; y.st.add(z.status); y.wo.add(z.lage); einz.set(e, y); } zahl[z.status] = (zahl[z.status] || 0) + 1; const pc = z.breite < 1024 ? 'Handy' : 'PC', k = pc + '|' + z.kenn, x = m.get(k) || { pc, z, st: new Set(), wo: new Set() }; x.st.add(z.status); x.wo.add(z.lage); m.set(k, x);
  }));
  const soll = []; Object.keys(LAGEN).forEach((l) => (LAGEN[l].breiten || [390, 1366]).forEach((b) => { if (!lagen.has(l + ' ' + b)) soll.push(l + ' ' + b); }));
  const l = [...einz.values()], da = (x, w) => x.st.has(w), aus = new Map(), nie = [];
  l.filter((x) => !da(x, 'geklickt') && !da(x, 'extern')).forEach((x) => { const a = ausnahme(x.z.seite, x.z.knopf); if (a) aus.set(a.grund, (aus.get(a.grund) || 0) + 1); else nie.push(x); });
  for (const pc of ['Handy', 'PC']) { const t = l.filter((x) => x.pc === pc), kl = t.filter((x) => da(x, 'geklickt')).length, ex = t.filter((x) => !da(x, 'geklickt') && da(x, 'extern')).length, n = nie.filter((x) => x.pc === pc).length; console.log('[klick-ziele] ' + pc + ': ' + t.length + ' verschiedene Knöpfe / ' + kl + ' geklickt / ' + (t.length - kl) + ' nie geklickt (davon ' + ex + ' Links nach außen, nur Adresse verglichen; ' + (t.length - kl - ex - n) + ' mit begründeter Ausnahme; ' + n + ' ohne Grund)'); }
  aus.forEach((n, g) => console.log('[klick-ziele] Ausnahme, ' + n + ' Knöpfe: ' + g)); console.log('[klick-ziele] gesamt: ' + lagen.size + ' Lagen, ' + (zahl.geklickt || 0) + ' Klicks');
  soll.forEach((x) => console.log('FAIL [klick-ziele] Lage fehlt: ' + x)); nie.forEach((x) => console.log('FAIL [klick-ziele] nie geklickt · ' + x.pc + ' · ' + x.z.seite + ' · ' + x.z.knopf + ' · ' + [...x.st].join('/') + '  (' + [...x.wo].slice(0, 4).join(', ') + ')'));
  return soll.length || nie.length ? 1 : 0;
}

(async () => {
  if (arg('auswerten')) process.exit(auswerten(arg('auswerten')));
  if (!fs.existsSync(S.appDatei('start'))) { console.error('Fehlt: dist/solo-start.html (node scripts/build.js)'); process.exit(2); }
  let l = []; Object.keys(LAGEN).forEach((x) => (LAGEN[x].breiten || [390, 1366]).forEach((b) => l.push([x, b])));
  if (arg('lage')) l = l.filter((x) => arg('lage').split(',').includes(x[0])); if (arg('breite')) l = l.filter((x) => arg('breite').split(',').includes(String(x[1])));
  if (arg('teil')) { const [k, n] = arg('teil').split('/').map(Number); l = l.filter((x, i) => i % n === k - 1); }
  const browser = await S.starte(), alle = [], aus = [];
  const eine = async ([x, b]) => {
    const r = await lauf(browser, x, b); alle.push(...r.funde); aus.push(...r.liste.map((y) => Object.assign({ lage: x, breite: b }, y)));
    console.log('[klick-ziele] ' + x + ' ' + b + ' px: ' + r.zahl.klicks + ' Klicks auf ' + r.zahl.seiten + ' Seiten, ' + r.zahl.zurueck + '-mal zurück, ' + r.zahl.aussen + ' Links nach außen verglichen, ' + r.zahl.starts + ' Neustarts, ' + r.zahl.antworten + ' Antworten (' + r.zahl.antwortZurueck + '-mal weiter und zurück), ' + r.dauer + ' s · nicht geklickt: ' + r.zahl.gleich + ' gleiche, ' + r.zahl.feld + ' Formularfelder, ' + r.zahl.weg + ' verschwunden' + (r.zahl.ohneStelle ? ' · Stelle nicht messbar: ' + r.zahl.ohneStelle : '') + (r.zahl.offen ? ' · OFFEN (Zeit): ' + r.zahl.offen : ''));
    if (r.zahl.offen) alle.push({ art: 'Zeit', seite: '', knopf: '', soll: 'alle Knöpfe geklickt', ist: r.zahl.offen + ' offen', wo: x + ' ' + b });
    if (SAMMELN) fs.writeFileSync(SAMMELN, JSON.stringify({ liste: aus, funde: alle }, null, 1));
  };
  if (arg('suche') || (!arg('lage') && (!arg('teil') || /^1\//.test(arg('teil'))))) alle.push(...await suche(browser));
  const reihe = l.slice(), platz = async () => { while (reihe.length) await eine(reihe.shift()); };
  await Promise.all(Array.from({ length: Number(arg('zugleich', 1)) }, platz));
  await browser.close();
  const g = new Map(); alle.forEach((f) => { const k = [f.art, f.seite, f.knopf, f.soll, f.ist].join('|'); const y = g.get(k) || Object.assign({ orte: [] }, f); y.orte.push(f.wo); g.set(k, y); });
  // Bekannte Funde an fremden Stellen (mit Grund in der Tabelle): nennen, nicht rot
  g.forEach((f, k) => { const b = (TABELLE.bekannt || []).find((x) => new RegExp('^' + x.art + '$').test(f.art) && (!x.ist || new RegExp(x.ist).test(f.ist)) && new RegExp(x.seite).test(f.seite) && new RegExp(x.knopf).test(f.knopf)); if (b) { g.delete(k); console.log('bekannt [klick-ziele] ' + f.seite + ' · ' + f.knopf + ': ' + b.grund); } });
  g.forEach((f) => console.log('FAIL [klick-ziele] ' + f.art + ' · ' + f.seite + ' · ' + f.knopf + ' · sollte: ' + f.soll + ' · war: ' + f.ist + '  (' + f.orte.join(', ') + ')'));
  console.log(g.size ? '[klick-ziele] ' + g.size + ' Funde' : '[klick-ziele] jeder Klick führt ans richtige Ziel'); process.exit(g.size ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
