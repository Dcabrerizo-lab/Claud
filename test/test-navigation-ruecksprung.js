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
  // „Zurück“ gedrückt, bevor SoLo den letzten Schritt vermerkt hat (langsames Handy): Der Browser springt zwei Einträge zurück, SoLo darf nur eine Ebene hoch (Fund 28.12.2026)
  for (const [name, pause, soll] of [['gleich nach dem Tipp: eine Ebene', 0, 'einst'], ['Gegenprobe, zwei Schritte im Browserverlauf nach einer Weile: zwei Ebenen', 600, 'start']]) {
    const s = await neu(); leiste(s, 'einst'); await bis(() => s.w.Navigation.tiefe() === 1); await warte(500); s.$('navSprache').click(); await bis(() => s.w.Navigation.tiefe() === 2); await warte(pause);
    const p = s.pops; s.w.history.go(-2); await bis(() => s.pops > p, 3000); await warte(80); ck('Zurück ' + name, wo(s) === soll && !s.w.Navigation.stand().warte, [wo(s), s.w.Navigation.pfad(), s.w.Navigation.stand()]);
    if (soll === 'einst') { const q = s.pops; s.w.history.back(); await bis(() => s.pops > q, 3000); await warte(60); ck('danach noch einmal Zurück: Start', wo(s) === 'start', wo(s)); } s.w.close();
  }
  // Nach „Zurück“ rückt die Seite an die alte Stelle, aber nie mehr unter dem Finger weg (Fund 28.12.2026, Firefox: Tipp auf die nächste Kachel ging ins Leere). Rollen und Lage nachgestellt, JSDOM kennt beides nicht
  for (const [name, tun, soll] of [['niemand tippt', null, 300], ['App springt selbst nach oben', (s, r) => r(0), 300], ['jemand rollt', (s, r) => r(188), 188],
    ...['pointerdown', 'touchstart', 'wheel', 'keydown'].map((e) => [e, (s, r) => { r(0); s.d.getElementById('goPflege').dispatchEvent(new s.w.Event(e, { bubbles: true })); }, 0])]) {
    const s = await neu(); let y = 300; Object.defineProperty(s.w, 'scrollY', { get: () => y, configurable: true }); s.w.scrollTo = (a, b) => { y = typeof a === 'object' ? a.top || 0 : b; };
    s.w.Element.prototype.getClientRects = function () { return [1]; }; const top = s.w.Element.prototype.getBoundingClientRect; s.w.Element.prototype.getBoundingClientRect = function () { return Object.assign({}, top.call(this), { top: 500 - y, bottom: 540 - y }); };
    const N = s.w.Navigation; N.stelle({ y: 300, anker: { el: s.d.getElementById('goBriefe'), id: 'goBriefe', n: -1, top: 200 }, vg: undefined }); ck('Stelle nach Zurück, ' + name + ': sofort da', y === 300, y);
    await warte(20); if (tun) tun(s, (z) => { y = z; }); await warte(400); // länger als alle Runden (0, 60, 160, 310 ms)
    ck('Stelle nach Zurück, ' + name + ': danach ' + soll, y === soll, y); s.w.close();
  }
  ende();
})().catch((e) => { ck('Abbruch', false, e.stack); ende(); });
