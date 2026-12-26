# Muttersprachler-Prüfung: offene neue Texte

Stand: 14.12.2026. Schlüssel, die neu dazugekommen oder geändert und noch von keinem Muttersprachler geprüft sind (Stufe 5, David).
Die Excel-Pakete für Ehrenamtliche (`node tools/sprachpakete.js`, Anleitung `docs/SPRACHPRUEFUNG.md`) enthalten sie automatisch.
Nach der Prüfung die Zeilen hier streichen. Begriffe wurden gegen die bestehenden Übersetzungen der App abgeglichen (siehe je Abschnitt).

**Nur auf Deutsch (Entscheidung David 25.12.2026):** die Statistik der Beratungsstelle (`st.*`, Knopf „Beratung abschließen“ `bw.kz.ende`, Kennzahl `bw.kpi.beratungen`,
gesamtes `src/stat-beratung.js`). Nicht übersetzen, nichts zu prüfen. Liste: `NUR_DEUTSCH` in `scripts/build.js`; die Stellen tragen `lang="de" dir="ltr"`.

## ZUERST PRÜFEN, schützt Menschen: Wohnort vor dem anderen Elternteil geheim (26.12.2026, alle 12 Sprachen)

Wer vor dem anderen Elternteil geschützt werden muss, verlässt sich auf diese Sätze. Von Claude übersetzt und durch eine zweite Instanz rückübersetzt, aber von keinem Menschen geprüft. Bitte jeden Satz einzeln prüfen, in jeder Sprache, vor der ersten Nutzung. Die Übersetzungen stehen in `src/lang/antragsweg/<Sprache>.json` unter dem deutschen Satz.

| Deutsch | Muss eindeutig sein |
|---|---|
| Muss euer Wohnort vor dem anderen Elternteil geheim bleiben? | Der andere Elternteil darf nicht erfahren, wo die Familie wohnt |
| Zum Beispiel, weil er oder sie Gewalt oder eine Entführung angedroht hat, dir nachstellt oder schon gewalttätig war. | Vier Beispiele, jedes allein genügt; Mutter oder Vater |
| Hast du Angst davor, wähle „Ja“ und sprich mit dem Jugendamt darüber. | „Ja“ heißt wie der Knopf |
| Deine Anschrift steht deshalb nicht in diesen Schreiben. / Deine Anschrift steht in allen Schreiben. | Verneinung und Gegenteil nicht verwechselbar |
| Schreib sie nicht auf den Umschlag. | Verbot |
| In diesem Brief steht noch deine Anschrift. | Warnung: Die Anschrift ist noch da, nicht „ist nicht da“ |
| Am Absender kann er die Stadt erkennen. | Gemeint ist der Absender auf dem Brief des Amtes |
| Sag oder schreib der Stelle, dass sie die Anschrift nicht weitergeben darf. | „darf nicht“, keine Bitte |
| Gib dem anderen Elternteil dieses Formular (beim Antrag ohne Formular: diesen Antrag) nicht zum Unterschreiben. | Verneinung |
| Bewahre den Brief so auf, dass der andere Elternteil ihn nicht findet. | Verneinung |
| Die Beratungsstelle hat eingetragen: Wohnort muss nicht geheim bleiben. | „muss nicht“ (ist nicht nötig), nicht „darf nicht“ |

Nach der Gegenprüfung durch eine zweite Instanz (Rückübersetzung, 26.12.2026) sind 64 Sätze ersetzt. Auch die Ersatzsätze hat noch kein Mensch geprüft. Offene Fragen:

| Sprache | Stelle | Frage |
|---|---|---|
| so | Frag auch, ob das Amt den anderen Elternteil anschreibt … | **Zuerst.** Klingt es sicher nicht wie „Bitte das Amt, dem anderen Elternteil zu schreiben“? |
| so | … dass sie die Anschrift nicht weitergeben darf | **Zuerst.** Klares Verbot? |
| so | dir nachstellt: wuu ku daba socdaa | Versteht man Nachstellen oder nur „läuft hinter dir“? |
| ps | deshalb: له همدې امله | **Zuerst.** „Deshalb“, nicht „weil“? |
| ps | Die Anschrift darf der andere Elternteil nicht erfahren | **Zuerst.** Klares Verbot? |
| ps | Bis du antwortest: تر هغو چې ځواب ورکړئ | „Bis“ oder „solange du antwortest“? |
| fa, fa-AF | پدر یا مادر دیگر | Der andere Elternteil dieses Kindes, nicht „irgendein anderer Vater“? Oder besser والد دیگر کودک? |
| fa-AF | alle Sätze | Klingt es für Menschen aus Afghanistan natürlich? |
| ro, ar | „muss nicht“: nu este nevoie / لا يلزم | Überall „nicht nötig“ statt „verboten“? Am 26.12.2026 in allen Texten der App berichtigt |
| alle | Knöpfe „Ja, geheim halten“ und „Nein, der Ort muss nicht geheim bleiben“ | Verwechslung ausgeschlossen? |

„Der andere Elternteil“ ist bewusst ohne Geschlecht übersetzt: ar الطرف الآخر من الوالدين, fa پدر یا مادر دیگر, ps بل والد یا والده. In älteren Texten des Antragswegs steht noch ar الوالد الآخر, fa والد دیگر, ps بل والد. Klingt das nach „Vater“?

## Antrag ohne amtliches Formular (26.12.2026, 42 Texte, alle 12 Sprachen, Entwurf)

Von Claude übersetzt, ohne Gegenprüfung. Übersetzung in `src/lang/antragsweg/<Sprache>.json`. Zuerst:

| Deutsch | Muss eindeutig sein |
|---|---|
| Unterschreib diesen Antrag und gib ihn gleich ab. Dann zählt der Tag, an dem er ankommt. | Der Tag der Ankunft beim Amt zählt, nicht der Tag der Unterschrift |
| Möglicherweise schickt dir das Amt noch sein eigenes Formular. | „möglicherweise“, keine Zusage |
| Unterschreib diesen Brief und gib ihn noch in diesem Monat ab. BAföG gibt es frühestens ab dem Monat, in dem er beim Amt ankommt. | Frist: dieser Monat; „frühestens“ |
| Melde dich … arbeitslos, spätestens am ersten Tag ohne Arbeit. | „spätestens“ |
| Schick ihn nicht per E-Mail. Auch ein Scan oder ein Foto reicht nicht. | Verbot; Unterschrift von Hand |
| Dann schreibt SoLo dazu, dass dieser Antrag weiter gilt und du die Angaben nachreichst. | Der frühere kurze Brief gilt weiter |
| Dort steht „wird nachgereicht“. | bleibt deutsch, Erklärung in Klammern |

## Antragsmappe: Ausfüllhilfe, Fristen und Unterlagenliste des Jobcenters (26.12.2026, 98 Texte, alle 12 Sprachen)

Von Claude übersetzt, ohne Gegenprüfung. Quelle `src/formulare.js`, Übersetzung in `src/lang/antragsweg/<Sprache>.json`. Zuerst die Sätze mit Fristen:

| Deutsch | Muss eindeutig sein |
|---|---|
| Kindergeld gibt es rückwirkend nur für 6 Monate: Antrag bald stellen | Rückwirkend, höchstens 6 Monate |
| Kinderzuschlag gibt es erst ab dem Monat des Antrags und jeweils für 6 Monate: früh stellen | Nicht für die Zeit davor; jedes Mal 6 Monate |
| Wohngeld gibt es ab dem Monat des Antrags … | Früh stellen; nur Unterlagen dürfen später kommen, nicht der Antrag |
| Das Geld gibt es ab dem Ersten des Monats, in dem der Antrag eingeht | Tag des Eingangs zählt, Geld für den ganzen Monat |
| Auf Kontoauszügen darfst du … schwärzen …; die Beträge nicht | „darf nicht“ bei den Beträgen |
| bei Kindern unter 18 gilt diese Grenze nicht | Verneinung |

Unsicher: Somali und Paschtu insgesamt; „Abzweigung“, „Hausgeld“, „Wirtschaftsplan“, „Merkzeichen G“ sind deutsch gelassen; Freibetrag als „Befreiung“ (tr muafiyet, ar إعفاء, fa معافیت, ps معافیت) oder „Vergünstigung“ (ru льгота, uk пільга).

## Design „Stil 4“, Startseite (Schlüssel `dw.*` in `src/lang/bausteine/<Sprache>.json`)

Abgleich mit der App: „Check“ wie `rules.sum`, „Frist“ wie `fri.h`, „Bescheid prüfen“ wie `ant.bescheid`, „Antragsmappe“ wie `ordner.mappe`, „Ausfüllhilfe“ wie `afh.ui.h`, „Pflegegrad“ wie `pflege.n` (fa, fa-AF, ps, so: deutsches Fachwort wie in der App). Anrede: Du-Form der App bzw. neutral (Knöpfe als Befehl wie `akt.antrag`); Persisch, Dari, Paschtu höflich. Gruß „Hallo“ neutral übersetzt (ru „Здравствуйте“, pl „Dzień dobry“). Arabisch, Persisch, Dari, Paschtu: von rechts nach links.

| Schlüssel | Deutsch | Einfache Sprache | en | fr | pl | ro | ru | uk | tr | ar | fa | fa-AF | ps | so |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `dw.hallo` | Hallo | (wie Deutsch) | Hello | Bonjour | Dzień dobry | Bună ziua | Здравствуйте | Вітаємо | Merhaba | مرحبًا | سلام | سلام | سلام | Salaan |
| `dw.check.h` | Was steht mir zu? | (wie Deutsch) | What am I entitled to? | À quoi ai-je droit ? | Co mi przysługuje? | La ce am dreptul? | Что мне положено? | Що мені належить? | Neye hakkım var? | ما الذي يحق لي؟ | چه چیزی به من تعلق می‌گیرد؟ | چه چیزی به من تعلق می‌گیرد؟ | ما ته څه رسېږي؟ | Maxaan xaq u leeyahay? |
| `dw.check.los` | Check starten | (wie Deutsch) | Start check | Lancer le test | Rozpocznij sprawdzenie | Pornește verificarea | Начать проверку | Почати перевірку | Kontrolü başlat | ابدأ الفحص | شروع بررسی | شروع بررسی | چک پیل کړئ | Bilow hubinta |
| `dw.brief` | Brief verstehen | (wie Deutsch) | Understand a letter | Comprendre une lettre | Zrozumieć pismo | Înțelege o scrisoare | Понять письмо | Зрозуміти лист | Mektubu anlamak | فهم رسالة | فهمیدن نامه | فهمیدن نامه | لیک پوهېدل | Faham warqad |
| `dw.brief.t` | Bescheid prüfen, Frist merken | Brief vom Amt prüfen. Frist merken. | Check a decision, note a deadline | Vérifier une décision, noter un délai | Sprawdzić decyzję, zapisać termin | Verificarea deciziei, notarea termenului | Проверить решение, записать срок | Перевірити рішення, записати строк | Kararı kontrol etmek, süreyi kaydetmek | فحص القرار وحفظ المهلة | بررسی تصمیم و یادداشت مهلت | بررسی تصمیم و یادداشت مهلت | پرېکړه وګورئ، موده ولیکئ | Hubi go'aanka, qor muddada |
| `dw.pflege` | Pflege einschätzen | (wie Deutsch) | Assess care needs | Évaluer les besoins de soins | Ocenić potrzebę opieki | Evaluează nevoia de îngrijire | Оценить потребность в уходе | Оцінити потребу в догляді | Bakım ihtiyacını değerlendirmek | تقدير الحاجة إلى الرعاية | ارزیابی نیاز به مراقبت | ارزیابی نیاز به مراقبت | د پاملرنې اړتیا اټکل | Qiimee baahida daryeelka |
| `dw.pflege.t` | Pflegegrad und Hilfen | Pflegegrad und Hilfen | Care level and support | Degré de dépendance et aides | Stopień opieki i pomoc | Grad de îngrijire și ajutoare | Степень ухода и помощь | Ступінь догляду та допомога | Bakım derecesi ve yardımlar | درجة الرعاية والمساعدات | Pflegegrad و کمک‌ها | Pflegegrad و کمک‌ها | Pflegegrad او مرستې | Pflegegrad iyo caawimooyinka |
| `dw.antrag` | Antrag ausfüllen | (wie Deutsch) | Fill in an application | Remplir une demande | Wypełnić wniosek | Completează o cerere | Заполнить заявление | Заповнити заяву | Başvuru doldurmak | تعبئة طلب | پر کردن درخواست | پر کردن درخواست | غوښتنلیک ډکول | Buuxi codsi |
| `dw.antrag.t` | Antragsmappe und Ausfüllhilfe | Antrags-Mappe und Hilfe beim Ausfüllen | Application folder and form-filling help | Dossier de demande et aide au remplissage | Teczka wniosków i pomoc w wypełnianiu | Dosarul de cereri și ajutor la completare | Папка заявлений и помощь при заполнении | Папка заяв і допомога із заповненням | Başvuru dosyası ve form doldurma yardımı | ملف الطلبات ومساعدة في تعبئة الاستمارة | پوشهٔ درخواست و راهنمای پر کردن فرم | پوشهٔ درخواست و راهنمای پر کردن فورم | د غوښتنلیک دوسیه او د فورمې ډکولو مرسته | Galka codsiga iyo caawimaad buuxinta foomka |
| `dw.frist.h` | Nächste Frist | (wie Deutsch) | Next deadline | Prochain délai | Najbliższy termin | Următorul termen | Ближайший срок | Найближчий строк | Sıradaki süre | المهلة التالية | مهلت بعدی | مهلت بعدی | بله موده | Muddada xigta |

## Beratungsmodus, Skizze A (Schlüssel `bw.*` in `src/lang/faelle/<Sprache>.json`; nur Fachkräfte, keine Einfache Sprache)

Sie-Form bzw. höfliche Form, sachlich. Begriffe wie in der Berater-Startseite: „Fälle“ wie `bw.h`, „Fristen“ wie `fri.h`, „Pflege“ wie `bw.kz.pflege`. `bw.leer2` wurde in de, fr, pl, ro, tr, ps auf die Sie-/höfliche Form umgestellt (ru, uk, fa, fa-AF waren schon höflich; ar, so ohne Unterschied geprüft).

| Schlüssel | Deutsch | en | fr | pl | ro | ru | uk | tr | ar | fa | fa-AF | ps | so |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| `bw.gruss.morgen` | Guten Morgen | Good morning | Bonjour | Dzień dobry | Bună dimineața | Доброе утро | Доброго ранку | Günaydın | صباح الخير | صبح بخیر | صبح بخیر | سهار مو پخیر | Subax wanaagsan |
| `bw.gruss.tag` | Guten Tag | Good afternoon | Bonjour | Dzień dobry | Bună ziua | Добрый день | Добрий день | İyi günler | مرحبًا | روز بخیر | روز بخیر | ورځ مو پخیر | Galab wanaagsan |
| `bw.gruss.abend` | Guten Abend | Good evening | Bonsoir | Dobry wieczór | Bună seara | Добрый вечер | Добрий вечір | İyi akşamlar | مساء الخير | عصر بخیر | شام بخیر | ماښام مو پخیر | Fiid wanaagsan |
| `bw.kpi.faelle` | Fälle | Cases | Cas | Sprawy | Cazuri | Дела | Справи | Dosyalar | الحالات | پرونده‌ها | پرونده‌ها | دوسیې | Kiisas |
| `bw.kpi.fristen` | Fristen in 7 Tagen | Deadlines in 7 days | Délais dans 7 jours | Terminy w ciągu 7 dni | Termene în 7 zile | Сроки в течение 7 дней | Строки протягом 7 днів | 7 gün içindeki süreler | المهل خلال 7 أيام | مهلت‌ها در ۷ روز | مهلت‌ها در ۷ روز | په ۷ ورځو کې مودې | Muddooyinka 7 maalmood gudahood |
| `bw.m.check` | Check | Check | Vérification | Sprawdzenie | Verificare | Проверка | Перевірка | Kontrol | الفحص | بررسی | بررسی | کتنه | Hubin |
| `bw.m.pflege` | Pflege | Care | Soins | Opieka | Îngrijire | Уход | Догляд | Bakım | الرعاية | مراقبت | مراقبت | پالنه | Daryeel |
| `bw.m.bescheid` | Bescheid | Decision | Décision | Decyzja | Decizie | Решение | Рішення | Karar | القرار | تصمیم | تصمیم | پرېکړه | Go'aan |
| `bw.nurFristen` | Nur Fälle mit offener Frist | Only cases with an open deadline | Uniquement les cas avec un délai en cours | Tylko sprawy z otwartym terminem | Doar cazurile cu termen deschis | Только дела с открытым сроком | Лише справи з відкритим строком | Yalnızca açık süresi olan dosyalar | الحالات ذات المهلة المفتوحة فقط | فقط پرونده‌های دارای مهلت باز | فقط پرونده‌های دارای مهلت باز | یوازې هغه دوسیې چې خلاصه موده لري | Kaliya kiisaska leh muddo furan |
| `bw.alle` | Alle Fälle zeigen | Show all cases | Afficher tous les cas | Pokaż wszystkie sprawy | Afișați toate cazurile | Показать все дела | Показати всі справи | Tüm dosyaları göster | عرض كل الحالات | نمایش همهٔ پرونده‌ها | نمایش همهٔ پرونده‌ها | ټولې دوسیې وښایئ | Muuji dhammaan kiisaska |
| `bw.leer2` | Legen Sie oben einen neuen Fall an oder übernehmen Sie Angaben, die Ratsuchende Ihnen geschickt haben. | Create a new case above or take over details a client sent you. | Créez un nouveau cas ci-dessus ou reprenez les données qu’une personne conseillée vous a envoyées. | Proszę utworzyć nową sprawę powyżej lub przejąć dane przesłane przez klienta. | Creați mai sus un caz nou sau preluați datele trimise de un client. | Создайте новое дело выше или примите данные, которые прислал клиент. | Створіть нову справу вище або прийміть дані, які надіслав клієнт. | Yukarıdan yeni bir dosya açın veya danışanların size gönderdiği bilgileri alın. | أنشئ حالة جديدة في الأعلى أو استلم البيانات التي أرسلها إليك طالبو المشورة. | در بالا پرونده جدیدی بسازید یا اطلاعاتی را که مراجعان فرستاده‌اند دریافت کنید. | در بالا پرونده جدیدی بسازید یا اطلاعاتی را که مراجعان فرستاده‌اند دریافت کنید. | پورته نوې دوسیه جوړه کړئ یا هغه معلومات واخلئ چې مراجعه کوونکو تاسو ته لېږلي. | Kor ka samee kiis cusub ama qaado xogta ay kuu soo direen dadka la taliyay. |

## Kleine Listen (25.12.2026)

Fünf neue Texte in 12 Sprachen, von Claude übersetzt, noch von keinem Muttersprachler gelesen: `fri.ersetzt` (`src/lang/fristen/`), `t.kindergeld.jungOffen` und `t.kiz.jungOffen` (`src/lang/<Sprache>.json`), `kto.ui.mieteStrom` und `kto.ui.personFrage` (`src/lang/kontoauszug/`).

## Antragsweg, Farsi und Paschtu: unsichere Stellen (Vier-Augen-Prüfung der Risikosätze, 25.12.2026)

Kennung = Kennung aus `node tools/antrag-risiko.js --vergleich fa` (bzw. `ps`). Farsi-Fragen gelten meist auch für Dari. Nicht aufgeführte Sätze waren in der Rückübersetzung ohne Sinnfehler; ein Muttersprachler hat sie noch nicht gelesen.

| Sprache | Deutsch | Übersetzung | Frage |
|---|---|---|---|
| fa | Zinsen | سود بانکی (Zinsen) | „سود“ steht auch für Gewinn. Ist der Zusatz klar genug, auch bei Zinsen ohne Bank? |
| fa | Zeitstunden (`117603`) | ساعت کامل درس (نه زنگ درسی) | Versteht man volle Stunden statt Schulstunden? |
| fa | Feststellung der Behinderung (`6b86a4`) | تعیین رسمی معلولیت | Üblicher Ausdruck? |
| fa | Kündigung (`a3a3c0`, `2b2838`) | نامه فسخ / فسخ کرده‌اید | Klar als Kündigung der Arbeit, oder besser اخراج / استعفا? |
| fa | deine Zeiten für Arbeitslosengeld (`4a32b4`) | زمان‌های شما | Klar als Versicherungs- oder Arbeitszeiten? |
| fa | gelten als alleinerziehend | والد تنها حساب می‌شوید | Üblicher Ausdruck? |
| ps | Zinsen | د بانک سود (Zinsen) | Wie bei Farsi; „ګټه“ steht für Gewinn. |
| ps | Zeitstunden (`117603`) | پوره ساعته درس (نه درسي ساعتونه) | Versteht man volle Stunden statt Schulstunden? |
| ps | alleinerziehend | یوازې مور یا پلار | Kann auch „nur Mutter oder Vater“ heißen. Gibt es einen klareren Ausdruck? |
| ps | der andere Elternteil / ein Elternteil | بل مور یا پلار / مور یا پلار | Klar, dass eine Person gemeint ist? |
| ps | Feststellung der Behinderung (`6b86a4`) | تثبیت | Üblicher Ausdruck? |
| ps | Haushalt | کورنۍ | Heißt auch „Familie“. Ist klar, dass auch Mitbewohner gemeint sein können? |
| ps | bis zum Ende des nächsten Monats (`f09403`) | تر ټولو وروسته د راتلونکې میاشتې تر پایه | Als späteste Frist eindeutig? |
| ps | Verzicht auf eine Leistung (`b25fc7`, `504fc5`) | تېرېدل | Klar als Verzicht? |

## Antragsweg: Polnisch, Rumänisch, Französisch (`src/lang/antragsweg/pl.json`, `ro.json`, `fr.json`; Schlüssel = deutscher Text)

Von Claude übersetzt, ohne Muttersprachler. Bitte zuerst diese unsicheren Stellen ansehen:

| Deutsch | pl | ro | fr | Frage |
|---|---|---|---|---|
| Spätaussiedler | późny przesiedleniec | repatriat german târziu | rapatrié tardif d’origine allemande | Üblicher Begriff? |
| rechtliche Betreuung, Beistand | kurator; osoba wspierająca | curator legal; persoană de sprijin | tuteur légal ; assistant | Nicht mit Vormundschaft für Kinder verwechselbar? |
| Beistandschaft (Jugendamt) | pomoc prawna Jugendamt | asistență juridică de la Jugendamt | assistance du Jugendamt | Verständlich, dass es freiwillig ist und das Sorgerecht bleibt? |
| voll erwerbsgemindert, arbeitsunfähig | całkowita niezdolność do pracy / niezdolność do pracy | incapacitate totală de muncă / incapacitate de muncă | incapacité de travail totale / incapacité de travail | Unterschied (dauerhaft, vorübergehend) klar? |
| Beihilfe (Beamte) | dopłata urzędnicza | ajutorul pentru funcționari publici | aide pour fonctionnaires | Verständlich? |
| Hort | świetlica | after-school | garderie | Passend? |
| Kita | przedszkole (lub żłobek) | grădiniță (sau creșă) | crèche (ou maternelle) | Überall passend? |
| Eingangs- und Berufsbildungsbereich, Tagesstruktur | dział wstępny / kształcenia zawodowego; zajęcia dzienne | secția de intrare / de formare profesională; program de zi | secteur d’entrée / de formation professionnelle ; structure de jour | Verständlich? |
| Merkzeichen | oznaczenie | mențiunea | mention | Passend? |
| füreinander einstehen | odpowiadać za siebie nawzajem | a răspunde unul pentru celălalt | sinngemäß übersetzt | Klar, dass gegenseitige Verantwortung gemeint ist? |
| Aufhebungsvertrag | umowa o rozwiązaniu | acord de încetare | sinngemäß übersetzt | Klar getrennt von Kündigung? |
| Unterhaltssicherung (USG) | zabezpieczenie utrzymania | asigurarea întreținerii | garantie de subsistance | Nicht mit Kindesunterhalt verwechselbar? |
| Lebensmonat, Gewinn | – | – | mois de vie, gain | Natürlich im Französischen? |
| Anrede und Geschlecht | „-łeś/-łaś“, „-ł(a)“ | „(ă)“ | „(e)“ | Gut lesbar? |
| Monat mit Jahr | Genitiv („stycznia 2027“) | – | – | Passt der Fall in jedem Satz? |

## Antragsweg, Polnisch, Rumänisch, Französisch, Englisch, Arabisch: unsichere Stellen (Vier-Augen-Prüfung der Risikosätze, 25.12.2026)

Kennung = Kennung aus `node tools/antrag-risiko.js --vergleich pl` (ebenso `ro`, `fr`, `en`, `ar`). Nicht aufgeführte Sätze waren in der Rückübersetzung ohne Sinnfehler; ein Muttersprachler hat sie noch nicht gelesen.

| Sprache | Deutsch | Übersetzung | Frage |
|---|---|---|---|
| pl | rechtliche Betreuung (`f1770b`, `1126fd`) | kuratela, kurator | Trifft „kuratela“ die deutsche Betreuung, ohne an Entmündigung zu denken? |
| pl | möglicherweise | możliwe, że … | Klingt der Satzbau natürlich, z. B. `b6794c`, `00ea21`? |
| ro | Enkelkind (`cfb6ea`) | nepot (copilul copilului) | „nepot“ heißt auch Neffe. Ist der Zusatz verständlich? |
| ro | Kündigung der Arbeit (`a3a3c0`, `2b2838`) | reziliere, ai reziliat | Besser „concediere“ / „demisie“? |
| ro | rechtliche Betreuung | curatelă, curator | Wie im Polnischen. |
| fr | Gewinn | bénéfice | Passt das auch bei kleiner selbständiger Arbeit? |
| fr | Stiefeltern (`4199ac`), Schwiegereltern (`551f81`) | nouveau conjoint d’un parent / parents du conjoint | „beaux-parents“ heißt beides; ist die Umschreibung klar? |
| fr | rechtliche Betreuung | tutelle, tuteur | Zu streng gegenüber der deutschen Betreuung? |
| fr | Heim | établissement d’accueil (Heim) | „foyer“ heißt auch „Haushalt“ und wurde ersetzt. Klingt der neue Ausdruck natürlich? |
| fr | „Soll …?“ | Veux-tu que … ? | „doit“ klang nach „muss“. Ist „Veux-tu que …“ überall passend? |
| ro | „Soll …?“ | Vrei ca … să … ? | „trebuie“ klang nach „muss“. Bei „wohin/auf welches Konto soll …“ steht es noch: verständlich? |
| ro | Vaterschaft für dich (`28a595`) | paternitatea față de tine | Klar, dass gefragt ist, wer der Vater dieser Person ist? |
| en | möglicherweise nicht | might not | „may not“ konnte auch „darf nicht“ heißen; noch andere Stellen? |
| en | Wohnrecht | right to live in a home (Wohnrecht) | „right of residence“ klingt nach Aufenthaltsrecht. |
| ar | der andere Elternteil | الوالد الآخر | „الوالد“ heißt auch „der Vater“. Ist klar, dass es auch die Mutter sein kann? |
| ar | alleinerziehend | والد وحيد | Üblicher Ausdruck, auch für Mütter? |
| ar | verschobener Zeitraum (`7edf1f`) | الفترة المؤجلة | Klingt nach „aufgeschoben“; besserer Ausdruck? |

## Antragsweg in Türkisch, Russisch, Ukrainisch (`src/lang/antragsweg/tr.json`, `ru.json`, `uk.json`, 25.12.2026)

Alle Texte von „Antrag ausfüllen lassen“ sind neu und noch von keinem Muttersprachler geprüft. Diese Stellen sind unsicher und sollten zuerst gelesen werden:

| Sprache | Deutsch | Übersetzung | Frage |
|---|---|---|---|
| tr | rechtliche Betreuung / Vormund | yasal vesayet görevlisi / vasi | Ist der Unterschied klar? Das deutsche Wort steht in Klammern. |
| tr | Beistandschaft, Beistand | destek vesayeti, destek vasisi | Kein festes türkisches Wort. Klingt es nach Vormundschaft (falsch)? |
| tr | Bedarfsgemeinschaft | ihtiyaç topluluğu | Verständlich? |
| tr | Lebensmonat (Elterngeld) | yaşam ayı | Verständlich oder besser „bebeğin … ayı“? |
| tr | füreinander einstehen (Anlage VE) | birbirinin sorumluluğunu üstlenmek | Rechtlich wichtig: gegenseitig für den Unterhalt sorgen, nicht nur moralisch. |
| tr | Heim (stationär) | yurt | „yurt“ heißt auch Wohnheim. Wird es bei Pflege und Behinderung richtig verstanden? |
| tr | selbständig | serbest çalışan | Umfasst das auch ein Gewerbe? |
| tr | Aufenthaltstitel / Aufenthaltserlaubnis | oturma belgesi / oturma izni | Ist der Unterschied klar? |
| ru, uk | rechtliche Betreuung / Vormund | законный попечитель / опекун; законний піклувальник / опікун | In Russland und der Ukraine haben die Wörter eine andere Rechtsbedeutung. |
| ru, uk | Amtspflegschaft, Beistandschaft | частичная опека ведомства, содействие Jugendamt; часткова опіка відомства, сприяння Jugendamt | Kein festes Wort. Bei Beistandschaft bleibt das Sorgerecht. |
| ru, uk | Bedarfsgemeinschaft | общность нуждающихся; спільнота потребуючих | Klingt „bedürftig“ abwertend? |
| ru, uk | füreinander einstehen (Anlage VE) | отвечать друг за друга; відповідати одне за одного | Rechtlich wichtig, wie oben. |
| ru, uk | Heim (stationär) | интернат; інтернат | Wird es bei Pflege und Behinderung richtig verstanden? |
| ru, uk | Standesamt | ЗАГС; РАЦС | Vergleich mit der Behörde im Herkunftsland, deutsches Wort steht dabei. |
| ru, uk | Elternzeit | отпуск по уходу за ребёнком; відпустка для догляду за дитиною | Kann mit Elterngeld verwechselt werden? |
| ru, uk | Lebensmonat (Elterngeld) | месяц жизни; місяць життя | Verständlich? |
| ru, uk | Vergangenheit in der Du-Form | работал(а); працював/працювала | Gut lesbar oder zu schwer? |
| tr, ru, uk | Fragen mit Namen | „{1}: …“, „Для этого ребёнка: {1}“ | Der Name steht wegen der Endungen oft mit Doppelpunkt. Klingt das natürlich? |
| tr, ru, uk | arbeitsuchend melden / arbeitslos melden | iş arayan olarak bildirim / işsizlik bildirimi; заявить, что ищешь работу / о безработице; заявити, що шукаєш роботу / про безробіття | Zwei verschiedene Meldungen mit eigener Frist. Ist der Unterschied klar? |
| tr, ru, uk | „beenden“, „verhindern“ (Hinweis zu Wohngeld und Kinderzuschlag) | sona erdirebilir, engelleyebilir; может прекратить, может помешать; може припинити, може завадити | Muss als Möglichkeit verstanden werden, nicht als sichere Folge. |
| tr | möglicherweise nur, möglicherweise erst | belki yalnızca …, belki ancak … | Klingt „belki“ in einem Amtstext gut? Vorher stand „yalnızca … verilebilir“: das liest sich wie „nur … möglich“, das „möglicherweise“ ging verloren. |
| tr | zählt schon der Tag, an dem das Sozialamt davon erfährt | öğrendiği günden itibaren sayılır | Ist klar, dass dieser Tag selbst mitzählt? |
| ru, uk | „Ja“ gilt auch, wenn es um weniger als den Rundfunkbeitrag mehr ist (Regelsatz) | разница меньше, чем Rundfunkbeitrag; різниця менша, ніж Rundfunkbeitrag | Neu formuliert. Ist die Rechnung verständlich? |
| ru, uk | rückwirkend; Die Befreiung geht bis zu 3 Jahre zurück | задним числом; до 3 лет назад / заднім числом; до 3 років назад | Klar, dass die Befreiung für vergangene Zeit gilt? |

## Antragsweg: Englisch, Arabisch, Dari (`src/lang/antragsweg/en.json`, `ar.json`, `fa-AF.json`; Schlüssel = deutscher Text, 25.12.2026)

Von Claude übersetzt, ohne Muttersprachler. Dari ist aus dem fertigen Persisch mit einer Wortliste (rund 120 Wörter, abgeglichen mit den vorhandenen Dari-Texten der App) abgeleitet, nicht Satz für Satz neu übersetzt.

**Selbstprüfung (alle Sprachen):** Platzhalter, Zahlen, Fragezeichen, Amtsbegriffe und Anrede automatisch (`test/test-antrag-sprache.js`); jeder sichtbare Text der 15 Anträge im Browser (`test/test-antrag-sprache-browser.js`). Englisch und Arabisch zusätzlich: „möglicherweise“, Verneinung, „nur“, „spätestens“, „mindestens“, „höchstens“, „muss“, „darf“ in jedem Satz abgeglichen; die 83 Fristsätze auf Arabisch einzeln zurückgelesen. Gefunden und berichtigt: Geburtstage mit Ordnungszahl, „keinen Unterhalt zahlen muss“. Das ersetzt keine Prüfung durch Muttersprachler.

| Sprache | Deutsch | Übersetzung | Frage |
|---|---|---|---|
| ar | Zahl neben dem Wort | شهران (2), بـ 2 شهر (شهرين) | Die Ziffer steht für die automatische Zahlenprüfung dabei. Gut lesbar? |
| ar | Anrede | männliche Form (أنت، هل حصلت) | Reicht die allgemeine männliche Form, wie sonst in der App? |
| ar | Heim, Pflegeheim, besondere Wohnform | دار, دار رعاية, سكن خاص | Wird „سكن خاص“ als Wohnform für Menschen mit Behinderung verstanden? |
| ar | rechtliche Betreuung / Vormund | وصي قانوني / وصي | Unterschied klar? Das deutsche Wort steht dabei. |
| ar | füreinander einstehen (Anlage VE) | يتحمل أحدكما مسؤولية الآخر | Rechtlich wichtig: gegenseitig für den Unterhalt sorgen. |
| ar | Bedarfsgemeinschaft | جماعة الاحتياج | Verständlich? |
| en | Bedarfsgemeinschaft, Beistand, Beihilfe | benefit community, Beistand, state aid for civil servants | Verständlich für Menschen, die Englisch nicht als Muttersprache haben? |
| en | arbeitsuchend melden / arbeitslos melden | registering as seeking work / as unemployed | Zwei verschiedene Meldungen mit eigener Frist. Unterschied klar? |
| en | füreinander einstehen (Anlage VE) | take responsibility for each other | Rechtlich wichtig: gegenseitig für den Unterhalt sorgen. Klar genug? |
| en | Regelsatz; „Ja“ gilt auch, wenn es um weniger als den Rundfunkbeitrag mehr ist | standard rate; the difference is less than the broadcasting fee | Ist die Rechnung verständlich? |
| ar | Vaterschaft für das Kind anerkannt | اعترف أب بأبوّته لـ {1} | Klar, dass {1} das Kind ist und nicht der Vater? |
| ar | Feststellung einer Behinderung | إثبات الإعاقة | Passend oder besser „تحديد“ (Festsetzung)? |
| ar | Zeitstunden (20 Zeitstunden Unterricht) | ساعة كاملة | Klar, dass 60 Minuten gemeint sind und keine Schulstunde? |
| ar | verschobener Zeitraum (Elterngeld 6.c) | الفترة المنقولة | Klar, dass eine frühere Zeit gemeint ist? |
| fa-AF | alles | aus Persisch abgeleitet | Zuerst lesen: Rente (معاش تقاعد), Pension (معاش تقاعد مأموران دولت), Beruf (مسلک), Behördenwörter. Klingt ein Satz noch nach Iran-Persisch? |

### Dari: Vier-Augen-Prüfung der Risikosätze (25.12.2026)

Kennung = Kennung aus `node tools/antrag-risiko.js --vergleich fa-AF`. Rund 300 Texte berichtigt (Iran-Wörter und Sinnfehler). Ein Muttersprachler hat sie noch nicht gelesen. Offene Wortfragen:

| Deutsch | Dari in der App | Frage |
|---|---|---|
| Gewerbe | کاروبار | Oder تشبث? |
| Schulden / Darlehen | قرض / قرضه | Ist der Unterschied klar? |
| Jemand schuldet dir Geld | از کسی پول طلب دارید | Verständlich, oder besser mit قرض? |
| Verein | کلب | Auch für Musik- oder Kulturvereine? |
| Mittagessen | نان چاشت | Üblich für Kita und Schule? |
| Zwillinge | دوگانگی | Richtige Form? |
| Urenkel | کواسه | Üblich? |
| Tagesmutter, Tagespflege | مراقب روزانه طفل | Verständlich? |
| Freizeiten (Gruppenreisen) | سفرهای تفریحی گروهی | Verständlich? اردو heißt in Afghanistan Armee. |
| Kinder ab 18 | فرزندان (sonst اطفال) | Klingt das natürlich? |
| Stelle / Beruf | وظیفه / مسلک | Richtig getrennt? |
| Lohn / Rente | معاش / معاش تقاعد | Wird beides nie verwechselt? |
| Personalausweis | کارت هویت | Klar, dass nicht die Tazkira gemeint ist? |
| Vollmacht | وکالت‌خط | Üblich? |
| Heizung, Warmwassergerät | گرمایش, آبگرمکن | Klingt nach Iran. Besseres Wort? |
| Erdgeschoss | طبقه همکف | Oder منزل اول? |
| Kryptowährung | رمزارز | Oder کریپتو? |
| Psychotherapie, Diabetes | روان‌درمانی, دیابت | Verständlich? |

## Antragsweg: Persisch, Paschtu, Somali (`src/lang/antragsweg/fa.json`, `ps.json`, `so.json`; Schlüssel = deutscher Text, 25.12.2026)

Von Claude übersetzt, ohne Muttersprachler. Persisch und Paschtu höflich (شما / تاسو), Somali mit Du.

**Selbstprüfung:** Platzhalter, Zahlen, Fragezeichen und Amtsbegriffe automatisch (`test/test-antrag-sprache.js`); „möglicherweise“, „muss“ und Verneinung per Skript abgeglichen und Auffälliges gelesen. Einzeln mit dem Deutschen verglichen: Persisch und Paschtu 181 Sätze zu Fristen, Beträgen, Aufenthalt und geheimem Ort; Somali rund 600 Sätze zu Verneinung, Rechtsfolgen, „möglich“, Aufenthalt und geheimem Ort sowie die Fristsätze. Gefunden und berichtigt unter anderem: Somali „seit wann“ stand als „bis wann“, „muss nicht zahlen“ klang wie „ist nicht so“; Paschtu „ab 15 Stunden“. Das ersetzt keine Prüfung durch Muttersprachler.

> **Somali: vor der Nutzung unbedingt von einer Muttersprachlerin oder einem Muttersprachler prüfen lassen.** In der Gegenprüfung wurden 52 Sätze berichtigt, darunter Sinnfehler (zum Beispiel „seit wann“ als „bis wann“). Weitere sind wahrscheinlich.

**Somali: 2 Sätze bewusst offen (dort steht Deutsch):** „Warst du / War {1} in den letzten fünf Jahren nicht gesetzlich krankenversichert und davon mindestens zweieinhalb Jahre nicht versicherungspflichtig?“ Doppelte Verneinung, bitte von einem Muttersprachler übersetzen lassen.

**Zuerst prüfen (alle drei Sprachen):** Warnung, dass ein Antrag Wohngeld beenden oder Kinderzuschlag verhindern kann; Arbeitslosengeld: zwei Meldungen (arbeitsuchend, arbeitslos); Elterngeld-Lebensmonate; Sätze zur Schweigepflicht; Sätze zu geheimem Ort und Ausländerbehörde.

| Sprache | Deutsch | Übersetzung | Frage |
|---|---|---|---|
| fa | Pflegekind / Stiefkind | کودک تحت سرپرستی / فرزند ناتنی | Klar von „Mündel“ (Vormundschaft) unterscheidbar? |
| fa | rechtliche Betreuung / Vormund / Pflegekind | سرپرست قانونی / قیم / کودک تحت سرپرستی | „سرپرست“ steckt in Betreuung und Pflegekind. Unterschied klar? |
| fa | Fernwärme | گرمایش مرکزی شهری (Fernwärme) | Verständlich? |
| fa | sich melden (Arbeitslosengeld) | خود را معرفی کنید (melden) | Verständlich, dass man sich bei der Agentur melden muss? |
| ps | Vormund / Pflegekind | سرپرست / تر سرپرستۍ لاندې ماشوم | Verwechslungsgefahr: Das Pflegekind klingt wie ein Kind mit Vormund. |
| ps | Vollmacht / rechtliche Betreuung | وکالت خط / قانوني څارونکی | Üblich und klar unterscheidbar? |
| ps | Haushalt | کورنۍ | Heißt auch „Familie“. Ist klar, dass alle in der Wohnung gemeint sind, die gemeinsam wirtschaften? |
| ps | Adoption | زوی‌ولۍ / لوڼ‌ولۍ | Üblich? |
| ps | erwerbsgemindert; ambulant / stationär; barrierefrei | د کار توان یې کم دی; بې له بستر کېدو / بستري | Verständlich? |
| ps | wahrscheinlich / möglicherweise / voraussichtlich | احتمالاً / ښايي / ښايي | Reicht der Unterschied? |
| so | seit wann / ab wann / bis wann | Tan iyo goorma / Laga bilaabo goorma / Ilaa goorma | Überall richtig verwendet? |
| so | rechtliche Betreuung / Vormund | wakiil sharci ah / masuul (Vormund) | Klar unterscheidbar, auch von Vollmacht (wakaalad)? |
| so | Pflegekind / Adoptivkind / Stiefkind | ilmo la hayo / ilmo la korsaday / ilmaha lammaanaha | „korsaday“ kann auch nur „großgezogen“ heißen. Eindeutig? |
| so | verschwägert, Schwager | xidid, seeddi | Richtig für Mann und Frau? |
| so | erwerbsgemindert | awoodda shaqada way yaraatay | Verständlich? |
| so | Verzicht (auf Unterhalt, auf eine Leistung) | ka tanaasul | Klar, dass man etwas freiwillig aufgibt? |
| so | arbeitsuchend melden / arbeitslos melden | „arbeitsuchend melden“ (sheegidda koowaad) / isu diiwaangeli shaqo la'aan ahaan | Unterschied zwischen erster und zweiter Meldung klar? |
| so | füreinander einstehen | midba midka kale mas'uul ka yahay | Rechtlich wichtig: gegenseitig für den Unterhalt sorgen. |
| so | Personen allgemein ({1}) | männliche Form (ayuu, wuxuu) | Reicht die allgemeine männliche Form? |
| so | bis zum / nach dem 18. Geburtstag | ilaa maalinta dhalashada 18-aad | Vorher ohne „maalinta“, das konnte „Geburt“ heißen. Eindeutig als Geburtstag verständlich? |
| so | Untermiete, Untermieter | kiro hoose (Untermiete), kireyste hoose | Versteht man das als „niedrige Miete“? |
| so | Fonds | sanduuqyo maalgashi (Fonds) | Verständlich? „sanduuq“ allein heißt Kiste oder Kasse. |
| so | Vaterschaft anerkannt / festgestellt | aabbanimada aqoonsaday / xaqiijisay | Klar, dass es um den Vater dieses Kindes geht? |
| so | verneinte Nebensätze | oo uusan ilmuhu … maareyn karin; Maxaadan … u helin? | Verneinung mit „uusan“/„aadan“ ergänzt. Grammatik und Wortstellung richtig? |
| so | muss / soll / darf | waa inuu …; ma inuu …?; waa … karaan | Unterschied zwischen Pflicht, Wunsch und Erlaubnis klar? |
| so | Regelsatz: weniger als den Rundfunkbeitrag mehr | haddii ay ka badan tahay wax ka yar Rundfunkbeitrag | Ist die Rechnung verständlich? |

## Antragsweg: noch ohne Gegenprüfung (alle 12 Sprachen, 25.12.2026)

Nach der Vier-Augen-Prüfung dazugekommen, nur automatisch geprüft (Platzhalter, Zahlen, Amtsbegriffe) und vom Übersetzer selbst gelesen:

- Meldefristen beim Arbeitslosengeld („Arbeitsuchend melden: …“, „Arbeitslos melden: …“). **Zuerst prüfen.**
- Bezeichnungen des Datenblatts zum Unterhaltsvorschuss auf der Seite „Stimmt das noch?“ (rund 190, `src/uvg-antrag.js`), besonders Vormund und rechtliche Betreuung, Unterhaltstitel, Vergleich.
- Postfach, Grund für fehlendes Konto, AZR-Nummer, Anschrift der Partnerin oder des Partners, fehlende Angaben zu weiteren Personen.

## „Vom Papier übernehmen“ (Schlüssel = deutscher Text in `src/lang/antragsweg/<Sprache>.json`, 26.12.2026)

161 Texte je Sprache, noch von keinem Muttersprachler gelesen. Bitte besonders ansehen:

| Sprache | Stelle | Frage |
|---|---|---|
| alle | „Teilmonat“, „einmalige Zahlung“, „Pfändung“ (Lohnabrechnung) | Versteht man es ohne Fachwissen? |
| tr | „Angabe {1} von {2}“ als „Bilgi {1} / {2}“; „haciz“ für Pfändung | natürlich? |
| ru, uk | „Холодная аренда“ / „Холодна оренда“ für Kaltmiete | üblich unter Zugewanderten? |
| ar | „فئة ضريبية“, „حجز على الأجر“ | richtige Wörter? |
| fa, fa-AF | „مساعده“ / „پیش‌پرداخت“ (Vorschuss), „توقیف حقوق“ / „توقیف معاش“ (Pfändung), „برگه معاش“ (Dari) | richtige Wörter? |
| ps | „ناخالص / خالص معاش“ (brutto / netto), „د معاش بندول“ (Pfändung), „پېژندپاڼه“ (Ausweis) | richtige Wörter? |
| so | „mushaharka guud / saafiga ah“ (brutto / netto), „kirada aasaasiga ah“ (Kaltmiete), „god“ (Ziffer) | richtige Wörter? |

## „Das ändert sich für dich“ und neue BAföG-Texte, alle 12 Sprachen (26.12.2026)

Rund 200 Texte je Sprache von Claude übersetzt, ohne Gegenprüfung durch eine zweite Instanz. Dari aus dem Persischen abgeleitet. Zuerst prüfen:

| Sprache | Deutsch | Übersetzung | Frage |
|---|---|---|---|
| alle | Dann lass dich spätestens am nächsten Werktag nach dem Ende der Krankschreibung wieder krankschreiben. Samstag zählt dabei nicht. | en: no later than the next working day after your sick note ends; fr: au plus tard le jour ouvrable qui suit la fin de l’arrêt; tr: en geç … bitiminden sonraki ilk iş gününde | Klar, dass der Arztbesuch am ersten Arbeitstag nach dem letzten Tag der Krankschreibung sein muss, bei Ende am Freitag also am Montag? |
| alle | mindestens 2 Monate, bevor die Bewilligung endet | ru: не позднее чем за 2 месяца до окончания; ar: قبل … بشهرين (2) على الأقل | Klar, dass früher besser ist und später zu spät? |
| alle | Bewilligung endet / abgelaufen | en: approval; ru: срок одобрения; pl: okres przyznania; fr: période accordée | Üblicher Ausdruck für die bewilligte Zeit? |
| alle | Vielleicht musst du die Änderung melden | en: You may have to report the change; ps: ښايي بدلون باید خبر کړئ | Bleibt offen, ob gemeldet werden muss? |
| ar, fa, ps | 480 € → 710 € (alt → neu) | 480 € ← 710 € | Liest man von rechts zuerst den alten, dann den neuen Betrag? |
| ps, so | Das Geld kommt unter Vorbehalt | پیسې په شرط ورکول کېږي; Lacagta shardi ayaa lagu bixiyaa | Klar, dass ein Teil zurückgefordert werden kann? |
| so | alle Texte dieses Abschnitts | – | Vor Nutzung unbedingt prüfen |

## „Was stimmt?“ und „Diese Angaben auch für den Check nutzen?“, alle 12 Sprachen (26.12.2026)

Rund 210 Texte je Sprache von Claude übersetzt, ohne Gegenprüfung durch eine zweite Instanz. Dari aus dem Persischen abgeleitet. Zuerst prüfen:

| Sprache | Deutsch | Übersetzung | Frage |
|---|---|---|---|
| alle | Check / Antrag | en: check / application; pl: sprawdzenie / wniosek; ps: چک / غوښتنلیک | Ist klar, dass „Check“ die Berechnung in der App ist und „Antrag“ das Formular für das Amt? |
| fr | Check | test | In anderen Teilen steht „test (Check)“. Verständlich? |
| alle | Betrag vor Abzügen / ausgezahlter Betrag | tr: kesintilerden önceki / ele geçen; ro: înainte de rețineri / încasată | Brutto und Netto klar getrennt? |
| alle | nicht oder nur wenig arbeiten kann | en: cannot work, or can work only a little | Beide Fälle verständlich? |
| tr, ar, fa, ps, so | Ausbildung im Betrieb | tr: işletmede meslek eğitimi; so: tababar shirkad ka socda | Klar, dass eine bezahlte Lehre gemeint ist? |
| so | alle Texte dieses Abschnitts | – | Vor Nutzung unbedingt prüfen |

## Lastenzuschuss (Haus oder Wohnung gehört der Person), alle 12 Sprachen (26.12.2026)

237 Texte je Sprache von Claude übersetzt, ohne Gegenprüfung durch eine zweite Instanz. Dari aus dem Persischen abgeleitet. Zuerst prüfen:

| Sprache | Deutsch | Übersetzung | Frage |
|---|---|---|---|
| alle | Nur Reparatur oder Instandhaltung; Dieser Kredit zählt beim Wohngeld nicht. | en: Repair or maintenance only; ru: Только ремонт или содержание | Klar, dass „Modernisierung“ zählt und „Reparatur“ nicht? (ru, uk: „ремонт“ meint im Alltag beides) |
| alle | Umschuldung. Nicht gemeint: Nach dem Bau löst der endgültige Kredit eine Zwischenfinanzierung ab. | en: refinancing; fr: rachat de crédit | Verneinung verständlich? |
| alle | Erbbaurecht, Erbbauzins, Nießbrauch, Dauerwohnrecht, Hausgeld | Umschreibung mit deutschem Wort in Klammern | Trifft die Umschreibung? |
| alle | Einliegerwohnung | en: separate flat in the house | Verständlich? |
| alle | Fremdmittelbescheinigung | en: Certificate from the bank about the loan | Kann man damit zur Bank gehen? |
| tr, fa, ps, so | Rente oder regelmäßige Zahlung (hier: Zahlung an die Person, von der das Haus kommt) | tr: irat; fa: مستمری; ps: تقاعد; so: Lacag-bixin nololeed | Wird es mit der Altersrente verwechselt? |
| so | alle Texte dieses Abschnitts | – | Vor Nutzung unbedingt prüfen |

## Rechtsprüfung 26.12.2026: 8 neue Texte je Sprache

Von Claude übersetzt, ohne Gegenprüfung durch eine zweite Instanz. Zuerst prüfen, weil es um Schutz vor Gewalt geht:

| Sprache | Deutsch | Frage |
|---|---|---|
| alle | Hat der andere Elternteil Gewalt, eine Entführung oder etwas Ähnliches angedroht oder getan? | Ruhig und klar, ohne Vorwurf? |
| alle | Dazu zählt auch Nachstellen. Ist nichts davon passiert, wähle „Nein“. Eure Anschrift bleibt im Antrag trotzdem leer. | Klar, dass „Nein“ den Schutz nicht aufhebt? |
| alle | Bei der Frage, ob der andere Elternteil etwas angedroht hat, bleibt das Kreuz frei. … | Klar, was beim Jugendamt zu tun ist? |
| so, ps, fa-AF | alle 8 Texte | Vor Nutzung unbedingt prüfen |
