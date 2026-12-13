import { canAuthor } from "@/features/authoring/model";
import { Box, Footprints, Map as MapIcon, Orbit, UserRound } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router";
import { useCameraStore } from "@/features/character/camera/cameraStore";
import { Button, buttonVariants } from "@/components/ui/button";
import type { QualitySetting } from "@/features/world/config/quality";
import { isRendererUnavailable, useWorldStore } from "@/features/world/store/worldStore";
import { useSessionStore } from "@/features/session/sessionStore";
import { isReviewer } from "@/features/skills/api";
import { cn } from "@/lib/utils";
import { BrandMark } from "./BrandMark";
import { LocationNav } from "./LocationNav";

const QUALITY_OPTIONS: ReadonlyArray<{ value: QualitySetting; label: string }> = [
  { value: "auto", label: "Auto" },
  { value: "high", label: "High" },
  { value: "medium", label: "Medium" },
  { value: "low", label: "Low" },
];

/** World-only controls: tour stops, graphics quality, walk/tour camera, 2D map. */
function WorldControls() {
  const viewMode = useWorldStore((s) => s.viewMode);
  const setViewMode = useWorldStore((s) => s.setViewMode);
  const qualitySetting = useWorldStore((s) => s.qualitySetting);
  const setQualitySetting = useWorldStore((s) => s.setQualitySetting);
  const rendererStatus = useWorldStore((s) => s.rendererStatus);
  const can3D = !isRendererUnavailable(rendererStatus);
  const cameraMode = useCameraStore((s) => s.mode);
  const setCameraMode = useCameraStore((s) => s.setMode);

  return (
    <>
      {viewMode === "3d" && can3D && (
        <label className="hidden items-center gap-2 text-sm text-muted xl:flex">
          Graphics
          <select
            value={qualitySetting}
            onChange={(event) => setQualitySetting(event.target.value as QualitySetting)}
            className="h-8 rounded-md border border-line bg-surface-raised px-2 text-sm text-foreground hover:border-line-strong"
          >
            {QUALITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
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
          aria-label={cameraMode === "explore" ? "Switch to city tour camera" : "Switch to walking"}
        >
          {cameraMode === "explore" ? <Orbit /> : <Footprints />}
          <span className="hidden sm:inline">{cameraMode === "explore" ? "Tour" : "Walk"}</span>
        </Button>
      )}
      {can3D && (
        <Button variant="secondary" size="sm" onClick={() => setViewMode(viewMode === "3d" ? "2d" : "3d")} aria-pressed={viewMode === "2d"}>
          {viewMode === "3d" ? <MapIcon /> : <Box />}
          <span className="hidden sm:inline">{viewMode === "3d" ? "2D map" : "3D world"}</span>
        </Button>
      )}
    </>
  );
}

/** Signed in: name + rank linking to the developer profile. Signed out: sign-in link. */
function AccountArea() {
  const status = useSessionStore((s) => s.status);
  const user = useSessionStore((s) => s.user);

  if (status === "unknown") return null;
  if (status === "offline") {
    return (
      <span className="hidden text-sm text-muted md:inline" title="The CodeArena API is not reachable. The 3D world still works.">
        Offline
      </span>
    );
  }
  if (status === "anonymous" || !user?.profile) {
    return (
      <Link to="/signin" className={buttonVariants({ size: "sm" })}>
        Sign in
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
      <span className="max-w-[5.5rem] truncate sm:max-w-[10rem]">{user.profile.displayName}</span>
      <span className="hidden text-muted md:inline">{user.profile.rank.title}</span>
    </NavLink>
  );
}

/** Page links: the city, skills, and (mentors) the review queue. */
function PageLinks({ onWorld }: { onWorld: boolean }) {
  const role = useSessionStore((s) => s.user?.role);
  const signedIn = useSessionStore((s) => s.status === "authenticated");
  const link = ({ isActive }: { isActive: boolean }) =>
    cn("rounded-md px-2.5 py-1.5 text-sm", isActive ? "bg-white/5 text-foreground" : "text-muted hover:text-foreground");
  return (
    <nav aria-label="Pages" className="flex min-w-0 items-center gap-0.5 overflow-x-auto">
      {!onWorld && (
        <NavLink to="/" end className={link}>
          City
        </NavLink>
      )}
      <NavLink to="/skills" className={link}>
        Skills
      </NavLink>
      {signedIn && (
        <NavLink to="/projects" className={link}>
          Projects
        </NavLink>
      )}
      {canAuthor(role) && <NavLink to="/admin/assessments" className={link}>Author</NavLink>}
      {isReviewer(role) && (
        <NavLink to="/mentor/reviews" className={link}>
          Reviews
        </NavLink>
      )}
    </nav>
  );
}

export function TopNav() {
  const onWorld = useLocation().pathname === "/";

  return (
    <header className="relative z-20 flex h-14 shrink-0 items-center gap-4 border-b border-line bg-surface-solid/90 px-4 backdrop-blur-md sm:px-5">
      <Link to="/" className="flex items-center gap-2.5 rounded-md" aria-label="CodeArena: back to the city">
        <BrandMark className="size-7" />
        <span className="hidden font-display text-lg font-semibold tracking-wide sm:inline">CodeArena</span>
      </Link>

      <PageLinks onWorld={onWorld} />
      {onWorld && <LocationNav variant="bar" className="ml-2 hidden xl:block" />}

      <div className="ml-auto flex items-center gap-2">
        {onWorld && <WorldControls />}
        <AccountArea />
      </div>
    </header>
  );
}
