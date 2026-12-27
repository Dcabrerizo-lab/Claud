// [pf-alt] Pflegegutachten: Das fertige Schreiben samt Frist gehört zu den Angaben, aus denen es entstand (Prüfer-Fund Ü1 26.12.2026, ernst; Fehlerart „altes Schreiben mit alter Frist
// nach einer Änderung“, wie [r9-alt] bei Jobcenter und Co.). Jede Angabe einzeln geändert → Schreiben, Frist, Drucken, Kopieren und „Frist merken“ weg, Schritt nicht mehr fertig, Hinweis;
// Gegenprobe: Hin- und Hergehen ohne Änderung verwirft nichts; von Hand geänderter Text bleibt lesbar. Privat und Berater, Widerspruch und Höherstufung, auch nach dem Laden eines Falls.
// [pf-frist-erg] Nach dem Laden steht die Frist aus dem gespeicherten Datum auf der Ergebnis-Seite. Aufruf: UMFANG=start node scripts/build.js && node test/test-pflege-schreiben-alt.js
'use strict';
const fs = require('fs'), path = require('path'), K = require('./kette-hilfe.js'), T = require('./profi-testlizenz.js'), V = require('../src/vorgaenge.js');
const { ck, ende } = K.pruefer('pf-alt'), J = JSON.stringify, txt = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : '');
const UHR = new Date('2026-12-19T12:00:00Z').getTime();
const zeit = '<script>(function(){var D=window.Date;function N(){var a=[].slice.call(arguments);if(!(this instanceof N))return new D(' + UHR + ').toString();return a.length?new (Function.prototype.bind.apply(D,[null].concat(a)))():new D(' + UHR + ');}N.prototype=D.prototype;N.now=function(){return ' + UHR + '};N.UTC=D.UTC;N.parse=D.parse;window.Date=N;})()</script>';
const PK = fs.readFileSync(path.join(__dirname, 'erweiterungen/muster/feste/pk-bescheid-gutachten-kette.txt'), 'utf8').replace('oder über Sonde', 'oder über Sonde entfällt').replace(/\{BRIEFDATUM\}/g, '16.12.2026');
let LIZ = null;
async function app(profi) {
  let html = K.roh('start'); if (profi) { LIZ = LIZ || await T.testLizenzen(); html = LIZ.html(html); }
  const v0 = V.neu('Fall A', {}, UHR), s = K.seite({ 'lotse.ack': '1', 'lotse.vorgaenge': J({ v: 1, tage: 0, zuletzt: 0, klar: { aktiv: v0.id, liste: [v0] } }) }, { html: zeit + html }); await K.warte(150);
  const k = (id) => s.$(id).dispatchEvent(new s.w.MouseEvent('click', { bubbles: true, cancelable: true }));
  if (profi) { if (!s.w.Profi || !s.w.Profi.aktiv()) await T.lizenzEinlesen(s.w, LIZ.gueltig); await K.bis(() => s.$('beratungBtn')); if (!s.w.SoloBeratung.an()) k('beratungBtn'); await K.warte(30); }
  const A = { s, k, async kachel() { k('goBriefe'); k('brief-pk'); await K.warte(60); },
    async lies(t) { if (s.$('elPasteBox').hidden) k('elPaste'); s.$('elText').value = t; k('elLesen'); await K.bis(() => s.$('elJa') && !s.$('elJa').closest('[hidden]'), 3000); k('elJa'); await K.warte(100); },
    setz(el, v) { if (/checkbox|radio/.test(el.type)) el.checked = v; else el.value = v; K.fire(s, el, 'input'); K.fire(s, el, 'change'); },
    async laden() { s.w.__solo.vgAnlegen('Zwei'); await K.warte(60); s.w.__solo.vgOeffnen(s.w.__solo.vgListe().find((v) => v.name === 'Fall A').id); await K.warte(60); await A.kachel(); } };
  return A;
}
const seite = (s) => s.$('p-pflege').dataset.pfs, sicht = (e) => !!e && !e.closest('[hidden], .pf-aus');
(async () => {
  for (const profi of [false, true]) for (const hoch of [false, true]) {
    const wo = (profi ? 'Berater' : 'privat') + ', ' + (hoch ? 'Höherstufung' : 'Widerspruch') + ': ', A = await app(profi), { s, k } = A, $ = s.$;
    await A.kachel(); await A.lies(PK); { const o = s.d.querySelector('#elErg .pp-datum-ok'); if (o) o.click(); } k('pf-erk-ok'); if ($('pf-m5-ok')) k('pf-m5-ok'); await K.warte(40);
    ck(wo + 'Vorbedingung: Ergebnis da', !!s.d.querySelector('#pf-erg .big'), txt($('pf-erg')).slice(0, 200));
    if (hoch) A.setz($('pf-art-h'), true);
    A.setz($('pf-name'), 'Erna Beispiel'); k('pf-wid-plus'); const karte = () => $('pf-wid-liste').lastElementChild; { const q = karte().querySelectorAll('select'); A.setz(q[0], '4.1'); A.setz(q[1], '3'); } A.setz(karte().querySelector('textarea'), 'Braucht jeden Tag Hilfe.');
    const mach = () => { k('pf-wid-mach'); if ($('pf-ersetzen-ja')) k('pf-ersetzen-ja'); };
    const da = () => !$('pf-wid-text').hidden && !!$('pf-wid-text').value && seite(s) === 'fertig' && !/passt nicht mehr/.test(txt($('pf-frist')));
    const fertig = () => !!s.d.querySelector('#pfSchritte li:nth-child(3).pc-s-fertig, #pfSchritte li:nth-child(3).pc-s-jetzt #pfS-schreiben'); // „Schreiben“ als fertig zum Öffnen
    const weg = () => $('pf-wid-text').hidden && $('pf-wid-text').value === '' && $('pf-wid-copy').hidden && !$('pf-merken') && $('pf-ber').hidden && !sicht(s.d.querySelector('#pf-wid > .schreiben-aus')) && !$('pf-frist').classList.contains('frist') && /passt nicht mehr dazu/.test(txt($('pf-frist'))) && !/\d\d\.\d\d\.\d{4}/.test(txt($('pf-frist'))) && !fertig();
    const reihe = async (wann, felder) => {
      for (const [name, el, v] of felder) {
        mach(); await K.warte(5); if ($('pf-ber-mach') && !$('pf-ber-mach').hidden) k('pf-ber-mach'); const vor = da(); if (!vor) { ck(wo + wann + name + ': Vorbedingung Schreiben da', false, [seite(s), txt($('pf-frist')).slice(0, 200)]); continue; }
        const e = el(), alt = /checkbox|radio/.test(e.type) ? e.checked : e.value; k('pfNeben'); s.w.Stufen.geh('wer'); const ruhig = !$('pf-wid-text').hidden && fertig();
        A.setz(e, v); await K.warte(5); const w = weg();
        s.w.Stufen.geh('erg'); ck(wo + wann + name + ' geändert → Schreiben, Frist, Drucken, Frist merken weg, Hinweis, Schritt nicht fertig; vorher blieb es beim Zurückgehen', ruhig && w && !fertig(), [ruhig, w, fertig(), $('pf-wid-text').hidden, !!$('pf-merken'), txt($('pf-frist')).slice(0, 200)]);
        if (e.type === 'radio') { const g = s.d.querySelector('input[name="' + e.name + '"]:not(#' + e.id + ')'); A.setz(g, true); } else A.setz(el(), alt);
      }
    };
    const f = (id, name, v) => [name, () => $(id), v];
    const kopf = [f('pf-datum', 'Datum', '2026-12-01'), f('pf-name', 'Name', 'Erna Anders'), f('pf-anschrift', 'Straße', 'Neue Str. 2'), f('pf-ort', 'Ort', '90000 Neustadt'), f('pf-kasse', 'Pflegekasse', 'BKK Neu'), f('pf-vnr', 'Versichertennummer', 'B111111111'),
      f('pf-pgb', 'Pflegegrad laut Bescheid', '3'), f('pf-alter', 'Alter', '71'), f('pf-1.4', 'Bewertung 1.4', '3'), f('pf-5.8-tag', 'Häufigkeit 5.8', '2'), f('pf-5.16', 'Bewertung 5.16', '1'), f('pf-harn', 'Harn', !$('pf-harn').checked), f('pf-bk', 'Bedarfskonstellation', true),
      f('pf-wer-v', 'Wer schreibt', true), ['Punkt: Stufe', () => karte().querySelectorAll('select')[1], '2'], ['Punkt: eigener Text', () => karte().querySelector('textarea'), 'Anderer Text.'], ['Punkt: Haken', () => karte().querySelector('.pw-mit'), false]];
    await reihe('', kopf.concat(hoch ? [f('pf-art-w', 'Art', true), f('pf-vers-p', 'Versicherung', true)] : [f('pf-art-h', 'Art', true), f('pf-vers-p', 'Versicherung', true)]));
    if (hoch && !$('pf-art-h').checked) A.setz($('pf-art-h'), true);
    // gepflegte Person (nur mit Vertretung im Brief) und Ankunftstag (nur bei abgelaufener Frist)
    A.setz($('pf-wer-v'), true); A.setz($('pf-gepflegt'), 'Erna Beispiel'); await reihe('', [f('pf-gepflegt', 'gepflegte Person', 'Otto Anders')]); A.setz($('pf-wer-s'), true);
    if (!hoch) { A.setz($('pf-datum'), '2026-10-20'); A.setz($('pf-zugang'), '2026-12-10'); await reihe('', [f('pf-zugang', 'Ankunftstag', '2026-11-25')]); A.setz($('pf-zugang'), ''); A.setz($('pf-datum'), '2026-12-16'); }
    // Datum oben in der Karte vom Einlesen (nicht das Feld im Formular)
    if (!hoch) await reihe('', [['Datum oben beim Brief', () => s.d.querySelector('#elErg .pp-mf input[type=date]'), '2026-12-01']]);
    // Gegenprobe: alle Seiten durchgehen, Kachel verlassen und wiederkommen → nichts verworfen
    mach(); const t = $('pf-wid-text').value, fr = txt($('pf-frist')); for (const x of ['person', 'wer', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'erg', 'art', 'abw', 'abs']) s.w.Stufen.geh(x); await A.kachel(); s.w.Stufen.geh('fertig');
    ck(wo + 'Durchgehen ohne Änderung: gleiches Schreiben, gleiche Frist', da() && $('pf-wid-text').value === t && txt($('pf-frist')) === fr, [seite(s), txt($('pf-frist')).slice(0, 160)]);
    // Von Hand geänderter Text: bleibt lesbar, aber nicht mehr als fertiges Schreiben mit Frist
    $('pf-wid-text').value = t + '\nMein Satz.'; k('pfNeben'); A.setz($('pf-datum'), '2026-12-02'); await K.warte(5);
    ck(wo + 'eigener Text am Schreiben: bleibt mit Hinweis auf derselben Seite stehen, ohne Frist, Drucken und „fertig“', /Mein Satz\.$/.test($('pf-wid-text').value) && sicht($('pf-wid-text')) && sicht($('pf-wid-copy')) && seite(s) === 'abs' && /passt nicht mehr.*Eigene Sätze vorher kopieren/.test(txt($('pf-frist'))) && !$('pf-merken') && !fertig() && !sicht(s.d.querySelector('#pf-wid > .schreiben-aus')), [seite(s), $('pf-wid-text').value.slice(-30), txt($('pf-frist')).slice(0, 160)]);
    mach(); ck(wo + 'neu erstellt: neues Datum, keine alte Frist', da() && /02\.12\.2026/.test($('pf-wid-text').value) && (hoch || /06\.01\.2027/.test(txt($('pf-frist')))), [$('pf-wid-text').value.slice(0, 300), txt($('pf-frist')).slice(-80)]);
    // Neuer leerer Fall direkt nach dem Erstellen: kein Hinweis auf das Schreiben des vorigen Falls, Feld zu; zurück und neu erstellt: „Drucken“ da
    s.w.__solo.vgAnlegen('Leer'); await K.warte(60); await A.kachel(); A.setz($('pf-pgb'), '2'); await K.warte(5); ck(wo + 'neuer Fall: kein Hinweis und kein Text vom vorigen Schreiben', !/passt nicht mehr/.test(txt($('p-pflege'))) && $('pf-wid-text').hidden && $('pf-wid-text').value === '' && $('pf-wid-copy').hidden, [txt($('pf-frist')).slice(0, 160), $('pf-wid-text').hidden]);
    s.w.__solo.vgOeffnen(s.w.__solo.vgListe().find((v) => v.name === 'Fall A').id); await K.warte(60); await A.kachel(); mach(); await K.warte(5); ck(wo + 'zurück im Fall, neu erstellt: Schreiben und „Drucken“ da', da() && !!s.d.querySelector('#pf-wid > .schreiben-aus .btn') && !s.d.querySelector('#pf-wid > .schreiben-aus').hidden, seite(s));
    // Fall gewechselt und wieder geladen
    await A.laden(); ck(wo + 'nach dem Laden: Ergebnis-Seite', seite(s) === 'erg' && $('pf-datum').value === '2026-12-02', [seite(s), $('pf-datum').value]);
    const karteOben = $('pf-frist-oben'); ck('[pf-frist-erg] ' + wo + (hoch ? 'keine Widerspruchsfrist' : 'Frist aus dem gespeicherten Datum, mit „Frist merken“, ohne neue Nachfrage'), hoch ? !karteOben : sicht(karteOben) && /Widerspruch bis 06\.01\.2027/.test(txt(karteOben)) && !karteOben.querySelector('.pp-datum-ok') && !!karteOben.querySelector('button'), txt(karteOben).slice(0, 200));
    if (!hoch) { const x = karteOben.querySelector('input'); A.setz(x, '2026-12-16'); await K.warte(5); ck('[pf-frist-erg] ' + wo + 'dort geändert: gilt auch im Formular', $('pf-datum').value === '2026-12-16' && !/06\.01\.2027/.test(txt($('pf-frist-oben'))), [$('pf-datum').value, txt($('pf-frist-oben')).slice(0, 100)]);
      A.setz($('pf-datum'), '2026-10-20'); A.setz($('pf-zugang'), '2026-12-10'); s.w.Stufen.geh('art'); s.w.Stufen.geh('erg'); ck('[pf-frist-erg] ' + wo + 'mit Ankunftstag: dieselbe Frist wie beim Schreiben', /Widerspruch bis 11\.01\.2027/.test(txt($('pf-frist-oben'))), txt($('pf-frist-oben')).slice(0, 200)); A.setz($('pf-zugang'), ''); A.setz($('pf-datum'), '2026-12-16'); }
    await reihe('nach dem Laden: ', kopf);
    ck(wo + 'keine Skriptfehler', !s.errors.length, s.errors.slice(0, 2)); s.w.close();
  }
  ende();
})().catch((e) => { console.log('FAIL [pf-alt] Abbruch: ' + (e && e.stack)); process.exit(1); });
