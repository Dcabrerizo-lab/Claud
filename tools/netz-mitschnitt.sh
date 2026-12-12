#!/usr/bin/env bash
# Netzmitschnitt der echten Android-App im Emulator: Beleg „SoLo sendet nichts“ (docs/PLAY-DATENSICHERHEIT.md, Abschnitt 7).
# Läuft in .github/workflows/schwer.yml im Emulator API 35 VOR tools/emulator-test.sh. Der Emulator schreibt mit der Option
# „-tcpdump“ den gesamten Netzverkehr des Geräts als pcap (alle Apps, System). Dieses Skript sammelt die Zuordnung zur App:
#   1. Kernel-Zähler: iptables/ip6tables-Regel „Pakete der App-UID, nicht über loopback“ (zählt jedes Paket, auch ganz kurze Verbindungen)
#   2. Sockets der App-UID: /proc/net/tcp, tcp6, udp, udp6 alle 0,3 s (zeigt Ziel-Adresse und Port, falls doch etwas offen ist)
#   3. Android-Datenzählung je App: dumpsys netstats (dieselbe Zählung wie „Datennutzung“ in den Einstellungen), vorher/nachher
#   4. geplante Hintergrund-Aufgaben der App (JobScheduler/WorkManager): werden am Ende sofort ausgeführt, damit verzögertes Senden auffällt
# Bedienablauf: tools/netz-bedienung.js. Auswertung (nach dem Emulator, mit pcap): tools/netz-auswertung.js.
# Ergebnis: Ordner netz/ (Rohdaten). Exit 0, auch wenn ein Teil fehlt: die Auswertung entscheidet (fehlende Teile = „unvollständig“).
set -u
APK=app/android/app/build/outputs/apk/debug/app-debug.apk
PKG=${APP_PKG:-com.Sozialleistungslotse.test}   # Debug-APK = Test-App (applicationIdSuffix ".test"); Variante: APP_PKG=com.Sozialleistungslotse.pflege.test VARIANTE=pflege (schwer.yml)
export APP_PKG="$PKG"   # tools/netz-bedienung.js liest dasselbe Paket
OUT=netz
rm -rf "$OUT"; mkdir -p "$OUT"
log() { echo "[netz] $*"; echo "$*" >> "$OUT/ablauf.txt"; }
zeit() { date +%s.%N; }

API=$(adb shell getprop ro.build.version.sdk | tr -d '\r')
log "api=$API"
log "paket=$PKG"
log "variante=${VARIANTE:-solo}"
# Root im Emulator (google_apis-Abbild erlaubt das) für iptables und /proc/net
adb root >/dev/null 2>&1; sleep 3; adb wait-for-device
for i in $(seq 1 30); do [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ] && break; sleep 2; done
if [ "$(adb shell id -u | tr -d '\r')" = 0 ]; then log "root=ja"; else log "root=nein"; fi

# WLAN aus, mobile Daten an: Die Option -tcpdump des Emulators zeichnet nur die Mobilfunk-Schnittstelle (eth0) auf, nicht das
# simulierte WLAN (wlan0; Lauf 03.12.2026: 86 Pakete im Mitschnitt, aber ca. 200 MB über WLAN laut netstats). Ohne WLAN läuft
# aller Verkehr über eth0 und steht vollständig im Mitschnitt. Die UID-Zähler gelten ohnehin für alle Schnittstellen.
adb shell svc wifi disable >/dev/null 2>&1; adb shell svc data enable >/dev/null 2>&1; sleep 8
if [ "$(adb shell settings get global wifi_on | tr -d '\r')" = 0 ]; then log "wlan=aus"; else log "wlan=an"; fi
# Mobilfunk muss stehen, sonst misst der Test nichts (Schwere Tests 5.12.2026: „All mobile interfaces“ leer, Kontroll-Ping 0).
# Bis zu 90 s warten; dazwischen Datenverbindung bzw. Flugmodus einmal umschalten. Ergebnis im Protokoll (mobil=ja/nein).
mobil_da() { adb shell "ping -c 1 -W 2 10.0.2.2" >/dev/null 2>&1; }
mobil=nein
for i in $(seq 1 18); do
  if mobil_da; then mobil=ja; break; fi
  if [ "$i" = 6 ]; then adb shell svc data disable >/dev/null 2>&1; sleep 2; adb shell svc data enable >/dev/null 2>&1; fi
  if [ "$i" = 12 ]; then adb shell cmd connectivity airplane-mode enable >/dev/null 2>&1; sleep 3; adb shell cmd connectivity airplane-mode disable >/dev/null 2>&1; adb shell svc wifi disable >/dev/null 2>&1; adb shell svc data enable >/dev/null 2>&1; fi
  sleep 5
done
log "mobil=$mobil"
adb shell pm list packages -U 2>/dev/null | tr -d '\r' | sort > "$OUT/pakete-uids.txt"   # Zuordnung UID → Paket für netstats und Logcat

# Kontrolle ohne SoLo (Issue #275): Eine andere App mit WebView startet VOR SoLo. Die WebView (Chromium) holt beim Start ihres
# Renderers Schriften über den Schriftanbieter der Google Play-Dienste (Chromium: FontUniqueNameLookupAndroid::Init →
# AndroidFontLookupImpl.fetchAllFontFiles, Anbieter „com.google.android.gms.fonts“). Die Play-Dienste laden sie von fonts.gstatic.com
# und rechnen den Verkehr der anfragenden App zu (netstats mit Marke/Tag, Kernel-Zähler der App bleibt 0, kein Socket der App).
# Die Kontroll-App zeigt: Jede App mit WebView stellt diese Abfragen, auch eine ohne Internet-Recht (Lauf 47238428396: FontLog
# „… for com.android.htmlviewer“). Nur für die Diagnose, im normalen Lauf aus (sie verzögert SoLo um 45 s). Einschalten: NETZ_KONTROLLE=1.
KPKG=""; KUID=""
if [ "${NETZ_KONTROLLE:-0}" = 1 ]; then
  for k in com.android.htmlviewer org.chromium.webview_shell; do
    if grep -q "^package:$k uid:" "$OUT/pakete-uids.txt"; then KPKG=$k; break; fi
  done
fi
if [ -n "$KPKG" ]; then
  KUID=$(grep -m1 "^package:$KPKG uid:" "$OUT/pakete-uids.txt" | grep -oE 'uid:[0-9]+' | cut -d: -f2)
  log "kontrolle_paket=$KPKG"; log "kontrolle_uid=$KUID"
  log "kontrolle_internet_recht=$(adb shell dumpsys package "$KPKG" | tr -d '\r' | grep -c 'android.permission.INTERNET')"
  for t in iptables ip6tables; do adb shell "$t -w -I OUTPUT 1 ! -o lo -m owner --uid-owner $KUID" >/dev/null 2>&1 || true; done
  adb shell dumpsys netstats --poll >/dev/null 2>&1
  adb shell dumpsys netstats detail 2>/dev/null | tr -d '\r' > "$OUT/netstats-kontrolle-vorher.txt"
  log "kontrolle_start=$(zeit)"
  if [ "$KPKG" = com.android.htmlviewer ]; then
    adb shell am start -a android.intent.action.VIEW -t text/html -d content://settings/system/font_scale "$KPKG" > "$OUT/kontrolle-start.txt" 2>&1
  else
    adb shell monkey -p "$KPKG" -c android.intent.category.LAUNCHER 1 > "$OUT/kontrolle-start.txt" 2>&1
  fi
  sleep 40
  log "kontrolle_pid=$(adb shell pidof "$KPKG" | tr -d '\r')"
  adb exec-out screencap -p > "$OUT/0-kontrolle.png" 2>/dev/null || true
  log "kontrolle_ende=$(zeit)"
  adb logcat -d 2>/dev/null | grep -E "FontLog|fonts\.gstatic\.com|com\.google\.android\.gms\.fonts" | tail -400 > "$OUT/logcat-schrift-kontrolle.txt" || true
  adb shell am force-stop "$KPKG"
  adb shell dumpsys netstats --poll >/dev/null 2>&1
  adb shell dumpsys netstats detail 2>/dev/null | tr -d '\r' > "$OUT/netstats-kontrolle.txt"
else
  log "kontrolle_paket="
fi

adb uninstall "$PKG" >/dev/null 2>&1 || true
adb install -r "$APK" >/dev/null || { log "installiert=nein"; exit 0; }
APPUID=$(adb shell pm list packages -U "$PKG" | tr -d '\r' | grep -m1 -oE 'uid:[0-9]+' | cut -d: -f2)
[ -n "$APPUID" ] || APPUID=$(adb shell dumpsys package "$PKG" | tr -d '\r' | grep -m1 -oE '(userId|appId)=[0-9]+' | cut -d= -f2)
log "installiert=ja"
# Umgebung für die Einordnung: Autofill-Dienst des Systems und WebView-Version (WebView fragt zu Formularen ggf. Autofill-Vorhersagen ab)
log "autofill_dienst=$(adb shell settings get secure autofill_service | tr -d '\r')"
log "webview=$(adb shell dumpsys webviewupdate 2>/dev/null | tr -d '\r' | grep -m1 -E 'Current WebView package' | sed -E 's/.*\((.*)\).*/\1/')"
log "uid=$APPUID"
adb shell pm grant "$PKG" android.permission.POST_NOTIFICATIONS >/dev/null 2>&1 || true   # sonst verdeckt die Rückfrage die App (Fristen-Erinnerung)

# 1. Zählregeln: ganz oben in OUTPUT, ohne Ziel (zählen nur, ändern nichts). Dazu eine Kontrollregel für root (UID 0):
#    Am Ende sendet root zwei Pings an den Emulator-Router; zählt die Kontrollregel sie, zählen die Regeln nachweislich.
IPT=0
for t in iptables ip6tables; do
  if adb shell "$t -w -I OUTPUT 1 ! -o lo -m owner --uid-owner $APPUID" >/dev/null 2>&1; then IPT=$((IPT + 1)); fi
done
adb shell "iptables -w -I OUTPUT 1 ! -o lo -m owner --uid-owner 0" >/dev/null 2>&1 || true
# IPv6-Kontrollregel für root: bestätigt, dass auch die ip6tables-Regeln zählen (Voraussetzung der Ausnahme IPV6_PROBE in tools/netz-auswertung.js)
adb shell "ip6tables -w -I OUTPUT 1 ! -o lo -m owner --uid-owner 0" >/dev/null 2>&1 || true
log "iptables_regeln=$IPT"
zaehler() { for t in iptables ip6tables; do echo "## $t"; adb shell "$t -w -L OUTPUT -v -n -x" 2>&1 | tr -d '\r'; done; }
zaehler > "$OUT/iptables-vorher.txt"

# 3. Android-Datenzählung vorher
adb shell dumpsys netstats --poll >/dev/null 2>&1
adb shell dumpsys netstats detail 2>/dev/null | tr -d '\r' > "$OUT/netstats-vorher.txt"

# 2. Sockets der App-UID mitschreiben (Feld 8 = UID in /proc/net/*). Jede Zeile trägt die Art (tcp, tcp6, udp, udp6) aus der Datei:
#    Ein UDP-Socket mit Ziel, aber ohne gesendetes Paket (connect() ohne send()) ist etwas anderes als eine TCP-Verbindung
#    (Prüfung der IPv6-Erreichbarkeit der WebView, tools/netz-auswertung.js „IPV6_PROBE“).
( while [ ! -f "$OUT/.stopp" ]; do
    T=$(date +%s.%N)
    adb shell 'for f in tcp tcp6 udp udp6; do echo "## $f"; cat /proc/net/$f; done' 2>/dev/null | tr -d '\r' | awk -v u="$APPUID" -v t="$T" '/^## / { a = $2; next } $8==u { print t, a, $0 }'
    sleep 0.3
  done >> "$OUT/sockets.txt" ) &
SOCKPID=$!

log "app_start=$(zeit)"
# Bedienung (Start, Leistungs-Check, Brief prüfen mit Text und Foto-Attrappe, Texterkennung ML Kit, Pflege, Fristen, Einstellungen)
timeout 600 node tools/netz-bedienung.js > "$OUT/bedienung.txt" 2>&1; BED=$?
cat "$OUT/bedienung.txt"
log "bedienung_exit=$BED"
PIDS=$(adb shell pidof "$PKG" | tr -d '\r')
# Ruhezeit mit der App im Vordergrund (verzögertes Senden nach der Bedienung)
sleep 45
# App in den Hintergrund, dann alle geplanten Aufgaben der App sofort ausführen
adb shell input keyevent 3
adb shell dumpsys jobscheduler 2>/dev/null | tr -d '\r' | grep -E "JOB #.*$PKG" > "$OUT/jobs.txt" || true
log "jobs=$(wc -l < "$OUT/jobs.txt" | tr -d ' ')"
for id in $(sed -nE 's/.*JOB #[^/]+\/(-?[0-9]+):.*/\1/p' "$OUT/jobs.txt" | sort -u); do
  adb shell cmd jobscheduler run -f "$PKG" "$id" >/dev/null 2>&1 && log "job_ausgefuehrt=$id"
done
sleep 30
# Zweiter Kaltstart (manche Bibliotheken senden erst beim nächsten Start)
adb shell am force-stop "$PKG"
adb shell monkey -p "$PKG" -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1
sleep 30
PIDS="$PIDS $(adb shell pidof "$PKG" | tr -d '\r')"; log "pids=$PIDS"
adb exec-out screencap -p > "$OUT/ende.png" 2>/dev/null || true
log "app_ende=$(zeit)"

touch "$OUT/.stopp"; wait "$SOCKPID" 2>/dev/null; rm -f "$OUT/.stopp"
# Kontrolle der Zählregeln (root, siehe oben). Robust gegen ein kurz verlorenes root bzw. fehlende Route im Emulator
# (Schwere Tests 5.12.2026: 0 Pakete gezählt, Mitschnitt fast leer): root sicherstellen, Datenverbindung an, bis zu 3 Versuche
# mit zwei Zielen; zählt die Kontrollregel danach immer noch nichts, meldet die Auswertung weiter „unvollständig“.
kontrolle_pakete() { adb shell "iptables -w -L OUTPUT -v -n -x" 2>/dev/null | tr -d '\r' | awk '/owner UID match 0( |$)/ { s += $1 } END { print s + 0 }'; }
for versuch in 1 2 3; do
  if [ "$(adb shell id -u | tr -d '\r')" != 0 ]; then adb root >/dev/null 2>&1; sleep 3; adb wait-for-device; fi
  adb shell svc data enable >/dev/null 2>&1 || true
  adb shell "ping -c 2 -W 2 10.0.2.2" >/dev/null 2>&1 || adb shell "ping -c 2 -W 2 10.0.2.3" >/dev/null 2>&1 || true
  k=$(kontrolle_pakete); log "kontroll_ping_versuch_$versuch=$k"
  [ "${k:-0}" -gt 0 ] && break
  sleep 5
done
# IPv6-Kontrolle (root): Ping an den IPv6-Router des Emulators (fec0::2) bzw. an alle Router der Mobilfunk-Schnittstelle (Multicast ff02::2,
# verlässt das Gerät nicht über das Internet). Zählt die ip6tables-Kontrollregel nichts, gilt die Ausnahme IPV6_PROBE nicht (Befund bleibt).
kontrolle6_pakete() { adb shell "ip6tables -w -L OUTPUT -v -n -x" 2>/dev/null | tr -d '\r' | awk '/owner UID match 0( |$)/ { s += $1 } END { print s + 0 }'; }
for versuch in 1 2; do
  adb shell "ping6 -c 2 -W 2 fec0::2" >/dev/null 2>&1 || adb shell "ping6 -c 2 -W 2 -I eth0 ff02::2" >/dev/null 2>&1 || true
  k6=$(kontrolle6_pakete); log "kontroll_ping6_versuch_$versuch=$k6"
  [ "${k6:-0}" -gt 0 ] && break
  sleep 3
done
zaehler > "$OUT/iptables-nachher.txt"
adb shell dumpsys netstats --poll >/dev/null 2>&1
adb shell dumpsys netstats detail 2>/dev/null | tr -d '\r' > "$OUT/netstats-nachher.txt"
adb logcat -d 2>/dev/null | grep -iE "datatransport|firebase|mlkit|clearcut|TransportRuntime|DynamiteModule|autofill|SoLoNetz" | tail -400 > "$OUT/logcat-auszug.txt" || true
adb shell svc wifi enable >/dev/null 2>&1 || true
# App entfernen: tools/emulator-test.sh installiert danach die ältere Version (Update-Test)
adb uninstall "$PKG" >/dev/null 2>&1 || true
# Schrift-Zeilen (Issue #275): Logcat der Play-Dienste („FontLog“) – welche Schriften werden angefragt, was laden die Play-Dienste?
# Nur diese Zeilen: Ein breiter Filter („font“) verdrängte sie im Lauf 47240796854 aus dem Auszug.
adb logcat -d 2>/dev/null | grep -E "FontLog|fonts\.gstatic\.com|com\.google\.android\.gms\.fonts" | tail -800 > "$OUT/logcat-schrift.txt" || true
log "fertig=ja"
exit 0
