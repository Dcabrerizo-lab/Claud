// Hilfe der Pflege-Ablauf-Tests (test/test-kette-pflege.js, test/test-kette-antraege.js): Pflegegrad-Einschätzung über die Knöpfe beantworten.
'use strict';
const P = require('../erweiterungen/pflege.js'); global.Pflege = global.Pflege || P; global.PflegeFragen = global.PflegeFragen || require('../erweiterungen/pflege-fragen.js');
const PA = require('../erweiterungen/pflege-assistent.js');
const fire = (w, el, type) => el.dispatchEvent(new w.Event(type, { bubbles: true })), txt = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
// Einschätzung über die Oberfläche beantworten. plan: { alter, monate, ink (0–3), bk (bool), m5 (Liste) }, stufen = Antwort je Kriterium
async function einschaetzen(A, stufen, plan) {
  const { w, $ } = A, box = () => $('pflegeAssist');
  const ant = Object.assign(PA.neu(), { alterJahre: String(plan.alter), alterMonate: plan.monate != null ? String(plan.monate) : '' });
  let schritte = 0, zurueckOk = null;
  for (let i = 0; i < 200; i++) {
    const s = PA.schritte(ant)[ant.pos];
    if (s.art === 'ergebnis') break;
    const b = box();
    if (s.art === 'alter') {
      b.querySelector('#pa-jahre').value = String(plan.alter); fire(w, b.querySelector('#pa-jahre'), 'input');
      if (plan.monate != null) b.querySelector('#pa-monate').value = String(plan.monate);
      b.querySelector('.es-weiter').click(); ant.pos++; schritte++; continue;
    }
    if (s.art === 'm5liste') {
      for (const id of plan.m5 || []) { const cb = b.querySelector(`input[data-m5="${id}"]`); cb.checked = true; fire(w, cb, 'change'); ant.m5Hilfe[id] = true; }
      b.querySelector('.es-weiter').click(); ant.pos++; schritte++; continue;
    }
    const knoepfe = [...b.querySelectorAll('.es-wahl .es-btn')];
    let i0;
    if (s.art === 'vor') { i0 = 0; ant.vor[s.m] = true; } else if (s.art === 'bk') { i0 = plan.bk ? 0 : 1; ant.bk = !!plan.bk; } else if (s.art === 'k4K') { i0 = 1; ant.k4K = false; } else if (s.art === 'ink') { i0 = plan.ink; ant.ink = i0; ant.inkontinenz = { harn: i0 === 1 || i0 === 3, stuhl: i0 === 2 || i0 === 3 }; } else if (s.art === 'm5') { i0 = 1; ant.m5Wahl[s.id] = 1; } else { i0 = stufen[s.id] != null ? stufen[s.id] : 0; ant.stufen[s.id] = i0; }
    if (!knoepfe[i0]) throw new Error('Kein Knopf ' + i0 + ' bei ' + JSON.stringify(s));
    knoepfe[i0].click(); ant.pos++; schritte++;
    // Zurück ohne Verlust: einmal mitten in Bereich 4 zurück, die gewählte Antwort ist markiert, dann weiter mit derselben Antwort
    if (zurueckOk == null && s.art === 'krit' && s.id === '4.3') {
      box().querySelector('.pa-zur').click();
      const an = [...box().querySelectorAll('.es-wahl .es-btn')].findIndex((x) => x.getAttribute('aria-pressed') === 'true');
      zurueckOk = an === i0 && /4 von 6/.test(txt(box().querySelector('.pa-wo')));
      box().querySelectorAll('.es-wahl .es-btn')[i0].click();
    }
  }
  return { schritte, zurueckOk };
}
module.exports = { einschaetzen };
