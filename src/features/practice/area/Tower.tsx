import { Check, Lock } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { useI18n } from "@/i18n";
import type { CatalogLesson } from "../api";
import { lessonState, type AreaTrack } from "./areas";
import { Roof } from "./Roof";
import { Windows } from "./Windows";

/**
 * The building as a level map: a floor is a lesson, a window is a challenge, and a lit
 * window is a completed one. The first lesson is the ground floor, so learners climb.
 */
export function Tower({ track, lessons, selected, currentCode, onSelect }: {
  track: AreaTrack;
  lessons: CatalogLesson[];
  selected: number;
  /** The challenge to go on with: its window blinks. */
  currentCode: string | null;
  onSelect: (lesson: number) => void;
}) {
  const { t } = useI18n();
  const floors = useRef<HTMLOListElement>(null);

  // Keeps the chosen floor in sight by moving the tower alone, never the page.
  useLayoutEffect(() => {
    const list = floors.current!;
    const floor = list.querySelector('[aria-current="true"]');
    if (!floor) return;
    const view = list.getBoundingClientRect();
    const box = floor.getBoundingClientRect();
    if (box.top < view.top) list.scrollTop += box.top - view.top;
    else if (box.bottom > view.bottom) list.scrollTop += box.bottom - view.bottom;
  }, [selected]);

  return (
    <nav aria-label={t("practice.area.floors")} className="area-tower">
      <Roof track={track} />
      <ol ref={floors} className="area-floors">
        {lessons.map((lesson) => {
          const state = lessonState(lesson);
          return (
            <li key={lesson.number}>
              <button
                type="button"
                data-state={state}
                aria-current={lesson.number === selected}
                aria-label={t("practice.area.floorLabel", {
                  lesson: t("practice.lesson", { number: lesson.number }),
                  title: lesson.title ?? t("practice.noTitle"),
                  state: t(`practice.state.${state}`),
                })}
                onClick={() => onSelect(lesson.number)}
                className="area-floor"
              >
                <span className="area-floor-number">{lesson.number}</span>
                <Windows challenges={lesson.challenges} currentCode={currentCode} />
                <span className="area-floor-title">{lesson.title ?? t("practice.noTitle")}</span>
                {state === "COMPLETED" && <Check aria-hidden="true" className="area-accent size-4" />}
                {state === "LOCKED" && <Lock aria-hidden="true" className="size-3.5" />}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
