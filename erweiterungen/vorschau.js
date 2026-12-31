// Oberfläche des Prüfpakets: in der Vorschau (erweiterungen/vorschau.html) und in der App unter „Brief prüfen“ (scripts/build.js).
// In der App gibt es keine Reiter und keine Lizenzprüfung.
// Alle Ausgaben über textContent bzw. Elemente – nie innerHTML mit Eingaben (Schutz vor eingeschleustem Code).
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  // „Keine Rechtsberatung“: immer derselbe Satz (Text rb.satz in src/lang/*.json); in der App aus der gewählten Sprache
  const RB_SATZ = 'Erste Einschätzung, keine Rechtsberatung. Es entscheidet das Amt, im Streit das Gericht.';
  const rbSatz = () => (window.SoloMehr && window.SoloMehr.rb ? window.SoloMehr.rb() : RB_SATZ);
  // Texte in der App-Sprache (src/lang/zusatz/*.json über window.SoloMehr.t); in der Vorschau ohne App der deutsche Text
  const tA = (k, de, p) => {
    const x = window.SoloMehr && window.SoloMehr.t ? window.SoloMehr.t(k, p) : null;
    return x && x !== k ? x : String(de).replace(/\{(\w+)\}/g, (m, n) => (p && p[n] != null ? p[n] : m));
  };
  // Profi-Lizenz (erweiterungen/profi.js, Entscheidung David 02.12.2026): Bewertung und Widerspruchsbegründung nur im Beratungsmodus mit
  // gültiger Lizenz. Sonst Privatansicht: Abweichungen neutral zum Mitnehmen in die Beratung, fristwahrender Widerspruch ohne Begründung.
  const profi = () => typeof Profi !== 'undefined' && Profi.aktiv();
  const beratungAn = () => !window.SoloBeratung || window.SoloBeratung.an();
  // SoLo Pflege & Rente ohne Profi-Lizenz (Entscheidung David 05.12.2026, Verkaufsreife-Prüfung Pflege, Recht R2; § 2 Abs. 1 RDG): Der Widerspruch
  // gegen den Pflegebescheid entsteht nur fristwahrend ohne Begründung, der Antrag auf Höherstufung als reiner Antrag ohne Begründung und ohne
  // Ziel-Pflegegrad. Die Abweichungen zum Gutachten stehen neutral in einer Liste „Das sollte eine Beratung prüfen“ (wie die Privatansicht der
  // Bescheid-Prüfungen oben). Seit der Vertriebsreife-Prüfung 12.12.2026 (Recht ROT, Entscheidung David 02.12.2026: Privatnutzer bekommen keine
  // Widerspruchsbegründung) gilt das in ALLEN Fassungen (Start, Voll, Pflege): Begründung und Ziel-Pflegegrad nur im Beratungsmodus mit Profi-Lizenz.
  const pfPrivat = () => !profi();
  const pfVariante = () => !!(window.SoloMehr && window.SoloMehr.variante === 'pflege');
  const pfAufnehmen = () => (pfPrivat() ? 'In die Liste für die Beratung aufnehmen' : 'In das Schreiben aufnehmen');
  if (typeof Profi !== 'undefined' && typeof LIZENZ_SCHLUESSEL !== 'undefined') Profi.optionen({ schluessel: LIZENZ_SCHLUESSEL, demo: true }); // nur die Vorschau erlaubt die Demo-Lizenz
  const h = (tag, attrs, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(String(c)));
    return e;
  };
  const eur = (x) => BescheidSGB2.eur(x);
  const zahl = (s) => String(s).replace('.', ',');
  // Einkommen aus dem Check, das in einer Bescheid-Prüfung noch ergänzt werden muss (z. B. Brutto des zweiten Lohns): offen, solange das Feld
  // unverändert ist (Fable-Rechtsprüfung 13.12.2026, Fehlerart „Einkommensart aus dem Check fehlt in der Bescheid-Prüfung“)
  const checkOffen = { bs: [], ga: [], kz: [] };
  // Speichern der Eingaben im Fall (pruefStand, weiter unten): gesperrt während Leeren und Laden; bereit erst nach dem ersten Laden des Falls
  let pruefSperre = 0, pruefOffen = false, pruefBereit = false;
  const offenEintrag = (el, text, person) => ({ el, wert: el.value, text, person });
  const offenAktiv = (o) => o.el.isConnected && o.el.value === o.wert;
  const offenListe = (teil) => checkOffen[teil].filter(offenAktiv).map((o) => o.text);
  // Fehlerart „leeres Feld als 0“ je Person (Prüfrunde 9, Bescheid, Funde 1, 2 und 8; Test [r9-person-eink]): Lohn nur brutto oder nur netto und eine
  // Person ganz ohne Angabe sind offen, nicht 0. Eine eingetragene 0 ist eine Angabe. l: je Person { erw, da, nurBrutto, nurNetto, ausz }
  const einkJePerson = (teil, l) => l.flatMap((p, i) => {
    const n = String(i + 1);
    if (checkOffen[teil].some((o) => o.person === i + 1 && offenAktiv(o))) return []; // steht schon in offenListe
    if (p.ausz > 0) return [tA('pb.f.auszP', 'ausgezahlter Betrag von Person {n} (im Check steht nur der Betrag brutto: {wert})', { n, wert: eurZ(p.ausz) })];
    if (p.nurBrutto) return [tA('pb.f.nettoP', 'Lohn netto von Person {n} (der ausgezahlte Betrag)', { n })];
    if (p.nurNetto) return [tA('pb.f.bruttoP', 'Lohn brutto von Person {n} (steht auf der Lohnabrechnung)', { n })];
    return p.erw && !p.da ? [tA('pb.f.einkP', 'Einkommen von Person {n} (0, wenn keins)', { n })] : [];
  });
  // Fehlerart „Einkommensart aus dem Check fehlt in der Bescheid-Prüfung“ (Prüfrunde 4, 14.12.2026, F1): Angaben aus dem Check, die eine
  // Prüfung nicht selbst übernehmen oder rechnen kann, stehen als „nicht geprüft: …“ in der Liste der fehlenden Angaben. Kein Betrag und kein
  // „stimmt überein“, bis die Person sie selbst eingetragen bzw. geprüft hat und den Haken setzt; danach bleibt der Hinweis beim Ergebnis stehen.
  const ungeprueft = { bs: [], ga: [], wg: [], kz: [] };
  const ungeprOk = (teil) => { const c = document.getElementById(teil + '-ungepr-ok'); return !!(c && c.checked); };
  const ungeprListe = (teil) => (ungeprueft[teil].length && !ungeprOk(teil) ? ungeprueft[teil].map((t) => tA('pb.ug.pre', 'nicht geprüft: {text}', { text: t })) : []);
  // Bescheid außerhalb des bekannten Zeitraums (02/2026 bis 12/2027): Hinweis beim Ergebnis (Fable-Nachprüfung PR #366)
  const jahrHinweis = (box, r) => { if (r && r.wgReform) box.append(h('p', { class: 'note pp-jahr pp-wgreform', 'data-t': 'pb.wg.reform27', text: tA('pb.wg.reform27', 'Der Bundestag hat für 2027 eine Wohngeldreform beschlossen; SoLo kennt die neuen Werte noch nicht. Unterschiede bei Bescheiden ab Januar 2027 sind darum nur „bitte prüfen“.') })); if (r && r.jahrUnsicher) box.append(h('p', { class: 'note pp-jahr', 'data-t': 'pb.jahr.h', text: tA('pb.jahr.h', 'Für diesen Bescheid kennt SoLo nicht alle Beträge sicher: SoLo kennt sie nur für Bescheide von Februar 2026 bis Dezember 2027. Unterschiede sind darum nur „bitte prüfen“.') })); };
  // Haken gesetzt (selbst eingetragen oder geklärt): diese Angaben nicht mehr unter „Nicht geprüft“, sondern als bestätigt (Paket 1, Punkt 11, Test [p1-haken])
  const ungeprHinweis = (box, teil) => {
    const ok = ungeprOk(teil), ohnePunkt = (x) => x.map((t) => t.replace(/[.。]\s*$/, '')).join('; ');
    const l = (ok ? [] : ungeprueft[teil]).concat((typeof ungeprHinweisNur !== 'undefined' && ungeprHinweisNur[teil]) || []);
    if (ok && ungeprueft[teil].length) box.append(h('p', { class: 'note pp-ungeprueft-ok', 'data-t': 'pb.ug.okNote', text: tA('pb.ug.okNote', 'Selbst eingetragen oder mit einer Beratung geklärt: {liste}.', { liste: ohnePunkt(ungeprueft[teil]) }) }));
    if (l.length) box.append(h('p', { class: 'note pp-ungeprueft', text: tA('pb.ug.note', 'Nicht geprüft: {liste}.', { liste: ohnePunkt(l) }) }));
  };
  const ART_NAME = { lohn: 'Lohn', selbst: 'Einkommen aus selbstständiger Arbeit', wfbm: 'Lohn aus der Werkstatt für behinderte Menschen', rente: 'Rente', alg: 'Arbeitslosengeld', kg: 'Krankengeld', eg: 'Elterngeld', unt: 'Unterhalt' };
  const eurZ = (x) => BescheidSGB2.eur(+x);
  // Elterngeld-Freibetrag nach § 10 Abs. 5 Satz 2 und 3 BEEG (Grundsicherungsgeld, Sozialhilfe/Grundsicherung im Alter, Kinderzuschlag):
  // bis 300 € frei, soweit vor der Geburt Erwerbseinkommen war (höchstens dieses Einkommen), bei ElterngeldPlus die Hälfte
  // (https://www.gesetze-im-internet.de/beeg/__10.html, abgerufen 13.12.2026; Fable-Nachprüfung 13.12.2026, Fehlerart „Elterngeld-Freibetrag“).
  // Gleiche Logik wie derive egFrei in src/rules.js: Ohne Netto vor der Geburt (eg.vor) und mit einem Elterngeld, das auch ohne Arbeit
  // entstehen kann (bis zum Mindestbetrag, ggf. mit Geschwisterbonus und Mehrlingszuschlag), ist offen, ob ein Freibetrag zusteht:
  // Spanne lo (vorsichtig, 0 €) bis hi. Wohngeld hat eine eigene Regel (§ 14 Abs. 2 Nr. 6 WoGG mit § 10 Abs. 1, 3, 4 BEEG, ohne
  // Bedingung „vor der Geburt gearbeitet“), siehe erweiterungen/bescheid-wg.js egFrei.
  function egSpanne(eg, bonusMoegl) {
    const R = Rules.RULES, F = R.elterngeldFrei, b = +(eg && eg.betrag) || 0;
    if (!(b > 0)) return null;
    const k = Math.min(3, Math.max(1, +eg.kinder || 1)), vor = eg.vor === '' || eg.vor == null ? null : +eg.vor;
    const plusMax = (R.eg.max / 2) * (1 + R.eg.bonus) + (R.eg.mehrling / 2) * (k - 1);
    const plusSicher = eg.plus === true || (eg.plus == null && b < F + R.eg.mehrling * (k - 1)), basisSicher = eg.plus === false || (eg.plus == null && b > plusMax);
    const thr = R.eg.min + (bonusMoegl ? R.eg.bonusMin : 0) + R.eg.mehrling * (k - 1);
    const cap = vor == null ? Infinity : Math.max(0, vor - R.eg.pausch);
    const arten = plusSicher ? [true] : basisSicher ? [false] : [true, false];
    const mitArbeit = (plus) => Math.min(cap, F) / (plus ? 2 : 1);
    const lo = Math.min(...arten.map((pl) => (vor == null && b <= (pl ? thr / 2 : thr) ? 0 : mitArbeit(pl))));
    const hi = Math.max(...arten.map(mitArbeit));
    return { betrag: b, lo: Math.min(lo, b), hi: Math.min(hi, b), vorFehlt: vor == null };
  }
  function egMarke(el, sp) {
    delete el.dataset.egBetrag; delete el.dataset.egLo; delete el.dataset.egHi; delete el.dataset.egVorFehlt;
    if (!sp) return;
    el.dataset.egBetrag = sp.betrag; el.dataset.egLo = sp.lo; el.dataset.egHi = sp.hi; if (sp.vorFehlt) el.dataset.egVorFehlt = '1';
  }
  // Elterngeld-Anteil eines Felds „anderes Einkommen“ (aus dem Check markiert): höchstens der Wert im Feld (eigene Änderung zählt)
  const egAus = (ds, sonst) => (ds && +ds.egBetrag > 0 ? { anteil: Math.min(+ds.egBetrag, sonst), lo: +ds.egLo || 0, hi: +ds.egHi || 0, vorFehlt: ds.egVorFehlt === '1' } : null);
  const EG_HINWEIS = () => `Elterngeld: Hast du vor der Geburt gearbeitet, bleiben bis zu ${Rules.RULES.elterngeldFrei} € frei (ElterngeldPlus ${Rules.RULES.elterngeldFrei / 2} €).`;
  function egHinweisFeld(teil, anker, zeigen) {
    let p = $(teil + '-eg-hinweis');
    if (!p && zeigen && anker) { p = h('p', { class: 'small pp-fehlt-hinweis', id: teil + '-eg-hinweis' }); anker.insertAdjacentElement('afterend', p); }
    if (p) { p.textContent = EG_HINWEIS(); p.hidden = !zeigen; }
  }
  // Prüfung mit Elterngeld-Freibetrag: einmal mit dem kleinsten (lo), einmal mit dem größten möglichen Freibetrag (hi) rechnen. Eine Abweichung gilt
  // nur, wenn sie in beiden Rechnungen in dieselbe Richtung zeigt (dann der kleinere Betrag); liegt der Bescheid dazwischen oder passt zu einer,
  // ist das Ergebnis „passt“ mit dem Hinweis, dass ein Unterschied möglich ist. Nie ein sicheres „zu wenig“/„zu viel“ aus einem offenen Freibetrag.
  const WIRK_ZUVIEL = Object.keys({ zuViel: 1 })[0];
  function mitEgFrei(pruefe, e, personen) {
    const liste = personen(e), mitEg = liste.filter((p) => p && p.eg && p.eg.anteil > 0);
    if (!mitEg.length) return pruefe(e);
    const variante = (welche) => {
      const k = JSON.parse(JSON.stringify(e));
      personen(k).forEach((p) => { if (p && p.eg && p.eg.anteil > 0) p.sonstiges = Math.max(0, (+p.sonstiges || 0) - Math.min(p.eg.anteil, p.eg[welche])); });
      return pruefe(k);
    };
    const rLo = variante('lo'), offen = mitEg.some((p) => Math.min(p.eg.anteil, p.eg.hi) - Math.min(p.eg.anteil, p.eg.lo) > 0.005);
    if (!offen) return rLo;
    const rHi = variante('hi');
    const posten = rLo.posten.map((a) => {
      const b = rHi.posten.find((x) => x.key === a.key);
      if (!b || a.wirkung === b.wirkung && a.wirkung !== 'zuWenig' && a.wirkung !== 'zuViel') return a;
      if (a.wirkung === 'passt') return a;
      if (b.wirkung === 'passt') return b;
      const abw = (x) => x.wirkung === 'zuWenig' || x.wirkung === WIRK_ZUVIEL;
      if (abw(a) && a.wirkung === b.wirkung) return Math.abs(a.diff) <= Math.abs(b.diff) ? a : b;
      if (abw(a) && abw(b)) return Object.assign({}, a, { wirkung: 'passt', grund: null, egSpanne: true }); // Bescheid liegt dazwischen
      return a;
    });
    const r = Object.assign({}, rLo, { posten, gruende: posten.filter((p) => (p.wirkung === 'zuWenig' || p.wirkung === 'pruefen') && (p.grund || p.tKey)),
      zuWenigImMonat: Math.min(rLo.zuWenigImMonat || 0, rHi.zuWenigImMonat || 0) });
    if (rLo.zahlbetrag && rHi.zahlbetrag) r.zahlbetrag = Math.abs(rHi.zahlbetrag.diff) < Math.abs(rLo.zahlbetrag.diff) ? rHi.zahlbetrag : rLo.zahlbetrag;
    const spanne = mitEg.reduce((s, p) => s + Math.min(p.eg.anteil, p.eg.hi) - Math.min(p.eg.anteil, p.eg.lo), 0);
    r.hinweise = (rLo.hinweise || []).concat(`${EG_HINWEIS()} Ob das zutrifft, weiß SoLo nicht sicher. Beim Einkommen ist deshalb ein Unterschied von bis zu ${eurZ(spanne)} im Monat möglich. Bitte im Bescheid nachsehen oder bei einer Beratungsstelle prüfen lassen.`);
    return r;
  }
  // Angaben aus dem Check, deren Betrag offen ist (Abschlussrunde 9, Funde 1 und 2): Unterhaltsvorschuss kann im Bescheid als Einkommen stehen;
  // lebt ein Kind zum Teil beim anderen Elternteil, darf das Amt anteilig rechnen. Zweite Rechnung mit dem ungünstigsten Fall (u = Haushalt mit
  // höchstem Unterhaltsvorschuss, wechselHalb): Nur was auch dann fehlt, ist sicher „zu wenig“; der Rest ist „bitte prüfen“ mit Frage, ohne Grund.
  // Tests [r9-uvg], [r9-wechsel]
  const OFFEN_FRAGE = { uvg: 'Bekommt ein Kind Unterhaltsvorschuss oder Unterhalt? Dann oben als Einkommen des Kindes eintragen (0, wenn nichts kommt).', wechsel: 'Lebt ein Kind zum Teil beim anderen Elternteil, und wie viele Tage im Monat? Davon hängen Mehrbedarf und Beträge für das Kind ab.',
    kind: 'Deckt ein Kind seinen Bedarf mit eigenem Einkommen und Kindergeld selbst? Dann gehört es nicht zur Bedarfsgemeinschaft (§ 7 Abs. 3 Nr. 4 SGB II): Regelbedarf und Anteil an der Miete fehlen dann zu Recht.',
    eigentumwg: 'Welche Belastung erkennt die Wohngeldstelle bei Wohneigentum an (Lastenzuschuss, § 10 WoGG)?',
    eigentum: 'Welche Wohnkosten erkennt das Amt bei Wohneigentum an? Die Tilgung des Kredits zählt meist nicht mit; beim Wohngeld gilt die Lastenberechnung (§ 10 WoGG).',
    kopf: 'Wohnen noch andere Personen mit in der Wohnung? Dann werden die Wohnkosten meist nach Köpfen geteilt; beim Wohngeld können Verwandte als Haushaltsmitglieder mitzählen (§ 5 WoGG).',
    kap: 'Rechnet das Amt Kapitalerträge (Zinsen, Dividenden) als Einkommen an, und mit welchem Betrag?',
    heim: 'Wohnt die Person in einer besonderen Wohnform (Wohnheim) oder mit einem Partner? Dann gilt die Regelbedarfsstufe 2 (Anlage zu § 28 SGB XII).' };
  // Prüfrunde 9, Bescheid (20.12.2026), Fehlerart „Angabe aus dem Check ändert den richtigen Bescheid, die Prüfung kennt sie nicht“ (Funde 3, 4, 5, 7):
  // Eine Abweichung ist nur sicher, wenn sie auch im ungünstigsten Fall (Variante) bleibt. Sonst „bitte prüfen“ mit Frage, ohne Grund im Schreiben.
  const offenPosten = (p, frage) => Object.assign({}, p, { wirkung: 'pruefen', grund: null, tKey: null, frageRs: frage, fragen: [OFFEN_FRAGE[frage]] });
  function neuGezaehlt(r, posten) {
    const haupt = posten.find((p) => ['zahlbetrag', 'kiz', 'wohngeld'].includes(p.key));
    const summe = haupt && haupt.wirkung === 'zuWenig' ? haupt.diff : r.rechnung ? 0 : posten.filter((p) => p.wirkung === 'zuWenig' && p.key !== 'zahlbetrag').reduce((s, p) => s + p.diff, 0);
    return Object.assign({}, r, { posten, gruende: posten.filter((p) => (p.wirkung === 'zuWenig' || p.wirkung === 'pruefen') && (p.grund || p.tKey)), zuWenigImMonat: Math.min(r.zuWenigImMonat || 0, summe) });
  }
  const strittig = (a) => a.wirkung === 'zuWenig' || (a.wirkung === 'pruefen' && !!(a.grund || a.tKey));
  const mitVariante = (r, weit, frage) => neuGezaehlt(r, r.posten.map((a) => {
    if (a.eigen || !strittig(a)) return a;
    const b = weit.posten.find((p) => p.key === a.key);
    if (b && JSON.stringify(a) === JSON.stringify(b)) return a;
    return b && b.wirkung === 'zuWenig' ? Object.assign({}, b, { frageRs: frage, fragen: [OFFEN_FRAGE[frage]] }) : offenPosten(a, frage);
  }));
  // Wohneigentum (im Check: Kreditrate mit Tilgung) und andere Personen in der Wohnung: Die eigene Angabe ist nicht das, was das Amt ansetzen muss.
  // Test [r9-wohnlage]
  function mitWohnlage(pruefe, e, teil) {
    const r = pruefe(e), b = e.bescheid || {}, pb = teil === 'wg' && da(b.personen) ? Math.round(+b.personen) : 0, mehrPers = pb > r.rechnung?.personen;
    if (!e.eigentum && !e.andere && !mehrPers) return r;
    // Wohngeld bei Eigentum: Lastenzuschuss, Tilgung zählt mit (§ 10 WoGG) – eigener Text (Fable-Prüfung Paket 5, A7, Test [p5-texte])
    const frage = e.eigentum && !mehrPers ? (teil === 'wg' ? 'eigentumwg' : 'eigentum') : 'kopf';
    if (teil === 'wg') {
      // Andere Personen: auch Einkommen und (ohne Personenzahl im Bescheid) die Formel sind offen
      const offen = ['miete', 'kalt', 'wohngeld'].concat(e.andere || mehrPers ? ['einkommen', 'personen'] : [], e.andere && !pb ? ['formel'] : []);
      return neuGezaehlt(r, r.posten.map((p) => (offen.includes(p.key) && (strittig(p) || (p.key === 'personen' && p.wirkung !== 'passt')) && p.frageRs !== 'wgpers' ? offenPosten(p, frage) : p)));
    }
    const kz = teil === 'kz', anerkannt = kz ? b.wohnkosten : b.kdu;
    const weit = pruefe(Object.assign({}, e, kz ? { wohnkosten: +anerkannt || 0 } : { miete: { tatsaechlich: +anerkannt || 0, heizung: 0 } }));
    const x = kz && !da(anerkannt) ? { posten: weit.posten.map((p) => (p.key === 'bedarf' || p.key === 'kiz' ? Object.assign({}, p, { wirkung: 'passt' }) : p)) } : weit;
    const m = mitVariante(r, x, frage);
    return neuGezaehlt(m, m.posten.map((p) => (p.eigen && strittig(p) ? offenPosten(p, frage) : p)));
  }
  // Kind deckt seinen Bedarf selbst (§ 7 Abs. 3 Nr. 4 SGB II, https://www.gesetze-im-internet.de/sgb_2/__7.html): Es gehört dann nicht zur
  // Bedarfsgemeinschaft; sein überschüssiges Kindergeld zählt beim Elternteil. Welche Kinder das Amt nicht mitrechnet, zeigt der Regelbedarf des
  // Bescheids: Enthält er alle Kinder, bleibt die normale Prüfung. Passt er ohne gedeckte Kinder, wird gegen diese Rechnung verglichen, damit echte
  // Fehler (z. B. fehlender Freibetrag der Eltern) sichtbar bleiben. Ohne Regelbedarf im Bescheid: „bitte prüfen“. Test [r9-kind]
  function mitKind(pruefe, e) {
    const r = pruefe(e), b = e.bescheid || {}, n = e.personen.length, erw = e.personen.filter((p) => p.rolle === 'erw').length, kg = Math.max(Rules.kindergeldFuer(2026.5), Rules.kindergeldFuer(2027.5));
    const m = e.miete || {}, wohn = [(+m.tatsaechlich || 0) + (+m.heizung || 0), +b.kdu || 0].filter((x) => x > 0), kopf = wohn.length ? Math.min(...wohn) / n : 0;
    const rb = (p) => BescheidSGB2.regelbedarfPerson(p, erw, Rules.RULES).betrag, summe = (l) => l.filter((p) => p.rolle === 'erw' || +p.alter < 25).reduce((a, p) => a + rb(p), 0);
    const eigen = (p) => (+p.sonstiges || 0) + (+p.uvgOffen || 0) + Math.max(0, (+p.netto || 0) - Rules.sgb2Freibetrag(+p.brutto || +p.netto || 0, false)), ueber = (p) => eigen(p) + kg - rb(p) - kopf;
    const gedeckt = e.personen.filter((p) => p.rolle !== 'erw' && +p.alter < 25 && eigen(p) > 0 && ueber(p) >= -1).slice(0, 6); if (!gedeckt.length) return r;
    let auswahl = [gedeckt]; // mehrere gleich gute (zwei Kinder mit gleichem Regelbedarf): sicher ist nur, was bei jeder bleibt
    if (da(b.regel)) {
      const wahl = Array.from({ length: 1 << gedeckt.length }, (_, x) => gedeckt.filter((_p, i) => x & (1 << i))).map((l) => ({ l, diff: summe(e.personen.filter((p) => !l.includes(p))) - +b.regel }));
      const passt = wahl.find((x) => Math.abs(x.diff) <= 1) || wahl.filter((x) => x.diff > 0).sort((x, y) => x.diff - y.diff)[0];
      if (!passt || !passt.l.length) return r;
      auswahl = wahl.filter((x) => Math.abs(x.diff - passt.diff) <= 1).map((x) => x.l); if (auswahl.some((l) => !l.length)) return r;
    }
    const gegen = (weg) => {
      const rest = (n - weg.length) / n, teil = (x) => (da(x) ? +x * rest : x), ueb = weg.reduce((a, p) => a + Math.min(kg, Math.max(0, ueber(p))), 0) + 1;
      const o = pruefe(Object.assign({}, e, { personen: e.personen.filter((p) => !weg.includes(p)), ausserhalb: weg, miete: { tatsaechlich: teil(m.tatsaechlich), heizung: teil(m.heizung) } }));
      return { o, posten: r.posten.map((a) => {
        const x = o.posten.find((p) => p.key === a.key), frage = { frageRs: 'kind', fragen: [OFFEN_FRAGE.kind] };
        if (!x || a.eigen) return a.wirkung === 'passt' ? a : offenPosten(a, 'kind');
        if (!da(b.regel)) return a.wirkung === 'passt' || a.key === 'mehrAE' || a.key === 'mehrSchw' ? a : a.wirkung === 'zuWenig' && x.wirkung === 'zuWenig' && x.diff > ueb ? Object.assign({}, a.diff <= x.diff ? a : x, { grund: null }, frage) : offenPosten(a, 'kind');
        if (a.key === 'regel') return x.wirkung === 'zuWenig' ? Object.assign({}, x, frage) : offenPosten(a, 'kind');
        if (!['einkommen', 'kindergeld', 'zahlbetrag'].includes(a.key) || x.wirkung !== 'zuWenig') return x;
        // Überschüssiges Kindergeld (höchstens ueb) darf dazukommen; nur was darüber liegt, ist sicher
        if (x.diff <= ueb) return Object.assign({}, x, { wirkung: 'passt', grund: null });
        return a.key === 'zahlbetrag' ? Object.assign({}, x, { erwartet: Math.round((x.erwartet - ueb + 1) * 100) / 100, diff: Math.round((x.diff - ueb + 1) * 100) / 100, erwartetAlt: null, grund: null }) : x;
      }) };
    };
    const alle = auswahl.map(gegen), rang = { passt: 0, zuViel: 1, pruefen: 2, zuWenig: 3 };
    const posten = r.posten.map((_, i) => alle.map((x) => x.posten[i]).sort((x, y) => (rang[x.wirkung] ?? 0) - (rang[y.wirkung] ?? 0) || (x.diff || 0) - (y.diff || 0))[0]);
    return neuGezaehlt(Object.assign({}, r, { zahlbetrag: null, erwartet: alle[0].o.erwartet, zuWenigImMonat: da(b.regel) ? Infinity : r.zuWenigImMonat }), posten);
  }
  // Kinder mit möglichem Unterhaltsvorschuss (k.uvgOffen): Haushalt mit diesem Betrag. Immer aus e selbst, damit ein Alter aus der Altersgruppe mitgeht
  const uvgDazu = (liste, feld, name) => (liste.some((k) => k.uvgOffen > 0) ? { [name]: liste.map((k) => (k.uvgOffen > 0 ? Object.assign({}, k, { [feld]: (+k[feld] || 0) + k.uvgOffen }) : k)) } : null);
  function mitOffen(pruefe, e, u) {
    // Genau der halbe Mehrbedarf für Alleinerziehende im Bescheid: spricht für ein Wechselmodell. Der Check fragt danach nur, wenn Unterhalt fehlt;
    // ohne Angabe ist es darum offen (Nachprüfung Abschlussrunde 9, Nr. 4)
    const r = pruefe(e), ae = r.posten.find((p) => p.key === 'mehrAE' || (p.key === 'bedarf' && r.rechnung && r.rechnung.mehrAE > 0));
    const halb = !!ae && ae.wirkung === 'zuWenig' && Math.abs(ae.diff - (ae.key === 'mehrAE' ? ae.erwartet : r.rechnung.mehrAE) / 2) <= 1, w = !!e.wechsel || halb;
    if (!u && !w) return r;
    const mitU = u ? pruefe(Object.assign({}, e, u)) : r, weit = w ? pruefe(Object.assign({}, e, u, { wechselHalb: e.wechsel ? true : 'ae' })) : mitU;
    const finde = (x, key) => x.posten.find((p) => p.key === key);
    const posten = r.posten.map((a) => {
      const b = finde(weit, a.key), c = finde(mitU, a.key);
      if (!b || a.eigen || (a.wirkung !== 'zuWenig' && !(a.wirkung === 'pruefen' && a.grund)) || JSON.stringify(a) === JSON.stringify(b)) return a;
      const frage = u && c && (c.wirkung !== a.wirkung || (c.wirkung === b.wirkung && JSON.stringify(c) !== JSON.stringify(a))) ? 'uvg' : 'wechsel';
      if (b.wirkung === 'zuWenig') return Object.assign({}, b, { frageRs: frage, fragen: [OFFEN_FRAGE[frage]], mindestens: ['einkommen', 'kindergeld'].indexOf(b.key) >= 0 ? 'max' : true }); // auch im ungünstigsten Fall zu wenig: nur dieser Teil ist sicher
      return Object.assign({}, a, { wirkung: 'pruefen', grund: null, tKey: null, frageRs: frage, fragen: [OFFEN_FRAGE[frage]] });
    });
    return Object.assign({}, r, { posten, gruende: posten.filter((p) => (p.wirkung === 'zuWenig' || p.wirkung === 'pruefen') && (p.grund || p.tKey)), zuWenigImMonat: Math.min(r.zuWenigImMonat || 0, weit.zuWenigImMonat || 0) });
  }
  // Kapitalerträge aus dem Check: Wie das Amt sie anrechnet, ist offen. Sicher ist nur, was auch mit dem vollen Betrag als Einkommen bleibt (k: Rechnung
  // mit diesem Betrag) (fünfte Runde, Fund 5, Test [r9-kap])
  const mitKap = (f, dazu) => (e) => (e.kap > 0 ? mitVariante(f(e), f(Object.assign({}, e, dazu(e, e.kap / 12))), 'kap') : f(e));
  const ersterMehr = (name, plus) => (e, x) => ({ [name]: e[name].map((p, i) => (i ? p : Object.assign({}, p, { sonstiges: (+p.sonstiges || 0) + x + plus }))) }); // plus: Pauschale 30 € kann schon verbraucht sein
  const pruefeSGB2 = (e) => netz(mitMiete(pruefeSGB2roh, e, 'bs'), 'bs'), pruefeGSA = (e) => netz(mitMiete(pruefeGSAroh, e, 'ga'), 'ga');
  const pruefeSGB2roh = mitKap((e0) => mitWohnlage((e1) => mitKind((e) => mitOffen((y) => mitEgFrei((x) => BescheidSGB2.pruefe(x, Rules), y, (x) => x.personen), e, uvgDazu(e.personen, 'sonstiges', 'personen')), e1), e0, 'bs'), ersterMehr('personen', 30));
  const pruefeWG = mitKap((e0) => mitWohnlage((e) => mitOffen((x) => BescheidWG.pruefe(x, Rules), e, e.uvgOffen > 0 ? { mitglieder: e.mitglieder.concat([{ art: 'ohne', abzug: 0, brutto: 0, unterhalt: e.uvgOffen, einkDa: true }]) } : null), e0, 'wg'), (e, x) => ({ mitglieder: e.mitglieder.concat([{ art: 'ohne', abzug: 0, brutto: 0, unterhalt: x, einkDa: true }]) }));
  // Eine Person, aber Regelbedarf der Stufe 2 im Bescheid: besondere Wohnform (Anlage zu § 28 SGB XII, Stufe 2 Nr. 2) oder Partner mit eigenem Bescheid. Test [r9-heim]
  const pruefeGSAroh = mitKap((e0) => mitWohnlage((e) => {
    const p = (z) => mitEgFrei((x) => BescheidGSA.pruefe(x, Rules), z, (x) => x.personen), r = p(e);
    if (e.personen.length !== 1 || (da(e.bescheid.regel) && Math.abs(+e.bescheid.regel - Rules.RULES.regelbedarf.partner) > 1)) return r;
    const weit = p(Object.assign({}, e, { heim: true })), z = weit.posten.find((x) => x.key === 'zahlbetrag');
    return da(e.bescheid.regel) || (z && z.wirkung === 'passt') ? mitVariante(r, weit, 'heim') : r; // ohne Regelbedarf nur, wenn der Zahlbetrag genau zur Stufe 2 passt
  }, e0, 'ga'), ersterMehr('personen', 0));
  const pruefeKiZ = mitKap((e0) => mitWohnlage((e) => mitOffen((y) => mitEgFrei((x) => BescheidKiZ.pruefe(x, Rules), y, (x) => x.eltern), e, uvgDazu(e.kinder, 'unterhalt', 'kinder')), e0, 'kz'), ersterMehr('eltern', 30));
  const heute = () => { const d = new Date(), z = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; }; // Ortszeit, nicht UTC (Prüfrunde 9: nach Mitternacht galt sonst noch der Vortag)
  const de = (s) => { const [y, m, d] = s.split('-'); return `${d}.${m}.${y}`; };

  // ---------------- Erkannte Werte prüfen ----------------
  // Werte aus Scan, PDF oder eingefügtem Text sind nur ein Vorschlag: Die Texterkennung kann Ziffern verlesen (z. B. 1.579 statt 1.570)
  // oder eine falsche Zeile treffen (Höchstbetrag statt Miete). Darum bleiben sie markiert („erkannt – bitte prüfen“), bis der Nutzer
  // „Werte stimmen“ tippt oder das Feld ändert. Bis dahin zeigt das Ergebnis keinen Vergleich und es entsteht kein Widerspruch.
  // Teil → [Abschnitt, Formular (Hinweis steht davor), neu zeichnen]
  const ERK = { bs: ['p-bescheid', 'bs-form', () => zeigeBescheid()], ga: ['p-gsa', 'ga-form', () => zeigeGSA()], wg: ['p-wg', 'wg-form', () => zeigeWG()],
    kz: ['p-kiz', 'kz-form', () => zeigeKiZ()], nk: ['p-nk', 'nk-form', () => zeigeNK()], pf: ['p-pflege', 'pf-form', () => zeigePflege()] };
  const erkOffen = {};
  const erkFelder = (p) => ($(ERK[p][0]) ? [...$(ERK[p][0]).querySelectorAll('.pp-erkannt')] : []);
  const erkWarte = () => tA('bp.erk.warte', 'Bitte zuerst die erkannten Werte prüfen.');
  function erkBeschr(el, id, an) { // aria-describedby um eine Kennung ergänzen bzw. sie entfernen, andere bleiben
    const alt = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((x) => x && x !== id);
    if (an) alt.push(id);
    if (alt.length) el.setAttribute('aria-describedby', alt.join(' ')); else el.removeAttribute('aria-describedby');
  }
  function erkFeldWeg(el, p) {
    el.classList.remove('pp-erkannt', 'pp-unsicher');
    erkBeschr(el, p + '-erk-t', false); erkBeschr(el, el.id + '-unsicher', false);
    const u = el.id && $(el.id + '-unsicher'); if (u) u.remove();
    herkunftWeg(el);
  }
  // Alle Markierungen aus dem Brief in einem Bereich weg: Felder (erkannt, schwer zu lesen, bitte prüfen) samt Hinweisen und Herkunftszeilen
  function markenWeg(wurzel) {
    for (const el of wurzel.querySelectorAll('.pp-erkannt, .pp-unsicher, .pp-pruefen')) {
      const p = Object.keys(ERK).find((k) => $(ERK[k][0]) && $(ERK[k][0]).contains(el)) || '';
      erkFeldWeg(el, p);
    }
    for (const el of wurzel.querySelectorAll('.pp-unsicher-t, .pp-hk, .pp-hk-knopf, .pp-hk-box')) el.remove();
  }
  // Herkunft der Werte aus dem Brief (Auftrag Fotoerkennung 07.12.2026). Unter jedem eingelesenen Feld steht die Zeile aus dem Brief, aus der SoLo
  // den Wert gelesen hat (erweiterungen/brief-lesen.js, r.herkunft). Unsichere oder nicht gelesene Felder: gelber Knopf „Bitte prüfen“ mit Zeichen
  // und Text (nicht nur Farbe), mindestens 48 px hoch. Antippen zeigt die Zeile aus dem Brief; „Wert ändern“ setzt den Cursor ins Feld.
  // Knopf- und Hinweistexte in der App-Sprache (pp.hk.* in src/lang/zusatz, Prüfer-Fund 13.12.2026). Die Zeile aus dem Brief bleibt deutsch (lang="de"), wie im Brief. Eigene Eingabe oder „Werte stimmen“ nimmt alles wieder weg.
  function herkunftWeg(el) {
    if (!el || !el.id) return;
    for (const x of ['-hk', '-hkz']) { const e = $(el.id + x); if (e) e.remove(); }
    erkBeschr(el, el.id + '-hk', false); el.classList.remove('pp-pruefen');
  }
  function herkunftZeigen(el, zeile, pruefen) {
    herkunftWeg(el);
    const nach = (e, neu) => e.insertAdjacentElement('afterend', neu);
    const anker = $(el.id + '-unsicher') || el;
    const briefZeile = () => h('q', { class: 'pp-hk-q', lang: 'de', text: zeile });
    if (!pruefen) {
      if (!zeile) return;
      const p = h('p', { class: 'small pp-hk', id: el.id + '-hk' }, h('span', { text: tA('pp.hk.gelesen', 'Im Brief gelesen:') }), ' ', briefZeile());
      nach(anker, p); erkBeschr(el, p.id, true); return;
    }
    el.classList.add('pp-pruefen');
    const zid = el.id + '-hkz';
    const knopf = h('button', { type: 'button', class: 'pp-hk-knopf', id: el.id + '-hk', 'aria-expanded': 'false', 'aria-controls': zid },
      h('span', { class: 'pp-hk-zeichen', 'aria-hidden': 'true', text: '!' }), h('span', { text: tA('pp.hk.pruefen', 'Bitte prüfen') }));
    const box = h('div', { class: 'pp-hk-box', id: zid, hidden: true },
      zeile ? [h('p', { class: 'small', text: tA('pp.hk.unsicher', 'Nicht sicher gelesen. Diese Zeile steht im Brief:') }), h('p', { class: 'pp-hk-zeile' }, briefZeile())]
        : h('p', { class: 'small', text: tA('pp.hk.unsicherOhne', 'Nicht sicher gelesen. Bitte im Brief nachsehen und den Wert selbst eintragen.') }),
      h('button', { type: 'button', class: 'btn', text: tA('pp.hk.aendern', 'Wert ändern'), onclick: () => { el.focus(); if (typeof el.select === 'function') el.select(); } }));
    knopf.addEventListener('click', () => { const auf = box.hidden; box.hidden = !auf; knopf.setAttribute('aria-expanded', String(auf)); });
    nach(anker, knopf); nach(knopf, box);
    erkBeschr(el, knopf.id, true);
    // nicht gelesenes Feld: eigene Eingabe nimmt den Hinweis weg (gelesene Felder: erkFeldWeg)
    if (!el.classList.contains('pp-erkannt') && !el.dataset.hkHoert) {
      el.dataset.hkHoert = '1';
      const weg = () => { if (el.value !== '') herkunftWeg(el); };
      el.addEventListener('input', weg); el.addEventListener('change', weg);
    }
  }
  // Erst prüfen, dann bestätigen (GOV.UK „Check answers“): Hinweis über den Werten, Knopf „Werte stimmen“ darunter (nach dem letzten Formular).
  // Fehlende Angaben stehen schon im Hinweis oben, mit Sprung zum Formular (GOV.UK Error summary), nicht erst unten im Ergebnis.
  const ERK_ENDE = { pf: 'pf-form2' };
  function erkHinweis(p) {
    let d = $(p + '-erk');
    if (!d) {
      d = h('div', { class: 'pp-erk-hinweis', id: p + '-erk' },
        h('p', { id: p + '-erk-t', 'data-t': 'bp.erk.t', text: tA('bp.erk.t', 'Diese Werte hat SoLo aus dem Brief gelesen. Bitte vergleiche sie mit dem Brief.') }),
        h('div', { class: 'pp-erk-fehlt', id: p + '-erk-fehlt', hidden: true }));
      $(ERK[p][1]).insertAdjacentElement('beforebegin', d);
      const unten = h('div', { class: 'btns pp-erk-unten', id: p + '-erk-unten' },
        h('button', { type: 'button', class: 'btn primary', id: p + '-erk-ok', 'data-t': 'bp.erk.ok', text: tA('bp.erk.ok', 'Werte stimmen'), onclick: () => erkFertig(p) }));
      $(ERK_ENDE[p] || ERK[p][1]).insertAdjacentElement('afterend', unten);
    }
    return d;
  }
  // Solange erkannte Werte offen sind: was danach noch fehlt, oben im Hinweis (mit Sprung zum Formular)
  function erkFehlt(p, liste) {
    const box = $(p + '-erk-fehlt'); if (!box) return;
    box.replaceChildren();
    box.hidden = !(erkOffen[p] && liste && liste.length);
    if (box.hidden) return;
    const zu = () => { const f = $(ERK[p][1]), el = f.querySelector('input, select'); f.scrollIntoView({ block: 'start' }); if (el) el.focus({ preventScroll: true }); };
    box.append(h('p', { class: 'pp-fehlt-liste' }, h('strong', { 'data-t': 'bp.erk.fehlt', text: tA('bp.erk.fehlt', 'Außerdem fehlt noch:') }), ' ' + liste.join(', ') + '.'),
      h('button', { type: 'button', class: 'linkbtn', 'data-t': 'bp.erk.zu', text: tA('bp.erk.zu', 'Zu den Angaben'), onclick: zu }));
  }
  // Alle Markierungen eines Teils weg (bestätigt, neu eingelesen oder geleert). neu = false: nicht neu zeichnen
  function erkFertig(p, neu) {
    const war = erkOffen[p];
    erkOffen[p] = false;
    for (const el of erkFelder(p)) erkFeldWeg(el, p);
    if ($(ERK[p][0])) for (const el of $(ERK[p][0]).querySelectorAll('.pp-pruefen')) herkunftWeg(el);
    const d = $(p + '-erk'); if (d) d.hidden = true;
    const u = $(p + '-erk-unten'); if (u) u.hidden = true;
    if (war && neu !== false) ERK[p][2]();
    if (war && neu !== false && fristNeu[p]) { const f = DATUM_FELD[{ bs: 'jc', ga: 'sa', wg: 'wg', kz: 'fk' }[p]]; if (f && $(f)) $(f).dataset.ok = '1'; fristNeu[p](); } // „Werte stimmen“ bestätigt auch das Datum
  }
  // Nach dem Einlesen: markierte Felder des Teils sperren das Ergebnis, bis sie bestätigt oder geändert sind.
  // unsicher: Feld-IDs mit geringer Sicherheit (nur Foto) – zusätzlich farbig und mit kurzem Text „Schwer zu lesen“
  // hk (optional): { zeilen: { Feld-ID: Zeile aus dem Brief }, offen: [Feld-IDs, die nicht sicher gelesen und leer sind] }
  function erkMarke(p, unsicher, hk) {
    const felder = erkFelder(p);
    hk = hk || {};
    const zeilen = hk.zeilen || {};
    // nicht sicher gelesene, leere Felder: „Bitte prüfen“ auch ohne Wert (sperrt das Ergebnis nicht)
    for (const id of hk.offen || []) { const el = $(id); if (el && el.value === '' && el.closest('#' + ERK[p][0])) herkunftZeigen(el, zeilen[id] || null, true); }
    if (!felder.length) { erkFertig(p, false); return; }
    erkOffen[p] = true;
    erkHinweis(p).hidden = false; $(p + '-erk-unten').hidden = false;
    for (const el of felder) {
      erkBeschr(el, p + '-erk-t', true);
      const unsich = !!(el.id && unsicher && unsicher.has(el.id));
      if (unsich) {
        el.classList.add('pp-unsicher');
        const u = h('p', { class: 'small pp-unsicher-t', id: el.id + '-unsicher', 'data-t': 'bp.erk.feld', text: tA('bp.erk.feld', 'Schwer zu lesen. Bitte genau prüfen.') });
        el.insertAdjacentElement('afterend', u); erkBeschr(el, u.id, true);
      }
      if (el.id && el.tagName !== 'LABEL') herkunftZeigen(el, zeilen[el.id] || null, unsich);
      if (el.dataset.erkHoert) continue;
      el.dataset.erkHoert = '1';
      // Eigene Änderung = geprüft. Läuft vor der Neuberechnung des Formulars (Ziel-Element vor dem Formular).
      const weg = () => { if (!el.classList.contains('pp-erkannt')) return; erkFeldWeg(el, p); if (erkOffen[p] && !erkFelder(p).length) erkFertig(p); };
      el.addEventListener('input', weg); el.addEventListener('change', weg);
    }
  }
  // Im Ergebnis: solange Werte offen sind, nur der Hinweis. true = gesperrt
  function erkSperre(p, box) {
    if (!erkOffen[p]) return false;
    box.append(h('h2', { text: 'Ergebnis' }), h('p', { class: 'pp-erk-warte', 'data-t': 'bp.erk.warte', text: erkWarte() }));
    return true;
  }
  // Plausibilität bei Texterkennung aus einem Foto: welche erkannten Werte unsicher sind.
  // Spannen sind keine Rechtsgrenzen, nur grobe Grenzen für Monatsbeträge, außerhalb derer ein Lesefehler wahrscheinlich ist.
  const SPANNE = { 'bs-b-regel': [100, 8000], 'bs-b-ae': [0, 2000], 'bs-b-schw': [0, 1500], 'bs-b-ww': [0, 500], 'bs-b-kdu': [0, 6000], 'bs-b-eink': [0, 15000], 'bs-b-kg': [0, 4000], 'bs-b-zahl': [0, 15000],
    'bs-miete': [30, 6000], 'bs-heiz': [0, 1500], 'bs-b-miete': [0, 6000], 'bs-b-heiz': [0, 1500], 'ga-b-miete': [0, 4000], 'ga-b-heiz': [0, 1000], 'wg-b-kalt': [30, 6000], 'kz-b-wohn': [30, 6000], 'ga-b-regel': [100, 3000], 'ga-b-g': [0, 500], 'ga-b-ww': [0, 200], 'ga-b-kdu': [0, 4000], 'ga-b-eink': [0, 8000], 'ga-b-zahl': [0, 8000], 'ga-miete': [30, 4000], 'ga-heiz': [0, 1000],
    'wg-b-miete': [30, 4000], 'wg-b-eink': [0, 15000], 'wg-b-wg': [1, 3000], 'wg-kalt': [30, 6000], 'wg-n': [1, 20], 'wg-b-n': [1, 20], 'kz-b-bedarf': [100, 8000], 'kz-b-eink': [0, 15000], 'kz-b-kiz': [1, 4000], 'kz-wohn': [30, 6000],
    'nk-voraus': [0, 30000], 'nk-heiz': [0, 15000], 'nk-wfl': [5, 500], 'nk-gfl': [5, 200000] };
  const DATUM_FELD = { jc: 'bs-datum', sa: 'ga-datum', wg: 'wg-datum', fk: 'kz-datum', pk: 'pf-datum' };
  const isoGut = (s) => { if (!/^\d{4}-\d\d-\d\d$/.test(String(s || ''))) return false; const d = new Date(s + 'T00:00:00Z'); return !isNaN(d) && d.toISOString().slice(0, 10) === s; };
  function unsichereFelder(art, r, quelle, jetzt) {
    const aus = new Set(), f = Object.assign({}, (r && r.felder) || {});
    const datumId = DATUM_FELD[art]; if (datumId && r && r.datum) f[datumId] = r.datum;
    const n = (id) => (typeof f[id] === 'number' && isFinite(f[id]) ? f[id] : null);
    // 1. Konfidenz der Texterkennung (falls verfügbar): Wörter mit Ziffern, die die Erkennung selbst als unsicher meldet
    const schwach = new Set(((quelle && quelle.unsicher) || []).map((w) => String(w).replace(/\D/g, '')).filter((d) => d.length >= 3));
    const ziffern = (v) => (typeof v === 'number' ? [String(Math.round(v * 100)), Number.isInteger(v) ? String(v) : ''] : isoGut(v) ? [v.slice(8, 10) + v.slice(5, 7) + v.slice(0, 4)] : [String(v).replace(/\D/g, '')]);
    if (schwach.size) for (const [id, v] of Object.entries(f)) if (ziffern(v).some((d) => d && schwach.has(d))) aus.add(id);
    // 1b. Vom Brieflesen selbst als unsicher gemeldet (erweiterungen/brief-lesen.js: Lesefehler ausgeglichen, zwei Durchläufe uneins)
    for (const id of (r && r.unsicher) || []) if (f[id] != null) aus.add(id);
    // 2. Wert außerhalb üblicher Spannen
    for (const [id, [lo, hi]] of Object.entries(SPANNE)) { const v = n(id); if (v != null && (v < lo || v > hi)) aus.add(id); }
    // 3. Summe passt nicht: Zahlbetrag = Bedarfe + Unterkunft − Einkommen (wie BescheidSGB2/BescheidGSA rechnen), Spielraum 1 €
    const summe = (plus, minus, zahl) => {
      if (plus.concat([zahl]).some((id) => n(id) == null && !/-(ae|schw|ww|g)$/.test(id))) return;
      const s = plus.reduce((a, id) => a + (n(id) || 0), 0) - minus.reduce((a, id) => a + (n(id) || 0), 0);
      // Grundsicherungsgeld: Der Zahlbetrag enthält oft den Sofortzuschlag (§ 72 SGB II, 25 € je Kind) – Vielfache davon gelten als passend
      const sz = art === 'jc' ? Rules.RULES.sofortzuschlag : 0, d = n(zahl) - Math.max(0, s);
      const passtSZ = sz > 0 && d > 0 && d <= 10 * sz + 1 && Math.abs(d - Math.round(d / sz) * sz) <= 1;
      if (Math.abs(d) > 1 && !passtSZ) plus.concat(minus, [zahl]).filter((id) => n(id) != null).forEach((id) => aus.add(id));
    };
    if (art === 'jc') summe(['bs-b-regel', 'bs-b-ae', 'bs-b-schw', 'bs-b-ww', 'bs-b-kdu'], ['bs-b-eink', 'bs-b-kg'], 'bs-b-zahl');
    if (art === 'sa') summe(['ga-b-regel', 'ga-b-g', 'ga-b-ww', 'ga-b-kdu'], ['ga-b-eink'], 'ga-b-zahl');
    // 4. Datum: ungültig, in der Zukunft oder älter als 3 Jahre (ein Bescheid so alt ist für die Prüfung unüblich)
    const jz = jetzt || new Date(), heuteIso = `${jz.getFullYear()}-${String(jz.getMonth() + 1).padStart(2, '0')}-${String(jz.getDate()).padStart(2, '0')}`, vor3 = String(+heuteIso.slice(0, 4) - 3) + heuteIso.slice(4);
    if (datumId && f[datumId] != null && (!isoGut(f[datumId]) || f[datumId] > heuteIso || f[datumId] < vor3)) aus.add(datumId);
    // Nebenkosten: Zeitraum höchstens 12 Monate (§ 556 Abs. 3 Satz 1 BGB, gesetze-im-internet.de, abgerufen 21.11.2026), Ende nach Beginn
    if (f['nk-von'] != null || f['nk-bis'] != null) {
      const von = f['nk-von'], bis = f['nk-bis'];
      const tage = isoGut(von) && isoGut(bis) ? (new Date(bis) - new Date(von)) / 864e5 : NaN;
      if (!(tage > 0 && tage <= 366)) ['nk-von', 'nk-bis'].forEach((id) => { if (f[id] != null) aus.add(id); });
    }
    return aus;
  }
  async function kopiere(textarea, msg) {
    try { const cb = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Clipboard; if (cb) await cb.write({ string: textarea.value }); else await navigator.clipboard.writeText(textarea.value); msg.textContent = 'Kopiert. Du kannst den Text jetzt in ein Schreibprogramm oder eine E-Mail einfügen.'; } catch (e) { textarea.hidden = false; textarea.removeAttribute('readonly'); textarea.select(); msg.textContent = 'Text ist markiert. Bitte mit Strg+C bzw. „Kopieren“ übernehmen.'; textarea.setAttribute('readonly', ''); }
  }

  // ---------------- Reiter ----------------
  const tabs = [...document.querySelectorAll('nav[aria-label="Bausteine"] [role="tab"]')];
  function zeige(tab) {
    for (const t of tabs) { const an = t === tab; t.setAttribute('aria-selected', an); t.tabIndex = an ? 0 : -1; $(t.getAttribute('aria-controls')).hidden = !an; }
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => zeige(t));
    t.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; zeige(n); n.focus(); } });
  });

  // ---------------- Pflegegutachten ----------------
  const P = Pflege;
  function baueModule() {
    const box = $('pf-module');
    // Jeder Bereich zugeklappt (UX-Audit D #3: sonst 64 Auswahllisten untereinander); Überschrift zeigt, wie viel eingetragen ist
    for (const m of [1, 2, 3, 4, 5, 6]) {
      const fs = h('fieldset', {}, h('legend', { class: 'vh', text: `Bereich ${m}: ${P.MODUL[m].kurz}` }), h('p', { class: 'small muted', text: `Im Gutachten: „${P.MODUL[m].name}“. ${P.MODUL[m].leicht}. Gewichtung ${P.MODUL[m].gewicht}.` }));
      if (m === 5) {
        fs.append(h('p', { class: 'small', text: 'Trage ein, wie oft jemand helfen muss, weil die Person es nicht selbst kann. Was sie selbst schafft, zählt nicht.' }));
        fs.append(h('div', { class: 'freq kopf' }, h('span', { text: 'Hilfe' }), h('span', { text: 'pro Tag' }), h('span', { text: 'pro Woche' }), h('span', { text: 'pro Monat' })));
        for (const [id, name, leicht] of P.M5A.concat(P.M5B)) {
          fs.append(h('div', { class: 'freq' }, h('span', {}, `${id} ${leicht}`, h('span', { class: 'amt', text: name })),
            ...['tag', 'woche', 'monat'].map((x) => h('input', { type: 'number', min: '0', step: '1', inputmode: 'numeric', id: `pf-${id}-${x}`, 'aria-label': `${id} ${leicht}: Anzahl ${x === 'tag' ? 'pro Tag' : x === 'woche' ? 'pro Woche' : 'pro Monat'}` }))));
        }
        for (const [id, name, leicht] of P.M5C) {
          const ist512 = id === '5.12';
          fs.append(h('div', { class: 'freq', id: id === '5.K' ? 'pf-zeile-5K' : null, hidden: id === '5.K' }, h('span', {}, `${id} ${leicht}`, h('span', { class: 'amt', text: name })),
            ist512 ? h('label', { class: 'check' }, h('input', { type: 'checkbox', id: 'pf-5.12-taeglich' }), 'täglich') : h('span', {}),
            ...['woche', 'monat'].map((x) => h('input', { type: 'number', min: '0', step: '1', inputmode: 'numeric', id: `pf-${id}-${x}`, 'aria-label': `${id} ${leicht}: Anzahl pro ${x === 'woche' ? 'Woche' : 'Monat'}` }))));
        }
        const sel = h('select', { id: 'pf-5.16' }, P.SKALA.sel.stufen.map((s, i) => h('option', { value: i, text: `${s} (${P.SKALA.sel.kurz[i]})` })));
        sel.addEventListener('change', () => { pf16Offen = false; sel.classList.remove('pp-fehlt'); }); // selbst eingetragen: gilt als geprüft
        fs.append(h('div', { class: 'row' }, h('label', { for: 'pf-5.16' }, '5.16 Diät und ärztliche Anweisungen einhalten', h('span', { class: 'amt', text: 'Einhaltung einer Diät und anderer krankheits- oder therapiebedingter Verhaltensvorschriften' })), sel));
      } else {
        for (const k of P.KRITERIEN.filter((x) => x.m === m)) {
          const sk = P.SKALA[k.s];
          const sel = h('select', { id: 'pf-' + k.id }, h('option', { value: '', text: '– nicht eingetragen –' }), sk.stufen.map((s, i) => h('option', { value: i, text: `${s} (${sk.kurz[i]})` })));
          fs.append(h('div', { class: 'row' }, h('label', { for: 'pf-' + k.id }, `${k.id} ${k.leicht}`, h('span', { class: 'amt', text: k.name + (k.faktor ? ` (zählt ${k.faktor}-fach)` : '') })), sel));
        }
      }
      box.append(h('details', { class: 'pf-bereich', id: 'pf-bereich-' + m, 'data-m': m }, h('summary', {}, h('span', { text: `Bereich ${m}: ${P.MODUL[m].kurz}` }), h('span', { class: 'pf-zahl muted small' })), fs));
    }
  }
  function pfZaehlen() {
    for (const d of document.querySelectorAll('#pf-module details.pf-bereich')) {
      const m = +d.dataset.m; let n = 0, x = 0;
      if (m === 5) for (const z of d.querySelectorAll('.freq:not(.kopf)')) { if (z.hidden) continue; n++; if ([...z.querySelectorAll('input')].some((i) => (i.type === 'checkbox' ? i.checked : i.value !== ''))) x++; }
      else for (const sel of d.querySelectorAll('select')) { n++; if (sel.value !== '') x++; }
      const pruefen = !!d.querySelector('.pp-erkannt'); // aus dem Brief gelesen, noch nicht bestätigt (UX-Audit B)
      // SoLo Pflege & Rente: „0 von … eingetragen“ weglassen, solange im Bereich nichts steht (kürzere Seite, Verkaufsreife-Prüfung Pflege 05.12.2026)
      d.querySelector('.pf-zahl').textContent = (x || pruefen || !pfVariante() ? ` · ${x} von ${n} eingetragen` : '') + (pruefen ? ' · bitte prüfen' : '');
      d.classList.toggle('pf-b-pruefen', pruefen);
    }
  }
  // Oben (nach „Wer wird gepflegt?“, vor den Werten aus dem Gutachten): die eigene Einschätzung aus SoLo, damit man weiß, womit verglichen wird
  function zeigeEigenOben() {
    let k = $('pf-eigen-oben');
    if (!k) { k = h('div', { class: 'card pf-eigen-oben', id: 'pf-eigen-oben', hidden: true }); $('pf-form').insertAdjacentElement('afterend', k); }
    k.replaceChildren(); k.hidden = !eigen;
    if (!eigen) return;
    const r = P.rechne(eigenJetzt(lesePflege())), alt = pfRechtFehlt() && pfArt() !== 'hoeher' ? P.rechne(Object.assign({}, eigen, { recht27: false })) : r;
    if (alt.pg !== r.pg) {
      const pgT = (x) => (x ? `Pflegegrad ${x}` : 'kein Pflegegrad');
      k.append(h('p', {}, h('strong', { text: 'Eigene Einschätzung in SoLo' })), h('p', { text: `Antrag ab 1. Januar 2027: möglich ist ${pgT(r.pg)}.` }), h('p', { text: `Antrag bis 31. Dezember 2026: möglich ist ${pgT(alt.pg)}.` }));
    } else k.append(h('p', {}, h('strong', { text: r.pg ? `Deine Einschätzung in SoLo: Pflegegrad ${r.pg}` : 'Deine Einschätzung in SoLo: kein Pflegegrad' }), h('span', { class: 'muted', text: ` · ${zahl(r.gesamt)} von 100 Punkten` })));
    k.append(h('p', { class: 'small', text: 'Trage darunter die Werte aus dem Gutachten ein, Bereich für Bereich. SoLo zeigt dann jede Bewertung, die im Gutachten niedriger ist.' }));
  }
  // Punktgrenzen ab 2027 (BR-Drs. 727/26): Es zählt der Tag des Antrags, bei Wiederholungsbegutachtungen der Tag der Begutachtung (§ 142b Abs. 1
  // SGB XI). Bescheid von vor 2027: sicher altes Recht. Sonst fragt SoLo (pfRechtOffen). true = neues Recht.
  const pf27 = () => !!Rules.pf27 && Rules.pf27();
  function pfRecht() {
    if (!pf27()) return false;
    const w = $('pf-recht').value, d = $('pf-datum').value;
    if (isoGut(d) && d < '2027-01-01') return false;
    return w ? w === 'neu' : true;
  }
  function pfRechtOffen(g) {
    // Immer fragen, nicht nur bei anderem Ergebnis des Gutachtens: auch die eigene Einschätzung und das Ziel im Schreiben hängen daran (Opus-Prüfung 19.12.2026)
    return pfRechtFehlt() && pfEingetragen(g);
  }
  const pfRechtFehlt = () => pf27() && !$('pf-recht').value && pfRecht();
  // Vergleich mit dem Gutachten nach demselben Recht; Höherstufung ist ein neuer Antrag: heutiges Recht
  // g (Gutachten): Häufigkeiten in Bereich 5, die zur eigenen Antwort („2- bis 3-mal am Tag“) passen, gelten als gleich (Prüfrunde 8 F1)
  const eigenJetzt = (g) => Object.assign({}, eigen, { recht27: pfArt() === 'hoeher' ? pf27() : pfRecht() }, g ? { m5: eigenM5(g) } : null);
  const m5Spanne = (id, wert) => (typeof PflegeFragen !== 'undefined' && wert ? PflegeFragen.m5Spanne(id, wert) : null);
  function eigenM5(g) {
    const m5 = Object.assign({}, eigen.m5);
    for (const id of Object.keys(m5)) {
      const s = id === '5.16' ? null : m5Spanne(id, m5[id]), x = s ? m5Mass(id, g.m5[id]) : 0;
      if (s && x >= m5Mass(id, s.ab) && (!s.bis || x <= m5Mass(id, s.bis))) m5[id] = g.m5[id];
    }
    return m5;
  }
  function lesePflege() {
    const stufen = {};
    for (const k of P.KRITERIEN) { const v = $('pf-' + k.id).value; if (v !== '') stufen[k.id] = +v; }
    const m5 = {};
    for (const [id] of P.M5A.concat(P.M5B)) m5[id] = { tag: $(`pf-${id}-tag`).value, woche: $(`pf-${id}-woche`).value, monat: $(`pf-${id}-monat`).value };
    for (const [id] of P.M5C) m5[id] = { woche: $(`pf-${id}-woche`).value, monat: $(`pf-${id}-monat`).value, taeglich: id === '5.12' && $('pf-5.12-taeglich').checked };
    m5['5.16'] = +$('pf-5.16').value;
    return { recht27: pfRecht(), stufen, m5, inkontinenz: { harn: $('pf-harn').checked, stuhl: $('pf-stuhl').checked }, k4K: $('pf-4K').value === 'ja', bedarfskonstellation: $('pf-bk').checked, alterJahre: $('pf-alter').value, alterMonate: $('pf-monate').value, pgBescheid: $('pf-pgb').value };
  }
  function setzePflege(g) {
    moduleBereit();
    for (const k of P.KRITERIEN) $('pf-' + k.id).value = g.stufen && g.stufen[k.id] != null ? g.stufen[k.id] : '';
    if (g.inkontinenz) { $('pf-harn').checked = !!g.inkontinenz.harn; $('pf-stuhl').checked = !!g.inkontinenz.stuhl; }
    if (g.pgBescheid != null) $('pf-pgb').value = g.pgBescheid;
    if (g.k4K != null) $('pf-4K').value = g.k4K ? 'ja' : 'nein';
    if (g.bedarfskonstellation != null) $('pf-bk').checked = !!g.bedarfskonstellation;
    if (g.m5) for (const [id, v] of Object.entries(g.m5)) {
      if (id === '5.16') { $('pf-5.16').value = v; continue; }
      for (const x of ['tag', 'woche', 'monat']) { const el = $(`pf-${id}-${x}`); if (el) el.value = v && v[x] ? v[x] : ''; }
      if (id === '5.12') $('pf-5.12-taeglich').checked = !!(v && v.taeglich);
    }
  }
  function weg(w) {
    if (w.id.startsWith('M5')) {
      const t = { a: 'Medikamente, Spritzen, Messen oder Hilfsmittel', b: 'Wunden, Stoma, Katheter oder Übungen zu Hause', c: 'Arztbesuchen oder aufwendigen Behandlungen', d: 'Diät oder ärztlichen Anweisungen' }[w.id.slice(2)];
      return `Umgang mit Krankheit: öfter Hilfe bei ${t}, als im Gutachten steht`;
    }
    const k = P.kriterium(w.id), sk = P.SKALA[k.s], ist = $('pf-' + k.id).value; // leer ist nicht „selbständig“
    return ist === '' ? `${k.leicht}: „${sk.kurz[w.nach]}“` : `${k.leicht}: „${sk.kurz[w.nach]}“ statt „${sk.kurz[+ist]}“`;
  }
  // Punkteleiste 0–100 mit den Grenzen der Pflegegrade (Text steht zusätzlich daneben, die Leiste ist Schmuck)
  // Kinder bis 18 Monate: Marken PG 2 … PG 5 ab 12,5 … 70 (P.grenzen, Fable-Nachprüfung 14.12.2026)
  function leiste(gesamt, saeugling) {
    const bar = h('div', { class: 'bar', 'aria-hidden': 'true' }, h('div', { class: 'fill', style: `width:${Math.min(100, gesamt)}%` }));
    P.grenzen(saeugling, pfRecht()).forEach((x) => bar.append(h('div', { class: 'mark', style: `left:${x.ab}%` }, h('span', { text: `PG ${x.pg}` }))));
    return bar;
  }
  // SoLo Pflege & Rente: Teil „Widerspruch oder Höherstufung“ zum Aufklappen (Verkaufsreife-Prüfung Pflege 05.12.2026: 559 Wörter auf der Seite
  // „Werte eingeben“). Er öffnet sich von selbst, sobald es Abweichungen, ein Schreiben oder eine gewählte Art aus der Einschätzung gibt.
  function pfWidKompakt() {
    const box = $('pf-wid'); if (!box || !pfVariante() || $('pf-wid-mehr')) return;
    const d = h('details', { class: 'mehr pf-wid-mehr', id: 'pf-wid-mehr' }, h('summary', { text: 'Schreiben vorbereiten' }));
    // Hinweis „Noch keine eigene Einschätzung“ mit Knopf bleibt sichtbar (pf-ab-info), der Rest kommt in die Aufklappbox
    [...box.children].filter((e) => e.tagName !== 'H2' && e.id !== 'pf-ab-info').forEach((e) => d.append(e));
    box.append(d);
  }
  function pfWidAuf() { const d = $('pf-wid-mehr'); if (d && !d.open && ($('pf-wid-liste').children.length || !$('pf-wid-text').hidden)) d.open = true; }
  function zeigePflege() { pflegeZeichnen(); pfWidPruefen(); pfAnsicht(); }
  function pflegeZeichnen() {
    pruefMerken(); // Eingaben im Fall speichern (nach dieser Aufgabe, pruefStand)
    moduleBereit(); pfWidKompakt(); pfFremdZeigen(); pfAlterAbw(); // Hinweis Alter Einschätzung ↔ Gutachten (F5), auch nach Sprachwechsel
    const g = lesePflege(), r = P.rechne(g), box = $('pf-erg');
    $('pf-monate-box').hidden = !(g.alterJahre !== '' && +g.alterJahre < 2); $('pf-recht-box').hidden = !pf27() || (isoGut($('pf-datum').value) && $('pf-datum').value < '2027-01-01');
    // Alter in Monaten insgesamt: Anzeige „= 1 Jahr und 8 Monate“ bzw. Hinweis bei Widerspruch (Fehlerart „Alter widersprüchlich/mehrdeutig“, 13.12.2026)
    { const al = P.alterAus(g), m = g.alterMonate === '' ? null : Math.round(+g.alterMonate), mt = $('pf-monate-text');
      if (mt) { mt.classList.toggle('pp-fehlt-hinweis', al.offen === 'widerspruch'); mt.textContent = al.offen === 'widerspruch' ? P.ALTER_OFFEN.widerspruch : al.offen === 'unklar' ? P.ALTER_OFFEN.unklar : m != null && m >= 0 && m <= 23 && $('pf-monate-box').hidden === false ? `= ${Math.floor(m / 12)} ${Math.floor(m / 12) === 1 ? 'Jahr' : 'Jahre'} und ${m % 12} ${m % 12 === 1 ? 'Monat' : 'Monate'}` : ''; } }
    $('pf-4K-box').hidden = !(r.saeugling || r.alterOffen); // 4.K nur bei Kindern bis 18 Monate (Prüfrunde 8 F7)
    const war5K = $('pf-zeile-5K').hidden;
    $('pf-zeile-5K').hidden = !r.kind;
    if (war5K && r.kind && $('pf-bereich-5')) $('pf-bereich-5').open = true; // neue Frage (Kind unter 18 Monaten): Bereich 5 aufklappen, damit man sie sieht
    pfZaehlen(); zeigeEigenOben();
    const hebelOffen = !!box.querySelector('.pf-hebel[open]');
    box.replaceChildren();
    const luecken = pfLuecken(r, g);
    for (const k of P.KRITERIEN) $('pf-' + k.id).classList.toggle('pp-fehlt', luecken.some((x) => x.id === k.id));
    if (erkSperre('pf', box)) { pfOffen(box, g, r, luecken); zeigeErklaerung(g, r); if ($('pf-ab-info')) $('pf-ab-info').replaceChildren(h('p', { 'data-t': 'bp.erk.warte', text: erkWarte() })); return; }
    // Ohne eine einzige eingetragene Bewertung gibt es kein Ergebnis (Verkaufsprüfung Pflege 05.12.2026, Fund 3: Terminankündigung und
    // Ablehnung ohne Punkte zeigten „Kein Pflegegrad · 0 von 100 Punkten“ als Aussage des Gutachtens)
    if (!pfEingetragen(g)) { pfLeer(box); zeigeErklaerung(g, r); zeigeVergleich(g, r); return; }
    // Nicht gelesene Bewertungen und ein ungeprüfter Bereich 5 sperren das Ergebnis: nie mit einer stillen Lücke rechnen (Fund 2)
    if (pfOffen(box, g, r, luecken)) { zeigeErklaerung(g, r); if ($('pf-ab-info')) $('pf-ab-info').replaceChildren(h('p', { text: PF_WARTE })); return; }
    box.append(h('h2', { text: 'Ergebnis: das sagt das Gutachten' }),
      h('p', {}, h('span', { class: 'big', text: r.alterOffen && r.alterOffen.pgBis18 !== r.alterOffen.pgAb18 ? `${r.pg ? `Pflegegrad ${r.pg}` : 'Kein Pflegegrad'} oder Pflegegrad ${r.alterOffen.pgBis18} (möglich)` : r.pg ? `Pflegegrad ${r.pg}` : 'Kein Pflegegrad' }), h('span', { class: 'muted', text: ` · ${zahl(r.gesamt)} von 100 Punkten` })),
      leiste(r.gesamt, r.saeugling));
    if (r.alterOffen && r.alterOffen.pgBis18 !== r.alterOffen.pgAb18) box.append(h('p', { class: 'warn pf-alter-offen', role: 'note', text: `${P.ALTER_OFFEN[r.alterOffen.grund]} Bei einem Kind bis 18 Monate wäre ${r.alterOffen.pgBis18 ? 'Pflegegrad ' + r.alterOffen.pgBis18 : 'kein Pflegegrad'} möglich, bei einem älteren Kind ${r.alterOffen.pgAb18 ? 'Pflegegrad ' + r.alterOffen.pgAb18 : 'kein Pflegegrad'}.` }));
    const gg = pfGesamtHinweis(r); if (gg) box.append(gg);
    // Großer Abstand zwischen Pflegegrad im Bescheid und der Rechnung (zwei Stufen oder mehr): eher ein Eingabe- oder Lesefehler (Fund C)
    if (r.bescheid && Math.abs(r.bescheid.pg - r.pg) >= 2) box.append(h('p', { class: 'warn pf-abstand', role: 'note', text: `Im Bescheid steht Pflegegrad ${r.bescheid.pg}, die eingetragenen Bewertungen ergeben ${r.pg ? 'Pflegegrad ' + r.pg : 'keinen Pflegegrad'}. So ein großer Unterschied kommt meist von einer falsch oder nicht eingetragenen Bewertung. Bitte jede Bewertung mit dem Gutachten vergleichen.` }));
    // Pflegegrad 5 nach der Sonderregel (§ 15 Abs. 4 SGB XI): ohne den Haken rechnet SoLo nur die Punkte (Prüfrunde 8 F7)
    if (r.bescheid && r.bescheid.pg === 5 && r.pg < 5 && !r.besonders) box.append(h('p', { class: 'note pf-bk-hinweis', role: 'note', 'data-t': 'pf.r8.bkHinweis', text: tA('pf.r8.bkHinweis', 'Pflegegrad 5 gibt es auch mit weniger Punkten, wenn im Gutachten eine „besondere Bedarfskonstellation“ steht. Trifft das zu, bitte oben ankreuzen.') }));
    if (pf16Offen) box.append(h('p', { class: 'note pf-16-offen', role: 'note', text: '5.16 (Diät oder ärztliche Anweisungen einhalten) hat SoLo im Gutachten nicht gelesen. Am Pflegegrad ändert das nichts: Die Punkte für Bereich 5 passen. Für den Vergleich mit der eigenen Einschätzung die Bewertung bitte selbst eintragen.' }));
    vergleichTabelle(g, r, box);
    for (const satz of P.zusammenfassung(g, r, Rules)) box.append(h('p', { text: satz }));
    // Bereiche als kleine Tabelle
    const tb = h('tbody', {}, [1, 2, 3, 4, 5, 6].map((m) => { const mo = r.module[m], zaehlt = !(m === 2 || m === 3) || r.zaehlt23 === m; return h('tr', {}, h('td', { text: P.MODUL[m].kurz }), h('td', { text: mo.bereichName }), h('td', { class: 'z', text: zaehlt ? `${zahl(mo.gewichtet)} / ${zahl(P.ANLAGE2[m].gew[4])}` : 'zählt nicht' })); }));
    box.append(h('details', {}, h('summary', { text: 'Punkte je Bereich' }), h('div', { class: 'tablewrap', tabindex: '0', role: 'region', 'aria-label': 'Punkte je Bereich' }, h('table', { class: 'modtab' }, h('thead', {}, h('tr', {}, h('th', { text: 'Bereich' }), h('th', { text: 'Einstufung' }), h('th', { class: 'z', text: 'Punkte' }))), tb))));
    if (r.fehltBisNaechster != null && !r.besonders && r.hebel.moeglich) {
      const jetzt = P.geld(r.pg, Rules), naechst = P.geld(r.naechsterPg, Rules);
      const titel = `Was für Pflegegrad ${r.naechsterPg} fehlt`, heb = pfStufen() ? h('details', { class: 'mehr pf-hebel', open: hebelOffen }, h('summary', { text: titel })) : h('div', {}, h('h3', { text: titel }));
      box.append(heb);
      if (naechst.pflegegeld > jetzt.pflegegeld) heb.append(h('p', { text: `Pflegegrad ${r.naechsterPg} brächte ${eur(naechst.pflegegeld - jetzt.pflegegeld)} mehr Pflegegeld im Monat.` }));
      heb.append(h('p', { text: r.grenzfall ? 'Es ist knapp. Schon diese Änderungen würden reichen, wenn sie im Alltag wirklich so sind:' : 'Dafür müsste sich einiges ändern, zum Beispiel:' }));
      r.hebel.optionen.slice(0, 3).forEach((o, i) => {
        const btn = o.wege.every((w) => !w.id.startsWith('M5')) ? h('button', { type: 'button', class: 'btn', onclick: () => { o.wege.forEach((w) => fuegeWiderspruchHinzu(w.id, w.nach, false)); if (pfStufen()) pfGeh('abw'); else $('pf-wid').scrollIntoView({ block: 'start' }); } }, 'Für den Widerspruch übernehmen') : null;
        heb.append(h('div', { class: 'opt' }, h('strong', { text: `Möglichkeit ${i + 1}: ${o.schritte === 1 ? 'eine Bewertung' : o.schritte + ' Bewertungen'} anders` }), h('ul', {}, o.wege.map((w) => h('li', { text: weg(w) }))), btn));
      });
      heb.append(h('p', { class: 'small muted', text: 'Nur übernehmen, was im Alltag wirklich so ist. Ob eine Bewertung stimmt, wissen nur du und die gepflegte Person.' }));
    }
    box.append(h('details', {}, h('summary', { text: 'So rechnet die Pflegekasse' }), h('ul', {}, P.soGehts(r.saeugling, r.recht27).map((t) => h('li', { text: t })))));
    zeigeErklaerung(g, r);
    zeigeVergleich(g, r);
  }
  // ---------------- Eine Sache nach der anderen (Ü1, David 26.12.2026; docs/SEITEN-AUFBAU.md, Tests [pf-stufen], [pf-stufen-bild]) ----------------
  // Nur SoLo, nicht SoLo Pflege & Rente und nicht die Vorschau-Seite. Reine Ansicht: Alle Felder bleiben im Dokument, die Klasse pf-aus blendet aus,
  // was gerade nicht dran ist. Rechnen, Fristen, Schreiben, Speichern und Lesen hängen nicht daran.
  // Seiten: person (Brief lesen, wer, Bescheid; nach dem Lesen nur der Brief, dann eigene Seite wer) → b1 … b6 (je ein Bereich) → erg → art (was passt) → abw (wo anders) → abs (Angaben) → fertig (Schreiben).
  // pfWeg: Seiten davor. „Zurück“ oben, Browser und Android gehen sie einzeln zurück (src/navigation.js, window.Stufen). null = aus den Angaben ableiten.
  function pfStufen() { return !!window.SoloMehr && !pfVariante(); }
  let pfSeite = null, pfWeg = [], pfListe = '';
  const PF_WID = ['art', 'abw', 'abs', 'fertig'];
  function pfAnfang(s) { pfSeite = s || 'person'; pfWeg = pfSeite === 'person' ? [] : ['person']; }
  const pfWerSeite = () => (pfImport ? 'wer' : 'person');
  // Schreiben und Frist gehören zu dem Stand, aus dem sie entstanden (Prüfer-Fund Ü1, ernst: Datum geändert, altes Schreiben mit zu später Frist blieb „fertig“;
  // Fehlerart wie [r9-alt], Test [pf-alt]). Ändert sich eine Angabe, ist das Schreiben weg und muss neu erstellt werden; von Hand geänderter Text bleibt
  // zum Abschreiben stehen (pfVeraltet), aber ohne Frist, Drucken und „Frist merken“. pfBerMerk: dasselbe für die Liste für die Beratung.
  let pfMerk = null, pfVeraltet = false, pfBerMerk = null;
  function pfWidStand() {
    const karten = [...$('pf-wid-liste').children].map((z) => [z.dataset.id, z.dataset.ist, z.dataset.soll, z.dataset.gilt, [...z.querySelectorAll('input, select, textarea')].map((e) => (e.type === 'checkbox' ? e.checked : e.value))]);
    return JSON.stringify([profi(), pfArt(), pfVersPrivat(), pfPrivatBrief, pfVertretung(), unterartStand.pf || null, wsbFrage.pf || null, pfM5Ok, pf16Offen, lesePflege(), pfNurAntworten(eigen), karten,
      ['pf-gepflegt', 'pf-name', 'pf-anschrift', 'pf-ort', 'pf-kasse', 'pf-vnr', 'pf-datum', 'pf-zugang'].map((id) => ($(id) ? $(id).value : ''))]);
  }
  function pfWidPruefen() {
    if (!pfMerk && pfBerMerk === null) return;
    const jetzt = pfWidStand(), ta = $('pf-wid-text');
    if (pfBerMerk !== null && pfBerMerk !== jetzt) { pfBerMerk = null; berWeg('pf'); }
    if (!pfMerk || pfMerk.stand === jetzt) return;
    const text = ta.value, eigenText = text !== pfMerk.text;
    pfSchreibenWeg();
    if (eigenText) { ta.value = text; ta.hidden = false; $('pf-wid-copy').hidden = false; pfVeraltet = true; }
    $('pf-frist').textContent = tA('bp.wid.alt', 'Du hast Angaben geändert. Das Schreiben passt nicht mehr dazu. Bitte erstelle es neu.') + (eigenText ? ' ' + tA('bp.wid.altEigen', 'Eigene Sätze vorher kopieren, sonst gehen sie verloren.') : '');
  }
  const pfFertig = () => !$('pf-wid-text').hidden && !pfVeraltet;
  // Was fehlt vor dem Ergebnis, und auf welcher Seite steht es? null = nichts
  function pfFehltAuf() {
    const g = lesePflege(), r = P.rechne(g);
    if (erkOffen.pf) { const d = document.querySelector('#pf-module .pp-erkannt'); return d ? 'b' + d.closest('details').dataset.m : pfWerSeite(); }
    if (!pfEingetragen(g)) return 'b1';
    if (pfRechtOffen(g) || pf4KFehlt(r, g)) return pfWerSeite();
    const l = pfLuecken(r, g); if (l.length) return 'b' + l[0].m;
    return pfImport && !pfM5Ok ? 'b5' : null;
  }
  function pfOben() {
    const d = /^b\d$/.test(pfSeite) && $('pf-bereich-' + pfSeite[1]), z = d ? d.querySelector('summary') : [...$('p-pflege').querySelectorAll('h2')].find((e) => !e.closest('.pf-aus, [hidden]'));
    window.scrollTo(0, 0); if (z) { if (!d) z.setAttribute('tabindex', '-1'); z.focus({ preventScroll: true }); }
  }
  function pfGeh(s) {
    if (s !== pfSeite) { const i = pfWeg.indexOf(s); if (i >= 0) pfWeg.length = i; else pfWeg.push(pfSeite || 'person'); pfSeite = s; }
    pfAnsicht(); pfOben(); if (typeof Navigation !== 'undefined') Navigation.planen();
  }
  function pfAnsicht() {
    const sec = $('p-pflege'); if (!sec || !pfStufen() || !$('pf-zugang-box') || !$('pf-bereich-1')) return; // Fragen noch nicht gebaut (moduleBereit): zeigePflege holt es nach
    if (!window.Stufen) pfVerbinden(sec);
    if (pfSeite === 'fertig' && !pfFertig()) { pfSeite = 'abs'; pfWeg = pfWeg.filter((x) => x !== 'abs'); }
    if (pfSeite === 'wer' && !pfImport) { pfSeite = 'person'; pfWeg = []; }
    const g = lesePflege(), voll = pfEingetragen(g), fehlt = pfFehltAuf();
    if (pfSeite === null) pfAnfang(pfFertig() ? 'fertig' : fehlt === null ? 'erg' : 'person');
    const s = pfSeite, b = /^b\d$/.test(s) ? s[1] : '', wid = PF_WID.includes(s);
    sec.dataset.pfs = b ? 'b' : s;
    const zeig = (el, an) => { if (el && el.classList.contains('pf-aus') === !!an) el.classList.toggle('pf-aus', !an); };
    // Kopf der Seite: beim Ergebnis nur Datum und Frist (Fristen zuerst), im Schreiben gar nicht (es hat eine eigene Überschrift)
    const karte = sec.querySelector('.card'), ein = $('einlesen'), einHier = !!ein && karte.contains(ein), frist = einHier && $('elErg') && $('elErg').children.length > 0;
    zeig(karte, s === 'person' || s === 'wer' || b || (s === 'erg' && frist));
    for (const e of karte.children) zeig(e, s === 'person' || ((b || s === 'wer') && e.tagName === 'H2') || (s === 'erg' && e === ein));
    if (einHier) for (const e of ein.children) zeig(e, s !== 'erg' || e.id === 'elErg');
    const wer = s === pfWerSeite(); // Angaben zur Person und zum Bescheid, dazu die Bereiche als Übersicht
    pfFristOben(s, frist);
    zeig($('pf-fremd'), !b); zeig($('pf-erk'), wer || b);
    zeig($('pf-form'), wer); zeig($('pf-eigen-oben'), wer);
    zeig($('pf-form2'), wer || b); zeig($('pf-form2').querySelector('fieldset'), !b); zeig($('pf-module'), b || voll || erkOffen.pf);
    for (const d of document.querySelectorAll('#pf-module details.pf-bereich')) { zeig(d, !b || d.dataset.m === b); if (d.dataset.m === b && !d.open) d.open = true; }
    zeig($('pf-erk-unten'), b === '6');
    const leer = !voll && !erkOffen.pf, vorn = s === 'person' || s === 'wer';
    zeig($('pf-erg'), s === 'erg' || (vorn && leer)); zeig(sec.querySelector('.rb-erg'), s === 'erg');
    zeig(sec.querySelector('.pf-leeren-zeile'), vorn || s === 'erg'); zeig($('pf-erkl'), s === 'erg' && voll);
    // Widerspruch oder Höherstufung: was passt → wo anders → Angaben → fertiges Schreiben
    const w = $('pf-wid'), zu = !!$('pf-wer').hidden, vb = $('pf-vorbei'); // zu: kein Schreiben möglich (Widerspruchsbescheid oder Frage dazu offen)
    zeig(w, wid);
    const eltern = (id) => [...w.children].find((e) => e.contains($(id)));
    const auf = { art: [$('pf-vers'), eltern('pf-art-w')], abw: [$('pf-ab-h'), $('pf-art-text'), $('pf-ab-info'), $('pf-wid-liste'), eltern('pf-wid-plus')],
      abs: [$('pf-wer').previousElementSibling, $('pf-wer'), eltern('pf-datum'), eltern('pf-wid-mach')] }, alle = auf.art.concat(auf.abw, auf.abs);
    for (const e of w.children) {
      if (e.tagName === 'H2' || e.classList.contains('de-netz')) continue;
      if (e === vb) zeig(e, s === 'abs' || (s === 'art' && !$('pf-vorbei-box')));
      else if (e.id === 'pf-ersetzen' || e.id === 'pf-frist' || e.id === 'pf-ber' || e === eltern('pf-ber-mach')) zeig(e, s === 'abs' || s === 'fertig');
      else if (pfVeraltet && s === 'abs' && (e === $('pf-wid-text') || e === eltern('pf-wid-copy') || e.id === 'pf-copy-msg')) zeig(e, true); // eigener Text bleibt lesbar
      else zeig(e, alle.includes(e) ? (auf[s] || []).includes(e) : s === 'fertig');
    }
    // Ein Hauptknopf unten; andere Wege als Link
    const T = { weiter: tA('sf.weiter', 'Weiter'), wid: tA('pf.st.wid', 'Widerspruch oder Höherstufung'), zu: tA('bp.erk.zu', 'Zu den Angaben') };
    let haupt = null, neben = null;
    if (vorn) { if (!leer) haupt = [T.weiter, !wer ? 'wer' : fehlt && fehlt !== s ? fehlt : 'erg']; if (fehlt) neben = [T.wid, 'art']; }
    else if (b) { if (b !== '6') haupt = [T.weiter, 'b' + (+b + 1)]; else if (!erkOffen.pf) haupt = [T.weiter, 'erg']; }
    else if (s === 'erg') { if (!fehlt) haupt = [T.wid, 'art']; else { if (!leer) haupt = [T.zu, fehlt]; neben = [T.wid, 'art']; } }
    else if (s === 'art') { if (!zu) haupt = [T.weiter, 'abw']; }
    else if (s === 'abw') haupt = [T.weiter, 'abs'];
    else if (s === 'fertig') neben = [tA('sf.aendern', 'ändern'), 'abs'];
    let f = $('pfFuss');
    if (!f) { f = h('div', { class: 'rahmen-fuss', id: 'pfFuss' }, h('button', { type: 'button', class: 'btn primary', id: 'pfWeiter', onclick: () => pfGeh(f.dataset.haupt) }), h('button', { type: 'button', class: 'pc-link', id: 'pfNeben', onclick: () => pfGeh(f.dataset.neben) })); sec.append(f); }
    const platz = wid ? w : $('pf-erg').nextElementSibling && sec.querySelector('.rb-erg'); // hinter dem, was gerade zu sehen ist
    if (f.previousElementSibling !== platz && !(platz.nextElementSibling && platz.nextElementSibling.classList.contains('de-netz') && platz.nextElementSibling.nextElementSibling === f)) platz.insertAdjacentElement('afterend', f);
    for (const [id, x, k] of [['pfWeiter', haupt, 'haupt'], ['pfNeben', neben, 'neben']]) { const e = $(id); e.hidden = !x; if (x) { if (e.textContent !== x[0]) e.textContent = x[0]; f.dataset[k] = x[1]; } }
    f.hidden = !haupt && !neben;
    pfSchritte(sec, s, fehlt === null); pfHaupt();
  }
  // Ergebnis ohne Frist-Karte vom Einlesen (Fall geladen, Datum von Hand): Frist aus dem Datum des Bescheids, dieselbe Karte und Rechnung (monatsFrist);
  // mit eingetragenem Ankunftstag derselbe Satz wie beim Schreiben (fristText). Nicht bei Höherstufung (dort Datum der Begutachtung) und privat.
  function pfFristOben(s, ausBrief) {
    let k = $('pf-frist-oben'); const d = $('pf-datum').value;
    if (k && k.contains(document.activeElement) && s === 'erg') return; // gerade beim Eintippen
    const an = s === 'erg' && !ausBrief && isoGut(d) && pfArt() !== 'hoeher' && !pfPrivatBrief && wsbFrage.pf !== true, wsb = unterartStand.pf === 'wsb', z = an && !wsb && (widFrist('pf', d) || {}).zugang;
    const art = an ? JSON.stringify([z ? [d, z] : 'karte', wsb, document.documentElement.lang]) : '';
    if (k && k.dataset.art === art) return;
    if (k) k.remove(); if (!an) return;
    k = h('div', { class: 'pp-frist-box', id: 'pf-frist-oben', 'data-art': art }); $('pf-erg').insertAdjacentElement('beforebegin', k);
    if (z) k.append(h('p', { class: 'frist', role: 'note', text: fristText(d, 'pf') }));
    else monatsFrist(k, { datum: d, stelle: 'pk', wsb, bestaetigt: !$('pf-datum').classList.contains('pp-erkannt') });
  }
  // Schritte Gutachten → Ergebnis → Schreiben (src/seitenrahmen.js): am Handy unter dem Inhalt, am PC darüber. Fertiges lässt sich dort öffnen.
  function pfSchritte(sec, s, erg) {
    if (typeof Rahmen === 'undefined') return;
    const jetzt = PF_WID.includes(s) ? 2 : s === 'erg' ? 1 : 0, da = [jetzt > 0, erg, pfFertig()];
    const liste = [['gutachten', tA('bp.vgl.gutachten', 'Gutachten'), pfWerSeite()], ['ergebnis', tA('pf.erg.h', 'Ergebnis'), 'erg'], ['schreiben', tA('pf.st.schreiben', 'Schreiben'), 'fertig']]
      .map(([id, titel, ziel], i) => ({ id, titel, stand: i === jetzt ? 'jetzt' : da[i] ? 'fertig' : 'offen', fn: da[i] ? () => pfGeh(ziel) : null }));
    const t = { h: tA('bp.pf.h', 'Pflegegutachten prüfen'), jetzt: tA('pc.jetzt', 'Du bist hier'), aendern: tA('sf.aendern', 'ändern'), id: 'pfS-' }, neu = JSON.stringify([liste, t]);
    let n = $('pfSchritte'); if (!n) { n = h('nav', { class: 'pc-seite', id: 'pfSchritte' }); sec.append(n); } else if (neu === pfListe) return;
    pfListe = neu; Rahmen.schritte(n, liste, t);
  }
  // Genau ein gefüllter Knopf: der wichtigste sichtbare in dieser Reihenfolge, die anderen als Umriss
  const PF_HAUPT = ['#elErg .btn', '#pf-frist-oben .btn', '#elPasteBox .btn', '#pf-ue-mach', '#pf-werte-eingeben', '#pf-erk-ok', '#pfWeiter', '#pf-m5-ok', '#pf-wid-mach', '#pf-wid > .schreiben-aus .btn', '#pf-ber-mach'];
  function pfHaupt() {
    const sec = $('p-pflege'); if (!pfStufen() || sec.classList.contains('pp-zu')) return; // Einstieg: Scannen ist der Hauptknopf
    const l = [...sec.querySelectorAll('.btn.primary, [data-pfh], #pf-ber-mach')].filter((e) => !e.closest('.pf-aus, [hidden]'));
    const nurM5 = !erkOffen.pf && sec.querySelector('.pf-m5-offen') && !sec.querySelector('.pf-luecke, .pf-recht-offen, .pf-4K-offen'); // nur noch Bereich 5 zu bestätigen
    let an = null; for (const q of nurM5 ? ['#elErg .btn', '#pf-frist-oben .btn', '#pf-m5-ok'].concat(PF_HAUPT) : PF_HAUPT) { an = l.find((e) => e.matches(q)); if (an) break; }
    for (const e of l) { if (e.dataset.pfh !== '1') e.dataset.pfh = '1'; if (e.classList.contains('primary') !== (e === an)) e.classList.toggle('primary', e === an); if (e.id === 'elScan') e.classList.toggle('ghost', e !== an); }
  }
  // Erst beim ersten Zeichnen (window.SoloMehr gibt es erst, wenn die App geladen ist)
  function pfVerbinden(sec) {
    window.Stufen = { geh: pfGeh, // Seiten innerhalb der Prüfung als Ebenen für „Zurück“ (src/navigation.js)
      tiefe: () => { const a = $('app'); return !sec.hidden && !sec.classList.contains('pp-zu') && !!a && a.dataset.ansicht === 'briefe' ? pfWeg.length : 0; },
      hoch: () => { if (!window.Stufen.tiefe()) return false; pfSeite = pfWeg.pop(); pfAnsicht(); pfOben(); return true; } };
    // Bereich in der Übersicht antippen: seine Seite öffnen (nicht auf- und zuklappen)
    $('pf-module').addEventListener('click', (e) => { const z = e.target.closest('summary'), d = z && z.parentElement; if (d && d.matches('.pf-bereich')) { e.preventDefault(); if (pfSeite !== 'b' + d.dataset.m) pfGeh('b' + d.dataset.m); } });
    sec.addEventListener('click', (e) => { if (e.target.id === 'pf-erk-ok') pfGeh('erg'); else if (e.target.id === 'elZuWerten') pfGeh('wer'); else pfAnsicht(); });
    sec.addEventListener('change', () => pfAnsicht());
    new MutationObserver(() => { if (sec.hidden) { pfSeite = null; pfWeg = []; } else pfAnsicht(); }).observe(sec, { attributes: true, attributeFilter: ['hidden', 'class'] });
    new MutationObserver(pfHaupt).observe($('pf-wid'), { subtree: true, attributes: true, attributeFilter: ['hidden'] }); // „Drucken“ erscheint nach dem Schreiben
    if ($('einlesen')) new MutationObserver(() => { if (sec.contains($('einlesen'))) pfAnsicht(); }).observe($('einlesen'), { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  }
  // ---------------- Kein Ergebnis mit Lücke (Verkaufsprüfung Pflege 05.12.2026, Funde 2 und 3) ----------------
  // pfImport: Ergebnis des letzten Einlesens (PflegeImport.lies) oder null (Werte von Hand, Beispiel, eigene Einschätzung).
  // pfM5Ok: Bereich 5 ist geprüft (vom Nutzer bestätigt oder die Punkte des Gutachtens für Modul 5 passen zu den gelesenen Zeilen).
  let pfImport = null, pfM5Ok = true;
  // Brief einer privaten Pflegeversicherung (BriefLesen.privatPflege): Das Versicherungsunternehmen erlässt keinen Verwaltungsakt. Es gibt keinen
  // Widerspruch mit gesetzlicher Frist (§§ 78, 84, 87 SGG gelten nicht), sondern die Leistungsklage beim Sozialgericht (§ 54 Abs. 5, § 51 Abs. 1
  // Nr. 2 SGG; BSG 22.02.2024, B 3 P 8/22 R: reine Leistungsklage, kein Vorverfahren, https://www.bsg.bund.de/SharedDocs/Entscheidungen/DE/2024/
  // 2024_02_22_B_03_P_08_22_R.html; gesetze-im-internet.de; Abruf 05.12.2026). Unabhängige Prüfung PR #300, Punkt 2.
  let pfPrivatBrief = false;
  // 4.5.16 (Diät, ärztliche Anweisungen) hat Stufen statt Häufigkeiten und wird nicht gelesen (pflege-import.js). Passen die gewichteten Punkte
  // des Gutachtens für Modul 5 zu den gelesenen Zeilen, steht das Ergebnis fest; 5.16 kann trotzdem 1 bis 3 Einzelpunkte haben, wenn die
  // Stufe nach Anlage 2 zu § 15 SGB XI dieselbe bleibt (Summe 2, 4 oder ab 6). Dann gilt 5.16 als „nicht gelesen“: Feld markiert, Hinweis,
  // und 5.16 kommt nicht in die Liste „im Gutachten niedriger“ (sonst stünde dort „im Gutachten selbständig“ ohne Beleg). Offener Punkt (3)
  // der Zweitprüfung 05.12.2026 (PR #283). Anlage 2 zu § 15 SGB XI, gesetze-im-internet.de/sgb_11/anlage_2.html, Abruf 05.12.2026.
  let pf16Offen = false;
  function pf16Unklar(im) {
    if (!im || !(im.gefunden.length || (im.m5Gefunden || []).length)) return false;
    const a = im.angaben && im.angaben[5], eig = P.modul5(im.m5 || {}, false).summe;
    if (a && Number.isInteger(a.summe) && a.summe === eig) return false; // Summe genau gleich: 5.16 hat 0 Punkte
    if (a && Number.isFinite(a.gewichtet) && P.bereich(5, eig + 1) !== P.bereich(5, eig)) return false; // ein Punkt mehr hätte eine andere Stufe
    return true;
  }
  const PF_WARTE = 'Bitte zuerst die fehlenden Bewertungen eintragen.';
  const m5Feld = (el) => (el.type === 'checkbox' ? el.checked : el.value !== '');
  const pfEingetragen = (g) => Object.keys(g.stufen).length > 0 || [...document.querySelectorAll('#pf-module .freq:not(.kopf) input')].some(m5Feld) || +g.m5['5.16'] > 0 || g.inkontinenz.harn || g.inkontinenz.stuhl || g.k4K || g.bedarfskonstellation;
  // 4.K nicht beantwortet: 0 oder 20 Punkte, nie still mit 0 rechnen (Prüfrunde 8 F7)
  const pf4KFehlt = (r, g) => r.saeugling === true && $('pf-4K').value === '' && pfEingetragen(g);
  // Bewertungen, die das Einlesen nicht gefunden hat und die noch leer sind. Kinder bis 18 Monate: nur Bereich 3 zählt (erweiterungen/pflege.js).
  // Handeingabe (kein gelesener Brief): Sobald etwas eingetragen ist, fehlt jede zählende Bewertung, die noch leer ist; 4.11/4.12 nur mit dem
  // passenden Haken (zählen sonst nicht). Fehlerart „Rechnen mit stiller Lücke“ (dritte Prüfrunde 13.12.2026, Fund C: vorher sperrte die Lücke nur
  // nach dem Einlesen; von Hand teilweise eingetragen ergab „0 von 100 Punkten“, Modultabelle 0 / 7,5 und erfundene Gründe).
  function pfLuecken(r, g) {
    const gelesen = pfImport && (pfImport.gefunden.length || (pfImport.m5Gefunden || []).length || (pfImport.m5Unklar || []).length);
    g = g || lesePflege();
    const zaehlt = (k) => !(r.saeugling && k.m !== 3) && !(k.ink && !(g.inkontinenz && g.inkontinenz[k.ink]));
    // Gelesen: nicht gelesene Bewertungen (auch 4.11/4.12) und gelesene, die danach geleert wurden; auch wenn nur Bereich 5 gelesen wurde
    // (nur diese Seite fotografiert): kein Ergebnis mit 48 leeren Bewertungen
    if (gelesen) return P.KRITERIEN.filter((k) => $('pf-' + k.id).value === '' && !(r.saeugling && k.m !== 3) && (pfImport.fehlend.includes(k.id) || zaehlt(k)));
    if (!pfEingetragen(g)) return [];
    return P.KRITERIEN.filter((k) => $('pf-' + k.id).value === '' && zaehlt(k));
  }
  // Passen die Punkte, die das Gutachten selbst für Modul 5 nennt, zu den gelesenen Häufigkeiten? Nur dann gilt Bereich 5 ohne Nachfrage als gelesen.
  function m5Geprueft(im) {
    if (!im || (im.m5Unklar && im.m5Unklar.length)) return false;
    const a = im.angaben && im.angaben[5]; if (!a) return false;
    const eig = P.modul5(im.m5 || {}, false).summe;
    if (Number.isFinite(a.gewichtet)) return Math.abs(P.ANLAGE2[5].gew[P.bereich(5, eig)] - a.gewichtet) < 0.001 && ((im.m5Gefunden || []).length > 0 || a.gewichtet === 0);
    return Number.isInteger(a.summe) && a.summe === eig && (eig === 0 || (im.m5Gefunden || []).length > 0);
  }
  // Hinweise auf offene Stellen ins Ergebnisfeld. true = Ergebnis bleibt gesperrt
  function pfOffen(box, g, r, luecken) {
    let offen = false;
    if (pfRechtOffen(g)) {
      offen = true;
      box.append(h('div', { class: 'warn pf-recht-offen', role: 'note' }, h('h2', { text: 'Wann wurde der Antrag gestellt?' }),
        h('p', { text: 'Seit Januar 2027 gelten neue Punktgrenzen. Für Anträge bis 31. Dezember 2026 zählen noch die alten Grenzen (§ 142b SGB XI). Bitte oben auswählen, erst danach zeigt SoLo ein Ergebnis.' })));
    }
    if (pf4KFehlt(r, g)) {
      offen = true;
      box.append(h('div', { class: 'warn pf-4K-offen', role: 'note' }, h('p', { 'data-t': 'pf.r8.k4Fehlt', text: tA('pf.r8.k4Fehlt', 'Bitte oben auswählen, ob im Gutachten bei Nummer 4.K (oder 4.4.0) „ja“ steht. Davon hängt der Pflegegrad ab. Erst danach zeigt SoLo ein Ergebnis.') })));
    }
    if (luecken.length) {
      offen = true;
      const jeBereich = [1, 2, 3, 4, 6].map((m) => [m, luecken.filter((k) => k.m === m)]).filter((x) => x[1].length);
      box.append(h('div', { class: 'warn pf-luecke', role: 'note' },
        h('h2', { text: 'Es fehlen noch Bewertungen' }),
        h('p', { text: pfImport ? `Nicht gelesene Bewertungen: ${luecken.length}. Bitte aus dem Gutachten eintragen:` : `Noch nicht eingetragene Bewertungen: ${luecken.length}. Bitte vollständig aus dem Gutachten eintragen:` }),
        h('ul', {}, jeBereich.map(([m, ks]) => h('li', {}, h('strong', { text: `Bereich ${m}: ${P.MODUL[m].kurz}` }), ks.length > 6 ? h('span', { text: ` · ${ks.length} Bewertungen` }) : h('ul', {}, ks.map((k) => h('li', { text: `${k.id} ${k.leicht || k.name}` })))))),
        h('p', { text: 'Erst danach zeigt SoLo ein Ergebnis. Mit leeren Bewertungen wären die Punkte zu niedrig.' })));
    }
    if (pfImport && !pfM5Ok) {
      offen = true;
      const a = pfImport.angaben && pfImport.angaben[5], un = pfImport.m5Unklar || [], gel = pfImport.m5Gefunden || [];
      const jetzt = r.module[5].gewichtet;
      const s = [];
      if (un.length) s.push(`Im Bereich 5 nicht sicher gelesen: ${un.map((x) => '4.' + x).join(', ')}.`);
      else if (!gel.length) s.push('SoLo hat im Text keine Angaben zum Bereich 5 gefunden.');
      if (a && Number.isFinite(a.gewichtet)) s.push(`Im Gutachten stehen für Modul 5 ${zahl(a.gewichtet)} gewichtete Punkte. Mit den Angaben unten sind es ${zahl(jetzt)}.`);
      box.append(h('div', { class: 'warn pf-m5-offen', role: 'note' },
        h('h2', { text: 'Bereich 5 bitte prüfen' }),
        h('p', { text: 'Bereich 5 heißt im Gutachten „Modul 5“: Umgang mit Krankheit und Behandlung, zum Beispiel Medikamente, Verbände und Arztbesuche.' }),
        ...s.map((x) => h('p', { text: x })),
        h('p', { text: 'Bitte im Gutachten bei Modul 5 nachsehen. Dann unten im Bereich 5 eintragen: Wie oft ist Hilfe nötig? Steht dort nichts, bleibt der Bereich leer.' }),
        h('p', { text: 'Erst danach zeigt SoLo ein Ergebnis. Ohne Bereich 5 wären die Punkte zu niedrig.' }),
        h('p', { text: '5.16 (Diät oder ärztliche Anweisungen einhalten) liest SoLo nicht. Bitte auch diese Bewertung aus dem Gutachten eintragen.' }),
        h('div', { class: 'btns' }, h('button', { type: 'button', class: 'btn primary', id: 'pf-m5-ok', text: 'Bereich 5 stimmt jetzt', onclick: () => { pfM5Ok = true; pf16Offen = false; $('pf-5.16').classList.remove('pp-fehlt'); zeigePflege(); } }))));
    }
    return offen;
  }
  // Noch keine Bewertung eingetragen: kein Ergebnis, sondern der Weg zu den Werten. § 18c Abs. 2 SGB XI: Das Gutachten kommt mit dem Bescheid;
  // man kann es auch später verlangen (gesetze-im-internet.de, Abruf 05.12.2026).
  function pfLeer(box) {
    const brief = !!pfImport;
    // SoLo Pflege & Rente: Erklärung, wo die Bewertungen stehen, zum Aufklappen (Verkaufsreife-Prüfung Pflege 05.12.2026: Seite zu lang)
    const wo = h('p', { text: 'Die Bewertungen stehen im Gutachten. Das sind mehrere Seiten mit „Modul 1“ bis „Modul 6“. Das Gutachten kommt meist zusammen mit dem Bescheid. Fehlt es, schickt die Pflegekasse es auf Wunsch zu (§ 18c Abs. 2 SGB XI).' });
    // Kein „null“ im Text: Element.append schreibt null als Wort (Fund 05.12.2026, beide Apps)
    box.append(...[h('h2', { text: 'Noch kein Ergebnis' }),
      h('p', { class: 'pf-leer', text: brief ? 'In diesem Brief stehen keine Bewertungen aus dem Gutachten. Deshalb gibt es hier kein Ergebnis.' : 'Hier steht das Ergebnis, sobald die Bewertungen aus dem Gutachten eingetragen sind.' }),
      brief && pfImport.gesamt != null ? h('p', { text: `Im Brief steht als Gesamtpunktzahl: ${zahl(pfImport.gesamt)}. Wie diese Zahl entsteht, zeigt nur das Gutachten.` }) : null,
      pfVariante() || pfStufen() ? h('details', { class: 'mehr pf-leer-wo' }, h('summary', { text: 'Wo stehen die Bewertungen?' }), wo) : wo,
      h('div', { class: 'btns' }, h('button', { type: 'button', class: 'btn primary', id: 'pf-werte-eingeben', text: 'Werte aus dem Gutachten eingeben', onclick: () => { if (pfStufen()) { pfGeh('b1'); return; } const b = $('pf-bereich-1'); if (b) b.open = true; $('pf-form2').scrollIntoView({ block: 'start' }); const f = $('pf-form2').querySelector('select, input'); if (f) f.focus({ preventScroll: true }); } }))].filter(Boolean));
  }
  // Gesamtpunkte, die das Gutachten selbst nennt, neben das eigene Ergebnis stellen. Keine Aussage, wer recht hat.
  function pfGesamtHinweis(r) {
    if (!pfImport || pfImport.gesamt == null) return null;
    const gleich = Math.abs(pfImport.gesamt - r.gesamt) < 0.005;
    const el = h('p', { class: 'pf-gesamt', text: gleich ? `Im Gutachten steht dieselbe Gesamtpunktzahl: ${zahl(pfImport.gesamt)}.`
      : `Im Gutachten steht als Gesamtpunktzahl: ${zahl(pfImport.gesamt)}. SoLo kommt mit den eingetragenen Bewertungen auf ${zahl(r.gesamt)}. Die Zahlen sind verschieden. Das kann am Lesen liegen oder an der Rechnung im Gutachten. Bitte jede Bewertung mit dem Gutachten vergleichen. Bleibt der Unterschied, das Gutachten prüfen lassen, zum Beispiel bei einer Pflegeberatung. Ob sich der Pflegegrad ändert, steht nicht fest.` });
    if (gleich) el.classList.add('small', 'muted'); else { el.classList.add('note'); el.setAttribute('role', 'note'); }
    return el;
  }
  // Das Gutachten einfach erklärt: jede eingetragene Bewertung mit ihrer Bedeutung im Alltag
  function zeigeErklaerung(g, r) {
    const box = $('pf-erkl'), offen = !!($('pf-erkl-mehr') && $('pf-erkl-mehr').open); box.replaceChildren();
    // Zugeklappt: die Erklärung jeder Bewertung ist lang (bis zu 48 Einträge) und nur Nachschlagen
    const inhalt = h('div', {});
    box.append(h('h2', { text: 'Das Gutachten einfach erklärt' }), h('p', { class: 'small muted', text: 'Hier steht jede Bewertung aus dem Gutachten mit dem, was sie im Alltag bedeutet. Stimmt etwas nicht mit dem Alltag überein, ist das ein Grund für einen Widerspruch.' }),
      h('details', { class: 'mehr', id: 'pf-erkl-mehr', open: offen }, h('summary', { text: 'Alle Bewertungen erklärt ansehen' }), inhalt));
    let leer = true;
    for (const z of P.erklaerung(g, r)) {
      const sek = h('section', { 'aria-labelledby': `erk-${z.modul}` }, h('h3', { id: `erk-${z.modul}`, text: `${z.modul}. ${z.kurz}` }), h('p', { class: 'small', text: z.satz }));
      const eintraege = z.modul === 5 ? z.kriterien.filter((k) => k.punkte > 0) : z.kriterien;
      for (const k of eintraege) {
        leer = false;
        sek.append(h('div', { class: 'krit' }, h('span', { class: 'pkt', text: `${k.punkte} ${k.punkte === 1 ? 'Punkt' : 'Punkte'}` }), h('strong', { text: k.titel }),
          k.stufe ? h('span', { class: 'stufe', text: `Im Gutachten: „${k.stufe}“` }) : null, h('p', { text: k.bedeutung })));
      }
      if (!eintraege.length) sek.append(h('p', { class: 'small muted', text: z.modul === 5 ? 'Keine Hilfe eingetragen.' : 'Noch keine Bewertung eingetragen.' }));
      inhalt.append(sek);
    }
    box.hidden = leer;
  }
  // Widerspruch Pflege. Mit eigener Einschätzung (Pflegegrad-Einschätzung der App) füllt sich die Liste „Wo du es anders einschätzt als das Gutachten“
  // von selbst: eine Karte je Bewertung, bei der das Gutachten weniger Punkte gibt als die eigene Einschätzung, mit Feld für den Alltag.
  // Richtigkeit: Nur Bewertungen, die aus dem Gutachten eingetragen sind, zählen; fehlende werden gezählt und genannt, nicht als Abweichung gewertet.
  let eigen = null;
  const punkteVon = (k, stufe) => (stufe == null ? 0 : P.SKALA[k.s].punkte[stufe] || 0);
  // Bereich 5: Maß je Maßnahme wie in pflege.js (1 Tag = 210 Einheiten, Woche 30, Monat 7; Arzt- und Therapiebesuche mit ihrer Gewichtung)
  const zahlP = (x) => (Number.isFinite(+x) && +x > 0 ? +x : 0);
  const M5C_F = Object.fromEntries(P.M5C.map((x) => [x[0], x[3]]));
  function m5Mass(id, v) {
    v = v || {};
    if (M5C_F[id]) { const f = M5C_F[id]; return (f.tag && v.taeglich ? f.tag : 0) + zahlP(v.woche) * f.woche + zahlP(v.monat) * f.monat; }
    return zahlP(v.tag) * 210 + zahlP(v.woche) * 30 + zahlP(v.monat) * 7;
  }
  function haeufigkeit(v) {
    v = v || {}; const t = [];
    if (v.taeglich) t.push('jeden Tag');
    if (zahlP(v.tag)) t.push(`${zahlP(v.tag)}-mal am Tag`);
    if (zahlP(v.woche)) t.push(`${zahlP(v.woche)}-mal pro Woche`);
    if (zahlP(v.monat)) t.push(`${zahlP(v.monat)}-mal im Monat`);
    return t.length ? t.join(' und ') : 'keine Hilfe';
  }
  const M5_NAME = Object.fromEntries(P.M5A.concat(P.M5B, P.M5C).map((x) => [x[0], x]));
  // Jede Bewertung des Gutachtens mit der eigenen Einschätzung vergleichen: Kriterien (nach Punkten), Inkontinenz, jede Maßnahme in Bereich 5, 5.16.
  // ab: Gutachten niedriger als die eigene Einschätzung. fehlt: Kriterium mit eigener Bewertung, im Gutachten noch nicht eingetragen (zählt nicht als Abweichung).
  function abweichungen(g, kind, saeug) {
    const ab = [], fehlt = [];
    if (!eigen) return { ab, fehlt };
    const es = eigen.stufen || {}, em = eigen.m5 || {}, ei = eigen.inkontinenz || {};
    // Nie ein Grund aus einem Feld, das im Gutachten bewertet ist: Steht 4.11/4.12 eingetragen, ist die Inkontinenz „angegeben“ (Prozesstest 13.12.2026, Fund 1)
    const inkId = { harn: '4.11', stuhl: '4.12' };
    for (const art of ['harn', 'stuhl']) if (ei[art] && !(g.inkontinenz && g.inkontinenz[art]) && g.stufen[inkId[art]] == null)
      ab.push({ typ: 'ink', id: 'ink-' + art, titel: art === 'harn' ? 'Harninkontinenz (oder Katheter, Urostoma)' : 'Stuhlinkontinenz (oder Stoma)', ist: 'nicht angegeben', soll: 'überwiegend oder vollständig inkontinent' });
    for (const k of P.KRITERIEN) {
      const e = es[k.id], gu = g.stufen[k.id];
      if (e == null) continue;
      if (k.ink && !ei[k.ink]) continue; // eigene Antwort: keine Inkontinenz → 4.11/4.12 zählen dort nicht, kein Grund
      if (saeug && k.m !== 3) continue; // Kinder bis 18 Monate: nur Bereich 3 (und 5) zählt (pflege.js, § 15 Abs. 7 SGB XI)
      if (gu == null) { if (punkteVon(k, e) > 0) fehlt.push(k); continue; }
      if (punkteVon(k, e) > punkteVon(k, gu)) ab.push({ typ: 'stufe', id: k.id, k, e, gu });
    }
    for (const [id] of P.M5A.concat(P.M5B, P.M5C)) {
      if (id === '5.K' && !kind) continue;
      // Eigene Antwort als Spanne: Abweichung nur, wenn das Gutachten unter der kleinsten passenden Häufigkeit liegt; genannt wird die Antwort selbst
      const sp = m5Spanne(id, em[id]);
      if (m5Mass(id, sp ? sp.ab : em[id]) > m5Mass(id, g.m5[id])) ab.push({ typ: 'm5', id, titel: `${id} ${M5_NAME[id][2]}`, ist: haeufigkeit(g.m5[id]), soll: sp ? sp.text : haeufigkeit(em[id]), wert: em[id] });
    }
    const e16 = em['5.16'] != null ? +em['5.16'] : es['5.16'] != null ? +es['5.16'] : null, g16 = +g.m5['5.16'] || 0;
    if (e16 != null && e16 > g16 && !pf16Offen) { const sk = P.SKALA.sel; ab.push({ typ: 'm5', id: '5.16', titel: '5.16 Diät oder ärztliche Anweisungen einhalten', ist: `„${sk.kurz[g16]}“ (${sk.stufen[g16]})`, soll: `„${sk.kurz[e16]}“ (${sk.stufen[e16]})`, wert: e16 }); }
    if (saeug && eigen.k4K && $('pf-4K').value === 'nein') ab.push({ typ: 'k4K', id: '4.K', titel: '4.K Schwere Probleme beim Essen und Trinken (Kinder bis 18 Monate)', ist: 'nein', soll: 'ja' });
    if (eigen.bedarfskonstellation && !g.bedarfskonstellation) ab.push({ typ: 'bk', id: 'bk', titel: 'Besondere Bedarfskonstellation (Arme und Beine nicht zu gebrauchen)', ist: 'nicht angegeben', soll: 'ja' });
    return { ab, fehlt };
  }
  // Höherstufung ohne Werte aus dem letzten Gutachten (Prüfrunde 8 F2, 19.12.2026, Fehlerart „eigene Antworten als Gutachten ausgegeben“): Die eigenen
  // Antworten mit Hilfebedarf stehen als Karten da, ohne Haken. Was sich verändert hat, weiß nur der Nutzer; ein Wert der letzten Begutachtung steht nie dabei.
  function eigeneOhneGutachten() {
    const leer = { stufen: {}, m5: {}, inkontinenz: { harn: true, stuhl: true }, bedarfskonstellation: true };
    const r = P.rechne(eigen), a = abweichungen(leer, r.kind, r.saeugling);
    const out = a.fehlt.map((k) => ({ typ: 'stufe', id: k.id, e: eigen.stufen[k.id] })).concat(a.ab.filter((x) => x.typ === 'm5').map((x) => Object.assign(x, { ist: OHNE_WERT })));
    if (r.saeugling && eigen.k4K) out.push({ typ: 'k4K', id: '4.K', titel: '4.K Schwere Probleme beim Essen und Trinken (Kinder bis 18 Monate)', ist: OHNE_WERT, soll: 'ja' });
    if (eigen.bedarfskonstellation) out.push({ typ: 'bk', id: 'bk', titel: 'Besondere Bedarfskonstellation (Arme und Beine nicht zu gebrauchen)', ist: OHNE_WERT, soll: 'ja' });
    return out;
  }
  const OHNE_WERT = 'nicht eingetragen';
  // Aktueller Wert des Gutachtens zu einer Text-Karte
  function textKarteIst(typ, id, g) {
    if (typ === 'ink') return g.inkontinenz && g.inkontinenz[id.slice(4)] ? 'angegeben' : 'nicht angegeben';
    if (typ === 'k4K') return $('pf-4K').value || OHNE_WERT;
    if (typ === 'bk') return g.bedarfskonstellation ? 'angegeben' : 'nicht angegeben';
    if (id === '5.16') { const sk = P.SKALA.sel, i = +g.m5['5.16'] || 0; return `„${sk.kurz[i]}“ (${sk.stufen[i]})`; }
    return haeufigkeit(g.m5[id]);
  }
  // Eigene Einschätzung neben dem Gutachten: Punkte je Bereich (gewichtet nach Anlage 2 zu § 15 SGB XI, gerechnet von pflege.js), Unterschied hervorgehoben.
  // Von den Bereichen 2 und 3 zählt nur der höhere (§ 15 Abs. 3 SGB XI); ein Bereich, der nicht zählt, geht mit 0 in den Unterschied ein. Keine eigenen Zahlen.
  function vergleichTabelle(g, r, box) {
    if (!eigen || !Object.keys(g.stufen).length) return;
    const re = P.rechne(eigenJetzt(g));
    const zaehlt = (x, m) => !(m === 2 || m === 3) || x.zaehlt23 === m;
    // Module 2 und 3 haben einen gemeinsamen Wert (den höheren): ein Unterschied für beide zusammen, in der Zeile, die in der eigenen Einschätzung
    // zählt. Sonst entstand eine Abweichung, nur weil im Gutachten das andere Modul zählt (Prüfrunde 8 F4, Test [pf-r8])
    const wert = (x, m) => (m === 2 || m === 3 ? x.m23 : x.module[m].gewichtet);
    const r2 = (x) => Math.round(x * 100) / 100;
    const diffText = (d) => (d > 0 ? '+' : d < 0 ? '−' : '') + zahl(Math.abs(d));
    const zelle = (x, m) => (zaehlt(x, m) ? zahl(x.module[m].gewichtet) : tA('bp.vgl.zaehltNicht', 'zählt nicht'));
    let mehr = 0;
    const zeilen = [1, 2, 3, 4, 5, 6].map((m) => {
      const mit = (m === 2 || m === 3) && re.zaehlt23 !== m, d = mit ? 0 : r2(wert(re, m) - wert(r, m));
      if (d > 0) mehr++;
      return h('tr', { class: d > 0 ? 'pv-mehr' : null, 'data-m': String(m) }, h('td', { text: P.MODUL[m].kurz }), h('td', { class: 'z', text: zelle(re, m) }), h('td', { class: 'z', text: zelle(r, m) }),
        h('td', { class: 'z' }, d > 0 ? h('strong', { text: diffText(d) }) : mit ? '–' : diffText(d)));
    });
    const dg = r2(re.gesamt - r.gesamt);
    zeilen.push(h('tr', { class: 'pv-summe' + (dg > 0 ? ' pv-mehr' : '') }, h('th', { scope: 'row', text: tA('bp.vgl.gesamt', 'Zusammen') }), h('td', { class: 'z', text: zahl(re.gesamt) }), h('td', { class: 'z', text: zahl(r.gesamt) }),
      h('td', { class: 'z' }, dg > 0 ? h('strong', { text: diffText(dg) }) : diffText(dg))));
    const pgT = (x) => (x.pg ? tA('bp.vgl.pg', 'Pflegegrad {pg}', { pg: x.pg }) : tA('bp.vgl.kein', 'kein Pflegegrad'));
    const kurz = mehr ? tA('bp.vgl.mehr', 'In {n} von 6 Bereichen gibt das Gutachten weniger Punkte als deine Einschätzung (fett markiert).', { n: mehr }) : tA('bp.vgl.keinMehr', 'In keinem Bereich gibt das Gutachten weniger Punkte als deine Einschätzung.');
    const titel = tA('bp.vgl.h', 'Vergleich mit deiner Einschätzung');
    box.append(h('section', { class: 'pv-vergleich', id: 'pf-vgl', 'aria-labelledby': 'pf-vgl-h' }, h('h3', { id: 'pf-vgl-h', text: titel }),
      h('p', { id: 'pf-vgl-satz', text: tA('bp.vgl.satz', 'Deine Einschätzung: {e}. Gutachten: {g}.', { e: pgT(re), g: pgT(r) }) + ' ' + kurz }),
      h('div', { class: 'tablewrap', tabindex: '0', role: 'region', 'aria-label': titel }, h('table', { class: 'modtab' },
        h('thead', {}, h('tr', {}, h('th', { text: tA('bp.vgl.bereich', 'Bereich') }), h('th', { class: 'z', text: tA('bp.vgl.eigen', 'Deine Punkte') }), h('th', { class: 'z', text: tA('bp.vgl.gutachten', 'Gutachten') }), h('th', { class: 'z', text: tA('bp.vgl.diff', 'Unterschied') }))),
        h('tbody', {}, zeilen))),
      h('p', { class: 'small muted', text: tA('bp.vgl.klein', 'Punkte nach Gewichtung, wie die Pflegekasse rechnet (§ 15 SGB XI). Plus heißt: Deine Einschätzung gibt dort mehr Punkte. Darunter steht, bei welchen Fragen genau.') })));
  }
  // Für den Widerspruch: Module, in denen das Gutachten weniger gewichtete Punkte gibt als die eigene Einschätzung (gleiche Rechnung wie
  // vergleichTabelle: pflege.js, § 15 SGB XI mit Anlage 2; von den Modulen 2 und 3 zählt nur der höhere). null: kein Modul niedriger.
  function modulAbweichung(g, r) {
    const re = P.rechne(eigenJetzt(g)), z2 = (x) => zahl(Math.round(x * 100) / 100);
    // Module 2 und 3 als ein gemeinsamer Wert, wie in vergleichTabelle (Prüfrunde 8 F4)
    const wert = (x, m) => (m === 2 ? x.m23 : x.module[m].gewichtet);
    const module = [1, 2, 4, 5, 6].filter((m) => wert(re, m) - wert(r, m) > 1e-9).map((m) => ({ modul: m === 2 ? '2 und 3' : m, name: m === 2 ? 'gemeinsamer Wert, der höhere zählt' : P.MODUL[m].name, gutachten: z2(wert(r, m)), eigen: z2(wert(re, m)) }));
    return module.length ? { module, gesamt: { gutachten: z2(r.gesamt), eigen: z2(re.gesamt) } } : null;
  }
  function zeigeVergleich(g, r) {
    const info = $('pf-ab-info'); if (!info) return;
    info.replaceChildren();
    const eingetragen = Object.keys(g.stufen).length > 0;
    if (!eigen && pfFremd()) { // anderer Fall: kein Vergleich, Hinweis steht oben (pfFremdZeigen)
    } else if (!eigen) {
      const start = window.SoLoPflegeStart;
      info.append(h('div', { class: 'opt' }, h('p', { text: 'Noch keine eigene Einschätzung. Mach sie in etwa 10 bis 15 Minuten (Fragen in einfacher Sprache). Danach zeigt SoLo hier von selbst jede Bewertung, die im Gutachten niedriger ist.' }),
        start ? h('div', { class: 'btns' }, h('button', { type: 'button', class: 'btn primary', id: 'pf-eigen-start', onclick: () => start() }, 'Pflegegrad selbst einschätzen')) : null));
    } else {
      const re = P.rechne(eigenJetzt(eingetragen ? g : null)), { ab, fehlt } = abweichungen(g, r.kind, r.saeugling);
      const satz = [`Deine Einschätzung: ${re.pg ? 'Pflegegrad ' + re.pg : 'kein Pflegegrad'} (${zahl(re.gesamt)} Punkte).`];
      if (eingetragen) satz.push(`Gutachten: ${r.pg ? 'Pflegegrad ' + r.pg : 'kein Pflegegrad'} (${zahl(r.gesamt)} Punkte).`);
      satz.push(!eingetragen ? 'Trage oben die Bewertungen aus dem Gutachten ein oder scanne es, dann erscheinen die Abweichungen hier.' : ab.length ? `Bei ${ab.length} ${ab.length === 1 ? 'Frage' : 'Fragen'} ist das Gutachten niedriger als deine Einschätzung.` : 'Bei keiner Frage ist das Gutachten niedriger als deine Einschätzung.');
      info.append(h('p', { id: 'pf-vergleich', text: satz.join(' ') }));
      const m5Leer = !Object.entries(g.m5).some(([id, v]) => (id === '5.16' ? +v > 0 : m5Mass(id, v) > 0));
      if (eingetragen && m5Leer && ab.some((x) => x.typ === 'm5')) info.append(h('p', { class: 'small muted', id: 'pf-m5-leer', text: 'Bereich 5 (Umgang mit Krankheit und Behandlung) ist aus dem Gutachten noch leer. Steht dort wirklich keine Hilfe? Sonst trage die Häufigkeiten oben ein, damit der Vergleich stimmt.' }));
      if (eingetragen && fehlt.length) info.append(h('p', { class: 'small muted', text: `${fehlt.length} ${fehlt.length === 1 ? 'Bewertung fehlt' : 'Bewertungen fehlen'} noch aus dem Gutachten (zum Beispiel „${fehlt[0].leicht}“). Trage sie oben ein, sonst kann SoLo dort nicht vergleichen.` }));
      const hochOhne = !eingetragen && pfArt() === 'hoeher';
      if (hochOhne) info.append(h('p', { class: 'note', id: 'pf-hoch-ohne', 'data-t': 'pf.r8.hochOhne', text: tA('pf.r8.hochOhne', 'Aus dem letzten Gutachten ist noch nichts eingetragen. Unten stehen die Antworten aus der eigenen Einschätzung. Bitte nur ankreuzen, was seit der letzten Begutachtung schlimmer geworden ist.') }));
      const liste = $('pf-wid-liste'), soll = hochOhne ? eigeneOhneGutachten() : eingetragen ? ab : null, leerText = (z) => !z.querySelector('textarea').value.trim();
      // Karten aus dem jeweils anderen Zustand (ohne Gutachten, ohne Haken und Text) verschwinden
      for (const z of [...liste.children]) if (z.dataset.ohne === '1' && !hochOhne && leerText(z)) z.remove();
      if (soll) {
        const ids = new Set(soll.map((x) => x.id));
        // Automatische Karten, die nicht mehr abweichen und leer sind, verschwinden; ausgefüllte bleiben stehen
        for (const z of [...liste.children]) if (z.dataset.auto === '1' && !ids.has(z.dataset.id) && leerText(z)) z.remove();
        for (const x of soll) {
          const vorher = liste.children.length; if (x.typ === 'stufe') fuegeWiderspruchHinzu(x.id, x.e, true); else fuegeTextKarte(x);
          if (hochOhne && liste.children.length > vorher) { const z = liste.lastElementChild; z.dataset.ohne = '1'; z.querySelector('.pw-mit').checked = false; }
        }
        // Eigene Einschätzung geändert: Auswahl der Karte folgt ihr (eine eigene Änderung an der Karte bleibt, solange die Einschätzung gleich ist;
        // Nachprüfung #402, Fund 4: sonst stand die alte Antwort als „heute“ bzw. „tatsächlich“ im Schreiben)
        for (const z of liste.children) { const e = !z.dataset.typ && eigen.stufen ? eigen.stufen[z.dataset.id] : null; if (z.dataset.eigen != null && e != null && String(e) !== z.dataset.eigen) { const sel = z.querySelectorAll('select'); sel[sel.length - 1].value = String(e); z.dataset.eigen = String(e); } }
        // Häufigkeits-, Inkontinenz- und weitere Text-Karten: aktueller Wert. Weicht eine mit eigenem Text nicht mehr ab, bleibt sie stehen, zählt aber
        // nicht mehr als Abweichung (Nachprüfung #402, Fund 1: sonst stand der alte Wert „keine Hilfe“ im Schreiben)
        for (const z of liste.children) if (z.dataset.typ) {
          const x = soll.find((y) => y.id === z.dataset.id); z.dataset.gilt = x ? '1' : '0';
          if (x) { z.dataset.soll = x.soll; z.querySelector('.pw-soll').textContent = 'Deine Einschätzung: ' + x.soll; }
        }
      }
    }
    // Wert des Gutachtens auf den Text-Karten immer frisch, auch ohne eigene Einschätzung
    for (const z of $('pf-wid-liste').children) if (z.dataset.typ) { z.dataset.ist = eingetragen ? textKarteIst(z.dataset.typ, z.dataset.id, g) : OHNE_WERT; z.querySelector('.pw-ist').textContent = 'Im Gutachten: ' + z.dataset.ist; }
    // Text der Karten aktualisieren (Gutachten-Wert kann sich geändert haben)
    pfWidAuf(); pfKartenIst(g);
  }
  function pfKartenIst(g) {
    for (const z of $('pf-wid-liste').children) { if (z.dataset.typ) continue; const k = P.kriterium(z.dataset.id), el = z.querySelector('.pw-ist'); if (k && el) { const gu = g.stufen[k.id]; el.textContent = 'Im Gutachten: ' + (gu == null ? 'nicht eingetragen' : `„${P.SKALA[k.s].kurz[gu]}“ (${P.SKALA[k.s].stufen[gu]})`); } }
  }
  let pwn = 0;
  // Karte für Inkontinenz und Bereich 5 (Häufigkeiten): Werte stehen als Text, die eigene Angabe ändert man in der Einschätzung
  function fuegeTextKarte(x) {
    const liste = $('pf-wid-liste');
    if (liste.querySelector(`[data-id="${x.id}"]`)) return;
    const n = ++pwn;
    const zeile = h('div', { class: 'opt pw', 'data-id': x.id, 'data-auto': '1', 'data-typ': x.typ, 'data-titel': x.titel, 'data-ist': x.ist, 'data-soll': x.soll });
    const mit = h('input', { type: 'checkbox', id: `pw-m-${n}`, class: 'pw-mit', checked: true });
    zeile.append(h('strong', { text: x.titel }), h('p', { class: 'small pw-ist', text: 'Im Gutachten: ' + x.ist }), h('p', { class: 'pw-soll', text: 'Deine Einschätzung: ' + x.soll }),
      h('label', { for: `pw-a-${n}`, text: 'Wie ist es im Alltag wirklich? (in eigenen Worten)' }), h('textarea', { id: `pw-a-${n}`, rows: '3', placeholder: x.typ === 'm5' ? 'z. B. „Morgens, mittags und abends müssen wir die Tabletten richten und geben, allein vergisst sie sie.“' : 'z. B. „Sie schafft es nachts nicht mehr rechtzeitig zur Toilette und braucht Einlagen.“' }),
      h('label', { class: 'check' }, mit, h('span', { class: 'pw-mit-t', text: pfAufnehmen() })));
    liste.append(zeile);
  }
  // Eine Karte: Bewertung (bei „selbst hinzufügen“ wählbar), wie es tatsächlich ist, Beschreibung aus dem Alltag, Haken „aufnehmen“
  // laden (gespeicherter Fall, pfLaden): Karte genau so wieder aufbauen, auch wenn es die Bewertung schon gibt (sonst ginge ihr Text verloren).
  // Bewertung mit festem Titel: automatische Karten und solche, die in der Auswahl nicht vorkommen (4.13, Sonde) – nie steht dafür die erste
  // Bewertung der Auswahl da (Fehlerart „erfundener Grund“, Prüfung PR #421, Funde 1 und 3, Test [pf-karten])
  function fuegeWiderspruchHinzu(id, soll, auto, laden) {
    const liste = $('pf-wid-liste');
    if (id && !laden && liste.querySelector(`[data-id="${id}"]`)) return;
    const fest = !!id && (auto || !!(laden && laden.fest) || P.kriterium(id).s === 'sonde');
    const n = ++pwn;
    const zeile = h('div', { class: 'opt pw', 'data-id': id || '', 'data-auto': auto ? '1' : '', 'data-eigen': auto && soll != null ? String(soll) : null });
    const sollSel = h('select', { id: `pw-s-${n}` });
    const fuellen = (kid, wert) => { const k = P.kriterium(kid); sollSel.replaceChildren(...P.SKALA[k.s].kurz.map((s, i) => h('option', { value: i, text: `${s.charAt(0).toUpperCase() + s.slice(1)} (${P.SKALA[k.s].stufen[i]})`, selected: wert != null && i === wert }))); };
    let kopf;
    if (fest) {
      const k = P.kriterium(id);
      kopf = h('div', {}, h('strong', { text: `${k.id} ${k.leicht}` }), h('p', { class: 'small pw-ist' }));
      fuellen(id, soll);
    } else {
      const wahl = h('select', { id: `pw-k-${n}` }, P.KRITERIEN.filter((k) => k.s !== 'sonde').map((k) => h('option', { value: k.id, text: `${k.id} ${k.leicht}`, selected: k.id === id })));
      wahl.addEventListener('change', () => { zeile.dataset.id = wahl.value; fuellen(wahl.value, null); });
      fuellen(wahl.value, soll); zeile.dataset.id = wahl.value;
      kopf = h('div', {}, h('label', { for: `pw-k-${n}`, text: 'Bewertung' }), wahl, h('p', { class: 'small pw-ist' }));
    }
    const mit = h('input', { type: 'checkbox', id: `pw-m-${n}`, class: 'pw-mit', checked: true });
    const alltag = h('textarea', { id: `pw-a-${n}`, rows: '3', placeholder: 'z. B. „Sie kann nicht allein in die Dusche steigen und braucht jedes Mal Hilfe beim Abtrocknen.“' });
    zeile.append(...[kopf,
      h('label', { for: `pw-s-${n}`, text: auto || (laden && laden.fest) ? 'Deine Einschätzung: so ist es wirklich' : 'So ist es wirklich' }), sollSel,
      h('label', { for: `pw-a-${n}`, text: 'Wie ist es im Alltag wirklich? (in eigenen Worten)' }), alltag,
      h('label', { class: 'check' }, mit, h('span', { class: 'pw-mit-t', text: pfAufnehmen() })),
      auto || (laden && laden.fest) ? null : h('div', { class: 'btns' }, h('button', { type: 'button', class: 'btn', onclick: () => zeile.remove() }, 'Entfernen'))].filter(Boolean));
    liste.append(zeile); pfWidAuf();
  }
  const pfArt = () => ($('pf-art-h').checked ? 'hoeher' : 'widerspruch');
  // Widerspruch Pflege: Frist nach dem Datum des Bescheids vorbei → Kasten mit Überprüfung (wie bei den Bescheiden oben)
  function pfVorbei() {
    pfErsetzenWeg(); // offene Frage gehört zu den alten Angaben; bei „privat“ gibt es gar kein Schreiben (Prüfung #406)
    const box = $('pf-vorbei'); if (!box || !$('pf-zugang-box')) return;
    box.replaceChildren();
    // Widerspruchsbescheid der Pflegekasse: kein neuer Widerspruch, nur die Klage (§ 87 SGG, § 78 SGG; gesetze-im-internet.de, Abruf 05.12.2026).
    // Kein Klageschreiben, keine Zusage: Hinweis auf Beratung und Rechtsantragstelle (§ 90 SGG). Höherstufung bleibt möglich (neuer Antrag).
    if (unterartStand.pf === 'wsb' && pfArt() !== 'hoeher') {
      $('pf-zugang-box').hidden = true; widKnopf('pf', false);
      box.append(h('div', { class: 'warn pp-wsb-pf', role: 'note' }, h('p', { class: 'pp-wsb', text: tA('bp.wsb.t', WSB_TEXT) }), h('p', { class: 'pp-wsb-hilfe', text: tA('bp.wsb.hilfe', WSB_HILFE) })));
      return;
    }
    // Private Pflegeversicherung (Medicproof): keine Widerspruchsfrist, kein Überprüfungsantrag nach § 44 SGB X (kein Verwaltungsakt)
    if (pfPrivatBrief && pfArt() !== 'hoeher') {
      $('pf-zugang-box').hidden = true; widKnopf('pf', false);
      $('pf-wid-mach').hidden = true; // ein Schreiben von vorher nimmt pfWidPruefen weg; kein Widerspruch an eine Pflegekasse (Fund 2, 13.12.2026)
      box.append(h('div', { class: 'note pp-pv', role: 'note' }, h('p', { text: tA('bp.pv.t', PV_TEXT) })));
      return;
    }
    if (wsbFrage.pf === true && pfArt() !== 'hoeher') { $('pf-zugang-box').hidden = true; widKnopf('pf', false); box.append(wsbFrageBox('pf', pfVorbei)); return; }
    const d = $('pf-datum').value, an = pfArt() !== 'hoeher' && isoGut(d) && Fristen.widerspruch({ datum: d }).fristende < heute();
    $('pf-zugang-box').hidden = !an;
    const f = an ? widFrist('pf', d) : null, vorbei = !!f && f.fristende < heute();
    widKnopf('pf', vorbei);
    if (vorbei) box.append(vorbeiBox('pf', f.fristende));
  }
  // Vertriebsreife-Prüfung Pflege 13.12.2026: Fund 1 „Wer schreibt?“ (Angehörige mit Vollmacht oder Betreuung), Fund 2 „gesetzlich oder privat?“
  // auch ohne Scan. Privat gilt dasselbe wie beim erkannten Brief einer privaten Pflegeversicherung (pfPrivatBrief, PV_TEXT).
  const pfVertretung = () => !!$('pf-wer-v') && $('pf-wer-v').checked;
  const pfVersPrivat = () => !!$('pf-vers-p') && $('pf-vers-p').checked;
  let pfVersScan = false; // „privat“ stammt aus einem gelesenen Brief, nicht aus der eigenen Wahl
  const PF_VOLLMACHT = 'Leg eine Kopie der Vollmacht oder des Betreuerausweises bei. Hast du die Kopie gerade nicht, schick den Brief trotzdem rechtzeitig ab und reiche sie nach.';
  function zeigePfWer() { if ($('pf-gepflegt-box')) $('pf-gepflegt-box').hidden = !pfVertretung(); }
  function zeigePfArt() {
    pfVorbei();
    if ($('pf-kasse-label')) $('pf-kasse-label').textContent = pfPrivatBrief ? 'Versicherungsunternehmen' : 'Pflegekasse';
    const hoch = pfArt() === 'hoeher';
    $('pf-ab-h').textContent = hoch ? 'Wo es schlimmer geworden ist' : 'Wo du es anders einschätzt als das Gutachten';
    const privat = pfPrivat();
    $('pf-art-text').textContent = privat
      ? (hoch ? 'Beschreibe bei jeder Bewertung, was sich seit der letzten Begutachtung verändert hat und seit wann. Das steht nicht im Antrag, sondern in der Liste für die Beratung.' : 'Beschreibe bei jeder Bewertung in eigenen Worten, wie es im Alltag wirklich ist. Das steht nicht im Widerspruch, sondern in der Liste für die Beratung.') // Sie-Form: src/lang/sie/brief/brief.json
      : hoch ? 'Beschreibe bei jeder Bewertung, was sich seit der letzten Begutachtung verändert hat und seit wann. Nur was stimmt, gehört hinein.' : 'Beschreibe bei jeder Bewertung in eigenen Worten, wie es im Alltag wirklich ist. Nur was stimmt, gehört hinein.';
    if ($('pf-ber-mach')) $('pf-ber-mach').hidden = !privat;
    if (!privat) berWeg('pf');
    for (const e of document.querySelectorAll('#pf-wid-liste .pw-mit-t')) e.textContent = pfAufnehmen();
    $('pf-datum-label').textContent = hoch ? 'Datum der letzten Begutachtung' : 'Datum des Bescheids';
    pfWidPruefen(); pfAnsicht();
  }
  // Gesamtpunkte, die im Gutachten stehen (gelesen), weichen von der Rechnung mit den eingetragenen Einzelbewertungen ab: für das Profi-Schreiben
  // Nur wenn alle Einzelbewertungen eingetragen und bestätigt sind (Fable-Rechtsprüfung 13.12.2026, Fehlerart „erfundener Grund“): keine gelb
  // markierten (ungeprüften) Werte, keine Lücke des Einlesens, Bereich 5 geprüft, jede zählende Bewertung ausgefüllt (Kinder bis 18 Monate: nur
  // Bereich 3; die Ausnahme steht in den Begutachtungs-Richtlinien, Punktgrenzen § 15 Abs. 7 SGB XI, https://www.gesetze-im-internet.de/sgb_11/__15.html, abgerufen 13.12.2026).
  function pfAlleBestaetigt(r) {
    if (erkOffen.pf || !pfM5Ok || pf16Offen || pfLuecken(r).length) return false;
    return P.KRITERIEN.every((k) => (r.saeugling && k.m !== 3) || ($('pf-' + k.id) && $('pf-' + k.id).value !== ''));
  }
  function pfGesamtAnders(r) {
    if (!pfImport || pfImport.gesamt == null || Math.abs(pfImport.gesamt - r.gesamt) < 0.005) return {};
    if (!pfAlleBestaetigt(r)) return {};
    return { gesamtGutachten: zahl(pfImport.gesamt), gesamtBerechnet: zahl(Math.round(r.gesamt * 100) / 100) };
  }
  // Je Vorgang gibt es einen Platz für den Pflege-Widerspruch und einen für die Höherstufung. Gehört das gespeicherte Schreiben einer anderen Person,
  // fragt SoLo, bevor das neue es ersetzt (Entscheidung David 20.12.2026, Test [pf-r8] Teil 12). Verglichen werden die beiden Schreiben selbst, das geht
  // auch nach Neustart und in übernommenen Vorgängen. Im Zweifel fragen: Eine Frage zu viel schadet nicht, ein verlorenes Schreiben schon (Prüfung #406).
  function pfSchreibenPerson(t) {
    const x = String(t || ''), kopf = x.split('Sehr geehrte')[0], f = (re, q) => { const m = re.exec(q); return m && !/^\[/.test(m[1]) ? m[1].trim() : ''; };
    const vertreten = /^Versicherte Person: /m.test(kopf), unter = x.trim().split('\n').pop(); // ohne Vertretung: letzte Zeile = Unterschrift
    return { nr: pfNorm(f(/^Versichertennummer: (.+)$/m, kopf)), vertreten, person: f(/^Versicherte Person: (.+)$/m, kopf),
      unter: vertreten || /^[[_]/.test(unter) ? '' : unter, kasse: pfNorm(f(/^(.+)$/m, x.split('\n\n')[1] || '')),
      datum: f(/^(?:Widerspruch|Antrag auf Überprüfung).* vom (\d\d\.\d\d\.\d{4})/m, kopf) || f(/Begutachtung (?:vom|war am) (\d\d\.\d\d\.\d{4})/, x) };
  }
  // „Erna Muster“ und „Erna Muster, geb. 01.02.1944“ sind gleich; auch in kyrillischer oder arabischer Schrift
  function pfNameGleich(a, b) {
    const w = (n) => n.toLowerCase().split(/[\s,;.()]+/).filter(Boolean), [k, l] = [w(a), w(b)].sort((x, y) => x.length - y.length);
    return k.every((x) => l.includes(x));
  }
  function pfErsetztAnderen(neu, art) {
    const alt = window.SoloMehr && window.SoloMehr.schreibenText ? window.SoloMehr.schreibenText(art) : '';
    if (!alt) return false;
    const a = pfSchreibenPerson(alt), b = pfSchreibenPerson(neu), tag = !!a.datum && a.datum === b.datum;
    const nr = (x) => { let k = 'n:' + x; while (pfGleich[k]) k = pfGleich[k]; return k; }; // „Es ist dieselbe Person“ gilt auch hier
    const nrAnders = !!a.nr && !!b.nr && nr(a.nr) !== nr(b.nr);
    if (a.person && b.person) return !pfNameGleich(a.person, b.person) || (nrAnders && !tag); // gleicher Name und Bescheid: Nummer nur berichtigt
    const fuerMich = a.vertreten && !b.vertreten; // erst im Namen einer anderen Person, jetzt für sich selbst
    if (a.nr && b.nr) return nrAnders || (fuerMich && !tag);
    if (!a.vertreten && b.vertreten && tag) return false; // „Im Namen von …“ beim gleichen Bescheid nachgetragen (Test [reife-vollmacht])
    const x = a.person || a.unter, y = b.person || b.unter;
    if (x && y && !pfNameGleich(x, y)) return true;
    if ((a.datum && b.datum && !tag) || (a.kasse && b.kasse && !a.kasse.includes(b.kasse) && !b.kasse.includes(a.kasse))) return true;
    // Keine Frage nur, wenn etwas für dieselbe Person spricht oder das alte Schreiben noch leer war; fehlende Angaben belegen nichts
    return !tag && (fuerMich || !(x && y)) && !!(a.nr || x || a.datum);
  }
  function pfErsetzenWeg() { const k = $('pf-ersetzen'); if (k) k.remove(); }
  function pfErsetzenFragen(ue) {
    pfErsetzenWeg();
    const zu = () => { pfErsetzenWeg(); $('pf-wid-mach').focus(); };
    const k = h('div', { class: 'card note', id: 'pf-ersetzen', role: 'group', 'aria-labelledby': 'pf-ersetzen-t', tabindex: '-1' },
      h('p', { id: 'pf-ersetzen-t', 'data-t': 'pf.ers.t', text: tA('pf.ers.t', 'In diesem Vorgang ist schon ein Schreiben gespeichert, vielleicht für eine andere Person. Mit „Ersetzen“ geht es verloren. Soll es bleiben? Dann „Abbrechen“ wählen und in „Mein Ordner“ einen neuen Vorgang anlegen.') }),
      h('div', { class: 'btns' },
        h('button', { type: 'button', class: 'btn', id: 'pf-ersetzen-nein', 'data-t': 'pf.ers.nein', text: tA('pf.ers.nein', 'Abbrechen'), onclick: zu }),
        h('button', { type: 'button', class: 'btn', id: 'pf-ersetzen-ja', 'data-t': 'pf.ers.ja', text: tA('pf.ers.ja', 'Ersetzen'), onclick: () => { zu(); machePflegeWiderspruch({ ue, ersetzen: true }); } })));
    $('pf-frist').insertAdjacentElement('beforebegin', k); k.focus();
  }
  // Zweites Schreiben derselben Art (Jobcenter, Sozialamt, Wohngeld, Kinderzuschlag) ersetzt das gespeicherte nicht ohne Nachfrage, wenn es zu einem anderen
  // Bescheid (Datum, Nummer) oder einer anderen Person (Name) gehört; wie bei der Pflege seit #406 (Paket 1, Punkt 10, Test [p1-ersetzen])
  function widKopf(t) {
    const z = String(t || '').split('\n'), d = String(t || '').match(/^(?:Widerspruch gegen den|Antrag auf Überprüfung nach § 44 SGB X:) .*? vom (\d{2}\.\d{2}\.\d{4})/m);
    const nr = String(t || '').match(/^(?:Nummer der Bedarfsgemeinschaft \/ Aktenzeichen|Aktenzeichen|Wohngeldnummer \/ Aktenzeichen|Kindergeldnummer): (.+)$/m);
    return { datum: d ? d[1] : '', nr: nr ? nr[1].replace(/\s+/g, '').toLowerCase() : '', name: /^\[/.test(z[0] || '') ? '' : (z[0] || '').trim().toLowerCase() };
  }
  function widErsetztAnderen(p, neu) {
    // Brief einer anderen Person offen: Das Schreiben wird gar nicht im Vorgang gespeichert (fremd), es ersetzt nichts
    const alt = !fremd[p] && window.SoloMehr && window.SoloMehr.schreibenText ? window.SoloMehr.schreibenText(p) : '';
    if (!alt || alt === neu) return false;
    const a = widKopf(alt), b = widKopf(neu), anders = (x, y) => !!x && !!y && x !== y;
    // Gleiche Nummer: derselbe Fall, ein anderes Datum ist eine Berichtigung (wie bei der Pflege); ohne Nummer entscheidet auch das Datum
    return anders(a.nr, b.nr) || anders(a.name, b.name) || (!(a.nr && a.nr === b.nr) && anders(a.datum, b.datum));
  }
  function widErsetzenWeg(p) { const k = $(p + '-ersetzen'); if (k) k.remove(); }
  function widErsetzenFragen(p, opt) {
    widErsetzenWeg(p);
    const zu = () => { widErsetzenWeg(p); $(p + '-wid-mach').focus(); };
    const k = h('div', { class: 'card note', id: p + '-ersetzen', role: 'group', 'aria-labelledby': p + '-ersetzen-t', tabindex: '-1' },
      h('p', { id: p + '-ersetzen-t', 'data-t': 'pf.ers.t', text: tA('pf.ers.t', 'In diesem Vorgang ist schon ein Schreiben gespeichert, vielleicht für eine andere Person. Mit „Ersetzen“ geht es verloren. Soll es bleiben? Dann „Abbrechen“ wählen und in „Mein Ordner“ einen neuen Vorgang anlegen.') }),
      h('div', { class: 'btns' },
        h('button', { type: 'button', class: 'btn', id: p + '-ersetzen-nein', 'data-t': 'pf.ers.nein', text: tA('pf.ers.nein', 'Abbrechen'), onclick: zu }),
        h('button', { type: 'button', class: 'btn', id: p + '-ersetzen-ja', 'data-t': 'pf.ers.ja', text: tA('pf.ers.ja', 'Ersetzen'), onclick: () => { zu(); ({ bs: macheBescheidWiderspruch, ga: macheGSAWiderspruch, wg: macheWGWiderspruch, kz: macheKiZWiderspruch })[p](Object.assign({}, opt || {}, { ersetzen: true })); } })));
    $(p + '-frist').insertAdjacentElement('beforebegin', k); k.focus();
  }
  // true: Frage gestellt, Schreiben nicht erzeugt
  const widFrage = (p, t, opt) => { if (!(opt && opt.ersetzen === true) && widErsetztAnderen(p, t)) { widErsetzenFragen(p, opt); return true; } widErsetzenWeg(p); return false; };
  function machePflegeWiderspruch(opt) {
    if (erkOffen.pf) { $('pf-frist').textContent = erkWarte(); return; }
    pfWidPruefen(); // vor der Frage zum Ersetzen, sonst nähme die Prüfung danach die neue Frage oder das neue Schreiben weg
    const g = lesePflege(), r = P.rechne(g), hoch = pfArt() === 'hoeher';
    // Gutachten unvollständig (Lücke beim Einlesen oder von Hand, Bereich 5 ungeprüft): keine Begründung aus Punkten, nur fristwahrend (Fund C)
    // Ganz ohne Gutachten-Werte: selbst hinzugefügte Punkte bleiben, aber ohne „im Gutachten …“ und ohne berechneten Pflegegrad (Prüfrunde 8 F3)
    const luecke = !pfEingetragen(g) || pfRechtOffen(g) || pf4KFehlt(r, g) || pfLuecken(r, g).length > 0 || !!(pfImport && !pfM5Ok), unvollstaendig = !hoch && luecke && pfEingetragen(g);
    const gewaehlt = unvollstaendig ? [] : [...$('pf-wid-liste').children].filter((z) => z.querySelector('.pw-mit').checked && z.dataset.id);
    const textKarten = gewaehlt.filter((z) => z.dataset.typ && z.dataset.gilt !== '0'); // nur, was jetzt noch abweicht
    const auswahl = gewaehlt.filter((z) => !z.dataset.typ).map((z) => { const id = z.dataset.id, sel = z.querySelectorAll('select'); return { id, stufeIst: g.stufen[id] == null ? null : +g.stufen[id], stufeSoll: +sel[sel.length - 1].value, alltag: z.querySelector('textarea').value }; }).filter((x) => { const k = P.kriterium(x.id); return punkteVon(k, x.stufeSoll) > punkteVon(k, x.stufeIst); }); // nach Punkten (4.13: „teilweise“ zählt mehr als „vollständig“)
    const neu = Object.assign({}, g, { stufen: Object.assign({}, g.stufen), m5: Object.assign({}, g.m5), inkontinenz: Object.assign({}, g.inkontinenz) }); auswahl.forEach((x) => { neu.stufen[x.id] = x.stufeSoll; });
    for (const z of textKarten) {
      if (z.dataset.typ === 'ink') neu.inkontinenz[z.dataset.id.slice(4)] = true;
      else if (z.dataset.typ === 'k4K') neu.k4K = true;
      else if (z.dataset.typ === 'bk') neu.bedarfskonstellation = true;
      else if (eigen && eigen.m5 && z.dataset.id !== '5.16') neu.m5[z.dataset.id] = eigen.m5[z.dataset.id];
      else if (eigen && z.dataset.id === '5.16') neu.m5['5.16'] = eigen.m5 && eigen.m5['5.16'] != null ? eigen.m5['5.16'] : eigen.stufen['5.16'];
    }
    const zusatz = textKarten.map((z) => { const a = z.querySelector('textarea').value.trim(); return hoch ? `${z.dataset.titel}: ${z.dataset.ist === OHNE_WERT ? '' : `bei der letzten Begutachtung ${z.dataset.ist}, `}heute ${z.dataset.soll}. ${a || '[Bitte beschreiben, was sich verändert hat und seit wann.]'}` : `${z.dataset.titel}: ${z.dataset.ist === OHNE_WERT ? '' : `im Gutachten ${z.dataset.ist}, `}tatsächlich ${z.dataset.soll}. ${a || '[Bitte beschreiben, wie es im Alltag wirklich ist.]'}`; });
    if (hoch) neu.recht27 = pf27(); // Höherstufung ist ein neuer Antrag: ab 2027 neue Punktgrenzen
    // ohne Pflegegrad aus dem Bescheid gilt die Rechnung nur bei vollständigem Gutachten, sonst „…“ im Schreiben
    const ziel = P.rechne(neu).pg, ist = r.bescheid ? r.bescheid.pg : luecke ? null : r.pg, privat = pfPrivat();
    const absender = { name: $('pf-name').value.trim(), strasse: $('pf-anschrift').value.trim(), ort: $('pf-ort').value.trim() }, stelle = { name: $('pf-kasse').value.trim() };
    const vertreten = pfVertretung() ? { person: $('pf-gepflegt').value.trim() } : null; // Brief „im Namen von …“, Anlage Vollmacht
    const mod = !hoch && !unvollstaendig && eigen && Object.keys(g.stufen).length ? modulAbweichung(g, r) : null;
    // Privatansicht der Pflege-Variante (pfPrivat): Widerspruch nur fristwahrend, Höherstufung als reiner Antrag; keine Punkte, kein Ziel-Pflegegrad
    const t = privat
      ? (hoch ? Widerspruch.hoeherstufung({ absender, vertreten, stelle, zeichen: $('pf-vnr').value.trim(), heute: heute(), pgJetzt: ist, seit: $('pf-datum').value, nurAntrag: true })
        : Widerspruch.text(Object.assign({ art: 'pflege', absender, vertreten, stelle, bescheidDatum: $('pf-datum').value, zeichen: $('pf-vnr').value.trim(), heute: heute(), punkte: [], fristwahrend: true }, widArt('pf', $('pf-datum').value, opt))))
      : hoch
      ? Widerspruch.hoeherstufung({ absender, vertreten, stelle, zeichen: $('pf-vnr').value.trim(), heute: heute(), pgJetzt: ist, seit: $('pf-datum').value, punkte: Widerspruch.punkteHoeher(auswahl, P).concat(zusatz), arzt: true })
      : Widerspruch.text(Object.assign({ art: 'pflege', absender, vertreten, stelle, bescheidDatum: $('pf-datum').value, zeichen: $('pf-vnr').value.trim(), heute: heute(), pflege: Object.assign({ pgBescheid: ist, pgZiel: !unvollstaendig && ist != null && ziel > ist ? ziel : null }, mod || {}, pfGesamtAnders(r)), punkte: Widerspruch.punktePflege(auswahl, P).concat(zusatz), akteneinsicht: true }, widArt('pf', $('pf-datum').value, opt)));
    if (!(opt && opt.ersetzen === true) && pfErsetztAnderen(t, hoch ? 'pfh' : 'pf')) { pfErsetzenFragen(opt && opt.ue === true); return; }
    pfErsetzenWeg();
    $('pf-wid-text').value = t; $('pf-wid-text').dataset.art = hoch ? 'hoeher' : 'widerspruch'; $('pf-wid-text').hidden = false; $('pf-wid-copy').hidden = false; pfVeraltet = false; pfMerk = { stand: pfWidStand(), text: t };
    let info = hoch ? 'Keine Frist. Mehr Geld gibt es ab dem Monat, in dem der Antrag bei der Pflegekasse eingeht. Deshalb bald abschicken.' : $('pf-datum').value ? fristText($('pf-datum').value, 'pf') : 'Tipp: Datum des Bescheids eintragen, dann zeigt SoLo die Frist.';
    if (privat) {
      const d = $('pf-datum').value;
      info = hoch ? info + ' Dieser Antrag hat keine Begründung. Die Pflegekasse lässt neu begutachten. Was sich verändert hat, steht in der Liste für die Beratung.'
        : d && fristVorbei('pf', d) ? fristText(d, 'pf') + ' ' + tA('pb.ue.t', 'Dieses Schreiben hat noch keine Begründung. Erarbeite sie mit einer Beratungsstelle und reiche sie nach. Ohne Begründung weiß die Stelle nicht, was sie prüfen soll.')
          : pbWid() + ' ' + info;
    } else if ((auswahl.length || textKarten.length) && !luecke && ziel > ist) info = `Nach deinen Angaben ergäbe die Punkte-Rechnung Pflegegrad ${ziel}. Ob das so ist, entscheidet die Pflegekasse nach einer neuen Begutachtung. ` + info;
    if (unvollstaendig && !privat) info = 'Bitte vollständig eintragen: Die Bewertungen aus dem Gutachten sind noch nicht vollständig. ' + pbWid() + ' ' + info;
    else if (!privat && !auswahl.length && !textKarten.length) info = 'Noch keine Bewertung mit höherer Stufe gewählt. ' + (hoch ? '' : pbWid() + ' ') + info; // Widerspruch dann fristwahrend (Widerspruch.text, Fund 3)
    if (!hoch && pfPrivatBrief) info = tA('bp.pv.t', PV_TEXT); // private Pflegeversicherung: kein „fristwahrend“, keine Frist
    else if (vertreten) info += ' ' + PF_VOLLMACHT; // Vollmacht bzw. Betreuerausweis in Kopie beilegen (§ 13 Abs. 1 Satz 3 SGB X)
    $('pf-frist').classList.toggle('frist', !hoch && !!$('pf-datum').value && !pfPrivatBrief); // Frist-Muster nur bei echter Frist
    $('pf-frist').textContent = info;
    merkKnopf('pf', hoch ? null : widEintrag('pk', $('pf-datum').value)); // Höherstufung: keine Frist
    if (pfStufen()) pfGeh('fertig'); else if (opt && opt.ue === true) $('pf-wid-text').scrollIntoView({ block: 'center' });
  }
  // Privatansicht der Pflege-Variante: Liste „Das sollte eine Beratung prüfen“ aus den gewählten Karten (Gutachten und eigene Angabe nebeneinander,
  // dazu die Beschreibung aus dem Alltag). Keine Punkte, kein Ziel-Pflegegrad, keine Aussage, ob das Gutachten falsch ist.
  function pfBerListe() {
    const ta = $('pf-ber-text'); if (!ta) return;
    pfWidPruefen();
    const g = lesePflege(), r = P.rechne(g), hoch = pfArt() === 'hoeher';
    const gewaehlt = [...$('pf-wid-liste').children].filter((z) => {
      if (!z.querySelector('.pw-mit').checked || !z.dataset.id || z.dataset.gilt === '0') return false;
      if (z.dataset.typ || g.stufen[z.dataset.id] == null) return true;
      const k = P.kriterium(z.dataset.id), sel = z.querySelectorAll('select'); return punkteVon(k, +sel[sel.length - 1].value) !== punkteVon(k, g.stufen[k.id]); // gleicher Wert ist keine Abweichung
    });
    const posten = gewaehlt.map((z) => {
      const alltag = z.querySelector('textarea').value.trim();
      if (z.dataset.typ) return { name: z.dataset.titel, gutachten: z.dataset.ist, eigen: z.dataset.soll, alltag };
      const k = P.kriterium(z.dataset.id), sk = P.SKALA[k.s].stufen, sel = z.querySelectorAll('select'), gu = g.stufen[k.id];
      return { name: `${k.id} ${k.name}`, gutachten: gu == null ? null : `„${sk[gu]}“`, eigen: `„${sk[+sel[sel.length - 1].value]}“`, alltag };
    });
    ta.value = Widerspruch.beratungslistePflege({ app: pfVariante() ? 'pflege' : 'solo', hoeher: hoch, datum: $('pf-datum').value, heute: heute(), pg: r.bescheid ? r.bescheid.pg : null, posten });
    pfBerMerk = pfWidStand(); $('pf-ber').hidden = false; ta.hidden = false; $('pf-ber-copy').hidden = false;
    ta.scrollIntoView({ block: 'center' });
  }
  // Knopf „Frist merken“ unter der Frist (nur in der App mit src/fristen.js; erst der Tipp speichert, nie automatisch)
  function merkKnopf(p, eintrag) {
    const alt = $(p + '-merken'); if (alt) alt.remove();
    if ($(p + '-fristbox')) return; // „Frist merken“ steht schon oben bei der Frist; kein zweiter Knopf (UX-Audit B)
    if (!eintrag || !window.FristenOrdner || !$(p + '-frist')) return;
    const k = window.FristenOrdner.knopf(() => eintrag, fristOpt(p));
    k.id = p + '-merken'; $(p + '-frist').after(k);
  }
  // Zuletzt hier gemerkte Widerspruchsfrist je Prüfung: Wird für denselben Brief noch einmal gemerkt (z. B. Datum berichtigt), ersetzt die neue Frist die alte
  // (Paket 1, Punkt 10, Test [p1-frist]). Neuer Brief oder anderer Vorgang: vergessen (briefWeg, Vorgang laden)
  const fristGemerkt = {};
  // Nur ersetzen, wenn Nummer bzw. Zeichen des Bescheids gleich geblieben sind (Datum berichtigt); andere Nummer = anderer Bescheid → eigene Frist (Prüfung PR #420)
  const fristNr = (p) => { const id = { bs: 'bs-bg', ga: 'ga-az', wg: 'wg-az', kz: 'kz-kgnr' }[p]; return id && $(id) ? $(id).value.replace(/\s+/g, '').toLowerCase() : ''; };
  // Nur eine selbst angelegte (neu) oder per „Rückgängig“ zurückgeholte Frist gilt als die dieses Bescheids. „da“ heißt: dieselbe Frist
  // stand schon im Ordner, z. B. von einem anderen Bescheid am selben Tag – sie darf beim Berichtigen des Datums nicht gelöscht werden (Test [vf-fremd])
  const fristOpt = (p) => ({ ersetze: () => (fristGemerkt[p] && fristGemerkt[p].nr === fristNr(p) ? fristGemerkt[p].id : null), danach: (r) => { if (r && (r.s === 'neu' || r.zurueck)) fristGemerkt[p] = { id: r.id, nr: fristNr(p) }; }, ersetztText: tA('pb.fri.ersetzt', 'Die vorher gemerkte Frist zu diesem Bescheid ist ersetzt.') });
  // ---------------- Widerspruchsfrist nach SoLos Rechnung vorbei ----------------
  // Rechtsprüfung docs/entwuerfe/rechtsfragen-rot.md, Frage 1 (21.11.2026; gesetze-im-internet.de, abgerufen 21.11.2026):
  // § 84 Abs. 1, §§ 66, 67 SGG; § 37 Abs. 2 SGB X; Wohngeld §§ 58, 60, 70 VwGO; § 44 SGB X; § 40 Abs. 1 SGB II; § 116a SGB XII.
  // Nie „kein Widerspruch mehr möglich“: SoLo rechnet mit dem Briefdatum (frühestes Ende). Kam der Brief später an oder fehlt die
  // Rechtsbehelfsbelehrung, läuft die Frist noch. Hauptweg dann: Überprüfung beantragen; kein „Frist merken“; Widerspruch nur als Nebenweg (hilfsweise § 44).
  const STELLE_TEIL = { jc: 'bs', sa: 'ga', wg: 'wg', fk: 'kz', pk: 'pf' };
  const TEIL_STELLE = { bs: 'jc', ga: 'sa', wg: 'wg', kz: 'fk', pf: 'pk' };
  // Nur ein Tag zwischen Briefdatum und heute zählt (Prüfrunde 9, Bescheid, Fund 6: Jahr vertippt → Frist ein Jahr zu spät). Test [r9-zugang]
  const zugangVon = (p) => {
    const z = $(p + '-zugang'); if (!z) return null;
    const d = $(p + '-datum') ? $(p + '-datum').value : '', da = isoGut(z.value), ok = da && z.value <= heute() && (!isoGut(d) || z.value >= d);
    if ($(p + '-zugang-falsch')) $(p + '-zugang-falsch').hidden = !da || ok;
    return ok ? z.value : null;
  };
  // Fristende: mit dem Tag des Zugangs, wenn er eingetragen ist und die Frist nach dem Briefdatum schon vorbei wäre
  function widFrist(p, datum) {
    if (!isoGut(datum) || (p === 'pf' && pfPrivatBrief)) return null;
    const f = Fristen.widerspruch({ datum }), z = f.fristende < heute() ? zugangVon(p) : null;
    return z ? Object.assign(Fristen.widerspruch({ zugang: z }), { zugang: z }) : f;
  }
  const fristVorbei = (p, datum) => { const f = widFrist(p, datum); return !!f && f.fristende < heute(); };
  const widEintrag = (stelle, datum) => {
    if (stelle === 'pk' && pfPrivatBrief) return null; // private Pflegeversicherung: keine Widerspruchsfrist zum Merken
    const p = STELLE_TEIL[stelle], f = p ? widFrist(p, datum) : null;
    if (!datum || (f && f.fristende < heute())) return null; // vergangene Frist nie merken
    // Widerspruchsbescheid: gemerkt wird die Klage (§ 87 SGG, § 74 VwGO), nicht ein Widerspruch
    return { art: p && unterartStand[p] === 'wsb' ? 'klage' : 'wid', stelle, basis: f && f.zugang ? { zugang: f.zugang } : { datum }, quelle: 'bescheid' };
  };
  function fristText(datum, p) {
    if (p === 'pf' && pfPrivatBrief) return tA('bp.pv.t', PV_TEXT);
    const f = p ? widFrist(p, datum) : Fristen.widerspruch({ datum });
    if (f.fristende < heute()) return tA('bp.vb.h', 'Die Frist für den Widerspruch ist nach dieser Rechnung seit dem {datum} vorbei.', { datum: de(f.fristende) }) + ' ' + tA('bp.vb.bald', 'Stell den Antrag deshalb bald.');
    return tA('bp.wid.bis', 'Widerspruch bis {datum}', { datum: de(f.fristende) }) + '.';
  }
  // Knopf „Widerspruch erstellen“: bei vorbei-Frist nur Nebenweg „Trotzdem Widerspruch schreiben“
  const widKnopfAlt = {};
  function widKnopf(p, vorbei) {
    const b = $(p + '-wid-mach'); if (!b) return;
    if (widKnopfAlt[p] == null) widKnopfAlt[p] = b.textContent;
    b.textContent = vorbei ? tA('bp.vb.wid', 'Trotzdem Widerspruch schreiben') : widKnopfAlt[p];
    b.classList.toggle('primary', !vorbei);
    // gegen einen Widerspruchsbescheid gibt es keinen Widerspruch: Knopf weg, Hinweis bp.wsb.hilfe in der Frist (Pflege: Antrag auf Höherstufung bleibt)
    b.hidden = (unterartStand[p] === 'wsb' || wsbFrage[p] === true) && !(p === 'pf' && pfArt() === 'hoeher'); // offene Frage: noch kein Schreiben
    // Prüfrunde 4, F6: gegen einen Widerspruchsbescheid gibt es keinen Widerspruch – der ganze Abschnitt „Widerspruch vorbereiten“ ist weg.
    // Es bleiben nur das Datum des Bescheids und die Frist für die Klage (bp.wsb.hilfe).
    const karte = b.closest('.card'); if (!karte) return;
    const datum = $(p + '-datum'), frist = $(p + '-frist');
    // Pflege: Hinweis bzw. Frage (pf-vorbei) und die Wahl Widerspruch/Höherstufung bleiben sichtbar, sonst gäbe es keinen Weg weiter (Zusatzrunde 9, [r9-wsb])
    const behalten = (el) => el === frist || (datum && (el === datum || el.contains(datum))) || (p === 'pf' && ['pf-vorbei', 'pf-art-w'].some((id) => $(id) && (el === $(id) || el.contains($(id)))));
    const weg = [...karte.children].flatMap((el) => (el.classList.contains('grid2') ? [...el.children] : [el])).filter((el) => !behalten(el));
    weg.forEach((el) => {
      if (b.hidden) { if (!el.hidden) { el.hidden = true; el.dataset.wsbWeg = '1'; } }
      else if (el.dataset.wsbWeg) { el.hidden = false; delete el.dataset.wsbWeg; }
    });
  }
  const ueberpruefen = (p) => ({ bs: macheBescheidWiderspruch, ga: macheGSAWiderspruch, wg: macheWGWiderspruch, kz: macheKiZWiderspruch, pf: machePflegeWiderspruch }[p]({ ue: true }));
  // Zusatz für Widerspruch.text: Überprüfungsantrag (Knopf im Kasten) oder Widerspruch mit „hilfsweise § 44 SGB X“, wenn die Frist vorbei ist
  const widArt = (p, datum, opt) => (opt && opt.ue === true ? { ueberpruefung: true } : fristVorbei(p, datum) ? { hilfsweise44: true } : {});
  function vorbeiBox(p, ende) {
    const stelle = TEIL_STELLE[p], jahr = +heute().slice(0, 4), kurz = stelle === 'jc' || stelle === 'sa';
    const zurueck = kurz ? tA('bp.vb.zurueck1', 'Höchstens für das Jahr vor dem Jahr deines Antrags. Antrag in {jahr}: frühestens ab 1. Januar {ab}.', { jahr: String(jahr), ab: String(jahr - 1) })
      : tA('bp.vb.zurueck4', 'Höchstens für 4 Jahre vor dem Jahr deines Antrags. Antrag in {jahr}: frühestens ab 1. Januar {ab}.', { jahr: String(jahr), ab: String(jahr - 4) });
    const zeit = stelle === 'wg' ? tA('bp.vb.2w', '2 Wochen') : tA('bp.vb.1m', '1 Monat');
    const beratung = !window.SoloBeratung || window.SoloBeratung.an();
    return h('div', { class: 'frist frist-vorbei', role: 'note', id: p + '-vorbei-box' },
      h('p', { class: 'frist-wann' }, h('strong', { text: tA('bp.vb.h', 'Die Frist für den Widerspruch ist nach dieser Rechnung seit dem {datum} vorbei.', { datum: de(ende) }) })),
      h('p', { 'data-t': 'bp.vb.pruef', text: tA('bp.vb.pruef', 'Prüf zuerst zwei Dinge:') }),
      h('ol', {}, h('li', { 'data-t': 'bp.vb.1', text: tA('bp.vb.1', 'Kam der Brief später bei dir an? Dann endet die Frist später. Trag oben den Tag ein, an dem er wirklich kam.') }),
        h('li', { 'data-t': 'bp.vb.2', text: tA('bp.vb.2', 'Fehlt am Ende des Bescheids der Abschnitt „Rechtsbehelfsbelehrung“ oder ist er falsch? Dann hast du ein Jahr Zeit.') })),
      // Kinderzuschlag: Rücknahme nur für die Zukunft zwingend, für die Vergangenheit Ermessen (§ 11 Abs. 5 BKGG, abweichend von § 44 Abs. 1 SGB X;
      // gesetze-im-internet.de, abgerufen 02.12.2026). Darum hier kein „muss … ändern“ und keine 4-Jahres-Aussage.
      h('p', {}, h('strong', { 'data-t': 'bp.vb.sonst', text: tA('bp.vb.sonst', 'Sonst: Beantrage eine Überprüfung.') }), ' ', stelle === 'fk' ? h('span', { 'data-t': 'bp.vb.kiz', text: tA('bp.vb.kiz', 'Beim Kinderzuschlag gilt eine eigene Regel: Ist der Bescheid falsch, muss die Familienkasse ihn nur für die Zukunft ändern. Ob sie auch für die Vergangenheit nachzahlt, entscheidet sie selbst. Der Antrag kostet nichts.') }) : h('span', { 'data-t': 'bp.vb.sonst.t', text: tA('bp.vb.sonst.t', 'Ist der Bescheid falsch, muss die Stelle ihn auch jetzt noch ändern. Das kostet nichts.') })),
      p === 'pf' ? h('p', { 'data-t': 'bp.vb.hoeher', text: tA('bp.vb.hoeher', 'Oder stell einen Antrag auf Höherstufung.') }) : null,
      h('div', { class: 'btns' }, h('button', { type: 'button', class: 'btn primary', id: p + '-ue-mach', 'data-t': 'bp.vb.btn', text: tA('bp.vb.btn', 'Überprüfung beantragen'), onclick: () => ueberpruefen(p) })),
      h('details', { class: 'mehr' }, h('summary', { 'data-t': 'bp.vb.mehr', text: tA('bp.vb.mehr', 'Mehr dazu') }),
        stelle === 'fk' ? null : h('p', {}, h('strong', { 'data-t': 'bp.vb.zurueck.h', text: tA('bp.vb.zurueck.h', 'Wie weit zurück gibt es Geld?') }), ' ' + zurueck + ' ' + tA('bp.vb.bald', 'Stell den Antrag deshalb bald.')),
        h('p', {}, h('strong', { 'data-t': 'bp.vb.achtung.h', text: tA('bp.vb.achtung.h', 'Achtung:') }), ' ' + tA('bp.vb.achtung', 'Der Antrag hält nichts auf. Fordert die Stelle Geld zurück, läuft das weiter. Sprich dann schnell mit einer Beratungsstelle.')),
        h('p', { text: tA('bp.vb.verh', 'Warst du verhindert, ohne dass du etwas dafür kannst (zum Beispiel im Krankenhaus)? Dann schick sofort den Widerspruch und schreib dazu, warum es nicht früher ging („Antrag auf Wiedereinsetzung“). Dafür hast du nur kurz Zeit: {zeit}, nachdem das Hindernis weg ist.', { zeit }) }),
        h('p', { 'data-t': 'bp.vb.erfolg', text: tA('bp.vb.erfolg', 'Ob du Erfolg hast, entscheidet die Stelle. SoLo kann das nicht zusagen.') }),
        beratung ? h('p', { class: 'small muted', 'data-t': 'bp.vb.quellen', text: tA('bp.vb.quellen', 'Quellen: (§ 44 SGB X; § 40 Abs. 1 SGB II; § 116a SGB XII; § 11 Abs. 5 BKGG; §§ 66, 67, 84 SGG; Wohngeld: §§ 58, 60, 70 VwGO).') }) : null));
  }
  // Bescheid nach einem eingelegten Widerspruch („Meine Anträge“): Widerspruchsbescheid (Klage) oder neuer Bescheid (Widerspruch)? Fragen, nicht raten
  const wsbFrage = {};
  function wsbFrageBox(p, neu) {
    const wahl = (wsb) => () => { wsbFrage[p] = wsb ? 'ja' : 'nein'; if (wsb) unterartStand[p] = 'wsb'; if (p !== 'pf') widWeg(p); neu(); }; // „Nein“: die gelesene Art des Briefs bleibt
    return h('div', { class: 'note pp-wsb-frage', role: 'note', id: p + '-wsb-frage' }, h('p', { 'data-t': 'bp.wsb.frage', text: tA('bp.wsb.frage', 'Vor diesem Bescheid wurde schon Widerspruch eingelegt. Ist dieser Brief der Widerspruchsbescheid, also die Antwort auf den Widerspruch? Davon hängt ab, was jetzt möglich ist.') }),
      h('div', { class: 'btns' }, h('button', { type: 'button', class: 'btn', id: p + '-wsb-ja', 'data-t': 'bp.wsb.ja', text: tA('bp.wsb.ja', 'Ja, das ist der Widerspruchsbescheid'), onclick: wahl(true) }), h('button', { type: 'button', class: 'btn', id: p + '-wsb-nein', 'data-t': 'bp.wsb.nein', text: tA('bp.wsb.nein', 'Nein, ein anderer Bescheid'), onclick: wahl(false) })));
  }
  // Feld „Tag, an dem der Brief wirklich ankam“: nur sichtbar, wenn die Frist nach dem Briefdatum vorbei wäre
  function zugangFeld(p, nachher, neu) {
    const inp = h('input', { type: 'date', id: p + '-zugang' });
    const box = h('div', { class: 'pp-zugang', id: p + '-zugang-box', hidden: true }, h('label', { for: p + '-zugang', 'data-t': 'bp.vb.zugang', text: tA('bp.vb.zugang', 'Tag, an dem der Brief wirklich ankam (falls später)') }), inp,
      h('p', { class: 'warn', role: 'note', id: p + '-zugang-falsch', hidden: true, 'data-t': 'bp.vb.zugang.falsch', text: tA('bp.vb.zugang.falsch', 'Dieser Tag kann nicht stimmen. Er muss zwischen dem Datum des Briefs und heute liegen.') }));
    const neuZ = () => { if (p === 'pf') { neu(); pfWidPruefen(); return; } widWeg(p); neu(); }; // anderer Ankunftstag = andere Frist: altes Schreiben und alter Fristtext weg (Prüfrunde 9, B4)
    inp.addEventListener('input', neuZ); inp.addEventListener('change', neuZ);
    nachher.insertAdjacentElement('afterend', box);
    return box;
  }

  const BEISPIEL_GUTACHTEN = `1.1 Positionswechsel im Bett überwiegend selbständig
1.3 Umsetzen überwiegend selbständig
1.4 Fortbewegen innerhalb des Wohnbereichs überwiegend selbständig
1.5 Treppensteigen unselbständig
2.2 Örtliche Orientierung Fähigkeit größtenteils vorhanden
2.3 Zeitliche Orientierung Fähigkeit in geringem Maße vorhanden
2.4 Erinnern an wesentliche Ereignisse oder Beobachtungen Fähigkeit in geringem Maße vorhanden
2.5 Steuern von mehrschrittigen Alltagshandlungen Fähigkeit in geringem Maße vorhanden
2.6 Treffen von Entscheidungen im Alltag Fähigkeit größtenteils vorhanden
2.8 Erkennen von Risiken und Gefahren Fähigkeit in geringem Maße vorhanden
3.2 Nächtliche Unruhe selten (ein- bis dreimal innerhalb von zwei Wochen)
4.1 Waschen des vorderen Oberkörpers überwiegend selbständig
4.2 Körperpflege im Bereich des Kopfes überwiegend selbständig
4.3 Waschen des Intimbereichs überwiegend unselbständig
4.4 Duschen und Baden einschließlich Waschen der Haare unselbständig
4.5 An- und Auskleiden des Oberkörpers überwiegend selbständig
4.6 An- und Auskleiden des Unterkörpers überwiegend unselbständig
4.7 Mundgerechtes Zubereiten der Nahrung überwiegend unselbständig
4.8 Essen überwiegend selbständig
4.9 Trinken überwiegend selbständig
4.10 Benutzen einer Toilette oder eines Toilettenstuhls überwiegend selbständig
6.1 Gestaltung des Tagesablaufs und Anpassung an Veränderungen überwiegend unselbständig
6.3 Sichbeschäftigen überwiegend unselbständig
6.4 Vornehmen von in die Zukunft gerichteten Planungen überwiegend unselbständig
6.6 Kontaktpflege zu Personen außerhalb des direkten Umfelds überwiegend unselbständig
Ergebnis: Pflegegrad 2`;

  // ---------------- Bescheid Grundsicherungsgeld ----------------
  let pz = 0;
  // werte.hh: Zeile aus dem Leistungs-Check (zählt als Person, auch wenn das Alter noch fehlt); werte.gruppe: Altersgruppe als Hinweis im leeren Feld
  const GRUPPE = { u6: '0–5', '6bis13': '6–13', '14plus': '14–17' }; // Check: „unter 6“, „14 bis 17“ (src/lang/de.json kids6/kids14)
  // Kinder mit Altersgruppe aus dem Check, aber ohne genaues Alter (Prozesstest 13.12.2026: nicht neu abfragen): SoLo rechnet mit jedem Alter,
  // bei dem sich innerhalb der Gruppe etwas ändern kann (Grenzen 7 und 16 beim Mehrbedarf für Alleinerziehende, sonst 6, 14, 18).
  // Kommt bei allen dasselbe heraus, reicht die Gruppe; sonst fragt SoLo nach dem genauen Alter. Kein geratenes Alter im Feld.
  const GR_KAND = { u6: [3], '6bis13': [6, 7], '14plus': [14, 16] };
  const ALTER_GENAU = 'genaues Alter der Kinder, von denen nur die Altersgruppe bekannt ist (davon hängt hier ein Betrag ab)';
  const fpVon = (r) => JSON.stringify([(r.posten || []).map((p) => [p.key, p.erwartet, p.erwartetAlt, p.wirkung, p.grund]), r.zahlbetrag || null, r.hinweise || null, r.erwartet ? r.erwartet.zahlbetrag : null, r.rechnung ? r.rechnung.kiz : null]);
  function gruppenAlter(e, kinderVon, fp) {
    const kinder = kinderVon(e);
    const offen = kinder.map((k, i) => (k.alter === '' && GR_KAND[k.gruppe] ? i : -1)).filter((i) => i >= 0);
    if (!offen.length) return { e, n: 0, unklar: false };
    let kombis = [[]];
    for (const i of offen) { kombis = kombis.flatMap((k) => GR_KAND[kinder[i].gruppe].map((a) => k.concat([a]))); if (kombis.length > 64) return { e, n: offen.length, unklar: true }; }
    const mit = (alt) => { const k2 = JSON.parse(JSON.stringify(e)); const kk = kinderVon(k2); offen.forEach((i, j) => { kk[i].alter = alt[j]; }); return k2; };
    let ref = null;
    for (const a of kombis) { const x = fp(mit(a)); if (ref === null) ref = x; else if (x !== ref) return { e, n: offen.length, unklar: true }; }
    return { e: mit(kombis[0]), n: offen.length, unklar: false };
  }
  function personZeile(rolle, werte) {
    pz++; const n = pz; werte = werte || {};
    const tr = h('tr', { 'data-rolle': rolle, 'data-hh': werte.hh ? '1' : null, 'data-gruppe': rolle === 'kind' && GR_KAND[werte.gruppe] ? werte.gruppe : null, 'data-ausb': werte.ausb || null, 'data-alter-offen': (werte.alterOffen || werte.geb) && werte.alter != null && werte.alter !== '' ? String(werte.alter) : null, 'data-offen': werte.alterOffen ? '1' : null, 'data-geb': werte.geb || null },
      h('td', { text: rolle === 'erw' ? 'Erwachsen' : 'Kind' }),
      h('td', {}, h('input', { type: 'number', min: '0', max: '99', id: `bp-alter-${n}`, 'aria-label': `Person ${n}: Alter`, value: werte.alter != null ? werte.alter : '', placeholder: GRUPPE[werte.gruppe] || null })),
      ...['brutto', 'netto', 'sonstiges'].map((f) => h('td', {}, h('input', { type: 'number', min: '0', step: '0.01', inputmode: 'decimal', id: `bp-${f}-${n}`, 'aria-label': `Person ${n}: ${f === 'sonstiges' ? 'anderes Einkommen (z. B. Unterhalt, Rente)' : 'Lohn ' + f}`, value: werte[f] || '' }))),
      h('td', {}, h('label', { class: 'check' }, h('input', { type: 'checkbox', id: `bp-schw-${n}`, 'aria-label': `Person ${n}: schwanger ab der 13. Woche`, checked: !!werte.schwanger }))),
      h('td', {}, h('button', { type: 'button', class: 'btn', 'aria-label': `Person ${n} entfernen`, onclick: () => { tr.remove(); zeigeBescheid(); } }, '×')));
    $('bs-personen').append(tr);
  }
  const wert = (id) => { const v = $(id).value; return v === '' ? null : +v; };
  // Eine ganz leere Zeile (kein Alter, kein Einkommen, kein Haken, nicht aus dem Check) ist keine Person: Sie würde sonst als
  // Partner bzw. Kind mitgerechnet (z. B. Regelbedarfe für zwei statt für eine Person). Fehlendes Alter bleibt leer (kein geratener Wert).
  const zeileLeer = (tr) => !tr.dataset.hh && [...tr.querySelectorAll('input')].every((el) => (el.type === 'checkbox' ? !el.checked : el.value === ''));
  // Angaben aus dem Check, die keinen festen Betrag haben (hh.weitere): { uvg, wechsel, unterhalt, kinder }; leer bei fremdem Brief oder ohne Check
  const checkAngaben = {};
  // Miet-Frage (Test [miet-frage]): Antworten je Prüfung { aus, jahr, grenze, brief }, gelten für den Bescheid auf dem Bildschirm, nicht gespeichert
  const mietStand = {};
  const mietAngaben = (e, p, r) => {
    const b = e.bescheid || {}, m = e.miete || {}, zahl = (v) => (da(v) ? +v : null), k = r.posten.find((x) => x.key === 'kdu');
    return { sa: p === 'ga', ist: zahl(m.tatsaechlich), anerkannt: zahl(b.unterkunft), gesamtDiff: k ? k.diff : null, heizIst: zahl(m.heizung), heizAn: zahl(b.heizung), datum: $(p + '-datum').value };
  };
  // Ergebnis um die Antworten ergänzen: r.miet für die Karte (alle), geänderte Posten nur in der Beratungsansicht
  // Nur wenn der Posten nicht schon aus einem anderen Grund offen ist (Eigentum, Verwandte in der Wohnung, nur ein Partner im Bescheid, fehlende Zeile …)
  function mitMiete(pruefe, e0, p) {
    // Gesamtfeld leer, beide Teile eingetragen: Gesamtbetrag = Summe, sonst rechnet der Zahlbetrag mit der eigenen vollen Miete (E4)
    const b = e0.bescheid || {}, teile = !da(b.kdu) && da(b.unterkunft) && (da(b.heizung) || !((e0.miete || {}).heizung > 0));
    const mitKdu = (kdu) => Object.assign({}, e0, { bescheid: Object.assign({}, b, { kdu }) }), e = teile ? mitKdu(Math.round((+b.unterkunft + (+b.heizung || 0)) * 100) / 100) : e0;
    const r = pruefe(e), x = r.posten.find((y) => y.key === 'kdu');
    if (!x || x.wirkung !== 'pruefen' || x.frageRs || r.gemischt || r.jahrUnsicher) return r;
    // Antworten gelten für den Bescheid mit diesem Datum
    const i = mietAngaben(e, p, r), a = mietStand[p]; if (a && a.datum !== i.datum) delete mietStand[p];
    let m = BescheidSGB2.mietFrage(i, mietStand[p]);
    if (!m) return r;
    if (profi() && m.stand === 'sicher') m = BescheidSGB2.mietDeckel(m, r, pruefe(mitKdu(Math.round((+e.bescheid.kdu + m.betrag) * 100) / 100)), (e.kap || 0) / 12);
    return Object.assign({}, profi() ? BescheidSGB2.mitMietFrage(r, m, i) : r, { miet: m });
  }
  const MIET_TEXT = {
    h: 'Fragen zur Miete', weiss: 'Weiß ich nicht', ja: 'Ja', nein: 'Nein',
    'aus.f': 'Trifft etwas davon zu?', 'aus.um': 'Ich bin umgezogen, während ich schon Geld vom Amt bekam.', 'aus.pers': 'In der Wohnung wohnen Menschen, die nicht im Bescheid stehen.',
    'aus.qm': 'Das Amt schreibt von einem Preis je Quadratmeter oder von der Mietpreisbremse.', 'aus.wohn': 'Ich wohne bei Eltern oder Kindern ohne eigenen Mietvertrag, in einer Wohnform mit Betreuung oder in einer Unterkunft.', 'aus.nein': 'Nichts davon',
    'jahr.f': 'Gab es insgesamt weniger als 12 Monate Geld vom Jobcenter oder Sozialamt?', 'jahr.h': 'Alle Monate zusammenzählen, auch mit Pausen. Nach 3 Jahren oder länger ohne Geld vom Amt neu zählen. Es zählt die Zeit bis zum Beginn dieses Bescheids.',
    'brief.f': 'Hat das Amt schon vor der Kürzung mitgeteilt, dass die Miete zu hoch ist?', 'brief.h': 'Das kann ein Brief sein oder ein Satz in einem früheren Bescheid. Wurde schon früher weniger Miete anerkannt, zählt das als Ja.',
    'brief.kurz': 'Ja, weniger als 6 Monate vorher', 'brief.lang': 'Ja, 6 Monate vorher oder länger', 'brief.h2': 'Kam die Mitteilung im ersten Jahr mit Geld vom Amt, zählen die 6 Monate erst ab dem Ende dieses Jahres.',
    'grenze.f': 'Welche Miete ohne Heizung nennt das Amt als angemessen?', 'grenze.h': 'Der Betrag steht oft im Bescheid oder in einem Brief bei „angemessen“, „Richtwert“ oder „Mietobergrenze“.', 'grenze.weiss': 'Steht nirgends oder weiß ich nicht', 'grenze.klein': 'Der Betrag ist zu klein. Gemeint ist die Miete für einen Monat.',
    priv: 'Das kann wichtig sein. Bitte diesen Punkt mit der Beratung besprechen. Die Antworten stehen in der Liste für die Beratung.'
  };
  const mfT = (k) => tA('mf.' + k, MIET_TEXT[k]);
  const MIET_WAHL = { aus: ['um', 'pers', 'qm', 'wohn', 'nein', 'weiss'], jahr: ['ja', 'nein', 'weiss'], brief: ['nein', 'kurz', 'lang', 'weiss'] };
  const mfLabel = (f, w, t) => t(w === 'weiss' ? (f === 'grenze' ? 'grenze.weiss' : 'weiss') : f === 'jahr' ? w : f === 'brief' && w === 'nein' ? 'nein' : f + '.' + w);
  // Antworten für die Liste an die Beratung (deutsch)
  const mietAntworten = (p) => { const a = mietStand[p] || {}, t = (k) => MIET_TEXT[k]; return ['aus', 'jahr', 'brief', 'grenze'].filter((f) => a[f]).map((f) => t(f + '.f') + ' ' + (f === 'grenze' && a.grenze !== 'weiss' ? eur(+a.grenze) : mfLabel(f, a[f], t))); };
  let zeigerUnten = false; for (const [t, w] of [['pointerdown', true], ['pointerup', false], ['pointercancel', false]]) document.addEventListener(t, () => { zeigerUnten = w; }, true);
  const ohneMiete = (r) => (r.miet && r.miet.stand === 'sicher' && profi() ? ' (ohne die fehlende Miete)' : ''), bisZu = (r) => (r.miet && r.miet.bisZu ? 'bis zu ' : '');
  function mietKarte(box, p, r, neu) {
    if (!r.miet || r.miet.grund === 'alt') return;
    const a = mietStand[p] || (mietStand[p] = { datum: $(p + '-datum').value }), zeig = ['aus', 'jahr', 'brief', 'grenze'].filter((f) => a[f] || r.miet.naechste === f);
    const setz = (f, w, id) => {
      const i = ['aus', 'jahr', 'brief', 'grenze'].indexOf(f); if (a[f] === w) return;
      a[f] = w; delete a.klein; if (f === 'aus' && w !== 'nein') for (const x of ['jahr', 'brief', 'grenze']) delete a[x]; if (f === 'jahr' && w === 'ja') delete a.brief; if (f === 'brief' && (w === 'lang' || w === 'weiss')) delete a.grenze;
      neu(); widPruefen(p); const n = $(id); if (n) n.focus(); else if (i >= 0 && $(p + '-mf')) $(p + '-mf').focus();
    };
    const karte = h('div', { class: 'mf-karte', id: p + '-mf', tabindex: '-1', role: 'group', 'aria-labelledby': p + '-mf-h' }, h('h3', { id: p + '-mf-h', 'data-t': 'mf.h', text: mfT('h') }));
    for (const f of zeig) {
      const g = h('div', { class: 'mf-frage', role: 'group', 'aria-labelledby': `${p}-mf-${f}-f` }, h('p', { id: `${p}-mf-${f}-f` }, h('strong', { 'data-t': `mf.${f}.f`, text: mfT(f + '.f') })));
      if (f !== 'aus') g.append(h('p', { class: 'small muted', 'data-t': `mf.${f}.h`, text: mfT(f + '.h') }));
      if (f === 'brief') g.append(h('p', { class: 'small muted', 'data-t': 'mf.brief.h2', text: mfT('brief.h2') }));
      if (f === 'grenze') {
        const inp = h('input', { type: 'number', id: p + '-mf-grenze', step: '0.01', min: '30', inputmode: 'decimal', value: a.grenze && a.grenze !== 'weiss' ? a.grenze : '', 'aria-labelledby': `${p}-mf-grenze-f` });
        inp.addEventListener('input', (ev) => ev.stopPropagation()); // erst nach der Eingabe neu zeichnen, sonst geht der Cursor verloren
        // Tab oder Klick auf einen anderen Knopf: erst danach neu zeichnen, sonst geht der Klick verloren oder der Fokus springt zurück
        inp.addEventListener('keydown', (ev) => { inp.dataset.tab = ev.key === 'Tab' ? '1' : ''; });
        const zeichne = () => { const n = document.activeElement && document.activeElement.id; neu(); widPruefen(p); const el = n && $(n); if (el) el.focus(); };
        inp.addEventListener('change', (ev) => {
          ev.stopPropagation(); const gut = +inp.value >= 30, alt = a.grenze && a.grenze !== 'weiss';
          if (gut ? a.grenze === inp.value : !alt && inp.value === '') return;
          if (gut) a.grenze = inp.value; else if (alt) delete a.grenze; // unbrauchbarer Betrag: alte Antwort gilt nicht mehr
          a.klein = !gut && inp.value !== '';
          if (zeigerUnten) document.addEventListener('pointerup', () => setTimeout(zeichne, 30), { once: true }); else if (inp.dataset.tab) setTimeout(zeichne, 0); else zeichne();
        });
        g.append(inp); if (a.klein) g.append(h('p', { class: 'note', 'data-t': 'mf.grenze.klein', text: mfT('grenze.klein') }));
      }
      const wahl = f === 'grenze' ? ['weiss'] : MIET_WAHL[f].filter((w) => w !== 'wohn' || p === 'ga');
      g.append(h('div', { class: 'mf-wahl' }, wahl.map((w) => { const id = p + '-mf-' + f + '-' + w; return h('button', { type: 'button', class: 'chip', id, 'aria-pressed': String(a[f] === w), 'data-t': mfLabel(f, w, (x) => 'mf.' + x), text: mfLabel(f, w, mfT), onclick: () => setz(f, w, id) }); })));
      karte.append(g);
    }
    if (!profi() && r.miet.stand !== 'frage') karte.append(h('p', { class: 'note', 'data-t': 'mf.priv', text: mfT('priv') }));
    // Beratung: Ergebnis direkt unter der letzten Antwort (oben steht es auch, auf dem Handy aber weit weg)
    if (profi() && r.miet.stand !== 'frage') karte.append(h('p', { class: 'note mf-erg', text: r.miet.stand === 'sicher' ? `Miete: ${r.miet.bisZu ? 'bis zu ' : ''}${eur(r.miet.betrag)} im Monat zu wenig. Der Grund kommt in den Widerspruch.` : `Bitte prüfen: ${BescheidSGB2.MF_FRAGE[r.miet.grund]}` }));
    box.append(karte);
  }
  const mehrStand = {}; // Betrag der Zeile „Mehrbedarf“ ohne Art aus dem Brief (kein eigenes Feld)
  // Weitere Angaben aus dem gelesenen Brief (Paket 1, 21.12.2026): aufr = Aufrechnung im Monat (Punkt 4), zeit = Bewilligungszeitraum { von, bis, monate }
  // (Punkt 9), leistung = 'hlu' | 'gsa' beim Sozialamt (Punkt 12). Neuer Brief: neu; gespeichert im Fall (pruefStand)
  const briefStand = {};
  // Hauptbeträge des Bescheids, die leer sind (Paket 1, Punkt 1, Test [p1-leer]): Ein leeres Feld ist nie „passt“. Einkommen nur, wenn eine Person Einkommen hat.
  function leerFelder(p) {
    const leer = (id) => !$(id) || $(id).value === '', L = [];
    if (p === 'bs' || p === 'ga') {
      const eink = p === 'bs' ? leseBescheid().personen.some((x) => x.brutto > 0 || x.netto > 0 || x.sonstiges > 0) : leseGSA().personen.some((x) => x.renteNetto > 0 || x.renteBrutto > 0 || x.lohnNetto > 0 || x.lohnBrutto > 0 || x.sonstiges > 0 || x.zusatzRente > 0);
      if (leer(p + '-b-regel')) L.push(p === 'bs' ? 'Regelbedarfe' : 'Regelbedarf');
      if (leer(p + '-b-kdu') && leer(p + '-b-miete')) L.push('Unterkunft und Heizung');
      if (eink && leer(p + '-b-eink')) L.push('Angerechnetes Einkommen');
      if (leer(p + '-b-zahl')) L.push('Zahlbetrag im Monat');
    } else if (p === 'wg') [['wg-b-miete', 'Zu berücksichtigende Miete'], ['wg-b-eink', 'Gesamteinkommen im Monat'], ['wg-b-wg', 'Wohngeld im Monat']].forEach(([id, n]) => { if (leer(id)) L.push(n); });
    else if (p === 'kz') [['kz-b-bedarf', 'Bedarf der Eltern'], ['kz-b-eink', 'Einkommen der Eltern'], ['kz-b-kiz', 'Kinderzuschlag im Monat (alle Kinder)']].forEach(([id, n]) => { if (leer(id)) L.push(n); });
    return L;
  }
  // Aufrechnung an die Prüfung nur, wenn der Zahlbetrag im Feld nicht der gelesene Anspruch ist (sonst doppelt abgezogen, ein echtes „zu wenig“ verdeckt;
  // Prüfung PR #420, E1, Test [p1-aufr]): Anspruch nicht sicher gelesen oder von Hand ein anderer Betrag (z. B. die Auszahlung) eingetragen
  // Auch eine Aufrechnung über der üblichen Grenze (aufrHoch, Zahlbetrag aus dem Brief geleert): Trägt man die Auszahlung von Hand ein, nie ein Grund (P8)
  const aufrFuer = (p) => { const b = briefStand[p] || {}, z = wert(p + '-b-zahl'), a = b.aufr > 0 ? b.aufr : b.aufrHoch > 0 ? b.aufrHoch : 0; return a > 0 && z != null && !(b.anspruch != null && Math.abs(z - b.anspruch) < 0.005) ? a : null; };
  // Sicherheitsnetz (Prüfung PR #420, Test [p1-netz]): „zu wenig“ nur beim Zahlbetrag, kein einzelner Posten erklärt es, und ein Betrag aus einer Abzugs-
  // oder Zahlungszeile des Briefs (brief-lesen.js out.weitere) entspricht dem Unterschied (± 0,05 €) – dann wohl ein Abzug oder eine Zahlung an andere: nie ein Grund, nur „bitte prüfen“
  function netz(r, p) {
    const w = (briefStand[p] || {}).weitere, zp = r && r.posten ? r.posten.find((x) => x.key === 'zahlbetrag') : null;
    if (!w || !zp || zp.wirkung !== 'zuWenig' || r.posten.some((x) => x !== zp && (x.wirkung === 'zuWenig' || (x.wirkung === 'pruefen' && (x.grund || x.tKey))))) return r;
    const d = Math.abs(zp.diff), nah = (x) => Math.abs(x - d) <= 0.05; // nur Einzelbeträge, ± 0,05 € (Nachprüfung PR #420: keine Paarsummen)
    if (!w.some(nah)) return r;
    const posten = r.posten.map((x) => (x === zp ? Object.assign({}, x, { wirkung: 'pruefen', grund: null, tKey: null, frageRs: 'netz', fragen: [tA('pb.frage.netz', 'Der Unterschied entspricht einem Betrag im Bescheid (zum Beispiel ein Abzug oder eine Zahlung an andere). Bitte prüfen.')] }) : x));
    return Object.assign({}, r, { posten, gruende: posten.filter((x) => (x.wirkung === 'zuWenig' || x.wirkung === 'pruefen') && (x.grund || x.tKey)), zuWenigImMonat: 0 });
  }
  // Hinweise beim Ergebnis aus dem Brief und zu leeren Feldern (Paket 1, Punkte 1, 4, 9)
  function briefHinweise(box, p, r) {
    const L = leerFelder(p), b = briefStand[p] || {}, de2 = (x) => x.split('-').reverse().join('.');
    if (L.length) box.append(h('p', { class: 'note pp-leer', 'data-t': 'pb.leer', text: tA('pb.leer', 'Nicht geprüft, weil der Betrag aus dem Bescheid fehlt: {liste}. Bitte im Bescheid nachsehen und oben eintragen.', { liste: L.join(', ') }) }));
    const zp = r && r.posten ? r.posten.find((x) => x.key === 'zahlbetrag') : null;
    // Aufrechnung über der üblichen Grenze (Prüfung PR #420, P8/S4): Zahlbetrag aus dem Brief leer, Hinweis
    if (b.aufrHoch > 0 && p === 'bs') box.append(h('p', { class: 'note pp-aufr-hoch', 'data-t': 'pb.aufr.hoch', text: tA('pb.aufr.hoch', 'Im Bescheid steht eine Aufrechnung von {wert} im Monat. Das ist mehr als üblich (meist höchstens 30 % des Regelbedarfs). Bitte mit einer Beratung prüfen. Oben den Zahlbetrag vor der Aufrechnung eintragen.', { wert: eur(b.aufrHoch) }) }));
    // Sozialamt: keine feste 30-%-Grenze im Gesetz (§ 26 Abs. 2 SGB XII) → ohne Prozentangabe
    if (b.aufrHoch > 0 && p === 'ga') box.append(h('p', { class: 'note pp-aufr-hoch', 'data-t': 'pb.aufr.hochSa', text: tA('pb.aufr.hochSa', 'Im Bescheid steht eine Aufrechnung von {wert} im Monat. Das ist mehr als üblich (beim Sozialamt meist höchstens 30 % der Regelbedarfsstufe 1). Bitte mit einer Beratung prüfen. Oben den Zahlbetrag vor der Aufrechnung eintragen.', { wert: eur(b.aufrHoch) }) }));
    // Direktzahlung an andere (z. B. Vermieter): kein Grund, keine Rechtsaussage (Prüfung PR #420)
    if (b.direkt > 0 && (p === 'bs' || p === 'ga')) box.append(h('p', { class: 'note pp-direkt', 'data-t': 'pb.direkt', text: tA('pb.direkt', 'Ein Teil ({wert}) geht direkt an andere, zum Beispiel an den Vermieter. Auf dem Konto kommt weniger an.', { wert: eur(b.direkt) }) }));
    if (b.aufr > 0 && (p === 'bs' || p === 'ga')) box.append(h('p', { class: 'note pp-aufr', 'data-t': 'pb.aufr', text: tA('pb.aufr', 'Im Bescheid steht eine Aufrechnung von {wert} im Monat (zum Beispiel für ein Darlehen oder eine Rückforderung). Sie mindert die Auszahlung, nicht den Anspruch. SoLo vergleicht den Betrag vor der Aufrechnung. Ob die Aufrechnung richtig ist, kann eine Beratungsstelle prüfen.', { wert: eur(b.aufr) }) }));
    else if (zp && zp.aufrechnung > 0 && !(b.aufrHoch > 0)) box.append(h('p', { class: 'note pp-aufr', 'data-t': 'pb.aufr', text: tA('pb.aufr', 'Im Bescheid steht eine Aufrechnung von {wert} im Monat (zum Beispiel für ein Darlehen oder eine Rückforderung). Sie mindert die Auszahlung, nicht den Anspruch. SoLo vergleicht den Betrag vor der Aufrechnung. Ob die Aufrechnung richtig ist, kann eine Beratungsstelle prüfen.', { wert: eur(zp.aufrechnung) }) }));
    // Kinderzuschlag wird regelmäßig für 6 Monate bewilligt (§ 6a Abs. 7 BKGG): Hinweis nur darunter; sonst unter 12 Monaten
    // Sozialamt: Grundsicherung braucht keinen Folgeantrag (BSG B 8 SO 13/08 R), das Amt entscheidet neu (Fable-Prüfung Paket 5, A2, Test [p5-texte])
    if (b.zeit && b.zeit.monate < (p === 'kz' ? 6 : 12)) box.append(p === 'ga' ? h('p', { class: 'note pp-zeitraum', 'data-t': 'pb.zeitraumSa', text: tA('pb.zeitraumSa', 'Bewilligt nur für die Zeit vom {von} bis {bis}. Für die Zeit danach entscheidet das Sozialamt neu. Oft schickt es dazu ein Formular. Am besten rechtzeitig vor dem Ende nachfragen.', { von: de2(b.zeit.von), bis: de2(b.zeit.bis) }) })
      : h('p', { class: 'note pp-zeitraum', 'data-t': 'pb.zeitraum', text: tA('pb.zeitraum', 'Bewilligt nur für die Zeit vom {von} bis {bis}. Für die Zeit danach ist in der Regel ein neuer Antrag nötig.', { von: de2(b.zeit.von), bis: de2(b.zeit.bis) }) }));
  }
  // Möglicher Unterhaltsvorschuss je Kind (höchster Satz 2026/2027 für das Alter; mit 5 und 11 Jahren schon der nächste, ohne Alter der höchste der
  // Altersgruppe; sechste Runde, Fund 2, Test [r9-uvgalter]): offen ist der Teil, der über den
  // Eintrag beim Kind hinausgeht (Teil-Unterhalt, Waisenrente: der Rest kann Vorschuss sein). Nur eine 0 schließt
  // die Frage ganz: Der Satz steigt zum Jahreswechsel und mit 6 und 12 Jahren, ein eingetragener alter Satz ist kein Beleg gegen den neuen
  // (Nachprüfungen Abschlussrunde 9). roh: Text im Feld je Kind (null = kein minderjähriges Kind)
  function uvgKinder(p, liste, roh) {
    if (!((checkAngaben[p] || {}).uvg > 0)) return;
    const s = [2026.5, 2027.5].map((j) => Rules.uvgSatz(j));
    liste.forEach((k, i) => {
      if (roh[i] == null || (roh[i] !== '' && +roh[i] === 0)) return;
      const a = k.alter === '' ? (k.gruppe === 'u6' ? 5 : 17) : +k.alter, hoch = Math.max(...s.map((x) => (a < 5 ? x.bis5 : a < 11 ? x.bis11 : x.bis17)));
      if (hoch - +roh[i] > 1) k.uvgOffen = hoch - +roh[i];
    });
  }
  function leseBescheid() {
    const personen = [...$('bs-personen').children].filter((tr) => !zeileLeer(tr)).map((tr) => { const i = tr.querySelectorAll('input'); return { rolle: tr.dataset.rolle, alter: i[0].value === '' ? '' : +i[0].value, gruppe: tr.dataset.gruppe || '', ausb: tr.dataset.ausb || '', alterOffen: tr.dataset.alterOffen != null && tr.dataset.alterOffen === i[0].value && tr.dataset.offen === '1', geb: tr.dataset.alterOffen != null && tr.dataset.alterOffen === i[0].value ? tr.dataset.geb || '' : '', einkDa: [1, 2, 3].some((k) => i[k].value !== ''), bruttoDa: i[1].value !== '', nettoDa: i[2].value !== '', brutto: +i[1].value || 0, netto: +i[2].value || 0, sonstiges: +i[3].value || 0, schwanger: i[4].checked, eg: egAus(tr.dataset, +i[3].value || 0) }; });
    const leereZeilen = personen.length ? [...$('bs-personen').children].filter(zeileLeer).length : 0;
    const rohK = [...$('bs-personen').children].filter((tr) => !zeileLeer(tr)).map((tr) => { const i = tr.querySelectorAll('input'); return tr.dataset.rolle === 'kind' && !(+i[0].value >= 18) ? i[3].value : null; });
    uvgKinder('bs', personen, rohK);
    return { kap: (checkAngaben.bs || {}).kap, wechsel: !!(checkAngaben.bs || {}).wechsel, eigentum: !!(checkAngaben.bs || {}).eigentum, andere: !!(checkAngaben.bs || {}).andere, personen, leereZeilen, gemischt: !!gemischt.bs, datum: isoGut($('bs-datum').value) ? $('bs-datum').value : '', warmwasserDezentral: $('bs-ww').checked, miete: { tatsaechlich: wert('bs-miete'), heizung: wert('bs-heiz') },
      bescheid: { regel: wert('bs-b-regel'), mehrAE: wert('bs-b-ae'), mehrSchwanger: wert('bs-b-schw'), mehrWW: wert('bs-b-ww'), mehrSonst: ['bs-b-ae', 'bs-b-schw', 'bs-b-ww'].every((id) => $(id).value === '') ? mehrStand.bs : null, kdu: wert('bs-b-kdu'), unterkunft: wert('bs-b-miete'), heizung: wert('bs-b-heiz'), einkommen: wert('bs-b-eink'), kindergeld: wert('bs-b-kg'), zahlbetrag: wert('bs-b-zahl'), aufrechnung: aufrFuer('bs') } };
  }
  // Angaben für Ergebnis und Widerspruch: fehlt (Liste) und e mit dem Alter aus der Altersgruppe, wenn sie für die Rechnung reicht
  function bescheidStand() {
    const roh = leseBescheid(), f = fehltSGB2(roh);
    if (f.length) return { e: roh, fehlt: f, n: 0 };
    const g = gruppenAlter(roh, (x) => x.personen.filter((p) => p.rolle !== 'erw'), (x) => fpVon(pruefeSGB2(x)));
    return g.unklar ? { e: roh, fehlt: [ALTER_GENAU], n: 0 } : { e: g.e, fehlt: [], n: g.n };
  }
  const WIRK = { passt: 'passt', zuWenig: 'zu deinen Lasten', zuViel: 'zu deinen Gunsten', pruefen: 'bitte prüfen', fehlt: 'nicht eingetragen' };
  // Ergebnis als Karten: je Abweichung eine Karte (Bescheid, nach SoLo, Grund, Paragraf); was passt, steht in einer Zeile;
  // die vollständige Tabelle zum Aufklappen. Für alle Bescheid-Prüfungen gleich.
  // Hinweis Bescheid-Check Grundsicherung im Alter: Freibetrag für Arbeit offenbar vom Netto (BescheidGSA, tKey bp.sa.nettoFrei)
  const NETTO_FREI_DE = 'Das Sozialamt hat den Freibetrag für deinen Lohn offenbar vom Netto berechnet. Viele Sozialämter rechnen 30 % vom Brutto (zum Beispiel Hamburg und Bremen in ihren Verwaltungsanweisungen). Dann wären es {diff} mehr Grundsicherung im Monat. Das Gesetz sagt es nicht eindeutig (§ 82 Abs. 3 SGB XII). Frag beim Sozialamt nach oder lege vorsorglich innerhalb der Frist Widerspruch ein.';
  // Bescheid liegt zwischen der Rechnung mit 30 % vom Brutto und der mit 30 % vom Netto (BescheidGSA, tKey bp.sa.zwischen, Fable-Nachprüfung Nr. 6)
  const ZWISCHEN_DE = 'Im Bescheid ist {diff} mehr Einkommen im Monat angerechnet als bei einem Freibetrag von 30 % vom Bruttolohn. Zur Rechnung mit 30 % vom Netto passt es auch nicht. Wie das Sozialamt gerechnet hat, ist nicht klar. Frag beim Sozialamt nach oder lege vorsorglich innerhalb der Frist Widerspruch ein.';
  // Erwarteter Betrag als Text. An der 10-€-Grenze beim Wohngeld (erwartetAlt, bescheid-wg.js) sind zwei Beträge möglich: „0,00 € oder 10,00 €“.
  // „mindestens“ (Paket 1, Punkt 12, Test [p1-mind]): Wert aus der Rechnung mit einem möglichen Unterhaltsvorschuss oder Wechselmodell (mitOffen) ist die Untergrenze
  const eurE = (p) => { const t = p.erwartetAlt != null ? tA('pb.oder', '{a} oder {b}', { a: eur(p.erwartet), b: eur(p.erwartetAlt) }) : eur(p.erwartet); return p.mindestens === 'max' ? tA('pb.hoechst', 'höchstens {wert}', { wert: t }) : p.mindestens ? tA('pb.mind', 'mindestens {wert}', { wert: t }) : t; };
  const wertP = (p, v) => (p.anzahl ? String(v) : eur(v)); // Posten mit Anzahl (Personen) ohne Euro
  // Prüffragen an die Beratung (Profi-Ansicht): als Hinweis, nie im Schreiben an das Amt (Prozesstest 13.12.2026)
  const FRAGEN_KOPF = 'Für die Beratung prüfen (steht nicht im Widerspruch):';
  function fragenBox(fragen, id) {
    if (!fragen || !fragen.length) return null;
    return h('div', { class: 'note pp-fragen', id: id || null }, h('strong', { text: FRAGEN_KOPF }), h('ul', {}, fragen.map((f) => h('li', { text: f }))));
  }
  // Nach „Widerspruch erstellen“ (Profi): die Prüffragen der Gründe, die im Schreiben stehen, unter dem Text
  function widFragen(p, r, punkte) {
    const alt = $(p + '-wid-fragen'); if (alt) alt.remove();
    if (!profi() || !punkte || !punkte.length) return;
    const fr = [...new Set((r.gruende || []).flatMap((g) => g.fragen || []))];
    const box = fragenBox(fr, p + '-wid-fragen'); if (!box) return;
    $(p + '-wid-copy').closest('.btns').insertAdjacentElement('afterend', box);
  }
  function abweichungsKarten(box, r, label, p) {
    const grundVon = (p) => (p.tKey ? tA(p.tKey, p.tKey === 'bp.sa.zwischen' ? ZWISCHEN_DE : NETTO_FREI_DE, p.tP) : p.grund) || ((r.gruende || []).find((g) => g.key === p.key) || {}).grund || '';
    const ab = r.posten.filter((p) => p.wirkung === 'zuWenig' || p.wirkung === 'pruefen');
    for (const p of ab) {
      box.append(h('div', { class: 'opt abw' },
        h('div', { class: 'abw-kopf' }, h('strong', { text: p.name }), h('span', { class: 'pill ' + p.wirkung, text: WIRK[p.wirkung] })),
        h('p', {}, p.eigen ? `Im Bescheid: ${p.bescheid == null ? 'nicht eingetragen' : wertP(p, p.bescheid)} · Deine Angabe: ${wertP(p, p.erwartet)}` : `Im Bescheid: ${p.bescheid == null ? 'nicht eingetragen' : eur(p.bescheid)} · Nach SoLo: ${eurE(p)}`),
        grundVon(p) ? h('p', { class: 'small', text: grundVon(p) }) : null,
        p.recht ? h('p', { class: 'small muted', text: p.recht }) : null,
        fragenBox(p.fragen)));
    }
    const ok = r.posten.filter((p) => p.wirkung === 'passt' || p.wirkung === 'zuViel').map((p) => p.name);
    if (ok.length) box.append(h('p', { class: 'small', text: (ab.length || (p && leerFelder(p).length) ? 'Passt: ' : 'Alles passt: ') + ok.join(', ') + '.' })); // leere Felder: nie „Alles passt“ (Paket 1, Punkt 1)
    const tb = h('tbody', {}, r.posten.map((p) => h('tr', {}, h('td', {}, p.name, p.recht ? h('span', { class: 'amt small muted', text: ' ' + p.recht }) : null), h('td', { class: 'z', text: p.eigen ? wertP(p, p.erwartet) + ' (deine Angabe)' : eurE(p) }), h('td', { class: 'z', text: p.bescheid == null ? '–' : wertP(p, p.bescheid) }), h('td', {}, h('span', { class: 'pill ' + p.wirkung, text: WIRK[p.wirkung] })))));
    box.append(h('details', {}, h('summary', { text: 'Alle Posten im Vergleich' }), h('div', { class: 'tablewrap', tabindex: '0', role: 'region', 'aria-label': label }, h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Posten' }), h('th', { class: 'z', text: 'nach SoLo' }), h('th', { class: 'z', text: 'im Bescheid' }), h('th', { text: 'Bewertung' }))), tb))));
  }
  // ---------------- Privatansicht (ohne Profi-Lizenz) ----------------
  // Alle Posten, an denen der Bescheid von der allgemeinen Rechnung abweicht (in beide Richtungen und „bitte prüfen“), ohne Richtung,
  // ohne Grund und ohne Wörter wie „Fehler“ oder „zu deinen Lasten“. Dazu: Liste für die Beratung, Beratungsstelle finden.
  const abweichend = (r) => r.posten.filter((x) => x.wirkung === 'zuWenig' || x.wirkung === 'zuViel' || x.wirkung === 'pruefen');
  // Nichts weicht ab, es fehlt nur eine Angabe: der Betrag im Bescheid ist einer der möglichen („594 € oder 608 €“). Dann nicht „weicht ab“ sagen
  const offenP = (x) => x.wirkung === 'pruefen' && !x.eigen && x.frageRs === 'kizmax';
  const BER_ART = { bs: 'sgb2', ga: 'gsa', wg: 'wohngeld', kz: 'kiz' };
  function berWeg(p) { const b = $(p + '-ber'); if (!b || b.hidden) return; b.hidden = true; $(p + '-ber-text').hidden = true; $(p + '-ber-text').value = ''; $(p + '-ber-copy').hidden = true; $(p + '-ber-msg').textContent = ''; }
  function berListe(p, r, ab) {
    const ta = $(p + '-ber-text'); if (!ta) return;
    const form = (x) => ({ name: x.name, bescheid: x.bescheid, erwartet: x.erwartet, erwartetAlt: x.erwartetAlt, recht: x.recht, eigen: !!x.eigen, anzahl: !!x.anzahl, mindestens: x.mindestens || null });
    ta.value = Widerspruch.beratungsliste({ art: BER_ART[p], sgb12: p === 'ga' ? (briefStand.ga || {}).leistung || null : null, bescheidDatum: $(p + '-datum') ? $(p + '-datum').value : '', heute: heute(), posten: ab.map(form), alle: r.posten.map(form), antworten: r.miet ? mietAntworten(p) : [], grenzen: r.grenzen, eur });
    $(p + '-ber').hidden = false; ta.hidden = false; $(p + '-ber-copy').hidden = false;
    ta.scrollIntoView({ block: 'center' });
  }
  function findenKnopf(p) {
    const url = typeof Beratung !== 'undefined' && Beratung.SUCHE ? Beratung.SUCHE.soz : null; // amtlich geförderter Beratungsstellenfinder (src/beratung.js)
    return url ? h('a', { class: 'btn', id: p + '-finden', href: url, target: '_blank', rel: 'noopener', text: tA('pb.finden', 'Beratungsstelle finden') }) : null;
  }
  // Beratungsmodus an, aber Lizenz gerade nicht aktiv (z. B. Uhr zurückgestellt): Hinweis auf die Profi-Lizenz, ohne Anfrage-Link
  // (Entscheidung David 13.12.2026). Ohne gültige Lizenz gibt es den Beratungsmodus in der App gar nicht (src/app.js fachFrei).
  function profiHinweis(box) {
    if (!window.SoloBeratung || !window.SoloBeratung.an() || profi()) return;
    box.append(h('p', { class: 'note pb-profi', text: tA('pb.profi', 'Die vollständige Bescheid-Auswertung gibt es mit der Profi-Lizenz für Beratungsstellen.') }));
  }
  const frageRs = (k) => (k === 'ausb2b' ? tA('pb.frage.ausb2b', 'Das hängt davon ab: Bist du unter 25 und in Schule, Studium oder Ausbildung? Dann bleibt mehr vom Lohn frei, sofern die Ausbildung förderungsfähig ist.') : k === 'wgreform' ? tA('pb.frage.wgreform', 'Der Bundestag hat für 2027 eine Wohngeldreform beschlossen; SoLo kennt die neuen Werte noch nicht. Welche Werte gelten für diesen Bescheid?') : k === 'wguebergang' ? tA('pb.frage.wguebergang', 'Betrifft der Bescheid Monate vor Januar 2027? Für sie gelten noch die alten Wohngeld-Regeln (§ 41 WoGG).') : k === 'wgpers' ? tA('pb.frage.wgpers', 'Bekommt jemand im Haushalt schon Grundsicherungsgeld, Sozialhilfe oder eine ähnliche Leistung? Diese Person zählt beim Wohngeld nicht mit (§ 7 WoGG).') : k === 'gemischt' ? tA('pb.frage.gemischt', 'Bekommt eine Person Geld vom Jobcenter und die andere vom Sozialamt? Dann steht im Bescheid nur der Anteil einer Person. Das rechnet SoLo nicht nach. Eine Beratungsstelle kann es prüfen.') : k === 'uvg' ? tA('pb.frage.uvg', 'Bekommt ein Kind Unterhaltsvorschuss oder Unterhalt? Dann bitte oben beim Unterhalt eintragen. Kommt nichts, bitte 0 eintragen. Danach vergleicht SoLo genauer.') : k === 'wechsel' ? tA('pb.frage.wechsel', 'Lebt ein Kind zum Teil beim anderen Elternteil? Dann kann das Amt manche Beträge nur zum Teil ansetzen. Das rechnet SoLo nicht genau nach. Eine Beratungsstelle kann es prüfen.') : k === 'kind' ? tA('pb.frage.kind', 'Reichen Unterhalt oder Lohn und Kindergeld für ein Kind schon aus? Dann rechnet das Jobcenter dieses Kind nicht mit. Regelbedarf und Miete sind im Bescheid dann zu Recht niedriger. Eine Beratungsstelle kann es prüfen.') : k === 'eigentumwg' ? tA('pb.frage.eigentumwg', 'Du wohnst laut Check im Eigentum. Beim Wohngeld gilt dafür eine eigene Rechnung (Lastenzuschuss). Das rechnet SoLo nicht nach. Eine Beratungsstelle kann es prüfen.') : k === 'eigentum' ? tA('pb.frage.eigentum', 'Du wohnst laut Check im Eigentum. Das Amt erkennt meist nur einen Teil der Kosten an, die Tilgung des Kredits meist nicht. Das rechnet SoLo nicht nach. Eine Beratungsstelle kann es prüfen.') : k === 'kopf' ? tA('pb.frage.kopf', 'Wohnen noch andere Personen mit in der Wohnung? Dann teilt das Amt die Wohnkosten oft auf oder zählt diese Personen mit. Das rechnet SoLo nicht nach. Eine Beratungsstelle kann es prüfen.') : k === 'heim' ? tA('pb.frage.heim', 'Wohnst du in einem Wohnheim oder mit einem Partner? Dann ist dieser niedrigere Regelbedarf richtig. Sonst lass es von einer Beratungsstelle prüfen.') : k === 'kizmax' ? tA('pb.frage.kizmax', 'Für welche Monate gilt der Bescheid? Bis Dezember 2026 sind es höchstens 297 € je Kind, ab Januar 2027 höchstens 304 €.') : k === 'kizeink' ? tA('pb.frage.kizeink', 'Welches Einkommen hat die Familienkasse angerechnet? Sie nimmt den Durchschnitt aus sechs Monaten. Der Betrag steht in der Berechnung im Bescheid. Bitte oben eintragen, dann vergleicht SoLo genauer.') : k === 'zeile' ? tA('pb.frage.zeile', 'Die Beträge aus dem Bescheid ergeben zusammen nicht den Zahlbetrag. Vielleicht fehlt oben eine Zeile oder ein Betrag steht im Bescheid anders. Bitte noch einmal mit dem Bescheid vergleichen.') : k === 'kap' ? tA('pb.frage.kap', 'Hier können Zinsen oder andere Kapitalerträge mitgerechnet sein. Das rechnet SoLo nicht genau nach. Eine Beratungsstelle kann es prüfen.') : k === 'mehrbedarf' ? tA('pb.frage.mehrbedarf', 'Steht im Bescheid ein Betrag bei „Mehrbedarf“? Dann bitte oben eintragen. Danach vergleicht SoLo genauer. Fehlt der Betrag im Bescheid, kann eine Beratungsstelle helfen.') : k === 'netz' ? tA('pb.frage.netz', 'Der Unterschied entspricht einem Betrag im Bescheid (zum Beispiel ein Abzug oder eine Zahlung an andere). Bitte prüfen.') : k === 'aufr' ? tA('pb.frage.aufr', 'Im Bescheid steht eine Aufrechnung. Ist der eingetragene Zahlbetrag der Betrag nach der Aufrechnung? Dann ist er niedriger als der Anspruch. Eine Beratungsstelle kann es prüfen.') : k === 'wgae' ? tA('pb.frage.wgae', 'Ist beim Einkommen der Freibetrag für Alleinerziehende abgezogen? Der Bescheid passt genau zu einer Rechnung ohne ihn. Eine Beratungsstelle kann es prüfen.') : k === 'jahr' ? tA('pb.frage.jahr', 'Welche Beträge galten im Zeitraum des Bescheids? SoLo kennt sie sicher nur für Bescheide von Februar 2026 bis Dezember 2027.') : '');
  function privatErgebnis(box, r, p) {
    berWeg(p);
    const ab = abweichend(r), nurOffen = ab.length > 0 && ab.every(offenP);
    if (ab.length) {
      box.append(h('p', { class: 'pb-h' }, h('strong', nurOffen ? { 'data-t': 'pb.h.offen', text: tA('pb.h.offen', 'Das kann SoLo noch nicht sicher prüfen. Eine Beratungsstelle kann helfen.') } : { text: tA('pb.h', 'An diesen Stellen weicht dein Bescheid von der allgemeinen Rechnung ab. Lass das von einer Beratungsstelle prüfen.') })),
        h('ul', { class: 'pb-liste' }, ab.map((x) => h('li', {}, h('strong', { text: x.name }), h('br'),
          tA('pb.bescheid', 'Im Bescheid: {wert}', { wert: x.bescheid == null ? tA('pb.nicht', 'nicht eingetragen') : wertP(x, x.bescheid) }), ' · ',
          x.eigen ? tA('pb.eigen', 'Deine Angabe: {wert}', { wert: wertP(x, x.erwartet) }) : tA('pb.rechnung', 'Allgemeine Rechnung: {wert}', { wert: eurE(x) }),
          beratungAn() && x.recht ? h('span', { class: 'amt small muted', text: ' ' + x.recht }) : null,
          // „bitte prüfen“ mit zwei möglichen Werten: die Frage, von der es abhängt (Fable PR #366, auch für Ratsuchende)
          x.frageRs ? h('span', { class: 'small pb-frage', 'data-t': 'pb.frage.' + x.frageRs, text: ' ' + frageRs(x.frageRs) }) : null))));
      // Eigene Angabe und Bescheid verschieden (Miete, Heizung, Wohnkosten): neutraler Hinweis, keine Bewertung
      if (ab.some((x) => x.eigen && !x.anzahl)) box.append(h('p', { class: 'note pb-eigen', 'data-t': 'pb.eigen.t', text: tA('pb.eigen.t', 'Deine eigene Angabe und der Betrag im Bescheid sind verschieden. Nimm deine Unterlagen mit zur Beratung, zum Beispiel Mietvertrag und Heizkostenabrechnung.') }));
    } else if (leerFelder(p).length) box.append(h('p', { class: 'pb-h', 'data-t': 'pb.keine.teil', text: tA('pb.keine.teil', 'Bei den eingetragenen Beträgen weicht der Bescheid nicht von der allgemeinen Rechnung ab. Nicht alle Beträge sind geprüft.') })); // Paket 1, Punkt 1
    else box.append(h('p', { class: 'pb-h', text: tA('pb.keine', 'Dein Bescheid stimmt mit der allgemeinen Rechnung überein, soweit SoLo sie prüfen kann. Bist du unsicher, frag eine Beratungsstelle.') }));
    box.append(h('div', { class: 'btns' },
      ab.length ? h('button', { type: 'button', class: 'btn primary', id: p + '-ber-mach', text: tA('pb.ber.btn', 'Liste für die Beratung'), onclick: () => berListe(p, r, ab) }) : null,
      findenKnopf(p)));
    if (ab.length && !nurOffen) box.append(h('p', { class: 'small muted', text: tA('pb.frist', 'Achte auf die Frist oben. Bis dahin kannst du vorsorglich Widerspruch einlegen und die Begründung später mit der Beratung nachreichen.') }));
    profiHinweis(box);
  }
  // Erst vergleichen, wenn die für die Rechnung nötigen Angaben da sind. Sonst nennt SoLo konkret, was fehlt:
  // Nach dem Einlesen stehen oft nur die Beträge des Bescheids da, und ohne Kinder oder Miete gäbe es einen Fehlalarm.
  const da = (v) => v != null && v !== '';
  function fehltNoch(box, liste) {
    if (!liste.length) return false;
    box.append(h('h2', { text: 'Ergebnis' }),
      h('p', { class: 'pp-fehlt-liste' }, h('strong', { 'data-t': 'pb.f.kopf', text: tA('pb.f.kopf', 'Es fehlen noch:') + ' ' }), liste.join(', ') + '.'),
      h('p', { class: 'small muted', 'data-t': 'pb.f.fuss', text: tA('pb.f.fuss', 'Erst wenn diese Angaben eingetragen sind, vergleicht SoLo den Bescheid. Vorher wäre der Vergleich nicht verlässlich.') }));
    return true;
  }
  // Ohne DOM: e wie aus leseBescheid (leere Zeilen schon weggelassen). Das Alter zählt nur bei Kindern (Regelbedarfsstufe);
  // bei Erwachsenen hängt der Regelbedarf nur davon ab, ob sie allein oder zu zweit sind.
  function fehltSGB2(e) {
    const b = e.bescheid, f = [];
    const kinder = e.personen.filter((p) => p.rolle !== 'erw');
    if (!e.personen.length) f.push('Personen der Bedarfsgemeinschaft');
    f.push(...offenListe('bs'));
    // Leere Zeile: zählt nicht mit, kann aber ein Partner ohne Einkommen sein – darum erst ausfüllen (Alter) oder mit × entfernen
    if (e.leereZeilen) f.push('Angaben in der leeren Personenzeile (z. B. das Alter eintragen oder die Zeile mit × entfernen)');
    if (kinder.some((p) => p.alter === '' && !GR_KAND[p.gruppe])) f.push('Alter jedes Kindes');
    if (!kinder.length && (b.kindergeld > 0 || b.mehrAE > 0)) f.push('Kinder (im Bescheid stehen Kindergeld oder Mehrbedarf für Alleinerziehende)');
    if (da(b.kdu) || da(b.zahlbetrag) || da(b.unterkunft) || da(b.heizung)) {
      if (!da(e.miete.tatsaechlich)) f.push('Miete');
      if (!da(e.miete.heizung)) f.push('Heizkosten (0, wenn keine)');
    }
    if (b.einkommen > 0 && !e.personen.some((p) => p.einkDa)) f.push('Einkommen der Personen (im Bescheid wird Einkommen angerechnet)');
    // Fehlerart „leeres Feld als 0“ (Prüfrunde 4, F4): Zahlbetrag nach SoLo nur mit Angabe zum Einkommen (0, wenn niemand Einkommen hat)
    else if (da(b.zahlbetrag) && e.personen.length && !e.personen.some((p) => p.einkDa)) f.push(tA('pb.f.einkBs', 'Einkommen der Personen (0 eintragen, wenn niemand Einkommen hat)'));
    else if (da(b.einkommen) || da(b.zahlbetrag)) f.push(...einkJePerson('bs', e.personen.map((p) => ({ erw: p.rolle === 'erw', da: p.einkDa, nurBrutto: p.brutto > 0 && !p.nettoDa, nurNetto: p.netto > 0 && !p.bruttoDa }))));
    // § 11b Abs. 2b SGB II hängt am Alter (unter 25): in Ausbildung laut Check und Alter leer → erst das Alter
    e.personen.forEach((p, i) => { if (p.ausb === 'ja' && p.alter === '' && p.einkDa) f.push(tA('pb.f.alterAusb', 'Alter von Person {n} (in Ausbildung: unter 25 Jahren bleibt mehr vom Lohn frei)', { n: String(i + 1) })); });
    f.push(...ungeprListe('bs'));
    if (!Object.values(b).some(da)) f.push('Beträge aus dem Bescheid');
    return f;
  }
  function zeigeBescheid() {
    pruefMerken(); // Eingaben im Fall speichern (nach dieser Aufgabe, pruefStand)
    const box = $('bs-erg'); box.replaceChildren(); widPruefen('bs');
    const st = bescheidStand(); $('bs-alter-info').hidden = !st.n;
    if (erkOffen.bs) erkFehlt('bs', st.fehlt); if (erkSperre('bs', box)) return;
    const e = st.e;
    if (!e.personen.length) { box.append(h('p', { text: 'Bitte zuerst die Personen eintragen.' })); return; }
    if (fehltNoch(box, st.fehlt)) return;
    const r = pruefeSGB2(e);
    box.append(h('h2', { text: 'Ergebnis' }));
    r.hinweise.forEach((t) => box.append(h('p', { class: 'note', text: t }))); ungeprHinweis(box, 'bs'); jahrHinweis(box, r); briefHinweise(box, 'bs', r);
    if (r.mit2b) box.append(h('p', { class: 'note', 'data-t': 'pb.bs.2b', text: tA('pb.bs.2b', 'Person unter 25 in Schule, Studium oder Ausbildung: Vom Lohn bleiben bis {wert} frei (§ 11b Abs. 2b SGB II), sofern die Ausbildung förderungsfähig ist. SoLo rechnet damit.', { wert: r.minijobBis > r.minijob ? eur(r.minijob) + ' / ' + eur(r.minijobBis) : eur(r.minijob) }) }));
    if (!profi()) { privatErgebnis(box, r, 'bs'); mietKarte(box, 'bs', r, zeigeBescheid); box.append(h('p', { class: 'small muted', text: r.grenzen })); return; }
    box.append(h('p', {}, r.zuWenigImMonat > 0 ? h('span', { class: 'big', text: `Vermutlich ${bisZu(r)}${eur(r.zuWenigImMonat)} im Monat zu wenig` }) : h('span', { class: 'big', text: 'Keine sichere Abweichung zu deinen Lasten gefunden' })));
    abweichungsKarten(box, r, 'Vergleich der Posten', 'bs'); mietKarte(box, 'bs', r, zeigeBescheid);
    if (r.zahlbetrag) box.append(h('p', { class: 'small', text: `Zahlbetrag nach SoLo${ohneMiete(r)} ${eur(r.zahlbetrag.erwartet)}${r.zahlbetrag.mitSofortzuschlag ? ` (mit ${eur(r.erwartet.sofortzuschlag)} Sofortzuschlag für Kinder, § 72 SGB II)` : ''}, im Bescheid ${eur(r.zahlbetrag.bescheid)}.${r.zahlbetrag.sofortzuschlagMoeglich ? ` Dazu kommt möglicherweise der Sofortzuschlag für Kinder von ${eur(r.zahlbetrag.sofortzuschlagMoeglich)} (§ 72 SGB II), falls er nicht gesondert gezahlt wird.` : ''}` }));
    box.append(h('p', { class: 'small muted', text: r.grenzen }));
  }
  // Widerspruch mit Zahlen-Begründung nur, wenn der Vergleich vollständig ist. Fehlen Angaben, entsteht ein fristwahrender Widerspruch
  // ohne Zahlen („Begründung folgt“), und SoLo sagt, was fehlt. Gleich für alle Bescheid-Prüfungen.
  // Privatansicht: nie eine Begründung, sondern ein fristwahrender Widerspruch („Die Begründung reiche ich nach.“)
  function widPunkte(r, fehlt) { return fehlt.length || !profi() ? [] : Widerspruch.punkteSGB2(r); }
  function widHinweis(p, r, fehlt, datum, extra) {
    const el = $(p + '-frist');
    if (!profi()) { // Privatansicht: Hinweis, die Begründung mit einer Beratung zu erarbeiten
      el.classList.toggle('frist', !!datum);
      if (datum && fristVorbei(p, datum)) { el.textContent = fristText(datum, p) + ' ' + tA('pb.ue.t', 'Dieses Schreiben hat noch keine Begründung. Erarbeite sie mit einer Beratungsstelle und reiche sie nach. Ohne Begründung weiß die Stelle nicht, was sie prüfen soll.'); return; } // Frist vorbei: kein „wahrt die Frist“
      el.textContent = pbWid() + ' ' + (datum ? fristText(datum, p) + (extra || '') : tA('bp.datum.t', 'Trag das Datum ein. Dann zeigt SoLo sofort, bis wann du Widerspruch einlegen kannst.'));
      return;
    }
    el.classList.toggle('frist', !!datum); // Frist-Muster nur mit Datum
    if (datum && fristVorbei(p, datum)) { el.textContent = fristText(datum, p); return; } // kein „wahrt die Frist“, wenn sie vorbei ist
    const vor = fehlt.length ? tA('bp.wid.fehlt', 'Es fehlen noch: {liste}. Darum steht im Widerspruch noch keine Begründung mit Zahlen. Er wahrt trotzdem die Frist. Die Begründung reichst du nach.', { liste: fehlt.join(', ') }) + ' '
      : r.gruende.length ? '' : tA('bp.wid.keinGrund', 'SoLo hat keinen Grund gefunden. Der Widerspruch hat darum noch keine Begründung.') + ' ';
    el.textContent = vor + (datum ? fristText(datum, p) + (extra || '') : tA('bp.datum.t', 'Trag das Datum ein. Dann zeigt SoLo sofort, bis wann du Widerspruch einlegen kannst.'));
  }
  const pbWid = () => tA('pb.wid.t', 'Dieser Widerspruch hat noch keine Begründung. Er wahrt die Frist, wenn er unterschrieben ist und vor Fristende bei der Stelle ankommt. Erarbeite die Begründung mit einer Beratungsstelle und reiche sie nach.');
  function macheBescheidWiderspruch(opt) {
    if (erkOffen.bs) { $('bs-frist').textContent = erkWarte(); return; }
    const st = bescheidStand(), e = st.e, fehlt = st.fehlt;
    const r = pruefeSGB2(e), punkte = widPunkte(r, fehlt);
    const t = Widerspruch.text(Object.assign({ art: 'sgb2', absender: absVon('bs'), stelle: { name: $('bs-jc').value.trim() }, bescheidDatum: $('bs-datum').value, zeichen: $('bs-bg').value.trim(), heute: heute(), punkte, akteneinsicht: profi() && !fehlt.length && r.gruende.some((g) => g.key === 'kdu' || g.key === 'mietfrage'), fristwahrend: !profi() }, widArt('bs', $('bs-datum').value, opt)));
    if (widFrage('bs', t, opt)) return;
    $('bs-wid-text').value = t; $('bs-wid-text').hidden = false; $('bs-wid-copy').hidden = false;
    widHinweis('bs', r, fehlt, $('bs-datum').value); widFragen('bs', r, punkte); widMerken('bs');
    merkKnopf('bs', widEintrag('jc', $('bs-datum').value));
    if (opt && opt.ue === true) $('bs-wid-text').scrollIntoView({ block: 'center' });
  }

  // ---------------- Bescheid Grundsicherung im Alter ----------------
  function leseGSA() {
    const zwei = $('ga-zahl').value === '2';
    const cg = checkAngaben.ga || {}, voll = (i, ...ids) => ids.some((id) => $(id + i).value !== '');
    const person = (i) => ({ wfbm: !!(cg.wfbm || [])[i - 1], da: voll(i, 'ga-rente', 'ga-brutto', 'ga-zus', 'ga-lohn', 'ga-lohnb', 'ga-sonst'), renteDa: voll(i, 'ga-rente'), lohnDa: voll(i, 'ga-lohn'), renteNetto: +$('ga-rente' + i).value || 0, renteBrutto: +$('ga-brutto' + i).value || 0, zusatzRente: +$('ga-zus' + i).value || 0, lohnNetto: +$('ga-lohn' + i).value || 0, lohnBrutto: +$('ga-lohnb' + i).value || 0, sonstiges: +$('ga-sonst' + i).value || 0, eg: egAus($('ga-sonst' + i).dataset, +$('ga-sonst' + i).value || 0), versicherungen: +$('ga-vers' + i).value || 0, grundrente33: $('ga-gr' + i).checked, mzG: $('ga-g' + i).checked });
    const einkDa = (zwei ? [1, 2] : [1]).some((i) => ['ga-rente', 'ga-brutto', 'ga-zus', 'ga-lohn', 'ga-lohnb', 'ga-sonst'].some((id) => $(id + i).value !== ''));
    return { personen: zwei ? [person(1), person(2)] : [person(1)], kap: cg.kap, eigentum: !!cg.eigentum, andere: !!cg.andere, einkDa, datum: isoGut($('ga-datum').value) ? $('ga-datum').value : '', gemischt: !!gemischt.ga, warmwasserDezentral: $('ga-ww').checked, miete: { tatsaechlich: wert('ga-miete'), heizung: wert('ga-heiz') },
      bescheid: { regel: wert('ga-b-regel'), mehrG: wert('ga-b-g'), mehrWW: wert('ga-b-ww'), mehrSonst: ['ga-b-g', 'ga-b-ww'].every((id) => $(id).value === '') ? mehrStand.ga : null, kdu: wert('ga-b-kdu'), unterkunft: wert('ga-b-miete'), heizung: wert('ga-b-heiz'), einkommen: wert('ga-b-eink'), zahlbetrag: wert('ga-b-zahl'), aufrechnung: aufrFuer('ga') } };
  }
  function fehltGSA(e) {
    const b = e.bescheid, f = [];
    // Fehlerart „leeres Feld als 0“ (Prüfrunde 4, F4): SoLo zeigt immer einen Zahlbetrag, darum Miete, Heizung und Einkommen immer Pflicht
    if (!da(e.miete.tatsaechlich)) f.push('Miete'); if (!da(e.miete.heizung)) f.push('Heizkosten (0, wenn keine)');
    if (b.einkommen > 0 && !e.einkDa) f.push('Rente oder anderes Einkommen (im Bescheid wird Einkommen angerechnet)');
    else if (!e.einkDa) f.push(tA('pb.f.einkGa', 'Rente oder anderes Einkommen (0, wenn keins)'));
    else f.push(...einkJePerson('ga', e.personen.map((p) => ({ erw: true, da: p.da, ausz: p.renteDa ? 0 : p.renteBrutto, nurBrutto: p.lohnBrutto > 0 && !p.lohnDa }))));
    f.push(...offenListe('ga'), ...ungeprListe('ga'));
    if (!Object.values(b).some(da)) f.push('Beträge aus dem Bescheid'); // ohne Bescheidwerte kein Vergleich (Fund B, dritte Prüfrunde 13.12.2026)
    return f;
  }
  function zeigeGSA() {
    pruefMerken();
    $('ga-p2').hidden = $('ga-zahl').value !== '2';
    const box = $('ga-erg'); box.replaceChildren(); widPruefen('ga');
    if (erkOffen.ga) erkFehlt('ga', fehltGSA(leseGSA())); if (erkSperre('ga', box)) return;
    const e = leseGSA();
    if (fehltNoch(box, fehltGSA(e))) return;
    const r = pruefeGSA(e);
    box.append(h('h2', { text: 'Ergebnis' }));
    (r.hinweise || []).forEach((t) => box.append(h('p', { class: 'note', text: t }))); ungeprHinweis(box, 'ga'); jahrHinweis(box, r); briefHinweise(box, 'ga', r);
    if (!profi() && r.posten.length) { privatErgebnis(box, r, 'ga'); mietKarte(box, 'ga', r, zeigeGSA); box.append(h('p', { class: 'small muted', text: r.grenzen })); return; }
    box.append(
      h('p', {}, h('span', { class: 'big', text: r.posten.length ? (r.zuWenigImMonat > 0 ? `Vermutlich ${bisZu(r)}${eur(r.zuWenigImMonat)} im Monat zu wenig` : r.gruende.length || r.posten.some((p) => p.wirkung === 'pruefen') ? 'Bitte prüfen' : 'Keine Abweichung zu deinen Lasten gefunden') : `Nach SoLo: ${eur(r.erwartet.zahlbetrag)} Grundsicherung im Monat` })),
      h('p', { class: 'small', text: `Nach SoLo${ohneMiete(r)}: Bedarf ${eur(r.erwartet.bedarf)}, anzurechnendes Einkommen ${eur(r.erwartet.einkommen)}, Zahlbetrag ${eur(r.erwartet.zahlbetrag)}.` }));
    if (r.posten.length) { abweichungsKarten(box, r, 'Vergleich Grundsicherung im Alter', 'ga'); mietKarte(box, 'ga', r, zeigeGSA); }
    const zB = r.erwartet.zahlbetragBrutto > r.erwartet.zahlbetrag + 1 ? ` (mit 30 % Freibetrag vom Bruttolohn: ${eur(r.erwartet.zahlbetragBrutto)})` : '';
    if (r.zahlbetrag) box.append(h('p', { class: 'small', text: `Zahlbetrag nach SoLo${ohneMiete(r)} ${eur(r.zahlbetrag.erwartet)}${zB}, im Bescheid ${eur(r.zahlbetrag.bescheid)}.` }));
    box.append(h('p', { class: 'small muted', text: r.grenzen }));
  }
  function macheGSAWiderspruch(opt) {
    if (erkOffen.ga) { $('ga-frist').textContent = erkWarte(); return; }
    const e = leseGSA(), fehlt = fehltGSA(e), r = pruefeGSA(e), punkte = widPunkte(r, fehlt);
    const t = Widerspruch.text(Object.assign({ art: 'gsa', sgb12: (briefStand.ga || {}).leistung || null, absender: absVon('ga'), stelle: { name: $('ga-stelle').value.trim() }, bescheidDatum: $('ga-datum').value, zeichen: $('ga-az').value.trim(), heute: heute(), punkte, akteneinsicht: profi() && !fehlt.length && r.gruende.some((g) => g.key === 'kdu' || g.key === 'mietfrage'), fristwahrend: !profi() }, widArt('ga', $('ga-datum').value, opt)));
    if (widFrage('ga', t, opt)) return;
    $('ga-wid-text').value = t; $('ga-wid-text').hidden = false; $('ga-wid-copy').hidden = false;
    widHinweis('ga', r, fehlt, $('ga-datum').value); widFragen('ga', r, punkte); widMerken('ga');
    merkKnopf('ga', widEintrag('sa', $('ga-datum').value));
    if (opt && opt.ue === true) $('ga-wid-text').scrollIntoView({ block: 'center' });
  }

  // ---------------- Bescheid Wohngeld ----------------
  let wz = 0;
  const ARTEN = [['lohn', 'Lohn'], ['rente', 'Rente'], ['rente33', 'Rente mit 33 Jahren Grundrentenzeiten'], ['selbst', 'Gewinn (selbstständig)'], ['alg', 'Arbeitslosengeld I'], ['kg', 'Krankengeld'], ['eg', 'Elterngeld'], ['waisen', 'Waisenrente (Kind)'], ['ohne', 'nur Unterhalt / kein Einkommen']];
  function wgZeile(w) {
    wz++; const n = wz; w = w || {};
    const art = h('select', { id: `wm-art-${n}`, 'aria-label': `Einkommen ${n}: Art` }, ARTEN.map(([v, t]) => h('option', { value: v, text: t, selected: v === (w.art || 'lohn') })));
    // Fehlerart „Pauschalabzug fest vorbelegt“ (Prüfrunde 4, F5): Ohne eigene Wahl ist der Abzug offen (§ 16 WoGG: 10 % für Steuern nur, wenn sie
    // voraussichtlich zu zahlen sind; https://www.gesetze-im-internet.de/wogg/__16.html, abgerufen 14.12.2026). SoLo rechnet mit dem kleineren Abzug
    // (höheres Einkommen, nie ein falsches „zu wenig“), der um 10 % höhere passt ebenfalls: Lohn 20/30 %, Rente 10/20 %. Bis 14.12.2026: Lohn fest 30 %.
    if (w.abzug == null && !w.art) { w = Object.assign({}, w, { abzug: 20, abzugOffen: true }); }
    const abz = h('select', { id: `wm-abz-${n}`, 'aria-label': `Einkommen ${n}: Pauschalabzug` }, [0, 10, 20, 30].map((p) => h('option', { value: p, text: p + ' %', selected: p === (w.abzug != null ? w.abzug : 20) })));
    // Elterngeld: kein Pauschalabzug, dafür Basiselterngeld oder ElterngeldPlus und Kinder dieser Geburt (Freibetrag § 10 BEEG, BescheidWG egFrei).
    // „Weiß ich nicht“ = egPlus fehlt (dann vorsichtige Spanne). Vorbelegt aus dem Check (Frage „Bekommst du Basiselterngeld oder ElterngeldPlus?“).
    const egWert = w.egPlus === true ? 'plus' : w.egPlus === false ? 'basis' : '';
    const egArt = h('select', { id: `wm-eg-${n}`, 'aria-label': `Einkommen ${n}: Basiselterngeld oder ElterngeldPlus` },
      [['', 'Weiß ich nicht'], ['basis', 'Basiselterngeld'], ['plus', 'ElterngeldPlus']].map(([v, t]) => h('option', { value: v, text: t, selected: v === egWert })));
    const egK = h('select', { id: `wm-egk-${n}`, 'aria-label': `Einkommen ${n}: Kinder bei dieser Geburt` },
      [[1, 'ein Kind'], [2, 'Zwillinge'], [3, 'Drillinge oder mehr']].map(([v, t]) => h('option', { value: v, text: t, selected: v === (Number(w.egKinder) || 1) })));
    const egBox = h('div', { class: 'wm-eg' }, egArt, egK);
    const egZeigen = () => { const eg = art.value === 'eg'; abz.hidden = eg; egBox.hidden = !eg; };
    art.addEventListener('change', egZeigen); egZeigen();
    // bruttoFehlt: aus dem Check nur der ausgezahlte Betrag (Prüfung wartet auf das Brutto); abzugOffen: Pauschalabzug 0 oder 10 % (Minijob, Befreiung unbekannt)
    const tr = h('tr', { 'data-abzug-fest': w.abzug != null && !w.abzugOffen ? '1' : null, 'data-person': w.person != null ? String(w.person) : null, 'data-abzug-bis': w.abzugBis != null ? String(w.abzugBis) : null, 'data-brutto-fehlt': w.bruttoFehlt ? '1' : null, 'data-abzug-offen': w.abzugOffen ? '1' : null, 'data-minijob': w.minijob ? '1' : null, 'data-mj-auto': w.mjAuto ? String(w.mjAuto) : null, 'data-azubi': w.azubi ? String(w.azubi === true ? '1' : w.azubi) : null, 'data-ausbezahlt': w.bruttoFehlt && w.ausbezahlt ? String(w.ausbezahlt) : null }, h('td', {}, art),
      h('td', {}, h('input', { type: 'number', min: '0', step: '0.01', inputmode: 'decimal', id: `wm-b-${n}`, 'aria-label': `Einkommen ${n}: brutto im Monat`, value: w.brutto || '' })),
      h('td', {}, abz, egBox),
      h('td', {}, h('input', { type: 'number', min: '0', step: '0.01', inputmode: 'decimal', id: `wm-u-${n}`, 'aria-label': `Einkommen ${n}: Unterhalt im Monat`, value: w.unterhalt || '' })),
      h('td', {}, h('button', { type: 'button', class: 'btn', 'aria-label': `Einkommen ${n} entfernen`, onclick: () => { tr.remove(); zeigeWG(); } }, '×')));
    // selbst gewählt: gilt als geprüft. Schon bei „input“: Der Browser meldet es vor „change“, sonst stellt die Neuberechnung den alten Wert wieder ein (N2)
    for (const a of ['input', 'change']) abz.addEventListener(a, () => { delete tr.dataset.abzugOffen; delete tr.dataset.abzugBis; delete tr.dataset.abzugVor; tr.dataset.abzugGewaehlt = '1'; });
    // Art gewechselt, Abzug nicht selbst gewählt: Vorbelegung der neuen Art (Lohn 20/30 %, Rente 10/20 % offen; Krankengeld 10 %, Arbeitslosengeld 0 %)
    // Waisenrente: bis zur Altersgrenze des § 10 Abs. 2 SGB V beitragsfrei (§ 237 SGB V) → 0 %, 10 % passt (Fable PR #366, Nachprüfung)
    // Selbstständige: keine Pauschale für Werbungskosten (§ 9a EStG nur Arbeitslohn); welche Beiträge sie zahlen, ist offen: 0 bis 30 % (Fund 2)
    const ART_ABZUG = { selbst: [0, true], lohn: [20, true], rente: [10, true], rente33: [10, true], waisen: [0, true], kg: [10, false], alg: [0, false], ohne: [0, false] };
    for (const a of ['input', 'change']) art.addEventListener(a, () => {
      delete tr.dataset.minijob; delete tr.dataset.azubi; delete tr.dataset.abzugBis; delete tr.dataset.abzugVor; delete tr.dataset.abzugFest;
      const v = ART_ABZUG[art.value];
      if (tr.dataset.abzugGewaehlt || !v) { delete tr.dataset.abzugOffen; return; }
      abz.value = String(v[0]); if (v[1]) tr.dataset.abzugOffen = '1'; else delete tr.dataset.abzugOffen; if (art.value === 'selbst') tr.dataset.abzugBis = '30';
    });
    $('wg-mitglieder').append(tr);
  }
  // Mietenstufe aus dem Check: Für Bescheide mit Datum vor 2027 gilt die alte Stufe des Orts (§ 41 Abs. 2 WoGG; Fund F3, 19.12.2026).
  // Selbst geänderte Stufe bleibt stehen.
  let wgStufen = null;
  const wgStufeSoll = () => { const d = $('wg-datum').value; return isoGut(d) && +d.slice(0, 4) < 2027 ? wgStufen.alt : wgStufen.neu; }; // alte Stufe unbekannt: Feld leer („Bitte wählen“), nie die neue
  function wgStufeSetzen() {
    if (!wgStufen) return;
    const s = $('wg-stufe'); if (wgStufen.hand) return;
    const v = wgStufeSoll(); if (s.querySelector(`option[value="${v}"]`)) s.value = v;
  }
  $('wg-stufe').addEventListener('change', () => { if (wgStufen) wgStufen.hand = true; });
  for (const a of ['input', 'change']) $('wg-datum').addEventListener(a, () => { wgStufeSetzen(); wgMiniSetzen(); });
  // Minijob-Grenze nach dem Datum des Bescheids, sonst heute; bei geändertem Datum wird die Kennung der Lohnzeilen aus dem Check neu gesetzt
  // (Prüfrunde 9, A5, Test [r9-wgmini]: Lohn zwischen 603 und 633 €, Datum von Hand → richtiger Bescheid „weicht ab“)
  const wgMjGrenze = (d) => { const RR = Rules.RULES, j = +String(isoGut(d) ? d : heute()).slice(0, 4); return j >= 2027 && RR.minijob2027 ? RR.minijob2027 : RR.minijob; };
  function wgMiniSetzen() {
    // Jede Lohnzeile nach ihrem jetzigen Betrag, auch nachgetragene und neue (Prüfrunde 9, Bescheid, Fund 3, Test [r9-wglohn]); nicht: Azubi, Werkstatt
    // und fest vorgegebener Abzug (abzugFest)
    const mj = wgMjGrenze($('wg-datum').value), unberuehrt = tabStand.wg != null && tabStand.wg === tabSig('wg'); // selbst geänderte Zeilen bleiben eigene Eingaben
    for (const tr of $('wg-mitglieder').children) {
      const b = tr.querySelector('input').value, s = tr.querySelectorAll('select');
      if (!(+b > 0) || s[0].value !== 'lohn' || tr.dataset.azubi || tr.dataset.abzugFest) continue;
      const mini = +b <= mj; if (mini === !!tr.dataset.minijob) continue;
      if (mini) tr.dataset.minijob = '1'; else delete tr.dataset.minijob;
      if (tr.dataset.abzugGewaehlt) continue; // selbst gewählter Abzug bleibt, nur die Kennung (Pauschbetrag) folgt dem Betrag
      s[1].value = mini ? '0' : '20'; tr.dataset.abzugVor = s[1].value; tr.dataset.abzugOffen = '1';
    }
    wgAbzugPool(); if (unberuehrt) tabStand.wg = tabSig('wg');
  }
  function wgAbzugPool() {
    const proPerson = {};
    for (const tr of $('wg-mitglieder').children) if (tr.dataset.abzugVor && tr.dataset.abzugOffen) { tr.querySelectorAll('select')[1].value = tr.dataset.abzugVor; if (tr.querySelector('select').value === 'selbst') tr.dataset.abzugBis = '30'; else delete tr.dataset.abzugBis; } // Gruppe neu bilden
    // Arbeitslosengeld derselben Person (0 %) gehört mit in die Spanne (Fable-Nachprüfung, optional umgesetzt)
    for (const tr of $('wg-mitglieder').children) if (tr.dataset.person && (tr.dataset.abzugOffen || tr.querySelector('select').value === 'alg')) (proPerson[tr.dataset.person] = proPerson[tr.dataset.person] || []).push(tr);
    Object.values(proPerson).filter((l) => l.length > 1 && l.some((tr) => tr.dataset.abzugOffen)).forEach((l) => {
      const vor = (tr) => +(tr.dataset.abzugVor || (tr.dataset.abzugVor = tr.querySelectorAll('select')[1].value)), ab = l.map((tr) => (tr.querySelector('select').value === 'selbst' ? 30 : vor(tr) + (tr.dataset.abzugOffen ? 10 : 0))), lo = Math.min(...l.map(vor)), hi = Math.min(30, Math.max(...ab));
      l.forEach((tr) => { tr.querySelectorAll('select')[1].value = String(lo); tr.dataset.abzugOffen = '1'; tr.dataset.abzugBis = String(hi); });
    });
  }
  // Nur für Bescheide ab 2027 (Monate davor nach altem Recht, § 41 Abs. 1 WoGG) und nur, solange die Stufe aus dem Check dasteht
  function wgStufeAlt() {
    const d = $('wg-datum').value;
    if (!wgStufen || $('wg-stufe').value !== wgStufen.neu || (isoGut(d) && +d.slice(0, 4) < 2027)) return {};
    return wgStufen.alt ? { stufeAlt: +wgStufen.alt } : { stufeAltOffen: true };
  }
  function leseWG() {
    const mitglieder = [...$('wg-mitglieder').children].map((tr) => {
      const s = tr.querySelectorAll('select'), i = tr.querySelectorAll('input'), m = { art: s[0].value, abzug: +s[1].value, brutto: +i[0].value || 0, unterhalt: +i[1].value || 0, einkDa: s[0].value === 'ohne' || i[0].value !== '' || i[1].value !== '' || !!tr.dataset.bruttoFehlt };
      m.person = tr.dataset.person || ''; // Werbungskosten-Pauschale je Person (bescheid-wg.js)
      if (m.art === 'eg') { const a = s[2].value; if (a) m.egPlus = a === 'plus'; m.egKinder = +s[3].value || 1; }
      if (tr.dataset.abzugOffen) m.abzugOffen = true;
      if (tr.dataset.abzugOffen && tr.dataset.abzugBis) m.abzugBis = +tr.dataset.abzugBis;
      if (tr.dataset.minijob && m.art === 'lohn') m.minijob = true;
      if (tr.dataset.azubi && m.art === 'lohn') m.azubi = tr.dataset.azubi; // '1' (20 %) oder 'gv' (bis zur Geringverdienergrenze, 0 %)
      if (tr.dataset.bruttoFehlt && !(m.brutto > 0)) m.bruttoFehlt = { art: m.art, ausbezahlt: +tr.dataset.ausbezahlt || 0 };
      return m;
    });
    // Unterhaltsvorschuss möglich, solange keine Zeile mehr Unterhalt hat als laut Check (eine 0 im Feld „Unterhalt“ = kommt nichts)
    const cw = checkAngaben.wg || {}, uRoh = [...$('wg-mitglieder').children].map((tr) => tr.querySelectorAll('input')[1].value), uSumme = uRoh.reduce((s, v) => s + (+v || 0), 0);
    const uOffen = cw.uvg > 0 && !uRoh.some((v) => v !== '' && +v === 0) ? Math.max(0, cw.uvg - Math.max(0, uSumme - cw.start)) : 0;
    return { uvgOffen: uOffen, kap: cw.kap, eigentum: !!cw.eigentum, andere: !!cw.andere, datum: isoGut($('wg-datum').value) ? $('wg-datum').value : '', personen: +$('wg-n').value || 1, stufe: +$('wg-stufe').value || 0, ...wgStufeAlt(), bruttokalt: +$('wg-kalt').value || 0, schwerbehindert: +$('wg-sb').value || 0, alleinerziehend: $('wg-ae').checked, mitglieder,
      bescheid: { miete: wert('wg-b-miete'), einkommen: wert('wg-b-eink'), wohngeld: wert('wg-b-wg'), bruttokalt: wert('wg-b-kalt'), personen: wert('wg-b-n') } };
  }
  function fehltWG(e) {
    const b = e.bescheid, f = [];
    // Fehlerart „leeres Feld als 0“ (Prüfrunde 4, F4): SoLo rechnet immer einen Wohngeldbetrag, darum Miete, Mietenstufe und Einkommen
    // (oder ausdrücklich „kein Einkommen“) immer Pflicht. Bis 14.12.2026: ohne Angaben „77,00 € Wohngeld“, Mietenstufe fest III.
    if (!(+$('wg-n').value >= 1)) f.push(tA('pb.f.personen', 'Personen im Haushalt')); // leer oder 0: nie still 1 (Fable PR #366) // bis 14.12.2026 mit 1 vorbelegt: Personenzahl aus dem Check kam nie an
    if ($('wg-kalt').value === '') f.push('Miete ohne Heizung');
    if (!(e.stufe >= 1)) f.push(tA('pb.f.stufe', 'Mietenstufe (steht im Bescheid)'));
    if (b.einkommen > 0 && !e.mitglieder.some((m) => m.einkDa)) f.push('Einkommen im Haushalt (im Bescheid steht ein Gesamteinkommen)');
    else if (!e.mitglieder.some((m) => m.einkDa)) f.push(tA('pb.f.einkWg', 'Einkommen im Haushalt (Art „nur Unterhalt / kein Einkommen“ wählen, wenn niemand Einkommen hat)'));
    // Einkommen aus dem Check ohne Brutto: Wohngeld rechnet mit dem Bruttobetrag (§ 14 WoGG), der ausgezahlte Betrag reicht nicht
    e.mitglieder.forEach((m) => { if (m.bruttoFehlt) f.push(`Bruttobetrag für ${(ARTEN.find((a) => a[0] === m.bruttoFehlt.art) || [0, 'Einkommen'])[1]} aus deinem Check${m.bruttoFehlt.ausbezahlt ? ` (ausgezahlt ${eurZ(m.bruttoFehlt.ausbezahlt)})` : ''}`); });
    f.push(...ungeprListe('wg'));
    return f;
  }
  function zeigeWG() {
    pruefMerken();
    const box = $('wg-erg'); box.replaceChildren(); wgMiniSetzen(); widPruefen('wg');
    { const ms = leseWG().mitglieder; if ($('wg-kg-hinweis')) $('wg-kg-hinweis').hidden = !ms.some((m) => m.art === 'kg'); // Hinweise „SoLo rechnet mit …“ nur, solange der Abzug offen ist (nach eigener Wahl nicht mehr; Fable-Nachprüfung 14.12.2026, D)
      const offen = (f) => ms.some((m) => m.abzugOffen && f(m));
      if ($('wg-mini-hinweis')) $('wg-mini-hinweis').hidden = !offen((m) => m.minijob);
      if ($('wg-lohn-hinweis')) $('wg-lohn-hinweis').hidden = !offen((m) => m.art === 'lohn' && !m.minijob && m.azubi !== 'gv');
      if ($('wg-rente-hinweis')) $('wg-rente-hinweis').hidden = !offen((m) => m.art === 'rente' || m.art === 'rente33');
      if ($('wg-waisen-hinweis')) $('wg-waisen-hinweis').hidden = !ms.some((m) => m.art === 'waisen');
      if ($('wg-person-hinweis')) $('wg-person-hinweis').hidden = !offen((m) => m.abzugBis != null && m.art !== 'selbst');
      if ($('wg-azubi-hinweis')) $('wg-azubi-hinweis').hidden = !offen((m) => m.azubi === '1');
      if ($('wg-azubi-gv-hinweis')) $('wg-azubi-gv-hinweis').hidden = !offen((m) => m.azubi === 'gv'); }
    if (erkOffen.wg) erkFehlt('wg', fehltWG(leseWG())); if (erkSperre('wg', box)) return;
    const e = leseWG();
    if (fehltNoch(box, fehltWG(e))) return;
    const r = pruefeWG(e);
    box.append(h('h2', { text: 'Ergebnis' })); ungeprHinweis(box, 'wg'); jahrHinweis(box, r); briefHinweise(box, 'wg', r);
    // 10-€-Grenze (ungerundet 9,50 bis 9,99 €): SoLo zeigt beide möglichen Beträge, nicht 0 € (Fable-Rechtsprüfung 12.12.2026).
    // Anlage 3 Nr. 3 WoGG rundet kaufmännisch, § 21 Nr. 1 WoGG: unter 10 € kein Wohngeld; der amtliche Rechner zeigt hier mal 0 €, mal 10 €.
    const rr = r.rechnung, wgText = eurE({ erwartet: rr.wohngeld, erwartetAlt: rr.wohngeldGrenz });
    const grenzSatz = () => rr.neu ? h('p', { class: 'small', 'data-t': 'pb.wg.grenz27', text: tA('pb.wg.grenz27', 'Knapp an der 15-€-Grenze: Unter 15 € im Monat gibt es ab 2027 kein Wohngeld (§ 21 Abs. 1 Nr. 1 WoGG). Ob vor oder nach dem Runden verglichen wird, ist nicht sicher. 0 € und 15 € können im Bescheid stehen.') }) : h('p', { class: 'small', 'data-t': 'pb.wg.grenz', text: tA('pb.wg.grenz', 'Knapp an der 10-€-Grenze: Das Gesetz rundet das Wohngeld auf volle Euro, unter 10 € gibt es keins (Anlage 3 Nr. 3 und § 21 Nr. 1 WoGG). Der amtliche Wohngeldrechner zeigt in solchen Fällen mal 0 €, mal 10 €. Beides kann im Bescheid stehen.') });
    if (!profi() && r.posten.length) {
      privatErgebnis(box, r, 'wg');
      if (rr.grenz10) box.append(h('p', { class: 'small', 'data-t': 'pb.wg.rechnung', text: tA('pb.wg.rechnung', 'Allgemeine Rechnung: {wert} Wohngeld im Monat', { wert: eurE({ erwartet: rr.wohngeld, erwartetAlt: rr.wohngeldGrenz }) }) }), grenzSatz());
      box.append(h('p', { class: 'small muted', text: r.grenzen })); return;
    }
    box.append(
      h('p', {}, h('span', { class: 'big', text: r.posten.length ? (r.zuWenigImMonat > 0 ? `Vermutlich ${eur(r.zuWenigImMonat)} Wohngeld im Monat zu wenig` : r.gruende.length || r.posten.some((p) => p.wirkung === 'pruefen') ? 'Abweichung gefunden, bitte prüfen' : 'Keine Abweichung zu deinen Lasten gefunden') : `Nach SoLo: ${wgText} Wohngeld im Monat` })),
      h('p', { class: 'small', text: `Nach SoLo: Miete ${eur(rr.miete)} (Höchstbetrag ${eur(rr.hoechstbetrag)} plus Heizkostenkomponente ${eur(rr.heizkomponente)}), Einkommen ${eur(rr.einkommen)}, Wohngeld ${wgText}.` }),
      ...(rr.grenz10 ? [grenzSatz()] : []));
    if (r.posten.length) abweichungsKarten(box, r, 'Vergleich Wohngeld', 'wg');
    box.append(h('p', { class: 'small muted', text: r.grenzen }));
  }
  const WG_KLAGE = 'Wohngeld: In manchen Bundesländern gibt es keinen Widerspruch. Dann ist nur die Klage beim Verwaltungsgericht möglich, mit derselben Frist. In anderen Bundesländern, zum Beispiel in Bayern, geht beides: Widerspruch oder gleich Klage. Was für dich gilt, steht in der Rechtsbehelfsbelehrung am Ende des Bescheids.';
  function macheWGWiderspruch(opt) {
    if (erkOffen.wg) { $('wg-frist').textContent = erkWarte(); return; }
    const e = leseWG(), fehlt = fehltWG(e), r = pruefeWG(e), punkte = widPunkte(r, fehlt);
    const t = Widerspruch.text(Object.assign({ art: 'wohngeld', absender: absVon('wg'), stelle: { name: $('wg-stelle').value.trim() }, bescheidDatum: $('wg-datum').value, zeichen: $('wg-az').value.trim(), heute: heute(), punkte, fristwahrend: !profi() }, widArt('wg', $('wg-datum').value, opt)));
    if (widFrage('wg', t, opt)) return;
    $('wg-wid-text').value = t; $('wg-wid-text').hidden = false; $('wg-wid-copy').hidden = false;
    widHinweis('wg', r, fehlt, $('wg-datum').value, ' ' + tA('fri.wid.wg', WG_KLAGE)); widFragen('wg', r, punkte); widMerken('wg');
    merkKnopf('wg', widEintrag('wg', $('wg-datum').value));
    if (opt && opt.ue === true) $('wg-wid-text').scrollIntoView({ block: 'center' });
  }

  // ---------------- Bescheid Kinderzuschlag ----------------
  let kz = 0;
  function kzKind(w) {
    kz++; const n = kz; w = w || {};
    const tr = h('tr', { 'data-gruppe': GR_KAND[w.gruppe] ? w.gruppe : null },
      h('td', {}, h('input', { type: 'number', min: '0', max: '24', step: '1', inputmode: 'numeric', id: `kk-a-${n}`, 'aria-label': `Kind ${n}: Alter`, value: w.alter != null ? w.alter : '', placeholder: GRUPPE[w.gruppe] || null })),
      h('td', {}, h('input', { type: 'number', min: '0', step: '0.01', inputmode: 'decimal', id: `kk-u-${n}`, 'aria-label': `Kind ${n}: Unterhalt oder Unterhaltsvorschuss im Monat`, value: w.unterhalt || '' })),
      h('td', {}, h('input', { type: 'number', min: '0', step: '0.01', inputmode: 'decimal', id: `kk-e-${n}`, 'aria-label': `Kind ${n}: eigenes Einkommen im Monat`, value: w.eigenes || '' })),
      h('td', {}, h('button', { type: 'button', class: 'btn', 'aria-label': `Kind ${n} entfernen`, onclick: () => { tr.remove(); zeigeKiZ(); } }, '×')));
    $('kz-kinder').append(tr);
  }
  function leseKiZ() {
    const zwei = $('kz-zahl').value === '2';
    const daK = (i) => ({ bruttoDa: $('kz-b' + i).value !== '', nettoDa: $('kz-n' + i).value !== '', da: ['kz-b', 'kz-n', 'kz-s'].some((id) => $(id + i).value !== '') }), ck = checkAngaben.kz || {};
    const eltern = [{ ...daK(1), brutto: +$('kz-b1').value || 0, netto: +$('kz-n1').value || 0, sonstiges: +$('kz-s1').value || 0, eg: egAus($('kz-s1').dataset, +$('kz-s1').value || 0) }];
    if (zwei) eltern.push({ ...daK(2), brutto: +$('kz-b2').value || 0, netto: +$('kz-n2').value || 0, sonstiges: +$('kz-s2').value || 0, eg: egAus($('kz-s2').dataset, +$('kz-s2').value || 0) });
    // Alter leer bleibt leer (kein geratenes Alter); mit Altersgruppe aus dem Check rechnet kizStand, wenn die Gruppe reicht
    const kinder = [...$('kz-kinder').children].map((tr) => { const i = tr.querySelectorAll('input'); return { alter: i[0].value === '' ? '' : +i[0].value, gruppe: tr.dataset.gruppe || '', unterhalt: +i[1].value || 0, eigenes: +i[2].value || 0 }; });
    const einkDa = (zwei ? [1, 2] : [1]).some((i) => ['kz-b', 'kz-n', 'kz-s'].some((id) => $(id + i).value !== ''));
    uvgKinder('kz', kinder, [...$('kz-kinder').children].map((tr) => { const i = tr.querySelectorAll('input'); return +i[0].value >= 18 ? null : i[1].value; }));
    return { kap: ck.kap, wechsel: !!ck.wechsel, eigentum: !!ck.eigentum, andere: !!ck.andere, eltern, kinder, einkDa, wohnkosten: +$('kz-wohn').value || 0, zeit: BescheidKiZ.zeitAus($('kz-b-jahre').value) /* nur die eigene Auswahl, nie aus dem Brief */, datum: isoGut($('kz-datum').value) ? $('kz-datum').value : '', bescheid: { bedarf: wert('kz-b-bedarf'), einkommen: wert('kz-b-eink'), kiz: wert('kz-b-kiz'), wohnkosten: wert('kz-b-wohn') } };
  }
  function kizStand() {
    const roh = leseKiZ(), f = fehltKiZ(roh);
    if (f.length) return { e: roh, fehlt: f, n: 0 };
    const g = gruppenAlter(roh, (x) => x.kinder, (x) => fpVon(pruefeKiZ(x)));
    return g.unklar ? { e: roh, fehlt: [ALTER_GENAU], n: 0 } : { e: g.e, fehlt: [], n: g.n };
  }
  function fehltKiZ(e) {
    const b = e.bescheid, f = [];
    if ($('kz-zahl').value === '') f.push('Eltern im Haushalt'); // nie still zwei Eltern
    if (!e.kinder.length) f.push('Kinder');
    if (e.kinder.some((k) => k.alter === '' && !GR_KAND[k.gruppe])) f.push('Alter jedes Kindes');
    // Fehlerart „leeres Feld als 0“ (Prüfrunde 4, F4): SoLo zeigt immer einen Kinderzuschlag, darum Wohnkosten und Einkommen immer Pflicht
    if ($('kz-wohn').value === '') f.push('Miete mit Heizung');
    if (b.einkommen > 0 && !e.einkDa) f.push('Einkommen der Eltern (im Bescheid wird Einkommen angerechnet)');
    else if (!e.einkDa) f.push(tA('pb.f.einkKz', 'Einkommen der Eltern (0, wenn keins)'));
    else f.push(...einkJePerson('kz', e.eltern.map((p) => ({ erw: true, da: p.da, nurBrutto: p.brutto > 0 && !p.nettoDa, nurNetto: p.netto > 0 && !p.bruttoDa }))));
    f.push(...offenListe('kz'), ...ungeprListe('kz'));
    return f;
  }
  function zeigeKiZ() {
    pruefMerken();
    for (const el of document.querySelectorAll('.kz-zwei')) el.hidden = $('kz-zahl').value !== '2';
    const box = $('kz-erg'); box.replaceChildren(); widPruefen('kz');
    const st = kizStand(); $('kz-alter-info').hidden = !st.n;
    if (erkOffen.kz) erkFehlt('kz', st.fehlt); if (erkSperre('kz', box)) return;
    const e = st.e;
    if (!e.kinder.length) { box.append(h('p', { text: 'Bitte zuerst die Kinder eintragen.' })); return; }
    if (fehltNoch(box, st.fehlt)) return;
    const r = pruefeKiZ(e), q = r.rechnung;
    box.append(h('h2', { text: 'Ergebnis' })); ungeprHinweis(box, 'kz'); jahrHinweis(box, r); briefHinweise(box, 'kz', r);
    // Mehrere Zeiträume im eingelesenen Bescheid (Test [r9-kizzeit])
    if (mehrStand.kz && e.bescheid.kiz !== '' && e.bescheid.kiz != null) box.append(h('p', { class: 'note', 'data-t': 'pb.kiz.zeiten', text: tA('pb.kiz.zeiten', 'Im Bescheid stehen mehrere Zeiträume mit verschiedenen Beträgen ({betraege}). SoLo vergleicht nur den ersten. Für die anderen Monate bitte den Betrag oben ändern und noch einmal vergleichen.', { betraege: mehrStand.kz.map(eur).join(', ') }) }));
    if (!profi() && r.posten.length) { r.hinweise.forEach((t) => box.append(h('p', { class: 'note', text: t }))); privatErgebnis(box, r, 'kz'); box.append(h('p', { class: 'small muted', text: r.grenzen })); return; }
    box.append(
      h('p', {}, h('span', { class: 'big', text: r.posten.length ? (r.zuWenigImMonat > 0 ? `Vermutlich ${eur(r.zuWenigImMonat)} Kinderzuschlag im Monat zu wenig` : abweichend(r).length && abweichend(r).every(offenP) ? 'Noch nicht sicher geprüft: Für welche Monate gilt der Bescheid?' : r.gruende.length || r.posten.some((p) => p.wirkung === 'pruefen') ? 'Abweichung gefunden, bitte prüfen' : 'Keine Abweichung zu deinen Lasten gefunden') : `Nach SoLo: ${eur(BescheidKiZ.euro(q.kiz))} Kinderzuschlag im Monat` })),
      // auf volle Euro wie der Bescheid (§ 11 Abs. 2 BKGG, Paket 1, Punkt 6); mit möglichem Unterhaltsvorschuss ist die Rechnung ohne ihn die Obergrenze (Punkt 12)
      h('p', { class: 'small', text: `Nach SoLo: Bedarf der Eltern ${eur(q.bedarf)}, anzurechnendes Einkommen der Eltern ${eur(q.einkEltern)}, Kinderzuschlag ${r.posten.some((x) => x.mindestens) ? 'bis zu ' : ''}${eur(BescheidKiZ.euro(q.kiz))} (höchstens ${eur(q.max)} je Kind${q.maxBis > q.max ? `, ab Januar 2027 ${eur(q.maxBis)}` : ''}).` }));
    r.hinweise.forEach((t) => box.append(h('p', { class: 'note', text: t })));
    if (r.posten.length) abweichungsKarten(box, r, 'Vergleich Kinderzuschlag', 'kz');
    box.append(h('p', { class: 'small muted', text: r.grenzen }));
  }
  function macheKiZWiderspruch(opt) {
    if (erkOffen.kz) { $('kz-frist').textContent = erkWarte(); return; }
    const st = kizStand(), e = st.e, fehlt = st.fehlt, r = pruefeKiZ(e), punkte = widPunkte(r, fehlt);
    const t = Widerspruch.text(Object.assign({ art: 'kiz', absender: absVon('kz'), stelle: { name: 'Familienkasse der Bundesagentur für Arbeit' }, bescheidDatum: $('kz-datum').value, zeichen: $('kz-kgnr').value.trim(), heute: heute(), punkte, fristwahrend: !profi() }, widArt('kz', $('kz-datum').value, opt)));
    if (widFrage('kz', t, opt)) return;
    $('kz-wid-text').value = t; $('kz-wid-text').hidden = false; $('kz-wid-copy').hidden = false;
    widHinweis('kz', r, fehlt, $('kz-datum').value); widFragen('kz', r, punkte); widMerken('kz');
    merkKnopf('kz', widEintrag('fk', $('kz-datum').value));
    if (opt && opt.ue === true) $('kz-wid-text').scrollIntoView({ block: 'center' });
  }

  // ---------------- Nebenkosten ----------------
  let nz = 0;
  function nkZeile(w) {
    nz++; const n = nz; w = w || {};
    const tr = h('tr', {},
      h('td', {}, h('input', { type: 'text', id: `np-b-${n}`, 'aria-label': `Posten ${n}: Bezeichnung`, value: w.bez || '' })),
      h('td', {}, h('input', { type: 'number', min: '0', step: '0.01', inputmode: 'decimal', id: `np-g-${n}`, 'aria-label': `Posten ${n}: Kosten für das ganze Haus`, value: w.gesamt || '' })),
      h('td', {}, h('input', { type: 'number', min: '0', step: '0.01', inputmode: 'decimal', id: `np-a-${n}`, 'aria-label': `Posten ${n}: mein Anteil`, value: w.anteil || '' })),
      h('td', {}, h('label', { class: 'check' }, h('input', { type: 'checkbox', id: `np-f-${n}`, 'aria-label': `Posten ${n}: nach Wohnfläche verteilt`, checked: !!w.flaeche }))),
      h('td', {}, h('button', { type: 'button', class: 'btn', 'aria-label': `Posten ${n} entfernen`, onclick: () => { tr.remove(); zeigeNK(); } }, '×')));
    $('nk-posten').append(tr);
  }
  function leseNK() {
    const posten = [...$('nk-posten').children].map((tr) => { const i = tr.querySelectorAll('input'); return { bez: i[0].value.trim(), gesamt: +i[1].value || 0, anteil: +i[2].value || 0, flaeche: i[3].checked }; });
    return { von: $('nk-von').value, bis: $('nk-bis').value, zugang: $('nk-zugang').value, vorauszahlungen: +$('nk-voraus').value || 0, wohnflaeche: +$('nk-wfl').value || 0, gesamtflaeche: +$('nk-gfl').value || 0, posten,
      heiz: { anteil: +$('nk-heiz').value || 0, verbrauchProzent: $('nk-verbr').value }, co2: { kosten: +$('nk-co2').value || 0, kgJeQm: $('nk-kg').value, vermieterAbgezogen: $('nk-co2ab').checked }, co2Fehlt: $('nk-co2fehlt').checked };
  }
  const NKW = { ok: ['passt', 'umlagefähig'], nicht: ['zuWenig', 'nicht umlagefähig'], pruefen: ['pruefen', 'bitte prüfen'], unbekannt: ['pruefen', 'unbekannt'] };
  function zeigeNK() {
    pruefMerken();
    const box = $('nk-erg'); box.replaceChildren();
    if (erkSperre('nk', box)) return;
    const a = leseNK(), r = Nebenkosten.pruefe(a);
    const leist = $('nk-leist').value;
    box.append(h('h2', { text: 'Ergebnis' }));
    if (!r.posten.length) { box.append(h('p', { text: 'Bitte die Posten der Abrechnung eintragen.' })); return; }
    const titel = r.ergebnis > 0 ? `Laut Abrechnung ${eur(r.ergebnis)} Nachzahlung` : `Laut Abrechnung ${eur(-r.ergebnis)} Guthaben`;
    box.append(h('p', {}, h('span', { class: 'big', text: titel })));
    if (r.strittig > 0 && profi()) box.append(h('p', {}, h('strong', { text: `${eur(r.strittig)} sind strittig. ` }), r.korrigiert > 0 ? `Ohne sie bleiben ${eur(r.korrigiert)} Nachzahlung.` : `Ohne sie ergibt sich ${eur(-r.korrigiert)} Guthaben.`));
    const privat = !profi(); // Privatansicht: keine Bewertung einzelner Posten, keine Aussage zum Ausgang (Prüfung 02.12.2026, § 2 RDG)
    if (!privat) r.hinweise.forEach((t) => box.append(h('p', { class: 'note', text: t })));
    if (r.fristen && privat) box.append(h('p', { class: 'small', text: tA('pb.nk.abr', 'Nach der allgemeinen Regel muss die Abrechnung bis {datum} beim Mieter sein.', { datum: de(r.fristen.abrechnungBis) }) + (r.fristen.einwendungBis ? ' ' + tA('pb.nk.frist', 'Einwände sind in der Regel nur bis {datum} möglich.', { datum: de(r.fristen.einwendungBis) }) : '') }));
    else if (r.fristen) box.append(h('p', { class: 'small', text: `Die Abrechnung musste bis ${de(r.fristen.abrechnungBis)} da sein.${r.fristen.einwendungBis ? ` Einwände sind in der Regel nur bis ${de(r.fristen.einwendungBis)} möglich.` : ''}` }));
    if (r.befunde.length && !profi()) { // Privatansicht: neutral, ohne „Fehler“; prüfen lassen (Mieterverein, Beratungsstelle)
      box.append(h('h3', { text: 'Was auffällt' }), h('p', { class: 'pb-h', text: tA('pb.nk.h', 'An diesen Stellen weicht die Abrechnung von den allgemeinen Regeln ab. Lass das prüfen, zum Beispiel bei einem Mieterverein (meist mit Mitgliedsbeitrag) oder einer Beratungsstelle.') }),
        h('ul', {}, r.befunde.map((b) => h('li', {}, h('span', { class: 'pill pruefen', text: tA('pb.nk.pill', 'prüfen lassen') }), ' ', b.neutral || b.text))));
      const f = findenKnopf('nk'); if (f) box.append(h('div', { class: 'btns' }, f));
      profiHinweis(box);
    } else if (r.befunde.length) box.append(h('h3', { text: 'Was auffällt' }), h('ul', {}, r.befunde.map((b) => h('li', {}, h('span', { class: 'pill ' + (b.schwere === 'fehler' ? 'zuWenig' : 'pruefen'), text: b.schwere === 'fehler' ? 'Fehler' : 'prüfen' }), ' ', b.text))));
    else box.append(h('p', { text: 'Keine Auffälligkeiten nach den geprüften Regeln.' }));
    const tb = h('tbody', {}, r.posten.map((p) => h('tr', {}, h('td', {}, p.bez || '–', p.art ? h('span', { class: 'amt small muted', text: ' ' + p.art }) : null), h('td', { class: 'z', text: eur(p.anteil) }), h('td', {}, privat ? (p.status === 'ok' ? '–' : h('span', { class: 'pill pruefen', text: tA('pb.nk.pill', 'prüfen lassen') })) : h('span', { class: 'pill ' + NKW[p.status][0], text: NKW[p.status][1] })))));
    if (privat) box.append(h('details', {}, h('summary', { text: 'Alle Posten' }), h('div', { class: 'tablewrap', tabindex: '0', role: 'region', 'aria-label': 'Alle Posten' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Posten' }), h('th', { class: 'z', text: 'Anteil' }), h('th', { text: 'Hinweis' }))), tb))));
    else box.append(h('details', {}, h('summary', { text: 'Alle Posten mit Bewertung' }), h('div', { class: 'tablewrap', tabindex: '0', role: 'region', 'aria-label': 'Posten mit Bewertung' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', { text: 'Posten' }), h('th', { class: 'z', text: 'Anteil' }), h('th', { text: 'Bewertung' }))), tb))));
    if (leist === 'sgb2' || leist === 'gsa') box.append(h('p', { class: 'note', text: r.ergebnis > 0 ? `Eine Nachzahlung muss in der Regel das ${leist === 'gsa' ? 'Sozialamt' : 'Jobcenter'} übernehmen, wenn die Miete angemessen ist. Den Antrag bitte sofort stellen, spätestens im Monat, in dem die Nachzahlung fällig ist.${privat ? '' : ' Strittige Posten erst mit dem Vermieter klären.'}` : `Ein Guthaben wird vom ${leist === 'gsa' ? 'Sozialamt' : 'Jobcenter'} im Monat nach der Gutschrift mit den Kosten der Unterkunft verrechnet (§ 22 Abs. 3 SGB II bzw. entsprechend im SGB XII). Bitte die Abrechnung dort vorlegen.` }));
    if (leist === 'wohngeld') box.append(h('p', { class: 'note', text: 'Steigen die Vorauszahlungen deutlich, kann ein Antrag auf Erhöhung des Wohngeldes sinnvoll sein. Die Wohngeldstelle prüft das.' }));
    box.append(h('p', { class: 'small muted', text: r.grenzen }));
  }
  function nkText(t, info) { $('nk-text').value = t; $('nk-text').hidden = false; $('nk-copy').hidden = false; $('nk-info').textContent = info; }

  // ---------------- Fristen ----------------
  function zeigeFristen() {
    const d = $('fr-datum').value, z = $('fr-zugang').value;
    if (d || z) { const f = Fristen.widerspruch(z ? { zugang: z } : { datum: d }); $('fr-erg').textContent = `Bekannt gegeben am ${de(f.bekanntgabe)}. Der Widerspruch muss spätestens am ${de(f.fristende)} bei der Stelle eingegangen sein. ${f.hinweis}`; } else $('fr-erg').textContent = '';
    const e = $('er-ende').value;
    if (e) { const r = Fristen.erinnerung({ leistung: $('er-leistung').value, ende: e }); $('er-erg').textContent = `Erinnerung am ${de(r.erinnerungAm)}: ${r.text} (${r.stelle})`; } else $('er-erg').textContent = '';
  }

  // ---------------- Lizenz ----------------
  async function zeigeLizenz(inhalt) {
    const box = $('li-erg'); box.replaceChildren();
    const r = await Lizenz.pruefe(inhalt, LIZENZ_SCHLUESSEL.jwk, heute());
    if (typeof Profi !== 'undefined') await Profi.einlesen(inhalt); // gültige Lizenz (auch Demo): Vorschau zeigt die Profiansicht
    box.append(h('p', {}, h('span', { class: 'pill ' + (r.gueltig ? 'passt' : 'zuWenig'), text: Lizenz.TEXT[r.grund] })));
    if (r.stelle) box.append(h('p', { text: `${r.stelle} · ${r.plaetze} ${r.plaetze === 1 ? 'Platz' : 'Plätze'} · gültig ${de(r.ab)} bis ${de(r.bis)}${r.demo ? ' · Demo-Lizenz' : ''}` }));
    if (r.baldAblauf) box.append(h('p', { class: 'note', text: `Läuft in ${r.tageRest} Tagen ab. Bitte rechtzeitig verlängern.` }));
    if (LIZENZ_SCHLUESSEL.demo) box.append(h('p', { class: 'small muted', text: 'Diese Vorschau nutzt einen Demo-Schlüssel. Vor dem Verkauf wird ein eigener Schlüssel erzeugt.' }));
  }

  // ---------------- Start ----------------
  // Ergebnis eines verborgenen Abschnitts erst zeichnen, wenn er erscheint (Leistungs-Benchmark 01.12.2026: beim Start der App sind alle
  // Prüfungen verborgen, das Zeichnen kostete dort ~150 ms). Die zeige…-Funktionen lesen nur das Formular; später gezeichnet ist das Ergebnis gleich.
  // Auslöser: die App beim Öffnen (window.PruefpaketTeil, synchron) und sonst das Entfernen von „hidden“ (z. B. Reiter der Vorschau).
  const beimZeigen = {};
  function erstBeimZeigen(id, fn) {
    const sec = $(id);
    if (!sec || !sec.hidden || typeof MutationObserver !== 'function') { fn(); return; }
    const mo = new MutationObserver(() => { if (!sec.hidden) teilZeigen(id); });
    beimZeigen[id] = { fn, mo };
    mo.observe(sec, { attributes: true, attributeFilter: ['hidden'] });
  }
  function teilZeigen(id) {
    const x = beimZeigen[id]; if (!x) return;
    delete beimZeigen[id]; x.mo.disconnect(); x.fn();
  }
  window.PruefpaketTeil = teilZeigen;
  // Die 64 Fragen des Gutachtens (rund 600 Elemente) erst bauen, wenn die Pflege-Prüfung gebraucht wird (zeigePflege, setzePflege)
  function moduleBereit() { const box = $('pf-module'); if (box && !box.querySelector('details.pf-bereich')) baueModule(); }
  // Neu rechnen beim Tippen („input“). „change“ nur für Auswahl und Häkchen: Bei Zahlenfeldern kommt „change“ erst beim Verlassen des Feldes,
  // also oft beim Tippen auf einen Knopf im Ergebnis – die Neuberechnung würde den Knopf ersetzen, bevor der Klick ankommt.
  const nurAuswahl = (fn) => (e) => { if (!e.target.matches('input[type="number"], input[type="text"], input[type="date"], textarea')) fn(); };
  for (const f of ['pf-form', 'pf-form2']) { $(f).addEventListener('input', zeigePflege); $(f).addEventListener('change', nurAuswahl(zeigePflege)); }
  // Häufigkeiten in Bereich 5 leeren (vor jedem Einlesen: Werte eines früheren Briefs dürfen nicht stehen bleiben)
  function pfM5Leeren() {
    moduleBereit();
    for (const el of document.querySelectorAll('#pf-module .freq:not(.kopf) input')) { if (el.type === 'checkbox') { el.checked = false; const l = el.closest('label'); if (l) l.classList.remove('pp-erkannt'); } else el.value = ''; el.classList.remove('pp-erkannt'); }
  }
  const PF_KOPF = ['pf-kasse', 'pf-vnr', 'pf-datum'];
  // Angaben je Person getrennt (Abschlussrunde 8, 19.12.2026, Fehlerart „Angaben der vorigen Person im neuen Schreiben“, Test [pf-r8] Teil 11).
  // Schlüssel = Versichertennummer („n:…“), ohne Nummer Kasse und Datum („x:…“). Name und Alter liegen je Person in pfPers und werden beim Wechsel
  // getauscht. Die eigene Einschätzung gibt es je Vorgang einmal; sie gehört zu pfEigenKey und wird nur beim Brief dieser Person verglichen.
  // '?' = neu gemacht, während der Brief einer anderen Person offen war: Zuordnung unbekannt, erst nach „Es ist dieselbe Person“.
  let pfAkt = null, pfEigenKey = null, eigenGanz = null, pfPers = {}, pfGleich = {};
  const PF_PERSON = ['pf-gepflegt', 'pf-alter', 'pf-monate'];
  const pfFremd = () => pfAkt !== null && pfAkt !== pfEigenKey;
  const pfEigenSetzen = () => { eigen = pfFremd() ? null : eigenGanz; };
  const pfWerte = () => PF_PERSON.map((id) => ($(id) ? $(id).value : ''));
  let pfGewechselt = false; // beim letzten Einlesen wechselte die Person (Hinweis zu den stehen gebliebenen Texten)
  function pfWechsel(key) {
    if (key === pfAkt) return;
    if (pfAkt !== null) { pfPers[pfAkt] = pfWerte(); pfKartenAb(); pfGewechselt = true; }
    const w = pfPers[key] || ['', '', '']; PF_PERSON.forEach((id, i) => { if ($(id)) $(id).value = w[i]; });
    pfAkt = key; pfEigenSetzen();
  }
  // Zu wem gehört der gelesene Brief? rest = pfBriefReste (anderer Fall nach Nummer oder Kasse und Datum); nrAlt = Nummer im Formular davor
  function pfPersonAus(t, rest, nrAlt, nrNeu) {
    const b = BriefLesen.lies(t, 'pk') || {}, ohneNr = 'x:' + pfNorm((b.felder || {})['pf-kasse']) + '|' + pfNorm(b.datum);
    let key = nrNeu ? 'n:' + nrNeu : pfAkt === null || rest ? ohneNr : pfAkt;
    while (pfGleich[key]) key = pfGleich[key];
    if (pfAkt === null) { pfAkt = nrAlt && nrNeu && nrAlt !== nrNeu ? 'n:' + nrAlt : key; if (pfEigenKey === null) pfEigenKey = pfAkt; }
    // Voriger Brief ohne lesbare Nummer, dieser mit Nummer und sonst gleicher Fall: dieselbe Person, ab jetzt mit Nummer
    if (nrNeu && pfAkt.slice(0, 2) === 'x:' && !rest && key !== pfAkt) { pfGleich[pfAkt] = key; if (pfEigenKey === pfAkt) pfEigenKey = key; pfAkt = key; }
    pfWechsel(key);
  }
  function pfDieselbe() {
    const alt = pfEigenKey;
    if (alt !== null && alt !== '?') { const w = pfPers[alt] || []; PF_PERSON.forEach((id, i) => { if ($(id) && !$(id).value && w[i]) $(id).value = w[i]; }); pfGleich[alt] = pfAkt; }
    pfEigenKey = pfAkt; pfEigenSetzen(); pfSchreibenWeg(); zeigePflege();
  }
  // Hinweis über dem Ergebnis, solange der Brief einer anderen Person offen ist (auch nach „Alles leeren“ und beim Öffnen der Kachel)
  function pfFremdZeigen() {
    let k = $('pf-fremd'); if (!pfFremd()) { if (k) k.remove(); return; }
    if (k) return;
    k = h('div', { class: 'card note', id: 'pf-fremd', role: 'note' }, h('p', { 'data-t': 'pf.r8.fremd', text: tA('pf.r8.fremd', 'Dieser Brief gehört wohl zu einer anderen Person: Versichertennummer oder Pflegekasse sind anders als beim vorigen Brief. Die eigene Einschätzung, der Name und das Alter der vorigen Person gelten hier deshalb nicht. Für eine andere Person am besten in „Mein Ordner“ einen neuen Vorgang anlegen.') }),
      h('div', { class: 'btns' }, h('button', { type: 'button', class: 'btn', id: 'pf-fremd-aus', 'data-t': 'pf.r8.dieselbe', text: tA('pf.r8.dieselbe', 'Es ist dieselbe Person'), onclick: pfDieselbe })));
    $('pf-form').insertAdjacentElement('beforebegin', k);
  }
  // Vergleich zweier Einschätzungen ohne Pflegegrad aus dem Check (setze übergibt ihn, eigene nicht)
  // eigenMerk: Kurzwert der Einschätzung, zu der pfEigenKey gehört, aus dem gespeicherten Fall (F7 Schritt 2). Nach dem Laden kennt die Prüfung die
  // Einschätzung erst, wenn die App sie übergibt (eigene); ohne Merker hielte sie sie dann für neu und ordnete sie dem Brief einer anderen Person zu.
  let eigenMerk = null;
  const kurzwert = (t) => { let x = 0x811c9dc5; for (let i = 0; i < t.length; i++) { x ^= t.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(16); };
  const pfNurAntworten = (g) => JSON.stringify(g ? Object.keys(g).filter((k) => k !== 'pgBescheid' && k !== 'recht27').sort().map((k) => [k, g[k]]) : null);
  function pfPersonenWeg() { pfAkt = null; pfEigenKey = null; eigenGanz = null; eigenMerk = null; eigen = null; pfPers = {}; pfGleich = {}; pfErsetzenWeg(); pfFremdZeigen(); }
  let pfAusBrief = {}; // Kopfwerte des zuletzt gelesenen Briefs (nur im Speicher)
  // Fertiges Schreiben, Frist und Liste gehören zum vorigen Brief bzw. zu alten Werten: bei jedem Einlesen weg
  function pfSchreibenWeg() {
    pfErsetzenWeg(); pfMerk = null; pfVeraltet = false; pfBerMerk = null;
    $('pf-wid-text').value = ''; $('pf-wid-text').hidden = true; $('pf-wid-copy').hidden = true; if ($('pf-copy-msg')) $('pf-copy-msg').textContent = '';
    $('pf-frist').textContent = ''; $('pf-frist').classList.remove('frist'); berWeg('pf'); merkKnopf('pf', null);
  }
  // Zweiter Brief in derselben Kachel (Prüfrunde 8 F5, 19.12.2026, Fehlerart „Rest des vorigen Briefs“, Test [pf-r8]). Ein neuer Bescheid bringt seinen
  // eigenen Pflegegrad und Zugangstag mit; ein Gutachten allein ergänzt den Bescheid davor. Eigener Text wird nie gelöscht (Nachprüfung #402, Fund 2):
  // Gehört der neue Bescheid wohl zu einem anderen Fall (andere Versichertennummer; ohne Nummer: andere Kasse und anderes Datum), verlieren die
  // Karten nur den Haken, mit Hinweis. Karten ohne Text gehen weg. Ergebnis: 'anders' = anderer Fall, 'text' = dazu eigener Text stehen geblieben, '' = gleicher Fall
  const pfNorm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9äöüß]/g, '');
  // Karte gehört zum Brief dieser Person (Schlüssel wie pfAkt); ohne Merker zum offenen Brief. Der Merker bleibt immer: Wer den Haken setzt, nimmt den
  // Text für den offenen Brief, ohne Haken gehört er weiter zur anderen Person. Weitergegeben werden nur Karten der eigenen Person und angehakte
  // (Weitergabe.pruefungAuszug; Prüfung PR #421, Funde 2, A und B)
  const pfKarteVon = (z) => { if (!z.dataset.wer) z.dataset.wer = pfAkt || (pfNorm($('pf-vnr').value) ? 'n:' + pfNorm($('pf-vnr').value) : '?'); };
  function pfKartePerson(z) { let k = z.dataset.wer, i = 0; while (k && pfGleich[k] && i++ < 60) k = pfGleich[k]; return k || ''; }
  // Andere Person oder anderer Bescheid: Karten mit eigenem Text verlieren nur den Haken, leere gehen weg. Läuft bei jedem Wechsel der Person (pfWechsel)
  function pfKartenAb() {
    for (const z of [...$('pf-wid-liste').children]) { if (z.querySelector('textarea').value.trim()) { pfKarteVon(z); z.querySelector('.pw-mit').checked = false; z.dataset.auto = ''; } else z.remove(); }
  }
  function pfBriefReste(t, istBescheid) {
    pfSchreibenWeg();
    if (!istBescheid) return '';
    // neuer Bescheid: Widerspruch ist wieder die Vorgabe. Blieb „Höherstufung“ stehen, hieß es „Keine Frist“ und das Bescheiddatum galt als Begutachtung
    $('pf-art-w').checked = true;
    $('pf-pgb').value = ''; $('pf-pgb').classList.remove('pp-erkannt'); if ($('pf-zugang')) $('pf-zugang').value = '';
    const b = BriefLesen.lies(t, 'pk') || {}, f = b.felder || {}, n = pfNorm;
    const anders = (id, neu) => !!n($(id).value) && !!n(neu) && n($(id).value) !== n(neu);
    const nummern = !!n($('pf-vnr').value) && !!n(f['pf-vnr']);
    if (!(nummern ? anders('pf-vnr', f['pf-vnr']) : anders('pf-datum', b.datum) && anders('pf-kasse', f['pf-kasse']))) return '';
    pfKartenAb();
    return $('pf-wid-liste').children.length > 0 ? 'text' : 'anders';
  }
  $('pf-lesen').addEventListener('click', () => {
    const t = $('pf-text').value;
    if (!t.trim()) { $('pf-msg').textContent = 'Bitte zuerst Text einfügen.'; return; }
    const im = PflegeImport.lies(t, P);
    $('pf-recht').value = ''; // neuer Brief: Antragsdatum neu wählen
    // Ein Gutachten (auch im Widerspruch) ohne Rechtsbehelfsbelehrung ist kein neuer Bescheid
    // Andere Versichertennummer: immer ein anderer Fall, auch wenn die Seite mit der Belehrung fehlt (zweite Nachprüfung #402, Fund 2)
    const nrAlt = pfNorm($('pf-vnr').value), nrNeu = typeof BriefLesen !== 'undefined' ? pfNorm(((BriefLesen.lies(t, 'pk') || {}).felder || {})['pf-vnr']) : '';
    // Fehlt eine der Nummern: andere Kasse und anderes Datum, auch wenn nur das Gutachten gelesen wurde. „AOK Testland“ und „AOK Testland Pflegekasse“ sind gleich
    const kopfNeu = typeof BriefLesen !== 'undefined' ? BriefLesen.lies(t, 'pk') || {} : {}, kAlt = pfNorm($('pf-kasse').value), kNeu = pfNorm((kopfNeu.felder || {})['pf-kasse']);
    const kopfAnders = !(nrAlt && nrNeu) && !!kAlt && !!kNeu && !kAlt.includes(kNeu) && !kNeu.includes(kAlt) && !!$('pf-datum').value && !!kopfNeu.datum && $('pf-datum').value !== kopfNeu.datum;
    const istBescheid = kopfAnders || (!!nrAlt && !!nrNeu && nrAlt !== nrNeu) || typeof BriefLesen !== 'undefined' && !!BriefLesen.bescheidMerkmale && BriefLesen.bescheidMerkmale(t) && (!im.gefunden.length || /Rechtsbehelfsbelehrung|(?:innerhalb|binnen) (?:eines|von einem) Monats?/i.test(t));
    const rest = pfBriefReste(t, istBescheid); pfGewechselt = false;
    if (typeof BriefLesen !== 'undefined') pfPersonAus(t, rest, nrAlt, nrNeu);
    const fremdText = rest === 'text' || (pfGewechselt && $('pf-wid-liste').children.length > 0);
    if (im.gefunden.length) { $('pf-4K').value = ''; $('pf-bk').checked = false; } // neues Gutachten: beide Angaben neu
    // Kopf (Pflegekasse, Nummer, Datum) noch gelb = ungeprüfter Rest des vorigen Briefs: merken, bevor erkFertig die Markierung löscht,
    // damit PruefpaketPflege.kopf ihn beim neuen Brief leert (Fund Mutationstest Abläufe 13.12.2026: der Rest blieb sonst im Schreiben stehen)
    for (const id of PF_KOPF) { const el = $(id); if (el) { if (el.classList.contains('pp-erkannt') || (istBescheid && (id === 'pf-datum' || (el.value && el.value === pfAusBrief[id])))) el.dataset.kopfRest = '1'; else delete el.dataset.kopfRest; } }
    erkFertig('pf', false);
    pfM5Leeren();
    setzePflege(im);
    pfImport = im; pfM5Ok = !(im.gefunden.length || im.m5Gefunden.length || im.m5Unklar.length) || m5Geprueft(im); // Brief ohne Bewertungen: Werte kommen von Hand, keine Nachfrage
    pf16Offen = pfM5Ok && pf16Unklar(im); $('pf-5.16').classList.toggle('pp-fehlt', pf16Offen);
    unterartStand.pf = typeof BriefLesen !== 'undefined' && BriefLesen.unterart ? BriefLesen.unterart(t) : null; // Widerspruchsbescheid: Klage statt Widerspruch
    pfPrivatBrief = typeof BriefLesen !== 'undefined' && !!BriefLesen.privatPflege && BriefLesen.privatPflege(t); // private Pflegeversicherung (Medicproof)
    // im Brief erkannt → Auswahl „privat“; sonst gilt die Auswahl. Hatte erst ein früherer Brief „privat“ gesetzt, kommt der neue Brief
    // einer gesetzlichen Pflegekasse wieder auf „gesetzlich“ (Zweitprüfung 13.12.2026)
    if (pfPrivatBrief) { $('pf-vers-p').checked = true; pfVersScan = true; } else { if (pfVersScan) $('pf-vers-g').checked = true; pfVersScan = false; pfPrivatBrief = pfVersPrivat(); }
    zeigePfArt();
    // Gelesene Häufigkeiten in Bereich 5 markieren und den Bereich aufklappen, solange er nicht geprüft ist
    for (const id of im.m5Gefunden || []) for (const x of ['tag', 'woche', 'monat', 'taeglich']) { const el = $(`pf-${id}-${x}`); if (el && m5Feld(el)) (el.type === 'checkbox' ? el.closest('label') || el : el).classList.add('pp-erkannt'); }
    if (!pfM5Ok && im.gefunden.length && $('pf-bereich-5')) $('pf-bereich-5').open = true;
    // Erkannte Bewertungen markieren (Inkontinenz: die Beschriftung des Häkchens)
    for (const id of im.gefunden) { const el = $('pf-' + id); if (el) { el.classList.add('pp-erkannt'); const b = el.closest('details.pf-bereich'); if (b) b.open = true; } } // Bereiche mit erkannten Werten aufklappen: man soll sie prüfen
    if (im.pgBescheid != null) $('pf-pgb').classList.add('pp-erkannt');
    for (const id of ['harn', 'stuhl']) if (im.inkontinenz && im.inkontinenz[id]) $('pf-' + id).closest('label').classList.add('pp-erkannt');
    erkMarke('pf', null);
    $('pf-msg').textContent = !im.gefunden.length && !(im.m5Gefunden || []).length ? 'In diesem Text hat SoLo keine Bewertungen aus einem Gutachten gefunden.'
      : `${im.gefunden.length} von ${P.KRITERIEN.length} Bewertungen erkannt${im.pgBescheid ? `, Pflegegrad ${im.pgBescheid} im Text gefunden` : ''}. Bitte jede Zahl mit dem Gutachten vergleichen und korrigieren.`;
    // Hinweise: Kästchen nicht eindeutig angekreuzt; gewichtete Punkte im Gutachten passen nicht zu Anlage 2 zu § 15 SGB XI (PflegeImport.gegenrechnung)
    const gegen = [];
    // Bereich 5 hat keine Stufen, sondern Häufigkeiten: eigens sagen, was davon gelesen wurde (die Zählung oben nennt nur die 48 Bewertungen mit Stufen)
    if (im.gefunden.length) gegen.push((im.m5Gefunden || []).length || (im.m5Unklar || []).length ? `Bereich 5 (Umgang mit Krankheit und Behandlung): ${im.m5Gefunden.length} Zeilen gelesen, ${im.m5Unklar.length} nicht sicher gelesen. Bitte mit dem Gutachten vergleichen.` : 'Bereich 5 (Umgang mit Krankheit und Behandlung): nichts gelesen. Bitte aus dem Gutachten eintragen.');
    // Wortlaut nach unabhängiger Prüfung 03.12.2026: keine Aussage „Gutachten falsch“ (auch das Lesen kann falsch sein), keine Zusage zum Pflegegrad;
    // Widerspruch richtet sich gegen den Bescheid der Pflegekasse, nicht gegen das Gutachten (Frist § 84 Abs. 1 SGG: 1 Monat nach Bekanntgabe, ohne richtige Belehrung 1 Jahr, § 66 SGG).
    if (im.unklar && im.unklar.length) gegen.push(`Nicht sicher erkannte Kreuze: ${im.unklar.length}. Diese Bewertungen bitte selbst aus dem Gutachten eintragen.`);
    if (fremdText) gegen.push(tA('pf.r8.karten', 'Der neue Brief gehört wohl zu einem anderen Fall. Die eigenen Texte unten stehen noch da, aber ohne Haken. Bitte nur ankreuzen, was zu diesem Brief passt.'));
    if ((im.pgUnklar || []).length) gegen.push(tA('pf.r8.pgUnklar', 'Der Pflegegrad im Text ist nicht eindeutig (genannt: {grade}). Bitte den festgestellten Pflegegrad selbst aus dem Bescheid eintragen.', { grade: im.pgUnklar.join(', ') }));
    for (const a of im.abweichungen || []) gegen.push(`Bitte nachsehen bei Modul ${a.modul}: Gelesen wurden ${a.summe} Einzelpunkte und ${zahl(a.gutachten)} gewichtete Punkte. Nach der gesetzlichen Tabelle (Anlage 2 zu § 15 SGB XI) wären es ${zahl(a.anlage2)} gewichtete Punkte. Bitte zuerst beide Zahlen mit dem Gutachten vergleichen. Beim Lesen können Fehler passieren. Stimmen die Zahlen, das Gutachten prüfen lassen, zum Beispiel bei einer Pflegeberatung. Ob sich der Pflegegrad dadurch ändert, steht nicht fest. Gegen den Bescheid der Pflegekasse ist Widerspruch möglich. Die Frist steht im Bescheid, meist 1 Monat.`);
    $('pf-gegen').replaceChildren(...gegen.map((x) => { const el = document.createElement('p'); el.textContent = x; return el; }));
    pfAnfang(); zeigePflege();
  });
  // Beispiel: kein Brief, nichts zu prüfen. Das Beispiel nennt nur Bewertungen über „selbständig“; die übrigen trägt es als 0 ein, sonst sperrte
  // die Prüfung auf stille Lücken (pfLuecken, 13.12.2026) das Beispiel mit „Es fehlen noch Bewertungen“ (test/test-brief-rot.js)
  $('pf-beispiel').addEventListener('click', () => { $('pf-alter').value = 82; $('pf-text').value = BEISPIEL_GUTACHTEN; $('pf-lesen').click(); pfImport = null; pfM5Ok = true; pf16Offen = false; for (const k of P.KRITERIEN) { const f = $('pf-' + k.id); if (f && f.value === '') f.value = '0'; } erkFertig('pf'); zeigePflege(); });
  // „Alles leeren“ nimmt auch alles vom Brief weg, was unten beim Schreiben steht: Pflegekasse, Bescheiddatum, Versichertennummer, Zugangstag,
  // Karten (auch selbst hinzugefügte mit Alltagstext), fertiges Schreiben, Frist und Liste für die Beratung (Mutationstest Abläufe 14.12.2026,
  // Fehlerart „Rest des vorigen Briefs“: sonst rechnet SoLo bei Handeingabe eines neuen Bescheids die Frist mit dem alten Datum).
  // Eigene Absenderdaten, „Wer schreibt?“ mit der gepflegten Person (Angaben zum Absender, nicht zum Brief) und die eigene Einschätzung bleiben;
  // die Art des Schreibens geht auf „Widerspruch“ zurück (Prüfer #364: sonst blieb „Höherstufung“ vom vorigen Brief stehen).
  $('pf-leeren').addEventListener('click', () => { $('pf-recht').value = ''; pfImport = null; pfM5Ok = true; pf16Offen = false; unterartStand.pf = null; pfPrivatBrief = false; pfVersScan = false; $('pf-vers-g').checked = true; $('pf-art-w').checked = true; zeigePfWer(); erkFertig('pf', false); if ($('pf-copy-msg')) $('pf-copy-msg').textContent = ''; $('pf-form').reset(); $('pf-form2').reset(); $('pf-text').value = ''; $('pf-msg').textContent = ''; $('pf-gegen').replaceChildren(); for (const el of document.querySelectorAll('#pf-module input')) { if (el.type === 'checkbox') el.checked = false; else el.value = ''; }
    for (const id of ['pf-kasse', 'pf-datum', 'pf-vnr', 'pf-zugang']) if ($(id)) { $(id).value = ''; delete $(id).dataset.ok; }
    $('pf-wid-liste').replaceChildren(); pfSchreibenWeg(); pfAusBrief = {};
    // zurück zur Person der eigenen Einschätzung; gehört die zu niemand Bekanntem, bleibt der Vergleich aus, bis sie zugeordnet ist
    if (pfFremd()) { if (pfEigenKey !== '?') pfWechsel(pfEigenKey); else { pfWechsel('leer'); delete pfPers.leer; } }
    for (const id of ['pf-alter', 'pf-monate']) $(id).value = '';
    if (eigen && eigen.alterJahre != null && eigen.alterJahre !== '' && Number(eigen.alterJahre) < 18) pfAlterEigenes(); // Einschätzung für ein Kind bleibt, also auch sein Alter: sonst rechnete SoLo wie bei Erwachsenen ([p4-pflege])
    pfAnfang(); zeigePfArt(); zeigePflege(); if (pfStufen()) pfOben(); });
  for (const ev of ['input', 'change', 'click']) $('p-pflege').addEventListener(ev, () => { const da = pfMerk; pfWidPruefen(); if (da && !pfMerk) pfAnsicht(); }); // jede Angabe, auch Karten und das Datum beim Einlesen
  $('pf-wid-plus').addEventListener('click', () => fuegeWiderspruchHinzu(null, null, false));
  $('pf-wid-mach').addEventListener('click', machePflegeWiderspruch);
  if ($('pf-ber-mach')) $('pf-ber-mach').addEventListener('click', pfBerListe);
  if ($('pf-ber-copy')) $('pf-ber-copy').addEventListener('click', () => kopiere($('pf-ber-text'), $('pf-ber-msg')));
  for (const id of ['pf-art-w', 'pf-art-h']) $(id).addEventListener('change', () => { zeigePfArt(); zeigePflege(); }); // pfWidPruefen: fertiges Schreiben und Fristtext gehören zur vorigen Art ([p4-pflege])
  for (const id of ['pf-vers-g', 'pf-vers-p']) $(id).addEventListener('change', () => { pfVersScan = false; pfPrivatBrief = pfVersPrivat(); zeigePfArt(); });
  for (const id of ['pf-wer-s', 'pf-wer-v']) $(id).addEventListener('change', zeigePfWer);
  for (const id of ['pf-kasse', 'pf-vnr', 'pf-name', 'pf-gepflegt', 'pf-wer-s', 'pf-wer-v']) for (const ev of ['input', 'change']) $(id).addEventListener(ev, pfErsetzenWeg);
  zugangFeld('pf', $('pf-datum'), pfVorbei);
  for (const ev of ['input', 'change']) $('pf-datum').addEventListener(ev, () => { pfVorbei(); if (pf27()) zeigePflege(); }); // Datum entscheidet mit über die Punktgrenzen
  $('pf-wid-copy').addEventListener('click', () => kopiere($('pf-wid-text'), $('pf-copy-msg')));
  erstBeimZeigen('p-pflege', zeigePflege);
  // Wo steht das im Brief? Kurzer Hinweis unter jedem Feld mit Amtsbegriff, damit man den Wert auch ohne Vorwissen findet
  const FELD_HILFE = {
    'bs-b-regel': 'Im Berechnungsbogen (die Seiten mit der Rechnung, meist hinten am Bescheid) bei „Regelbedarf“ (fester Betrag für den Alltag), je Person eine Zeile. Hier die Summe aller Personen.',
    'bs-b-ae': 'Im Berechnungsbogen bei „Mehrbedarf“ für Alleinerziehende. Steht dort nichts, leer lassen.',
    'bs-b-schw': 'Im Berechnungsbogen bei „Mehrbedarf“ für Schwangerschaft. Steht dort nichts, leer lassen.',
    'bs-b-ww': 'Im Berechnungsbogen bei „Mehrbedarf“ für Warmwasser (wenn das Wasser mit Strom erwärmt wird). Steht dort nichts, leer lassen.',
    'bs-b-kdu': 'Im Berechnungsbogen bei „Kosten der Unterkunft und Heizung“ (KdU, also Miete, Nebenkosten und Heizung): der Betrag, den das Jobcenter übernimmt.',
    'bs-b-eink': 'Im Berechnungsbogen bei „zu berücksichtigendes Einkommen“, also nach Abzug der Freibeträge, ohne Kindergeld.',
    'bs-b-kg': 'Im Berechnungsbogen: Kindergeld, das als Einkommen der Kinder abgezogen wird.',
    'bs-b-zahl': 'Auf der ersten Seite: der Betrag, der jeden Monat überwiesen wird.',
    'bs-bg': 'Oben im Brief, zum Beispiel 123A4567890 (auch „BG-Nummer“).',
    'ga-b-regel': 'Im Berechnungsbogen (die Seiten mit der Rechnung, meist hinten am Bescheid) bei „Regelbedarf“ bzw. „Regelsatz“ (fester Betrag für den Alltag), für alle Personen zusammen.',
    'ga-b-g': 'Im Berechnungsbogen bei „Mehrbedarf“ wegen Merkzeichen G. Steht dort nichts, leer lassen.',
    'ga-b-ww': 'Im Berechnungsbogen bei „Mehrbedarf“ für Warmwasser. Steht dort nichts, leer lassen.',
    'ga-b-kdu': 'Im Berechnungsbogen bei „Kosten der Unterkunft und Heizung“ (KdU, also Miete, Nebenkosten und Heizung): der Betrag, den das Amt übernimmt.',
    'ga-b-eink': 'Im Berechnungsbogen bei „anzurechnendes Einkommen“, zum Beispiel die Rente nach Abzügen.',
    'ga-b-zahl': 'Auf der ersten Seite: der Betrag, der jeden Monat überwiesen wird.',
    'ga-az': 'Oben im Brief neben „Aktenzeichen“ oder „Geschäftszeichen“.',
    'wg-b-miete': 'In der Berechnung des Bescheids bei „zu berücksichtigende Miete“ oder „Miete/Belastung“.',
    'wg-b-eink': 'In der Berechnung bei „Gesamteinkommen“ (monatlich).',
    'wg-b-wg': 'Auf der ersten Seite: das Wohngeld im Monat.',
    'wg-az': 'Oben im Brief neben „Wohngeldnummer“ oder „Aktenzeichen“.',
    'kz-b-bedarf': 'In der Berechnung des Bescheids bei „Bedarf der Eltern“ bzw. „elterlicher Bedarf“.',
    'kz-b-eink': 'In der Berechnung bei „Einkommen der Eltern“.',
    'kz-b-kiz': 'Auf der ersten Seite: der Kinderzuschlag im Monat für alle Kinder zusammen.',
    'kz-kgnr': 'Oben im Brief, zum Beispiel 123FK456789. Steht auch auf jedem Brief zum Kindergeld.'
  };
  // Zugeklappt hinter „Wo steht das?“ (gemeinsames Bauteil details.mehr): sichtbar wird nur die Hilfe des angetippten Feldes
  for (const [id, text] of Object.entries(FELD_HILFE)) {
    const el = $(id); if (!el || el.dataset.hilfe) continue;
    el.dataset.hilfe = '1';
    const d = h('details', { class: 'mehr feld-hilfe', id: id + '-hilfe' }, h('summary', { text: 'Wo steht das?' }), h('p', { text }));
    el.insertAdjacentElement('afterend', d);
  }
  // Für die App: Gutachten-Prüfung mit den Antworten der eigenen Einschätzung füllen (Leistungsseite → „Brief prüfen“)
  // Einladung oder Ankündigung zur Begutachtung (Medizinischer Dienst, Pflegekasse): kein Bescheid, kein Gutachten. Gezeigt werden nur Hinweise;
  // den Termin selbst zeigt die App darüber (BriefLesen.frist). § 18a Abs. 2 SGB XI: Untersuchung im Wohnbereich; ohne Einverständnis kann die
  // Pflegekasse die Leistung verweigern, §§ 65, 66 SGB I gelten (gesetze-im-internet.de, Abruf 05.12.2026). Der Rest sind praktische Tipps.
  const PK_TERMIN = ['Das ist ein Termin für die Begutachtung. Ein Gutachter oder eine Gutachterin kommt und sieht, wobei Hilfe nötig ist. Erst danach entscheidet die Pflegekasse über den Pflegegrad.',
    ['Am Termin zu Hause sein. Am besten ist auch die Pflegeperson da.',
      'Unterlagen bereitlegen: Berichte vom Arzt oder Krankenhaus, den Medikamentenplan und eine Liste der Hilfsmittel.',
      'Vorher aufschreiben, wobei im Alltag Hilfe nötig ist und wie oft. Am Termin den Alltag so zeigen, wie er wirklich ist.',
      'Der Termin passt nicht? Gleich die Telefonnummer im Brief anrufen und um einen neuen Termin bitten.'],
    'Das ist noch kein Bescheid. Einen Widerspruch gibt es dagegen nicht. Ohne Begutachtung kann die Pflegekasse die Leistung aber ablehnen (§ 18a Abs. 2 SGB XI).'];
  // Begutachtung am Telefon oder per Video (BriefLesen.telefonisch): strukturiertes Telefoninterview statt oder neben dem Besuch; der Wunsch nach
  // einer Untersuchung zu Hause hat Vorrang, darauf muss der Gutachter hinweisen (§ 142a Abs. 4 SGB XI, https://www.gesetze-im-internet.de/sgb_11/__142a.html,
  // Abruf 05.12.2026; Abs. 2 Nr. 1–4 erneut abgerufen 10.12.2026, Nr. 4 ergänzt: letzte Begutachtung ohne Pflegebedürftigkeit nach § 14 Abs. 1,
  // gelber Fund Opus 07.12.2026). Keine Frist, kein Widerspruch (kein Bescheid). Offener Punkt (1) der Zweitprüfung 05.12.2026 (PR #283).
  const PK_TELEFON = ['Das ist ein Termin für eine Begutachtung am Telefon. Ein Gutachter oder eine Gutachterin ruft an und fragt, wobei Hilfe nötig ist. Erst danach entscheidet die Pflegekasse über den Pflegegrad.',
    ['Zur genannten Zeit gut erreichbar sein, an einem ruhigen Ort. Am besten ist auch die Pflegeperson dabei, zum Beispiel über den Lautsprecher.',
      'Unterlagen neben das Telefon legen: Berichte vom Arzt oder Krankenhaus, den Medikamentenplan und eine Liste der Hilfsmittel.',
      'Vorher aufschreiben, wobei im Alltag Hilfe nötig ist und wie oft. Am Telefon nichts schöner beschreiben, als es ist.',
      'Lieber ein Besuch zu Hause? Das ist möglich und geht vor. Gleich die Telefonnummer im Brief anrufen und darum bitten (§ 142a Abs. 4 SGB XI).',
      'Am Telefon wird nicht begutachtet beim ersten Antrag, im Widerspruch, bei Kindern und wenn beim letzten Mal kein Pflegegrad festgestellt wurde (§ 142a Abs. 2 SGB XI). Trifft das zu, bei der Nummer im Brief nachfragen.'],
    'Das ist noch kein Bescheid. Einen Widerspruch gibt es dagegen nicht. Ohne Begutachtung kann die Leistung aber abgelehnt werden, wenn man nicht mitwirkt (§ 66 SGB I).'];
  // Private Pflegeversicherung (BriefLesen.privatPflege): Medicproof begutachtet statt des Medizinischen Dienstes, mit denselben Maßstäben
  // (§ 23 Abs. 6 Nr. 1 SGB XI). Das Verfahren richtet sich nach dem Versicherungsvertrag, nicht nach § 18a SGB XI; Streit gehört vor das
  // Sozialgericht (§ 51 Abs. 1 Nr. 2 SGG). Abruf gesetze-im-internet.de 05.12.2026. Offener Punkt (2) der Zweitprüfung 05.12.2026.
  const PK_PRIVAT = 'Das ist noch keine Entscheidung. Bei einer privaten Pflegeversicherung begutachtet Medicproof statt des Medizinischen Dienstes, nach denselben Regeln. Über den Pflegegrad entscheidet dann das Versicherungsunternehmen, nicht eine Pflegekasse. Was gilt, wenn der Termin nicht stattfinden kann, steht im Brief oder in den Versicherungsbedingungen.';
  // Erster Satz bei privater Pflegeversicherung (dort entscheidet das Versicherungsunternehmen, keine Pflegekasse)
  const PK_ERST_PRIVAT = ['Das ist ein Termin für die Begutachtung. Ein Gutachter oder eine Gutachterin kommt und sieht, wobei Hilfe nötig ist. Erst danach entscheidet die Pflegeversicherung über den Pflegegrad.',
    'Das ist ein Termin für eine Begutachtung am Telefon. Ein Gutachter oder eine Gutachterin ruft an und fragt, wobei Hilfe nötig ist. Erst danach entscheidet die Pflegeversicherung über den Pflegegrad.'];
  window.PruefpaketPflege = {
    termin(box, text) {
      const tel = !!text && typeof BriefLesen !== 'undefined' && BriefLesen.telefonisch && BriefLesen.telefonisch(text);
      const privat = !!text && typeof BriefLesen !== 'undefined' && BriefLesen.privatPflege && BriefLesen.privatPflege(text);
      const T = tel ? PK_TELEFON : PK_TERMIN;
      box.append(h('div', { class: 'pp-pk-termin' + (tel ? ' pp-pk-telefon' : '') + (privat ? ' pp-pk-privat' : '') }, h('p', { text: privat ? PK_ERST_PRIVAT[tel ? 1 : 0] : T[0] }),
        h('ul', {}, T[1].map((x) => h('li', { text: x }))), h('p', { class: 'small', text: privat ? PK_PRIVAT : tel ? PK_TELEFON[2] : PK_TERMIN[2] })));
    },
    gelesen: () => (pfImport ? pfImport.gefunden.length + (pfImport.m5Gefunden || []).length : null),
    // Kopf des Schreibens aus dem gelesenen Brief (BriefLesen.lies, art 'pk'): Datum des Bescheids, Pflegekasse, Versichertennummer – wie bei den
    // anderen Bescheiden (PruefpaketLesen.fuelle). Gelb markiert (bitte prüfen); leere Werte bleiben leer, nie raten (Prozesstest 13.12.2026, Fund 2).
    kopf(r) {
      const f = (r && r.felder) || {};
      const setze = (id, v) => { const el = $(id); if (!el || v == null || v === '') return; el.value = v; pfAusBrief[id] = v; el.classList.add('pp-erkannt'); }; // Merker: Wert stammt aus dem Brief (auch nach „Werte stimmen“), selbst Getipptes bleibt beim nächsten Brief
      for (const id of PF_KOPF) { const el = $(id); if (el && (el.classList.contains('pp-erkannt') || el.dataset.kopfRest)) { el.value = ''; el.classList.remove('pp-erkannt'); } } // Rest eines früheren Briefs (noch ungeprüft; Merker setzt pf-lesen bei jedem Einlesen neu)
      setze('pf-kasse', f['pf-kasse']); setze('pf-vnr', f['pf-vnr']);
      if (r && isoGut(r.datum)) setze('pf-datum', r.datum);
      pfVorbei();
    },
    setze(g, art) {
      // Höherstufung: Die eigenen Antworten sind kein Gutachten und kommen nie in dessen Felder (Prüfrunde 8 F2, 19.12.2026). Sie bleiben die eigene
      // Einschätzung; die Felder des letzten Gutachtens bleiben, wie sie sind (leer oder schon geprüft). Nur ein ungeprüfter Brief wird verworfen.
      if (art === 'hoeher') {
        // Antrag für die Person der Einschätzung: Kopf, Gutachten und Karten eines fremden Briefs gehören nicht hinein
        if (pfFremd()) {
          for (const id of PF_KOPF.concat(['pf-zugang', 'pf-pgb', 'pf-recht', 'pf-text'])) if ($(id)) $(id).value = '';
          $('pf-4K').value = '';
          erkFertig('pf', false); pfM5Leeren(); setzePflege({ stufen: {}, m5: { '5.16': 0 }, inkontinenz: {}, bedarfskonstellation: false }); pfImport = null; pfM5Ok = true; pf16Offen = false; pfAusBrief = {};
          $('pf-msg').textContent = ''; $('pf-gegen').replaceChildren();
          for (const z of [...$('pf-wid-liste').children]) { if (z.querySelector('textarea').value.trim()) { pfKarteVon(z); z.querySelector('.pw-mit').checked = false; } else z.remove(); }
          if (pfEigenKey !== '?') pfWechsel(pfEigenKey); else { pfWechsel('leer'); pfAkt = null; pfEigenKey = null; }
        }
        eigenGanz = g; pfEigenSetzen(); pfSchreibenWeg();
        if (erkOffen.pf || (pfImport && !pfM5Ok)) { erkFertig('pf', false); pfM5Leeren(); setzePflege({ stufen: {}, m5: { '5.16': 0 }, inkontinenz: {}, bedarfskonstellation: false }); $('pf-4K').value = ''; $('pf-pgb').value = ''; $('pf-msg').textContent = ''; $('pf-gegen').replaceChildren(); pfImport = null; pfM5Ok = true; pf16Offen = false; }
        unterartStand.pf = null;
        if (g.pgBescheid != null && g.pgBescheid !== '') $('pf-pgb').value = g.pgBescheid;
        if (g.alterJahre != null) $('pf-alter').dataset.ausCheck = $('pf-alter').value = String(g.alterJahre);
        if (g.alterMonate != null) $('pf-monate').dataset.ausCheck = $('pf-monate').value = String(g.alterMonate);
        $('pf-art-h').checked = true; zeigePfArt(); zeigePflege();
        if ($('pf-wid-mehr')) $('pf-wid-mehr').open = true;
        pfAnfang('art'); pfAnsicht();
        return;
      }
      erkFertig('pf', false); // Antworten der eigenen Einschätzung, nicht aus dem Brief
      pfImport = null; pfM5Ok = true; pf16Offen = false; unterartStand.pf = null; pfPrivatBrief = pfVersPrivat(); // kein Brief: Auswahl gesetzlich/privat gilt
      setzePflege(g);
      if (g.alterJahre != null) $('pf-alter').value = g.alterJahre;
      if (g.alterMonate != null) $('pf-monate').value = g.alterMonate;
      if (art === 'widerspruch') $('pf-art-w').checked = true;
      zeigePfArt(); zeigePflege();
      pfAnfang(art ? 'art' : null); pfAnsicht();
      if (art && $('pf-wid-mehr')) $('pf-wid-mehr').open = true; // aus der Einschätzung mit gewählter Art: Schreiben gleich offen
    },
    eigene(g) {
      // Die App übergibt die gespeicherte Einschätzung bei jedem Öffnen. Neu oder geändert, während der Brief einer anderen Person offen ist: Zuordnung unbekannt
      const neu = !!g && (eigenGanz || !eigenMerk ? pfNurAntworten(g) !== pfNurAntworten(eigenGanz) : kurzwert(pfNurAntworten(g)) !== eigenMerk);
      if (neu && pfFremd()) pfEigenKey = eigenGanz || eigenMerk ? '?' : pfAkt;
      eigenGanz = g || null; eigenMerk = null; pfEigenSetzen();
      // Alter aus der Einschätzung übernehmen, wenn noch keins eingetragen ist (UX-Audit D #3)
      pfAlterEigenes();
      zeigePflege();
    }
  };
  // Prüfrunde 5 F5 (15.12.2026): Steht im Gutachten-Feld schon ein anderes Alter (z. B. 82 aus einer früheren Prüfung) als in der eigenen
  // Einschätzung (Kind 15 Monate), gehören beide wohl zu verschiedenen Personen: Hinweis am Feld, nichts still überschreiben. Test [pf-alter-abw].
  function pfAlterEigenes() {
    for (const [id, w] of [['pf-alter', eigen && eigen.alterJahre], ['pf-monate', eigen && eigen.alterMonate]]) if (w != null && w !== '' && !$(id).value) $(id).dataset.ausCheck = $(id).value = String(w);
  }
  function pfAlterAbw() {
    const feld = $('pf-alter'); if (!feld) return;
    let p = $('pf-alter-abw');
    const leer = (v) => v == null || v === '';
    const ej = eigen ? eigen.alterJahre : null, em = eigen ? eigen.alterMonate : null;
    const abw = !!eigen && !leer(ej) && !leer(feld.value) && (Number(ej) !== Number(feld.value) || (!leer(em) && !leer($('pf-monate').value) && Number(em) !== Number($('pf-monate').value)));
    if (!abw) { if (p) { p.hidden = true; p.textContent = ''; } return; }
    if (!p) { p = h('p', { class: 'small pp-fehlt-hinweis', id: 'pf-alter-abw', role: 'status' }); feld.insertAdjacentElement('afterend', p); }
    const alt = (j, m) => (!leer(m) && Number(j) < 2 ? tA('pf.abw.monate', '{n} Monate', { n: String(m) }) : tA('pf.abw.jahre', '{n} Jahre', { n: String(j) }));
    p.textContent = tA('pf.abw.alter', 'Die eigene Einschätzung ist für eine Person mit {eigen}, hier steht {gutachten}. Gehören Einschätzung und Gutachten zur selben Person? Bitte das Alter prüfen.',
      { eigen: alt(ej, em), gutachten: alt(feld.value, $('pf-monate').value) });
    p.hidden = false;
  }
  for (const id of ['pf-alter', 'pf-monate']) if ($(id)) $(id).addEventListener('input', pfAlterAbw);
  // Datum des Bescheids nicht sicher erkannt: Feld leer lassen und als „bitte eintragen“ markieren (nie ein anderes Datum raten)
  function datumFehlt(id) {
    const el = $(id); el.classList.add('pp-fehlt');
    let p = $(id + '-fehlt');
    if (!p) {
      p = h('p', { class: 'small pp-fehlt-hinweis', id: id + '-fehlt', text: 'Bitte eintragen: Das Datum des Bescheids wurde nicht sicher erkannt. Es steht meist oben rechts im Brief oder hinter „Bescheid vom“.' });
      el.insertAdjacentElement('afterend', p); el.setAttribute('aria-describedby', p.id);
      el.addEventListener('input', () => { if (el.value) { el.classList.remove('pp-fehlt'); p.hidden = true; } });
    }
    p.hidden = false;
  }
  // Kennungen aus dem Brieflesen (eigene Felder) → Feld „im Bescheid“ (erweiterungen/vorschau.html)
  const AUS_BESCHEID = { 'bs-miete': 'bs-b-miete', 'bs-heiz': 'bs-b-heiz', 'ga-miete': 'ga-b-miete', 'ga-heiz': 'ga-b-heiz', 'wg-kalt': 'wg-b-kalt', 'wg-n': 'wg-b-n', 'kz-wohn': 'kz-b-wohn' };
  // „Nicht geprüft“-Liste je Prüfung aus dem Check (Prüfrunde 4, 14.12.2026, F1, Fehlerart „Einkommensart aus dem Check fehlt in der Bescheid-Prüfung“):
  // was keine Prüfung selbst übernimmt oder rechnet, steht in der Liste der fehlenden Angaben, bis die Person den Haken setzt.
  const UNGEPR_ZEIGE = () => ({ bs: zeigeBescheid, ga: zeigeGSA, wg: zeigeWG, kz: zeigeKiZ });
  // Texte mit Schlüssel (alle Sprachen, Einfache Sprache, Sie: src/lang/zusatz, einfach/zusatz.json, sie/*; Fable PR #366)
  // jeder Text über tA (Schlüssel + deutscher Standard), damit Einfache Sprache und Übersetzungen greifen
  const ug = (k, p) => {
    switch (k) {
      case 'pb.ug.unt': return tA('pb.ug.unt', 'Unterhalt oder Unterhaltsvorschuss der Kinder aus deinem Check ({wert} im Monat), bitte {wo}', p);
      case 'pb.ug.waisen': return tA('pb.ug.waisen', 'Waisenrente der Kinder aus deinem Check ({wert} im Monat), bitte {wo}', p);
      case 'pb.ug.kindeink': return tA('pb.ug.kindeink', 'eigenes Einkommen der Kinder aus deinem Check ({wert} im Monat), bitte {wo}', p);
      case 'pb.ug.uz': return tA('pb.ug.uz', 'Unterhalt, den du zahlst ({wert} im Monat): Ob er abgezogen wird, rechnet SoLo hier nicht', p);
      case 'pb.ug.kap': return tA('pb.ug.kap', 'Kapitalerträge aus deinem Check ({wert} im Jahr): Wie der Bescheid sie anrechnet, rechnet SoLo hier nicht', p);
      case 'pb.ug.zuswer': return tA('pb.ug.zuswer', 'Betriebsrente, Riester-Rente oder private Rente (laut Check {wert} im Monat ausgezahlt): bitte bei der Person, die sie bekommt, von der Rente abziehen und getrennt eintragen', p);
      case 'pb.ug.gr33': return tA('pb.ug.gr33', 'Mindestens 33 Jahre Grundrentenzeiten (laut Check): bitte oben bei der Person angeben, für die das gilt', p);
      case 'pb.ug.kzausb': return tA('pb.ug.kzausb', 'Freibetrag für Eltern unter 25 in Schule, Studium oder Ausbildung (§ 11b Abs. 2b SGB II): rechnet SoLo beim Kinderzuschlag nicht mit', p);
      case 'pb.ug.schw': return tA('pb.ug.schw', 'Schwangerschaft (laut Check): bitte bei der schwangeren Person ankreuzen, wenn der Bescheid für die Zeit ab der 13. Woche gilt', p);
      case 'pb.ug.g': return tA('pb.ug.g', 'Merkzeichen G (laut Check): bitte bei der Person ankreuzen, der der Ausweis gehört', p);
      case 'pb.ug.sb': return tA('pb.ug.sb', 'Schwerbehinderung oder Pflegegrad (laut Check): bitte oben die Zahl der Personen eintragen, für die der Freibetrag gilt', p);
      case 'pb.ug.mehr': return tA('pb.ug.mehr', 'Mehrbedarf (laut Check, zum Beispiel wegen Schwangerschaft, Warmwasser, Behinderung oder teurer Ernährung): Ob der Bescheid ihn richtig ansetzt, rechnet SoLo hier nicht', p);
      case 'pb.ug.wfbmlohn': return tA('pb.ug.wfbmlohn', 'Lohn und Werkstattlohn zusammen (Person {n}): Für den Werkstattlohn gilt ein anderer Freibetrag, das rechnet SoLo hier nicht', p);
      case 'pb.ug.einkwg': return tA('pb.ug.einkwg', 'Einkommen von Person {n}: Im Check steht dazu nichts. Gibt es eins, bitte als eigene Zeile eintragen', p);
      case 'pb.ug.wo.bs': return tA('pb.ug.wo.bs', 'beim Kind eintragen (anderes Einkommen bzw. Lohn)', p);
      case 'pb.ug.wo.kz': return tA('pb.ug.wo.kz', 'beim Kind eintragen (Unterhalt bzw. eigenes Einkommen)', p);
      case 'pb.ug.wo.kzu': return tA('pb.ug.wo.kzu', 'bei den Kindern unter „Unterhalt“ eintragen, für jedes Kind seinen Anteil', p);
      case 'pb.ug.wo.wg': return tA('pb.ug.wo.wg', 'als eigene Zeile eintragen (Lohn mit Bruttobetrag)', p);
      default: return k;
    }
  };
  const ungeprHinweisNur = { bs: [], ga: [], wg: [], kz: [] }; // nur Hinweis beim Ergebnis, ohne Haken (z. B. Partner beim Kinderzuschlag)
  const ungeprHh = {}; // Angaben aus dem Check, aus denen die Liste entstand (für das Speichern im Fall, pruefStand)
  function ungeprSetzen(art, hh) {
    const teil = { jc: 'bs', sa: 'ga', wg: 'wg', fk: 'kz' }[art]; if (!teil) return;
    ungeprHh[teil] = hh || null;
    const wt = (hh && hh.weitere) || {}, erw = (hh && hh.erwachsene) || [], n = (v) => (v === '' || v == null || !Number.isFinite(+v) ? 0 : +v), l = [];
    const wo = (teil === 'bs' || teil === 'kz' || teil === 'wg') ? ug('pb.ug.wo.' + teil) : '';
    const woU = teil === 'kz' ? ug('pb.ug.wo.kzu') : wo; // Unterhalt und Waisenrente zählen voll, „eigenes Einkommen“ ist Lohn (fünfte Runde, Fund 3)
    const kinderZahl = ((hh && hh.kinder) || []).length + (n(wt.junge) || 0);
    const hatEink = (p) => n(p.brutto) > 0 || n(p.netto) > 0 || !!(p.eg && p.eg.betrag) || !!(p.zweit && n(p.zweit.betrag) > 0);
    // Unterhalt und Waisenrente der Kinder: bei genau einem Kind schon in dessen Zeile übernommen; Wohngeld als eigene Zeile
    if ((teil === 'bs' || teil === 'kz') && n(wt.unterhaltKind) > 0 && kinderZahl !== 1) l.push(ug('pb.ug.unt', { wert: eurZ(wt.unterhaltKind), wo: woU }));
    if (teil === 'bs' || teil === 'kz') { if (n(wt.waisen) > 0 && kinderZahl !== 1) l.push(ug('pb.ug.waisen', { wert: eurZ(wt.waisen), wo: woU })); } // Wohngeld: eigene Zeile „Waisenrente“
    if (teil !== 'ga') {
      if (n(wt.kindEink) > 0) l.push(ug('pb.ug.kindeink', { wert: eurZ(wt.kindEink), wo }));
      if (n(wt.uz) > 0) l.push(ug('pb.ug.uz', { wert: eurZ(wt.uz) }));
    }
    // Angaben aus dem Check, bei denen offen ist, für wen oder ab wann sie gelten: nennen statt raten (Abschlussrunde 9, Fund 3, Test [r9-angaben])
    if (teil === 'bs' && wt.schwanger) l.push(ug('pb.ug.schw'));
    if (teil === 'ga' && wt.mzG) l.push(ug('pb.ug.g'));
    if (teil === 'wg' && wt.sb) l.push(ug('pb.ug.sb'));
    if (teil !== 'wg' && (wt.mehr || (teil === 'kz' && (wt.schwanger || wt.warmwasser)) || (teil !== 'ga' && wt.mzG) || (teil === 'ga' && (wt.schwanger || wt.essen)))) l.push(ug('pb.ug.mehr'));
    // Wohngeld: Person ohne jede Angabe zum Einkommen hätte sonst still keine Zeile (Test [r9-person-eink])
    if (teil === 'wg' && erw.some(hatEink)) erw.forEach((p, i) => { if (!hatEink(p) && p.art !== 'ohne' && p.art !== 'asylblg') l.push(ug('pb.ug.einkwg', { n: String(i + 1) })); });
    if (n(wt.kap) > 0) l.push(ug('pb.ug.kap', { wert: eurZ(wt.kap) }));
    if (teil === 'ga') erw.slice(0, 2).forEach((p, i) => { const a = p.art || 'lohn', z = (p.zweit && n(p.zweit.betrag) > 0 && p.zweit.art) || ''; if ((a === 'wfbm' && /^(lohn|selbst)$/.test(z)) || (z === 'wfbm' && /^(lohn|selbst)$/.test(a))) l.push(ug('pb.ug.wfbmlohn', { n: String(i + 1) })); });
    if ((teil === 'ga' || teil === 'wg') && wt.gr33Wer) l.push(ug('pb.ug.gr33'));
    if (n(wt.zusWer) > 0 && (teil === 'ga' || (teil === 'wg' && wt.gr33Wer))) l.push(ug('pb.ug.zuswer', { wert: eurZ(wt.zusWer) }));
    // Kinderzuschlag: Freibetrag für unter 25-Jährige in Schule, Studium oder Ausbildung (§ 11b Abs. 2b SGB II) rechnet bescheid-kiz.js nicht
    if (teil === 'kz' && erw[0] && erw[0].ausb === 'ja' && (!(n(erw[0].alter) >= 25) || !!erw[0].alterOffen) && (n(erw[0].brutto) > 0 || n(erw[0].netto) > 0)) l.push(ug('pb.ug.kzausb'));
    // Zweiter Elternteil mit Lohn: ob er unter 25 in Ausbildung ist, fragt der Check nicht – nur Hinweis (Fable PR #366, klein)
    ungeprHinweisNur[teil] = teil === 'kz' && erw[1] && (n(erw[1].brutto) > 0 || n(erw[1].netto) > 0) && (!erw[1].art || erw[1].art === 'lohn')
      ? [tA('pb.ug.kzPartner', 'Ist der zweite Elternteil unter 25 und in Schule, Studium oder Ausbildung, bleibt von seinem Lohn mehr frei (§ 11b Abs. 2b SGB II). Das fragt der Check nicht ab; SoLo rechnet ohne diesen Freibetrag.')] : [];
    ungeprueft[teil] = l;
    const erg = $(teil + '-erg'); let lab = $(teil + '-ungepr');
    if (!l.length) { if (lab) lab.remove(); return; }
    if (!lab) {
      const c = h('input', { type: 'checkbox', id: teil + '-ungepr-ok' });
      c.addEventListener('change', () => UNGEPR_ZEIGE()[teil]());
      lab = h('label', { class: 'check pp-ungepr', id: teil + '-ungepr' }, c, h('span', { 'data-t': 'pb.ug.ok', text: ' ' + tA('pb.ug.ok', 'Die Angaben unter „nicht geprüft“ habe ich selbst eingetragen oder mit einer Beratung geklärt.') }));
      erg.parentNode.insertBefore(lab, erg);
    }
    $(teil + '-ungepr-ok').checked = false;
  }
  // ---------------- Rest des vorigen Briefs, andere Person (Prüfrunde 9, 20.12.2026, Tests [r9-rest], [r9-person]) ----------------
  // Fertiges Schreiben, Fristtext, Fragen und Liste gehören zum vorigen Brief bzw. zum alten Datum. Das gespeicherte Schreiben im Vorgang bleibt.
  function widWeg(p) {
    const ta = $(p + '-wid-text'); if (!ta) return;
    delete widMerk[p]; ta.value = ''; ta.hidden = true; if ($(p + '-wid-copy')) $(p + '-wid-copy').hidden = true; if ($(p + '-copy-msg')) $(p + '-copy-msg').textContent = '';
    const f = $(p + '-frist'); if (f) { f.textContent = ''; f.classList.remove('frist'); }
    if ($(p + '-wid-fragen')) $(p + '-wid-fragen').remove();
    merkKnopf(p, null); berWeg(p); widErsetzenWeg(p);
  }
  // Schreiben mit Zahlen gehört zu dem Stand, aus dem es entstand (Prüfrunde 9, Bescheid, Fund 1): Ändern sich Gründe oder fehlende Angaben, ist es
  // veraltet. Unverändertes Schreiben verschwindet, selbst bearbeiteter Text bleibt mit Hinweis stehen. Test [r9-alt]
  const widMerk = {};
  function widStand(p) {
    const st = p === 'bs' ? bescheidStand() : p === 'kz' ? kizStand() : p === 'ga' ? { e: leseGSA(), fehlt: fehltGSA(leseGSA()) } : { e: leseWG(), fehlt: fehltWG(leseWG()) };
    return JSON.stringify([[...BRIEF_KOPF[p], p + '-name', p + '-anschrift', p + '-ort', p + '-datum'].map((id) => ($(id) ? $(id).value : '')), !!st.fehlt.length && profi(), widPunkte(({ bs: pruefeSGB2, ga: pruefeGSA, wg: pruefeWG, kz: pruefeKiZ })[p](st.e), st.fehlt)]);
  }
  const widMerken = (p) => { widMerk[p] = { stand: widStand(p), text: $(p + '-wid-text').value }; };
  function widPruefen(p) {
    const ta = $(p + '-wid-text'), m = widMerk[p]; if (!m || !ta || ta.hidden || widStand(p) === m.stand) return;
    const eigen = ta.value !== m.text; delete widMerk[p]; if (!eigen) widWeg(p);
    const f = $(p + '-frist'); if (f) f.textContent = tA('bp.wid.alt', 'Du hast Angaben geändert. Das Schreiben passt nicht mehr dazu. Bitte erstelle es neu.') + (eigen && f.textContent ? ' ' + f.textContent : '');
  }
  const BRIEF_KOPF = { bs: ['bs-jc', 'bs-bg'], ga: ['ga-stelle', 'ga-az'], wg: ['wg-stelle', 'wg-az'], kz: ['kz-kgnr'] }, BRIEF_NR = { bs: 'bs-bg', ga: 'ga-az', wg: 'wg-az', kz: 'kz-kgnr' };
  for (const p of Object.keys(BRIEF_KOPF)) for (const id of BRIEF_KOPF[p].concat(p + '-name', p + '-anschrift', p + '-ort')) if ($(id)) $(id).addEventListener('input', () => widPruefen(p)); // Empfänger, Zeichen, Absender geändert
  // Alles, was zum Brief gehört (auch von Hand eingetragen): Beträge „im Bescheid“, Datum, Ankunftstag, Stelle, Nummer, Art, Schreiben
  function briefWeg(p) {
    const sec = $(ERK[p][0]); if (!sec) return;
    erkFertig(p, false); markenWeg(sec);
    for (const el of sec.querySelectorAll('input, select')) {
      if (!(el.dataset.ausBrief || new RegExp('^' + p + '-b-').test(el.id) || BRIEF_KOPF[p].includes(el.id) || el.id === p + '-datum' || el.id === p + '-zugang')) continue;
      el.value = ''; delete el.dataset.ausBrief; delete el.dataset.eigen; delete el.dataset.ok; el.classList.remove('pp-erkannt', 'pp-unsicher');
    }
    for (const st of [unterartStand, ohneRbbStand, erstattungStand, wsbFrage, mehrStand, mietStand, briefStand, fristGemerkt]) delete st[p];
    widWeg(p);
  }
  // Werte aus dem Check: Feld merkt sich den eingesetzten Wert. Unverändert → beim nächsten Einlesen neu aus dem Check (Prüfrunde 9, B11: eine im
  // Check berichtigte Miete kam nicht an). Selbst geänderte Werte bleiben.
  const TABELLE = { bs: 'bs-personen', wg: 'wg-mitglieder', kz: 'kz-kinder' }, tabStand = {};
  const feldStand = (el) => (el.type === 'checkbox' ? String(el.checked) : el.value);
  const ausCheck = (id, v) => { const el = $(id); if (!el || el.dataset.eigen) return; if (el.type === 'checkbox') el.checked = !!v; else el.value = v; el.dataset.ausCheck = feldStand(el); };
  const tabSig = (p) => JSON.stringify([...$(TABELLE[p]).children].map((tr) => [tr.dataset.abzugGewaehlt || '', ...[...tr.querySelectorAll('input, select')].map(feldStand)]));
  // Herkunft je Zeile (dritte Runde, Fund 2, Test [r9-check]): Wird der Check geändert, kommt die Änderung auch dann an, wenn in der Tabelle etwas
  // nachgetragen wurde. Nachgetragenes bleibt, solange die Angabe im Check gleich ist. tabHh: { hh, pers, zeilen: [{ tr, teile }] }
  const tabHh = {}, checkText = (hh) => JSON.stringify([hh.erwachsene, hh.kinder, hh.weitere]), EINK_FELDER = { ga: ['rente', 'brutto', 'zus', 'lohn', 'lohnb', 'sonst', 'gr'], kz: ['b', 'n', 's'] };
  const eink = (p) => JSON.stringify(p ? [p.art, p.brutto, p.netto, p.zweit, p.eg, p.grundrente33, p.zusatzRente] : null);
  const zeilenEl = (tr) => (tr ? [...tr.querySelectorAll('input, select')] : []), ZEILEN_TEILE = { bs: [[0], [1, 2, 3, 4]], kz: [[0], [1], [2]] };
  function zeilenBild(p, tr) {
    const el = zeilenEl(tr), d = tr.dataset, w = (l) => l.map((i) => (el[i] ? feldStand(el[i]) : ''));
    if (p === 'wg') return { rolle: feldStand(tr.querySelector('select')), gruppe: '', ganz: JSON.stringify([d.person, d.ausbezahlt, !!d.azubi, el.filter((x) => !/Pauschalabzug|abzug/i.test(x.id + (x.getAttribute('aria-label') || ''))).map(feldStand)]), teile: [] };
    const teile = ZEILEN_TEILE[p].map((l, i) => ({ l, bild: JSON.stringify([d.rolle, i ? '' : d.gruppe, w(l)]) }));
    return { rolle: d.rolle || 'kind', gruppe: d.gruppe || '', ganz: JSON.stringify([teile.map((t) => t.bild), d.ausb, d.geb, d.offen]), teile };
  }
  const setzeTeil = (l, von, nach) => l.forEach((j) => { if (nach[j].type === 'checkbox') nach[j].checked = von[j].checked; else nach[j].value = von[j].value; });
  const teilLeer = (l, els) => l.every((j) => (els[j].type === 'checkbox' ? !els[j].checked : els[j].value === ''));
  const passtAlter = (a, g) => a === '' || !g || (g === 'u6' ? +a < 6 : g === '6bis13' ? +a >= 6 && +a < 14 : +a >= 14 && +a < 18);
  // Wohngeld: gleiche Art ist nur dann dasselbe Einkommen, wenn Brutto und Unterhalt gleich sind oder im Check fehlen (ausgezahlter Betrag höchstens so hoch)
  const gleichesEinkommen = (neu, hand) => {
    const n = neu.querySelectorAll('input'), x = hand.querySelectorAll('input');
    return [0, 1].every((i) => n[i].value === x[i].value || (n[i].value !== '' && x[i].value !== '' && Math.abs(n[i].value - x[i].value) <= 1) || (i === 0 && n[0].value === '' && +x[0].value >= (+neu.dataset.ausbezahlt || 0)));
  };
  // Neue Zeilen aus dem Check stehen in der Tabelle; alt: voriger Stand des Checks; altZeilen: vorige Zeilen mit den Eingaben. Gleiche Angabe im Check →
  // alte Zeile bzw. alter Teil bleibt. Von Hand ergänzte Zeilen bleiben immer; bringt der Check eine neue Zeile derselben Rolle (Erwachsene; Kind mit
  // passendem Alter; Wohngeld: dasselbe Einkommen), ist es dieselbe Person: eine Zeile, leere Teile aus der Handeingabe (Nachprüfung der dritten Runde)
  function zeilenMischen(p, alt, altZeilen) {
    const tb = $(TABELLE[p]), neu = [...tb.children].map((tr) => ({ tr, ...zeilenBild(p, tr) })), frei = alt.zeilen.slice();
    const nimm = (n, f) => { const i = n.alt ? -1 : frei.findIndex((a) => a && f(a, n)); if (i >= 0) { n.alt = frei[i]; frei[i] = null; } };
    neu.forEach((n) => { nimm(n, (a) => a.ganz === n.ganz); n.gleich = !!n.alt; });
    neu.forEach((n) => nimm(n, (a) => a.rolle === n.rolle && a.gruppe === n.gruppe)); neu.forEach((n) => nimm(n, (a) => a.rolle === n.rolle));
    neu.forEach((n) => {
      const a = n.alt; if (!a) return;
      // Zeile war vor dem Speichern schon entfernt (F7: gespeicherter Stand ohne Zeile): wie vor F7 nicht zurückholen (Prüfung PR #416, E1)
      if (!a.tr) { if (n.gleich) n.tr.remove(); return; }
      const da = altZeilen.includes(a.tr), els = zeilenEl(n.tr), altEls = zeilenEl(a.tr);
      if (n.gleich) { if (da) { els.forEach((x, j) => (checkOffen[p] || []).forEach((o) => { if (o.el === x) o.el = altEls[j]; })); n.tr.replaceWith(a.tr); } else n.tr.remove(); n.tr = a.tr; return; }
      if (da) n.teile.forEach((t, k) => { if (a.teile[k] && a.teile[k].bild === t.bild) setzeTeil(t.l, altEls, els); });
    });
    altZeilen.filter((tr) => !alt.zeilen.some((a) => a.tr === tr)).forEach((tr) => {
      const hand = zeilenEl(tr), b = zeilenBild(p, tr), n = neu.find((x) => !x.alt && !x.hand && x.rolle === b.rolle && (p === 'wg' ? gleichesEinkommen(x.tr, tr) : b.rolle !== 'kind' || passtAlter(hand[0].value, x.gruppe)));
      if (!n) { tb.append(tr); return; }
      n.hand = true; const els = zeilenEl(n.tr), bn = n.tr.querySelector('input'); if (p === 'wg' && bn.value === '') bn.value = tr.querySelector('input').value; n.teile.forEach((t) => { if (teilLeer(t.l, els)) setzeTeil(t.l, hand, els); });
    });
    return neu.map((n) => ({ tr: n.tr, rolle: n.rolle, gruppe: n.gruppe, ganz: n.ganz, teile: n.teile }));
  }
  const feldLeer = (el) => { if (el.type === 'checkbox') el.checked = el.defaultChecked; else if (el.tagName === 'SELECT') { for (const o of el.options) o.selected = o.defaultSelected; } else el.value = el.defaultValue; egMarke(el, null); delete el.dataset.ausCheck; delete el.dataset.eigen; };
  // Auswahl und Haken selbst geändert: gilt als eigene Angabe, auch wenn sie dem Anfangswert gleicht
  for (const id of ['ga-zahl', 'kz-zahl', 'wg-ae', 'wg-stufe', 'ga-gr1', 'ga-gr2', 'bs-ww', 'ga-ww']) if ($(id)) $(id).addEventListener('change', () => { $(id).dataset.eigen = '1'; delete $(id).dataset.ausCheck; });
  const eigeneFelder = (p) => [...$(p + '-form').querySelectorAll('input, select')].filter((el) => !el.closest('tbody') && !new RegExp('^' + p + '-b-').test(el.id) && !el.dataset.ausBrief);
  function checkWeg(p) {
    for (const el of eigeneFelder(p)) if (el.dataset.ausCheck != null) { if (el.dataset.ausCheck === feldStand(el)) feldLeer(el); else delete el.dataset.ausCheck; }
    if (TABELLE[p] && tabStand[p] != null && tabStand[p] === tabSig(p)) $(TABELLE[p]).replaceChildren();
    if (TABELLE[p]) delete tabStand[p];
    if (p === 'wg' && wgStufen && !wgStufen.hand && !$('wg-stufe').dataset.ausBrief && $('wg-stufe').value === String(wgStufeSoll())) $('wg-stufe').value = '';
  }
  // Brief einer anderen Person (Prüfrunde 9, B5, wie [pf-r8] bei der Pflege): Name im Anschriftenfeld passt nicht zum Absender im Vorgang, oder ohne
  // lesbaren Namen ist die Nummer anders als beim vorigen Brief. Dann kommen Name, Anschrift und Angaben aus dem Check nicht in Prüfung und Schreiben.
  const fremd = {}, fremdHalt = {}, letzteFuelle = {};
  const NAME_AMT = /jobcenter|agentur|amt\b|stadt|gemeinde|kreis|kasse|behörde|bezirk|service|postfach|wohngeld|stelle|bescheid|versicherung|zentrum|team|straße|platz|gmbh|referat|fachbereich|abteilung|leistungen|bürgermeister|landrat|magistrat|senat/i;
  // Anschriftenfelder: Name (Ehepaar: zwei Zeilen) über Straße mit Hausnummer und PLZ mit Ort. stark: „Frau/Herrn/Familie“ steht dabei. Der Briefkopf
  // einer Behörde sieht genauso aus („Musterland Nord“, „Auskunft erteilt: Frau Schmidt“), darum alle Felder sammeln und erst danach zuordnen
  function briefFelder(text) {
    const z = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean), liste = [];
    const NAME = /^(Herrn?\s+|Frau\s+|Familie\s+|Eheleute\s+)?([A-ZÄÖÜŞÇĞİÉ][A-Za-zÀ-ž'’.-]*(?:\s+(?:von|van|de|der|den|zu|und|el|al|bin|[A-ZÄÖÜŞÇĞİÉ][A-Za-zÀ-ž'’.-]*)){0,5})$/, VOR = /^(?:Herrn?|Frau|Familie|Eheleute)$/;
    const zeile = (k) => {
      const m = k >= 0 && !VOR.test(z[k]) && !NAME_AMT.test(z[k]) ? NAME.exec(z[k]) : null; if (!m) return null;
      const stark = !!m[1] || (k > 0 && VOR.test(z[k - 1])), n = nameTeile(m[2]).length; return n > 1 || (n && stark) ? { name: m[2], stark } : null;
    };
    for (let i = 2; i < Math.min(z.length, 60); i++) {
      if (!/^\d{5}\s+[A-ZÄÖÜ]/.test(z[i]) || !/\s\d+\s?[a-zA-Z]?(?:[-/]\d+)?$/.test(z[i - 1])) continue;
      const a = zeile(i - 2); if (!a) continue;
      const b = zeile(VOR.test(z[i - 3] || '') ? i - 4 : i - 3);
      liste.push({ namen: b && b.stark ? [a.name, b.name] : [a.name], stark: a.stark });
    }
    return liste;
  }
  // Anrede mit Namen: „Sehr geehrte Frau Beispiel“ (Nachname), „Guten Tag Jonas Muster“; nicht „Sehr geehrte Kundin“
  const anrede = (text) => {
    const m = /(?:Sehr geehrte[rs]?|Guten Tag|Hallo|Liebe[r]?)\s+((?:Frau|Herrn?|Familie|Eheleute)\s+)?(?:(?:Dr|Prof)\.\s+)*([A-ZÄÖÜŞÇĞİÉ][^,\n!:]{1,60})/.exec(String(text || ''));
    if (!m || /\d|\bund\b/.test(m[2]) || (!m[1] && (nameTeile(m[2]).length < 2 || /kund|antrag|bürger|leistung|empfäng|mieter|versichert|damen/i.test(m[2])))) return '';
    return m[2].trim();
  };
  // Höchstens ein verlesener Buchstabe (ab 4 Buchstaben), nicht am Wortende: „Maria“ und „Mario“, „Martin“ und „Martina“ sind verschieden
  const wortNah = (a, b) => {
    if (a === b) return true; if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0; while (i < a.length && a[i] === b[i]) i++;
    let j = 0; while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
    return j > 0 && Math.max(a.length, b.length) - i - j <= 1;
  };
  // Schreibweisen angleichen: ş = s, ı = i, ö = oe = o
  const nameTeile = (n) => String(n || '').toLowerCase().replace(/ı/g, 'i').replace(/ß/g, 'ss').replace(/ł/g, 'l').normalize(/NFD/.source).replace(/[^a-z\s,-]/g, '').replace(/([aou])e/g, '$1').split(/[\s,-]+/).filter((x) => x.length > 1 && !/^(herrn?|frau|familie|eheleute|dr|prof|und|von|van|de|der|den|zu)$/.test(x));
  const nameGleich = (a, b) => { let x = nameTeile(a), y = nameTeile(b); if (x.length > y.length) [x, y] = [y, x]; return !x.length || x.join('') === y.join('') || x.every((t) => y.some((u) => wortNah(t, u))); };
  // Zu wem gehört der neue Brief? Zuerst der Name, dann die Nummer (Ämter drucken teils für alle dasselbe Zeichen). Eigene Namen: Absender im Vorgang
  // und Namen, die zur Anrede passen. Felder ohne klare Zuordnung, die per Knopf bestätigt wurden (kopfNamen: Briefkopf, Ansprechperson), zählen nie als
  // eigener Name. Unklar heißt nachfragen. Nie mit dem zuletzt gelesenen Brief vergleichen: der kann selbst fremd gewesen sein. Test [r9-person] (Tabelle)
  // Ergebnis: x = fremd, neu = andere fremde Person als bisher (dann Felder leeren), wer = Angaben des Briefs
  // Absender in anderer Schrift (arabisch, kyrillisch): nicht vergleichbar, zählt wie „kein Name eingetragen“; dann gelten Nummer und gelernter Name
  let eigenNamen = [], eigenNr = {}, kopfNamen = []; const fremdWer = {};
  const nrNorm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const gehoert = (m, l) => l.some((e) => nameGleich(m, e));
  function fremdPruefen(p, text, nrAlt, nrNeu, akteNamen) { // akteNamen: Personen aus den Anträgen dieses Vorgangs
    const n = nrNorm(nrNeu), an = anrede(text), feldName = $(p + '-name').value.trim(), ich = nameTeile(feldName).length ? feldName : '', eigene = (ich ? [ich] : []).concat(eigenNamen, (akteNamen || []).filter((m) => nameTeile(m).length)), w = fremdWer[p] || {}, alle = briefFelder(text);
    const nr = eigenNr[p] = eigenNr[p] || []; if (!fremd[p] && nrNorm(nrAlt) && !nr.includes(nrNorm(nrAlt))) nr.push(nrNorm(nrAlt));
    const eigenes = alle.find((f) => f.namen.some((m) => gehoert(m, eigene))), eigenesFeld = !!eigenes, nach = nameTeile(an).pop();
    const zurAnrede = nach ? alle.filter((f) => f.namen.some((m) => nameTeile(m).some((t) => wortNah(t, nach)))).pop() : null;
    const felder = alle.filter((f) => f === zurAnrede || !f.namen.some((m) => gehoert(m, kopfNamen))), wahl = zurAnrede || felder.filter((f) => f.stark)[0] || felder[0] || null;
    const wer = { name: wahl ? wahl.namen[0] : an, an, nr: n, sicher: !!zurAnrede || (!alle.length && !!an) || (alle.length === 1 && alle[0].stark && !an), namen: felder.flatMap((f) => f.namen) };
    let x = !!fremd[p];
    if (eigenesFeld && (!an || gehoert(an, eigene) || !zurAnrede || zurAnrede.namen.some((m) => gehoert(m, eigene)))) x = false; // voller Name passt, auch mit neuer Nummer
    else if (eigene.length && felder.length) x = true; // Anschriftenfeld, aber nicht der eigene Name
    else if (eigene.length && an && !gehoert(an, eigene)) x = true;
    else if (n && n === w.nr) x = true;
    else if (n && nr.length) x = !nr.includes(n);
    else if (an && eigene.length && w.name && !nameGleich(an, w.name)) x = false; // nur Nachname in der Anrede: passt zur eigenen, nicht zur anderen Person
    const gleich = wer.name && w.name && nameGleich(wer.name, w.name);
    const neu = x && !!fremd[p] && !gleich && (n && w.nr ? n !== w.nr || (!!an && !!w.an && !nameGleich(an, w.an)) : !!wer.name && !!w.name);
    if (x) fremdWer[p] = { name: wer.name || (neu ? '' : w.name) || '', an: an || (neu ? '' : w.an) || '', nr: n || (neu ? '' : w.nr) || '' };
    else { delete fremdWer[p]; nrMerken(p, n); if (!eigenesFeld && !ich && wer.sicher && nameTeile(wer.name).length > 1) eigenNamen.push(wer.name); }
    return { x, neu, wer };
  }
  const nrMerken = (p, n) => { if (n && !(eigenNr[p] = eigenNr[p] || []).includes(n)) eigenNr[p].push(n); };
  // Knopf „gehört zum selben Haushalt“
  function haushaltMerken(p, wer) {
    nrMerken(p, wer.nr);
    if (wer.sicher && wer.name) eigenNamen.push(wer.name); else kopfNamen.push(...wer.namen);
  }
  const absVon = (p) => (fremd[p] ? {} : { name: $(p + '-name').value.trim(), strasse: $(p + '-anschrift').value.trim(), ort: $(p + '-ort').value.trim() });
  function eigenesWeg(p) { // Angaben der bisherigen Person beiseitelegen (Zeilen samt Bedienung), Felder leer
    if (!fremdHalt[p]) fremdHalt[p] = { felder: eigeneFelder(p).map((el) => [el, feldStand(el), Object.assign({}, el.dataset)]), zeilen: TABELLE[p] ? [...$(TABELLE[p]).children] : [], tab: tabStand[p], stufen: wgStufen };
    eigeneFelder(p).forEach(feldLeer); if (TABELLE[p]) $(TABELLE[p]).replaceChildren(); delete tabStand[p];
    if (p === 'wg') wgStufen = null;
  }
  // behalten: im Zustand „andere Person“ selbst Eingetragenes bleibt (Knopf „gehört zum selben Haushalt“), nur Leeres kommt zurück
  function eigenesZurueck(p, behalten) {
    const x = fremdHalt[p]; delete fremdHalt[p]; if (!x) return;
    for (const [el, v, ds] of x.felder) { if (behalten && (el.dataset.eigen || (el.type === 'checkbox' ? el.checked !== el.defaultChecked : el.tagName === 'SELECT' ? el.selectedIndex > 0 : el.value !== el.defaultValue))) continue; if (el.type === 'checkbox') el.checked = v === 'true'; else el.value = v; Object.assign(el.dataset, ds); }
    const voll = behalten && TABELLE[p] && [...$(TABELLE[p]).querySelectorAll('input')].some((el) => (el.type === 'checkbox' ? el.checked : el.value !== ''));
    if (TABELLE[p] && !voll) { $(TABELLE[p]).replaceChildren(...x.zeilen); if (x.tab != null) tabStand[p] = x.tab; }
    if (p === 'wg') { wgStufen = x.stufen; if (behalten && wgStufen && $('wg-stufe').value && $('wg-stufe').value !== String(wgStufeSoll())) wgStufen.hand = true; }
  }
  // neu: anderer fremder Brief als bisher → Felder leeren; derselbe Brief noch einmal (zweites Foto) → Eingaben bleiben
  function fremdSetzen(p, an, neu, behalten) {
    if (an) { if (!fremd[p] || neu) eigenesWeg(p); } else if (fremd[p]) eigenesZurueck(p, behalten);
    fremd[p] = !!an;
    for (const f of ['-name', '-anschrift', '-ort']) { const el = $(p + f), b = el && el.closest('div'); if (b) b.hidden = !!an; }
    let k = $(p + '-fremd'); if (!an) { if (k) k.remove(); return; }
    if (k) return;
    k = h('div', { class: 'card note', id: p + '-fremd', role: 'note' }, h('p', { 'data-t': 'bp.fremd', text: tA('bp.fremd', 'Dieser Brief gehört wohl zu einer anderen Person: Name oder Nummer sind anders als bisher. SoLo setzt deshalb den gespeicherten Namen, die Anschrift und die Angaben aus dem Check hier nicht ein. Für eine andere Person am besten in „Mein Ordner“ einen neuen Vorgang anlegen.') }),
      h('div', { class: 'btns' }, h('button', { type: 'button', class: 'btn', id: p + '-fremd-aus', 'data-t': 'bp.fremd.ok', text: tA('bp.fremd.ok', 'Der Brief gehört zum selben Haushalt'), onclick: () => {
        const l = letzteFuelle[p] || {}; if (l.wer) haushaltMerken(p, l.wer); delete fremdWer[p]; fremdSetzen(p, false, false, true); widWeg(p);
        checkWeg(p); eigenesFuellen(l.art, l.r, l.hh); UNGEPR_ZEIGE()[p](); if (fristNeu[p]) fristNeu[p]();
      } })));
    $(p + '-form').insertAdjacentElement('beforebegin', k);
  }
  // Für die App: erkannte Werte eines eingelesenen Briefs eintragen (erweiterungen/brief-lesen.js) und gelb markieren.
  // hh = Haushalt aus „Leistungen“: { erwachsene: [{ alter, brutto, netto }], kinder: [alter], miete, heiz, stufe, alleinerziehend }
  // Personen werden nur eingetragen, wenn dort noch nichts steht. Ergebnis: Zahl der übernommenen Werte aus dem Brief.
  const gemischt = {}; // Paar, eine Person beim Jobcenter, eine beim Sozialamt möglich (laut Check)
  // Eigene Angaben aus dem Check eintragen (nur leere Felder); r: gelesener Brief (Datum, Mietenstufe) oder null
  // „33 Jahre“ und „davon Betriebsrente“ stehen im Check nur einmal je Haushalt: zur Person mit der Rente, auch als zweites Einkommen. Haben beide eine
  // Rente, bleibt offen, wer gemeint ist (weitere.gr33Wer, zusWer) (fünfte Runde, Fund 4, Test [r9-rentenwer])
  function rentenZuordnen(hh) {
    const erw = (hh && hh.erwachsene) || [], g = erw.some((p) => p.grundrente33), z = erw.map((p) => +p.zusatzRente || 0).find((x) => x > 0) || 0; if (!g && !z) return hh;
    const wer = erw.filter((p) => p.art === 'rente' || (p.zweit && p.zweit.art === 'rente' && +p.zweit.betrag > 0)), eine = wer.length === 1 ? wer[0] : wer.length ? null : erw[0];
    return Object.assign({}, hh, { erwachsene: erw.map((p) => Object.assign({}, p, { grundrente33: p === eine && g, zusatzRente: p === eine && z ? z : '', bruttoOffen: !eine && g && z > 0 })), weitere: Object.assign({}, hh.weitere, eine ? {} : { gr33Wer: g, zusWer: z }) });
  }
  function eigenesFuellen(art, r, hh) {
    const hhRoh = hh; hh = rentenZuordnen(hh);
    const leer = (id) => !$(id) || $(id).value === '';
    const fuellen = (id, v) => { if (leer(id) && v != null && v !== '' && v !== 0) ausCheck(id, v); };
    hh = hh || { erwachsene: [], kinder: [] };
    // Check geändert: Einkommen der Person, das sich dort geändert hat, neu übernehmen; Tabelle neu bauen und Nachgetragenes wieder einsetzen (zeilenMischen)
    const tlH = { jc: 'bs', sa: 'ga', wg: 'wg', fk: 'kz' }[art], hhDa = !!tlH && !!(hh.erwachsene || []).length, altHh = hhDa ? tabHh[tlH] : null;
    if (altHh && EINK_FELDER[tlH]) [0, 1].forEach((i) => { if (altHh.pers[i] !== eink((hh.erwachsene || [])[i])) EINK_FELDER[tlH].forEach((f) => { const el = $(`${tlH}-${f}${i + 1}`); if (el) feldLeer(el); }); });
    let altZeilen = null;
    if (altHh && TABELLE[tlH] && altHh.zeilen && altHh.hh !== checkText(hh) && $(TABELLE[tlH]).children.length) { altZeilen = [...$(TABELLE[tlH]).children]; $(TABELLE[tlH]).replaceChildren(); }
    // Tabelle leer oder unberührt: wird aus dem Check gebaut und gilt danach als „aus dem Check“
    const tabT = TABELLE[{ jc: 'bs', wg: 'wg', fk: 'kz' }[art]], tabNeu = !!tabT && !$(tabT).children.length, tabLeer = !!tabT && [...$(tabT).querySelectorAll('input[type="number"]')].every((el) => el.value === '');
    const erw = hh.erwachsene || [], kin = hh.kinder || [];
    // Nur leere Zeilen (z. B. die erste, leere Person) dürfen durch den Haushalt ersetzt werden
    const nurLeer = (tbody) => [...$(tbody).querySelectorAll('input[type="number"]')].every((el) => el.value === '');
    // Erwerbseinkommen (Lohn, Werkstatt, selbstständig); ohne Art (ältere Aufrufe) wie bisher als Lohn
    const erwerb = (p) => !p.art || p.art === 'lohn' || p.art === 'wfbm' || p.art === 'selbst';
    const kAlter = (k) => (k && typeof k === 'object' ? k.alter : k); // Kinder: { alter, gruppe } (Alter nur, wenn wirklich bekannt)
    // Jede Einkommensart aus dem Check kommt in jeder Bescheid-Prüfung an oder ist bewusst nicht anrechenbar (Fable-Rechtsprüfung 13.12.2026,
    // Fehlerart „Einkommensart aus dem Check fehlt in der Bescheid-Prüfung“; Test [kette-einkommen]). Kein Einkommen: „ohne“; Asylbewerberleistungen
    // schließen die geprüften Leistungen aus (§ 7 Abs. 1 Satz 2 Nr. 3 SGB II, § 23 Abs. 2 SGB XII, § 7 Abs. 1 Nr. 4 WoGG; https://www.gesetze-im-internet.de,
    // abgerufen 13.12.2026). Zweites Einkommen (p.zweit, nur ausgezahlter Betrag): als anderes Einkommen; Lohn ohne Brutto als „bitte prüfen“.
    const kein = (a) => a === 'ohne' || a === 'asylblg';
    const num = (v) => (v === '' || v == null || !Number.isFinite(+v) ? 0 : +v);
    const r2 = (x) => Math.round(x * 100) / 100;
    const zw = (p) => (p.zweit && p.zweit.art && !kein(p.zweit.art) && num(p.zweit.betrag) > 0 ? p.zweit : null);
    const zwErw = (p) => !!zw(p) && erwerb({ art: zw(p).art });
    // Geschwisterbonus möglich (§ 2a Abs. 1 und 2 BEEG, https://www.gesetze-im-internet.de/beeg/__2a.html, abgerufen 15.12.2026): weiteres Kind
    // unter 6 (Abs. 1), aber auch ein Kind mit Behinderung bis 14 und angenommene Kinder (Abs. 2)
    // (Alter ab Aufnahme) – das weiß SoLo nicht. Darum zählt jedes Kind von 6 bis 13 und jedes Kind ohne bekanntes Alter als „Bonus möglich“
    // (vorsichtig: dann ist ein Elterngeld bis Mindestbetrag + 75 € auch ohne Arbeit vor der Geburt möglich; Fable-Fund B3 zu #374)
    const bis13 = (k) => k && k.gruppe !== 'u6' && k.gruppe !== '14plus' && !(kAlter(k) !== '' && kAlter(k) != null && Number.isFinite(+kAlter(k)) && +kAlter(k) >= 14);
    const bonusMoegl = kin.filter((k) => k && k.gruppe === 'u6').length > 1 || kin.some(bis13);
    const egSp = (p) => (p.eg && p.eg.betrag ? egSpanne(p.eg, bonusMoegl) : null);
    // Zweites Erwerbseinkommen: Summe direkt setzen, wenn das Feld leer ist oder nur den Wert aus dem Check hat (dritte Prüfrunde 13.12.2026,
    // Fund A: fuellen() füllt nur leere Felder, der zweite Lohn fehlte sonst still); sonst bleibt der Hinweis offen.
    const setzeSumme = (id, erst, summe) => { const el = $(id); if (el.value === String(summe)) return true; if (el.value === '' || el.value === String(erst)) { ausCheck(id, summe); return true; } return false; };
    const zwText = (p, wo) => `${wo}: Im Check steht ein zweites Einkommen (${ART_NAME[zw(p).art] || zw(p).art}, ${eurZ(zw(p).betrag)} ausgezahlt). Bitte den Bruttobetrag eintragen bzw. dazuzählen`;
    // Rente, Arbeitslosengeld usw. nur mit Bruttobetrag im Check: der ausgezahlte Betrag fehlt (sonst ginge das Einkommen still verloren)
    const nurBrutto = (p) => !erwerb(p) && !kein(p.art) && !(num(p.netto) > 0) && num(p.brutto) > 0;
    // Zwei Löhne, vom ersten fehlt der ausgezahlte Betrag: Im Feld steht nur der zweite (Nachprüfung N1, Test [r9-person-eink])
    const nettoOffen = (p) => zwErw(p) && erwerb(p) && num(p.brutto) > 0 && !(num(p.netto) > 0), ausDemCheck = (id) => $(id).value === '' || $(id).value === $(id).dataset.ausCheck;
    const dazuText = (i) => tA('pb.f.nettoDazu', 'Lohn netto von Person {n}: Vom ersten Lohn fehlt im Check der ausgezahlte Betrag, bitte dazuzählen', { n: String(i + 1) });
    const auszText = (p, i) => tA('pb.f.auszP', 'ausgezahlter Betrag von Person {n} (im Check steht nur der Betrag brutto: {wert})', { n: String(i + 1), wert: eurZ(p.brutto) });
    if (art === 'jc') { fuellen('bs-miete', hh.miete); fuellen('bs-heiz', hh.heiz); } // miete: ohne Heizung (nur, wenn im Check Heizkosten stehen)
    if (art === 'jc' && erw.length && nurLeer('bs-personen')) {
      $('bs-personen').replaceChildren(); checkOffen.bs = [];
      erw.forEach((p, i) => {
        const w = Object.assign({ alter: p.alter, alterOffen: !!p.alterOffen, geb: p.geb || '', hh: true, ausb: p.ausb || '' }, erwerb(p) ? { brutto: p.brutto, netto: p.netto } : {});
        const anderes = (erwerb(p) || kein(p.art) ? 0 : num(p.netto)) + (zw(p) && !zwErw(p) ? num(zw(p).betrag) : 0);
        if (anderes > 0) w.sonstiges = r2(anderes);
        if (zwErw(p)) w.netto = r2(num(erwerb(p) ? p.netto : 0) + num(zw(p).betrag));
        personZeile('erw', w);
        // „kein Einkommen“ im Check: ausdrücklich 0 (Pflichtangabe Einkommen, F4)
        if (kein(p.art) && !zw(p) && !egSp(p)) $('bs-personen').lastElementChild.querySelectorAll('input')[3].value = '0';
        egMarke($('bs-personen').lastElementChild, egSp(p));
        if (zwErw(p)) checkOffen.bs.push(offenEintrag($('bs-personen').lastElementChild.querySelectorAll('input')[1], zwText(p, `Lohn brutto von Person ${i + 1}`), i + 1));
        if (nettoOffen(p)) checkOffen.bs.push(offenEintrag($('bs-personen').lastElementChild.querySelectorAll('input')[2], dazuText(i), i + 1));
        if (nurBrutto(p)) checkOffen.bs.push(offenEintrag($('bs-personen').lastElementChild.querySelectorAll('input')[3], auszText(p, i), i + 1));
      });
      const jungeJ = (hh.weitere && hh.weitere.junge) || 0, untJ = kin.length + jungeJ === 1 && num((hh.weitere || {}).unterhaltKind) + num((hh.weitere || {}).waisen) > 0 ? r2(num(hh.weitere.unterhaltKind) + num(hh.weitere.waisen)) : 0;
      kin.forEach((k) => personZeile('kind', { alter: kAlter(k), gruppe: k && k.gruppe, hh: true, sonstiges: untJ || '' }));
      for (let j = 0; j < jungeJ; j++) personZeile('kind', { alter: '', hh: true, sonstiges: untJ || '' }); // junge Erwachsene (18 bis 24): Alter eintragen
      egHinweisFeld('bs', $('bs-personen').closest('.tablewrap'), erw.some((p) => { const sp = egSp(p); return sp && sp.vorFehlt; }));
    }
    if (art === 'sa') {
      if (erw.length === 2) ausCheck('ga-zahl', '2');
      fuellen('ga-miete', hh.miete); fuellen('ga-heiz', hh.heiz);
      // Einkommen aus dem Check (sonst neu einzugeben): Rente, Lohn, sonst „anderes Einkommen“ mit dem ausgezahlten Betrag
      checkOffen.ga = [];
      erw.slice(0, 2).forEach((p, i) => {
        const k = i + 1;
        // Im Check steht die Summe: gesetzliche Rente und Zusatzrente trennen. Das Brutto der gesetzlichen Rente allein kennt der Check nicht; der
        // Grundrenten-Freibetrag gilt nur für sie (§ 82a SGB XII) → bei 33 Jahren nachfragen (Prüfrunde 9, vierte Runde, Fund 1, Test [r9-zusatzrente])
        const rz = p.art !== 'rente' && !!zw(p) && zw(p).art === 'rente', netR = rz ? num(zw(p).betrag) : num(p.netto), zus = p.art === 'rente' || rz ? num(p.zusatzRente) : 0; // rz: Rente als zweites Einkommen
        if (erwerb(p)) { fuellen('ga-lohn' + k, p.netto); fuellen('ga-lohnb' + k, p.brutto); }
        if (zus > 0) {
          fuellen('ga-zus' + k, zus); if (netR > zus) fuellen('ga-rente' + k, r2(netR - zus));
          else if ($('ga-rente' + k).value === '') checkOffen.ga.push(offenEintrag($('ga-rente' + k), tA('pb.f.nettoges', 'ausgezahlte gesetzliche Rente von Person {n}, ohne Betriebs- oder Privatrente', { n: String(k) }), k));
        } else if (rz) fuellen('ga-rente' + k, netR);
        else if (p.art === 'rente') {
          fuellen('ga-rente' + k, p.netto); if (!p.bruttoOffen) fuellen('ga-brutto' + k, p.brutto);
        }
        // Grundrenten-Freibetrag: aus der Bruttorente (§ 82a SGB XII); ohne sie wäre auch ein richtiger Bescheid „weicht ab“ → nachfragen
        if ((p.art === 'rente' || rz) && (p.grundrente33 || p.bruttoOffen) && $('ga-brutto' + k).value === '') checkOffen.ga.push(offenEintrag($('ga-brutto' + k), tA('pb.f.bruttoges', 'gesetzliche Rente brutto von Person {n}, ohne Betriebs- oder Privatrente (steht im Rentenbescheid)', { n: String(k) }), k));
        const sonst = (p.art && p.art !== 'rente' && !erwerb(p) && !kein(p.art) ? num(p.netto) : 0) + (zw(p) && !zwErw(p) && !rz ? num(zw(p).betrag) : 0);
        if (sonst > 0) fuellen('ga-sonst' + k, r2(sonst));
        egMarke($('ga-sonst' + k), egSp(p));
        if (kein(p.art) && !zw(p) && !egSp(p) && $('ga-sonst' + k).value === '') ausCheck('ga-sonst' + k, '0'); // „kein Einkommen“: ausdrücklich 0 (F4)
        if ((p.art === 'rente' || rz) && p.grundrente33 && !$('ga-gr' + k).checked) ausCheck('ga-gr' + k, true); // 33 Jahre Grundrentenzeiten (Frage im Check)
        if (zwErw(p)) {
          const erst = erwerb(p) ? num(p.netto) : 0, summe = r2(erst + num(zw(p).betrag));
          if (!setzeSumme('ga-lohn' + k, erst || '', summe) && ausDemCheck('ga-lohn' + k)) checkOffen.ga.push(offenEintrag($('ga-lohn' + k), zwText(p, `Lohn netto von Person ${k}`), k));
          if ($('ga-lohnb' + k).value !== '' && ausDemCheck('ga-lohnb' + k)) // selbst ergänzt: nicht noch einmal fragen
            checkOffen.ga.push(offenEintrag($('ga-lohnb' + k), zwText(p, `Lohn brutto von Person ${k}`), k));
        }
        if (nettoOffen(p) && ausDemCheck('ga-lohn' + k)) checkOffen.ga.push(offenEintrag($('ga-lohn' + k), dazuText(i), k));
        if (nurBrutto(p) && p.art !== 'rente' && ausDemCheck('ga-sonst' + k)) checkOffen.ga.push(offenEintrag($('ga-sonst' + k), auszText(p, i), k)); // Rente: Brutto steht im eigenen Feld (fehltGSA)
      });
      egHinweisFeld('ga', $('ga-sonst1').parentElement, erw.slice(0, 2).some((p) => { const sp = egSp(p); return sp && sp.vorFehlt; }));
    }
    if (art === 'wg') {
      if (hh.check !== false) fuellen('wg-n', erw.length + kin.length + ((hh.weitere && hh.weitere.junge) || 0) || ''); fuellen('wg-kalt', hh.miete);
      wgStufen = hh.stufe ? { neu: String(hh.stufe), alt: String(hh.stufeAlt || '') } : null; if (wgStufen && $('wg-stufe').dataset.eigen) wgStufen.hand = true; wgStufeSetzen(); // selbst gewählte Stufe bleibt
      // Stufe steht im Brief: sie bleibt auch, wenn die Angaben aus dem Check neu eingetragen werden (Absicherung 26.12.2026, Test [vps-stufebrief]).
      // Heute liest erweiterungen/brief-lesen.js die Stufe nicht aus. Vor dem Auslesen noch nötig: nur 1 bis 7 annehmen; fuelle ohne Brief behält die Stufe ebenfalls
      if (r && r.felder && r.felder['wg-stufe'] != null && wgStufen) { if (!$('wg-stufe').dataset.eigen) $('wg-stufe').value = r.felder['wg-stufe']; wgStufen.hand = true; }
      if (hh.alleinerziehend && !(hh.weitere || {}).andere && !$('wg-ae').checked) ausCheck('wg-ae', true);
      if (nurLeer('wg-mitglieder')) $('wg-mitglieder').replaceChildren();
      // Elterngeld aus dem Check: ausgezahlter Betrag, Basiselterngeld/ElterngeldPlus und Kinder dieser Geburt (p.eg); sonst wie bisher Lohn mit Brutto
      // Art aus dem Check (Rente nicht als Lohn mit 30 % Abzug); Pauschalabzug wie im Bescheid prüfen (Hinweis unter der Tabelle)
      // Pauschalabzug § 16 WoGG (https://www.gesetze-im-internet.de/wogg/__16.html, abgerufen 13.12.2026) vorbelegt (Fable-Rechtsprüfung 13.12.2026):
      //  - Werkstatt für behinderte Menschen: 0 %, weil der Werkstattträger die Beiträge im Regelfall allein trägt (WoGVwV Nr. 16.12 Abs. 3).
      //  - Lohn bis zur Minijob-Grenze (§ 8 Abs. 1a SGB IV, Wert aus src/rules.js): 0 % ohne eigene Rentenbeiträge (von der Rentenversicherungspflicht
      //    befreit, § 6 Abs. 1b SGB VI), 10 % mit eigenen Rentenbeiträgen. Der Check kennt die Befreiung nicht: vorbelegt 0 % (höchstes Einkommen,
      //    nie ein falsches „zu wenig“), ein Bescheid mit 10 % gilt ebenfalls als passend (abzugOffen), Hinweis (Fable-Nachprüfung 13.12.2026).
      //  - Krankengeld: 10 % (nur Rentenversicherung; steuerfrei, in der Krankenversicherung beitragsfrei), WoGVwV Nr. 16.12 Abs. 6
      //    (Fable-Nachprüfung 13.12.2026; bis dahin zusätzlich 20 % als passend).
      //  - Brutto fehlt im Check (Rente, Krankengeld, Lohn nur mit ausgezahltem Betrag): Zeile ohne Betrag, Prüfung wartet auf den Bruttobetrag.
      // Bis 13.12.2026: Werkstatt 10 %, Lohn immer 30 %, Krankengeld und zweites Einkommen fehlten still.
      // Minijob-Grenze nach dem Datum des Bescheids (sonst heute), nicht nach dem Tag der Prüfung (Fehlerart „Wert nach heute statt nach Bescheidzeitraum“, Fable PR #366)
      const RR = Rules.RULES, datB = (r && isoGut(r.datum) && r.datum) || $('wg-datum').value, mj = wgMjGrenze(datB);
      let personNr = 0;
      const wgZeile0 = wgZeile, wgZeileP = (w) => wgZeile0(Object.assign({ person: personNr }, w));
      const wgEink = (a, brutto, netto, azubi) => {
        const wgZeile = wgZeileP;
        const b = num(brutto), n = num(netto), ohneB = !(b > 0) && n > 0;
        if (kein(a) || a === 'eg' || !(b > 0 || n > 0)) return;
        if (a === 'alg') wgZeile({ art: 'alg', brutto: b || n, abzug: 0 });
        else if (a === 'unt') wgZeile({ art: 'ohne', unterhalt: n || b });
        // Zusatzrente in der Rente (Check): Der Grundrenten-Freibetrag gilt nur für die gesetzliche Rente (§ 17a Abs. 1 Satz 2 WoGG; Fund 5) → zwei Zeilen
        // Brutto je Rente erfragen statt die Summe zu teilen: Auf Betriebsrenten fällt ein höherer Beitragsanteil an, der Anteil war zu ungenau (vierte Runde, Fund 2)
        else if (a === 'rente' && gr33 && zusatz > 0) { wgZeile({ art: 'rente33', abzug: 10, abzugOffen: true, bruttoFehlt: true, ausbezahlt: n > zusatz ? r2(n - zusatz) : 0 }); wgZeile({ art: 'rente', abzug: 10, abzugOffen: true, bruttoFehlt: true, ausbezahlt: zusatz }); }
        else if (a === 'rente') wgZeile({ art: gr33 ? 'rente33' : 'rente', brutto: b || '', abzug: 10, abzugOffen: true, bruttoFehlt: ohneB, ausbezahlt: n }); // 10 %, 20 % passt (Steuern offen)
        else if (a === 'kg') wgZeile({ art: 'kg', brutto: b || '', abzug: 10, bruttoFehlt: ohneB, ausbezahlt: n });
        else if (a === 'selbst') wgZeile({ art: 'selbst', brutto: b || '', abzug: 0, abzugOffen: true, abzugBis: 30, bruttoFehlt: ohneB, ausbezahlt: n });
        else if (a === 'wfbm') wgZeile({ art: 'lohn', brutto: b || '', abzug: 0, bruttoFehlt: ohneB, ausbezahlt: n });
        // Ausbildungsvergütung ist kein Minijob, auch unter der Minijob-Grenze (versicherungspflichtig: § 5 Abs. 1 Nr. 1 SGB V / § 7 Abs. 1 S. 1 Nr. 1 SGB V
        // nicht anwendbar, keine geringfügige Beschäftigung; § 14 Abs. 1 S. 3, § 16 WoGG; WoGVwV 14.108 Abs. 3, 16.12; Fable-Rechtsprüfung 14.12.2026):
        // 20 % (Kranken-/Pflege- und Rentenversicherung, meist keine Lohnsteuer), 30 % ebenfalls passend (abzugOffen), mit Werbungskosten-Pauschale
        // wie bei jedem Lohn. Bis zur Geringverdienergrenze (Rules geringverdiener, 325 €; § 20 Abs. 3 S. 1 Nr. 1 SGB IV) trägt der Betrieb die Beiträge
        // allein: 0 % (WoGVwV 16.12 Abs. 4, Analogie), 10 % ebenfalls passend (Fable-Nachprüfung 14.12.2026). Nur Azubi im Betrieb (Check: „Ja, ich
        // selbst“ + Berufsausbildung); Schule/Studium mit Nebenjob bleibt Minijob.
        else if (b > 0 && b <= mj && azubi && RR.geringverdiener && b <= RR.geringverdiener) wgZeile({ art: 'lohn', brutto: b, abzug: 0, abzugOffen: true, azubi: 'gv' });
        // Ausbildung auch über der Minijob-Grenze: Kennung bleibt (20 %, 30 % passt; Prüfrunde 4, F5)
        else if ((b > 0 || ohneB) && azubi) wgZeile({ art: 'lohn', brutto: b || '', abzug: 20, abzugOffen: true, azubi: '1', bruttoFehlt: ohneB, ausbezahlt: n });
        else if (b > 0 && b <= mj) wgZeile({ art: 'lohn', brutto: b, abzug: 0, abzugOffen: true, minijob: true, mjAuto: b }); // ohne Werbungskosten-Pauschale (§ 14 Abs. 1 Satz 3 WoGG)
        // Lohn über der Minijob-Grenze: ob Steuern zu zahlen sind, weiß SoLo nicht → 20 %, 30 % passt (§ 16 WoGG; Prüfrunde 4, F5; bis 14.12.2026 fest 30 %)
        else wgZeile({ art: 'lohn', brutto: b || '', abzug: 20, abzugOffen: true, bruttoFehlt: ohneB, ausbezahlt: n, mjAuto: b });
      };
      let gr33 = false, zusatz = 0;
      if (!$('wg-mitglieder').children.length) {
        erw.forEach((p, i) => {
          personNr = i + 1;
          const rente33 = (an) => { gr33 = an && !!p.grundrente33; zusatz = an ? num(p.zusatzRente) : 0; }, rz = p.art !== 'rente' && !!zw(p) && zw(p).art === 'rente'; rente33(!rz);
          if (p.eg && p.eg.betrag) wgZeile({ art: 'eg', brutto: p.eg.betrag, egPlus: p.eg.plus, egKinder: p.eg.kinder });
          if (p.art !== 'eg') wgEink(p.art || 'lohn', p.bruttoOffen && p.art === 'rente' && num(p.netto) > 0 ? '' : p.brutto, p.netto, p.azubi);
          rente33(rz);
          if (zw(p) && zw(p).art !== 'eg') wgEink(zw(p).art, '', zw(p).betrag);
          rente33(false);
        });
        // Check: niemand hat Einkommen → ausdrücklich „kein Einkommen“ (Pflichtangabe Einkommen, F4)
        if (erw.length && !$('wg-mitglieder').children.length && erw.every((p) => kein(p.art) || !p.art)) wgZeile({ art: 'ohne', abzug: 0 });
        const wt = hh.weitere || {};
        if (num(wt.unterhaltKind) > 0) wgZeile({ art: 'ohne', abzug: 0, unterhalt: num(wt.unterhaltKind) }); // Unterhalt der Kinder: Einkommen ohne Pauschalabzug
        // Waisenrente der Kinder: eigene Art, 0 % (bis zur Altersgrenze des § 10 Abs. 2 SGB V beitragsfrei, § 237 SGB V), 10 % passt; Betrag aus dem Check
        if (num(wt.waisen) > 0) wgZeile({ art: 'waisen', brutto: num(wt.waisen), abzug: 0, abzugOffen: true });
        // Pauschalabzug je Person, nicht je Einkommen (§ 16 WoGG; Fable PR #366): Hat eine Person mehrere Einkommen mit offenem Abzug (z. B. Lohn und
        // Altersrente), gilt für alle derselbe Abzug – möglich vom kleinsten bis zum größten der Vorbelegungen (Lohn neben Altersrente: auch nur 10 %)
        wgAbzugPool();
      }
    }
    if (art === 'fk') {
      if ((erw.length === 2 || (erw.length && hh.check !== false)) && leer('kz-zahl')) ausCheck('kz-zahl', String(erw.length)); // auch 1: Alleinerziehende wurden sonst mit zwei Eltern gerechnet (Prüfrunde 9, B12, Test [r9-kiz1])
      // Felder heißen „Lohn“: nur Erwerbseinkommen übernehmen (Rente, Arbeitslosengeld usw. nicht als Lohn)
      // Anderes Einkommen der Eltern (Rente, Arbeitslosengeld, Krankengeld, Elterngeld, Unterhalt) ins eigene Feld (voll angerechnet, § 6a Abs. 6 BKGG)
      checkOffen.kz = [];
      erw.slice(0, 2).forEach((p, i) => {
        const k = i + 1;
        if (erwerb(p)) { fuellen('kz-b' + k, p.brutto); fuellen('kz-n' + k, p.netto); }
        const sonst = (!erwerb(p) && !kein(p.art) ? num(p.netto) : 0) + (zw(p) && !zwErw(p) ? num(zw(p).betrag) : 0);
        if (sonst > 0) fuellen('kz-s' + k, r2(sonst));
        egMarke($('kz-s' + k), egSp(p));
        if (zwErw(p)) {
          const erst = erwerb(p) ? num(p.netto) : 0, summe = r2(erst + num(zw(p).betrag));
          if (!setzeSumme('kz-n' + k, erst || '', summe) && ausDemCheck('kz-n' + k)) checkOffen.kz.push(offenEintrag($('kz-n' + k), zwText(p, `Lohn netto Elternteil ${k}`), k));
          if (ausDemCheck('kz-b' + k)) checkOffen.kz.push(offenEintrag($('kz-b' + k), zwText(p, `Lohn brutto Elternteil ${k}`), k));
        }
        if (nettoOffen(p) && ausDemCheck('kz-n' + k)) checkOffen.kz.push(offenEintrag($('kz-n' + k), dazuText(i), k));
        if (nurBrutto(p) && ausDemCheck('kz-s' + k)) checkOffen.kz.push(offenEintrag($('kz-s' + k), auszText(p, i), k));
      });
      egHinweisFeld('kz', $('kz-s1').parentElement, erw.slice(0, 2).some((p) => { const sp = egSp(p); return sp && sp.vorFehlt; }));
      erw.slice(0, 2).forEach((p, i) => { if (kein(p.art) && !zw(p) && !egSp(p) && $('kz-s' + (i + 1)).value === '') ausCheck('kz-s' + (i + 1), '0'); }); // „kein Einkommen“ (F4)
      const junge = (hh.weitere && hh.weitere.junge) || 0;
      if ((kin.length || junge) && nurLeer('kz-kinder')) $('kz-kinder').replaceChildren();
      // Unterhalt der Kinder aus dem Check: bei genau einem Kind in dessen Zeile (Fable PR #366), sonst „nicht geprüft“ (wem er gehört, ist offen)
      const untEins = kin.length + junge === 1 && num((hh.weitere || {}).unterhaltKind) + num((hh.weitere || {}).waisen) > 0 ? r2(num(hh.weitere.unterhaltKind) + num(hh.weitere.waisen)) : 0;
      if (!$('kz-kinder').children.length) { kin.forEach((k) => kzKind({ alter: kAlter(k), gruppe: k && k.gruppe, unterhalt: untEins || '' })); for (let j = 0; j < junge; j++) kzKind({ unterhalt: untEins || '' }); }
      fuellen('kz-wohn', hh.warm); // Wohnkosten mit Heizung = Warmmiete aus dem Check
    }
    const tl = { jc: 'bs', sa: 'ga', wg: 'wg', fk: 'kz' }[art];
    if (tl === 'bs' && !$('bs-personen').children.length) personZeile('erw');
    if (tl === 'wg' && !$('wg-mitglieder').children.length) wgZeile();
    if (tl && TABELLE[tl] && (erw.length || kin.length)) tabStand[tl] = tabNeu || tabLeer ? tabSig(tl) : undefined;
    if (hhDa) {
      const gebaut = !!TABELLE[tl] && (tabNeu || tabLeer), zeilen = !TABELLE[tl] ? null : altZeilen ? zeilenMischen(tl, altHh, altZeilen) : gebaut ? [...$(TABELLE[tl]).children].map((tr) => ({ tr, ...zeilenBild(tl, tr) })) : altHh ? altHh.zeilen : null;
      tabHh[tl] = { hh: checkText(hh), alles: JSON.stringify(hhRoh), pers: [0, 1].map((i) => eink(erw[i])), zeilen };
    }
    if (tl) gemischt[tl] = !!hh.gemischt;
    // Warmwasser aus Boiler oder Durchlauferhitzer: dieselbe Frage wie im Check (Abschlussrunde 9, Fund 3, Test [r9-angaben])
    const wt2 = hh.weitere || {}; if (wt2.warmwasser && (tl === 'bs' || tl === 'ga')) ausCheck(tl + '-ww', true);
    // andere: beim Sozialamt auch Kinder in der Wohnung (dort sonst nirgends übernommen); wfbm: Werkstattlohn je Person (§ 82 Abs. 3 Satz 2 SGB XII)
    if (tl) checkAngaben[tl] = { kap: num(wt2.kap), eigentum: !!wt2.eigentum, andere: !!wt2.andere || (tl === 'ga' && kin.length + num(wt2.junge) > 0), wfbm: erw.map((p) => (p.art === 'wfbm' ? !zwErw(p) || zw(p).art === 'wfbm' : !erwerb(p) && !!zw(p) && zw(p).art === 'wfbm')), uvg: num(wt2.uvg), wechsel: !!wt2.wechsel, unterhalt: num(wt2.unterhaltKind), kinder: kin.length,
      start: tl === 'wg' ? [...$('wg-mitglieder').children].reduce((s, tr) => s + num(tr.querySelectorAll('input')[1].value), 0) : 0 };
    ungeprSetzen(art, hh);
  }
  window.PruefpaketLesen = {
    // Zurück in der Bescheid-Prüfung, im Check wurde inzwischen etwas geändert: eigene Angaben auffrischen, kein altes Ergebnis (Test [r9-check])
    auffrischen(art, hh) {
      const tl = { jc: 'bs', sa: 'ga', wg: 'wg', fk: 'kz' }[art], a = tl && tabHh[tl]; if (!a || !hh || !(hh.erwachsene || []).length || a.alles === JSON.stringify(hh)) return false;
      if (letzteFuelle[tl]) letzteFuelle[tl].hh = hh;
      if (fremd[tl]) return false;
      const st = tl === 'wg' && $('wg-stufe').dataset.ausBrief ? $('wg-stufe').value : null;
      checkWeg(tl); eigenesFuellen(art, st ? { felder: { 'wg-stufe': st } } : null, hh); UNGEPR_ZEIGE()[tl](); if (fristNeu[tl]) fristNeu[tl]();
      return true;
    },
    // quelle (optional): { foto: true bei Texterkennung aus einem Foto, unsicher: [Wörter, die die Erkennung als unsicher meldet] }
    fuelle(art, r, hh, quelle) {
      // Neuer Brief: Markierungen „Schwer zu lesen“, „Bitte prüfen“ und Herkunftszeilen des vorigen Briefs in diesem Teil weg
      const tl = { jc: 'bs', sa: 'ga', wg: 'wg', fk: 'kz', vm: 'nk' }[art];
      if (tl && $(ERK[tl][0])) { erkFertig(tl, false); markenWeg($(ERK[tl][0])); }
      const nrAlt = BRIEF_NR[tl] && $(BRIEF_NR[tl]) ? $(BRIEF_NR[tl]).value : '';
      // Eigene Angaben (Miete, Heizung, Wohnkosten) nie aus dem Bescheid füllen (Prozesstest 13.12.2026): Was erweiterungen/brief-lesen.js
      // unter den Kennungen der eigenen Felder liefert, ist der Betrag des Bescheids und kommt in das Bescheid-Feld daneben.
      if (r && r.felder) {
        const um = (id) => AUS_BESCHEID[id] || id;
        // Herkunft und abgeleitete Werte wandern mit (sonst stünde die Zeile unter dem leeren eigenen Feld, das Bescheid-Feld ohne Herkunft/Markierung)
        r = Object.assign({}, r, { felder: Object.fromEntries(Object.entries(r.felder).map(([id, v]) => [um(id), v])), unsicher: (r.unsicher || []).map(um),
          abgeleitet: (r.abgeleitet || []).map(um), herkunft: r.herkunft ? Object.fromEntries(Object.entries(r.herkunft).map(([id, v]) => [um(id), v])) : r.herkunft });
      }
      // Andere Prüfungen nicht anfassen: deren noch nicht bestätigte Briefwerte bleiben unbestätigt (früher erkFertig(q, true) für alle anderen:
      // Werte galten ohne „Werte stimmen“ als bestätigt, Ergebnis frei, Datum „ok“; Prüfer #371, Fehlerart „ungeprüfter Wert gilt als bestätigt“)
      let n = 0;
      const setze = (id, v) => { const el = $(id); if (!el || v == null || v === '') return; el.value = v; el.classList.add('pp-erkannt'); el.dataset.ausBrief = '1'; n++; };
      // Neuer Brief: alles vom vorigen Brief weg, auch von Hand ergänzte Bescheid-Beträge, Datum, Ankunftstag, altes Schreiben und Fristtext
      // (Prüfrunde 9, B1, B2, B4: Frist von Brief 2 mit dem Ankunftstag von Brief 1). Eigene Angaben bleiben (Prozesstest 13.12.2026).
      // Wohngeld: anderer Bescheid (anderes Datum) → Mietenstufe wieder nach dem Datum; zweites Foto desselben Bescheids → selbst gewählte Stufe bleibt
      if (r && tl === 'wg' && r.datum && $('wg-datum').value && $('wg-datum').value !== r.datum && wgStufen && [wgStufen.alt, wgStufen.neu].includes($('wg-stufe').value)) delete $('wg-stufe').dataset.eigen; // eine ganz andere Stufe (anderer Ort) bleibt
      if (r && tl && tl !== 'nk') briefWeg(tl);
      else if (r && tl === 'nk') for (const el of $(ERK.nk[0]).querySelectorAll('input[data-aus-brief]')) { el.value = ''; delete el.dataset.ausBrief; el.classList.remove('pp-erkannt', 'pp-unsicher'); }
      const leer = (id) => !$(id) || $(id).value === '';
      if (tl && tl !== 'nk') {
        if (r) {
          const f = fremdPruefen(tl, quelle && quelle.text, nrAlt, r.felder && r.felder[BRIEF_NR[tl]], hh && hh.namen);
          letzteFuelle[tl] = { art, r, hh, wer: f.wer }; fremdSetzen(tl, f.x, f.neu);
        }
        checkWeg(tl);
      }
      eigenesFuellen(art, r, tl && fremd[tl] ? null : hh);
      for (const [id, v] of Object.entries((r && r.felder) || {})) setze(id, v);
      if (art === 'vm' && r && r.posten && r.posten.length) {
        $('nk-posten').replaceChildren();
        r.posten.forEach((p) => nkZeile(p));
        for (const el of $('nk-posten').querySelectorAll('input[type="text"], input[type="number"]')) if (el.value !== '') el.classList.add('pp-erkannt');
        n += r.posten.length;
      }
      const datumId = { jc: 'bs-datum', sa: 'ga-datum', wg: 'wg-datum', fk: 'kz-datum' }[art];
      if (datumId && $(datumId)) delete $(datumId).dataset.ok; // neues Datum aus dem Brief: wieder bestätigen
      if (datumId && r && r.datum) {
        setze(datumId, r.datum); if (art === 'wg') wgStufeSetzen(); // Mietenstufe passend zum Datum des neuen Briefs
        // Datum jetzt gelesen: Hinweis „Bitte eintragen: Das Datum … nicht sicher erkannt“ vom vorigen Brief weg (setze löst kein input aus)
        $(datumId).classList.remove('pp-fehlt'); if ($(datumId + '-fehlt')) $(datumId + '-fehlt').hidden = true;
      } else if (datumId && r && leer(datumId)) datumFehlt(datumId);
      const up = { jc: 'bs', sa: 'ga', wg: 'wg', fk: 'kz' }[art]; if (up) { briefStand[up] = r ? { direkt: r.direkt > 0 ? r.direkt : null, weitere: Array.isArray(r.weitere) && r.weitere.length ? r.weitere : null, aufrHoch: r.aufrHoch > 0 ? r.aufrHoch : null, aufr: r.aufrechnung > 0 ? r.aufrechnung : null, anspruch: r.aufrechnung > 0 && Number.isFinite(r.anspruch) ? r.anspruch : null, zeit: r.zeitraum || null, leistung: r.leistung || null } : {}; mehrStand[up] = (r && r.felder && +r.felder[up + '-b-mehr']) || null; if (up === 'kz') mehrStand.kz = (r && r.zeitBetraege) || null; unterartStand[up] = r ? r.unterart || null : null; ohneRbbStand[up] = !!(r && r.ohneBelehrung); erstattungStand[up] = r && r.erstattung > 0 ? r.erstattung : null; rfAnsicht(up); }
      const teil = { jc: 'bs', sa: 'ga', wg: 'wg', fk: 'kz', vm: 'nk' }[art];
      // Herkunft je Feld (Datum unter der Feld-ID des Datums); nicht sicher gelesene leere Felder nur beim Foto
      const hkZeilen = Object.assign({}, (r && r.herkunft) || {}); if (datumId && hkZeilen.datum) hkZeilen[datumId] = hkZeilen.datum;
      const hkOffen = quelle && quelle.foto && r ? (r.unsicher || []).filter((id) => !(r.felder && r.felder[id] != null)) : [];
      // Abgeleitete Werte (r.abgeleitet: von SoLo aus zwei gelesenen Beträgen gerechnet, Herkunft = die Rechnung) immer „Bitte prüfen“,
      // auch bei PDF und eingefügtem Text (Fehlerart „abgeleiteter Wert ohne Markierung“, Opus-Prüfung 13.12.2026)
      let unsich = quelle && quelle.foto && r ? unsichereFelder(art, r, quelle) : null;
      const abg = r && r.abgeleitet ? r.abgeleitet.filter((id) => r.felder && r.felder[id] != null) : [];
      if (abg.length) { unsich = new Set(unsich || []); abg.forEach((id) => unsich.add(id)); }
      if (teil) erkMarke(teil, unsich, { zeilen: hkZeilen, offen: hkOffen });
      const fp = { jc: 'bs', sa: 'ga', wg: 'wg', fk: 'kz' }[art]; if (fp && fristNeu[fp]) fristNeu[fp]();
      ({ jc: zeigeBescheid, sa: zeigeGSA, wg: zeigeWG, fk: zeigeKiZ, vm: zeigeNK }[art] || (() => {}))();
      return n;
    },
    // Aus „Meine Anträge“ (src/antraege.js, Knopf „Bescheid prüfen“): Datum des Bescheids, das der Nutzer dort eingetragen hat, ein anderes Datum dort gehört zu einem früheren Brief
    // fremd(p): Brief einer anderen Person offen – das Schreiben gehört nicht in diesen Vorgang (schreibenMerken der App)
    fremd: (p) => !!fremd[p],
    // nachWid: vorher wurde schon Widerspruch eingelegt → fragen, ob es der Widerspruchsbescheid ist (außer der eingelesene Brief sagt es schon)
    datum(art, datum, nachWid) {
      const id = DATUM_FELD[art]; if (!id || !$(id) || (!isoGut(datum) && !nachWid)) return false;
      const teil = { jc: 'bs', sa: 'ga', wg: 'wg', fk: 'kz', pk: 'pf' }[art];
      // „Ja“ lässt sich berichtigen: erneut „Bescheid prüfen“ fragt wieder
      const fragen = () => { if (!nachWid || wsbFrage[teil] === 'nein' || wsbFrage[teil] === true || (unterartStand[teil] === 'wsb' && wsbFrage[teil] !== 'ja')) return; if (wsbFrage[teil] === 'ja') unterartStand[teil] = null; wsbFrage[teil] = true; if (teil === 'pf') pfVorbei(); else if (fristNeu[teil]) fristNeu[teil](); };
      if (!isoGut(datum) || $(id).value === datum) { fragen(); return false; } // ohne Datum: die Frage kommt, sobald hier eines steht
      // Anderes Datum = anderer Bescheid: Reste des vorigen Briefs weg (Prüfrunde 9, B3). Pflege: eigenes Feld nur, wenn es leer ist
      const tl = { jc: 'bs', sa: 'ga', wg: 'wg', fk: 'kz' }[art];
      // Brief einer anderen Person offen: auch ohne Datum im Feld alles weg (Abschlussrunde 9, Fund 4)
      if ($(id).value || fremd[tl]) { if (!tl) return false; briefWeg(tl); if (fremd[tl]) { delete fremdWer[tl]; fremdSetzen(tl, false); } rfAnsicht(tl); }
      $(id).value = datum; $(id).dispatchEvent(new Event('input', { bubbles: true }));
      const fp = { jc: 'bs', sa: 'ga', wg: 'wg', fk: 'kz', pk: 'pf' }[art]; if (fp && fristNeu[fp]) fristNeu[fp]();
      fragen(); return true;
    }
  };

  $('bs-erw').addEventListener('click', () => { personZeile('erw'); zeigeBescheid(); });
  $('bs-kind').addEventListener('click', () => { personZeile('kind'); zeigeBescheid(); });
  $('bs-form').addEventListener('input', zeigeBescheid);
  // Datum des Bescheids steht außerhalb des Formulars, bestimmt aber Jahreswerte (Minijob-Grenze, Kindergeld; Fable PR #366): neu rechnen
  for (const [id, f] of [['bs-datum', () => zeigeBescheid()], ['kz-datum', () => zeigeKiZ()], ['ga-datum', () => zeigeGSA()], ['wg-datum', () => zeigeWG()]]) { $(id).addEventListener('input', f); $(id).addEventListener('change', f); }
  $('bs-form').addEventListener('change', nurAuswahl(zeigeBescheid));
  $('bs-beispiel').addEventListener('click', () => {
    $('bs-personen').replaceChildren();
    personZeile('erw', { alter: 34, brutto: 1000, netto: 800 }); personZeile('kind', { alter: 4 }); personZeile('kind', { alter: 9 });
    $('bs-miete').value = 700; $('bs-heiz').value = 100; $('bs-ww').checked = false;
    const b = { 'bs-b-regel': 1310, 'bs-b-ae': 67.56, 'bs-b-schw': '', 'bs-b-ww': '', 'bs-b-kdu': 800, 'bs-b-eink': 500, 'bs-b-kg': 518, 'bs-b-zahl': 1162.56 };
    for (const [k, v] of Object.entries(b)) $(k).value = v;
    zeigeBescheid();
  });
  $('bs-wid-mach').addEventListener('click', macheBescheidWiderspruch);
  $('bs-wid-copy').addEventListener('click', () => kopiere($('bs-wid-text'), $('bs-copy-msg')));
  personZeile('erw'); erstBeimZeigen('p-bescheid', zeigeBescheid);

  // ---------------- Frist ganz oben (alle Bescheid-Prüfungen) ----------------
  // Datum des Bescheids unter der Überschrift, sofort „Widerspruch bis …“ (.frist). Rechnung: erweiterungen/fristen.js (§ 37 Abs. 2 SGB X,
  // § 84 Abs. 1, § 64 SGG; gesetze-im-internet.de, abgerufen 20.11.2026). Jobcenter: zuerst die Art des Briefs.
  const FRIST_OBEN = [['bs', 'p-bescheid', 'jc', 'bs-datum'], ['ga', 'p-gsa', 'sa', 'ga-datum'], ['wg', 'p-wg', 'wg', 'wg-datum'], ['kz', 'p-kiz', 'fk', 'kz-datum']];
  const ARTWAHL = [['bescheid', 'Bescheid (Entscheidung über Geld)'], ['termin', 'Einladung zu einem Termin'], ['anh', 'Anhörung (das Amt fragt, bevor es entscheidet)'], ['mit', 'Aufforderung, Unterlagen nachzureichen']];
  const ART_KOPF = { bescheid: ['bp.jc.h', 'Bescheid Grundsicherungsgeld prüfen'], termin: ['bp.art.termin.h', 'Einladung zu einem Termin'], anh: ['bp.art.anh.h', 'Anhörung vor einer Entscheidung'], mit: ['bp.art.mit.h', 'Unterlagen nachreichen'] };
  const ART_ERKL = { termin: ['fri.art.termin.t', 'Kannst du nicht kommen, sag vorher ab und nenne den Grund.'], anh: ['fri.art.anh.t', 'Du darfst dich bis zu diesem Tag äußern.'], mit: ['fri.art.mit.t', 'Reiche die Unterlagen bis zu diesem Tag ein.'] };
  function fristOben(p, sec, stelle, datumId) {
    const karte = $(sec) && $(sec).querySelector('.card'), feld = $(datumId);
    if (!karte || !feld || $(p + '-fristbox')) return;
    const box = h('div', { class: 'pp-frist-box', id: p + '-fristbox' });
    const satz = karte.querySelector('h2 + p');
    if (satz) satz.insertAdjacentElement('afterend', box); else karte.append(box);
    // Jobcenter: Art des Briefs
    let art = 'bescheid';
    const anders = h('div', { class: 'pp-art-anders', hidden: true });
    const bescheidTeil = h('div', { class: 'pp-art-bescheid' });
    if (p === 'bs') {
      const fs = h('fieldset', { class: 'pp-artwahl' }, h('legend', { 'data-t': 'bp.art.frage', text: tA('bp.art.frage', 'Was für ein Brief ist es?') }));
      for (const [v, de] of ARTWAHL) fs.append(h('label', { class: 'check' }, h('input', { type: 'radio', name: 'bs-briefart', value: v, checked: v === 'bescheid' }), h('span', { 'data-t': 'bp.art.' + v, text: tA('bp.art.' + v, de) })));
      fs.addEventListener('change', (ev) => { if (ev.target.name === 'bs-briefart') { art = ev.target.value; zeigeArt(); } });
      box.append(fs);
    }
    // Datum des Bescheids (das vorhandene Feld samt Beschriftung)
    const lab = document.querySelector(`label[for="${datumId}"]`), wrap = feld.parentElement;
    if (lab) { lab.setAttribute('data-t', 'bp.datum'); lab.textContent = tA('bp.datum', 'Datum des Bescheids (steht oben rechts im Brief)'); }
    const aus = h('div', { class: 'pp-frist-aus', 'aria-live': 'polite' });
    bescheidTeil.append(wrap, aus);
    box.append(bescheidTeil, anders);
    let zug = null;
    const zeigeFrist = () => {
      pruefMerken(); // z. B. Datum bestätigt, Frage zum Widerspruchsbescheid beantwortet
      aus.replaceChildren();
      const d = feld.value;
      if (zug) zug.hidden = true;
      widKnopf(p, false);
      if (!/^\d{4}-\d\d-\d\d$/.test(d)) { aus.append(h('p', { class: 'small muted', 'data-t': 'bp.datum.t', text: tA('bp.datum.t', 'Trag das Datum ein. Dann zeigt SoLo sofort, bis wann du Widerspruch einlegen kannst.') })); return; }
      // Aus dem Brief gelesenes Datum: erst bestätigen, dann die Frist (Prüfung Brief 02.12.2026, G2: ein verlesener Tag ergäbe eine falsche Frist)
      if (feld.classList.contains('pp-erkannt') && !feld.dataset.ok) { aus.append(datumFrage(d, () => { feld.dataset.ok = '1'; erkFeldWeg(feld, p); if (erkOffen[p] && !erkFelder(p).length) erkFertig(p); zeigeFrist(); const z = aus.querySelector('.frist-wann'); if (z) { z.setAttribute('tabindex', '-1'); z.focus(); } })); return; }
      if (d > heute()) { aus.append(h('p', { class: 'warn', role: 'note', text: tA('bp.datum.zukunft', 'Dieses Datum liegt in der Zukunft. Bitte vergleiche es mit dem Brief und trag das richtige Datum ein.') })); return; }
      zug.hidden = !(isoGut(d) && Fristen.widerspruch({ datum: d }).fristende < heute());
      if (wsbFrage[p] === true) { widKnopf(p, false); zug.hidden = true; aus.append(wsbFrageBox(p, zeigeFrist)); return; }
      const f = widFrist(p, d) || Fristen.widerspruch({ datum: d });
      // Widerspruchsbescheid, Frist vorbei: nie „Widerspruch“ oder Überprüfung des Widerspruchsbescheids anbieten (Zusatzrunde 9, Test [r9-wsb])
      if (f.fristende < heute() && unterartStand[p] === 'wsb') {
        aus.append(h('div', { class: 'frist frist-vorbei', role: 'note' }, h('p', { class: 'frist-wann', text: tA('bp.mf.vorbei', 'Nach dieser Rechnung ist die Frist am {datum} abgelaufen. Kam der Brief später an oder fehlt die Rechtsbehelfsbelehrung, kann es noch gehen. Frag schnell eine Beratungsstelle.', { datum: de(f.fristende) }) }),
          h('p', { class: 'pp-wsb', text: tA('bp.wsb.t', WSB_TEXT) }), h('p', { class: 'pp-wsb-hilfe', text: tA('bp.wsb.hilfe', WSB_HILFE) })));
        return;
      }
      if (f.fristende < heute()) { widKnopf(p, true); aus.append(vorbeiBox(p, f.fristende)); return; } // kein „Frist merken“
      const wsb = unterartStand[p] === 'wsb'; // Widerspruchsbescheid: Klage statt Widerspruch (§ 87 SGG, § 74 VwGO)
      aus.append(h('div', { class: 'frist', role: 'note' },
        h('p', { class: 'frist-wann', text: wsb ? tA('bp.klage.bis', 'Klage bis {datum}', { datum: de(f.fristende) }) : tA('bp.wid.bis', 'Widerspruch bis {datum}', { datum: de(f.fristende) }) }),
        wsb ? h('p', { class: 'pp-wsb', text: tA('bp.wsb.t', WSB_TEXT) }) : null,
        wsb ? h('p', { text: tA('bp.mf.t', MF_TEXT) }) : h('p', { text: tA('bp.wid.bis.t', 'Bis zu diesem Tag muss der Widerspruch bei der Stelle sein, die den Bescheid geschickt hat. Gerechnet: Datum des Bescheids plus 4 Tage für die Post, dann ein Monat. Kam der Brief nachweislich später an, endet die Frist später.') }),
        wsb ? h('p', { class: 'small', text: tA('bp.mf.frueher', MF_FRUEHER) }) : null,
        wsb ? h('p', { class: 'pp-wsb-hilfe', text: tA('bp.wsb.hilfe', WSB_HILFE) }) : null,
        p === 'wg' && !wsb ? h('p', { class: 'small', text: tA('fri.wid.wg', WG_KLAGE) }) : null,
        ohneRbbStand[p] ? rbFehlt() : null));
      if (window.FristenOrdner) aus.append(window.FristenOrdner.knopf(() => widEintrag(stelle, feld.value), fristOpt(p)));
      const ua = !$(sec).classList.contains('pp-rf') && uaHinweis(p, unterartStand[p]); if (ua) aus.append(ua); // Rückforderung: Hinweis steht oben (rfAnsicht)
      const pr = pruefHinweis(p, unterartStand[p]); if (pr) aus.append(pr);
    };
    // Einladung, Anhörung, Aufforderung zur Mitwirkung: erster Schritt und der Tag aus dem Brief (kein Nachrechnen des Bescheids)
    const zeigeArt = () => {
      pruefMerken();
      const nb = art !== 'bescheid';
      rfAnsicht(p); // Rückforderung nur bei „Bescheid“ (Überschrift und Lage des Kastens zuerst zurücksetzen bzw. setzen)
      bescheidTeil.hidden = nb; anders.hidden = !nb;
      $(sec).classList.toggle('pp-anders', nb);
      const ein = document.getElementById('einlesen'); if (ein && karte.contains(ein)) ein.hidden = nb;
      // Überschrift je Briefart; „Scanne den Bescheid …“, „Was prüft SoLo genau?“ und „Wörter im Bescheid“ nur beim Bescheid
      const kopf = karte.querySelector('h2');
      if (kopf && !$(sec).classList.contains('pp-rf')) { const [hk, hd] = ART_KOPF[art]; kopf.setAttribute('data-t', hk); kopf.textContent = tA(hk, hd); }
      const scanSatz = karte.querySelector('h2 + p') || karte.querySelector('h2 + .pp-frist-box + p'); if (scanSatz) scanSatz.hidden = nb; // Rückforderung: Kasten steht zwischen Überschrift und Satz
      karte.querySelectorAll(':scope > details').forEach((d) => { d.hidden = nb; });
      anders.replaceChildren();
      if (!nb) return;
      const [k, deText] = ART_ERKL[art];
      const tagFeld = h('input', { type: 'date', id: 'bs-art-tag' });
      const fr = h('div', { 'aria-live': 'polite' });
      const zeigeTag = () => {
        fr.replaceChildren();
        if (!/^\d{4}-\d\d-\d\d$/.test(tagFeld.value)) return;
        fr.append(h('div', { class: 'frist', role: 'note' }, h('p', { class: 'frist-wann', text: tA(art === 'termin' ? 'bp.art.termin.am' : 'bp.art.bis', art === 'termin' ? 'Termin am {datum}' : 'Antworten bis {datum}', { datum: de(tagFeld.value) }) })));
        if (window.FristenOrdner) fr.append(window.FristenOrdner.knopf(() => ({ art: art === 'termin' ? 'termin' : art, stelle: 'jc', bis: tagFeld.value, quelle: 'brief' })));
      };
      tagFeld.addEventListener('input', zeigeTag); tagFeld.addEventListener('change', zeigeTag);
      anders.append(...[h('p', { text: tA(k, deText) }),
        art === 'anh' ? h('p', { class: 'small', text: tA('bp.art.anh.t', 'Eine Anhörung ist noch keine Entscheidung. Erkläre kurz, wie es war, und lege Belege bei. Ein Widerspruch ist erst gegen den Bescheid danach möglich.') }) : null,
        h('label', { for: 'bs-art-tag', text: tA(art === 'termin' ? 'bp.art.termin.tag' : 'bp.art.tag', art === 'termin' ? 'Wann ist der Termin? (steht im Brief)' : 'Bis wann? (Datum aus dem Brief)') }), tagFeld, fr].filter(Boolean)); // ohne filter stünde „null“ im Text
    };
    zug = zugangFeld(p, wrap, zeigeFrist);
    const eigen = () => { feld.dataset.ok = '1'; widWeg(p); zeigeFrist(); }; // selbst eingetragen oder geändert = geprüft
    feld.addEventListener('input', eigen); feld.addEventListener('change', eigen);
    zeigeFrist();
    // Nach dem Einlesen (PruefpaketLesen.fuelle setzt das Datum ohne Ereignis) die Frist neu zeigen
    fristNeu[p] = zeigeFrist;
  }
  const fristNeu = {};
  // Was für ein Bescheid (BriefLesen.unterart beim Einlesen): Aufhebung/Erstattung, Minderung, Ablehnung → Hinweis unter der Frist (Prüfung Brief 02.12.2026, G3)
  const unterartStand = {};
  // Widerspruchsbescheid und Monatsfrist (unabhängige Prüfung 02.12.2026). Klage: § 87 SGG, § 74 VwGO. Förmliche Zustellung: Es zählt der Tag der
  // Zustellung (§ 85 Abs. 3 SGG, § 3 VwZG), nicht der 4. Tag nach § 37 Abs. 2 SGB X; Landes-VwVfG siehe src/fristen.js (bekanntgabe, post: 3).
  // gesetze-im-internet.de, abgerufen 02.12.2026.
  const WSB_TEXT = 'Das ist ein Widerspruchsbescheid: Das Amt hat über einen Widerspruch entschieden. Ein neuer Widerspruch ist dagegen nicht möglich. Möglich ist nur die Klage beim Gericht. Welches Gericht zuständig ist, steht in der Rechtsbehelfsbelehrung am Ende des Briefs. Am besten schnell zu einer Beratungsstelle gehen.';
  // Klage zu Protokoll der Geschäftsstelle: § 90 SGG, § 81 Abs. 1 VwGO (gesetze-im-internet.de, abgerufen 02.12.2026)
  const WSB_HILFE = 'Hilfe bei der Klage gibt es bei einer Beratungsstelle oder bei der Rechtsantragstelle des Gerichts. Dort wird die Klage kostenlos aufgeschrieben. Einen Widerspruch erstellt SoLo für diesen Brief nicht.';
  const ESB_TEXT = 'Das ist eine Einspruchsentscheidung: Die Familienkasse hat über einen Einspruch entschieden. Ein neuer Einspruch ist dagegen nicht möglich. Möglich ist nur die Klage beim Finanzgericht, innerhalb eines Monats (§ 47 FGO). Welches Finanzgericht zuständig ist, steht in der Rechtsbehelfsbelehrung am Ende des Briefs. Am besten schnell zu einer Beratungsstelle gehen.';
  const ESB_HILFE = 'Die Klage geht schriftlich an das Finanzgericht. Sie kann dort auch in der Geschäftsstelle aufgeschrieben werden (§ 64 FGO). Einen Einspruch erstellt SoLo für diesen Brief nicht.';
  // Bescheid ohne Rechtsbehelfsbelehrung (BriefLesen.ohneBelehrung, nur wenn der Brief erkennbar vollständig ist): Die Frist rechnet SoLo weiter
  // mit dem frühesten sicheren Ende (1 Monat, „Frist merken“), dazu der Hinweis auf die Jahresfrist. § 66 Abs. 2 SGG, § 58 Abs. 2 VwGO,
  // § 356 Abs. 2 AO (gesetze-im-internet.de/sgg/__66.html, vwgo/__58.html, ao_1977/__356.html, Abruf 06.12.2026).
  const RB_FEHLT = 'In diesem Bescheid hat SoLo keine Rechtsbehelfsbelehrung gefunden. Fehlt die Belehrung, gilt meist ein Jahr (§ 66 Abs. 2 SGG / § 58 Abs. 2 VwGO / § 356 Abs. 2 AO). Sicherer ist es, innerhalb eines Monats zu handeln.';
  const rbFehlt = () => h('p', { class: 'small pp-rb-fehlt', 'data-t': 'bp.rb.fehlt', text: tA('bp.rb.fehlt', RB_FEHLT) });
  const ohneRbbStand = {};
  const PV_TEXT = 'Bei einer privaten Pflegeversicherung gibt es keinen Widerspruch mit gesetzlicher Frist. Du kannst dem Versicherungsunternehmen deine Einwände schreiben und ein neues Gutachten verlangen. Steht im Brief eine Frist für Einwände, halte sie ein. Klage beim Sozialgericht ist möglich.';
  function privatHinweis(box) { box.append(h('p', { class: 'note pp-pv', role: 'note', 'data-t': 'bp.pv.t', text: tA('bp.pv.t', PV_TEXT) })); }
  const MF_TEXT = 'Gerechnet: Datum des Bescheids plus 4 Tage für die Post, dann ein Monat. Fällt das Ende auf ein Wochenende oder einen Feiertag, zählt der nächste Werktag. Kam der Brief nachweislich später an, endet die Frist später.';
  const MF_FRUEHER = 'Vorsicht: Wurde der Brief förmlich zugestellt (zum Beispiel im gelben Umschlag), zählt der Tag der Zustellung. Dann endet die Frist früher. Auch bei manchen Behörden der Länder kann sie früher enden. Am sichersten: nicht bis zum letzten Tag warten.';
  // „Stimmt das Datum?“: Datum aus dem Brief erst bestätigen lassen, dann rechnen
  function datumFrage(d, ja) {
    return h('div', { class: 'pp-datum-frage note', role: 'note' },
      h('p', { text: tA('bp.datum.frage', 'SoLo hat dieses Datum im Brief gefunden: {datum}. Stimmt es? Vergleiche es mit dem Brief.', { datum: de(d) }) }),
      h('div', { class: 'btns' }, h('button', { type: 'button', class: 'btn primary klein pp-datum-ok', onclick: ja, text: tA('bp.datum.ok', 'Ja, Datum stimmt') })),
      h('p', { class: 'small muted', text: tA('bp.datum.sonst', 'Stimmt es nicht? Trag oben das richtige Datum ein.') }));
  }
  // Hinweise je Rechtsgebiet. SGB II: § 39 Nr. 1 SGB II (keine aufschiebende Wirkung bei Aufhebung, Rücknahme, Minderung …); Rückforderung (§ 50 SGB X)
  // ist dort nicht genannt, also aufschiebende Wirkung nach § 86a Abs. 1 SGG. SGB XII: § 86a Abs. 1 SGG (in der Regel aufschiebende Wirkung, außer
  // angeordnete sofortige Vollziehung, § 86a Abs. 2 Nr. 5 SGG). Wohngeld: Verwaltungsgericht, § 80 Abs. 1 VwGO (aufschiebende Wirkung ist die Regel;
  // das WoGG enthält keine Ausnahme, Ausnahme nur angeordnete sofortige Vollziehung, § 80 Abs. 2 Nr. 4 VwGO; unabhängige Prüfung 02.12.2026). Ablehnung: der Widerspruch bringt kein Geld,
  // Eilantrag § 86b Abs. 2 SGG bzw. § 123 VwGO. gesetze-im-internet.de, abgerufen 02.12.2026.
  const UA_TEXT = {
    'bs.aufhebung': ['bp.ua.jc.aufhebung', 'Wichtig: Ein Widerspruch hält die Aufhebung nicht auf (§ 39 SGB II). Das Jobcenter darf trotzdem weniger oder nichts mehr zahlen. Eine Rückforderung musst du meist erst zahlen, wenn über den Widerspruch entschieden ist (§ 86a SGG). Brauchst du das Geld dringend, kannst du beim Sozialgericht einen Eilantrag stellen. Das kostet nichts. Hol dir am besten schnell Beratung.'],
    'bs.minderung': ['bp.ua.jc.minderung', 'Wichtig: Ein Widerspruch hält die Minderung nicht auf (§ 39 SGB II). Das Jobcenter zahlt trotzdem erst einmal weniger. Brauchst du das Geld dringend, kannst du beim Sozialgericht einen Eilantrag stellen. Das kostet nichts. Hol dir am besten schnell Beratung.'],
    'bs.ablehnung': ['bp.ua.ablehnung', 'Wichtig: Der Widerspruch allein bringt noch kein Geld. Brauchst du das Geld dringend, kannst du beim Sozialgericht einen Eilantrag stellen. Das kostet nichts. Hol dir am besten schnell Beratung.'],
    'ga.aufhebung': ['bp.ua.sa.aufhebung', 'Gut zu wissen: Hier hat ein Widerspruch in der Regel aufschiebende Wirkung (§ 86a SGG). Das heißt: Das Amt darf die Entscheidung meist erst umsetzen, wenn über den Widerspruch entschieden ist. Das gilt nicht, wenn im Bescheid steht, dass er sofort gilt („sofortige Vollziehung“). Lass den Bescheid schnell von einer Beratungsstelle prüfen.'],
    'ga.ablehnung': ['bp.ua.ablehnung', null],
    'wg.aufhebung': ['bp.ua.wg.aufhebung', 'Gut zu wissen: Widerspruch oder Klage haben hier in der Regel aufschiebende Wirkung (§ 80 VwGO). Das heißt: Das Amt darf die Aufhebung oder Rückforderung meist erst umsetzen, wenn darüber entschieden ist. Das gilt nicht, wenn im Bescheid steht, dass er sofort gilt („sofortige Vollziehung“). Lass den Bescheid schnell von einer Beratungsstelle prüfen.'],
    'wg.ablehnung': ['bp.ua.wg.ablehnung', 'Wichtig: Widerspruch oder Klage allein bringen noch kein Wohngeld. Brauchst du dringend Geld, frag eine Beratungsstelle, ob ein Eilantrag beim Verwaltungsgericht möglich ist.']
  };
  UA_TEXT['ga.minderung'] = UA_TEXT['ga.aufhebung']; UA_TEXT['wg.minderung'] = UA_TEXT['wg.aufhebung']; UA_TEXT['ga.ablehnung'] = UA_TEXT['bs.ablehnung'];
  // Minderungsbescheid Jobcenter: neutrale Prüfpunkte aus §§ 31a, 31b SGB II (Fassung ab 1.7.2026, gesetze-im-internet.de, Abruf 03.12.2026):
  // 30 % des Regelbedarfs, auch wiederholt höchstens 30 % (§ 31a Abs. 1, 4 Satz 1); Arbeitsverweigerung: Regelbedarf entfällt (§ 31a Abs. 7);
  // Unterkunft und Heizung nicht gemindert (§ 31a Abs. 4 Satz 2); außergewöhnliche Härte (§ 31a Abs. 3); 3 Monate (§ 31b Abs. 2 Satz 1);
  // Meldeversäumnis: 1 Monat (§ 32 Abs. 2 Satz 2); Feststellung nur binnen 6 Monaten (§ 31b Abs. 1 Satz 3); Aufhebung bei Pflichterfüllung oder nachträglicher ernsthafter und nachhaltiger Bereitschaftserklärung, frühestens nach einem Monat (§ 31a Abs. 1 Satz 2, § 31b Abs. 2 Satz 2);
  // nicht bei Meldeversäumnissen: § 32 Abs. 2 verweist nur auf § 31a Abs. 2 bis 5 und § 31b Abs. 1 und 4 (Wortlaut geprüft 06.12.2026, gesetze-im-internet.de)
  // Nachtrag (gesetze-im-internet.de, Abruf 05.12.2026): Meldeversäumnis mindert erst bei wiederholtem Versäumnis (§ 32 Abs. 1 Satz 1);
  // Arbeitsverweigerung: Wegfall des Regelbedarfs mindestens 1 Monat, höchstens 2 Monate (§ 31b Abs. 3), Unterkunft bleibt (§ 31a Abs. 7 Satz 2);
  // 3 Meldeaufforderungen in Folge versäumt: gilt als nicht erreichbar, Anspruch entfällt; 1 Kalendermonat noch Unterkunft und Heizung, danach nichts;
  // endet mit persönlicher Meldung beim Jobcenter (§ 7b Abs. 4 Satz 1 bis 5)
  const MINDERUNG_PRUEF = 'Das lässt sich im Bescheid prüfen: Die Minderung beträgt 30 % des Regelbedarfs, auch bei mehreren Pflichtverletzungen nicht mehr. Sie dauert in der Regel 3 Monate (§ 31b SGB II). Wegen versäumter Termine wird erst gemindert, wenn das wiederholt vorkommt, und dann für 1 Monat (§ 32 SGB II). Miete und Heizung werden dabei nicht gekürzt. Bei einer außergewöhnlichen Härte darf nicht gemindert werden. Das Jobcenter muss die Minderung innerhalb von 6 Monaten nach der Pflichtverletzung feststellen. Wer die Pflicht erfüllt, bekommt die Minderung aufgehoben. Das gilt auch, wenn man später ernsthaft und auf Dauer erklärt, sie künftig zu erfüllen. Aufgehoben wird aber nicht vor Ablauf eines Monats (§ 31a Abs. 1 Satz 2, § 31b Abs. 2 Satz 2 SGB II). Bei versäumten Terminen gilt das nicht. Zwei Ausnahmen: Wer eine zumutbare Arbeit verweigert, kann den Regelbedarf ganz verlieren (§ 31a Abs. 7 SGB II). Das dauert mindestens 1 Monat und höchstens 2 Monate (§ 31b Abs. 3 SGB II). Wer 3 Termine in Folge ohne wichtigen Grund versäumt, kann den Anspruch ganz verlieren (§ 7b Abs. 4 SGB II). Ab dem zweiten Monat gilt das auch für Miete und Heizung. Wer sich dann persönlich beim Jobcenter meldet, kann wieder Leistungen bekommen.';
  function pruefHinweis(p, ua) {
    if (p !== 'bs' || ua !== 'minderung') return null;
    return h('p', { class: 'el-hinweis pp-ua-pruef', role: 'note', text: tA('bp.ua.jc.minderung.pruef', MINDERUNG_PRUEF) });
  }
  function uaHinweis(p, ua) {
    const x = ua && UA_TEXT[p + '.' + ua]; if (!x) return null;
    return h('p', { class: 'el-hinweis pp-ua', role: 'note', 'data-ua': ua, text: tA(x[0], x[1]) });
  }
  // Rückforderung (Aufhebungs- und Erstattungsbescheid, BriefLesen.unterart 'aufhebung'; Vertriebsreife-Prüfung 13.12.2026): Ganz oben stehen
  // der Betrag (falls erkannt), der Hinweis zur Aufhebung (UA_TEXT, mit Rat zur Beratung) und darunter Datum und Frist (Fristlogik unverändert).
  // Der Rechner für bewilligte Beträge ist dann aufklappbar: Die Tabelle eines solchen Bescheids nennt Erstattungen je Monat, keinen Bedarf
  // (brief-lesen.js leert dafür die Beträge). Nicht jede Aufhebung fordert Geld zurück: ohne erkannten Betrag nur der Hinweis, wo er steht.
  const erstattungStand = {}, rfSatz = {};
  function rfAnsicht(p) {
    const x = FRIST_OBEN.find((f) => f[0] === p), sec = x && $(x[1]), karte = sec && sec.querySelector('.card'), box = $(p + '-fristbox');
    if (!karte || !box) return;
    const artWahl = p === 'bs' ? document.querySelector('input[name="bs-briefart"]:checked') : null;
    const an = unterartStand[p] === 'aufhebung' && (!artWahl || artWahl.value === 'bescheid');
    const war = sec.classList.contains('pp-rf');
    sec.classList.toggle('pp-rf', an); sec.classList.remove('pp-rf-auf');
    for (const id of [p + '-rf', p + '-rf-rechner']) { const e = $(id); if (e) e.remove(); }
    const kopf = karte.querySelector('h2');
    if (!an) {
      if (war) {
        // Jobcenter: Überschrift der gewählten Briefart; sonst die ursprüngliche Überschrift der Prüfung
        const [hk, hd] = artWahl ? ART_KOPF[artWahl.value] : [kopf && kopf.dataset.rfAlt, kopf && kopf.dataset.rfAltText];
        if (kopf && hk) { kopf.setAttribute('data-t', hk); kopf.textContent = tA(hk, hd); }
        if (rfSatz[p] && rfSatz[p].parentElement === karte) rfSatz[p].insertAdjacentElement('afterend', box);
      }
      return;
    }
    if (kopf && !kopf.dataset.rfAlt) { kopf.dataset.rfAlt = kopf.getAttribute('data-t') || ''; kopf.dataset.rfAltText = kopf.textContent; }
    if (kopf) { kopf.setAttribute('data-t', 'bp.rf.h'); kopf.textContent = tA('bp.rf.h', 'Aufhebung oder Rückforderung'); }
    // Frist-Kasten direkt unter die Überschrift (vor Scan-Satz und Einlesen)
    if (!war && box.previousElementSibling !== kopf) { rfSatz[p] = box.previousElementSibling; }
    if (kopf) kopf.insertAdjacentElement('afterend', box);
    const betrag = erstattungStand[p];
    const oben = h('div', { class: 'pp-rf-oben', id: p + '-rf' },
      betrag ? h('p', { class: 'pp-rf-betrag', text: tA('bp.rf.betrag', 'Das Amt fordert zurück: {betrag}', { betrag: eur(betrag) }) })
        : h('p', { class: 'small', 'data-t': 'bp.rf.betragFehlt', text: tA('bp.rf.betragFehlt', 'Fordert das Amt Geld zurück, steht der Betrag im Bescheid, meist bei „Erstattungsbetrag“ oder „zu erstatten“.') }),
      uaHinweis(p, 'aufhebung'));
    box.insertAdjacentElement('afterbegin', oben);
    const form = $(p + '-form');
    const knopf = h('button', { type: 'button', class: 'btn ghost', id: p + '-rf-rechner', 'aria-expanded': 'false', 'data-t': 'bp.rf.rechner', text: tA('bp.rf.rechner', 'Bewilligte Beträge nachrechnen') });
    if (form && form.id) knopf.setAttribute('aria-controls', form.id);
    knopf.addEventListener('click', () => { const auf = !sec.classList.contains('pp-rf-auf'); sec.classList.toggle('pp-rf-auf', auf); knopf.setAttribute('aria-expanded', String(auf)); });
    box.append(knopf);
  }
  FRIST_OBEN.forEach((x) => fristOben(...x));

  $('ga-form').addEventListener('input', zeigeGSA);
  $('ga-form').addEventListener('change', nurAuswahl(zeigeGSA));
  $('ga-beispiel').addEventListener('click', () => {
    $('ga-form').reset();
    $('ga-zahl').value = '1'; $('ga-miete').value = 450; $('ga-heiz').value = 70; $('ga-rente1').value = 900; $('ga-zus1').value = 150; $('ga-gr1').checked = true; $('ga-g1').checked = true;
    $('ga-b-regel').value = 563; $('ga-b-g').value = 0; $('ga-b-kdu').value = 520; $('ga-b-eink').value = 1050; $('ga-b-zahl').value = 33;
    zeigeGSA();
  });
  $('ga-wid-mach').addEventListener('click', macheGSAWiderspruch);
  $('ga-wid-copy').addEventListener('click', () => kopiere($('ga-wid-text'), $('ga-copy-msg')));
  erstBeimZeigen('p-gsa', zeigeGSA);

  $('wg-plus').addEventListener('click', () => { wgZeile(); zeigeWG(); });
  $('wg-form').addEventListener('input', zeigeWG);
  $('wg-form').addEventListener('change', nurAuswahl(zeigeWG));
  $('wg-beispiel').addEventListener('click', () => {
    $('wg-mitglieder').replaceChildren(); wgZeile({ art: 'lohn', brutto: 2600, abzug: 30 });
    $('wg-n').value = 4; $('wg-stufe').value = 4; $('wg-kalt').value = 800; $('wg-sb').value = 0; $('wg-ae').checked = false;
    $('wg-b-miete').value = 800; $('wg-b-eink').value = 1748.25; $('wg-b-wg').value = BescheidWG.ausBescheid(4, 800, 1748.25, Rules, $('wg-datum').value);
    zeigeWG();
  });
  $('wg-wid-mach').addEventListener('click', macheWGWiderspruch);
  $('wg-wid-copy').addEventListener('click', () => kopiere($('wg-wid-text'), $('wg-copy-msg')));
  wgZeile(); erstBeimZeigen('p-wg', zeigeWG);

  $('kz-plus').addEventListener('click', () => { kzKind(); zeigeKiZ(); });
  $('kz-form').addEventListener('input', zeigeKiZ);
  $('kz-form').addEventListener('change', nurAuswahl(zeigeKiZ));
  $('kz-beispiel').addEventListener('click', () => {
    $('kz-kinder').replaceChildren(); kzKind({ alter: 5 }); kzKind({ alter: 9 });
    $('kz-zahl').value = '2'; $('kz-wohn').value = 900; $('kz-b1').value = 2500; $('kz-n1').value = 1900; $('kz-b2').value = ''; $('kz-n2').value = ''; $('kz-s1').value = ''; $('kz-s2').value = '0'; // Elternteil 2 ohne Einkommen
    $('kz-b-bedarf').value = 1651; $('kz-b-eink').value = 1900; $('kz-b-kiz').value = 481.95;
    zeigeKiZ();
  });
  $('kz-wid-mach').addEventListener('click', macheKiZWiderspruch);
  $('kz-wid-copy').addEventListener('click', () => kopiere($('kz-wid-text'), $('kz-copy-msg')));
  erstBeimZeigen('p-kiz', zeigeKiZ);

  $('nk-plus').addEventListener('click', () => { nkZeile(); zeigeNK(); });
  $('nk-form').addEventListener('input', zeigeNK);
  $('nk-form').addEventListener('change', nurAuswahl(zeigeNK));
  $('nk-beispiel').addEventListener('click', () => {
    $('nk-form').reset(); $('nk-posten').replaceChildren();
    [{ bez: 'Grundsteuer', gesamt: 2400, anteil: 240, flaeche: true }, { bez: 'Müllabfuhr', gesamt: 1800, anteil: 200, flaeche: true }, { bez: 'Heizkosten', anteil: 900 }, { bez: 'Hausmeister', gesamt: 3000, anteil: 300, flaeche: true },
      { bez: 'Verwaltungskosten', anteil: 180 }, { bez: 'Reparatur Haustür', anteil: 95 }, { bez: 'Rauchmelder Wartung', anteil: 20 }].forEach(nkZeile);
    const v = { 'nk-von': '2025-01-01', 'nk-bis': '2025-12-31', 'nk-zugang': '2026-06-10', 'nk-voraus': 1800, 'nk-wfl': 60, 'nk-gfl': 600, 'nk-heiz': 900, 'nk-verbr': 70, 'nk-co2': 120, 'nk-kg': 30 };
    for (const [k, x] of Object.entries(v)) $(k).value = x;
    $('nk-leist').value = 'sgb2';
    zeigeNK();
  });
  $('nk-ew-mach').addEventListener('click', () => {
    if (erkOffen.nk) { $('nk-info').textContent = erkWarte(); return; }
    const a = leseNK(), r = Nebenkosten.pruefe(a);
    if (!profi()) { // Privatansicht: nur Belege anfordern, Einwände vorbehalten (keine Bewertung einzelner Posten)
      nkText(Nebenkosten.belegeinsicht({ absender: { name: $('nk-name').value.trim(), strasse: $('nk-anschrift').value.trim(), ort: $('nk-ort').value.trim() }, vermieter: { name: $('nk-verm').value.trim() }, von: a.von, bis: a.bis, heute: heute() }),
        tA('pb.nk.ew.t', 'Dieses Schreiben fordert die Belege an. Die Einwände selbst erarbeitest du am besten mit einem Mieterverein oder einer Beratungsstelle.') + ' ' +
        (r.fristen && r.fristen.einwendungBis ? tA('pb.nk.frist', 'Einwände sind in der Regel nur bis {datum} möglich.', { datum: de(r.fristen.einwendungBis) }) : tA('pb.nk.frist12', 'Einwände sind in der Regel nur bis 12 Monate nach Erhalt der Abrechnung möglich.')));
      return;
    }
    nkText(Nebenkosten.einwendungen({ absender: { name: $('nk-name').value.trim(), strasse: $('nk-anschrift').value.trim(), ort: $('nk-ort').value.trim() }, vermieter: { name: $('nk-verm').value.trim() }, von: a.von, bis: a.bis, heute: heute(), pruefenMit: $('nk-mitpruefen').checked }, r),
      r.fristen && r.fristen.einwendungBis ? `Einwände bitte bis spätestens ${de(r.fristen.einwendungBis)} schicken, am besten per Einwurf-Einschreiben.` : 'Einwände sind in der Regel nur bis 12 Monate nach Erhalt der Abrechnung möglich.');
  });
  $('nk-au-mach').addEventListener('click', () => {
    if (erkOffen.nk) { $('nk-info').textContent = erkWarte(); return; }
    const a = leseNK(), r = Nebenkosten.pruefe(a), leist = $('nk-leist').value === 'gsa' ? 'gsa' : 'sgb2';
    nkText(Nebenkosten.antragUebernahme({ absender: { name: $('nk-name').value.trim(), strasse: $('nk-anschrift').value.trim(), ort: $('nk-ort').value.trim() }, stelle: { name: $('nk-stelle').value.trim() }, von: a.von, bis: a.bis, heute: heute(), faellig: $('nk-faellig').value, leistung: leist, ohneEinwendungen: !profi() }, r),
      r.ergebnis > 0 ? 'Bitte sofort abgeben, spätestens im Monat der Fälligkeit, mit einer Kopie der Abrechnung.' : 'Laut Abrechnung gibt es keine Nachzahlung. Ein Guthaben bitte trotzdem beim Amt vorlegen.');
  });
  $('nk-copy').addEventListener('click', () => kopiere($('nk-text'), $('nk-copy-msg')));
  nkZeile(); erstBeimZeigen('p-nk', zeigeNK);

  // ---------------- Privat- oder Profiansicht wechseln (Lizenz eingelesen/entfernt, Beratungsmodus geschaltet) ----------------
  for (const p of ['bs', 'ga', 'wg', 'kz']) if ($(p + '-ber-copy')) $(p + '-ber-copy').addEventListener('click', () => kopiere($(p + '-ber-text'), $(p + '-ber-msg')));
  const NK_EW = $('nk-ew-mach').textContent;
  function nkModus() {
    const pr = profi();
    $('nk-ew-mach').textContent = pr ? NK_EW : tA('pb.nk.ew.btn', 'Belege beim Vermieter anfordern');
    const mit = $('nk-mitpruefen'); if (mit && mit.closest('label')) mit.closest('label').hidden = !pr;
  }
  nkModus();
  let warProfi = profi();
  if (typeof Profi !== 'undefined') Profi.beiAenderung(() => {
    nkModus();
    const jetzt = profi();
    if (jetzt === warProfi) { for (const [id, fn] of [['p-bescheid', zeigeBescheid], ['p-gsa', zeigeGSA], ['p-wg', zeigeWG], ['p-kiz', zeigeKiZ], ['p-nk', zeigeNK]]) if (!beimZeigen[id]) fn(); return; }
    warProfi = jetzt;
    // Fertige Schreiben der anderen Ansicht entfernen (z. B. eine Begründung nach dem Entfernen der Lizenz)
    for (const p of ['bs', 'ga', 'wg', 'kz', 'nk']) {
      const ta = $(p === 'nk' ? 'nk-text' : p + '-wid-text'); if (ta && !ta.hidden) { ta.hidden = true; ta.value = ''; }
      const k = $(p === 'nk' ? 'nk-copy' : p + '-wid-copy'); if (k) k.hidden = true;
      const f = $(p === 'nk' ? 'nk-info' : p + '-frist'); if (f && p !== 'nk') { f.textContent = ''; f.classList.remove('frist'); } else if (f) f.textContent = '';
      berWeg(p);
    }
    // SoLo Pflege & Rente: fertiges Schreiben an die Pflegekasse der anderen Ansicht entfernen, Texte und Knopf „Liste für die Beratung“ anpassen
    if (window.SoloMehr && window.SoloMehr.variante === 'pflege' && $('pf-wid-text')) {
      $('pf-wid-text').hidden = true; $('pf-wid-text').value = ''; $('pf-wid-copy').hidden = true; $('pf-frist').textContent = ''; $('pf-frist').classList.remove('frist');
      berWeg('pf'); zeigePfArt();
    }
    for (const [id, fn] of [['p-bescheid', zeigeBescheid], ['p-gsa', zeigeGSA], ['p-wg', zeigeWG], ['p-kiz', zeigeKiZ], ['p-nk', zeigeNK]]) if (!beimZeigen[id]) fn();
  });

  // ---------------- Alles leeren (App: Wechsel des Vorgangs, Löschen) ----------------
  // Formulare, eingefügte Texte, erkannte Werte, Ergebnisse und fertige Schreiben aller Prüfungen auf den Anfangsstand,
  // damit beim nächsten Klienten nichts vom vorigen sichtbar bleibt (Sicherheitsprüfung S4, 21.11.2026).
  // Gespeicherte Eingaben im Fall (lotse.pruefung) bleiben; die App lädt sie danach für den geöffneten Fall (PruefpaketNeuLaden). Bis dahin wird nichts
  // gespeichert (pruefBereit), sonst überschriebe der leere Stand die Angaben, falls nach dem Leeren nicht neu geladen wird.
  function allesLeeren() {
    pruefOffen = false; pruefBereit = false; pruefSperre++;
    try { allesLeerenKern(); } finally { pruefSperre--; }
  }
  function allesLeerenKern() {
    pfSchreibenWeg(); // Merker des Pflege-Schreibens, Feld und Hinweis: sonst stand „Das Schreiben passt nicht mehr“ im leeren neuen Fall (Prüfer 27.12.2026, Test [pf-alt])
    for (const el of document.querySelectorAll('.pp-defekt')) el.remove();
    // Markierungen und Herkunftszeilen des vorigen Briefs zuerst weg (sonst stand unter einem leeren Feld weiter „Im Brief gelesen: …“ aus dem Brief
    // eines anderen Vorgangs und „Schwer zu lesen“; Mutationstest Abläufe 15.12.2026, Fehlerart „Rest des vorigen Briefs“)
    for (const p of Object.keys(ERK)) erkFertig(p, false);
    for (const sec of document.querySelectorAll('section[id^="p-"]')) markenWeg(sec);
    // Jobcenter: Art des Briefs zuerst mit Ereignis zurück auf „Bescheid“ (blendet die Teile für Einladung/Anhörung aus)
    const art = document.querySelector('input[name="bs-briefart"][value="bescheid"]');
    if (art && !art.checked) { art.checked = true; art.dispatchEvent(new Event('change', { bubbles: true })); }
    const teile = [...document.querySelectorAll('section[id^="p-"]')];
    for (const sec of teile) {
      for (const f of sec.querySelectorAll('form')) f.reset();
      // auch Felder außerhalb der Formulare (z. B. Datum und Absender in der Frist-Box oben) auf den Anfangswert
      for (const el of sec.querySelectorAll('input, select')) {
        if (el.type === 'checkbox' || el.type === 'radio') el.checked = el.defaultChecked;
        else if (el.tagName === 'SELECT') { for (const o of el.options) o.selected = o.defaultSelected; }
        else if (el.type !== 'button' && el.type !== 'submit' && el.type !== 'file') el.value = el.defaultValue;
      }
      for (const ta of sec.querySelectorAll('textarea')) { ta.value = ''; if (ta.readOnly) ta.hidden = true; }
      for (const el of sec.querySelectorAll('.pp-erkannt')) el.classList.remove('pp-erkannt');
      for (const el of sec.querySelectorAll('[data-aus-brief]')) delete el.dataset.ausBrief;
      for (const el of sec.querySelectorAll('.pp-fehlt')) el.classList.remove('pp-fehlt');
      for (const el of sec.querySelectorAll('.pp-fehlt-hinweis')) el.hidden = true;
      for (const el of sec.querySelectorAll('[role="status"]')) el.textContent = '';
      delete sec.dataset.offen; // Formular der Prüfung beim nächsten Öffnen wieder erst nach der Wahl (App: briefOeffnen)
    }
    for (const id of ['pf-wid-copy', 'bs-wid-copy', 'ga-wid-copy', 'wg-wid-copy', 'kz-wid-copy', 'nk-copy', 'bs-ber-copy', 'ga-ber-copy', 'wg-ber-copy', 'kz-ber-copy', 'pf-ber-copy']) if ($(id)) $(id).hidden = true;
    for (const id of ['bs-ber', 'ga-ber', 'wg-ber', 'kz-ber', 'pf-ber']) if ($(id)) $(id).hidden = true;
    for (const id of ['pf-msg', 'nk-info']) if ($(id)) $(id).textContent = '';
    for (const id of ['an-erg', 'pf-wid-liste', 'pf-vorbei', 'pf-gegen']) if ($(id)) $(id).replaceChildren();
    for (const id of ['pf-module']) if ($(id)) for (const el of $(id).querySelectorAll('input')) { if (el.type === 'checkbox') el.checked = false; else el.value = ''; }
    for (const id of ['bs-wid-fragen', 'ga-wid-fragen', 'wg-wid-fragen', 'kz-wid-fragen']) if ($(id)) $(id).remove();
    $('bs-personen').replaceChildren(); personZeile('erw');
    $('wg-mitglieder').replaceChildren(); wgZeile();
    $('kz-kinder').replaceChildren();
    // Nichts vom vorigen Vorgang: Elterngeld-Marken, Mietenstufe, Merker aus dem Check, „andere Person“ (Prüfrunde 9, B8, B9, Test [r9-leeren])
    wgStufen = null; for (const p of Object.keys(BRIEF_NR)) { delete fremdHalt[p]; delete fremdWer[p]; fremdSetzen(p, false); delete tabStand[p]; delete letzteFuelle[p]; delete gemischt[p]; delete checkAngaben[p]; widWeg(p); ungeprSetzen({ bs: 'jc', ga: 'sa', wg: 'wg', kz: 'fk' }[p], null); if ($(p + '-eg-hinweis')) $(p + '-eg-hinweis').hidden = true; }
    for (const el of document.querySelectorAll('[data-eg-betrag]')) egMarke(el, null);
    for (const el of document.querySelectorAll('[data-aus-check], [data-eigen]')) { delete el.dataset.ausCheck; delete el.dataset.eigen; }
    for (const k of Object.keys(checkOffen)) checkOffen[k] = [];
    for (const k of Object.keys(wsbFrage)) delete wsbFrage[k];
    eigenNamen = []; eigenNr = {}; kopfNamen = [];
    $('nk-posten').replaceChildren(); nkZeile();
    pfPersonenWeg(); pfImport = null; pfAusBrief = {}; pfM5Ok = true; pf16Offen = false; unterartStand.pf = null; pfPrivatBrief = false;
    for (const k of Object.keys(ohneRbbStand)) delete ohneRbbStand[k];
    // Art des vorigen Briefs (Widerspruchsbescheid → Klage, Aufhebung/Rückforderung) darf nicht am nächsten Brief hängen bleiben (Prüfer #364,
    // Fehlerart „Rest des vorigen Briefs“ → falscher Rechtsbehelf)
    // Rückforderung: Kasten, Betrag und Überschrift sofort zurück (vor rfSatz, das den alten Platz des Frist-Kastens kennt). Sonst stand die Rückforderung des vorigen Falls im neuen (ernst, 26.12.2026, Test [vps-rueckforderung])
    for (const p of Object.keys(PT_ART)) { delete unterartStand[p]; delete erstattungStand[p]; rfAnsicht(p); }
    for (const st of [unterartStand, erstattungStand, rfSatz, mehrStand, mietStand, tabHh, briefStand, fristGemerkt]) for (const k of Object.keys(st)) delete st[k];
    zeigePfArt(); zeigePflege(); zeigeBescheid(); zeigeGSA(); zeigeWG(); zeigeKiZ(); zeigeNK();
    for (const f of Object.values(fristNeu)) f();
  }
  window.PruefpaketLeeren = allesLeeren;

  // ---------------- Eingaben der Bescheid-Prüfung im Fall (Entscheidung David 20.12.2026, F7; Test [pruefung-fall]) ----------------
  // Jobcenter, Sozialamt, Wohngeld, Kinderzuschlag: Felder (Beträge aus dem Bescheid, eigene Angaben, Datum, Ankunftstag, Stelle, Zeichen, Art des
  // Briefs), Zeilen (Personen, Einkommen, Kinder), Merker an den Feldern (erkannt, aus dem Brief, bestätigt, aus dem Check, eigen, Elterngeld) und die
  // Antworten, die die Rechnung ändern (Miet-Frage, Art des Bescheids, Widerspruchsbescheid, Rückforderung, Mehrbedarf, Angaben aus dem Check, andere
  // Person). Abbild { v: 1, bs, ga, wg, kz, pf, nk, n } unter lotse.pruefung im Vorgang (src/vorgaenge.js DATEN: verschlüsselt, kopiert und gelöscht mit
  // dem Vorgang; weitergegeben nur mit eigenem Haken, src/weitergabe.js pruefungAuszug). NICHT gespeichert: eingelesener Brieftext, Fotos, Herkunftszeilen aus dem Brief, Ergebnisse, das fertige Schreiben
  // (entsteht nach dem Laden per Klick neu; gemerkte Schreiben stehen in lotse.schreiben). Seit Schritt 2 (21.12.2026)
  // auch Pflege-Gutachten (pf; pfBild: Art, was gelesen wurde, Karten, Personen) und Nebenkosten (nk).
  // Die App gibt den Speicher: window.PruefpaketSpeicher = { laden(cb), schreiben(text|null), defekt(text) }. Gespeichert wird nach jeder Aufgabe, in der
  // sich etwas geändert haben kann (Mikroaufgabe nach zeige…, Eingabe, Klick), also immer vor einem Wechsel des Vorgangs. Unbestätigte Werte bleiben
  // nach dem Laden „erkannt – bitte prüfen“. Nicht lesbarer Stand: Rohtext unter lotse.pruefung.defekt, dann leer (wie beim Haushalt).
  const PT = ['bs', 'ga', 'wg', 'kz', 'pf', 'nk'], PT_ART = { bs: 'jc', ga: 'sa', wg: 'wg', kz: 'fk' }, PT_TAB = Object.assign({ nk: 'nk-posten' }, TABELLE);
  const DS_FELD = ['ausBrief', 'ausCheck', 'eigen', 'ok', 'egBetrag', 'egLo', 'egHi', 'egVorFehlt'];
  const PT_ZEILE = { bs: (d) => personZeile(d.rolle === 'kind' ? 'kind' : 'erw', { gruppe: d.gruppe }), wg: () => wgZeile(), kz: (d) => kzKind({ gruppe: d.gruppe }), nk: () => nkZeile() };
  const kurzTxt = (v, max) => typeof v === 'string' && v.length <= (max || 500);
  const plain = (v) => v != null && typeof v === 'object' && !Array.isArray(v);
  function pruefMerken() {
    if (pruefSperre || !pruefBereit || pruefOffen || !window.PruefpaketSpeicher) return;
    pruefOffen = true;
    Promise.resolve().then(() => { if (pruefOffen) pruefJetzt(); });
  }
  function pruefJetzt() {
    pruefOffen = false;
    if (pruefSperre || !pruefBereit || !window.PruefpaketSpeicher) return;
    let s; try { s = pruefStand(); } catch (e) { return; } // im Zweifel nichts überschreiben
    window.PruefpaketSpeicher.schreiben(s ? JSON.stringify(s) : null);
  }
  const dsVon = (el, alle) => { const o = {}; for (const k of Object.keys(el.dataset)) if (alle ? !/^(erk|hk)Hoert$/.test(k) : DS_FELD.includes(k)) o[k] = el.dataset[k]; return Object.keys(o).length ? o : null; };
  function dsSetzen(el, o, alle) {
    for (const k of Object.keys(el.dataset)) if (alle ? !/^(erk|hk)Hoert$/.test(k) : DS_FELD.includes(k)) delete el.dataset[k];
    if (plain(o)) for (const [k, v] of Object.entries(o)) if ((alle ? /^[a-z][A-Za-z0-9]{0,30}$/.test(k) && !/^(erk|hk)Hoert$/.test(k) : DS_FELD.includes(k)) && (kurzTxt(v, 300) || Number.isFinite(v))) el.dataset[k] = String(v);
  }
  const selStd = (el) => { const o = [...el.options].find((x) => x.defaultSelected) || el.options[0]; return o ? o.value : ''; };
  const feldWert = (el) => (el.type === 'checkbox' ? el.checked : el.value);
  // Angabe wie in der Leer-Prüfung der App (vgPruefAbdruck): Haken/Auswahl anders als am Anfang, Text nicht leer und anders (in Zeilen: nicht leer)
  const feldVoll = (el, zeile) => (el.type === 'checkbox' ? el.checked !== el.defaultChecked : el.tagName === 'SELECT' ? el.value !== selStd(el) : String(el.value).trim() !== '' && (zeile || el.value !== el.defaultValue));
  const feldAnders = (el) => (el.type === 'checkbox' ? el.checked !== el.defaultChecked : el.tagName === 'SELECT' ? el.value !== selStd(el) : el.value !== el.defaultValue);
  const feldX = (el, ds) => { const k = el.classList.contains('pp-erkannt'), x = [feldWert(el)]; if (ds || k) x.push(ds); if (k) x.push(1); return x; };
  function feldSetzen(el, x, alle) {
    if (!Array.isArray(x)) return;
    const w = x[0];
    if (el.type === 'checkbox') el.checked = w === true;
    else if (kurzTxt(w) && (el.tagName !== 'SELECT' || [...el.options].some((o) => o.value === w))) el.value = w;
    dsSetzen(el, x[1], alle);
    el.classList.toggle('pp-erkannt', x[2] === 1);
  }
  // Felder einer Prüfung mit ihrer Kennung (nicht das Einlesen und seine Frist-Karte, die in den Abschnitt umziehen; ohne Zeilen, Ergebnis, Miet-Fragen, Fragen zum Schreiben, Haken „nicht geprüft“)
  function pruefFelder(p) {
    const sec = $(ERK[p][0]); if (!sec) return [];
    return [...sec.querySelectorAll('input, select')].filter((el) => el.id.startsWith(p + '-') && !/^(button|submit|reset|file|hidden|image|radio)$/.test(el.type) && !el.closest('tbody, .mf-karte, .pp-mf, .pp-ungepr, .pp-hk-box, [id$="-erg"], [id$="-wid-fragen"], #pf-wid-liste'));
  }
  const zeileBild = (tr) => ({ d: dsVon(tr, true) || {}, f: zeilenEl(tr).map((el) => feldX(el, dsVon(el))) });
  // Pflege-Gutachten: was nicht in Feldern mit Kennung steht. im = vom Einlesen nur, was die Prüfung danach noch braucht (kein Text aus dem Gutachten)
  const PF_KARTEN = ['ink', 'm5', 'k4K', 'bk'];
  const pfLabel = () => [...document.querySelectorAll('#p-pflege label.pp-erkannt')].map((l) => l.querySelector('input')).filter((el) => el && el.id).map((el) => el.id);
  function pfBild() {
    const x = {}, im = pfImport, a = im && im.angaben && im.angaben[5];
    if (pfArt() === 'hoeher') x.hoch = true;
    if (pfVersPrivat()) x.pv = true;
    if (pfVersScan) x.pvScan = true;
    if (pfPrivatBrief) x.pvBrief = true;
    if (pfVertretung()) x.vertr = true;
    if (im) x.im = { gefunden: im.gefunden || [], fehlend: im.fehlend || [], m5: im.m5Gefunden || [], m5Unklar: im.m5Unklar || [], a5: a ? { summe: a.summe == null ? null : a.summe, gewichtet: a.gewichtet == null ? null : a.gewichtet } : null, gesamt: im.gesamt == null ? null : im.gesamt };
    if (!pfM5Ok) x.m5Offen = true;
    if (pf16Offen) x.o16 = true;
    const l = pfLabel(); if (l.length) x.lab = l;
    if (Object.keys(pfAusBrief).length) x.brief = pfAusBrief;
    const k = [...$('pf-wid-liste').children].map((z) => {
      const d = z.dataset, sel = z.querySelectorAll('select'), o = { id: d.id || '', t: z.querySelector('textarea').value, mit: z.querySelector('.pw-mit').checked };
      if (d.auto === '1') o.auto = true;
      for (const n of ['typ', 'titel', 'ist', 'soll', 'gilt', 'ohne', 'eigen']) if (d[n] != null) o[n] = d[n];
      if (sel.length) { o.w = sel[sel.length - 1].value; if (sel.length === 1 && !z.querySelector('.btns')) o.fest = true; }
      const wer = pfKartePerson(z); if (wer) o.wer = wer;
      return o;
    });
    if (k.length) x.karten = k;
    if (pfAkt !== null) x.wer = { akt: pfAkt, eig: pfEigenKey, pers: Object.entries(pfPers), gleich: Object.entries(pfGleich) };
    const m = eigenGanz ? kurzwert(pfNurAntworten(eigenGanz)) : eigenMerk; if (m) x.eigen = m;
    return x;
  }
  // Zählt das als Angabe? Nicht: bloße Wahl der Art, Karten und Alter, die nur aus der eigenen Einschätzung kommen (die steht in lotse.pflegecheck)
  const pfVoll = (x) => !!x.im || (x.karten || []).some((k) => !k.auto || k.t.trim());
  const pfAlterEigen = (el) => /^pf-(alter|monate)$/.test(el.id) && el.dataset.ausCheck === el.value; // übernommen und nicht geändert
  function pfLaden(x) {
    pfSeite = null; pfWeg = []; // anderer Fall: die Seite ergibt sich aus seinen Angaben (pfAnsicht)
    if (!plain(x)) return;
    const liste = (l, max) => (Array.isArray(l) ? l.filter((y) => kurzTxt(y, 40)).slice(0, max || 80) : []), zahlOk = (v) => (Number.isFinite(v) ? v : null);
    if (x.hoch === true) $('pf-art-h').checked = true;
    if (x.pv === true) $('pf-vers-p').checked = true;
    pfVersScan = x.pvScan === true; pfPrivatBrief = x.pvBrief === true || pfVersPrivat();
    if (x.vertr === true) $('pf-wer-v').checked = true;
    if (plain(x.im)) {
      const a = plain(x.im.a5) ? { summe: zahlOk(x.im.a5.summe), gewichtet: zahlOk(x.im.a5.gewichtet) } : null;
      pfImport = { gefunden: liste(x.im.gefunden), fehlend: liste(x.im.fehlend), m5Gefunden: liste(x.im.m5), m5Unklar: liste(x.im.m5Unklar), angaben: a ? { 5: a } : {}, gesamt: zahlOk(x.im.gesamt) };
    }
    pfM5Ok = x.m5Offen !== true; pf16Offen = x.o16 === true; $('pf-5.16').classList.toggle('pp-fehlt', pf16Offen);
    for (const id of liste(x.lab)) { const el = $(id), l = el && el.type === 'checkbox' && $('p-pflege').contains(el) && el.closest('label'); if (l) l.classList.add('pp-erkannt'); }
    if (plain(x.brief)) for (const id of PF_KOPF) if (kurzTxt(x.brief[id])) pfAusBrief[id] = x.brief[id];
    const box = $('pf-wid-liste');
    for (const k of Array.isArray(x.karten) ? x.karten.slice(0, 400) : []) {
      if (!plain(k)) continue;
      const n = box.children.length, typ = PF_KARTEN.includes(k.typ), krit = P.KRITERIEN.find((q) => q.id === k.id), w = /^\d$/.test(String(k.w)) ? +k.w : null;
      if (typ) { if (/^[\w.-]{1,20}$/.test(String(k.id))) fuegeTextKarte({ id: k.id, typ: k.typ, titel: kurzTxt(k.titel) ? k.titel : '', ist: kurzTxt(k.ist) ? k.ist : OHNE_WERT, soll: kurzTxt(k.soll) ? k.soll : '' }); }
      else if (k.typ == null && krit && w != null && P.SKALA[krit.s].kurz[w] != null) fuegeWiderspruchHinzu(k.id, w, k.auto === true, { fest: k.fest === true });
      if (box.children.length === n) continue;
      const z = box.lastElementChild;
      if (kurzTxt(k.wer)) z.dataset.wer = k.wer;
      for (const f of ['gilt', 'ohne', 'eigen']) if (/^\d$/.test(String(k[f]))) z.dataset[f] = String(k[f]);
      z.querySelector('.pw-mit').checked = k.mit === true; if (kurzTxt(k.t, 5000)) z.querySelector('textarea').value = k.t;
    }
    if (plain(x.wer) && kurzTxt(x.wer.akt)) {
      const paare = (l, ok) => (Array.isArray(l) ? l.filter((y) => Array.isArray(y) && kurzTxt(y[0]) && !(y[0] in Object.prototype) && ok(y[1])).slice(0, 50) : []);
      pfAkt = x.wer.akt; pfEigenKey = kurzTxt(x.wer.eig) ? x.wer.eig : null;
      pfPers = Object.fromEntries(paare(x.wer.pers, (w) => Array.isArray(w) && w.length === 3 && w.every((y) => kurzTxt(y))));
      pfGleich = {}; for (const [a, b] of paare(x.wer.gleich, (b) => kurzTxt(b))) { let k = b, i = 0; while (pfGleich[k] && i++ < 60) k = pfGleich[k]; if (k !== a) pfGleich[a] = b; } // nie im Kreis (sonst Endlosschleife)
    }
    eigenMerk = kurzTxt(x.eigen, 8) ? x.eigen : null;
    for (const d of document.querySelectorAll('#pf-module details.pf-bereich')) if (d.querySelector('.pp-erkannt') || (d.id === 'pf-bereich-5' && pfImport && !pfM5Ok)) d.open = true;
  }
  const ABS_FELD = /-(name|anschrift|ort)$/; // Absender: kommt aus den Angaben zur Person, ist allein keine Eingabe der Prüfung
  function pruefTeil(p) {
    const sec = $(ERK[p][0]); if (!sec) return null;
    const t = { f: {} }, st = {}; let voll = !!fremd[p];
    for (const el of pruefFelder(p)) {
      const ds = dsVon(el);
      if (!feldAnders(el) && !ds && !el.classList.contains('pp-erkannt')) continue;
      t.f[el.id] = feldX(el, ds); if (feldVoll(el, false) && !ABS_FELD.test(el.id) && !(p === 'pf' && pfAlterEigen(el))) voll = true;
    }
    if (p === 'pf') { st.pf = pfBild(); if (pfVoll(st.pf)) voll = true; }
    const tb = PT_TAB[p] && $(PT_TAB[p]), hz = fremdHalt[p] ? fremdHalt[p].zeilen : [], zl = tb ? [...tb.children] : [];
    if (tb) { t.z = zl.map(zeileBild); if (zl.some((tr) => zeilenEl(tr).some((el) => feldVoll(el, true)))) voll = true; }
    const art = p === 'bs' && document.querySelector('input[name="bs-briefart"]:checked'); if (art && art.value !== 'bescheid') t.art = art.value;
    const u = [...sec.querySelectorAll('.pp-unsicher')].map((el) => el.id).filter(Boolean); if (u.length) t.u = u;
    if (unterartStand[p]) st.ua = unterartStand[p];
    if (ohneRbbStand[p]) st.rbb = true;
    if (erstattungStand[p]) st.erst = erstattungStand[p];
    if (mehrStand[p]) st.mehr = mehrStand[p];
    if (briefStand[p] && Object.values(briefStand[p]).some((v) => v != null)) st.bz = briefStand[p];
    if (mietStand[p]) st.miet = mietStand[p];
    if (wsbFrage[p] != null) st.wsb = wsbFrage[p];
    if (Object.keys(st).some((k) => k !== 'pf')) voll = true;
    if (!voll) return null;
    // Zeile bzw. Feld wiederfinden: Zeile der Tabelle, Zeile der bisherigen Person (andere Person offen) oder Feld mit Kennung
    const ort = (tr) => { let i = zl.indexOf(tr); if (i >= 0) return [i, 0]; i = hz.indexOf(tr); return i >= 0 ? [i, 1] : null; };
    const elOrt = (el) => { const tr = el && el.closest('tr'); if (tr) { const o = ort(tr); return o ? { z: o[0], h: o[1], i: zeilenEl(tr).indexOf(el) } : null; } return el && el.id ? { id: el.id } : null; };
    if (gemischt[p]) st.gem = true;
    if (checkAngaben[p]) st.check = checkAngaben[p];
    if (ungeprHh[p]) { st.ug = ungeprHh[p]; if ($(p + '-ungepr-ok') && $(p + '-ungepr-ok').checked) st.ugOk = true; }
    if (tabStand[p] != null) st.tab = tabStand[p];
    if (tabHh[p]) { const x = tabHh[p]; st.tabhh = { hh: x.hh, alles: x.alles, pers: x.pers, zeilen: x.zeilen ? x.zeilen.map((z) => ({ o: ort(z.tr), rolle: z.rolle, gruppe: z.gruppe, ganz: z.ganz, teile: z.teile })) : null }; }
    if (checkOffen[p] && checkOffen[p].length) st.offen = checkOffen[p].map((o) => ({ o: elOrt(o.el), wert: o.wert, text: o.text, person: o.person })).filter((o) => o.o);
    if (p === 'wg' && wgStufen) st.stufen = wgStufen;
    if (fremd[p]) st.fremd = true;
    if (fremdWer[p]) st.wer = fremdWer[p];
    const lf = letzteFuelle[p];
    // Haushalt aus dem Check und Name aus dem Brief nur, solange der Brief einer anderen Person offen ist: nur der Knopf „gehört zum selben Haushalt“
    // braucht sie (K1, Datensparsamkeit; für das Auffrischen steht der Stand des Checks schon in tabhh)
    if (lf) st.lf = { art: lf.art, wer: (fremd[p] && lf.wer) || null, hh: (fremd[p] && lf.hh) || null, r: lf.r ? { datum: lf.r.datum || null, felder: lf.r.felder && lf.r.felder['wg-stufe'] != null ? { 'wg-stufe': lf.r.felder['wg-stufe'] } : {} } : null };
    const x = fremdHalt[p];
    if (x) st.halt = { f: Object.fromEntries(x.felder.filter((y) => y[0].id).map(([el, v, ds]) => [el.id, [el.type === 'checkbox' ? v === 'true' : v, (() => { const o = {}; for (const k of DS_FELD) if (ds[k] != null) o[k] = ds[k]; return Object.keys(o).length ? o : null; })()]])), z: x.zeilen.map(zeileBild), tab: x.tab, stufen: x.stufen || null };
    t.st = st;
    return t;
  }
  function pruefStand() {
    const s = { v: 1 }; let n = 0;
    for (const p of PT) { const t = pruefTeil(p); if (t) { s[p] = t; n++; } }
    if (!n) return null;
    if (eigenNamen.length || kopfNamen.length || Object.keys(eigenNr).length) s.n = { eigen: eigenNamen, nr: eigenNr, kopf: kopfNamen };
    return s;
  }
  // Laden: alles leeren, dann je Prüfung Art des Briefs, (andere Person: zuerst die eigenen Angaben, dann beiseitelegen), Felder, Zeilen, Merker, Antworten.
  // Unbekannte Felder und Angaben werden übergangen. Erst am Ende rechnen und zeichnen.
  function zeilenLaden(p, z) {
    const tb = $(PT_TAB[p]); tb.replaceChildren();
    for (const x of Array.isArray(z) ? z.slice(0, p === 'nk' ? 200 : 50) : []) {
      if (!plain(x)) continue;
      const d = plain(x.d) ? Object.assign({}, x.d) : {};
      if (d.gruppe != null && !Object.prototype.hasOwnProperty.call(GR_KAND, d.gruppe)) delete d.gruppe; // nur bekannte Altersgruppen
      PT_ZEILE[p](d);
      const tr = tb.lastElementChild; dsSetzen(tr, d, true);
      const els = zeilenEl(tr); (Array.isArray(x.f) ? x.f : []).forEach((y, i) => { if (els[i]) feldSetzen(els[i], y); });
      if (p === 'wg') { const s = tr.querySelectorAll('select'), eg = s[0].value === 'eg', b = tr.querySelector('.wm-eg'); s[1].hidden = eg; if (b) b.hidden = !eg; }
    }
  }
  const stufenOk = (s) => (plain(s) && kurzTxt(s.neu, 2) && s.neu ? Object.assign({ neu: s.neu, alt: kurzTxt(s.alt, 2) ? s.alt : '' }, s.hand ? { hand: true } : {}) : null);
  function teilLaden(p, t) {
    const sec = $(ERK[p][0]); if (!sec || !plain(t)) return;
    const st = plain(t.st) ? t.st : {};
    if (p === 'pf') moduleBereit();
    if (p === 'bs' && kurzTxt(t.art, 20)) { const r = [...document.querySelectorAll('input[name="bs-briefart"]')].find((x) => x.value === t.art); if (r && !r.checked) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); } }
    const felder = () => new Map(pruefFelder(p).map((el) => [el.id, el]));
    const setze = (f) => { if (!plain(f)) return; const m = felder(); for (const [id, x] of Object.entries(f)) { const el = m.get(id); if (el) feldSetzen(el, x); } };
    if (st.fremd && PT_ART[p]) {
      if (plain(st.halt)) {
        setze(st.halt.f); if (TABELLE[p]) zeilenLaden(p, st.halt.z);
        if (TABELLE[p]) { if (kurzTxt(st.halt.tab, 20000)) tabStand[p] = st.halt.tab; else delete tabStand[p]; }
        if (p === 'wg') wgStufen = stufenOk(st.halt.stufen);
      }
      fremdSetzen(p, true, false); // legt die eigenen Angaben beiseite (wie beim Einlesen eines fremden Briefs) und zeigt den Hinweis
    }
    setze(t.f);
    if (PT_TAB[p] && Array.isArray(t.z)) zeilenLaden(p, t.z);
    if (p === 'pf') pfLaden(st.pf);
    if (TABELLE[p]) { if (kurzTxt(st.tab, 20000)) tabStand[p] = st.tab; else delete tabStand[p]; }
    if (p === 'wg') wgStufen = stufenOk(st.stufen);
    if (kurzTxt(st.ua, 20)) unterartStand[p] = st.ua;
    if (st.rbb === true) ohneRbbStand[p] = true;
    if (Number.isFinite(st.erst)) erstattungStand[p] = st.erst;
    if (Number.isFinite(st.mehr) || (Array.isArray(st.mehr) && st.mehr.every(Number.isFinite))) mehrStand[p] = st.mehr;
    if (plain(st.bz)) { const z = st.bz.zeit, ok = plain(z) && isoGut(z.von) && isoGut(z.bis) && Number.isInteger(z.monate) && z.monate >= 1 && z.monate <= 24;
      briefStand[p] = { direkt: Number.isFinite(st.bz.direkt) && st.bz.direkt > 0 ? st.bz.direkt : null, weitere: Array.isArray(st.bz.weitere) && st.bz.weitere.length <= 20 && st.bz.weitere.every(Number.isFinite) ? st.bz.weitere : null, aufrHoch: Number.isFinite(st.bz.aufrHoch) && st.bz.aufrHoch > 0 && st.bz.aufrHoch < 100000 ? st.bz.aufrHoch : null, aufr: Number.isFinite(st.bz.aufr) && st.bz.aufr > 0 && st.bz.aufr < 2000 ? st.bz.aufr : null, anspruch: Number.isFinite(st.bz.anspruch) ? st.bz.anspruch : null, zeit: ok ? { von: z.von, bis: z.bis, monate: z.monate } : null, leistung: st.bz.leistung === 'hlu' || st.bz.leistung === 'gsa' ? st.bz.leistung : null }; }
    if (plain(st.miet)) { const m = {}; for (const k of ['datum', 'aus', 'jahr', 'brief', 'grenze']) if (kurzTxt(st.miet[k], 20)) m[k] = st.miet[k]; if (st.miet.klein === true) m.klein = true; mietStand[p] = m; }
    if (st.wsb === true || st.wsb === 'ja' || st.wsb === 'nein') wsbFrage[p] = st.wsb;
    if (st.gem === true) gemischt[p] = true;
    if (plain(st.check)) checkAngaben[p] = st.check;
    if (plain(st.wer)) fremdWer[p] = { name: kurzTxt(st.wer.name, 200) ? st.wer.name : '', an: kurzTxt(st.wer.an, 200) ? st.wer.an : '', nr: kurzTxt(st.wer.nr, 60) ? st.wer.nr : '' };
    if (plain(st.lf) && PT_ART[p] === st.lf.art) letzteFuelle[p] = { art: st.lf.art, wer: plain(st.lf.wer) ? st.lf.wer : null, hh: plain(st.lf.hh) ? st.lf.hh : null, r: plain(st.lf.r) ? { datum: kurzTxt(st.lf.r.datum, 10) ? st.lf.r.datum : null, felder: plain(st.lf.r.felder) ? st.lf.r.felder : {} } : null };
    // Zeilen zum Check (Auffrischen nach einer Änderung im Check, Test [r9-check]) und offene Einkommen aus dem Check wieder mit den neuen Zeilen verbinden
    const zl = TABELLE[p] ? [...$(TABELLE[p]).children] : [], hz = fremdHalt[p] ? fremdHalt[p].zeilen : [];
    const trVon = (o) => (Array.isArray(o) ? (o[1] ? hz : zl)[o[0]] || null : null);
    if (plain(st.tabhh) && kurzTxt(st.tabhh.hh, 20000) && kurzTxt(st.tabhh.alles, 50000)) {
      const x = st.tabhh;
      tabHh[p] = { hh: x.hh, alles: x.alles, pers: Array.isArray(x.pers) ? x.pers : [], zeilen: Array.isArray(x.zeilen) ? x.zeilen.filter(plain).map((z) => ({ tr: trVon(z.o), rolle: z.rolle, gruppe: z.gruppe, ganz: z.ganz, teile: Array.isArray(z.teile) ? z.teile : [] })) : null };
    }
    if (checkOffen[p] && Array.isArray(st.offen)) {
      const m = felder();
      checkOffen[p] = st.offen.filter((o) => plain(o) && plain(o.o) && kurzTxt(o.text, 1000)).map((o) => {
        const tr = o.o.id == null ? trVon([o.o.z, o.o.h]) : null, el = o.o.id != null ? m.get(o.o.id) : tr && zeilenEl(tr)[o.o.i];
        return el ? { el, wert: kurzTxt(o.wert) ? o.wert : '', text: o.text, person: o.person } : null;
      }).filter(Boolean);
    }
    if (PT_ART[p] && plain(st.ug) && (st.ug.erwachsene == null || Array.isArray(st.ug.erwachsene)) && (st.ug.kinder == null || Array.isArray(st.ug.kinder))) {
      ungeprSetzen(PT_ART[p], st.ug);
      if (st.ugOk === true && $(p + '-ungepr-ok')) $(p + '-ungepr-ok').checked = true;
    }
    sec.dataset.offen = '1'; // Formular gleich offen (sonst erst nach der Wahl „selbst eingeben“ bzw. dem Einlesen, App: briefOeffnen)
    // Noch nicht bestätigte Werte aus dem Brief: wieder „erkannt – bitte prüfen“ (Hinweis, „Werte stimmen“, Ergebnis gesperrt); ohne Zeile aus dem Brief
    if (sec.querySelector('.pp-erkannt')) erkMarke(p, new Set((Array.isArray(t.u) ? t.u : []).filter((id) => kurzTxt(id, 60))), {});
    if (PT_ART[p]) rfAnsicht(p);
    const tag = p === 'bs' && plain(t.f) && Array.isArray(t.f['bs-art-tag']) && $('bs-art-tag'); if (tag) tag.dispatchEvent(new Event('input', { bubbles: true }));
  }
  // Nicht lesbar (K2): nur der betroffene Teil wird beiseitegelegt (rest = was lesbar ist und weiter gilt), ein früher gesicherter Stand bleibt dabei
  // erhalten (App: defekt), und über der Prüfung steht, dass die Werte fehlen.
  function pruefDefekt(text, rest, teile) {
    for (const p of teile || PT) {
      const f = $(ERK[p][1]); if (!f || $(p + '-defekt')) continue;
      f.insertAdjacentElement('beforebegin', h('p', { class: 'warn pp-defekt', id: p + '-defekt', role: 'note', 'data-t': 'pb.defekt', text: tA('pb.defekt', 'Die gespeicherten Eingaben zu diesem Brief ließen sich nicht lesen. Eine Kopie ist gesichert. Bitte die Werte neu eintragen oder den Brief noch einmal einlesen.') }));
    }
    const S = window.PruefpaketSpeicher; if (!S) return;
    try { if (S.defekt) S.defekt(String(text)); S.schreiben(rest ? JSON.stringify(rest) : null); } catch (e) { /* Speicher nicht bereit: Stand bleibt unverändert */ }
  }
  function pruefLaden(text) {
    if (text == null || text === '') return;
    let s = null; try { s = JSON.parse(text); } catch (e) { s = null; }
    if (!plain(s) || s.v !== 1) { pruefDefekt(text); return; }
    pruefOffen = false; pruefSperre++;
    const schlecht = PT.filter((p) => s[p] != null && !plain(s[p]));
    const lade = () => {
      allesLeerenKern();
      if (plain(s.n)) {
        const namen = (l) => (Array.isArray(l) ? l.filter((x) => kurzTxt(x, 200)).slice(0, 50) : []);
        eigenNamen = namen(s.n.eigen); kopfNamen = namen(s.n.kopf);
        eigenNr = {}; if (plain(s.n.nr)) for (const p of PT) if (Array.isArray(s.n.nr[p])) eigenNr[p] = namen(s.n.nr[p]);
      }
      const zeige = { bs: zeigeBescheid, ga: zeigeGSA, wg: zeigeWG, kz: zeigeKiZ, pf: () => { zeigePfWer(); zeigePfArt(); zeigePflege(); pfKartenIst(lesePflege()); }, nk: zeigeNK };
      for (const p of PT) {
        if (!plain(s[p]) || schlecht.includes(p)) continue;
        try { teilLaden(p, s[p]); zeige[p](); if (fristNeu[p]) fristNeu[p](); } catch (e) { schlecht.push(p); return false; }
      }
      return true;
    };
    try {
      while (!lade()); // ein Teil nicht lesbar: ohne ihn noch einmal von vorn (höchstens einmal je Teil), nichts Halbes bleibt stehen
      if (schlecht.length) {
        const weg = { v: 1 }, rest = Object.assign({}, s); for (const p of schlecht) { weg[p] = s[p]; delete rest[p]; }
        pruefDefekt(JSON.stringify(weg), PT.some((p) => plain(rest[p])) ? rest : null, schlecht);
      }
    } catch (e) {
      try { allesLeerenKern(); } catch (e2) { /* Anfangsstand */ }
      pruefDefekt(text);
    } finally { pruefSperre--; }
  }
  // App: nach jedem Wechsel des Vorgangs (nach dem Leeren) und beim Start die gespeicherten Eingaben des geöffneten Falls laden
  window.PruefpaketNeuLaden = function () {
    const S = window.PruefpaketSpeicher; if (!S || !S.laden) return;
    pruefOffen = false;
    // K4: Bis der Fall geladen ist (App-Start, Speicher noch nicht bereit), nimmt keine Prüfung Eingaben an; das Laden ersetzte sie sonst
    const zu = (an) => { for (const p of PT) if ($(ERK[p][0])) $(ERK[p][0]).inert = an; };
    zu(true);
    S.laden((text) => {
      try { pruefLaden(text); } finally { pruefBereit = true; zu(false); }
      if (!text && pruefStand()) pruefMerken(); // nichts gespeichert, aber schon etwas eingelesen: jetzt sichern
    });
  };
  for (const p of PT) { const sec = $(ERK[p][0]); if (sec) for (const ev of ['input', 'change', 'click']) sec.addEventListener(ev, pruefMerken); }

  // ---------------- Anderer Brief: Frist nur mit Beleg, Hinweise zu Mahnbescheid und Inkasso ----------------
  // opt.wechseln(art): in der App zur passenden Prüfung wechseln, wenn SoLo die Art des Briefs erkennt
  const ARTNAME = { jc: 'Bescheid vom Jobcenter', sa: 'Bescheid vom Sozialamt', wg: 'Wohngeldbescheid', fk: 'Bescheid über Kinderzuschlag', pk: 'Brief der Pflegekasse', vm: 'Nebenkostenabrechnung' };
  function zeigeAndere(text, opt) {
    const box = (opt && opt.box) || $('an-erg'); if (!box) return;
    box.replaceChildren();
    if (!String(text || '').trim()) return;
    const r = BriefLesen.andere(text);
    // Brief einer privaten Pflegeversicherung auch ohne Kachel „Pflegekasse“ erkannt (gelber Fund Opus 07.12.2026): Hinweis zuerst, keine
    // Monatsfrist und kein Hinweis auf die Jahresfrist (kein Verwaltungsakt, siehe PV_TEXT)
    // Prüfung Opus 10.12.2026: nicht bei Bescheiden einer Behörde, die nur Beiträge zur privaten Pflegeversicherung nennen (z. B. Grundsicherung,
    // Bürgergeld): dort gilt die Monatsfrist des Widerspruchs (§ 84 SGG). Private Versicherer schreiben keine Rechtsbehelfsbelehrung.
    const pvPrivat = typeof BriefLesen.privatPflege === 'function' && BriefLesen.privatPflege(text) && !/Rechtsbehelfsbelehrung|Jobcenter|Sozialamt|Grundsicherung|B\u00fcrgergeld|Sozialhilfe|Wohngeld/i.test(text);
    if (pvPrivat) privatHinweis(box);
    // Bescheid mit Monatsfrist, den SoLo nicht nachrechnet (Rente, Krankenkasse, Pflegekasse …): Ende rechnen und „Frist merken“ anbieten
    // (Prüfung Brief 02.12.2026, G10; Bedienung: Bescheiddatum aus dem eingefügten Text übernehmen)
    const mf = !pvPrivat && r.bescheid && r.fristen.length && /^(Monats|einem Monat|1 Monat)$/i.test(String(r.fristen[0].frist).trim()) && /Widerspruch|Einspruch|Klage/i.test(r.fristen[0].zeile) && !r.mahnbescheid && !r.vollstreckungsbescheid;
    if (mf) { monatsFrist(box, { datum: r.datum, text, zeile: r.fristen[0].zeile, stelle: 'andere' }); r.fristen.shift(); }
    // Frist zuerst und im festen Frist-Muster (.frist, src/template.html „Gestaltungs-System“); Beleg und Prüfhinweis in normaler Größe
    if (r.fristen.length) {
      box.append(h('div', { class: 'frist', role: 'note' },
        h('p', { class: 'frist-wann', text: tA('bp.an.frist', 'Frist im Brief: {frist}', { frist: BriefLesen.fristLesbar(r.fristen[0].frist) }) }),
        h('p', { text: tA('bp.an.zeile', 'So steht es im Brief: „{zeile}“', { zeile: r.fristen[0].zeile }) }),
        h('p', { text: tA('bp.an.pruefen', 'Bitte lies die Frist im Brief selbst nach. Die Texterkennung kann sich irren.') })));
    }
    // Mahnbescheid: Widerspruch am besten binnen 2 Wochen (§ 692 Abs. 1 Nr. 3 ZPO), danach noch, solange kein Vollstreckungsbescheid verfügt ist
    // (§ 694 Abs. 1 ZPO); Vollstreckungsbescheid: Einspruch 2 Wochen, Notfrist (§§ 700, 339 ZPO). Texte übersetzt (src/lang/zusatz, Prüfung Schulden 24.11.2026).
    if (r.mahnbescheid) box.append(h('p', { class: 'frist', role: 'note' }, h('strong', { 'data-t': 'bp.mb.titel', text: tA('bp.mb.titel', 'Das ist wohl ein gerichtlicher Mahnbescheid.') }), ' ', h('span', { 'data-t': 'bp.mb.frist', text: tA('bp.mb.frist', 'Widerspruch am besten innerhalb von 2 Wochen ab Zustellung. Später geht es nur noch, solange das Gericht keinen Vollstreckungsbescheid erlassen hat. Mehr dazu unten.') })));
    if (r.vollstreckungsbescheid) box.append(h('p', { class: 'frist', role: 'note' }, h('strong', { 'data-t': 'bp.vb.titel', text: tA('bp.vb.titel', 'Das ist wohl ein Vollstreckungsbescheid.') }), ' ', h('span', { 'data-t': 'bp.vb.frist', text: tA('bp.vb.frist', 'Einspruch nur innerhalb von 2 Wochen ab Zustellung. Frag sofort eine Schuldnerberatung.') })));
    // Mahnbescheid/Vollstreckungsbescheid: Tag der Zustellung (gelber Umschlag) erfragen, erst der Tipp merkt die Frist
    if ((r.mahnbescheid || r.vollstreckungsbescheid) && window.FristenOrdner) box.append(window.FristenOrdner.knopf((zugang) => ({ art: r.vollstreckungsbescheid ? 'vb' : 'mb', stelle: 'gericht', basis: { zugang }, quelle: 'brief' }), { feld: 'zugang' }));
    if (r.inkasso) box.append(h('p', { class: 'note' }, h('strong', { text: 'Im Brief steht „Inkasso“. ' }), 'Lies unten, was du prüfen solltest.'));
    if (r.fristen.length) {
      if (r.fristen.length > 1) box.append(h('details', {}, h('summary', { text: 'Weitere Fristen im Brief' }), h('ul', {}, r.fristen.slice(1).map((x) => h('li', { text: BriefLesen.fristLesbar(x.frist) + ': „' + x.zeile + '“' })))));
      // Fester Tag im Brief: „Frist merken“ (Widerspruch/Einspruch/Klage, Zahlung oder allgemeine Frist); der Brieftext wird nie gespeichert
      const fz = r.fristen[0], fd = /^(\d{1,2})\.(\d{1,2})\.(20\d{2})$/.exec(fz.frist);
      if (fd && window.FristenOrdner && !r.mahnbescheid && !r.vollstreckungsbescheid) {
        const art = /Widerspruch|Einspruch|Klage/i.test(fz.zeile) ? 'wid' : /zahl|überweis|Betrag/i.test(fz.zeile) ? 'zahl' : 'frist';
        box.append(window.FristenOrdner.knopf(() => ({ art, bis: `${fd[3]}-${fd[2].padStart(2, '0')}-${fd[1].padStart(2, '0')}`, quelle: 'brief' })));
      }
    } else if (!mf) {
      box.append(h('p', {}, h('strong', { text: 'Keine Frist gefunden.' }), ' Das heißt nicht, dass es keine gibt. Suche im Brief nach „bis zum“, „innerhalb von“ oder „binnen“. Im Zweifel frag eine Beratungsstelle.'));
      if (!pvPrivat && r.bescheid && BriefLesen.ohneBelehrung && BriefLesen.ohneBelehrung(text)) box.append(rbFehlt());
    }
    if (r.art && ARTNAME[r.art] && opt && opt.wechseln) box.append(h('p', {}, 'Das sieht aus wie: ' + ARTNAME[r.art] + '. ', h('button', { type: 'button', class: 'btn ghost', text: 'Diesen Brief genauer prüfen', onclick: () => opt.wechseln(r.art) })));
    box.append(h('p', { class: 'small muted rb-satz', 'data-t': 'rb.satz', text: rbSatz() })); // unter jedem Prüfergebnis, immer derselbe Satz
  }
  window.PruefpaketAndere = { zeige: zeigeAndere };
  // Monatsfrist eines Bescheids: Datum des Bescheids (aus dem Brief vorgeschlagen, erst bestätigen), dann Ende (4. Tag nach dem Datum + 1 Monat,
  // Wochenende/Feiertag → nächster Werktag; § 37 Abs. 2 SGB X, § 64 SGG, § 122 Abs. 2 AO, § 108 AO) und „Frist merken“. Rechnung: erweiterungen/fristen.js.
  // opt: { datum, text, zeile, stelle: 'andere'|'pk'|'fk', einspruch: true (Kindergeld) }
  let mfNr = 0;
  function monatsFrist(box, opt) {
    // Private Pflegeversicherung: kein Verwaltungsakt, keine Monatsfrist (PV_TEXT; § 54 Abs. 5 SGG, BSG B 3 P 8/22 R)
    if (!opt.einspruch && typeof BriefLesen !== 'undefined' && BriefLesen.privatPflege && BriefLesen.privatPflege(opt.text || '')) { const k = h('div', { class: 'pp-mf' }); privatHinweis(k); box.append(k); return k; }
    const nr = ++mfNr, id = 'pp-mf-datum' + nr, zeile = String(opt.zeile || '');
    // Widerspruchsbescheid (Überschrift oben im Brief, BriefLesen.unterart): Für jede Stelle gibt es dagegen nur die Klage, keinen neuen Widerspruch
    // (§ 78 Abs. 1, § 87 Abs. 1 und 2 SGG: ein Monat nach Bekanntgabe des Widerspruchsbescheids; Verwaltungsgericht: § 74 VwGO;
    // gesetze-im-internet.de, Abruf 05.12.2026). Verkaufsprüfung Pflege 05.12.2026, Fund 1: Pflegekasse und „Andere Stelle“ zeigten „Widerspruch bis …“.
    // Nachprüfung Fable PR #377 (ernst): Einspruchsentscheidung unabhängig vom Weg erkennen (auch „Anderer Brief“, Finanzamt), sonst wurde sie
    // über /Einspruch/ als Einspruch gespeichert. Widerspruchsbescheid nur, wenn es keine Einspruchsentscheidung ist.
    const unterartText = typeof BriefLesen !== 'undefined' && BriefLesen.unterart ? BriefLesen.unterart(opt.text || '') : null;
    // Kindergeld-Weg (opt.einspruch): meist Einspruch (AO); beim Kindergeld nach dem BKGG Widerspruch und Sozialgericht (§ 15 BKGG) – dann das Wort
    // aus der Rechtsbehelfsbelehrung des Briefs (Nachprüfung Fable PR #377, Punkt 7). rb: Zeile mit der Frist, sonst der ganze Brieftext.
    const rb = zeile || (opt.einspruch ? String(opt.text || '') : '');
    const bkgg = !!opt.einspruch && /Widerspruch/i.test(rb) && !/Einspruch(?!sentscheidung)/i.test(rb);
    const wsb = (!opt.einspruch || bkgg) && unterartText !== 'esb' && (opt.wsb === true || unterartText === 'wsb');
    // Einspruchsentscheidung der Familienkasse (Kindergeld, Abgabenordnung): kein neuer Einspruch (§ 348 Nr. 1 AO), nur die Klage beim Finanzgericht,
    // ein Monat nach Bekanntgabe (§ 44 Abs. 1, § 47 Abs. 1 FGO; gesetze-im-internet.de, Abruf 05.12.2026). Offener Einzelpunkt Verkaufsreife Pflege 05.12.2026.
    const esb = (!!opt.einspruch && opt.esb === true) || unterartText === 'esb';
    const ohneRb = typeof BriefLesen !== 'undefined' && BriefLesen.ohneBelehrung ? BriefLesen.ohneBelehrung(opt.text || '') : false;
    // „Einspruchsentscheidung“ ist kein Einspruch; „Klage … Ein Widerspruch ist nicht zulässig“ ist Klage (Nachprüfung Fable PR #377, Test [fri-wort])
    const ohneWid = /Widerspruch (ist )?nicht (zulässig|statthaft)|kein(en)? Widerspruch|Widerspruch findet nicht statt|ohne (ein )?Vorverfahren/i.test(rb);
    const wort = wsb || esb ? 'klage' : bkgg ? 'wid' : opt.einspruch || /Einspruch(?!sentscheidung)/i.test(rb) ? 'ein'
      : /Klage/i.test(rb) && (ohneWid || !/Widerspruch(?!s?bescheid)/i.test(rb)) ? 'klage' : 'wid';
    const feld = h('input', { type: 'date', id, class: opt.datum && !opt.bestaetigt ? 'pp-erkannt' : null });
    if (opt.datum) feld.value = opt.datum;
    const aus = h('div', { 'aria-live': 'polite' });
    let ok = !opt.datum || opt.bestaetigt === true;
    // Pflegekasse: Datum oben und Datum im Schreiben (pf-datum) gleich halten (Prozesstest 13.12.2026, Fund 2)
    const syncPf = () => { const z = opt.stelle === 'pk' && $('pf-datum'); if (!z || z.value === feld.value) return; z.value = feld.value; if (ok) z.classList.remove('pp-erkannt'); pfVorbei(); };
    const zeigen = () => {
      aus.replaceChildren();
      const d = feld.value;
      syncPf();
      if (!isoGut(d)) { aus.append(h('p', { class: 'small muted', text: tA('bp.mf.leer', 'Trag das Datum des Bescheids ein. Dann zeigt SoLo, bis wann die Frist läuft.') })); return; }
      if (!ok) { aus.append(datumFrage(d, () => { ok = true; feld.classList.remove('pp-erkannt'); if (opt.stelle === 'pk' && $('pf-datum') && $('pf-datum').value === d) $('pf-datum').classList.remove('pp-erkannt'); zeigen(); const z = aus.querySelector('.frist-wann'); if (z) { z.setAttribute('tabindex', '-1'); z.focus(); } })); return; }
      if (d > heute()) { aus.append(h('p', { class: 'warn', role: 'note', text: tA('bp.datum.zukunft', 'Dieses Datum liegt in der Zukunft. Bitte vergleiche es mit dem Brief und trag das richtige Datum ein.') })); return; }
      const f = Fristen.widerspruch({ datum: d });
      if (f.fristende < heute()) { aus.append(h('p', { class: 'warn', role: 'note', text: tA('bp.mf.vorbei', 'Nach dieser Rechnung ist die Frist am {datum} abgelaufen. Kam der Brief später an oder fehlt die Rechtsbehelfsbelehrung, kann es noch gehen. Frag schnell eine Beratungsstelle.', { datum: de(f.fristende) }) })); return; }
      // Das Wort im Kopf wird mit „Frist merken“ gespeichert (Art ein/klageein/klagebe/klage/wid; Prüfrunde 6 F1, Test [fri-wort])
      const kopf = { wid: ['bp.wid.bis', 'Widerspruch bis {datum}'], ein: ['bp.ein.bis', 'Einspruch bis {datum}'], klage: ['bp.klage.bis', 'Klage bis {datum}'] }[wort];
      aus.append(h('div', { class: 'frist', role: 'note' },
        h('p', { class: 'frist-wann', text: tA(kopf[0], kopf[1], { datum: de(f.fristende) }) }),
        wsb ? h('p', { class: 'pp-wsb', text: tA('bp.wsb.t', WSB_TEXT) }) : null,
        esb ? h('p', { class: 'pp-esb', text: tA('bp.esb.t', ESB_TEXT) }) : null,
        h('p', { text: tA('bp.mf.t', MF_TEXT) }),
        h('p', { class: 'small', text: tA('bp.mf.frueher', MF_FRUEHER) }),
        wsb ? h('p', { class: 'pp-wsb-hilfe', text: tA('bp.wsb.hilfe', WSB_HILFE) }) : null,
        esb ? h('p', { class: 'pp-esb-hilfe', text: tA('bp.esb.hilfe', ESB_HILFE) }) : null,
        ohneRb ? rbFehlt() : null));
      if (window.FristenOrdner) aus.append(window.FristenOrdner.knopf(() => ({ art: esb || (wort === 'klage' && /Einspruchsentscheidung/i.test(rb)) ? 'klageein' : wsb || (wort === 'klage' && /Widerspruchsbescheid/i.test(rb)) ? 'klage' : wort === 'klage' ? 'klagebe' : wort, stelle: opt.stelle === 'pk' ? 'pk' : opt.stelle === 'fk' ? 'fk' : 'andere', basis: { datum: feld.value }, quelle: 'brief' })));
    };
    feld.addEventListener('input', () => { ok = true; feld.classList.remove('pp-erkannt'); zeigen(); });
    const k = h('div', { class: 'pp-mf' },
      zeile ? h('p', { class: 'small', text: tA('bp.an.zeile', 'So steht es im Brief: „{zeile}“', { zeile }) }) : null,
      h('div', { class: 'field' }, h('label', { for: id, text: tA('bp.datum', 'Datum des Bescheids (steht oben rechts im Brief)') }), feld), aus);
    box.append(k); zeigen();
    // Pflegekasse: Wird das Datum unten im Formular geändert, gilt es auch hier. Sonst standen zwei Fristen da und die alte wurde gemerkt
    // (Prüfrunde 8 F6, 19.12.2026). Nicht bei der Höherstufung: dort ist es das Datum der letzten Begutachtung. Test [pf-r8]
    if (opt.stelle === 'pk' && $('pf-datum')) {
      const z = $('pf-datum'), gleich = () => { if (!k.isConnected) { z.removeEventListener('input', gleich); z.removeEventListener('change', gleich); return; } if (pfArt() === 'hoeher' || feld.value === z.value) return; feld.value = z.value; ok = true; feld.classList.remove('pp-erkannt'); zeigen(); };
      z.addEventListener('input', gleich); z.addEventListener('change', gleich);
    }
    return k;
  }
  window.PruefpaketFrist = { monat: monatsFrist, privat: privatHinweis };
  if ($('an-lesen')) $('an-lesen').addEventListener('click', () => zeigeAndere($('an-text').value));
  if ($('an-pfaendung') && !$('v-pfaendung')) $('an-pfaendung').hidden = true; // den Pfändungsrechner gibt es nur in der App

  if ($('fr-datum')) for (const id of ['fr-datum', 'fr-zugang', 'er-leistung', 'er-ende']) $(id).addEventListener('input', zeigeFristen); // nur in der Vorschau
  // Spaltennamen an jede Zelle hängen (für die Blockansicht auf schmalen Bildschirmen); Tabellen entstehen bei jeder Eingabe neu
  function beschrifte() {
    for (const t of document.querySelectorAll('section[id^="p-"] .tablewrap table')) {
      const k = [...t.querySelectorAll('thead th')].map((x) => x.textContent);
      for (const tr of t.querySelectorAll('tbody tr')) [...tr.children].forEach((td, i) => { if (k[i] && td.getAttribute('data-l') !== k[i]) td.setAttribute('data-l', k[i]); });
    }
  }
  // Nur die Prüfungs-Abschnitte beobachten (nicht den Rest der App) und Änderungen gebündelt verarbeiten
  let geplant = false;
  const mo = new MutationObserver(() => { if (!geplant) { geplant = true; setTimeout(() => { geplant = false; beschrifte(); }, 0); } });
  document.querySelectorAll('section[id^="p-"]').forEach((s) => mo.observe(s, { childList: true, subtree: true }));
  beschrifte();
  // ---------------- Einfache Sprache (nur in der App, nur Deutsch; Schalter in den Einstellungen) ----------------
  // Wörterbuch src/lang/einfach/brief/brief.json, im Paket als BRIEF_EINFACH (scripts/build.js). Schlüssel = deutscher Standardtext,
  // {1} {2} … = Werte aus dem Programm. Ersetzt werden nur sichtbare Texte (Textknoten, placeholder, aria-label) unter der Wurzel,
  // nie Eingaben, nie textarea (Schreiben an Ämter bleiben förmlich), nie Elemente mit data-t (übersetzt die App). Ausschalten stellt alles zurück.
  const EIN = typeof BRIEF_EINFACH !== 'undefined' && BRIEF_EINFACH && BRIEF_EINFACH.texte ? BRIEF_EINFACH.texte : null;
  // Sie-Ebene (nur SoLo Pflege & Rente, src/lang/sie/brief/brief.json als BRIEF_SIE): gleiche Technik, Schlüssel = deutscher Du-Text
  // (Standard oder Einfache Sprache). Wirkt immer, wenn vorhanden (die festen Texte von „Brief prüfen“ sind in jeder App-Sprache deutsch).
  const SIE = typeof BRIEF_SIE !== 'undefined' && BRIEF_SIE && BRIEF_SIE.texte ? BRIEF_SIE.texte : null;
  const einNorm = (x) => String(x).replace(/\s+/g, ' ').trim();
  // Wörterbuch → Ersetzungsfunktion (genau, mit Platzhaltern, bekannte ganze Sätze in zusammengesetzten Texten)
  function woerterbuch(W) {
    const genau = new Map(), muster = [], teile = [];
    if (W) for (const [k, v] of Object.entries(W)) {
      if (v === '=' || typeof v !== 'string') continue;
      if (/\{\d+\}/.test(k)) {
        const nr = [], quelle = k.split(/(\{\d+\})/).map((t) => { const m = /^\{(\d+)\}$/.exec(t); if (m) { nr.push(m[1]); return '(.+?)'; } return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('');
        muster.push({ re: new RegExp('^' + quelle + '$'), nr, v });
      } else { genau.set(k, v); if (k.split(' ').length >= 3) teile.push([k, v]); }
    }
    teile.sort((x, y) => y[0].length - x[0].length);
    return function (roh) {
      const n = einNorm(roh); if (!n) return null;
      if (genau.has(n)) return genau.get(n);
      for (const m of muster) { const x = m.re.exec(n); if (x) return m.v.replace(/\{(\d+)\}/g, (y, i) => (m.nr.indexOf(i) >= 0 ? x[m.nr.indexOf(i) + 1] : y)); }
      // zusammengesetzte Texte (z. B. „Kein Grund gefunden. “ + Frist): bekannte ganze Sätze darin ersetzen
      let r = n; for (const [k, v] of teile) if (r.indexOf(k) >= 0) r = r.split(k).join(v);
      return r !== n ? r : null;
    };
  }
  const einWort = woerterbuch(EIN), sieWort = woerterbuch(SIE);
  // Erst Einfache Sprache (wenn an), dann Sie-Form (Pflege-Variante); null = nichts zu ersetzen
  function einText(roh) {
    const e = einAn ? einWort(roh) : null;
    const s = SIE ? sieWort(e != null ? e : roh) : null;
    return s != null ? s : e;
  }
  let einAn = false, einMo = null, einKopf = false;
  const einStand = new Map(); // Knoten oder [Element, Attribut] → { orig, ein }
  const einAus = (el) => !el || el.closest('textarea, script, style, [data-t], [contenteditable="true"], .pp-hk-q'); // .pp-hk-q: Zeile aus dem Brief, bleibt wie im Brief
  function einKnoten(n) {
    if (n.nodeType === 3) {
      if (einAus(n.parentElement)) return;
      const alt = einStand.get(n); if (alt && n.nodeValue === alt.ein) return;
      const e = einText(n.nodeValue); if (e == null) return;
      const m = /^(\s*)[\s\S]*?(\s*)$/.exec(n.nodeValue), neu = m[1] + e + m[2];
      einStand.set(n, { orig: n.nodeValue, ein: neu }); n.nodeValue = neu;
      if (n.parentElement.closest('th')) einKopf = true; // Spaltenkopf geändert: Beschriftung der Zellen (data-l) neu setzen
      return;
    }
    if (n.nodeType !== 1 || einAus(n)) return;
    for (const el of [n, ...n.querySelectorAll('[placeholder], [aria-label]')]) for (const a of ['placeholder', 'aria-label']) {
      if (!el.hasAttribute(a) || einAus(el)) continue;
      const key = el, schl = a + '@'; const st = (einStand.get(key) || {})[schl];
      if (st && el.getAttribute(a) === st.ein) continue;
      const e = einText(el.getAttribute(a)); if (e == null) continue;
      const o = einStand.get(key) || {}; o[schl] = { orig: el.getAttribute(a), ein: e }; einStand.set(key, o); el.setAttribute(a, e);
    }
    const w = document.createTreeWalker(n, 4); for (let t = w.nextNode(); t; t = w.nextNode()) einKnoten(t);
  }
  function einZurueck() {
    for (const [k, v] of einStand) {
      if (k.nodeType === 3) { if (k.nodeValue === v.ein) k.nodeValue = v.orig; continue; }
      for (const schl of Object.keys(v)) { const a = schl.slice(0, -1); if (k.getAttribute(a) === v[schl].ein) k.setAttribute(a, v[schl].orig); }
    }
    einStand.clear();
  }
  let einWurzel = null;
  function einSetze(an, wurzel) {
    an = !!an && !!EIN && !!wurzel;
    if (einMo && an === einAn && (!wurzel || wurzel === einWurzel)) return; // nichts geändert (applyLang ruft bei jedem Sprachwechsel): kein neuer Durchlauf
    if (einMo) { einMo.disconnect(); einMo = null; }
    einZurueck(); einAn = an;
    if (wurzel) einWurzel = wurzel;
    if (!an && !(SIE && einWurzel)) return;
    wurzel = wurzel || einWurzel;
    einKnoten(wurzel); beschrifte();
    einMo = new MutationObserver((liste) => { for (const r of liste) { if (r.type === 'characterData') einKnoten(r.target); else if (r.type === 'attributes') einKnoten(r.target); else r.addedNodes.forEach(einKnoten); } if (einAn || einKopf) { einKopf = false; beschrifte(); } });
    einMo.observe(wurzel, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label'] });
  }
  window.PruefpaketEinfach = { setze: einSetze, text: (x) => (einAn || SIE ? einText(x) || x : x), aktiv: () => einAn, sie: () => !!SIE };
  if ($('li-demo')) {
    $('li-demo').addEventListener('click', () => zeigeLizenz(DEMO_LIZENZ));
    $('li-datei').addEventListener('change', async (e) => { const f = e.target.files && e.target.files[0]; if (f) zeigeLizenz(await f.text()); });
  }
})();
