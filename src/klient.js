// „Für Klient zusammenstellen“ (nur im Beratungsmodus): Die Beraterin hakt an, was der Klient bekommen soll –
// Ergebnis des Hilfen-Checks, Unterlagen-Laufzettel, offene Fristen, Musterschreiben aus der Antragsmappe (soweit vorhanden).
// Daraus entsteht EIN Blatt, wahlweise in der Sprache des Klienten mit Deutsch daneben. Weitergabe nur auf Knopfdruck:
// Drucken oder Teilen (Teilen-Menü des Handys). Kein Server, nichts geht automatisch raus. Kein neuer Rechtsinhalt:
// alle Texte kommen aus den vorhandenen Ergebnissen (ctx.inhalt). Alles nur über textContent (kein innerHTML).
// Vorgänge: der geöffnete, andere offene und gesperrte. Ein gesperrter wird erst nach Eingabe seiner PIN nur im Speicher
// entschlüsselt (ctx.oeffneGesperrt → Promise<Daten>); die Daten werden nie zurückgeschrieben. Falsche PIN: nicht verwendbar.
var Klient = (function () {
  'use strict';
  var ctx = null;
  var offen = false, zurueck = null;
  var vgId = null; // gewählter Vorgang (null = geöffneter Vorgang)
  var vgDaten = null; // Daten eines anderen Vorgangs, nur im Speicher
  var sprache = null; // Sprache des Klienten: Sprachcode oder 'de-einfach'
  var daneben = true; // Deutsch daneben
  var bis = ''; // Laufzettel: mitbringen bis (JJJJ-MM-TT)
  var wahl = {}; // Haken: 'h|id', 'u|id', 'f|id', 'b|id' → true/false
  var basis = null; // Inhalt in der Sprache der App (für die Auswahl-Liste)
  // Weitergabe an die SoLo-App des Klienten (QR-Code / SoLo-Datei, src/weitergabe.js)
  var modus = 'blatt'; // 'blatt' = ausgewählte Teile, 'vorgang' = ganzer Vorgang mit gespeicherten Eingaben
  var pin = ''; // Weitergabe-Code je Weitergabe (zufällig, 12 Zeichen, src/weitergabe.js codeVorschlag), nur im Speicher. Verschlüsselung ist Pflicht.
  var fremd = null; // Blatt aus einer Weitergabe (beim Klienten): nur ansehen, drucken, teilen
  var vwahl = {}; // ganzer Vorgang: gewählte Teile (Weitergabe.TEIL_IDS → false = abgewählt), 2-W2 13.12.2026

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function t(k, p) { return ctx.t(k, p); }

  function spracheTeile(s) { return s === 'de-einfach' ? { l: 'de', ein: true } : { l: s || 'de', ein: false }; }
  function mitDeutsch() { var s = spracheTeile(sprache); return daneben && s.l !== 'de'; }
  function inhaltIn(l, ein) { return ctx.inSprache(l, ein, function () { return ctx.inhalt(vgDaten); }); }

  // Standard: alles angehakt außer den Musterschreiben (enthalten Name und Anschrift aus der Antragsmappe)
  function gewaehlt(art, id) { var k = art + '|' + id; return Object.prototype.hasOwnProperty.call(wahl, k) ? wahl[k] : art !== 'b'; }

  // ---------- Dokument (rein: Inhalt in zwei Sprachen → Abschnitte mit Textpaaren) ----------
  // Ergebnis: { titel: {k, de}, kopf: {k, de}, abschnitte: [{ h: {k, de}, zeilen: [{ art: 'h3'|'p'|'li'|'small'|'pre', k, de }] }], rtl, l }
  function dokument() {
    if (fremd) return fremd;
    var s = spracheTeile(sprache), zwei = mitDeutsch();
    var A = inhaltIn(s.l, s.ein), D = zwei ? inhaltIn('de', false) : null;
    var tA = function (k, p) { return ctx.inSprache(s.l, s.ein, function () { return t(k, p); }); };
    var tD = function (k, p) { return zwei ? ctx.inSprache('de', false, function () { return t(k, p); }) : null; };
    var paar = function (art, a, d) { return { art: art, k: a, de: zwei && d !== a ? d : null }; };
    var liz = window.SoloProfi && window.SoloProfi.nummer ? window.SoloProfi.nummer() : '';
    var lab = function (art, key, wertA, wertD, p) { return paar(art, tA(key, p) + ': ' + wertA, zwei ? tD(key, p) + ': ' + wertD : null); };
    var abschnitte = [];
    var hil = A.hilfen.map(function (x, i) { return { a: x, d: D ? D.hilfen[i] : null }; }).filter(function (z) { return gewaehlt('h', z.a.id); });
    if (hil.length) {
      var z = [];
      hil.forEach(function (p) {
        var d = p.d || {};
        z.push(paar('h3', p.a.name, d.name));
        z.push(lab('li', 'eb.col.einstufung', p.a.lvl, d.lvl));
        if (p.a.betrag && p.a.betrag !== '–') z.push(lab('li', 'eb.col.betrag', p.a.betrag, d.betrag));
        z.push(lab('li', 'eb.col.stelle', p.a.stelle, d.stelle));
        z.push(lab('li', 'eb.col.schritt', p.a.schritt, d.schritt));
      });
      z.push(paar('small', tA('rb.satz'), tD('rb.satz')));
      abschnitte.push({ h: paar('h', tA('kb.d.hilfen'), tD('kb.d.hilfen')), zeilen: z, teil: 'hilfen' });
    }
    var unt = A.unterlagen.map(function (x, i) { return { a: x, d: D ? D.unterlagen[i] : null }; }).filter(function (z) { return gewaehlt('u', z.a.id) && z.a.items.length; });
    if (unt.length) {
      var zu = [];
      unt.forEach(function (p) {
        var d = p.d || { items: [] };
        zu.push(paar('h3', p.a.name, d.name));
        p.a.items.forEach(function (it, i) { zu.push(paar('li', it, d.items[i])); });
      });
      var bisT = bis ? { a: ctx.datum(bis, s.l), d: ctx.datum(bis, 'de') } : null;
      var hk = bisT ? 'kb.d.bringen.bis' : 'kb.d.bringen';
      abschnitte.push({ h: paar('h', tA(hk, bisT ? { datum: bisT.a } : null), tD(hk, bisT ? { datum: bisT.d } : null)), zeilen: zu, teil: 'unterlagen' });
    }
    var fri = A.fristen.map(function (x, i) { return { a: x, d: D ? D.fristen[i] : null }; }).filter(function (z) { return gewaehlt('f', z.a.id); });
    if (fri.length) abschnitte.push({ h: paar('h', tA('kb.d.fristen'), tD('kb.d.fristen')), zeilen: fri.map(function (p) { return paar('li', p.a.text, (p.d || {}).text); }), teil: 'fristen' });
    var bri = A.briefe.filter(function (b) { return gewaehlt('b', b.id); });
    if (bri.length) {
      var zb = [];
      bri.forEach(function (b) { zb.push({ art: 'h3', k: b.name, de: null }); zb.push({ art: 'pre', k: b.text, de: null }); }); // Schreiben sind immer deutsch
      abschnitte.push({ h: paar('h', tA('kb.d.briefe'), tD('kb.d.briefe')), zeilen: zb, teil: 'briefe' });
    }
    return {
      l: s.l, rtl: ctx.rtl(s.l), zwei: zwei,
      titel: paar('h', tA('kb.d.titel'), tD('kb.d.titel')),
      // Kopf: Datum, im Beratungsmodus mit gültiger Profi-Lizenz dazu die Lizenznummer (Vertriebsreife-Prüfung 12.12.2026, Fund 7; erweiterungen/profi.js)
      kopf: paar('p', tA('eb.datum', { d: ctx.datum(new Date(), s.l) }) + (liz ? ' · ' + tA('kb.d.lizenz', { nr: liz }) : ''), tD('eb.datum', { d: ctx.datum(new Date(), 'de') }) + (liz && zwei ? ' · ' + tD('kb.d.lizenz', { nr: liz }) : '')),
      abschnitte: abschnitte
    };
  }

  // ---------- Blatt am Bildschirm und im Druck: zweispaltig (links Klient, rechts Deutsch) ----------
  function zelle(tag, text, l, rtl) { var e = el(tag, null, text); e.setAttribute('lang', l); e.setAttribute('dir', rtl ? 'rtl' : 'ltr'); return e; }
  function zeileEl(z, doc) {
    var tag = z.art === 'h' ? 'h3' : z.art === 'h3' ? 'h4' : z.art === 'small' ? 'p' : z.art === 'pre' ? 'pre' : 'p';
    var w = el('div', 'kb-zeile kb-' + z.art + (z.de ? ' kb-paar' : ''));
    var a = zelle(tag, (z.art === 'li' ? '• ' : '') + z.k, z.art === 'pre' ? 'de' : doc.l, z.art === 'pre' ? false : doc.rtl);
    if (z.art === 'small') a.className = 'small';
    w.appendChild(a);
    if (z.de) { var d = zelle(tag, (z.art === 'li' ? '• ' : '') + z.de, 'de', false); d.className = 'kb-de' + (z.art === 'small' ? ' small' : ''); w.appendChild(d); }
    return w;
  }
  function blattZeichnen() {
    var seite = $('kbSeite'); if (!seite) return;
    seite.textContent = '';
    if (modus === 'vorgang' && !fremd && W()) {
      seite.classList.remove('kb-zwei');
      seite.appendChild(el('h3', null, t('kw.vorgang.h')));
      var teile = vorgangsTeile(), ul = el('ul');
      teile.forEach(function (x) { ul.appendChild(el('li', null, x)); });
      if (teile.length) seite.appendChild(ul); else seite.appendChild(el('p', 'muted kb-leer', t(W().vorgangTeile(vorgangsDaten()).some(function (x) { return x.ok; }) ? 'kw.imp.nichts' : 'kb.nichts'))); // Haken da, aber keiner gesetzt (K3): „Nichts ausgewählt“
      ['kbDruck', 'kbTeilen'].forEach(function (id) { var b = $(id); if (b) { b.disabled = true; b.hidden = true; } });
      if ($('kbWegBlatt')) $('kbWegBlatt').hidden = true;
      return null;
    }
    ['kbDruck', 'kbTeilen'].forEach(function (id) { var b = $(id); if (b) b.hidden = false; });
    if ($('kbWegBlatt')) $('kbWegBlatt').hidden = !!fremd;
    var doc = dokument();
    seite.classList.toggle('kb-zwei', doc.zwei);
    seite.appendChild(zeileEl(doc.titel, doc)).classList.add('kb-titel');
    seite.appendChild(zeileEl(doc.kopf, doc)).classList.add('kb-kopf');
    if (!doc.abschnitte.length) { seite.appendChild(el('p', 'muted kb-leer', t('kb.leer'))); }
    doc.abschnitte.forEach(function (ab) {
      var sec = el('section', 'kb-abschnitt'); sec.setAttribute('data-teil', ab.teil);
      sec.appendChild(zeileEl(ab.h, doc));
      ab.zeilen.forEach(function (z) { sec.appendChild(zeileEl(z, doc)); });
      seite.appendChild(sec);
    });
    var knopfAn = doc.abschnitte.length > 0;
    ['kbDruck', 'kbTeilen'].forEach(function (id) { var b = $(id); if (b) b.disabled = !knopfAn; });
    return doc;
  }

  // ---------- PDF: abschnittsweise (erst die Sprache des Klienten, darunter klein das Deutsche) ----------
  // pdf-lib kann Schrift von rechts nach links nicht setzen: dann nur Deutsch (Hinweis f.pdfArNote).
  function pdfSeiten() {
    var merk = { s: sprache, d: daneben };
    if (ctx.rtl(spracheTeile(sprache).l)) { sprache = 'de'; daneben = false; }
    try {
      var doc = dokument(), b = [];
      if (fremd && fremd.rtl) { // Blatt aus einer Weitergabe in Schrift von rechts nach links: im PDF nur die deutschen Zeilen
        var nurDe = function (z) { return z.de ? { art: z.art, k: z.de, de: null } : (z.art === 'pre' ? z : null); };
        doc = { titel: nurDe(doc.titel) || { art: 'h', k: 'SoLo', de: null }, kopf: nurDe(doc.kopf) || { art: 'p', k: '', de: null },
          abschnitte: doc.abschnitte.map(function (ab) { return { h: nurDe(ab.h) || { art: 'h', k: '', de: null }, zeilen: ab.zeilen.map(nurDe).filter(Boolean) }; }) };
      }
      var add = function (z) {
        var art = z.art === 'h3' ? 'h' : z.art;
        b.push({ t: art, text: z.k });
        if (z.de) b.push({ t: 'small', text: 'DE: ' + z.de });
      };
      add(doc.titel); add(doc.kopf);
      doc.abschnitte.forEach(function (ab) { add(ab.h); ab.zeilen.forEach(add); });
      return [{ blocks: b }];
    } finally { sprache = merk.s; daneben = merk.d; }
  }

  // ---------- Datei für „Teilen“ im Browser (ohne PDF-Modul): eigenständige HTML-Seite aus dem fertigen Blatt ----------
  function htmlDatei() {
    var seite = $('kbSeite');
    var kopf = '<!doctype html><html lang="' + spracheTeile(sprache).l + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>SoLo</title>' +
      '<style>body{font-family:system-ui,sans-serif;max-width:60em;margin:1em auto;padding:0 1em;color:#000;background:#fff}.kb-paar{display:grid;grid-template-columns:1fr 1fr;gap:1em}.kb-de{color:#333}pre{white-space:pre-wrap;font:inherit}h3{margin-top:1.4em}.small{font-size:.9em}</style></head><body>';
    return kopf + (seite ? new XMLSerializer().serializeToString(seite).replace(/\u00ad|&shy;|&#173;/g, '') : '') + '</body></html>'; // Inhalt wurde nur mit textContent gebaut (keine fremden Tags); ohne weiche Trennstellen (src/trennung.js)
  }

  // ---------- Drucken und Teilen ----------
  function drucken() {
    var art = ctx.druckArt(), msg = $('kbMsg');
    if (art === 'web') { try { window.print(); } catch (e) {} return; }
    ctx.pdf(pdfSeiten(), t('kb.d.titel'), 'SoLo-Klient.pdf', msg, art, rtlJetzt());
  }
  function rtlJetzt() { return fremd ? !!fremd.rtl : ctx.rtl(spracheTeile(sprache).l); }
  function teilen() {
    var msg = $('kbMsg');
    if (ctx.native()) { ctx.pdf(pdfSeiten(), t('kb.d.titel'), 'SoLo-Klient.pdf', msg, 'teilen', rtlJetzt()); return Promise.resolve('app'); }
    return dateiAusgeben('SoLo-Klient.html', htmlDatei(), 'text/html', msg);
  }
  // Datei über das Teilen-Menü (Messenger, Mail, Dateien) oder als Download; in der App über ctx.nativDatei (Filesystem + Share)
  function dateiAusgeben(name, inhalt, typ, msg) {
    if (ctx.native() && ctx.nativDatei) return Promise.resolve(ctx.nativDatei(name, inhalt, msg)).then(function () { return 'app'; });
    var datei = null;
    try { datei = new File([inhalt], name, { type: typ }); } catch (e) { datei = null; }
    var nav = window.navigator;
    if (datei && nav.share && (!nav.canShare || nav.canShare({ files: [datei] }))) {
      return nav.share({ files: [datei], title: t('kb.d.titel') }).then(function () { return 'geteilt'; }, function () { return 'abgebrochen'; });
    }
    // Fallback: Download
    try {
      var url = URL.createObjectURL(new Blob([inhalt], { type: typ }));
      var a = document.createElement('a'); a.href = url; a.download = name; a.hidden = true;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 4000);
      msg.textContent = t('kb.geladen', { name: name });
    } catch (e) { msg.textContent = t('f.pdfFail'); }
    return Promise.resolve('download');
  }

  // ---------- Weitergabe an die SoLo-App des Klienten (QR-Code, SoLo-Datei) ----------
  function W() { return typeof globalThis !== 'undefined' && globalThis.Weitergabe ? globalThis.Weitergabe : null; }
  function json(v) { if (v == null) return null; if (typeof v !== 'string') return v; try { return JSON.parse(v); } catch (e) { return null; } }
  function vorgangsDaten() { return vgDaten || (ctx.vorgangDaten ? ctx.vorgangDaten() : {}) || {}; }
  function vorgangsName() {
    var vg = ctx.vorgaenge(), a = vg.filter(function (v) { return vgId ? v.id === vgId : v.aktiv; })[0];
    return a && !a.gesperrt ? String(a.name || '').slice(0, 24) : '';
  }
  // Was weitergegeben wird (Daten, aus denen die App des Klienten alles neu erzeugt; keine PDF)
  function inhaltFuerWeitergabe() {
    var w = W(), heute = new Date(), datum = heute.getFullYear() + '-' + ('0' + (heute.getMonth() + 1)).slice(-2) + '-' + ('0' + heute.getDate()).slice(-2);
    if (modus === 'vorgang') return w.vorgangBauen(vorgangsDaten(), vwahl, { name: vorgangsName(), datum: datum, kontoFehlt: !!(ctx.kontoDa && ctx.kontoDa(vgId)) });
    var doc = dokument();
    if (!doc.abschnitte.length) return null;
    var o = { s: 1, typ: 'auswahl', name: vorgangsName(), datum: datum, blatt: JSON.parse(JSON.stringify(doc)) };
    // Gewählte offene Fristen zusätzlich als Daten: der Klient kann sie als Erinnerung übernehmen
    var fl = json(vorgangsDaten()['lotse.fristliste']);
    if (fl && Array.isArray(fl.e)) {
      var e = fl.e.filter(function (x) { return x && !x.erledigt && typeof x.id === 'string' && gewaehlt('f', x.id); }).slice(0, 50);
      if (e.length) o.fristen = { v: 1, e: e };
    }
    return o;
  }
  function teilText(x) { return t('kw.teil.' + x.id) + (x.n ? ' (' + x.n + ')' : ''); }
  function vorgangsTeile() { // Liste für den ganzen Vorgang: was mitgeht (Bezeichnungen der gewählten Teile)
    return W().vorgangTeile(vorgangsDaten()).filter(function (x) { return x.ok && W().teilAn(x.id, vwahl); }).map(teilText);
  }
  // Haken je Teil des ganzen Vorgangs (beide Richtungen: Beratung → Klient und Ratsuchende → Beratung). Teile, die allein die Prüfung nicht
  // bestehen (zu groß, z. B. sehr langes Haushaltsbuch), werden nicht angeboten, sondern genannt (Zweitprüfung 13.12.2026).
  function teileHaken(box, daten, wahlObj, idVor, legende, neu) {
    var teile = W().vorgangTeile(daten, idVor === 'kwAusT-' && nrErlaubt()), f = el('fieldset', 'kb-gruppe kw-teile'); f.id = idVor + 'Teile';
    f.appendChild(el('legend', null, legende));
    teile.filter(function (x) { return x.ok; }).forEach(function (x) {
      var lab = el('label', 'check'), cb = el('input');
      cb.type = 'checkbox'; cb.id = idVor + x.id; cb.setAttribute('data-teil', x.id); cb.checked = W().teilAn(x.id, wahlObj); // „Brief prüfen“ ist nicht vorgewählt
      cb.addEventListener('change', function () { wahlObj[x.id] = cb.checked; pKoppeln(x.id); neu(); });
      lab.appendChild(cb); lab.appendChild(el('span', null, teilText(x))); f.appendChild(lab);
    });
    // Widersprüche enthalten Name, Anschrift und Aktenzeichen: „Name und Anschrift“ ab → „Widersprüche“ sichtbar mit ab (Hinweis am Haken);
    // „Widersprüche“ wieder an → „Name und Anschrift“ wieder an (Prüfer-Fund 13.12.2026, beide Richtungen; Test [wg-p-schreiben])
    var cbP = f.querySelector('[data-teil="p"]'), cbS = f.querySelector('[data-teil="schreiben"]'), hp = null;
    if (cbP && cbS) {
      hp = el('p', 'small kw-teil-ps', t('kw.teil.pSchreiben')); hp.id = idVor + 'PS'; hp.setAttribute('role', 'status');
      cbS.parentNode.insertAdjacentElement('afterend', hp); cbS.setAttribute('aria-describedby', hp.id);
    }
    // Eingaben aus „Brief prüfen“ nur zusammen mit „Name und Anschrift“ und den Angaben aus dem Check (Weitergabe.vorgangBauen), sichtbar in beide
    // Richtungen; der Satz darunter sagt das immer. Test [wg-pruefung]
    var cbQ = f.querySelector('[data-teil="pruefung"]'), cbC = f.querySelector('[data-teil="state"]');
    if (cbQ) {
      var hq = el('p', 'small kw-teil-pq', t('kw.teil.pruefungT')); hq.id = idVor + 'PQ';
      cbQ.parentNode.insertAdjacentElement('afterend', hq); cbQ.setAttribute('aria-describedby', hq.id);
    }
    // „Angaben für Anträge“ (Akte): nie vorgewählt; darunter, was drin ist. Aufenthalt nur mit zweitem Haken und nur zusammen mit dem ersten. Einträge zu
    // Asylbewerberleistungen in „Meine Anträge“ und im Laufzettel hängen am selben Haken (Weitergabe ohneAsyl). Den Check schützt er nicht: Steht der
    // Aufenthalt dort, sagt das ein eigener Satz. Test [wg-akte]
    var cbA = f.querySelector('[data-teil="akte"]'), cbW = f.querySelector('[data-teil="aufenthalt"]');
    if (cbA) {
      var ax = teile.filter(function (x) { return x.id === 'akte'; })[0], ha = el('p', 'small kw-teil-akte', t('kw.teil.akteT') + ' ' + t('kw.teil.akteThemen', { themen: ax.themen.map(function (y) { return t('kw.th.' + y.id, { n: String(y.n || '') }); }).join(', ') })); ha.id = idVor + 'AK';
      cbA.parentNode.insertAdjacentElement('afterend', ha); cbA.setAttribute('aria-describedby', ha.id);
    }
    // Konto und Nummern: dritter Haken, nur Ratsuchende → Beratung, erst wählbar, wenn „Angaben für Anträge“ angehakt ist (David 25.12.2026). Test [wg-nummern]
    var cbN = f.querySelector('[data-teil="nummern"]');
    if (cbN) {
      cbN.parentNode.classList.add('kw-teil-unter'); var hn = el('p', 'small kw-teil-akte kw-teil-unter', t('kw.teil.nummernT')); hn.id = idVor + 'AN'; cbN.parentNode.insertAdjacentElement('afterend', hn); cbN.setAttribute('aria-describedby', hn.id);
      cbN.disabled = !cbA.checked;
    }
    if (cbW) {
      cbW.parentNode.classList.add('kw-teil-unter'); var hw = el('p', 'small kw-teil-akte kw-teil-unter', t('kw.teil.aufenthaltT')); hw.id = idVor + 'AW'; cbW.parentNode.insertAdjacentElement('afterend', hw); cbW.setAttribute('aria-describedby', hw.id);
      if (cbC && W().aufenthaltImCheck(daten)) { var hc = el('p', 'small kw-teil-akte kw-teil-unter', t('kw.teil.aufenthaltCheck')); hc.id = idVor + 'AC'; hw.insertAdjacentElement('afterend', hc); }
    }
    // Wohnort vor dem anderen Elternteil geheim (oder noch nicht geklärt): vor dem Senden sagen, dass die Anschrift mitgeht und der Hinweis dazu (src/ort-geheim.js, Test [ort-geheim])
    var ogM = W().ortMerkmal ? W().ortMerkmal(daten) : '', ogCb = cbP || cbA, ho = null;
    if (ogCb && (ogM === 'ja' || ogM === 'offen')) {
      ho = el('p', 'warn kw-teil-ort', ogM === 'ja' ? 'Deine Anschrift geht mit. Sie soll vor dem anderen Elternteil geheim bleiben. Dieser Hinweis geht immer mit.' : 'Deine Anschrift geht mit. Ob sie vor dem anderen Elternteil geheim bleiben muss, ist noch nicht geklärt. Dieser Hinweis geht immer mit.');
      ho.id = idVor + 'OG'; ho.lang = 'de'; ho.dir = 'ltr'; ho.setAttribute('role', 'note'); ho.hidden = !ogCb.checked; ogCb.parentNode.insertAdjacentElement('afterend', ho);
    }
    // Kurzer Satz direkt am Check: Der Aufenthalt geht mit dem Check immer mit, sonst rechnete die Beratung falsch
    if (cbC && W().aufenthaltImCheck(daten)) { var hs = el('p', 'small kw-teil-akte', t('kw.teil.aufenthaltHier')); hs.id = idVor + 'AS'; cbC.parentNode.insertAdjacentElement('afterend', hs); cbC.setAttribute('aria-describedby', hs.id); }
    function pKoppeln(id) {
      if (cbA) {
        if (id === 'p' && cbP && !cbP.checked) { cbA.checked = false; wahlObj.akte = false; }
        if (id === 'akte' && cbA.checked && cbP && !cbP.checked) { cbP.checked = true; wahlObj.p = true; pKoppeln('p'); }
        if (cbW && id === 'aufenthalt' && cbW.checked && !cbA.checked) { cbA.checked = true; wahlObj.akte = true; pKoppeln('akte'); }
        if (cbW && !cbA.checked) { cbW.checked = false; wahlObj.aufenthalt = false; }
        if (cbN) { cbN.disabled = !cbA.checked; if (!cbA.checked) { cbN.checked = false; wahlObj.nummern = false; } }
      }
      if (ho) ho.hidden = !ogCb.checked;
      if (cbQ && (id === 'p' || id === 'state') && ((cbP && !cbP.checked) || (cbC && !cbC.checked))) { cbQ.checked = false; wahlObj.pruefung = false; }
      if (cbQ && id === 'pruefung' && cbQ.checked) { if (cbP) { cbP.checked = true; wahlObj.p = true; } if (cbC) { cbC.checked = true; wahlObj.state = true; } }
      if (!cbP || !cbS) return;
      if (id === 'p' && !cbP.checked) { cbS.checked = false; wahlObj.schreiben = false; }
      if (id === 'schreiben' && cbS.checked && !cbP.checked) { cbP.checked = true; wahlObj.p = true; }
      hp.hidden = cbP.checked;
    }
    if (cbP && cbS) { if (!cbP.checked) { cbS.checked = false; wahlObj.schreiben = false; } hp.hidden = cbP.checked; }
    box.appendChild(f);
    var kaputt = teile.filter(function (x) { return x.defekt; }); // beschädigt, nicht zu groß
    if (kaputt.length) { var gk = el('p', 'small kw-teil-gross', t('kw.teil.defekt', { teile: kaputt.map(teilText).join(', ') })); gk.id = idVor + 'Defekt'; box.appendChild(gk); }
    var gross = teile.filter(function (x) { return !x.ok && !x.defekt; });
    if (gross.length) { var g = el('p', 'small kw-teil-gross', t('kw.teil.zuGross', { teile: gross.map(teilText).join(', ') })); g.id = idVor + 'Gross'; box.appendChild(g); }
    return f;
  }
  function kwMsg(text) { var m = $('kwMsg'); if (m) m.textContent = text || ''; }
  var FEHLER = { zuGross: 'kw.f.zuGross', technik: 'kw.f.technik', schema: 'kw.f.schema' };
  function codeBauen() {
    // Weitergeben gibt es nur im Beratungsmodus und nur aus der geöffneten Zusammenstellung (nicht aus einem empfangenen Blatt)
    if (!ctx || !ctx.beratung() || !offen || fremd || !W()) return Promise.reject(Object.assign(new Error('technik'), { art: 'technik' }));
    var i = inhaltFuerWeitergabe();
    if (!i) return Promise.reject(Object.assign(new Error('leer'), { art: 'leer' }));
    kwMsg(t('kw.bitte'));
    if (!pin) pin = W().codeVorschlag();
    return W().packen(i, pin);
  }
  // Statistik ohne Namen (Monatssummen) (src/statistik.js): Weitergabe an Ratsuchende, je Vorgang und Weg einmal je Sitzung (zählt nur, wenn eingeschaltet)
  function statZaehlen(code) { try { if (typeof Statistik !== 'undefined') Statistik.zaehle('weitergabe', code, { einmal: true }); } catch (e) {} }
  // kwGen: zählt bei jeder Änderung der Auswahl, bei „Anderer Code“ und beim Neuzeichnen (qrPruefen). Ein QR-Code oder eine Datei aus einem
  // älteren Stand wird verworfen – sonst passte er nicht zum angezeigten Code oder enthielte Abgewähltes (Prüfrunde 7 F4, Test [wg-code-neu])
  var kwGen = 0;
  function qrZeigen() {
    var box = $('kwQr'); if (!box) return Promise.resolve(false);
    box.textContent = ''; box.hidden = true;
    var gen = kwGen;
    return codeBauen().then(function (code) {
      if (gen !== kwGen || !offen) return false;
      var svg = W().qrSvg(document, code, t('kw.qr.label'));
      if (!svg) { kwMsg(t('kw.f.qrGross')); return false; }
      box.appendChild(svg);
      box.appendChild(el('p', 'small', t('kw.qr.hilfe')));
      // Der Weitergabe-Code steht bewusst nicht beim QR-Code: ein Foto des QR-Codes soll den Schlüssel nicht mit enthalten
      box.appendChild(el('p', 'small kw-pinwdh', t('kw.code.hinweis')));
      box.hidden = false; kwMsg('');
      statZaehlen('qr-aus');
      return true;
    }, function (e) { if (gen !== kwGen) return false; kwMsg(t(e && e.art === 'leer' ? 'kb.leer' : FEHLER[e && e.art] || 'kw.f.technik')); return false; });
  }
  function dateiTeilen() {
    var box = $('kwQr'); if (box) { box.textContent = ''; box.hidden = true; }
    var gen = kwGen;
    return codeBauen().then(function (code) {
      if (gen !== kwGen || !offen) return false;
      var name = 'SoLo-' + (modus === 'vorgang' ? 'Vorgang' : 'Unterlagen') + '.solo';
      kwMsg('');
      statZaehlen('datei-aus');
      return dateiAusgeben(name, W().datei(code), 'text/plain', $('kwMsg'));
    }, function (e) { if (gen !== kwGen) return false; kwMsg(t(e && e.art === 'leer' ? 'kb.leer' : FEHLER[e && e.art] || 'kw.f.technik')); return false; });
  }
  // Vorab prüfen, ob der Inhalt in einen QR-Code passt (UX-Audit D #8: nicht erst nach dem Tippen „Zu groß“ melden).
  // Unverschlüsselt nur zur Probe packen (keine Schlüsselableitung, schnell, wird nie weitergegeben) und Platz für Salz, IV und Prüfsumme (44 Byte ≈ 60 Zeichen) dazurechnen.
  // Passt es nicht: Hinweis vorher, „Als SoLo-Datei teilen“ wird Hauptknopf, „QR-Code zeigen“ bleibt tippbar (prüft beim Tippen erneut).
  var qrLauf = 0, qrUhr = null;
  function qrPruefen() {
    kwGen++; var alt = $('kwQr'); if (alt) { alt.textContent = ''; alt.hidden = true; } kwMsg(''); // gezeigter QR-Code gehört zum alten Stand
    if (qrUhr) clearTimeout(qrUhr);
    qrUhr = setTimeout(qrPruefenJetzt, 200);
  }
  function qrPruefenJetzt() {
    qrUhr = null;
    var w = W(), nr = ++qrLauf;
    if (!w || !offen || fremd || !$('kwQrBtn')) return Promise.resolve(null);
    var i = null; try { i = inhaltFuerWeitergabe(); } catch (e) { i = null; }
    if (!i) { qrAnzeige(true); return Promise.resolve(null); }
    return w.packenProbe(i).then(function (code) {
      var passt = !!w.qrMatrix(code + new Array(61).join('A'));
      if (nr === qrLauf) qrAnzeige(passt);
      return passt;
    }, function () { if (nr === qrLauf) qrAnzeige(false); return false; });
  }
  function qrAnzeige(passt) {
    var q = $('kwQrBtn'), f = $('kwDateiBtn'), h = $('kwQrHinweis'); if (!q || !f || !h) return;
    q.className = passt ? 'btn' : 'btn ghost'; f.className = passt ? 'btn ghost' : 'btn';
    if (passt) q.removeAttribute('aria-disabled'); else q.setAttribute('aria-disabled', 'true');
    h.hidden = passt;
    if (!passt && q.nextSibling !== null && q.parentNode.firstChild === q) q.parentNode.insertBefore(f, q); // Datei zuerst
    if (passt && q.parentNode.firstChild !== q) q.parentNode.insertBefore(q, f);
  }
  function pinText() { return pin; } // Weitergabe-Code in drei Blöcken (z. B. K7QM-4XTR-9HCW)
  function weitergabeZeichnen() {
    var box = $('kwBox'), w = W(); if (!box) return;
    box.textContent = ''; box.hidden = !w || !!fremd;
    if (!w || fremd) return;
    box.appendChild(el('h4', null, t('kw.h')));
    box.appendChild(el('p', 'small', t('kw.intro')));
    // Immer verschlüsselt (Benchmark Sicherheit, Dezember 2026): kein Schalter mehr, ein zufälliger Weitergabe-Code mit 60 Bit
    if (!pin) pin = w.codeVorschlag();
    var pinZeile = el('div', 'kw-pin'); pinZeile.id = 'kwPinZeile';
    var p = el('p', 'kw-pinwert'); p.appendChild(el('span', null, t('kw.code.ist') + ' '));
    var b = el('b', 'kw-code', pinText()); b.id = 'kwPin'; b.setAttribute('dir', 'ltr'); p.appendChild(b);
    pinZeile.appendChild(p);
    pinZeile.appendChild(el('p', 'small', t('kw.code.hinweis')));
    var neuB = el('button', 'linkbtn', t('kw.code.neu')); neuB.type = 'button'; neuB.id = 'kwPinNeu';
    neuB.addEventListener('click', function () { pin = w.codeVorschlag(); weitergabeZeichnen(); var x = $('kwPinNeu'); if (x) x.focus(); });
    pinZeile.appendChild(neuB);
    box.appendChild(pinZeile);
    var det = el('details', 'kw-wie'); det.appendChild(el('summary', null, t('kw.wie.h'))); det.appendChild(el('p', 'small', t('kw.code.wie'))); box.appendChild(det);
    var btns = el('div', 'btns');
    var q = el('button', 'btn', t('kw.qr')); q.type = 'button'; q.id = 'kwQrBtn'; q.addEventListener('click', qrZeigen);
    var f = el('button', 'btn ghost', t('kw.datei')); f.type = 'button'; f.id = 'kwDateiBtn'; f.addEventListener('click', dateiTeilen);
    btns.appendChild(q); btns.appendChild(f); box.appendChild(btns);
    var qh = el('p', 'small kw-qr-zuviel', t('kw.qr.zuViel')); qh.id = 'kwQrHinweis'; qh.hidden = true; box.appendChild(qh);
    var m = el('p', 'msg'); m.id = 'kwMsg'; m.setAttribute('role', 'status'); box.appendChild(m);
    var qr = el('div', 'kw-qr'); qr.id = 'kwQr'; qr.hidden = true; box.appendChild(qr);
    qrPruefen();
  }
  function modusWahl(wrap) {
    if (!W()) return;
    var f = el('fieldset', 'kb-gruppe kw-modus'); f.id = 'kwModus'; f.appendChild(el('legend', null, t('kw.modus')));
    [['blatt', 'kw.modus.blatt'], ['vorgang', 'kw.modus.vorgang']].forEach(function (x) {
      var lab = el('label', 'check'), r = el('input');
      r.type = 'radio'; r.name = 'kwModus'; r.value = x[0]; r.id = 'kwModus-' + x[0]; r.checked = modus === x[0];
      r.addEventListener('change', function () { if (!r.checked) return; modus = x[0]; auswahlZeichnen(); blattZeichnen(); qrPruefen(); var z = $('kwModus-' + x[0]); if (z) z.focus(); });
      lab.appendChild(r); lab.appendChild(el('span', null, t(x[1]))); f.appendChild(lab);
    });
    if (modus === 'vorgang') f.appendChild(el('p', 'small', t('kw.modus.vorgang.t')));
    wrap.appendChild(f);
  }

  // ---------- Auswahl (Vorgang, Sprache, Haken) ----------
  function haken(box, art, id, text) {
    var lab = el('label', 'check'), cb = el('input');
    cb.type = 'checkbox'; cb.checked = gewaehlt(art, id); cb.setAttribute('data-kb', art + '|' + id);
    cb.addEventListener('change', function () { wahl[art + '|' + id] = cb.checked; zaehlen(); blattZeichnen(); qrPruefen(); });
    lab.appendChild(cb); lab.appendChild(el('span', null, text)); box.appendChild(lab);
  }
  // Jede Gruppe zugeklappt (UX-Audit D #8): Überschrift mit Zähler „8 von 8“, die Haken erst beim Aufklappen
  function gruppe(wrap, titelKey, id) {
    var det = el('details', 'kb-auf'); det.id = id + 'Auf'; det.setAttribute('data-titel', t(titelKey));
    det.appendChild(el('summary', null, t(titelKey)));
    var f = el('fieldset', 'kb-gruppe'); f.id = id; f.appendChild(el('legend', 'vh', t(titelKey)));
    det.appendChild(f); wrap.appendChild(det); return f;
  }
  function zaehlen() {
    var wrap = $('kbWahl'); if (!wrap) return;
    Array.prototype.forEach.call(wrap.querySelectorAll('details.kb-auf'), function (det) {
      var cb = det.querySelectorAll('input[data-kb]'), n = 0;
      Array.prototype.forEach.call(cb, function (c) { if (c.checked) n++; });
      det.querySelector('summary').textContent = t('kb.zaehler', { titel: det.getAttribute('data-titel'), n: String(n), m: String(cb.length) });
    });
  }

  function vorgangWahl(wrap) {
    var vg = ctx.vorgaenge();
    if (vg.length < 2) return;
    var f = el('div', 'field kb-vg'), lab = el('label', null, t('kb.vorgang')), sel = el('select');
    sel.id = 'kbVorgang'; lab.setAttribute('for', 'kbVorgang');
    vg.forEach(function (v) {
      var o = el('option', null, v.gesperrt ? '🔒 ' + t('kb.gesperrt') : (v.name || t('kb.ohneName')) + (v.aktiv ? ' · ' + t('kb.geoeffnet') : ''));
      o.value = v.id; if (v.gesperrt) o.setAttribute('data-gesperrt', '1');
      if ((vgId || (vg.filter(function (x) { return x.aktiv; })[0] || {}).id) === v.id) o.selected = true;
      sel.appendChild(o);
    });
    f.appendChild(lab); f.appendChild(sel);
    var pinBox = el('div', 'kb-pin'); pinBox.hidden = true;
    var pl = el('label', null, t('kb.pin')), pin = el('input'), ok = el('button', 'btn ghost klein', t('kb.pinOk')), pm = el('p', 'msg');
    pin.type = 'password'; pin.id = 'kbPin'; pin.setAttribute('inputmode', 'numeric'); pin.setAttribute('autocomplete', 'off'); pl.setAttribute('for', 'kbPin');
    ok.type = 'button'; ok.id = 'kbPinOk'; pm.id = 'kbPinMsg'; pm.setAttribute('role', 'status');
    pinBox.appendChild(pl); pinBox.appendChild(pin); pinBox.appendChild(ok); pinBox.appendChild(pm);
    f.appendChild(pinBox);
    var vorher = sel.value;
    var nehmen = function (id, daten) { vgId = id; vgDaten = daten; wahl = {}; vwahl = {}; basisNeu(); auswahlZeichnen(); blattZeichnen(); qrPruefen(); };
    sel.addEventListener('change', function () {
      var o = sel.options[sel.selectedIndex], v = vg.filter(function (x) { return x.id === sel.value; })[0];
      if (!v) return;
      if (o.getAttribute('data-gesperrt')) { pinBox.hidden = false; pm.textContent = ''; pin.value = ''; pin.focus(); return; }
      pinBox.hidden = true; vorher = sel.value;
      nehmen(v.aktiv ? null : v.id, v.aktiv ? null : ctx.daten(v.id));
    });
    ok.addEventListener('click', function () {
      var id = sel.value, p = String(pin.value || '');
      pin.value = ''; // PIN nicht im Feld behalten
      pm.textContent = '';
      Promise.resolve().then(function () { return ctx.oeffneGesperrt(id, p); }).then(function (daten) {
        if (!daten || typeof daten !== 'object') throw new Error('leer');
        return daten;
      }).then(function (daten) { nehmen(id, daten); }, function (e) { // eigener Schritt: auch „leer“ bekommt eine Meldung (Fund 19.12.2026, [klient-modul])
        sel.value = vorher; pinBox.hidden = true;
        // Wartezeit nach Fehlversuchen (Vorgaenge.oeffneGesperrt: reject ohne falsch, mit warten in ms) ist keine falsche PIN
        var tx = e && !e.falsch && e.warten > 0 ? t('vg.sperre.warten', { s: String(Math.ceil(e.warten / 1000)) }) : t('kb.pinFalsch');
        var m = $('kbPinMsg') || pm; m.textContent = tx;
        var g = $('kbVgMsg'); if (g) g.textContent = tx;
      });
    });
    wrap.appendChild(f);
    var g = el('p', 'msg'); g.id = 'kbVgMsg'; g.setAttribute('role', 'status'); wrap.appendChild(g);
  }

  function spracheWahl(wrap) {
    var f = el('div', 'field kb-sprache'), lab = el('label', null, t('kb.sprache')), sel = el('select');
    sel.id = 'kbSprache'; lab.setAttribute('for', 'kbSprache');
    ctx.sprachen().forEach(function (s) { var o = el('option', null, s.name); o.value = s.code; sel.appendChild(o); });
    var oe = el('option', null, t('kb.einfach')); oe.value = 'de-einfach'; sel.appendChild(oe);
    sel.value = sprache;
    var dl = el('label', 'check kb-daneben'), dc = el('input');
    dc.type = 'checkbox'; dc.id = 'kbDaneben'; dc.checked = daneben;
    dl.appendChild(dc); dl.appendChild(el('span', null, t('kb.daneben')));
    var zeigen = function () { dl.hidden = spracheTeile(sprache).l === 'de'; };
    sel.addEventListener('change', function () { sprache = sel.value; zeigen(); blattZeichnen(); qrPruefen(); });
    dc.addEventListener('change', function () { daneben = dc.checked; blattZeichnen(); qrPruefen(); });
    f.appendChild(lab); f.appendChild(sel); wrap.appendChild(f); wrap.appendChild(dl); zeigen();
  }

  function basisNeu() { basis = ctx.inhalt(vgDaten); }

  function auswahlZeichnen() {
    var wrap = $('kbWahl'); if (!wrap) return;
    wrap.textContent = '';
    wrap.appendChild(el('h3', 'kb-schritt', t('kb.s1')));
    vorgangWahl(wrap);
    modusWahl(wrap);
    if (modus === 'vorgang' && W()) { teileHaken(wrap, vorgangsDaten(), vwahl, 'kwV-', t('kw.teile.h'), function () { blattZeichnen(); qrPruefen(); }); return; } // ganzer Vorgang: keine Sprache, Haken je Teil (2-W2)
    spracheWahl(wrap);
    var b = basis || { hilfen: [], unterlagen: [], fristen: [], briefe: [] };
    if (b.hilfen.length) { var g1 = gruppe(wrap, 'kb.teil.hilfen', 'kbHilfen'); b.hilfen.forEach(function (x) { haken(g1, 'h', x.id, x.name + ' – ' + x.lvl); }); }
    var mitU = b.unterlagen.filter(function (x) { return x.items.length; });
    if (mitU.length) {
      var g2 = gruppe(wrap, 'kb.teil.unterlagen', 'kbUnterlagen');
      mitU.forEach(function (x) { haken(g2, 'u', x.id, x.name + ' (' + x.items.length + ')'); });
      var fb = el('div', 'field kb-bis'), bl = el('label', null, t('kb.bis')), bi = el('input');
      bi.type = 'date'; bi.id = 'kbBis'; bi.value = bis; bl.setAttribute('for', 'kbBis');
      bi.addEventListener('input', function () { bis = /^\d{4}-\d{2}-\d{2}$/.test(bi.value) ? bi.value : ''; blattZeichnen(); qrPruefen(); });
      bi.addEventListener('change', function () { bis = /^\d{4}-\d{2}-\d{2}$/.test(bi.value) ? bi.value : ''; blattZeichnen(); qrPruefen(); });
      fb.appendChild(bl); fb.appendChild(bi); g2.appendChild(fb);
    }
    if (b.fristen.length) { var g3 = gruppe(wrap, 'kb.teil.fristen', 'kbFristen'); b.fristen.forEach(function (x) { haken(g3, 'f', x.id, x.text); }); }
    if (b.briefe.length) { var g4 = gruppe(wrap, 'kb.teil.briefe', 'kbBriefe'); b.briefe.forEach(function (x) { haken(g4, 'b', x.id, x.name); }); }
    if (!b.hilfen.length && !mitU.length && !b.fristen.length && !b.briefe.length) wrap.appendChild(el('p', 'muted', t('kb.nichts')));
    zaehlen();
  }

  // ---------- „An meine Beratungsstelle geben“ (Ratsuchende → Beratung, 2-W1, Entwurf David 13.12.2026) ----------
  // Für alle Nutzer außerhalb des Beratungsmodus, in „Mein Ordner“ (#kwAus). Der geöffnete Vorgang geht als ganzer Vorgang (nur Eingabewerte,
  // src/weitergabe.js vorgangBauen) mit von = 'rs' und der Sprache, in der ausgefüllt wurde (l, nur als Hinweis für die Beratung, Entscheidung E1).
  // Immer verschlüsselt mit Weitergabe-Code (neu bei jedem Aufklappen, nur im Speicher). Kein Server. Teile abwählbar (Name und Anschrift einzeln).
  // gen: zählt bei jedem Neuzeichnen von außen (Vorgangswechsel, Sprache, Modus); ein QR-Code oder eine Datei aus einem älteren Stand wird verworfen
  // (Fehlerart „spätes Ergebnis nach Vorgangswechsel“, Fable-Fund B1 zu #374, Test [kette-async-wechsel])
  var rs = { pin: '', wahl: {}, vg: null, lauf: 0, uhr: null, gen: 0 };
  function rsAktiv() { var vg = ctx.vorgaenge(), a = vg.filter(function (v) { return v.aktiv; })[0]; return a || null; }
  function rsDaten(nurLesen) { return ctx.vorgangDaten ? ctx.vorgangDaten(nurLesen) || {} : {}; }
  function rsHeute() { var h = new Date(); return h.getFullYear() + '-' + ('0' + (h.getMonth() + 1)).slice(-2) + '-' + ('0' + h.getDate()).slice(-2); }
  function rsInhalt() {
    var a = rsAktiv();
    var n = a && !a.gesperrt ? String(a.name || '').slice(0, 24) : '';
    if (n === t('kw.imp.standardName') || n === t('vg.ohneName')) n = ''; // von der App vergebene Namen nicht mitschicken (wären sonst „Text in anderer Sprache“)
    return W().vorgangBauen(rsDaten(), rs.wahl, { name: n, datum: rsHeute(), von: 'rs', l: ctx.lang(), nummern: nrErlaubt(), kontoFehlt: !nrErlaubt() && !!(ctx.kontoDa && ctx.kontoDa(null)) });
  }
  function nrErlaubt() { return !!(ctx.nummernErlaubt && ctx.nummernErlaubt()); } // nur auf dem eigenen Gerät der Ratsuchenden (src/app.js kwNrErlaubt)
  function rsMsg(x) { var m = $('kwAusMsg'); if (m) m.textContent = x || ''; }
  function rsQrWeg() { var q = $('kwAusQr'); if (q) { q.textContent = ''; q.hidden = true; } }
  function rsZeichnen() {
    var det = $('kwAus'), box = $('kwAusBox'); if (!det || !box || !ctx || !W()) return;
    var daten = rsDaten(true), teile = W().vorgangTeile(daten, nrErlaubt()), a = rsAktiv(); // nur lesen: Anzeigen darf nichts speichern
    // Nur außerhalb des Beratungsmodus und nur, wenn im geöffneten Vorgang etwas gespeichert ist (sonst weglassen statt ausgrauen)
    det.hidden = !!ctx.beratung() || !teile.some(function (x) { return x.ok; }) || !!(a && a.gesperrt);
    var vgId0 = a ? a.id : null;
    if (vgId0 !== rs.vg) { rs.vg = vgId0; rs.wahl = {}; rs.pin = ''; } // anderer Vorgang: eigene Auswahl und neuer Weitergabe-Code (Prüferfund #376)
    box.textContent = '';
    if (det.hidden || !det.open) { if (det.hidden) det.open = false; rs.pin = ''; return; }
    if (!rs.pin) rs.pin = W().codeVorschlag();
    if (a && a.name) { var vp = el('p', 'kw-aus-vg'); vp.appendChild(document.createTextNode(t('kw.aus.vg') + ' ')); vp.appendChild(el('b', null, a.name)); box.appendChild(vp); }
    teileHaken(box, daten, rs.wahl, 'kwAusT-', t('kw.aus.teile'), function () { rs.gen++; rsQrWeg(); rsMsg(''); rsPruefen(); });
    var zv = el('p', 'warn kw-qr-zuviel', t('kw.aus.zuViel')); zv.id = 'kwAusZuViel'; zv.hidden = true; box.appendChild(zv);
    var de = el('p', 'notice kw-aus-de', t('kw.aus.de')); de.id = 'kwAusDe'; box.appendChild(de);
    var pz = el('div', 'kw-pin'), pp = el('p', 'kw-pinwert');
    pp.appendChild(el('span', null, t('kw.code.ist') + ' '));
    var cb = el('b', 'kw-code', rs.pin); cb.id = 'kwAusCode'; cb.setAttribute('dir', 'ltr'); pp.appendChild(cb); pz.appendChild(pp);
    pz.appendChild(el('p', 'small', t('kw.aus.code')));
    var nb = el('button', 'linkbtn', t('kw.code.neu')); nb.type = 'button'; nb.id = 'kwAusCodeNeu';
    nb.addEventListener('click', function () { rs.gen++; rs.pin = W().codeVorschlag(); rsQrWeg(); rsMsg(''); var c = $('kwAusCode'); if (c) c.textContent = rs.pin; nb.focus(); });
    pz.appendChild(nb); box.appendChild(pz);
    var btns = el('div', 'btns');
    var q = el('button', 'btn', t('kw.qr')); q.type = 'button'; q.id = 'kwAusQrBtn'; q.addEventListener('click', rsQr);
    var f = el('button', 'btn ghost', t('kw.datei')); f.type = 'button'; f.id = 'kwAusDateiBtn'; f.addEventListener('click', rsDatei);
    btns.appendChild(q); btns.appendChild(f); box.appendChild(btns);
    var m = el('p', 'msg'); m.id = 'kwAusMsg'; m.setAttribute('role', 'status'); box.appendChild(m);
    var qr = el('div', 'kw-qr'); qr.id = 'kwAusQr'; qr.hidden = true; box.appendChild(qr);
    box.appendChild(el('p', 'small kw-aus-ds', t('kw.aus.ds')));
    var wie = el('details', 'kw-wie'); wie.appendChild(el('summary', null, t('kw.aus.wie.h'))); wie.appendChild(el('p', 'small', t('kw.aus.wie'))); box.appendChild(wie);
    rsPruefen();
  }
  // Passt es in einen QR-Code? Sonst Hinweis oben, Datei wird Hauptknopf (wie qrAnzeige beim Zusammenstellen)
  function rsPruefen() {
    if (rs.uhr) clearTimeout(rs.uhr);
    return new Promise(function (fertig0) {
      // Wer auf eine frühere, abgelöste Prüfung wartet, bekommt das Ergebnis der neuesten (sonst bliebe sein Versprechen offen)
      rs.warten = (rs.warten || []).concat(fertig0);
      var fertig = function (x) { var w = rs.warten; rs.warten = []; w.forEach(function (f) { f(x); }); };
      rs.uhr = setTimeout(function () {
        rs.uhr = null;
        var nr = ++rs.lauf, i = null; try { i = rsInhalt(); } catch (e) { i = null; }
        var anzeigen = function (passt) {
          if (nr !== rs.lauf) return; // eine neuere Prüfung läuft und antwortet allen
          var q = $('kwAusQrBtn'), f = $('kwAusDateiBtn'), h = $('kwAusZuViel'); if (!q || !f || !h) return fertig(passt);
          q.className = passt ? 'btn' : 'btn ghost'; f.className = passt ? 'btn ghost' : 'btn';
          if (passt) q.removeAttribute('aria-disabled'); else q.setAttribute('aria-disabled', 'true');
          h.hidden = passt || !i;
          if (!passt && q.parentNode.firstChild === q) q.parentNode.insertBefore(f, q);
          if (passt && q.parentNode.firstChild !== q) q.parentNode.insertBefore(q, f);
          fertig(passt);
        };
        if (!i) { anzeigen(true); var mq = $('kwAusQrBtn'); if (mq) mq.setAttribute('aria-disabled', 'true'); return; }
        W().qrPasst(i).then(anzeigen);
      }, 150);
    });
  }
  function rsCode() {
    if (!ctx || ctx.beratung() || !W()) return Promise.reject(Object.assign(new Error('technik'), { art: 'technik' }));
    var i = rsInhalt(); if (!i) return Promise.reject(Object.assign(new Error('leer'), { art: 'leer' }));
    if (!rs.pin) rs.pin = W().codeVorschlag();
    rsMsg(t('kw.bitte'));
    return W().packen(i, rs.pin);
  }
  function rsFehler(e) { rsMsg(t(e && e.art === 'leer' ? 'kw.imp.nichts' : FEHLER[e && e.art] || 'kw.f.technik')); return false; }
  function rsQr() {
    rsQrWeg();
    var gen = rs.gen;
    return rsCode().then(function (code) {
      if (gen !== rs.gen) return false;
      var box = $('kwAusQr'); if (!box) return false;
      var svg = W().qrSvg(document, code, t('kw.qr.label'));
      if (!svg) { rsMsg(t('kw.f.qrGross')); rsPruefen(); return false; }
      var h = el('h4', null, t('kw.aus.qr.h')); h.id = 'kwAusQrH'; h.setAttribute('tabindex', '-1'); box.appendChild(h);
      box.appendChild(svg);
      box.appendChild(el('p', 'small', t('kw.aus.qr.hilfe')));
      box.appendChild(el('p', 'small kw-pinwdh', t('kw.aus.code'))); // Code bewusst nicht beim QR-Code
      var ok = el('button', 'btn ghost', t('kw.aus.fertig')); ok.type = 'button'; ok.id = 'kwAusFertig'; ok.addEventListener('click', function () { rsQrWeg(); var b = $('kwAusQrBtn'); if (b) b.focus(); });
      box.appendChild(ok);
      box.hidden = false; rsMsg('');
      try { h.focus({ preventScroll: false }); } catch (x) {}
      return true;
    }, function (e) { return gen === rs.gen ? rsFehler(e) : false; });
  }
  function rsDatei() {
    rsQrWeg();
    var gen = rs.gen;
    return rsCode().then(function (code) { if (gen !== rs.gen) return false; rsMsg(''); return dateiAusgeben('SoLo-fuer-Beratung.solo', W().datei(code), 'text/plain', $('kwAusMsg')); },
      function (e) { return gen === rs.gen ? rsFehler(e) : false; });
  }
  // Von außen (src/app.js): Vorgang gewechselt, Beratungsmodus umgeschaltet, Sprache gewechselt, Angaben gelöscht
  function rsNeu() { rs.gen++; rsHakenZurueck(); if (ctx) rsZeichnen(); }
  // Haken, die nie vorgewählt sind (Angaben für Anträge, Aufenthalt, „Brief prüfen“), gelten nur, solange der Kasten offen und der Vorgang derselbe ist:
  // sonst gingen später andere Angaben mit, ohne dass jemand sie noch einmal angehakt hat (Prüferfund D2, 25.12.2026, Test [wg-akte])
  function rsHakenZurueck() { ['akte', 'aufenthalt', 'nummern', 'pruefung'].forEach(function (id) { delete rs.wahl[id]; }); }
  function rsInit() {
    var det = $('kwAus'); if (!det) return;
    // Zuklappen: Code vergessen und einen noch laufenden QR-Code/Datei-Auftrag verwerfen (sonst erschiene der alte QR mit altem Code im neu
    // geöffneten Kasten; Prüferfund #376)
    det.addEventListener('toggle', function () { if (!det.open) { rs.pin = ''; rs.gen++; rsQrWeg(); rsHakenZurueck(); } rsZeichnen(); });
    rsZeichnen();
  }

  // ---------- Öffnen, Schließen, Sichtbarkeit ----------
  function oeffnen() {
    if (!ctx || !ctx.beratung()) return;
    zurueck = document.activeElement;
    vgId = null; vgDaten = null; wahl = {}; vwahl = {}; bis = ''; fremd = null;
    sprache = ctx.lang(); daneben = true;
    modus = 'blatt'; pin = W() ? W().codeVorschlag() : '';
    $('kbMsg').textContent = '';
    ansichtNurBlatt(false);
    basisNeu(); auswahlZeichnen(); blattZeichnen(); weitergabeZeichnen();
    $('klientBlatt').hidden = false; offen = true;
    ctx.blatt(true);
    var h = $('h-kb'); if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) {} }
  }
  function schliessen() {
    if (!offen) return;
    ansichtNurBlatt(false);
    kwGen++; // eine noch entstehende Datei nie nach dem Schließen teilen, auch wenn gleich ein anderes Blatt aufgeht ([wg-code-neu])
    offen = false; vgDaten = null; vgId = null; fremd = null; pin = ''; // Daten anderer Vorgänge und PIN sofort vergessen
    var kb = $('kwBox'); if (kb) kb.textContent = '';
    var s = $('kbSeite'); if (s) s.textContent = '';
    var w = $('kbWahl'); if (w) w.textContent = '';
    $('klientBlatt').hidden = true;
    ctx.blatt(false);
    if (zurueck && zurueck.focus) zurueck.focus();
  }
  // Knopf nur im Beratungsmodus und mit Ergebnis; Privatmodus: nichts sichtbar
  var letztesErgebnis = false;
  function sichtbar(mitErgebnis) {
    if (mitErgebnis !== undefined) letztesErgebnis = !!mitErgebnis; else mitErgebnis = letztesErgebnis;
    var b = $('kbOpen'); if (!b || !ctx) return;
    b.hidden = !(ctx.beratung() && mitErgebnis);
    if (!ctx.beratung() && offen && !fremd) schliessen();
  }
  function sprachWechsel() { rsNeu(); if (offen && !fremd) { basisNeu(); auswahlZeichnen(); blattZeichnen(); weitergabeZeichnen(); } }
  // Blatt aus einer Weitergabe ansehen (beim Klienten, für alle Nutzer): ohne Auswahl, nur Drucken und Teilen
  function vorschau(zeigen) {
    var s = $('kbSeite'), b = $('kbVorschau'); if (s) s.classList.toggle('kb-zu', !zeigen);
    if (b) { b.setAttribute('aria-expanded', zeigen ? 'true' : 'false'); b.textContent = t(zeigen ? 'kb.vorschau.zu' : 'kb.vorschau'); }
  }
  function ansichtNurBlatt(an) {
    ['kbWahl', 'kbDs', 'kbS2'].forEach(function (id) { var e = $(id); if (e) e.hidden = !!an; });
    var vk = $('kbVorschauKopf'); if (vk) vk.hidden = !!an;
    vorschau(!!an); // empfangenes Blatt: das Blatt ist der Inhalt; beim Zusammenstellen zuerst zugeklappt
    var intro = document.querySelector('#klientBlatt [data-t="kb.intro"]'); if (intro) intro.hidden = !!an;
    var h = $('h-kb'); if (h) h.textContent = t(an ? 'kw.blatt.h' : 'kb.h');
  }
  function zeigen(doc) {
    if (!ctx || !doc || !Array.isArray(doc.abschnitte)) return false;
    zurueck = document.activeElement;
    fremd = doc; vgId = null; vgDaten = null;
    $('kbMsg').textContent = '';
    var w = $('kbWahl'); if (w) w.textContent = '';
    ansichtNurBlatt(true); weitergabeZeichnen(); blattZeichnen();
    $('klientBlatt').hidden = false; offen = true;
    ctx.blatt(true);
    var h = $('h-kb'); if (h) { h.setAttribute('tabindex', '-1'); try { h.focus({ preventScroll: true }); } catch (e) {} }
    return true;
  }

  // ctx = { t, lang(), sprachen() → [{code, name}], inSprache(l, einfach, fn), inhalt(daten|null) → { hilfen, unterlagen, fristen, briefe },
  //         beratung(), vorgaenge() → [{ id, name, aktiv, gesperrt }], daten(id), oeffneGesperrt(id, pin) → Promise<Daten>,
  //         datum(d, l), rtl(l), native(), druckArt() → 'web'|'drucken'|'teilen', pdf(seiten, titel, name, msg, art, rtlHinweis), blatt(an) }
  function init(c) {
    ctx = c;
    var o = $('kbOpen'); if (o) o.addEventListener('click', oeffnen);
    var d = $('kbDruck'); if (d) d.addEventListener('click', drucken);
    var s = $('kbTeilen'); if (s) s.addEventListener('click', teilen);
    var v = $('kbVorschau'); if (v) v.addEventListener('click', function () { var sei = $('kbSeite'); vorschau(!!(sei && sei.classList.contains('kb-zu'))); });
    rsInit();
  }

  return { rsNeu: rsNeu, rsInhalt: function () { return rsInhalt(); }, rsPruefen: rsPruefen, rsQr: rsQr, rsDatei: rsDatei,
    init: init, oeffnen: oeffnen, zeigen: zeigen, qrZeigen: qrZeigen, qrPruefen: qrPruefenJetzt, dateiTeilen: dateiTeilen, inhaltFuerWeitergabe: function () { return inhaltFuerWeitergabe(); }, schliessen: schliessen, offen: function () { return offen; }, sichtbar: sichtbar, sprache: sprachWechsel,
    dokument: function () { return dokument(); }, pdfSeiten: pdfSeiten, teilen: teilen, drucken: drucken };
})();
Klient.cacheAufraeumen = (function () {
  // Reste vom Teilen: Die App schreibt .solo- und PDF-Dateien (und Seitenbilder beim Einlesen) kurz in ihren eigenen Cache
  // (Capacitor Filesystem, Directory.Cache = 'CACHE') und löscht sie nach dem Teilen. Wird die App dabei beendet, bleiben sie liegen.
  // Beim Start: nur Dateien direkt im App-Cache mit diesen Endungen bzw. diesem Namen löschen, keine Ordner, nichts außerhalb.
  // Dazu die CSV-Dateien aus dem Haushaltsbuch und der Schulden-Liste (src/haushalt.js, src/schulden.js): nur mit genau diesen Namen.
  var CACHE_RESTE = /^[^/\\]+\.(?:solo|pdf)$|^solo-pdfseite-\d+\.jpg$|^(?:Haushaltsbuch|Schulden)-\d{4}-\d\d-\d\d\.csv$|^SoLo-Statistik-(?:\d{4}\.csv|Geraet-\d{4}-\d\d\.json)$|^Belege-\d{4}\.csv$/i;
  function cacheAufraeumen(fsys) {
    if (!fsys || typeof fsys.readdir !== 'function' || typeof fsys.deleteFile !== 'function') return Promise.resolve(0);
    return Promise.resolve().then(function () { return fsys.readdir({ path: '', directory: 'CACHE' }); }).then(function (r) {
      var namen = ((r && r.files) || []).filter(function (f) { // Filesystem ab Version 5: { name, type }; ältere: nur der Name
        var n = typeof f === 'string' ? f : f && f.name;
        return typeof n === 'string' && !(f && f.type === 'directory') && CACHE_RESTE.test(n);
      }).map(function (f) { return typeof f === 'string' ? f : f.name; });
      return Promise.all(namen.map(function (n) {
        return Promise.resolve().then(function () { return fsys.deleteFile({ path: n, directory: 'CACHE' }); }).then(function () { return 1; }, function () { return 0; });
      })).then(function (a) { return a.reduce(function (x, y) { return x + y; }, 0); });
    }).catch(function () { return 0; });
  }
  return cacheAufraeumen;
})();
Klient.ordnerDa = function (fsys, directory, name) {
  // Steht der Unterordner `name` direkt in `directory`? Liest nur die oberste Ebene (die gibt es immer), damit readdir nie auf
  // einen fehlenden Ordner zielt (OS-PLUG-FILE-0008 würde sonst als Skriptfehler in der Konsole erscheinen).
  // Ältere Filesystem-Versionen liefern nur Namen ohne Art: dann zählt der Name.
  return Promise.resolve().then(function () { return fsys.readdir({ path: '', directory: directory }); }).then(function (r) {
    return ((r && r.files) || []).some(function (f) {
      return typeof f === 'string' ? f === name : !!(f && f.name === name && (!f.type || f.type === 'directory'));
    });
  });
};
Klient.fotosAufraeumen = (function () {
  // Android: Fotos der Kamera liegen nicht im Cache, sondern im App-eigenen Bilderordner (getExternalFilesDir(DIRECTORY_PICTURES),
  // Capacitor Filesystem: Directory.External = 'EXTERNAL', Unterordner „Pictures“). Dort legen ab:
  //   - die Dateiauswahl der WebView mit Kamera („QR-Code scannen“, src/weitergabe.js), Capacitor BridgeWebChromeClient.createImageFile,
  //   - das Kamera-Plugin (Foto eines Formulars), CameraUtils.createImageFile,
  // beide mit dem Namen JPEG_<JJJJMMTT>_<HHMMSS>_<Zufallszahl>.jpg (File.createTempFile). Die WebView löscht ihr Foto nicht
  // (Schlussprüfung 21.11.2026, P3). Gelöscht werden nur Dateien mit genau diesem Namen, keine Ordner, nichts außerhalb.
  // Aufruf: nach dem Einlesen eines QR-Fotos und beim App-Start (Reste nach einem Abbruch). Nur Android (src/app.js).
  // Frische Installation: Den Unterordner „Pictures“ gibt es erst nach dem ersten Kamerafoto. readdir auf einen fehlenden Ordner
  // lehnt das Plugin ab (OS-PLUG-FILE-0008); die Capacitor-Brücke schreibt das als Skriptfehler in die Konsole, auch wenn es hier
  // abgefangen wird. Deshalb zuerst den App-Ordner (EXTERNAL, oberste Ebene, legt Android selbst an) lesen und „Pictures“ nur
  // lesen, wenn es dort steht. Fehlt er: still nichts tun. Andere Fehler wie bisher: 0, kein Abbruch.
  var FOTO = /^JPEG_\d{8}_\d{6}_\d+\.jpg$/;
  return function fotosAufraeumen(fsys) {
    if (!fsys || typeof fsys.readdir !== 'function' || typeof fsys.deleteFile !== 'function') return Promise.resolve(0);
    return Promise.resolve().then(function () { return Klient.ordnerDa(fsys, 'EXTERNAL', 'Pictures'); }).then(function (da) {
      return da ? fsys.readdir({ path: 'Pictures', directory: 'EXTERNAL' }) : { files: [] };
    }).then(function (r) {
      var namen = ((r && r.files) || []).filter(function (f) {
        var n = typeof f === 'string' ? f : f && f.name;
        return typeof n === 'string' && !(f && f.type === 'directory') && FOTO.test(n);
      }).map(function (f) { return typeof f === 'string' ? f : f.name; });
      return Promise.all(namen.map(function (n) {
        return Promise.resolve().then(function () { return fsys.deleteFile({ path: 'Pictures/' + n, directory: 'EXTERNAL' }); }).then(function () { return 1; }, function () { return 0; });
      })).then(function (a) { return a.reduce(function (x, y) { return x + y; }, 0); });
    }).catch(function () { return 0; });
  };
})();
// Gesprächsansicht (zweisprachig) für Beratungsstellen (Wunsch David 03.12.2026, gehört zur Profi-Lizenz): Ergebnis des Leistungs-Checks,
// Brief-Erklärung, Fristen und Pflege-Leistungen nebeneinander, links in der Sprache der Ratsuchenden, rechts auf Deutsch.
// Wie das Klientenblatt oben: dieselbe Darstellung zweimal, einmal in der App-Sprache, einmal auf Deutsch (src/app.js ruft dafür die
// Render-Funktion ein zweites Mal mit lang = 'de' auf; Rechenlogik unverändert). Hier nur das Nebeneinander:
//  - Die Kinder des Bereichs werden paarweise (gleiche Stelle = gleiche Karte) in Zeilen .zs-zeile gelegt: links das Original (bleibt
//    bedienbar, behält seine IDs), rechts die deutsche Fassung (IDs mit Vorsilbe zsde-, Eingabefelder ausgeblendet).
//  - Aufgeklappte Details sind auf beiden Seiten gleich (Ereignis „toggle“). Schmale Bildschirme: je Karte ein Knopf „Auf Deutsch zeigen“,
//    Spaltenköpfe nur auf breiten Bildschirmen (CSS in src/template.html, Grenze 1000 px).
// Aktiv nur mit gültiger Profi-Lizenz im Beratungsmodus und App-Sprache nicht Deutsch (Prüfung in src/app.js, zsAn()).
(function () { // Gesprächsansicht: window.Gespraech
  'use strict';
  var ctx = null; // { t(k, p), lang(), rtl(l), an(), nachOeffnen(details) }
  var VOR = 'zsde-';
  var REF = ['for', 'aria-labelledby', 'aria-describedby', 'aria-controls', 'aria-owns', 'list', 'form'];

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function kinder(p) { var a = []; for (var c = p.firstElementChild; c; c = c.nextElementSibling) a.push(c); return a; }
  function passt(e, sel) { return !!sel && e.matches && e.matches(sel); }
  function spalte(z, l, rtl) { z.setAttribute('lang', l); z.setAttribute('dir', rtl ? 'rtl' : 'ltr'); return z; }

  // Deutsche Fassung vorbereiten: IDs eindeutig, keine Übersetzungs-Marken (applyLang würde sie sonst in die App-Sprache setzen),
  // keine deutschen Zweitzeilen (die ganze Spalte ist Deutsch)
  function zwilling(root) {
    root.querySelectorAll('.de-netz').forEach(function (x) { x.remove(); });
    var alle = [root].concat(Array.prototype.slice.call(root.querySelectorAll('*')));
    alle.forEach(function (x) {
      if (x.id) x.id = VOR + x.id;
      REF.forEach(function (a) { var v = x.getAttribute(a); if (v) x.setAttribute(a, v.split(/\s+/).map(function (i) { return i ? VOR + i : i; }).join(' ')); });
      var h = x.getAttribute('href'); if (h && h.charAt(0) === '#' && h.length > 1) x.setAttribute('href', '#' + VOR + h.slice(1));
      ['data-t', 'data-t-aria', 'data-t-ph'].forEach(function (a) { x.removeAttribute(a); });
      if (x.hasAttribute('data-nur-de')) { x.removeAttribute('data-nur-de'); x.removeAttribute('lang'); x.removeAttribute('dir'); }
    });
  }

  function knopf(zeile) {
    var b = el('button', 'btn ghost klein zs-knopf', ctx.t('kb.gs.de'));
    b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    spalte(b, ctx.lang(), ctx.rtl(ctx.lang()));
    b.addEventListener('click', function () {
      var auf = b.getAttribute('aria-pressed') !== 'true';
      zeile.classList.toggle('zs-de-zeigen', auf);
      b.setAttribute('aria-pressed', String(auf));
      b.textContent = ctx.t(auf ? 'kb.gs.zurueck' : 'kb.gs.de');
    });
    return b;
  }

  function zeileBauen(o, d, opt) {
    var z = el('div', 'zs-zeile'), l = ctx.lang();
    var a = spalte(el('div', 'zs-zelle zs-links'), l, ctx.rtl(l)), b = spalte(el('div', 'zs-zelle zs-rechts'), 'de', false);
    o.parentNode.insertBefore(z, o);
    if (passt(o, opt.knopf)) z.appendChild(knopf(z));
    a.appendChild(o); if (d) b.appendChild(d);
    z.appendChild(a); z.appendChild(b);
    if (o.hidden) z.hidden = true;
    // gleicher Aufklapp-Stand rechts wie links
    var dl = a.querySelectorAll('details'), dr = b.querySelectorAll('details');
    for (var i = 0; i < dl.length && i < dr.length; i++) if (dr[i].open !== dl[i].open) { dr[i].open = dl[i].open; if (dl[i].open && ctx.nachOeffnen) ctx.nachOeffnen(dr[i]); }
    return z;
  }

  // Paarweise verzahnen; opt.auf: Behälter, deren Kinder einzeln gepaart werden (z. B. Rahmen „Entweder – oder“);
  // opt.ohne: bleibt ohne deutsche Fassung über die ganze Breite (z. B. fester Knopf unten); opt.knopf: Zeilen mit Handy-Knopf
  function verzahnen(box, de, opt) {
    var O = kinder(box), D = kinder(de);
    if (O.length !== D.length) { // sollte nicht vorkommen (gleiche Render-Funktion): dann ein Block je Seite
      var lw = el('div', 'zs-block'), rw = el('div', 'zs-block');
      O.forEach(function (x) { lw.appendChild(x); }); D.forEach(function (x) { rw.appendChild(x); });
      box.appendChild(lw); zeileBauen(lw, rw, { knopf: '.zs-block' });
      return;
    }
    O.forEach(function (o, i) {
      var d = D[i];
      if (passt(o, opt.ohne)) return;
      if (o.tagName === 'SUMMARY') { // Überschrift aufklappbarer Behälter bleibt erstes Kind: Deutsch klein dahinter
        var s = spalte(el('span', 'zs-sum-de', d.textContent.replace(/\s+/g, ' ').trim()), 'de', false);
        if (s.textContent && s.textContent.replace(/\u00ad/g, '') !== o.textContent.replace(/\s+/g, ' ').trim().replace(/\u00ad/g, '')) o.appendChild(s); // ohne weiche Trennstellen (src/trennung.js) vergleichen
        return;
      }
      if (passt(o, opt.auf) && o.tagName === d.tagName) { o.classList.add('zs-behaelter'); verzahnen(o, d, opt); return; }
      zeileBauen(o, d, opt);
    });
  }

  function kopf(box) {
    var z = el('div', 'zs-zeile zs-kopf'), l = ctx.lang();
    var a = spalte(el('div', 'zs-zelle zs-links'), l, ctx.rtl(l)), b = spalte(el('div', 'zs-zelle zs-rechts'), 'de', false);
    a.appendChild(el('p', 'zs-kopf-t', ctx.t('kb.gs.links')));
    b.appendChild(el('p', 'zs-kopf-t', ctx.de('kb.gs.rechts')));
    z.appendChild(a); z.appendChild(b);
    box.insertBefore(z, box.firstChild);
  }

  // box: fertig gezeichnet in der App-Sprache; deutsch(ziel): zeichnet dieselbe Ansicht auf Deutsch in ziel
  function zeigen(box, deutsch, opt) {
    if (!box || !ctx) return false;
    box.classList.remove('zs-an');
    if (!ctx.an()) return false;
    var de = document.createElement('div');
    try { deutsch(de); } catch (e) { return false; }
    if (!de.firstElementChild || !box.firstElementChild) return false;
    zwilling(de);
    verzahnen(box, de, opt || {});
    kopf(box);
    box.classList.add('zs-an');
    return true;
  }

  // Aufklappen auf einer Seite: die andere Seite folgt
  function gegenstueck(d) {
    var zelle = d.closest('.zs-zelle'); if (!zelle) return null;
    var zeile = zelle.parentNode, andere = zeile.querySelector(':scope > ' + (zelle.classList.contains('zs-links') ? '.zs-rechts' : '.zs-links'));
    if (!andere) return null;
    var i = Array.prototype.indexOf.call(zelle.querySelectorAll('details'), d);
    return i < 0 ? null : andere.querySelectorAll('details')[i] || null;
  }
  function init(c) {
    ctx = c;
    document.addEventListener('toggle', function (e) {
      var d = e.target; if (!d || d.tagName !== 'DETAILS' || !d.closest('.zs-an')) return;
      var g = gegenstueck(d);
      if (g && g.open !== d.open) { g.open = d.open; if (g.open && ctx.nachOeffnen) ctx.nachOeffnen(g); }
    }, true);
  }

  var api = { init: init, zeigen: zeigen, an: function () { return !!ctx && ctx.an(); } };
  if (typeof window !== 'undefined') window.Gespraech = api;
  return api;
})();
if (typeof module !== 'undefined') module.exports = Klient;
