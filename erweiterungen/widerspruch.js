// Widerspruchs-Schreiben (Erweiterung, nicht Teil der App 1.2.0)
// Baut einen sachlichen Widerspruch aus den Funden des Bescheid-Checks oder des Pflegegutachten-Checks.
// Der Nutzer prüft jede Begründung selbst und unterschreibt; SoLo entscheidet nichts (Dokumentvorlage, vgl. BGH I ZR 113/20).
const Widerspruch = (function () {
  'use strict';
  const de = (s) => { if (!s) return '…'; const [y, m, d] = s.split('-'); return `${d}.${m}.${y}`; };
  // Schreiben für die gepflegte Person (Vertriebsreife-Prüfung Pflege 13.12.2026, Fund 1): w.vertreten = { person: 'Name, geb. …' }.
  // Bevollmächtigte handeln im Namen der Person; die Vollmacht ist auf Verlangen schriftlich nachzuweisen (§ 13 Abs. 1 SGB X,
  // gesetze-im-internet.de/sgb_10/__13.html, Abruf 13.12.2026). Betreuer weisen sich mit dem Betreuerausweis aus (§ 290 FamFG). Deshalb liegt
  // eine Kopie bei. Nur Pflege (vorschau.js machePflegeWiderspruch).
  const VERTR_LUECKE = '[Name und Geburtsdatum der gepflegten Person]';
  const vertrPerson = (w) => (w.vertreten ? String(w.vertreten.person || '').trim() || VERTR_LUECKE : '');
  // „im Namen von“ (nicht „mit Vollmacht“): passt für Bevollmächtigte und für Betreuer, die gesetzliche Vertreter sind (§ 1823 BGB; Zweitprüfung 13.12.2026)
  const imNamen = (w) => (w.vertreten ? ` im Namen von ${vertrPerson(w)}` : '');
  function vertrKopf(z, w) { if (w.vertreten) z.push(`Versicherte Person: ${vertrPerson(w)}`); }
  function vertrAnlage(z, w) { if (w.vertreten) { z.push('Anlage: Kopie der Vollmacht bzw. des Betreuerausweises (Bestellungsurkunde)'); z.push(''); } }
  function vertrUnterschrift(z, w, name) { z.push(name || '[Unterschrift]'); if (w.vertreten) z.push(`für ${vertrPerson(w)}`); }

  // w = { art: 'sgb2'|'pflege', absender: {name, strasse, ort}, stelle: {name, strasse, ort}, bescheidDatum, zeichen, punkte: [string], heute,
  //       pflege: {pgBescheid, pgZiel, module?: [{modul, name, gutachten, eigen}], gesamt?: {gutachten, eigen}}, unterlagenNachreichen: bool, akteneinsicht: bool }
  // Leere Punkte (z. B. gelöschte eigene Beschreibung) nie als „1. “ ohne Text (Grundregeln 13.12.2026, test/test-grundregeln.js (d))
  const ohneLeere = (w) => Object.assign({}, w, { punkte: (w.punkte || []).filter((p) => String(p == null ? '' : p).trim()) });
  function text(w) {
    w = ohneLeere(w);
    const a = w.absender || {}, s = w.stelle || {};
    const z = [];
    z.push([a.name, a.strasse, a.ort].filter(Boolean).join('\n') || '[Name, Anschrift]');
    z.push('');
    z.push([s.name, s.strasse, s.ort].filter(Boolean).join('\n') || '[Stelle, Anschrift]');
    z.push('');
    z.push(`${a.ort ? a.ort.replace(/^\d{5}\s*/, '') + ', ' : ''}${de(w.heute)}`);
    z.push('');
    // Sozialamt: Hilfe zum Lebensunterhalt (3. Kapitel SGB XII) heißt nicht „Grundsicherung“ (w.sgb12 = 'hlu' aus dem gelesenen Brief; Paket 1, Punkt 12, Test [p1-hlu])
    const was = { pflege: 'Bescheid über die Feststellung des Pflegegrades', wohngeld: 'Wohngeldbescheid', kiz: 'Bescheid über den Kinderzuschlag', gsa: w.sgb12 === 'hlu' ? 'Bescheid über Hilfe zum Lebensunterhalt nach dem Zwölften Buch Sozialgesetzbuch (SGB XII)' : 'Bescheid über Leistungen der Grundsicherung im Alter und bei Erwerbsminderung' }[w.art] || 'Bescheid über Leistungen zur Sicherung des Lebensunterhalts (Grundsicherungsgeld)';
    // Frist nach SoLos Rechnung vorbei (Rechtsprüfung rechtsfragen-rot.md, Frage 1; § 44 SGB X, gesetze-im-internet.de, abgerufen 21.11.2026):
    // ueberpruefung = Antrag auf Überprüfung statt Widerspruch; hilfsweise44 = Widerspruch, hilfsweise Überprüfung (üblich, schadet nicht)
    if (w.ueberpruefung) z.push(`Antrag auf Überprüfung nach § 44 SGB X: ${was} vom ${de(w.bescheidDatum)}`);
    else z.push(`Widerspruch gegen den ${was} vom ${de(w.bescheidDatum)}${w.hilfsweise44 ? ', hilfsweise Antrag auf Überprüfung nach § 44 SGB X' : ''}`);
    vertrKopf(z, w);
    if (w.zeichen) z.push(({ pflege: 'Versichertennummer', wohngeld: 'Wohngeldnummer / Aktenzeichen', kiz: 'Kindergeldnummer', gsa: 'Aktenzeichen' }[w.art] || 'Nummer der Bedarfsgemeinschaft / Aktenzeichen') + ': ' + w.zeichen);
    z.push('');
    z.push('Sehr geehrte Damen und Herren,');
    z.push('');
    if (w.ueberpruefung) z.push(`ich beantrage${imNamen(w)}, den Bescheid vom ${de(w.bescheidDatum)} zu überprüfen (§ 44 SGB X).`);
    else z.push(`hiermit lege ich${imNamen(w)} Widerspruch gegen den oben genannten Bescheid ein.`);
    if (w.hilfsweise44 && !w.ueberpruefung) z.push('Sollte die Widerspruchsfrist bereits abgelaufen sein, beantrage ich hilfsweise die Überprüfung des Bescheids nach § 44 SGB X.');
    z.push('');
    // Ohne geprüfte Begründung (Angaben unvollständig oder kein Grund gefunden): fristwahrender Widerspruch, Begründung folgt – nie eine halbe Zahlen-Begründung
    // Pflege: fristwahrend ohne Profi-Lizenz (vorschau.js pfPrivat, Entscheidung David 05.12.2026; seit 12.12.2026 in allen Fassungen)
    // Pflege mit Profi-Lizenz, aber ohne einen einzigen Punkt: nie „Folgende Kriterien …:“ mit leerer Liste, sondern fristwahrend (Prozesstest 13.12.2026, Fund 3)
    const punkteLeer = !(w.punkte || []).filter((p) => String(p || '').trim()).length;
    if (w.art === 'pflege' && punkteLeer) w = Object.assign({}, w, { fristwahrend: true, punkte: [], pflege: null });
    const ohne = (w.art !== 'pflege' || !!w.fristwahrend) && punkteLeer;
    // fristwahrend (Privatansicht ohne Profi-Lizenz, Entscheidung David 02.12.2026): abstrakte Vorlage ohne jede Begründung
    if (ohne && w.fristwahrend) {
      z.push('Die Begründung reiche ich nach.');
    } else if (ohne) {
      z.push(w.ueberpruefung ? 'Begründung: Die Begründung reiche ich nach, sobald ich den Bescheid vollständig prüfen konnte.' : 'Die Begründung reiche ich nach, sobald ich den Bescheid vollständig prüfen konnte.');
    } else if (w.art === 'pflege') {
      z.push(`Festgestellt wurde ${w.pflege && w.pflege.pgBescheid === 0 ? 'kein Pflegegrad' : `Pflegegrad ${w.pflege && w.pflege.pgBescheid != null ? w.pflege.pgBescheid : '…'}`}. Nach meiner Überzeugung sind die Beeinträchtigungen im Alltag höher, als im Gutachten bewertet.${w.pflege && w.pflege.pgZiel ? ` Ich beantrage die Feststellung von Pflegegrad ${w.pflege.pgZiel}.` : ''}`);
      z.push('');
      z.push('Begründung: Folgende Kriterien sind im Gutachten zu niedrig bewertet:');
    } else {
      z.push('Begründung: Die Leistungen sind zu niedrig festgesetzt. Insbesondere:');
    }
    z.push('');
    (w.punkte || []).forEach((p, i) => { z.push(`${i + 1}. ${p}`); z.push(''); });
    // Abweichung je Modul (aus dem Vergleich eigene Einschätzung ↔ Gutachten): gewichtete Punkte nach Anlage 2 zu § 15 SGB XI
    if (w.art === 'pflege' && w.pflege && Array.isArray(w.pflege.module) && w.pflege.module.length) {
      // „berechnet aus den Bewertungen im Gutachten“: Die Zahl links ist SoLos Rechnung mit den Einzelbewertungen, nicht die Zahl, die im Gutachten
      // steht (Prozesstest 13.12.2026: Gutachten nannte 2,50 für Modul 1, das Schreiben „im Gutachten 5“)
      z.push('Zusammengefasst nach Modulen (gewichtete Punkte nach § 15 SGB XI in Verbindung mit Anlage 2, berechnet aus den Einzelbewertungen im Gutachten / nach meiner Einschätzung):');
      w.pflege.module.forEach((m) => z.push(`- ${String(m.modul).includes(' ') ? 'Module' : 'Modul'} ${m.modul} (${m.name}): ${m.gutachten} / ${m.eigen}`));
      if (w.pflege.gesamt) z.push(`Gesamtpunkte: ${w.pflege.gesamt.gutachten} / ${w.pflege.gesamt.eigen}`);
      z.push('');
    }
    // Im Gutachten selbst steht eine andere Gesamtpunktzahl, als sich aus seinen Einzelbewertungen ergibt. Nur, wenn alle Einzelbewertungen
    // eingetragen und vom Nutzer bestätigt sind (gesamtBerechnet setzt erweiterungen/vorschau.js pfGesamtAnders nur dann), und als eigene
    // Rechnung mit Bitte um Erläuterung, nicht als Tatsache (Fable-Rechtsprüfung 13.12.2026, Fehlerart „erfundener Grund“: Werte können lückenhaft
    // gelesen sein). Rechtsgrundlage: § 15 Abs. 2 und 3 SGB XI mit Anlagen 1 und 2, https://www.gesetze-im-internet.de/sgb_11/__15.html (abgerufen 13.12.2026).
    if (w.art === 'pflege' && !ohne && w.pflege && w.pflege.gesamtGutachten && w.pflege.gesamtBerechnet) {
      z.push(`Im Gutachten ist eine Gesamtpunktzahl von ${w.pflege.gesamtGutachten} angegeben. Rechne ich die Einzelbewertungen des Gutachtens nach den Anlagen 1 und 2 zu § 15 SGB XI zusammen, komme ich auf ${w.pflege.gesamtBerechnet} Punkte. Ich bitte, die Berechnung zu prüfen und mir zu erläutern.`);
      z.push('');
    }
    if (w.art === 'pflege' && !(ohne && w.fristwahrend)) {
      z.push('Ich bitte um eine erneute Begutachtung, möglichst im häuslichen Umfeld und in Anwesenheit der Pflegeperson.');
      z.push('');
    } else if (!(ohne && w.fristwahrend)) {
      // Privatansicht (fristwahrend): kein Antrag auf Nachzahlung „in richtiger Höhe“ – das setzte eine Bewertung voraus (Prüfung 02.12.2026)
      z.push(w.ueberpruefung ? 'Ich beantrage, den Bescheid zurückzunehmen, soweit er rechtswidrig ist, und mir die zustehenden Leistungen in richtiger Höhe nachzuzahlen.' : 'Ich beantrage, den Bescheid aufzuheben bzw. zu ändern und mir die zustehenden Leistungen in richtiger Höhe nachzuzahlen.');
      z.push('');
    }
    if (w.akteneinsicht) { z.push('Zugleich beantrage ich Akteneinsicht (§ 25 SGB X) bzw. die Übersendung einer Kopie der Unterlagen, auf denen die Entscheidung beruht.'); z.push(''); }
    if (w.unterlagenNachreichen && !ohne) { z.push('Eine ausführliche Begründung und weitere Unterlagen reiche ich nach.'); z.push(''); }
    z.push(w.ueberpruefung ? 'Bitte bestätigen Sie mir den Eingang dieses Antrags.' : 'Bitte bestätigen Sie mir den Eingang dieses Widerspruchs.');
    z.push('');
    vertrAnlage(z, w);
    z.push('Mit freundlichen Grüßen');
    z.push('');
    z.push('');
    z.push('________________________________');
    vertrUnterschrift(z, w, a.name);
    return z.join('\n');
  }

  // Antrag auf Höherstufung (Neufeststellung des Pflegegrades), wenn sich der Zustand seit der letzten Begutachtung verschlechtert hat.
  // Jederzeit möglich, keine Frist; höhere Leistungen ab dem Monat des Antrags (§ 33 Abs. 1 SGB XI, § 48 SGB X).
  // w = { absender, stelle, zeichen, heute, pgJetzt, seit (Datum der letzten Begutachtung), punkte: [string], arzt: bool, nurAntrag: bool }
  // nurAntrag (SoLo Pflege & Rente ohne Profi-Lizenz): reiner Antrag ohne Begründung, ohne Liste der Veränderungen
  function hoeherstufung(w) {
    w = ohneLeere(w);
    const a = w.absender || {}, s = w.stelle || {};
    const z = [];
    z.push([a.name, a.strasse, a.ort].filter(Boolean).join('\n') || '[Name, Anschrift]');
    z.push('');
    z.push([s.name, s.strasse, s.ort].filter(Boolean).join('\n') || '[Pflegekasse, Anschrift]');
    z.push('');
    z.push(`${a.ort ? a.ort.replace(/^\d{5}\s*/, '') + ', ' : ''}${de(w.heute)}`);
    z.push('');
    z.push('Antrag auf Höherstufung des Pflegegrades');
    vertrKopf(z, w);
    if (w.zeichen) z.push(`Versichertennummer: ${w.zeichen}`);
    z.push('');
    z.push('Sehr geehrte Damen und Herren,');
    z.push('');
    if (w.nurAntrag) {
      z.push(`ich beantrage${imNamen(w)} die Höherstufung des Pflegegrades und dafür eine erneute Begutachtung.${w.seit ? ` Die letzte Begutachtung war am ${de(w.seit)}.` : ''} Der Hilfebedarf ist seitdem gestiegen.`);
      z.push('');
    } else {
      z.push(`derzeit ist ${w.pgJetzt === 0 ? 'kein Pflegegrad' : `Pflegegrad ${w.pgJetzt != null && w.pgJetzt !== '' ? w.pgJetzt : '…'}`} festgestellt${w.seit ? ` (Begutachtung vom ${de(w.seit)})` : ''}. Seitdem hat sich der Gesundheitszustand deutlich verschlechtert, der Hilfebedarf ist gestiegen. Ich beantrage deshalb${imNamen(w)} die erneute Begutachtung und die Feststellung eines höheren Pflegegrades.`);
      z.push('');
      // ohne gewählte Bewertung keine Überschrift mit leerer Liste (Prüfrunde 8 F2)
      if ((w.punkte || []).length) { z.push('Folgendes hat sich verändert:'); z.push(''); }
      (w.punkte || []).forEach((p, i) => { z.push(`${i + 1}. ${p}`); z.push(''); });
    }
    if (w.arzt && !w.nurAntrag) { z.push('Ärztliche Unterlagen zu den Veränderungen füge ich bei bzw. reiche ich nach.'); z.push(''); }
    z.push('Ich bitte um eine Begutachtung im häuslichen Umfeld und in Anwesenheit der Pflegeperson. Bitte bestätigen Sie mir den Eingang dieses Antrags.');
    z.push('');
    vertrAnlage(z, w);
    z.push('Mit freundlichen Grüßen');
    z.push('');
    z.push('');
    z.push('________________________________');
    vertrUnterschrift(z, w, a.name);
    return z.join('\n');
  }
  // Punkte für den Höherstufungsantrag: was sich verändert hat (gleiche Auswahl wie beim Widerspruch, andere Formulierung)
  function punkteHoeher(auswahl, Pflege) {
    return auswahl.map((x) => {
      const k = Pflege.kriterium(x.id), sk = Pflege.SKALA[k.s].stufen;
      return `${k.id} ${k.name}: ${x.stufeIst == null ? '' : `bei der letzten Begutachtung „${sk[x.stufeIst]}“, `}heute „${sk[x.stufeSoll]}“. ${x.alltag ? x.alltag.trim() : '[Bitte beschreiben, was sich verändert hat und seit wann.]'}`;
    });
  }

  // Begründungs-Punkte aus einem Bescheid-Check (Grundsicherungsgeld, Wohngeld, Kinderzuschlag: gleiche Form)
  function punkteSGB2(res) {
    return res.gruende.map((p) => `${p.name} (${p.recht}): ${p.grund}`);
  }
  // Begründungs-Punkte aus dem Pflegegutachten: auswahl = [{id, stufeIst, stufeSoll, alltag}] (alltag = eigene Beschreibung, Pflicht)
  function punktePflege(auswahl, Pflege) {
    return auswahl.map((x) => {
      const k = Pflege.kriterium(x.id);
      const sk = Pflege.SKALA[k.s].stufen;
      return `${k.id} ${k.name}: ${x.stufeIst == null ? '' : `im Gutachten „${sk[x.stufeIst]}“, `}tatsächlich „${sk[x.stufeSoll]}“. ${x.alltag ? x.alltag.trim() : '[Bitte beschreiben, wie es im Alltag wirklich ist.]'}`;
    });
  }

  // Liste für die Beratung (Privatansicht ohne Profi-Lizenz): Stellen, an denen der Bescheid von der allgemeinen Rechnung abweicht,
  // ohne Bewertung und ohne Begründung, zum Ausdrucken oder Teilen. Deutsch, weil sie für die Beratungsstelle ist.
  // b = { art, bescheidDatum, heute, posten: [{ name, bescheid, erwartet, recht, eigen }], alle: [gleiche Form], grenzen, eur: (x) => Text }
  function beratungsliste(b) {
    const was = { pflege: 'Pflegegrad', wohngeld: 'Wohngeld', kiz: 'Kinderzuschlag', gsa: b.sgb12 === 'hlu' ? 'Hilfe zum Lebensunterhalt (Sozialamt)' : 'Grundsicherung im Alter und bei Erwerbsminderung', sgb2: 'Grundsicherungsgeld (Jobcenter)' }[b.art] || 'Bescheid';
    const wert = (x, p) => (x == null ? 'nicht eingetragen' : p && p.anzahl ? String(x) : b.eur(x));
    // eigen: Vergleich mit der eigenen Angabe (Miete, Heizung, Wohnkosten), nicht mit einer Rechnung (Prozesstest 13.12.2026)
    const zeile = (p, i) => `${i + 1}. ${p.name}: im Bescheid ${wert(p.bescheid, p)}, ${p.eigen ? 'meine Angabe ' + wert(p.erwartet, p) : 'allgemeine Rechnung ' + (p.mindestens === 'max' ? 'höchstens ' : p.mindestens ? 'mindestens ' : '') + (p.erwartetAlt != null ? wert(p.erwartet) + ' oder ' + wert(p.erwartetAlt) : wert(p.erwartet))}${p.recht ? ` (${p.recht})` : ''}`;
    const z = ['Für die Beratung: Vergleich meines Bescheids mit der allgemeinen Rechnung', '', `Bescheid: ${was}, vom ${de(b.bescheidDatum)}`, `Erstellt mit SoLo am ${de(b.heute)}`, ''];
    if ((b.posten || []).length) { z.push('An diesen Stellen weicht der Bescheid von der allgemeinen Rechnung ab:', ''); b.posten.forEach((p, i) => z.push(zeile(p, i))); }
    else z.push('SoLo hat keine Abweichung von der allgemeinen Rechnung gefunden.');
    if ((b.alle || []).length) { z.push('', 'Alle verglichenen Posten:', ''); b.alle.forEach((p, i) => z.push(zeile(p, i))); }
    if ((b.antworten || []).length) z.push('', 'Meine Antworten zur Miete:', '', ...b.antworten.map((x) => '- ' + x));
    if (b.grenzen) z.push('', b.grenzen);
    z.push('', 'Hinweis: SoLo rechnet mit allgemeinen Regeln und den eingetragenen Angaben. Das ist keine Rechtsberatung und keine Bewertung des Bescheids. Ob er richtig ist, klärt die Beratung.');
    return z.join('\n');
  }

  // Liste „Das sollte eine Beratung prüfen“ zum Pflegegutachten (ohne Profi-Lizenz, Entscheidung David 05.12.2026; seit 12.12.2026 in allen Fassungen):
  // Gutachten und eigene Angabe je Bewertung nebeneinander, dazu die eigene Beschreibung. Keine Punkte, kein Ziel-Pflegegrad, keine Aussage,
  // ob das Gutachten falsch ist. Deutsch, weil sie für die Beratungsstelle ist.
  // b = { app ('solo' oder 'pflege' = Standard, für „Erstellt mit …“), hoeher: bool, datum (Bescheid bzw. letzte Begutachtung), heute, pg (festgestellter Pflegegrad oder null), posten: [{ name, gutachten, eigen, alltag }] }
  function beratungslistePflege(b) {
    const z = ['Das sollte eine Beratung prüfen: ' + (b.hoeher ? 'Antrag auf Höherstufung des Pflegegrades' : 'Widerspruch gegen den Pflegebescheid'), ''];
    z.push(b.hoeher ? `Letzte Begutachtung: ${de(b.datum)}` : `Bescheid der Pflegekasse vom ${de(b.datum)}`);
    if (b.pg != null && b.pg !== '') z.push(`Festgestellt: Pflegegrad ${b.pg}`);
    z.push(`Erstellt mit ${b.app === 'solo' ? 'SoLo' : 'SoLo Pflege & Rente'} am ${de(b.heute)}`, '');
    if ((b.posten || []).length) {
      z.push(b.hoeher ? 'Hier hat sich nach meinen Angaben etwas verändert:' : 'Hier weicht meine Einschätzung vom Gutachten ab:', '');
      b.posten.forEach((p, i) => {
        z.push(`${i + 1}. ${p.name}: ${b.hoeher ? 'bei der letzten Begutachtung' : 'im Gutachten'} ${p.gutachten == null ? 'nicht eingetragen' : p.gutachten}, ${b.hoeher ? 'heute' : 'meine Einschätzung'} ${p.eigen}.`);
        z.push(`   Im Alltag: ${p.alltag || '[noch nicht beschrieben]'}`);
      });
    } else z.push('Noch keine Bewertung ausgewählt.');
    z.push('', 'Fragen an die Beratung:');
    if (b.hoeher) z.push('- Ist ein Antrag auf Höherstufung sinnvoll? Die Pflegekasse lässt neu begutachten und kann dabei auch niedriger einstufen.', '- Welche Unterlagen helfen (zum Beispiel Arztberichte, Pflegetagebuch)?');
    else z.push('- Soll der Widerspruch begründet werden, und womit?', '- Bis wann sollte die Begründung bei der Pflegekasse sein?', '- Welche Unterlagen helfen (zum Beispiel Arztberichte, Pflegetagebuch)?');
    z.push('', 'Hinweis: Diese Liste enthält nur meine eigenen Angaben. Sie ist keine Rechtsberatung und keine Bewertung des Gutachtens. Ob das Gutachten richtig ist, klärt die Beratung, zum Beispiel ein Pflegestützpunkt, ein Sozialverband oder die Verbraucherzentrale.');
    return z.join('\n');
  }

  return { text, hoeherstufung, punkteSGB2, punktePflege, punkteHoeher, beratungsliste, beratungslistePflege };
})();
if (typeof module !== 'undefined') module.exports = Widerspruch;
