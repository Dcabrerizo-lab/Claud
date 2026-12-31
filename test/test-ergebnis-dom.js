// Ergebnisseite (UX-Benchmark 1.12.2026, ux.md Nr. 2, 3, 13; funktionen.md A1 „Geprüft-Siegel“):
// - Kopfsatz und Karten widersprechen sich nicht (kein Betrag eines Wegs im Kopf, wenn dessen Karten „Angaben fehlen noch“ zeigen)
// - Karte „Möglich · Angaben fehlen“ nennt die fehlende Angabe; „Jetzt angeben“ springt zur Frage und danach zurück zum Ergebnis
// - „Nächster Schritt“ (höchstens 60 Wörter) vor den Karten; Werkzeugleiste nicht über dem Ergebnis; „Antrag vorbereiten“ fest unten
// - Voraussichtlicher Weg oben bei den Karten, der andere Weg als eigene Karte „Entweder – oder“
// - Siegel „Geprüft“ je Karte mit Stand der Zahlen und Rechtsgrundlage (Rules.RECHT), Abgleich mit amtlichem Rechner bei Wohngeld
// - Fremdsprache: deutsche Zweitfassung in den Karten eingeklappt, „Auf Deutsch zeigen“ blendet sie ein
// Läuft mit der fertigen Web-Version (dist) in JSDOM. Aufruf: node test/test-ergebnis-dom.js
const { JSDOM } = require('jsdom');
const fs = require('fs');
const I18N = require('../dist/i18n-start.js');
const html = fs.readFileSync(__dirname + '/../dist/solo-start.html', 'utf8');
let fails = 0;
const check = (n, c, x) => { if (!c) { fails++; console.log('FAIL', n, x === undefined ? '' : x); } else console.log('ok  ', n); };
const L = I18N.de;

function app(store) {
  const errors = [];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://example.org/#leistungen',
    beforeParse(w) {
      w.__SOLO_TEST__ = true;
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
      w.HTMLElement.prototype.scrollIntoView = function () {};
      w.scrollTo = function () {};
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } }, configurable: true });
    }
  });
  return { w: dom.window, d: dom.window.document, errors };
}
// Kopfsatz „Am meisten bringt dir …“: steht im Kasten oben (#naechst, Ü3 26.12.2026); ohne ihn nennt #resSatz die Zahl der Hilfen
const kopfSatz = (d) => { const n = d.querySelector('#naechst.mit-meist h3'); return ((n ? n.textContent + ' ' : '') + d.getElementById('resSatz').textContent).trim(); };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));
const woerter = (s) => String(s).trim().split(/\s+/).filter(Boolean).length;
// Alleinerziehend, 1 Kind unter 6, Lohn 2.000 € brutto / 1.500 € netto, Miete 650 € warm (wie der Benchmark-Fall)
const FALL = { adults: 1, kids: 1, kidsU6: 1, ek1Art: 'lohn', ek1Brutto: 2000, ek1Netto: 1500, miete: 650, heizkosten: 80, mietstufe: '4', gebJahr: 1990 };

(async () => {
  // ---------- 1. Schritt für Schritt, Erspartes fehlt ----------
  const store = { 'lotse.ack': '1', 'lotse.checkWeg': 'schritt', 'lotse.state': JSON.stringify({ s: Object.assign({}, FALL, { vermoegen: '' }), e: true, sf: { pos: 'ergebnis', ja: [] } }) };
  let { w, d, errors } = app(store);
  await warte(30);
  const $ = (id) => d.getElementById(id);
  check('Schritt-Weg: Ergebnis wird gezeigt', w.__soloVariante === undefined && w.Schritte.pos() === 'ergebnis' && d.querySelectorAll('#cards article.card').length > 0);
  check('Keine Werkzeugleiste (Wegwahl, Kurzer Check, Angaben löschen) über dem Ergebnis', !$('sfLeiste') || $('sfLeiste').hidden);
  const out = w.__solo.eval();
  const wg = out.results.find((r) => r.id === 'wohngeld');
  check('Fall ohne Erspartes: Wohngeld „Möglich · Angaben fehlen noch“', wg.level === 'vielleicht' && wg.hl === 'angabeFehlt', wg.level + ' ' + wg.hl);
  // Kopf und Karten: Betrag im Kopf nur aus Karten mit Betrag
  check('Weg ohne Betrag, wenn seine Karten „Angaben fehlen“ zeigen', !out.wege || (out.wege.aBetrag === null && out.wege.bBetrag === null), JSON.stringify(out.wege));
  const satz = kopfSatz(d);
  check('Kopfsatz nennt keinen Betrag von Wohngeld und Kinderzuschlag', !/Wohngeld|Kinderzuschlag/.test(satz), satz);
  const betraege = [...d.querySelectorAll('#cards article.card .head2')].map((x) => x.textContent).join(' ');
  (satz.match(/\d[\d.]* €/g) || []).forEach((b) => check('Betrag im Kopfsatz steht auch auf einer Karte: ' + b, betraege.indexOf(b) >= 0, betraege));
  // fehlende Angabe auf der Karte
  const k = $('c-wohngeld');
  check('Karte nennt die fehlende Angabe („Es fehlt noch: Erspartes“)', k.querySelector('.head2').textContent.indexOf(L['erg.fehlt'].replace('{liste}', L['erg.f.vermoegen'])) >= 0, k.querySelector('.head2').textContent);
  const ag = k.querySelector('[data-angeben]');
  check('Karte hat den Knopf „Jetzt angeben“ (außerhalb der Kopfzeile, nicht in summary)', !!ag && ag.textContent === L['erg.angeben'] && !ag.closest('summary'));
  // Nächster Schritt
  const n = $('naechst');
  check('„Nächster Schritt“ steht vor der ersten Karte', !!n && n.compareDocumentPosition(d.querySelector('#cards article.card')) === w.Node.DOCUMENT_POSITION_FOLLOWING);
  check('„Nächster Schritt“ höchstens 60 Wörter', n && woerter(n.textContent) <= 60, n && woerter(n.textContent));
  check('„Nächster Schritt“ bei fehlender Angabe: Knopf „Jetzt angeben“', !!(n && n.querySelector('[data-angeben]')));
  // fester Knopf
  const mk = $('mappeKnopf');
  check('„Antrag vorbereiten“ fest unten (erg-fest, letztes Element)', mk && mk.classList.contains('erg-fest') && mk.parentNode.lastElementChild === mk && $('mappeMake').textContent === L['akt.antrag']);
  check('Ergebnis drucken bleibt erreichbar', !!$('ebOpen'));
  // Siegel
  const karten = [...d.querySelectorAll('#cards article.card')];
  // [ohne-quelle-stand] David 26.12.2026: „Quelle und Stand“ ganz raus aus Ergebnis und Karten, einmal unter „Über die App“
  { const alle = $('v-leistungen').textContent; check('[ohne-quelle-stand] weder an den Karten noch über dem Ergebnis', !/Quelle und Stand|nach amtlichen Quellen/.test(alle) && !d.querySelector('.siegel, #vertrauen'));
    check('[ohne-quelle-stand] kein leerer Kartenfuß', karten.every((a) => { const f = a.querySelector(':scope > .karte-fuss'); return !f || !!f.firstElementChild; }));
    check('[ohne-quelle-stand] Gegenprobe: Stand und amtliche Quellen stehen unter „Über die App“', /November 2026/.test($('stand').textContent) && $('stand').textContent === L.vertrauen.replace('{stand}', 'November 2026') && !!$('es-about').querySelector('a[href*="gesetze-im-internet.de"]'), $('stand').textContent); }
  check('[erg-ruhig] Überschrift „Dein Ergebnis“ statt „Gute Nachrichten!“', [...d.querySelectorAll('h2')].some((h) => h.textContent.trim() === L['res.h']));
  // Jetzt angeben -> Frage Erspartes -> zurück zum Ergebnis
  ag.click(); await warte(10);
  check('„Jetzt angeben“ springt zur Frage nach dem Ersparten', w.Schritte.pos() === 'vermoegen' && !!$('sfIn'), w.Schritte.pos());
  check('Zurück auf dieser Frage führt zum Ergebnis', $('sfZurueck') && $('sfZurueck').getAttribute('data-zu') === 'ergebnis');
  $('sfIn').value = '0'; $('sfWeiter').click(); await warte(20);
  check('Nach der Antwort zurück zum Ergebnis', w.Schritte.pos() === 'ergebnis');
  const wg2 = w.__solo.eval().results.find((r) => r.id === 'wohngeld');
  check('Wohngeld jetzt eingeschätzt (keine fehlende Angabe mehr)', wg2.hl !== 'angabeFehlt' && !$('c-wohngeld').querySelector('[data-angeben]'), wg2.hl);
  check('Fokus auf der Wohngeld-Karte', d.activeElement && !!d.activeElement.closest('#c-wohngeld'));
  // voraussichtlicher Weg: Karten oben, anderer Weg als Karte „Entweder – oder“
  const o2 = w.__solo.eval();
  if (o2.wege && (o2.wege.lage === 'aVor' || o2.wege.lage === 'bUeblich')) {
    const vor = o2.wege.lage === 'aVor' ? o2.wege.a : o2.wege.b, anders = o2.wege.lage === 'aVor' ? o2.wege.b : o2.wege.a;
    check('Karten des voraussichtlichen Wegs oben, nicht im Rahmen', vor.every((id) => $('c-' + id) && !$('c-' + id).closest('#wege')));
    check('Anderer Weg: Zeile mit „oder …“, Kasten „Entweder – oder“ vor den Listen', anders.every((id) => !!d.querySelector('#c-' + id + ' .weg-oder-z')) && vor.every((id) => !d.querySelector('#c-' + id + ' .weg-oder-z')) && !!($('wege').compareDocumentPosition(d.querySelector('.erg-liste')) & w.Node.DOCUMENT_POSITION_FOLLOWING) && /^Entweder – oder: /.test($('h-wege').textContent), $('h-wege').textContent);
    check('Nächster Schritt nennt den Antrag', /^Als Erstes: /.test($('naechst').querySelector('p').textContent) && woerter($('naechst').textContent) <= 60, $('naechst').textContent);
    check('Kopfsatz nennt jetzt den Betrag des voraussichtlichen Wegs', /\d[\s\u202f]*€/.test(kopfSatz(d)), kopfSatz(d));
  } else check('Fall hat einen voraussichtlichen Weg', false, JSON.stringify(o2.wege));
  check('Keine Skriptfehler (Schritt-Weg)', errors.length === 0, errors.join(' | '));

  // ---------- 2. Alles auf einer Seite: „Jetzt angeben“ setzt den Fokus ins Feld und kehrt nach der Eingabe zur Karte zurück ----------
  const store2 = { 'lotse.ack': '1', 'lotse.checkWeg': 'alles', 'lotse.state': JSON.stringify({ s: Object.assign({}, FALL, { vermoegen: '' }), e: true }) };
  ({ w, d, errors } = app(store2));
  await warte(30);
  const ag2 = d.querySelector('#c-wohngeld [data-angeben]');
  check('Alles auf einer Seite: Knopf „Jetzt angeben“ vorhanden', !!ag2);
  if (ag2) {
    // JSDOM kennt kein Layout (offsetParent): Feld gilt als sichtbar
    Object.defineProperty(w.HTMLElement.prototype, 'offsetParent', { get() { return this.parentNode; }, configurable: true });
    ag2.click(); await warte(5);
    check('Fokus im Feld „Vermögen“', d.activeElement && d.activeElement.id === 'vermoegen', d.activeElement && d.activeElement.id);
    const v = d.getElementById('vermoegen'); v.value = '0'; v.dispatchEvent(new w.Event('input', { bubbles: true })); v.dispatchEvent(new w.Event('change', { bubbles: true }));
    await warte(20);
    check('Nach der Eingabe: Fokus zurück auf der Wohngeld-Karte', d.activeElement && !!d.activeElement.closest('#c-wohngeld'), d.activeElement && d.activeElement.outerHTML.slice(0, 80));
  }
  check('Keine Skriptfehler (Alles auf einer Seite)', errors.length === 0, errors.join(' | '));

  // ---------- 2b. [uvg-offen] Alleinerziehend, Unterhalt nicht beantwortet: Karte „möglich“ mit „Jetzt angeben“, beide Wege, beide Antworten ----------
  for (const weg of ['schritt', 'alles']) for (const [wert, soll] of [['0', 'ja'], ['600', 'nein']]) {
    ({ w, d, errors } = app({ 'lotse.ack': '1', 'lotse.checkWeg': weg, 'lotse.state': JSON.stringify({ s: Object.assign({}, FALL, { vermoegen: 0, unterhalt: '' }), e: true, sf: { pos: 'ergebnis', ja: [] } }) }));
    await warte(30);
    const name = '[uvg-offen] ' + weg + ', Antwort ' + wert + ': ', uvg = () => w.__solo.eval().results.find((r) => r.id === 'uvg'), karte = d.getElementById('c-uvg');
    check(name + 'offen = möglich, nie „Eher nicht“', uvg().level === 'vielleicht' && uvg().hl === 'angabeFehlt', uvg().level + ' ' + uvg().hl);
    check(name + 'Karte nennt „Unterhalt für die Kinder“ als fehlend', !!karte && karte.querySelector('.head2').textContent.indexOf(L['erg.fehlt'].replace('{liste}', L['erg.f.unterhalt'])) >= 0, karte && karte.querySelector('.head2').textContent);
    check(name + '„Nächster Schritt“ ohne leere Liste und ohne „Unterhaltsvorschuss beantragen“, solange die Angabe fehlt', !/offen: \./.test(d.getElementById('naechst').textContent) && !/Als Erstes: Unterhaltsvorschuss/.test(d.getElementById('naechst').textContent), d.getElementById('naechst').textContent);
    // [unterhalt-bis] sichtbar überall „bis“, nach der Antwort ein fester Betrag; die Zeile unter dem Namen zählt
    const zeilen = () => ['wohngeld', 'kiz', 'ggeld'].map((i) => d.querySelector('#c-' + i + ' .head2')).filter((x) => x && /€/.test(x.textContent)).map((x) => x.textContent), kopf = () => kopfSatz(d);
    check('[unterhalt-bis] ' + name + 'Karten und Kopfsatz nur „bis ca.“', zeilen().length > 0 && zeilen().every((x) => /bis ca\./.test(x)) && (!/€/.test(kopf()) || /bis ca\./.test(kopf())), JSON.stringify([zeilen(), kopf()]));
    const kn = karte && karte.querySelector('[data-angeben]');
    check(name + 'Knopf „Jetzt angeben“ da', !!kn); if (!kn) continue;
    Object.defineProperty(w.HTMLElement.prototype, 'offsetParent', { get() { return this.parentNode; }, configurable: true });
    kn.click(); await warte(10);
    if (weg === 'schritt') { check(name + 'springt zur Frage nach dem Unterhalt', w.Schritte.pos() === 'unterhalt', w.Schritte.pos()); d.getElementById('sfIn').value = wert; d.getElementById('sfWeiter').click(); } else {
      const f = d.getElementById('unterhalt'); check(name + 'Fokus im Feld „Unterhalt“', d.activeElement === f, d.activeElement && d.activeElement.id);
      f.value = wert; f.dispatchEvent(new w.Event('input', { bubbles: true })); f.dispatchEvent(new w.Event('change', { bubbles: true })); }
    await warte(30);
    check(name + 'danach eingeschätzt: ' + soll, uvg().hl !== 'angabeFehlt' && (soll === 'nein' ? uvg().level === 'nein' : uvg().level !== 'nein'), uvg().level + ' ' + uvg().hl);
    check('[unterhalt-bis] ' + name + 'nach der Antwort wieder feste Beträge („bis“ nur, wo die Regel selbst nur eine Obergrenze kennt)', zeilen().length > 0 && zeilen().some((x) => !/bis ca\./.test(x)) && zeilen().filter((x) => /bis ca\./.test(x)).length === w.__solo.eval().results.filter((r) => ['wohngeld', 'kiz', 'ggeld'].indexOf(r.id) >= 0 && r.tx.some((x) => x[0] === 'schaetz.bis') && d.querySelector('#c-' + r.id + ' .head2') && /€/.test(d.querySelector('#c-' + r.id + ' .head2').textContent)).length, JSON.stringify(zeilen()));
    check(name + 'keine Skriptfehler', errors.length === 0, errors.join(' | '));
  }

  { // [erg-kasten] „Am meisten bringt dir“ nie kleiner als eine Zeile darunter, auch wenn der Vergleich der zwei Wege offen ist (Prüfer 28.12.2026: Kindergeld 1.295 € oben, Kinderzuschlag bis 1.490 € darunter)
    const euro = (x) => Math.max(0, ...(x.match(/\d[\d.]*(?=\s*€)/g) || []).map((y) => Number(y.replace(/\./g, '')))); let hoeher = 0;
    for (const brutto of [1000, 1250, 1500]) for (const miete of [600, 1500, 2500]) for (const u of ['', 300]) {
      ({ w, d, errors } = app({ 'lotse.ack': '1', 'lotse.checkWeg': 'alles', 'lotse.state': JSON.stringify({ s: Object.assign({}, FALL, { kids: 5, kidsU6: 1, ek1Brutto: brutto, ek1Netto: Math.round(brutto * 0.75), miete, vermoegen: 0, unterhalt: u }), e: true }) })); await warte(20);
      const satz = kopfSatz(d), max = Math.max(...[...d.querySelectorAll('.erg-h + .erg-liste .h2-b, #gr-vielleicht .h2-b')].map((x) => euro(x.textContent))); if (max > 5 * 259) hoeher++;
      check('[erg-kasten] 5 Kinder, ' + [brutto, miete, u].join('/') + ': kein kleinerer Betrag als „am meisten“', !/Am meisten/.test(satz) || /mindestens/.test(satz) || euro(satz) >= max, satz + ' / ' + max);
    }
    check('[erg-kasten] Vorbedingung: Kinderzuschlag über dem Kindergeld kam vor', hoeher > 0, hoeher);
  }

  { // [unterhalt-bis] Kinderzuschlag ohne Betrag: keine Summe „bis …“, kein „Am meisten bringt dir“ mit einer kleineren Leistung; „Lohnt sich mehr Arbeit?“ nennt die offene Angabe
    for (const u of ['', 0]) {
      ({ w, d, errors } = app({ 'lotse.ack': '1', 'lotse.checkWeg': 'alles', 'lotse.state': JSON.stringify({ s: Object.assign({}, FALL, { kids: 2, kidsU6: 0, ek1Brutto: 1040, ek1Netto: 800, miete: 700, heizkosten: 0, vermoegen: 1000, unterhalt: u }), e: true }) })); await warte(30);
      const e = w.__solo.eval(), roh = e.wege, tx = d.getElementById('cards').textContent, kopf = kopfSatz(d), ma = d.getElementById('mehrarbeit'); if (ma) { ma.open = true; await warte(20); }
      const maT = d.getElementById('maInhalt') ? d.getElementById('maInhalt').textContent : '', frage = L['t.fehlt.unterhalt'];
      if (u === '') { check('[unterhalt-bis] Weg mit offenem Betrag: keine Summe, Kopfsatz höchstens mit dem anderen, vollständigen Weg', !!roh && !/zusammen (bis|mindestens)/.test(tx) && (!/€/.test(kopf) || /Grundsicherungsgeld, bis ca\./.test(kopf)) && kopf.length > 5, JSON.stringify([kopf, (tx.match(/zusammen .{0,40}/g) || [])])); check('[unterhalt-bis] „Lohnt sich mehr Arbeit?“ nennt den offenen Unterhalt und sagt, dass ohne ihn gerechnet ist', maT.includes(frage) && maT.includes(L['t.ohneUnterhalt']), maT.slice(0, 300)); }
      else check('[unterhalt-bis] Gegenprobe beantwortet: Summe da, kein Hinweis bei „Lohnt sich mehr Arbeit?“', /zusammen /.test(tx) && !!maT && !maT.includes(frage) && !maT.includes(L['t.ohneUnterhalt']), JSON.stringify([(tx.match(/zusammen .{0,40}/g) || []), maT.slice(0, 80)]));
      check('[unterhalt-bis] keine Skriptfehler (Wege)', errors.length === 0, errors.join(' | '));
    } }

  { // [unterhalt-bis] voraussichtlicher Weg ohne vollständigen Betrag (Mietenstufe fehlt): Kopfsatz ohne Betrag, nicht mit Kindergeld als „am meisten“
    ({ w, d, errors } = app({ 'lotse.ack': '1', 'lotse.checkWeg': 'alles', 'lotse.state': JSON.stringify({ s: Object.assign({}, FALL, { kids: 1, kidsU6: 0, young: 1, ek1Art: 'alg1', ek1Brutto: 1300, ek1Netto: 1000, miete: 700, heizkosten: 90, mietstufe: '', vermoegen: 0, unterhalt: '' }), e: true }) })); await warte(30);
    const g = w.__solo.eval().wege, kopf = kopfSatz(d);
    check('[unterhalt-bis] Testaufbau: Weg A geht vor, Betrag unvollständig', !!g && g.lage === 'aVor' && !!g.aBetrag && g.aBetrag.mind, JSON.stringify(g));
    check('[unterhalt-bis] Kopfsatz nennt dann keine kleinere Leistung als „Am meisten“', kopf.length > 5 && !/€/.test(kopf), kopf);
    check('[unterhalt-bis] „Nächster Schritt“ nennt den voraussichtlichen Weg, keine Nebenleistung', /Als Erstes: (Wohngeld|Kinderzuschlag)/.test(d.getElementById('naechst').textContent), d.getElementById('naechst').textContent);
    for (const kgLaeuft of [true, false]) {
      ({ w, d, errors } = app({ 'lotse.ack': '1', 'lotse.checkWeg': 'alles', 'lotse.state': JSON.stringify({ s: Object.assign({}, FALL, { kidsU6: 0, ek1Brutto: 1560, ek1Netto: 1200, miete: 900, vermoegen: 1000, unterhalt: '', bezug: kgLaeuft ? { kindergeld: true } : {} }), e: true }) })); await warte(30);
      const e = w.__solo.eval().wege, n = (d.getElementById('naechst') || {}).textContent || '';
      check('[unterhalt-bis] zwei Wege ohne Vorrang, Betrag offen: „Nächster Schritt“ nennt beide' + (kgLaeuft ? ' (Kindergeld läuft)' : ''), !!e && ['unklar', 'wahl'].includes(e.lage) && /Grundsicherungsgeld/.test(n) && !/Bildung und Teilhabe|Kindergeld beantragen|Wohnberechtigungsschein/.test(n), JSON.stringify([e && e.lage, n])); } }

  // ---------- 3. Fremdsprache: deutsche Zweitfassung eingeklappt ----------
  const store3 = { 'lotse.ack': '1', 'lotse.checkWeg': 'alles', 'lotse.state': JSON.stringify({ s: Object.assign({}, FALL, { vermoegen: 0 }), e: true }) };
  ({ w, d, errors } = app(store3));
  await warte(30);
  w.__solo.lang('ar'); await warte(50);
  const mitDe = [...d.querySelectorAll('#cards article.card')].filter((a) => a.querySelector('.de-netz'));
  check('Arabisch: Karten mit deutscher Zweitfassung haben „Auf Deutsch zeigen“', mitDe.length > 0 && mitDe.every((a) => { const b = a.querySelector(':scope > .karte-fuss .de-zeigen'); return b && b.getAttribute('aria-pressed') === 'false' && b.textContent === I18N.ar['erg.de']; }), mitDe.length);
  const css = d.querySelector('style').textContent + [...d.querySelectorAll('style')].map((s) => s.textContent).join('');
  check('CSS: deutsche Zeilen in Karten nur mit „de-auf“ sichtbar', /#cards \.card:not\(\.de-auf\) \.de-netz/.test(css));
  if (mitDe.length) {
    const a = mitDe[0], b = a.querySelector('.de-zeigen');
    b.click();
    check('„Auf Deutsch zeigen“ blendet ein (de-auf, aria-pressed)', a.classList.contains('de-auf') && b.getAttribute('aria-pressed') === 'true');
    w.__solo.set(Object.assign({}, FALL, { vermoegen: 0, miete: 660 })); await warte(30);
    const a2 = d.getElementById(a.id);
    check('Nach dem Neuzeichnen bleibt die deutsche Fassung dieser Karte offen', a2 && a2.classList.contains('de-auf'));
    b.click && a2.querySelector('.de-zeigen').click();
    check('Zweiter Tipp blendet wieder aus', !a2.classList.contains('de-auf'));
  }
  w.__solo.lang('de'); await warte(20);
  check('Deutsch: kein Knopf „Auf Deutsch zeigen“', !d.querySelector('.de-zeigen'));
  check('Keine Skriptfehler (Fremdsprache)', errors.length === 0, errors.join(' | '));

  // ---------- 4. Reifeprüfung 13.12.2026: Kopfsatz und „Nächster Schritt“ passen zu den Karten und Hinweisen ----------
  const fall4 = (name, st) => { const s4 = { 'lotse.ack': '1', 'lotse.checkWeg': 'schritt', 'lotse.state': JSON.stringify({ s: st, e: true, sf: { pos: 'ergebnis', ja: [] } }) }; return app(s4); };
  // Rentnerpaar, zwei gleichwertige Wege (Wohngeld oder Grundsicherung im Alter): kein Ausweichen auf den Wohnberechtigungsschein
  ({ w, d, errors } = fall4('rentner', { adults: 2, kids: 0, gebJahr: 1955, ek1Art: 'rente', ek1Brutto: 780, ek1Netto: 700, ek2Art: 'rente', ek2Brutto: 780, ek2Netto: 700, zusatzRente: 0, miete: 720, heizkosten: 100, mietstufe: '5', vermoegen: 6000 }));
  await warte(40);
  const n4 = d.getElementById('naechst'), r4 = n4 ? n4.textContent : '';
  check('Rentnerpaar: „Nächster Schritt“ nennt die zwei Wege, nicht den Wohnberechtigungsschein', /Wohngeld/.test(r4) && /Grundsicherung/.test(r4) && !/Wohnberechtigungsschein/.test(r4), r4);
  check('Keine Skriptfehler (Rentnerpaar)', errors.length === 0, errors.join(' | '));
  // Alleinerziehend, Unterhalt fehlt: Hinweis „Unterhaltsvorschuss zuerst“ und „Nächster Schritt“ widersprechen sich nicht
  ({ w, d, errors } = fall4('uvg', { adults: 1, kids: 2, kidsU6: 1, kids14: 0, kinder12: true, unterhaltFehlt: true, gebJahr: 1990, ek1Art: 'lohn', ek1Brutto: 1500, ek1Netto: 1150, unterhalt: 0, miete: 650, heizkosten: 90, mietstufe: '4', vermoegen: 800 }));
  await warte(40);
  const t5 = d.body.textContent, n5 = d.getElementById('naechst') ? d.getElementById('naechst').textContent : '';
  if (t5.includes(L['z.uvgZuerst'])) check('Unterhaltsvorschuss zuerst: „Nächster Schritt“ nennt den Unterhaltsvorschuss', /Als Erstes: Unterhaltsvorschuss/.test(n5), n5);
  else check('Fall Unterhaltsvorschuss: Hinweis „zuerst“ erscheint (Testfall noch gültig)', false, t5.slice(0, 300));
  // Student: BAföG-Karte „bis ca. …“ – der Kopfsatz darf daraus kein „mindestens“ machen
  ({ w, d, errors } = fall4('student', { adults: 1, kids: 0, gebJahr: 2004, ausbildung: 'ich', babWohnt: true, ek1Art: 'lohn', ek1Brutto: 556, ek1Netto: 556, miete: 420, heizkosten: 40, mietstufe: '4', vermoegen: 1200 }));
  await warte(40);
  const k6 = d.getElementById('c-bafoeg'), s6 = kopfSatz(d);
  if (k6 && /bis ca\./.test(k6.textContent) && /BAföG/.test(s6)) check('BAföG „bis ca.“: Kopfsatz sagt „bis“, nicht „mindestens“', /bis ca\./.test(s6) && !/mindestens/.test(s6), s6);
  else check('Fall BAföG „bis ca.“ (Testfall noch gültig)', false, (k6 ? k6.textContent.slice(0, 200) : 'keine Karte') + ' | ' + s6);
  check('Keine Skriptfehler (Kopfsatz/Nächster Schritt)', errors.length === 0, errors.join(' | '));

  // ---------- 5. Vertriebsreife-Prüfung 13.12.2026 ----------
  // [T-reife-gsa-em] Unter der Regelaltersgrenze mit voller Erwerbsminderung: „Grundsicherung bei Erwerbsminderung“, nicht „im Alter“
  ({ w, d, errors } = fall4('em', { adults: 1, kids: 0, gebJahr: 1975, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 700, miete: 450, heizkosten: 60, mietstufe: '3', vermoegen: 1000, erwerbsgemindert: true, emStd: 'unter3', emDauer: 'ja' }));
  await warte(40);
  { const o = w.__solo.eval(), oben = kopfSatz(d) + ' ' + ((d.getElementById('naechst') || {}).textContent || '') + ' ' + [...d.querySelectorAll('.weg-kopf h4, .wege h3')].map((x) => x.textContent).join(' ');
    if (o.wege && o.wege.rente) check('[T-reife-gsa-em] unter 65 mit Erwerbsminderung: Kopf und Wege sagen „Grundsicherung bei Erwerbsminderung“', /Grundsicherung bei Erwerbsminderung/.test(oben) && !/Grundsicherung im Alter(?! und)/.test(oben), oben);
    else check('[T-reife-gsa-em] Testfall noch gültig (zwei Wege Wohngeld oder Grundsicherung)', false, JSON.stringify(o.wege)); }
  ({ w, d, errors } = fall4('rentnerAllein', { adults: 1, kids: 0, gebJahr: 1950, ek1Art: 'rente', ek1Brutto: 700, ek1Netto: 700, miete: 450, heizkosten: 60, mietstufe: '3', vermoegen: 1000 }));
  await warte(40);
  { const oben = kopfSatz(d) + ' ' + [...d.querySelectorAll('.weg-kopf h4, .wege h3')].map((x) => x.textContent).join(' ');
    check('[T-reife-gsa-em] Rentnerin über der Regelaltersgrenze: weiter „Grundsicherung im Alter“', /Grundsicherung im Alter/.test(oben) && !/bei Erwerbsminderung/.test(oben), oben); }
  // [T-reife-verzicht-eink] „Wohngeld reicht zusammen mit deinem Einkommen …“: kein „Rente“ (auch Menschen ohne Rente sehen den Satz), alle Sprachen und Sie-Fassung
  { const RENTE = /Rente|pension|retraite|emerytur|pensi[ae]|пенси|emekli|معاش|تقاعد|بازنشستگی|hawlgab/i, funde = [];
    const lauf = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => { const f = dir + '/' + e.name; if (e.isDirectory()) lauf(f); else if (f.endsWith('.json')) { const j = JSON.parse(fs.readFileSync(f, 'utf8')); ['t.wohngeld.verzichtGsa', 't.wohngeld.verzichtGsaEm'].forEach((k) => { if (typeof j[k] === 'string' && RENTE.test(j[k])) funde.push(f.replace(/.*src\/lang\//, '') + ':' + k); }); } });
    lauf(__dirname + '/../src/lang');
    check('[T-reife-verzicht-eink] Verzicht-Hinweis Wohngeld/Grundsicherung nennt „Einkommen“, nicht „Rente“ (alle Sprachen, Sie-Fassung)', funde.length === 0, funde.join(' ')); }
  check('Keine Skriptfehler (Vertriebsreife)', errors.length === 0, errors.join(' | '));

  // ---------- 6. [erg-kasten] Ein Kasten oben: was am meisten bringt, Betrag, nächster Schritt, ein Hauptknopf (Ü3, David 26.12.2026) ----------
  { const euro = (x) => (String(x).match(/\d[\d.,\s\u202f]*€|€\s*\d[\d.,]*/g) || []).map((y) => y.replace(/\D/g, ''));
    const ALLES = { voll: Object.assign({}, FALL, { vermoegen: 0, unterhalt: 0 }), fehlt: Object.assign({}, FALL, { vermoegen: '', unterhalt: 0 }), rentner: { adults: 2, kids: 0, gebJahr: 1955, ek1Art: 'rente', ek1Brutto: 780, ek1Netto: 700, ek2Art: 'rente', ek2Brutto: 780, ek2Netto: 700, zusatzRente: 0, miete: 720, heizkosten: 100, mietstufe: '5', vermoegen: 6000 } };
    for (const [name, st] of Object.entries(ALLES)) {
      ({ w, d, errors } = fall4(name, st)); await warte(40);
      const n = d.getElementById('naechst'), h = n && n.querySelector('h3'), knoepfe = n ? n.querySelectorAll('button') : [], T = '[erg-kasten] ' + name + ': ', alles = d.getElementById('v-leistungen').textContent;
      check(T + 'Satz steht genau einmal, als Überschrift des Kastens', !!h && /^Am meisten bringt dir: /.test(h.textContent) && alles.split('Am meisten bringt dir').length === 2 && d.getElementById('resSatz').hidden && !d.getElementById('resSatz').textContent, h && h.textContent);
      check(T + 'Kasten ist das Erste über den Karten, Hinweise darunter', d.getElementById('cards').firstElementChild === n && (!d.getElementById('together') || n.nextElementSibling === d.getElementById('achtung') && d.getElementById('achtung').contains(d.getElementById('together'))));
      const klein = knoepfe[1]; check(T + 'genau ein Hauptknopf: „Formulare jetzt ansehen“, darunter ein kleiner Weg als Link (Ablauf David 28.12.2026)', knoepfe.length === 2 && knoepfe[0].className === 'btn' && knoepfe[0].textContent === L['ant.formulare'] && klein.className === 'linkbtn' && klein.textContent === L[name === 'fehlt' ? 'erg.angeben' : 'akt.antrag'] && n.querySelectorAll('.btn').length === 1, [...knoepfe].map((x) => x.textContent).join('|'));
      check(T + 'höchstens 60 Wörter', woerter(n.textContent) <= 60, woerter(n.textContent));
      const we = w.__solo.eval().wege, b = we && (we.lage === 'aVor' ? we.aBetrag : we.lage === 'bUeblich' ? we.bBetrag : null);
      if (b) check(T + 'Betrag ist der des voraussichtlichen Wegs aus der Rechnung', euro(h.textContent).map(Number).every((x) => x === b.lo.eur || x === b.hi.eur) && euro(h.textContent).length > 0, h.textContent + ' ' + JSON.stringify(b));
      if (name !== 'fehlt') { const id = klein.getAttribute('data-antrag'); check(T + 'Knopf gehört zur genannten Leistung', id === '' ? / oder /.test(n.querySelector('p').textContent) : n.querySelector('p').textContent.includes(d.querySelector('#c-' + id + ' h3').textContent.replace(/\u00ad/g, '')), id); klein.click(); await warte(20); check(T + 'Knopf öffnet die Antragsmappe', !d.getElementById('mappe').hidden && (id === '' || !!d.querySelector('#pick [data-pick="' + id + '"]:checked, #pick input:checked')), id); }
      else { check(T + 'unten bleibt „Antrag vorbereiten“ erreichbar', !!d.getElementById('mappeMake')); }
      check(T + 'keine Skriptfehler', errors.length === 0, errors.join(' | '));
    }
    ({ w, d, errors } = fall4('voll', ALLES.voll)); await warte(40); const soll = euro(kopfSatz(d)).sort().join();
    for (const l of Object.keys(I18N).filter((x) => x !== 'de')) { w.__solo.lang(l); await warte(20); if (d.documentElement.lang !== l) await warte(200); const h = d.querySelector('#naechst.mit-meist h3'), vor = I18N[l]['res.meist'].split('{')[0].trim(); check('[erg-kasten] ' + l + ': übersetzt und gleicher Betrag', !!h && h.textContent.startsWith(vor) && euro(h.textContent.replace(/[\u0660-\u0669]/g, (z) => z.charCodeAt(0) - 0x660).replace(/[\u06f0-\u06f9]/g, (z) => z.charCodeAt(0) - 0x6f0)).sort().join() === soll, h && h.textContent); }
    check('[erg-kasten] Knopf unten klebt nicht, solange der Hauptknopf oben steht (CSS)', /#cards:has\(> \.naechst \.btn\) > \.erg-fest \{ position: static/.test([...d.querySelectorAll('style')].map((x) => x.textContent).join(''))); }

  console.log(fails ? fails + ' FEHLER' : 'Ergebnisseite: alle Prüfungen ok');
  process.exit(fails ? 1 : 0);
})();
