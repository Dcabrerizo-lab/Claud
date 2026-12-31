// Vordruck-Wächter (tools/vordruck-waechter.js), ohne Netz, Marke [vordruck]: jede Fassung hat eine Adresse und eine Feldliste, jede Adresse eine amtliche Seite
// oder einen Grund; Vergleich der Felder; Bewertung (gleich, neue Fassung, tot, nicht prüfbar, anderer Link); Bericht.
'use strict';
const fs = require('fs'), path = require('path'), V = require('../tools/vordruck-waechter.js');
let n = 0, fails = 0; const ck = (t, c, x) => { n++; if (!c) { fails++; console.log('FAIL [vordruck] ' + t, x === undefined ? '' : JSON.stringify(x)); } };
const typen = (u) => u.befunde.map((b) => b.typ).join();

const L = V.liste(), stand = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'docs', 'vordruck-stand.json'), 'utf8'));
ck('jede Fassung hat Adresse und Feldliste, jede Adresse eine Seite oder einen Grund', V.luecken(L, stand).length === 0, V.luecken(L, stand));
ck('alle Rechenteile mit Vordrucken gefunden', new Set(L.fassungen.map((x) => x.datei)).size >= 11 && L.vordrucke.length >= 53, L.vordrucke.length);
// Die Lückenprüfung selbst: ohne Adresse, ohne Feldliste, unbekannte Kennung, neuer Vordruck ohne Seite
const kopie = (f) => { const k = { vordrucke: L.vordrucke.map((v) => Object.assign({}, v)), fassungen: L.fassungen.slice(), seiten: JSON.parse(JSON.stringify(L.seiten)) }; f(k); return V.luecken(k, stand).join('\n'); };
ck('Fassung ohne Adresse fällt auf', /ohne Adresse: NEU-1/.test(kopie((k) => k.fassungen.push({ id: 'NEU-1', datei: 'x' }))) && /Feldliste fehlt.*NEU-1/.test(kopie((k) => k.fassungen.push({ id: 'NEU-1', datei: 'x' }))));
ck('Vordruck ohne Seite und unbekannte Kennung fallen auf', /amtliche Seite oder Grund.*KG1/.test(kopie((k) => { k.vordrucke.find((v) => v.id === 'KG1').seite = ''; })) && /unbekannte Kennung.*XX/.test(kopie((k) => { k.seiten.zuordnung.XX = 'bafoeg'; })));
// Die Anzahl der Felder passt zum Fingerabdruck, den die App prüft
L.fassungen.filter((x) => !x.bogen).forEach((x) => ck('Feldliste ' + x.id + ' passt zur Fassung', x.f.pruef.some((p) => p[0] === stand.felder[x.id].length), stand.felder[x.id].length));

const A = [['name', 'T', '', 1, 10, 700], ['ja', 'K', '1', 1, 50, 600], ['alt', 'T', '', 2, 10, 500], ['weg', 'T', '', 2, 10, 300]];
const B = [['name', 'T', '', 1, 10, 690], ['ja', 'K', '1', 1, 50, 600], ['anders', 'T', '', 2, 11, 501], ['mehr', 'T', '', 3, 10, 100]], d = V.vergleich(A, B);
ck('neu, weg, umbenannt', d.neu.map((x) => x[0]).join() === 'mehr' && d.weg.map((x) => x[0]).join() === 'weg' && d.umbenannt.length === 1 && d.umbenannt[0][0][0] === 'alt' && d.umbenannt[0][1][0] === 'anders', d);
ck('doppelte Feldnamen werden gezählt', V.vergleich([A[0], A[0]], [A[0]]).weg.length === 1 && V.vergleich(A, A).weg.length + V.vergleich(A, A).neu.length === 0);

ck('gleiche Datei trotz www, Zeitstempel und Umlaut-Schreibweise', V.gleicheDatei('https://www.a.de/x/antrag%C3%BC.pdf?ts=1', 'https://a.de/x/antragü.pdf') && V.gleicheDatei('https://h.de/Leichte-Sprache/content/download/75/file/A.pdf', 'https://www.h.de/content/download/75/file/A.pdf'));
ck('andere Nummer oder anderer Name ist eine andere Datei', !V.gleicheDatei('https://a.de/download/15/Antrag.pdf', 'https://a.de/download/20/Antrag.pdf') && !V.gleicheDatei('https://a.de/f/UVG%20(12.2025).pdf', 'https://a.de/f/UVG%20(09.2026).pdf'));
const html = '<a class="x" href="/f/antrag-2027.pdf?ts=3&amp;v=1"><span>Antrag</span> 2027</a> <a href=\'/f/flyer.pdf\'>Flyer</a> <a href="/seite/antrag">Antrag online</a> <a href="mailto:a@b.de">Mail</a>', li = V.links(html, 'https://amt.de/seite');
ck('Links lesen und passende Dateien wählen', li.length === 3 && li[0].url === 'https://amt.de/f/antrag-2027.pdf?ts=3&v=1' && V.passendeLinks(li, 'antrag').length === 1, li);

ck('Link als eigener Baustein der Seite (muse-link)', V.links('<muse-link-list><muse-link href="/api/media/251001.pdf?collection=document" title="x"><b></b> Wohngeldantrag</muse-link></muse-link-list>', 'https://amt.de/').map((x) => x.url + x.text).join() === 'https://amt.de/api/media/251001.pdf?collection=documentWohngeldantrag');
const pdf = Buffer.from('%PDF-1.7'), ok = { status: 200, typ: 'application/pdf', bytes: pdf };
ck('Abruf: gut, tot, nicht prüfbar', V.lage(ok, 'pdf') === null && V.lage({ status: 404 }, 'pdf').tot && V.lage({ status: 403 }, 'pdf').nicht && V.lage({ status: 503 }, 'pdf').nicht && V.lage({ fehler: 'Zeitlimit' }, 'pdf').nicht && V.lage({ fehler: 'ENOTFOUND' }, 'pdf').tot);
ck('zweiter Versuch auch bei „Rechnername nicht gefunden“, nicht bei klaren Antworten', ['ENOTFOUND', 'Zeitlimit', 'ECONNRESET'].every((f) => V.nochmal({ fehler: f })) && V.nochmal({ status: 503 }) && ![200, 403, 404, 410].some((x) => V.nochmal({ status: x })));
ck('Webseite statt PDF: tot, Sperrseite: nicht prüfbar', V.lage({ status: 200, typ: 'text/html', bytes: Buffer.from('<h1>Neu</h1>') }, 'pdf').tot && V.lage({ status: 200, typ: 'text/html', bytes: Buffer.from('Access Denied') }, 'pdf').nicht);

const v = { id: 'T1', antrag: 'Test', name: 'Antrag', datei: 'src/x.js', url: 'https://amt.de/f/antrag-2026.pdf', seite: 'https://amt.de/seite', wort: 'antrag', ohneSeite: '', fassungen: [{ id: 'F1', f: { stand: '2026' } }] };
const S = { vordrucke: { T1: { fassung: 'F1', text: ['a', 'b'], links: ['/f/antrag-2026.pdf'] } }, felder: { F1: A } }, eigen = { url: 'https://www.amt.de/f/antrag-2026.pdf?ts=9', text: 'Antrag' };
const gut = { pdf: { fassung: 'F1', felder: A, text: ['a', 'b'] }, links: [eigen] }, urteil = (e, s) => V.bewerte(v, Object.assign({}, gut, e), s || S);
ck('unverändert: kein Befund', typen(urteil({})) === '' && urteil({}).nicht.length === 0);
ck('neue Fassung mit Unterschied der Felder', (() => { const u = urteil({ pdf: { fassung: '', felder: B, text: ['a'] } }); return typen(u) === 'neu' && u.befunde[0].diff.umbenannt.length === 1; })());
ck('gleiche Felder, anderer Text: Seite genannt', /Seite 2$/.test((urteil({ pdf: { fassung: 'F1', felder: A, text: ['a', 'c'] } }).befunde[0] || {}).text));
ck('Datei tot, Datei gesperrt', typen(urteil({ pdf: null, datei: { tot: 'HTTP 404' } })) === 'tot' && typen(urteil({ pdf: null, datei: { nicht: 'HTTP 403' } })) === '' && urteil({ pdf: null, datei: { nicht: 'HTTP 403' } }).nicht.length === 1);
ck('Seite verlinkt eine andere Datei', typen(urteil({ links: li, dort: [{ url: li[0].url, pdf: { fassung: '', felder: B } }] })) === 'link');
ck('neue Datei neben unserer', typen(urteil({ links: [eigen].concat(li) })) === 'dazu' && typen(urteil({ links: [eigen, li[1]] })) === '');
ck('ohne Vergleichsstand kein falscher Befund', typen(V.bewerte(v, gut, {})) === '' && V.bewerte(v, gut, {}).hinweise.length === 1);
const LT = { vordrucke: [v], fassungen: v.fassungen, seiten: { nurOnline: { Rundfunk: 'nur online' } } };
const t = V.bericht(LT, [urteil({ links: li, dort: [{ url: li[0].url, pdf: { fassung: '', felder: B } }] })], '01.01.2027');
ck('Bericht nennt Antrag, Unterschied und was zu tun ist', /Test: Antrag/.test(t) && /Umbenannt \(1\)/.test(t) && /Neue Felder \(1\)/.test(t) && /Zu tun:/.test(t) && /antrag-2027\.pdf/.test(t) && /Rundfunk/.test(t), t);
ck('fremder Text im Bericht ist entschärft', !/@amt|<img/.test(V.bericht(LT, [urteil({ links: [{ url: 'https://amt.de/f/antrag-3.pdf', text: '@amt <img src=x>' }] })], 'x')));
const neu = V.neuerStand(LT, { T1: Object.assign({}, gut, { pdf: { fassung: '', felder: B, text: ['z'] } }) }, S, '2027-01-01');
ck('unbekannte Fassung überschreibt den Vergleichsstand nicht', neu.vordrucke.T1.text.join() === 'a,b' && neu.felder.F1 === A && JSON.parse(V.standText(neu)).vordrucke.T1.fassung === 'F1');
console.log(fails ? fails + ' von ' + n + ' FEHLGESCHLAGEN' : 'Alle ' + n + ' Tests bestanden'); process.exit(fails ? 1 : 0);
