// Erfundene Personen für das Liefer-Tor: wahre Antworten zu den Fragen, die SoLo stellt. Muster passt auf den Wortlaut am Bildschirm. Keine echten Namen, Konten oder Nummern (Test-IBAN, Test-Steuer-ID)
'use strict';
const ALLEIN = { id: 'allein', name: 'Alleinerziehende mit einem Kind', check: [
  [/Lebst du allein/, 'Allein (mit oder ohne Kinder)'], [/Wie viele Kinder unter 18/, { zahl: 1 }], [/jünger als 6 Jahre/, { zahl: 0 }], [/14 bis 17 Jahre alt/, { zahl: 0 }], [/Kind 12 Jahre oder älter/, 'Nein'], [/Trifft etwas davon zu/, { mehr: [] }], [/älteste erwachsene Person/, { tippe: '1990' }],
  [/deine Miete im Monat insgesamt/, { tippe: '720' }], [/davon sind Heizkosten/, { tippe: '80' }], [/Postleitzahl deines Wohnorts/, { tippe: '91054' }], [/In welchem Ort wohnst/, /^Erlangen/],
  [/Was ist das Einkommen im Monat/, 'Lohn oder Gehalt'], [/brutto/i, { tippe: '1900' }], [/auf dem Konto an/, { tippe: '1450' }], [/Unterhalt zahlt der andere Elternteil/, 'Nichts'], [/oft beim anderen Elternteil/, 'Nein'], [/Erspartes gibt es im Haushalt/, { tippe: '1500' }], [/Was bekommt ihr schon/, 'Nichts davon']] };
module.exports = { ALLEIN };
