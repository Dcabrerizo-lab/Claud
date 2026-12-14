// Prozesskette „nichts vom vorigen Vorgang sichtbar“ in „Brief prüfen“ [kette-leeren] (Mutationstest Abläufe, Issue #357, 14.12.2026).
// Gebaute App (dist, JSDOM). Fehlerart „Daten anderer sichtbar“ (ernst): fertige Widersprüche, Kopieren-Knöpfe und Fristen aller Prüfungen
// (Jobcenter, Grundsicherung im Alter, Wohngeld, Kinderzuschlag, Nebenkosten) sind nach dem Wechsel des Vorgangs weg; Briefart zurück auf
// „Bescheid“ (Überlebende vorschau.js:2073, :2091). Dazu Einfache Sprache: bekannte Sätze werden auch in zusammengesetzten Texten ersetzt,
// auch ganz am Anfang (Überlebender vorschau.js:2267).
// Aufruf: node test/test-kette-leeren.js
'use strict';
const K = require('./kette-hilfe.js');
const TL = require('./profi-testlizenz.js');
const { ck, ende } = K.pruefer('kette-leeren');

(async () => {
  for (const fassung of ['voll', 'start']) {
    const F = ' (' + fassung + ')';
    const mem = { 'lotse.ack': '1' };
    const s = K.seite(mem, { fassung });
    await K.warte(60);
    ck('Leeren-Schnittstelle vorhanden' + F, typeof s.w.PruefpaketLeeren === 'function');
    // Zustand „Widerspruch erstellt“ in allen Prüfungen (Texte, Kopieren-Knöpfe, Frist), Briefart „Einladung“
    const P = ['bs', 'ga', 'wg', 'kz', 'nk'];
    const id = (p, was) => (p === 'nk' ? { text: 'nk-text', copy: 'nk-copy', frist: 'nk-info' } : { text: p + '-wid-text', copy: p + '-wid-copy', frist: p + '-frist' })[was];
    const da = P.filter((p) => s.$(id(p, 'text')) && s.$(id(p, 'copy')));
    ck('alle Prüfungen mit Schreiben vorhanden' + F, da.length === P.length, da);
    for (const p of da) {
      const ta = s.$(id(p, 'text')); ta.hidden = false; ta.value = 'Widerspruch von Anna Muster, Aktenzeichen 123-' + p;
      s.$(id(p, 'copy')).hidden = false;
      const f = s.$(id(p, 'frist')); if (f) { f.textContent = 'Widerspruch bis 12.01.2027'; if (p !== 'nk') f.classList.add('frist'); }
    }
    const einl = s.d.querySelector('input[name="bs-briefart"]:not([value="bescheid"])');
    if (einl) { einl.checked = true; K.fire(s, einl, 'change'); }
    // Wechsel des Vorgangs über die App (leert alle Prüfungen)
    s.w.PruefpaketLeeren();
    await K.warte(20);
    for (const p of da) {
      const ta = s.$(id(p, 'text')), co = s.$(id(p, 'copy'));
      ck('[leeren-schreiben] ' + p + ': Schreiben weg (leer, verborgen)' + F, ta.hidden && ta.value === '', [ta.hidden, ta.value]);
      ck('[leeren-schreiben] ' + p + ': Kopieren-Knopf verborgen' + F, co.hidden === true);
    }
    ck('[leeren-schreiben] nichts vom vorigen Vorgang mehr im Text der Seite' + F, !/Anna Muster|123-bs/.test(K.sichtbar(s.d.body)));
    const b = s.d.querySelector('input[name="bs-briefart"][value="bescheid"]');
    ck('[leeren-briefart] Briefart zurück auf „Bescheid“' + F, !b || b.checked, b && b.checked);
    ck('keine Skriptfehler' + F, s.errors.length === 0, s.errors);
    s.w.close();
  }
  // ---------- Lizenz entfernt: fertige Schreiben der Profi-Ansicht verschwinden (keine Begründung ohne Lizenz) [leeren-lizenz] ----------
  {
    const LIZ = await TL.testLizenzen();
    const mem = { 'lotse.ack': '1' };
    const s = K.seite(mem, { fassung: 'start', html: LIZ.html(K.roh('start')) });
    await K.warte(60);
    await TL.lizenzEinlesen(s.w, LIZ.gueltig); await K.warte(30);
    K.nav(s, 'einst'); if (s.$('beratungBtn').getAttribute('aria-checked') !== 'true') s.$('beratungBtn').click(); await K.warte(30);
    ck('[leeren-lizenz] Profi-Ansicht aktiv (Lizenz und Beratungsmodus)', s.w.eval('Profi.aktiv()') === true);
    const P = ['bs', 'ga', 'wg', 'kz', 'nk'];
    const id = (p, was) => (p === 'nk' ? { text: 'nk-text', copy: 'nk-copy', frist: 'nk-info' } : { text: p + '-wid-text', copy: p + '-wid-copy', frist: p + '-frist' })[was];
    for (const p of P) {
      const ta = s.$(id(p, 'text')); ta.hidden = false; ta.value = 'Begründung mit Lizenz ' + p;
      s.$(id(p, 'copy')).hidden = false;
      const f = s.$(id(p, 'frist')); f.textContent = 'Widerspruch bis 12.01.2027'; if (p !== 'nk') f.classList.add('frist');
    }
    K.nav(s, 'einst');
    const fach = s.d.querySelector('#einstListe .zeile[data-seite="fach"]'); if (fach) { fach.click(); await K.warte(20); }
    const weg = s.$('plEntfernen');
    ck('[leeren-lizenz] Knopf „Lizenz entfernen“ da', !!weg && !weg.hidden);
    if (weg) { weg.click(); await K.warte(60); }
    for (const p of P) {
      const ta = s.$(id(p, 'text')), co = s.$(id(p, 'copy')), f = s.$(id(p, 'frist'));
      ck('[leeren-lizenz] ' + p + ': Schreiben, Kopieren-Knopf und Frist weg', ta.hidden && ta.value === '' && co.hidden && f.textContent === '' && !f.classList.contains('frist'), [ta.hidden, ta.value, co.hidden, f.textContent]);
    }
    ck('[leeren-lizenz] keine Skriptfehler', s.errors.length === 0, s.errors);
    s.w.close();
  }
  // ---------- [lesen-nk] Nebenkostenabrechnung aus dem Brief: Posten nur bei einem Brief vom Vermieter, gelesene Werte gelb ----------
  // (Überlebender vorschau.js:1741; Fehlerart „Werte im falschen Formular“ / „nichts übernommen“)
  {
    const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start' });
    await K.warte(60);
    const L = s.w.PruefpaketLesen, zeilen = () => [...s.$('nk-posten').children];
    const vorher = zeilen().length;
    const posten = [{ bez: 'Grundsteuer', gesamt: 1200, anteil: 120, flaeche: true }, { bez: 'Müllabfuhr', anteil: 80 }];
    L.fuelle('jc', { felder: {}, posten });
    ck('[lesen-nk] Jobcenter-Bescheid mit „Posten“: Nebenkosten-Tabelle unverändert', zeilen().length === vorher && !s.$('nk-posten').textContent.includes('Grundsteuer') && ![...s.$('nk-posten').querySelectorAll('input')].some((i) => i.value === 'Grundsteuer'));
    L.fuelle('vm', { felder: {}, posten: [] });
    ck('[lesen-nk] Vermieterbrief ohne Posten: Tabelle unverändert', zeilen().length === vorher);
    const n = L.fuelle('vm', { felder: {}, posten });
    const z = zeilen(), wert = (tr, i) => tr.querySelectorAll('input')[i];
    ck('[lesen-nk] Vermieterbrief: genau die 2 Posten eingetragen, gezählt', z.length === 2 && n >= 2 && wert(z[0], 0).value === 'Grundsteuer' && wert(z[0], 1).value === '1200' && wert(z[0], 2).value === '120' && wert(z[0], 3).checked && wert(z[1], 0).value === 'Müllabfuhr' && wert(z[1], 2).value === '80', [z.length, n]);
    ck('[lesen-nk] gelesene Werte gelb markiert, leere Felder nicht', wert(z[0], 0).classList.contains('pp-erkannt') && wert(z[0], 1).classList.contains('pp-erkannt') && !wert(z[1], 1).classList.contains('pp-erkannt') && wert(z[1], 2).classList.contains('pp-erkannt'));
    ck('keine Skriptfehler (Nebenkosten)', s.errors.length === 0, s.errors);
    s.w.close();
  }
  // ---------- Einfache Sprache in zusammengesetzten Texten ----------
  {
    const W = require('../src/lang/einfach/brief/brief.json').texte;
    const [k, v] = Object.entries(W).find(([a, b]) => b !== '=' && typeof b === 'string' && !/\{\d+\}/.test(a) && a.split(' ').length >= 4 && a !== b);
    const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start' });
    await K.warte(60);
    const E = s.w.PruefpaketEinfach;
    ck('Einfache-Sprache-Schnittstelle vorhanden', !!E && typeof E.setze === 'function');
    E.setze(true, s.$('v-briefe'));
    ck('[einfach-teile] ganzer Satz ersetzt', E.text(k) === v, E.text(k));
    ck('[einfach-teile] bekannter Satz am Anfang eines zusammengesetzten Textes ersetzt', E.text(k + ' Stand 12.12.2026.') === v + ' Stand 12.12.2026.', E.text(k + ' Stand 12.12.2026.'));
    ck('[einfach-teile] bekannter Satz in der Mitte ersetzt', E.text('Hinweis: ' + k + ' Ende') === 'Hinweis: ' + v + ' Ende');
    ck('[einfach-teile] unbekannter Text bleibt', E.text('Ganz anderer Text ohne Treffer hier') === 'Ganz anderer Text ohne Treffer hier');
    E.setze(false, s.$('v-briefe'));
    ck('[einfach-teile] ausgeschaltet: nichts ersetzt', E.text(k) === k);
    ck('keine Skriptfehler (Einfache Sprache)', s.errors.length === 0, s.errors);
    s.w.close();
  }
  ende();
})().catch((e) => { console.log('FAIL [kette-leeren] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
