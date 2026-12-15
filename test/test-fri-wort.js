// [fri-wort] Fehlerart „Wort des Rechtsbehelfs geht beim Speichern verloren“ (Prüfrunde 6 F1, ernst nach Fehlerliste „falscher Rechtsbehelf“,
// 15.12.2026): Die Brief-Seite sagt „Einspruch bis …“ (Kindergeld, Familienkasse), gespeichert wurde „Widerspruch gegen den Bescheid“; eine
// Einspruchsentscheidung hieß in „Mein Ordner“ „Klage gegen den Widerspruchsbescheid“. Auftrag an den Test: „Finde Fehler“.
// Für JEDEN Brief mit Rechtsbehelf (Widerspruch, Einspruch, Klage nach Widerspruchs- bzw. Einspruchsentscheidung, Klage ohne Vorverfahren,
// Pflegekasse …): Wort im Kopf der Brief-Seite lesen → „Frist merken“ → dasselbe Wort am Anfang in Meldung, Mein Ordner (Fristen), Kachel
// „Nächste Frist“ (FristenOrdner.stand), Liste für Klient/Fallliste (offeneTexte) und auf Englisch; Klage nach Einspruchsentscheidung nennt die
// Einspruchsentscheidung, nach Widerspruchsbescheid den Widerspruchsbescheid. Gegenprobe: abgelaufener Bescheid → kein „Frist merken“.
// Nachprüfung Fable PR #377: Kopf UND Speicher gegen eine erwartete Art je Brief (Finanzamt-/Familienkasse-Einspruchsentscheidung, „Klage … Widerspruch
// nicht zulässig“, Kindergeld nach dem BKGG, Wohngeld Bayern). [fri-wort-alt]: Weitergabe an ältere Fassungen (Rückfall art 'wid' + art2).
// Aufruf: UMFANG=start node scripts/build.js && node test/test-fri-wort.js
'use strict';
const K = require('./kette-hilfe.js');
const { ck, ende } = K.pruefer('fri-wort');
const vis = (e) => { while (e && e.nodeType === 1) { if (e.hidden) return false; e = e.parentElement; } return true; };
const tag = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + d.getFullYear(); };
const D = tag(-3);
const BRIEFE = [
  ['Kindergeld-Ablehnung (Einspruch)', `Bundesagentur für Arbeit\nFamilienkasse Bayern Nord\n\nDatum: ${D}\n\nBescheid über die Ablehnung des Kindergeldes\n\nIhr Antrag auf Kindergeld für Ihr Kind Lena wird abgelehnt.\n\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Einspruch eingelegt werden.`, 'Einspruch', /^Einspruch/, /^Objection/, 'ein'],
  ['Kindergeld-Einspruchsentscheidung (Klage Finanzgericht)', `Bundesagentur für Arbeit\nFamilienkasse Bayern Nord\n\nDatum: ${D}\n\nEinspruchsentscheidung\n\nIhr Einspruch vom 02.11.2026 gegen die Aufhebung der Festsetzung des Kindergeldes wird als unbegründet zurückgewiesen.\n\nRechtsbehelfsbelehrung\nGegen diese Entscheidung kann innerhalb eines Monats nach Bekanntgabe Klage beim Finanzgericht Nürnberg erhoben werden.`, 'Klage', /^Klage gegen die Einspruchsentscheidung/, /^Lawsuit \(Klage\) against the objection decision/, 'klageein'],
  ['Jobcenter-Bescheid (Widerspruch)', `Jobcenter Erlangen-Höchstadt\n\nDatum: ${D}\n\nÄnderungsbescheid\n\nIhre Leistungen werden neu festgesetzt.\n\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.`, 'Widerspruch', /^Widerspruch/, /^Objection|^Widerspruch|^Appeal/, 'wid'],
  ['Jobcenter-Widerspruchsbescheid (Klage Sozialgericht)', `Jobcenter Erlangen-Höchstadt\n\nDatum: ${D}\n\nWiderspruchsbescheid\n\nIhr Widerspruch wird zurückgewiesen.\n\nRechtsbehelfsbelehrung\nGegen diesen Widerspruchsbescheid kann innerhalb eines Monats nach Bekanntgabe Klage beim Sozialgericht Nürnberg erhoben werden.`, 'Klage', /^Klage gegen den Widerspruchsbescheid/, /Klage/, 'klage'],
  ['Pflegekasse-Bescheid (Widerspruch)', `AOK Bayern – Die Gesundheitskasse\nPflegekasse\n\nDatum: ${D}\n\nBescheid über Leistungen der Pflegeversicherung\n\nWir haben den Pflegegrad 2 festgestellt.\n\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.`, 'Widerspruch', /^Widerspruch/, /^Objection|^Widerspruch|^Appeal/, 'wid'],
  ['Brief einer anderen Stelle, nur Klage (ohne Vorverfahren)', `Landratsamt Musterkreis\n\nDatum: ${D}\n\nBescheid\n\nIhr Antrag wird abgelehnt.\n\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Klage beim Bayerischen Verwaltungsgericht Ansbach erhoben werden.`, 'Klage', /^Klage/, /Klage/, 'klagebe'],
  // Nachprüfung Fable PR #377 (ernst): Einspruchsentscheidung über „Anderer Brief“ (Finanzamt) und der Familienkasse mit anderem Wortlaut;
  // „Klage … Ein Widerspruch ist nicht zulässig“ → Klage; Kindergeld nach dem BKGG mit Widerspruch → Widerspruch (Sozialgericht)
  ['Finanzamt-Einspruchsentscheidung (Anderer Brief)', `Finanzamt Erlangen\n\nDatum: ${D}\n\nEinspruchsentscheidung\n\nDer Einspruch vom 02.11.2026 gegen den Einkommensteuerbescheid 2025 wird als unbegründet zurückgewiesen.\n\nRechtsbehelfsbelehrung\nGegen diese Einspruchsentscheidung kann innerhalb eines Monats nach Bekanntgabe Klage beim Finanzgericht Nürnberg erhoben werden.`, 'Klage', /^Klage gegen die Einspruchsentscheidung/, /Klage/, 'klageein'],
  ['Familienkasse-Einspruchsentscheidung (anderer Wortlaut)', `Familienkasse Bayern Nord\n\nDatum: ${D}\n\nEinspruchsentscheidung\n\nDer Einspruch wird als unbegründet zurückgewiesen.\n\nRechtsbehelfsbelehrung\nSie können gegen diese Entscheidung Klage erheben. Die Frist für die Erhebung der Klage beträgt einen Monat. Sie beginnt mit Ablauf des Tages, an dem Ihnen die Einspruchsentscheidung bekannt gegeben worden ist.`, 'Klage', /^Klage gegen die Einspruchsentscheidung/, /Klage/, 'klageein'],
  ['Rentenversicherung „Klage … Widerspruch nicht zulässig“', `Deutsche Rentenversicherung\n\nDatum: ${D}\n\nBescheid\n\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Klage erhoben werden. Ein Widerspruch ist nicht zulässig.`, 'Klage', /^Klage gegen den Bescheid/, /Klage/, 'klagebe'],
  ['Kindergeld nach dem BKGG (Widerspruch, Sozialgericht)', `Bundesagentur für Arbeit\nFamilienkasse Bayern Nord\n\nDatum: ${D}\n\nBescheid über die Ablehnung des Kindergeldes nach dem Bundeskindergeldgesetz\n\nIhr Antrag auf Kindergeld wird abgelehnt.\n\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach Bekanntgabe Widerspruch erhoben werden.`, 'Widerspruch', /^Widerspruch/, /^Objection|^Widerspruch|^Appeal/, 'wid'],
  ['Wohngeld Bayern „entweder Widerspruch oder Klage“', `Landratsamt Erlangen-Höchstadt\nWohngeldstelle\n\nDatum: ${D}\n\nBescheid\n\nIhr Antrag wird abgelehnt.\n\nRechtsbehelfsbelehrung\nGegen diesen Bescheid kann innerhalb eines Monats nach seiner Bekanntgabe entweder Widerspruch eingelegt oder unmittelbar Klage erhoben werden.`, 'Widerspruch', /^Widerspruch/, /^Objection|^Widerspruch|^Appeal/, 'wid']
];

async function brief(s, text) {
  s.w.location.hash = '#briefe'; await K.warte(120);
  if (s.$('elPasteBox').hidden) s.$('elPaste').click();
  s.$('elText').value = text; s.$('elLesen').click(); await K.warte(200);
  if (s.$('elJa') && vis(s.$('elJa'))) { s.$('elJa').click(); await K.warte(150); }
  const ja = [...s.d.querySelectorAll('#v-briefe button')].filter(vis).find((b) => /Datum stimmt/.test(b.textContent)); if (ja) { ja.click(); await K.warte(120); }
}
const kopfWort = (s) => { const k = [...s.d.querySelectorAll('#v-briefe .frist-wann')].filter(vis)[0]; return k ? k.textContent.trim() : ''; };
const merken = (s) => [...s.d.querySelectorAll('#v-briefe button')].filter(vis).find((b) => /^Frist merken$/.test(b.textContent.trim()));

(async () => {
  for (const [name, text, wort, titelDe, titelEn, artSoll] of BRIEFE) {
    const mem = { 'lotse.ack': '1' };
    const s = K.seite(mem, { fassung: 'start', breite: 1280 }); await K.warte(250);
    await brief(s, text);
    const kopf = kopfWort(s);
    ck(`[fri-wort] ${name}: Kopf der Brief-Seite sagt „${wort} bis …“`, kopf.startsWith(wort + ' bis'), kopf);
    const mk = merken(s);
    ck(`[fri-wort] ${name}: Knopf „Frist merken“ da`, !!mk);
    if (!mk) { s.w.close(); continue; }
    const box = mk.parentElement; mk.click(); await K.warte(150);
    const meldung = (box.textContent || '').replace(/\s+/g, ' ');
    const F = s.w.FristenOrdner, st = F.stand(), of = F.offeneTexte();
    // Speicher gegen die erwartete Art (nicht nur Kopf = Speicher; Nachprüfung Fable PR #377)
    const gespeichert = (() => { try { return JSON.parse(mem['lotse.fristliste']).e.map((e) => e.art); } catch (e) { return ['?']; } })();
    ck(`[fri-wort] ${name}: gespeicherte Art ist „${artSoll}“`, gespeichert.length === 1 && gespeichert[0] === artSoll, gespeichert);
    ck(`[fri-wort] ${name}: Meldung nach „Frist merken“ nennt „${wort}“`, new RegExp(wort).test(meldung) && titelDe.test(st.titel), [meldung.slice(0, 160)]);
    ck(`[fri-wort] ${name}: Kachel „Nächste Frist“ (Titel) beginnt mit dem Wort`, titelDe.test(st.titel), st.titel);
    ck(`[fri-wort] ${name}: Liste für Klient/Fallliste beginnt mit dem Wort`, of.length === 1 && titelDe.test(of[0].text), of.map((x) => x.text));
    s.w.location.hash = '#ordner'; await K.warte(150); { const fb = [...s.d.querySelectorAll('#v-ordner a, #v-ordner button')].find((b) => /Fristen/.test(b.textContent)); if (fb) { fb.click(); await K.warte(150); } }
    const h3 = [...s.d.querySelectorAll('.fri-titel')].map((x) => x.textContent.trim());
    ck(`[fri-wort] ${name}: Mein Ordner (Fristen) beginnt mit dem Wort`, h3.length === 1 && titelDe.test(h3[0]), h3);
    if (wort === 'Klage' && /Einspruchsentscheidung/.test(text)) ck(`[fri-wort] ${name}: nennt die Einspruchsentscheidung, nicht den Widerspruchsbescheid`, !/Widerspruch/.test(st.titel), st.titel);
    if (wort === 'Einspruch') ck(`[fri-wort] ${name}: kein „Widerspruch“ im Ordner`, !/Widerspruch/.test(K.sichtbar(s.$('v-ordner'))), K.sichtbar(s.$('v-ordner')).slice(0, 200));
    K.sprache(s, 'en'); await K.warte(500);
    ck(`[fri-wort] ${name}: auf Englisch dasselbe Wort`, titelEn.test(s.w.FristenOrdner.stand().titel), s.w.FristenOrdner.stand().titel);
    ck(`[fri-wort] ${name}: keine Skriptfehler`, s.errors.length === 0, s.errors.slice(0, 2));
    s.w.close();
  }
  // Gegenprobe: abgelaufener Bescheid → Überprüfungsantrag, kein „Frist merken“
  {
    const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start', breite: 1280 }); await K.warte(250);
    await brief(s, BRIEFE[2][1].replace(D, tag(-120)));
    ck('[fri-wort] Gegenprobe abgelaufener Bescheid: kein „Frist merken“', !merken(s));
    s.w.close();
  }
  ende();
})().catch((e) => { console.log('FAIL [fri-wort] Abbruch: ' + (e && e.stack)); process.exit(1); });
