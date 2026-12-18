import { X } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { projectsApi, type Project, type Tag } from "@/features/projects/api";
import { ErrorNote, Loading } from "@/features/projects/components";
import { CATEGORIES, changedInput, EMPTY_FORM, formProblems, LIMITS, toForm, toInput, type FormValues } from "@/features/projects/model";
import { skillsApi, type CategoryTree } from "@/features/skills/api";
import { ApiRequestError, describeApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n";
import { categoryName, skillName } from "@/i18n/content";

const input = "w-full rounded-md border border-line bg-surface-raised px-3 py-2 text-sm aria-[invalid=true]:border-danger";

function Field({ id, label, hint, problem, count, children }: { id: string; label: string; hint?: string; problem?: string; count?: string; children: ReactNode }) {
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {count && <span className="text-xs text-muted tabular-nums">{count}</span>}
      </div>
      {children}
      {hint && !problem && (
        <p id={`${id}-hint`} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {problem && (
        <p id={`${id}-problem`} className="text-xs text-danger">
          {problem}
        </p>
      )}
    </div>
  );
}

/** Pick tags from a fixed list. Selected tags show first, in the order chosen. */
function TagPicker({ id, label, options, groups, value, max, disabled, problem, onChange }: {
  id: string;
  label: string;
  options?: Tag[];
  groups?: Array<{ name: string; items: Tag[] }>;
  value: string[];
  max: number;
  disabled: boolean;
  problem?: string;
  onChange: (codes: string[]) => void;
}) {
  const t = useT();
  const [filter, setFilter] = useState("");
  const all = useMemo(() => options ?? groups?.flatMap((g) => g.items) ?? [], [options, groups]);
  const byCode = useMemo(() => new Map(all.map((t) => [t.code, t])), [all]);
  const match = (t: Tag) => filter.trim() === "" || t.name.toLowerCase().includes(filter.trim().toLowerCase());
  const toggle = (code: string) => onChange(value.includes(code) ? value.filter((c) => c !== code) : [...value, code]);
  const full = value.length >= max;
  const chip = (t: Tag) => {
    const on = value.includes(t.code);
    return (
      <button
        key={t.code}
        type="button"
        aria-pressed={on}
        disabled={disabled || (!on && full)}
        onClick={() => toggle(t.code)}
        className={cn("rounded-md border px-2 py-1 text-xs", on ? "border-primary bg-primary/15 text-foreground" : "border-line text-muted hover:border-line-strong hover:text-foreground", "disabled:opacity-40")}
      >
        {t.name}
      </button>
    );
  };

  return (
    <fieldset className="grid gap-2" aria-describedby={problem ? `${id}-problem` : undefined}>
      <legend className="flex w-full items-baseline justify-between gap-3 text-sm font-medium">
        {label}
        <span className="text-xs font-normal text-muted tabular-nums">
          {t("projects.ofMax", { count: value.length, max })}
        </span>
      </legend>
      {value.length > 0 && (
        <ul aria-label={t("projects.selected", { label })} className="flex flex-wrap gap-1.5">
          {value.map((code) => (
            <li key={code}>
              <button type="button" disabled={disabled} onClick={() => toggle(code)} className="inline-flex items-center gap-1 rounded-md border border-primary/60 bg-primary/15 px-2 py-1 text-xs">
                {byCode.get(code)?.name ?? code}
                <X aria-hidden="true" className="size-3" />
                <span className="sr-only">{t("projects.remove")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <input id={id} type="search" value={filter} onChange={(e) => setFilter(e.target.value)} disabled={disabled} placeholder={t("projects.filter", { label })} className={cn(input, "h-9 py-0")} />
      <div className="max-h-52 overflow-y-auto rounded-md border border-line p-2">
        {groups ? (
          groups.map((g) => {
            const items = g.items.filter(match);
            if (items.length === 0) return null;
            return (
              <div key={g.name} className="grid gap-1.5 py-1">
                <p className="text-xs text-muted">{g.name}</p>
                <div className="flex flex-wrap gap-1.5">{items.map(chip)}</div>
              </div>
            );
          })
        ) : (
          <div className="flex flex-wrap gap-1.5">{all.filter(match).map(chip)}</div>
        )}
      </div>
      {problem && (
        <p id={`${id}-problem`} className="text-xs text-danger">
          {problem}
        </p>
      )}
    </fieldset>
  );
}

export function ProjectForm({ project, technologies, tree, onSaved }: { project: Project | null; technologies: Tag[]; tree: CategoryTree[]; onSaved: (project: Project) => void }) {
  const t = useT();
  const [values, setValues] = useState<FormValues>(() => (project ? toForm(project) : EMPTY_FORM));
  const [touched, setTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const problems = formProblems(values);
  const shown = touched ? problems : {};
  const underReview = project?.verification.state === "PENDING_REVIEW";
  const locked = project?.status === "ARCHIVED";
  const contentLocked = underReview || locked;
  const groups = useMemo(() => tree.map((c) => ({ name: categoryName(t, c), items: c.skills.map((s) => ({ code: s.code, name: skillName(t, s) })) })), [tree, t]);
  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) => setValues((v) => ({ ...v, [key]: value }));
  const describe = (id: keyof FormValues) => (shown[id] ? { "aria-invalid": true, "aria-describedby": `${id}-problem` } : { "aria-describedby": `${id}-hint` });

  async function save(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    setError(null);
    if (!contentLocked && Object.keys(problems).length > 0) return;
    setSaving(true);
    try {
      if (!project) {
        onSaved(await projectsApi.create(toInput(values)));
        return;
      }
      const changes = contentLocked ? { visibility: values.visibility } : changedInput(project, values);
      if (Object.keys(changes).length === 0 || (contentLocked && changes.visibility === project.visibility)) {
        onSaved(project);
        return;
      }
      onSaved(await projectsApi.update(project.id, { ...changes, revision: project.revision }));
    } catch (e) {
      if (e instanceof ApiRequestError && e.code === "CONCURRENT_UPDATE") setError(t("projects.concurrent"));
      else setError(describeApiError(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form noValidate onSubmit={save} className="grid gap-5">
      {underReview && <p className="rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm">{t("projects.reviewingLocked")}</p>}
      {locked && <p className="rounded-lg border border-line bg-surface-raised px-4 py-3 text-sm">{t("projects.archivedLocked")}</p>}

      <Field id="title" label={t("projects.formTitle")} problem={shown.title} count={`${values.title.trim().length}/${LIMITS.title[1]}`}>
        <input id="title" value={values.title} disabled={contentLocked} maxLength={LIMITS.title[1]} onChange={(e) => set("title", e.target.value)} className={input} {...describe("title")} />
      </Field>
      <Field id="shortDescription" label={t("projects.summary")} hint={t("projects.summaryHint")} problem={shown.shortDescription} count={`${values.shortDescription.trim().length}/${LIMITS.shortDescription[1]}`}>
        <input id="shortDescription" value={values.shortDescription} disabled={contentLocked} maxLength={LIMITS.shortDescription[1]} onChange={(e) => set("shortDescription", e.target.value)} className={input} {...describe("shortDescription")} />
      </Field>
      <Field id="description" label={t("projects.description")} hint={t("projects.descriptionHint")} problem={shown.description} count={`${values.description.trim().length}/${LIMITS.description[1]}`}>
        <textarea id="description" rows={8} value={values.description} disabled={contentLocked} maxLength={LIMITS.description[1]} onChange={(e) => set("description", e.target.value)} className={input} {...describe("description")} />
      </Field>
      <Field id="category" label={t("projects.categoryLabel")} hint={t("projects.optional")}>
        <select id="category" value={values.category} disabled={contentLocked} onChange={(e) => set("category", e.target.value as FormValues["category"])} className={cn(input, "h-9 py-0")} aria-describedby="category-hint">
          <option value="">{t("projects.noCategory")}</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </Field>

      <TagPicker id="technologies" label={t("projects.technologies")} options={technologies} value={values.technologies} max={LIMITS.technologies[1]} disabled={contentLocked} problem={shown.technologies} onChange={(v) => set("technologies", v)} />
      <TagPicker id="skills" label={t("projects.skillsItShows")} groups={groups} value={values.skills} max={LIMITS.skills[1]} disabled={contentLocked} problem={shown.skills} onChange={(v) => set("skills", v)} />
      <p className="-mt-3 text-xs text-muted">{t("projects.linkingNote")}</p>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="repositoryUrl" label={t("projects.repositoryLink")} hint={t("projects.repositoryHint")} problem={shown.repositoryUrl}>
          <input id="repositoryUrl" type="url" inputMode="url" value={values.repositoryUrl} disabled={contentLocked} maxLength={LIMITS.url} onChange={(e) => set("repositoryUrl", e.target.value)} placeholder="https://github.com/you/project" className={input} {...describe("repositoryUrl")} />
        </Field>
        <Field id="demoUrl" label={t("projects.demoLink")} hint={t("projects.demoHint")} problem={shown.demoUrl}>
          <input id="demoUrl" type="url" inputMode="url" value={values.demoUrl} disabled={contentLocked} maxLength={LIMITS.url} onChange={(e) => set("demoUrl", e.target.value)} placeholder="https://" className={input} {...describe("demoUrl")} />
        </Field>
      </div>

      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">{t("projects.whoCanSee")}</legend>
        {(["PRIVATE", "PUBLIC"] as const).map((v) => (
          <label key={v} className="flex items-start gap-2 text-sm">
            <input type="radio" name="visibility" value={v} checked={values.visibility === v} disabled={locked} onChange={() => set("visibility", v)} className="mt-1" />
            <span>
              {v === "PRIVATE" ? t("projects.onlyMe") : t("projects.anyone")}
              <span className="block text-xs text-muted">{v === "PRIVATE" ? t("projects.onlyMeHint") : t("projects.anyoneHint")}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <ErrorNote>{error}</ErrorNote>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={saving || locked}>
          {saving ? t("projects.saving") : project ? t("projects.saveChanges") : t("projects.createDraft")}
        </Button>
        <Link to={project ? `/projects/${project.id}` : "/projects"} className={buttonVariants({ variant: "ghost" })}>
          {t("projects.cancel")}
        </Link>
      </div>
    </form>
  );
}

/** Create (`/projects/new`) and edit (`/projects/:id/edit`). */
export default function ProjectFormPage() {
  const t = useT();
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [technologies, setTechnologies] = useState<Tag[] | null>(null);
  const [tree, setTree] = useState<CategoryTree[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([projectsApi.technologies(), skillsApi.tree(), id ? projectsApi.get(id) : Promise.resolve(null)])
      .then(([t, s, p]) => {
        if (!active) return;
        setTechnologies(t);
        setTree(s);
        setProject(p);
      })
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [id]);

  const ready = technologies && tree && (!id || project);

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-3xl gap-6 px-4 py-8 sm:px-6">
        <header>
          <Link to={id ? `/projects/${id}` : "/projects"} className="text-sm text-muted hover:text-foreground">
            {id ? t("projects.backToProject") : t("projects.backToProjects")}
          </Link>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-wide">{id ? t("projects.editProject") : t("projects.newProject")}</h1>
          {!id && <p className="mt-1 text-sm text-muted">{t("projects.draftLead")}</p>}
        </header>
        <ErrorNote>{error}</ErrorNote>
        {!error && !ready && <Loading />}
        {ready && <ProjectForm project={project} technologies={technologies} tree={tree} onSaved={(p) => navigate(`/projects/${p.id}`)} />}
      </div>
    </main>
  );
}
