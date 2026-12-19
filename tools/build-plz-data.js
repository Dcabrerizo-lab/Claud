// Erzeugt content/plz-data.json aus den amtlichen Quellen in content/quellen/roh/:
//  - geonames-DE.zip  (GeoNames, CC BY 4.0): PLZ -> Ort, Bundesland, Kreis mit amtlichem Kreisschlüssel
//  - wogv-anlage.html (Wohngeldverordnung, Anlage): Mietenstufen der Gemeinden ab 10.000 Einwohnern und der Kreise
// Umfang: PLZ -> Bundesland bundesweit; Kreis, Mietenstufe und (über den Kreisschlüssel) Behörden nur für Bayern.
// Format: siehe src/plz.js. Aufruf: node tools/build-plz-data.js (bricht ab, wenn eine Zuordnung nicht eindeutig ist)
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const RAW = path.join(ROOT, 'content', 'quellen', 'roh');
// Mietenstufen ab 1.1.2027 (Wohngeldreform, BR-Drs. 738/26, roh/wogv-2027.txt): Das Skript ruft sich dafür selbst mit WOGV_TXT und PLZ_OUT auf
// und speichert nur die Unterschiede als stufen27 (Format siehe src/plz.js).
const WOGV_TXT = process.env.WOGV_TXT || '';
const OUT = process.env.PLZ_OUT || path.join(ROOT, 'content', 'plz-data.json');
const abruf = JSON.parse(fs.readFileSync(path.join(ROOT, 'content', 'quellen', 'abruf.json'), 'utf8'));
const abgerufen = (f) => (abruf.find((e) => e.datei === f) || {}).abgerufen || '';

const BL = [['BW', 'Baden-Württemberg'], ['BY', 'Bayern'], ['BE', 'Berlin'], ['BB', 'Brandenburg'], ['HB', 'Bremen'], ['HH', 'Hamburg'], ['HE', 'Hessen'], ['MV', 'Mecklenburg-Vorpommern'], ['NI', 'Niedersachsen'], ['NW', 'Nordrhein-Westfalen'], ['RP', 'Rheinland-Pfalz'], ['SL', 'Saarland'], ['SN', 'Sachsen'], ['ST', 'Sachsen-Anhalt'], ['SH', 'Schleswig-Holstein'], ['TH', 'Thüringen']];
const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7 };

// ---------- GeoNames ----------
const geo = execFileSync('unzip', ['-p', path.join(RAW, 'geonames-DE.zip'), 'DE.txt'], { encoding: 'utf8', maxBuffer: 64 << 20 })
  .split('\n').filter(Boolean).map((l) => l.split('\t'))
  .map(([, plz, ort, , bl, , , kreis, ags, , , genau]) => ({ plz, ort, bl, kreis, ags, genau: !!genau }));
if (geo.length < 20000) throw new Error('GeoNames: zu wenige Zeilen');

// Großkunden- und Postfach-PLZ (Firmen, Behörden) aussortieren: Einträge ohne Koordinaten-Genauigkeit, die nach Organisation
// aussehen, und Einträge, deren Bundesland nicht zu den Wohnorten derselben PLZ passt (z. B. eine Münchner Firma unter 20083).
const ORGA = /(^|[\s,(&\/-])(GmbH|mbH|AG|KG|KGaA|OHG|SE|e\.\s?V\.?|eG|e\.G\.|Inc\.|LLP|Ltd\.?|Co\.?|\w*[Vv]ersicherung\w*|\w*[Bb]ank|\w*[Kk]asse|BKK|IKK|AOK|Verlag|Zeitung|Presse|Post|Postbank|\w+amt|Amt für|\w*[Vv]erwaltung\w*|Universität|\w*[Hh]ochschule|\w*[Kk]linik\w*|Krankenhaus|Hospital|\w*[Cc]enter|Service|\w*[Gg]ericht\w*|\w*[Mm]inisterium|Bundes\w+|Agentur|Behörde\w*|Versand\w*|Fernsehen|Rundfunk|Sparkasse|Stadtwerke|Zentrale|ZENTRALE|Verein|Verband|\w*[Kk]ammer|Institut|Stiftung|Gruppe|Group|Holding|Vertrieb|Logistik|Leasing|\w*[Dd]irektion|Abteilung|Dienst\w*|Polizei\w*|Kaserne|Justiz\w*|JVA|Messe|Flughafen|Staatsanwaltschaft|Generalstaatsanwalt|Ordinariat|Generalvikariat|Landeskirche\w*|Diakon\w*|Berufsgenossenschaft|Seniorenzentrum|Rechenzentr\w*|Niederlassung|Filiale|Fabrik|Werk|Kraftwerk|Studio|Rathaus|Magistrat|Landrat|Senatsverwaltung|Regierungspräsidium|Präsidium|Landkreis \w+ \w+|Stadt \w+ \w+)(?=$|[\s,.)&\/-])/;
const wohnBL = {};
geo.forEach((g) => { if (g.genau) (wohnBL[g.plz] = wohnBL[g.plz] || new Set()).add(g.bl); });
const geoAlle = geo.length;
const geoWohn = geo.filter((g) => g.genau || (!ORGA.test(g.ort) && (!wohnBL[g.plz] || wohnBL[g.plz].has(g.bl))));
geo.length = 0; geo.push(...geoWohn);
console.log(`GeoNames: ${geoAlle} Einträge, davon ${geoAlle - geo.length} Firmen-/Behörden-PLZ aussortiert`);

// ---------- Wohngeldverordnung, Anlage ----------
// Quelle: gesetze-im-internet.de (wogv-anlage.html); fehlt sie, die Fassung von buzer.de (gleicher Verordnungstext)
const WOGV_DATEI = fs.existsSync(path.join(RAW, 'wogv-anlage.html')) ? 'wogv-anlage.html' : 'wogv-buzer.html';
// Andere Schreibweisen der Anlage ab 1.1.2027 (sorbische Doppelnamen, „St.“, Zusätze) auf die Namen bei GeoNames gebracht
const NAMEN_27 = [[/^(Lübbenau\/Spreewald) \/ .*?(, Stadt)?(?=\t)/, '$1, Stadt'], [/^([^\t/]+?)\s*\/\s*[^\t]*[^\x00-\x7FäöüÄÖÜß][^\t]*(?=\t)/, '$1, Stadt'], [/^Spremberg\/Grodk/, 'Spremberg'], [/^(Hoyerswerda) \/ [^\t]*/, '$1, Stadt'], [/^(Kamenz) \/ [^\t]*/, '$1, Stadt'],
  [/^St\. /, 'Sankt '], [/^Rüsselsheim am Main/, 'Rüsselsheim'], [/^Müllheim im Markgräflerland/, 'Müllheim'], [/^Frankenberg\/Sa\./, 'Frankenberg/Sachsen'], [/^Oldenburg \(Oldenburg\)(?=\t)/, 'Oldenburg']];
function wogvText() {
  if (WOGV_TXT) {
    const text = fs.readFileSync(WOGV_TXT, 'utf8').split('\n').map((l) => (/\t/.test(l) ? NAMEN_27.reduce((x, [a, b]) => x.replace(a, b), l) : l)).join('\n');
    return { lines: text.split('\n').map((l) => l.trim()).filter((l) => l && l[0] !== '#'), stand: text.match(/Mietenstufen der Gemeinden nach Ländern ab dem ([0-9]+\. \S+ \d{4})/)[1] };
  }
  const html = fs.readFileSync(path.join(RAW, WOGV_DATEI), 'utf8');
  const text = html.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/g, '').replace(/<\/(tr|p|div|h\d|li)>/g, '\n')
    .replace(/<\/t[dh]>/g, '\t').replace(/<[^>]+>/g, '').replace(/&nbsp;| /g, ' ')
    .replace(/&(auml|ouml|uuml|Auml|Ouml|Uuml|szlig);/g, (m, e) => ({ auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß' })[e])
    .replace(/&amp;/g, '&').replace(/&#(\d+);/g, (m, n) => String.fromCharCode(n));
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const stand = (text.replace(/\s+/g, ' ').match(/Mietenstufen der Gemeinden nach Ländern ab ([0-9]+\. \S+ \d{4})/) || [])[1];
  if (!stand) throw new Error('WoGV: Überschrift mit Stichtag nicht gefunden');
  return { lines: lines.map((l) => l.replace(/^(Land:\s*[A-Za-zÄÖÜäöüß-]+?)(Gemeinde\s*\tMietenstufe)$/, '$1\n$2')).join('\n').split('\n').map((l) => l.trim()), stand };
}
function wogvBayern() {
  const { lines, stand } = wogvText();
  const a = lines.findIndex((l) => /^Land:\s*Bayern$/.test(l));
  const b = lines.findIndex((l, i) => i > a && /^Land:/.test(l));
  if (a < 0 || b < 0) throw new Error('WoGV: Abschnitt Bayern nicht gefunden');
  const rows = { gemeinden: [], kreise: [] };
  let mode = null;
  lines.slice(a + 1, b).forEach((l) => {
    const [name, st] = l.split('\t').map((x) => x.trim());
    if (name === 'Gemeinde' || name === 'Gemeinde ') { mode = 'gemeinden'; return; }
    if (name === 'Kreis') { mode = 'kreise'; return; }
    if (!mode || !ROMAN[st]) throw new Error('WoGV: unerwartete Zeile: ' + l);
    rows[mode].push({ name, stufe: ROMAN[st] });
  });
  return { stand: stand.replace(/^1\. Januar /, '1.1.'), ...rows };
}
const W = wogvBayern();
if (W.gemeinden.length !== (WOGV_TXT ? 230 : 233) || W.kreise.length !== 71) throw new Error(`WoGV: erwartet 233 (2027: 230) Gemeinden und 71 Kreise, gefunden ${W.gemeinden.length}/${W.kreise.length}`);

// ---------- Namen abgleichen ----------
// Schlüssel aus Buchstaben ohne Füllwörter: "Landsberg a. Lech, Stadt" und "Landsberg am Lech" -> "landsberglech"
const FILL = new Set(['a', 'am', 'an', 'd', 'der', 'den', 'i', 'im', 'in', 'b', 'bei', 'stadt', 'markt', 'landkreis', 'kreisfreie', 'große', 'kreisstadt']);
const key = (s) => String(s).toLowerCase().replace(/ß/g, 'ss').split(/[^a-zäöü]+/).filter((w) => w && !FILL.has(w)).join('');

const BY = geo.filter((g) => g.bl === 'BY');
const kreisName = {}; BY.forEach((g) => { kreisName[g.ags] = g.kreis; });
const kreisAGS = Object.keys(kreisName).sort();
if (kreisAGS.length !== 96) throw new Error('GeoNames: erwartet 96 bayerische Kreise, gefunden ' + kreisAGS.length);
const istKreisfrei = (ags) => Number(ags.slice(3)) < 70;

// Amtliche Kreisnamen (GeoNames schreibt teils englisch oder ohne "Landkreis")
const KREIS_ALIAS = { '09564': 'Nürnberg', '09471': 'Bamberg', '09177': 'Erding', '09182': 'Miesbach', '09185': 'Neuburg-Schrobenhausen', '09172': 'Berchtesgadener Land', '09574': 'Nürnberger Land', '09762': 'Kaufbeuren', '09575': 'Neustadt/Aisch-Bad Windsheim', '09374': 'Neustadt a. d. Waldnaab', '09776': 'Lindau (Bodensee)' };
const amtlich = (ags) => {
  const n = KREIS_ALIAS[ags] || kreisName[ags].replace(/^(Landkreis|Kreisfreie Stadt) /, '');
  return (istKreisfrei(ags) ? 'Stadt ' : 'Landkreis ') + n;
};

// WoGV-Kreise -> Kreisschlüssel (nur Landkreise)
const kreisStufe = {};
const kreisOffen = [];
W.kreise.forEach((k) => {
  const hits = kreisAGS.filter((a) => !istKreisfrei(a) && key(amtlich(a)) === key(k.name.replace(/OPf\.$/, 'Oberpfalz')));
  if (hits.length !== 1) { kreisOffen.push(k.name + ' -> ' + (hits.join(',') || 'kein Treffer')); return; }
  kreisStufe[hits[0]] = k.stufe;
});
if (kreisOffen.length) {
  console.error('WoGV-Kreise nicht eindeutig:\n  ' + kreisOffen.join('\n  ') + '\nLandkreise ohne Stufe: ' +
    kreisAGS.filter((a) => !istKreisfrei(a) && !kreisStufe[a]).map((a) => a + ' ' + amtlich(a)).join(', '));
  process.exit(1);
}
if (Object.keys(kreisStufe).length !== 71) throw new Error('Nicht alle Landkreise haben eine Mietenstufe');

// WoGV-Gemeinden -> (Kreisschlüssel, GeoNames-Ortsname). Mehrdeutige Namen sind über den Kreis festgelegt.
const GEMEINDE_ALIAS = {
  'Altdorf, Markt': ['09274', 'Altdorf'],
  'Altdorf bei Nürnberg, Stadt': ['09574', 'Altdorf'],
  'Taufkirchen': ['09184', 'Taufkirchen'],
  'Taufkirchen (Vils)': ['09177', 'Taufkirchen (Vils)'],
  'Alzenau i. Ufr., Stadt': ['09671', 'Alzenau in Unterfranken'],
  'Weilheim i. OB, Stadt': ['09190', 'Weilheim in Oberbayern'],
  'Weißenburg i. Bayern, Stadt': ['09577', 'Weißenburg in Bayern'],
  'Immenstadt i. Allgäu, Stadt': ['09780', 'Immenstadt im Allgäu'],
  'Lindenberg i. Allgäu, Stadt': ['09776', 'Lindenberg im Allgäu'],
  'Kempten (Allgäu), Stadt': ['09763', 'Kempten'],
  'Lindau (Bodensee), Stadt': ['09776', 'Lindau (Bodensee)'],
  'Krumbach (Schwaben), Stadt': ['09774', 'Krumbach'],
  'Lauingen (Donau), Stadt': ['09773', 'Lauingen (Donau)'],
  'Rothenburg ob der Tauber, Stadt': ['09571', 'Rothenburg ob der Tauber'],
  'Neustadt bei Coburg, Stadt': ['09473', 'Neustadt bei Coburg'],
  'Neustadt an der Aisch, Stadt': ['09575', 'Neustadt an der Aisch'],
  'Neustadt an der Donau, Stadt': ['09273', 'Neustadt an der Donau'],
  'Kirchheim bei München': ['09184', 'Kirchheim bei München'],
  'Garching bei München, Stadt': ['09184', 'Garching bei München'],
  'Grafing bei München, Stadt': ['09175', 'Grafing bei München'],
  'Neufahrn bei Freising': ['09178', 'Neufahrn bei Freising'],
  'Markt Indersdorf, Markt': ['09174', 'Markt Indersdorf'],
  'Markt Schwaben, Markt': ['09175', 'Markt Schwaben'],
  'München': ['09162', 'München'],
  'Nürnberg, Stadt': ['09564', 'Nürnberg'],
  // gleichnamige Orte in anderen Kreisen: gemeint ist die Gemeinde ab 10.000 Einwohnern
  'Amberg, Stadt': ['09361', 'Amberg'],
  'Eching': ['09178', 'Eching'],
  'Holzkirchen, Markt': ['09182', 'Holzkirchen'],
  // abweichende Schreibweise bei GeoNames
  'Moosburg an der Isar, Stadt': ['09178', 'Moosburg'],
  'Stein, Stadt': ['09573', 'Stein bei Nürnberg'],
  'Vilshofen a. d. Donau, Stadt': ['09275', 'Vilshofen'],
  'Weiden i. d. Oberpfalz, Stadt': ['09363', 'Weiden'],
  'Höhenkirchen-Siegertsbrunn': ['09184', 'Höhenkirchen-Siegertsbrunn'],
  // Schreibweisen der Anlage ab 1.1.2027
  'Alzenau, Stadt': ['09671', 'Alzenau in Unterfranken'],
  'Eching, Landkreis Freising': ['09178', 'Eching'],
  'Neumarkt i. d. OPf., Große Kreisstadt': ['09373', 'Neumarkt in der Oberpfalz'],
  'Weiden i. d. OPf., Stadt': ['09363', 'Weiden'],
  'Weißenburg i. Bay., Große Kreisstadt': ['09577', 'Weißenburg in Bayern']
};
const ortKey = (s) => key(String(s).split(/[,(]/)[0]);
// Anlage ab 2027 schreibt anders („b. München“, „Landeshauptstadt“, „Große Kreisstadt“): Alias und Vergleich über den bereinigten Namen
const ohneTitel = (s) => String(s).replace(/,\s*(Landeshauptstadt|Universitätsstadt|Große Kreisstadt|Hochschulstadt|Kurstadt)\b.*$/i, '');
const ALIAS_KEY = {}; Object.keys(GEMEINDE_ALIAS).forEach((n) => { ALIAS_KEY[key(n)] = GEMEINDE_ALIAS[n]; });
const gemeinden = []; // { name, stufe, ags, orte: [GeoNames-Schreibweisen] }
const offen = [];
W.gemeinden.forEach((g) => {
  let ags, orte;
  const alias = GEMEINDE_ALIAS[g.name] || (WOGV_TXT ? ALIAS_KEY[key(ohneTitel(g.name))] : null);
  if (alias) {
    const [a, ort] = alias;
    ags = a;
    orte = [...new Set(BY.filter((x) => x.ags === a && key(x.ort) === key(ort)).map((x) => x.ort))];
    if (!orte.length) { offen.push(g.name + ' (Alias ohne Treffer: ' + ort + ' in ' + a + ')'); return; }
  } else {
    const hits = BY.filter((x) => key(x.ort) === key(ohneTitel(g.name)));
    const kreiseTreffer = [...new Set(hits.map((x) => x.ags))];
    if (kreiseTreffer.length !== 1) { offen.push(g.name + ' -> ' + ([...new Set(hits.map((x) => x.ags + '|' + x.ort))].join('; ') || 'kein Treffer')); return; }
    ags = kreiseTreffer[0];
    orte = [...new Set(hits.map((x) => x.ort))];
  }
  gemeinden.push({ name: g.name, stufe: g.stufe, ags, orte });
});
if (offen.length) { console.error('Nicht eindeutig zugeordnet:\n  ' + offen.join('\n  ')); process.exit(1); }

// Kreisfreie Städte: Stufe aus der Gemeindeliste
kreisAGS.filter(istKreisfrei).forEach((a) => {
  const g = gemeinden.find((x) => x.ags === a);
  if (!g) throw new Error('Keine Mietenstufe für kreisfreie Stadt ' + amtlich(a));
  kreisStufe[a] = g.stufe;
});

// ---------- Übrige Länder: Mietenstufe und Kreis automatisch, nur eindeutige Zuordnungen ----------
// Regel: Ein Ort bekommt die Stufe einer Gemeinde der Verordnung nur, wenn der Name im Land genau einer Gemeinde entspricht und
// alle GeoNames-Treffer dieses Namens in einem Kreis liegen; sonst die Stufe seines Kreises (Gemeinden unter 10.000 Einwohnern
// richten sich nach dem Kreis). Nicht eindeutige Gemeindenamen: Orte mit diesem Namen bekommen KEINE Stufe (die App rechnet dann
// vorsichtig und fragt nach). Kreise ohne Treffer in der Verordnung: keine Stufe.
const LAND_NAME = Object.fromEntries(BL.map((b) => [b[0], b[1]]));
function wogvLand(code) {
  const { lines } = wogvText();
  const kopf = (l) => /^Land:\s*/.test(l);
  let a, b;
  if (code === 'BW') { // Baden-Württemberg steht ohne Überschrift vor Bayern
    b = lines.findIndex((l) => /^Land:\s*Bayern$/.test(l));
    a = lines.findIndex((l) => /\t(I|II|III|IV|V|VI|VII)$/.test(l)) - 1;
  } else {
    a = lines.findIndex((l) => new RegExp('^Land:\\s*' + LAND_NAME[code].replace(/-/g, '\\-') + '$').test(l));
    b = lines.findIndex((l, i) => i > a && kopf(l));
    if (b < 0) b = lines.findIndex((l, i) => i > a && /^(Fußnote|Zum Seitenanfang|Anlage|Impressum)/.test(l));
    if (b < 0) b = lines.length;
  }
  if (a < 0) throw new Error('WoGV: Abschnitt ' + code + ' nicht gefunden');
  const rows = { gemeinden: [], kreise: [] };
  let mode = 'gemeinden';
  lines.slice(a + 1, b).forEach((l) => {
    const [name, st] = l.split('\t').map((x) => x.trim());
    if (name === 'Gemeinde') { mode = 'gemeinden'; return; }
    if (name === 'Kreis') { mode = 'kreise'; return; }
    if (!ROMAN[st]) return; // Fließtext am Ende des Abschnitts
    rows[mode].push({ name, stufe: ROMAN[st] });
  });
  return rows;
}
// Gemeinden, deren Name in der Verordnung anders geschrieben ist als bei GeoNames, die dort nur mit ihren Ortsteilen stehen oder deren Namen
// es im Land mehrfach gibt (Fable-Rechtsprüfung 19.12.2026, Fund F2: bis dahin bekamen sie die Stufe des Kreises, z. B. Bad Homburg IV statt
// VI/VII). Anfang des Namens in der Verordnung (längster Treffer), Kreisschlüssel, Orte bei GeoNames. Test [plz-fest].
const ORTE_FEST = {
  BW: [
    ['Ehingen', '08425', 'Ehingen an der Donau'],
    ['Malsch', '08215', 'Malsch'],
    ['Phillipsburg', '08215', 'Philippsburg'],
    ['St. Georgen', '08326', 'Sankt Georgen im Schwarzwald'],
    ['Weingarten, Baden', '08215', 'Weingarten'],
    ['Weingarten (Baden)', '08215', 'Weingarten'],
    ['Weingarten, Stadt', '08436', 'Weingarten'],
    ['Bad Wildbad', '08235', 'Bad Wildbad im Schwarzwald']
  ],
  BB: [
    ['Ahrensfelde', '12060', 'Ahrensfelde|Blumberg|Eiche|Lindenberg|Mehrow'],
    ['Bad Belzig', '12069', 'Belzig|Hagelberg'],
    ['Bernau', '12060', 'Bernau|Börnicke|Lobetal|Schönow'],
    ['Blankenfelde-Mahlow', '12072', 'Blankenfelde|Mahlow|Dahlewitz|Groß Kienitz|Jühnsdorf'],
    ['Hoppegarten', '12064', 'Dahlwitz-Hoppegarten|Hönow|Münchehofe'],
    ['Lübben/', '12061', 'Lübben (Spreewald)'], ['Lübben (', '12061', 'Lübben (Spreewald)'],
    ['Mittenwalde', '12061', 'Mittenwalde'],
    ['Mühlenbecker Land', '12065', 'Mühlenbeck|Schönfließ|Schildow|Zühlsdorf'],
    ['Panketal', '12060', 'Zepernick|Schwanebeck'],
    ['Schönwalde-Glien', '12063', 'Schönwalde|Schönwalde-Glien|Paaren im Glien|Pausin|Perwenitz|Wansdorf|Grünefeld'],
    ['Schorfheide', '12060', 'Finowfurt|Altenhof|Groß Schönebeck (Schorfheide)|Eichhorst|Schluft|Klandorf|Böhmerheide'],
    ['Nauen', '12063', 'Nauen|Berge|Bergerdamm|Börnicke|Groß Behnitz|Kienberg|Klein Behnitz|Lietzow|Markee|Ribbeck|Schwanebeck|Tietzow|Wachow'],
    ['Wandlitz', '12060', 'Wandlitz|Basdorf|Klosterfelde|Lanke|Prenden|Schönerlinde|Schönwalde|Stolzenhagen|Zerpenschleuse'],
    ['Werder', '12069', 'Werder (Havel)|Glindow|Phöben|Töplitz|Plötzin|Derwitz|Kemnitz']
  ],
  HE: [
    ['Arolsen', '06635', 'Bad Arolsen'],
    ['Bad Homburg', '06434', 'Bad Homburg vor der Höhe'],
    ['Flörsheim', '06436', 'Flörsheim'],
    ['Hattersheim', '06436', 'Hattersheim'],
    ['Homberg (Efze)', '06634', 'Homberg (Efze)'],
    ['Moerlenbach', '06431', 'Mörlenbach'],
    ['Mühlheim', '06438', 'Mühlheim'],
    ['Oberzent', '06437', 'Beerfelden|Hesseneck|Rothenberg|Sensbachtal'],
    ['Rosbach', '06440', 'Rosbach vor der Höhe|Rosbach vor der Höhe Nieder-Rosbach|Rosbach vor der Höhe Ober-Rosbach|Rosbach vor der Höhe Rodheim vor der Höhe']
  ],
  MV: [
    ['Boizenburg', '13076', 'Boizenburg']
  ],
  NI: [
    ['Achim', '03361', 'Achim'],
    ['Bad Fallingbostel', '03358', 'Fallingbostel'],
    ['Bergen, Stadt', '03351', 'Bergen'],
    ['Burgdorf', '03241', 'Burgdorf'],
    ['Emsbueren', '03454', 'Emsbüren'],
    ['Geestland', '03352', 'Langen|Bad Bederkesa|Drangstedt|Elmlohe|Flögeln|Köhlen|Kührstedt|Lintig|Ringstedt'],
    ['Hann. Münden', '03159', 'Hannoversch Münden'],
    ['Südheide', '03351', 'Hermannsburg|Unterlüß'],
    ['Winsen (Aller)', '03351', 'Winsen (Aller)'],
    ['Winsen (Luhe)', '03353', 'Winsen (Luhe)'],
    ['Wurster Nordseeküste', '03352', 'Nordholz|Cappel|Dorum|Midlum|Misselwarden|Mulsum|Padingbüttel|Wremen']
  ],
  NW: [
    ['Emmerich', '05154', 'Emmerich'],
    ['Fröndenberg', '05978', 'Fröndenberg']
  ],
  SL: [
    ['Dillingen', '10044', 'Dillingen'],
    ['Neunkirchen', '10043', 'Neunkirchen/Saar']
  ],
  SN: [
    ['Aue-Bad Schlema', '14521', 'Aue|Schlema'],
    ['Auerbach/Vogtl.', '14523', 'Auerbach/Vogtland'],
    ['Ebersbach-Neugersdorf', '14626', 'Ebersbach/Sachsen|Neugersdorf'],
    ['Lichtenstein', '14524', 'Lichtenstein/Sachsen'],
    ['Neustadt i. Sa.', '14628', 'Neustadt in Sachsen|Hohwald'],
    ['Oelsnitz/Vogtl', '14523', 'Oelsnitz'],
    ['Oelsnitz/Erzgeb.', '14521', 'Oelsnitz/Erzgebirge'],
    ['Reichenbach/Vogtl.', '14523', 'Reichenbach/Vogtland'],
    ['Schwarzenberg', '14521', 'Schwarzenberg/Erzgebirge'],
    ['Stollberg', '14521', 'Stollberg/Erzgebirge'],
    ['Weißwasser', '14626', 'Weißwasser']
  ],
  ST: [
    ['Eisleben', '15087', 'Lutherstadt Eisleben|Bischofrode|Burgsdorf|Hedersleben|Osterhausen|Polleben|Rothenschirmbach|Schmalzerode|Unterrißdorf|Volkstedt|Wolferode'],
    ['Hohe Börde', '15083', 'Ackendorf|Bebertal|Eichenbarleben|Groß Santersleben|Hermsdorf|Hohenwarsleben|Irxleben|Niederndodeleben|Nordgermersleben|Ochtmersleben|Rottmersleben|Schackensleben|Wellen'],
    ['Muldestausee', '15082', 'Burgkemnitz|Friedersdorf|Gossa|Gröbern|Krina|Mühlbeck|Muldenstein|Plodda|Pouch|Rösa|Schlaitz|Schwemsal'],
    ['Oberharz am Brocken', '15085', 'Elbingerode|Benneckenstein|Hasselfelde|Elend|Königshütte|Rübeland|Sorge|Stiege|Tanne|Trautenstein'],
    ['Oebisfelde', '15083', 'Oebisfelde|Weferlingen|Bösdorf|Döhren|Eickendorf|Eschenrode|Etingen|Everingen|Hödingen|Hörsingen|Kathendorf|Rätzlingen|Schwanefeld|Seggerde|Siestedt|Walbeck'],
    ['Salzatal', '15088', 'Beesenstedt|Bennstedt|Fienstedt|Höhnstedt|Kloschwitz|Lieskau|Salzmünde|Schochwitz|Zappendorf'],
    ['Sandersdorf', '15082', 'Sandersdorf|Sandersdorf Sandersdorf|Brehna|Glebitzsch|Petersroda|Ramsin|Renneritz|Roitzsch|Zscherndorf|Heideloh'],
    ['Südliches Anhalt', '15082', 'Cösitz|Edderitz|Fraßdorf|Glauzig|Görzig|Gröbzig|Großbadegast|Hinsdorf|Libehna|Maasdorf|Meilendorf|Piethen|Prosigk|Quellendorf|Radegast|Reinsdorf|Reupzig|Riesdorf|Scheuder|Schortewitz|Trebbichau an der Fuhne|Weißandt-Gölzau|Wieskau|Zehbitz'],
    ['Wanzleben', '15083', 'Wanzleben|Klein Wanzleben|Bottmersdorf|Domersleben|Dreileben|Eggenstedt|Groß Rodensleben|Hohendodeleben|Klein Rodensleben|Remkersleben|Seehausen'],
    ['Wittenberg', '15091', 'Lutherstadt Wittenberg|Boßdorf|Kropstädt|Mochau|Nudersdorf|Schmilkendorf|Straach'],
    ['Zerbst', '15082', 'Zerbst']
  ],
  SH: [
    ['Quickborn', '01056', 'Quickborn'],
    ['Schenefeld', '01056', 'Schenefeld'],
    ['Sylt', '01054', 'Westerland|Sylt-Ost|Rantum']
  ],
  TH: [
    ['Bad Frankenhausen', '16065', 'Bad Frankenhausen|Esperstedt'],
    ['Bleicherode', '16062', 'Bleicherode'],
    ['Leinefelde-Worbis', '16061', 'Leinefelde|Worbis|Breitenbach|Breitenholz|Kallmerode|Kaltohmfeld|Kirchohmfeld|Wintzingerode'],
    ['Zeulenroda', '16076', 'Zeulenroda|Triebes|Silberfeld|Zadelsdorf']
  ]
};
// „Inseln ohne Festlandanschluss“: gemeinsame Mietenstufe am Ende der Anlage (2023 und ab 2027: V). Sylt (Bahndamm) und Nordstrand gehören nicht
// dazu; Hallig Langeneß (25863, Lorendamm) steht nicht fest und bekommt keine Stufe.
const INSELN = { 26757: 'NI', 26571: 'NI', 26548: 'NI', 26579: 'NI', 26465: 'NI', 26474: 'NI', 26486: 'NI', 27498: 'SH', 25938: 'SH', 25946: 'SH', 25849: 'SH', 25859: 'SH', 25869: 'SH', 18565: 'MV' };
function inselStufe() {
  const { lines } = wogvText(), i = lines.findIndex((l) => /^Inseln ohne Festlandanschluss/.test(l));
  const st = i < 0 ? null : ROMAN[(lines[i].split('\t')[1] || lines[i + 1] || '').trim()];
  if (!st) throw new Error('WoGV: Stufe der Inseln nicht gefunden');
  return st;
}
const INSEL = inselStufe();
const KEY_K = (s) => key(String(s).replace(/\b(Kreis|Region|Städteregion|Regionalverband|Stadtkreis|Landkreis)\b/gi, ''));
const andere = { kreise: [], plz: {}, bericht: [] };
BL.map((b) => b[0]).filter((c) => c !== 'BY').forEach((code) => {
  const W2 = wogvLand(code);
  const G = geo.filter((g) => g.bl === code && /^\d{5}$/.test(g.ags || ''));
  const kName = {}; G.forEach((g) => { kName[g.ags] = g.kreis; });
  // Kreise: Name der Verordnung -> Kreisschlüssel (genau ein Treffer)
  // GeoNames schreibt die Kreise uneinheitlich. Kreisfreie Städte erkennbar an „Kreisfreie Stadt“, „Stadtkreis“, „, Stadt“ u. ä.;
  // Landkreise an „Landkreis“, „Kreis“, „Region“ oder der Endung „-kreis“. Kreisfreie Städte nie mit einem Landkreis gleichsetzen
  // (Beispiel: Landkreis Leipzig hat Stufe I, die Stadt Leipzig Stufe II).
  const KREISFREI = (n) => /(Kreisfreie Stadt|kreisfreie Stadt|Stadtkreis|, Stadt\b|^Stadt\s|Freie und Hansestadt)/.test(n);
  const LANDKREIS = (n) => /^(Landkreis|Kreis\s|Region\s|Städteregion\s|Regionalverband\s)|kreis$|kreis\s|Kreis\s/i.test(n) && !KREISFREI(n);
  const wogvKreisKeys = new Set(W2.kreise.map((k) => KEY_K(k.name)));
  const kStufe = {}; let kOffen = 0;
  W2.kreise.forEach((k) => {
    const hits = Object.keys(kName).filter((a) => !KREISFREI(kName[a]) && KEY_K(kName[a]) === KEY_K(k.name));
    if (hits.length === 1) kStufe[hits[0]] = k.stufe; else kOffen++;
  });
  // Gemeinden: Name -> Orte (eindeutig im Land, alle Treffer in einem Kreis)
  const wKeys = {}; W2.gemeinden.forEach((g) => { const k = ortKey(g.name); (wKeys[k] = wKeys[k] || []).push(g); });
  const ortStufe = {}, gesperrt = new Set(); let gOffen = 0;
  const gemProKreis = {};
  W2.gemeinden.forEach((g) => {
    const f = (ORTE_FEST[code] || []).filter((x) => g.name.indexOf(x[0]) === 0).sort((x, y) => y[0].length - x[0].length)[0];
    if (!f) return;
    const orte = f[2].split('|').filter((o) => G.some((x) => x.ags === f[1] && x.ort === o));
    if (!orte.length) { if (g.name !== 'Bleicherode, Stadt') throw new Error('ORTE_FEST ohne Treffer: ' + g.name); }
    if (process.env.ZEIGE_OFFEN) console.log('fest', code, g.name, g.stufe, '->', orte.join(', '));
    orte.forEach((o) => { ortStufe[f[1] + '|' + ortKey(o)] = g.stufe; });
    (gemProKreis[f[1]] = gemProKreis[f[1]] || []).push([g.name, g.stufe]);
    const k = ortKey(g.name); wKeys[k] = wKeys[k].filter((x) => x !== g); if (!wKeys[k].length) delete wKeys[k];
  });
  Object.keys(wKeys).forEach((k) => {
    const hits = G.filter((g) => ortKey(g.ort) === k);
    const kreiseT = [...new Set(hits.map((g) => g.ags))];
    if (wKeys[k].length !== 1 || kreiseT.length !== 1) { gOffen++; gesperrt.add(k); if (process.env.ZEIGE_OFFEN) console.log('offen', code, wKeys[k].map((g) => g.name).join(' + '), kreiseT.map((a) => kName[a]).join(' | ')); return; }
    ortStufe[kreiseT[0] + '|' + k] = wKeys[k][0].stufe;
    (gemProKreis[kreiseT[0]] = gemProKreis[kreiseT[0]] || []).push([wKeys[k][0].name, wKeys[k][0].stufe]);
  });
  // Kreisfreie Städte: Der ganze Kreis ist eine Gemeinde, alle Orte (auch Stadtteile) haben die Stufe der Stadt.
  // Erkennung: Kreisname = genau eine Gemeinde der Verordnung, der Kreis selbst steht nicht in der Kreisliste.
  const stadtStufe = {};
  Object.keys(kName).forEach((ags) => {
    if (kStufe[ags]) return;
    const n = kName[ags];
    if (!KREISFREI(n) && (LANDKREIS(n) || wogvKreisKeys.has(KEY_K(n)))) return; // ein Landkreis ohne Treffer bleibt ohne Stufe
    const k = ortKey(String(kName[ags]).replace(/^(Kreisfreie Stadt|Stadtkreis|Stadt)\s+/, ''));
    if (wKeys[k] && wKeys[k].length === 1) stadtStufe[ags] = wKeys[k][0].stufe;
  });
  // Stadtstaaten: eine Gemeinde für alle Orte des Landes (Berlin, Hamburg); Bremen: Bremen und Bremerhaven über den Kreis
  const einheit = (code === 'BE' || code === 'HH') && W2.gemeinden.length >= 1 ? W2.gemeinden[0].stufe : null;
  Object.keys(kName).sort().forEach((ags) => {
    andere.kreise.push({ n: kName[ags].replace(/^Kreisfreie Stadt /, 'Stadt '), ags, g: (gemProKreis[ags] || []).sort((p, q) => p[0].localeCompare(q[0], 'de')) });
  });
  let mitStufe = 0, ohne = 0;
  G.forEach((g) => {
    const k = ortKey(g.ort);
    const eigen = ortStufe[g.ags + '|' + k];
    const insel = INSELN[g.plz] === code;
    const stufe = g.plz === '25863' ? null : insel ? INSEL : einheit || stadtStufe[g.ags] || eigen || (gesperrt.has(k) ? null : kStufe[g.ags]) || null;
    if (stufe) mitStufe++; else ohne++;
    (andere.plz[g.plz] = andere.plz[g.plz] || []).push({ ort: g.ort, ags: g.ags, stufe, eigen: insel || eigen || einheit || stadtStufe[g.ags] ? 1 : 0, bl: BL.findIndex((b) => b[0] === code) });
  });
  andere.bericht.push(`${code}: ${W2.gemeinden.length} Gemeinden/${W2.kreise.length} Kreise in der Verordnung, ${gOffen} Gemeindenamen und ${kOffen} Kreise nicht eindeutig; Orte mit Stufe ${mitStufe}, ohne ${ohne}`);
});
console.log('Übrige Länder:\n  ' + andere.bericht.join('\n  '));

// ---------- Ausgabe im Format von src/plz.js ----------
const kreise = kreisAGS.map((a) => ({
  n: amtlich(a), ags: a,
  g: gemeinden.filter((x) => x.ags === a).map((x) => [x.name, x.stufe]).sort((p, q) => p[0].localeCompare(q[0], 'de'))
}));
andere.kreise.forEach((k) => kreise.push(k));
const kIdx = {}; kreise.forEach((k, i) => { kIdx[k.ags] = i; });
const gemStufe = {}; gemeinden.forEach((x) => x.orte.forEach((o) => { gemStufe[x.ags + '|' + o] = x.stufe; }));

const plz = {};
geo.forEach((g) => {
  const bl = BL.findIndex((b) => b[0] === g.bl);
  if (bl < 0 || !/^\d{5}$/.test(g.plz)) return;
  const list = (plz[g.plz] = plz[g.plz] || []);
  if (g.bl === 'BY') {
    const eigen = gemStufe[g.ags + '|' + g.ort];
    const e = [g.ort, kIdx[g.ags], eigen || kreisStufe[g.ags], eigen || istKreisfrei(g.ags) ? 1 : 0, bl];
    if (!list.some((x) => x[0] === e[0] && x[1] === e[1])) list.push(e);
  }
});
Object.keys(andere.plz).forEach((p) => {
  const list = (plz[p] = plz[p] || []);
  andere.plz[p].forEach((e) => {
    const x = [e.ort, kIdx[e.ags], e.stufe, e.eigen, e.bl];
    if (!list.some((y) => y[0] === x[0] && y[1] === x[1])) list.push(x);
  });
});

const data = {
  stand: {
    wogv: 'Anlage zur Wohngeldverordnung, Mietenstufen ab ' + W.stand,
    geonames: 'GeoNames (CC BY 4.0), abgerufen ' + abgerufen('geonames-DE.zip').slice(0, 10),
    umfang: 'Kreis und Mietenstufe bundesweit; Bayern geprüft, übrige Länder automatisch und nur bei eindeutiger Zuordnung'
  },
  bl: BL.map((b) => b[0]), blNamen: BL.map((b) => b[1]),
  kreise, plz
};
// Mietenstufen ab 1.1.2027: nur die Unterschiede. plz: { PLZ: [[Nummer des Eintrags, Stufe, eigen], …] }, kreise: { Nummer des Kreises: Gemeindeliste }
if (!WOGV_TXT) {
  const tmp = path.join(require('os').tmpdir(), 'plz-27-' + process.pid + '.json');
  execFileSync(process.execPath, [__filename], { env: { ...process.env, WOGV_TXT: path.join(RAW, 'wogv-2027.txt'), PLZ_OUT: tmp }, stdio: 'ignore' });
  const neu = JSON.parse(fs.readFileSync(tmp, 'utf8')); fs.unlinkSync(tmp);
  const s27 = { plz: {}, kreise: {} };
  if (Object.keys(neu.plz).length !== Object.keys(plz).length || neu.kreise.length !== kreise.length) throw new Error('2027: andere PLZ oder Kreise');
  Object.keys(plz).forEach((p) => plz[p].forEach((e, i) => {
    const n = neu.plz[p][i];
    if (n[0] !== e[0] || n[1] !== e[1]) throw new Error('2027: andere Reihenfolge bei ' + p);
    if (n[2] !== e[2] || n[3] !== e[3]) (s27.plz[p] = s27.plz[p] || []).push([i, n[2], n[3]]);
  }));
  kreise.forEach((k, i) => { if (JSON.stringify(k.g) !== JSON.stringify(neu.kreise[i].g)) s27.kreise[i] = neu.kreise[i].g; });
  data.stand.wogv27 = neu.stand.wogv; 
  data.stufen27 = s27;
}
fs.writeFileSync(OUT, JSON.stringify(data));
const nBY = Object.values(plz).filter((l) => l.some((e) => e[4] === 1)).length;
console.log(`plz-data.json: ${Object.keys(plz).length} PLZ (Bayern ${nBY}), ${kreise.length} Kreise, ${gemeinden.length} Gemeinden mit eigener Mietenstufe, ${(fs.statSync(OUT).size / 1024).toFixed(0)} KB`);
