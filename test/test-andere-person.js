// „Ist das eine andere Person?“ Die ausdrückliche Antwort gilt immer, Marke [andere-person] (Prüfer-Fund 27.12.2026: Konto, Steuer-ID und Rentennummer liegen getrennt und blieben nach „andere Person“ stehen, wenn das Geburtsdatum gleich oder leer war).
//   Jeder Weg, auf dem gefragt wird, in beide Richtungen: „andere Person“ → nichts Altes im Vordruck, als Vorschlag, auf dem Bildschirm oder in der Weitergabe; „dieselbe Person“ → alles bleibt. Aufruf: node test/test-andere-person.js
'use strict';
const path = require('path'), SRC = path.join(__dirname, '../src'), src = (n) => require(path.join(SRC, n)), { JSDOM } = require('jsdom'), dom = new JSDOM('<!DOCTYPE html><div id="z"></div>'); global.window = dom.window; global.document = dom.window.document; dom.window.scrollTo = () => {}; dom.window.HTMLElement.prototype.scrollIntoView = () => {};
const A = src('akte.js'), Z = src('akte-auszug.js'), PS = src('personen-stand.js'), AN = src('akte-anlagen.js'), AW = src('antragsweg.js'), AK = src('antrag-konto.js'), V = src('fragen/verzeichnis.js'), FB = src('fragen-bekannt.js'), TAG = '2026-12-25', kopie = (x) => JSON.parse(JSON.stringify(x)), w = document.getElementById('z');
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [andere-person] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 400))); } };
const IBAN = 'DE89370400440532013000', STEUER = '86095742719', RV = '15070649C103', KGNR = '123FK456789', SPUR = /DE89|89370400440532013000|86095742719|86 ?095 ?742 ?719|15070649C103|123FK456789|SPUR|"km":"77"/, NEU = '02476291358';
const M = (vor, nach, geb) => ({ vor, nach, geb }), WECHSEL = [['gleiches Datum', M('Leo', 'Beispiel', '04.05.1990'), M('Lea', 'Beispiel', '04.05.1990')], ['leeres Datum', M('Mira', 'Beispiel', ''), M('Jan', 'Kraus', '')], ['Datum erst jetzt', M('Mira', 'Beispiel', ''), M('Jan', 'Kraus', '03.03.1985')], ['Datum fehlt jetzt', M('Mira', 'Beispiel', '04.05.1990'), M('Jan', 'Beispiel', '')], ['Vater und Sohn', M('Karl', 'Müller', '01.01.1960'), M('Karl', 'Müller', '02.02.1990')], ['alles anders', M('Mira', 'Beispiel', '04.05.1990'), M('Jan', 'Kraus', '03.03.1985')]];
const TAB = ['kindergeld', 'kinderzuschlag'].map((x) => src('fragen/' + x + '.js')), J = src('fragen/anlagen.js');
// Akte mit der alten Person auf Karte i, alles eingetragen; dann steht der neue Name da
const bau = (i, alt, neu) => {
  const p = (rolle, m) => Object.assign({ rolle, jn: {}, staat: 'deutsch', familienstand: 'ledig' }, m), l = [p('ich', M('Eva', 'Fest', '09.09.1980')), p('partner', M('Tom', 'Fest', '08.08.1981')), p('kind', M('Ida', 'Fest', '07.07.2015'))]; Object.assign(l[0], { str: 'Weg', nr: '4', plz: '10115', ort: 'Berlin' }); Object.assign(l[i], alt);
  const a = A.kennungen({ v: 1, autos: [], vermoegen: { konto: 'ja' }, personen: l }), q = l[i]; Object.assign(q, { arbeit: 'ja', fahrt: { km: '77', wie: ['kfz'], tage: '5' }, versicherungen: ['kfz'], ekFuer: A.wer(q) }); q.jn.fahrtkosten = 'ja'; a.besitz = { konto: [{ wem: q.id, fuer: A.wer(q), art: 'SPUR Giro', wert: '5' }] }; l[2].kg = { status: 'beantragen', zuMir: 'leiblich' }; l[2].kiz = { status: 'beantragen' };
  TAB.forEach((T) => T.lauf(a)); AN.ablage(a, i, 'SV', TAG).privat = 'ja'; const pr = { personen: {} }; pr.personen[q.id] = { steuer: STEUER, rv: RV, kgnr: KGNR, geschlecht: 'w', fuer: A.wer(q) }; if (!i) Object.assign(pr, { iban: IBAN, inhaber: '', fuer: A.wer(q) }); Object.assign(q, neu); return { a, pr, q, i };
};
const ueberall = (x) => {
  const a = x.a, aus = [['Hauptantrag', a.personen.map((_, i) => ['HA', 'WEP', 'KI', 'EK', 'VM'].map((v) => A.eintraege(a, v, i, TAG).concat(A.privatEintraege(a, kopie(x.pr), v, i, TAG))))], ['Weitergabe', [Z.auszug(a, true, true), Z.privatAuszug(x.pr, a)]]];
  ['kindergeld', 'kinderzuschlag', 'wohngeld', 'sozialhilfe', 'unterhaltsvorschuss', 'bildung', 'elterngeld', 'bafoeg'].forEach((t) => { const N = V.fuer(src('fragen/' + t + '.js')), e = { a, privat: kopie(x.pr), tag: TAG, land: 'NI', form: 'H' }; aus.push([t, N.formulare(e).map((f) => { try { return f.vordruck ? N.eintraege(e, f) : N.blatt(e); } catch (_) { return []; } })]); });
  aus.push(['Vorschlag', a.personen.map((p, i) => ['kinderzuschlag:aus', 'sozialhilfe:alle:versicherung'].map((id) => FB.vorschlaege({ a, privat: kopie(x.pr), tag: TAG, land: 'HE', i, p, x: {} }, id.split(':')[0], id.slice(id.indexOf(':') + 1))))]); return aus;
};
const knopf = (re) => [...w.querySelectorAll('button')].filter((b) => re.test(b.textContent.trim()))[0], klick = (b) => b && b.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
const ctx = (x) => ({ akte: x.a, tag: () => TAG, vorgang: () => 'A', speichern: () => {}, speichernPrivat: (p) => { x.pr = kopie(p || { personen: {} }); }, privat: kopie(x.pr), pdf: { lib: () => Promise.resolve({}), vordruck: () => Promise.resolve(null), ausgeben: () => {} } });
const best = A.bestaetigt, kk = (x) => ({ a: x.a, p: x.q, i: x.i, x: { id: 'personGewechselt', person: x.i }, namen: () => '' });
const WEGE = {
  'Kindergeld, Kinderzuschlag (gemeinsame Frage)': (x, anders) => { PS.frage().setz(kk(x), anders ? 'ja' : 'nein'); return true; },
  'Jobcenter, weitere Anlagen': (x, anders) => { AN.dieselbePerson(x.a, x.i, !anders); return true; },
  'Jobcenter, Arbeitsweg': (x, anders) => { AW.oeffnen(w, ctx(x), 'arbeit'); const b = w.querySelector('[data-aw-ek]') && knopf(anders ? /^Nein, eine andere Person$/ : /^Ja, dieselbe Person$/); if (!b) return false; klick(b); return true; },
  'Jobcenter, Karte Konto und Nummern': (x, anders) => { A.bestaetigt = () => true; AW.oeffnen(w, ctx(x), 'paket'); A.bestaetigt = best; let da = false; for (let s = 0; s < 3; s++) { const b = knopf(anders ? /^Nein, eine andere Person$/ : /^Ja, gehört noch dazu$/); if (!b) break; da = true; A.bestaetigt = () => true; klick(b); A.bestaetigt = best; } return da; },
  'Seite Konto und Nummern (alle Anträge)': (x, anders) => { AK.zeigen(w, { akte: x.a, privat: x.pr, brauch: { konto: true, steuer: [0, 1, 2] }, speichern: (p) => { x.pr = kopie(p || { personen: {} }); }, antwort: (p, gleich) => PS.antworte(x.a, p.id, !gleich), fertig: () => {} }); if (/86095742719|DE89/.test([...w.querySelectorAll('input')].map((y) => y.value).join()) && A.passung(A.wer(x.alt), x.q) === 'unklar') ck('Seite Konto: vor der Antwort nichts zeigen', false); const b = knopf(anders ? /^Nein, eine andere Person$/ : /^Ja, gehört noch dazu$/); klick(b); return !!b; }
};
let gefragt = 0;
for (const [fall, alt, neu] of WECHSEL) for (const i of [0, 1]) for (const weg of Object.keys(WEGE)) for (const anders of [true, false]) {
  const x = bau(i, alt, neu), t = weg + ', ' + fall + ', Karte ' + (i + 1) + ', ' + (anders ? 'andere' : 'dieselbe') + ' Person: '; x.alt = alt; const vor = kopie(x.pr); if (!WEGE[weg](x, anders)) continue; /* dieser Weg fragt hier nicht */ gefragt++;
  if (anders) {
    ueberall(x).forEach(([wo, l]) => ck(t + wo + ' ohne Altes', !SPUR.test(JSON.stringify(l)), JSON.stringify(l).match(/.{40}(DE89|8609574|15070649|123FK|SPUR|"km").{10}/)));
    x.pr = vor; ck(t + 'auch der alte Speicher zählt nicht mehr', !SPUR.test(JSON.stringify(A.privatPassend(x.a, kopie(vor)))) && !A.privatPassend(x.a, kopie(vor), true).personen[x.q.id]); Object.assign(x.q, alt); ck(t + 'auch nicht, wenn der alte Name wieder dasteht', !SPUR.test(JSON.stringify([A.privatPassend(x.a, kopie(vor)), Z.privatAuszug(vor, x.a)]))); Object.assign(x.q, neu);
    // Neu Eingetragenes gehört der neuen Person und bleibt, auch nach Speichern und Weitergabe
    const p2 = { personen: {} }; p2.personen[x.q.id] = { steuer: NEU, fuer: A.wer(x.q) }; const b = JSON.parse(JSON.stringify(x.a)), c = Z.auszug(b, true, true); ck(t + 'neue Nummern bleiben', !!A.privatPassend(b, kopie(p2)).personen[x.q.id] && !!Z.privatAuszug(p2, b).personen[x.q.id] && !!A.privatPassend(c, Z.privatAuszug(p2, b)).personen[x.q.id]);
    // Die Karte wird danach geleert (alles außer Name und Rolle) und noch einmal wechselt der Mensch: Nummern aus der Zeit dazwischen gelten auch nicht
    const q = x.a.personen[i]; Object.keys(q).forEach((k) => { if (!/^(id|rolle|vor|nach|geb)$/.test(k)) delete q[k]; }); q.jn = {}; A.menschNeu(x.a, q); ck(t + 'zweiter Wechsel', !A.privatPassend(x.a, kopie(p2)).personen[q.id] && !A.privatPassend(x.a, kopie(vor)).personen[q.id]);
  } else {
    const p = A.privatPassend(x.a, kopie(x.pr)), z = Z.privatAuszug(x.pr, x.a); ck(t + 'Konto und Nummern bleiben', p.personen[x.q.id].steuer === STEUER && p.personen[x.q.id].rv === RV && z.personen[x.q.id].steuer === STEUER && (i || (p.iban === IBAN && z.iban === IBAN)), [p, z]);
    const e = JSON.stringify(ueberall(x)); ck(t + 'im Vordruck und in der Weitergabe', /86 ?095 ?742 ?719/.test(e) && /"km":"77"/.test(e) && /SPUR Giro/.test(e) && (i || /DE89/.test(e)), e.slice(0, 100)); ck(t + 'keine zweite Rückfrage', A.ekLage(x.q) === 'gleich');
  }
}
ck('Test prüft etwas', gefragt > 70, gefragt);
{ const x = bau(1, WECHSEL[0][1], WECHSEL[0][2]); ck('Frage noch offen: nichts Altes im Vordruck oder in der Weitergabe', !SPUR.test(JSON.stringify(ueberall(x))), JSON.stringify(ueberall(x)).match(/.{60}(8609574|15070649|123FK|SPUR|"km").{10}/)); ck('Frage noch offen: nichts gelöscht', x.pr.personen.p2.steuer === STEUER && x.q.fahrt.km === '77'); }
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (andere-person)' : 'Andere Person: alle ' + n + ' Prüfungen bestanden (' + gefragt + ' Antworten)'); process.exit(rot ? 1 : 0);
