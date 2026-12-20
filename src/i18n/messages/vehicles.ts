import type { Translation } from "../core";

/** Driving: the door prompt, the HUD, refusals and the touch pedals. Car names stay as their makers spell them. */
const en = {
  prompt: {
    enter: "Get in",
    hint: "Press {key} to get in",
    tap: "Tap Get in",
  },
  hud: {
    label: "Driving {name}",
    speed: "Speed",
    unit: "km/h",
    gear: "Gear",
    gears: { D: "Drive", R: "Reverse", N: "Neutral" },
    handbrake: "Handbrake",
    camera: "Camera",
    cameras: { thirdPerson: "Chase", cockpit: "Cockpit", cinematic: "Cinematic" },
    keys: {
      drive: "Accelerate / brake, reverse",
      steer: "Steer",
      handbrake: "Handbrake",
      camera: "Change camera",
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
  },
  touch: {
    accelerate: "Accelerate",
    brake: "Brake or reverse",
    left: "Steer left",
    right: "Steer right",
    handbrake: "Handbrake",
    camera: "Change camera",
    exit: "Get out",
    reset: "Reset car",
  },
};

const uz: Translation<typeof en> = {
  prompt: {
    enter: "Oʻtirish",
    hint: "Mashinaga oʻtirish uchun {key} ni bosing",
    tap: "«Oʻtirish» tugmasini bosing",
  },
  hud: {
    label: "{name} boshqaruvida",
    speed: "Tezlik",
    unit: "km/soat",
    gear: "Uzatma",
    gears: { D: "Oldinga", R: "Orqaga", N: "Neytral" },
    handbrake: "Qoʻl tormozi",
    camera: "Kamera",
    cameras: { thirdPerson: "Orqadan", cockpit: "Salondan", cinematic: "Kino" },
    keys: {
      drive: "Tezlatish / tormoz, orqaga",
      steer: "Rul",
      handbrake: "Qoʻl tormozi",
      camera: "Kamerani almashtirish",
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
  },
  touch: {
    accelerate: "Tezlatish",
    brake: "Tormoz yoki orqaga",
    left: "Chapga burish",
    right: "Oʻngga burish",
    handbrake: "Qoʻl tormozi",
    camera: "Kamerani almashtirish",
    exit: "Tushish",
    reset: "Mashinani tiklash",
  },
};

const ru: Translation<typeof en> = {
  prompt: {
    enter: "Сесть",
    hint: "Нажмите {key}, чтобы сесть",
    tap: "Нажмите «Сесть»",
  },
  hud: {
    label: "За рулём {name}",
    speed: "Скорость",
    unit: "км/ч",
    gear: "Передача",
    gears: { D: "Вперёд", R: "Задний ход", N: "Нейтраль" },
    handbrake: "Ручной тормоз",
    camera: "Камера",
    cameras: { thirdPerson: "Сзади", cockpit: "Из салона", cinematic: "Кино" },
    keys: {
      drive: "Газ / тормоз, задний ход",
      steer: "Руль",
      handbrake: "Ручной тормоз",
      camera: "Сменить камеру",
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
  },
  touch: {
    accelerate: "Газ",
    brake: "Тормоз или задний ход",
    left: "Руль влево",
    right: "Руль вправо",
    handbrake: "Ручной тормоз",
    camera: "Сменить камеру",
    exit: "Выйти",
    reset: "Вернуть машину",
  },
};

export const vehicles = { en, uz, ru };
