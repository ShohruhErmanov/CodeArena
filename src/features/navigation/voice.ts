import { INTL_TAG, type Locale } from "@/i18n/core";

/** Spoken directions use the browser's own voices: no files, no service, nothing leaves the device by our doing. */
const synthesis = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis : null);

function voiceFor(locale: Locale): SpeechSynthesisVoice | null {
  const voices = synthesis()?.getVoices().filter((v) => v.lang.toLowerCase().replace("_", "-").split("-")[0] === locale) ?? [];
  // A voice on the device answers at once and keeps the text here.
  return voices.find((v) => v.localService) ?? null;
}

export const canSpeak = (locale: Locale): boolean => voiceFor(locale) !== null;

/** Browsers load their voices late and say so. */
export function onVoicesChange(listener: () => void): () => void {
  const speech = synthesis();
  speech?.addEventListener?.("voiceschanged", listener);
  return () => speech?.removeEventListener?.("voiceschanged", listener);
}

/** The newest instruction is the one that matters: it cuts off the one before. */
export function speak(locale: Locale, text: string): void {
  const speech = synthesis();
  const voice = voiceFor(locale);
  if (!speech || !voice) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  utterance.lang = voice.lang || INTL_TAG[locale];
  speech.cancel();
  speech.speak(utterance);
}
export const silence = (): void => synthesis()?.cancel();
