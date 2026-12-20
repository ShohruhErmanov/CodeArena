import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { adminApi, AUDIT_PAGE_SIZE, type AdminOverview, type AuditEntry } from "@/features/admin/api";
import { root as assessmentsPath } from "@/features/authoring/model";
import { practiceApi, type CatalogLesson, type PracticeTrack } from "@/features/practice/api";
import { describeApiError, type Page } from "@/lib/api/client";
import { useI18n, useT } from "@/i18n";

type Data = { overview: AdminOverview; lessons: CatalogLesson[] };

/** /admin: totals, every practice challenge and the audit log, for administrators. */
export default function AdminPage() {
  const { t, number, locale } = useI18n();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([adminApi.overview(), practiceApi.catalog()])
      .then(([overview, { lessons }]) => active && setData({ overview, lessons }))
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
    // Lesson and challenge titles come localized from the server.
  }, [locale]);

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 sm:px-6">
        <header className="grid gap-2">
          <h1 className="font-display text-3xl font-semibold tracking-wide">{t("admin.title")}</h1>
          <p className="text-foreground/85">{t("admin.lead")}</p>
        </header>

        {error && <ErrorMessage>{error}</ErrorMessage>}
        {!data && !error && (
          <p role="status" className="text-sm text-muted">
            {t("common.loading")}
          </p>
        )}
        {data && (
          <>
            <Section id="admin-users" title={t("admin.totals")}>
              <dl className="grid grid-cols-2 gap-3 rounded-xl border border-line bg-surface-solid p-5 text-sm sm:grid-cols-3">
                <Stat label={t("admin.users")} value={number(data.overview.users.total)} />
                <Stat label={t("admin.admins")} value={number(data.overview.users.admins)} />
                <Stat label={t("admin.suspended")} value={number(data.overview.users.suspended)} />
              </dl>
            </Section>

            <Section id="admin-practice" title={t("admin.practice")}>
              <p className="text-sm text-muted">{t("admin.practiceLead")}</p>
              <div className="grid gap-3">
                {data.overview.practice.map((module) => (
                  <PracticeModule key={module.track} module={module} lessons={data.lessons} />
                ))}
              </div>
            </Section>
          </>
        )}

        <Section id="admin-tools" title={t("admin.tools")}>
          <nav aria-labelledby="admin-tools" className="flex flex-wrap gap-2">
            <ToolLink to={assessmentsPath}>{t("admin.assessments")}</ToolLink>
            <ToolLink to="/mentor/reviews">{t("admin.skillReviews")}</ToolLink>
            <ToolLink to="/mentor/project-reviews">{t("admin.projectReviews")}</ToolLink>
          </nav>
        </Section>

        <AuditLog />
      </div>
    </main>
  );
}

function PracticeModule({ module, lessons }: { module: AdminOverview["practice"][number]; lessons: CatalogLesson[] }) {
  const { t, number } = useI18n();
  return (
    <article className="grid gap-4 rounded-xl border border-line bg-surface-solid p-5">
      <h3 className="font-medium">{t(`practice.tracks.${module.track as Exclude<PracticeTrack, "GIT">}`)}</h3>
      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <Stat label={t("admin.lessons")} value={number(module.lessons)} />
        <Stat label={t("admin.challenges")} value={number(module.challenges)} />
        <Stat label={t("admin.submissions")} value={number(module.submissions)} />
        <Stat label={t("admin.completions")} value={number(module.completions)} />
      </dl>
      <details className="text-sm">
        <summary className="cursor-pointer rounded text-blue-200 focus-visible:outline-2 focus-visible:outline-primary">{t("admin.showChallenges")}</summary>
        <ul className="mt-3 grid gap-3">
          {lessons
            .filter((lesson) => lesson.track === module.track && lesson.challenges.length > 0)
            .map((lesson) => (
              <li key={lesson.number}>
                <p className="text-muted">
                  {t("practice.lesson", { number: lesson.number })} · {lesson.title}
                </p>
                <ul className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  {lesson.challenges.map((challenge) => (
                    <li key={challenge.code}>
                      <Link to={`/practice/frontend/${challenge.code}`} className="underline decoration-line-strong underline-offset-4 hover:text-blue-100">
                        {challenge.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
        </ul>
      </details>
    </article>
  );
}

function AuditLog() {
  const { t, dateTime } = useI18n();
  const [page, setPage] = useState(1);
  const [log, setLog] = useState<Page<AuditEntry> | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    adminApi
      .audit(page)
      .then((next) => {
        if (!active) return;
        setLog(next);
        setError(null);
      })
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [page]);

  const pages = Math.max(1, Math.ceil((log?.meta.total ?? 0) / AUDIT_PAGE_SIZE));
  return (
    <Section id="admin-audit" title={t("admin.audit")}>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      {log?.items.length === 0 && <p className="text-sm text-muted">{t("admin.auditEmpty")}</p>}
      {log && log.items.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-xl border border-line bg-surface-solid">
            <table aria-labelledby="admin-audit" className="w-full text-left text-sm">
              <thead className="text-muted">
                <tr>
                  {(["time", "event", "subject"] as const).map((column) => (
                    <th key={column} scope="col" className="px-4 py-2 font-medium">
                      {t(`admin.${column}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {log.items.map((entry) => (
                  <tr key={entry.id} className="border-t border-line">
                    <td className="whitespace-nowrap px-4 py-2 text-muted">{dateTime(entry.createdAt)}</td>
                    <td className="px-4 py-2 font-mono text-xs">{entry.action}</td>
                    <td className="px-4 py-2 font-mono text-xs text-muted">
                      {entry.entityType} {entry.entityId}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <Button variant="secondary" size="sm" disabled={page === 1} onClick={() => setPage(page - 1)}>
              {t("admin.newer")}
            </Button>
            <span className="tabular-nums text-muted">{t("admin.page", { page, pages })}</span>
            <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>
              {t("admin.older")}
            </Button>
          </div>
        </>
      )}
    </Section>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <h2 id={id} className="font-display text-xl font-semibold tracking-wide">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted">{label}</dt>
      <dd className="text-lg font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function ToolLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className={buttonVariants({ variant: "secondary", size: "sm" })}>
      {children}
    </Link>
  );
}

function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
      {children}
    </p>
  );
}

/** Shown to signed-in accounts without the role. The API refuses them as well. */
export function AdminOnly() {
  const t = useT();
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center text-sm">
      <p className="max-w-md">{t("admin.noAccess")}</p>
      <Link to="/admin/login" className={buttonVariants({ variant: "secondary", size: "sm" })}>
        {t("admin.otherAccount")}
      </Link>
    </main>
  );
}
