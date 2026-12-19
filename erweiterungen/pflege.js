// Pflegegutachten-Check (Erweiterung, nicht Teil der App 1.2.0)
// Rechnet die Einstufung aus einem Gutachten des Medizinischen Dienstes nach, zeigt Grenzfälle und erklärt jedes Kriterium.
// Rechtsgrundlage (Stand November 2026, geprüft am Gesetzestext gesetze-im-internet.de):
//   § 15 SGB XI (Gewichtung, Pflegegrade, Abs. 4 besondere Bedarfskonstellation, Abs. 7 Kinder bis 18 Monate)
//   Anlage 1 zu § 15 (Einzelpunkte der Module 1 bis 6), Anlage 2 zu § 15 (Punktbereiche und gewichtete Punkte)
// Reine Rechnung ohne Oberfläche und ohne Netz; läuft im Browser und in Node.
const Pflege = (function () {
  'use strict';

  // Skalen aus Anlage 1
  const SKALA = {
    // stufen: Wortlaut im Gutachten · kurz: für Auswahllisten · leicht: was die Stufe im Alltag bedeutet
    sel: { stufen: ['selbständig', 'überwiegend selbständig', 'überwiegend unselbständig', 'unselbständig'], punkte: [0, 1, 2, 3],
      kurz: ['schafft es allein', 'schafft es meistens allein', 'schafft nur einen kleinen Teil allein', 'schafft es gar nicht allein'],
      leicht: ['Das schafft die Person ohne Hilfe, auch wenn sie dafür ein Hilfsmittel wie einen Rollator oder Haltegriff braucht.',
        'Das schafft die Person meistens allein. Sie braucht nur ab und zu Hilfe, zum Beispiel Erinnern, Bereitlegen oder kurzes Stützen.',
        'Das schafft die Person nur zu einem kleinen Teil allein. Jemand muss den größten Teil übernehmen.',
        'Das schafft die Person gar nicht allein. Jemand muss alles übernehmen.'] },
    fae: { stufen: ['Fähigkeit vorhanden/unbeeinträchtigt', 'Fähigkeit größtenteils vorhanden', 'Fähigkeit in geringem Maße vorhanden', 'Fähigkeit nicht vorhanden'], punkte: [0, 1, 2, 3],
      kurz: ['klappt ohne Probleme', 'klappt meistens', 'klappt nur selten', 'klappt gar nicht'],
      leicht: ['Das klappt ohne Probleme.', 'Das klappt meistens. Manchmal gibt es Schwierigkeiten.', 'Das klappt nur selten oder nur mit viel Unterstützung.', 'Das klappt gar nicht mehr.'] },
    hfg: { stufen: ['nie oder sehr selten', 'selten (ein- bis dreimal in zwei Wochen)', 'häufig (zweimal bis mehrmals wöchentlich, nicht täglich)', 'täglich'], punkte: [0, 1, 3, 5],
      kurz: ['nie oder fast nie', 'ein- bis dreimal in 2 Wochen', 'mehrmals pro Woche', 'jeden Tag'],
      leicht: ['Das kommt nie oder fast nie vor.', 'Das kommt ein- bis dreimal in zwei Wochen vor.', 'Das kommt mehrmals in der Woche vor, aber nicht jeden Tag.', 'Das kommt jeden Tag vor.'] },
    sonde: { stufen: ['entfällt', 'teilweise', 'vollständig'], punkte: [0, 6, 3],
      kurz: ['keine Sonde nötig', 'Sonde zusätzlich zum Essen', 'fast nur über Sonde'],
      leicht: ['Keine Ernährung über Sonde oder Infusion nötig, oder die Person macht es selbst.', 'Jeden Tag Sonde oder Infusion zusätzlich zum normalen Essen und Trinken.',
        'Ernährung fast nur über Sonde oder Infusion. Das gibt weniger Punkte als „teilweise“, weil dann die Hilfe beim normalen Essen wegfällt.'] }
  };

  // Kriterien der Module 1 bis 4 und 6 (Modul 5 hat eigene Häufigkeitsregeln, siehe unten).
  // faktor: stärkere Gewichtung nach Anlage 1 (4.8 Essen ×3, 4.9 Trinken und 4.10 Toilette ×2)
  // leicht: Erklärung in einfachen Worten
  const K = [
    { id: '1.1', m: 1, s: 'sel', name: 'Positionswechsel im Bett', leicht: 'Sich im Bett drehen und aufsetzen' },
    { id: '1.2', m: 1, s: 'sel', name: 'Halten einer stabilen Sitzposition', leicht: 'Aufrecht sitzen bleiben, ohne umzukippen' },
    { id: '1.3', m: 1, s: 'sel', name: 'Umsetzen', leicht: 'Vom Bett auf einen Stuhl wechseln und zurück' },
    { id: '1.4', m: 1, s: 'sel', name: 'Fortbewegen innerhalb des Wohnbereichs', leicht: 'In der Wohnung von Raum zu Raum gehen' },
    { id: '1.5', m: 1, s: 'sel', name: 'Treppensteigen', leicht: 'Eine Treppe zwischen zwei Stockwerken gehen' },

    { id: '2.1', m: 2, s: 'fae', name: 'Erkennen von Personen aus dem näheren Umfeld', leicht: 'Familie, Nachbarn und Pflegekräfte erkennen' },
    { id: '2.2', m: 2, s: 'fae', name: 'Örtliche Orientierung', leicht: 'Wissen, wo man ist, und sich in der Wohnung zurechtfinden' },
    { id: '2.3', m: 2, s: 'fae', name: 'Zeitliche Orientierung', leicht: 'Tageszeit, Wochentag und Jahreszeit kennen' },
    { id: '2.4', m: 2, s: 'fae', name: 'Erinnern an wesentliche Ereignisse oder Beobachtungen', leicht: 'Sich an Wichtiges von heute oder früher erinnern' },
    { id: '2.5', m: 2, s: 'fae', name: 'Steuern von mehrschrittigen Alltagshandlungen', leicht: 'Abläufe wie Ankleiden oder Kaffeekochen in der richtigen Reihenfolge schaffen' },
    { id: '2.6', m: 2, s: 'fae', name: 'Treffen von Entscheidungen im Alltag', leicht: 'Selbst entscheiden, z. B. welche Kleidung zum Wetter passt' },
    { id: '2.7', m: 2, s: 'fae', name: 'Verstehen von Sachverhalten und Informationen', leicht: 'Verstehen, was passiert und was einem gesagt wird' },
    { id: '2.8', m: 2, s: 'fae', name: 'Erkennen von Risiken und Gefahren', leicht: 'Gefahren erkennen, z. B. heiße Herdplatte oder Straßenverkehr' },
    { id: '2.9', m: 2, s: 'fae', name: 'Mitteilen von elementaren Bedürfnissen', leicht: 'Sagen oder zeigen können, wenn man Hunger, Durst oder Schmerzen hat' },
    { id: '2.10', m: 2, s: 'fae', name: 'Verstehen von Aufforderungen', leicht: 'Einfache Bitten verstehen, z. B. „Bitte setz dich“' },
    { id: '2.11', m: 2, s: 'fae', name: 'Beteiligen an einem Gespräch', leicht: 'Einem Gespräch folgen und mitreden' },

    { id: '3.1', m: 3, s: 'hfg', name: 'Motorisch geprägte Verhaltensauffälligkeiten', leicht: 'Ziellos umherlaufen, nicht still sitzen können, weglaufen wollen' },
    { id: '3.2', m: 3, s: 'hfg', name: 'Nächtliche Unruhe', leicht: 'Nachts wach und unruhig, Tag und Nacht verwechselt' },
    { id: '3.3', m: 3, s: 'hfg', name: 'Selbstschädigendes und autoaggressives Verhalten', leicht: 'Sich selbst verletzen' },
    { id: '3.4', m: 3, s: 'hfg', name: 'Beschädigen von Gegenständen', leicht: 'Dinge kaputt machen oder wegwerfen' },
    { id: '3.5', m: 3, s: 'hfg', name: 'Physisch aggressives Verhalten gegenüber anderen Personen', leicht: 'Andere schlagen, kratzen oder stoßen' },
    { id: '3.6', m: 3, s: 'hfg', name: 'Verbale Aggression', leicht: 'Andere beschimpfen oder bedrohen' },
    { id: '3.7', m: 3, s: 'hfg', name: 'Andere pflegerelevante vokale Auffälligkeiten', leicht: 'Lautes Rufen, Schreien, ständiges Wiederholen' },
    { id: '3.8', m: 3, s: 'hfg', name: 'Abwehr pflegerischer und anderer unterstützender Maßnahmen', leicht: 'Hilfe abwehren, z. B. beim Waschen oder bei Medikamenten' },
    { id: '3.9', m: 3, s: 'hfg', name: 'Wahnvorstellungen', leicht: 'Dinge sehen oder glauben, die nicht wirklich sind' },
    { id: '3.10', m: 3, s: 'hfg', name: 'Ängste', leicht: 'Starke Ängste, die Beruhigung brauchen' },
    { id: '3.11', m: 3, s: 'hfg', name: 'Antriebslosigkeit bei depressiver Stimmungslage', leicht: 'Antriebslos und niedergeschlagen, muss zu allem aufgefordert werden' },
    { id: '3.12', m: 3, s: 'hfg', name: 'Sozial inadäquate Verhaltensweisen', leicht: 'Unpassendes Verhalten, z. B. sich in der Öffentlichkeit ausziehen' },
    { id: '3.13', m: 3, s: 'hfg', name: 'Sonstige pflegerelevante inadäquate Handlungen', leicht: 'Andere unpassende Handlungen, z. B. Dinge verstecken oder horten' },

    { id: '4.1', m: 4, s: 'sel', name: 'Waschen des vorderen Oberkörpers', leicht: 'Hände, Gesicht, Hals, Arme, Brust und Bauch waschen' },
    { id: '4.2', m: 4, s: 'sel', name: 'Körperpflege im Bereich des Kopfes', leicht: 'Kämmen, Zähne putzen oder Prothese reinigen, rasieren' },
    { id: '4.3', m: 4, s: 'sel', name: 'Waschen des Intimbereichs', leicht: 'Den Intimbereich waschen' },
    { id: '4.4', m: 4, s: 'sel', name: 'Duschen und Baden einschließlich Waschen der Haare', leicht: 'Duschen oder baden und die Haare waschen' },
    { id: '4.5', m: 4, s: 'sel', name: 'An- und Auskleiden des Oberkörpers', leicht: 'Hemd, Pullover oder BH an- und ausziehen' },
    { id: '4.6', m: 4, s: 'sel', name: 'An- und Auskleiden des Unterkörpers', leicht: 'Hose, Unterwäsche, Strümpfe und Schuhe an- und ausziehen' },
    { id: '4.7', m: 4, s: 'sel', name: 'Mundgerechtes Zubereiten der Nahrung und Eingießen von Getränken', leicht: 'Essen klein schneiden, Brot schmieren, Getränke eingießen' },
    { id: '4.8', m: 4, s: 'sel', faktor: 3, name: 'Essen', leicht: 'Das Essen zum Mund führen und essen' },
    { id: '4.9', m: 4, s: 'sel', faktor: 2, name: 'Trinken', leicht: 'Genug trinken und das Glas zum Mund führen' },
    { id: '4.10', m: 4, s: 'sel', faktor: 2, name: 'Benutzen einer Toilette oder eines Toilettenstuhls', leicht: 'Zur Toilette gehen, sich hinsetzen, sauber machen, Kleidung richten' },
    { id: '4.11', m: 4, s: 'sel', ink: 'harn', name: 'Bewältigen der Folgen einer Harninkontinenz und Umgang mit Dauerkatheter und Urostoma', leicht: 'Einlagen wechseln, Katheter oder Urostoma versorgen' },
    { id: '4.12', m: 4, s: 'sel', ink: 'stuhl', name: 'Bewältigen der Folgen einer Stuhlinkontinenz und Umgang mit Stoma', leicht: 'Bei Stuhlinkontinenz sauber machen, Stoma versorgen' },
    { id: '4.13', m: 4, s: 'sonde', name: 'Ernährung parenteral oder über Sonde', leicht: 'Ernährung über eine Sonde oder Infusion' },

    { id: '6.1', m: 6, s: 'sel', name: 'Gestaltung des Tagesablaufs und Anpassung an Veränderungen', leicht: 'Den Tag einteilen und mit Änderungen zurechtkommen' },
    { id: '6.2', m: 6, s: 'sel', name: 'Ruhen und Schlafen', leicht: 'Zur Ruhe kommen, ins Bett gehen, durchschlafen' },
    { id: '6.3', m: 6, s: 'sel', name: 'Sichbeschäftigen', leicht: 'Sich sinnvoll beschäftigen, z. B. lesen, fernsehen, Hobbys' },
    { id: '6.4', m: 6, s: 'sel', name: 'Vornehmen von in die Zukunft gerichteten Planungen', leicht: 'Etwas für morgen oder nächste Woche planen' },
    { id: '6.5', m: 6, s: 'sel', name: 'Interaktion mit Personen im direkten Kontakt', leicht: 'Mit Menschen in der Nähe umgehen, z. B. mit Besuch' },
    { id: '6.6', m: 6, s: 'sel', name: 'Kontaktpflege zu Personen außerhalb des direkten Umfelds', leicht: 'Kontakt zu Freunden und Verwandten halten, z. B. telefonieren' }
  ];

  const MODUL = {
    1: { kurz: 'Sich bewegen', name: 'Mobilität', leicht: 'Wie gut sich die Person bewegen kann', gewicht: '10 %' },
    2: { kurz: 'Verstehen, Erinnern, Sprechen', name: 'Kognitive und kommunikative Fähigkeiten', leicht: 'Verstehen, Erinnern, Orientierung, Sprechen', gewicht: '15 % (zusammen mit Modul 3, der höhere Wert zählt)' },
    3: { kurz: 'Verhalten und Gefühle', name: 'Verhaltensweisen und psychische Problemlagen', leicht: 'Unruhe, Ängste, Abwehr, Aggression, Wahn', gewicht: '15 % (zusammen mit Modul 2, der höhere Wert zählt)' },
    4: { kurz: 'Sich selbst versorgen', name: 'Selbstversorgung', leicht: 'Waschen, Anziehen, Essen, Trinken, Toilette', gewicht: '40 %' },
    5: { kurz: 'Umgang mit Krankheit und Behandlung', name: 'Bewältigung von und selbständiger Umgang mit krankheits- oder therapiebedingten Anforderungen und Belastungen', leicht: 'Medikamente, Messungen, Wunden, Arztbesuche, Therapien', gewicht: '20 %' },
    6: { kurz: 'Tagesablauf und Kontakte', name: 'Gestaltung des Alltagslebens und sozialer Kontakte', leicht: 'Tagesablauf, Schlaf, Beschäftigung, Kontakte', gewicht: '15 %' }
  };

  // Anlage 2: obere Grenzen der Punktbereiche 0 bis 3 (Bereich 4 = alles darüber) und gewichtete Punkte je Bereich
  const ANLAGE2 = {
    1: { bis: [1, 3, 5, 9], gew: [0, 2.5, 5, 7.5, 10] },
    2: { bis: [1, 5, 10, 16], gew: [0, 3.75, 7.5, 11.25, 15] },
    3: { bis: [0, 2, 4, 6], gew: [0, 3.75, 7.5, 11.25, 15] },
    4: { bis: [2, 7, 18, 36], gew: [0, 10, 20, 30, 40] },
    5: { bis: [0, 1, 3, 5], gew: [0, 5, 10, 15, 20] },
    6: { bis: [0, 3, 6, 11], gew: [0, 3.75, 7.5, 11.25, 15] }
  };
  const BEREICH = ['keine', 'geringe', 'erhebliche', 'schwere', 'schwerste'];
  // § 15 Abs. 3: Untergrenzen der Pflegegrade 1 bis 5
  const GRAD_AB = [12.5, 27, 47.5, 70, 90];
  // Ab 01.01.2027 (Pflegeneuordnungsgesetz, Gesetzesbeschluss BR-Drs. 727/26, https://dserver.bundestag.de/brd/2026/0727-26.pdf, Art. 1 Nr. 16 und 88;
  // Bundesrat 18.12.2026; abgerufen 19.12.2026; noch nicht verkündet): Pflegegrade ab 15/30/50/70/90 Punkten (§ 15 Abs. 3 und 7 SGB XI n. F.), dazu
  // neue Punktbereiche in Anlage 2 für die Module 1, 4 und 6 (2, 3 und 5 unverändert). Welches Recht gilt, entscheidet der Tag des Antrags, bei
  // Wiederholungsbegutachtungen der Tag der Begutachtung (§ 142b Abs. 1). g.recht27 = true: neues Recht; sonst das bisherige.
  // Ein Pflegegrad nach altem Recht geht nicht allein wegen der neuen Grenzen verloren (§ 142b Abs. 2). Test [pflege-27]
  const GRAD_AB_27 = [15, 30, 50, 70, 90];
  const ANLAGE2_27 = Object.assign({}, ANLAGE2, {
    1: { bis: [1, 3, 6, 9], gew: ANLAGE2[1].gew },
    4: { bis: [3, 9, 24, 39], gew: ANLAGE2[4].gew },
    6: { bis: [1, 3, 6, 11], gew: ANLAGE2[6].gew }
  });
  const anlage2 = (neu) => (neu ? ANLAGE2_27 : ANLAGE2), gradAb = (neu) => (neu ? GRAD_AB_27 : GRAD_AB);

  // Alter: alterJahre (ganze Jahre) und bei Kindern unter 2 Jahren alterMonate = Alter in Monaten INSGESAMT (1 Jahr und 8 Monate = 20).
  // Ergebnis: { monate (oder null), saeugling: true/false/null (null = offen), offen: null | 'unklar' | 'widerspruch' }.
  // Fehlerart „Alter widersprüchlich/mehrdeutig“ (Opus-Prüfung 13.12.2026, ERNST): vorher ergab „1 Jahr, 8 Monate“ 8 Monate (Kind bis 18 Monate,
  // Pflegegrad eine Stufe höher) und „1 Jahr, Monate leer“ wurde als 12 Monate angenommen. Jetzt: Monate müssen zu den Jahren passen
  // (0 Jahre: 0–11, 1 Jahr: 12–23), sonst „widerspruch“; 1 Jahr ohne Monate ist „unklar“ (12–23 Monate, beide Seiten der 18-Monats-Grenze);
  // 0 Jahre ohne Monate ist sicher unter 18 Monaten. Offen → beide Pflegegrade „möglich“, keine Annahme (rechne → alterOffen).
  function alterAus(g) {
    const j = g.alterJahre === '' || g.alterJahre == null ? null : Math.floor(+g.alterJahre);
    const m = g.alterMonate === '' || g.alterMonate == null ? null : Math.max(0, Math.round(+g.alterMonate));
    if (j == null && m == null) return { monate: null, saeugling: false, offen: null };
    if (j != null && j >= 2) return { monate: j * 12, saeugling: false, offen: null };
    if (j == null) return { monate: m, saeugling: m < 18, offen: null };
    if (m == null) return j === 0 ? { monate: null, saeugling: true, offen: null, kind: true } : { monate: null, saeugling: null, offen: 'unklar', kind: true };
    if (Math.floor(m / 12) !== j) return { monate: null, saeugling: null, offen: 'widerspruch', kind: true };
    return { monate: m, saeugling: m < 18, offen: null };
  }

  function bereich(m, summe, neu) {
    const b = anlage2(neu)[m].bis;
    for (let i = 0; i < b.length; i++) if (summe <= b[i]) return i;
    return 4;
  }
  // Pflegegrad aus Gesamtpunkten; Kinder bis 18 Monate nach § 15 Abs. 7 (eine Stufe höher, ab 12,5 Punkten Pflegegrad 2)
  function grad(gesamt, saeugling, neu) {
    let g = 0;
    const ab = gradAb(neu);
    for (let i = 0; i < ab.length; i++) if (gesamt >= ab[i]) g = i + 1;
    if (saeugling && g > 0) g = Math.min(5, g + 1);
    return g;
  }
  const r2 = (x) => Math.round(x * 100) / 100;
  // Grenzen der Pflegegrade für Skalen und Texte (Fable-Nachprüfung 14.12.2026, Fehlerart „Grad-/Grenzangaben bei Kindern bis 18 Monate“, ERNST):
  // Für Kinder bis 18 Monate gibt es keinen Pflegegrad 1; ab 12,5 Punkten Pflegegrad 2 … ab 70 Pflegegrad 5 (§ 15 Abs. 7 SGB XI), die 90er-Grenze entfällt.
  // Ergebnis: [{ ab, pg }] – jede Skala und jeder Grenzen-Text nimmt die Werte von hier, nie fest „PG 1 … PG 5“.
  function grenzen(saeugling, neu) {
    const out = [];
    for (const x of gradAb(neu)) { const g = grad(x, !!saeugling, neu); if (!out.length || g > out[out.length - 1].pg) out.push({ ab: x, pg: g }); }
    return out;
  }

  // ---------------------------------------------------------------
  // Modul 5: Häufigkeiten. Exakt in ganzen Zahlen gerechnet (1 Tag = 210 Einheiten, weil 7 und 30 darin aufgehen)
  // ---------------------------------------------------------------
  const M5A = [['5.1', 'Medikation', 'Medikamente richten und geben'], ['5.2', 'Injektionen (subcutan oder intramuskulär)', 'Spritzen, z. B. Insulin'], ['5.3', 'Versorgung intravenöser Zugänge (Port)', 'Port oder Venenzugang versorgen'], ['5.4', 'Absaugen und Sauerstoffgabe', 'Absaugen, Sauerstoff geben'], ['5.5', 'Einreibungen oder Kälte- und Wärmeanwendungen', 'Eincremen mit Salben, Kälte- oder Wärmepackungen'], ['5.6', 'Messung und Deutung von Körperzuständen', 'Blutzucker, Blutdruck oder Gewicht messen und deuten'], ['5.7', 'Körpernahe Hilfsmittel', 'Kompressionsstrümpfe, Prothese, Hörgerät, Brille anlegen']];
  const M5B = [['5.8', 'Verbandswechsel und Wundversorgung', 'Verband wechseln, Wunden versorgen'], ['5.9', 'Versorgung mit Stoma', 'Stoma versorgen'], ['5.10', 'Regelmäßige Einmalkatheterisierung und Nutzung von Abführmethoden', 'Einmalkatheter, Einlauf oder Abführhilfen'], ['5.11', 'Therapiemaßnahmen in häuslicher Umgebung', 'Übungen aus Krankengymnastik oder Logopädie zu Hause']];
  // 5.12 bis 5.15 (5.K nur bei Kindern): Punkte je Häufigkeit in Zehnteln (Anlage 1: täglich 60, wöchentlich 8,6 bzw. 4,3, monatlich 2 bzw. 1)
  const M5C = [['5.12', 'Zeit- und technikintensive Maßnahmen in häuslicher Umgebung', 'z. B. Heimbeatmung oder Dialyse zu Hause', { tag: 600, woche: 86, monat: 20 }], ['5.13', 'Arztbesuche', 'Besuche beim Arzt', { woche: 43, monat: 10 }], ['5.14', 'Besuch anderer medizinischer oder therapeutischer Einrichtungen (bis zu drei Stunden)', 'z. B. Krankengymnastik in der Praxis', { woche: 43, monat: 10 }], ['5.15', 'Zeitlich ausgedehnte Besuche anderer medizinischer oder therapeutischer Einrichtungen (länger als drei Stunden)', 'z. B. Dialyse in der Praxis, Chemotherapie', { woche: 86, monat: 20 }], ['5.K', 'Besuche von Einrichtungen zur Frühförderung bei Kindern', 'Frühförderung', { woche: 43, monat: 10 }]];

  const zahl = (x) => (Number.isFinite(+x) && +x > 0 ? +x : 0);
  const einheiten = (h) => Math.round((zahl(h && h.tag) * 210 + zahl(h && h.woche) * 30 + zahl(h && h.monat) * 7) * 1000) / 1000;
  // 5.1 bis 5.7: Maßnahmen pro Tag → 0 (unter 1), 1 (1 bis 3), 2 (über 3 bis 8), 3 (über 8)
  function punkteA(e) { return e < 210 ? 0 : e <= 630 ? 1 : e <= 1680 ? 2 : 3; }
  // 5.8 bis 5.11: 0 (seltener als einmal wöchentlich), 1 (ein- bis mehrmals wöchentlich), 2 (ein- bis unter dreimal täglich), 3 (mindestens dreimal täglich)
  function punkteB(e) { return e < 30 ? 0 : e < 210 ? 1 : e < 630 ? 2 : 3; }
  // 5.12 bis 5.15 (5.K): Summe → 0 (unter 4,3), 1 (unter 8,6), 2 (unter 12,9), 3 (unter 60), 6 (60 und mehr)
  function punkteC(z) { return z < 43 ? 0 : z < 86 ? 1 : z < 129 ? 2 : z < 600 ? 3 : 6; }

  function modul5(m5, kind) {
    m5 = m5 || {};
    const eA = M5A.reduce((s, [id]) => s + einheiten(m5[id]), 0);
    const eB = M5B.reduce((s, [id]) => s + einheiten(m5[id]), 0);
    let zC = 0;
    for (const [id, , , f] of M5C) {
      if (id === '5.K' && !kind) continue;
      const h = m5[id] || {};
      if (f.tag && h.taeglich) zC += f.tag;
      zC += zahl(h.woche) * f.woche + zahl(h.monat) * f.monat;
    }
    zC = Math.round(zC * 1000) / 1000;
    const a = punkteA(eA), b = punkteB(eB), c = punkteC(zC);
    const d = Math.max(0, Math.min(3, Math.round(zahl(m5['5.16']))));
    return { summe: a + b + c + d, teile: { a, b, c, d }, proTagA: r2(eA / 210), proTagB: r2(eB / 210), punkteC: r2(zC / 10) };
  }

  // ---------------------------------------------------------------
  // Einzelpunkte eines Kriteriums (Stufe 0..3 bzw. 0..2 bei 4.13)
  // ---------------------------------------------------------------
  function einzel(k, stufe, g) {
    if (stufe == null || stufe === '') return 0;
    const sk = SKALA[k.s];
    const i = Math.max(0, Math.min(sk.punkte.length - 1, Math.round(+stufe) || 0));
    // 4.11 und 4.12 zählen nur bei „überwiegend“ oder „vollständig inkontinent“ oder künstlicher Ableitung
    if (k.ink && !(g.inkontinenz && g.inkontinenz[k.ink])) return 0;
    return sk.punkte[i] * (k.faktor || 1);
  }

  // ---------------------------------------------------------------
  // Hauptrechnung. g = { stufen: {'1.1': 2, ...}, m5: {...}, inkontinenz: {harn, stuhl}, alterMonate, kind, bedarfskonstellation, pgBescheid }
  // ---------------------------------------------------------------
  function rechne(g) {
    g = g || {};
    const st = g.stufen || {}, neu = g.recht27 === true;
    const alter = alterAus(g);
    // Alter offen (siehe alterAus): beide Rechnungen, Hauptergebnis ohne Sonderregel, die andere als „möglich“ (keine Annahme)
    if (alter.saeugling == null) {
      const ab18 = rechne(Object.assign({}, g, { alterJahre: '', alterMonate: 23 })), bis18 = rechne(Object.assign({}, g, { alterJahre: '', alterMonate: 12 }));
      return Object.assign(ab18, { alterBekannt: false, alterMonate: null, alterOffen: { grund: alter.offen, pgAb18: ab18.pg, pgBis18: bis18.pg } });
    }
    // § 15 Abs. 7 SGB XI „bis zu 18 Monaten“: Sonderregel unter 18 vollen Monaten (m < 18). Grenzfall geklärt (Fable-Rechtsprüfung 14.12.2026):
    // Nach den Begutachtungs-Richtlinien (Kapitel „Sonderregelungen bei pflegebedürftigen Kindern im Alter bis zu 18 Monaten“) zählt nur
    // der Tag der Vollendung des 18. Lebensmonats noch zur Sonderregel. Die App fragt volle Monate ab: wer „18 Monate“ einträgt, hat den
    // 18. Lebensmonat schon vollendet und ist (bis auf genau diesen einen Tag) darüber hinaus. Deshalb ist m < 18 richtig.
    const saeugling = alter.saeugling === true;
    const kind = alter.monate != null ? alter.monate < 216 : alter.kind ? true : !!g.kind; // unter 18 Jahren: Vergleich mit gesunden Kindern gleichen Alters (§ 15 Abs. 6)
    const mod = {};
    for (const m of [1, 2, 3, 4, 6]) mod[m] = { summe: 0, kriterien: [] };
    for (const k of K) {
      // Kinder bis 18 Monate: nur die altersunabhängigen Module 3 und 5 zählen, statt Modul 4 nur 4.K; Module 1, 2 und 6 entfallen (aus Modul 1
      // bleibt nur die Gebrauchsunfähigkeit beider Arme und Beine als besondere Bedarfskonstellation). Begutachtungs-Richtlinien (BRi) des
      // Medizinischen Dienstes Bund vom 26.08.2026 (in Kraft 01.10.2026; md-bund.de, Abruf 03.12.2026), Kapitel 6 „Sonderregelungen bei
      // pflegebedürftigen Kindern im Alter bis zu 18 Monaten“, 6.5.1/6.5.2/6.5.6 und 6.6.1 (bis 30.09.2026: Kapitel 5, 5.5.x);
      // § 15 Abs. 7 SGB XI. Bis 24.11.2026 zählten die Module 1, 2 und 6 mit (Vollprüfung B05).
      if (saeugling && (k.m === 1 || k.m === 2 || k.m === 4 || k.m === 6)) continue;
      const p = einzel(k, st[k.id], g);
      mod[k.m].summe += p;
      mod[k.m].kriterien.push({ id: k.id, stufe: st[k.id] == null ? null : +st[k.id], punkte: p });
    }
    if (saeugling && g.k4K) { mod[4].summe = 20; mod[4].kriterien.push({ id: '4.K', stufe: 1, punkte: 20 }); }
    const m5 = modul5(g.m5, kind);
    mod[5] = { summe: m5.summe, kriterien: [], teile: m5.teile, info: m5 };
    for (const m of [1, 2, 3, 4, 5, 6]) {
      mod[m].bereich = bereich(m, mod[m].summe, neu);
      mod[m].bereichName = BEREICH[mod[m].bereich];
      mod[m].gewichtet = ANLAGE2[m].gew[mod[m].bereich];
    }
    const m23 = Math.max(mod[2].gewichtet, mod[3].gewichtet);
    const zaehlt23 = mod[2].gewichtet >= mod[3].gewichtet ? 2 : 3;
    const gesamt = r2(mod[1].gewichtet + m23 + mod[4].gewichtet + mod[5].gewichtet + mod[6].gewichtet);
    let pg = grad(gesamt, saeugling, neu);
    // § 15 Abs. 4 SGB XI: besondere Bedarfskonstellation (nach den BRi nur: Gebrauchsunfähigkeit beider Arme und beider Beine) -> Pflegegrad 5.
    // Gilt auch für Kinder bis 18 Monate: BRi 6.6.1 („werden ebenfalls, auch wenn ihre Gesamtpunkte unter 70 Punkten liegen, dem Pflegegrad 5
    // zugeordnet“), KF 4.1.B „altersunabhängig immer“. § 15 Abs. 7 („abweichend von den Absätzen 3, 4 …“) ersetzt nur die Punktgrenzen
    // (70 statt 90); ob die Regel für Kinder gilt, überlässt das Gesetz den Richtlinien (BT-Drs. 18/5926 S. 114). Geprüft 03.12.2026.
    const besonders = !!g.bedarfskonstellation;
    if (besonders) pg = 5;
    const ab = gradAb(neu).map((x) => x);
    // Abstand zum nächsten Grad (bei Säuglingen gelten dieselben Punktgrenzen, nur eine Stufe höher).
    // Fehlerart „nächster Pflegegrad bei Kindern bis 18 Monate“ (Fable-Rechtsprüfung 14.12.2026, ERNST): der nächste Grad ergibt sich aus
    // grad(Grenze, saeugling), nicht aus pg + 1. Für diese Kinder gibt es keinen Pflegegrad 1: ab 12,5 Punkten gilt Pflegegrad 2
    // (§ 15 Abs. 7 SGB XI). Ab 70 Punkten haben sie schon Pflegegrad 5, dann gibt es keinen nächsten Grad (fehlt = null).
    const stufeOhne = grad(gesamt, false, neu);
    const naechsteGrenze = stufeOhne < 5 ? ab[stufeOhne] : null;
    const naechsterGrad = naechsteGrenze == null ? null : grad(naechsteGrenze, saeugling, neu);
    const fehlt = naechsteGrenze == null || besonders || !(naechsterGrad > grad(gesamt, saeugling, neu)) ? null : r2(naechsteGrenze - gesamt);
    const ueber = stufeOhne > 0 ? r2(gesamt - ab[stufeOhne - 1]) : null;
    const res = { recht27: neu, module: mod, m23, zaehlt23, gesamt, pg, saeugling, kind, besonders, alterBekannt: alter.monate != null, alterMonate: alter.monate, fehltBisNaechster: fehlt, ueberUntergrenze: ueber, naechsterPg: fehlt == null ? null : naechsterGrad };
    if (g.pgBescheid != null && g.pgBescheid !== '') {
      const b = +g.pgBescheid;
      res.bescheid = { pg: b, passt: b === pg, abweichung: pg - b };
    }
    res.hebel = hebel(g, res);
    res.grenzfall = fehlt != null && fehlt <= 7.5; // höchstens 7,5 Punkte bis zum nächsten Grad
    return res;
  }

  // ---------------------------------------------------------------
  // Grenzfall-Analyse: kleinste Zahl von einzelnen Stufen-Änderungen, die zum nächsten Pflegegrad führen würde.
  // Gewichtete Punkte ändern sich nur an den Bereichsgrenzen der Module, daher wird je Modul gesucht,
  // wie viele Stufen nötig sind, um den nächsten (oder übernächsten) Punktbereich zu erreichen.
  // ---------------------------------------------------------------
  function stufenFuer(m, g, mehr) {
    // kleinste Zahl von Stufen-Schritten in Modul m, die mindestens „mehr“ Einzelpunkte bringt (Rucksack-Suche), mit den Kriterien dazu
    if (mehr <= 0) return { schritte: 0, wege: [] };
    const st = g.stufen || {};
    const opts = [];
    for (const k of K) {
      if (k.m !== m) continue;
      if (k.ink && !(g.inkontinenz && g.inkontinenz[k.ink])) continue;
      if (k.s === 'sonde') continue; // 4.13 hängt an der Ernährungsform, nicht an einer Einschätzung
      const sk = SKALA[k.s];
      const jetzt = Math.max(0, Math.round(+st[k.id] || 0));
      const wahl = [];
      for (let z = jetzt + 1; z < sk.punkte.length; z++) wahl.push({ k, nach: z, schritte: z - jetzt, plus: (sk.punkte[z] - sk.punkte[jetzt]) * (k.faktor || 1) });
      if (wahl.length) opts.push(wahl);
    }
    // dp[p] = kleinste Schrittzahl für mindestens p Punkte (p gedeckelt bei „mehr“)
    let dp = new Array(mehr + 1).fill(null); dp[0] = { s: 0, w: [] };
    for (const wahl of opts) {
      const neu = dp.slice();
      for (let p = 0; p <= mehr; p++) {
        if (!dp[p]) continue;
        for (const o of wahl) {
          const q = Math.min(mehr, p + o.plus), s = dp[p].s + o.schritte;
          if (!neu[q] || s < neu[q].s) neu[q] = { s, w: dp[p].w.concat([{ id: o.k.id, nach: o.nach, schritte: o.schritte, plus: o.plus }]) };
        }
      }
      dp = neu;
    }
    return dp[mehr] ? { schritte: dp[mehr].s, wege: dp[mehr].w } : null;
  }

  function hebel(g, res) {
    if (res.fehltBisNaechster == null) return { moeglich: false, optionen: [] };
    // je Modul: Möglichkeiten (Bereich höher → gewichteter Gewinn, Schritte)
    const proModul = {};
    for (const m of [1, 2, 3, 4, 6]) {
      const mo = res.module[m];
      const liste = [{ gewinn: 0, schritte: 0, wege: [], bereich: mo.bereich }];
      // Kinder bis 18 Monate: Module 1, 2, 4 (außer 4.K) und 6 zählen nicht (BRi) -> dort keine Hebel
      if (res.saeugling && m !== 3) { proModul[m] = liste; continue; }
      for (let b = mo.bereich + 1; b <= 4; b++) {
        const noetig = anlage2(res.recht27)[m].bis[b - 1] + 1 - mo.summe;
        const f = stufenFuer(m, g, noetig);
        if (!f) break;
        liste.push({ gewinn: ANLAGE2[m].gew[b] - mo.gewichtet, schritte: f.schritte, wege: f.wege, bereich: b });
      }
      proModul[m] = liste;
    }
    // Modul 5: Teile a, b, c, d einzeln um eine Stufe erhöhen (Hinweis, welche Häufigkeit nötig wäre)
    const t = res.module[5].teile;
    const m5opts = [{ gewinn: 0, schritte: 0, wege: [], bereich: res.module[5].bereich }];
    const naechst = { a: t.a < 3 ? t.a + 1 : null, b: t.b < 3 ? t.b + 1 : null, c: t.c < 3 ? t.c + 1 : t.c === 3 ? 6 : null, d: t.d < 3 ? t.d + 1 : null };
    const teilWege = [];
    for (const key of ['a', 'b', 'c', 'd']) if (naechst[key] != null) teilWege.push({ teil: key, plus: naechst[key] - t[key] });
    // alle Teilmengen der Teil-Erhöhungen (höchstens 16)
    for (let mask = 1; mask < 1 << teilWege.length; mask++) {
      let plus = 0, schritte = 0; const w = [];
      teilWege.forEach((tw, i) => { if (mask & (1 << i)) { plus += tw.plus; schritte++; w.push({ id: 'M5' + tw.teil, plus: tw.plus }); } });
      const summe = res.module[5].summe + plus, b = bereich(5, summe, res.recht27);
      const gewinn = ANLAGE2[5].gew[b] - res.module[5].gewichtet;
      if (gewinn > 0) m5opts.push({ gewinn, schritte, wege: w, bereich: b });
    }
    proModul[5] = m5opts;
    // Kombinationen: Module 2 und 3 zählen gemeinsam (der höhere gewichtete Wert).
    // Schnell und speicherarm: erst nur Schritte, Gewinn und die gewählten Indizes merken (keine Objekte je Kombination),
    // die Wege erst für die Kombinationen bauen, die beim Auswählen wirklich angesehen werden. Reihenfolge und Ergebnis wie zuvor
    // (verschachtelte Schleifen Modul 1 außen bis Modul 6 innen; Sortierung stabil: Schritte aufsteigend, Gewinn absteigend, sonst Fundreihenfolge).
    const ziel = res.fehltBisNaechster;
    const ms = [1, 2, 3, 4, 5, 6];
    const [L1, L2, L3, L4, L5, L6] = ms.map((m) => proModul[m]);
    const g2 = res.module[2].gewichtet, g3 = res.module[3].gewichtet, m23 = res.m23, grenze = ziel - 1e-9;
    // Fundnummer i = Indizes (a..f) als eine Zahl; je Schrittzahl ein Eimer mit Fundnummer und Gewinn (Fundreihenfolge bleibt erhalten)
    const n2 = L2.length, n3 = L3.length, n4 = L4.length, n5 = L5.length, n6 = L6.length;
    const eimerI = [], eimerG = [];
    for (let a = 0; a < L1.length; a++) { const o1 = L1[a];
      for (let b = 0; b < n2; b++) { const o2 = L2[b], w2 = g2 + o2.gewinn;
        for (let c = 0; c < n3; c++) { const o3 = L3[c], w3 = g3 + o3.gewinn, s123 = o1.schritte + o2.schritte + o3.schritte, v123 = o1.gewinn + (Math.max(w2, w3) - m23), i123 = (a * n2 + b) * n3 + c;
          for (let d = 0; d < n4; d++) { const o4 = L4[d], v4 = v123 + o4.gewinn, s4 = s123 + o4.schritte, i4 = i123 * n4 + d;
            for (let e = 0; e < n5; e++) { const o5 = L5[e], v5 = v4 + o5.gewinn, s5 = s4 + o5.schritte, i5 = (i4 * n5 + e) * n6;
              for (let f = 0; f < n6; f++) { const o6 = L6[f];
                const gewinn = v5 + o6.gewinn; // gleiche Summierreihenfolge wie zuvor: M1 + (M2/3) + M4 + M5 + M6
                const schritte = s5 + o6.schritte;
                if (schritte > 0 && gewinn >= grenze) {
                  if (!eimerI[schritte]) { eimerI[schritte] = []; eimerG[schritte] = []; }
                  eimerI[schritte].push(i5 + f); eimerG[schritte].push(r2(gewinn));
                }
              }
            }
          }
        }
      }
    }
    const kombi = (i, schritte, gewinn) => {
      const idx = [];
      for (const n of [n6, n5, n4, n3, n2]) { idx.unshift(i % n); i = Math.floor(i / n); }
      idx.unshift(i);
      return { schritte, gewinn, wege: ms.flatMap((m, j) => [L1, L2, L3, L4, L5, L6][j][idx[j]].wege.map((x) => Object.assign({ modul: m }, x))) };
    };
    // nur Kombinationen, die keine Obermenge einer besseren sind; höchstens 5
    const out = [];
    const teile = (x) => new Set(x.wege.map((w) => w.id + '>' + (w.nach != null ? w.nach : w.plus)));
    // Eimer nach Schrittzahl aufsteigend; innerhalb eines Eimers Gewinn absteigend, bei Gleichstand Fundreihenfolge. Nur so viele Eimer sortieren wie nötig.
    for (let s = 1; s < eimerI.length && out.length < 5; s++) {
      const EI = eimerI[s], EG = eimerG[s]; if (!EI) continue;
      const reihe = EI.map((_, k) => k).sort((x, y) => EG[y] - EG[x] || x - y);
      for (const k of reihe) {
        if (out.length >= 5) break;
        const b = kombi(EI[k], s, EG[k]);
        const tb = teile(b);
        if (out.some((o) => [...teile(o)].every((x) => tb.has(x)))) continue; // Obermenge einer schon gezeigten Kombination
        out.push(b);
      }
    }
    return { moeglich: out.length > 0, minSchritte: out.length ? out[0].schritte : null, optionen: out };
  }

  // ---------------------------------------------------------------
  // Erklärung in einfachen Worten
  // ---------------------------------------------------------------
  function kriterium(id) { return K.find((k) => k.id === id) || null; }
  function erklaerung(g, res) {
    res = res || rechne(g);
    const st = g.stufen || {};
    const zeilen = [];
    for (const m of [1, 2, 3, 4, 5, 6]) {
      const mo = res.module[m];
      const kopf = { modul: m, kurz: MODUL[m].kurz, name: MODUL[m].name, leicht: MODUL[m].leicht, summe: mo.summe, bereich: mo.bereichName, gewichtet: mo.gewichtet,
        zaehlt: m === 2 || m === 3 ? res.zaehlt23 === m : true, kriterien: [] };
      kopf.satz = `${mo.summe} ${mo.summe === 1 ? 'Punkt' : 'Punkte'}. Das gilt als ${mo.bereichName} Beeinträchtigung und bringt ${fmt(mo.gewichtet)} von ${fmt(ANLAGE2[m].gew[4])} möglichen Punkten.` +
        (m === 2 || m === 3 ? (kopf.zaehlt ? ' Von den Bereichen „Verstehen“ und „Verhalten“ zählt nur der höhere, hier dieser.' : ' Zählt nicht, weil der Bereich „' + MODUL[m === 2 ? 3 : 2].kurz + '“ höher ist. Es zählt nur der höhere von beiden.') : '');
      if (m === 5) {
        const t = mo.teile, i = mo.info;
        kopf.kriterien.push({ id: '5.1–5.7', titel: 'Medikamente, Spritzen, Messen, Hilfsmittel anlegen', bedeutung: `Im Schnitt ${fmt(i.proTagA)}-mal am Tag Hilfe nötig.`, punkte: t.a });
        kopf.kriterien.push({ id: '5.8–5.11', titel: 'Wunden, Stoma, Katheter, Übungen zu Hause', bedeutung: `Im Schnitt ${fmt(i.proTagB)}-mal am Tag Hilfe nötig.`, punkte: t.b });
        kopf.kriterien.push({ id: '5.12–5.15', titel: 'Arztbesuche und aufwendige Behandlungen', bedeutung: `Zusammen ${fmt(i.punkteC)} Rechenpunkte aus Häufigkeit und Dauer.`, punkte: t.c });
        kopf.kriterien.push({ id: '5.16', titel: 'Diät und ärztliche Anweisungen einhalten', bedeutung: SKALA.sel.leicht[t.d], punkte: t.d });
      } else {
        for (const c of mo.kriterien) {
          const k = kriterium(c.id);
          if (!k) continue;
          const s = st[k.id];
          if (s == null || s === '') continue;
          const i = Math.round(+s), sk = SKALA[k.s];
          let zusatz = '';
          if (k.faktor) zusatz = ` Diese Bewertung zählt ${k.faktor}-fach, weil sie für die Pflege besonders wichtig ist.`;
          if (k.ink && !(g.inkontinenz && g.inkontinenz[k.ink])) zusatz = ' Zählt hier nicht: Punkte gibt es nur, wenn im Gutachten „überwiegend“ oder „vollständig inkontinent“ steht oder ein Katheter oder Stoma da ist.';
          kopf.kriterien.push({ id: k.id, titel: k.leicht, amtlich: k.name, stufe: sk.stufen[i], bedeutung: sk.leicht[i] + zusatz, punkte: c.punkte });
        }
      }
      for (const x of kopf.kriterien) x.text = `${x.titel}: ${x.stufe ? `„${x.stufe}“. ` : ''}${x.bedeutung} → ${x.punkte} ${x.punkte === 1 ? 'Punkt' : 'Punkte'}`;
      zeilen.push(kopf);
    }
    return zeilen;
  }

  const ALTER_OFFEN = { unklar: 'Bitte das Alter in Monaten eintragen: Bei 1 Jahr ist nicht klar, ob das Kind schon 18 Monate alt ist.', widerspruch: 'Jahre und Monate passen nicht zusammen. Bitte das Alter in Monaten insgesamt eintragen (zum Beispiel 1 Jahr und 8 Monate = 20 Monate).' };
  // Zusammenfassung in einfachen Sätzen (für Ergebnis und Ausdruck)
  function zusammenfassung(g, res, regeln) {
    res = res || rechne(g);
    const s = [];
    if (res.alterOffen) s.push(res.alterOffen.pgAb18 === res.alterOffen.pgBis18 ? `${ALTER_OFFEN[res.alterOffen.grund]} Am Ergebnis ändert das hier nichts.` : `${ALTER_OFFEN[res.alterOffen.grund]} Bei einem Kind bis 18 Monate wäre ${res.alterOffen.pgBis18 ? 'Pflegegrad ' + res.alterOffen.pgBis18 : 'kein Pflegegrad'} möglich, bei einem älteren Kind ${res.alterOffen.pgAb18 ? 'Pflegegrad ' + res.alterOffen.pgAb18 : 'kein Pflegegrad'}.`);
    else if (!res.alterBekannt && !res.saeugling) s.push('Bitte das Alter der gepflegten Person eintragen. Bei Kindern gelten andere Regeln.');
    s.push(res.pg ? `Nach den Bewertungen im Gutachten ergeben sich ${fmt(res.gesamt)} von 100 Punkten. Das ist Pflegegrad ${res.pg}.` : `Nach den Bewertungen im Gutachten ergeben sich ${fmt(res.gesamt)} von 100 Punkten. Das reicht noch nicht für einen Pflegegrad (ab ${fmt(gradAb(res.recht27)[0])} Punkten).`);
    if (res.recht27) s.push(RECHT27_SATZ);
    if (res.besonders) s.push('Wegen einer besonderen Bedarfskonstellation gilt Pflegegrad 5, auch mit weniger Punkten.');
    if (res.saeugling) s.push('Bei Kindern bis 18 Monate zählen nur die Bereiche Verhalten und Umgang mit Krankheit und Therapie sowie die Frage, ob es große Probleme beim Essen und Trinken gibt. Der Pflegegrad ist dann eine Stufe höher, als die Punkte allein ergeben würden (§ 15 Abs. 7 SGB XI, Begutachtungs-Richtlinien).');
    else if (res.kind) s.push('Bei Kindern vergleicht der Gutachter mit gesunden Kindern im gleichen Alter. Bewertet wird nur, was über das Übliche in diesem Alter hinausgeht (§ 15 Abs. 6 SGB XI).');
    if (res.bescheid) s.push(res.bescheid.passt ? `Das passt zum Pflegegrad im Bescheid.` : res.bescheid.abweichung > 0 ? `Im Bescheid steht aber nur Pflegegrad ${res.bescheid.pg}. Bitte jede Bewertung mit dem Gutachten vergleichen: Passt alles, liegt ein Rechenfehler vor.` : `Im Bescheid steht Pflegegrad ${res.bescheid.pg}. Vermutlich fehlt hier noch eine Bewertung aus dem Gutachten.`);
    if (res.fehltBisNaechster != null && !res.besonders) s.push(`Bis Pflegegrad ${res.naechsterPg} fehlen ${fmt(res.fehltBisNaechster)} Punkte.${res.grenzfall ? ' Das ist knapp.' : ''}`);
    const geldJetzt = geld(res.pg, regeln);
    if (res.pg >= 2) s.push(`Mit Pflegegrad ${res.pg} gibt es ${geldJetzt.pflegegeld} € Pflegegeld im Monat, wenn Angehörige pflegen, und dazu ${geldJetzt.entlEinheit === 'quartal' ? 'bis zu ' : ''}${geldJetzt.entlastung} € Entlastungsbetrag${geldJetzt.entlEinheit === 'quartal' ? ' im Vierteljahr' : ''}.`);
    else if (res.pg === 1) s.push(geldJetzt.entlEinheit === 'quartal' ? 'Mit Pflegegrad 1 gibt es kein Pflegegeld. Den Entlastungsbetrag bekommt nur noch, wer schon am 31. Dezember 2026 Pflegegrad 1 hatte, und zwar bis 30. Juni 2028.' : `Mit Pflegegrad 1 gibt es kein Pflegegeld, aber ${geldJetzt.entlastung} € Entlastungsbetrag im Monat.`);
    return s;
  }
  // So rechnet die Pflegekasse (fester Erklärtext)
  const SO_GEHTS = [
    'Der Gutachter bewertet in sechs Bereichen, wie selbständig die Person ist. Jede Bewertung bringt Punkte.',
    'Die Punkte jedes Bereichs werden umgerechnet und gewichtet. Am meisten zählt „Sich selbst versorgen“ mit bis zu 40 Punkten.',
    'Von den Bereichen „Verstehen, Erinnern, Sprechen“ und „Verhalten und Gefühle“ zählt nur der höhere.',
    'Zusammen sind höchstens 100 Punkte möglich. Ab 12,5 Punkten gibt es Pflegegrad 1, ab 27 Pflegegrad 2, ab 47,5 Pflegegrad 3, ab 70 Pflegegrad 4 und ab 90 Pflegegrad 5.',
    'Punkte ändern sich nur an bestimmten Grenzen. Deshalb kann schon eine einzige andere Bewertung einen ganzen Pflegegrad ausmachen, oder auch gar nichts.'
  ];
  // Kinder bis 18 Monate: eigener Satz zu den Grenzen statt Satz 4 (Fable-Nachprüfung 14.12.2026); Satz 2 und 3 betreffen Bereiche, die bei ihnen nicht zählen
  const SO_GEHTS_SAEUGLING = [
    SO_GEHTS[0],
    'Bei Kindern bis 18 Monate zählen nur die Bereiche Verhalten und Umgang mit Krankheit und Therapie sowie die Frage, ob es große Probleme beim Essen und Trinken gibt.',
    'Ab 12,5 Punkten gibt es Pflegegrad 2, ab 27 Pflegegrad 3, ab 47,5 Pflegegrad 4 und ab 70 Pflegegrad 5. Das ist eine Stufe höher als bei älteren Kindern und Erwachsenen (§ 15 Abs. 7 SGB XI).',
    SO_GEHTS[4]
  ];
  const RECHT27_SATZ = 'Gerechnet mit den Punktgrenzen für Anträge ab Januar 2027 (§ 15 SGB XI in der neuen Fassung). Wer schon vorher einen Pflegegrad hatte, verliert ihn nicht allein wegen der neuen Grenzen (§ 142b Abs. 2 SGB XI).';
  const in27 = (x) => x.replace(/12,5/g, '15').replace(/\b27\b/g, '30').replace(/47,5/g, '50');
  const soGehts = (saeugling, neu) => { const l = saeugling ? SO_GEHTS_SAEUGLING : SO_GEHTS; return neu ? l.map(in27).concat([RECHT27_SATZ]) : l; };
  function fmt(x) { return String(r2(x)).replace('.', ','); }

  // Pflegegeld und Entlastungsbetrag aus den SoLo-Regeln (gleiche Werte wie in der App)
  // Entlastungsbetrag ab 2027 je Vierteljahr und erst ab Pflegegrad 2 (Rules.pflegeWerte; Bestand Pflegegrad 1 bis 30.06.2028: Hinweis im Text)
  function geld(pg, regeln) {
    const w = regeln && regeln.pflegeWerte ? regeln.pflegeWerte() : null;
    if (w) return { pflegegeld: pg >= 2 ? w.geld[pg] : 0, entlastung: pg >= w.entlAb ? w.entl : 0, entlEinheit: w.entlEinheit };
    const p = (regeln && regeln.RULES && regeln.RULES.pflege) || { geld: { 2: 347, 3: 599, 4: 800, 5: 990 }, entlastung: 131 };
    return { pflegegeld: pg >= 2 ? p.geld[pg] : 0, entlastung: pg >= 1 ? p.entlastung : 0 };
  }

  return { SKALA, KRITERIEN: K, MODUL, ANLAGE2, ANLAGE2_27, GRAD_AB, GRAD_AB_27, BEREICH, M5A, M5B, M5C, SO_GEHTS, SO_GEHTS_SAEUGLING, soGehts, grenzen, rechne, erklaerung, zusammenfassung, bereich, grad, modul5, geld, kriterium, alterAus, ALTER_OFFEN };
})();
if (typeof module !== 'undefined') module.exports = Pflege;
