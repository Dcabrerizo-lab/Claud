// Gemeinsame Hilfen der Ablauf-Tests für den Antragsweg (test/test-kette-antraege*.js): SoLo Start in JSDOM, bedient wird die Oberfläche.
// Der Weg bis zur fertigen Datei läuft echt; nur das Schreiben in die amtliche PDF-Datei ist ersetzt (die PDFs liegen nicht im Repo): gefangen werden Vordruck und Einträge, die das PDF-Werkzeug bekäme.
'use strict';
const { warte, bis, fire } = require('./kette-hilfe.js'), { fahre } = require('./antraege-fahrer.js');
const klick = (s, e) => e.dispatchEvent(new s.w.MouseEvent('click', { bubbles: true }));
const knoepfe = (s, wo) => [...(wo || s.d).querySelectorAll('button')], knopf = (s, text, wo) => knoepfe(s, wo).find((b) => (text instanceof RegExp ? text.test(b.textContent) : b.textContent.trim() === text));
const blatt = (s) => s.d.querySelector('#aw .aw'), titel = (s) => ((blatt(s) && blatt(s).querySelector('h2')) || {}).textContent || '', offen = (s) => { const a = s.$('aw'); return !!a && !a.hidden; };
const setzt = (s, e, v) => { e.value = v; fire(s, e, 'input'); fire(s, e, 'change'); };
const seite = (s) => (s.w.__awModul ? s.w.__awModul.seite() : '');
const gespeichert = (s) => s.w.__solo.fertig();
const daten = (s, name) => s.w.__solo.vgDaten(s.w.__solo.vgListe().find((v) => v.name === (name || s.w.__solo.aktiv())).id);
const akte = (s, name) => { const t = daten(s, name)['lotse.akte']; return t ? JSON.parse(t) : null; };
// ctx beim Öffnen mitlesen und das PDF-Schreiben fangen: s.dateien = [{ vordruck, person, werte: { Feld: Wert }, name }]
async function vorbereiten(s) {
  await bis(() => s.w.__solo && s.w.__solo.vgListe().length); s.dateien = []; s.geholt = [];
  await new Promise((r) => (s.w.AntragswegApp.laden ? s.w.AntragswegApp.laden(() => r()) : r()));
  for (const M of [s.w.Antragsfragen, s.w.Antragsweg]) {
    const o = M.oeffnen; if (o.__kette) continue;
    M.oeffnen = function (z, c, q) {
      s.w.__awCtx = c; s.w.__awModul = M; const leer = () => Promise.resolve({});
      Object.assign(c.pdf, { pdfjs: leer, lib: leer, zeichner: () => Promise.resolve(null), schrift: () => Promise.resolve(null), vordruck: (v) => Promise.resolve({ v }) });
      const gib = c.pdf.ausgeben; c.pdf.ausgeben = (b, n) => { if (b && b.__satz) { b.__satz.name = n; s.dateien.push(b.__satz); return Promise.resolve(); } return gib(b, n); };
      c.vordrucke = (l, weiter) => { s.geholt = l.slice(); return weiter(); };
      const satz = (v, person, l) => ({ __satz: { vordruck: v, person: person || 0, werte: l } });
      if (c.antraege) c.antraege.concat(c.tabellen || []).forEach((T) => { T.weg.fuellen = (w, b, e, x) => Promise.resolve({ bytes: satz(x.vordruck, x.person, e), hand: [] }); });
      else c.pdf.fuellen = (L, b, fassung, e) => Promise.resolve(satz(b.v, 0, e));
      return o.call(M, z, c, q);
    }; M.oeffnen.__kette = true;
  }
}
const check = async (s, state) => { s.w.__solo.set(state); s.w.__solo.speichern(); await gespeichert(s); };
// Antrag schließen; kommt danach die Seite „Diese Angaben auch für den Check nutzen?“ (src/akte-check-app.js), dort „Jetzt nicht“
const zu = (s) => { s.w.AntragswegApp.schliessen(); if (offen(s)) { const b = blatt(s).querySelector('.ac-spaeter'); if (b) klick(s, b); } };
// Check → Ergebnis → Karte → Mappe → „Antrag ausfüllen lassen“
async function ueberMappe(s, id) {
  if (offen(s)) zu(s); if (!s.$('mappe').hidden) klick(s, s.$('mappeClose'));
  klick(s, s.d.querySelector('#appnav [data-ansicht="start"]')); klick(s, s.$('goLeistungen'));
  const k = s.d.querySelector('#cards [data-antrag="' + id + '"]'); if (!k) return 'keine Karte'; klick(s, k);
  const a = s.d.querySelector('#mappe [data-aw-start="' + id + '"]'); if (!a) return 'kein Knopf in der Mappe'; klick(s, a);
  return (await bis(() => offen(s) && titel(s), 5000)) ? '' : 'Blatt öffnet nicht';
}
const direkt = async (s, id) => { if (offen(s)) zu(s); s.w.AntragswegApp.oeffnen(id); await bis(() => offen(s) && titel(s), 5000); };
const FESTE = { str: 'Clarsbacher Straße', nr: '67', plz: '90419', ort: 'Nürnberg', staat: 'deutsch', geburtsort: 'Fürth', familienstand: 'ledig', zuMir: 'leiblich', beantragen: 'ja', status: 'beantragen', beiMir: 'ja', staendig: 'ja', eigen: 'ja', lebt: 'ja', wohnArt: 'miete' };
const anschrift = (o) => Object.assign({ anschrift: [{ fest: 'ja', str: o.str, nr: o.nr, plz: o.plz, ort: o.ort }] }, o); // Anträge, die die Anschrift in einem Kürzel fragen
// Fragen-Bildschirm bis zum Schluss (test/antraege-fahrer.js)
const fragen = (s, personen, antworten, start) => s.w.eval('(' + fahre.toString() + ')(' + JSON.stringify({ start: start || 1, personen, antworten: anschrift(Object.assign({}, FESTE, antworten)) }) + ')');
// Jobcenter: Seite für Seite. feste: { Feldname: Wert | [je Person] } für [data-aw]-Felder; tippen: { Seite: [Knopftext oder data-aw-id] } (je Seite einmal, wenn noch nicht gewählt)
const JC_FELDER = { kasse: 'AOK Bayern', ag: 'Bäckerei Muster', agStr: 'Hauptstraße', agNr: '1', agPlz: '90419', agOrt: 'Nürnberg', geburtsland: 'Deutschland', personenWohnung: '3', grundmiete: '650', nebenkosten: '100', heizkosten: '100', brutto: '1000', netto: '800' };
const JC_TIPPEN = { herkunft: [], familie: ['ledig', 'Alle Kinder sind meine eigenen'], arbeit: ['Im selben Monat'], lage: [], kasse: ['gesetzlich:0', 'gesetzlich:1', 'gesetzlich:2'], einnahmen: ['kindergeld:ja:1', 'kindergeld:ja:2', 'Kindergeld:0'], wohnen: ['Miete, Nebenkosten und Heizung einzeln', 'Über die Heizung im Haus', 'Nein'], vermoegen: ['Stimmt nicht mehr'], beginn: ['Ab sofort'] };
function jobcenter(s, personen, feste, tippen) {
  const F = Object.assign({}, FESTE, JC_FELDER, feste), T = Object.assign({}, JC_TIPPEN, tippen), gefragt = [], getippt = {}, spaeter = []; let k = 0;
  const felder = () => { const n = {}; [...blatt(s).querySelectorAll('input[data-aw],textarea[data-aw]')].forEach((e) => {
    const f = e.getAttribute('data-aw'), i = n[f] = f in n ? n[f] + 1 : 0, key = seite(s) + ':' + f + ':' + i; if (e.type === 'checkbox' || e.type === 'radio' || e.value) return; if (gefragt.indexOf(key) < 0) gefragt.push(key);
    const v = f in (personen[i] || {}) && seite(s) === 'haushalt' ? personen[i][f] : Array.isArray(F[f]) ? F[f][i] : F[f]; if (v !== undefined) setzt(s, e, v); }); };
  // Rückfrage „Bei … steht: …“ (src/leistungen-bekannt.js): Die Antwort hier gilt
  const abgleich = () => { for (let i = 0; i < 8; i++) { const b = [...blatt(s).querySelectorAll('[data-aw-fakt^="abgleich:"] button')].find((x) => /^(Meine Antwort hier stimmt|Stimmt nicht mehr)$/.test(x.textContent.trim())); if (!b) return; klick(s, b); } };
  for (; k < 60 && seite(s) !== 'paket'; k++) {
    abgleich();
    const vor = seite(s); felder();
    if (!getippt[vor]) (T[vor] || []).forEach((t) => { const b = [...blatt(s).querySelectorAll('[data-aw-id]')].find((x) => x.getAttribute('data-aw-id') === t) || knopf(s, t, blatt(s)); if (b && b.getAttribute('aria-pressed') !== 'true') { klick(s, b); gefragt.push(vor + ':' + t); } }); getippt[vor] = true; felder();
    klick(s, blatt(s).querySelector('.aw-weiter')); if (seite(s) !== vor) continue;
    spaeter.push(vor + ': ' + (blatt(s).querySelector('.aw-meldung') || {}).textContent); const t = knopf(s, 'Weiß ich gerade nicht, ich trage es später selbst ein', blatt(s)) || knopf(s, 'Später', blatt(s)); if (t) klick(s, t);
  }
  return { gefragt, spaeter, runden: k, ende: titel(s) };
}
// Vordrucke füllen lassen und die gefangenen Sätze liefern; je = true: Jobcenter, Formular für Formular (die gemeinsame Druckdatei braucht echte PDFs)
// „Was stimmt?“ (Check und Antrag verschieden, src/akte-check-app.js) kommt vor dem Erstellen: hier „So lassen“, gemerkt in s.streit. Beide Richtungen prüft test/test-akte-check-app.js
function soLassen(s) { if (!/^Was stimmt\?/.test(titel(s))) return; (s.streit = s.streit || []).push([...blatt(s).querySelectorAll('.ac-streit')].map((z) => z.dataset.ac)); klick(s, blatt(s).querySelector('.ac-spaeter')); }
async function fuellen(s, je) {
  const vor = s.dateien.length, b = blatt(s); [...b.querySelectorAll('[data-af^="stelle."] button')].filter((x) => x.textContent === 'Ja').forEach((x) => klick(s, x));
  if (je) { for (const f of [...b.querySelectorAll('details.aw-form')].map((x) => x.getAttribute('data-aw-form'))) { const n = s.dateien.length; klick(s, knopf(s, 'Nur dieses Formular speichern', blatt(s).querySelector('[data-aw-form="' + f + '"]'))); soLassen(s); await bis(() => s.dateien.length > n, 4000); } return { knopf: '', dateien: s.dateien.slice(vor) }; }
  const l = [...blatt(s).querySelectorAll('.aw-weiter')].pop(); if (!/ausfüllen und speichern|in einer Datei/.test(l.textContent)) return { knopf: l.textContent, dateien: [] };
  klick(s, l); soLassen(s); await bis(() => s.d.querySelector('#aw [data-af-teil="ergebnis"]'), 8000); await warte(20); return { knopf: l.textContent, dateien: s.dateien.slice(vor) };
}
module.exports = { zu, klick, knopf, knoepfe, blatt, titel, offen, setzt, seite, gespeichert, daten, akte, vorbereiten, check, ueberMappe, direkt, fragen, jobcenter, fuellen, FESTE };
