import type { RetroChange, RetroWell } from "../../../config/progression.js";
import type { Text } from "../../companies/text.js";
import type { Strength } from "../domain/feedback.js";
import { tr } from "./types.js";

/** What the team lead says in a review. Remarks about the code itself come from modules/work/content/notes.ts. */
export const STRENGTHS: Readonly<Record<Strength, Text>> = {
  CLEAN: tr("Your changes went through after one round at most. That tells me you try them yourself before you show them.", "Oʻzgarishlaringiz koʻpi bilan bir marta qaytarildi. Demak, ularni koʻrsatishdan oldin oʻzingiz sinab koʻryapsiz.", "Ваши изменения проходили максимум после одного круга правок. Значит, вы сами пробуете их, прежде чем показать."),
  QA_CLEAN: tr("QA sent nothing back. You think of the cases nobody wrote into the ticket.", "QA hech narsani qaytarmadi. Vazifada yozilmagan holatlarni ham oʻylaysiz.", "QA ничего не вернула. Вы думаете и о случаях, которых нет в задаче."),
  DESCRIBED: tr("I understand your pull requests without asking. In a year that will still help somebody.", "Pull request’laringizni savol bermasdan tushunaman. Bu bir yildan keyin ham kimgadir yordam beradi.", "Ваши pull request’ы понятны мне без вопросов. Через год это всё ещё кому-то поможет."),
  ASKED: tr("You asked the mentor when you were stuck. That is quicker than an afternoon alone, and it counts for you.", "Tiqilib qolganda mentordan soʻradingiz. Bu yarim kun yolgʻiz oʻtirishdan tezroq va sizning foydangizga.", "Застряв, вы спросили ментора. Это быстрее, чем полдня в одиночку, и говорит в вашу пользу."),
};

export const ADVICE: Readonly<Record<"ROUNDS" | "ODD_CASES" | "ASK", Text>> = {
  ROUNDS: tr("Several tickets came back more than once. Before you send one, read its criteria aloud and try each of them.", "Bir nechta vazifa bir martadan koʻp qaytdi. Yuborishdan oldin mezonlarni ovoz chiqarib oʻqing va har birini sinab koʻring.", "Несколько задач возвращались больше одного раза. Перед отправкой прочитайте критерии вслух и проверьте каждый."),
  ODD_CASES: tr("QA keeps finding what the ticket did not name: nothing typed, a space too many, the same click twice. Try three odd cases of your own first.", "QA vazifada aytilmagan holatlarni topyapti: boʻsh maydon, ortiqcha boʻshliq, ikki marta bosish. Avval oʻzingiz uchta gʻalati holatni sinab koʻring.", "QA находит то, чего нет в задаче: пустое поле, лишний пробел, двойной клик. Сначала сами попробуйте три необычных случая."),
  ASK: tr("Once you went through many rounds without a single question. The mentor's hints cost nothing; use them earlier.", "Bir safar bitta ham savol bermay, koʻp marta qayta ishladingiz. Mentor maslahati bepul, undan ertaroq foydalaning.", "Один раз вы прошли много кругов и не задали ни одного вопроса. Подсказки ментора ничего не стоят, пользуйтесь ими раньше."),
};

/** The talk after a sprint: what went well, in the player's choice of words. */
export const WELL: Readonly<Record<RetroWell, Text>> = {
  "small-steps": tr("I went in small steps and looked at the result each time", "Kichik qadamlar bilan yurib, har safar natijani koʻrdim", "Небольшие шаги, и каждый раз взгляд на результат"),
  "read-first": tr("I read the ticket to the end before I wrote anything", "Kod yozishdan oldin vazifani oxirigacha oʻqidim", "Сначала вся задача до конца, потом код"),
  "tried-myself": tr("I tried my change by hand before I sent it", "Oʻzgarishni yuborishdan oldin oʻzim sinab koʻrdim", "Проверка вручную перед отправкой"),
  "asked-early": tr("I asked before I had lost much time", "Koʻp vaqt yoʻqotmasdan savol berdim", "Вопрос сразу, пока не ушло много времени"),
};

/** What to do otherwise next time, and what the mentor answers. */
export const CHANGE: Readonly<Record<RetroChange, { text: Text; reply: Text }>> = {
  "criteria-first": {
    text: tr("Go through every criterion before I send the pull request", "Pull request yuborishdan oldin har bir mezonni tekshirib chiqish", "Пройти каждый критерий перед отправкой pull request"),
    reply: tr("Good. Write them as a list into the description and tick them off. Whoever reviews will thank you, and you will find the missing one yourself.", "Yaxshi. Ularni tavsifga roʻyxat qilib yozing va belgilab boring. Tekshiruvchi rahmat aytadi, yetishmayotganini esa oʻzingiz topasiz.", "Хорошо. Запишите их списком в описание и отмечайте. Проверяющий скажет спасибо, а недостающий вы найдёте сами."),
  },
  "odd-cases": {
    text: tr("Try odd cases: nothing, too much, the same thing twice", "Gʻalati holatlarni sinash: hech narsa, juda koʻp, bir narsa ikki marta", "Пробовать необычные случаи: ничего, слишком много, одно и то же дважды"),
    reply: tr("Those three words find most faults: nothing, too much, twice. Keep them on a note beside the screen until you need the note no longer.", "Shu uch soʻz xatolarning koʻpini topadi: hech narsa, juda koʻp, ikki marta. Yodlab olguningizcha ekran yoniga yozib qoʻying.", "Эти три слова находят большинство ошибок: ничего, много, дважды. Держите их на листке у экрана, пока он не станет лишним."),
  },
  "describe-change": {
    text: tr("Say in the description why the change was needed", "Tavsifda oʻzgarish nega kerakligini yozish", "Писать в описании, зачем нужно изменение"),
    reply: tr("Two sentences are enough: what was wrong, and how you know that it is right now. If they are hard to write, the change is often not finished yet.", "Ikki gap yetadi: nima notoʻgʻri edi va endi toʻgʻriligini qayerdan bilasiz. Yozish qiyin boʻlsa, koʻpincha oʻzgarish hali tugamagan boʻladi.", "Хватит двух фраз: что было не так и откуда вы знаете, что теперь верно. Если их трудно написать, изменение часто ещё не закончено."),
  },
  "ask-sooner": {
    text: tr("Ask sooner when I am stuck", "Tiqilib qolsam, ertaroq soʻrash", "Раньше спрашивать, когда не получается"),
    reply: tr("Agreed. Half an hour without anything new is the signal. Come with what you expected, what you saw and what you tried.", "Kelishdik. Yarim soatda yangilik boʻlmasa, shu belgi. Nima kutganingiz, nima koʻrganingiz va nimani sinaganingiz bilan keling.", "Договорились. Полчаса без ничего нового и есть сигнал. Приходите с тем, чего ждали, что увидели и что пробовали."),
  },
};

/** What the lead and QA say when the finished tickets of a sprint are shown. */
export const DEMO = {
  lead: {
    all: tr("Everything we planned is done. Then let us look at it.", "Rejalashtirgan hamma ish bitdi. Endi koʻrib chiqamiz.", "Всё запланированное готово. Давайте посмотрим."),
    some: tr("Not everything was finished. That happens; what is left waits in the pool, with your code.", "Hammasi ham bitmadi. Shunday boʻladi; qolgani kodingiz bilan birga navbatda turibdi.", "Закончено не всё. Так бывает: остальное ждёт в списке вместе с вашим кодом."),
    none: tr("Nothing was finished this time. Tell me next time while the sprint still runs; then we can cut the ticket smaller.", "Bu safar hech narsa bitmadi. Keyingi safar sprint davomida ayting, vazifani maydalab olamiz.", "В этот раз ничего не закончено. В следующий раз скажите, пока спринт идёт: тогда разрежем задачу на части."),
  },
  qa: {
    clean: tr("I tried hard and found nothing. I do not say that often.", "Koʻp urindim, hech narsa topolmadim. Buni kamdan-kam aytaman.", "Проверка была строгой, и ничего не нашлось. Такое бывает нечасто."),
    found: tr("I found something, and it was repaired before customers saw it. That is what I am here for.", "Bir narsa topdim, mijozlar koʻrmasidan tuzatildi. Men aynan shuning uchun shu yerdaman.", "Кое-что нашлось, и это исправили раньше, чем увидели клиенты. Для этого я здесь."),
  },
} as const;
