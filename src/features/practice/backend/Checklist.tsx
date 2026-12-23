import { useState } from "react";
import { Link } from "react-router";
import { useI18n } from "@/i18n";
import { describeApiError } from "@/lib/api/client";
import { practiceApi, type CatalogLesson, type ChecklistCheck, type MaterialTrack, type StudyMaterial } from "../api";
import { areaPath, lessonState } from "../area/areas";

/**
 * A checklist the learner ticks. The ticks are the learner's own judgement, saved by the server;
 * next to each stands what the server knows about the lesson. Neither changes the other.
 */
export function Checklist({ track, material, lessons }: { track: MaterialTrack; material: StudyMaterial; lessons: CatalogLesson[] }) {
  const { t, number } = useI18n();
  const [marked, setMarked] = useState(() => new Set(material.marked));
  const [saving, setSaving] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const total = material.sections.reduce((sum, section) => sum + (section.checks?.length ?? 0), 0);

  async function mark(item: string, done: boolean) {
    if (saving.has(item)) return;
    setError(null);
    setSaving((now) => new Set(now).add(item));
    try {
      await practiceApi.markChecklistItem(item, done);
      setMarked((now) => withItem(now, item, done));
    } catch (e) {
      setError(describeApiError(e));
    } finally {
      setSaving((now) => withItem(now, item, false));
    }
  }

  return (
    <>
      <p role="status" className="area-accent font-medium">
        {t("practice.materials.marked", { done: number(marked.size), total: number(total) })}
      </p>
      {error !== null && (
        <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2">
          {t("practice.materials.saveFailed")} {error}
        </p>
      )}
      {material.sections.map((section, i) => (
        <fieldset key={i} className="grid gap-1.5">
          <legend className="mb-1.5 font-display font-semibold">{section.heading}</legend>
          {section.items.map((item, j) => {
            const check: ChecklistCheck | undefined = section.checks?.[j];
            if (!check) return <p key={j}>{item}</p>;
            const lesson = lessons.find((l) => l.number === check.lesson);
            return (
              <div key={check.code} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <label className="flex min-w-0 cursor-pointer items-baseline gap-2.5 py-1">
                  <input
                    type="checkbox"
                    checked={marked.has(check.code)}
                    aria-busy={saving.has(check.code)}
                    onChange={(e) => void mark(check.code, e.target.checked)}
                    className="size-4 shrink-0 translate-y-0.5 accent-(--track)"
                  />
                  <span>{item}</span>
                </label>
                {lesson && (
                  <Link to={areaPath(track, lesson.number)} className="text-xs text-muted underline-offset-4 hover:underline">
                    {t("practice.materials.lessonState", { number: lesson.number, state: t(`practice.state.${lessonState(lesson)}`) })}
                  </Link>
                )}
              </div>
            );
          })}
        </fieldset>
      ))}
    </>
  );
}

function withItem(items: ReadonlySet<string>, item: string, present: boolean): Set<string> {
  const next = new Set(items);
  if (present) next.add(item);
  else next.delete(item);
  return next;
}
