// Prozesskette „Schreiben“ [kette-widerspruch] (Mutationstest Abläufe, Issue #357, 14.12.2026): Die Schreiben, die SoLo am Ende der Bescheid- und
// Gutachten-Prüfung baut (erweiterungen/widerspruch.js), über alle Kombinationen der Eingaben: Art des Bescheids, Überprüfungsantrag / hilfsweise
// § 44 SGB X, fristwahrend (Privatansicht), Begründungspunkte (keine, leere, mehrere), Absender und Stelle (ganz, teilweise, fehlend), Vertretung
// (Bevollmächtigte/Betreuer), Akteneinsicht, Unterlagen nachreichen, Pflege-Module und Gesamtpunkte. Geprüft wird der fertige Text gegen die
// festgelegten Regeln (Kommentare in erweiterungen/widerspruch.js, Rechtsprüfungen 21.11./02.12./13.12.2026), nicht gegen den Code.
// Fehlerarten (Überlebende des Mutationstests): falscher Platzhalter trotz Anschrift [wid-anschrift], „null“/„undefined“ im Text [wid-luecke],
// Antrag fehlt oder steht doppelt [wid-antrag], falsche Begründungsart (erfundener Grund) [wid-grund]. Dazu die Kette über die Oberfläche
// (gebaute App SoLo Start, JSDOM): Pflege-Beratungsliste ohne festgestellten Pflegegrad nennt keinen Pflegegrad [wid-pg-leer].
// Aufruf: node test/test-kette-widerspruch.js
'use strict';
const path = require('path');
const fs = require('fs');
const vm = require('vm');
const K = require('./kette-hilfe.js');
const { ck, ende } = K.pruefer('kette-widerspruch');
// Modul aus der gebauten Start-Fassung (dist) holen: so prüft der Test genau den ausgelieferten Code. Fallback: Quelltext.
function ladeModul() {
  if (process.env.KETTE_WID_DATEI) { const c = {}; vm.createContext(c); vm.runInContext(fs.readFileSync(process.env.KETTE_WID_DATEI, 'utf8').replace(/if \(typeof module[\s\S]*$/, '') + '\n;this.Widerspruch = Widerspruch;', c); return c.Widerspruch; } // nur zum schnellen Nachstellen einzelner Fehler
  const roh = K.roh('start');
  const m = /const Widerspruch = \(function \(\) \{[\s\S]*?\n\}\)\(\);/.exec(roh);
  const code = m ? m[0] : fs.readFileSync(path.join(__dirname, '..', 'erweiterungen', 'widerspruch.js'), 'utf8').replace(/if \(typeof module[\s\S]*$/, '');
  const ctx = {}; vm.createContext(ctx); vm.runInContext(code + '\n;this.Widerspruch = Widerspruch;', ctx);
  return ctx.Widerspruch;
}
const W = ladeModul();
ck('Schreiben-Modul in der gebauten Start-Fassung gefunden', !!W && typeof W.text === 'function');

const LUECKE = /\b(undefined|null|NaN)\b|\[object /;
const WAS = { pflege: 'Bescheid über die Feststellung des Pflegegrades', wohngeld: 'Wohngeldbescheid', kiz: 'Bescheid über den Kinderzuschlag', gsa: 'Bescheid über Leistungen der Grundsicherung im Alter und bei Erwerbsminderung', sgb2: 'Bescheid über Leistungen zur Sicherung des Lebensunterhalts (Grundsicherungsgeld)' };
const NUMMER = { pflege: 'Versichertennummer', wohngeld: 'Wohngeldnummer / Aktenzeichen', kiz: 'Kindergeldnummer', gsa: 'Aktenzeichen', sgb2: 'Nummer der Bedarfsgemeinschaft / Aktenzeichen' };
const ABS = { ganz: { name: 'Anna Muster', strasse: 'Hauptstr. 1', ort: '91054 Erlangen' }, teil: { name: 'Anna Muster' }, ohneOrt: { name: 'Anna Muster', strasse: 'Hauptstr. 1' }, leer: {}, fehlt: undefined };
const STELLE = { ganz: { name: 'Jobcenter Erlangen', strasse: 'Postfach 1', ort: '91052 Erlangen' }, name: { name: 'Familienkasse' }, leer: {}, fehlt: undefined };
const VERTR = { nein: undefined, person: { person: 'Max Muster, geb. 01.02.1940' }, leer: { person: '  ' } };
const PUNKTE = { keine: [], leer: ['', '  ', null], zwei: ['Miete zu niedrig (§ 22 SGB II): 100 €', 'Mehrbedarf fehlt'] };
const blockText = (o, platz) => { const t = [o && o.name, o && o.strasse, o && o.ort].filter(Boolean).join('\n'); return t || platz; };

let n = 0, fehler = 0;
const merke = (name, ok, info) => { n++; if (!ok) { fehler++; if (fehler <= 25) ck(name, false, info); } };

// ---------- Widerspruch / Überprüfungsantrag ----------
for (const art of Object.keys(WAS)) for (const ue of [false, true]) for (const hw of [false, true]) for (const fw of [false, true])
  for (const pk of Object.keys(PUNKTE)) for (const ak of Object.keys(ABS)) for (const sk of Object.keys(STELLE)) for (const vk of Object.keys(VERTR)) {
    if ((ak !== 'ganz' && sk !== 'ganz') || (vk !== 'nein' && ak !== 'ganz')) continue; // Anschrift- und Vertretungsfälle je einzeln, sonst zu viele
    for (const extra of [{}, { akteneinsicht: true, unterlagenNachreichen: true, zeichen: 'BG-123' }]) {
      // Pflege voll (Module, Gesamtpunkte, eigene Rechnung) oder karg (Pflegegrad 0, kein Ziel, keine Module/Gesamtpunkte)
      const karg = !!extra.zeichen;
      const pflege = art !== 'pflege' ? undefined : karg ? { pgBescheid: 0, pgZiel: null, module: [] } : { pgBescheid: 2, pgZiel: 3, module: [{ modul: 1, name: 'Mobilität', gutachten: '2,50', eigen: '5,00' }], gesamt: { gutachten: 30, eigen: 50 }, gesamtGutachten: 35, gesamtBerechnet: 30 };
      const w = Object.assign({ art, absender: ABS[ak], stelle: STELLE[sk], vertreten: VERTR[vk], bescheidDatum: '2026-11-03', heute: '2026-12-14', punkte: PUNKTE[pk], ueberpruefung: ue, hilfsweise44: hw, fristwahrend: fw, pflege }, extra);
      const t = W.text(w), z = t.split('\n');
      const F = `[${art}|ue ${+ue}|hw ${+hw}|fw ${+fw}|${pk}|abs ${ak}|stelle ${sk}|vertr ${vk}|${extra.zeichen ? 'extra' : 'ohne'}]`;
      merke('[wid-luecke] kein undefined/null/NaN im Schreiben ' + F, !LUECKE.test(t), t);
      // Absender und Stelle oben, sonst Platzhalter [wid-anschrift]
      const abs = blockText(ABS[ak], '[Name, Anschrift]'), st = blockText(STELLE[sk], '[Stelle, Anschrift]');
      merke('[wid-anschrift] Absender oben, Platzhalter nur ohne Angaben ' + F, t.startsWith(abs + '\n\n' + st + '\n\n'), z.slice(0, 8));
      const ortZ = ABS[ak] && ABS[ak].ort ? 'Erlangen, 14.12.2026' : '14.12.2026';
      merke('Ort (ohne Postleitzahl) und Datum ' + F, t.includes('\n\n' + ortZ + '\n\n'), ortZ);
      const betreff = ue ? `Antrag auf Überprüfung nach § 44 SGB X: ${WAS[art]} vom 03.11.2026` : `Widerspruch gegen den ${WAS[art]} vom 03.11.2026${hw ? ', hilfsweise Antrag auf Überprüfung nach § 44 SGB X' : ''}`;
      merke('Betreff je Art und Frist ' + F, z.includes(betreff), betreff);
      const vp = VERTR[vk] ? (VERTR[vk].person.trim() || '[Name und Geburtsdatum der gepflegten Person]') : '';
      merke('Vertretung: Kopfzeile, „im Namen von“, Anlage, „für …“ unter der Unterschrift ' + F,
        vp ? (z.includes('Versicherte Person: ' + vp) && t.includes(' im Namen von ' + vp) && t.includes('Anlage: Kopie der Vollmacht') && z[z.length - 1] === 'für ' + vp && z[z.length - 2] === 'Anna Muster')
          : (!t.includes('Versicherte Person') && !t.includes('im Namen von') && !t.includes('Anlage:')), z.slice(-4));
      merke('Nummer je Art nur mit Nummer ' + F, extra.zeichen ? z.includes(NUMMER[art] + ': BG-123') : !t.includes(': BG-123'));
      merke('Einleitung ' + F, ue ? t.includes(`ich beantrage${vp ? ' im Namen von ' + vp : ''}, den Bescheid vom 03.11.2026 zu überprüfen (§ 44 SGB X).`) : t.includes(`hiermit lege ich${vp ? ' im Namen von ' + vp : ''} Widerspruch gegen den oben genannten Bescheid ein.`));
      merke('hilfsweise § 44 nur beim Widerspruch ' + F, t.includes('beantrage ich hilfsweise die Überprüfung') === (hw && !ue));
      // Begründung [wid-grund]
      const echte = PUNKTE[pk].filter((p) => String(p == null ? '' : p).trim());
      const leer = !echte.length, fwEff = fw || (art === 'pflege' && leer), ohne = (art !== 'pflege' || fwEff) && leer;
      let grund;
      if (ohne && fwEff) grund = 'Die Begründung reiche ich nach.';
      else if (ohne) grund = ue ? 'Begründung: Die Begründung reiche ich nach, sobald ich den Bescheid vollständig prüfen konnte.' : 'Die Begründung reiche ich nach, sobald ich den Bescheid vollständig prüfen konnte.';
      else if (art === 'pflege') grund = 'Begründung: Folgende Kriterien sind im Gutachten zu niedrig bewertet:';
      else grund = 'Begründung: Die Leistungen sind zu niedrig festgesetzt. Insbesondere:';
      merke('[wid-grund] Begründung passt zu Punkten und Ansicht ' + F, z.includes(grund) && ['Die Begründung reiche ich nach.', 'Begründung: Folgende Kriterien sind im Gutachten zu niedrig bewertet:', 'Begründung: Die Leistungen sind zu niedrig festgesetzt. Insbesondere:'].filter((x) => x !== grund && z.includes(x)).length === 0, grund);
      merke('[wid-grund] Punkte nummeriert, leere weggelassen ' + F, echte.every((p, i) => z.includes(`${i + 1}. ${p}`)) && !z.includes(`${echte.length + 1}. `) && !z.some((x) => /^\d+\. *$/.test(x)));
      const pflegeVoll = art === 'pflege' && !leer;
      merke('Pflege: Pflegegrad-Satz (0 = kein Pflegegrad), Ziel und Module nur mit Begründung und Angaben ' + F, pflegeVoll === t.includes('Festgestellt wurde ' + (karg ? 'kein Pflegegrad' : 'Pflegegrad 2') + '.') && (pflegeVoll && !karg) === t.includes('Ich beantrage die Feststellung von Pflegegrad') && (pflegeVoll && !karg) === t.includes('Zusammengefasst nach Modulen') && (pflegeVoll && !karg) === z.includes('- Modul 1 (Mobilität): 2,50 / 5,00') && (pflegeVoll && !karg) === z.includes('Gesamtpunkte: 30 / 50'));
      merke('Pflege: eigene Rechnung der Gesamtpunkte nur mit Begründung und beiden Zahlen ' + F, (pflegeVoll && !karg) === t.includes('Im Gutachten ist eine Gesamtpunktzahl von 35 angegeben.') && !(karg && t.includes('Gesamtpunktzahl')));
      // Antrag am Ende [wid-antrag]
      const begut = t.includes('Ich bitte um eine erneute Begutachtung, möglichst im häuslichen Umfeld');
      const aufheben = t.includes('Ich beantrage, den Bescheid aufzuheben') || t.includes('Ich beantrage, den Bescheid zurückzunehmen, soweit er rechtswidrig ist');
      const antragErw = !(ohne && fwEff);
      merke('[wid-antrag] Antrag (Begutachtung bzw. Aufhebung/Nachzahlung) genau dann, wenn nicht nur fristwahrend ' + F,
        art === 'pflege' ? (begut === antragErw && !aufheben) : (aufheben === antragErw && !begut), { begut, aufheben, antragErw });
      if (aufheben) merke('[wid-antrag] Überprüfung: zurücknehmen und nachzahlen, Widerspruch: aufheben ' + F, t.includes('Ich beantrage, den Bescheid zurückzunehmen') === ue);
      merke('Akteneinsicht nur auf Wunsch ' + F, t.includes('Zugleich beantrage ich Akteneinsicht (§ 25 SGB X)') === !!extra.akteneinsicht);
      merke('„Begründung reiche ich nach“ (Unterlagen) nur auf Wunsch und mit Begründung ' + F, t.includes('Eine ausführliche Begründung und weitere Unterlagen reiche ich nach.') === (!!extra.unterlagenNachreichen && !ohne));
      merke('Eingangsbestätigung je Art ' + F, z.includes(ue ? 'Bitte bestätigen Sie mir den Eingang dieses Antrags.' : 'Bitte bestätigen Sie mir den Eingang dieses Widerspruchs.'));
      const unterschrift = ABS[ak] && ABS[ak].name ? 'Anna Muster' : '[Unterschrift]';
      merke('Unterschrift: Name oder Platzhalter ' + F, z[z.length - (vp ? 2 : 1)] === unterschrift && z[z.length - (vp ? 3 : 2)] === '________________________________');
    }
  }
ck('[wid-*] Widerspruch/Überprüfungsantrag: alle Kombinationen bestanden (' + n + ' Prüfungen)', fehler === 0, fehler + ' Fehler');

// ---------- Antrag auf Höherstufung ----------
n = 0; fehler = 0;
for (const nur of [false, true]) for (const ak of Object.keys(ABS)) for (const sk of Object.keys(STELLE)) for (const vk of Object.keys(VERTR)) for (const pg of [3, 0, '', null, undefined]) for (const seit of ['', '2025-05-02']) for (const arzt of [false, true]) {
  if ((ak !== 'ganz' && sk !== 'ganz') || (vk !== 'nein' && ak !== 'ganz')) continue;
  const punkte = ['Mobilität: schlechter', '', 'Selbstversorgung: schlechter'];
  const t = W.hoeherstufung({ absender: ABS[ak], stelle: STELLE[sk], vertreten: VERTR[vk], zeichen: ak === 'ganz' ? 'V123' : '', heute: '2026-12-14', pgJetzt: pg, seit, punkte, arzt, nurAntrag: nur });
  const z = t.split('\n');
  const F = `[nur ${+nur}|abs ${ak}|stelle ${sk}|vertr ${vk}|pg ${pg}|seit ${seit || '-'}|arzt ${+arzt}]`;
  merke('[wid-luecke] Höherstufung ohne undefined/null ' + F, !LUECKE.test(t), t);
  merke('[wid-anschrift] Höherstufung: Absender und Pflegekasse oben, Platzhalter nur ohne Angaben ' + F, t.startsWith(blockText(ABS[ak], '[Name, Anschrift]') + '\n\n' + blockText(STELLE[sk], '[Pflegekasse, Anschrift]') + '\n\n'), z.slice(0, 8));
  merke('Höherstufung: Betreff, Versichertennummer ' + F, z.includes('Antrag auf Höherstufung des Pflegegrades') && (ak === 'ganz') === z.includes('Versichertennummer: V123'));
  const vp = VERTR[vk] ? (VERTR[vk].person.trim() || '[Name und Geburtsdatum der gepflegten Person]') : '';
  if (nur) merke('Höherstufung (nur Antrag): ohne Punkte, ohne Pflegegrad, mit Datum der letzten Begutachtung ' + F,
    t.includes(`ich beantrage${vp ? ' im Namen von ' + vp : ''} die Höherstufung des Pflegegrades und dafür eine erneute Begutachtung.`) && t.includes(' Die letzte Begutachtung war am 02.05.2025.') === !!seit && !t.includes('Folgendes hat sich verändert') && !t.includes('Mobilität') && !t.includes('Ärztliche Unterlagen'));
  else {
    const pgT = pg != null && pg !== '' ? String(pg) : '…';
    merke('Höherstufung: Pflegegrad (0 = kein Pflegegrad, leer → …), Begutachtungsdatum, Punkte ohne leere, Arzt nur auf Wunsch ' + F,
      t.includes(`derzeit ist ${pgT === '0' ? 'kein Pflegegrad' : 'Pflegegrad ' + pgT} festgestellt${seit ? ' (Begutachtung vom 02.05.2025)' : ''}. Seitdem`) && t.includes(`Ich beantrage deshalb${vp ? ' im Namen von ' + vp : ''} die erneute Begutachtung`) &&
      z.includes('1. Mobilität: schlechter') && z.includes('2. Selbstversorgung: schlechter') && !z.includes('3. ') && t.includes('Ärztliche Unterlagen zu den Veränderungen') === arzt, z);
  }
  merke('Höherstufung: Vertretung (Kopf, Anlage, „für …“) ' + F, vp ? (z.includes('Versicherte Person: ' + vp) && t.includes('Anlage: Kopie der Vollmacht') && z[z.length - 1] === 'für ' + vp) : !t.includes('Versicherte Person'));
  merke('Höherstufung: Unterschrift ' + F, z[z.length - (vp ? 2 : 1)] === (ABS[ak] && ABS[ak].name ? 'Anna Muster' : '[Unterschrift]'));
}
ck('[wid-*] Höherstufung: alle Kombinationen bestanden (' + n + ' Prüfungen)', fehler === 0, fehler + ' Fehler');

// ---------- Listen für die Beratung ----------
n = 0; fehler = 0;
const eur = (x) => x.toFixed(2).replace('.', ',') + ' €';
for (const art of ['pflege', 'wohngeld', 'kiz', 'gsa', 'sgb2', 'unbekannt']) for (const mitPosten of [false, true]) for (const mitAlle of [false, true]) for (const gr of ['', 'Grenzen: Stand 2026']) {
  const posten = mitPosten ? [{ name: 'Miete', bescheid: 400, erwartet: 500, recht: '§ 22 SGB II', eigen: true }, { name: 'Regelbedarf', bescheid: null, erwartet: 563, erwartetAlt: 506 }, { name: 'Mehrbedarf', bescheid: 0, erwartet: 10 }] : [];
  const t = W.beratungsliste({ art, bescheidDatum: '2026-11-03', heute: '2026-12-14', posten, alle: mitAlle ? posten.concat([{ name: 'Heizung', bescheid: 80, erwartet: 80 }]) : [], grenzen: gr, eur });
  const F = `[${art}|posten ${+mitPosten}|alle ${+mitAlle}|grenzen ${gr ? 1 : 0}]`;
  const was = { pflege: 'Pflegegrad', wohngeld: 'Wohngeld', kiz: 'Kinderzuschlag', gsa: 'Grundsicherung im Alter und bei Erwerbsminderung', sgb2: 'Grundsicherungsgeld (Jobcenter)' }[art] || 'Bescheid';
  merke('Beratungsliste: Kopf je Art ' + F, t.includes(`Bescheid: ${was}, vom 03.11.2026`) && t.includes('Erstellt mit SoLo am 14.12.2026') && !LUECKE.test(t), t);
  merke('Beratungsliste: Abweichungen bzw. „keine gefunden“ ' + F, mitPosten ? (t.includes('1. Miete: im Bescheid 400,00 €, meine Angabe 500,00 € (§ 22 SGB II)') && t.includes('2. Regelbedarf: im Bescheid nicht eingetragen, allgemeine Rechnung 563,00 € oder 506,00 €') && t.includes('3. Mehrbedarf: im Bescheid 0,00 €, allgemeine Rechnung 10,00 €') && !t.includes('keine Abweichung')) : t.includes('SoLo hat keine Abweichung von der allgemeinen Rechnung gefunden.'), t);
  merke('Beratungsliste: alle Posten nur auf Wunsch, Grenzen nur mit Text ' + F, t.includes('Alle verglichenen Posten:') === mitAlle && t.includes('Grenzen: Stand 2026') === !!gr);
}
for (const hoeher of [false, true]) for (const pg of [2, 0, '', null, undefined]) for (const app of ['solo', 'pflege', undefined]) for (const mitPosten of [false, true]) {
  const t = W.beratungslistePflege({ app, hoeher, datum: '2026-10-01', heute: '2026-12-14', pg, posten: mitPosten ? [{ name: '4.1 Waschen', gutachten: 'selbständig', eigen: 'unselbständig', alltag: 'braucht Hilfe' }, { name: '1.1 Treppe', gutachten: null, eigen: 'überwiegend unselbständig' }] : [] });
  const F = `[hoeher ${+hoeher}|pg ${pg}|app ${app}|posten ${+mitPosten}]`;
  merke('[wid-pg-leer] Pflege-Beratungsliste: „Festgestellt: Pflegegrad“ nur mit Pflegegrad (auch 0), nie „null“ ' + F, !LUECKE.test(t) && t.includes('Festgestellt: Pflegegrad') === (pg != null && pg !== '') && (pg == null || pg === '' || t.includes('Festgestellt: Pflegegrad ' + pg)), t);
  merke('Pflege-Beratungsliste: Titel, Datum, App-Name ' + F, t.startsWith('Das sollte eine Beratung prüfen: ' + (hoeher ? 'Antrag auf Höherstufung des Pflegegrades' : 'Widerspruch gegen den Pflegebescheid')) && t.includes(hoeher ? 'Letzte Begutachtung: 01.10.2026' : 'Bescheid der Pflegekasse vom 01.10.2026') && t.includes(`Erstellt mit ${app === 'solo' ? 'SoLo' : 'SoLo Pflege & Rente'} am 14.12.2026`));
  merke('Pflege-Beratungsliste: Posten mit Alltag, fehlende Angaben benannt, Fragen je Art ' + F, (mitPosten ? (t.includes(`1. 4.1 Waschen: ${hoeher ? 'bei der letzten Begutachtung' : 'im Gutachten'} selbständig, ${hoeher ? 'heute' : 'meine Einschätzung'} unselbständig.`) && t.includes('   Im Alltag: braucht Hilfe') && t.includes('nicht eingetragen') && t.includes('[noch nicht beschrieben]')) : t.includes('Noch keine Bewertung ausgewählt.')) && t.includes('Ist ein Antrag auf Höherstufung sinnvoll?') === hoeher && t.includes('Soll der Widerspruch begründet werden') === !hoeher);
}
// Punkte aus Prüfungen: Form „Name (Recht): Grund“, Pflege mit Skala und Platzhalter für fehlende Beschreibung
{
  const P = { kriterium: (id) => ({ id, name: 'Kriterium ' + id, s: 'a' }), SKALA: { a: { stufen: ['selbständig', 'überwiegend selbständig', 'überwiegend unselbständig', 'unselbständig'] } } };
  merke('Punkte Bescheid: „Name (Recht): Grund“', JSON.stringify(W.punkteSGB2({ gruende: [{ name: 'Miete', recht: '§ 22 SGB II', grund: 'zu niedrig' }] })) === JSON.stringify(['Miete (§ 22 SGB II): zu niedrig']));
  const pp = W.punktePflege([{ id: '4.1', stufeIst: 0, stufeSoll: 3, alltag: '  braucht Hilfe ' }, { id: '1.2', stufeIst: 1, stufeSoll: 2 }], P);
  merke('Punkte Pflege: Gutachten/tatsächlich, eigene Beschreibung, sonst Bitte um Beschreibung', pp[0] === '4.1 Kriterium 4.1: im Gutachten „selbständig“, tatsächlich „unselbständig“. braucht Hilfe' && pp[1] === '1.2 Kriterium 1.2: im Gutachten „überwiegend selbständig“, tatsächlich „überwiegend unselbständig“. [Bitte beschreiben, wie es im Alltag wirklich ist.]', pp);
  const ph = W.punkteHoeher([{ id: '4.1', stufeIst: 0, stufeSoll: 3, alltag: 'seit März' }, { id: '1.2', stufeIst: 1, stufeSoll: 2 }], P);
  merke('Punkte Höherstufung: letzte Begutachtung/heute, sonst Bitte um Beschreibung', ph[0] === '4.1 Kriterium 4.1: bei der letzten Begutachtung „selbständig“, heute „unselbständig“. seit März' && ph[1].endsWith('[Bitte beschreiben, was sich verändert hat und seit wann.]'), ph);
}
// [wid-pg-offen] Pflegegrad aus dem Bescheid nicht bekannt (Vollerhebung 22.12.2026, Issue #425): Platzhalter „…“, nie „null“/„undefined“, kein Absturz
for (const pflege of [{ pgBescheid: null, pgZiel: 3, module: [] }, {}, null, undefined]) {
  let t = '';
  try { t = W.text({ art: 'pflege', absender: ABS.ganz, stelle: STELLE.ganz, bescheidDatum: '2026-11-03', heute: '2026-12-14', punkte: ['Mobilität zu niedrig'], pflege }); } catch (e) { t = 'FEHLER ' + e.message; }
  merke('[wid-pg-offen] Pflegegrad unbekannt → „Festgestellt wurde Pflegegrad ….“ ' + JSON.stringify(pflege), t.includes('Festgestellt wurde Pflegegrad ….') && !/null|undefined|FEHLER/.test(t), t.slice(0, 300));
}
ck('[wid-*] Listen für die Beratung und Punkte: alle Kombinationen bestanden (' + n + ' Prüfungen)', fehler === 0, fehler + ' Fehler');
ende();
