// [kette-bild-klient] Klient-Blatt „Für Klient zusammenstellen“ und Gesprächsansicht (src/klient.js) modulweit in SoLo Start mit festem Bild
// je Schritt (test/kette-bild/hilfe.js). Beratung mit Profi-Testlizenz; Gegenprobe Ratsuchende (ohne Lizenz nichts davon sichtbar).
// Haushalte aus dem Leistungs-Check (Familie mit Kindern, Rentnerin), gespeicherte Fristen, eingelesener Bescheid; Auswahl je Hilfe und Unterlage,
// „bis“-Datum, Sprachen (Englisch, Arabisch, Türkisch, Einfache Sprache) mit und ohne Deutsch daneben, Drucken, Teilen (Inhalt der Datei im Bild),
// Herunterladen ohne Teilen-Funktion, Schließen vergisst den Inhalt; Gesprächsansicht zweispaltig. Qualitätstor Punkt 3, Issue #357.
// Aufruf: node test/test-kette-bild-klient.js (Referenz neu: BILD_NEU=1)
'use strict';
process.env.SOLO_EINZELPIN = '1'; // alter Weg: einzeln gesperrte Vorgänge (seit 26.12.2026 nicht mehr neu sperren)
const H = require('./kette-bild/hilfe.js');
const TL = require('./profi-testlizenz.js');
const B = require('./kette-bescheid/briefe.js');
const { check, ende } = H.pruefer('[kette-bild-klient]');
const { warte, bild } = H;
const FAMILIE = { adults: 1, kids: 2, kidsU6: 1, kids14: 0, kidsAlter: true, ek1Art: 'lohn', ek1Brutto: 1000, ek1Netto: 800, brutto: 1000, netto: 800, miete: 850, heizkosten: 100, mietstufe: '3', vermoegen: 500, gebJahr: 1990, plz: '90419' };
const RENTE = { adults: 1, kids: 0, ek1Art: 'rente', ek1Brutto: 1300, ek1Netto: 1150, brutto: 1300, netto: 1150, miete: 600, heizkosten: 80, mietstufe: '3', vermoegen: 5000, gebJahr: 1944, plz: '90419' };
const FRISTEN = JSON.stringify({ v: 1, e: [
  { id: 'w1', art: 'wid', stelle: 'jc', basis: { datum: '2026-12-01' }, quelle: 'bescheid', neu: 2 },
  { id: 'e1', art: 'eigen', titel: 'Kontoauszüge kopieren', basis: { fest: '2027-01-20' }, quelle: 'hand', neu: 1 }] });
const nav = (A, a) => A.klick(A.d.querySelector('#appnav [data-ansicht="' + a + '"]'));
const kb = (A) => bild(A.$('klientBlatt'));

async function beratung(ref, lic, name, state) {
  const mem = { 'lotse.ack': '1', 'lotse.fristliste': FRISTEN };
  const A = H.starte('solo-start.html', { mem, lizenz: lic, crypto: TL.webcrypto }); await warte(80);
  const { $ } = A;
  A.w.HTMLAnchorElement.prototype.click = function () { if (this.download) A.aus.downloads.push(this.download); };
  A.w.__solo.lang('de');
  check(`[kette-bild-klient] ${name}: ohne Lizenz kein Knopf „Für Klient zusammenstellen“`, !$('kbOpen') || $('kbOpen').hidden);
  await TL.lizenzEinlesen(A.w, lic.gueltig);
  nav(A, 'einst'); if ($('beratungBtn') && $('beratungBtn').getAttribute('aria-checked') !== 'true') A.klick($('beratungBtn'));
  check(`[kette-bild-klient] ${name}: Beratung ohne Ergebnis: kein Knopf „Für Klient zusammenstellen“`, !$('kbOpen') || $('kbOpen').hidden);
  A.w.__solo.set(state); await warte(20);
  if (name === 'familie') { A.lies(B.jc({ regel: 1310, ae: 202.68, gm: 650, heiz: 100, eink: 472, kg: 518 })); A.bestaetige('bs'); await warte(20); }
  nav(A, 'start'); A.klick($('goLeistungen')); await warte(20);
  await warte(20);
  ref.schritt(`${name} 1: Ergebnis mit Knopf`, bild($('kbOpen')), 'knopf');
  check(`[kette-bild-klient] ${name}: Beratung: Knopf sichtbar`, $('kbOpen') && !$('kbOpen').hidden);
  $('kbOpen').focus(); const fokusVorher = A.d.activeElement && A.d.activeElement.id; A.klick($('kbOpen')); await warte(20);
  ref.schritt(`${name} 2: Blatt geöffnet (alles gewählt)`, kb(A), 'blatt');
  const hil = () => [...A.d.querySelectorAll('#kbHilfen input[data-kb]')];
  const unt = () => [...A.d.querySelectorAll('#kbUnterlagen input[data-kb]')];
  const alle = [...A.d.querySelectorAll('#klientBlatt input[type="checkbox"][data-kb]')];
  check(`[kette-bild-klient] ${name}: Hilfen und Unterlagen wählbar, Hilfen und Unterlagen an`, hil().length > 0 && hil().concat(unt()).every((c) => c.checked), [hil().length, unt().length]);
  // jede Auswahl einzeln ab- und wieder anwählen: Bild je Schritt (nur der Teil „Seite“)
  for (const [i, c] of alle.entries()) {
    c.checked = false; c.dispatchEvent(new A.w.Event('change', { bubbles: true })); await warte(2);
    ref.schritt(`${name} 3.${i}: ohne ${c.getAttribute('data-kb')}`, bild($('kbSeite')), 'seite');
    c.checked = true; c.dispatchEvent(new A.w.Event('change', { bubbles: true }));
  }
  alle.forEach((c) => { c.checked = false; c.dispatchEvent(new A.w.Event('change', { bubbles: true })); });
  await warte(5);
  ref.schritt(`${name} 4: nichts gewählt`, kb(A), 'blatt');
  check(`[kette-bild-klient] ${name}: nichts gewählt → Drucken und Teilen aus`, $('kbDruck').disabled && $('kbTeilen').disabled);
  alle.forEach((c) => { c.checked = true; c.dispatchEvent(new A.w.Event('change', { bubbles: true })); });
  if ($('kbBis')) { A.setze('kbBis', '2027-01-08'); await warte(5); ref.schritt(`${name} 5: bis 08.01.2027`, bild($('kbSeite')), 'seite'); check(`[kette-bild-klient] ${name}: „bis“-Datum im Blatt`, /08\.01\.2027/.test(A.txt('kbSeite')) || !unt().length); }
  for (const l of ['en', 'ar', 'tr', 'de-einfach', 'de']) {
    A.setze('kbSprache', l, 'change'); await warte(5);
    ref.schritt(`${name} 6: Sprache ${l}`, bild($('kbSeite')), 'seite');
    if (l === 'en' || l === 'ar') {
      check(`[kette-bild-klient] ${name} ${l}: zweispaltig mit Deutsch`, A.d.querySelectorAll('#kbSeite .kb-paar').length > 0);
      A.setze('kbDaneben', false, 'change'); await warte(5);
      ref.schritt(`${name} 6: Sprache ${l} ohne Deutsch daneben`, bild($('kbSeite')), 'seite');
      check(`[kette-bild-klient] ${name} ${l}: ohne Deutsch daneben einspaltig`, A.d.querySelectorAll('#kbSeite .kb-paar').length === 0);
      A.setze('kbDaneben', true, 'change');
    }
  }
  A.klick($('kbDruck'));
  check(`[kette-bild-klient] ${name}: Drucken öffnet den Druckdialog`, A.aus.gedruckt === 1, A.aus.gedruckt);
  A.w.navigator.canShare = (o) => !!(o && o.files && o.files.length);
  A.klick($('kbTeilen')); await warte(30);
  const g = A.aus.geteilt, datei = g && g.files && g.files[0] ? await g.files[0].text() : '';
  ref.schritt(`${name} 7: geteilte Datei`, (g ? g.title + ' | ' + (g.files || []).map((f) => f.name).join() : '(nichts geteilt)') + '\n' + datei.replace(/<style[\s\S]*?<\/style>/g, '<style/>').replace(/></g, '>\n<'), 'datei');
  check(`[kette-bild-klient] ${name}: geteilte Datei ohne Skript, mit Blatt`, /Für dich zusammengestellt/.test(datei) && !/<script/i.test(datei));
  A.w.navigator.share = undefined;
  A.klick($('kbTeilen')); await warte(30);
  check(`[kette-bild-klient] ${name}: ohne Teilen-Funktion wird heruntergeladen`, A.aus.downloads.includes('SoLo-Klient.html'), A.aus.downloads);
  ref.schritt(`${name} 8: heruntergeladen`, bild($('kbMsg')), 'msg');
  // Weitergeben an Ratsuchende (QR-Code, Datei): mit Inhalt klappt es, ohne Auswahl Meldung „nichts gewählt“
  if (A.w.Klient && A.w.Klient.qrZeigen && $('kwQr')) {
    const DEU = require('../dist/i18n-start.js').de;
    A.aus.geteilt = null; A.w.navigator.share = (o) => { A.aus.geteilt = o; return Promise.resolve(); };
    const gross = await A.w.Klient.qrZeigen(); await warte(10);
    ref.schritt(`${name} 8a: alles gewählt → zu groß für QR`, bild($('kwQr')) + '\n' + bild($('kwMsg')), 'kw');
    check(`[kette-bild-klient] ${name}: alles gewählt → „zu groß für einen QR-Code“, kein QR`, gross === false && $('kwQr').hidden && A.txt('kwMsg') === DEU['kw.f.qrGross'], [gross, A.txt('kwMsg')]);
    const kb2 = [...A.d.querySelectorAll('#klientBlatt input[type="checkbox"][data-kb]')];
    kb2.forEach((c, i) => { c.checked = i === 0; c.dispatchEvent(new A.w.Event('change', { bubbles: true })); });
    const q = await A.w.Klient.qrZeigen(); await warte(10);
    ref.schritt(`${name} 8b: eine Hilfe → QR-Code`, bild($('kwQr')) + '\n' + bild($('kwMsg')), 'kw');
    check(`[kette-bild-klient] ${name}: QR-Code gezeigt (Ergebnis true, Bild da, Hinweis ohne Code)`, q === true && !$('kwQr').hidden && !!$('kwQr').querySelector('svg') && A.txt('kwMsg') === '', [q, $('kwQr').hidden, A.txt('kwMsg')]);
    const dt = await A.w.Klient.dateiTeilen(); await warte(10);
    const g2 = A.aus.geteilt, f2 = g2 && g2.files && g2.files[0];
    check(`[kette-bild-klient] ${name}: Datei zum Weitergeben „SoLo-Unterlagen.solo“, QR ausgeblendet`, f2 && f2.name === 'SoLo-Unterlagen.solo' && $('kwQr').hidden && dt !== false, [f2 && f2.name, dt]);
    [...A.d.querySelectorAll('#klientBlatt input[type="checkbox"][data-kb]')].forEach((c) => { c.checked = false; c.dispatchEvent(new A.w.Event('change', { bubbles: true })); });
    const q2 = await A.w.Klient.qrZeigen(); await warte(10);
    check(`[kette-bild-klient] ${name}: nichts gewählt → kein QR-Code, Meldung`, q2 === false && $('kwQr').hidden && A.txt('kwMsg') === DEU['kb.leer'], [q2, A.txt('kwMsg')]);
    const d2 = await A.w.Klient.dateiTeilen(); await warte(10);
    check(`[kette-bild-klient] ${name}: nichts gewählt → keine Datei, Meldung`, d2 === false && A.txt('kwMsg') === DEU['kb.leer'], [d2, A.txt('kwMsg')]);
  } else check(`[kette-bild-klient] ${name}: Weitergeben vorhanden`, false, [!!(A.w.Klient && A.w.Klient.qrZeigen), !!$('kwQr')]);
  // PDF: Arabisch kann pdf-lib nicht setzen → nur Deutsch, danach bleibt die gewählte Sprache; Englisch bleibt Englisch
  if (A.w.Klient.pdfSeiten) {
    A.setze('kbSprache', 'ar', 'change'); await warte(5);
    const sAr = JSON.stringify(A.w.Klient.pdfSeiten());
    check(`[kette-bild-klient] ${name}: PDF bei Arabisch nur Deutsch, Auswahl danach wieder Arabisch`, /Für dich zusammengestellt/.test(sAr) && !/[\u0600-\u06FF]/.test(sAr) && $('kbSprache').value === 'ar' && /[\u0600-\u06FF]/.test(A.txt('kbSeite')), sAr.slice(0, 200));
    A.setze('kbSprache', 'en', 'change'); await warte(5);
    const sEn = JSON.stringify(A.w.Klient.pdfSeiten());
    check(`[kette-bild-klient] ${name}: PDF bei Englisch englisch`, /Put together for you/.test(sEn), sEn.slice(0, 200));
    A.setze('kbSprache', 'de', 'change'); await warte(5);
  }
  A.klick($('kbClose')); await warte(5);
  // Fokus zurück an die Stelle vor dem Öffnen (klient.js schliessen: zurueck). Welche das ist, hängt in jsdom vom Zeitpunkt ab (Knopf oder Überschrift), deshalb
  // nicht fest „bwH“ (war zufällig rot nach F7, PR #416: App unverändert, Fokus ging richtig an den Knopf zurück)
  check(`[kette-bild-klient] ${name}: nach dem Schließen Fokus wieder dort, wo er vor dem Öffnen war`, !!fokusVorher && A.d.activeElement && A.d.activeElement.id === fokusVorher, [fokusVorher, A.d.activeElement && A.d.activeElement.id]);
  check(`[kette-bild-klient] ${name}: Schließen vergisst den Inhalt`, $('klientBlatt').hidden && A.txt('kbSeite') === '');
  // Gesprächsansicht: App-Sprache Englisch, zweispaltig
  A.w.__solo.lang('en'); await warte(20);
  if ($('zsBtn')) {
    // vorher links eine Erklärung aufgeklappt: rechts (Deutsch) dieselbe offen
    const vorher = [...A.d.querySelectorAll('#cards details')];
    if (vorher[0]) vorher[0].open = true;
    A.klick($('zsBtn')); await warte(20);
    ref.schritt(`${name} 9: Gesprächsansicht`, bild($('cards')), 'karten');
    const paar = (i) => { const z = [...A.d.querySelectorAll('#cards .zs-zeile')].filter((x) => x.querySelector('.zs-links details') && x.querySelector('.zs-rechts details'))[i]; return z && [z.querySelector('.zs-links details'), z.querySelector('.zs-rechts details')]; };
    const p0 = paar(0);
    check(`[kette-bild-klient] ${name}: vorher aufgeklappt → beide Seiten offen`, !vorher[0] || (p0 && p0[0].open && p0[1].open), p0 && [p0[0].open, p0[1].open]);
    const p1 = paar(1);
    if (p1) {
      p1[0].open = true; p1[0].dispatchEvent(new A.w.Event('toggle')); await warte(5);
      check(`[kette-bild-klient] ${name}: links aufklappen → rechts auch`, p1[1].open === true);
      p1[0].open = false; p1[0].dispatchEvent(new A.w.Event('toggle')); await warte(5);
      check(`[kette-bild-klient] ${name}: links zuklappen → rechts auch`, p1[1].open === false);
    }
    const zk = A.d.querySelector('#cards .zs-knopf');
    if (zk) {
      A.klick(zk); await warte(5);
      ref.schritt(`${name} 9b: Handy-Knopf Deutsch`, bild(zk.closest('.zs-zeile')), 'zeile');
      check(`[kette-bild-klient] ${name}: Handy-Knopf zeigt Deutsch und heißt dann „zurück“`, zk.getAttribute('aria-pressed') === 'true' && zk.closest('.zs-zeile').classList.contains('zs-de-zeigen'));
      A.klick(zk); await warte(5);
      check(`[kette-bild-klient] ${name}: Handy-Knopf wieder aus`, zk.getAttribute('aria-pressed') === 'false' && !zk.closest('.zs-zeile').classList.contains('zs-de-zeigen'));
    }
    check(`[kette-bild-klient] ${name}: Gesprächsansicht ohne Rechenweg und „Was wäre, wenn?“ (nur für die Beratung)`, !A.d.querySelector('.rw-auf, .rw'));
    check(`[kette-bild-klient] ${name}: Gesprächsansicht zweispaltig (Englisch | Deutsch)`, A.d.querySelectorAll('#cards .zs-zelle[lang="de"]').length > 0 || A.d.querySelectorAll('.zs-an').length > 0, A.d.querySelectorAll('#cards [lang]').length);
    A.klick($('zsBtn')); await warte(10);
  }
  check(`[kette-bild-klient] ${name}: keine Skriptfehler`, !A.errors.length, A.errors);
  A.w.close();
}

// Klient-Blatt aus einem anderen, per PIN gesperrten Vorgang: falsche PIN → Meldung, Auswahl zurück; richtige PIN → Inhalt dieses Vorgangs
async function gesperrt(ref, lic) {
  const DEU = require('../dist/i18n-start.js').de;
  const mem = { 'lotse.ack': '1' };
  const A = H.starte('solo-start.html', { mem, lizenz: lic, crypto: TL.webcrypto }); await warte(80);
  const { $ } = A;
  A.w.__solo.lang('de');
  await TL.lizenzEinlesen(A.w, lic.gueltig);
  nav(A, 'einst'); if ($('beratungBtn') && $('beratungBtn').getAttribute('aria-checked') !== 'true') A.klick($('beratungBtn'));
  nav(A, 'ordner'); await warte(10);
  const anlegen = (name) => { if (!$('vgNameNeu')) A.klick($('vgPlus')); $('vgNameNeu').value = name; $('vgNeuForm').dispatchEvent(new A.w.Event('submit', { bubbles: true, cancelable: true })); };
  anlegen('Geheim'); await warte(30); A.w.__solo.set(RENTE); await warte(600);
  anlegen('Offen'); await warte(30); A.w.__solo.set(FAMILIE); await warte(600);
  nav(A, 'ordner'); await warte(10);
  if ($('vgBearb') && $('vgBearb').getAttribute('aria-pressed') !== 'true') A.klick($('vgBearb'));
  const zg = A.d.querySelector('#setHaushalte [data-vg-name="Geheim"]'), li = zg && zg.closest('li');
  const sp = li && [...li.querySelectorAll('button')].find((b) => b.textContent.trim() === DEU['vgp.sperren']);
  if (!sp) { check('[kette-bild-klient] gesperrt: Knopf „sperren“ beim Vorgang', false, A.txt('setHaushalte').slice(0, 300)); A.w.close(); return; }
  A.klick(sp); await warte(10);
  $('vgGPin').value = '482913'; $('vgGPin2').value = '482913'; if ($('vgGKurz')) $('vgGKurz').value = '';
  $('vgGForm').dispatchEvent(new A.w.Event('submit', { bubbles: true, cancelable: true }));
  await H.bis(() => !$('vgGForm'), 15000);
  nav(A, 'start'); A.klick($('goLeistungen')); await warte(20);
  A.klick($('kbOpen')); await warte(20);
  const sel = $('kbVorgang');
  check('[kette-bild-klient] gesperrt: Auswahl des Vorgangs im Blatt, gesperrter ohne Namen', sel && [...sel.options].some((o) => o.getAttribute('data-gesperrt') === '1' && !/Geheim/.test(o.textContent)), sel && [...sel.options].map((o) => o.textContent));
  if (!sel) { A.w.close(); return; }
  const g = [...sel.options].find((o) => o.getAttribute('data-gesperrt') === '1');
  sel.value = g.value; sel.dispatchEvent(new A.w.Event('change', { bubbles: true })); await warte(10);
  ref.schritt('gesperrt 1: gesperrten Vorgang gewählt', bild(A.d.querySelector('#klientBlatt .kb-vg')) + '\n' + bild($('kbVgMsg')), 'vg');
  check('[kette-bild-klient] gesperrt: PIN-Feld erscheint', !A.d.querySelector('#klientBlatt .kb-pin').hidden);
  $('kbPin').value = '000000'; A.klick($('kbPinOk'));
  await H.bis(() => A.txt('kbVgMsg') !== '', 15000); await warte(10);
  ref.schritt('gesperrt 2: falsche PIN', bild(A.d.querySelector('#klientBlatt .kb-vg')) + '\n' + bild($('kbVgMsg')), 'vg');
  check('[kette-bild-klient] gesperrt: falsche PIN → Meldung, PIN-Feld zu, Auswahl zurück auf den offenen Vorgang, Feld geleert', A.txt('kbVgMsg') === DEU['kb.pinFalsch'] && A.txt('kbPinMsg') === DEU['kb.pinFalsch'] && A.d.querySelector('#klientBlatt .kb-pin').hidden && sel.value !== g.value && $('kbPin').value === '', [A.txt('kbVgMsg'), sel.value === g.value]);
  sel.value = g.value; sel.dispatchEvent(new A.w.Event('change', { bubbles: true })); await warte(10);
  $('kbPin').value = '482913'; A.klick($('kbPinOk'));
  await H.bis(() => A.d.querySelector('#klientBlatt .kb-pin').hidden, 40000); await warte(10);
  ref.schritt('gesperrt 3: richtige PIN', bild($('kbSeite')), 'seite');
  check('[kette-bild-klient] gesperrt: richtige PIN → Blatt mit dem Inhalt des gesperrten Vorgangs (Rente: Grundsicherung im Alter)', /Grundsicherung im Alter/.test(A.txt('kbSeite')) && !/Kinderzuschlag/.test(A.txt('kbSeite')), A.txt('kbSeite').slice(0, 300));
  check('[kette-bild-klient] gesperrt: keine Skriptfehler', !A.errors.length, A.errors);
  A.w.close();
}

// Ratsuchende → Beratung: QR-Code und Datei „für die Beratung“ (ohne Lizenz)
async function ratsuchende(ref) {
  const A = H.starte('solo-start.html', { crypto: TL.webcrypto }); await warte(80);
  const { $ } = A;
  A.w.__solo.lang('de');
  nav(A, 'start'); A.klick($('goLeistungen')); await warte(100); A.klick($('p3')); await warte(500);
  nav(A, 'ordner'); await warte(10);
  const d = $('kwAus');
  check('[kette-bild-klient] Ratsuchende: Kasten „An meine Beratungsstelle geben“ sichtbar', d && !d.hidden);
  d.open = true; d.dispatchEvent(new A.w.Event('toggle')); await H.bis(() => !!$('kwAusCode'), 3000);
  const DEU = require('../dist/i18n-start.js').de;
  const gross = await A.w.Klient.rsQr(); await warte(10);
  check('[kette-bild-klient] Ratsuchende: alles gewählt → „zu groß für einen QR-Code“', gross === false && A.txt('kwAusMsg') === DEU['kw.f.qrGross'], [gross, A.txt('kwAusMsg')]);
  A.w.navigator.canShare = (o) => !!(o && o.files && o.files.length);
  await A.w.Klient.rsDatei(); await warte(20);
  const f = A.aus.geteilt && A.aus.geteilt.files && A.aus.geteilt.files[0];
  check('[kette-bild-klient] Ratsuchende: Datei „SoLo-fuer-Beratung.solo“', f && f.name === 'SoLo-fuer-Beratung.solo', f && f.name);
  check('[kette-bild-klient] Ratsuchende: keine Skriptfehler', !A.errors.length, A.errors);
  A.w.close();
}

(async () => {
  const lic = await TL.testLizenzen();
  const ref = H.referenz('klient');
  await ratsuchende(ref);
  await beratung(ref, lic, 'familie', FAMILIE);
  await beratung(ref, lic, 'rente', RENTE);
  await gesperrt(ref, lic);
  ref.pruefe(check);
  ende();
})().catch((e) => { console.log('ABSTURZ', e.stack); process.exit(1); });
