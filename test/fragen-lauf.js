// Gemeinsamer Prüfer für die Fragen-Tabellen src/fragen/*.js: beantwortet zufällig, aber gültig alles, was fehlende() nennt. Findet Sackgassen, fehlende Fragen und Texte.
// Aufruf im Test: const r = lauf({ tabelle, gemeinsam, akte: (z) => Akte, fehlende: (a, z) => Liste, hand: (a, z) => Kürzel, tag, n: 400 }); r.fehler ist leer, wenn alles gut ist.
'use strict';
function zufall(start) {
  let s = start >>> 0;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.aus = (l) => l[Math.floor(f() * l.length)]; f.zahl = (a, b) => a + Math.floor(f() * (b - a + 1)); return f;
}
const wert = (v, k) => (typeof v === 'function' ? v(k) : v), zwei = (n) => String(n).padStart(2, '0');
function kontext(o, a, z, x) {
  const i = x.person == null ? null : x.person, name = (j) => String(((a.personen || [])[j] || {}).vor || '').trim() || (j ? 'Diese Person' : 'Du');
  return { a, privat: o.privat ? o.privat(z) : null, tag: o.tag, land: o.land ? o.land(a) : '', i, p: i == null ? null : a.personen[i], x, name: i == null ? '' : name(i), namen: name };
}
function antwort(q, k, z) {
  if (q.zufall) return q.zufall(k, z);
  if (q.art === 'jn') return z.aus(['ja', 'nein']);
  if (q.art === 'wahl' || q.art === 'person') { const w = wert(q.wahl, k); return w && w.length ? z.aus(w)[0] : undefined; }
  if (q.art === 'mehr') { const w = wert(q.wahl, k).map((y) => y[0]), ohne = w.filter((y) => y !== 'Keine'); return w.includes('Keine') && z() < 0.4 ? ['Keine'] : ohne.filter(() => z() < 0.4).concat(z.aus(ohne)).filter((y, i, l) => l.indexOf(y) === i); }
  if (q.art === 'datum') return zwei(z.zahl(1, 28)) + '.' + zwei(z.zahl(1, 12)) + '.' + z.zahl(1965, 2026);
  if (q.art === 'monat') return zwei(z.zahl(1, 12)) + '.' + z.zahl(2024, 2027);
  if (q.art === 'betrag') return z.zahl(10, 2500) + ',' + zwei(z.zahl(0, 99));
  if (q.art === 'zahl') return String(z.zahl(1, 9));
  if (q.art === 'stand') return true;
  if (q.art === 'liste') {
    const l = [];
    for (let n = z.zahl(1, Math.min(2, q.max || 2)); n; n--) { const e = {}; Object.keys(q.felder).forEach((f) => { const kk = Object.assign({}, k, { eintrag: e }); if (!q.felder[f].wenn || q.felder[f].wenn(kk)) e[f] = antwort(q.felder[f], kk, z); }); l.push(e); }
    return l;
  }
  return z.aus(['Muster', 'Beispiel', 'Demir', 'Kowalski']);
}
// Regeln für sichtbare Texte (David 25.12.2026): Jede Frage steht für sich („Wie viel Altersrente im Monat?“, nie „Wie viel ist das?“), und das Wort „Akte“ kommt nicht vor.
// das/dies/es/dafür ohne Hauptwort davor in derselben Frage zählt als unklar; „das Kind“, „gibt es“, „geht es um“ nicht. → Liste der Fundstellen
function textfunde(t, art) {
  const aus = [], s = String(t || ''); if (/\bAkten?\b/.test(s)) aus.push('„Akte“: ' + s); if (art && art !== 'text') return aus;
  const m = /(^|[^A-Za-zÄÖÜäöüß])(das|dies|es|dafür)(?=$|[^A-Za-zÄÖÜäöüß])/gi; let x;
  while ((x = m.exec(s))) {
    const vor = s.slice(0, x.index), nach = s.slice(x.index + x[0].length), w = x[2].toLowerCase(); if (w === 'das' && /^ (?:[a-zäöüß]{3,}(?:e|en|er|es) ){0,2}[A-ZÄÖÜ]/.test(nach)) continue; // Artikel
    if (w === 'es' && (/(gibt|gab|geht|ging|handelt|kommt|kam|braucht)\s*$/i.test(vor) || /^ (gibt|gab|geht|ging|handelt)/.test(nach))) continue;
    if (/^,/.test(x[1]) || /,\s?$/.test(vor) || /^ zu [a-zäöüß]+ [A-ZÄÖÜ]/.test(nach) || (w === 'es' && /^ für [A-ZÄÖÜ]/.test(nach))) continue; // „etwas, das …“, „das zu versteuernde Einkommen“
    if (/\s[A-ZÄÖÜ][a-zäöüß]+/.test(vor.replace(/\b(Euro|Monat|Jahr|Tag|Geld)\b/g, ''))) continue; aus.push('ohne Bezug: ' + s); break; // Hauptwort steht davor
  }
  return aus;
}
// Zusatzlauf „ehrlicher Nutzer“: Jeder Haushalt hat feste wahre Antworten, die nie geändert werden. Bei lauter wahren Antworten darf kein Widerspruch entstehen und keine Frage zweimal kommen.
// Aufruf: ehrlich({ tabelle, gemeinsam, haushalt: (z) => ({ akte, wahr }), fehlende: (a) => Liste, tag, land: (a) => Land, n }) → { fehler, gesehen }
// wahr(k, id) → wahre Antwort in der Form von setz. undefined: „mehr“ fragt wahr(k, Wert, true) je Auswahl ('ja' = ankreuzen), „jn“ gilt als 'nein', sonst eine einmal gewählte zufällige Antwort
function wahreAntwort(q, k, id, wahr, z) {
  const v = wahr(k, id); if (v !== undefined) return v;
  if (q.art === 'mehr') { const an = wert(q.wahl, k).map((y) => y[0]).filter((y) => y !== 'Keine' && wahr(k, y, true) === 'ja'); return an.length ? an : ['Keine']; }
  return q.art === 'jn' ? 'nein' : antwort(q, k, z);
}
function ehrlich(o) {
  const fehler = [], gesehen = {}, T = o.tabelle, G = o.gemeinsam || {}, melde = (t) => { if (fehler.length < 12 && !fehler.includes(t)) fehler.push(t); };
  for (let n = 0; n < (o.n || 200) && fehler.length < 12; n++) {
    const z = zufall((o.start || 1) * 700001 + n), h = o.haushalt(z), a = h.akte, da = new Set(), spur = [];
    for (let s = 0; s < (o.schritte || 400); s++) {
      if (T.lauf) T.lauf(a, o.tag, o.land ? o.land(a) : ''); const l = o.fehlende(a).filter((x) => !x.weiter); if (!l.length) break;
      const x = l.find((y) => y.grund) || z.aus(l), key = JSON.stringify(Object.assign({}, x, { grund: undefined })), q = (T.fragen || {})[x.id] || (G.fragen || {})[x.id], wo = ' (Haushalt ' + n + ', zuletzt ' + spur.slice(-4).join(' ') + ')';
      if (x.grund) { melde('„' + x.grund + '“ trotz wahrer Antworten: ' + x.id + wo); break; } if (!q) { melde('keine Frage für „' + x.id + '“'); break; } if (da.has(key)) { melde('zweimal gefragt: ' + x.id + wo); break; }
      da.add(key); gesehen[x.id] = true; const k = kontext(o, a, z, x), v = wahreAntwort(q, k, x.id, h.wahr, z); if (q.keine && q.keine.setz && Array.isArray(v) && !v.length) q.keine.setz(k, true); else q.setz(k, v); spur.push(x.id + (x.person == null ? '' : x.person) + '=' + JSON.stringify(v));
    }
  }
  return { fehler, gesehen: Object.keys(gesehen) };
}
function lauf(o) {
  const fehler = [], gesehen = {}, T = o.tabelle, G = o.gemeinsam || {}, schritte = o.schritte || 400;
  const texte = {}, melde = (t) => { if (fehler.length < 12 && !fehler.includes(t)) fehler.push(t); }, frage = (id) => (T.fragen || {})[id] || (G.fragen || {})[id];
  const kurz = (x) => x.id + (x.person == null ? '' : x.person) + (x.grund ? '!' + x.grund : '');
  for (let n = 0; n < (o.n || 400) && fehler.length < 12; n++) {
    const z = zufall((o.start || 1) * 100003 + n), a = o.akte(z), spur = []; let s = 0, l = [];
    for (; s < schritte; s++) {
      if (T.lauf) T.lauf(a, o.tag, o.land ? o.land(a) : '');
      l = o.fehlende(a, z).filter((x) => !x.weiter); if (!l.length) break;
      const x = z.aus(l), q = frage(x.id); if (!q) { melde('keine Frage für „' + x.id + '“ (Seite ' + x.seite + ')'); break; }
      gesehen[x.id] = true; if (!(T.seiten || {})[x.seite] && !(G.seiten || {})[x.seite]) melde('kein Titel für Seite „' + x.seite + '“');
      const k = kontext(o, a, z, x), text = wert(q.text, k), hilfe = wert(q.hilfe, k) || '';
      if (!text || /undefined|null|NaN|\[object|=>|function ?\(/.test(text + hilfe + JSON.stringify(wert(q.wahl, k) || '', (_, y) => (typeof y === 'function' ? String(y) : y)))) melde(x.id + ': Text fehlt oder kaputt: ' + text);
      if (String(text).length > 160) melde(x.id + ': Frage zu lang (' + text.length + ')'); if (hilfe.length > ((o.laenger || {})[x.id] || 140)) melde(x.id + ': Hilfe zu lang (' + hilfe.length + ')');
      textfunde(text).concat(textfunde(hilfe, 'hilfe')).forEach((f) => { texte[x.id + ': ' + f] = true; });
      if (x.grund && !(T.gruende || {})[x.grund] && !(G.gruende || {})[x.grund]) melde('kein Text für Grund „' + x.grund + '“ (' + x.id + ')');
      const v = antwort(q, k, z); if (v === undefined) { melde(x.id + ': keine Antwort möglich'); break; }
      q.setz(k, v); if (q.art !== 'stand' && !q.zurueckAnders && JSON.stringify(q.lies(k)) !== JSON.stringify(v)) melde(x.id + ': gelesen ' + JSON.stringify(q.lies(k)) + ' statt ' + JSON.stringify(v));
      spur.push(kurz(x) + '=' + JSON.stringify(v));
    }
    if (l.length && s >= schritte) melde('Sackgasse (Haushalt ' + n + '): offen ' + l.map(kurz).join(', ') + ' – zuletzt ' + spur.slice(-6).join(' '));
    if (o.hand) o.hand(a, z).forEach((h) => {
      const H = Object.assign({}, G.hand, T.hand), v = h.indexOf(':') < 0 ? '' : h.slice(0, h.indexOf(':') + 1), t = H[h] || (v && H[v]), text = typeof t === 'function' ? t(h.slice(v.length), kontext(o, a, z, {})) : t;
      if (!text || /undefined|null/.test(text)) melde('kein Text für „' + h + '“ (von Hand)');
    });
  }
  return { fehler, texte: Object.keys(texte), gesehen: Object.keys(gesehen), nie: Object.keys(T.fragen || {}).filter((x) => !gesehen[x]) };
}
// ---------- Wortlaut: Fragt SoLo dasselbe wie der Vordruck, nicht enger und nicht weiter? ----------
// Je Tabelle eine Vergleichsliste (JSON): Kürzel → { vordruck, zeile, sinn (Bedeutung im Vordruck, mit eigenen Worten), geprueft (jjjj-mm-tt), summe }. summe = Prüfsumme aller Texte der Frage.
// Ändert sich ein Text, wird der Test rot. Dann: Vordruck aufschlagen, Bedeutung vergleichen, danach geprueft und summe neu eintragen (die Meldung nennt den Wert). Nie nur die Summe übernehmen.
// Fragen, die kein Kreuz im Vordruck setzen (Ablauf in SoLo), bekommen vordruck 'SoLo'.
// Aufruf: wortlaut({ tabelle, liste, kontexte: (id, q) => [k, …] (alle Fälle mit eigenem Text: du, andere Person, Fassung …) }) → Fehlerliste
const setztKreuz = (q) => /^(jn|wahl|mehr|person)$/.test(q.art || '') || (q.art === 'liste' && Object.keys(q.felder || {}).some((f) => /^(jn|wahl|mehr)$/.test(q.felder[f].art)));
function alleTexte(q, ks) {
  const aus = [], dazu = (v, k) => { let t; try { t = wert(v, k); } catch (x) { return; } if (Array.isArray(t)) t.forEach((y) => aus.push(y.join(' / '))); else if (t) aus.push(String(t)); };
  ks.forEach((k) => { ['text', 'hilfe', 'wahl'].forEach((f) => dazu(q[f], k)); Object.keys(q.felder || {}).forEach((f) => ['text', 'hilfe', 'wahl'].forEach((g) => dazu(q.felder[f][g], k))); });
  return aus.filter((t, i) => aus.indexOf(t) === i);
}
const summeVon = (q, ks) => require('crypto').createHash('sha256').update(JSON.stringify(alleTexte(q, ks))).digest('hex').slice(0, 10);
function wortlaut(o) {
  const fehler = [], F = o.tabelle.fragen, L = o.liste || {};
  Object.keys(F).filter((id) => setztKreuz(F[id]) || L[id]).forEach((id) => {
    const e = L[id], summe = summeVon(F[id], o.kontexte(id, F[id])); if (!e) { fehler.push('„' + id + '“ fehlt in der Vergleichsliste (summe ' + summe + ')'); return; }
    if (!e.vordruck || !e.zeile || String(e.sinn || '').length < 8 || e.sinn.length > 200 || !/^\d{4}-\d{2}-\d{2}$/.test(e.geprueft || '')) fehler.push('„' + id + '“: Eintrag unvollständig');
    if (e.summe !== summe) fehler.push('„' + id + '“: Text geändert. Mit ' + e.vordruck + ', ' + e.zeile + ' vergleichen (' + e.sinn + '), dann geprueft und summe ' + summe + ' eintragen');
  });
  Object.keys(L).filter((id) => !F[id]).forEach((id) => fehler.push('„' + id + '“ steht in der Vergleichsliste, aber nicht in der Tabelle'));
  return fehler;
}
// ---------- Zurückgenommen heißt weg (Fehlerart „alter Wert steht nach ‚Weiß ich nicht‘ oder ‚Nein‘ noch im Antrag“, Prüferfund 25.12.2026) ----------
// Aufruf: rueckzug({ tabelle, gemeinsam, weg: FragenVerzeichnis.fuer(T), akte: (z) => Akte, tag, land, form, n }) → { fehler, geprueft }
//  1. weiss: Erst eine Antwort, dann „Weiß ich nicht“ → Vordruck, Blatt und Brief hängen nicht davon ab, was vorher dastand.
//  2. nein / keins: Was nur bei der alten Antwort nötig war und jetzt nicht mehr gefragt wird, ändert Vordruck, Blatt und Brief nicht mehr.
function rueckzug(o) {
  const T = o.tabelle, G = o.gemeinsam, N = o.weg, funde = {}, kopie = (x) => JSON.parse(JSON.stringify(x)), frage = (id) => (T.fragen || {})[id] || G.fragen[id]; let geprueft = 0;
  const e = (a) => ({ a, privat: { personen: {} }, tag: o.tag, land: o.land || '', form: o.form || '' }), ord = (a) => { if (T.lauf) T.lauf(a, o.tag, o.land || ''); return a; };
  const druck = (a) => { const x = e(ord(kopie(a))), l = N.formulare(x); return JSON.stringify([l.map((f) => [f.vordruck, f.person, f.vordruck ? N.eintraege(x, f) : 0]), N.schreiben(x), N.blatt(x)]); };
  const kurz = (x) => JSON.stringify(Object.assign({}, x, { grund: undefined })), offen = (a) => { const l = N.fehlende(e(ord(a))).filter((x) => !x.weiter); return (T.buendeln ? T.buendeln(l, a) : l).filter((x) => !x.weiter); /* Hinweise halten nie auf, auch erst beim Bündeln erkannte */ }, k = (a, x, z) => Object.assign(kontext({ tag: o.tag, land: () => o.land || '' }, a, z, x), { form: o.form || '', privat: { personen: {} } });
  const setz = (a, x, v, z) => { const b = kopie(a), q = frage(x.id); q.setz(k(b, x, z), kopie(v)); return b; }, fehlt = (a, x) => offen(kopie(a)).some((y) => kurz(y) === kurz(x));
  for (let n = 0; n < (o.n || 4) || (geprueft < 8 && n < 40); n++) { // so lange, bis wirklich etwas geprüft ist
    const z = zufall((o.start || 1) * 9973 + n), a = o.akte(z), da = []; let fertig = false;
    for (let s = 0; s < 500; s++) { const l = offen(a); if (!l.length) { fertig = true; break; } const x = l[0], q = frage(x.id); if (!q) break; const v = antwort(q, k(a, x, z), z); if (v === undefined) break; q.setz(k(a, x, z), v); const y = JSON.parse(kurz(x)); if (q.art !== 'stand' && !/^(kind|personGewechselt)$/.test(x.id) && !da.some((w) => kurz(w) === kurz(y))) da.push(y); }
    if (!fertig) continue; const voll = kopie(a), nur = (f) => { try { return f(); } catch (x) { return null; } };
    const noetig = da.filter((d) => nur(() => { const q = frage(d.id), leer = Array.isArray(q.lies(k(kopie(voll), d, z))) ? [] : ''; return fehlt(setz(voll, d, leer, z), d); }));
    const stoert = (b, d, d0) => nur(() => { for (let i = 0; i < 2; i++) { const q = frage(d.id), v = antwort(q, k(kopie(b), d, z), z); if (v === undefined) return null; if (druck(setz(b, d, v, z)) !== d0) return v; } return null; });
    const wer = da.filter(() => z() < (o.gruendlich ? 1 : 25 / da.length)); // Stichprobe je Haushalt, sonst zu langsam
    for (const g of wer) {
      const q = frage(g.id), alt = nur(() => q.lies(k(kopie(voll), g, z))), neu = [];
      if (q.weiss) { // Antwort 1 → weiß nicht  gegen  Antwort 2 → weiß nicht
        const w = [0, 1, 2].map(() => nur(() => { const v = antwort(Object.assign({}, q, { zufall: undefined }), k(kopie(voll), g, z), z), w0 = q.zufall ? q.zufall(k(kopie(voll), g, z), z) : v; return [w0 === 'weiss' ? v : w0, druck(setz(setz(voll, g, w0 === 'weiss' ? v : w0, z), g, 'weiss', z))]; })).filter(Boolean);
        geprueft++; if (new Set(w.map((y) => y[1])).size > 1) funde['weiss: ' + g.id] = true;
      }
      const wahlen = q.art === 'jn' ? ['nein', 'ja'] : q.art === 'wahl' ? (wert(q.wahl, k(kopie(voll), g, z)) || []).map((y) => y[0]) : q.art === 'mehr' && (wert(q.wahl, k(kopie(voll), g, z)) || []).some((y) => y[0] === 'Keine') ? [['Keine']] : []; wahlen.filter((v) => JSON.stringify(v) !== JSON.stringify(alt)).filter((v, i, l) => l.length < 4 || z() < 3 / l.length).forEach((v) => neu.push([v, nur(() => setz(voll, g, v, z))])); if (q.keine && typeof q.keine === 'object') neu.push(['keine', nur(() => { const b = kopie(voll); q.keine.setz(k(b, g, z), true); return b; })]);
      for (const [v, b] of neu) { if (!b || offen(kopie(b)).some((y) => y.grund)) continue; let d0 = null; const bO = offen(kopie(b)).map(kurz); for (const d of noetig) { if (kurz(d) === kurz(g) || bO.indexOf(kurz(d)) >= 0) continue; /* jetzt neu gefragt */ const weg = nur(() => { const qd = frage(d.id), leer = Array.isArray(qd.lies(k(kopie(b), d, z))) ? [] : ''; return offen(setz(b, d, leer, z)).every((y) => bO.indexOf(kurz(y)) >= 0); }); /* fragt SoLo danach etwas anderes, war die Angabe noch nötig */ if (!weg || !nur(() => { const w = frage(d.id).lies(k(kopie(b), d, z)); return w !== undefined && w !== null && /[A-Za-z0-9]/.test(JSON.stringify(typeof w === 'object' ? [].concat(w).map((y) => (y && typeof y === 'object' ? Object.values(y) : y)) : w)); })) continue; /* dort steht nichts mehr */ geprueft++; if (d0 === null) d0 = nur(() => druck(b)); const s = stoert(b, d, d0); if (s !== null) funde[g.id + '=' + JSON.stringify(v) + ' → ' + d.id] = true; } }
    }
    // 3. auch Freiwilliges: Eine Frage, die nach der neuen Antwort gar nicht mehr gestellt wird (wenn ist falsch), ändert nichts mehr
    const alles = [].concat(...Object.keys(T.fragen || {}).map((id) => [{ id }].concat(voll.personen.map((_, i) => ({ id, person: i }))))).concat(da).filter((x) => { const q = frage(x.id); return q && q.lies && q.setz && q.wenn && q.art !== 'stand' && !/^(kind|personGewechselt|gleich:.*)$/.test(x.id); }), gefuellt = kopie(voll), leerW = (w) => w === undefined || w === null || w === '' || (Array.isArray(w) && !w.length);
    alles.forEach((x) => { const b = nur(() => { const q = frage(x.id), y = k(kopie(gefuellt), x, z); if (!q.wenn(y) || !leerW(q.lies(y))) return null; const c = setz(gefuellt, x, antwort(q, y, z), z); druck(c); return c; }); if (b) { Object.keys(gefuellt).forEach((f) => delete gefuellt[f]); Object.assign(gefuellt, b); } });
    for (const g of wer) { const q = frage(g.id), ws = nur(() => (q.art === 'jn' ? ['ja', 'nein'] : /^(wahl|mehr)$/.test(q.art) ? wert(q.wahl, k(kopie(gefuellt), g, z)).map((y) => y[0]).filter((y, i, l) => l.length < 5 || z() < 4 / l.length) : [])) || [];
      for (const v of ws) { const b = nur(() => ord(setz(gefuellt, g, q.art === 'mehr' ? [v] : v, z))); if (!b) continue; let d0 = null; for (const x of alles) { if (x.id === g.id) continue; nur(() => { const qd = frage(x.id), y = k(kopie(b), x, z); if (qd.wenn(y)) return; const w = qd.lies(y); if (leerW(w)) return; if (d0 === null) d0 = druck(b); geprueft++; if (druck(setz(b, x, Array.isArray(w) ? [] : '', z)) !== d0) funde[g.id + '=' + JSON.stringify(v) + ' → ' + x.id] = true; }); } } }
  }
  return { fehler: Object.keys(funde).filter((f) => !(o.erlaubt || []).some((x) => (x.test ? x.test(f) : x === f))), geprueft };
}
module.exports = { rueckzug, textfunde, lauf, zufall, wortlaut, summeVon, alleTexte, setztKreuz, ehrlich, antwort };
