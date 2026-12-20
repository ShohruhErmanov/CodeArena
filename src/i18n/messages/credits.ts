import type { Translation } from "../core";

/** The 3D credits page: third-party models, their authors and licences. Titles and licence names stay as their authors wrote them. */
const en = {
  title: "3D credits",
  intro: "CodeArena's own buildings, city and avatar are made by the project's scripts. These models come from other authors, used under their licences:",
  empty: "No third-party 3D models are used yet.",
  by: "by {author}",
  license: "Licence",
  source: "Original on Sketchfab",
  modified: "Optimised for real-time use (geometry, textures and scale may differ from the original).",
  link: "3D credits",
};

const uz: Translation<typeof en> = {
  title: "3D mualliflar",
  intro: "CodeArena’ning oʻz binolari, shahri va avatari loyiha skriptlari bilan yaratilgan. Quyidagi modellar boshqa mualliflarniki va ularning litsenziyalari asosida ishlatiladi:",
  empty: "Hozircha boshqa mualliflarning 3D modellari ishlatilmaydi.",
  by: "muallif: {author}",
  license: "Litsenziya",
  source: "Sketchfab’dagi asl nusxa",
  modified: "Real vaqtda ishlashi uchun optimallashtirilgan (geometriya, teksturalar va oʻlcham aslidan farq qilishi mumkin).",
  link: "3D mualliflar",
};

const ru: Translation<typeof en> = {
  title: "Авторы 3D-моделей",
  intro: "Собственные здания, город и аватар CodeArena созданы скриптами проекта. Эти модели принадлежат другим авторам и используются по их лицензиям:",
  empty: "Сторонние 3D-модели пока не используются.",
  by: "автор: {author}",
  license: "Лицензия",
  source: "Оригинал на Sketchfab",
  modified: "Оптимизировано для работы в реальном времени (геометрия, текстуры и масштаб могут отличаться от оригинала).",
  link: "Авторы 3D",
};

export const credits = { en, uz, ru };
