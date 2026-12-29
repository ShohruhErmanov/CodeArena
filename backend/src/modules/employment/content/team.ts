import type { Text } from "../../companies/text.js";
import { tr } from "./types.js";

/** Where the player's work stands: nothing planned, a sprint that runs, or one that has closed and was not talked about yet. */
export type Moment = "planning" | "working" | "talk";
export type Relation = "lead" | "mentor" | "reviewer" | "qa" | "colleague";

/** What people of one's own team say when they are spoken to at work. It follows the player's work, not a clock. */
export const TEAM_LINES: Readonly<Record<Relation, Readonly<Record<Moment, Text>>>> = {
  lead: {
    planning: tr("Choose what comes next on the board. Better three tickets you finish than five you begin.", "Doskada keyingi ishni tanlang. Boshlangan beshta vazifadan tugatilgan uchtasi yaxshi.", "Выберите на доске, что дальше. Лучше три законченные задачи, чем пять начатых."),
    working: tr("How far is the sprint? If something turns out larger than it looked, I want to know today, not on the last day.", "Sprint qayerga yetdi? Biror ish kutilganidan katta chiqsa, oxirgi kuni emas, bugun bilishim kerak.", "Как идёт спринт? Если что-то оказалось больше, чем выглядело, лучше сказать сегодня, а не в последний день."),
    talk: tr("The sprint is closed. Let us talk for five minutes about how it went; it stands on your job page.", "Sprint yopildi. Qanday oʻtgani haqida besh daqiqa gaplashaylik, u ish sahifangizda turibdi.", "Спринт закрыт. Давайте пять минут поговорим, как он прошёл: разговор ждёт на странице работы."),
  },
  mentor: {
    planning: tr("Before you plan: is there a ticket you are a little afraid of? Take that one and two easy ones.", "Rejalashtirishdan oldin: biroz choʻchitadigan vazifa bormi? Oʻshani va yana ikkita osonini oling.", "Перед планированием: есть задача, которой вы немного побаиваетесь? Возьмите её и две простые."),
    working: tr("Show me what you have, not what is still missing. We begin there.", "Yetishmayotganini emas, bor narsani koʻrsating. Oʻshandan boshlaymiz.", "Покажите то, что уже есть, а не то, чего нет. С этого и начнём."),
    talk: tr("What would you do otherwise next time? One thing is enough.", "Keyingi safar nimani boshqacha qilasiz? Bitta narsa yetadi.", "Что в следующий раз вы сделаете иначе? Достаточно одного."),
  },
  reviewer: {
    planning: tr("My review list is empty. That will not last, I hope.", "Tekshiruv roʻyxatim boʻsh. Umid qilamanki, bu uzoqqa choʻzilmaydi.", "Список ревью пуст. Надеюсь, ненадолго."),
    working: tr("Send me small changes. I read thirty lines properly and three hundred badly.", "Kichik oʻzgarishlar yuboring. Oʻttiz qatorni diqqat bilan, uch yuztasini yuzaki oʻqiyman.", "Присылайте небольшие изменения. Тридцать строк читаются внимательно, триста плохо."),
    talk: tr("Read my comments of the last sprint once more in a row. Often the same one comes back.", "Oʻtgan sprintdagi izohlarimni ketma-ket yana bir oʻqing. Koʻpincha bittasi takrorlanadi.", "Перечитайте мои замечания за прошлый спринт подряд. Часто одно и то же повторяется."),
  },
  qa: {
    planning: tr("When you plan, leave room for what I find. I find something nearly every time.", "Rejalashtirganda men topadigan xatolar uchun ham joy qoldiring. Deyarli har safar nimadir topaman.", "Планируя, оставьте место на то, что найдёт проверка. Почти всегда что-нибудь находится."),
    working: tr("Before you send it to me: press the button twice, and leave a field empty. That is all I do first.", "Menga yuborishdan oldin tugmani ikki marta bosing va bitta maydonni boʻsh qoldiring. Men ham shundan boshlayman.", "Прежде чем отправить на проверку: нажмите кнопку дважды и оставьте поле пустым. С этого я и начинаю."),
    talk: tr("What I sent back was never about you. It was about somebody who will use this in a hurry.", "Qaytarganlarim hech qachon siz haqingizda emas edi. Ular bundan shoshib foydalanadigan odam haqida edi.", "Возвращённое касалось не вас, а человека, который будет пользоваться этим в спешке."),
  },
  colleague: {
    planning: tr("If you take something near the part I work on, tell me. Then we do not change the same lines.", "Men ishlayotgan qismga yaqin narsa olsangiz, ayting. Shunda bir xil qatorlarni oʻzgartirmaymiz.", "Если берёте что-то рядом с моей частью, скажите. Тогда мы не будем менять одни и те же строки."),
    working: tr("I am in the middle of something too. Write to me in the open channel, I answer before lunch.", "Men ham bir ishning oʻrtasidaman. Umumiy kanalga yozing, tushlikkacha javob beraman.", "У меня тоже работа в разгаре. Напишите в общий канал, отвечу до обеда."),
    talk: tr("Nice to see your tickets on the finished side. Mine will follow.", "Vazifalaringiz tugaganlar qatorida turgani yoqdi. Meniki ham boradi.", "Приятно видеть ваши задачи среди готовых. Мои подтянутся."),
  },
};
