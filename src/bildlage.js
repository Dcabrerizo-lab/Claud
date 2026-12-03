// Fotos von Briefen für die Texterkennung im Browser (Tesseract.js) vorbereiten: Graustufen, gleichmäßige Helligkeit, Kontrast,
// Lage (um 90° gedreht) und Schräglage bis ±25° erkennen und gerade drehen. Reine Funktionen auf Graubildern { w, h, d: Uint8Array },
// damit sie in Node (test/test-bildlage.js) genauso laufen wie im Browser. Fototest Musterbescheid 03.12.2026: Ein um 90° gedrehtes Foto
// lieferte ungedreht nur Wortsalat, ein um etwa 15–20° schiefes Foto bei schlechtem Licht ein einziges Wort.
// Lage auf 180° genau: Die Schrift sieht auf dem Kopf im Profil gleich aus. Darum liest src/app.js erst die erkannte Lage und nur, wenn
// die Erkennung unsicher ist, noch einmal um 180° gedreht (sicherer gilt), siehe besserLesen.
const Bildlage = (function () {
  'use strict';
  function bild(w, h, d) { return { w: w, h: h, d: d || new Uint8Array(w * h) }; }
  // RGBA (Canvas getImageData) → Grau (ITU-R BT.601)
  function grau(rgba, w, h) {
    const d = new Uint8Array(w * h);
    for (let i = 0, j = 0; i < d.length; i++, j += 4) d[i] = (rgba[j] * 299 + rgba[j + 1] * 587 + rgba[j + 2] * 114) / 1000;
    return bild(w, h, d);
  }
  // Verkleinern durch Mitteln (Flächen), nie vergrößern
  function verkleinern(b, maxSeite) {
    const f = Math.max(b.w, b.h) / maxSeite;
    if (f <= 1) return b;
    const w = Math.max(1, Math.round(b.w / f)), h = Math.max(1, Math.round(b.h / f)), o = bild(w, h);
    for (let y = 0; y < h; y++) {
      const y0 = Math.floor(y * b.h / h), y1 = Math.max(y0 + 1, Math.floor((y + 1) * b.h / h));
      for (let x = 0; x < w; x++) {
        const x0 = Math.floor(x * b.w / w), x1 = Math.max(x0 + 1, Math.floor((x + 1) * b.w / w));
        let s = 0;
        for (let yy = y0; yy < y1; yy++) { const r = yy * b.w; for (let xx = x0; xx < x1; xx++) s += b.d[r + xx]; }
        o.d[y * w + x] = s / ((y1 - y0) * (x1 - x0));
      }
    }
    return o;
  }
  // Mittelwert im Fenster (2r+1)² über ein Summenbild (Integralbild)
  function mittel(b, r) {
    const W = b.w + 1, I = new Float64Array(W * (b.h + 1)), o = new Float32Array(b.w * b.h);
    for (let y = 0; y < b.h; y++) { let s = 0; for (let x = 0; x < b.w; x++) { s += b.d[y * b.w + x]; I[(y + 1) * W + x + 1] = I[y * W + x + 1] + s; } }
    for (let y = 0; y < b.h; y++) {
      const y0 = Math.max(0, y - r), y1 = Math.min(b.h, y + r + 1);
      for (let x = 0; x < b.w; x++) {
        const x0 = Math.max(0, x - r), x1 = Math.min(b.w, x + r + 1);
        o[y * b.w + x] = (I[y1 * W + x1] - I[y0 * W + x1] - I[y1 * W + x0] + I[y0 * W + x0]) / ((y1 - y0) * (x1 - x0));
      }
    }
    return o;
  }
  // Helligkeit ausgleichen (Schatten, schlechtes Licht): durch den hellen Hintergrund teilen (großes Fenster, auf kleinem Bild gerechnet),
  // danach Kontrast strecken (1 % dunkelste → schwarz, 1 % hellste → weiß)
  function normalisieren(b) {
    const k = verkleinern(b, 300), r = Math.max(4, Math.round(Math.max(k.w, k.h) / 20));
    // Hintergrund: Maximum statt Mittel wäre empfindlich für Glanzlichter; Mittel aus dem helleren Teil (Mittel nach Abzug dunkler Pixel)
    const m1 = mittel(k, r), hell = bild(k.w, k.h);
    for (let i = 0; i < k.d.length; i++) hell.d[i] = Math.max(k.d[i], m1[i]);
    const hg = mittel(hell, r), o = bild(b.w, b.h), sx = k.w / b.w, sy = k.h / b.h;
    const tmp = new Float32Array(b.w * b.h), hist = new Uint32Array(256);
    for (let y = 0; y < b.h; y++) {
      const ky = Math.min(k.h - 1, Math.floor(y * sy));
      for (let x = 0; x < b.w; x++) {
        const v = b.d[y * b.w + x] / Math.max(16, hg[ky * k.w + Math.min(k.w - 1, Math.floor(x * sx))]);
        const q = Math.min(255, v * 230); tmp[y * b.w + x] = q; hist[q | 0]++;
      }
    }
    const n = b.w * b.h; let lo = 0, hi = 255, s = 0;
    for (; lo < 255 && (s += hist[lo]) < n * 0.01; lo++);
    s = 0; for (; hi > 0 && (s += hist[hi]) < n * 0.01; hi--);
    if (hi - lo < 32) { lo = Math.max(0, hi - 32); }
    for (let i = 0; i < n; i++) o.d[i] = Math.max(0, Math.min(255, (tmp[i] - lo) * 255 / (hi - lo)));
    return o;
  }
  // Schwelle nach Otsu (trennt hell/dunkel bestmöglich)
  function otsu(d) {
    const hist = new Float64Array(256); for (let i = 0; i < d.length; i++) hist[d[i]]++;
    let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i];
    let sB = 0, wB = 0, best = 0, t = 128;
    for (let i = 0; i < 256; i++) {
      wB += hist[i]; if (!wB) continue; const wF = d.length - wB; if (!wF) break;
      sB += i * hist[i]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF);
      if (v > best) { best = v; t = i; }
    }
    return t;
  }
  // Dunkle Punkte (Schrift) auf einem kleinen Bild: dunkler als die Umgebung (örtliche Schwelle), nur auf dem Papier.
  // Papier = Umgebung überwiegend hell (Otsu); Muster im Hintergrund (Sofa, Tischplatte, Teppich) würden sonst das Profil bestimmen.
  function schrift(k) {
    const m = mittel(k, Math.max(6, Math.round(Math.max(k.w, k.h) / 40))), xs = [], ys = [];
    const t = otsu(k.d), hell = bild(k.w, k.h);
    for (let i = 0; i < k.d.length; i++) hell.d[i] = k.d[i] > t ? 255 : 0;
    const papier = mittel(hell, Math.max(8, Math.round(Math.max(k.w, k.h) / 25)));
    const rx = Math.round(k.w * 0.02), ry = Math.round(k.h * 0.02);
    for (let y = ry; y < k.h - ry; y++) for (let x = rx; x < k.w - rx; x++) { const i = y * k.w + x; if (papier[i] > 170 && k.d[i] < m[i] * 0.82 && k.d[i] < 200) { xs.push(x); ys.push(y); } }
    return { xs: xs, ys: ys };
  }
  // Projektionsprofil: Punkte um den Winkel a (Grad, im Uhrzeigersinn) gedreht, Zeilenhöhe 1 px; Schriftzeilen ergeben scharfe Spitzen.
  // Maß: Summe der quadrierten Zeilensummen (je gerader die Zeilen liegen, desto größer)
  function profil(p, a, w, h) {
    const r = a * Math.PI / 180, s = Math.sin(r), c = Math.cos(r), off = Math.ceil(Math.abs(w * s) + Math.abs(h * c)) + w + h, hist = new Float64Array(2 * off + 2);
    for (let i = 0; i < p.xs.length; i++) hist[Math.round(p.xs[i] * s + p.ys[i] * c) + off]++;
    let q = 0; for (let i = 0; i < hist.length; i++) q += hist[i] * hist[i];
    return q;
  }
  // Lage erkennen: Winkel (Grad, im Uhrzeigersinn), um den das Bild zu drehen ist, damit die Zeilen waagrecht liegen.
  // Gesucht wird in −25…25° und 65…115° (Foto um 90° gedreht); grob in 1°-Schritten, dann fein in 0,2°.
  // Ergebnis { winkel, guete }: guete = Verhältnis bester Wert zum Mittel aller Winkel (unter etwa 1,15: kein klares Profil → nicht drehen)
  function lage(b) {
    const k = verkleinern(b, 900), p = schrift(k);
    if (p.xs.length < 200) return { winkel: 0, guete: 0 };
    // höchstens 60 000 Punkte (gleichmäßig ausgedünnt): schnell genug auch auf älteren Handys
    if (p.xs.length > 60000) { const st = p.xs.length / 60000, xs = [], ys = []; for (let i = 0; i < p.xs.length; i += st) { xs.push(p.xs[i | 0]); ys.push(p.ys[i | 0]); } p.xs = xs; p.ys = ys; }
    // Hochkant gedreht nur, wenn das Profil dort deutlich (15 %) besser ist: Briefe liegen meist aufrecht
    let best = 0, bq = -1, summe = 0, n = 0;
    for (const basis of [0, 90]) {
      for (let a = basis - 25; a <= basis + 25; a++) { const q0 = profil(p, a, k.w, k.h), q = basis ? q0 / 1.15 : q0; summe += q0; n++; if (q > bq) { bq = q; best = a; } }
    }
    if (best >= 65) bq *= 1.15;
    let fein = best;
    for (let a = best - 1; a <= best + 1.0001; a += 0.2) { const q = profil(p, a, k.w, k.h); if (q > bq) { bq = q; fein = a; } }
    const guete = bq / (summe / n);
    let w = Math.round(fein * 10) / 10;
    if (guete < 1.15) w = 0;
    // Kleine Schräglage unter 0,5° lohnt das Drehen nicht
    if (Math.abs(w) < 0.5) w = 0;
    return { winkel: w, guete: Math.round(guete * 100) / 100 };
  }
  // Drehen um a Grad im Uhrzeigersinn (bilinear), Fläche wächst mit, Ecken weiß. 90/180/270 exakt ohne Glätten.
  function drehen(b, a) {
    a = ((a % 360) + 360) % 360;
    if (a === 0) return b;
    if (a === 90 || a === 180 || a === 270) {
      const w = a === 180 ? b.w : b.h, h = a === 180 ? b.h : b.w, o = bild(w, h);
      for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
        const v = b.d[y * b.w + x];
        if (a === 90) o.d[x * w + (w - 1 - y)] = v; else if (a === 180) o.d[(h - 1 - y) * w + (w - 1 - x)] = v; else o.d[(h - 1 - x) * w + y] = v;
      }
      return o;
    }
    const r = a * Math.PI / 180, s = Math.sin(r), c = Math.cos(r);
    const w = Math.ceil(Math.abs(b.w * c) + Math.abs(b.h * s)), h = Math.ceil(Math.abs(b.w * s) + Math.abs(b.h * c)), o = bild(w, h);
    const cx = (b.w - 1) / 2, cy = (b.h - 1) / 2, ox = (w - 1) / 2, oy = (h - 1) / 2;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        // Rückwärts: Zielpunkt gegen den Uhrzeigersinn ins Quellbild
        const dx = x - ox, dy = y - oy, sxp = dx * c + dy * s + cx, syp = -dx * s + dy * c + cy;
        const x0 = Math.floor(sxp), y0 = Math.floor(syp);
        if (x0 < 0 || y0 < 0 || x0 >= b.w - 1 || y0 >= b.h - 1) { o.d[y * w + x] = 255; continue; }
        const fx = sxp - x0, fy = syp - y0, i = y0 * b.w + x0;
        o.d[y * w + x] = (b.d[i] * (1 - fx) + b.d[i + 1] * fx) * (1 - fy) + (b.d[i + b.w] * (1 - fx) + b.d[i + b.w + 1] * fx) * fy;
      }
    }
    return o;
  }
  // Tabellenlinien entfernen: Tesseract liest Zeilen mit Gitterlinien oft als Wortsalat („| 00] 000] 259,00“). Waagrechte und senkrechte
  // dunkle Läufe, die länger als 1/12 der Bildbreite (bzw. 1/12 der Höhe, mindestens 40 px) sind, werden weiß; Schrift ist kürzer.
  function linienWeg(b) {
    const o = bild(b.w, b.h, new Uint8Array(b.d)), dunkel = (v) => v < 140;
    const lw = Math.max(40, Math.round(b.w / 12)), lh = Math.max(40, Math.round(b.h / 12));
    const weg = new Uint8Array(b.w * b.h);
    for (let y = 0; y < b.h; y++) {
      let s = -1;
      for (let x = 0; x <= b.w; x++) {
        const d = x < b.w && dunkel(b.d[y * b.w + x]);
        if (d && s < 0) s = x; else if (!d && s >= 0) { if (x - s >= lw) for (let i = s; i < x; i++) weg[y * b.w + i] = 1; s = -1; }
      }
    }
    for (let x = 0; x < b.w; x++) {
      let s = -1;
      for (let y = 0; y <= b.h; y++) {
        const d = y < b.h && dunkel(b.d[y * b.w + x]);
        if (d && s < 0) s = y; else if (!d && s >= 0) { if (y - s >= lh) for (let i = s; i < y; i++) weg[i * b.w + x] = 1; s = -1; }
      }
    }
    // Saum der Linie (Kantenglättung) mitnehmen: ein Pixel ober-/unterhalb bzw. links/rechts, wenn es ebenfalls dunkel ist
    for (let i = 0; i < weg.length; i++) if (weg[i]) o.d[i] = 255;
    for (let y = 1; y < b.h - 1; y++) for (let x = 1; x < b.w - 1; x++) {
      const i = y * b.w + x;
      if (!weg[i] && b.d[i] < 200 && (weg[i - 1] || weg[i + 1] || weg[i - b.w] || weg[i + b.w])) o.d[i] = 255;
    }
    return o;
  }
  // Alles zusammen: Bild für die Texterkennung (höchstens maxSeite Pixel lang), erkannter Winkel und Güte
  function vorbereiten(b, maxSeite) {
    const g = verkleinern(b, maxSeite || 2400), l = lage(g);
    return { bild: linienWeg(drehen(normalisieren(g), l.winkel)), winkel: l.winkel, guete: l.guete };
  }
  // Ergebnis der Texterkennung bewerten: Wörter mit mindestens 3 Buchstaben und Konfidenz ab 60. Zahl solcher Wörter zählt mehr als der Mittelwert.
  function bewerten(woerter) {
    let gut = 0, s = 0, n = 0;
    for (const x of woerter || []) {
      if (!x || typeof x.confidence !== 'number') continue;
      n++; s += x.confidence;
      if (x.confidence >= 60 && /[A-Za-zÄÖÜäöüß]{3,}/.test(x.text || '')) gut++;
    }
    return { gut: gut, mittel: n ? s / n : 0 };
  }
  // Unsicher gelesen (dann lohnt der zweite Versuch auf dem Kopf): weniger als 15 gute Wörter oder Mittel unter 55
  function unsicher(w) { return w.gut < 15 || w.mittel < 55; }
  // Welches von zwei Ergebnissen ist besser? (mehr gute Wörter; bei Gleichstand höhere mittlere Konfidenz)
  function besser(a, b) { return b.gut > a.gut || (b.gut === a.gut && b.mittel > a.mittel); }
  return { bild: bild, grau: grau, verkleinern: verkleinern, normalisieren: normalisieren, linienWeg: linienWeg, lage: lage, drehen: drehen, vorbereiten: vorbereiten, bewerten: bewerten, unsicher: unsicher, besser: besser };
})();
if (typeof module !== 'undefined') module.exports = Bildlage;
