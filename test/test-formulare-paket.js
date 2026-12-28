// „Formulare jetzt ansehen“ (src/formulare-paket.js), Marke [paket-teil]. Kein Eintrag eines teilweise gefüllten Formulars darf in irgendeiner vollständigen Fortsetzung anders lauten oder wegfallen.
// Unabhängig von tools/formular-abhaengig.js: eigene Haushalte, eigene Reihenfolge, ganze Fortsetzungen bis zur letzten Frage statt einzelner Antworten. Startwert wechselt jeden Tag; er steht im Ergebnis und lässt sich mit S= wiederholen.
// NUR=wohngeld  N=<Haushalte je Antrag>  S=<Startwert>  ENDS=<Fortsetzungen je Stand>  SEK=<Grenze je Antrag>  ROH=1 (ohne Absicherung: zeigt, was der Test findet)  SPUR=1
'use strict';
const path = require('path'), R = path.join(__dirname, '..'), src = (n) => require(path.join(R, 'src', n));
global.Akte = src('akte.js'); global.Gleich = src('gleich.js'); global.FragenVerzeichnis = src('fragen/verzeichnis.js'); global.FragenGemeinsam = src('fragen/gemeinsam.js');
const H = require('../tools/ausfuell-haushalte.js'), AB = require('../tools/formular-abhaengig.js'), V = global.FragenVerzeichnis, FP = src('formulare-paket.js'), { zufall, antwort } = require('./fragen-lauf.js');
let n = 0, rot = 0; const ck = (t, ok, info) => { n++; if (!ok) { rot++; console.log('FAIL [paket-teil] ' + t + (info === undefined ? '' : ' -> ' + JSON.stringify(info).slice(0, 900))); } return ok; };
const TAB = { hauptantrag: ['BY'], kindergeld: ['BY'], kinderzuschlag: ['BY'], 'kiz-kurz': ['NI'], wohngeld: ['BY', 'BW', 'ST'], wbs: ['BY', 'BE', 'BB', 'BW', 'NI'], elterngeld: ['NI'], bafoeg: ['NI'], unterhaltsvorschuss: ['NI'], bildung: ['BW'], sozialhilfe: ['H', 'SR'], ausweis: ['BY', 'BE', 'BB', 'HE', 'NI'], landespflegegeld: ['BY'], jcmeldung: ['NI'], weiterbewilligung: ['NI'], anlagen: ['NI'], arbeitslosengeld: ['BY'], asylbewerberleistungen: ['BY'], pflegegrad: ['BY'], rundfunk: ['BY'], beratungshilfe: ['BY'], prozesskostenhilfe: ['BY'] };
const nur = (process.env.NUR || '').split(',').filter(Boolean), N0 = +(process.env.N || 6), ENDS = +(process.env.ENDS || 6), SEK = +(process.env.SEK || 40), S0 = +(process.env.S || Math.floor(Date.now() / 864e5)), hilfs = ['kindergeld', 'unterhaltsvorschuss'].map((x) => V.tabelle(src('fragen/' + x + '.js'))); // testguete: ok Startwert wechselt täglich, steht im Ergebnis
/* eslint-disable */
const zw=n=>String(n).padStart(2,'0'),geb=(z,a,b)=>{const y=2026-z.zahl(a,b);return zw(z.zahl(1,28))+'.'+zw(z.zahl(1,12))+'.'+y};
function haus(z){const m=(rolle,vor,nach,g,o)=>Object.assign({rolle,vor,nach,geb:g,geburtsort:'Ulm',geburtsland:'Deutschland',staat:z()<.7?'deutsch':z.aus(['polnisch','türkisch','syrisch']),jn:{}},o);
 const ichA=z.aus([[16,18],[18,24],[25,29],[30,45],[46,62],[63,70],[71,90]]),l=[m('ich','Ada','Kern',geb(z,...ichA),Object.assign({familienstand:z.aus(['ledig','verheiratet','geschieden','verwitwet','getrennt']),kasse:'Musterkasse',str:'Birkenallee',nr:'27b',plz:'31134',ort:'Hildesheim'}))];
 if(z()<.5){l[0].familienstand=z.aus(['verheiratet','ledig']);l.push(m('partner','Ben','Lang',geb(z,20,75),{familienstand:l[0].familienstand,kasse:'AOK'}))}
 const kn=z.aus([0,1,1,2,3,4]);for(let i=0;i<kn;i++)l.push(m('kind',['Cem','Dora','Eli','Fay'][i],z.aus(['Kern','Lang']),geb(z,...z.aus([[1,3],[4,8],[9,13],[13,16],[17,19],[19,26]])),{beziehung:z.aus(['leiblich','leiblich','partnerkind','sonstig']),familienstand:'ledig'}));
 if(z()<.25)l.push(m('andere','Gerd','Alt',geb(z,40,88),{familienstand:'verwitwet'}));
 if(z()<.3)l.forEach((p,i)=>['geb','staat','familienstand','kasse','beziehung','geburtsort'].forEach(f=>{if(z()<.4)delete p[f]}));
 const a={v:1,personen:l};if(z()<.6)Object.assign(a,{wohnen:z.aus(['miete','miete','eigentum']),pauschal:'nein',grundmiete:'512,40',nebenkosten:'98',heizkosten:'77',flaeche:'64',heizart:z.aus(['gas','fern','wp'])});return a}
/* eslint-enable */
const kopie = (o) => JSON.parse(JSON.stringify(o)), schlimm = (y) => FP.NICHT.test(y.grund || '') || y.id === 'keinKind', ergaenzt = (q, k, v) => { if (q.art !== 'liste' || !Array.isArray(v)) return v; let da = []; try { da = q.lies(k) || []; } catch (_) { da = []; } return da.length ? da.map((o, i) => { const m = Object.assign({}, v[i] || {}); Object.keys(o).forEach((f) => { if (String(o[f] == null ? '' : o[f]).trim()) m[f] = o[f]; }); return m; }).concat(v.slice(da.length)) : v; };
let spur = null;
function beantworte(r, e, z, bis) { // true = so weit gekommen oder fertig, false = Sackgasse
  for (let s = 0; s < 600; s++) {
    const l = FP.offen(r, e); if (l.some(schlimm)) return false; if (!l.length || s >= bis) return true; const x = z.aus(l), q = FP.frage(r.T, x, r.tabellen); if (!q || !q.setz) return false; const vor = JSON.stringify([e.a, e.privat]); let ok = false, v;
    for (let m = 0; m < 14 && !ok; m++) {
      const k = FP.kontext(e, x); v = x.id === 'geb' ? ((k.p || {}).rolle === 'kind' ? geb(z, 1, 24) : geb(z, 18, 80)) : x.id === 'plz' ? '31134' : ergaenzt(q, k, antwort(q, k, z)); if (!m && /^(status|will|antrag)$/.test(x.id) && z() < 0.6) { const w = (typeof q.wahl === 'function' ? q.wahl(k) : q.wahl || []).map((y) => y[0]); v = w.find((y) => /^(beantragen|bafoeg)$/.test(y)) || (q.art === 'jn' ? 'ja' : v); }
      if (v === undefined) return false; FP.antworten(r, e, x, v); ok = !FP.passtNicht(e) && !FP.offen(r, e).some((y) => FP.NICHT.test(y.grund || '')); if (!ok) [e.a, e.privat] = JSON.parse(vor);
    }
    if (!ok) return false; if (spur) spur.push(x.id + (x.person == null ? '' : '@' + x.person) + '=' + JSON.stringify(v));
  } return false;
}
const anteil = {}, rechnung = (name) => { const T0 = name === 'hauptantrag' ? src('hauptantrag-fragen.js') : src('fragen/' + name + '.js'); return { T: V.tabelle(T0), N: V.fuer(T0), tabellen: hilfs, blatt: true }; };
// Ohne formKey: Wie viele Formulare nennt der Rechenteil, und sind sie alle da, mit genau ihren Einträgen?
const gleichViele = (r, e, t) => { const l = r.N.formulare(e).filter((x) => x.vordruck), voll = l.map((x) => JSON.stringify(r.N.eintraege(e, x))); return l.length === t.formulare.length && new Set(t.formulare.map((f) => f.key)).size === l.length && t.formulare.every((f, i) => f.x.vordruck === l[i].vordruck && f.liste.every((q) => voll[i].includes(JSON.stringify(q)))); };
let proben = 0;
for (const [name, faelle] of Object.entries(TAB)) {
  if (nur.length && !nur.includes(name)) continue;
  for (const fall of faelle) {
    const r = rechnung(name), falsch = {}, land = name === 'sozialhilfe' ? (fall === 'H' ? 'NI' : 'BY') : fall, form = name === 'sozialhilfe' ? fall : '', t0 = Date.now(); let geprueft = 0, da = 0, roh = 0, mehrfach = 0, unsicher = 0; // testguete: ok Zeitgrenze
    for (let s = 1; s < N0 * 25 && geprueft < N0 && Date.now() - t0 < SEK * 1000; s++) { // testguete: ok Zeitgrenze
      const z = zufall(S0 * 104729 + s * 7368787), a = global.Akte.kennungen(haus(z)), e = { a, privat: z() < 0.7 ? H.privat(a) : { personen: {} }, tag: H.TAG, land, form }; if (name === 'bafoeg') a.personen[0].baf = { will: 'bafoeg' }; if (name === 'jcmeldung') a.vaem = { stand: H.TAG, jc: z.aus(['koeln', 'stuttgart']) };
      if (!beantworte(r, e, z, z.zahl(0, 60))) continue; if (z() < 0.15) e.tag = '2027-01-08'; // neuer Monat: „Stimmt das noch?“ ist offen
      const vorher = JSON.stringify(e.privat), t = FP.rechnen(Object.assign({ e }, r)); if (!ck(name + ' ' + fall + ': Rechnen ändert den Haushalt nicht', JSON.stringify(e.privat) === vorher)) break; if (t.gesperrt || t.keinKind || !FP.offen(r, e).length) continue;
      if (t.formulare.length > 1) mehrfach++; ck(name + ' ' + fall + ': alle Formulare da, jedes mit seinen eigenen Einträgen (Startwert ' + S0 + ', Haushalt ' + s + ')', gleichViele(r, e, t), t.formulare.map((f) => f.key)); const basis = FP.eintraege(r, e); let fertig = 0;
      for (let m = 0; m < ENDS * 3 && fertig < ENDS; m++) {
        const f = { a: kopie(e.a), privat: kopie(e.privat), tag: e.tag, land, form }; let ok = false; spur = []; try { ok = beantworte(r, f, zufall(S0 * 31 + s * 1000003 + m * 9176), 1e9) && !FP.offen(r, f).length; } catch (_) { ok = false; } const weg = spur; spur = null; if (!ok) continue; fertig++; const E = FP.eintraege(r, f);
        const pruefe = (key, k, v) => { proben++; const neu = E[key] ? E[key].feld[k] : '(Formular fällt weg)'; if (neu === v) return; const w = key.replace(/\/\d+/, '') + ':' + k; if (!falsch[w]) { falsch[w] = { n: 0, haushalt: s, v, neu }; if (process.env.SPUR) console.log(name, w, s, v, '->', neu, weg.join('; ').slice(0, 1500), a.personen.map((p) => p.rolle + ' ' + p.vor + ' ' + p.geb + ' ' + p.familienstand).join(' | ')); } falsch[w].n++; };
        t.formulare.forEach((x) => { if (x.unsicher && !process.env.ROH) return; if (!E[x.key] && !process.env.ROH) pruefe(x.key, '#', ''); (process.env.ROH ? basis[x.key].liste : x.liste).forEach((q) => pruefe(x.key, FP.feldVon(q), FP.inhalt(q))); }); const bl = process.env.ROH ? (basis['blatt/0'] || {}).feld : t.blatt; if (bl && E['blatt/0']) Object.keys(bl).forEach((k) => pruefe('blatt/0', k, bl[k]));
      }
      if (fertig) { geprueft++; t.formulare.forEach((x) => { da += x.liste.length; roh += basis[x.key].liste.length; unsicher += x.unsicher ? 1 : 0; }); if (t.blatt && !t.formulare.length) { da += Object.keys(t.blatt).length; roh += Object.keys(basis['blatt/0'].feld).length; } }
    }
    ck(name + ' ' + fall + ': Haushalte geprüft', geprueft > 0, geprueft); ck(name + ' ' + fall + ': kein Eintrag ist in einer Fortsetzung anders oder weg (Startwert ' + S0 + ')', !Object.keys(falsch).length, falsch); anteil[name + ' ' + fall] = da + '/' + roh + ' (' + geprueft + (unsicher ? ', ' + unsicher + ' unsicher' : '') + ')';
  }
}
// Feste Beispiele mit Gegenprobe: Der Rechenteil allein trüge hier etwas ein, das noch nicht feststeht
if (!nur.length) {
  const V1 = (name) => { const T0 = src('fragen/' + name + '.js'); return { T: V.tabelle(T0), N: V.fuer(T0), tabellen: hilfs }; }, lauf = (r, a, land) => { const e = { a: global.Akte.kennungen(a), privat: { personen: {} }, tag: H.TAG, land: land || 'BY', form: '' }; return { t: FP.rechnen(Object.assign({ e, blatt: false }, r)), roh: FP.eintraege(r, e) }; };
  { const a = H.HAUSHALT.voll(); a.personen[2].kg = { status: 'beantragen', zuMir: 'leiblich', zuPartner: 'leiblich', beiMir: 'ja' }; const { t, roh } = lauf(V1('kindergeld'), a), f = t.formulare.find((x) => x.x.vordruck === 'KG1'); ck('Gegenprobe: Der Rechenteil zählt nur das eine Kind', roh['KG1/0'].feld.anzahl === '1', roh['KG1/0'].feld); ck('Zahl der Anlagen bleibt leer, solange zwei Kinder offen sind', !f.liste.some((q) => q.k === 'anzahl') && f.weg.includes('anzahl'), f.weg); ck('Name steht trotzdem da', f.liste.some((q) => q.k === 'nach' && q.wert === 'Ahrens')); }
  { const a = H.HAUSHALT.voll(); a.personen[0].jn = {}; const { t } = lauf(V1('kindergeld'), a); ck('nie eine Unterschrift, nie ein Datum neben der Unterschrift', t.formulare.every((x) => !x.liste.some((q) => /unterschr|^datum$/i.test(FP.feldVon(q)))), t.formulare.map((x) => x.liste.map(FP.feldVon))); }
  { const a = H.HAUSHALT.einfach(), T0 = src('hauptantrag-fragen.js'), { t } = lauf({ T: V.tabelle(T0), N: V.fuer(T0), tabellen: [] }, a); ck('Hauptantrag: ohne Antwort kein einziges „Nein“ (außer „lebt allein“, wenn ein Kind da ist)', t.formulare.length > 3 && t.formulare.every((x) => !x.liste.some((q) => q.ja === false && q.feld !== 'rbtnWohnsituation')), t.formulare.map((x) => x.liste.filter((q) => q.ja === false).map((q) => q.feld))); a._auto = { wohnen: 'miete' }; a.personen[1]._auto = { schueler: 'ja' }; a.personen[1].jn = { schueler: 'ja' }; const n1 = lauf({ T: V.tabelle(T0), N: V.fuer(T0), tabellen: [] }, a).t; ck('Gefolgertes (nur angenommen) zählt nicht als Angabe', !n1.formulare.some((x) => x.liste.some((q) => /rbtnSchueler|chbxWohnenMiete/.test(q.feld))), n1.formulare.map((x) => x.liste.map((q) => q.feld))); }
  { const a = H.HAUSHALT.einfach(); a.personen[0].jn = {}; const r = V1('wohngeld'), e = { a: global.Akte.kennungen(a), privat: H.privat(a), tag: H.TAG, land: 'BY', form: '' }, PS = src('personen-stand.js'); beantworte(r, e, zufall(5), 30); FP.offen(r, e); e.a.personen[0].vor = 'Jan'; e.a.personen[0].geb = '01.01.1970'; if (PS.unklar(e.a).length) ck('offene Personenfrage sperrt alles', FP.rechnen(Object.assign({ e }, r)).gesperrt === true); }
}
if (process.env.ZEIGE) console.log(anteil);
console.log(rot ? rot + ' von ' + n + ' Prüfungen FEHLGESCHLAGEN (paket-teil, Startwert ' + S0 + ')' : 'Teilweise gefüllte Formulare: alle ' + n + ' Prüfungen bestanden (' + proben + ' Einträge in Fortsetzungen verglichen, Startwert ' + S0 + ')'); process.exit(rot ? 1 : 0);
