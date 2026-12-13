// Verkaufsprüfung „SoLo Pflege & Rente“ 05.12.2026, Bereich „Brief prüfen“: drei rote Funde. Der Code ist gemeinsam, deshalb läuft jeder
// Fall in der Start-Version von SoLo (UMFANG=start) und in SoLo Pflege & Rente (VARIANTE=pflege). Gebaute App im Speicher (JSDOM).
// Erfundene Briefe: test/erweiterungen/muster/pflege-rot/ (Daten relativ zu heute: test/erweiterungen/muster/daten-relativ.js).
// 1. Widerspruchsbescheid (Pflegekasse, „Andere Stelle“): nie „Widerspruch bis …“, kein Widerspruchsschreiben; „Klage bis …“ erst nach
//    bestätigtem Datum, Rat zur Beratung, kein Klageschreiben (§ 78 Abs. 1, § 87 Abs. 1 und 2, § 90 SGG; gesetze-im-internet.de, Abruf 05.12.2026).
// 2. Gutachten: Bereich 5 wird gelesen; was nicht lesbar ist, nennt die App und zeigt so lange kein Ergebnis (45 statt 40 Punkte).
// 3. Brief der Pflegekasse ohne Bewertungen: kein Ergebnis-Block; Terminankündigung: Termin und Hinweise zur Begutachtung.
'use strict';
const { JSDOM } = require('jsdom');
const { webcrypto } = require('crypto');
const { render } = require('../scripts/build.js');
const S = require('../tools/sie-schluessel.js');

const R = require('./erweiterungen/muster/daten-relativ.js');
const rot = (name) => R.lies('pflege-rot', name);
const ENDE = R.D.ENDE, TERMIN = R.D.TERMIN, re = (s) => s.replace(/\./g, '\\.');
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 500) : ''); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 5));

function app(html) {
  const errors = [], mem = { 'lotse.ack': '1' };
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
  const sichtbar = (el) => el && !el.closest('[hidden]');
  // Brief einlesen wie ein Nutzer: Brief-Seite, ggf. Kachel, Text einfügen, „Ja“. Ergebnis: der Vorschlag („Das ist wahrscheinlich …“)
  async function brief(text, kachel) {
    if ($('v-briefe').hidden) { klick(d.querySelector('#appnav button[data-ansicht="start"]')); await warte(); klick($('goBriefe')); await warte(); }
    if ($('briefKacheln').hidden) { klick($('briefZurueck')); await warte(); }
    if ($('v-briefe').hidden) { klick(d.querySelector('#appnav button[data-ansicht="start"]')); await warte(); klick($('goBriefe')); await warte(); }
    if (kachel && $('brief-' + kachel)) klick($('brief-' + kachel));
    await warte();
    klick($('elPaste')); $('elText').value = text; klick($('elLesen')); await warte(10);
    const vs = $('elVs').textContent.replace(/\s+/g, ' ');
    klick($('elJa')); await warte(10);
    return vs;
  }
  const datumOk = async () => { for (let i = 0; i < 4; i++) { await warte(10); d.querySelectorAll('.pp-datum-ok').forEach((x) => { if (sichtbar(x) && x.isConnected) klick(x); }); } await warte(10); };
  // sichtbarer Text der Brief-Seite (ohne verborgene Teile, Textfelder und Auswahllisten)
  const text = (wurzel) => {
    const out = [], tw = d.createTreeWalker(wurzel || $('v-briefe'), 4);
    for (let t = tw.nextNode(); t; t = tw.nextNode()) { if (t.parentElement.closest('textarea, script, style, [hidden], option')) continue; const s = t.nodeValue.replace(/\s+/g, ' ').trim(); if (s) out.push(s); }
    return out.join(' | ');
  };
  return { w, d, $, klick, brief, datumOk, text, errors, mem, sichtbar };
}

(async () => {
  for (const [name, opt] of [['SoLo Start', { variante: 'solo', umfang: 'start' }], ['SoLo Pflege & Rente', { variante: 'pflege' }]]) {
    const html = render(opt).html, T = (x) => `[brief-rot] ${name}: ${x}`;
    const sie = opt.variante === 'pflege';

    // ---------- 1. Widerspruchsbescheid ----------
    for (const [datei, kachel, wo] of [['P6-pk-wsb.txt', 'pk', 'Pflegekasse (Kachel)'], ['P6-pk-wsb.txt', null, 'Pflegekasse (erkannt)'], ['R5-drv-wsb.txt', null, 'Rentenversicherung (Andere Stelle)']]) {
      const a = app(html); await warte(60);
      await a.brief(rot(datei), kachel);
      const vor = a.text();
      ok(T(`F1 ${wo}: vor der Bestätigung des Datums weder „Klage bis“ noch „Widerspruch bis“`), !/(Klage|Widerspruch) bis \d/.test(vor) && !!a.d.querySelector('#elErg .pp-datum-frage'), vor.slice(0, 300));
      await a.datumOk();
      const t = a.text(), erg = a.$('elErg');
      ok(T(`F1 ${wo}: „Klage bis ${ENDE}“`), new RegExp('Klage bis ' + re(ENDE)).test(erg.textContent), erg.textContent.slice(0, 300));
      ok(T(`F1 ${wo}: nirgends „Widerspruch bis …“`), !/Widerspruch bis \d/.test(t), (t.match(/.{60}Widerspruch bis \d.{20}/) || [])[0]);
      ok(T(`F1 ${wo}: Hinweis „nur die Klage“ und Rat zur Beratung, kein Widerspruch von SoLo`), !!erg.querySelector('.pp-wsb') && /Ein neuer Widerspruch ist dagegen nicht möglich/.test(erg.textContent) && /Beratungsstelle/.test(erg.textContent) && /Rechtsantragstelle/.test(erg.querySelector('.pp-wsb-hilfe').textContent));
      ok(T(`F1 ${wo}: keine Zusage und kein Klageschreiben`), !/Klage (erstellen|schreiben)|Klageschrift/i.test(t) && !/(wird|haben Sie) Erfolg|Sie gewinnen|du gewinnst/i.test(t));
      // „Frist merken“: gemerkt wird die Klage, nicht ein Widerspruch
      const mk = erg.querySelector('.fri-merken-btn');
      if (mk) { a.klick(mk); await warte(5); const liste = JSON.parse(a.mem['lotse.fristliste'] || '{"e":[]}').e; ok(T(`F1 ${wo}: „Frist merken“ speichert die Klage`), liste.length === 1 && liste[0].art === 'klage', liste); }
      if (datei.startsWith('P6')) {
        const knopf = a.$('pf-wid-mach');
        ok(T(`F1 ${wo}: Knopf für das Widerspruchsschreiben ist weg`), knopf.hidden && !!a.d.querySelector('#pf-vorbei .pp-wsb'), a.$('pf-vorbei').textContent.slice(0, 200));
        a.klick(a.$('pf-art-h')); a.$('pf-art-h').checked = true; a.$('pf-art-h').dispatchEvent(new a.w.Event('change', { bubbles: true })); await warte(10);
        ok(T(`F1 ${wo}: Antrag auf Höherstufung bleibt möglich`), !a.$('pf-wid-mach').hidden && !a.d.querySelector('#pf-vorbei .pp-wsb'));
        ok(T(`F1 ${wo}: kein Ergebnis-Block (Brief ohne Bewertungen)`), !a.d.querySelector('#pf-erg .big') && /Noch kein Ergebnis/.test(a.$('pf-erg').textContent));
      }
      ok(T(`F1 ${wo}: ohne Skriptfehler`), !a.errors.length, a.errors);
    }
    // Gegenprobe: gewöhnlicher Bescheid der Pflegekasse behält „Widerspruch bis …“ und das Schreiben
    {
      const a = app(html); await warte(60);
      await a.brief(rot('P1-pk-ablehnung.txt'), 'pk'); await a.datumOk();
      ok(T(`F1 Gegenprobe Ablehnungsbescheid: „Widerspruch bis ${ENDE}“, Schreiben möglich`), new RegExp('Widerspruch bis ' + re(ENDE)).test(a.$('elErg').textContent) && !a.$('pf-wid-mach').hidden && !a.d.querySelector('.pp-wsb'));
      // ---------- 3. Ablehnung ohne Punkte: kein Ergebnis-Block ----------
      const erg = a.$('pf-erg').textContent, t = a.text();
      ok(T('F3 Ablehnung ohne Punkte: kein „Ergebnis: das sagt das Gutachten“, kein „0 von 100 Punkten“'), !/das sagt das Gutachten/.test(t) && !/von 100 Punkten/.test(t) && !/Kein Pflegegrad/.test(erg) && !a.d.querySelector('#pf-erg .big'), erg.slice(0, 300));
      ok(T('F3 Ablehnung ohne Punkte: keine Vorschläge „Was für Pflegegrad … fehlt“'), !/Was für Pflegegrad|Möglichkeit \d/.test(t));
      ok(T('F3 Ablehnung ohne Punkte: „Werte aus dem Gutachten eingeben“ wird angeboten'), !!a.$('pf-werte-eingeben') && a.sichtbar(a.$('pf-werte-eingeben')) && /keine Bewertungen aus dem Gutachten/.test(erg));
      ok(T('F3 Ablehnung ohne Punkte: Gesamtpunkte aus dem Brief nur als Zitat (10)'), /Im Brief steht als Gesamtpunktzahl: 10\./.test(erg), erg.slice(0, 300));
      ok(T('F3 Ablehnung ohne Punkte: Meldung behauptet keine eingetragenen Bewertungen'), !/Bewertungen aus dem Text stehen unten/.test(a.$('elMsg').textContent) && /keine Bewertungen/.test(a.$('pf-msg').textContent), a.$('elMsg').textContent);
      a.klick(a.$('pf-werte-eingeben')); await warte(5);
      ok(T('F3 „Werte aus dem Gutachten eingeben“ öffnet Bereich 1'), a.$('pf-bereich-1').open);
      // Erste eingetragene Bewertung: noch kein Ergebnis, sondern „Es fehlen noch Bewertungen“ (seit 13.12.2026: nie mit stiller Lücke rechnen,
      // test/test-kette-pflege.js [kette-pflege-stille-luecke]); erst alle Bewertungen eingetragen → Ergebnis
      a.$('pf-1.1').value = '3'; a.$('pf-1.1').dispatchEvent(new a.w.Event('change', { bubbles: true })); await warte(10);
      ok(T('F3 nach der ersten eigenen Bewertung: kein Ergebnis, „Es fehlen noch Bewertungen“'), !a.d.querySelector('#pf-erg .big') && /Es fehlen noch Bewertungen/.test(a.$('pf-erg').textContent), a.$('pf-erg').textContent.slice(0, 200));
      for (const f of a.d.querySelectorAll('#pf-form2 [id^="pf-"]')) if (/^pf-\d\.\d+$/.test(f.id) && f.value === '') f.value = '0';
      a.$('pf-1.2').dispatchEvent(new a.w.Event('change', { bubbles: true })); await warte(10);
      ok(T('F3 alle Bewertungen eingetragen: Ergebnis da'), !!a.d.querySelector('#pf-erg .big'), a.$('pf-erg').textContent.slice(0, 200));
      ok(T('F3 ohne Skriptfehler'), !a.errors.length, a.errors);
    }
    // Leeres Formular ohne Brief: ebenfalls kein „0 von 100 Punkten“
    {
      const a = app(html); await warte(60);
      a.klick(a.$('goBriefe')); await warte(); a.klick(a.$('brief-pk')); await warte(); a.klick(a.$('elSelbst')); await warte(20);
      ok(T('F3 leeres Formular: kein Ergebnis, Hinweis statt „0 von 100 Punkten“'), !a.d.querySelector('#pf-erg .big') && /Noch kein Ergebnis/.test(a.$('pf-erg').textContent) && !/von 100 Punkten/.test(a.$('pf-erg').textContent), a.$('pf-erg').textContent.slice(0, 200));
      a.klick(a.$('pf-beispiel')); await warte(20);
      ok(T('Beispiel-Gutachten: Ergebnis ohne Nachfrage (kein Brief)'), !!a.d.querySelector('#pf-erg .big') && !a.d.querySelector('#pf-erg .pf-m5-offen'), a.$('pf-erg').textContent.slice(0, 200));
    }
    // ---------- 3. Terminankündigung und Einladung zur Begutachtung ----------
    for (const [datei, tag, zeit] of [['P2-md-termin.txt', TERMIN, 'zwischen 10:00 und 12:00 Uhr'], ['P3-pk-einladung-begutachtung.txt', TERMIN, '09:30 Uhr']]) {
      const a = app(html); await warte(60);
      const vs = await a.brief(rot(datei), null);
      const t = a.text(), erg = a.$('elErg').textContent;
      ok(T(`F3 ${datei}: Vorschlag „Einladung zu einem Termin“, nicht „Gutachten“ oder „Unterlagen nachzureichen“`), /Einladung zu einem Termin/.test(vs) && !/Unterlagen nachzureichen|Pflegegutachten oder Bescheid/.test(vs), vs.slice(-200));
      ok(T(`F3 ${datei}: Termin am ${tag}`), new RegExp('Termin am ' + tag.replace(/\./g, '\\.')).test(erg), erg.slice(0, 200));
      ok(T(`F3 ${datei}: Uhrzeit steht als Zitat aus dem Brief da`), t.includes(zeit), (t.match(/Im Brief gefunden[^|]*/) || [])[0]);
      ok(T(`F3 ${datei}: Hinweise zur Begutachtung`), !!a.d.querySelector('#elErg .pp-pk-termin') && /Unterlagen bereitlegen/.test(erg) && /neuen Termin/.test(erg) && /noch kein Bescheid/.test(erg));
      ok(T(`F3 ${datei}: kein Ergebnis-Block, keine Punkte, keine Widerspruchsfrist`), a.$('p-pflege').hidden && !/von 100 Punkten|das sagt das Gutachten|Widerspruch bis|Klage bis/.test(t));
      ok(T(`F3 ${datei}: nicht der Text zum Meldetermin beim Jobcenter`), !/§ 32 SGB II|Jobcenter gilt/.test(erg));
      ok(T(`F3 ${datei}: ohne Skriptfehler`), !a.errors.length, a.errors);
      if (sie) ok(T(`F3 ${datei}: Hinweise ohne Du-Anrede`), !S.hatDu(a.d.querySelector('#elErg .pp-pk-termin').textContent));
    }
    // ---------- 2. Gutachten mit Bereich 5 ----------
    {
      const a = app(html); await warte(60);
      await a.brief(rot('G1-gutachten-modul5.txt'), 'pk');
      const erg = () => a.$('pf-erg').textContent;
      ok(T('F2 vor „Werte stimmen“: kein Ergebnis'), !a.d.querySelector('#pf-erg .big') && /Bitte zuerst die erkannten Werte prüfen/.test(erg()));
      ok(T('F2 Meldung nennt Bereich 5 eigens'), /47 von 48 Bewertungen erkannt/.test(a.$('pf-msg').textContent) && /Bereich 5 \(Umgang mit Krankheit und Behandlung\): 1 Zeilen gelesen, 2 nicht sicher gelesen/.test(a.$('pf-gegen').textContent), a.$('pf-gegen').textContent.slice(0, 200));
      ok(T('F2 gelesene Häufigkeit steht im Formular (5.1: 1-mal am Tag), markiert zum Prüfen'), a.$('pf-5.1-tag').value === '1' && a.$('pf-5.1-tag').classList.contains('pp-erkannt') && a.$('pf-5.3-woche').value === '');
      a.klick(a.$('pf-erk-ok')); await warte(20);
      ok(T('F2 nach „Werte stimmen“: weiter kein Ergebnis, nicht gelesene Bewertung 4.13 wird genannt'), !a.d.querySelector('#pf-erg .big') && !!a.d.querySelector('#pf-erg .pf-luecke') && /4\.13/.test(a.d.querySelector('#pf-erg .pf-luecke').textContent) && a.$('pf-4.13').classList.contains('pp-fehlt'), erg().slice(0, 300));
      ok(T('F2 Bereich 5: nicht sicher gelesene Zeilen werden genannt (4.5.3, 4.5.12), Punkte des Gutachtens daneben'), /nicht sicher gelesen: 4\.5\.3, 4\.5\.12/.test(erg()) && /für Modul 5 5 gewichtete Punkte/.test(erg()) && a.$('pf-bereich-5').open, erg().slice(300, 800));
      ok(T('F2 gesperrt: keine Aussage „es fehlen … Punkte“, keine Möglichkeiten'), !/fehlen [\d,]+ Punkte|Was für Pflegegrad|Möglichkeit \d|von 100 Punkten/.test(erg()));
      a.$('pf-4.13').value = '0'; a.$('pf-4.13').dispatchEvent(new a.w.Event('change', { bubbles: true })); await warte(10);
      ok(T('F2 Bewertung 4.13 eingetragen: Lücke weg, Bereich 5 sperrt weiter'), !a.d.querySelector('#pf-erg .pf-luecke') && !!a.d.querySelector('#pf-erg .pf-m5-offen') && !a.d.querySelector('#pf-erg .big'));
      a.klick(a.$('pf-m5-ok')); await warte(20);
      ok(T('F2 nach „Bereich 5 stimmt jetzt“: Pflegegrad 2 mit 45 von 100 Punkten (nicht 40)'), /Pflegegrad 2/.test(a.d.querySelector('#pf-erg .big').textContent) && /· 45 von 100 Punkten/.test(erg()), erg().slice(0, 200));
      ok(T('F2 „Bis Pflegegrad 3 fehlen 2,5 Punkte“ (nicht 7,5)'), /Bis Pflegegrad 3 fehlen 2,5 Punkte/.test(erg()) && !/fehlen 7,5 Punkte/.test(erg()));
      ok(T('F2 Bereich 5 steht mit 5 von 20 Punkten in der Tabelle'), /Umgang mit Krankheit und Behandlung[^/]*5 \/ 20/.test(erg()), (erg().match(/Umgang mit Krankheit und Behandlung.{0,30}/) || [])[0]);
      ok(T('F2 Gesamtpunkte des Gutachtens (38,75) stehen neben dem eigenen Ergebnis, ohne Zusage'), /Im Gutachten steht als Gesamtpunktzahl: 38,75\./.test(erg()) && /Ob sich der Pflegegrad ändert, steht nicht fest/.test(erg()));
      // Bereich 5 von Hand ergänzt: das Ergebnis rechnet mit
      a.$('pf-5.8-tag').value = '1'; a.$('pf-5.8-tag').dispatchEvent(new a.w.Event('input', { bubbles: true })); await warte(10);
      ok(T('F2 weitere Hilfe in Bereich 5 eingetragen: Ergebnis rechnet neu (10 von 20)'), /Umgang mit Krankheit und Behandlung[^/]*10 \/ 20/.test(erg()), (erg().match(/Umgang mit Krankheit und Behandlung.{0,30}/) || [])[0]);
      if (sie) ok(T('F2 Hinweise ohne Du-Anrede'), !S.hatDu(a.text(a.$('pf-erg'))), a.text(a.$('pf-erg')).slice(0, 300));
      // „Alles leeren“ und ein neuer Brief: nichts vom alten Gutachten bleibt stehen
      await a.brief(rot('P1-pk-ablehnung.txt'), 'pk');
      ok(T('F2 danach anderer Brief: Häufigkeiten aus dem alten Gutachten sind weg, kein Ergebnis'), a.$('pf-5.1-tag').value === '' && a.$('pf-5.8-tag').value === '' && !a.d.querySelector('#pf-erg .big'), a.$('pf-erg').textContent.slice(0, 200));
      ok(T('F2 ohne Skriptfehler'), !a.errors.length, a.errors);
    }
    // Du-Texte im Pflege-Widerspruch: in der Sie-Fassung „Beschreiben Sie …“
    if (sie) {
      const a = app(html); await warte(60);
      a.klick(a.$('goBriefe')); await warte(); a.klick(a.$('brief-pk')); await warte(); a.klick(a.$('elSelbst')); await warte(30);
      ok(T('Pflege-Widerspruch: „Beschreiben Sie bei jeder Bewertung …“ statt „Beschreibe …“'), /^Beschreiben Sie bei jeder Bewertung in eigenen Worten/.test(a.$('pf-art-text').textContent), a.$('pf-art-text').textContent);
      a.$('pf-art-h').checked = true; a.$('pf-art-h').dispatchEvent(new a.w.Event('change', { bubbles: true })); await warte(30);
      ok(T('Höherstufung: „Beschreiben Sie bei jeder Bewertung, was sich … verändert hat“'), /^Beschreiben Sie bei jeder Bewertung, was sich/.test(a.$('pf-art-text').textContent), a.$('pf-art-text').textContent);
    }
  }
  console.log(f ? `\n${f} von ${n} Prüfungen fehlgeschlagen` : `[brief-rot] Rote Funde der Verkaufsprüfung Pflege (Widerspruchsbescheid, Bereich 5, Brief ohne Bewertungen): alle ${n} Prüfungen bestanden`);
  process.exit(f ? 1 : 0);
})();
