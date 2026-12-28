import { canAuthor } from "@/features/authoring/model";
import { UserRound } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { areaPath } from "@/features/practice/area/areas";
import { MessagesChip } from "@/features/career/components/MessagesChip";
import { MoneyChip } from "@/features/economy/components/MoneyChip";
import { useLastArea } from "@/features/practice/area/lastArea";
import { useSessionStore } from "@/features/session/sessionStore";
import { isReviewer } from "@/features/skills/api";
import { useT } from "@/i18n";
import { rankTitle } from "@/i18n/content";
import { cn } from "@/lib/utils";
import { BrandMark } from "./BrandMark";
import { LanguageSwitcher } from "./LanguageSwitcher";

/** Signed in: name + rank linking to the developer profile. Signed out: sign-in link. */
export function AccountArea() {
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
      <span className="hidden whitespace-nowrap text-muted 2xl:inline">{rankTitle(t, user.profile.rank)}</span>
    </NavLink>
  );
}

/** Page links: the city, skills, projects, practice, and (mentors) the review queue. */
export function PageLinks({ onWorld = false }: { onWorld?: boolean }) {
  const t = useT();
  const role = useSessionStore((s) => s.user?.role);
  const signedIn = useSessionStore((s) => s.status === "authenticated");
  const lastArea = useLastArea((s) => s.track);
  const path = useLocation().pathname;
  const inPractice = path.startsWith("/practice/");
  const link = ({ isActive }: { isActive: boolean }) =>
    cn("rounded-md px-2.5 py-1.5 text-sm whitespace-nowrap", isActive ? "bg-white/5 text-foreground" : "text-muted hover:text-foreground");
  return (
    <nav aria-label={t("common.nav.pages")} className="flex min-w-0 items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">
      {!onWorld && (
        <NavLink to="/" end className={link}>
          {t("common.nav.city")}
        </NavLink>
      )}
      <NavLink to="/skills" className={link}>
        {t("common.nav.skills")}
      </NavLink>
      <Link to="/career/companies" className={link({ isActive: path.startsWith("/career/") })}>
        {t("companies.nav")}
      </Link>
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

/** The header of every page except the city, whose map has these controls (WorldMapButton). */
export function TopNav() {
  const t = useT();

  return (
    <header className="relative z-20 flex min-h-14 shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-line bg-surface-solid/90 px-3 pt-2 backdrop-blur-md sm:gap-x-4 sm:px-5 xl:flex-nowrap xl:pt-0">
      <Link to="/" className="flex items-center gap-2.5 rounded-md" aria-label={t("common.nav.home")}>
        <BrandMark className="size-7" />
        <span className="hidden font-display text-lg font-semibold tracking-wide sm:inline">CodeArena</span>
      </Link>

      {/* A row of its own until everything fits into one. */}
      <div className="order-last w-full min-w-0 pb-2 xl:order-none xl:w-auto xl:pb-0">
        <PageLinks />
      </div>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <MessagesChip />
        <MoneyChip />
        <LanguageSwitcher />
        <AccountArea />
      </div>
    </header>
  );
}
