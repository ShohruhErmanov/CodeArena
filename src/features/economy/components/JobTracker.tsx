import { BriefcaseBusiness, Check, MapPin, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useInteriorStore as useCompanyStore } from "@/features/company-interiors/store";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { navigateToPoint } from "@/features/navigation/destination";
import { distanceText } from "@/features/navigation/names";
import { useNavigationStore } from "@/features/navigation/store";
import { useVehicleStore } from "@/features/vehicles/store";
import { currentSpot } from "@/features/world/map/currentSpot";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import type { Shift, Stop } from "../api";
import { stopOf, useJobsStore } from "../jobs";
import { clock, useNow } from "../useNow";
import { jobName } from "../words";
import { Coins } from "./Coins";

const LOOK_MS = 250;
/** After a refusal the server is asked again this much later. */
const AGAIN_MS = 3000;
/** Nobody gets in or out of a taxi that moves, km/h. */
const STOPPED = 8;

/** The GPS leads to the stop; the player may still choose another destination, and come back with the button. */
function useGuide(stop: Stop | null): void {
  useEffect(() => {
    if (!stop) return;
    navigateToPoint(stop.x, stop.z, stop.place);
    return () => {
      const { waypoint, clear } = useNavigationStore.getState();
      if (waypoint?.x === stop.x && waypoint.z === stop.z) clear();
    };
  }, [stop]);
}

type Need = "way" | "car" | "foot" | "slow" | "wait";

/** Looks four times a second where the player is, and tells the server when they are at the stop. */
function useArrival(shift: Shift, stop: Stop | null): { need: Need; metres: number | null } {
  const [seen, setSeen] = useState<{ need: Need; metres: number | null }>({ need: "way", metres: null });
  const again = useRef(0);
  useEffect(() => {
    if (!stop) return;
    const timer = setInterval(() => {
      const spot = currentSpot();
      if (!spot || useInteriorStore.getState().insideId !== null || useCompanyStore.getState().floorId !== null) return;
      const away = Math.hypot(spot.x - stop.x, spot.z - stop.z);
      const { phase, speedKmh } = useVehicleStore.getState();
      const { busy, reach, serverAhead } = useJobsStore.getState();
      const near = away <= (shift.radius ?? 0) - 0.5;
      let need: Need = "way";
      if (near && shift.by === "CAR" && phase !== "seated") need = "car";
      else if (near && shift.by === "FOOT" && phase !== "onFoot") need = "foot";
      else if (near && speedKmh > STOPPED) need = "slow";
      else if (near) need = "wait";
      // Ten-metre steps far away: the text then changes only now and then.
      const metres = away > 30 ? Math.round(away / 10) * 10 : Math.round(away);
      setSeen((last) => (last.need === need && last.metres === metres ? last : { need, metres }));
      const now = Date.now();
      if (need !== "wait" || busy || now < again.current || (shift.readyAt && now + serverAhead < Date.parse(shift.readyAt))) return;
      again.current = now + AGAIN_MS;
      void reach({ x: spot.x, z: spot.z }).then((agreed) => {
        if (agreed) again.current = 0;
      });
    }, LOOK_MS);
    return () => clearInterval(timer);
  }, [shift, stop]);
  return seen;
}

function Running({ shift }: { shift: Shift }) {
  const { t, number } = useI18n();
  const stop = stopOf(shift);
  const ahead = useJobsStore((s) => s.serverAhead);
  const quit = useJobsStore((s) => s.quit);
  const load = useJobsStore((s) => s.load);
  const elsewhere = useNavigationStore((s) => stop !== null && !(s.waypoint?.x === stop.x && s.waypoint.z === stop.z));
  const [leaving, setLeaving] = useState(false);
  const left = Date.parse(shift.expiresAt) - (useNow() + ahead);
  const over = left <= 0;
  useGuide(stop);
  const { need, metres } = useArrival(shift, stop);
  // The time is up: the server says what became of the shift.
  useEffect(() => {
    if (over) void load();
  }, [over, load]);

  const task = shift.by === "CAR" ? (shift.step === 0 ? "pickUp" : "dropOff") : shift.by === "FOOT" ? "deliver" : "desk";
  return (
    <>
      <div className="flex items-center gap-2">
        <BriefcaseBusiness aria-hidden="true" className="size-4 shrink-0 text-[#ffc93c]" />
        <p className="min-w-0 flex-1 truncate font-semibold">{jobName(t, shift.jobCode)}</p>
        <span className="tabular-nums">{Math.min(shift.step + 1, shift.steps)}/{shift.steps}</span>
        <span className={cn("tabular-nums", left < 30_000 && "font-semibold text-accent")} title={t("economy.jobs.timeLeft")}><span className="sr-only">{t("economy.jobs.timeLeft")}: </span>{clock(left)}</span>
        {elsewhere && stop && <IconButton label={t("economy.jobs.guide")} onClick={() => navigateToPoint(stop.x, stop.z, stop.place)}><MapPin aria-hidden="true" /></IconButton>}
        <IconButton label={t("economy.jobs.quit")} onClick={() => setLeaving(true)}><X aria-hidden="true" /></IconButton>
      </div>
      {leaving ? (
        <p className="mt-1 flex flex-wrap items-center gap-2">
          {t("economy.jobs.quitSure")}
          <button type="button" className="rounded-md bg-danger/25 px-2 py-0.5 font-semibold hover:bg-danger/40 pointer-coarse:py-1.5" onClick={() => void quit()}>{t("economy.jobs.quitYes")}</button>
          <button type="button" className="rounded-md px-2 py-0.5 hover:bg-white/10 pointer-coarse:py-1.5" onClick={() => setLeaving(false)}>{t("economy.jobs.quitNo")}</button>
        </p>
      ) : (
        <p className="mt-0.5 text-foreground/85">
          {need === "way" ? t(`economy.jobs.todo.${task}`) : t(`economy.jobs.need.${need}`)}
          {need === "way" && stop && metres !== null && <span className="whitespace-nowrap tabular-nums"> · {distanceText(t, number, metres)}</span>}
        </p>
      )}
    </>
  );
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} onMouseDown={(event) => event.preventDefault()} onKeyDown={(event) => event.code === "Space" && event.stopPropagation()} aria-label={label} title={label} className="grid size-6 shrink-0 place-items-center rounded-md hover:bg-white/10 pointer-coarse:size-8 [&_svg]:size-3.5">
      {children}
    </button>
  );
}

/** What became of the shift. */
function Result({ shift }: { shift: Shift }) {
  const t = useI18n().t;
  const dismiss = useJobsStore((s) => s.dismiss);
  const paid = shift.status === "COMPLETED";
  useEffect(() => {
    const timer = setTimeout(dismiss, 8000);
    return () => clearTimeout(timer);
  }, [dismiss, shift.id]);
  return (
    <div className="flex items-center gap-2">
      {paid ? <Check aria-hidden="true" className="size-4 shrink-0 text-success" /> : <X aria-hidden="true" className="size-4 shrink-0 text-danger" />}
      <p className="min-w-0 flex-1">{t(paid ? "economy.jobs.done" : "economy.jobs.failed", { name: jobName(t, shift.jobCode) })} {paid && <Coins value={shift.paid ?? 0} className="font-semibold" />}</p>
      <IconButton label={t("common.close")} onClick={dismiss}><X aria-hidden="true" /></IconButton>
    </div>
  );
}

/** The running shift on the screen of the city: what to do, how far, how long. Desk work is done at its place (VenuePanel). */
export default function JobTracker({ shift }: { shift: Shift }) {
  const t = useI18n().t;
  return (
    <section aria-label={t("economy.jobs.current")} className="glass pointer-events-auto w-64 max-w-full rounded-xl px-2.5 py-1.5 text-xs">
      {shift.status === "ACTIVE" ? <Running key={shift.id} shift={shift} /> : <Result shift={shift} />}
    </section>
  );
}
