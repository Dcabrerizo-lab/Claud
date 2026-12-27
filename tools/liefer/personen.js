// Erfundene Personen für das Liefer-Tor: wahre Antworten zu den Fragen, die SoLo stellt. Muster passt auf den Wortlaut am Bildschirm. Keine echten Namen, Konten oder Nummern (Test-IBAN, Test-Steuer-ID)
'use strict';
const ALLEIN = { id: 'allein', name: 'Alleinerziehende mit einem Kind', check: [
  [/Lebst du allein/, 'Allein (mit oder ohne Kinder)'], [/Wie viele Kinder unter 18/, { zahl: 1 }], [/jünger als 6 Jahre/, { zahl: 0 }], [/14 bis 17 Jahre alt/, { zahl: 0 }], [/Kind 12 Jahre oder älter/, 'Nein'], [/Trifft etwas davon zu/, { mehr: [] }], [/älteste erwachsene Person/, { tippe: '1990' }],
  [/deine Miete im Monat insgesamt/, { tippe: '720' }], [/davon sind Heizkosten/, { tippe: '80' }], [/Postleitzahl deines Wohnorts/, { tippe: '91054' }], [/In welchem Ort wohnst/, /^Erlangen/],
  [/Was ist das Einkommen im Monat/, 'Lohn oder Gehalt'], [/brutto/i, { tippe: '1900' }], [/auf dem Konto an/, { tippe: '1450' }], [/Unterhalt zahlt der andere Elternteil/, 'Nichts'], [/oft beim anderen Elternteil/, 'Nein'], [/Erspartes gibt es im Haushalt/, { tippe: '1500' }], [/Was bekommt ihr schon/, 'Nichts davon']],
  antrag: [
    [/^Wer lebt bei dir\?/, { felder: [['Vorname', 'Mira', { kopf: /^Du$/ }], ['Nachname', 'Beispiel', { kopf: /^Du$/ }], ['Geburtsdatum', '4.5.1990', { kopf: /^Du$/ }], ['Vorname', 'Leo', { kopf: /^Kind/ }], ['Nachname', 'Beispiel', { kopf: /^Kind/ }], ['Geburtsdatum', '14.03.2018', { kopf: /^Kind/ }]] }],
    [/^Straße$/, { tippe: 'Musterweg' }], [/^Hausnummer$/, { tippe: '4' }], [/^Postleitzahl$/, { tippe: '91054' }], [/^Ort$/, { tippe: 'Erlangen' }], [/dein Familienstand\?$/, /^ledig/], [/^Geburtsort$/, { tippe: 'Erlangen' }], [/^Staatsangehörigkeit$/, { tippe: 'deutsch' }], [/^Geburtsland$/, { tippe: 'Deutschland' }],
    [/gilt beim Kindergeld für Leo/, /^Ich möchte Kindergeld/], [/Was ist Leo für dich/, 'Leibliches Kind'], [/Wohnt Leo bei dir/, 'Ja'], [/^Was trifft zu\?/, 'Ich kenne die Person'], [/Lebt Leo immer bei dir/, 'Ja'], [/Was trifft auf Leo zu/, /^Ich möchte Kinderzuschlag/], [/Was trifft auf Leo gerade zu/, /^Nichts davon/],
    [/Was ist Leo für diese Person/, 'Leibliches Kind'], [/heißt die Person mit Vornamen/, { tippe: 'Tom' }], [/heißt die Person mit Nachnamen/, { tippe: 'Kraus' }], [/Wann ist die Person geboren/, { tippe: '01.02.1988' }],
    [/Woher kommt das warme Wasser/, /^Über die Heizung/], [/Nachweise zu deiner Mietwohnung/, { mehr: [/^Mietvertrag/] }], [/zusammen viel Vermögen/, /^Nein/], [/Welche dieser Ausgaben hattest du/, { mehr: [/^Fahrkarten/] }], [/Wo lebt der andere leibliche Elternteil/, /^Nicht hier/]
  ] };
module.exports = { ALLEIN };
