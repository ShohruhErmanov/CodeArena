import type { Translation } from "../core";

/** The electric scooter: getting on, the speed and getting off. */
const en = {
  name: "Electric scooter",
  prompt: "Get on",
  speed: "Speed: {value} km/h",
  unit: "km/h",
  noRoom: "There is no room to stand on its left side.",
  keys: { ride: "ride", brake: "brake", turn: "turn", off: "get off" },
};

const uz: Translation<typeof en> = {
  name: "Elektr samokat",
  prompt: "Minish",
  speed: "Tezlik: {value} km/soat",
  unit: "km/soat",
  noRoom: "Chap tomonida turish uchun joy yoʻq.",
  keys: { ride: "yurish", brake: "tormoz", turn: "burilish", off: "tushish" },
};

const ru: Translation<typeof en> = {
  name: "Электросамокат",
  prompt: "Встать",
  speed: "Скорость: {value} км/ч",
  unit: "км/ч",
  noRoom: "Слева от него нет места, чтобы встать.",
  keys: { ride: "ехать", brake: "тормоз", turn: "поворот", off: "сойти" },
};

export const scooter = { en, uz, ru };
