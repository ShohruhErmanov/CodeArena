import { ArrowRight } from "lucide-react";
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { areaPath, type AreaTrack } from "@/features/practice/area/areas";
import { useT } from "@/i18n";
import { useInteractionStore } from "../interactions/interactionStore";

/**
 * Body of a technology building's panel: the way into its practice area. The city only navigates; lessons,
 * grading, XP and unlocking stay with the practice pages and the API.
 */
export function PracticePanel({ track }: { track: AreaTrack }) {
  const t = useT();
  const close = useInteractionStore((s) => s.close);
  return (
    <section className="mt-5 grid gap-3">
      <p className="text-sm text-muted">{t("world.panel.practiceIntro")}</p>
      {/* close() first: it turns movement on again, so the avatar can walk when the learner returns to the city. */}
      <Link to={areaPath(track)} onClick={close} className={buttonVariants({ className: "justify-self-start" })}>
        {t("world.panel.openPractice")}
        <ArrowRight aria-hidden="true" />
      </Link>
    </section>
  );
}
