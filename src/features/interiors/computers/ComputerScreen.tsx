import { lazy, Suspense, useCallback, useEffect } from "react";
import { useNavigate } from "react-router";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { keepKeys } from "@/features/career/components/Dialog";
import { LOCATIONS_BY_ID } from "@/features/locations/registry/locations";
import { areaPath } from "@/features/practice/area/areas";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { isHome } from "../plans";
import { computerById, type Computer } from "./computers";
import { useComputerStore } from "./computerStore";
import { MARGIN } from "./flight";
import { computerPicture, releasePicture } from "./picture";

/** The page's half of a computer in use: its picture over the whole window, in the very place the camera left it. */
function Picture({ computer }: { computer: Computer }) {
  const mount = useCallback((host: HTMLDivElement | null) => host?.replaceChildren(computerPicture(computer)), [computer]);
  const aspect = computer.width / computer.height;
  return (
    <div
      ref={mount}
      aria-hidden="true"
      className="absolute [&>canvas]:size-full"
      style={{
        left: `${-MARGIN * 100}vw`,
        top: `${-MARGIN * 100}dvh`,
        width: `calc(${1 + 2 * MARGIN} * max(100vw, 100dvh * ${aspect}))`,
        height: `calc(${1 + 2 * MARGIN} * max(100dvh, 100vw / ${aspect}))`,
      }}
    />
  );
}

/** The page behind the practice routes. Loading it here as well has it ready when the camera arrives. */
const loadPractice = () => import("@/pages/PracticeAreaPage");

const loadHome = () => import("@/features/career/components/HomeDesktop");
const HomeDesktop = lazy(loadHome);

/** Every computer runs the practice of the building it stands in; the one at home has its own programs. */
function practiceOf(computer: Computer | undefined): string | null {
  const track = computer && LOCATIONS_BY_ID.get(computer.interiorId)?.practiceTrack;
  return track ? areaPath(track) : null;
}

/**
 * The computer-use state on the page: the screen's picture carries the view from the city into the practice, which starts
 * by itself once the camera has arrived. Standing up before that cancels it; so does a page that does not load.
 * Leaving the page or the walking mode gives the player back at once.
 */
export function ComputerScreen() {
  const t = useT();
  const using = useComputerStore((s) => s.phase === "using");
  const computerId = useComputerStore((s) => s.computerId);
  const leave = useComputerStore((s) => s.leave);
  const computer = computerId ? computerById(computerId) : undefined;

  const practice = practiceOf(computer);
  const atHome = computer !== undefined && isHome(computer.interiorId);
  const navigate = useNavigate();

  useEffect(() => {
    // A failure is handled below, when the page is needed.
    if (practice) loadPractice().catch(() => undefined);
    if (atHome) loadHome().catch(() => undefined);
  }, [practice, atHome]);
  useEffect(() => {
    if (!using || !practice) return;
    let cancelled = false;
    loadPractice().then(
      () => !cancelled && void navigate(practice),
      () => !cancelled && leave(),
    );
    return () => {
      cancelled = true;
    };
  }, [using, practice, navigate, leave]);
  useEffect(() => () => useComputerStore.getState().reset(), []);
  useEffect(() => (computerId ? releasePicture : undefined), [computerId]);

  if (!computer) return null;
  return (
    <div
      role="dialog"
      aria-modal={using}
      aria-label={t("world.computer.label")}
      aria-hidden={!using}
      onKeyDown={atHome ? keepKeys : undefined}
      className={cn("fixed inset-0 z-50 overflow-hidden bg-black transition-opacity duration-200 ease-out", using ? "opacity-100" : "pointer-events-none opacity-0")}
    >
      <Picture computer={computer} />
      {using && atHome && (
        <ErrorBoundary fallback={null} onError={leave}>
          <Suspense fallback={null}>
            <HomeDesktop />
          </Suspense>
        </ErrorBoundary>
      )}
      {using && (
        <button
          type="button"
          autoFocus
          onClick={leave}
          // In an office the only control here: Tab has nowhere else to go.
          onKeyDown={(event) => !atHome && event.key === "Tab" && event.preventDefault()}
          className="absolute bottom-[max(1.5rem,env(safe-area-inset-bottom))] left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-md border border-line-strong bg-surface-solid/90 px-4 py-2 text-sm text-foreground backdrop-blur-md hover:border-accent/70"
        >
          <kbd className="rounded border border-line-strong bg-background px-1.5 font-sans text-xs">Esc</kbd>
          {t("world.computer.leave")}
        </button>
      )}
    </div>
  );
}
