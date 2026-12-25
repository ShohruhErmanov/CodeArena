import { lazy, Suspense, useEffect, useState } from "react";
import { useSessionStore } from "@/features/session/sessionStore";
import { useT } from "@/i18n";
import { useGarageStore } from "../store";

const GarageWindow = lazy(() => import("./GarageWindow"));
const NEWS_MS = 6000;

/** The garage follows the account: loaded on sign-in, forgotten on sign-out. */
function useAccountGarage(): void {
  const userId = useSessionStore((s) => (s.status === "authenticated" ? (s.user?.id ?? null) : null));
  useEffect(() => {
    if (!userId) return;
    void useGarageStore.getState().load();
    return () => useGarageStore.getState().forget();
  }, [userId]);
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
