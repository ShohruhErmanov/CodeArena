import { BookOpen, ChevronDown } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { useI18n } from "@/i18n";
import { ApiRequestError, describeApiError } from "@/lib/api/client";
import { practiceApi, type LessonContent } from "../api";
import { CodeBlock, Prose } from "./Prose";

type Load = { kind: "ready"; lesson: LessonContent } | { kind: "locked" } | { kind: "error"; message: string };

/** A lesson's theory, examples and summary, loaded from the server when the learner opens it. */
export function LessonStudy({ lesson }: { lesson: number }) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState(false);
  // What was loaded, for which lesson and language: anything else is still loading.
  const [loaded, setLoaded] = useState<{ key: string; load: Load } | null>(null);
  const region = useId();
  const key = `${lesson}:${locale}`;
  const load = loaded?.key === key ? loaded.load : null;

  useEffect(() => {
    if (!open) return;
    let active = true;
    practiceApi
      .lessonContent(lesson)
      .then((next) => active && setLoaded({ key, load: { kind: "ready", lesson: next } }))
      .catch((e: unknown) => {
        if (!active) return;
        setLoaded({ key, load: e instanceof ApiRequestError && e.code === "LESSON_LOCKED" ? { kind: "locked" } : { kind: "error", message: describeApiError(e) } });
      });
    return () => {
      active = false;
    };
    // The text comes localized from the server: a new language loads it again.
  }, [open, lesson, key]);

  return (
    <section className="grid gap-3 rounded-xl border border-line bg-surface-solid p-4 text-sm">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={region}
        onClick={() => setOpen((value) => !value)}
        className="area-accent flex items-center gap-2 text-left font-display text-base font-semibold"
      >
        <BookOpen aria-hidden="true" className="size-5 shrink-0" />
        <span className="flex-1">{t(open ? "practice.study.close" : "practice.study.open")}</span>
        <ChevronDown aria-hidden="true" className={`size-4 shrink-0 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
      </button>
      <div id={region} hidden={!open} className="grid gap-5">
        {load === null && <p role="status" className="text-muted">{t("practice.study.loading")}</p>}
        {load?.kind === "locked" && <p className="text-foreground/85">{t("practice.study.locked")}</p>}
        {load?.kind === "error" && (
          <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2">
            {t("practice.study.failed")} {load.message}
          </p>
        )}
        {load?.kind === "ready" && <Content lesson={load.lesson} />}
      </div>
    </section>
  );
}

function Content({ lesson }: { lesson: LessonContent }) {
  const { t } = useI18n();
  const { objectives, sections, examples, recap } = lesson.content;
  return (
    <>
      <div className="grid gap-2">
        <h3 className="font-semibold">{t("practice.study.objectives")}</h3>
        <ul className="grid list-disc gap-1 pl-5">
          {objectives.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </div>
      <div className="grid gap-4">
        <h3 className="font-semibold">{t("practice.study.theory")}</h3>
        {sections.map((section, i) => (
          <article key={i} className="grid gap-2">
            <h4 className="font-display text-base font-semibold">{section.heading}</h4>
            <Prose text={section.body} />
            {section.code && <CodeBlock code={section.code} />}
          </article>
        ))}
      </div>
      <div className="grid gap-4">
        <h3 className="font-semibold">{t("practice.study.examples")}</h3>
        {examples.map((example, i) => (
          <article key={i} className="grid gap-2">
            <h4 className="font-display text-base font-semibold">{example.title}</h4>
            <Prose text={example.body} />
            <CodeBlock code={example.code} />
            {example.output !== undefined && (
              <div className="grid gap-1">
                <p className="text-xs text-muted">{t("practice.study.output")}</p>
                <CodeBlock code={example.output} label={t("practice.study.output")} />
              </div>
            )}
          </article>
        ))}
      </div>
      <div className="grid gap-2">
        <h3 className="font-semibold">{t("practice.study.recap")}</h3>
        <ul className="grid list-disc gap-1 pl-5">
          {recap.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      </div>
    </>
  );
}
