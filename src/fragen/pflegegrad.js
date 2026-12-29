// Fragen zum Pflegegrad-Antrag (src/pflegegrad-antrag.js). Form der Tabelle: gemeinsamer Fragen-Bildschirm src/antragsfragen.js, geprüft mit test/fragen-lauf.js. Nur Texte und Speicherorte, kein Rechnen.
// Vereinbarungen: liste mit max: 1 = ein Satz zusammengehöriger Felder (kein Knopf „Weitere“). „Weiß ich nicht“ (weiss: true) kommt als Wert 'weiss' in setz an. frei: true = Feld darf leer bleiben.
// Zahlen in den Hilfen, gelesen am 25.12.2026 auf gesetze-im-internet.de: Pflegezeit höchstens 6 Monate (§ 4 Abs. 1 PflegeZG), Familienpflegezeit höchstens 24 Monate (§ 2 Abs. 1 FPfZG).
// wenn(k) an einer Frage: nur dann unter „ändern“ anbieten. „Du“ = Person 1 der Akte; über andere wird mit Namen gefragt.
var FragenPflegegrad = (function () {
  'use strict';
  /* global Akte, Gleich, PersonenStand, PflegegradAntrag */
  var node = typeof require === 'function', M = function () { return typeof PflegegradAntrag !== 'undefined' ? PflegegradAntrag : node ? require('../pflegegrad-antrag.js') : null; };
  var GL = function () { return typeof Gleich !== 'undefined' ? Gleich : node ? require('../gleich.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); };
  var g = function (k) { return (k.p.pg = k.p.pg || {}); };
  // Name im Satz: {n}. „Diese Person“ mitten im Satz klein
  function mitName(t, n) { return n !== 'Diese Person' ? t.replace(/\{n\}/g, n) : t.replace(/(von|bei|mit) \{n\}/g, '$1 dieser Person').replace(/\{n\}/g, function (m, stelle) { return stelle ? 'diese Person' : n; }); }
  function du(ich, andere) { return function (k) { return k.i ? mitName(andere, k.name) : ich; }; }
  function auszug(o, felder) { var l = {}; o = o || {}; Object.keys(felder).forEach(function (f) { if (o[f] !== undefined) l[f] = o[f]; }); return l; }
  function einfach(id, q) { q.lies = function (k) { return g(k)[id]; }; q.setz = function (k, v) { g(k)[id] = v; }; return q; }
  function jn(id, text, hilfe, wenn, kurz) { var q = einfach(id, { art: 'jn', kurz: kurz, text: text, hilfe: hilfe }); if (wenn) q.wenn = wenn; return q; }
  var plz = { art: 'text', text: 'Postleitzahl', zufall: function () { return '90402'; } };
  var ADRESSE = { str: { art: 'text', text: 'Straße' }, nr: { art: 'text', text: 'Hausnummer' }, plz: plz, ort: { art: 'text', text: 'Ort' } };
  var FESTE = { fest: { art: 'jn', text: 'Hast du eine feste Wohnung?' } }; Object.keys(ADRESSE).forEach(function (f) { FESTE[f] = { art: ADRESSE[f].art, text: ADRESSE[f].text, zufall: ADRESSE[f].zufall, wenn: function (k) { return k.eintrag.fest === 'ja'; } }; });
  var VERTRETER = { vor: { art: 'text', text: 'Vorname' }, nach: { art: 'text', text: 'Nachname' }, str: ADRESSE.str, nr: ADRESSE.nr, plz: plz, ort: ADRESSE.ort, tel: { art: 'text', text: 'Telefon', hilfe: 'Freiwillig', frei: true } };
  var klinik = function (k) { return g(k).art !== 'leistung' && /^(krankenhaus|reha)$/.test(g(k).wo); }, daheim = function (k) { return g(k).art !== 'leistung' && g(k).wo === 'zuhause'; }, zeit = function (k) { return g(k).art !== 'leistung' && /^(zuhause|krankenhaus|reha)$/.test(g(k).wo); };
  function alter(k) { var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(txt(k.p.geb)), t = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(k.tag || '')); return m && t ? +t[1] - +m[3] - ((+t[2] * 100 + +t[3]) < (+m[2] * 100 + +m[1]) ? 1 : 0) : null; }
  // Unter 18: Eltern, Vormund, Pflegeeltern (§ 1688 Abs. 1 BGB), ab 15 auch selbst (§ 36 SGB I, nicht bei privater Versicherung); ab 18 nie Eltern oder Vormund. Gleiche Grenzen wie im Rechenteil
  function wer(k) {
    var x = alter(k), i = !!k.i, eigen = i && k.p.rolle === 'kind' && k.p.beziehung === 'leiblich';
    var kind = [['eltern', eigen ? 'Ich, als Elternteil' : 'Ein Elternteil'], ['vormund', i ? 'Ein Vormund' : 'Mein Vormund', 'Das Gericht hat statt der Eltern eine andere Person für das Kind bestimmt.'], ['pflegeeltern', i ? 'Pflegemutter oder Pflegevater' : 'Meine Pflegemutter oder mein Pflegevater', 'Das geht, wenn das Kind längere Zeit in der Pflegefamilie lebt und Eltern, Vormund oder Gericht nichts anderes bestimmt haben.']];
    if (x !== null && x >= 15 && x < 18 && g(k).versicherung !== 'privat') kind.push(['selbst', i ? mitName('{n} selbst', k.name) : 'Ich selbst', 'Das geht ab 15. Die Pflegekasse soll die Eltern oder den Vormund informieren. Sie können es schriftlich einschränken.']);
    var gross = [['selbst', i ? mitName('{n} selbst', k.name) : 'Ich selbst'], ['bevollmaechtigt', i ? 'Eine Person mit Vollmacht' : 'Jemand mit einer Vollmacht von mir', 'Eine Vollmacht ist ein unterschriebenes Blatt: „Diese Person darf für mich handeln.“'],
      ['betreuer', i ? 'Eine rechtliche Betreuung' : 'Meine rechtliche Betreuung', 'Das Betreuungsgericht hat diese Person bestimmt. Es gibt dazu einen Betreuerausweis. Pflege allein zählt nicht.']];
    return x === null ? gross.concat(kind) : x < 18 ? kind : gross;
  }
  var ICH = { pflegeeltern: 'Bist du die Pflegemutter oder der Pflegevater von {n}?', vormund: 'Bist du der Vormund von {n}?', bevollmaechtigt: 'Hast du die Vollmacht von {n}?', betreuer: 'Bist du die rechtliche Betreuung von {n}?' };
  // „Stimmt das noch?“: aus der Tabelle selbst, damit keine Angabe fehlt, die im Antrag steht. kurz = Bezeichnung; ohne kurz nicht gezeigt. Dritter Wert = Eintrag für „ändern“
  function wertVon(v, k) { return typeof v === 'function' ? v(k) : v; }
  function zeigWert(q, k, v) {
    if (v === undefined || v === null || v === '') return ''; if (v === 'weiss') return 'noch nicht bekannt'; if (q.art === 'jn') return v;
    if (q.art === 'wahl' || q.art === 'mehr') return [].concat(v).map(function (x) { var t = wertVon(q.wahl, k).filter(function (y) { return y[0] === x; })[0]; return t ? t[1] : txt(x); }).join(', ');
    if (q.art !== 'liste') return txt(v); if (!v.length) return '';
    return v.map(function (z) { var kk = Object.assign({}, k, { eintrag: z }); return Object.keys(q.felder).map(function (f) { var w = q.felder[f], t = !w.wenn || w.wenn(kk) ? zeigWert(w, kk, z[f]) : ''; return t; }).filter(Boolean).join(', '); }).filter(Boolean).join('; ');
  }
  function zeigt(k) {
    var aus = []; [fragen, freiwillig].forEach(function (F) { Object.keys(F).forEach(function (id) { var q = F[id], kk = Object.assign({}, k, { x: { id: id, person: k.i } }), t; if (!q.kurz || (q.wenn && !q.wenn(kk)) || (F === fragen && freiwillig[id])) return; t = zeigWert(q, kk, q.lies(kk)); if (t) aus.push([wertVon(q.kurz, kk), t, { id: id, person: k.i, seite: q.seite }]); }); }); return aus;
  }
  function ohneLeer(o) { var n = {}; Object.keys(o || {}).forEach(function (f) { if (txt(o[f])) n[f] = o[f]; }); return n; }

  var WO = [['zuhause', 'Zu Hause'], ['krankenhaus', 'Im Krankenhaus'], ['reha', 'In einer Reha-Klinik'], ['heim', 'In einem Pflegeheim'], ['hospiz', 'In einem Hospiz', 'Ein Hospiz begleitet Menschen am Lebensende.']];
  var LEISTUNG = [['geld', 'Pflegegeld', 'Geld, wenn Angehörige, Freunde oder Nachbarn zu Hause pflegen.'], ['sach', 'Pflegedienst', 'Ein Pflegedienst kommt nach Hause. Die Pflegekasse bezahlt ihn bis zu einem Höchstbetrag.'], ['kombi', 'Beides zusammen', 'Teils pflegt ein Pflegedienst, teils pflegen Angehörige.'],
    ['heim', 'Pflege im Heim', 'Die Pflegekasse zahlt einen Teil der Kosten im Pflegeheim.'], ['beratung', 'Pflegeberatung', 'Eine Fachkraft erklärt, welche Hilfe möglich ist.'], ['entl', 'Entlastungsbetrag', 'Für Hilfe im Alltag, zum Beispiel beim Putzen. Nur anerkannte Angebote oder Pflegedienste. Frag vorher die Pflegekasse.'], ['offen', 'Das weiß ich noch nicht', 'Kein Problem. Im Antrag steht dann: Bitte beraten Sie mich.']];
  var OHNE_ENTL = { heim: 'Den Entlastungsbetrag gibt es nur für die Pflege zu Hause.', neu: 'Seit 2027 gibt es den Entlastungsbetrag bei Pflegegrad 1 nur, wenn der Pflegegrad schon am 31. Dezember 2026 bestand.', ende: 'Bei Pflegegrad 1 gibt es den Entlastungsbetrag seit Juli 2028 nicht mehr.' };
  var KASSE = [['gesetzlich', 'Gesetzlich', 'Zum Beispiel AOK, Barmer, DAK oder TK. Auch, wer über die Familie mitversichert ist.'], ['privat', 'Privat', 'Zum Beispiel Debeka, DKV oder Allianz.'], ['keine', 'Zurzeit gar nicht']], ART = [['erst', 'Zum ersten Mal', 'Es gibt noch keinen Pflegegrad.'], ['leistung', 'Es gibt schon einen Pflegegrad, jetzt geht es um die Leistung', 'Zum Beispiel Pflegegeld, Pflegedienst oder Entlastungsbetrag. Der Pflegegrad bleibt gleich.'], ['hoeher', 'Einen höheren Pflegegrad', 'Es gibt schon einen Pflegegrad, aber die Pflege ist mehr geworden.']];

  var PST = typeof PersonenStand !== 'undefined' ? PersonenStand : node ? require('../personen-stand.js') : null;
  var fragen = {
    personGewechselt: PST.frage(), // anderer Vorname auf derselben Karte: nie still löschen, fragen
    antrag: { art: 'mehr', text: 'Für wen ist der Antrag?', hilfe: 'Du kannst mehrere Personen auswählen. Jede bekommt ein eigenes Schreiben.',
      wahl: function (k) { return (k.a.personen || []).map(function (p, i) { return [String(i), i ? k.namen(i) : 'Für mich']; }); },
      lies: function (k) { return (k.a.personen || []).map(function (p, i) { return (p.pg || {}).antrag === 'ja' ? String(i) : ''; }).filter(Boolean); },
      setz: function (k, v) { (k.a.personen || []).forEach(function (p, i) { var an = v.indexOf(String(i)) >= 0; (p.pg = p.pg || {}).antrag = an ? 'ja' : 'nein'; }); }, nie: function (k, v) { return !((k.a.personen[+v] || {}).pg || {}).antrag; },
      zufall: function (k, z) { var l = k.a.personen.map(function (p, i) { return String(i); }).filter(function () { return z() < 0.6; }); return l.length ? l : ['0']; } },
    anschrift: { art: 'liste', max: 1, text: function (k) { return k.a.personen.length > 1 ? 'Wo wohnt ihr?' : 'Wo wohnst du?'; }, hilfe: 'Die Antwort der Pflegekasse kommt an diese Anschrift.', felder: FESTE,
      lies: function (k) { var ich = k.a.personen[0], o = ich.jn && ich.jn.keinWohnsitz === 'ja' ? { fest: 'nein' } : Object.assign({ fest: txt(ich.str) || (ich.jn || {}).keinWohnsitz === 'nein' ? 'ja' : undefined }, ich); return [auszug(o, FESTE)]; },
      setz: function (k, l) { var ich = k.a.personen[0], o = l[0] || {}; ich.jn = ich.jn || {}; if (o.fest === 'ja' || o.fest === 'nein') ich.jn.keinWohnsitz = o.fest === 'ja' ? 'nein' : 'ja'; if (o.fest === 'ja') Object.keys(ADRESSE).forEach(function (f) { ich[f] = o[f]; }); } },
    post: { art: 'liste', kurz: 'Postanschrift', wenn: function (k) { return (k.a.personen[0].jn || {}).keinWohnsitz === 'ja'; }, max: 1, text: 'An welche Anschrift soll die Post gehen?', hilfe: 'Zum Beispiel eine Beratungsstelle oder Freunde. Frag dort vorher, ob das geht.', felder: ADRESSE, lies: function (k) { return [auszug(g(k).post, ADRESSE)]; }, setz: function (k, l) { g(k).post = Object.assign({}, l[0]); } },
    kasse: { art: 'text', kurz: 'Krankenkasse', text: du('Wie heißt deine Krankenkasse?', 'Bei welcher Krankenkasse ist {n}?'), hilfe: 'Die Pflegekasse gehört zur Krankenkasse. Der Name steht auf der Gesundheitskarte.', lies: function (k) { return k.p.kasse; }, setz: function (k, v) { k.p.kasse = v; } },
    art: einfach('art', { kurz: 'Antrag', art: 'wahl', text: du('Worum geht es bei deinem Antrag?', 'Worum geht es bei dem Antrag für {n}?'), wahl: ART }),
    pflegegrad: einfach('pflegegrad', { kurz: 'Pflegegrad', art: 'wahl', text: du('Welchen Pflegegrad hast du?', 'Welchen Pflegegrad hat {n}?'), hilfe: 'Er steht im Bescheid der Pflegekasse.', wahl: ['1', '2', '3', '4', '5'].map(function (x) { return [x, 'Pflegegrad ' + x]; }), wenn: function (k) { return g(k).art === 'leistung'; } }),
    pg1Bestand: jn('pg1Bestand', du('Hattest du den Pflegegrad 1 schon am 31. Dezember 2026?', 'Hatte {n} den Pflegegrad 1 schon am 31. Dezember 2026?'), 'Schau auf den Bescheid der Pflegekasse. Davon hängt ab, ob es den Entlastungsbetrag noch gibt.', function (k) { return M().pg1Neu(g(k), k.tag); }, 'Pflegegrad 1 schon am 31. Dezember 2026'),
    versicherung: einfach('versicherung', { kurz: 'Krankenversicherung', art: 'wahl', text: du('Wie bist du krankenversichert?', 'Wie ist {n} krankenversichert?'), wahl: KASSE, hilfe: 'Im Zweifel hilft ein Blick auf die Karte der Krankenkasse.' }),
    // Nur bei einem Widerspruch: dieselbe Angabe aus einem anderen Antrag
    gesetzlich: { art: 'jn', text: du('Bist du in der gesetzlichen Krankenversicherung?', 'Ist {n} in der gesetzlichen Krankenversicherung?'), hilfe: 'Auch freiwillig oder über die Familie mitversichert. Die Antwort gilt für alle Anträge.', lies: function (k) { return (k.p.jn || {}).gesetzlich; }, setz: function (k, v) { (k.p.jn = k.p.jn || {}).gesetzlich = v; } },
    vnr: { art: 'text', kurz: 'Versichertennummer', weiss: true, text: du('Wie ist deine Versichertennummer?', 'Welche Versichertennummer hat {n}?'), hilfe: 'Sie steht auf der Gesundheitskarte: ein Buchstabe und neun Ziffern. Private Versicherungen haben andere Nummern.',
      lies: function (k) { return g(k).vnrUnbekannt === true ? 'weiss' : g(k).vnr; }, setz: function (k, v) { var o = g(k); delete o.vnrUnbekannt; if (v === 'weiss') { o.vnrUnbekannt = true; if (txt(o.vnr)) o.vnrVorher = o.vnr; delete o.vnr; } else { o.vnr = v || o.vnrVorher; delete o.vnrVorher; } } },
    leistungen: einfach('leistungen', { kurz: 'Gewünschte Hilfe', art: 'mehr', text: du('Welche Hilfe wünschst du dir?', 'Welche Hilfe ist für {n} gewünscht?'), hilfe: function (k) { return OHNE_ENTL[g(k).art === 'leistung' ? M().ohneEntl(g(k), k.tag) : ''] || 'Du kannst mehreres ankreuzen und es später noch ändern.'; }, wahl: function (k) { return LEISTUNG.filter(function (y) { return y[0] === 'offen' || M().moeglich(g(k), y[0], k.tag); }); }, zufall: function (k, z) { return g(k).art === 'leistung' ? z.aus(g(k).pflegegrad === '1' || M().ohneEntl(g(k), k.tag) ? (M().ohneEntl(g(k), k.tag) ? [['beratung'], ['offen']] : [['entl'], ['beratung', 'entl'], ['offen']]) : [['geld', 'entl'], ['sach'], ['entl'], ['offen']]) : z.aus([['geld'], ['sach', 'beratung'], ['kombi'], ['heim'], ['offen']]); } }),
    wo: einfach('wo', { kurz: 'Zurzeit', art: 'wahl', text: du('Wo bist du zurzeit?', 'Wo ist {n} zurzeit?'), hilfe: 'In manchen Fällen muss die Begutachtung schneller gehen.', wahl: WO }),
    heimAnschrift: einfach('heimAnschrift', { kurz: 'Pflegeheim', art: 'text', text: 'Wie heißt das Pflegeheim und wo ist es?', hilfe: 'Name, Straße, Hausnummer, Postleitzahl und Ort.', wenn: function (k) { return g(k).wo === 'heim'; } }),
    weiter: jn('weiter', 'Muss schon dort geprüft werden, wie die Pflege nach der Entlassung weitergeht?', 'Zum Beispiel, weil es danach ohne Pflege nicht geht. Der Sozialdienst dort hilft weiter.', klinik, 'Prüfung schon in der Klinik nötig'),
    palliativ: jn('palliativ', du('Wirst du zu Hause palliativ versorgt?', 'Wird {n} zu Hause palliativ versorgt?'), 'Das heißt: Bei einer schweren, nicht heilbaren Krankheit werden Schmerzen und Beschwerden gelindert.', daheim, 'Palliative Versorgung zu Hause'),
    pflegezeit: jn('pflegezeit', du('Hat jemand beim eigenen Arbeitgeber Pflegezeit angekündigt, um dich zu pflegen?', 'Hat jemand beim eigenen Arbeitgeber Pflegezeit angekündigt, um {n} zu pflegen?'), 'Pflegezeit heißt: bis zu 6 Monate ganz oder teilweise frei von der Arbeit.', zeit, 'Pflegezeit angekündigt'),
    familienpflegezeit: jn('familienpflegezeit', du('Hat jemand mit dem Arbeitgeber Familienpflegezeit vereinbart, um dich zu pflegen?', 'Hat jemand mit dem Arbeitgeber Familienpflegezeit vereinbart, um {n} zu pflegen?'), 'Familienpflegezeit heißt: bis zu 24 Monate weniger Stunden arbeiten.', zeit, 'Familienpflegezeit vereinbart'),
    schreibt: { art: 'wahl', kurz: 'Antrag stellt', text: du('Wer stellt den Antrag und unterschreibt ihn?', 'Wer stellt den Antrag für {n} und unterschreibt ihn?'), hilfe: function (k) { var x = alter(k); return x !== null && x < 18 ? 'Unter 15 unterschreibt immer eine erwachsene Person. Wer nur beim Ausfüllen hilft, unterschreibt nicht.' : 'Wer nur beim Ausfüllen hilft, unterschreibt nicht.'; }, wahl: wer,
      lies: function (k) { return g(k).schreibt; }, setz: function (k, v) { var o = g(k); if (o.schreibt !== v) { delete o.vertreter; delete o.vertreterIch; } o.schreibt = v; } }, // andere Vertretung: alte Angaben gehören einem anderen Menschen
    vertreterIch: { art: 'jn', kurz: 'Das bist du', hilfe: 'Bei „Nein“ fragen wir nach Namen und Anschrift dieser Person.', wenn: function (k) { return !!k.i && ICH[g(k).schreibt] !== undefined; }, text: function (k) { return mitName(ICH[g(k).schreibt] || ICH.betreuer, k.name); }, lies: function (k) { return g(k).vertreterIch; }, setz: function (k, v) { g(k).vertreterIch = v; } },
    vertreter: { art: 'liste', kurz: 'Person, die den Antrag stellt', max: 1, text: du('Wer stellt den Antrag für dich?', 'Wer stellt den Antrag für {n}?'), hilfe: 'Name und Anschrift der Person, die unterschreibt.', felder: VERTRETER, wenn: function (k) { return !!g(k).schreibt && g(k).schreibt !== 'selbst' && !(k.i && g(k).vertreterIch === 'ja'); }, lies: function (k) { return [auszug(g(k).vertreter, VERTRETER)]; }, setz: function (k, l) { g(k).vertreter = ohneLeer(l[0]); } },
    stand: { art: 'stand', ersteMalStill: true, text: du('Stimmen deine Angaben zum Pflegegrad noch?', 'Stimmen die Angaben zum Pflegegrad von {n} noch?'), hilfe: 'Sie sind aus einem früheren Monat. Ändere, was nicht mehr stimmt.',
      aendern: function (k) { return zeigt(k).map(function (z) { return z[2]; }); }, zeigt: zeigt, lies: function (k) { return g(k).stand === k.tag; }, setz: function (k) { M().bestaetige(k.a, k.i, k.tag); } }
  };
  // Freiwilliges, das vonHand() als „offen:<Kürzel>“ nennt: Der Bildschirm fragt es unter „Mehr angeben (freiwillig)“
  var freiwillig = {
    // Die Anschrift gehört zu einer bestimmten Kasse: kasseFuer = Name der Kasse dazu. Nach einem Wechsel (auch in einem anderen Antrag) gilt sie nicht mehr
    kasseAnschrift: { art: 'text', seite: 'pgAntrag', kurz: 'Anschrift der Pflegekasse', text: 'Wie ist die Anschrift der Pflegekasse?', hilfe: 'Straße, Hausnummer, Postleitzahl und Ort. Sie steht auf Briefen der Krankenkasse.', lies: function (k) { var o = g(k); return GL().name(o.kasseFuer, k.p.kasse) ? o.kasseAnschrift : undefined; }, setz: function (k, v) { var o = g(k); o.kasseAnschrift = v; o.kasseFuer = txt(k.p.kasse); } },
    termin: einfach('termin', { art: 'text', seite: 'pgAntrag', kurz: 'Kontakt für den Termin', text: 'Wer soll wegen des Termins zur Begutachtung angerufen werden?', hilfe: 'Name und Telefonnummer. Zum Beispiel, wer beim Besuch dabei sein möchte.' })
  };
  Object.keys(freiwillig).forEach(function (id) { fragen[id] = freiwillig[id]; }); // auch unter „ändern“ zu öffnen
  var OFFEN = { kasseAnschrift: 'Anschrift der Pflegekasse eintragen. Sie ist meist dieselbe wie bei der Krankenkasse.', termin: 'Freiwillig: Name und Telefon der Person dazuschreiben, die den Termin zur Begutachtung ausmacht' };

  return {
    antrag: 'pflegegrad', name: 'Pflegegrad', kurz: 'Ein kurzer Brief an die Pflegekasse. Damit beantragst du Hilfe bei der Pflege.', modul: M,
    briefText: 'Unterschreib den Brief und schick ihn bald ab. Heb einen Nachweis auf, dass du ihn abgegeben hast.', // nicht der allgemeine Satz „dann zählt der Tag, an dem er ankommt“: beim Entlastungsbetrag falsch, sonst zählt der Monat (steht unter „Musst du noch machen“)
    laender: null,
    seiten: { pgWer: { titel: 'Für wen ist der Antrag?', hilfe: '' }, person: { titel: 'Zur Person', hilfe: '' }, kasse: { titel: 'Krankenkasse', hilfe: '' }, pgAntrag: { titel: 'Zum Pflegegrad', hilfe: 'Schick den Brief bald ab, auch wenn noch Unterlagen fehlen.' } },
    fragen: fragen, freiwillig: freiwillig,
    hand: {
      ortDatum: 'Ort und Datum eintragen', unterschrift: 'Unterschreiben. Es unterschreibt die Person, die den Antrag stellt.', sofortAbschicken: 'Sofort abschicken: Der Monat des Antrags zählt. Für Monate davor gibt es in der Regel kein Geld.',
      sofortGeldDienst: 'Sofort abschicken: Für Pflegegeld und Pflegedienst zählt der Monat des Antrags.', sofortHeim: 'Sofort abschicken: Für die Pflege im Heim zählt der Monat des Antrags.',
      'offen:': function (rest) { return OFFEN[rest] || 'Freiwillig: weitere Angaben'; }, vnr: 'Versichertennummer eintragen. Sie steht auf der Gesundheitskarte.', bisherigerPflegegrad: 'Den Pflegegrad dazuschreiben, den es schon gibt',
      vollmacht: 'Kopie der Vollmacht beilegen', betreuerausweis: 'Kopie des Betreuerausweises beilegen', nachweisPflege: 'Nachweis über das Pflegeverhältnis beilegen, zum Beispiel den Pflegevertrag oder die Bescheinigung des Jugendamts', pflegeelternHinweis: 'Pflegeeltern dürfen den Antrag nur stellen, wenn Eltern, Vormund oder Familiengericht nichts anderes bestimmt haben. Im Zweifel vorher das Jugendamt fragen.', selbstAb15: 'Ab 15 geht der Antrag ohne die Eltern. Die Pflegekasse soll die Eltern oder den Vormund aber informieren. Sie können es schriftlich einschränken.', bestallungsurkunde: 'Kopie der Urkunde über die Vormundschaft beilegen (Bestallungsurkunde)',
      entlBelege: 'Den Entlastungsbetrag gibt es auch ohne Antrag. Reiche die Rechnungen bald ein. Geld, das du nicht nutzt, kann verfallen. Frag die Pflegekasse, bis wann.',
      entlPg1: 'Entlastungsbetrag bei Pflegegrad 1: Das ist noch möglich, aber nicht auf Dauer. Frag die Pflegekasse, wie lange noch.', heimPg1: 'Pflege im Heim bei Pflegegrad 1: Geld gibt es nur noch, wenn die Pflegekasse schon 2026 dafür gezahlt hat. Frag dort nach.',
      geldBeratung: 'Wer Pflegegeld bekommt, muss sich alle sechs Monate zu Hause beraten lassen. Das kostet nichts. Ohne den Termin kann die Pflegekasse das Pflegegeld kürzen.', kombiBindung: 'Pflegegeld und Pflegedienst zusammen: Die gewählte Aufteilung gilt für sechs Monate.',
      pflegegeldImHeim: 'Pflegegeld ist für die Pflege zu Hause gedacht. Bitte frag die Pflegekasse, was im Heim möglich ist.', konto: 'Konto für das Pflegegeld: Das trägst du später in das Formular der Pflegekasse ein.', formularDerKasse: 'Die Pflegekasse schickt danach meist ein eigenes Formular. Dafür hilft das Datenblatt von SoLo.'
    },
    gruende: { widerspruch: function (k) { return (k.x || {}).id === 'personGewechselt' ? 'Auf dieser Karte steht jetzt ein anderer Vorname. Sag uns kurz, was stimmt. Bis dahin füllen wir nichts aus.' : 'Das passt nicht zu einer anderen Angabe. Bitte prüfe die Antwort.'; }, veraltet: 'Diese Angaben sind aus einem früheren Monat. Bitte prüfe, ob sie noch stimmen.', pruefen: 'Ohne Pflegeversicherung gibt es keine zuständige Pflegekasse. Frag eine Krankenkasse nach der Versicherung und das Sozialamt nach Hilfe zur Pflege.' },
    lauf: function (a) { if (!(a.personen || []).length) return; (typeof Akte !== 'undefined' ? Akte : require('../akte.js')).kennungen(a); M().aufraeumen(a); }
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FragenPflegegrad;
