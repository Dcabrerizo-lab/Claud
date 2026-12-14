# Notfall-Ablauf für Korrekturen (Qualitätstor Punkt 11, David 13.12.2026)

Ziel: Ein ernster Fehler aus dem Pilot (Fehlerstufe „ernst“, siehe CLAUDE.md) ist **innerhalb von 1–2 Tagen** behoben und als Update in den Stores.

| Schritt | Wer | Was | Zeit |
|---|---|---|---|
| 1 Meldung | Beratungsstelle → David | „Fehler melden“ in der App (E-Mail-Entwurf mit technischen Angaben, ohne persönliche Daten) oder Anruf | – |
| 2 Einordnen | Claude-Sitzung | Fehlerstufe festlegen (ernst/klein). Ernst: sofort; klein: Liste fürs nächste Update | < 1 Std. |
| 3 Nachstellen | Claude-Sitzung | Fehler als **Test** nachbauen (rot), Fehlerart bestimmen, Test für die ganze Art | 1–3 Std. |
| 4 Korrektur | Claude-Sitzung | Branch `claude/hotfix-<kurz>` von main, nur die Korrektur (Funktionsstopp), alle drei Fassungen | – |
| 5 Prüfung | GitHub + Opus | CI grün (Pflicht-Tests), Opus-Prüfer für den Diff; Rechtsinhalt: Fable eng | 1–3 Std. |
| 6 Freigabe | David | Test-App kurz ansehen, „bauen“ sagen | – |
| 7 Bau und Upload | Claude-Sitzung + David | `tools/paket-bauen.sh` (nächster VersionCode), Upload Play Console (gestaffelt, erst 20 %), TestFlight/App Store mit beschleunigter Prüfung bei Bedarf | < 1 Tag |
| 8 Rückmeldung | David | Stelle informieren: behoben ab Version … | – |

## Zurückrollen
- **Android:** In der Play Console den gestaffelten Rollout anhalten; die vorherige Version bleibt bei allen, die noch nicht aktualisiert haben. Ein echtes Zurück gibt es nicht: stattdessen sofort eine Version mit höherem VersionCode aus dem letzten guten Stand bauen (Git-Tag bzw. Commit der letzten Veröffentlichung, `tools/freigabe/versionen.json`).
- **iPhone:** Phased Release pausieren; Korrektur wie oben mit beschleunigter Prüfung beantragen.
- **Daten:** Updates dürfen gespeicherte Angaben nie löschen (Update-/Daten-Test in `freigabe.yml`); bei Zweifel Notfall-Version ohne Datenformat-Änderung.

## Vorbereitet halten
- Upload-Schlüssel bei David griffbereit (nie im Repo).
- Letzter veröffentlichter Commit je App in `tools/freigabe/versionen.json` nachgetragen.
- Store-Texte für „Fehlerbehebung“ in 13 Sprachen als Vorlage (kurz: „Fehler behoben, danke für Ihre Hinweise“).
