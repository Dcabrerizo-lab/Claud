#!/bin/bash
# PDF-Schrift (Noto Sans, SIL OFL 1.1) als Teilmenge erzeugen: app/pdf/schrift/NotoSans-{Regular,Bold}.ttf (Leistungs-Benchmark 01.12.2026).
# Nur die Schriften, die das PDF setzen kann (app/pdf/pdf-entry.js: Latein, Kyrillisch, Griechisch, Satz- und Währungszeichen); ohne Hinting
# (im PDF unnötig). 2 × 0,62 MB → 2 × 0,26 MB. Voraussetzung: pip install fonttools; cd app && npm install.
set -euo pipefail
cd "$(dirname "$0")/../app"
U="U+0000-052F,U+1E00-1EFF,U+2000-206F,U+20A0-20CF,U+2100-218F,U+2190-21FF,U+2200-22FF,U+25A0-25FF,U+FB00-FB06,U+FFFD"
for w in 400Regular:Regular 700Bold:Bold; do
  src=${w%%:*}; n=${w##*:}
  pyftsubset "node_modules/@expo-google-fonts/noto-sans/$src/NotoSans_$src.ttf" --unicodes="$U" --no-hinting --desubroutinize \
    --layout-features='*' --name-IDs='*' --name-legacy --name-languages='*' --output-file="pdf/schrift/NotoSans-$n.ttf"
done
ls -l pdf/schrift
