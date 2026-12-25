// Fragen zum Pflegegrad-Antrag (src/pflegegrad-antrag.js). Form der Tabelle: gemeinsamer Fragen-Bildschirm src/antragsfragen.js, geprüft mit test/fragen-lauf.js. Nur Texte und Speicherorte, kein Rechnen.
// Vereinbarungen: liste mit max: 1 = ein Satz zusammengehöriger Felder (kein Knopf „Weitere“). „Weiß ich nicht“ (weiss: true) kommt als Wert 'weiss' in setz an. frei: true = Feld darf leer bleiben.
// Zahlen in den Hilfen, gelesen am 25.12.2026 auf gesetze-im-internet.de: Pflegezeit höchstens 6 Monate (§ 4 Abs. 1 PflegeZG), Familienpflegezeit höchstens 24 Monate (§ 2 Abs. 1 FPfZG).
// wenn(k) an einer Frage: nur dann unter „ändern“ anbieten. „Du“ = Person 1 der Akte; über andere wird mit Namen gefragt.
var FragenPflegegrad = (function () {
  'use strict';
  /* global PflegegradAntrag */
  var node = typeof require === 'function', M = function () { return typeof PflegegradAntrag !== 'undefined' ? PflegegradAntrag : node ? require('../pflegegrad-antrag.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  var g = function (k) { return (k.p.pg = k.p.pg || {}); };
  // Name im Satz: {n}. „Diese Person“ mitten im Satz klein
  function mitName(t, n) { return n !== 'Diese Person' ? t.replace(/\{n\}/g, n) : t.replace(/(von|bei|mit) \{n\}/g, '$1 dieser Person').replace(/\{n\}/g, function (m, stelle) { return stelle ? 'diese Person' : n; }); }
  function du(ich, andere) { return function (k) { return k.i ? mitName(andere, k.name) : ich; }; }
  function auszug(o, felder) { var l = {}; o = o || {}; Object.keys(felder).forEach(function (f) { if (o[f] !== undefined) l[f] = o[f]; }); return l; }
  function einfach(id, q) { q.lies = function (k) { return g(k)[id]; }; q.setz = function (k, v) { g(k)[id] = v; }; return q; }
  function jn(id, text, hilfe, wenn) { var q = einfach(id, { art: 'jn', text: text, hilfe: hilfe }); if (wenn) q.wenn = wenn; return q; }
  var plz = { art: 'text', text: 'Postleitzahl', zufall: function () { return '90402'; } };
  var ADRESSE = { str: { art: 'text', text: 'Straße' }, nr: { art: 'text', text: 'Hausnummer' }, plz: plz, ort: { art: 'text', text: 'Ort' } };
  var FESTE = { fest: { art: 'jn', text: 'Hast du eine feste Wohnung?' } }; Object.keys(ADRESSE).forEach(function (f) { FESTE[f] = { art: ADRESSE[f].art, text: ADRESSE[f].text, zufall: ADRESSE[f].zufall, wenn: function (k) { return k.eintrag.fest === 'ja'; } }; });
  var VERTRETER = { vor: { art: 'text', text: 'Vorname' }, nach: { art: 'text', text: 'Nachname' }, str: ADRESSE.str, nr: ADRESSE.nr, plz: plz, ort: ADRESSE.ort, tel: { art: 'text', text: 'Telefon', hilfe: 'Freiwillig', frei: true } };
  var klinik = function (k) { return /^(krankenhaus|reha)$/.test(g(k).wo); }, daheim = function (k) { return g(k).wo === 'zuhause'; }, zeit = function (k) { return /^(zuhause|krankenhaus|reha)$/.test(g(k).wo); };
  function alter(k) { var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(txt(k.p.geb)), t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(k.tag || '')); return m && t ? +t[1] - +m[3] - ((+t[2] * 100 + +t[3]) < (+m[2] * 100 + +m[1]) ? 1 : 0) : null; }
  // Unter 18 nur Eltern oder Vormund, ab 18 nie (gleiche Grenze wie im Rechenteil)
  function wer(k) {
    var x = alter(k), i = !!k.i, eigen = i && k.p.rolle === 'kind' && k.p.beziehung === 'leiblich';
    var kind = [['eltern', eigen ? 'Ich, als Elternteil' : 'Ein Elternteil'], ['vormund', i ? 'Ein Vormund' : 'Mein Vormund', 'Das Gericht hat statt der Eltern eine andere Person für das Kind bestimmt.']];
    var gross = [['selbst', i ? mitName('{n} selbst', k.name) : 'Ich selbst'], ['bevollmaechtigt', i ? 'Eine Person mit Vollmacht' : 'Jemand mit einer Vollmacht von mir', 'Eine Vollmacht ist ein unterschriebenes Blatt: „Diese Person darf für mich handeln.“'],
      ['betreuer', i ? 'Eine rechtliche Betreuung' : 'Meine rechtliche Betreuung', 'Das Betreuungsgericht hat diese Person bestimmt. Es gibt dazu einen Betreuerausweis. Pflege allein zählt nicht.']];
    return x === null ? gross.concat(kind) : x < 18 ? kind : gross;
  }
  var ICH = { vormund: 'Bist du der Vormund von {n}?', bevollmaechtigt: 'Hast du die Vollmacht von {n}?', betreuer: 'Bist du die rechtliche Betreuung von {n}?' };
  function beschriftet(liste, v) { var t = liste.filter(function (x) { return x[0] === v; })[0]; return t ? t[1] : ''; }
  function ohneLeer(o) { var n = {}; Object.keys(o || {}).forEach(function (f) { if (txt(o[f])) n[f] = o[f]; }); return n; }

  var WO = [['zuhause', 'Zu Hause'], ['krankenhaus', 'Im Krankenhaus'], ['reha', 'In einer Reha-Klinik'], ['heim', 'In einem Pflegeheim'], ['hospiz', 'In einem Hospiz', 'Ein Hospiz begleitet Menschen am Lebensende.']];
  var LEISTUNG = [['geld', 'Pflegegeld', 'Geld, wenn Angehörige, Freunde oder Nachbarn zu Hause pflegen.'], ['sach', 'Pflegedienst', 'Ein Pflegedienst kommt nach Hause. Die Pflegekasse bezahlt ihn bis zu einem Höchstbetrag.'], ['kombi', 'Beides zusammen', 'Teils pflegt ein Pflegedienst, teils pflegen Angehörige.'],
    ['heim', 'Pflege im Heim', 'Die Pflegekasse zahlt einen Teil der Kosten im Pflegeheim.'], ['beratung', 'Pflegeberatung', 'Eine Fachkraft erklärt, welche Hilfe möglich ist.'], ['offen', 'Das weiß ich noch nicht', 'Kein Problem. Im Antrag steht dann: Bitte beraten Sie mich.']];
  var KASSE = [['gesetzlich', 'Gesetzlich', 'Zum Beispiel AOK, Barmer, DAK oder TK. Auch, wer über die Familie mitversichert ist.'], ['privat', 'Privat', 'Zum Beispiel Debeka, DKV oder Allianz.']], ART = [['erst', 'Zum ersten Mal', 'Es gibt noch keinen Pflegegrad.'], ['hoeher', 'Einen höheren Pflegegrad', 'Es gibt schon einen Pflegegrad, aber die Pflege ist mehr geworden.']];

  var fragen = {
    antrag: { art: 'mehr', text: 'Für wen möchtest du einen Pflegegrad beantragen?', hilfe: 'Du kannst mehrere Personen auswählen. Jede bekommt ein eigenes Schreiben.',
      wahl: function (k) { return (k.a.personen || []).map(function (p, i) { return [String(i), i ? k.namen(i) : 'Für mich']; }); },
      lies: function (k) { return (k.a.personen || []).map(function (p, i) { return (p.pg || {}).antrag === 'ja' ? String(i) : ''; }).filter(Boolean); },
      setz: function (k, v) { (k.a.personen || []).forEach(function (p, i) { var an = v.indexOf(String(i)) >= 0; if (an || p.pg) (p.pg = p.pg || {}).antrag = an ? 'ja' : 'nein'; }); },
      zufall: function (k, z) { var l = k.a.personen.map(function (p, i) { return String(i); }).filter(function () { return z() < 0.6; }); return l.length ? l : ['0']; } },
    anschrift: { art: 'liste', max: 1, text: function (k) { return k.a.personen.length > 1 ? 'Wo wohnt ihr?' : 'Wo wohnst du?'; }, hilfe: 'Die Antwort der Pflegekasse kommt an diese Anschrift.', felder: FESTE,
      lies: function (k) { var ich = k.a.personen[0], o = ich.jn && ich.jn.keinWohnsitz === 'ja' ? { fest: 'nein' } : Object.assign({ fest: txt(ich.str) || (ich.jn || {}).keinWohnsitz === 'nein' ? 'ja' : undefined }, ich); return [auszug(o, FESTE)]; },
      setz: function (k, l) { var ich = k.a.personen[0], o = l[0] || {}; ich.jn = ich.jn || {}; if (o.fest === 'ja' || o.fest === 'nein') ich.jn.keinWohnsitz = o.fest === 'ja' ? 'nein' : 'ja'; if (o.fest === 'ja') Object.keys(ADRESSE).forEach(function (f) { ich[f] = o[f]; }); } },
    post: { art: 'liste', max: 1, text: 'An welche Anschrift soll die Post gehen?', hilfe: 'Zum Beispiel eine Beratungsstelle oder Freunde. Frag dort vorher, ob das geht.', felder: ADRESSE, lies: function (k) { return [auszug(g(k).post, ADRESSE)]; }, setz: function (k, l) { g(k).post = Object.assign({}, l[0]); } },
    kasse: { art: 'text', text: du('Wie heißt deine Krankenkasse?', 'Bei welcher Krankenkasse ist {n}?'), hilfe: 'Die Pflegekasse gehört zur Krankenkasse. Der Name steht auf der Gesundheitskarte.', lies: function (k) { return k.p.kasse; }, setz: function (k, v) { k.p.kasse = v; } },
    art: einfach('art', { art: 'wahl', text: du('Beantragst du zum ersten Mal einen Pflegegrad oder einen höheren?', 'Geht es für {n} um den ersten Pflegegrad oder um einen höheren?'), wahl: ART }),
    versicherung: einfach('versicherung', { art: 'wahl', text: du('Wie bist du krankenversichert?', 'Wie ist {n} krankenversichert?'), wahl: KASSE, hilfe: 'Im Zweifel hilft ein Blick auf die Karte der Krankenkasse.' }),
    // Nur bei einem Widerspruch: dieselbe Angabe aus einem anderen Antrag
    gesetzlich: { art: 'jn', text: du('Bist du in der gesetzlichen Krankenversicherung?', 'Ist {n} in der gesetzlichen Krankenversicherung?'), hilfe: 'Auch freiwillig oder über die Familie mitversichert. Die Antwort gilt für alle Anträge.', lies: function (k) { return (k.p.jn || {}).gesetzlich; }, setz: function (k, v) { (k.p.jn = k.p.jn || {}).gesetzlich = v; } },
    vnr: { art: 'text', weiss: true, text: du('Wie ist deine Versichertennummer?', 'Welche Versichertennummer hat {n}?'), hilfe: 'Sie steht auf der Gesundheitskarte: ein Buchstabe und neun Ziffern. Private Versicherungen haben andere Nummern.',
      lies: function (k) { return g(k).vnrUnbekannt === true ? 'weiss' : g(k).vnr; }, setz: function (k, v) { var o = g(k); delete o.vnrUnbekannt; if (v === 'weiss') { o.vnrUnbekannt = true; if (txt(o.vnr)) o.vnrVorher = o.vnr; delete o.vnr; } else { o.vnr = v || o.vnrVorher; delete o.vnrVorher; } } },
    leistungen: einfach('leistungen', { art: 'mehr', text: du('Welche Hilfe wünschst du dir?', 'Welche Hilfe ist für {n} gewünscht?'), hilfe: 'Du kannst mehreres ankreuzen und es später noch ändern.', wahl: LEISTUNG, zufall: function (k, z) { return z.aus([['geld'], ['sach', 'beratung'], ['kombi'], ['heim'], ['offen']]); } }),
    wo: einfach('wo', { art: 'wahl', text: du('Wo bist du zurzeit?', 'Wo ist {n} zurzeit?'), hilfe: 'In manchen Fällen muss die Begutachtung schneller gehen.', wahl: WO }),
    heimAnschrift: einfach('heimAnschrift', { art: 'text', text: 'Wie heißt das Pflegeheim und wo ist es?', hilfe: 'Name, Straße, Hausnummer, Postleitzahl und Ort.', wenn: function (k) { return g(k).wo === 'heim'; } }),
    weiter: jn('weiter', 'Muss schon dort geprüft werden, wie die Pflege nach der Entlassung weitergeht?', 'Zum Beispiel, weil es danach ohne Pflege nicht geht. Der Sozialdienst dort hilft weiter.', klinik),
    palliativ: jn('palliativ', du('Wirst du zu Hause palliativ versorgt?', 'Wird {n} zu Hause palliativ versorgt?'), 'Das heißt: Bei einer schweren, nicht heilbaren Krankheit werden Schmerzen und Beschwerden gelindert.', daheim),
    pflegezeit: jn('pflegezeit', du('Hat jemand beim eigenen Arbeitgeber Pflegezeit angekündigt, um dich zu pflegen?', 'Hat jemand beim eigenen Arbeitgeber Pflegezeit angekündigt, um {n} zu pflegen?'), 'Pflegezeit heißt: bis zu 6 Monate ganz oder teilweise frei von der Arbeit.', zeit),
    familienpflegezeit: jn('familienpflegezeit', du('Hat jemand mit dem Arbeitgeber Familienpflegezeit vereinbart, um dich zu pflegen?', 'Hat jemand mit dem Arbeitgeber Familienpflegezeit vereinbart, um {n} zu pflegen?'), 'Familienpflegezeit heißt: bis zu 24 Monate weniger Stunden arbeiten.', zeit),
    schreibt: { art: 'wahl', text: du('Wer stellt den Antrag und unterschreibt ihn?', 'Wer stellt den Antrag für {n} und unterschreibt ihn?'), hilfe: function (k) { var x = alter(k); return x !== null && x < 18 ? 'Für Kinder und Jugendliche unter 18 unterschreiben die Eltern oder ein Vormund.' : 'Wer nur beim Ausfüllen hilft, unterschreibt nicht.'; }, wahl: wer,
      lies: function (k) { return g(k).schreibt; }, setz: function (k, v) { var o = g(k); if (o.schreibt !== v) { delete o.vertreter; delete o.vertreterIch; } o.schreibt = v; } }, // andere Vertretung: alte Angaben gehören einem anderen Menschen
    vertreterIch: { art: 'jn', hilfe: 'Bei „Nein“ fragen wir nach Namen und Anschrift dieser Person.', wenn: function (k) { return !!k.i && ICH[g(k).schreibt] !== undefined; }, text: function (k) { return mitName(ICH[g(k).schreibt] || ICH.betreuer, k.name); }, lies: function (k) { return g(k).vertreterIch; }, setz: function (k, v) { g(k).vertreterIch = v; } },
    vertreter: { art: 'liste', max: 1, text: du('Wer stellt den Antrag für dich?', 'Wer stellt den Antrag für {n}?'), hilfe: 'Name und Anschrift der Person, die unterschreibt.', felder: VERTRETER, wenn: function (k) { return !!g(k).schreibt && g(k).schreibt !== 'selbst' && !(k.i && g(k).vertreterIch === 'ja'); }, lies: function (k) { return [auszug(g(k).vertreter, VERTRETER)]; }, setz: function (k, l) { g(k).vertreter = ohneLeer(l[0]); } },
    stand: { art: 'stand', ersteMalStill: true, text: du('Stimmen deine Angaben zum Pflegegrad noch?', 'Stimmen die Angaben zum Pflegegrad von {n} noch?'), hilfe: 'Sie sind aus einem früheren Monat. Ändere, was nicht mehr stimmt.',
      aendern: ['art', 'versicherung', 'kasse', 'vnr', 'leistungen', 'wo', 'heimAnschrift', 'weiter', 'palliativ', 'pflegezeit', 'familienpflegezeit', 'schreibt', 'vertreterIch', 'vertreter'],
      zeigt: function (k) {
        var o = g(k), z = [], t = function (n, v) { if (txt(v)) z.push([n, txt(v)]); }, l = Array.isArray(o.leistungen) ? o.leistungen : [], v = o.vertreter || {};
        t('Antrag', beschriftet(ART, o.art)); t('Krankenversicherung', beschriftet(KASSE, o.versicherung)); t('Krankenkasse', k.p.kasse); t('Versichertennummer', o.vnrUnbekannt === true ? 'noch nicht bekannt' : o.vnr); t('Gewünschte Hilfe', LEISTUNG.filter(function (x) { return l.indexOf(x[0]) >= 0; }).map(function (x) { return x[1]; }).join(', '));
        t('Zurzeit', beschriftet(WO, o.wo)); if (o.wo === 'heim') t('Pflegeheim', o.heimAnschrift); if (klinik(k)) t('Prüfung schon in der Klinik nötig', o.weiter); if (daheim(k)) t('Palliative Versorgung zu Hause', o.palliativ); if (zeit(k)) { t('Pflegezeit angekündigt', o.pflegezeit); t('Familienpflegezeit vereinbart', o.familienpflegezeit); }
        t('Antrag stellt', beschriftet(wer(k), o.schreibt)); if (k.i && ICH[o.schreibt] && o.vertreterIch === 'ja') t('Das bist du', 'ja'); else if (o.schreibt !== 'selbst') { t('Name', txt(v.vor) + ' ' + txt(v.nach)); t('Anschrift', [txt(v.str) + ' ' + txt(v.nr), txt(v.plz) + ' ' + txt(v.ort)].map(txt).filter(Boolean).join(', ')); t('Telefon', v.tel); } return z;
      }, lies: function (k) { return g(k).stand === k.tag; }, setz: function (k) { M().bestaetige(k.a, k.i, k.tag); } }
  };
  // Freiwilliges, das vonHand() als „offen:<Kürzel>“ nennt: Der Bildschirm fragt es unter „Mehr angeben (freiwillig)“
  var freiwillig = {
    kasseAnschrift: einfach('kasseAnschrift', { art: 'text', seite: 'pgAntrag', text: 'Wie ist die Anschrift der Pflegekasse?', hilfe: 'Straße, Hausnummer, Postleitzahl und Ort. Sie steht auf Briefen der Krankenkasse.' }),
    termin: einfach('termin', { art: 'text', seite: 'pgAntrag', text: 'Wer soll wegen des Termins zur Begutachtung angerufen werden?', hilfe: 'Name und Telefonnummer. Zum Beispiel, wer beim Besuch dabei sein möchte.' })
  };
  var OFFEN = { kasseAnschrift: 'Anschrift der Pflegekasse eintragen. Sie ist meist dieselbe wie bei der Krankenkasse.', termin: 'Freiwillig: Name und Telefon der Person dazuschreiben, die den Termin zur Begutachtung ausmacht' };

  return {
    antrag: 'pflegegrad', name: 'Pflegegrad', kurz: 'Ein kurzer Brief an die Pflegekasse. Damit beantragst du Hilfe bei der Pflege.', modul: M, laender: null,
    seiten: { pgWer: { titel: 'Für wen ist der Antrag?', hilfe: '' }, person: { titel: 'Zur Person', hilfe: '' }, kasse: { titel: 'Krankenkasse', hilfe: '' }, pgAntrag: { titel: 'Zum Pflegegrad', hilfe: 'Schick den Antrag sofort ab, auch wenn noch Unterlagen fehlen. Der Monat des Antrags zählt.' } },
    fragen: fragen, freiwillig: freiwillig,
    hand: {
      ortDatum: 'Ort und Datum eintragen', unterschrift: 'Unterschreiben. Es unterschreibt die Person, die den Antrag stellt.', sofortAbschicken: 'Sofort abschicken: Der Monat des Antrags zählt. Für Monate davor gibt es in der Regel kein Geld.',
      'offen:': function (rest) { return OFFEN[rest] || 'Freiwillig: weitere Angaben'; }, vnr: 'Versichertennummer eintragen. Sie steht auf der Gesundheitskarte.', bisherigerPflegegrad: 'Den Pflegegrad dazuschreiben, den es schon gibt',
      vollmacht: 'Kopie der Vollmacht beilegen', betreuerausweis: 'Kopie des Betreuerausweises beilegen', bestallungsurkunde: 'Kopie der Urkunde über die Vormundschaft beilegen (Bestallungsurkunde)',
      pflegegeldImHeim: 'Pflegegeld ist für die Pflege zu Hause gedacht. Bitte frag die Pflegekasse, was im Heim möglich ist.', konto: 'Konto für das Pflegegeld: Das trägst du später in das Formular der Pflegekasse ein.', formularDerKasse: 'Die Pflegekasse schickt danach meist ein eigenes Formular. Dafür hilft das Datenblatt von SoLo.'
    },
    gruende: { widerspruch: 'Das passt nicht zu einer anderen Angabe. Bitte prüfe die Antwort.', veraltet: 'Diese Angaben sind aus einem früheren Monat. Bitte prüfe, ob sie noch stimmen.' },
    lauf: function () {}
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenPflegegrad;
