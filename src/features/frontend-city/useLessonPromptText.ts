import { useMemo } from "react";
import { useT } from "@/i18n";
import { useCatalogStore } from "./catalogStore";
import { buildFrontendCity } from "./model";

/** Name and one-line summary of a lesson building for the proximity prompt, or null for other locations. */
export function useLessonPromptText(lessonNumber: number | null): { name: string; summary: string } | null {
  const t = useT();
  const catalog = useCatalogStore((s) => s.catalog);
  const status = useCatalogStore((s) => s.status);
  const city = useMemo(() => buildFrontendCity(catalog), [catalog]);
  if (lessonNumber === null) return null;
  const building = city.byLesson.get(lessonNumber);
  const lesson = t("frontendCity.lessonN", { n: lessonNumber });
  if (!building) return { name: lesson, summary: "" };
  const name = building.lesson?.title ? `${lesson} · ${building.lesson.title}` : lesson;
  let summary: string;
  if (status === "signed-out") summary = t("frontendCity.prompt.signedOut");
  else if (building.state === "CLOSED") summary = t("frontendCity.prompt.closed");
  else if (building.state === "UNKNOWN") summary = t(`frontendCity.neighborhoodLong.${building.plot.neighborhood}`);
  else summary = t("frontendCity.prompt.progress", { completed: building.stats.completed, total: building.stats.total });
  return { name, summary };
}
