import { CheckCircle2, XCircle } from "lucide-react";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import type { CheckResult, QuizAnswers, QuizQuestion } from "../api";
import { CodeBlock } from "./Prose";

/**
 * The questions of a quiz challenge. Controlled by the workspace, which sends the answers;
 * the right answers never reach the browser, only the server's verdict per question.
 */
export function QuizForm({ questions, answers, results, onChange }: {
  questions: QuizQuestion[];
  answers: QuizAnswers;
  results: CheckResult[] | null;
  onChange: (id: string, value: string) => void;
}) {
  const { t } = useI18n();
  const byId = new Map((results ?? []).map((r) => [r.id, r]));
  return (
    <section aria-labelledby="quiz-heading" className="grid gap-4">
      <h2 id="quiz-heading" className="font-display text-xl font-semibold">
        {t("practice.quiz.title")}
      </h2>
      <ol className="grid gap-4">
        {questions.map((question, index) => {
          const result = byId.get(question.id);
          const heading = `${question.id}-prompt`;
          return (
            <li
              key={question.id}
              className={cn(
                "grid gap-3 rounded-xl border bg-surface-solid p-4 text-sm",
                !result ? "border-line" : result.passed ? "border-success/50" : "border-danger/50",
              )}
            >
              <div className="flex items-start gap-2">
                {result &&
                  (result.passed ? (
                    <CheckCircle2 aria-label={t("practice.passed")} className="mt-0.5 size-4 shrink-0 text-success" />
                  ) : (
                    <XCircle aria-label={t("practice.notPassed")} className="mt-0.5 size-4 shrink-0 text-danger" />
                  ))}
                <p id={heading} className="font-medium">
                  <span className="text-muted">{t("practice.quiz.question", { number: index + 1 })}. </span>
                  {question.prompt}
                </p>
              </div>
              {question.code && <CodeBlock code={question.code} />}
              {question.kind === "choice" ? (
                <fieldset className="grid gap-2" aria-labelledby={heading}>
                  <legend className="sr-only">{t("practice.quiz.choose")}</legend>
                  {question.options.map((option, optionIndex) => {
                    const value = String(optionIndex);
                    return (
                      <label
                        key={value}
                        className="flex cursor-pointer items-start gap-2 rounded-lg border border-line px-3 py-2 has-[:checked]:border-[var(--track)] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[var(--track)]"
                      >
                        <input
                          type="radio"
                          name={question.id}
                          value={value}
                          checked={answers[question.id] === value}
                          onChange={() => onChange(question.id, value)}
                          className="mt-1 accent-[var(--track)]"
                        />
                        <span className="font-mono text-[13px] whitespace-pre-wrap">{option}</span>
                      </label>
                    );
                  })}
                </fieldset>
              ) : (
                <label className="grid gap-1.5">
                  <span className="text-xs text-muted">{t("practice.quiz.answer")}</span>
                  <input
                    type="text"
                    value={answers[question.id] ?? ""}
                    placeholder={question.placeholder}
                    maxLength={500}
                    autoComplete="off"
                    spellCheck={false}
                    aria-describedby={heading}
                    onChange={(event) => onChange(question.id, event.target.value)}
                    className="rounded-lg border border-line bg-background px-3 py-2 font-mono text-[13px] focus-visible:ring-2 focus-visible:ring-[var(--track)] focus-visible:outline-none"
                  />
                </label>
              )}
              {result && !result.passed && result.message && <p className="text-foreground/85">{result.message}</p>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
