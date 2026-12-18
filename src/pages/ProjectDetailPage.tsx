import { Archive, History, Pencil, RotateCcw, Send, Upload } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { projectsApi, type Project, type Submission } from "@/features/projects/api";
import { ErrorNote, Loading, ProjectBody, ProjectCover, ReviewResult, VerificationBadge } from "@/features/projects/components";
import { blockedReasonText, categoryLabel, formatDate, formatDateTime, portfolioPath, STATUS_LABEL, SUBMISSION_LABEL, VERIFICATION } from "@/features/projects/model";
import { useSessionStore } from "@/features/session/sessionStore";
import { describeApiError } from "@/lib/api/client";
import { useT } from "@/i18n";

type Pending = "archive" | "withdraw" | null;

/** Asks once more before an action the developer might regret. */
function Confirm({ text, action, busy, onConfirm, onCancel }: { text: string; action: string; busy: boolean; onConfirm: () => void; onCancel: () => void }) {
  const t = useT();
  return (
    <div role="alertdialog" aria-label={action} className="grid gap-3 rounded-lg border border-accent/50 bg-accent/10 p-4 text-sm">
      <p>{text}</p>
      <div className="flex gap-2">
        <Button size="sm" onClick={onConfirm} disabled={busy}>
          {busy ? t("projects.working") : action}
        </Button>
        <Button size="sm" variant="ghost" onClick={onCancel} disabled={busy}>
          {t("projects.keepIt")}
        </Button>
      </div>
    </div>
  );
}

export function ProjectActions({ project, onChange }: { project: Project; onChange: (p: Project) => void }) {
  const t = useT();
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
            <Pencil aria-hidden="true" /> {underReview ? t("projects.changeVisibility") : t("projects.edit")}
          </Link>
        )}
        {project.status === "DRAFT" && (
          <Button onClick={() => run(() => projectsApi.publish(project.id))} disabled={busy}>
            <Upload aria-hidden="true" /> {t("projects.publish")}
          </Button>
        )}
        {project.status === "PUBLISHED" && project.verification.canSubmit && (
          <Link to={`/projects/${project.id}/submit`} className={buttonVariants()}>
            <Send aria-hidden="true" /> {t("projects.submitForVerification")}
          </Link>
        )}
        {underReview && project.latestSubmission && (
          <Button variant="secondary" onClick={() => setPending("withdraw")} disabled={busy}>
            {t("projects.withdraw")}
          </Button>
        )}
        {project.status !== "ARCHIVED" && (
          <Button variant="ghost" onClick={() => setPending("archive")} disabled={busy}>
            <Archive aria-hidden="true" /> {t("projects.archive")}
          </Button>
        )}
        {project.status === "ARCHIVED" && (
          <Button onClick={() => run(() => projectsApi.restore(project.id))} disabled={busy}>
            <RotateCcw aria-hidden="true" /> {t("projects.restore")}
          </Button>
        )}
        <Link to={`/projects/${project.id}/history`} className={buttonVariants({ variant: "ghost" })}>
          <History aria-hidden="true" /> {t("projects.history")}
        </Link>
      </div>
      {pending === "archive" && (
        <Confirm
          action={t("projects.archiveProject")}
          text={underReview ? t("projects.archiveUnderReview") : t("projects.archiveText")}
          busy={busy}
          onConfirm={() => run(() => projectsApi.archive(project.id))}
          onCancel={() => setPending(null)}
        />
      )}
      {pending === "withdraw" && project.latestSubmission && (
        <Confirm
          action={t("projects.withdraw")}
          text={t("projects.withdrawText")}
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
  const t = useT();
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
          {t("projects.backToProjects")}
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
              {t("projects.backToProjects")}
            </Link>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone={project.status === "PUBLISHED" ? "info" : "neutral"}>{STATUS_LABEL[project.status]}</Badge>
              <Badge>{project.visibility === "PUBLIC" ? t("projects.public") : t("projects.private")}</Badge>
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
              {t("projects.mentorVerification")}
            </h2>
            <VerificationBadge state={project.verification.state} />
            <p className="text-sm text-muted">{state.hint}</p>
            {!project.verification.canSubmit && project.verification.submitBlockedReason && project.status === "PUBLISHED" && project.verification.state !== "PENDING_REVIEW" && (
              <p className="text-xs text-muted">{blockedReasonText(project.verification.submitBlockedReason)}</p>
            )}
            {project.latestSubmission && (
              <p className="text-xs text-muted">
                {t("projects.submissionLine", { n: project.latestSubmission.number, status: SUBMISSION_LABEL[project.latestSubmission.status], date: formatDateTime(project.latestSubmission.submittedAt) })}
              </p>
            )}
            <p className="text-xs text-muted">{t("projects.noRewards")}</p>
          </section>

          {latestReview && (
            <section aria-labelledby="latest-feedback" className="grid gap-3 rounded-xl border border-line bg-surface-solid p-4">
              <h2 id="latest-feedback" className="text-sm font-medium">
                {t("projects.latestFeedback")}
              </h2>
              <ReviewResult review={latestReview} />
            </section>
          )}

          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 rounded-xl border border-line bg-surface-solid p-4 text-sm">
            <dt className="text-muted">{t("projects.version")}</dt>
            <dd>{project.revision}</dd>
            <dt className="text-muted">{t("projects.created")}</dt>
            <dd>{formatDate(project.createdAt)}</dd>
            {project.publishedAt && (
              <>
                <dt className="text-muted">{t("projects.published")}</dt>
                <dd>{formatDate(project.publishedAt)}</dd>
              </>
            )}
            <dt className="text-muted">{t("projects.updatedLabel")}</dt>
            <dd>{formatDate(project.updatedAt)}</dd>
          </dl>
          {isPublic && displayName && (
            <Link to={`${portfolioPath(displayName)}/projects/${project.id}`} className="text-sm text-blue-200 underline underline-offset-4">
              {t("projects.seeOnPortfolio")}
            </Link>
          )}
        </aside>
      </div>
    </main>
  );
}
