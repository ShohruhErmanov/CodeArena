import { createBrowserRouter, Navigate } from "react-router";
import { WorldPage } from "@/pages/WorldPage";
import { AppShell } from "./AppShell";
import { DeveloperRoute, SignInRoute } from "./routes";

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: "/", element: <WorldPage /> },
      { path: "/signin", element: <SignInRoute /> },
      { path: "/developer", element: <DeveloperRoute /> },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
]);
