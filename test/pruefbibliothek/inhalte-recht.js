// Prüfbibliothek Inhalte – Rechtstexte je Fassung (Auftrag David 12.12.2026; Vertriebsreife 12.12.2026: Impressum-Name, Datenschutzerklärung
// unvollständig, Nutzungsbedingungen widersprechen der App).
// Ergänzt (nicht doppelt): test/test-anbieter.js (Anbieter je Plattform, Kopien site/ und docs/), test/test-variante-recht.js (Pflege: Sie-Form,
// Zweckbestimmung, Entwurf der Nutzungsbedingungen).
//  1. [pb-impressum] je Fassung (gebaute Web-Datei): Impressum mit Name, Straße und Hausnummer, PLZ und Ort, E-Mail
//  2. [pb-name] Name des Anbieters überall gleich und vollständig „David Cabrerizo y Polo“ (Impressum, Datenschutz, Nutzungsbedingungen, Store)
//     und Anschrift/E-Mail in allen Rechtstexten gleich
//  3. [pb-anrede-recht] Rechtstexte von SoLo (Datenschutz, Nutzungsbedingungen, Impressum in der App) duzen; Pflege siezt (dort test-variante-recht.js)
//  4. [pb-datenschutz] jede Datenverarbeitung im Code der Fassung steht in ihren Datenschutzerklärungen (test/pruefbibliothek/inhalte-datenschutz.json);
//     Code, der in einer Fassung im Paket, aber nicht erreichbar ist (nichtFassung), nur mit Beleg
//  5. [pb-nutzung] Nutzungsbedingungen: Zahl der Leistungen wie in der App (test/karten.js); „kein Konto, kein Server“ passt zu den Netzprüfungen
// Aufruf: node test/pruefbibliothek/inhalte-recht.js
'use strict';
const path = require('path');
const G = require('./inhalte-gemeinsam.js');
const { pruefe, ende } = G.sammler('pb-recht');
const ohneTags = (s) => s.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ');
const NAME = 'David Cabrerizo y Polo', STRASSE = 'Haagstraße 33', ORT = '90542 Eckental', MAIL = 'd.cabrerizo@gmx.de';
const DS = { voll: ['datenschutz.html', 'datenschutz-ios.html'], start: ['datenschutz.html', 'datenschutz-ios.html'], pflege: ['datenschutz-pflege.html', 'datenschutz-pflege-ios.html'] };
const html = {};
for (const app of G.APPS) html[app.id] = G.build.render({ variante: app.variante, umfang: app.umfang }).html;

// 1. Impressum je Fassung
for (const app of G.APPS) {
  const s = html[app.id], i = s.indexOf('id="anbieterName"');
  const block = i < 0 ? '' : ohneTags(s.slice(s.lastIndexOf('<p', i), s.indexOf('</p>', i)));
  const f = [];
  if (i < 0) f.push('Impressum ohne Anbieter (#anbieterName)');
  for (const [was, muss] of [['Name', /David Cabrerizo/], ['Straße', new RegExp(STRASSE)], ['PLZ/Ort', new RegExp(ORT)], ['E-Mail', /E-Mail:\s*\S+@\S+/]]) if (i >= 0 && !muss.test(block)) f.push(`Impressum ohne ${was}: ${block.slice(0, 120)}`);
  if (!/Impressum \(§ 5 DDG\)/.test(s)) f.push('Überschrift „Impressum (§ 5 DDG)“ fehlt');
  pruefe('impressum-' + app.id, `[pb-impressum] ${app.name}: Impressum vollständig (Name, Anschrift, E-Mail)`, f);
}

// 2. Name und Anschrift überall gleich
{
  const dateien = ['src/template.html', 'src/variante/pflege.html', 'docs/entwuerfe/nutzungsbedingungen-pflege.html']
    .concat(['', 'site/', 'docs/'].flatMap((o) => ['datenschutz.html', 'datenschutz-ios.html', 'datenschutz-pflege.html', 'datenschutz-pflege-ios.html', 'nutzungsbedingungen.html', 'index.html', 'pflege.html'].map((f) => o + f)))
    .concat(['docs/STORE.md', 'docs/STORE-START.md', 'docs/STORE-PFLEGE.md']).filter(G.gibt);
  const name = [], adr = [];
  for (const d of dateien) {
    const t = d.endsWith('.md') ? G.lies(d) : ohneTags(G.lies(d));
    const kurz = (t.match(/David Cabrerizo(?! y Polo)/g) || []).length;
    if (kurz) name.push(`${d}: ${kurz}× „David Cabrerizo“ ohne „y Polo“`);
    for (const m of t.matchAll(/Haag\S*\s*\d+\w?/g)) if (m[0] !== STRASSE) adr.push(`${d}: „${m[0]}“ statt „${STRASSE}“`);
    for (const m of t.matchAll(/\b\d{5} Eckental\b/g)) if (m[0] !== ORT) adr.push(`${d}: „${m[0]}“`);
    for (const m of t.matchAll(/[\w.+-]+@[\w-]+\.[a-z]{2,}/g)) if (/cabrerizo/i.test(m[0]) && m[0] !== MAIL) adr.push(`${d}: E-Mail „${m[0]}“`);
  }
  pruefe('name', `[pb-name] Anbieter überall „${NAME}“ (Android/Web; iPhone: Natascha Cabrerizo y Polo)`, name);
  pruefe('anschrift', '[pb-name] Anschrift und E-Mail in allen Rechtstexten gleich', adr);
}

// 3. Anrede in den Rechtstexten von SoLo (Du)
{
  const SIE = /(?<=[\p{Ll},;]\s+)(Sie|Ihnen|Ihre[mnrs]?|Ihr)(?![\p{L}])/u;
  const f = [];
  for (const d of ['datenschutz.html', 'datenschutz-ios.html', 'nutzungsbedingungen.html']) {
    // Zitate an Behörden/Gesetze in Anführungszeichen zählen nicht
    for (const satz of ohneTags(G.lies(d)).replace(/„[^“]*“/g, '').split(/(?<=[.!?])\s+/)) if (SIE.test(satz)) f.push(`${d}: ${satz.trim().slice(0, 140)}`);
  }
  for (const app of G.APPS.filter((a) => a.anrede === 'du')) {
    const s = html[app.id], a = s.indexOf('<section id="legal"'), legal = a < 0 ? '' : ohneTags(s.slice(a, s.indexOf('</section>', a)));
    for (const satz of legal.replace(/„[^“]*“/g, '').split(/(?<=[.!?])\s+/)) if (SIE.test(satz)) f.push(`${app.id} Impressum/Datenschutz in der App: ${satz.trim().slice(0, 140)}`);
  }
  pruefe('anrede-solo', '[pb-anrede-recht] Rechtstexte von SoLo duzen (keine Sie-Anrede)', f);
}

// 4. Datenschutzerklärung nennt jede Datenverarbeitung des Codes
{
  const E = JSON.parse(G.lies('test/pruefbibliothek/inhalte-datenschutz.json')).eintraege;
  for (const app of G.APPS) {
    const f = [];
    for (const d of DS[app.id]) {
      const t = ohneTags(G.lies(d));
      for (const e of E) {
        if (e.nicht && d.includes(e.nicht)) continue;
        if (!new RegExp(e.code).test(html[app.id])) continue;
        // Im Paket, aber in dieser Fassung nicht erreichbar: Ausnahme nur mit Beleg im Code bzw. Test
        const nf = e.nichtFassung && e.nichtFassung[app.id];
        if (nf) { if (!new RegExp(nf.beleg).test(G.lies(nf.datei))) f.push(`${e.id}: Ausnahme für ${app.id} nicht mehr belegt (${nf.datei}: /${nf.beleg}/) – ${nf.grund}`); continue; }
        if (!new RegExp(e.text).test(t)) f.push(`${e.id}: ${d} nennt „${e.verarbeitung}“ nicht (Code: /${e.code}/)`);
      }
    }
    pruefe('datenschutz-' + app.id, `[pb-datenschutz] ${app.name}: Datenschutzerklärung nennt jede Datenverarbeitung des Codes (${E.length} Arten)`, f);
  }
}

// 5. Nutzungsbedingungen widersprechen der App nicht
{
  const N = require(path.join(G.WURZEL, 'test', 'karten.js')).length;
  const f = [];
  for (const d of ['nutzungsbedingungen.html', 'site/nutzungsbedingungen.html', 'docs/nutzungsbedingungen.html'].filter(G.gibt)) {
    const t = ohneTags(G.lies(d));
    for (const m of t.matchAll(/(\d+) Sozialleistungen/g)) if (+m[1] !== N) f.push(`${d}: „${m[0]}“, die App hat ${N} Leistungen (test/karten.js)`);
    if (/Konto anlegen|Anmeldung erforderlich|Server speichert|Cloud/i.test(t)) f.push(`${d}: verspricht Konto/Server/Cloud`);
  }
  pruefe('nutzung', '[pb-nutzung] Nutzungsbedingungen: Zahl der Leistungen wie in der App, kein Konto/Server', f);
}
ende('Rechtstexte je Fassung');
