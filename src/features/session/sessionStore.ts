import { create } from "zustand";
import { ApiRequestError } from "@/lib/api/client";
import { developerApi, type SessionUser } from "@/features/developer/api";
import { useAvatarStore } from "@/features/avatar/stores/avatarStore";

type Status = "unknown" | "anonymous" | "authenticated" | "offline";

interface SessionState {
  status: Status;
  user: SessionUser | null;
  /** Reads the session from the server (the cookie is httpOnly, so JS cannot inspect it). */
  refresh: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  register: (input: { email: string; password: string; displayName: string }) => Promise<void>;
  signOut: () => Promise<void>;
  setUser: (user: SessionUser) => void;
}

/** The server's avatar wins on sign-in, so every device shows the same developer. */
function adoptServerAvatar(user: SessionUser): void {
  const avatar = user.profile?.avatar;
  if (!avatar) return;
  const store = useAvatarStore.getState();
  store.setOutfit(avatar.outfit);
  store.setSkinTone(avatar.skinTone);
}

export const useSessionStore = create<SessionState>()((set) => ({
  status: "unknown",
  user: null,
  refresh: async () => {
    try {
      const user = await developerApi.session();
      if (!user) {
        set({ status: "anonymous", user: null });
        return;
      }
      adoptServerAvatar(user);
      set({ status: "authenticated", user });
    } catch (error) {
      // 401: signed out. No response, or a server without its database (5xx): nobody can say who this is; the 3D world still works.
      const unanswered = error instanceof ApiRequestError && (error.status === 0 || error.status >= 500);
      set({ status: unanswered ? "offline" : "anonymous", user: null });
    }
  },
  signIn: async (email, password) => {
    const user = await developerApi.login({ email, password });
    adoptServerAvatar(user);
    set({ status: "authenticated", user });
  },
  register: async (input) => {
    const user = await developerApi.register(input);
    // A new profile has the default avatar: keep the one the visitor already picked.
    const { appearance } = useAvatarStore.getState();
    set({ status: "authenticated", user });
    try {
      const profile = await developerApi.updateProfile({ avatar: appearance });
      set({ user: { ...user, profile: user.profile ? { ...user.profile, avatar: profile.avatar } : null } });
    } catch {
      // Non-fatal: the account exists; the avatar can be saved later.
    }
  },
  signOut: async () => {
    try {
      await developerApi.logout();
    } finally {
      set({ status: "anonymous", user: null });
    }
  },
  setUser: (user) => set({ user }),
}));
