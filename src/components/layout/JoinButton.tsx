import { UserRoundPlus } from "lucide-react";
import { Link } from "react-router";
import { useSessionStore } from "@/features/session/sessionStore";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";

/** The city's way to an account, for visitors only. The form leads back to the city. */
export function JoinButton({ className }: { className?: string }) {
  const t = useT();
  const visitor = useSessionStore((s) => s.status === "anonymous");
  if (!visitor) return null;
  return (
    <Link
      to={`/signin?mode=register&next=${encodeURIComponent("/")}`}
      aria-label={t("auth.createAccount")}
      title={t("auth.createAccount")}
      className={cn("pointer-events-auto grid size-11 place-items-center rounded-full border border-primary/70 bg-background/80 text-foreground backdrop-blur-md transition-colors hover:border-primary hover:bg-primary/25", className)}
    >
      <UserRoundPlus aria-hidden="true" className="size-5" />
    </Link>
  );
}
