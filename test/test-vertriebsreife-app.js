// Vertriebsreife-Prüfung App 12.12.2026: Funde 1–8 in der Oberfläche, für alle drei Fassungen (Start, Voll, SoLo Pflege & Rente).
//  1 (Recht ROT) Pflege-Widerspruch ohne Profi-Lizenz in allen Fassungen nur fristwahrend, ohne Begründung, Punkte und Ziel-Pflegegrad; Höherstufung
//    als reiner Antrag; Liste für die Beratung. Beratungsmodus MIT gültiger Profi-Lizenz: Begründung wie bisher.
//  2 Start-Version: einmaliger Hinweis auf gespeicherte Angaben ausgeblendeter Bereiche, „Behalten“ / „Löschen“ (mit Rückfrage)
//  3 FAQ „Sind meine Daten sicher?“: Satz zum Handywechsel (keine Cloud, neu eingeben, SoLo-Datei der Beratung) in allen Sprachen
//  4 Nicht mehr lesbare Werte (Geräteschlüssel neu): einmalige Meldung
//  5 Alte unverschlüsselte SoLo-Datei: Warnung in der Vorschau
//  6 SoLo Pflege & Rente: kein Feld „Profi-Lizenz“
//  7 Profi-Lizenz: zurückgestellte Uhr → nicht aktiv, Hinweis; Lizenznummer auf dem Blatt für den Klienten (Beratungsmodus)
//  8 „Alles auf diesem Gerät löschen“ entfernt auch lotse.fristPushTage
// Aufruf: node test/test-vertriebsreife-app.js
'use strict';
const { JSDOM } = require('jsdom');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const { render, LANGS } = require(path.join(ROOT, 'scripts', 'build.js'));
const { testLizenzen, webcrypto } = require('./profi-testlizenz.js');
const G = require('../src/geraet.js');

let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER ' + name, info !== undefined ? JSON.stringify(info).slice(0, 500) : ''); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 10));
const bis = async (fn, ms) => { const ende = Date.now() + (ms || 4000); while (Date.now() < ende) { try { if (fn()) return true; } catch (e) { /* noch nicht */ } await warte(20); } try { return !!fn(); } catch (e) { return false; } };
const FASSUNGEN = [['Start', { variante: 'solo', umfang: 'start' }], ['Voll', { variante: 'solo', umfang: 'voll' }], ['Pflege', { variante: 'pflege' }]];
const i18n = (b) => new Function(b.i18n.replace('if (typeof module !== "undefined") module.exports = I18N;', '') + '; return { I18N, E: typeof I18N_EINFACH !== "undefined" ? I18N_EINFACH : {} };')();

// Kleinste IndexedDB-Nachbildung für src/geraet.js (wie test/test-sicherheit-dom.js)
function fakeIdb(ablage) {
  const ev = (o, name) => setTimeout(() => { if (o[name]) o[name](); }, 0);
  return { open() {
    const anf = {};
    setTimeout(() => {
      const db = { objectStoreNames: ablage.stores, createObjectStore(nm) { ablage.stores.push(nm); ablage.daten[nm] = ablage.daten[nm] || new Map(); },
        transaction(nm) { const tx = {}, st = ablage.daten[nm]; let offen = 0; const fertig = () => { if (--offen === 0) ev(tx, 'oncomplete'); };
          tx.objectStore = () => ({ get(k) { offen++; const r = {}; setTimeout(() => { r.result = st.get(k); if (r.onsuccess) r.onsuccess(); fertig(); }, 0); return r; }, put(v, k) { offen++; st.set(k, v); setTimeout(fertig, 0); return {}; } });
          return tx; }, close() {} };
      anf.result = db; if (!ablage.stores.length && anf.onupgradeneeded) anf.onupgradeneeded(); if (anf.onsuccess) anf.onsuccess();
    }, 0);
    return anf;
  } };
}
function app(html, mem, opt) {
  opt = opt || {};
  const errors = [];
  const ls = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; }, key: (i) => Object.keys(mem)[i], get length() { return Object.keys(mem).length; } };
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {}; w.print = function () {};
      w.confirm = () => (opt.confirm ? opt.confirm() : true);
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w, 'localStorage', { value: ls, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      if (opt.idb) Object.defineProperty(w, 'indexedDB', { value: opt.idb, configurable: true });
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
    }
  });
  const w = dom.window, d = w.document;
  return { w, d, $: (id) => d.getElementById(id), errors, mem, klick: (el) => el && el.dispatchEvent(new w.MouseEvent('click', { bubbles: true })) };
}
const aendern = (a, el) => { el.dispatchEvent(new a.w.Event('change', { bubbles: true })); };
const oeffnePk = async (a) => { a.$('goBriefe').click(); await warte(10); a.$('brief-pk').click(); await warte(10); if (a.$('elSelbst')) a.$('elSelbst').click(); await warte(20); };

(async () => {
  const T = await testLizenzen();
  for (const [name, opt] of FASSUNGEN) {
    const N = (x) => name + ': ' + x;
    const b = render(opt), html = b.html, { I18N, E } = i18n(b), DE = I18N.de;
    const sie = name === 'Pflege';

    // ---------- Fund 1: Pflege-Widerspruch ohne Profi-Lizenz ----------
    {
      const a = app(html, { 'lotse.ack': '1', 'lotse-lang': 'de' }); await warte(60);
      await oeffnePk(a);
      a.$('pf-name').value = 'Erika Muster'; a.$('pf-datum').value = new Date(Date.now() - 5 * 864e5).toISOString().slice(0, 10);
      a.$('pf-art-w').checked = true; aendern(a, a.$('pf-art-w')); await warte(10);
      a.$('pf-wid-plus').click(); await warte(10);
      const z = a.$('pf-wid-liste').lastElementChild; z.querySelector('textarea').value = 'Sie braucht jeden Morgen Hilfe beim Waschen.';
      const sel = z.querySelectorAll('select'); sel[sel.length - 1].value = '2';
      a.$('pf-wid-mach').click(); await warte(20);
      const brief = a.$('pf-wid-text').value;
      ok(N('[vr-pflege-privat] Widerspruch fristwahrend, ohne Begründung, Punkte, Ziel-Pflegegrad'), /hiermit lege ich Widerspruch/.test(brief) && /Die Begründung reiche ich nach\./.test(brief) && !/Begründung:|Waschen|Pflegegrad \d|zu niedrig|Punkte|Modul/.test(brief), brief);
      ok(N('[vr-pflege-privat] Hinweis „noch keine Begründung … Beratungsstelle“, kein errechneter Pflegegrad'), /noch keine Begründung/.test(a.$('pf-frist').textContent) && /Beratungsstelle/.test(a.$('pf-frist').textContent) && !/ergäbe|Punkte-Rechnung/.test(a.$('pf-frist').textContent), a.$('pf-frist').textContent);
      ok(N('[vr-pflege-privat] Knopf „Liste für die Beratung“, Haken „In die Liste für die Beratung aufnehmen“'), !a.$('pf-ber-mach').hidden && /In die Liste für die Beratung aufnehmen/.test(z.textContent));
      ok(N('[vr-pflege-privat] Anrede: ' + (sie ? 'Sie' : 'Du')), sie ? /^Beschreiben Sie bei jeder Bewertung in eigenen Worten.*Liste für die Beratung/.test(a.$('pf-art-text').textContent) : /^Beschreibe bei jeder Bewertung in eigenen Worten.*Liste für die Beratung/.test(a.$('pf-art-text').textContent), a.$('pf-art-text').textContent);
      a.$('pf-ber-mach').click(); await warte(20);
      const liste = a.$('pf-ber-text').value;
      ok(N('[vr-pflege-privat] Liste für die Beratung mit eigener Beschreibung und richtigem App-Namen'), liste.includes('Waschen') && new RegExp('Erstellt mit ' + (sie ? 'SoLo Pflege & Rente' : 'SoLo') + ' am').test(liste) && !/Punkte|ergäbe/.test(liste), liste.slice(0, 400));
      a.$('pf-art-h').checked = true; aendern(a, a.$('pf-art-h')); await warte(10);
      a.$('pf-wid-mach').click(); await warte(20);
      const antrag = a.$('pf-wid-text').value;
      ok(N('[vr-pflege-privat] Höherstufung als reiner Antrag'), /Antrag auf Höherstufung des Pflegegrades/.test(antrag) && !/Folgendes hat sich verändert|Waschen|Pflegegrad \d/.test(antrag), antrag);
      ok(N('[vr-pflege-privat] Höherstufung: ' + (sie ? 'Sie' : 'Du') + '-Text'), sie ? /^Beschreiben Sie bei jeder Bewertung, was sich/.test(a.$('pf-art-text').textContent) : /^Beschreibe bei jeder Bewertung, was sich/.test(a.$('pf-art-text').textContent), a.$('pf-art-text').textContent);
      // Einfache Sprache: Du-Fassung (SoLo) bzw. Sie-Fassung (Pflege)
      if (a.w.PruefpaketEinfach) {
        const t = a.w.PruefpaketEinfach.text('Beschreibe bei jeder Bewertung, was sich seit der letzten Begutachtung verändert hat und seit wann. Das steht nicht im Antrag, sondern in der Liste für die Beratung.');
        ok(N('[vr-pflege-privat] Text der Höherstufung in ' + (sie ? 'Sie-Form' : 'Du-Form')), sie ? /^Beschreiben Sie/.test(t) : /^Beschreibe/.test(t), t);
      }
      ok(N('Fund 1: keine Skriptfehler'), a.errors.length === 0, a.errors);
      a.w.close();
    }

    // ---------- Fund 6 und 7: Profi-Lizenz ----------
    if (sie) {
      // Entscheidung David 13.12.2026: SoLo Pflege & Rente hat keinen Beratungsmodus und nimmt keine Profi-Lizenz an, auch keine gespeicherte
      const lp = T.html(html);
      const a = app(lp, { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.beratung': '1', 'lotse.profi': T.gueltig }); await warte(150);
      a.d.querySelector('#appnav [data-ansicht="einst"]').click(); await warte(10);
      const pl = a.$('profiLizenz'), fl = a.$('fachLizenzZeile');
      ok(N('[vr-pflege-lizenz] Keine Profi-Lizenz in Pflege: kein Feld, kein Link, gespeicherte Lizenz wirkt nicht, kein Beratungsmodus'), !!pl && pl.hidden && pl.classList.contains('var-aus') && !!fl && (fl.hidden || fl.classList.contains('var-aus')) && !a.w.SoloProfi.frei() && !a.w.SoloProfi.aktiv() && !a.w.SoloBeratung.an());
      a.w.close();
    } else {
      const lhtml = T.html(html);
      // Beratungsmodus mit gültiger Lizenz: Pflege-Widerspruch mit Begründung wie bisher, Lizenznummer auf dem Blatt
      const a = app(lhtml, { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.beratung': '1', 'lotse.profi': T.gueltig }); await warte(60);
      ok(N('[vr-pflege-profi] gespeicherte Lizenz gilt im Beratungsmodus'), await bis(() => a.w.SoloProfi.aktiv()));
      await oeffnePk(a);
      a.$('pf-datum').value = new Date(Date.now() - 5 * 864e5).toISOString().slice(0, 10);
      a.$('pf-art-w').checked = true; aendern(a, a.$('pf-art-w')); await warte(10);
      a.$('pf-wid-plus').click(); await warte(10);
      const z = a.$('pf-wid-liste').lastElementChild; z.querySelector('textarea').value = 'Hilfe beim Waschen.'; const sel = z.querySelectorAll('select'); sel[sel.length - 1].value = '2';
      a.$('pf-wid-mach').click(); await warte(20);
      ok(N('[vr-pflege-profi] Beratungsmodus mit Profi-Lizenz: Widerspruch mit Begründung wie bisher'), /Begründung: Folgende Kriterien sind im Gutachten zu niedrig bewertet:/.test(a.$('pf-wid-text').value) && /Waschen/.test(a.$('pf-wid-text').value) && a.$('pf-ber-mach').hidden, a.$('pf-wid-text').value.slice(0, 500));
      // Blatt für den Klienten
      a.d.querySelector('#appnav [data-ansicht="start"]').click(); a.$('goLeistungen').click(); await warte(10);
      a.$('p1').click(); await warte(20);
      a.$('kbOpen').click(); await warte(20);
      const kopf = a.d.querySelector('#kbSeite .kb-kopf');
      ok(N('[vr-lizenz-nr] Blatt für den Klienten nennt die Lizenznummer'), !!kopf && kopf.textContent.includes(DE['kb.d.lizenz'].replace('{nr}', 'TEST-1')), kopf && kopf.textContent);
      ok(N('Fund 7: keine Skriptfehler'), a.errors.length === 0, a.errors);
      a.w.close();
      // Uhr zurückgestellt: zuletzt gesehen 5 Tage in der Zukunft
      const u = app(lhtml, { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.beratung': '1', 'lotse.profi': T.gueltig, 'lotse.profiZeit': String(Date.now() + 5 * 864e5) }); await warte(60);
      await bis(() => u.w.SoloProfi.status().gueltig);
      ok(N('[vr-lizenz-uhr] Uhr zurückgestellt: Lizenz nicht aktiv, Privatansicht'), u.w.SoloProfi.status().gueltig && u.w.SoloProfi.uhrZurueck() && !u.w.SoloProfi.aktiv() && u.w.SoloProfi.nummer() === '');
      u.d.querySelector('#appnav [data-ansicht="einst"]').click(); u.d.querySelector('#einstListe .zeile[data-seite="fach"]').click(); await warte(10);
      ok(N('[vr-lizenz-uhr] Hinweis in „Für Fachkräfte“'), await bis(() => u.$('plStatus').textContent.includes(DE['pl.uhr'])), u.$('plStatus').textContent);
      ok(N('[vr-lizenz-uhr] Zeitmerker wird nicht zurückgesetzt'), Number(u.mem['lotse.profiZeit']) > Date.now() + 4 * 864e5);
      // Zweitprüfung PR #334 (GELB 2): Datum war versehentlich vorgestellt → Lizenz neu einlesen hebt die Sperre auf
      u.$('plCode').value = T.gueltig; u.klick(u.$('plEinlesen'));
      // Uhr zurückgestellt galt als ungültig: der Beratungsmodus war aus (13.12.2026) und wird nach dem Einlesen wieder eingeschaltet
      await bis(() => u.w.SoloProfi.frei()); await warte(10); if (!u.w.SoloBeratung.an()) u.klick(u.$('beratungBtn'));
      ok(N('[vr-lizenz-uhr] Lizenz neu eingelesen: Merker neu, Lizenz wieder aktiv'), await bis(() => u.w.SoloProfi.aktiv()) && Number(u.mem['lotse.profiZeit']) < Date.now() + 60000, u.mem['lotse.profiZeit']);
      u.w.close();
      // Gegenprobe: richtige Uhr, Merker wird gesetzt
      const g = app(lhtml, { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.beratung': '1', 'lotse.profi': T.gueltig }); await warte(60);
      ok(N('[vr-lizenz-uhr] Gegenprobe: richtige Uhr, Lizenz aktiv, Zeit gemerkt'), await bis(() => g.w.SoloProfi.aktiv()) && Math.abs(Number(g.mem['lotse.profiZeit']) - Date.now()) < 60000, g.mem['lotse.profiZeit']);
      g.w.close();
    }

    // ---------- Fund 2: Start-Version, gespeicherte Angaben ausgeblendeter Bereiche ----------
    {
      const daten = { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.schulden': JSON.stringify({ v: 1, liste: [{ g: 'Bank' }] }) };
      const a = app(html, Object.assign({}, daten)); await warte(80);
      const box = a.$('umfDaten');
      if (name === 'Start') {
        ok(N('[vr-umfang-daten] Hinweis über der Ansicht mit „Behalten“ und „Löschen“'), !!box && box.textContent.includes(DE['umf.daten.t']) && !!a.$('umfDatenBehalten') && !!a.$('umfDatenLoeschen') && box.getAttribute('role') === 'status', box && box.textContent);
        a.klick(a.$('umfDatenBehalten')); await warte(10);
        ok(N('[vr-umfang-daten] „Behalten“: Hinweis weg, Daten bleiben, gemerkt'), !a.$('umfDaten') && !!a.mem['lotse.schulden'] && a.mem['lotse.umfangHinweis'] === '1');
        const b2 = app(html, a.mem); await warte(80);
        ok(N('[vr-umfang-daten] Nach „Behalten“ beim nächsten Start kein Hinweis'), !b2.$('umfDaten'));
        b2.w.close();
        // Löschen: Abbrechen der Rückfrage ändert nichts, Bestätigen löscht nur die Daten der Bereiche
        let antwort = false;
        const c = app(html, Object.assign({}, daten, { 'lotse.haushalt': '{"v":1,"e":[1]}', 'lotse.ausziehen': '{"v":1}', 'lotse.pfaendung': JSON.stringify({ art: 'lohn', schritt: 1, netto: '1800', pers: 1, kg: null, kiz: '' }), 'lotse.beratung-haken': '{"a":true}' }), { confirm: () => antwort }); await warte(80);
        c.klick(c.$('umfDatenLoeschen')); await warte(10);
        ok(N('[vr-umfang-daten] Rückfrage abgebrochen: nichts gelöscht, Hinweis bleibt'), !!c.$('umfDaten') && !!c.mem['lotse.schulden'] && !c.mem['lotse.umfangHinweis']);
        antwort = true; c.klick(c.$('umfDatenLoeschen')); await warte(20);
        ok(N('[vr-umfang-daten] „Löschen“: Schulden, Haushalt, Ausziehen weg, Meldung, Einstellung und Sprache bleiben'), !c.mem['lotse.schulden'] && !c.mem['lotse.haushalt'] && !c.mem['lotse.ausziehen'] && c.$('umfDaten').textContent.includes(DE['umf.daten.weg']) && c.mem['lotse-lang'] === 'de' && c.mem['lotse.umfangHinweis'] === '1', Object.keys(c.mem));
        // Zweitprüfung PR #334 (ROT): Zustände im Arbeitsspeicher dürfen beim nächsten Speichern nichts zurückschreiben
        c.w.dispatchEvent(new c.w.Event('pagehide')); c.d.dispatchEvent(new c.w.Event('visibilitychange')); await warte(400);
        const pfd = (() => { try { return JSON.parse(c.mem['lotse.pfaendung'] || 'null'); } catch (e) { return 'kaputt'; } })();
        ok(N('[vr-umfang-daten] nach „Löschen“ und Speichern (pagehide): Pfändung leer, Haushalt, Schulden, Ausziehen, Haken der Schuldnerberatung nicht zurückgeschrieben'), (!pfd || (!pfd.art && !pfd.netto)) && !c.mem['lotse.schulden'] && !c.mem['lotse.haushalt'] && !c.mem['lotse.ausziehen'] && !c.mem['lotse.beratung-haken'], [c.mem['lotse.pfaendung'], Object.keys(c.mem)]);
        ok(N('[vr-umfang-daten] Rückfrage nennt die offenen Vorgänge; Hinweis „Behalten“ sagt, wann die Daten wieder da sind'), /offen/.test(DE['umf.daten.frage']) && /Update/.test(DE['umf.daten.t']) && /eigener PIN/.test(DE['umf.daten.wegGesperrt']));
        ok(N('[vr-umfang-daten] nach dem Löschen Knopf „Verstanden“ mit Fokus'), !!c.$('umfDatenOk') && c.d.activeElement === c.$('umfDatenOk'));
        c.klick(c.$('umfDatenOk')); ok(N('[vr-umfang-daten] „Verstanden“ schließt'), !c.$('umfDaten'));
        ok(N('Fund 2: keine Skriptfehler'), a.errors.length === 0 && c.errors.length === 0, a.errors.concat(c.errors));
        c.w.close();
        // ohne Daten der Bereiche (nur der immer gespeicherte leere Pfändungsstand): kein Hinweis
        const l = app(html, { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.pfaendung': JSON.stringify({ art: '', schritt: 0, netto: '', pers: null, kg: null, kiz: '' }) }); await warte(80);
        ok(N('[vr-umfang-daten] ohne Angaben der Bereiche kein Hinweis'), !l.$('umfDaten'));
        l.w.close();
        // Sprachen: Texte in allen 13 Sprachen und Einfacher Sprache
        const K = ['umf.daten.t', 'umf.daten.behalten', 'umf.daten.loeschen', 'umf.daten.frage', 'umf.daten.weg', 'umf.daten.wegGesperrt'];
        ok(N('[vr-umfang-daten] Texte in allen Sprachen und Einfacher Sprache'), LANGS.every((l2) => K.every((k) => I18N[l2] && I18N[l2][k] && I18N[l2][k] !== k)) && !!E['umf.daten.t'], LANGS.filter((l2) => !K.every((k) => I18N[l2] && I18N[l2][k])));
      } else {
        ok(N('[vr-umfang-daten] kein Hinweis (Bereiche sind sichtbar bzw. gibt es nicht)'), !box);
      }
      a.w.close();
    }

    // ---------- Fund 3: FAQ „Sind meine Daten sicher?“ ----------
    {
      const sprachen = Object.keys(I18N);
      const fehlt = sprachen.filter((l2) => !/SoLo[\s\S]*SoLo/.test(I18N[l2]['hilfe.faq.daten.a'] || ''));
      ok(N('[vr-faq-handy] Antwort nennt in allen Sprachen der Fassung den Handywechsel und die SoLo-Datei'), fehlt.length === 0 && sprachen.length >= 11, fehlt);
      const de = DE['hilfe.faq.daten.a'], ein = E['hilfe.faq.daten.a'] || '';
      ok(N('[vr-faq-handy] Deutsch: keine Sicherung im Internet, neues Handy, neu eingeben, Datei der Beratungsstelle' + (sie ? ' (Sie-Form)' : '')), /Sicherung im Internet/.test(de) && !/Cloud/.test(de) && /neuen Handy/.test(de) && /neu eingeben/.test(de) && /Beratungsstelle/.test(de) && (sie ? /müssen Sie/.test(de) && !/\bdu\b|\bdir\b/.test(de) : /musst du/.test(de)), de);
      ok(N('[vr-faq-handy] Einfache Sprache: Handywechsel'), /neues Handy/.test(ein) && (sie ? /Haben Sie/.test(ein) : /Hast du/.test(ein)), ein);
    }

    // ---------- Fund 5: alte unverschlüsselte SoLo-Datei ----------
    {
      const a = app(html, { 'lotse.ack': '1', 'lotse-lang': 'de' }); await warte(60);
      const W = a.w.eval('Weitergabe');
      const blatt = { s: 1, typ: 'auswahl', name: 'Beratung', blatt: { l: 'de', rtl: false, zwei: false, titel: { art: 'h', k: 'Titel' }, kopf: { art: 'p', k: 'Kopf' }, abschnitte: [{ teil: 'hilfen', h: { art: 'h', k: 'Hilfen' }, zeilen: [{ art: 'li', k: 'Wohngeld' }] }] } };
      const alt = await W._packenAlt(blatt, null);
      a.d.querySelector('#appnav [data-ansicht="ordner"]').click(); await warte(10);
      W.importStart(alt); await bis(() => a.$('kwImpTeile'));
      const wn = a.$('kwImpOffen');
      ok(N('[vr-solo-offen] alte Datei ohne Verschlüsselung: Warnhinweis in der Vorschau' + (sie ? ' (Sie-Form)' : '')), !!wn && wn.textContent === DE['kw.imp.offen'] && (sie ? /wenn Sie die Datei direkt von Ihrer Beratung haben/.test(wn.textContent) : /wenn du die Datei direkt von deiner Beratung hast/.test(wn.textContent)), wn && wn.textContent);
      const neu = await W.packen(blatt, W.codeVorschlag());
      W.importStart(neu); await warte(20);
      ok(N('[vr-solo-offen] Gegenprobe: Datei mit Weitergabe-Code ohne Warnung (Code-Abfrage)'), !a.$('kwImpOffen') && !!a.$('kwImpPin'));
      const fehltL = Object.keys(I18N).filter((l2) => !I18N[l2]['kw.imp.offen']);
      ok(N('[vr-solo-offen] Text in allen Sprachen'), fehltL.length === 0 && !!E['kw.imp.offen'], fehltL);
      ok(N('Fund 5: keine Skriptfehler'), a.errors.length === 0, a.errors);
      a.w.close();
    }

    // ---------- Fund 8: „Alles auf diesem Gerät löschen“ ----------
    {
      const a = app(html, { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.fristPushTage': '{"abc":["2027-01-10"]}', 'lotse.fristTag': '2026-12-12' }); await warte(60);
      a.d.querySelector('#appnav [data-ansicht="einst"]').click(); a.d.querySelector('#einstListe .zeile[data-seite="sicher"]').click(); await warte(10);
      a.$('vgAlle').click(); await warte(10);
      if (a.$('loeschJa')) a.$('loeschJa').click(); await warte(20);
      ok(N('[vr-alles-push] „Alles auf diesem Gerät löschen“ entfernt die Enddaten der Erinnerungen (lotse.fristPushTage)'), !('lotse.fristPushTage' in a.mem) && !('lotse.fristTag' in a.mem), Object.keys(a.mem));
      ok(N('Fund 8: keine Skriptfehler'), a.errors.length === 0, a.errors);
      a.w.close();
    }

    // ---------- Fund 4: nicht mehr lesbare Werte (neuer Geräteschlüssel) ----------
    {
      const fremd = await webcrypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
      const mem = { 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.haken': await G.verschluesseln(fremd, 'lotse.haken', '{"x":true}') };
      const a = app(html, mem, { idb: fakeIdb({ stores: [], daten: {} }) });
      const f4 = await bis(() => a.$('vgFehler') && !a.$('vgFehler').hidden && a.$('vgFehler').getAttribute('data-art') === 'unlesbar', 6000);
      ok(N('[vr-geraet-unlesbar] einmalige Meldung, wenn Werte entfernt wurden' + (sie ? ' (Sie-Form)' : '')), f4 && a.$('vgFehler').textContent === DE['sich.geraet.unlesbar'] && (sie ? /prüfen Sie Ihre Angaben/.test(DE['sich.geraet.unlesbar']) : /prüfe deine Angaben/.test(DE['sich.geraet.unlesbar'])), a.$('vgFehler') && a.$('vgFehler').textContent);
      ok(N('[vr-geraet-unlesbar] Wert entfernt'), !('lotse.haken' in a.mem));
      ok(N('Fund 4: keine Skriptfehler'), a.errors.length === 0, a.errors);
      a.w.close();
    }
  }
  console.log(f ? f + ' von ' + n + ' Prüfungen fehlgeschlagen' : 'Vertriebsreife App (Funde 1–8, drei Fassungen): alle ' + n + ' Prüfungen bestanden');
  process.exit(f ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
