import { Check, ExternalLink, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { skillsApi, type ReviewDecision, type ReviewDetail, type ReviewQueueItem, type VerificationStatus } from "@/features/skills/api";
import { describeApiError, type Page } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useI18n, useT } from "@/i18n";
import { assessmentTitle, levelName, levelRule, rankTitleFromName, skillName } from "@/i18n/content";

const TABS: ReadonlyArray<Exclude<VerificationStatus, "WITHDRAWN">> = ["PENDING_REVIEW", "APPROVED", "REJECTED"];

function Evidence({ detail }: { detail: ReviewDetail }) {
  const t = useT();
  const attempt = detail.attempt;
  const result = attempt?.result;
  return (
    <div className="grid gap-4">
      <div>
        <h3 className="text-sm font-medium">{t("mentor.evidence")}</h3>
        {detail.evidenceUrl ? (
          <a href={detail.evidenceUrl} target="_blank" rel="noopener noreferrer nofollow" className="mt-1 inline-flex items-center gap-1.5 break-all text-sm text-blue-200 underline underline-offset-4">
            {detail.evidenceUrl} <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
          </a>
        ) : (
          <p className="mt-1 text-sm text-muted">{t("mentor.noLink")}</p>
        )}
        {detail.evidenceNotes && <p className="mt-2 whitespace-pre-line rounded-lg border border-line bg-surface-raised px-3 py-2 text-sm">{detail.evidenceNotes}</p>}
      </div>
      {attempt && (
        <div>
          <h3 className="text-sm font-medium">
            {assessmentTitle(t, attempt.assessment.title, { skill: detail.skill })}: {attempt.score}% <span className="font-normal text-muted">{t("mentor.passAt", { score: attempt.assessment.passingScore })}</span>
          </h3>
          {attempt.submission?.code !== undefined && (
            <pre className="mt-2 max-h-96 overflow-auto rounded-lg border border-line bg-surface-raised p-3 font-mono text-[13px] leading-relaxed">{attempt.submission.code}</pre>
          )}
          {result && "tests" in result && (
            <p className="mt-2 text-sm text-muted">
              {t("mentor.testsPassed", { passed: result.tests.filter((test) => test.passed).length, total: result.tests.length, hidden: result.tests.filter((test) => test.hidden).length })}
            </p>
          )}
          {result && "questions" in result && (
            <ul className="mt-2 grid gap-1 text-sm">
              {result.questions.map((r) => (
                <li key={r.questionId} className="flex gap-2">
                  {r.correct ? <Check aria-label={t("mentor.correct")} className="mt-0.5 size-4 shrink-0 text-success" /> : <X aria-label={t("mentor.incorrect")} className="mt-0.5 size-4 shrink-0 text-danger" />}
                  {attempt.assessment.questions.find((q) => q.id === r.questionId)?.prompt}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function DecisionForm({ detail, onDecided }: { detail: ReviewDetail; onDecided: () => void }) {
  const t = useT();
  const level = levelName(t, detail.level, detail.levelName);
  const [message, setMessage] = useState<string | null>(null);
  const [sending, setSending] = useState<ReviewDecision | null>(null);

  async function decide(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const decision = submitter?.value === "REJECTED" ? "REJECTED" : "APPROVED";
    const feedback = String(new FormData(event.currentTarget).get("feedback") ?? "").trim();
    setSending(decision);
    setMessage(null);
    try {
      await skillsApi.decide(detail.id, { decision, feedback });
      onDecided();
    } catch (error) {
      setMessage(describeApiError(error));
    } finally {
      setSending(null);
    }
  }

  return (
    <form onSubmit={decide} className="grid gap-3 border-t border-line pt-4">
      <label htmlFor="feedback" className="text-sm font-medium">
        {t("mentor.feedbackFor", { who: detail.developer?.displayName ?? t("mentor.theDeveloper") })}
      </label>
      <textarea id="feedback" name="feedback" required minLength={10} maxLength={2000} rows={4} className="rounded-md border border-line bg-surface-raised px-3 py-2 text-sm" placeholder={t("mentor.feedbackPlaceholder")} />
      <p className="text-xs text-muted">{t("mentor.approvingNote", { level })}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" value="APPROVED" disabled={sending !== null}>
          <Check /> {sending === "APPROVED" ? t("mentor.approving") : t("mentor.approve", { level })}
        </Button>
        <Button type="submit" value="REJECTED" variant="secondary" disabled={sending !== null}>
          <X /> {sending === "REJECTED" ? t("mentor.returning") : t("mentor.returnWithFeedback")}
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

/** Mentor Review Dashboard (MENTOR, ADMIN): queue on the left, evidence and decision on the right. */
export default function MentorReviewsPage() {
  const { t, dateTime, locale } = useI18n();
  const [status, setStatus] = useState<VerificationStatus>("PENDING_REVIEW");
  const [page, setPage] = useState(1);
  const [queue, setQueue] = useState<Page<ReviewQueueItem> | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<ReviewDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    skillsApi
      .reviewQueue(status, page)
      .then((q) => {
        if (!active) return;
        setQueue(q);
        setError(null);
      })
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [status, page, reloadKey]);

  useEffect(() => {
    if (!selected) return;
    let active = true;
    skillsApi
      .review(selected)
      .then((d) => active && setDetail(d))
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [selected, reloadKey, locale]);

  const shown = detail && detail.id === selected ? detail : null;
  const pages = queue ? Math.max(1, Math.ceil(queue.meta.total / queue.meta.pageSize)) : 1;

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-wide">{t("mentor.title")}</h1>
            <p className="mt-1 text-sm text-muted">{t("mentor.lead")}</p>
          </div>
          <Link to="/mentor/project-reviews" className="text-sm text-muted hover:text-foreground">
            {t("mentor.projectReviews")}
          </Link>
        </header>
        {error && (
          <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
            {error}
          </p>
        )}

        <div role="tablist" aria-label={t("mentor.statusTabs")} className="flex gap-1.5">
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={status === tab}
              onClick={() => {
                setStatus(tab);
                setPage(1);
                setSelected(null);
              }}
              className={cn("rounded-md border px-3 py-1.5 text-sm", status === tab ? "border-primary bg-primary/15" : "border-line text-muted hover:border-line-strong hover:text-foreground")}
            >
              {t(`mentor.tabs.${tab}`)}
            </button>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <section aria-label={t("mentor.requests")} className="grid content-start gap-2">
            {queue && queue.items.length === 0 && <p className="rounded-xl border border-line bg-surface-solid p-5 text-sm text-muted">{t("mentor.nothing")}</p>}
            <ul className="grid gap-2">
              {queue?.items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(item.id)}
                    aria-current={selected === item.id ? "true" : undefined}
                    className={cn("grid w-full gap-1 rounded-xl border bg-surface-solid p-4 text-left text-sm", selected === item.id ? "border-primary" : "border-line hover:border-line-strong")}
                  >
                    <span className="font-medium">
                      {skillName(t, item.skill)}, {levelName(t, item.level, item.levelName)}
                    </span>
                    <span className="text-muted">
                      {t("mentor.scored", { developer: item.developer?.displayName ?? t("mentor.developer"), rank: item.developer ? rankTitleFromName(t, item.developer.rank.title) : "", score: item.attempt?.score ?? "–" })}
                    </span>
                    <time dateTime={item.createdAt} className="text-xs text-muted">
                      {dateTime(item.createdAt)}
                    </time>
                  </button>
                </li>
              ))}
            </ul>
            {pages > 1 && (
              <div className="flex items-center gap-2 text-sm">
                <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  {t("projects.previous")}
                </Button>
                <span className="text-muted tabular-nums">
                  {page} / {pages}
                </span>
                <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                  {t("projects.next")}
                </Button>
              </div>
            )}
          </section>

          <section aria-label={t("mentor.review")} className="rounded-xl border border-line bg-surface-solid p-5">
            {!selected && <p className="text-sm text-muted">{t("mentor.choose")}</p>}
            {selected && !shown && <p role="status" className="text-sm text-muted">{t("common.loading")}</p>}
            {shown && (
              <div className="grid gap-5">
                <div>
                  <p className="text-sm text-muted">{t("mentor.asksFor", { developer: shown.developer?.displayName ?? t("mentor.developer") })}</p>
                  <h2 className="font-display text-xl font-semibold tracking-wide">
                    {skillName(t, shown.skill)}, {levelName(t, shown.level, shown.levelName)}
                  </h2>
                  {shown.requirement && <p className="mt-1 text-sm text-foreground/85">{levelRule(t, shown.level, shown.requirement.description)}</p>}
                </div>
                <Evidence detail={shown} />
                {shown.reviews.length > 0 && (
                  <div>
                    <h3 className="text-sm font-medium">{t("mentor.history")}</h3>
                    <ul className="mt-1 grid gap-2">
                      {shown.reviews.map((r) => (
                        <li key={r.createdAt} className="rounded-lg border border-line px-3 py-2 text-sm">
                          <span className={r.decision === "APPROVED" ? "text-success" : "text-violet-200"}>{r.decision === "APPROVED" ? t("mentor.approved") : t("mentor.returned")}</span>{" "}
                          {t("mentor.byOn", { reviewer: r.reviewer, date: dateTime(r.createdAt) })}
                          <p className="mt-1 text-muted">{r.feedback}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {shown.status === "PENDING_REVIEW" ? (
                  <DecisionForm
                    detail={shown}
                    onDecided={() => {
                      setSelected(null);
                      setReloadKey((k) => k + 1);
                    }}
                  />
                ) : (
                  <p className="text-sm text-muted">{t("mentor.closed")}</p>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
