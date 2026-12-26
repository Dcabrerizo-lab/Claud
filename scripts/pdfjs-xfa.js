// Reparatur an Mozilla pdf.js 4.10.38 (Apache-2.0) beim Bauen, gefunden 25.12.2026.
// Vordrucke der Familienkasse speichern ihre Angaben doppelt: als Formularfelder und als XFA-Daten. Adobe zeigt die XFA-Daten.
// pdf.js sucht dort falsch: Punkte im Feldnamen („Nein-5\.1“) trennt es, und passt der Weg nicht genau, nimmt es das erste Feld gleichen Namens
// (Tabelle: Kreuz aus Zeile 3 landet in Zeile 1). Umlaute im Namen findet es gar nicht. Hier: Feldname ohne Trennung an \., Eltern müssen in Reihenfolge im Weg vorkommen, der genaueste Treffer gewinnt.
// Kein Treffer → nichts eintragen. Die Zuordnung jeder Fassung prüft der jeweilige Antrags-Test am amtlichen Original.
'use strict';
function soloXfa(wurzel, weg) {
  const teile = weg.replace(/\\\./g, '\u0001').split('.').map((t) => { const m = /^(.+)\[(\d+)\]$/.exec(t), n = (m ? m[1] : t).replace(/\u0001/g, '.'); return { n: n, i: m ? +m[2] : 0 }; });
  const ziel = teile[teile.length - 1], namen = teile.slice(0, -1).map((t) => t.n), treffer = []; let tief = -1;
  const klar = (x) => { try { return decodeURIComponent(escape(x)); } catch (_) { return x; } }; // Namen liegen als rohe UTF-8-Bytes vor („ö“ als zwei Zeichen)
  (function lauf(k, eltern) {
    const kinder = (k.childNodes || []).filter((c) => c.nodeName !== '#text');
    if (klar(k.nodeName) === ziel.n && !kinder.length) {
      let j = 0; namen.forEach((n) => { if (j < eltern.length && eltern[j] === n) j++; });
      if (j === eltern.length) { if (j > tief) { tief = j; treffer.length = 0; } if (j === tief) treffer.push(k); }
    }
    const e = /^xfa:(datasets|data)$/.test(k.nodeName) ? [] : eltern.concat(klar(k.nodeName)); kinder.forEach((c) => lauf(c, e));
  })(wurzel, []);
  return (treffer.length > 1 ? treffer[ziel.i] : treffer[0]) || null;
}
const ALT = 'const r=parseXFAPath(t);let s=i.documentElement.searchNode(r,0);!s&&r.length>1&&(s=i.documentElement.searchNode([r.at(-1)],0));';
// Zweite Reparatur: Kennt die Schrift des Feldes einen Buchstaben nicht, lässt pdf.js das Bild des Textes weg und jedes Programm rät. Liegen Umrisse bei (soloPfad, src/schriftzug.js), diese nehmen
// ı, Ł und ł gelten in pdf.js als bekannt (PDFDocEncoding), haben in den Schriften der Vordrucke aber keine Breite: „Kaya-Yıldırım“ lief über den Feldrand → auch dann die Umrisse
const ALT2 = 'if(m&&i&h)return{needAppearances:!0};';
// datei: pdf.min.mjs (nur Kennzeichen, damit src/wohngeld-antrag.js solche Vordrucke nur mit der reparierten Fassung füllt) oder pdf.worker.min.mjs
function repariere(code, datei) {
  if (datei === 'pdf.min.mjs') return code + '\nexport const soloXfa=1;try{globalThis.pdfjsLib.soloXfa=1}catch(e){}\n'; // die App nimmt window.pdfjsLib, Tests das Modul
  if (datei !== 'pdf.worker.min.mjs') throw new Error('pdfjs-xfa: unbekannte Datei ' + datei);
  if (code.split(ALT).length !== 2) throw new Error('pdfjs-xfa: Stelle in pdf.js nicht gefunden (andere Fassung?)');
  if (code.split(ALT2).length !== 2) throw new Error('pdfjs-xfa: Stelle für fremde Buchstaben nicht gefunden (andere Fassung?)');
  return code.replace(ALT2, () => 'if((m||/[\\u0131\\u0141\\u0142]/.test(s))&&r?.soloPfad)return`/Tx BMC q ${g}0 g ${r.soloPfad} Q EMC`;' + ALT2).replace(ALT, () => 'let s=soloXfa(i.documentElement,t);') + '\n' + soloXfa.toString() + '\n';
}
module.exports = { repariere, soloXfa };
