import type { Translation } from "../core";

/** What the player owns, and every payment. Names of homes, furniture and products stand in housing.ts and economy.ts. */
const en = {
  title: "My property",
  open: "Everything you own",
  intro: "Your homes, cars and things in one place, each with what you paid for it. They stay yours; nothing here changes your XP, REP or rank.",
  groups: { homes: "Homes", cars: "Cars", furniture: "Furniture and equipment", things: "Other things" },
  noCars: "No car yet. The three showrooms in the city sell them for CA Coins or XP.",
  noFurniture: "Nothing bought yet. What came with your home is not listed here.",
  findCars: "Cars in the city are marked on its map. “My garage”, which opens from the same map, brings one from the garage to you.",
  granted: "Given to you",
  xp: "{value} XP",
  history: "Payments",
};
const uz: Translation<typeof en> = {
  title: "Mulkim",
  open: "Hamma mulkingiz",
  intro: "Uylaringiz, mashinalaringiz va buyumlaringiz bir joyda, har birining yonida toʻlagan narxingiz. Ular sizniki boʻlib qoladi. Bu yerdagi hech narsa XP, REP yoki darajangizni oʻzgartirmaydi.",
  groups: { homes: "Uylar", cars: "Mashinalar", furniture: "Mebel va jihozlar", things: "Boshqa buyumlar" },
  noCars: "Hozircha mashinangiz yoʻq. Shahardagi uchta salonda ularni CA Coins yoki XP evaziga olish mumkin.",
  noFurniture: "Hali hech narsa sotib olmagansiz. Uy bilan birga berilgan narsalar bu yerda koʻrsatilmaydi.",
  findCars: "Shaharda turganlari shahar xaritasida belgilangan. Garajdagisini shu xaritadan ochiladigan “Mening garajim” yoningizga keltiradi.",
  granted: "Sizga berilgan",
  xp: "{value} XP",
  history: "Toʻlovlar",
};
const ru: Translation<typeof en> = {
  title: "Моё имущество",
  open: "Всё, что у вас есть",
  intro: "Ваше жильё, машины и вещи в одном месте, рядом с каждой — сколько вы заплатили. Они остаются вашими. Ничто здесь не меняет XP, REP или ранг.",
  groups: { homes: "Жильё", cars: "Машины", furniture: "Мебель и техника", things: "Другие вещи" },
  noCars: "Машины пока нет. Их продают три салона в городе за CA Coins или XP.",
  noFurniture: "Пока ничего не куплено. То, что было в жилье с самого начала, здесь не показано.",
  findCars: "Машины в городе отмечены на карте. «Мой гараж», который открывается с той же карты, доставит к вам машину из гаража.",
  granted: "Досталось вам",
  xp: "{value} XP",
  history: "Платежи",
};

export const ownership = { en, uz, ru };
