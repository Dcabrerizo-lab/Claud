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
ck('[emoji2] Manifest: EmojiCompatInitializer wird entfernt (keine Emoji-Schrift aus dem Netz, Issue #275)', /<provider\s+android:name="androidx\.startup\.InitializationProvider"\s+android:authorities="\$\{applicationId\}\.androidx-startup"\s+android:exported="false"\s+tools:node="merge">\s*<meta-data android:name="androidx\.emoji2\.text\.EmojiCompatInitializer"\s+tools:node="remove" \/>\s*<\/provider>/.test(man));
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
