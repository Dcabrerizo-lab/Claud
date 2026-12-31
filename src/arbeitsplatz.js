// Arbeitsplatz für Beratungsstellen am PC (Entwurf PCBeratung/PCAntraege, von David freigegeben 25.12.2026, 19:22 Uhr). Ab 1024 px.
// Nur mit gültiger Profi-Lizenz, im Beratungsmodus und nie in der Ansicht für Ratsuchende (ctx.an() = faelleAn in src/app.js). Sonst sind #apKopf und #apFlaeche leer
// und versteckt: Es steht nichts davon im DOM (Test [arbeitsplatz], test/test-arbeitsplatz.js).
// Hülle um das Vorhandene, keine zweite Logik:
//  - Kopf mit Fall, Haushalt, nächster Frist und Reitern. Ergebnis, Pflege, Briefe und Bescheide, Fristen sind die vorhandenen Seiten; der Reiter öffnet sie nur.
//  - „Angaben“: Zeilen aus Antragsfragen.zeilen() (dieselben Fragen-Tabellen, dieselbe Akte). Geändert wird immer über die Fragen-Seite selbst, eingebettet unter der Tabelle:
//    gleicher Entwurf bis „Weiter“, gleiche Bestätigungen und Sperren, nie still „nein“.
//  - „Anträge“: Stand aus „Meine Anträge“ (src/antraege.js), offene Fragen aus den Rechenteilen; ausgefüllt wird im Blatt (src/antragsweg-app.js).
//  - „Was möglich ist“ kommt aus dem Leistungs-Check. Weichen Haushalt, Miete oder Arbeit der Akte vom Check ab (abgleich), steht das deutlich darüber:
//    nie ein Ergebnis für 1 Kind neben 2 Kindern in der Akte. Der Kopf nimmt den Haushalt aus der Akte, sobald er dort bestätigt ist, sonst „laut Check“.
//    Schnittstelle für src/akte-check.js: ctx.nachgerechnet(akte) → Liste wie ctx.ergebnis() oder null. Mit Liste gilt sie statt des Checks, ohne Hinweis.
//  - Notiz zum Fall: lotse.fallnotiz je Vorgang (verschlüsselt, mit dem Fall gelöscht), geht nie in Antrag, Klientenblatt oder Weitergabe.
// Texte sind deutsch (lang="de"), wie die Fragen und Vordrucke: Hier arbeitet die Fachkraft. Stile .pc-…: src/pc.css, auch für die einfache PC-Ansicht gedacht.
/* global Antragsfragen */
/* exported Arbeitsplatz */
var Arbeitsplatz = (function () {
  'use strict';
  var ctx = null, tab = 'angaben', thema = '', eigenerOrdner = false, einlesen = false, platz = null, platzFall = '', spaeter = {}, offenKey = '', notizFall = '', breit = null, planung = null, warSicht = '', kopfStand = '', kasten = null, entfernt = null, gespraechZu = null, warLang = '', tabFall = '';
  var REITER = [['angaben', 'Angaben'], ['ergebnis', 'Ergebnis'], ['antraege', 'Anträge'], ['pflege', 'Pflege'], ['briefe', 'Briefe und Bescheide'], ['fristen', 'Fristen'], ['ordner', 'Ordner und Weitergabe']];
  var THEMEN = [['personen', 'Personen'], ['einkommen', 'Einkommen und Ausgaben'], ['wohnen', 'Wohnen'], ['vermoegen', 'Vermögen'], ['lagen', 'Gesundheit und besondere Lagen'], ['antrag', 'Zu den einzelnen Anträgen'], ['stand', 'Stimmt das noch?'], ['konto', 'Konto und Nummern']];
  // Seite einer Frage (src/fragen/*.js) → Thema. Nicht genannte Seiten stehen unter „Zu den einzelnen Anträgen“
  var ZU = {
    personen: 'haushalt person familie wgVerwandt wgHaushalt wbsHaushalt kizAndere kizPerson uvgFamilie uvgIch bafGeschwister bafKinder bafSorge bafEltern uvgGeschwister uvgAnderer egEltern egKinder sbWer pgWer',
    einkommen: 'arbeit brutto wgGeld wbsGeld wbsEinkommen kgFragen kizEinnahmen kizAusgaben gsRente gsArbeit gsFamilie gsAmt gsSonst gsGeld gsBeruf gsAbzug gsVersicherung bafEinnahmen bafEinkommen bafErklaerung babFahrt egVorher egNachher uvgAndererGeld uvgLeistungen butBezug',
    wohnen: 'wohnen miete heizung wgWohnung wgMiete wbsWohnung wbsNeu kizWohnen gsLageWohnen gsWohnung gsMiete bafWohnen babWohnen uvgWohnen',
    vermoegen: 'kizVermoegen gsKonten gsBesitz gsVermoegen bafVermoegen',
    lagen: 'kasse kizMehrbedarf gsLageGesundheit gsLageFrueher gsPerson wbsPerson wbsKreis sbGesundheit sbMerkzeichen sbAerzte sbStellen sbVertretung bafKasse egMutter egPerson'
  };
  var STUFE = { ja: ['wahrscheinlich', 'pc-gut'], vielleicht: ['möglich', 'pc-offen'], nein: ['eher nicht', 'pc-grau'] };
  // ---------- Akte und Check vergleichen (Prüfer-Fund P1, 25.12.2026) ----------
  function zahl(v) { var n = parseFloat(String(v == null ? '' : v).trim().replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); return isFinite(n) ? n : null; }
  function alter(g, heute) { var m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(String(g || '').trim()), h = String(heute).split('-'); return !m ? null : h[0] - m[3] - (+h[1] < +m[2] || (+h[1] === +m[2] && +h[2] < +m[1]) ? 1 : 0); }
  function kinderText(n) { return n === 1 ? '1 Kind' : n ? n + ' Kinder' : 'kein Kind'; }
  function euro(n) { return n.toLocaleString('de-DE', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }) + ' €'; }
  // Haushalt der Akte, nur wenn er dort bestätigt ist; sonst null
  function haushaltAkte(a, heute) {
    var A = typeof window !== 'undefined' ? window.Akte : null, da = !!a && Array.isArray(a.personen) && !!a.gesehen && a.gesehen.haushalt != null && (!A || !A.bestaetigt || A.bestaetigt(a, 'haushalt', heute)); if (!da) return null;
    var n = function (r) { return a.personen.filter(function (p) { return p && p.rolle === r; }); }, k = n('kind'); return { erwachsene: 1 + n('partner').length, kinder: k.length, imCheck: k.filter(function (p) { var x = alter(p.geb, heute); return x === null || x < 25; }).length, andere: n('andere').length };
  }
  function haushaltText(h) { return [(h.erwachsene > 1 ? h.erwachsene + ' Erwachsene' : '1 erwachsene Person'), h.kinder ? kinderText(h.kinder) : '', h.andere ? (h.andere === 1 ? '1 weitere Person' : h.andere + ' weitere Personen') : ''].filter(Boolean).join(', '); }
  // Miete der Akte mit allem (so fragt der Check); null, solange ein Teil fehlt oder die Wohnung geteilt wird
  function mieteAkte(a, h) {
    if (a.wohnen !== 'miete' || (h && h.andere)) return null; if (a.pauschal === 'ja') return zahl(a.pauschalmiete); if (a.pauschal !== 'nein') return null;
    var l = [a.grundmiete, a.nebenkosten, a.heizkosten]; if (a.sonstigeKosten === 'ja') l.push(a.sonstigerBetrag); l = l.map(zahl); return l.indexOf(null) >= 0 ? null : l.reduce(function (x, y) { return x + y; }, 0);
  }
  // Was passt nicht zusammen? [{ was, check, akte }]; nur dieselbe Tatsache, nie Fehlendes. a = Akte, s = Angaben im Check
  function abgleich(a, s, heute) {
    var l = [], h = haushaltAkte(a, heute), dazu = function (was, c, k) { l.push({ was: was, check: c, akte: k }); }; if (!a || !s) return l;
    if (h) {
      var e = s.adults === 2 ? 2 : 1, k = Math.max(0, s.kids | 0) + Math.max(0, s.young | 0); if (e !== h.erwachsene) dazu('Erwachsene', String(e), String(h.erwachsene)); if (k !== h.imCheck) dazu('Kinder', kinderText(k), kinderText(h.imCheck));
      if (!s.hhAndere && h.andere) dazu('Weitere Personen', 'niemand', String(h.andere));
    }
    // Im Check heißt „Zur Miete“ leer (wohnart ''), „Niemand sonst“ auch (hhAndere ''); sonst eigentum bzw. wg/verwandte (src/schritte.js)
    var eigen = s.wohnart === 'eigentum'; if ((a.wohnen === 'eigentum' && !eigen) || (a.wohnen === 'miete' && eigen)) dazu('Wohnen', eigen ? 'Eigentum' : 'zur Miete', eigen ? 'zur Miete' : 'Eigentum');
    var m = mieteAkte(a, h), c = zahl(s.miete); if (!eigen && m !== null && Math.abs(m - (c || 0)) >= 1) dazu('Miete im Monat mit allem', c === null ? 'keine Angabe' : euro(c), euro(m));
    if (a.wohnen === 'keine' && c > 0) dazu('Kosten für das Wohnen im Monat', euro(c), 'keine');
    var geld = Array.isArray(s.einkommen) ? s.einkommen : ['1', '1b', '2', '2b'].map(function (x) { return { p: +x.charAt(0), art: s['ek' + x + 'Art'], b: s['ek' + x + 'Brutto'], n: s['ek' + x + 'Netto'] }; }), // Felder im Check: ek1…, ek1b…, ek2…, ek2b…
      arbeitet = function (p) { return geld.some(function (x) { return x && (Number(x.p) === 2 ? 2 : 1) === p && (x.art === 'lohn' || x.art === 'selbst') && ((zahl(x.b) || 0) > 0 || (zahl(x.n) || 0) > 0); }); };
    (h ? a.personen : []).forEach(function (p, i) { var nr = !i ? 1 : p.rolle === 'partner' && s.adults === 2 ? 2 : 0; if (!nr || (p.arbeit !== 'ja' && p.arbeit !== 'nein')) return; var ist = arbeitet(nr), soll = p.arbeit === 'ja' || (p.jn || {}).selbstJetzt === 'ja'; if (ist !== soll) dazu('Arbeit' + (p.vor ? ' (' + p.vor + ')' : ''), ist ? 'arbeitet' : 'keine Arbeit', soll ? 'arbeitet' : 'keine Arbeit'); });
    return l;
  }
  // Fristen ohne Erledigtes: Abgelaufenes heißt „abgelaufen“, nie „nächste“ (Prüfer-Fund M2). l = [{ bis }], datum(tag) → Text
  function fristText(l, heute, datum) {
    var mit = l.filter(function (x) { return x.bis; }).map(function (x) { return x.bis; }).sort(), alt = mit.filter(function (x) { return x < heute; }), neu = mit.filter(function (x) { return x >= heute; })[0], ohne = l.length - mit.length;
    return { alt: !alt.length ? '' : (alt.length === 1 ? 'Frist abgelaufen seit ' : alt.length + ' Fristen abgelaufen, die älteste seit ') + datum(alt[0]), neu: neu ? 'nächste Frist ' + datum(neu) : ohne ? (ohne === 1 ? 'eine Frist' : ohne + ' Fristen') + ' ohne Datum' : alt.length ? 'keine weitere Frist' : 'keine Frist eingetragen' };
  }
  function akteLesen() { if (platz && platzFall === (ctx.fall() || {}).id && platz.meins()) return platz.akte; try { return JSON.parse(ctx.lesen('lotse.akte') || 'null'); } catch (e) { return null; } }
  function abweichungen() { return abgleich(akteLesen(), ctx.check(), ctx.heute()); }

  function themaVon(z) { if (z.stand) return 'stand'; for (var k in ZU) if ((' ' + ZU[k] + ' ').indexOf(' ' + z.seite + ' ') >= 0) return k; return 'antrag'; }
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function knopf(cls, text, fn, id) { var b = el('button', cls, text); b.type = 'button'; if (id) b.id = id; b.addEventListener('click', fn); return b; }
  function weit() { if (!breit && window.matchMedia) breit = window.matchMedia('(min-width: 1024px)'); return !!breit && breit.matches; } // ohne matchMedia: einfache Ansicht
  function mitModul(fn) { var a = window.AntragswegApp; if (!a) return; if (a.lader) a.laden(function (x) { if (x) fn(x); }); else fn(a); }
  function fokusAuf(e) { if (!e) return; try { e.focus({ preventScroll: true }); } catch (x) { e.focus(); } }
  // Pfeiltasten in Reitern, Themen und Tabellen; Pos1 und Ende springen an den Rand
  function pfeile(e, l, vor, nach) {
    var i = l.indexOf(document.activeElement), j = e.key === vor ? i - 1 : e.key === nach ? i + 1 : e.key === 'Home' ? 0 : e.key === 'End' ? l.length - 1 : -2; if (i < 0 || j === -2) return;
    e.preventDefault(); if (!l[j]) return; l.forEach(function (x) { if (x.hasAttribute('tabindex')) x.tabIndex = x === l[j] ? 0 : -1; }); l[j].focus();
  }

  // ---------- Hülle ----------
  // Welcher Reiter gehört zu dem, was gerade zu sehen ist? '' = kein Arbeitsplatz (Start, Einstellungen)
  // „Beratung abschließen“ (src/stat-beratung.js) steht im selben Rahmen: Kopf und Reiter des Falls bleiben, gleich aus welcher Ansicht
  function abschluss() { return !!(window.StatBeratung && StatBeratung.imRahmen && StatBeratung.imRahmen()); }
  function sicht() {
    if (abschluss()) return 'abschluss'; var a = ctx.ansicht(); if (a === 'leistungen') return 'ergebnis'; if (/^pflege/.test(a)) return 'pflege'; if (a === 'briefe') return 'briefe'; if (a !== 'ordner') return '';
    var sub = ctx.unterseite(); if (sub === 'fristen') return 'fristen'; if (sub === 'antraege') return 'antragsliste'; return sub || eigenerOrdner ? 'ordner' : tab;
  }
  function an() { return !!ctx && ctx.an() && weit() && !!ctx.fall(); }
  // Werte vom Papier noch nicht übernommen: erst einmal stehen bleiben (AntragswegApp.bleibt)
  function bleibt() { var a = window.AntragswegApp; var k = window.Kontoauszug; return !!((a && a.bleibt && a.bleibt()) || (k && k.bleibt && k.bleibt())); } // Kontoauszug: gefundene, nicht übernommene Beträge (Prüfer 26.12.2026)
  function zu() { if (gespraechZu) gespraechZu(); platz = null; platzFall = ''; offenKey = ''; var a = window.AntragswegApp; if (a && a.platzZu) a.platzZu(); }
  // Nur bei echter Änderung setzen: Auch gleiches Setzen meldet der Beobachter, das ergäbe eine Endlosschleife
  function klasse(n, ein) { var l = $('app').classList; if (l.contains(n) !== ein) l[ein ? 'add' : 'remove'](n); }
  function leeren() { ['apKopf', 'apFlaeche'].forEach(function (id) { var b = $(id); if (b && (b.firstChild || !b.hidden)) { b.textContent = ''; b.hidden = true; } }); klasse('ap-an', false); klasse('ap-spricht', false); klasse('ap-flaeche', false); if (warSicht) zu(); warSicht = ''; kopfStand = ''; }
  // Nach jedem Wechsel (Ansicht, Unterseite, Blatt, Fall, Breite) einmal neu, gesammelt
  function planen() { if (planung) return; planung = setTimeout(function () { planung = null; zeichnen(); }, 0); }
  function zeichnen() {
    var app = $('app'); if (!ctx || !app || !$('apKopf')) return;
    if (an() && ctx.fall().id !== tabFall) { if (tabFall && tab !== 'angaben') { tab = 'angaben'; warSicht = ''; } tabFall = ctx.fall().id; } // Der nächste Fall beginnt bei „Angaben“, nicht beim Reiter des vorigen (Fund 27.12.2026, Test [ap-reiter-fall])
    var s = an() ? sicht() : ''; if (einlesen && ctx.ansicht() === 'start') einlesen = eigenerOrdner = false; /* erst auf der Fallliste: Sonst führte „Zurück“ aus Ergebnis oder Briefen in den Reiter „Angaben“ statt in den Ordner (Fund 28.12.2026, Test [klick-ziele]) */ if (!s) { vorher = null; leeren(); return; }
    if (vorher) { if (s === vorher.r) vorher.da = true; else if (vorher.da) vorher = null; } // woanders hingegangen: gilt nicht mehr
    var f = ctx.fall(), flaeche = s === 'angaben' || s === 'antraege', b = $('apFlaeche'); if (platzFall && platzFall !== f.id) { zu(); thema = ''; spaeter = {}; }
    if (sprachFall && sprachFall !== f.id && spricht() && ctx.gespraech.lang() !== 'de') { sprachFall = f.id; ctx.gespraech.setze('de'); planen(); return; } sprachFall = f.id; // Gesprächssprache gehört zum Fall: Der nächste beginnt deutsch
    var gl = spricht() + ctx.gespraech.lang(); if (warLang !== gl) { warLang = gl; if (warSicht) { zu(); warSicht = ''; } } // Gesprächssprache gewechselt: Fläche neu, Angefangenes bleibt als Entwurf
    klasse('ap-spricht', spricht()); klasse('ap-an', true); klasse('ap-flaeche', flaeche); if (app.classList.contains('pm')) { kopf(s, f); platz = null; platzFall = ''; warSicht = 'blatt'; return; } // Blatt offen (Antrag, Mappe): Kopf und Fläche ruhen
    kopf(s, f); var neu = warSicht !== s + f.id; warSicht = s + f.id; if (!flaeche) { if (!b.hidden) { b.textContent = ''; b.hidden = true; zu(); } return; }
    if (!neu && platz && platz.meins()) return; // steht schon: angefangene Eingaben nicht überschreiben
    b.hidden = false; aufbauen(s, true);
  }
  function kopf(s, f) {
    var k = $('apKopf'), fokus = document.activeElement && k.contains(document.activeElement) ? document.activeElement.id : '', z = el('div', 'pc-kopfzeile'), ha = haushaltAkte(akteLesen(), ctx.heute()), hc = ctx.haushalt(), h = ha ? haushaltText(ha) + (ctx.ort() ? ' · ' + ctx.ort() : '') : hc ? hc + (ctx.ort() ? ' · ' + ctx.ort() : '') + ' (laut Check)' : '', fr = fristText(ctx.fristen(), ctx.heute(), ctx.datum), neu, ende; ende = !!(window.StatBeratung && StatBeratung.an()); neu = [s, f.id, f.name, h, fr.alt, fr.neu, ende, ctx.gespraech.lang()].join('|'); if (neu === kopfStand && k.firstChild) return; kopfStand = neu; k.hidden = false; k.textContent = ''; k.lang = 'de'; k.dir = 'ltr';
    z.appendChild(knopf('pc-link', '← Alle Fälle', function () { if (bleibt()) return; if (ctx.blattZu) ctx.blattZu(); ctx.gehe('start'); }, 'apZurueck')); z.appendChild(el('h2', 'pc-titel', (/^fall\b/i.test(f.name) ? '' : 'Fall ') + f.name)); var inf = el('p', 'pc-info', h ? h + ' · ' : ''); if (fr.alt) { inf.appendChild(el('span', 'pc-abgelaufen', fr.alt)); inf.appendChild(document.createTextNode(' · ')); } inf.appendChild(document.createTextNode(fr.neu)); z.appendChild(inf);
    z.appendChild(sprachwahl()); z.appendChild(knopf('pc-knopf', 'Mit Klient ansehen', function () { if (bleibt()) return; if (ctx.blattZu) ctx.blattZu(); ctx.gehe('klient'); }, 'apKlient')); if (ende) { var eb = knopf('pc-knopf', 'Beratung abschließen', function () { if (bleibt()) return; if (ctx.blattZu && s !== 'abschluss') ctx.blattZu(); StatBeratung.oeffnen('apEnde'); }, 'apEnde'); if (s === 'abschluss') eb.setAttribute('aria-current', 'page'); z.appendChild(eb); } k.appendChild(z);
    var n = el('nav', 'pc-reiter'); n.setAttribute('aria-label', 'Bereiche des Falls');
    REITER.forEach(function (r) { var b = knopf('pc-reiter-k', r[1], function () { if (!bleibt()) waehlen(r[0]); }, 'apR-' + r[0]); if (r[0] === s || (s === 'antragsliste' && r[0] === 'antraege')) b.setAttribute('aria-current', 'page'); n.appendChild(b); });
    n.addEventListener('keydown', function (e) { pfeile(e, [].slice.call(n.children), 'ArrowLeft', 'ArrowRight'); }); k.appendChild(n); if (fokus) fokusAuf($(fokus));
  }
  // ---------- Gespräch in zwei Sprachen (Prüfung PC-Ansicht 26.12.2026): links die Sprache der Ratsuchenden, rechts Deutsch ----------
  var sprachFall = '';
  function spricht() { return !!ctx.gespraech && ctx.gespraech.an(); }
  function sprachwahl() {
    var w = el('div', 'pc-sprache'), l = el('label', '', 'Gespräch auf'), s = el('select'); s.id = 'apSprache'; l.htmlFor = s.id; ctx.gespraech.liste().forEach(function (x) { var o = new Option(x[1], x[0]); o.lang = x[0]; s.appendChild(o); }); 
    var fremd = !spricht() && ctx.gespraech.lang() !== 'de', ist = fremd ? '' : ctx.gespraech.lang(); // App fremdsprachig, aber einspaltig: noch keine Gesprächssprache gewählt
    if (fremd) s.insertBefore(new Option('Bitte wählen', ''), s.firstChild); s.value = ist; s.addEventListener('change', function () { if (!s.value) return; if (bleibt()) { s.value = ist; return; } ctx.gespraech.setze(s.value); planen(); }); w.appendChild(l); w.appendChild(s); return w;
  }
  function zweiKoepfe(w) { var a = el('p', 'pc-zs-kopf', ctx.gespraech.t('kb.gs.links')), b = el('p', 'pc-zs-kopf', 'Deutsch'); a.lang = ctx.gespraech.lang(); a.dir = ctx.gespraech.rtl() ? 'rtl' : 'ltr'; w.appendChild(a); w.appendChild(b); }
  // Links wird geantwortet, rechts steht dasselbe auf Deutsch zum Mitlesen. Gibt es keine Übersetzung, bleibt die Seite einspaltig deutsch
  function nebeneinander(m) {
    var w = el('div', 'pc-zs'), re = el('div', 'pc-zs-r'), S = window.AntragSprache, l = ctx.gespraech.lang(), k = kasten, ende = null, uhr = null, obs = null, aus = false; m.appendChild(w); if (!S) { w.appendChild(k); return; }
    zweiKoepfe(w); w.appendChild(k); w.appendChild(re); if (gespraechZu) gespraechZu();
    var male = function () { uhr = null; if (aus || !k.isConnected) return; re.textContent = ''; re.appendChild(S.kopie(k)); }, bald = function () { if (!uhr) uhr = setTimeout(male, 30); };
    gespraechZu = function () { aus = true; gespraechZu = null; clearTimeout(uhr); if (obs) obs.disconnect(); if (ende) ende(); k.removeEventListener('input', bald); k.removeEventListener('change', bald); };
    S.laden(l, function (ok) { if (aus) return; if (!ok) { w.classList.add('pc-zs-ohne'); return; } ende = S.anzeigen(k, l, function () { return S.eigene([(platz || {}).akte || {}]); }); obs = new MutationObserver(bald); obs.observe(k, { childList: true, subtree: true, characterData: true, attributes: true }); k.addEventListener('input', bald); k.addEventListener('change', bald); male(); });
  }
  // „← Zurück“ oben in Fristen, Pflege und Briefe führt in den Fall: zum Reiter, aus dem man kam. Wer anders dorthin kam (Karte im Ordner, Kurzzugriff auf der Fallliste), geht den normalen Weg zurück (28.12.2026, Test [ap-zurueck])
  var vorher = null; // { fall, von, r, da: dort angekommen }
  function hoch() {
    if (!an() || $('app').classList.contains('pm')) return false; var s = sicht(), p = window.Navigation.pfad(), v = vorher; if (!(s === 'fristen' || (s === 'pflege' && p === 'pflegestart') || (s === 'briefe' && p === 'briefe'))) return false;
    if (!v || v.fall !== ctx.fall().id || v.r !== s) return false;
    waehlen(v.von); vorher = /^(fristen|pflege|briefe)$/.test(v.von) ? { fall: v.fall, von: 'angaben', r: v.von } : null; return true; // kein Kreis: Das nächste „Zurück“ führt zu „Angaben“
  }
  function waehlen(r) {
    var jetzt = sicht(); if (jetzt === 'antragsliste') jetzt = 'antraege'; vorher = jetzt && jetzt !== 'abschluss' && jetzt !== r ? { fall: ctx.fall().id, von: jetzt, r: r } : null;
    if (ctx.blattZu && $('app').classList.contains('pm')) ctx.blattZu(); zu(); warSicht = ''; if (r === 'angaben' || r === 'antraege') { tab = r; eigenerOrdner = false; ctx.gehe('flaeche'); } else { eigenerOrdner = r === 'ordner'; ctx.gehe(r); } planen();
  }

  // ---------- Fläche: Angaben oder Anträge ----------
  function gewaehlt(A) { var a = null; try { a = JSON.parse(ctx.lesen('lotse.akte') || 'null'); } catch (e) { a = null; } var l = ((a && a.fallAntraege) || []).concat(ctx.antraege().map(function (x) { return x.id; })); return l.filter(function (x, i) { return A.tabelleKann(x) && l.indexOf(x) === i; }); }
  function aufbauen(s, fokus) {
    var b = $('apFlaeche'), id = ctx.fall().id; b.lang = 'de'; b.dir = 'ltr'; b.textContent = ''; b.appendChild(el('p', 'pc-info', 'Wird geladen …'));
    mitModul(function (A) {
      var f = ctx.fall(); if (!an() || sicht() !== s || !f || f.id !== id || $('app').classList.contains('pm')) return;
      kasten = el('div', 'aw af'); platz = A.platz(kasten, gewaehlt(A), nachSeite); platzFall = id; if (!platz) return;
      if (s === 'angaben') angaben(fokus); else antraege(A, fokus);
    });
  }

  // ---------- Angaben ----------
  // Eine Fragen-Seite ist fertig („Weiter“) oder verschoben („Später“): Steht die Frage noch offen, war es „Später“
  function kopfNeu() { var f = an() ? ctx.fall() : null; if (f && sicht()) kopf(sicht(), f); }
  function nachSeite() { kopfNeu(); if (tab !== 'angaben' || !platz) return; var k = offenKey; offenKey = ''; if (k && Antragsfragen.zeilen().some(function (z) { return z.key === k && z.offen; })) spaeter[k] = true; angaben(true); }
  // Offene Frage zuerst, darunter die Tabelle; ist nichts offen, steht die Tabelle oben
  function angaben(fokus) {
    if (!an() || !platz || !platz.meins()) { leeren(); planen(); return; } // Lizenz abgelaufen, Fall gewechselt: nichts mehr zeichnen
    var b = $('apFlaeche'), l = Antragsfragen.zeilen(), hh = Antragsfragen.haushaltOffen(), zahl = {}, da = { personen: true, konto: !hh }; b.textContent = ''; b.className = 'pc-spalten pc-drei';
    l.forEach(function (z) { var t = themaVon(z); da[t] = true; if (z.offen && !z.hinweis) zahl[t] = (zahl[t] || 0) + 1; }); if (hh) zahl.personen = 1; if (!da[thema]) thema = 'personen';
    b.appendChild(themen(da, zahl)); var m = el('div', 'pc-mitte'), h = el('h2', 'pc-h2', THEMEN.filter(function (t) { return t[0] === thema; })[0][1]), kz = el('div', 'pc-zeile'); h.tabIndex = -1; h.id = 'apH'; kz.appendChild(h); m.appendChild(kz);
    if (thema === 'personen' && !hh) kz.appendChild(knopf('pc-knopf', 'Personen ändern', function () { offenKey = ''; Antragsfragen.gehe('haushalt'); hin(); }, 'apPersonen'));
    var mein = l.filter(function (z) { return themaVon(z) === thema; }); var offen = !hh && thema !== 'konto' ? mein.filter(function (z) { return z.offen && !z.hinweis && !spaeter[z.key]; })[0] : null, tb = thema !== 'konto' && mein.length ? tabelle(mein) : null; if (tb && !offen) m.appendChild(tb);
    if (!platz.ids.length && !hh) { var p = el('div', 'pc-hinweis'); p.appendChild(el('p', '', 'Noch kein Antrag für diesen Fall gewählt. Danach stehen hier die passenden Fragen.')); p.appendChild(knopf('pc-knopf', 'Antrag wählen', function () { waehlen('antraege'); })); m.appendChild(p); }
    kasten.textContent = ''; if (gespraechZu) gespraechZu(); if (spricht()) { b.className = 'pc-spalten pc-zwei'; nebeneinander(m); } else m.appendChild(kasten); if (tb && offen) { m.appendChild(tb); } b.appendChild(m); if (!spricht()) b.appendChild(moeglich()); // Im Gespräch liest die Klientin mit: Notiz und Einschätzung bleiben weg
    if (thema === 'konto') { platz.konto(); if (fokus) hin(); return; } if (hh) { Antragsfragen.gehe('haushalt'); if (fokus) hin(); return; }
    if (offen) { offenKey = offen.key; Antragsfragen.bearbeiten(offen.key); } else fertigZeile(zahl, da); if (fokus) fokusAuf(h);
  }
  function themen(da, zahl) {
    var links = el('nav', 'pc-links'); links.setAttribute('aria-label', 'Themen');
    THEMEN.forEach(function (t) {
      if (!da[t[0]]) return; var n = zahl[t[0]], konto = t[0] === 'konto', gut = konto ? platz.kontoDa() : !n, x = knopf('pc-thema', null, function () { thema = t[0]; offenKey = ''; angaben(true); }, 'apT-' + t[0]);
      x.appendChild(el('span', 'pc-thema-t', t[1])); x.appendChild(el('span', gut ? 'pc-gut' : 'pc-offen', konto ? (gut ? 'da' : 'offen') : n ? n + ' offen' : 'fertig')); if (t[0] === thema) x.setAttribute('aria-current', 'true'); links.appendChild(x);
    });
    links.addEventListener('keydown', function (e) { pfeile(e, [].slice.call(links.querySelectorAll('.pc-thema')), 'ArrowUp', 'ArrowDown'); }); links.appendChild(el('p', 'pc-klein', 'Einmal erfasst, gilt für alle Anträge dieses Falls.')); return links;
  }
  // Nur rollen, wenn die Überschrift nicht ganz zu sehen ist (verdeckt vom festen Fallkopf oder unterhalb des Fensters); sonst sprang die Seite beim Öffnen um 26 px (Fund 27.12.2026, Test [ap-ruhig])
  function hin() {
    var h = kasten.querySelector('h2'), k = $('apKopf'), r; if (!h) return; fokusAuf(h); r = h.getBoundingClientRect(); if (r.top >= Math.max(0, k ? k.getBoundingClientRect().bottom : 0) && r.bottom <= window.innerHeight) return;
    try { h.scrollIntoView({ block: 'nearest' }); } catch (e) { /* ohne Fenster */ }
  }
  function fertigZeile(zahl, da) {
    if (!platz.ids.length) return; var z = el('div', 'pc-zeile'), n = zahl[thema], w = THEMEN.filter(function (t) { return t[0] !== thema && da[t[0]] && zahl[t[0]]; })[0];
    z.appendChild(el('p', '', n ? 'Verschoben: ' + (n === 1 ? 'Eine Frage ist' : n + ' Fragen sind') + ' noch offen.' : 'Hier ist alles beantwortet.')); if (n) z.appendChild(knopf('pc-knopf', 'Jetzt beantworten', function () { spaeter = {}; angaben(true); }, 'apJetzt'));
    if (w) z.appendChild(knopf('pc-knopf pc-haupt', 'Weiter zu „' + w[1] + '“', function () { thema = w[0]; angaben(true); }, 'apWeiter')); else if (!n) z.appendChild(knopf('pc-knopf pc-haupt', 'Zu den Anträgen', function () { waehlen('antraege'); }, 'apWeiter')); kasten.appendChild(z);
  }
  function tafel(spalten) {
    var w = el('div', 'pc-tabelle-w'), t = el('table', 'pc-tabelle'), kh = el('thead'), tr = el('tr'), kb = el('tbody'); spalten.forEach(function (x) { var th = el('th', '', x); th.scope = 'col'; if (!x) th.setAttribute('aria-label', 'Aktion'); tr.appendChild(th); }); kh.appendChild(tr); t.appendChild(kh); t.appendChild(kb); w.appendChild(t);
    t.addEventListener('keydown', function (e) { pfeile(e, [].slice.call(kb.querySelectorAll('button')), 'ArrowUp', 'ArrowDown'); }); return { w: w, kb: kb };
  }
  // Beantwortetes steht offen da, noch Offenes zugeklappt mit Zahl (Vorgabe Übersichtlichkeit 25.12.2026)
  function tabelle(l) {
    var w = el('div', 'pc-angaben'), da = l.filter(function (z) { return !z.offen; }), auf = l.filter(function (z) { return z.offen; });
    if (da.length) { w.appendChild(el('h3', 'pc-h3', 'Beantwortet')); w.appendChild(tabelleVon(da)); }
    if (auf.length) { var d = el('details', 'pc-mehr'); d.id = 'apOffen'; d.appendChild(el('summary', '', auf.length + ' noch offen')); d.appendChild(tabelleVon(auf)); w.appendChild(d); } return w;
  }
  function tabelleVon(l) {
    var t = tafel(['Person', 'Angabe', 'Antwort', '']), rang = {}, vorher = null, erster = true; l.forEach(function (z) { rang[z.wer] = z.ziel == null ? 999 : z.ziel < 0 ? 998 : z.ziel; });
    l.map(function (z, i) { return [z, i]; }).sort(function (x, y) { return rang[x[0].wer] - rang[y[0].wer] || x[1] - y[1]; }).forEach(function (x) {
      var z = x[0], tr = el('tr'), th = el('th', z.wer === vorher ? 'pc-gleich' : '', z.wer), td = el('td'), tk = el('td', 'pc-rechtsb'), was = z.stand ? 'Angaben noch aktuell?' : z.frage; th.scope = 'row'; vorher = z.wer; tr.appendChild(th); tr.appendChild(el('td', '', was));
      if (z.offen) { td.appendChild(el('span', 'pc-offen', z.hinweis ? 'Hinweis' : z.wert ? z.wert + ' (bitte prüfen)' : 'noch offen')); if (z.grund) td.appendChild(el('span', 'pc-klein', z.grund)); } else td.textContent = z.wert || 'nicht ausgefüllt'; tr.appendChild(td);
      var kn = knopf('pc-link', z.offen ? 'Beantworten' : 'Ändern', function () { offenKey = z.offen ? z.key : ''; delete spaeter[z.key]; Antragsfragen.bearbeiten(z.key); hin(); }); kn.setAttribute('aria-label', (z.offen ? 'Beantworten: ' : 'Ändern: ') + z.wer + ', ' + was); kn.tabIndex = erster ? 0 : -1; erster = false; tk.appendChild(kn); tr.appendChild(tk); t.kb.appendChild(tr);
    });
    return t.w;
  }

  // ---------- Rechte Spalte ----------
  function nachgerechnet() { return ctx.nachgerechnet ? ctx.nachgerechnet(akteLesen()) : null; }
  function moeglich() {
    var r = el('aside', 'pc-rechts'), live = nachgerechnet(), e = live || ctx.ergebnis(), weg = e && !live ? abweichungen() : [], ul = el('ul', 'pc-liste'), nein = []; r.id = 'apMoeglich'; r.setAttribute('aria-label', 'Was möglich ist'); r.appendChild(el('h3', 'pc-h3', 'Was möglich ist'));
    if (weg.length) {
      var wa = el('div', 'pc-warn'), wl = el('ul'); wa.id = 'apAbweichung'; wa.appendChild(el('p', 'pc-fett', 'Der Check passt nicht mehr zu den Angaben.')); weg.forEach(function (x) { wl.appendChild(el('li', '', x.was + ': dort ' + x.check + ', hier ' + x.akte)); }); wa.appendChild(wl);
      wa.appendChild(el('p', '', 'Die Liste unten gilt für die alten Angaben.')); wa.appendChild(knopf('pc-knopf', 'Check anpassen', function () { waehlen('ergebnis'); }, 'apCheckNeu')); r.appendChild(wa);
    }
    if (!e) { r.appendChild(el('p', '', 'Für diesen Fall gibt es noch keinen Leistungs-Check.')); r.appendChild(knopf('pc-knopf', 'Leistungs-Check starten', function () { waehlen('ergebnis'); })); r.appendChild(notiz()); return r; }
    e.forEach(function (x) { if (!STUFE[x.stufe] || x.neben) return; if (x.stufe === 'nein') { nein.push(x); return; } var li = el('li'), z = el('div', 'pc-zeile'); z.appendChild(el('b', '', x.name)); z.appendChild(el('span', STUFE[x.stufe][1], STUFE[x.stufe][0])); li.appendChild(z); if (/\d/.test(x.betrag)) li.appendChild(el('span', 'pc-klein', x.betrag)); ul.appendChild(li); });
    r.appendChild(ul.firstChild ? ul : el('p', '', 'Nach dem Check zurzeit nichts wahrscheinlich oder möglich.'));
    if (nein.length) { var d = el('details', 'pc-mehr'), u2 = el('ul', 'pc-liste'); d.appendChild(el('summary', '', 'Eher nicht: ' + nein.length)); nein.forEach(function (x) { u2.appendChild(el('li', '', x.name)); }); d.appendChild(u2); r.appendChild(d); }
    r.appendChild(el('p', 'pc-klein', live ? 'Neu gerechnet mit den Angaben dieses Falls. Was dort noch fehlt, kommt aus dem Check. Übernehmen: unter „Ergebnis“.' : 'Aus dem Leistungs-Check. Änderungen unter „Angaben“ ändern den Check nicht von selbst.')); r.appendChild(knopf('pc-link', 'Check und Einzelheiten öffnen', function () { waehlen('ergebnis'); })); r.appendChild(notiz()); return r;
  }
  // Kurze Notiz: bleibt auf dem Gerät, steht in keinem Antrag, keinem Blatt und keiner Weitergabe
  function notiz() {
    var w = el('div', 'pc-notiz'), l = el('label', '', 'Notiz zum Fall'), t = el('textarea'), h = el('p', 'pc-klein', 'Bleibt auf diesem Gerät. Steht nie im Antrag und wird nicht weitergegeben.'), m = el('p', 'pc-klein'); m.setAttribute('role', 'status');
    t.id = 'apNotiz'; l.htmlFor = t.id; h.id = 'apNotizT'; t.setAttribute('aria-describedby', h.id); t.rows = 4; t.maxLength = 2000; t.value = ctx.lesen('lotse.fallnotiz') || ''; notizFall = (ctx.fall() || {}).id;
    t.addEventListener('input', function () { var j = ctx.fall(); if (!ctx.an() || !j || j.id !== notizFall) return; m.textContent = ctx.schreiben('lotse.fallnotiz', t.value.trim() ? t.value : null) === false ? 'Die Notiz ließ sich nicht speichern.' : ''; });
    [l, t, h, m].forEach(function (x) { w.appendChild(x); }); return w;
  }

  // ---------- Anträge ----------
  // Unterlagen und nächste Schritte, je Zeile in beiden Sprachen
  function zweisprachigeListen(sp, un, sch, nur) {
    var l = ctx.gespraech.lang(), r = ctx.gespraech.rtl() ? 'rtl' : 'ltr', uu = ctx.unterlagenUe().filter(nur), su = ctx.schritteUe().filter(nur); sp.className = 'pc-zs pc-zs-listen'; if (!un.length && !sch.length) return; zweiKoepfe(sp);
    var zelle = function (e, ue) { if (ue) { e.lang = l; e.dir = r; } sp.appendChild(e); }, bau = function (x) { var d = el('div'); d.appendChild(el('p', 'pc-fett', x.name)); var u = el('ul'); x.items.forEach(function (i) { u.appendChild(el('li', '', i)); }); d.appendChild(u); return d; }, da = function (liste, id) { return liste.filter(function (y) { return y.id === id; })[0]; };
    if (un.length) { zelle(el('h3', 'pc-h3', ctx.gespraech.t('kb.teil.unterlagen')), true); zelle(el('h3', 'pc-h3', 'Unterlagen, die noch fehlen')); } un.forEach(function (x) { zelle(bau(da(uu, x.id) || x), !!da(uu, x.id)); zelle(bau(x)); });
    if (sch.length) { zelle(el('h3', 'pc-h3', ctx.gespraech.t('eb.col.schritt')), true); zelle(el('h3', 'pc-h3', 'Nächste Schritte')); } sch.forEach(function (x) { var y = da(su, x.id); zelle(el('p', '', (y || x).text), !!y); zelle(el('p', '', x.text)); });
  }
  function doppelt(id, hier) { return (id === 'hlu' && hier.indexOf('gsa') >= 0) || (id === 'bab' && hier.indexOf('bafoeg') >= 0); } // derselbe Antrag
  function antraege(A, fokus) {
    if (!an() || !platz || !platz.meins()) { leeren(); planen(); return; }
    var b = $('apFlaeche'), m = el('div', 'pc-mitte'), h = el('h2', 'pc-h2', 'Anträge für diesen Fall'), status = {}, hier = platz.ids.slice(), hh = Antragsfragen.haushaltOffen(), t = tafel(['Antrag', 'Stand', 'Was noch fehlt', '']); b.textContent = ''; b.className = 'pc-spalten pc-zwei'; h.tabIndex = -1; h.id = 'apH'; m.appendChild(h);
    ctx.antraege().forEach(function (x) { status[x.id] = x.text; if (hier.indexOf(x.id) < 0) hier.push(x.id); }); hier = hier.filter(function (x) { return !doppelt(x, hier); });
    if (hier.some(A.kann) && A.formulare) { var fz = el('div', 'pc-zeile'); fz.appendChild(knopf('pc-knopf', ctx.t ? ctx.t('ant.formulare') : 'Formulare jetzt ansehen', function () { A.formulare(hier.filter(A.kann)); }, 'apFormulare')); m.appendChild(fz); }
    // Nur Aufgenommenes ohne Eintrag in „Meine Anträge“ lässt sich hier entfernen; Antworten bleiben in der Akte (Prüfer-Fund M4)
    var gleich = function (x, id) { return x === id || (id === 'gsa' && x === 'hlu') || (id === 'bafoeg' && x === 'bab'); }, eigen = function (id) { return (platz.akte.fallAntraege || []).some(function (x) { return gleich(x, id); }) && !Object.keys(status).some(function (x) { return gleich(x, id); }); };
    var entfernen = function (id) { var vor = (platz.akte.fallAntraege || []).slice(); platz.akte.fallAntraege = vor.filter(function (x) { return !gleich(x, id); }); platz.speichern(); entfernt = { fall: ctx.fall().id, id: id, vor: vor }; aufbauen('antraege', true); };
    var zeile = function (id, stand, cls, fehlt, text, haupt, fn) { var tr = el('tr'), th = el('th', '', ctx.name(id)), td = el('td'), k = el('td', 'pc-rechtsb'), kn = knopf('pc-knopf' + (haupt ? ' pc-haupt' : ''), text, fn, 'apA-' + id); th.scope = 'row'; kn.setAttribute('aria-label', text + ': ' + ctx.name(id)); td.appendChild(el('span', cls, stand)); k.appendChild(kn); if (eigen(id)) { var weg = knopf('pc-link', 'Entfernen', function () { entfernen(id); }, 'apX-' + id); weg.setAttribute('aria-label', 'Entfernen: ' + ctx.name(id)); k.appendChild(weg); } [th, td, el('td', '', fehlt), k].forEach(function (x) { tr.appendChild(x); }); t.kb.appendChild(tr); };
    hier.forEach(function (id) {
      var st = status[id] || (id === 'gsa' && status.hlu) || (id === 'bafoeg' && status.bab) || ''; if (!A.kann(id)) { zeile(id, st, 'pc-grau', 'Kein automatisches Ausfüllen', 'Ansehen', false, function () { ctx.gehe('antragsliste'); }); return; }
      if (!A.tabelleKann(id)) { zeile(id, st || 'eigener Ablauf', 'pc-grau', 'Die Fragen stehen im Antrag selbst', 'Ausfüllen', false, function () { A.oeffnen(id); }); return; }
      var s = hh ? { offen: 1, ende: '' } : Antragsfragen.antragStand(platz.tabelle(id)), n = hh ? 'Personen noch offen' : s.offen === 1 ? '1 Frage offen' : s.offen + ' Fragen offen';
      if (s.ende) zeile(id, 'passt zurzeit nicht', 'pc-grau', s.ende, 'Ansehen', false, function () { A.oeffnen(id); });
      else if (s.offen) zeile(id, (st && st !== 'Vorbereitet' ? st + ', ' : '') + n, 'pc-offen', 'Fragen unter „Angaben“', 'Beantworten', false, function () { waehlen('angaben'); });
      else if (A.veraltet(id) && (!st || st === 'Vorbereitet')) zeile(id, 'Angaben geändert', 'pc-offen', 'Formulare neu erstellen', 'Prüfen und ausfüllen', true, function () { A.oeffnen(id); });
      else zeile(id, (st ? st + ', ' : '') + 'Angaben vollständig', 'pc-gut', 'Prüfen, ausfüllen, unterschreiben', 'Prüfen und ausfüllen', true, function () { A.oeffnen(id); });
    });
    if (entfernt && entfernt.fall === ctx.fall().id) { var mz = el('div', 'pc-zeile pc-meldung'), alt = entfernt; entfernt = null; mz.appendChild(el('p', '', ctx.name(alt.id) + ' ist entfernt. Die Antworten bleiben im Fall.')); mz.firstChild.setAttribute('role', 'status'); mz.appendChild(knopf('pc-link', 'Rückgängig', function () { platz.akte.fallAntraege = alt.vor; platz.speichern(); aufbauen('antraege', true); }, 'apZurueckholen')); m.appendChild(mz); }
    m.appendChild(t.kb.firstChild ? t.w : el('p', '', 'Noch kein Antrag für diesen Fall gewählt.')); var auch = spricht() ? [] : (nachgerechnet() || ctx.ergebnis() || []).filter(function (x) { return (x.stufe === 'ja' || x.stufe === 'vielleicht') && A.kann(x.id) && hier.indexOf(x.id) < 0 && !doppelt(x.id, hier); });
    var aufnehmen = function (id) { platz.akte.fallAntraege = (platz.akte.fallAntraege || []).filter(function (x) { return x !== id; }).concat(id); platz.speichern(); aufbauen('antraege', true); };
    if (auch.length) {
      m.appendChild(el('h3', 'pc-h3', 'Nach dem Check auch möglich')); var u = el('ul', 'pc-liste');
      auch.forEach(function (x) { var li = el('li', 'pc-zeile'), kann = A.tabelleKann(x.id), kn = knopf('pc-knopf', kann ? 'Aufnehmen' : 'Ausfüllen', function () { if (kann) aufnehmen(x.id); else A.oeffnen(x.id); }, 'apN-' + x.id); kn.setAttribute('aria-label', kn.textContent + ': ' + x.name); li.appendChild(el('b', '', x.name)); li.appendChild(el('span', STUFE[x.stufe][1], STUFE[x.stufe][0])); li.appendChild(kn); u.appendChild(li); }); m.appendChild(u);
    }
    var rest = A.alle().filter(function (id) { return A.tabelleKann(id) && hier.indexOf(id) < 0 && !auch.some(function (x) { return x.id === id; }); });
    if (rest.length) { var f = el('div', 'pc-zeile pc-wahl'), lb = el('label', '', 'Anderen Antrag wählen'), se = el('select'); se.id = 'apAnderer'; lb.htmlFor = se.id; se.appendChild(new Option('Bitte wählen', '')); rest.forEach(function (id) { se.appendChild(new Option(ctx.name(id), id)); }); f.appendChild(lb); f.appendChild(se); f.appendChild(knopf('pc-knopf', 'Aufnehmen', function () { if (se.value) aufnehmen(se.value); else se.focus(); }, 'apAndererOk')); m.appendChild(f); }
    var nur = function (x) { return hier.indexOf(x.id) >= 0; }, un = ctx.unterlagen().filter(nur), sch = ctx.schritte().filter(nur), sp = el('div', 'pc-halb');
    if (spricht()) { zweisprachigeListen(sp, un, sch, nur); un = sch = []; }
    if (un.length) { var d1 = el('section'); d1.appendChild(el('h3', 'pc-h3', 'Unterlagen, die noch fehlen')); un.forEach(function (x) { d1.appendChild(el('p', 'pc-fett', x.name)); var ul = el('ul'); x.items.forEach(function (i) { ul.appendChild(el('li', '', i)); }); d1.appendChild(ul); }); sp.appendChild(d1); }
    if (sch.length) { var d2 = el('section'), ol = el('ol'); d2.appendChild(el('h3', 'pc-h3', 'Nächste Schritte')); sch.forEach(function (x) { ol.appendChild(el('li', '', x.text)); }); d2.appendChild(ol); sp.appendChild(d2); }
    if (sp.firstChild) m.appendChild(sp); b.appendChild(m); if (!spricht()) b.appendChild(moeglich()); // Rechenweg und „Was wäre, wenn?“ stehen im Reiter „Ergebnis“ an den Karten (src/rechenweg-lader.js), nicht doppelt hier
    if (fokus) fokusAuf(h);
  }

  function init(c) {
    ctx = c; var app = $('app'), o = $('v-ordner'); if (!app || !window.MutationObserver) return; var M = window.MutationObserver;
    new M(planen).observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'lang'] }); new M(planen).observe(app, { attributes: true, attributeFilter: ['data-ansicht', 'class'] }); if (o) new M(planen).observe(o, { attributes: true, subtree: true, attributeFilter: ['hidden'] });
    weit(); if (breit && breit.addEventListener) breit.addEventListener('change', planen); planen();
  }
  // Fall gewechselt oder gelöscht, Ansicht für Ratsuchende, Beratungsmodus aus: sofort leer, danach neu
  function neu() { if (!ctx) return; tab = 'angaben'; thema = ''; spaeter = {}; entfernt = null; eigenerOrdner = false; leeren(); planen(); }
  // Reiter „Ordner und Weitergabe“ für das, was gleich in „Mein Ordner“ erscheint (Kasten „Von Ratsuchenden bekommen“, src/weitergabe.js). Gilt nur, solange man dort ist; ein: false nach dem Öffnen des eingelesenen Falls
  function ordner(ein) { if (!ctx) return; eigenerOrdner = einlesen = ein !== false; planen(); }
  return { hoch: hoch, init: init, an: an, kopfNeu: function () { kopfStand = ''; planen(); }, ordner: ordner, jetzt: zeichnen, zeichnen: planen, neu: neu, THEMEN: THEMEN, ZU: ZU, themaVon: themaVon, abgleich: abgleich, haushaltAkte: haushaltAkte, haushaltText: haushaltText, mieteAkte: mieteAkte, fristText: fristText };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = Arbeitsplatz;
