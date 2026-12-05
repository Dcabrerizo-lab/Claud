// „Ich ziehe aus“: eigener Bereich für junge Menschen (Azubis, Studierende, junge Erwachsene).
// Checklisten zum Abhaken, Geld, Kostenfallen, Versicherungen, Hilfen. Alles bleibt auf dem Gerät.
// Texte: src/lang/ausziehen/<Sprache>.json (Schlüssel „az.*“), Einfache Sprache: src/lang/einfach/ausziehen.json.
// Quellen: jede Zahl, Frist und Rechtsaussage hat eine Quelle (Q) mit Abrufdatum; die Texte nennen die Vorschrift in Klammern.
var Ausziehen = (function () {
  'use strict';

  // ---------- Quellen (amtlich, sonst Verbraucherzentrale; abgerufen am 20.11.2026) ----------
  var GII = 'gesetze-im-internet.de';
  var Q = {
    bgb551: ['§ 551 BGB', GII + '/bgb/__551.html'],
    bgb540: ['§ 540, § 553 BGB', GII + '/bgb/__540.html'],
    bgb556: ['§ 556 Abs. 3 BGB', GII + '/bgb/__556.html'],
    bgb675x: ['§ 675x BGB', GII + '/bgb/__675x.html'],
    bgb355: ['§ 312g, § 312j, § 355 BGB', GII + '/bgb/__355.html'],
    bgb504a: ['§ 504a BGB', GII + '/bgb/__504a.html'],
    sgb2_22_5: ['§ 22 Abs. 5 SGB II', GII + '/sgb_2/__22.html'],
    sgb2_22_6: ['§ 22 Abs. 6 SGB II', GII + '/sgb_2/__22.html'],
    sgb2_24: ['§ 24 Abs. 3 und 6, § 37 SGB II', GII + '/sgb_2/__24.html'],
    sgb2_7: ['§ 7 Abs. 5, § 27 SGB II', GII + '/sgb_2/__7.html'],
    sgb2_28: ['§ 28 Abs. 1 SGB II', GII + '/sgb_2/__28.html'],
    sgb1_60: ['§ 60 SGB I', GII + '/sgb_1/__60.html'],
    sgg84: ['§ 84 SGG', GII + '/sgg/__84.html'],
    wofg27: ['§ 27 WoFG (in Bayern: BayWoFG)', GII + '/wofg/__27.html'],
    dsgvo15: ['Art. 15 Abs. 3 DSGVO', 'eur-lex.europa.eu/eli/reg/2016/679/oj'],
    bmg: ['§ 17 Abs. 1, § 19 BMG', GII + '/bmg/__17.html'],
    stromgvv: ['§ 2 StromGVV', GII + '/stromgvv/__2.html'],
    rbstv: ['§ 2, § 4 Abs. 1 RBeitrStV; Verbraucherzentrale „Rundfunkbeitrag: Infos für Studierende und Auszubildende“ (Stand 16.01.2026)', 'verbraucherzentrale.de/wissen/digitale-welt/fernsehen/rundfunkbeitrag-infos-fuer-studierende-und-auszubildende-5792'],
    tkg56: ['§ 56 TKG', GII + '/tkg_2021/__56.html'],
    estg39e: ['§ 39e Abs. 4 EStG', GII + '/estg/__39e.html'],
    fzv15: ['§ 15 FZV', GII + '/fzv_2023/__15.html'],
    zkg31: ['§ 31 ZKG', GII + '/zkg/__31.html'],
    zpo850k: ['§ 850k ZPO', GII + '/zpo/__850k.html'],
    vzUnterlagen: ['Verbraucherzentrale „Aufbewahrungspflichten: Welche Unterlagen muss ich wie lange behalten?“ (Stand 23.10.2025)', 'verbraucherzentrale.de/node/84296'],
    vzVers: ['Verbraucherzentrale „Zum Start in Ausbildung oder Job: Welche Versicherungen brauche ich?“ (Stand 21.11.2025)', 'verbraucherzentrale.de/wissen/geld-versicherungen/weitere-versicherungen/zum-start-in-ausbildung-oder-job-welche-versicherungen-brauche-ich-40786'],
    vzhhVers: ['Verbraucherzentrale Hamburg „Welche Versicherung brauche ich wirklich?“ (Stand 15.04.2026)', 'vzhh.de/themen/versicherungen/versicherungsbedarf/welche-versicherung-brauche-ich-wirklich'],
    sgb5_10: ['§ 10 SGB V', GII + '/sgb_5/__10.html'],
    vvg19: ['§ 19 VVG', GII + '/vvg_2008/__19.html'],
    vzBnpl: ['Verbraucherzentrale „Jetzt kaufen, später bezahlen“ (Stand 02.12.2025)', 'verbraucherzentrale.de/node/102366'],
    vzKredit: ['Verbraucherzentrale „Unseriöse Kredite erkennen: 6 häufige Fallen“ (Stand 13.01.2026)', 'verbraucherzentrale.de/wissen/geld-versicherungen/kredit-schulden-insolvenz/unserioese-kredite-erkennen-6-haeufige-fallen-11480'],
    sgb3_60: ['§ 56, § 60 SGB III', GII + '/sgb_3/__60.html'],
    bafoeg: ['§ 2 BAföG', GII + '/baf_g/__2.html'],
    wogg20: ['§ 20 Abs. 2 WoGG', GII + '/wogg/__20.html'],
    estg32: ['§ 32 Abs. 4, § 74 Abs. 1 EStG', GII + '/estg/__74.html'],
    sgb6_48: ['§ 48 Abs. 4 SGB VI', GII + '/sgb_6/__48.html'],
    sgb8_18: ['§ 18 Abs. 4 SGB VIII', GII + '/sgb_8/__18.html'],
    bgb1610: ['§ 1610 Abs. 2 BGB', GII + '/bgb/__1610.html'],
    bkgg1: ['§ 1 Abs. 2 BKGG', GII + '/bkgg_1996/__1.html'],
    sgb2_20: ['§ 20 Abs. 3 SGB II', GII + '/sgb_2/__20.html']
  };
  var ABGERUFEN = '20.11.2026';

  // ---------- Inhalt ----------
  // Punkt: id (Texte az.p.<id> und az.p.<id>.t), q: Quellen, mehr: erst unter „Weitere Punkte“,
  // knopf: Weg in einen anderen Bereich (plan, check, briefe, pfaendung, vers), moeglich: Hilfe mit Einstufung „möglich“
  var SYM = {
    vorher: '<path d="M4 11l8-6 8 6v9H4z"/><path d="M9 14l2 2 4-4"/>',
    tage: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="M9 15l2 2 4-4"/>',
    geld: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/><circle cx="16" cy="14.5" r="1.5"/>',
    achtung: '<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17h.01"/>',
    hilfen: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    vers: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/>'
  };
  var BEREICHE = [
    { id: 'vorher', liste: true, punkte: [
      { id: 'leisten', knopf: 'plan' },
      // § 22 Abs. 5 SGB II: gilt für alle unter 25, die nach dem Umzug Bürgergeld/Grundsicherungsgeld brauchen (auch wenn bisher die Familie es bekommt); https://www.gesetze-im-internet.de/sgb_2/__22.html, abgerufen 21.11.2026
      { id: 'u25', q: ['sgb2_22_5', 'sgb2_24', 'sgb2_20'] },
      { id: 'suche', q: ['wofg27'], knopf: 'check' },
      { id: 'vertrag', q: ['bgb551'] },
      { id: 'uebergabe' },
      { id: 'erstausstattung', q: ['sgb2_24'] },
      { id: 'kaution', q: ['sgb2_22_6'] },
      { id: 'wg', mehr: true, q: ['bgb540'] },
      { id: 'schufaAuskunft', mehr: true, q: ['dsgvo15'] }
    ] },
    { id: 'tage', liste: true, punkte: [
      { id: 'melden', q: ['bmg'] },
      { id: 'strom', q: ['stromgvv'] },
      { id: 'rundfunk', q: ['rbstv'] },
      { id: 'haftpflicht', q: ['vzVers'], knopf: 'vers' },
      { id: 'adresse', q: ['sgb1_60'] },
      { id: 'internet', q: ['tkg56'] },
      { id: 'post' },
      { id: 'papiere', mehr: true, q: ['estg39e'] },
      { id: 'arzt', mehr: true },
      { id: 'haus', mehr: true },
      { id: 'kfz', mehr: true, q: ['fzv15'] }
    ] },
    { id: 'geld', punkte: [
      { id: 'konten', q: ['zkg31', 'zpo850k'], knopf: 'pfaendung' },
      { id: 'trick' },
      { id: 'vers', knopf: 'vers' },
      { id: 'termine', q: ['bgb675x'] },
      { id: 'nebenkosten', q: ['bgb556'], knopf: 'briefe' },
      { id: 'ordner', q: ['vzUnterlagen'] }
    ] },
    { id: 'achtung', punkte: [
      { id: 'raten', q: ['vzBnpl'] },
      { id: 'dispo', q: ['bgb504a'] },
      { id: 'handy' },
      { id: 'ohneSchufa', q: ['vzKredit'] },
      { id: 'abo', q: ['bgb355'] },
      { id: 'unnoetig', q: ['vzVers', 'vzhhVers'], knopf: 'vers' },
      { id: 'schufa', q: ['dsgvo15'] },
      { id: 'postLiegen', q: ['sgg84'], knopf: 'briefe' }
    ] },
    { id: 'hilfen', punkte: [
      { id: 'bab', q: ['sgb3_60', 'wogg20'], moeglich: true },
      { id: 'bafoeg', q: ['bafoeg', 'wogg20'], moeglich: true },
      { id: 'wohngeld', q: ['wogg20'], moeglich: true },
      { id: 'kindergeld', q: ['estg32', 'bkgg1'], moeglich: true },
      { id: 'unterhalt', q: ['bgb1610', 'sgb8_18'], moeglich: true },
      { id: 'grundsicherung', q: ['sgb2_22_5', 'sgb2_22_6', 'sgb2_24', 'sgb2_7'], moeglich: true },
      { id: 'rfBefreiung', q: ['rbstv'], moeglich: true },
      { id: 'but', q: ['sgb2_28'], moeglich: true },
      { id: 'waisenrente', q: ['sgb6_48'], moeglich: true }
    ] },
    { id: 'vers', unter: true, stufen: [
      { id: 'muss', punkte: [{ id: 'kv', q: ['sgb5_10', 'vzVers'] }, { id: 'phv', q: ['vzVers'] }, { id: 'kfzH', q: ['vzVers'] }] },
      { id: 'sinnvoll', punkte: [{ id: 'bu', q: ['vzVers', 'vvg19'] }] },
      { id: 'kommtDrauf', punkte: [{ id: 'hausrat', q: ['vzVers'] }, { id: 'auslandKv', q: ['vzVers'] }] },
      { id: 'unnoetig', punkte: [{ id: 'geraete', q: ['vzVers', 'vzhhVers'] }, { id: 'restschuld', q: ['vzhhVers'] }, { id: 'gepaeck', q: ['vzVers', 'vzhhVers'] }] }
    ] }
  ];
  // Übersicht: 6 Kacheln im 2-Spalten-Raster (Stil der Startseite), jede öffnet ihre Unterseite
  var HAUPT = ['vorher', 'tage', 'geld', 'vers', 'achtung', 'hilfen'];
  function bereich(id) { return BEREICHE.filter(function (b) { return b.id === id; })[0] || null; }
  function allePunkte(b) { return b.stufen ? b.stufen.reduce(function (a, s) { return a.concat(s.punkte); }, []) : b.punkte; }

  // Alle Textschlüssel (Tests: jede Sprache hat sie, keine Rohschlüssel)
  function schluessel() {
    var k = ['az.h', 'az.kachel', 'az.kachel.t', 'az.quelle', 'az.mehrDazu', 'az.weitere', 'az.erledigt', 'az.notiz', 'az.notiz.t',
      'az.moeglich', 'az.speicherFehler', 'az.defekt', 'az.knopf.plan', 'az.knopf.check', 'az.knopf.briefe', 'az.knopf.pfaendung', 'az.knopf.vers', 'az.hilfen.check', 'az.vers.tipp', 'az.stand'];
    BEREICHE.forEach(function (b) {
      k.push('az.' + b.id + '.h', 'az.' + b.id + '.t');
      if (b.stufen) b.stufen.forEach(function (s) { k.push('az.stufe.' + s.id); });
      allePunkte(b).forEach(function (p) { k.push('az.p.' + p.id, 'az.p.' + p.id + '.t'); });
    });
    return k;
  }
  function quelleText(p) { return (p.q || []).map(function (id) { return Q[id][0]; }).join('; '); }

  // ---------- Speicherung: kleine Schnittstelle, später an Vorgänge bzw. PIN anzubinden (Ausziehen.speicherOrt) ----------
  var SCHLUESSEL = 'lotse.ausziehen';
  var ctx = null, daten = null, ansicht = '';
  function leer() { return { v: 1, ab: {}, notiz: {} }; }
  var speicher = {
    laden: function (cb) {
      var p = ctx && ctx.plug && ctx.plug('Preferences');
      if (p) { p.get({ key: SCHLUESSEL }).then(function (r) { cb(r && r.value); }, function () { cb(null); }); return; }
      try { cb(localStorage.getItem(SCHLUESSEL)); } catch (e) { cb(null); }
    },
    schreiben: function (text, cb) {
      var p = ctx && ctx.plug && ctx.plug('Preferences');
      if (p) { p.set({ key: SCHLUESSEL, value: text }).then(function () { cb(null); }, function (e) { cb(e || new Error('speichern')); }); return; }
      try { localStorage.setItem(SCHLUESSEL, text); cb(null); } catch (e) { cb(e); }
    },
    // Kaputter Stand (nicht lesbar): Rohtext unter <SCHLUESSEL>.defekt sichern, bevor leer gestartet wird
    defekt: function (text) {
      var p = ctx && ctx.plug && ctx.plug('Preferences');
      if (p) { p.set({ key: SCHLUESSEL + '.defekt', value: text }).catch(function () {}); return; }
      try { localStorage.setItem(SCHLUESSEL + '.defekt', text); } catch (e) {}
    }
  };
  function speicherOrt(s) { if (s && s.laden) speicher.laden = s.laden; if (s && s.schreiben) speicher.schreiben = s.schreiben; if (s && s.defekt) speicher.defekt = s.defekt; }
  // Gespeicherten Text lesen. Nicht lesbar (kein JSON-Objekt): alten Rohstand sichern (speicher.defekt), Hinweis zeigen, leer starten.
  // So wird ein kaputter Stand nie still überschrieben.
  function lesen(v) {
    var d = null, kaputt = false;
    if (v) { try { d = JSON.parse(v); } catch (e) { kaputt = true; } if (!kaputt && (!d || typeof d !== 'object')) kaputt = true; }
    if (kaputt) { try { speicher.defekt(String(v)); } catch (e) {} }
    var m = ctx ? $('azSpeicherMsg') : null; if (m) { if (kaputt) m.textContent = t('az.defekt'); else if (m.textContent === t('az.defekt')) m.textContent = ''; }
    return kaputt ? leer() : normiere(d);
  }
  var LISTEN_IDS = {};
  BEREICHE.forEach(function (b) { if (b.liste) b.punkte.forEach(function (p) { LISTEN_IDS[p.id] = b.id; }); });
  function normiere(d) {
    var x = leer();
    if (!d || typeof d !== 'object') return x;
    if (d.ab && typeof d.ab === 'object') Object.keys(d.ab).forEach(function (k) { if (LISTEN_IDS[k] && d.ab[k] === true) x.ab[k] = true; });
    if (d.notiz && typeof d.notiz === 'object') Object.keys(d.notiz).forEach(function (k) { var b = bereich(k); if (b && b.liste && typeof d.notiz[k] === 'string') x.notiz[k] = d.notiz[k].slice(0, 4000); });
    return x;
  }
  function fortschritt(d, id) {
    var b = bereich(id); if (!b || !b.liste) return null;
    return { n: b.punkte.filter(function (p) { return d.ab[p.id]; }).length, von: b.punkte.length };
  }
  var $ = function (id) { return document.getElementById(id); };
  function sichern() {
    var msg = $('azSpeicherMsg');
    speicher.schreiben(JSON.stringify(daten), function (err) { if (msg) msg.textContent = err ? t('az.speicherFehler') : ''; });
  }

  // ---------- Oberfläche ----------
  function t(k, p) { return ctx.t(k, p); }
  // Laienansicht (Beratungsmodus aus): Paragrafen in Klammern ausblenden wie im Rest der App (Fmt.ohnePara, tL in src/app.js); Quellen bleiben vollständig
  var beratungFn = null; // von src/app.js über Ausziehen.beratungAbfrage(fn)
  function laie() { return !(beratungFn && beratungFn()) && typeof Fmt !== 'undefined' && !!Fmt.ohnePara; }
  function ohneP(s) { return laie() ? Fmt.ohnePara(s) : s; }
  function tL(k, p) { return ohneP(t(k, p)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/§ /g, '§\u00a0'); } // „§ 22“ nicht umbrechen
  function sym(id) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + SYM[id] + '</svg>'; }
  function hatPlan() { return !!$('v-haushalt'); }
  var STIL = '.start-raster .sk-ausziehen{--c:var(--c-ausziehen)}' +
    '.az{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}.az>*{min-width:0}.az h3.pf-frage{font-size:1.45em;font-weight:800;margin:6px 0 0}.az-lead{margin:0;color:var(--muted)}' +
    
    '.az-fort{font-weight:700}' +
    '.az-raster{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,9.5em),1fr));gap:12px;margin:8px 0;max-width:640px}' +
    '.az-raster>.az-k:last-child:nth-child(odd){grid-column:1/-1;min-height:0}.az-raster{min-width:0}' +
    // Jede Kachel eine eigene Farbe aus der Palette (keine doppelt): Bevor = Violett, Tage = Schiefer, Geld = Grün (Geld sparen), Versicherungen = Blau (Schutz), Finger weg = Ziegel, Hilfen = Petrol (Leistungen)
    '.az .az-k{--c:var(--c-ausziehen);min-height:140px}.az .az-k-tage{--c:var(--c-formular)}.az .az-k-geld{--c:var(--c-sparen)}.az .az-k-vers{--c:var(--c-pflege)}.az .az-k-achtung{--c:var(--c-briefe)}.az .az-k-hilfen{--c:var(--c-leistungen)}.az-k .az-fort{font-weight:700;margin-top:4px;background:rgba(255,255,255,.2);border-radius:999px;padding:2px 10px;justify-self:start}' +
    '.az-liste{list-style:none;margin:0;padding:0;display:grid;gap:10px}' +
    // Spalte minmax(0,1fr) und min-width:0: WebKit misst die Mindestbreite eines langen deutschen Worts (z. B. „Mietschuldenfreiheitsbescheinigung“)
    // in RTL-Sprachen mit großer Schrift ohne Umbruch; die Spalte wurde 414 px breit (seitliches Scrollen, Schwere Tests webkit 4/4, Startwert 3000200)
    '.az-punkt{border:1px solid var(--line);border-radius:14px;background:var(--surface);padding:12px 14px;display:grid;grid-template-columns:minmax(0,1fr);gap:6px}.az-punkt>*{min-width:0}' +
    '.az-check{display:flex;gap:12px;align-items:flex-start;min-height:44px;cursor:pointer;font-weight:700}' +
    '.az-check input{flex:none;width:32px;height:32px;margin:0;accent-color:var(--accent)}' +
    '.az-punkt.ok .az-check span{text-decoration:line-through;text-decoration-thickness:1px;opacity:.75}' +
    '.az-titel{font-weight:700;margin:0}.az-kurz{margin:0}.az-punkt>.az-q{margin:0}.az-punkt>.btns{margin:0}' +
    '.az-punkt details>summary,.az-weitere>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600;color:var(--accent)}' +
    '.az-punkt details p{margin:6px 0}.az-q{font-size:.85em;color:var(--muted)}.az-qliste{margin:0;padding-inline-start:18px}.az-qliste li{margin:4px 0}.az-qliste .az-q{margin:0}' +
    '.az-chip{display:inline-block;font-size:.85em;font-weight:700;border-radius:999px;padding:2px 10px;background:var(--warn-bg);color:var(--warn);justify-self:start}' +
    '.az-stufe{margin:14px 0 0;font-size:1.1em}' + // Stufen als schlichte Zwischenüberschrift (kein farbiger Randbalken), wie im Rest der App
    '.az textarea{font:inherit;color:var(--ink);background:var(--surface);border:1px solid var(--field,var(--line));border-radius:10px;padding:10px 12px;width:100%;min-height:96px;resize:vertical;box-sizing:border-box}' +
    '#azSpeicherMsg:empty{display:none}' +
    '@media (forced-colors:active){.az-k{border:2px solid CanvasText}}';
  function stil() { if ($('azStil')) return; var s = document.createElement('style'); s.id = 'azStil'; s.textContent = STIL; document.head.appendChild(s); }

  function knopfHtml(art, cls) {
    if (art === 'plan' && !hatPlan()) return '';
    return '<button type="button" class="btn ' + (cls || 'ghost') + ' klein" data-az-weg="' + art + '">' + esc(t('az.knopf.' + art)) + '</button>';
  }
  // Quelle bleibt deutsch und links-nach-rechts, auch in Arabisch, Farsi und Paschtu (sonst springen Klammern und Paragrafen)
  function quelleHtml(p) { return p.q ? '<p class="az-q">' + esc(t('az.quelle', { q: '@@Q@@', d: ABGERUFEN })).replace('@@Q@@', '<bdi dir="ltr" lang="de">' + esc(quelleText(p)) + '</bdi>') + '</p>' : ''; }
  // „Quellen und Stand“: alle Quellen der Seite zugeklappt am Seitenende (gemeinsames Bauteil details.mehr), je Punkt mit Titel
  function quellenHtml(b) {
    var mitQ = allePunkte(b).filter(function (p) { return p.q; });
    return '<details class="mehr quellen az-quellen" id="azQuellen"><summary>' + esc(t('qs.titel')) + '</summary><p>' + esc(t('az.stand', { d: ABGERUFEN })) + '</p>' +
      (mitQ.length ? '<ul class="az-qliste">' + mitQ.map(function (p) { return '<li id="az-q-' + p.id + '"><b>' + esc(t('az.p.' + p.id)) + '</b>' + quelleHtml(p) + '</li>'; }).join('') + '</ul>' : '') + '</details>';
  }
  // Fließtext eines Info-Punkts: erster Satz sichtbar, Rest zum Aufklappen. Nie, wenn im Rest eine Zahl oder Frist steht (Fristen und Beträge nie verstecken)
  // Entschieden wird am deutschen Standardtext (deAbsatz), damit keine Übersetzung eine Frist versteckt („one month“).
  var FRIST_WORT = /\d|Frist|Monat|Woche|Tag/;
  function ersterSatz(absatz, deAbsatz) {
    var d = /^(.+?[.!?])\s+(.+)$/.exec(deAbsatz || absatz);
    if (!d || FRIST_WORT.test(d[2])) return [absatz];
    var m = /^(.+?[.!?؟])\s+(.+)$/.exec(absatz);
    if (!m || FRIST_WORT.test(m[2])) return [absatz];
    return [m[1], m[2]];
  }
  function punktHtml(p, liste) {
    var ok = liste && daten.ab[p.id];
    var h = '<li class="az-punkt' + (ok ? ' ok' : '') + '" id="az-p-' + p.id + '">';
    if (liste) h += '<label class="az-check"><input type="checkbox" data-az-ab="' + p.id + '"' + (ok ? ' checked' : '') + '><span>' + esc(tL('az.p.' + p.id)) + '</span></label>';
    else h += '<p class="az-titel">' + esc(tL('az.p.' + p.id)) + '</p>';
    if (p.moeglich) h += '<span class="az-chip">' + esc(t('az.moeglich')) + '</span>';
    var roh = tL('az.p.' + p.id + '.t', p.id === 'kv' && ctx.famversGrenze ? { grenze: ctx.famversGrenze() } : null).split('\n');
    var det = roh.map(function (s) { return '<p>' + esc(s) + '</p>'; }).join('');
    if (!liste) {
      // Info-Punkte: der erste Satzblock gleich sichtbar, der Rest zum Aufklappen
      var deRoh = typeof I18N !== 'undefined' && I18N.de && I18N.de['az.p.' + p.id + '.t'];
      if (deRoh) deRoh = ohneP(deRoh); // gleiche Ansicht wie roh, sonst trennt „Abs. 3“ den ersten Satz anders
      var teile = (roh.length === 1 && deRoh && deRoh.indexOf('\n') < 0 ? ersterSatz(roh[0], deRoh) : roh).map(function (x) { return '<p>' + esc(x) + '</p>'; });
      h += teile[0].replace('<p>', '<p class="az-kurz">');
      var rest = teile.slice(1).join('') + (p.knopf ? '<div class="btns">' + knopfHtml(p.knopf) + '</div>' : '');
      if (teile.length > 1) h += '<details><summary>' + esc(t('az.mehrDazu')) + '</summary>' + rest + '</details>';
      else h += rest;
    } else {
      h += '<details><summary>' + esc(t('az.mehrDazu')) + '</summary>' + det + (p.knopf ? '<div class="btns">' + knopfHtml(p.knopf) + '</div>' : '') + '</details>';
    }
    return h + '</li>';
  }

  function renderEinstieg(box, fokus) {
    var h = '<div class="az-raster">'; // ohne Einleitungssatz: die Kacheln erklären sich (Infotexte-Bericht)
    HAUPT.forEach(function (id) {
      var f = fortschritt(daten, id);
      h += '<button type="button" class="sk az-k az-k-' + id + '" data-az-geh="' + id + '" id="az-geh-' + id + '"><span class="sk-sym" aria-hidden="true">' + sym(id) + '</span><span class="sk-txt"><b>' + esc(tL('az.' + id + '.h')) + '</b><span>' +
        esc(tL('az.' + id + '.t')) + '</span>' + (f ? '<span class="az-fort">' + esc(t('az.erledigt', { n: f.n, von: f.von })) + '</span>' : '') + '</span></button>';
    });
    h += '</div>';
    box.innerHTML = h;
    if (fokus) { var b = box.querySelector('#az-geh-' + fokus); if (b) b.focus(); }
  }
  function renderBereich(box, b) {
    var h = '<h3 class="pf-frage" id="azH" tabindex="-1">' + esc(tL('az.' + b.id + '.h')) + '</h3><p class="az-lead">' + esc(tL('az.' + b.id + '.t')) + '</p>';
    var f = fortschritt(daten, b.id);
    if (f) h += '<p class="az-fort" id="azFort" role="status">' + esc(t('az.erledigt', { n: f.n, von: f.von })) + '</p>';
    if (b.id === 'geld' && hatPlan()) h += '<div class="btns">' + knopfHtml('plan', 'primary') + '</div>';
    if (b.id === 'hilfen') h += '<div class="btns">' + knopfHtml('check', 'primary').replace(esc(t('az.knopf.check')), esc(t('az.hilfen.check'))) + '</div>';
    if (b.stufen) {
      b.stufen.forEach(function (s) {
        h += '<h4 class="az-stufe s-' + s.id + '">' + esc(tL('az.stufe.' + s.id)) + '</h4><ul class="az-liste">' + s.punkte.map(function (p) { return punktHtml(p, false); }).join('') + '</ul>';
      });
      h += '<p class="small">' + esc(tL('az.vers.tipp')) + '</p>';
    } else {
      var oben = b.punkte.filter(function (p) { return !p.mehr; }), unten = b.punkte.filter(function (p) { return p.mehr; });
      h += '<ul class="az-liste">' + oben.map(function (p) { return punktHtml(p, b.liste); }).join('') + '</ul>';
      if (unten.length) h += '<details class="az-weitere mehr mehr-liste"' + (unten.some(function (p) { return daten.ab[p.id]; }) ? ' open' : '') + '><summary>' + esc(t('az.weitere', { n: unten.length })) + '</summary><ul class="az-liste">' + unten.map(function (p) { return punktHtml(p, b.liste); }).join('') + '</ul></details>';
    }
    if (b.liste) h += '<div class="field"><label for="azNotiz">' + esc(t('az.notiz')) + '</label><textarea id="azNotiz" placeholder="' + esc(t('az.notiz.t')) + '"></textarea></div>';
    h += quellenHtml(b);
    box.innerHTML = h;
    var n = $('azNotiz'); if (n) n.value = daten.notiz[b.id] || '';
  }
  var zuletzt = '', herkunft = []; // Herkunft merken: „Zurück“ führt dorthin, woher man kam (z. B. Geld -> Versicherungen -> Geld)
  function render(fokus) {
    var box = $('azInhalt'); if (!ctx || !box || !daten) return;
    var b = ansicht ? bereich(ansicht) : null;
    if (!b) renderEinstieg(box, fokus ? zuletzt : ''); else renderBereich(box, b);
    if (fokus && b) { var hh = $('azH'); if (hh) hh.focus(); }
  }
  function geh(id) { herkunft.push(ansicht); zuletzt = ansicht; ansicht = id || ''; render(true); oben(); }
  function zurueck() { zuletzt = ansicht; ansicht = herkunft.length ? herkunft.pop() : ''; render(true); oben(); }
  function oben() { try { window.scrollTo(0, 0); } catch (e) { /* JSDOM */ } }
  function weg(art) {
    if (art === 'vers') { geh('vers'); return; }
    var ziel = { plan: 'haushalt', check: 'leistungen', briefe: 'briefe', pfaendung: 'pfaendung' }[art];
    if (ziel) ctx.zeige(ziel, true);
  }
  var notizTimer = null;
  function init(c) {
    ctx = c; daten = leer(); stil();
    var box = $('azInhalt');
    if (box) {
      box.addEventListener('click', function (ev) {
        var el = ev.target.closest ? ev.target.closest('[data-az-geh],[data-az-weg]') : null; if (!el) return;
        if (el.hasAttribute('data-az-weg')) { weg(el.getAttribute('data-az-weg')); return; }
        geh(el.getAttribute('data-az-geh'));
      });
      box.addEventListener('change', function (ev) {
        var id = ev.target.getAttribute && ev.target.getAttribute('data-az-ab'); if (!id) return;
        if (ev.target.checked) daten.ab[id] = true; else delete daten.ab[id];
        var li = $('az-p-' + id); if (li) li.classList.toggle('ok', !!ev.target.checked);
        var f = fortschritt(daten, LISTEN_IDS[id]), fo = $('azFort'); if (f && fo) fo.textContent = t('az.erledigt', { n: f.n, von: f.von });
        sichern();
      });
      box.addEventListener('input', function (ev) {
        if (ev.target.id !== 'azNotiz' || !ansicht) return;
        daten.notiz[ansicht] = ev.target.value.slice(0, 4000);
        clearTimeout(notizTimer); notizTimer = setTimeout(sichern, 400);
      });
    }
    var go = $('goAusziehen'); if (go) go.addEventListener('click', function () { ansicht = ''; herkunft = []; ctx.zeige('ausziehen', true); });
    // „Alle Angaben löschen“ löscht auch Haken und Notizen: das erledigt die App über die Vorgänge (lotse.ausziehen in Vorgaenge.DATEN, danach neuLaden)
    speicher.laden(function (v) { daten = lesen(v); render(); });
  }

  return {
    // Inhalt und Daten (Tests)
    BEREICHE: BEREICHE, HAUPT: HAUPT, Q: Q, ABGERUFEN: ABGERUFEN, schluessel: schluessel, normiere: normiere, fortschritt: fortschritt, quelleText: quelleText, allePunkte: allePunkte,
    // Oberfläche
    init: init, zeigen: function () { render(); }, beratungAbfrage: function (fn) { beratungFn = typeof fn === 'function' ? fn : null; }, zurueck: zurueck, sprache: function () { render(); }, speicherOrt: speicherOrt, oeffnen: function (id) { geh(id); },
    daten: function () { return JSON.parse(JSON.stringify(daten)); }, laden: function (d) { daten = normiere(d); sichern(); render(); },
    // Nach einem Wechsel des Vorgangs: Haken und Notizen des geöffneten Vorgangs lesen (ohne zu schreiben); offen: Unterseite geöffnet?
    neuLaden: function () { speicher.laden(function (v) { daten = lesen(v); render(); }); },
    offen: function () { return !!ansicht; },
    // Für „Mein Ordner“: erledigte und alle Checklistenpunkte über alle Bereiche
    stand: function () { var n = 0, von = 0; if (!daten) return null; BEREICHE.forEach(function (b) { var f = fortschritt(daten, b.id); if (f) { n += f.n; von += f.von; } }); return { n: n, von: von }; }
  };
})();
if (typeof module !== 'undefined') module.exports = Ausziehen;
