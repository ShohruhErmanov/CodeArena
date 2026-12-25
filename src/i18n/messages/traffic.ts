import type { Translation } from "../core";

/** The traffic of the city: the light ahead of the player's car, and how many cars there are. */
const en = {
  ahead: "Traffic light ahead",
  light: { RED: "Red", RED_AND_YELLOW: "Red and yellow", GREEN: "Green", GREEN_FLASHING: "Green, ending", YELLOW: "Yellow", YELLOW_FLASHING: "Out of service, give way" },
  seconds: "{count} s",
  held: "Red light: the car waits at the line",
  density: "Traffic",
  densities: { low: "Light", medium: "Normal", high: "Heavy" },
};

const uz: Translation<typeof en> = {
  ahead: "Oldinda svetofor",
  light: { RED: "Qizil", RED_AND_YELLOW: "Qizil va sariq", GREEN: "Yashil", GREEN_FLASHING: "Yashil, tugayapti", YELLOW: "Sariq", YELLOW_FLASHING: "Ishlamayapti, yoʻl bering" },
  seconds: "{count} s",
  held: "Qizil chiroq: mashina chiziq oldida kutadi",
  density: "Transport",
  densities: { low: "Kam", medium: "Oddiy", high: "Koʻp" },
};

const ru: Translation<typeof en> = {
  ahead: "Впереди светофор",
  light: { RED: "Красный", RED_AND_YELLOW: "Красный и жёлтый", GREEN: "Зелёный", GREEN_FLASHING: "Зелёный, заканчивается", YELLOW: "Жёлтый", YELLOW_FLASHING: "Не работает, уступите дорогу" },
  seconds: "{count} с",
  held: "Красный свет: машина ждёт у линии",
  density: "Движение",
  densities: { low: "Мало", medium: "Обычно", high: "Много" },
};

export const traffic = { en, uz, ru };
