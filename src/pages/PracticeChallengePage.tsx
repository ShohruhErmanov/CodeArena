import { refreshWallet } from "@/features/economy/store";
import { ArrowLeft, CheckCircle2, Circle, Lock, Play, Send, Server, XCircle } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { practiceApi, type ChallengeDetail, type CheckResult, type QuizAnswers, type SubmissionOutcome, type SubmissionSummary } from "@/features/practice/api";
import { areaPath, CITY_PATH, isAreaTrack } from "@/features/practice/area/areas";
import { Emblem } from "@/features/practice/area/Emblem";
import { QuizForm } from "@/features/practice/backend/QuizForm";
import { useLastArea } from "@/features/practice/area/lastArea";
import { PracticeEditor } from "@/features/practice/editor/PracticeEditor";
import type { EditorFile, SourceFile } from "@/features/practice/editor/types";
import { buildPreviewDocument, DIFFICULTY_TONE, instructionBlocks, sourceProblem } from "@/features/practice/model";
import { ReactPreview } from "@/features/practice/react/ReactPreview";
import { ScriptPreview } from "@/features/practice/script/ScriptPreview";
import { SuccessDialog } from "@/features/practice/SuccessDialog";
import { ApiRequestError, describeApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { translate, useI18n, useT } from "@/i18n";
import "@/features/practice/area/area.css";

type LoadState = { kind: "loading" } | { kind: "ready"; challenge: ChallengeDetail } | { kind: "locked" } | { kind: "error"; message: string };

/** Short enough to feel live, long enough not to rebuild the preview on every keystroke. */
const PREVIEW_DEBOUNCE_MS = 350;
/** Half-typed JavaScript mostly fails, so a run waits for a longer pause. */
const SCRIPT_DEBOUNCE_MS = 900;

/** The server sends this many of the newest submissions. */
const HISTORY_LENGTH = 10;

const PREVIEW_WIDTHS = [
  { label: "full", width: null },
  { label: "tablet", width: 768 },
  { label: "phone", width: 375 },
] as const;

/** /practice/frontend/:code, /practice/backend/:code and /practice/express/:code: the workspace for one challenge. */
export default function PracticeChallengePage() {
  const { code = "" } = useParams();
  // A new code remounts the loader, so each challenge starts from its own loading state.
  return <ChallengeLoader key={code} code={code} />;
}

function ChallengeLoader({ code }: { code: string }) {
  const { t, locale } = useI18n();
  const [load, setLoad] = useState<LoadState>({ kind: "loading" });

  useEffect(() => {
    let active = true;
    practiceApi
      .challenge(code)
      .then((challenge) => active && setLoad({ kind: "ready", challenge }))
      .catch((e: unknown) => {
        if (!active) return;
        if (e instanceof ApiRequestError && e.code === "CHALLENGE_LOCKED") setLoad({ kind: "locked" });
        else setLoad({ kind: "error", message: describeApiError(e) });
      });
    return () => {
      active = false;
    };
    // Instructions and requirement labels come localized from the server. A reload keeps the
    // workspace mounted (same key), so code typed so far is not lost.
  }, [code, locale]);

  if (load.kind === "loading") {
    return (
      <main role="status" className="flex flex-1 items-center justify-center text-sm text-muted">
        {t("practice.loadingChallenge")}
      </main>
    );
  }
  if (load.kind !== "ready") {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
        {load.kind === "locked" ? (
          <p className="flex max-w-md items-center gap-2 text-sm">
            <Lock aria-hidden="true" className="size-4 text-muted" /> {t("practice.locked")}
          </p>
        ) : (
          <p role="alert" className="max-w-md rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
            {load.message}
          </p>
        )}
        <Link to={CITY_PATH} className={buttonVariants({ variant: "secondary", size: "sm" })}>
          <ArrowLeft /> {t("practice.area.toCity")}
        </Link>
      </main>
    );
  }
  return <Workspace key={load.challenge.code} challenge={load.challenge} />;
}

export function Workspace({ challenge }: { challenge: ChallengeDetail }) {
  const { t } = useI18n();
  const [html, setHtml] = useState((challenge.environment === "HTML_CSS" ? challenge.latestSubmission?.html : null) ?? challenge.starterHtml);
  const [css, setCss] = useState((challenge.environment === "HTML_CSS" ? challenge.latestSubmission?.css : null) ?? challenge.starterCss);
  const [js, setJs] = useState(challenge.latestSubmission?.js ?? challenge.starterJs);
  const [answers, setAnswers] = useState<QuizAnswers>(() => ({ ...(challenge.latestSubmission?.answers ?? {}) }));
  // What the preview shows: the code at the last pause or click, not at every keystroke.
  const [run, setRun] = useState(() => ({ id: 1, html, css, js }));
  const [previewWidth, setPreviewWidth] = useState<number | null>(null);
  const [history, setHistory] = useState<SubmissionSummary[]>(challenge.submissions);
  // The answer to the last check, for the code as it is now: never shown before a check or after an edit.
  const [outcome, setOutcome] = useState<SubmissionOutcome | null>(null);
  const [celebration, setCelebration] = useState<SubmissionOutcome | null>(null);
  const checkButton = useRef<HTMLButtonElement>(null);
  const [completed, setCompleted] = useState(challenge.state === "COMPLETED");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const blocks = useMemo(() => instructionBlocks(challenge.instructions), [challenge.instructions]);
  const { environment, lesson } = challenge;
  const { track } = lesson;
  // The city opens challenges directly, so this page remembers the technology too.
  useEffect(() => {
    if (isAreaTrack(track)) useLastArea.setState({ track });
  }, [track]);
  const quiz = environment === "QUIZ";
  // Node.js code runs only on the server: there is nothing to preview in the browser.
  const serverOnly = environment === "NODE" || quiz;
  const scripted = environment !== "HTML_CSS" && !quiz;
  const problem = sourceProblem(html, css, js);
  const questions = challenge.questions ?? [];

  const runPreview = useCallback(() => setRun((last) => ({ id: last.id + 1, html, css, js })), [html, css, js]);

  // Live preview: rebuilt shortly after the learner stops typing.
  useEffect(() => {
    if (serverOnly) return;
    if (run.html === html && run.css === css && run.js === js) return;
    const timer = setTimeout(runPreview, scripted ? SCRIPT_DEBOUNCE_MS : PREVIEW_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [html, css, js, run, runPreview, scripted, serverOnly]);

  const clearCheck = useCallback(() => {
    setOutcome(null);
    setError(null);
  }, []);

  const changeSource = useCallback(
    (file: SourceFile, value: string) => {
      ({ html: setHtml, css: setCss, js: setJs, jsx: setJs, node: setJs })[file](value);
      clearCheck();
    },
    [clearCheck],
  );

  const hasPage = environment === "JS_DOM" || environment === "REACT";
  // The page of a JavaScript or React challenge is given: only app.js or App.jsx is the learner's.
  const files: EditorFile[] = !scripted
    ? [{ file: "html", value: html }, { file: "css", value: css }]
    : [
        ...(hasPage ? [{ file: "html" as const, value: html, readOnly: true }] : []),
        ...(hasPage && css !== "" ? [{ file: "css" as const, value: css, readOnly: true }] : []),
        { file: environment === "REACT" ? "jsx" : environment === "NODE" ? "node" : "js", value: js },
      ];

  const changeAnswer = useCallback(
    (id: string, value: string) => {
      setAnswers((last) => ({ ...last, [id]: value }));
      clearCheck();
    },
    [clearCheck],
  );

  /** Grading: the only place that sends code to the server, called by the check button alone. */
  async function submit() {
    if (problem) return setError(problem);
    setSending(true);
    clearCheck();
    try {
      const next = await practiceApi.submit(challenge.code, quiz ? { html: "", css: "", answers } : scripted ? { html: "", css: "", js } : { html, css });
      setOutcome(next);
      const { submissionId: id, submittedAt: createdAt, passed, passedCount, totalCount } = next;
      setHistory((last) => [{ id, createdAt, passed, passedCount, totalCount }, ...last].slice(0, HISTORY_LENGTH));
      if (next.passed) {
        setCompleted(true);
        setCelebration(next);
        refreshWallet();
      }
      if (!serverOnly) runPreview();
    } catch (e) {
      setError(describeApiError(e));
    } finally {
      setSending(false);
    }
  }

  /** Back to the check button, so the learner can go on editing and check again. */
  const closeCelebration = useCallback(() => {
    setCelebration(null);
    checkButton.current?.focus({ preventScroll: true });
    checkButton.current?.scrollIntoView({ block: "center" });
  }, []);

  const { starterHtml, starterCss, starterJs } = challenge;
  const reset = useCallback(() => {
    if (!window.confirm(translate("practice.resetConfirm"))) return;
    setHtml(starterHtml);
    setCss(starterCss);
    setJs(starterJs);
    setAnswers({});
    clearCheck();
  }, [starterHtml, starterCss, starterJs, clearCheck]);

  return (
    <main data-track={lesson.track ?? undefined} className="area flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <aside className="grid content-start gap-5" aria-label={t("practice.challenge")}>
          <Link to={areaPath(lesson.track, lesson.number)} className="inline-flex w-fit items-center gap-1.5 text-sm text-muted hover:text-foreground">
            <ArrowLeft aria-hidden="true" className="size-4" />
            {lesson.track ? t("practice.area.building", { name: t(`practice.tracks.${lesson.track}`) }) : t("practice.area.toCity")}
          </Link>
          <header className="grid gap-2">
            <div className="area-accent flex items-center gap-3">
              <Emblem track={lesson.track} className="size-9 shrink-0" />
              <p className="text-sm">
                <span className="block font-display font-semibold">{t("practice.lesson", { number: lesson.number })}</span>
                {lesson.title && <span className="text-foreground/80">{lesson.title}</span>}
              </p>
            </div>
            <h1 className="font-display text-3xl leading-tight font-semibold">{challenge.title}</h1>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone={DIFFICULTY_TONE[challenge.difficulty]}>{t(`practice.difficulty.${challenge.difficulty}`)}</Badge>
              <span className="area-quest-xp text-base">{t("common.xp", { value: challenge.xpReward })}</span>
              <span className="text-muted">{t("practice.aboutMinutes", { count: challenge.estimatedMinutes })}</span>
              {completed && (
                <Badge tone="success">
                  <CheckCircle2 aria-hidden="true" className="size-3.5" /> {t("practice.state.COMPLETED")}
                </Badge>
              )}
              {challenge.kind && <Badge tone="info">{t(`practice.kinds.${challenge.kind}`)}</Badge>}
              {challenge.state === "LOCKED" && <Badge tone="warning">{t("practice.lockedPreview")}</Badge>}
            </div>
            <p className="text-sm text-foreground/85">{challenge.description}</p>
            <p className="text-sm">
              <span className="text-muted">{t("practice.goal")} </span>
              {challenge.learningObjective}
            </p>
          </header>

          <section aria-labelledby="instructions-heading" className="grid gap-2 rounded-xl border border-line bg-surface-solid p-4 text-sm">
            <h2 id="instructions-heading" className="font-medium">
              {t("practice.instructions")}
            </h2>
            {blocks.map((block, index) =>
              block.kind === "text" ? (
                <p key={index}>{block.text}</p>
              ) : (
                <ul key={index} className="grid list-disc gap-1 pl-5">
                  {block.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ),
            )}
          </section>

          {!quiz && <Requirements requirements={challenge.requirements} results={outcome?.results ?? null} />}

          {history.length > 0 && <History submissions={history} />}

          <p className="text-xs text-muted">{t("practice.xpOnce")}</p>
        </aside>

        <section aria-label={t(quiz ? "practice.quiz.title" : "practice.editor")} className="grid content-start gap-4">
          {quiz ? (
            <>
              <QuizForm questions={questions} answers={answers} results={outcome?.results ?? null} onChange={changeAnswer} />
              <p className="text-xs text-muted">{t("practice.quiz.note")}</p>
            </>
          ) : (
            <PracticeEditor files={files} onChange={changeSource} onReset={reset} />
          )}

          <div className="flex flex-wrap items-center gap-2">
            {!serverOnly && (
              <Button variant="secondary" onClick={runPreview}>
                <Play /> {t(scripted ? "practice.runCode" : "practice.runPreview")}
              </Button>
            )}
            <Button ref={checkButton} onClick={submit} disabled={sending || problem !== null}>
              <Send /> {sending ? t("practice.checking") : t("practice.submit")}
            </Button>
          </div>
          {quiz && questions.some((q) => !(answers[q.id] ?? "").trim()) && (
            <p className="text-sm text-muted">{t("practice.quiz.unanswered", { count: questions.filter((q) => !(answers[q.id] ?? "").trim()).length })}</p>
          )}
          {(error ?? problem) && (
            <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm">
              {error ?? problem}
            </p>
          )}
          {outcome && <Feedback outcome={outcome} />}
          {celebration && <SuccessDialog challenge={challenge} outcome={celebration} onClose={closeCelebration} />}

          {environment === "NODE" && (
            <section aria-labelledby="node-heading" className="grid gap-2 rounded-xl border border-line bg-surface-solid p-4 text-sm">
              <h2 id="node-heading" className="area-accent flex items-center gap-2 font-medium">
                <Server aria-hidden="true" className="size-4" /> {t("practice.node.title")}
              </h2>
              <p className="text-foreground/85">{t("practice.node.note")}</p>
            </section>
          )}

          {!serverOnly && (
            <div className="grid gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-medium">{t(environment === "JS_CONSOLE" ? "practice.result" : "practice.preview")}</h2>
                {environment !== "JS_CONSOLE" && (
                  <div role="group" aria-label={t("practice.previewWidth")} className="flex gap-1">
                    {PREVIEW_WIDTHS.map((option) => (
                      <button
                        key={option.label}
                        type="button"
                        aria-pressed={previewWidth === option.width}
                        onClick={() => setPreviewWidth(option.width)}
                        className={cn(
                          "rounded-md border px-2.5 py-1 text-xs",
                          previewWidth === option.width ? "border-primary bg-primary/15" : "border-line text-muted hover:text-foreground",
                        )}
                      >
                        {t(`practice.widths.${option.label}`)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {environment === "REACT" ? (
                <ReactPreview run={run} width={previewWidth} />
              ) : environment === "JS_CONSOLE" || environment === "JS_DOM" ? (
                <ScriptPreview environment={environment} run={run} width={previewWidth} />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-line bg-white">
                  {/* Empty sandbox: no scripts, forms, popups, navigation or same-origin access. */}
                  <iframe
                    title={t("practice.previewTitle")}
                    sandbox=""
                    srcDoc={buildPreviewDocument(run.html, run.css)}
                    className="mx-auto block h-[28rem] bg-white"
                    style={{ width: previewWidth === null ? "100%" : `${previewWidth}px` }}
                  />
                </div>
              )}
              <p className="text-xs text-muted">{t(scripted ? "practice.scriptNote" : "practice.previewNote")}</p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function Requirements({ requirements, results }: { requirements: ChallengeDetail["requirements"]; results: CheckResult[] | null }) {
  const t = useT();
  const byId = new Map((results ?? []).map((r) => [r.id, r]));
  return (
    <section aria-labelledby="requirements-heading" className="grid gap-2 rounded-xl border border-line bg-surface-solid p-4 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id="requirements-heading" className="font-medium">
          {t("practice.requirements")}
        </h2>
        {results && (
          <p className="area-accent tabular-nums">
            {t("practice.requirementsMet", { passed: results.filter((r) => r.passed).length, total: requirements.length })}
          </p>
        )}
      </div>
      <ul className="grid gap-2">
        {requirements.map((requirement) => {
          const result = byId.get(requirement.id);
          return (
            <li key={requirement.id} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
              {!result ? (
                <Circle aria-label={t("practice.notChecked")} className="mt-0.5 size-4 text-muted" />
              ) : result.passed ? (
                <CheckCircle2 aria-label={t("practice.passed")} className="mt-0.5 size-4 text-success" />
              ) : (
                <XCircle aria-label={t("practice.notPassed")} className="mt-0.5 size-4 text-danger" />
              )}
              <div>
                <p>{requirement.label}</p>
                {result && !result.passed && result.message && <p className="text-xs text-muted">{result.message}</p>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function History({ submissions }: { submissions: SubmissionSummary[] }) {
  const { t, dateTime } = useI18n();
  return (
    <section aria-labelledby="history-heading" className="grid gap-2 rounded-xl border border-line bg-surface-solid p-4 text-sm">
      <h2 id="history-heading" className="font-medium">
        {t("practice.history")}
      </h2>
      <ol className="grid gap-1.5">
        {submissions.map((submission) => (
          <li key={submission.id} className="flex items-center gap-2">
            {submission.passed ? (
              <CheckCircle2 aria-label={t("practice.passed")} className="size-4 shrink-0 text-success" />
            ) : (
              <XCircle aria-label={t("practice.notPassed")} className="size-4 shrink-0 text-danger" />
            )}
            <time dateTime={submission.createdAt} className="text-muted">
              {dateTime(submission.createdAt)}
            </time>
            <span className="ml-auto tabular-nums">
              {submission.passedCount} / {submission.totalCount}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Feedback({ outcome }: { outcome: SubmissionOutcome }) {
  const t = useT();
  const tone = outcome.passed ? "border-success/40 bg-success/10" : "border-accent/40 bg-accent/10";
  let message: string;
  if (!outcome.passed) message = t("practice.feedbackFailed", { passed: outcome.passedCount, total: outcome.totalCount });
  else if (outcome.firstCompletion) message = t("practice.feedbackFirst", { total: outcome.totalCount, xp: outcome.xpAwarded });
  else message = t("practice.feedbackAgain");
  return (
    <p role="status" className={cn("rounded-lg border px-3 py-2 text-sm", tone)}>
      {message}
      {outcome.totalXp !== null && outcome.passed && <span className="text-muted"> {t("practice.totalXp", { xp: outcome.totalXp })}</span>}
    </p>
  );
}
