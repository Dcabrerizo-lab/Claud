# Store-Texte in 13 Sprachen

Stand: 01.12.2026 (Benchmark-Umsetzung, Paket „vorlesen“). Gilt für das **nächste Update** (erste Version mit Vorlesen in SoLo); bis dahin gelten die deutschen Texte in `docs/STORE.md`.
Deutsch ist die Hauptsprache; die übrigen 12 Sprachen sind von Claude übersetzt und **nicht muttersprachlich geprüft** (wie in der App: besonders Dari, Farsi, Paschtu, Somali, Französisch). Jede Übersetzung sagt deshalb selbst, dass Übersetzungen Fehler enthalten können.

| Regel | Umsetzung |
|---|---|
| Zahl der Leistungen | 32 (`test/karten.js`), in Kurzbeschreibung und Beschreibung jeder Sprache |
| Pflege-Sprachen | Stand dieser Texte (1.10): Pflege in 11 Sprachen, Paschtu und Somali Deutsch. **Seit 02.12.2026 (Entscheidung David) hat SoLo Pflege in allen 13 Sprachen** (`src/lang/pflege/ps.json`, `so.json`); nur SoLo Pflege & Rente zeigt Pflege auf Paschtu und Somali weiter auf Deutsch. Bei der nächsten Überarbeitung den Satz „Pflege auf Paschtu und Somali noch deutsch“ aus den SoLo-Beschreibungen streichen. |
| Vorlesen | nur mit Gerätestimme; jede Beschreibung sagt „wenn das Gerät eine Stimme für die Sprache hat“ (Paschtu, Somali und Dari haben auf vielen Geräten keine) |
| Datenschutz | „Deine Angaben bleiben auf dem Gerät“, nicht „keine Datenübertragung“: Android-Texterkennung (ML Kit) sendet laut Google Diagnosedaten (siehe `docs/STORE.md`, Datensicherheit) |
| Pflichtzeile Google Play | Quellen und „keine App einer Behörde“ am Ende jeder Beschreibung (answer/9514050, siehe `docs/STORE.md`) |
| Anrede | Du; Dari, Farsi, Paschtu höflich (wie in der App) |
| Store-Sprachen | Google Play und App Store bieten nicht jede Sprache an (App Store z. B. kein Dari, Farsi, Paschtu, Somali). Nur eintragen, wo die Sprache wählbar ist. Arabisch, Farsi und Dari sind rechts-nach-links: Text unverändert einfügen. |
| Neuigkeiten | nennen nur das Vorlesen. **Vor dem Release** um die Neuerungen der übrigen gemergten Benchmark-Pakete ergänzen (Platz: je Sprache etwa 190 Zeichen) |

Zeichenzahlen per Skript gezählt (Unicode-Zeichen, Zeilenumbrüche mitgezählt); `test/test-store-sprachen.js` prüft Grenzen, Kartenzahl, Pflege-Hinweis, Quellenzeile und dass alle 13 Sprachen da sind.


---

## Deutsch (`de`)

### Google Play: Kurzbeschreibung (max. 80)

```
32 Sozialleistungen prüfen, Briefe vom Amt verstehen, Geld planen. Offline.
```
(75 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Steht dir Wohngeld zu? Kinderzuschlag? Grundsicherung? SoLo prüft in etwa 5 Minuten 32 Sozialleistungen und Vergünstigungen. Du siehst, was wahrscheinlich, möglich oder unwahrscheinlich ist, mit den nächsten Schritten, der zuständigen Stelle und den nötigen Unterlagen.

Einfach zu bedienen
Eine Frage pro Seite oder alles auf einer Seite. Zuerst steht, was jetzt zählt. Details klappst du auf.

Was die App prüft
Unter anderem Kindergeld, Elterngeld, Wohngeld, Kinderzuschlag, Grundsicherungsgeld, Arbeitslosengeld, Krankengeld, Bildung und Teilhabe, Unterhaltsvorschuss, Grundsicherung im Alter, BAföG, Pflegegeld, Hilfe zur Pflege, Leistungen bei Behinderung, Wohnberechtigungsschein und Befreiung vom Rundfunkbeitrag.

Brief vom Amt?
Scanne den Bescheid oder trage die Zahlen ein. SoLo rechnet nach, zeigt Abweichungen und hilft beim Widerspruch. Die App findet Fristen und erklärt Formulare.

Anträge und Mein Ordner
SoLo schreibt formlose Anträge auf Deutsch. Damit sicherst du bei vielen Leistungen den Startmonat. Speichere Vorgänge mit PIN und behalte Fristen und Unterlagen im Blick.

Geld, Schulden und Pflege
Erste Schritte bei Pfändung, Mahnbescheid und Stromsperre, P-Konto, Haushaltsplan, Netto aus Brutto und Spartipps. Pflege: Leistungen je Pflegegrad und den Pflegegrad selbst einschätzen.

Für alle gemacht
13 Sprachen und Einfache Sprache: Deutsch, Englisch, Türkisch, Arabisch, Russisch, Ukrainisch, Polnisch, Rumänisch, Französisch, Dari, Farsi, Paschtu und Somali. Amtsbegriffe bleiben deutsch. Der Bereich Pflege ist auf Paschtu und Somali noch deutsch. Große Schrift, Hell- und Dunkelmodus, starke Kontraste. Auf Wunsch liest SoLo vor, mit der Stimme deines Geräts, wenn es eine Stimme für deine Sprache hat.

Deine Daten bleiben bei dir
Keine Anmeldung, keine Werbung, kein Tracking. Deine Angaben werden offline auf deinem Gerät berechnet und gespeichert, auch beim Scannen von Briefen.

Für ganz Deutschland
Alle Bundesländer. In Bayern nennt SoLo die zuständige Stelle mit Anschrift, sonst die Art der Stelle oder die Anschrift des Kreises.

Wichtig: SoLo ist eine Orientierung, keine Rechtsberatung. Über deinen Anspruch entscheidet die zuständige Stelle.

Quellen: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo ist keine App einer Behörde.
```
(2.332 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Neu: SoLo liest vor. Tippe auf den Lautsprecher oben auf einer Seite oder in einer Ergebnis-Karte. Es spricht die Stimme deines Geräts, auch ohne Internet. Langsamer vorlesen oder den Knopf ausblenden: Einstellungen → Anzeige und Sprache. Hat dein Gerät keine Stimme für deine Sprache, steht dort ein Hinweis.
```
(309 Zeichen)

### App Store: Untertitel (max. 30)

```
Hilfen finden, Briefe prüfen
```
(28 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Bürgergeld,Grundsicherung,Kinderzuschlag,Bescheid,Widerspruch,Pflegegrad,Pfändung,Vorlesen
```
(99 Zeichen)


---

## Englisch (`en`)

### Google Play: Kurzbeschreibung (max. 80)

```
Check 32 social benefits in Germany, understand letters from offices. Offline.
```
(78 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Are you entitled to housing benefit (Wohngeld)? Child supplement (Kinderzuschlag)? Basic income support (Grundsicherung)? In about 5 minutes SoLo checks 32 social benefits and reductions in Germany. You see what is likely, possible or unlikely, with the next steps, the office in charge and the documents you need.

Easy to use
One question per page or everything on one page. What matters now comes first. Tap to open the details.

What the app checks
Including child benefit, parental allowance, housing benefit, child supplement, basic income support, unemployment benefit, sickness benefit, education and participation, advance maintenance payments, basic income in old age, BAföG, care allowance, help with care, benefits for people with disabilities, the housing entitlement certificate (WBS) and exemption from the broadcasting fee.

A letter from an office?
Scan the decision or enter the numbers. SoLo recalculates, shows differences and helps with an objection. The app finds deadlines and explains forms.

Applications and My folder
SoLo writes informal applications in German. For many benefits this secures the month you start from. Save cases with a PIN and keep track of deadlines and documents.

Money, debts and care
First steps for account seizure, payment orders and power cuts, P-account, budget planner, net from gross pay and saving tips. Care: benefits for each care level and estimating the care level yourself.

Made for everyone
13 languages and plain German: German, English, Turkish, Arabic, Russian, Ukrainian, Polish, Romanian, French, Dari, Farsi, Pashto and Somali. Official terms stay in German. The care section is still in German in Pashto and Somali. Translations may contain errors. Large text, light and dark mode, strong contrast. If you like, SoLo reads aloud with your device's voice, if it has a voice for your language.

Your data stays with you
No sign-up, no ads, no tracking. Your information is calculated and stored offline on your device, also when you scan letters.

For all of Germany
All federal states. In Bavaria SoLo names the office in charge with its address, elsewhere the type of office or the address of the district.

Important: SoLo gives guidance, not legal advice. The office in charge decides on your entitlement.

Sources: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo is not a government app.
```
(2.421 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
New: SoLo reads aloud. Tap the speaker at the top of a page or in a result card. Your device's voice speaks, even without internet. To read more slowly or hide the button: Settings → Display and language. If your device has no voice for your language, you will see a note there.
```
(278 Zeichen)

### App Store: Untertitel (max. 30)

```
Benefits in Germany, offline
```
(28 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,benefits,Germany,housing,child,welfare,Jobcenter,appeal,care
```
(91 Zeichen)


---

## Türkisch (`tr`)

### Google Play: Kurzbeschreibung (max. 80)

```
32 sosyal yardımı kontrol et, resmi mektupları anla, bütçeni planla. Çevrimdışı.
```
(80 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Konut yardımı (Wohngeld) alabilir misin? Çocuk ek ödeneği (Kinderzuschlag)? Temel gelir desteği (Grundsicherung)? SoLo yaklaşık 5 dakikada Almanya'daki 32 sosyal yardımı ve indirimi kontrol eder. Neyin muhtemel, mümkün veya düşük ihtimalli olduğunu; sonraki adımları, yetkili kurumu ve gereken belgeleri görürsün.

Kolay kullanım
Her sayfada bir soru ya da her şey tek sayfada. Önce şu an önemli olan gelir. Ayrıntıları dokunarak açarsın.

Uygulamanın kontrol ettikleri
Aralarında: çocuk parası, ebeveyn parası, konut yardımı, çocuk ek ödeneği, temel gelir desteği, işsizlik parası, hastalık parası, eğitim ve katılım, nafaka avansı, yaşlılıkta temel güvence, BAföG, bakım parası, bakım yardımı, engellilere yönelik yardımlar, konut hak belgesi (WBS) ve yayın ücretinden muafiyet.

Kurumdan mektup mu geldi?
Kararı tara veya rakamları gir. SoLo yeniden hesaplar, farkları gösterir ve itirazda yardım eder. Uygulama süreleri bulur ve formları açıklar.

Başvurular ve Klasörüm
SoLo Almanca serbest biçimli başvurular yazar. Birçok yardımda böylece başlangıç ayını güvenceye alırsın. Dosyalarını PIN ile kaydet, süreleri ve belgeleri takip et.

Para, borçlar ve bakım
Hesap haczi, ödeme emri ve elektrik kesintisinde ilk adımlar, P-hesabı, bütçe planı, brütten nete hesaplama ve tasarruf ipuçları. Bakım: bakım derecesine göre yardımlar ve bakım derecesini kendin tahmin etme.

Herkes için
13 dil ve Kolay Almanca: Almanca, İngilizce, Türkçe, Arapça, Rusça, Ukraynaca, Lehçe, Rumence, Fransızca, Darice, Farsça, Peştuca ve Somalice. Resmi terimler Almanca kalır. Bakım bölümü Peştuca ve Somalicede henüz Almanca. Çeviriler hata içerebilir. Büyük yazı, açık ve koyu mod, güçlü kontrast. İstersen SoLo, cihazında dilin için bir ses varsa, cihazının sesiyle sesli okur.

Verilerin sende kalır
Kayıt yok, reklam yok, takip yok. Bilgilerin cihazında çevrimdışı hesaplanır ve saklanır, mektup tararken de.

Tüm Almanya için
Tüm eyaletler. Bavyera'da SoLo yetkili kurumu adresiyle verir, diğer yerlerde kurumun türünü veya ilçenin adresini.

Önemli: SoLo bir yol göstericidir, hukuki danışmanlık değildir. Hakkın hakkında yetkili kurum karar verir.

Kaynaklar: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo bir devlet kurumunun uygulaması değildir.
```
(2.300 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Yeni: SoLo sesli okur. Bir sayfanın üstündeki veya bir sonuç kartındaki hoparlöre dokun. Cihazının sesi okur, internet olmadan da. Daha yavaş okutmak veya düğmeyi gizlemek için: Ayarlar → Görünüm ve dil. Cihazında dilin için ses yoksa orada bir uyarı görürsün.
```
(260 Zeichen)

### App Store: Untertitel (max. 30)

```
Almanya'da sosyal yardımlar
```
(27 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Almanya,sosyal yardım,çocuk parası,kira yardımı,Jobcenter,itiraz
```
(95 Zeichen)


---

## Arabisch (`ar`)

### Google Play: Kurzbeschreibung (max. 80)

```
افحص 32 مساعدة اجتماعية في ألمانيا وافهم رسائل الدوائر الرسمية. دون إنترنت.
```
(75 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
هل يحق لك بدل السكن (Wohngeld)؟ أو علاوة الأطفال (Kinderzuschlag)؟ أو الضمان الأساسي (Grundsicherung)؟ يفحص SoLo في نحو 5 دقائق 32 مساعدة اجتماعية وتخفيضًا في ألمانيا. ترى ما هو مرجّح أو ممكن أو غير مرجّح، مع الخطوات التالية والجهة المختصة والمستندات اللازمة.

سهل الاستخدام
سؤال واحد في كل صفحة أو كل شيء في صفحة واحدة. يظهر أولًا ما يهم الآن، وتفتح التفاصيل بلمسة.

ما يفحصه التطبيق
منها: إعانة الأطفال، وإعانة الوالدين، وبدل السكن، وعلاوة الأطفال، ومال الضمان الأساسي، وإعانة البطالة، وإعانة المرض، والتعليم والمشاركة، وسلفة النفقة، والضمان الأساسي في الشيخوخة، وBAföG، وإعانة الرعاية، والمساعدة في الرعاية، ومساعدات ذوي الإعاقة، وشهادة استحقاق السكن (WBS)، والإعفاء من رسوم البث.

رسالة من دائرة رسمية؟
امسح القرار ضوئيًا أو أدخل الأرقام. يعيد SoLo الحساب ويُظهر الفروق ويساعدك في الاعتراض. ويجد التطبيق المواعيد النهائية ويشرح النماذج.

الطلبات وملفي
يكتب SoLo طلبات غير رسمية بالألمانية. بذلك تضمن في كثير من المساعدات شهر البداية. احفظ ملفاتك برمز PIN وتابع المواعيد والمستندات.

المال والديون والرعاية
خطوات أولى عند حجز الحساب وأمر الدفع وقطع الكهرباء، وحساب الحماية من الحجز (P-Konto)، وخطة الميزانية، وصافي الأجر من الإجمالي، ونصائح للتوفير. الرعاية: المساعدات حسب درجة الرعاية وتقدير درجة الرعاية بنفسك.

للجميع
13 لغة والألمانية المبسطة: الألمانية والإنجليزية والتركية والعربية والروسية والأوكرانية والبولندية والرومانية والفرنسية والدارية والفارسية والبشتو والصومالية. تبقى المصطلحات الرسمية بالألمانية. قسم الرعاية ما زال بالألمانية في البشتو والصومالية. قد تحتوي الترجمات على أخطاء. خط كبير، ووضع فاتح وداكن، وتباين قوي. وإن أردت يقرأ SoLo بصوت عالٍ بصوت جهازك، إذا كان فيه صوت للغتك.

بياناتك تبقى معك
لا تسجيل، لا إعلانات، لا تتبع. تُحسب بياناتك وتُحفظ دون إنترنت على جهازك، حتى عند مسح الرسائل.

لكل ألمانيا
كل الولايات. في بافاريا يذكر SoLo الجهة المختصة مع عنوانها، وفي غيرها نوع الجهة أو عنوان الدائرة (Kreis).

مهم: SoLo توجيه، وليس استشارة قانونية. الجهة المختصة هي التي تقرر بشأن استحقاقك.

المصادر: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo ليس تطبيقًا لجهة حكومية.
```
(2.057 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
جديد: SoLo يقرأ بصوت عالٍ. المس مكبّر الصوت أعلى الصفحة أو في بطاقة النتيجة. يتكلم صوت جهازك، حتى دون إنترنت. للقراءة ببطء أو لإخفاء الزر: الإعدادات ← العرض واللغة. إذا لم يكن في جهازك صوت للغتك، تجد هناك ملاحظة.
```
(212 Zeichen)

### App Store: Untertitel (max. 30)

```
مساعدات اجتماعية في ألمانيا
```
(27 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,ألمانيا,مساعدات,إعانة الأطفال,بدل السكن,جوب سنتر,اعتراض,رعاية
```
(92 Zeichen)


---

## Russisch (`ru`)

### Google Play: Kurzbeschreibung (max. 80)

```
Проверь 32 соцвыплаты в Германии, пойми письма из ведомств. Без интернета.
```
(74 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Положено ли тебе жилищное пособие (Wohngeld)? Детская надбавка (Kinderzuschlag)? Базовое обеспечение (Grundsicherung)? Примерно за 5 минут SoLo проверяет 32 социальные выплаты и льготы в Германии. Ты видишь, что вероятно, возможно или маловероятно, а также следующие шаги, ответственное ведомство и нужные документы.

Просто пользоваться
Один вопрос на странице или всё на одной странице. Сначала главное, подробности открываются касанием.

Что проверяет приложение
В том числе детское пособие, родительское пособие, жилищное пособие, детскую надбавку, базовое обеспечение, пособие по безработице, больничное пособие, образование и участие, аванс алиментов, базовое обеспечение в старости, BAföG, пособие по уходу, помощь по уходу, выплаты при инвалидности, справку на социальное жильё (WBS) и освобождение от взноса за радио и ТВ.

Письмо из ведомства?
Отсканируй решение или введи цифры. SoLo пересчитает, покажет расхождения и поможет с возражением. Приложение находит сроки и объясняет формуляры.

Заявления и «Моя папка»
SoLo пишет неформальные заявления на немецком. Так для многих выплат ты сохраняешь месяц начала. Сохраняй дела с PIN-кодом и следи за сроками и документами.

Деньги, долги и уход
Первые шаги при аресте счёта, судебном приказе о платеже и отключении электричества, P-счёт, план бюджета, нетто из брутто и советы по экономии. Уход: выплаты по степеням ухода и самостоятельная оценка степени ухода.

Для всех
13 языков и простой немецкий: немецкий, английский, турецкий, арабский, русский, украинский, польский, румынский, французский, дари, фарси, пушту и сомали. Официальные термины остаются на немецком. Раздел об уходе на пушту и сомали пока на немецком. В переводах возможны ошибки. Крупный шрифт, светлая и тёмная тема, сильный контраст. По желанию SoLo читает вслух голосом твоего устройства, если на нём есть голос для твоего языка.

Твои данные остаются у тебя
Без регистрации, без рекламы, без отслеживания. Твои данные рассчитываются и хранятся офлайн на твоём устройстве, в том числе при сканировании писем.

Для всей Германии
Все федеральные земли. В Баварии SoLo называет ответственное ведомство с адресом, в других землях — тип ведомства или адрес района.

Важно: SoLo даёт ориентировку, а не юридическую консультацию. О твоём праве решает ответственное ведомство.

Источники: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo — не приложение государственного органа.
```
(2.463 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Новое: SoLo читает вслух. Нажми на динамик вверху страницы или в карточке результата. Говорит голос твоего устройства, даже без интернета. Читать медленнее или скрыть кнопку: Настройки → Отображение и язык. Если на устройстве нет голоса для твоего языка, там будет подсказка.
```
(275 Zeichen)

### App Store: Untertitel (max. 30)

```
Соцвыплаты в Германии
```
(21 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Германия,пособие,жилищное пособие,детские,Jobcenter,возражение
```
(93 Zeichen)


---

## Ukrainisch (`uk`)

### Google Play: Kurzbeschreibung (max. 80)

```
Перевір 32 соцвиплати в Німеччині, зрозумій листи з установ. Без інтернету.
```
(75 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Чи маєш ти право на житлову допомогу (Wohngeld)? Дитячу надбавку (Kinderzuschlag)? Базове забезпечення (Grundsicherung)? Приблизно за 5 хвилин SoLo перевіряє 32 соціальні виплати та пільги в Німеччині. Ти бачиш, що ймовірно, можливо чи малоймовірно, а також наступні кроки, відповідальну установу й потрібні документи.

Просто користуватися
Одне питання на сторінці або все на одній сторінці. Спершу головне, подробиці відкриваються дотиком.

Що перевіряє застосунок
Зокрема дитячу допомогу, батьківську допомогу, житлову допомогу, дитячу надбавку, базове забезпечення, допомогу з безробіття, допомогу через хворобу, освіту й участь, аванс аліментів, базове забезпечення в старості, BAföG, допомогу на догляд, допомогу з догляду, виплати при інвалідності, довідку на соціальне житло (WBS) і звільнення від внеску за радіо й ТБ.

Лист з установи?
Відскануй рішення або введи цифри. SoLo перерахує, покаже розбіжності й допоможе із запереченням. Застосунок знаходить строки й пояснює формуляри.

Заяви та «Моя папка»
SoLo пише неформальні заяви німецькою. Так для багатьох виплат ти зберігаєш місяць початку. Зберігай справи з PIN-кодом і стеж за строками та документами.

Гроші, борги й догляд
Перші кроки при арешті рахунку, судовому наказі про сплату й відключенні електрики, P-рахунок, план бюджету, нетто з брутто й поради з економії. Догляд: виплати за ступенями догляду й самостійна оцінка ступеня догляду.

Для всіх
13 мов і проста німецька: німецька, англійська, турецька, арабська, російська, українська, польська, румунська, французька, дарі, фарсі, пушту й сомалі. Офіційні терміни залишаються німецькою. Розділ про догляд пушту й сомалі поки німецькою. У перекладах можливі помилки. Великий шрифт, світла й темна тема, сильний контраст. За бажанням SoLo читає вголос голосом твого пристрою, якщо на ньому є голос для твоєї мови.

Твої дані залишаються в тебе
Без реєстрації, без реклами, без стеження. Твої дані обчислюються й зберігаються офлайн на твоєму пристрої, також під час сканування листів.

Для всієї Німеччини
Усі федеральні землі. У Баварії SoLo називає відповідальну установу з адресою, в інших землях — тип установи або адресу району.

Важливо: SoLo дає орієнтацію, а не юридичну консультацію. Про твоє право вирішує відповідальна установа.

Джерела: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo — не застосунок державного органу.
```
(2.418 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Нове: SoLo читає вголос. Торкнися динаміка вгорі сторінки або в картці результату. Говорить голос твого пристрою, навіть без інтернету. Читати повільніше або сховати кнопку: Налаштування → Відображення і мова. Якщо на пристрої немає голосу для твоєї мови, там буде підказка.
```
(274 Zeichen)

### App Store: Untertitel (max. 30)

```
Соцвиплати в Німеччині
```
(22 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Німеччина,допомога,житлова допомога,дитячі,Jobcenter,заперечення
```
(95 Zeichen)


---

## Polnisch (`pl`)

### Google Play: Kurzbeschreibung (max. 80)

```
Sprawdź 32 świadczenia socjalne w Niemczech, zrozum pisma z urzędu. Offline.
```
(76 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Czy przysługuje ci dodatek mieszkaniowy (Wohngeld)? Dodatek na dziecko (Kinderzuschlag)? Zabezpieczenie podstawowe (Grundsicherung)? W około 5 minut SoLo sprawdza 32 świadczenia socjalne i ulgi w Niemczech. Widzisz, co jest prawdopodobne, możliwe lub mało prawdopodobne, a także kolejne kroki, właściwy urząd i potrzebne dokumenty.

Łatwa obsługa
Jedno pytanie na stronę albo wszystko na jednej stronie. Najpierw to, co ważne teraz, szczegóły rozwijasz dotknięciem.

Co sprawdza aplikacja
Między innymi zasiłek na dziecko, zasiłek rodzicielski, dodatek mieszkaniowy, dodatek na dziecko, zabezpieczenie podstawowe, zasiłek dla bezrobotnych, zasiłek chorobowy, edukację i uczestnictwo, zaliczkę alimentacyjną, zabezpieczenie na starość, BAföG, zasiłek pielęgnacyjny, pomoc w opiece, świadczenia dla osób z niepełnosprawnością, zaświadczenie o prawie do mieszkania socjalnego (WBS) i zwolnienie z opłaty abonamentowej.

Pismo z urzędu?
Zeskanuj decyzję albo wpisz liczby. SoLo przelicza, pokazuje różnice i pomaga w odwołaniu. Aplikacja znajduje terminy i objaśnia formularze.

Wnioski i Mój folder
SoLo pisze nieformalne wnioski po niemiecku. Dzięki temu przy wielu świadczeniach zabezpieczasz miesiąc rozpoczęcia. Zapisuj sprawy z PIN-em i pilnuj terminów i dokumentów.

Pieniądze, długi i opieka
Pierwsze kroki przy zajęciu konta, nakazie zapłaty i odcięciu prądu, konto P, plan budżetu, netto z brutto i porady oszczędnościowe. Opieka: świadczenia według stopnia opieki i samodzielna ocena stopnia opieki.

Dla wszystkich
13 języków i prosty niemiecki: niemiecki, angielski, turecki, arabski, rosyjski, ukraiński, polski, rumuński, francuski, dari, farsi, paszto i somalijski. Terminy urzędowe pozostają po niemiecku. Dział opieki w paszto i somalijskim jest jeszcze po niemiecku. Tłumaczenia mogą zawierać błędy. Duża czcionka, tryb jasny i ciemny, mocny kontrast. Na życzenie SoLo czyta na głos głosem twojego urządzenia, jeśli ma ono głos dla twojego języka.

Twoje dane zostają u ciebie
Bez rejestracji, bez reklam, bez śledzenia. Twoje dane są liczone i zapisywane offline na twoim urządzeniu, także przy skanowaniu pism.

Dla całych Niemiec
Wszystkie kraje związkowe. W Bawarii SoLo podaje właściwy urząd z adresem, gdzie indziej rodzaj urzędu lub adres powiatu.

Ważne: SoLo daje orientację, nie jest poradą prawną. O twoim prawie decyduje właściwy urząd.

Źródła: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo nie jest aplikacją urzędu.
```
(2.507 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Nowość: SoLo czyta na głos. Dotknij głośnika u góry strony lub w karcie wyniku. Mówi głos twojego urządzenia, także bez internetu. Wolniejsze czytanie lub ukrycie przycisku: Ustawienia → Wyświetlanie i język. Jeśli urządzenie nie ma głosu dla twojego języka, zobaczysz tam informację.
```
(284 Zeichen)

### App Store: Untertitel (max. 30)

```
Świadczenia w Niemczech
```
(23 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Niemcy,świadczenia,zasiłek,dodatek mieszkaniowy,Jobcenter,odwołanie
```
(98 Zeichen)


---

## Rumänisch (`ro`)

### Google Play: Kurzbeschreibung (max. 80)

```
Verifică 32 de prestații sociale în Germania, înțelege scrisorile. Offline.
```
(75 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Ai dreptul la ajutor pentru locuință (Wohngeld)? La supliment pentru copii (Kinderzuschlag)? La venit minim garantat (Grundsicherung)? În circa 5 minute, SoLo verifică 32 de prestații sociale și reduceri în Germania. Vezi ce este probabil, posibil sau puțin probabil, cu pașii următori, autoritatea competentă și actele necesare.

Ușor de folosit
O întrebare pe pagină sau totul pe o singură pagină. Mai întâi ce contează acum, detaliile le deschizi cu o atingere.

Ce verifică aplicația
Printre altele: alocația pentru copii, indemnizația parentală, ajutorul pentru locuință, suplimentul pentru copii, venitul minim garantat, ajutorul de șomaj, indemnizația de boală, educație și participare, avansul de pensie alimentară, venitul minim la bătrânețe, BAföG, indemnizația de îngrijire, ajutorul pentru îngrijire, prestații pentru persoane cu dizabilități, certificatul pentru locuință socială (WBS) și scutirea de taxa radio-TV.

Scrisoare de la o autoritate?
Scanează decizia sau introdu cifrele. SoLo recalculează, arată diferențele și te ajută cu contestația. Aplicația găsește termenele și explică formularele.

Cereri și Dosarul meu
SoLo scrie cereri informale în germană. Așa îți asiguri la multe prestații luna de început. Salvează dosarele cu PIN și urmărește termenele și actele.

Bani, datorii și îngrijire
Primii pași la poprirea contului, somația de plată și debranșarea curentului, contul P, planul de buget, net din brut și sfaturi de economisire. Îngrijire: prestații pe grade de îngrijire și estimarea singur a gradului de îngrijire.

Pentru toți
13 limbi și germană simplă: germană, engleză, turcă, arabă, rusă, ucraineană, poloneză, română, franceză, dari, farsi, paștună și somaleză. Termenii oficiali rămân în germană. Secțiunea despre îngrijire este încă în germană în paștună și somaleză. Traducerile pot conține greșeli. Text mare, mod luminos și întunecat, contrast puternic. Dacă vrei, SoLo citește cu voce tare cu vocea dispozitivului tău, dacă are o voce pentru limba ta.

Datele tale rămân la tine
Fără cont, fără reclame, fără urmărire. Datele tale sunt calculate și salvate offline pe dispozitivul tău, și când scanezi scrisori.

Pentru toată Germania
Toate landurile. În Bavaria, SoLo numește autoritatea competentă cu adresa ei, în rest tipul autorității sau adresa districtului.

Important: SoLo oferă orientare, nu consultanță juridică. Despre dreptul tău decide autoritatea competentă.

Surse: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo nu este o aplicație a unei autorități.
```
(2.575 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Nou: SoLo citește cu voce tare. Atinge difuzorul din partea de sus a unei pagini sau dintr-un card de rezultat. Vorbește vocea dispozitivului tău, și fără internet. Pentru citire mai lentă sau pentru a ascunde butonul: Setări → Afișare și limbă. Dacă dispozitivul nu are o voce pentru limba ta, vezi acolo o notă.
```
(313 Zeichen)

### App Store: Untertitel (max. 30)

```
Prestații sociale în Germania
```
(29 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Germania,ajutor social,alocație,chirie,Jobcenter,contestație
```
(91 Zeichen)


---

## Französisch (`fr`)

### Google Play: Kurzbeschreibung (max. 80)

```
Vérifie 32 aides sociales en Allemagne, comprends les courriers. Hors ligne.
```
(76 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
As-tu droit à l’aide au logement (Wohngeld) ? Au complément pour enfants (Kinderzuschlag) ? Au revenu minimum (Grundsicherung) ? En 5 minutes environ, SoLo vérifie 32 aides sociales et réductions en Allemagne. Tu vois ce qui est probable, possible ou peu probable, avec les prochaines étapes, le service compétent et les documents nécessaires.

Simple à utiliser
Une question par page ou tout sur une page. D’abord l’essentiel, les détails s’ouvrent d’un geste.

Ce que l’application vérifie
Entre autres les allocations familiales, l’allocation parentale, l’aide au logement, le complément pour enfants, le revenu minimum, l’allocation chômage, les indemnités maladie, éducation et participation, l’avance sur pension alimentaire, le minimum vieillesse, le BAföG, l’allocation de soins, l’aide aux soins, les aides liées au handicap, le certificat de logement social (WBS) et l’exonération de la redevance audiovisuelle.

Un courrier de l’administration ?
Scanne la décision ou saisis les chiffres. SoLo recalcule, montre les écarts et t’aide pour le recours. L’application trouve les délais et explique les formulaires.

Demandes et Mon dossier
SoLo rédige des demandes libres en allemand. Pour beaucoup d’aides, tu garantis ainsi le mois de départ. Enregistre tes dossiers avec un code PIN et garde l’œil sur les délais et les documents.

Argent, dettes et soins
Premiers pas en cas de saisie sur compte, d’injonction de payer ou de coupure d’électricité, compte P, budget, net à partir du brut et conseils d’économie. Soins : aides selon le degré de dépendance et estimation du degré par toi-même.

Pour tout le monde
13 langues et allemand simplifié : allemand, anglais, turc, arabe, russe, ukrainien, polonais, roumain, français, dari, farsi, pachto et somali. Les termes officiels restent en allemand. La partie soins est encore en allemand en pachto et en somali. Les traductions peuvent contenir des erreurs. Grand texte, mode clair et sombre, contraste élevé. Si tu veux, SoLo lit à voix haute avec la voix de ton appareil, s’il a une voix pour ta langue.

Tes données restent chez toi
Pas d’inscription, pas de publicité, pas de pistage. Tes informations sont calculées et enregistrées hors ligne sur ton appareil, même quand tu scannes un courrier.

Pour toute l’Allemagne
Tous les Länder. En Bavière, SoLo indique le service compétent avec son adresse, ailleurs le type de service ou l’adresse de l’arrondissement.

Important : SoLo est une orientation, pas un conseil juridique. C’est le service compétent qui décide de ton droit.

Sources : gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo n’est pas une application d’une administration.
```
(2.711 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Nouveau : SoLo lit à voix haute. Touche le haut-parleur en haut d’une page ou dans une carte de résultat. La voix de ton appareil parle, même sans internet. Pour lire plus lentement ou masquer le bouton : Paramètres → Affichage et langue. Si ton appareil n’a pas de voix pour ta langue, une note s’y affiche.
```
(308 Zeichen)

### App Store: Untertitel (max. 30)

```
Aides sociales en Allemagne
```
(27 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Allemagne,aide sociale,allocations,logement,Jobcenter,recours
```
(92 Zeichen)


---

## Dari (`fa-AF`)

### Google Play: Kurzbeschreibung (max. 80)

```
32 کمک اجتماعی در آلمان را بررسی کنید و نامه‌های اداری را بفهمید. آفلاین.
```
(73 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
آیا کمک‌هزینه مسکن (Wohngeld) به شما تعلق می‌گیرد؟ مکمل طفل (Kinderzuschlag)؟ تأمین پایه (Grundsicherung)؟ SoLo در حدود 5 دقیقه 32 کمک اجتماعی و تخفیف در آلمان را بررسی می‌کند. می‌بینید چه چیزی محتمل، ممکن یا نامحتمل است، همراه با گام‌های بعدی، اداره مسئول و مدارک لازم.

استفاده آسان
یک سؤال در هر صفحه یا همه در یک صفحه. اول آنچه اکنون مهم است، جزئیات با یک لمس باز می‌شود.

آنچه اپلیکیشن بررسی می‌کند
از جمله کمک‌هزینه طفل، کمک‌هزینه والدین، کمک‌هزینه مسکن، مکمل طفل، پول تأمین پایه، پول بیکاری، کمک‌هزینه بیماری، آموزش و مشارکت، پیش‌پرداخت نفقه، تأمین پایه در سالمندی، BAföG، کمک‌هزینه مراقبت، کمک برای مراقبت، کمک‌های ویژه افراد دارای معلولیت، گواهی حق مسکن اجتماعی (WBS) و معافیت از هزینه رادیو و تلویزیون.

نامه از اداره؟
تصمیم اداره را اسکن کنید یا اعداد را وارد کنید. SoLo دوباره حساب می‌کند، تفاوت‌ها را نشان می‌دهد و در اعتراض کمک می‌کند. اپلیکیشن مهلت‌ها را پیدا می‌کند و فرم‌ها را توضیح می‌دهد.

درخواست‌ها و پوشهٔ من
SoLo درخواست‌های غیررسمی به آلمانی می‌نویسد. با این کار برای بسیاری از کمک‌ها ماه شروع را حفظ می‌کنید. پرونده‌ها را با PIN ذخیره کنید و مهلت‌ها و مدارک را زیر نظر داشته باشید.

پول، بدهی و مراقبت
گام‌های نخست هنگام توقیف حساب، حکم پرداخت و قطع برق، حساب P، پلان بودجه، خالص از ناخالص و نکته‌های صرفه‌جویی. مراقبت: کمک‌ها بر اساس درجه مراقبت و تخمین درجه مراقبت توسط خودتان.

برای همه
13 زبان و آلمانی ساده: آلمانی، انگلیسی، ترکی، عربی، روسی، اوکراینی، لهستانی، رومانیایی، فرانسوی، دری، فارسی، پشتو و سومالیایی. اصطلاحات اداری آلمانی می‌مانند. بخش مراقبت در پشتو و سومالیایی هنوز آلمانی است. ترجمه‌ها ممکن است اشتباه داشته باشند. متن بزرگ، حالت روشن و تیره، کنتراست قوی. در صورت تمایل SoLo با صدای دستگاه شما بلند می‌خواند، اگر دستگاه برای زبان شما صدا داشته باشد.

داده‌های شما نزد خودتان می‌ماند
بدون ثبت‌نام، بدون اعلانات، بدون تعقیب. معلومات شما به‌صورت آفلاین روی دستگاهتان محاسبه و ذخیره می‌شود، حتی هنگام اسکن نامه‌ها.

برای سراسر آلمان
همه ایالت‌ها. در بایرن SoLo اداره مسئول را با آدرس آن نام می‌برد و در جاهای دیگر نوع اداره یا آدرس بخش (Kreis) را.

مهم: SoLo رهنمایی است، نه مشوره حقوقی. درباره حق شما اداره مسئول تصمیم می‌گیرد.

منابع: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo اپلیکیشن یک اداره دولتی نیست.
```
(2.215 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
تازه: SoLo با صدای بلند می‌خواند. روی بلندگو در بالای صفحه یا در کارت نتیجه بزنید. صدای دستگاه شما می‌خواند، حتی بدون انترنت. برای خواندن آهسته‌تر یا پنهان کردن دکمه: تنظیمات ← نمایش و زبان. اگر دستگاه برای زبان شما صدا نداشته باشد، آنجا یک توضیح می‌بینید.
```
(256 Zeichen)

### App Store: Untertitel (max. 30)

```
کمک‌های اجتماعی در آلمان
```
(24 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,آلمان,کمک اجتماعی,کمک مصرف خانه,پول اطفال,جاب سنتر,اعتراض
```
(88 Zeichen)


---

## Farsi (`fa`)

### Google Play: Kurzbeschreibung (max. 80)

```
32 کمک اجتماعی در آلمان را بررسی کنید و نامه‌های اداری را بفهمید. آفلاین.
```
(73 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
آیا کمک‌هزینه مسکن (Wohngeld) به شما تعلق می‌گیرد؟ مکمل کودک (Kinderzuschlag)؟ تأمین پایه (Grundsicherung)؟ SoLo در حدود 5 دقیقه 32 کمک اجتماعی و تخفیف در آلمان را بررسی می‌کند. می‌بینید چه چیزی محتمل، ممکن یا نامحتمل است، همراه با گام‌های بعدی، اداره مسئول و مدارک لازم.

استفاده آسان
یک سؤال در هر صفحه یا همه در یک صفحه. اول آنچه اکنون مهم است، جزئیات با یک لمس باز می‌شود.

آنچه برنامه بررسی می‌کند
از جمله پول کودک، کمک‌هزینه والدین، کمک‌هزینه مسکن، مکمل کودک، پول تأمین پایه، پول بیکاری، کمک‌هزینه بیماری، آموزش و مشارکت، پیش‌پرداخت نفقه، تأمین پایه در سالمندی، BAföG، کمک‌هزینه مراقبت، کمک برای مراقبت، کمک‌های ویژه افراد دارای معلولیت، گواهی حق مسکن اجتماعی (WBS) و معافیت از هزینه رادیو و تلویزیون.

نامه از اداره؟
تصمیم اداره را اسکن کنید یا اعداد را وارد کنید. SoLo دوباره حساب می‌کند، تفاوت‌ها را نشان می‌دهد و در اعتراض کمک می‌کند. برنامه مهلت‌ها را پیدا می‌کند و فرم‌ها را توضیح می‌دهد.

درخواست‌ها و پوشهٔ من
SoLo درخواست‌های غیررسمی به آلمانی می‌نویسد. با این کار برای بسیاری از کمک‌ها ماه شروع را حفظ می‌کنید. پرونده‌ها را با PIN ذخیره کنید و مهلت‌ها و مدارک را زیر نظر داشته باشید.

پول، بدهی و مراقبت
گام‌های نخست هنگام توقیف حساب، حکم پرداخت و قطع برق، حساب P، برنامه بودجه، خالص از ناخالص و نکته‌های صرفه‌جویی. مراقبت: کمک‌ها بر اساس درجه مراقبت و تخمین درجه مراقبت توسط خودتان.

برای همه
13 زبان و آلمانی ساده: آلمانی، انگلیسی، ترکی، عربی، روسی، اوکراینی، لهستانی، رومانیایی، فرانسوی، دری، فارسی، پشتو و سومالیایی. اصطلاحات اداری آلمانی می‌مانند. بخش مراقبت در پشتو و سومالیایی هنوز آلمانی است. ترجمه‌ها ممکن است اشتباه داشته باشند. متن بزرگ، حالت روشن و تیره، کنتراست قوی. در صورت تمایل SoLo با صدای دستگاه شما بلند می‌خواند، اگر دستگاه برای زبان شما صدا داشته باشد.

داده‌های شما نزد خودتان می‌ماند
بدون ثبت‌نام، بدون تبلیغات، بدون ردیابی. اطلاعات شما به‌صورت آفلاین روی دستگاهتان محاسبه و ذخیره می‌شود، حتی هنگام اسکن نامه‌ها.

برای سراسر آلمان
همه ایالت‌ها. در بایرن SoLo اداره مسئول را با نشانی آن نام می‌برد و در جاهای دیگر نوع اداره یا نشانی بخش (Kreis) را.

مهم: SoLo راهنمایی است، نه مشاوره حقوقی. درباره حق شما اداره مسئول تصمیم می‌گیرد.

منابع: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo برنامه یک اداره دولتی نیست.
```
(2.213 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
تازه: SoLo بلند می‌خواند. روی بلندگو در بالای صفحه یا در کارت نتیجه بزنید. صدای دستگاه شما می‌خواند، حتی بدون اینترنت. برای خواندن آهسته‌تر یا پنهان کردن دکمه: تنظیمات ← نمایش و زبان. اگر دستگاه برای زبان شما صدا نداشته باشد، آنجا یک توضیح می‌بینید.
```
(249 Zeichen)

### App Store: Untertitel (max. 30)

```
کمک‌های اجتماعی در آلمان
```
(24 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,آلمان,کمک اجتماعی,کمک هزینه مسکن,پول کودک,جاب سنتر,اعتراض
```
(88 Zeichen)


---

## Paschtu (`ps`)

### Google Play: Kurzbeschreibung (max. 80)

```
په آلمان کې 32 ټولنیزې مرستې وګورئ او د ادارو په لیکونو پوه شئ. آفلاین.
```
(71 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
ایا تاسو ته د کور مرسته (Wohngeld) رسېږي؟ د ماشوم اضافي مرسته (Kinderzuschlag)؟ بنسټیز تامین (Grundsicherung)؟ SoLo په شاوخوا 5 دقیقو کې په آلمان کې 32 ټولنیزې مرستې او تخفیفونه ګوري. تاسو وینئ چې څه احتمالي، ممکن یا لږ احتمالي دي، له راتلونکو ګامونو، مسؤلې ادارې او اړینو اسنادو سره.

اسانه کارول
په هره پاڼه کې یوه پوښتنه یا ټول په یوه پاڼه کې. لومړی هغه څه چې اوس مهم دي، جزئیات په یوه ټک خلاصېږي.

اپلیکیشن څه ګوري
د نورو په منځ کې: د ماشوم پیسې، د والدینو پیسې، د کور مرسته، د ماشوم اضافي مرسته، بنسټیز تامین، د بې‌کارۍ پیسې، د ناروغۍ پیسې، زده کړه او ګډون، د نفقې مخکې ورکړه، په زړښت کې بنسټیز تامین، BAföG، د پاملرنې پیسې، د پاملرنې مرسته، د معلولیت لرونکو کسانو مرستې، د ټولنیز کور د حق سند (WBS) او د راډیو او تلویزیون له فیس څخه معافیت.

له ادارې لیک؟
پرېکړه سکن کړئ یا شمېرې ولیکئ. SoLo بیا حساب کوي، توپیرونه ښيي او په اعتراض کې مرسته کوي. اپلیکیشن مهلتونه پیدا کوي او فورمې تشریح کوي.

غوښتنلیکونه او زما فولډر
SoLo په آلماني ژبه غیر رسمي غوښتنلیکونه لیکي. په دې سره د ډېرو مرستو لپاره د پیل میاشت خوندي کوئ. خپلې دوسیې له PIN سره خوندي کړئ او مهلتونه او اسناد وڅارئ.

پیسې، پورونه او پاملرنه
د حساب د بندیز، د تادیې د حکم او د برېښنا د قطع کېدو پر وخت لومړني ګامونه، P حساب، د بودجې پلان، له ناخالص څخه خالص او د سپما لارښوونې. پاملرنه: د پاملرنې د درجې له مخې مرستې او د پاملرنې د درجې پخپله اټکل.

د ټولو لپاره
13 ژبې او ساده آلماني: آلماني، انګلیسي، ترکي، عربي، روسي، اوکرایني، پولنډي، رومانیایي، فرانسوي، دري، فارسي، پښتو او سومالي. اداري اصطلاحات آلماني پاتې کېږي. د پاملرنې برخه په پښتو او سومالي کې لا هم آلماني ده. ژباړې ښايي تېروتنې ولري. لوی متن، روښانه او تیاره حالت، قوي کنتراست. که وغواړئ، SoLo ستاسو د وسیلې په غږ لوړ لولي، که وسیله ستاسو د ژبې لپاره غږ ولري.

ستاسو معلومات له تاسو سره پاتې کېږي
نه نوم لیکنه، نه اعلانونه، نه تعقیب. ستاسو معلومات له انټرنېټ پرته ستاسو په وسیله کې حسابېږي او ساتل کېږي، د لیکونو د سکن پر وخت هم.

د ټول آلمان لپاره
ټول ایالتونه. په بایرن کې SoLo مسؤله اداره له پتې سره ښيي، په نورو ځایونو کې د ادارې ډول یا د ولسوالۍ (Kreis) پته.

مهم: SoLo لارښوونه ده، حقوقي مشوره نه ده. ستاسو د حق په اړه مسؤله اداره پرېکړه کوي.

سرچینې: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo د کومې دولتي ادارې اپلیکیشن نه دی.
```
(2.228 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
نوی: SoLo په لوړ غږ لولي. د پاڼې په سر یا د پایلې په کارت کې پر سپیکر ټک وکړئ. ستاسو د وسیلې غږ لولي، له انټرنېټ پرته هم. د ورو لوستلو یا د تڼۍ پټولو لپاره: تنظیمات ← ښودنه او ژبه. که ستاسو وسیله ستاسو د ژبې لپاره غږ ونه لري، هلته یوه یادونه ګورئ.
```
(247 Zeichen)

### App Store: Untertitel (max. 30)

```
په آلمان کې ټولنیزې مرستې
```
(25 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,آلمان,ټولنیزې مرستې,د کور مرسته,د ماشوم پیسې,Jobcenter
```
(85 Zeichen)


---

## Somali (`so`)

### Google Play: Kurzbeschreibung (max. 80)

```
Hubi 32 gargaar bulsho oo Jarmalka ah, faham waraaqaha xafiisyada. Offline.
```
(75 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Ma xaq u leedahay kaalmada guriga (Wohngeld)? Kaalmada dheeraadka ah ee carruurta (Kinderzuschlag)? Taageerada aasaasiga ah (Grundsicherung)? SoLo wuxuu qiyaastii 5 daqiiqo ku hubiyaa 32 gargaar bulsho iyo dhimis oo Jarmalka ah. Waxaad arkaysaa waxa u badan, suurtagalka ah ama aan u badnayn, iyo tallaabooyinka xiga, xafiiska mas'uulka ah iyo dukumentiyada loo baahan yahay.

Fudud in la isticmaalo
Hal su'aal bog kasta ama wax walba hal bog. Marka hore waxa hadda muhiimka ah, faahfaahinta waxaad ku furaysaa taabasho.

Waxa app-ku hubiyo
Waxaa ka mid ah lacagta carruurta, lacagta waalidka, kaalmada guriga, kaalmada dheeraadka ah ee carruurta, lacagta taageerada aasaasiga ah, lacagta shaqo la'aanta, lacagta jirrada, waxbarasho iyo ka qaybgal, masruufka ilmaha oo horay loo bixiyo, taageerada aasaasiga ah ee gabowga, BAföG, lacagta daryeelka, kaalmada daryeelka, gargaarka dadka naafada ah, shahaadada xaqa guriga bulshada (WBS) iyo ka dhaafidda khidmadda raadiyaha iyo TV-ga.

Warqad xafiis ka timid?
Sawir go'aanka ama geli tirooyinka. SoLo wuu dib u xisaabiyaa, wuxuu muujiyaa kala duwanaanshaha wuxuuna kaa caawiyaa racfaanka. App-ku wuxuu helaa muddooyinka wuxuuna sharxaa foomamka.

Codsiyada iyo Galkayga
SoLo wuxuu qoraa codsiyo aan rasmi ahayn oo Jarmal ah. Sidaas ayaad gargaarro badan ugu sugaysaa bisha bilowga. Ku kaydi kiisaskaaga PIN, la soco muddooyinka iyo dukumentiyada.

Lacag, deyn iyo daryeel
Tallaabooyinka ugu horreeya marka akoonka la qabto, amarka lacag bixinta iyo goynta korontada, akoonka P, qorshaha miisaaniyadda, saafiga oo laga xisaabiyo wadarta iyo talooyin keyd. Daryeel: gargaarka heer kasta oo daryeel iyo adiga oo qiyaasaya heerka daryeelka.

Qof walba
13 luqadood iyo Jarmal fudud: Jarmal, Ingiriis, Turki, Carabi, Ruush, Yukreeni, Boolish, Romaaniyaan, Faransiis, Dari, Faarsi, Bashtuu iyo Soomaali. Ereyada rasmiga ah waxay ku harayaan Jarmal. Qaybta daryeelka weli waa Jarmal marka la doorto Bashtuu ama Soomaali. Turjumaaduhu khaladaad ayay yeelan karaan. Qoraal weyn, hab iftiin iyo mugdi, kala duwanaansho xooggan. Haddii aad rabto, SoLo wuxuu kor ugu akhriyaa codka qalabkaaga, haddii uu leeyahay cod luqaddaada ah.

Xogtaadu adiga ayay kula jirtaa
Diiwaangelin ma jirto, xayeysiis ma jiro, la socod ma jiro. Xogtaada waxaa lagu xisaabiyaa laguna kaydiyaa offline qalabkaaga, xitaa marka aad sawirto waraaqaha.

Jarmalka oo dhan
Dhammaan gobollada. Bavaria SoLo wuxuu magacaabaa xafiiska mas'uulka ah iyo cinwaankiisa, meelaha kale nooca xafiiska ama cinwaanka degmada.

Muhiim: SoLo waa hage, ma aha talo sharci. Xafiiska mas'uulka ah ayaa go'aamiya xaqaaga.

Ilaha: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo ma aha app hay'ad dowladeed.
```
(2.755 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Cusub: SoLo kor ayuu u akhriyaa. Taabo sameecadda korka bogga ama kaarka natiijada. Codka qalabkaaga ayaa hadla, xitaa internet la'aan. Si tartiib ah u akhrinta ama qarinta badhanka: Dejinta → Muuqaalka iyo luqadda. Haddii qalabkaagu aanu lahayn cod luqaddaada ah, halkaas ayaad ku arki doontaa ogeysiis.
```
(304 Zeichen)

### App Store: Untertitel (max. 30)

```
Gargaarka bulshada Jarmalka
```
(27 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Jarmalka,gargaar,lacagta carruurta,kirada,Jobcenter,racfaan
```
(90 Zeichen)

---

## Start-Version 1.11.0 (UMFANG=start, Entwurf 02.12.2026)

Die Store-App 1.11.0 wird als Start-Version gebaut (`docs/UMFANG-START.md`, deutsche Fassung komplett in `docs/STORE-START.md`): ohne „Geld und Schulden“
und „Ich ziehe aus“. Für diese Version in **jeder Sprache** oben drei Stellen ändern, sonst verspricht der Text Funktionen, die die App nicht zeigt:

1. **Kurzbeschreibung:** nur Deutsch und Türkisch nennen „Geld planen“ bzw. „bütçeni planla“ → Ersatz unten. Die übrigen Sprachen bleiben.
2. **Beschreibung:** den Absatz „Geld, Schulden und Pflege“ (6. Absatz) durch den Absatz „Pflege“ unten ersetzen. Die angegebene Zeichenzahl neu zählen.
3. **Schlüsselwörter:** nur Deutsch nennt „Pfändung“ → Ersatz unten. Die übrigen Sprachen bleiben.

Nicht muttersprachlich geprüft (wie oben). Die Ersatz-Absätze sind aus den vorhandenen Übersetzungen genommen (Satz „Pflege: …“ des alten Absatzes).

### Deutsch – de

Kurzbeschreibung (max. 80):

```
32 Sozialleistungen prüfen, Briefe vom Amt verstehen, Hilfe bei Pflege. Offline.
```
(80 Zeichen)

Absatz statt „Geld, Schulden und Pflege“:

```
Pflege
Leistungen je Pflegegrad und den Pflegegrad selbst einschätzen.
```

Schlüsselwörter (max. 100):

```
Wohngeld,Bürgergeld,Grundsicherung,Kinderzuschlag,Bescheid,Widerspruch,Pflegegrad,Pflege,Vorlesen
```
(97 Zeichen)

### Englisch – en

Absatz statt „Geld, Schulden und Pflege“:

```
Care
Benefits for each care level and estimating the care level yourself.
```

### Türkisch – tr

Kurzbeschreibung (max. 80):

```
32 sosyal yardımı kontrol et, resmi mektupları anla, bakım desteği. Çevrimdışı.
```
(79 Zeichen)

Absatz statt „Geld, Schulden und Pflege“:

```
Bakım
Bakım derecesine göre yardımlar ve bakım derecesini kendin tahmin etme.
```

### Arabisch – ar

Absatz statt „Geld, Schulden und Pflege“:

```
الرعاية
المساعدات حسب درجة الرعاية وتقدير درجة الرعاية بنفسك.
```

### Russisch – ru

Absatz statt „Geld, Schulden und Pflege“:

```
Уход
Выплаты по степеням ухода и самостоятельная оценка степени ухода.
```

### Ukrainisch – uk

Absatz statt „Geld, Schulden und Pflege“:

```
Догляд
Виплати за ступенями догляду й самостійна оцінка ступеня догляду.
```

### Polnisch – pl

Absatz statt „Geld, Schulden und Pflege“:

```
Opieka
Świadczenia według stopnia opieki i samodzielna ocena stopnia opieki.
```

### Rumänisch – ro

Absatz statt „Geld, Schulden und Pflege“:

```
Îngrijire
Prestații pe grade de îngrijire și estimarea singur a gradului de îngrijire.
```

### Französisch – fr

Absatz statt „Geld, Schulden und Pflege“:

```
Soins
Aides selon le degré de dépendance et estimation du degré par toi-même.
```

### Dari – fa-AF

Absatz statt „Geld, Schulden und Pflege“:

```
مراقبت
کمک‌ها بر اساس درجه مراقبت و تخمین درجه مراقبت توسط خودتان.
```

### Farsi – fa

Absatz statt „Geld, Schulden und Pflege“:

```
مراقبت
کمک‌ها بر اساس درجه مراقبت و تخمین درجه مراقبت توسط خودتان.
```

### Paschtu – ps

Absatz statt „Geld, Schulden und Pflege“:

```
پاملرنه
د پاملرنې د درجې له مخې مرستې او د پاملرنې د درجې پخپله اټکل.
```

### Somali – so

Absatz statt „Geld, Schulden und Pflege“:

```
Daryeel
Gargaarka heer kasta oo daryeel iyo adiga oo qiyaasaya heerka daryeelka.
```
