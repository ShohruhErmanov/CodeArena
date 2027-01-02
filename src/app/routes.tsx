import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useSessionStore } from "@/features/session/sessionStore";
import { isReviewer } from "@/features/skills/api";
import { canAuthor } from "@/features/authoring/model";
import { useT } from "@/i18n";

const AuthoringLazy = lazy(() => import("@/pages/AuthoringPage"));

export function AuthoringRoute() {
  const role = useSessionStore((s) => s.user?.role);
  return (
    <RequireSession>
      {canAuthor(role) ? <Lazy><AuthoringLazy /></Lazy> : <Navigate to="/skills" replace />}
    </RequireSession>
  );
}

const AdminPageLazy = lazy(() => import("@/pages/AdminPage"));
const AdminOnlyLazy = lazy(() => import("@/pages/AdminPage").then((m) => ({ default: m.AdminOnly })));

/** Administrators only. The API enforces the same rule; this keeps others from a page of 403s. */
export function AdminRoute() {
  const status = useSessionStore((s) => s.status);
  const role = useSessionStore((s) => s.user?.role);
  if (status === "unknown") return <PageFallback />;
  if (status !== "authenticated") return <Navigate to="/admin/login" replace />;
  return <Lazy>{canAuthor(role) ? <AdminPageLazy /> : <AdminOnlyLazy />}</Lazy>;
}

/** The normal sign-in for administrators. Other accounts see the form, so they can switch. */
export function AdminLoginRoute() {
  const status = useSessionStore((s) => s.status);
  const role = useSessionStore((s) => s.user?.role);
  if (status === "unknown") return <PageFallback />;
  if (canAuthor(role)) return <Navigate to="/admin" replace />;
  return <Lazy><SignInPageLazy admin /></Lazy>;
}

const DeveloperPageLazy = lazy(() => import("@/pages/DeveloperPage"));
const SignInPageLazy = lazy(() => import("@/pages/SignInPage"));
const SkillsPageLazy = lazy(() => import("@/pages/SkillsPage"));
const SkillDetailPageLazy = lazy(() => import("@/pages/SkillDetailPage"));
const SkillHistoryPageLazy = lazy(() => import("@/pages/SkillHistoryPage"));
const AttemptPageLazy = lazy(() => import("@/pages/AttemptPage"));
const MentorReviewsPageLazy = lazy(() => import("@/pages/MentorReviewsPage"));

export function PageFallback() {
  const t = useT();
  return (
    <div role="status" className="flex flex-1 items-center justify-center text-sm text-muted">
      {t("common.loading")}
    </div>
  );
}

/** Signed-in routes: anonymous visitors go to sign-in and come back afterwards. */
export function RequireSession({ children }: { children: ReactNode }) {
  const status = useSessionStore((s) => s.status);
  const location = useLocation();
  if (status === "unknown") return <PageFallback />;
  if (status !== "authenticated") return <Navigate to={`/signin?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  return children;
}

export function SignInRoute() {
  return (
    <Suspense fallback={<PageFallback />}>
      <SignInPageLazy />
    </Suspense>
  );
}

export function DeveloperRoute() {
  return (
    <RequireSession>
      <Suspense fallback={<PageFallback />}>
        <DeveloperPageLazy />
      </Suspense>
    </RequireSession>
  );
}

function Lazy({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageFallback />}>{children}</Suspense>;
}

const CompaniesPageLazy = lazy(() => import("@/pages/CompaniesPage"));
const CompanyPageLazy = lazy(() => import("@/pages/CompanyPage"));
const VacanciesPageLazy = lazy(() => import("@/pages/VacanciesPage"));
const VacancyPageLazy = lazy(() => import("@/pages/VacancyPage"));

/** The fictional companies are public, like the city their rooms are in. */
export const CompaniesRoute = () => <Lazy><CompaniesPageLazy /></Lazy>;
export const CompanyRoute = () => <Lazy><CompanyPageLazy /></Lazy>;
export const VacanciesRoute = () => <Lazy><VacanciesPageLazy /></Lazy>;
export const VacancyRoute = () => <Lazy><VacancyPageLazy /></Lazy>;

const ResumePageLazy = lazy(() => import("@/pages/ResumePage"));
const ApplicationsPageLazy = lazy(() => import("@/pages/ApplicationsPage"));
const ApplicationPageLazy = lazy(() => import("@/pages/ApplicationPage"));
const JobPageLazy = lazy(() => import("@/pages/JobPage"));
const HomePageLazy = lazy(() => import("@/pages/HomePage"));
const PropertyPageLazy = lazy(() => import("@/pages/PropertyPage"));
const GrowthPageLazy = lazy(() => import("@/pages/GrowthPage"));
const PayPageLazy = lazy(() => import("@/pages/PayPage"));
const WorkPageLazy = lazy(() => import("@/pages/WorkPage"));
const TicketPageLazy = lazy(() => import("@/pages/TicketPage"));

/** The CV, the applications, the job, its tickets and the homes belong to the account. */
export const ResumeRoute = () => <RequireSession><Lazy><ResumePageLazy /></Lazy></RequireSession>;
export const ApplicationsRoute = () => <RequireSession><Lazy><ApplicationsPageLazy /></Lazy></RequireSession>;
export const ApplicationRoute = () => <RequireSession><Lazy><ApplicationPageLazy /></Lazy></RequireSession>;
export const JobRoute = () => <RequireSession><Lazy><JobPageLazy /></Lazy></RequireSession>;
export const GrowthRoute = () => <RequireSession><Lazy><GrowthPageLazy /></Lazy></RequireSession>;
export const PayRoute = () => <RequireSession><Lazy><PayPageLazy /></Lazy></RequireSession>;
export const HomeRoute = () => <RequireSession><Lazy><HomePageLazy /></Lazy></RequireSession>;
export const PropertyRoute = () => <RequireSession><Lazy><PropertyPageLazy /></Lazy></RequireSession>;
export const WorkRoute = () => <RequireSession><Lazy><WorkPageLazy /></Lazy></RequireSession>;
export const TicketRoute = () => <RequireSession><Lazy><TicketPageLazy /></Lazy></RequireSession>;

/** The catalogue is public; signed-in developers see their own progress on the same pages. */
export const SkillsRoute = () => <Lazy><SkillsPageLazy /></Lazy>;
export const SkillDetailRoute = () => <Lazy><SkillDetailPageLazy /></Lazy>;
export const SkillHistoryRoute = () => <RequireSession><Lazy><SkillHistoryPageLazy /></Lazy></RequireSession>;
export const AttemptRoute = () => <RequireSession><Lazy><AttemptPageLazy /></Lazy></RequireSession>;

/** Mentors and admins only. The API enforces the same rule; this keeps others from a page of 403s. */
export function MentorReviewsRoute() {
  const t = useT();
  const role = useSessionStore((s) => s.user?.role);
  return (
    <RequireSession>
      {isReviewer(role) ? (
        <Lazy>
          <MentorReviewsPageLazy />
        </Lazy>
      ) : (
        <main className="flex flex-1 items-center justify-center p-6 text-sm text-muted">{t("common.routes.mentorsOnly")}</main>
      )}
    </RequireSession>
  );
}

const ProjectsPageLazy = lazy(() => import("@/pages/ProjectsPage"));
const ProjectFormPageLazy = lazy(() => import("@/pages/ProjectFormPage"));
const ProjectDetailPageLazy = lazy(() => import("@/pages/ProjectDetailPage"));
const ProjectSubmitPageLazy = lazy(() => import("@/pages/ProjectSubmitPage"));
const ProjectHistoryPageLazy = lazy(() => import("@/pages/ProjectHistoryPage"));
const MentorProjectReviewsPageLazy = lazy(() => import("@/pages/MentorProjectReviewsPage"));
const PortfolioPageLazy = lazy(() => import("@/pages/PortfolioPage"));
const PortfolioProjectPageLazy = lazy(() => import("@/pages/PortfolioPage").then((m) => ({ default: m.PortfolioProjectPage })));

/** A developer's own projects. The API scopes every request to the session user. */
export const ProjectsRoute = () => <RequireSession><Lazy><ProjectsPageLazy /></Lazy></RequireSession>;
export const ProjectFormRoute = () => <RequireSession><Lazy><ProjectFormPageLazy /></Lazy></RequireSession>;
export const ProjectDetailRoute = () => <RequireSession><Lazy><ProjectDetailPageLazy /></Lazy></RequireSession>;
export const ProjectSubmitRoute = () => <RequireSession><Lazy><ProjectSubmitPageLazy /></Lazy></RequireSession>;
export const ProjectHistoryRoute = () => <RequireSession><Lazy><ProjectHistoryPageLazy /></Lazy></RequireSession>;

const CreditsPageLazy = lazy(() => import("@/pages/CreditsPage"));
/** Third-party 3D credits: public, as the licences ask. */
export const CreditsRoute = () => <Lazy><CreditsPageLazy /></Lazy>;

/** Public portfolios need no session. */
export const PortfolioRoute = () => <Lazy><PortfolioPageLazy /></Lazy>;
export const PortfolioProjectRoute = () => <Lazy><PortfolioProjectPageLazy /></Lazy>;

export function MentorProjectReviewsRoute() {
  const t = useT();
  const role = useSessionStore((s) => s.user?.role);
  return (
    <RequireSession>
      {isReviewer(role) ? (
        <Lazy>
          <MentorProjectReviewsPageLazy />
        </Lazy>
      ) : (
        <main className="flex flex-1 items-center justify-center p-6 text-sm text-muted">{t("common.routes.projectReviewsMentorsOnly")}</main>
      )}
    </RequireSession>
  );
}

const PracticeAreaPageLazy = lazy(() => import("@/pages/PracticeAreaPage"));
const PracticeChallengePageLazy = lazy(() => import("@/pages/PracticeChallengePage"));

/** Practice areas (HTML, CSS, JavaScript, React): 2D pages outside the city. The API checks the session and locks. */
export const PracticeAreaRoute = () => <RequireSession><Lazy><PracticeAreaPageLazy /></Lazy></RequireSession>;
export const PracticeChallengeRoute = () => <RequireSession><Lazy><PracticeChallengePageLazy /></Lazy></RequireSession>;
