import type { Locale } from "./locale.js";

type Pair = { uz: string; ru: string };

/**
 * Translations of the server's user-facing messages, keyed by the English text the code
 * throws. English stays the single source in the services; the exception filter swaps
 * the text at the edge. A message without an entry is returned in English.
 */
export const API_MESSAGES: Readonly<Record<string, Pair>> = {
  // Filter and framework
  "Too many requests. Try again in a minute.": { uz: "Soʻrovlar juda koʻp. Bir daqiqadan soʻng qayta urinib koʻring.", ru: "Слишком много запросов. Попробуйте через минуту." },
  "Request validation failed": { uz: "Soʻrov maʼlumotlari tekshiruvdan oʻtmadi", ru: "Данные запроса не прошли проверку" },
  "This value is already in use": { uz: "Bu qiymat allaqachon band", ru: "Это значение уже используется" },
  "Another request changed this data at the same time. Try again.": {
    uz: "Boshqa soʻrov bu maʼlumotni shu paytda oʻzgartirdi. Qayta urinib koʻring.",
    ru: "Другой запрос одновременно изменил эти данные. Попробуйте ещё раз.",
  },
  "Something went wrong on our side": { uz: "Bizning tomonda nimadir notoʻgʻri ketdi", ru: "Что-то пошло не так на нашей стороне" },
  "Not Found": { uz: "Topilmadi", ru: "Не найдено" },
  "Project not found": { uz: "Loyiha topilmadi", ru: "Проект не найден" },
  "Submission not found": { uz: "Topshiriq topilmadi", ru: "Отправка не найдена" },
  "Portfolio not found": { uz: "Portfolio topilmadi", ru: "Портфолио не найдено" },
  // Auth and accounts
  "Sign in to continue": { uz: "Davom etish uchun tizimga kiring", ru: "Войдите, чтобы продолжить" },
  "Email or password is incorrect": { uz: "Email yoki parol notoʻgʻri", ru: "Неверная электронная почта или пароль" },
  "An account with this email already exists": { uz: "Bu email bilan hisob allaqachon mavjud", ru: "Аккаунт с этой электронной почтой уже существует" },
  "That display name is taken": { uz: "Bu ism allaqachon band", ru: "Это имя уже занято" },
  "This account is suspended": { uz: "Bu hisob toʻxtatilgan", ru: "Этот аккаунт заблокирован" },
  "You do not have permission for this action": { uz: "Bu amal uchun sizda ruxsat yoʻq", ru: "У вас нет прав на это действие" },
  "This action is not allowed now": { uz: "Bu amalga hozir ruxsat berilmaydi", ru: "Сейчас это действие недоступно" },
  "Developer profile not found": { uz: "Dasturchi profili topilmadi", ru: "Профиль разработчика не найден" },
  // Vehicles
  "Vehicle not found": { uz: "Avtomobil topilmadi", ru: "Автомобиль не найден" },
  "This vehicle is not for sale": { uz: "Bu avtomobil sotuvda emas", ru: "Этот автомобиль не продаётся" },
  "You already own this vehicle": { uz: "Bu avtomobil allaqachon sizniki", ru: "Этот автомобиль уже принадлежит вам" },
  "You do not have enough XP for this vehicle": { uz: "Bu avtomobil uchun XP yetarli emas", ru: "Для этого автомобиля не хватает XP" },
  "This vehicle belongs to another developer": { uz: "Bu avtomobil boshqa dasturchiga tegishli", ru: "Этот автомобиль принадлежит другому разработчику" },
  "This vehicle is in the garage": { uz: "Bu avtomobil garajda turibdi", ru: "Этот автомобиль стоит в гараже" },
  // Career simulator
  "Company not found": { uz: "Kompaniya topilmadi", ru: "Компания не найдена" },
  "Application not found": { uz: "Ariza topilmadi", ru: "Заявка не найдена" },
  "Finish your CV before you apply": { uz: "Ariza topshirishdan oldin rezyumeni toʻldiring", ru: "Заполните резюме, прежде чем откликаться" },
  "Show evidence of more of the required skills first": { uz: "Avval talab qilingan koʻnikmalarning koʻprogʻini isbotlang", ru: "Сначала подтвердите больше требуемых навыков" },
  "This vacancy is closed": { uz: "Bu vakansiya yopilgan", ru: "Эта вакансия закрыта" },
  "You can apply for this vacancy again later": { uz: "Bu vakansiyaga keyinroq qayta ariza topshirishingiz mumkin", ru: "Откликнуться на эту вакансию снова можно позже" },
  "This is not possible at the present step of the application": { uz: "Arizaning hozirgi bosqichida buni qilib boʻlmaydi", ru: "На текущем этапе заявки это невозможно" },
  "Start this step first": { uz: "Avval bu bosqichni boshlang", ru: "Сначала начните этот этап" },
  "This step expects something else": { uz: "Bu bosqichda boshqa narsa kutiladi", ru: "На этом этапе ожидается другое" },
  "This part is not open now": { uz: "Bu qism hozir ochiq emas", ru: "Эта часть сейчас не открыта" },
  "Hand in your code at least once": { uz: "Kodingizni kamida bir marta topshiring", ru: "Отправьте код хотя бы один раз" },
  "You have used every attempt for this part": { uz: "Bu qism uchun hamma urinishdan foydalandingiz", ru: "Вы использовали все попытки для этой части" },
  "Choose skills from the catalogue": { uz: "Koʻnikmalarni katalogdan tanlang", ru: "Выберите навыки из каталога" },
  "A period cannot end before it begins": { uz: "Davr boshlanishidan oldin tugay olmaydi", ru: "Период не может закончиться раньше, чем начался" },
  "This is not done yet: the server has no record of it": { uz: "Bu hali bajarilmagan: serverda uning yozuvi yoʻq", ru: "Это ещё не сделано: у сервера нет такой записи" },
  "Offer not found": { uz: "Taklif topilmadi", ru: "Предложение не найдено" },
  "This offer is no longer open": { uz: "Bu taklif endi ochiq emas", ru: "Это предложение больше не действует" },
  "You have already asked for more pay once": { uz: "Koʻproq haqni bir marta soʻrab boʻlgansiz", ru: "Вы уже один раз просили о большей оплате" },
  "Ask for a figure inside the band": { uz: "Oraliq ichidagi summani soʻrang", ru: "Назовите сумму в пределах вилки" },
  "You already work at this company": { uz: "Siz bu kompaniyada allaqachon ishlaysiz", ru: "Вы уже работаете в этой компании" },
  "You already have a job. Resign first, then accept": { uz: "Sizda allaqachon ish bor. Avval ishdan boʻshang, keyin qabul qiling", ru: "У вас уже есть работа. Сначала увольтесь, потом принимайте предложение" },
  "You have no job at the moment": { uz: "Hozir hech qayerda ishlamaysiz", ru: "Сейчас у вас нет работы" },
  "Vacancy not found": { uz: "Vakansiya topilmadi", ru: "Вакансия не найдена" },
  "Mission not found": { uz: "Missiya topilmadi", ru: "Миссия не найдена" },
  "This mission is not open yet": { uz: "Bu missiya hali ochilmagan", ru: "Эта миссия ещё не открыта" },
  "Ticket not found": { uz: "Vazifa topilmadi", ru: "Задача не найдена" },
  "Finish your first working day first": { uz: "Avval birinchi ish kuningizni yakunlang", ru: "Сначала завершите первый рабочий день" },
  "Your present sprint is still open": { uz: "Hozirgi sprintingiz hali ochiq", ru: "Текущий спринт ещё открыт" },
  "You have no open sprint": { uz: "Sizda ochiq sprint yoʻq", ru: "У вас нет открытого спринта" },
  "This plan does not fit: choose the tickets of your position that are not done, with everything they wait for": {
    uz: "Bu reja toʻgʻri kelmaydi: lavozimingizning bitmagan vazifalarini ular kutayotgan vazifalar bilan birga tanlang",
    ru: "Такой план не подходит: выберите невыполненные задачи своей должности вместе с теми, которых они ждут",
  },
  "This ticket waits for another one": { uz: "Bu vazifa boshqa vazifani kutmoqda", ru: "Эта задача ждёт другую" },
  "This is not possible in the present state of the ticket": { uz: "Vazifaning hozirgi holatida buni qilib boʻlmaydi", ru: "В текущем состоянии задачи это невозможно" },
  "Merge the approved pull request first": { uz: "Avval tasdiqlangan pull request’ni birlashtiring", ru: "Сначала влейте одобренный pull request" },
  "The mentor has given every hint": { uz: "Mentor hamma maslahatni berib boʻldi", ru: "Наставник дал все подсказки" },
  "Finish the earlier steps first": { uz: "Avval oldingi qadamlarni bajaring", ru: "Сначала выполните предыдущие шаги" },
  "Only a finished mission can be replayed": { uz: "Faqat tugallangan missiyani qayta oʻynash mumkin", ru: "Повторить можно только завершённую миссию" },
  "Answer every question": { uz: "Har bir savolga javob bering", ru: "Ответьте на каждый вопрос" },
  "Notification not found": { uz: "Bildirishnoma topilmadi", ru: "Уведомление не найдено" },
  // Economy
  "Wallet not found": { uz: "Hamyon topilmadi", ru: "Кошелёк не найден" },
  "You do not have enough CA Coins": { uz: "CA Coins yetarli emas", ru: "Недостаточно CA Coins" },
  "Product not found": { uz: "Mahsulot topilmadi", ru: "Товар не найден" },
  "You already have this": { uz: "Bu sizda allaqachon bor", ru: "Это у вас уже есть" },
  "Colour not found": { uz: "Bunday rang yoʻq", ru: "Такого цвета нет" },
  "The car already has this colour": { uz: "Mashina allaqachon shu rangda", ru: "Автомобиль уже этого цвета" },
  "Bring the car to the auto service first": { uz: "Avval mashinani avtoservisga olib keling", ru: "Сначала пригоните автомобиль в автосервис" },
  // Jobs
  "Job not found": { uz: "Ish topilmadi", ru: "Работа не найдена" },
  "Shift not found": { uz: "Smena topilmadi", ru: "Смена не найдена" },
  "Finish or leave your current shift first": { uz: "Avval hozirgi smenani tugating yoki undan chiqing", ru: "Сначала закончите текущую смену или уйдите с неё" },
  "There is no more of this work today. Come back tomorrow.": { uz: "Bugun bu ishdan boshqa yoʻq. Ertaga keling.", ru: "На сегодня этой работы больше нет. Приходите завтра." },
  "You have earned all that side jobs pay on one day. Come back tomorrow.": { uz: "Bugun qoʻshimcha ishlardan topish mumkin boʻlgan hammasini topdingiz. Ertaga keling.", ru: "Сегодня вы заработали всё, что подработки приносят за день. Приходите завтра." },
  "Take a short break before the next shift": { uz: "Keyingi smenadan oldin biroz dam oling", ru: "Сделайте короткий перерыв перед следующей сменой" },
  "This shift has no stops": { uz: "Bu smenada manzillar yoʻq", ru: "В этой смене нет адресов" },
  "This shift has no tasks": { uz: "Bu smenada topshiriqlar yoʻq", ru: "В этой смене нет заданий" },
  "You are not at the stop yet": { uz: "Siz hali manzilga yetib bormadingiz", ru: "Вы ещё не на месте" },
  "The steps before this one are not done yet": { uz: "Bundan oldingi qadamlar hali bajarilmagan", ru: "Предыдущие шаги ещё не выполнены" },
  "That was faster than possible. Wait a moment.": { uz: "Bunchalik tez boʻlishi mumkin emas. Biroz kuting.", ru: "Так быстро невозможно. Подождите немного." },
  // Career
  "You already hold the highest rank": { uz: "Sizda allaqachon eng yuqori daraja bor", ru: "У вас уже самый высокий ранг" },
  "Not every requirement for the next rank is met yet": { uz: "Keyingi daraja uchun hamma talablar hali bajarilmagan", ru: "Ещё не все требования для следующего ранга выполнены" },
  "Your rank changed meanwhile. Reload and try again.": { uz: "Bu orada darajangiz oʻzgardi. Sahifani yangilab, qayta urinib koʻring.", ru: "За это время ваш ранг изменился. Обновите страницу и попробуйте снова." },
  "The entry rank has no requirements": { uz: "Boshlangʻich darajada talablar yoʻq", ru: "У начального ранга нет требований" },
  "A description is required for a new requirement": { uz: "Yangi talab uchun tavsif kerak", ru: "Для нового требования нужно описание" },
  // Skills and assessments
  "Skill not found": { uz: "Koʻnikma topilmadi", ru: "Навык не найден" },
  "Unknown skill": { uz: "Nomaʼlum koʻnikma", ru: "Неизвестный навык" },
  "Assessment not found": { uz: "Baholash topilmadi", ru: "Аттестация не найдена" },
  "Attempt not found": { uz: "Urinish topilmadi", ru: "Попытка не найдена" },
  "Not eligible": { uz: "Talablarga mos emas", ru: "Нет права на прохождение" },
  "You already hold this level": { uz: "Sizda bu daraja allaqachon bor", ru: "У вас уже есть этот уровень" },
  "Verify the previous level first": { uz: "Avval oldingi darajani tasdiqlang", ru: "Сначала подтвердите предыдущий уровень" },
  "The previous level of this skill must be verified first": { uz: "Avval bu koʻnikmaning oldingi darajasi tasdiqlanishi kerak", ru: "Сначала нужно подтвердить предыдущий уровень этого навыка" },
  "This skill is not open for verification": { uz: "Bu koʻnikma hozircha tasdiqlash uchun ochiq emas", ru: "Этот навык пока закрыт для подтверждения" },
  "A mentor review for this level is pending": { uz: "Bu daraja mentor tekshiruvini kutmoqda", ru: "Этот уровень ожидает проверки ментора" },
  "No assessment is available for this level yet": { uz: "Bu daraja uchun hozircha baholash yoʻq", ru: "Для этого уровня пока нет аттестации" },
  "A review for this level is already pending": { uz: "Bu daraja uchun tekshiruv allaqachon kutilmoqda", ru: "Проверка этого уровня уже ожидается" },
  "You have already passed this assessment": { uz: "Siz bu baholashdan allaqachon oʻtgansiz", ru: "Вы уже прошли эту аттестацию" },
  "This assessment is for a different rank than your next one": { uz: "Bu baholash keyingi darajangiz uchun emas", ru: "Эта аттестация не для вашего следующего ранга" },
  "This assessment takes answers, not code": { uz: "Bu baholash kod emas, javoblarni qabul qiladi", ru: "Эта аттестация принимает ответы, а не код" },
  "This assessment takes source code in the `code` field": { uz: "Bu baholash manba kodini `code` maydonida qabul qiladi", ru: "Эта аттестация принимает исходный код в поле `code`" },
  "Source exceeds the assessment length limit.": { uz: "Kod baholashning uzunlik chegarasidan oshib ketdi.", ru: "Код превышает допустимую длину для этой аттестации." },
  "The time limit for this attempt has passed": { uz: "Bu urinish uchun ajratilgan vaqt tugadi", ru: "Время на эту попытку истекло" },
  "This attempt has already been submitted or has expired": { uz: "Bu urinish allaqachon topshirilgan yoki muddati tugagan", ru: "Эта попытка уже отправлена или истекла" },
  "This attempt is already being scored. Wait for the result.": { uz: "Bu urinish hozir baholanmoqda. Natijani kuting.", ru: "Эта попытка уже оценивается. Дождитесь результата." },
  "This attempt was already submitted": { uz: "Bu urinish allaqachon topshirilgan", ru: "Эта попытка уже отправлена" },
  "This attempt was already submitted for verification": { uz: "Bu urinish allaqachon tasdiqlashga yuborilgan", ru: "Эта попытка уже отправлена на подтверждение" },
  "Only a passed attempt can be submitted for verification": { uz: "Tasdiqlashga faqat muvaffaqiyatli urinishni yuborish mumkin", ru: "На подтверждение можно отправить только успешную попытку" },
  "Only skill assessments can be submitted for verification": { uz: "Tasdiqlashga faqat koʻnikma baholashlarini yuborish mumkin", ru: "На подтверждение можно отправить только аттестации по навыкам" },
  "This level is verified automatically by passing its assessment": { uz: "Bu daraja baholashdan oʻtilganda avtomatik tasdiqlanadi", ru: "Этот уровень подтверждается автоматически после прохождения аттестации" },
  "This level needs a link to project evidence": { uz: "Bu daraja uchun loyiha dalili havolasi kerak", ru: "Для этого уровня нужна ссылка на проект-подтверждение" },
  "Practical assessments are unavailable on this server right now": { uz: "Amaliy baholashlar hozir bu serverda mavjud emas", ru: "Практические аттестации сейчас недоступны на этом сервере" },
  "The code runner is unavailable right now": { uz: "Kod ishga tushiruvchi hozir mavjud emas", ru: "Сервис запуска кода сейчас недоступен" },
  "The code runner is unavailable": { uz: "Kod ishga tushiruvchi mavjud emas", ru: "Сервис запуска кода недоступен" },
  "The code runner is busy. Try again in a minute.": { uz: "Kod ishga tushiruvchi band. Bir daqiqadan soʻng qayta urinib koʻring.", ru: "Сервис запуска кода занят. Попробуйте через минуту." },
  "Your previous code submission is still running. Wait for it to finish.": {
    uz: "Oldingi kodingiz hali bajarilmoqda. Tugashini kuting.",
    ru: "Ваш предыдущий код ещё выполняется. Дождитесь завершения.",
  },
  "The code runner is disabled on this server": { uz: "Bu serverda kod ishga tushiruvchi oʻchirilgan", ru: "Сервис запуска кода отключён на этом сервере" },
  "The runner produced no result": { uz: "Ishga tushiruvchi natija qaytarmadi", ru: "Сервис запуска не вернул результат" },
  "Malformed runner result": { uz: "Ishga tushiruvchi natijasi notoʻgʻri formatda", ru: "Некорректный результат сервиса запуска" },
  "Time limit exceeded": { uz: "Vaqt chegarasidan oshib ketdi", ru: "Превышен лимит времени" },
  "Output limit exceeded": { uz: "Chiqish hajmi chegarasidan oshib ketdi", ru: "Превышен лимит вывода" },
  "Memory, process or time limit exceeded": { uz: "Xotira, jarayon yoki vaqt chegarasidan oshib ketdi", ru: "Превышен лимит памяти, процессов или времени" },
  "Verification request not found": { uz: "Tasdiqlash soʻrovi topilmadi", ru: "Запрос на подтверждение не найден" },
  "You cannot review your own verification": { uz: "Oʻz tasdiqlash soʻrovingizni tekshira olmaysiz", ru: "Нельзя проверять собственный запрос на подтверждение" },
  "This request has already been decided": { uz: "Bu soʻrov boʻyicha allaqachon qaror qabul qilingan", ru: "По этому запросу уже принято решение" },
  "This request is no longer pending": { uz: "Bu soʻrov endi kutilmayapti", ru: "Этот запрос больше не ожидает решения" },
  "The assessment attempt behind this request is not a passed attempt": { uz: "Bu soʻrovdagi baholash urinishi muvaffaqiyatli emas", ru: "Попытка аттестации в этом запросе не является успешной" },
  "This skill changed at the same time. Try again.": { uz: "Bu koʻnikma shu paytda oʻzgardi. Qayta urinib koʻring.", ru: "Этот навык одновременно изменился. Попробуйте ещё раз." },
  // Authoring
  "Choose a skill and level or a promotion rank.": { uz: "Koʻnikma va darajani yoki karyera darajasini tanlang.", ru: "Выберите навык и уровень или ранг для повышения." },
  "A new version must keep its original target.": { uz: "Yangi versiya asl maqsadini saqlashi kerak.", ru: "Новая версия должна сохранить исходную цель." },
  "A newer version already exists. Open it from history.": { uz: "Yangiroq versiya allaqachon mavjud. Uni tarixdan oching.", ru: "Уже есть более новая версия. Откройте её из истории." },
  "This version changed or is no longer editable. Reload the assessment.": {
    uz: "Bu versiya oʻzgargan yoki endi tahrirlanmaydi. Baholashni qayta yuklang.",
    ru: "Эта версия изменилась или больше не редактируется. Перезагрузите аттестацию.",
  },
  "Cannot publish this assessment.": { uz: "Bu baholashni eʼlon qilib boʻlmaydi.", ru: "Эту аттестацию нельзя опубликовать." },
  "Use questions for choice assessments and test cases for practical assessments.": {
    uz: "Tanlovli baholashlar uchun savollardan, amaliy baholashlar uchun test holatlaridan foydalaning.",
    ru: "Используйте вопросы для тестов с выбором ответа и тест-кейсы для практических аттестаций.",
  },
  "Each case needs an expected JSON value.": { uz: "Har bir holat uchun kutilgan JSON qiymat kerak.", ru: "Для каждого кейса нужно ожидаемое значение в JSON." },
  // Projects and reviews
  "Unknown technology": { uz: "Nomaʼlum texnologiya", ru: "Неизвестная технология" },
  "You cannot review your own project": { uz: "Oʻz loyihangizni tekshira olmaysiz", ru: "Нельзя проверять собственный проект" },
  "This project is already waiting for mentor review": { uz: "Bu loyiha allaqachon mentor tekshiruvini kutmoqda", ru: "Этот проект уже ожидает проверки ментора" },
  "This project changed since you opened it. Reload it and apply your edits again.": {
    uz: "Siz ochganingizdan beri bu loyiha oʻzgardi. Uni qayta yuklab, tahrirlaringizni yana kiriting.",
    ru: "Проект изменился с момента открытия. Перезагрузите его и внесите правки снова.",
  },
  "This submission has already been decided or withdrawn": { uz: "Bu topshiriq boʻyicha qaror qabul qilingan yoki u qaytarib olingan", ru: "По этой отправке уже принято решение, или она отозвана" },
  "This submission is no longer waiting for review": { uz: "Bu topshiriq endi tekshiruvni kutmayapti", ru: "Эта отправка больше не ожидает проверки" },
  "This version of the project is already verified": { uz: "Loyihaning bu versiyasi allaqachon tasdiqlangan", ru: "Эта версия проекта уже подтверждена" },
  "A mentor rejected this project as verification evidence. That decision is final for this project.": {
    uz: "Mentor bu loyihani tasdiqlash dalili sifatida rad etdi. Bu loyiha uchun qaror yakuniy.",
    ru: "Ментор отклонил этот проект как подтверждение. Для этого проекта решение окончательное.",
  },
  "Only an archived project can be restored": { uz: "Faqat arxivlangan loyihani tiklash mumkin", ru: "Восстановить можно только архивный проект" },
  "Publish the project before submitting it for verification": { uz: "Tasdiqlashga yuborishdan oldin loyihani eʼlon qiling", ru: "Опубликуйте проект перед отправкой на подтверждение" },
  "Restore the archived project instead of publishing it": { uz: "Arxivlangan loyihani eʼlon qilish oʻrniga uni tiklang", ru: "Восстановите архивный проект вместо публикации" },
  "Restore the project before editing it": { uz: "Tahrirlashdan oldin loyihani tiklang", ru: "Восстановите проект перед редактированием" },
  "This project has reached the submission limit": { uz: "Bu loyiha yuborishlar chegarasiga yetdi", ru: "Для этого проекта достигнут лимит отправок" },
  "This project is already archived": { uz: "Bu loyiha allaqachon arxivlangan", ru: "Этот проект уже в архиве" },
  "This project is already published": { uz: "Bu loyiha allaqachon eʼlon qilingan", ru: "Этот проект уже опубликован" },
  "Update the project with the requested changes before resubmitting": { uz: "Qayta yuborishdan oldin loyihaga soʻralgan oʻzgarishlarni kiriting", ru: "Перед повторной отправкой внесите запрошенные изменения" },
  "This project is waiting for mentor review. Withdraw the submission to edit it.": {
    uz: "Bu loyiha mentor tekshiruvini kutmoqda. Tahrirlash uchun yuborishni qaytarib oling.",
    ru: "Проект ожидает проверки ментора. Чтобы редактировать, отзовите отправку.",
  },
  "Tell the developer what to change: feedback needs at least a sentence when you do not approve": {
    uz: "Dasturchiga nimani oʻzgartirish kerakligini yozing: tasdiqlamasangiz, fikr kamida bir gapdan iborat boʻlishi kerak",
    ru: "Напишите разработчику, что изменить: если вы не одобряете проект, отзыв должен содержать хотя бы одно предложение",
  },
  "An approval cannot rate a criterion as not met. Request changes instead.": {
    uz: "Tasdiqlashda mezonni «bajarilmagan» deb baholab boʻlmaydi. Buning oʻrniga oʻzgarishlar soʻrang.",
    ru: "При одобрении нельзя оценить критерий как невыполненный. Вместо этого запросите изменения.",
  },
  "The review is incomplete": { uz: "Tekshiruv toʻliq emas", ru: "Проверка не завершена" },
  // Practice
  "Challenge not found": { uz: "Topshiriq topilmadi", ru: "Задание не найдено" },
  "This challenge takes HTML and CSS only": { uz: "Bu topshiriq faqat HTML va CSS qabul qiladi", ru: "Это задание принимает только HTML и CSS" },
  "Complete the prerequisite challenges first": { uz: "Avval oldingi topshiriqlarni bajaring", ru: "Сначала выполните предыдущие задания" },
  "This challenge takes answers only": { uz: "Bu topshiriq faqat javoblarni qabul qiladi", ru: "Это задание принимает только ответы" },
  "This challenge takes code only": { uz: "Bu topshiriq faqat kod qabul qiladi", ru: "Это задание принимает только код" },
  "The quiz answers are not valid": { uz: "Test javoblari yaroqsiz", ru: "Ответы на тест недействительны" },
  "Lesson not found": { uz: "Dars topilmadi", ru: "Урок не найден" },
  "Checklist item not found": { uz: "Checklist bandi topilmadi", ru: "Пункт чек-листа не найден" },
  "Complete the previous lesson first": { uz: "Avval oldingi darsni tugating", ru: "Сначала завершите предыдущий урок" },
  "This reward was already recorded": { uz: "Bu mukofot allaqachon qayd etilgan", ru: "Эта награда уже начислена" },
  // Validation messages written in the DTOs
  "Choose at least one technology": { uz: "Kamida bitta texnologiyani tanlang", ru: "Выберите хотя бы одну технологию" },
  "Display name: 3–32 letters, digits, spaces, dots, dashes or underscores": {
    uz: "Ism: 3–32 ta harf, raqam, boʻsh joy, nuqta, chiziqcha yoki pastki chiziq",
    ru: "Имя: от 3 до 32 букв, цифр, пробелов, точек, дефисов или подчёркиваний",
  },
  "Each skill can be linked once": { uz: "Har bir koʻnikmani faqat bir marta bogʻlash mumkin", ru: "Каждый навык можно указать только один раз" },
  "Each technology can be chosen once": { uz: "Har bir texnologiyani faqat bir marta tanlash mumkin", ru: "Каждую технологию можно выбрать только один раз" },
  "Enter a valid email address": { uz: "Toʻgʻri email manzilini kiriting", ru: "Введите корректный адрес электронной почты" },
  "Evidence must be an https:// link": { uz: "Dalil https:// havolasi boʻlishi kerak", ru: "Подтверждение должно быть ссылкой https://" },
  "Give the developer at least a sentence of feedback": { uz: "Dasturchiga kamida bir gaplik fikr yozing", ru: "Напишите разработчику хотя бы одно предложение отзыва" },
  "Link at least one skill": { uz: "Kamida bitta koʻnikmani bogʻlang", ru: "Укажите хотя бы один навык" },
  "Use at least 10 characters for the password": { uz: "Parol kamida 10 ta belgidan iborat boʻlsin", ru: "Пароль должен содержать не менее 10 символов" },
  "code must be a challenge code": { uz: "code topshiriq kodi boʻlishi kerak", ru: "code должен быть кодом задания" },
  "code must not contain NUL characters": { uz: "code NUL belgilarini oʻz ichiga olmasligi kerak", ru: "code не должен содержать символы NUL" },
  "githubUrl must be a link to github.com": { uz: "githubUrl github.com havolasi boʻlishi kerak", ru: "githubUrl должен быть ссылкой на github.com" },
  "value must be an index or a list of indexes": { uz: "value indeks yoki indekslar roʻyxati boʻlishi kerak", ru: "value должно быть индексом или списком индексов" },
  "js must not contain NUL characters": { uz: "js NUL belgilarini oʻz ichiga olmasligi kerak", ru: "js не должен содержать символы NUL" },
  "css must not contain NUL characters": { uz: "css NUL belgilarini oʻz ichiga olmasligi kerak", ru: "css не должен содержать символы NUL" },
  "html must not contain NUL characters": { uz: "html NUL belgilarini oʻz ichiga olmasligi kerak", ru: "html не должен содержать символы NUL" },
  "files must not contain NUL characters": { uz: "files NUL belgilarini oʻz ichiga olmasligi kerak", ru: "files не должен содержать символы NUL" },
  "Send every file of the ticket": { uz: "Vazifaning barcha fayllarini yuboring", ru: "Отправьте все файлы задачи" },
  // Assessment authoring: publication checks (admin editor)
  "Enter an assessment title.": { uz: "Baholash sarlavhasini kiriting.", ru: "Введите название аттестации." },
  "Add instructions.": { uz: "Koʻrsatmalarni qoʻshing.", ru: "Добавьте инструкции." },
  "The skill and category must be active.": { uz: "Koʻnikma va kategoriya faol boʻlishi kerak.", ru: "Навык и категория должны быть активны." },
  "Add at least one question.": { uz: "Kamida bitta savol qoʻshing.", ru: "Добавьте хотя бы один вопрос." },
  "Enter a unique prompt.": { uz: "Takrorlanmaydigan savol matnini kiriting.", ru: "Введите уникальный текст вопроса." },
  "Use distinct, nonempty options.": { uz: "Boʻsh boʻlmagan, takrorlanmaydigan variantlardan foydalaning.", ru: "Используйте разные непустые варианты." },
  "Remove duplicate keys.": { uz: "Takroriy kalitlarni olib tashlang.", ru: "Удалите повторяющиеся ключи." },
  "Set a practical time limit.": { uz: "Amaliy topshiriq uchun vaqt chegarasini belgilang.", ru: "Задайте ограничение времени для практического задания." },
  "Provide a problem description and a signature matching the function name.": {
    uz: "Masala tavsifini va funksiya nomiga mos signaturani kiriting.",
    ru: "Укажите описание задачи и сигнатуру, совпадающую с именем функции.",
  },
  "Provide starter code within the source limit.": { uz: "Manba chegarasidan oshmaydigan boshlangʻich kodni kiriting.", ru: "Укажите начальный код в пределах лимита исходного кода." },
  "Test inputs must be unique.": { uz: "Test kirish maʼlumotlari takrorlanmasligi kerak.", ru: "Входные данные тестов должны быть уникальными." },
  "Provide a bounded expected value.": { uz: "Hajmi cheklangan kutilgan qiymatni kiriting.", ru: "Укажите ожидаемое значение ограниченного размера." },
  "Expected test results exceed the runner output budget.": { uz: "Kutilgan test natijalari ishga tushirgich chiqish hajmidan oshib ketdi.", ru: "Ожидаемые результаты тестов превышают лимит вывода среды запуска." },
  "Reduce the practical content to 60 KB.": { uz: "Amaliy topshiriq hajmini 60 KB gacha kamaytiring.", ru: "Сократите практическое задание до 60 КБ." },
  "This target has a publication. Revise it or archive it first.": {
    uz: "Bu maqsad uchun eʼlon qilingan versiya bor. Avval uni qayta koʻrib chiqing yoki arxivlang.",
    ru: "Для этой цели уже есть опубликованная версия. Сначала создайте новую версию или архивируйте её.",
  },
  "functionName must be a JavaScript identifier": { uz: "functionName JavaScript identifikatori boʻlishi kerak", ru: "functionName должно быть идентификатором JavaScript" },
  "At least two tests are required": { uz: "Kamida ikkita test kerak", ru: "Нужно не менее двух тестов" },
  "At least one visible example test is required": { uz: "Kamida bitta koʻrinadigan namuna test kerak", ru: "Нужен хотя бы один видимый пример" },
  "At least one hidden test is required": { uz: "Kamida bitta yashirin test kerak", ru: "Нужен хотя бы один скрытый тест" },
  "Test input must be an argument array": { uz: "Test kirishi argumentlar massivi boʻlishi kerak", ru: "Входные данные теста должны быть массивом аргументов" },
};

const QUESTION_PROBLEMS: Record<string, { uz: string; ru: string }> = {
  "2–6 options required": { uz: "2–6 ta variant kerak", ru: "нужно 2–6 вариантов" },
  "duplicate option ids": { uz: "variant identifikatorlari takrorlangan", ru: "повторяющиеся идентификаторы вариантов" },
  "no correct option": { uz: "toʻgʻri variant yoʻq", ru: "нет правильного варианта" },
  "correct option not among options": { uz: "toʻgʻri variant variantlar orasida yoʻq", ru: "правильный вариант отсутствует среди вариантов" },
  "single-answer question needs exactly one correct option": {
    uz: "bitta javobli savolda aynan bitta toʻgʻri variant boʻlishi kerak",
    ru: "в вопросе с одним ответом должен быть ровно один правильный вариант",
  },
};

type Pattern = { re: RegExp; uz: (...groups: string[]) => string; ru: (...groups: string[]) => string };

/** Messages with values in them, and class-validator's default messages (field names stay as in the API). */
const PATTERNS: readonly Pattern[] = [
  { re: /^Skill (\S+) not found$/, uz: (c) => `${c} koʻnikmasi topilmadi`, ru: (c) => `Навык ${c} не найден` },
  { re: /^Rank (\S+) not found$/, uz: (c) => `${c} darajasi topilmadi`, ru: (c) => `Ранг ${c} не найден` },
  { re: /^Category (\S+) not found$/, uz: (c) => `${c} kategoriyasi topilmadi`, ru: (c) => `Категория ${c} не найдена` },
  { re: /^Category (\S+) does not exist$/, uz: (c) => `${c} kategoriyasi mavjud emas`, ru: (c) => `Категория ${c} не существует` },
  { re: /^Prerequisite skill (\S+) does not exist$/, uz: (c) => `Talab qilingan ${c} koʻnikmasi mavjud emas`, ru: (c) => `Обязательный навык ${c} не существует` },
  { re: /^Missing (\S+) header$/, uz: (h) => `${h} sarlavhasi yetishmayapti`, ru: (h) => `Отсутствует заголовок ${h}` },
  { re: /^Up to (\d+) attempts per 24 hours$/, uz: (n) => `24 soatda koʻpi bilan ${n} ta urinish`, ru: (n) => `Не более ${n} попыток за 24 часа` },
  {
    re: /^You can have at most (\d+) projects\. Archive or reuse an existing one\.$/,
    uz: (n) => `Koʻpi bilan ${n} ta loyihangiz boʻlishi mumkin. Mavjud loyihani arxivlang yoki qayta foydalaning.`,
    ru: (n) => `Можно иметь не более ${n} проектов. Архивируйте или используйте существующий.`,
  },
  { re: /^Unknown technology: (.+)$/, uz: (c) => `Nomaʼlum texnologiya: ${c}`, ru: (c) => `Неизвестная технология: ${c}` },
  { re: /^Unknown or inactive skill: (.+)$/, uz: (c) => `Nomaʼlum yoki faol boʻlmagan koʻnikma: ${c}`, ru: (c) => `Неизвестный или неактивный навык: ${c}` },
  { re: /^Requires (.+) at (\w+) level$/, uz: (s, l) => `${s} koʻnikmasi ${l} darajada talab qilinadi`, ru: (s, l) => `Требуется ${s} на уровне ${l}` },
  { re: /^Rate (.+)$/, uz: (c) => `Baholang: ${c}`, ru: (c) => `Оцените: ${c}` },
  { re: /^(\S+) is rated more than once$/, uz: (c) => `${c} bir necha marta baholangan`, ru: (c) => `${c} оценён несколько раз` },
  { re: /^(\S+) must be at most (\d+) characters$/, uz: (p, n) => `${p} koʻpi bilan ${n} ta belgi boʻlishi kerak`, ru: (p, n) => `${p} должно содержать не более ${n} символов` },
  { re: /^(\S+) must be a full link such as (\S+)$/, uz: (p, l) => `${p} ${l} kabi toʻliq havola boʻlishi kerak`, ru: (p, l) => `${p} должно быть полной ссылкой, например ${l}` },
  { re: /^(\S+) must start with https:\/\/$/, uz: (p) => `${p} https:// bilan boshlanishi kerak`, ru: (p) => `${p} должно начинаться с https://` },
  { re: /^(\S+) must not contain a user name or password$/, uz: (p) => `${p} foydalanuvchi nomi yoki parolni oʻz ichiga olmasligi kerak`, ru: (p) => `${p} не должно содержать имя пользователя или пароль` },
  {
    re: /^(\S+) must point to a public website, not an IP address or local host$/,
    uz: (p) => `${p} IP manzil yoki lokal host emas, ommaviy saytga ishora qilishi kerak`,
    ru: (p) => `${p} должно указывать на публичный сайт, а не на IP-адрес или локальный хост`,
  },
  { re: /^(\S+) must not contain spaces or control characters$/, uz: (p) => `${p} boʻsh joy yoki boshqaruv belgilarini oʻz ichiga olmasligi kerak`, ru: (p) => `${p} не должно содержать пробелы или управляющие символы` },
  { re: /^property (\S+) should not exist$/, uz: (p) => `${p} maydoni ruxsat etilmagan`, ru: (p) => `Поле ${p} не допускается` },
  { re: /^(\S+) should not be empty$/, uz: (p) => `${p} boʻsh boʻlmasligi kerak`, ru: (p) => `${p} не должно быть пустым` },
  { re: /^(\S+) must be a string$/, uz: (p) => `${p} matn boʻlishi kerak`, ru: (p) => `${p} должно быть строкой` },
  { re: /^(\S+) must be an email$/, uz: (p) => `${p} email boʻlishi kerak`, ru: (p) => `${p} должно быть адресом электронной почты` },
  { re: /^(\S+) must be a boolean value$/, uz: (p) => `${p} mantiqiy qiymat boʻlishi kerak`, ru: (p) => `${p} должно быть логическим значением` },
  { re: /^(\S+) must be an integer number$/, uz: (p) => `${p} butun son boʻlishi kerak`, ru: (p) => `${p} должно быть целым числом` },
  { re: /^(\S+) must be an array$/, uz: (p) => `${p} massiv boʻlishi kerak`, ru: (p) => `${p} должно быть массивом` },
  { re: /^(\S+) must be a URL address$/, uz: (p) => `${p} URL manzil boʻlishi kerak`, ru: (p) => `${p} должно быть URL-адресом` },
  { re: /^(\S+) must be a UUID$/, uz: (p) => `${p} UUID boʻlishi kerak`, ru: (p) => `${p} должно быть UUID` },
  {
    re: /^(\S+) must be longer than or equal to (\d+) characters$/,
    uz: (p, n) => `${p} kamida ${n} ta belgidan iborat boʻlishi kerak`,
    ru: (p, n) => `${p} должно содержать не менее ${n} символов`,
  },
  {
    re: /^(\S+) must be shorter than or equal to (\d+) characters$/,
    uz: (p, n) => `${p} koʻpi bilan ${n} ta belgidan iborat boʻlishi kerak`,
    ru: (p, n) => `${p} должно содержать не более ${n} символов`,
  },
  { re: /^(\S+) must not be less than (-?\d+)$/, uz: (p, n) => `${p} ${n} dan kichik boʻlmasligi kerak`, ru: (p, n) => `${p} должно быть не меньше ${n}` },
  { re: /^(\S+) must not be greater than (-?\d+)$/, uz: (p, n) => `${p} ${n} dan katta boʻlmasligi kerak`, ru: (p, n) => `${p} должно быть не больше ${n}` },
  { re: /^(\S+) must be one of the following values: (.+)$/, uz: (p, v) => `${p} quyidagilardan biri boʻlishi kerak: ${v}`, ru: (p, v) => `${p} должно быть одним из значений: ${v}` },
  {
    re: /^(\S+) must contain at least (\d+) elements$/,
    uz: (p, n) => `${p} kamida ${n} ta elementdan iborat boʻlishi kerak`,
    ru: (p, n) => `${p} должно содержать не менее ${n} элементов`,
  },
  {
    re: /^(\S+) must contain no more than (\d+) elements$/,
    uz: (p, n) => `${p} koʻpi bilan ${n} ta elementdan iborat boʻlishi kerak`,
    ru: (p, n) => `${p} должно содержать не более ${n} элементов`,
  },
];

/** The message in the caller's language; unknown text is returned unchanged (English). */
export function localizeMessage(locale: Locale, message: string): string {
  if (locale === "en") return message;
  const exact = API_MESSAGES[message];
  if (exact) return exact[locale];
  // Authoring checks prefix a problem with its question number; the prompt itself is admin content.
  const numbered = /^Question (\d+): (.+)$/.exec(message);
  if (numbered) return `${locale === "uz" ? `${numbered[1]}-savol` : `Вопрос ${numbered[1]}`}: ${localizeMessage(locale, numbered[2]!)}`;
  const quoted = /^(".*"): (.+)$/.exec(message);
  const problem = quoted ? QUESTION_PROBLEMS[quoted[2]!] : undefined;
  if (quoted && problem) return `${quoted[1]}: ${problem[locale]}`;
  for (const pattern of PATTERNS) {
    const match = pattern.re.exec(message);
    if (match) return pattern[locale](...match.slice(1));
  }
  return message;
}
