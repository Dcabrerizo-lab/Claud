// Ansicht für Ratsuchende (Berater mit Profi-Lizenz gibt das Gerät aus der Hand), SoLo Start. Prüfer-Funde 13.12.2026:
// [ansicht-rs-leck] (ernst, „Daten anderer sichtbar“) Zwei Vorgänge, B hat eine Frist in 7 Tagen und einen Widerspruch, A ist offen →
//   „Ansicht für Ratsuchende zeigen“: nirgends Name oder Daten von B – Startseite (Frist-Hinweis, auch nach Neustart mit neuem Tageshinweis),
//   alle Ansichten und Unterseiten (ganzer DOM-Text und alle Attribute, auch verborgene Teile), Suche, Weitergabe-Auswahl; kein Weg in B
//   (Knöpfe des Frist-Hinweises, alle Knöpfe in „Mein Ordner“, Fristen-Seite). Rückweg zur Beratungsansicht: B ist mit Frist und Widerspruch
//   unverändert da (nichts verloren). Gegenprobe: im Beratungsmodus erscheint B (der Test findet das Leck, wenn es da ist).
// [ansicht-rs-sicher] In der Ansicht für Ratsuchende unter Einstellungen → Sicherheit und Daten: keine PIN festlegen/ändern/ausschalten, kein
//   automatisches Löschen, kein „Alles löschen“, kein Löschen des Vorgangs (auch nicht „Angaben löschen“ im Check), kein Einzel-Sperren;
//   mit PIN bleibt „Jetzt sperren“. Rückfrage von „Alles auf diesem Gerät löschen“ nennt die Lizenz, wenn eine gespeichert ist (gültig oder
//   abgelaufen), sonst nicht.
// [ansicht-rs-zustand] Zustandstabelle (zweite Prüfrunde 13.12.2026): Die Ansicht endet NUR über „Zurück zur Beratungsansicht“. Ereignisse:
//   Hintergrund/Vordergrund, Sprachwechsel, Uhr −3 Tage, Lizenz entfernt, Lizenz abgelaufen (Neustart), Neustart (mit PIN-Sperrbildschirm),
//   Empfang einer Datei („Öffnen mit“ → kurzer Hinweis, kein neuer Vorgang), Löschen-Wege. Nach jedem: Ansicht an, nichts von B im DOM,
//   kein PIN-/Lösch-Knopf, kein Erinnerungs-Schalter, Sperrbildschirm ohne „PIN vergessen → Alles löschen“. Beim Start blitzt nichts von B
//   auf (MutationObserver ab dem ersten Zeichnen). Rückweg mit PIN: ohne Lizenz in die Privatansicht (Beratungsmodus aus).
// [ansicht-rs-pin] PIN-Pflicht (Entscheidung David 13.12.2026): mehrere Vorgänge ohne PIN → „Ansicht für Ratsuchende zeigen“ führt zum PIN-Festlegen,
//   danach Ansicht sofort an; Rückweg bei mehreren Vorgängen nie ohne PIN (Knopf, Verlauf zurück, Adresse, Unterseiten); ein Vorgang: ohne PIN.
// [pin-pruefen-zaehler] Rückweg mit falscher PIN: derselbe Zähler und dieselbe Wartezeit wie beim Entsperren, auch nach einem Neustart.
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const { testLizenzen, webcrypto } = require('./profi-testlizenz.js');
const ROH = fs.readFileSync(path.join(__dirname, '..', 'dist', 'solo-start.html'), 'utf8');
let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 500) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
async function bis(fn, ms) { const ende = Date.now() + (ms || 4000); while (Date.now() < ende) { if (fn()) return true; await warte(20); } return !!fn(); }
const zwei = (x) => (x < 10 ? '0' : '') + x;
const tagIn = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()); };

function starte(html, mem, beobachte, asyncSpeicher) {
  const errors = [], gesehen = [];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.__SOLO_EINZELPIN__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      w.confirm = () => true;
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      w.addEventListener('error', (e) => errors.push(e.message));
      // App-Speicher wie in der App (Capacitor Preferences, asynchron); lotse.rsAnsicht antwortet zuletzt (Fund 3: Aufblitzen beim Start)
      if (asyncSpeicher) {
        const spaet = (k, v) => new Promise((res) => setTimeout(() => res(v), k === 'lotse.rsAnsicht' ? 150 : 2));
        w.Capacitor = { Plugins: { Preferences: {
          get: ({ key }) => spaet(key, { value: key in mem ? mem[key] : null }),
          set: ({ key, value }) => { mem[key] = String(value); return Promise.resolve(); },
          remove: ({ key }) => { delete mem[key]; return Promise.resolve(); },
          keys: () => Promise.resolve({ keys: Object.keys(mem) }) } } };
      }
      w.alert = (m) => { (w.__alerts = w.__alerts || []).push(String(m)); };
      if (beobachte) {
        new w.MutationObserver((ms) => ms.forEach((m) => {
          const x = m.type === 'characterData' ? m.target.nodeValue : m.type === 'attributes' ? String(m.target.getAttribute(m.attributeName)) : [...m.addedNodes].map((n) => n.textContent || '').join(' ');
          if (beobachte.test(x || '')) gesehen.push(x.slice(0, 120));
        })).observe(w.document, { subtree: true, childList: true, characterData: true, attributes: true });
      }
    }
  });
  const w = dom.window, d = w.document;
  return { w, d, errors, mem, gesehen, $: (id) => d.getElementById(id), klick: (el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })) };
}
const sichtbar = (el) => !!el && !el.closest('[hidden]') && !el.closest('.var-aus');
const geladen = (A) => bis(() => A.w.SoloProfi && A.w.SoloProfi.geladen());
const vg = (A) => { try { return JSON.parse(A.mem['lotse.vorgaenge']).klar; } catch (e) { return null; } };
const aktivName = (A) => { const c = vg(A); const v = c && c.liste.find((x) => x.id === c.aktiv); return v ? v.name : null; };
// ganzer DOM: Text und alle Attributwerte (auch verborgene Teile, aria-label, data-*, value)
function domAlles(A) {
  const r = [A.d.body.textContent];
  A.d.body.querySelectorAll('*').forEach((el) => { for (const a of el.attributes) r.push(a.value); if ('value' in el && typeof el.value === 'string') r.push(el.value); });
  return r.join(' ');
}
const B_NAME = 'Klient Zyxwq', B_FRIST = 'Mietnachweis Qwzfrist', B_WID = 'Widerspruch Aktenzeichen ZYX-4711';
const LECK = /Zyxwq|Qwzfrist|ZYX-4711/;
async function vorgangAnlegen(A, nm) {
  A.w.__solo.unterseite('ordner', ''); await warte(20);
  A.klick(A.$('vgPlus')); await warte(10);
  A.$('vgNameNeu').value = nm; A.$('vgNeuForm').dispatchEvent(new A.w.Event('submit', { cancelable: true }));
  await bis(() => aktivName(A) === nm);
}
async function alleSeiten(A, fn) {
  for (const [a, u] of [['start', ''], ['briefe', ''], ['ordner', ''], ['ordner', 'fristen'], ['ordner', 'antraege'], ['einst', ''], ['einst', 'sicher'], ['einst', 'anzeige'], ['einst', 'erinnern'], ['einst', 'about']]) {
    try { A.w.__solo.unterseite(a, u); } catch (e) { /* Unterseite fehlt in dieser Fassung */ }
    await warte(20); fn(a + (u ? '/' + u : ''));
  }
  A.w.__solo.zeige ? A.w.__solo.zeige('leistungen') : A.klick(A.$('goLeistungen')); await warte(20); fn('leistungen');
}

(async () => {
  const T = await testLizenzen();
  const html = T.html(ROH);
  // ---------- Aufbau: Berater mit Lizenz, zwei Vorgänge, B mit Frist in 7 Tagen und Widerspruch, A offen ----------
  const mem = { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.beratung': '1', 'lotse.profi': T.gueltig };
  const A = starte(html, mem);
  await geladen(A); await bis(() => A.w.SoloBeratung.an());
  await vorgangAnlegen(A, 'Klient Alpha');
  await vorgangAnlegen(A, B_NAME);
  A.w.FristenOrdner.hinzu({ art: 'eigen', titel: B_FRIST, bis: tagIn(7), quelle: 'hand' }); await warte(20);
  const ta = A.$('bs-wid-text'); ta.value = B_WID; ta.hidden = false; ta.dispatchEvent(new A.w.Event('input', { bubbles: true }));
  await bis(() => (A.mem['lotse.vorgaenge'] || '').includes('ZYX-4711') || (A.mem['lotse.schreiben'] || '').includes('ZYX-4711'));
  ta.value = ''; ta.hidden = true;
  A.w.__solo.unterseite('ordner', ''); await warte(20);
  const zeileA = A.d.querySelector('[data-vg-name="Klient Alpha"]'); if (zeileA) A.klick(zeileA);
  await bis(() => aktivName(A) === 'Klient Alpha');
  const idA = vg(A).aktiv;
  // Marke für „A ist offen“, lesbar auch nach dem PIN-Festlegen (Speicher dann verschlüsselt): Miete 111 nur in A
  { const mi = A.$('miete'); mi.value = '111'; mi.dispatchEvent(new A.w.Event('input', { bubbles: true })); mi.dispatchEvent(new A.w.Event('change', { bubbles: true })); await warte(400); }
  const offenA = () => A.$('miete').value === '111';
  check('[ansicht-rs-leck] Vorbedingung: zwei Vorgänge, A offen, B hat Frist und Widerspruch', vg(A).liste.length === 2 && aktivName(A) === 'Klient Alpha' && JSON.stringify(vg(A)).includes(B_FRIST) && JSON.stringify(vg(A)).includes('ZYX-4711'), vg(A) && vg(A).liste.map((v) => v.name));
  // Gegenprobe: im Beratungsmodus ist B sichtbar (Name in Mein Ordner, Frist-Hinweis nach Neustart)
  check('[ansicht-rs-leck] Gegenprobe: Beratungsmodus zeigt B in „Mein Ordner“', LECK.test(A.$('setHaushalte').textContent));
  // Berater-Startseite „Fälle“ (src/faelle.js): zeigt im Beratungsmodus Namen, Fristen und Status aller Fälle – in der Ansicht für Ratsuchende nichts
  A.klick(A.d.querySelector('#appnav [data-ansicht="start"]')); await warte(20);
  check('[ansicht-rs-leck] Gegenprobe: Berater-Startseite „Fälle“ zeigt B mit Frist und Status', !A.$('bwStart').hidden && LECK.test(A.$('bwStart').textContent) && A.$('bwStart').textContent.includes(B_FRIST) && !!A.$('bwStart').querySelector('.bw-st'), A.$('bwStart').textContent.slice(0, 300));
  {
    const m0 = Object.assign({}, A.mem); delete m0['lotse.fristTag'];
    const G = starte(html, m0); await geladen(G); await bis(() => G.w.SoloBeratung.an()); await bis(() => !!G.$('friStart'), 2000);
    check('[ansicht-rs-leck] Gegenprobe: Beratungsmodus, Neustart: Frist-Hinweis nennt „Fall: Klient Zyxwq“', !!G.$('friStart') && /Klient Zyxwq/.test(G.$('friStart').textContent), G.$('friStart') && G.$('friStart').textContent);
    G.w.close();
  }
  // Altstand für die Neustart-Prüfungen: Ansicht an, zwei Vorgänge, keine PIN (so nicht mehr herstellbar, aber möglich aus älteren Fassungen)
  const memAlt = Object.assign({}, A.mem, { 'lotse.rsAnsicht': '1' }); delete memAlt['lotse.fristTag'];
  // ---------- [ansicht-rs-pin] Ansicht für Ratsuchende einschalten: zwei Vorgänge ohne PIN → erst PIN festlegen ----------
  const PIN0 = '482915';
  A.w.__solo.unterseite('einst', 'fach'); await warte(10);
  A.klick(A.$('rsAnBtn')); await warte(100);
  check('[ansicht-rs-pin] zwei Vorgänge ohne PIN: Ansicht noch aus, Feld „PIN festlegen“ offen mit Hinweis', A.mem['lotse.rsAnsicht'] !== '1' && !!A.$('vgPin1') && sichtbar(A.$('vgPin1')) && /mehrere Vorgänge/.test(A.$('es-sicher').textContent), A.$('es-sicher').textContent.slice(0, 300));
  A.$('vgPin1').value = PIN0; A.$('vgPin2').value = PIN0;
  A.$('vgPin1').closest('form').dispatchEvent(new A.w.Event('submit', { cancelable: true }));
  await bis(() => A.mem['lotse.rsAnsicht'] === '1', 15000); await warte(200);
  check('[ansicht-rs-pin] nach dem PIN-Festlegen ist die Ansicht sofort an', A.mem['lotse.rsAnsicht'] === '1' && /"pin"/.test(A.mem['lotse.vorgaenge'] || ''));
  check('[ansicht-rs-leck] Ansicht an (gespeichert), A bleibt offen', A.mem['lotse.rsAnsicht'] === '1' && offenA());
  A.klick(A.d.querySelector('#appnav [data-ansicht="start"]')); await warte(20);
  check('[ansicht-rs-leck] Startseite in der Ansicht: „Fälle“ leer und versteckt (keine Namen, Fristen, Status anderer Fälle), Kacheln da', A.$('bwStart').hidden && A.$('bwStart').childNodes.length === 0 && !A.d.documentElement.classList.contains('ber-an') && sichtbar(A.$('goLeistungen')));
  const funde = [];
  await alleSeiten(A, (s) => { const x = domAlles(A); const m = x.match(LECK); if (m || x.includes(B_FRIST)) funde.push(s + ': …' + x.slice(Math.max(0, x.search(LECK) - 60), x.search(LECK) + 40)); });
  check('[ansicht-rs-leck] alle Seiten: kein Name, keine Frist, kein Widerspruch von B im DOM (Text und Attribute)', funde.length === 0, funde);
  // Suche
  A.$('suFeld').value = 'Zyxwq'; A.$('suFeld').dispatchEvent(new A.w.Event('input', { bubbles: true })); await warte(20);
  const su1 = A.$('suTreffer') ? A.$('suTreffer').textContent : '';
  A.$('suFeld').value = 'Qwzfrist'; A.$('suFeld').dispatchEvent(new A.w.Event('input', { bubbles: true })); await warte(20);
  const su2 = A.$('suTreffer') ? A.$('suTreffer').textContent : '';
  check('[ansicht-rs-leck] Suche: kein Treffer mit Daten von B', !LECK.test(su1) && !su2.includes(B_FRIST), [su1.slice(0, 200), su2.slice(0, 200)]);
  A.$('suFeld').value = ''; A.$('suFeld').dispatchEvent(new A.w.Event('input', { bubbles: true }));
  // Kein Weg in B: jeden Knopf in „Mein Ordner“ (außer Weitergabe/Teilen und Löschen-Rückfragen) und der Fristen-Seite antippen
  for (const [a, u] of [['ordner', ''], ['ordner', 'fristen']]) {
    A.w.__solo.unterseite(a, u); await warte(20);
    const kn = [...A.d.querySelectorAll('#v-ordner button')].filter((b) => sichtbar(b) && !/loesch|Loesch|kwDatei|kwAusDatei|teilen|Teilen|vgGSperren|fri.*(weg|entf)/i.test(b.id + ' ' + b.className));
    for (const b of kn) { if (A.d.body.contains(b) && sichtbar(b)) { A.klick(b); await warte(5); } }
    await warte(20);
  }
  check('[ansicht-rs-leck] Knöpfe in „Mein Ordner“ und Fristen: A bleibt offen, B nie geöffnet', offenA(), A.$('miete').value);
  // Neustart in der Ansicht für Ratsuchende mit neuem Tageshinweis (lotse.fristTag fehlt): Frist-Hinweis ohne B, „Ansehen“ öffnet B nicht
  {
    const m1 = memAlt;
    const R = starte(html, m1, LECK); await geladen(R); await warte(150);
    check('[ansicht-rs-zustand] Neustart: beim Start blitzt nichts von B auf (vom ersten Zeichnen an beobachtet)', R.gesehen.length === 0, R.gesehen);
    const RA = starte(html, Object.assign({}, m1), LECK, true); await bis(() => RA.mem['lotse.rsAnsicht'] === '1' && RA.d.getElementById('setHaushalte'), 3000); await warte(400);
    check('[ansicht-rs-zustand] Neustart mit App-Speicher (asynchron, Ansicht wird zuletzt gelesen): nichts von B blitzt auf', RA.gesehen.length === 0 && !LECK.test(domAlles(RA)), RA.gesehen);
    check('[ansicht-rs-zustand] App-Speicher: keine Skriptfehler', RA.errors.length === 0, RA.errors);
    RA.w.close();
    const st = R.$('friStart');
    check('[ansicht-rs-leck] Neustart in der Ansicht: Frist-Hinweis nennt B nicht (kein „Fall: …“, keine Frist von B)', !st || (!LECK.test(st.textContent) && !st.textContent.includes(B_FRIST)), st && st.textContent);
    if (st) { for (const b of [...st.querySelectorAll('button')]) { if (R.d.body.contains(b)) { R.klick(b); await warte(10); } } }
    check('[ansicht-rs-leck] Neustart: Knöpfe des Frist-Hinweises öffnen B nicht', vg(R).aktiv === idA, aktivName(R));
    const f2 = []; await alleSeiten(R, (s) => { const x = domAlles(R); if (LECK.test(x) || x.includes(B_FRIST)) f2.push(s); });
    check('[ansicht-rs-leck] Neustart: alle Seiten ohne Daten von B', f2.length === 0, f2);
    // [ansicht-rs-pin] Altstand ohne PIN, zwei Vorgänge: kein Rückweg – weder Knopf noch Verlauf zurück noch Adresse
    R.w.__solo.unterseite('einst', ''); await warte(10);
    R.klick(R.$('rsZurueck')); await warte(30);
    check('[ansicht-rs-pin] Rückweg ohne PIN bei zwei Vorgängen gesperrt, mit Erklärung', R.mem['lotse.rsAnsicht'] === '1' && !R.w.SoloBeratung.an() && !!R.$('rsZurueckMsg') && /keine PIN/.test(R.$('rsZurueckMsg').textContent), R.$('rsZurueckMsg') && R.$('rsZurueckMsg').textContent);
    for (let i = 0; i < 3; i++) { R.w.history.back(); await warte(60); }
    R.w.location.hash = '#einst'; await warte(60);
    try { R.w.__solo.unterseite('einst', 'fach'); } catch (e) { /* Seite verborgen */ } await warte(20);
    const f3 = []; await alleSeiten(R, (sx) => { const x = domAlles(R); if (LECK.test(x) || x.includes(B_FRIST)) f3.push(sx); });
    check('[ansicht-rs-pin] Verlauf zurück, Adresse, Unterseite „Für Fachkräfte“: Ansicht bleibt, nichts von B, kein Berater-Knopf', R.mem['lotse.rsAnsicht'] === '1' && f3.length === 0 && !sichtbar(R.$('rsAnBtn')) && !sichtbar(R.$('plEntfernen')) && !sichtbar(R.$('beratungBtn')), f3);
    // ---------- [ansicht-rs-sicher] ----------
    R.w.__solo.unterseite('einst', 'sicher'); await warte(20);
    const S = '[ansicht-rs-sicher] ';
    const da = ['vgPinSchalter', 'vgPinAendern', 'vgTage', 'clear2', 'vgAlle', 'vgAngebot', 'vgGSperrenEins'].filter((id) => sichtbar(R.$(id)));
    check(S + 'keine PIN festlegen/ändern/ausschalten, kein automatisches Löschen, kein Löschen, kein Einzel-Sperren', da.length === 0, da);
    check(S + 'Löschen-Gruppe ganz ausgeblendet', !sichtbar(R.d.querySelector('.loesch-gruppe')));
    R.w.__solo.zeige ? R.w.__solo.zeige('leistungen') : R.klick(R.$('goLeistungen')); await warte(30);
    check(S + '„Angaben löschen“ im Check ausgeblendet', !sichtbar(R.$('clearLink')));
    check(S + 'keine Skriptfehler', R.errors.length === 0, R.errors);
    R.w.close();
  }
  // ---------- Rückweg: B unverändert da ----------
  A.w.__solo.unterseite('einst', ''); await warte(10);
  A.klick(A.$('rsZurueck')); await warte(20);
  check('[ansicht-rs-pin] Rückweg mit PIN: fragt die PIN', sichtbar(A.$('rsPinForm')));
  A.$('rsPin').value = PIN0; A.$('rsPinForm').dispatchEvent(new A.w.Event('submit', { cancelable: true }));
  await bis(() => A.mem['lotse.rsAnsicht'] === '0', 15000); await warte(50);
  A.w.__solo.unterseite('ordner', ''); await warte(30);
  check('[ansicht-rs-leck] Rückweg: Beratungsmodus, B wieder in der Liste', A.w.SoloBeratung.an() && LECK.test(A.$('setHaushalte').textContent));
  A.klick(A.d.querySelector('#appnav [data-ansicht="start"]')); await warte(20);
  check('[ansicht-rs-leck] Rückweg: „Fälle“ zeigt B wieder mit seiner Frist (nichts verloren)', !A.$('bwStart').hidden && LECK.test(A.$('bwStart').textContent) && A.$('bwStart').textContent.includes(B_FRIST));
  A.w.__solo.unterseite('ordner', ''); await warte(20);
  A.klick(A.d.querySelector('[data-vg-name="' + B_NAME + '"]')); await warte(100);
  A.w.__solo.unterseite('ordner', 'fristen'); await warte(30);
  check('[ansicht-rs-leck] Rückweg: Frist von B erhalten (B öffnen → Fristen)', A.$('ordnerFristen').textContent.includes(B_FRIST));
  A.w.__solo.unterseite('ordner', ''); await warte(20); A.klick(A.d.querySelector('[data-vg-name="Klient Alpha"]')); await warte(100);
  // Rückfrage „Alles auf diesem Gerät löschen“ nennt die Lizenz (gültig gespeichert)
  const rueckfrage = async (X) => { X.w.__solo.unterseite('einst', 'sicher'); await warte(20); const b = X.$('vgAlle'); if (!b) return null; X.klick(b); await warte(10); const f = X.$('loeschFrage'); const t = f ? f.textContent : null; const nein = X.$('loeschNein'); if (nein) X.klick(nein); return t; };
  const t1 = await rueckfrage(A);
  check('[ansicht-rs-sicher] Beratungsansicht: „Alles löschen“ sichtbar, Rückfrage nennt die Lizenz', !!t1 && /Lizenz für Fachkräfte ist weg/.test(t1), t1);
  check('[ansicht-rs-leck] keine Skriptfehler', A.errors.length === 0, A.errors);
  {
    const X = starte(html, { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.profi': T.abgelaufen }); await geladen(X); await warte(30);
    const t2 = await rueckfrage(X);
    check('[ansicht-rs-sicher] abgelaufene Lizenz gespeichert: Rückfrage nennt die Lizenz trotzdem', !!t2 && /Lizenz für Fachkräfte ist weg/.test(t2), t2);
    const Y = starte(html, { 'lotse.ack': '1', 'lotse-lang': 'de' }); await geladen(Y); await warte(30);
    const t3 = await rueckfrage(Y);
    check('[ansicht-rs-sicher] ohne Lizenz: Rückfrage nennt alles, aber keine Lizenz', !!t3 && /alle Vorgänge/.test(t3) && !/Lizenz/.test(t3), t3);
  }
  // Mit PIN: in der Ansicht für Ratsuchende nur „Jetzt sperren“, PIN bleibt gleich
  {
    const P = starte(html, { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.beratung': '1', 'lotse.profi': T.gueltig });
    await geladen(P); await bis(() => P.w.SoloBeratung.an());
    P.w.__solo.unterseite('einst', 'sicher'); await warte(10);
    P.klick(P.$('vgPinSchalter')); await warte(10);
    P.$('vgPin1').value = '482915'; P.$('vgPin2').value = '482915';
    P.$('vgPin1').closest('form').dispatchEvent(new P.w.Event('submit', { cancelable: true }));
    await bis(() => P.$('vgPinSchalter') && P.$('vgPinSchalter').getAttribute('aria-checked') === 'true', 15000);
    const pinVor = JSON.parse(P.mem['lotse.vorgaenge']).pin;
    P.w.__solo.unterseite('einst', 'fach'); await warte(10);
    P.klick(P.$('rsAnBtn')); await warte(200);
    P.w.__solo.unterseite('einst', 'sicher'); await warte(20);
    const knopfT = [...P.d.querySelectorAll('#setSicher button')].filter(sichtbar).map((b) => b.textContent.trim());
    check('[ansicht-rs-sicher] mit PIN: nur „Jetzt sperren“, kein Schalter, kein „PIN ändern“', knopfT.includes('Jetzt sperren') && !sichtbar(P.$('vgPinSchalter')) && !sichtbar(P.$('vgPinAendern')), knopfT);
    check('[ansicht-rs-sicher] mit PIN: PIN unverändert', JSON.stringify(JSON.parse(P.mem['lotse.vorgaenge']).pin) === JSON.stringify(pinVor));
    check('[ansicht-rs-sicher] mit PIN: keine Skriptfehler', P.errors.length === 0, P.errors);
  }
  // ---------- [ansicht-rs-sicher] Erinnerungs-Schalter (nur in der App): in der Ansicht für Ratsuchende weder sichtbar noch bedienbar ----------
  {
    const F = new JSDOM('<!doctype html><body><button id="friHinweisBtn"></button><button id="friPushBtn" hidden></button><p id="friPushWeb"></p><p id="friPushMsg"></p></body>', { runScripts: 'outside-only' });
    F.window.eval(fs.readFileSync(path.join(__dirname, '..', 'src', 'fristen.js'), 'utf8'));
    const FO = F.window.FristenOrdner, mem2 = {}, plan = [];
    let nl = true;
    FO.speicherOrt({ laden: (cb) => cb(null), schreiben: (t, cb) => cb(null) });
    FO.init({ t: (k) => k, lang: () => 'de', datum: () => '', roh: { get: (k, cb) => cb(mem2[k] == null ? null : mem2[k]), set: (k, v) => { mem2[k] = v; }, remove: (k) => { delete mem2[k]; } },
      alle: () => [], mitteilung: () => ({ checkPermissions: () => Promise.resolve({ display: 'granted' }), requestPermissions: () => Promise.resolve({ display: 'granted' }), schedule: (o) => { plan.push(o); return Promise.resolve(); }, cancel: () => Promise.resolve(), getPending: () => Promise.resolve({ notifications: [] }) }), nurLesen: () => nl });
    await warte(30);
    const pb = F.window.document.getElementById('friPushBtn');
    check('[ansicht-rs-sicher] Erinnerungs-Schalter in der Ansicht für Ratsuchende ausgeblendet (App)', pb.hidden === true);
    pb.dispatchEvent(new F.window.MouseEvent('click', { bubbles: true })); await warte(20);
    check('[ansicht-rs-sicher] Erinnerungs-Schalter: Tippen ändert nichts', !('lotse.fristPush' in mem2), mem2);
    nl = false; FO.sprache(); await warte(10);
    check('[ansicht-rs-sicher] Gegenprobe: ohne die Ansicht erscheint der Schalter in der App', pb.hidden === false);
  }
  // ---------- [ansicht-rs-pin] Ein Vorgang (keine fremden Daten): ohne PIN an und ohne PIN zurück ----------
  {
    const E = starte(html, { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.beratung': '1', 'lotse.profi': T.gueltig });
    await geladen(E); await bis(() => E.w.SoloBeratung.an());
    E.w.__solo.unterseite('einst', 'fach'); await warte(10);
    check('[ansicht-rs-pin] Erklärung am Knopf ehrlich: PIN nötig bei mehreren Vorgängen, ohne PIN nur bei einem', /mehrere Vorgänge/.test(E.$('es-fach').textContent) && /nur einem Vorgang/.test(E.$('es-fach').textContent));
    E.klick(E.$('rsAnBtn')); await warte(200);
    check('[ansicht-rs-pin] ein Vorgang ohne PIN: Ansicht sofort an', E.mem['lotse.rsAnsicht'] === '1' && !/"pin"/.test(E.mem['lotse.vorgaenge'] || ''));
    E.w.__solo.unterseite('einst', ''); await warte(10);
    E.klick(E.$('rsZurueck')); await warte(50);
    check('[ansicht-rs-pin] ein Vorgang ohne PIN: Rückweg ohne PIN', E.mem['lotse.rsAnsicht'] === '0' && E.w.SoloBeratung.an());
    check('[ansicht-rs-pin] keine Skriptfehler', E.errors.length === 0, E.errors);
  }
  // ---------- [ansicht-rs-zustand] Zustandstabelle, mit PIN ----------
  {
    const Z = '[ansicht-rs-zustand] ', PIN = '482915';
    const m = { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.beratung': '1', 'lotse.profi': T.gueltig };
    const S = starte(html, m);
    await geladen(S); await bis(() => S.w.SoloBeratung.an());
    await vorgangAnlegen(S, 'Klient Alpha'); await vorgangAnlegen(S, B_NAME);
    S.w.FristenOrdner.hinzu({ art: 'eigen', titel: B_FRIST, bis: tagIn(7), quelle: 'hand' }); await warte(20);
    S.w.__solo.unterseite('ordner', ''); await warte(20);
    S.klick(S.d.querySelector('[data-vg-name="Klient Alpha"]')); await bis(() => aktivName(S) === 'Klient Alpha');
    S.w.__solo.unterseite('einst', 'sicher'); await warte(10);
    S.klick(S.$('vgPinSchalter')); await warte(10);
    S.$('vgPin1').value = PIN; S.$('vgPin2').value = PIN;
    S.$('vgPin1').closest('form').dispatchEvent(new S.w.Event('submit', { cancelable: true }));
    await bis(() => S.$('vgPinSchalter') && S.$('vgPinSchalter').getAttribute('aria-checked') === 'true', 15000);
    S.w.__solo.unterseite('einst', 'fach'); await warte(10);
    S.klick(S.$('rsAnBtn')); await warte(200);
    const zeile = [];
    const pruefe = async (X, ereignis) => {
      const f = [];
      if (X.mem['lotse.rsAnsicht'] !== '1') f.push('Ansicht aus (gespeichert ' + X.mem['lotse.rsAnsicht'] + ')');
      if (X.w.SoloBeratung.an()) f.push('Beratungsmodus an');
      await alleSeiten(X, (sx) => { const x = domAlles(X); if (LECK.test(x) || x.includes(B_FRIST)) f.push('B sichtbar: ' + sx); });
      X.w.__solo.unterseite('einst', 'sicher'); await warte(20);
      ['vgPinSchalter', 'vgPinAendern', 'vgTage', 'clear2', 'vgAlle', 'vgFotos'].forEach((id) => { if (sichtbar(X.$(id))) f.push('Knopf ' + id); });
      if (sichtbar(X.d.querySelector('.loesch-gruppe'))) f.push('Löschen-Gruppe');
      X.w.__solo.unterseite('einst', 'erinnern'); await warte(10);
      if (sichtbar(X.$('friPushBtn'))) f.push('Erinnerungs-Schalter');
      X.w.__solo.unterseite('einst', ''); await warte(10);
      if (!sichtbar(X.$('rsZurueck'))) f.push('kein Rückweg');
      zeile.push(ereignis + ': ' + (f.length ? f.join(', ') : 'ok'));
      check(Z + ereignis + ': Ansicht bleibt, nichts von B, keine PIN-/Lösch-Knöpfe, kein Erinnerungs-Schalter', f.length === 0, f);
    };
    const entsperren = async (X) => {
      await bis(() => X.$('vgPinEin'), 4000);
      check(Z + 'Sperrbildschirm: kein „PIN vergessen → Alles löschen“', !!X.$('vgVergessen') && !sichtbar(X.$('vgVergessen')));
      X.$('vgPinEin').value = PIN; X.$('vgPinEin').form.dispatchEvent(new X.w.Event('submit', { bubbles: true, cancelable: true }));
      await bis(() => !X.$('vgSperre') || X.$('vgSperre').hidden, 15000); await warte(100);
    };
    await pruefe(S, 'Ansicht an');
    Object.defineProperty(S.d, 'hidden', { value: false, configurable: true }); S.d.dispatchEvent(new S.w.Event('visibilitychange')); await warte(30);
    await pruefe(S, 'Hintergrund/Vordergrund');
    S.w.__solo.lang('en'); await warte(30); S.w.__solo.lang('de'); await warte(30);
    await pruefe(S, 'Sprachwechsel');
    const echt = S.w.Date.now; S.w.Date.now = () => echt.call(S.w.Date) - 3 * 864e5;
    S.d.dispatchEvent(new S.w.Event('visibilitychange')); S.d.dispatchEvent(new S.w.Event('soloprofi')); await warte(30);
    check(Z + 'Vorbedingung: Uhr −3 Tage → Lizenz gilt nicht mehr', !S.w.SoloProfi.frei());
    await pruefe(S, 'Uhr −3 Tage');
    S.w.Date.now = echt; S.d.dispatchEvent(new S.w.Event('visibilitychange')); await warte(20);
    // Empfang über „Öffnen mit“ (App): kurzer Hinweis, kein neuer Vorgang
    const vorher = vg(S) ? vg(S).liste.length : 0;
    S.w.Weitergabe.nativInit({ app: { addListener() {} }, fs: { readFile: () => Promise.resolve({ data: 'x' }) }, ios: false, zeigen() {}, merker: null });
    const ok = await S.w.Weitergabe.nativOeffnen('content://anbieter/datei.solo');
    check(Z + 'Empfang: Hinweis „In dieser Ansicht lässt sich keine SoLo-Datei öffnen …“, nichts geöffnet, kein neuer Vorgang', ok === false && (S.w.__alerts || []).some((x) => /In dieser Ansicht lässt sich keine SoLo-Datei öffnen/.test(x)) && (vg(S) ? vg(S).liste.length : 0) === vorher, S.w.__alerts);
    await pruefe(S, 'Empfang');
    S.w.SoloProfi.entfernen(); await warte(50);
    await pruefe(S, 'Lizenz entfernt');
    check(Z + 'keine Skriptfehler (Sitzung)', S.errors.length === 0, S.errors);
    // Neustart, Lizenz abgelaufen gespeichert, PIN-Sperrbildschirm
    const m2 = Object.assign({}, S.mem, { 'lotse.profi': T.abgelaufen });
    const R2 = starte(html, m2); await geladen(R2); await entsperren(R2);
    await pruefe(R2, 'Neustart, Lizenz abgelaufen');
    // Neustart ohne Lizenz → Rückweg mit PIN → Privatansicht
    const R3 = starte(html, Object.assign({}, S.mem)); await geladen(R3); await entsperren(R3);
    await pruefe(R3, 'Neustart ohne Lizenz');
    R3.w.__solo.unterseite('einst', ''); await warte(10);
    R3.klick(R3.$('rsZurueck')); await warte(20);
    check(Z + 'Rückweg fragt die PIN', sichtbar(R3.$('rsPinForm')) && R3.mem['lotse.rsAnsicht'] === '1');
    // [pin-pruefen-zaehler] 5 falsche PINs: Wartezeit wie beim Entsperren, Zähler gespeichert und nach Neustart wirksam
    for (let i = 0; i < 5; i++) {
      R3.$('rsPinMsg').textContent = '';
      R3.$('rsPin').value = '13579' + i; R3.$('rsPinForm').dispatchEvent(new R3.w.Event('submit', { cancelable: true }));
      await bis(() => R3.$('rsPinMsg').textContent !== '', 15000);
    }
    check('[pin-pruefen-zaehler] nach 5 Fehlversuchen: Wartezeit angezeigt, Knopf gesperrt', /Sekunden|warten/i.test(R3.$('rsPinMsg').textContent) && R3.$('rsPinOk').disabled, R3.$('rsPinMsg').textContent);
    await bis(() => /"fehl":5/.test(R3.mem['lotse.vorgaenge'] || ''), 5000);
    check('[pin-pruefen-zaehler] Zähler im Speicher (wie beim Entsperren)', /"fehl":5/.test(R3.mem['lotse.vorgaenge'] || ''));
    {
      const R4 = starte(html, Object.assign({}, R3.mem)); await geladen(R4); await bis(() => R4.$('vgPinEin'), 4000);
      R4.$('vgPinEin').value = PIN; R4.$('vgPinEin').form.dispatchEvent(new R4.w.Event('submit', { bubbles: true, cancelable: true }));
      await bis(() => R4.$('vgSperreMsg').textContent !== '' && R4.$('vgSperreMsg').textContent !== 'Bitte warten …', 5000);
      check('[pin-pruefen-zaehler] nach Neustart: Sperrbildschirm verlangt die Wartezeit, auch mit richtiger PIN', !sichtbar(R4.$('vgSperre')) === false && /Sekunden|warten/i.test(R4.$('vgSperreMsg').textContent), R4.$('vgSperreMsg').textContent);
      check('[ansicht-rs-sicher] Sperrbildschirm in der Ansicht: Hinweis „Dieses Gerät gehört der Beratungsstelle“, kein „PIN vergessen“', sichtbar(R4.$('vgSperreRs')) && /gehört der Beratungsstelle/.test(R4.$('vgSperreRs').textContent) && !sichtbar(R4.$('vgVergessen')));
      R4.w.close();
    }
    // Wartezeit vorbei (Uhr und Laufzeituhr vorgestellt), dann richtige PIN
    const jetzt0 = R3.w.Date.now.bind(R3.w.Date), perf0 = R3.w.performance.now.bind(R3.w.performance);
    R3.w.Date.now = () => jetzt0() + 31000; R3.w.performance.now = () => perf0() + 31000;
    await warte(50); R3.$('rsPinOk').disabled = false;
    R3.$('rsPin').value = PIN; R3.$('rsPinForm').dispatchEvent(new R3.w.Event('submit', { cancelable: true }));
    await bis(() => R3.mem['lotse.rsAnsicht'] === '0', 15000); await warte(50);
    R3.w.__solo.unterseite('ordner', ''); await warte(30);
    check(Z + 'Rückweg ohne Lizenz: Privatansicht (Beratungsmodus aus, gespeichert), B wieder da', R3.mem['lotse.rsAnsicht'] === '0' && !R3.w.SoloBeratung.an() && R3.mem['lotse.beratung'] === '0' && LECK.test(R3.$('setHaushalte').textContent), { rs: R3.mem['lotse.rsAnsicht'], b: R3.mem['lotse.beratung'] });
    check(Z + 'keine Skriptfehler (Neustarts)', R2.errors.length === 0 && R3.errors.length === 0, R2.errors.concat(R3.errors));
    console.log('Zustandstabelle Ansicht für Ratsuchende:\n  ' + zeile.join('\n  '));
  }
  console.log((fehler ? 'FEHLER' : 'OK') + ' [ansicht-rs-leck] Ansicht für Ratsuchende ohne fremde Vorgänge: ' + (n - fehler) + '/' + n);
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
