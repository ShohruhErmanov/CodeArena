import { createBrowserRouter, Navigate } from "react-router";
import { CITY_PATH } from "@/features/practice/area/areas";
import { WorldPage } from "@/pages/WorldPage";
import { AppShell } from "./AppShell";
import {
  AdminLoginRoute,
  AdminRoute,
  AuthoringRoute,
  CreditsRoute,
  AttemptRoute,
  DeveloperRoute,
  MentorProjectReviewsRoute,
  MentorReviewsRoute,
  PortfolioProjectRoute,
  PortfolioRoute,
  PracticeAreaRoute,
  PracticeChallengeRoute,
  ProjectDetailRoute,
  ProjectFormRoute,
  ProjectHistoryRoute,
  ProjectSubmitRoute,
  ProjectsRoute,
  SignInRoute,
  SkillDetailRoute,
  SkillHistoryRoute,
  SkillsRoute,
} from "./routes";

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <WorldPage /> },
      { path: "/signin", element: <SignInRoute /> },
      { path: "/developer", element: <DeveloperRoute /> },
      { path: "/skills", element: <SkillsRoute /> },
      { path: "/skills/history", element: <SkillHistoryRoute /> },
      { path: "/skills/:code", element: <SkillDetailRoute /> },
      { path: "/assessments/attempts/:id", element: <AttemptRoute /> },
      { path: "/mentor/reviews", element: <MentorReviewsRoute /> },
      { path: "/mentor/project-reviews", element: <MentorProjectReviewsRoute /> },
      { path: "/projects", element: <ProjectsRoute /> },
      { path: "/projects/new", element: <ProjectFormRoute /> },
      { path: "/projects/:id", element: <ProjectDetailRoute /> },
      { path: "/projects/:id/edit", element: <ProjectFormRoute /> },
      { path: "/projects/:id/submit", element: <ProjectSubmitRoute /> },
      { path: "/projects/:id/history", element: <ProjectHistoryRoute /> },
      // Without a technology there is nothing to practise: learners choose one in the city.
      { path: "/practice", element: <Navigate to={CITY_PATH} replace /> },
      { path: "/practice/frontend", element: <Navigate to={CITY_PATH} replace /> },
      { path: "/practice/:area", element: <PracticeAreaRoute /> },
      { path: "/practice/frontend/:code", element: <PracticeChallengeRoute /> },
<<<<<<< HEAD
      { path: "/practice/backend/:code", element: <PracticeChallengeRoute /> },
=======
      { path: "/credits", element: <CreditsRoute /> },
>>>>>>> origin/main
      { path: "/portfolio/:name", element: <PortfolioRoute /> },
      { path: "/portfolio/:name/projects/:projectId", element: <PortfolioProjectRoute /> },
      { path: "/admin", element: <AdminRoute /> },
      { path: "/admin/login", element: <AdminLoginRoute /> },
      { path: "/admin/assessments", element: <AuthoringRoute /> },
      { path: "/admin/assessments/new", element: <AuthoringRoute /> },
      { path: "/admin/assessments/:id/edit", element: <AuthoringRoute /> },
      { path: "/admin/assessments/:id/preview", element: <AuthoringRoute /> },
      { path: "/admin/assessments/:id/history", element: <AuthoringRoute /> },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
