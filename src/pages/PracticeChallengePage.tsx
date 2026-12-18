import { ArrowLeft, CheckCircle2, Circle, Lock, Play, Send, XCircle } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { practiceApi, type ChallengeDetail, type CheckResult, type SubmissionOutcome } from "@/features/practice/api";
import { PracticeEditor } from "@/features/practice/editor/PracticeEditor";
import type { SourceFile } from "@/features/practice/editor/types";
import { buildPreviewDocument, DIFFICULTY_TONE, instructionBlocks, sourceProblem } from "@/features/practice/model";
import { ApiRequestError, describeApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { translate, useI18n, useT } from "@/i18n";

type LoadState = { kind: "loading" } | { kind: "ready"; challenge: ChallengeDetail } | { kind: "locked" } | { kind: "error"; message: string };

/** Short enough to feel live, long enough not to rebuild the preview on every keystroke. */
const PREVIEW_DEBOUNCE_MS = 350;

const PREVIEW_WIDTHS = [
  { label: "full", width: null },
  { label: "tablet", width: 768 },
  { label: "phone", width: 375 },
] as const;

/** /practice/frontend/:code: the coding workspace for one challenge. */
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
        <Link to="/practice/frontend" className={buttonVariants({ variant: "secondary", size: "sm" })}>
          <ArrowLeft /> {t("practice.allChallenges")}
        </Link>
      </main>
    );
  }
  return <Workspace key={load.challenge.code} challenge={load.challenge} />;
}

export function Workspace({ challenge }: { challenge: ChallengeDetail }) {
  const { t } = useI18n();
  const [html, setHtml] = useState(challenge.latestSubmission?.html ?? challenge.starterHtml);
  const [css, setCss] = useState(challenge.latestSubmission?.css ?? challenge.starterCss);
  const [preview, setPreview] = useState(() => buildPreviewDocument(html, css));
  const [previewWidth, setPreviewWidth] = useState<number | null>(null);
  const [results, setResults] = useState<CheckResult[] | null>(challenge.latestSubmission?.results ?? null);
  const [outcome, setOutcome] = useState<SubmissionOutcome | null>(null);
  const [completed, setCompleted] = useState(challenge.state === "COMPLETED");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const blocks = useMemo(() => instructionBlocks(challenge.instructions), [challenge.instructions]);
  const problem = sourceProblem(html, css);

  // Live preview: rebuilt shortly after the learner stops typing.
  useEffect(() => {
    const timer = setTimeout(() => setPreview(buildPreviewDocument(html, css)), PREVIEW_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [html, css]);

  const changeSource = useCallback((file: SourceFile, value: string) => (file === "html" ? setHtml(value) : setCss(value)), []);

  async function submit() {
    if (problem) return setError(problem);
    setSending(true);
    setError(null);
    try {
      const next = await practiceApi.submit(challenge.code, { html, css });
      setOutcome(next);
      setResults(next.results);
      if (next.passed) setCompleted(true);
      setPreview(buildPreviewDocument(html, css));
    } catch (e) {
      setError(describeApiError(e));
    } finally {
      setSending(false);
    }
  }

  const { starterHtml, starterCss } = challenge;
  const reset = useCallback(() => {
    if (!window.confirm(translate("practice.resetConfirm"))) return;
    setHtml(starterHtml);
    setCss(starterCss);
  }, [starterHtml, starterCss]);

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <aside className="grid content-start gap-5" aria-label={t("practice.challenge")}>
          <Link to="/practice/frontend" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
            <ArrowLeft aria-hidden="true" className="size-4" /> {t("practice.allChallenges")}
          </Link>
          <header className="grid gap-2">
            <p className="text-sm text-muted">
              {t("practice.lesson", { number: challenge.lesson.number })}
              {challenge.lesson.title ? ` · ${challenge.lesson.title}` : ""}
            </p>
            <h1 className="font-display text-2xl font-semibold tracking-wide">{challenge.title}</h1>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone={DIFFICULTY_TONE[challenge.difficulty]}>{t(`practice.difficulty.${challenge.difficulty}`)}</Badge>
              <span>{t("common.xp", { value: challenge.xpReward })}</span>
              <span className="text-muted">{t("practice.aboutMinutes", { count: challenge.estimatedMinutes })}</span>
              {completed && (
                <Badge tone="success">
                  <CheckCircle2 aria-hidden="true" className="size-3.5" /> {t("practice.state.COMPLETED")}
                </Badge>
              )}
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

          <Requirements requirements={challenge.requirements} results={results} />

          <p className="text-xs text-muted">{t("practice.xpOnce")}</p>
        </aside>

        <section aria-label={t("practice.editor")} className="grid content-start gap-4">
          <PracticeEditor html={html} css={css} onChange={changeSource} onReset={reset} />

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => setPreview(buildPreviewDocument(html, css))}>
              <Play /> {t("practice.runPreview")}
            </Button>
            <Button onClick={submit} disabled={sending || problem !== null}>
              <Send /> {sending ? t("practice.checking") : t("practice.submit")}
            </Button>
          </div>
          {(error ?? problem) && (
            <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm">
              {error ?? problem}
            </p>
          )}
          {outcome && <Feedback outcome={outcome} />}

          <div className="grid gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-medium">{t("practice.preview")}</h2>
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
            </div>
            <div className="overflow-x-auto rounded-xl border border-line bg-white">
              {/* Empty sandbox: no scripts, forms, popups, navigation or same-origin access. */}
              <iframe
                title={t("practice.previewTitle")}
                sandbox=""
                srcDoc={preview}
                className="mx-auto block h-[28rem] bg-white"
                style={{ width: previewWidth === null ? "100%" : `${previewWidth}px` }}
              />
            </div>
            <p className="text-xs text-muted">{t("practice.previewNote")}</p>
          </div>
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
      <h2 id="requirements-heading" className="font-medium">
        {t("practice.requirements")}
      </h2>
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
