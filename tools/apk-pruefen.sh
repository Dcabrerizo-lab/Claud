#!/usr/bin/env bash
# Prüft eine fertige Android-APK (oder das zusammengeführte Manifest) auf Diagnose-Datenflüsse an Google (Benchmark Sicherheit, Dezember 2026).
# Aufruf: tools/apk-pruefen.sh <app.apk>   oder   tools/apk-pruefen.sh --manifest <AndroidManifest.xml (zusammengeführt)>
# Erwartet: kein Dienst TransportBackendDiscovery und kein Backend „cct“ (Google Datatransport sendet dann nichts), das Plugin
# SoloSchluessel ist enthalten (Geräteschlüssel aus dem Android-Keystore), allowBackup ist aus. Rückgabe 1 bei einem Fund.
set -euo pipefail
fehl=0
if [ "${1:-}" = "--manifest" ]; then
  M=$(cat "$2")
else
  APK="$1"
  AAPT2=$(ls "${ANDROID_HOME:-/opt/android-sdk}"/build-tools/*/aapt2 2>/dev/null | sort -V | tail -1)
  [ -x "$AAPT2" ] || { echo "aapt2 nicht gefunden (ANDROID_HOME setzen)"; exit 2; }
  M=$("$AAPT2" dump xmltree --file AndroidManifest.xml "$APK")
  TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
  unzip -q -o "$APK" 'classes*.dex' -d "$TMP"
  if grep -q -a "SoloSchluesselPlugin" "$TMP"/classes*.dex; then echo "ok   Plugin SoloSchluessel (Android-Keystore) enthalten"; else echo "FEHLER Plugin SoloSchluessel fehlt"; fehl=1; fi
fi
if echo "$M" | grep -q "TransportBackendDiscovery"; then echo "FEHLER Dienst TransportBackendDiscovery noch im Manifest (Datatransport könnte senden)"; fehl=1; else echo "ok   kein TransportBackendDiscovery"; fi
if echo "$M" | grep -q "CctBackendFactory\|backend:"; then echo "FEHLER Datatransport-Backend (cct) noch im Manifest"; fehl=1; else echo "ok   kein Datatransport-Backend (cct)"; fi
if echo "$M" | grep -q 'allowBackup.*\(false\|0x0\)'; then echo "ok   allowBackup aus"; else echo "FEHLER allowBackup nicht aus"; fehl=1; fi
exit $fehl
