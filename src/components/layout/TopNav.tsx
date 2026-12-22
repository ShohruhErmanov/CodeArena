import { canAuthor } from "@/features/authoring/model";
import { useCityLight } from "@/three/lighting/lightingConfig";
import { Sun, Sunset, Moon, Box, Footprints, Map as MapIcon, Orbit, UserRound } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { Button, buttonVariants } from "@/components/ui/button";
import type { QualitySetting } from "@/features/world/config/quality";
import { isRendererUnavailable, useWorldStore } from "@/features/world/store/worldStore";
import { areaPath } from "@/features/practice/area/areas";
import { useLastArea } from "@/features/practice/area/lastArea";
import { useSessionStore } from "@/features/session/sessionStore";
import { isReviewer } from "@/features/skills/api";
import { useT } from "@/i18n";
import { rankTitle } from "@/i18n/content";
import { cn } from "@/lib/utils";
import { BrandMark } from "./BrandMark";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { LocationNav } from "./LocationNav";

const QUALITY_OPTIONS: readonly QualitySetting[] = ["auto", "high", "medium", "low"];

/** World-only controls: tour stops, graphics quality, walk/tour camera, 2D map. */
function WorldControls() {
  const t = useT();
  const viewMode = useWorldStore((s) => s.viewMode);
  const setViewMode = useWorldStore((s) => s.setViewMode);
  const { mode, cycle } = useCityLight();
  const LightIcon = { day: Sun, golden: Sunset, night: Moon }[mode];
  const qualitySetting = useWorldStore((s) => s.qualitySetting);
  const setQualitySetting = useWorldStore((s) => s.setQualitySetting);
  const rendererStatus = useWorldStore((s) => s.rendererStatus);
  const can3D = !isRendererUnavailable(rendererStatus);
  const cameraMode = useCameraStore((s) => s.mode);
  const setCameraMode = useCameraStore((s) => s.setMode);

  return (
    <>
      {viewMode === "3d" && can3D && (
        <button type="button" onClick={cycle} title={t(`common.nav.sky.${mode}`)}
          aria-label={t(`common.nav.sky.${mode}`)}
          className="grid size-9 shrink-0 place-items-center rounded-md border border-line bg-surface-raised text-foreground hover:border-line-strong">
          <LightIcon aria-hidden="true" className="size-4" />
        </button>
      )}
      {viewMode === "3d" && can3D && (
        <label className="hidden items-center gap-2 text-sm text-muted xl:flex">
          {t("common.nav.graphics")}
          <select
            value={qualitySetting}
            onChange={(event) => setQualitySetting(event.target.value as QualitySetting)}
            className="h-8 rounded-md border border-line bg-surface-raised px-2 text-sm text-foreground hover:border-line-strong"
          >
            {QUALITY_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {t(`common.nav.quality.${option}`)}
              </option>
            ))}
          </select>
        </label>
      )}
      {viewMode === "3d" && can3D && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setCameraMode(cameraMode === "explore" ? "tour" : "explore")}
          aria-label={cameraMode === "explore" ? t("common.nav.toTour") : t("common.nav.toWalk")}
        >
          {cameraMode === "explore" ? <Orbit /> : <Footprints />}
          <span className="hidden sm:inline">{cameraMode === "explore" ? t("common.nav.tour") : t("common.nav.walk")}</span>
        </Button>
      )}
      {can3D && (
        <Button variant="secondary" size="sm" onClick={() => setViewMode(viewMode === "3d" ? "2d" : "3d")} aria-pressed={viewMode === "2d"}>
          {viewMode === "3d" ? <MapIcon /> : <Box />}
          <span className="hidden sm:inline">{viewMode === "3d" ? t("common.nav.map2d") : t("common.nav.world3d")}</span>
        </Button>
      )}
    </>
  );
}

/** Signed in: name + rank linking to the developer profile. Signed out: sign-in link. */
function AccountArea() {
  const t = useT();
  const status = useSessionStore((s) => s.status);
  const user = useSessionStore((s) => s.user);

  if (status === "unknown") return null;
  if (status === "offline") {
    return (
      <span className="hidden text-sm text-muted md:inline" title={t("common.nav.offlineTitle")}>
        {t("common.nav.offline")}
      </span>
    );
  }
  if (status === "anonymous" || !user?.profile) {
    return (
      <Link to="/signin" className={buttonVariants({ size: "sm" })}>
        {t("common.nav.signIn")}
      </Link>
    );
  }
  return (
    <NavLink
      to="/developer"
      className={({ isActive }) =>
        cn(
          "flex items-center gap-2 rounded-md border px-2.5 py-1 text-sm",
          isActive ? "border-primary/60 bg-primary/10" : "border-line hover:border-line-strong",
        )
      }
    >
      <UserRound aria-hidden="true" className="size-4 text-accent" />
      <span className="max-w-[4.5rem] truncate sm:max-w-[10rem]">{user.profile.displayName}</span>
      <span className="hidden text-muted md:inline">{rankTitle(t, user.profile.rank)}</span>
    </NavLink>
  );
}

/** Page links: the city, skills, projects, practice, and (mentors) the review queue. */
function PageLinks({ onWorld }: { onWorld: boolean }) {
  const t = useT();
  const role = useSessionStore((s) => s.user?.role);
  const signedIn = useSessionStore((s) => s.status === "authenticated");
  const lastArea = useLastArea((s) => s.track);
  const inPractice = useLocation().pathname.startsWith("/practice/");
  const link = ({ isActive }: { isActive: boolean }) =>
    cn("rounded-md px-2.5 py-1.5 text-sm", isActive ? "bg-white/5 text-foreground" : "text-muted hover:text-foreground");
  return (
    <nav aria-label={t("common.nav.pages")} className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
      {!onWorld && (
        <NavLink to="/" end className={link}>
          {t("common.nav.city")}
        </NavLink>
      )}
      <NavLink to="/skills" className={link}>
        {t("common.nav.skills")}
      </NavLink>
      {signedIn && (
        <NavLink to="/projects" className={link}>
          {t("common.nav.projects")}
        </NavLink>
      )}
      {signedIn && (
        <Link to={areaPath(lastArea)} className={link({ isActive: inPractice })}>
          {t("common.nav.practice")}
        </Link>
      )}
      {canAuthor(role) && <NavLink to="/admin" end className={link}>{t("common.nav.admin")}</NavLink>}
      {canAuthor(role) && <NavLink to="/admin/assessments" className={link}>{t("common.nav.author")}</NavLink>}
      {isReviewer(role) && (
        <NavLink to="/mentor/reviews" className={link}>
          {t("common.nav.reviews")}
        </NavLink>
      )}
    </nav>
  );
}

export function TopNav() {
  const t = useT();
  const onWorld = useLocation().pathname === "/";

  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center gap-2 border-b border-line bg-surface-solid/90 px-3 backdrop-blur-md sm:gap-4 sm:px-5">
      <Link to="/" className="flex items-center gap-2.5 rounded-md" aria-label={t("common.nav.home")}>
        <BrandMark className="size-7" />
        <span className="hidden font-display text-lg font-semibold tracking-wide sm:inline">CodeArena</span>
      </Link>

      <PageLinks onWorld={onWorld} />
      {onWorld && <LocationNav variant="bar" className="ml-2 hidden xl:block" />}

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        {onWorld && <WorldControls />}
        <LanguageSwitcher />
        <AccountArea />
      </div>
    </header>
  );
}
