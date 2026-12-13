import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { developerApi } from "@/features/developer/api";
import { skillsApi } from "@/features/skills/api";
import { describeApiError, type Page } from "@/lib/api/client";
import { Editor } from "@/features/authoring/Editor";
import { field, LevelOptions, panel } from "@/features/authoring/ContentEditor";
import { authoring, kinds, root, statuses, type History, type Preview, type Summary } from "@/features/authoring/model";

const link = "text-blue-200 underline underline-offset-4";
const date = (value: string) => new Date(value).toLocaleString();

function Version({ row, refresh }: { row: Summary; refresh?: () => void }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function act(action: "archive" | "revise" | "publish") {
    if (action !== "revise" && !window.confirm(action === "archive" ? "Archive this version and stop new attempts?" : "Publish and retire any earlier version in this series?")) return;
    setBusy(true);
    setError("");
    try {
      const result = await authoring.action(row, action);
      if (action === "revise") void navigate(root + "/" + result.id + "/edit");
      else refresh?.();
    } catch (e) { setError(describeApiError(e)); }
    finally { setBusy(false); }
  }
  return <article className={panel}>
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="min-w-0">
        <h2 className="text-lg font-medium break-words">{row.title || "Untitled draft"} · v{row.version}</h2>
        <p className="text-sm text-muted">{row.skill?.name ?? row.targetRank?.title} {row.level} · {kinds[row.kind]} · {row._count.questions} questions · {row._count.attempts} attempts</p>
      </div>
      <div className="grid gap-1 text-xs sm:text-right">
        <span className={row.status === "PUBLISHED" ? "text-success" : "text-muted"}>{row.status}</span>
        <span>Updated {date(row.updatedAt)}</span>
      </div>
    </div>
    <div className="flex flex-wrap items-center gap-4 text-sm">
      {row.status === "DRAFT" && <Link className={link} to={root + "/" + row.id + "/edit"}>Edit draft</Link>}
      <Link className={link} to={root + "/" + row.id + "/preview"}>Preview</Link>
      {refresh && <>
        <Link className={link} to={root + "/" + row.id + "/history"}>History</Link>
        {row.status === "DRAFT"
          ? <Button size="sm" disabled={busy} onClick={() => void act("publish")}>Publish</Button>
          : <Button size="sm" variant="secondary" disabled={busy} onClick={() => void act("revise")}>New version</Button>}
        {row.status === "PUBLISHED" && <Button size="sm" variant="outline" disabled={busy} onClick={() => void act("archive")}>Archive</Button>}
      </>}
    </div>
    {error && <p role="alert" className="text-danger">{error}</p>}
  </article>;
}

export function AssessmentList() {
  const [filters, setFilters] = useState({ search: "", level: "", kind: "", status: "", page: "1", pageSize: "10" });
  const [page, setPage] = useState<Page<Summary>>();
  const [error, setError] = useState("");
  const change = (patch: Partial<typeof filters>) => {
    setPage(undefined);
    setFilters({ ...filters, page: "1", ...patch });
  };
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      void authoring.list(filters).then((data) => {
        if (active) { setPage(data); setError(""); }
      }).catch((e: unknown) => active && setError(describeApiError(e)));
    }, filters.search ? 250 : 0);
    return () => { active = false; clearTimeout(timer); };
  }, [filters]);
  return <>
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-display text-2xl">Assessments</h1>
      <Link to={root + "/new"} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">New assessment</Link>
    </header>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
      <input type="search" aria-label="Search assessments" className={field} placeholder="Search title, skill or code" value={filters.search} onChange={(e) => change({ search: e.target.value })} />
      <select aria-label="Status" className={field} value={filters.status} onChange={(e) => change({ status: e.target.value })}>
        <option value="">All statuses</option>{statuses.map((s) => <option key={s}>{s}</option>)}
      </select>
      <select aria-label="Type" className={field} value={filters.kind} onChange={(e) => change({ kind: e.target.value })}>
        <option value="">All types</option>{Object.entries(kinds).map(([k, name]) => <option value={k} key={k}>{name}</option>)}
      </select>
      <select aria-label="Level" className={field} value={filters.level} onChange={(e) => change({ level: e.target.value })}>
        <option value="">All levels</option><LevelOptions />
      </select>
    </div>
    {error ? <p role="alert" className="text-danger">{error}</p> : !page ? <p role="status">Loading…</p> : <>
      {!page.items.length && <p>No assessments match these filters.</p>}
      {page.items.map((row) => <Version key={row.id} row={row} refresh={() => change({ page: filters.page })} />)}
      <div className="flex items-center justify-center gap-3 text-sm">
        <Button size="sm" variant="outline" disabled={page.meta.page <= 1} onClick={() => change({ page: String(page.meta.page - 1) })}>Previous</Button>
        Page {page.meta.page} · {page.meta.total} results
        <Button size="sm" variant="outline" disabled={page.meta.page * page.meta.pageSize >= page.meta.total} onClick={() => change({ page: String(page.meta.page + 1) })}>Next</Button>
      </div>
    </>}
  </>;
}

export function StudentPreview({ data }: { data: Preview }) {
  const p = data.practical;
  return <section className={panel}>
    <p className="text-sm text-muted">Student preview · {data.timeLimitSeconds ? data.timeLimitSeconds + " seconds" : "Untimed"} · Pass at {data.passingScore}% · {data.maxAttemptsPerDay} attempts per day</p>
    <h1 className="font-display text-2xl">{data.title}</h1>
    <p className="whitespace-pre-wrap">{data.instructions}</p>
    {data.questions.map((q, index) => <fieldset key={q.id} className="grid gap-2">
      <legend className="mb-2 font-medium">{index + 1}. {q.prompt} ({q.points} pts)</legend>
      {q.options.map((o) => <label key={o.id}><input type={q.multiple ? "checkbox" : "radio"} name={String(q.id)} /> {o.text}</label>)}
    </fieldset>)}
    {p && <>
      <p>{p.description}</p>
      <code>{p.signature}</code>
      <pre className="overflow-x-auto rounded bg-background p-4">{p.starterCode}</pre>
      {p.examples.map((t, i) => <code key={i} className="break-all">{p.functionName}({t.input.map((v) => JSON.stringify(v)).join(", ")}) → {JSON.stringify(t.expected)}</code>)}
      <p>{p.hiddenTestCount} hidden tests · {p.maxSourceLength} characters maximum</p>
    </>}
  </section>;
}

function Timeline({ data }: { data: History }) {
  return <>
    <h1 className="font-display text-2xl">Version history</h1>
    {data.versions.map((row) => <Version key={row.id} row={row} />)}
    <section className={panel}><h2>Recent changes</h2>
      {data.events.map((event, i) => <p className="break-words text-sm" key={i}>
        {date(event.createdAt)} · v{event.metadata.version} · edit {event.metadata.revision} · {event.action.replaceAll("_", " ")} · {event.actorUserId}
      </p>)}
    </section>
  </>;
}

function Workspace({ id, view }: { id: number; view: string }) {
  const [content, setContent] = useState<React.ReactNode>();
  useEffect(() => {
    let active = true;
    async function load() {
      if (view === "history") return <Timeline data={await authoring.history(id)} />;
      if (view === "preview") {
        const data = await authoring.preview(id);
        return <>
          {data.status === "DRAFT" && <Link className={link} to={root + "/" + id + "/edit"}>Back to draft</Link>}
          <StudentPreview data={data} />
        </>;
      }
      const [initial, tree, ranks] = await Promise.all([view === "new" ? undefined : authoring.detail(id), skillsApi.tree(), developerApi.ranks()]);
      return <Editor initial={initial} tree={tree} ranks={ranks} />;
    }
    void load().then((result) => active && setContent(result))
      .catch((e: unknown) => active && setContent(<p role="alert" className="text-danger">{describeApiError(e)}</p>));
    return () => { active = false; };
  }, [view, id]);
  return content ?? <p role="status">Loading…</p>;
}

export default function AuthoringPage() {
  const { id } = useParams();
  const path = useLocation().pathname.replace(/\/$/, "");
  return <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
    <div className="mx-auto grid max-w-5xl gap-5 pb-8">
      {path === root ? <AssessmentList /> : <>
        <Link className={link} to={root}>All assessments</Link>
        <Workspace key={path} id={Number(id)} view={path.split("/").at(-1)!} />
      </>}
    </div>
  </main>;
}
