import { ArrowUpDown, DoorOpen, LoaderCircle, MapPin } from "lucide-react";
import { useEffect, useState } from "react";
import { requestInteract } from "@/features/character/input/inputStore";
import { NextOnFirstDay } from "@/features/employment/InBuilding";
import { useWorkplace, type Workplace } from "@/features/employment/workplace";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { useT } from "@/i18n";
import { placeText } from "@/i18n/world";
import { getSession, stationById } from "../systems/interiorState";
import { themeOf } from "../systems/officeDay";
import { useInteriorStore } from "../store";
import { floorLabel, roomLabel } from "../text";
import { InteriorPanel } from "./InteriorPanel";

const card = "rounded-xl border border-line bg-surface/90 shadow-[0_20px_50px_-20px_rgb(2_6_18/0.9)] backdrop-blur-md";

/** What E does here. The same place and shape as the prompt in front of a building. */
function StationPrompt({ touch }: { touch: boolean }) {
  const t = useT();
  const nearbyId = useInteractionStore((s) => s.nearbyId);
  const panelOpen = useInteractionStore((s) => s.openId !== null);
  const station = stationById(nearbyId);
  const staff = station?.object?.kind === "staff" ? getSession()?.plan.layout.staff.find((s) => s.id === station.object!.staff) : undefined;
  return (
    <div aria-live="polite" className={`pointer-events-none absolute inset-x-0 z-20 flex justify-center px-4 ${touch ? "top-44" : "bottom-8"}`}>
      {station && !panelOpen && (
        <div className={`${card} pointer-events-auto flex max-w-md items-center gap-4 px-4 py-3`}>
          <div className="min-w-0">
            <p className="font-display text-base leading-tight font-semibold tracking-wide">
              {staff ? t(`interiors.roles.${staff.role}`) : t(`interiors.actions.${station.kind}.name`)}
            </p>
            <p className="truncate text-sm text-muted">{t(`interiors.actions.${station.kind}.hint`)}</p>
          </div>
          {touch ? (
            <span className="shrink-0 text-sm text-muted">{t("world.prompt.tapHand")}</span>
          ) : (
            <button
              type="button"
              onClick={requestInteract}
              className="flex shrink-0 items-center gap-2 rounded-md border border-line-strong bg-surface-raised px-3 py-1.5 text-sm hover:border-accent/70"
            >
              <kbd className="rounded border border-line-strong bg-background px-1.5 font-sans text-xs">E</kbd>
              {t(`interiors.actions.${station.kind}.act`)}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Floor and room, and where the lift is going. */
function WhereAmI({ touch, workplace }: { touch: boolean; workplace: Workplace | null }) {
  const t = useT();
  const companyId = useInteriorStore((s) => s.companyId);
  const floorId = useInteriorStore((s) => s.floorId);
  const roomId = useInteriorStore((s) => s.roomId);
  const lift = useInteriorStore((s) => s.lift);
  const meeting = useInteriorStore((s) => s.floorId !== null && s.meetings.includes(s.floorId));
  const session = getSession();
  if (!companyId || !floorId || !session) return null;
  const floors = session.plan.layout.floors;
  const target = session.lift?.target;
  const floorOf = (staffId: string) => {
    const talk = session.plan.layout.interactions.find((o) => o.staff === staffId);
    return floors.find((f) => f.id === talk?.floor)?.level ?? null;
  };
  const riding = target && lift?.inside && lift.phase === "moving";
  return (
    <section
      aria-label={t("interiors.where", { floor: floorLabel(t, floorId), room: roomLabel(t, roomId ?? "street") })}
      className={`${card} pointer-events-none absolute z-20 px-4 py-2.5 ${touch ? "top-20 left-3" : "bottom-4 left-20"}`}
    >
      <p className="text-[11px] font-medium text-muted">{placeText(t, companyId, "name", companyId)}</p>
      <p className="font-display text-lg leading-tight font-semibold">{riding ? t("interiors.lift.moving", { floor: floorLabel(t, target.id) }) : roomLabel(t, roomId ?? "street")}</p>
      <ol className="mt-1.5 flex gap-1.5 text-xs" aria-hidden="true" hidden={floors.length < 2}>
        {floors.map((f) => (
          <li key={f.id} className={`flex items-center gap-1 rounded px-1.5 py-0.5 ${f.id === floorId ? "bg-primary/30 text-foreground" : "text-muted"}`}>
            {f.id === floorId && <MapPin className="size-3" />}
            {riding && f.id === target.id && <ArrowUpDown className="size-3" />}
            {f.level}
          </li>
        ))}
      </ol>
      {meeting && (
        <div className="mt-2 max-w-60 border-t border-line pt-2 text-sm">
          <p className="font-medium">{t(`interiors.meeting.${themeOf(new Date())}.name`)}</p>
          <p className="text-muted">{t(`interiors.meeting.${themeOf(new Date())}.said`)}</p>
        </div>
      )}
      {workplace && <NextOnFirstDay workplace={workplace} floorOf={floorOf} />}
    </section>
  );
}

const NOTICE_MS = 3200;

function Notice({ touch }: { touch: boolean }) {
  const t = useT();
  const notice = useInteriorStore((s) => s.notice);
  const [expired, setExpired] = useState<number | null>(null);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setExpired(notice.serial), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);
  return (
    <div role="status" className={`pointer-events-none absolute inset-x-0 z-30 flex justify-center px-4 ${touch ? "top-64" : "top-6"}`}>
      {notice && expired !== notice.serial && (
        <p className={`${card} flex items-center gap-2 px-4 py-2 text-sm`}>
          {notice.id === "loading" ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" /> : <DoorOpen aria-hidden="true" className="size-4 text-muted" />}
          {t(`interiors.notices.${notice.id}`)}
        </p>
      )}
    </div>
  );
}

/** DOM layer of the company interiors in explore mode. */
export function InteriorOverlay({ touch }: { touch: boolean }) {
  const inside = useInteriorStore((s) => s.phase === "inside");
  const companyId = useInteriorStore((s) => s.companyId);
  const workplace = useWorkplace(companyId, inside);
  return (
    <>
      {inside && <StationPrompt touch={touch} />}
      {inside && <WhereAmI touch={touch} workplace={workplace} />}
      <Notice touch={touch} />
      {inside && <InteriorPanel workplace={workplace} />}
    </>
  );
}
