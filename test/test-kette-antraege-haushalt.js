// [kette-antraege-haushalt] Ein Haushalt, fünf Anträge hintereinander (Kindergeld, Wohngeld, Kinderzuschlag, Unterhaltsvorschuss, Jobcenter), SoLo Start in JSDOM, Rollen privat und Beratung:
//  - keine gemeinsame Frage zweimal, in jedem Antrag dieselben Namen, Geburtsdaten und dieselbe Anschrift
//  - danach Name und Anschrift einmal ändern: in allen fünf Anträgen neu, der alte Wert nirgends mehr, der Absender der Briefe auch
//  - schon gespeicherte Dateien sind nach der Änderung veraltet: Die App muss es sagen ([formular-stand])
// Aufruf: node test/test-kette-antraege-haushalt.js [privat|profi]   (vorher UMFANG=start node scripts/build.js)
'use strict';
const K = require('./kette-hilfe.js'), A = require('./kette-antraege-hilfe.js'), T = require('./profi-testlizenz.js'), { ck, ende } = K.pruefer('kette-antraege-haushalt'), { klick, knopf } = A, { bis, warte } = K;
const CHECK = { adults: 1, kids: 2, kidsU6: 1, kidsAlter: true, unterhaltFehlt: true, ek1Art: 'lohn', ek1Brutto: 1900, ek1Netto: 1450, miete: 850, heizkosten: 100, mietstufe: '3', vermoegen: 500, gebJahr: 1990, plz: '90419', bezug: {} };
const P = [{ vor: 'Maria', nach: 'Beispiel', geb: '04.05.1990' }, { vor: 'Leo', nach: 'Beispiel', geb: '14.03.2018' }, { vor: 'Mia', nach: 'Beispiel', geb: '02.11.2022' }], ANTRAEGE = ['kindergeld', 'wohngeld', 'kiz', 'uvg', 'ggeld'];
const ANTWORTEN = { gesamtmiete: '850', grundmiete: '650', nebenkosten: '100', heizkosten: '100', warmwasser: 'zentral', beziehung: 'leiblich', status: 'beantragen', beiMir: 'ja', staendig: 'ja', nichtHaushalt: 'nein', wohnt: 'ja' };
const GEMEINSAM = /^(person|familie|kasse|arbeit|brutto|heizung)\//, JC = { vor: 'vor', nach: 'nach', geb: 'geb', str: 'str', nr: 'nr', plz: 'plz', ort: 'ort', geburtsort: 'geburtsort', geburtsland: 'geburtsland', staat: 'staat' };
// Alles, was der Antrag enthält: gefangene Einträge für die Vordrucke oder das Blatt zum Abschreiben
async function inhalt(s, id) { const f = await A.fuellen(s, id === 'ggeld'); if (f.dateien.length) return JSON.stringify(f.dateien.map((x) => x.werte)); const b = knopf(s, /^Antrag ansehen|Blatt zum Abschreiben|Brief ansehen/, A.blatt(s)); if (b) klick(s, b); const d = knopf(s, 'Drucken', A.blatt(s)); if (d) klick(s, d); return A.blatt(s).textContent; }
async function lauf(rolle, lic) {
  const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start', html: rolle === 'profi' ? lic.html(K.roh('start')) : undefined }); await A.vorbereiten(s); if (rolle === 'profi') { await bis(() => s.$('plCode')); s.$('plCode').value = lic.gueltig; klick(s, s.$('plEinlesen')); await bis(() => s.w.SoloProfi.frei()); await bis(() => s.$('beratungBtn')); klick(s, s.$('beratungBtn')); }
  await A.check(s, CHECK); const gefragt = {}, alt = {}, ANTW = Object.assign({}, ANTWORTEN, { wohnArt: rolle === 'profi' ? 'miete' : 'eigentum' }); // Wohngeld einmal als Miet-, einmal als Lastenzuschuss
  for (const id of ANTRAEGE) {
    const t = rolle + '/' + id; await A.direkt(s, id); if (id !== 'kindergeld') ck(t + ': fragt nicht noch einmal, wer im Haushalt lebt', !/Wer lebt bei dir|Wer gehört zum Haushalt/.test(A.titel(s)) || ![...A.blatt(s).querySelectorAll('input')].some((e) => !e.value && /vor|nach|geb/.test(e.getAttribute('data-af-id') || e.getAttribute('data-aw') || '')), A.titel(s));
    const r = id === 'ggeld' ? A.jobcenter(s, P, null, { familie: ['ledig', 'Alle Kinder sind meine eigenen', 'beziehung:leiblich:1', 'beziehung:leiblich:2'], einnahmen: ['kindergeld:ja:1', 'kindergeld:ja:2', 'Kindergeld:0', 'Unterhalt:0'], lage: ['andereLeistung:0', 'andereLeistung:1', 'andereLeistung:2'], frueher: ['bezug3Jahre:0', 'bezug3Jahre:1', 'bezug3Jahre:2'] /* Unterhalt, Grundsicherungsgeld und die beantragte Sozialhilfe stehen schon in den anderen Anträgen: hier genauso antworten (src/leistungen-bekannt.js) */ }) : A.fragen(s, P, ANTW, 3); ck(t + ': bis zum Schluss', id === 'ggeld' ? /Dein Antrag ist vorbereitet|Fast fertig/.test(r.ende) : !!r.ende && !r.fehler.length, r);
    if (id !== 'ggeld' && id !== 'uvg') { // (Unterhaltsvorschuss fragt je Kind) „Meine Angaben“: eine Frage zum ganzen Haushalt steht nur einmal da, nicht je Person noch einmal
      const u = knopf(s, /Meine Angaben ansehen/, A.blatt(s)); if (u) klick(s, u); const da = {}, z = [...A.blatt(s).querySelectorAll('.aw-werte dt')].map((x) => x.textContent).filter((x) => /\?$/.test(x)); z.forEach((x) => { da[x] = (da[x] || 0) + 1; }); const mehr = Object.keys(da).filter((x) => da[x] > 1);
      ck(t + ': „Meine Angaben“ nennt jede Frage einmal', !!u && z.length > 2 && !mehr.length, [z.length, mehr.slice(0, 4)]); const f = knopf(s, 'Fertig', A.blatt(s)); if (f) klick(s, f); }
    const l = id === 'ggeld' ? r.gefragt.map((k) => k.split(':')).filter((k) => /^(haushalt|adresse|herkunft)$/.test(k[0]) && JC[k[1]]).map((k) => 'person/' + k[2] + '#' + JC[k[1]]) : r.gefragt.filter((k) => GEMEINSAM.test(k)).map((k) => k.replace('/wohnt#', '#'));
    const doppelt = l.filter((k) => gefragt[k]); ck(t + ': keine gemeinsame Frage zweimal', !doppelt.length, doppelt.map((k) => k + ' (schon in ' + gefragt[k] + ')')); l.forEach((k) => { gefragt[k] = gefragt[k] || id; });
    const w = alt[id] = await inhalt(s, id); ck(t + ': Name, Geburtsdatum, Anschrift', /Maria/.test(w) && /Beispiel/.test(w) && /04\.05\.1990/.test(w) && /Clarsbacher Straße/.test(w) && /67/.test(w) && /90419/.test(w), w.slice(0, 500)); if (id !== 'uvg') ck(t + ': Kinder', /Leo/.test(w) || /Mia/.test(w), w.slice(0, 400));
    ck(t + ': nichts Kaputtes', !/undefined|\[object|NaN/.test(w)); A.zu(s);
  }
  // Einmal ändern: neuer Nachname (Heirat) und neue Straße, beides im Jobcenter-Antrag; die Wohnung ist eine andere
  await A.direkt(s, 'ggeld'); s.w.Antragsweg.gehe('haushalt'); A.setzt(s, s.d.querySelectorAll('#aw [data-aw="nach"]')[0], 'Neumann'); klick(s, A.blatt(s).querySelector('.aw-weiter')); s.w.Antragsweg.gehe('adresse'); A.setzt(s, s.d.querySelector('#aw [data-aw="str"]'), 'Neuallee'); A.setzt(s, s.d.querySelector('#aw [data-aw="nr"]'), '9'); klick(s, A.blatt(s).querySelector('.aw-weiter'));
  A.zu(s); await A.gespeichert(s); ck(rolle + ': geändert gespeichert', /Neumann/.test(JSON.stringify(A.akte(s))) && /Neuallee/.test(JSON.stringify(A.akte(s))));
  ck(rolle + ': Absender: neuer Name, alte Anschrift bis zur Umzugsfrage', s.$('bs-name').value === 'Maria Neumann' && s.$('bs-anschrift').value === 'Clarsbacher Straße 67', [s.$('bs-name').value, s.$('bs-anschrift').value]);
  { await A.direkt(s, 'ggeld'); s.w.Antragsweg.gehe('wohnen'); const u = knopf(s, 'Ja, andere Wohnung', A.blatt(s)); ck(rolle + ': SoLo fragt, ob es eine andere Wohnung ist', !!u, A.blatt(s).textContent.slice(0, 200)); if (u) klick(s, u); await warte(5); A.zu(s); ck(rolle + ': danach neue Anschrift im Absender', s.$('bs-anschrift').value === 'Neuallee 9', s.$('bs-anschrift').value); }
  for (const id of ANTRAEGE) {
    const t = rolle + '/' + id + ' nach der Änderung'; await A.direkt(s, id); await K.warte(10); const hin = s.d.querySelector('#aw .aw-neu');
    ck(t + ': Hinweis, dass die gespeicherten Formulare neu nötig sind', !!hin && !hin.hidden && /Erstelle sie neu/.test(hin.textContent), hin && hin.textContent);
    if (id === 'ggeld') A.jobcenter(s, P, { grundmiete: '700' }); else { const r = A.fragen(s, P, Object.assign({}, ANTW, { str: 'Neuallee', nr: '9' }), 3); ck(t + ': wieder bis zum Schluss', !!r.ende && !r.fehler.length, [r.ende, r.fehler]); }
    const w = await inhalt(s, id); ck(t + ': neuer Name und neue Straße', /Neumann/.test(w) && /Neuallee/.test(w), w.slice(0, 600)); ck(t + ': alter Name der Person und alte Straße nirgends', !/Beispiel, Maria|Maria Beispiel|Clarsbacher/.test(w), (w.match(/.{60}(Beispiel, Maria|Maria Beispiel|Clarsbacher).{40}/) || [])[0]); ck(t + ': Kinder behalten ihren Namen', !/Neumann, Leo|Leo Neumann|Neumann, Mia|Mia Neumann/.test(w)); A.zu(s);
  }
  ck(rolle + ': keine Skriptfehler', !s.errors.length, s.errors.slice(0, 2)); s.w.close();
}
(async () => { const lic = await T.testLizenzen(); for (const r of process.argv[2] ? [process.argv[2]] : ['privat', 'profi']) await lauf(r, lic).catch((e) => ck(r + ': Abbruch', false, e.stack)); ende(); })();
