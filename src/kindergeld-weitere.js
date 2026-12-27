// Weitere Vordrucke zum Kindergeld, Teil von src/kindergeld-antrag.js (dort eingebunden; H = Helfer von dort): Erklärung für ein Pflegekind (KG 12a), Anlage EU (KG 1-AnEU). Auftrag David 27.12.2026.
// Fragen und Wortlaut am 27.12.2026 aus den amtlichen PDFs gelesen (arbeitsagentur.de/datei: erklaerung-pflegekind-kg12a_ba056445 Stand April 2026, anlage-eu-zum-hauptantrag-kindergeld-kg1-aneu-_ba031900 Stand Juli 2026).
// WANN: KG 12a „ist abzugeben, wenn ein Pflegekind in die Familie aufgenommen wurde“ (Formularseite der Familienkasse, Abruf 27.12.2026) → je Kind mit „beantragen“, Pflegekind der antragstellenden Person, das hier wohnt.
//   KG 1-AnEU, „wenn die antragstellende Person Staatsangehörige eines anderen Mitgliedstaates der EU oder des EWR ist“. SoLo ordnet Staaten nicht selbst zu, sondern fragt (euStaat). Auch deutsch → nicht. „Wurde bereits eine Anlage Ausland ausgefüllt,
//   ist die Anlage EU nicht erforderlich“ → nicht, sobald eine Antwort die Anlage Ausland nötig macht (die füllt SoLo nicht: 150 Felder, fast nur Einzelheiten zu Arbeit und Renten im Ausland).
// Pflegeerlaubnis: nicht nötig bei Vermittlung durch das Jugendamt (Hilfe zur Erziehung) oder Verwandtschaft bis zum dritten Grad, § 44 Abs. 1 Satz 2 Nr. 1 und 3 SGB VIII; Pflegekind = „in seinen Haushalt aufgenommen“, § 32 Abs. 1 Nr. 2 EStG (gesetze-im-internet.de, Abruf 27.12.2026).
// p.kg.pk: stand (dauer, bis, umfang, wo, besuch, besuchWie, kontaktWie gelten nur im Kalendermonat der Antwort; lesen über pkAngaben(), schreiben über setzPk()), seit, dauer: kurz | lang | offen | adoption, bis, umfang: teil | ganz, erlaubnis: ja | nein, amt, erlaubnisAm | 'weiss', erlaubnisGrund, eltern: [bekannt | unbekannt | verstorben], namen, wo | 'weiss', bisher: vater | mutter | andere | niemand | weiss, bisherWer, bisherKasse | 'weiss', besuch: [nie | besuch | kontakt], besuchWie, kontaktWie
// ich.kgEu: stand, euStaat (gilt nur für die Staatsangehörigkeit in staatFuer), einreise (MM.JJJJ), aufenthaltDauer, angestellt, ohne (Punkt 2.1 d), arbeitMehr | betriebMehr | suchMehr | geldMehr (mehr, als in den Vordruck passt), arbeit: [{ ag, seit, bis | 'weiss' = bis heute, stunden, ort }], selbst, betrieb: [{ firma, ort, seit, bis, stunden }], kv, rv, svGrund, suche, suchZeit: [{ von, bis }], gemeldet, leben, pause: [Kürzel aus PAUSE] | ['Keine'], geld, geldWas: [{ art, stelle, von, bis }]
// STAND: Der Vordruck fragt nach „derzeit“. Alles außer FEST gilt nur im Kalendermonat der Antwort (kgEu.stand); schreiben nur über setz(). Lesen nur über angaben().
var KindergeldWeitere = (function () {
  'use strict';
  /* global Akte, Gleich */
  var A = function () { return typeof Akte !== 'undefined' ? Akte : typeof require === 'function' ? require('./akte.js') : null; };
  var txt = function (v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }, jn = function (v) { return v === 'ja' || v === 'nein' ? v : ''; }, einer = function (v, l) { return l.indexOf(v) >= 0 ? v : ''; };
  var GL = function () { return typeof Gleich !== 'undefined' ? Gleich : typeof require === 'function' ? require('./gleich.js') : null; };
  var DAUER = ['kurz', 'lang', 'offen', 'adoption'], ELTERN = ['bekannt', 'unbekannt', 'verstorben'], BISHER = ['vater', 'mutter', 'andere', 'niemand', 'weiss'], BESUCH = ['nie', 'besuch', 'kontakt'], PAUSE = ['alo', 'krank', 'mutter', 'kind', 'unfall'];
  function wahl(v, erlaubt, keine) { var l = Array.isArray(v) ? v : [], g = erlaubt.filter(function (x) { return l.indexOf(x) >= 0; }), k = keine && l.indexOf('Keine') >= 0; return g.length && k ? null : g.length ? g : k ? [] : null; }
  function monat(v, tag) { var m = /^(\d{1,2})\.(\d{4})$/.exec(txt(v)); if (!m || +m[1] < 1 || +m[1] > 12 || +m[2] < 1920) return ''; var iso = m[2] + '-' + ('0' + +m[1]).slice(-2); return tag && iso > tag.slice(0, 7) ? '' : iso.slice(5) + '.' + m[2]; }
  function vor(v, tag) { return A().datumLage(v, 'vor', tag); }
  function nach(v, d) { d = d && (A().datum(d) || d); var x = A().datum(v), i = function (y) { return y.split('.').reverse().join('-'); }; return x && (!d || i(x) >= i(d)) ? x : ''; }
  function stunden(v) { var t = txt(v).replace(/\s*(stunden|std\.?|h)$/i, ''); return /^\d{1,2}(,\d{1,2})?$/.test(t) && parseFloat(t.replace(',', '.')) > 0 ? t : ''; }
  function satz(l) { return (Array.isArray(l) && l[0]) || {}; }
  function iso(v) { return v.split('.').reverse().join('-'); }
  function laeuft(z, tag) { return z.bis === 'weiss' || iso(A().datum(z.bis) || '01.01.1900') >= tag; } // Tätigkeit dauert heute noch an
  function zeitGut(z, tag) { return !!vor(z.seit, tag) && (z.bis === 'weiss' || !!nach(z.bis, z.seit)); }

  // ---------- Wann? ----------
  function pflege(H, a) { return H.mit(a, 'beantragen').filter(function (x) { return x.p.kg.zuMir === 'pflege' && x.p.kg.beiMir === 'ja'; }); }
  // Kann sich beim Pflegekind ändern; der Rest sind feste Tatsachen zu diesem Kind
  var PKWECHSELT = ['dauer', 'bis', 'umfang', 'wo', 'besuch', 'besuchWie', 'kontaktWie'];
  function pkAngaben(p, tag) { var o = ((p || {}).kg || {}).pk || {}, neu = frisch(o, tag), u = {}; Object.keys(o).forEach(function (k) { if (k !== 'alt' && k !== 'stand' && (neu || PKWECHSELT.indexOf(k) < 0)) u[k] = o[k]; }); return u; }
  function setzPk(p, tag, id, v) { var g = p.kg = p.kg || {}, o = g.pk = g.pk || {}; if (!frisch(o, tag)) { var w = {}; PKWECHSELT.forEach(function (k) { if (o[k] !== undefined) { w[k] = o[k]; delete o[k]; } }); if (Object.keys(w).length) o.alt = w; o.stand = tag; } o[id] = v; return o; }
  function ich(a) { return (a.personen || [])[0] || {}; }
  function fremd(a) { var s = txt(ich(a).staat); return !!s && !/deutsch/i.test(s); }
  // Anlage Ausland nötig: dieselben Antworten, bei denen der Hauptteil sie nennt
  function ausland(H, a) { return !!H.fremdesLand(ich(a)) || H.mit(a, 'beantragen').some(function (x) { return ['auslandGeld', 'arbeitAusland', 'stelleAusland', 'entsandt'].some(function (q) { return x.p.kg[q] === 'ja'; }); }); }
  function eu(H, a) { return fremd(a) && !ausland(H, a) && angaben(a).euStaat === 'ja'; }
  var FEST = ['euStaat', 'staatFuer', 'einreise'];
  function frisch(o, tag) { var s = txt((o || {}).stand); return /^\d{4}-\d{2}-\d{2}$/.test(s) && !!tag && s <= tag && s.slice(0, 7) === tag.slice(0, 7); }
  function angaben(a, tag) {
    var o = ich(a).kgEu || {}, neu = frisch(o, tag), u = {}; Object.keys(o).forEach(function (k) { if (k !== 'alt' && k !== 'stand' && (neu || FEST.indexOf(k) >= 0)) u[k] = o[k]; });
    if (txt(o.staatFuer) !== GL().text(ich(a).staat)) delete u.euStaat; return u; // andere Staatsangehörigkeit: „EU oder EWR?“ neu fragen
  }
  // Erste Antwort in einem neuen Monat: Das Alte wandert nach alt (Texte, Tage und Listen werden wieder vorgeschlagen)
  function setz(a, tag, id, v) {
    var p = ich(a), o = p.kgEu; if (!frisch(o, tag)) { var alt = o || {}, n = { stand: tag }, w = {}; Object.keys(alt).forEach(function (k) { if (FEST.indexOf(k) >= 0) n[k] = alt[k]; else if (k !== 'alt' && k !== 'stand') w[k] = alt[k]; }); if (Object.keys(w).length) n.alt = w; o = p.kgEu = n; }
    o[id] = v; if (id === 'euStaat') o.staatFuer = GL().text(p.staat); return o;
  }
  function formulare(H, a) { return pflege(H, a).map(function (x) { return { vordruck: 'KG12A', person: x.i }; }).concat(eu(H, a) ? [{ vordruck: 'KG1ANEU' }] : []); }

  // ---------- Was noch fehlt ----------
  function offen(H, a, tag) {
    var aus = [], dazu = function (id, seite, i, grund) { var e = { id: id, seite: seite, person: i }; if (grund) e.grund = grund; aus.push(e); };
    pflege(H, a).forEach(function (x) {
      var o = pkAngaben(x.p, tag), alt2 = (x.p.kg.pk || {}).stand && !frisch(x.p.kg.pk, tag) ? 'veraltet' : '', f = function (id, g) { dazu(id, 'kgPflege', x.i, g || (PKWECHSELT.indexOf(id.charAt(2).toLowerCase() + id.slice(3)) >= 0 ? alt2 : '')); }, e = wahl(o.eltern, ELTERN), b = wahl(o.besuch, BESUCH);
      if (!vor(o.seit, tag)) f('pkSeit'); if (!einer(o.dauer, DAUER)) f('pkDauer'); else if (/^(kurz|lang)$/.test(o.dauer) && !nach(o.bis, vor(o.seit, tag))) f('pkBis'); if (!einer(o.umfang, ['teil', 'ganz'])) f('pkUmfang');
      if (!jn(o.erlaubnis)) f('pkErlaubnis'); else { if (o.erlaubnis === 'ja' && !txt(o.amt)) f('pkAmt'); if (o.erlaubnis === 'ja' && o.erlaubnisAm !== 'weiss' && !vor(o.erlaubnisAm, tag)) f('pkErlaubnisAm'); if (o.erlaubnis === 'nein' && !txt(o.erlaubnisGrund)) f('pkErlaubnisGrund'); }
      if (!e) f('pkEltern'); else if (e.indexOf('bekannt') >= 0) { if (!txt(o.namen)) f('pkNamen'); if (!txt(o.wo)) f('pkWo'); }
      if (!einer(o.bisher, BISHER)) f('pkBisher'); else if (/^(vater|mutter|andere)$/.test(o.bisher)) { if (o.bisher === 'andere' && !txt(o.bisherWer)) f('pkBisherWer'); if (!txt(o.bisherKasse)) f('pkBisherKasse'); }
      if (!b) f('pkBesuch'); else if (b.indexOf('nie') >= 0 && b.indexOf('besuch') >= 0) f('pkBesuch', 'widerspruch'); else { if (b.indexOf('besuch') >= 0 && !txt(o.besuchWie)) f('pkBesuchWie'); if (b.indexOf('kontakt') >= 0 && !txt(o.kontaktWie)) f('pkKontaktWie'); }
    });
    if (!fremd(a) || ausland(H, a) || !H.mit(a, 'beantragen').length) return aus; var u = angaben(a, tag), alt = (ich(a).kgEu || {}).stand && !frisch(ich(a).kgEu, tag) ? 'veraltet' : '', g = function (id, grund) { dazu(id, 'kgEu', 0, grund || (/^eu(Staat|Einreise)$/.test(id) ? '' : alt)); }; if (!jn(u.euStaat)) { g('euStaat'); return aus; } if (u.euStaat !== 'ja') return aus;
    if (!monat(u.einreise, tag)) g('euEinreise'); if (!jn(u.aufenthaltDauer)) g('euDauer'); if (!jn(u.angestellt)) g('euAngestellt'); else if (u.angestellt === 'ja') { if (!arbeitGut(u, tag)) g('euArbeit'); else if (!jn(u.arbeitMehr)) g('euArbeitMehr'); } if (!jn(u.selbst)) g('euSelbst'); else if (u.selbst === 'ja') { if (!betriebGut(u, tag)) g('euBetrieb'); else if (!jn(u.betriebMehr)) g('euBetriebMehr'); }
    if (!jn(u.kv)) g('euKv'); if (!jn(u.rv)) g('euRv'); if ((u.kv === 'nein' || u.rv === 'nein') && !txt(u.svGrund)) g('euSvGrund');
    if (!jn(u.suche)) g('euSuche'); else if (u.suche === 'ja') { if (!sucheGut(u, tag)) g('euSuchZeit'); else if (!jn(u.suchMehr)) g('euSuchMehr'); if (!jn(u.gemeldet)) g('euGemeldet'); }
    if (taetig(u) && !jn(u.ohne)) g('euOhne'); else if (ohneStreit(u, tag, ich(a).geb)) g('euOhne', 'widerspruch'); if (ohneArbeit(u, tag, ich(a).geb) === 'ja' && !txt(u.leben)) g('euLeben');
    if (!wahl(u.pause, PAUSE, true)) g('euPause'); else if (wahl(u.pause, PAUSE, true).length) { if (!jn(u.geld)) g('euGeld'); else if (u.geld === 'ja') { if (!geldGut(u, tag)) g('euGeldWas'); else if (!jn(u.geldMehr)) g('euGeldMehr'); } }
    return aus;
  }
  function arbeitGut(u, tag) { var z = satz(u.arbeit); return !!txt(z.ag) && zeitGut(z, tag) && !!stunden(z.stunden) && !!txt(z.ort); }
  function betriebGut(u, tag) { var z = satz(u.betrieb); return !!txt(z.firma) && zeitGut(z, tag) && !!stunden(z.stunden) && !!txt(z.ort); }
  function sucheGut(u, tag) { var z = satz(u.suchZeit); return !!vor(z.von, tag) && (z.bis === 'weiss' || !!nach(z.bis, z.von)); }
  function geldGut(u, tag) { var z = satz(u.geldWas); return !!txt(z.art) && !!txt(z.stelle) && !!vor(z.von, tag) && (z.bis === 'weiss' || !!nach(z.bis, z.von)); }
  // Punkt 2.1 d „derzeit oder … seit dem Zeitpunkt der Einreise … weder nichtselbständig noch selbständig“: folgt nur aus zweimal „nein“. Mit einer Arbeit, früher oder jetzt, kann es trotzdem Zeiten ohne geben → eigene Frage
  function taetig(u) { return !!jn(u.angestellt) && !!jn(u.selbst) && (u.angestellt === 'ja' || u.selbst === 'ja'); }
  // Alles Genannte ist zu Ende, weitere Arbeitgeber oder Betriebe gibt es nicht: „nie ohne Arbeit“ kann nicht stimmen
  // geb: Wer als Kind einreiste oder hier geboren ist, hatte vor der ersten Arbeit immer eine Zeit ohne. Ob der Vordruck sie meint, sagt er nicht → kein Widerspruch, kein Kreuz, selbst eintragen (kindheit)
  function ohneStreit(u, tag, geb) {
    if (!taetig(u) || u.ohne !== 'nein') return false; var zu = function (an, gut, z, mehr) { return u[an] !== 'ja' || (gut(u, tag) && !laeuft(satz(u[z]), tag) && u[mehr] === 'nein'); };
    return (zu('angestellt', arbeitGut, 'arbeit', 'arbeitMehr') && zu('selbst', betriebGut, 'betrieb', 'betriebMehr')) || luecke(u, tag, geb) === 'ja';
  }
  // Mindestens ein ganzer Kalendermonat ohne genannte Tätigkeit zwischen Einreise und heute (die Einreise steht nur als Monat da), und weitere gibt es nicht
  function minderjaehrig(u, tag, geb) { var g = A().datum(geb), e = monat(u.einreise, tag); if (!g || !e) return false; g = g.split('.'); return +e.slice(3) * 12 + +e.slice(0, 2) < (+g[2] + 18) * 12 + +g[1]; }
  function kindheit(u, tag, geb) { return taetig(u) && u.ohne === 'nein' && minderjaehrig(u, tag, geb) && spaet(u, tag) && !ohneStreit(u, tag, geb); }
  // Zwischen Einreise und der ersten genannten Tätigkeit liegt mindestens ein ganzer Monat
  function spaet(u, tag) { var l = [['angestellt', arbeitGut, 'arbeit'], ['selbst', betriebGut, 'betrieb']].filter(function (q) { return u[q[0]] === 'ja' && q[1](u, tag); }).map(function (q) { var d = vor(satz(u[q[2]]).seit, tag).split('.'); return +d[2] * 12 + +d[1]; }), e = monat(u.einreise, tag); return !!l.length && Math.min.apply(null, l) - (+e.slice(3) * 12 + +e.slice(0, 2)) > 1; }
  // 'ja' | '' ; die Zeit vor der ersten Tätigkeit zählt nicht, wenn die Person bei der Einreise minderjährig war
  function luecke(u, tag, geb) {
    var nr = function (d) { var x = d.split('.'); return +x[x.length - 1] * 12 + +x[x.length - 2]; }, von = monat(u.einreise, tag), l = [], ende = +tag.slice(0, 4) * 12 + +tag.slice(5, 7); if (!von) return '';
    if (![['angestellt', arbeitGut, 'arbeit', 'arbeitMehr'], ['selbst', betriebGut, 'betrieb', 'betriebMehr']].every(function (q) { if (u[q[0]] !== 'ja') return true; if (!q[1](u, tag) || u[q[3]] !== 'nein') return false; var z = satz(u[q[2]]); l.push([nr(vor(z.seit, tag)), laeuft(z, tag) ? ende : nr(A().datum(z.bis))]); return true; })) return '';
    var bis = nr(von), offen1 = false; l.sort(function (x, y) { return x[0] - y[0]; }); if (l.length && minderjaehrig(u, tag, geb)) bis = Math.max(bis, l[0][0]); l.forEach(function (x) { if (x[0] - bis > 1) offen1 = true; bis = Math.max(bis, x[1]); }); return offen1 || ende - bis > 1 ? 'ja' : '';
  }
  function ohneArbeit(u, tag, geb) { return u.angestellt === 'nein' && u.selbst === 'nein' ? 'ja' : taetig(u) && !ohneStreit(u, tag, geb) && !kindheit(u, tag, geb) ? jn(u.ohne) : ''; }

  // ---------- Einträge ----------
  function eintraege(H, a, privat, tag, f) {
    var w = H.werkzeug(a, privat, f.vordruck), t = w.t, x = w.x, i0 = ich(a); t('kopf', w.name(i0));
    if (f.vordruck === 'KG12A') {
      var q = pflege(H, a).filter(function (y) { return y.i === f.person; })[0]; if (!q) return w.aus; var p = q.p, o = pkAngaben(p, tag), e = wahl(o.eltern, ELTERN) || [], b = wahl(o.besuch, BESUCH) || [];
      t('tel', i0.tel); t('nach', p.nach); t('vor', p.vor); t('geb', vor(p.geb, tag)); t('seit', vor(o.seit, tag));
      if (/^(kurz|lang)$/.test(o.dauer)) { if (nach(o.bis, vor(o.seit, tag))) { x('d_' + o.dauer); t('d_' + o.dauer + 'Bis', nach(o.bis, vor(o.seit, tag))); } } else if (einer(o.dauer, DAUER)) x('d_' + o.dauer);
      if (einer(o.umfang, ['teil', 'ganz'])) x('u_' + o.umfang);
      if (o.erlaubnis === 'ja') { x('erteilt'); t('amt', o.amt); if (o.erlaubnisAm !== 'weiss') t('erteiltAm', vor(o.erlaubnisAm, tag)); } else if (o.erlaubnis === 'nein') { x('nichtErteilt'); t('nichtWeil', o.erlaubnisGrund); }
      if (e.indexOf('bekannt') >= 0) { if (txt(o.namen)) { x('heissen'); t('namen', o.namen); } if (txt(o.wo) && o.wo !== 'weiss') { x('wohnen'); t('wo', o.wo); } } if (e.indexOf('unbekannt') >= 0) x('unbekannt'); if (e.indexOf('verstorben') >= 0) x('verstorben');
      if (/^(vater|mutter|andere)$/.test(o.bisher)) { x('b_' + o.bisher); if (o.bisher === 'andere') t('bisherWer', o.bisherWer); if (o.bisherKasse !== 'weiss') t('bisherKasse', o.bisherKasse); }
      if (!(b.indexOf('nie') >= 0 && b.indexOf('besuch') >= 0)) b.forEach(function (k) { x('k_' + k); }); if (b.indexOf('besuch') >= 0 && b.indexOf('nie') < 0) t('besuchWie', o.besuchWie); if (b.indexOf('kontakt') >= 0) t('kontaktWie', o.kontaktWie); return w.aus;
    }
    if (!eu(H, a)) return w.aus; var u = angaben(a, tag), k = function (n, v) { if (jn(v)) x(n + (v === 'ja' ? 'j' : 'n')); }, bis = function (n, z, v) { if (z !== 'weiss') t(n, nach(z, v)); }, ad = H.anschrift(i0), pa = wahl(u.pause, PAUSE, true);
    t('name', w.name(i0)); if (ad) t('anschrift', ad + ', Deutschland'); t('staat', i0.staat); t('einreise', monat(u.einreise, tag)); k('dar', u.aufenthaltDauer);
    k('a', u.angestellt); if (u.angestellt === 'ja' && arbeitGut(u, tag)) { var z = satz(u.arbeit); t('a_ag', z.ag); t('a_seit', vor(z.seit, tag)); bis('a_bis', z.bis, z.seit); t('a_std', stunden(z.stunden) + ' Std.'); t('a_ort', z.ort); }
    k('b', u.selbst); if (u.selbst === 'ja' && betriebGut(u, tag)) { var y = satz(u.betrieb); t('b_firma', y.firma); t('b_seit', vor(y.seit, tag)); bis('b_bis', y.bis, y.seit); t('b_std', stunden(y.stunden) + ' Std.'); t('b_ort', y.ort); }
    k('kv', u.kv); k('rv', u.rv); if (u.kv === 'nein' || u.rv === 'nein') t('svGrund', u.svGrund);
    k('c', u.suche); if (u.suche === 'ja') { if (sucheGut(u, tag)) { t('c_von', vor(satz(u.suchZeit).von, tag)); bis('c_bis', satz(u.suchZeit).bis, satz(u.suchZeit).von); } k('aa', u.gemeldet); }
    k('d', ohneArbeit(u, tag, i0.geb)); if (ohneArbeit(u, tag, i0.geb) === 'ja') t('leben', u.leben);
    if (pa) { PAUSE.forEach(function (m) { k('p_' + m, pa.indexOf(m) >= 0 ? 'ja' : 'nein'); }); if (pa.length) { k('geld', u.geld); if (u.geld === 'ja' && geldGut(u, tag)) { var m = satz(u.geldWas); t('g_art', m.art); t('g_stelle', m.stelle); t('g_von', vor(m.von, tag)); bis('g_bis', m.bis, m.von); } } }
    return w.aus;
  }

  // ---------- Von Hand ----------
  function hand(H, a, tag, f) {
    var aus = ['kindergeldnummer', 'unterschrift'], dazu = function (k) { if (aus.indexOf(k) < 0) aus.push(k); };
    if (f.vordruck === 'KG12A') {
      var o = pkAngaben((a.personen || [])[f.person], tag); if (!txt(ich(a).tel)) dazu('telefon'); if (o.erlaubnisAm === 'weiss' && o.erlaubnis === 'ja') dazu('pkErlaubnisAm'); if (o.wo === 'weiss' && (o.eltern || []).indexOf('bekannt') >= 0) dazu('pkWo');
      if (o.bisher === 'weiss') dazu('pkBisher'); if (/^(vater|mutter|andere)$/.test(o.bisher)) { dazu('pkNummer'); if (o.bisherKasse === 'weiss') dazu('pkKasse'); } if (o.dauer === 'kurz' || o.umfang === 'teil') dazu('pkMoeglich'); /* § 32 Abs. 1 Nr. 2 EStG: auf längere Dauer berechnetes Band, in den Haushalt aufgenommen */ dazu('pkSonst'); return aus;
    }
    var u = angaben(a, tag), voll = function (an, mehr) { if (u[an] === 'ja' && u[mehr] === 'ja') dazu('eu' + mehr.charAt(0).toUpperCase() + mehr.slice(1)); }; dazu('antragVomEu'); dazu('nachweis:wohnung'); if (kindheit(u, tag, ich(a).geb)) dazu('euOhneSelbst'); if (u.aufenthaltDauer === 'ja') dazu('nachweis:dauer'); if (u.angestellt === 'ja') { if (arbeitGut(u, tag) && laeuft(satz(u.arbeit), tag)) { dazu('kg54'); dazu('nachweis:lohn'); } }
    voll('angestellt', 'arbeitMehr'); voll('selbst', 'betriebMehr'); voll('suche', 'suchMehr'); if ((wahl(u.pause, PAUSE, true) || []).length) voll('geld', 'geldMehr');
    if (u.selbst === 'ja') dazu('nachweis:selbst'); if (u.kv === 'ja' || u.rv === 'ja') dazu('nachweis:sv'); if (u.suche === 'ja' && u.gemeldet === 'ja') dazu('nachweis:suche'); return aus;
  }

  // ---------- Felder (am Seitenbild geprüft am 27.12.2026) ----------
  function kg12a() {
    var P = 'topmostSubform[0].Page1[0].', k = P + 'Kopfzeile[0].Kopfangaben[0].', z = P + 'Angaben-zum-Kind[0].Pkt-1-Zeile-2[0].', q = P + '#area[5].Frage-', b = q + '2[0].#area[', d = q + '4[0].#area[', e = q + '5[0].#area[', s = q + '6[0].#area[', v = q + '7[0].';
    return { kopf: k + 'Name_Vorname_KGB[0]', tel: k + 'Telefon[0]', nach: z + 'Familienname[0]', vor: z + 'Vorname[0]', geb: z + 'Geburtsdatum[0]', seit: q + '1[0].lebt-in-meinem-HH[0]', d_kurz: b + '9].vorübergehend[0]', d_kurzBis: b + '9].vorübergehend-bis[0]', d_lang: b + '10].für-längere-Zeit[0]', d_langBis: b + '10].für-längere-Zeit-bis[0]', d_offen: b + '11].unbestimmte-Dauer[0]', d_adoption: b + '11].Ziel-Adoption[0]',
      u_teil: q + '3[0].teilweise[0]', u_ganz: q + '3[0].vollständig[0]', amt: d + '15].lebt-in-meinem-HH[1]' /* heißt im PDF wie Frage 1 */, erteilt: d + '16].erteilt[0]', erteiltAm: d + '16].erteilt-am[0]', nichtErteilt: d + '17].nicht-erteilt[0]', nichtWeil: d + '17].nicht-erteilt-weil[0]',
      heissen: e + '20].heißen[0]', namen: e + '20].leibliche-Eltern-Namen[0]', wohnen: e + '21].wohnen[0]', wo: e + '21].leibliche-Eltern-Anschrift[0]', unbekannt: e + '22].nicht-bekannt[0]', verstorben: e + '22].verstorben[0]', b_vater: s + '25].Vater[0]', b_mutter: s + '25].Mutter[0]', b_andere: s + '26].Sonst-Person[0]', bisherWer: s + '26].Sonst-Person-Name[0]', bisherKasse: s + '27].Familienkasse[0]',
      k_nie: v + 'besuchen-Kind-nicht[0]', k_besuch: v + '#area[30].besuchen-Kind[0]', besuchWie: v + '#area[30].besuchen-Dauer[0]', k_kontakt: v + '#area[31].sonst-Kontakt[0]', kontaktWie: v + '#area[31].sonst-Kontakt-Umfang[0]' };
  }
  function aneu() {
    var P = 'topmostSubform[0].Page', o = P + '1[0].Frage-1[0].', g = o + 'Angaben-P-1[0].', a = P + '1[0].Frage-2\\.1[0].Frage-2\\.1a[0].', b = P + '1[0].Frage-2\\.1[0].Frage-2\\.1b[0].', s = b + 'Sozialversicherung[0].#area[', c = P + '2[0].#area[0].Frage-2\\.1c[0].#area[', d = P + '2[0].#area[0].Frage-2\\.1d[0].', e = P + '2[0].#area[6].#area[', h = e + '12].';
    return { kopf: P + '1[0].Kopfzeile[0].#area[2].Name_Vorname_KGB[0]', name: g + 'Name-Antragsteller[0]', anschrift: g + 'Anschrift-Antragsteller[0]', staat: g + 'Staatsangehörigkeit[0]', einreise: g + 'Einreisedatum[0]', darj: o + 'Aufenthaltsrecht[0].DAR-ja[0]', darn: o + 'Aufenthaltsrecht[0].DAR-nein[0]',
      aj: a + '#area[11].ja-2\\.1a[0]', an: a + '#area[11].nein-2\\.1a[0]', a_ag: a + 'AG-2\\.1a[0]', a_seit: a + '#area[12].seit-2\\.1a[0]', a_bis: a + '#area[12].bis-2\\.1a[0]', a_std: a + '#area[12].AZ-2\\.1a[0]', a_ort: a + 'Besch\\.ort-2\\.1a[0]',
      bj: b + '#area[14].ja-2\\.1b[0]', bn: b + '#area[14].nein-2\\.1b[0]', b_ort: b + 'Besch\\.ort-2\\.1b[0]', b_firma: b + 'Firma-2\\.1b[0]', b_seit: b + '#area[15].seit-2\\.1b[0]', b_bis: b + '#area[15].bis-2\\.1b[0]', b_std: b + '#area[15].AZ-2\\.1b[0]',
      kvj: s + '17].KV-ja[0]', kvn: s + '17].KV-nein[0]', rvj: s + '18].RV-ja[0]', rvn: s + '18].RV-nein[0]', svGrund: b + 'Grund-2\\.1b[0]', cj: c + '2].ja-2\\.1c[0]', cn: c + '2].nein-2\\.1c[0]', c_von: c + '3].von-2\\.1c[0]', c_bis: c + '3].bis-2\\.1c[0]', aaj: c + '4].AA-ja[0]', aan: c + '4].AA-nein[0]',
      dj: d + 'ja-2\\.1d[0]', dn: d + 'nein-2\\.2d[0]' /* heißt im PDF 2.2d */, leben: d + 'Lebensunterhalt[0]', p_aloj: e + '7].alo-ja[0]', p_alon: e + '7].alo-nein[0]', p_krankj: e + '8].krank-ja[0]', p_krankn: e + '8].krank-nein[0]', p_mutterj: e + '9].Mutter-ja[0]', p_muttern: e + '9].Mutter-nein[0]', p_kindj: e + '10].Kind-ja[0]', p_kindn: e + '10].Kind-nein[0]', p_unfallj: e + '11].AU-ja[0]', p_unfalln: e + '11].AU-nein[0]',
      geldj: h + '#area[13].Geld-ja[0]', geldn: h + '#area[13].Geld-nein[0]', g_art: h + 'Art-Geldleistung[0]', g_stelle: h + 'Stelle[0]', g_von: h + '#area[14].Geld-von[0]', g_bis: h + '#area[14].Geld-bis[0]' };
  }
  var FASSUNGEN = [
    { id: 'KG12A-2026-04', xfa: true, art: 'KG12A', name: 'Erklärung für ein Pflegekind (KG 12a)', stand: 'April 2026', pruef: [[39, '9d1f916c51678']], felder: kg12a() },
    { id: 'KG1ANEU-2026-07', xfa: true, art: 'KG1ANEU', name: 'Anlage EU (KG 1-AnEU)', stand: 'Juli 2026', pruef: [[54, '1e1ad6e5b16d34']], felder: aneu() }
  ];
  return { FASSUNGEN: FASSUNGEN, DAUER: DAUER, ELTERN: ELTERN, BISHER: BISHER, BESUCH: BESUCH, PAUSE: PAUSE, frisch: frisch, angaben: angaben, setz: setz, pkAngaben: pkAngaben, setzPk: setzPk, PKWECHSELT: PKWECHSELT, ohneArbeit: ohneArbeit, taetig: taetig, fremd: fremd, ausland: ausland, eu: eu, pflege: pflege, formulare: formulare, offen: offen, eintraege: eintraege, hand: hand };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = KindergeldWeitere;
