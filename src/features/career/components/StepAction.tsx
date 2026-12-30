import { BookOpen, FileText, MapPin, Navigation } from "lucide-react";
import { Link, useLocation } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { useInteriorStore } from "@/features/interiors/interiorStore";
import { useT } from "@/i18n";
import type { StepCode } from "../api";
import { objectiveOf, pageOf } from "../objective";
import { useCareerStore } from "../store";
import { showTheWay } from "../way";

interface StepActionProps {
  step: StepCode;
  size?: "sm" | "default";
  onDone?: () => void;
}

/** What a step can be helped with: its page, the way there, or the way back to the city. */
// eslint-disable-next-line react-refresh/only-export-components -- decides together with the button below
export function useStepAction(step: StepCode): "page" | "way" | "path" | "city" | null {
  const { pathname } = useLocation();
  const insideId = useInteriorStore((s) => s.insideId);
  const page = pageOf(step);
  if (page) return page.split("?")[0] === pathname ? null : "page";
  if (pathname !== "/") return "city";
  // At home it is read at the computer, where the arrow stands.
  if (step === "read-path" || step === "quiz") return insideId ? null : "path";
  const target = objectiveOf(step);
  return target && target.id !== insideId ? "way" : null;
}

export function StepAction({ step, size = "default", onDone }: StepActionProps) {
  const t = useT();
  const action = useStepAction(step);
  if (!action) return null;
  if (action === "page") return <Link to={pageOf(step)!} onClick={onDone} className={buttonVariants({ size })}><FileText /> {t("career.tracker.page")}</Link>;
  if (action === "city") return <Link to="/" onClick={onDone} className={buttonVariants({ size })}><Navigation /> {t("career.tracker.city")}</Link>;
  if (action === "path") return <Button size={size} onClick={() => useCareerStore.getState().open("path")}><BookOpen /> {t("career.tutorial.tabs.path")}</Button>;
  return <Button size={size} onClick={() => { showTheWay(objectiveOf(step)!); onDone?.(); }}><MapPin /> {t("career.tracker.way")}</Button>;
}
