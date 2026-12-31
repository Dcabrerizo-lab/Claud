// Schalter GERICHT in src/antragsweg-app.js: Beratungshilfe und Prozess- oder Verfahrenskostenhilfe gehen mit einem Wort weg (Anwaltsprüfung steht aus, Auftrag David 27.12.2026). Marke [gericht-schalter]
// Aufruf: node test/test-gericht-schalter.js – prüft beide Stellungen am gebauten Code von SoLo Start, ohne Browser.
'use strict';
const B = require('../scripts/build.js'), code = B.render({ umfang: 'start' }).antragswegCode;
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [gericht-schalter] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 400))); } };
const stellen = (an) => { const c = code.replace(/var GERICHT = (true|false);/, 'var GERICHT = ' + an + ';'); return new Function(c + '; return AntragswegApp;')(); };
ck('genau ein Schalter im Code', (code.match(/var GERICHT = (true|false);/g) || []).length === 1);
const GER = ['beratungshilfe', 'pkh'], an = stellen(true), aus = stellen(false), adr = (M) => Object.values(M.abrufListe()).filter((u) => /justiz/.test(u));
ck('an: beide in der Auswahl, mit Fragen und Adressen', GER.every((id) => an.auswahl().includes(id) && an.ANTRAEGE[id].tabelle().fragen) && an.DATEIEN['BH-BY'] && an.DATEIEN.PKH && adr(an).length === 2, [an.auswahl(), adr(an)]);
ck('an: Beratungshilfe nur mit der Datei für Bayern', an.DATEIEN['BH-BY'].slice(1).every((x) => x.land && x.land.join() === 'BY')); ck('an: keine Leistung im Check', GER.every((id) => !an.alle().includes(id)));
ck('aus: nichts davon ist mehr da', GER.every((id) => !aus.auswahl().includes(id) && !aus.alle().includes(id)) && !aus.DATEIEN['BH-BY'] && !aus.DATEIEN.PKH && !adr(aus).length, [aus.auswahl(), adr(aus)]);
ck('aus: alle anderen Anträge unverändert', JSON.stringify(an.auswahl().filter((id) => !GER.includes(id))) === JSON.stringify(aus.auswahl()) && aus.auswahl().length > 15);
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (gericht-schalter)' : 'Schalter Beratungs- und Prozesskostenhilfe: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
