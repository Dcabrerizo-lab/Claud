// Beantwortet Fragen wie ein Mensch: liest die Frage auf dem Bildschirm, sucht die wahre Antwort der Person (Muster → Antwort) und klickt oder tippt sie.
// Antwort: 'Beschriftung' oder Muster (Knopf) | { tippe } (Feld der Frage) | { mehr: [Knöpfe], sonst } (Mehrfachauswahl, dann Weiter) | { zahl } (− 0 +) | { felder: [[Feld, Wert, o]] } | { tu: async (m, s) => … }
// Kennt die Person keine Antwort, ist das ein Fund des Tests selbst („UNKLAR“): Der Lauf ist dann nicht bestanden, die Frage muss ergänzt werden.
'use strict';
const { glatt, gleichWert } = require('./mensch.js');
// Ja/Nein-Fragen, zu denen eine Person nichts sagt, beantwortet der Test mit „Nein“. Damit er dabei nie still etwas Falsches behauptet, steht jede solche Frage je Person in dieser geprüften Liste (Prüfung 28.12.2026, B2). Steht sie nicht darin: UNKLAR, Lauf nicht bestanden.
// Neue Frage: Antwort bei der Person in personen.js eintragen, oder, wenn „Nein“ wirklich wahr ist, hier. LIEFER_NEIN=<Datei> schreibt mit, was fehlt
const NEIN = require('../../test/daten/liefer-nein.json').personen, NAMEN = [[/\b(Lea)\b/g, 'Leo'], [/\bVera\b/g, 'Mira'], [/\b(Kraus)\b/g, 'Beispiel']];
const neinFrage = (t) => NAMEN.reduce((x, [a, b]) => x.replace(a, b), glatt((t.kopf && t.kopf !== t.f && !/\?$/.test(t.kopf) ? t.kopf + ' → ' : '') + t.f));
function neinPruefen(m, t) {
  const f = neinFrage(t), wer = m.person ? m.person.id : ''; if (m.angenommen.has(f)) return; m.angenommen.add(f); if (((NEIN[wer] || {}).fragen || []).includes(f)) return;
  if (process.env.LIEFER_NEIN) { require('fs').appendFileSync(process.env.LIEFER_NEIN, JSON.stringify([wer, f]) + '\n'); return; } m.fund('unklar', 'Neue Ja/Nein-Frage, zu der ' + (wer ? 'Person „' + wer + '“' : 'niemand') + ' nichts sagt: „' + f + '“. Der Test antwortet „Nein“, aber niemand hat geprüft, ob das stimmt (test/daten/liefer-nein.json)');
}
const WEITER = /^(Weiter|Weiter →|Weiter, das sind alle|Weiter, ich wohne allein|Verstanden, weiter|Weiter, sonst trifft nichts zu|Ja, stimmt noch|Ja, so stimmt alles|Ja, das stimmt so|Alles richtig, weiter|Zum Ergebnis|Ergebnis ansehen|Ergebnis anzeigen|Fertig)$/;
const kern = (s) => JSON.stringify([s.titel, s.zeilen.length > 60 ? s.zeilen.slice(0, 60) : s.zeilen, s.felder.map((f) => [f.name, f.wert]), s.knoepfe.map((k) => [k.name, k.an])]);
// Die Fragen, die gerade zu sehen sind: Zeilen mit Fragezeichen, Überschriften, Namen der Felder
function fragen(s) { return [...new Set(s.zeilen.filter((z) => /\?$/.test(z)).concat(s.titel, s.felder.map((f) => (f.gruppe ? f.gruppe + ' ' : '') + f.name)))].map(glatt); }
const muster0 = (k) => new RegExp('^' + k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$');
// Fragen, auf die es hier eine Antwort gibt: Gruppen von Knöpfen und Feldnamen; sonst die Frage der Seite
const FREI = /freiwillig|wenn er anders ist|^Notiz zum Fall|sonst leer/;
function offene(s) {
  const gr = {}; s.knoepfe.filter((x) => x.gruppe && x.art === 'button').concat(s.felder.filter((x) => x.gruppe && /^(radio|checkbox)$/.test(x.art))).forEach((x) => { const k = x.gruppe + '\n' + x.ueber; (gr[k] = gr[k] || []).push(x); });
  const f = s.felder.filter((x) => !/^(radio|checkbox)$/.test(x.art)), l = Object.keys(gr).map((k) => ({ f: gr[k][0].gruppe, gruppe: gr[k][0].gruppe, kopf: gr[k][0].ueber, wahl: gr[k], leer: !gr[k].some((x) => x.an === 'true' || x.wert === true) })).concat(f.map((x) => ({ f: x.name, feld: x, kopf: x.kopf, nr: f.filter((y) => y.name === x.name && y.kopf === x.kopf).indexOf(x), leer: !x.wert && !FREI.test(x.name) })));
  return l.length ? l.concat(s.titel.filter((t) => /\?$/.test(t) && !Object.values(gr).some((g) => g[0].gruppe === t) && !f.some((x) => x.name === t)).map((t) => ({ f: t, titel: true }))) : s.titel.filter((z) => /\?$/.test(z)).map((t) => ({ f: t, titel: true }));
}
// Dasselbe Feld kann es für mehrere Menschen geben (Geburtsort von Sina, Geburtsort von Paul)
const schl = (muster, x) => muster + '|' + x.f + (x.feld || x.gruppe ? '|' + x.kopf + '|' + (x.nr || 0) : '');
function finde(liste, s, benutzt) { const da = offene(s); for (const [muster, antwort] of liste) for (const x of da) { if (benutzt.has(schl(muster, x)) || !muster.test(x.f)) continue; return Object.assign({ muster, antwort }, x); }
  const jn = da.find((x) => x.gruppe && x.leer && x.wahl.length === 2 && [/^Ja\b/, /^Nein\b/].every((w) => x.wahl.some((y) => w.test(y.name))) && !benutzt.has(schl('jn', x))); return jn ? Object.assign({ muster: 'jn', antwort: /^Nein\b/ }, jn) : null; } // Was die Person nicht ausdrücklich sagt, trifft auf sie nicht zu
async function gib(m, t) {
  const a = typeof t.antwort === 'function' ? t.antwort(t.kopf || t.f, m.s) : t.antwort; if (a === null) return;
  const o = t.gruppe ? { gruppe: muster0(t.gruppe), ueber: t.kopf } : {}; const an = (w) => t.gruppe && t.wahl.some((x) => (w instanceof RegExp ? w.test(x.name) : x.name === w) && (x.an === 'true' || x.wert === true)); if (typeof a === 'string' || a instanceof RegExp) return an(a) ? null : m.klick(a, o);
  if (a.tippe !== undefined && t.feld && gleichWert(t.feld.wert, a.tippe)) return; if (a.tippe !== undefined) return t.feld && !a.feld ? m.tippe(t.f, a.tippe, { kopf: muster0(t.kopf || ''), nr: t.nr }) : m.tippe(a.feld || t.muster, a.tippe);
  if (a.zahl !== undefined) { for (let i = 0; i < a.zahl; i++) await m.klick(/^Eins mehr|^\+$/, a.o || {}); return; }
  if (a.mehr) { for (const x of a.mehr) if (!an(x)) await m.klick(x, o); if (!a.mehr.length && a.sonst) await m.klick(a.sonst, o); return; }
  if (a.felder) { for (const [f, w, o] of a.felder) { const da = m.feldNr(await m.lies(), f, o || {}); if (da && gleichWert(da[0].wert, w)) continue; if (w instanceof Object && w.klick) await m.klick(w.klick, o || {}); else await m.tippe(f, w, o); } return; }
  if (a.tu) return a.tu(m, muster0(t.f));
}
// o: { bis: (s) => true, wenn fertig; zurueck: n = nach jeder n-ten Seite „← Zurück“ und prüfen, dass alles noch dasteht; hoechstens }
async function runde(m, antworten, o = {}) {
  if (m.o.zurueck && !o.zurueck) o = Object.assign({}, o, { zurueck: m.o.zurueck });
  let alt = '', gleich = 0, seiten = 0; const spur = [], schon = new Set();
  for (let i = 0; i < (o.hoechstens || 160); i++) {
    let s = await m.lies(); m.s = s; if (o.bis && o.bis(s)) return spur; const k = kern(s); gleich = k === alt ? gleich + 1 : 0; alt = k;
    const offen = offene(s), gr0 = {}; offen.filter((x) => x.gruppe).forEach((x) => { gr0[x.gruppe + '\n' + x.kopf] = x.wahl; }); const leer = offen.filter((x) => x.leer).map((x) => (x.kopf ? x.kopf + ' → ' : '') + x.f + (x.wahl ? ' → ' + x.wahl.map((y) => y.name).join(' · ') : ''));
    if (gleich === 1 && leer.length) { m.fund('unklar', 'Der Test kennt die Antwort nicht: ' + leer.join(' || ')); if (!process.env.LIEFER_RATEN) throw new Error('Weg endet'); await raten(m, s, gr0); continue; }
    if (gleich >= 2) { m.fund('ernst', 'Sackgasse: ' + fragen(s).slice(0, 3).join(' / ') + ' – Meldung: ' + s.zeilen.filter((z) => /bitte|fehlt|noch/i.test(z)).slice(0, 2).join(' ')); throw new Error('Weg endet'); }
    const anfang = s.titel[0] + '|' + fragen(s)[0]; const benutzt = new Set(), gegeben = []; const vorKlick = m.geklickt.length; let weg = false, t;
    while ((t = finde(antworten, s, benutzt))) { benutzt.add(schl(t.muster, t)); gegeben.push(t.f); m.gefragt.add(t.f); if (t.gruppe) { const sl = s.titel.slice(0, 2).join('|') + '|' + (t.kopf || '') + '|' + t.f; if (o.zurueck && t.leer && schon.has(sl) && /^(true|false)$/.test(t.wahl[0].an)) m.fund('klein', 'Schon beantwortet, jetzt wieder leer: „' + t.f + '“'); schon.add(sl); } if (process.env.LIEFER_RATEN || process.env.LIEFER_FRAGEN) console.log('     ? ' + (t.kopf ? t.kopf + ' → ' : '') + t.f); if (t.muster === 'jn') neinPruefen(m, t); const vor = kern(s); await gib(m, t); s = await m.lies(); m.s = s; const gleicheSeite = fragen(s).some((x) => x === t.f) || s.felder.some((x) => x.name === t.f); spur.push(t.f); if (!gleicheSeite && kern(s) !== vor) { weg = s.titel[0] + '|' + fragen(s)[0] !== anfang ? 'seite' : 'frage'; break; } }
    if (weg) { if (weg === 'seite' && o.zurueck && ++seiten % o.zurueck === 0) await zurueckProbe(m, gegeben, null, spur, m.geklickt.slice(vorKlick)); continue; }
    const w = s.knoepfe.find((x) => WEITER.test(x.name));
    if (w && (gegeben.length || /sonst trifft nichts zu/.test(w.name) && !offen.some((x) => x.feld && x.leer && !/freiwillig/.test(x.f)) || !offen.some((x) => x.gruppe || x.feld))) { const f0 = s.felder.filter((f) => f.wert && !/^(radio|checkbox)$/.test(f.art)); const wo = fragen(s)[0] + s.titel[0]; m.bestaetigt(s); await m.klick(w.name); const jetzt = await m.lies(); if (fragen(jetzt)[0] + jetzt.titel[0] === wo) continue; if (o.zurueck && ++seiten % o.zurueck === 0) await zurueckProbe(m, gegeben, f0, spur, m.geklickt.slice(vorKlick)); continue; }
    m.fund('unklar', 'Der Test kennt die Antwort nicht: ' + (leer.join(' || ') || fragen(s).slice(0, 5).join(' / ') + ' | Knöpfe: ' + s.knoepfe.map((x) => x.name).slice(3, 16).join(' · ')));
    if (!process.env.LIEFER_RATEN) throw new Error('Weg endet'); await raten(m, s, gr0);
  }
  m.fund('ernst', 'Kein Ende nach vielen Schritten: ' + fragen(m.s).slice(0, 3).join(' / ')); throw new Error('Weg endet');
}
// Nur zum Bauen neuer Reisen (LIEFER_RATEN=1): irgendetwas antworten, damit die nächsten Fragen sichtbar werden
async function raten(m, s, gr) {
  if (m.funde.length > 40) throw new Error('Weg endet');
  for (const f of s.felder.filter((x) => !x.wert && !FREI.test(x.name) && /^(text|tel|textarea)$/.test(x.art))) await m.tippe(f.name, /Datum|wann|geboren|Tag/i.test(f.name + f.gruppe) ? '01.02.2020' : /Euro|Betrag|viel|hoch|Zahl|Quadrat/i.test(f.name + f.gruppe) ? '10' : 'Muster', { wennDa: true, kopf: muster0(f.kopf) });
  for (const k of Object.keys(gr)) if (!s.knoepfe.some((y) => /sonst trifft nichts zu/.test(y.name)) && !gr[k].some((x) => x.an === 'true' || x.wert === true)) { const x = gr[k].find((y) => /^Nein/.test(y.name)) || gr[k].find((y) => !/^(Entfernen|\+)/.test(y.name)); if (x) await m.klick(x.name, { gruppe: muster0(gr[k][0].gruppe), ueber: gr[k][0].ueber, wennDa: true }); }
  if (!Object.keys(gr).length) { const x = ['Nichts davon', 'Nein', 'Weiß ich nicht', 'Ja'].find((y) => s.knoepfe.some((q) => q.name === y)); if (x) await m.klick(x, { wennDa: true }); }
  const w = (await m.lies()).knoepfe.find((x) => WEITER.test(x.name)); if (w) await m.klick(w.name);
}
// Zurück und wieder vor: dieselbe Seite, jede Eingabe steht noch da
async function zurueckProbe(m, gegeben, felder, spur, getan) {
  const da = await m.lies(), ziel = fragen(da)[0]; if (!da.knoepfe.some((k) => /^← Zurück$/.test(k.name))) return; await m.klick('← Zurück'); const s = await m.lies(); m.s = s;
  if (s.titel.includes('Deine Angaben')) { await m.klick(/^Ergebnis zeigen/); return; } // Vom Ergebnis zurück: Übersicht aller Antworten
  // Vom fertigen Antrag zurück landet man bei manchen Anträgen in der Liste der Anträge statt bei der letzten Frage
  // War davor nur die entschiedene Rückfrage „anderes Kind?“ zu sehen, führt „Zurück“ wie auf der ersten Seite in die Auswahl
  if (/^Welchen Antrag möchtest du/.test(fragen(s)[0] || '') && m.letzterAntrag && gegeben.length && gegeben.every((x) => /als vorher\?$|dieselbe Person/.test(x))) { await m.klick(m.letzterAntrag); return; }
  if (/^Welchen Antrag möchtest du/.test(fragen(s)[0] || '') && /vorbereitet/.test(da.titel.join()) && m.letzterAntrag) { m.fund('klein', 'Vom fertigen Antrag führt „← Zurück“ in die Liste der Anträge, nicht zur letzten Frage „' + (gegeben[0] || '') + '“'); await m.klick(m.letzterAntrag); return; }
  // „Ist das ein anderes Kind / eine andere Person?“ kommt nach „Weiter“ mit Absicht nicht wieder (src/personen-stand.js zurueckAnders). Eine leere Seite darf es trotzdem nie sein
  const unter = s.zeilen.slice(s.zeilen.lastIndexOf(s.titel[s.titel.length - 1]) + 1).filter((z) => !WEITER.test(z) && !/^(Später|Alles ist gespeichert)/.test(z)); if (!s.felder.length && !unter.length) m.fund('ernst', 'Zurück führt auf eine leere Seite: ' + s.titel.slice(0, 2).join(' / ')); gegeben = gegeben.filter((x) => !/als vorher\?$|dieselbe Person/.test(x));
  const hier = fragen(s).concat(s.felder.map((x) => x.name)), eben = hier.some((x) => gegeben.includes(x)); if (gegeben.length && !eben) m.fund(hier.some((x) => m.gefragt.has(x)) ? 'klein' : 'ernst', 'Zurück führt nicht zur Frage „' + gegeben[0] + '“ von eben, sondern zu: ' + hier.slice(0, 2).join(' / '));
  const gleich = (f) => (y) => y.name === f.name && y.gruppe === f.gruppe && y.kopf === f.kopf; (felder || []).forEach((f) => { const x = s.felder.filter(gleich(f))[felder.filter(gleich(f)).indexOf(f)]; if (x && !gleichWert(x.wert, f.wert)) m.fund('ernst', 'Nach „Zurück“: „' + f.name + '“ war „' + f.wert + '“, jetzt „' + x.wert + '“'); });
  // Gedrückte Antworten müssen noch gewählt sein (nur Knöpfe, die ihren Zustand zeigen)
  if (eben) getan.forEach((n) => { const x = s.knoepfe.filter((y) => y.name === n && y.gruppe && /^(true|false)$/.test(y.an)); if (x.length && !x.some((y) => y.an === 'true')) m.fund('ernst', 'Nach „Zurück“ ist „' + n + '“ nicht mehr gewählt (' + hier[0] + ')'); });
  const v = s.knoepfe.find((x) => WEITER.test(x.name)); if (v) { await m.klick(v.name); const n = await m.lies(); if (eben && fragen(n)[0] !== ziel) m.fund('klein', 'Zurück und Weiter endet woanders: vorher „' + ziel + '“, jetzt „' + fragen(n)[0] + '“'); }
}
module.exports = { runde, fragen, WEITER, kern, neinFrage };
