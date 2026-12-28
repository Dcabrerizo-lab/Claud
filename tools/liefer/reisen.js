// Reisen des Liefer-Tors: So benutzt ein Mensch die fertige Datei. Jede Reise beginnt mit einer frisch geöffneten Datei und leerem Browser.
'use strict';
const fs = require('fs'), { runde, fragen } = require('./runde.js'), P = require('./personen.js'), FO = require('./formulare.js');
const ERGEBNIS = (s) => /Dein Ergebnis/.test(s.titel.join()), FERTIG = (s) => /^Dein Antrag ist vorbereitet/.test(s.titel.join('\n')) || s.titel.includes('Dein Antrag ist vorbereitet');
const zahl = (s) => (/(\d+) wahrscheinlich · (\d+) möglich/.exec(s.text) || [''])[0], stand = (s) => JSON.stringify([s.titel, s.felder.map((f) => [f.name, f.wert]), s.knoepfe.filter((k) => k.gruppe).map((k) => [k.gruppe, k.name, k.an])]);
async function start(m) { if (m.s.knoepfe.some((k) => k.name === 'Verstanden')) await m.klick('Verstanden'); }
async function check(m, p, o) { await m.klick('SoLo Start'); await m.klick(/^(Was steht mir zu|Check starten)/); return runde(m, p.check, Object.assign({ bis: ERGEBNIS }, o)); }
async function antrag(m, name) { await m.klick('SoLo Start'); await m.klick(/^Antrag ausfüllen/); await m.klick(name, { wennDa: true }) || (await m.klick(/^Andere Anträge/), await m.klick(name)); }
async function menue(m, name) { await m.klick(/^Menü/); await m.klick(name); }

// Konto und Nummern eintragen, solange der Antrag danach fragt
async function konto(m, p) {
  if (!p.konto || !await m.klick(/^Konto.*eintragen lassen/, { wennDa: true })) return;
  for (const [f, w, o] of p.konto) { const da = m.feldNr(await m.lies(), f, o || {}); if (da && !da[0].wert) await m.tippe(f, w, o); }
  for (const [k, wer] of p.kontoKlick || []) { const x = (await m.lies()).knoepfe.find((y) => y.name === k && /Geschlecht/.test(y.gruppe) && (y.ueber === wer || y.ueber === 'Geschlecht')); if (x && x.an !== 'true') await m.klick(k, { gruppe: /Geschlecht/, ueber: x.ueber }); }
  await m.klick(/^(Fertig|Übernehmen)$/);
}
// Alle Anträge einer Person hintereinander in einer Sitzung: Check → Antrag → fertige PDF, zurückgelesen
async function antraege(m, p) {
  await start(m); await check(m, p); for (const [name, id] of p.antraege) {
    if (process.env.LIEFER_NUR && !process.env.LIEFER_NUR.split(',').includes(id)) continue; await antrag(m, name); await runde(m, p.antrag, { bis: (s) => FERTIG(s) || /passt im Moment nicht/.test(s.titel.join()) }); if (!m.soll(FERTIG(m.s), id + ': Antrag passt angeblich nicht: ' + m.s.text.slice(60, 400))) continue;
    await konto(m, p); const d = await FO.ausfuellen(m); if (!d.length) continue; FO.vergleiche(m, d, [], m.getippt.map((x) => x.wert).concat(m.geklickt), (p.darf || []).concat(p.darfAntrag && p.darfAntrag[id] || [])); FO.pruefeSoll(m, p.id, id, d);
  }
}
// Beratung am PC: Lizenz einlesen, Beratungsmodus an, Fall anlegen
async function beratung(m) { await start(m); await menue(m, /^Einstellungen/); await m.klick(/^Über die App/); await m.klick(/Lizenz einlesen/); await m.tippe(/Lizenz-Code/, m.o.lizenz); await m.klick('Lizenz einlesen'); if (!m.soll(await m.bis((s) => s.knoepfe.some((k) => /^Beratungsmodus/.test(k.name)), 15000), 'Die Lizenz wird nicht angenommen: ' + m.s.text.slice(-300))) throw new Error('Weg endet'); await m.klick(/^Beratungsmodus/); await m.klick('SoLo Start'); }
async function fall(m, name) { await m.klick('SoLo Start'); await m.klick(/^(\+ )?Neuer Fall/); await m.tippe('Name oder Kennung', name); await m.klick('Anlegen'); m.soll(m.s.knoepfe.some((k) => k.name.includes(name) && /^Fall öffnen/.test(k.name)), 'Neuer Fall „' + name + '“ steht nicht in der Liste'); }
const REITER = ['Angaben', 'Ergebnis', 'Anträge', 'Pflege', 'Briefe und Bescheide', 'Fristen', 'Ordner und Weitergabe'];
async function fallAuf(m, name) { await m.klick('SoLo Start'); await m.klick(new RegExp('^Fall öffnen: .*' + name)); }
async function zurBeratung(m, wann) { await menue(m, /^Einstellungen/); await m.klick('Zurück zur Beratungsansicht'); m.soll(m.s.knoepfe.some((k) => /^Für Fachkräfte/.test(k.name)), wann + ': „Zurück zur Beratungsansicht“ geht nicht: ' + (m.s.zeilen.find((z) => /Zurück geht es nur/.test(z)) || m.s.text.slice(-300))); }
const REISEN = {
  allein: { name: 'Alleinerziehende: Check bis zur fertigen PDF', lauf: (m) => antraege(m, P.ALLEIN) },
  paar: { name: 'Paar mit zwei Kindern: Check bis zur fertigen PDF', lauf: (m) => antraege(m, P.PAAR) },
  rente: { name: 'Rentnerin mit Pflegegrad: Check bis zur fertigen PDF', lauf: (m) => antraege(m, P.RENTE) },
  // Zurück auf jeder Seite: dieselbe Seite wie eben, alles noch da; danach Weiter führt wieder dorthin. Am Ende eine Angabe berichtigen: überall und in der fertigen PDF steht die neue
  zurueck: { name: 'Zurück auf jeder Seite, Tippfehler berichtigen', async lauf(m) {
    const p = P.ALLEIN; await start(m); await check(m, p, { zurueck: 1 });
    // Vom Ergebnis zurück, Postleitzahl ansehen, nichts ändern: Der Ort bleibt oder wird wieder als Ort gefragt, nie als „Mietenstufe“ (Laien kennen sie nicht)
    await m.klick('← Zurück'); await m.klick(/^ändern Wie ist die Postleitzahl/); await m.klick('Weiter'); m.soll(!/Welche Mietenstufe/.test(m.s.titel.join()), 'Postleitzahl unverändert bestätigt: SoLo vergisst den Ort und fragt „Welche Mietenstufe hat dein Wohnort?“', 'klein'); await m.klick(/^Stufe IV/, { wennDa: true }); await m.klick(/^Erlangen/, { wennDa: true }); await m.klick(/^Ergebnis zeigen/, { wennDa: true }); await runde(m, p.check, { bis: ERGEBNIS });
 await antrag(m, /^Kindergeld/); await runde(m, p.antrag, { bis: FERTIG, zurueck: 1 });
    await m.klick('Meine Angaben ansehen und ändern'); await m.klick('Ändern: Wer zu dir gehört'); await m.tippe('Nachname', 'Beispiehl', { kopf: /^Du$/ }); await m.klick(/^Weiter/); await runde(m, [[/dieselbe Person/, /^Ja/]].concat(p.antrag), { bis: FERTIG });
    await m.klick('Meine Angaben ansehen und ändern'); m.soll(/Beispiehl/.test(m.s.text), 'Geänderter Name steht nicht in „Meine Angaben“'); await m.klick('Ändern: Wer zu dir gehört'); await m.tippe('Nachname', 'Beispiel', { kopf: /^Du$/ }); await m.klick(/^Weiter/); await runde(m, [[/dieselbe Person/, /^Ja/]].concat(p.antrag), { bis: FERTIG }); m.soll(!/Beispiehl/.test(m.s.text), 'Der berichtigte Name „Beispiehl“ steht noch da');
    await konto(m, p); const d = await FO.ausfuellen(m); if (d.length) FO.pruefeSoll(m, p.id, 'kindergeld', d);
  } },
  // PIN: Nach dem Einschalten ist beim nächsten Öffnen nichts zu sehen; falsche PIN öffnet nicht, richtige bringt alles zurück; Ausschalten ebenso
  pin: { name: 'PIN-Sperre', async lauf(m) {
    const p = P.ALLEIN, PIN = '135790', soll = (s) => zahl(s), ordner = async () => { await m.klick('SoLo Start'); await menue(m, /^Mein Ordner/); await m.klick(/Ohne Namen|Mira/, { wennDa: true }); return zahl(m.s); }, sicher = async () => { await menue(m, /^Einstellungen/); await m.klick(/^Sicherheit und Daten/); };
    await start(m); await check(m, p); const erg = soll(m.s); await sicher(); await m.klick(/^PIN-Sperre/); await m.tippe(/^Neue PIN/, PIN); await m.tippe(/^PIN noch einmal/, '135791'); await m.klick('PIN speichern'); m.soll(await m.bis((s) => /verschieden/.test(s.text), 5000), 'Zwei verschiedene PINs: keine Meldung');
    await m.tippe(/^Neue PIN/, PIN); await m.tippe(/^PIN noch einmal/, PIN); await m.klick('PIN speichern'); m.soll(await m.bis((s) => s.knoepfe.some((k) => k.name === 'Jetzt sperren'), 15000), 'PIN-Sperre geht nicht an');
    for (const wie of ['neu geöffnet', 'Jetzt sperren']) {
      if (wie === 'neu geöffnet') await m.neuOeffnen(); else { await sicher(); await m.klick('Jetzt sperren'); } const s = await m.bis((x) => /gesperrt/.test(x.titel.join()), 8000); if (!m.soll(s, wie + ': SoLo ist trotz PIN offen')) return; m.soll(!s.knoepfe.some((k) => !/Entsperren|vergessen/.test(k.name)) && !/Erlangen|Ergebnis|wahrscheinlich|Menü/.test(s.text), wie + ': Gesperrt, aber es ist mehr zu sehen als die PIN-Abfrage: ' + s.text.slice(0, 200));
      await m.tippe('PIN', '999999'); await m.klick('Entsperren'); m.soll(await m.bis((x) => /stimmt nicht/.test(x.text), 15000), wie + ': falsche PIN ohne Meldung'); m.soll(/gesperrt/.test(m.s.titel.join()), wie + ': falsche PIN öffnet SoLo');
      await m.tippe('PIN', PIN); await m.klick('Entsperren'); if (!m.soll(await m.bis((x) => !/gesperrt/.test(x.titel.join()), 15000), wie + ': richtige PIN öffnet SoLo nicht')) return; const da = await ordner(); m.soll(da === erg, wie + ': Nach dem Entsperren sagt Mein Ordner „' + (da || 'nichts') + '“, vorher „' + erg + '“');
    }
    await sicher(); await m.klick(/^PIN-Sperre/); if (m.s.felder.some((f) => /PIN/.test(f.name))) await m.tippe(/PIN/, PIN); await m.klick(/ausschalten/, { wennDa: true }); m.soll(await m.bis((s) => /PIN-Sperre ist aus|Gerät öffnen Aus/.test(s.text), 15000), 'PIN-Sperre geht nicht aus'); await m.neuOeffnen(); m.soll(!/gesperrt/.test(m.s.text), 'PIN aus, trotzdem gesperrt'); const da = await ordner(); m.soll(da === erg, 'Nach dem Ausschalten der PIN sagt Mein Ordner „' + (da || 'nichts') + '“, vorher „' + erg + '“');
  } },
  // Sprache wechseln, mitten im Antrag und im Ergebnis: dieselben Zahlen, dieselben Eingaben, richtige Schreibrichtung; zurück auf Deutsch ist alles wie vorher
  sprache: { name: 'Sprache wechseln', async lauf(m) {
    const p = P.ALLEIN, sprache = async (n) => { await m.klick(/^(Menü|☰)/, { wennDa: true }) || await m.klick(/./, { nr: 0 }); const k = m.s.knoepfe.find((x) => /Deutsch|English|العربية/.test(x.name)); if (!m.soll(k, 'Im Menü ist die Sprache nicht zu finden')) throw new Error('Weg endet'); await m.klick(k.name); const f = m.s.felder.find((x) => x.art === 'select' && x.wahl.includes(n)); await m.tippe(f.name, n); await m.bis((s) => s.felder.some((x) => x.wert === n), 8000); for (let i = 0; i < 3 && m.s.knoepfe.length && (m.s.felder.some((x) => x.art === 'select' && x.wahl.includes(n)) || m.s.knoepfe.filter((k) => / ?›$/.test(k.name)).length > 2); i++) await m.klick(/^[←→] /); };
    const zahlen = (s) => (s.text.match(/\d[\d.,\u00a0 ]*(?=\s?€)|€\s?\d[\d.,]*/g) || []).map((x) => x.replace(/\D/g, '')).filter(Boolean).sort().join(' '), LAGE = { English: ['en', 'ltr'], 'العربية': ['ar', 'rtl'], Deutsch: ['de', ''] };
    await start(m); await check(m, p); const wo = [['Ergebnis', () => zahlen(m.s)]];
    await antrag(m, /^Kindergeld/); await runde(m, p.antrag, { bis: (s) => s.felder.some((f) => f.name === 'Straße') }); await m.tippe('Straße', 'Musterweg'); await m.tippe('Postleitzahl', '91054'); wo[0] = ['Antrag', () => m.s.felder.map((f) => f.wert).join('|')];
    const probe = async (name, wert) => { const vor = wert(), text = m.s.text; m.soll(vor, name + ': nichts zu vergleichen', 'unklar'); for (const n of ['English', 'العربية', 'Deutsch']) { await sprache(n); m.s = await m.lies(); m.soll(m.s.sprache.slice(0, 2) === LAGE[n][0], name + ', ' + n + ': Seite meldet Sprache „' + m.s.sprache + '“'); m.soll((m.s.richtung === 'rtl') === (LAGE[n][1] === 'rtl'), name + ', ' + n + ': Schreibrichtung „' + m.s.richtung + '“'); m.soll(wert() === vor, name + ', ' + n + ': vorher „' + vor.slice(0, 160) + '“, jetzt „' + wert().slice(0, 160) + '“'); if (n !== 'Deutsch') m.soll(m.s.text !== text, name + ', ' + n + ': Text ist noch deutsch'); else m.soll(m.s.text === text, name + ': zurück auf Deutsch sieht anders aus als vorher', 'klein'); } };
    await probe(...wo[0]); await m.klick('SoLo Start'); await menue(m, /^Mein Ordner/); await m.klick(/^Mein letztes Ergebnis/); await probe('Ergebnis', () => zahlen(m.s) || (m.s.text.match(/\d+/g) || []).join(' '));
  } },
  // Zwei Fälle: Jeder behält seine Angaben, nichts vom anderen ist auf irgendeinem Reiter zu sehen
  beratung: { name: 'Beratung: zwei Fälle, Wechsel, Klientenansicht', lizenz: true, async lauf(m) {
    const A = 'Mira Beispiel', B = 'Helga Winter', FREMD = { [A]: /Helga|Winter|Rosengasse|Fürth|90402/, [B]: /Mira|Mira Beispiel|Leo\b|Musterweg|Kraus|Erlangen|91054/ }, erg = {}; await beratung(m);
    const schau = async (n) => { for (const r of REITER) { await m.klick(r); const t = m.s.text + ' ' + m.s.felder.map((f) => f.wert).join(' '); m.soll(!FREMD[n].test(t), 'Fall ' + n + ', ' + r + ': Hier steht etwas vom anderen Fall: „' + (new RegExp('.{0,60}(' + FREMD[n].source + ').{0,60}').exec(t) || [''])[0] + '“'); } };
    for (const [n, p] of [[A, P.ALLEIN], [B, P.RENTE]]) { await fall(m, n); await m.klick(new RegExp('^Fall öffnen: .*' + n)); if (n === B) await schau(n); if (!m.s.knoepfe.some((k) => k.name === 'Leistungs-Check starten')) await m.klick('Angaben'); await m.klick('Leistungs-Check starten'); await m.klick('Schritt für Schritt', { wennDa: true }); await runde(m, p.check, { bis: (s) => s.titel.includes('Ergebnis') && zahl(s) }); erg[n] = zahl(m.s); if (n === A) { await m.klick('Anträge'); await m.klick('Beantworten: Kindergeld'); await runde(m, p.antrag, { bis: (s) => s.knoepfe.some((k) => /^Personen fertig/.test(k.name)) }); m.soll(/Leo/.test(m.s.text), 'Fall ' + n + ': das eingetragene Kind steht nicht unter „Angaben“'); } }
    await schau(B); await fallAuf(m, A); await m.klick('Ergebnis'); m.soll(zahl(m.s) === erg[A], 'Nach dem Wechsel zurück: Ergebnis von ' + A + ' „' + zahl(m.s) + '“, vorher „' + erg[A] + '“'); await schau(A); await fallAuf(m, B); await m.klick('Ergebnis'); m.soll(zahl(m.s) === erg[B], 'Nach dem Wechsel: Ergebnis von ' + B + ' „' + zahl(m.s) + '“, vorher „' + erg[B] + '“');
  } },
  // Ganzer Vorgang von der Beratung zum Klienten, dort weiterarbeiten, zurück zur Beratung: dieselben Zahlen und Angaben, falscher Code öffnet nichts, nichts wird überschrieben
  weitergabe: { name: 'Beratung: Weitergabe an den Klienten und zurück', lizenz: true, async lauf(m) {
    const p = P.ALLEIN, teile = async () => { const code = (/Weitergabe-Code: (\S+)/.exec(m.s.text) || [])[1]; if (!m.soll(code, 'Kein Weitergabe-Code zu sehen')) throw new Error('Weg endet'); const n = m.dateien.length; await m.klick('Als SoLo-Datei teilen'); await m.bis(() => m.dateien.length > n, 10000); const d = m.dateien[n]; if (!m.soll(d && await d.fertig, 'Es kommt keine SoLo-Datei an')) throw new Error('Weg endet'); m.soll(!/Mira|Beispiel|Musterweg|Erlangen/.test(fs.readFileSync(d.pfad, 'latin1')) && !/Mira|Beispiel/.test(d.name), 'Die SoLo-Datei zeigt Namen im Klartext'); return { code, pfad: d.pfad }; };
    const nimm = async (x) => { await m.dateienWaehlen(/^SoLo-Datei öffnen/, [x.pfad]); await m.bis((s) => s.felder.some((f) => f.name === 'Weitergabe-Code'), 10000); await m.tippe('Weitergabe-Code', 'AAAA-BBBB-CCCC'); await m.klick('Öffnen'); await m.p.waitForTimeout(1500); m.soll(!(await m.lies()).knoepfe.some((k) => /als neuen Vorgang|als neuen Fall/i.test(k.name)), 'Falscher Code öffnet die Datei'); await m.tippe('Weitergabe-Code', x.code); await m.klick('Öffnen'); await m.bis((s) => s.knoepfe.some((k) => /^Als neue/.test(k.name)), 10000); await m.klick(/^Als neue/); };
    await beratung(m); await fall(m, 'Mira Beispiel'); await fallAuf(m, 'Mira'); await m.klick('Leistungs-Check starten'); await m.klick('Schritt für Schritt', { wennDa: true }); await runde(m, p.check, { bis: (s) => s.titel.includes('Ergebnis') && zahl(s) }); const erg = zahl(m.s); await m.klick('Für Klient zusammenstellen'); await m.klick(/^Ganzer Vorgang/); const hin = await teile();
    await m.frisch(); await start(m); await menue(m, /^Mein Ordner/); await m.klick(/^Von der Beratung bekommen/); await nimm(hin); await m.klick('Jetzt öffnen'); await menue(m, /^Mein Ordner/); m.soll(zahl(m.s) === erg, 'Beim Klienten: Mein Ordner sagt „' + (zahl(m.s) || 'nichts') + '“, bei der Beratung „' + erg + '“'); m.soll(!/Beratungsmodus|Fachkräfte/.test(m.s.text), 'Klient sieht etwas für Fachkräfte');
    await antrag(m, /^Kindergeld/); await runde(m, p.antrag, { bis: FERTIG }); await menue(m, /^Mein Ordner/); await m.klick(/^An meine Beratungsstelle geben/); m.soll(m.s.felder.some((f) => /^Angaben für Anträge/.test(f.name) && f.wert === false), 'Angaben für Anträge sind schon angehakt: Sie dürfen nur mit eigenem Haken mitgehen'); await m.klick(/^Angaben für Anträge/); const rueck = await teile();
    await m.frisch(); await beratung(m); await fall(m, 'Helga Winter'); await m.klick('Von Ratsuchenden bekommen'); if (!m.s.knoepfe.some((k) => /^SoLo-Datei öffnen/.test(k.name))) await m.klick(/^Von Ratsuchenden bekommen/); await nimm(rueck); await fallAuf(m, 'Mira'); await m.klick('Ergebnis'); m.soll(zahl(m.s) === erg, 'Zurück bei der Beratung: Ergebnis „' + zahl(m.s) + '“, vorher „' + erg + '“'); await m.klick('Angaben'); m.soll(/Leo/.test(m.s.text + m.s.felder.map((f) => f.wert).join()), 'Zurück bei der Beratung: Das vom Klienten eingetragene Kind fehlt'); await fallAuf(m, 'Helga'); for (const r of REITER) { await m.klick(r); m.soll(!/Mira|Leo\b|Musterweg/.test(m.s.text), 'Eingelesener Fall überschreibt den geöffneten: ' + r); }
  } },
  // Beratung abschließen: genau eine Beratung mehr, „Nicht zählen“ zählt nichts, in der Statistik kein Name
  abschluss: { name: 'Beratung abschließen und Statistik', lizenz: true, async lauf(m) {
    const da = async () => { await m.klick('SoLo Start'); return (/(\d+) Abgeschlossene Beratungen diesen Monat/.exec(m.s.text) || [])[1]; }; await beratung(m); await fall(m, 'Mira Beispiel'); await menue(m, /^Einstellungen/); await m.klick(/^Für Fachkräfte/); await m.klick(/^Statistik ohne/); m.soll(await da() === '0', 'Neue Statistik beginnt nicht bei 0 Beratungen');
    await m.klick('Beratung abschließen'); await m.klick('Nicht zählen'); m.soll(await da() === '0', '„Nicht zählen“ zählt trotzdem'); await m.klick('Beratung abschließen'); await m.klick('Familie und Kinder'); await m.klick('45 Min.'); await m.klick('Beratung zählen'); const n = await da(); m.soll(n === '1', 'Nach einer abgeschlossenen Beratung stehen ' + n + ' da'); m.soll(m.s.knoepfe.some((k) => /^Fall öffnen: .*Mira/.test(k.name)), 'Nach dem Abschließen ist der Fall weg');
    await m.klick('Statistik'); m.soll(/Familie und Kinder/.test(m.s.text), 'Das gewählte Thema steht nicht in der Statistik'); m.soll(!/Beispiel 1|Mira/.test(m.s.zeilen.filter((z) => !/^Geöffneter Vorgang/.test(z) && z !== 'Fall Mira Beispiel').join(' ')), 'In der Statistik steht ein Name');
  } },
  // Ein Fall, keine PIN: Klientenansicht und zurück, auch wenn SoLo dazwischen geschlossen wurde
  rueckweg: { name: 'Beratung: Klientenansicht und zurück', lizenz: true, async lauf(m) {
    await beratung(m); await fall(m, 'Mira Beispiel'); for (const zu of [false, true]) { await fallAuf(m, 'Mira'); await m.klick('Mit Klient ansehen'); m.soll(!/Beratungsmodus|Alle Fälle|Fachkräfte|Lizenz einlesen/.test(m.s.text), 'Klientenansicht zeigt etwas für Fachkräfte'); if (zu) { await m.neuOeffnen(); await start(m); } await zurBeratung(m, zu ? 'Klientenansicht, SoLo geschlossen und neu geöffnet' : 'Klientenansicht'); }
  } },
  // Pause: Fenster zu, neu öffnen, „Weitermachen“ führt genau dorthin zurück, mit allem Eingegebenen (David 27.12.2026: Weitermachen führte in einen leeren Ordner)
  pause: { name: 'Pause und Weitermachen', async lauf(m) {
    const p = P.ALLEIN, weiter = async (wo) => {
      const vor = await m.lies(); await m.klick('Später weitermachen'); await m.neuOeffnen(); await start(m); const da = await m.lies(), k = da.knoepfe.find((x) => /eitermachen/.test(x.name)); if (!m.soll(k, wo + ': Nach dem Schließen gibt es kein „Weitermachen“')) return; await m.klick(k.name); const n = await m.lies(); if (FERTIG(vor) && n.titel[0] === 'Stimmt alles?') return true; // Vor dem Abschicken noch einmal alles ansehen: gewollt
      m.soll(n.titel.join() === vor.titel.join(), wo + ': „Weitermachen“ führt nicht zurück. Vorher „' + fragen(vor)[0] + '“ (' + vor.titel.slice(0, 2).join(' / ') + '), jetzt „' + n.titel.slice(0, 3).join(' / ') + '“'); if (n.titel.join() === vor.titel.join()) m.soll(stand(n) === stand(vor), wo + ': Nach „Weitermachen“ stehen andere Antworten da als vorher');
      return n.titel.join() === vor.titel.join();
    };
    await start(m); await m.klick(/^(Was steht mir zu|Check starten)/); await runde(m, p.check, { bis: (s) => fragen(s).some((f) => /Was ist das Einkommen/.test(f)) }); await weiter('Mitten im Check'); await runde(m, p.check, { bis: ERGEBNIS }); await weiter('Im Ergebnis');
    await antrag(m, /^Kindergeld/); await runde(m, p.antrag, { bis: (s) => s.titel.some((t) => /Zu diesem Kind/.test(t)) }); await m.klick(/^Ich möchte Kindergeld/); await m.klick('Weiter'); if (!await weiter('Mitten im Antrag Kindergeld')) await antrag(m, /^Kindergeld/);
    await runde(m, p.antrag, { bis: FERTIG }); await weiter('Fertiger Antrag');
  } },
  // Dieselbe Zahl überall: Ergebnis, Startseite, Mein Ordner (David 27.12.2026: 7 und 8 möglich)
  zahlen: { name: 'Zahl der Hilfen überall gleich', async lauf(m) {
    for (const p of [P.ALLEIN, P.RENTE]) {
      if (p !== P.ALLEIN) await m.frisch(); await start(m); await check(m, p); const e = m.s, soll = zahl(e); if (!m.soll(soll, 'Ergebnis nennt keine Zahl der Hilfen')) continue; const liste = e.knoepfe.filter((k) => /[^✓~] (Wahrscheinlich|Möglich)( |$)/.test(k.name) && !/ [✓~] /.test(k.name)), karten = liste.length > 1 ? ['Wahrscheinlich', 'Möglich'].map((w) => liste.filter((k) => new RegExp(' ' + w + '( |$)').test(k.name)).length) : [/✓ Wahrscheinlich/, /~ Möglich/].map((r) => e.knoepfe.filter((k) => r.test(k.name)).length); m.soll(soll === karten[0] + ' wahrscheinlich · ' + karten[1] + ' möglich', 'Ergebnis sagt „' + soll + '“, zu sehen sind ' + karten.join(' und ') + ' Karten');
      await m.klick('SoLo Start'); const s = zahl(m.s); if (s) m.soll(s === soll, 'Startseite sagt „' + s + '“, das Ergebnis „' + soll + '“'); await menue(m, /^Mein Ordner/); const o = zahl(m.s); m.soll(o === soll, 'Mein Ordner sagt „' + (o || 'nichts') + '“, das Ergebnis „' + soll + '“')
    }
  } },
  // Jemand anderes auf derselben Karte: Nichts von der vorigen Person bleibt (David 27.12.2026)
  person: { name: 'Andere Person auf derselben Karte', async lauf(m) {
    // [Name der Reise, Karte, neue Angaben, kommt eine Rückfrage?]
    const p = P.ALLEIN, IBAN = 'DE89 3704 0044 0532 0130 00', ST = ['86095742719', '57549285017'], SPUR = /3704\s?0044|86\s?095\s?742|57\s?549\s?285/, WECHSEL = [['anderes Kind, gleicher Geburtstag', /^Kind/, { Vorname: 'Lea' }], ['andere Person, gleicher Geburtstag', /^Du$/, { Vorname: 'Vera', Nachname: 'Kraus' }], ['andere Person, anderer Geburtstag', /^Du$/, { Vorname: 'Vera', Nachname: 'Kraus', Geburtsdatum: '03.03.1985' }]];
    const ANTWORT = [[/andere Person als vorher|anderes Kind als vorher/, /^Ja, /], [/dieselbe Person/, /^Nein/]];
    for (const [fall, karte, neu] of WECHSEL) {
      if (fall !== WECHSEL[0][0]) await m.frisch(); await start(m); await check(m, p); await antrag(m, /^Kindergeld/); await runde(m, p.antrag, { bis: FERTIG });
      const konto = async () => { await m.klick(/^Konto.*eintragen lassen/); return m.lies(); }; await konto(); await m.tippe('IBAN', IBAN); await m.tippe(/^Steuer-ID/, ST[0], { kopf: /^Mira/ }); await m.tippe(/^Steuer-ID/, ST[1], { kopf: /^Leo/ }); await m.klick('Fertig');
      { const s = await konto(); m.soll(SPUR.test(JSON.stringify(s.felder)), fall + ': Konto und Nummern stehen nach „Fertig“ nicht mehr da'); await m.klick('Fertig'); }
      await m.klick('Meine Angaben ansehen und ändern'); await m.klick('Ändern: Wer zu dir gehört'); for (const f of Object.keys(neu)) await m.tippe(f, neu[f], { kopf: karte }); await m.klick(/^Weiter/);
      // Rückfrage beantworten, danach darf keine Antwort zur vorigen Person mehr da sein
      const kind = karte.test('Kind'); let ohneAlt = false; await runde(m, ANTWORT.concat(p.antrag.map(([r, a]) => [r.source.includes('Leo') ? new RegExp(r.source.replace(/Leo/g, kind ? 'Lea' : 'Leo')) : r, a])), { bis: (s) => { const g = s.knoepfe.filter((k) => /gilt beim Kindergeld für/.test(k.gruppe)); if (g.length && !ohneAlt) { ohneAlt = true; m.soll(!g.some((k) => k.an === 'true'), fall + ': Die Antwort „' + (g.find((k) => k.an === 'true') || {}).name + '“ gehörte zur vorigen Person und steht noch da'); } return FERTIG(s); } });
      m.soll(ohneAlt, fall + ': Nach dem Wechsel fragt SoLo nicht neu, was beim Kindergeld gilt'); await m.klick('Aus dem Antrag nehmen', { wennDa: true }); m.soll(!/Mira/.test(kind ? '' : m.s.text), fall + ': alter Name steht noch da'); // zuerst fragt SoLo, ob der neue Name auch für die Briefe gilt
      const s = await konto(), rest = s.felder.filter((f) => SPUR.test(f.wert)).map((f) => f.kopf + ': ' + f.name); m.soll(!rest.some((r) => (kind ? /Lea/ : /Vera|Konto/).test(r)), fall + ': Nummern der vorigen Person stehen bei der neuen: ' + rest.join(', ')); if (kind) m.soll(/3704/.test(JSON.stringify(s.felder)), fall + ': Konto von Mira ist weg, obwohl nur das Kind ein anderes ist');
    }
  } },
  // Angaben aus der zuletzt gelieferten Datei: neue Datei öffnen, alles noch da, nichts Beantwortetes noch einmal gefragt (nur mit --vorher)
  update: { name: 'Neue Datei mit den Angaben aus der vorigen', vorher: true, async lauf(m) {
    const p = P.ALLEIN; await start(m); await check(m, p); const erg = m.s; await antrag(m, /^Kindergeld/); const spur = await runde(m, p.antrag, { bis: FERTIG }); await m.klick('Meine Angaben ansehen und ändern'); const alt = m.s.zeilen; await m.neuOeffnen(m.o.neu); await start(m);
    const k = m.s.knoepfe.find((x) => /eitermachen/.test(x.name)); if (!m.soll(k, 'Neue Datei: kein „Weitermachen“, die Angaben aus der vorigen Datei sind nicht zu finden')) return; await m.klick(k.name);
    if (!ERGEBNIS(m.s) && !FERTIG(m.s) && !/Stimmt alles/.test(m.s.titel.join())) m.fund('klein', 'Neue Datei: „Weitermachen“ führt zu „' + m.s.titel.slice(0, 2).join(' / ') + '“'); await antrag(m, /^Kindergeld/); const neu = await runde(m, p.antrag, { bis: FERTIG }), doppelt = neu.filter((f) => spur.includes(f)); m.soll(!doppelt.length, 'Neue Datei fragt schon Beantwortetes noch einmal: ' + doppelt.slice(0, 5).join(' / '));
    await m.klick('Meine Angaben ansehen und ändern'); const weg = alt.filter((z) => z.length > 2 && !m.s.zeilen.includes(z)); m.soll(!weg.length, 'Neue Datei: In „Meine Angaben“ fehlt oder steht anders: ' + weg.slice(0, 6).join(' / ')); await m.klick('SoLo Start'); await menue(m, /^Mein Ordner/); m.soll(zahl(m.s) === zahl(erg), 'Neue Datei: Ergebnis im Ordner „' + zahl(m.s) + '“, vorher „' + zahl(erg) + '“', 'klein');
  } }
};
module.exports = { REISEN, beratung, fall, fallAuf, zurBeratung, konto, start, check, antrag, menue, zahl, ERGEBNIS, FERTIG };
