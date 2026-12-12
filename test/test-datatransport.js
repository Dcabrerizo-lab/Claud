// Native Teile für Datenschutz (Benchmark Sicherheit, Dezember 2026), ohne Android-/iOS-Bau prüfbar:
//  - Android-Manifest entfernt beim Zusammenführen den Sendeweg von Google Datatransport (ML Kit): TransportBackendDiscovery mit tools:node="remove".
//    Die fertige APK prüft tools/apk-pruefen.sh (CI-Job Android); lokal gemessen am 01.12.2026: zusammengeführtes Manifest ohne Backend „cct“.
//  - Geräteschlüssel: Plugin SoloSchluessel auf Android (Keystore) und iOS (Schlüsselbund) vorhanden und registriert.
// Aufruf: node test/test-datatransport.js
'use strict';
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..', 'app');
const lies = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let n = 0, fails = 0;
const ck = (name, c) => { n++; if (!c) { fails++; console.log('FAIL', name); } else console.log('ok  ', name); };

const man = lies('android/app/src/main/AndroidManifest.xml');
ck('Manifest: tools-Namensraum', /xmlns:tools="http:\/\/schemas\.android\.com\/tools"/.test(man));
ck('[datatransport] Manifest: TransportBackendDiscovery wird entfernt (tools:node="remove")', /<service android:name="com\.google\.android\.datatransport\.runtime\.backends\.TransportBackendDiscovery" tools:node="remove" \/>/.test(man));
ck('Manifest: Planungsdienste bleiben (alte Ereignisse werden gelöscht statt gesendet, kein Absturz)', !/JobInfoSchedulerService"[^>]*tools:node="remove"/.test(man));
ck('[emoji2] Manifest: EmojiCompatInitializer wird entfernt (kein eigener Abruf der Emoji-Schrift durch die App, Issue #275; die WebView fragt sie weiter über die Play-Dienste an)', /<provider\s+android:name="androidx\.startup\.InitializationProvider"\s+android:authorities="\$\{applicationId\}\.androidx-startup"\s+android:exported="false"\s+tools:node="merge">\s*<meta-data android:name="androidx\.emoji2\.text\.EmojiCompatInitializer"\s+tools:node="remove" \/>\s*<\/provider>/.test(man));
// [netz-schrift] Netz-Test (tools/netz-auswertung.js): Schriftdaten der Google Play-Dienste sind nur Hinweis, eigener Verkehr von SoLo bleibt Befund.
// Der Selbsttest läuft sonst nur in den Schweren Tests; hier bei jeder CI (Sekundenbruchteile, ohne Netz).
{
  const r = require('child_process').spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', 'netz-auswertung.js'), '--selbsttest'], { encoding: 'utf8' });
  const aus = String(r.stdout);
  ck('[netz-schrift] Netz-Auswertung: Selbsttest bestanden', r.status === 0 && /Selbsttest Netz-Auswertung bestanden/.test(aus) && !/^FAIL/m.test(aus), aus.split('\n').filter((z) => /^FAIL/.test(z)).join(' | '));
  ck('[netz-schrift] Selbsttest deckt eigenen Verkehr trotz Schrift-Zeichen ab (Kernel-Zähler, Socket, Marke nur zum Teil, zweite Marke, Zählregeln nicht bestätigt)', ['Kernel-Zähler der App > 0: Befund', 'Socket der App nach außen: Befund', 'nur ein Teil der Datenzählung trägt die Marke', 'zweite Marke neben 0x6001', 'Zählregeln nicht bestätigt'].every((t) => aus.split('\n').some((z) => /^ok /.test(z) && z.includes(t))), aus);
  // [netz-ipv6] IPv6-Prüfung der WebView (UDP-connect() ohne Paket, Lauf 49012663919) nur Hinweis; TCP, alter Mitschnitt ohne Art, anderes Ziel,
  // Paket im Mitschnitt, Kernel-Zähler > 0, unbestätigte Zählregeln, fehlende/unbestätigte IPv6-Zählregel, kein lokaler Port, WLAN an bleiben Befund.
  ck('[netz-ipv6] Selbsttest: IPv6-Prüfung der WebView nur unter allen Bedingungen Hinweis', ['IPv6-Prüfung der WebView (udp6', 'TCP statt UDP: Befund', 'ohne Art: Befund', 'anderes Ziel (8844): Befund', 'Paket mit diesem Port im Mitschnitt: Befund', 'IPv6-Prüfung, aber Kernel-Zähler der App > 0: Befund', 'IPv6-Prüfung, aber Zählregeln nicht bestätigt', 'keine ip6tables-Zählregel', 'IPv6-Kontroll-Ping nicht gezählt', 'ohne lokalen Port', 'WLAN an'].every((t) => aus.split('\n').some((z) => /^ok /.test(z) && z.includes(t))), aus);
}
ck('Manifest: allowBackup aus', /android:allowBackup="false"/.test(man));
const java = lies('android/app/src/main/java/de/sozialleistungslotse/app/SoloSchluesselPlugin.java');
ck('Android: SoloSchluessel nutzt den AndroidKeyStore mit AES-GCM 256', /KeyStore\.getInstance\("AndroidKeyStore"\)/.test(java) && /BLOCK_MODE_GCM/.test(java) && /setKeySize\(256\)/.test(java) && /SecureRandom/.test(java));
ck('Android: Plugin registriert', /registerPlugin\(SoloSchluesselPlugin\.class\)/.test(lies('android/app/src/main/java/de/sozialleistungslotse/app/MainActivity.java')));
const swift = lies('ios/App/App/SoloSpeicherPlugin.swift');
ck('iOS: SoloSchluessel im Schlüsselbund, nur dieses Gerät, nur entsperrt', /jsName = "SoloSchluessel"/.test(swift) && /kSecAttrAccessibleWhenUnlockedThisDeviceOnly/.test(swift) && /SecRandomCopyBytes/.test(swift) && /import Security/.test(swift));
ck('iOS: Plugin registriert', /registerPluginInstance\(SoloSchluesselPlugin\(\)\)/.test(lies('ios/App/App/MainViewController.swift')));
ck('CI: fertige APK wird geprüft (tools/apk-pruefen.sh)', /tools\/apk-pruefen\.sh app\/android\/app\/build\/outputs\/apk\/debug\/app-debug\.apk/.test(fs.readFileSync(path.join(__dirname, '..', '.github', 'workflows', 'ci.yml'), 'utf8')));
console.log(fails ? '\n' + fails + ' von ' + n + ' FEHLGESCHLAGEN' : '\nNative Datenschutz-Teile: ' + n + ' Prüfungen bestanden');
process.exit(fails ? 1 : 0);
