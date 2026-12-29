import { refreshWallet } from "@/features/economy/store";
import { ArrowLeft, Check, Clock, X } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { skillsApi, type AttemptView, type SkillLevelView } from "@/features/skills/api";
import { describeApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useI18n, useT } from "@/i18n";
import { assessmentTitle, levelName, levelRule, rankTitle, runnerMessage, skillName } from "@/i18n/content";

type Answers = Record<number, string[]>;

function formatClock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function show(value: unknown): string {
  return JSON.stringify(value);
}

/** Time left, from the server's clock (the server enforces it; this only displays it). */
function Countdown({ expiresAt, offsetMs, onTimeUp }: { expiresAt: string; offsetMs: number; onTimeUp: () => void }) {
  const t = useT();
  const [now, setNow] = useState(() => Date.now());
  const timeUp = useEffectEvent(onTimeUp);
  useEffect(() => {
    const end = new Date(expiresAt).getTime();
    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current + offsetMs >= end) {
        clearInterval(id);
        timeUp();
      }
    }, 1000);
    return () => clearInterval(id);
  }, [expiresAt, offsetMs]);
  const left = new Date(expiresAt).getTime() - (now + offsetMs);
  return (
    <p className={cn("inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-sm tabular-nums", left < 60_000 ? "border-danger/50 text-danger" : "border-line text-muted")} aria-live={left < 60_000 ? "polite" : "off"}>
      <Clock aria-hidden="true" className="size-4" />
      <span className="sr-only">{t("skills.attempt.timeLeft")} </span>
      {formatClock(left)}
    </p>
  );
}

function ChoiceQuestions({ attempt, answers, setAnswers, disabled }: { attempt: AttemptView; answers: Answers; setAnswers: (next: Answers) => void; disabled: boolean }) {
  const t = useT();
  return (
    <ol className="grid gap-4">
      {attempt.questions.map((question, index) => (
        <li key={question.id}>
          <fieldset className="rounded-xl border border-line bg-surface-solid p-5" disabled={disabled}>
            <legend className="sr-only">{t("skills.attempt.question", { n: index + 1 })}</legend>
            <p className="font-medium">
              <span className="mr-2 text-muted tabular-nums">{index + 1}.</span>
              {question.prompt}
            </p>
            {question.multiple && <p className="mt-1 text-xs text-muted">{t("skills.attempt.selectEvery")}</p>}
            <div className="mt-3 grid gap-2">
              {question.options.map((option) => {
                const selected = answers[question.id]?.includes(option.id) ?? false;
                return (
                  <label
                    key={option.id}
                    className={cn("flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 text-sm", selected ? "border-primary bg-primary/10" : "border-line hover:border-line-strong")}
                  >
                    <input
                      type={question.multiple ? "checkbox" : "radio"}
                      name={`q-${question.id}`}
                      value={option.id}
                      checked={selected}
                      className="mt-0.5 accent-[var(--primary)]"
                      onChange={(event) => {
                        const current = answers[question.id] ?? [];
                        const next = question.multiple
                          ? event.target.checked
                            ? [...current, option.id]
                            : current.filter((id) => id !== option.id)
                          : [option.id];
                        setAnswers({ ...answers, [question.id]: next });
                      }}
                    />
                    <span>{option.text}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </li>
      ))}
    </ol>
  );
}

function CodeTask({ attempt, code, setCode, disabled }: { attempt: AttemptView; code: string; setCode: (code: string) => void; disabled: boolean }) {
  const t = useT();
  const practical = attempt.practical!;
  // Escape releases the next Tab so keyboard users can leave the editor.
  const releaseTab = useRef(false);
  return (
    <div className="grid gap-4">
      {practical.description && <p className="whitespace-pre-line">{practical.description}</p>}
      {practical.signature && <code className="break-all">{practical.signature}</code>}
      <section aria-labelledby="examples-heading" className="rounded-xl border border-line bg-surface-solid p-5">
        <h2 id="examples-heading" className="font-medium">
          {t("skills.attempt.examples")}
        </h2>
        <ul className="mt-2 grid gap-1.5 font-mono text-[13px]">
          {practical.examples.map((example, i) => (
            <li key={i} className="overflow-x-auto">
              {practical.functionName}({example.input.map(show).join(", ")}) <span className="text-muted">{t("skills.attempt.returns")}</span> {show(example.expected)}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted">{t("skills.attempt.hiddenTests", { count: practical.hiddenTestCount })}</p>
      </section>
      <label htmlFor="code" className="text-sm font-medium">
        {t("skills.attempt.solution", { language: practical.language, max: practical.maxSourceLength })}
      </label>
      <textarea
        id="code"
        value={code}
        disabled={disabled}
        onChange={(event) => setCode(event.target.value)}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        rows={16}
        maxLength={practical.maxSourceLength}
        className="min-h-64 w-full rounded-xl border border-line bg-surface-raised p-4 font-mono text-[13px] leading-relaxed"
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            releaseTab.current = true;
            return;
          }
          if (event.key !== "Tab" || event.shiftKey || releaseTab.current) {
            releaseTab.current = false;
            return;
          }
          event.preventDefault();
          const el = event.currentTarget;
          const { selectionStart, selectionEnd } = el;
          if (code.length + 2 - (selectionEnd - selectionStart) > practical.maxSourceLength) return;
          setCode(`${code.slice(0, selectionStart)}  ${code.slice(selectionEnd)}`);
          requestAnimationFrame(() => el.setSelectionRange(selectionStart + 2, selectionStart + 2));
        }}
      />
      <p className="text-xs text-muted">{t("skills.attempt.tabHint")}</p>
    </div>
  );
}

function Results({ attempt }: { attempt: AttemptView }) {
  const t = useT();
  const result = attempt.result;
  if (!result) return null;
  if ("questions" in result) {
    const byId = new Map(attempt.questions.map((q) => [q.id, q]));
    const chosen = new Map((attempt.submission?.answers ?? []).map((a) => [a.questionId, a.optionIds]));
    return (
      <ol className="grid gap-2">
        {result.questions.map((r, index) => {
          const q = byId.get(r.questionId);
          const picked = (chosen.get(r.questionId) ?? []).map((id) => q?.options.find((o) => o.id === id)?.text ?? id);
          return (
            <li key={r.questionId} className="flex gap-3 rounded-lg border border-line bg-surface-solid px-4 py-3 text-sm">
              {r.correct ? <Check aria-label={t("skills.attempt.correct")} className="mt-0.5 size-4 shrink-0 text-success" /> : <X aria-label={t("skills.attempt.incorrect")} className="mt-0.5 size-4 shrink-0 text-danger" />}
              <div className="min-w-0">
                <p>
                  <span className="mr-1.5 text-muted">{index + 1}.</span>
                  {q?.prompt}
                </p>
                <p className="mt-1 text-muted">{t("skills.attempt.yourAnswer", { answer: picked.length > 0 ? picked.join("; ") : t("common.none") })}</p>
              </div>
            </li>
          );
        })}
      </ol>
    );
  }
  return (
    <div className="grid gap-2">
      {result.message && <p className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">{runnerMessage(t, result.message)}</p>}
      <ol className="grid gap-1.5">
        {result.tests.map((test) => (
          <li key={test.index} className="flex gap-3 rounded-lg border border-line bg-surface-solid px-4 py-2.5 text-sm">
            {test.passed ? <Check aria-label={t("skills.attempt.passed")} className="mt-0.5 size-4 shrink-0 text-success" /> : <X aria-label={t("skills.attempt.failed")} className="mt-0.5 size-4 shrink-0 text-danger" />}
            <div className="min-w-0 font-mono text-[13px]">
              {test.hidden ? (
                <span className="font-sans text-muted">{test.passed ? t("skills.attempt.hiddenPassed") : t("skills.attempt.hiddenFailed")}</span>
              ) : (
                <>
                  <p className="overflow-x-auto">
                    ({(test.input ?? []).map(show).join(", ")}) <span className="text-muted">{t("skills.attempt.expected")}</span> {show(test.expected)}
                  </p>
                  {!test.passed && (
                    <p className="overflow-x-auto text-muted">
                      {test.error ? t("skills.attempt.error", { error: runnerMessage(t, test.error) }) : t("skills.attempt.got", { value: test.actual ?? "" })}
                    </p>
                  )}
                </>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

function VerificationForm({ attempt, level, onDone }: { attempt: AttemptView; level: SkillLevelView; onDone: () => void }) {
  const t = useT();
  const [message, setMessage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const evidenceUrl = String(form.get("evidenceUrl") ?? "").trim();
    const evidenceNotes = String(form.get("evidenceNotes") ?? "").trim();
    setSending(true);
    setMessage(null);
    try {
      await skillsApi.requestVerification({ attemptId: attempt.id, ...(evidenceUrl ? { evidenceUrl } : {}), ...(evidenceNotes ? { evidenceNotes } : {}) });
      onDone();
    } catch (error) {
      setMessage(describeApiError(error));
      setSending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-xl border border-primary/40 bg-surface-solid p-5">
      <div>
        <h2 className="font-display text-lg font-semibold tracking-wide">{t("skills.attempt.askMentor", { level: levelName(t, level.level, level.name) })}</h2>
        <p className="mt-1 text-sm text-muted">{levelRule(t, level.level, level.description)}</p>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="evidenceUrl" className="text-sm font-medium">
          {t("skills.attempt.projectLink")} {level.requiresEvidence ? "" : <span className="font-normal text-muted">({t("common.optional")})</span>}
        </label>
        <input
          id="evidenceUrl"
          name="evidenceUrl"
          type="url"
          inputMode="url"
          required={level.requiresEvidence}
          pattern="https://.*"
          maxLength={500}
          placeholder="https://github.com/you/project"
          className="h-10 rounded-md border border-line bg-surface-raised px-3 text-sm"
        />
        <p className="text-xs text-muted">{t("skills.attempt.evidenceHint")}</p>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="evidenceNotes" className="text-sm font-medium">
          {t("skills.attempt.notes")} <span className="font-normal text-muted">({t("common.optional")})</span>
        </label>
        <textarea id="evidenceNotes" name="evidenceNotes" rows={3} maxLength={2000} className="rounded-md border border-line bg-surface-raised px-3 py-2 text-sm" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={sending}>
          {sending ? t("skills.attempt.sending") : t("skills.attempt.requestReview")}
        </Button>
        {message && (
          <p role="alert" className="text-sm text-danger">
            {message}
          </p>
        )}
      </div>
    </form>
  );
}

/** Assessment Interface and Assessment Results: one route, by attempt state. */
export default function AttemptPage() {
  const { t, locale } = useI18n();
  const { id = "" } = useParams();
  const [attempt, setAttempt] = useState<AttemptView | null>(null);
  const [level, setLevel] = useState<SkillLevelView | null>(null);
  const [offsetMs, setOffsetMs] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    skillsApi
      .attempt(id)
      .then(async (a) => {
        const skill = a.assessment.skill ? await skillsApi.skill(a.assessment.skill.code) : null;
        if (!active) return;
        // Said once, in the answer to the submission; a change of language must not lose it.
        setAttempt((current) => (current?.id === a.id ? { ...a, levelVerified: current.levelVerified } : a));
        setOffsetMs(new Date(a.serverTime).getTime() - Date.now());
        setCode((current) => current || a.practical?.starterCode || "");
        setLevel(skill?.levels.find((l) => l.level === a.assessment.level?.level) ?? null);
        setError(null);
      })
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [id, reloadKey, locale]);

  async function submit() {
    if (!attempt || submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const body =
        attempt.assessment.kind === "PRACTICAL_CODE"
          ? { code }
          : { answers: Object.entries(answers).filter(([, ids]) => ids.length > 0).map(([questionId, optionIds]) => ({ questionId: Number(questionId), optionIds })) };
      const scored = await skillsApi.submit(attempt.id, body);
      refreshWallet();
      setAttempt(scored);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setSubmitError(describeApiError(e));
      setReloadKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  }

  if (error) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p role="alert" className="max-w-md rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          {error}
        </p>
      </main>
    );
  }
  if (!attempt) {
    return (
      <main role="status" className="flex flex-1 items-center justify-center text-sm text-muted">
        {t("skills.attempt.loading")}
      </main>
    );
  }

  const a = attempt.assessment;
  const inProgress = attempt.status === "IN_PROGRESS";
  const answered = Object.values(answers).filter((ids) => ids.length > 0).length;
  const backTo = a.skill ? `/skills/${a.skill.code}` : "/developer";
  const needsReview = level && (level.requiresMentorReview || level.requiresEvidence);

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-6">
        <Link to={backTo} className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
          <ArrowLeft aria-hidden="true" className="size-4" /> {a.skill ? skillName(t, a.skill) : t("skills.attempt.career")}
        </Link>
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm text-muted">{a.level
                ? t("skills.attempt.levelOf", { skill: a.skill ? skillName(t, a.skill) : "", level: levelName(t, a.level.level, a.level.name) })
                : a.targetRank
                  ? t("skills.attempt.technicalFor", { rank: rankTitle(t, a.targetRank) })
                  : ""}</p>
            <h1 className="font-display text-2xl font-semibold tracking-wide sm:text-3xl">{assessmentTitle(t, a.title, { skill: a.skill, rank: a.targetRank })}</h1>
          </div>
          {inProgress && attempt.expiresAt && <Countdown expiresAt={attempt.expiresAt} offsetMs={offsetMs} onTimeUp={() => void submit()} />}
        </header>

        {attempt.status === "EXPIRED" && (
          <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
            {t("skills.attempt.expiredNotice")}
          </p>
        )}

        {attempt.status === "SCORED" && (
          <section aria-labelledby="result-heading" className={cn("rounded-xl border p-5", attempt.passed ? "border-success/40 bg-success/5" : "border-line bg-surface-solid")}>
            <h2 id="result-heading" className="font-display text-xl font-semibold tracking-wide">
              {t(attempt.passed ? "skills.attempt.resultPassed" : "skills.attempt.resultFailed", { score: attempt.score ?? 0 })}
            </h2>
            <p className="mt-1 text-sm text-muted">{t("skills.attempt.needed", { score: a.passingScore })}</p>
            {attempt.levelVerified && a.level && <Badge tone="success" className="mt-3">{t("skills.attempt.levelVerified", { level: levelName(t, a.level.level, a.level.name) })}</Badge>}
            {attempt.passed && a.level && !attempt.levelVerified && !needsReview && attempt.verificationRequest === null && (
              <p className="mt-3 text-sm text-muted">{t("skills.attempt.upToDate")}</p>
            )}
            {attempt.verificationRequest && (
              <p className="mt-3 text-sm text-violet-200">
                {attempt.verificationRequest.status === "PENDING_REVIEW"
                  ? t("skills.attempt.sentForReview")
                  : t("skills.attempt.mentorReview", { status: t(`skills.requestStatus.${attempt.verificationRequest.status}`).toLowerCase() })}
              </p>
            )}
            {!attempt.passed && <p className="mt-3 text-sm">{t("skills.attempt.tryAgain")}</p>}
          </section>
        )}

        {attempt.status === "SCORED" && attempt.passed && level && needsReview && !attempt.verificationRequest && (
          <VerificationForm attempt={attempt} level={level} onDone={() => setReloadKey((k) => k + 1)} />
        )}

        {inProgress && <p className="whitespace-pre-line text-foreground/85">{a.instructions}</p>}

        {inProgress && a.kind === "MULTIPLE_CHOICE" && <ChoiceQuestions attempt={attempt} answers={answers} setAnswers={setAnswers} disabled={submitting} />}
        {inProgress && a.kind === "PRACTICAL_CODE" && <CodeTask attempt={attempt} code={code} setCode={setCode} disabled={submitting} />}

        {inProgress && (
          <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
            <Button onClick={() => void submit()} disabled={submitting}>
              {submitting ? (a.kind === "PRACTICAL_CODE" ? t("skills.attempt.runningTests") : t("skills.attempt.scoring")) : t("skills.attempt.submit")}
            </Button>
            {a.kind === "MULTIPLE_CHOICE" && (
              <span className="text-sm text-muted tabular-nums">{t("skills.attempt.answered", { answered, total: attempt.questions.length })}</span>
            )}
            <span className="text-xs text-muted">{t("skills.attempt.oneSubmission")}</span>
            {submitError && (
              <p role="alert" className="w-full text-sm text-danger">
                {submitError}
              </p>
            )}
          </div>
        )}

        {attempt.status === "SCORED" && <Results attempt={attempt} />}
      </div>
    </main>
  );
}
