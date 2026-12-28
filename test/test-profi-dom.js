// Bescheid-Prüfung: Privat- und Profiansicht (Entscheidung David 02.12.2026, § 2 RDG; Beratungsstellen nach § 8 RDG).
// 1. Ohne Profi-Lizenz (alle Fassungen): keine Bewertung („zu deinen Lasten“, „Fehler“, „zu wenig“), keine Begründung im Widerspruch,
//    sondern neutrale Liste der Abweichungen, Liste für die Beratung, „Beratungsstelle finden“ und ein fristwahrender Widerspruch.
//    Regex über alle 13 Sprachen (Texte der Privatansicht und angezeigtes Ergebnis).
// 2. Mit gültiger Testlizenz (eigenes Schlüsselpaar nur im Test, test/profi-testlizenz.js) und Beratungsmodus: volle Auswertung wie bisher.
// 3. Abgelaufene, fremd signierte und Demo-Lizenz → Privatansicht. Beratungsmodus aus → Privatansicht. Gespeicherte Lizenz beim Start.
'use strict';
const { JSDOM } = require('jsdom');
const fs = require('fs'), path = require('path');
const { testLizenzen, alsCode, webcrypto } = require('./profi-testlizenz.js');
const I18N = require('../dist/i18n.js');
const ROH = fs.readFileSync(path.join(__dirname, '..', 'dist', 'sozialleistungslotse.html'), 'utf8');
let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FAIL ' + name + (info !== undefined ? ' -> ' + JSON.stringify(info).slice(0, 400) : '')); } };
const warte = (ms) => new Promise((r) => setTimeout(r, ms || 0));
async function bis(fn, ms) { const ende = Date.now() + (ms || 3000); while (Date.now() < ende) { if (fn()) return true; await warte(20); } return !!fn(); }

// Wörter, die in der Privatansicht nicht vorkommen dürfen (Bewertung eines konkreten Bescheids), je Sprache
const VERBOTEN = {
  de: /zu deinen Lasten|zu Ihren Lasten|Fehler|falsch berechnet|zu wenig|zu niedrig|zu viel|zu hoch|Vermutlich|rechtswidrig|Erfolgsaussicht|steht (dir|Ihnen) zu|strittig|nicht umlagefähig|darf .{0,40}gekürzt|entfällt|muss(te)? .{0,40}(neu berechnet|auszahlen)/i,
  einfach: /zu deinen Lasten|zu Ihren Lasten|Fehler|falsch berechnet|zu wenig|zu niedrig|zu viel|zu hoch|rechtswidrig|strittig/i,
  en: /disadvantage|error|mistake|wrong|too little|too low/i,
  tr: /aleyhine|hata|yanlış|eksik hesap/i,
  ar: /على حسابك|خطأ|خاطئ|أقل من اللازم/,
  ru: /не в твою пользу|ошибк|неправильн|слишком мало/i,
  uk: /не на твою користь|помилк|неправильн|замало/i,
  pl: /niekorzyść|błąd|błędn|za mało/i,
  ro: /defavoarea|greșeal|greșit|prea puțin/i,
  fr: /désavantage|erreur|faux|fausse|trop peu/i,
  fa: /به ضرر|اشتباه|غلط|کمتر از حد/,
  'fa-AF': /به ضرر|اشتباه|غلط|کمتر از حد/,
  ps: /په زیان|تېروتنه|غلط/,
  so: /khasaar|qalad|khalad/i
};
const PRIVAT_SCHLUESSEL = Object.keys(I18N.de).filter((k) => /^pb\./.test(k)).concat(['bp.jc.was']);
const EINFACH = require('../src/lang/einfach/zusatz.json');
// Sie-Ebene (src/lang/sie/*.json): eigene Fassungen derselben Texte, mit denselben Regeln
const SIE = {}; for (const f of fs.readdirSync(path.join(__dirname, '..', 'src', 'lang', 'sie')).filter((x) => x.endsWith('.json'))) SIE[f.replace('.json', '')] = require('../src/lang/sie/' + f);

function starte(html, mem) {
  const errors = [];
  mem = Object.assign({ 'lotse.ack': '1' }, mem || {});
  const dom = new JSDOM('<!doctype html><html><head><meta charset="utf-8"></head><body>' + html + '</body></html>', {
    runScripts: 'dangerously', pretendToBeVisual: true, url: 'https://solo.test/#start',
    beforeParse(w) {
      w.__SOLO_TEST__ = true; w.HTMLElement.prototype.scrollIntoView = function () {}; w.scrollTo = function () {};
      Object.defineProperty(w, 'localStorage', { value: { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: (k) => { delete mem[k]; } }, configurable: true });
      Object.defineProperty(w, 'crypto', { value: webcrypto, configurable: true });
      Object.defineProperty(w.navigator, 'languages', { value: ['de-DE'], configurable: true });
      w.addEventListener('error', (e) => errors.push(e.message));
    }
  });
  return { w: dom.window, d: dom.window.document, errors, mem };
}
const klick = (w, el) => el.dispatchEvent(new w.MouseEvent('click', { bubbles: true }));
const tagIso = (t) => new Date(Date.now() + t * 864e5).toISOString().slice(0, 10);

(async () => {
  const T = await testLizenzen();
  const html = T.html(ROH);
  check('[profi] Test-HTML: Demo-Schlüssel durch Testschlüssel ersetzt', html !== ROH && html.includes(T.pub.x));

  // ---------- Texte der Privatansicht in allen Sprachen ----------
  for (const l of Object.keys(I18N)) {
    const schlecht = PRIVAT_SCHLUESSEL.filter((k) => !I18N[l][k] || VERBOTEN[l].test(I18N[l][k]));
    check('Privat-Texte ' + l + ': vorhanden, ohne Bewertungswörter', schlecht.length === 0, schlecht.map((k) => k + ': ' + I18N[l][k]));
  }
  { const schlecht = PRIVAT_SCHLUESSEL.filter((k) => !EINFACH[k] || (EINFACH[k] !== '=' && VERBOTEN.einfach.test(EINFACH[k]))); check('Privat-Texte Einfache Sprache ohne Bewertungswörter', schlecht.length === 0, schlecht); }

  for (const [l, d] of Object.entries(SIE)) {
    const re = VERBOTEN[l] || VERBOTEN.de, schlecht = PRIVAT_SCHLUESSEL.filter((k) => d[k] && (re.test(d[k]) || VERBOTEN.de.test(d[k])));
    check('Privat-Texte Sie-Ebene ' + l + ': ohne Bewertungswörter', schlecht.length === 0, schlecht.map((k) => k + ': ' + d[k]));
  }

  const A = starte(html);
  await warte(50);
  const { w, d } = A, $ = (id) => d.getElementById(id);
  const kachel = (art) => { klick(w, $('goBriefe')); if ($('checkBox') && !$('checkBox').hidden) klick(w, $('briefZurueck')); klick(w, $('brief-' + art)); if ($('elSelbst')) klick(w, $('elSelbst')); };
  const bsPrivat = () => {
    const t = $('bs-erg').textContent;
    return /allgemeinen Rechnung ab/.test(t) && !VERBOTEN.de.test(t);
  };
  try {
    w.__solo.lang('de');
    check('Einstellungen > Für Fachkräfte: Profi-Lizenz einlesen (Datei, Code, Knopf), keine Kaufabwicklung', !!$('profiLizenz') && !!$('plDatei') && !!$('plCode') && !!$('plEinlesen') && $('plEntfernen').hidden && !/kaufen|€/i.test($('profiLizenz').textContent), $('profiLizenz') && $('profiLizenz').textContent);
    check('Ohne Lizenz: Status „Keine Profi-Lizenz eingelesen“, kein Anfrage-Link (Entscheidung David 13.12.2026)', $('plStatus').textContent === I18N.de['pl.keine'] && !$('plKontakt') && !d.querySelector('#profiLizenz a'), $('plStatus').textContent);
    // [pl-sprache] Rückmeldung nach falschem Code, dann Sprache gewechselt bei offener Seite: Meldung in der neuen Sprache, kein deutscher Rest
    // (Fund Zufallsreise 27.12.2026, Startwert 55455: „Keine Profi-Lizenz eingelesen.“ blieb auf Türkisch stehen)
    {
      $('plCode').value = '450'; klick(w, $('plEinlesen')); await warte(150);
      const vorher = $('plStatus').textContent;
      const plDe = Object.keys(I18N.de).filter((k) => /^pl\./.test(k) && I18N.de[k] === vorher);
      w.__solo.lang('tr'); await warte(100);
      const nachher = $('plStatus').textContent;
      check('[pl-sprache] Meldung nach falschem Code folgt dem Sprachwechsel (tr)', plDe.length === 1 && nachher === I18N.tr[plDe[0]] && nachher !== vorher, [vorher, nachher]);
      w.__solo.lang('de'); await warte(100);
      check('[pl-sprache] und zurück auf Deutsch', $('plStatus').textContent === vorher, $('plStatus').textContent);
    }

    // ---------- 1. Privatansicht: Grundsicherungsgeld ----------
    kachel('jc');
    klick(w, $('bs-beispiel'));
    check('Privat: Abweichungen neutral (keine Bewertung, kein „zu deinen Lasten“)', bsPrivat(), $('bs-erg').textContent.slice(0, 400));
    check('Privat: je Stelle Wert im Bescheid und allgemeine Rechnung', $('bs-erg').querySelectorAll('.pb-liste li').length > 0 && /Im Bescheid: .*Allgemeine Rechnung: /.test($('bs-erg').querySelector('.pb-liste li').textContent));
    check('Privat: keine Pillen mit Bewertung, keine Begründungstexte', !$('bs-erg').querySelector('.pill') && !$('bs-erg').querySelector('.abw'));
    check('Privat: Knopf „Beratungsstelle finden“ (Beratungsstellenfinder, extern)', !!$('bs-finden') && /^https:\/\//.test($('bs-finden').href) && $('bs-finden').target === '_blank');
    check('Privat: ohne Beratungsmodus kein Profi-Hinweis', !$('bs-erg').querySelector('.pb-profi'));
    klick(w, $('bs-ber-mach'));
    const liste = $('bs-ber-text').value;
    check('Liste für die Beratung: sichtbar, mit Stellen, ohne Bewertung', !$('bs-ber').hidden && !$('bs-ber-text').hidden && /allgemeinen Rechnung ab:/.test(liste) && /keine Rechtsberatung/.test(liste) && !VERBOTEN.de.test(liste), liste.slice(0, 300));
    $('bs-datum').value = tagIso(-3); $('bs-datum').dispatchEvent(new w.Event('input', { bubbles: true }));
    check('Privat: Frist oben mit „Frist merken“ bleibt', !!$('bs-fristbox').querySelector('.frist-wann'));
    klick(w, $('bs-wid-mach'));
    const wid = $('bs-wid-text').value;
    check('Fristwahrender Widerspruch: förmlich, „Die Begründung reiche ich nach.“, keine Begründung', /Sehr geehrte Damen und Herren/.test(wid) && /hiermit lege ich Widerspruch/.test(wid) && /Die Begründung reiche ich nach\./.test(wid) && !/Begründung:|Insbesondere|zu niedrig|Regelbedarf|nachzuzahlen|in richtiger Höhe|aufzuheben/.test(wid), wid);
    check('Fristwahrender Widerspruch: Hinweis, die Begründung mit einer Beratung zu erarbeiten', $('bs-frist').textContent.includes(I18N.de['pb.wid.t']), $('bs-frist').textContent);

    // Frist nach dem Briefdatum vorbei: Überprüfungsantrag ohne Begründung, kein „wahrt die Frist“
    $('bs-datum').value = tagIso(-60); $('bs-datum').dispatchEvent(new w.Event('input', { bubbles: true }));
    klick(w, $('bs-ue-mach'));
    check('Frist vorbei: Überprüfungsantrag ohne Begründung, Hinweis ohne „wahrt die Frist“', /Antrag auf Überprüfung nach § 44 SGB X/.test($('bs-wid-text').value) && /Die Begründung reiche ich nach\./.test($('bs-wid-text').value) && !/Begründung:|rechtswidrig|nachzuzahlen/.test($('bs-wid-text').value) && $('bs-frist').textContent.includes(I18N.de['pb.ue.t']) && !/wahrt die Frist/.test($('bs-frist').textContent), [$('bs-wid-text').value.slice(0, 400), $('bs-frist').textContent]);
    $('bs-datum').value = tagIso(-3); $('bs-datum').dispatchEvent(new w.Event('input', { bubbles: true }));
    // Alle Sprachen: Ergebnis und Hinweise ohne Bewertungswörter
    for (const l of Object.keys(I18N)) {
      w.__solo.lang(l); klick(w, $('bs-beispiel')); klick(w, $('bs-wid-mach'));
      const t = $('bs-erg').textContent + ' ' + $('bs-frist').textContent;
      check('Privat ' + l + ': Ergebnis ohne Bewertung (Sprache und Deutsch)', !VERBOTEN[l].test(t) && !VERBOTEN.de.test(t) && t.includes(I18N[l]['pb.h']), t.slice(0, 300));
    }
    w.__solo.lang('de');

    // Grundsicherung im Alter, Wohngeld, Kinderzuschlag
    for (const [art, p] of [['sa', 'ga'], ['wg', 'wg'], ['fk', 'kz']]) {
      kachel(art); klick(w, $(p + '-beispiel'));
      const t = $(p + '-erg').textContent;
      check('Privat ' + p + ': neutral, ohne „zu deinen Lasten“/„zu wenig“', !VERBOTEN.de.test(t) && /allgemeinen Rechnung/.test(t), t.slice(0, 300));
      klick(w, $(p + '-wid-mach'));
      check('Privat ' + p + ': Widerspruch ohne Begründung', /Die Begründung reiche ich nach\./.test($(p + '-wid-text').value) && !/Begründung:|Insbesondere|nachzuzahlen|rechtswidrig/.test($(p + '-wid-text').value), $(p + '-wid-text').value.slice(0, 300));
      check('Privat ' + p + ': Hinweis zum Schreiben ohne Bewertung', !VERBOTEN.de.test($(p + '-frist').textContent), $(p + '-frist').textContent);
    }
    // Wohngeld an der 10-€-Grenze (ungerundet 9,70 €): Ergebnis „0,00 € oder 10,00 €“ mit Begründung, nie nur 0 € (Fable-Rechtsprüfung 12.12.2026)
    const wgGrenz = (bescheidWg) => {
      kachel('wg'); klick(w, $('wg-beispiel'));
      const RU = require('../src/rules.js'), M = RU.wgCap(3, 1) + RU.wgHeiz(1);
      let lo = 0, hi = 5000; for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (RU.wgBetrag(1, M, m) > 9.7) lo = m; else hi = m; }
      $('wg-n').value = 1; $('wg-stufe').value = 3; $('wg-kalt').value = 2000;
      const tr = $('wg-mitglieder').children[0]; tr.querySelectorAll('select')[0].value = 'ohne'; tr.querySelectorAll('input')[0].value = 0; tr.querySelectorAll('input')[1].value = Math.round(lo * 100) / 100;
      $('wg-b-miete').value = ''; $('wg-b-eink').value = ''; $('wg-b-wg').value = bescheidWg == null ? '' : bescheidWg;
      $('wg-form').dispatchEvent(new w.Event('input', { bubbles: true }));
      return $('wg-erg').textContent;
    };
    { const t = wgGrenz(null);
      check('[wg-grenz10] Privat ohne Bescheidbetrag: Band „Nach SoLo: 0,00 € oder 10,00 €“, Begründung mit Fundstelle', /Nach SoLo: 0,00 € oder 10,00 € Wohngeld im Monat/.test(t) && /Anlage 3 Nr\. 3 und § 21 Nr\. 1 WoGG/.test(t) && /mal 0 €, mal 10 €/.test(t) && !/Wohngeld 0,00 €\./.test(t), t.slice(0, 500));
      const t2 = wgGrenz(50);
      check('[wg-grenz10] Privat mit abweichendem Bescheid: Liste „Allgemeine Rechnung: 0,00 € oder 10,00 €“ und Begründung', /Allgemeine Rechnung: 0,00 € oder 10,00 €/.test(t2) && /Anlage 3 Nr\. 3/.test(t2) && !VERBOTEN.de.test(t2), t2.slice(0, 600));
      for (const l of ['en', 'ar', 'uk']) {
        w.__solo.lang(l); const t3 = wgGrenz(50);
        check('[wg-grenz10] Privat ' + l + ': Grenz-Hinweis, Zeile und „oder“ übersetzt', t3.includes(I18N[l]['pb.wg.grenz']) && t3.includes(I18N[l]['pb.oder'].replace('{a}', '0,00 €').replace('{b}', '10,00 €')) && !/Knapp an der| oder 10/.test(t3), t3.slice(0, 500));
      }
      w.__solo.lang('de'); wgGrenz(50);
      klick(w, $('wg-ber-mach'));
      check('[wg-grenz10] Liste für die Beratung nennt beide Beträge', /allgemeine Rechnung 0,00 € oder 10,00 €/.test($('wg-ber-text').value), $('wg-ber-text').value.slice(0, 600)); }
    // Nebenkosten: keine „Fehler“-Pillen, Schreiben nur Belegeinsicht
    kachel('vm'); klick(w, $('nk-beispiel'));
    check('Privat Nebenkosten: keine „Fehler“, kein „strittig“, prüfen lassen', !/Fehler|strittig/.test($('nk-erg').textContent) && /prüfen lassen/.test($('nk-erg').textContent), $('nk-erg').textContent.slice(0, 300));
    // Ganze Privatansicht (Befunde, Tabelle, Hinweise): keine rechtliche Einordnung einzelner Posten, keine Aussage zum Ausgang
    { const t = $('nk-erg').textContent.replace(/Nicht geprüft:.*$/, ''), m = t.match(VERBOTEN.de) || t.match(/trägt der Vermieter|keine Betriebskosten|Bewertung/);
      check('Privat Nebenkosten: ganze Ansicht neutral (kein „nicht umlagefähig“, „trägt der Vermieter“, „Bewertung“)', !m && /nicht in der Liste der Betriebskosten/.test(t), m && m[0]); }
    // Verspätete Abrechnung: kein „entfällt die Nachzahlung“, nur die allgemeine Frist
    $('nk-zugang').value = '2027-02-01'; $('nk-form').dispatchEvent(new w.Event('change', { bubbles: true }));
    { const t = $('nk-erg').textContent.replace(/Nicht geprüft:.*$/, ''), m = t.match(VERBOTEN.de) || t.match(/kann der Vermieter .* nicht mehr verlangen/);
      check('Privat Nebenkosten, Abrechnung spät: keine Aussage zum Ausgang', !m && /allgemeine Frist für die Abrechnung endete am 31\.12\.2026/.test(t) && /in der Regel nur bis 01\.02\.2028/.test(t), m ? m[0] : t.slice(0, 500)); }
    klick(w, $('nk-beispiel'));
    check('Privat Nebenkosten: Knopf „Belege beim Vermieter anfordern“', $('nk-ew-mach').textContent === I18N.de['pb.nk.ew.btn']);
    klick(w, $('nk-ew-mach'));
    check('Privat Nebenkosten: Schreiben fordert Belege an, keine Einwendungen mit Gründen', /Einsicht in die Abrechnungsunterlagen/.test($('nk-text').value) && /behalte ich mir ausdrücklich vor/.test($('nk-text').value) && !/folgende Einwendungen|nicht umlagefähig/.test($('nk-text').value), $('nk-text').value);

    // Kinderzuschlag, Frist vorbei: Sonderregel § 11 Abs. 5 BKGG statt „muss … ändern“ und statt der 4-Jahres-Aussage
    kachel('fk'); klick(w, $('kz-beispiel'));
    $('kz-datum').value = tagIso(-60); $('kz-datum').dispatchEvent(new w.Event('input', { bubbles: true }));
    check('Kinderzuschlag, Frist vorbei: Hinweis „nur für die Zukunft“ (§ 11 Abs. 5 BKGG), kein „4 Jahre“', !!$('kz-vorbei-box') && $('kz-vorbei-box').textContent.includes(I18N.de['bp.vb.kiz']) && !$('kz-vorbei-box').textContent.includes(I18N.de['bp.vb.sonst.t']) && !/4 Jahre/.test($('kz-vorbei-box').textContent), $('kz-vorbei-box') && $('kz-vorbei-box').textContent.slice(0, 400));
    $('kz-datum').value = tagIso(-3); $('kz-datum').dispatchEvent(new w.Event('input', { bubbles: true }));
    // Pflege: SoLo bewertet das Gutachten nicht selbst (Überschrift der Liste)
    check('Pflege: Liste heißt „Wo du es anders einschätzt als das Gutachten“', !$('pf-ab-h') || /anders einschätzt/.test($('pf-ab-h').textContent), $('pf-ab-h') && $('pf-ab-h').textContent);

    // ---------- Ohne Lizenz gibt es keinen Beratungsmodus (Entscheidung David 13.12.2026, [ansicht-rs]) ----------
    klick(w, $('beratungBtn')); await warte(10);
    kachel('jc'); klick(w, $('bs-beispiel'));
    check('Ohne Lizenz: Regler bleibt wirkungslos, Privatansicht ohne Werbung für die Profi-Lizenz', w.SoloBeratung.an() === false && bsPrivat() && !$('bs-erg').querySelector('.pb-profi'));

    // ---------- 2. Profiansicht mit gültiger Testlizenz (als Code eingefügt) ----------
    $('plCode').value = alsCode(T.gueltig); klick(w, $('plEinlesen'));
    check('Gültige Lizenz: Status nennt Lizenznehmer und Laufzeit', await bis(() => /Test-Beratungsstelle/.test($('plStatus').textContent) && /31\.12\.2099/.test($('plStatus').textContent)), $('plStatus').textContent);
    check('Gültige Lizenz: gespeichert, Knopf „entfernen“', !!A.mem['lotse.profi'] && !$('plEntfernen').hidden);
    klick(w, $('beratungBtn')); await warte(10); // mit Lizenz: Beratungsmodus einschalten
    check('Profi: volle Auswertung mit Bewertung', await bis(() => /zu deinen Lasten/.test($('bs-erg').textContent) && /Vermutlich .* zu wenig/.test($('bs-erg').textContent)), $('bs-erg').textContent.slice(0, 300));
    check('Profi: Moduswechsel entfernt das fristwahrende Schreiben der Privatansicht', $('bs-wid-text').hidden);
    klick(w, $('bs-wid-mach'));
    check('Profi: Widerspruch mit Begründung', /Begründung: Die Leistungen sind zu niedrig festgesetzt\. Insbesondere/.test($('bs-wid-text').value), $('bs-wid-text').value.slice(0, 500));
    { const t = wgGrenz(null);
      check('[wg-grenz10] Profi ohne Bescheidbetrag: Band „0,00 € oder 10,00 €“ mit Begründung', /Nach SoLo: 0,00 € oder 10,00 € Wohngeld im Monat/.test(t) && /Anlage 3 Nr\. 3 und § 21 Nr\. 1 WoGG/.test(t), t.slice(0, 400));
      const t2 = wgGrenz(0);
      check('[wg-grenz10] Profi, Bescheid 0 €: passt, keine Zusage „zu wenig“, Betrag „0,00 € oder 10,00 €“ in der Tabelle', /Keine Abweichung/.test(t2) && !/zu wenig/.test(t2) && /0,00 € oder 10,00 €/.test(t2), t2.slice(0, 500)); }
    kachel('vm'); klick(w, $('nk-beispiel'));
    check('Profi Nebenkosten: Einwände mit Gründen wie bisher', $('nk-ew-mach').textContent !== I18N.de['pb.nk.ew.btn'] && /Fehler/.test($('nk-erg').textContent));
    // Beratungsmodus aus → Privatansicht, Lizenz bleibt
    klick(w, $('beratungBtn'));
    kachel('jc');
    check('Lizenz, aber Beratungsmodus aus: Privatansicht', await bis(bsPrivat), $('bs-erg').textContent.slice(0, 200));
    check('Lizenz, aber Beratungsmodus aus: Begründung aus dem Schreiben entfernt', $('bs-wid-text').hidden);
    klick(w, $('beratungBtn'));
    check('Beratungsmodus wieder an: Profiansicht', await bis(() => /zu deinen Lasten/.test($('bs-erg').textContent)));

    // ---------- 3. Ungültige Lizenzen → Privatansicht ----------
    for (const [name, liz, text] of [['abgelaufen', T.abgelaufen, /abgelaufen/], ['fremd signiert', T.fremd, /beschädigt oder verändert/], ['Demo-Lizenz', T.demo, /Demo-Lizenz/], ['Unsinn', 'kein json', /keine SoLo-Lizenz/]]) {
      $('plCode').value = liz; klick(w, $('plEinlesen'));
      check('Lizenz ' + name + ': Meldung', await bis(() => text.test($('plStatus').textContent)), $('plStatus').textContent);
    }
    check('Ungültige Lizenz ersetzt keine gültige', /zu deinen Lasten/.test($('bs-erg').textContent));
    klick(w, $('plEntfernen'));
    check('Lizenz entfernt: Privatansicht, Speicher leer', await bis(bsPrivat) && !A.mem['lotse.profi'], $('bs-erg').textContent.slice(0, 200));
    $('plCode').value = T.abgelaufen; klick(w, $('plEinlesen')); await bis(() => /abgelaufen/.test($('plStatus').textContent));
    check('Nur abgelaufene Lizenz: Privatansicht, nichts gespeichert', bsPrivat() && !A.mem['lotse.profi']);
    check('Keine Skriptfehler', A.errors.length === 0, A.errors);
  } catch (e) { check('Ablauf ohne Ausnahme', false, String(e && e.stack)); }

  // ---------- Gespeicherte Lizenz beim Start ----------
  for (const [name, liz, profiErwartet] of [['gültig', T.gueltig, true], ['abgelaufen', T.abgelaufen, false], ['fremd', T.fremd, false]]) {
    const B = starte(html, { 'lotse.beratung': '1', 'lotse.profi': liz });
    await warte(50);
    const $b = (id) => B.d.getElementById(id);
    B.w.__solo.lang('de');
    klick(B.w, $b('goBriefe')); if ($b('checkBox') && !$b('checkBox').hidden) klick(B.w, $b('briefZurueck')); klick(B.w, $b('brief-jc')); if ($b('elSelbst')) klick(B.w, $b('elSelbst'));
    klick(B.w, $b('bs-beispiel'));
    const ok = await bis(() => /zu deinen Lasten/.test($b('bs-erg').textContent) === profiErwartet && $b('bs-erg').textContent.length > 0, 1500);
    check('Start mit gespeicherter Lizenz (' + name + '): ' + (profiErwartet ? 'Profi' : 'Privat'), ok, $b('bs-erg').textContent.slice(0, 200));
  }
  // Ungeänderte App (Demo-Schlüssel): die öffentliche Demo-Lizenz schaltet nichts frei
  {
    const C = starte(ROH, { 'lotse.beratung': '1', 'lotse.profi': fs.readFileSync(path.join(__dirname, '..', 'erweiterungen', 'demo-lizenz.json'), 'utf8') });
    await warte(50);
    const $c = (id) => C.d.getElementById(id);
    C.w.__solo.lang('de');
    klick(C.w, $c('goBriefe')); if ($c('checkBox') && !$c('checkBox').hidden) klick(C.w, $c('briefZurueck')); klick(C.w, $c('brief-jc')); if ($c('elSelbst')) klick(C.w, $c('elSelbst'));
    klick(C.w, $c('bs-beispiel')); await warte(300);
    check('Demo-Lizenz aus dem Repository schaltet die App nicht frei', !/zu deinen Lasten/.test($c('bs-erg').textContent) && /allgemeinen Rechnung/.test($c('bs-erg').textContent), $c('bs-erg').textContent.slice(0, 200));
  }
  console.log(fehler ? `\n${fehler} von ${n} Prüfungen fehlgeschlagen` : `Privat- und Profiansicht: alle ${n} Prüfungen bestanden`);
  process.exit(fehler ? 1 : 0);
})();
