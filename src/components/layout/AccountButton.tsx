import { UserRound, UserRoundCheck, UserRoundPlus } from "lucide-react";
import { useEffect } from "react";
import { Link } from "react-router";
import { useSessionStore } from "@/features/session/sessionStore";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";

/** Milliseconds between two questions to a server that did not answer. */
const ASK_AGAIN = 30_000;

/** A server that was off when the page opened may be back: the city finds out by itself who is signed in. */
function useAskAgain(offline: boolean): void {
  useEffect(() => {
    if (!offline) return;
    const ask = () => {
      if (!document.hidden) void useSessionStore.getState().refresh();
    };
    const timer = window.setInterval(ask, ASK_AGAIN);
    window.addEventListener("focus", ask);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", ask);
    };
  }, [offline]);
}

/**
 * The person in the corner of the city, always there: a plus for visitors (leads to registration and back), a tick for
 * who is signed in (leads to the profile), and faded while the server does not say who this is.
 */
export function AccountButton({ className }: { className?: string }) {
  const t = useT();
  const status = useSessionStore((s) => s.status);
  const name = useSessionStore((s) => s.user?.profile?.displayName);
  useAskAgain(status === "offline");

  const signedIn = status === "authenticated";
  const visitor = status === "anonymous";
  const Icon = signedIn ? UserRoundCheck : visitor ? UserRoundPlus : UserRound;
  const label = signedIn ? t("auth.profileOf", { name: name ?? "" }) : status === "offline" ? `${t("auth.signIn")}. ${t("common.nav.offlineTitle")}` : t(visitor ? "auth.createAccount" : "auth.signIn");
  return (
    <Link
      to={signedIn ? "/developer" : `/signin?${visitor ? "mode=register&" : ""}next=${encodeURIComponent("/")}`}
      aria-label={label}
      title={label}
      className={cn(
        "pointer-events-auto grid size-11 shrink-0 place-items-center rounded-full border bg-background/80 text-foreground backdrop-blur-md transition-colors",
        signedIn ? "border-success/70 hover:border-success hover:bg-success/20" : visitor ? "border-primary/70 hover:border-primary hover:bg-primary/25" : "border-line-strong text-muted hover:text-foreground",
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-5" />
    </Link>
  );
}
