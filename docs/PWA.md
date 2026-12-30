# SoLo als installierbare Web-App (PWA)

Stand: 13.12.2026 · gebaut, **nicht veröffentlicht** · nur SoLo Start (Eine App, Entscheidung David 13.12.2026) · Plan: `docs/ERWEITERUNGEN-PLAN.md` („Übernächstes Update“)

Für Windows, Linux, Mac und Tablets, vor allem für Beratungsstellen am PC. Es ist dieselbe App wie die Web-Version. Nach dem Installieren hat sie ein eigenes Fenster und ein eigenes Symbol, startet auch ohne Internet und holt Updates selbst.

## So installieren Beratungsstellen SoLo (nach der Freischaltung)

| Gerät / Browser | So geht es |
|---|---|
| Windows, Linux, Mac: **Edge** | Seite öffnen → in der Adressleiste das Symbol „App installieren“ (Bildschirm mit Pfeil) → „Installieren“ |
| Windows, Linux, Mac: **Chrome** | Seite öffnen → in der Adressleiste das Symbol „Installieren“ → „Installieren“ (oder Menü ⋮ → „Streamen, speichern und teilen“ → „Seite als App installieren“) |
| Mac: **Safari** (ab macOS 14) | Seite öffnen → Menü „Ablage“ → „Zum Dock hinzufügen“ |
| iPad: **Safari** | Seite öffnen → Teilen-Knopf → „Zum Home-Bildschirm“ |
| Android-Tablet: **Chrome** | Seite öffnen → Menü ⋮ → „App installieren“ (für Handys gibt es die Store-App) |
| Firefox (PC) | kann Web-Apps nicht installieren. SoLo läuft dort trotzdem im Browser, mit Offline-Speicher |

Danach startet SoLo über das Startmenü, das Dock oder den Home-Bildschirm.

**Updates:** Gibt es eine neue Version, erscheint unten der Knopf „Neue Version – neu laden“. Ein Klick lädt die neue Version. „Später“ blendet den Hinweis aus; die neue Version kommt dann beim nächsten Start. SoLo lädt nie von selbst neu, damit keine Eingabe verloren geht.

**Daten:** Wie in der Web-Version bleiben alle Angaben im Browser auf diesem PC (verschlüsselt). Deinstallieren oder „Website-Daten löschen“ löscht sie. Mehrere Mitarbeitende an einem PC: je ein eigenes Benutzerkonto des Betriebssystems verwenden.

**Ohne Internet:** Alles läuft offline, außer der Texterkennung von Fotos; sie lädt wie in der Web-Version Programmteile von cdnjs/jsDelivr nach und braucht dafür Internet. PDF-Dateien lesen und ausfüllen geht ohne Internet (seit 30.12.2026); nur bei eingescannten PDF-Dateien ohne Text startet die Texterkennung.

## Was gebaut wird

`npm run build:pwa` (= `node scripts/build-pwa.js`, Ziel `start`) schreibt:

| Ordner | Fassung | Name unter dem Symbol | Kennung (`id`) |
|---|---|---|---|
| `dist/pwa/solo/` | SoLo Start (Umfang wie im Store, mit Ausfüllhilfe und Kontoauszug) | SoLo | `solo` |

Der Ordner enthält `index.html` (die App), `manifest.webmanifest`, `sw.js` (Service Worker) und `symbole/` (aus den App-Symbolen, `tools/mkicon-pwa.py`).
Die frühere volle Fassung und SoLo Pflege & Rente baut das Skript nicht mehr („Eine App“).

## Sicherheit

| Punkt | Umsetzung |
|---|---|
| Netz | Der Service Worker baut keine eigenen Verbindungen auf, außer beim Laden einer neuen Version (nur App-Dateien derselben Website). Die Update-Prüfung (`sw.js`) macht der Browser beim Start und, solange SoLo offen ist, einmal pro Stunde, nur bei derselben Website. Anfragen an andere Adressen fasst er nicht an. |
| Zwischenspeicher | Nur die App-Dateien der Liste in `sw.js`. Zur Laufzeit wird nichts gespeichert (kein `cache.put`): keine Eingaben, keine Dokumente. Alte Versionen werden gelöscht. |
| CSP | Dieselbe strenge Richtlinie wie die Web-Version (ohne `'unsafe-inline'` für Skripte). Das Anmeldeskript ist nur über seine Prüfsumme erlaubt. |
| Android-/iOS-App | Nicht betroffen: `scripts/build-app.js` baut ohne Manifest und ohne Service Worker. Zusätzlich meldet das Skript in Capacitor, aus Dateien (`file:`) und ohne HTTPS nichts an. |
| Normale Web-Datei, Start-Version | Unverändert (`dist/sozialleistungslotse.html`, `dist/solo-start.html` ohne Manifest und Service Worker). |

Tests: `test/test-pwa.js` (Manifest, Symbole, CSP, Service Worker im Sandkasten, Anmeldung nur im Browser, App und Web-Datei ohne Service Worker) und `test/e2e-pwa.js` (Chromium, SoLo Start: offline starten, Leistungs-Check mit Kontoauszug und Ausfüllhilfe ohne Netz, nur App-Dateien im Cache, keine fremden Anfragen, Update-Hinweis und Wechsel; `npm run test:pwa`).

## Freischalten (noch nicht gemacht)

Die PWA ist erst öffentlich, wenn ihr Ordner auf GitHub Pages liegt. Vorher nötig:

1. **Datenschutzerklärung:** Absatz „Installierbare Web-App“ ist seit 03.12.2026 eingetragen (Abschnitt „Web-Version“, Hinweis bei „GitHub Pages“); vor der Freischaltung das Stand-Datum oben anpassen und vom Anwalt mitprüfen lassen (E15). Ursprünglicher Vorschlag: (`site/datenschutz.html` und `docs/datenschutz.html`, Abschnitt „Web-Version“ und „GitHub Pages“; dort steht bisher „Die App selbst lädt nichts von dieser Website“). Vorschlag zur Prüfung:
   Seit 06.12.2026 sind die Absätze verborgen (`hidden data-freischaltung="pwa"`; SoLo Du in datenschutz.html und datenschutz-ios.html, SoLo Pflege & Rente Sie in datenschutz-pflege.html, je Hauptordner, site/, docs/). Beim Freischalten `hidden` entfernen; `test/test-datenschutz-freischaltung.js` verlangt das, sobald `docs/app/manifest.webmanifest` bzw. `docs/app-pflege/manifest.webmanifest` liegt.
   „Installierbare Web-App: Wenn du SoLo im Browser installierst, speichert der Browser die Programmdateien von SoLo, damit SoLo ohne Internet startet. Beim Start und, solange SoLo offen ist, etwa einmal pro Stunde fragt der Browser bei GitHub Pages nach, ob es eine neue Version gibt. Dabei verarbeitet GitHub die oben genannten technischen Daten (insbesondere die IP-Adresse). Deine Angaben werden dabei nicht übertragen und nicht im Programmspeicher abgelegt.“
2. Bauen vom gemergten Stand auf `main`: `npm run build:pwa`.
3. Ordner nach GitHub Pages legen, z. B. `dist/pwa/solo` → `docs/app/` (Pages veröffentlicht den Ordner, siehe `docs/STORE.md`). Die Adresse ist dann der Unterordner `app/` der GitHub-Pages-Seite von SoLo. Den Ordner später nicht umbenennen (sonst eine zweite App).
   Nie mit mitgelieferten amtlichen Vordrucken (Ordner `vordrucke/`), solange die Datenschutzerklärung nicht ergänzt ist; das Mitliefern selbst ist seit 30.12.2026 erlaubt (docs/VORDRUCKE-LAENDER.md, „Mitliefern“).
4. Startseite (`site/index.html`, `docs/index.html`) um einen Link „Am PC installieren“ ergänzen.
5. Jede neue Version: neu bauen und den Ordner ersetzen. Installierte Apps zeigen dann den Hinweis „Neue Version – neu laden“.

Hinweis: Der Ordner enthält auch die Sprachdaten (gesamt etwa 5,5 MB je Fassung, einmalig beim Installieren).

## Später optional: Microsoft Store

Eine PWA lässt sich ohne eigene Desktop-App in den Microsoft Store bringen: mit PWABuilder (pwabuilder.com) aus der veröffentlichten Adresse ein Windows-Paket erzeugen und im Partner Center (Microsoft-Entwicklerkonto) einreichen. Voraussetzung ist die veröffentlichte PWA (Schritte oben). Store-Aktionen nur mit Freigabe.
