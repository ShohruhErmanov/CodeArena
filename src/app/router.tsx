import { createBrowserRouter, Navigate } from "react-router";
import { WorldPage } from "@/pages/WorldPage";
import { AppShell } from "./AppShell";
import { AttemptRoute, DeveloperRoute, MentorReviewsRoute, SignInRoute, SkillDetailRoute, SkillHistoryRoute, SkillsRoute } from "./routes";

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
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
