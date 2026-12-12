import { useEffect } from "react";
import { Outlet } from "react-router";
import { TopNav } from "@/components/layout/TopNav";
import { useSessionStore } from "@/features/session/sessionStore";
import { useAvatarServerSync } from "@/features/session/useAvatarServerSync";

/** Shared frame for every route: header on top, the route below it. */
export function AppShell() {
  const refresh = useSessionStore((s) => s.refresh);
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useAvatarServerSync();

  return (
    <div className="flex h-dvh flex-col">
      <TopNav />
      <Outlet />
    </div>
  );
}
