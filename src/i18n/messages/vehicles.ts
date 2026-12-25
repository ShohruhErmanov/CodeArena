import type { Translation } from "../core";

<<<<<<< HEAD
/** Driving: the door prompt, the speed, the key hint, refusals and the touch pedals. Car names stay as their makers spell them. */
=======
/** Driving: the door prompt, the HUD with its warning lights, refusals and the touch pedals. Car names stay as their makers spell them. */
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
const en = {
  prompt: {
    enter: "Get in",
  },
  hud: {
    label: "Driving {name}",
    unit: "km/h",
    reverse: "Reverse gear",
    handbrake: "Handbrake",
<<<<<<< HEAD
    keys: {
=======
    camera: "Camera",
    cameras: { thirdPerson: "Chase", cockpit: "Cockpit", cinematic: "Cinematic" },
    status: { ready: "Ready", driving: "Driving", braking: "Braking", reversing: "Reversing" },
    lights: { label: "Lights", none: "all off", headlights: "headlights on", left: "left turn signal", right: "right turn signal", hazard: "hazard lights", cabin: "cabin light on", muted: "sound off" },
    keys: {
      toggle: "Show or hide the keys",
      drive: "Accelerate / brake, reverse",
      steer: "Steer",
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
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
<<<<<<< HEAD
    keys: {
=======
    camera: "Kamera",
    cameras: { thirdPerson: "Orqadan", cockpit: "Salondan", cinematic: "Kino" },
    status: { ready: "Tayyor", driving: "Harakatda", braking: "Tormoz", reversing: "Orqaga" },
    lights: { label: "Chiroqlar", none: "hammasi oʻchiq", headlights: "faralar yoqilgan", left: "chap burilish chirogʻi", right: "oʻng burilish chirogʻi", hazard: "avariya chiroqlari", cabin: "salon chirogʻi yoqilgan", muted: "ovoz oʻchiq" },
    keys: {
      toggle: "Tugmalarni koʻrsatish yoki yashirish",
      drive: "Tezlatish / tormoz, orqaga",
      steer: "Rul",
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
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
<<<<<<< HEAD
    keys: {
=======
    camera: "Камера",
    cameras: { thirdPerson: "Сзади", cockpit: "Из салона", cinematic: "Кино" },
    status: { ready: "Готова", driving: "В движении", braking: "Торможение", reversing: "Задний ход" },
    lights: { label: "Свет", none: "всё выключено", headlights: "фары включены", left: "левый поворотник", right: "правый поворотник", hazard: "аварийная сигнализация", cabin: "свет в салоне включён", muted: "звук выключен" },
    keys: {
      toggle: "Показать или скрыть клавиши",
      drive: "Газ / тормоз, задний ход",
      steer: "Руль",
>>>>>>> 74db20a755568e59735a68931d967d908f061ea5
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
