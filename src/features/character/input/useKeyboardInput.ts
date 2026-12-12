import { useEffect } from "react";
import { isTypingTarget, KEY_BINDINGS, pressKey, releaseAll, releaseKey } from "./inputStore";

interface KeyboardInputOptions {
  /** Called for Escape (closes the interaction panel). */
  onEscape?: () => void;
}

/**
 * Wires the keyboard to the input store while explore mode is active.
 * - Ignores keys typed into inputs, textareas, selects and contenteditable.
 * - Ignores modifier shortcuts (Ctrl/Cmd/Alt) so browser shortcuts keep working.
 * - Releases everything on window blur and when the tab is hidden, so no key
 *   stays "stuck" after Alt-Tab.
 */
export function useKeyboardInput({ onEscape }: KeyboardInputOptions = {}): void {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onEscape?.();
        return;
      }
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      if (!KEY_BINDINGS[event.code]) return;
      // Space/arrows would scroll the page or press a focused button.
      event.preventDefault();
      pressKey(event.code);
    };
    const onKeyUp = (event: KeyboardEvent) => releaseKey(event.code);
    const onVisibility = () => {
      if (document.visibilityState !== "visible") releaseAll();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", releaseAll);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", releaseAll);
      document.removeEventListener("visibilitychange", onVisibility);
      releaseAll();
    };
  }, [onEscape]);
}
