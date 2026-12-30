import { MapPin } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { useSessionStore } from "@/features/session/sessionStore";
import { useT } from "@/i18n";
import { currentStep, useCareerStore } from "../store";
import { objectiveOf } from "../objective";
import { showTheWay } from "../way";

const INTRO = ["l1", "l2", "l3"] as const;

/** What the guide says: a welcome to whoever has not heard it, later only the next step. */
export function GuideTalk() {
  const t = useT();
  const signedIn = useSessionStore((s) => s.status === "authenticated");
  const { note, close } = useCareerStore.getState();
  const step = useCareerStore((s) => currentStep(s.tutorial));
  // Decided when the talk begins: finishing the introduction moves the mission on.
  const [first] = useState(() => {
    const now = currentStep(useCareerStore.getState().tutorial);
    return now === "talk-guide";
  });
  const [line, setLine] = useState(0);
  const introducing = signedIn && first && line < INTRO.length;
  const says = !signedIn
    ? t("career.guide.visitor")
    : introducing ? t(`career.guide.intro.${INTRO[line]!}`)
    : step ? t("career.guide.now", { step: t(`career.steps.${step}`) }) : t("career.guide.finished");
  const target = introducing || !signedIn ? null : objectiveOf(step);
  const next = () => {
    setLine(line + 1);
    if (line < INTRO.length - 1) return;
    note("talk-guide");
    // What comes next is said in the briefing of the next mission.
    close();
  };
  return (
    <>
      <p aria-live="polite" className="rounded-xl rounded-tl-sm border border-line bg-surface-raised px-4 py-3 leading-relaxed">{says}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {!signedIn && <Link to={`/signin?mode=register&next=${encodeURIComponent("/")}`} className={buttonVariants()} onClick={close}>{t("career.tutorial.createAccount")}</Link>}
        {introducing && <Button onClick={next}>{t("career.guide.next")}</Button>}
        {target?.id && <Button onClick={() => { showTheWay(target); close(); }}><MapPin /> {t("career.guide.way")}</Button>}
        {!introducing && <Button variant="ghost" onClick={close}>{t("career.guide.close")}</Button>}
      </div>
    </>
  );
}
