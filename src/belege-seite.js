// „Vom Papier übernehmen“ (Auftrag David 25.12.2026): Seite im Blatt des Antragswegs. Papier fotografieren oder Datei wählen → lesen auf dem Gerät → „Stimmt das so?“ → bestätigte Werte in den Antrag.
//  - Aufbau (David 25.12.2026): Handy eine Sache pro Seite – ein Wert nach dem anderen, dann „Das kommt in deinen Antrag“. PC gleicher Rahmen: links das Papier, rechts der eine Wert.
//  - Nie still: Jeder Wert wird einzeln bestätigt. Bei unsicheren Werten und wenn im Antrag schon etwas anderes steht, gibt es zwei gleich starke Knöpfe und keinen Vorschlag.
//  - Steht im Antrag schon ein Lohn oder ein Arbeitgeber, kann das Papier auch von einer zweiten Arbeit sein: drei gleich starke Knöpfe (statt des alten · beides · so lassen). SoLo ersetzt nie von allein.
//  - Steht im Antrag „ein Betrag für alles“, fragt SoLo einmal vorab, ob die einzelnen Beträge gelten sollen; umgestellt wird erst beim Übernehmen.
//  - Leben mehrere Personen im Haushalt, fragt SoLo vorher, wem das Papier gehört. Steht ein anderer Name oder eine andere Postleitzahl darauf, kommt zuerst diese Frage, und alle Werte gelten als unsicher.
//  - Foto und Text bleiben nur zum Vergleichen im Arbeitsspeicher, solange diese Seite offen ist; abbrechen(), Übernehmen und ein neues Papier verwerfen sie. Gespeichert werden sie nie.
//  - Die Unterlagenliste (Antragsmappe) hakt SoLo nur ab, wenn die Person es hier ankreuzt.
// o: { art, person (Nummer), personen, tag, quelle: { foto(art) → Promise | null, datei(file, merk) → Promise | null, nurPdf }, ziele(art, person) → [{ id, lies(), setz(wert), gleich(a, b) }], gilt() → noch dieselbe Öffnung und
//      derselbe Vorgang, liest(an) (Kamera oder Datei wird gelesen), wartet(an) (gelesene Werte sind noch nicht übernommen), unterlage(sache) oder null, plz (Wohnort), fertig(tun | null, Zahl) } – tun() schreibt die bestätigten Werte
var BelegeSeite = (function () {
  'use strict';
  /* global Belege, BriefLesen, Rahmen */
  var B = function () { return typeof Belege !== 'undefined' ? Belege : typeof require === 'function' ? require('./belege.js') : null; }, nr = 0, bild = '', papier = null; // papier: das Feld mit Foto oder Text zum Vergleichen, bild: seine Adresse im Speicher
  var R = function () { return typeof Rahmen !== 'undefined' ? Rahmen : require('./seitenrahmen.js'); }; // gemeinsamer Seitenrahmen (docs/SEITEN-AUFBAU.md)
  var ART = {
    ausweis: { h: 'Ausweis', t: 'Fotografiere die Rückseite des Personalausweises. Unten stehen drei Zeilen mit <<<. Beim Reisepass ist es die Seite mit dem Foto.', sache: 'ausweis', liegt: 'Der Ausweis liegt für den Antrag bereit' },
    lohn: { h: 'Lohnabrechnung', t: 'Nimm die neueste Abrechnung. Am besten aus einem Monat ohne Weihnachtsgeld oder andere einmalige Zahlungen.', sache: 'lohn', liegt: 'Alle Lohnabrechnungen, die das Amt haben will, liegen bereit', liegtT: 'Meist braucht das Amt mehrere Monate, nicht nur eine Abrechnung.' },
    miete: { h: 'Mietvertrag', t: 'Fotografiere die Seite mit den Beträgen. Eine Mietbescheinigung geht auch. Hat sich die Miete geändert, nimm das neueste Schreiben.', sache: 'miete', liegt: 'Mietvertrag und Nachweise über Nebenkosten und Heizung liegen bereit' },
    karte: { h: 'Gesundheitskarte', t: 'Fotografiere die Seite mit deinem Namen.', sache: 'karte', liegt: 'Die Gesundheitskarte liegt bereit' }
  };
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function roh(e) { e.setAttribute('data-nur-deutsch', ''); return e; } // Werte vom Papier und aus dem Antrag: nie übersetzen (src/antrag-sprache.js)
  function und(l) { return l.reduce(function (a, b) { return a + ' und ' + b; }); }
  function txt(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function rufname(o, i) { return txt(o.personen[i].vor) || (i ? 'Person ' + (i + 1) : 'Du'); }
  function kann(q, art) { return !!q && !!ART[art] && !!(q.foto || (q.datei && art !== 'ausweis')); } // im Browser liest die Texterkennung die Zeilen mit <<< nicht zuverlässig
  // Seitenrahmen: rechts Überschrift, eine Sache und die Knöpfe; links (falls da) das Papier zum Vergleichen, am Handy darunter
  function anfang(box, titel, unter, papierBlatt) { box.className = 'aw af'; var f = R().bauen(box, { name: 'Dein Papier' }), h = el('h2', '', titel); f.rechts.parentNode.classList.add('beleg-rahmen'); if (papierBlatt) f.links.appendChild(papierBlatt); h.tabIndex = -1; f.rechts.appendChild(h); if (unter) f.rechts.appendChild(el('p', '', unter)); return f.rechts; }
  function fuss(b, l) { var f = R().fuss(b, { neben: l.map(function (x) { return { text: x[1], fn: x[2] }; }) }); l.forEach(function (x, i) { f.children[i].classList.add('beleg-' + x[0]); }); }
  function oben(box) { try { box.querySelector('h2').focus({ preventScroll: true }); window.scrollTo(0, 0); } catch (e) { /* alte WebView */ } }

  // Betrag und Fläche mit Einheit zeigen; gespeichert wird nur die Zahl
  function gleicheFirma(a, b) { var f = function (x) { return (' ' + B().glatt(x) + ' ').replace(/ (gmbh|co|kg|ag|ug|ohg|gbr|ek|e k|se|inh|haftungsbeschraenkt)(?= )/g, '').trim(); }, x = f(a), y = f(b); return x === y || (x.length > 3 && y.length > 3 && ((' ' + x + ' ').indexOf(' ' + y + ' ') >= 0 || (' ' + y + ' ').indexOf(' ' + x + ' ') >= 0)); }
  function schoen(id, v) { return /^(grundmiete|nebenkosten|heizkosten|gesamtmiete|brutto|netto)$/.test(id) && cent(v) !== null ? v + ' €' : id === 'flaeche' && /^[\d,]+$/.test(v) ? v + ' m²' : v; }

  function zeigen(box, o) { if (o.art !== 'miete' && o.personen.length > 1) wer(box, o); else aufnehmen(box, Object.assign({}, o, { person: o.art === 'miete' ? 0 : o.person || 0 })); }
  function wer(box, o) {
    var b = anfang(box, 'Wem gehört das Papier?', ART[o.art].h), r = el('div', 'aw-reihe'); r.setAttribute('role', 'group'); r.setAttribute('aria-label', 'Wem gehört das Papier?');
    o.personen.forEach(function (p, i) { var k = knopf('aw-chip', rufname(o, i), function () { aufnehmen(box, Object.assign({}, o, { person: i })); }); k.setAttribute('data-beleg-wer', i); r.appendChild(k); }); b.appendChild(r); selbst(b, o); oben(box);
  }
  function selbst(b, o) { fuss(b, [['zurueck', 'Lieber selbst eintippen', function () { abbrechen(); o.fertig(null, 0); }]]); }
  function wartet(o, an) { if (o.wartet) o.wartet(an); }
  function aufnehmen(box, o, meldung) {
    verwerfen(); wartet(o, false); var a = ART[o.art], b = anfang(box, a.h, a.t), k = el('div', 'aw-karte'), m = el('p', 'aw-meldung'), q = o.quelle, meine = ++nr; m.setAttribute('role', 'status'); m.textContent = meldung || '';
    if (o.art !== 'miete' && o.personen.length > 1) k.appendChild(el('p', 'aw-fett', o.person ? 'Für ' + rufname(o, o.person) : 'Für dich'));
    var lies = function (holen, datei) {
      if (!o.gilt()) return; var merk = { unsicher: [] }, n = ++nr, da = function () { return n === nr && o.gilt(); }; merk.aktuell = da; m.textContent = 'Einen Moment, SoLo liest das Papier …'; [].forEach.call(k.querySelectorAll('button'), function (x) { x.disabled = true; }); o.liest(true);
      Promise.resolve().then(function () { return holen(merk); }).then(function (text) {
        if (!da()) return; o.liest(false); if (!txt(text)) { aufnehmen(box, o); return; } var teile = zwei(String(text)), erg = B().lesen(o.art, teile[0], { tag: o.tag, unsicher: merk.unsicher, text2: teile[1], erwachsen: o.personen[o.person].rolle !== 'kind' });
        if (erg.leer) { aufnehmen(box, o, (erg.hinweise.concat(gruende(erg)).join(' ') || 'SoLo hat darauf nichts Passendes gefunden.') + ' Du kannst es noch einmal versuchen oder die Angaben selbst eintippen.'); return; }
        pruefen(box, o, erg, B().wem(erg, teile[0], o.personen, o.person), o.art === 'ausweis' ? null : blatt(teile[0], datei)); // Ausweis: Zeilen mit <<< helfen beim Vergleichen nicht
      }).then(null, function (e) { if (!da()) return; o.liest(false); aufnehmen(box, o, /cancel|abbr/i.test(String(e && (e.message || e))) ? '' : 'Das hat nicht geklappt. Versuch es noch einmal oder tippe die Angaben ein.'); });
    };
    if (q.foto) k.appendChild(knopf('aw-weiter beleg-foto', 'Fotografieren', function () { if (meine === nr) lies(function () { return q.foto(o.art); }); }));
    if (q.datei && o.art !== 'ausweis') {
      var i = el('input', 'vh'); i.type = 'file'; i.id = 'belegDatei'; i.accept = q.nurPdf ? 'application/pdf,.pdf' : 'image/*,application/pdf,.pdf'; i.tabIndex = -1; i.setAttribute('aria-hidden', 'true'); k.appendChild(i);
      k.appendChild(knopf(q.foto ? 'aw-chip beleg-datei' : 'aw-weiter beleg-datei', q.nurPdf ? 'PDF auswählen' : 'Foto oder PDF auswählen', function () { if (meine === nr) { i.value = ''; i.click(); } }));
      i.addEventListener('change', function () { var f = i.files && i.files[0]; if (!f || meine !== nr) return; if (f.size > 20 * 1024 * 1024) { m.textContent = 'Die Datei ist zu groß.'; return; } lies(function (merk) { return q.datei(f, merk); }, f); });
    }
    k.appendChild(el('p', 'aw-klein', 'Gelesen wird auf deinem Gerät. SoLo speichert das Foto nicht. Danach zeigt es dir jeden Wert einzeln, bevor er im Antrag steht.')); b.appendChild(k); b.appendChild(m); selbst(b, o); oben(box);
  }
  function gruende(erg) { return erg.werte.map(function (w) { return w.grund ? w.name + ': ' + w.grund : ''; }).filter(Boolean); }
  // Zwei Durchläufe der Texterkennung im Browser: erweiterungen/brief-lesen.js setzt Marken davor, dazwischen und dahinter
  function zwei(t) { var m = /\u2064\u2061\s*([\s\S]*?)\s*\u2064\u2062\s*([\s\S]*?)\s*\u2064\u2063/.exec(t); return m ? [m[1], m[2]] : [typeof BriefLesen !== 'undefined' && BriefLesen.einDurchlauf ? BriefLesen.einDurchlauf(t) : t, '']; }

  // Das Papier zum Vergleichen: ein Foto als Bild, sonst der gelesene Text. Am PC offen links, am Handy zum Aufklappen
  function verwerfen() { if (papier) papier.textContent = ''; papier = null; if (bild) { try { URL.revokeObjectURL(bild); } catch (e) { /* alte WebView */ } bild = ''; } }
  function blatt(text, datei) {
    verwerfen(); var d = el('details', 'beleg-papier'), breit = false; try { breit = window.matchMedia('(min-width: 1024px)').matches; } catch (e) { /* alte WebView */ } d.open = breit; d.appendChild(el('summary', '', 'Dein Papier'));
    if (datei && /^image\//.test(datei.type) && window.URL && URL.createObjectURL) { bild = URL.createObjectURL(datei); var i = el('img'); i.alt = 'Foto von deinem Papier'; i.src = bild; d.appendChild(i); }
    else { var t = el('div', 'beleg-text'); t.setAttribute('data-nur-deutsch', ''); d.appendChild(el('p', 'aw-klein', 'Das hat SoLo gelesen:')); String(text).split(/\n/).map(txt).filter(Boolean).forEach(function (z) { t.appendChild(el('p', '', z)); }); d.appendChild(t); }
    papier = d; return d;
  }
  function markieren(d, wert) { if (!d) return; var erste = null; [].forEach.call(d.querySelectorAll('.beleg-text p'), function (z) { var da = !!wert && z.textContent.toLowerCase().indexOf(wert.toLowerCase()) >= 0; z.classList.toggle('beleg-da', da); if (da && !erste) erste = z; }); if (erste && d.open) { var t = erste.parentNode; t.scrollTop = Math.max(0, erste.offsetTop - t.offsetTop - 60); } }

  // Ein Wert nach dem anderen, zum Schluss die Übersicht. liste: [{ x: Wert vom Papier, z: Ziel, alt, an: true | false | null (noch nicht gefragt) }]
  function pruefen(box, o, erg, wem, pap) {
    var andere = wem.andere != null, ort = o.art === 'miete' && !!o.plz && erg.plz.length > 0 && erg.plz.indexOf(o.plz) < 0, sperre = andere || !!wem.fremd || ort, vage = sperre || !!wem.ohneName, ziele = o.ziele(o.art, o.person), liste = [], fertigDa = [], leer = [], info = [], liegt = false, rechts = null, einbetrag = null, teile = [], einzeln = null, firma = txt((erg.werte.filter(function (y) { return y.id === 'ag'; })[0] || {}).wert), firmaDa = txt(o.personen[o.person].ag), wen = o.person ? rufname(o, o.person) : '';
    var hinweise = (wem.offen && !sperre && o.art !== 'miete' && o.personen.length < 2 && wem.ohneName ? ['SoLo findet deinen Namen nicht auf dem Papier. Prüfe, ob es wirklich deins ist.'] : wem.offen && !sperre && o.art !== 'miete' && o.personen.length > 1 ? ['SoLo kann nicht sicher erkennen, zu wem das Papier gehört. Achte auf den Namen.'] : []).concat(erg.hinweise);
    erg.werte.forEach(function (x) {
      var z = ziele.filter(function (y) { return y.id === x.id; })[0]; if (!z) { if (x.wert) info.push(x); return; } var alt = txt(z.lies());
      if (z.einer) { einbetrag = einbetrag || z; teile.push(x.id); }
      if (z.zweite && x.wert && alt && firma && firmaDa && !gleicheFirma(firma, firmaDa)) { liste.push({ x: x, z: z, alt: alt, an: null, firma: true }); return; }
      if (!x.wert) leer.push({ x: x, z: z, alt: alt }); else if (alt && (z.gleich ? z.gleich(alt, x.wert) : B().glatt(alt) === B().glatt(x.wert))) fertigDa.push({ x: x, z: z, alt: x.id === 'brutto' ? x.wert : alt }); else liste.push({ x: x, z: z, alt: alt, an: null });
    });
    if (einbetrag && !liste.concat(fertigDa).some(teil)) einzeln = false; // keiner der drei Beträge lesbar: Der eine Betrag bleibt ohne Frage
    function teil(e) { return teile.indexOf(e.x.id) >= 0; }
    function weg(e) { return !!einbetrag && einzeln === false && teil(e); } // „ein Betrag für alles“ bleibt: Die einzelnen Beträge zählen nicht
    function seite(titel, unter, id) { wartet(o, true); // gleicher Rahmen für jede Seite: links das Papier, rechts eine Sache
      nr++; rechts = anfang(box, titel, unter, pap); var k = el('div', 'aw-karte beleg-schritt'); if (id) k.setAttribute('data-beleg', id); rechts.appendChild(k); return k;
    }
    function tippe(cls, text, fn) { return knopf(cls, text, nur(fn)); }
    function nur(fn) { var meine = nr; return function () { if (meine === nr && o.gilt()) fn(); }; }
    function unten(zurueck) { fuss(rechts, (zurueck ? [['vorher', 'Zurück', nur(zurueck)]] : []).concat([['zurueck', 'Nichts übernehmen', nur(function () { abbrechen(); o.fertig(null, 0); })]])); oben(box); }
    function passt() {
      var k = seite('Passt das Papier?', ART[o.art].h), nochmal = tippe(andere ? 'aw-chip beleg-nochmal' : 'aw-weiter beleg-nochmal', 'Anderes Papier nehmen', function () { aufnehmen(box, o); }); k.classList.add('beleg-hinweis');
      k.appendChild(el('p', 'aw-fett', andere ? 'Auf dem Papier steht ' + rufname(o, wem.andere) + ', nicht ' + (wen || txt(o.personen[0].vor) || 'du') + '.' : wem.fremd ? 'Dieses Papier gehört wahrscheinlich nicht zu ' + (wen || 'dir') + '. Prüfe Name und Geburtsdatum.' : 'Auf dem Papier steht eine andere Postleitzahl als deine. Ist das der Vertrag für deine jetzige Wohnung?'));
      if (andere) k.appendChild(tippe('aw-weiter beleg-andere', 'Für ' + rufname(o, wem.andere) + ' übernehmen', function () { pruefen(box, Object.assign({}, o, { person: wem.andere }), erg, { passt: true }, pap); })); k.appendChild(nochmal);
      k.appendChild(tippe('aw-chip beleg-trotzdem', 'Trotzdem prüfen', function () { los(); })); markieren(pap, ''); unten(null);
    }
    function los() { if (einbetrag && liste.concat(fertigDa).some(teil)) vorab(false); else weiter(0); }
    function weiter(i) { while (i < liste.length && weg(liste[i])) i++; if (i < liste.length) wert(i); else uebersicht(); }
    function davor(i) { for (i--; i >= 0; i--) if (!weg(liste[i])) return i; return -1; }
    // Zwei oder drei gleich starke Knöpfe, darunter klein, was dann im Antrag steht
    function gleichstark(k, name, l) { var w = el('div', 'beleg-knoepfe'); w.setAttribute('role', 'group'); w.setAttribute('aria-label', name); l.forEach(function (y) { var b = tippe('aw-chip beleg-' + y[0], '', y[3]); b.appendChild(el('b', '', y[1])); [].concat(y[2] || []).forEach(function (t) { b.appendChild(el('small', '', t)); }); w.appendChild(b); }); k.appendChild(w); }
    // Einmal vorab statt bei jedem Wert: Gilt weiter der eine Betrag oder gelten die einzelnen?
    function vorab(spaeter) {
      var k = seite('Ein Betrag oder einzeln?', ART[o.art].h, 'pauschal'), sag = function (an) { return function () { var neu = an && einzeln === false; einzeln = an; if (spaeter && !(neu && liste.some(function (e) { return teil(e) && e.an === null; }))) uebersicht(); else weiter(0); }; };
      if (!spaeter) hinweise.forEach(function (t) { k.appendChild(el('p', 'beleg-tipp', t)); });
      k.classList.add('unsicher'); k.appendChild(el('p', 'aw-fett', 'Im Antrag steht ein Betrag für die ganze Miete' + (einbetrag.pauschal ? ': ' + schoen('grundmiete', einbetrag.pauschal) : '') + '. Auf dem Papier stehen die Beträge einzeln. Was soll gelten?'));
      gleichstark(k, 'Ein Betrag oder einzeln?', [['einzeln', 'Die einzelnen Beträge', erg.werte.filter(function (x) { return teile.indexOf(x.id) >= 0 && x.wert; }).map(function (x) { return x.name + ': ' + schoen(x.id, x.wert); }), sag(true)], ['einer', 'Ein Betrag für alles', 'So steht es jetzt im Antrag', sag(false)]]);
      markieren(pap, ''); unten(spaeter ? uebersicht : sperre ? passt : null);
    }
    // Der Lohn oder Arbeitgeber auf dem Papier ist ein anderer als im Antrag: neu, zweite Arbeit oder so lassen
    function zweite(e, k, weiterMit, zurueck) {
      var x = e.x, lohn = x.id === 'brutto', da = e.z.zeilen(), alle = und(da), nimm = function (an, wie) { return function () { e.an = an; e.wie = wie; weiterMit(); }; };
      k.appendChild(el('p', 'aw-fett', 'Auf dem Papier: ' + schoen(x.id, x.wert))); k.appendChild(el('p', 'aw-fett', 'Im Antrag: ' + alle));
      if (lohn && firma) k.appendChild(el('p', '', firmaDa ? 'Arbeitgeber auf dem Papier: ' + firma + '. Arbeitgeber im Antrag: ' + firmaDa + '.' : 'Arbeitgeber auf dem Papier: ' + firma + '.'));
      if (firma && firmaDa && !gleicheFirma(firma, firmaDa)) k.appendChild(el('p', 'beleg-tipp', 'Der Arbeitgeber ist ein anderer. Vielleicht ist das eine zweite Arbeit.'));
      return [['statt', lohn ? 'Neuer Lohn statt des alten' : 'Neue Arbeit statt der alten', da.length > 1 ? 'Danach wählst du, welcher Lohn wegfällt.' : 'Dann steht im Antrag nur: ' + schoen(x.id, x.wert), da.length > 1 ? function () { welcher(e, weiterMit, zurueck); } : nimm(true, 0)]]
        .concat(e.z.voll && e.z.voll() ? [] : [['dazu', 'Zweite Arbeit: beides', lohn ? 'Dann steht im Antrag: ' + alle + ' und ' + schoen(x.id, x.wert) : 'Der bisherige Arbeitgeber bleibt. SoLo merkt sich, dass es eine zweite Arbeit gibt.', nimm(true, 'dazu')]], [['alt', 'So lassen', 'Im Antrag bleibt: ' + alle, nimm(false)]]);
    }
    function welcher(e, weiterMit, zurueck) {
      var k = seite('Welcher Lohn ist das?', ART[o.art].h, e.x.id); k.classList.add('unsicher'); k.appendChild(el('p', 'aw-fett', 'Im Antrag stehen mehrere Löhne. Welcher soll wegfallen? Dafür kommt ' + schoen(e.x.id, e.x.wert) + '.'));
      gleichstark(k, 'Welcher Lohn ist das?', e.z.zeilen().map(function (t, i) { return ['zeile', t, '', function () { e.an = true; e.wie = i; weiterMit(); }]; })); markieren(pap, e.x.wert); unten(zurueck);
    }
    function wert(i, einzelne) {
      var e = liste[i], x = e.x, unsicher = !x.sicher || vage, offen = liste.filter(function (y) { return !weg(y); }), k = seite('Stimmt das so?', (wen ? 'Für ' + wen + ' · ' : '') + 'Angabe ' + (offen.indexOf(e) + 1) + ' von ' + offen.length, x.id), wahl = el('div', 'beleg-knoepfe'), fertig = function () { if (einzelne) uebersicht(); else weiter(i + 1); }, sag = function (an) { return function () { e.an = an; fertig(); }; };
      if (!davorDa(i) && !einzelne && !einbetrag) hinweise.forEach(function (t) { k.appendChild(el('p', 'beleg-tipp', t)); });
      k.appendChild(el('p', 'aw-klein beleg-name', x.name)); if (unsicher || e.alt) k.classList.add('unsicher');
      var grund = txt((unsicher ? 'Bitte genau prüfen. ' : '') + (x.grund || '')); wahl.setAttribute('role', 'group'); wahl.setAttribute('aria-label', x.name);
      if (e.alt && e.z.zweite) { var drei = zweite(e, k, fertig, function () { wert(i, einzelne); }); if (grund) k.appendChild(el('p', 'aw-klein beleg-grund', grund)); gleichstark(k, x.name, drei); }
      else if (e.alt) { // schon eine andere Angabe: nie ohne Frage ersetzen
        k.appendChild(el('p', 'aw-fett', 'Im Antrag steht schon etwas anderes. Was stimmt?')); [['neu', x.wert, 'steht auf dem Papier'], ['alt', e.alt, 'steht jetzt im Antrag']].forEach(function (y) { var b = tippe('aw-chip beleg-' + y[0], '', sag(y[0] === 'neu')); b.appendChild(roh(el('b', '', schoen(x.id, y[1])))); b.appendChild(el('small', '', y[2])); wahl.appendChild(b); });
      } else { k.appendChild(roh(el('p', 'beleg-gross', schoen(x.id, x.wert)))); wahl.appendChild(tippe((unsicher ? 'aw-chip' : 'aw-weiter') + ' beleg-ja', 'Ja, stimmt', sag(true))); wahl.appendChild(tippe('aw-chip beleg-nein', 'Nein, weglassen', sag(false))); }
      if (!(e.alt && e.z.zweite)) { if (grund) k.appendChild(el('p', 'aw-klein beleg-grund', grund)); k.appendChild(wahl); }
      markieren(pap, x.wert); unten(einzelne ? uebersicht : davorDa(i) ? function () { wert(davor(i)); } : erste());
    }
    function davorDa(i) { return davor(i) >= 0; }
    function erste() { return einbetrag && liste.concat(fertigDa).some(teil) ? function () { vorab(false); } : sperre ? passt : null; }
    function ergebnis(e) { // was die Übersicht zu einem Wert sagt: genau das, was gleich in der Akte steht
      var v = schoen(e.x.id, e.x.wert), da = e.z.zeilen ? e.z.zeilen() : []; if (!e.an) return e.alt ? ['Bleibt: ' + (da.length ? und(da) : schoen(e.x.id, e.alt))] : ['Weggelassen'];
      if (!e.alt || !e.z.zweite) return [v]; var rest = da.filter(function (t, i) { return i !== e.wie; });
      if (e.wie === 'dazu') return e.x.id === 'brutto' ? [und(da.concat(v)), 'Zweite Arbeit: beides'] : ['Bleibt: ' + und(da), 'Zweite Arbeit: ' + v + '. Trage den Namen im fertigen Antrag selbst ein.'];
      return [und(rest.concat(v)), 'Statt: ' + da[e.wie] + (e.z.anschrift && e.z.anschrift() ? '. Die alte Anschrift fällt weg. Trage die neue ein.' : '')];
    }
    function uebersicht() {
      var gut = liste.filter(function (e) { return e.an && !weg(e); }), um = !!einbetrag && einzeln === true && gut.concat(fertigDa).some(teil), k = seite(gut.length || um ? 'Das kommt in deinen Antrag' : 'Es kommt nichts Neues in deinen Antrag', ART[o.art].h + (wen ? ': ' + wen : '')), rest = el('details', 'aw-mehr beleg-info'); k.classList.add('beleg-ende');
      if (!liste.length && !einbetrag) hinweise.forEach(function (t) { k.appendChild(el('p', 'beleg-tipp', t)); });
      if (einbetrag) { var ze = el('div', 'beleg-zeile'), te = el('div'), satz = 'Ein Betrag für alles' + (einbetrag.pauschal ? ': ' + schoen('grundmiete', einbetrag.pauschal) : ''); ze.setAttribute('data-beleg-zeile', 'pauschal'); te.appendChild(el('p', 'aw-klein', 'Miete')); te.appendChild(el('p', 'aw-fett', um ? 'Einzelne Beträge' : 'Bleibt: ' + satz)); if (um) te.appendChild(el('p', 'aw-klein', 'Statt: ' + satz)); ze.appendChild(te); if (liste.concat(fertigDa).some(teil)) { var be = tippe('aw-link beleg-aendern', 'ändern', function () { vorab(true); }); be.setAttribute('aria-label', 'ändern: Miete'); ze.appendChild(be); } k.appendChild(ze); }
      liste.forEach(function (e, i) { if (weg(e)) return; var z = el('div', 'beleg-zeile'), t = el('div'), b = tippe('aw-link beleg-aendern', 'ändern', function () { wert(i, true); }); z.setAttribute('data-beleg-zeile', e.x.id); b.setAttribute('aria-label', 'ändern: ' + e.x.name); t.appendChild(el('p', 'aw-klein', e.x.name)); ergebnis(e).forEach(function (s, j) { t.appendChild(el('p', j ? 'aw-klein' : 'aw-fett', s)); }); z.appendChild(t); z.appendChild(b); k.appendChild(z); });
      leer.forEach(function (e) { if (einbetrag && !um && teil(e)) return; var z = el('div', 'beleg-zeile'), t = el('div'); z.setAttribute('data-beleg-zeile', e.x.id); t.appendChild(el('p', 'aw-klein', e.x.name)); t.appendChild(el('p', 'aw-fett', e.alt ? 'Bleibt: ' + (e.z.zeilen ? und(e.z.zeilen()) : schoen(e.x.id, e.alt)) : 'Bleibt leer.')); t.appendChild(el('p', '', e.x.grund)); z.appendChild(t); k.appendChild(z); });
      var schon = fertigDa.filter(function (e) { return !(einbetrag && !um && teil(e)); });
      if (schon.length) { var sz = el('div', 'beleg-schon'); sz.appendChild(el('p', 'aw-klein', '✓ Steht schon so im Antrag:')); schon.forEach(function (e) { sz.appendChild(el('p', 'aw-klein', e.x.name + ': ' + schoen(e.x.id, e.alt))); }); k.appendChild(sz); }
      if (o.unterlage) { var a = ART[o.art], l = el('label', 'beleg-wahl beleg-liegt'), c = el('input'), s = el('span'); c.type = 'checkbox'; c.checked = liegt; c.addEventListener('change', function () { liegt = c.checked; }); l.appendChild(c); s.appendChild(el('b', '', a.liegt)); s.appendChild(el('span', 'aw-klein', (a.liegtT ? a.liegtT + ' ' : '') + 'Dann hakt SoLo es in deiner Unterlagenliste ab.')); l.appendChild(s); k.appendChild(l); }
      k.appendChild(tippe('aw-weiter beleg-ok', gut.length || um ? 'In den Antrag übernehmen' : 'Weiter', function () { nr++; verwerfen(); wartet(o, false); o.fertig(function () { if (um) einbetrag.umstellen(); gut.forEach(function (e) { e.z.setz(e.x.wert, e.wie); }); if (liegt) o.unterlage(ART[o.art].sache); }, gut.length || (um ? 1 : 0)); }));
      k.appendChild(tippe('aw-chip beleg-nochmal', o.quelle.foto ? 'Noch einmal fotografieren' : 'Anderes Foto wählen', function () { aufnehmen(box, o); }));
      if (info.length) { rest.appendChild(el('summary', '', 'Auch auf dem Papier (' + info.length + ')')); rest.appendChild(el('p', 'aw-klein', 'Das braucht dieser Antrag gerade nicht. SoLo speichert es nicht.')); info.forEach(function (x) { rest.appendChild(el('p', '', x.name + ': ' + schoen(x.id, x.wert))); }); k.appendChild(rest); }
      var letzte = davor(liste.length); markieren(pap, ''); unten(letzte >= 0 ? function () { wert(letzte); } : erste());
    }
    if (sperre) passt(); else los();
  }
  // Blatt zu, Zurück, Vorgang gewechselt: Ein Lesen, das noch läuft, gilt nicht mehr
  function abbrechen() { nr++; verwerfen(); }

  // Ziele in der Haushaltsakte, die für jeden Antrag gelten. h: { akte, privat() → Nummern oder null, setzPrivat(person, feld, wert) }
  function ziele(h, art, i) {
    var a = h.akte, p = a.personen[i], f = function (o, id) { return { id: id, lies: function () { return o[id]; }, setz: function (v) { o[id] = v; } }; }, zahl = function (x, y) { return cent(x) !== null && cent(x) === cent(y); };
    if (art === 'ausweis') return ['vor', 'nach', 'geb', 'staat'].map(function (x) { return f(p, x); });
    if (art === 'karte') return [f(p, 'kasse')];
    if (art === 'miete') return a.wohnen && a.wohnen !== 'miete' ? [] : ['grundmiete', 'nebenkosten', 'heizkosten'].map(function (x) {
      var z = f(a, x); z.gleich = zahl; z.umstellen = function () { if (a.pauschal === 'ja') ['grundmiete', 'nebenkosten', 'heizkosten'].forEach(function (y) { a[y] = ''; }); a.wohnen = 'miete'; delete a.wohnenVon; a.pauschal = 'nein'; }; z.setz = function (v) { z.umstellen(); a[x] = v; };
      if (a.pauschal === 'ja') { z.pauschal = txt(a.pauschalmiete); z.einer = true; z.lies = function () { return a.pauschal === 'ja' ? '' : a[x]; }; } // verborgene alte Einzelbeträge gelten nicht: nie als „steht jetzt im Antrag“ zeigen, beim Umstellen leeren
      return z; }); // „ein Betrag für alles“ steht schon da: einmal vorab fragen statt still umstellen
    var nummer = function (x) { return { id: x, gleich: function (y, z) { return y.replace(/\s/g, '').toUpperCase() === z; }, lies: function () { return (((h.privat() || {}).personen || {})[p.id] || {})[x]; }, setz: function (v) { h.setzPrivat(p, x, v); } }; };
    var ag = f(p, 'ag'), ORT = ['agStr', 'agNr', 'agPlz', 'agOrt']; ag.zweite = true; ag.gleich = gleicheFirma; ag.zeilen = function () { return txt(p.ag) ? [txt(p.ag)] : []; }; ag.anschrift = function () { return ORT.some(function (x) { return txt(p[x]); }); };
    // Zweite Arbeit: Der Vordruck hat nur Platz für einen Arbeitgeber; „Hat noch eine zweite Stelle“ setzt den Rest auf die Liste „Fehlt noch“
    ag.setz = function (v, wie) { p.arbeit = 'ja'; if (wie === 'dazu') { p.jn = p.jn || {}; p.jn.zweiteStelle = 'ja'; return; } if (txt(p.ag)) ORT.forEach(function (x) { p[x] = ''; }); p.ag = v; }; return [ag, nummer('rv'), nummer('steuer')]; // anderer Arbeitgeber: Die alte Anschrift gilt nicht mehr
  }
  // Lohn in der Liste der Einnahmen (Wohngeld, Wohnberechtigungsschein): genau die Zeile „Lohn“, andere Einnahmen bleiben
  function zielBrutto(p) {
    var alle = function () { return Array.isArray(p.brutto) ? p.brutto : []; }, lohn = function () { return alle().filter(function (x) { return x && x.art === 'Lohn' && txt(x.betrag); }); }, mit = function (t, x) { return x.turnus === 'woche' ? t + ' in der Woche' : x.turnus === 'tag' ? t + ' am Tag' : x.turnus === 'jahr' ? t + ' im Jahr' : x.turnus === 'einmal' ? t + ' einmalig' : t; };
    return { id: 'brutto', zweite: true, voll: function () { return alle().length >= 8; }, gleich: function (x, y) { return lohn().some(function (z) { return mit('', z) === '' && cent(z.betrag) !== null && cent(z.betrag) === cent(y); }); },
      zeilen: function () { return lohn().map(function (x) { return mit(schoen('brutto', txt(x.betrag)), x); }); }, lies: function () { return lohn().map(function (x) { return mit(txt(x.betrag), x); }).join(' und '); },
      // wie: Nummer der Lohnzeile, die wegfällt, oder 'dazu' (zweite Arbeit). Andere Lohnzeilen und Einnahmen bleiben immer
      setz: function (v, wie) { var weg = wie === 'dazu' ? null : lohn()[wie || 0], neu = { art: 'Lohn', betrag: v, turnus: 'monat' }, l = alle().filter(function (x) { return x && !(x.art === 'Lohn' && !txt(x.betrag)); }), i = weg ? l.indexOf(weg) : -1; if (i >= 0) l[i] = neu; else l.splice(lohn().length ? l.indexOf(lohn()[lohn().length - 1]) + 1 : 0, 0, neu); p.brutto = l; p.bruttoKeine = false; } };
  }
  function cent(v) { var m = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/.exec(txt(v).replace(/\s?€$/, '')); return m ? +m[1].replace(/\./g, '') * 100 + +((m[2] || '') + '00').slice(0, 2) : null; }
  function knopfText(art) { return 'Vom Papier übernehmen: ' + ART[art].h; }
  return { zeigen: zeigen, kann: kann, abbrechen: abbrechen, ziele: ziele, zielBrutto: zielBrutto, cent: cent, knopfText: knopfText, ART: ART };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = BelegeSeite;
