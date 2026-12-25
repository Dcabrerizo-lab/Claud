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
      if (!text || /undefined|null|NaN|\[object/.test(text + hilfe)) melde(x.id + ': Text fehlt oder kaputt: ' + text);
      if (String(text).length > 160) melde(x.id + ': Frage zu lang (' + text.length + ')'); if (hilfe.length > 140) melde(x.id + ': Hilfe zu lang (' + hilfe.length + ')');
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
module.exports = { lauf, zufall, textfunde };
