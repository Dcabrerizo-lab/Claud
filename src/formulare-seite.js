// „Formulare jetzt ansehen“ (Auftrag David 28.12.2026): Übersicht → „Fehlendes ergänzen“ (Fragen für alle Anträge zusammen) → speichern. „So speichern“ geht sofort, mit dem, was feststeht.
// Rechnet nichts selbst: Was eingetragen wird, sagt src/formulare-paket.js; gefragt wird mit dem vorhandenen Fragen-Bildschirm (src/antragsfragen.js, eingebettet). Einbau und Vordrucke: src/antragsweg-app.js.
// h (src/antragsweg-app.js): { ids: [Leistung], moeglich: [Leistung], name(id), tabelle(id), umgebung(T) → e, vordruckName(id, n), fragen(ids) (öffnet den Fragen-Bildschirm neu), holen(liste, melde, weiter), fuellen(id, x, liste) → Promise<Bytes>, werk() → Promise<{ P, L, schrift }>,
//   netz: 'holt' | 'dabei' | 'selbst', ausgeben(bytes, name), drucken(element, titel), antrag(id) (den Antrag selbst öffnen), vorab(id) → { wann, zeigen() } | null, gilt(), abgleich(weiter), kiste (eigene Wahl des Vorgangs: { an, ab, stelle }), merken() (kiste speichern), vorn (Kürzel, die das Ergebnis oben nennt), konto(tabellen), erzeugt(T, formulare, e) }
var FormulareSeite = (function () {
  'use strict';
  /* global Antragsfragen, FormularAnsicht, FormularStellen, FormularePaket, AntragFertig, PdfAusfuellen, FragenVerzeichnis */
  var FS = ['aw', 'fs'].join(' ');
  var box = null, h = null, seite = '', lauf = 0, stand = {}, wahl = null, spaeter = {}, ergebnis = null, uhr = null, zusatz = {};
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function txt(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function oben() { try { window.scrollTo(0, 0); } catch (e) { /* ohne Fenster */ } }

  // ---------- Welche Anträge? Entweder-oder: nie beide Wege zugleich ohne Hinweis ----------
  // Rechtsprüfung 28.12.2026: Wohngeld in der Regel nicht neben Grundsicherungsgeld, Grundsicherung oder Hilfe zum Lebensunterhalt (§ 7 WoGG kennt Ausnahmen); Kinderzuschlag nicht neben Grundsicherungsgeld (§ 6a BKGG).
  // Kinderzuschlag neben Grundsicherung oder Hilfe zum Lebensunterhalt ist unsicher: vorgewählt bleiben beide, mit Hinweis (UNSICHER). Gesperrt ist nie etwas, nur nicht vorgewählt
  var STATT = { ggeld: ['wohngeld', 'kiz'], gsa: ['wohngeld'], hlu: ['wohngeld'] }, UNSICHER = { gsa: ['kiz'], hlu: ['kiz'] };
  var LEBEN = /^(ggeld|gsa|hlu)$/; // Geld zum Leben: steht es unter „Auch möglich“, ist die Liste offen, damit es niemand übersieht. Keine Zusage
  function beide(L, x, y) { return (L[x] || []).indexOf(y) >= 0 || (L[y] || []).indexOf(x) >= 0; }
  function schliesstAus(x, y) { return beide(STATT, x, y); }
  // Was das Ergebnis oben nennt (h.vorn), zählt zuerst: Steht dort „Wohngeld und Kinderzuschlag“, sind beide angekreuzt, nie zusammen mit Grundsicherungsgeld
  function vorschlag() { var v = h.vorn || [], an = h.kiste.an || {}, l = vorwahl(h.ids.filter(function (x) { return v.indexOf(x) >= 0; }).concat(h.ids.filter(function (x) { return v.indexOf(x) < 0; }))); return h.ids.filter(function (x) { return l.indexOf(x) >= 0 && !Object.keys(an).some(function (y) { return !(h.kiste.ab || {})[y] && schliesstAus(x, y); }); }); }
  // Eigene Wahl je Vorgang (h.kiste, gespeichert): an und ab gelten vor dem Vorschlag, auch nach Neuladen, „Später“ und Fallwechsel (Test [laien-formulare])
  function wahlLesen() { var an = h.kiste.an || {}, ab = h.kiste.ab || {}, l = vorschlag(); return h.ids.concat(h.moeglich).filter(function (x) { return an[x] || (l.indexOf(x) >= 0 && !ab[x]); }); }
  function vorwahl(ids) { var l = []; ids.forEach(function (id) { if (!l.some(function (y) { return schliesstAus(id, y); })) l.push(id); }); return l; }
  function gewaehlt() { return h.ids.concat(h.moeglich).filter(function (id) { return wahl.indexOf(id) >= 0; }); }

  // ---------- Stand je Antrag ----------
  // Offene Fragen wie im Fragen-Bildschirm: jede Sache einmal, auch wenn mehrere Anträge sie brauchen
  function offene() { return Antragsfragen.offen().filter(function (e) { return !e.x.weiter && e.x.grund !== 'pruefen'; }); }
  function fuer(l, T) { return l.filter(function (e) { return e.fuer.some(function (t) { return t.antrag === T.antrag; }); }); }
  // Anträge, die im Moment nicht passen, zählen nicht mit: Ihre Fragen stehen in keiner Zeile der Übersicht
  function zaehlt(e) { return !e.fuer || e.fuer.some(function (t) { return gewaehlt().some(function (id) { var o = (stand.antrag || {})[id]; return o && !o.ende && o.T.antrag === t.antrag; }); }); }
  function haushaltFehlt(l) { return Antragsfragen.haushaltOffen() && !l.some(function (e) { return e.x.seite === 'person' || e.x.seite === 'haushalt'; }); } // „Wer lebt bei dir?“ zählt mit, solange es niemand bestätigt hat
  function rechnen() {
    clearTimeout(uhr); var n = ++lauf; stand = {}; var l = offene(), extra = haushaltFehlt(l) ? 1 : 0; stand.gesamt = l.length + extra; stand.antrag = {}; var arbeit = [];
    gewaehlt().forEach(function (id) {
      var T = h.tabelle(id), s = Antragsfragen.antragStand(T), o = { id: id, T: T, fragen: fuer(l, T), extra: extra, offen: fuer(l, T).length + extra, ende: s.ende, sperre: fuer(l, T).some(function (e) { return /^(widerspruch|sperre|haushaltNeu|personenwechsel)$/.test(e.x.grund || ''); }), r: null, fertig: null }; stand.antrag[id] = o; if (o.ende) return;
      arbeit.push(o);
    });
    stand.gesamt = l.filter(zaehlt).length + (extra && gewaehlt().some(function (id) { return !stand.antrag[id].ende; }) ? 1 : 0);
    // Ein Antrag nach dem anderen, damit das Handy dazwischen reagiert
    var weiter = function () {
      if (n !== lauf || !h || !h.gilt()) return; var o = arbeit[0]; if (!o) { stand.fertig = true; if (seite === 'uebersicht') zeilenNeu(); if (stand.dann) { var f = stand.dann; stand.dann = null; f(); } return; }
      try { o.fertig = FormularePaket.rechnen({ T: o.T, e: h.umgebung(o.T), tabellen: h.hilfstabellen, blatt: true, unbestaetigt: !!o.extra || Antragsfragen.angefangene(o.T).length > 0 }); } catch (e) { o.fertig = { gesperrt: true, formulare: [], offen: [] }; }
      if (o.fertig) { try { o.ohne = o.fertig.gesperrt ? null : Antragsfragen.ohneFormular(o.T, o.fertig); } catch (e) { o.ohne = null; } try { o.da = o.fertig.gesperrt ? [] : Antragsfragen.uebersicht(o.T).reduce(function (l, g) { return g.titel === 'Wer zu dir gehört' ? l : l.concat(g.zeilen); }, []); } catch (e) { o.da = []; } arbeit.shift(); if (seite === 'uebersicht') zeilenNeu(); } uhr = setTimeout(weiter, 0);
    }; uhr = setTimeout(weiter, 0);
  }
  function wennFertig(fn) { if (stand.fertig) fn(); else stand.dann = fn; }

  // ---------- Übersicht ----------
  // Die Übersicht rechnet noch, wenn „Zurück“ die alte Stelle einsetzt: Solange bleibt sie so hoch wie vorher, sonst landet man auf langsamen Geräten oben (Fund 30.12.2026, Lauf 52760468214)
  // Ansehen, Speichern und Übersicht sind für den Verlauf dieselbe Seite; ihre Stelle merkt sich deshalb diese Seite selbst
  var hoehe = 0, rolle = null;
  function kopfzeile(t, unter) { if (box.querySelector('[data-fs="knoepfe"]')) rolle = window.pageYOffset; box.style.minHeight = ''; box.textContent = ''; box.removeAttribute('data-fa'); box.removeAttribute('data-fa-da'); box.className = FS; var u = el('h2', '', t); u.tabIndex = -1; box.appendChild(u); if (unter) box.appendChild(el('p', 'aw-klein', unter)); return u; }
  function uebersicht(fokus) {
    von = null; if (h.felder) FormularAnsicht.schliessen(); seite = 'uebersicht'; var u = kopfzeile('Deine Formulare'); if (hoehe) box.style.minHeight = hoehe + 'px'; if (!wahl.length && !h.ids.length && !h.moeglich.length) { box.appendChild(el('p', '', 'Noch kein Antrag passt zu deinen Angaben.')); return; }
    if (h.netz === 'holt') { var qu = el('p', 'aw-klein fs-quelle'); qu.hidden = true; box.appendChild(qu); } var liste = el('div', 'fs-liste'); box.appendChild(liste); h.ids.forEach(function (id) { liste.appendChild(zeile(id)); });
    if (h.moeglich.length) { var d = el('details', 'aw-mehr'); d.open = h.moeglich.some(function (id) { return wahl.indexOf(id) >= 0 || LEBEN.test(id); }); d.appendChild(el('summary', '', 'Auch möglich (' + h.moeglich.length + ')')); h.moeglich.forEach(function (id) { d.appendChild(zeile(id)); }); box.appendChild(d); }
    var su = el('p', 'aw-klein'); su.setAttribute('data-fs', 'summe'); su.hidden = true; box.appendChild(su); var m = el('p', 'aw-meldung'); m.setAttribute('role', 'status'); box.appendChild(m); var k = el('div', 'aw-unten'); k.setAttribute('data-fs', 'knoepfe'); box.appendChild(k);
    if (h.ids.length || h.moeglich.length) box.appendChild(el('p', 'aw-klein', NURSTAMM));
    if (NETZ[h.netz]) box.appendChild(el('p', 'aw-klein fs-netz', NETZ[h.netz])); rechnen(); zeilenNeu(); if (fokus !== false) { u.focus({ preventScroll: true }); oben(); }
  }
  var NURSTAMM = 'Solange etwas fehlt, trägt SoLo höchstens deinen Namen, dein Geburtsdatum, deine Anschrift und deine Telefonnummer ein. Ist alles beantwortet, füllt SoLo den ganzen Antrag aus.';
  // App: vor dem ersten Abruf sagen, von welchen Seiten SoLo die leeren Formulare holt (nur die der angekreuzten Anträge)
  function quelleZeigen() {
    var p = box.querySelector('.fs-quelle'), l = []; if (!p || !h.quelle) return; gewaehlt().forEach(function (id) { var o = (stand.antrag || {})[id]; if (!o || o.ende || o.sperre) return; formulareVon(o).forEach(function (f) { var q = f.f ? h.quelle(id, f.f.x.vordruck) : ''; if (q && l.indexOf(q) < 0) l.push(q); }); });
    p.hidden = !l.length; p.textContent = l.length ? 'Beim Ansehen und Speichern holt SoLo leere Formulare von: ' + l.join(', ') + '. Von deinen Angaben wird dabei nichts gesendet.' : '';
  }
  var NETZ = { dabei: 'SoLo füllt die Formulare auf deinem Gerät aus. Deine Angaben werden nicht gesendet.' };
  var VOLL = ['fs-offen', 'fs-voll'].join(' ');
  var MOMENT = 'Einen Moment, SoLo füllt aus …';
  function zeile(id) {
    var w = el('div', 'fs-zeile'); w.setAttribute('data-fs-antrag', id); var l = el('label', 'fs-wahl'), c = el('input'); c.type = 'checkbox'; c.checked = wahl.indexOf(id) >= 0; c.addEventListener('change', function () { var ab = h.kiste.ab = h.kiste.ab || {}, an = h.kiste.an = h.kiste.an || {}; if (c.checked) { delete ab[id]; an[id] = true; } else { delete an[id]; ab[id] = true; } if (h.merken) h.merken(); wahl = c.checked ? wahl.concat(id) : wahl.filter(function (x) { return x !== id; }); spaeter = {}; h.fragen(gewaehlt()); rechnen(); zeilenNeu(); });
    l.appendChild(c); l.appendChild(el('b', '', h.name(id))); w.appendChild(l); var s = el('div', 'fs-stand'); w.appendChild(s); return w;
  }
  function zeilenNeu() {
    if (!box || seite !== 'uebersicht') return; [].slice.call(box.querySelectorAll('[data-fs-antrag]')).forEach(function (w) { var id = w.getAttribute('data-fs-antrag'), s = w.querySelector('.fs-stand'), d = s.querySelector('details'), auf = !!d && d.open; s.textContent = ''; standZeigen(s, id, auf); }); quelleZeigen(); knoepfe(); if (stand.fertig) { box.style.minHeight = ''; hoehe = box.offsetHeight || 0; }
  }
  // Eine Zählung überall: Angaben = Fragen dieses Antrags, beantwortet (da) oder offen. Was SoLo nie fragt (Unterschrift, Datum …), steht getrennt unter „Das machst du von Hand“
  function daText(o) { return o.da && o.da.length ? o.da.length + ' von ' + (o.da.length + o.offen) + ' Angaben sind da' : ''; }
  function fehltListe(o) { var l = (o.extra ? ['Wer lebt bei dir?'] : []).concat(texte(o).map(function (x) { return x[1]; })); return l; }
  // Wortlaut je offener Frage. Steht derselbe Satz mehrmals da („Was trifft auf dich zu?“), kommt Thema und Person dazu
  function texte(o) { var l = o.fragen.map(function (e) { return [e.key, Antragsfragen.frageText(e), e]; }), n = {}; l.forEach(function (x) { n[x[1]] = (n[x[1]] || 0) + 1; }); return l.map(function (x) { return n[x[1]] > 1 ? [x[0], x[1] + ' (' + Antragsfragen.themaText(x[2]) + ')'] : x; }); }
  function standText(o) { return o.ende ? 'Passt im Moment nicht' : o.sperre ? 'Erst eine Frage klären' : o.offen ? (o.offen === 1 ? 'Noch 1 Angabe offen' : 'Noch ' + o.offen + ' Angaben offen') : 'Alle Fragen beantwortet'; }
  // Was trotz beantworteter Fragen offen bleibt: von Hand und „wird nachgereicht“, gezählt je Formular wie darunter, damit die Summe stimmt. dateien: nach dem Füllen die echten Listen. Nie „fertig“ sagen, wenn noch etwas kommt (Test [laien-formulare])
  function rest(o, dateien) {
    if (!dateien && o.rest) return o.rest; var r = { hand: [], nach: [] }, l = dateien || formulareVon(o).map(function (f) { return { name: f.name, hand: handListe(o, f).map(function (x) { return x.text; }), nach: nachListe(f) }; });
    l.forEach(function (d) { (d.hand || []).forEach(function (t) { r.hand.push(l.length > 1 ? d.name + ': ' + t : t); }); r.nach = r.nach.concat(d.nach || []); }); if (!dateien) o.rest = r; return r;
  }
  function nachListe(f) { return f.ohne ? AntragFertig.offen(f.ohne).map(function (t) { return f.o.ohne && f.o.ohne.liste.length > 1 && f.ohne.name ? f.ohne.name + ': ' + t : t; }) : []; }
  function restTexte(r) { return (r.nach.length ? [r.nach.length === 1 ? 'Bei 1 Angabe steht „wird nachgereicht“.' : 'Bei ' + r.nach.length + ' Angaben steht „wird nachgereicht“.'] : []).concat(r.hand.length ? [r.hand.length === 1 ? '1 Punkt machst du noch von Hand.' : r.hand.length + ' Punkte machst du noch von Hand.'] : []); }
  function aufklappen(titel, l) { var m = el('details', 'fs-mehr'), ul = el('ul', 'fs-luecken'); m.appendChild(el('summary', '', titel + ' (' + l.length + ')')); l.forEach(function (t) { ul.appendChild(el('li', '', t)); }); m.appendChild(ul); return m; }
  function standZeigen(s, id, auf) {
    var o = (stand.antrag || {})[id]; var gegen = gewaehlt().filter(function (y) { return y !== id && schliesstAus(id, y); }); var nicht = gewaehlt().indexOf(id) < 0 && !(h.kiste.ab || {})[id] && h.ids.indexOf(id) >= 0 && vorschlag().indexOf(id) < 0; // von SoLo nicht angekreuzt: sagen, warum
    if (gegen.length) s.appendChild(el('p', 'aw-klein fs-gegen', nicht ? 'Nicht angekreuzt, weil in der Regel nicht gleichzeitig mit: ' + gegen.map(h.name).join(', ') + '. Die Stellen prüfen das.' : 'In der Regel nicht gleichzeitig mit: ' + gegen.map(h.name).join(', ') + '. Die Stellen prüfen das.')); if (gewaehlt().some(function (y) { return gewaehlt().indexOf(id) >= 0 && beide(UNSICHER, id, y); })) s.appendChild(el('p', 'aw-klein fs-gegen', 'Ob beides zusammen geht, prüfen die Stellen: ' + gewaehlt().filter(function (y) { return y === id || beide(UNSICHER, id, y); }).map(h.name).join(', '))); if (!o) return;
    var re = o.fertig && !o.offen && !o.ende && !o.sperre ? rest(o) : null; s.appendChild(el('p', o.offen || o.ende || o.sperre || (re && re.nach.length) ? 'fs-offen' : VOLL, standText(o))); if (re) restTexte(re).forEach(function (t) { s.appendChild(el('p', 'aw-klein fs-rest-z', t)); }); if (!o.ende && !o.sperre && o.offen && daText(o)) s.appendChild(el('p', 'aw-klein fs-da', daText(o))); if (h.felder && h.netz !== 'selbst' && o.fertig && !o.ende && !o.sperre && formulareVon(o).length) s.appendChild(knopf('aw-link fs-ansehen', 'Formular ansehen', function () { ansehen(id); })); if (o.ende) { s.appendChild(el('p', 'aw-klein', o.ende)); s.appendChild(knopf('aw-link', 'Diesen Antrag einzeln öffnen', function () { h.antrag(id); })); return; }
    // Ohne diese Antworten gibt es das Formular nicht: nicht im zugeklappten Teil verstecken
    if (o.fertig && !o.sperre) { klaeren(o).forEach(function (t) { s.appendChild(el('p', 'aw-klein fs-klaeren', 'Erst eine Frage klären: ' + t)); }); (o.fertig.formulare || []).filter(function (x, i, l) { return x.x.nurFuer && l.map(function (y) { return y.x.nurFuer; }).indexOf(x.x.nurFuer) === i; }).forEach(function (x) { s.appendChild(stelleFrage(x.x)); }); }
    var d = el('details', 'fs-mehr'); d.open = auf; d.appendChild(el('summary', '', 'Einzelheiten')); s.appendChild(d); var v = h.vorab && h.vorab(id);
    if (!o.fertig) d.appendChild(el('p', 'aw-klein', MOMENT)); else if (!o.sperre) {
      liste(d, 'Fehlt noch', fehltListe(o)); if (re && re.nach.length) d.appendChild(aufklappen('Wird nachgereicht', re.nach)); if (re && re.hand.length) d.appendChild(aufklappen('Das machst du von Hand', re.hand)); if (o.da.length) { var w = el('details', 'fs-mehr'); w.appendChild(el('summary', '', 'Schon beantwortet (' + o.da.length + ')')); var dl = el('dl', 'aw-werte'); o.da.forEach(function (z) { var r = el('div'); r.appendChild(el('dt', '', z[0])); r.appendChild(el('dd', '', z[1])); dl.appendChild(r); }); w.appendChild(dl); d.appendChild(w); }
      liste(d, 'Formulare', formulareVon(o).map(function (f) { return f.name; }));
    }
    if (v) { d.appendChild(el('p', 'aw-klein', v.wann)); d.appendChild(knopf('aw-link', 'Heute schon Bescheid geben', v.zeigen)); } d.appendChild(knopf('aw-link', 'Diesen Antrag einzeln öffnen', function () { h.antrag(id); }));
  }
  function liste(d, titel, l) { if (!l.length) return; d.appendChild(el('p', 'fs-titel', titel)); var u = el('ul', 'fs-luecken'); l.forEach(function (t) { u.appendChild(el('li', '', t)); }); d.appendChild(u); }
  function stelleFrage(x) { var w = el('div', 'fs-stelle'), r = el('div', 'aw-reihe'); w.appendChild(el('p', '', 'Ist diese Stelle für dich zuständig: ' + x.nurFuer + '?')); [['ja', 'Ja'], ['nein', 'Nein']].forEach(function (y) { var b = knopf('aw-chip', y[1], function () { zusatz[x.nurFuer] = y[0]; Object.keys(stand.antrag || {}).forEach(function (i) { stand.antrag[i].rest = null; }); if (h.merken) h.merken(); zeilenNeu(); }); b.setAttribute('aria-pressed', String(zusatz[x.nurFuer] === y[0])); r.appendChild(b); }); w.appendChild(r); return w; }
  // Dieselbe Angabe in mehreren Anträgen zählt im Knopf einmal: sagen, sonst sieht es wie ein Rechenfehler aus
  function summeText(l, n) { var s = 0; l.forEach(function (id) { var o = (stand.antrag || {})[id]; if (o && !o.ende) s += o.offen; }); return s > n && n ? 'Was mehrere Anträge brauchen, fragt SoLo nur einmal. Deshalb sind es zusammen ' + n + ' Fragen.' : ''; }
  // Wie im einzelnen Antrag, sobald ein Antrag beantwortet ist (vorher trägt SoLo Konto und Nummern nicht ein)
  function kontoFehlt(id) { var o = (stand.antrag || {})[id]; return !!o && !!o.fertig && !o.ende && !o.sperre && !o.offen && (id === 'ggeld' || !!Antragsfragen.kontoBrauch(o.T)); }
  function knoepfe() {
    var k = box.querySelector('[data-fs="knoepfe"]'); if (!k) return; k.textContent = ''; var n = stand.gesamt || 0, l = gewaehlt(), geht = l.some(function (id) { var o = (stand.antrag || {})[id]; return o && !o.ende && !o.sperre; }); if (!l.length || !stand.antrag) return;
    if (n) k.appendChild(knopf('aw-weiter', 'Fehlendes ergänzen (' + n + ')', function () { spaeter = {}; ergaenzen(); }));
    var su = box.querySelector('[data-fs="summe"]'); if (su) { su.textContent = summeText(l, n); su.hidden = !su.textContent; }
    if (geht && h.konto && l.some(kontoFehlt)) k.appendChild(knopf('aw-chip aw-zwei', 'Konto und Nummern auch eintragen lassen', function () { h.konto(l.filter(kontoFehlt).map(function (id) { return stand.antrag[id].T; })); }));
    if (geht) k.appendChild(knopf(n ? 'aw-chip aw-zwei' : 'aw-weiter', n ? 'So speichern' : 'Formulare speichern', function () { speichern(); }));
  }

  // ---------- Formulare eines Antrags, wie sie gespeichert werden ----------
  function brauchbar(x) { return !!x.x.vordruck && !x.unsicher && (!x.x.nurFuer || zusatz[x.x.nurFuer] === 'ja'); }
  function formulareVon(o) {
    var l = ((o.fertig || {}).formulare || []).filter(brauchbar).map(function (f) { return { o: o, f: f, name: formularName(o, f.x) }; }); if (l.length || unsichere(o).length || ((o.fertig || {}).spaeter || []).length) return l;
    return ((o.ohne || {}).liste || []).map(function (d) { return { o: o, ohne: d, name: o.T.name + ': Antrag ohne Formular' + ((o.ohne.liste.length > 1 && d.name) ? ' für ' + d.name : '')}; });
  }
  // Formulare, die durch eine offene Antwort noch wegfallen können (Mietzuschuss oder Lastenzuschuss): nie füllen, sondern die Frage nennen, die das entscheidet
  function unsichere(o) { return ((o.fertig || {}).formulare || []).filter(function (x) { return x.unsicher && x.x.vordruck; }); }
  function klaerFrage(o, x) { var l = o.fragen, k = x ? Antragsfragen.klaerKey(o.T, x) : '', e = l.filter(function (y) { return y.key === k; })[0] || l[0]; return e || null; }
  function klaeren(o) { var l = []; unsichere(o).forEach(function (f) { var e = klaerFrage(o, f.klaeren[0]), t = e ? Antragsfragen.frageText(e) : ''; if (t && l.indexOf(t) < 0) l.push(t); }); return l; }
  var ROLLE = { kind: 'Kind', partner: 'Partnerin oder Partner', andere: 'Weitere Person' };
  function formularName(o, x) { var a = h.akte().personen, p = a[x.person || 0]; var et = FormularePaket.elternteil(h.akte(), x); return (h.vordruckName(o.id, x.vordruck) || x.name) + (et ? ': ' + et : '') + (x.person && p && a.length > 1 ? ' für ' + (txt(p.vor) || ROLLE[p.rolle] || ROLLE.andere) : ''); }
  function istBrief(o) { try { var N = FragenVerzeichnis.fuer(o.T); return !!(N.brief && N.brief(h.umgebung(o.T))); } catch (_) { return false; } }
  // Gewählte Anträge ohne Datei: nie still weglassen. → [{ id, name, text }]
  function ohneDatei(l) {
    return gewaehlt().filter(function (id) { return !l.some(function (f) { return f.o.id === id; }); }).map(function (id) { var o = (stand.antrag || {})[id] || {}; return { id: id, name: h.name(id), text: o.ende ? 'Passt im Moment nicht' : o.sperre ? 'Erst eine Frage klären' : o.offen ? klaeren(o).length ? 'Erst eine Frage klären: ' + klaeren(o)[0] : 'Noch keine Datei. Ergänze erst, was fehlt.' : istBrief(o) ? 'Fertiger Brief zum Ausdrucken' : '' }; })
      .concat(l.map(function (f) { return f.o; }).filter(function (o, i, z) { return z.indexOf(o) === i; }).reduce(function (z, o) { return z.concat(unsichere(o).map(function (f) { var e = klaerFrage(o, f.klaeren[0]); return { id: o.id, name: formularName(o, f.x), text: 'Erst eine Frage klären' + (e ? ': ' + Antragsfragen.frageText(e) : '') }; })); }, []));
  }
  function handListe(o, f, erg) { var l = [], T = o.T, N = FragenVerzeichnis.fuer(T), e = h.umgebung(T), nur = [{ k: 'unterschrift', text: 'Datum und Unterschrift' }]; if (!f.f) { l = f.ohne && f.ohne.ohneAnschrift ? nur.concat({ k: 'stelle', text: 'Die Anschrift der Stelle' }) : nur;
      // Antrag ohne amtliches Formular: dieselben Punkte wie beim einzelnen Antrag („Schreibe kurz, warum du die Hilfe brauchst“). Konto und Nummern stehen schon als „wird nachgereicht“ im Antrag (Laientest 30.12.2026)
      if (o.ohne && o.ohne.liste[0] === f.ohne) try { N.formulare(e).forEach(function (x) { N.vonHand(e, x).forEach(function (k) { if (/^(hinweis|pruefen|zuLang|feld):|^(unterschrift.*|konto.*|nummern|steuer.*|geschlecht.*|kindergeldnummer.*|druckPruefen)$/.test(k)) return; var t = Antragsfragen.handText(T, x, k, []); if (t && !l.some(function (y) { return y.text === t; })) l.push({ k: k, text: t }); }); }); } catch (_) { /* Angaben fehlen noch */ } return l; } try { N.vonHand(e, f.f.x, erg).forEach(function (k) { var t = Antragsfragen.handText(T, f.f.x, k, f.f.liste); if (!/^(hinweis|pruefen):/.test(k) && t && !l.some(function (y) { return y.text === t; })) l.push({ k: k, text: t }); }); } catch (_) { l = nur; } return l; }

  // ---------- Fehlendes ergänzen: der Fragen-Bildschirm, eingebettet ----------
  // Aus „Formular ansehen“ heraus: von = { id, key: Formular, seite, oben, gross: Ansicht vorher, frage: nur diese eine | nur: { Frage: true } }. Danach geht es zu genau diesem Formular an dieselbe Stelle zurück
  var von = null, HAUSHALT = 'haushalt';
  // Eine geänderte Ankreuzliste gilt erst mit „Weiter“. Ging die Person anders weg (auch „Später weitermachen“, App zu), stünde im Formular still das alte Kreuz (Prüfer-Funde 30.12.2026):
  // vor dem Ansehen und vor dem Speichern erst entscheiden. weiter(): danach; v: wohin nach der Frage zurück ({ liste: true } = Übersicht)
  function aenderung(weiter, v) {
    // Die Änderung wartet bei einem Antrag, der hier nicht gewählt ist (Hausnummer beim Wohngeld geändert): gleich hier entscheiden
    var fremd = (h.entwurfTabellen ? h.entwurfTabellen() : []).filter(function (t) { return !gewaehlt().some(function (id) { return h.tabelle(id).antrag === t.antrag; }); }), f = []; fremd.forEach(function (t) { f = f.concat(Antragsfragen.entwuerfe(t)); });
    if (f.length) {
      lauf++; seite = 'aendern'; var uf = kopfzeile(f.length > 1 ? 'Änderungen übernehmen?' : 'Änderung übernehmen?'), dl = el('dl', 'aw-werte'), kf = el('div', 'aw-unten'), fort = function (tun) { fremd.forEach(tun); rechnen(); if (!aenderung(weiter, v)) weiter(); }; box.appendChild(el('p', '', f.length > 1 ? 'Diese Änderungen gelten noch nicht:' : 'Deine Änderung gilt noch nicht:'));
      f.forEach(function (e) { var w = el('div'); w.appendChild(el('dt', '', e.text)); w.appendChild(el('dd', '', e.neu || 'Keine Angabe')); dl.appendChild(w); }); box.appendChild(dl);
      kf.appendChild(knopf('aw-weiter', 'Übernehmen', function () { fort(Antragsfragen.uebernimm); })); kf.appendChild(knopf('aw-chip aw-zwei', f.length > 1 ? 'Änderungen verwerfen' : 'Änderung verwerfen', function () { fort(Antragsfragen.verwerfen); })); box.appendChild(kf); uf.focus({ preventScroll: true }); oben(); return true;
    }
    var T = gewaehlt().map(function (id) { return h.tabelle(id); }), l = [], da = {}; T.forEach(function (t) { Antragsfragen.entwuerfe(t).forEach(function (e) { if (!da[e.key]) l.push(e); da[e.key] = true; }); }); if (!l.length) return false;
    lauf++; seite = 'aendern'; var u = kopfzeile(l.length > 1 ? 'Änderungen übernehmen?' : 'Änderung übernehmen?'), k = el('div', 'aw-unten'), ul = el('ul', 'fa-punkte'); box.appendChild(el('p', '', l.length > 1 ? 'Diese Änderungen gelten noch nicht:' : 'Deine Änderung gilt noch nicht:')); l.forEach(function (e) { ul.appendChild(el('li', '', e.text)); }); box.appendChild(ul);
    k.appendChild(knopf('aw-weiter', 'Ansehen und übernehmen', function () { von = v; v.aendern = true; v.vorher = v.vorher || {}; v.haus = false; delete v.nur; v.frage = l[0].key; v.dran = false; ergaenzen(); })); k.appendChild(knopf('aw-chip aw-zwei', l.length > 1 ? 'Änderungen verwerfen' : 'Änderung verwerfen', function () { T.forEach(function (t) { Antragsfragen.verwerfen(t); }); rechnen(); weiter(); })); box.appendChild(k); u.focus({ preventScroll: true }); oben(); return true;
  }
  function zumFormular() { var v = von; if (v.liste) { von = null; Antragsfragen.verlassen(); uebersicht(); if (!gewaehlt().some(function (id) { return Antragsfragen.entwuerfe(h.tabelle(id)).length; })) melde('Übernommen. Du kannst jetzt speichern.'); return; } von = null; Antragsfragen.verlassen(); rechnen(); seite = 'bild'; kopfzeile(v.name); var m = el('p', 'aw-meldung', MOMENT); m.setAttribute('role', 'status'); box.appendChild(m); ansehen(v.id, v); }
  // Passt eine geänderte Antwort nicht zu einer anderen („andere Person?“), kommt diese Frage gleich danach; sonst gäbe es im Moment kein Formular
  function rueckfrage() { von.schon = von.schon || {}; var z = Antragsfragen.zeilen().filter(function (y) { return y.offen && y.grund && !y.hinweis && !von.vorher[y.key] && !von.schon[y.key]; })[0]; if (z) von.schon[z.key] = true; return z || null; }
  function vonFrage() {
    if (!von.haus && von.frage !== HAUSHALT && Antragsfragen.haushaltOffen()) { von.haus = true; return { haushalt: true }; } // „Wer lebt bei dir?“ zuerst: Vorher zeigt der Fragen-Bildschirm nichts anderes
    if (von.frage) { if (von.dran) return von.aendern ? rueckfrage() : null; von.dran = true; if (von.frage === HAUSHALT) return { haushalt: true }; return Antragsfragen.zeilen().filter(function (z) { return z.key === von.frage && (z.offen || von.aendern); })[0] || null; /* durch „Wer lebt bei dir?“ schon erledigt: gleich zurück */ }
    return Antragsfragen.zeilen().filter(function (z) { return z.offen && !z.hinweis && !spaeter[z.key] && von.nur[z.key]; })[0] || null;
  }
  function naechsteFrage() { if (Antragsfragen.haushaltOffen()) return { haushalt: true }; 
    // Zuerst, was entscheidet, welches Formular überhaupt gilt
    var l = Antragsfragen.zeilen().filter(function (z) { return z.offen && !z.hinweis && !spaeter[z.key] && zaehlt(z.e); }), vor = {}; gewaehlt().forEach(function (id) { var o = (stand.antrag || {})[id]; if (o && !o.ende && o.fertig) unsichere(o).forEach(function (f) { f.klaeren.forEach(function (x) { vor[Antragsfragen.klaerKey(o.T, x)] = true; }); }); });
    return l.filter(function (z) { return vor[z.key]; })[0] || l[0] || null;
  }
  var offenKey = '', offenIds = '', platz = null;
  function ergaenzen() {
    var z = von ? vonFrage() : naechsteFrage(); if (!z) { if (von) zumFormular(); else uebersicht(); return; } seite = 'fragen'; box.textContent = ''; box.removeAttribute('data-fa'); box.removeAttribute('data-fa-da'); box.className = FS;
    var n = von && von.nur ? z.haushalt ? Object.keys(von.nur).length : Antragsfragen.zeilen().filter(function (y) { return y.offen && von.nur[y.key]; }).length : offene().filter(zaehlt).length + (haushaltFehlt(offene()) ? 1 : 0), k = el('div', 'fs-kopf'); k.appendChild(el('span', 'fs-rest', von && von.frage ? '' : 'noch ' + n)); k.appendChild(von ? knopf('aw-link', 'Zum Formular', function () { zumFormular(); }) : knopf('aw-link', 'Zu den Formularen', function () { Antragsfragen.verlassen(); uebersicht(); })); box.appendChild(k);
    platz = el('div', 'aw af'); box.appendChild(platz); h.kasten(platz); if (z.haushalt) { offenKey = ''; Antragsfragen.gehe('haushalt'); } else { offenKey = z.key; offenIds = JSON.stringify(z.e.x.ids || ''); if (!Antragsfragen.bearbeiten(z.key)) { spaeter[z.key] = true; ergaenzen(); return; } } oben(); if (von && von.aendern) zeigeFrage(z.key);
  }
  // Auf der Seite stehen bis zu fünf Fragen: die angetippte ins Bild holen und kennzeichnen
  function zeigeFrage(key) { var e = [].slice.call(platz.querySelectorAll('[data-af]')).filter(function (y) { return y.getAttribute('data-af') === key; })[0]; if (!e || platz.querySelectorAll('[data-af]').length < 2) return; e.classList.add('fa-gemeint'); try { e.scrollIntoView({ block: 'center' }); } catch (_) { /* alte WebView */ } }
  // Ruft der Fragen-Bildschirm nach „Weiter“ oder „Später“. Steht dieselbe Frage noch offen, war es „Später“: kommt diesmal nicht noch einmal
  function nachFrage() { if (seite !== 'fragen') return; var k = offenKey; offenKey = ''; if (k) Antragsfragen.zeilen().forEach(function (z) { if (z.key === k && z.offen && JSON.stringify(z.e.x.ids || '') === offenIds /* sonst sind es neue Punkte derselben Liste */) Antragsfragen.zeilen().filter(function (y) { return y.offen && y.e.seite === z.e.seite; }).forEach(function (y) { spaeter[y.key] = true; }); }); ergaenzen(); }

  // ---------- Speichern ----------
  function dateiname(t) { return t.replace(/[ÄÖÜäöüß]/g, function (z) { return { 'Ä': 'Ae', 'Ö': 'Oe', 'Ü': 'Ue', 'ä': 'ae', 'ö': 'oe', 'ü': 'ue', 'ß': 'ss' }[z]; }).normalize('NFD').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 90) + '.pdf'; }
  function melde(t) { var m = box && box.querySelector('.aw-meldung'); if (m) m.textContent = t; }
  function speichern(geklaert) {
    if (aenderung(function () { uebersicht(); speichern(geklaert); }, { liste: true })) return;
    var n0 = lauf; [].slice.call(box.querySelectorAll('.aw-unten button')).forEach(function (b) { b.disabled = true; }); melde(MOMENT);
    wennFertig(function () {
      if (n0 !== lauf || !h.gilt()) return; if (!geklaert && h.abgleich && h.abgleich(function () { h.fragen(gewaehlt()); uebersicht(); wennFertig(function () { speichern(true); }); })) return;
      var l = []; gewaehlt().forEach(function (id) { var o = stand.antrag[id]; if (o && !o.ende && !o.sperre && o.fertig && !o.fertig.gesperrt) l = l.concat(formulareVon(o)); }); var ohne = ohneDatei(l); if (!l.length) { ergebnis = { dateien: [], ohne: ohne }; fertig(); return; }
      var braucht = []; l.forEach(function (f) { if (f.f) braucht.push({ id: f.o.id, n: f.f.x.vordruck, name: f.name }); }); h.holen(braucht, melde, function (da) {
        if (n0 !== lauf || !h || !h.gilt()) return; // inzwischen woanders: nichts mehr füllen und speichern
        // Fehlen alle leeren Vordrucke eines Antrags, nimmt SoLo den Antrag ohne amtliches Formular (src/antrag-fertig.js), wenn es ihn gibt
        gewaehlt().forEach(function (id) { var o = stand.antrag[id], m = l.filter(function (f) { return f.o === o && f.f; }); if (!m.length || !(o.ohne && o.ohne.liste.length) || m.some(function (f) { return da(id, f.f.x.vordruck); })) return; var i = l.indexOf(m[0]); l = l.filter(function (f) { return f.o !== o; }); l.splice.apply(l, [i, 0].concat(formulareVon({ T: o.T, ohne: o.ohne, id: id, fertig: null }).map(function (f) { f.o = o; return f; }))); }); fuellen(l, da);
      });
    });
  }
  // Eine Datei füllen: d.bytes oder d.fehler, d.hand (Texte), d.liste ([{ k, text }])
  function eines(w, d, da) {
    var f = d.f, hand = function (erg) { d.liste = handListe(f.o, f, erg); d.hand = d.liste.map(function (x) { return x.text; }); d.nach = nachListe(f); }; hand();
    if (f.ohne) return AntragFertig.pdf(w.L, f.ohne, w.schrift).then(function (b) { d.bytes = b; }, function () { d.fehler = 'geht'; });
    d.roh = da(f.o.id, f.f.x.vordruck); if (!d.roh) { d.fehler = 'fehlt'; return Promise.resolve(); }
    return h.fuellen(f.o.id, f.f.x, f.f.liste, d.roh, w).then(function (erg) { if (!erg || !erg.bytes || erg.nameZuLang || erg.blattLeer || erg.leer) { d.fehler = 'geht'; return; } d.bytes = erg.bytes; hand(erg); }).catch(function () { d.fehler = 'geht'; });
  }
  // ---------- Formular ansehen (src/formular-ansicht.js): dieselbe Datei wie beim Speichern, nichts wird gespeichert ----------
  var WEG = 'Nach deinen Antworten ist dieses Formular im Moment nicht dabei.';
  function ansehen(id, wieder) {
    if (aenderung(function () { ansehen(id, wieder); }, wieder || { id: id, key: '', name: h.name(id) })) return;
    var n0 = lauf, zl = wieder ? null : box.querySelector('[data-fs-antrag="' + id + '"] .fs-ansehen'), sag = melde; [].slice.call(box.querySelectorAll('button')).forEach(function (b) { b.disabled = true; });
    if (zl) { var w = el('p', 'aw-klein fs-wartet', MOMENT); w.setAttribute('role', 'status'); zl.parentNode.replaceChild(w, zl); sag = function (t) { w.textContent = t; }; } else melde(MOMENT);
    wennFertig(function () {
      if (n0 !== lauf || !h.gilt()) return; var o = stand.antrag[id], l = o && o.fertig && !o.fertig.gesperrt ? formulareVon(o) : []; if (!l.length) { uebersicht(); melde(wieder && wieder.key ? WEG : FEHLER.geht); return; } var nr = l.map(function (f) { return f.f ? f.f.key : ''; }).indexOf(wieder ? wieder.key : ''); if (nr < 0 && wieder && wieder.key) { uebersicht(); melde(WEG); return; } nr = Math.max(0, nr);
      h.holen(l.filter(function (f) { return f.f; }).map(function (f) { return { id: id, n: f.f.x.vordruck, name: f.name }; }), sag, function (da) { if (n0 !== lauf || !h || !h.gilt()) return; /* inzwischen woanders: das Formular springt nicht mehr auf (N1) */ bild(o, l, nr, da, wieder); });
    });
  }
  function bild(o, l, nr, da, wieder) {
    var n = ++lauf, gilt = function () { return n === lauf && !!h && h.gilt(); }, f = l[nr], d = { f: f, name: f.name }; seite = 'bild'; var u = kopfzeile(f.name); box.classList.add('fa'); u.focus({ preventScroll: true }); oben();
    if (l.length > 1) { var r = el('div', 'aw-reihe'); r.setAttribute('role', 'group'); r.setAttribute('aria-label', 'Formulare'); l.forEach(function (y, i) { var b = knopf('aw-chip', y.name, function () { bild(o, l, i, da); }); b.setAttribute('aria-pressed', String(i === nr)); r.appendChild(b); }); box.appendChild(r); }
    var kopf = el('div', 'fa-kopf'), leg = el('p', 'aw-klein', ''), gross = knopf('aw-link', 'Größer', function () { var an = gross.getAttribute('aria-pressed') !== 'true'; gross.setAttribute('aria-pressed', String(an)); gross.textContent = an ? 'Kleiner' : 'Größer'; if (a) a.groesser(an); }), a = null; gross.setAttribute('aria-pressed', 'false'); gross.hidden = true; var zahl = el('p', o.offen ? 'fs-offen' : VOLL, o.offen ? '' : standText(o)); kopf.appendChild(zahl); kopf.appendChild(gross); box.appendChild(kopf); box.appendChild(leg);
    var m = el('p', 'aw-meldung', MOMENT), z = el('div', 'fa-blaetter'), rest = el('div', 'fa-rest'); m.setAttribute('role', 'status'); box.appendChild(m); box.appendChild(z); box.appendChild(rest); var k = el('div', 'aw-unten'); if (o.offen) k.appendChild(knopf('aw-weiter', 'Fehlendes ergänzen', function () { spaeter = {}; lauf++; if (nurHier) merkeLage(null); FormularAnsicht.schliessen(); if (nurHier) { von.nur = nurHier; delete von.frage; } ergaenzen(); })); k.appendChild(knopf(o.offen ? 'aw-chip aw-zwei' : 'aw-weiter', 'Zu den Formularen', function () { uebersicht(); })); box.appendChild(k);
    // Wo steht die Person gerade? Blatt und Abstand, damit sie nach der Frage genau dort weiterliest
    // Punkt der Liste, der gerade zu sehen ist (dieselbe Frage kann auf mehreren Blättern stehen)
    var punkte = function (key) { return [].slice.call(box.querySelectorAll('[data-fa-frage]')).filter(function (y) { return y.getAttribute('data-fa-frage') === key; }); }, blattVon = function (y) { var b = y.closest('.fa-blatt'); return b ? b.getAttribute('data-fa-seite') : ''; }, punktOben = function (key, blatt) { var l = punkte(key), y = l.filter(function (q) { return blattVon(q) === String(blatt || ''); })[0] || l.filter(function (q) { var g = q.getBoundingClientRect(); return g.bottom > 0 && g.top < window.innerHeight; })[0]; return y ? { imRest: rest.contains(y), blatt: blattVon(y), oben: y.getBoundingClientRect().top } : null; };
    var nurHier = null, merkeLage = function (key, blatt) { var b = [].slice.call(z.querySelectorAll('.fa-blatt')).filter(function (y) { return y.getBoundingClientRect().bottom > 80; })[0]; von = { id: o.id, key: f.f ? f.f.key : '', name: f.name, blatt: b ? b.getAttribute('data-fa-seite') : '', oben: b ? b.getBoundingClientRect().top : 0, punkt: punktOben(key, blatt), rest: rest.getBoundingClientRect().top, gross: gross.getAttribute('aria-pressed') === 'true', frage: key }; }, gehe = function (e, blatt) { if (!e.key) return; spaeter = {}; merkeLage(e.key, blatt); lauf++; if (e.da) { von.aendern = true; von.vorher = {}; Antragsfragen.zeilen().forEach(function (y) { if (y.offen && y.grund) von.vorher[y.key] = true; }); } FormularAnsicht.schliessen(); ergaenzen(); };
    h.werk().then(function (w) { return eines(w, d, da).then(function () {
      if (!gilt()) return null; if (!d.bytes) { m.textContent = FEHLER[d.fehler]; box.insertBefore(knopf('aw-chip fa-nochmal', 'Noch einmal versuchen', function () { ansehen(o.id, { key: f.f ? f.f.key : '' }); }), z); return null; }
      return FormularAnsicht.zeigen(z, w.P, d.bytes, gilt).then(function (x) {
        if (!x || !gilt()) return null; a = x; gross.hidden = false; m.textContent = f.f ? 'Offene Stellen werden gesucht …' : '';
        var fertig = function (l1) { m.textContent = ''; a.marken(l1, gehe); if (l1.some(function (e) { return e.nr; })) leg.textContent = 'Die Nummern zeigen, was noch fehlt. Sie stehen nicht im gespeicherten Formular.'; if (o.offen && f.f) leg.parentNode.insertBefore(el('p', 'aw-klein', NURSTAMM), leg.nextSibling); var hier = l1.filter(function (e) { return e.art === 'frage' && !e.woanders; }).length; if (o.offen) zahl.textContent = !hier ? 'Zu diesem Formular ist keine Frage offen. SoLo füllt es aus, wenn der ganze Antrag beantwortet ist.' : hier === 1 ? 'Auf diesem Formular fehlt noch 1 Angabe' : 'Auf diesem Formular fehlen noch ' + hier + ' Angaben';
          if (hier) { nurHier = {}; l1.forEach(function (e) { if (e.art === 'frage' && !e.woanders) nurHier[e.key] = true; }); var kn = k.querySelector('.aw-weiter'); if (o.offen) kn.textContent = 'Fehlendes ergänzen (' + hier + ')'; }
          [['frage', 'Fehlt noch, im Formular nicht markiert'], ['woanders', 'Gehört zu einem anderen Formular'], ['selbst', 'Das trägst du selbst ein'], ['nach', 'Wird nachgereicht'], ['hand', 'Das machst du von Hand']].forEach(function (g) { var t = l1.filter(function (e) { return !e.nr && (e.woanders ? 'woanders' : e.art) === g[0]; }); if (t.length) FormularAnsicht.gruppe(rest, g[1], t, gehe); }); if (wieder && wieder.gross) gross.click(); if (wieder && (wieder.blatt || wieder.punkt)) { var pu = wieder.punkt && punkte(wieder.frage).filter(function (y) { return rest.contains(y) === wieder.punkt.imRest && blattVon(y) === wieder.punkt.blatt; })[0], bl = pu || (wieder.punkt && wieder.punkt.imRest ? rest : z.querySelector('[data-fa-seite="' + wieder.blatt + '"]')), ob = pu ? wieder.punkt.oben : bl === rest ? wieder.rest : wieder.oben; if (bl) { try { window.scrollTo(0, Math.max(0, bl.getBoundingClientRect().top + window.pageYOffset - ob)); } catch (e) { /* ohne Fenster */ } bl.tabIndex = -1; bl.focus({ preventScroll: true }); } } box.setAttribute('data-fa', 'fertig'); };
        if (!f.f) { fertig(texte(o).map(function (x) { return { art: 'frage', key: x[0], nr: 0, text: x[1] }; }).concat(d.nach.map(function (t) { return { art: 'nach', nr: 0, text: t }; }), d.liste.map(function (y) { return { art: 'hand', nr: 0, text: y.text }; }))); return null; }
        return Promise.all([h.felder(o.id, d.roh, w), FormularStellen.langsam({ T: o.T, e: h.umgebung(o.T), tabellen: h.hilfstabellen }, gilt)]).then(function (y) {
          if (!gilt() || !y[1]) return; var wort = {}, stellen = y[1].concat(Antragsfragen.angefangene(o.T).map(function (x) { return { x: x, felder: {} }; })); /* angefangene Listenzeile: fehlt auch hier noch */ texte(o).forEach(function (x) { wort[x[0]] = x[1]; });
          var l1 = FormularAnsicht.plan({ key: f.f.key, offen: stellen, voll: f.f.liste.map(FormularePaket.feldVon), felder: y[0], widgets: a.widgets, hand: d.liste, frage: function (q) { var e = Antragsfragen.eintragFuer(o.T, q); return e ? { key: e.key, text: wort[e.key] || e.text } : null; } }); if (o.extra) l1.push({ art: 'frage', key: HAUSHALT, nr: 0, text: 'Wer lebt bei dir?', stellen: [] }); fertig(l1);
          // Danach: Was schon eingetragen ist, lässt sich antippen und ändern (Stufe 3, Test [formular-aendern])
          if (o.extra || Antragsfragen.haushaltOffen()) return null; var alt = Antragsfragen.angaben(o.T).map(function (e) { return { key: e.key, x: e.x, text: Antragsfragen.frageText(e) }; });
          return FormularStellen.langsam({ T: o.T, e: h.umgebung(o.T), tabellen: h.hilfstabellen, fragen: alt }, gilt).then(function (da1) {
            if (!da1 || !gilt()) return; var belegt = []; l1.forEach(function (e) { belegt = belegt.concat(e.stellen || []); }); da1.forEach(function (y, i) { y.text = alt[i].text; });
            var l2 = FormularAnsicht.aenderbar({ key: f.f.key, fragen: da1, voll: f.f.liste.map(FormularePaket.feldVon), felder: y[0], widgets: a.widgets, belegt: belegt }); if (!l2.length) return; l2.forEach(function (e) { e.da = true; });
            var b0 = [].slice.call(z.querySelectorAll('.fa-blatt')).filter(function (y) { return y.getBoundingClientRect().bottom > 80; })[0], t0 = b0 && b0.getBoundingClientRect().top; a.aendern(l2, gehe); leg.parentNode.insertBefore(el('p', 'aw-klein fa-tipp', 'Tippe im Formular auf eine Angabe, um sie zu ändern.'), leg.nextSibling); if (b0 && window.pageYOffset > 0) { t0 = b0.getBoundingClientRect().top - t0; if (t0) window.scrollBy(0, t0); } /* was darüber dazukam, verschiebt die Stelle nicht */ box.setAttribute('data-fa-da', 'fertig');
          });
        });
      });
    }); }).catch(function () { if (gilt()) m.textContent = FEHLER.geht; });
  }
  // da(id, n) → Bytes des leeren Vordrucks oder null
  function fuellen(l, da) {
    var n = ++lauf, gilt = function () { return n === lauf && !!h && h.gilt(); }; seite = 'fuellt'; kopfzeile('Deine Formulare'); var m = el('p', 'aw-meldung', MOMENT); m.setAttribute('role', 'status'); box.appendChild(m); var dateien = [], w = null;
    return h.werk().then(function (x) { w = x; return l.reduce(function (vor, f) { return vor.then(function () {
      if (!gilt()) return null; var d = { f: f, name: f.name }; dateien.push(d); return eines(w, d, da);
    }); }, Promise.resolve()); }).then(function () {
      if (!gilt()) return null; var gut = dateien.filter(function (d) { return d.bytes; }); ergebnis = { dateien: dateien, w: w, ohne: ohneDatei(l) }; if (!gut.length) { fertig(); return null; }
      return paket(w, gut).then(function (b) { if (!gilt()) return null; ergebnis.paket = b; ergebnis.name = ergebnis.ohne.length || stand.gesamt || dateien.some(function (d) { return !d.bytes; }) ? 'Formulare-unvollstaendig.pdf' : 'Formulare.pdf'; return Promise.resolve(h.ausgeben(b, ergebnis.name)).then(function () { ergebnis.gespeichert = true; }); }, function () { ergebnis.einzeln = true; });
    }).then(function () { if (!gilt()) return; gewaehlt().forEach(function (id) { var o = stand.antrag[id], g = o && o.fertig ? dateien.filter(function (d) { return d.bytes && d.f.o === o && d.f.f; }).map(function (d) { return d.f.f.x; }) : []; if (g.length && h.erzeugt) h.erzeugt(o.T, g, h.umgebung(o.T)); if (o && h.erzeugt && dateien.some(function (d) { return d.bytes && d.f.o === o && d.f.ohne; })) h.erzeugt(o.T, 'blatt', h.umgebung(o.T)); /* Antrag ohne Formular ist auch erstellt (Test [laien-formulare]) */ }); fertig(); }, function () { if (!gilt()) return; ergebnis = { dateien: [], ohne: [] }; fertig(); });
  }
  // Eine Datei zum Drucken: vorn das Beiblatt, dann jedes Formular. Was sich nicht einbetten lässt (geschützte Dateien der Ämter), kommt als Bild jeder Seite hinein; die einzelne Datei bleibt das Original
  function paket(w, gut) {
    var ziel = null; return w.L.PDFDocument.create().then(function (z) { ziel = z; return beiblatt(w, ziel, gut); }).then(function () {
      return gut.reduce(function (vor, d) { return vor.then(function () { return PdfAusfuellen.zusammen(w.L, [d.bytes]).then(function (b) { return w.L.PDFDocument.load(b); }).then(function (q) { return ziel.copyPages(q, q.getPageIndices()); }).then(function (s) { if (d.f.f && !d.f.f.liste.length && !s.length) throw new Error('leer'); s.forEach(function (x) { ziel.addPage(x); }); }).catch(function () { return bilder(w, ziel, d.bytes); }); }); }, Promise.resolve());
    }).then(function () { return ziel.save(); });
  }
  function bilder(w, ziel, bytes) {
    var auf = w.P.getDocument({ data: bytes.slice(), isEvalSupported: false }); return auf.promise.then(function (doc) {
      var i = 0, eine = function () {
        if (i++ >= doc.numPages) return Promise.resolve(); return doc.getPage(i).then(function (p) {
          var g = p.getViewport({ scale: 1 }), v = p.getViewport({ scale: 2 }), c = document.createElement('canvas'); c.width = Math.round(v.width); c.height = Math.round(v.height); var x = c.getContext('2d', { alpha: false }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
          return p.render({ canvasContext: x, viewport: v, intent: 'print' }).promise.then(function () { var s = atob(c.toDataURL('image/jpeg', 0.88).split(',')[1]), z = new Uint8Array(s.length); for (var j = 0; j < s.length; j++) z[j] = s.charCodeAt(j); c.width = c.height = 0; return ziel.embedJpg(z); }).then(function (b) { ziel.addPage([g.width, g.height]).drawImage(b, { x: 0, y: 0, width: g.width, height: g.height }); p.cleanup(); });
        }).then(eine); }; return eine().then(function () { return doc.destroy(); });
    });
  }
  // Beiblatt je Antrag: was noch fehlt (dieselbe Liste und Zahl wie am Bildschirm), dann je Formular, was man von Hand macht. Immer deutsch wie die Formulare
  // gut: [{ name, hand, f: { o } }]; ohne: [{ name }]
  function jeAntrag(gut) { var l = []; gut.forEach(function (d) { var g = l.filter(function (x) { return x.o === d.f.o; })[0]; if (!g) l.push(g = { o: d.f.o, dateien: [] }); g.dateien.push(d); }); return l; }
  function beiblattZeilen(gut, ohne) {
    var g = jeAntrag(gut), fehlt = g.some(function (x) { return x.o.offen; }) || (ohne || []).length, l = [['t', 'Das trägst du noch ein'], ['p', fehlt ? 'Die Formulare sind noch nicht vollständig. Nur dieses Blatt behältst du, die Formulare gehen an das Amt.' : 'Dieses Blatt behältst du, die Formulare gehen an das Amt.']];
    g.forEach(function (x) { l.push(['h', h ? h.name(x.o.id) : x.o.name]); if (x.o.offen) { l.push(['f', 'Fehlt noch (' + x.o.offen + ')']); fehltListe(x.o).forEach(function (t) { l.push(['o', t]); }); l.push(['p', 'Beantworte das in SoLo, dann füllt SoLo den ganzen Antrag aus. Sonst trägst du alle leeren Felder selbst ein, auch das, was SoLo schon weiß.']); } x.dateien.forEach(function (d) { if ((d.nach || []).length) { l.push(['f', 'Wird nachgereicht (' + d.nach.length + '): ' + d.name]); d.nach.forEach(function (t) { l.push(['o', t]); }); } l.push(['f', 'Das machst du von Hand: ' + d.name]); d.hand.forEach(function (t) { l.push(['o', t]); }); }); });
    if ((ohne || []).length) { l.push(['h', 'Noch nicht in dieser Datei']); ohne.forEach(function (x) { l.push(['p', x.name]); }); } return l;
  }
  function beiblatt(w, ziel, gut) {
    var s = w.schrift, F = w.L.StandardFonts, laden = s ? Promise.resolve().then(function () { ziel.registerFontkit(s.fontkit.default || s.fontkit); return ziel.embedFont(s.schrift); }).then(function (f) { return [f, f]; }) : Promise.all([ziel.embedFont(F.Helvetica), ziel.embedFont(F.HelveticaBold)]);
    return laden.then(function (f) {
      var p = null, y = 0, rand = 56, breit = 595 - 2 * rand, sauber = function (t) { return s ? t : t.replace(/[„“”]/g, '"').replace(/[‚‘’]/g, "'").replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[^\u0020-\u007e\u00a0-\u00ff€]/g, '?'); }, neu = function () { p = ziel.addPage([595, 842]); y = 842 - rand; };
      var zeile = function (t, gr, fett, ein, kasten) { var worte = sauber(t).split(' '), z = '', erste = true, raus = function () { if (y < rand + gr) neu(); if (kasten && erste) p.drawRectangle({ x: rand, y: y - 1, width: 9, height: 9, borderWidth: 0.8, borderColor: w.L.rgb(0.2, 0.2, 0.2) }); p.drawText(z, { x: rand + ein, y: y, size: gr, font: f[fett ? 1 : 0] }); y -= gr * 1.4; erste = false; }; worte.forEach(function (x) { var v = z ? z + ' ' + x : x; if (z && f[fett ? 1 : 0].widthOfTextAtSize(v, gr) > breit - ein) { raus(); z = x; } else z = v; }); if (z) raus(); };
      neu(); beiblattZeilen(gut, ergebnis.ohne).forEach(function (x) { if (x[0] === 't') { zeile(x[1], 18, true, 0); y -= 4; } else if (x[0] === 'h') { y -= 10; if (y < rand + 50) neu(); zeile(x[1], 12.5, true, 0); y -= 2; } else if (x[0] === 'f') { y -= 5; zeile(x[1], 11, true, 0); } else zeile(x[1], 11, false, x[0] === 'o' ? 18 : 0, x[0] === 'o'); });
    });
  }

  // ---------- Ergebnis ----------
  var FEHLER = { fehlt: 'Das leere Formular ließ sich nicht holen. Vielleicht fehlt das Internet, oder das Amt hat das Formular geändert.', geht: 'Das hat nicht geklappt. Öffne diesen Antrag einzeln.' };
  // Nur ein Teil ist unvollständig: genau diese Anträge nennen, die anderen sind fertig
  function unfertig(gut) { var a = jeAntrag(gut).map(function (g) { return g.o; }), l = a.filter(function (o) { return o.offen; }); return l.length && l.length < a.length ? l.map(function (o) { return h.name(o.id); }).join(', ') : ''; }
  function fertig() {
    seite = 'fertig'; var l = ergebnis.dateien, gut = l.filter(function (d) { return d.bytes; }), fehlt = stand.gesamt > 0, u = kopfzeile(!gut.length ? 'Noch nicht fertig' : 'Gespeichert');
    if (gut.length) box.appendChild(el('p', fehlt ? 'aw-karte aw-offen fs-hinweis' : '', fehlt ? unfertig(gut) ? 'Noch nicht vollständig: ' + unfertig(gut) + '. Was fehlt, steht unten und auf dem ersten Blatt der Datei.' : 'Die Formulare sind noch nicht vollständig. Was fehlt, steht unten und auf dem ersten Blatt der Datei.' : 'Lies alles einmal durch. Du unterschreibst den Antrag, nicht SoLo.')); else if (l.length || !ergebnis.ohne.length) box.appendChild(el('p', '', 'Das hat nicht geklappt. Prüfe deine Internetverbindung und versuch es noch einmal.'));
    var w = el('div', 'fs-liste'); box.appendChild(w); jeAntrag(l).forEach(function (g) {
      var z = el('div', 'fs-zeile'), e; z.setAttribute('data-fs-fertig', g.o.id); z.appendChild(el('b', '', h.name(g.o.id))); var re = rest(g.o, g.dateien.filter(function (d) { return d.bytes; })); z.appendChild(el('p', 'fs-offen' + (g.o.offen || re.nach.length ? '' : ' fs-voll'), standText(g.o))); if (!g.o.offen) restTexte(re).forEach(function (t) { z.appendChild(el('p', 'aw-klein fs-rest-z', t)); }); if (g.o.offen) { e = el('details', 'fs-mehr'); e.appendChild(el('summary', '', 'Einzelheiten')); liste(e, 'Fehlt noch', fehltListe(g.o)); z.appendChild(e); }
      g.dateien.forEach(function (d) {
        var p = el('div', 'fs-form'); p.setAttribute('data-fs-datei', d.name); p.appendChild(el('p', '', d.name)); if (!d.bytes) { p.appendChild(el('p', 'aw-klein', FEHLER[d.fehler] || FEHLER.geht)); z.appendChild(p); return; }
        if (d.nach.length) p.appendChild(aufklappen('Wird nachgereicht', d.nach)); if (d.hand.length) p.appendChild(aufklappen('Das machst du von Hand', d.hand));
        p.appendChild(knopf('aw-link', 'Einzeln speichern', function () { Promise.resolve(h.ausgeben(d.bytes, dateiname(d.name))).then(function () { melde('Gespeichert'); }, function () { melde('Das hat nicht geklappt. Versuch es noch einmal.'); }); })); z.appendChild(p);
      }); w.appendChild(z);
    });
    ergebnis.ohne.forEach(function (x) { var z = el('div', 'fs-zeile'); z.setAttribute('data-fs-ohne', x.id); z.appendChild(el('b', '', x.name)); if (x.text) z.appendChild(el('p', '', x.text)); if (!stand.gesamt || !(stand.antrag[x.id] || {}).offen) z.appendChild(knopf('aw-link', 'Diesen Antrag einzeln öffnen', function () { h.antrag(x.id); })); w.appendChild(z); });
    if (gut.length && l.some(function (d) { return ((d.f.o.fertig || {}).spaeter || []).length; })) box.appendChild(el('p', 'aw-klein', 'Beantworte noch, was fehlt. Je nach Antwort kommen weitere Formulare dazu.')); var m = el('p', 'aw-meldung'); m.setAttribute('role', 'status'); box.appendChild(m); var k = el('div', 'aw-unten'), st = summeText(gewaehlt(), stand.gesamt); if (st) box.insertBefore(el('p', 'aw-klein', st), m); if (stand.gesamt) k.appendChild(knopf('aw-weiter', 'Fehlendes ergänzen (' + stand.gesamt + ')', function () { spaeter = {}; ergaenzen(); }));
    if (ergebnis.paket) k.appendChild(knopf(stand.gesamt ? 'aw-chip aw-zwei' : 'aw-weiter', 'Noch einmal speichern oder teilen', function () { h.ausgeben(ergebnis.paket, ergebnis.name); })); k.appendChild(knopf('aw-link', 'Zu den Formularen', function () { uebersicht(); })); box.appendChild(k); u.focus({ preventScroll: true }); oben();
  }

  function oeffnen(ziel, haken) { box = ziel; h = haken; lauf++; spaeter = {}; zusatz = h.kiste.stelle = h.kiste.stelle || {}; ergebnis = null; wahl = wahlLesen(); h.fragen(gewaehlt()); uebersicht(); if (h.gleichFragen && naechsteFrage()) ergaenzen(); }
  function zurueck() { if (!h || seite === 'uebersicht') return false; if (h.felder) FormularAnsicht.schliessen(); if (seite === 'fragen' && von) { zumFormular(); return true; } if (seite === 'fragen') { Antragsfragen.verlassen(); } lauf++; var y = rolle; uebersicht(); if (y) window.scrollTo(0, y); return true; }
  function zuruecksetzen() { if (typeof FormularAnsicht !== 'undefined') FormularAnsicht.schliessen(); lauf++; clearTimeout(uhr); if (h) Antragsfragen.zuruecksetzen(); h = null; box = null; seite = ''; stand = {}; ergebnis = null; }
  return { oeffnen: oeffnen, zurueck: zurueck, zuruecksetzen: zuruecksetzen, seite: function () { return seite ? 'formulare:' + seite : ''; }, gehe: function () { if (h) uebersicht(); }, nochmal: function () { if (!h) return false; h.fragen(gewaehlt()); uebersicht(); return true; }, nachFrage: nachFrage, fragt: function () { return seite === 'fragen' && !(von && von.key !== undefined); }, schliesstAus: schliesstAus, vorwahl: vorwahl, rest: rest, beiblattZeilen: beiblattZeilen, standText: standText };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FormulareSeite;
