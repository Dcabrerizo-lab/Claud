// Prozesskette Beratungsmodus und Profi-Lizenz [kette-profi] (Vorgabe David 13.12.2026, Auftrag „Finde Fehler“).
// Gebaute App (dist) mit Testlizenz (eigenes Schlüsselpaar nur im Speicher dieses Tests, test/profi-testlizenz.js; nie ein Schlüssel im Repo,
// die Lizenzprüfung im Produkt bleibt unverändert). Ablauf über die Bedienung: Beratungsmodus an/aus, Lizenz einlesen (kaputt, fremd signiert,
// abgelaufen, Demo, gültig), entfernen, gespeicherte abgelaufene Lizenz beim Start (Fund: „Lizenz entfernen“ fehlte), Vorgang-Kopf
// (nur Beratung, mehrere Vorgänge, nie für gesperrte), Gesprächsansicht zweisprachig (Arabisch und Französisch, Handy 390 px und PC 1280 px),
// „Für Klient zusammenstellen“ mit Drucken, Zusammenspiel mit Vorgangswechsel und Sperre, „Alles löschen“ entfernt die Lizenz.
// Pflege: kein Beratungsmodus (bewusst). Start: Beratungsmodus vorhanden.
// Lücke aus dem Mutationstest Abläufe (13.12.2026): [kette-profi-knoepfe] Drucken/Teilen im Klient-Blatt folgen dem Inhalt (alles abgewählt → aus
// mit Hinweis „leer“, wieder gewählt → an; „ganzer Vorgang“ → ausgeblendet und aus; zurück → sichtbar und an). Aufruf: node test/test-kette-profi.js
'use strict';
const K = require('./kette-hilfe.js');
process.env.SOLO_EINZELPIN = '1'; // alter Weg: einzeln gesperrte Vorgänge lassen sich weiter öffnen (seit 26.12.2026 nicht mehr neu sperren)
const I18N = require('../dist/i18n-start.js');
const { testLizenzen, alsCode } = require('./profi-testlizenz.js');
const ZUSATZ = require('../src/lang/zusatz/de.json');
const KL = require('../src/lang/klient/de.json');
const { ck, ende } = K.pruefer('kette-profi');
const DE = I18N.de;
const DS = require('../dist/i18n-start.js').de; // Texte der Start-Fassung
const pl = (k, p) => String(ZUSATZ[k]).replace(/\{(\w+)\}/g, (m, n) => (p && p[n] != null ? p[n] : m));

async function lizenzLesen(s, code) {
  K.nav(s, 'einst');
  s.$('plCode').value = code; s.$('plEinlesen').click();
  const vor = s.$('plStatus').textContent;
  await K.bis(() => s.$('plStatus').textContent !== vor || code === '', 4000);
  await K.warte(20);
  return s.$('plStatus').textContent;
}
function beratung(s, an) { if ((s.$('beratungBtn').getAttribute('aria-checked') === 'true') !== an) s.$('beratungBtn').click(); }
async function ergebnis(s) { K.nav(s, 'start'); s.$('goLeistungen').click(); s.$('p1').click(); await K.warte(50); }

(async () => {
  const T = await testLizenzen();
  const fassung = (f) => T.html(K.roh(f));

  // ---------- Lizenz einlesen/entfernen (Voll, PC) ----------
  const mem = { 'lotse.ack': '1' };
  const s = K.seite(mem, { html: fassung('start'), breite: 1280 });
  await K.warte(50);
  K.nav(s, 'einst');
  ck('ohne Lizenz: Status „keine“, kein Entfernen-Knopf', s.$('plStatus').textContent === pl('pl.keine') && s.$('plEntfernen').hidden);
  ck('kaputter Code: „keine SoLo-Lizenz“', (await lizenzLesen(s, 'hallo{')) === pl('pl.format'));
  ck('fremd signiert: „beschädigt oder verändert“', (await lizenzLesen(s, T.fremd)) === pl('pl.signatur'));
  ck('Demo-Lizenz in der App: abgelehnt', (await lizenzLesen(s, alsCode(T.demo))) === pl('pl.demo'));
  ck('abgelaufen: Meldung mit Datum, nichts gespeichert', (await lizenzLesen(s, T.abgelaufen)) === pl('pl.abgelaufen', { bis: '31.12.2021' }) && !mem['lotse.profi']);
  const ok = await lizenzLesen(s, alsCode(T.gueltig));
  ck('gültige Lizenz als Code: Status mit Stelle und Datum, gespeichert', ok.startsWith(pl('pl.ok', { stelle: 'Test-Beratungsstelle', bis: '31.12.2099' })) && !!mem['lotse.profi'] && !s.$('plEntfernen').hidden, ok);
  ck('gültig, Beratungsmodus aus: Hinweis', ok.includes(pl('pl.beratungAus')));
  const nachKaputt = await lizenzLesen(s, 'kaputt');
  ck('ungültiger Code danach: Meldung sagt, dass die gespeicherte Lizenz weiter gilt', nachKaputt.startsWith(pl('pl.format')) && nachKaputt.includes(pl('pl.ok', { stelle: 'Test-Beratungsstelle', bis: '31.12.2099' })), nachKaputt);
  ck('ungültiger Code danach: gültige Lizenz bleibt gespeichert', nachKaputt.startsWith(pl('pl.format')) && s.w.SoloProfi.status().gueltig && !!mem['lotse.profi']);
  beratung(s, true);
  await K.warte(30);
  ck('Beratungsmodus an + Lizenz: Profi aktiv, Gesprächsansicht schaltbar', s.w.SoloProfi.aktiv() && s.$('zsBtn').getAttribute('aria-disabled') !== 'true');
  beratung(s, false);
  await K.warte(30);
  ck('Beratungsmodus aus: Profi nicht aktiv, Gesprächsansicht gesperrt', !s.w.SoloProfi.aktiv() && s.$('zsBtn').getAttribute('aria-disabled') === 'true');
  beratung(s, true);

  // ---------- Vorgang-Kopf ----------
  K.nav(s, 'ordner');
  ck('Kopf: ein Vorgang → kein Kopf', !s.$('vgAktiv') || s.$('vgAktiv').hidden);
  K.anlegen(s, 'Familie K');
  K.anlegen(s, 'Herr L');
  await K.warte(30);
  ck('Kopf: zwei Vorgänge im Beratungsmodus → „Geöffneter Vorgang: Herr L“', s.$('vgAktiv') && !s.$('vgAktiv').hidden && s.$('vgAktiv').textContent.includes(DE['vg.kopf'].replace('{name}', 'Herr L')));
  beratung(s, false);
  ck('Kopf: Beratungsmodus aus → weg', s.$('vgAktiv').hidden);
  beratung(s, true);
  // Für Klient zusammenstellen: Blatt öffnen, Drucken, Wechsel schließt das Blatt
  K.tippe(s, 'p-name', 'Lena Lustig');
  await ergebnis(s);
  ck('Ergebnis im Beratungsmodus: „Für Klient zusammenstellen“ da', !s.$('kbOpen').hidden);
  s.$('kbOpen').click();
  ck('Blatt offen: Überschrift, App im Blatt-Modus', !s.$('klientBlatt').hidden && s.$('h-kb').textContent === KL['kb.h'] && s.$('app').classList.contains('pm'));
  s.$('kbVorschau').click();
  const druck0 = s.aus.druck;
  if (s.$('kbDruck') && !s.$('kbDruck').hidden && !s.$('kbDruck').disabled) s.$('kbDruck').click();
  await K.bis(() => s.aus.druck > druck0, 3000);
  ck('Blatt drucken: Druckdialog', s.aus.druck > druck0);
  // Vorgangswechsel bei offenem Blatt (z. B. über die Suche oder einen Fehler im Ablauf): Blatt zu, nichts vom vorigen
  K.nav(s, 'ordner');
  s.d.querySelector('#setHaushalte button.vg-zeile[data-vg-name="Familie K"]').click();
  ck('Wechsel bei offenem Blatt: Blatt geschlossen und leer, App wieder normal', s.$('klientBlatt').hidden && s.$('kbSeite').textContent === '' && !s.$('app').classList.contains('pm'));
  ck('Kopf zeigt jetzt „Familie K“', s.$('vgAktiv').textContent.includes('Familie K'));
  // Sperre des geöffneten Vorgangs: Kopf zeigt nie einen gesperrten Vorgang, Blatt zu
  await ergebnis(s); // Beispiel öffnet einen neuen Vorgang ohne Namen
  K.nav(s, 'ordner'); K.bearbeiten(s);
  { const li = s.d.querySelector('#setHaushalte .vg-offen'); K.knopf(li, DE['vg.umbenennen']).click(); li.querySelector('.vg-umb input').value = 'Fall M'; K.submit(s, li.querySelector('.vg-umb')); }
  await ergebnis(s);
  ck('Beispiel in einem benannten Vorgang öffnet einen neuen (Fall M bleibt)', K.offenName(s) !== 'Fall M');
  K.nav(s, 'ordner');
  s.d.querySelector('#setHaushalte button.vg-zeile[data-vg-name="Fall M"]').click();
  K.nav(s, 'start'); s.$('goLeistungen').click();
  s.$('kbOpen').click();
  ck('Blatt für „Fall M“ offen', !s.$('klientBlatt').hidden);
  K.nav(s, 'ordner'); K.bearbeiten(s, true);
  K.knopf(K.zeile(s, 'Fall M'), DE['vgp.sperren']).click();
  s.$('vgGPin').value = '482913'; s.$('vgGPin2').value = '482913';
  K.submit(s, s.$('vgGForm'));
  await K.bis(() => !s.$('vgGForm'), 15000);
  ck('Sperre bei offenem Blatt: Blatt zu und leer', s.$('klientBlatt').hidden && s.$('kbSeite').textContent === '');
  ck('Sperre: Kopf zeigt einen anderen Vorgang', !!s.$('vgAktiv') && !s.$('vgAktiv').hidden && !s.$('vgAktiv').textContent.includes('Fall M'), s.$('vgAktiv').textContent);
  { const sb = K.sichtbar(s.d.body); ck('Sperre: gesperrter Name nirgends sichtbar', !sb.includes('Fall M'), sb.slice(Math.max(0, sb.indexOf('Fall M') - 200), sb.indexOf('Fall M') + 50)); }
  // Blatt danach: gesperrter Vorgang ohne Namen in der Auswahl
  await ergebnis(s);
  s.$('kbOpen').click();
  ck('Blatt nach der Sperre: gesperrter Vorgang ohne Namen in der Auswahl', !s.$('klientBlatt').textContent.includes('Fall M') && s.$('klientBlatt').textContent.includes('Familie K'));
  // Gegenprobe Schutz: anderen (nicht geöffneten) Vorgang bei offenem Blatt sperren → Blatt zu (keine veraltete Auswahl mit seinem Namen)
  K.nav(s, 'ordner'); K.bearbeiten(s, true);
  K.knopf(K.zeile(s, 'Familie K'), DE['vgp.sperren']).click();
  s.$('vgGPin').value = '482913'; s.$('vgGPin2').value = '482913';
  K.submit(s, s.$('vgGForm'));
  await K.bis(() => !s.$('vgGForm'), 15000);
  ck('anderen Vorgang bei offenem Blatt gesperrt: Blatt zu, Name nicht mehr im Blatt', s.$('klientBlatt').hidden && !s.$('klientBlatt').textContent.includes('Familie K'));
  await ergebnis(s);
  s.$('kbOpen').click();
  s.$('kbClose').click();
  ck('Blatt schließen: leer, PIN/Code vergessen', s.$('kbSeite').textContent === '' && s.$('kwBox').textContent === '');

  // ---------- Gesprächsansicht zweisprachig ----------
  for (const [l, breite] of [['ar', 390], ['fr', 1280], ['ar', 1280]]) {
    const m2 = { 'lotse.ack': '1', 'lotse.profi': mem['lotse.profi'] };
    const g = K.seite(m2, { html: fassung('start'), breite });
    await K.warte(80);
    await K.bis(() => g.w.SoloProfi && g.w.SoloProfi.frei(), 3000); // Beratungsmodus erst, wenn die gespeicherte Lizenz geprüft ist (13.12.2026)
    K.nav(g, 'einst'); beratung(g, true);
    await K.bis(() => g.$('zsBtn').getAttribute('aria-disabled') !== 'true', 3000);
    g.$('zsBtn').click();
    K.sprache(g, l);
    await K.warte(150);
    await ergebnis(g);
    const cards = g.$('cards');
    const T2 = I18N[l];
    ck(l + ' ' + breite + ' px: Ergebnis zweispaltig (links ' + l + ', rechts Deutsch)', cards.classList.contains('zs-an') && !!cards.querySelector('.zs-links[lang="' + l + '"]') && !!cards.querySelector('.zs-rechts[lang="de"]'));
    ck(l + ': Leserichtung je Spalte', cards.querySelector('.zs-links').getAttribute('dir') === (T2['meta.dir'] === 'rtl' ? 'rtl' : 'ltr') && cards.querySelector('.zs-rechts').getAttribute('dir') === 'ltr');
    ck(l + ': keine doppelten IDs', (() => { const ids = [...g.d.querySelectorAll('[id]')].map((e) => e.id); return ids.length === new Set(ids).size; })());
    const knopfDe = cards.querySelector('.zs-knopf');
    ck(l + ': Handy-Knopf „Auf Deutsch zeigen“ in der App-Sprache', !!knopfDe && knopfDe.textContent === I18N[l]['kb.gs.de']);
    knopfDe.click();
    ck(l + ': Knopf schaltet die Zeile um', knopfDe.getAttribute('aria-pressed') === 'true' && knopfDe.closest('.zs-zeile').classList.contains('zs-de-zeigen'));
    // Sprachwechsel zurück auf Deutsch: einspaltig (Gesprächsansicht nur bei fremder Sprache)
    K.sprache(g, 'de');
    await K.warte(150);
    ck(l + ': zurück auf Deutsch → einspaltig', !g.$('cards').classList.contains('zs-an'));
    // Lizenz entfernt mitten im Gespräch: sofort einspaltig
    K.sprache(g, l); await K.warte(150);
    K.nav(g, 'einst'); g.$('plEntfernen').click();
    await ergebnis(g);
    ck(l + ': Lizenz entfernt → Gesprächsansicht aus, Schalter gesperrt', !g.$('cards').classList.contains('zs-an') && g.$('zsBtn').getAttribute('aria-disabled') === 'true');
    ck(l + ': keine Skriptfehler', g.errors.length === 0, g.errors.join(' | '));
  }

  // ---------- Gespeicherte, inzwischen abgelaufene Lizenz beim Start ----------
  const m3 = { 'lotse.ack': '1', 'lotse.profi': JSON.parse(JSON.stringify(T.abgelaufen)) };
  const a = K.seite(m3, { html: fassung('start'), breite: 390 });
  K.nav(a, 'einst');
  await K.bis(() => a.$('plStatus') && a.$('plStatus').textContent === pl('pl.abgelaufen', { bis: '31.12.2021' }), 5000);
  ck('gespeicherte abgelaufene Lizenz: Meldung „abgelaufen“, Profi nicht aktiv', a.$('plStatus').textContent === pl('pl.abgelaufen', { bis: '31.12.2021' }) && !a.w.SoloProfi.aktiv());
  ck('(gelb) gespeicherte abgelaufene Lizenz lässt sich entfernen', !a.$('plEntfernen').hidden);
  a.$('plEntfernen').click();
  ck('abgelaufene Lizenz entfernt: weg aus dem Speicher', !m3['lotse.profi'] && a.$('plStatus').textContent === pl('pl.entfernt'));

  // ---------- „Alles löschen“ entfernt die Lizenz ----------
  K.nav(s, 'einst');
  s.$('vgAlle').click(); s.$('loeschJa').click();
  await K.warte(100);
  ck('„Alles löschen“: Lizenz weg, Profi aus, Kopf weg', !mem['lotse.profi'] && !s.w.SoloProfi.status().gueltig && (!s.$('vgAktiv') || s.$('vgAktiv').hidden));
  ck('keine Skriptfehler (Voll)', s.errors.length + a.errors.length === 0, s.errors.concat(a.errors).join(' | '));

  // ---------- Fassungen ----------
  const st = K.seite({ 'lotse.ack': '1' }, { html: fassung('start'), breite: 390 });
  await K.warte(50);
  K.nav(st, 'einst');
  ck('Start: Beratungsmodus und Lizenz vorhanden', !!st.$('beratungBtn') && !!st.$('plCode'));
  ck('Start: gültige Lizenz einlesen', (await lizenzLesen(st, alsCode(T.gueltig))).startsWith(pl('pl.ok', { stelle: 'Test-Beratungsstelle', bis: '31.12.2099' })));
  beratung(st, true);
  await ergebnis(st);
  ck('Start: „Für Klient zusammenstellen“ im Beratungsmodus', !st.$('kbOpen').hidden);
  const qrStaende = [];
  { // [kette-profi-knoepfe] Knöpfe Drucken/Teilen an/aus je nach Inhalt des Blatts
    // Vorgang groß machen (lange, kaum komprimierbare Anschrift), damit „ganzer Vorgang“ nicht in einen QR-Code passt
    { let x = 1, lang = ''; for (let i = 0; i < 2500; i++) { x = (x * 48271) % 2147483647; lang += 'abcdefghijkmnopqrstuvwxyz0123456789'[x % 35]; } K.tippe(st, 'p-strasse', lang); await K.warte(50); }
    st.$('kbOpen').click(); await K.warte(30);
    const kn = () => ['kbDruck', 'kbTeilen'].map((id) => (st.$(id).hidden ? 'weg' : st.$(id).disabled ? 'aus' : 'an')).join('/');
    const haken = () => [...st.d.querySelectorAll('#kbWahl input[data-kb]')];
    const setze = (c, an) => { if (c.checked !== an) { c.checked = an; c.dispatchEvent(new st.w.Event('change', { bubbles: true })); } };
    ck('[kette-profi-knoepfe] Start: Blatt mit Inhalt → Drucken und Teilen an', haken().length > 0 && kn() === 'an/an' && st.$('kbSeite').querySelectorAll('.kb-abschnitt').length > 0, kn());
    // [kette-profi-teile] Gruppe „Fristen“ nur, wenn es offene Fristen gibt; je Frist ein Haken; eine gewählte Frist geht als Daten mit
    // (der Klient kann sie als Erinnerung übernehmen). Überlebende klient.js:465 (Gruppe), :198 (gespeicherte Fristen lesen).
    ck('[kette-profi-teile] Start: ohne Fristen keine Gruppe „Fristen“', !st.$('kbFristen'));
    st.$('kbClose').click(); await K.warte(20);
    { const z = (k) => { const d0 = new Date(); d0.setDate(d0.getDate() + k); return d0.toISOString().slice(0, 10); };
      st.w.FristenOrdner.hinzu({ art: 'eigen', titel: 'Unterlagen nachreichen', basis: { fest: z(20) }, quelle: 'hand' });
      st.w.FristenOrdner.hinzu({ art: 'eigen', titel: 'Termin beim Amt', basis: { fest: z(30) }, quelle: 'hand' }); }
    await K.warte(400);
    st.$('kbOpen').click(); await K.warte(30);
    const fh = () => [...st.d.querySelectorAll('#kbWahl input[data-kb="f"], #kbFristen input[type=checkbox]')];
    ck('[kette-profi-teile] Start: mit 2 Fristen Gruppe „Fristen“ mit 2 Haken', !!st.$('kbFristen') && new Set(fh()).size === 2, fh().length);
    { const inh = st.w.Klient.inhaltFuerWeitergabe();
      ck('[kette-profi-teile] Start: gewählte Fristen gehen als Daten mit (Auswahl, 2 Fristen)', inh && inh.typ === 'auswahl' && inh.fristen && inh.fristen.e.length === 2 && inh.fristen.e.every((x) => typeof x.id === 'string' && !x.erledigt), inh && inh.fristen); }
    // [kette-profi-fehler-meldung] Weitergeben scheitert: Meldung je Ursache (zu viel Inhalt, nicht weitergebbar, technisch) – nachgestellt
    // über die Weitergabe-Schnittstelle (Überlebende klient.js:279, :288: die Ursache wurde nicht ausgewertet)
    {
      const W0 = st.w.Weitergabe.packen;
      for (const [art, key] of [['zuGross', 'kw.f.zuGross'], ['schema', 'kw.f.schema'], ['technik', 'kw.f.technik'], ['unbekannt', 'kw.f.technik']]) {
        st.w.Weitergabe.packen = () => Promise.reject(Object.assign(new Error(art), { art }));
        for (const fn of ['dateiTeilen', 'qrZeigen']) {
          st.$('kwMsg').textContent = '';
          await st.w.Klient[fn]();
          ck('[kette-profi-fehler-meldung] Start: ' + fn + ' bei „' + art + '“ → „' + DS[key] + '“', st.$('kwMsg').textContent === DS[key], st.$('kwMsg').textContent);
        }
      }
      st.w.Weitergabe.packen = W0;
    }
    ck('[kette-profi-teile] Start: mit Inhalt kein Hinweis „nichts zum Zusammenstellen“', !st.$('kbWahl').textContent.includes(DS['kb.nichts']));
    haken().forEach((c) => setze(c, false)); await K.warte(20);
    ck('[kette-profi-knoepfe] Start: alles abgewählt → leeres Blatt mit Hinweis, Drucken und Teilen aus', kn() === 'aus/aus' && !!st.$('kbSeite').querySelector('.kb-leer') && !st.$('kbSeite').querySelector('.kb-abschnitt'), kn());
    const druck0 = st.aus.druck; st.$('kbDruck').click(); await K.warte(30);
    ck('[kette-profi-knoepfe] Start: ausgeschalteter Knopf druckt nichts', st.aus.druck === druck0);
    // [kette-profi-leer-meldung] Weitergeben ohne Auswahl: verständliche Meldung „Nichts ausgewählt“, nie „geht auf diesem Gerät nicht“
    // (Fehlerart falsche Fehlermeldung, Überlebender klient.js:288); beide Wege (SoLo-Datei, QR-Code), nichts geteilt
    for (const id of ['kwDateiBtn', 'kwQrBtn']) {
      st.aus.geteilt = null; st.$('kwMsg').textContent = '';
      await st.w.Klient[id === 'kwDateiBtn' ? 'dateiTeilen' : 'qrZeigen']();
      ck('[kette-profi-leer-meldung] Start: ' + id + ' ohne Auswahl → „' + DS['kb.leer'] + '“, nichts geteilt', st.$('kwMsg').textContent === DS['kb.leer'] && !st.aus.geteilt && (st.$('kwQr').hidden || !st.$('kwQr').querySelector('svg')), st.$('kwMsg').textContent);
    }
    setze(haken()[0], true); await K.warte(20);
    ck('[kette-profi-knoepfe] Start: ein Teil wieder gewählt → Drucken und Teilen an', kn() === 'an/an' && st.$('kbSeite').querySelectorAll('.kb-abschnitt').length === 1, kn());
    if (st.$('kwModus-vorgang')) {
      st.$('kwModus-vorgang').checked = true; st.$('kwModus-vorgang').dispatchEvent(new st.w.Event('change', { bubbles: true })); await K.warte(20);
      ck('[kette-profi-teile] Start: Hinweis zum ganzen Vorgang nur bei „ganzer Vorgang“', st.$('kwModus').textContent.includes(DS['kw.modus.vorgang.t']));
      // [kette-profi-qr] Passt der Inhalt nicht in einen QR-Code: Knopf „SoLo-Datei“ zuerst, sonst QR-Code zuerst (Lücke Mutationstest 13.12.2026)
      const reihe = async () => { const passt = await st.w.Klient.qrPruefen(); await K.warte(30); const q = st.$('kwQrBtn'); return { passt: !!passt, qrZuerst: q.parentNode.firstElementChild === q, hinweis: !st.$('kwQrHinweis').hidden }; };
      const rv = await reihe();
      ck('[kette-profi-qr] Start: ganzer Vorgang: Reihenfolge der Knöpfe passt zur QR-Prüfung (zu groß → Datei zuerst, mit Hinweis)', rv.qrZuerst === rv.passt && rv.hinweis === !rv.passt, JSON.stringify(rv));
      qrStaende.push(rv.passt);
      ck('[kette-profi-knoepfe] Start: „ganzer Vorgang“ → Drucken und Teilen ausgeblendet und aus', kn() === 'weg/weg' && st.$('kbDruck').disabled && st.$('kbTeilen').disabled, kn());
      st.$('kwModus-blatt').checked = true; st.$('kwModus-blatt').dispatchEvent(new st.w.Event('change', { bubbles: true })); await K.warte(20);
      ck('[kette-profi-knoepfe] Start: zurück zu „ausgewählte Teile“ → Drucken und Teilen sichtbar und an', kn() === 'an/an', kn());
      ck('[kette-profi-teile] Start: bei „ausgewählte Teile“ kein Hinweis zum ganzen Vorgang', !st.$('kwModus').textContent.includes(DS['kw.modus.vorgang.t']));
      const rb = await reihe();
      ck('[kette-profi-qr] Start: ein Teil gewählt: Reihenfolge der Knöpfe passt zur QR-Prüfung (passt → QR-Code zuerst)', rb.qrZuerst === rb.passt && rb.hinweis === !rb.passt, JSON.stringify(rb));
      qrStaende.push(rb.passt);
      ck('[kette-profi-qr] Start: beide Fälle geprüft (einmal zu groß, einmal passend)', qrStaende.includes(true) && qrStaende.includes(false), JSON.stringify(qrStaende));
    } else ck('[kette-profi-knoepfe] Start: Auswahl „ganzer Vorgang“ vorhanden', false);
    st.$('kbClose').click();
  }
  ck('Start: keine Skriptfehler', st.errors.length === 0, st.errors.join(' | '));
  const pf = K.seite({ 'lotse.ack': '1' }, { html: fassung('pflege'), breite: 390 });
  await K.warte(50);
  K.nav(pf, 'einst');
  // „Für Fachkräfte“ kann (paralleler Umbau: Beratungsmodus nur mit Lizenz) ganz fehlen; gibt es die Seite, dann ohne Lizenz-Einlesen und ohne Gesprächsansicht
  const fachZ = pf.d.querySelector('#einstListe .zeile[data-seite="fach"]');
  if (fachZ) { fachZ.click(); await K.warte(30); }
  ck('Pflege: keine Gesprächsansicht (bewusst)', !pf.$('zsBtn') || !!pf.$('zsBtn').closest('[hidden]') || !!pf.$('zsBtn').closest('.var-aus'));
  ck('Pflege: keine Skriptfehler', pf.errors.length === 0, pf.errors.join(' | '));
  ende();
})().catch((e) => { console.log('FAIL [kette-profi] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
