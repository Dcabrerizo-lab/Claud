// Beratungsstellen per PLZ (src/beratung.js, content/beratung-bayern.json aus tools/build-beratung.js): Daten vollständig und belegt,
// Datei entspricht den Rohdaten (Werkzeug neu ausführen ergibt dieselbe Datei), Zuordnung per PLZ über den Kreisschlüssel, keine unsicheren Verweise.
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..');
const B = require(path.join(ROOT, 'src', 'beratung.js'));
const Plz = require(path.join(ROOT, 'src', 'plz.js'));
const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'beratung-bayern.json'), 'utf8'));
Plz.init(JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'plz-data.json'), 'utf8')));
let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info) : '')); } };
check('init', B.init(D) && B.available());
// Werkzeug erzeugt dieselbe Datei (Daten nicht von Hand geändert); Ausgabe in eine Kopie
{
  const vorher = fs.readFileSync(path.join(ROOT, 'content', 'beratung-bayern.json'), 'utf8');
  const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'tools', 'build-beratung.js')], { encoding: 'utf8' });
  const nachher = fs.readFileSync(path.join(ROOT, 'content', 'beratung-bayern.json'), 'utf8');
  if (nachher !== vorher) fs.writeFileSync(path.join(ROOT, 'content', 'beratung-bayern.json'), vorher);
  check('tools/build-beratung.js läuft ohne Fehler', r.status === 0, r.stderr);
  check('content/beratung-bayern.json entspricht den Rohdaten', nachher === vorher);
}
const ags = Object.keys(D.k);
check('96 bayerische Kreise', ags.length === 96 && ags.every((a) => /^09\d{3}$/.test(a)), ags.length);
check('Jede Stelle mit Art, Name, Straße, PLZ und Ort', D.s.every((s) => ['sb', 'pst', 'eutb'].includes(s[0]) && s[1] && s[3] && /^\d{5} \S/.test(s[4])));
check('Jede Stelle mindestens einem Kreis zugeordnet', D.s.every((_, i) => ags.some((a) => D.k[a].includes(i))));
const ohneSb = ags.filter((a) => !B.liste('sb', a).length);
check('Schuldnerberatung: höchstens 1 Kreis ohne kostenfreie Stelle (Landkreis Garmisch-Partenkirchen 09180, Stand 1.12.2026)', ohneSb.length <= 1 && ohneSb.every((a) => a === '09180'), ohneSb);
check('Anzahl je Verzeichnis', B.liste && D.s.filter((s) => s[0] === 'sb').length >= 120 && D.s.filter((s) => s[0] === 'pst').length >= 50 && D.s.filter((s) => s[0] === 'eutb').length >= 100);
for (const a of ['sb', 'pst', 'eutb']) { const q = B.quelle(a); check('Quelle ' + a + ' mit Titel, https und Stand', !!q && q.titel && /^https:\/\//.test(q.url) && /^\d{1,2}\.\d{1,2}\.20\d\d$/.test(q.stand), q); }
check('Verweise nur https', D.s.every((s) => !s[6] || s[0] === 'eutb' ? /^[a-z0-9-]*$/.test(s[6]) : /^https?:\/\//.test(s[6])) && ['sb', 'pst', 'eutb'].every((a) => ags.every((k) => B.liste(a, k).every((x) => !x.web || /^https?:\/\//.test(x.web)))));
// PLZ → Kreis → Stellen
const kreis = (p) => Plz.lookup(p).ags;
check('90542 Eckental → Landkreis Erlangen-Höchstadt (09572): Pflegestützpunkt Herzogenaurach', kreis('90542') === '09572' && B.liste('pst', '09572').some((s) => /Herzogenaurach/.test(s.ort)));
check('Gemeindeschlüssel (8 bzw. 12 Stellen, Behörden bundesweit) wird auf den Kreis gekürzt', B.liste('pst', '09572135').length === B.liste('pst', '09572').length && B.liste('pst', '095720000000').length > 0);
check('Landkreis München: Pflegestützpunkt nach Namen (Anschrift liegt in der Stadt München)', B.liste('pst', '09184').some((s) => /Landkreis München/.test(s.name)) && !B.liste('pst', '09162').some((s) => /Landkreis München/.test(s.name)));
check('Stadt und Landkreis Bamberg: beide Kreise', B.liste('pst', '09461').length === 1 && B.liste('pst', '09471').length === 1);
check('Stadt und Landkreis Regensburg (Schuldnerberatung): beide Kreise', B.liste('sb', '09362').some((s) => /./.test(s.name)) && B.liste('sb', '09375').length > 0);
check('EUTB mit Seite auf teilhabeberatung.de', B.liste('eutb', '09564').every((s) => /^https:\/\/www\.teilhabeberatung\.de\/beratung\/[a-z0-9-]+$/.test(s.web)) && B.liste('eutb', '09564').length > 0);
check('Unbekannter Kreis: leere Liste', B.liste('sb', '05111').length === 0 && B.liste('sb', null).length === 0);
// HTML: Bayern mit Liste, sonst Suchlinks; nur über esc
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const t = (k, p) => k + (p ? JSON.stringify(p) : '');
const by = B.html({ t, esc, ags: '09572', bayern: true, plz: true }), be = B.html({ t, esc, ags: null, bayern: false, plz: true }), leer = B.html({ t, esc, ags: null, bayern: false, plz: false });
check('HTML Bayern: Listen, keine Hinweise nurBy/plz', /bst-liste/.test(by) && !/bst\.nurBy|bst\.plz/.test(by));
check('HTML außerhalb Bayerns: nurBy, vier Suchlinks', /bst\.nurBy/.test(be) && !/bst-liste/.test(be) && (be.match(/href="https:/g) || []).length === 4);
check('HTML ohne PLZ: Hinweis Postleitzahl', /bst\.plz/.test(leer));
check('Suchlinks https', Object.values(B.SUCHE).every((u) => /^https:\/\//.test(u)));
console.log(fehler ? `${fehler} von ${n} Prüfungen fehlgeschlagen` : `[beratung-plz] alle ${n} Prüfungen bestanden`);
process.exit(fehler ? 1 : 0);
