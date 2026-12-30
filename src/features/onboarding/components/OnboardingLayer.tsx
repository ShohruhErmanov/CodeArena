import { ArrowRight, MapPin, PartyPopper } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { hasLearnt, tutorialRuns, useCareerStore } from "@/features/career/store";
import { useJobsStore } from "@/features/economy/jobs";
import { inputStore } from "@/features/character/input/inputStore";
import { useIsTouchDevice } from "@/features/character/input/useIsTouchDevice";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { useOutdoors } from "@/features/navigation/miniMapShown";
import { useSessionStore } from "@/features/session/sessionStore";
import { useVehicleStore } from "@/features/vehicles/store";
import { isRendererUnavailable, useWorldStore } from "@/features/world/store/worldStore";
import { useT } from "@/i18n";
import type { Direction } from "../api";
import { destinationOf, distanceTo, followRoute, lookForArrival, resume, setOut } from "../journey";
import { useOnboardingStore } from "../store";
import { Card } from "./Card";
import { EarnAlert } from "./EarnAlert";

const GuideWindow = lazy(() => import("./GuideWindow"));

/** The city is seen for a moment before anybody speaks, ms; also how often a busy screen is looked at again. */
const PAUSE_MS = 1500;
const LOOK_MS = 400;
/** The way out of a card or the window, ms. */
const LEAVE_MS = 250;
/** Whoever walks this far from the campus does not need its greeting any more, metres. */
const GONE = 45;

/** Stays true a moment longer than `shown`, for the closing animation. */
function usePresence(shown: boolean): boolean {
  const [mounted, setMounted] = useState(shown);
  if (shown && !mounted) setMounted(true);
  useEffect(() => {
    if (shown) return;
    const timer = setTimeout(() => setMounted(false), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [shown]);
  return shown || mounted;
}

/** The player is in the city and sees it: in 3D once the loading screen has gone, or on the flat map. */
function useInCity(): boolean {
  const outdoors = useOutdoors();
  return useWorldStore((s) => (s.viewMode === "2d" || isRendererUnavailable(s.rendererStatus) ? true : s.cityOpen && outdoors));
}

function useProgress(inCity: boolean, inTutorial: boolean): void {
  const known = useSessionStore((s) => s.status === "authenticated" || s.status === "anonymous");
  const userId = useSessionStore((s) => (s.status === "authenticated" ? (s.user?.id ?? null) : null));
  const status = useOnboardingStore((s) => s.progress?.status);
  // A server that does not answer says nothing about the account.
  useEffect(() => {
    if (known) void useOnboardingStore.getState().load(userId);
  }, [known, userId]);
  useEffect(() => () => useOnboardingStore.getState().hide(), []);
  useEffect(() => {
    if (!inCity || inTutorial || !status || status === "SKIPPED" || status === "COMPLETED") return;
    // Every window of the city pauses the player: the notice waits until none is open.
    const timer = setInterval(() => inputStore.getState().enabled && useOnboardingStore.getState().notify(), PAUSE_MS);
    return () => clearInterval(timer);
  }, [inCity, inTutorial, status]);
  useEffect(() => {
    if (!inCity || (status !== "NAVIGATION_ACTIVE" && status !== "DESTINATION_SELECTED")) return;
    // After the running shift has been read, whose route goes first.
    const timer = setTimeout(resume, PAUSE_MS);
    return () => clearTimeout(timer);
  }, [inCity, status]);
}

function useJourney(): void {
  const travelling = useOnboardingStore((s) => s.target !== null);
  const arrived = useOnboardingStore((s) => s.arrived);
  const panelOpen = useInteractionStore((s) => s.openId !== null);
  useEffect(followRoute, []);
  useEffect(() => {
    if (!travelling) return;
    const timer = setInterval(lookForArrival, LOOK_MS);
    return () => clearInterval(timer);
  }, [travelling]);
  useEffect(() => {
    if (!arrived) return;
    const leave = () => useOnboardingStore.setState({ arrived: null });
    if (panelOpen) return leave();
    const timer = setInterval(() => (distanceTo(arrived) ?? 0) > GONE && leave(), LOOK_MS * 2);
    return () => clearInterval(timer);
  }, [arrived, panelOpen]);
}

/** At the campus: what stands here, how to begin, and the way to the other one. */
function Arrival({ open, direction }: { open: boolean; direction: Direction }) {
  const t = useT();
  const touch = useIsTouchDevice();
  const onFoot = useVehicleStore((s) => s.phase === "onFoot");
  const close = useCallback(() => useOnboardingStore.setState({ arrived: null }), []);
  const other: Direction = direction === "FRONTEND" ? "BACKEND" : "FRONTEND";
  const place = destinationOf(direction);
  return (
    <Card open={open} onClose={close} icon={<PartyPopper />} title={t(`onboarding.arrival.${direction}.title`)}>
      <p className="mt-1.5 text-sm leading-relaxed text-foreground/90">
        {t(`onboarding.arrival.${direction}.text`)} {t(!onFoot ? "onboarding.arrival.car" : touch ? "onboarding.arrival.touch" : "onboarding.arrival.key")}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {onFoot && place && <Button className="h-10" onClick={() => useInteractionStore.getState().open(place.id)}>{t("onboarding.arrival.start")} <ArrowRight /></Button>}
        <Button variant="secondary" className="h-10" disabled={!destinationOf(other)} onClick={() => setOut(other)}><MapPin /> {t(`onboarding.arrival.other.${other}`)}</Button>
      </div>
    </Card>
  );
}

/** The introduction for new players: the notice, the guide, and the greeting at the campus the GPS has led to. */
export default function OnboardingLayer() {
  const inCity = useInCity();
  const view = useOnboardingStore((s) => s.view);
  const arrived = useOnboardingStore((s) => s.arrived);
  const [last, setLast] = useState<Direction>("FRONTEND");
  if (arrived && arrived !== last) setLast(arrived);
  // One guide at a time: first the missions of the tutorial, played or skipped, then this notice.
  // Whoever has solved a challenge with the guide knows what the notice says.
  const inTutorial = useCareerStore((s) => tutorialRuns(s) || hasLearnt(s));
  useProgress(inCity, inTutorial);
  useJourney();
  // The running shift has the same corner on a phone, and goes first.
  const working = useJobsStore((s) => s.shift !== null);
  const alerting = view === "alert" && inCity && !working && !inTutorial;
  const alertSeen = usePresence(alerting);
  const guiding = usePresence(view === "guide");
  const greeting = usePresence(arrived !== null && inCity);
  return (
    <>
      {alertSeen && (
        // Below the district and the weather, which stand in this corner on a phone; menus of the city open above it.
        <div className="pointer-events-none fixed inset-x-3 top-[6.25rem] z-10 md:top-4 md:left-4">
          <EarnAlert open={alerting} />
        </div>
      )}
      {greeting && (
        <div className="pointer-events-none fixed inset-x-0 top-[max(4.5rem,env(safe-area-inset-top))] z-30 flex justify-center px-4 md:top-5 md:max-xl:justify-start">
          <Arrival open={arrived !== null && inCity} direction={last} />
        </div>
      )}
      {guiding && (
        <Suspense fallback={null}>
          <GuideWindow open={view === "guide"} />
        </Suspense>
      )}
    </>
  );
}
