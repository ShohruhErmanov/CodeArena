import { useState } from "react";
import { ApiRequestError, describeApiError } from "@/lib/api/client";

/** One request at a time. When something else was faster (another tab), the page is read again. */
export function useAct<T>(accept: (data: T) => void, reload: () => void) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const act = async (request: () => Promise<T>): Promise<T | null> => {
    if (busy) return null;
    setBusy(true);
    setProblem(null);
    try {
      const next = await request();
      accept(next);
      return next;
    } catch (e) {
      setProblem(describeApiError(e));
      if (e instanceof ApiRequestError && e.status === 409) reload();
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { busy, problem, act };
}
