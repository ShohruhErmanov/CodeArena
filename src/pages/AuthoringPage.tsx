import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { developerApi } from "@/features/developer/api";
import { skillsApi } from "@/features/skills/api";
import { describeApiError, type Page } from "@/lib/api/client";
import { Editor } from "@/features/authoring/Editor";
import { field, LevelOptions, panel } from "@/features/authoring/ContentEditor";
import { authoring, kinds, root, statuses, type History, type Preview, type Summary } from "@/features/authoring/model";
import { useI18n, useT } from "@/i18n";
import { assessmentTitle, levelName, rankTitle, skillName } from "@/i18n/content";

const link = "text-blue-200 underline underline-offset-4";

function Version({ row, refresh }: { row: Summary; refresh?: () => void }) {
  const { t, dateTime } = useI18n();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function act(action: "archive" | "revise" | "publish") {
    if (action !== "revise" && !window.confirm(action === "archive" ? t("authoring.confirmArchive") : t("authoring.confirmPublishSeries"))) return;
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
        <h2 className="text-lg font-medium break-words">{row.title ? assessmentTitle(t, row.title, { skill: row.skill, rank: row.targetRank }) : t("authoring.untitled")} · v{row.version}</h2>
        <p className="text-sm text-muted">{row.skill ? skillName(t, row.skill) : row.targetRank ? rankTitle(t, row.targetRank) : ""} {row.level ? levelName(t, row.level) : ""} · {kinds[row.kind]} · {t("authoring.questions", { count: row._count.questions })} · {t("authoring.attempts", { count: row._count.attempts })}</p>
      </div>
      <div className="grid gap-1 text-xs sm:text-right">
        <span className={row.status === "PUBLISHED" ? "text-success" : "text-muted"}>{t(`authoring.status.${row.status}`)}</span>
        <span>{t("authoring.updated", { date: dateTime(row.updatedAt) })}</span>
      </div>
    </div>
    <div className="flex flex-wrap items-center gap-4 text-sm">
      {row.status === "DRAFT" && <Link className={link} to={root + "/" + row.id + "/edit"}>{t("authoring.editDraft")}</Link>}
      <Link className={link} to={root + "/" + row.id + "/preview"}>{t("authoring.preview")}</Link>
      {refresh && <>
        <Link className={link} to={root + "/" + row.id + "/history"}>{t("authoring.history")}</Link>
        {row.status === "DRAFT"
          ? <Button size="sm" disabled={busy} onClick={() => void act("publish")}>{t("authoring.publish")}</Button>
          : <Button size="sm" variant="secondary" disabled={busy} onClick={() => void act("revise")}>{t("authoring.newVersion")}</Button>}
        {row.status === "PUBLISHED" && <Button size="sm" variant="outline" disabled={busy} onClick={() => void act("archive")}>{t("authoring.archive")}</Button>}
      </>}
    </div>
    {error && <p role="alert" className="text-danger">{error}</p>}
  </article>;
}

export function AssessmentList() {
  const t = useT();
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
      <h1 className="font-display text-2xl">{t("authoring.title")}</h1>
      <Link to={root + "/new"} className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">{t("authoring.newAssessment")}</Link>
    </header>
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr]">
      <input type="search" aria-label={t("authoring.search")} className={field} placeholder={t("authoring.searchPlaceholder")} value={filters.search} onChange={(e) => change({ search: e.target.value })} />
      <select aria-label={t("authoring.statusFilter")} className={field} value={filters.status} onChange={(e) => change({ status: e.target.value })}>
        <option value="">{t("authoring.allStatuses")}</option>{statuses.map((s) => <option key={s} value={s}>{t(`authoring.status.${s}`)}</option>)}
      </select>
      <select aria-label={t("authoring.typeFilter")} className={field} value={filters.kind} onChange={(e) => change({ kind: e.target.value })}>
        <option value="">{t("authoring.allTypes")}</option>{Object.entries(kinds).map(([k, name]) => <option value={k} key={k}>{name}</option>)}
      </select>
      <select aria-label={t("authoring.levelFilter")} className={field} value={filters.level} onChange={(e) => change({ level: e.target.value })}>
        <option value="">{t("authoring.allLevels")}</option><LevelOptions />
      </select>
    </div>
    {error ? <p role="alert" className="text-danger">{error}</p> : !page ? <p role="status">{t("common.loading")}</p> : <>
      {!page.items.length && <p>{t("authoring.noMatch")}</p>}
      {page.items.map((row) => <Version key={row.id} row={row} refresh={() => change({ page: filters.page })} />)}
      <div className="flex items-center justify-center gap-3 text-sm">
        <Button size="sm" variant="outline" disabled={page.meta.page <= 1} onClick={() => change({ page: String(page.meta.page - 1) })}>{t("authoring.previous")}</Button>
        {t("authoring.pageInfo", { page: page.meta.page, count: page.meta.total })}
        <Button size="sm" variant="outline" disabled={page.meta.page * page.meta.pageSize >= page.meta.total} onClick={() => change({ page: String(page.meta.page + 1) })}>{t("authoring.next")}</Button>
      </div>
    </>}
  </>;
}

export function StudentPreview({ data }: { data: Preview }) {
  const t = useT();
  const p = data.practical;
  return <section className={panel}>
    <p className="text-sm text-muted">{t("authoring.studentPreview")} · {data.timeLimitSeconds ? t("authoring.seconds", { count: data.timeLimitSeconds }) : t("authoring.untimed")} · {t("authoring.passAt", { score: data.passingScore })} · {t("authoring.perDay", { count: data.maxAttemptsPerDay })}</p>
    <h1 className="font-display text-2xl">{data.title}</h1>
    <p className="whitespace-pre-wrap">{data.instructions}</p>
    {data.questions.map((q, index) => <fieldset key={q.id} className="grid gap-2">
      <legend className="mb-2 font-medium">{index + 1}. {q.prompt} ({t("authoring.points", { count: q.points })})</legend>
      {q.options.map((o) => <label key={o.id}><input type={q.multiple ? "checkbox" : "radio"} name={String(q.id)} /> {o.text}</label>)}
    </fieldset>)}
    {p && <>
      <p>{p.description}</p>
      <code>{p.signature}</code>
      <pre className="overflow-x-auto rounded bg-background p-4">{p.starterCode}</pre>
      {p.examples.map((example, i) => <code key={i} className="break-all">{p.functionName}({example.input.map((v) => JSON.stringify(v)).join(", ")}) → {JSON.stringify(example.expected)}</code>)}
      <p>{t("authoring.hiddenTests", { count: p.hiddenTestCount })} · {t("authoring.maxChars", { count: p.maxSourceLength })}</p>
    </>}
  </section>;
}

function Timeline({ data }: { data: History }) {
  const { t, dateTime } = useI18n();
  return <>
    <h1 className="font-display text-2xl">{t("authoring.versionHistory")}</h1>
    {data.versions.map((row) => <Version key={row.id} row={row} />)}
    <section className={panel}><h2>{t("authoring.recentChanges")}</h2>
      {data.events.map((event, i) => <p className="break-words text-sm" key={i}>
        {dateTime(event.createdAt)} · v{event.metadata.version} · {t("authoring.edit", { revision: event.metadata.revision })} · {event.action.replaceAll("_", " ")} · {event.actorUserId}
      </p>)}
    </section>
  </>;
}

function Workspace({ id, view }: { id: number; view: string }) {
  const t = useT();
  const [content, setContent] = useState<React.ReactNode>();
  useEffect(() => {
    let active = true;
    async function load() {
      if (view === "history") return <Timeline data={await authoring.history(id)} />;
      if (view === "preview") {
        const data = await authoring.preview(id);
        return <>
          {data.status === "DRAFT" && <Link className={link} to={root + "/" + id + "/edit"}>{t("authoring.backToDraft")}</Link>}
          <StudentPreview data={data} />
        </>;
      }
      const [initial, tree, ranks] = await Promise.all([view === "new" ? undefined : authoring.detail(id), skillsApi.tree(), developerApi.ranks()]);
      return <Editor initial={initial} tree={tree} ranks={ranks} />;
    }
    void load().then((result) => active && setContent(result))
      .catch((e: unknown) => active && setContent(<p role="alert" className="text-danger">{describeApiError(e)}</p>));
    return () => { active = false; };
  }, [view, id, t]);
  return content ?? <p role="status">{t("common.loading")}</p>;
}

export default function AuthoringPage() {
  const t = useT();
  const { id } = useParams();
  const path = useLocation().pathname.replace(/\/$/, "");
  return <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
    <div className="mx-auto grid max-w-5xl gap-5 pb-8">
      {path === root ? <AssessmentList /> : <>
        <Link className={link} to={root}>{t("authoring.allAssessments")}</Link>
        <Workspace key={path} id={Number(id)} view={path.split("/").at(-1)!} />
      </>}
    </div>
  </main>;
}
