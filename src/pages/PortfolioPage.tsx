import { ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { Badge } from "@/components/ui/badge";
import { projectsApi, PROJECT_PAGE_SIZE, type Portfolio, type PublicProject } from "@/features/projects/api";
import { ErrorNote, Loading, Pager, ProjectBody, ProjectCover } from "@/features/projects/components";
import { categoryLabel, formatDate, portfolioPath } from "@/features/projects/model";
import { ApiRequestError, describeApiError, type Page } from "@/lib/api/client";
import { useT } from "@/i18n";
import { rankTitle } from "@/i18n/content";

interface Loaded<T> {
  key: string;
  value: T | null;
  missing: boolean;
  error: string | null;
}

/** Loads public data. 404 means "not available", whatever the reason, so it gets its own flag. */
function track<T>(key: string, promise: Promise<T>, set: (next: Loaded<T>) => void, isActive: () => boolean) {
  promise
    .then((value) => isActive() && set({ key, value, missing: false, error: null }))
    .catch((e: unknown) => {
      if (!isActive()) return;
      if (e instanceof ApiRequestError && e.status === 404) set({ key, value: null, missing: true, error: null });
      else set({ key, value: null, missing: false, error: describeApiError(e) });
    });
}

const START = { key: "", value: null, missing: false, error: null };
/** The result for this request, or an empty one while it loads. */
const current = <T,>(loaded: Loaded<T>, key: string): Loaded<T> => (loaded.key === key ? loaded : { ...START, key });

function NotAvailable() {
  const t = useT();
  return (
    <main className="mx-auto grid w-full max-w-3xl justify-items-start gap-3 px-4 py-16 sm:px-6">
      <h1 className="font-display text-2xl font-semibold">{t("projects.portfolio.notAvailable")}</h1>
      <p className="text-sm text-muted">{t("projects.portfolio.notAvailableLead")}</p>
      <Link to="/" className="text-sm text-blue-200 underline underline-offset-4">
        {t("projects.portfolio.goToCity")}
      </Link>
    </main>
  );
}

function VerifiedMark({ project }: { project: PublicProject }) {
  const t = useT();
  if (!project.verified) return null;
  return (
    <Badge tone="success" className="justify-self-start" title={project.verifiedAt ? t("projects.portfolio.verifiedOn", { date: formatDate(project.verifiedAt) }) : undefined}>
      <ShieldCheck aria-hidden="true" className="size-3.5" /> {t("projects.portfolio.mentorVerified")}
    </Badge>
  );
}

function Initials({ name }: { name: string }) {
  const letters = name
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
  return (
    <span aria-hidden="true" className="grid size-16 place-items-center rounded-2xl border border-line-strong bg-surface-raised font-display text-2xl font-semibold">
      {letters}
    </span>
  );
}

/** Public portfolio: `/portfolio/:name`. Only public, published projects; no private data. */
export default function PortfolioPage() {
  const t = useT();
  const { name = "" } = useParams();
  const [page, setPage] = useState(1);
  const [profileState, setProfile] = useState<Loaded<Portfolio>>(START);
  const [projectsState, setProjects] = useState<Loaded<Page<PublicProject>>>(START);
  const profile = current(profileState, name);
  const projects = current(projectsState, `${name}:${page}`);

  useEffect(() => {
    let active = true;
    track(name, projectsApi.portfolio(name), setProfile, () => active);
    return () => {
      active = false;
    };
  }, [name]);

  useEffect(() => {
    let active = true;
    track(`${name}:${page}`, projectsApi.portfolioProjects(name, page), setProjects, () => active);
    return () => {
      active = false;
    };
  }, [name, page]);

  if (profile.missing) return <NotAvailable />;
  if (profile.error) return <main className="mx-auto w-full max-w-3xl px-4 py-8"><ErrorNote>{profile.error}</ErrorNote></main>;
  const p: Portfolio | null = profile.value;
  if (!p) return <Loading />;

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6">
        <header className="flex flex-wrap items-center gap-5">
          <Initials name={p.displayName} />
          <div className="grid gap-1">
            <h1 className="font-display text-3xl font-semibold tracking-wide break-words">{p.displayName}</h1>
            <p className="text-sm text-muted">
              {t("projects.portfolio.summary", { rank: rankTitle(t, p.rank), count: p.publicProjects })}
            </p>
            {p.headline && <p className="max-w-prose">{p.headline}</p>}
          </div>
        </header>

        <ErrorNote>{projects.error}</ErrorNote>
        {!projects.value && !projects.error && <Loading label={t("projects.loading")} />}
        {projects.value && (
          <section aria-label={t("projects.portfolio.projects")} className="grid gap-4">
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {projects.value.items.map((project) => (
                <li key={project.id}>
                  <Link to={`${portfolioPath(p.displayName)}/projects/${project.id}`} className="group grid overflow-hidden rounded-xl border border-line bg-surface-solid hover:border-line-strong">
                    <ProjectCover seed={project.id} category={project.category} className="h-28" />
                    <div className="grid gap-2 p-4">
                      <VerifiedMark project={project} />
                      <h2 className="font-medium group-hover:underline group-hover:underline-offset-4">{project.title}</h2>
                      <p className="line-clamp-3 text-sm text-muted">{project.shortDescription}</p>
                      <p className="text-xs text-muted">{project.technologies.slice(0, 5).map((t) => t.name).join(", ")}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <Pager page={page} total={projects.value.meta.total} pageSize={PROJECT_PAGE_SIZE} onPage={setPage} label={t("projects.portfolio.pages")} />
          </section>
        )}
      </div>
    </main>
  );
}

/** One public project: `/portfolio/:name/projects/:projectId`. */
export function PortfolioProjectPage() {
  const t = useT();
  const { name = "", projectId = "" } = useParams();
  const [projectState, setProject] = useState<Loaded<PublicProject>>(START);
  const project = current(projectState, `${name}:${projectId}`);

  useEffect(() => {
    let active = true;
    track(`${name}:${projectId}`, projectsApi.portfolioProject(name, projectId), setProject, () => active);
    return () => {
      active = false;
    };
  }, [name, projectId]);

  if (project.missing) return <NotAvailable />;
  if (project.error) return <main className="mx-auto w-full max-w-3xl px-4 py-8"><ErrorNote>{project.error}</ErrorNote></main>;
  const p = project.value;
  if (!p) return <Loading />;

  return (
    <main className="flex-1 overflow-y-auto">
      <ProjectCover seed={p.id} category={p.category} className="h-36 sm:h-44" />
      <article className="mx-auto grid max-w-3xl gap-6 px-4 py-8 sm:px-6">
        <header className="grid gap-2">
          <Link to={portfolioPath(name)} className="text-sm text-muted hover:text-foreground">
            {t("projects.portfolio.back", { name })}
          </Link>
          <div className="flex flex-wrap items-center gap-1.5">
            <VerifiedMark project={p} />
            {categoryLabel(p.category) && <Badge>{categoryLabel(p.category)}</Badge>}
          </div>
          <h1 className="font-display text-3xl font-semibold tracking-wide break-words">{p.title}</h1>
          <p className="text-muted">{p.shortDescription}</p>
          {p.publishedAt && <p className="text-xs text-muted">{t("projects.portfolio.publishedOn", { date: formatDate(p.publishedAt) })}</p>}
        </header>
        <ProjectBody content={p} />
        {p.verified && <p className="text-xs text-muted">{t("projects.portfolio.verifiedNote")}</p>}
      </article>
    </main>
  );
}
