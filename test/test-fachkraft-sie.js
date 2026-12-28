// Fachkräfte werden mit „Sie“ angesprochen [fachkraft-sie] (David 28.12.2026): überall dort, wo nur sie den Text sehen. Ratsuchende, die Klientenansicht und gemeinsame Seiten bleiben beim Du.
//  1. Texte, die nur Fachkräfte sehen (Sprachdateien Deutsch und Einfache Sprache, Fachsprache src/lang/fach) und die fest eingebauten Texte der Beratungsseiten: keine Du-Form
//  2. gebaute App im Beratungsmodus, Handy und PC: Fallliste, Arbeitsplatz-Rahmen, Klientenblatt (ohne die Vorschau für den Klienten), Für Fachkräfte, Hilfe für Fachkräfte, Statistik, Hinweis vor der Klientenansicht
//  3. Gegenprobe: Das Blatt für den Klienten selbst und die Startseite für Ratsuchende duzen weiter
// Neuer Text nur für Fachkräfte? Anfang des Schlüssels unten in NUR_FACH eintragen. Aufruf (nach node scripts/build.js): node test/test-fachkraft-sie.js
'use strict';
const fs = require('fs'), path = require('path'), K = require('./kette-hilfe.js'), TL = require('./profi-testlizenz.js');
const { ck, ende } = K.pruefer('fachkraft-sie'), W = path.join(__dirname, '..');
const DU = /(?:^|[^\p{L}])((?:[Dd]u|[Dd]ir|[Dd]ich|[Dd]ein(?:e|en|em|er|es)?|[Ee]uch|[Ee]uer|[Ee]ure[mnrs]?)(?![\p{L}])|(?:hast|bist|kannst|willst|musst|sollst|darfst|möchtest|brauchst|findest|siehst|gibst|weißt)(?![\p{L}]))/u;
// Befehle in der Du-Form am Satzanfang („Hake an“, „Gib“); „Sie“ hieße „Haken Sie an“
const BEFEHL = /(?:^|[.!?:–] )(Tippe?|Wähle?|Gib|Prüfe?|Schau|Lies|Öffne|Nimm|Trage?|Hake?|Sag|Schicke?|Zeige?|Drücke?|Speichere|Frag|Lass|Mache?|Drucke?|Lege?|Schreibe?|Klicke?|Bestätige|Ergänze|Beantworte|Lade|Geh|Ändere|Kopiere|Stell|Achte|Vergiss|Warte)(?= (?!\d)[\p{Ll}„])/u;
const du = (x) => { const m = DU.exec(x) || BEFEHL.exec(x); return m ? m[1] : ''; };
const NUR_FACH = /^(bw\.|rs\.(an|hinweis|zurueck)|hilfe\.fach|set\.(fach|beratung)|st\.|pl\.(h|t|datei|code|einlesen|entfernen|keine|ok|bald|format|signatur|nochNicht|abgelaufen|uhr|demo|beratungAus|entfernt|gesperrt|erinnerung)|kb\.(btn|intro|s1|s2|vorgang|datenschutz|bis)|kw\.(modus|vorgang\.h|intro|qr\.hilfe)|kw\.imp\..*\.rs$)/;
const TEXTE = ['arbeitsplatz.js', 'stat-beratung.js', 'statistik.js', 'faelle.js', 'fallzeit.js'];
(async () => {
  ck('Gegenprobe: Du-Formen fallen auf, Sie-Formen nicht', ['Was gibst du weiter?', 'Hake an, was fehlt.', 'Dein Klient', 'Fertig. Gib den Code ein.'].every(du) && !['Was geben Sie weiter?', 'Haken Sie an, was fehlt.', 'Ihr Klient', 'Frage offen', 'Stelle: Jobcenter', 'Prüfen, ausfüllen', 'Trage 1'].some(du), ['Frage offen', 'Stelle: Jobcenter', 'Prüfen, ausfüllen'].map(du));
  // ---------- 1. Texte ----------
  const lies = (d) => JSON.parse(fs.readFileSync(path.join(W, 'src', 'lang', d), 'utf8')), de = {}, einfach = {}; let n = 0;
  Object.assign(de, lies('de.json')); fs.readdirSync(path.join(W, 'src', 'lang'), { withFileTypes: true }).filter((e) => e.isDirectory() && !/^(sie|fach|einfach)$/.test(e.name)).forEach((e) => { if (fs.existsSync(path.join(W, 'src', 'lang', e.name, 'de.json'))) Object.assign(de, lies(e.name + '/de.json')); });
  fs.readdirSync(path.join(W, 'src', 'lang', 'einfach')).filter((x) => /\.json$/.test(x)).forEach((x) => Object.assign(einfach, lies('einfach/' + x)));
  for (const [was, t] of [['Deutsch', de], ['Einfache Sprache', einfach]]) { const f = Object.keys(t).filter((k) => typeof t[k] === 'string' && NUR_FACH.test(k)); n += f.length; const r = f.filter((k) => du(t[k])).map((k) => k + ': ' + t[k].slice(0, 80)); ck(was + ': Texte nur für Fachkräfte ohne Du-Form', !r.length, r); }
  ck('es wurden Texte gefunden (sonst prüft der Test nichts)', n > 120, n);
  { const f = lies('fach/de.json'), r = Object.keys(f).filter((k) => typeof f[k] === 'string' && du(f[k])).map((k) => k + ': ' + f[k].slice(0, 80)); ck('Fachsprache (Beratungsmodus): ohne Du-Form', !r.length, r); }
  for (const d of TEXTE) { const r = []; fs.readFileSync(path.join(W, 'src', d), 'utf8').split('\n').forEach((z, i) => { for (const m of z.replace(/(^|\s)\/\/.*$/, '').matchAll(/'((?:[^'\\]|\\.)*)'/g)) if (/ /.test(m[1]) && du(m[1])) r.push((i + 1) + ': ' + m[1].slice(0, 80)); }); ck('src/' + d + ': eingebaute Texte ohne Du-Form', !r.length, r); }
  // ---------- 2. gebaute App ----------
  const l = await TL.testLizenzen(), html = l.html(K.roh('start')), CHECK = { adults: 1, kids: 1, kidsU6: 0, kids14: 0, young: 0, ek1Art: 'lohn', ek1Brutto: 900, ek1Netto: 750, miete: 620, bezug: {}, plz: '91054' };
  for (const breite of [390, 1280]) for (const einf of [false, true]) {
    const s = K.seite({ 'lotse.ack': '1', 'lotse-lang': 'de', 'lotse.beratung': '1', 'lotse.profi': l.gueltig }, { fassung: 'start', breite, html }), wo = breite + (einf ? ' Einfache Sprache' : '') + ': '; await K.bis(() => s.w.SoloBeratung && s.w.SoloBeratung.an(), 15000); await K.warte(80);
    if (einf) { s.$('einfacheSpracheBtn').click(); await K.warte(60); }
    const teil = (id, ohne) => { const e = s.$(id); if (!e) return []; const k = e.cloneNode(true); if (ohne) k.querySelectorAll(ohne).forEach((x) => x.remove()); k.querySelectorAll('script,style').forEach((x) => x.remove()); return [...k.querySelectorAll('*'), k].map((x) => [...x.childNodes].filter((c) => c.nodeType === 3).map((c) => c.data).join(' ').replace(/\s+/g, ' ').trim()).filter((x) => x && du(x)); };
    const pruef = (was, id, ohne) => { const e = s.$(id); ck(wo + was + ' da', !!e && e.textContent.trim().length > 10, id); const r = teil(id, ohne); ck(wo + was + ' ohne Du-Form', !r.length, r.map((x) => x.slice(0, 100)).slice(0, 6)); };
    s.w.__solo.vgAnlegen('Fall A'); await K.warte(40); s.w.__solo.set(CHECK); s.w.__solo.vgAnlegen('Fall B'); await K.warte(40); s.w.__solo.set(CHECK); await K.warte(60);
    K.nav(s, 'start'); await K.warte(40); s.$('bwNeu').click(); pruef('Fallliste', 'bwStart'); pruef('Hilfe für Fachkräfte', 'hilfeBerTeil');
    s.w.__solo.unterseite('einst', 'fach'); await K.warte(40); pruef('Für Fachkräfte', 'es-fach'); s.$('rsAnBtn').click(); await K.warte(40); pruef('Hinweis vor der Klientenansicht', 'rsHinweis'); s.$('rsHinweisAb').click();
    // Einlesen in der Beratung: Abfrage des Codes, Vorschau, Hinweise und das Ergebnis (Prüferfund 28.12.2026: „Den Code hat dir deine Beratung gesagt“)
    { const W2 = s.w.Weitergabe, neu = W2.codeVorschlag(), daten = { 'lotse.state': JSON.stringify({ s: { adults: 1, rent: 600 }, e: true }), 'lotse.akte': JSON.stringify({ v: 1, weggelassen: 1, personen: [{ id: 'p1', rolle: 'ich', vor: 'Erika', geb: '01.02.1980', jn: {} }] }) }, inhalt = { s: 1, typ: 'vorgang', von: 'rs', l: 'tr', name: 'Erika', daten };
      K.nav(s, 'ordner'); await K.warte(30); await W2.importStart(await W2.packen(inhalt, neu)); const teile = () => teil('kwImport').concat([...s.$('kwImport').querySelectorAll('*')].map((x) => [...x.childNodes].filter((c) => c.nodeType === 3).map((c) => c.data).join(' ')).filter((x) => /deine Beratung|die Beratung/i.test(x)));
      ck(wo + 'Einlesen, Code: ohne Du-Form, kein „deine Beratung“', !!s.$('kwImpCode') && !teile().length, teile()); s.$('kwImpCode').value = neu; K.fire(s, s.$('kwImpCode').form, 'submit'); await K.bis(() => s.$('kwImpSpeichern'), 20000);
      ck(wo + 'Einlesen, Vorschau: Sprache und Hinweis da, ohne Du-Form', !!s.$('kwImpSpeichern') && !!s.$('kwImpFremdSprache') && !!s.$('kwImpWeg') && !teile().length, [!!s.$('kwImpFremdSprache'), !!s.$('kwImpWeg'), teile()]); s.$('kwImpSpeichern').click(); await K.bis(() => s.$('kwImpOk'), 5000); ck(wo + 'Einlesen, gespeichert: ohne Du-Form', !!s.$('kwImpOk') && !teile().length, teile()); }
    s.w.__solo.unterseite('leistungen', ''); await K.warte(40); s.$('kbOpen').click(); await K.warte(60); pruef('Klientenblatt', 'klientBlatt', '#kbSeite, .kw-teil-akte');
    // 3. Gegenprobe: Das Blatt selbst liest der Klient
    ck(wo + 'Blatt für den Klienten duzt weiter', /\b(dich|dein|Dein|du)\b/.test(s.$('kbSeite').textContent), s.$('kbSeite').textContent.slice(0, 200)); s.$('kbClose').click(); ck(wo + 'keine Skriptfehler', !s.errors.length, s.errors); s.w.close();
  }
  { const s = K.seite({ 'lotse.ack': '1', 'lotse-lang': 'de' }, { fassung: 'start' }); await K.warte(80); ck('Ratsuchende: Startseite duzt weiter', /\b(du|dir|dein|dich)\b/i.test(s.$('v-start').textContent)); { const W2 = s.w.Weitergabe; await W2.importStart(await W2.packen({ s: 1, typ: 'vorgang', l: 'de', name: 'A', daten: { 'lotse.state': JSON.stringify({ s: { adults: 1 }, e: true }) } }, W2.codeVorschlag())); ck('Ratsuchende: Code sagt weiter die Beratung', /die Beratung/.test(s.$('kwImpBox').textContent), s.$('kwImpBox').textContent.slice(0, 200)); } s.w.close(); }
  ende();
})().catch((e) => { console.log('FAIL [fachkraft-sie] Abbruch: ' + (e && e.stack)); process.exit(1); });
