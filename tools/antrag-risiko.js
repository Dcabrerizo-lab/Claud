'use strict';
// Risikosätze des Antragswegs für die Vier-Augen-Prüfung der Übersetzungen (docs/ANTRAGSFRAGEN.md, Abschnitt „Sprachen“).
//   node tools/antrag-risiko.js                       Zahl der Sätze je Art
//   node tools/antrag-risiko.js --blind ps            nur Kennung und Übersetzung, ohne Deutsch (zum Rückübersetzen)
//   node tools/antrag-risiko.js --vergleich ps        Kennung, Arten, Deutsch und Übersetzung
//   weitere Angaben: --teil 1/8 (Abschnitt), --art frist,verneinung (nur diese Arten)
// Kennung = Prüfsumme des deutschen Textes: bleibt gleich, solange der deutsche Satz gleich bleibt.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { alle, ROOT } = require('./antrag-texte.js');
const W = '(?<![A-Za-zÄÖÜäöüß])', E = '(?![A-Za-zÄÖÜäöüß])', w = (s, f) => new RegExp(W + '(?:' + s + ')' + E, f === undefined ? 'i' : f);
// Fragen („Hast du kein …?“) sind selten gefährlich; sie zählen nur bei Betrag, Frist, Aufenthalt, Ort
const ARTEN = [
  ['frist', w('Frist|spätestens|rechtzeitig|rückwirkend|läuft bald ab|abläuft|abgelaufen|vorher anmelden|\\d+ Wochen|\\d+ Monate[n]? (vor|nach)|bis zum|bis zu \\d+|bis zu drei|sofort ab\\w*|Tage[n]? vor|Lebensmonat\\w*|zählt (dieser|schon|der) \\w+|frühestens|endet|beenden|Geburtstag'), true],
  ['muss', w('muss|musst|müssen|müsst|müsste|soll|sollen|nötig|Pflicht|verpflichtet'), false],
  ['moeglich', w('möglicherweise|möglich|unmöglich|vielleicht|wahrscheinlich|voraussichtlich|in der Regel|meist|oft|dürfen|darf|darfst|kann|kannst|können|könnt'), false],
  ['verneinung', w('nicht|kein|keine|keinen|keiner|keinem|nie|niemand|nichts|ohne|weder|außer|statt'), false],
  ['folge', w('abgelehnt|Ablehnung|verhindern|ausgeschlossen|Anspruch|verzicht\\w*|Widerspruch|gelöscht|löscht|Sanktion|Verpflichtungserklärung|entscheidet|wegfällt|kürzen|Sperr\\w*|informieren|zählt|zählen|gilt|gelten|nur'), false],
  ['betrag', /\d[\d.]*(,\d+)? ?(Euro|€|Prozent)|\d+ (Stunden|Zeitstunden)/, true],
  ['handlung', w('unterschreib\\w*|Unterschrift|ankreuzen|kreuze|angekreuzt|beilegen|lege|nicht abgeben|selbst eintragen|leer lassen|bleib\\w* leer'), false],
  ['aufenthalt', /Aufenthalt(?!e\b)|Ausländerbehörde|Duldung|Asyl|Abschiebung|Einreise|eingereist|Staatsangehörigkeit eines|Fiktions/, true],
  ['geheim', w('geheim\\w*|Gewalt|verraten|Entführung|erfahren'), true]
];
function kennung(s) { return crypto.createHash('sha1').update(s).digest('hex').slice(0, 6); }
function arten(s) {
  const frage = /\?$/.test(s) && !/[.:] /.test(s);
  if (s.replace(/\{\w+\}/g, '').split(' ').length < 4) return [];
  return ARTEN.filter(([, re, auchFrage]) => (auchFrage || !frage) && re.test(s)).map((a) => a[0]);
}
function risiko(nur) {
  return [...alle().keys()].map((de) => ({ id: kennung(de), de, arten: arten(de) }))
    .filter((x) => x.arten.length && (!nur || x.arten.some((a) => nur.includes(a))));
}
module.exports = { risiko, arten, kennung, ARTEN: ARTEN.map((a) => a[0]) };
if (require.main === module) {
  const a = process.argv.slice(2), wert = (n) => { const i = a.indexOf(n); return i < 0 ? null : a[i + 1]; };
  let l = risiko(wert('--art') && wert('--art').split(','));
  const teil = wert('--teil'); if (teil) { const [t, n] = teil.split('/').map(Number), g = Math.ceil(l.length / n); l = l.slice((t - 1) * g, t * g); }
  const sprache = wert('--blind') || wert('--vergleich');
  if (!sprache) {
    ARTEN.forEach(([n]) => console.log(n.padEnd(12) + l.filter((x) => x.arten.includes(n)).length)); console.log('Sätze gesamt ' + l.length);
  } else {
    if (!/^[a-zA-Z-]+$/.test(sprache)) throw new Error('Sprache: ' + sprache);
    const o = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/lang/antragsweg', sprache + '.json'), 'utf8'));
    l.forEach((x) => { if (wert('--blind')) console.log(x.id + ' ' + (o[x.de] || '(fehlt)')); else console.log(x.id + ' [' + x.arten.join(' ') + ']\n  DE ' + x.de + '\n  ' + sprache + ' ' + (o[x.de] || '(fehlt)')); });
  }
}
