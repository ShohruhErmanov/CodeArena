import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { projectsApi, type QueueItem, type ReviewDecision, type ReviewDetail, type SubmissionStatus } from "@/features/projects/api";
import { ErrorNote, Loading, Pager, ProjectBody, ReviewResult, Tags } from "@/features/projects/components";
import { DECISION_LABEL, EMPTY_REVIEW, formatDateTime, LIMITS, RATING_LABEL, RATINGS, reviewProblems, SUBMISSION_LABEL, type ReviewDraft } from "@/features/projects/model";
import { describeApiError, type Page } from "@/lib/api/client";
import { cn } from "@/lib/utils";

const TABS: Array<{ status: SubmissionStatus; label: string }> = [
  { status: "PENDING_REVIEW", label: "Waiting" },
  { status: "APPROVED", label: "Verified" },
  { status: "CHANGES_REQUESTED", label: "Changes requested" },
  { status: "REJECTED", label: "Not verified" },
];

const DECISIONS: Array<{ value: ReviewDecision; hint: string }> = [
  { value: "APPROVED", hint: "The project shows what it claims. The developer's portfolio shows it as verified." },
  { value: "CHANGES_REQUESTED", hint: "Close, but something is missing. The developer can update it and submit again." },
  { value: "REJECTED", hint: "It cannot be verified, for example copied work. Final for this project." },
];

export function ReviewForm({ detail, onDecided }: { detail: ReviewDetail; onDecided: () => void }) {
  const [draft, setDraft] = useState<ReviewDraft>(EMPTY_REVIEW);
  const [checked, setChecked] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const codes = detail.criteria.map((c) => c.code);
  const problems = reviewProblems(draft, codes);
  const who = detail.developer?.displayName ?? "the developer";

  function review(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    if (problems.length === 0) setConfirming(true);
  }

  async function send() {
    if (!draft.decision) return;
    setSending(true);
    setError(null);
    try {
      await projectsApi.decide(detail.id, {
        decision: draft.decision,
        feedback: draft.feedback.trim(),
        criteria: codes.map((criterion) => ({ criterion, rating: draft.ratings[criterion]!, ...(draft.notes[criterion]?.trim() ? { note: draft.notes[criterion]!.trim() } : {}) })),
      });
      onDecided();
    } catch (e) {
      setError(describeApiError(e));
      setConfirming(false);
    } finally {
      setSending(false);
    }
  }

  return (
    <form noValidate onSubmit={review} className="grid gap-5 border-t border-line pt-5">
      <fieldset className="grid gap-2" disabled={confirming}>
        <legend className="text-sm font-medium">Criteria</legend>
        <div className="grid gap-3">
          {detail.criteria.map((c) => (
            <div key={c.code} className="grid gap-2 rounded-lg border border-line p-3 sm:grid-cols-[minmax(0,1fr)_auto]">
              <span className="text-sm" id={`criterion-${c.code}`}>
                {c.name}
              </span>
              <div role="radiogroup" aria-labelledby={`criterion-${c.code}`} className="flex flex-wrap gap-1">
                {RATINGS.map((r) => (
                  <label key={r} className={cn("cursor-pointer rounded-md border px-2 py-1 text-xs has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary", draft.ratings[c.code] === r ? "border-primary bg-primary/15" : "border-line text-muted")}>
                    <input type="radio" className="sr-only" name={`rating-${c.code}`} value={r} checked={draft.ratings[c.code] === r} onChange={() => setDraft((d) => ({ ...d, ratings: { ...d.ratings, [c.code]: r } }))} />
                    {RATING_LABEL[r]}
                  </label>
                ))}
              </div>
              <input
                aria-label={`Note on ${c.name} (optional)`}
                value={draft.notes[c.code] ?? ""}
                maxLength={LIMITS.noteMax}
                onChange={(e) => setDraft((d) => ({ ...d, notes: { ...d.notes, [c.code]: e.target.value } }))}
                placeholder="Optional note"
                className="rounded-md border border-line bg-surface-raised px-2 py-1 text-sm sm:col-span-2"
              />
            </div>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-2" disabled={confirming}>
        <legend className="text-sm font-medium">Decision</legend>
        {DECISIONS.map((d) => (
          <label key={d.value} className="flex items-start gap-2 text-sm">
            <input type="radio" name="decision" value={d.value} checked={draft.decision === d.value} onChange={() => setDraft((x) => ({ ...x, decision: d.value }))} className="mt-1" />
            <span>
              {DECISION_LABEL[d.value]}
              <span className="block text-xs text-muted">{d.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="grid gap-1.5">
        <label htmlFor="project-feedback" className="text-sm font-medium">
          Feedback for {who}
        </label>
        <textarea
          id="project-feedback"
          rows={5}
          maxLength={LIMITS.feedbackMax}
          disabled={confirming}
          value={draft.feedback}
          onChange={(e) => setDraft((d) => ({ ...d, feedback: e.target.value }))}
          placeholder="What works, and what to change. Required unless you verify the project."
          className="rounded-md border border-line bg-surface-raised px-3 py-2 text-sm"
        />
      </div>

      {checked && problems.length > 0 && (
        <ul role="alert" className="grid gap-1 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      <ErrorNote>{error}</ErrorNote>

      {confirming && draft.decision ? (
        <div role="alertdialog" aria-label="Confirm decision" className="grid gap-3 rounded-lg border border-accent/50 bg-accent/10 p-4 text-sm">
          <p>
            <span className="font-medium">{DECISION_LABEL[draft.decision]}</span> for submission {detail.number} of “{detail.snapshot.title}”. Decisions and feedback are permanent and audited; they award no XP, REP or rank.
          </p>
          <div className="flex gap-2">
            <Button onClick={send} disabled={sending}>
              {sending ? "Sending…" : "Confirm decision"}
            </Button>
            <Button variant="ghost" onClick={() => setConfirming(false)} disabled={sending}>
              Back to the review
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <Button type="submit">Review decision</Button>
        </div>
      )}
    </form>
  );
}

/** Mentor project verification (MENTOR, ADMIN): queue, frozen submission, structured review. */
export default function MentorProjectReviewsPage() {
  const [status, setStatus] = useState<SubmissionStatus>("PENDING_REVIEW");
  const [page, setPage] = useState(1);
  const [queue, setQueue] = useState<Page<QueueItem> | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [detail, setDetail] = useState<ReviewDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    projectsApi
      .reviewQueue(status, page)
      .then((q) => {
        if (!active) return;
        // A decision can empty the last page: step back instead of showing an empty queue.
        const last = Math.max(1, Math.ceil(q.meta.total / q.meta.pageSize));
        if (q.items.length === 0 && page > last) {
          setPage(last);
          return;
        }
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
    projectsApi
      .reviewDetail(selected)
      .then((d) => active && setDetail(d))
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [selected, reloadKey]);

  const shown = detail && detail.id === selected ? detail : null;
  const earlier = shown?.history.filter((h) => h.id !== shown.id) ?? [];

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-wide">Project reviews</h1>
            <p className="mt-1 max-w-prose text-sm text-muted">Projects developers submitted for verification, oldest first. Your own projects go to another mentor.</p>
          </div>
          <Link to="/mentor/reviews" className="text-sm text-muted hover:text-foreground">
            Skill reviews
          </Link>
        </header>
        <ErrorNote>{error}</ErrorNote>
        {notice && (
          <p role="status" className="rounded-lg border border-success/40 bg-success/10 px-4 py-3 text-sm">
            {notice}
          </p>
        )}

        <div role="tablist" aria-label="Submission status" className="flex flex-wrap gap-1.5">
          {TABS.map((tab) => (
            <button
              key={tab.status}
              type="button"
              role="tab"
              aria-selected={status === tab.status}
              onClick={() => {
                setStatus(tab.status);
                setPage(1);
                setSelected(null);
                setNotice(null);
              }}
              className={cn("rounded-md border px-3 py-1.5 text-sm", status === tab.status ? "border-primary bg-primary/15" : "border-line text-muted hover:border-line-strong hover:text-foreground")}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)]">
          <section aria-label="Submissions" className="grid content-start gap-2">
            {!queue && !error && <Loading />}
            {queue && queue.items.length === 0 && <p className="rounded-xl border border-line bg-surface-solid p-5 text-sm text-muted">{status === "PENDING_REVIEW" ? "No projects are waiting for review." : "Nothing here yet."}</p>}
            <ul className="grid gap-2">
              {queue?.items.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(item.id);
                      setNotice(null);
                    }}
                    aria-current={selected === item.id ? "true" : undefined}
                    className={cn("grid w-full gap-1.5 rounded-xl border bg-surface-solid p-4 text-left text-sm", selected === item.id ? "border-primary" : "border-line hover:border-line-strong")}
                  >
                    <span className="font-medium break-words">{item.title}</span>
                    <span className="text-muted">
                      {item.developer?.displayName ?? "Developer"} ({item.developer?.rank.title}), submission {item.number}
                    </span>
                    <Tags items={item.technologies.slice(0, 4)} label="Technologies" />
                    <time dateTime={item.submittedAt} className="text-xs text-muted">
                      {formatDateTime(item.submittedAt)}
                    </time>
                  </button>
                </li>
              ))}
            </ul>
            {queue && <Pager page={page} total={queue.meta.total} pageSize={queue.meta.pageSize} onPage={setPage} label="Submission pages" />}
          </section>

          <section aria-label="Submission" className="grid content-start gap-5 rounded-xl border border-line bg-surface-solid p-5">
            {!selected && <p className="text-sm text-muted">Choose a submission to review it.</p>}
            {selected && !shown && <Loading />}
            {shown && (
              <>
                <header className="grid gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-2xl font-semibold break-words">{shown.snapshot.title}</h2>
                    <Badge>{SUBMISSION_LABEL[shown.status]}</Badge>
                  </div>
                  <p className="text-sm text-muted">{shown.snapshot.shortDescription}</p>
                  <p className="text-xs text-muted">
                    {shown.developer?.displayName ?? "Developer"} ({shown.developer?.rank.title}), submission {shown.number}, {formatDateTime(shown.submittedAt)}
                  </p>
                </header>
                <ProjectBody content={shown.snapshot} />
                <p className="text-xs text-muted">Links open in your browser. CodeArena does not fetch or run them; check them as you would any unknown link.</p>
                {earlier.length > 0 && (
                  <details className="rounded-lg border border-line p-3 text-sm">
                    <summary className="cursor-pointer">Earlier submissions ({earlier.length})</summary>
                    <ol className="mt-3 grid gap-4">
                      {earlier.map((h) => (
                        <li key={h.id} className="grid gap-2">
                          <p className="text-xs text-muted">
                            Submission {h.number}: {SUBMISSION_LABEL[h.status]}, {formatDateTime(h.submittedAt)}
                          </p>
                          {h.review && <ReviewResult review={h.review} />}
                        </li>
                      ))}
                    </ol>
                  </details>
                )}
                {shown.status === "PENDING_REVIEW" ? (
                  <ReviewForm
                    key={shown.id}
                    detail={shown}
                    onDecided={() => {
                      setNotice(`Decision recorded for “${shown.snapshot.title}”.`);
                      setSelected(null);
                      setReloadKey((k) => k + 1);
                    }}
                  />
                ) : (
                  shown.history.find((h) => h.id === shown.id)?.review && <ReviewResult review={shown.history.find((h) => h.id === shown.id)!.review!} />
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
