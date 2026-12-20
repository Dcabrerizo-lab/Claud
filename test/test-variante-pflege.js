// Variante „SoLo Pflege“ (VARIANTE=pflege, scripts/build.js): baut die Variante im Speicher und prüft in JSDOM
// Startseite (zwei Einstiege, weggefallene Kacheln aus), Ansicht „sen“ mit Zurück, Kartenfilter, Fragen ohne Kinder/Arbeit/Ausbildung,
// große Schrift beim ersten Start, Telefonnummern als tel:-Links, Suche ohne weggefallene Ziele. Dazu: Grundfassung ohne Variantenteile.
// Aufruf: node test/test-variante-pflege.js
'use strict';
const { JSDOM } = require('jsdom');
const path = require('path');
const { render, VARIANTEN } = require(path.join(__dirname, '..', 'scripts', 'build.js'));

let fails = 0;
const check = (n, c, x) => { if (!c) { fails++; console.log('FAIL', n, x === undefined ? '' : x); } else console.log('ok  ', n); };

const solo = render({ variante: 'solo' });
check('Grundfassung: keine Teile der Pflege-Variante', !/goSelbst|id="v-sen"|VAR-START|VAR-ANSICHT|VAR-STIL|VARJS|VAR-PFLEGE|var-einstiege/.test(solo.html));
check('Grundfassung: Variante „solo“', solo.variante.id === 'solo' && /var VARIANTE = (\/\*VARIANTE\*\/)? *'solo';/.test(solo.html));
check('Name, App-Kennung und Datei der Variante an einer Stelle', VARIANTEN.pflege.name === 'SoLo Pflege & Rente' && VARIANTEN.pflege.kurzname === 'SoLo Pflege' && VARIANTEN.pflege.appId === 'com.Sozialleistungslotse.pflege' && VARIANTEN.pflege.datei === 'solo-pflege.html');

const gebaut = render({ variante: 'pflege' });
const I18N = new Function(gebaut.i18n.replace('if (typeof module !== "undefined") module.exports = I18N;', '') + '; return I18N;')();
const de = I18N.de;
const appQuelle = require('fs').readFileSync(path.join(__dirname, '..', 'src', 'app.js'), 'utf8') + require('fs').readFileSync(path.join(__dirname, '..', 'src', 'variante', 'pflege.html'), 'utf8');
const svFehlt = [...new Set([...appQuelle.matchAll(/(?:t\('|data-t=")(sv\.[\w.]+)/g)].map((m) => m[1]).concat([...appQuelle.matchAll(/'(sv\.[\w.]+)'/g)].map((m) => m[1])))].filter((k) => !(k in de));
check('Pflege: alle Texte sv.* vorhanden (src/lang/sen-ui/de.json)', svFehlt.length === 0, svFehlt);
check('Pflege: Variante im Code gesetzt', /var VARIANTE = "pflege";/.test(gebaut.html));
check('Pflege: ohne „Ich ziehe aus“ und Haushaltsplan (Startgröße)', !/var Ausziehen = /.test(gebaut.html) && !/var Haushalt = /.test(gebaut.html));
const start = Buffer.byteLength(gebaut.html.replace(/<script type="application\/json" id="solo-(sprache|daten)-[^"]+">[^<]*<\/script>\n/g, ''), 'utf8');
require('../tools/startgroesse.js').warnung(start, 'SoLo Pflege & Rente Web (beim Start geparster Teil)'); // ab 98 %: gelbe Warnung, nicht rot
{ // Frühwarnung selbst: ab 98 % gelb (in CI ::warning::), darunter still, über der Grenze nur der rote Test
  const SG = require('../tools/startgroesse.js'), aus = [], merk = (x) => aus.push(x), ci = process.env.GITHUB_ACTIONS;
  process.env.GITHUB_ACTIONS = 'true'; SG.warnung(0.985 * SG.GRENZE, 'Probe', merk); SG.warnung(0.97 * SG.GRENZE, 'Probe', merk); SG.warnung(SG.GRENZE, 'Probe', merk);
  if (ci === undefined) delete process.env.GITHUB_ACTIONS; else process.env.GITHUB_ACTIONS = ci;
  check('Startgröße: Warnung ab 98 % als ::warning:: (gelb, nicht rot), sonst keine', aus.length === 1 && /^::warning title=[^:]+::Startgröße Probe: \d+ KB = 98,5 %/.test(aus[0]), aus);
}
check('Pflege: beim Start geparster Teil unter 4 MB', start < 4 * 1024 * 1024, (start / 1024).toFixed(0) + ' KB');

function app(store) {
  const errors = [];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + gebaut.html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.org/',
    beforeParse(w) {
      w.__SOLO_TEST__ = true;
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {}; w.print = function () { w.__gedruckt = true; };
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
    }
  });
  return { w: dom.window, d: dom.window.document, errors };
}
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));
// Wartet, bis die Bedingung gilt (höchstens 5 s), damit langsame CI-Rechner nicht an festen 20 ms scheitern
const bis = async (f) => { for (let i = 0; i < 250 && !f(); i++) await warte(20); return f(); };

(async () => {
  const store = {};
  const { w, d, errors } = app(store);
  const $ = (id) => d.getElementById(id);
  const ansicht = () => $('app').getAttribute('data-ansicht');
  const sichtbar = (el) => !!el && !el.hidden && !el.classList.contains('var-aus') && !el.closest('.var-aus, [hidden]');
  // Wartet, bis die Navigation fertig ist (höchstens 5 s): „Zurück“ geht mit history.go durch den Verlauf, popstate und hashchange
  // kommen erst später. Ein Klick davor kann von einem verspäteten hashchange überholt werden (Mutationstest Teil 2/3, Lauf
  // 47217979751 und PR #271: nach „Brief prüfen“ sprang ein alter Schritt zurück auf „start“). Fertig = kein Schritt offen und die
  // Adresse passt zur Ansicht, dreimal hintereinander.
  const ruhig = async () => { let n = 0; for (let i = 0; i < 250 && n < 3; i++) { await warte(20); n = !w.Navigation.stand().warte && w.location.hash === '#' + ansicht() ? n + 1 : 0; } return n >= 3; };
  await ruhig();
  check('Keine Skriptfehler beim Laden', errors.length === 0, errors.join('; '));
  check('Klasse var-pflege am Dokument', d.documentElement.classList.contains('var-pflege'));
  // Vereinfachung 30.11.2026: normale Grundschrift 18 px (Variante) statt automatisch „Große Schrift“; der Schalter bleibt in den Einstellungen
  check('Erster Start: normale Schrift (nicht doppelt groß), Schalter „Große Schrift“ aus', !d.documentElement.classList.contains('big') && $('bigBtn').getAttribute('aria-checked') === 'false');
  check('Einstellungen: kein Schalter „Langsam vorlesen“ mehr (Vorlesen entfernt 08.12.2026)', !$('varTempo') && !$('vlEinst'));
  check('Titel „SoLo Pflege & Rente“', /SoLo\s*Pflege & Rente/.test(d.querySelector('h1 .titel').textContent));
  check('Startseite: zwei große Einstiege', sichtbar($('goSelbst')) && sichtbar($('goAngeh')) && $('goSelbst').textContent.includes(de['sv.selbst']) && $('goAngeh').textContent.includes(de['sv.angeh']));
  // Wunsch David 24.11.2026: Startseite nur mit den zwei Einstiegen (alle übrigen Ziele über die Unterseiten, siehe unten „Inventur“)
  const startKnoepfe = [...$('v-start').querySelectorAll('button, a')].filter((b) => sichtbar(b) && !b.closest('#firstNotice')).map((b) => b.id); // Erststart-Hinweis (rechtlich nötig, nur beim ersten Start) ausgenommen
  check('Startseite: nur die zwei Einstiege (keine Kacheln, keine Telefon-Karte, keine Datenschutz-Zeile)', startKnoepfe.join() === 'goSelbst,goAngeh' && !$('varSprechen') && !$('goGeldAlter'), startKnoepfe);
  check('Startseite: alle alten Kacheln ausgeblendet', ['goLeistungen', 'goPflege', 'goBriefe', 'goGeld', 'goAusziehen', 'startSicher'].every((id) => !sichtbar($(id))));

  // Ansicht „sen“
  $('goSelbst').click();
  check('Ich brauche selbst Hilfe: eigene Seite', ansicht() === 'sen' && $('h-sen').textContent === de['sv.selbst']);
  const knoepfe = () => [...$('senInhalt').querySelectorAll('.weg-liste .weg')].filter((b) => !b.hidden).map((b) => b.id);
  // Vereinfachung 30.11.2026: drei Kacheln (Was steht mir zu?, Pflegegrad, Brief) + Telefon-Karte; Einschätzen/Antrag/Pflegekasse unter „Pflegegrad“
  check('Selbst: Was steht mir zu?, Pflegegrad, Brief', knoepfe().join() === 'sen-selbst-check,sen-selbst-pflege,sen-selbst-brief', knoepfe());
  check('Selbst: Kacheltitel kurz (höchstens 4 Wörter)', [...$('senInhalt').querySelectorAll('.weg-liste .weg .weg-txt b')].every((b) => b.textContent.trim().split(/\s+/).length <= 4));
  check('Selbst: Karte „Lieber mit jemandem sprechen?“ mit Bürgertelefon, Rest zum Aufklappen', !!$('senInhalt').querySelector('#varSprechen a.var-tel[href^="tel:"]') && !!$('senInhalt').querySelector('#varSprechen details #varSprechenMehr'));
  check('Ausdrucken sichtbar', !!$('senInhalt').querySelector('.sen-druck button'));
  $('senInhalt').querySelector('.sen-druck button').click();
  check('Ausdrucken öffnet den Druck (Browser)', w.__gedruckt === true);
  // Fehlerart „Ansicht nach Sprachwechsel nicht neu gezeichnet“ (Zufallsreise pflege 20269132, 13.12.2026): applyLang zeichnet die Seite „sen“ neu
  {
    const zu = async (l) => { $('lang').value = l; $('lang').dispatchEvent(new w.Event('change', { bubbles: true })); await bis(() => d.documentElement.lang === l && $('h-sen').textContent === I18N[l]['sv.selbst']); };
    await zu('en');
    check('[pflege-sprache] Selbst-Seite nach Wechsel auf Englisch: Titel und Kacheln englisch', $('h-sen').textContent === I18N.en['sv.selbst'] && !$('senInhalt').textContent.includes(de['sv.selbst']), $('h-sen').textContent);
    await zu('de');
    check('[pflege-sprache] zurück auf Deutsch: Titel wieder deutsch', $('h-sen').textContent === de['sv.selbst'], $('h-sen').textContent);
  }
  $('sen-selbst-check').click();
  check('„Was steht mir zu?“: großer Knopf zum Check, darunter vier Themen', $('h-sen').textContent === de['sux.k.was'] && $('senInhalt').querySelector('.sen-inhalt button').getAttribute('data-sen-ziel') === 'check' &&
    $('senInhalt').querySelectorAll('.sen-inhalt [data-sen-ziel^="sen-grp:"]').length === 4 && !$('senInhalt').querySelector('.sen-inhalt [data-karte]'));
  // Jedes Thema öffnet eine kurze Seite mit seinen Leistungen; zusammen alle 12 Leistungen von früher
  const inThemen = [];
  for (let g = 0; g < 4; g++) {
    $('senInhalt').querySelector('.sen-inhalt [data-sen-ziel="sen-grp:' + g + '"]').click(); await ruhig();
    [...$('senInhalt').querySelectorAll('.sen-inhalt button.weg[data-karte]')].forEach((b) => inThemen.push(b.getAttribute('data-karte')));
    if (g === 1) check('Thema „Geld zum Leben“: kein Hinweis auf Schuldnerberatung (Entscheidung David 13.12.2026)', !$('sen-sb') && !/meine-schulden\.de/.test($('senInhalt').innerHTML));
    d.querySelector('#v-sen [data-nav-zurueck]').click(); await ruhig();
  }
  check('Themen: alle 12 Leistungen erreichbar (gsa, wohngeld, pflege …)', inThemen.length === 12 && ['pflege', 'gsa', 'wohngeld', 'ausweis', 'rundfunk', 'zuzahl'].every((k) => inThemen.includes(k)), inThemen);
  // Leistung im Thema antippen, dann „Zurück“: wieder auf der Themen-Seite, nicht auf der Startseite mit offener Suche (Freigabe-Prüfung 10, 05.12.2026)
  $('senInhalt').querySelector('.sen-inhalt [data-sen-ziel="sen-grp:0"]').click(); await ruhig();
  $('senInhalt').querySelector('.sen-inhalt button.weg[data-karte]').click(); await ruhig();
  const zuLeistung = ansicht();
  w.Navigation.zurueck(); await ruhig();
  check('Thema → Leistung → Zurück: wieder das Thema, Such-Fenster zu', zuLeistung === 'leistungen' && ansicht() === 'sen' && $('h-sen').textContent === de['sux.grp.pflege'] && (!$('suFenster') || $('suFenster').hidden), [zuLeistung, ansicht(), $('h-sen').textContent]);
  d.querySelector('#v-sen [data-nav-zurueck]').click(); await ruhig();
  const nav = $('senInhalt').querySelector('.sen-inhalt [data-sen-ziel="check"]');
  if (nav) nav.click();
  check('… Knopf führt zum Leistungs-Check', ansicht() === 'leistungen');
  await ruhig(); d.querySelector('#appnav button[data-ansicht="start"]').click(); await ruhig();
  $('goSelbst').click(); await ruhig();
  $('sen-selbst-pflege').click(); await ruhig();
  check('„Pflegegrad“: Einschätzen, Beantragen, Was zahlt die Pflegekasse', $('h-sen').textContent === de['sux.k.pg'] && knoepfe().join() === 'sen-pflegegrad-schaetzen,sen-pflegegrad-antrag,sen-pflegegrad-pflege', knoepfe());
  $('sen-pflegegrad-antrag').click(); await ruhig();
  check('Unterseite Pflegegrad beantragen: 5 Schritte mit Kurztitel', $('h-sen').textContent === de['sv.antrag'] && $('senInhalt').querySelectorAll('.sen-inhalt .sen-schritte > li').length === 5 &&
    [...$('senInhalt').querySelectorAll('.sen-schritt-txt b')].map((b) => b.textContent).join() === ['sux.antrag.k1', 'sux.antrag.k2', 'sux.antrag.k3', 'sux.antrag.k4', 'sux.antrag.k5'].map((k) => de[k]).join());
  check('… geprüfte Langtexte bleiben (zum Aufklappen), auch „Am Termin“ und „Höherer Pflegegrad“', ['sen.antrag.s1', 'sen.antrag.s4', 'sen.antrag.s6', 'sen.antrag.s7'].every((k) => $('senInhalt').textContent.includes(de[k].slice(0, 30))));
  d.querySelector('#v-sen [data-nav-zurueck]').click(); await ruhig();
  const zur = () => d.querySelector('#v-sen [data-nav-zurueck]');
  zur().click(); await ruhig();
  check('Zurück: wieder „Ich brauche selbst Hilfe“', ansicht() === 'sen' && $('h-sen').textContent === de['sv.selbst']);
  zur().click(); await ruhig();
  check('Zurück: Startseite', ansicht() === 'start');
  $('goAngeh').click();
  check('Ich pflege einen Angehörigen: zuerst Hilfen für Angehörige', ansicht() === 'sen' && knoepfe()[0] === 'sen-angeh-hilfen');
  check('Angehörige: Hilfen, Pflegegrad, Hilfen für den Angehörigen (Check), Brief', knoepfe().join() === 'sen-angeh-hilfen,sen-angeh-pflege,sen-angeh-check,sen-angeh-brief', knoepfe());
  check('Angehörige: Karte „Lieber mit jemandem sprechen?“ mit Bürgertelefon', !!$('senInhalt').querySelector('#varSprechen a.var-tel[href^="tel:"]'));
  $('varSprechenMehr').click();
  const offen = await bis(() => $('h-sen').textContent === de['sen.ang.hilfe.h']);
  if (offen) { await ruhig(); zur().click(); }
  check('„Mehr Wege zur Beratung“ öffnet „Hilfe am Telefon“, Zurück führt zu den Angehörigen', offen && await bis(() => $('h-sen').textContent === de['sv.angeh']));
  await ruhig();
  $('sen-angeh-brief').click(); await ruhig();
  check('Angehörige: Brief prüfen öffnet die Briefe', ansicht() === 'briefe', ansicht());
  d.querySelector('#appnav button[data-ansicht="start"]').click(); await ruhig();
  $('goAngeh').click(); await ruhig();
  $('sen-angeh-hilfen').click();
  check('Hilfen für Angehörige: oben „Die 3 wichtigsten Schritte“, darunter vier Gruppen', $('h-sen').textContent === de['sv.hilfen'] && !$('senInhalt').querySelector('.sen-platzhalter') &&
    $('senInhalt').querySelectorAll('.sen-top3 .sen-schritte > li').length === 3 && $('senInhalt').querySelectorAll('.sen-inhalt [data-sen-ziel^="sen-ang-"]').length === 4);
  check('Kein Vorlesen-Knopf auf der Seite (Vorlesen entfernt 08.12.2026)', !d.querySelector('#v-sen .vl-knopf, #v-sen .vl-leiste'));
  $('senInhalt').querySelector('[data-sen-ziel="sen-ang-hilfe"]').click(); await ruhig();
  check('Gruppe „Hilfe am Telefon“: Bürgertelefon als Knopf mit tel:-Link', $('h-sen').textContent === de['sen.ang.hilfe.h'] && !!$('senInhalt').querySelector('a.sen-tel-knopf[href^="tel:"]'));
  zur().click(); await ruhig(); zur().click(); await ruhig(); zur().click(); await ruhig();
  check('Zurück aus den Angehörigen-Seiten: Startseite', ansicht() === 'start');
  $('goAngeh').click(); await ruhig();
  $('sen-angeh-check').click();
  check('Check aus „Hilfen für Ihren Angehörigen“ öffnet die Leistungen', ansicht() === 'leistungen');
  await ruhig(); await bis(() => !!$('sfFrage'));
  check('Leistungs-Check: Frage für Frage als Standard (erste Frage)', !!$('sfFrage') && $('sfFrage').textContent === de['sf.q.adults'], ($('sfFrage') || {}).textContent);
  const opt = [...$('schritte').querySelectorAll('[data-i]')].find((x) => x.textContent.trim() === de['sux.a.allein']);
  opt.click(); await bis(() => $('sfFrage').textContent === de['sux.q.kinder']);
  // Seit 25.11.2026: eine Frage nach Kindern unter 25 (Auftrag David); bei „Nein“ weiter mit dem Geburtsjahr
  check('Nach „allein“: Frage nach Kindern unter 25', $('sfFrage').textContent === de['sux.q.kinder'], $('sfFrage').textContent);
  [...$('schritte').querySelectorAll('[data-i]')].find((x) => x.textContent.trim() === de['sf.a.nein']).click(); await bis(() => $('sfFrage').textContent === de['sux.q.gebAllein']);
  check('Kinder „Nein“: weiter mit dem Geburtsjahr', $('sfFrage').textContent === de['sux.q.gebAllein'], $('sfFrage').textContent);
  check('Formular: Felder zu Schwangerschaft, Elterngeld ausgeblendet', ['schwanger', 'baby', 'egVor', 'kindKrank', 'unterhaltFehlt', 'uvgWechsel'].every((id) => $(id).closest('.var-aus')));
  check('Formular: Felder zu Kindern sichtbar', ['kids', 'kidsU6', 'kids14', 'young', 'waisen', 'kindEink'].every((id) => !$(id).closest('.var-aus')));
  check('Formular: Abschnitte Arbeit und Ausbildung ausgeblendet', $('arbeitSit').closest('fieldset').classList.contains('var-aus') && $('ausbildung').closest('fieldset').classList.contains('var-aus'));
  check('Formular: Pflegegrad, Erwerbsminderung, Geburtsjahr bleiben', ['pflegegrad', 'emStd', 'gebJahr', 'miete'].every((id) => !$(id).closest('.var-aus')));

  // Kartenfilter: Rentnerin mit Pflegegrad 2, kleine Rente (Rechnung unverändert, Anzeige gefiltert)
  w.__solo.set({ adults: 1, kids: 0, gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 900, ek1Netto: 800, miete: 450, heizkosten: 60, mietstufe: '3', pflegegrad: '2', vermoegen: 1000 });
  await bis(() => d.querySelectorAll('#cards article[data-id]').length > 0);
  const V = w.__soloVariante;
  const roh = w.__solo.eval(), gef = V.filter(roh);
  check('Rechnung selbst unverändert (alle Karten)', roh.results.length > gef.results.length && roh.results.some((r) => r.id === 'kindergeld'));
  check('Anzeige nur mit Karten der Variante', gef.results.length > 0 && gef.results.every((r) => V.karten.includes(r.id)), gef.results.map((r) => r.id));
  check('Grundsicherung im Alter, Wohngeld und Pflege bleiben', ['gsa', 'wohngeld', 'pflege'].every((id) => gef.results.some((r) => r.id === id)));
  check('Zwei Wege nur, wenn beide Seiten in der Variante', !gef.wege || gef.wege.a.concat(gef.wege.b).every((id) => V.karten.includes(id)));
  const karten = [...d.querySelectorAll('#cards article[data-id]')].map((a) => a.getAttribute('data-id'));
  check('Ergebnisliste zeigt keine weggefallenen Karten', karten.length > 0 && karten.every((id) => V.karten.includes(id)), karten);

  // Telefonnummern
  const nr = (s) => V.telNummern(s).map((x) => x.tel);
  check('Telefon: 030 340 60 66-02', nr('Ruf an: 030 340 60 66-02.').join() === '03034060660' + '2');
  check('Telefon: 0800 1234567 und +49 911 123456', nr('Tel. 0800 1234567 oder +49 911 123456').join() === '08001234567,+49911123456');
  check('Kein Telefon: PLZ, Datum, Betrag, IBAN', nr('01067 Dresden, 01.07.2025, 1.230 €, DE12 0123 4567 8901').length === 0, nr('01067 Dresden, 01.07.2025, 1.230 €, DE12 0123 4567 8901'));
  const p = d.createElement('p'); p.textContent = 'Pflegetelefon: 030 20179131 (Mo–Do)'; $('senInhalt').appendChild(p);
  await bis(() => !!p.querySelector('a[href^="tel:"]'));
  const a = p.querySelector('a[href^="tel:"]');
  check('Telefonnummer im Text wird zum tel:-Link', !!a && a.getAttribute('href') === 'tel:03020179131' && p.textContent === 'Pflegetelefon: 030 20179131 (Mo–Do)');

  // Suche
  check('Suche: ohne weggefallene Ziele', w.Suche && w.Suche.index({ lang: 'de', titel: (z) => z[2], erlaubt: (id) => w.__soloVariante && id !== 'a-geld' }).length < w.Suche.ZIELE.length);

  check('Keine Skriptfehler im Ablauf', errors.length === 0, errors.join('; '));
  console.log(fails ? fails + ' Fehler' : 'Variante Pflege: alles ok');
  process.exit(fails ? 1 : 0);
})();
