// Prozesskette „Mein Ordner“ [kette-ordner] (Vorgabe David 13.12.2026: jeder Ablauf am Stück und jede Funktion einzeln, Auftrag „Finde Fehler“).
// Alles über die Bedienung der gebauten App (dist, JSDOM): Vorgänge anlegen/umbenennen/kopieren/löschen, 0–1–50 Vorgänge, gleicher Name,
// sehr lange Namen und fremde Schrift, Vorgangswechsel (nichts vom vorigen sichtbar), Löschen mit „Rückgängig“, „Alles löschen“
// (Fund: „Rückgängig“ eines vorher gelöschten Vorgangs holte nach „Alles löschen“ alles zurück), PIN-Sperre an/aus mit Sperrbildschirm,
// falscher PIN und Wartezeit, einzelnen Vorgang sperren (auch mitten in der Bearbeitung), automatisch löschen 30/90 Tage, Neuladen,
// Sprachwechsel mitten im Ablauf (Arabisch, Französisch), Handy 390 px und PC 1280 px, alle drei Fassungen.
// [kette-ordner-zaehler] Fehlversuche der PIN zählen über einen Neustart weiter (Lücke Mutationstest Abläufe 13.12.2026).
// Aufruf: node test/test-kette-ordner.js
'use strict';
const K = require('./kette-hilfe.js');
process.env.SOLO_EINZELPIN = '1'; // alter Weg: einzeln gesperrte Vorgänge lassen sich weiter öffnen (seit 26.12.2026 nicht mehr neu sperren)
const I18N = require('../dist/i18n.js');
const { ck, ende } = K.pruefer('kette-ordner');
const ck0 = ck;
const DE = I18N.de;
const TAG = 86400000;
const miete = (s) => s.$('miete').value;
// Klartext im Speicher: Miete als Feldwert suchen (nackte Ziffern kommen zufällig auch in verschlüsselten Base64-Daten und Kennungen vor)
const mieteIm = (mem, n) => new RegExp('miete\\\\*":' + n + '(?!\\d)').test(JSON.stringify(mem));
// Start-Version (einzige ausgelieferte Fassung, David 13.12.2026): Vorgänge gibt es dort nur im Beratungsmodus mit Profi-Lizenz
// (Ratsuchende haben einen Vorgang). Testlizenz nur im Speicher dieses Tests (test/profi-testlizenz.js); Lizenz und Modus liegen im
// gleichen Speicher wie die Vorgänge und gelten damit auch nach dem Neuladen. Marke [kette-ordner-start].
const TL = require('./profi-testlizenz.js');
let LIZ = null;
async function oeffne(mem, opt) {
  opt = opt || {};
  if (opt.fassung === 'start-privat') return K.seite(mem, Object.assign({}, opt, { fassung: 'start' }));
  if (opt.fassung !== 'start') return K.seite(mem, opt);
  LIZ = LIZ || await TL.testLizenzen();
  const s = K.seite(mem, Object.assign({}, opt, { html: LIZ.html(K.roh('start')) }));
  await K.warte(60);
  if (opt.lizenz) { // erster Aufruf: Lizenz über „Für Fachkräfte: Lizenz einlesen“, Beratungsmodus an
    await TL.lizenzEinlesen(s.w, LIZ.gueltig);
    K.nav(s, 'einst'); if (s.$('beratungBtn').getAttribute('aria-checked') !== 'true') s.$('beratungBtn').click();
    await K.warte(30);
  }
  return s;
}

async function ablaufVoll(breite, fassung) {
  const B = ' (' + breite + ' px' + (fassung ? ', ' + fassung + ' als Beratung [kette-ordner-start]' : '') + ')';
  const mem = { 'lotse.ack': '1' };
  const s = await oeffne(mem, { breite, fassung, lizenz: true });
  K.nav(s, 'ordner');
  // 0/1 Vorgang: keine Liste, nur „+ Neuen Vorgang anlegen“
  ck('1 Vorgang: keine Liste, „+“ da' + B, K.zeilen(s).length === 0 && !!s.$('vgPlus') && !s.$('vgBearb'));
  // Leerer Name: Fehler am Feld, nichts angelegt
  K.anlegen(s, '   ');
  ck('leerer Name: Fehlermeldung, nichts angelegt' + B, s.$('vgNeuForm').textContent.includes(DE['vg.nameFehlt']) && K.zeilen(s).length === 0);
  // Erster Name: der leere Vorgang bekommt nur den Namen
  K.anlegen(s, 'Familie A');
  K.nav(s, 'start'); s.$('goLeistungen') && s.$('goLeistungen').click();
  K.tippe(s, 'miete', '640'); K.tippe(s, 'p-name', 'Erika Muster');
  K.nav(s, 'ordner');
  K.anlegen(s, 'Familie B');
  await K.warte(50);
  ck('zwei Vorgänge: Liste, B geöffnet' + B, K.zeilen(s).join('|') === 'Familie A|Familie B' && K.offenName(s) === 'Familie B');
  ck('Wechsel A→B: nichts vom vorigen sichtbar (Miete, Name)' + B, miete(s) === '' && s.$('p-name').value === '' && !K.sichtbar(s.d.body).includes('Erika Muster'));
  K.tippe(s, 'miete', '455');
  s.d.querySelector('#setHaushalte button.vg-zeile[data-vg-name="Familie A"]').click();
  ck('Wechsel B→A: Angaben von A zurück, nichts von B' + B, miete(s) === '640' && s.$('p-name').value === 'Erika Muster' && s.$('vgMsg').textContent === DE['vg.geoeffnet'].replace('{name}', 'Familie A'));
  // Gleicher Name: bekommt einen Zusatz, damit die Vorgänge unterscheidbar bleiben
  K.anlegen(s, 'Familie A');
  await K.warte(30);
  ck('gleicher Name: zweiter Vorgang unterscheidbar („Familie A (2)“)' + B, K.zeilen(s).filter((x) => x === 'Familie A').length === 1 && K.zeilen(s).includes('Familie A (2)'), K.zeilen(s));
  // Sehr langer Name in fremder Schrift: gekürzt (24 Zeichen), Kürzel, Kopie behält den Zusatz ganz
  K.anlegen(s, 'عائلة محمد الأحمد من حلب السورية');
  const ar = K.zeilen(s).slice(-1)[0];
  ck('langer arabischer Name: auf 24 Zeichen gekürzt, Kürzel im Kreis' + B, ar.length === 24 && s.d.querySelector('#setHaushalte .vg-offen .vg-kreis').textContent === 'عم');
  K.bearbeiten(s);
  K.knopf(s.d.querySelector('#setHaushalte .vg-offen'), DE['vg.kopie']).click();
  const kop = K.offenName(s);
  ck('Kopie eines langen Namens: Zusatz „(Kopie)“ ganz, höchstens 24 Zeichen' + B, / \(Kopie\)$/.test(kop) && kop.length <= 24, kop);
  // HTML im Namen: nur Text
  K.bearbeiten(s, false);
  K.anlegen(s, '<img src=x onerror=alert(1)>');
  await K.warte(30);
  ck('HTML im Namen bleibt Text (kein Bild, kein Skript)' + B, !s.d.querySelector('#setHaushalte img, #inhalt img[src="x"]') && s.errors.length === 0);
  // Umbenennen: leer abgelehnt, mit Steuerzeichen gesäubert
  K.bearbeiten(s);
  const liA = K.zeile(s, 'Familie A');
  K.knopf(liA, DE['vg.umbenennen']).click();
  const umb = liA.querySelector('.vg-umb input');
  umb.value = ''; K.submit(s, liA.querySelector('.vg-umb'));
  ck('Umbenennen leer: Fehler, Name bleibt' + B, liA.querySelector('.vg-umb').textContent.includes(DE['vg.nameFehlt']) && K.zeilen(s).includes('Familie A'));
  umb.value = 'Familie\tAlt\u0007'; K.submit(s, liA.querySelector('.vg-umb'));
  ck('Umbenennen: Steuerzeichen entfernt' + B, K.zeilen(s).includes('Familie Alt'), K.zeilen(s));
  // Umbenennen auf einen vorhandenen Namen: unterscheidbar
  const liB = K.zeile(s, 'Familie B');
  K.knopf(liB, DE['vg.umbenennen']).click();
  liB.querySelector('.vg-umb input').value = 'Familie Alt'; K.submit(s, liB.querySelector('.vg-umb'));
  ck('Umbenennen auf vorhandenen Namen: unterscheidbar' + B, K.zeilen(s).filter((x) => x === 'Familie Alt').length === 1, K.zeilen(s));
  // Löschen mit Rückfrage und Rückgängig
  const vorLoeschen = K.zeilen(s).length;
  K.knopf(K.zeile(s, 'Familie Alt'), DE['vg.loeschen']).click();
  s.$('loeschNein').click();
  ck('Löschen abbrechen: nichts weg' + B, K.zeilen(s).length === vorLoeschen);
  K.knopf(K.zeile(s, 'Familie Alt'), DE['vg.loeschen']).click(); s.$('loeschJa').click();
  await K.warte(30);
  ck('Löschen: weg, „Rückgängig“ angeboten' + B, !K.zeilen(s).includes('Familie Alt') && !s.$('undoBar').hidden);
  s.$('undoBtn').click(); await K.warte(30);
  ck('Rückgängig: Vorgang mit Angaben zurück' + B, K.zeilen(s).includes('Familie Alt'));
  s.d.querySelector('#setHaushalte button.vg-zeile[data-vg-name="Familie Alt"]').click();
  ck('zurückgeholter Vorgang hat seine Miete' + B, miete(s) === '640');
  // Fund (rot): „Rückgängig“ nach einem Löschen, dann „Alles auf diesem Gerät löschen“ → Rückgängig durfte nichts mehr zurückholen
  K.bearbeiten(s, true);
  K.knopf(K.zeile(s, 'Familie A (2)'), DE['vg.loeschen']).click(); s.$('loeschJa').click();
  await K.warte(30);
  K.nav(s, 'einst');
  s.$('vgAlle').click(); s.$('loeschJa').click();
  await K.warte(100);
  ck('(rot) „Alles löschen“ beendet ein offenes „Rückgängig“' + B, s.$('undoBar').hidden, s.$('undoText').textContent);
  ck('„Alles löschen“: kein Vorgang, keine Angaben mehr im Speicher' + B, !/Familie|Erika/.test(JSON.stringify(mem)) && miete(s) === '' && s.$('loeschMsg').textContent === DE['l.okAlle']);
  K.nav(s, 'ordner');
  ck('nach „Alles löschen“: wieder ein leerer Vorgang ohne Liste' + B, K.zeilen(s).length === 0 && !!s.$('vgPlus'));
  ck('keine Skriptfehler' + B, s.errors.length === 0, s.errors.join(' | '));
}

async function fuenfzig() {
  const mem = { 'lotse.ack': '1' };
  const s = K.seite(mem, { breite: 390 });
  K.nav(s, 'ordner');
  for (let i = 1; i <= 50; i++) K.anlegen(s, 'Fall ' + i);
  await K.warte(100);
  ck('50 Vorgänge: alle in der Liste, der letzte geöffnet', K.zeilen(s).length === 50 && K.offenName(s) === 'Fall 50');
  K.tippe(s, 'miete', '999');
  s.d.querySelector('#setHaushalte button.vg-zeile[data-vg-name="Fall 1"]').click();
  ck('50 Vorgänge: Wechsel zu „Fall 1“ ohne Angaben von „Fall 50“', miete(s) === '' && K.offenName(s) === 'Fall 1');
  // Neuladen: alle 50 da, „Fall 1“ geöffnet, Fall 50 behält seine Miete
  await K.warte(400);
  const s2 = K.seite(mem, { breite: 390 });
  K.nav(s2, 'ordner');
  ck('Neuladen: 50 Vorgänge, zuletzt geöffneter bleibt geöffnet', K.zeilen(s2).length === 50 && K.offenName(s2) === 'Fall 1');
  s2.d.querySelector('#setHaushalte button.vg-zeile[data-vg-name="Fall 50"]').click();
  ck('Neuladen: „Fall 50“ hat seine Miete', miete(s2) === '999');
  ck('keine Skriptfehler (50)', s.errors.length + s2.errors.length === 0, s.errors.concat(s2.errors).join(' | '));
}

async function pinKette(fassung) {
  const mem = { 'lotse.ack': '1' };
  const F = fassung === 'start-privat' ? ' (Start privat [kette-ordner-start])' : fassung ? ' (' + fassung + ' als Beratung [kette-ordner-start])' : '';
  const ck = (n, ok, info) => ck0(n + F, ok, info);
  const s = await oeffne(mem, { breite: 1280, fassung, lizenz: true });
  K.nav(s, 'ordner');
  if (fassung === 'start-privat') ck('Start privat: keine Vorgänge-Liste, ein Vorgang (Ansicht für Ratsuchende)', s.$('setHaushalte').hidden);
  else K.anlegen(s, 'Klient P');
  K.tippe(s, 'miete', '512');
  K.nav(s, 'einst');
  s.$('vgPinSchalter').click();
  s.$('vgPin1').value = '123456'; s.$('vgPin2').value = '123456'; K.submit(s, s.$('vgPinForm'));
  ck('PIN: leicht zu ratende Folge abgelehnt', s.$('vgPinForm').textContent.includes(DE['vg.pin.einfach']));
  s.$('vgPin1').value = '582039'; s.$('vgPin2').value = '582039'; K.submit(s, s.$('vgPinForm'));
  await K.bis(() => !s.$('vgPinForm') && /"ct"/.test(mem['lotse.vorgaenge'] || ''));
  ck('PIN an: alles verschlüsselt, keine Klartext-Angaben', !mem['lotse.state'] && !/Klient P/.test(JSON.stringify(mem)) && !mieteIm(mem, 512));
  // Neuladen: Sperrbildschirm deckt alles ab
  await K.warte(100);
  const s2 = await oeffne(mem, { breite: 1280, fassung });
  await K.bis(() => s2.$('vgSperre') && !s2.$('vgSperre').hidden);
  ck('Neuladen mit PIN: Sperrbildschirm, App unzugänglich, kein Name sichtbar', !s2.$('vgSperre').hidden && s2.$('app').inert === true && !K.sichtbar(s2.d.body).replace(K.sichtbar(s2.$('vgSperre')), '').includes('Klient P') && !s2.$('vgSperre').textContent.includes('Klient P'));
  // 5 falsche Versuche → Wartezeit, auch die richtige PIN geht dann nicht. [kette-ordner-zaehler] (Lücke Mutationstest Abläufe 13.12.2026):
  // Fehlversuche zählen über einen Neustart weiter (4 vor dem Neuladen + 1 danach = Wartezeit); vor dem 5. Versuch noch keine Wartezeit.
  const falsch = async (x) => { x.$('vgPinEin').value = '000000'; K.submit(x, x.$('vgPinEin').form); await K.bis(() => x.$('vgSperreMsg').textContent !== DE['vg.bitte'], 15000); await K.warte(100); }; // Zähler gespeichert
  for (let i = 0; i < 4; i++) await falsch(s2);
  ck('[kette-ordner-zaehler] 4 falsche PINs: noch keine Wartezeit, Knopf frei', !/Sekunden|Minute/.test(s2.$('vgSperreMsg').textContent) && !s2.d.querySelector('#vgSperre button[type=submit]').disabled, s2.$('vgSperreMsg').textContent);
  const s2n = K.seite(mem, { breite: 1280 });
  await K.bis(() => s2n.$('vgSperre') && !s2n.$('vgSperre').hidden);
  ck('[kette-ordner-zaehler] Neuladen nach 4 Fehlversuchen: noch keine Wartezeit', !/Sekunden|Minute/.test(s2n.$('vgSperreMsg').textContent) && !s2n.d.querySelector('#vgSperre button[type=submit]').disabled, s2n.$('vgSperreMsg').textContent);
  await falsch(s2n);
  ck('[kette-ordner-zaehler] 5. falsche PIN nach dem Neuladen: Zähler zählt weiter → Wartezeit 30 Sekunden, Knopf gesperrt', /30 Sekunden/.test(s2n.$('vgSperreMsg').textContent) && s2n.d.querySelector('#vgSperre button[type=submit]').disabled, s2n.$('vgSperreMsg').textContent);
  // Neuladen hebt die Wartezeit nicht auf
  const s3 = await oeffne(mem, { breite: 1280, fassung });
  await K.bis(() => s3.$('vgSperre') && !s3.$('vgSperre').hidden);
  ck('Neuladen während der Wartezeit: Wartezeit bleibt', /Sekunden/.test(s3.$('vgSperreMsg').textContent) && s3.d.querySelector('#vgSperre button[type=submit]').disabled);
  // Mit vorgestellter Uhr (Wartezeit vorbei): richtige PIN öffnet
  const s4 = await oeffne(mem, { breite: 1280, uhr: () => 60000, fassung });
  await K.bis(() => s4.$('vgSperre') && !s4.$('vgSperre').hidden);
  s4.$('vgPinEin').value = '582039'; K.submit(s4, s4.$('vgPinEin').form);
  await K.bis(() => s4.$('vgSperre').hidden, 15000);
  ck('richtige PIN nach der Wartezeit: geöffnet mit den Angaben', s4.$('vgSperre').hidden && miete(s4) === '512' && !s4.$('app').inert);
  // „Jetzt sperren“: speichert und lädt neu
  K.nav(s4, 'einst');
  K.tippe(s4, 'miete', '513');
  K.knopf(s4.$('setSicher'), DE['vg.pin.sperren']).click();
  await K.bis(() => s4.aus.neuStart > 0);
  const s5 = await oeffne(mem, { breite: 1280, fassung });
  await K.bis(() => s5.$('vgSperre') && !s5.$('vgSperre').hidden);
  s5.$('vgPinEin').value = '582039'; K.submit(s5, s5.$('vgPinEin').form);
  await K.bis(() => s5.$('vgSperre').hidden, 15000);
  ck('„Jetzt sperren“ mitten in der Eingabe: letzte Eingabe gespeichert', miete(s5) === '513');
  // PIN aus mit falscher, dann richtiger PIN
  K.nav(s5, 'einst');
  s5.$('vgPinSchalter').click();
  s5.$('vgPin0').value = '111111'; K.submit(s5, s5.$('vgPinForm'));
  await K.bis(() => s5.$('vgPinForm').textContent.includes(DE['vg.pin.altFalsch']), 15000);
  ck('PIN aus mit falscher PIN: bleibt an', s5.$('vgPinSchalter').getAttribute('aria-checked') === 'true');
  s5.$('vgPin0').value = '582039'; K.submit(s5, s5.$('vgPinForm'));
  await K.bis(() => !s5.$('vgPinForm'), 15000);
  await K.warte(100);
  ck('PIN aus: Angaben wieder lesbar gespeichert, Schalter aus', s5.$('vgPinSchalter').getAttribute('aria-checked') === 'false' && /513/.test(mem['lotse.state'] || ''));
  // „PIN vergessen“ auf dem Sperrbildschirm löscht alles (Gegenprobe Abbrechen)
  s5.$('vgPinSchalter').click(); s5.$('vgPin1').value = '582039'; s5.$('vgPin2').value = '582039'; K.submit(s5, s5.$('vgPinForm'));
  await K.bis(() => !s5.$('vgPinForm') && /"ct"/.test(mem['lotse.vorgaenge'] || ''), 15000);
  let frage = false;
  const s6 = await oeffne(mem, { breite: 390, confirm: () => frage, fassung });
  await K.bis(() => s6.$('vgSperre') && !s6.$('vgSperre').hidden);
  const vergessen = K.knopf(s6.$('vgSperre'), DE['vg.sperre.loeschen']);
  vergessen.click();
  ck('PIN vergessen, Rückfrage „Abbrechen“: nichts gelöscht', /"ct"/.test(mem['lotse.vorgaenge'] || '') && !s6.$('vgSperre').hidden);
  frage = true; vergessen.click();
  await K.bis(() => s6.$('vgSperre').hidden);
  ck('PIN vergessen, „Ja“: alles weg, App offen und leer', s6.$('vgSperre').hidden && !/"ct"/.test(mem['lotse.vorgaenge'] || '') && miete(s6) === '');
  ck('keine Skriptfehler (PIN)', [s, s2, s2n, s3, s4, s5, s6].every((x) => x.errors.length === 0), [s, s2, s2n, s3, s4, s5, s6].map((x) => x.errors.join(' | ')).join(' # '));
}

async function einzelSperre() {
  const mem = { 'lotse.ack': '1' };
  const s = K.seite(mem, { breite: 390 });
  K.nav(s, 'ordner');
  K.anlegen(s, 'Offen');
  K.anlegen(s, 'Geheim');
  // Sperre mitten in der Bearbeitung: Miete getippt, noch nicht gespeichert (Zeitgeber läuft)
  K.tippe(s, 'miete', '777');
  K.bearbeiten(s);
  K.knopf(K.zeile(s, 'Geheim'), DE['vgp.sperren']).click();
  s.$('vgGPin').value = '482913'; s.$('vgGPin2').value = '482913'; s.$('vgGKurz').value = '';
  K.submit(s, s.$('vgGForm'));
  await K.bis(() => !s.$('vgGForm'), 15000);
  ck('Sperren mitten in der Bearbeitung: anderer Vorgang offen, Miete nicht dorthin übernommen', K.offenName(s) === 'Offen' && miete(s) === '', miete(s));
  ck('gesperrter Vorgang: nur neutraler Titel, kein Name, keine Miete im Speicher', K.zeilen(s).includes(DE['vgp.titel']) && !/Geheim/.test(JSON.stringify(mem)) && !mieteIm(mem, 777));
  await K.warte(400);
  ck('auch nach dem Speichern keine Angaben des gesperrten Vorgangs im offenen', !mieteIm(mem, 777));
  // Kopf bei Beratung: nie für gesperrte; Kopie geht nicht (kein Knopf)
  K.bearbeiten(s);
  const liG = K.zeile(s, DE['vgp.titel']);
  ck('gesperrt: kein Umbenennen/Kopie, nur Aufheben und Löschen', !K.knopf(liG, DE['vg.kopie']) && !K.knopf(liG, DE['vg.umbenennen']) && !!K.knopf(liG, DE['vgp.aufheben']));
  K.bearbeiten(s, false);
  // 5 falsche PINs → Wartezeit
  s.d.querySelector('#setHaushalte button.vg-zeile[data-vg-name="' + DE['vgp.titel'] + '"]').click();
  for (let i = 0; i < 5; i++) {
    s.$('vgGPin').value = '000000'; K.submit(s, s.$('vgGForm'));
    await K.bis(() => !s.$('vgGForm').querySelector('button[type=submit]').disabled && s.$('vgGForm').textContent.includes(DE['vg.sperre.falsch']) || /Sekunden/.test(s.$('vgGForm').textContent), 15000);
    await K.warte(10);
  }
  ck('Vorgang: 5 falsche PINs → Wartezeit, Knopf gesperrt', /Sekunden/.test(s.$('vgGForm').textContent) && s.$('vgGForm').querySelector('button[type=submit]').disabled, s.$('vgGForm').textContent);
  // Neuladen nach Wartezeit: richtig öffnen, Angaben da
  await K.warte(400);
  const s2 = K.seite(mem, { breite: 390, uhr: () => 60000 });
  K.nav(s2, 'ordner');
  ck('Neuladen: gesperrter Vorgang bleibt zu', K.zeilen(s2).includes(DE['vgp.titel']) && K.offenName(s2) === 'Offen');
  s2.d.querySelector('#setHaushalte button.vg-zeile[data-vg-name="' + DE['vgp.titel'] + '"]').click();
  s2.$('vgGPin').value = '482913'; K.submit(s2, s2.$('vgGForm'));
  await K.bis(() => K.offenName(s2) === 'Geheim', 15000);
  ck('richtige PIN: geöffnet, Miete aus der Bearbeitung vor dem Sperren da', K.offenName(s2) === 'Geheim' && miete(s2) === '777', miete(s2));
  // Wechsel: wieder zu, nichts sichtbar
  s2.d.querySelector('#setHaushalte button.vg-zeile[data-vg-name="Offen"]').click();
  await K.warte(200);
  ck('Wechsel weg vom gesperrten: wieder zu, Miete weg', K.zeilen(s2).includes(DE['vgp.titel']) && miete(s2) === '' && !/Geheim/.test(JSON.stringify(mem)) && !mieteIm(mem, 777));
  // Gesperrten löschen geht ohne PIN (mit Rückfrage)
  K.bearbeiten(s2);
  K.knopf(K.zeile(s2, DE['vgp.titel']), DE['vg.loeschen']).click(); s2.$('loeschJa').click();
  await K.warte(50);
  ck('gesperrten Vorgang löschen: weg', !K.zeilen(s2).includes(DE['vgp.titel']));
  ck('keine Skriptfehler (Einzelsperre)', s.errors.length + s2.errors.length === 0, s.errors.concat(s2.errors).join(' | '));
}

async function autoLoeschen() {
  const mem = { 'lotse.ack': '1' };
  let versatz = 0;
  const s = K.seite(mem, { breite: 390, uhr: () => versatz });
  K.nav(s, 'ordner');
  K.anlegen(s, 'Alt'); K.tippe(s, 'miete', '300');
  // Angebot „automatisch löschen“ erscheint einmal; „Nein“ blendet es aus
  ck('Angebot automatisch löschen beim ersten benannten Vorgang', !!s.$('vgAngebot'));
  s.$('vgAngebotNein').click();
  ck('Angebot „Nein“: ausgeblendet, Einstellung bleibt „nie“', !s.$('vgAngebot') && mem['lotse.autoGefragt'] === '1');
  await K.warte(400); // Eingabe gespeichert, bevor die Uhr springt
  versatz = 40 * TAG;
  K.anlegen(s, 'Neu');
  await K.warte(50);
  K.nav(s, 'einst');
  let gefragt = 0;
  s.w.confirm = () => { gefragt++; return false; };
  s.$('vgTage').value = '30'; K.fire(s, s.$('vgTage'), 'change');
  ck('30 Tage würde sofort löschen: Rückfrage, Abbrechen lässt alles', gefragt === 1 && s.$('vgTage').value === '0' && /"Alt"/.test(mem['lotse.vorgaenge']));
  s.w.confirm = () => true;
  s.$('vgTage').value = '90'; K.fire(s, s.$('vgTage'), 'change');
  ck('90 Tage: nichts gelöscht (40 Tage alt)', /"Alt"/.test(mem['lotse.vorgaenge']) && s.$('vgMsgS').textContent === DE['vg.auto.ok']);
  s.$('vgTage').value = '30'; K.fire(s, s.$('vgTage'), 'change');
  await K.warte(50);
  ck('30 Tage: alter Vorgang gelöscht, neuer bleibt', !/"Alt"/.test(mem['lotse.vorgaenge'] || '') && !mieteIm(mem, 300) && s.$('vgMsgS').textContent === DE['vg.auto.weg'].replace('{n}', '1'));
  // Beim Start nach 31 Tagen: Meldung oben, geöffneter Vorgang weg
  await K.warte(400);
  const s2 = K.seite(mem, { breite: 390, uhr: () => versatz + 31 * TAG });
  await K.warte(100);
  ck('Start nach Ablauf: gemeldet, leer', /automatisch gelöscht/.test(s2.$('vgFehler') ? s2.$('vgFehler').textContent : '') && !/"Neu"/.test(mem['lotse.vorgaenge'] || ''));
  ck('Einstellung 30 Tage bleibt nach dem Löschen', s2.$('vgTage').value === '30');
  ck('keine Skriptfehler (automatisch löschen)', s.errors.length + s2.errors.length === 0, s.errors.concat(s2.errors).join(' | '));
}

async function sprachen() {
  for (const l of ['ar', 'fr']) {
    const mem = { 'lotse.ack': '1' };
    const s = K.seite(mem, { breite: l === 'ar' ? 390 : 1280 });
    K.nav(s, 'ordner');
    K.anlegen(s, 'Familie Ü');
    K.tippe(s, 'miete', '600');
    K.anlegen(s, 'Zweiter');
    // Sprachwechsel mitten im Ablauf: Formular „neuer Vorgang“ offen
    s.$('vgPlus').click();
    K.sprache(s, l);
    await K.bis(() => s.d.documentElement.lang === l || s.$('app').getAttribute('lang') === l, 4000);
    await K.warte(100);
    K.nav(s, 'ordner');
    const T = I18N[l];
    ck(l + ': Liste und „+“ in der neuen Sprache', K.zeilen(s).join('|') === 'Familie Ü|Zweiter' && s.$('vgPlus').textContent.includes(T['vg.plus']), s.$('vgPlus').textContent);
    ck(l + ': Leserichtung', (s.d.documentElement.dir || s.$('app').getAttribute('dir') || 'ltr') === (T['meta.dir'] || 'ltr'));
    s.d.querySelector('#setHaushalte button.vg-zeile[data-vg-name="Familie Ü"]').click();
    ck(l + ': Wechsel mit Meldung in der Sprache, Angaben da', miete(s) === '600' && s.$('vgMsg').textContent === T['vg.geoeffnet'].replace('{name}', 'Familie Ü'), s.$('vgMsg').textContent);
    K.bearbeiten(s);
    K.knopf(K.zeile(s, 'Zweiter'), T['vg.loeschen']).click();
    ck(l + ': Rückfrage in der Sprache', s.$('loeschJa').textContent === T['l.ja']);
    s.$('loeschJa').click();
    await K.warte(30);
    ck(l + ': gelöscht', !K.zeilen(s).length && !/Zweiter/.test(mem['lotse.vorgaenge'] || ''));
    ck(l + ': keine deutschen Reste in „Mein Ordner“', !/Vorgang|Bearbeiten|Löschen|Kopie/.test(K.sichtbar(s.$('setHaushalte'))), K.sichtbar(s.$('setHaushalte')));
    ck(l + ': keine Skriptfehler', s.errors.length === 0, s.errors.join(' | '));
  }
}

// [sprache-rest-undo] Fehlerart „Text, der bei einem Ereignis einmal gesetzt und beim Sprachwechsel nicht neu beschriftet wird“
// (Fund Zufallsreise 14.12.2026, Startwert 47516: „Der Vorgang ist gelöscht.“ blieb nach dem Wechsel auf Dari/Arabisch deutsch).
// Vorgang löschen, „Rückgängig“-Leiste offen, Sprache zweimal wechseln: Leiste in der neuen Sprache; „Rückgängig“ wirkt weiter.
async function undoSprache() {
  for (const fassung of [undefined, 'start']) {
    const F = ' (' + (fassung || 'voll') + ')';
    const mem = { 'lotse.ack': '1' };
    const s = await oeffne(mem, { fassung, lizenz: true });
    K.nav(s, 'ordner');
    K.anlegen(s, 'Familie Ü'); K.anlegen(s, 'Zweiter'); await K.warte(30);
    K.bearbeiten(s);
    K.knopf(K.zeile(s, 'Zweiter'), DE['vg.loeschen']).click(); s.$('loeschJa').click();
    await K.warte(30);
    ck('[sprache-rest-undo] gelöscht, Leiste deutsch' + F, !s.$('undoBar').hidden && s.$('undoText').textContent === DE['l.okEins'].replace('{name}', 'Zweiter'), s.$('undoText').textContent);
    for (const l of ['fa-AF', 'ar']) {
      if (fassung === 'start') K.nav(s, 'einst');
      K.sprache(s, l);
      await K.bis(() => s.d.documentElement.lang === l, 4000); await K.warte(30);
      const T = I18N[l];
      ck('[sprache-rest-undo] Rückgängig-Leiste nach Wechsel auf ' + l + ' in der neuen Sprache' + F, !s.$('undoBar').hidden && s.$('undoText').textContent === T['l.okEins'].replace('{name}', 'Zweiter'), s.$('undoText').textContent);
    }
    s.$('undoBtn').click(); await K.warte(50);
    K.nav(s, 'ordner');
    ck('[sprache-rest-undo] „Rückgängig“ nach dem Sprachwechsel holt den Vorgang zurück' + F, K.zeilen(s).includes('Zweiter'), K.zeilen(s));
    ck('[sprache-rest-undo] keine Skriptfehler' + F, s.errors.length === 0, s.errors.join(' | '));
    s.w.close();
  }
}

async function fassungen() {
  // Start: Vorgänge ausgeblendet (nur ein Vorgang), Ordner und Löschen funktionieren
  const ms = { 'lotse.ack': '1' };
  const s = K.seite(ms, { fassung: 'start' });
  K.nav(s, 'ordner');
  ck('Start: keine Vorgänge-Liste sichtbar', s.$('setHaushalte').hidden);
  K.nav(s, 'einst');
  ck('Start: „Sicherheit und Daten“ mit PIN und Löschen', !!s.$('vgPinSchalter') && !!s.$('vgAlle'));
  ck('Start: keine Skriptfehler', s.errors.length === 0, s.errors.join(' | '));
  // Pflege: Sie-Form in Ordner und Einstellungen, Vorgänge gehen
  const mp = { 'lotse.ack': '1' };
  const p = K.seite(mp, { fassung: 'pflege' });
  K.nav(p, 'ordner');
  K.anlegen(p, 'Mutter');
  K.anlegen(p, 'Vater');
  await K.warte(30);
  ck('Pflege: zwei Einträge in der Liste', K.zeilen(p).join('|') === 'Mutter|Vater', K.zeilen(p));
  const du = /\b(du|dein\w*|dich|dir)\b/i;
  K.nav(p, 'einst');
  const einst = [...p.$('v-einst').querySelectorAll('*')].filter((e) => !e.children.length && du.test(e.textContent)).map((e) => e.textContent.trim().slice(0, 80));
  ck('Pflege: keine Du-Form in den Einstellungen (auch „So rechnet SoLo“)', einst.length === 0, einst);
  K.nav(p, 'ordner');
  ck('Pflege: keine Du-Form in „Mein Ordner“', !du.test(K.sichtbar(p.$('v-ordner'))), (K.sichtbar(p.$('v-ordner')).match(du) || [])[0]);
  ck('Pflege: keine Skriptfehler', p.errors.length === 0, p.errors.join(' | '));
}

// Einstellungen: jede Unterseite öffnen und mit „← Zurück“ und Browser-/Android-Zurück verlassen, Anzeige-Schalter, Erinnerung, Rechtliches
async function einstellungen(fassung) {
  const F = ' (' + fassung + ')';
  const mem = { 'lotse.ack': '1' };
  const s = K.seite(mem, { fassung, breite: fassung === 'pflege' ? 390 : 1280 });
  await K.warte(60);
  K.nav(s, 'einst'); await K.warte(30);
  const seiten = [...s.d.querySelectorAll('#einstListe li:not([hidden]) > .zeile[data-seite]')].map((z) => z.getAttribute('data-seite')); // ohne Lizenz ist „Für Fachkräfte“ ausgeblendet ([ansicht-rs])
  // „Für Fachkräfte“ nur mit Profi-Lizenz (claude/ansicht-ratsuchende, test/test-ansicht-ratsuchende.js): ohne Lizenz nicht in der Liste
  ck('Einstellungen ohne Lizenz: keine Zeile „Für Fachkräfte“' + F, !seiten.includes('fach'), seiten);
  ck('Einstellungen: Unterseiten Anzeige, Erinnerungen, Sicherheit, Über' + F, ['anzeige', 'erinnern', 'sicher', 'about'].every((x) => seiten.includes(x)), seiten);
  for (const x of seiten) {
    s.d.querySelector('#einstListe .zeile[data-seite="' + x + '"]').click(); await K.warte(30);
    const u = s.d.querySelector('#v-einst .unterseite[data-seite="' + x + '"]');
    ck('Unterseite „' + x + '“ offen, Liste weg' + F, !u.hidden && s.$('einstListe').hidden);
    u.querySelector('[data-nav-zurueck]').click(); await K.warte(30);
    ck('„← Zurück“ aus „' + x + '“: Liste, Fokus auf der Zeile' + F, !s.$('einstListe').hidden && s.d.activeElement && s.d.activeElement.getAttribute('data-seite') === x);
  }
  // Browser-/Android-Zurück (Verlauf) aus einer Unterseite
  s.d.querySelector('#einstListe .zeile[data-seite="anzeige"]').click(); await K.warte(60);
  s.w.history.back();
  await K.bis(() => !s.$('einstListe').hidden, 3000);
  ck('Android-/Browser-Zurück aus „Anzeige“: zurück zur Liste' + F, !s.$('einstListe').hidden);
  // Große Schrift: an, bleibt nach dem Neuladen
  s.d.querySelector('#einstListe .zeile[data-seite="anzeige"]').click(); await K.warte(30);
  const grossVor = s.$('app').classList.contains('big');
  s.$('bigBtn').click(); await K.warte(400);
  ck('Große Schrift umgeschaltet' + F, s.$('app').classList.contains('big') !== grossVor && s.$('bigBtn').getAttribute('aria-checked') === String(!grossVor));
  // Einfache Sprache (nur Deutsch)
  const es = s.$('einfacheSpracheBtn');
  if (es && !es.closest('[hidden]')) {
    es.click(); await K.warte(100);
    ck('Einfache Sprache an: Schalter an' + F, es.getAttribute('aria-checked') === 'true');
    K.sprache(s, 'ar'); await K.warte(150);
    ck('Sprache Arabisch: Einfache Sprache nicht wählbar oder aus, rechts nach links' + F, (es.closest('[hidden]') || es.getAttribute('aria-checked') !== 'true' || es.getAttribute('aria-disabled') === 'true') && (s.d.documentElement.dir || s.$('app').getAttribute('dir')) === 'rtl');
    K.sprache(s, 'de'); await K.warte(150);
  }
  await K.warte(300);
  const s2 = K.seite(mem, { fassung, breite: 1280 });
  await K.warte(80);
  ck('Neuladen: große Schrift bleibt' + F, s2.$('app').classList.contains('big') !== grossVor);
  // Erinnerung an Fristen: Schalter, bleibt gespeichert
  K.nav(s2, 'einst'); s2.d.querySelector('#einstListe .zeile[data-seite="erinnern"]').click(); await K.warte(30);
  const fh = s2.$('friHinweisBtn'), fvor = fh.getAttribute('aria-checked');
  fh.click(); await K.warte(100);
  ck('Fristen-Erinnerung umgeschaltet' + F, fh.getAttribute('aria-checked') !== fvor);
  // Rechtliches: Datenschutz und Nutzungsbedingungen
  s2.$('legal') && null;
  s2.d.querySelector('#v-einst .unterseite[data-seite="erinnern"] [data-nav-zurueck]').click(); await K.warte(30);
  s2.d.querySelector('#einstListe .zeile[data-seite="about"]').click(); await K.warte(30);
  const ds = s2.$('infoDatenschutz');
  ck('Datenschutz-Link führt auf die passende Datenschutzerklärung (https)' + F, !!ds && /^https:\/\/.+\/datenschutz(-pflege)?\.html$/.test(ds.getAttribute('href')) && (fassung === 'pflege') === /pflege/.test(ds.getAttribute('href')), ds && ds.getAttribute('href'));
  if (fassung !== 'pflege') ck('Nutzungsbedingungen-Link (https)' + F, !!s2.$('infoNutzung') && /^https:\/\/.+\/nutzungsbedingungen\.html$/.test(s2.$('infoNutzung').getAttribute('href')));
  s2.$('legalBtn2').click(); await K.warte(30);
  ck('Impressum/Datenschutz in der App geöffnet' + F, !s2.$('legal').hidden);
  s2.w.history.back(); await K.bis(() => s2.$('legal').hidden, 3000);
  ck('Zurück schließt Impressum/Datenschutz zuerst' + F, s2.$('legal').hidden && akt2(s2) === 'v-einst');
  ck('keine Skriptfehler (Einstellungen)' + F, s.errors.length + s2.errors.length === 0, s.errors.concat(s2.errors).join(' | '));
}
const akt2 = (s) => (s.d.querySelector('.ansicht:not([hidden])') || {}).id;

(async () => {
  await einstellungen('voll');
  await einstellungen('start');
  await einstellungen('pflege');
  await ablaufVoll(390);
  await ablaufVoll(1280);
  await ablaufVoll(390, 'start');
  await fuenfzig();
  await pinKette();
  await pinKette('start');
  await pinKette('start-privat');
  await einzelSperre();
  await autoLoeschen();
  await sprachen();
  await undoSprache();
  await fassungen();
  ende();
})().catch((e) => { console.log('FAIL [kette-ordner] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
