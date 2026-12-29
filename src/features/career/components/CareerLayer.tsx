import { Trophy } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { useAccountHousing } from "@/features/housing/store";
import { useSessionStore } from "@/features/session/sessionStore";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { useCareerStore } from "../store";
import { missionTitle } from "../words";

const CareerWindow = lazy(() => import("./CareerWindow"));
const NEWS_MS = 5000;

/** Identity, missions and messages follow the account; coming back to the page brings what another tab or device did. */
function useAccountCareer(): void {
  const userId = useSessionStore((s) => (s.status === "authenticated" ? (s.user?.id ?? null) : null));
  useEffect(() => {
    if (!userId) return;
    const load = () => void useCareerStore.getState().load();
    load();
    const onShow = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      useCareerStore.getState().forget();
    };
  }, [userId]);
}

/** "Mission complete" for a few seconds, below the news of the wallet. */
function MissionNews({ onWorld }: { onWorld: boolean }) {
  const t = useT();
  const news = useCareerStore((s) => s.news);
  const [over, setOver] = useState(0);
  useEffect(() => {
    if (!news) return;
    const timer = setTimeout(() => setOver(news.serial), NEWS_MS);
    return () => clearTimeout(timer);
  }, [news]);
  const shown = news && news.serial !== over ? news : null;
  return (
    <div role="status" className={cn("pointer-events-none fixed inset-x-0 z-50 flex justify-center px-4", onWorld ? "top-26 md:top-16" : "top-28")}>
      {shown && (
        <p key={shown.serial} className="coin-news flex max-w-[min(30rem,100%)] items-center gap-2 rounded-xl border border-primary/60 bg-surface-solid px-4 py-2 text-sm shadow-[0_20px_50px_-20px_rgb(2_6_18/0.9)]">
          <Trophy aria-hidden="true" className="size-4 shrink-0 text-[#ffc93c]" /> {t("career.tutorial.done", { name: missionTitle(t, shown.mission) })}
        </p>
      )}
    </div>
  );
}

/** On every page: keeps the career up to date and holds its window. */
export function CareerLayer({ onWorld }: { onWorld: boolean }) {
  const view = useCareerStore((s) => s.view);
  // Another page than the one it was opened on gives the player back.
  useEffect(() => () => useCareerStore.getState().close(), [onWorld]);
  useAccountCareer();
  useAccountHousing();
  return (
    <>
      <MissionNews onWorld={onWorld} />
      {view && (
        <Suspense fallback={null}>
          <CareerWindow view={view} />
        </Suspense>
      )}
    </>
  );
}
