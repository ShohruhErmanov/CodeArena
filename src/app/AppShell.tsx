import { lazy, Suspense, useEffect } from "react";
import { Outlet, useLocation } from "react-router";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { TopNav } from "@/components/layout/TopNav";
import { CareerLayer } from "@/features/career/components/CareerLayer";
import { EconomyLayer } from "@/features/economy/components/EconomyLayer";
import { GarageLayer } from "@/features/garage/components/GarageLayer";
import { useSessionStore } from "@/features/session/sessionStore";
import { useAvatarServerSync } from "@/features/session/useAvatarServerSync";
import { WorldMapButton } from "@/features/world/map/WorldMapButton";
import { usePageTitle } from "./usePageTitle";

// Brings the layout of the whole city with it, so it comes after the first screen.
const NavigationLayer = lazy(() => import("@/features/navigation/components/NavigationLayer"));

// Knows the places of the city, so it comes with them.
const OnboardingLayer = lazy(() => import("@/features/onboarding/components/OnboardingLayer"));

/** Shared frame for every route: header on top, the route below it. The city fills the screen and has its controls in the map. */
export function AppShell() {
  const refresh = useSessionStore((s) => s.refresh);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useAvatarServerSync();
  const { pathname } = useLocation();
  usePageTitle(pathname);
  const onWorld = pathname === "/";

  return (
    <div className="flex h-dvh flex-col">
      {onWorld ? (
        <>
          <WorldMapButton />
          <GarageLayer />
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <NavigationLayer />
            </Suspense>
          </ErrorBoundary>
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <OnboardingLayer />
            </Suspense>
          </ErrorBoundary>
        </>
      ) : (
        <TopNav />
      )}
      <EconomyLayer onWorld={onWorld} />
      <CareerLayer onWorld={onWorld} />
      <Outlet />
    </div>
  );
}
