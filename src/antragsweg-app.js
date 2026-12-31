// Einbau des Antragswegs (src/antragsweg.js) in die App: Blatt über Antragsmappe oder „Meine Anträge“, Speicher je Vorgang, Vordrucke vom Amt.
// Auftrag David 25.12.2026. Wird erst beim ersten Öffnen geladen (src/antragsweg-lader.js); nur in SoLo Start.
//  - Speicher: lotse.akte und lotse.akte-privat (src/vorgaenge.js DATEN: verschlüsselt, kopiert und gelöscht mit dem Vorgang). lotse.akte geht nur
//    mit eigenem Haken und nur als Auszug mit (src/akte-auszug.js), lotse.akte-privat nie. Geschrieben wird sofort und nur, solange derselbe Vorgang geöffnet ist wie beim Öffnen des Blatts.
//  - Vordrucke liefert SoLo nicht mit: Die Person lädt sie von der Amtsseite und wählt sie hier aus. Sie bleiben nur im Arbeitsspeicher, nur leere
//    Vordrucke in einer bekannten Fassung (PdfAusfuellen.erkennen) werden angenommen, beim Vorgangswechsel werden sie verworfen.
// ctx (src/app.js): { t, lang, vorgang(), laden(key, cb), schreiben(key, text|null) → false wenn nicht gespeichert, defekt(key, text), check() → { state, person } | null,
//   beleg: { foto(art) → Promise<Text> | null, datei(file, merk) → Promise<Text> | null, nurPdf } (Papier lesen: src/belege-seite.js), unterlage: { kann(sache), ab(sache) } (Unterlagenliste der Antragsmappe), lib() → Promise<pdf-lib>, schrift() → Promise<{ schrift, fontkit }>, ausgeben(bytes, name) → Promise }
/* global AntragFertig, Akte, Antragsweg, PdfAusfuellen, Formulare, Navigation, Plz, Antragsfragen, AntragKonto, BelegeSeite, FragenVerzeichnis, Schriftzug, WohngeldAntrag, WbsFelder, AntragSprache, AntragLeseblatt */
/* global AkteAnlagen, FragenWeiterbewilligung, FragenAnlagen, FragenKindergeld, FragenKinderzuschlag, FragenKizKurz, FragenElterngeld, FragenWohngeld, FragenWbs, FragenRundfunk, FragenSozialhilfe, FragenUnterhaltsvorschuss, FragenBildung, FragenBafoeg, FragenAusweis, FragenPflegegrad, FragenArbeitslosengeld, FragenAsylbewerberleistungen, FragenLandespflegegeld, FragenBeratungshilfe, FragenProzesskostenhilfe, FragenJcmeldung */
/* global AkteCheck, AkteCheckApp, FormulareEinstieg, FormulareSeite, FragenBekannt, FragenHauptantrag, PersonenStand */
/* exported AntragswegApp */
var AntragswegApp = (function () {
  'use strict';
  var AMT = /*AMTSSEITEN*/{}; // Vordruck → amtliches PDF (scripts/build.js aus src/ausfuellhilfe-daten.js QUELLEN)
  // Je Antrag ein Eintrag. Weiterer Antrag (z. B. Kindergeld): Eintrag hier, id in KANN (src/antragsweg-lader.js), Quelldateien in scripts/build.js (antragswegCode).
  //  modul()    Seiten des Antrags: { oeffnen(box, k), zurueck(), zuruecksetzen(), seite(), gehe(seite) } wie src/antragsweg.js; die Akte ist für alle dieselbe
  //  stelle     Wortlaut auf der Seite „Formulare vom Amt holen“
  //  vordrucke  { KÜRZEL: [Name, wozu] }, Amtsseite aus AMT
  //  werkzeug() Promise mit dem PDF-Werkzeug (Jobcenter: pdf-lib; Formulare der Familienkasse brauchen später pdf.js mit XFA)
  //  pruefen(L, bytes) → Promise { vordruck } oder { grund: 'fremd' | 'voll' } oder { grund: 'neu', fuer: Kürzel } (vom Amt geändert; nie „vordruck“, sonst gälte die Datei als brauchbar);  fuellen(L, bytes, fassung, eintraege, opt) → Promise<Bytes>
  var ANTRAEGE = {
    ggeld: {
      modul: function () { return Antragsweg; }, stelle: 'der Arbeitsagentur',
      vordrucke: { HA: ['Hauptantrag', 'der Antrag selbst'], WEP: ['Anlage WEP', 'für Personen ab 15 Jahren'], KI: ['Anlage KI', 'für Kinder unter 15 Jahren'], KDU: ['Anlage KDU', 'Miete und Heizung'], EK: ['Anlage EK', 'Einkommen'], VM: ['Anlage VM', 'Vermögen'] },
      werkzeug: function () { return ctx.lib(); },
      pruefen: function (L, b) {
        return PdfAusfuellen.lesen(L, b).then(function (r) {
          var fa = r.felder && PdfAusfuellen.erkennen(r.felder); if (!fa || fa.antrag !== 'ggeld') { var g = fa || !r.felder ? '' : aehnlich(r.felder, PdfAusfuellen.FASSUNGEN.filter(function (y) { return y.antrag === 'ggeld' && !!AMT[y.vordruck]; }), function (y) { return y.vordruck; }); return g ? { grund: 'neu', fuer: g } : { grund: 'fremd' }; }
          return r.felder.some(function (x) { return x.voll; }) ? { grund: 'voll' } : { vordruck: fa.vordruck };
        });
      },
      fuellen: function (L, b, fassung, eintraege, opt) { return PdfAusfuellen.fuellen(L, b, fassung, eintraege, opt); }
    }
  };
  // ---------- Anträge mit dem Fragen-Bildschirm (src/antragsfragen.js, Tabellen in src/fragen/) ----------
  // Amtliche Dateien: am 25.12.2026 geladen und am Fingerabdruck erkannt (Ausnahmen: Saarland Wohngeld und Rheinland-Pfalz WBS, dort lehnte der Server den zweiten Abruf ab).
  // Kürzel → [{ land: [...], kreis: [Schlüssel des Kreises], nurFuer: Stelle, der die Datei gehört, vielleicht: gilt möglicherweise nicht überall, url }]. Ohne land/kreis: bundesweit.
  // Passt kein Eintrag, gibt es keinen Vordruck, sondern das Blatt zum Abschreiben. Herkunft je Datei: docs/VORDRUCKE-LAENDER.md
  var BA = 'https://www.arbeitsagentur.de/datei/', BAF = 'https://www.xn--bafg-7qa.de/bafoeg/shareddocs/downloads/formblaetter/v2025/formblatt_', BE = 'https://www.berlin.de/sen/stadt/_assets/service/formular-center/bereich-wohnen/', MZ = 'Antrag auf Wohngeld (Mietzuschuss)', LZ = 'Antrag auf Wohngeld (Lastenzuschuss)';
  var DATEIEN = {
    KG1: [['Antrag auf Kindergeld (KG 1)', 'der Antrag selbst'], { url: BA + 'kg1-antrag-kindergeld_ba036550.pdf' }], KG1ANK: [['Anlage Kind (KG 1 AnK)', 'für jedes Kind'], { url: BA + 'kg1-anlagekind_ba033765.pdf' }],
    KG12A: [['Erklärung für ein Pflegekind (KG 12a)', 'für jedes Pflegekind'], { url: BA + 'erklaerung-pflegekind-kg12a_ba056445.pdf' }], KG1ANEU: [['Anlage EU (KG 1-AnEU)', 'für Bürgerinnen und Bürger anderer EU-Staaten'], { url: BA + 'anlage-eu-zum-hauptantrag-kindergeld-kg1-aneu-_ba031900.pdf' }],
    KIZ1: [['Antrag auf Kinderzuschlag (KiZ 1)', 'der Antrag selbst'], { url: BA + 'kiz1-antrag_ba036540.pdf' }], KIZ1ANA: [['Anlage Antragsteller (KiZ 1-AnA)', 'Wohnung und Einkommen'], { url: BA + 'kiz1-ana_ba034980.pdf', ab: '2027-01' }], KIZ1ANK: [['Anlage Kind (KiZ 1-AnK)', 'für jedes Kind'], { url: BA + 'kiz1-ank_ba035005.pdf' }],
    KIZ1K: [['Kurzantrag auf Kinderzuschlag (KiZ 1-K)', 'der Antrag selbst'], { url: BA + 'kiz1-k_ba034985.pdf', ab: '2027-01' }], KIZ5C: [['Anlage zu Unterhalt (KiZ 5c)', 'wenn kein oder wenig Unterhalt kommt'], { url: BA + 'erklaerung-kiz5c_ba036530.pdf' }], KIZ6: [['Anlage zum Vermögen (KiZ 6)', 'bei viel Vermögen'], { url: BA + 'erklaerung-kiz6_ba034560.pdf' }],
    'EG-BUND': [['Antrag auf Elterngeld', 'Bundeseinheitlicher Vordruck, Datei vom Landkreis Zwickau'], { url: 'https://www.landkreis-zwickau.de/uploads/formulare/BundeseinheitlicherElterngeldantragab01042025_851.pdf', ohne: ['SN'], vielleicht: true }, { land: ['SN'], url: 'https://www.landkreis-zwickau.de/uploads/formulare/BundeseinheitlicherElterngeldantragab01042025_851.pdf' }],
    BAF1: [['Formblatt 1', 'der BAföG-Antrag selbst'], { url: BAF + '1.pdf?__blob=publicationFile' }], BAF3: [['Formblatt 3', 'Einkommen der Eltern oder des Ehepartners'], { url: BAF + '3.pdf?__blob=publicationFile' }], BAF4: [['Formblatt 4', 'eigene Kinder'], { url: BAF + '4.pdf?__blob=publicationFile' }],
    'WG-BW': [[MZ, 'Baden-Württemberg'], { url: 'https://sbwmedia.landbw.de/documents/wm/wohngeld/Mietzuschuss%20nach%20dem%20Wohngeldgesetz%20BUND%20bf%20v2.3.pdf' }], 'WG-BB': [[MZ, 'Brandenburg'], { url: 'https://mil.brandenburg.de/sixcms/media.php/9/Mietzuschuss_nach_WoGG_BUND.pdf' }],
    // seite statt url: Die Adresse der Datei ließ sich hier nicht prüfen (Sperre oder keine Verbindung, 25.12.2026). Die Person lädt die Datei auf der Seite des Amts und wählt sie aus; der Prüfwert entscheidet
    // HB: gleiche Datei wie Baden-Württemberg (docs/VORDRUCKE-LAENDER.md), bau.bremen.de lehnt den Abruf ab. NW: Datei der Landesseite (von David, 29.12.2026) bytegleich mit Baden-Württemberg, deshalb ohne „vielleicht“
    'WG-NW': [[MZ, 'Bundesweites Muster, Datei von Baden-Württemberg'], { url: 'https://sbwmedia.landbw.de/documents/wm/wohngeld/Mietzuschuss%20nach%20dem%20Wohngeldgesetz%20BUND%20bf%20v2.3.pdf' }], 'WG-HB': [[MZ, 'Bundesweites Muster, Datei von Baden-Württemberg'], { vielleicht: true, url: 'https://sbwmedia.landbw.de/documents/wm/wohngeld/Mietzuschuss%20nach%20dem%20Wohngeldgesetz%20BUND%20bf%20v2.3.pdf' }],
    'WG-HH': [[MZ, 'Hamburg'], { seite: 'https://www.hamburg.de/politik-und-verwaltung/behoerden/behoerde-fuer-stadtentwicklung-und-wohnen/themen/wohnen/wohnfoerderung/wohngeld/wohngeld-neu-189982' }],
    'WG-SL': [[MZ, 'Saarland'], { url: 'https://www.saarland.de/SharedDocs/Downloads/DE/mibs/tp_bauen_und_wohnen/wohngeld/Antrag_Mietzuschuss.pdf?__blob=publicationFile&v=9' }], 'WG-BE': [[MZ, 'Berlin'], { url: BE + 'bauwohnwog1-1.pdf' }], 'WG-SN': [[MZ, 'Bundesweites Muster, Datei von der Stadt Dresden'], { vielleicht: true, url: 'https://www.dresden.de/media/pdf/sozialamt/formulare/Wohngeldantrag_Mietzuschuss.pdf' }],
    'WG-RP': [[MZ, 'Rheinland-Pfalz'], { url: 'https://mkbwk.rlp.de/fileadmin/07/Bilder/Themen/Bauen_und_Wohnen/Wohngeld/Antrag_auf_Mietzuschuss.pdf' }], 'WG-MV': [[MZ, 'Mecklenburg-Vorpommern'], { url: 'https://land-mv.de/sites/default/files/documents/Antrag%2520auf%2520Mietzuschuss.pdf' }],
    'WG-HE': [[MZ, 'Bundesweites Muster, Datei vom Kreis Groß-Gerau'], { vielleicht: true, url: 'https://www.kreisgg.de/fileadmin/Soziale_Sicherung_Chancengleichheit/Wohngeldstelle/Formulare/MZAntrag2023Hessen.pdf' }], 'WG-NI': [[MZ, 'Niedersachsen'], { url: 'https://www.bus.formularservice.niedersachsen.de/cpa/cfs/eject/pdf?MANDANTID=4&FORMID=3692&INFODIENSTE_OE_ID=347453745' }],
    'WG-TH': [[MZ, 'Thüringen'], { url: 'https://thformular.thueringen.de/thueform/cfs/eject/pdf/4366.pdf?MANDANTID=18&FORMUID=WOHNG-113-DE-FL' }], 'WG-BY': [[MZ, 'Bayern'], { url: 'https://www.stmb.bayern.de/assets/stmi/wohnen/wohngeld/35_mz_antrag_bildschirm.pdf' }], 'WG-ST': [[MZ, 'Sachsen-Anhalt'], { url: 'https://mid.sachsen-anhalt.de/api/media/251001.pdf?collection=document' }],
    // Lastenzuschuss (eigenes Haus, eigene Wohnung): geladen und am Fingerabdruck erkannt am 25.12.2026; Bremen, Hamburg, NRW: gleiche Felder wie eine Datei von David (Text nicht verglichen, daher HB und NW mit „vielleicht“); HB und NW holen die Datei von Baden-Württemberg, HH nennt die Seite des Amts. Andere Länder: Blatt zum Abschreiben
    'WGL-BW': [[LZ, 'Baden-Württemberg'], { url: 'https://sbwmedia.landbw.de/documents/wm/wohngeld/Lastenzuschuss%20nach%20dem%20Wohngeldgesetz%20BUND%20bf%20v2.3.pdf' }], 'WGL-BB': [[LZ, 'Brandenburg'], { url: 'https://mil.brandenburg.de/sixcms/media.php/9/Lastenzuschuss_nach_WoGG_BUND.pdf' }], 'WGL-HB': [[LZ, 'Bundesweites Muster, Datei von Baden-Württemberg'], { vielleicht: true, url: 'https://sbwmedia.landbw.de/documents/wm/wohngeld/Lastenzuschuss%20nach%20dem%20Wohngeldgesetz%20BUND%20bf%20v2.3.pdf' }], 'WGL-NW': [[LZ, 'Bundesweites Muster, Datei von Baden-Württemberg'], { vielleicht: true, url: 'https://sbwmedia.landbw.de/documents/wm/wohngeld/Lastenzuschuss%20nach%20dem%20Wohngeldgesetz%20BUND%20bf%20v2.3.pdf' }], 'WGL-HH': [[LZ, 'Hamburg'], { seite: 'https://www.hamburg.de/politik-und-verwaltung/behoerden/behoerde-fuer-stadtentwicklung-und-wohnen/themen/wohnen/wohnfoerderung/wohngeld/wohngeld-neu-189982' }],
    'WGL-BE': [[LZ, 'Berlin'], { url: BE + 'bauwohnwog1-2.pdf' }], 'WGL-SN': [[LZ, 'Bundesweites Muster, Datei von der Stadt Dresden'], { vielleicht: true, url: 'https://www.dresden.de/media/pdf/sozialamt/formulare/Wohngeldantrag_Lastenzuschuss.pdf' }],
    'WGL-RP': [[LZ, 'Rheinland-Pfalz'], { url: 'https://mkbwk.rlp.de/fileadmin/07/Bilder/Themen/Bauen_und_Wohnen/Wohngeld/Antrag_auf_Lastenzuschuss.pdf' }], 'WGL-MV': [[LZ, 'Mecklenburg-Vorpommern'], { url: 'https://land-mv.de/sites/default/files/documents/Antrag%2520auf%2520Lastenzuschuss.pdf' }],
    'WBS-BE': [['Antrag auf einen Wohnberechtigungsschein', 'Berlin'], { url: BE + 'bauwohn502.pdf' }], 'WBS-BE_EK': [['Einkommenserklärung', 'für jede Person'], { url: BE + 'bauwohn-504---einkommenserklaerung.pdf' }],
    'WBS-BY': [['Antrag auf Wohnberechtigung (WBS I)', 'Bayern'], { url: 'https://stmb.bayern.de/assets/stmi/wohnen/wohnberechtigungundrecht/formblatt_wbs_i_ausf%C3%BCllbar.pdf' }], 'WBS-BY_3A': [['Einkommenserklärung (Stabau III a)', 'für dich'], { url: 'https://mobilitaet.bayern.de/assets/stmi/wohnen/foerderung/antrag_stabau_iiia.pdf' }], 'WBS-BY_3B': [['Einkommenserklärung (Stabau III b)', 'für weitere Personen'], { url: 'https://mobilitaet.bayern.de/assets/stmi/wohnen/wohnberechtigungundrecht/antrag_stabau_iiib_mai_2018.pdf' }],
    'WBS-BB': [['Antrag auf einen Wohnberechtigungsschein', 'Brandenburg'], { url: 'https://bravors.brandenburg.de/sixcms/media.php/66/Antrag%20WBS.pdf' }], 'WBS-BW': [['Antrag auf einen Wohnberechtigungsschein', 'Baden-Württemberg, Datei der Gemeinde Karlsbad'], { vielleicht: true, url: 'https://www.karlsbad.de/resources/ecics_3302.pdf' }],
    'WBS-RP': [['Antrag auf einen Wohnberechtigungsschein', 'Datei der Verbandsgemeinde Herrstein-Rhaunen'], { kreis: ['07134'], url: 'https://www.vg-hr.de/bilder-dokumente/dokumente-pdf-s-formulare/formulare-allgemein/9-vordruck-antrag-wohnberechtigungsschein-17-lwofg.pdf' }],
    UVG: [['Antrag auf Unterhaltsvorschuss', 'für jedes Kind'], { land: ['NI'], vielleicht: true, url: 'https://www.ms.niedersachsen.de/download/208763/Antragsvordruck_Unterhaltsvorschuss.pdf' }, { kreis: ['08117'], nurFuer: 'Landkreis Göppingen', url: 'https://www.landkreis-goeppingen.de/site/LRA-GP-Internet-2024/get/params_E-1363055254/22289546/Antrag_Unterhaltsvorschuss_UA_aktual_07-2026.pdf' },
      { kreis: ['08116'], nurFuer: 'Landkreis Esslingen', url: 'https://www.landkreis-esslingen.de/site/LRA-ES-Internet-2019/get/params_E1505832370/17137560/UVG%20Antrag%20%2809.2026%29.pdf' }, { kreis: ['09163'], nurFuer: 'Stadt Rosenheim', url: 'https://www.rosenheim.de/fileadmin/Buergerservice/Kinder-und-Jugendliche/Unterhaltsvorschuss/UVG_Antrag_2026.pdf' }],
    BUT: [['Antrag auf Bildung und Teilhabe', 'Landkreis Heilbronn'], { kreis: ['08125'], url: 'https://www.landkreis-heilbronn.de/antrag-auf-leistungen-fuer-bildung-und-teilhabe-barrierefrei-pdf.128481.htm' }],
    'SGB12-H': [['Antrag auf Leistungen nach SGB XII', 'Region Hannover'], { url: 'https://www.hannover.de/Leichte-Sprache/content/download/753293/file/Antrag-auf-Leistungen-nach-SGB-XII_Stand-2026-10.pdf' }], 'SGB12-SR': [['Antrag auf Leistungen nach dem SGB XII', 'Landkreis Straubing-Bogen'], { url: 'https://www.landkreis-straubing-bogen.de/media/8579/erstantrag.pdf' }],
    'SB-BY': [['Antrag auf Feststellung einer Behinderung', 'Bayern'], { url: 'https://www.zbfs.bayern.de/imperia/md/content/stmas/zbfs_2022/fb_iii/schwbg-antrag_2026_barrierefrei.pdf' }], 'SB-BE': [['Antrag auf Feststellung einer Behinderung', 'Berlin'], { url: 'https://www.berlin.de/lageso/_assets/behinderung/schwerbehinderung-versorgungsamt/publikationen/antrag-auf-feststellung-einer-behinderung.pdf' }],
    'SB-BB': [['Antrag nach § 152 SGB IX', 'Brandenburg'], { url: 'https://lasv.brandenburg.de/sixcms/media.php/9/11_09%20Antrag_SchwbR_barrierefrei.pdf' }], 'SB-HE': [['Antrag auf Feststellung einer Behinderung', 'Hessen'], { url: 'https://rp-giessen.hessen.de/sites/rp-giessen.hessen.de/files/2026-03/erst_neufeststellungsantrag-sgb-ix-und-anhang_2026_formular_bf.pdf' }], 'SB-NI': [['Antrag nach dem SGB IX', 'Niedersachsen'], { url: 'https://soziales.niedersachsen.de/download/227485' }],
    LPG: [['Antrag auf Landespflegegeld', 'Bayern'], { url: 'https://www.lfp.bayern.de/wp-content/uploads/2024/01/Antrag_Landespflegegeld.pdf' }] // geladen 27.12.2026; dieselbe Datei verlinkt lfp.bayern.de über bestellen.bayern.de. Ohne land: Ob jemand in Bayern gemeldet ist, fragt die Tabelle, eine Anschrift anderswo ist ein Widerspruch
  };
  // Veränderungsmitteilung: geladen 27.12.2026. Ohne kreis: Welches Jobcenter zahlt, wählt die Person selbst, nach einem Umzug wäre der Wohnort falsch
  DATEIEN['VAEM-K'] = [['Veränderungsmitteilung', 'Jobcenter Köln'], { url: 'https://www.jobcenterkoeln.de/wp-content/uploads/2026/06/veraenderungsmitteilung-sgb2.pdf' }]; DATEIEN['VAEM-S'] = [['Veränderungsmitteilung', 'Jobcenter Stuttgart'], { url: 'https://www.stuttgart.de/medien/ibs/antrag_vaem.pdf' }];
  // SCHALTER Beratungshilfe und Prozess- oder Verfahrenskostenhilfe (src/recht-antrag.js): Die Anwaltsprüfung steht aus (Stand 27.12.2026). false = beide Vordrucke, ihre Einträge in der Auswahl und ihre Adressen sind weg.
  // Test für beide Stellungen: test/test-gericht-schalter.js. Beratungshilfe: Datei nur für Bayern, überall sonst Blatt und Amtsgericht (docs/VORDRUCKE-LAENDER.md)
  var GERICHT = false;
  if (GERICHT) {
    DATEIEN['BH-BY'] = [['Antrag auf Bewilligung von Beratungshilfe', 'Bayern'], { land: ['BY'], url: 'https://www.justiz.bayern.de/media/pdf/lebenslagen/bayernportal/antrag_auf_bewilligung_von_beratungshilfe.pdf' }]; // geladen 27.12.2026
    DATEIEN.PKH = [['Erklärung über die persönlichen und wirtschaftlichen Verhältnisse', 'für Prozess- oder Verfahrenskostenhilfe'], { url: 'https://service.justiz.de/Erklaerung_Prozesskostenhilfe.pdf' }]; // geladen 27.12.2026, bundesweit (§ 1 PKHFV)
  }
  // Wo wohnt die Person? Postleitzahl aus dem Ordner, sonst aus dem Check. Mehrere Kreise oder Länder zu einer Postleitzahl: offen lassen statt raten
  function wo(akte) {
    var ch = ctx.check(), st = (ch && ch.state) || {}, p = akte && Akte.plz(((akte.personen || [])[0] || {}).plz), aus = { land: '', kreise: [] }, r = null;
    if (!p && /^\d{5}$/.test(String(st.plz || ''))) p = String(st.plz); try { r = p && typeof Plz !== 'undefined' && Plz.available() ? Plz.lookup(p) : null; } catch (e) { r = null; }
    if (r) { aus.land = r.states && r.states.length === 1 ? r.states[0] : ''; aus.kreise = r.candidates.map(function (x) { return x.ags; }).filter(function (x, i, l) { return x && l.indexOf(x) === i; }); }
    if (!aus.land && st.bundesland && (!r || (r.states || []).indexOf(st.bundesland) >= 0)) aus.land = st.bundesland;
    return aus;
  }
  // Datei zu einem Kürzel am Wohnort, sonst null
  function datei(v, o) { return (DATEIEN[v] || []).slice(1).filter(function (x) { return (!x.land || x.land.indexOf(o.land) >= 0) && (!x.ohne || x.ohne.indexOf(o.land) < 0) && (!x.kreis || x.kreis.some(function (k) { return o.kreise.indexOf(k) >= 0; })); })[0] || null; }
  // Fassung (art) aus einer gewählten Datei → Kürzel des Fragen-Bildschirms
  function kuerzel(id, fa, land) { return id === 'wohngeld' ? fa.art === 'LAST' ? (offeneAkte && WohngeldAntrag.wohnArt(offeneAkte) === 'eigentum' ? 'WGL-' + land : '') : offeneAkte && WohngeldAntrag.wohnArt(offeneAkte) === 'eigentum' ? '' : ((fa.art || 'BUND') === ({ BY: 'BY', ST: 'ST' }[land] || 'BUND') ? 'WG-' + land : '') : id === 'wbs' ? 'WBS-' + fa.art : id === 'gsa' ? 'SGB12-' + fa.art : fa.art === 'BUT-HN' ? 'BUT' : fa.art; }
  // id: Leistung im Check; tabelle: Fragen-Tabelle; stelle: Wortlaut auf „Formulare vom Amt holen“; fassungen: bekannte Vordrucke (Standard: Rechenteil)
  function mitFragen(id, tabelle, stelle, fassungen) {
    var T = null, akteNun = function () { return offeneAkte; }, liste = function () { var M = tabelle().modul(); return fassungen ? fassungen() : M.FASSUNGEN || []; };
    var tab = function () { // Tabelle mit den Vordrucken, die es am Wohnort wirklich gibt
      if (T) return T; var t = tabelle(), N = FragenVerzeichnis.fuer(t), weg = Object.assign({}, N, { formulare: function (e) { var o = wo(e.a); return N.formulare(e).map(function (x) {
        if (!x.vordruck) return x; var d = datei(x.vordruck, o); if (!d) return Object.assign({}, x, { vordruck: '', name: '', nurFuer: '' }); return Object.assign({}, x, /(^|, )Datei (von|vom|der|des) /.test(DATEIEN[x.vordruck][0][1]) ? { herkunft: DATEIEN[x.vordruck][0][1] } : null, d.nurFuer ? { nurFuer: d.nurFuer } : null, d.vielleicht ? { vielleicht: true } : null); }); } });
      T = Object.assign({}, t, { weg: weg }); return T; };
    return {
      fragen: true, modul: function () { return Antragsfragen; }, tabelle: tab, stelle: stelle, fassungen: liste,
      vordruck: function (v) { return (DATEIEN[v] || [['Formular', '']])[0]; }, amt: function (v) { var d = datei(v, wo(akteNun())) || {}; return d.url || d.seite || ''; }, nurSeite: function (v) { return !(datei(v, wo(akteNun())) || {}).url; },
      werkzeug: function () { return Promise.all([ctx.pdfjs(), ctx.lib()]).then(function (r) { return { P: r[0], L: r[1] }; }); },
      // Bekannte Fassung? Dann einmal leer füllen: Der Rechenteil lehnt schon benutzte Dateien selbst ab
      pruefen: function (w, b) {
        return WohngeldAntrag.lesen(w.P, b, liste()).then(function (r) {
          try { r.doc.destroy(); } catch (e) { /* schon zu */ } // gebraucht werden nur noch Fassung und Feldnamen
          var fa = r.fassung, land = wo(akteNun()).land, v = fa ? kuerzel(id, fa, land) : ''; if (!v) { v = fa ? '' : aehnlich(r.felder, liste(), function (y) { return kuerzel(id, y, land); }); return v ? { grund: 'neu', fuer: v } : { grund: 'fremd' }; } var leer = []; leer.art = fa.art || 'BUND';
          return tab().weg.fuellen(w, b, leer, { vordruck: v, f: {} }).then(function () { return { vordruck: v }; }, function (e) { if (e && e.code === 'nichtLeer') return { grund: 'voll' }; throw e; });
        });
      }
    };
  }
  // Vom Amt geänderte Datei: Sie passt zu keiner bekannten Fassung, hat aber mindestens die Hälfte der Felder einer davon. → Kürzel oder ''. Nur für die Meldung, eingetragen wird nichts
  function aehnlich(felder, fassungen, kurz) {
    var da = {}, best = ['', 0]; (felder || []).forEach(function (f) { da[f.name] = true; }); fassungen.forEach(function (fa) {
      var l = {}; (fa.sicher ? fa.sicher.concat(fa.akte || []) : Object.keys(fa.felder || {}).map(function (k) { var f = fa.felder[k]; return typeof f === 'string' ? f : Array.isArray(f) ? f[0] : ((f || {}).felder || [])[0]; })).forEach(function (n) { if (typeof n === 'string') l[n] = true; });
      var n = Object.keys(l), teil = n.length > 4 ? n.filter(function (x) { return da[x]; }).length / n.length : 0, k = teil >= 0.5 && teil > best[1] ? kurz(fa) : ''; if (k) best = [k, teil]; }); return best[0];
  }
  var offeneAkte = null; // Akte des geöffneten Blatts (dasselbe Objekt, an dem der Fragen-Bildschirm arbeitet)
  var FK = 'der Familienkasse', JA = 'des Jugendamts';
  ANTRAEGE.kindergeld = mitFragen('kindergeld', function () { return FragenKindergeld; }, FK); ANTRAEGE.kiz = mitFragen('kiz', function () { return FragenKinderzuschlag; }, FK); ANTRAEGE.kizkurz = mitFragen('kizkurz', function () { return FragenKizKurz; }, FK);
  ANTRAEGE.elterngeld = mitFragen('elterngeld', function () { return FragenElterngeld; }, 'der Elterngeldstelle'); ANTRAEGE.wohngeld = mitFragen('wohngeld', function () { return FragenWohngeld; }, 'der Wohngeldstelle', function () { return null; });
  ANTRAEGE.wbs = mitFragen('wbs', function () { return FragenWbs; }, 'der Behörde', function () { return WbsFelder.FASSUNGEN; }); ANTRAEGE.rundfunk = mitFragen('rundfunk', function () { return FragenRundfunk; }, 'des Beitragsservice');
  ANTRAEGE.gsa = mitFragen('gsa', function () { return FragenSozialhilfe; }, 'des Sozialamts'); ANTRAEGE.uvg = mitFragen('uvg', function () { return FragenUnterhaltsvorschuss; }, JA); ANTRAEGE.but = mitFragen('but', function () { return FragenBildung; }, 'der Behörde');
  ANTRAEGE.bafoeg = mitFragen('bafoeg', function () { return FragenBafoeg; }, 'des BAföG-Amts'); ANTRAEGE.ausweis = mitFragen('ausweis', function () { return FragenAusweis; }, 'des Versorgungsamts'); ANTRAEGE.pflege = mitFragen('pflege', function () { return FragenPflegegrad; }, 'der Pflegekasse');
  ANTRAEGE.alg1 = mitFragen('alg1', function () { return FragenArbeitslosengeld; }, 'der Agentur für Arbeit'); ANTRAEGE.asylblg = mitFragen('asylblg', function () { return FragenAsylbewerberleistungen; }, 'des Amts'); // beide ohne Vordruck: Blatt
  ANTRAEGE.lpg = mitFragen('lpg', function () { return FragenLandespflegegeld; }, 'des Landesamts für Pflege');
  // Anträge, die es nur in einem Land gibt: Wohnt die Person sicher woanders, stehen sie nicht in der Auswahl
  var NUR_LAND = { lpg: 'BY' };
  function hierMoeglich(id, akte) { var l = NUR_LAND[id]; if (!l) return true; var w = wo(akte).land; return !w || w === l; }
  // ---------- Jobcenter: Weiterbewilligung und weitere Anlagen ----------
  // Keine eigene Leistung im Check: nicht in alle(), nur in der Auswahl der Anträge und am Ende des Hauptantrags. Gefüllt wird mit src/akte-anlagen.js und pdf-lib (wie der Hauptantrag)
  var ZUSATZ = { wba: ['Grundsicherungsgeld: Weiterbewilligung', 'Dein Bescheid läuft bald ab'], anlagen: ['Grundsicherungsgeld: Weitere Anlagen', 'Zum Beispiel zu Unterhalt oder Verwandten im Haushalt'], kizkurz: ['Kinderzuschlag: Kurzantrag', 'Nur, wenn schon Kinderzuschlag läuft und alles gleich geblieben ist'] };
  function jobcenter(id, tabelle, nur) {
    [['WBA', 'Weiterbewilligungsantrag', 'der Antrag selbst'], ['VM', 'Anlage VM', 'Vermögen'], ['UH3', 'Anlage UH3', 'Elternteil außerhalb des Haushalts'], ['UH1', 'Anlage UH1', 'Unterhalt nach der Trennung'], ['VE', 'Anlage VE', 'zusammen wohnen'], ['HG', 'Anlage HG', 'Verwandte im Haushalt'], ['SV', 'Anlage SV', 'Krankenversicherung'], ['UH2', 'Anlage UH2', 'Unterhalt in der Schwangerschaft'], ['BB', 'Anlage BB', 'besonderer Bedarf']].forEach(function (x) { if (!DATEIEN[x[0]] && AMT[x[0]]) DATEIEN[x[0]] = [[x[1], x[2]], { url: AMT[x[0]] }]; });
    return Object.assign(mitFragen(id, tabelle, 'des Jobcenters'), {
      werkzeug: function () { return ctx.lib(); },
      pruefen: function (L, b) { return PdfAusfuellen.lesen(L, b).then(function (r) { var fa = r.felder && PdfAusfuellen.erkennen(r.felder); if (!fa || fa.antrag !== 'ggeld' || nur.indexOf(fa.vordruck) < 0) { var g = fa || !r.felder ? '' : aehnlich(r.felder, PdfAusfuellen.FASSUNGEN.filter(function (y) { return y.antrag === 'ggeld' && nur.indexOf(y.vordruck) >= 0; }), function (y) { return y.vordruck; }); return g ? { grund: 'neu', fuer: g } : { grund: 'fremd' }; } return r.felder.some(function (x) { return x.voll; }) ? { grund: 'voll' } : { vordruck: fa.vordruck }; }); }
    });
  }
  ANTRAEGE.wba = jobcenter('wba', function () { return FragenWeiterbewilligung; }, ['WBA', 'VM']); ANTRAEGE.anlagen = jobcenter('anlagen', function () { return FragenAnlagen; }, ['UH3', 'UH1', 'VE', 'HG', 'SV', 'UH2', 'BB']);
  ANTRAEGE.vaem = mitFragen('vaem', function () { return FragenJcmeldung; }, 'des Jobcenters'); ZUSATZ.vaem = ['Grundsicherungsgeld: Änderung mitteilen', 'Zum Beispiel Umzug, neue Arbeit oder neues Konto'];
  // Zwei Vordrucke für das Gericht, eigene Einträge in der Auswahl, keine Leistung im Check. Nur, wofür sie sind; nie, ob das Gericht Hilfe bewilligt
  if (GERICHT) {
    ANTRAEGE.beratungshilfe = mitFragen('beratungshilfe', function () { return FragenBeratungshilfe; }, 'der Justiz'); ANTRAEGE.pkh = mitFragen('pkh', function () { return FragenProzesskostenhilfe; }, 'der Justiz');
    ZUSATZ.beratungshilfe = ['Beratungshilfe (Amtsgericht)', 'Antrag, wenn du anwaltlichen Rat brauchst und wenig Geld hast']; ZUSATZ.pkh = ['Prozess- oder Verfahrenskostenhilfe', 'Erklärung über dein Geld für ein Verfahren bei Gericht'];
  }
  function zusatz(id) { return Object.prototype.hasOwnProperty.call(ZUSATZ, id); }
  // Braucht dieser Haushalt eine Anlage, die SoLo füllen kann?
  function anlagenDa(a) { try { return !!a && AkteAnlagen.formulare(a, heute()).some(function (f) { return /^(UH3|UH1|VE|HG|SV|UH2|BB)$/.test(f.vordruck); }); } catch (e) { return false; } }
  // Kurzantrag nur anbieten, wenn Kinderzuschlag läuft: laut Check oder laut Antwort im ganzen Antrag
  // Kurzantrag: nur, solange noch ein Kind im Haushalt steht
  function kizLaeuft(a) { var l = (a || {}).personen || []; if (l.length && !l.some(function (p) { return p.rolle === 'kind' && !p.lebtWoanders; })) return false; return (ctx.laeuft ? ctx.laeuft() : []).indexOf('kiz') >= 0 || ((a || {}).kiz || {}).laeuft === 'ja'; }
  // ---------- „Formulare jetzt ansehen“ (src/formulare-seite.js): alle gewählten Anträge auf einer Seite. Kein Antrag, deshalb nicht in ANTRAEGE ----------
  var PAKET = { paket: true, stelle: 'des Amts', modul: function () { return FormulareSeite; } }, paketIds = null;
  // Tabellen, zu denen Änderungen ohne „Weiter“ warten: Eine beim Wohngeld geänderte Hausnummer steht auch im Jobcenter-Antrag (Test [aenderung-wartet])
  function entwurfTabellen(akte) { var d = Object.keys((akte && akte.fragenEntwurf) || {}); return !d.length ? [] : Object.keys(ANTRAEGE).map(function (id) { return FragenVerzeichnis.tabelle(tabelleZu(id)); }).filter(function (T, i, l) { return l.map(function (x) { return x.antrag; }).indexOf(T.antrag) === i && d.some(function (n) { return n.indexOf(T.antrag + '{') === 0; }); }); }
  function tabelleZu(id) { return id === 'ggeld' ? FragenHauptantrag : ANTRAEGE[id].tabelle(); }
  function paketStarten(akte, meins) {
    var ids = [], moeglich = [], zeig = {}, laufen = ctx.laeuft ? ctx.laeuft() : [], nimm = function (id, l) { var x = AUCH[id] || id; if (!ANTRAEGE[x] || ids.indexOf(x) >= 0 || moeglich.indexOf(x) >= 0 || !hierMoeglich(x, akte)) return; zeig[x] = id; l.push(x); }; (paketIds || []).forEach(function (x) { nimm(x, ids); });
    var vorn = !paketIds && window.SoloMehr && window.SoloMehr.vorn ? window.SoloMehr.vorn() : [], kiste = kopie(akte.formularWahl) || {}; // vorn: im Ergebnis oben genannt. kiste: was die Person hier selbst an- und abgewählt hat, in der Akte gespeichert
    (ctx.passend() || []).forEach(function (x) { nimm(x.id, (x.level === 'ja' || vorn.indexOf(x.id) >= 0) && !paketIds && laufen.indexOf(x.id) < 0 ? ids : moeglich); }); if (!ids.length && !paketIds) { ids = moeglich; moeglich = []; }
    var privat = lies(PRIVAT, privatOk), k = null, hilfs = ['kindergeld', 'uvg'].map(function (x) { return ANTRAEGE[x].tabelle(); }), jetzt = function () { return meins() && !!antrag && antrag.paket; };
    var zeichen = function () { return sonderzeichen(k) ? ctx.schrift() : Promise.resolve(null); };
    FormulareSeite.oeffnen(box, {
      ids: ids, moeglich: moeglich, vorn: vorn.map(function (x) { return AUCH[x] || x; }), merken: function () { if (!jetzt()) return; akte.formularWahl = kopie(kiste); schreibe(AKTE, akte); benutzt(); }, konto: function (l) { if (jetzt()) paketKonto(l, akte, function (p) { k.privat = p || { personen: {} }; FormulareSeite.nochmal(); }); }, name: function (id) { return ctx.name(zeig[id] || id); }, tabelle: function (id) { return FragenVerzeichnis.tabelle(tabelleZu(id)); }, hilfstabellen: hilfs, entwurfTabellen: function () { return entwurfTabellen(akte); }, akte: function () { return akte; }, gilt: jetzt, kiste: kiste, kasten: function (e) { Antragsfragen.kasten(e); },
      umgebung: function (T) { return { a: kopie(akte), privat: kopie(k.privat) || { personen: {} }, tag: heute(), land: wo(akte).land, form: formVon(akte, T.antrag) }; }, vordruckName: function (id, n) { return id === 'ggeld' ? (ANTRAEGE.ggeld.vordrucke[n] || [''])[0] : ANTRAEGE[id].vordruck(n)[0]; },
      fragen: function (l) {
        k = { akte: akte, speichern: function (a) { if (!jetzt()) return; schreibe(AKTE, a); benutzt(); AkteCheckApp.nachAntwort(); }, privat: lies(PRIVAT, privatOk) || privat, speichernPrivat: function (p) { if (!jetzt()) return; k.privat = kopie(p); schreibe(PRIVAT, p); benutzt(); }, tag: heute, vorgang: ctx.vorgang, kopf: true, eingebettet: function () { if (jetzt()) FormulareSeite.nachFrage(); }, check: ausDemCheck(ctx.check()), pdf: {} };
        fragenKontext(k, akte, l.filter(function (x) { return x !== 'ggeld'; })); k.antraege = l.map(tabelleZu); Antragsfragen.oeffnen(el('div'), k); if (l.indexOf('ggeld') >= 0) Akte.wohnungOhneMerker(akte);
      },
      werk: function () { return Promise.all([ctx.pdfjs(), ctx.lib(), zeichen().catch(function () { return null; })]).then(function (r) { return { P: r[0], L: r[1], schrift: r[2], zeichner: r[2] ? Schriftzug.zeichner(r[2].fontkit.default || r[2].fontkit, r[2].schrift) : null }; }); },
      fuellen: function (id, x, liste, roh, w) { if (id !== 'ggeld') return ANTRAEGE[id].tabelle().weg.fuellen(w, roh, liste, x); return PdfAusfuellen.fuellen(w.L, roh, PdfAusfuellen.FASSUNGEN.filter(function (f) { return f.vordruck === x.vordruck; })[0].id, liste, w.schrift || {}).then(function (b) { return { bytes: b }; }); },
      quelle: function (id, n) { var an = ANTRAEGE[id]; return DABEI || !ctx.abruf || (an.nurSeite && an.nurSeite(n)) ? '' : rechner(an.amt ? an.amt(n) : AMT[n]); }, felder: ANSICHT ? feldTabelle : null, netz: DABEI ? 'dabei' : ctx.abruf ? 'holt' : 'selbst', holen: function (l, melde, weiter) { if (jetzt()) paketHolen(l, melde, weiter); }, ausgeben: function (b, n) { return jetzt() ? ctx.ausgeben(b, n) : Promise.reject(new Error('gewechselt')); },
      antrag: function (id) { if (jetzt()) wechseln(id, 'formulare'); }, vorab: function (id) { var s = zeig[id] || id, war = startId, r = null; startId = s; try { r = vorabDaten(); } finally { startId = war; } return r ? { wann: r.wann, zeigen: function () { if (!jetzt()) return; startId = s; vorabZeigen(); } } : null; },
      gleichFragen: gleichFragen, abgleich: function (weiter) { return jetzt() && paketAbgleich(weiter); }, erzeugt: function (T, was, e) { if (jetzt()) erzeugtMerken(T, was, e); }
    });
  }
  // „Konto und Nummern auch eintragen lassen“ für alle beantworteten Anträge auf einmal: was der einzelne Antrag dort auch zeigt (Antragsfragen.kontoBrauch, Hauptantrag: alle Personen)
  function paketKonto(tabellen, akte, weiter) {
    var alle = akte.personen.map(function (p, i) { return i; }), b = { konto: false, steuer: [], geschlecht: [], kgnr: [] };
    tabellen.map(function (T) { return T.antrag === FragenHauptantrag.antrag ? /* nie dasselbe Objekt: FragenVerzeichnis.tabelle gibt eine Hülle zurück; die Steuer-ID wurde deshalb nicht gefragt (Fund 29.12.2026) */ { konto: true, steuer: alle, geschlecht: alle } : Antragsfragen.kontoBrauch(T); }).forEach(function (x) { if (!x) return; b.konto = b.konto || x.konto; ['steuer', 'geschlecht', 'kgnr'].forEach(function (f) { (x[f] || []).forEach(function (i) { if (b[f].indexOf(i) < 0) b[f].push(i); }); }); }); konto(b, weiter);
  }
  // Steht im Check etwas anderes als in den Anträgen? Vor dem Speichern dieselbe Seite wie beim einzelnen Antrag (abgleich)
  function paketAbgleich(weiter) {
    if (!AkteCheckApp.vorFormular(box, function () { return true; }, function (erg) { neben = null; lauf++; if (!gilt()) return; box.classList.remove('ac', 'ac-weit'); if (erg.akte || erg.frage) { geruest(); starten(); return; } weiter(); })) return false;
    neben = function () { neben = null; lauf++; geruest(); starten(); }; oben(); return true;
  }
  function oben() { try { window.scrollTo(0, 0); } catch (e) { /* ohne Fenster */ } }
  // Leere Vordrucke für mehrere Anträge: mitgeliefert, von SoLo beim Amt geholt oder selbst ausgewählt. weiter(da), da(id, n) → Bytes oder null. Geprüft wird jede Datei mit dem Antrag, zu dem sie gehört
  function paketHolen(liste, melde, weiter) {
    var n = ++lauf, nummer = oeffnung, ok = function () { return n === lauf && nummer === oeffnung && gilt(); }, da1 = function (id, v) { return daVon === vgId && da[v] ? da[v] : null; }, fehlt = function () { var s = {}; return liste.filter(function (x) { if (da1(x.id, x.n) || s[x.n]) return false; return (s[x.n] = true); }); };
    var pruefe = function (x, b) { var an = ANTRAEGE[x.id]; return an.werkzeug().then(function (w) { return an.pruefen(w, b); }).then(function (f) { if (ok() && f.vordruck === x.n) { da[x.n] = b; daVon = vgId; return true; } return false; }); };
    var hole = function (x) { var an = ANTRAEGE[x.id], id = abrufId(x.n, an); if (!id) return Promise.resolve(); if (DABEI) return dabeiGilt(id) ? mitgeliefert(id).then(function (b) { return b && pruefe(x, b); }) : Promise.resolve(); return !ctx.abruf || (an.nurSeite && an.nurSeite(x.n)) ? Promise.resolve() : ctx.abruf.hole(id).then(function (r) { return pruefe(x, r.bytes).then(function (gut) { if (gut && r.von === 'netz') ctx.abruf.behalte(id); }); }); };
    fehlt().reduce(function (vor, x) { return vor.then(function () { if (!ok()) return null; return hole(x).catch(function () { /* fehlt, steht im Ergebnis */ }); }); }, Promise.resolve()).then(function () { if (!ok()) return; if (fehlt().length && !ctx.abruf) paketWaehlen(liste, fehlt, da1, weiter); else weiter(da1); });
  }
  // Browser ohne mitgelieferte Formulare: herunterladen und alle auf einmal auswählen; Ausweg: Anträge ohne amtliches Formular
  function paketWaehlen(liste, fehlt, da1, weiter) {
    holSeite = true; var n = ++lauf, nummer = oeffnung, ok = function () { return n === lauf && nummer === oeffnung && holSeite && gilt(); }, fertig = function () { if (!ok()) return; holSeite = false; liestGerade = false; lauf++; weiter(da1); }, alle = fehlt(); box.textContent = ''; box.className = 'aw';
    var h = el('h2', '', 'Formulare vom Amt holen'); h.tabIndex = -1; box.appendChild(h); box.appendChild(el('p', '', 'Lade die leeren Formulare herunter und wähle alle auf einmal aus. Danach füllt SoLo sie aus.'));
    var ul = el('ul', 'aw-holen'), k1 = el('div', 'aw-karte'); k1.appendChild(ul); box.appendChild(k1); var zeigen = function () { ul.textContent = ''; alle.forEach(function (x) { var an = ANTRAEGE[x.id], ist = !!da1(x.id, x.n), li = el('li', ist ? 'da' : ''), t = el('span', 'aw-holen-t'), nm = an.vordruck ? an.vordruck(x.n) : an.vordrucke[x.n]; li.setAttribute('data-aw-vordruck', x.n); t.appendChild(el('b', '', nm[0])); t.appendChild(el('span', 'aw-klein', ist ? '✓ ausgewählt' : nm[1])); li.appendChild(t);
      if (!ist) { var ns = an.nurSeite && an.nurSeite(x.n), a = el('a', 'aw-chip', ns ? 'Zur Seite des Amts' : 'Herunterladen'); a.href = an.amt ? an.amt(x.n) : AMT[x.n]; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', nm[0] + (ns ? ': zur Seite des Amts' : ' herunterladen')); li.appendChild(a); } ul.appendChild(li); }); }; zeigen();
    var inp = el('input', 'vh'), m = el('p', 'aw-meldung'), nk = el('p', 'aw-klein'), u = el('div', 'aw-unten'); inp.type = 'file'; inp.id = 'awDateien'; inp.multiple = true; inp.accept = 'application/pdf,.pdf'; inp.tabIndex = -1; inp.setAttribute('aria-hidden', 'true'); box.appendChild(inp); m.setAttribute('role', 'status'); box.appendChild(m); box.appendChild(nk);
    u.appendChild(knopf('aw-weiter', 'Dateien auswählen', function () { inp.value = ''; inp.click(); })); var ohne = knopf('aw-chip aw-zwei', 'Ohne amtliche Formulare weiter', fertig); u.appendChild(ohne); box.appendChild(u);
    inp.addEventListener('change', function () {
      var fl = [].slice.call(inp.files || []), nicht = []; if (!fl.length || !ok()) return; liestGerade = true; m.textContent = 'Die Dateien werden geprüft …';
      fl.reduce(function (vor, f) { return vor.then(function () { if (!ok()) return null; if (f.size > MAX) { nicht.push(f.name); return null; } return bytes(f).then(function (b) {
        var ids = fehlt().map(function (x) { return x.id; }).filter(function (x, i, z) { return z.indexOf(x) === i; }), gefunden = false; return ids.reduce(function (v, id) { return v.then(function () { if (gefunden || !ok()) return null; return ANTRAEGE[id].werkzeug().then(function (w) { return ANTRAEGE[id].pruefen(w, b.slice()); }).then(function (r) { if (!ok() || !r.vordruck || !alle.some(function (x) { return x.n === r.vordruck; })) return; da[r.vordruck] = b; daVon = vgId; gefunden = true; }, function () { /* gehört nicht zu diesem Antrag */ }); }); }, Promise.resolve()).then(function () { if (!gefunden) nicht.push(f.name); });
      }, function () { nicht.push(f.name); }); }); }, Promise.resolve()).then(function () { if (!ok()) return; liestGerade = false; zeigen(); var r = fehlt().length; m.textContent = (r ? (r === 1 ? 'Ein Formular fehlt noch.' : r + ' Formulare fehlen noch.') : 'Alle Formulare sind da.'); nk.textContent = nicht.length ? 'Nicht erkannt: ' + nicht.join(', ') : ''; ohne.textContent = 'Ohne die fehlenden weiter'; if (!r) fertig(); });
    }); h.focus({ preventScroll: true }); oben(); return null;
  }

  var danach = ''; // aus dem Hauptantrag zu den Anlagen gewechselt: Zurück führt dorthin
  function wechseln(id, zurueckZu) { antrag.modul().zuruecksetzen(); danach = zurueckZu || ''; startId = id; antragId = id === 'formulare' ? '' : id; antrag = id === 'formulare' ? PAKET : ANTRAEGE[id]; holSeite = false; neben = null; lauf++; geruest(); starten(); try { window.scrollTo(0, 0); } catch (e) { /* ohne Fenster */ } }

  var AKTE = 'lotse.akte', PRIVAT = 'lotse.akte-privat', MAX = 20 * 1024 * 1024;
  var AUCH = { hlu: 'gsa', bab: 'bafoeg' }; // zweite Leistung mit demselben Antrag
  var ctx = null, sek = null, box = null, vgId = null, mappeWar = false, von = null, lauf = 0, holSeite = false, neben = null /* Seite „Konto und Nummern“: zurück zum Antrag */, liestGerade = false;
  var antrag = null, antragId = ''; // geöffneter Eintrag aus ANTRAEGE
  var da = {}, daVon = null; // gewählte Vordrucke { HA: Bytes … } und der Vorgang, in dem sie gewählt wurden

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function $(id) { return document.getElementById(id); }
  function heute() { var d = new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function kopie(o) { return o == null ? null : JSON.parse(JSON.stringify(o)); }
  function gilt() { return vgId !== null && ctx.vorgang() === vgId; }

  // ---------- Speicher ----------
  function istObj(o) { return !!o && typeof o === 'object' && !Array.isArray(o); }
  function lies(key, ok) {
    var v = null, o = null; ctx.laden(key, function (x) { v = x; });
    try { o = v ? JSON.parse(v) : null; } catch (e) { o = null; }
    if (o && ok(o)) return key === AKTE ? PersonenStand.zumSpeichern(o) : o;
    if (v) ctx.defekt(key, v); // nicht lesbar: sichern statt überschreiben
    return null;
  }
  function akteOk(o) { return istObj(o) && Array.isArray(o.personen) && o.personen.length > 0 && o.personen.every(istObj); }
  function privatOk(o) { return istObj(o) && (o.personen == null || istObj(o.personen)); }
  // Zufallswert für die Prüfzahlen (src/formular-stand.js): liegt bei Konto und Nummern, die Bildschirme kennen ihn nicht. Beim Schreiben bleibt er erhalten, auch wenn die Nummern gelöscht werden
  function salzVon() { var p = lies(PRIVAT, privatOk); return p && typeof p.salz === 'string' ? p.salz : ''; }
  function salzNeu() {
    var s = salzVon(); if (s) return s; var z = new Uint8Array(16); try { window.crypto.getRandomValues(z); } catch (e) { return ''; } // ohne sicheren Zufall keine Prüfzahl
    s = [].map.call(z, function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); var p = lies(PRIVAT, privatOk) || { personen: {} }; p.salz = s; schreibe(PRIVAT, p); return s;
  }
  // „Mit den letzten Angaben weitermachen“ führt in den Antrag, in dem zuletzt geantwortet wurde (src/spaeter.js, Test [spaeter-tippen]). Bloßes Öffnen zählt nicht
  function benutzt() { var paket = antrag && antrag.paket, id = paket ? 'formulare:' + (FormulareSeite.fragt() ? 'f' : 'u') + (paketIds ? ':' + paketIds.join(',') : '') : antragId; if (offen() && id && gilt() && window.Spaeter && window.Spaeter.antrag) window.Spaeter.antrag(id); }
  // Nummern, die nach „Ja, eine andere Person“ aufgehoben sind (src/personen-stand.js, privatAufheben), bekommt kein Bildschirm zu sehen
  function liesPrivat() { var p = lies(PRIVAT, privatOk); if (p) delete p.vorWechsel; return p; }
  function nummernZurueck(a) {
    var t = null; ctx.laden(PRIVAT, function (x) { t = x; }); if (!t || t.indexOf('"vorWechsel"') < 0) return; // erst ansehen: lies() sichert Unlesbares jedes Mal neu
    var p = lies(PRIVAT, privatOk); if (!p || !p.vorWechsel || !PersonenStand.privatZurueck(a, p)) return; ctx.schreiben(PRIVAT, JSON.stringify(p)); delete p.vorWechsel; [Antragsfragen, Antragsweg].forEach(function (M) { M.privatNeu(kopie(p)); });
  }
  function schreibe(key, o) { if (!gilt()) return; if (key === PRIVAT) { if (o && offeneAkte) { var h = !!offeneAkte.vorWechsel; o = PersonenStand.privatAufheben(offeneAkte, lies(PRIVAT, privatOk), kopie(o)); if (h && !offeneAkte.vorWechsel) ctx.schreiben(AKTE, JSON.stringify(PersonenStand.zumSpeichern(offeneAkte))); /* neue Nummer für die neue Person: Aufgehobenes ist weg */ } var sz = salzVon(); if (sz && (!o || o.salz !== sz)) o = Object.assign({}, o || { personen: {} }, { salz: sz }); } if (key === AKTE && o) PersonenStand.zumSpeichern(o); var ok = ctx.schreiben(key, o == null ? null : JSON.stringify(o)); if (key === AKTE && o) nummernZurueck(o); stand(ok); }
  // Ehrlich sagen, ob wirklich gespeichert ist (Speicher voll oder gesperrt): erst nach dem Schreiben, nur der neueste Lauf
  var standNr = 0, wartend = false; // wartend: Werte vom Papier sind gelesen, aber noch nicht übernommen
  // Werte vom Papier sind noch nicht übernommen und jemand will weg: einmal stehen bleiben und es sagen, erst das zweite Mal geht. Für Zurück (Knopf, Taste, Browser), „Aufhören“, die Leiste (src/pc-ansicht.js) und den Kopf im Fall (src/arbeitsplatz.js)
  function bleibt() {
    var r = wartend && offen() && box && box.querySelector('.beleg-rahmen .rahmen-rechts'); if (!r || r.querySelector('.beleg-bleibt')) return false;
    var p = document.createElement('p'); p.className = 'beleg-tipp beleg-bleibt'; p.setAttribute('role', 'alert'); p.tabIndex = -1; p.textContent = 'Noch nicht übernommen.'; r.insertBefore(p, r.firstChild); try { p.focus({ preventScroll: true }); window.scrollTo(0, 0); } catch (e) { /* alte WebView */ } return true;
  }
  function stand(ok) {
    var n = ++standNr; return Promise.resolve(ok === false ? false : ctx.gespeichert()).catch(function () { return false; }).then(function (gut) {
      var e = sek && sek.querySelector('.aw-stand'); if (n !== standNr || !e || !gilt()) return gut;
      e.textContent = gut ? (wartend ? 'Noch nicht übernommen.' : 'Alles ist gespeichert.') : 'Achtung: Deine Angaben ließen sich nicht speichern. Vielleicht ist der Speicher des Geräts voll. Mach Platz frei, bevor du aufhörst.'; e.classList.toggle('aw-nicht', !gut); return gut;
    });
  }

  // ---------- Blatt ----------
  function blatt() {
    if (sek) return sek;
    sek = el('section'); sek.id = 'aw'; sek.hidden = true; sek.setAttribute('aria-label', ctx.t('ant.ausfuellen'));
    var m = $('mappe'), app = $('app') || document.body;
    if (m && m.parentNode) m.parentNode.insertBefore(sek, m.nextSibling); else app.appendChild(sek);
    return sek;
  }
  // Sprache des Blatts (src/antrag-sprache.js): gezeichnet wird deutsch, angezeigt in der App-Sprache. Gibt es keine Übersetzung, bleiben die Seiten deutsch mit Hinweis
  var anzeige = [], kaestenJetzt = [];
  function eigeneTexte() { return AntragSprache.eigene([offeneAkte, lesePrivat()]); }
  function lesePrivat() { var v = null; if (gilt()) ctx.laden(PRIVAT, function (x) { v = x; }); try { return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function uebersetzen(kaesten, hinweis) {
    anzeige.forEach(function (f) { f(); }); anzeige = []; kaestenJetzt = kaesten; var l = ctx.lang(), b = box; if (l === 'de') { kaesten.forEach(function (k) { k.style.visibility = ''; AntragSprache.anzeigen(k, l); }); return; }
    var los = function (ok) { if (b !== box || l !== ctx.lang()) return; kaesten.forEach(function (k) { k.style.visibility = ''; if (ok) anzeige.push(AntragSprache.anzeigen(k, l, eigeneTexte)); }); if (ok && hinweis) { hinweis.textContent = AntragSprache.uebersetze(l, 'Du liest die Fragen in deiner Sprache. In das amtliche Formular schreibt SoLo alles auf Deutsch.') || ctx.t('ant.nurDe'); } };
    if (!AntragSprache.da(l)) kaesten.forEach(function (k) { k.style.visibility = 'hidden'; }); AntragSprache.laden(l, los); // kurz unsichtbar statt erst deutsch
  }
  // Sprachwechsel, während eine Seite mit Eingaben offen ist (Belege, Konto, Klärung): nichts neu zeichnen, nur die Sprache tauschen
  function nurSprache() {
    var s = sek, hin = s.querySelector('.aw-nurde'), de = ctx.lang() === 'de'; if (de && hin) { hin.remove(); hin = null; } if (!de) { if (!hin) { hin = el('p', 'small aw-nurde'); s.insertBefore(hin, box); } hin.textContent = ctx.t('ant.nurDe'); }
    uebersetzen(kaestenJetzt.filter(function (k) { return k.isConnected; }), hin);
  }
  // Feld mit dem Cursor frei halten: weder der feste Knopf unten noch die eingeblendete Tastatur dürfen es verdecken (Fund 28.12.2026)
  function freiHalten() {
    var f = document.activeElement, u = box && box.querySelector('.aw-unten'); if (!u || !f || !box.contains(f) || !/^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName) || u.contains(f)) return;
    var r = f.getBoundingClientRect(), v = window.visualViewport, ende = v ? v.offsetTop + v.height : window.innerHeight, k = u.getBoundingClientRect(), unten = k.height && k.top < ende && getComputedStyle(u).position === 'sticky' && k.top > r.top - k.height ? k.top : ende; if (r.bottom + 8 > unten) window.scrollBy(0, r.bottom + 16 - unten);
  }
  var horcht = false;
  function geruest() {
    if (!horcht) { horcht = true; document.addEventListener('focusin', function () { if (offen()) { freiHalten(); setTimeout(freiHalten, 350); } }); if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { if (offen()) freiHalten(); }); }
    var s = blatt(); s.textContent = '';
    var k = Navigation.kopf(document, ctx.t, { id: 'awClose' }); k.classList.add('no-print'); s.appendChild(k); var auf = knopf('aw-auf linkbtn spaeter-k', ctx.t('spaeter.btn'), spaeter); auf.setAttribute('data-t', 'spaeter.btn'); k.appendChild(auf); // oben rechts wie überall (src/spaeter.js)
    var hin = ctx.lang() !== 'de' ? s.appendChild(el('p', 'small aw-nurde', ctx.t('ant.nurDe'))) : null;
    box = el('div', 'aw'); box.lang = 'de'; box.dir = 'ltr'; s.appendChild(box); // deutsch gezeichnet, Anzeige: uebersetzen()
    var ende = el('p', 'aw-ende'); ende.lang = 'de'; ende.dir = 'ltr'; vorabKnopf(ende); var st = el('span', 'small aw-stand'); st.setAttribute('role', 'status'); ende.appendChild(st); s.appendChild(ende); stand(true);
    leseKnopf(ende); uebersetzen([box, ende].concat([].slice.call(s.querySelectorAll('.aw-lauf, .aw-neu'))), hin);
  }
  // ---------- Lese-Blatt (src/antrag-leseblatt.js): zweisprachig, nur auf dem Schluss-Bildschirm eines Antrags ----------
  var wache = null;
  function amSchluss() { return !!antrag && !neben && !holSeite && /^(schluss:.*|paket)$/.test(antrag.modul().seite() || ''); }
  function leseKnopf(ende) {
    if (wache) wache.disconnect(); var b = knopf('linkbtn aw-lese-los', 'Lese-Blatt in deiner Sprache', leseblatt), z = function () { b.hidden = !amSchluss(); }; ende.insertBefore(b, ende.firstChild); z();
    if (typeof MutationObserver === 'undefined') return; wache = new MutationObserver(z); wache.observe(box, { childList: true });
  }
  // Wo der Antrag abgegeben wird (antrag.stelle dagegen: von wem das leere Formular kommt, zum Beispiel „der Arbeitsagentur“ beim Jobcenter-Antrag)
  function abgabeStelle(x) { var T = x.fragen ? x.tabelle() : null; return T ? T.stelle || FragenVerzeichnis.fuer(T).stelle || '' : 'beim Jobcenter'; }
  // abschreiben: Weg heraus, wenn das Amt die Formulare geändert hat, dann auch nur auf Deutsch
  function leseblatt(abschreiben) {
    if (!amSchluss()) return; abschreiben = abschreiben === true; var m = antrag.modul(), T = antrag.fragen ? antrag.tabelle() : null, sprachen = Object.keys(I18N).filter(function (l) { return abschreiben || l !== 'de'; }).map(function (l) { return [l, I18N[l]['meta.name'] || l]; }), l = ctx.lang(), meine = oeffnung;
    var d = AntragLeseblatt.sammeln({ box: box, modul: m, tabelle: T, name: T ? T.name : 'Hauptantrag', stelle: abgabeStelle(antrag), abschreiben: abschreiben });
    lauf++; neben = function () { neben = null; lauf++; if (!gilt()) return; if (antrag.fragen) m.nochmal(); else m.gehe('paket'); };
    AntragLeseblatt.zeigen({ box: box, sprachen: sprachen, sprache: l !== 'de' || abschreiben ? l : letzteSprache || 'en', daten: d, eigen: eigeneTexte(), laden: function (x, f) { letzteSprache = x; AntragSprache.laden(x, f); },
      drucken: function (e, titel) { if (!ctx.nativ) { ctx.drucken(e, titel); return null; } return ctx.lib().then(function (L) { return AntragLeseblatt.alsPdf(L, e, titel); }).then(function (b) { return meine === oeffnung && gilt() ? ctx.ausgeben(b, abschreiben ? 'Blatt-zum-Abschreiben.pdf' : 'Lese-Blatt.pdf') : null; }); } });
  }
  var letzteSprache = '';
  function formVon(akte, a) { if (a !== 'sozialhilfe') return ''; var l = wo(akte).kreise; return l.length === 1 ? { '03241': 'H', '09278': 'SR' }[l[0]] || '' : ''; } // eigene Vordrucke nur bei diesen zwei Sozialämtern
  // Empfänger für den Antrag ohne Formular (src/antrag-fertig.js): derselbe geprüfte Bestand wie „Heute schon Bescheid geben“. Sicher nur mit eigener Postleitzahl.
  // Bildung und Teilhabe geht je nach Leistung an Jobcenter oder Stadt: dort nur die Art der Stelle
  function stelleVon(akte, a) {
    var p0 = (akte.personen || [])[0] || {}, ohneFest = (p0.jn || {}).keinWohnsitz === 'ja', plz = ohneFest ? '' : Akte.plz(p0.plz) || '', id = Object.keys(ANTRAEGE).filter(function (x) { return ANTRAEGE[x].fragen && ANTRAEGE[x].tabelle().antrag === a; })[0], r = null; if (!id || !ctx.vorab) return null;
    try { r = ctx.vorab(AUCH[startId] === id ? startId : id, plz, ohneFest); } catch (e) { r = null; } return r ? { empfaenger: r.empfaenger, sicher: !!r.sicher && !!plz && a !== 'bildung', suche: r.suche } : null;
  }
  function fragenKontext(k, akte, ids) {
    return Object.assign(k, {
      antraege: ids.map(function (x) { return ANTRAEGE[x].tabelle(); }), tabellen: ['kindergeld', 'uvg'].filter(function (x) { return ids.indexOf(x) < 0; }).map(function (x) { return ANTRAEGE[x].tabelle(); }), land: function () { return wo(akte).land; }, konto: konto, drucken: function (e, titel) { return ctx.drucken(e, titel); },
      form: function (a) { return formVon(akte, a); }, stelle: function (a) { return stelleVon(akte, a); }, abgeschickt: function () { return !!(ctx.abgeschickt && ctx.abgeschickt(startId)); },
      pdf: Object.assign(k.pdf, { pdfjs: ctx.pdfjs, lib: ctx.lib, zeichner: function () { return sonderzeichen(k) ? ctx.schrift().then(function (x) { return Schriftzug.zeichner(x.fontkit.default || x.fontkit, x.schrift); }) : Promise.resolve(null); } })
    });
  }
  // Was schon im Check steht, als Vorschlag für die Anträge (src/fragen-bekannt.js).
  function ausDemCheck(ch) {
    var pr = null, an = null; ctx.laden('lotse.antraege', function (x) { try { an = x ? JSON.parse(x) : null; } catch (e) { an = null; } }); ctx.laden('lotse.pruefung', function (x) { try { pr = x ? JSON.parse(x) : null; } catch (e) { pr = null; } });
    FragenBekannt.quellen({ check: ch ? ch.state : null, brief: FragenBekannt.briefJobcenter(pr, heute()), antraege: istObj(an) && istObj(an.a) ? an : null }); return ch ? { state: ch.state, person: ch.person, teile: typeof Formulare !== 'undefined' ? Formulare : null } : null;
  }
  // ---------- Arbeitsplatz am PC (src/arbeitsplatz.js): dieselbe Akte, dieselben Fragen und derselbe Speicher wie im Blatt, nur eingebettet ----------
  // Öffnet sich das Blatt oder wechselt der Vorgang, zählt oeffnung weiter: Dieser Zugang kann danach nichts mehr schreiben.
  var platzAn = false;
  function tabelleKann(id) { id = AUCH[id] || id; return !!(ANTRAEGE[id] && ANTRAEGE[id].fragen); }
  // Offene Fragen je Antrag, nur lesen: nichts wird gespeichert, geöffnet oder gezeichnet. { id: Zahl }; ohne Zahl, wenn der Haushalt noch nicht bestätigt ist oder der Antrag nicht passt
  function offeneFragen(ids) {
    var r = {}; if (platzAn || offen()) return r;
    ids.forEach(function (id) { var P = null, s; try { P = platz(document.createElement('div'), [id], function () {}, true); if (P && P.ids.length && !Antragsfragen.haushaltOffen()) { s = Antragsfragen.antragStand(P.tabelle(id)); if (!s.ende) r[id] = s.offen; } } catch (e) { /* keine Zahl */ } finally { platzZu(true); /* auch wenn platz() mittendrin abbricht */ } }); return r;
  }
  // Beiwerk nach dem Speichern: Ein Fehler darin hält das Ausfüllen nicht auf, kommt aber als Skriptfehler an (window „error“, für „Fehler melden“)
  function nebenbei(tun) { try { tun(); } catch (e) { setTimeout(function () { throw e; }, 0); } }
  function platz(kasten, ids, fertig, nurLesen) {
    if (!ctx || !ctx.vorgang() || offen()) return null; lauf++; holSeite = false; neben = null; vgId = ctx.vorgang(); platzAn = true; box = kasten;
    ids = ids.map(function (x) { return AUCH[x] || x; }).filter(function (x, i, l) { return tabelleKann(x) && l.indexOf(x) === i; }); var akte = lies(AKTE, akteOk) || Akte.leer(), privat = liesPrivat(), meine = ++oeffnung, v0 = vgId, meins = function () { return meine === oeffnung && v0 === vgId && gilt(); }, ch = ctx.check(); offeneAkte = akte;
    var k = { akte: akte, speichern: function (a) { if (!meins() || nurLesen) return; schreibe(AKTE, a); nebenbei(function () { AkteCheckApp.nachAntwort(); }); if (typeof StatBeratung !== 'undefined') nebenbei(function () { ids.forEach(function (x) { StatBeratung.benutzt('antrag', x); }); }); }, privat: privat, speichernPrivat: function (p) { if (!meins() || nurLesen) return; k.privat = kopie(p); schreibe(PRIVAT, p); }, tag: heute, vorgang: ctx.vorgang, kopf: true, eingebettet: function () { if (meins()) fertig(); },
      check: ausDemCheck(ch), pdf: {} };
    fragenKontext(k, akte, ids); Antragsfragen.oeffnen(kasten, k);
    return { akte: akte, ids: ids, meins: meins, speichern: function () { k.speichern(akte); }, tabelle: function (id) { return ANTRAEGE[AUCH[id] || id].tabelle(); },
      konto: function () { var alle = akte.personen.map(function (p, i) { return i; }); konto({ konto: true, steuer: alle, geschlecht: alle }, function (p) { k.privat = p; if (meins()) fertig(); }); }, kontoDa: function () { var p = liesPrivat() || {}; return !!Akte.iban(p.iban); } };
  }
  function starten() {
    if (antragId && typeof StatBeratung !== 'undefined') StatBeratung.benutzt('antrag', antragId); // Vorschlag für die Themen (src/stat-beratung.js)
    var akte = lies(AKTE, akteOk) || Akte.leer(), privat = liesPrivat(), k = null, ch = ctx.check(); offeneAkte = akte; laufSeite = absSeite = neuSeite = null;
    // Jedes Öffnen bekommt seine eigene Nummer: Ein Rückruf von vorher (Speichern, Vordruck, fertige Datei) darf nach Schließen oder Vorgangswechsel nichts mehr schreiben oder ausgeben
    var meine = ++oeffnung, v0 = vgId, meins = function () { return meine === oeffnung && v0 === vgId && gilt(); };
    if (antrag.paket) { startId = 'formulare'; paketStarten(akte, meins); return; }
    k = {
      akte: akte, speichern: function (a) { if (meins()) { schreibe(AKTE, a); benutzt(); AkteCheckApp.nachAntwort(); } },
      privat: privat, speichernPrivat: function (p) { if (!meins()) return; k.privat = kopie(p); schreibe(PRIVAT, p); benutzt(); },
      tag: heute, vorgang: ctx.vorgang, kopf: true, vordrucke: function (n, w) { return meins() ? holen(n, function () { return meins() ? w() : null; }) : null; }, beleg: { kann: function (art) { return BelegeSeite.kann(ctx.beleg, art); }, oeffnen: function (art, person, ziele, weiter) { if (meins()) beleg(art, person, ziele, weiter); } },
      check: ausDemCheck(ch),
      pdf: { lib: antrag.werkzeug, fuellen: antrag.fuellen, schrift: function () { return sonderzeichen(k) ? ctx.schrift() : Promise.resolve(null); }, vordruck: function (n) { return Promise.resolve(meins() && daVon === vgId && da[n] ? da[n] : null); }, ausgeben: function (b, n) { return meins() ? ctx.ausgeben(b, n) : Promise.reject(new Error('gewechselt')); } }
    };
    k.erzeugt = function (T, was, e) { if (meins()) erzeugtMerken(T, was, e); };
    if (antrag.fragen) fragenKontext(k, akte, [antragId]);
    if (antragId === 'ggeld') k.anlagen = function () { if (meins()) wechseln('anlagen', 'ggeld'); };
    if (antrag.fragen) k.andererAntrag = function () { if (!meins()) return; var war = antragId; antrag.modul().zuruecksetzen(); ausWahl = true; wahlSeite(war); }; // Seite „Dieser Antrag passt im Moment nicht“
    k.abgleich = function (weiter) { return meins() && abgleich(weiter); };
    k.akte = akte; antrag.modul().oeffnen(box, k);
  }
  // ---------- Vor dem Erstellen: Steht im Check etwas anderes, zuerst fragen, was stimmt (Prüfer-Fund 25.12.2026: alte Miete ging an das Amt) ----------
  // Nur, was dieser Antrag wirklich fragt. Danach: Antrag geändert → „Dein Antrag“ neu, die Person erstellt selbst; Frage nötig → dorthin; sonst weiter
  function fragt(ziel, akte) {
    if (!antrag.fragen) return !!ziel.seite; if (!ziel.ids.length) return true;
    return Antragsfragen.zeilen().some(function (z) { return ziel.ids.indexOf(z.e.x.id) >= 0; });
  }
  // Auf einer Fragen-Seite geändert, aber ohne „Weiter“ verlassen („Später weitermachen“, App zu): Die Änderung wartet als Entwurf. Vor dem Erstellen entscheiden, nie still das Alte eintragen (Laientest 30.12.2026, Test [aenderung-wartet])
  // sofort: nach beiden Antworten gleich weiter() (kurzer Brief), Zurück führt mit neu() auf die Seite davor. Sonst nach „Übernehmen“ noch einmal zum Schluss des Antrags
  function aenderungKlaeren(weiter, neu, schluss, sofort) {
    var akte = offeneAkte, eigen = !antrag.fragen && !antrag.paket, tab = eigen ? tabelleZu(antragId) : null; if (!eigen) { if (sofort) Antragsfragen.festhalten(); /* wie jeder Weg von der offenen Seite weg: Beantwortetes gilt. Sonst kam nach „Ja, beantragen“ beim Unterhaltsvorschuss gar kein Brief (Test [klick-ziele], [aenderung-wartet]) */ else Antragsfragen.ruhen(); } if (!akte || !Object.keys(akte.fragenEntwurf || {}).length) return false;
    if (eigen) { var privat = liesPrivat(); var kk = fragenKontext({ akte: akte, speichern: function (a) { if (gilt()) schreibe(AKTE, a); }, privat: privat, speichernPrivat: function () { /* hier nie */ }, tag: heute, vorgang: ctx.vorgang, kopf: true, check: null, pdf: {} }, akte, []); kk.antraege = [tab]; Antragsfragen.oeffnen(el('div'), kk); }
    Antragsfragen.ruhen(); var tabs = entwurfTabellen(akte), l = []; tabs.forEach(function (T) { Antragsfragen.entwuerfe(T, sofort).forEach(function (e) { if (!l.some(function (x) { return x.key === e.key; })) l.push(e); }); }); if (!l.length) { if (eigen) Antragsfragen.zuruecksetzen(); return false; }
    var fort = function (uebernehmen) { if (!gilt()) return; tabs.forEach(function (T) { if (uebernehmen) Antragsfragen.uebernimm(T, sofort); else Antragsfragen.verwerfen(T, sofort); }); if (eigen) Antragsfragen.zuruecksetzen(); if (sofort) { neben = null; weiter(); return; } if (uebernehmen) { neu(); antrag.modul().gehe(schluss); return; } neben = null; if (antrag.fragen) antrag.modul().nochmal(); weiter(); };
    neben = sofort ? neu : function () { neu(); antrag.modul().gehe(schluss); }; lauf++; box.textContent = ''; box.className = 'aw af'; var h = el('h2', '', l.length > 1 ? 'Änderungen übernehmen?' : 'Änderung übernehmen?'), d = el('dl', 'aw-werte'), u = el('div', 'aw-unten'); h.tabIndex = -1; box.appendChild(h); box.appendChild(el('p', '', l.length > 1 ? 'Diese Änderungen gelten noch nicht:' : 'Deine Änderung gilt noch nicht:'));
    l.forEach(function (x) { var w = el('div'); w.appendChild(el('dt', '', x.text)); w.appendChild(el('dd', '', x.neu || 'Keine Angabe')); d.appendChild(w); }); var kasten = el('div', 'aw-karte'); kasten.appendChild(d); box.appendChild(kasten);
    u.appendChild(knopf('aw-weiter', 'Übernehmen', function () { fort(true); })); u.appendChild(knopf('aw-chip aw-zwei', l.length > 1 ? 'Änderungen verwerfen' : 'Änderung verwerfen', function () { fort(false); })); box.appendChild(u); h.focus({ preventScroll: true }); oben(); return true;
  }
  function abgleich(weiter) {
    var T = antrag.fragen ? antrag.tabelle().antrag : '', schluss = T ? 'schluss:' + T : 'paket', neu = function () { neben = null; geruest(); starten(); }; if (aenderungKlaeren(weiter, neu, schluss)) return true;
    if (!AkteCheckApp.vorFormular(box, function (e, a) { return fragt(AkteCheck.imAntrag(e.feld, a, e)); }, function (erg) {
      neben = null; lauf++; if (!gilt()) return; if (erg.frage) { neu(); frageOeffnen(erg.frage); return; }
      if (erg.akte) { neu(); antrag.modul().gehe(schluss); return; } if (antrag.fragen) antrag.modul().nochmal(); weiter();
    })) return false;
    neben = function () { neben = null; lauf++; box.classList.remove('ac', 'ac-weit'); if (antrag.fragen && antrag.modul().nochmal()) return; neu(); antrag.modul().gehe(schluss); };
    try { window.scrollTo(0, 0); } catch (e) { /* ohne Fenster */ } return true;
  }
  // Im geöffneten Antrag zu dieser Frage; false: Der Antrag fragt das nicht
  function frageOeffnen(ziel) {
    var M = antrag.modul(); if (!antrag.fragen) { if (!ziel.seite) return false; M.gehe(ziel.seite); return true; } if (!ziel.ids.length) { M.gehe('haushalt'); return true; }
    var l = Antragsfragen.zeilen().filter(function (z) { return ziel.ids.indexOf(z.e.x.id) >= 0; }), z = l.filter(function (x) { return ziel.person == null || (x.e.x.person || 0) === ziel.person; })[0] || l[0]; return !!z && Antragsfragen.bearbeiten(z.key);
  }
  // Vom Ergebnis oder vom Ende des Antrags aus: den Antrag öffnen, der diese Frage stellt (zuletzt geöffneter zuerst)
  function frageImAntrag(ziel) {
    var a = lies(AKTE, akteOk); if (!a) return; var l = [startId, a.gesehen && a.gesehen.wohnen !== undefined ? 'ggeld' : ''].concat(Object.keys(ANTRAEGE).filter(function (id) { return ANTRAEGE[id].fragen && (a.gefragt || {})[ANTRAEGE[id].tabelle().antrag]; }), ['ggeld']).filter(function (id, i, z) { return id && ANTRAEGE[id] && z.indexOf(id) === i; });
    for (var i = 0; i < l.length; i++) { oeffnen(l[i]); if (offen() && antrag && frageOeffnen(ziel)) return; schliessen(); }
  }
  // Seite „Konto und Nummern“ (src/antrag-konto.js) im selben Blatt; danach zeichnet der Fragen-Bildschirm seine Seite neu
  function konto(brauch, weiter) {
    var p = liesPrivat(); holSeite = false; lauf++;
    neben = function (neu) { neben = null; lauf++; if (gilt()) weiter(neu === undefined ? liesPrivat() : neu); };
    AntragKonto.zeigen(box, { akte: offeneAkte, privat: p, brauch: brauch, speichern: function (x) { schreibe(PRIVAT, x); benutzt(); }, antwort: function (p, gleich, frage) { PersonenStand.entscheide(offeneAkte, p.id, gleich, null, frage); schreibe(AKTE, offeneAkte); benutzt(); }, fertig: function (x) { if (neben) neben(x); } });
  }
  // Seite „Vom Papier übernehmen“ (src/belege-seite.js) im selben Blatt; weiter(tun, n): tun() schreibt die bestätigten Werte, null = nichts übernommen. Spätes Lesen nach Schließen oder Vorgangswechsel gilt nicht mehr
  function beleg(art, person, ziele, weiter) {
    holSeite = false; lauf++; var meine = oeffnung, v0 = vgId, meins = function () { return meine === oeffnung && v0 === vgId && gilt() && !!neben; }, ende = function (tun, n) { neben = null; if (wartend) { wartend = false; stand(true); } lauf++; liestGerade = false; BelegeSeite.abbrechen(); if (gilt()) weiter(tun, n); };
    neben = function () { ende(null, 0); }; var o = wo(offeneAkte), p0 = offeneAkte.personen[0];
    BelegeSeite.zeigen(box, { art: art, person: person || 0, personen: offeneAkte.personen, tag: heute(), quelle: ctx.beleg, ziele: ziele, gilt: meins, liest: function (an) { liestGerade = an; }, wartet: function (an) { if (wartend === an) return; wartend = an; stand(true); }, unterlage: ctx.unterlage && ctx.unterlage.kann(BelegeSeite.ART[art].sache) && !(art === 'ausweis' && offeneAkte.personen.length > 1) ? ctx.unterlage.ab : null, plz: Akte.plz(p0.plz) || (o && ctx.check() ? Akte.plz((ctx.check().state || {}).plz) : ''), fertig: function (tun, n) { if (meins()) ende(tun, n); } });
  }
  // ---------- „Heute schon Bescheid geben“: kurzer Antrag vorab (Auftrag David 25.12.2026) ----------
  // Nur, wo der Eingang des Antrags den Beginn bestimmt. Quellen (gesetze-im-internet.de, Stand docs/gesetze-stand.json bzw. gelesen 25.12.2026):
  //  ggeld § 37 Abs. 2 SGB II (Erster des Monats) · wohngeld § 25 Abs. 2 WoGG · gsa § 44 Abs. 2 SGB XII · hlu § 18 Abs. 1 SGB XII (sobald es dem Sozialamt bekannt ist)
  //  kiz § 5 Abs. 3, § 6a Abs. 7 BKGG · uvg § 4 UVG. Form: § 9 SGB X (keine, wenn nichts anderes bestimmt ist); schriftlich: § 9 Abs. 1 BKGG, § 9 Abs. 1 UVG → Unterschrift von Hand.
  //  Falsche Stelle: § 16 Abs. 2 SGB I. Mitwirken (Formular nachreichen): §§ 60, 66 SGB I.
  var MONAT = 'Kommt er noch in diesem Monat an, zählt dieser Monat schon mit, wenn du Anspruch hast.', VORAB = { ggeld: MONAT, wohngeld: MONAT, kiz: MONAT, gsa: MONAT, uvg: MONAT + ' Unterhaltsvorschuss gibt es möglicherweise auch für den Monat davor.', hlu: 'Hast du Anspruch, zählt schon der Tag, an dem das Sozialamt von deiner Lage erfährt.' };
  // Läuft schon etwas? Dann kein Brief vorab. Schlüssel wie im Check (bezug): eigene Leistung, Ausschluss oder etwas, das der neue Antrag beenden kann.
  //  Wohngeld: Schon der Antrag auf Grundsicherungsgeld oder Sozialhilfe schließt es aus (§ 8 Abs. 1 Satz 2 Nr. 1, § 7 Abs. 1 WoGG). Kinderzuschlag: § 6a Abs. 1a Nr. 3 BKGG (der nächste).
  //  Grundsicherungsgeld → Grundsicherung im Alter bleibt erlaubt (Übergang in die Rente); Unterhaltsvorschuss und Kindergeld beenden sich nicht gegenseitig.
  var VORAB_LAEUFT = { ggeld: ['grundsicherungsgeld', 'wohngeld', 'kiz', 'sozialamt'], gsa: ['sozialamt', 'wohngeld', 'kiz'], hlu: ['sozialamt', 'wohngeld', 'kiz', 'grundsicherungsgeld'], wohngeld: ['wohngeld', 'grundsicherungsgeld', 'sozialamt'], kiz: ['kiz', 'grundsicherungsgeld', 'sozialamt'], uvg: [] };
  // Aus dem Check und aus den Antworten im Antrag (Einnahmen beim Jobcenter und Sozialamt, „Bekommst du gerade schon Kinderzuschlag?“)
  function laufend() {
    var l = (ctx.laeuft ? ctx.laeuft() : []).slice(), a = offeneAkte || {}, dazu = function (k) { if (l.indexOf(k) < 0) l.push(k); };
    (a.personen || []).forEach(function (p) { [['Wohngeld', 'wohngeld'], ['Kinderzuschlag', 'kiz'], ['Sozialhilfe', 'sozialamt']].forEach(function (x) { if ((p.einnahmen || []).indexOf(x[0]) >= 0) dazu(x[1]); });
      var g = (p.gs || {}).geld || {}; if ((g.wohngeld || {}).da === 'ja') dazu('wohngeld'); if ((g.kinderzuschlag || {}).da === 'ja') dazu('kiz'); });
    if ((a.kiz || {}).laeuft === 'ja') dazu('kiz'); var bis = /^\s*(\d{1,2})\D+(\d{4})\s*$/.exec(String((a.wba || {}).ende || '')); if (bis && bis[2] + '-' + ('0' + bis[1]).slice(-2) >= heute().slice(0, 7)) dazu('grundsicherungsgeld'); return l; // Erst ein Bescheid, der heute noch gilt, zeigt: Geld vom Jobcenter läuft. Nur hineingeschaut oder abgelaufen zählt nicht, sonst fehlt das Schreiben, das den Monat sichert
  }
  function vorabId() { return Object.prototype.hasOwnProperty.call(VORAB, startId) ? startId : antragId; }
  // Hinweis im Jobcenter- und Sozialhilfe-Antrag, wenn Wohngeld oder Kinderzuschlag läuft ('' = keiner)
  function laufHinweis() {
    if (!offeneAkte || (antragId !== 'ggeld' && antragId !== 'gsa')) return ''; var l = laufend(), w = l.indexOf('wohngeld') >= 0, k = l.indexOf('kiz') >= 0; if (!w && !k) return '';
    // Wortlaut aus der Rechtsprüfung 25.12.2026 (Nr. 2, Frage 10): Das Wohngeld bleibt auch nach einer Ablehnung beendet (§§ 7, 8, 28 Abs. 3 WoGG), neuer Antrag bis Ende des Monats, nachdem man von der Ablehnung erfahren hat (§ 25 Abs. 4 WoGG, Rechtsprüfung 26.12.2026);
    // Kinderzuschlag: Der laufende bleibt, der nächste kann am erweiterten Zugang scheitern (§ 6a Abs. 1a Nr. 3 BKGG: kein Mitglied erhält oder hat
    // Leistungen nach dem SGB II oder dem SGB XII beantragt, also Jobcenter und Sozialamt; laufender Zeitraum: Änderungen zählen grundsätzlich nicht, § 6a Abs. 7 BKGG; gesetze-im-internet.de, Abruf 25.12.2026)
    return (w ? 'Du bekommst Wohngeld. Schon ein Antrag beim Jobcenter oder Sozialamt kann das Wohngeld beenden, auch wenn er später abgelehnt wird. Dann musst du Wohngeld neu beantragen, spätestens bis zum Ende des Monats nach der Ablehnung. ' : '') +
      (k ? 'Du bekommst ' + (w ? 'auch ' : '') + 'Kinderzuschlag. Er läuft bis zum Ende der Bewilligung meist weiter. Ein Antrag beim ' + (antragId === 'ggeld' ? 'Jobcenter' : 'Sozialamt') + ' kann aber den nächsten Kinderzuschlag verhindern. ' + 'Reicht dein Geld nicht, kannst du trotzdem dort einen Antrag stellen. ' : '') + 'Lass dich vorher beraten.';
  }
  function vorabDaten() {
    var id = vorabId(); if (!ctx.vorab || !offeneAkte || !Object.prototype.hasOwnProperty.call(VORAB, id)) return null; if (PersonenStand.unklar(offeneAkte).length) return null; // erst klären, wer auf der Karte steht
    var l = laufend(); if (VORAB_LAEUFT[id].some(function (k) { return l.indexOf(k) >= 0; })) return null;
    // Unterhaltsvorschuss: nur für Kinder, für die er beantragt wird, mit Namen im Brief
    var kinder = id === 'uvg' ? offeneAkte.personen.filter(function (p, i) { return i && p.rolle === 'kind' && (p.uvg || {}).status === 'beantragen' && p.uvg.eigen !== 'nein'; }).map(function (p) { return !String(p.vor == null ? '' : p.vor).trim() ? '' : [p.vor, p.nach].map(function (v) { return String(v == null ? '' : v).trim(); }).filter(Boolean).join(' '); }) : null; if (kinder && (!kinder.length || !kinder.every(Boolean))) return null;
    var p = offeneAkte.personen[0] || {}, ohneFest = (p.jn || {}).keinWohnsitz === 'ja', plz = ohneFest ? '' : Akte.plz(p.plz) || '', s = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
    // Steht im Antrag schon etwas zu Anschrift oder Name (auch geleert oder mit Tippfehler), gilt nur das: Linie statt der alten Anschrift aus der App, und ohne gültige Postleitzahl kein altes Amt (Prüfer 30.12.2026, Test [aenderung-wartet])
    var eigen = ['str', 'nr', 'plz', 'ort'].some(function (f) { return p[f] !== undefined; }), eigenName = p.vor !== undefined || p.nach !== undefined, r = ctx.vorab(id, plz, ohneFest || (eigen && !plz)); if (!r) return null; if (eigen) r.absender = [r.absender[0], '', '']; if (eigenName) r.absender = [''].concat(r.absender.slice(1));
    var name = s(s(p.vor) + ' ' + s(p.nach)), str = s(s(p.str) + ' ' + s(p.nr)), ort = s(plz + ' ' + s(p.ort)), zeile = function (v, alt) { return v || alt || '______________________________'; }, ganz = s(p.str) && plz && s(p.ort);
    r.zeilen = [zeile(s(p.vor) && s(p.nach) ? name : '', r.absender[0]), zeile(ganz ? str : '', ganz ? '' : r.absender[1]), zeile(ganz ? ort : '', ganz || !/[a-zäöü]{2}/i.test(r.absender[2]) ? '' : r.absender[2])]; if (ohneFest) r.zeilen = [r.zeilen[0], 'zurzeit ohne feste Wohnung']; r.wann = VORAB[id]; if (id === 'uvg') { r.geheim = OrtGeheim.lage(offeneAkte); if (r.geheim) r.zeilen = r.geheim === 'ja' ? [r.zeilen[0]] : [r.zeilen[0], zeile(''), zeile('')]; } if (kinder) r.satz = 'hiermit beantrage ich Unterhaltsvorschuss für ' + (kinder.length > 1 ? kinder.slice(0, -1).join(', ') + ' und ' : '') + kinder[kinder.length - 1] + '.';
    r.warnung = id === 'ggeld' || id === 'gsa' || id === 'hlu' ? 'Bekommst du schon Wohngeld oder Kinderzuschlag? Lass dich vor diesem Antrag beraten. Er kann das Wohngeld beenden, auch wenn er später abgelehnt wird, und den nächsten Kinderzuschlag verhindern.' : ''; return r;
  }
  // Am fertigen Antrag weg: Dann geht gleich der Antrag selbst raus. Fehlt am Schluss noch etwas, bleibt der Knopf
  function amEnde() { var h = box.querySelector('h2'); return /^(paket$|schluss:|blatt:|antrag:)/.test(antrag.modul().seite() || '') && !/^(Noch nicht|Fast) fertig/.test(h ? AntragSprache.deutsch(h) : ''); }
  function vorabKnopf(ende) {
    var k = knopf('linkbtn aw-vorab', 'Heute schon Bescheid geben', vorabZeigen); k.hidden = true; ende.appendChild(k); var w = el('p', 'aw-lauf'); w.setAttribute('role', 'note'); w.lang = 'de'; w.dir = 'ltr'; w.hidden = true; sek.insertBefore(w, box);
    var a = el('div', 'aw-lauf aw-abs'); a.lang = 'de'; a.dir = 'ltr'; a.hidden = true; sek.insertBefore(a, box);
    var f = el('p', 'aw-lauf aw-neu', 'Die Formulare passen nicht mehr. Erstelle sie neu.'); f.setAttribute('role', 'note'); f.lang = 'de'; f.dir = 'ltr'; f.hidden = true; sek.insertBefore(f, box);
    if (typeof MutationObserver !== 'undefined') new MutationObserver(vorabStand).observe(box, { childList: true });
  }
  // Der ganze Antrag kann die laufende Leistung genauso beenden wie der kurze Brief: Hinweis oben auf der ersten Seite nach dem Öffnen (oder auf der nächsten, sobald die Person es im
  // Antrag angibt) und noch einmal am Schluss; dazwischen nicht, sonst liest ihn niemand mehr
  var laufSeite = null, absSeite = null;
  function vorabStand() {
    absenderStand(); formularStand();
    var w = sek && sek.querySelector('.aw-lauf:not(.aw-abs):not(.aw-neu)'), t = box && !holSeite && !neben ? laufHinweis() : ''; if (t) { var z = antrag.modul().seite() || ''; if (laufSeite === null) laufSeite = z; if (z !== laufSeite && !/^(paket$|schluss:)/.test(z)) t = ''; } if (w) { w.hidden = !t; if (w.textContent !== t) w.textContent = t; } var k = sek && sek.querySelector('.aw-vorab'); if (k) k.hidden = !box || !offeneAkte || holSeite || !!neben || amEnde() || !vorabDaten();
  }
  // Name, Anschrift, Geburtsdatum aus dem Antrag füllen den Absender aller Schreiben. Gelesen wird der gespeicherte Stand (nur mit „Weiter“ Bestätigtes), nach jeder Seite und beim Schließen.
  // Eigene, andere Angaben im Absender bleiben; die Frage dazu steht auf der ersten Seite nach dem Öffnen und am Schluss (Regeln: src/akte.js absenderAbgleich)
  function absenderHolen() {
    if (!ctx.absender || !offeneAkte || !gilt()) return []; var a = lies(AKTE, akteOk); if (!a) return []; var r = Akte.absenderAbgleich(a, ctx.absender());
    if (Object.keys(r.setzen).length) ctx.absenderSetzen(r.setzen); if (r.geaendert) { offeneAkte.absender = a.absender; schreibe(AKTE, a); } return r.fragen;
  }
  function absenderStand() {
    var w = sek && sek.querySelector('.aw-abs'), l = box ? absenderHolen() : [], z = antrag && offeneAkte ? antrag.modul().seite() || '' : ''; if (!w) return; if (absSeite === null) absSeite = z; w.textContent = ''; w.hidden = !l.length || holSeite || !!neben || (z !== absSeite && !/^(paket$|schluss:)/.test(z)); if (w.hidden) return;
    var f = l[0], zeile = function (v) { return '„' + v.replace('\n', ', ') + '“'; }, los = function (nehmen) { return function () {
      if (!gilt()) return; var a = lies(AKTE, akteOk); if (!a) return; Akte.absenderAntwort(a, f, nehmen); offeneAkte.absender = a.absender; schreibe(AKTE, a);
      if (nehmen) ctx.absenderSetzen(f.feld === 'anschrift' ? { strasse: f.neu.split('\n')[0], ort: f.neu.split('\n')[1] || '' } : f.feld === 'name' ? { name: f.neu } : { geb: f.neu }); absenderStand(); }; };
    w.appendChild(el('p', '', { name: 'In deinen Briefen steht ein anderer Name: ', anschrift: 'In deinen Briefen steht eine andere Anschrift: ', geb: 'In deinen Briefen steht ein anderes Geburtsdatum: ' }[f.feld] + zeile(f.alt) + '. Im Antrag steht ' + zeile(f.neu) + '. Was gilt für deine Briefe?'));
    w.appendChild(knopf('aw-chip', 'Aus dem Antrag nehmen', los(true))); w.appendChild(knopf('aw-chip', 'So lassen', los(false)));
  }
  // ---------- „Deine Angaben haben sich geändert“ (K4): Prüfzahl je erzeugtem Formular in der Akte, Regeln in src/formular-stand.js ----------
  function formTeile(id, a0, privat, tag) {
    var a = kopie(a0), pr = kopie(privat) || { personen: {} }, m = {}, k = function (x) { return x.vordruck + ':' + ((a.personen[x.person || 0] || {}).id || ''); }, t = ANTRAEGE[id]; pr.personen = pr.personen || {};
    if (!t.fragen) { Akte.formulare(a, tag).forEach(function (x) { if (/^(HA|WEP|KI|KDU|EK|VM)$/.test(x.vordruck)) m[k(x)] = JSON.stringify(Akte.eintraege(a, x.vordruck, x.person || 0, tag).concat(Akte.privatEintraege(a, pr, x.vordruck, x.person || 0, tag))); }); return m; }
    var T = t.tabelle(), N = FragenVerzeichnis.fuer(T), e = { a: a, privat: pr, tag: tag, land: wo(a).land, form: formVon(a, T.antrag) }; FragenVerzeichnis.lauf(T, a, tag, e.land, e.privat);
    var fo = N.formulare(e), bl = N.blatt(e); fo.forEach(function (x) { if (x.vordruck) m[k(x)] = JSON.stringify(N.eintraege(e, x)); }); var kopf = (a.personen || []).map(function (p, i) { return [p.vor, p.nach, p.geb].concat(i ? [] : [p.str, p.nr, p.plz, p.ort]); }); /* Name und Anschrift stehen im Antrag ohne Formular auch im Brief davor (Test [laien-formulare]) */ m.blatt = JSON.stringify([kopf, bl || [m, fo.filter(function (x) { return !x.vordruck; }).map(function (x) { return N.eintraege(e, x); })]]); /* Land ohne Datei: Das Blatt zeigt dieselben Einträge */ var b = N.schreiben(e); if (b.length) m.brief = JSON.stringify(b); return m;
  }
  // Eben erzeugt: Formulare (Liste aus formulare()) oder „blatt“/„brief“ (gedruckt); e: genau der Stand, der eingetragen wurde
  function erzeugtMerken(T, was, e) {
    var id = T && T.antrag === 'ggeld' ? 'ggeld' : T ? Object.keys(ANTRAEGE).filter(function (x) { return ANTRAEGE[x].fragen && ANTRAEGE[x].tabelle().antrag === T.antrag; })[0] : antragId; if (!id || !offeneAkte || !gilt()) return;
    var sz = salzNeu(); if (!sz) return; try { var m = formTeile(id, e.a, e.privat, e.tag); FormularStand.merken(offeneAkte, id, e.tag, m, typeof was === 'string' ? [was] : was.map(function (x) { return x.vordruck + ':' + ((e.a.personen[x.person || 0] || {}).id || ''); }), sz, e.a.personen[0]); } catch (f) { return; } schreibe(AKTE, offeneAkte); formularStand();
  }
  // Nach einem Umzug fehlt der Stand ganz (ohne grund): Dann passen die Formulare wirklich nicht mehr
  // „Stimmt das noch?“ ist noch offen: Die Angaben ruhen, erst nach der Bestätigung lässt sich vergleichen. Bis dahin bleibt das letzte Ergebnis
  function standOffen(id, a0, pr) {
    var t = ANTRAEGE[id]; if (!t.fragen) return false; var a = kopie(a0), T = t.tabelle(), e = { a: a, privat: kopie(pr) || { personen: {} }, tag: heute(), land: wo(a).land, form: formVon(a, T.antrag) }; FragenVerzeichnis.lauf(T, a, e.tag, e.land, e.privat);
    var l = FragenVerzeichnis.fuer(T).fehlende(e); if (T.buendeln) l = T.buendeln(l, a); return l.some(function (x) { return ((T.fragen || {})[x.id] || {}).art === 'stand' && x.grund === 'veraltet'; });
  }
  // Nach jeder Seite und beim Schließen: Welche Formulare passen nicht mehr? Verglichen wird der gespeicherte Stand; „Meine Anträge“ liest nur das Ergebnis (src/antragsweg-lader.js veraltet)
  function formularPruefen() {
    if (!offeneAkte || !gilt() || !offeneAkte.erzeugt) return; var a = lies(AKTE, akteOk), pr = liesPrivat(), neu = false, sz = salzVon(); if (!a || !a.erzeugt) return;
    Object.keys(a.erzeugt).forEach(function (id) { var alt = false; if (!Object.prototype.hasOwnProperty.call(ANTRAEGE, id)) return; try { if (standOffen(id, a, pr)) return; alt = FormularStand.veraltet(a, id, heute(), function (tag) { return formTeile(id, a, pr, tag); }, sz); } catch (e) { return; } if (alt !== !!a.erzeugt[id].alt) { neu = true; if (alt) a.erzeugt[id].alt = true; else delete a.erzeugt[id].alt; } });
    if (neu) { offeneAkte.erzeugt = a.erzeugt; schreibe(AKTE, a); }
  }
  var neuSeite = null;
  function formularStand() {
    var w = sek && sek.querySelector('.aw-neu'); if (box) formularPruefen(); if (!w) return; var z = antrag && offeneAkte && box ? antrag.modul().seite() || '' : ''; if (neuSeite === null) neuSeite = z;
    w.hidden = !z || holSeite || !!neben || !((offeneAkte.erzeugt || {})[antragId] || {}).alt || !!(ctx.abgeschickt && ctx.abgeschickt(startId)) || (z !== neuSeite && !/^(paket$|schluss:)/.test(z));
  }
  // Für „Meine Anträge“ und den Arbeitsplatz am PC
  function veraltet(id) { var a = ctx && ctx.vorgang() ? lies(AKTE, akteOk) : null; return !!(((a || {}).erzeugt || {})[AUCH[id] || id] || {}).alt; }
  // Brief gedruckt: Der Antrag ohne Formular fragt dann, ob er schon abgeschickt ist, und reicht nur die Angaben nach (der Satz nennt die Kinder aus diesem Druck)
  function vorabMerken() { var an = antrag.paket ? ANTRAEGE[AUCH[startId] || startId] : antrag; if (!offeneAkte || !gilt()) return; if (!an.fragen) { var i0 = offeneAkte.personen[0] || {}, o = {}; if (!i0.id) return; o[i0.id] = { gedruckt: heute() }; if (i0.mensch) o[i0.id].mensch = i0.mensch; offeneAkte.vorab = offeneAkte.vorab || {}; offeneAkte.vorab.hauptantrag = o; schreibe(AKTE, offeneAkte); benutzt(); return; } AntragFertig.vorabSetzen(an.tabelle().antrag, offeneAkte, 0, { gedruckt: heute() }, heute()); schreibe(AKTE, offeneAkte); benutzt(); }
  function vorabZeigen(geklaert, seiteVor) {
    var r = vorabDaten(), w = antrag.modul(), s = typeof seiteVor === 'string' ? seiteVor : w.seite(), zurueck = function () { neben = null; lauf++; if (antrag.paket) startId = 'formulare'; if ((antrag.fragen || antrag.paket) && w.nochmal()) return; geruest(); starten(); if (s && s !== w.seite()) w.gehe(s); }; if (geklaert === true && !r) { zurueck(); return; } /* neuer Name: erst klären, wer auf der Karte steht */ if (!r || !gilt() || neben || holSeite || box.querySelector('.aw-weiter:disabled')) return; // SoLo füllt gerade aus
    // Neue Anschrift oder neuer Name ohne „Weiter“: erst fragen, sonst ginge die Antwort des Amts an die alte Anschrift (Prüfer 30.12.2026, Test [aenderung-wartet])
    if (geklaert !== true && aenderungKlaeren(function () { vorabZeigen(true, s); }, zurueck, '', true)) return; r = vorabDaten(); if (!r) { zurueck(); return; }
    neben = zurueck;
    lauf++; box.textContent = ''; box.className = 'aw';
    var h = el('h2', '', 'Heute schon Bescheid geben'); h.tabIndex = -1; box.appendChild(h);
    box.appendChild(el('p', '', 'Kommt dieser kurze Brief beim Amt an, ist dein Antrag gestellt. ' + r.wann + ' Das ausgefüllte Formular schickst du bald hinterher.')); if (r.warnung) box.appendChild(el('p', 'aw-karte aw-offen', r.warnung));
    var p = el('div', 'aw-blatt'); p.appendChild(Antragsfragen.brief({ absender: r.zeilen, empfaenger: r.sicher ? r.empfaenger : r.empfaenger.concat(['______________________________', '______________________________']), betreff: r.betreff,
      absaetze: ['Sehr geehrte Damen und Herren,', r.satz + ' Das ausgefüllte Formular reiche ich nach.' + (r.geheim === 'ja' ? '' : ' Bitte bestätigen Sie mir den Eingang.')].concat(r.geheim === 'ja' ? OrtGeheim.TEXT.satz : []), gruss: 'Mit freundlichen Grüßen' })); box.appendChild(p);
    if (r.geheim === 'ja') { // offen nur eine neutrale Zeile, falls jemand mitliest
      var ok = el('div', 'aw-karte'), mehr = el('details', 'mehr'); ok.appendChild(el('p', '', 'In einigen Schreiben bleibt deine Anschrift leer.')); mehr.appendChild(el('summary', '', 'Mehr dazu')); ['Euer Wohnort soll geheim bleiben. Deine Anschrift steht deshalb nicht im Brief.', 'Selbst abgeben und dort sagen, wie das Jugendamt dich erreicht.', 'Kannst du nicht hingehen, ruf vorher beim Jugendamt an und frag, wie du deine Anschrift sicher mitteilst. Schreib sie nicht auf den Umschlag.', 'Bewahre den Brief so auf, dass der andere Elternteil ihn nicht findet.'].forEach(function (x) { mehr.appendChild(el('p', '', x)); }); ok.appendChild(mehr); box.appendChild(ok);
    }
    if (r.geheim === 'offen') {
      var og = el('div', 'aw-karte aw-offen aw-og'), reihe = el('div', 'aw-reihe'), antwort = function (x) { return function () { if (!gilt()) return; OrtGeheim.setzen(offeneAkte, x); schreibe(AKTE, offeneAkte); benutzt(); neben = null; vorabZeigen(); }; };
      og.appendChild(el('h3', '', 'Muss euer Wohnort vor dem anderen Elternteil geheim bleiben?')); og.appendChild(el('p', '', 'Zum Beispiel, weil er oder sie Gewalt oder eine Entführung angedroht hat, dir nachstellt oder schon gewalttätig war. Hast du Angst davor, wähle „Ja“ und sprich mit dem Jugendamt darüber.')); og.appendChild(el('p', '', 'Bis du antwortest, bleibt deine Anschrift im Brief leer.'));
      reihe.appendChild(knopf('aw-chip', 'Ja, geheim halten', antwort('ja'))); reihe.appendChild(knopf('aw-chip', 'Nein', antwort('nein'))); og.appendChild(reihe); box.appendChild(og);
    }
    if (!r.sicher) { var an = el('p', 'aw-klein', 'Die Anschrift trägst du selbst ein.'); box.appendChild(an); if (r.suche) { var a = el('a', 'aw-chip', 'Anschrift im Internet suchen'); a.href = r.suche; a.target = '_blank'; a.rel = 'noopener'; box.appendChild(a); } }
    var k = el('div', 'aw-karte'), ul = el('ul'); k.appendChild(el('h3', '', 'So geht es weiter')); (r.geheim === 'ja' ? ['Drucken, Datum eintragen, selbst unterschreiben.', 'Am besten selbst abgeben. Nimm eine Kopie mit und lass dir darauf den Eingang mit Datum stempeln.', 'Schreibt dir das Amt eine Frist, halte sie ein.']
      : ['Drucken, Datum eintragen, selbst unterschreiben.', 'Am besten selbst abgeben. Nimm eine Kopie mit und lass dir darauf den Eingang mit Datum stempeln.', 'Oder als Einwurf-Einschreiben schicken und den Beleg aufheben.', 'Schreibt dir das Amt eine Frist, halte sie ein.']).forEach(function (x) { ul.appendChild(el('li', '', x)); }); k.appendChild(ul); box.appendChild(k);
    var m = el('p', 'aw-meldung'); m.setAttribute('role', 'status'); box.appendChild(m);
    var u = el('div', 'aw-unten'); u.appendChild(knopf('aw-weiter', 'Drucken', function () { try { ctx.drucken(p, r.betreff); vorabMerken(); } catch (e) { m.textContent = 'Drucken geht hier nicht. Du kannst den Brief abschreiben.'; } })); u.appendChild(knopf('aw-link', 'Zurück zum Antrag', function () { if (neben) neben(); })); box.appendChild(u);
    h.focus({ preventScroll: true }); try { window.scrollTo(0, 0); } catch (e) { /* alte WebView */ }
  }
  // Eigene Schrift (groß, im Browser aus dem Netz) nur bei Zeichen, die die eingebaute PDF-Schrift nicht kennt (z. B. ł, ğ, Kyrillisch)
  function sonderzeichen(k) { return /[^\u0000-\u007e\u00a0-\u00ff€]/.test(JSON.stringify([k.akte, k.privat])); }

  var oeffnung = 0, startId = ''; // Knopf, über den geöffnet wurde (hlu und gsa führen zum selben Antrag)
  // Mitten im Antrag in die Einstellungen (src/design.js): Stelle merken und danach genau dort weitermachen, auch mit dem Weg zurück durch den Antrag und zur Auswahl.
  // Nur im Arbeitsspeicher, nur für denselben Vorgang; beim Vorgangswechsel, Löschen und Sperren verworfen (zuruecksetzen). Test [antrag-stelle]
  var gemerkt = null;
  function merken() {
    gemerkt = null; if (!offen() || !gilt()) return ''; var w = antrag && !checkSeite ? antrag.modul() : null;
    gemerkt = { vg: vgId, id: antragId || (antrag && antrag.paket ? 'formulare' : 'wahl'), start: startId, ausWahl: ausWahl, danach: danach, seite: w ? w.seite() : '', stand: w && w.merken ? w.merken() : null }; return gemerkt.id;
  }
  function wieder() {
    var g = gemerkt; gemerkt = null; if (!g || !ctx || offen() || ctx.vorgang() !== g.vg) return; oeffnen(g.id); if (!offen()) return; startId = g.start; if (!antrag) return; ausWahl = g.ausWahl; danach = g.danach;
    var w = antrag.modul(); if (g.stand) w.wieder(g.stand); else if (g.seite && g.seite !== w.seite()) w.gehe(g.seite);
  }
  // ids: Leistungen, deren Formulare gemeint sind (Knopf in einer Hilfe); ohne: alles, was laut Check passt
  // fragen: „Mit den letzten Angaben weitermachen“ mitten aus „Fehlendes ergänzen“: gleich wieder zur nächsten offenen Frage
  var gleichFragen = false;
  function formulare(ids, fragen) { if (offen()) return; paketIds = ids && ids.length ? ids : null; gleichFragen = fragen === true; oeffnen('formulare'); gleichFragen = false; }
  function oeffnen(id) {
    if (!offen()) startId = id || 'ggeld'; id = Object.prototype.hasOwnProperty.call(AUCH, id) ? AUCH[id] : id; var neu = id === 'wahl' || id === 'formulare' || Object.prototype.hasOwnProperty.call(ANTRAEGE, id || 'ggeld') ? id || 'ggeld' : '';
    if (!neu || !ctx || !ctx.vorgang() || offen()) return;
    drinnen();
    checkVorher = checkKennung();
    ausWahl = neu === 'wahl'; antragId = ausWahl || neu === 'formulare' ? '' : neu; antrag = ausWahl ? null : neu === 'formulare' ? PAKET : ANTRAEGE[neu];
    lauf++; holSeite = false; neben = null; wartend = false; vgId = ctx.vorgang(); if (daVon !== vgId) { da = {}; daVon = vgId; }
    var m = $('mappe'), app = $('app'); von = document.activeElement;
    geruest(); mappeWar = !!(m && !m.hidden); if (m) m.hidden = true;
    sek.hidden = false; if (app) app.classList.add('pm');
    if (ausWahl) wahlSeite(); else starten();
    try { window.scrollTo(0, 0); } catch (e) { /* ohne Fenster */ }
  }
  // ---------- Auswahl der Anträge (Startkachel „Antrag ausfüllen“): passende aus dem Check zuerst, die übrigen darunter ----------
  var ausWahl = false;
  function wahlSeite(zuletzt) {
    var nummer = ++oeffnung, alt = zuletzt || ''; antrag = null; antragId = ''; offeneAkte = null; holSeite = false; lauf++; geruest();
    sek.querySelector('.aw-ende').hidden = sek.querySelector('.spaeter-k').hidden = true; // hier gibt es noch nichts zu speichern
    var h = el('h2', '', 'Welchen Antrag möchtest du ausfüllen?'), da1 = {}, passt = [], ziel = null; h.tabIndex = -1; box.appendChild(h);
    var los = function (id, zeig) { if (nummer !== oeffnung || !gilt()) return; startId = zeig || id; antragId = id; antrag = ANTRAEGE[id]; lauf++; geruest(); starten(); try { window.scrollTo(0, 0); } catch (e) { /* ohne Fenster */ } };
    var liste = function (l, wohin) {
      var u = el('ul', 'aw-antraege'); l.forEach(function (x) {
        var li = el('li'), b = knopf('aw-antrag', '', function () { los(x.id, x.zeig); }); b.setAttribute('data-aw-wahl', x.id); b.appendChild(el('b', '', zusatz(x.id) ? ZUSATZ[x.id][0] : ctx.name(x.zeig || x.id))); if (x.level || zusatz(x.id)) b.appendChild(el('span', 'aw-klein', x.text || (zusatz(x.id) ? ZUSATZ[x.id][1] : x.level === 'ja' ? 'Passt wahrscheinlich' : 'Möglich')));
        li.appendChild(b); u.appendChild(li); if (x.id === alt) ziel = b;
      }); wohin.appendChild(u);
    };
    // Zwei Leistungen mit demselben Antrag (hlu/gsa, bab/bafoeg): eine Zeile, mit dem Namen der passenden Leistung
    (ctx.passend() || []).forEach(function (x) { var id = Object.prototype.hasOwnProperty.call(AUCH, x.id) ? AUCH[x.id] : x.id; if (!Object.prototype.hasOwnProperty.call(ANTRAEGE, id) || da1[id]) return; da1[id] = true; passt.push({ id: id, zeig: x.id, level: x.level }); });
    if ((ctx.laeuft ? ctx.laeuft() : []).indexOf('grundsicherungsgeld') >= 0) { da1.wba = true; passt.unshift({ id: 'wba', level: 'ja', text: 'Damit du das Geld weiter bekommst' }); da1.vaem = true; passt.push({ id: 'vaem', level: 'ja' }); }
    if (kizLaeuft(lies(AKTE, akteOk))) { da1.kizkurz = true; passt.push({ id: 'kizkurz', level: 'ja', text: 'Für die nächsten 6 Monate, wenn alles gleich geblieben ist' }); }
    if (anlagenDa(lies(AKTE, akteOk))) { da1.anlagen = true; passt.push({ id: 'anlagen', level: 'ja', text: 'Gehört zu deinem Antrag beim Jobcenter' }); }
    passt = passt.filter(function (x) { return x.level === 'ja'; }).concat(passt.filter(function (x) { return x.level !== 'ja'; }));
    var ak = lies(AKTE, akteOk), rest = Object.keys(ANTRAEGE).filter(function (id) { return !da1[id] && id !== 'anlagen' && id !== 'kizkurz' && hierMoeglich(id, ak); }).map(function (id) { return { id: id }; });
    if (passt.length) {
      box.appendChild(el('p', 'aw-klein', 'Das passt zu deinen Angaben im Check:')); liste(passt, box);
      if (rest.length) { var d = el('details', 'aw-mehr'); d.appendChild(el('summary', '', 'Andere Anträge (' + rest.length + ')')); liste(rest, d); box.appendChild(d); if (ziel && d.contains(ziel)) d.open = true; }
    } else {
      if (ctx.zumCheck) { var p = el('p', 'aw-klein', 'Weißt du noch nicht, was dir zusteht? '); p.appendChild(knopf('aw-link aw-zum-check', 'Erst den Check machen', function () { hinaus(ctx.zumCheck, 'aw-zum-check'); })); box.appendChild(p); }
      liste(rest, box);
    }
    var m = ctx.mappe && ctx.mappe(); if (m) box.appendChild(knopf('aw-link aw-zur-mappe', 'Zur Antragsmappe mit Unterlagen und Briefen', function () { hinaus(m, 'aw-zur-mappe'); }));
    (ziel || h).focus({ preventScroll: !ziel });
  }
  // Aus der Auswahl in die Antragsmappe oder in den Check: „Zurück“ von dort führt wieder in die Auswahl (Fund 28.12.2026, Test [auswahl-rueckweg]). Menü, Logo und „Später weitermachen“
  // sind kein Zurück. Im Check gilt es nur, solange dort noch nichts angetippt wurde. Nur im Arbeitsspeicher, nur für denselben Vorgang
  var draussen = null;
  function hinaus(gehen, cls) {
    drinnen(); var vg = vgId, m = $('mappe'), r = { klicks: 0, frei: true }; gehen(); if (offen() && m && !m.hidden) { mappeWar = false; zu(); } /* schon auf „Leistungen“: Die Ansicht wechselt nicht, die Auswahl bliebe über der Mappe stehen (Fund 29.12.2026) */ if (offen()) return;
    var inMappe = !!(m && !m.hidden), ort = location.hash, zurueckDa = function () {
      if (draussen !== r || (inMappe ? !m.hidden : location.hash === ort)) return; if (inMappe && window.Ausfuellhilfe && window.Ausfuellhilfe.offen()) return; /* Ausfüllhilfe liegt über der Mappe, das ist kein Zurück */ var gut = r.frei && (inMappe || r.klicks < 2) && !offen() && ctx.vorgang() === vg; drinnen(); if (!gut) return;
      oeffnen('wahl'); var b = box && box.querySelector('.' + cls); if (b) b.focus();
    };
    r.klick = function (ev) { r.klicks++; r.frei = !(ev.target && ev.target.closest && ev.target.closest('#appnav, #mnLogo, .spaeter-k, .ac-spaeter')); };
    draussen = r; document.addEventListener('click', r.klick, true);
    if (inMappe) { r.sieht = new MutationObserver(zurueckDa); r.sieht.observe(m, { attributes: true, attributeFilter: ['hidden'] }); } else { r.ort = zurueckDa; window.addEventListener('hashchange', zurueckDa); }
  }
  function drinnen() { var r = draussen; draussen = null; if (!r) return; document.removeEventListener('click', r.klick, true); if (r.sieht) r.sieht.disconnect(); if (r.ort) window.removeEventListener('hashchange', r.ort); }
  function offen() { return !!(sek && !sek.hidden); }
  function zu() { checkSeite = false; absenderHolen(); formularPruefen(); FragenBekannt.quellen(null); /* erst danach: „Meine Anträge“ und Check gehören zum Vergleich */ anzeige.forEach(function (f) { f(); }); anzeige = []; if (wache) wache.disconnect(); lauf++; BelegeSeite.abbrechen(); holSeite = false; neben = null; liestGerade = false; wartend = false; ausWahl = false; danach = ''; vgId = null; offeneAkte = null; oeffnung++; if (antrag) antrag.modul().zuruecksetzen(); if (platzAn) { platzAn = false; Antragsfragen.zuruecksetzen(); } if (sek) { sek.hidden = true; sek.textContent = ''; } box = null; }
  var checkVorher = ''; function checkKennung() { return JSON.stringify(AkteCheckApp.stand().liste.map(function (e) { return e.kennung; })); } // Stand beim Öffnen des Blatts
  var checkSeite = false; // Ende des Antrags: „Diese Angaben auch für den Check nutzen?“ (src/akte-check-app.js), nur wenn sich etwas geändert hat
  // Von der Person beendet (Zurück auf der ersten Seite): vorher einmal die Seite für den Check
  function beenden() {
    if (!offen() || bleibt()) return;
    if (!checkSeite && antrag && gilt() && AkteCheckApp.stand().faellig && (checkKennung() !== checkVorher || AkteCheckApp.stand().liste.some(function (e) { return e.art !== 'leer'; }))) { // nur geöffnet und gleich zurück: nur bei einem Widerspruch fragen. Reine Ergänzungen stehen schon über dem Ergebnis (Fund 28.12.2026)
      lauf++; oeffnung++; BelegeSeite.abbrechen(); liestGerade = false; wartend = false; antrag.modul().zuruecksetzen(); holSeite = false; neben = null; geruest(); sek.querySelector('.aw-ende').hidden = sek.querySelector('.spaeter-k').hidden = true;
      if (AkteCheckApp.seite(box, function () { schliessen(); }, true, true)) { checkSeite = true; try { window.scrollTo(0, 0); } catch (e) { /* ohne Fenster */ } return; }
    }
    schliessen();
  }
  // „Später weitermachen“: sofort zu, gespeichert ist schon alles. Ob Angaben auch für den Check gelten, fragt SoLo später über dem Ergebnis (src/akte-check-app.js), nicht beim Aufhören
  function spaeter() { if (!offen() || bleibt()) return; if (antrag && antrag.paket && window.Spaeter && window.Spaeter.formulare && window.Spaeter.formulare()) benutzt(); schliessen(); if (ctx.spaeter) ctx.spaeter(); }
  function schliessen() {
    if (!offen()) return;
    zu(); if (ctx.geschlossen) ctx.geschlossen(); AkteCheckApp.nachAntrag(); var m = $('mappe'), app = $('app');
    if (mappeWar && m) { m.hidden = false; var b = m.querySelector('[data-aw-start="' + startId + '"]'); if (b) b.focus(); } else if (app && (!m || m.hidden)) app.classList.remove('pm');
    if (!mappeWar) { var z = von && von.isConnected && von !== document.body ? von : document.querySelector('#ant-' + startId + ' .ant-ausfuellen'); if (z) z.focus(); } // Fokus dorthin zurück, wo der Weg begann
    von = null; mappeWar = false; 
  }
  // Zurück-Knopf, Android-Taste, Wischen: erst eine Seite zurück, auf der ersten Seite und auf dem Paket schließen
  function zurueck() {
    if (!offen()) return;
    if (checkSeite) { schliessen(); return; }
    if (!antrag) { schliessen(); return; }
    if (bleibt()) return; if (neben) { neben(); return; }
    if (holSeite) { holSeite = false; liestGerade = false; lauf++; if (antrag.fragen && antrag.modul().nochmal()) return; geruest(); starten(); return; }
    if (antrag.modul().zurueck()) return;
    if (danach) { wechseln(danach); if (!antrag.paket) antrag.modul().gehe('paket'); return; }
    if (!ausWahl) { beenden(); return; }
    var war = antragId; antrag.modul().zuruecksetzen(); wahlSeite(war); // zurück zur Auswahl der Anträge
  }
  // Vorgangswechsel, Löschen, Ansichtswechsel: Blatt zu, Angaben und Vordrucke vergessen (gespeichert ist schon alles)
  // vordruckeBehalten: nur die Ansicht wechselt, der Vorgang bleibt
  function zuruecksetzen(vordruckeBehalten) {
    var war = offen(), app = $('app'), m = $('mappe'); mappeWar = false; zu(); if (!vordruckeBehalten) { da = {}; daVon = null; gemerkt = null; }
    if (war && app && (!m || m.hidden)) app.classList.remove('pm');
    if (war && vordruckeBehalten) AkteCheckApp.nachAntrag(); // nur die Ansicht wechselt: derselbe Vorgang
  }

  // ---------- Seite „Formulare vom Amt holen“ ----------
  function fehlend(namen) { return namen.filter(function (n, i) { return namen.indexOf(n) === i && !(daVon === vgId && da[n]); }); }
  // ---------- App: SoLo holt die leeren Formulare selbst beim Amt (Entscheidung David 25.12.2026) ----------
  // Quelle austauschbar: ctx.abruf = { hole(id) → Promise<{ bytes, von: 'netz' | 'geraet' }>, Fehler mit code NETZ | AMT; behalte(id) } (App: Plugin Vordruck, src/app.js). Browser: null → selbst laden und auswählen.
  // Mitgelieferte Vordrucke: DABEI (unten). id ist nur ein Kürzel; die Adressen kennt das Paket (abrufListe → scripts/build.js, vordruck-adressen.json).
  // Nie von selbst: erst Hinweis, dann Tippen. Unbekannte Fassung → nichts eintragen, auch nicht mit einer alten Datei vom Gerät.
  function abrufId(n, an) { an = an || antrag; if (!an.fragen) return AMT[n] ? 'JC-' + n : ''; var d = datei(n, wo(offeneAkte)); return d ? kuerzelVon(n, DATEIEN[n].indexOf(d)) : ''; }
  // ab: Neue Fassung unter derselben Adresse und mit denselben Feldern. Das andere Kürzel sorgt dafür, dass eine früher behaltene Datei nicht mehr einspringt, auch ohne Netz; SoLo holt einmal neu
  function kuerzelVon(n, i) { var x = DATEIEN[n][i]; return n + '#' + i + (x.ab ? '-' + x.ab : ''); }
  function abrufListe() { var l = {}; Object.keys(AMT).forEach(function (n) { l['JC-' + n] = AMT[n]; }); Object.keys(DATEIEN).forEach(function (n) { DATEIEN[n].forEach(function (x, i) { if (i && x.url) l[kuerzelVon(n, i)] = x.url; }); }); return l; }
  // Rechner, von dem ein Formular kommt, aus der festen Adresse abgeleitet: steht je Formular auf der Seite („von arbeitsagentur.de“)
  function rechner(url) { var m = /^https:\/\/(?:www\.)?([a-z0-9.-]+)\//i.exec(url || ''); return m ? m[1].toLowerCase().replace('xn--bafg-7qa', 'bafög') : ''; }
  function vonWo(n) { return rechner(antrag.amt ? antrag.amt(n) : AMT[n]); }
  function vordruckName(n) { return antrag.vordruck ? antrag.vordruck(n) : antrag.vordrucke[n]; }
  // Das Amt hat ein Formular geändert: nie eine Sackgasse. Weg 1: Antrag ohne Formular oder Blatt zum Abschreiben (src/antragsfragen.js), Weg 2: das leere Formular selbst ausfüllen. Die übrigen Formulare gehen weiter („Ohne die fehlenden weiter“)
  var GEAENDERT = 'Das Amt hat dieses Formular geändert. SoLo kann es noch nicht ausfüllen.';
  function leerLink(li, n) { var u = antrag.amt ? antrag.amt(n) : AMT[n], a; if (!u) return; a = el('a', 'aw-chip', 'Leeres Formular'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', vordruckName(n)[0] + ': Leeres Formular'); li.appendChild(a); }
  function geaendertWeg(platz, nummer) {
    var alt = platz.querySelector('.aw-ohne-form'); if (alt) alt.remove(); var b; if (!antrag.fragen) { // Jobcenter-Hauptantrag: Lese-Blatt mit allen Antworten
      b = knopf('aw-chip aw-ohne-form', 'Blatt zum Abschreiben', function () { if (nummer !== oeffnung || !gilt()) return; holSeite = false; liestGerade = false; lauf++; antrag.modul().gehe('paket'); leseblatt(true); }); platz.insertBefore(b, platz.children[1] || null);
      return 'Nimm das Blatt zum Abschreiben und fülle das leere Formular selbst aus. Deine Angaben sind gespeichert.';
    }
    b = knopf('aw-chip aw-ohne-form', 'Antrag ohne Formular', function () { if (nummer !== oeffnung) return; holSeite = false; liestGerade = false; lauf++; var m = antrag.modul(); if (!m.gehe('antrag:' + antrag.tabelle().antrag)) m.gehe('haushalt'); try { window.scrollTo(0, 0); } catch (e) { /* alte WebView */ } }); platz.insertBefore(b, platz.children[1] || null);
    return 'Nimm den Antrag ohne Formular oder fülle das leere Formular selbst aus. Deine Angaben sind gespeichert.';
  }
  function abrufSeite(alle, weiter) {
    holSeite = true; lauf++; box.textContent = ''; box.className = 'aw'; var nummer = oeffnung, stand1 = {};
    var h = el('h2', '', 'Formulare vom Amt holen'); h.tabIndex = -1; box.appendChild(h);
    box.appendChild(el('p', '', 'SoLo holt die leeren Original-Formulare ' + antrag.stelle + ' aus dem Internet und füllt sie auf deinem Gerät aus.'));
    var k = el('div', 'aw-karte'), ul = el('ul', 'aw-holen'); k.appendChild(ul); box.appendChild(k);
    box.appendChild(el('p', 'aw-klein aw-abruf-hinweis', 'Von deinen Angaben wird dabei nichts gesendet. Die genannten Internetseiten sehen nur die Internetadresse deines Geräts und welches Formular geholt wird.'));
    var m = el('p', 'aw-meldung'); m.setAttribute('role', 'status'); box.appendChild(m);
    var u = el('div', 'aw-unten'), los = knopf('aw-weiter', 'Antrag erstellen', abrufen), ohne = knopf('aw-chip aw-zwei', 'Ohne die fehlenden weiter', fertig), selbst = knopf('aw-link', 'Formulare selbst auswählen', function () { if (nummer === oeffnung) holen(alle, weiter, true); });
    u.appendChild(los); u.appendChild(ohne); u.appendChild(selbst); ohne.hidden = true; selbst.hidden = true; box.appendChild(u); // selbst auswählen erst, wenn das Holen nicht geklappt hat
    function fertig() { if (nummer !== oeffnung) return; holSeite = false; liestGerade = false; lauf++; weiter(); }
    var TEXT = { da: '✓ ist da', holt: 'wird geholt …', neu: GEAENDERT, AMT: 'Die Seite des Amts liefert das Formular gerade nicht.', NETZ: 'Keine Verbindung.' };
    function liste() {
      ul.textContent = '';
      alle.forEach(function (n) {
        var s = daVon === vgId && da[n] ? 'da' : stand1[n] || '', li = el('li', s === 'da' ? 'da' : ''), t = el('span', 'aw-holen-t'); li.setAttribute('data-aw-vordruck', n);
        t.appendChild(el('b', '', vordruckName(n)[0])); t.appendChild(el('span', 'aw-klein', TEXT[s] || vordruckName(n)[1])); if (vonWo(n)) t.appendChild(el('span', 'aw-klein aw-von', 'von ' + vonWo(n))); li.appendChild(t); if (s === 'neu') leerLink(li, n); ul.appendChild(li);
      });
    }
    function abrufen() {
      if (nummer !== oeffnung) return; var n = ++lauf, ok = function () { return n === lauf && nummer === oeffnung && holSeite && gilt(); }, werk = Promise.resolve().then(function () { return antrag.werkzeug(); });
      liestGerade = true; los.disabled = true; ohne.hidden = true; selbst.hidden = true; stand1 = {}; var ohneWerk = false; m.textContent = 'Einen Moment, SoLo holt die Formulare …';
      // Erst das Werkzeug zum Lesen, dann das Netz: Lädt es nicht, liegt das nicht am Amt
      werk.catch(function () { ohneWerk = true; }).then(function () { return ohneWerk ? null : fehlend(alle).reduce(function (vor, name) { return vor.then(function () {
        if (!ok()) return null; stand1[name] = 'holt'; liste(); var id = abrufId(name);
        return (id ? ctx.abruf.hole(id) : Promise.reject({ code: 'AMT' })).then(function (r) {
          return werk.then(function (L) { return antrag.pruefen(L, r.bytes); }).then(function (f) {
            if (!ok()) return; if (f.vordruck !== name) { stand1[name] = 'neu'; return; }
            da[name] = r.bytes; daVon = vgId; stand1[name] = 'da'; if (r.von === 'netz') ctx.abruf.behalte(id); // auf dem Gerät behalten: beim nächsten Mal auch ohne Netz
          });
        }).catch(function (e) { if (ok()) stand1[name] = e && e.code === 'NETZ' ? 'NETZ' : 'AMT'; });
      }); }, Promise.resolve()); }).then(function () {
        if (!ok()) return; liestGerade = false; liste(); var f = fehlend(alle); if (!f.length) { fertig(); return; }
        var neu = f.filter(function (x) { return stand1[x] === 'neu'; }).length, netz = f.some(function (x) { return stand1[x] === 'NETZ'; });
        m.textContent = ohneWerk ? 'SoLo konnte das Programm zum Ausfüllen nicht starten. Am Amt liegt es nicht. Schließe SoLo, öffne es neu und versuch es noch einmal. Deine Angaben sind gespeichert.'
          : netz ? 'Dein Gerät hat gerade keine Verbindung zum Amt. Prüfe das Internet und versuch es noch einmal. Deine Angaben sind gespeichert.'
          : neu ? geaendertWeg(u, nummer) : 'Das Amt liefert ein Formular gerade nicht. Versuch es später noch einmal oder wähle die Datei selbst aus.';
        los.disabled = false; los.textContent = 'Noch einmal versuchen'; ohne.hidden = f.length === alle.length; selbst.hidden = ohneWerk || neu === f.length; try { m.scrollIntoView({ block: 'nearest' }); } catch (e) { /* alte WebView */ }
      });
    }
    liste(); h.focus({ preventScroll: true }); try { window.scrollTo(0, 0); } catch (e) { /* alte WebView */ } return null;
  }
  // ---------- Mitgelieferte Vordrucke (Bauschalter VORDRUCKE_MITLIEFERN in scripts/build.js, Standard aus; Auftrag David 25.12.2026) ----------
  // DABEI: Kürzel wie abrufId → [Datei, Prüfwert sha256-…, Abrufdatum, gilt bis]; nach „gilt bis“ nimmt SoLo die Datei nicht mehr (sie kann veraltet sein); null = aus, dann ist alles wie ohne diesen Abschnitt. Datei liegt neben der App in vordrucke/ und wird erst jetzt geladen,
  // oder steckt als Datenblock solo-vordruck-<Datei> in der Seite. Fehlt sie, ist sie verändert oder unbekannt: der Weg ohne mitgelieferte Dateien.
  var DABEI = /*VORDRUCKE-DABEI*/ null;
  var ANSICHT = /*ANSICHT*/ true; // „Formular ansehen“ (src/formular-ansicht.js) an oder aus
  // Welches Feld gehört zu welchem Eintrag? Tabelle der Fassung; null: Der Eintrag nennt das Feld selbst (Jobcenter)
  function feldTabelle(id, roh, w) { var an = ANTRAEGE[id]; if (id === 'ggeld' || !an.fassungen) return Promise.resolve(null); return WohngeldAntrag.lesen(w.P, roh, an.fassungen()).then(function (r) { try { r.doc.destroy(); } catch (e) { /* schon zu */ } return Object.assign({}, (r.fassung || {}).kopf, (r.fassung || {}).felder); }); }
  function dabeiGilt(id) { var d = DABEI[id]; return !!d && heute() <= d[3] && Date.parse(d[2]) - Date.parse(heute()) <= 864e5; } // Gerätedatum mehr als einen Tag vor dem Abruf: Uhr falsch, dann ist „gilt bis“ nichts wert
  function mitgeliefert(id) {
    var d = DABEI[id], el1 = d && document.getElementById('solo-vordruck-' + d[0]); if (!d) return Promise.resolve(null);
    if (el1) return Promise.resolve().then(function () { var s = atob(JSON.parse(el1.textContent)), z = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) z[i] = s.charCodeAt(i); return z; });
    return fetch('vordrucke/' + d[0], { integrity: d[1] }).then(function (r) { if (!r.ok) throw new Error('vordruck'); return r.arrayBuffer(); }).then(function (b) { return new Uint8Array(b); });
  }
  function ausPaket(namen, weiter) {
    var liste = fehlend(namen).filter(function (n) { return dabeiGilt(abrufId(n)); }), nummer = oeffnung;
    if (!liste.length) return holen(namen, weiter, false, true);
    holSeite = true; liestGerade = true; var n = ++lauf, ok = function () { return n === lauf && nummer === oeffnung && holSeite && gilt(); };
    box.textContent = ''; box.className = 'aw'; var h = el('h2', '', 'Formulare werden vorbereitet'); h.tabIndex = -1; box.appendChild(h);
    var m = el('p', 'aw-meldung', 'Einen Moment, SoLo füllt die Formulare auf deinem Gerät aus. Deine Angaben werden nicht gesendet.'); m.setAttribute('role', 'status'); box.appendChild(m);
    h.focus({ preventScroll: true }); try { window.scrollTo(0, 0); } catch (e) { /* alte WebView */ }
    var weg = function () { if (ok()) { holSeite = false; liestGerade = false; lauf++; holen(namen, weiter, false, true); } };
    Promise.resolve().then(function () { return antrag.werkzeug(); }).then(function (L) {
      return liste.reduce(function (vor, name) { return vor.then(function () {
        if (!ok()) return null;
        return mitgeliefert(abrufId(name)).then(function (b) { return b && antrag.pruefen(L, b).then(function (f) { if (ok() && f.vordruck === name) { da[name] = b; daVon = vgId; } }); }).catch(function () { /* dieses Formular holt die Person selbst */ });
      }); }, Promise.resolve());
    }).then(weg, weg);
    return null;
  }
  function holen(namen, weiter, selbst, ohnePaket) {
    if (!fehlend(namen).length) return weiter();
    if (DABEI && !selbst && !ohnePaket) return ausPaket(namen, weiter);
    if (ctx.abruf && !selbst && !(antrag.nurSeite && namen.some(antrag.nurSeite))) return abrufSeite(namen.filter(function (n, i) { return namen.indexOf(n) === i; }), weiter);
    var alle = namen.filter(function (n, i) { return namen.indexOf(n) === i; });
    var name = vordruckName;
    holSeite = true; lauf++; box.textContent = ''; box.className = 'aw';
    var h = el('h2', '', 'Formulare vom Amt holen'); h.tabIndex = -1; box.appendChild(h);
    box.appendChild(el('p', '', 'SoLo füllt die Original-Formulare ' + antrag.stelle + ' aus. Danach geht es von selbst weiter.'));
    var k1 = el('div', 'aw-karte'); k1.appendChild(el('h3', '', '1. Leere Formulare herunterladen')); var ul = el('ul', 'aw-holen'); k1.appendChild(ul); box.appendChild(k1);
    var k2 = el('div', 'aw-karte'); k2.className += ' aw-ablage'; k2.appendChild(el('h3', '', '2. Hier auswählen')); k2.appendChild(el('p', 'aw-klein', 'Alle auf einmal, die Reihenfolge ist egal. SoLo erkennt jedes Formular. Meist liegen sie im Ordner „Downloads“.' + (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches ? ' Du kannst sie auch hierher ziehen.' : '')));
    var inp = el('input', 'vh'); inp.type = 'file'; inp.id = 'awDateien'; inp.multiple = true; inp.accept = 'application/pdf,.pdf'; inp.tabIndex = -1; inp.setAttribute('aria-hidden', 'true');
    k2.appendChild(inp); k2.appendChild(knopf('aw-chip aw-dateien', 'Dateien auswählen', function () { inp.value = ''; inp.click(); })); box.appendChild(k2);
    var m = el('p', 'aw-meldung'); m.setAttribute('role', 'status'); box.appendChild(m);
    var u = el('div', 'aw-unten'), nummer = oeffnung, los = knopf('aw-weiter', '', function () { if (nummer !== oeffnung) return; holSeite = false; liestGerade = false; lauf++; weiter(); }); u.appendChild(los); box.appendChild(u);
    var neu = {}, liste = function () {
      ul.textContent = '';
      alle.forEach(function (n) {
        var li = el('li', da[n] ? 'da' : ''), t = el('span', 'aw-holen-t'); li.setAttribute('data-aw-vordruck', n);
        t.appendChild(el('b', '', name(n)[0])); t.appendChild(el('span', 'aw-klein', neu[n] && !da[n] ? 'Das Amt hat dieses Formular geändert, oder die Datei ist alt. SoLo kann sie nicht ausfüllen.' : da[n] ? (DABEI ? '✓ ist da' : '✓ ausgewählt') : name(n)[1])); li.appendChild(t);
        if (!da[n]) { var ns = antrag.nurSeite && antrag.nurSeite(n), a = el('a', 'aw-chip', ns ? 'Zur Seite des Amts' : 'Herunterladen'); a.href = antrag.amt ? antrag.amt(n) : AMT[n]; a.target = '_blank'; a.rel = 'noopener'; a.setAttribute('aria-label', name(n)[0] + (ns ? ': zur Seite des Amts' : ' herunterladen')); if (ns) t.appendChild(el('span', 'aw-klein', 'Such dort „Wohngeldantrag für den Mietzuschuss“ und lade ihn herunter.')); li.appendChild(a); }
        ul.appendChild(li);
      });
      var f = fehlend(alle).length; los.hidden = f === alle.length; los.textContent = f ? 'Ohne die fehlenden weiter' : 'Jetzt ausfüllen';
      return f;
    };
    liste();
    inp.addEventListener('change', function () {
      lesen([].slice.call(inp.files || []));
    });
    // Dateien hineinziehen (PC): dieselbe Prüfung. Daneben abgelegt soll der Browser die Datei nicht statt SoLo öffnen
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(function (y) { k2.addEventListener(y, function (e) { e.preventDefault(); e.stopPropagation(); k2.classList.toggle('drueber', y === 'dragenter' || y === 'dragover'); if (y === 'drop' && nummer === oeffnung && holSeite) lesen([].slice.call((e.dataTransfer || {}).files || [])); }); });
    ['dragover', 'drop'].forEach(function (y) { [k1, u].forEach(function (z) { z.addEventListener(y, function (e) { e.preventDefault(); }); }); });
    function lesen(fl) {
      if (!fl.length) return;
      var n = ++lauf, ok = function () { return n === lauf && holSeite && gilt(); }, nicht = [], unnoetig = [], neue = false; m.textContent = 'Die Dateien werden geprüft …'; liestGerade = true;
      antrag.werkzeug().then(function (L) {
        return fl.reduce(function (vor, f) { return vor.then(function () {
          if (!ok()) return null;
          if (f.size > MAX) { nicht.push('„' + f.name + '“ ist zu groß.'); return null; }
          return bytes(f).then(function (b) { return antrag.pruefen(L, b).then(function (r) {
            if (!ok()) return;
            if (r.grund === 'neu' && alle.indexOf(r.fuer) >= 0) { neu[r.fuer] = true; neue = true; return; }
            if (r.grund === 'fremd' || r.grund === 'neu') nicht.push('„' + f.name + '“ kennt SoLo nicht. Vielleicht ist es ein anderes Formular oder eine neue Fassung.');
            else if (r.grund) nicht.push('„' + f.name + '“ ist schon ausgefüllt. Lade das leere Formular noch einmal herunter.');
            else if (alle.indexOf(r.vordruck) < 0) unnoetig.push(name(r.vordruck)[0]);
            else da[r.vordruck] = b;
          }); }).catch(function () { nicht.push('„' + f.name + '“ lässt sich nicht öffnen.'); }); /* auch wenn erst die Prüfung scheitert (kein PDF, beschädigt, mit Passwort): Die übrigen Dateien zählen trotzdem (Fund 29.12.2026, Test [antragsweg-dateien]) */
        }); }, Promise.resolve());
      }).then(function () {
        if (!ok()) return; liestGerade = false; var f = liste();
        m.textContent = (f ? (f === 1 ? 'Ein Formular fehlt noch.' : f + ' Formulare fehlen noch.') : 'Alle Formulare sind da.') + (nicht.length ? ' ' + nicht.join(' ') : '') + (unnoetig.length ? ' Für deinen Haushalt nicht nötig: ' + unnoetig.join(', ') + '.' : ''); var wp = box.querySelector('.aw-weg-text'); if (wp) wp.remove(); if (neue && f) { wp = el('p', 'aw-weg-text', geaendertWeg(u, nummer)); box.insertBefore(wp, u); }
        if (!f && !nicht.length) { los.click(); return; } // alles da: ohne weiteren Knopf ausfüllen
        if (!f) los.focus({ preventScroll: true });
        try { m.scrollIntoView({ block: 'nearest' }); } catch (e) { /* alte WebView */ }
      }, function () { if (!ok()) return; liestGerade = false; m.textContent = 'SoLo konnte das Programm zum Ausfüllen nicht starten. Am Amt liegt es nicht. Schließe SoLo, öffne es neu und versuch es noch einmal. Deine Angaben sind gespeichert.'; });
    }
    h.focus({ preventScroll: true }); try { window.scrollTo(0, 0); } catch (e) { /* alte WebView */ }
    return null;
  }
  function bytes(f) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(new Uint8Array(r.result)); }; r.onerror = function () { rej(new Error('lesen')); }; r.readAsArrayBuffer(f); }); }

  function init(c) { ctx = c; AkteCheckApp.init(Object.assign({ an: function () { return !!c.akteCheck; }, vorgang: c.vorgang, laden: c.laden, schreiben: c.schreiben, lang: c.lang, tag: heute, frage: frageImAntrag }, c.akteCheck)); }
  function text() { return ctx ? ctx.t('ant.ausfuellen') : ''; }
  // Sprachwechsel: Kopf und Hinweis neu, die Seite bleibt dieselbe (alles ist gespeichert)
  function sprache() { if (!offen()) return; if (!gilt()) { zuruecksetzen(); return; } if (holSeite || neben || checkSeite) { nurSprache(); return; } if (!antrag) { wahlSeite(); return; } var w = antrag.modul(), s = w.seite(), m = w.merken ? w.merken() : null; geruest(); starten(); if (m) w.wieder(m); else if (s && s !== w.seite()) w.gehe(s); }
  function platzZu(nurLesen) { if (!platzAn || offen()) return; if (nurLesen !== true) formularPruefen(); platzAn = false; FragenBekannt.quellen(null); oeffnung++; vgId = null; offeneAkte = null; box = null; Antragsfragen.zuruecksetzen(); } // Arbeitsplatz verlassen: Angefangenes bleibt als Entwurf
  return { abgabeStelle: abgabeStelle, checkFaellig: function () { return !!ctx && !!ctx.vorgang() && AkteCheckApp.stand().faellig; }, veraltet: veraltet, platz: platz, offeneFragen: offeneFragen, platzZu: platzZu, tabelleKann: tabelleKann, init: init, text: text, oeffnen: oeffnen, formulare: formulare, merken: merken, wieder: wieder, schliessen: schliessen, zurueck: zurueck, zuruecksetzen: zuruecksetzen, offen: offen, offenId: function () { return offen() ? antragId || (antrag && antrag.paket ? 'formulare' : 'wahl') : ''; }, liest: function () { return liestGerade; }, bleibt: bleibt, kann: function (id) { return Object.prototype.hasOwnProperty.call(ANTRAEGE, id) || Object.prototype.hasOwnProperty.call(AUCH, id); }, alle: function () { return Object.keys(ANTRAEGE).filter(function (id) { return !zusatz(id); }); }, auswahl: function () { return Object.keys(ANTRAEGE); }, ANTRAEGE: ANTRAEGE, DATEIEN: DATEIEN, abrufListe: abrufListe, rechner: rechner, sprache: sprache, karte: function (ziel) { var A = window.AntragswegApp; if (ctx && ziel) FormulareEinstieg.zeichnen(ctx, A.kann); AkteCheckApp.karte(ziel); } };
})();
