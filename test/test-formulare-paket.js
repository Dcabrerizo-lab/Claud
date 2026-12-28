// „Formulare jetzt ansehen“ (src/formulare-paket.js), Marke [paket-teil]. Teilweise gefüllt = Teilmenge des vollständig gefüllten Formulars, kein Feld mit anderem Wert.
// Zufallshaushalte: Fragen beantworten, irgendwo aufhören, Teilformular rechnen, dann alles zu Ende beantworten (andere Würfel als im Rechenteil) und vergleichen. Offene Fragen stehen je Formular in der Liste.
// NUR=wohngeld  N=<Haushalte je Antrag>  ROH=1 (ohne Absicherung: zeigt, was der Test findet)
'use strict';
const path = require('path'), R = path.join(__dirname, '..'), src = (n) => require(path.join(R, 'src', n));
global.Akte = src('akte.js'); global.Gleich = src('gleich.js'); global.FragenVerzeichnis = src('fragen/verzeichnis.js'); global.FragenGemeinsam = src('fragen/gemeinsam.js');
const H = require('../tools/ausfuell-haushalte.js'), V = global.FragenVerzeichnis, FP = src('formulare-paket.js'), { zufall, antwort } = require('./fragen-lauf.js');
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [paket-teil] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 700))); } return ok; };
const TAB = { hauptantrag: ['BY'], kindergeld: ['BY'], kinderzuschlag: ['BY'], 'kiz-kurz': ['NI'], wohngeld: ['BY', 'BW', 'ST'], wbs: ['BY', 'BE', 'BB', 'BW'], elterngeld: ['NI'], bafoeg: ['NI'], unterhaltsvorschuss: ['NI'], bildung: ['BW'], sozialhilfe: ['H', 'SR'], ausweis: ['BY', 'BE', 'BB', 'HE', 'NI'], landespflegegeld: ['BY'], jcmeldung: ['NI'], weiterbewilligung: ['NI'], anlagen: ['NI'] };
const nur = (process.env.NUR || '').split(',').filter(Boolean), N0 = +(process.env.N || 6), hilfs = ['kindergeld', 'unterhaltsvorschuss'].map((x) => V.tabelle(src('fragen/' + x + '.js')));
// Was in einer Liste schon steht, bleibt stehen
const ergaenzt = (q, k, v) => { if (q.art !== 'liste' || !Array.isArray(v)) return v; let da = []; try { da = q.lies(k) || []; } catch (_) { da = []; } return da.length ? da.map((o, i) => { const n = Object.assign({}, v[i] || {}); Object.keys(o).forEach((f) => { if (String(o[f] == null ? '' : o[f]).trim()) n[f] = o[f]; }); return n; }).concat(v.slice(da.length)) : v; };
function beantworte(r, e, z, bis) { // → wie viele beantwortet; false = Widerspruch oder Sackgasse
  for (let s = 0; s < 600; s++) {
    if (s >= bis) return true; const l = FP.offen(r, e); if (!l.length) return true; if (l.some((x) => (x.grund && !/veraltet|pruefen|umzug/.test(x.grund)) || x.id === 'keinKind')) return false;
    const x = z.aus(l), q = FP.frage(r.T, x, r.tabellen); if (!q || !q.setz) return false; const k = FP.kontext(e, x);
    let v = x.id === 'geb' ? '0' + z.zahl(1, 9) + '.0' + z.zahl(1, 9) + '.' + ((k.p || {}).rolle === 'kind' ? z.zahl(2004, 2024) : z.zahl(1955, 1998)) : x.id === 'plz' ? '31134' : ergaenzt(q, k, antwort(q, k, z));
    if (/^(status|will|antrag)$/.test(x.id) && z() < 0.6) { const w = typeof q.wahl === 'function' ? q.wahl(k) : q.wahl || []; v = (w.map((y) => y[0]).find((y) => /^(beantragen|bafoeg)$/.test(y))) || (q.art === 'jn' ? 'ja' : v); }
    if (v === undefined) return false; const vor = JSON.stringify([e.a, e.privat]); FP.antworten(r, e, x, v);
    for (let m = 0; m < 12 && (FP.passtNicht(e) || FP.offen(r, e).some((y) => y.grund && !/veraltet|pruefen|umzug/.test(y.grund))); m++) { [e.a, e.privat] = JSON.parse(vor); const w = ergaenzt(q, FP.kontext(e, x), antwort(q, FP.kontext(e, x), z)); if (w === undefined) return false; FP.antworten(r, e, x, w); } // passt nicht zum Rest: andere Antwort
  } return false;
}
const anteil = {}; let zeit = 0, laeufe = 0;
for (const [name, faelle] of Object.entries(TAB)) {
  if (nur.length && !nur.includes(name)) continue;
  for (const fall of faelle) {
    const T0 = name === 'hauptantrag' ? src('hauptantrag-fragen.js') : src('fragen/' + name + '.js'), T = V.tabelle(T0), r = { T, N: V.fuer(T0), tabellen: hilfs }, falsch = {}, luecke = {}; let geprueft = 0, eintraege = 0, roh = 0;
    const land = name === 'sozialhilfe' ? (fall === 'H' ? 'NI' : 'BY') : fall, form = name === 'sozialhilfe' ? fall : '';
    for (let s = 1; s < N0 * 14 && geprueft < N0; s++) {
      const z = zufall(s * 104729 + faelle.indexOf(fall) * 31), art = z.aus(['einfach', 'voll', 'voll', 'karg']), a = global.Akte.kennungen(H.HAUSHALT[art === 'karg' ? 'voll' : art]());
      if (art === 'karg') { a.personen.forEach((p, i) => { ['vor', 'nach', 'geb', 'geburtsort', 'geburtsland', 'staat', 'familienstand', 'kasse', 'beziehung', 'geburtsname'].forEach((f) => { if (i && z() < 0.6) delete p[f]; }); }); ['wohnen', 'pauschal', 'grundmiete', 'nebenkosten', 'heizkosten', 'flaeche', 'heizart'].forEach((f) => { if (z() < 0.7) delete a[f]; }); }
      const e = { a, privat: H.privat(a), tag: H.TAG, land, form }; if (name === 'bafoeg') a.personen[0].baf = { will: 'bafoeg' }; if (name === 'jcmeldung') a.vaem = { stand: H.TAG, jc: z.aus(['koeln', 'stuttgart']) };
      if (!beantworte(r, e, z, z.zahl(0, 45))) continue; const alt = z() < 0.15; if (alt) e.tag = '2027-01-08'; // neuer Monat: „Stimmt das noch?“ ist offen
      const vorher = JSON.stringify(e), t0 = Date.now(), t = FP.rechnen(Object.assign({ e }, r)); zeit += Date.now() - t0; laeufe++; if (!ck(name + ' ' + fall + ': Rechnen ändert den Haushalt nicht', JSON.stringify(e.privat) === JSON.stringify(JSON.parse(vorher).privat))) break; if (t.gesperrt || t.keinKind || !t.formulare.length) continue;
      const offen = FP.offen(r, e), basis = FP.eintraege(r, e); let fertig = 0;
      for (let m = 0; m < 12 && fertig < 3; m++) { // mehrere Enden desselben Anfangs
        const f = { a: JSON.parse(JSON.stringify(e.a)), privat: JSON.parse(JSON.stringify(e.privat)), tag: e.tag, land, form }, z2 = zufall(s * 7 + m * 1000003); let ok = false; try { ok = beantworte(r, f, z2, 1e9) && !FP.offen(r, f).length; } catch (_) { ok = false; } if (!ok) continue; fertig++;
        const E = FP.eintraege(r, f); t.formulare.forEach((x) => { if (!E[x.key]) return; (process.env.ROH ? basis[x.key].liste : x.liste).forEach((q) => { const k = FP.feldVon(q); if (E[x.key].feld[k] !== FP.inhalt(q)) { const w = x.x.vordruck + ':' + k; falsch[w] = (falsch[w] || 0) + 1; if (process.env.SPUR && falsch[w] === 1) console.log(w, s, FP.inhalt(q), '->', E[x.key].feld[k], JSON.stringify(offen.map((y) => y.id + (y.person || '')))); } });
          // Lücke: Steht im vollständigen Formular ein Feld, das im Teil fehlt, muss mindestens eine offene Frage bei diesem Formular stehen
          if (E[x.key].liste.some((q) => !x.liste.some((y) => FP.feldVon(y) === FP.feldVon(q))) && !x.fehlt.length && offen.length) luecke[x.x.vordruck] = true; });
      }
      if (fertig) { geprueft++; t.formulare.forEach((x) => { eintraege += x.liste.length; roh += basis[x.key].liste.length; }); }
    }
    ck(name + ' ' + fall + ': Haushalte geprüft', geprueft >= Math.min(3, N0), geprueft); ck(name + ' ' + fall + ': teilweise gefüllt ist eine Teilmenge, kein anderer Wert', !Object.keys(falsch).length, falsch); ck(name + ' ' + fall + ': jede Lücke hat eine offene Frage in der Liste', !Object.keys(luecke).length, Object.keys(luecke)); anteil[name + ' ' + fall] = eintraege + '/' + roh + ' (' + geprueft + ')';
  }
}
// Feste Beispiele mit Gegenprobe: Der Rechenteil allein trüge hier etwas ein, das noch nicht feststeht
if (!nur.length) {
  const V1 = (name) => { const T0 = src('fragen/' + name + '.js'); return { T: V.tabelle(T0), N: V.fuer(T0), tabellen: hilfs }; }, lauf = (r, a, land) => { const e = { a: global.Akte.kennungen(a), privat: { personen: {} }, tag: H.TAG, land: land || 'BY', form: '' }; return { t: FP.rechnen(Object.assign({ e }, r)), roh: FP.eintraege(r, e) }; };
  { const a = H.HAUSHALT.voll(); a.personen[2].kg = { status: 'beantragen', zuMir: 'leiblich', zuPartner: 'leiblich', beiMir: 'ja' }; const { t, roh } = lauf(V1('kindergeld'), a), f = t.formulare.find((x) => x.x.vordruck === 'KG1'); ck('Gegenprobe: Der Rechenteil zählt nur das eine Kind', roh['KG1/0'].feld.anzahl === '1', roh['KG1/0'].feld); ck('Zahl der Anlagen bleibt leer, solange zwei Kinder offen sind', !f.liste.some((q) => q.k === 'anzahl') && f.weg.includes('anzahl') && f.fehlt.length > 0, f.weg); ck('Name steht trotzdem da', f.liste.some((q) => q.k === 'nach' && q.wert === 'Ahrens')); }
  { const a = H.HAUSHALT.voll(); a.personen[0].jn = {}; const { t } = lauf(V1('kindergeld'), a); ck('nie eine Unterschrift, nie ein Datum neben der Unterschrift', t.formulare.every((x) => !x.liste.some((q) => /unterschr|^datum$/i.test(FP.feldVon(q)))), t.formulare.map((x) => x.liste.map(FP.feldVon))); }
  { const a = H.HAUSHALT.einfach(), T0 = src('hauptantrag-fragen.js'), { t } = lauf({ T: V.tabelle(T0), N: V.fuer(T0), tabellen: [] }, a); ck('Hauptantrag: ohne Antwort kein einziges „Nein“ (außer „lebt allein“, wenn ein Kind da ist)', t.formulare.length > 3 && t.formulare.every((x) => !x.liste.some((q) => q.ja === false && q.feld !== 'rbtnWohnsituation')), t.formulare.map((x) => x.liste.filter((q) => q.ja === false).map((q) => q.feld))); a._auto = { wohnen: 'miete' }; a.personen[1]._auto = { schueler: 'ja' }; a.personen[1].jn = { schueler: 'ja' }; const n1 = lauf({ T: V.tabelle(T0), N: V.fuer(T0), tabellen: [] }, a).t; ck('Gefolgertes (nur angenommen) zählt nicht als Angabe', !n1.formulare.some((x) => x.liste.some((q) => /rbtnSchueler|chbxWohnenMiete/.test(q.feld))), n1.formulare.map((x) => x.liste.map((q) => q.feld))); }
  { const a = H.HAUSHALT.einfach(); a.personen[0].jn = {}; const r = V1('wohngeld'), e = { a: global.Akte.kennungen(a), privat: H.privat(a), tag: H.TAG, land: 'BY', form: '' }, PS = src('personen-stand.js'); beantworte(r, e, zufall(5), 30); FP.offen(r, e); e.a.personen[0].vor = 'Jan'; e.a.personen[0].geb = '01.01.1970'; if (PS.unklar(e.a).length) ck('offene Personenfrage sperrt alles', FP.rechnen(Object.assign({ e }, r)).gesperrt === true); }
}
if (process.env.ZEIGE) console.log(anteil, Math.round(zeit / laeufe) + ' ms je Antrag');
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (paket-teil)' : 'Teilweise gefüllte Formulare: alle ' + n + ' Prüfungen bestanden'); process.exit(rot ? 1 : 0);
