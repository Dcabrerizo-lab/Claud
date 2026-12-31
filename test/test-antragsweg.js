// Geführter Antragsweg (src/antragsweg.js), Marke [antragsweg]: ganzer Ablauf in JSDOM, vom leeren Haushalt bis zu den Formularen.
// Aufruf: node test/test-antragsweg.js
'use strict';
const path = require('path');
const { JSDOM } = require('jsdom');
const SRC = path.join(__dirname, '..', 'src');
const A = require(path.join(SRC, 'akte.js')), W = require(path.join(SRC, 'antragsweg.js'));
let n = 0, fails = 0;
const ck = (name, c, x) => { n++; if (!c) { fails++; console.log('FAIL [antragsweg] ' + name + (x === undefined ? '' : ' -> ' + JSON.stringify(x).slice(0, 400))); } };
const dom = new JSDOM('<!doctype html><html lang="de"><body><main id="w"></main></body></html>'); global.document = dom.window.document;
const d = dom.window.document, w = d.getElementById('w'), $ = (s) => w.querySelector(s), alle = (s) => [...w.querySelectorAll(s)];
const klick = (e) => e.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
const knopf = (t, in1) => [...(in1 || w).querySelectorAll('button')].find((b) => b.textContent === t);
const setze = (f, v, i) => { const e = alle(`[data-aw="${f}"]`)[i || 0]; e.value = v; e.dispatchEvent(new dom.window.Event('input', { bubbles: true })); };
const chip = (f, t) => klick(knopf(t, $(`[data-aw-frage="${f}"]`))), waehle = (f, t) => klick(knopf(t, $(`[data-aw-wahl="${f}"]`))), weiter = () => klick($('.aw-weiter')), titel = () => $('h2').textContent;
const TAG = '2027-01-15'; let gesichert = 0;
const ctx = (akte, mehr) => Object.assign({ akte, tag: () => TAG, vorgang: () => 'A', speichern: () => { gesichert++; }, pdf: { lib: () => Promise.resolve({}), vordruck: () => Promise.resolve(null), ausgeben: () => {} } }, mehr);

const FRAGEN = [...A.JN, ...A.EKJN, ...A.VMJN].map((x) => x[0]);
ck('jede Frage der Akte hat einen Text, jede Einnahme auch', FRAGEN.every((x) => W.FRAGE[x]) && A.EINNAHMEN.every((x) => W.EIN[x]));

const akte = A.leer(); W.oeffnen(w, ctx(akte));
ck('leer: beginnt beim Haushalt', titel() === 'Wer gehört zum Haushalt?');
weiter();
ck('leer weiter: bleibt, nennt die Lücke, markiert Felder', titel() === 'Wer gehört zum Haushalt?' && /fehlen noch/.test($('.aw-meldung').textContent) && alle('[aria-invalid]').length === 3);
setze('vor', 'Mira'); setze('nach', 'Beispiel'); setze('geb', '04.05.1990'); klick(knopf('+ Kind')); setze('vor', 'Leo', 1); setze('nach', 'Beispiel', 1); setze('geb', '14.03.2018', 1); weiter();
ck('nach dem Haushalt: Anschrift; jede Eingabe wird gesichert', titel() === 'Wo wohnst du?' && gesichert > 8);
setze('str', 'Musterweg'); setze('nr', '4'); setze('plz', '91054'); setze('ort', 'Musterstadt');
ck('Seite mit Ja/Nein: Knopf sagt, was er bedeutet, und steht am Seitenende', $('.aw-weiter').textContent === 'Weiter, sonst trifft nichts zu' && $('.aw-unten').classList.contains('ende'));
ck('ohne Weiter ist nichts mit „nein“ beantwortet', !akte.personen[0].jn.betreuer);
weiter();
ck('Weiter = ausdrücklich „nein“ für alle nicht angetippten', akte.personen[0].jn.betreuer === 'nein' && akte.personen[1].jn.betreuer === 'nein');
setze('geburtsort', 'Fürth'); setze('geburtsland', 'Deutschland'); setze('staat', 'deutsch'); setze('geburtsort', 'Erlangen', 1); setze('geburtsland', 'Deutschland', 1); setze('staat', 'deutsch', 1); weiter();
ck('deutsche Staatsangehörigkeit: keine Seite „Aufenthalt“', titel() === 'Familienstand'); waehle('familienstand', 'ledig'); waehle('beziehung', 'Mein leibliches oder adoptiertes Kind'); weiter();
ck('Arbeitsfähigkeit umgekehrt gefragt', /weniger als 3 Stunden/.test($('[data-aw-frage="erwerbsfaehig"]').textContent)); ck('Folgerungen sind sichtbar angetippt', knopf('Mira', $('[data-aw-frage="alleinerziehend"]')).getAttribute('aria-pressed') === 'true' && knopf('Leo', $('[data-aw-frage="schueler"]')).getAttribute('aria-pressed') === 'true' && knopf('Leo', $('[data-aw-frage="elternteilAussen"]')).getAttribute('aria-pressed') === 'true'); weiter();
ck('Vergessen heißt nie „kann nicht arbeiten“', akte.personen[0].jn.erwerbsfaehig === 'ja');
weiter(); setze('kasse', 'Musterkasse'); klick(knopf('Alle wie Mira')); weiter();
ck('weder gesetzlich noch anders versichert: Widerspruch wird gezeigt, Seite bleibt', titel() === 'Krankenkasse' && /passen nicht zusammen/.test($('.aw-meldung').textContent)); chip('gesetzlich', 'Mira'); chip('gesetzlich', 'Leo'); weiter();
chip('arbeit', 'Mira'); ck('Arbeit angetippt: Felder für den Arbeitgeber erscheinen', !!$('[data-aw="ag"]')); setze('ag', 'Bäckerei Beispiel'); setze('agStr', 'Marktplatz'); setze('agNr', '1'); setze('agPlz', '91054'); setze('agOrt', 'Musterstadt'); waehle('lohnMonat', 'Im selben Monat'); weiter();
ck('jetzt angestellt: Frage nach den letzten 5 Jahren schon beantwortet', akte.personen[0].jn.angestellt5Jahre === 'ja'); chip('Kindergeld', 'Mira'); weiter(); weiter();
ck('Wohnung: Beträge erst nach der Auswahl', titel() === 'Wohnung und Kosten' && !$('[data-aw="grundmiete"]')); waehle('wohnen', 'Zur Miete, im Wohnheim, in einer Unterkunft'); setze('personenWohnung', '3'); waehle('pauschal', 'Miete, Nebenkosten und Heizung einzeln');
setze('grundmiete', '430'); setze('nebenkosten', '100'); setze('heizkosten', '9O'); waehle('sonstigeKosten', 'Nein'); waehle('warmwasser', 'Über die Heizung im Haus'); weiter();
ck('unklarer Betrag: bleibt auf der Seite', titel() === 'Wohnung und Kosten' && $('[data-aw="heizkosten"]').getAttribute('aria-invalid') === 'true'); setze('heizkosten', '90'); weiter(); chip('konto', 'Ja'); weiter(); waehle('beginn', 'Ab sofort'); weiter();
ck('am Ende fehlt nichts', titel() === 'Dein Antrag ist vorbereitet' && A.fehlende(akte, TAG).length === 0, A.fehlende(akte, TAG));
ck('Paket: Formulare, was von Hand bleibt, weitere Anlagen, Mitbewohner', alle('[data-aw-form]').map((x) => x.getAttribute('data-aw-form')).join() === 'HA,KI1,KDU,EK,VM' && /Unterschrift/.test(w.textContent) && /Anlage UH3/.test(w.textContent) && /Mitbewohner/.test(w.textContent), w.textContent);
ck('Paket: kein Schlüssel statt Text', !/zu:[a-z]|undefined|null/.test(w.textContent) && Object.keys(W.HAND).every((x) => W.HAND[x]));

(async () => {
  // Formular fehlt: ehrlich melden, nichts als gespeichert ausgeben
  klick($('.aw-weiter')); for (let i = 0; i < 40; i++) await Promise.resolve();
  ck('Vordruck fehlt: Meldung nennt die Formulare, kein „gespeichert“', /Nicht geklappt: Hauptantrag/.test($('.aw-meldung').textContent) && !/gespeichert/.test($('.aw-meldung').textContent), $('.aw-meldung').textContent);
  // Fall gewechselt, während gefüllt wird
  let fall = 'A', aus = 0, los; const halt = new Promise((r) => { los = r; });
  W.oeffnen(w, ctx(akte, { vorgang: () => fall, pdf: { lib: () => halt.then(() => ({})), vordruck: () => { aus++; return Promise.resolve(null); }, ausgeben: () => { aus++; } } }));
  klick($('.aw-weiter')); fall = 'B'; los(); for (let i = 0; i < 40; i++) await Promise.resolve();
  ck('Fall gewechselt: nichts wird mehr gefüllt oder ausgegeben', aus === 0);
  // Aus dem Check gestartet: weniger Seiten; Ausweis nur mit sicherem Ergebnis; Fall gewechselt → nichts übernehmen
  const neu = A.leer(); let text = 'unlesbar', fall2 = 'A'; const BS = require(path.join(SRC, 'belege-seite.js')); dom.window.scrollTo = () => {}; global.window = dom.window;
  const beleg = { kann: (a) => a === 'ausweis', oeffnen: (art, i, ziele, weiter) => BS.zeigen(w, { art, person: i, personen: neu.personen, tag: TAG, quelle: { foto: () => Promise.resolve(text) }, ziele, gilt: () => fall2 === 'A', liest: () => {}, unterlage: null, plz: '', fertig: weiter }) };
  W.oeffnen(w, ctx(neu, { vorgang: () => fall2, check: { state: { adults: 1, kids: 1, miete: 500 }, person: { name: 'Mira Beispiel', geb: '04.05.1990', strasse: 'Musterweg 4', ort: '91054 Erlangen' }, teile: require(path.join(SRC, 'formulare.js')) }, beleg }), 'haushalt');
  ck('aus dem Check: Name steht da, Kind ist angelegt', $('[data-aw="vor"]').value === 'Mira' && alle('[data-aw="vor"]').length === 2);
  const foto = async (i) => { klick(alle('.aw-foto')[i]); klick($('[data-beleg-wer="' + i + '"]')); klick($('.beleg-foto')); for (let k = 0; k < 10; k++) await Promise.resolve(); };
  await foto(1); ck('Ausweis unlesbar: Meldung, nichts eingetragen', /nicht sicher lesbar/.test($('.aw-meldung').textContent) && !neu.personen[1].vor); klick($('.beleg-zurueck')); ck('Lieber selbst eintippen: zurück im Haushalt', titel() === 'Wer gehört zum Haushalt?');
  text = ['I<UTOD231458907<<<<<<<<<<<<<<<', '7408122F1204159UTO<<<<<<<<<<<6', 'ERIKSSON<<ANNA<MARIA<<<<<<<<<<'].join('\n');
  klick(alle('.aw-foto')[1]); klick($('[data-beleg-wer="1"]')); klick($('.beleg-foto')); fall2 = 'B'; for (let k = 0; k < 10; k++) await Promise.resolve(); ck('Fall gewechselt beim Ausweis: nichts übernommen, keine Werte zu sehen', !neu.personen[1].vor && !$('.beleg-schritt')); fall2 = 'A'; klick($('.beleg-zurueck'));
  await foto(1); { const x = {}; ck('Ausweis gelesen: erst bestätigen', titel() === 'Stimmt das so?' && !neu.personen[1].vor && !$('.beleg-papier'), w.textContent); for (let k = 0; k < 8 && $('[data-beleg]'); k++) { x[$('[data-beleg]').getAttribute('data-beleg')] = !!$('.aw-weiter.beleg-ja'); klick($('.beleg-ja')); } ck('Name mit SS (vielleicht ß) ohne vorgeschlagenen Knopf, Geburtsdatum sicher', x.vor === false && x.nach === false && x.geb === true && !neu.personen[1].vor, x); } klick($('.beleg-ok')); ck('Bestätigt: steht im Feld', alle('[data-aw="vor"]')[1].value === 'Anna Maria' && /vom Papier übernommen/.test($('.aw-meldung').textContent), $('.aw-meldung').textContent);
  await foto(0); ck('Ausweis einer anderen Person: erst diese Frage, kein Wert', /Auf dem Papier steht Anna Maria/.test($('.beleg-hinweis').textContent) && !$('[data-beleg]'), w.textContent); klick($('.beleg-trotzdem')); ck('trotzdem geprüft: kein Wert vorgeschlagen, eigene Angabe steht daneben', $('[data-beleg="vor"]') && !$('.beleg-schritt .aw-weiter') && /Mira/.test($('.beleg-alt').textContent)); for (let k = 0; k < 8 && $('[data-beleg]'); k++) klick($('.beleg-alt') || $('.beleg-nein')); klick($('.beleg-ok')); ck('Alles behalten: nichts geändert', $('[data-aw="vor"]').value === 'Mira' && neu.personen[0].geb === '04.05.1990');
  // Fehlerart „Angenommenes ungesehen im Antrag“: vollständig vorausgefüllt, aber keine Seite bestätigt → kein Speichern, jede Seite wird gezeigt
  const fertig = JSON.parse(JSON.stringify(akte)); delete fertig.gesehen; let gefuellt = 0; W.oeffnen(w, ctx(fertig, { pdf: { lib: () => Promise.resolve({}), vordruck: () => { gefuellt++; return Promise.resolve(null); }, ausgeben: () => {} } }), 'paket');
  ck('nichts bestätigt: „Fast fertig“, Speichern gesperrt', titel() === 'Fast fertig' && /nicht bestätigt/.test(w.textContent)); klick($('.aw-weiter')); for (let k = 0; k < 20; k++) await Promise.resolve(); ck('nichts bestätigt: keine Datei', gefuellt === 0 && /offenen Seiten/.test($('.aw-meldung').textContent));
  klick(knopf('Jetzt ansehen')); const gezeigt = []; for (let k = 0; k < 20 && titel() !== 'Dein Antrag ist vorbereitet'; k++) { gezeigt.push(titel()); weiter(); }
  ck('jede Seite einmal gezeigt, dann fertig', titel() === 'Dein Antrag ist vorbereitet' && gezeigt.length === new Set(gezeigt).size && gezeigt.length === 13, gezeigt);
  W.oeffnen(w, ctx(fertig), 'wohnen'); waehle('wohnen', 'Im eigenen Haus oder in eigener Wohnung'); weiter();
  ck('Wohnen geändert: Vermögen erscheint noch einmal, Eigenheim ist angetippt', titel() === 'Was besitzt ihr zusammen?' && $('[data-aw-frage="eigenheim"]').textContent.includes('Ja'), titel());
  W.oeffnen(w, ctx(fertig), 'haushalt'); klick(knopf('+ Partnerin oder Partner')); ck('Partner dazu: alleinerziehend und Personenzahl neu', !fertig.personen[0].jn.alleinerziehend && fertig.personenWohnung === '3' && fertig.personen.length === 3, [fertig.personenWohnung, fertig.personen.length]);
  // Konto und Nummern: eigener Speicherplatz, nie in der Akte (sonst gingen sie bei der Weitergabe ungefragt mit)
  { const ak = JSON.parse(JSON.stringify(akte)); const gespeichert = []; W.oeffnen(w, ctx(ak, { speichern: (x) => gespeichert.push(JSON.stringify(x)) }), 'paket');
    const pf = (id, v, i) => { const e = alle(`[data-aw-privat="${id}"]`)[i || 0]; e.value = v; e.dispatchEvent(new dom.window.Event('input', { bubbles: true })); e.dispatchEvent(new dom.window.Event('change', { bubbles: true })); };
    pf('iban', 'DE89 3704 0044 0532 0130 01'); ck('falsche IBAN wird sofort gemeldet', /IBAN stimmt nicht/.test(w.textContent)); pf('iban', 'DE89 3704 0044 0532 0130 00'); ck('richtige IBAN: Meldung weg', !/IBAN stimmt nicht/.test(w.textContent));
    pf('steuer', '86095742719'); klick(knopf('weiblich', $('[data-aw-geschlecht="0"]'))); klick(knopf('Übernehmen'));
    const ha = $('[data-aw-form="HA"]').textContent; ck('Hauptantrag: Konto und Geschlecht nicht mehr von Hand, fehlende Rentennummer schon', !/Kontoverbindung|Geschlecht/.test(ha) && /Rentenversicherungsnummer/.test(ha), ha);
    klick(knopf('← Angaben ändern')); klick($('[data-aw-thema="haushalt"]')); setze('vor', 'Mira'); ck('nichts davon in der Akte', !/DE89|86095742719|geschlecht/.test(JSON.stringify(ak) + gespeichert.join()) && gespeichert.length > 0);
    let platz = 'unbenutzt'; const mitP = () => ctx(ak, { privat: platz === 'unbenutzt' ? null : platz, speichernPrivat: (x) => { platz = x && JSON.parse(JSON.stringify(x)); } });
    W.oeffnen(w, mitP(), 'paket'); ck('anderer Aufruf ohne gemerkte Nummern: Felder leer', $('[data-aw-privat="iban"]').value === ''); pf('iban', 'DE89 3704 0044 0532 0130 00'); pf('steuer', '86095742719', 1);
    W.oeffnen(w, mitP(), 'paket'); ck('nächster Antrag: Konto und Nummern sind wieder da, bei derselben Person', $('[data-aw-privat="iban"]').value === 'DE89 3704 0044 0532 0130 00' && alle('[data-aw-privat="steuer"]')[1].value === '86095742719' && !alle('[data-aw-privat="steuer"]')[0].value);
    { const alt = JSON.parse(JSON.stringify(platz.personen.p2.fuer)); platz.personen.p2.fuer = ['zwilling beispiel', alt[1]]; W.oeffnen(w, mitP(), 'paket'); const j = () => alle('button').filter((x) => x.textContent === 'Ja, gehört noch dazu').length; const v = j(); ck('Nummern unter einem anderen Vornamen gemerkt: Karte offen, Nachfrage da', v === 1 && $('.aw-privat').open, [v, w.textContent.slice(0, 200)]); klick(knopf('Ja, gehört noch dazu')); ck('bestätigt: Nachfrage weg, Nummern bleiben', j() === 0 && JSON.stringify(platz).includes('86095742719')); }
    // Anderer Vorname auf derselben Karte: eine Frage im Haushalt, bis dahin nichts vom alten Menschen im Vordruck; die Antwort gilt auch für Konto und Nummern
    { const n0 = JSON.stringify(ak), p0 = JSON.stringify(platz), alt = ak.personen[1].vor, spur = () => JSON.stringify(['HA', 'KI', 'VM'].map((v) => A.eintraege(ak, v, v === 'KI' ? 1 : 0, TAG))), F = () => $('[data-aw-frage="personGewechselt"]'), v0 = spur(), ab = (t) => alle('button').find((b) => b.textContent.startsWith(t)); ak.personen[1].vor = 'Zwilling'; W.oeffnen(w, mitP());
      ck('anderer Vorname: führt zur Haushaltsseite mit der Frage', W.seite() === 'haushalt' && !!F() && /Ist das ein anderes Kind als vorher/.test(F().textContent), W.seite()); klick($('.aw-weiter')); ck('„Weiter“ ohne Antwort: bleibt, sagt warum', W.seite() === 'haushalt' && /anderer Vorname/.test($('.aw-meldung').textContent) && !!F());
      W.oeffnen(w, mitP(), 'paket'); ck('Paket: kein Feld für Konto und Nummern, solange offen', !$('[data-aw-privat]')); W.oeffnen(w, mitP()); klick(ab('Nein, ich habe nur etwas berichtigt')); ck('„nur berichtigt“: Frage weg, alles bleibt', !F() && spur().replace(/Zwilling/g, alt) === v0, [spur().slice(0, 300), v0.slice(0, 300)]);
      W.oeffnen(w, mitP(), 'paket'); ck('Nummern bleiben ohne zweite Frage', !knopf('Ja, gehört noch dazu') && alle('[data-aw-privat="steuer"]')[1].value === '86095742719');
      ak.personen[1].vor = 'Olga'; W.oeffnen(w, mitP()); klick(ab('Ja, ein anderes Kind')); W.oeffnen(w, mitP(), 'paket'); ck('„andere Person“: Antworten und Nummern des alten Kindes weg, Miras bleiben', !Object.keys(ak.personen[1].jn).some((x) => x !== 'schueler' && ak.personen[1].jn[x]) && ((q) => !q.includes('86095742719') && q.includes('DE89'))(JSON.stringify(A.privatPassend(ak, JSON.parse(JSON.stringify(platz)), true))) && ak.personen[0].jn.erwerbsfaehig === JSON.parse(n0).personen[0].jn.erwerbsfaehig, ak.personen[1]);
      const x = JSON.parse(n0); Object.keys(ak).forEach((k) => { delete ak[k]; }); Object.assign(ak, x); platz = JSON.parse(p0); W.oeffnen(w, mitP(), 'paket');
      const c = JSON.parse(n0); delete c.personenStand; const g0 = Object.keys(c.gesehen).length, ohne = (y) => JSON.stringify(Object.assign({}, y, { gesehen: 0, personenStand: 0 })), d0 = ohne(c); W.oeffnen(w, ctx(c)); ck('Akte aus der Zeit ohne Merker: Seiten noch einmal zeigen, nichts gelöscht', g0 > 5 && W.seite() !== 'paket' && Object.keys(c.gesehen).length < 5 && ohne(c) === d0, [g0, W.seite(), c.gesehen]); W.oeffnen(w, mitP(), 'paket'); }
    W.oeffnen(w, mitP(), 'haushalt'); klick(knopf('Entfernen')); ck('Person entfernt: ihre Nummern sind auch weg', !JSON.stringify(platz).includes('86095742719') && platz.iban);
    delete ak.gesehen; W.oeffnen(w, mitP(), 'haushalt'); for (let k = 0; k < 30 && !/vorbereitet|Fast fertig/.test(titel()); k++) { const t = knopf('Weiß ich gerade nicht, ich trage es später selbst ein'); if (t) klick(t); else weiter(); } klick(knopf('Konto und Nummern löschen')); ck('Löschen fragt einmal nach', platz !== null); klick(knopf('Wirklich löschen?')); ck('Löschen: Speicherplatz leer, Felder leer', platz === null && $('[data-aw-privat="iban"]').value === '', titel()); }
  // Keine Sackgasse: unbekannte Angabe überspringen → Formulare lassen sich speichern, Lücke wird genannt; Widerspruch lässt sich nicht überspringen
  { const ak = JSON.parse(JSON.stringify(akte)); ak.personen[0].nr = ''; delete ak.gesehen; let geholt = 0; const wn = 'Weiß ich gerade nicht, ich trage es später selbst ein';
    W.oeffnen(w, ctx(ak, { pdf: { lib: () => Promise.resolve({}), vordruck: () => { geholt++; return Promise.resolve(null); }, ausgeben: () => {} } }), 'adresse'); weiter();
    ck('Hausnummer fehlt: Ausweg wird angeboten', !!knopf(wn), titel()); klick(knopf(wn)); for (let k = 0; k < 30 && titel() !== 'Fast fertig'; k++) weiter();
    ck('danach nennt das Paket die Lücke', titel() === 'Fast fertig' && /Eine Angabe fehlt noch/.test(w.textContent) && $('.aw-luecke').textContent === 'Wo wohnst du?', titel()); klick($('.aw-weiter')); for (let k = 0; k < 30; k++) await Promise.resolve(); ck('und die Formulare lassen sich speichern', geholt > 0, w.textContent.slice(-300)); }
  { const ak = JSON.parse(JSON.stringify(akte)); ak.wohnen = ''; W.oeffnen(w, ctx(ak), 'wohnen'); weiter(); ck('Wohnform fehlt: kein Überspringen (sonst fehlt die Anlage Miete ohne Hinweis)', titel() === 'Wohnung und Kosten' && !knopf('Weiß ich gerade nicht, ich trage es später selbst ein')); }
  W.zuruecksetzen(); ck('Zurücksetzen: keine Angaben mehr sichtbar', w.textContent === '');
  { // [einstieg] Fund 28.12.2026: Mitten im Antrag eingestiegen, „Zurück“ führt dorthin, woher man kam (false: die App schließt das Blatt), nicht auf eine nie geöffnete Seite davor
  const a = A.leer(); Object.assign(a.personen[0] = a.personen[0] || { rolle: 'ich', jn: {} }, { vor: 'Mira', nach: 'Beispiel', geb: '04.05.1990' }); A.kennungen(a); A.bestaetige(a, 'haushalt', TAG); W.oeffnen(w, ctx(a)); const s0 = W.seite();
  ck('Einstieg: nicht auf der ersten Seite', s0 !== 'haushalt', s0); ck('Einstieg: „Zurück“ verlässt den Antrag', W.zurueck() === false && W.seite() === s0, W.seite()); klick(knopf('Später')); const s1 = W.seite(); ck('danach eine Seite weiter: „Zurück“ geht erst zum Einstieg', s1 !== s0 && W.zurueck() === true && W.seite() === s0, [s1, W.seite()]); ck('dann hinaus', W.zurueck() === false);
}
{ // [besitz-angefangen] Fund 28.12.2026: angefangenes Konto (nur Name, nur Betrag, Betrag falsch geschrieben) zählt nie still als beantwortet
  const bauen = (z) => { const a = A.leer(); a.personen = [{ rolle: 'ich', jn: {}, vor: 'Mira', nach: 'Beispiel', geb: '04.05.1990' }]; A.kennungen(a); const voll = (y) => Object.assign({ wem: a.personen[0].id, fuer: A.wer(a.personen[0]) }, y); A.VMJN.forEach((q) => { a.vermoegen[q[0]] = 'nein'; }); a.vermoegen.konto = 'ja'; a.besitz = { konto: [voll({ art: 'Girokonto', wert: '100' }), voll(z)] }; W.oeffnen(w, ctx(a), 'vermoegen'); return a; };
  for (const [wie, z, feld] of [['nur der Name', { art: 'Tagesgeld' }, 'wert'], ['nur der Betrag', { wert: '250' }, 'art'], ['Betrag falsch geschrieben', { art: 'Tagesgeld', wert: 'viel' }, '']]) {
    const a = bauen(z); weiter(); ck(wie + ': „Weiter“ bleibt stehen und sagt es', W.seite() === 'vermoegen' && /fehl/.test($('.aw-meldung').textContent), [W.seite(), $('.aw-meldung').textContent]); ck(wie + ': Eingabe bleibt, „Entfernen“ steht da', JSON.stringify(a.besitz.konto[1]).includes(Object.values(z)[0]) && !!knopf('Entfernen'));
    if (feld) { const e = alle('[data-aw-besitz="konto"]')[1].querySelector('[data-aw="' + feld + '"]'); ck(wie + ': das fehlende Feld ist markiert', e.getAttribute('aria-invalid') === 'true'); }
    klick(knopf('Weiß ich gerade nicht, ich trage es später selbst ein')); ck(wie + ': bewusst weiter geht, der Besitz steht in der Liste „selbst eintragen“', W.seite() !== 'vermoegen' && JSON.stringify(A.vonHand(a, 'VM', 0, TAG)).includes('zu:konto') && a.besitz.konto.length === 2, W.seite());
  }
  bauen({}); weiter(); ck('ganz leere zweite Zeile hält nicht auf', W.seite() !== 'vermoegen', [W.seite(), ($('.aw-meldung') || {}).textContent]); bauen({ art: 'Tagesgeld', wert: '250' }); weiter(); ck('vollständige Zeilen halten nicht auf', W.seite() !== 'vermoegen', W.seite());
}
console.log(fails ? fails + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (antragsweg)' : 'Antragsweg: alle ' + n + ' Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
})();
