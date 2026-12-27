// Zufallsreise über den Fragen-Bildschirm: tippt wie ein Mensch, prüft nach jedem Schritt (kein kaputter Text, höchstens fünf Fragen, immer ein Weg weiter). → '' oder Fehlertext
'use strict';
const { zufall, textfunde } = require('./fragen-lauf.js');
function bediene(o) {
  const { F, w, win, A } = o, z = zufall(o.start * 7919), klick = (e) => e.dispatchEvent(new win.MouseEvent('click', { bubbles: true })), titel = () => (w.querySelector('h2') || {}).textContent || '', spur = [];
  const p = (rolle, vor, geb) => ({ rolle, jn: {}, vor, nach: 'Beispiel', geb }), a = A.kennungen({ v: 1, zaehler: 0, autos: [], vermoegen: {}, personen: [p('ich', 'Mira', '04.05.1990')].concat(z() < 0.5 ? [p('partner', 'Ayşe', '01.02.1988')] : [], z() < 0.8 ? [p('kind', 'Leo', '14.03.2018')] : [], z() < 0.4 ? [p('kind', 'Mia', '02.11.2008')] : []) });
  // Jedes vierte Mal leben die Kinder nicht hier (Antwort aus dem Kindergeld): Anträge, die ein Kind im Haushalt brauchen, dürfen nicht stecken bleiben
  if (o.start % 4 === 0) a.personen.forEach((x, i) => { if (x.rolle === 'kind') { if (i % 2) x.kg = { status: 'beantragen', beiMir: 'nein' }; else x.lebtWoanders = true; } });
  // „Weiter“ muss immer sichtbar etwas tun: andere Seite, anderer Inhalt oder eine Meldung (Fund 25.12.2026: Knopf ohne jede Reaktion)
  // Verglichen wird, was der Mensch sieht: laufende ids ändern sich bei jedem Zeichnen und wären keine Reaktion
  const bild = () => w.innerHTML.replace(/ (id|for|name|aria-(labelledby|describedby|controls))="[^"]*"/g, '');
  const weiter = () => { const vor = bild(), t = titel(); klick(w.querySelector('.aw-weiter')); if (!fehler && bild() === vor && ![...w.querySelectorAll('.aw-meldung')].some((x) => x.textContent.trim())) fehler = '„Weiter“ ohne Reaktion auf „' + t + '“'; };
  let fehler = ''; const pruefe = () => { const t = w.textContent; w.querySelectorAll('.aw-fragen legend, .aw-fragen label').forEach((x) => bediene.funde.push(...textfunde(x.textContent))); w.querySelectorAll('h2, h3, p, li, dt, dd, .aw-chip').forEach((x) => { if (!x.querySelector('p,li,button,input')) bediene.funde.push(...textfunde(x.textContent, 'hilfe')); }); if (/undefined|\bnull\b|\[object|NaN|=>|function ?\(/.test(t)) fehler = 'kaputter Text auf „' + titel() + '“: ' + (/.{0,60}(undefined|\bnull\b|\[object|NaN|=>|function ?\().{0,40}/.exec(t) || [''])[0]; if (/als vorher\?|derselbe Mensch wie beim letzten Mal/.test(t)) fehler = 'Personenfrage, obwohl niemand überschrieben wurde, auf „' + titel() + '“'; if (w.querySelectorAll('.aw-fragen > .aw-frage').length > 5) fehler = 'mehr als fünf Fragen auf „' + titel() + '“'; if (!w.querySelector('.aw-unten button, .aw-karte button')) fehler = 'kein Weg weiter auf „' + titel() + '“'; };
  try {
    F.oeffnen(w, { akte: a, antraege: o.T, tabellen: o.andere, tag: () => o.tag, land: () => o.land || '', vorgang: () => 'A', speichern: () => {}, privat: null, speichernPrivat: () => {}, pdf: {} }); pruefe();
    let umbau = o.umbau ? 3 : 0;
    for (let i = 0; i < 200 && !fehler; i++) {
      // Zwischendurch zieht jemand aus oder ein: nie leerer Bildschirm, nie Antworten einer anderen Person
      if (umbau && i > 2 && z() < 0.12) {
        umbau--; F.gehe('haushalt'); const weg = [...w.querySelectorAll('.aw-link')].filter((b) => b.textContent === 'Entfernen'), vorher = a.personen.map((x) => x.id + JSON.stringify(x));
        if (weg.length && z() < 0.7) { const n = z.zahl(0, weg.length - 1), id = a.personen[n + 1].id; klick(weg[n]); klick([...w.querySelectorAll('.aw-link')].find((b) => /Wirklich/.test(b.textContent))); if (a.personen.some((x) => x.id === id)) fehler = 'falsche Person entfernt'; if (JSON.stringify([a.fragenEntwurf || 0, a.gefragt || 0]).includes('"' + id + '"') || JSON.stringify(a.fragenEntwurf || 0).includes('"@' + id + '"')) fehler = 'Reste der entfernten Person ' + id; }
        else { klick([...w.querySelectorAll('.aw-plus')].find((b) => b.textContent === '+ Kind')); const l = w.querySelectorAll('[data-af-id^="haushalt."]'); [['Neu' + i, 3], ['Beispiel', 2], ['01.02.2019', 1]].forEach(([v, n]) => { const f = l[l.length - n]; f.value = v; f.dispatchEvent(new win.Event('input', { bubbles: true })); }); }
        if (vorher.length < a.personen.length && !vorher.every((x) => a.personen.some((y) => y.id + JSON.stringify(y) === x || x.startsWith(y.id)))) fehler = 'andere Person verändert'; pruefe(); if (z() < 0.5) { for (let k = 0; k < 4; k++) { F.zurueck(); if (!w.querySelector('h2')) fehler = 'leerer Bildschirm nach Zurück'; } } if (F.seite() === 'haushalt') weiter(); pruefe(); continue;
      }
      const t = titel(), s = F.seite(); spur.push(t); if (/^(schluss|liste|ende)/.test(s)) break;
      if (/^angaben|^haushalt$/.test(s)) { weiter(); pruefe(); if (F.seite() === s && s === 'haushalt' && !fehler) { weiter(); pruefe(); if (F.seite() !== s) continue; const sp = [...w.querySelectorAll('.aw-link')].find((b) => b.textContent === 'Später'); if (sp) klick(sp); } continue; }
      if (z() < 0.85) for (let r = 0; r < 3; r++) for (const d of [...w.querySelectorAll('.aw-fragen [data-af]')].map((x) => x.getAttribute('data-af'))) {
        const f = [...w.querySelectorAll('[data-af]')].find((x) => x.getAttribute('data-af') === d); if (!f) continue; if (f.classList.contains('aw-zeilen')) continue;
        if (f.tagName === 'FIELDSET') { if (f.querySelector('[aria-pressed="true"]') && !f.closest('.aw-streit')) continue; const b = [...f.querySelectorAll('.aw-chip')]; if (b.length) klick(z.aus(b)); } else { const n = f.querySelector('input,textarea'); if (n.value) continue; n.value = n.placeholder === 'TT.MM.JJJJ' ? '0' + z.zahl(1, 9) + '.0' + z.zahl(1, 9) + '.' + z.zahl(2015, 2027) : n.placeholder ? '0' + z.zahl(1, 9) + '.2027' : n.getAttribute('inputmode') ? String(z.zahl(1, 900)) : 'Muster'; n.dispatchEvent(new win.Event('input', { bubbles: true })); } pruefe();
      }
      if (fehler) break; const vor = F.seite(); weiter(); pruefe(); if (/noch weitere Punkte/.test((w.querySelector('.aw-meldung') || {}).textContent || '')) { if (w.querySelector('[data-af-verborgen="mehr"]')) fehler = 'Punkte bleiben verborgen'; weiter(); pruefe(); } if (F.seite() === vor && titel() === t && w.querySelector('.aw-meldung:not(:empty)')) { const sp = [...w.querySelectorAll('.aw-link')].find((b) => b.textContent === 'Später'); if (!sp) { fehler = 'Sackgasse auf „' + t + '“'; break; } klick(sp); pruefe(); }
      if (z() < 0.05) F.zurueck();
    }
    if (!fehler && !/^(schluss|liste|ende)/.test(F.seite())) fehler = 'kein Ende nach 200 Schritten: ' + spur.slice(-6).join(' > ');
    if (!fehler && F.seite() === 'liste') { klick(w.querySelector('.aw-karte .aw-chip')); pruefe(); }
    if (!fehler) { const b = [...w.querySelectorAll('.aw-unten button')].find((x) => /Blatt/.test(x.textContent)); if (b) { klick(b); pruefe(); } }
  } catch (e) { fehler = e.stack.split('\n').slice(0, 4).join(' | ') + ' (auf „' + titel() + '“)'; }
  return fehler ? fehler + ' [Lauf ' + o.start + ', ' + o.T.map((t) => t.antrag).join('+') + ', ' + (o.land || '–') + ']' : '';
}
bediene.funde = [];
module.exports = { bediene };
