#!/usr/bin/env bash
# Baut ein komplettes SoLo-Update mit einem Befehl:
#   tools/paket-bauen.sh <Versionsnummer> <Zielordner> <Pfad zum Upload-Schlüssel upload.jks> <Datei mit dem Passwort>
# Ablauf: alle Tests -> Web- und App-Build -> Android-App (APK) und signiertes Play-Bundle (AAB) -> Prüfung von Paketname,
# Versionsnummer und Signatur -> Ordner SoLo/ und SoLo-iOS/ mit LIESMICH, Unterlagen und Code -> ZIP-Dateien.
# Bricht bei jedem Fehler ab. Das Passwort wird nie in einen Ordner oder ein ZIP geschrieben.
# Umfang der Store-App (Entscheidung David 02.12.2026): Standard UMFANG=start (schlanke Fassung zum Markteintritt: Leistungen, Brief, Pflege,
# Mein Ordner; ohne „Geld und Schulden“ und „Ich ziehe aus“). Volle Fassung: UMFANG=voll tools/paket-bauen.sh … (siehe docs/UMFANG-START.md).
# Variante „SoLo Pflege & Rente“: VARIANTE=pflege tools/paket-bauen.sh <Versionsnummer ab 10001> … (docs/VARIANTE-PFLEGE.md). Eigene Versionsnummer
# (1.0.0) und eigener versionCode-Bereich aus scripts/build.js (VARIANTEN.pflege), Pakete „SoLo-Pflege…“, Prüfung der Pflege-Paket-IDs.
# Ohne VARIANTE (oder VARIANTE=solo) läuft alles wie bisher.
# Trockenlauf ohne Schlüssel, ohne Bau: TROCKEN=1 tools/paket-bauen.sh <VC> <Ordner> - -  (prüft Eingaben und zeigt den Plan, ändert nichts).
set -euo pipefail
VC="${1:?Versionsnummer fehlt (größer als die letzte, z. B. 134)}"; ZIEL="${2:?Zielordner fehlt}"
JKS="${3:?Pfad zu upload.jks fehlt}"; PWDATEI="${4:?Datei mit dem Passwort fehlt}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"; cd "$ROOT"
VARIANTE="${VARIANTE:-solo}"
case "$VARIANTE" in
  solo) VN=$(node -p "require('./package.json').version"); NAME=SoLo; PKG=com.Sozialleistungslotse; APPTEST=test/app-test.js
        DS=datenschutz.html; DSI=datenschutz-ios.html; STORE=docs/STORE.md; SCHEMA=App;;
  pflege) VN=$(node -p "require('./scripts/build.js').VARIANTEN.pflege.version"); VCAB=$(node -p "require('./scripts/build.js').VARIANTEN.pflege.versionCodeAb")
        NAME=SoLo-Pflege; PKG=com.Sozialleistungslotse.pflege; APPTEST=test/app-test-pflege.js
        DS=datenschutz-pflege.html; DSI=datenschutz-pflege-ios.html; STORE=docs/STORE-PFLEGE.md; SCHEMA="App Pflege"
        [[ "$VC" =~ ^[0-9]+$ ]] && [ "$VC" -ge "$VCAB" ] || { echo "VERSIONSNUMMER $VC PASST NICHT ZUR VARIANTE (ab $VCAB; SoLo-Nummern wie 154 nie für die Pflege-App)"; exit 1; }
        [ -z "${UMFANG:-}" ] || [ "$UMFANG" = voll ] || { echo "UMFANG gilt nur für SoLo, nicht für VARIANTE=pflege"; exit 1; }
        UMFANG=voll;;
  *) echo "UNBEKANNTE VARIANTE: $VARIANTE (solo oder pflege)"; exit 1;;
esac
if [ "${TROCKEN:-}" = 1 ]; then PW=""; else PW=$(grep -m1 '^Passwort' "$PWDATEI" | sed 's/^Passwort[^:]*: *//'); fi
SHA_SOLL="C8:E4:5D:61"   # Anfang des SHA-256-Fingerabdrucks des Upload-Schlüssels (Play Console)
HEUTE=$(date +%-d.%-m.%Y)
UMFANG="${UMFANG:-start}"
case "$UMFANG" in start) WEB=dist/solo-start.html;; voll) WEB=dist/sozialleistungslotse.html;; *) echo "UNBEKANNTER UMFANG: $UMFANG (start oder voll)"; exit 1;; esac
[ "$VARIANTE" = pflege ] && WEB=dist/solo-pflege.html
if [ "$VARIANTE" = solo ]; then echo "== SoLo $VN, Versionsnummer $VC, Umfang $UMFANG =="; else echo "== SoLo Pflege & Rente $VN, Versionsnummer $VC =="; fi
# Bauwächter (Vertriebsreife 12.12.2026): Mit dem Demo-Lizenzschlüssel (erweiterungen/lizenz-schluessel.json "demo": true) gälte in der App jede
# Lizenz, die mit dem öffentlich bekannten Demo-Schlüssel signiert ist. Darum Abbruch – außer bei bewussten Testbauten mit TESTBAU=1.
if node -e 'process.exit(require("./erweiterungen/lizenz-schluessel.json").demo === true ? 0 : 1)' 2>/dev/null; then
  if [ "${TESTBAU:-}" = 1 ]; then echo "WARNUNG: Demo-Lizenzschlüssel (TESTBAU=1) – dieses Paket NICHT veröffentlichen"
  else echo "DEMO-LIZENZSCHLÜSSEL in erweiterungen/lizenz-schluessel.json – vor dem Bau mit tools/lizenz-schluessel.js einen eigenen Schlüssel erzeugen (bewusster Testbau: TESTBAU=1)"; exit 1; fi
fi
if [ "${TROCKEN:-}" = 1 ]; then
  echo "TROCKENLAUF (kein Bau, kein Schlüssel, nichts wird geändert)"
  echo "  Web-Datei:        $WEB"
  echo "  Test-APK:         $PKG.test, versionCode $VC, versionName $VN"
  echo "  Play-Bundle:      $PKG (signiert, SHA-256 beginnt mit $SHA_SOLL)"
  echo "  App-Test:         $APPTEST"
  echo "  iOS-Schema:       $SCHEMA"
  echo "  Pakete:           $ZIEL/$NAME/, $ZIEL/$NAME-iOS/, $ZIEL/$NAME-Komplett.zip, $ZIEL/$NAME-iOS.zip, $NAME-PlayStore-$VC.aab"
  for f in "$APPTEST" "$DS" "$DSI" "$STORE"; do [ -f "$f" ] && echo "  vorhanden:        $f" || echo "  FEHLT:            $f"; done
  exit 0
fi

echo "== 1. Tests =="
# Tests immer mit der vollen Fassung (dist/sozialleistungslotse.html); die Start-Fassung prüft test/test-umfang-start-dom.js mit
if [ "${OHNE_TESTS:-}" != 1 ]; then env -u UMFANG -u VARIANTE npm test >/tmp/solo-test.log 2>&1 || { tail -30 /tmp/solo-test.log; echo "TESTS FEHLGESCHLAGEN"; exit 1; }; fi
grep -E "bestanden" /tmp/solo-test.log | cut -c1-110 || true

echo "== 2. Builds =="
if [ "$VARIANTE" = solo ]; then
UMFANG="$UMFANG" npm run build:web >/dev/null && UMFANG="$UMFANG" npm run build:app >/dev/null
grep -qE "UMFANG *= *[\"']$UMFANG[\"']" app/www/index.html app/www/js/*.js 2>/dev/null || { echo "APP-BUILD HAT NICHT DEN UMFANG $UMFANG"; exit 1; }  # auch verkleinert (UMFANG="start")
else
env -u UMFANG VARIANTE=pflege npm run build:web >/dev/null && env -u UMFANG VARIANTE=pflege npm run build:app >/dev/null
grep -q '"id": "pflege"' app/www/variante.json 2>/dev/null || { echo "APP-BUILD IST NICHT DIE VARIANTE PFLEGE"; exit 1; }
fi
if [ "$VARIANTE" = solo ] && [ "$UMFANG" != voll ]; then  # app-test.js prüft die volle Fassung (u. a. Antragsformular) – erst voll testen, dann wieder den Store-Umfang bauen
  UMFANG=voll npm run build:app >/dev/null && { node "$APPTEST" >/tmp/solo-app.log 2>&1 || { tail -20 /tmp/solo-app.log; echo "APP-TEST FEHLGESCHLAGEN"; exit 1; }; }
  UMFANG="$UMFANG" npm run build:app >/dev/null
  grep -qE "UMFANG *= *[\"']$UMFANG[\"']" app/www/index.html app/www/js/*.js 2>/dev/null || { echo "APP-BUILD HAT NICHT DEN UMFANG $UMFANG"; exit 1; }
else
node "$APPTEST" >/tmp/solo-app.log 2>&1 || { tail -20 /tmp/solo-app.log; echo "APP-TEST FEHLGESCHLAGEN"; exit 1; }
fi
tail -1 /tmp/solo-app.log

echo "== 3. Android =="
( cd app/android && VERSION_CODE="$VC" ./gradlew -q assembleDebug >/dev/null \
  && ANDROID_KEYSTORE_FILE="$JKS" ANDROID_KEYSTORE_PASSWORD="$PW" ANDROID_KEY_ALIAS=upload ANDROID_KEY_PASSWORD="$PW" VERSION_CODE="$VC" ./gradlew -q bundleRelease >/dev/null )
APK=app/android/app/build/outputs/apk/debug/app-debug.apk
AAB=app/android/app/build/outputs/bundle/release/app-release.aab
SHA=$(keytool -printcert -jarfile "$AAB" 2>/dev/null | awk '/SHA256:/ && !f {print $2; f=1}')
[[ "$SHA" == "$SHA_SOLL"* ]] || { echo "FALSCHE SIGNATUR: $SHA"; exit 1; }
SDK=$(grep -m1 "^sdk.dir=" app/android/local.properties 2>/dev/null | cut -d= -f2 || true); SDK="${ANDROID_HOME:-${SDK:-/opt/android-sdk}}"
AAPT=$(ls -d "$SDK"/build-tools/*/aapt2 2>/dev/null | sort -V | tail -1 || true)
if [ -n "$AAPT" ]; then
  INFO=$("$AAPT" dump badging "$APK" 2>/dev/null | awk 'NR==1')
  # Die APK ist die Test-App (Debug-Build, Paket com.Sozialleistungslotse.test, Name „SoLo Test“), neben der Store-App installierbar
  grep -q "name='$PKG.test'" <<< "$INFO" || { echo "FALSCHER PAKETNAME: $INFO"; exit 1; }
  grep -q "versionCode='$VC'" <<< "$INFO" || { echo "FALSCHE VERSIONSNUMMER: $INFO"; exit 1; }
  grep -q "versionName='$VN'" <<< "$INFO" || { echo "FALSCHER VERSIONSNAME: $INFO"; exit 1; }
fi
echo "Signatur $SHA, Play-Bundle $PKG, Test-APK $PKG.test, Version $VN ($VC)"

echo "== 4. Pakete =="
mkdir -p "$ZIEL"; P="$ZIEL/$NAME"; I="$ZIEL/$NAME-iOS"
mkdir -p "$P/1-App-zum-Installieren" "$P/2-Google-Play" "$P/3-Projekt-Sicherung" "$P/4-Unterlagen" "$I/1-Xcode-Projekt" "$I/3-Texte"
cp "$APK" "$P/1-App-zum-Installieren/$NAME-Android.apk"
cp "$WEB" "$P/1-App-zum-Installieren/$NAME-Web.html"
cp "$AAB" "$P/2-Google-Play/$NAME-PlayStore.aab"
cp "$AAB" "$ROOT/$NAME-PlayStore-$VC.aab"
if [ -f "$DS" ]; then cp "$DS" "$P/2-Google-Play/$DS"; else echo "HINWEIS: $DS fehlt noch (Datenschutzerklärung der Variante)"; fi
if [ -f "$DSI" ]; then cp "$DSI" "$I/3-Texte/$DSI"; else echo "HINWEIS: $DSI fehlt noch"; fi
[ -f "$STORE" ] && cp "$STORE" "$P/2-Google-Play/Store-Texte.md" && cp "$STORE" "$I/3-Texte/Store-Texte.md"
for d in AENDERUNGEN PRUEFUNG-ANWALT WBS-GRENZEN ABGLEICH-SOZIALPLATTFORM BESCHEID-VERGLEICH PRUEFLISTE PRUEFBERICHT; do
  [ -f "docs/$d.md" ] && cp "docs/$d.md" "$P/4-Unterlagen/$d.md"; done
git archive --format=zip -o "$P/3-Projekt-Sicherung/$NAME-Code.zip" HEAD
git bundle create "$P/3-Projekt-Sicherung/$NAME-mit-Verlauf.bundle" --all 2>/dev/null
rm -rf "$I/1-Xcode-Projekt/ios"; cp -r app/ios "$I/1-Xcode-Projekt/ios"; cp app/capacitor.config.json app/package.json "$I/1-Xcode-Projekt/"
cp "$WEB" "$I/$NAME-Web-fuer-iPhone-Safari.html"
[ "$VARIANTE" = pflege ] && echo "Xcode: Schema „$SCHEMA“ wählen (eigenes Target, Bundle-ID $PKG), nicht „App“ (SoLo)." > "$I/1-Xcode-Projekt/SCHEMA-PFLEGE.txt"
# Stand in den LIESMICH-Dateien (2. Zeile)
[ -f "$P/LIESMICH.txt" ] && sed -i "2s/.*/Stand: $HEUTE (Version $VN: App-Datei und Play-Store-Datei $VC)/" "$P/LIESMICH.txt"
[ -f "$I/LIESMICH-iOS.txt" ] && sed -i "2s/.*/Stand: $HEUTE (gleicher Inhalt wie Android-Version $VN, Versionsnummer $VC)/" "$I/LIESMICH-iOS.txt"
# Sicherheit: kein Passwort und keine Schlüsseldatei mit Passwort in den Paketen
if grep -rIl --exclude='*.aab' --exclude='*.apk' --exclude='*.bundle' --exclude='*.zip' -F "$PW" "$P" "$I" >/dev/null 2>&1; then echo "PASSWORT IN DEN PAKETEN GEFUNDEN"; exit 1; fi
find "$P" "$I" -name 'upload-schluessel*' -delete
( cd "$ZIEL" && rm -f "$NAME-Komplett.zip" "$NAME-iOS.zip" && zip -qr "$NAME-Komplett.zip" "$NAME" && zip -qr "$NAME-iOS.zip" "$NAME-iOS" )
ls -la "$ZIEL/$NAME-Komplett.zip" "$ZIEL/$NAME-iOS.zip" "$ROOT/$NAME-PlayStore-$VC.aab" | awk '{print $5, $9}'
echo "== FERTIG: Version $VN ($VC) =="
