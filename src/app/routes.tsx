import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { useSessionStore } from "@/features/session/sessionStore";

const DeveloperPageLazy = lazy(() => import("@/pages/DeveloperPage"));
const SignInPageLazy = lazy(() => import("@/pages/SignInPage"));

export function PageFallback() {
  return (
    <div role="status" className="flex flex-1 items-center justify-center text-sm text-muted">
      Loading…
    </div>
  );
}

/** Signed-in routes: anonymous visitors go to sign-in and come back afterwards. */
export function RequireSession({ children }: { children: ReactNode }) {
  const status = useSessionStore((s) => s.status);
  const location = useLocation();
  if (status === "unknown") return <PageFallback />;
  if (status !== "authenticated") return <Navigate to={`/signin?next=${encodeURIComponent(location.pathname)}`} replace />;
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
