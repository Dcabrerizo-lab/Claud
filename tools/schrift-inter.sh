#!/bin/sh
# Oberflächen-Schrift src/schrift/inter-solo.woff2 neu erzeugen: Inter 4 (SIL OFL 1.1, npm-Paket inter-ui, InterVariable.woff2), Auswahl der Zeichen: Lateinisch, Kyrillisch, Satzzeichen, Pfeile.
# Aufruf: tools/schrift-inter.sh <Pfad zu InterVariable.woff2>   (braucht python3 mit fonttools und brotli)
set -e
python3 -m fontTools.subset "$1" --unicodes="U+0000-024F,U+0259,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0300-036F,U+0400-045F,U+0490-0491,U+1E9E,U+2000-206F,U+20AC,U+20B4,U+2122,U+2190-2193,U+2212,U+2215,U+00B7" \
  --layout-features=kern,mark,mkmk,ccmp,calt,cv05,cv08,tnum,locl,case --flavor=woff2 --output-file="$(dirname "$0")/../src/schrift/inter-solo.woff2"
