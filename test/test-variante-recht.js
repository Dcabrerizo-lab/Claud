// Rechtstexte und Store-Unterlagen der Variante „SoLo Pflege & Rente“ (05.12.2026):
//  - Impressum und Datenschutz-Kurzfassung in der App: Name der Variante, Sie-Form, Anbieter je Plattform, eigene Datenschutz-Adressen,
//    kein Link auf die Nutzungsbedingungen (Entwurf, unveröffentlicht); SoLo bleibt unverändert
//  - Datenschutzerklärungen datenschutz-pflege(-ios).html (Hauptordner, site/, docs/): Sie-Form, Vorlesen, Pflegegutachten, Schriftdaten
//  - Nutzungsbedingungen der Variante nur als Entwurf in docs/entwuerfe/
//  - Zweckbestimmung (kein medizinischer Zweck) und keine medizinischen Versprechen in Store-Texten, Seite zur App und Rechtstexten
//  - docs/STORE-PFLEGE.md: Sprachen der Variante, Längen, Pflichtsätze, kein Preis
//  - docs/PRUEFUNG-ANWALT.md: Fragen P1–P8
// Aufruf: node test/test-variante-recht.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const ROOT = path.join(__dirname, '..');
const { render } = require(path.join(ROOT, 'scripts', 'build.js'));
const R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const da = (f) => fs.existsSync(path.join(ROOT, f));

let n = 0, fehler = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER ' + name + (info !== undefined ? ' – ' + String(info).slice(0, 300) : '')); } };
const text = (html) => html.replace(/<style>[\s\S]*?<\/style>/g, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
// Du-Form (ganze Wörter; „Sie“/„Ihr“ sind erlaubt). „dir“ nur klein (dir="ltr" ist vorher entfernt).
const DU = /(^|[^\p{L}])(du|dich|dir|dein|deine|deinem|deinen|deiner|deines)(?=[^\p{L}]|$)/iu;
// Medizinische Versprechen (docs/ZWECKBESTIMMUNG-PFLEGE.md, Abschnitt 4). Verneinte Sätze („keine Diagnose“) werden vorher entfernt.
const MEDIZIN = /Diagnos|erkennt (den |Ihren |einen )?Pflege|Gesundheits-?[Cc]heck|Gesundheitszustand|Pflegeplan|Pflegetagebuch|Therapie|Behandlung|Medizinprodukt|DiPA|digitale Pflegeanwendung|auf Rezept|zertifiziert|überwacht/;
const ohneVerneinung = (s) => s.replace(/(stellt|Sie stellt|Die App stellt) keine Diagnose[^.]*\./g, ' ').replace(/[^.]*(keine[mr]? medizinische[nr]? (Beratung|Zweck)|keinem medizinischen Zweck)[^.]*\./g, ' ')
  .replace(/[^.]*nicht dazu bestimmt[^.]*\./g, ' ').replace(/keine Diagnose, keine Therapie, keine Pflegeplanung/g, ' ');

// ---------- 1. App: #legal der Variante ----------
const pflege = render({ variante: 'pflege' }), solo = render({ variante: 'solo' });
const pflegeApp = render({ variante: 'pflege', native: true }), soloApp = render({ variante: 'solo', native: true }); // Store-App (Android/iOS)
const legalVon = (html) => { const a = html.indexOf('<section id="legal"'); return html.slice(a, html.indexOf('</section>', a)); };
const lp = legalVon(pflege.html), ls = legalVon(solo.html);
const kopfP = lp.slice(0, lp.indexOf('<h3>Lizenzen</h3>')), hinwP = lp.slice(lp.indexOf('<h3>Hinweis</h3>'));
check('[recht-pflege] Impressum der Variante: Name „SoLo Pflege & Rente“, Anschrift, Platzhalter für den Anbieter', /<strong>Anbieter:<\/strong> <span id="anbieterName">David Cabrerizo<\/span> \(SoLo Pflege &amp; Rente\)<br>Haagstraße 33<br>90542 Eckental/.test(kopfP));
check('[recht-pflege] Variante: kein SoLo-Impressum, keine Du-Form in Impressum, Kurzfassung und Hinweis', !/Sozialleistungslotse\)/.test(lp) && !DU.test(text(kopfP)) && !DU.test(text(hinwP)), (text(kopfP + hinwP).match(DU) || [])[0]);
check('[recht-pflege] Variante: Datenschutz-Link auf datenschutz-pflege.html, kein Link auf Nutzungsbedingungen in #legal', /id="legalDsLink" href="https:\/\/dcabrerizo-lab\.github\.io\/Claud\/datenschutz-pflege\.html"/.test(kopfP) && !/nutzungsbedingungen/.test(lp));
check('[recht-pflege] Variante: Kurzfassung nennt Vorlesen (Stimme des Geräts, „möglich“, Abstellen), Angehörige und Gutachten', /<strong>Vorlesen:<\/strong> Die Stimme kommt von Ihrem Gerät/.test(kopfP) && /möglich, dass das Gerät den Text/.test(kopfP) && /So stellen Sie das ab/.test(kopfP) && /Angaben über Angehörige/.test(kopfP) && /Pflegegutachten einlesen/.test(kopfP));
check('[recht-pflege] Variante: Schriftdaten-Satz nur für Android markiert (id legalAndroid)', /<li id="legalAndroid"><strong>Datennutzung auf Android:<\/strong>[^<]*etwa 3 bis 4 MB[^<]*Google Play-Dienste[^<]*Die App selbst sendet nichts\.<\/li>/.test(kopfP));
check('[recht-pflege] Variante: Hinweis ohne medizinischen Zweck, keine Rechtsberatung', /Sie dient keinem medizinischen Zweck: Sie stellt keine Diagnose/.test(hinwP) && /keine Rechtsberatung/.test(hinwP) && !/ist kein Medizinprodukt/.test(lp));
check('[recht-pflege] Variante: Lizenzen und Web-Hinweis bleiben (gleiche Lizenzliste wie SoLo)', /id="legalWeb"/.test(kopfP) && lp.slice(lp.indexOf('<h3>Lizenzen</h3>'), lp.indexOf('<h3>Hinweis</h3>')) === ls.slice(ls.indexOf('<h3>Lizenzen</h3>'), ls.indexOf('<h3>Hinweis</h3>')));
check('SoLo unverändert: eigenes Impressum, eigene Adressen, kein Text der Variante', /\(SoLo – Sozialleistungslotse\)<br>/.test(ls) && /Claud\/datenschutz\.html/.test(ls) && /id="legalNbLink"/.test(ls) && !/datenschutz-pflege|legalAndroid|SoLo Pflege/.test(ls));

// Links je Plattform (JSDOM): Web/Android → datenschutz-pflege.html (David), iOS → datenschutz-pflege-ios.html (Natascha)
function app(gebaut, plattform) {
  const fehlerJs = [], store = {};
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + gebaut.html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.org/',
    beforeParse(w) {
      w.__SOLO_TEST__ = true;
      w.addEventListener('error', (e) => fehlerJs.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
      if (plattform) {
        const st = {};
        w.Capacitor = { getPlatform: () => plattform, isNativePlatform: () => true, Plugins: {
          Preferences: { get: (o) => Promise.resolve({ value: o.key in st ? st[o.key] : null }), set: (o) => { st[o.key] = o.value; return Promise.resolve(); }, remove: (o) => { delete st[o.key]; return Promise.resolve(); }, keys: () => Promise.resolve({ keys: Object.keys(st) }) } } };
      }
    }
  });
  return { d: dom.window.document, fehlerJs, zu: () => dom.window.close() };
}
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  for (const [pl, datei, wer] of [[null, 'datenschutz-pflege.html', 'David Cabrerizo'], ['android', 'datenschutz-pflege.html', 'David Cabrerizo'], ['ios', 'datenschutz-pflege-ios.html', 'Natascha Cabrerizo y Polo']]) {
    const a = app(pl ? pflegeApp : pflege, pl); await warte(pl ? 400 : 150);
    const $ = (id) => a.d.getElementById(id), name = pl || 'web';
    check('[recht-pflege] ' + name + ': Anbieter im Impressum ' + wer, $('anbieterName').textContent === wer, $('anbieterName').textContent);
    check('[recht-pflege] ' + name + ': beide Datenschutz-Links zeigen auf ' + datei, $('legalDsLink').href === 'https://dcabrerizo-lab.github.io/Claud/' + datei && $('infoDatenschutz').href === 'https://dcabrerizo-lab.github.io/Claud/' + datei && $('legalDsLink').textContent === 'dcabrerizo-lab.github.io/Claud/' + datei, $('legalDsLink').href + ' ' + $('infoDatenschutz').href);
    check('[recht-pflege] ' + name + ': Link „Nutzungsbedingungen“ ausgeblendet (Entwurf, erst nach dem Anwalt)', $('infoNutzung').parentNode.hidden === true && !a.d.getElementById('legalNbLink'));
    check('[recht-pflege] ' + name + ': Schriftdaten-Satz nur auf Android sichtbar', $('legalAndroid').hidden === (pl !== 'android'));
    check(name + ': keine Skriptfehler', a.fehlerJs.length === 0, a.fehlerJs.join(' | '));
    a.zu();
  }
  {
    const a = app(soloApp, 'ios'); await warte(400);
    check('SoLo auf iOS unverändert: datenschutz-ios.html, Nutzungsbedingungen sichtbar', /Claud\/datenschutz-ios\.html$/.test(a.d.getElementById('legalDsLink').href) && a.d.getElementById('infoNutzung').parentNode.hidden !== true && a.fehlerJs.length === 0, a.fehlerJs.join(' | '));
    a.zu();
  }

  // ---------- 2. Datenschutzerklärungen der Variante ----------
  for (const d of ['', 'site/', 'docs/']) {
    const a = R(d + 'datenschutz-pflege.html'), i = R(d + 'datenschutz-pflege-ios.html');
    check('[recht-pflege] ' + d + 'datenschutz-pflege.html: Verantwortlich David Cabrerizo, nicht Natascha', /<h2>Verantwortlich<\/h2>\s*<p>David Cabrerizo<br>/.test(a) && !/Natascha/.test(a));
    check('[recht-pflege] ' + d + 'datenschutz-pflege-ios.html: Verantwortlich Natascha Cabrerizo y Polo, nicht David', /<h2>Verantwortlich<\/h2>\s*<p>Natascha Cabrerizo y Polo<br>/.test(i) && !/David/.test(i));
    check(d + 'beide Fassungen sonst gleich (nur Name und Geltungsbereich verschieden)', a.replace(/David Cabrerizo/g, 'X').replace(/<p class="stand">.*<\/p>/, '') === i.replace(/Natascha Cabrerizo y Polo/g, 'X').replace(/<p class="stand">.*<\/p>/, ''));
    check(d + 'gleich wie im Hauptordner', a === R('datenschutz-pflege.html') && i === R('datenschutz-pflege-ios.html'));
  }
  for (const f of ['datenschutz-pflege.html', 'datenschutz-pflege-ios.html']) {
    const x = R(f), de = text(x.slice(0, x.indexOf('<h2 lang="en">')));
    check('[recht-pflege] ' + f + ': Name der App, Sie-Form, kein „SoLo – Sozialleistungslotse“', /<title>Datenschutz – SoLo Pflege &amp; Rente<\/title>/.test(x) && /App „SoLo Pflege &amp; Rente“/.test(x) && !DU.test(de) && !/Sozialleistungslotse/.test(x), (de.match(DU) || [])[0]);
    check('[recht-pflege] ' + f + ': Vorlesen – Stimme des Geräts, Online-Stimmen „möglich“, Weg zum Abstellen, Quellen mit Datum', /<strong>Vorlesen<\/strong>/.test(x) && /Sprachausgabe Ihres Geräts/.test(x) && /Online-Stimme des Geräteherstellers oder von Google/.test(x) && /Dann ist es möglich, dass das Gerät den Text/.test(x) && /So stellen Sie das ab:/.test(x) && /Text-in-Sprache-Ausgabe/.test(x) && /Knopf ‚Vorlesen‘ zeigen/.test(x) && /support\.google\.com\/accessibility\/android\/answer\/6006983/.test(x) && /abgerufen am 05\.12\.2026/.test(x));
    check('[recht-pflege] ' + f + ': Pflegegutachten – Gesundheitsdaten Dritter, nur auf dem Gerät, nicht gesendet', /<strong>Pflegegutachten einlesen<\/strong>/.test(x) && /Gesundheitsdaten, oft die eines anderen Menschen/.test(x) && /nur auf Ihrem Gerät/.test(x) && /sendet es nicht/.test(x) && /nur ein, wenn er einverstanden ist oder Sie ihn rechtlich vertreten/.test(x) && /<strong>Angaben über einen anderen Menschen<\/strong>/.test(x));
    check('[recht-pflege] ' + f + ': Schriftdaten der Google Play-Dienste wie in SoLo (#276), ohne „einmalig“', /etwa 3 bis 4 MB/.test(x) && /Schriftdaten, vor allem eine Emoji-Schrift/.test(x) && /Die Google Play-Dienste auf Ihrem Gerät laden sie für die Anzeige von einem Server von Google \(fonts\.gstatic\.com\)/.test(x) && /Die App selbst sendet nichts\./.test(x) && !/einmalig/.test(x));
    check('[recht-pflege] ' + f + ': nur Funktionen der Variante (kein Haushaltsbuch, keine Schulden-Liste, kein „Ich ziehe aus“)', !/Haushaltsbuch|Haushaltsplan|Schulden-Liste|Ich ziehe aus|Pfändung/.test(x));
    check('[recht-pflege] ' + f + ': Kernaussagen wie SoLo (Verschlüsselung, ML Kit abgeschaltet, iOS-Sicherung ohne Garantie, Löschen, Rechte)', /alle Angaben immer verschlüsselt/.test(x) && /Android-Keystore/.test(x) && /developers\.google\.com\/ml-kit\/android-data-disclosure/.test(x) && /ist dieser Versand abgeschaltet/.test(x) && /Apple garantiert nicht/.test(x) && /„Alles auf diesem Gerät löschen“/.test(x) && /Art\. 15–21 DSGVO/.test(x) && /GitHub Pages/.test(x));
    check('[recht-pflege] ' + f + ': kein medizinischer Zweck, kein medizinisches Versprechen', /Sie dient keinem medizinischen Zweck/.test(x) && !MEDIZIN.test(ohneVerneinung(de).replace(/Diagnosedaten|Diagnose- und Nutzungsdaten/g, ' ')), (ohneVerneinung(de).replace(/Diagnosedaten|Diagnose- und Nutzungsdaten/g, ' ').match(MEDIZIN) || [])[0]);
  }

  // ---------- 3. Nutzungsbedingungen: nur Entwurf ----------
  const nb = R('docs/entwuerfe/nutzungsbedingungen-pflege.html');
  check('[recht-pflege] Nutzungsbedingungen der Variante: Entwurf gekennzeichnet, Sie-Form, Name, beide Anbieter', /<!--[\s\S]*ENTWURF – vor Veröffentlichung anwaltlich prüfen[\s\S]*-->/.test(nb) && /<strong>Entwurf, nicht veröffentlicht\.<\/strong>/.test(nb) && /noindex/.test(nb) && !DU.test(text(nb)) && /SoLo Pflege &amp; Rente/.test(nb) && /David Cabrerizo, Haagstraße 33/.test(nb) && /Natascha Cabrerizo y Polo, Haagstraße 33/.test(nb), (text(nb).match(DU) || [])[0]);
  check('[recht-pflege] Nutzungsbedingungen der Variante: § 327f BGB, Mängelrechte, keine Rechtsberatung, kein medizinischer Zweck, Widerspruch ohne Begründung', /§ 327f BGB/.test(nb) && /§§ 327 ff\. BGB/.test(nb) && /keine Rechtsdienstleistung/.test(nb) && /dient keinem medizinischen Zweck/.test(nb) && /Die App begründet keinen Widerspruch/.test(nb));
  check('[recht-pflege] Nutzungsbedingungen der Variante nicht veröffentlicht (nicht in site/, nicht im Hauptordner von docs/) und nirgends verlinkt', !da('site/nutzungsbedingungen-pflege.html') && !da('docs/nutzungsbedingungen-pflege.html') && !da('nutzungsbedingungen-pflege.html') &&
    !/nutzungsbedingungen-pflege/.test(pflege.html) && ['site/pflege.html', 'docs/pflege.html', 'site/index.html', 'docs/index.html', 'datenschutz-pflege.html', 'datenschutz-pflege-ios.html'].every((f) => !/nutzungsbedingungen/.test(R(f).replace(/Datenschutzerklärung, Nutzungsbedingungen\)/, ''))));

  // ---------- 4. Seite zur App (Support-URL) ----------
  check('[recht-pflege] Seite zur App: site/ und docs/ gleich, Kontakt, Links zu Datenschutz und Impressum beider Plattformen, Sie-Form', R('site/pflege.html') === R('docs/pflege.html') && /mailto:/.test(R('site/pflege.html')) && /href="datenschutz-pflege\.html"/.test(R('site/pflege.html')) && /href="datenschutz-pflege-ios\.html#impressum"/.test(R('site/pflege.html')) && !DU.test(text(R('site/pflege.html'))));
  {
    const s = text(R('site/pflege.html'));
    check('[recht-pflege] Seite zur App: keine Rechtsberatung, keine medizinische Beratung, kein medizinisches Versprechen, kein Preis', /keine Rechtsberatung, keine medizinische Beratung/.test(s) && !MEDIZIN.test(ohneVerneinung(s).replace(/Sie stellt keine Diagnose und macht keine Pflegeplanung\./, ' ')) && !/€|Euro|kostenlos(?! e Beratung)(?!e Beratung)/.test(s.replace(/Kostenlose Beratung/g, '')), (ohneVerneinung(s).match(MEDIZIN) || [])[0]);
  }

  // ---------- 5. Zweckbestimmung ----------
  const zw = R('docs/ZWECKBESTIMMUNG-PFLEGE.md');
  check('[recht-pflege] Zweckbestimmung: Information und Orientierung zu Sozialleistungen; keine Diagnose, keine Therapie, keine Pflegeplanung', /Information und Orientierung zu Sozialleistungen/.test(zw) && /keine Diagnose/.test(zw) && /keine Empfehlung zu Therapie oder Behandlung/.test(zw) && /keine Pflegeplanung/.test(zw) && /nach eigener Einschätzung kein Medizinprodukt/.test(zw));
  check('[recht-pflege] Zweckbestimmung: Quellen mit Datum (MDR, MDCG 2019-11 rev. 1, BfArM, § 40a SGB XI, § 6 MPDG), offene Anwaltsfrage genannt', /abgerufen am 05\.12\.2026/.test(zw) && /CELEX:02017R0745-20250110/.test(zw) && /MDCG 2019-11 rev\. 1\*\* \(Juni 2025\)/.test(zw) && /mdcg_2019_11_en\.pdf/.test(zw) && /bfarm\.de\/EN\/Medical-devices\/_FAQ\/Differentiation\/MedicalApps/.test(zw) && /sgb_11\/__40a\.html/.test(zw) && /mpdg\/__6\.html/.test(zw) && /P3/.test(zw) && /noch nicht anwaltlich geprüft/.test(zw));

  // ---------- 6. Store-Unterlagen ----------
  const st = R('docs/STORE-PFLEGE.md');
  const SPRACHEN = ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa', 'fa-AF']; // Sprachen der Variante ohne Paschtu und Somali (Entscheidung 05.12.2026)
  const APPLE = ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr']; // App Store bietet kein Farsi und kein Dari an
  const FELDER = [['App-Name', 30], ['Kurzbeschreibung', 80], ['Beschreibung', 4000], ['Neuigkeiten', 500], ['Untertitel', 30], ['Schlüsselwörter', 100], ['Werbetext', 170]];
  const QUELLEN = ['gesetze-im-internet.de', 'bundesgesundheitsministerium.de', 'deutsche-rentenversicherung.de', 'bmas.de'];
  const RECHT = { de: 'keine Rechtsberatung', en: 'not legal advice', tr: 'Hukuki danışmanlık değildir', ar: 'ليس استشارة قانونية', ru: 'ни юридическую консультацию', uk: 'ні юридичну консультацію', pl: 'porady prawnej', ro: 'Nu este consultanță juridică', fr: 'pas un conseil juridique', fa: 'نه مشاوره حقوقی', 'fa-AF': 'نه مشاوره حقوقی' };
  const MED = { de: 'keine medizinische Beratung', en: 'not medical advice', tr: 'tıbbi danışmanlık değildir', ar: 'ليس استشارة طبية', ru: 'ни медицинскую консультацию', uk: 'ні медичну консультацію', pl: 'porady medycznej', ro: 'nu este consultanță medicală', fr: 'ni un conseil médical', fa: 'نه مشاورهٔ پزشکی', 'fa-AF': 'نه مشاورهٔ پزشکی' };
  const DIAG = { de: 'stellt keine Diagnose', en: 'makes no diagnosis', tr: 'Teşhis koymaz', ar: 'لا يضع تشخيصاً', ru: 'не ставит диагноз', uk: 'не ставить діагноз', pl: 'Nie stawia diagnozy', ro: 'Nu pune diagnostic', fr: 'ne pose aucun diagnostic', fa: 'تشخیص پزشکی نمی‌دهد', 'fa-AF': 'تشخیص پزشکی نمی‌دهد' };
  const PREIS = /€|\bEUR\b|\bEuro\b|\$|kostenlos|gratis|free of charge|\bfree\b|ücretsiz|مجان|رایگان|бесплатн|безкоштовн|bezpłatn|darmow|gratuit/i;
  const abschnitte = {};
  st.split(/\n## /).slice(1).forEach((a) => { const m = a.match(/^[^\n]*\(`([\w-]+)`\)/); if (m) { check('Store: Sprache ' + m[1] + ' nur einmal', !abschnitte[m[1]]); abschnitte[m[1]] = a; } });
  check('[store-pflege] Store-Texte in allen Sprachen der Variante, ohne Paschtu und Somali', SPRACHEN.every((l) => abschnitte[l]) && Object.keys(abschnitte).every((l) => SPRACHEN.includes(l)), Object.keys(abschnitte).join(', '));
  SPRACHEN.forEach((l) => {
    const a = abschnitte[l]; if (!a) return;
    const feld = {};
    FELDER.forEach(([name, max]) => {
      const m = a.match(new RegExp('### [^\\n]*' + name + '[^\\n]*\\n\\n```\\n([\\s\\S]*?)\\n```\\n\\(([\\d.]+) Zeichen\\)'));
      const noetig = FELDER.findIndex((f) => f[0] === name) < 4 || APPLE.includes(l);
      if (!noetig) { check('[store-pflege] ' + l + ' ' + name + ': kein Apple-Feld (Sprache gibt es im App Store nicht)', !m); return; }
      check('[store-pflege] ' + l + ' ' + name + ' vorhanden', !!m);
      if (!m) return;
      const t = m[1], laenge = [...t].length;
      feld[name] = t;
      check('[store-pflege] ' + l + ' ' + name + ' höchstens ' + max + ' Zeichen', laenge <= max, laenge);
      check('[store-pflege] ' + l + ' ' + name + ': angegebene Zeichenzahl stimmt', Number(m[2].replace(/\./g, '')) === laenge, m[2] + ' statt ' + laenge);
      check('[store-pflege] ' + l + ' ' + name + ': kein Markdown', !/\*\*|^#/m.test(t));
    });
    const b = feld.Beschreibung; if (!b) return;
    const alles = Object.values(feld).join('\n');
    check('[store-pflege] ' + l + ': App-Name „SoLo Pflege & Rente“', feld['App-Name'] === 'SoLo Pflege & Rente');
    check('[store-pflege] ' + l + ': kein Preis in den Texten', !PREIS.test(alles), (alles.match(PREIS) || [])[0]);
    check('[store-pflege] ' + l + ': „keine Rechtsberatung“', b.includes(RECHT[l]));
    check('[store-pflege] ' + l + ': „keine medizinische Beratung“ und „keine Diagnose“', b.includes(MED[l]) && b.includes(DIAG[l]));
    check('[store-pflege] ' + l + ': 11 Sprachen, nicht 13', b.includes('11 ') && !/\b13\b/.test(alles));
    check('[store-pflege] ' + l + ': Quellenzeile vollständig, letzte Zeile mit „keine App einer Behörde oder Kasse“', QUELLEN.every((q) => b.includes(q)) && /\n[^\n]*bmas\.de[^\n]*SoLo Pflege & Rente[^\n]*$/.test(b));
    check('[store-pflege] ' + l + ': Neuigkeiten nennen den Weg zu den Einstellungen (Vorlesen)', /→|←/.test(feld.Neuigkeiten || ''));
    if (feld['Schlüsselwörter']) check('[store-pflege] ' + l + ': Schlüsselwörter ohne Leerzeichen nach Komma', !/,\s/.test(feld['Schlüsselwörter']));
    if (l !== 'de') check('[store-pflege] ' + l + ': Hinweis, dass Übersetzungen Fehler enthalten können', /Translations may contain errors|Çevirilerde hata olabilir|قد تحتوي الترجمات على أخطاء|В переводах возможны ошибки|У перекладах можливі помилки|Tłumaczenia mogą zawierać błędy|Traducerile pot conține greșeli|Les traductions peuvent contenir des erreurs|ترجمه‌ها ممکن است خطا داشته باشند/.test(b));
  });
  {
    const de = abschnitte.de || '', texte = [...de.matchAll(/```\n([\s\S]*?)\n```/g)].map((m) => m[1]).join('\n');
    check('[store-pflege] de: Sie-Form', !DU.test(texte) && /Ihre Daten bleiben auf Ihrem Gerät/.test(texte), (texte.match(DU) || [])[0]);
    check('[store-pflege] de: kein medizinisches Versprechen (Zweckbestimmung)', !MEDIZIN.test(texte.replace(/Sie stellt keine Diagnose und plant keine Pflege\./, ' ').replace(/keine medizinische Beratung/, ' ')), (texte.replace(/Sie stellt keine Diagnose und plant keine Pflege\./, ' ').match(MEDIZIN) || [])[0]);
    check('[store-pflege] de: Pflegegrad nur „einschätzen“, es entscheidet die Pflegekasse', /welcher Pflegegrad sich nach Ihren Angaben ergäbe/.test(texte) && /Den Pflegegrad legt die Pflegekasse nach einer Begutachtung fest/.test(texte) && !/stellt den Pflegegrad fest|berechnet Ihren Pflegegrad|ermittelt den Pflegegrad/.test(texte));
    check('[store-pflege] de: Brief neutral, kein Widerspruch beworben, kein Beratungsmodus', /zeigt Stellen, die Sie von einer Beratung prüfen lassen sollten, und merkt die Frist/.test(texte) && !/Widerspruch|Begründung|Beratungsmodus|Profi|Fehler im/.test(texte));
    check('[store-pflege] de: Anschriften ehrlich, Update-Zusage, Landesrecht', /für viele Leistungen die zuständige Stelle mit Anschrift/.test(texte) && /nennt die App die Art der Stelle/.test(texte) && /jedes Jahr zum Jahreswechsel geprüft und per Update aktualisiert/.test(texte) && /nach den Regeln in Bayern/.test(texte));
    check('[store-pflege] de: Vorlesen ohne Zusage für jede Sprache', /wenn es eine Stimme für die Sprache hat/.test(texte));
  }
  check('[store-pflege] Grunddaten: Datenschutz-Adressen wie in der App, Support-Seite, Nutzungsbedingungen nicht eintragen', /Claud\/datenschutz-pflege\.html/.test(st) && /Claud\/datenschutz-pflege-ios\.html/.test(st) && /Claud\/pflege\.html/.test(st) && /Nutzungsbedingungen \| \*\*nicht eintragen\.\*\*/.test(st));
  check('[store-pflege] Kategorie nicht „Medizin“, Erklärung zu Gesundheits-Apps, Datensicherheit mit offenem Punkt „möglich“ (Schriftdaten, #275)', /\*\*Nicht „Medizin“\*\*/.test(st) && /Health apps declaration/.test(st) && /Offener Punkt „möglich“: Schriftdaten der Google Play-Dienste/.test(st) && /keine eigene Messung/.test(st) && /Erhebt: Nein\. Teilt: Nein\./.test(st));
  check('[store-pflege] Apple 4.3(a): Quelle mit Datum, Unterschiede (Zielgruppe, Inhalt, Sie, Vorlesen), Notizen ohne Preis', /4\.3 Spam \(a\)/.test(st) && /developer\.apple\.com\/app-store\/review\/guidelines\//.test(st) && /Last Updated: October 16, 2026/.test(st) && /GUIDELINE 4\.3\(a\)/.test(st) && /formal address \("Sie"\)/.test(st) && /Read-aloud button/.test(st) && /NOT A MEDICAL APP/.test(st) && !/\bprice\b|\bcosts?\b|\bfree\b/i.test(st.slice(st.indexOf('1. VERSION'), st.indexOf('7. SELLER'))));
  check('[store-pflege] Store-Bilder der Variante: Werkzeug kennt VARIANTE=pflege, Bilder nicht im Repo', /VARIANTE === 'pflege'|VARIANTE == 'pflege'|process\.env\.VARIANTE/.test(R('tools/store-bilder.js')) && /goSelbst/.test(R('tools/store-bilder.js')) && /^store-bilder\/$/m.test(R('.gitignore')));

  // ---------- 7. Unterlage für den Anwalt ----------
  const an = R('docs/PRUEFUNG-ANWALT.md');
  check('[recht-pflege] Anwalts-Unterlage: Fragen P1–P8 in der Liste und im Einzelnen', [1, 2, 3, 4, 5, 6, 7, 8].every((i) => new RegExp('\\| \\*{0,2}P' + i + '\\*{0,2} \\|').test(an) && new RegExp('\\*\\*P' + i + '\\. ').test(an)), [1, 2, 3, 4, 5, 6, 7, 8].filter((i) => !new RegExp('\\*\\*P' + i + '\\. ').test(an)).join(','));
  check('[recht-pflege] Anwalts-Unterlage nennt die neuen Dateien der Variante', ['ZWECKBESTIMMUNG-PFLEGE.md', 'STORE-PFLEGE.md', 'datenschutz-pflege.html', 'datenschutz-pflege-ios.html', 'entwuerfe/nutzungsbedingungen-pflege.html'].every((f) => an.includes(f)));

  console.log('Rechtstexte und Store der Pflege-Variante: ' + (n - fehler) + '/' + n + ' Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
