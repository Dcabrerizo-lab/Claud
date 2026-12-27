// Prozesskette Klient-Blatt und Weitergabe-Rückweg [kette-klient] (Mutationstest Abläufe, Issue #357, 14.12.2026). Gebaute App (dist, JSDOM).
// A) Android: liegengebliebene Kamerafotos im App-Bilderordner löschen (Klient.fotosAufraeumen, Klient.ordnerDa) – nur Dateien mit genau dem
//    Namen der Kamera (JPEG_JJJJMMTT_HHMMSS_n.jpg), nie Ordner, nie andere Dateien; ältere Plugin-Versionen (nur Namen) und neue (Objekte mit
//    Art); fehlender Ordner still übersprungen (Überlebende klient.js:681, :703, :705). Fehlerart „falsche Datei gelöscht / nichts gelöscht“.
// B) Ratsuchende → Beratung: der selbst gewählte Name des Vorgangs geht mit, von der App vergebene Namen („Ohne Namen“, „Von der Beratung“)
//    nicht (Überlebender klient.js:482). Fehlerart „Name fehlt oder fremdsprachiger App-Text beim Empfänger“.
// Aufruf: node test/test-kette-klient.js
'use strict';
const K = require('./kette-hilfe.js');
const I18N = require('../dist/i18n-start.js');
const { ck, ende } = K.pruefer('kette-klient');
const DE = I18N.de;

(async () => {
  const s = K.seite({ 'lotse.ack': '1' }, { fassung: 'start' });
  await K.warte(50);
  const Kl = s.w.Klient;
  ck('Klient-Modul geladen (Start)', !!Kl && typeof Kl.fotosAufraeumen === 'function' && typeof Kl.ordnerDa === 'function');

  // ---------- A) Android-Fotos ----------
  const fsys = (oben, bilder, opt) => {
    const log = { gelesen: [], geloescht: [] };
    return { log, readdir: async ({ path, directory }) => { log.gelesen.push(directory + ':' + path); if (path === '') return { files: oben }; if (opt && opt.fehler) throw new Error('kaputt'); return { files: bilder }; },
      deleteFile: async ({ path, directory }) => { if (opt && opt.loeschFehler && path.endsWith('_2.jpg')) throw new Error('gesperrt'); log.geloescht.push(directory + ':' + path); } };
  };
  const FOTO = ['JPEG_20261121_101500_1.jpg', 'JPEG_20261121_101501_2.jpg'];
  const ANDERE = ['IMG_1234.jpg', 'JPEG_2026_1.jpg', 'brief.pdf', 'JPEG_20261121_101500_1.jpg.bak', 'xJPEG_20261121_101500_1.jpg'];
  {
    const f = fsys([{ name: 'Pictures', type: 'directory' }], FOTO.map((name) => ({ name, type: 'file' })).concat(ANDERE.map((name) => ({ name, type: 'file' })), [{ name: 'JPEG_20261121_101502_3.jpg', type: 'directory' }]));
    const n = await Kl.fotosAufraeumen(f);
    ck('[kl-foto] neue Plugin-Version: genau die Kamerafotos gelöscht (2), andere Dateien und ein Ordner mit Fotonamen bleiben', n === 2 && JSON.stringify(f.log.geloescht.sort()) === JSON.stringify(FOTO.map((x) => 'EXTERNAL:Pictures/' + x).sort()), f.log);
  }
  {
    const f = fsys(['Pictures', 'Andere'], FOTO.concat(ANDERE));
    ck('[kl-foto] ältere Plugin-Version (nur Namen): Ordner erkannt, Kamerafotos gelöscht', (await Kl.fotosAufraeumen(f)) === 2 && f.log.geloescht.length === 2, f.log);
  }
  {
    const f = fsys([{ name: 'Pictures' }], FOTO.map((name) => ({ name })));
    ck('[kl-foto] Einträge ohne Art (Objekt mit Namen): Ordner und Fotos erkannt', (await Kl.fotosAufraeumen(f)) === 2, f.log);
  }
  {
    const f = fsys([{ name: 'Pictures', type: 'file' }], FOTO);
    ck('[kl-foto] „Pictures“ ist eine Datei: nichts gelesen, nichts gelöscht', (await Kl.fotosAufraeumen(f)) === 0 && f.log.gelesen.join() === 'EXTERNAL:' && !f.log.geloescht.length, f.log);
  }
  {
    const f = fsys([{ name: 'Daten', type: 'directory' }, 'Bilder'], FOTO);
    ck('[kl-foto] Ordner fehlt (frische Installation): still übersprungen, kein Lesen darauf', (await Kl.fotosAufraeumen(f)) === 0 && f.log.gelesen.join() === 'EXTERNAL:', f.log);
  }
  {
    const f = fsys([{ name: 'Pictures', type: 'directory' }], FOTO, { loeschFehler: true });
    ck('[kl-foto] ein Foto gesperrt: das andere trotzdem gelöscht, Zählung stimmt', (await Kl.fotosAufraeumen(f)) === 1, f.log);
  }
  {
    const f = fsys([{ name: 'Pictures', type: 'directory' }], null);
    ck('[kl-foto] Ordner ohne Liste: 0, kein Absturz', (await Kl.fotosAufraeumen(f)) === 0);
    const g = fsys([{ name: 'Pictures', type: 'directory' }], FOTO, { fehler: true });
    ck('[kl-foto] Lesefehler: 0, kein Absturz', (await Kl.fotosAufraeumen(g)) === 0);
    ck('[kl-foto] ohne Plugin oder ohne Löschen: 0', (await Kl.fotosAufraeumen(null)) === 0 && (await Kl.fotosAufraeumen({ readdir: async () => ({ files: [] }) })) === 0 && (await Kl.fotosAufraeumen({ deleteFile: async () => {} })) === 0);
  }
  ck('[kl-ordner] ordnerDa: Name als Text, Objekt ohne Art, Objekt als Ordner ja; als Datei, anderer Name, keine Liste nein',
    (await Kl.ordnerDa({ readdir: async () => ({ files: ['Inbox'] }) }, 'D', 'Inbox')) && (await Kl.ordnerDa({ readdir: async () => ({ files: [{ name: 'Inbox' }] }) }, 'D', 'Inbox')) &&
    (await Kl.ordnerDa({ readdir: async () => ({ files: [{ name: 'Inbox', type: 'directory' }] }) }, 'D', 'Inbox')) && !(await Kl.ordnerDa({ readdir: async () => ({ files: [{ name: 'Inbox', type: 'file' }] }) }, 'D', 'Inbox')) &&
    !(await Kl.ordnerDa({ readdir: async () => ({ files: [{ name: 'Andere', type: 'directory' }, 'Inbox2'] }) }, 'D', 'Inbox')) && !(await Kl.ordnerDa({ readdir: async () => ({}) }, 'D', 'Inbox')) && !(await Kl.ordnerDa({ readdir: async () => null }, 'D', 'Inbox')));
  // ---------- A2) App-Cache: Reste vom Teilen (.solo, PDF, Seitenbilder, CSV mit festen Namen) – nichts anderes ----------
  {
    const RESTE = ['SoLo-Vorgang.solo', 'Brief.PDF', 'solo-pdfseite-3.jpg', 'Haushaltsbuch-2026-12-14.csv', 'Schulden-2026-01-02.csv', 'SoLo-Statistik-2026.csv', 'SoLo-Statistik-Geraet-2026-12.json', 'Belege-2026.csv'];
    const BLEIBT = ['foto.jpg', 'Haushaltsbuch.csv', 'notiz.txt', 'solo-pdfseite-x.jpg', 'Belege-26.csv', 'WebView', 'a.solo.bak'];
    const log = [];
    const fsC = { readdir: async ({ path, directory }) => ({ files: RESTE.slice(0, 4).map((name) => ({ name, type: 'file' })).concat(RESTE.slice(4), BLEIBT.map((name) => ({ name, type: 'file' })), [{ name: 'ordner.solo', type: 'directory' }]) }),
      deleteFile: async ({ path, directory }) => { log.push(directory + ':' + path); } };
    const n = await Kl.cacheAufraeumen(fsC);
    ck('[kl-cache] genau die Reste vom Teilen gelöscht (8), andere Dateien und Ordner bleiben', n === 8 && JSON.stringify(log.slice().sort()) === JSON.stringify(RESTE.map((x) => 'CACHE:' + x).sort()), log);
    ck('[kl-cache] ohne Plugin oder bei Lesefehler: 0, kein Absturz', (await Kl.cacheAufraeumen(null)) === 0 && (await Kl.cacheAufraeumen({ readdir: async () => { throw new Error('x'); }, deleteFile: async () => {} })) === 0 && (await Kl.cacheAufraeumen({ readdir: async () => ({}), deleteFile: async () => {} })) === 0);
  }
  s.w.close();

  // ---------- B) Name beim Weitergeben an die Beratung ----------
  for (const [name, soll, art] of [['Familie Test', 'Familie Test', 'eigener Name'], [DE['vg.ohneName'], '', 'App-Name „Ohne Namen“'], [DE['kw.imp.standardName'], '', 'App-Name „Von der Beratung“']]) {
    const mem = { 'lotse.ack': '1' };
    const v = K.seite(mem, {});
    await K.warte(50);
    K.nav(v, 'ordner'); K.anlegen(v, name); await K.warte(30);
    K.nav(v, 'start'); if (v.$('goLeistungen')) v.$('goLeistungen').click();
    K.tippe(v, 'miete', '610'); await K.warte(400);
    K.nav(v, 'ordner'); await K.warte(50);
    const inh = v.w.Klient.rsInhalt();
    ck('[kl-rs-name] ' + art + ': Name im Inhalt „' + soll + '“', inh && inh.name === soll && inh.von === 'rs', inh && inh.name);
    ck('[kl-rs-name] ' + art + ': keine Skriptfehler', v.errors.length === 0, v.errors);
    v.w.close();
  }
  ende();
})().catch((e) => { console.log('FAIL [kette-klient] Abbruch: ' + (e && e.stack || e)); process.exit(1); });
