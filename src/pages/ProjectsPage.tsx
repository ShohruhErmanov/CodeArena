import { Plus, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { projectsApi, PROJECT_PAGE_SIZE, type Project, type ProjectStatus, type ProjectSummary } from "@/features/projects/api";
import { ErrorNote, Loading, Pager, ProjectCover, Tags, VerificationBadge } from "@/features/projects/components";
import { EVENT_LABEL, formatDate, formatDateTime, portfolioPath, STATUS_LABEL } from "@/features/projects/model";
import { useSessionStore } from "@/features/session/sessionStore";
import { describeApiError, type Page } from "@/lib/api/client";
import { cn } from "@/lib/utils";

const FILTERS: Array<{ value: ProjectStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "All" },
  { value: "DRAFT", label: "Drafts" },
  { value: "PUBLISHED", label: "Published" },
  { value: "ARCHIVED", label: "Archived" },
];

function useDebounced(value: string, ms: number) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

export function ProjectCard({ project }: { project: Project }) {
  return (
    <li>
      <Link to={`/projects/${project.id}`} className="group grid overflow-hidden rounded-xl border border-line bg-surface-solid hover:border-line-strong focus-visible:outline-2 focus-visible:outline-primary">
        <ProjectCover seed={project.id} category={project.category} className="h-24" />
        <div className="grid gap-2 p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={project.status === "PUBLISHED" ? "info" : "neutral"}>{STATUS_LABEL[project.status]}</Badge>
            {project.status !== "DRAFT" && <VerificationBadge state={project.verification.state} />}
            {project.visibility === "PUBLIC" && <Badge>Public</Badge>}
          </div>
          <h3 className="font-medium group-hover:underline group-hover:underline-offset-4">{project.title}</h3>
          <p className="line-clamp-2 text-sm text-muted">{project.shortDescription}</p>
          <Tags items={project.technologies.slice(0, 4)} label="Technologies" />
          <p className="text-xs text-muted">Updated {formatDate(project.updatedAt)}</p>
        </div>
      </Link>
    </li>
  );
}

function Counts({ summary }: { summary: ProjectSummary }) {
  const items = [
    { label: "Projects", value: summary.total },
    { label: "Drafts", value: summary.drafts },
    { label: "Published", value: summary.published },
    { label: "Waiting for review", value: summary.pendingReview },
    { label: "Verified", value: summary.verified },
  ];
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-5">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-line bg-surface-solid px-4 py-3">
          <dt className="text-xs text-muted">{item.label}</dt>
          <dd className="mt-0.5 font-display text-2xl font-semibold tabular-nums">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Projects dashboard: your projects with real counts, filters, search and recent activity. */
export default function ProjectsPage() {
  const displayName = useSessionStore((s) => s.user?.profile?.displayName);
  const [summary, setSummary] = useState<ProjectSummary | null>(null);
  const [listed, setListed] = useState<{ key: string; page: Page<Project> } | null>(null);
  const [status, setStatus] = useState<ProjectStatus | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const term = useDebounced(search, 300);
  const listKey = JSON.stringify([status, term, page, reloadKey]);
  const list = listed?.page ?? null;
  const loading = listed?.key !== listKey;

  useEffect(() => {
    let active = true;
    projectsApi
      .summary()
      .then((s) => active && setSummary(s))
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    let active = true;
    projectsApi
      .list({ status: status === "ALL" ? undefined : status, search: term, page })
      .then((l) => {
        if (!active) return;
        setListed({ key: listKey, page: l });
        setError(null);
      })
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [status, term, page, reloadKey, listKey]);

  const filtered = status !== "ALL" || term.trim() !== "";
  const noProjects = summary?.total === 0;

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-wide">Projects</h1>
            <p className="mt-1 max-w-prose text-sm text-muted">What you have built. Publish a project, link the skills it shows, and ask a mentor to verify it.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {displayName && summary && summary.published > 0 && (
              <Link to={portfolioPath(displayName)} className={buttonVariants({ variant: "secondary" })}>
                View portfolio
              </Link>
            )}
            <Link to="/projects/new" className={buttonVariants()}>
              <Plus aria-hidden="true" /> New project
            </Link>
          </div>
        </header>

        {error && (
          <div className="grid gap-2">
            <ErrorNote>{error}</ErrorNote>
            <div>
              <Button variant="secondary" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
                Try again
              </Button>
            </div>
          </div>
        )}

        {summary && <Counts summary={summary} />}

        {noProjects ? (
          <section className="grid justify-items-start gap-3 rounded-xl border border-dashed border-line-strong bg-surface-solid p-8">
            <h2 className="font-display text-xl font-semibold">Add your first project</h2>
            <p className="max-w-prose text-sm text-muted">
              Describe something you built, list its technologies and the skills it shows, and link the repository. It stays a private draft until you publish it.
            </p>
            <Link to="/projects/new" className={buttonVariants()}>
              <Plus aria-hidden="true" /> New project
            </Link>
          </section>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <section aria-label="Your projects" className="grid content-start gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <div role="tablist" aria-label="Project status" className="flex gap-1.5">
                  {FILTERS.map((f) => (
                    <button
                      key={f.value}
                      type="button"
                      role="tab"
                      aria-selected={status === f.value}
                      onClick={() => {
                        setStatus(f.value);
                        setPage(1);
                      }}
                      className={cn("rounded-md border px-3 py-1.5 text-sm", status === f.value ? "border-primary bg-primary/15" : "border-line text-muted hover:border-line-strong hover:text-foreground")}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <label className="relative ml-auto w-full sm:w-64">
                  <span className="sr-only">Search projects</span>
                  <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted" />
                  <input
                    type="search"
                    value={search}
                    maxLength={100}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                    placeholder="Search by title or summary"
                    className="h-9 w-full rounded-md border border-line bg-surface-raised pr-3 pl-8 text-sm"
                  />
                </label>
              </div>

              {loading && !list && !error && <Loading label="Loading projects…" />}
              {list && list.items.length === 0 && (
                <p className="rounded-xl border border-line bg-surface-solid p-5 text-sm text-muted">{filtered ? "No projects match these filters." : "No projects yet."}</p>
              )}
              {list && list.items.length > 0 && (
                <ul aria-busy={loading} className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-3", loading && "opacity-60")}>
                  {list.items.map((p) => (
                    <ProjectCard key={p.id} project={p} />
                  ))}
                </ul>
              )}
              {list && <Pager page={page} total={list.meta.total} pageSize={PROJECT_PAGE_SIZE} onPage={setPage} label="Project pages" />}
            </section>

            <aside aria-labelledby="recent-activity" className="grid content-start gap-3">
              <h2 id="recent-activity" className="text-sm font-medium">
                Recent activity
              </h2>
              {summary && summary.recentActivity.length === 0 && <p className="text-sm text-muted">Nothing yet.</p>}
              <ol className="grid gap-2">
                {summary?.recentActivity.map((e) => (
                  <li key={e.id} className="rounded-lg border border-line bg-surface-solid px-3 py-2 text-sm">
                    <Link to={`/projects/${e.project.id}`} className="font-medium hover:underline">
                      {e.project.title}
                    </Link>
                    <p className="text-muted">{EVENT_LABEL[e.eventType]}</p>
                    <time dateTime={e.createdAt} className="text-xs text-muted">
                      {formatDateTime(e.createdAt)}
                    </time>
                  </li>
                ))}
              </ol>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
