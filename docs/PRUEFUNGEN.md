# Automatische Prüfungen

Je Prüfung ein eigener Abschnitt (mehrere Sitzungen ergänzen diese Datei; nur den eigenen Abschnitt ändern).

## Gesetzes-Wächter

Stand 03.12.2026. Erkennt jede Woche, ob sich der Wortlaut einer Vorschrift geändert hat, auf die SoLo sich stützt.

| Was | Wo |
|---|---|
| Werkzeug | `tools/gesetze-waechter.js` (`--liste`, `--pruefen`, `--stand [--nur "SGB II § 22,…"]`) |
| Zitierte Vorschriften mit Fundstellen | `docs/gesetze-liste.json` (wird bei jedem Lauf neu gesammelt) |
| Vergleichsstand (Normtext, Prüfsumme, Änderungsvermerk, Abrufdatum) | `docs/gesetze-stand.json` |
| Workflow | `.github/workflows/gesetze-waechter.yml`: montags 04:23 UTC und von Hand (Modus `pruefen` oder `stand`) |
| Meldung | ein offenes Issue mit Label `pruefung-gesetze` (wird bei weiteren Befunden aktualisiert, nie doppelt) |
| Offline-Test des Parsers | `test/test-gesetze-waechter.js` (in `test/listen/regeln.txt`) |

**Was gesammelt wird:** Zitate wie „§ 6a BKGG“, „§ 22 Abs. 3 SGB II“, „§§ 19, 20 SGB II“, „Art. 12 AGVwGO“, „Anlage 1 WoGG“
und Links auf gesetze-im-internet.de bzw. gesetze-bayern.de in `src/`, `erweiterungen/`, `docs/QUELLEN.md`, `docs/PRUEFLISTE.md`,
`docs/rechtsmatrix/` und `docs/WERTE-2027.md`. Geprüft wird die ganze Norm (Absatz- und Satzangaben zählen zur Norm).
Nicht geprüft: Recht anderer Länder (z. B. GHBG NRW, LPflGG Berlin), EU-Recht (DSGVO), Gesetze ohne Eintrag in der Tabelle
`GESETZE` im Werkzeug. Neues Gesetz: dort Abkürzung und Kürzel der amtlichen Seite eintragen.

**Wie geprüft wird**
- Bundesrecht: je Gesetz ein Abruf der amtlichen XML-Fassung von gesetze-im-internet.de (`…/<kürzel>/xml.zip`). Daraus der Text
  jeder zitierten Norm und der Vermerk „Stand: zuletzt geändert durch …“. Der Vermerk gilt für das ganze Gesetz; er ändert sich
  auch, wenn nur andere Paragrafen geändert wurden. Deshalb meldet der Wächter nur, wenn sich der Text der zitierten Norm selbst
  ändert. Fehlt eine Norm in der XML-Fassung, wird die Einzelnorm-Seite (`…/__22.html`) gelesen.
- Bayern: je Norm die Seite auf gesetze-bayern.de; Vermerk „Text gilt ab …“ und „Fassung …“.
- Text normalisiert (ohne HTML, Leerraum vereinheitlicht), SHA-256 (16 Zeichen) verglichen mit `docs/gesetze-stand.json`.
- Höflich: nacheinander, 1,5 s Pause, Kennung „SoLo-Gesetzes-Waechter“, bis zu 3 Wiederholungen bei Netzfehlern. Etwa 80 Abrufe, 3 bis 5 Minuten.

**Was als Befund zählt (Issue):** Normtext geändert, oder eine Norm mit gespeichertem Stand ist nicht mehr auffindbar
(aufgehoben oder umnummeriert). Kein Befund: Netzfehler, neu zitierte Normen ohne Vergleichsstand, unbekannte Kürzel
(stehen nur im Bericht unter „nicht abrufbar“ bzw. „neu zitiert“). Gesetze im Internet zeigt nur die geltende Fassung:
eine beschlossene Änderung (z. B. zum 1.1.2027) wird gemeldet, sobald sie in Kraft ist und eingepflegt wurde.

**Befund abarbeiten**
1. Im Issue je Norm: alter/neuer Änderungsvermerk, Unterschied (− alt, + neu) und Fundstellen (Datei, Zeilen) lesen.
2. Betroffene Regeln, Texte (alle Sprachen, Einfache Sprache), Briefe und `docs/QUELLEN.md` prüfen und mit Quelle und Datum anpassen
   (Datumsschalter, wenn die Änderung erst später gilt). Bei Text- oder Anschriftenänderungen `docs/PRUEFLISTE.md` angleichen.
3. Vergleichsstand erneuern: `node tools/gesetze-waechter.js --stand --nur "BKGG § 6a"` (nur geprüfte Normen) oder Workflow mit
   Modus `stand` starten und `docs/gesetze-stand.json` aus dem Artefakt „gesetze-stand“ übernehmen. Committen, Issue schließen.

Hinweis lokal (Claude-Sitzung mit Proxy): `NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=~/.ccr/ca-bundle.crt node tools/gesetze-waechter.js --pruefen`.
