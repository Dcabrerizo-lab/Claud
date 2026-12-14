// Prozesskette „Brief bekommen → Frist merken → Fristen-Seite → Als Nächstes → Erinnerung beim Öffnen“ am Stück, über die Bedienung
// (Text einfügen, „Ja“, „Frist merken“), in allen drei Fassungen (Voll, Start, Pflege & Rente/Sie-Form). Gebaute App im Speicher (JSDOM).
// Briefarten: Mitwirkung, Anhörung, Einladung/Termin, Mahnbescheid, Inkasso, Kostensenkung, Betriebskosten, Rente, Formular (Foto-Texte aus
// test/fotos-mlkit-lage/). Eingebaute Fehler und Gegenproben: zwei Anhörungen verschiedener Stellen am selben Tag (beide bleiben),
// Brief ohne Datum (Datum fehlt, kein geratener Tag), Frist an Feiertag (Dauer → nächster Werktag, fester Tag bleibt), Termin in der
// Vergangenheit, eigene Frist mit vergangenem Tag (Rückfrage: Nein → Fehler am Feld, Ja → gemerkt; [fri-vergangen-frage]), Erledigt/Später/Entfernen, Arabisch.
// Funde der Prüfung Prozessketten 13.12.2026: [kette-brief] F1 Frist ohne Stelle (Dublette, „Termin bei Stelle“), F2 eigene Frist in der Vergangenheit.
// Aufruf: node test/test-kette-brief.js
'use strict';
const { JSDOM } = require('jsdom');
const { webcrypto } = require('crypto');
const fs = require('fs'), path = require('path');
const { render } = require('../scripts/build.js');

let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 400) : ''); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));
const zwei = (x) => (x < 10 ? '0' : '') + x;
const tagIn = (k) => { const d = new Date(); d.setDate(d.getDate() + k); return d.getFullYear() + '-' + zwei(d.getMonth() + 1) + '-' + zwei(d.getDate()); };
const de = (iso) => iso.split('-').reverse().join('.');
const foto = (m, x) => fs.readFileSync(path.join(__dirname, 'fotos-mlkit-lage', m, x + '.txt'), 'utf8');

function app(html, mem) {
  const errors = [];
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {}; w.confirm = () => true;
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE', 'de'], configurable: true });
      w.addEventListener('error', (e) => errors.push(String(e.error || e.message)));
    }
  });
  const w = dom.window, d = w.document, $ = (id) => d.getElementById(id);
  const klick = (el) => el && el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
  const nav = async (a) => { klick(d.querySelector('#appnav button[data-ansicht="' + a + '"]')); await warte(); };
  const zuBriefen = async () => {
    await nav('start');
    if ($('goBriefe') && !$('goBriefe').closest('[hidden]')) klick($('goBriefe'));
    else { klick($('goSelbst')); await warte(); klick($('sen-selbst-brief')); } // Pflege & Rente: Start → „Ich brauche selbst Hilfe“ → „Brief bekommen“
    await warte();
    if ($('briefKacheln').hidden && $('briefZurueck')) { klick($('briefZurueck')); await warte(); }
  };
  // Brief wie ein Nutzer: Text einfügen, lesen, „Ja“ (oder bei unsicherer Erkennung „Weiter“ mit dem Vorschlag)
  async function brief(text) {
    await zuBriefen();
    klick($('elPaste')); $('elText').value = text; klick($('elLesen')); await warte(10);
    const vs = $('elVs') ? $('elVs').textContent.replace(/\s+/g, ' ') : '';
    if ($('elJa')) klick($('elJa')); else if ($('elWeiter')) klick($('elWeiter'));
    await warte(10);
    return vs;
  }
  const merken = () => { const b = d.querySelector('#elErg .fri-merken-btn'); klick(b); return b; };
  const liste = () => JSON.parse(mem['lotse.fristliste'] || '{"e":[]}').e;
  return { w, d, $, klick, nav, brief, merken, liste, errors, mem, txt: (id) => ($(id) ? $(id).textContent.replace(/\s+/g, ' ') : '') };
}

(async () => {
  const FASSUNGEN = [['Voll', {}, false], ['Start', { variante: 'solo', umfang: 'start' }, false], ['Pflege & Rente', { variante: 'pflege' }, true]];
  for (const [name, opt, sie] of FASSUNGEN) {
    const T = (x) => `[kette-brief] ${name}: ${x}`;
    const mem = { 'lotse.ack': '1' }, html = render(opt).html;
    const A = app(html, mem), { $, d } = A;
    await warte(30);

    // 1. Mitwirkung (Dauer, Briefdatum vor 3 Tagen) → gerechnet ab Briefdatum, Titel mit Stelle
    const brD = tagIn(-3);
    let vs = await A.brief('Jobcenter Musterstadt\nDatum: ' + de(brD) + '\nAufforderung zur Mitwirkung\nBitte reichen Sie die fehlenden Unterlagen innerhalb von zwei Wochen ein.\n§§ 60, 66 SGB I');
    ok(T('Mitwirkung erkannt (Jobcenter)'), /Jobcenter/.test(vs) && /Unterlagen/.test(vs), vs);
    ok(T('Mitwirkung: Frist „zwei Wochen“ sichtbar, Briefdatum zum Prüfen im Feld'), /zwei Wochen/.test(A.txt('elErg')) && d.querySelector('#elErg input.fri-datum').value === brD);
    ok(T('Mitwirkung: Erklärung in der richtigen Anrede'), sie ? /Reichen Sie/.test(A.txt('elErg')) : /Reiche sie/.test(A.txt('elErg')), A.txt('elErg').slice(0, 300));
    A.merken(); await warte();
    let L = A.liste();
    ok(T('F1: Mitwirkung gemerkt mit Stelle Jobcenter'), L.length === 1 && L[0].art === 'mit' && L[0].stelle === 'jc' && L[0].wort === 'ungefaehr', L);
    ok(T('Kein Brieftext gespeichert'), !/Musterstadt|fehlenden/.test(mem['lotse.fristliste']));

    // 2. Zwei Anhörungen verschiedener Stellen, gleicher fester Tag (eingebauter Fehler: früher Dublette, zweite Frist verloren)
    const anhT = tagIn(10);
    await A.brief('Jobcenter Musterstadt\nDatum: ' + de(tagIn(-2)) + '\nAnhörung nach § 24 SGB X\nSie haben Gelegenheit, sich bis zum ' + de(anhT) + ' zu äußern.');
    ok(T('Anhörung: fester Tag aus dem Brief im Feld'), d.querySelector('#elErg input[type=date]').value === anhT);
    A.merken(); await warte();
    await A.brief('Familienkasse Musterstadt\nDatum: ' + de(tagIn(-2)) + '\nAnhörung\nSie können sich bis zum ' + de(anhT) + ' äußern.');
    A.merken(); await warte();
    L = A.liste().filter((e) => e.art === 'anh');
    ok(T('F1: zwei Anhörungen (Jobcenter, Familienkasse) am selben Tag bleiben beide'), L.length === 2 && L.some((e) => e.stelle === 'jc') && L.some((e) => e.stelle === 'fk') && L.every((e) => e.bis === anhT && e.wort === 'fest'), L);
    // Gegenprobe: dieselbe Anhörung noch einmal → „steht schon“, keine Doppelung
    await A.brief('Familienkasse Musterstadt\nDatum: ' + de(tagIn(-2)) + '\nAnhörung\nSie können sich bis zum ' + de(anhT) + ' äußern.');
    A.merken(); await warte();
    ok(T('Gegenprobe: gleiche Anhörung derselben Stelle wird nicht doppelt gespeichert'), A.liste().filter((e) => e.art === 'anh').length === 2);

    // 3. Einladung mit Termin in der Vergangenheit → Termin mit Stelle im Titel, in der Liste „abgelaufen“
    const terT = tagIn(-3);
    vs = await A.brief('Jobcenter Musterstadt\nDatum: ' + de(tagIn(-12)) + '\nEinladung\nBitte kommen Sie am ' + de(terT) + ' um 09:30 Uhr zu einem Gespräch.\n§ 32 SGB II');
    ok(T('Einladung erkannt, Termin angezeigt'), /Termin/.test(vs) && A.txt('elErg').includes(de(terT)), vs);
    A.merken(); await warte();
    const ter = A.liste().find((e) => e.art === 'termin');
    ok(T('F1: Termin mit Stelle gespeichert (kein „Termin bei Stelle“)'), ter && ter.stelle === 'jc' && ter.bis === terT, ter);

    // 4. Brief ohne Datum: Datum fehlt, kein geratener Tag
    await A.brief('Jobcenter Musterstadt\nAufforderung zur Mitwirkung\nBitte reichen Sie die Nachweise innerhalb von zwei Wochen ein.\n§§ 60, 66 SGB I');
    ok(T('Ohne Datum: Feld „Datum des Briefs“ leer'), d.querySelector('#elErg input.fri-datum') && d.querySelector('#elErg input.fri-datum').value === '');
    A.merken(); await warte();
    ok(T('Ohne Datum: gespeichert als „Datum fehlt“ (offen, ohne Tag)'), A.liste().some((e) => e.art === 'mit' && !e.bis && e.wort === 'offen'), A.liste());

    // 5. Dauer endet an einem Feiertag → nächster Werktag (§ 26 Abs. 3 SGB X); 1. Weihnachtstag des laufenden oder nächsten Jahres
    {
      const j = new Date().getFullYear() + 1; // Brief bekommen am 11.12. + 2 Wochen = 25.12. (Feiertag) → erster Werktag danach
      await A.brief('Jobcenter Musterstadt\nDatum: 09.12.' + j + '\nAufforderung zur Mitwirkung\nBitte reichen Sie die Unterlagen innerhalb von zwei Wochen ein.');
      const erh = d.querySelector('#elErg .fri-merken input[type=date]:not(.fri-datum)') || [...d.querySelectorAll('#elErg input[type=date]')].find((x) => !x.classList.contains('fri-datum'));
      if (erh) erh.value = j + '-12-11';
      A.merken(); await warte();
      const e = A.liste().find((x) => x.basis && x.basis.erhalten === j + '-12-11');
      const wt = (s) => { const x = new Date(s + 'T00:00:00Z'); return x.getUTCDay() !== 0 && x.getUTCDay() !== 6 && !/-12-2[56]$/.test(s); };
      ok(T('Feiertag: Ende nicht am 25./26.12. oder Wochenende, sondern am nächsten Werktag'), e && e.bis > j + '-12-25' && wt(e.bis) && e.wort === 'gerechnet', e);
    }

    // 6. Mahnbescheid, Inkasso, Rente, Formular, Betriebskosten, Kostensenkung (Foto-Texte)
    vs = await A.brief(foto('m06', 'f1'));
    ok(T('Mahnbescheid erkannt, Frist „zwei Wochen“ und Hinweis'), /Mahnbescheid/.test(vs) && /zwei Wochen/.test(A.txt('elErg')) && !!d.querySelector('#elErg .fri-merken-btn'), A.txt('elErg').slice(0, 200));
    vs = await A.brief(foto('m07', 'f1'));
    ok(T('Inkasso erkannt, Frist aus dem Brief mit Zeile'), /Inkasso/.test(vs) && /15\.12\.2026/.test(A.txt('elErg')), vs);
    vs = await A.brief(foto('m14', 'f2'));
    ok(T('Rentenbescheid (Seite 2): Monatsfrist gefunden, Hinweis „im Brief nachlesen“'), /1 Monat/.test(A.txt('elErg')), A.txt('elErg').slice(0, 200));
    vs = await A.brief(foto('m14', 'f1'));
    ok(T('Rentenbescheid Seite 1 ohne Belehrung: ehrlich „Keine Frist gefunden“, nichts erfunden'), !/\d{2}\.\d{2}\.\d{4}.*(bis|Frist)/.test(A.txt('elErg').split('Erste Einschätzung')[0]) && !d.querySelector('#elErg .fri-merken-btn'), A.txt('elErg').slice(0, 300));
    vs = await A.brief(foto('m11', 'f1'));
    ok(T('Antragsformular erkannt'), /Antragsformular/.test(vs), vs);
    vs = await A.brief(foto('m15', 'f1'));
    ok(T('Betriebskostenabrechnung erkannt (Vermieter)'), /Vermieter/.test(vs), vs);
    vs = await A.brief('Jobcenter Musterstadt\nDatum: ' + de(tagIn(-5)) + '\nAufforderung zur Senkung der Kosten der Unterkunft\nIhre Aufwendungen für die Unterkunft übersteigen die angemessene Höhe. Wir fordern Sie auf, Ihre Unterkunftskosten bis zum ' + de(tagIn(170)) + ' zu senken. Danach werden nur noch die angemessenen Kosten übernommen.\n§ 22 Abs. 1 SGB II');
    ok(T('Kostensenkung: Erklärung statt Nachrechnung'), $('elErg').textContent.trim().length > 50 && !A.errors.length, vs + ' | ' + A.txt('elErg').slice(0, 200));

    // 7. Mein Ordner: „Als Nächstes“, Fristen-Seite, Titel mit Stelle, Erledigt / Später / Entfernen
    await A.nav('ordner');
    ok(T('„Als Nächstes“ oben mit Zahl aller Fristen'), $('or-fristen') && /\(\d+\)/.test($('or-fristen').textContent));
    A.klick($('or-fristen')); await warte();
    const titel = [...d.querySelectorAll('#friListe .fri-e h3')].map((h) => h.textContent);
    ok(T('F1: Titel nennen die Stelle (kein „Termin bei Stelle“)'), titel.some((x) => /Jobcenter/.test(x)) && titel.some((x) => /Familienkasse/.test(x)) && !titel.some((x) => /bei Stelle$/.test(x)), titel);
    const vorher = d.querySelectorAll('#friListe .fri-e').length;
    const knopf = (art, txt) => [...art.querySelectorAll('button')].find((b) => b.textContent.trim() === txt);
    A.klick(knopf(d.querySelector('#friListe .fri-e'), 'Erledigt')); await warte();
    ok(T('Erledigt: eine Frist weniger offen'), d.querySelectorAll('#friListe .fri-e').length === vorher - 1 && A.liste().filter((e) => e.erledigt).length === 1);
    A.klick(knopf(d.querySelector('#friListe .fri-e'), 'Entfernen')); await warte();
    ok(T('Entfernen: Meldung mit Rückgängig'), d.querySelectorAll('#friListe .fri-e').length === vorher - 2 && /Rückgängig/.test(A.txt('friMsg')));
    A.klick([...$('friMsg').querySelectorAll('button')].find((b) => /Rückgängig/.test(b.textContent))); await warte();
    ok(T('Rückgängig stellt die Frist wieder her'), d.querySelectorAll('#friListe .fri-e').length === vorher - 1);

    // 8. Eigene Frist von Hand: Tag in der Vergangenheit → Rückfrage (F2; Prüfer-Fund 13.12.2026: nicht ganz sperren). Nein: Fehler am Feld,
    //    nichts gespeichert; Ja: gemerkt (als abgelaufen). Zukunft/heute ohne Rückfrage gespeichert. [fri-vergangen-frage]
    const zahl = A.liste().length, fragen = [];
    A.w.confirm = (m) => { fragen.push(m); return false; };
    $('friEigenTitel').value = 'Kita-Platz'; $('friEigenBis').value = tagIn(-400);
    $('friEigenTitel').form.dispatchEvent(new A.w.Event('submit', { bubbles: true, cancelable: true })); await warte();
    ok(T('[fri-vergangen-frage] Vergangenheit: Rückfrage „liegt in der Vergangenheit – trotzdem merken?“ mit Datum'), fragen.length === 1 && /Vergangenheit/.test(fragen[0]) && /Trotzdem merken\?$/.test(fragen[0]) && /\d\d\.\d\d\.\d{4}/.test(fragen[0]), fragen);
    ok(T('[fri-vergangen-frage] F2: Nein → Fehler am Feld, nichts gespeichert'), A.liste().length === zahl && $('friEigenBis').getAttribute('aria-invalid') === 'true' && /vorbei/.test(A.txt('friEigenBis-fehler')), A.txt('ordnerFristen').slice(-300));
    A.w.confirm = (m) => { fragen.push(m); return true; };
    $('friEigenTitel').value = 'Akte nachreichen'; $('friEigenBis').value = tagIn(-3);
    $('friEigenTitel').form.dispatchEvent(new A.w.Event('submit', { bubbles: true, cancelable: true })); await warte();
    ok(T('[fri-vergangen-frage] Ja → gemerkt, mit dem eingegebenen Tag'), fragen.length === 2 && A.liste().length === zahl + 1 && A.liste().some((e) => e.titel === 'Akte nachreichen' && e.bis === tagIn(-3)), A.liste().map((e) => e.titel + ' ' + e.bis));
    $('friEigenTitel').value = 'Kita-Platz'; $('friEigenBis').value = tagIn(0);
    $('friEigenTitel').form.dispatchEvent(new A.w.Event('submit', { bubbles: true, cancelable: true })); await warte();
    ok(T('Gegenprobe: eigene Frist heute wird ohne Rückfrage gespeichert'), fragen.length === 2 && A.liste().length === zahl + 2 && A.liste().some((e) => e.titel === 'Kita-Platz' && e.bis === tagIn(0)));
    A.w.confirm = () => true;
    ok(T('Keine Skriptfehler'), !A.errors.length, A.errors);

    // 9. Erinnerung beim Öffnen am nächsten Tag: dringendste Frist, „Später erinnern“ → morgen
    mem['lotse.fristTag'] = tagIn(-1);
    const B = app(html, mem); await warte(40);
    const st = B.$('friStart');
    ok(T('Erinnerung beim Öffnen sichtbar'), !!st && st.getAttribute('role') === 'status', st && st.textContent);
    if (st) {
      const sp = [...st.querySelectorAll('button')].find((b) => /Später/.test(b.textContent));
      B.klick(sp); await warte();
      ok(T('Später erinnern: Merker morgen gesetzt'), B.liste().some((e) => e.spaeter === tagIn(1)));
    }
    // 10. Arabisch: Brief-Erklärung und Fristen-Titel übersetzt, Stelle als Name
    const sel = B.$('lang'); sel.value = 'ar'; sel.dispatchEvent(new B.w.Event('change', { bubbles: true })); await warte(80);
    await B.brief('Jobcenter Musterstadt\nDatum: ' + de(tagIn(-2)) + '\nAnhörung nach § 24 SGB X\nSie haben Gelegenheit, sich bis zum ' + de(tagIn(12)) + ' zu äußern.');
    ok(T('Arabisch: Erklärung in arabischer Schrift'), /[؀-ۿ]{4}/.test(B.txt('elErg')), B.txt('elErg').slice(0, 120));
    await B.nav('ordner'); B.klick(B.$('or-fristen')); await warte();
    ok(T('Arabisch: Fristen-Titel übersetzt'), [...B.d.querySelectorAll('#friListe .fri-e h3')].some((h) => /[؀-ۿ]/.test(h.textContent)));
    ok(T('Keine Skriptfehler (zweites Öffnen)'), !B.errors.length, B.errors);
  }
  console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `Prozesskette Brief bestanden: ${n} Prüfungen`);
  process.exit(f ? 1 : 0);
})();
