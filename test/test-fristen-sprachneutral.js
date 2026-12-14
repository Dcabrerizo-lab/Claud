// Fristen sprachneutral speichern (Zweitprüfung 13.12.2026): Texte, die die App selbst erzeugt (z. B. Kostensenkung), stehen in
// lotse.fristliste als Textschlüssel (tk, nk) statt als Text in der App-Sprache. Sonst sähe eine Beratungsstelle nach der Weitergabe
// (src/weitergabe.js, Feld lotse.fristliste) den Titel z. B. auf Arabisch. Prüft: Anlegen in 'ar', Anzeige in 'de', Umstellung alter
// arabischer/türkischer Einträge, fremde Schlüssel verworfen, Dublettenschutz, Weitergabe-Prüfung lässt die neuen Felder durch.
'use strict';
const fs = require('fs'), path = require('path');
const F = require('../src/fristen.js');
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL', name, x === undefined ? '' : JSON.stringify(x)); } };

const L = path.join(__dirname, '..', 'src', 'lang');
const lies = (f) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {});
const woerter = (l) => Object.assign({}, lies(path.join(L, l + '.json')), lies(path.join(L, 'fristen', l + '.json')));
const W = { de: woerter('de'), ar: woerter('ar'), tr: woerter('tr') };
let sprache = 'ar';
const t = (k, p) => { let s = W[sprache][k]; if (typeof s !== 'string') return k; Object.keys(p || {}).forEach((x) => { s = s.split('{' + x + '}').join(p[x]); }); return s; };

// Oberfläche ohne Seite: nur die Schnittstelle (render findet keine Liste und tut nichts)
global.document = { getElementById: () => null, querySelectorAll: () => [], querySelector: () => null };
let mem = null;
F.speicherOrt({ laden: (cb) => cb(mem), schreiben: (text, cb) => { mem = text; cb(null); } });
F.init({ t, datum: (d) => d.toISOString().slice(0, 10), lang: () => sprache });

const ARABISCH = /[؀-ۿ]/;
// 1. Kostensenkung in 'ar' angelegt: genau das Objekt, das erweiterungen/kostensenkung.js übergibt
{
  const quelle = fs.readFileSync(path.join(__dirname, '..', 'erweiterungen', 'kostensenkung.js'), 'utf8');
  ck('[fristen-sn] kostensenkung.js übergibt tk/nk, keinen übersetzten Titel', /FO\.hinzu\(\{[^}]*tk: a\.titel[^}]*nk: 'el\.ks\.tun\.belege\.t'/.test(quelle) && !/FO\.hinzu\(\{[^}]*titel: t\(/.test(quelle));
  sprache = 'ar';
  const r = F.hinzu({ art: 'kostensenkung', datum: '2027-05-31', tk: 'el.ks.titel', stelle: 'jc', quelle: 'brief', nk: 'el.ks.tun.belege.t' });
  ck('[fristen-sn] Kostensenkung in ar angelegt', r === 'neu', r);
  const g = JSON.parse(mem).e[0];
  ck('[fristen-sn] gespeicherter Eintrag ohne arabischen Text', !ARABISCH.test(mem) && g.tk === 'el.ks.titel' && g.nk === 'el.ks.tun.belege.t' && g.titel === '' && !g.notiz, g);
  ck('[fristen-sn] Anzeige in ar arabisch', F.titelVon(g) === W.ar['el.ks.titel'] && F.notizVon(g) === W.ar['el.ks.tun.belege.t']);
  sprache = 'de';
  ck('[fristen-sn] Anzeige in de deutsch', F.titelVon(g) === 'Aufforderung, die Wohnkosten zu senken' && F.notizVon(g) === W.de['el.ks.tun.belege.t'], F.titelVon(g));
  ck('[fristen-sn] offeneTexte in de deutsch', F.offeneTexte(mem).some((x) => /^Aufforderung, die Wohnkosten zu senken: /.test(x.text)), F.offeneTexte(mem));
  sprache = 'tr';
  ck('[fristen-sn] Dublettenschutz auch in anderer Sprache', F.hinzu({ art: 'kostensenkung', datum: '2027-05-31', tk: 'el.ks.titel', stelle: 'jc', quelle: 'brief', nk: 'el.ks.tun.belege.t' }) === 'da');
  ck('[fristen-sn] Dublettenschutz für frühere Einträge mit Text', F.hinzu({ art: 'kostensenkung', datum: '2027-05-31', titel: W.tr['el.ks.titel'], stelle: 'jc', quelle: 'brief' }) === 'da');
  sprache = 'de';
}
// 2. Umstellung alter Einträge (bis 13.12.2026 als Text in der App-Sprache gespeichert)
{
  const alt = { v: 1, e: [
    { id: 'a1', art: 'frist', titel: W.ar['el.ks.titel'], notiz: W.ar['el.ks.tun.belege.t'], stelle: 'jc', basis: { fest: '2027-05-31' }, quelle: 'brief', schluessel: 'kostensenkung-2027-05-31', neu: 2 },
    { id: 'a2', art: 'frist', titel: W.tr['el.ks.titelHeiz'], notiz: W.tr['el.ks.tun.belege.t'], stelle: 'sa', basis: { fest: '2027-06-30' }, quelle: 'brief', schluessel: 'kostensenkung-2027-06-30', neu: 1 },
    { id: 'a3', art: 'frist', titel: 'Eigener Text bleibt', notiz: 'Meine Notiz', basis: { fest: '2027-07-01' }, quelle: 'brief', neu: 0 },
    { id: 'a4', art: 'eigen', titel: W.de['el.ks.titel'], basis: { fest: '2027-07-02' }, quelle: 'hand', neu: -1 }
  ] };
  const m = F.normiere(JSON.stringify(alt), '2026-12-13').e, id = (k) => m.filter((e) => e.id === k)[0];
  ck('[fristen-sn] Umstellung: arabischer Titel und Notiz → Schlüssel, Text geleert', id('a1').tk === 'el.ks.titel' && id('a1').nk === 'el.ks.tun.belege.t' && id('a1').titel === '' && !('notiz' in id('a1')), id('a1'));
  ck('[fristen-sn] Umstellung: türkischer Heizkosten-Titel → Schlüssel', id('a2').tk === 'el.ks.titelHeiz' && id('a2').nk === 'el.ks.tun.belege.t' && !ARABISCH.test(JSON.stringify(m)), id('a2'));
  ck('[fristen-sn] Umstellung: Anzeige danach deutsch', F.titelVon(id('a2')) === 'Aufforderung, die Heizkosten zu senken', F.titelVon(id('a2')));
  ck('[fristen-sn] Umstellung: fremder Text bleibt unverändert', id('a3').titel === 'Eigener Text bleibt' && id('a3').notiz === 'Meine Notiz' && !id('a3').tk && !id('a3').nk, id('a3'));
  ck('[fristen-sn] Umstellung: eigene Frist des Nutzers bleibt Text', id('a4').titel === W.de['el.ks.titel'] && !id('a4').tk, id('a4'));
  // Alle 13 Sprachen (und Sie-Form, Einfache Sprache) der erlaubten Schlüssel werden erkannt
  const texte = {};
  (function walk(d) { fs.readdirSync(d).forEach((f) => { const q = path.join(d, f); if (fs.statSync(q).isDirectory()) walk(q); else if (f.endsWith('.json')) { let j; try { j = JSON.parse(fs.readFileSync(q, 'utf8')); } catch (e) { return; } F.TK_ERLAUBT.concat(F.NK_ERLAUBT).forEach((k) => { if (typeof j[k] === 'string') (texte[k] = texte[k] || new Set()).add(j[k]); }); } }); })(L);
  const fehlt = [];
  F.TK_ERLAUBT.forEach((k) => (texte[k] || []).forEach((s) => { const e = F.eintragSauber({ art: 'frist', titel: s, basis: { fest: '2027-01-01' } }); if (!e || e.tk !== k) fehlt.push(k + ': ' + s); }));
  F.NK_ERLAUBT.forEach((k) => (texte[k] || []).forEach((s) => { const e = F.eintragSauber({ art: 'frist', titel: 'x', notiz: s, basis: { fest: '2027-01-01' } }); if (!e || e.nk !== k) fehlt.push(k + ': ' + s); }));
  ck('[fristen-sn] Umstellung kennt jede Übersetzung der erlaubten Schlüssel (src/lang/**)', !fehlt.length && Object.keys(texte).length === 3, fehlt);
}
// 3. Fremde Schlüssel (fremde Datei, Weitergabe) werden verworfen
{
  const e = F.eintragSauber({ art: 'frist', tk: 'fri.push.titel', nk: '__proto__', titel: 'T', basis: { fest: '2027-01-01' } });
  ck('[fristen-sn] fremder tk/nk außerhalb der Liste verworfen', e && !('tk' in e) && !('nk' in e) && e.titel === 'T', e);
  const e2 = F.eintragSauber({ art: 'wid', stelle: 'jc', tk: 'el.ks.titel', basis: { datum: '2026-12-01' } });
  ck('[fristen-sn] tk nur bei Art frist', e2 && !('tk' in e2), e2);
  const e3 = F.normiere(JSON.stringify({ v: 1, e: [{ art: 'frist', tk: { toString: 1 }, nk: ['el.ks.tun.belege.t'], titel: 'Y', basis: { fest: '2027-01-01' } }] })).e[0];
  ck('[fristen-sn] tk/nk kein Text: verworfen', e3 && !e3.tk && !e3.nk && e3.titel === 'Y', e3);
}
// 4. Weitergabe (src/weitergabe.js, unverändert): fristenOk/tiefOk lassen tk/nk durch (Schlüsselname, Text ohne Steuerzeichen)
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'weitergabe.js'), 'utf8');
  const m = /function schluesselOk\(n\) \{ return (.*); \}$/m.exec(src);
  ck('[fristen-sn] Weitergabe: schluesselOk gefunden', !!m);
  if (m) {
    const schluesselOk = new Function('n', 'return ' + m[1]); // eslint-disable-line no-new-func
    ck('[fristen-sn] Weitergabe: Feldnamen tk und nk erlaubt', schluesselOk('tk') && schluesselOk('nk'));
  }
}
console.log(n - fails + '/' + n + ' Prüfungen zu sprachneutralen Fristen bestanden');
if (fails) process.exit(1);
