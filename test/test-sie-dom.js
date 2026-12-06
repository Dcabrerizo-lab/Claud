// Sie-Prüfung in der laufenden App (Block B, Punkt 4; Übergabe 05.12.2026): SoLo Pflege & Rente spricht auf allen Hauptseiten und in „Brief prüfen“
// in Deutsch, Arabisch, Persisch, Dari und Englisch niemanden mit Du an – auch nicht über Ersatztexte (deutscher Standardtext im Code, wenn ein
// Schlüssel fehlt, und die festen deutschen Texte von „Brief prüfen“, die in jeder App-Sprache deutsch sind).
// Ergänzt test/test-sie-ebene.js (prüft die Sprachdateien und die Ersatztexte der Pflegegrad-Einschätzung statisch) um das, was wirklich
// sichtbar ist (gebaute App im Speicher, JSDOM; Seiten und Textauswahl: test/pflege-seiten.js).
// - Deutsch und deutsche Ersatztexte in jeder Sprache: tools/sie-schluessel.js hatDu (Pronomen, Imperative)
// - Persisch und Dari: tools/sie-schluessel.js DU_FA (höflich „شما“)
// - Arabisch, Englisch: keine deutschen Du-Texte als Ersatz (die arabische Anrede selbst ist noch muttersprachlich zu prüfen)
// - Keine sichtbaren Schlüssel statt Text (z. B. „sux.wohnort“)
// - Hilfe-Fenster (Häufige Fragen, Fehler melden) und Hinweis t.weg.wgBezug auf der Karte Grundsicherung im Alter (Einzelpunkte 06.12.2026)
'use strict';
const fs = require('fs');
const path = require('path');
const { render } = require('../scripts/build.js');
const S = require('../tools/sie-schluessel.js');
const { app, warte } = require('./pflege-seiten.js');

let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 500) : ''); } };
const SPRACHEN = ['de', 'ar', 'fa', 'fa-AF', 'en'];
const SCHLUESSEL = /^[a-z][a-zA-Z]*(?:\.[\w-]+)+$/;
const tag = (nTage) => { const d = new Date(Date.now() + nTage * 864e5); return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.${d.getFullYear()}`; };
const muster = (name) => fs.readFileSync(path.join(__dirname, 'erweiterungen', 'muster', 'feste', name), 'utf8')
  .replace(/\{BRIEFDATUM\}/g, tag(-3)).replace(/\{VORHER\}/g, tag(-60)).replace(/\{ALT\}/g, tag(-70)).replace(/\{TERMIN\}/g, tag(10)).replace(/\{FRIST\}/g, tag(14));
// Briefe für „Brief prüfen“: Bescheid mit Widerspruchsfrist, Widerspruchsbescheid (Klage), Anhörung, Einladung zur Begutachtung
const BRIEFE = ['pk-bescheid-ohne-gutachten.txt', 'drv-widerspruchsbescheid.txt', 'drv-anhoerung.txt', 'pk-einladung-begutachtung.txt'];

function pruefe(T, texte, lang) {
  const du = texte.filter((x) => S.hatDu(x));
  ok(T('keine Du-Anrede (auch keine deutschen Ersatztexte mit Du)'), du.length === 0, du.slice(0, 4));
  if (lang === 'fa' || lang === 'fa-AF') { const fa = texte.filter((x) => S.DU_FA.test(x)); ok(T('Persisch/Dari höflich (keine Du-Formen)'), fa.length === 0, fa.slice(0, 4).map((x) => [x.match(S.DU_FA)[0], x])); }
  const roh = texte.filter((x) => SCHLUESSEL.test(x));
  ok(T('keine Schlüssel statt Text'), roh.length === 0, roh.slice(0, 4));
}

(async () => {
  const html = render({ variante: 'pflege' }).html;
  for (const lang of SPRACHEN) {
    const a = app(html); await warte(60);
    if (lang !== 'de') { a.w.__solo.lang(lang); await warte(30); }
    ok(`[${lang}] App-Sprache gesetzt`, a.d.documentElement.lang === lang, a.d.documentElement.lang);
    let alle = 0;
    for (const s of a.SEITEN) {
      await s.weg();
      const t = a.texte(s.wurzel()); alle += t.length;
      ok(`[${lang}] ${s.name}: Seite geöffnet, Text da`, t.length >= 3, t.length);
      pruefe((x) => `[${lang}] ${s.name}: ${x}`, t, lang);
    }
    ok(`[${lang}] mindestens 80 sichtbare Texte der Hauptseiten geprüft`, alle >= 80, alle);
    // Hilfe-Fenster: „Häufige Fragen“ (alle Antworten aufgeklappt) und „Fehler melden“ (in der Variante sichtbar, docs/VARIANTE-PFLEGE.md „Hilfe“)
    {
      const $ = a.$;
      a.klick($('hilfeKnopf')); await warte(30);
      $('hilfeFaq').querySelectorAll('details').forEach((x) => { x.open = true; });
      $('hilfeTechnikZeile').hidden = false; // Hinweis zu technischen Fehlern (erscheint sonst nur nach einem Skriptfehler)
      await warte(10);
      const t = a.texte($('hilfeFenster'));
      const faq = $('hilfeFaq').querySelectorAll('details').length;
      ok(`[${lang}] Hilfe: Fenster offen, ${faq} Fragen aufgeklappt, „Fehler melden“ sichtbar`, a.sichtbar($('hilfeFenster')) && faq >= 8 && a.sichtbar($('hilfeFehler')) && t.length >= 12, [faq, t.length]);
      pruefe((x) => `[${lang}] Hilfe (Häufige Fragen, Fehler melden): ${x}`, t.concat([...$('hilfeFaq').querySelectorAll('details p')].map((x) => x.textContent)), lang);
      $('hilfeTechnikZeile').hidden = true;
      a.klick($('hilfeZu')); await warte(30);
    }
    // Karte „Grundsicherung im Alter“, wenn schon Wohngeld läuft: Hinweis t.weg.wgBezug (Verkaufsreife Pflege 05.12.2026, Fund 1)
    {
      a.w.__solo.set({ gebJahr: 1952, ek1Art: 'rente', ek1Brutto: 1100, ek1Netto: 968, miete: 480, plz: '91207', plzOrt: 'ja', mietstufe: '3', vermoegen: 2000, bezug: { wohngeld: true } });
      await warte(40);
      const karte = a.d.querySelector('#cards article[data-id="gsa"]');
      const tx = karte ? [...karte.querySelectorAll('p, li')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean) : [];
      const wg = a.w.__solo.eval().results.find((r) => r.id === 'gsa');
      ok(`[${lang}] Karte Grundsicherung im Alter mit laufendem Wohngeld: Hinweis „nur statt Wohngeld“ vorn`, !!karte && !!wg && wg.tx[0][0] === 'weg.wgBezug' && tx.length > 0, wg && wg.tx);
      pruefe((x) => `[${lang}] Karte mit Hinweis t.weg.wgBezug: ${x}`, tx, lang);
    }
    // „Brief prüfen“ mit Ergebnis (feste deutsche Texte aus erweiterungen/vorschau.js, in der Pflege-App über das Sie-Wörterbuch)
    for (const b of BRIEFE) {
      const s = a.SEITEN.find((x) => x.name === 'Brief bekommen'); await s.weg();
      const $ = a.$;
      if ($('briefKacheln').hidden) { a.klick($('briefZurueck')); await warte(20); }
      a.klick($('elPaste')); $('elText').value = muster(b); a.klick($('elLesen')); await warte(10); a.klick($('elJa')); await warte(20);
      for (let i = 0; i < 3; i++) { a.d.querySelectorAll('.pp-datum-ok').forEach((x) => { if (a.sichtbar(x)) a.klick(x); }); await warte(15); }
      const t = a.texte($('v-briefe'));
      ok(`[${lang}] Brief ${b}: Ergebnis sichtbar`, t.length > 5 && /\d\d\.\d\d\.\d{4}/.test(t.join(' ')), t.slice(0, 5));
      pruefe((x) => `[${lang}] Brief ${b}: ${x}`, t, lang);
    }
    ok(`[${lang}] ohne Skriptfehler`, !a.errors.length, a.errors);
  }
  // Gegenprobe: Die Prüfung erkennt Du-Texte und rohe Schlüssel
  ok('Gegenprobe: „Trag das Datum ein“ und „Bist du …“ werden erkannt', S.hatDu('Trag das Datum ein. Dann zeigt SoLo die Frist.') && S.hatDu('Bist du nicht einverstanden?'));
  ok('Gegenprobe: Schlüssel „bp.wid.bis“ wird erkannt, Satz nicht', SCHLUESSEL.test('bp.wid.bis') && !SCHLUESSEL.test('Widerspruch bis 05.01.2027'));
  console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `[sie-dom] SoLo Pflege & Rente ohne Du (de, ar, fa, fa-AF, en; Hauptseiten, Hilfe, Karte mit Wohngeld-Hinweis und Brief prüfen): alle ${n} Prüfungen bestanden`);
  process.exit(f ? 1 : 0);
})();
