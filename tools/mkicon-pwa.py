#!/usr/bin/env python3
# Symbole der installierbaren Web-App (PWA, docs/PWA.md) aus den vorhandenen App-Symbolen erzeugen (keine neuen Motive):
#  - SoLo:                 app/assets/icon.png (1024 px, vollflächig, Dunkelgrün; tools/mkicon.js)
#  - SoLo Pflege & Rente:  app/ios/App/App/Assets.xcassets/AppIconPflege.appiconset/AppIcon-Pflege-1024.png (tools/mkicon-pflege.js)
# Ausgabe src/pwa/symbole/<name>-{192,512,maskable-512,180}.png:
#  - 192/512: Pflichtgrößen im Manifest (Chrome/Edge verlangen 192 und 512)
#  - maskable-512: Motiv auf 80 % verkleinert auf der Grundfarbe, damit Kreis-/Tropfenmasken (Android, Windows) nichts abschneiden
#    (sichere Zone = Kreis mit 80 % Durchmesser, https://www.w3.org/TR/appmanifest/#icon-masks, abgerufen 03.12.2026)
#  - 180: apple-touch-icon (iPad/iPhone „Zum Home-Bildschirm“)
# Aufruf (nur nach Änderung der App-Symbole nötig): python3 tools/mkicon-pwa.py
import os
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'src', 'pwa', 'symbole')
QUELLEN = {
    'solo': ('app/assets/icon.png', (0x0c, 0x2f, 0x26)),
    'pflege': ('app/ios/App/App/Assets.xcassets/AppIconPflege.appiconset/AppIcon-Pflege-1024.png', (0x3d, 0x67, 0xa3)),
}
os.makedirs(OUT, exist_ok=True)
for name, (quelle, farbe) in QUELLEN.items():
    if name != 'solo':
        continue  # SoLo Pflege & Rente wird nicht mehr als Web-App ausgeliefert
    bild = Image.open(os.path.join(ROOT, quelle)).convert('RGB')
    for px in (192, 512, 180):
        bild.resize((px, px), Image.LANCZOS).save(os.path.join(OUT, '%s-%d.png' % (name, px)), optimize=True)
    m = Image.new('RGB', (512, 512), farbe)
    innen = int(512 * 0.8)
    m.paste(bild.resize((innen, innen), Image.LANCZOS), ((512 - innen) // 2, (512 - innen) // 2))
    m.save(os.path.join(OUT, '%s-maskable-512.png' % name), optimize=True)
    print('geschrieben: src/pwa/symbole/%s-*.png' % name)
