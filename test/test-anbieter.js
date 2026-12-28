// Anbieter je Plattform: Android und Web David Cabrerizo y Polo (voller Name wie in LICENSE), Apple (iPhone) Natascha Cabrerizo y Polo.
// Prüft beide Datenschutzerklärungen (Hauptordner, site/, docs/ für GitHub Pages) und die Store-Texte.
const fs = require('fs'), path = require('path'); const R = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
let n = 0, fails = 0; const ck = (name, c) => { n++; if (!c) { fails++; console.log('FAIL [anbieter] ' + name); } };
for (const d of ['', 'site/', 'docs/']) {
  const a = R(d + 'datenschutz.html'), i = R(d + 'datenschutz-ios.html');
  ck(d + 'datenschutz.html: Verantwortlich David Cabrerizo y Polo, nicht Natascha', /<h2>Verantwortlich<\/h2>\s*<p>David Cabrerizo y Polo<br>/.test(a) && !/Natascha/.test(a));
  ck(d + 'datenschutz-ios.html: Verantwortlich Natascha Cabrerizo y Polo, nicht David', /<h2>Verantwortlich<\/h2>\s*<p>Natascha Cabrerizo y Polo<br>/.test(i) && !/David/.test(i));
  // Einzige gewollte inhaltliche Abweichung (Fable gelb, Commit 255b83c6a, 13.12.2026): der Satz zum Dokument-Scanner der Google Play-Dienste
  // steht nur in der Android-/Web-Erklärung (iPhone: Apple VisionKit, keine Play-Dienste). Er muss dort stehen und darf in iOS nicht stehen.
  const NUR_ANDROID = ' Ausnahme: Der Dokument-Scanner auf Android gehört zu den Google Play-Diensten; ob diese dabei Diagnosedaten an Google senden, kann SoLo nicht abschalten (siehe unten).';
  ck(d + 'Satz zu den Play-Diensten nur in der Android-Erklärung', a.includes(NUR_ANDROID) && !i.includes('Play-Diensten; ob diese dabei'));
  ck(d + 'beide Fassungen sonst gleich (nur Name, Geltungsbereich und Play-Dienste-Satz verschieden)', a.replace(NUR_ANDROID, '').replace(/David Cabrerizo y Polo/g, 'X').replace(/<p class="stand">.*<\/p>/, '') === i.replace(/Natascha Cabrerizo y Polo/g, 'X').replace(/<p class="stand">.*<\/p>/, ''));
}
for (const f of ['datenschutz.html', 'site/datenschutz.html', 'docs/datenschutz.html', 'datenschutz-ios.html', 'site/datenschutz-ios.html', 'docs/datenschutz-ios.html']) {
  const x = R(f);
  ck(f + ': Haushaltsbuch nur auf dem Gerät, CSV nur auf Wunsch und dann unverschlüsselt, Kassenzettel wie Formularfoto', /Haushaltsplan und Haushaltsbuch<\/strong>/.test(x) && /CSV-Datei entsteht nur, wenn du sie selbst teilst; sie ist dann unverschlüsselt/.test(x) && /Kassenzettels wird wie das Foto eines Formulars/.test(x));
  ck(f + ': Knopfnamen wie in der App: „Angaben löschen“ löscht den geöffneten Vorgang, „Alles auf diesem Gerät löschen“ alle Vorgänge, Löschen beim nächsten Öffnen', /„Angaben löschen“ \(oben im Leistungs-Check, ebenso in den Einstellungen unter „Sicherheit und Daten“\) löscht den geöffneten Vorgang/.test(x) && /„Alles auf diesem Gerät löschen“ in den Einstellungen unter „Sicherheit und Daten“ löscht alle Vorgänge\./.test(x) && !/Alle Angaben löschen|Alle Vorgänge löschen/.test(x) && /beim nächsten Öffnen der App/.test(x));
  // Unabhängige Prüfung 21.11.2026: nichts versprechen, was nicht gilt
  ck(f + ': iOS-Sicherung ohne Garantie (nur Hinweis an iOS), Rückfall genannt', /Hinweis an iOS/.test(x) && /Apple garantiert nicht/.test(x) && !/von der iCloud- und der Finder-Sicherung ausgenommen ist/.test(x) && !/are not included in cloud backups/.test(x));
  // Seit Dezember 2026: Versand abgeschaltet (Datatransport ohne Backend, test/test-datatransport.js, tools/apk-pruefen.sh); Emulator-Mitschnitt ohne Befund, Messung am echten Gerät noch offen
  ck(f + ': ML Kit mit Quelle und Abrufdatum, Versand abgeschaltet, Netzmessung offen', /developers\.google\.com\/ml-kit\/android-data-disclosure/.test(x) && /abgerufen am 21\.11\.2026/.test(x) && /dieser Versand in SoLo abgeschaltet/.test(x) && /Netzmitschnitt im Emulator/.test(x) && /Messung mit der Store-Version auf einem echten Gerät steht noch aus/.test(x));
  ck(f + ': Verschlüsselung aller Angaben und Weitergabe-Code genannt', /alle Angaben immer verschlüsselt/.test(x) && /Android-Keystore/.test(x) && /Weitergabe-Code aus 12/.test(x));
  ck(f + ': Suchlink (DuckDuckGo mit Ort) und Dateien nach dem Deinstallieren genannt', /DuckDuckGo/.test(x) && /bleiben dort, bis du sie selbst löschst/.test(x) && !/werden alle Daten gelöscht/.test(x));
  ck(f + ': alte iOS-Sicherungen können die Angaben noch enthalten', /Sicherungen, die du mit einer älteren Version der App angelegt hast, können deine Angaben noch enthalten/.test(x));
  ck(f + ': keine eigene PIN, Rat zur Bildschirmsperre, Schutz vor Bildschirmfotos als Schalter mit Vorgabe', /SoLo hat keine eigene PIN: Wer dein entsperrtes Gerät benutzen kann/.test(x) && /Bildschirmsperre/.test(x) && /voreingestellt ist „erlaubt“/.test(x) && !/ohne PIN|PIN einschalten/.test(x));
}
// Sicherheit 1.9, zweite unabhängige Prüfung (21.11.2026): die nativen Teile so, wie die Datenschutzerklärung sie beschreibt (Textprüfung; kompiliert wird im Workflow ios-build-check.yml)
{
  const sw = R('app/ios/App/App/SoloSpeicherPlugin.swift'), pb = R('app/ios/App/App.xcodeproj/project.pbxproj'), mv = R('app/ios/App/App/MainViewController.swift'), sd = R('app/ios/App/App/SceneDelegate.swift');
  ck('iOS-Speicher: Ordner und Datei von der Sicherung ausgenommen, nach jedem Schreiben neu gesetzt', /isExcludedFromBackup = true/.test(sw) && /ausSicherung\(ordner\)/.test(sw) && /try data\.write\(to: url, options: \[\.atomic, \.completeFileProtection\]\)\s*\n\s*try SoloSpeicherPlugin\.ausSicherung\(url\)/.test(sw));
  // Schutzklasse .complete (21.11.2026): nicht mehr „bis zum ersten Entsperren“; bei gesperrtem Gerät nicht schreiben und nichts entscheiden; alte Dateien umstellen
  ck('iOS-Speicher: Schutzklasse .complete, gesperrt sauber abgelehnt, alte Dateien umgestellt', !/UntilFirstUserAuthentication/.test(sw) && /protectedDataWillBecomeUnavailableNotification/.test(sw) && /protectedDataDidBecomeAvailableNotification/.test(sw) &&
    /if gesperrt \{ throw SpeicherFehler\.gesperrt \}/.test(sw) && /if bereit \|\| ausweich \{ return \}\s*\n(\s*\/\/.*\n)*\s*if gesperrt \{ return \}/.test(sw) && /FileProtectionType\.complete/.test(sw));
  // Unabhängige Prüfung 21.11.2026: Stand „gesperrt“ beim Zurückkehren neu abfragen (Meldung „wieder verfügbar“ kann bei angehaltener App fehlen)
  ck('iOS-Speicher: gesperrt wird beim Zurückkehren in die App neu abgefragt', /didBecomeActiveNotification/.test(sw) && /@objc private func wiederAktiv\(\) \{\s*\n\s*let frei: Bool = Thread\.isMainThread \? UIApplication\.shared\.isProtectedDataAvailable : true\s*\n\s*warteschlange\.async \{ self\.gesperrt = !frei \}/.test(sw));
  ck('iOS-Speicher: alte Werte erst nach geprüftem Schreiben aus UserDefaults gelöscht', sw.indexOf('guard pruef == werte') > 0 && sw.indexOf('guard pruef == werte') < sw.indexOf('ud.removeObject(forKey: k) } // erst nach geprüftem Schreiben'));
  ck('iOS-Speicher: mit vorhandener Datei nie auf UserDefaults ausweichen, Datei gewinnt bei der Übernahme', /if gab \{ return \}/.test(sw) && /if !gab \{ ausweich = true; return \}/.test(sw) && /if geladen\[kurz\] == nil \{ geladen\[kurz\] = s \}/.test(sw) && !/\n\s*ausweich = true\n\s*return\n\s*\}\n\s*var geladen/.test(sw));
  ck('iOS-Speicher: nicht lesbare Datei wird nie überschrieben', /do \{ data = try Data\(contentsOf: url\) \} catch \{ return \}/.test(sw) && /if !self\.bereit \{ return false \}/.test(sw));
  ck('iOS: Swift-Datei im Xcode-Projekt (Verweis, Gruppe, Sources der Targets App und App Pflege) und beide Plugins registriert', (pb.match(/SoloSpeicherPlugin\.swift/g) || []).length === 9 && /SoloSpeicherPlugin\.swift in Sources \*\/,/.test(pb) && /SoloSpeicherPlugin\.swift in Sources \(App Pflege\) \*\/,/.test(pb) && /registerPluginInstance\(SoloSpeicherPlugin\(\)\)/.test(mv) && /registerPluginInstance\(SoloSchutzPlugin\(\)\)/.test(mv));
  ck('iOS: Abdeckung im App-Wechsler hängt an SoloSchutzPlugin.aktiv', /func sceneWillResignActive[\s\S]*guard SoloSchutzPlugin\.aktiv/.test(sd) && /func sceneDidBecomeActive[\s\S]*removeFromSuperview/.test(sd));
  const ma = R('app/android/app/src/main/java/de/sozialleistungslotse/app/MainActivity.java'), sp = R('app/android/app/src/main/java/de/sozialleistungslotse/app/SoloSchutzPlugin.java'), mf = R('app/android/app/src/main/AndroidManifest.xml');
  ck('Android: FLAG_SECURE-Plugin registriert, Sicherung der App aus', /registerPlugin\(SoloSchutzPlugin\.class\)/.test(ma) && /addFlags\(WindowManager\.LayoutParams\.FLAG_SECURE\)/.test(sp) && /clearFlags\(WindowManager\.LayoutParams\.FLAG_SECURE\)/.test(sp) && /android:allowBackup="false"/.test(mf));
  const wf = R('.github/workflows/ios-build-check.yml');
  ck('iOS-Kompilierprüfung: nur lesen, ohne Signatur, ohne Geheimnisse, ohne Upload', /permissions:\s*\n\s*contents: read/.test(wf) && /CODE_SIGNING_ALLOWED=NO/.test(wf) && /-sdk iphonesimulator/.test(wf) && !/secrets\./.test(wf) && !/upload|altool|testflight|fastlane/i.test(wf.replace(/^#.*$/gm, '')));
  // SoLo-Datei direkt öffnen (21.11.2026): Dateizuordnung ohne neue Berechtigung, iOS liest eine Kopie (nicht am Ort), Teilen an SoLo wird zu Öffnen
  const ip = R('app/ios/App/App/Info.plist');
  ck('Android: .solo öffnen (VIEW content://, SEND), keine Speicher-Berechtigung', /android\.intent\.action\.VIEW[\s\S]*android:scheme="content"/.test(mf) && /android\.intent\.action\.SEND"/.test(mf) && /pathPattern="\.\*\\\\\.solo"/.test(mf) &&
    (mf.match(/<uses-permission (?![^>]*tools:node="remove")/g) || []).length === 1 && !/EXTERNAL_STORAGE|MANAGE_DOCUMENTS/.test(mf));
  // Erinnerung auf dem Handy (src/fristen.js, 01.12.2026): Berechtigungen des Plugins minimal – genaue Wecker und WAKE_LOCK entfernt
  ck('Android: Local Notifications ohne SCHEDULE_EXACT_ALARM und WAKE_LOCK (entfernt), eigenes Statusleisten-Symbol', /SCHEDULE_EXACT_ALARM" tools:node="remove"/.test(mf) && /WAKE_LOCK" tools:node="remove"/.test(mf) &&
    /"smallIcon": "ic_stat_solo"/.test(R('app/capacitor.config.json')) && fs.existsSync(path.join(__dirname, '..', 'app/android/app/src/main/res/drawable/ic_stat_solo.xml')));
  ck('Android: SEND → VIEW nur für content://, alte Intents aus „Zuletzt verwendet“ öffnen nichts', /soloDateiAusIntent\(getIntent\(\)\);[\s\S]*super\.onCreate/.test(ma) && /"content"\.equals\(datei\.getScheme\(\)\)/.test(ma) && /FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY/.test(ma));
  ck('Android: wiederhergestellte Activity öffnet die alte Datei nicht noch einmal', /if \(savedInstanceState != null\) alteDateiVergessen\(getIntent\(\)\);\s*\n\s*soloDateiAusIntent\(getIntent\(\)\);/.test(ma) && /static void alteDateiVergessen\(Intent intent\)/.test(ma));
  ck('App: Lesen der geöffneten Datei begrenzt (Android), Löschen nur im Eingangsordner (iOS)', /if \(!nat\.ios\) o\.length = MAX_DATEI \+ 1;/.test(R('src/weitergabe.js')) && /nat\.ios && nativKopie\(url\) && fs && fs\.deleteFile/.test(R('src/weitergabe.js')));
  ck('iOS: eigener Dateityp .solo, Kopie statt Öffnen am Ort', /<key>UTExportedTypeDeclarations<\/key>[\s\S]*<string>solo<\/string>/.test(ip) && /<key>CFBundleDocumentTypes<\/key>[\s\S]*com\.Sozialleistungslotse\.solo/.test(ip) && /<key>LSSupportsOpeningDocumentsInPlace<\/key>\s*<false\/>/.test(ip));
  ck('App: Öffnen über den vorhandenen Import-Weg (ausDateiEin → Code-Abfrage), keine eigene Prüfung', /return ausDateiEin\(\{ size: size, text:/.test(R('src/weitergabe.js')) && /Weitergabe\.nativInit\(\{ app: plug\('App'\), fs: plug\('Filesystem'\)/.test(R('src/app.js')));
  ck('App nimmt auf iOS den eigenen Speicher statt Preferences', /if \(name === 'Preferences' && P\.SoloSpeicher\) return P\.SoloSpeicher;/.test(R('src/app.js')));
}
ck('Store-Texte nennen beide Datenschutz-Adressen', /datenschutz-ios\.html/.test(R('docs/STORE.md')) && /Claud\/datenschutz\.html/.test(R('docs/STORE.md')));
console.log(fails ? fails + ' von ' + n + ' Anbieter-Prüfungen FALSCH' : 'Anbieter je Plattform: alle ' + n + ' Prüfungen bestanden');
process.exit(fails ? 1 : 0);
