#!/usr/bin/env bash
# Ältere und günstige Android-Handys (Qualitätstor Punkt 13): Debug-APK im kleinen Emulator (720×1280, 2 GB) installieren, starten,
# Hauptabläufe bedienen (tools/emulator-alt.js), Logcat auf Abstürze und JavaScript-Fehler prüfen. Aufruf aus .github/workflows/android-alt.yml.
set -u
APK=app/android/app/build/outputs/apk/debug/app-debug.apk
PKG=${APP_PKG:-com.Sozialleistungslotse.test}
export APP_PKG="$PKG"
API=$(adb shell getprop ro.build.version.sdk | tr -d '\r')
echo "Android-API $API, Bildschirm $(adb shell wm size | tr -d '\r'), Speicher $(adb shell cat /proc/meminfo | head -1 | tr -d '\r')"
adb install -r "$APK" || { echo "::error::Installation fehlgeschlagen (API $API)"; exit 1; }
adb logcat -c
START=$(date +%s)
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null
sleep 20
adb exec-out screencap -p > "android-alt-$API-0-start.png" || true
adb shell pidof "$PKG" >/dev/null || { echo "::error::App läuft nach dem Start nicht (API $API)"; adb logcat -d | tail -80; exit 1; }
RC=0
timeout 600 node tools/emulator-alt.js || RC=1
echo "Dauer Bedienung: $(( $(date +%s) - START )) s"
adb logcat -d > "android-alt-$API-logcat.txt" || true
if grep -E "FATAL EXCEPTION|ANR in $PKG" "android-alt-$API-logcat.txt" | grep -q .; then echo "::error::Absturz oder „App reagiert nicht“ im Log (API $API)"; grep -A30 -E "FATAL EXCEPTION|ANR in" "android-alt-$API-logcat.txt" | head -60; RC=1; fi
if grep -E "chromium.*(Uncaught|SyntaxError|TypeError|ReferenceError)" "android-alt-$API-logcat.txt" | grep -q .; then echo "::error::JavaScript-Fehler im Log (API $API)"; grep -E "chromium.*(Uncaught|Error)" "android-alt-$API-logcat.txt" | head -20; RC=1; fi
if grep -E "lowmemorykiller|Killing .*$PKG" "android-alt-$API-logcat.txt" | grep -q "$PKG"; then echo "::error::App wegen Speichermangel beendet (API $API)"; RC=1; fi
adb shell pidof "$PKG" >/dev/null || { echo "::error::App läuft am Ende nicht mehr (API $API)"; RC=1; }
[ $RC = 0 ] && echo "Älteres Android $API: bestanden" || echo "Älteres Android $API: FEHLER"
exit $RC
