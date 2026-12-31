// Passt der Antrag zu dem, was SoLo schon weiß? Fehlerart „Antrag widerspricht Angaben, die SoLo schon kennt“ (Zweitprüfung 28.12.2026: Rente bei den Einnahmen, aber „andere Leistung: nein“; Unterhaltsvorschuss beantragt, aber „nein“).
//  1. wissen(a, tag): welche Leistung jemand bekommt oder beantragt hat, gesammelt aus allen Anträgen. „Beantragt“ heißt: beim Amt. Was nur angefangen ist (status „beantragen“), zählt nie.
//     Eigene Anträge (eigene()): „Meine Anträge“, mit SoLo erzeugte Formulare und Briefe, Check. Nur erzeugt heißt nicht abgeschickt: stand „erstellt“ fragt nach, wenn „nein“ dasteht, und schlägt nie etwas vor.
//  2. ZIELE: Fragen, die nach solchen Leistungen fragen, in jedem Antrag. Leere Frage → Vorschlag (src/fragen-bekannt.js), gilt erst nach der Bestätigung. „Nein“ trotz bekannter Angabe → streit():
//     die Frage kommt wieder (src/fragen/verzeichnis.js fuer()), bis dahin bleibt die Antwort aus dem Formular. Die Person ändert die Antwort oder bestätigt sie („Meine Antwort hier stimmt“, Akte.vorschlagWeg).
//     Steht beides im selben Formular (fest), hilft nur ändern.
//  3. Ob ein Anspruch besteht, entscheidet SoLo nie: Bei „Unterhalt nicht durchgesetzt“ wird nur gefragt.
// Alle Paare und warum manche Fragen fehlen: docs/ANGABEN-ABGLEICH.md, Test test/test-angaben-abgleich.js
var LeistungenBekannt = (function () {
  'use strict';
  /* global Akte, FragenBekannt, PersonenStand, WohngeldAntrag */
  var node = typeof module !== 'undefined' && typeof require === 'function';
  var AK = function () { return typeof Akte !== 'undefined' ? Akte : node ? require('./akte.js') : null; }, FB = function () { return typeof FragenBekannt !== 'undefined' ? FragenBekannt : node ? require('./fragen-bekannt.js') : null; }, PS = function () { return typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('./personen-stand.js') : null; };
  var NAME = { rente: 'Rente', kiz: 'Kinderzuschlag', uvg: 'Unterhaltsvorschuss', bafoeg: 'BAföG', bab: 'Berufsausbildungsbeihilfe', abg: 'Ausbildungsgeld', uebergang: 'Übergangsgeld', verletzten: 'Verletztengeld', wohngeld: 'Wohngeld', ggeld: 'Grundsicherungsgeld', sozialhilfe: 'Sozialhilfe oder Grundsicherung', asylblg: 'Leistungen für Asylbewerber', kindergeld: 'Kindergeld', alg: 'Arbeitslosengeld', krankengeld: 'Krankengeld', elterngeld: 'Elterngeld', mutterschaft: 'Mutterschaftsgeld', unterhalt: 'Unterhalt', offen: 'eine andere Leistung', pflege: 'Pflegegrad', behindert: 'Schwerbehinderung', ohneUnterhalt: '', pflegeAntrag: 'Pflegegrad', landespflege: 'Landespflegegeld', behinderung: 'Behinderung', vermoegen: 'Erspartes oder Vermögen' };
  var AKTE = { Renten: 'rente', Kinderzuschlag: 'kiz', Unterhaltsvorschuss: 'uvg', BAfoeG: 'bafoeg', BAB: 'bab', Ausbildungsgeld: 'abg', 'Übergangsgeld': 'uebergang', Wohngeld: 'wohngeld', Sozialhilfe: 'sozialhilfe', Kindergeld: 'kindergeld', Arbeitslosengeld: 'alg', Krankengeld: 'krankengeld', Elterngeld: 'elterngeld', Unterhalt: 'unterhalt' };
  var GS = { emrente: 'rente', altersrente: 'rente', unfallrente: 'rente', witwenrente: 'rente', betriebsrente: 'rente', auslandsrente: 'rente', sonstrente: 'rente', landwirt: 'rente', kinderzuschlag: 'kiz', uvg: 'uvg', bafoeg: 'bafoeg', uebergangsgeld: 'uebergang', wohngeld: 'wohngeld', ggeld: 'ggeld', asylblg: 'asylblg', kindergeld: 'kindergeld', elterngeld: 'elterngeld', mutterschaft: 'mutterschaft', unterhalt: 'unterhalt' };
  var BRUTTO = { Rente: 'rente', Arbeitslosengeld: 'alg', Grundsicherungsgeld: 'ggeld', Sozialhilfe: 'sozialhilfe', Krankengeld: 'krankengeld', Elterngeld: 'elterngeld', Mutterschaftsgeld: 'mutterschaft', Unterhalt: 'unterhalt', Unterhaltsvorschuss: 'uvg', 'BAföG oder BAB': 'bafoeg', 'BAföG': 'bafoeg', Berufsausbildungsbeihilfe: 'bab', Ausbildungsgeld: 'abg', 'Übergangsgeld': 'uebergang', Verletztengeld: 'verletzten' };
  var ALG = { volleEm: 'rente', teilEm: 'rente', altersrente: 'rente', bab: 'bab', uebergang: 'uebergang', verletztengeld: 'verletzten', krankengeld: 'krankengeld', mutterschaft: 'mutterschaft' };
  var RF = { ggeld: 'ggeld', gsa: 'sozialhilfe', hlu: 'sozialhilfe', asylblg: 'asylblg', bafoeg: 'bafoeg', bab: 'bab', ausbildungsgeld: 'abg' }, VORAB = { wohngeld: 'wohngeld', kinderzuschlag: 'kiz', unterhaltsvorschuss: 'uvg', sozialhilfe: 'sozialhilfe', kindergeld: 'kindergeld', bafoeg: 'bafoeg', elterngeld: 'elterngeld' };
  // Eigene Anträge: Kürzel in „Meine Anträge“ und in a.erzeugt → [Leistung, Name des Antrags]. Nicht dabei: was keine Leistung zum Leben ist, nach der ein Antrag fragt (WBS, Rundfunkbeitrag, Ausweis, Bildung und Teilhabe, Beratungshilfe)
  var EIGEN = { ggeld: ['ggeld', 'hauptantrag'], wba: ['ggeld', 'weiterbewilligung'], wohngeld: ['wohngeld', 'wohngeld'], kiz: ['kiz', 'kinderzuschlag'], kizkurz: ['kiz', 'kizkurz'], uvg: ['uvg', 'unterhaltsvorschuss'], gsa: ['sozialhilfe', 'sozialhilfe'], hlu: ['sozialhilfe', 'sozialhilfe'], asylblg: ['asylblg', 'asylbewerberleistungen'], bafoeg: ['bafoeg', 'bafoeg'], bab: ['bab', 'bafoeg'], kindergeld: ['kindergeld', 'kindergeld'], elterngeld: ['elterngeld', 'elterngeld'], alg1: ['alg', 'arbeitslosengeld'], emrente: ['rente', 'rente'], krankengeld: ['krankengeld', 'krankengeld'], mutter: ['mutterschaft', 'mutterschaft'], pflege: ['pflegeAntrag', 'pflegegrad'], lpg: ['landespflege', 'landespflegegeld'] };
  var BEZUG = { grundsicherungsgeld: 'ggeld', sozialamt: 'sozialhilfe', wohngeld: 'wohngeld', kiz: 'kiz', kindergeld: 'kindergeld' }, FUER_ALLE = { ggeld: 1, asylblg: 1 }; // FUER_ALLE: Der Antrag gilt für die ganze Familie, also auch für Partner und Kinder
  function hier(p) { return !!p && p.rolle !== 'kindAussen' && !(p.rolle === 'kind' && (p.lebtWoanders === true || (p.kg || {}).beiMir === 'nein')); }
  function gewaehlt(l, x) { return Array.isArray(l) && l.indexOf(x) >= 0; }

  // → [{ art, i: Stelle in personen | null = jemand im Haushalt, stand: 'bekommt' | 'beantragt', aus: Antrag, wo: Frage dort, zusatz }]
  function wissen(a, tag) {
    var l = [], unklar = [], nein = []; try { unklar = PS().unklar(a); } catch (_) { return []; }
    var dazu = function (art, i, stand, aus, wo, zusatz) { if (art && !l.some(function (f) { return f.art === art && f.i === i && f.stand === stand && f.aus === aus; })) l.push({ art: art, i: i, stand: stand, aus: aus, wo: wo, zusatz: zusatz || '' }); };
    (a.personen || []).forEach(function (p, i) {
      if (!hier(p) || unklar.indexOf(p.id) >= 0) return; var hat = function (art, aus, wo) { dazu(art, i, 'bekommt', aus, wo); }, will = function (art, aus, wo) { dazu(art, i, 'beantragt', aus, wo); }, gs = p.gs || {}, but = p.but || {}, u = p.uvg || {}, uh = (p.kiz || {}).uh || {}, an = ((a.anlagen || {})[p.id] || {}).UH3 || {}, r = (p.sb || {}).rente || {};
      (Array.isArray(p.einnahmen) ? p.einnahmen : []).forEach(function (x) { hat(AKTE[x], '*', 'einnahmen'); }); if ((p.jn || {}).asylblg === 'ja') hat('asylblg', '*', 'asylblg'); if (/^(ja|aussen|p\d+)$/.test(p.kindergeld || '')) hat('kindergeld', '*', 'kindergeld'); if (p.kindergeld === 'beantragt') will('kindergeld', '*', 'kindergeld');
      Object.keys(gs.geld || {}).forEach(function (x) { if ((gs.geld[x] || {}).da === 'ja') hat(GS[x], 'sozialhilfe', 'geld:' + x); }); if (gs.leistungOffen === 'ja') will('offen', 'sozialhilfe', 'leistungOffen');
      (Array.isArray(p.brutto) ? p.brutto : []).forEach(function (x) { hat(BRUTTO[(x || {}).art], 'wohngeld', 'brutto'); });
      if (u.status === 'beziehe') hat('uvg', 'unterhaltsvorschuss', 'status'); if (gewaehlt(u.sozial, 'sgb2')) hat('ggeld', 'unterhaltsvorschuss', 'sozial'); if (gewaehlt(u.sozial, 'sgb12')) hat('sozialhilfe', 'unterhaltsvorschuss', 'sozial'); if (gewaehlt(u.sozialB, 'sgb2')) will('ggeld', 'unterhaltsvorschuss', 'sozialB'); if (gewaehlt(u.sozialB, 'sgb12')) will('sozialhilfe', 'unterhaltsvorschuss', 'sozialB');
      if ((p.kg || {}).status === 'beziehe' || (p.kg || {}).status === 'andere') hat('kindergeld', 'kindergeld', 'status'); if (uh.vorschuss === 'offen') will('uvg', 'kinderzuschlag', 'uhVorschuss');
      [['sgb2', 'ggeld'], ['sgb12', 'sozialhilfe'], ['asylblg', 'asylblg'], ['wohngeld', 'wohngeld'], ['kiz', 'kiz']].forEach(function (x) { if (but[x[0]] === 'bewilligt') hat(x[1], 'bildung', x[0]); if (but[x[0]] === 'beantragt') will(x[1], 'bildung', x[0]); });
      if (an.vorschuss === 'ja') hat('uvg', 'anlagen', 'UH3_vorschuss'); else if (an.vorschussAntrag === 'ja' && an.vorschussEnde !== 'ja') will('uvg', 'anlagen', 'UH3_vorschussAntrag');
      ((p.al || {}).leistungen || []).forEach(function (x) { hat(ALG[x], 'arbeitslosengeld', 'leistungen'); }); if (r.stand === 'laeuft') will('rente', 'ausweis', 'rente'); if (r.stand === 'bewilligt') hat('rente', 'ausweis', 'rente');
      if ((p.baf || {}).schonBeantragt === 'ja') will({ bab: 'bab', abg: 'abg' }[p.baf.will] || 'bafoeg', 'bafoeg', 'zeitraum'); if (Array.isArray((p.baf || {}).beantragt)) p.baf.beantragt.forEach(function (x) { var t = String((x && x.art) || x || ''), n = Object.keys(NAME).filter(function (y) { return y !== 'offen' && y !== 'pflegeAntrag' && NAME[y] && t.toLowerCase().indexOf(NAME[y].toLowerCase()) >= 0; })[0]; if (t.trim()) will(n || 'offen', 'bafoeg', 'beantragt'); });
      if ((p.asl || {}).antraege === 'ja') will('offen', 'asylbewerberleistungen', 'antraege');
      var jetzt = function (st) { return /^\d{4}-\d{2}/.test(String(st || '')) && String(st).slice(0, 7) === String(tag || '').slice(0, 7); }; // Ablehnung nur aus dem laufenden Monat: Danach kann ein neuer Antrag laufen
      if ((uh.vorschuss === 'abgelehnt' && jetzt(uh.stand)) || (an.vorschussEnde === 'ja' && jetzt(an.stand))) nein.push(['uvg', i]); if (r.stand === 'abgelehnt' && jetzt((p.sb || {}).stand)) nein.push(['rente', i]); if (jetzt((a.but || {}).stand)) [['sgb2', 'ggeld'], ['sgb12', 'sozialhilfe'], ['asylblg', 'asylblg'], ['wohngeld', 'wohngeld'], ['kiz', 'kiz']].forEach(function (x) { if (but[x[0]] === 'abgelehnt') nein.push([x[1], i]); });
      // Unterhalt für ein Kind kommt nicht oder zu wenig. Dass vereinbart ist, dass keiner gezahlt wird, ist etwas anderes
      var fehlt = (Array.isArray(uh.warum) ? uh.warum : []).some(function (x) { return !/^(wechsel|solo)$/.test(x); }); if (p.rolle === 'kind' && (fehlt || u.gezahlt === 'nein')) dazu('ohneUnterhalt', i, 'bekommt', fehlt ? 'kinderzuschlag' : 'unterhaltsvorschuss', 'uhWarum');
      if (Object.keys(gs.vermoegen || {}).some(function (x) { return (gs.vermoegen[x] || {}).da === 'ja'; })) hat('vermoegen', 'sozialhilfe', 'alle:konten'); if ((p.asl || {}).verDe === 'ja') hat('vermoegen', 'asylbewerberleistungen', 'verDe'); if ((p.jn || {}).behinderung === 'ja') hat('behinderung', '*', 'behinderung');
      var g = grad(p); if (g) dazu('pflege', i, 'bekommt', g[1], g[2], g[0]); if ((p.wbs || {}).schwerbehindert === 'ja' || /^([5-9]0|100)$/.test(gs.gdb || '')) hat('behindert', (p.wbs || {}).schwerbehindert === 'ja' ? 'wbs' : 'sozialhilfe', 'schwerbehindert');
    });
    var allein = (a.personen || []).filter(hier).length === 1 ? 0 : null, besitzJa = Object.keys(a.vermoegen || {}).some(function (x) { return BESITZ.indexOf(x) >= 0 && a.vermoegen[x] === 'ja'; }); if (besitzJa && !unklar.length) dazu('vermoegen', allein, 'bekommt', '*', 'vermoegen');
    if (unklar.length) return l; // Steht vielleicht ein anderer Mensch auf einer Karte, gilt auch nichts für den ganzen Haushalt
    if ((a.kiz || {}).laeuft === 'ja') dazu('kiz', null, 'bekommt', 'kinderzuschlag', 'laeuft'); var stelle = function (id) { var n = (a.personen || []).map(function (p) { return p.id; }).indexOf(id); return n >= 0 && hier(a.personen[n]) ? n : -1; }, rf = a.rf || {}, w = RF[rf.grund], rw = stelle(rf.wer); if (w && rw >= 0) dazu(w, rw, 'bekommt', 'rundfunk', 'grund'); if ((a.wbs || {}).beantragt === 'ja') dazu('offen', null, 'beantragt', 'wbs', 'beantragt');
    // Schreiben „Heute schon Bescheid geben“ abgeschickt: Der Antrag ist beim Amt. Nur für Personen, die noch da sind, und höchstens drei Monate lang: Danach ist oft schon entschieden
    // Für denselben Menschen (p.mensch): Steht jemand anderes auf der Karte, oder ist kein Kind von damals mehr da, gilt der Brief nicht mehr
    var kinderDa = function (l) { return !Array.isArray(l) || !l.length || (a.personen || []).some(function (p) { return l.indexOf(p.id + (p.mensch ? '#' + p.mensch : '')) >= 0; }); };
    Object.keys(a.vorab || {}).forEach(function (x) { if (VORAB[x]) Object.keys(a.vorab[x] || {}).forEach(function (id) { var v = a.vorab[x][id] || {}, n = stelle(id); if (v.ab === 'ja' && n >= 0 && (v.mensch || 0) === (a.personen[n].mensch || 0) && kinderDa(v.kinder) && jung(v.am, tag)) dazu(VORAB[x], n, 'beantragt', x, 'vorab'); }); });
    var bis = /^\s*(\d{1,2})\D+(\d{4})\s*$/.exec(String((a.wba || {}).ende || '')); if (bis && tag && bis[2] + '-' + ('0' + bis[1]).slice(-2) >= tag.slice(0, 7)) dazu('ggeld', null, 'bekommt', 'weiterbewilligung', 'ende');
    eigene(a, tag, l);
    return l.filter(function (f) { return f.stand !== 'beantragt' || !nein.some(function (x) { return x[0] === f.art && (x[1] === f.i || f.i === null); }); }); // Abgelehnt ist nicht mehr beantragt
  }
  // Was SoLo über die eigenen Anträge weiß. l: schon bekannte Angaben, wird ergänzt. Fund 28.12.2026 (Liefer-Test „widerspruch“): Grundsicherungsgeld beantragt, Wohngeldantrag „nein“, SoLo kreuzte still „nein“ an
  function eigene(a, tag, l) {
    var q = FB().quelle ? FB().quelle() : {}, pp = a.personen || [], ich = pp[0] || {}, neu = !!ich.mensch /* Auf der ersten Karte stand schon einmal jemand anderes: nur fragen */, mA = ((q.antraege || {}).a) || {}, zu = {}, erzeugt = a.erzeugt || {};
    var fuer = function (id) { // Stellen der Menschen, für die der Antrag ist; [null] = die ganze Familie oder die antragstellende Person
      var st = { uvg: function (p) { return p.rolle === 'kind' && (p.uvg || {}).status === 'beantragen'; }, kindergeld: function (p) { return p.rolle === 'kind' && (p.kg || {}).status === 'beantragen'; }, bafoeg: function (p) { return !!(p.baf || {}).will && p.baf.will !== 'bab'; }, bab: function (p) { return (p.baf || {}).will === 'bab'; } }[id];
      var r = st ? pp.map(function (p, i) { return hier(p) && st(p) ? i : -1; }).filter(function (i) { return i >= 0; }) : []; return r.length ? r : [null];
    };
    var welche = function (id) { return id === 'bafoeg' && fuer('bafoeg')[0] === null && fuer('bab')[0] !== null ? 'bab' : id; }; // ein Antrag für beides: Es zählt, was die Person will
    var dazu = function (id, stand, wo, von) {
      var z = EIGEN[id], art = z ? z[0] : von;
      (z ? fuer(id) : [null]).forEach(function (i) { if (!l.some(function (f) { return f.art === art && (f.stand === stand || f.stand === 'bekommt' || stand === 'erstellt') && (f.i === i || f.i === null || (i === null && !FUER_ALLE[art])); })) l.push({ art: art, i: i, stand: stand, aus: z ? z[1] : wo, wo: wo, zusatz: '', eigen: true }); });
    };
    // „Meine Anträge“: abgeschickt oder Widerspruch → beantragt; bewilligt und nicht vorbei → bekommt; abgelehnt → nichts; Bescheid da, aber Ergebnis unbekannt → nur fragen. Älter als ein Jahr ohne Enddatum: zählt nicht mehr
    var frisch = function (d) { var t = Date.parse(String(d || '')), h = Date.parse(String(tag || '')); return !d || (h - t <= 366 * 864e5 && t <= h); };
    var merke = function (id, d) { var x = EIGEN[id][0], w = d || '9'; if (!zu[x] || zu[x] < w) zu[x] = w; }; // je Leistung der neueste Stand; ohne Datum gilt er immer
    Object.keys(EIGEN).forEach(function (id) {
      var e = mA[id]; if (!e || !/^(vor|ab|bescheid|wid)$/.test(e.s || '')) return; var li = Array.isArray(e.antr) ? e.antr : [], z = li[li.length - 1], d = e.wid || e.bescheid || e.ab, off = function (x) { return x.ergebnis === 'offen' || x.widerspruch; };
      if (li.some(function (x) { return x.ergebnis === 'bewilligt' && (x.bis ? x.bis >= String(tag) : frisch(d || x.ab)); })) { merke(id, d); dazu(id, neu ? 'erstellt' : 'bekommt', 'meine'); return; }
      if (e.s === 'vor') return; merke(id, d); if (z && !li.some(off)) return; // zuletzt abgelehnt oder abgelaufen
      if (frisch(d)) dazu(id, neu || (e.s === 'bescheid' && !(z && z.widerspruch)) ? 'erstellt' : 'beantragt', 'meine');
    });
    // Mit SoLo erzeugt (Formular gespeichert, geteilt oder gedruckt; kurzer Brief gedruckt), höchstens drei Monate alt und von diesem Menschen. Steht in „Meine Anträge“ schon etwas Neueres, gilt das
    var wen = (ich.id || '') + '#' + (ich.mensch || ''), jungIso = function (d) { var t = Date.parse(String(d || '')), h = Date.parse(String(tag || '')); return t <= h && h - t <= 92 * 864e5; };
    var erstellt = function (id0, d) { var id = welche(id0); if (!EIGEN[id] || !jungIso(d) || zu[EIGEN[id][0]] >= d) return; dazu(id, 'erstellt', 'erstellt'); };
    Object.keys(erzeugt).forEach(function (id) { var r = erzeugt[id] || {}; if (r.wer ? r.wer !== wen : neu) return; erstellt(id, Object.keys(r.f || {}).map(function (k) { return String((r.f[k] || [])[0] || ''); }).sort().pop()); });
    Object.keys(a.vorab || {}).forEach(function (x) { var id = Object.keys(EIGEN).filter(function (y) { return EIGEN[y][1] === x; })[0], v = (a.vorab[x] || {})[ich.id]; if (id && v && v.ab !== 'ja' && (v.mensch || 0) === (ich.mensch || 0)) erstellt(id, v.gedruckt); });
    // Check: „bekomme ich schon“. Nur gegen ein „nein“, nie als Vorschlag; nur für den Menschen, der ihn ausgefüllt hat
    var bz = (q.check || {}).bezug || {}; if (!neu) Object.keys(BEZUG).forEach(function (x) { if (bz[x] === true) dazu('', 'bekommt', 'check', BEZUG[x]); });
    // Check: Pflegegrad, Behinderung und Erspartes gelten dort für den ganzen Haushalt (28.12.2026: Pflegegrad 2 und 4.000 Euro im Check, im Antrag „Nichts davon“, Blatt „Vermögen: keines“). Auch hier nur gegen ein „nein“
    var ch = q.check || {}, ausCheck = function (art, zusatz) { if (!l.some(function (f) { return f.art === art; })) l.push({ art: art, i: null, stand: 'bekommt', aus: '', wo: 'check', zusatz: zusatz || '', eigen: true }); }; if (neu) return;
    if (/^[1-5]$/.test(String(ch.pflegegrad || ''))) ausCheck('pflege', String(ch.pflegegrad)); if (/^([5-9]0|100|H)$/.test(String(ch.gdb || ''))) ausCheck('behindert'); if (+ch.gdb > 0 || ch.gdb === 'H') ausCheck('behinderung'); if (+ch.vermoegen > 0) ausCheck('vermoegen');
  }
  function jung(am, tag) { var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(String(am || '').trim()), t = m && Date.UTC(+m[3], m[2] - 1, +m[1]), h = Date.parse(String(tag || '')); return !!m && t <= h && h - t <= 92 * 864e5; }
  // Pflegegrad aus einem Bescheid: [Grad, Antrag, Frage]; zwei verschiedene Angaben → keine
  function grad(p) {
    var l = []; if (/^[1-5]$/.test((p.gs || {}).pflegegrad || '')) l.push([p.gs.pflegegrad, 'sozialhilfe', 'pflegegrad']); if ((p.wbs || {}).pflege === 'ja' && /^[1-5]$/.test(p.wbs.pflegegrad || '')) l.push([p.wbs.pflegegrad, 'wbs', 'pflegegrad']); var s = (p.sb || {}).pflege || {}; if (s.stand === 'bewilligt' && /^[1-5]$/.test(s.grad || '')) l.push([s.grad, 'ausweis', 'pflege']);
    if (/^[2-5]$/.test((p.lpg || {}).pflegegrad || '')) l.push([p.lpg.pflegegrad, 'landespflegegeld', 'pflegegrad']); if ((p.pg || {}).art === 'leistung' && /^[1-5]$/.test(p.pg.pflegegrad || '')) l.push([p.pg.pflegegrad, 'pflegegrad', 'pflegegrad']); return l.length && l.every(function (x) { return x[0] === l[0][0]; }) ? l[0] : null;
  }

  // Für die Freibeträge beim Wohngeld (Bayern Nr. 19): { pg, gdb, aus: [Antrag] } | null. Zwei verschiedene Angaben zum Grad der Behinderung → keine
  function freibetrag(p) {
    var g = grad(p), gs = p.gs || {}, w = p.wbs || {}, l = []; if (gs.ausweis === 'ja' && /^([2-9]0|100)$/.test(gs.gdb || '')) l.push([gs.gdb, 'sozialhilfe']); if (w.schwerbehindert === 'ja' && /^([2-9]0|100)$/.test(w.gdb || '')) l.push([w.gdb, 'wbs']); if (l.length === 2 && l[0][0] !== l[1][0]) l = [];
    return g || l.length ? { pg: g ? g[0] : '', gdb: l.length ? l[0][0] : '', aus: (g ? [g[1]] : []).concat(l.length ? [l[0][1]] : []).filter(function (x, i, y) { return y.indexOf(x) === i; }) } : null;
  }

  // ---------- Wo wird danach gefragt? ----------
  // [Antrag, Frage, wer: 'haus' | 'person' | 'kind', Arten (null = jede), Stand: 'beide' | 'bekommt' | 'beantragt', Antworten, die widersprechen, richtige Antwort je Fakt | null = nur fragen]
  var JA = function () { return 'ja'; }, NEIN = { nein: 1 }, BUT = function (f) { return f.stand === 'beantragt' ? 'beantragt' : 'bewilligt'; }, SOZ = ['ggeld', 'sozialhilfe', 'asylblg'];
  var ZIELE = [
    ['wohngeld', 'leistungBY', 'haus', ['rente', 'kiz', 'uvg', 'bafoeg', 'bab', 'abg', 'uebergang', 'verletzten'], 'beide', NEIN, JA], ['wohngeld', 'transferBY', 'haus', SOZ, 'beide', NEIN, JA], ['wohngeld', 'transfer', 'haus', SOZ, 'beide', NEIN, JA],
    ['wohngeld', 'kindergeld', 'haus', ['kindergeld'], 'bekommt', NEIN, JA], ['wohngeld', 'wohngeldVor12', 'haus', ['wohngeld'], 'beide', NEIN, JA], ['wohngeld', 'behinderungPflege', 'haus', ['pflege', 'behindert'], 'bekommt', NEIN, JA], ['wohngeld', 'unterhaltOffen', 'haus', ['ohneUnterhalt'], 'bekommt', NEIN, null],
    ['wbs', 'beantragt', 'haus', null, 'beantragt', NEIN, JA], ['wbs', 'pflege', 'person', ['pflege'], 'bekommt', NEIN, JA],
    ['sozialhilfe', 'leistungOffen', 'person', null, 'beantragt', NEIN, JA], ['sozialhilfe', 'sozialleistungen', 'person', SOZ.concat('wohngeld'), 'bekommt', NEIN, JA], ['sozialhilfe', 'sgb2oder12', 'person', ['ggeld', 'sozialhilfe'], 'bekommt', NEIN, JA], ['sozialhilfe', 'pflegegrad', 'person', ['pflege'], 'bekommt', { keiner: 1 }, function (f) { return f.zusatz; }],
    ['unterhaltsvorschuss', 'sozial', 'kind', ['ggeld', 'sozialhilfe'], 'bekommt', 'fehlt', function (f) { return f.art === 'ggeld' ? 'sgb2' : 'sgb12'; }], ['unterhaltsvorschuss', 'sozialB', 'kind', ['ggeld', 'sozialhilfe'], 'beantragt', 'fehlt', function (f) { return f.art === 'ggeld' ? 'sgb2' : 'sgb12'; }], ['unterhaltsvorschuss', 'kindergeld', 'kind', ['kindergeld'], 'bekommt', NEIN, JA],
    ['bildung', 'sgb2', 'kind', ['ggeld'], 'beide', NEIN, BUT], ['bildung', 'sgb12', 'kind', ['sozialhilfe'], 'beide', NEIN, BUT], ['bildung', 'asylblg', 'kind', ['asylblg'], 'beide', NEIN, BUT], ['bildung', 'wohngeld', 'haus', ['wohngeld'], 'beide', NEIN, BUT], ['bildung', 'kiz', 'haus', ['kiz'], 'beide', NEIN, BUT],
    ['kinderzuschlag', 'laeuft', 'haus', ['kiz'], 'bekommt', NEIN, JA], ['kinderzuschlag', 'uhVorschuss', 'kind', ['uvg'], 'beide', { kein: 1, abgelehnt: 1 }, function (f) { return f.stand === 'beantragt' ? 'offen' : null; }], ['kizkurz', 'laeuft', 'haus', ['kiz'], 'bekommt', NEIN, JA],
    ['arbeitslosengeld', 'leistungen', 'person', ['bab', 'uebergang', 'verletzten', 'krankengeld', 'mutterschaft'], 'bekommt', 'fehlt', function (f) { return { verletzten: 'verletztengeld' }[f.art] || f.art; }], ['asylbewerberleistungen', 'antraege', 'person', null, 'beantragt', NEIN, JA], ['bafoeg', 'beantragt', 'person', null, 'beantragt', 'leer', null],
    ['anlagen', 'UH3_vorschuss', 'kind', ['uvg'], 'bekommt', NEIN, JA], ['anlagen', 'UH3_vorschussAntrag', 'kind', ['uvg'], 'beantragt', NEIN, JA],
    ['landespflegegeld', 'pflegegrad', 'person', ['pflege'], 'bekommt', { kein: 1 }, function (f) { return +f.zusatz > 1 ? f.zusatz : null; }], ['pflegegrad', 'art', 'person', ['pflege'], 'bekommt', { erst: 1 }, function () { return 'leistung'; }], ['ausweis', 'pflege', 'person', ['pflege'], 'bekommt', 'pflegeKein', null],
    ['sozialhilfe', 'pflegebeduerftig', 'person', ['pflege'], 'bekommt', NEIN, JA], ['sozialhilfe', 'behindert', 'person', ['behindert', 'behinderung'], 'bekommt', NEIN, JA], ['wbs', 'schwerbehindert', 'person', ['behindert'], 'bekommt', NEIN, JA],
    ['wohngeld', 'vermoegenBY', 'haus', ['vermoegen'], 'bekommt', NEIN, JA], ['wbs', 'vermoegenRP', 'haus', ['vermoegen'], 'bekommt', NEIN, JA], ['asylbewerberleistungen', 'verDe', 'person', ['vermoegen'], 'bekommt', NEIN, JA]
  ];
  // Liste der Einnahmen mit Beträgen (Wohngeld und WBS p.brutto, WBS Berlin p.wbs.einnahmen): „Keine Einnahmen“ oder eine Liste ohne diese Leistung, obwohl eine Leistung bekannt ist, die dort als Einnahme zählt. Kindergeld, Kinderzuschlag und Wohngeld fragt diese Liste nicht
  var ALSGELD = ['rente', 'alg', 'krankengeld', 'elterngeld', 'mutterschaft', 'unterhalt', 'uvg', 'uebergang', 'verletzten', 'bafoeg', 'bab', 'abg']; ZIELE.push(['wohngeld', 'brutto', 'person', ALSGELD, 'bekommt', 'geld', null], ['wbs', 'brutto', 'person', ALSGELD.concat('ggeld', 'sozialhilfe'), 'bekommt', 'geld', null], ['wbs', 'einnahmen', 'person', ALSGELD.concat('ggeld', 'sozialhilfe'), 'bekommt', 'geld', null]);
  // Berlin: Nummern der Auswahl in src/fragen/wbs.js B. Passt mehr als eine, genügt jede
  var BERLIN = { rente: [12], alg: [14], ggeld: [14], sozialhilfe: [14], uebergang: [14], verletzten: [10, 14], krankengeld: [10], elterngeld: [7], mutterschaft: [7], unterhalt: [15], uvg: [15], bafoeg: [3], bab: [3], abg: [1, 3, 14] };
  function geldDagegen(id, f, p) {
    var be = id === 'einnahmen', o = p.wbs || {}, l = (be ? o.einnahmen : p.brutto) || [], kein = be ? o.keineEinnahmen === true : p.bruttoKeine === true; if (!l.length) return kein;
    return !l.some(function (x) { var t = String((x || {}).art || '').toLowerCase(), n = NAME[f.art].toLowerCase(); return (be && BERLIN[f.art].indexOf(+x.b) >= 0) || (!be && (BRUTTO[x.art] === f.art || (/^(unterhalt|uvg)$/.test(f.art) && /^(unterhalt|uvg)$/.test(BRUTTO[x.art] || '')) || (x.art === 'BAföG oder BAB' && /^(bafoeg|bab|abg)$/.test(f.art)))) || (!!t && (t.indexOf(n) >= 0 || (f.art === 'rente' && /rente|pension/.test(t)))); });
  }
  // Der Hauptantrag lässt Geld für Kinder unter 15 beim Elternteil antippen (EK Nr. 23). Steht es hier richtig beim Kind, fehlt nichts
  function beimKind(id, f, a, tag) { return f.aus === '*' && /^(unterhalt|uvg|rente)$/.test(f.art) && a.personen[f.i].rolle !== 'kind' && a.personen.some(function (p) { if (p.rolle !== 'kind' || !hier(p) || !((id === 'einnahmen' ? (p.wbs || {}).einnahmen : p.brutto) || []).length) return false; var j = AK().alter(p.geb, tag); return j !== null && j < 15 && !geldDagegen(id, f, p); }); }
  function geldLeeren(b, i, q, k) { q.setz(k, []); delete b.personen[i].bruttoKeine; if (b.personen[i].wbs) { delete b.personen[i].wbs.keineEinnahmen; delete b.personen[i].wbs.einkuenfte; } }
  var SAMMEL = { 'wohngeld:wohngeldVor12': 1, 'wohngeld:behinderungPflege': 1, 'wbs:beantragt': 1 }; // Kreuz in einer Liste
  // Einnahmen eines Vordrucks als Liste zum Ankreuzen: fehlt dort etwas, das schon angegeben ist?
  [['weiterbewilligung', 'einnahmen', { rente: 'Renten', kiz: 'Kinderzuschlag', uvg: 'Unterhaltsvorschuss', bafoeg: 'BAfoeG', bab: 'BAB', wohngeld: 'Wohngeld', sozialhilfe: 'Sozialhilfe', kindergeld: 'Kindergeld', alg: 'Arbeitslosengeld', krankengeld: 'Krankengeld', elterngeld: 'Elterngeld', unterhalt: 'Unterhalt' }],
    ['kinderzuschlag', 'ein', { ggeld: 'grundsicherung', sozialhilfe: 'grundsicherung', asylblg: 'grundsicherung', alg: 'alg', krankengeld: 'krankengeld', rente: 'rente', elterngeld: 'elterngeld', unterhalt: 'unterhalt', uvg: 'vorschuss' }],
    ['beratungshilfe', 'ein', { kindergeld: 'kinder', kiz: 'kinder', wohngeld: 'wohngeld', unterhalt: 'unterhalt', rente: 'rente', alg: 'alg', ggeld: 'ggeld', krankengeld: 'krank', elterngeld: 'eltern' }], ['prozesskostenhilfe', 'ein', { kindergeld: 'kinder', kiz: 'kinder', wohngeld: 'wohngeld', unterhalt: 'unterhalt', rente: 'rente', alg: 'alg', ggeld: 'ggeld', krankengeld: 'krank', elterngeld: 'eltern' }]
  ].forEach(function (x) { ZIELE.push([x[0], x[1], x[0] === 'kinderzuschlag' || x[0] === 'weiterbewilligung' ? 'person' : 'ich', Object.keys(x[2]), 'bekommt', 'fehlt', function (f) { return x[2][f.art]; }]); });
  Object.keys(GS).forEach(function (x) { if (GS[x] !== 'rente') ZIELE.push(['sozialhilfe', 'geld:' + x, 'person', [GS[x]], 'bekommt', 'daNein', null]); });
  // Welche Rente es ist, fragt nur die Sozialhilfe: Widerspruch erst, wenn dort jede Rente verneint ist
  var RENTEN = Object.keys(GS).filter(function (x) { return GS[x] === 'rente'; });

  // Wer zählt bei Fragen nach „jemand von euch“? Regel des Antrags selbst: Wohngeld ohne nicht verwandte Mitbewohner, sonst Familie ohne die Rolle „andere“. Angaben ohne Person (Stelle null) gehören zur antragstellenden Person
  // Besitz, der im Check als Erspartes zählt (Kennungen in a.vermoegen). Wohneigentum und Schenkungen meint er nicht
  var BESITZ = ['bargeld', 'konto', 'sparen', 'wertpapiere', 'bausparen', 'altersvorsorge', 'versicherung', 'sonstigesVermoegen', 'auto', 'weitereImmobilie', 'grundstueck'];
  function zaehlt(antrag, a) {
    if (antrag === 'wohngeld') { var W = typeof WohngeldAntrag !== 'undefined' ? WohngeldAntrag : require('./wohngeld-antrag.js'), l = W.mitglieder(a).map(function (m) { return m.i; }); return function (i) { return !i || l.indexOf(i) >= 0; }; }
    return function (i) { return !i || (a.personen[i] || {}).rolle !== 'andere'; };
  }
  // Steht die Angabe in diesem Antrag selbst, sichtbar und änderbar? Nur dann genügt „ändern“; sonst gibt es immer auch „Meine Antwort hier stimmt“
  function hierSichtbar(antrag, f) { return f.aus === antrag && ((antrag === 'wohngeld' && f.wo === 'brutto') || (antrag === 'sozialhilfe' && /^geld:/.test(f.wo))); }
  function passt(z, f, i, a, mit) { // Fakt gehört zu dieser Frage
    if (z[2] === 'haus' && !mit(f.i)) return false; if (!z[3] && f.aus === z[0]) return false; // „noch andere beantragt?“ meint nie diesen Antrag selbst
    var st = f.stand === 'erstellt' ? 'beantragt' : f.stand, wo = f.eigen && a.personen[i] ? a.personen[i].rolle : '', k; if (z[3] && z[3].indexOf(f.art) < 0) return false; if (z[4] !== 'beide' && st !== z[4]) return false; if (f.aus === z[0] && (f.wo === z[1] || f.wo === 'vorab' || f.art === 'pflege' || (f.eigen && st === 'beantragt'))) return false; if (!z[3] && VORAB[z[0]] === f.art) return false;
    if (f.eigen && f.i && i === 0 && /^(person|ich)$/.test(z[2]) && z[5] !== 'geld' && /^(uvg|kindergeld)$/.test(f.art)) return true; // Den Antrag für das Kind stellt die antragstellende Person
    if (f.eigen && f.i === null && z[2] !== 'haus') { // Eigener Antrag ohne Person: gehört der antragstellenden Person; Grundsicherungsgeld und Asylbewerberleistungen auch Partner und Kindern; Sozialhilfe kann auch für die Kinder sein: fragen; sonst nur einem einzigen Kind
      if (z[2] === 'kind') { k = (a.personen || []).filter(function (p) { return p.rolle === 'kind' && hier(p); }).length; return FUER_ALLE[f.art] || f.art === 'sozialhilfe' ? wo === 'kind' : k === 1 && /^(uvg|kindergeld)$/.test(f.art); }
      return i === 0 || (z[2] === 'person' && !!FUER_ALLE[f.art] && /^(partner|kind)$/.test(wo) && !/^(geld|fehlt)$/.test(z[5]));
    }
    return z[2] === 'haus' || f.i === (z[2] === 'ich' ? 0 : i) || (f.i === null && f.stand === 'beantragt' && !z[3] && (i === 0 || (a.personen || []).filter(hier).length === 1));
  }
  function soll(z, f) { return z[6] ? z[6](f) : null; }
  function dagegen(z, f, v, i) {
    var art = z[5]; if (art === 'fehlt') { var s = soll(z, f); return Array.isArray(v) && v.length > 0 && !!s && v.indexOf(s) < 0; } if (art === 'daNein') return Array.isArray(v) && (v[0] || {}).da === 'nein'; if (art === 'leer') return Array.isArray(v) && !v.length; if (art === 'pflegeKein') return Array.isArray(v) && (v[0] || {}).stand === 'kein';
    if (Array.isArray(v)) return v.length > 0 && !!art.nein && v.indexOf(z[2] === 'person' ? String(i) : z[1]) < 0; // Sammelfrage „Was davon trifft zu?“: beantwortet, aber nicht angekreuzt (z. B. WBS „Wer hat einen Pflegegrad?“: Stelle der Person)
    return typeof v === 'string' && !!art[v];
  }
  function text(z, f, a) {
    var aus = FB().woher({ a: a }, z[0], f.aus, f.wo), was = f.art === 'pflege' ? 'Pflegegrad ' + f.zusatz : NAME[f.art]; if (f.art === 'ohneUnterhalt') return 'Bei „' + aus + '“ steht, dass kein oder zu wenig Unterhalt kommt. Müsste jemand an euch zahlen?';
    if (hierSichtbar(z[0], f)) return 'Bei den Einnahmen steht: ' + was + '. Ändere eins von beiden.';
    if (f.wo === 'erstellt') return 'Mit SoLo erstellt: Antrag auf ' + was + '. Ist er schon beim Amt? Passt deine Antwort hier noch?'; if (f.eigen) aus = f.wo === 'check' ? 'Check' : 'Meine Anträge';
    if (f.wo === 'brutto') return 'Bei den Einnahmen steht: ' + was + '. Passt deine Antwort hier noch?'; // dieselbe Liste für Wohngeld und Wohnberechtigungsschein
    return f.stand === 'beantragt' ? 'Bei „' + aus + '“ steht: ' + was + ', beantragt. Passt deine Antwort hier noch?' : 'Bei „' + aus + '“ steht: ' + was + '. Passt deine Antwort hier noch?';
  }
  // Bestätigt wird jede Angabe einzeln, für genau diesen Menschen (Kennung und laufende Nummer p.mensch): Fällt eine weg, wird nicht neu gefragt; kommt eine dazu oder steht jemand anderes auf der Karte, schon
  function wer(a, i) { var p = (a.personen || [])[i || 0] || {}; return (p.id || '') + '#' + (p.mensch || ''); }
  function kurzzahl(t) { var h = 7; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) >>> 0; return h.toString(36); }
  function kennung(f, a) { return [f.art, f.i === null ? '' : wer(a, f.i), f.stand, f.aus].join('|'); } // nie die Stelle in der Liste: Sie verschiebt sich, wenn jemand geht
  function key(z, p, f, a) { return 'abgleich:' + z[0] + ':' + z[1] + ':' + (p ? p.id || '' : '') + (f ? ':' + kurzzahl(kennung(f, a)) : ''); }
  function marke(f, a) { return [{ wert: [kennung(f, a), f.zusatz, wer(a, f.i)].join('|') }]; }
  var leer = function (v) { return v == null || v === '' || (Array.isArray(v) && !v.length); };

  // Ein Fehler darf die Seite nie anhalten, im Test aber auffallen: LeistungenBekannt.streng = true wirft ihn
  function fehler(e) { if (aussen.streng) throw e; }
  // Fragen dieses Antrags, deren Antwort einer bekannten Angabe widerspricht. frage(id) → Frage-Objekt; e = { a, privat, tag, land, form }; fehlt(a) = fehlende() des Antrags
  // → [{ id, seite, person?, grund: 'widerspruch', bekannt: { text, fest, key, marke } }]
  function streit(antrag, e, frage, fehlt) {
    var a = e.a, aus = [], z0 = ZIELE.filter(function (z) { return z[0] === antrag; }); if (!z0.length && antrag !== 'sozialhilfe') return aus; var w = wissen(a, e.tag); if (!w.length) return aus; a = JSON.parse(JSON.stringify(a)); /* Manche Fragen legen beim Lesen leere Felder an: nie in der Akte selbst */ var leute = a.personen || [], k = function (b, i, x) { return { a: b, privat: e.privat || { personen: {} }, tag: e.tag, land: e.land, form: e.form, x: x || { person: i }, i: i == null ? null : i, p: i == null ? null : b.personen[i], name: '', namen: function () { return ''; }, eintrag: {} }; };
    var mit = zaehlt(antrag, a), pruefe = function (z, i, id, da, leeren) {
      var l = w.filter(function (f) { return passt(z, f, i, a, mit); }); if (!l.length) return; var q = frage(id); if (!q || !q.lies || !q.setz) return; var v; try { if (q.wenn && !q.wenn(k(a, i))) return; v = q.lies(k(a, i)); } catch (_) { return; }
      l = l.filter(function (f) { return da ? da(f, v) : z[5] === 'geld' ? geldDagegen(z[1], f, leute[i]) && !beimKind(z[1], f, a, e.tag) : dagegen(z, f, v, i); }); if (!l.length) return; var p = i == null ? null : leute[i], fest = l.some(function (f) { return hierSichtbar(antrag, f); }); if (!fest) l = l.filter(function (f) { return !FB().istWeg(a, key(z, p, f, a), marke(f, a)); }); if (!l.length) return;
      // Fragt der Antrag das hier überhaupt? Antwort auf einer Kopie leeren, dann muss die Frage offen sein; von dort kommt auch die Seite
      // Zweiter Versuch ohne die Einnahmen der Akte: Manche Anträge setzen eine leere Antwort daraus selbst, das eingetragene „Nein“ geht dort aber vor
      var x = null, blank, LEER = q.art === 'liste' ? [[], [{}]] : q.art === 'mehr' ? [[]] : [undefined];
      [false, true].forEach(function (ohne) { LEER.forEach(function (w0) {
        if (x) return; var b = JSON.parse(JSON.stringify(a)); if (ohne) b.personen.forEach(function (q0) { delete q0.einnahmen; delete q0.kindergeld; });
        try { if (leeren) leeren(b); else if (z[5] === 'geld') geldLeeren(b, i, q, k(b, i)); else q.setz(k(b, i), w0); x = fehlt(b).filter(function (y) { return (y.id === id || y.seite + '_' + y.id === id || (y.ids || []).indexOf(id) >= 0 || (leeren && /^geld:/.test(y.id) && RENTEN.indexOf(y.id.slice(5)) >= 0) || (id === 'alle:konten' && /^verm:/.test(y.id) && KONTEN.indexOf(y.id.slice(5)) >= 0)) && (i == null || y.person === i || (z[2] === 'ich' && y.person == null)); })[0]; blank = w0; } catch (x0) { fehler(x0); }
      }); });
      if (!x) return; var f1 = l.filter(function (f) { return hierSichtbar(antrag, f); })[0] || l[0], y = Object.assign({}, x, { id: x.seite + '_' + x.id === id ? x.id : id, grund: 'widerspruch', bekannt: { text: text(z, f1, a), fest: fest, key: key(z, p), marken: l.map(function (f) { return [key(z, p, f, a), marke(f, a)]; }), leer: blank, geld: z[5] === 'geld', frage: id } }); delete y.weiter; aus.push(y);
    };
    z0.forEach(function (z) { if (z[2] === 'haus' && !/^(bildung)$/.test(antrag)) { pruefe(z, null, z[1]); return; } leute.forEach(function (p, i) { if (!hier(p) || (z[2] === 'kind' && p.rolle !== 'kind') || (z[2] === 'ich' && i) || (antrag === 'bildung' && p.rolle !== 'kind')) return; pruefe(z, i, z[1]); }); });
    if (antrag === 'sozialhilfe') leute.forEach(function (p, i) { var g = (p.gs || {}).geld || {}; if (!hier(p) || !RENTEN.every(function (x) { return (g[x] || {}).da === 'nein' || (x === 'landwirt' && (g[x] || {}).da !== 'ja'); })) return; pruefe(['sozialhilfe', 'alle:rente', 'person', ['rente'], 'bekommt', 'fehlt', null], i, 'alle:rente', function () { return true; }, function (b) { RENTEN.forEach(function (x) { delete b.personen[i].gs.geld[x]; }); }); });
    // Vermögen in der Sozialhilfe: erst, wenn dort jede Art verneint ist. Gefragt wird die Liste der Konten und Ersparnisse
    if (antrag === 'sozialhilfe') leute.forEach(function (p, i) { var g = (p.gs || {}).vermoegen || {}, da = Object.keys(g).filter(function (x) { return (g[x] || {}).da; }); if (!hier(p) || da.length < 2 || !da.every(function (x) { return g[x].da === 'nein'; })) return; pruefe(['sozialhilfe', 'alle:konten', 'person', ['vermoegen'], 'bekommt', 'fehlt', null], i, 'alle:konten', function () { return true; }, function (b) { KONTEN.forEach(function (x) { delete b.personen[i].gs.vermoegen[x]; }); }); });
    return aus;
  }
  var KONTEN = ['bargeld', 'giro', 'spar', 'onlinekonto', 'verwahr', 'sparvertrag', 'bauspar', 'wertpapier'];
  // Leere Frage: Was ist nach den anderen Angaben die Antwort? Gleiches Format wie src/fragen-bekannt.js RECHNEN
  function vorschlag(k, antrag, id) {
    var z = ZIELE.filter(function (y) { return y[0] === antrag && y[1] === id && y[6] && y[5] !== 'fehlt'; })[0]; if (!z) return []; var i = z[2] === 'haus' ? null : k.i; if (z[2] !== 'haus' && i == null) return [];
    var mit = zaehlt(antrag, k.a), f = wissen(k.a, k.tag).filter(function (y) { return y.stand !== 'erstellt' && y.wo !== 'check' && passt(z, y, i, k.a, mit); })[0], s = f && soll(z, f); return leer(s) ? [] : [{ wert: SAMMEL[antrag + ':' + id] ? [s = id] : s, dazu: !!SAMMEL[antrag + ':' + id], aus: f.wo === 'meine' ? 'meine' : f.aus, teile: f.art === 'pflege' || !NAME[f.art] || f.art === 'offen' ? '' : NAME[f.art] }];
  }
  // Hauptantrag beim Jobcenter (src/akte.js widersprueche, Karte in src/antragsweg.js): Steht in einem anderen Antrag eine Leistung, die hier bei niemandem angetippt ist?
  // H = { blatt, jnFragen, einnahmen, kindergeldFragen } aus src/akte.js → [{ id, seite, wer: [Stelle, bei der die Antwort steht], beantwortet, zeilen: [{ von: Stelle, deren Angabe bekannt ist | null, kurz }], bekannt }]. Geld für ein Kind unter 15 steht bei einem Elternteil
  var HA = { rente: 'Renten', kiz: 'Kinderzuschlag', uvg: 'Unterhaltsvorschuss', bafoeg: 'BAfoeG', bab: 'BAB', abg: 'Ausbildungsgeld', uebergang: 'Übergangsgeld', wohngeld: 'Wohngeld', sozialhilfe: 'Sozialhilfe', alg: 'Arbeitslosengeld', krankengeld: 'Krankengeld', elterngeld: 'Elterngeld', unterhalt: 'Unterhalt' };
  function hauptantrag(a, tag, H) {
    var pp = a.personen || [], bl = pp.map(function (p, i) { return H.blatt(p, i, tag); }), er = pp.map(function (_, i) { return i; }).filter(function (i) { return /^(HA|WEP)$/.test(bl[i] || ''); }), w = wissen(a, tag).filter(function (f) { return f.aus !== '*' && f.wo !== 'check' && (f.i === null || bl[f.i]); /* Check: dafür steht hier die Karte „Im Check steht …“ */  }), aus = [];
    var jn = function (id, seite, l, ersatz) { // l: Fakten; ersatz: Wird die Person hier nicht gefragt, zählt die Antwort der Erwachsenen
      var gefragt = function (i) { return H.jnFragen(pp[i], bl[i], tag).some(function (q) { return q[0] === id; }); }; l.forEach(function (f) { var wer = f.i !== null && gefragt(f.i) ? [f.i] : f.i === null || ersatz ? er.filter(gefragt) : []; melden(id, seite, f, wer, function (i) { return (pp[i].jn || {})[id]; }); }); };
    var melden = function (id, seite, f, wer, wert) {
      if (!wer.length || wer.some(function (i) { return wert(i) === 'ja'; }) || (f.stand === 'erstellt' && !wer.every(function (i) { return wert(i) === 'nein'; }))) return; var key = ['abgleich:hauptantrag', id, wer.map(function (i) { return pp[i].id || ''; }).join('+')].join(':'), m = marke(f, a); key += ':' + kurzzahl(kennung(f, a)); if (FB().istWeg(a, key, m)) return;
      // Mehrere Quellen für dieselbe Zeile: eine Karte
      var war = aus.filter(function (x) { return x.id === id; })[0], fertig = wer.every(function (i) { return wert(i) === 'nein'; }), z = { von: f.i, kurz: kurz(f, a) };
      if (war) { if (!war.zeilen.some(function (y) { return y.von === z.von && y.kurz === z.kurz; })) war.zeilen.push(z); war.bekannt.marken.push([key, m]); war.beantwortet = war.beantwortet || fertig; wer.forEach(function (i) { if (war.wer.indexOf(i) < 0) war.wer.push(i); }); return; }
      aus.push({ id: id, seite: seite, wer: wer.slice(), beantwortet: fertig, zeilen: [z], bekannt: { text: text(['hauptantrag'], f, a), key: key, marken: [[key, m]] } });
    };
    w.forEach(function (f) { var x = HA[f.art]; if (!x || f.stand !== 'bekommt') return; melden(x, 'einnahmen', f, f.i !== null && er.indexOf(f.i) >= 0 ? [f.i] : er, function (i) { var l = H.einnahmen(pp[i]); return l.indexOf(x) >= 0 ? 'ja' : l.length ? 'nein' : ''; }); });
    jn('asylblg', 'aufenthalt', w.filter(function (f) { return f.art === 'asylblg' && f.stand === 'bekommt'; })); jn('bezug3Jahre', 'frueher', w.filter(function (f) { return /^(ggeld|sozialhilfe)$/.test(f.art) && f.stand === 'bekommt'; }), true);
    jn('andereLeistung', 'lage', w.filter(function (f) { return f.stand !== 'bekommt' && !/^(ggeld|kindergeld)$/.test(f.art); }), true); // Grundsicherungsgeld ist dieser Antrag selbst
    var kg = H.kindergeldFragen(a, tag); w.forEach(function (f) { if (f.art === 'kindergeld' && f.stand === 'bekommt' && kg.indexOf(f.i) >= 0 && pp[f.i].kindergeld === 'nein') melden('kindergeld', 'einnahmen', f, [f.i], function () { return 'nein'; }); });
    return aus;
  }
  function kurz(f, a) { if (f.wo === 'erstellt') return 'Mit SoLo erstellt: Antrag auf ' + NAME[f.art] + '.'; if (f.eigen) return 'Bei „Meine Anträge“ steht: ' + NAME[f.art] + (f.stand === 'beantragt' ? ', beantragt.' : '.'); if (f.wo === 'brutto') return 'In einem anderen Antrag steht: ' + NAME[f.art] + '.'; return 'Bei „' + FB().woher({ a: a }, 'hauptantrag', f.aus, f.wo) + '“ steht: ' + NAME[f.art] + (f.stand === 'beantragt' ? ', beantragt.' : '.'); }
  function bestaetigt(a, b) { b.marken.forEach(function (m) { FB().merkeWeg(a, m[0], m[1]); }); }
  var aussen = { streng: false, wissen: wissen, grad: grad, freibetrag: freibetrag, streit: streit, vorschlag: vorschlag, bestaetigt: bestaetigt, geldLeeren: geldLeeren, hauptantrag: hauptantrag, HA: HA, EIGEN: EIGEN, BEZUG: BEZUG, ZIELE: ZIELE, NAME: NAME, RENTEN: RENTEN }; return aussen;
})();
if (typeof module !== 'undefined' && module.exports) module.exports = LeistungenBekannt;
