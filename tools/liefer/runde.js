// Beantwortet Fragen wie ein Mensch: liest die Frage auf dem Bildschirm, sucht die wahre Antwort der Person (Muster → Antwort) und klickt oder tippt sie.
// Antwort: 'Beschriftung' oder Muster (Knopf) | { tippe } (Feld der Frage) | { mehr: [Knöpfe], sonst } (Mehrfachauswahl, dann Weiter) | { zahl } (− 0 +) | { felder: [[Feld, Wert, o]] } | { tu: async (m, s) => … }
// Kennt die Person keine Antwort, ist das ein Fund des Tests selbst („UNKLAR“): Der Lauf ist dann nicht bestanden, die Frage muss ergänzt werden.
'use strict';
const { glatt, gleichWert } = require('./mensch.js');
const WEITER = /^(Weiter|Weiter →|Ja, stimmt noch|Ja, so stimmt alles|Alles richtig, weiter|Zum Ergebnis|Ergebnis ansehen|Ergebnis anzeigen|Fertig)$/;
const kern = (s) => JSON.stringify([s.titel, s.zeilen.length > 60 ? s.zeilen.slice(0, 60) : s.zeilen, s.felder.map((f) => [f.name, f.wert]), s.knoepfe.map((k) => [k.name, k.an])]);
// Die Fragen, die gerade zu sehen sind: Zeilen mit Fragezeichen, Überschriften, Namen der Felder
function fragen(s) { return [...new Set(s.zeilen.filter((z) => /\?$/.test(z)).concat(s.titel, s.felder.map((f) => (f.gruppe ? f.gruppe + ' ' : '') + f.name)))].map(glatt); }
function finde(liste, s, benutzt) { for (const [muster, antwort] of liste) { if (benutzt.has(muster)) continue; const f = fragen(s).find((x) => muster.test(x)); if (f) return { f, muster, antwort }; } return null; }
async function gib(m, t) {
  const a = typeof t.antwort === 'function' ? t.antwort(t.f, m.s) : t.antwort; if (a === null) return;
  if (typeof a === 'string' || a instanceof RegExp) return m.klick(a);
  if (a.tippe !== undefined) return m.tippe(a.feld || t.muster, a.tippe);
  if (a.zahl !== undefined) { for (let i = 0; i < a.zahl; i++) await m.klick(/^Eins mehr|^\+$/, a.o || {}); return; }
  if (a.mehr) { for (const x of a.mehr) await m.klick(x, a.o || {}); if (!a.mehr.length && a.sonst) await m.klick(a.sonst); return; }
  if (a.felder) { for (const [f, w, o] of a.felder) { if (w instanceof Object && w.klick) await m.klick(w.klick, o || {}); else await m.tippe(f, w, o); } return; }
  if (a.tu) return a.tu(m, m.s, t.f);
}
// o: { bis: (s) => true, wenn fertig; zurueck: 0..1 = nach jeder n-ten Seite „← Zurück“ und prüfen, dass alles noch dasteht; hoechstens }
async function runde(m, antworten, o = {}) {
  let alt = '', gleich = 0, seiten = 0; const spur = [];
  for (let i = 0; i < (o.hoechstens || 160); i++) {
    let s = await m.lies(); m.s = s; if (o.bis && o.bis(s)) return spur; const k = kern(s); gleich = k === alt ? gleich + 1 : 0; alt = k;
    if (gleich >= 2) { m.fund('ernst', 'Sackgasse: ' + fragen(s).slice(0, 3).join(' / ') + ' – Meldung: ' + s.zeilen.filter((z) => /bitte|fehlt|noch/i.test(z)).slice(0, 2).join(' ')); throw new Error('Weg endet'); }
    const benutzt = new Set(), gegeben = []; let weg = false, t;
    while ((t = finde(antworten, s, benutzt))) { benutzt.add(t.muster); gegeben.push(t.f); const vor = kern(s); await gib(m, t); s = await m.lies(); m.s = s; const gleicheSeite = fragen(s).some((x) => x === t.f); spur.push(t.f); if (!gleicheSeite && kern(s) !== vor) { weg = true; break; } }
    if (weg) { if (o.zurueck && ++seiten % o.zurueck === 0) await zurueckProbe(m, gegeben); continue; }
    const w = s.knoepfe.find((x) => WEITER.test(x.name));
    if (w && (gegeben.length || (o.ohneFrage && o.ohneFrage.test(s.titel.join(' / '))))) { const f0 = s.felder.filter((f) => f.wert && !/^(radio|checkbox)$/.test(f.art)); await m.klick(w.name); if (o.zurueck && ++seiten % o.zurueck === 0) await zurueckProbe(m, gegeben, f0); continue; }
    m.fund('unklar', 'Der Test kennt die Antwort nicht: ' + fragen(s).slice(0, 5).join(' / ') + ' | Knöpfe: ' + s.knoepfe.map((x) => x.name).slice(3, 16).join(' | '));
    const not = ['Weiß ich nicht', 'Nichts davon', 'Nein', 'Später', 'Überspringen'].find((x) => s.knoepfe.some((y) => y.name === x)) || (w || {}).name; if (!not) throw new Error('Weg endet'); await m.klick(not);
  }
  m.fund('ernst', 'Kein Ende nach vielen Schritten: ' + fragen(m.s).slice(0, 3).join(' / ')); throw new Error('Weg endet');
}
// Zurück und wieder vor: dieselbe Seite, jede Eingabe steht noch da
async function zurueckProbe(m, gegeben, felder) {
  const da = await m.lies(), ziel = fragen(da)[0]; if (!da.knoepfe.some((k) => /^← Zurück$/.test(k.name))) return; await m.klick('← Zurück'); const s = await m.lies();
  if (gegeben.length && !fragen(s).some((x) => gegeben.includes(x))) m.fund('ernst', 'Zurück führt nicht zur vorigen Frage „' + gegeben[0] + '“, sondern zu: ' + fragen(s).slice(0, 2).join(' / '));
  (felder || []).forEach((f) => { const x = s.felder.find((y) => y.name === f.name && y.gruppe === f.gruppe && y.kopf === f.kopf); if (x && !gleichWert(x.wert, f.wert)) m.fund('ernst', 'Nach „Zurück“: „' + f.name + '“ war „' + f.wert + '“, jetzt „' + x.wert + '“'); });
  const v = s.knoepfe.find((x) => WEITER.test(x.name)); if (v) { await m.klick(v.name); const n = await m.lies(); if (fragen(n)[0] !== ziel) m.fund('klein', 'Zurück und Weiter endet woanders: vorher „' + ziel + '“, jetzt „' + fragen(n)[0] + '“'); }
}
module.exports = { runde, fragen, WEITER, kern };
