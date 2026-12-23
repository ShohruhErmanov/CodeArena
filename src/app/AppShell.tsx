import { useEffect } from "react";
import { Outlet, useLocation } from "react-router";
import { TopNav } from "@/components/layout/TopNav";
import { useSessionStore } from "@/features/session/sessionStore";
import { useAvatarServerSync } from "@/features/session/useAvatarServerSync";
import { WorldMapButton } from "@/features/world/map/WorldMapButton";

/** Shared frame for every route: header on top, the route below it. The city fills the screen and has its controls in the map. */
export function AppShell() {
  const refresh = useSessionStore((s) => s.refresh);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useAvatarServerSync();
  const onWorld = useLocation().pathname === "/";

  return (
    <div className="flex h-dvh flex-col">
      {onWorld ? <WorldMapButton /> : <TopNav />}
      <Outlet />
    </div>
  );
}
