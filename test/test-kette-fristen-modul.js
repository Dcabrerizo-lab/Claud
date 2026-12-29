// [fristen-modul] Fristen (src/fristen.js) für sich allein in einer kleinen Seite (JSDOM, ohne die ganze App): Arten und Rückfall-Felder der
// Weitergabe, Reihenfolge, verzögertes Lesen beim Wechsel des Vorgangs (nie Fristen des vorigen), Speicherfehler, Texte „So gerechnet“,
// „Datum ändern“, Hinweis beim Öffnen, Erinnerungen auf dem Handy (an, aus, verweigert, Alles löschen).
// Qualitätstor Punkt 3, Vollerhebung 18.12.2026 (Issue #392). Das Zusammenspiel mit der App prüfen test-kette-fristen*.js, test-fristen-dom.js.
// Aufruf: node test/test-kette-fristen-modul.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const QUELLE = fs.readFileSync(path.join(__dirname, '..', 'src', 'fristen.js'), 'utf8').replace(/^if \(typeof module.*$/m, '');
let n = 0, fehler = 0;
const ck = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER [fristen-modul] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 500) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
const HEUTE = '2026-12-14';
const tag = (x) => { const d = new Date(HEUTE + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + x); return d.toISOString().slice(0, 10); };
const SEITE = '<div id="v-start"><h2>Start</h2></div><h2 id="friH" tabindex="-1">F</h2><p id="friMsg"></p><div id="friListe"></div><button id="friHinweisBtn"></button><button id="friPushBtn"></button><p id="friPushWeb"></p><p id="friPushMsg"></p><div id="box"></div>';
let lfd = 0;
const ver = (x) => Object.assign({ id: 'x' + (++lfd), neu: 1 }, x); // Kennung fortlaufend, Reihenfolge über neu
const eig = (titel, bis, x) => ver(Object.assign({ art: 'eigen', titel, basis: { fest: bis } }, x));

function modul(opt) {
  const o = Object.assign({ e: [], roh: {}, ctx: {} }, opt), dom = new JSDOM('<!doctype html><body>' + (o.seite || SEITE) + '</body>', { runScripts: 'outside-only', pretendToBeVisual: true }), w = dom.window;
  const fehl = []; dom.virtualConsole.removeAllListeners('jsdomError'); dom.virtualConsole.on('jsdomError', (e) => fehl.push(e.message));
  const uhren = []; w.setTimeout = (fn, ms) => { uhren.push({ fn, ms }); return uhren.length; }; w.clearTimeout = (i) => { if (uhren[i - 1]) uhren[i - 1].fn = null; };
  w.eval(QUELLE + '\n;window.FO = FristenOrdner;');
  const FO = w.FO, log = { neu: 0, liste: 0, vorgang: [], plan: [], cancel: 0, kanal: 0, hoerer: [] }, mem = { liste: JSON.stringify({ v: 1, e: o.e }) };
  FO.uhr(HEUTE); FO.speicherOrt({ laden: (cb) => (o.laden ? o.laden(cb, mem) : cb(mem.liste)), schreiben: (v, cb) => { if (o.schreiben) return o.schreiben(v, cb); mem.liste = v; cb(null); } });
  const plugin = { getPending: async () => ({ notifications: [] }), schedule: async (x) => { log.plan.push(x.notifications.map((y) => y.id)); }, requestPermissions: async () => ({ display: o.erlaubnis || 'granted' }),
    createChannel: async () => { log.kanal++; }, addListener: (name, fn) => log.hoerer.push(fn) };
  const roh = { get: (k, cb) => cb(o.roh[k] == null ? null : o.roh[k]), set: (k, v) => { o.roh[k] = v; }, remove: (k) => { delete o.roh[k]; } };
  const ctx = Object.assign({ t: (k, p) => k + (p ? JSON.stringify(p) : ''), lang: () => 'x', datum: (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'), roh,
    alle: () => [{ id: 'a', aktiv: true, name: 'A', fristliste: mem.liste }], neu: () => { log.neu++; }, zeigeListe: () => { log.liste++; }, oeffneVorgang: (id) => log.vorgang.push(id) }, o.plugin ? { mitteilung: () => (o.plugin === 'weg' ? null : plugin) } : {}, o.ctx);
  const $ = (id) => w.document.getElementById(id);
  const s = { w, d: w.document, FO, o, log, mem, ctx, plugin, $, fehl, roh: o.roh, klick: (b) => b.dispatchEvent(new w.MouseEvent('click', { bubbles: true })), knopf: (root, t) => [...root.querySelectorAll('button')].find((b) => b.textContent === t),
    laufen: async () => { for (const u of uhren.splice(0)) if (u.fn) { try { u.fn(); } catch (e) { fehl.push(e.message); } } await warte(5); }, gespeichert: () => JSON.parse(mem.liste).e };
  if (!o.ohneInit) FO.init(ctx);
  return s;
}
const wert = (f) => { try { return f(); } catch (e) { return 'Ausnahme ' + e.message; } };

(async () => {
  // ---------- 0. Fristen anderer Vorgänge nur auf ausdrücklichen Wunsch (Mein Ordner), sonst nie (Trennung der Fälle) ----------
  {
    const s = modul({ e: [eig('Meine', tag(9))], ctx: { andere: () => true, alle: () => [{ id: 'a', aktiv: true, name: 'A', fristliste: JSON.stringify({ v: 1, e: [] }) }, { id: 'b', name: 'Bea', fristliste: JSON.stringify({ v: 1, e: [eig('Fremd', tag(2))] }) }] } });
    { const v = modul({ e: [eig('Spät', tag(30)), eig('Alt', tag(-3)), eig('Neu', tag(9))] }), w0 = modul({ e: [eig('Alt', tag(-3))] }), o = modul({ e: [eig('Neu', tag(9)), eig('Spät', tag(30))] }); const l = (x) => (x.FO.stand().laufend || {}).titel; ck('erste Frist vorbei: die nächste laufende dazu; sonst keine', v.FO.stand().titel === 'Alt' && v.FO.stand().vorbei && l(v) === 'Neu' && l(w0) === undefined && l(o) === undefined, [l(v), l(w0), l(o)]); }
    ck('ohne Angabe: nur der geöffnete Vorgang', s.FO.stand().titel === 'Meine' && s.FO.stand().n === 1 && s.FO.stand(1).titel === 'Meine' && !s.FO.stand().vorgang, s.FO.stand()); const x = s.FO.stand(true); ck('„Mein Ordner“: auch der andere, mit Namen', x.titel === 'Fremd' && x.n === 2 && x.vorgang && x.vorgang.name === 'Bea', x);
  }
  // ---------- 1. Arten, Rückfall-Felder, unbekannte Arten ----------
  {
    const { FO } = modul(), soll = FO.rechne({ art: 'wid', basis: { datum: '2026-12-01' } });
    for (const art of ['klage', 'ein', 'klageein', 'klagebe']) ck('„' + art + '“ rechnet wie Widerspruch', soll.bis && FO.rechne({ art, basis: { datum: '2026-12-01' } }).bis === soll.bis);
    const r = (x) => { const e = FO.eintragSauber(Object.assign({ basis: { datum: '2026-12-01' } }, x)); return e && [e.art, e.stelle, e.titel, e.bis].join(); };
    ck('Rückfall-Felder der Weitergabe: neue Art und Stelle gelten', r({ art: 'wid', stelle: 'andere', art2: 'ein', stelle2: 'fk' }) === 'ein,fk,,' + soll.bis, r({ art: 'wid', stelle: 'andere', art2: 'ein', stelle2: 'fk' }));
    ck('… auch die jeweils ersten der Listen', r({ art: 'ein', stelle: 'andere', art2: 'wid', stelle2: 'jc' }) === 'wid,jc,,' + soll.bis);
    ck('… unbekannte neue Art oder Stelle: nicht übernommen', r({ art: 'wid', stelle: 'jc', art2: 'quatsch', stelle2: 'fk' }) === 'wid,jc,,' + soll.bis && r({ art: 'wid', stelle: 'jc', art2: 'ein', stelle2: 'quatsch' }) === 'ein,,,' + soll.bis);
    ck('ohne Rückfall-Felder: unverändert', r({ art: 'wid', stelle: 'jc', stelle2: 'fk' }) === 'wid,jc,,' + soll.bis);
    ck('bekannte Art mit Ende bleibt diese Art', r({ art: 'wid', bis: '2027-01-01' }) === 'wid,,,' + soll.bis);
    ck('unbekannte Art aus einem Buchstaben ebenso', r({ art: 'x', titel: 'T', bis: '2027-01-08' }) === 'frist,,T,2027-01-08');
    ck('unbekannte Art mit Ende: feste Frist; ohne Text als Art: verworfen', r({ art: 'neuheit', titel: 'T', bis: '2027-01-08' }) === 'frist,,T,2027-01-08' && FO.eintragSauber({ art: 5, bis: '2027-01-08' }) === null);
  }
  // ---------- 2. Reihenfolge der offenen Fristen: frühestes Ende zuerst, gleicher Tag „Fest“ vor „Gerechnet“, ohne Datum zuletzt ----------
  {
    const { FO } = modul(), liste = [eig('früh', tag(3)), eig('spät', tag(30)), ver({ art: 'mit', basis: { erhalten: tag(3), frist: '1W' } }), ver({ art: 'mit', basis: {} }), eig('mitte', FO.rechne({ art: 'mit', basis: { erhalten: tag(3), frist: '1W' } }).bis)];
    const soll = ['früh', 'mitte', 'fri.art.mit', 'spät', 'fri.art.mit'];
    let gut = 0, info = null; const perm = (a) => (a.length < 2 ? [a] : a.flatMap((x, i) => perm([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
    const alle = perm([0, 1, 2, 3, 4]);
    for (const p of alle) { const ist = FO.offeneTexte({ v: 1, e: p.map((i, k) => ({ ...liste[i], neu: 100 - k })) }).map((x) => x.text.split(/[:{]/)[0]); if (ist.join() === soll.join()) gut++; else info = ist; }
    ck('Reihenfolge stimmt bei jeder Eingabe-Reihenfolge (120)', gut === alle.length, [gut, info]);
  }
  // ---------- 3. Vor dem Laden und beim Wechsel des Vorgangs: nichts vom vorigen, nichts annehmen ----------
  {
    const s = modul({ ohneInit: true });
    ck('vor dem Start: kein Absturz, nichts angenommen', wert(() => [s.FO.hinzu(eig('A', tag(5))), s.FO.entfernen('x'), s.FO.stand(), s.FO.rueckgaengig(), s.FO.neu(), s.FO.sprache(), s.FO.zuruecksetzen(), s.FO.pushPlanen(), s.FO.startHinweis(), s.FO.t('k')].join('|')) === 'false|false||false||||||k', wert(() => s.FO.hinzu(eig('A', tag(5)))));
    let cb = null; const a = modul({ e: [eig('Alt', tag(2), { id: 'alt1' })], plugin: 1, roh: { 'lotse.fristPush': '1' }, laden: (f, mem) => { if (!cb) { cb = 1; f(mem.liste); } else cb = f; } });
    await a.laufen(); let gerufen = 0, standDabei; a.FO.beobachten(() => { gerufen++; standDabei = a.FO.stand(); }); ck('geladen: Frist da', a.FO.stand().titel === 'Alt');
    a.FO.neuLaden();
    ck('Wechsel, neue Liste noch nicht gelesen: Beobachter sofort gerufen, nichts vom vorigen Vorgang', gerufen === 1 && standDabei === null && a.FO.stand() === null && a.FO.offeneTexte().length === 0);
    ck('… nichts annehmen, nichts löschen, kein Hinweis', a.FO.hinzu(eig('Neu', tag(5))) === false && a.FO.entfernen('alt1') === false && wert(() => a.FO.startHinweis()) === undefined && a.gespeichert().length === 1);
    cb(JSON.stringify({ v: 1, e: [] })); ck('danach: leere Liste des neuen Vorgangs', a.FO.stand() === null && a.FO.hinzu(eig('Neu', tag(5))) === 'neu');
  }
  {
    const s = modul(); let z = 0; const fn = () => { z++; }; s.FO.beobachten(fn); s.FO.beobachten(fn); s.FO.beobachten(null); s.FO.beobachten('x'); s.FO.neu();
    ck('Beobachter: jeder nur einmal, anderes ignoriert', z === 1, z); ck('Schnittstelle global', s.w.FristenOrdner === s.FO);
  }
  // ---------- 4. Merken, Entfernen, Rückgängig, Speicherfehler ----------
  {
    const s = modul(); ck('merken: neu, dann schon da', s.FO.hinzu(eig('A', tag(5))) === 'neu' && s.FO.hinzu(eig('A', tag(5))) === 'da');
    ck('unbekannte Kennung entfernen: false', s.FO.entfernen('gibtsnicht') === false); ck('Rückgängig: true, dann false', s.FO.rueckgaengig() === true && s.FO.rueckgaengig() === false && s.gespeichert().length === 0);
    for (const [was, f] of [['meldet Fehler', (v, cb) => cb(new Error('voll'))], ['wirft Ausnahme', () => { throw new Error('gesperrt'); }]]) { s.o.schreiben = f; ck('Speicher ' + was + ': false, nichts in der Liste', s.FO.hinzu(eig('B', tag(5))) === false && s.FO.stand() === null); } s.o.schreiben = null;
  }
  // ---------- 5. Karte: bald, vorbei, ohne Datum ----------
  for (const [was, e, soll] of [['in 30 Tagen', eig('A', tag(30)), [false, false]], ['morgen', eig('A', tag(1)), [true, false]], ['gestern', eig('A', tag(-1)), [true, true]], ['ohne Datum', ver({ art: 'mit', basis: {} }), [false, false]]]) {
    const x = modul({ e: [e] }).FO.stand(); ck('Karte ' + was, x.bald === soll[0] && x.vorbei === soll[1], x);
  }
  // ---------- 6. Liste: „So gerechnet“, Abzeichen, „Datum ändern“ ----------
  {
    const B = { datum: '2026-12-01', zugang: '2026-12-07', erhalten: '2026-12-08' }, b = (...k) => Object.fromEntries(k.map((x) => [x, B[x]]));
    const F = [ // [Beschreibung, Eintrag, Text der Rechnung beginnt mit, Abzeichen aus dem Tag der Ankunft?, Feld „Datum ändern“, Wert]
      ['Widerspruch, Briefdatum', { art: 'wid', basis: b('datum') }, 'fri.rechnung.wid{', false, 'fri.feld.datum', B.datum], ['Widerspruch, Zugang', { art: 'wid', basis: b('zugang') }, 'fri.rechnung.wid.zugang{', true, 'fri.feld.bekommen', B.zugang],
      ['Einspruch, Zugang', { art: 'ein', basis: b('zugang') }, 'fri.rechnung.wid.zugang{', true, 'fri.feld.bekommen', B.zugang], ['Mahnbescheid', { art: 'mb', basis: b('zugang') }, 'fri.rechnung.zustellung{', true, 'fri.feld.zugang', B.zugang],
      ['Vollstreckungsbescheid', { art: 'vb', basis: b('zugang') }, 'fri.rechnung.zustellung{', true, 'fri.feld.zugang', B.zugang], ['Mitwirkung, erhalten, 1 Woche', { art: 'mit', basis: { ...b('erhalten'), frist: '1W' } }, 'fri.rechnung.woche{', true, 'fri.feld.erhalten', B.erhalten, 'fri.dauer.w1{'],
      ['Anhörung, erhalten, 2 Wochen', { art: 'anh', basis: { ...b('erhalten'), frist: '2W' } }, 'fri.rechnung.woche{', true, 'fri.feld.erhalten', B.erhalten, 'fri.dauer.w{'], ['Mitwirkung, nur Briefdatum', { art: 'mit', basis: { ...b('datum'), frist: '10T' } }, 'fri.rechnung.woche.ohne{', false, 'fri.feld.erhalten', '', 'fri.dauer.t{'],
      ['Mitwirkung ab Briefdatum', { art: 'mit', basis: { ...b('datum', 'erhalten'), frist: '1M', abBrief: true } }, 'fri.rechnung.woche.brief{', false, 'fri.feld.datum', B.datum, 'fri.dauer.m1{'], ['Zahlung', { art: 'zahl', basis: { fest: tag(9) } }, 'fri.rechnung.fest', false, 'fri.eigen.bis', tag(9)],
      ['Termin', { art: 'termin', basis: { fest: tag(9) } }, 'fri.rechnung.fest', false, 'fri.eigen.bis', tag(9)], ['Zahlung ohne Tag', { art: 'zahl', basis: {} }, null, false, 'fri.eigen.bis', ''], ['Mahnbescheid ohne Tag', { art: 'mb', basis: {} }, null, false, 'fri.feld.zugang', '']];
    for (const [was, e, rech, ankunft, feld, v, dauer] of F) {
      const s = modul({ e: [ver({ id: 'e1', ...e })] }), art = s.$('fri-e1'), p = (art.querySelector('.fri-det p') || { textContent: '' }).textContent;
      ck(was + ': Text „So gerechnet“', (!rech || p.startsWith(rech)) && (!dauer || p.includes(dauer)), p);
      ck(was + ': Abzeichen', (art.querySelector('.fri-wort-t').textContent.trim() === 'fri.wort.zugang.t') === ankunft, art.querySelector('.fri-wort-t').textContent);
      const k = s.knopf(art, 'fri.aendern'); s.klick(k); const f = art.querySelector('form'), i = f && f.querySelector('input');
      ck(was + ': „Datum ändern“ zeigt genau das benutzte Datum, direkt unter den Knöpfen', f && f.querySelector('label').textContent === feld && i.value === v && f.previousSibling === k.parentNode && s.d.activeElement === i, f && [f.querySelector('label').textContent, i.value]);
    }
    const s = modul({ e: [eig('A', tag(9), { id: 'e1' })] }), auf = () => { s.klick(s.knopf(s.$('fri-e1'), 'fri.aendern')); return s.$('fri-e1').querySelector('form'); }, ab = (f, v) => { f.querySelector('input').value = v; f.dispatchEvent(new s.w.Event('submit', { cancelable: true })); };
    ab(auf(), ''); ck('leeres Datum: Meldung im Formular, nichts geändert', s.$('fri-e1').querySelector('form .msg').textContent === 'fri.eigen.fehlt' && s.gespeichert()[0].basis.fest === tag(9)); auf();
    const feldF = []; s.w.Bausteine = { feldFehler: (i, t) => feldF.push([i.type, t]) }; ab(auf(), ''); ck('… mit Bausteinen: Fehler am Feld', feldF.join() === 'date,fri.eigen.fehlt', feldF); auf();
    ab(auf(), tag(9)); ck('gleicher Tag: App sagt es', !!s.$('fri-e1').querySelector('.fri-gleich') && s.$('fri-e1').querySelector('.fri-gleich').textContent.includes(tag(9)));
    ab(auf(), tag(12)); ck('neuer Tag: gespeichert, ohne „gleich“', s.gespeichert()[0].bis === tag(12) && !s.$('fri-e1').querySelector('.fri-gleich') && s.d.activeElement.tagName === 'H3');
    s.klick(s.knopf(s.$('fri-e1'), 'fri.erledigt')); s.$('friH').blur(); s.klick(s.knopf(s.d.querySelector('.fri-fertig'), 'fri.rueck'));
    ck('Erledigtes zurückholen: wieder offen, Fokus auf der Überschrift', !!s.$('fri-e1') && s.d.activeElement.id === 'friH', s.d.activeElement.id); ck('keine Skriptfehler', !s.fehl.length, s.fehl);
    ck('ohne Handy-Erinnerungen: kein Hinweis darauf', !s.d.querySelector('.fri-push-webhinweis') && !!modul({ plugin: 'weg' }).d.querySelector('.fri-push-webhinweis') && !modul({ plugin: 1 }).d.querySelector('.fri-push-webhinweis'));
  }
  // Tag, an dem der Bescheid ankam: zählt nur, wenn er nach dem gesetzlich angenommenen Tag liegt (4. Tag, bei Landesbehörden 3. Tag). Briefdatum 01.12.2026
  for (const [post, an, soll] of [[undefined, '2026-12-05', null], [undefined, '2026-12-06', '2026-12-06'], [3, '2026-12-04', null], [3, '2026-12-05', '2026-12-05'], [undefined, '2026-12-01', null], [undefined, '', null]]) {
    const s = modul({ e: [ver({ id: 'e1', art: 'wid', basis: Object.assign({ datum: '2026-12-01', zugang: an ? undefined : '2026-12-09' }, post ? { post } : null) })] }); s.klick(s.knopf(s.$('fri-e1'), 'fri.aendern')); const f = s.$('fri-e1').querySelector('form'), l = f.querySelectorAll('input');
    if (l.length < 2) { ck('Zugang ' + post + ' ' + an + ': Feld „bekommen am“ da', !an, l.length); continue; } l[1].value = an; f.dispatchEvent(new s.w.Event('submit', { cancelable: true })); const e = s.gespeichert()[0]; ck('angekommen ' + (an || 'leer') + (post ? ', Landesbehörde' : '') + ': gespeichert wird ' + soll, (e.basis.zugang || null) === soll, e.basis);
  }
  // ---------- 7. Frist aus einem Brief: Stelle nur, wenn sie bekannt ist ----------
  for (const [stelle, soll] of [['jc', 'jc'], ['fk', 'fk'], ['andere', null], ['quatsch', null], [undefined, null]]) {
    const s = modul(); s.w.BriefLesen = { fristMitZeile: () => ({ frist: 'zwei Wochen', zeile: 'innerhalb von zwei Wochen' }), lies: () => ({ datum: '2026-12-10' }) };
    const k = s.FO.briefKnopf('text', 'anh', stelle); s.$('box').appendChild(k); s.klick(k.querySelector('.fri-merken-btn')); const e = s.gespeichert()[0];
    ck('Frist aus Brief, Absender ' + stelle, e && e.stelle === soll && e.basis.frist === '2W' && e.quelle === 'brief', e);
  }
  // ---------- 8. Hinweis beim Öffnen ----------
  {
    const s = modul({ e: [eig('A', tag(1), { id: 'e1' })] }), f = () => s.$('friStart');
    ck('Hinweis steht da', f() && f().getAttribute('data-art') === 'hinweis'); const alt = f(); s.FO.sprache(); ck('Sprachwechsel: Hinweis neu gezeichnet', f() && f() !== alt);
    s.o.schreiben = (v, cb) => cb(new Error('voll')); s.klick(s.knopf(f(), 'fri.erledigt')); ck('„Erledigt“ bei vollem Speicher: Fehler, Frist bleibt offen', f().textContent === 'fri.fehler' && s.FO.stand() && s.FO.stand().titel === 'A', f().textContent); s.o.schreiben = null;
  }
  {
    const s = modul({ e: [eig('A', tag(1), { id: 'e1' })] }), f = () => s.$('friStart'), vor = s.log.neu; s.klick(s.knopf(f(), 'fri.erledigt'));
    ck('„Erledigt“: gespeichert, Karte neu, Fokus auf „Rückgängig“', s.gespeichert()[0].erledigt === HEUTE && s.log.neu > vor && s.d.activeElement.textContent === 'fri.rueck'); s.FO.sprache(); ck('Sprachwechsel lässt die Meldung stehen', f() && f().getAttribute('data-art') === 'meldung');
    s.FO.neuLaden(); ck('Wechsel des Vorgangs: Meldung weg', !f());
    const p = modul({ e: [eig('A', tag(1))] }), v2 = p.log.neu; p.klick(p.knopf(p.$('friStart'), 'fri.start.spaeter')); ck('„Später“: gespeichert, Karte neu gezeichnet', p.gespeichert()[0].spaeter === tag(1) && p.log.neu === v2 + 1 && p.$('friStart').textContent.startsWith('fri.start.spaeter.ok'), [v2, p.log.neu]);
    const ohne = modul({ e: [eig('A', tag(1))], ctx: { neu: undefined } }); ohne.klick(ohne.knopf(ohne.$('friStart'), 'fri.start.spaeter')); ck('ohne Rückruf „neu“: kein Fehler', !ohne.fehl.length && ohne.gespeichert()[0].spaeter === tag(1), ohne.fehl);
  }
  for (const aktiv of [true, false]) {
    const e = [eig('A', tag(1))], s = modul({ e: aktiv ? e : [], ctx: aktiv ? {} : { alle: () => [{ id: 'a', aktiv: true }, { id: 'b', name: 'Bea', fristliste: JSON.stringify({ v: 1, e }) }] } });
    s.klick(s.knopf(s.$('friStart'), 'fri.start.ansehen')); ck('„Ansehen“ (' + (aktiv ? 'geöffneter' : 'anderer') + ' Vorgang)', s.log.liste === 1 && s.log.vorgang.join() === (aktiv ? '' : 'b') && !s.$('friStart') && !s.fehl.length, s.log);
  }
  { const s = modul({ e: [eig('A', tag(1))], seite: '<div id="friListe"></div>' }); ck('ohne Startseite und Knöpfe: kein Absturz', s.FO.stand().titel === 'A' && !s.fehl.length && s.o.roh['lotse.fristTag'] === HEUTE, s.fehl); }
  { const s = modul({ e: [eig('A', tag(1))], ctx: { roh: undefined } }); ck('ohne Gerätespeicher: kein Hinweis, kein Absturz', !s.$('friStart') && wert(() => { s.FO.zuruecksetzen(); return s.FO.stand().titel; }) === 'A'); }
  { const s = modul({ roh: { 'lotse.fristHinweis': '0', 'lotse.fristPush': '1', 'lotse.fristPushTage': '{}' }, e: [eig('A', tag(1))], plugin: 1 }); await s.laufen();
    ck('Hinweis ausgeschaltet: keiner', !s.$('friStart') && s.$('friHinweisBtn').getAttribute('aria-checked') === 'false'); s.FO.zuruecksetzen(); await s.laufen();
    ck('„Alles löschen“: Hinweis wieder an, Erinnerungen „nie gefragt“, alle Merker weg', s.$('friHinweisBtn').getAttribute('aria-checked') === 'true' && s.FO.pushStatus() === null && s.$('friPushBtn').getAttribute('aria-checked') === 'false' && !Object.keys(s.roh).some((k) => /Hinweis|Push/.test(k)), s.roh);
    s.FO.startHinweis(); delete s.roh['lotse.fristTag']; s.FO.startHinweis(); ck('… und der Hinweis kommt wieder', !!s.$('friStart')); }
  // ---------- 9. Erinnerungen auf dem Handy ----------
  const BALD = tag(40), ids = (b) => [7, 2, 0].map((x) => { const d = new Date(b + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - x); return Number(d.toISOString().slice(0, 10).replace(/-/g, '')); });
  // pushTermine vergleicht mit der echten Uhr: Enddaten weit in der Zukunft (2090), damit der Test an jedem Tag gleich läuft
  const Z = '2090-06-20', Z2 = '2090-08-20';
  {
    const s = modul({ e: [eig('A', Z)], plugin: 1, roh: { 'lotse.fristPush': '1' } }); await s.laufen();
    ck('an: drei Erinnerungen, Schalter an, keine Enddaten einzeln gespeichert', s.FO.pushStatus() === '1' && s.log.plan.length === 1 && s.log.plan[0].join() === ids(Z).sort().join() && s.$('friPushBtn').getAttribute('aria-checked') === 'true' && !('lotse.fristPushTage' in s.roh), [s.log.plan, BALD]);
    ck('Schalter sichtbar, Browser-Hinweis verborgen', !s.$('friPushBtn').hidden && s.$('friPushWeb').hidden);
    s.$('friPushMsg').textContent = 'alt'; s.klick(s.$('friPushBtn')); await s.laufen();
    ck('ausgeschaltet: nichts mehr geplant, Meldung weg', s.FO.pushStatus() === '0' && s.roh['lotse.fristPush'] === '0' && s.roh['lotse.fristPushTage'] === undefined && s.log.plan.length === 1 && s.$('friPushMsg').textContent === '' && s.$('friPushBtn').getAttribute('aria-checked') === 'false', [s.roh, s.log.plan]);
    s.klick(s.$('friPushBtn')); await warte(5); await s.laufen(); ck('wieder an: Kanal angelegt, geplant, keine Meldung', s.FO.pushStatus() === '1' && s.log.kanal === 1 && s.log.plan.length === 2 && s.$('friPushMsg').textContent === '');
    ck('Tipp auf die Mitteilung öffnet die Liste', s.log.hoerer.length === 1 && (s.log.hoerer[0](), s.log.liste === 1)); s.FO.init(s.ctx); ck('zweiter Start: nicht doppelt angemeldet', s.log.hoerer.length === 1);
    s.FO.pushPlanen(); s.ctx.mitteilung = () => null; await s.laufen(); ck('Plugin inzwischen weg: kein Fehler', !s.fehl.length, s.fehl);
  }
  for (const [was, erl] of [['verweigert', 'denied'], ['Abfrage scheitert', 'fehler']]) {
    const s = modul({ plugin: 1, erlaubnis: erl }); if (erl === 'fehler') s.plugin.requestPermissions = () => Promise.reject(new Error('x')); s.klick(s.$('friPushBtn')); await warte(5);
    ck('Erlaubnis ' + was + ': aus, Meldung, kein Kanal', s.FO.pushStatus() === '0' && s.$('friPushMsg').textContent === 'fri.push.verweigert' && s.log.kanal === 0, [s.FO.pushStatus(), s.$('friPushMsg').textContent]);
  }
  {
    const s = modul(); s.klick(s.$('friPushBtn')); ck('Browser ohne Plugin: bleibt aus, Schalter verborgen, Browser-Hinweis sichtbar', s.FO.pushStatus() === '0' && s.$('friPushBtn').hidden && !s.$('friPushWeb').hidden);
    const nl = modul({ plugin: 1, ctx: { nurLesen: () => true } }); nl.klick(nl.$('friPushBtn')); await warte(5); ck('Ansicht für Ratsuchende: beides verborgen, nichts schaltbar', nl.$('friPushBtn').hidden && nl.$('friPushWeb').hidden && nl.FO.pushStatus() === null);
    const nw = modul({ ctx: { nurLesen: () => true } }); ck('… auch im Browser', nw.$('friPushWeb').hidden);
    const kaputt = modul({ plugin: 1, ctx: { nurLesen: () => { throw new Error('x'); } } }); ck('Abfrage der Ansicht scheitert: wie normale Ansicht', !kaputt.$('friPushBtn').hidden);
    const om = modul({ plugin: 1, seite: SEITE.replace('<p id="friPushMsg"></p>', '') }); om.klick(om.$('friPushBtn')); await warte(5); om.klick(om.$('friPushBtn')); await warte(5); ck('ohne Meldungsfeld: schaltet trotzdem, kein Fehler', om.FO.pushStatus() === '0' && !om.fehl.length, om.fehl);
    const oh = modul({ ohneInit: true }); ck('Plugin ohne Rückmeldung beim Antippen: Start klappt', wert(() => { oh.FO.init(Object.assign(oh.ctx, { mitteilung: () => ({}) })); return oh.FO.pushStatus(); }) === null && !oh.fehl.length);
  }
  for (const [was, liste, soll] of [['anderer Vorgang mit Frist', JSON.stringify({ v: 1, e: [eig('B', Z2, { id: 'b1' })] }), ids(Z2)], ['anderer Vorgang ohne Liste', undefined, []], ['Liste unlesbar', '{', []], ['Liste ist Text', '"x"', []]]) {
    const s = modul({ e: [eig('A', Z)], plugin: 1, roh: { 'lotse.fristPush': '1', 'lotse.fristPushTage': JSON.stringify({ z: ['2090-09-09'] }) }, ctx: { geraetAlle: () => [{ id: 'a', aktiv: true }, { id: 'z', fristliste: liste }] } }); await s.laufen();
    ck('Erinnerungen, ' + was + ' (alter Merker zählt nicht)', s.log.plan.length === 1 && s.log.plan[0].join() === ids(Z).concat(soll).sort().join() && !('lotse.fristPushTage' in s.roh), s.log.plan);
  }
  { const s = modul({ e: [eig('A', Z)], plugin: 1, roh: { 'lotse.fristPush': '1' }, ctx: { geraetAlle: () => [] } }); await s.laufen(); ck('keine Vorgangsliste: Fristen des geöffneten werden trotzdem erinnert', s.log.plan.length === 1 && s.log.plan[0].length === 3, s.log.plan); }
  { const s = modul({ roh: { 'lotse.fristPush': 'quatsch' } }); ck('unbekannter Schalterwert: wie nie gefragt', s.FO.pushStatus() === null); const r = modul({ plugin: 1, roh: { 'lotse.fristPush': '0' } }); delete r.ctx.roh.remove; await r.laufen(); ck('Gerätespeicher ohne Löschen: kein Fehler', r.FO.pushStatus() === '0' && !r.fehl.length && wert(() => r.FO.zuruecksetzen()) === undefined, r.fehl); }
  // ---------- Frist ersetzen (opt.ersetze, opt.danach, opt.ersetztText): Datum berichtigt → alte Frist weg, „Rückgängig“ stellt sie wieder her ----------
  // Vollerhebung 22.12.2026, Lauf 51055684451: 14 Überlebende in diesem Block. [fri-ersetzen]
  {
    const start = () => [eig('Andere', tag(3), { id: 'and' }), eig('Alt', tag(5), { id: 'alt' }), eig('Dritte', tag(7), { id: 'dri' })];
    const bau = (x, e) => { const s = modul({ e: e || start() }), auf = []; const box = s.FO.knopf(() => ({ art: 'eigen', titel: 'Neu', basis: { fest: tag(9) } }), Object.assign({ ersetze: () => 'alt', danach: (r) => auf.push(r), ersetztText: 'ERSETZT' }, x)); s.$('box').appendChild(box);
      return { s, auf, box, titel: () => s.gespeichert().map((y) => y.titel).sort().join(), text: () => box.textContent, merken: () => s.klick(box.querySelector('.fri-merken-btn')), rueck: () => s.klick(s.knopf(box, 'fri.rueck')) }; };
    const a = bau(); a.merken();
    ck('[fri-ersetzen] neue Frist ersetzt genau die alte, andere bleiben', a.titel() === 'Andere,Dritte,Neu', a.titel());
    ck('[fri-ersetzen] Meldung nennt das Ersetzen, Aufrufer erfährt die neue Frist', a.text().includes('ERSETZT') && a.auf.length === 1 && a.auf[0].s === 'neu' && a.auf[0].id === a.s.gespeichert().find((y) => y.titel === 'Neu').id, [a.text(), a.auf]);
    a.rueck();
    ck('[fri-ersetzen] „Rückgängig“: neue weg, alte wieder da (gleiche Kennung), Aufrufer erfährt es', a.titel() === 'Alt,Andere,Dritte' && a.auf.length === 2 && a.auf[1].s === 'da' && a.auf[1].id === 'alt' && a.s.gespeichert().some((y) => y.id === 'alt'), [a.titel(), a.auf]);
    const b = bau({ ersetztText: undefined, danach: undefined }); b.merken(); ck('[fri-ersetzen] ohne Zusatztext und ohne Rückruf: ersetzt, kein „undefined“', b.titel() === 'Andere,Dritte,Neu' && !b.text().includes('undefined'), b.text());
    b.rueck(); ck('[fri-ersetzen] … „Rückgängig“ ebenso', b.titel() === 'Alt,Andere,Dritte' && !b.s.fehl.length, [b.titel(), b.s.fehl]);
    for (const [was, x] of [['keine Kennung', { ersetze: () => null }], ['kein ersetze', { ersetze: undefined }], ['unbekannte Kennung', { ersetze: () => 'weg' }], ['Abfrage scheitert', { ersetze: () => { throw new Error('x'); } }]]) {
      const c = bau(x); c.merken(); ck('[fri-ersetzen] ' + was + ': nichts wird entfernt, kein Hinweis auf Ersetzen', c.titel() === 'Alt,Andere,Dritte,Neu' && !c.text().includes('ERSETZT') && c.auf[0].s === 'neu', [c.titel(), c.text()]);
      c.rueck(); ck('[fri-ersetzen] ' + was + ', „Rückgängig“: nur die neue geht', c.titel() === 'Alt,Andere,Dritte' && c.auf.length === 1, [c.titel(), c.auf]);
    }
    const e = start(); e[1].erledigt = tag(-1); const d = bau({}, e); d.merken(); ck('[fri-ersetzen] alte Frist schon erledigt: bleibt stehen, kein Hinweis auf Ersetzen', d.titel() === 'Alt,Andere,Dritte,Neu' && !d.text().includes('ERSETZT'), [d.titel(), d.text()]);
    // Dieselbe Frist noch einmal gemerkt: „da“, nie die eigene oder eine andere entfernen
    const f = bau(); f.merken(); const nid = f.auf[0].id; const g = f.s.FO.knopf(() => ({ art: 'eigen', titel: 'Neu', basis: { fest: tag(9) } }), { ersetze: () => 'and', danach: (r) => f.auf.push(r) }); f.s.$('box').appendChild(g); f.s.klick(g.querySelector('.fri-merken-btn'));
    ck('[fri-ersetzen] Frist steht schon da: nichts wird ersetzt', f.titel() === 'Andere,Dritte,Neu' && f.auf[1].s === 'da' && f.auf[1].id === nid, [f.titel(), f.auf]);
  }
  console.log((fehler ? 'FEHLER: ' : 'OK: ') + '[fristen-modul] ' + (n - fehler) + ' von ' + n + ' Prüfungen bestanden');
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
