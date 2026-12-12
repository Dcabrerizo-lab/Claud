#!/usr/bin/env node
// Prüfbibliothek Oberfläche – Seiten-Crawler (Auftrag David 12.12.2026, Prüfpyramide Stufe 1, kostenlos auf GitHub).
// Öffnet JEDE Seite der Seitenkarte (test/pruefbibliothek/oberflaeche-karte.json, alle erreichbaren Seiten aus der Klick-Vollabdeckung)
// plus Zusatzseiten mit Angaben, in Deutsch bei 390 px, und prüft je Seite (Marke [pb-seiten]):
//   - axe-core (WCAG 2.2 AA + Best Practice) – bisher nur Vollversion auf 20 Hauptansichten (test/a11y.js)
//   - Überlauf, abgeschnittene Texte, Wortumbruch, überlappende Bedienelemente (tools/bildvergleich.js) – bisher nur Hauptseiten voll/pflege
//   - feste Elemente (Leisten, schwebende Hinweise) verdecken keinen Inhalt, oben und ganz unten gescrollt
//   - Tippziele ≥ 44 px (Pflege ≥ 48 px), Höhe UND Breite
//   - Tastatur: alles Klickbare fokussierbar, kein tabindex > 0, Fokus sichtbar (Tabulatortaste)
//   - Weg hinaus auf jeder Unterseite (Zurück/Schließen/Leiste), Karte noch gültig (Klickweg führt auf die Seite)
//   - keine rohen Textschlüssel, kein undefined/NaN/null/{platzhalter}; Skript- und Konsolenfehler; keine Netzanfrage
//   - Anrede: Pflege ohne Du (tools/sie-schluessel.js hatDu), Start/Voll ohne Sie mitten im Satz
//   - Fachwörter ohne erreichbare Erklärung (Liste oberflaeche-fachwoerter.json, erweiterbar)
//   - Wortzahl je Seite: Pflege streng (Befund über dem Budget), Start/Voll Warnliste; Design aus CSS-Variablen (Warnliste)
// Aufruf: node test/pruefbibliothek/oberflaeche-seiten.js [start,voll,pflege] [--ohne-axe]
//         node test/pruefbibliothek/oberflaeche-seiten.js --karte-neu [start,voll,pflege] [--zeit 1500] [--aus-klick <ordner>]
// Umgebung: PB_SEITEN (Teil des Seitennamens, Komma-Liste), PB_MAX (höchstens n Seiten), PB_AUS (Ordner für JSON-Ergebnis), CHROME_PFAD.
// Rückgabe: 0 grün/gelb, 1 rot, 2 Werkzeugfehler. Bericht auch in $GITHUB_STEP_SUMMARY.
'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const P = require('./seiten.js');
const S = require('../../tools/sie-schluessel.js');

const argv = process.argv.slice(2);
const FS = P.fassungenAusArgs(argv);
const arg = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : d; };

// ---------- Karte neu erzeugen (aus der Klick-Vollabdeckung) ----------
if (argv.includes('--karte-neu')) {
  const k = P.karte(); k.fassungen = k.fassungen || {};
  for (const f of FS) {
    let json = arg('aus-klick') && path.join(arg('aus-klick'), f, 'klick-' + (f === 'pflege' ? 'pflege' : 'solo') + '.json');
    if (!json || !fs.existsSync(json)) {
      const aus = path.join(require('os').tmpdir(), 'pb-karte-' + f);
      console.log('Klick-Vollabdeckung für ' + f + ' (dauert) …');
      spawnSync('node', [path.join(P.WURZEL, 'tools/freigabe/klick-abdeckung.js'), '--datei', P.FASSUNGEN[f].datei, '--zeit', arg('zeit', '1500'), '--tiefe', '6', '--aus', aus], { stdio: 'inherit' });
      json = path.join(aus, 'klick-' + (f === 'pflege' ? 'pflege' : 'solo') + '.json');
    }
    const kl = P.lies(json);
    if (!kl.karte) { console.log('FEHLER: ' + json + ' ohne „karte“ (tools/freigabe/klick-abdeckung.js zu alt)'); process.exit(2); }
    k.fassungen[f] = kl.karte.map((s) => ({ seite: s.seite, weg: s.weg }));
    console.log(f + ': ' + k.fassungen[f].length + ' Seiten');
  }
  k._hinweis = 'Seitenkarte der Prüfbibliothek Oberfläche: Klickweg zu jeder erreichbaren Seite je Fassung, aus tools/freigabe/klick-abdeckung.js (Feld karte). Neu erzeugen: node test/pruefbibliothek/oberflaeche-seiten.js --karte-neu [start,voll,pflege]. Nicht von Hand ändern.';
  k.stand = new Date().toISOString().slice(0, 10);
  fs.writeFileSync(P.KARTE_DATEI, JSON.stringify(k, null, 1) + '\n');
  process.exit(0);
}

const FACH = P.lies(path.join(__dirname, 'oberflaeche-fachwoerter.json')).woerter;
// Seiten, deren Länge gewollt ist (Rechtstexte, Listen zum Nachschlagen): keine Wortzahl-Prüfung. Je Eintrag: Teil des Seitennamens + Grund.
const WORT_AUSNAHMEN = P.lies(path.join(__dirname, 'oberflaeche-fachwoerter.json')).wortzahlAusnahmen;

(async () => {
  const t0 = Date.now();
  P.pruefeDist(FS);
  const OHNE_AXE = argv.includes('--ohne-axe');
  const sm = P.sammler('pb-seiten', 'Prüfbibliothek Oberfläche – Seiten (Deutsch, 390 px)');
  const browser = await P.starte();
  for (const f of FS) {
    const t1 = Date.now();
    const F = P.FASSUNGEN[f];
    const s = await P.sitzung(browser, f, { breite: 390, sprache: 'de' });
    const liste = P.seiten(f);
    let n = 0;
    const axeGesehen = new Set();
    for (const seite of liste) {
      const wo = seite.seite;
      const r = await P.geheZu(s, seite).catch((e) => ({ ok: false, grund: 'Werkzeugfehler: ' + String(e.message || e).split('\n')[0] }));
      if (!r.ok) { sm.fund(f, wo, { art: 'karte', text: 'Seite nicht erreichbar (' + r.grund + ') – Karte veraltet? node test/pruefbibliothek/oberflaeche-seiten.js --karte-neu ' + f }); continue; }
      n++;
      const opt = { tipp: F.tipp, anrede: F.anrede, sprache: 'de', fach: FACH, startseite: !seite.weg.length && !(seite.klick || []).length };
      await s.page.evaluate((src) => { window.__pbPruefe = new Function('return (' + src + ')')(); }, P.pruefeSeite.toString());
      const e = await s.page.evaluate((o) => window.__pbPruefe(o), opt);
      // Anrede Pflege: volle Prüfung mit Imperativen aus tools/sie-schluessel.js (im Browser nur Pronomen)
      if (F.anrede === 'sie') {
        const texte = await s.page.evaluate(() => { const L = window.__fvLage(); let w = document.body; if (L.blatt) { const b = L.blatt[0] === '.' ? document.querySelector(L.blatt) : document.getElementById(L.blatt); if (b) w = b; } return (w.innerText || '').split('\n').map((x) => x.trim()).filter(Boolean); });
        texte.filter((x) => S.hatDu(x) && !e.funde.some((y) => y.art === 'anrede' && y.text.includes(x.slice(0, 40)))).forEach((x) => e.funde.push({ art: 'anrede', text: 'Du-Anrede in der Sie-App: „' + x.slice(0, 90) + '“' }));
      }
      e.funde.forEach((b) => sm.fund(f, wo, b));
      (await P.bild(s)).forEach((b) => (b.art === 'hinweis' ? sm.hinweis(f, wo, 'gekürzt', b.text) : sm.fund(f, wo, b)));
      (await P.fokusPruefen(s, 6)).forEach((b) => sm.fund(f, wo, b));
      if (!OHNE_AXE) (await P.axe(s).catch((x) => [{ art: 'axe', text: 'axe lief nicht: ' + String(x.message).slice(0, 80) }])).forEach((b) => { if (!axeGesehen.has(b.text)) { axeGesehen.add(b.text); sm.fund(f, wo, b); } });
      // Wortzahl
      if (!WORT_AUSNAHMEN.some((a) => wo.includes(a.seite))) {
        if (e.woerter > F.woerter) {
          const t = 'Seite zu lang: über ' + F.woerter + ' Wörter';
          if (F.wortStreng) sm.fund(f, wo, { art: 'wortzahl', text: t }); else sm.hinweis(f, wo, 'wortzahl', t + ' (' + e.woerter + ')');
        }
      }
      e.design.radius.forEach((x) => sm.hinweis(f, wo, 'design', 'Rundung nicht aus --r-*: ' + x));
      e.design.schrift.forEach((x) => sm.hinweis(f, wo, 'design', 'Schriftgröße nicht aus --fs-*: ' + x));
      // Selbsttest auf der ersten Seite: eingebaute Fehler müssen gemeldet werden (sonst prüft der Test nichts)
      if (n === 1) {
        const st = await s.page.evaluate(([opt, du]) => {
          const L = window.__fvLage(); let w = document.body; if (L.blatt) { const b = L.blatt[0] === '.' ? document.querySelector(L.blatt) : document.getElementById(L.blatt); if (b) w = b; }
          const box = document.createElement('div'); box.id = 'pb-selbsttest';
          box.innerHTML = '<div style="cursor:pointer">PB Zeiger</div><button type="button" style="height:20px;min-height:0;width:20px;min-width:0;padding:0">x</button><span>pb.test.schluessel</span><span>Betrag: NaN €</span><p>' + (du ? 'Hier kannst du das ändern.' : 'Bitte geben Sie das hier ein.') + '</p><p>Die Mietenstufe zählt.</p>';
          w.prepend(box);
          return window.__pbPruefe(Object.assign({}, opt, { fach: [{ wort: 'Mietenstufe', muster: 'Mietenstufe' }] })).funde.map((b) => b.art);
        }, [opt, F.anrede === 'sie']).catch((x) => ['Fehler ' + x.message]);
        const soll = ['tastatur', 'tippziel', 'schluessel', 'kaputt', 'fachwort'].concat(F.anrede === 'du' ? ['anrede'] : []);
        const fehlt = soll.filter((a) => !st.includes(a));
        if (fehlt.length) sm.fund(f, wo, { art: 'selbsttest', text: 'Selbsttest: eingebaute Fehler nicht erkannt: ' + fehlt.join(', ') });
        if (F.anrede === 'sie' && !S.hatDu('Hier kannst du das ändern.')) sm.fund(f, wo, { art: 'selbsttest', text: 'Selbsttest: hatDu erkennt Du nicht' });
        sm.lauf(F.name + ': Selbsttest ' + (fehlt.length ? 'FEHLGESCHLAGEN' : 'bestanden') + ' (eingebaute Fehler: ' + soll.join(', ') + ')');
      }
      if (s.fehler.length) { [...new Set(s.fehler)].forEach((x) => sm.fund(f, wo, { art: 'fehler', text: x })); s.fehler.length = 0; }
    }
    [...new Set(s.netz)].forEach((u) => sm.fund(f, '-', { art: 'netz', text: 'Anfrage ins Netz: ' + u }));
    await s.ctx.close();
    sm.gelaufen(f);
    sm.lauf(F.name + ': ' + n + ' von ' + liste.length + ' Seiten geprüft in ' + P.zeit(t1) + (OHNE_AXE ? ' (ohne axe)' : ''));
  }
  await browser.close();
  sm.lauf('Gesamtdauer ' + P.zeit(t0));
  process.exit(sm.ende());
})().catch((e) => { console.error(e); process.exit(2); });
