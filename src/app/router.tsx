import { createBrowserRouter, Navigate } from "react-router";
import { WorldPage } from "@/pages/WorldPage";
import { AppShell } from "./AppShell";
import {
  AuthoringRoute,
  AttemptRoute,
  DeveloperRoute,
  MentorProjectReviewsRoute,
  MentorReviewsRoute,
  PortfolioProjectRoute,
  PortfolioRoute,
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
      { path: "/portfolio/:name", element: <PortfolioRoute /> },
      { path: "/portfolio/:name/projects/:projectId", element: <PortfolioProjectRoute /> },
      { path: "/admin/assessments", element: <AuthoringRoute /> },
      { path: "/admin/assessments/new", element: <AuthoringRoute /> },
      { path: "/admin/assessments/:id/edit", element: <AuthoringRoute /> },
      { path: "/admin/assessments/:id/preview", element: <AuthoringRoute /> },
      { path: "/admin/assessments/:id/history", element: <AuthoringRoute /> },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
