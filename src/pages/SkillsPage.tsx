import { History } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { useSessionStore } from "@/features/session/sessionStore";
import { skillsApi, type CategoryTree, type MySkills } from "@/features/skills/api";
import { LevelTrack } from "@/features/skills/components/LevelTrack";
import { describeApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useT } from "@/i18n";
import { categoryDescription, categoryName, levelName, skillName } from "@/i18n/content";

/** Skills Dashboard: categories, the skill tree and (signed in) your verified levels. */
export default function SkillsPage() {
  const t = useT();
  const status = useSessionStore((s) => s.status);
  const signedIn = status === "authenticated";
  const [tree, setTree] = useState<CategoryTree[] | null>(null);
  const [mine, setMine] = useState<MySkills | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<string>("all");

  useEffect(() => {
    if (status === "unknown") return;
    let active = true;
    Promise.all([skillsApi.tree(), signedIn ? skillsApi.mine() : Promise.resolve(null)])
      .then(([categories, m]) => {
        if (!active) return;
        setTree(categories);
        setMine(m);
        setError(null);
      })
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [status, signedIn]);

  const visible = useMemo(() => (tree ?? []).filter((c) => category === "all" || c.code === category), [tree, category]);
  const pendingReviews = mine?.verificationRequests.filter((r) => r.status === "PENDING_REVIEW").length ?? 0;

  if (error) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p role="alert" className="max-w-md rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          {error}
        </p>
      </main>
    );
  }
  if (!tree) {
    return (
      <main role="status" className="flex flex-1 items-center justify-center text-sm text-muted">
        {t("skills.loading")}
      </main>
    );
  }

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-semibold tracking-wide sm:text-4xl">{t("skills.title")}</h1>
            <p className="mt-2 text-foreground/85">{t("skills.lead")}</p>
          </div>
          {signedIn && (
            <Link to="/skills/history" className={buttonVariants({ variant: "secondary", size: "sm" })}>
              <History /> {t("skills.progressHistory")}
            </Link>
          )}
        </header>

        {signedIn && mine && (
          <section aria-labelledby="mine-heading" className="rounded-xl border border-line bg-surface-solid p-5">
            <h2 id="mine-heading" className="font-display text-lg font-semibold tracking-wide">
              {t("skills.yourVerified")}
            </h2>
            {mine.verified.length === 0 ? (
              <p className="mt-2 text-sm text-muted">{t("skills.noneVerified")}</p>
            ) : (
              <ul className="mt-3 flex flex-wrap gap-2">
                {mine.verified.map((s) => (
                  <li key={s.skill.code}>
                    <Link to={`/skills/${s.skill.code}`} className="inline-flex items-baseline gap-2 rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 text-sm hover:border-primary">
                      {skillName(t, s.skill)}
                      <span className="text-xs text-blue-200">{levelName(t, s.level, s.levelName)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {pendingReviews > 0 && (
              <p className="mt-3 text-sm text-violet-200">
                {t("skills.pendingReviews", { count: pendingReviews })}
              </p>
            )}
          </section>
        )}
        {status === "anonymous" && (
          <p className="rounded-lg border border-line bg-surface-solid px-4 py-3 text-sm text-muted">
            <Link to="/signin?next=/skills" className="text-foreground underline underline-offset-4">
              {t("skills.signInLink")}
            </Link>{" "}
            {t("skills.signInRest")}
          </p>
        )}

        <nav aria-label={t("skills.categories")}>
          <ul className="flex flex-wrap gap-1.5">
            {[{ code: "all", name: t("skills.allCategories") }, ...tree.map((c) => ({ code: c.code, name: categoryName(t, c) }))].map((c) => (
              <li key={c.code}>
                <button
                  type="button"
                  aria-pressed={category === c.code}
                  onClick={() => setCategory(c.code)}
                  className={cn(
                    "rounded-md border px-3 py-1.5 text-sm",
                    category === c.code ? "border-primary bg-primary/15 text-foreground" : "border-line text-muted hover:border-line-strong hover:text-foreground",
                  )}
                >
                  {c.name}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {visible.map((c) => (
          <section key={c.code} aria-labelledby={`cat-${c.code}`} className="grid gap-3">
            <div>
              <h2 id={`cat-${c.code}`} className="font-display text-xl font-semibold tracking-wide">
                {categoryName(t, c)}
              </h2>
              <p className="text-sm text-muted">{categoryDescription(t, c)}</p>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {c.skills.map((skill) => (
                <li key={skill.code}>
                  <Link
                    to={`/skills/${skill.code}`}
                    className="group grid gap-3 rounded-xl border border-line bg-surface-solid p-4 hover:border-line-strong focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-medium group-hover:text-blue-100">{skillName(t, skill)}</span>
                      {skill.myLevel && <span className="text-xs text-blue-200">{levelName(t, skill.myLevel.level, skill.myLevel.name)}</span>}
                    </div>
                    <LevelTrack levels={skill.levels} size="sm" />
                    {skill.prerequisites.length > 0 && (
                      <p className="text-xs text-muted">
                        {t("skills.needs", {
                          list: skill.prerequisites
                            .map((p) => t("skills.prerequisite", { skill: skillName(t, { code: p.skillCode, name: p.skillName }), level: levelName(t, p.level) }))
                            .join(", "),
                        })}
                      </p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
