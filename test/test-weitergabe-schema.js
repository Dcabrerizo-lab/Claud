// Weitergabe: Prüfung fremder Inhalte an jeder Grenze [wg-schema] (Mutationstest Abläufe, Issue #357, 14.12.2026).
// Fehlerart „Schema-Prüfung lässt Falsches durch oder lehnt Richtiges ab“ (Überlebende weitergabe.js:245, :352 u. a.): je Regel in
// src/weitergabe.js ein Fall genau an der Grenze (muss angenommen werden) und einer knapp darüber bzw. mit falschem Typ, fremdem Feld oder
// Steuerzeichen (muss abgelehnt werden) – für den ganzen Vorgang (alle Teile), die Auswahl (Blatt) und die Hülle (Code, Datei, Kopf-Bytes).
// Dazu: leere gespeicherte Teile werden nie als Teil angeboten [wg-teile-leer], Verschlüsseln/Entschlüsseln mit Weitergabe-Code,
// App ohne Datei-Plugin startet ohne Absturz [wg-nativ-ohne] (Überlebende weitergabe.js:777).
// Aufruf: node test/test-weitergabe-schema.js
'use strict';
const { webcrypto } = require('crypto');
if (!globalThis.crypto) globalThis.crypto = webcrypto;
const W = require('../src/weitergabe.js');
const K = require('./kette-hilfe.js');
let n = 0, fehl = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehl++; console.log('FAIL [wg-schema] ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 300) : '')); } };
const J = JSON.stringify;
const x = (len, ch) => new Array(len + 1).join(ch || 'a');
const obj = (nKeys) => { const o = {}; for (let i = 0; i < nKeys; i++) o['k' + i] = 1; return o; };
const tief = (t) => { let o = 1; for (let i = 0; i < t; i++) o = { a: o }; return o; };
const vg = (daten, extra) => Object.assign({ s: 1, typ: 'vorgang', name: 'Familie A', datum: '2026-12-14', daten }, extra || {});
const mitFeld = (k, wert) => vg({ [k]: typeof wert === 'string' ? wert : J(wert) });
const fall = (name, o, soll) => { let r; try { r = W.pruefen(o); } catch (e) { r = 'Ausnahme ' + e.message; } check(name + (soll ? ' → angenommen' : ' → abgelehnt'), soll ? !!r && typeof r === 'object' : r === null, r); return r; };
const STATE = { s: { adults: 1, miete: 500, bezug: { wg: true } }, p: { name: 'Anna' } };

// ---------- Hülle des Inhalts ----------
const r0 = fall('gültiger Vorgang', mitFeld('lotse.state', STATE), true);
check('gültiger Vorgang: Name, Datum, Daten unverändert, nur bekannte Felder', r0 && r0.name === 'Familie A' && r0.datum === '2026-12-14' && r0.daten['lotse.state'] === J(STATE) && J(Object.keys(r0).sort()) === J(['daten', 'datum', 'name', 's', 'typ']), r0);
fall('Version 2', Object.assign(mitFeld('lotse.state', STATE), { s: 2 }), false);
fall('Liste statt Objekt', [mitFeld('lotse.state', STATE)], false);
fall('fremdes Feld oben', Object.assign(mitFeld('lotse.state', STATE), { boese: 1 }), false);
fall('Name 24 Zeichen', Object.assign(mitFeld('lotse.state', STATE), { name: x(24) }), true);
fall('Name 25 Zeichen', Object.assign(mitFeld('lotse.state', STATE), { name: x(25) }), false);
fall('Name mit Steuerzeichen', Object.assign(mitFeld('lotse.state', STATE), { name: 'A\u0007B' }), false);
fall('Name mit Zeilenumbruch', Object.assign(mitFeld('lotse.state', STATE), { name: 'A\nB' }), false);
fall('Name als Zahl', Object.assign(mitFeld('lotse.state', STATE), { name: 5 }), false);
check('ohne Name: leerer Name, ohne Datum: null', (() => { const r = W.pruefen({ s: 1, typ: 'vorgang', daten: { 'lotse.state': J(STATE) } }); return r && r.name === '' && r.datum === null; })());
fall('Datum falsch geformt', Object.assign(mitFeld('lotse.state', STATE), { datum: '2026-1-14' }), false);
fall('unbekannter Typ', Object.assign(mitFeld('lotse.state', STATE), { typ: 'irgendwas' }), false);
fall('Vorgang mit Blatt', Object.assign(mitFeld('lotse.state', STATE), { blatt: {} }), false);
fall('Vorgang mit Fristen', Object.assign(mitFeld('lotse.state', STATE), { fristen: { v: 1, e: [] } }), false);
fall('Daten als Liste', vg([J(STATE)]), false);
fall('Daten leer', vg({}), false);
fall('unbekannter Datenschlüssel', vg({ 'lotse.herkunft': J({ a: 1 }) }), false);
fall('Wert kein Text', vg({ 'lotse.state': STATE }), false);
fall('Wert kein JSON', vg({ 'lotse.state': '{kaputt' }), false);
fall('Wert genau 200 KB', vg({ 'lotse.haushalt': J({ t: x(5000), u: x(5000) }).padEnd(10, ' ') }), true);
fall('Wert über 200 KB', vg({ 'lotse.haushalt': J({ l: new Array(2000).fill(x(100)) }) }), false);
check('von Ratsuchenden: von = rs übernommen, Sprache übernommen', (() => { const r = W.pruefen(Object.assign(mitFeld('lotse.state', STATE), { von: 'rs', l: 'ar' })); return r && r.von === 'rs' && r.l === 'ar'; })());
fall('von unbekannt', Object.assign(mitFeld('lotse.state', STATE), { von: 'b' }), false);
fall('Sprache unbekannt', Object.assign(mitFeld('lotse.state', STATE), { l: 'xx' }), false);

// ---------- Beliebige gespeicherte Werte (Tiefe, Größe, Schlüssel) ----------
fall('Tiefe 8', mitFeld('lotse.haushalt', tief(7)), true);
fall('Tiefe 9', mitFeld('lotse.haushalt', tief(9)), false);
fall('Text 5000 Zeichen', mitFeld('lotse.haushalt', { t: x(5000) }), true);
fall('Text 5001 Zeichen', mitFeld('lotse.haushalt', { t: x(5001) }), false);
fall('Text mit Zeilenumbruch und Tab', mitFeld('lotse.haushalt', { t: 'a\nb\tc' }), true);
fall('Text mit Steuerzeichen', mitFeld('lotse.haushalt', { t: 'a\u0001b' }), false);
fall('Text mit Richtungsumkehr', mitFeld('lotse.haushalt', { t: 'a‮b' }), false);
fall('Text mit Richtungs-Isolat (erlaubt, setzt die App selbst)', mitFeld('lotse.haushalt', { t: 'a⁦b⁩' }), true);
fall('Liste 2000 Einträge', mitFeld('lotse.haushalt', { l: new Array(2000).fill(1) }), true);
fall('Liste 2001 Einträge', mitFeld('lotse.haushalt', { l: new Array(2001).fill(1) }), false);
fall('Objekt 300 Schlüssel', mitFeld('lotse.haushalt', obj(300)), true);
fall('Objekt 301 Schlüssel', mitFeld('lotse.haushalt', obj(301)), false);
fall('Schlüssel 80 Zeichen', mitFeld('lotse.haushalt', { [x(80)]: 1 }), true);
fall('Schlüssel 81 Zeichen', mitFeld('lotse.haushalt', { [x(81)]: 1 }), false);
fall('Schlüssel __proto__', vg({ 'lotse.haushalt': '{"__proto__":{"x":1}}' }), false);
fall('Schlüssel constructor', mitFeld('lotse.haushalt', { constructor: 1 }), false);
fall('Schlüssel prototype', mitFeld('lotse.haushalt', { prototype: 1 }), false);
fall('Schlüssel mit Leerzeichen', mitFeld('lotse.haushalt', { 'a b': 1 }), false);
fall('Haushalt als Liste', mitFeld('lotse.haushalt', [1]), false);
for (const k of ['lotse.haken', 'lotse.ausziehen', 'lotse.schulden']) { fall(k + ' Objekt', mitFeld(k, { a: 1 }), true); fall(k + ' Liste', mitFeld(k, [1]), false); fall(k + ' Zahl', mitFeld(k, 3), false); }

// ---------- Leistungs-Check (lotse.state) ----------
const st = (o) => mitFeld('lotse.state', o);
fall('state ohne s', st({ p: { name: 'A' } }), false);
fall('state s als Liste', st({ s: [] }), false);
fall('state fremdes Feld', st({ s: {}, x: 1 }), false);
fall('state e/big Ja/Nein', st({ s: {}, e: true, big: false }), true);
fall('state e kein Ja/Nein', st({ s: {}, e: 1 }), false);
fall('state big kein Ja/Nein', st({ s: {}, big: 'x' }), false);
fall('state p alle Felder', st({ s: {}, p: { name: 'A', geb: '1980-01-01', strasse: 'S', ort: 'O', tel: '1' } }), true);
fall('state p fremdes Feld', st({ s: {}, p: { iban: 'DE' } }), false);
fall('state p als Liste', st({ s: {}, p: ['A'] }), false);
fall('state p Wert Zahl', st({ s: {}, p: { name: 5 } }), false);
fall('state p 200 Zeichen', st({ s: {}, p: { name: x(200) } }), true);
fall('state p 201 Zeichen', st({ s: {}, p: { name: x(201) } }), false);
fall('state p Zeilenumbruch', st({ s: {}, p: { strasse: 'a\nb' } }), false);
fall('state sf vollständig', st({ s: {}, sf: { pos: x(80), ja: new Array(300).fill(x(80)), k: new Array(40).fill('a'), t: 1 } }), true);
fall('state sf fremdes Feld', st({ s: {}, sf: { q: 1 } }), false);
fall('state sf als Liste', st({ s: {}, sf: [] }), false);
fall('state sf pos 81', st({ s: {}, sf: { pos: x(81) } }), false);
fall('state sf pos Zahl', st({ s: {}, sf: { pos: 3 } }), false);
fall('state sf ja 301', st({ s: {}, sf: { ja: new Array(301).fill('a') } }), false);
fall('state sf ja Eintrag 81', st({ s: {}, sf: { ja: [x(81)] } }), false);
fall('state sf ja Eintrag Zahl', st({ s: {}, sf: { ja: [1] } }), false);
fall('state sf ja kein Array', st({ s: {}, sf: { ja: 'a' } }), false);
fall('state sf k 41', st({ s: {}, sf: { k: new Array(41).fill('a') } }), false);
fall('state sf t 2', st({ s: {}, sf: { t: 2 } }), false);
fall('state bezug Ja/Nein', st({ s: { bezug: { wg: true, kiz: false } } }), true);
fall('state bezug null', st({ s: { bezug: null } }), true);
fall('state bezug Wert Zahl', st({ s: { bezug: { wg: 1 } } }), false);
fall('state bezug Liste', st({ s: { bezug: [true] } }), false);
fall('state Wert Text 200', st({ s: { a: x(200) } }), true);
fall('state Wert Text 201', st({ s: { a: x(201) } }), false);
fall('state Wert Objekt', st({ s: { a: { b: 1 } } }), false);

// ---------- Einfache Version (lotse.einfach) ----------
const es = (o) => mitFeld('lotse.einfach', o);
fall('einfach mit Liste zum Ankreuzen und an', es({ es: { a: 1, mz: { G: true } }, an: true }), true);
fall('einfach leer', es({}), true);
fall('einfach es null', es({ es: null }), true);
fall('einfach fremdes Feld', es({ es: {}, boese: 1 }), false);
fall('einfach fremdes Feld ohne es', es({ boese: 1 }), false);
fall('einfach an kein Ja/Nein', es({ an: 'ja' }), false);
fall('einfach als Liste', es([]), false);
fall('einfach es als Liste', es({ es: [] }), false);
fall('einfach Wert verschachtelt', es({ es: { a: { b: { c: 1 } } } }), false);

// ---------- Pfändungsschutz ----------
const pf = (o) => mitFeld('lotse.pfaendung', o);
for (const art of ['', 'lohn', 'konto']) fall('pfändung art „' + art + '“', pf({ art }), true);
fall('pfändung art unbekannt', pf({ art: 'x' }), false);
fall('pfändung Schritt 0 und 20', pf({ schritt: 0 }) && pf({ schritt: 20 }), true);
fall('pfändung Schritt 20', pf({ schritt: 20 }), true);
fall('pfändung Schritt 21', pf({ schritt: 21 }), false);
fall('pfändung Schritt -1', pf({ schritt: -1 }), false);
fall('pfändung Schritt 1,5', pf({ schritt: 1.5 }), false);
fall('pfändung Schritt Text', pf({ schritt: '1' }), false);
fall('pfändung fremdes Feld', pf({ iban: 'x' }), false);
fall('pfändung Wert Objekt', pf({ netto: { a: 1 } }), false);

// ---------- Pflege-Einschätzung ----------
const pg = (o) => mitFeld('lotse.pflegecheck', o);
const ANT = { v: 1, alterJahre: 80, pos: 500, vor: { a: 1 }, stufen: { '4.1': 2 }, m5: { a: [1, 2], b: { c: 1 } }, ink: [1], sonde: null };
fall('pflege vollständig', pg({ antworten: ANT, schaetzung: { pg: 2, punkte: 30, datum: '2026-12-01' } }), true);
fall('pflege fremdes Feld', pg({ x: 1 }), false);
fall('pflege Antwort fremdes Feld', pg({ antworten: Object.assign({}, ANT, { boese: 1 }) }), false);
fall('pflege pos 501', pg({ antworten: Object.assign({}, ANT, { pos: 501 }) }), false);
fall('pflege pos -1', pg({ antworten: Object.assign({}, ANT, { pos: -1 }) }), false);
fall('pflege pos 1,5', pg({ antworten: Object.assign({}, ANT, { pos: 1.5 }) }), false);
fall('pflege pos 0', pg({ antworten: Object.assign({}, ANT, { pos: 0 }) }), true);
fall('pflege alterJahre Objekt', pg({ antworten: Object.assign({}, ANT, { alterJahre: { a: 1 } }) }), false);
fall('pflege vor verschachtelt', pg({ antworten: Object.assign({}, ANT, { vor: { a: { b: 1 } } }) }), false);
fall('pflege vor null', pg({ antworten: Object.assign({}, ANT, { vor: null }) }), false);
fall('pflege m5 Liste', pg({ antworten: Object.assign({}, ANT, { m5: [1] }) }), false);
fall('pflege m5 Wert verschachtelt', pg({ antworten: Object.assign({}, ANT, { m5: { a: { b: { c: 1 } } } }) }), false);
fall('pflege ink 50 Einträge', pg({ antworten: Object.assign({}, ANT, { ink: new Array(50).fill(1) }) }), true);
fall('pflege ink 51 Einträge', pg({ antworten: Object.assign({}, ANT, { ink: new Array(51).fill(1) }) }), false);
fall('pflege sonde verschachtelt', pg({ antworten: Object.assign({}, ANT, { sonde: { a: { b: 1 } } }) }), false);
fall('pflege Schätzung fremdes Feld', pg({ schaetzung: { pg: 2, x: 1 } }), false);
fall('pflege Schätzung Datum falsch', pg({ schaetzung: { datum: '1.12.2026' } }), false);
fall('pflege Schätzung verschachtelt', pg({ schaetzung: { pg: { a: 1 } } }), false);

// ---------- Anträge, Widersprüche, Fristen ----------
fall('anträge 80 Leistungen', mitFeld('lotse.antraege', { v: 1, a: Object.fromEntries(Array.from({ length: 80 }, (_, i) => ['l' + i, {}])) }), true);
fall('anträge 81 Leistungen', mitFeld('lotse.antraege', { v: 1, a: Object.fromEntries(Array.from({ length: 81 }, (_, i) => ['l' + i, {}])) }), false);
fall('anträge Version 2', mitFeld('lotse.antraege', { v: 2, a: {} }), false);
fall('anträge fremdes Feld', mitFeld('lotse.antraege', { v: 1, a: {}, x: 1 }), false);
fall('anträge Eintrag kein Objekt', mitFeld('lotse.antraege', { v: 1, a: { wg: 1 } }), false);
fall('anträge a Liste', mitFeld('lotse.antraege', { v: 1, a: [] }), false);
const SCH = (e) => mitFeld('lotse.schreiben', { v: 1, e });
fall('Widersprüche alle 5 Arten', SCH(W.SCHREIBEN_ARTEN.map((art) => ({ art, text: 'T', datum: '2026-12-01' }))), true);
fall('Widersprüche 6 Einträge', SCH(W.SCHREIBEN_ARTEN.concat(['bs']).map((art) => ({ art, text: 'T' }))), false);
fall('Widerspruch doppelte Art', SCH([{ art: 'bs', text: 'a' }, { art: 'bs', text: 'b' }]), false);
fall('Widerspruch unbekannte Art', SCH([{ art: 'xx', text: 'a' }]), false);
fall('Widerspruch leerer Text', SCH([{ art: 'bs', text: '' }]), false);
fall('Widerspruch 20000 Zeichen mit Zeilen', SCH([{ art: 'bs', text: x(19990) + '\nEnde\n' }]), true);
fall('Widerspruch 20001 Zeichen', SCH([{ art: 'bs', text: x(20001) }]), false);
fall('[wg-schema-schreiben] Widerspruch 5001 Zeichen (über der allgemeinen Textgrenze; Fund 14.12.2026: ging nie mit)', SCH([{ art: 'bs', text: x(5001) }]), true);
fall('anderer Teil mit Text 5001 Zeichen bleibt abgelehnt', mitFeld('lotse.antraege', { v: 1, a: { wg: { notiz: x(5001) } } }), false);
fall('Widerspruch Steuerzeichen', SCH([{ art: 'bs', text: 'a\u0000' }]), false);
fall('Widerspruch Datum falsch', SCH([{ art: 'bs', text: 'a', datum: 'gestern' }]), false);
fall('Widerspruch fremdes Feld', SCH([{ art: 'bs', text: 'a', name: 'x' }]), false);
fall('Widersprüche Version 2', mitFeld('lotse.schreiben', { v: 2, e: [] }), false);
fall('Widersprüche e kein Array', mitFeld('lotse.schreiben', { v: 1, e: {} }), false);
const FR = (e, extra) => mitFeld('lotse.fristliste', Object.assign({ v: 1, e }, extra || {}));
fall('Fristen 50', FR(new Array(50).fill({ id: 'a', art: 'eigen' })), true);
fall('Fristen 51', FR(new Array(51).fill({ id: 'a', art: 'eigen' })), false);
fall('Frist kein Objekt', FR(['a']), false);
fall('Fristen fremdes Feld', FR([], { wb: {} }), false);
fall('Fristen Version 2', mitFeld('lotse.fristliste', { v: 2, e: [] }), false);
fall('Frist zu tief', FR([tief(8)]), false);

// ---------- Auswahl (Blatt für Ratsuchende) ----------
const Z = (k, art) => ({ art: art || 'p', k, de: null });
const BL = (o) => Object.assign({ l: 'de', rtl: false, zwei: false, titel: Z('Titel', 'h'), kopf: Z('Stand'), abschnitte: [{ teil: 'hilfen', h: Z('Hilfen', 'h3'), zeilen: [Z('Wohngeld', 'li')] }] }, o || {});
const AU = (b, extra) => Object.assign({ s: 1, typ: 'auswahl', name: 'X', blatt: b }, extra || {});
const ra = fall('Auswahl gültig', AU(BL()), true);
check('Auswahl: Blatt bereinigt (Zeilen mit art, k, de)', ra && ra.blatt.abschnitte[0].zeilen[0].k === 'Wohngeld' && ra.blatt.abschnitte[0].zeilen[0].de === null && ra.blatt.l === 'de', ra);
fall('Auswahl mit Daten', AU(BL(), { daten: {} }), false);
fall('Auswahl mit von', AU(BL(), { von: 'rs' }), false);
fall('Auswahl mit Sprache', AU(BL(), { l: 'de' }), false);
fall('Blatt fehlt', AU(undefined), false);
fall('Blatt fremdes Feld', AU(BL({ x: 1 })), false);
fall('Blatt Sprache unbekannt', AU(BL({ l: 'xx' })), false);
fall('Blatt rtl kein Ja/Nein', AU(BL({ rtl: 1 })), false);
fall('Blatt zwei kein Ja/Nein', AU(BL({ zwei: 'x' })), false);
fall('Blatt ohne Abschnitte', AU(BL({ abschnitte: [] })), false);
fall('Blatt 4 Abschnitte', AU(BL({ abschnitte: ['hilfen', 'unterlagen', 'fristen', 'briefe'].map((teil) => ({ teil, h: Z('H', 'h3'), zeilen: [] })) })), true);
fall('Blatt 5 Abschnitte', AU(BL({ abschnitte: ['hilfen', 'unterlagen', 'fristen', 'briefe', 'hilfen'].map((teil) => ({ teil, h: Z('H', 'h3'), zeilen: [] })) })), false);
fall('Blatt doppelter Abschnitt', AU(BL({ abschnitte: ['hilfen', 'hilfen'].map((teil) => ({ teil, h: Z('H', 'h3'), zeilen: [] })) })), false);
fall('Blatt unbekannter Abschnitt', AU(BL({ abschnitte: [{ teil: 'geld', h: Z('H', 'h3'), zeilen: [] }] })), false);
fall('Blatt Abschnitt fremdes Feld', AU(BL({ abschnitte: [{ teil: 'hilfen', h: Z('H', 'h3'), zeilen: [], x: 1 }] })), false);
fall('Blatt 600 Zeilen', AU(BL({ abschnitte: [{ teil: 'hilfen', h: Z('H', 'h3'), zeilen: new Array(600).fill(Z('a', 'li')) }] })), true);
fall('Blatt 601 Zeilen', AU(BL({ abschnitte: [{ teil: 'hilfen', h: Z('H', 'h3'), zeilen: new Array(601).fill(Z('a', 'li')) }] })), false);
fall('Blatt Zeilen kein Array', AU(BL({ abschnitte: [{ teil: 'hilfen', h: Z('H', 'h3'), zeilen: {} }] })), false);
fall('Zeile Art unbekannt', AU(BL({ titel: Z('T', 'script') })), false);
fall('Zeile leer', AU(BL({ titel: Z('', 'h') })), false);
fall('Zeile 2000 Zeichen', AU(BL({ kopf: Z(x(2000)) })), true);
fall('Zeile 2001 Zeichen', AU(BL({ kopf: Z(x(2001)) })), false);
fall('Zeile vorformatiert 20000 Zeichen mit Zeilen', AU(BL({ abschnitte: [{ teil: 'briefe', h: Z('H', 'h3'), zeilen: [Z(x(19000) + '\nEnde', 'pre')] }] })), true);
fall('Zeile vorformatiert 20001 Zeichen', AU(BL({ abschnitte: [{ teil: 'briefe', h: Z('H', 'h3'), zeilen: [Z(x(20001), 'pre')] }] })), false);
fall('Zeile mit Zeilenumbruch (nicht vorformatiert)', AU(BL({ kopf: Z('a\nb') })), false);
fall('Zeile Deutsch daneben', AU(BL({ kopf: { art: 'p', k: 'a', de: 'b' } })), true);
fall('Zeile Deutsch kaputt', AU(BL({ kopf: { art: 'p', k: 'a', de: 5 } })), false);
fall('Zeile fremdes Feld', AU(BL({ kopf: { art: 'p', k: 'a', de: null, x: 1 } })), false);
fall('Abschnitt-Überschrift fehlt', AU(BL({ abschnitte: [{ teil: 'hilfen', zeilen: [] }] })), false);
const rf = fall('Auswahl mit Fristen', AU(BL(), { fristen: { v: 1, e: [{ id: 'a', art: 'eigen', titel: 'T' }] } }), true);
check('Auswahl: Fristen als Kopie übernommen', rf && rf.fristen && rf.fristen.e[0].titel === 'T' && rf.fristen.v === 1, rf);
fall('Auswahl mit kaputten Fristen', AU(BL(), { fristen: { v: 1, e: 'x' } }), false);

// ---------- Leere gespeicherte Teile werden nie angeboten [wg-teile-leer] ----------
{
  const LEER = { 'lotse.fristliste': { v: 1, e: [] }, 'lotse.antraege': { v: 1, a: {} }, 'lotse.schreiben': { v: 1, e: [] }, 'lotse.pfaendung': { art: '', netto: '', schritt: 0 },
    'lotse.einfach': { es: { a: '', b: null, c: false, mz: {} } }, 'lotse.state': { s: { adults: 1, kids: 0, kidsU6: 0, kids14: 0, young: 0, miete: '', bezug: { wg: false } }, p: { name: '  ' } } };
  const VOLL = { 'lotse.fristliste': { v: 1, e: [{ id: 'a', art: 'eigen' }, { id: 'b', art: 'eigen' }] }, 'lotse.antraege': { v: 1, a: { wg: {} } }, 'lotse.schreiben': { v: 1, e: [{ art: 'bs', text: 'T' }] }, 'lotse.pfaendung': { art: 'lohn' },
    'lotse.einfach': { es: { a: 'x' } }, 'lotse.state': { s: { adults: 2 }, p: { name: 'Anna' } } };
  for (const k of Object.keys(LEER)) {
    const tl = W.vorgangTeile({ [k]: J(LEER[k]) });
    check('[wg-teile-leer] leer gespeichert, nicht angeboten: ' + k, tl.length === 0, tl);
    for (const leer of ['', '{}', 'null']) check('[wg-teile-leer] Rohwert „' + leer + '“ nicht angeboten: ' + k, W.vorgangTeile({ [k]: leer }).length === 0);
  }
  const ids = (d) => W.vorgangTeile(d).map((t) => t.id + (t.n ? ':' + t.n : '')).join(',');
  check('[wg-teile-leer] Gegenprobe mit Angaben: jeder Teil angeboten, Fristen und Widersprüche mit Anzahl, Name einzeln',
    ids(Object.fromEntries(Object.keys(VOLL).map((k) => [k, J(VOLL[k])]))) === 'state,p,einfach,pfaendung,antraege,schreiben:1,fristliste:2', ids(Object.fromEntries(Object.keys(VOLL).map((k) => [k, J(VOLL[k])]))));
  check('[wg-teile-leer] Pfändung nur mit Netto zählt', ids({ 'lotse.pfaendung': J({ netto: 1200 }) }) === 'pfaendung');
  check('[wg-teile-leer] Leistungs-Check: Bezug Ja zählt, andere Zahl Erwachsene zählt', ids({ 'lotse.state': J({ s: { bezug: { wg: true } } }) }) === 'state' && ids({ 'lotse.state': J({ s: { adults: 2 } }) }) === 'state' && ids({ 'lotse.state': J({ s: { adults: '1' } }) }) === '');
  check('[wg-teile-leer] Fristen/Anträge/Widersprüche kaputt: nicht angeboten', ids({ 'lotse.fristliste': '{"v":1}', 'lotse.antraege': '{"v":1,"a":[]}', 'lotse.schreiben': '{"e":"x"}' }) === '');
}

// ---------- Hülle: Code, Datei, Kopf-Bytes, Verschlüsselung ----------
(async () => {
  check('Weitergabe-Code: Klein-/Großschreibung, Leerzeichen, Striche, I/1 → L', W.codeNorm('k7qm 4xtr-9hcw') === 'K7QM4XTR9HCW' && W.codeNorm('ABCD-EFGH-JKI1') === 'ABCDEFGHJKLL' && W.codeNorm('ABCD.EFGH_JKLM') === 'ABCDEFGHJKLM');
  check('Weitergabe-Code: 11/13 Zeichen, 0 und O ungültig, kein Text', W.codeNorm('ABCDEFGHJKL') === null && W.codeNorm('ABCDEFGHJKLMN') === null && W.codeNorm('ABCDEFGHJK0M') === null && W.codeNorm('ABCDEFGHJKOM') === null && W.codeNorm(123456789012) === null && W.codeOk('ABCDEFGHJKLM') && !W.codeOk('x'));
  const cv = W.codeVorschlag();
  check('Code-Vorschlag: drei Blöcke à 4 aus 32 Zeichen, gültig', /^[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/.test(cv) && W.codeOk(cv), cv);
  check('alte PIN: 4 bis 12 Ziffern', W.pinOk('1234') && W.pinOk('123456789012') && !W.pinOk('123') && !W.pinOk('1234567890123') && !W.pinOk('12a4') && !W.pinOk(1234));
  check('PIN-Vorschlag: 6 Ziffern', /^\d{6}$/.test(W.pinVorschlag()));
  const inh = mitFeld('lotse.state', STATE);
  const code = await W.packen(inh, cv);
  check('verschlüsselt: SOLO-Kode, braucht Code, Art „code“, kein Klartext', code.startsWith('SOLO:') && W.brauchtCode(code) && W.geheimArt(code) === 'code' && W.istCode(code) && !code.includes('Anna'));
  const zur = await W.auspacken(code, cv.toLowerCase().replace(/-/g, ' '));
  check('entschlüsselt mit dem Code (Schreibweise egal): gleicher Inhalt', J(zur) === J(W.pruefen(inh)), zur);
  const art = (p) => p.then(() => 'ok', (e) => (e && e.art) || 'ausnahme');
  check('falscher Code → pinFalsch, ungültiger Code → pinFalsch, ohne Code → pin', (await art(W.auspacken(code, 'ABCD-EFGH-JKLM'))) === 'pinFalsch' && (await art(W.auspacken(code, 'xyz'))) === 'pinFalsch' && (await art(W.auspacken(code, ''))) === 'pin' && (await art(W.auspacken(code, null))) === 'pin');
  check('packen ohne gültigen Code → pin, mit ungültigem Inhalt → schema', (await art(W.packen(inh, '123'))) === 'pin' && (await art(W.packen({ s: 2 }, cv))) === 'schema');
  const probe = await W.packenProbe(inh);
  check('Probe (nur Größe): unverschlüsselt, ohne Code lesbar', W.geheimArt(probe) === null && !W.brauchtCode(probe) && J(await W.auspacken(probe)) === J(W.pruefen(inh)));
  // Kopf-Bytes
  const b64 = (arr) => 'SOLO:' + Buffer.from(Uint8Array.from(arr)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  check('Kopf: falsche Version, unbekannte Merker, Code ohne Verschlüsselung, zu kurz → kein Kode', !W.istCode(b64([2, 0, 1])) && !W.istCode(b64([1, 8, 1])) && !W.istCode(b64([1, 4, 1])) && !W.istCode(b64([1, 0])) && !W.istCode(b64([1, 2].concat(new Array(16 + 12 + 16).fill(0)))) && W.istCode(b64([1, 2].concat(new Array(16 + 12 + 17).fill(0)))) && W.istCode(b64([1, 0, 123])) && !W.istCode('XSOLO:AQA') && !W.istCode(5));
  check('Kopf: Art je Merker (offen / alte PIN / Code)', W.geheimArt(b64([1, 0, 1])) === null && W.geheimArt(b64([1, 2].concat(new Array(45).fill(0)))) === 'pin' && W.geheimArt(b64([1, 6].concat(new Array(45).fill(0)))) === 'code' && W.brauchtCode(b64([1, 6].concat(new Array(45).fill(0)))) && !W.brauchtCode('kaputt'));
  // Datei
  const d = W.datei(code);
  const fe = (fn) => { try { fn(); return 'ok'; } catch (e) { return e.art; } };
  check('Datei: hin und zurück, mit BOM und Leerzeichen, auch der nackte Kode', W.ausDatei(d) === code && W.ausDatei('﻿  ' + d + '\n') === code && W.ausDatei('  ' + code + ' ') === code);
  check('Datei: fremdes Feld, falsches Format, Version 0, kein JSON, kein Text → format', ['{"format":"solo","v":1,"code":"' + code + '","x":1}', '{"format":"pdf","v":1,"code":"' + code + '"}', '{"format":"solo","v":0,"code":"' + code + '"}', 'kein json', '[1]'].every((t) => fe(() => W.ausDatei(t)) === 'format') && fe(() => W.ausDatei(5)) === 'format');
  check('Datei: über 2 MB → zuGross, Kode über 1 MB → zuGross', fe(() => W.ausDatei(x(W.MAX_DATEI + 1))) === 'zuGross' && fe(() => W.ausDatei('SOLO:' + x(1024 * 1024))) === 'zuGross');

  // ---------- [wg-nativ-ohne] App ohne App-Plugin: kein Absturz, später doch noch einrichtbar ----------
  const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start' });
  await K.warte(50);
  let wurf = null;
  try { await s.w.Weitergabe.nativInit(null); await s.w.Weitergabe.nativInit({ app: undefined, fs: {} }); await s.w.Weitergabe.nativInit({ fs: {} }); } catch (e) { wurf = e; }
  check('[wg-nativ-ohne] Start ohne App-Plugin (null, ohne app): kein Absturz', !wurf, String(wurf));
  const hoerer = {};
  await s.w.Weitergabe.nativInit({ app: { addListener: (nm, fn) => { hoerer[nm] = fn; return Promise.resolve({ remove() {} }); } }, fs: { readFile: () => Promise.resolve({ data: 'x' }) }, ios: false, zeigen() {}, merker: null });
  check('[wg-nativ-ohne] danach mit Plugin: Öffnen-Meldung wird gehört (vorher nichts eingerichtet)', typeof hoerer.appUrlOpen === 'function');
  check('[wg-nativ-ohne] keine Skriptfehler', s.errors.length === 0, s.errors);
  s.w.close();

  // ---------- [wg-herkunft] Hinweis „ausgefüllt auf …“: nur bei anderer Sprache, von Ratsuchenden oder fremder Schrift ----------
  // Ganzer Vorgang ohne „von“ (Beratung → Ratsuchende), Sprache je Fall; beim Empfänger (Start, ohne Lizenz) über „Datei öffnen“ eingelesen.
  for (const [l, soll, von] of [['ar', true], ['de', false], [null, false], ['de', true, 'rs']]) {
    const mem = { 'lotse.ack': '1' };
    const R = K.seite(mem, { fassung: 'start' });
    await K.warte(60);
    K.nav(R, 'ordner'); await K.warte(30);
    const cv2 = W.codeVorschlag();
    const inhalt = Object.assign({ s: 1, typ: 'vorgang', name: 'Fam', datum: '2026-12-14', daten: { 'lotse.state': J({ s: { adults: 1, miete: 480 } }) } }, l ? { l } : {}, von ? { von } : {});
    const text = W.datei(await W.packen(inhalt, cv2));
    await R.w.Weitergabe.ausDateiEin({ size: text.length, text: () => Promise.resolve(text) });
    await K.bis(() => R.$('kwImpCode'), 4000);
    if (R.$('kwImpCode')) { R.$('kwImpCode').value = cv2; R.$('kwImpCodeOk').click(); }
    await K.bis(() => R.$('kwImpSpeichern'), 8000);
    if (R.$('kwImpSpeichern')) R.$('kwImpSpeichern').click();
    await K.bis(() => R.$('kwImpOk'), 4000);
    const gespeichert = !!R.$('kwImpOk');
    if (R.$('kwImpOeffnen')) R.$('kwImpOeffnen').click();
    await K.warte(400);
    const hk = mem['lotse.herkunft'];
    check('[wg-herkunft] Vorgang mit Sprache ' + l + (von ? ' von Ratsuchenden' : '') + ': Herkunfts-Hinweis ' + (soll ? 'gemerkt (Sprache ' + l + ')' : 'nicht gemerkt'), gespeichert && (soll ? !!hk && JSON.stringify(JSON.parse(hk)) === JSON.stringify({ v: 1, von: von || null, l, datum: '2026-12-14', fremd: [] }) : !hk), [gespeichert, hk, R.$('kwImpMsg') && R.$('kwImpMsg').textContent]);
    check('[wg-herkunft] Sprache ' + l + ': Angaben übernommen, keine Skriptfehler', /"miete":480/.test(mem['lotse.state'] || '') && R.errors.length === 0, [mem['lotse.state'], R.errors]);
    R.w.close();
  }

  // ---------- [wg-import-meldung] Kode direkt eingelesen (QR-Code): Meldung je Ursache (zu groß / kein gültiger Kode) ----------
  {
    const R = K.seite({ 'lotse.ack': '1' }, { fassung: 'start' });
    await K.warte(60); K.nav(R, 'ordner'); await K.warte(30);
    const DEs = require('../dist/i18n-start.js').de;
    await R.w.Weitergabe.importStart('SOLO:' + x(1024 * 1024 + 10, 'A'));
    check('[wg-import-meldung] Kode über 1 MB: „zu groß“', R.$('kwImpMsg').textContent === DEs['kw.imp.f.zuGross'], R.$('kwImpMsg').textContent);
    await R.w.Weitergabe.importStart('SOLO:AQ');
    check('[wg-import-meldung] kaputter Kode: Format-Meldung, keine Vorschau', R.$('kwImpMsg').textContent === DEs['kw.imp.f.format'] && !R.$('kwImpTeile'), R.$('kwImpMsg').textContent);
    check('[wg-import-meldung] keine Skriptfehler', R.errors.length === 0, R.errors);
    R.w.close();
  }
  // ---------- [wg-fristen-haken] Blatt mit Fristen: Fristen nur übernehmen, wenn der Haken „Fristen“ gesetzt ist (Überlebender weitergabe.js:641) ----------
  for (const haken of [false, true]) {
    const mem = { 'lotse.ack': '1' };
    const R = K.seite(mem, { fassung: 'start' });
    await K.warte(60);
    K.nav(R, 'ordner'); await K.warte(30);
    const cv3 = W.codeVorschlag();
    const inhalt = { s: 1, typ: 'auswahl', name: 'Blatt', datum: '2026-12-14', blatt: BL(), fristen: { v: 1, e: [{ id: 'f1', art: 'eigen', titel: 'Unterlagen abgeben', basis: { fest: '2027-02-01' }, quelle: 'hand' }] } };
    const text = W.datei(await W.packen(inhalt, cv3));
    await R.w.Weitergabe.ausDateiEin({ size: text.length, text: () => Promise.resolve(text) });
    await K.bis(() => R.$('kwImpCode'), 4000);
    if (R.$('kwImpCode')) { R.$('kwImpCode').value = cv3; R.$('kwImpCodeOk').click(); }
    await K.bis(() => R.$('kwImpSpeichern'), 8000);
    const fh = R.d.querySelector('#kwImpTeile input[data-kwimp="fristen"]');
    check('[wg-fristen-haken] Vorschau: Haken „Fristen“ vorhanden', !!fh);
    if (fh && fh.checked !== haken) { fh.checked = haken; fh.dispatchEvent(new R.w.Event('change', { bubbles: true })); }
    if (R.$('kwImpSpeichern')) R.$('kwImpSpeichern').click();
    await K.bis(() => R.$('kwImpOk'), 4000);
    const gespeichert = !!R.$('kwImpOk');
    if (R.$('kwImpOeffnen')) R.$('kwImpOeffnen').click();
    await K.warte(400);
    const fl = JSON.parse(mem['lotse.fristliste'] || '{"e":[]}').e;
    check('[wg-fristen-haken] Haken ' + (haken ? 'gesetzt: Frist übernommen' : 'nicht gesetzt: keine Frist übernommen') + ', Blatt gespeichert', gespeichert && (haken ? fl.some((e) => e.titel === 'Unterlagen abgeben' && e.bis === '2027-02-01') : !fl.some((e) => e.titel === 'Unterlagen abgeben')) && !!mem['lotse.klient-blatt'], [gespeichert, fl, !!mem['lotse.klient-blatt']]);
    check('[wg-fristen-haken] keine Skriptfehler', R.errors.length === 0, R.errors);
    R.w.close();
  }

  console.log(fehl ? fehl + ' von ' + n + ' Prüfungen [wg-schema] fehlgeschlagen' : 'OK [wg-schema]: ' + n + ' Prüfungen');
  process.exit(fehl ? 1 : 0);
})().catch((e) => { { // [wg-asyl] Eintrag zu Asylbewerberleistungen in „Meine Anträge“ oder im Laufzettel geht nie mit (beide Richtungen: derselbe Weg)
  const d = (a, h) => ({ 'lotse.state': J(STATE), 'lotse.antraege': J({ v: 1, a }), 'lotse.haken': J(h) }), bau = (x) => W.vorgangBauen(x, {}, { name: 'A', datum: '2026-12-25' });
  const o = bau(d({ asylblg: { s: 'ab' }, wohngeld: { s: 'vor' } }, { 'asylblg|u.pass': true, 'wohngeld|u.miet': true })); check('[wg-asyl] weg, der Rest bleibt', !/asyl/i.test(J(o)) && !!JSON.parse(o.daten['lotse.antraege']).a.wohngeld && JSON.parse(o.daten['lotse.haken'])['wohngeld|u.miet'] === true, o);
  const n1 = d({ asylblg: { s: 'ab' } }, { 'asylblg|u.pass': true }), o1 = bau(n1); check('[wg-asyl] nur dieser Eintrag: Teil gar nicht angeboten, nichts im Paket', !W.vorgangTeile(n1).some((y) => y.id === 'antraege' || y.id === 'haken') && !o1.daten['lotse.antraege'] && !o1.daten['lotse.haken']); check('[wg-asyl] eigener Vorgang bleibt', /asylblg/.test(n1['lotse.antraege'])); }
console.log('FAIL [wg-schema] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
