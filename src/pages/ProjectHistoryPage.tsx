import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { Badge } from "@/components/ui/badge";
import { projectsApi, type Project, type ProjectEvent, type Submission } from "@/features/projects/api";
import { ErrorNote, Loading, Pager, ProjectBody, ReviewResult } from "@/features/projects/components";
import { EVENT_LABEL, eventNoteText, formatDateTime, SUBMISSION_LABEL } from "@/features/projects/model";
import { describeApiError, type Page } from "@/lib/api/client";
import { useT } from "@/i18n";

const SUBMISSION_TONE = { PENDING_REVIEW: "info", APPROVED: "success", CHANGES_REQUESTED: "warning", REJECTED: "danger", WITHDRAWN: "neutral" } as const;

/** Every change and every submission of one project, newest first. Nothing here can be edited. */
export default function ProjectHistoryPage() {
  const t = useT();
  const { id = "" } = useParams();
  const [project, setProject] = useState<Project | null>(null);
  const [events, setEvents] = useState<Page<ProjectEvent> | null>(null);
  const [submissions, setSubmissions] = useState<Submission[] | null>(null);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<string | null>(null);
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

  useEffect(() => {
    let active = true;
    projectsApi
      .history(id, page)
      .then((h) => active && setEvents(h))
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [id, page]);

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 sm:px-6">
        <header>
          <Link to={`/projects/${id}`} className="text-sm text-muted hover:text-foreground">
            {t("projects.backToProject")}
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-wide">{t("projects.historyTitle")}{project ? `: ${project.title}` : ""}</h1>
        </header>
        <ErrorNote>{error}</ErrorNote>
        {!error && (!events || !submissions) && <Loading />}

        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          {submissions && (
            <section aria-labelledby="submissions" className="grid content-start gap-3">
              <h2 id="submissions" className="text-sm font-medium">
                {t("projects.submissions")}
              </h2>
              {submissions.length === 0 && <p className="text-sm text-muted">{t("projects.notSubmitted")}</p>}
              <ol className="grid gap-3">
                {submissions.map((s) => (
                  <li key={s.id} className="grid gap-3 rounded-xl border border-line bg-surface-solid p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{t("projects.submissionN", { n: s.number })}</span>
                      <Badge tone={SUBMISSION_TONE[s.status]}>{SUBMISSION_LABEL[s.status]}</Badge>
                    </div>
                    <p className="text-xs text-muted">
                      {t("projects.versionSubmitted", { revision: s.revision, date: formatDateTime(s.submittedAt) })}
                      {s.decidedAt ? t("projects.closed", { date: formatDateTime(s.decidedAt) }) : ""}
                    </p>
                    {s.review && <ReviewResult review={s.review} />}
                    <button type="button" aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)} className="justify-self-start text-sm text-blue-200 underline underline-offset-4">
                      {open === s.id ? t("projects.hideContent") : t("projects.showContent")}
                    </button>
                    {open === s.id && (
                      <div className="grid gap-2 border-t border-line pt-3">
                        <p className="font-medium">{s.snapshot.title}</p>
                        <p className="text-sm text-muted">{s.snapshot.shortDescription}</p>
                        <ProjectBody content={s.snapshot} />
                      </div>
                    )}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {events && (
            <section aria-labelledby="timeline" className="grid content-start gap-3">
              <h2 id="timeline" className="text-sm font-medium">
                {t("projects.timeline")}
              </h2>
              <ol className="grid gap-2 border-l border-line pl-4">
                {events.items.map((e) => (
                  <li key={e.id} className="grid gap-0.5 text-sm">
                    <span>
                      {EVENT_LABEL[e.eventType]} <span className="text-muted">{t("projects.byActor", { actor: e.actor })}</span>
                    </span>
                    {e.note && <span className="text-muted">{eventNoteText(e.note)}</span>}
                    <time dateTime={e.createdAt} className="text-xs text-muted">
                      {formatDateTime(e.createdAt)}
                    </time>
                  </li>
                ))}
              </ol>
              <Pager page={page} total={events.meta.total} pageSize={events.meta.pageSize} onPage={setPage} label={t("projects.historyPages")} />
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
