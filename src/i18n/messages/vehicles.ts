import type { Translation } from "../core";

/** Driving: the door prompt, the speed with its warning lights, the key hint, refusals and the touch pedals. Car names stay as their makers spell them. */
const en = {
  prompt: {
    enter: "Get in",
  },
  hud: {
    label: "Driving {name}",
    unit: "km/h",
    reverse: "Reverse gear",
    handbrake: "Handbrake",
    lights: { label: "Lights", none: "all off", headlights: "headlights on", left: "left turn signal", right: "right turn signal", hazard: "hazard lights", cabin: "cabin light on", muted: "sound off" },
    keys: {
      handbrake: "Handbrake",
      camera: "Change camera",
      headlights: "Headlights",
      indicators: "Turn signals",
      hazard: "Hazard lights",
      cabin: "Cabin light",
      horn: "Horn",
      sound: "Sound on / off",
      reset: "Reset car",
      exit: "Get out",
    },
  },
  notice: {
    moving: "Stop the vehicle before exiting.",
    blocked: "No room to open the door here.",
    occupied: "Someone is already driving this car.",
    busy: "Wait until you are in or out.",
    airborne: "Land first.",
    notOwner: "This vehicle is not yours to drive.",
    unconfirmed: "The server did not confirm that this car is yours. Try again.",
  },
  touch: {
    accelerate: "Accelerate",
    brake: "Brake or reverse",
    left: "Steer left",
    right: "Steer right",
    handbrake: "Handbrake",
    camera: "Change camera",
    headlights: "Headlights",
    hazard: "Hazard lights",
    exit: "Get out",
    reset: "Reset car",
  },
};

const uz: Translation<typeof en> = {
  prompt: {
    enter: "Oʻtirish",
  },
  hud: {
    label: "{name} boshqaruvida",
    unit: "km/soat",
    reverse: "Orqaga uzatma",
    handbrake: "Qoʻl tormozi",
    lights: { label: "Chiroqlar", none: "hammasi oʻchiq", headlights: "faralar yoqilgan", left: "chap burilish chirogʻi", right: "oʻng burilish chirogʻi", hazard: "avariya chiroqlari", cabin: "salon chirogʻi yoqilgan", muted: "ovoz oʻchiq" },
    keys: {
      handbrake: "Qoʻl tormozi",
      camera: "Kamerani almashtirish",
      headlights: "Faralar",
      indicators: "Burilish chiroqlari",
      hazard: "Avariya chiroqlari",
      cabin: "Salon chirogʻi",
      horn: "Signal",
      sound: "Ovozni yoqish / oʻchirish",
      reset: "Mashinani tiklash",
      exit: "Tushish",
    },
  },
  notice: {
    moving: "Tushishdan oldin mashinani toʻxtating.",
    blocked: "Bu yerda eshikni ochishga joy yoʻq.",
    occupied: "Bu mashinani boshqa kishi boshqaryapti.",
    busy: "Oʻtirib yoki tushib boʻlguncha kuting.",
    airborne: "Avval yerga tushing.",
    notOwner: "Bu mashina sizga tegishli emas.",
    unconfirmed: "Server bu mashina sizniki ekanini tasdiqlamadi. Qayta urinib koʻring.",
  },
  touch: {
    accelerate: "Tezlatish",
    brake: "Tormoz yoki orqaga",
    left: "Chapga burish",
    right: "Oʻngga burish",
    handbrake: "Qoʻl tormozi",
    camera: "Kamerani almashtirish",
    headlights: "Faralar",
    hazard: "Avariya chiroqlari",
    exit: "Tushish",
    reset: "Mashinani tiklash",
  },
};

const ru: Translation<typeof en> = {
  prompt: {
    enter: "Сесть",
  },
  hud: {
    label: "За рулём {name}",
    unit: "км/ч",
    reverse: "Задний ход",
    handbrake: "Ручной тормоз",
    lights: { label: "Свет", none: "всё выключено", headlights: "фары включены", left: "левый поворотник", right: "правый поворотник", hazard: "аварийная сигнализация", cabin: "свет в салоне включён", muted: "звук выключен" },
    keys: {
      handbrake: "Ручной тормоз",
      camera: "Сменить камеру",
      headlights: "Фары",
      indicators: "Поворотники",
      hazard: "Аварийка",
      cabin: "Свет в салоне",
      horn: "Сигнал",
      sound: "Звук вкл. / выкл.",
      reset: "Вернуть машину",
      exit: "Выйти",
    },
  },
  notice: {
    moving: "Остановите машину, прежде чем выйти.",
    blocked: "Здесь не открыть дверь.",
    occupied: "Этой машиной уже кто-то управляет.",
    busy: "Дождитесь, пока сядете или выйдете.",
    airborne: "Сначала приземлитесь.",
    notOwner: "Этот автомобиль вам не принадлежит.",
    unconfirmed: "Сервер не подтвердил, что автомобиль ваш. Попробуйте ещё раз.",
  },
  touch: {
    accelerate: "Газ",
    brake: "Тормоз или задний ход",
    left: "Руль влево",
    right: "Руль вправо",
    handbrake: "Ручной тормоз",
    camera: "Сменить камеру",
    headlights: "Фары",
    hazard: "Аварийка",
    exit: "Выйти",
    reset: "Вернуть машину",
  },
};

export const vehicles = { en, uz, ru };
