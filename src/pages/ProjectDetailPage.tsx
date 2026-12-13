import { Archive, History, Pencil, RotateCcw, Send, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { projectsApi, type Project, type Submission } from "@/features/projects/api";
import { ErrorNote, Loading, ProjectBody, ProjectCover, ReviewResult, VerificationBadge } from "@/features/projects/components";
import { categoryLabel, formatDate, formatDateTime, portfolioPath, STATUS_LABEL, SUBMISSION_LABEL, VERIFICATION } from "@/features/projects/model";
import { useSessionStore } from "@/features/session/sessionStore";
import { describeApiError } from "@/lib/api/client";

type Pending = "archive" | "withdraw" | null;

/** Asks once more before an action the developer might regret. */
function Confirm({ text, action, busy, onConfirm, onCancel }: { text: string; action: string; busy: boolean; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div role="alertdialog" aria-label={action} className="grid gap-3 rounded-lg border border-accent/50 bg-accent/10 p-4 text-sm">
      <p>{text}</p>
      <div className="flex gap-2">
        <Button size="sm" onClick={onConfirm} disabled={busy}>
          {busy ? "Working…" : action}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel} disabled={busy}>
          Keep it
        </Button>
      </div>
    </div>
  );
}

export function ProjectActions({ project, onChange }: { project: Project; onChange: (p: Project) => void }) {
  const [pending, setPending] = useState<Pending>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const underReview = project.verification.state === "PENDING_REVIEW";

  async function run(action: () => Promise<Project>) {
    setBusy(true);
    setError(null);
    try {
      onChange(await action());
      setPending(null);
    } catch (e) {
      setError(describeApiError(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        {project.status !== "ARCHIVED" && (
          <Link to={`/projects/${project.id}/edit`} className={buttonVariants({ variant: "secondary" })}>
            <Pencil aria-hidden="true" /> {underReview ? "Change visibility" : "Edit"}
          </Link>
        )}
        {project.status === "DRAFT" && (
          <Button onClick={() => run(() => projectsApi.publish(project.id))} disabled={busy}>
            <Upload aria-hidden="true" /> Publish
          </Button>
        )}
        {project.status === "PUBLISHED" && project.verification.canSubmit && (
          <Link to={`/projects/${project.id}/submit`} className={buttonVariants()}>
            <Send aria-hidden="true" /> Submit for verification
          </Link>
        )}
        {underReview && project.latestSubmission && (
          <Button variant="secondary" onClick={() => setPending("withdraw")} disabled={busy}>
            Withdraw submission
          </Button>
        )}
        {project.status !== "ARCHIVED" && (
          <Button variant="ghost" onClick={() => setPending("archive")} disabled={busy}>
            <Archive aria-hidden="true" /> Archive
          </Button>
        )}
        {project.status === "ARCHIVED" && (
          <Button onClick={() => run(() => projectsApi.restore(project.id))} disabled={busy}>
            <RotateCcw aria-hidden="true" /> Restore
          </Button>
        )}
        <Link to={`/projects/${project.id}/history`} className={buttonVariants({ variant: "ghost" })}>
          <History aria-hidden="true" /> History
        </Link>
      </div>
      {pending === "archive" && (
        <Confirm
          action="Archive project"
          text={underReview ? "Archiving withdraws the submission a mentor is waiting to review, and hides the project from your portfolio. You can restore it later." : "Archived projects are hidden from your portfolio and cannot be edited until you restore them."}
          busy={busy}
          onConfirm={() => run(() => projectsApi.archive(project.id))}
          onCancel={() => setPending(null)}
        />
      )}
      {pending === "withdraw" && project.latestSubmission && (
        <Confirm
          action="Withdraw submission"
          text="The mentor will no longer see this submission. You can submit again afterwards."
          busy={busy}
          onConfirm={() => run(async () => {
            await projectsApi.withdraw(project.id, project.latestSubmission!.id);
            return projectsApi.get(project.id);
          })}
          onCancel={() => setPending(null)}
        />
      )}
      <ErrorNote>{error}</ErrorNote>
    </div>
  );
}

/** One project, as its owner sees it. */
export default function ProjectDetailPage() {
  const { id = "" } = useParams();
  const displayName = useSessionStore((s) => s.user?.profile?.displayName);
  const [project, setProject] = useState<Project | null>(null);
  const [submissions, setSubmissions] = useState<Submission[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([projectsApi.get(id), projectsApi.submissions(id)])
      .then(([p, s]) => {
        if (!active) return;
        setProject(p);
        setSubmissions(s);
      })
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [id]);

  function changed(next: Project) {
    setProject(next);
    projectsApi.submissions(next.id).then(setSubmissions, () => undefined);
  }

  if (error && !project) {
    return (
      <main className="mx-auto grid w-full max-w-3xl gap-4 px-4 py-8 sm:px-6">
        <ErrorNote>{error}</ErrorNote>
        <Link to="/projects" className="text-sm text-muted hover:text-foreground">
          Back to projects
        </Link>
      </main>
    );
  }
  if (!project) return <Loading />;

  const state = VERIFICATION[project.verification.state];
  const latestReview = submissions?.find((s) => s.review)?.review ?? null;
  const isPublic = project.visibility === "PUBLIC" && project.status === "PUBLISHED";

  return (
    <main className="flex-1 overflow-y-auto">
      <ProjectCover seed={project.id} category={project.category} className="h-36 sm:h-44" />
      <div className="mx-auto grid max-w-5xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <article className="grid content-start gap-6">
          <header className="grid gap-2">
            <Link to="/projects" className="text-sm text-muted hover:text-foreground">
              Back to projects
            </Link>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={project.status === "PUBLISHED" ? "info" : "neutral"}>{STATUS_LABEL[project.status]}</Badge>
              <Badge>{project.visibility === "PUBLIC" ? "Public" : "Private"}</Badge>
              {categoryLabel(project.category) && <Badge>{categoryLabel(project.category)}</Badge>}
            </div>
            <h1 className="font-display text-3xl font-semibold tracking-wide break-words">{project.title}</h1>
            <p className="text-muted">{project.shortDescription}</p>
          </header>
          <ProjectActions project={project} onChange={changed} />
          <ProjectBody content={project} />
        </article>

        <aside className="grid content-start gap-4">
          <section aria-labelledby="verification" className="grid gap-3 rounded-xl border border-line bg-surface-solid p-4">
            <h2 id="verification" className="text-sm font-medium">
              Mentor verification
            </h2>
            <VerificationBadge state={project.verification.state} />
            <p className="text-sm text-muted">{state.hint}</p>
            {!project.verification.canSubmit && project.verification.submitBlockedReason && project.status === "PUBLISHED" && project.verification.state !== "PENDING_REVIEW" && (
              <p className="text-xs text-muted">{project.verification.submitBlockedReason}</p>
            )}
            {project.latestSubmission && (
              <p className="text-xs text-muted">
                Submission {project.latestSubmission.number}: {SUBMISSION_LABEL[project.latestSubmission.status]}, {formatDateTime(project.latestSubmission.submittedAt)}
              </p>
            )}
            <p className="text-xs text-muted">Verification records a mentor's review. It does not award XP, REP or rank.</p>
          </section>

          {latestReview && (
            <section aria-labelledby="latest-feedback" className="grid gap-3 rounded-xl border border-line bg-surface-solid p-4">
              <h2 id="latest-feedback" className="text-sm font-medium">
                Latest mentor feedback
              </h2>
              <ReviewResult review={latestReview} />
            </section>
          )}

          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl border border-line bg-surface-solid p-4 text-sm">
            <dt className="text-muted">Version</dt>
            <dd>{project.revision}</dd>
            <dt className="text-muted">Created</dt>
            <dd>{formatDate(project.createdAt)}</dd>
            {project.publishedAt && (
              <>
                <dt className="text-muted">Published</dt>
                <dd>{formatDate(project.publishedAt)}</dd>
              </>
            )}
            <dt className="text-muted">Updated</dt>
            <dd>{formatDate(project.updatedAt)}</dd>
          </dl>
          {isPublic && displayName && (
            <Link to={`${portfolioPath(displayName)}/projects/${project.id}`} className="text-sm text-blue-200 underline underline-offset-4">
              See it on your public portfolio
            </Link>
          )}
        </aside>
      </div>
    </main>
  );
}
