import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import type { HomeCode } from "@/features/career/api";
import { useSessionStore } from "@/features/session/sessionStore";
import { useT } from "@/i18n";
import { HOME_PATH } from "../paths";
import { HomeTerms, Problem } from "../parts";
import { useHousingStore } from "../store";

/** At the door of a home that is not the player's yet: what it costs. Looking around needs no account. */
export default function HomePanel({ id }: { id: HomeCode }) {
  const t = useT();
  const signedIn = useSessionStore((s) => s.status === "authenticated");
  const housing = useHousingStore((s) => s.housing);
  const failed = useHousingStore((s) => s.problem !== null);
  const home = housing?.homes.find((h) => h.code === id);
  if (!signedIn) {
    return (
      <div className="mt-5 grid justify-items-start gap-3 text-sm">
        <p>{t("housing.signIn")}</p>
        <Link to={`/signin?next=${encodeURIComponent("/")}`} className={buttonVariants({ size: "sm" })}>{t("auth.signIn")}</Link>
      </div>
    );
  }
  return (
    <div className="mt-5 grid justify-items-start gap-4">
      <Problem />
      {home ? <HomeTerms home={home} /> : !failed && <p role="status" className="text-sm text-muted">{t("housing.loading")}</p>}
      <Link to={HOME_PATH} className="text-sm text-blue-200 underline-offset-4 hover:underline">{t("housing.open")}</Link>
    </div>
  );
}
