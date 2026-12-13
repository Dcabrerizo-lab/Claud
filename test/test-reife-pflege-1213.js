// Vertriebsreife-Prüfung SoLo Pflege & Rente 13.12.2026 (Persona Seniorin 72 und Tochter 48): dauerhafte Tests der Funde 1 bis 4.
// (Fund 5, Seite „Das gibt es bei Pflegegrad X“ zu lang: test/test-pflege-start.js, Marke [reife-pu-kurz]; Briefkacheln hier unter [reife-kachel].)
// 1. [reife-vollmacht] Widerspruch/Höherstufung durch Angehörige: Auswahl „Wer schreibt?“, Feld „Gepflegte Person (Name, Geburtsdatum)“;
//    bei Vertretung nennt der Brief die versicherte Person, „im Namen von …“, Anlage Vollmacht bzw. Betreuerausweis
//    (§ 13 Abs. 1 SGB X, gesetze-im-internet.de/sgb_10/__13.html, Abruf 13.12.2026), Hinweis „Kopie … beilegen“. SoLo (Du) und Pflege (Sie).
// 2. [reife-privat] Privat Versicherte auch ohne Scan: Auswahl „gesetzlich oder privat“; privat wie beim erkannten Brief (Hinweis PV_TEXT,
//    kein Widerspruch an eine Pflegekasse). Seite „Pflegegrad beantragen“, Schritt 5: Satz zu Versicherungsunternehmen und Medicproof
//    (§ 23 Abs. 6 Nr. 1 SGB XI, Abruf 13.12.2026).
// 3. [reife-rundfunk] Rundfunkbeitrag „möglich“: eigene Zeile h.rfMoeglich (befreiende Leistung, Wohngeld allein befreit nicht; § 4 Abs. 1
//    RBeitrStV, gesetze-bayern.de Dokument RBeitrStV-4), nie mehr h.butMoeglich; Bildung und Teilhabe behält h.butMoeglich.
// 4. [reife-hinweis] Erststart-Hinweis: auf Unterseiten nach dem ersten Wechsel nur eine Zeile (first.kurz), auf der Startseite ganz.
// Aufruf: node test/test-reife-pflege-1213.js
'use strict';
const { JSDOM } = require('jsdom');
const path = require('path');
const fs = require('fs');
const ROOT = path.join(__dirname, '..');
const build = require(path.join(ROOT, 'scripts', 'build.js'));
const Rules = require(path.join(ROOT, 'src', 'rules.js'));
const W = require(path.join(ROOT, 'erweiterungen', 'widerspruch.js'));
const S = require(path.join(ROOT, 'tools', 'sie-schluessel.js'));

let fails = 0, n = 0;
const check = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : JSON.stringify(x).slice(0, 600)); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));
const LANGS = ['de', 'en', 'tr', 'ar', 'ru', 'uk', 'pl', 'ro', 'fr', 'fa-AF', 'fa', 'ps', 'so'];
const json = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

// ---------- 1. Widerspruch-Bausteine (ohne Oberfläche) ----------
{
  const basis = { art: 'pflege', absender: { name: 'Petra Muster', strasse: 'Weg 1', ort: '90542 Eckental' }, stelle: { name: 'AOK Pflegekasse' }, bescheidDatum: '2026-12-01', heute: '2026-12-13', punkte: [], fristwahrend: true };
  const selbst = W.text(basis), fuer = W.text({ ...basis, vertreten: { person: 'Erika Muster, geb. 01.02.1950' } });
  check('[reife-vollmacht] Selbst geschrieben: keine Vollmacht im Brief', !/Vollmacht|Versicherte Person/.test(selbst), selbst);
  check('[reife-vollmacht] Für die gepflegte Person: „im Namen von …“, versicherte Person, Anlage, Unterschrift „für …“',
    /hiermit lege ich im Namen von Erika Muster, geb\. 01\.02\.1950 Widerspruch/.test(fuer) && /^Versicherte Person: Erika Muster, geb\. 01\.02\.1950$/m.test(fuer) &&
    /^Anlage: Kopie der Vollmacht bzw\. des Betreuerausweises \(Bestellungsurkunde\)$/m.test(fuer) && /Petra Muster\nfür Erika Muster/.test(fuer), fuer);
  const leer = W.text({ ...basis, vertreten: { person: '' } });
  check('[reife-vollmacht] Ohne Namen der gepflegten Person: Lücke zum Ausfüllen, kein erfundener Name', /im Namen von \[Name und Geburtsdatum der gepflegten Person\]/.test(leer), leer);
  const ue = W.text({ ...basis, ueberpruefung: true, vertreten: { person: 'Erika Muster' } });
  check('[reife-vollmacht] Überprüfungsantrag ebenfalls im Namen der Person', /ich beantrage im Namen von Erika Muster, den Bescheid/.test(ue), ue);
  const h1 = W.hoeherstufung({ absender: basis.absender, stelle: basis.stelle, heute: basis.heute, nurAntrag: true, vertreten: { person: 'Erika Muster' } });
  const h2 = W.hoeherstufung({ absender: basis.absender, stelle: basis.stelle, heute: basis.heute, pgJetzt: 2, punkte: ['x'], vertreten: { person: 'Erika Muster' } });
  check('[reife-vollmacht] Höherstufung (reiner Antrag und mit Begründung) im Namen der Person, mit Anlage',
    /ich beantrage im Namen von Erika Muster die Höherstufung/.test(h1) && /Ich beantrage deshalb im Namen von Erika Muster die erneute Begutachtung/.test(h2) &&
    [h1, h2].every((t) => /Anlage: Kopie der Vollmacht/.test(t) && /Versicherte Person: Erika Muster/.test(t)), [h1, h2]);
}

// ---------- 3. Rundfunkbeitrag ----------
{
  const basis = { adults: 1, kids: 0, young: 0, gebJahr: 1950, heute: 2026.95, bezug: {}, bundesland: 'BY', mietstufe: '3', heizkosten: 80, vermoegen: 0 };
  let rf = 0, falsch = [], wgOhneBefreiung = 0;
  for (const netto of [0, 300, 600, 800, 950, 1100, 1300, 1600, 2000]) for (const miete of [300, 500, 700, 900]) for (const extra of [{}, { aufenthalt: 'asyl' }, { adults: 2 }, { gebJahr: 1990 }]) {
    const o = { ...basis, ...extra, einkommen: netto ? [{ art: 'rente', b: Math.round(netto * 1.12), n: netto }] : [], miete };
    const m = {}; Rules.evaluate(o).results.forEach((x) => { m[x.id] = x; });
    const r = m.rundfunk; if (!r) continue;
    if (r.hl === 'butMoeglich') falsch.push([netto, miete, extra, r.tx]);
    if (r.hl === 'rfMoeglich') rf++;
    if (m.wohngeld && (m.wohngeld.level === 'ja' || m.wohngeld.level === 'vielleicht') && r.hl === 'vorausFehlt') wgOhneBefreiung++;
  }
  check('[reife-rundfunk] Rundfunk-Karte nutzt nie mehr „wenn eine andere Leistung bewilligt wird“ (h.butMoeglich)', falsch.length === 0, falsch.slice(0, 3));
  check('[reife-rundfunk] Rundfunk „möglich“ kommt vor und nutzt h.rfMoeglich', rf > 0, rf);
  check('[reife-rundfunk] Wohngeld allein: Rundfunk bleibt „unwahrscheinlich“ (Fälle gefunden)', wgOhneBefreiung > 0, wgOhneBefreiung);
  const fehlt = LANGS.filter((l) => { const t = json('src/lang/' + l + '.json')['h.rfMoeglich']; return !t || !/Grundsicherung/.test(t) || !/Wohngeld/.test(t); });
  check('[reife-rundfunk] h.rfMoeglich in allen 13 Sprachen, nennt Grundsicherung und Wohngeld', fehlt.length === 0, fehlt);
  check('[reife-rundfunk] Deutsch: „Wohngeld allein befreit nicht“; Einfache Sprache ohne Anrede (gilt so auch für die Sie-Form)', /Wohngeld allein befreit nicht/.test(json('src/lang/de.json')['h.rfMoeglich']) &&
    /Wohngeld allein befreit nicht/.test(json('src/lang/einfach/f.json')['h.rfMoeglich']) && !S.hatDu(json('src/lang/einfach/f.json')['h.rfMoeglich']) && !('h.rfMoeglich' in json('src/lang/sie/einfach.json')));
  // Bildung und Teilhabe: Wohngeld zählt dort (§ 28 SGB II, § 6b BKGG) → h.butMoeglich bleibt
  const src = fs.readFileSync(path.join(ROOT, 'src', 'rules.js'), 'utf8');
  check('[reife-rundfunk] Bildung und Teilhabe behält h.butMoeglich', /'butMoeglich', \[\['but\.moeglich'\]/.test(src));
}

// ---------- 2b. Pflegegrad beantragen, Schritt 5 (src/senioren.js) ----------
{
  const de = json('src/lang/senioren/de.json');
  const dom = new JSDOM('<!doctype html><body><div id="b"></div></body>', { runScripts: 'outside-only' });
  dom.window.I18N = { de };
  dom.window.eval(fs.readFileSync(path.join(ROOT, 'src/rules.js'), 'utf8') + '\nwindow.Rules = Rules;');
  dom.window.eval(fs.readFileSync(path.join(ROOT, 'src/senioren.js'), 'utf8'));
  const box = dom.window.document.getElementById('b');
  dom.window.SENIOREN.render('sen-antrag', box);
  const s5 = box.querySelectorAll('.sen-schritte > li')[4], p = s5 && s5.querySelector('.sen-privat');
  check('[reife-privat] Pflegegrad beantragen, Schritt 5: Satz für Privatversicherte (Versicherungsunternehmen, Medicproof, kein Widerspruch mit Frist, Sozialgericht)',
    !!p && /Versicherungsunternehmen/.test(p.textContent) && /Medicproof/.test(p.textContent) && /Sozialgericht/.test(p.textContent) && !S.hatDu(p.textContent), p && p.textContent);
  const fehlt = ['ar', 'en', 'fa', 'fa-AF', 'fr', 'pl', 'ro', 'ru', 'tr', 'uk'].filter((l) => !/Medicproof/.test(json('src/lang/senioren/' + l + '.json')['sen.antrag.s6.privat'] || ''));
  check('[reife-privat] Satz in allen Sprachen der Pflege-App und in Einfacher Sprache', fehlt.length === 0 && /Medicproof/.test(json('src/lang/einfach/senioren.json')['sen.antrag.s6.privat']), fehlt);
}

// ---------- Oberfläche: SoLo (Du) und SoLo Pflege & Rente (Sie) ----------
const lade = (opt) => {
  const store = {}, errors = [];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + build.render(opt).html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.org/',
    beforeParse(w) {
      w.__SOLO_TEST__ = true;
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
    }
  });
  return { w: dom.window, d: dom.window.document, $: (id) => dom.window.document.getElementById(id), store, errors };
};
const aendern = (a, id) => { a.$(id).checked = true; a.$(id).dispatchEvent(new a.w.Event('change', { bubbles: true })); };
const anzeige = (a, el) => { for (let e = el; e && e.nodeType === 1; e = e.parentElement) { if (e.hidden || a.w.getComputedStyle(e).display === 'none') return false; } return true; };

(async () => {
  for (const [name, opt, sie] of [['SoLo', {}, false], ['SoLo Start', { umfang: 'start' }, false], ['SoLo Pflege & Rente', { variante: 'pflege' }, true]]) {
    const a = lade(opt), T = (x) => x + ' (' + name + ')';
    await warte(60);
    check(T('keine Skriptfehler beim Laden'), a.errors.length === 0, a.errors);
    // 4. Erststart-Hinweis
    const fn = a.$('firstNotice');
    check(T('[reife-hinweis] Startseite: ganzer Hinweis sichtbar'), !!fn && !fn.hidden && !fn.classList.contains('first-kurz') && anzeige(a, fn.querySelector('.first-lang')) && !anzeige(a, fn.querySelector('.first-k')));
    a.$('goBriefe').click(); await warte(20);
    check(T('[reife-hinweis] Nach dem Wechsel auf eine Unterseite: nur eine Zeile mit „Verstanden“'), !fn.hidden && fn.classList.contains('first-kurz') && !anzeige(a, fn.querySelector('.first-lang')) && anzeige(a, fn.querySelector('.first-k')) && anzeige(a, a.$('firstOk')) &&
      /Rechtsberatung/.test(fn.querySelector('.first-k').textContent) && fn.querySelector('.first-k').textContent.split(/\s+/).length <= 14, fn.querySelector('.first-k').textContent);
    check(T('[reife-hinweis] Kurzzeile ohne Du/Sie-Anrede'), !S.hatDu(fn.querySelector('.first-k').textContent));
    a.w.__solo && a.d.querySelector('#appnav [data-ansicht="start"]') && a.d.querySelector('#appnav [data-ansicht="start"]').click(); await warte(40);
    if (a.d.querySelector('.app').dataset.ansicht === 'start') check(T('[reife-hinweis] Zurück auf der Startseite: wieder ganz'), !fn.classList.contains('first-kurz'));
    // 5. Briefkacheln der Pflege-App: kurze Unterzeile, Erklärung auf der Folgeseite
    if (sie) {
      a.$('goBriefe').click(); await warte(20);
      const rv = a.$('brief-rv'), va = a.$('brief-va');
      check(T('[reife-kachel] Kacheln Rentenversicherung und Versorgungsamt: kurze Unterzeile, kein „ZBFS“'), !!rv && !!va && !/ZBFS|nicht mehr voll arbeiten/.test(rv.textContent + va.textContent) && va.textContent.split(/\s+/).length <= 12, [rv && rv.textContent, va && va.textContent]);
      va.click(); await warte(20);
      const e = a.$('briefArtErkl');
      check(T('[reife-kachel] Folgeseite Versorgungsamt erklärt Grad der Behinderung und ZBFS'), !!e && anzeige(a, e) && /ZBFS/.test(e.textContent) && /Grad der Behinderung/.test(e.textContent), e && e.textContent);
      a.$('goBriefe').click(); await warte(20);
    }
    // 1. und 2. Widerspruch Pflege
    a.$('goBriefe').click(); await warte(10); a.$('brief-pk').click(); await warte(10); if (a.$('elSelbst')) a.$('elSelbst').click(); await warte(20);
    check(T('[reife-vollmacht] Feld „Gepflegte Person“ erst bei „für die gepflegte Person“'), a.$('pf-gepflegt-box').hidden && !!a.$('pf-wer-s').checked);
    a.$('pf-name').value = 'Petra Muster'; a.$('pf-datum').value = new Date(Date.now() - 5 * 864e5).toISOString().slice(0, 10);
    aendern(a, 'pf-art-w');
    a.$('pf-wid-mach').click(); await warte(20);
    check(T('[reife-vollmacht] Selbst: Brief ohne Vollmacht'), /hiermit lege ich Widerspruch/.test(a.$('pf-wid-text').value) && !/Vollmacht/.test(a.$('pf-wid-text').value + a.$('pf-frist').textContent), a.$('pf-wid-text').value);
    aendern(a, 'pf-wer-v'); await warte(10);
    check(T('[reife-vollmacht] Vertretung: Feld „Gepflegte Person (Name, Geburtsdatum)“ sichtbar'), !a.$('pf-gepflegt-box').hidden && /Gepflegte Person \(Name, Geburtsdatum\)/.test(a.$('pf-gepflegt-box').textContent));
    a.$('pf-gepflegt').value = 'Erika Muster, geb. 01.02.1950';
    a.$('pf-wid-mach').click(); await warte(30);
    const brief = a.$('pf-wid-text').value, frist = a.$('pf-frist').textContent;
    check(T('[reife-vollmacht] Vertretung: Brief „im Namen von …“, Anlage Vollmacht'), /im Namen von Erika Muster, geb\. 01\.02\.1950/.test(brief) && /Anlage: Kopie der Vollmacht/.test(brief) && /Versicherte Person: Erika Muster/.test(brief), brief);
    check(T('[reife-vollmacht] Hinweis „Kopie der Vollmacht oder des Betreuerausweises“ unter dem Schreiben'), sie ? /Legen Sie eine Kopie der Vollmacht oder des Betreuerausweises bei\. .*nach/.test(frist) : /Leg eine Kopie der Vollmacht oder des Betreuerausweises bei\. .*nach/.test(frist), frist);
    const felder = [...a.d.querySelectorAll('#pf-wid label, #pf-wid legend')].map((x) => x.textContent).join(' | ');
    check(T('[reife-vollmacht] Kein altes Feld „(oder der der gepflegten Person)“; Sie-Form in der Pflege-App'), !/oder der der gepflegten Person/.test(felder) && (!sie || !S.hatDu(felder + ' ' + frist)), felder);
    // 2. privat ohne Scan
    aendern(a, 'pf-vers-p'); await warte(20);
    check(T('[reife-privat] Privat gewählt: Hinweis wie beim erkannten Brief, kein Knopf für einen Widerspruch, Feld „Versicherungsunternehmen“'),
      !!a.d.querySelector('#pf-vorbei .pp-pv') && /keinen Widerspruch mit gesetzlicher Frist/.test(a.$('pf-vorbei').textContent) && a.$('pf-wid-mach').hidden && a.$('pf-wid-text').hidden && /Versicherungsunternehmen/.test(a.$('pf-kasse-label').textContent), a.$('pf-vorbei').textContent);
    if (sie) check(T('[reife-privat] Hinweis in Sie-Form'), !S.hatDu(a.$('pf-vorbei').textContent), a.$('pf-vorbei').textContent);
    aendern(a, 'pf-art-h'); await warte(10);
    a.$('pf-wid-mach').click(); await warte(20);
    check(T('[reife-privat] Höherstufung bleibt auch privat möglich'), !a.$('pf-wid-mach').hidden && /Antrag auf Höherstufung/.test(a.$('pf-wid-text').value));
    aendern(a, 'pf-art-w'); aendern(a, 'pf-vers-g'); await warte(20);
    check(T('[reife-privat] Zurück auf gesetzlich: Widerspruch wieder möglich, Feld „Pflegekasse“'), !a.$('pf-wid-mach').hidden && !a.d.querySelector('#pf-vorbei .pp-pv') && a.$('pf-kasse-label').textContent === (sie ? 'Pflegekasse' : 'Pflegekasse'));
    // [reife-privat] Erst Brief einer privaten Versicherung gelesen, danach Brief einer gesetzlichen Pflegekasse: Auswahl geht zurück auf gesetzlich (Zweitprüfung 13.12.2026)
    a.$('pf-text').value = 'Medicproof GmbH\nGutachten zur Feststellung der Pflegebedürftigkeit\nErgebnis: Pflegegrad 2'; a.$('pf-lesen').click(); await warte(20);
    const pvNachScan = a.$('pf-vers-p').checked && a.$('pf-wid-mach').hidden;
    a.$('pf-text').value = 'AOK Bayern Pflegekasse\nGutachten zur Feststellung der Pflegebedürftigkeit\nErgebnis: Pflegegrad 2'; a.$('pf-lesen').click(); await warte(20);
    check(T('[reife-privat] Brief privat → „privat“; danach Brief der Pflegekasse → wieder „gesetzlich“, Widerspruch möglich'), pvNachScan && a.$('pf-vers-g').checked && !a.$('pf-wid-mach').hidden, [pvNachScan, a.$('pf-vers-g').checked]);
    aendern(a, 'pf-vers-p'); a.$('pf-text').value = 'AOK Bayern Pflegekasse\nErgebnis: Pflegegrad 2'; a.$('pf-lesen').click(); await warte(20);
    check(T('[reife-privat] Selbst „privat“ gewählt: ein Brief ohne Merkmal ändert die Wahl nicht'), a.$('pf-vers-p').checked);
    aendern(a, 'pf-vers-g'); await warte(10);
    check(T('keine Skriptfehler am Ende'), a.errors.length === 0, a.errors);
    a.w.close();
  }
  console.log(fails ? fails + ' von ' + n + ' Prüfungen fehlgeschlagen (reife-pflege-1213)' : '[reife-pflege-1213] Vertriebsreife Pflege 13.12.2026 (Vollmacht, privat, Rundfunk, Hinweis, Kacheln): alle ' + n + ' Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})();
