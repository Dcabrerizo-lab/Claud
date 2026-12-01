# Rechtsmatrix „Lohnt sich mehr Arbeit?“ (Stand 01.12.2026)

Funktion: `src/mehrarbeit.js` (Ergebnis des Leistungs-Checks, Kasten „Lohnt sich mehr Arbeit?“). Keine eigene Rechenlogik: Jede Stufe
(+100 / +300 / +500 € brutto oder eigener Betrag bzw. Wochenstunden × Stundenlohn × 52 / 12) ist ein normaler Check (`Rules.evaluate`) mit höherem Lohn.
Tests: `test/test-rechtsmatrix-mehrarbeit.js` (Fälle `test/rechtsmatrix/mehrarbeit.json`), Oberfläche `test/test-funktionen-dom.js`.

| Regel | Quelle (Abruf 01.12.2026) | Umsetzung |
|---|---|---|
| Netto aus Brutto: Lohnsteuer, Soli, Kirchensteuer, Sozialversicherung inkl. Übergangsbereich | PAP Lohnsteuer 2026 (BMF 12.11.2025); § 20 Abs. 2a SGB IV | `Rules.nettoLohn`; mit eingetragenem Netto steigt es um den Unterschied laut Rechner |
| Grundsicherungsgeld: Freibetrag auf Erwerbseinkommen 100 €, 20 % (100–520), 30 % (520–1.000), 10 % (bis 1.200 bzw. 1.500 € mit minderjährigem Kind) | § 11b Abs. 2, 3 SGB II | Karte Grundsicherungsgeld; was bleibt = Zuwachs des Freibetrags (MA-01, MA-02) |
| Kinderzuschlag: Minderung um 45 % des Elterneinkommens über dem Bedarf | § 6a Abs. 6 BKGG | Karte Kinderzuschlag (MA-04) |
| Wohngeld: Formel und Abzüge | §§ 14, 16, 19 WoGG, Anlagen 1–3 | Karte Wohngeld |
| Vorrang Wohngeld/Kinderzuschlag vor Grundsicherungsgeld, Wahl beim erweiterten Zugang, Verzicht | § 12a SGB II; § 6a Abs. 1a BKGG; § 8 Abs. 2 WoGG | Wege aus `wegeAnwenden`; „aVor“ → Wohngeld/Kinderzuschlag, „bUeblich“ → Grundsicherungsgeld, sonst der höhere Weg (Hinweis „knapp“); Wechsel wird genannt (MA-03) |
| Nicht für Rente, Rentenalter, ohne Lohn | § 7 Abs. 1 Satz 1 Nr. 1, § 7a SGB II | Kasten nicht angeboten (MA-06, MA-07) |

Grenzen (in der App genannt): Schätzung; Beträge der Karten auf 10 € gerundet (Toleranz der Tests 10 €); Kindergeld, Unterhalt und andere Leistungen bleiben unverändert und sind nicht enthalten; fehlt einer Karte ein Betrag, steht „?“.
