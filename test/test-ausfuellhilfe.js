// Ausfüllhilfe (src/ausfuellhilfe-daten.js, src/ausfuellhilfe.js; Plan Punkt 9): Datenstruktur und Werte aus dem Check.
//  - 5 Anträge (Grundsicherungsgeld, Wohngeld, Kinderzuschlag, Pflegegrad, Grundsicherung im Alter), je Leistung Formular-Link (https, amtliche Seite) und Stand
//  - jede Frage: Nummer, Titel, Erklärung, mindestens eine Quelle; jede Quelle mit Titel, Herausgeber, Stand, https-Adresse, Abrufdatum
//  - alle Texte zweifach (Deutsch und Einfache Sprache), nicht leer; Einfache Sprache ohne Paragrafen
//  - keine mitgelieferten Vordrucke (keine Links auf Dateien im Paket), nur amtliche Hosts
//  - Werte aus dem Check (Name, Anschrift, Miete, Heizkosten, Lohn brutto) und PDF-Felder für Punkt 10
// Aufruf: node test/test-ausfuellhilfe.js
'use strict';
const path = require('path');
const D = require(path.join(__dirname, '..', 'src', 'ausfuellhilfe-daten.js'));
const A = require(path.join(__dirname, '..', 'src', 'ausfuellhilfe.js'));
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [ausfuellhilfe] ' + name, x === undefined ? '' : JSON.stringify(x).slice(0, 400)); } };

const AMTLICH = /^https:\/\/(www\.)?(arbeitsagentur\.de|jobcenter\.digital|kiz-digital\.de|stmb\.bayern\.de|bayernportal\.de|gesund\.bund\.de|gesetze-im-internet\.de|deutsche-rentenversicherung\.de)\//;
const AMTLICH_ROOT = /^https:\/\/(www\.)?(jobcenter\.digital|kiz-digital\.de)$/;
const text2 = (x) => Array.isArray(x) && x.length === 2 && x.every((s) => typeof s === 'string' && s.trim().length > 1);

ck('Fünf Anträge in fester Reihenfolge', JSON.stringify(D.REIHENFOLGE) === JSON.stringify(['ggeld', 'wohngeld', 'kiz', 'pflege', 'gsa']) && D.REIHENFOLGE.every((id) => D.ANTRAEGE[id]));
// Quellen
Object.entries(D.QUELLEN).forEach(([k, q]) => {
  ck('Quelle ' + k + ': Titel, Herausgeber, Stand, Abrufdatum', !!q.titel && !!q.von && !!q.stand && /^\d{4}-\d\d-\d\d$/.test(q.abruf), q);
  ck('Quelle ' + k + ': amtliche https-Adresse', AMTLICH.test(q.url), q.url);
});
const benutzt = new Set();
for (const id of D.REIHENFOLGE) {
  const a = D.ANTRAEGE[id];
  ck(id + ': Leistung passt zur ID', a.leistung === id);
  ck(id + ': Titel und Stelle zweisprachig', text2(a.titel) && text2(a.stelle));
  ck(id + ': Formular-Link amtlich mit Stand und Quelle', AMTLICH.test(a.formular.url) && !!a.formular.stand && !!D.QUELLEN[a.formular.q], a.formular);
  ck(id + ': keine mitgelieferten Vordrucke (kein Link auf Paketdateien)', !JSON.stringify(a).match(/"(\.\/|\/)?(formulare|content)\/[^"]*\.pdf"/));
  if (a.online) ck(id + ': Online-Antrag amtlich', (AMTLICH.test(a.online.url) || AMTLICH_ROOT.test(a.online.url)) && text2(a.online.text), a.online);
  Object.values(a.land || {}).forEach((l) => { if (l !== true) ck(id + ': Landesseite amtlich mit Stand', AMTLICH.test(l.url) && !!l.stand && !!D.QUELLEN[l.q], l); });
  ck(id + ': Vordrucke mit Stand und Quelle', Object.values(a.vordrucke).every((v) => v.name && v.stand && D.QUELLEN[v.q]));
  ck(id + ': ohne einheitlichen Vordruck steht ein Hinweis da', Object.keys(a.vordrucke).length > 0 || text2(a.keinVordruck));
  ck(id + ': Wohngeld-artige Länderunterschiede erklärt', !a.land || a.land.BY !== true || text2(a.landHinweis));
  ck(id + ': „Das zählt jetzt“ mit 2–4 Punkten, je mit Quelle', a.jetzt.length >= 2 && a.jetzt.length <= 4 && a.jetzt.every((j) => text2(j.t) && j.q.length && j.q.every((q) => D.QUELLEN[q])));
  a.jetzt.forEach((j) => j.q.forEach((q) => benutzt.add(q)));
  benutzt.add(a.formular.q);
  ck(id + ': mindestens 3 Abschnitte', a.abschnitte.length >= 3);
  const ids = new Set();
  for (const ab of a.abschnitte) {
    ck(id + '/' + ab.id + ': Abschnitt mit Titel, Nummernbereich, Fragen', text2(ab.titel) && !!ab.nr && ab.fragen.length > 0);
    ck(id + '/' + ab.id + ': Vordruck bekannt', ab.vordruck === '' || !!a.vordrucke[ab.vordruck], ab.vordruck);
    ck(id + '/' + ab.id + ': Bedingung bekannt', !ab.wenn || typeof A.BEDINGUNG[ab.wenn] === 'function');
    ck(id + '/' + ab.id + ': Abschnitts-ID eindeutig', !ids.has(ab.id)); ids.add(ab.id);
    for (const f of ab.fragen) {
      const wo = id + '/' + ab.id + '/' + f.id;
      ck(wo + ': Nummer, Titel, Erklärung', !!f.nr && text2(f.titel) && text2(f.was));
      ck(wo + ': Unterlage und Fehler zweisprachig (falls da)', (!f.unterlage || text2(f.unterlage)) && (!f.fehler || text2(f.fehler)));
      ck(wo + ': jede Frage hat eine bekannte Quelle', Array.isArray(f.q) && f.q.length > 0 && f.q.every((q) => D.QUELLEN[q]), f.q);
      f.q.forEach((q) => benutzt.add(q));
      ck(wo + ': Felder nur mit bekannten Werten', (f.felder || []).every((x) => A.WERTE[x.w] && (!x.pdf || /^[a-zA-Z][a-zA-Z0-9]+$/.test(x.pdf))), f.felder);
      ck(wo + ': keine Ja/Nein-Knöpfe als PDF-Feld (Punkt 10 prüft den Ja-Wert)', (f.felder || []).every((x) => !x.pdf || !/^rbtn|^rtbn|^chbx/.test(x.pdf)));
      [f.titel, f.was, f.unterlage, f.fehler].filter(Boolean).forEach((x) => ck(wo + ': Einfache Sprache ohne Paragrafen', !/§/.test(x[1]), x[1]));
    }
  }
}
ck('Jede Quelle wird benutzt', Object.keys(D.QUELLEN).every((k) => benutzt.has(k)), Object.keys(D.QUELLEN).filter((k) => !benutzt.has(k)));
ck('Seriöses Du: kein „Sie“ als Anrede in den Texten', !/\b(Ihr|Ihre|Ihren|Ihrem|Ihnen)\b/.test(JSON.stringify(D.ANTRAEGE)));
ck('UI-Texte zweisprachig', Object.values(A.UI).every(text2));
ck('Werte: Beschriftungen zweisprachig', Object.values(A.WERTE).every((w) => text2(w[0]) && typeof w[1] === 'function'));

// Werte aus dem Check
const P = { name: 'Maria Anna Muster', geb: '01.02.1980', strasse: 'Hauptstr. 1a', ort: '91054 Erlangen', tel: '09131 12345' };
const S = { adults: 2, kids: 2, young: 1, miete: 950.5, heizkosten: '120', warmwasser: true, ek1Art: 'lohn', ek1Brutto: '2.200,00', ek2Art: 'lohn', ek2Brutto: 900, autoWert: 3000, bundesland: 'BY' };
const w = A.werte(S, P);
ck('Werte: Name geteilt', w.vorname === 'Maria Anna' && w.nachname === 'Muster' && w.famname === 'Muster, Maria Anna', w);
ck('Werte: Anschrift geteilt und als Zeile', w.strasse === 'Hauptstr.' && w.hausnr === '1a' && w.plz === '91054' && w.ort === 'Erlangen' && w.anschrift === 'Hauptstr. 1a, 91054 Erlangen', w);
ck('Werte: Personen = Erwachsene + Kinder + junge Erwachsene', w.personen === '5', w.personen);
ck('Werte: Miete und Heizkosten in Euro mit Komma', w.miete === '950,50' && w.heizkosten === '120,00', w);
ck('Werte: Lohn brutto beider Personen', w.lohn1 === '2.200,00' && w.lohn2 === '900,00', w);
ck('Werte: Warmwasser dezentral, Auto', /dezentral/.test(w.warmwasser) && w.auto === '3.000,00');
ck('Werte: Entbindungstermin fragt der Check nicht ab (leer)', !('entbindung' in w));
const w0 = A.werte({}, {});
ck('Werte: ohne Angaben nichts erfunden', Object.keys(w0).length === 0, w0);
ck('Werte: Heizkosten nicht größer als Miete', !A.werte({ miete: 100, heizkosten: 200 }, {}).heizkosten);
ck('Werte: Lohn aus Einkommensliste nur mit eigenem Netto (sicher brutto)', A.werte({ einkommen: [{ art: 'lohn', b: 2000, n: 1500 }] }, {}).lohn1 === '2.000,00' && !A.werte({ einkommen: [{ art: 'lohn', b: 1500 }] }, {}).lohn1);
ck('Werte: Rente ist kein Lohn', !A.werte({ ek1Art: 'rente', ek1Brutto: 900 }, {}).lohn1);
ck('Werte: Partner-Lohn nur bei zwei Erwachsenen', !A.werte({ adults: 1, ek2Art: 'lohn', ek2Brutto: 900 }, {}).lohn2);

// plan(): Abschnitte nach Angaben, Landesformular
const pg = A.plan('ggeld', { adults: 1, kids: 0, miete: 0, wohnart: 'miete' }, P);
ck('Plan Grundsicherungsgeld: ohne Miete keine Anlage KDU, ohne weitere Personen keine KI/WEP', !pg.abschnitte.some((x) => x.ab.id === 'kdu' || x.ab.id === 'kinder'));
const pg2 = A.plan('ggeld', S, P);
ck('Plan Grundsicherungsgeld: mit Miete und Kindern KDU und KI/WEP', pg2.abschnitte.some((x) => x.ab.id === 'kdu') && pg2.abschnitte.some((x) => x.ab.id === 'kinder'));
ck('Plan: ohne Check alle Abschnitte', A.plan('ggeld', {}, {}).abschnitte.length === D.ANTRAEGE.ggeld.abschnitte.length);
const kduMiete = pg2.abschnitte.find((x) => x.ab.id === 'kdu').fragen.find((x) => x.f.id === 'miete');
ck('Plan: Werte an der Frage (KDU Miete und Heizkosten)', kduMiete.werte.map((x) => x.w + '=' + x.wert).join(' ') === 'miete=950,50 heizkosten=120,00', kduMiete.werte);
ck('Plan Wohngeld Bayern: Landesformular passt', A.plan('wohngeld', S, P).landPasst === true);
ck('Plan Wohngeld anderes Land: Hinweis auf eigenen Vordruck', A.plan('wohngeld', Object.assign({}, S, { bundesland: 'NW' }), P).landPasst === false);
ck('Plan Grundsicherung im Alter Bayern: BayernPortal, sonst Rentenversicherung', /bayernportal/.test(A.plan('gsa', S, P).formular.url) && /deutsche-rentenversicherung/.test(A.plan('gsa', { bundesland: 'HE' }, P).formular.url));
ck('Plan: unbekannter Antrag → null', A.plan('quatsch', S, P) === null);
ck('Zuordnung Leistung/Formular → Antrag', A.fuer('wg') === 'wohngeld' && A.fuer('ggeld') === 'ggeld' && A.fuer('kiz') === 'kiz' && A.fuer('pflege') === 'pflege' && A.fuer('gsa') === 'gsa' && A.fuer('kindergeld') === null);

// Punkt 10: PDF-Felder (Feld ↔ Wert)
const pdf = A.pdfFelder('ggeld', S, P);
const ha = (feld) => (pdf.find((x) => x.vordruck === 'HA' && x.feld === feld) || {}).wert;
ck('PDF-Felder HA: Name, Geburtsdatum, Anschrift, Telefon', ha('txtfPersonVorname') === 'Maria Anna' && ha('txtfPersonNachname') === 'Muster' && ha('datePersonGebDatum') === '01.02.1980' && ha('txtfPersonStr') === 'Hauptstr.' && ha('txtfPersonHausNr') === '1a' && ha('txtfPersonPlz') === '91054' && ha('txtfPersonOrt') === 'Erlangen' && ha('txtfPersonTel') === '09131 12345', pdf);
ck('PDF-Felder KDU: Personen und Heizkosten', pdf.some((x) => x.vordruck === 'KDU' && x.feld === 'numfUnterkunftAnzahlPersonen' && x.wert === '5') && pdf.some((x) => x.vordruck === 'KDU' && x.feld === 'numfBedarfHeizkosten' && x.wert === '120,00'));
ck('PDF-Felder: je Vordruck kein Feld doppelt', pdf.every((x, i) => pdf.findIndex((y) => y.vordruck === x.vordruck && y.feld === x.feld) === i));
ck('PDF-Felder: ohne Werte leer', A.pdfFelder('ggeld', {}, {}).length === 0);

console.log(fails ? fails + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (ausfuellhilfe)' : 'Ausfüllhilfe: alle ' + n + ' Prüfungen bestanden');
process.exit(fails ? 1 : 0);
