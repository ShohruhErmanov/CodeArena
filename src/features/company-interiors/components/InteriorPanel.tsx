import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { useCompany, useTenant, type Company, type CompanyPerson } from "@/features/companies/api";
import { TenantNote, VacancyRows } from "@/features/companies/parts";
import { developerApi, type Career } from "@/features/developer/api";
import { ColleagueTalk, MyDesk } from "@/features/employment/InBuilding";
import { isAwaited, type Workplace } from "@/features/employment/workplace";
import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { LOCATIONS_BY_ID } from "@/features/locations/registry/locations";
import { AREA_TRACKS, areaPath } from "@/features/practice/area/areas";
import { projectsApi, type ProjectSummary } from "@/features/projects/api";
import { APPLICATIONS_PATH } from "@/features/recruitment/paths";
import { useSessionStore } from "@/features/session/sessionStore";
import { useT } from "@/i18n";
import { rankTitle } from "@/i18n/content";
import { placeFeatures, placeText } from "@/i18n/world";
import { api } from "@/lib/api/client";
import { requestLiftFloor } from "../systems/interiorLoop";
import { getSession, stationById, type Station } from "../systems/interiorState";
import { floorLabel, objectText, roomLabel, staffText } from "../text";

type Loaded<T> = { state: "loading" } | { state: "ready"; data: T } | { state: "failed" };

/** Asks the server once when the panel opens. */
function useLoaded<T>(load: () => Promise<T>, enabled = true): Loaded<T> {
  const [result, setResult] = useState<Loaded<T>>({ state: "loading" });
  const request = useRef(load);
  useEffect(() => {
    if (!enabled) return;
    let current = true;
    request.current().then(
      (data) => current && setResult({ state: "ready", data }),
      () => current && setResult({ state: "failed" }),
    );
    return () => {
      current = false;
    };
  }, [enabled]);
  return result;
}

const Text = ({ children }: { children: ReactNode }) => <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-foreground/85">{children}</p>;
const linkStyle = buttonVariants({ variant: "secondary" });

function SignInHint() {
  const t = useT();
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <p className="text-sm text-muted">{t("interiors.panel.signInHint")}</p>
      <Link className={linkStyle} to="/signin">
        {t("interiors.panel.signIn")}
      </Link>
    </div>
  );
}

function Facts({ facts }: { facts: Array<[string, ReactNode]> }) {
  return (
    <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {facts.map(([label, value]) => (
        <div key={label} className="rounded-lg border border-line px-3 py-2">
          <dt className="text-xs text-muted">{label}</dt>
          <dd className="font-display text-xl font-semibold tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Pending({ failed }: { failed: boolean }) {
  const t = useT();
  return <p className="mt-4 text-sm text-muted">{failed ? t("interiors.panel.offline") : t("interiors.panel.loading")}</p>;
}

function Directory() {
  const t = useT();
  const layout = getSession()?.plan.layout;
  if (!layout) return null;
  return (
    <ul className="mt-4 grid gap-2 text-sm">
      {[...layout.floors].reverse().map((floor) => (
        <li key={floor.id} className="rounded-lg border border-line px-3 py-2">
          <p className="font-medium">
            {t("interiors.floor", { level: floor.level })}: {floorLabel(t, floor.id)}
          </p>
          <p className="text-muted">{layout.rooms.filter((r) => r.floor === floor.id).map((r) => roomLabel(t, r.id)).join(", ")}</p>
        </li>
      ))}
    </ul>
  );
}

function Planned({ companyId }: { companyId: string }) {
  const t = useT();
  return (
    <section className="mt-4">
      <h3 className="text-sm font-semibold">{t("interiors.panel.planned")}</h3>
      <ul className="mt-2 grid gap-1.5 text-sm">
        {placeFeatures(t, companyId, LOCATIONS_BY_ID.get(companyId)?.features ?? []).map((feature) => (
          <li key={feature} className="flex gap-2">
            <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />
            {feature}
          </li>
        ))}
      </ul>
      <TenantNote buildingId={companyId} className="mt-4" />
    </section>
  );
}

/** The company of this building, and which of its people somebody of the staff is. Without the server they are only roles. */
function useColleague(buildingId: string, staffId: string | undefined): { company?: Company; person?: CompanyPerson } {
  const tenant = useTenant(buildingId);
  const { data: company } = useCompany(staffId && tenant ? tenant.code : null);
  return { company, person: company?.people.find((p) => p.staffId === staffId) };
}

/** A recruiter names what is open and leads to it. */
function OpenPositions({ company }: { company: Company }) {
  const t = useT();
  const signedIn = useSessionStore((s) => s.status === "authenticated");
  return (
    <section className="mt-5 grid gap-3">
      <h3 className="text-sm font-semibold">{t("companies.company.vacancies")}</h3>
      <VacancyRows vacancies={company.vacancies.filter((v) => v.isOpen)} />
      {!company.applicationsOpen && <p className="text-sm text-muted">{t("companies.vacancy.applyLater")}</p>}
      {signedIn && <Link to={APPLICATIONS_PATH} className="justify-self-start text-sm underline underline-offset-4">{t("recruitment.mine")}</Link>}
      <p className="text-xs text-muted">{t("companies.notice")}</p>
    </section>
  );
}

/** What the desk clerk says: this building in its own words, and the way to everything it offers. */
function Reception({ companyId, person }: { companyId: string; person?: CompanyPerson }) {
  const t = useT();
  const open = useInteractionStore((s) => s.open);
  const storeys = getSession()?.plan.layout.floors.length ?? 1;
  return (
    <>
      <Text>{person?.says ?? `${t("interiors.panel.welcome")} ${placeText(t, companyId, "description", LOCATIONS_BY_ID.get(companyId)?.description ?? "")}`}</Text>
      {storeys > 1 && <Text>{t("interiors.panel.storeys", { count: storeys })}</Text>}
      <TenantNote buildingId={companyId} className="mt-4" />
      <Button className="mt-4" variant="secondary" onClick={() => open(companyId)}>
        {t("interiors.panel.about")}
      </Button>
    </>
  );
}

/** The practice areas; a building that teaches one technology offers that one. */
function PracticeLinks({ companyId }: { companyId: string }) {
  const t = useT();
  const own = LOCATIONS_BY_ID.get(companyId)?.practiceTrack;
  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {(own ? [own] : AREA_TRACKS).map((track) => (
        <Link key={track} className={linkStyle} to={areaPath(track)}>
          {t(`practice.tracks.${track}`)}
        </Link>
      ))}
    </div>
  );
}

function ServerStatus() {
  const t = useT();
  const health = useLoaded(() => api.get<{ status: string; database: string }>("/health"));
  if (health.state === "loading") return <Pending failed={false} />;
  const working = (ok: boolean) => <Badge tone={ok ? "success" : "danger"}>{ok ? t("interiors.panel.ok") : t("interiors.panel.down")}</Badge>;
  const data = health.state === "ready" ? health.data : null;
  return (
    <Facts
      facts={[
        [t("interiors.panel.api"), working(data?.status === "ok")],
        [t("interiors.panel.database"), working(data?.database === "ok")],
      ]}
    />
  );
}

function Projects() {
  const t = useT();
  const signedIn = useSessionStore((s) => s.status === "authenticated");
  const summary = useLoaded<ProjectSummary>(projectsApi.summary, signedIn);
  if (!signedIn) return <SignInHint />;
  if (summary.state !== "ready") return <Pending failed={summary.state === "failed"} />;
  const { total, published, pendingReview, verified } = summary.data;
  return (
    <>
      <Facts
        facts={[
          [t("interiors.panel.total"), total],
          [t("interiors.panel.published"), published],
          [t("interiors.panel.pendingReview"), pendingReview],
          [t("interiors.panel.verified"), verified],
        ]}
      />
      <Link className={`${linkStyle} mt-4`} to="/projects">
        {t("interiors.panel.projectsOpen")}
      </Link>
    </>
  );
}

function CareerView() {
  const t = useT();
  const signedIn = useSessionStore((s) => s.status === "authenticated");
  const career = useLoaded<Career>(developerApi.career, signedIn);
  if (!signedIn) return <SignInHint />;
  if (career.state !== "ready") return <Pending failed={career.state === "failed"} />;
  const { rank, xp, rep } = career.data;
  return (
    <>
      <Facts
        facts={[
          [t("interiors.panel.rank"), <span className="text-base" key="rank">{rankTitle(t, rank)}</span>],
          ["XP", xp],
          [t("interiors.panel.rep"), rep],
        ]}
      />
      <Link className={`${linkStyle} mt-4`} to="/developer">
        {t("interiors.panel.careerOpen")}
      </Link>
    </>
  );
}

function LiftFloors({ onChosen }: { onChosen: () => void }) {
  const t = useT();
  const session = getSession();
  if (!session?.lift) return null;
  const here = session.lift.floor.id;
  return (
    <div className="mt-4 grid gap-2">
      {[...session.plan.layout.floors].reverse().map((floor) => (
        <button
          key={floor.id}
          type="button"
          disabled={floor.id === here}
          aria-label={t("interiors.lift.go", { level: floor.level, floor: floorLabel(t, floor.id) })}
          onClick={() => {
            if (requestLiftFloor(floor.id)) onChosen();
          }}
          className="flex min-h-14 items-center gap-4 rounded-lg border border-line bg-surface-raised px-4 py-2 text-left hover:border-accent/70 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60 disabled:hover:border-line"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line-strong font-display text-lg font-semibold tabular-nums">{floor.level}</span>
          <span className="min-w-0 flex-1 text-sm font-medium">{floorLabel(t, floor.id)}</span>
          {floor.id === here && <span className="text-xs text-muted">{t("interiors.lift.current")}</span>}
        </button>
      ))}
    </div>
  );
}

function SkillsLink() {
  const t = useT();
  return (
    <Link className={`${linkStyle} mt-3`} to="/skills">
      {t("interiors.panel.skills")}
    </Link>
  );
}

function Body({ station, companyId, close, colleague: { company, person }, workplace }: { station: Station; companyId: string; close: () => void; colleague: ReturnType<typeof useColleague>; workplace: Workplace | null }) {
  const t = useT();
  const staff = getSession()?.plan.layout.staff.find((s) => s.id === station.object?.staff);
  const virtual = staff && <p className="mt-4 text-xs text-muted">{t("interiors.virtualStaff")}</p>;
  const talk = workplace && staff && <ColleagueTalk workplace={workplace} staffId={staff.id} onEnd={close} />;
  // On the first day a colleague has something of their own to say.
  if (workplace && isAwaited(workplace, staff?.id)) return <>{talk}{virtual}</>;
  switch (station.kind) {
    case "lift-cab":
      return <LiftFloors onChosen={close} />;
    case "reception":
      return (
        <>
          <Reception companyId={companyId} person={person} />
          {virtual}
        </>
      );
    case "directory":
      return <Directory />;
    case "roadmap":
      return <Planned companyId={companyId} />;
    case "computer":
      return (
        <>
          {workplace && <MyDesk workplace={workplace} />}
          <Text>{t("interiors.panel.computerText")}</Text>
          <PracticeLinks companyId={companyId} />
        </>
      );
    case "bookshelf":
      return (
        <>
          <Text>{t("interiors.panel.bookshelfText")}</Text>
          <PracticeLinks companyId={companyId} />
          <SkillsLink />
        </>
      );
    case "skills":
      return (
        <>
          <Text>{t("interiors.panel.skillsText")}</Text>
          <SkillsLink />
        </>
      );
    case "exhibit":
    case "stage":
    case "view":
      return <Text>{objectText(t, station.object!.id)}</Text>;
    case "servers":
      return (
        <>
          <Text>{t("interiors.panel.serversText")}</Text>
          <ServerStatus />
        </>
      );
    case "projects":
      return (
        <>
          <Text>{t("interiors.panel.projectsText")}</Text>
          <Projects />
        </>
      );
    case "career":
      return (
        <>
          {person && <Text>{person.says}</Text>}
          <Text>{t("interiors.panel.careerText")}</Text>
          <CareerView />
          {virtual}
        </>
      );
    case "staff":
      return (
        <>
          <Text>{person?.says ?? staffText(t, staff?.role)}</Text>
          {talk}
          {staff?.role === "recruiter" && company && <OpenPositions company={company} />}
          {virtual}
        </>
      );
    default:
      return null;
  }
}

/** Dialog for the object the visitor uses. Shares the interaction store with the buildings, which pauses movement. */
export function InteriorPanel({ workplace }: { workplace: Workplace | null }) {
  const t = useT();
  const openId = useInteractionStore((s) => s.openId);
  const close = useInteractionStore((s) => s.close);
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const station = stationById(openId);

  useEffect(() => {
    if (!station) return;
    const previous = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [station, close]);

  const session = getSession();
  const colleague = useColleague(session?.plan.company.id ?? "", station?.object?.staff);
  if (!station || !session) return null;
  const { company, layout } = session.plan;
  const { person } = colleague;
  const role = layout.staff.find((s) => s.id === station.object?.staff)?.role;
  const title = person ? person.name : station.kind === "lift-cab" ? t("interiors.lift.title") : station.kind === "staff" && role ? t(`interiors.roles.${role}`) : t(`interiors.actions.${station.kind}.name`);
  return (
    <div className="absolute inset-0 z-40 flex items-end justify-center bg-background/55 p-3 backdrop-blur-[2px] sm:items-center" onClick={close}>
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-xl border border-line bg-surface-solid p-5 shadow-[0_30px_80px_-20px_rgb(2_6_18/0.95)] outline-none"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id={titleId} className="font-display text-2xl leading-tight font-semibold tracking-wide">
              {title}
            </h2>
            <p className="mt-1 text-sm text-muted">{person && colleague.company ? `${person.title}, ${colleague.company.name}` : placeText(t, company.id, "name", company.id)}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={close} aria-label={t("common.close")}>
            <X />
          </Button>
        </div>
        <Body station={station} companyId={company.id} close={close} colleague={colleague} workplace={workplace} />
        <div className="mt-6 flex justify-end">
          <Button variant="secondary" onClick={close}>
            {t("interiors.panel.back")}
          </Button>
        </div>
      </div>
    </div>
  );
}

