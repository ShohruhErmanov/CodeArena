import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import { describeApiError } from "@/lib/api/client";
import { practiceApi, type Catalog } from "../api";

/** The practice catalogue with the caller's states. Loaded on every visit, as passing a challenge changes it. */
export function useCatalog(): { catalog: Catalog | null; error: string | null } {
  const { locale } = useI18n();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    practiceApi
      .catalog()
      .then((next) => {
        if (!active) return;
        setCatalog(next);
        setError(null);
      })
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
    // The server localizes lesson and challenge text: reload it when the language changes.
  }, [locale]);

  return { catalog, error };
}
