import { useEffect } from "react";
import { getLocale, useLocaleStore } from "@/i18n";
import { useSessionStore } from "@/features/session/sessionStore";
import { useCatalogStore } from "./catalogStore";

/**
 * Keeps the city's Practice catalogue current. Mounted once by the world page, so it runs:
 * - when the city is entered, and again when the player comes back from a challenge page
 *   (the world page mounts anew), always with a fresh request;
 * - when the interface language changes (titles are translated by the server);
 * - when the window regains focus, if the catalogue is older than a few seconds.
 * Signed-out visitors cause no request: the session store already knows there is no session.
 */
export function useFrontendCatalog(): void {
  const session = useSessionStore((s) => s.status);
  const locale = useLocaleStore((s) => s.locale);
  const load = useCatalogStore((s) => s.load);
  const reset = useCatalogStore((s) => s.reset);

  useEffect(() => {
    if (session === "authenticated") void load(locale, { force: true });
    else if (session === "anonymous") reset("signed-out");
    else if (session === "offline") reset("offline");
  }, [session, locale, load, reset]);

  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      if (useSessionStore.getState().status !== "authenticated") return;
      void load(getLocale());
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [load]);
}
