// Reisen des Liefer-Tors: So benutzt ein Mensch die fertige Datei. Jede Reise beginnt mit einer frisch geöffneten Datei und leerem Browser.
'use strict';
const { runde, fragen } = require('./runde.js'), P = require('./personen.js'), FO = require('./formulare.js');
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
const REISEN = {
  allein: { name: 'Alleinerziehende: Check bis zur fertigen PDF', lauf: (m) => antraege(m, P.ALLEIN) },
  paar: { name: 'Paar mit zwei Kindern: Check bis zur fertigen PDF', lauf: (m) => antraege(m, P.PAAR) },
  rente: { name: 'Rentnerin mit Pflegegrad: Check bis zur fertigen PDF', lauf: (m) => antraege(m, P.RENTE) },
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
module.exports = { REISEN, start, check, antrag, menue, zahl, ERGEBNIS, FERTIG };
