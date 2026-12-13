import { ArrowLeft, Check, Clock, X } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { skillsApi, type AttemptView, type SkillLevelView } from "@/features/skills/api";
import { describeApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";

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
      <span className="sr-only">Time left: </span>
      {formatClock(left)}
    </p>
  );
}

function ChoiceQuestions({ attempt, answers, setAnswers, disabled }: { attempt: AttemptView; answers: Answers; setAnswers: (next: Answers) => void; disabled: boolean }) {
  return (
    <ol className="grid gap-4">
      {attempt.questions.map((question, index) => (
        <li key={question.id}>
          <fieldset className="rounded-xl border border-line bg-surface-solid p-5" disabled={disabled}>
            <legend className="sr-only">Question {index + 1}</legend>
            <p className="font-medium">
              <span className="mr-2 text-muted tabular-nums">{index + 1}.</span>
              {question.prompt}
            </p>
            {question.multiple && <p className="mt-1 text-xs text-muted">Select every correct answer.</p>}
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
  const practical = attempt.practical!;
  // Escape releases the next Tab so keyboard users can leave the editor.
  const releaseTab = useRef(false);
  return (
    <div className="grid gap-4">
      {practical.description && <p className="whitespace-pre-line">{practical.description}</p>}
      {practical.signature && <code className="break-all">{practical.signature}</code>}
      <section aria-labelledby="examples-heading" className="rounded-xl border border-line bg-surface-solid p-5">
        <h2 id="examples-heading" className="font-medium">
          Examples
        </h2>
        <ul className="mt-2 grid gap-1.5 font-mono text-[13px]">
          {practical.examples.map((example, i) => (
            <li key={i} className="overflow-x-auto">
              {practical.functionName}({example.input.map(show).join(", ")}) <span className="text-muted">returns</span> {show(example.expected)}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted">
          Your code is also checked against {practical.hiddenTestCount} hidden tests. It runs in an isolated sandbox with no network or file access.
        </p>
      </section>
      <label htmlFor="code" className="text-sm font-medium">
        Your solution ({practical.language}, up to {practical.maxSourceLength} characters)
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
      <p className="text-xs text-muted">Tab inserts two spaces. Press Escape, then Tab, to leave the editor.</p>
    </div>
  );
}

function Results({ attempt }: { attempt: AttemptView }) {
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
              {r.correct ? <Check aria-label="Correct" className="mt-0.5 size-4 shrink-0 text-success" /> : <X aria-label="Incorrect" className="mt-0.5 size-4 shrink-0 text-danger" />}
              <div className="min-w-0">
                <p>
                  <span className="mr-1.5 text-muted">{index + 1}.</span>
                  {q?.prompt}
                </p>
                <p className="mt-1 text-muted">Your answer: {picked.length > 0 ? picked.join("; ") : "none"}</p>
              </div>
            </li>
          );
        })}
      </ol>
    );
  }
  return (
    <div className="grid gap-2">
      {result.message && <p className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">{result.message}</p>}
      <ol className="grid gap-1.5">
        {result.tests.map((t) => (
          <li key={t.index} className="flex gap-3 rounded-lg border border-line bg-surface-solid px-4 py-2.5 text-sm">
            {t.passed ? <Check aria-label="Passed" className="mt-0.5 size-4 shrink-0 text-success" /> : <X aria-label="Failed" className="mt-0.5 size-4 shrink-0 text-danger" />}
            <div className="min-w-0 font-mono text-[13px]">
              {t.hidden ? (
                <span className="font-sans text-muted">Hidden test {t.passed ? "passed" : "failed"}</span>
              ) : (
                <>
                  <p className="overflow-x-auto">
                    ({(t.input ?? []).map(show).join(", ")}) <span className="text-muted">expected</span> {show(t.expected)}
                  </p>
                  {!t.passed && <p className="overflow-x-auto text-muted">{t.error ? `error: ${t.error}` : `got: ${t.actual}`}</p>}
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
        <h2 className="font-display text-lg font-semibold tracking-wide">Ask a mentor to verify {level.name}</h2>
        <p className="mt-1 text-sm text-muted">{level.description}</p>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="evidenceUrl" className="text-sm font-medium">
          Project link {level.requiresEvidence ? "" : <span className="font-normal text-muted">(optional)</span>}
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
        <p className="text-xs text-muted">An https link to a repository or live demo. Mentors open it themselves; CodeArena never fetches it.</p>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="evidenceNotes" className="text-sm font-medium">
          Notes for the mentor <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea id="evidenceNotes" name="evidenceNotes" rows={3} maxLength={2000} className="rounded-md border border-line bg-surface-raised px-3 py-2 text-sm" />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={sending}>
          {sending ? "Sending…" : "Request review"}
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
        setAttempt(a);
        setOffsetMs(new Date(a.serverTime).getTime() - Date.now());
        setCode((current) => current || a.practical?.starterCode || "");
        setLevel(skill?.levels.find((l) => l.level === a.assessment.level?.level) ?? null);
        setError(null);
      })
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [id, reloadKey]);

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
        Loading assessment…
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
          <ArrowLeft aria-hidden="true" className="size-4" /> {a.skill ? a.skill.name : "Career"}
        </Link>
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm text-muted">{a.level ? `${a.skill?.name}, ${a.level.name} level` : a.targetRank ? `Technical assessment for ${a.targetRank.title}` : ""}</p>
            <h1 className="font-display text-2xl font-semibold tracking-wide sm:text-3xl">{a.title}</h1>
          </div>
          {inProgress && attempt.expiresAt && <Countdown expiresAt={attempt.expiresAt} offsetMs={offsetMs} onTimeUp={() => void submit()} />}
        </header>

        {attempt.status === "EXPIRED" && (
          <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
            Time ran out before this attempt was submitted, so it was not scored. You can start a new attempt from the skill page.
          </p>
        )}

        {attempt.status === "SCORED" && (
          <section aria-labelledby="result-heading" className={cn("rounded-xl border p-5", attempt.passed ? "border-success/40 bg-success/5" : "border-line bg-surface-solid")}>
            <h2 id="result-heading" className="font-display text-xl font-semibold tracking-wide">
              {attempt.passed ? "Passed" : "Not passed"} with {attempt.score}%
            </h2>
            <p className="mt-1 text-sm text-muted">You needed {a.passingScore}%. Scored by the server when you submitted.</p>
            {attempt.levelVerified && <Badge tone="success" className="mt-3">{a.level?.name} verified</Badge>}
            {attempt.passed && a.level && !attempt.levelVerified && !needsReview && attempt.verificationRequest === null && (
              <p className="mt-3 text-sm text-muted">Your level is up to date.</p>
            )}
            {attempt.verificationRequest && (
              <p className="mt-3 text-sm text-violet-200">
                {attempt.verificationRequest.status === "PENDING_REVIEW" ? "Sent for mentor review. You will see the decision on the skill page." : `Mentor review: ${attempt.verificationRequest.status.toLowerCase()}.`}
              </p>
            )}
            {!attempt.passed && <p className="mt-3 text-sm">Review the questions below and try again later. Attempts are limited per day.</p>}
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
              {submitting ? (a.kind === "PRACTICAL_CODE" ? "Running tests…" : "Scoring…") : "Submit for scoring"}
            </Button>
            {a.kind === "MULTIPLE_CHOICE" && (
              <span className="text-sm text-muted tabular-nums">
                {answered} of {attempt.questions.length} answered
              </span>
            )}
            <span className="text-xs text-muted">One submission per attempt.</span>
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
