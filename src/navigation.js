// Einheitliche Navigation in Ebenen (für alle Ansichten und Unterseiten der App).
// - Die App beschreibt, wo man gerade ist: ebene() = { pfad: 'sparen/schulden', tiefe: 2 }. Start hat Tiefe 0.
// - „Eine Ebene hoch“ macht immer die App selbst (hoch()); diese Datei ruft es auf für den Zurück-Knopf oben links,
//   die Zurück-Taste von Android, Browser-Zurück und das seitliche Wischen auf dem iPhone.
// - Verlauf: Jede tiefere Ebene bekommt einen Eintrag im Browser-Verlauf (History API, pushState). Geht die App
//   eine Ebene hoch, geht der Verlauf mit (history.go), damit Browser-Zurück und Wischen genau eine Ebene hoch führen
//   und Vorwärts (Wischen vom rechten Rand, Browser-Vorwärts) die Ebene wieder öffnet (vor()).
// - Gemeinsamer Zurück-Knopf: kopfHtml() (beim Bauen in die Vorlage eingesetzt, Marke <!--ZURUECK-->) und kopf()
//   (zur Laufzeit). Aussehen wie im Pflege-Assistenten: Textknopf „← Zurück“ oben links in einer Kopfzeile.
var Navigation = (function () {
  'use strict';

  // ---------- Gemeinsamer Zurück-Knopf ----------
  function attr(s) { return String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  // o: { id: Knopf-ID, cls: weitere Klassen am Knopf, kid: ID der Kopfzeile, hidden: Kopfzeile zuerst versteckt,
  //     eigen: der Knopf hat einen eigenen Klick (Schritt zurück in einer Fragenfolge), nicht über zurueck() }
  function kopfHtml(o) {
    o = o || {};
    return '<div class="pa-zeile nav-kopf"' + (o.kid ? ' id="' + attr(o.kid) + '"' : '') + (o.hidden ? ' hidden' : '') + '>' +
      '<button type="button" class="linkbtn pa-zur' + (o.cls ? ' ' + attr(o.cls) : '') + '"' + (o.id ? ' id="' + attr(o.id) + '"' : '') + (o.eigen ? '' : ' data-nav-zurueck') + '>' +
      '<span class="nav-pfeil" aria-hidden="true">←</span> <span data-t="nav.zurueck">Zurück</span></button></div>';
  }
  // Dasselbe als Element (ohne innerHTML); t: Übersetzungsfunktion der App
  function kopf(doc, t, o) {
    o = o || {}; doc = doc || document;
    var z = doc.createElement('div'); z.className = 'pa-zeile nav-kopf'; if (o.kid) z.id = o.kid; if (o.hidden) z.hidden = true;
    var b = doc.createElement('button'); b.type = 'button'; b.className = 'linkbtn pa-zur' + (o.cls ? ' ' + o.cls : ''); if (o.id) b.id = o.id;
    b.setAttribute('data-nav-zurueck', '');
    var p = doc.createElement('span'); p.className = 'nav-pfeil'; p.setAttribute('aria-hidden', 'true'); p.textContent = '←';
    var s = doc.createElement('span'); s.setAttribute('data-t', 'nav.zurueck'); s.textContent = t ? t('nav.zurueck') : 'Zurück';
    b.appendChild(p); b.appendChild(doc.createTextNode(' ')); b.appendChild(s); z.appendChild(b);
    return z;
  }
  // Marken in der Vorlage ersetzen: <!--ZURUECK--> oder <!--ZURUECK id=briefZurueck cls=us-zurueck kid=briefeKopf hidden=1-->
  function vorlage(html) {
    return html.replace(/<!--ZURUECK((?:\s+[a-z]+=[A-Za-z0-9_-]+)*)\s*-->/g, function (m, a) {
      var o = {}; (a.match(/[a-z]+=[A-Za-z0-9_-]+/g) || []).forEach(function (x) { var i = x.indexOf('='); o[x.slice(0, i)] = x.slice(i + 1); });
      return kopfHtml(o);
    });
  }

  // ---------- Ebenen und Verlauf ----------
  var app = null, st = [], k = 0, sitzung = '', warte = null, neuUm = 0, spaet = null, geplant = false, stumm = false, zurueckLauf = false;
  function zustand(e, i) { return { solo: sitzung, i: i, t: e.tiefe, p: e.pfad }; }
  function adresse(e) { return '#' + String(e.pfad).split('/')[0]; }
  function setze(art, e, i) { try { history[art](zustand(e, i), '', adresse(e)); } catch (x) { /* ohne Verlauf (z. B. file: in alten WebViews) */ } }
  // Offenes Blatt über der Ansicht (Antrag, Antragsmappe, Ausfüllhilfe: #app.pm) ist eine eigene Ebene. Sonst führte Browser-Zurück von der Startseite aus mitten im Antrag ganz aus SoLo hinaus
  // (Fund 26.12.2026, Test [zurueck-blatt]). Ein Zurück geht im Blatt eine Seite zurück (app.hoch), danach bekommt das noch offene Blatt wieder seinen Eintrag
  var BLATT = '/blatt', STUFE = /\/stufe\d+/;
  // Seiten innerhalb einer Prüfung (Pflegegutachten, erweiterungen/vorschau.js window.Stufen: tiefe(), hoch()) sind eigene Ebenen: „Zurück“ geht eine Seite zurück
  function stufen() { return typeof window !== 'undefined' && window.Stufen ? window.Stufen.tiefe() : 0; }
  function appEbene() { var e = app.ebene(), n = stufen(); return n ? { pfad: e.pfad + '/stufe' + n, tiefe: e.tiefe + n } : e; }
  function ebene() { var e = appEbene(), a = typeof document !== 'undefined' && document.getElementById('app'); var m = e.tiefe === 0 && typeof window !== 'undefined' && window.Menue && window.Menue.offen(); // Startseite: offenes Menü ebenso, sonst verließe Browser-Zurück SoLo
    return m || (a && a.classList.contains('pm')) ? { pfad: e.pfad + BLATT, tiefe: e.tiefe + 1 } : e; }
  // ---------- Gleiche Stelle nach „Zurück“ (eine Lösung für alle Seiten; Tests [erg-rueckweg], [klick-ziele]) ----------
  // Beim Tiefergehen merkt sich die Ebene darüber den angetippten Knopf und wo er stand, dazu die Rollhöhe (nur im Arbeitsspeicher, nur für diesen Vorgang). Zurück steht der Knopf wieder
  // dort; gibt es ihn nicht mehr, gilt die Rollhöhe. Menü, Logo und „Später weitermachen“ sind kein Zurück: Dort beginnt die Seite oben
  var klick = null, KEINZURUECK = '#appnav, #mnLogo, .spaeter-k, .ac-spaeter', KNOPF = 'button, a[href], summary';
  function rollen() { return typeof window !== 'undefined' && window.scrollY || 0; }
  function vorgang() { return app && app.vorgang ? app.vorgang() : ''; }
  function ankerVon(z) {
    var e = z && z.closest && z.closest(KNOPF), b = e && e.closest('[id]'); if (!e) return null;
    return { el: e, id: b ? b.id : '', n: b && b !== e ? [].indexOf.call(b.querySelectorAll(KNOPF), e) : -1, top: e.getBoundingClientRect().top };
  }
  function ankerDa(a) {
    var e = a && a.el, b = a && a.id && document.getElementById(a.id); if (!a) return null;
    if (!e.isConnected) e = !b ? null : a.n < 0 ? b : b.querySelectorAll(KNOPF)[a.n]; // Seite inzwischen neu gezeichnet
    return e && e.getClientRects().length ? e : null;
  }
  // Jeder neue Klick beendet das Nachstellen der Stelle: Sonst rollte SoLo die nächste Seite, wenn jemand gleich weitertippt (Fund 28.12.2026)
  function merkeKlick(ev) { stelle.nr++; try { klick = { pfad: ebene().pfad, y: rollen(), anker: ankerVon(ev.target), vg: vorgang(), fragen: !!(window.PcAnsicht && window.PcAnsicht.fragenOffen && window.PcAnsicht.fragenOffen()), frei: !(ev.target && ev.target.closest && ev.target.closest(KEINZURUECK)) }; merkeBlatt(ev.target); } catch (x) { klick = null; } }
  // Seiten in einem offenen Antrag sind keine eigene Ebene: Stelle je Seite merken. Nach „Weiter“ beginnt die Seite beim Zurückgehen wie bisher oben (Fund 28.12.2026, Test [erg-rueckweg])
  var blatt = {}, blattVor = '';
  function blattSeite() { var b = document.getElementById('aw'), h = b && !b.hidden && b.querySelector('h2'), A = window.AntragswegApp; return h && A && A.offenId ? A.offenId() + '|' + h.textContent : ''; }
  function merkeBlatt(z) { var s = blattSeite(), k = s && z && z.closest && z.closest(KNOPF); if (!k || !k.closest('#aw') || k.closest('[data-nav-zurueck]')) return; var F = window.Antragsfragen, schluss = !!k.closest('#aw').querySelector('.fs-liste') /* „Deine Formulare“: eine Liste, keine Frage; „Fehlendes ergänzen“ und zurück an dieselbe Stelle */ || F && F.seite && /^(schluss|angaben)/.test(String(F.seite() || '')) /* „Stimmt alles?“ ist eine Liste zum Ansehen: nach „Ja, das stimmt so“ und zurück an dieselbe Stelle */; if (k.classList.contains('aw-weiter') && !schluss) delete blatt[s]; else blatt[s] = klick; }
  function blattZurueck(von) { if (von !== ebene().pfad) { blatt = {}; return; } var alt = blattVor, bis = Date.now() + 800;
    (function warte() { // manche Seiten zeichnen sich erst nach dem Laden der Vordrucke
      var s = blattSeite(), k = blatt[s]; if (s === alt && Date.now() < bis) { setTimeout(warte, 30); return; } if (k && s !== alt) { delete blatt[s]; stelle(k); }
    })();
  }
  // s = { y, anker, vg }. Mehrmals, weil sich Listen am PC erst danach zeichnen; aber nur, solange niemand sonst gerollt hat (Person, Rollbalken, Sprung der App). Nach der ersten Runde
  // (fest = false) zählt zweierlei noch nicht als fremdes Rollen: ein Sprung ganz nach oben (die App rollt oft selbst an den Anfang) und eine Seite, die sich gerade erst aufbaut: Dann hat sich
  // auch der Platz des Knopfs auf der Seite verschoben (ort). Steht er noch, wo er war, hat jemand gerollt
  function stelle(s) {
    if (!s || (s.vg !== undefined && s.vg !== vorgang())) return; var zeiten = [0, 60, 100, 150], ist = -1, ort = null, fest = false, lauf = ++stelle.nr, pfad = ebene().pfad;
    (function los() {
      if (lauf !== stelle.nr || ebene().pfad !== pfad || (window.Menue && window.Menue.offen())) return; // Menü schon offen: nicht dazwischenfunken
      if (s.fragen && window.PcAnsicht && window.PcAnsicht.fragenFuer) window.PcAnsicht.fragenFuer(true);
      var e = ankerDa(s.anker), da = e ? rollen() + e.getBoundingClientRect().top : null, z = e ? da - s.anker.top : s.y, f = document.activeElement;
      if (ist >= 0 && Math.abs(rollen() - ist) > 2 && (fest || (rollen() > 2 && da !== null && ort !== null && Math.abs(da - ort) <= 2))) return;
      try { if (Math.abs(rollen() - z) > 2) window.scrollTo(0, z); if (e && (!f || f === document.body || !f.getClientRects().length)) e.focus({ preventScroll: true }); } catch (x) { return; }
      ist = rollen(); ort = da; fest = !s.anker || !!(e && zeiten.length < 4); if (zeiten.length > 1) { zeiten.shift(); setTimeout(los, zeiten[0]); }
    })();
  }
  stelle.nr = 0;
  // Wer schon weitertippt, rollt oder eine Taste drückt, bestimmt selbst: Danach springt die Seite nicht mehr unter dem Finger weg (Fund 28.12.2026: Nach „Zurück“ ging ein schneller Tipp auf
  // die nächste Kachel ins Leere, weil die Seite 60 ms später noch einmal rollte)
  function halt() { stelle.nr++; }
  // Führt ein Knopf quer in einen anderen Bereich (Meine Anträge → Antragsmappe unter „Leistungen“), hat der Verlauf dafür keine tiefere Ebene. Die Stelle dann je Seite merken,
  // einmal einsetzen, beim Weg über Menü oder Logo vergessen (Fund 28.12.2026, Test [erg-rueckweg])
  var quer = {};
  function merkeQuer(cur, e) { if (!klick || zurueckLauf || e.pfad === cur.pfad) return; if (!klick.frei) quer = {}; else if (klick.pfad === cur.pfad) quer[cur.pfad] = klick; }
  // schon: Der Verlauf hat die Stelle eben selbst gesetzt (aus einer tieferen Ebene zurück). Die quer gemerkte ist dann älter und rollte sonst wieder nach oben (Fund 29.12.2026)
  function querZurueck(von, schon) { blattZurueck(von); var p = ebene().pfad, s = quer[p]; if (p === von || !s) return; delete quer[p]; if (!schon) stelle(s); }
  function gleich(a, b) { return a && b && a.pfad === b.pfad && a.tiefe === b.tiefe; }

  // Stand der App mit dem Verlauf abgleichen. nachVor: nach Vorwärts nicht zurückspringen, nur ersetzen.
  function abgleich(nachVor) {
    if (!app || stumm) return;
    if (typeof window !== 'undefined' && window.Spaeter) window.Spaeter.melde(); // „Aufhören und später weitermachen“
    if (warte) { warte.nochmal = true; return; }
    var e = ebene(), cur = st[k], hs = null;
    try { hs = history.state; } catch (x) { /* ohne Verlauf */ }
    // Ein Link (#ansicht) hat einen eigenen Eintrag angelegt: übernehmen statt einen weiteren anzulegen.
    // Folgt die App der neuen Adresse erst noch (hashchange kommt nach einem schon geplanten Abgleich, z. B. Klick und gleich danach
    // ein Link), die Adresse nicht mit der alten Ansicht überschreiben; sonst geht der Link verloren (App-Test Pflege, CI 05.12.2026).
    if (!(hs && hs.solo === sitzung) && app.folgtAdresse && app.folgtAdresse()) return;
    if (!(hs && hs.solo === sitzung)) { k++; st.length = k; st[k] = e; setze('replaceState', e, k); return; }
    if (gleich(e, cur)) { if (location.hash !== adresse(e)) setze('replaceState', e, k); return; }
    if (e.tiefe > cur.tiefe) { if (klick && klick.pfad === cur.pfad) cur.stelle = klick; k++; st.length = k; st[k] = e; neuUm = Date.now(); setze('pushState', e, k); return; }
    if (!nachVor) merkeQuer(cur, e);
    if (e.tiefe === cur.tiefe || nachVor || k === 0) { st[k] = e; setze('replaceState', e, k); return; }
    // höher: im Verlauf zurück bis zum Eintrag dieser Ebene (größter Eintrag mit Tiefe <= neue Tiefe)
    var j = k - 1; while (j > 0 && st[j].tiefe > e.tiefe) j--;
    // Kein Eintrag dieser Ebene da (z. B. Ergebnis direkt geöffnet, dann „ändern“): den darüber behalten, nicht überschreiben. Sonst fehlt die Startseite im Verlauf und Browser-Zurück verlässt die App
    if (st[j].tiefe < e.tiefe) j++; if (j === k) { st[k] = e; setze('replaceState', e, k); return; }
    if (st[j].stelle && st[j].pfad === e.pfad) { e.stelle = st[j].stelle; if (zurueckLauf || (klick && klick.frei && cur.pfad === e.pfad + BLATT)) stelle(e.stelle); }
    warte = { e: e, j: j, nochmal: false };
    // Kein popstate in 1,5 s: weiter ohne ihn. Kommt er doch noch (langsames Gerät), gehört er zu diesem Schritt und ist kein „Zurück“ der Person (spaet, höchstens 5 s)
    setTimeout(function () {
      if (!warte || warte.e !== e) return; var w = warte; warte = null; k = j; st[k] = e; st.length = k + 1; setze('replaceState', e, k);
      spaet = w; setTimeout(function () { if (spaet === w) spaet = null; }, 5000); abgleich(false);
    }, 1500);
    try { history.go(j - k); } catch (x) { warte = null; st[k] = e; setze('replaceState', e, k); }
  }
  function planen() {
    if (geplant || !app) return;
    geplant = true;
    setTimeout(function () { geplant = false; abgleich(false); }, 0);
  }
  function beiPop(ev) {
    var s = ev.state;
    var unser = s && s.solo === sitzung && typeof s.i === 'number';
    if (warte) {
      var w = warte; warte = null;
      k = unser ? s.i : w.j; // fremder Eintrag (z. B. von einem Link #…): übernehmen
      st[k] = w.e; st.length = Math.max(st.length, k + 1); setze('replaceState', w.e, k);
      // Hat die Person inzwischen weitergetippt, gilt, was sie jetzt sieht: sofort abgleichen, nicht erst danach. Gleich nach dem popstate kommt das hashchange dazu; stünde
      // dann noch die alte Adresse (#start) da, folgte die App ihr und würfe die Person zurück (Fund 25.12.2026, Test [nav-ruecksprung])
      abgleich(false);
      return;
    }
    if (!unser) return; // fremder Eintrag (vor dem Start der App): die App folgt dann der Adresse (hashchange)
    var n = s.i, sp = spaet; spaet = null;
    if (sp && n === sp.j && n < k) { k = n; st[k] = sp.e; setze('replaceState', sp.e, k); abgleich(false); return; }
    if (n < k) {
      // „Zurück“ gedrückt, bevor der letzte Schritt im Verlauf stand (langsames Handy): Der Browser zählt vom Eintrag davor und landet eins zu weit. Die Person hat einmal gedrückt, also nur eine Ebene
      // (Fund 28.12.2026: aus der Sprachwahl bis in die Antragsauswahl statt in den Antrag, Test [nav-ruecksprung]). Ein Sprung über den Verlauf des Browsers kommt nie so kurz nach dem Tipp
      var schritte = k - n > 1 && Date.now() - neuUm < 400 ? k - n - 1 : k - n, alt = st[n], jetzt = ebene(), von = jetzt.pfad, offen = klick && klick.frei && klick.pfad === st[k].pfad && jetzt.tiefe > st[k].tiefe ? klick : null; /* offen: Schritt noch gar nicht vermerkt */
      k = n; st[n] = { pfad: s.p, tiefe: s.t };
      for (var i = 0; i < schritte; i++) if (!eineEbeneHoch()) break;
      var nr = stelle.nr; if (alt && alt.stelle && ebene().pfad === alt.pfad) { st[n].stelle = alt.stelle; stelle(alt.stelle); }
      zurueckLauf = true; try { abgleich(false); } finally { zurueckLauf = false; } querZurueck(von, stelle.nr !== nr); if (offen && ebene().pfad === offen.pfad) stelle(offen);
    } else if (n > k) {
      k = n; st[n] = { pfad: s.p, tiefe: s.t };
      if (app.vor) try { app.vor(String(s.p).replace(BLATT, '').replace(STUFE, '')); } catch (x) { /* Ebene nicht mehr da */ }
      abgleich(true);
    }
  }
  // Erst das offene Menü (src/menue.js), dann offene Blätter und Dialoge schließen, dann eine Ebene hoch (ohne Zwischenabgleich; der folgt danach)
  function eineEbeneHoch() { blattVor = blattSeite(); if (typeof window !== 'undefined' && window.Menue && window.Menue.zu()) return true; stumm = true; try { return !!((app.schliessen && app.schliessen()) || (typeof window !== 'undefined' && window.Design && window.Design.hoch && window.Design.hoch()) || (stufen() && window.Stufen.hoch()) || (typeof window !== 'undefined' && window.Arbeitsplatz && window.Arbeitsplatz.hoch && window.Arbeitsplatz.hoch()) || app.hoch()); } finally { stumm = false; } }
  // Die App meldet einen Wechsel der Ansicht: sofort abgleichen (Adresse stimmt gleich), außer mitten in „eine Ebene hoch“
  function melde() { abgleich(false); }
  // Zurück-Knopf, Android-Taste, Rand-Wischen: eine Ebene hoch. false: schon ganz oben (Start)
  function zurueck() {
    if (!app) return false;
    var von = ebene().pfad; if (!eineEbeneHoch()) return false;
    var nr = stelle.nr; zurueckLauf = true; try { abgleich(false); } finally { zurueckLauf = false; } querZurueck(von, stelle.nr !== nr);
    return true;
  }

  // Rückfall für die iPhone-App, wenn das native Wischen fehlt: Wischen vom linken Rand = zurück, vom rechten Rand = vorwärts
  // (bei Schrift von rechts nach links umgekehrt, wie unter iOS)
  function randWischen() {
    var RAND = 24, WEG = 70, x0 = 0, y0 = 0, seite = '';
    document.addEventListener('touchstart', function (ev) {
      seite = '';
      if (!ev.touches || ev.touches.length !== 1) return;
      var p = ev.touches[0], b = window.innerWidth || 0;
      x0 = p.clientX; y0 = p.clientY;
      seite = x0 <= RAND ? 'links' : (b && x0 >= b - RAND ? 'rechts' : '');
    }, { passive: true });
    document.addEventListener('touchend', function (ev) {
      if (!seite || !ev.changedTouches || !ev.changedTouches.length) { seite = ''; return; }
      var p = ev.changedTouches[0], weit = seite === 'links' ? p.clientX - x0 : x0 - p.clientX, quer = Math.abs(p.clientY - y0);
      var rtl = document.documentElement.getAttribute('dir') === 'rtl', zur = (seite === 'links') !== rtl;
      seite = '';
      if (weit < WEG || quer > weit * 0.6) return;
      if (zur) zurueck(); else try { history.forward(); } catch (x) { /* kein Verlauf */ }
    }, { passive: true });
  }

  // a: { ebene(), hoch(), vor(pfad), schliessen(), folgtAdresse(), randWischen, vorgang() }
  function init(a) {
    app = a;
    sitzung = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    st = [ebene()]; k = 0; warte = null; spaet = null;
    setze('replaceState', st[0], 0);
    window.addEventListener('popstate', beiPop);
    // Der Browser rollt nach „Zurück“ sonst selbst, etwas später und an die falsche Stelle (die Seiten teilen sich ein Dokument). Beim Neuladen darf er es weiter
    try { history.scrollRestoration = 'manual'; window.addEventListener('pagehide', function () { history.scrollRestoration = 'auto'; }); window.addEventListener('pageshow', function () { history.scrollRestoration = 'manual'; }); } catch (x) { /* alte WebView */ }
    document.addEventListener('click', merkeKlick, true);
    ['pointerdown', 'touchstart', 'wheel', 'keydown'].forEach(function (t) { document.addEventListener(t, halt, { capture: true, passive: true }); });
    // ein Knopf für alle Zurück-Knöpfe; andere Klicks können die Ebene ändern: danach abgleichen
    document.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-nav-zurueck]') : null;
      if (b && !b.disabled) { ev.preventDefault(); zurueck(); return; }
      planen();
    });
    document.addEventListener('change', planen);
    if (a.randWischen) randWischen();
  }

  return {
    kopfHtml: kopfHtml, kopf: kopf, vorlage: vorlage, init: init, zurueck: zurueck, melde: melde, planen: planen, abgleich: abgleich, stelle: stelle, vorgang: vorgang, anker: ankerVon, letzter: function () { return klick; }, // zuletzt angetippter Knopf mit seiner Stelle (für src/schritte.js)
   
    tiefe: function () { return st[k] ? st[k].tiefe : 0; },
    pfad: function () { return app ? String(app.ebene().pfad) : ''; }, // wo man gerade ist, z. B. briefe/jc (src/spaeter.js)
    stand: function () { return { k: k, st: st.map(function (x) { return { pfad: x.pfad, tiefe: x.tiefe }; }), warte: !!warte }; }
  };
})();
if (typeof module !== 'undefined') module.exports = Navigation;
