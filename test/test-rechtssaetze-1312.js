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
// [recht-wg-minijob-werbung] Fehlerart „Werbungskosten-Pauschale bei pauschal besteuertem Lohn“ (§ 14 Abs. 1 Satz 3 WoGG, WoGVwV Nr. 14.108 Abs. 3;
// Fable-Fund 13.12.2026): Minijob ohne Pauschale; 1 Person, Stufe III, Minijob 556 € + Rente 500 € → 556 + (500 − 8,50) × 0,9 = 998,35 €
{
  const mit = (eink) => W.pruefe({ personen: 1, stufe: 3, bruttokalt: 500, mitglieder: [{ art: 'lohn', brutto: 556, abzug: 0, abzugOffen: true, minijob: true }, { art: 'rente', brutto: 500, abzug: 10 }], bescheid: { einkommen: eink } }, Rules);
  const p = (r) => (r.posten.find((x) => x.key === 'einkommen') || {}).wirkung;
  const r0 = mit(998.35);
  ok('[recht-wg-minijob-werbung] Minijob ohne Werbungskosten-Pauschale: Rechnung 998,35 €, Bescheid 998,35 € passt', r0.rechnung.einkommen === 998.35 && p(r0) === 'passt', [r0.rechnung.einkommen, p(r0)]);
  ok('[recht-wg-minijob-werbung] individuell versteuerter Minijob mit Pauschale (895,85 €) gilt ebenfalls als passend', p(mit(895.85)) === 'passt', p(mit(895.85)));
  ok('[recht-wg-minijob-werbung] Gegenprobe: Bescheid über der höchsten Rechnung (1.100 €) bleibt „zu wenig“', p(mit(1100)) === 'zuWenig', p(mit(1100)));
  const lohn = W.pruefe({ personen: 1, stufe: 3, bruttokalt: 500, mitglieder: [{ art: 'lohn', brutto: 2000, abzug: 30 }], bescheid: {} }, Rules).rechnung.einkommen;
  ok('[recht-wg-minijob-werbung] Gegenprobe: normaler Lohn behält die Pauschale (2.000 € − 102,50 €) × 0,7 = 1.328,25 €', lohn === 1328.25, lohn);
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
      ok(`[recht-datenschutz] ${ort || '.'}/${d}: alte Sätze weg, Stand der letzten Änderung`, !/sagt sie (dir|Ihnen)\.|nicht verlassen, erhalten wir sie nie/.test(t) && t.includes(`Stand: ${/pflege/.test(d) ? 28 : 29}. Dezember 2026`));
      if (!sie) ok(`[recht-datenschutz] ${ort || '.'}/${d}: Abruf leerer Formulare beim Amt offen genannt (IP-Adresse, erst nach Tippen, keine Angaben)`, /<strong>Leere Formulare vom Amt<\/strong>/.test(t) && /[Vv]on selbst ruft sie nichts ab\. Angaben aus deinem Fall sendet sie dabei nicht\./.test(t) && /deine IP-Adresse, den Zeitpunkt, welches leere Formular/.test(t) && /Alle deine Angaben liegen verschlüsselt/.test(t) && /leeren Formulare .{0,200}unverschlüsselt/.test(t) && /keine Cookies/.test(t) && !/SoLo selbst baut keine Verbindung/.test(t));
      if (!sie) ok(`[recht-datenschutz] ${ort || '.'}/${d}: jeder Knopf, der den Abruf auslöst, ist genannt`, ['„Antrag erstellen“', '„Formular ansehen“', '„So speichern“', '„Formulare speichern“'].every((k) => t.includes(k)) && /steht vorher, von welchen Internetseiten die Formulare kommen/.test(t));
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
