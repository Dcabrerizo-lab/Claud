// Fahrer für die Browser-Tests der Anträge: läuft IN der Seite (page.evaluate), beantwortet jede Frage des Fragen-Bildschirms über die Bedienelemente mit einer gültigen Zufallsantwort (test/fragen-lauf.js, zufall() der Tabelle)
// und prüft nach jeder Seite: kein kaputter Text, höchstens fünf Fragen, kein seitliches Scrollen, immer ein Weg weiter. → { ende, spaeter: [Seiten ohne gültige Antwort], seiten, fehler, gefragt: [Kennungen] }
'use strict';
/* global document, window, MouseEvent, Event, innerWidth, Antragsfragen */
function fahre(o) {
  let s = (o.start || 1) * 7919 >>> 0; const z = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  z.aus = (l) => l[Math.floor(z() * l.length)]; z.zahl = (a, b) => a + Math.floor(z() * (b - a + 1));
  const box = () => document.querySelector('#aw .aw'), $$ = (q, w) => [...(w || box()).querySelectorAll(q)], wert = (v, k) => (typeof v === 'function' ? v(k) : v), zwei = (n) => String(n).padStart(2, '0');
  const klick = (b) => { if (b) b.dispatchEvent(new MouseEvent('click', { bubbles: true })); }, mit = (attr, v) => $$('[' + attr + ']').find((x) => x.getAttribute(attr) === v), titel = () => (box().querySelector('h2') || {}).textContent || '';
  const tippe = (e, v) => { if (!e) return; e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
  const c = window.__awCtx, T = c.antraege[0], aus = { ende: '', spaeter: [], seiten: 0, fehler: [], gefragt: [], spur: [] }, mal = {};
  const name = (j) => String(((c.akte.personen || [])[j] || {}).vor || '').trim() || (j ? 'Diese Person' : 'Du');
  const kontext = (x) => { const i = x.person == null ? null : x.person; return { a: c.akte, privat: null, tag: c.tag(), land: c.land(), form: c.form(T.antrag), i, p: i == null ? null : c.akte.personen[i], x, name: i == null ? '' : name(i), namen: name }; };
  function antwort(q, k) {
    if (q.zufall) { const v = q.zufall(k, z); if (v !== undefined) return v; }
    if (q.art === 'jn') return z.aus(['ja', 'nein']); if (q.art === 'wahl' || q.art === 'person') { const w = wert(q.wahl, k) || []; return w.length ? z.aus(w)[0] : undefined; }
    if (q.art === 'mehr') { const w = (wert(q.wahl, k) || []).map((y) => y[0]), l = w.filter(() => z() < 0.25); return l.length ? l : [z.aus(w)]; }
    if (q.art === 'datum') return zwei(z.zahl(1, 28)) + '.' + zwei(z.zahl(1, 12)) + '.' + z.zahl(2015, 2026); if (q.art === 'monat') return zwei(z.zahl(1, 12)) + '.' + z.zahl(2024, 2027); if (q.art === 'betrag') return z.zahl(10, 900) + ',' + zwei(z.zahl(0, 99)); if (q.art === 'zahl') return String(z.zahl(1, 9));
    if (q.art === 'liste') { const l = []; for (let n = q.max === 1 ? 1 : z.zahl(1, 2); n; n--) { const e = {}; Object.keys(q.felder).forEach((f) => { const kk = Object.assign({}, k, { eintrag: e }); if (!q.felder[f].wenn || q.felder[f].wenn(kk)) e[f] = antwort(q.felder[f], kk); }); l.push(e); } return l; }
    return z.aus(['Muster', 'Beispiel', 'Neu']);
  }
  function eingeben(q, k, v, pfad) {
    if (v === undefined || v === null) return; const da = () => mit('data-af', pfad); if (!da()) return;
    if (v === 'weiss' && q.weiss) { if (mit('data-af-id', pfad + ':weiss').getAttribute('aria-pressed') !== 'true') klick(mit('data-af-id', pfad + ':weiss')); return; }
    if (/^(jn|wahl|person)$/.test(q.art)) { const b = mit('data-af-id', pfad + ':' + v); if (b && b.getAttribute('aria-pressed') !== 'true') klick(b); return; }
    if (q.art === 'mehr') { [].concat(v).forEach((x) => { const b = mit('data-af-id', pfad + ':' + x); if (b && b.getAttribute('aria-pressed') !== 'true') klick(b); }); return; }
    if (q.art === 'liste') {
      if (!v.length) { const b = mit('data-af-id', pfad + ':keine'); if (b && b.getAttribute('aria-pressed') !== 'true') klick(b); return; }
      v.forEach((e, i) => { if (!mit('data-af-zeile', pfad + '.' + i)) klick(mit('data-af-id', pfad + ':neu')); for (let r = 0; r < 2; r++) Object.keys(q.felder).forEach((f) => { if (e[f] !== undefined) eingeben(q.felder[f], Object.assign({}, k, { eintrag: e }), e[f], pfad + '.' + i + '.' + f); }); }); return;
    }
    const n = da().querySelector('input,textarea'); if (n.value !== String(v)) tippe(n, v);
  }
  // o.texte: jeden sichtbaren Text mitnehmen (Textknoten, aria-label, placeholder, title), für die Übersetzungs-Prüfung (test/test-antrag-sprache-browser.js)
  const gesehen = new Set(), sammle = () => { if (!o.texte) return; const w = document.createTreeWalker(document.querySelector('#aw'), 4); while (w.nextNode()) { const e = w.currentNode.parentElement; if (!e.closest('.aw-blatt, [data-nur-deutsch], [data-schon], .no-print, .aw-nurde, script, style, textarea')) gesehen.add(w.currentNode.nodeValue.replace(/\s+/g, ' ').trim()); } $$('[aria-label], [placeholder], [title]').forEach((e) => ['aria-label', 'placeholder', 'title'].forEach((x) => { if (e.getAttribute(x)) gesehen.add(e.getAttribute(x).trim()); })); aus.texte = [...gesehen]; };
  const pruefe = () => {
    sammle();
    const t = box().textContent, m = /.{0,50}(undefined|\bnull\b|\[object|NaN).{0,30}/.exec(t); if (m) aus.fehler.push('kaputter Text auf „' + titel() + '“: ' + m[0]);
    if ($$('.aw-fragen > .aw-frage').length > 5) aus.fehler.push('mehr als fünf Fragen: ' + titel()); if (!$$('.aw-unten button').length && !/^liste/.test(Antragsfragen.seite())) aus.fehler.push('kein Weg weiter: ' + titel());
    if (document.documentElement.scrollWidth > innerWidth) aus.fehler.push('seitlich scrollen: ' + titel() + ' (' + document.documentElement.scrollWidth + ')'); if (/\bAkte\b/.test(t)) aus.fehler.push('Wort „Akte“ sichtbar: ' + titel());
  };
  for (let i = 0; i < 220 && !aus.fehler.length; i++) {
    const seite = Antragsfragen.seite(); aus.seiten++; pruefe(); if (/^(schluss|liste)/.test(seite)) { aus.ende = titel(); return aus; }
    if (seite === 'haushalt') {
      c.akte.personen.forEach((p, j) => { const f = (o.personen || [])[j] || {}; ['vor', 'nach', 'geb'].forEach((x) => { const e = mit('data-af-id', 'haushalt.' + j + '.' + x); if (e && !e.value && f[x]) tippe(e, f[x]); }); }); for (let w = 0, j; w < 4 && (j = [...box().querySelectorAll('[data-aw-weniger] button')].find((b) => b.textContent === 'Ja, stimmt so')); w++) klick(j); /* weniger Personen als im Check: bestätigen ([haushalt-weniger]) */ klick(box().querySelector('.aw-weiter')); if (Antragsfragen.seite() === 'haushalt') { aus.fehler.push('Haushalt geht nicht weiter'); } continue;
    }
    if (/^ende/.test(seite)) { klick($$('button').find((x) => x.textContent === 'Etwas ändern') || box().querySelector('.aw-weiter')); continue; } // sonst führt der Hauptknopf zur Auswahl der Anträge
    if (/^angaben/.test(seite) || !$$('.aw-frage').length) { klick(box().querySelector('.aw-weiter')); continue; }
    // Zwei Seiten mit einem Widerspruch wechseln sich ab, solange niemand die falsche Antwort ändert: wie ein Mensch „Später“ tippen
    const sig = seite + titel(); mal[sig] = (mal[sig] || 0) + 1; if (mal[sig] > 6) { const b = $$('.aw-link').find((x) => x.textContent === 'Später'); if (!b) { aus.fehler.push('Schleife ohne „Später“: ' + titel()); return aus; } aus.spaeter.push('Schleife ' + titel()); klick(b); continue; }
    aus.spur.push(titel() + ' ' + $$('.aw-frage [data-af]').map((x) => x.getAttribute('data-af') + '=' + [...x.querySelectorAll('[aria-pressed="true"]')].map((y) => y.textContent)).join(' | ')); if (aus.spur.length > 8) aus.spur.shift();
    const vor = Antragsfragen.seite() + titel() + $$('.aw-frage [data-af]').map((x) => x.getAttribute('data-af')).join(); let gut = false;
    for (let versuch = 0; versuch < 14 && !gut; versuch++) {
      for (let runde = 0; runde < 4; runde++) Antragsfragen.offen(T).filter((e) => e.q && !e.x.weiter && mit('data-af', e.key)).forEach((e) => {
        const f = mit('data-af', e.key); if (!f) return; if (aus.gefragt.indexOf(e.key) < 0) aus.gefragt.push(e.key); const fest = (o.antworten || {})[e.x.id], k = kontext(e.x); let v; try { v = fest !== undefined && versuch < 3 ? fest : antwort(e.q, k); } catch (x) { aus.fehler.push('Antwort ' + e.key + ': ' + x.message); return; } eingeben(e.q, k, v, e.key);
      });
      pruefe(); if (aus.fehler.length) return aus; klick(box().querySelector('.aw-weiter')); gut = Antragsfragen.seite() + titel() + $$('.aw-frage [data-af]').map((x) => x.getAttribute('data-af')).join() !== vor || !$$('.aw-meldung:not(:empty)').length;
    }
    if (!gut) { aus.spaeter.push(titel() + ': ' + $$('.fehlt').map((x) => x.getAttribute('data-af')).join(' ')); const b = $$('.aw-link').find((x) => x.textContent === 'Später'); if (!b) { aus.fehler.push('Sackgasse: ' + titel()); break; } klick(b); }
  }
  if (!aus.ende && !aus.fehler.length) aus.fehler.push('kein Ende: ' + titel() + ' ' + aus.spur.slice(-3).join(' >> ')); return aus;
}
module.exports = { fahre };
