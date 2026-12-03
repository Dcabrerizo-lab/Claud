// „Brief prüfen“ in der App-Sprache (Erweiterungen-Plan Punkt 7; src/lang/erweiterungen/*.json, erweiterungen/sprache.js)
// 1. Jeder sichtbare feste deutsche Text des Prüfpakets (vorschau.html, vorschau.js; ohne brief-lesen.js und ohne Schreiben an Ämter)
//    und die Knöpfe/Hinweise zum Abgeben der Schreiben (src/app.js) hat einen Schlüssel ppx.* in de.json; keine Altlasten.
// 2. Alle 12 Sprachen: jeder Schlüssel vorhanden, nicht leer, Platzhalter wie im Deutschen; Arabisch, Persisch, Dari, Paschtu mit
//    lateinischen Ziffern. (Zahlen und Paragrafen prüft test/test-sprachen-zahlen.js, Amtsbegriffe test/test.js.)
// 3. In der App: andere Sprache → Formular und Ergebnis übersetzt, Widerspruch bleibt deutsch und förmlich, übersetzte Teile nicht als
//    Deutsch ausgezeichnet; zurück auf Deutsch → deutscher Text.
// 4. Texte der Rechen-Module (ppm.*; Pflegegutachten-Formular, Befunde der Nebenkosten-Prüfung in Privat- und Profi-Fassung, Begründungen der
//    Profiansicht): deutscher Text nur im Modul (TEXTE), Vergleichsfassung src/lang/erw-module/de.json gleich; alle 12 Sprachen vollständig,
//    Platzhalter und Zahlen gleich; in der App übersetzt (amtliche Namen der Kriterien bleiben deutsch).
// 5. Sie-Ebene (SoLo Pflege & Rente): src/lang/sie/erw/<Sprache>.json für tr, ru, uk, pl, ro, fr; in VARIANTE=pflege kein ppx/ppm-Text mit Du;
//    in der App: deutscher Text in Sie-Form (BRIEF_SIE) wird erkannt und in der Sie-Form der Sprache gezeigt.
// Hinweis: keine muttersprachliche Prüfung der Übersetzungen (maschinell erstellt, Stichproben rückübersetzt).
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const { alle, norm } = require('./brief-einfach-texte.js');
const ROOT = path.join(__dirname, '..');
const DIR = path.join(ROOT, 'src', 'lang', 'erweiterungen');
const lies = (l) => JSON.parse(fs.readFileSync(path.join(DIR, l + '.json'), 'utf8'));
const SPRACHEN = ['en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'];
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 400) : ''); } };

// 1. Abdeckung
const DE = lies('de');
const a = alle(), bl = new Set(a.briefLesen);
const roem = (s) => /^[IVX]+$/.test(s); // Mietenstufen I–VII: bleiben
// Knöpfe zum Abgeben der Schreiben (src/app.js, schreibenKnopf): erscheinen unter „Brief prüfen“. Der Hinweis „So geht es weiter“
// hat seit 03.12.2026 eigene Schlüssel (bp.abgeben.*, data-t, übersetzt die App selbst).
const app = fs.readFileSync(path.join(ROOT, 'src', 'app.js'), 'utf8');
const appTexte = [...new Set([...app.slice(app.indexOf('function schreibenKnopf'), app.indexOf('function schreibenKnoepfe')).matchAll(/knopf\('([^']+)'/g)].map((m) => m[1]))];
// Einzelwörter in Kleinschrift hält brief-einfach-texte.js für Kennungen; diese sind sichtbarer Text in vorschau.html
const EINZEL = ['schwanger', 'alleinstehend', 'brutto', 'bis', 'nein'];
const vhtml = fs.readFileSync(path.join(ROOT, 'erweiterungen', 'vorschau.html'), 'utf8');
ok('Einzelwörter stehen noch in vorschau.html', EINZEL.every((x) => vhtml.includes('>' + x + '<')), EINZEL.filter((x) => !vhtml.includes('>' + x + '<')));
const texte = [...new Set(a.statisch.concat(a.skript).filter((t) => !bl.has(t) && !roem(t)).concat(appTexte.filter((x) => !/^[a-z]+\.[a-z.]+$/.test(x)), EINZEL))];
// Zusätzlich übersetzt: sichtbare Texte aus den Rechen-Modulen (Namen der Posten, Hinweise, „Nicht geprüft“ in bescheid-*.js).
// Sie gelten als vorhanden, wenn sie wörtlich (Platzhalter = beliebiger Wert) in erweiterungen/*.js stehen.
const QUELLEN = fs.readdirSync(path.join(ROOT, 'erweiterungen')).filter((x) => x.endsWith('.js')).map((x) => fs.readFileSync(path.join(ROOT, 'erweiterungen', x), 'utf8')).join('\n');
const imCode = (v) => v.split(/\{\w+\}/).every((teil) => QUELLEN.includes(teil));
const werte = new Set(Object.values(DE).map(norm));
const fehlt = texte.filter((t) => !werte.has(norm(t)));
ok('Jeder sichtbare Text hat einen Schlüssel in src/lang/erweiterungen/de.json', fehlt.length === 0, fehlt.slice(0, 15));
const tset = new Set(texte.map(norm));
const alt = Object.entries(DE).filter(([, v]) => !tset.has(norm(v)) && !imCode(v)).map(([k]) => k);
ok('Keine Schlüssel für Texte, die es nicht mehr gibt', alt.length === 0, alt.slice(0, 15));
ok('Schlüssel nur im Namensraum ppx.', Object.keys(DE).every((k) => /^ppx\.\d{3}$/.test(k)));
// Seit 03.12.2026 (start-gruen) tragen die Knöpfe eigene Schlüssel (f.pdf, f.print, f.share, data-t); ppx.470/472 entfallen
ok('Knopf-Texte aus src/app.js: nur noch Schlüssel, keine festen deutschen Texte', appTexte.every((x) => /^[a-z]+\.[a-z.]+$/.test(x)), appTexte);

// 2. Sprachen
const ph = (s) => (String(s).match(/\{\w+\}/g) || []).sort().join();
for (const l of SPRACHEN) {
  const L = lies(l);
  const ohne = Object.keys(DE).filter((k) => typeof L[k] !== 'string' || !L[k].trim());
  ok(l + ': alle ' + Object.keys(DE).length + ' Texte vorhanden', ohne.length === 0, ohne.slice(0, 10));
  ok(l + ': keine überzähligen Schlüssel', Object.keys(L).every((k) => k in DE), Object.keys(L).filter((k) => !(k in DE)));
  const p = Object.keys(DE).filter((k) => L[k] && ph(L[k]) !== ph(DE[k]));
  ok(l + ': Platzhalter wie im Deutschen', p.length === 0, p.map((k) => k + ' ' + L[k]).slice(0, 5));
  if (['ar', 'fa', 'fa-AF', 'ps'].includes(l)) { const z = Object.keys(L).filter((k) => /[٠-٩۰-۹]/.test(L[k])); ok(l + ': lateinische Ziffern', z.length === 0, z); }
  const gleich = Object.keys(DE).filter((k) => L[k] === DE[k] && DE[k].split(' ').length >= 3);
  ok(l + ': längere Texte wirklich übersetzt', gleich.length <= 2, gleich);
}

// 4. Texte der Rechen-Module (ppm.*)
const { zahlen, platzhalter } = require('./hilf-zahlen.js');
const MDIR = path.join(ROOT, 'src', 'lang', 'erw-module');
const liesM = (l) => JSON.parse(fs.readFileSync(path.join(MDIR, l + '.json'), 'utf8'));
const MODULE = ['pflege', 'nebenkosten', 'bescheid-sgb2', 'bescheid-gsa', 'bescheid-wg', 'bescheid-kiz'].map((m) => require('../erweiterungen/' + m + '.js'));
const MDE = Object.assign({}, ...MODULE.map((m) => m.TEXTE));
const MREF = liesM('de');
ok('ppm: Vergleichsfassung src/lang/erw-module/de.json gleich den Modul-Texten', JSON.stringify(MREF) === JSON.stringify(MDE), Object.keys(MDE).filter((k) => MREF[k] !== MDE[k]).slice(0, 5));
ok('ppm: Pflegegutachten mit 64 Alltagserklärungen der Kriterien und 15 Kurzformen der Stufen', Object.keys(MDE).filter((k) => /^ppm\.pk\.k\./.test(k)).length === 64 && Object.keys(MDE).filter((k) => /^ppm\.pk\.s\.\w+\.kurz\./.test(k)).length === 15);
ok('ppm: Nebenkosten mit Privat- (neutral) und Profi-Fassung je Befund', ['zeitraum', 'frist', 'heiz0', 'heiz', 'co2', 'co2fehlt'].every((b) => MDE['ppm.nk.' + b] && MDE['ppm.nk.' + b + '.neutral']));
ok('ppm: Schlüssel nur im Namensraum ppm.', Object.keys(MDE).every((k) => /^ppm\.[a-z0-9]+\./.test(k)));
ok('ppm: deutsche Texte nicht im beim Start geladenen Wörterbuch (keine ppm.* in src/lang/erweiterungen/de.json)', !Object.keys(DE).some((k) => k.startsWith('ppm.')));
for (const l of SPRACHEN) {
  const L = liesM(l);
  ok(l + ': alle ' + Object.keys(MDE).length + ' Modul-Texte vorhanden', Object.keys(MDE).every((k) => typeof L[k] === 'string' && L[k].trim()), Object.keys(MDE).filter((k) => !L[k]).slice(0, 5));
  ok(l + ': keine überzähligen Modul-Schlüssel', Object.keys(L).every((k) => k in MDE), Object.keys(L).filter((k) => !(k in MDE)));
  const p = Object.keys(MDE).filter((k) => L[k] && platzhalter(L[k]) !== platzhalter(MDE[k]));
  ok(l + ': Modul-Texte mit gleichen Platzhaltern', p.length === 0, p.slice(0, 5));
  const z = Object.keys(MDE).filter((k) => L[k] && zahlen(L[k]) !== zahlen(MDE[k]));
  ok(l + ': Modul-Texte mit gleichen Zahlen und Paragrafen', z.length === 0, z.map((k) => k + ' ' + L[k]).slice(0, 3));
  if (['ar', 'fa', 'fa-AF', 'ps'].includes(l)) ok(l + ': Modul-Texte mit lateinischen Ziffern', !Object.values(L).some((t) => /[٠-٩۰-۹]/.test(t)));
  const gleich = Object.keys(MDE).filter((k) => L[k] === MDE[k] && MDE[k].split(' ').length >= 3);
  ok(l + ': längere Modul-Texte wirklich übersetzt', gleich.length <= 2, gleich);
}

// 5. Sie-Ebene der übersetzten Texte (SoLo Pflege & Rente)
const build = require('../scripts/build.js');
const { DU, IMP, kurz } = require('./sie-du-formen.js');
const SIE_SPRACHEN = ['tr', 'ru', 'uk', 'pl', 'ro', 'fr'];
for (const l of SIE_SPRACHEN) {
  const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'lang', 'sie', 'erw', l + '.json'), 'utf8'));
  const basis = Object.assign({}, lies(l), liesM(l));
  const schlecht = Object.keys(S).filter((k) => typeof basis[k] !== 'string' || platzhalter(S[k]) !== platzhalter(basis[k]) || zahlen(S[k]) !== zahlen(basis[k]) || S[k] === basis[k]);
  ok(l + ': Sie-Fassungen (src/lang/sie/erw) mit Grundtext, gleichen Platzhaltern und Zahlen, anders als die Du-Fassung', schlecht.length === 0, schlecht.slice(0, 5));
}
{
  const src = build.i18nSource(build.variante('pflege'));
  const IP = new Function('module', src + ';return I18N;')({});
  for (const l of SIE_SPRACHEN) {
    const du = Object.keys(IP[l]).filter((k) => /^pp[xm]\./.test(k)).filter((k) => IP[l][k].match(DU[l]) || (IMP[l] && !kurz(IP[l][k]) && IP[l][k].match(IMP[l])));
    ok(l + ': VARIANTE=pflege: kein Prüfpaket-Text (ppx, ppm) mit Du-Anrede', du.length === 0, du.map((k) => k + ' ' + IP[l][k]).slice(0, 4));
  }
  const IS = new Function('module', build.i18nSource(build.variante('solo')) + ';return I18N;')({});
  ok('SoLo (ohne Sie-Ebene) behält die Du-Fassung der übersetzten Texte', IS.fr['ppx.009'] === lies('fr')['ppx.009'] && IP.fr['ppx.009'] !== IS.fr['ppx.009']);
}

// 3. In der App (gebaute Datei)
const html = fs.readFileSync(path.join(ROOT, 'dist', 'sozialleistungslotse.html'), 'utf8');
const errors = [], mem = { 'lotse.ack': '1' };
const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
  runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
  beforeParse(w) {
    w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
    Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
    Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
    w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
  }
});
const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
const klick = (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
const I18N = require('../dist/i18n.js');
setTimeout(async () => {
  ok('Keine Skriptfehler beim Laden', errors.length === 0, errors);
  ok('Wörterbuch in der App (I18N, alle Sprachen)', SPRACHEN.every((l) => I18N[l]['ppx.038'] === lies(l)['ppx.038']));
  klick($('goBriefe')); klick($('brief-jc')); if ($('elSelbst')) klick($('elSelbst'));
  klick($('bs-beispiel')); await warte(30);
  for (const l of ['en', 'ar', 'uk']) {
    const L = lies(l);
    w.__solo.lang(l); await warte(80);
    klick($('bs-beispiel')); await warte(80);
    const t = $('p-bescheid').textContent;
    ok(l + ': Formular übersetzt (Feldname, Hilfe „Wo steht das?“)', t.includes(L['ppx.059']) && t.includes(L['ppx.428']) && !t.includes(DE['ppx.059']), t.slice(0, 300));
    const aria = [...d.querySelectorAll('#p-bescheid [aria-label]')].map((x) => x.getAttribute('aria-label'));
    const re = (s) => new RegExp('^' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\{1\\\}/, '\\d+') + '$');
    ok(l + ': „Person {1}: Alter“ mit Wert übersetzt (aria-label)', aria.some((x) => re(L['ppx.297']).test(x)), aria.slice(0, 4));
    ok(l + ': „Person {1}: Lohn brutto“: eingesetzter Text übersetzt', aria.some((x) => x.includes(L['ppx.048'])) && !aria.some((x) => x.includes(DE['ppx.048'])), aria.slice(0, 4));
    const lab = [...d.querySelectorAll('#p-bescheid label')].find((x) => x.textContent.includes(L['ppx.059']));
    ok(l + ': übersetzter Text nicht als Deutsch ausgezeichnet', !!lab && !lab.closest('[data-nur-de]'));
    const erg = $('bs-erg').textContent;
    ok(l + ': Ergebnis übersetzt (Name des Postens, „Nicht geprüft“)', erg.includes(L['ppx.483']) && erg.includes(L['ppx.495'].slice(0, 30)) && !erg.includes(DE['ppx.495'].slice(0, 30)), erg.slice(0, 300));
    klick($('bs-wid-mach')); await warte(30);
    ok(l + ': Widerspruch bleibt deutsch und förmlich', /Sehr geehrte Damen und Herren/.test($('bs-wid-text').value));
  }
  // 4. Modul-Texte in der App (Englisch): Pflegegutachten-Formular, Nebenkosten (Privatansicht), Begründungen über die Schnittstelle
  {
    const M = liesM('en');
    w.__solo.lang('en'); await warte(80);
    const kachel = (art) => { klick($('goBriefe')); if ($('checkBox') && !$('checkBox').hidden) klick($('briefZurueck')); if ($('briefKacheln') && $('briefKacheln').hidden && $('briefZurueck')) klick($('briefZurueck')); klick($('brief-' + art)); if ($('elSelbst')) klick($('elSelbst')); };
    kachel('pk'); await warte(30); klick($('pf-beispiel')); await warte(80);
    const pf = $('p-pflege').textContent;
    ok('en: Pflegegutachten: Alltagserklärung übersetzt, amtlicher Name bleibt deutsch', pf.includes(M['ppm.pk.k.1.1']) && pf.includes('Positionswechsel im Bett') && !pf.includes(MDE['ppm.pk.k.1.1']), pf.slice(0, 300));
    const opt = [...d.querySelectorAll('#p-pflege option')].map((x) => x.textContent);
    ok('en: Pflegegutachten: Stufe „amtlich (Kurzform)“ mit übersetzter Kurzform', opt.includes('selbständig (' + M['ppm.pk.s.sel.kurz.0'] + ')'), opt.slice(0, 6));
    ok('en: Pflegegutachten: Bereich und Ergebnis-Sätze übersetzt', pf.includes(M['ppm.pk.m.4.kurz']) && !pf.includes(MDE['ppm.pk.so.1']), pf.slice(0, 200));
    kachel('vm'); await warte(30); klick($('nk-beispiel')); await warte(80);
    const nk = $('nk-erg').textContent;
    ok('en: Nebenkosten (Privatansicht): neutrale Fassung übersetzt, ohne Bewertung', nk.includes(M['ppm.nk.nicht.neutral'].split('{2}): ')[1]) && !nk.includes('SoLo findet diese Bezeichnung') && !/landlord bears|must be recalculated/.test(nk), nk.slice(0, 400));
    const PS = w.PruefpaketSprache;
    const g = w.BescheidSGB2 ? null : null; void g;
    const grund = MDE['ppm.sgb2.mehrAE.n'].replace('{1}', '2').replace('{2}', '202,68 €').replace('{3}', '67,56 €');
    ok('en: Begründung der Profiansicht übersetzt (Werte bleiben)', PS.text(grund) === M['ppm.sgb2.mehrAE.n'].replace('{1}', '2').replace('{2}', '202,68 €').replace('{3}', '67,56 €'), PS.text(grund));
    const nkText = MDE['ppm.nk.posten'].replace('{1}', 'Verwaltungskosten').replace('{2}', '180,00 €').replace('{3}', MDE['ppm.nk.nicht.0']);
    ok('en: Befund der Profi-Fassung mit eingesetztem Grund übersetzt', PS.text(nkText).includes(M['ppm.nk.nicht.0']), PS.text(nkText));
    const liste = MDE['ppm.gsa.einkommen.abzug'].replace('{1}', '653,50 €').replace('{2}', [MDE['ppm.gsa.frei.grundrente'], MDE['ppm.gsa.frei.vorsorge']].join(', ')).replace('{3}', '396,50 €').replace('{4}', '1.050,00 €');
    ok('en: eingesetzte Liste (Freibeträge) übersetzt', PS.text(liste).includes(M['ppm.gsa.frei.vorsorge']) && PS.text(liste).includes(M['ppm.gsa.frei.grundrente']), PS.text(liste));
    kachel('jc'); await warte(30);
  }
  w.__solo.lang('de'); await warte(80);
  const t = $('p-bescheid').textContent;
  ok('Zurück auf Deutsch: deutscher Text', t.includes(DE['ppx.059']) && !t.includes(lies('uk')['ppx.059']), t.slice(0, 200));
  ok('Keine Skriptfehler', errors.length === 0, errors);
  // 5. SoLo Pflege & Rente: Sie-Form auf Deutsch (BRIEF_SIE) und in der Sprache (src/lang/sie/erw)
  {
    const ph2 = build.render({ variante: 'pflege' }).html, m2 = { 'lotse.ack': '1' }, e2 = [];
    const dom2 = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + ph2 + '</body></html>', {
      runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
      beforeParse(w2) {
        w2.__SOLO_TEST__ = true; w2.HTMLElement.prototype.scrollIntoView = function () {}; w2.scrollTo = function () {};
        Object.defineProperty(w2, 'localStorage', { value: { getItem: (k) => (k in m2 ? m2[k] : null), setItem: (k, v) => { m2[k] = String(v); }, removeItem: (k) => { delete m2[k]; } }, configurable: true });
        Object.defineProperty(w2.navigator, 'languages', { value: ['de-DE'], configurable: true });
        w2.addEventListener('error', (e) => e2.push(String(e.error || e.message)));
      }
    });
    const w2 = dom2.window, d2 = w2.document, $2 = (id) => d2.getElementById(id), k2 = (el) => el && el.dispatchEvent(new w2.MouseEvent('click', { bubbles: true }));
    await warte(300);
    k2($2('goBriefe')); k2($2('brief-pk')); if ($2('elSelbst')) k2($2('elSelbst')); await warte(30); k2($2('pf-beispiel')); await warte(80);
    const SF = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'lang', 'sie', 'erw', 'fr.json'), 'utf8'));
    ok('Pflege & Rente, Deutsch: Formular in Sie-Form', /Das steht in Ihrem Gutachten/.test($2('p-pflege').textContent), $2('p-pflege').textContent.slice(0, 200));
    w2.__solo.lang('fr'); await warte(120);
    const tf = $2('p-pflege').textContent;
    ok('Pflege & Rente, Französisch: Sie-Text erkannt und in der Sie-Form der Sprache (vous)', tf.includes(SF['ppx.009']) && !tf.includes(lies('fr')['ppx.009']) && !/Das steht in Ihrem Gutachten/.test(tf), tf.slice(0, 300));
    const du = [];
    const tw = d2.createTreeWalker($2('p-pflege'), 4);
    for (let x = tw.nextNode(); x; x = tw.nextNode()) { const s = x.nodeValue.replace(/\s+/g, ' ').trim(); if (s && !x.parentElement.closest('textarea, [hidden]') && (s.match(DU.fr) || (IMP.fr && !kurz(s) && s.match(IMP.fr)))) du.push(s); }
    ok('Pflege & Rente, Französisch: Pflegegutachten ohne Du-Anrede', du.length === 0, du.slice(0, 4));
    w2.__solo.lang('de'); await warte(120);
    ok('Pflege & Rente: zurück auf Deutsch in Sie-Form', /Das steht in Ihrem Gutachten/.test($2('p-pflege').textContent));
    ok('Pflege & Rente: keine Skriptfehler', e2.length === 0, e2);
  }
  console.log(f ? `[erw-sprachen] ${f} von ${n} Prüfungen fehlgeschlagen` : `[erw-sprachen] Brief prüfen in der App-Sprache: alle ${n} Prüfungen bestanden`);
  process.exit(f ? 1 : 0);
}, 300);
