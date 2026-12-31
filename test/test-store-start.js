// Store-Texte der Start-Version (docs/STORE-START.md = Deutsch, docs/STORE-START-SPRACHEN.md = weitere Sprachen):
// alle 13 Sprachen der App (Entscheidung David 02.12.2026), Längengrenzen von Google Play und App Store, angegebene Zeichenzahl stimmt,
// Zahl der Leistungen wie in der App (test/karten.js), Pflichtzeile (Quellen + „keine App einer Behörde“) am Ende,
// keine Zusagen zu ausgeblendeten Bereichen, keine „nur Bayern“-Aussage zu Anschriften, Bescheid-Prüfung vorsichtig formuliert.
// Aufruf: node test/test-store-start.js
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const N = require('./karten.js').length;
const R = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

let fehler = 0, n = 0;
const check = (name, ok, info) => { n++; if (!ok) { fehler++; console.log('FEHLER ' + name + (info !== undefined ? ' – ' + String(info).slice(0, 200) : '')); } };

const SPRACHEN = require(path.join(ROOT, 'scripts', 'build.js')).LANGS; // alle 13 Sprachen der App
const FELDER = [['App-Name', 30], ['Kurzbeschreibung', 80], ['Beschreibung', 4000], ['Neuigkeiten', 500], ['Untertitel', 30], ['Schlüsselwörter', 100], ['Werbetext', 170]];
const QUELLEN = ['gesetze-im-internet.de', 'arbeitsagentur.de', 'familienportal.de', 'bmas.de', 'deutsche-rentenversicherung.de'];

const abschnitte = {};
for (const f of ['docs/STORE-START.md', 'docs/STORE-START-SPRACHEN.md']) {
  R(f).split(/\n## /).slice(1).forEach((a) => { const m = a.match(/^[^\n]*\(`([\w-]+)`\)/); if (m) { check('Sprache ' + m[1] + ' nur einmal', !abschnitte[m[1]]); abschnitte[m[1]] = a; } });
}
check('alle Sprachen der Start-Version vorhanden', SPRACHEN.every((l) => abschnitte[l]), SPRACHEN.filter((l) => !abschnitte[l]).join(', '));
check('keine Sprache zu viel', Object.keys(abschnitte).every((l) => SPRACHEN.includes(l)), Object.keys(abschnitte).join(', '));

// Ausgeblendete Bereiche und überholte Aussagen (Deutsch wörtlich; andere Sprachen über ihre Schlüsselwörter)
const VERBOTEN = {
  de: [/Geld planen|plane dein Geld|Schulden|Pfändung|Haushaltsplan|Haushaltsbuch|Ich ziehe aus|Vorgänge? speicher|Speichere/, /Bayern nennt|nur (in |für )?Bayern|Für Bayern/, /hilft beim Widerspruch|zu deinen Lasten|Fehler im Bescheid/],
  en: [/budget|debt|seizure|Save cases/i, /In Bavaria SoLo names/, /helps with an objection/],
  tr: [/bütçe|borç|haciz/i, /Bavyera'da SoLo yetkili/, /itirazda yardım/],
  ar: [/الميزانية|الديون|حجز/, /في بافاريا يذكر/, /يساعدك في الاعتراض/],
  ru: [/бюджет|долг|арест/i, /В Баварии SoLo называет/, /поможет с возражением/],
  uk: [/бюджет|борг|арешт/i, /У Баварії SoLo називає/, /допоможе із запереченням/],
  pl: [/budżet|\bdług|zadłuż|zajęci/i, /W Bawarii SoLo podaje/, /pomaga w odwołaniu/],
  ro: [/buget|datori|poprir/i, /În Bavaria, SoLo/, /ajută la contestație/],
  fr: [/budget|dette|saisie|opposition/i, /En Bavière, SoLo/, /aide pour le recours/],
  fa: [/بودجه|بدهی|توقیف/, /در بایرن SoLo/, /در اعتراض کمک/],
  'fa-AF': [/بودجه|بدهی|توقیف/, /در بایرن SoLo/, /در اعتراض کمک/],
  ps: [/بودجه|پورونه|بندیز/, /په بایرن کې SoLo/, /په اعتراض کې مرسته/],
  so: [/miisaaniyad|\bdeyn|qabto/i, /Bavaria SoLo wuxuu magacaabaa/, /kaa caawiyaa racfaanka/]
};
// „keine Rechtsberatung“ je Sprache
const RECHT = { de: 'keine Rechtsberatung', en: 'not legal advice', tr: 'hukuki danışmanlık değildir', ar: 'وليس استشارة قانونية', ru: 'не юридическую консультацию', uk: 'не юридичну консультацію', pl: 'nie poradę prawną', ro: 'nu consultanță juridică', fr: 'pas un conseil juridique', fa: 'نه مشاوره حقوقی', 'fa-AF': 'نه مشاوره حقوقی', ps: 'حقوقي مشوره نه ده', so: 'ma aha talo sharci' };
// Name von Paschtu je Sprache (Pflege-Hinweis: kommt in Liste und Hinweis vor, also mindestens zweimal)
const PASCHTU = { de: 'Paschtu', en: 'Pashto', tr: 'Peştuca', ar: 'البشتو', ru: 'пушту', uk: 'пушту', pl: 'paszto', ro: 'paștună', fr: 'pachto', 'fa-AF': 'پشتو', fa: 'پشتو', ps: 'پښتو', so: 'Bashtuu' };
const pflegeFehlt = ['ps', 'so'].filter((l) => !fs.existsSync(path.join(ROOT, 'src', 'lang', 'pflege', l + '.json')));

SPRACHEN.forEach((l) => {
  const a = abschnitte[l]; if (!a) return;
  const feld = {};
  FELDER.forEach(([name, max]) => {
    const m = a.match(new RegExp('### [^\\n]*' + name + '[^\\n]*\\n(?:\\n[^`\\n][^\\n]*\\n)*\\n```\\n([\\s\\S]*?)\\n```\\n\\(([\\d.]+) Zeichen\\)'));
    check(l + ' ' + name + ' vorhanden', !!m);
    if (!m) return;
    const text = m[1], laenge = [...text].length;
    feld[name] = text;
    check(l + ' ' + name + ' höchstens ' + max + ' Zeichen', laenge <= max, laenge);
    check(l + ' ' + name + ': angegebene Zeichenzahl stimmt', Number(m[2].replace(/\./g, '')) === laenge, m[2] + ' statt ' + laenge);
    check(l + ' ' + name + ': kein Markdown', !/\*\*|^#/m.test(text));
  });
  const b = feld.Beschreibung; if (!b) return;
  const alles = Object.values(feld).join('\n');
  check(l + ': Kurzbeschreibung nennt ' + N + ' Leistungen', (feld.Kurzbeschreibung || '').includes(String(N)));
  check(l + ': Beschreibung nennt ' + N + ' Leistungen', b.includes(' ' + N + ' '));
  check(l + ': Werbetext nennt ' + N + ' Leistungen', (feld.Werbetext || '').includes(' ' + N + ' '));
  check(l + ': keine andere Leistungszahl', !/\b(2\d|3[013-9])\b/.test(b.replace(/\b(5|13|2026)\b/g, '')), b.match(/\b(2\d|3[013-9])\b/));
  check(l + ': 13 Sprachen genannt', b.includes('13 ') && !/\b10 (Sprachen|languages)/.test(alles));
  if (pflegeFehlt.length) check(l + ': Pflege-Hinweis zu Paschtu/Somali', (b.match(new RegExp(PASCHTU[l], 'g')) || []).length >= 2);
  else check(l + ': kein veralteter Hinweis „Pflege auf Paschtu/Somali noch deutsch“ (Pflege seit 02.12.2026 in allen 13 Sprachen)', (b.match(new RegExp(PASCHTU[l], 'g')) || []).length === 1, (b.match(new RegExp(PASCHTU[l], 'g')) || []).length);
  check(l + ': „etwa 5 Minuten“', /\b5\b/.test(b));
  check(l + ': Quellenzeile vollständig', QUELLEN.every((q) => b.includes(q)));
  check(l + ': letzte Zeile = Quellen + „keine App einer Behörde“', /\n[^\n]*deutsche-rentenversicherung\.de[^\n]*SoLo[^\n]*$/.test(b));
  check(l + ': „keine Rechtsberatung“', b.includes(RECHT[l]));
  check(l + ': Schlüsselwörter ohne Leerzeichen nach Komma', !/,\s/.test(feld['Schlüsselwörter'] || ''));
  check(l + ': kein Vorlesen mehr (entfernt 08.12.2026)', !/vorles|reads aloud|sesli okur|вслух|вголос|na głos|voce tare|voix haute|بصوت عال|بلند می|لوړ غږ|kor (ayuu u|ugu) akhriy/i.test(alles));
  check(l + ': kein Beratungsmodus/Profi beworben', !/advisor mode|danışma modu|وضع الاستشارة|режим консультант|tryb doradcy|modul de consiliere|mode conseil|حالت مشاوره|Beratungsmodus|Profi/i.test(alles));
  (VERBOTEN[l] || []).forEach((re, i) => check(l + ': keine verbotene Aussage ' + ['(ausgeblendete Bereiche)', '(„nur Bayern“)', '(Widerspruch zu stark)'][i], !re.test(alles), (alles.match(re) || [])[0]));
});
const de = abschnitte.de || '';
check('de: Bescheid nur mit Hinweis auf Beratungsstellen (Entscheidung David 29.12.2026: keine Prüfung, kein Einlesen, keine Fristberechnung ohne Profi-Lizenz)', /SoLo selbst prüft keine Bescheide/.test(de) && !/merkt dir die Frist|Scanne den Brief|erklärt den Brief|Briefe verstehen|Fristen-Übersicht/.test(de.slice(de.indexOf('### Google Play: App-Name'))));
check('de: keine Profi-Funktion beworben (Beratungsmodus, Lizenz, Widerspruchsbegründung)', !/Beratungsmodus|Profi|Lizenz|Begründung/.test(de.slice(de.indexOf('### Google Play: App-Name'))));
check('de: Grundsicherungsgeld korrekt benannt, Bürgergeld nur als früherer Name', /Grundsicherungsgeld \(früher Bürgergeld\)/.test(de));
check('de: Anschriften ehrlich („Für viele Leistungen“ und „Art der Stelle“)', /Für viele Leistungen nennt SoLo die zuständige Stelle mit Anschrift/.test(de) && /nennt SoLo die Art der Stelle/.test(de));
check('de: keine Formular-Hilfe versprochen (in der Start-Version ausgeblendet, PR #226)', !/Formulare erklärt|erklärt Formulare|Formular erklären/.test(de));
check('de: Hauptbotschaft in der Kurzbeschreibung', /Hilfen prüfen, Anträge ausfüllen, Beratung finden\. Ohne Konto/.test(de));
check('de: Anträge ehrlich (nichts wird eingereicht, leeres Formular nur auf Antippen, ohne Angaben)', /SoLo schickt nichts ans Amt/.test(de) && /Nur wenn du es antippst, holt SoLo ein leeres Formular/.test(de) && /Deine Angaben werden dabei nicht mitgeschickt/.test(de));
SPRACHEN.forEach((l) => { const a = abschnitte[l] || ''; check(l + ': nennt nur „offline“ nicht mehr, weil SoLo leere Formulare beim Amt holt (27.12.2026)', !/\boffline\b|офлайн|آفلاین|hors ligne|çevrimdışı/i.test(a.slice(a.indexOf('### Google Play: App-Name')))); check(l + ': amtliche Namen der ausfüllbaren Leistungen', ['Grundsicherungsgeld', 'Kindergeld', 'Kinderzuschlag', 'Wohngeld'].every((x) => a.includes(x))); });

// Alter Verweis in STORE-SPRACHEN.md zeigt auf die fertigen Start-Texte
check('STORE-SPRACHEN.md verweist auf STORE-START-SPRACHEN.md', /STORE-START-SPRACHEN\.md/.test(R('docs/STORE-SPRACHEN.md')));
// Volle Fassung (STORE.md): keine „nur Bayern“-Aussage mehr zu Anschriften, Bescheid vorsichtig
const voll = R('docs/STORE.md');
check('STORE.md: kein „Für Bayern nennt SoLo“', !/Für Bayern nennt SoLo/.test(voll));
check('STORE.md: kein „hilft beim Widerspruch“', !/hilft beim Widerspruch/.test(voll) && /zeigt Stellen, die du von einer Beratung prüfen lassen solltest/.test(voll));

// Nutzungsbedingungen (Entwurf): site/ und docs/ (GitHub Pages) gleich, als Entwurf gekennzeichnet, Kernpunkte enthalten
const nbS = R('site/nutzungsbedingungen.html'), nbD = R('docs/nutzungsbedingungen.html');
check('Nutzungsbedingungen: docs/ gleich site/', nbS === nbD);
check('Nutzungsbedingungen: im Repo als Entwurf gekennzeichnet (Kommentar + PRUEFUNG-ANWALT.md)', /<!--[\s\S]*ENTWURF – vor Veröffentlichung anwaltlich prüfen[\s\S]*-->/.test(nbS) && /nutzungsbedingungen\.html/.test(R('docs/PRUEFUNG-ANWALT.md')));
check('Nutzungsbedingungen: § 327f BGB, Jahreswechsel, gesetzliche Mängelrechte, keine Rechtsberatung', /§ 327f BGB/.test(nbS) && /Jahreswechsel/.test(nbS) && /§§ 327 ff\. BGB/.test(nbS) && /keine Rechtsberatung/.test(nbS));
check('Nutzungsbedingungen: Aussagen „begründet keinen Widerspruch“/„prüft keinen Einzelfall“ auf die Privatansicht begrenzt, eigene Bedingungen für die Profi-Lizenz (Fable-Rechtsprüfung 12.12.2026)', /Ohne Profi-Lizenz und Beratungsmodus \(Privatansicht\) prüft SoLo ab Version 1\.12\.0 keine Bescheide, berechnet keine Fristen und erstellt keinen Widerspruch/.test(nbS) && /Ohne Profi-Lizenz \(Privatansicht\) prüft SoLo keinen Einzelfall/.test(nbS) && /Für die Profi-Lizenz für Beratungsstellen .* gelten eigene Bedingungen/.test(nbS) && nbS === R('nutzungsbedingungen.html'));
check('Nutzungsbedingungen: Anbieter wie im Impressum (beide Plattformen)', /David Cabrerizo y Polo, Haagstraße 33, 90542 Eckental/.test(nbS) && /Natascha Cabrerizo y Polo, Haagstraße 33, 90542 Eckental/.test(nbS));
check('Startseite verlinkt das iOS-Impressum', /datenschutz-ios\.html#impressum/.test(R('site/index.html')));
// [T-reife-website] „Was die App kann“: Bescheid nur mit Beratungsstellen, Termine und Anträge, Pflege; Zahl der Leistungen und Sprachen wie in der App;
// docs/ (GitHub Pages) gleich site/ (Vertriebsreife-Prüfung 13.12.2026)
{ const ix = R('site/index.html'), kann = (ix.split('<h2>Was die App kann</h2>')[1] || '').split('</ul>')[0].replace(/<[^>]+>/g, '');
  check('[T-reife-website] Was die App kann: Bescheid nur mit Beratungsstellen, Termine und Anträge, Pflege (Pflegegrad)', /Bescheid bekommen\? SoLo hilft dir, eine kostenlose Beratungsstelle zu finden/.test(kann) && !/Brief-Check|merkt die Frist/.test(kann) && /Termine und Anträge/.test(kann) && /Pflege: Leistungen je Pflegegrad und Einschätzung des Pflegegrads\./.test(kann), kann);
  check('[T-reife-website] Zahl der Leistungen und Sprachen wie in der App', new RegExp('Prüft ' + N + ' Leistungen').test(kann) && (ix.match(/in (\d+) Sprachen/g) || []).every((x) => x === 'in ' + SPRACHEN.length + ' Sprachen'), [N, SPRACHEN.length]);
  check('[T-reife-website] keine Übertreibung (kein „garantiert“, „rechtssicher“, „prüft deinen Anspruch“)', !/garantiert|rechtssicher|prüft deinen Anspruch|immer richtig/i.test(kann));
  check('[T-reife-website] docs/index.html gleich site/index.html', ix === R('docs/index.html')); }
check('Datenschutz: Hosting GitHub Pages genannt', ['datenschutz.html', 'datenschutz-ios.html'].every((f) => /GitHub Pages/.test(R('site/' + f))));
// iOS-Datenschutz-Manifest im Projekt, Android: keine Sicherung und keine Übertragung von Gerät zu Gerät
const pi = R('app/ios/App/App/PrivacyInfo.xcprivacy'), pbx = R('app/ios/App/App.xcodeproj/project.pbxproj');
check('iOS: PrivacyInfo.xcprivacy ohne Tracking, ohne erhobene Daten, UserDefaults CA92.1', /<key>NSPrivacyTracking<\/key>\s*<false\/>/.test(pi) && /<key>NSPrivacyTrackingDomains<\/key>\s*<array\/>/.test(pi) &&
  /<key>NSPrivacyCollectedDataTypes<\/key>\s*<array\/>/.test(pi) && /NSPrivacyAccessedAPICategoryUserDefaults<\/string>\s*<key>NSPrivacyAccessedAPITypeReasons<\/key>\s*<array>\s*<string>CA92\.1<\/string>/.test(pi));
check('iOS: PrivacyInfo.xcprivacy im Xcode-Projekt (Verweis, Gruppe, Ressourcen der Targets App und App Pflege)', (pbx.match(/PrivacyInfo\.xcprivacy/g) || []).length === 9 && /PrivacyInfo\.xcprivacy in Resources \*\/,/.test(pbx) && /PrivacyInfo\.xcprivacy in Resources \(App Pflege\) \*\/,/.test(pbx));
const mf = R('app/android/app/src/main/AndroidManifest.xml'), der = R('app/android/app/src/main/res/xml/data_extraction_rules.xml');
check('Android: dataExtractionRules gesetzt, Cloud-Sicherung und Geräteübertragung schließen alles aus', /android:dataExtractionRules="@xml\/data_extraction_rules"/.test(mf) && /android:allowBackup="false"/.test(mf) &&
  ['cloud-backup', 'device-transfer'].every((t) => { const m = der.match(new RegExp('<' + t + '>([\\s\\S]*?)</' + t + '>')); return m && ['root', 'file', 'database', 'sharedpref', 'external'].every((d) => m[1].includes('<exclude domain="' + d + '" path="." />')); }));
console.log('Store-Start-Test: ' + (n - fehler) + '/' + n + ' Prüfungen bestanden');
process.exit(fehler ? 1 : 0);
