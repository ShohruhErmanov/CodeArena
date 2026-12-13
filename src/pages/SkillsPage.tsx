import { History } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { useSessionStore } from "@/features/session/sessionStore";
import { skillsApi, type CategoryTree, type MySkills } from "@/features/skills/api";
import { LevelTrack } from "@/features/skills/components/LevelTrack";
import { describeApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";

/** Skills Dashboard: categories, the skill tree and (signed in) your verified levels. */
export default function SkillsPage() {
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
      .then(([t, m]) => {
        if (!active) return;
        setTree(t);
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
        Loading skills…
      </main>
    );
  }

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-semibold tracking-wide sm:text-4xl">Skills</h1>
            <p className="mt-2 text-foreground/85">
              Each skill has four levels. Beginner is verified by passing its assessment; higher levels also need a mentor to review your
              work.
            </p>
          </div>
          {signedIn && (
            <Link to="/skills/history" className={buttonVariants({ variant: "secondary", size: "sm" })}>
              <History /> Progress history
            </Link>
          )}
        </header>

        {signedIn && mine && (
          <section aria-labelledby="mine-heading" className="rounded-xl border border-line bg-surface-solid p-5">
            <h2 id="mine-heading" className="font-display text-lg font-semibold tracking-wide">
              Your verified skills
            </h2>
            {mine.verified.length === 0 ? (
              <p className="mt-2 text-sm text-muted">None yet. Pick a skill below and take its Beginner assessment.</p>
            ) : (
              <ul className="mt-3 flex flex-wrap gap-2">
                {mine.verified.map((s) => (
                  <li key={s.skill.code}>
                    <Link to={`/skills/${s.skill.code}`} className="inline-flex items-baseline gap-2 rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 text-sm hover:border-primary">
                      {s.skill.name}
                      <span className="text-xs text-blue-200">{s.levelName}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {pendingReviews > 0 && (
              <p className="mt-3 text-sm text-violet-200">
                {pendingReviews === 1 ? "1 level is" : `${pendingReviews} levels are`} waiting for mentor review.
              </p>
            )}
          </section>
        )}
        {status === "anonymous" && (
          <p className="rounded-lg border border-line bg-surface-solid px-4 py-3 text-sm text-muted">
            <Link to="/signin?next=/skills" className="text-foreground underline underline-offset-4">
              Sign in
            </Link>{" "}
            to take assessments and track your levels.
          </p>
        )}

        <nav aria-label="Skill categories">
          <ul className="flex flex-wrap gap-1.5">
            {[{ code: "all", name: "All categories" }, ...tree].map((c) => (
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
                {c.name}
              </h2>
              <p className="text-sm text-muted">{c.description}</p>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2">
              {c.skills.map((skill) => (
                <li key={skill.code}>
                  <Link
                    to={`/skills/${skill.code}`}
                    className="group grid gap-3 rounded-xl border border-line bg-surface-solid p-4 hover:border-line-strong focus-visible:outline-2 focus-visible:outline-primary"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-medium group-hover:text-blue-100">{skill.name}</span>
                      {skill.myLevel && <span className="text-xs text-blue-200">{skill.myLevel.name}</span>}
                    </div>
                    <LevelTrack levels={skill.levels} size="sm" />
                    {skill.prerequisites.length > 0 && (
                      <p className="text-xs text-muted">
                        Needs {skill.prerequisites.map((p) => `${p.skillName} (${p.level.toLowerCase()})`).join(", ")}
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
