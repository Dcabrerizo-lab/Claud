// [pflege-27] Pflegereform 2027 eingepflegt (Pflegeneuordnungsgesetz, BR-Drs. 727/26, https://dserver.bundestag.de/brd/2026/0727-26.pdf; Bundesrat
// 18.12.2026, TOP 50; abgerufen 19.12.2026). Sollwerte aus dem Gesetzestext. Auftrag David 19.12.2026. Punktgrenzen und Beträge im Detail:
// test/test-pflege-referenz.js (unabhängige Referenz). Hier: Schalter, Karten, Netto, Texte, Oberfläche und die Kette Einschätzung → Bescheid → Widerspruch
// mit eingebautem Fehler und Gegenprobe. Aufruf: UMFANG=start node scripts/build.js && node test/test-pflege-27.js
'use strict';
const K = require('./kette-hilfe.js');
const R = require('../src/rules.js');
const fs = require('fs'), path = require('path');
const { ck, ende } = K.pruefer('pflege-27');
const karte = (s, heute, id) => R.evaluate(Object.assign({ adults: 1, kids: 0, gebJahr: 1990, vermoegen: 0, miete: 500 }, s, { heute })).results.find((x) => x.id === id);
const keys = (r) => r.tx.map((x) => x[0]), werte = (r, k) => (r.tx.find((x) => x[0] === k) || [])[1];
const ALT = 2026.95, NEU = 2027;

function regeln() {
  const g = R.RULES.pnog2027;
  ck('[pflege-27] Schalter ehrlich: beschlossen mit BR-Drs. 727/26 und 18.12.2026, nicht als verkündet', g.verkuendet === true ? /^BGBl\./.test(g.fundstelle) : g.beschlossen === true && g.drs === 'BR-Drs. 727/26' && g.bundesrat === '18.12.2026');
  ck('[pflege-27] gilt ab genau 2027,0, nicht davor', R.pf27(2027) && !R.pf27(2026.999));
  const an = R.RULES.pnog2027; R.RULES.pnog2027 = { ...an, beschlossen: false };
  ck('[pflege-27] Schalter aus: auch 2027 die alten Werte', !R.pf27(2027.5) && R.pflegeWerte(2027.5).entl === 131 && karte({ pflegegrad: '1' }, 2027.5, 'pflege').level === 'ja');
  R.RULES.pnog2027 = an;
  const a1 = karte({ pflegegrad: '1' }, ALT, 'pflege'), n1 = karte({ pflegegrad: '1' }, NEU, 'pflege'), e1 = karte({ pflegegrad: '1' }, 2028.5, 'pflege');
  ck('[pflege-27] Pflegegrad 1: 2026 sicher 131 € im Monat, 2027 nur „möglich“ (Bestand), ab Juli 2028 nicht mehr', a1.level === 'ja' && werte(a1, 'pflege.pg1').ent.eur === 131 && n1.level === 'vielleicht' && werte(n1, 'pflege.pg1neu').ent.eur === 393 && e1.level === 'nein' && karte({ pflegegrad: '1' }, 2028.4, 'pflege').level === 'vielleicht', [keys(a1), keys(n1), keys(e1)]);
  for (const [pg, geld, g28, verh] of [[2, 347, 356, 1100], [3, 599, 608, 1650], [4, 800, 809, 2375], [5, 990, 999, 3000]]) {
    const a = karte({ pflegegrad: String(pg) }, ALT, 'pflege'), n = karte({ pflegegrad: String(pg) }, NEU, 'pflege'), z = karte({ pflegegrad: String(pg) }, 2028, 'pflege');
    ck(`[pflege-27] Pflegegrad ${pg}: Pflegegeld 2026 und 2027 ${geld} €, 2028 ${g28} €; Entlastungsbetrag 393 € im Vierteljahr`, werte(a, 'pflege.pg2').geld.eur === geld && werte(n, 'pflege.pg2neu').geld.eur === geld && werte(n, 'pflege.pg2neu').ent.eur === 393 && werte(z, 'pflege.pg2neu').geld.eur === g28, [keys(a), keys(n)]);
    const p = karte({ pflegegrad: String(pg) }, NEU, 'pflegeplus'), q = karte({ pflegegrad: String(pg) }, ALT, 'pflegeplus');
    ck(`[pflege-27] Pflegegrad ${pg}: Überbrückungsbetrag 3.539 €, Verhinderungspflege höchstens ${verh} €; 2026 ohne Grenze`, werte(p, 'pflegeplus.budget27').betrag.eur === 3539 && werte(p, 'pflegeplus.budget27').verh.eur === verh && keys(q).includes('pflegeplus.budget') && keys(p).includes('pflegeplus.mittel27'), [keys(p), keys(q)]);
  }
  const alt = { pflegegrad: '3', gebJahr: 1950, einkommen: [{ art: 'rente', b: 1500, n: 1300, p: 1 }] };
  ck('[pflege-27] Pflegeperson im Rentenalter: ab 2027 hilft auch die Teilrente nicht mehr', keys(karte(alt, ALT, 'pflege')).includes('pflege.renteAlt') && keys(karte(alt, NEU, 'pflege')).includes('pflege.renteAlt27') && !keys(karte(alt, NEU, 'pflege')).includes('pflege.renteAlt'));
  // Beitrag Kinderlose 0,9 statt 0,6 (§ 55 Abs. 3): Lohn 3.000 € -> 9 € mehr; Rente 1.200 € -> 3,60 € mehr; mit Kindern und 2026 unverändert
  const sv = (h, o) => R.nettoLohn(3000, { stkl: 1, heute: h, ...o }).sv, nr = (h, o) => R.nettoRente(1200, { heute: h, ...o });
  ck('[pflege-27] Kinderlosen-Zuschlag 0,9: Lohn 3.000 € zahlt 9 € mehr, mit Kind nichts', Math.abs(sv(NEU, { kinderlos: true }) - sv(ALT, { kinderlos: true }) - 9) < 0.02 && Math.abs(sv(NEU, {}) - sv(ALT, {})) < 0.02, [sv(ALT, { kinderlos: true }), sv(NEU, { kinderlos: true })]);
  ck('[pflege-27] Kinderlosen-Zuschlag bei der Rente: 1.200 € zahlt 3,60 € mehr', Math.abs(nr(ALT, { kinderlos: true }) - nr(NEU, { kinderlos: true }) - 3.6) < 0.02 && nr(ALT) === nr(NEU), [nr(ALT, { kinderlos: true }), nr(NEU, { kinderlos: true })]);
  // Abhängigkeit: Wohngeld-Freibetrag ab Pflegegrad 3, Pflegegeld zählt weiter nicht als Einkommen
  ck('[pflege-27] Andere Karten: Grundsicherungsgeld mit Pflegegrad 3 im Januar 2027 wie im Dezember 2026', karte({ pflegegrad: '3' }, NEU, 'ggeld').level === karte({ pflegegrad: '3' }, ALT, 'ggeld').level);
}
function texte() {
  const L = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'src', 'lang', f), 'utf8'));
  for (const l of ['de', 'en', 'fr', 'tr', 'ar', 'fa', 'fa-AF', 'pl', 'ro', 'ru', 'uk', 'so', 'ps']) {
    const a = L(l + '.json'), p = L('pflege/' + l + '.json'), h = L('haushalt/' + l + '.json');
    const M = { 't.pflege.pg1neu': [/2026/, /2028/, /\{ent\}/], 't.pflege.pg1ende': [/2028/], 't.pflege.pg2neu': [/\{geld\}/, /\{pg\}/, /\{ent\}/], 't.pflege.renteAlt27': [/2027/, /Teilrente/], 't.pflegeplus.mittel27': [/\{wohn\}/, /\{verbrauch\}/, /25/], 't.pflegeplus.budget27': [/\{betrag\}/, /\{verh\}/, /\{pg\}/] };
    const P = { 'pfl.pi.verh.0.27': [/\{v2\}/, /\{v3\}/, /\{v4\}/, /\{v5\}/], 'pfl.pi.hilfs.0.27': [/25/], 'pfl.pi.heim.0.27': [/2026/], 'pfl.pi.entl.0.27': [/2028/], 'pfl.ui.erg.grenzen27': [/15/, /30/, /50/, /70/, /90/], 'pfl.ui.erg.grenzenKind27': [/15/, /30/, /50/, /70/], 'pfl.ui.erg.recht27': [/142b/], 'pfl.pu.einheit.quartal': [/./] };
    const fehlt = Object.entries(M).filter(([k, r]) => !r.every((x) => x.test(a[k] || ''))).concat(Object.entries(P).filter(([k, r]) => !r.every((x) => x.test(p[k] || '')))).map((x) => x[0]);
    if (/47[.,]5|12[.,]5/.test((p['pfl.ui.erg.grenzen27'] || '') + (p['pfl.ui.erg.grenzenKind27'] || ''))) fehlt.push('alte Grenzen');
    if (!/\{e\}/.test(h['hb.hw.pflege.d.27'] || '') || !/\{j\}/.test(h['hb.hw.pflege.d.27'] || '')) fehlt.push('hb.hw.pflege.d.27');
    if (/verkündet|Bundesgesetzblatt/.test(JSON.stringify([a['t.pflege.pg1neu'], p['pfl.ui.erg.recht27']]))) fehlt.push('als verkündet bezeichnet');
    ck(`[pflege-27] Texte ${l} vollständig, mit Werten`, fehlt.length === 0, fehlt);
  }
}
// App im Februar 2027
async function app(jahr) {
  const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start' }); await K.warte(80);
  const D = s.w.Date, t0 = new D(jahr + '-02-10T12:00:00Z').getTime();
  class F extends D { constructor(...a) { if (a.length) super(...a); else super(t0); } static now() { return t0; } }
  s.w.Date = F;
  return s;
}
async function oberflaeche() {
  for (const jahr of [2026, 2027]) {
    const s = await app(jahr), neu = jahr === 2027;
    s.w.eval("document.querySelector('#appnav [data-ansicht]')"); // Navigation da
    const P = s.w.eval('Pflege'), PA = s.w.eval('PflegeAssistent');
    const a = PA.neu(); Object.assign(a, { alterJahre: '80', alterMonate: '' }); [1, 2, 3, 4, 5, 6].forEach((m) => { a.vor[m] = m === 4 || m === 1; });
    Object.assign(a.stufen, { '4.1': 3, '4.2': 1, '1.1': 2 });
    const r = P.rechne(PA.eingabe(a, null));
    ck(`[pflege-27] Einschätzung ${jahr}: 12,5 Punkte → ${neu ? 'kein Pflegegrad' : 'Pflegegrad 1'}`, r.gesamt === 12.5 && r.pg === (neu ? 0 : 1) && r.recht27 === neu, [r.gesamt, r.pg, r.recht27]);
    s.w.__solo.set({ adults: 1, kids: 0, pflegegrad: '3', gebJahr: 1990, miete: '500', vermoegen: '0', bezug: {} }); await K.warte(50);
    const k = s.d.querySelector('[data-id="pflege"]'), kt = k ? k.textContent.replace(/\s+/g, ' ') : '';
    ck(`[pflege-27] Karte Pflege ${jahr}: ${neu ? '393 € im Vierteljahr' : '131 € im Monat'}`, neu ? /393 €/.test(kt) && /Vierteljahr/.test(kt) && !/131 €/.test(kt) : /131 €/.test(kt) && !/393 €/.test(kt), kt.slice(0, 300));
    ck(`[pflege-27] ${jahr}: keine Skriptfehler`, s.errors.length === 0, s.errors.slice(0, 2));
    s.w.close();
  }
}
// Kette: eigene Einschätzung → Gutachten/Bescheid (zu niedriger Pflegegrad) → Antragsdatum → Ergebnis → Widerspruch; Gegenprobe
async function kette() {
  const s = await app(2027), $ = s.$, setze = (id, v) => { const e = $(id); e.value = v; K.fire(s, e, 'input'); K.fire(s, e, 'change'); };
  const P = s.w.eval('Pflege');
  const start = s.w.PruefpaketPflege; ck('[pflege-27] Kette: Gutachten-Prüfung in der App vorhanden', !!start && !!$('pf-recht'));
  // Gutachten: Modul 4 12 Punkte, Modul 1 7 Punkte (sonst selbständig): alt 27,5 = Pflegegrad 2, neu 27,5 = Pflegegrad 1
  K.fire(s, $('pf-form'), 'input'); await K.warte(30);
  const soll = { '4.1': 3, '4.2': 3, '4.3': 3, '4.4': 3, '1.1': 3, '1.2': 3, '1.3': 1 };
  for (const k of P.KRITERIEN) { const f = $('pf-' + k.id); if (f) f.value = String(soll[k.id] || 0); }
  setze('pf-alter', '80'); setze('pf-pgb', '1'); await K.warte(30);
  const erg = () => K.sichtbar($('pf-erg'));
  ck('[pflege-27] Kette 1: ohne Antragsdatum kein Ergebnis, sondern die Frage danach', /Wann wurde der Antrag gestellt/.test(erg()) && !/Das sagt das Gutachten/i.test(erg()) && !$('pf-recht-box').hidden, erg().slice(0, 200));
  setze('pf-recht', 'alt'); await K.warte(30);
  ck('[pflege-27] Kette 2 (eingebauter Fehler: Antrag 2026, Bescheid nach neuen Grenzen): Pflegegrad 2, Bescheid nur 1', /Pflegegrad 2/.test(erg()) && /Im Bescheid steht aber nur Pflegegrad 1/.test(erg()), erg().slice(0, 400));
  setze('pf-recht', 'neu'); await K.warte(30);
  ck('[pflege-27] Kette 3 (Gegenprobe: Antrag 2027): Pflegegrad 1, passt zum Bescheid, Hinweis auf die neuen Grenzen und den Bestandsschutz', /Das passt zum Pflegegrad im Bescheid/.test(erg()) && /142b/.test(erg()) && !/aber nur Pflegegrad/.test(erg()), erg().slice(0, 400));
  ck('[pflege-27] Kette 3: Skala und Erklärung mit 15/30/50, nicht 12,5/27/47,5', /Ab 15 Punkten/.test($('pf-erg').textContent) && !/12,5 Punkten gibt es/.test($('pf-erg').textContent));
  // Opus-Prüfung 19.12.2026, Fund 6 und 9: immer fragen (auch wenn das Gutachten nach beiden Rechten denselben Grad hat); Bescheid 2026 schlägt „ab 2027“
  for (const k of P.KRITERIEN) { const f = $('pf-' + k.id); if (f) f.value = k.id === '4.1' || k.id === '4.2' ? '3' : k.id === '1.1' ? '3' : '0'; }
  setze('pf-recht', ''); setze('pf-datum', '2027-01-15'); await K.warte(30);
  ck('[pflege-27] Bescheid Januar 2027 ohne Antragsdatum: immer erst die Frage', /Wann wurde der Antrag gestellt/.test(erg()), erg().slice(0, 200));
  setze('pf-recht', 'neu'); setze('pf-datum', '2026-12-20'); await K.warte(30);
  ck('[pflege-27] Bescheid von 2026: Frage ausgeblendet, altes Recht trotz früherer Wahl „ab 2027“', $('pf-recht-box').hidden && !/142b/.test(erg()), erg().slice(0, 300));
  for (const k of P.KRITERIEN) { const f = $('pf-' + k.id); if (f) f.value = String(soll[k.id] || 0); }
  setze('pf-recht', ''); setze('pf-datum', '2026-12-20'); await K.warte(30);
  ck('[pflege-27] Kette 4: Bescheid von Dezember 2026 → altes Recht ohne Nachfrage', /Pflegegrad 2/.test(erg()) && !/Wann wurde der Antrag gestellt/.test(erg()), erg().slice(0, 200));
  setze('pf-name', 'Erika Muster'); setze('pf-kasse', 'Pflegekasse Muster'); $('pf-wid-mach').click(); await K.warte(50);
  const w = $('pf-wid-text'), wt = w ? (w.value || w.textContent) : '';
  ck('[pflege-27] Kette 5 (Widerspruch): Schreiben mit Datum des Bescheids', /Widerspruch/.test(wt) && /20\.12\.2026|20\. Dezember 2026/.test(wt), wt.slice(0, 300));
  ck('[pflege-27] Kette: keine Skriptfehler', s.errors.length === 0, s.errors.slice(0, 2));
  s.w.close();
}
// --regeln: nur die Rechenteile, ohne gebaute App (Mutationstest, tools/mutationstest.js)
(async () => { regeln(); if (process.argv.includes('--regeln')) return ende(); texte(); await oberflaeche(); await kette(); ende(); })().catch((e) => { console.log('FAIL [pflege-27] Abbruch: ' + (e && e.stack)); process.exit(1); });
