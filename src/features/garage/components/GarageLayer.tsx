import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useSessionStore } from "@/features/session/sessionStore";
import { useT } from "@/i18n";
import { useGarageStore } from "../store";

const GarageWindow = lazy(() => import("./GarageWindow"));
const NEWS_MS = 6000;

const RETRY_MS = 3000;
const RETRY_MAX_MS = 60_000;

/**
 * The garage follows the account: loaded on sign-in, forgotten on sign-out. While the server does not answer it is asked
 * again and again, ever more rarely, since the player's cars stand in the city only once it is known where.
 */
function useAccountGarage(): void {
  const status = useSessionStore((s) => s.status);
  const userId = useSessionStore((s) => s.user?.id ?? null);
  const missing = useGarageStore((s) => s.garage === null);
  const owner = useRef<string | null>(null);
  useEffect(() => {
    // An unanswered question about the session is no sign-out.
    if (status === "unknown" || status === "offline") return;
    if (owner.current && owner.current !== userId) useGarageStore.getState().forget();
    if (userId && owner.current !== userId) void useGarageStore.getState().load();
    owner.current = userId;
  }, [status, userId]);
  useEffect(() => {
    if (!missing || (status !== "authenticated" && status !== "offline")) return;
    let wait = RETRY_MS;
    let timer = setTimeout(async function again() {
      await useGarageStore.getState().load();
      wait = Math.min(RETRY_MAX_MS, wait * 2);
      timer = setTimeout(again, wait);
    }, wait);
    return () => clearTimeout(timer);
  }, [missing, status]);
}

function News() {
  const t = useT();
  const news = useGarageStore((s) => s.news);
  const [over, setOver] = useState(0);
  useEffect(() => {
    if (!news) return;
    const timer = setTimeout(() => setOver(news.serial), NEWS_MS);
    return () => clearTimeout(timer);
  }, [news]);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-28 z-50 flex justify-center px-4">
      {news && news.serial !== over && <p className="rounded-xl border border-success/50 bg-surface-solid px-4 py-2 text-sm shadow-[0_20px_50px_-20px_rgb(2_6_18/0.9)]">{t(`garage.news.${news.kind}`, { name: news.name })}</p>}
    </div>
  );
}

/** The garage's window and its news. The way in is the full map ("My vehicles") and the staff of a dealership. */
export function GarageLayer() {
  const view = useGarageStore((s) => s.view);
  useAccountGarage();
  return (
    <>
      <News />
      {view && (
        <Suspense fallback={null}>
          <GarageWindow view={view} />
        </Suspense>
      )}
    </>
  );
}
