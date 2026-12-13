// Rechtssätze nach der Fable-Rechtsprüfung 13.12.2026 (Stufe 3), je Fehlerart geprüft:
//  [recht-gsa-35]     Grundsicherung im Alter: Prüffrage zur Kostensenkung zitiert § 35 Abs. 2 und 3 SGB XII (nicht nur Abs. 2).
//  [recht-wg-9]       Wohngeld: Grund zur Kaltmiete nennt die kalten Nebenkosten ohne Heizung und Warmwasser (§ 9 WoGG).
//  [recht-frist-vorbei] „Meine Anträge“, Frist vorbei: „nach dieser Rechnung“, Hinweis auf späteren Zugang und fehlende Rechtsbehelfsbelehrung
//                     (Frist kann noch laufen), in allen Sprachen und in Einfacher Sprache; nie „abgelaufen (ausgerechnet)“ als Tatsache.
//  [recht-datenschutz] Datenschutzerklärungen (App, iOS, Pflege, Kopien in site/ und docs/): Beratungsstelle muss selbst erklären; Daten
//                     verlassen das Gerät nur beim eigenen Weitergeben/Teilen; Angaben über andere mit Einverständnis oder rechtlicher
//                     Vertretung; Pflege ohne „Beratungsmodus“; Stand 13. Dezember 2026.
// Aufruf: node test/test-rechtssaetze-1312.js
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const Rules = require('../src/rules.js');
const G = require('../erweiterungen/bescheid-gsa.js');
const W = require('../erweiterungen/bescheid-wg.js');
let n = 0, f = 0;
const ok = (name, c, info) => { n++; if (!c) { f++; console.log('FEHLER', name, info !== undefined ? JSON.stringify(info).slice(0, 500) : ''); } else console.log('ok  ', name); };

// GSA: Kürzung der Unterkunft → Prüffragen
{
  const r = G.pruefe({ personen: [{}], miete: { tatsaechlich: 600, heizung: 80 }, bescheid: { kdu: 560 } }, Rules);
  const fr = (r.posten.find((p) => p.key === 'kdu') || {}).fragen || [];
  ok('[recht-gsa-35] Prüffrage Kostensenkung: § 35 Abs. 2 und 3 SGB XII', fr.some((x) => x === 'Hat das Amt vorher mitgeteilt, dass die Kosten zu hoch sind, und zur Senkung aufgefordert (§ 35 Abs. 2 und 3 SGB XII)?') && !fr.some((x) => x.includes('(§ 35 Abs. 2 SGB XII)')), fr);
}
// Wohngeld: eigene Kaltmiete höher als im Bescheid
{
  const r = W.pruefe({ personen: 1, stufe: 3, bruttokalt: 600, mitglieder: [{ art: 'rente', brutto: 900, abzug: 10 }], bescheid: { bruttokalt: 500 } }, Rules);
  const g = (r.posten.find((p) => p.key === 'kalt') || {}).grund || '';
  ok('[recht-wg-9] Grund Kaltmiete: kalte Nebenkosten, ohne Heizung und Warmwasser (§ 9 WoGG)', /einschließlich der kalten Nebenkosten, ohne Kosten für Heizung und Warmwasser, beträgt 600,00 € \(§ 9 WoGG\)\./.test(g), g);
}
// Frist vorbei: alle Sprachen
{
  const dir = path.join(ROOT, 'src', 'lang', 'antraege');
  const de = JSON.parse(fs.readFileSync(path.join(dir, 'de.json'), 'utf8'))['ant.wid.vorbei'];
  ok('[recht-frist-vorbei] Deutsch: „Nach dieser Rechnung“, späterer Zugang, Rechtsbehelfsbelehrung, Beratungsstelle', /^Nach dieser Rechnung war der \{datum\} der letzte Tag, um dich gegen den Bescheid zu wehren\./.test(de) && /Kam der Brief später an oder fehlt im Bescheid der Hinweis, wie du dich wehren kannst \(Rechtsbehelfsbelehrung\), kann die Frist noch laufen\./.test(de) && /Beratungsstelle/.test(de), de);
  for (const d of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
    const t = JSON.parse(fs.readFileSync(path.join(dir, d), 'utf8'))['ant.wid.vorbei'] || '';
    ok(`[recht-frist-vorbei] ${d}: Datum, Fachbegriff Rechtsbehelfsbelehrung, kein „(ausgerechnet)“-Rest`, t.includes('{datum}') && t.includes('Rechtsbehelfsbelehrung') && !/\((ausgerechnet|calculated|calculé|wyliczone|calculat|рассчитано|розраховано|hesaplanmış|محسوبة|محاسبه‌شده|حساب شوې|la xisaabiyay)\)/.test(t), t);
  }
  const ef = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'lang', 'einfach', 'antraege.json'), 'utf8'))['ant.wid.vorbei'];
  ok('[recht-frist-vorbei] Einfache Sprache: Frist kann noch laufen (Brief später, Rechtsbehelfsbelehrung fehlt)', ef.includes('{datum}') && /Brief später/.test(ef) && /Rechtsbehelfsbelehrung/.test(ef) && /noch laufen/.test(ef), ef);
}
// Datenschutz
{
  for (const ort of ['', 'site', 'docs']) {
    for (const d of ['datenschutz.html', 'datenschutz-ios.html', 'datenschutz-pflege.html', 'datenschutz-pflege-ios.html']) {
      const p = path.join(ROOT, ort, d); if (!fs.existsSync(p)) { ok(`[recht-datenschutz] ${ort}/${d} vorhanden`, false); continue; }
      const t = fs.readFileSync(p, 'utf8').replace(/\s+/g, ' ');
      const sie = d.includes('pflege');
      const soll = sie
        ? ['wie sie damit umgeht, muss sie Ihnen selbst erklären. Fragen Sie sie danach.', 'Die Daten verlassen Ihr Gerät nur, wenn Sie sie selbst weitergeben oder teilen. Ausnahme: Soweit das Betriebssystem es zulässt, kann eine Sicherung oder ein Umzug des Geräts sie mitnehmen; ohne den Geräteschlüssel bleiben sie dort unlesbar (siehe „Verschlüsselung“). Wir erhalten sie nie.', 'nur mit ihrem Einverständnis oder wenn Sie sie rechtlich vertreten.']
        : ['wie sie damit umgeht, muss sie dir selbst erklären. Frag sie danach.', 'Deine Angaben verlassen dein Gerät nur, wenn du sie selbst weitergibst oder teilst. Ausnahme: Soweit das Betriebssystem es zulässt, kann eine Sicherung oder ein Umzug des Geräts sie mitnehmen; ohne den Geräteschlüssel bleiben sie dort unlesbar (siehe „Verschlüsselung“). Wir erhalten sie nie.', 'nur mit ihrem Einverständnis oder wenn du sie rechtlich vertrittst.'];
      const fehlt = soll.filter((s) => !t.includes(s));
      ok(`[recht-datenschutz] ${ort || '.'}/${d}: neue Sätze (Beratungsstelle, Weitergabe, Vertretung)`, !fehlt.length, fehlt);
      ok(`[recht-datenschutz] ${ort || '.'}/${d}: alte Sätze weg, Stand 13. Dezember 2026`, !/sagt sie (dir|Ihnen)\.|nicht verlassen, erhalten wir sie nie/.test(t) && t.includes('Stand: 13. Dezember 2026'));
      if (sie) ok(`[recht-datenschutz] ${ort || '.'}/${d}: Pflege ohne Beratungsmodus`, !/Beratungsmodus/.test(t));
    }
  }
}
// [recht-datenschutz-technik] Der Satz „Daten verlassen das Gerät nur …“ stimmt mit dem Code (Fable-Nachprüfung 13.12.2026, Punkt 8):
// Android ohne Cloud-Sicherung und ohne Übertragung von Gerät zu Gerät, iOS-Speicher vom Backup ausgenommen, Geräteschlüssel nur auf dem Gerät,
// keine Netzaufrufe beim Start und beim Bedienen ohne eigene Aktion, „Fehler melden“ nur als E-Mail-Entwurf (Knopf).
{
  const A = path.join(ROOT, 'app');
  const man = fs.readFileSync(path.join(A, 'android/app/src/main/AndroidManifest.xml'), 'utf8');
  const der = fs.readFileSync(path.join(A, 'android/app/src/main/res/xml/data_extraction_rules.xml'), 'utf8');
  ok('[recht-datenschutz-technik] Android: allowBackup="false" und dataExtractionRules gesetzt', /android:allowBackup="false"/.test(man) && /android:dataExtractionRules="@xml\/data_extraction_rules"/.test(man));
  ok('[recht-datenschutz-technik] Android 12+: Cloud-Sicherung und Gerät-zu-Gerät schließen alles aus', ['cloud-backup', 'device-transfer'].every((t) => { const m = new RegExp('<' + t + '>([\\s\\S]*?)</' + t + '>').exec(der); return m && ['root', 'file', 'database', 'sharedpref', 'external'].every((d) => m[1].includes(`domain="${d}" path="."`)); }));
  const ios = fs.readFileSync(path.join(A, 'ios/App/App/SoloSpeicherPlugin.swift'), 'utf8');
  ok('[recht-datenschutz-technik] iOS: Speicher mit isExcludedFromBackup = true', /isExcludedFromBackup = true/.test(ios));
  for (const d of ['datenschutz.html', 'datenschutz-pflege.html']) {
    const t = fs.readFileSync(path.join(ROOT, d), 'utf8');
    ok(`[recht-datenschutz-technik] ${d}: Satz nennt Sicherung/Umzug des Geräts als Ausnahme`, /Ausnahme: Soweit das Betriebssystem es zulässt, kann eine Sicherung oder ein Umzug des Geräts sie mitnehmen/.test(t));
  }
}
console.log(f ? `${f} von ${n} Prüfungen fehlgeschlagen` : `Alle ${n} Prüfungen bestanden`);
process.exit(f ? 1 : 0);
