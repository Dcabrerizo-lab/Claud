// [nav-ruecksprung] Schnell weitertippen, während der Browser noch zurückgeht (Fund 25.12.2026): Ein Tipp auf „Start“ löst history.go(-1) aus. Kommt popstate/hashchange erst nach dem
// nächsten Tipp, warf die Adresse #start die Person zurück. Hier wird das Zurückgehen künstlich verzögert und dazwischen getippt; gewartet wird auf Ereignisse, nicht länger.
// Gegenproben: echtes Zurück und Vorwärts, Android-Taste, Direktlink #ansicht, Neuladen. SoLo Start in JSDOM. Aufruf: node test/test-navigation-ruecksprung.js
'use strict';
const K = require('./kette-hilfe.js'), { ck, ende } = K.pruefer('nav-ruecksprung'), { bis, warte } = K;
const wo = (s) => s.d.getElementById('app').getAttribute('data-ansicht'), leiste = (s, a) => s.d.querySelector('#appnav [data-ansicht="' + a + '"]').click();
async function neu(mem) { const s = K.seite(mem || { 'lotse.ack': '1' }, { fassung: 'start' }); await bis(() => s.w.__solo && s.w.__solo.vgListe().length && s.w.history.state); s.pops = 0; s.hash = 0; s.w.addEventListener('popstate', () => { s.pops++; }); s.w.addEventListener('hashchange', () => { s.hash++; }); return s; }
// Nur das von der App ausgelöste Zurückgehen verzögern: es läuft erst mit s.los()
function halten(s) { const H = s.w.History.prototype, go = H.go; s.offen = []; H.go = function (n) { s.offen.push(() => go.call(this, n)); }; s.los = async () => { H.go = go; const p = s.pops, l = s.offen.splice(0); l.forEach((f) => f()); await bis(() => s.pops > p, 3000); await warte(60); return l.length; }; }
const passt = (s, a) => wo(s) === a && s.w.location.hash === '#' + a && !s.w.Navigation.stand().warte;
const WEGE = { ordner: (s) => leiste(s, 'ordner'), leistungen: (s) => s.$('goLeistungen').click(), briefe: (s) => s.$('goBriefe').click(), pflege: (s) => s.$('goPflege').click() };
(async () => {
  // Von jeder Ansicht auf „Start“ und sofort weiter in jede andere, popstate dazwischen, danach oder gar nicht rechtzeitig
  for (const von of ['leistungen', 'briefe', 'pflege']) for (const nach of Object.keys(WEGE)) {
    const s = await neu(), t = von + ' → Start → ' + nach; WEGE[von](s); await bis(() => wo(s) === von); await warte(5); halten(s); leiste(s, 'start'); await warte(5); ck(t + ': die App geht im Verlauf zurück', s.offen.length === 1, s.offen.length); WEGE[nach](s); const ziel = wo(s); await s.los();
    ck(t + ': bleibt, wo die Person ist', ziel !== 'start' && passt(s, ziel), [wo(s), s.w.location.hash, s.w.Navigation.stand()]); const p = s.pops; s.w.history.back(); await bis(() => s.pops > p, 3000); await warte(40); ck(t + ': echtes Zurück führt danach auf Start', wo(s) === 'start', wo(s)); ck(t + ': keine Skriptfehler', !s.errors.length, s.errors.slice(0, 1)); s.w.close();
  }
  // Langsames Gerät: popstate kommt erst nach dem Rückfall (1,5 s)
  { const s = await neu(); WEGE.leistungen(s); await warte(5); halten(s); leiste(s, 'start'); await bis(() => !s.w.Navigation.stand().warte, 4000); WEGE.briefe(s); await warte(5); await s.los(); ck('popstate nach über 1,5 s: kein Rücksprung', passt(s, 'briefe'), [wo(s), s.w.location.hash]); s.w.close(); }
  // Mehrere schnelle Tipps, am Ende wieder Start
  { const s = await neu(); WEGE.leistungen(s); await warte(5); halten(s); leiste(s, 'start'); await warte(5); WEGE.briefe(s); leiste(s, 'ordner'); leiste(s, 'start'); await s.los(); ck('schnell hin und her, zuletzt Start: Start', wo(s) === 'start' && s.w.location.hash === '#start', [wo(s), s.w.location.hash]); s.w.close(); }
  // Gegenproben ohne Verzögerung
  { const mem = { 'lotse.ack': '1' }, s = await neu(mem); WEGE.briefe(s); await warte(5); const tiefe = s.w.Navigation.tiefe(); let p = s.pops; s.w.history.back(); await bis(() => s.pops > p, 3000); await warte(40); ck('Browser-Zurück und Wischen: eine Ebene hoch', tiefe === 1 && wo(s) === 'start', [tiefe, wo(s)]); p = s.pops; s.w.history.forward(); await bis(() => s.pops > p, 3000); await warte(40); ck('Vorwärts öffnet die Ansicht wieder', passt(s, 'briefe'), wo(s));
    ck('Android-Taste: eine Ebene hoch', s.w.Navigation.zurueck() === true && wo(s) === 'start'); await bis(() => !s.w.Navigation.stand().warte, 3000); await warte(40); ck('danach Adresse #start, ganz oben', s.w.location.hash === '#start' && s.w.Navigation.zurueck() === false);
    const h = s.hash; s.w.location.hash = '#briefe'; await bis(() => s.hash > h, 3000); await warte(40); ck('Direktlink #briefe: App folgt', passt(s, 'briefe'), [wo(s), s.w.location.hash]); s.w.close(); }
  ende();
})().catch((e) => { ck('Abbruch', false, e.stack); ende(); });
