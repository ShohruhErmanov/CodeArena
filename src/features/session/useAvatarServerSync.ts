import { useEffect } from "react";
import { useAvatarStore } from "@/features/avatar/stores/avatarStore";
import { developerApi } from "@/features/developer/api";
import { useSessionStore } from "./sessionStore";

/**
 * While signed in, avatar changes made anywhere (the Developer Tower panel in the
 * 3D world, the profile page) are saved to the server profile, debounced. Signed-out
 * visitors keep the local preference only.
 */
export function useAvatarServerSync(): void {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = useAvatarStore.subscribe((state, previous) => {
      if (state.appearance === previous.appearance) return;
      const session = useSessionStore.getState();
      const server = session.user?.profile?.avatar;
      if (session.status !== "authenticated" || !server) return;
      if (server.outfit === state.appearance.outfit && server.skinTone === state.appearance.skinTone) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        void developerApi
          .updateProfile({ avatar: state.appearance })
          .then((profile) => {
            const current = useSessionStore.getState().user;
            if (current?.profile) useSessionStore.getState().setUser({ ...current, profile: { ...current.profile, avatar: profile.avatar } });
          })
          .catch(() => {
            // Kept locally; the next change retries.
          });
      }, 600);
    });
    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, []);
}
