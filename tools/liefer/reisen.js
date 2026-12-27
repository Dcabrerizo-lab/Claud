// Reisen des Liefer-Tors: So benutzt ein Mensch die fertige Datei. Jede Reise beginnt mit einer frisch geöffneten Datei und leerem Browser.
'use strict';
const { runde, fragen } = require('./runde.js'), P = require('./personen.js');
const ERGEBNIS = (s) => /Dein Ergebnis/.test(s.titel.join()), FERTIG = (s) => /^Dein Antrag ist vorbereitet/.test(s.titel.join('\n')) || s.titel.includes('Dein Antrag ist vorbereitet');
const zahl = (s) => (/(\d+) wahrscheinlich · (\d+) möglich/.exec(s.text) || [''])[0], stand = (s) => JSON.stringify([s.titel, s.felder.map((f) => [f.name, f.wert]), s.knoepfe.filter((k) => k.gruppe).map((k) => [k.gruppe, k.name, k.an])]);
async function start(m) { if (m.s.knoepfe.some((k) => k.name === 'Verstanden')) await m.klick('Verstanden'); }
async function check(m, p, o) { await m.klick('SoLo Start'); await m.klick(/^(Was steht mir zu|Check starten)/); return runde(m, p.check, Object.assign({ bis: ERGEBNIS }, o)); }
async function antrag(m, name) { await m.klick('SoLo Start'); await m.klick(/^Antrag ausfüllen/); await m.klick(name, { wennDa: true }) || (await m.klick(/^Andere Anträge/), await m.klick(name)); }
async function menue(m, name) { await m.klick(/^Menü/); await m.klick(name); }

const REISEN = {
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
    const p = P.ALLEIN; await start(m); await check(m, p); await antrag(m, /^Kindergeld/); await runde(m, p.antrag, { bis: FERTIG });
  } }
};
module.exports = { REISEN, start, check, antrag, menue, zahl, ERGEBNIS, FERTIG };
