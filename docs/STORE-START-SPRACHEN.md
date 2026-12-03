# Store-Texte der Start-Version in weiteren Sprachen

Stand: 02.12.2026, Version 1.11.0 (`UMFANG=start`). Deutsche Fassung und alle Regeln: `docs/STORE-START.md`. Hier fertig zum Einfügen: Englisch, Türkisch,
Arabisch, Russisch, Ukrainisch, Polnisch, Rumänisch, Französisch, Farsi, Dari, Paschtu, Somali (alle 13 Sprachen der App; Entscheidung David 02.12.2026: so, ps, fa-AF doch in der Start-Version).

- Von Claude übersetzt, **nicht muttersprachlich geprüft**; jede Fassung sagt, dass Übersetzungen Fehler enthalten können.
- Anrede: Du; Farsi, Dari und Paschtu höflich (wie in der App). Dari mit afghanischen Wörtern (طفل statt کودک, wie PR #225). Somali: „masruuf“ für Unterhalt, „muddo“ für Frist, „racfaan“ für Widerspruch. Rumänisch durchgehend „tu“. Türkisch „muhtemel“ für „wahrscheinlich“. Französisch „recours“ für Widerspruch.
- Amtsbegriffe in Klammern auf Deutsch, damit man sie auf Briefen wiedererkennt.
- App Store bietet kein Farsi, Dari, Paschtu und Somali an: diese nur bei Google Play eintragen. Arabisch, Farsi, Dari und Paschtu sind rechts-nach-links: Text unverändert einfügen.
- Pflege gibt es seit 02.12.2026 (Entscheidung David) auch auf Paschtu und Somali (`src/lang/pflege/ps.json`, `so.json`): der frühere Satz „Pflege auf Paschtu und Somali noch deutsch“ ist aus allen Beschreibungen gestrichen. Somali, Paschtu, Dari: ohne muttersprachliche Prüfung, Prüfung vorgesehen.
- Zeichen per Skript gezählt; `test/test-store-start.js` prüft Längen, Zahlen, Pflichtzeile und verbotene Aussagen.

---

## Englisch (`en`)

### Google Play: App-Name (max. 30)

```
SoLo – Social benefits Germany
```
(30 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
Check 32 benefits, find the office by postcode. All Germany, offline, no login
```
(78 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Which benefits could you get – and where do you need to go? In about 5 minutes SoLo checks 32 social benefits and reductions in Germany and uses your postcode to name the office in charge. All of Germany, offline, no account.

✓ Office in charge by postcode
✓ Your data stays on your phone
✓ 13 languages and plain German

Which benefits can I get?
You see what is likely, possible or unlikely, with an approximate amount, the next steps and the documents you need. For example: housing benefit (Wohngeld), child supplement (Kinderzuschlag), child benefit (Kindergeld), parental allowance (Elterngeld), basic income support (Grundsicherungsgeld, formerly Bürgergeld), unemployment benefit, education and participation, advance maintenance payments, basic income in old age, BAföG, care allowance, help with care, benefits for people with disabilities, state benefits (e.g. care allowance in Bavaria, allowance for blind people), the housing entitlement certificate (WBS) and exemption from the broadcasting fee. Also: Does more work pay off? And pointers to free advice centres.

Where do I go?
Enter your postcode: for many benefits SoLo names the office in charge with its address – across Germany, without internet, from official directories. Where the office is not certain, SoLo names the type of office. So you do not write to the wrong address.

Prepare an application
SoLo writes informal applications in German. For many benefits this secures the month you start from. Plus an application folder with a checklist of documents, as a PDF to print or share.

I got a letter
Decision from the Jobcenter, social welfare office (Sozialamt), housing benefit office or Familienkasse, care assessment or utility bill: scan the letter, choose a PDF or enter the numbers yourself. SoLo explains the letter, shows points you should have checked by an advice centre and remembers the deadline for you. Links to the official forms are shown with the results.

Care
Benefits for each care level, help for family carers and an estimate of the care level.

Deadlines & applications
The deadline overview shows what to do by when, with a reminder if you like. My applications shows the status of each application. A PIN protects your information.

Made for everyone
German, English, Turkish, Arabic, Russian, Ukrainian, Polish, Romanian, French, Dari, Farsi, Pashto and Somali, plus plain German. Official terms stay in German. Translations may contain errors. Large text, light and dark mode. If you like, SoLo reads aloud with your device's voice, if it has a voice for your language.

Your data stays with you
No account, no ads, no tracking. SoLo calculates and stores everything offline on your device, encrypted. Letters are also read on the device.

Legal status 2026. The rules are checked every year at the turn of the year and updated through app updates. Some state benefits (e.g. allowance for blind people, housing entitlement certificate) are calculated using the rules in Bavaria so far; for other states the app tells you so.

Important: SoLo gives guidance, not legal advice. The office in charge always decides on your entitlement.

Sources: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo is not a government app.
```
(3.283 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Clearer: SoLo now focuses on three areas – Which benefits can I get?, I got a letter, and Care – plus Deadlines & applications. New: the office in charge with its address by postcode, now across Germany (for many benefits). SoLo reads aloud (your device's voice, Settings → Display and language).
```
(296 Zeichen)

### App Store: Untertitel (max. 30)

```
Benefits & offices in Germany
```
(29 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Grundsicherung,housing,child,welfare,Jobcenter,care,postcode
```
(91 Zeichen)

### App Store: Werbetext (max. 170)

```
Which benefits could you get, and where do you go? Check 32 benefits and find the office in charge by postcode. All of Germany, offline, no account.
```
(148 Zeichen)

---

## Türkisch (`tr`)

### Google Play: App-Name (max. 30)

```
SoLo – Almanya sosyal yardım
```
(28 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
32 yardımı kontrol et, yetkili kurumu posta koduyla bul. Çevrimdışı, hesapsız.
```
(78 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Hangi yardımları alabilirsin ve nereye başvurmalısın? SoLo yaklaşık 5 dakikada Almanya'daki 32 sosyal yardımı ve indirimi kontrol eder ve posta koduna göre yetkili kurumu söyler. Tüm Almanya'da, çevrimdışı, hesap gerekmeden.

✓ Posta koduyla yetkili kurum
✓ Verilerin telefonunda kalır
✓ 13 dil ve Kolay Almanca

Hangi yardımları alabilirim?
Neyin muhtemel, mümkün veya düşük ihtimalli olduğunu; yaklaşık tutarı, sonraki adımları ve gereken belgeleri görürsün. Örneğin: konut yardımı (Wohngeld), çocuk ek ödeneği (Kinderzuschlag), çocuk parası (Kindergeld), ebeveyn parası (Elterngeld), temel güvence parası (Grundsicherungsgeld, eski adıyla Bürgergeld), işsizlik parası, eğitim ve katılım, nafaka avansı, yaşlılıkta temel güvence, BAföG, bakım parası, bakım yardımı, engellilere yönelik yardımlar, eyalet yardımları (ör. Bavyera'da eyalet bakım parası, görme engelliler parası), konut hak belgesi (WBS) ve yayın ücretinden muafiyet. Ayrıca: Daha fazla çalışmak kazandırır mı? Ve ücretsiz danışma yerleri için ipuçları.

Nereye gitmeliyim?
Posta kodunu gir: SoLo birçok yardım için yetkili kurumu adresiyle verir – tüm Almanya'da, internetsiz, resmi kayıtlardan. Kurum kesin değilse SoLo kurumun türünü söyler. Böylece yanlış adrese yazmazsın.

Başvuruyu hazırla
SoLo Almanca serbest biçimli başvurular yazar. Birçok yardımda böylece başlangıç ayını güvenceye alırsın. Ayrıca belge kontrol listeli başvuru dosyası, yazdırmak veya paylaşmak için PDF olarak.

Bir mektup aldım
Jobcenter, sosyal daire (Sozialamt), konut yardımı dairesi veya Familienkasse kararı, bakım raporu ya da yan gider hesabı: Mektubu tara, PDF seç veya rakamları kendin gir. SoLo mektubu açıklar, bir danışma yerine kontrol ettirmen gereken noktaları gösterir ve süreyi senin için hatırlar. Resmi formların bağlantıları sonuçlarda yer alır.

Bakım
Bakım derecesine göre yardımlar, bakım yapan yakınlar için destek ve bakım derecesinin tahmini.

Süreler ve başvurular
Süre listesi neyin ne zamana kadar yapılacağını gösterir, istersen hatırlatmayla. Başvurularım her başvurunun durumunu gösterir. Bir PIN bilgilerini korur.

Herkes için
Almanca, İngilizce, Türkçe, Arapça, Rusça, Ukraynaca, Lehçe, Rumence, Fransızca, Darice, Farsça, Peştuca ve Somalice, ayrıca Kolay Almanca. Resmi terimler Almanca kalır. Çeviriler hata içerebilir. Büyük yazı, açık ve koyu mod. İstersen SoLo, cihazında dilin için bir ses varsa, cihazının sesiyle sesli okur.

Verilerin sende kalır
Hesap yok, reklam yok, takip yok. SoLo her şeyi cihazında çevrimdışı ve şifreli olarak hesaplar ve saklar. Mektuplar da cihazda okunur.

Hukuki durum 2026. Kurallar her yıl yılbaşında kontrol edilir ve uygulama güncellemesiyle yenilenir. Bazı eyalet yardımlarını (ör. görme engelliler parası, konut hak belgesi) SoLo şimdilik Bavyera kurallarına göre hesaplar; diğer eyaletler için uygulama bunu belirtir.

Önemli: SoLo bir yol göstericidir, hukuki danışmanlık değildir. Hakkın hakkında her zaman yetkili kurum karar verir.

Kaynaklar: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo bir devlet kurumunun uygulaması değildir.
```
(3.124 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Daha sade: SoLo üç bölüme odaklanır – Hangi yardımları alabilirim?, Bir mektup aldım ve Bakım – ayrıca Süreler ve başvurular. Yeni: posta koduyla yetkili kurum ve adresi artık tüm Almanya'da (birçok yardım için). SoLo sesli okur (cihazının sesi, Ayarlar → Görünüm ve dil).
```
(272 Zeichen)

### App Store: Untertitel (max. 30)

```
Wohngeld, Bürgergeld, mektup
```
(28 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Kindergeld,Grundsicherung,Jobcenter,sosyal,yardım,Almanya,konut,çocuk,bakım,başvuru,posta kodu
```
(94 Zeichen)

### App Store: Werbetext (max. 170)

```
Hangi yardımları alabilirsin, nereye gitmelisin? 32 yardımı kontrol et, yetkili kurumu posta koduyla bul. Tüm Almanya'da, çevrimdışı, hesapsız.
```
(143 Zeichen)

---

## Arabisch (`ar`)

### Google Play: App-Name (max. 30)

```
SoLo – المساعدات في ألمانيا
```
(27 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
افحص 32 مساعدة واعرف الجهة المختصة بالرمز البريدي. دون إنترنت ودون حساب.
```
(72 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
ما المساعدات التي قد تحق لك، وإلى أين تذهب؟ يفحص SoLo في نحو 5 دقائق 32 مساعدة اجتماعية وتخفيضًا في ألمانيا، ويذكر لك الجهة المختصة حسب الرمز البريدي. في كل ألمانيا، دون إنترنت، دون حساب.

✓ الجهة المختصة حسب الرمز البريدي
✓ بياناتك تبقى على هاتفك
✓ 13 لغات والألمانية المبسطة

ما المساعدات التي تحق لي؟
ترى ما هو مرجّح أو ممكن أو غير مرجّح، مع مبلغ تقريبي والخطوات التالية والمستندات اللازمة. مثلًا: بدل السكن (Wohngeld)، علاوة الأطفال (Kinderzuschlag)، إعانة الأطفال (Kindergeld)، إعانة الوالدين (Elterngeld)، مال الضمان الأساسي (Grundsicherungsgeld، سابقًا Bürgergeld)، إعانة البطالة، التعليم والمشاركة، سلفة النفقة، الضمان الأساسي في الشيخوخة، BAföG، إعانة الرعاية، المساعدة في الرعاية، مساعدات ذوي الإعاقة، مساعدات الولايات (مثل إعانة الرعاية في بافاريا وإعانة المكفوفين)، شهادة استحقاق السكن (WBS) والإعفاء من رسوم البث. وأيضًا: هل يستحق العمل أكثر؟ وإشارات إلى مراكز استشارة مجانية.

إلى أين أذهب؟
أدخل رمزك البريدي: لكثير من المساعدات يذكر SoLo الجهة المختصة مع عنوانها – في كل ألمانيا، دون إنترنت، من سجلات رسمية. وإذا لم تكن الجهة مؤكدة، يذكر SoLo نوع الجهة. هكذا لا تكتب إلى عنوان خاطئ.

تحضير الطلب
يكتب SoLo طلبات غير رسمية بالألمانية. بذلك تضمن في كثير من المساعدات شهر البداية. ومعها ملف الطلب مع قائمة المستندات، بصيغة PDF للطباعة أو المشاركة.

وصلتني رسالة
قرار من مركز العمل (Jobcenter) أو دائرة الشؤون الاجتماعية (Sozialamt) أو دائرة بدل السكن أو صندوق الأسرة (Familienkasse)، أو تقرير الرعاية أو فاتورة التكاليف الإضافية: امسح الرسالة ضوئيًا أو اختر ملف PDF أو أدخل الأرقام بنفسك. يشرح SoLo الرسالة، ويُظهر النقاط التي ينبغي أن يفحصها لك مركز استشارة، ويحفظ لك الموعد النهائي. وتجد روابط النماذج الرسمية مع النتائج.

الرعاية
المساعدات حسب درجة الرعاية، ودعم الأقارب الذين يقدمون الرعاية، وتقدير درجة الرعاية.

المهل والطلبات
تُظهر قائمة المواعيد ما يجب فعله وحتى متى، مع تذكير إن أردت. ويُظهر قسم طلباتي حالة كل طلب. رمز PIN يحمي بياناتك.

للجميع
الألمانية والإنجليزية والتركية والعربية والروسية والأوكرانية والبولندية والرومانية والفرنسية والدارية والفارسية والبشتو والصومالية، إضافة إلى الألمانية المبسطة. تبقى المصطلحات الرسمية بالألمانية. قد تحتوي الترجمات على أخطاء. خط كبير، ووضع فاتح وداكن. وإن أردت يقرأ SoLo بصوت عالٍ بصوت جهازك، إذا كان فيه صوت للغتك.

بياناتك تبقى معك
لا حساب، لا إعلانات، لا تتبع. يحسب SoLo كل شيء ويحفظه دون إنترنت على جهازك، مشفّرًا. وتُقرأ الرسائل أيضًا على الجهاز.

الوضع القانوني 2026. تُراجَع القواعد كل عام عند بداية السنة وتُحدَّث عبر تحديثات التطبيق. بعض مساعدات الولايات (مثل إعانة المكفوفين وشهادة استحقاق السكن) يحسبها SoLo حاليًا حسب قواعد بافاريا؛ وللولايات الأخرى يوضح التطبيق ذلك.

مهم: SoLo توجيه، وليس استشارة قانونية. الجهة المختصة هي التي تقرر دائمًا بشأن استحقاقك.

المصادر: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo ليس تطبيقًا لجهة حكومية.
```
(2.777 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
أوضح: يركّز SoLo على ثلاثة أقسام – ما المساعدات التي تحق لي؟ ووصلتني رسالة والرعاية – إضافة إلى المهل والطلبات. جديد: الجهة المختصة مع عنوانها حسب الرمز البريدي الآن في كل ألمانيا (لكثير من المساعدات). يقرأ SoLo بصوت عالٍ (صوت جهازك، الإعدادات ← العرض واللغة).
```
(260 Zeichen)

### App Store: Untertitel (max. 30)

```
المساعدات والدوائر في ألمانيا
```
(29 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Jobcenter,مساعدات,ألمانيا,سكن,أطفال,رعاية,طلب,رسالة
```
(82 Zeichen)

### App Store: Werbetext (max. 170)

```
ما المساعدات التي قد تحق لك، وإلى أين تذهب؟ افحص 32 مساعدة واعرف الجهة المختصة حسب الرمز البريدي. في كل ألمانيا، دون إنترنت، دون حساب.
```
(134 Zeichen)

---

## Russisch (`ru`)

### Google Play: App-Name (max. 30)

```
SoLo – соцвыплаты в Германии
```
(28 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
Проверь 32 выплаты, найди ведомство по индексу. Вся Германия, офлайн, без входа
```
(79 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Какие выплаты тебе положены и куда обращаться? Примерно за 5 минут SoLo проверяет 32 социальные выплаты и льготы в Германии и по почтовому индексу называет ответственное ведомство. По всей Германии, офлайн, без аккаунта.

✓ Ответственное ведомство по индексу
✓ Твои данные остаются в телефоне
✓ 13 языков и простой немецкий

Какие выплаты мне положены?
Ты видишь, что вероятно, возможно или маловероятно, с примерной суммой, следующими шагами и нужными документами. Например: жилищное пособие (Wohngeld), детская надбавка (Kinderzuschlag), детское пособие (Kindergeld), родительское пособие (Elterngeld), базовое обеспечение (Grundsicherungsgeld, раньше Bürgergeld), пособие по безработице, образование и участие, аванс алиментов, базовое обеспечение в старости, BAföG, пособие по уходу, помощь по уходу, выплаты при инвалидности, выплаты земель (например, пособие по уходу в Баварии, пособие для слепых), справка на социальное жильё (WBS) и освобождение от взноса за радио и ТВ. А также: выгодно ли работать больше? И подсказки о бесплатных консультациях.

Куда обращаться?
Введи почтовый индекс: для многих выплат SoLo называет ответственное ведомство с адресом – по всей Германии, без интернета, из официальных справочников. Если ведомство точно не известно, SoLo называет его тип. Так ты не напишешь не по адресу.

Подготовить заявление
SoLo пишет неформальные заявления на немецком. Так для многих выплат ты сохраняешь месяц начала. А также папка заявления со списком документов, в PDF для печати или отправки.

Мне пришло письмо
Решение Jobcenter, социального ведомства (Sozialamt), отдела жилищного пособия или Familienkasse, заключение по уходу или счёт за коммунальные расходы: отсканируй письмо, выбери PDF или введи цифры сам. SoLo объясняет письмо, показывает места, которые стоит проверить в консультации, и запоминает срок. Ссылки на официальные бланки есть в результатах.

Уход
Выплаты по степеням ухода, помощь ухаживающим родственникам и оценка степени ухода.

Сроки и заявления
Обзор сроков показывает, что и до какого числа сделать, по желанию с напоминанием. «Мои заявления» показывает статус каждого заявления. PIN-код защищает твои данные.

Для всех
Немецкий, английский, турецкий, арабский, русский, украинский, польский, румынский, французский, дари, фарси, пушту и сомали, а также простой немецкий. Официальные термины остаются на немецком. В переводах возможны ошибки. Крупный шрифт, светлая и тёмная тема. По желанию SoLo читает вслух голосом твоего устройства, если на нём есть голос для твоего языка.

Твои данные остаются у тебя
Без аккаунта, без рекламы, без отслеживания. SoLo считает и хранит всё офлайн на твоём устройстве, в зашифрованном виде. Письма тоже читаются на устройстве.

Правовое состояние 2026. Правила проверяются каждый год к началу нового года и обновляются с обновлениями приложения. Некоторые выплаты земель (например, пособие для слепых, справку на социальное жильё) SoLo пока рассчитывает по правилам Баварии; для других земель приложение это указывает.

Важно: SoLo даёт ориентировку, а не юридическую консультацию. О твоём праве всегда решает ответственное ведомство.

Источники: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo — не приложение государственного органа.
```
(3.284 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Понятнее: SoLo сосредоточен на трёх разделах – «Какие выплаты мне положены?», «Мне пришло письмо» и «Уход» – плюс «Сроки и заявления». Новое: ответственное ведомство с адресом по индексу теперь по всей Германии (для многих выплат). SoLo читает вслух (голос устройства, Настройки → Отображение и язык).
```
(301 Zeichen)

### App Store: Untertitel (max. 30)

```
Соцвыплаты и ведомства
```
(22 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Jobcenter,пособие,Германия,жильё,дети,уход,заявление,письмо
```
(90 Zeichen)

### App Store: Werbetext (max. 170)

```
Какие выплаты тебе положены и куда обращаться? Проверь 32 выплаты и найди ответственное ведомство по индексу. По всей Германии, офлайн, без аккаунта.
```
(149 Zeichen)

---

## Ukrainisch (`uk`)

### Google Play: App-Name (max. 30)

```
SoLo – соцвиплати в Німеччині
```
(29 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
Перевір 32 виплати, знайди установу за індексом. Уся Німеччина, офлайн.
```
(71 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Які виплати тобі належать і куди звертатися? Приблизно за 5 хвилин SoLo перевіряє 32 соціальні виплати та пільги в Німеччині й за поштовим індексом називає відповідальну установу. По всій Німеччині, офлайн, без облікового запису.

✓ Відповідальна установа за індексом
✓ Твої дані залишаються в телефоні
✓ 13 мов і проста німецька

Які виплати мені належать?
Ти бачиш, що ймовірно, можливо чи малоймовірно, з орієнтовною сумою, наступними кроками й потрібними документами. Наприклад: житлова допомога (Wohngeld), дитяча надбавка (Kinderzuschlag), дитяча допомога (Kindergeld), батьківська допомога (Elterngeld), базове забезпечення (Grundsicherungsgeld, раніше Bürgergeld), допомога з безробіття, освіта й участь, аванс аліментів, базове забезпечення в старості, BAföG, допомога на догляд, допомога з догляду, виплати при інвалідності, виплати земель (наприклад, допомога на догляд у Баварії, допомога для незрячих), довідка на соціальне житло (WBS) і звільнення від внеску за радіо й ТБ. А також: чи вигідно працювати більше? І підказки про безкоштовні консультації.

Куди звертатися?
Введи поштовий індекс: для багатьох виплат SoLo називає відповідальну установу з адресою – по всій Німеччині, без інтернету, з офіційних довідників. Якщо установа точно не відома, SoLo називає її тип. Так ти не напишеш не за адресою.

Підготувати заяву
SoLo пише неформальні заяви німецькою. Так для багатьох виплат ти зберігаєш місяць початку. А також папка заяви зі списком документів, у PDF для друку чи надсилання.

Мені прийшов лист
Рішення Jobcenter, соціальної служби (Sozialamt), відділу житлової допомоги чи Familienkasse, висновок щодо догляду або рахунок за комунальні витрати: відскануй лист, вибери PDF або введи цифри сам. SoLo пояснює лист, показує місця, які варто перевірити в консультації, і запам’ятовує строк. Посилання на офіційні бланки є в результатах.

Догляд
Виплати за ступенями догляду, допомога родичам, які доглядають, і оцінка ступеня догляду.

Строки та заяви
Огляд строків показує, що й до якого числа зробити, за бажанням з нагадуванням. «Мої заяви» показує стан кожної заяви. PIN-код захищає твої дані.

Для всіх
Німецька, англійська, турецька, арабська, російська, українська, польська, румунська, французька, дарі, фарсі, пушту й сомалі, а також проста німецька. Офіційні терміни залишаються німецькою. У перекладах можливі помилки. Великий шрифт, світла й темна тема. За бажанням SoLo читає вголос голосом твого пристрою, якщо на ньому є голос для твоєї мови.

Твої дані залишаються в тебе
Без облікового запису, без реклами, без стеження. SoLo рахує й зберігає все офлайн на твоєму пристрої, у зашифрованому вигляді. Листи теж читаються на пристрої.

Правовий стан 2026. Правила перевіряються щороку на початку нового року й оновлюються з оновленнями застосунку. Деякі виплати земель (наприклад, допомогу для незрячих, довідку на соціальне житло) SoLo поки рахує за правилами Баварії; для інших земель застосунок це зазначає.

Важливо: SoLo дає орієнтацію, а не юридичну консультацію. Про твоє право завжди вирішує відповідальна установа.

Джерела: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo — не застосунок державного органу.
```
(3.214 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Зрозуміліше: SoLo зосереджений на трьох розділах – «Які виплати мені належать?», «Мені прийшов лист» і «Догляд» – плюс «Строки та заяви». Нове: відповідальна установа з адресою за індексом тепер по всій Німеччині (для багатьох виплат). SoLo читає вголос (голос пристрою, Налаштування → Відображення і мова).
```
(307 Zeichen)

### App Store: Untertitel (max. 30)

```
Соцвиплати й установи
```
(21 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Jobcenter,допомога,Німеччина,житло,діти,догляд,заява,лист
```
(88 Zeichen)

### App Store: Werbetext (max. 170)

```
Які виплати тобі належать і куди звертатися? Перевір 32 виплати й знайди відповідальну установу за індексом. По всій Німеччині, офлайн, без облікового запису.
```
(158 Zeichen)

---

## Polnisch (`pl`)

### Google Play: App-Name (max. 30)

```
SoLo – świadczenia w Niemczech
```
(30 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
Sprawdź 32 świadczenia, znajdź urząd po kodzie. Całe Niemcy, offline, bez konta.
```
(80 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Jakie świadczenia mogą ci przysługiwać i dokąd się zwrócić? W około 5 minut SoLo sprawdza 32 świadczenia socjalne i ulgi w Niemczech i po kodzie pocztowym podaje właściwy urząd. W całych Niemczech, offline, bez konta.

✓ Właściwy urząd po kodzie pocztowym
✓ Twoje dane zostają w telefonie
✓ 13 języków i prosty niemiecki

Jakie świadczenia mi przysługują?
Widzisz, co jest prawdopodobne, możliwe lub mało prawdopodobne, z orientacyjną kwotą, kolejnymi krokami i potrzebnymi dokumentami. Na przykład: dodatek mieszkaniowy (Wohngeld), dodatek na dziecko (Kinderzuschlag), zasiłek na dziecko (Kindergeld), zasiłek rodzicielski (Elterngeld), zabezpieczenie podstawowe (Grundsicherungsgeld, dawniej Bürgergeld), zasiłek dla bezrobotnych, edukacja i uczestnictwo, zaliczka alimentacyjna, zabezpieczenie na starość, BAföG, zasiłek pielęgnacyjny, pomoc w opiece, świadczenia dla osób z niepełnosprawnością, świadczenia krajów związkowych (np. zasiłek pielęgnacyjny w Bawarii, zasiłek dla niewidomych), zaświadczenie o prawie do mieszkania socjalnego (WBS) i zwolnienie z opłaty abonamentowej. Do tego: Czy więcej pracy się opłaca? I wskazówki do bezpłatnych poradni.

Dokąd się zwrócić?
Wpisz kod pocztowy: przy wielu świadczeniach SoLo podaje właściwy urząd z adresem – w całych Niemczech, bez internetu, z urzędowych rejestrów. Gdy urząd nie jest pewny, SoLo podaje rodzaj urzędu. Dzięki temu nie piszesz pod zły adres.

Przygotuj wniosek
SoLo pisze nieformalne wnioski po niemiecku. Przy wielu świadczeniach zabezpieczasz w ten sposób miesiąc początkowy. Do tego teczka wniosku z listą dokumentów, jako PDF do druku lub udostępnienia.

Dostałem/dostałam pismo
Decyzja z Jobcenter, urzędu socjalnego (Sozialamt), urzędu dodatku mieszkaniowego lub Familienkasse, orzeczenie o opiece albo rozliczenie kosztów dodatkowych: zeskanuj pismo, wybierz PDF lub sam wpisz liczby. SoLo wyjaśnia pismo, pokazuje miejsca, które warto sprawdzić w poradni, i zapamiętuje termin. Linki do urzędowych formularzy są przy wynikach.

Opieka
Świadczenia według stopnia opieki, pomoc dla opiekujących się bliskich i ocena stopnia opieki.

Terminy i wnioski
Przegląd terminów pokazuje, co trzeba zrobić i do kiedy, na życzenie z przypomnieniem. Moje wnioski pokazują stan każdego wniosku. PIN chroni twoje dane.

Dla wszystkich
Niemiecki, angielski, turecki, arabski, rosyjski, ukraiński, polski, rumuński, francuski, dari, farsi, paszto i somalijski, a także prosty niemiecki. Terminy urzędowe zostają po niemiecku. Tłumaczenia mogą zawierać błędy. Duża czcionka, tryb jasny i ciemny. Na życzenie SoLo czyta na głos głosem twojego urządzenia, jeśli ma ono głos dla twojego języka.

Twoje dane zostają u ciebie
Bez konta, bez reklam, bez śledzenia. SoLo liczy i zapisuje wszystko offline na twoim urządzeniu, w postaci zaszyfrowanej. Pisma też są odczytywane na urządzeniu.

Stan prawny 2026. Zasady są sprawdzane co roku na przełomie roku i aktualizowane w aktualizacjach aplikacji. Niektóre świadczenia krajów związkowych (np. zasiłek dla niewidomych, zaświadczenie WBS) SoLo liczy na razie według zasad Bawarii; dla innych krajów aplikacja to zaznacza.

Ważne: SoLo daje orientację, nie poradę prawną. O twoim prawie zawsze decyduje właściwy urząd.

Źródła: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo nie jest aplikacją urzędu.
```
(3.366 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Przejrzyściej: SoLo skupia się na trzech obszarach – Jakie świadczenia mi przysługują?, Dostałem/dostałam pismo i Opieka – oraz Terminy i wnioski. Nowość: właściwy urząd z adresem po kodzie pocztowym teraz w całych Niemczech (przy wielu świadczeniach). SoLo czyta na głos (głos urządzenia, Ustawienia → Wyświetlanie i język).
```
(325 Zeichen)

### App Store: Untertitel (max. 30)

```
Zasiłki i urzędy w Niemczech
```
(28 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Jobcenter,zasiłek,Niemcy,mieszkanie,dziecko,opieka,wniosek,urząd
```
(95 Zeichen)

### App Store: Werbetext (max. 170)

```
Jakie świadczenia ci przysługują i dokąd się zwrócić? Sprawdź 32 świadczenia i znajdź właściwy urząd po kodzie pocztowym. Całe Niemcy, offline, bez konta.
```
(154 Zeichen)

---

## Rumänisch (`ro`)

### Google Play: App-Name (max. 30)

```
SoLo – Prestații în Germania
```
(28 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
Verifică 32 de prestații, află autoritatea după cod poștal. Offline, fără cont.
```
(79 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Ce ajutoare ți se cuvin și unde trebuie să mergi? În circa 5 minute, SoLo verifică 32 de prestații sociale și reduceri în Germania și îți spune după codul poștal autoritatea competentă. În toată Germania, offline, fără cont.

✓ Autoritatea competentă după codul poștal
✓ Datele tale rămân pe telefon
✓ 13 limbi și germană simplă

Ce ajutoare mi se cuvin?
Vezi ce este probabil, posibil sau puțin probabil, cu o sumă aproximativă, pașii următori și actele necesare. De exemplu: ajutorul pentru locuință (Wohngeld), suplimentul pentru copii (Kinderzuschlag), alocația pentru copii (Kindergeld), indemnizația parentală (Elterngeld), venitul minim garantat (Grundsicherungsgeld, fost Bürgergeld), ajutorul de șomaj, educație și participare, avansul de pensie alimentară, venitul minim la bătrânețe, BAföG, indemnizația de îngrijire, ajutorul pentru îngrijire, prestații pentru persoane cu dizabilități, prestații ale landurilor (de ex. indemnizația de îngrijire în Bavaria, indemnizația pentru nevăzători), certificatul pentru locuință socială (WBS) și scutirea de taxa radio-TV. În plus: Merită să lucrezi mai mult? Și indicații spre centre de consiliere gratuite.

Unde trebuie să merg?
Introdu codul poștal: pentru multe prestații, SoLo îți arată autoritatea competentă cu adresă – în toată Germania, fără internet, din registre oficiale. Când autoritatea nu este sigură, SoLo îți spune tipul autorității. Așa nu scrii la o adresă greșită.

Pregătește cererea
SoLo îți scrie cereri informale în germană. Astfel, la multe prestații îți asiguri luna de început. Plus dosarul cererii cu lista actelor, ca PDF de tipărit sau de trimis.

Am primit o scrisoare
Decizie de la Jobcenter, oficiul social (Sozialamt), oficiul pentru ajutorul de locuință sau Familienkasse, raport de îngrijire sau decont de cheltuieli de întreținere: scanează scrisoarea, alege un PDF sau introdu singur cifrele. SoLo îți explică scrisoarea, îți arată punctele pe care ar trebui să le verifice un centru de consiliere și îți reține termenul. Linkurile spre formularele oficiale sunt la rezultate.

Îngrijire
Prestații pe grade de îngrijire, ajutor pentru rudele care îngrijesc și o estimare a gradului de îngrijire.

Termene și cereri
Lista termenelor îți arată ce ai de făcut și până când, cu memento dacă vrei. Cererile mele îți arată stadiul fiecărei cereri. Un PIN îți protejează datele.

Pentru toată lumea
Germană, engleză, turcă, arabă, rusă, ucraineană, poloneză, română, franceză, dari, farsi, paștună și somaleză, plus germană simplă. Termenii oficiali rămân în germană. Traducerile pot conține greșeli. Scris mare, mod luminos și întunecat. Dacă vrei, SoLo îți citește cu voce tare, cu vocea dispozitivului tău, dacă are o voce pentru limba ta.

Datele tale rămân la tine
Fără cont, fără reclame, fără urmărire. SoLo calculează și salvează totul offline pe dispozitivul tău, criptat. Și scrisorile sunt citite pe dispozitiv.

Situația legală 2026. Regulile sunt verificate în fiecare an la schimbarea anului și actualizate prin actualizări ale aplicației. Unele prestații ale landurilor (de ex. indemnizația pentru nevăzători, certificatul WBS) SoLo le calculează deocamdată după regulile din Bavaria; pentru alte landuri aplicația îți spune asta.

Important: SoLo îți oferă o orientare, nu consultanță juridică. Despre dreptul tău decide întotdeauna autoritatea competentă.

Surse: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo nu este o aplicație a unei autorități.
```
(3.512 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Mai clar: SoLo se concentrează pe trei zone – Ce ajutoare mi se cuvin?, Am primit o scrisoare și Îngrijire – plus Termene și cereri. Nou: autoritatea competentă cu adresă după codul poștal, acum în toată Germania (pentru multe prestații). SoLo îți citește cu voce tare (vocea dispozitivului, Setări → Afișare și limbă).
```
(319 Zeichen)

### App Store: Untertitel (max. 30)

```
Ajutoare și autorități în DE
```
(28 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Jobcenter,ajutor,Germania,locuință,copii,îngrijire,cerere,alocație
```
(97 Zeichen)

### App Store: Werbetext (max. 170)

```
Ce ajutoare ți se cuvin și unde trebuie să mergi? Verifică 32 de prestații și află autoritatea competentă după codul poștal. Toată Germania, offline, fără cont.
```
(160 Zeichen)

---

## Französisch (`fr`)

### Google Play: App-Name (max. 30)

```
SoLo – Aides en Allemagne
```
(25 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
Vérifie 32 aides, trouve le service compétent par code postal. Hors ligne.
```
(74 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
À quelles aides as-tu droit, et où dois-tu t’adresser ? En 5 minutes environ, SoLo vérifie 32 aides sociales et réductions en Allemagne et t’indique le service compétent grâce à ton code postal. Dans toute l’Allemagne, hors ligne, sans compte.

✓ Service compétent par code postal
✓ Tes données restent sur ton téléphone
✓ 13 langues et allemand simplifié

À quelles aides ai-je droit ?
Tu vois ce qui est probable, possible ou peu probable, avec un montant approximatif, les prochaines étapes et les documents nécessaires. Par exemple : aide au logement (Wohngeld), complément pour enfants (Kinderzuschlag), allocations familiales (Kindergeld), allocation parentale (Elterngeld), revenu minimum (Grundsicherungsgeld, anciennement Bürgergeld), allocation chômage, éducation et participation, avance sur pension alimentaire, minimum vieillesse, BAföG, allocation de soins, aide aux soins, aides liées au handicap, aides des Länder (p. ex. allocation de soins en Bavière, allocation pour aveugles), certificat de logement social (WBS) et exonération de la redevance audiovisuelle. En plus : travailler plus, est-ce rentable ? Et des pistes vers des services de conseil gratuits.

Où m’adresser ?
Saisis ton code postal : pour de nombreuses aides, SoLo indique le service compétent avec son adresse – dans toute l’Allemagne, sans internet, à partir de répertoires officiels. Si le service n’est pas certain, SoLo indique le type de service. Ainsi, tu n’écris pas à la mauvaise adresse.

Préparer une demande
SoLo rédige des demandes informelles en allemand. Pour de nombreuses aides, tu garantis ainsi le mois de départ. Avec le dossier de demande et la liste des justificatifs, en PDF à imprimer ou à partager.

J’ai reçu un courrier
Décision du Jobcenter, du service social (Sozialamt), du service de l’aide au logement ou de la Familienkasse, expertise de dépendance ou décompte de charges : scanne le courrier, choisis un PDF ou saisis toi-même les chiffres. SoLo explique le courrier, montre les points à faire vérifier par un service de conseil et retient le délai pour toi. Les liens vers les formulaires officiels figurent dans les résultats.

Soins
Aides selon le degré de dépendance, soutien aux proches aidants et estimation du degré de dépendance.

Délais et demandes
La liste des délais montre ce qu’il faut faire et pour quand, avec un rappel si tu le souhaites. Mes demandes montre où en est chaque demande. Un code PIN protège tes données.

Pour tout le monde
Allemand, anglais, turc, arabe, russe, ukrainien, polonais, roumain, français, dari, farsi, pachto et somali, plus l’allemand simplifié. Les termes officiels restent en allemand. Les traductions peuvent contenir des erreurs. Grande taille de texte, mode clair et sombre. Si tu veux, SoLo lit à voix haute avec la voix de ton appareil, s’il en a une pour ta langue.

Tes données restent chez toi
Pas de compte, pas de publicité, pas de pistage. SoLo calcule et enregistre tout hors ligne sur ton appareil, de façon chiffrée. Les courriers sont aussi lus sur l’appareil.

État du droit 2026. Les règles sont vérifiées chaque année au changement d’année et mises à jour par des mises à jour de l’application. Certaines aides des Länder (p. ex. allocation pour aveugles, certificat WBS) sont calculées pour l’instant selon les règles de la Bavière ; pour les autres Länder, l’application le signale.

Important : SoLo donne une orientation, pas un conseil juridique. C’est toujours le service compétent qui décide de ton droit.

Sources : gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo n’est pas une application d’une administration.
```
(3.663 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Plus clair : SoLo se concentre sur trois parties – À quelles aides ai-je droit ?, J’ai reçu un courrier et Soins – plus Délais et demandes. Nouveau : le service compétent avec son adresse par code postal, désormais dans toute l’Allemagne (pour de nombreuses aides). SoLo lit à voix haute (voix de ton appareil, Paramètres → Affichage et langue).
```
(345 Zeichen)

### App Store: Untertitel (max. 30)

```
Aides et services en Allemagne
```
(30 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Jobcenter,aide,Allemagne,logement,enfant,soins,demande,courrier
```
(94 Zeichen)

### App Store: Werbetext (max. 170)

```
À quelles aides as-tu droit, et où t’adresser ? Vérifie 32 aides et trouve le service compétent par code postal. Toute l’Allemagne, hors ligne, sans compte.
```
(156 Zeichen)

---

## Farsi (`fa`)

Nur Google Play (App Store bietet Farsi nicht an). Untertitel, Schlüsselwörter und Werbetext stehen der Vollständigkeit halber da.

### Google Play: App-Name (max. 30)

```
SoLo – کمک‌های اجتماعی آلمان
```
(28 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
بررسی 32 کمک و یافتن اداره مسئول با کد پستی. در کل آلمان، آفلاین، بدون حساب.
```
(76 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
چه کمک‌هایی ممکن است به شما تعلق بگیرد و به کجا باید مراجعه کنید؟ SoLo در حدود 5 دقیقه 32 کمک اجتماعی و تخفیف در آلمان را بررسی می‌کند و با کد پستی، اداره مسئول را به شما می‌گوید. در کل آلمان، آفلاین، بدون حساب کاربری.

✓ اداره مسئول با کد پستی
✓ داده‌های شما روی گوشی می‌ماند
✓ 13 زبان و آلمانی ساده

چه کمک‌هایی به من تعلق می‌گیرد؟
می‌بینید چه چیزی محتمل، ممکن یا نامحتمل است، همراه با مبلغ تقریبی، گام‌های بعدی و مدارک لازم. برای نمونه: کمک‌هزینه مسکن (Wohngeld)، مکمل کودک (Kinderzuschlag)، پول کودک (Kindergeld)، کمک‌هزینه والدین (Elterngeld)، پول تأمین پایه (Grundsicherungsgeld، پیش‌تر Bürgergeld)، پول بیکاری، آموزش و مشارکت، پیش‌پرداخت نفقه، تأمین پایه در سالمندی، BAföG، کمک‌هزینه مراقبت، کمک برای مراقبت، کمک‌های ویژه افراد دارای معلولیت، کمک‌های ایالتی (مثلاً کمک‌هزینه مراقبت در بایرن، کمک‌هزینه نابینایان)، گواهی حق مسکن اجتماعی (WBS) و معافیت از هزینه رادیو و تلویزیون. همچنین: آیا کار بیشتر به‌صرفه است؟ و راهنمایی به مراکز مشاوره رایگان.

به کجا مراجعه کنم؟
کد پستی خود را وارد کنید: برای بسیاری از کمک‌ها SoLo اداره مسئول را با نشانی آن می‌گوید – در کل آلمان، بدون اینترنت، از فهرست‌های رسمی. اگر اداره به‌طور قطعی مشخص نباشد، SoLo نوع اداره را می‌گوید. به این ترتیب به نشانی اشتباه نامه نمی‌نویسید.

آماده‌کردن درخواست
SoLo درخواست‌های غیررسمی به زبان آلمانی برای شما می‌نویسد. با این کار در بسیاری از کمک‌ها ماه شروع را حفظ می‌کنید. همراه با پرونده درخواست و فهرست مدارک، به‌صورت PDF برای چاپ یا اشتراک‌گذاری.

نامه‌ای دریافت کرده‌ام
تصمیم Jobcenter، اداره امور اجتماعی (Sozialamt)، اداره کمک‌هزینه مسکن یا Familienkasse، گزارش مراقبت یا صورت‌حساب هزینه‌های جانبی: نامه را اسکن کنید، یک PDF انتخاب کنید یا خودتان ارقام را وارد کنید. SoLo نامه را توضیح می‌دهد، نکاتی را که بهتر است یک مرکز مشاوره بررسی کند نشان می‌دهد و مهلت را برای شما به خاطر می‌سپارد. پیوند فرم‌های رسمی در کنار نتایج آمده است.

مراقبت
کمک‌ها بر اساس درجه مراقبت، حمایت از بستگانی که مراقبت می‌کنند و تخمین درجه مراقبت.

مهلت‌ها و درخواست‌ها
فهرست مهلت‌ها نشان می‌دهد چه کاری را تا چه زمانی باید انجام دهید، در صورت تمایل با یادآوری. بخش درخواست‌های من وضعیت هر درخواست را نشان می‌دهد. یک PIN از داده‌های شما محافظت می‌کند.

برای همه
آلمانی، انگلیسی، ترکی، عربی، روسی، اوکراینی، لهستانی، رومانیایی، فرانسوی، دری، فارسی، پشتو و سومالیایی، به‌علاوه آلمانی ساده. اصطلاحات رسمی به آلمانی می‌مانند. ترجمه‌ها ممکن است اشتباه داشته باشند. نوشته بزرگ، حالت روشن و تیره. در صورت تمایل SoLo با صدای دستگاه شما بلند می‌خواند، اگر دستگاه برای زبان شما صدا داشته باشد.

داده‌های شما نزد خودتان می‌ماند
بدون حساب، بدون تبلیغ، بدون ردیابی. SoLo همه‌چیز را آفلاین روی دستگاه شما و به‌صورت رمزگذاری‌شده محاسبه و ذخیره می‌کند. نامه‌ها هم روی دستگاه خوانده می‌شوند.

وضعیت حقوقی 2026. قواعد هر سال در آغاز سال میلادی بررسی و با به‌روزرسانی برنامه به‌روز می‌شوند. برخی کمک‌های ایالتی (مثلاً کمک‌هزینه نابینایان، گواهی WBS) را SoLo فعلاً طبق قواعد بایرن محاسبه می‌کند؛ برای ایالت‌های دیگر برنامه این را ذکر می‌کند.

مهم: SoLo راهنمایی است، نه مشاوره حقوقی. درباره حق شما همیشه اداره مسئول تصمیم می‌گیرد.

منابع: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo برنامه یک اداره دولتی نیست.
```
(3.116 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
ساده‌تر: SoLo بر سه بخش تمرکز دارد – چه کمک‌هایی به من تعلق می‌گیرد؟، نامه‌ای دریافت کرده‌ام و مراقبت – به‌علاوه مهلت‌ها و درخواست‌ها. جدید: اداره مسئول با نشانی از روی کد پستی، اکنون در کل آلمان (برای بسیاری از کمک‌ها). SoLo بلند می‌خواند (صدای دستگاه شما، تنظیمات ← نمایش و زبان).
```
(282 Zeichen)

### App Store: Untertitel (max. 30)

```
کمک‌ها و ادارات در آلمان
```
(24 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Jobcenter,کمک,آلمان,مسکن,کودک,مراقبت,درخواست,نامه
```
(80 Zeichen)

### App Store: Werbetext (max. 170)

```
چه کمک‌هایی ممکن است به شما تعلق بگیرد و به کجا مراجعه کنید؟ 32 کمک را بررسی کنید و اداره مسئول را با کد پستی پیدا کنید. در کل آلمان، آفلاین، بدون حساب.
```
(152 Zeichen)

---

## Dari (`fa-AF`)

Nur Google Play (App Store bietet Dari nicht an). Untertitel, Schlüsselwörter und Werbetext stehen der Vollständigkeit halber da.

### Google Play: App-Name (max. 30)

```
SoLo – کمک‌های اجتماعی آلمان
```
(28 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
بررسی 32 کمک و یافتن اداره مسئول با کد پستی. در کل آلمان، آفلاین، بدون حساب.
```
(76 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
چه کمک‌هایی ممکن است به شما تعلق بگیرد و به کجا باید مراجعه کنید؟ SoLo در حدود 5 دقیقه 32 کمک اجتماعی و تخفیف در آلمان را بررسی می‌کند و با کد پستی، اداره مسئول را به شما می‌گوید. در کل آلمان، آفلاین، بدون حساب کاربری.

✓ اداره مسئول با کد پستی
✓ داده‌های شما روی تیلفون می‌ماند
✓ 13 زبان و آلمانی ساده

کدام کمک‌ها به من تعلق می‌گیرد؟
می‌بینید چه چیزی محتمل، ممکن یا نامحتمل است، همراه با مبلغ تقریبی، گام‌های بعدی و مدارک لازم. برای نمونه: کمک‌هزینه مسکن (Wohngeld)، مکمل طفل (Kinderzuschlag)، پول طفل (Kindergeld)، کمک‌هزینه والدین (Elterngeld)، پول تأمین پایه (Grundsicherungsgeld، پیش‌تر Bürgergeld)، پول بیکاری، آموزش و مشارکت، پیش‌پرداخت نفقه، تأمین پایه در سالمندی، BAföG، کمک‌هزینه مراقبت، کمک برای مراقبت، کمک‌های ویژه افراد دارای معلولیت، کمک‌های ایالتی (مثلاً کمک‌هزینه مراقبت در بایرن، کمک‌هزینه نابینایان)، گواهی حق مسکن اجتماعی (WBS) و معافیت از هزینه رادیو و تلویزیون. همچنین: آیا کار بیشتر به‌صرفه است؟ و راهنمایی به مراکز مشاوره رایگان.

به کجا مراجعه کنم؟
کد پستی خود را وارد کنید: برای بسیاری از کمک‌ها SoLo اداره مسئول را با نشانی آن می‌گوید – در کل آلمان، بدون اینترنت، از فهرست‌های رسمی. اگر اداره به‌طور قطعی مشخص نباشد، SoLo نوع اداره را می‌گوید. به این ترتیب به نشانی اشتباه نامه نمی‌نویسید.

آماده‌کردن درخواست
SoLo درخواست‌های غیررسمی به زبان آلمانی برای شما می‌نویسد. با این کار در بسیاری از کمک‌ها ماه شروع را حفظ می‌کنید. همراه با پرونده درخواست و فهرست مدارک، به‌صورت PDF برای چاپ یا اشتراک‌گذاری.

یک نامه گرفته‌ام
تصمیم Jobcenter، اداره امور اجتماعی (Sozialamt)، اداره کمک‌هزینه مسکن یا Familienkasse، گزارش مراقبت یا صورت‌حساب هزینه‌های جانبی: نامه را اسکن کنید، یک PDF انتخاب کنید یا خودتان ارقام را وارد کنید. SoLo نامه را توضیح می‌دهد، نکاتی را که بهتر است یک مرکز مشاوره بررسی کند نشان می‌دهد و مهلت را برای شما به خاطر می‌سپارد. پیوند فرم‌های رسمی در کنار نتایج آمده است.

مراقبت
کمک‌ها بر اساس درجه مراقبت، حمایت از بستگانی که مراقبت می‌کنند و تخمین درجه مراقبت.

مهلت‌ها و درخواست‌ها
فهرست مهلت‌ها نشان می‌دهد چه کاری را تا چه زمانی باید انجام دهید، در صورت تمایل با یادآوری. بخش درخواست‌های من وضعیت هر درخواست را نشان می‌دهد. یک PIN از داده‌های شما محافظت می‌کند.

برای همه
آلمانی، انگلیسی، ترکی، عربی، روسی، اوکراینی، لهستانی، رومانیایی، فرانسوی، دری، فارسی، پشتو و سومالیایی، به‌علاوه آلمانی ساده. اصطلاحات رسمی به آلمانی می‌مانند. ترجمه‌ها ممکن است اشتباه داشته باشند. نوشته بزرگ، حالت روشن و تیره. در صورت تمایل SoLo با صدای دستگاه شما بلند می‌خواند، اگر دستگاه برای زبان شما صدا داشته باشد.

داده‌های شما نزد خودتان می‌ماند
بدون حساب، بدون تبلیغ، بدون ردیابی. SoLo همه‌چیز را آفلاین روی دستگاه شما و به‌صورت رمزگذاری‌شده محاسبه و ذخیره می‌کند. نامه‌ها هم روی دستگاه خوانده می‌شوند.

وضعیت حقوقی 2026. قواعد هر سال در آغاز سال میلادی بررسی و با به‌روزرسانی برنامه به‌روز می‌شوند. برخی کمک‌های ایالتی (مثلاً کمک‌هزینه نابینایان، گواهی WBS) را SoLo فعلاً طبق قواعد بایرن محاسبه می‌کند؛ برای ایالت‌های دیگر برنامه این را ذکر می‌کند.

مهم: SoLo راهنمایی است، نه مشاوره حقوقی. درباره حق شما همیشه اداره مسئول تصمیم می‌گیرد.

منابع: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo برنامه یک اداره دولتی نیست.
```
(3.110 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
ساده‌تر: SoLo بر سه بخش تمرکز دارد – کدام کمک‌ها به من تعلق می‌گیرد؟، یک نامه گرفته‌ام و مراقبت – به‌علاوه مهلت‌ها و درخواست‌ها. جدید: اداره مسئول با نشانی از روی کد پستی، اکنون در کل آلمان (برای بسیاری از کمک‌ها). SoLo بلند می‌خواند (صدای دستگاه شما، تنظیمات ← نمایش و زبان).
```
(276 Zeichen)

### App Store: Untertitel (max. 30)

```
کمک‌ها و ادارات در آلمان
```
(24 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Jobcenter,کمک,آلمان,مسکن,طفل,مراقبت,درخواست,نامه
```
(79 Zeichen)

### App Store: Werbetext (max. 170)

```
چه کمک‌هایی ممکن است به شما تعلق بگیرد و به کجا مراجعه کنید؟ 32 کمک را بررسی کنید و اداره مسئول را با کد پستی پیدا کنید. در کل آلمان، آفلاین، بدون حساب.
```
(152 Zeichen)

---

## Paschtu (`ps`)

Nur Google Play (App Store bietet Paschtu nicht an). Untertitel, Schlüsselwörter und Werbetext stehen der Vollständigkeit halber da.

### Google Play: App-Name (max. 30)

```
SoLo – په آلمان کې مرستې
```
(24 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
32 مرستې وګورئ او مسؤله اداره د پوستي کوډ له مخې ومومئ. آفلاین.
```
(63 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
کومې مرستې تاسو ته رسېږي او چېرته باید ورشئ؟ SoLo په شاوخوا 5 دقیقو کې په آلمان کې 32 ټولنیزې مرستې او تخفیفونه ګوري او د پوستي کوډ له مخې تاسو ته مسؤله اداره ښيي. په ټول آلمان کې، له انټرنېټ پرته، له حساب پرته.

✓ مسؤله اداره د پوستي کوډ له مخې
✓ ستاسو معلومات ستاسو په ټیلیفون کې پاتې کېږي
✓ 13 ژبې او ساده آلماني

کومې مرستې ما ته رسېږي؟
تاسو وینئ چې څه احتمالي، ممکن یا لږ احتمالي دي، له اټکلي اندازې، راتلونکو ګامونو او اړینو اسنادو سره. د بېلګې په توګه: د کور مرسته (Wohngeld)، د ماشوم اضافي مرسته (Kinderzuschlag)، د ماشوم پیسې (Kindergeld)، د والدینو پیسې (Elterngeld)، د بنسټیز تامین پیسې (Grundsicherungsgeld، پخوا Bürgergeld)، د بې‌کارۍ پیسې، زده کړه او ګډون، د نفقې مخکې ورکړه، په زړښت کې بنسټیز تامین، BAföG، د پاملرنې پیسې، د پاملرنې مرسته، د معلولیت لرونکو کسانو مرستې، د ایالتونو مرستې (لکه په بایرن کې د پاملرنې پیسې، د ړندو کسانو پیسې)، د ټولنیز کور د حق سند (WBS) او د راډیو او تلویزیون له فیس څخه معافیت. همدارنګه: ایا ډېر کار ګټه لري؟ او د وړیا مشورې مرکزونو ته لارښوونې.

چېرته ورشم؟
خپل پوستي کوډ ولیکئ: د ډېرو مرستو لپاره SoLo مسؤله اداره له پتې سره ښيي – په ټول آلمان کې، له انټرنېټ پرته، له رسمي لیستونو څخه. که اداره ډاډمنه نه وي، SoLo یوازې د ادارې ډول ښيي. په دې توګه غلطې پتې ته لیک نه لیږئ.

غوښتنلیک چمتو کړئ
SoLo په آلماني ژبه غیر رسمي غوښتنلیکونه لیکي. په دې سره د ډېرو مرستو لپاره د پیل میاشت خوندي کوئ. همدارنګه د غوښتنلیک دوسیه د اسنادو له لیست سره، د PDF په بڼه د چاپ یا شریکولو لپاره.

ما یو لیک ترلاسه کړی دی
د Jobcenter، ټولنیز دفتر (Sozialamt)، د کور د مرستې دفتر یا Familienkasse پرېکړه، د پاملرنې راپور یا د اضافي لګښتونو حساب: لیک سکن کړئ، PDF وټاکئ یا شمېرې پخپله ولیکئ. SoLo لیک تشریح کوي، هغه ټکي ښيي چې باید د مشورې مرکز یې وګوري، او مهلت درته په یاد ساتي. د رسمي فورمو لینکونه په پایلو کې دي.

پاملرنه
د پاملرنې د درجې له مخې مرستې، د پاملرنه کوونکو خپلوانو لپاره ملاتړ او د پاملرنې د درجې اټکل.

مودې او غوښتنلیکونه
د مودو لیست ښيي چې څه تر کومې نېټې پورې باید وشي، که وغواړئ له یادونې سره. زما غوښتنلیکونه د هر غوښتنلیک حالت ښيي. PIN ستاسو معلومات ساتي.

د ټولو لپاره
آلماني، انګلیسي، ترکي، عربي، روسي، اوکرایني، پولنډي، رومانیایي، فرانسوي، دري، فارسي، پښتو او سومالي، او ساده آلماني. اداري اصطلاحات آلماني پاتې کېږي. ژباړې ښايي تېروتنې ولري. لوی متن، روښانه او تیاره حالت. که وغواړئ، SoLo ستاسو د وسیلې په غږ لوړ لولي، که وسیله ستاسو د ژبې لپاره غږ ولري.

ستاسو معلومات له تاسو سره پاتې کېږي
نه حساب، نه اعلانونه، نه تعقیب. SoLo هر څه له انټرنېټ پرته ستاسو په وسیله کې په کوډ شوې بڼه حسابوي او ساتي. لیکونه هم په وسیله کې لوستل کېږي.

د 2026 حقوقي حالت. قواعد هر کال د میلادي کال په پیل کې کتل کېږي او د اپلیکیشن د تازه کولو له لارې نوي کېږي. ځینې د ایالتونو مرستې (لکه د ړندو کسانو پیسې، WBS) SoLo اوس مهال د بایرن د قواعدو له مخې حسابوي؛ د نورو ایالتونو لپاره اپلیکیشن دا یادوي.

مهم: SoLo لارښوونه ده، حقوقي مشوره نه ده. ستاسو د حق په اړه تل مسؤله اداره پرېکړه کوي.

سرچینې: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo د کومې دولتي ادارې اپلیکیشن نه دی.
```
(2.973 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
ساده شوی: SoLo په درېیو برخو تمرکز کوي – کومې مرستې ما ته رسېږي؟، ما یو لیک ترلاسه کړی دی او پاملرنه – او مودې او غوښتنلیکونه. نوی: مسؤله اداره له پتې سره د پوستي کوډ له مخې اوس په ټول آلمان کې (د ډېرو مرستو لپاره). SoLo په لوړ غږ لولي (د وسیلې غږ، تنظیمات ← ښودنه او ژبه).
```
(273 Zeichen)

### App Store: Untertitel (max. 30)

```
په آلمان کې مرستې او ادارې
```
(26 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Jobcenter,آلمان,مرسته,کور,ماشوم,پاملرنه,غوښتنلیک,لیک
```
(83 Zeichen)

### App Store: Werbetext (max. 170)

```
کومې مرستې تاسو ته رسېږي او چېرته ورشئ؟ 32 مرستې وګورئ او مسؤله اداره د پوستي کوډ له مخې ومومئ. په ټول آلمان کې، آفلاین، له حساب پرته.
```
(134 Zeichen)

---

## Somali (`so`)

Nur Google Play (App Store bietet Somali nicht an). Untertitel, Schlüsselwörter und Werbetext stehen der Vollständigkeit halber da.

### Google Play: App-Name (max. 30)

```
SoLo – Gargaarka Jarmalka
```
(25 Zeichen)

### Google Play: Kurzbeschreibung (max. 80)

```
Hubi 32 gargaar, hel xafiiska mas'uulka ah koodka boostada. Offline.
```
(68 Zeichen)

### Beschreibung, Google Play und App Store (max. 4.000)

```
Caawimooyinkee ayaad xaq u yeelan kartaa, xaggeese u baahan tahay inaad aaddo? SoLo wuxuu qiyaastii 5 daqiiqo ku hubiyaa 32 gargaar bulsho iyo dhimis oo Jarmalka ah, wuxuuna koodka boostada kuugu sheegaa xafiiska mas'uulka ah. Jarmalka oo dhan, offline, akoon la'aan.

✓ Xafiiska mas'uulka ah koodka boostada
✓ Xogtaadu waxay ku jirtaa taleefankaaga
✓ 13 luqadood iyo Jarmal fudud

Caawimooyinkee ayaan xaq u leeyahay?
Waxaad arkaysaa waxa u badan, suurtagalka ah ama aan u badnayn, iyo qiyaasta lacagta, tallaabooyinka xiga iyo dukumentiyada loo baahan yahay. Tusaale: kaalmada guriga (Wohngeld), kaalmada dheeraadka ah ee carruurta (Kinderzuschlag), lacagta carruurta (Kindergeld), lacagta waalidka (Elterngeld), lacagta taageerada aasaasiga ah (Grundsicherungsgeld, hore Bürgergeld), lacagta shaqo la'aanta, waxbarasho iyo ka qaybgal, masruufka ilmaha oo horay loo bixiyo, taageerada aasaasiga ah ee gabowga, BAföG, lacagta daryeelka, kaalmada daryeelka, gargaarka dadka naafada ah, gargaarka gobollada (tusaale lacagta daryeelka ee Bavaria, lacagta dadka indhaha la'), shahaadada xaqa guriga bulshada (WBS) iyo ka dhaafidda khidmadda raadiyaha iyo TV-ga. Sidoo kale: Ma faa'iido leedahay shaqo badan? Iyo tilmaamo ku saabsan xarumaha talo-bixinta bilaashka ah.

Xaggee baan aadaa?
Geli koodka boostada: gargaar badan, SoLo wuxuu kuu sheegaa xafiiska mas'uulka ah iyo cinwaankiisa – Jarmalka oo dhan, internet la'aan, liisaska rasmiga ah. Haddii xafiisku aanu hubaal ahayn, SoLo wuxuu sheegaa nooca xafiiska. Sidaas cinwaan khaldan uma qorayso.

Diyaari codsiga
SoLo wuxuu qoraa codsiyo aan rasmi ahayn oo Jarmal ah. Sidaas ayaad gargaarro badan ugu sugaysaa bisha bilowga. Sidoo kale galka codsiga oo leh liiska dukumentiyada, PDF ahaan si loo daabaco ama loo wadaago.

Warqad ayaa ii timid
Go'aan ka yimid Jobcenter, xafiiska bulshada (Sozialamt), xafiiska kaalmada guriga ama Familienkasse, warbixinta daryeelka ama xisaabta kharashyada dheeraadka ah: sawir warqadda, dooro PDF ama adigu geli tirooyinka. SoLo wuxuu sharxaa warqadda, wuxuu muujiyaa meelaha ay tahay in xarun talo-bixin hubiso, wuxuuna kuu xasuustaa muddada. Xiriiriyeyaasha foomamka rasmiga ah waxay ku jiraan natiijooyinka.

Daryeel
Gargaarka heer kasta oo daryeel, taageerada qaraabada daryeelka bixisa iyo qiyaasta heerka daryeelka.

Muddooyinka iyo codsiyada
Liiska muddooyinka wuxuu muujiyaa waxa la samaynayo iyo ilaa goorta, haddii aad rabto xasuusin. Codsiyadayda wuxuu muujiyaa xaaladda codsi kasta. PIN ayaa ilaaliya xogtaada.

Qof walba
Jarmal, Ingiriis, Turki, Carabi, Ruush, Yukreeni, Boolish, Romaaniyaan, Faransiis, Dari, Faarsi, Bashtuu iyo Soomaali, iyo Jarmal fudud. Ereyada rasmiga ah waxay ku harayaan Jarmal. Turjumaaduhu khaladaad ayay yeelan karaan. Qoraal weyn, hab iftiin iyo mugdi. Haddii aad rabto, SoLo wuxuu kor ugu akhriyaa codka qalabkaaga, haddii uu leeyahay cod luqaddaada ah.

Xogtaadu adiga ayay kula jirtaa
Akoon ma jiro, xayeysiis ma jiro, la socod ma jiro. SoLo wax walba wuxuu ku xisaabiyaa kuna kaydiyaa offline qalabkaaga, isagoo sir ah (encrypted). Waraaqaha sidoo kale qalabka ayaa lagu akhriyaa.

Xaaladda sharciga 2026. Xeerarka waxaa la hubiyaa sannad kasta bilowga sannadka, waxaana lagu cusbooneysiiyaa cusbooneysiinta app-ka. Gargaarka gobollada qaarkood (tusaale lacagta dadka indhaha la', WBS) SoLo hadda wuxuu ku xisaabiyaa xeerarka Bavaria; gobollada kale app-ku wuu sheegaa.

Muhiim: SoLo waa hage, ma aha talo sharci. Xafiiska mas'uulka ah ayaa had iyo jeer go'aamiya xaqaaga.

Ilaha: gesetze-im-internet.de, arbeitsagentur.de, familienportal.de, bmas.de, deutsche-rentenversicherung.de. SoLo ma aha app hay'ad dowladeed.
```
(3.649 Zeichen)

### Neuigkeiten / Neu in dieser Version (max. 500)

```
Ka cad: SoLo wuxuu diiradda saaraa saddex qaybood – Caawimooyinkee ayaan xaq u leeyahay?, Warqad ayaa ii timid iyo Daryeel – iyo Muddooyinka iyo codsiyada. Cusub: xafiiska mas'uulka ah iyo cinwaankiisa koodka boostada, hadda Jarmalka oo dhan (gargaar badan). SoLo kor ayuu u akhriyaa (codka qalabka, Dejinta → Muuqaalka iyo luqadda).
```
(333 Zeichen)

### App Store: Untertitel (max. 30)

```
Gargaarka iyo xafiisyada DE
```
(27 Zeichen)

### App Store: Schlüsselwörter (max. 100, kommagetrennt)

```
Wohngeld,Kindergeld,Bürgergeld,Jobcenter,Jarmalka,gargaar,guri,carruur,daryeel,codsi,warqad
```
(91 Zeichen)

### App Store: Werbetext (max. 170)

```
Caawimooyinkee ayaad xaq u leedahay, xaggeese aadaysaa? Hubi 32 gargaar oo hel xafiiska mas'uulka ah koodka boostada. Jarmalka oo dhan, offline.
```
(144 Zeichen)
