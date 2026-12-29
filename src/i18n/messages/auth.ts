import type { Translation } from "../core";

const en = {
  welcomeBack: "Welcome back",
  join: "Join CodeArena",
  signInLead: "Sign in to continue your developer career.",
  registerLead: "You begin as a junior developer, with a flat and some money of your own.",
  account: "Account",
  signIn: "Sign in",
  createAccount: "Create account",
  profileOf: "{name}: signed in. Open the profile",
  displayName: "Display name",
  displayNameHint: "3–32 characters. Shown to other developers.",
  email: "Email",
  password: "Password",
  passwordHint: "At least 10 characters.",
  pleaseWait: "Please wait…",
  signOut: "Sign out",
  signingOut: "Signing out…",
} as const;

const uz: Translation<typeof en> = {
  welcomeBack: "Qaytganingizdan xursandmiz",
  join: "CodeArena’ga qoʻshiling",
  signInLead: "Dasturchilik karyerangizni davom ettirish uchun tizimga kiring.",
  registerLead: "Junior dasturchi boʻlib boshlaysiz: uyingiz va birinchi pulingiz bor.",
  account: "Hisob",
  signIn: "Kirish",
  createAccount: "Hisob yaratish",
  profileOf: "{name}: tizimga kirilgan. Profilni ochish",
  displayName: "Koʻrinadigan ism",
  displayNameHint: "3–32 belgi. Boshqa dasturchilarga koʻrinadi.",
  email: "Email",
  password: "Parol",
  passwordHint: "Kamida 10 ta belgi.",
  pleaseWait: "Kuting…",
  signOut: "Chiqish",
  signingOut: "Chiqilmoqda…",
};

const ru: Translation<typeof en> = {
  welcomeBack: "С возвращением",
  join: "Присоединяйтесь к CodeArena",
  signInLead: "Войдите, чтобы продолжить карьеру разработчика.",
  registerLead: "Вы начинаете младшим разработчиком: со своей квартирой и первыми деньгами.",
  account: "Аккаунт",
  signIn: "Войти",
  createAccount: "Создать аккаунт",
  profileOf: "{name}: вход выполнен. Открыть профиль",
  displayName: "Отображаемое имя",
  displayNameHint: "От 3 до 32 символов. Видно другим разработчикам.",
  email: "Электронная почта",
  password: "Пароль",
  passwordHint: "Не менее 10 символов.",
  pleaseWait: "Подождите…",
  signOut: "Выйти",
  signingOut: "Выход…",
};

export const auth = { en, uz, ru };
