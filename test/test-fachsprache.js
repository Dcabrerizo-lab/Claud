// Fachsprache für Beratungsstellen [fachsprache] (src/lang/fach/de.json, t()/mitFach in src/app.js; Auftrag David 26.12.2026). Auftrag: „Finde Fehler“.
//  - [texte] Jeder Schlüssel gehört zu einem Grundtext; gleiche Platzhalter, Zahlen und Paragrafen (keine geänderte Rechtsaussage); kein „du“, kein „Sie“ als Anrede; kein Du-Text des Ergebnisses ohne Fassung.
//  - [an] PC, gültige Lizenz, Beratungsmodus, Deutsch: Ergebnis und Brief-Startseite ohne „du“, kein Kasten „Unsicher? Eine Beratungsstelle …“, gleiche Beträge wie bei Ratsuchenden.
//  - [aus] Ohne Lizenz, ohne Beratungsmodus, Ansicht für Ratsuchende, Handy, Einfache Sprache, zweisprachiges Gespräch: nie Fachsprache.
//  - [druck] Ergebnisblatt, Klientenblatt und Antragsmappe: Wort für Wort wie ohne Fachsprache.
// Aufruf: node test/test-fachsprache.js (vorher UMFANG=start node scripts/build.js)
'use strict';
const K = require('./kette-hilfe.js'), TL = require('./profi-testlizenz.js'), S = require('../tools/sie-schluessel.js'), FACH = require('../src/lang/fach/de.json');
const { ck, ende } = K.pruefer('fachsprache'), GRUND = S.grundtexte().I18N.de, BW = require('../src/lang/faelle/de.json');
const F = { adults: 1, kids: 1, kidsU6: 1, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 2000, ek1Netto: 1500, miete: 650, heizkosten: 80, mietstufe: '4', gebJahr: 1990, vermoegen: 0, unterhalt: 0, bezug: {} };
const FAELLE = { voll: F, fehlt: Object.assign({}, F, { vermoegen: '' }), bis: Object.assign({}, F, { kids: 2, kidsU6: 0, ek1Brutto: 1040, ek1Netto: 800, miete: 700, heizkosten: 0, vermoegen: 1000, unterhalt: '' }), bezug: Object.assign({}, F, { bezug: { grundsicherungsgeld: true, kindergeld: true } }),
  rentner: { adults: 2, kids: 0, kidsU6: 0, kids14: 0, young: 0, gebJahr: 1955, ek1Art: 'rente', ek1Brutto: 780, ek1Netto: 700, ek2Art: 'rente', ek2Brutto: 780, ek2Netto: 700, zusatzRente: 0, miete: 720, heizkosten: 100, mietstufe: '5', vermoegen: 6000, bezug: {} },
  krank: Object.assign({}, F, { adults: 1, kids: 0, kidsU6: 0, arbeitSit: 'krank', krankWochen: 'laeuft', pflegegrad: '2', gdb: '50', bhPerson: 'erwNach25', uzBetrag: 200, uzAn: 'k1', aufenthalt: 'eu', euArbeit: 'nein', euJahre: 'unter5' }) };
const rein = (x) => String(x || '').replace(/\u00ad/g, '').replace(/\s+/g, ' ').trim(), beide = Object.keys(FACH).filter((k) => GRUND[k] && GRUND[k] !== FACH[k]);
// Textblöcke ohne Kinder mit Text: einzelne Sätze, damit „du“ sicher erkannt wird
const bloecke = (e) => (e ? [...e.querySelectorAll('h2, h3, h4, p, li, summary, button, .tipp-kurz')].filter((x) => !x.closest('[hidden]') && !x.closest('#lang')).map((x) => rein(x.textContent)).filter(Boolean) : []);
const DU = /(^|[^\wäöüß])([Dd]u|[Dd]ich|[Dd]ir|[Dd]ein(e[mnrs]?)?|[Ee]uer|[Ee]ure[mnrs]?)(?![\wäöüß])/, duIn = (l) => [...new Set(l.filter((x) => DU.test(x)))];
const euro = (e) => (rein(e.textContent).match(/\d[\d.]* €/g) || []).sort().join();

// ---------- texte ----------
const laengster = (x) => Math.max(...x.replace(/(\d)\. (?=[A-ZÄÖÜ])/g, '$1 ').replace(/Abs\. |z\. B\. /g, '').split(/[.!?:](?:\s|$)/).map((y) => y.trim().split(/\s+/).length)); // Wörter im längsten Satz
const muster = (x, r) => (x.match(r) || []).map((y) => y.replace(/\s+/g, ' ')).sort().join('|');
for (const k of Object.keys(FACH)) {
  const g = GRUND[k] !== undefined ? GRUND[k] : BW[k], t = FACH[k]; if (g === undefined) { ck('texte: ' + k + ' gehört zu einem Grundtext', false); continue; }
  ck('texte: ' + k + ': gleiche Platzhalter', muster(g, /\{[^}]+\}/g) === muster(t, /\{[^}]+\}/g), t); ck('texte: ' + k + ': gleiche Zahlen', muster(g.replace(/\{[^}]+\}/g, ''), /\d+(?:[.,]\d+)*/g) === muster(t.replace(/\{[^}]+\}/g, ''), /\d+(?:[.,]\d+)*/g), t);
  ck('texte: ' + k + ': gleiche Gesetze', muster(g, /SGB [IVX]+|\b(?:UVG|WoGG|BKGG|EStG|BEEG|BAföG|AsylbLG|WoFG|VwGO|SGG|AO)\b(?=\))/g) === muster(t, /SGB [IVX]+|\b(?:UVG|WoGG|BKGG|EStG|BEEG|BAföG|AsylbLG|WoFG|VwGO|SGG|AO)\b(?=\))/g), t);
  ck('texte: ' + k + ': Vorbehalte bleiben', ['möglich', 'voraussichtlich', 'vermutlich', 'wahrscheinlich', 'in der Regel', 'nicht sicher'].every((x) => !new RegExp(x, 'i').test(g) || new RegExp(x, 'i').test(t)), g + ' => ' + t);
  ck('texte: ' + k + ': Sätze nicht deutlich länger als im Grundtext', laengster(t) <= Math.max(25, laengster(g) + 2), [laengster(g), laengster(t)]);
  ck('texte: ' + k + ': ohne Anrede', !S.hatDu(t) && !DU.test(t) && !/(^|\s)(Ihnen|Ihre[mnrs]?|Ihr)\s/.test(t) && !/\w (Sie)\b/.test(t), t);
}
const offen = Object.keys(GRUND).filter((k) => /^(t|z|h|weg|eo|ma|nein|beh|wg|erg|rfk|gn|s\..*)\.?/.test(k) && (/^(t|z|h|weg|eo|ma|nein|beh|wg|erg|rfk|gn)\./.test(k) || /^s\..*\.wo$/.test(k)) && S.hatDu(GRUND[k]) && !(k in FACH)); ck('texte: jeder Du-Text des Ergebnisses hat eine Fachfassung', !offen.length, offen);

(async () => {
  const LIZ = await TL.testLizenzen(), html = LIZ.html(K.roh('start'));
  const auf = async (st, o) => {
    o = o || {}; const mem = { 'lotse.ack': '1', 'lotse.checkWeg': 'alles' }, s = K.seite(mem, { fassung: 'start', breite: o.breite || 1280, html }); await K.warte(80); if (o.lizenz !== false) { await TL.lizenzEinlesen(s.w, LIZ.gueltig); K.nav(s, 'einst'); if (o.modus !== false) s.$('beratungBtn').click(); await K.warte(30); }
    s.w.__solo.set(st); await K.warte(20); K.nav(s, 'start'); s.$('goLeistungen').click(); await K.warte(120); return s;
  };
  const fachDa = (s, wo) => { const l = bloecke(wo || s.$('ergebnis')).join(' • '); return beide.filter((k) => !/\{/.test(FACH[k]) && FACH[k].length > 25 && !l.includes(rein(GRUND[k])) && l.includes(rein(FACH[k]))); };
  // ---------- an ----------
  for (const [name, st] of Object.entries(FAELLE)) {
    const s = await auf(st), r = await auf(st, { lizenz: false }); [s, r].forEach((x) => x.d.querySelectorAll('#ergebnis details').forEach((e) => { e.open = true; })); await K.warte(60);
    const du = duIn(bloecke(s.$('ergebnis'))); ck('an: ' + name + ': kein „du“ im Ergebnis', !du.length, du); ck('an: ' + name + ': Gegenprobe Ratsuchende: „du“ wie bisher', duIn(bloecke(r.$('ergebnis'))).length > 2);
    ck('an: ' + name + ': dieselben Karten und Beträge', [...s.d.querySelectorAll('#cards article.card')].map((c) => c.id + ' ' + euro(c.querySelector('.head2'))).join() === [...r.d.querySelectorAll('#cards article.card')].map((c) => c.id + ' ' + euro(c.querySelector('.head2'))).join() && euro(s.$('naechst')) === euro(r.$('naechst')), [euro(s.$('naechst')), euro(r.$('naechst'))]);
    ck('an: ' + name + ': Hinweis auf eine Beratungsstelle nur bei Ratsuchenden', !s.$('beratung') && !!r.$('beratung')); ck('an: ' + name + ': Fachsprache wirklich da', fachDa(s).length > 0 && !fachDa(r).length, fachDa(r)); ck('an: ' + name + ': kein Skriptfehler', !s.errors.length && !r.errors.length, s.errors.concat(r.errors)); s.w.close(); r.w.close();
  }
  { const s = await auf(F); s.d.querySelector('#appnav [data-ansicht="start"]').click(); s.w.location.hash = '#briefe'; s.$('goBriefe').click(); await K.warte(30); ck('an: Brief-Startseite sachlich', rein(s.$('h-briefe').textContent) === FACH['home.brief'] && rein(s.$('briefWahlBtn').textContent).startsWith(FACH['briefe.wahl']) && !duIn(bloecke(s.$('v-briefe')).filter((x) => x)).length, duIn(bloecke(s.$('v-briefe'))));
    // Ansicht für Ratsuchende: sofort wieder die einfachen Texte
    s.$('rsAnBand').click(); await K.warte(60); s.$('goBriefe').click(); await K.warte(30); ck('aus: Ansicht für Ratsuchende: Briefe wie bisher', rein(s.$('h-briefe').textContent) === GRUND['home.brief'] && rein(s.$('briefWahlBtn').textContent).startsWith(GRUND['briefe.wahl']), s.$('h-briefe').textContent); K.nav(s, 'start'); s.$('goLeistungen').click(); await K.warte(60); ck('aus: Ansicht für Ratsuchende: Ergebnis wie bisher', !fachDa(s).length && duIn(bloecke(s.$('ergebnis'))).length > 2 && !!s.$('beratung'), fachDa(s)); s.w.close(); }
  // ---------- aus ----------
  for (const [name, o] of [['ohne Lizenz', { lizenz: false }], ['Lizenz ohne Beratungsmodus', { modus: false }], ['Handy', { breite: 390 }]]) { const s = await auf(F, o); ck('aus: ' + name, !fachDa(s).length && duIn(bloecke(s.$('ergebnis'))).length > 2 && !!s.$('beratung'), fachDa(s)); s.w.close(); }
  { const s = await auf(F); s.$('einfacheSpracheBtn').click(); await K.warte(60); ck('aus: Einfache Sprache', !fachDa(s).length && !!s.$('beratung'), fachDa(s)); s.$('einfacheSpracheBtn').click(); await K.warte(60); ck('danach wieder Fachsprache', fachDa(s).length > 0);
    s.w.Arbeitsplatz.zeichnen(); await K.warte(60); const sel = s.$('apSprache'); ck('Gesprächssprache wählbar', !!sel); if (sel) { sel.value = 'tr'; K.fire(s, sel, 'change'); await K.bis(() => s.d.querySelector('#cards .zs-rechts')); const re = [...s.d.querySelectorAll('#cards .zs-rechts')].map((x) => rein(x.textContent)).join(' • '); ck('aus: zweisprachig: deutsche Spalte wie für Ratsuchende', /dein/i.test(re) && !beide.some((k) => FACH[k].length > 25 && !/\{/.test(FACH[k]) && re.includes(rein(FACH[k])) && !re.includes(rein(GRUND[k]))), re.slice(0, 200)); const nd = s.d.querySelector('#cards .zs-rechts .together'), nl = s.d.querySelector('#cards .zs-links .together'); ck('zweisprachig: Hinweise rechts deutsch, links übersetzt', !!nd && !!nl && rein(nd.querySelector('h3').textContent) === GRUND.beachten && rein(nl.querySelector('h3').textContent) !== GRUND.beachten && rein(nd.textContent).includes(GRUND['z.uvgZuerst']), nd && rein(nd.textContent)); } s.w.close(); }
  // ---------- druck ----------
  { const s = await auf(F), r = await auf(F, { breite: 390 }), blatt = {}; // Handy im Beratungsmodus: dieselben Blätter, ohne Fachsprache
    for (const [n, x] of [['pc', s], ['handy', r]]) { const o = blatt[n] = {}; x.$('ebOpen').click(); await K.warte(20); o.eb = rein(x.$('ebSeite').textContent); x.w.Navigation.zurueck(); await K.warte(20); x.w.Klient.oeffnen(); await K.warte(40); o.klient = rein(x.$('kbSeite').textContent); o.pdf = JSON.stringify(x.w.Klient.pdfSeiten()); x.w.Klient.schliessen(); x.$('mappeMake').click(); await K.warte(40); o.mappe = rein(x.$('mappeBody').textContent); o.pick = rein(x.$('pick').textContent); o.unterlagen = rein(x.$('aufUnterlagen').textContent); o.antraege = rein(x.$('aufAntraege').textContent); }
    for (const k of Object.keys(blatt.pc)) ck('druck: ' + k + ' Wort für Wort gleich, nicht leer', blatt.pc[k].length > 20 && blatt.pc[k] === blatt.handy[k], [blatt.pc[k].slice(0, 200), blatt.handy[k].slice(0, 200)]);
    ck('druck: Klientenblatt spricht die Person an', /deine[rs]?\b/.test(blatt.pc.klient), blatt.pc.klient.slice(0, 200)); ck('druck: kein Skriptfehler', !s.errors.length && !r.errors.length, s.errors.concat(r.errors)); s.w.close(); r.w.close(); }
  ende();
})().catch((e) => { console.log('FAIL [fachsprache] Abbruch: ' + (e && e.stack)); process.exit(1); });
