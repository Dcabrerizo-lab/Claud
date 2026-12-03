// Eindeutige Du-Formen in tr, ru, uk, pl, ro, fr (gemeinsam für test/test-sie-ebene.js und test/test-erw-sprachen.js)
'use strict';
const W = (l) => '(?<![\\p{L}\\p{M}’\'-])(?:' + l + ')(?![\\p{L}\\p{M}’\'])';
const SATZ = '(?:^|[.!?:;,]\\s+)';
const DU = {
  ru: new RegExp(W('ты|тебя|тебе|тобой|твой|твоя|твоё|твое|твои|твоём|твоем|твоего|твоей|твоих|твоим|твою|твоему|твоими|дай|Сравни|Выбери|Введи|Подай|Проверь|Подавай|Подожди|Открывай|Собери|Подпиши|Разблокируй|Укажи|Нажми|Спроси|Оставь|Отправь|Обратись|Возьми|Попроси|Узнай|Сохрани|Заполни|Приложи|Подготовь|Запиши|Сообщи|Добавь|Позвони|Посмотри|Иди|Сделай|Получи|Используй|Принеси|Сохраняй|Храни|Обращайся|Приходи|Покажи|Прочитай|Убедись|Удали|Вставь|Сфотографируй|Отсканируй|Впиши|Не забудь'), 'iu'),
  uk: new RegExp(W('ти|тебе|тобі|тобою|твій|твоя|твоє|твої|твого|твоєї|твоїх|твоїм|твою|твоєму|твоїми|дай|Порівняй|Обери|Введи|Подай|Подавай|Зачекай|Відкривай|Збери|Підпиши|Вибери|Розблокуй|Вкажи|Натисни|Запитай|Залиш|Надішли|Звернися|Візьми|Попроси|Дізнайся|Збережи|Заповни|Додай|Перевір|Покажи|Підготуй|Запиши|Іди|Повідом|Зроби|Отримай|Використовуй|Принеси|Зберігай|Прочитай|Переконайся|Видали|Встав|Сфотографуй|Відскануй|Впиши|Не забудь'), 'iu'),
  pl: new RegExp(W('ty|ciebie|cię|tobie|tobą|twój|twoja|twoje|twoi|twojego|twojej|twoich|twoim|twoją|twoimi|masz|możesz|jesteś|musisz|chcesz|dostaniesz|znajdziesz|widzisz|wiesz|płacisz|mieszkasz|potrzebujesz|zobaczysz|otrzymujesz|dostajesz|będziesz|zarabiasz|pracujesz|opiekujesz|pobierasz|złożysz|wpiszesz|zapomnisz|zostaniesz'), 'iu'),
  fr: new RegExp(W('tu|te|toi|ton|ta|tes') + "|(?<![\\p{L}])t['’]|" + SATZ + W('Choisis|Saisis|Indique|Vérifie|Touche|Prends|Fais|Envoie|Remplis|Ouvre|Ajoute|Scanne|Attends|Réessaie|Apporte|Joins|Regarde|Imprime|Partage|Enregistre|Renseigne-toi|Fais-toi|Laisse|Va|Utilise|Appelle|Écris|Donne|Lis|Déverrouille|Note|Pose|Coche|Tape|Écoute|Relis|Montre|Sélectionne|Corrige|Complète|Signe'), 'iu'),
  ro: new RegExp(W('tu|tine|tău|tale|tăi|îți|îţi|ți|ţi|te|poți|poţi|ești|eşti|ai uitat|nu ai|dacă ai|ta'), 'iu'),
  tr: new RegExp(W('sen|seni|sana|senin|sende|senden|hanen|hanende|seninle'), 'iu'),
};
// Satz-Imperative der Du-Form; kurze Schaltflächen und Überschriften sind in pl, ro und tr üblich und bleiben (Ausnahmeliste unten)
const IMP = {
  pl: new RegExp(SATZ + W('Wpisz|Wybierz|Sprawdź|Złóż|Zapytaj|Zostaw|Podaj|Wyślij|Idź|Weź|Poproś|Zapisz|Dodaj|Otwórz|Zeskanuj|Skontaktuj|Przynieś|Dołącz|Zachowaj|Odblokuj|Spróbuj|Poczekaj|Pamiętaj|Zgłoś|Zadzwoń|Napisz|Przeczytaj|Wklej|Uzupełnij|Nie licz|Licz|Zbierz|Podpisz|Pokaż|Zrób|Zleć|Użyj|Daj|Skorzystaj'), 'u'),
  ro: new RegExp(SATZ + W('Introdu|Alege|Verifică|Depune|Depune-o|Întreabă|Trimite|Cere|Adaugă|Deschide|Scanează|Salvează|Păstrează|Adu|Încearcă|Așteaptă|Atinge|Mergi|Ia|Fă|Lasă|Notează|Semnează|Folosește|Copiază|Lipește|Deblochează|Spune|Sună|Citește|Completează|Strânge|Pregătește|Nu uita'), 'u'),
  tr: /(?<![\p{L}])(gir|seç|sor|başvur|bırak|gönder|getir|ekle|yaz|bekle|tara|kaydet|dokun|kontrol et|kontrol ettir|aç|sakla|dene|iste|ara|git|al|ver|yap|topla|imzala|hazırla|sil|bak|söyle|danış|ettir|kullan|unutma|yapıştır|kopyala)(?=\s*(?:[.!:;,(]|$))/u,
};
const kurz = (t) => !/[.!?]/.test(t.replace(/…$/, '')) && t.trim().split(/\s+/).length <= 4;
module.exports = { DU, IMP, kurz };
