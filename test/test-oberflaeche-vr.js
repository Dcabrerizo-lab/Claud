// Oberfläche Verkaufsreife (Prüfung 2.12.2026):
// - [hilfe-faq] Hilfe mit 8 häufigen Fragen (aufklappbar), Platzhalter aus den Texten der App, in allen 13 Sprachen und Einfacher Sprache
// - [fehler-melden] „Fehler melden“: E-Mail-Entwurf nur mit Version, Plattform, Sprache; keine Angaben aus dem Fragebogen; abgefangene
//   Skriptfehler nur im Speicher, nur mit Haken im Entwurf, ohne Text in Anführungszeichen
// - [info-links] Über die App: Links zur vollständigen Datenschutzerklärung und zu den Nutzungsbedingungen; volle Lizenztexte im Rechtlichen
// - [keine-behoerde] Begrüßung: „SoLo ist keine App einer Behörde“ in allen Sprachen
// - [pflege-sonderregel] Pflegegrad 5 wegen besonderer Bedarfskonstellation (§ 15 Abs. 4 SGB XI) wird erklärt, auch in „Punkte je Bereich“
// - [pflege-dauer] Dauer der Einschätzung vorab (Kachel und erste Frage)
// - [mietstufe-erkl], [zeit-gleich] (03.12.2026): Mietenstufe im Formular erklärt; Zeitangaben einheitlich
'use strict';
const fs = require('fs'), path = require('path');
const { JSDOM } = require('jsdom');
const ROOT = path.join(__dirname, '..');
const { LANGS } = require(path.join(ROOT, 'scripts', 'build.js'));
let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info) : '')); } };

// ---------- Texte ----------
const lies = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {});
const FAQ = ['kosten', 'behoerde', 'daten', 'moeglich', 'aktuell', 'falsch', 'pin', 'offline'];
const KEYS = ['hilfe.faq.h', 'hilfe.fehler.h', 'hilfe.fehler.t', 'hilfe.fehler.btn', 'hilfe.fehler.technik', 'hilfe.fehler.technik.t', 'hilfe.fehler.vorlage']
  .concat(...FAQ.concat(['datennutzung']).map((k) => ['hilfe.faq.' + k + '.f', 'hilfe.faq.' + k + '.a'])); // „datennutzung“ zeigt nur die Android-App (Issue #275)
const ph = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join();
const deB = lies(path.join(ROOT, 'src', 'lang', 'bausteine', 'de.json')), deH = lies(path.join(ROOT, 'src', 'lang', 'de.json'));
LANGS.forEach((l) => {
  const b = lies(path.join(ROOT, 'src', 'lang', 'bausteine', l + '.json')), h = lies(path.join(ROOT, 'src', 'lang', l + '.json'));
  KEYS.forEach((k) => check('[hilfe-faq] ' + l + ': ' + k + ' vorhanden, Platzhalter wie Deutsch', typeof b[k] === 'string' && b[k].trim() && ph(b[k]) === ph(deB[k]), b[k]));
  ['info.datenschutz', 'info.nutzung', 'pu.schaetzen.dauer'].forEach((k) => check('[info-links] ' + l + ': ' + k, typeof h[k] === 'string' && h[k].trim(), h[k]));
  check('[keine-behoerde] ' + l + ': Begrüßung beginnt mit dem Satz „keine App einer Behörde“ und ist länger als der Satz', typeof h['first.text'] === 'string' && h['first.text'].length > 60 && (l !== 'de' || h['first.text'].indexOf('SoLo ist keine App einer Behörde.') === 0), h['first.text']);
});
const einB = lies(path.join(ROOT, 'src', 'lang', 'einfach', 'bausteine.json'));
KEYS.forEach((k) => check('[hilfe-faq] Einfache Sprache: ' + k, typeof einB[k] === 'string' && einB[k].trim()));
check('[keine-behoerde] Einfache Sprache: Begrüßung', /keine App von einem Amt/.test(lies(path.join(ROOT, 'src', 'lang', 'einfach', 'e.json'))['first.text']));
// [mietstufe-erkl] Mietenstufe im Formular „Alles auf einer Seite“ erklärt (aufklappbar), Hinweis auf die Postleitzahl (Prüfung 03.12.2026)
// [zeit-gleich] Pflegegrad-Einschätzung überall „10 bis 15 Minuten“, auch auf den Kacheln von SoLo Pflege & Rente (vorher dort „10 Minuten“)
LANGS.forEach((l) => {
  check('[mietstufe-erkl] ' + l + ': stufe.plz', typeof lies(path.join(ROOT, 'src', 'lang', l + '.json'))['stufe.plz'] === 'string');
  const ux = lies(path.join(ROOT, 'src', 'lang', 'sen-ux', l + '.json'))['sux.k.schaetzen.t'], ui = lies(path.join(ROOT, 'src', 'lang', 'sen-ui', l + '.json'))['sv.k.schaetzenA.t'];
  check('[zeit-gleich] ' + l + ': Pflege-Kachel 10 bis 15 Minuten', /10\D{1,8}15/.test(ux) && /10\D{1,8}15/.test(ui), [ux, ui]);
  const meta = lies(path.join(ROOT, 'src', 'lang', l + '.json'))['home.hero.meta'], kt = lies(path.join(ROOT, 'src', 'lang', l + '.json'))['home.leistungen.t'];
  check('[zeit-gleich] ' + l + ': Leistungs-Check überall 5 Minuten', /(^|\D)5(\D|$)/.test(meta) && /(^|\D)5(\D|$)/.test(kt) && !/\d/.test(String(meta).replace(/5/, '')), [meta, kt]);
});
// [faq-datennutzung] Frage nur in der Android-App (Issue #275). Wortlaut ohne Zusage, die nicht belegt ist: kein „einmalig“, Menge „etwa 3 bis 4 MB“
// (gemessen 2,9 bis 4,3 MB), Google Play-Dienste als Lader genannt, in jeder Sprache „3“, „4“ und „Google Play“.
check('[faq-datennutzung] Deutsch: Wortlaut', deB['hilfe.faq.datennutzung.a'] === 'In den Android-Einstellungen können bei SoLo unter Datennutzung etwa 3 bis 4 MB stehen. Das sind Schriftdaten, vor allem eine Emoji-Schrift. Die Google Play-Dienste auf deinem Gerät laden sie für die Anzeige. SoLo selbst sendet nichts.', deB['hilfe.faq.datennutzung.a']);
LANGS.concat(['einfach']).forEach((l) => {
  const b = l === 'einfach' ? einB : lies(path.join(ROOT, 'src', 'lang', 'bausteine', l + '.json'));
  const a = String(b['hilfe.faq.datennutzung.a']), f = String(b['hilfe.faq.datennutzung.f']);
  check('[faq-datennutzung] ' + l + ': Android, SoLo, Google Play, 3 bis 4, kein „einmalig“', /Android/.test(f) && /SoLo/.test(f) && /Android/.test(a) && /Google Play/.test(a) && /3\D{1,6}4/.test(a) && /SoLo/.test(a) && !/einmal|once|une seule fois|bir kez|один раз|jeden raz|o singură dată/i.test(a), [f, a]);
});
check('[faq-datennutzung] App: Frage nur auf Android (plattform), nicht in Web und iOS', /\(plattform\(\) === 'android' \? FAQ\.concat\(FAQ_ANDROID\) : FAQ\)\.forEach/.test(fs.readFileSync(path.join(ROOT, 'src', 'app.js'), 'utf8')));
check('[info-links] Deutsch: Links benannt', /Datenschutzerklärung/.test(deH['info.datenschutz']) && /Nutzungsbedingungen/.test(deH['info.nutzung']));

// ---------- DOM ----------
const dist = fs.readFileSync(path.join(ROOT, 'dist', 'sozialleistungslotse.html'), 'utf8');
function starte() {
  const errors = [], mem = {};
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + dist + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      w.addEventListener('error', (e) => errors.push(e.message));
    }
  });
  return { w: dom.window, d: dom.window.document, errors };
}
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 40));
const klick = (w, el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true }));

(async () => {
  const { w, d, errors } = starte();
  await warte(200);
  const sm = d.getElementById('stufeMehr');
  check('[mietstufe-erkl] Formular: Erklärung zum Aufklappen mit Hinweis auf die Postleitzahl', sm && sm.tagName === 'DETAILS' && !sm.open && /Mietenstufe zeigt/.test(sm.textContent) && /Postleitzahl/.test(sm.textContent), sm && sm.textContent);
  // Häufige Fragen
  const faq = () => [...d.querySelectorAll('#hilfeFaq details')];
  check('[hilfe-faq] 8 Fragen, zugeklappt, Frage und Antwort', faq().length === 8 && faq().every((x) => !x.open && x.querySelector('summary').textContent.trim() && x.querySelector('p').textContent.length > 40), faq().length);
  check('[hilfe-faq] „Ist SoLo eine Behörde?“ – Nein', faq().some((x) => /Behörde\?/.test(x.querySelector('summary').textContent) && /^Nein\. SoLo ist keine App einer Behörde/.test(x.querySelector('p').textContent)));
  check('[hilfe-faq] Stufen und Wege aus den App-Texten eingesetzt', /„Wahrscheinlich“ und „Möglich“/.test(d.getElementById('hilfeFaq').textContent) && /Einstellungen → Sicherheit und Daten/.test(d.getElementById('hilfeFaq').textContent) && /„PIN vergessen\?“/.test(d.getElementById('hilfeFaq').textContent));
  const sel = d.getElementById('lang');
  const offen = [];
  for (const l of LANGS) {
    sel.value = l; sel.dispatchEvent(new w.Event('change', { bubbles: true })); await warte(30);
    const txt = d.getElementById('hilfeFaq').textContent + d.getElementById('hilfeFehler').textContent;
    if (/\{\w+\}/.test(txt) || faq().length !== 8) offen.push(l);
  }
  check('[hilfe-faq] Alle Sprachen: 8 Fragen, keine offenen Platzhalter', offen.length === 0, offen);
  sel.value = 'de'; sel.dispatchEvent(new w.Event('change', { bubbles: true })); await warte(30);
  // Fehler melden
  d.getElementById('hilfeFehlerMail').addEventListener('click', (e) => e.preventDefault()); // kein Seitenwechsel im Test
  const mail = () => { klick(w, d.getElementById('hilfeFehlerMail')); return decodeURIComponent(d.getElementById('hilfeFehlerMail').getAttribute('href')); };
  w.eval("document.getElementById('miete') && (document.getElementById('miete').value = '987')");
  let m = mail();
  check('[fehler-melden] Entwurf an die Kontaktadresse, Betreff mit Version, Plattform und Sprache', /^mailto:d\.cabrerizo@gmx\.de\?subject=SoLo: Fehler melden \(\d+\.\d+\.\d+\)/.test(m) && /Plattform: web/.test(m) && /Sprache: de/.test(m), m);
  check('[fehler-melden] Technische Angaben dabei: Seite, Bildschirm, Beratungsmodus (Qualitätstor 12)', /\nSeite: \S/.test(m) && /\nBildschirm: \d+×\d+/.test(m) && /\nBeratungsmodus: (an|aus)/.test(m), m);
  check('[fehler-melden] Keine Angaben aus dem Fragebogen, keine Technik-Zeile ohne Fehler', !/987|Miete|Technik:/.test(m) && d.getElementById('hilfeTechnikZeile').hidden, m);
  w.dispatchEvent(new w.ErrorEvent('error', { message: 'Fehler bei "Max Mustermann" in 90402', filename: 'file:///Users/name/Downloads/solo.html', lineno: 12, colno: 3 }));
  await warte(10);
  check('[fehler-melden] Abgefangener Fehler: Haken angeboten, ohne Haken nicht im Entwurf', !d.getElementById('hilfeTechnikZeile').hidden && /\(1\)/.test(d.getElementById('hilfeTechnikT').textContent) && !/Technik:/.test(mail()));
  d.getElementById('hilfeTechnik').checked = true; d.getElementById('hilfeTechnik').dispatchEvent(new w.Event('change', { bubbles: true }));
  m = mail();
  check('[fehler-melden] Mit Haken: technische Zeile ohne Text in Anführungszeichen, ohne lange Zahlen, nur Dateiname', /Technik:\nFehler bei "…" in # @ solo\.html:12:3/.test(m) && !/Mustermann|90402|Users/.test(m), m);
  // Über die App, Rechtliches
  check('[info-links] Links zur vollständigen Datenschutzerklärung und zu den Nutzungsbedingungen (öffnen außerhalb)', d.getElementById('infoDatenschutz').getAttribute('href') === 'https://dcabrerizo-lab.github.io/Claud/datenschutz.html' && d.getElementById('infoNutzung').getAttribute('href') === 'https://dcabrerizo-lab.github.io/Claud/nutzungsbedingungen.html' && d.getElementById('infoDatenschutz').textContent === deH['info.datenschutz']);
  const liz = d.getElementById('lizenzTexte');
  check('[info-links] Volle Lizenztexte (MIT, Apache 2.0, OFL 1.1) mit Copyright-Hinweisen', liz && /Permission is hereby granted/.test(liz.textContent) && /TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION/.test(liz.textContent) && /SIL OPEN FONT LICENSE Version 1\.1/.test(liz.textContent) && /Kazuhiko Arase/.test(liz.textContent) && /Drifty Co\./.test(liz.textContent) && /The Inter Project Authors/.test(liz.textContent));
  check('[keine-behoerde] Begrüßung zeigt den Satz', /^SoLo ist keine App einer Behörde\./.test(d.querySelector('#firstNotice p').textContent));
  // Pflege: Dauer und Sonderregel
  const PA = w.eval("typeof PflegeAssistent !== 'undefined' ? PflegeAssistent : null"), P = w.eval("typeof Pflege !== 'undefined' ? Pflege : null");
  if (PA && P) {
    const box = d.createElement('div'); d.body.appendChild(box);
    PA.start(box, { antworten: Object.assign(PA.neu(), { alterJahre: '78' }) });
    check('[pflege-dauer] Erste Frage nennt die Dauer (10 bis 15 Minuten, Aufhören jederzeit)', /etwa 10 bis 15 Minuten/.test(box.textContent) && /jederzeit/.test(box.textContent), box.textContent.slice(0, 200));
    const vier = P.KRITERIEN.filter((k) => k.m === 4).map((k) => k.id), stufen = {}; vier.forEach((id) => { stufen[id] = 3; });
    const mit = Object.assign(PA.neu(), { alterJahre: '78', bk: true, vor: { 1: true, 4: true }, stufen });
    const r = P.rechne(PA.eingabe(mit, null)), pgP = P.grad(r.gesamt, false);
    PA.start(box, { antworten: mit, ergebnis: true });
    const t = box.textContent;
    check('[pflege-sonderregel] Pflegegrad 5 mit Erklärung der Sonderregel (§ 15 Abs. 4 SGB XI) direkt unter dem Ergebnis', r.pg === 5 && r.gesamt < 90 && /Wahrscheinlich Pflegegrad 5/.test(t) && box.querySelector('.pa-besonders') && /§ 15 Abs\. 4 SGB XI/.test(box.querySelector('.pa-besonders').textContent), t.slice(0, 400));
    check('[pflege-sonderregel] „Punkte je Bereich“ sagt, welcher Grad nach Punkten allein herauskäme', pgP >= 1 && pgP < 5 && box.querySelector('.pa-punkte-box .pa-besonders-punkte') && box.querySelector('.pa-punkte-box .pa-besonders-punkte').textContent.indexOf('Pflegegrad ' + pgP + '.') > 0, pgP);
    check('[pflege-sonderregel] Erwachsene: Grenze 90 Punkte im Text', /weniger als 90 Punkten/.test(box.querySelector('.pa-besonders') ? box.querySelector('.pa-besonders').textContent : ''));
    // Kinder bis 18 Monate: Pflegegrad 5 auch unter 70 Punkten (§ 15 Abs. 7 Nr. 4 SGB XI; BRi 26.08.2026, 6.6.1). Prüfung 03.12.2026
    const baby = Object.assign(PA.neu(), { alterJahre: '0', alterMonate: '8', bk: true });
    const rb = P.rechne(PA.eingabe(baby, null));
    PA.start(box, { antworten: baby, ergebnis: true });
    const tb = box.querySelector('.pa-besonders') ? box.querySelector('.pa-besonders').textContent : '';
    check('[pflege-sonderregel] Kind bis 18 Monate: Pflegegrad 5, Text nennt 70 statt 90 Punkte', rb.pg === 5 && rb.saeugling && /weniger als 70 Punkten/.test(tb) && !/90/.test(tb) && !/\{punkte\}/.test(tb), tb);
    // Frage nach Armen und Beinen: bei Kindern bis 18 Monate eigener Hinweis (BRi 26.08.2026, KF 4.1.B: „keine Bewegungen der Extremitäten
    // erkennbar“), sonst droht ein falsches „Ja“, weil kein Baby stehen oder gehen kann. Prüfung 03.12.2026
    const bkText = (antw) => { for (let i = 0; i < 12; i++) { PA.start(box, { antworten: Object.assign(PA.neu(), antw, { pos: i }) }); if (/beide Arme und beide Beine/.test(box.textContent)) return box.textContent; } return ''; };
    const bkBaby = bkText({ alterJahre: '0', alterMonate: '8' }), bkErw = bkText({ alterJahre: '78', vor: { 1: true } });
    check('[pflege-sonderregel] Kind bis 18 Monate: Hinweis „keine Bewegungen“, nicht „stehen oder laufen“ als Maßstab', /keine Bewegungen zu erkennen/.test(bkBaby) && /noch nicht stehen oder laufen kann, ist hier nicht gemeint/.test(bkBaby) && !/Querschnittslähmung/.test(bkBaby), bkBaby.slice(0, 300));
    check('[pflege-sonderregel] Erwachsene: Hinweis wie bisher, ohne Baby-Text', /Querschnittslähmung/.test(bkErw) && !/Baby/.test(bkErw), bkErw.slice(0, 300));
    PA.start(box, { antworten: Object.assign(PA.neu(), { alterJahre: '78', bk: true, vor: { 1: true } }), ergebnis: true });
    check('[pflege-sonderregel] Ohne Punkte: „gäbe es keinen Pflegegrad“', /gäbe es keinen Pflegegrad/.test(box.textContent));
    PA.start(box, { antworten: Object.assign(PA.neu(), { alterJahre: '78', bk: false, vor: { 4: true }, stufen }), ergebnis: true });
    check('[pflege-sonderregel] Ohne Sonderregel kein Hinweis', !box.querySelector('.pa-besonders') && !box.querySelector('.pa-besonders-punkte'));
    box.remove();
  } else check('[pflege-sonderregel] Pflege-Einschätzung im Paket', false);
  w.eval("document.getElementById('goPflege').click()"); await warte(50);
  const k = d.getElementById('pu-schaetzen');
  check('[pflege-dauer] Kachel „Pflegegrad selbst einschätzen“ nennt die Dauer', k && /10 bis 15 Minuten/.test(k.textContent), k && k.textContent);
  check('Keine unerwarteten Skriptfehler', errors.filter((e) => !/Max Mustermann/.test(e)).length === 0, errors);
  console.log(fehler ? fehler + ' von ' + n + ' FEHLGESCHLAGEN' : 'Oberfläche Verkaufsreife: alle ' + n + ' Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})();
