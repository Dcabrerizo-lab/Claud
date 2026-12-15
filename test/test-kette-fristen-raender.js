// [kette-fristen-raender] Fristen (src/fristen.js) an Rändern der Bedienung (Qualitätstor Punkt 3, Mutationstest Abläufe, Überlebende
// fristen.js: Rückgängig-Knopf verschwindet nach 10 s, „Frist merken“ zeigt „Gemerkt“ auch bei schon gemerkter Frist, Fokus auf die Überschrift
// nach Erledigt/Löschen/Eigene Frist, Hinweis auf der Startseite verschwindet ohne offene Fristen, Karte wird nach „Erledigt“ neu gezeichnet
// (ctx.neu), Erlaubnis für Erinnerungen (erteilt/verweigert/ohne Antwort), Frage nach Erinnerungen nur einmal).
// Fristen-Modul der gebauten App SoLo Start in JSDOM mit nachgestelltem Speicher und Mitteilungs-Plugin (wie test-kette-fristen.js).
// Aufruf: node test/test-kette-fristen-raender.js (vorher UMFANG=start node scripts/build.js)
'use strict';
const { JSDOM } = require('jsdom');
const K = require('./kette-hilfe.js');
const I18N = require('../dist/i18n-start.js');
const { ck, ende } = K.pruefer('kette-fristen-raender');
const DE = I18N.de;
const t = (k, p) => { let s = DE[k] || k; if (p) for (const [a, b] of Object.entries(p)) s = s.split('{' + a + '}').join(b); return s; };
const HEUTE = '2026-12-14';
const plus = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// Modul laden. Zeitgeber werden gesammelt und nur auf Wunsch ausgeführt (z. B. „10 Sekunden später“).
function modul(opt) {
  opt = opt || {};
  const roh = K.roh('start');
  const m = /var FristenOrdner = \(function \(\) \{[\s\S]*?\n\}\)\(\);/.exec(roh);
  const dom = new JSDOM('<!doctype html><body><div id="v-start"></div><h2 id="friH" tabindex="-1">Fristen</h2><p id="friMsg"></p><div id="friListe"></div><button id="friPushBtn" hidden></button><p id="friPushWeb"></p><p id="friPushMsg"></p><div id="box"></div></body>', { runScripts: 'outside-only', pretendToBeVisual: true });
  const w = dom.window, uhren = [];
  w.setTimeout = (fn, ms) => { uhren.push({ fn, ms }); return uhren.length; };
  w.clearTimeout = (i) => { if (uhren[i - 1]) uhren[i - 1].fn = null; };
  w.eval(m[0] + '\n;window.FristenOrdner = FristenOrdner;');
  const FO = w.FristenOrdner, rohMem = Object.assign({}, opt.roh || {}), mem = { liste: JSON.stringify({ v: 1, e: opt.e || [] }) };
  let neu = 0;
  FO.uhr(HEUTE);
  FO.speicherOrt({ laden: (cb) => cb(mem.liste), schreiben: (v) => { mem.liste = v; return true; } });
  FO.init({ t, lang: () => 'de', datum: (d) => d, roh: { get: (k, cb) => cb(rohMem[k] == null ? null : rohMem[k]), set: (k, v) => { rohMem[k] = v; }, remove: (k) => { delete rohMem[k]; } },
    alle: () => [{ id: 'a', aktiv: true, name: 'A', fristliste: mem.liste }], geraetAlle: () => [{ id: 'a', aktiv: true, fristliste: mem.liste }],
    neu: () => { neu++; }, zeigeListe: () => {}, mitteilung: opt.mitteilung || (() => null), nurLesen: () => !!opt.nurLesen });
  // ausstehende Zeitgeber ausführen (nur die mit höchstens ms Wartezeit)
  const laufen = (ms) => { for (const u of uhren.splice(0)) if (u.fn && u.ms <= ms) u.fn(); else if (u.fn) uhren.push(u); };
  return { w, d: w.document, FO, mem, rohMem, laufen, neuZahl: () => neu, klick: (b) => b.dispatchEvent(new w.MouseEvent('click', { bubbles: true })) };
}
const knopfMit = (root, text) => [...root.querySelectorAll('button')].find((b) => b.textContent.trim() === text);

(async () => {
  // 1. „Frist merken“: Zustand am Knopf, Rückgängig-Knopf verschwindet nach 10 s; gleiche Frist mit einem neuen Knopf → „da“, Knopf zeigt auch „Gemerkt“
  {
    const M = modul(); await K.warte(30);
    const eintrag = () => ({ art: 'eigen', titel: 'Kita-Anmeldung', bis: plus(HEUTE, 20), quelle: 'hand' });
    const k1 = M.FO.knopf(eintrag); M.d.getElementById('box').appendChild(k1);
    const b1 = k1.querySelector('.fri-merken-btn'); M.klick(b1); await K.warte(10);
    ck('erste Frist: Knopf zeigt „Gemerkt“ und Klasse', b1.textContent === t('fri.gemerktKnopf') && b1.classList.contains('fri-ist-gemerkt'), b1.textContent);
    const rueck = () => knopfMit(k1, t('fri.rueck'));
    ck('Meldung mit Rückgängig-Knopf', !!rueck());
    M.laufen(5000);
    ck('nach 5 s: Rückgängig noch da', !!rueck());
    M.laufen(10000);
    ck('nach 10 s: Rückgängig-Knopf verschwunden, Meldung bleibt', !rueck() && k1.textContent.includes(t('fri.gemerkt', { titel: 'Kita-Anmeldung', datum: '' }).split(' ')[0]), k1.textContent.slice(0, 120));
    const k2 = M.FO.knopf(eintrag); M.d.getElementById('box').appendChild(k2);
    const b2 = k2.querySelector('.fri-merken-btn'); M.klick(b2); await K.warte(10);
    ck('gleiche Frist mit neuem Knopf (schon gemerkt): Knopf zeigt ebenfalls „Gemerkt“', b2.textContent === t('fri.gemerktKnopf') && b2.classList.contains('fri-ist-gemerkt'), b2.textContent);
    ck('gleiche Frist: nur einmal in der Liste', JSON.parse(M.mem.liste).e.length === 1);
    M.w.close();
  }
  // 2. Liste: Erledigt / Löschen / eigene Frist setzen den Fokus auf die Überschrift (Bildschirmleser bleiben im Bereich)
  {
    const e = [{ id: 'f1', art: 'eigen', titel: 'Eins', basis: { fest: plus(HEUTE, 9) }, bis: plus(HEUTE, 9), quelle: 'hand', neu: 2 },
      { id: 'f2', art: 'eigen', titel: 'Zwei', basis: { fest: plus(HEUTE, 12) }, bis: plus(HEUTE, 12), quelle: 'hand', neu: 1 }];
    const M = modul({ e }); await K.warte(30); M.FO.render(); await K.warte(10);
    const fokusWeg = () => { M.d.getElementById('box').setAttribute('tabindex', '-1'); M.d.getElementById('box').focus(); };
    const art = (titel) => [...M.d.querySelectorAll('#friListe .fri-e')].find((x) => x.textContent.includes(titel));
    fokusWeg(); M.klick(knopfMit(art('Eins'), t('fri.erledigt'))); await K.warte(10);
    ck('Erledigt: Fokus auf der Überschrift', M.d.activeElement && M.d.activeElement.id === 'friH', M.d.activeElement && M.d.activeElement.id);
    fokusWeg(); M.klick(knopfMit(art('Zwei'), t('fri.loeschen'))); await K.warte(10);
    ck('Löschen: Fokus auf der Überschrift', M.d.activeElement && M.d.activeElement.id === 'friH', M.d.activeElement && M.d.activeElement.id);
    const f = M.d.querySelector('.fri-eigen form');
    ck('Formular „eigene Frist“ in der Liste', !!f);
    if (f) {
      M.d.getElementById('friEigenTitel').value = 'Eigene'; M.d.getElementById('friEigenBis').value = plus(HEUTE, 30);
      fokusWeg(); f.dispatchEvent(new M.w.Event('submit', { bubbles: true, cancelable: true })); await K.warte(10);
      ck('eigene Frist gespeichert: Fokus auf der Überschrift', M.d.activeElement && M.d.activeElement.id === 'friH' && JSON.parse(M.mem.liste).e.some((x) => x.titel === 'Eigene'), M.d.activeElement && M.d.activeElement.id);
    }
    M.w.close();
  }
  // 3. Startseite: Hinweis auf eine bald ablaufende Frist; „Erledigt“ dort zeichnet die Karte neu (ctx.neu) und Rückgängig ebenso;
  //    ohne offene Frist verschwindet der Hinweis
  {
    const e = [{ id: 'f1', art: 'eigen', titel: 'Bald', basis: { fest: plus(HEUTE, 3) }, bis: plus(HEUTE, 3), quelle: 'hand', neu: 1 }];
    const M = modul({ e }); await K.warte(30);
    M.FO.startHinweis(); await K.warte(10);
    const start = () => M.d.getElementById('friStart');
    ck('Startseite: Hinweis auf die bald ablaufende Frist', !!start() && start().getAttribute('data-art') === 'hinweis', M.d.body.innerHTML.slice(0, 200));
    const n0 = M.neuZahl();
    M.klick(knopfMit(start(), t('fri.erledigt'))); await K.warte(10);
    ck('Startseite „Erledigt“: Karte neu gezeichnet (ctx.neu)', M.neuZahl() === n0 + 1, M.neuZahl() - n0);
    M.klick(knopfMit(start(), t('fri.rueck'))); await K.warte(10);
    ck('Rückgängig: Karte noch einmal neu gezeichnet, Hinweis wieder da', M.neuZahl() === n0 + 2 && !!start() && start().getAttribute('data-art') === 'hinweis', [M.neuZahl() - n0, start() && start().getAttribute('data-art')]);
    M.FO.entfernen('f1'); await K.warte(10);
    M.FO.startHinweis(); await K.warte(10);
    ck('ohne offene Frist: Hinweis auf der Startseite verschwindet', !start(), start() && start().outerHTML.slice(0, 120));
    M.w.close();
  }
  // 4. Erinnerungen (App): Frage nach der ersten gemerkten Frist; Erlaubnis erteilt / verweigert / Plugin ohne Antwort; Frage nur einmal
  for (const [name, antwort, soll] of [['erteilt', { display: 'granted' }, '1'], ['verweigert', { display: 'denied' }, '0'], ['ohne Antwort des Systems', null, '1']]) {
    const P = { requestPermissions: () => Promise.resolve(antwort), getPending: () => Promise.resolve({ notifications: [] }), schedule: () => Promise.resolve(), cancel: () => Promise.resolve() };
    const M = modul({ mitteilung: () => P }); await K.warte(30);
    const k1 = M.FO.knopf(() => ({ art: 'eigen', titel: 'Erste', bis: plus(HEUTE, 20), quelle: 'hand' })); M.d.getElementById('box').appendChild(k1);
    M.klick(k1.querySelector('.fri-merken-btn')); await K.warte(10);
    const frage = () => M.d.querySelector('.fri-push-frage');
    ck(`Erinnerungen (${name}): Frage nach der ersten Frist`, !!frage());
    M.klick(knopfMit(frage(), t('fri.push.ja'))); await K.warte(30);
    ck(`Erinnerungen (${name}): gespeicherte Wahl ${soll}`, M.rohMem['lotse.fristPush'] === soll, M.rohMem['lotse.fristPush']);
    ck(`Erinnerungen (${name}): Antwort im Kasten`, frage() && frage().textContent.includes(t(soll === '1' ? 'fri.push.an' : 'fri.push.verweigert')), frage() && frage().textContent);
    frage().remove();
    const k2 = M.FO.knopf(() => ({ art: 'eigen', titel: 'Zweite', bis: plus(HEUTE, 25), quelle: 'hand' })); M.d.getElementById('box').appendChild(k2);
    M.klick(k2.querySelector('.fri-merken-btn')); await K.warte(10);
    ck(`Erinnerungen (${name}): nach der Antwort keine zweite Frage`, !frage());
    M.w.close();
  }
  // Gegenprobe: ohne Antwort (Frage nur weggeklickt) kommt die Frage bei der nächsten Frist wieder
  {
    const P = { requestPermissions: () => Promise.resolve({ display: 'granted' }), getPending: () => Promise.resolve({ notifications: [] }), schedule: () => Promise.resolve(), cancel: () => Promise.resolve() };
    const M = modul({ mitteilung: () => P }); await K.warte(30);
    const merke = (titel, tage) => { const k = M.FO.knopf(() => ({ art: 'eigen', titel, bis: plus(HEUTE, tage), quelle: 'hand' })); M.d.getElementById('box').appendChild(k); M.klick(k.querySelector('.fri-merken-btn')); };
    merke('Erste', 20); await K.warte(10);
    const frage = () => M.d.querySelector('.fri-push-frage');
    ck('Gegenprobe: Frage nach der ersten Frist', !!frage());
    frage().remove();
    merke('Zweite', 25); await K.warte(10);
    ck('Gegenprobe: ohne Antwort kommt die Frage bei der nächsten Frist wieder', !!frage());
    merke('Dritte', 30); await K.warte(10);
    ck('Frage steht schon da: keine zweite Frage daneben', M.d.querySelectorAll('.fri-push-frage').length === 1, M.d.querySelectorAll('.fri-push-frage').length);
    M.w.close();
  }
  // Keine Frage: im Web (kein Mitteilungs-Plugin) und in der Ansicht für Ratsuchende (nur lesen, Erinnerungen gehören der Beratung)
  for (const [name, o] of [['Web ohne Plugin', {}], ['Ansicht für Ratsuchende', { nurLesen: true, mitteilung: () => ({ requestPermissions: () => Promise.resolve({ display: 'granted' }), getPending: () => Promise.resolve({ notifications: [] }), schedule: () => Promise.resolve() }) }]]) {
    const M = modul(o); await K.warte(30);
    const k = M.FO.knopf(() => ({ art: 'eigen', titel: 'Erste', bis: plus(HEUTE, 20), quelle: 'hand' })); M.d.getElementById('box').appendChild(k);
    M.klick(k.querySelector('.fri-merken-btn')); await K.warte(10);
    ck(`${name}: Frist gemerkt, aber keine Frage nach Erinnerungen`, JSON.parse(M.mem.liste).e.length === 1 && !M.d.querySelector('.fri-push-frage'));
    M.w.close();
  }
  ende();
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
