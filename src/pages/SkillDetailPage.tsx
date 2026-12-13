import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { useSessionStore } from "@/features/session/sessionStore";
import { skillsApi, type AttemptSummary, type MySkills, type SkillLevelView, type SkillView } from "@/features/skills/api";
import { LevelStatusBadge, LevelTrack } from "@/features/skills/components/LevelTrack";
import { describeApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";

function minutes(seconds: number | null): string {
  if (!seconds) return "no time limit";
  return `${Math.round(seconds / 60)} minutes`;
}

function verificationText(level: SkillLevelView): string {
  if (!level.requiresMentorReview && !level.requiresEvidence) return "Verified automatically when you pass the assessment.";
  if (level.requiresEvidence) return "Pass the assessment, then submit a link to project work for mentor review.";
  return "Pass the assessment, then a mentor reviews your result.";
}

function LevelCard({
  level,
  signedIn,
  passedAttempt,
  onStart,
  starting,
}: {
  level: SkillLevelView;
  signedIn: boolean;
  passedAttempt: AttemptSummary | undefined;
  onStart: (assessmentId: number) => void;
  starting: boolean;
}) {
  const reasons = level.eligibility?.reasons ?? [];
  return (
    <li className={cn("rounded-xl border bg-surface-solid p-5", level.status === "AVAILABLE" ? "border-primary/50" : "border-line")}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-lg font-semibold tracking-wide">
          <span className="mr-2 text-muted tabular-nums">{level.number}</span>
          {level.name}
        </h3>
        <LevelStatusBadge status={level.status} />
      </div>
      <p className="mt-1 text-sm text-foreground/85">{level.description}</p>
      <p className="mt-2 text-xs text-muted">{verificationText(level)}</p>

      {level.assessment ? (
        <p className="mt-3 text-sm">
          {level.assessment.title}{" "}
          <span className="text-muted">
            ({level.assessment.kind === "PRACTICAL_CODE" ? "coding task" : "multiple choice"}, {minutes(level.assessment.timeLimitSeconds)}, pass at{" "}
            {level.assessment.passingScore}%)
          </span>
        </p>
      ) : (
        level.status !== "VERIFIED" && <p className="mt-3 text-sm text-muted">No assessment is open for this level yet.</p>
      )}

      {signedIn && level.status === "AVAILABLE" && level.assessment && !passedAttempt && (
        <Button className="mt-4" size="sm" disabled={starting} onClick={() => onStart(level.assessment!.id)}>
          {starting ? "Starting…" : "Start assessment"}
        </Button>
      )}
      {signedIn && passedAttempt && level.status === "AVAILABLE" && (
        <p className="mt-4 text-sm">
          You passed this assessment.{" "}
          <Link to={`/assessments/attempts/${passedAttempt.id}`} className="text-blue-200 underline underline-offset-4">
            Submit it for mentor review
          </Link>
        </p>
      )}
      {signedIn && level.status === "LOCKED" && reasons.length > 0 && (
        <ul className="mt-3 grid gap-1 text-xs text-muted">
          {reasons.map((r) => (
            <li key={r.code}>{r.message}</li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** Skill Detail: objectives, prerequisites, the four levels and what each needs. */
export default function SkillDetailPage() {
  const { code = "" } = useParams();
  const status = useSessionStore((s) => s.status);
  const signedIn = status === "authenticated";
  const navigate = useNavigate();
  const [skill, setSkill] = useState<SkillView | null>(null);
  const [mine, setMine] = useState<MySkills | null>(null);
  const [attempts, setAttempts] = useState<AttemptSummary[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (status === "unknown") return;
    let active = true;
    Promise.all([skillsApi.skill(code), signedIn ? skillsApi.mine() : null, signedIn ? skillsApi.attempts(1) : null])
      .then(([s, m, a]) => {
        if (!active) return;
        setSkill(s);
        setMine(m);
        setAttempts(a?.items ?? []);
        setError(null);
      })
      .catch((e: unknown) => active && setError(describeApiError(e)));
    return () => {
      active = false;
    };
  }, [code, status, signedIn]);

  async function start(assessmentId: number) {
    setStarting(true);
    setStartError(null);
    try {
      const attempt = await skillsApi.startAttempt(assessmentId);
      navigate(`/assessments/attempts/${attempt.id}`);
    } catch (e) {
      setStartError(describeApiError(e));
      setStarting(false);
    }
  }

  if (error) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p role="alert" className="max-w-md rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          {error}
        </p>
      </main>
    );
  }
  if (!skill) {
    return (
      <main role="status" className="flex flex-1 items-center justify-center text-sm text-muted">
        Loading skill…
      </main>
    );
  }

  const requests = mine?.verificationRequests.filter((r) => r.skill.code === skill.code) ?? [];
  // A passed attempt that has not been submitted for review yet.
  const passedFor = (level: SkillLevelView) =>
    attempts.find((a) => a.passed && !a.verificationRequest && a.assessment.skill?.code === skill.code && a.assessment.level === level.level && (level.requiresMentorReview || level.requiresEvidence));

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-6">
        <Link to="/skills" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground">
          <ArrowLeft aria-hidden="true" className="size-4" /> All skills
        </Link>
        <header>
          <p className="text-sm text-muted">{skill.category.name}</p>
          <h1 className="font-display text-3xl font-semibold tracking-wide">{skill.name}</h1>
          <p className="mt-2 text-foreground/85">{skill.description}</p>
          {skill.myLevel !== undefined && (
            <p className="mt-2 text-sm text-muted">{skill.myLevel ? `Your verified level: ${skill.myLevel.name}.` : "You have not verified a level yet."}</p>
          )}
          <LevelTrack levels={skill.levels} className="mt-5 max-w-md" />
        </header>

        <section aria-labelledby="objectives-heading">
          <h2 id="objectives-heading" className="font-display text-lg font-semibold tracking-wide">
            What you will be able to do
          </h2>
          <ul className="mt-2 grid list-disc gap-1 pl-5 text-sm text-foreground/85">
            {skill.learningObjectives.map((objective) => (
              <li key={objective}>{objective}</li>
            ))}
          </ul>
          {skill.prerequisites.length > 0 && (
            <p className="mt-3 text-sm text-muted">
              Before you start:{" "}
              {skill.prerequisites.map((p, i) => (
                <span key={p.skillCode}>
                  {i > 0 && ", "}
                  <Link to={`/skills/${p.skillCode}`} className={cn("underline underline-offset-4", p.met ? "text-success" : "text-foreground")}>
                    {p.skillName}
                  </Link>{" "}
                  at {p.level.toLowerCase()} level{p.met ? " (done)" : ""}
                </span>
              ))}
            </p>
          )}
        </section>

        {startError && (
          <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
            {startError}
          </p>
        )}

        <ol className="grid gap-3" aria-label="Levels">
          {skill.levels.map((level) => (
            <LevelCard
              key={level.level}
              level={level}
              signedIn={signedIn}
              passedAttempt={passedFor(level)}
              onStart={start}
              starting={starting}
            />
          ))}
        </ol>

        {requests.length > 0 && (
          <section aria-labelledby="requests-heading" className="rounded-xl border border-line bg-surface-solid p-5">
            <h2 id="requests-heading" className="font-display text-lg font-semibold tracking-wide">
              Mentor reviews
            </h2>
            <ul className="mt-2 divide-y divide-line/70">
              {requests.map((r) => (
                <li key={r.id} className="py-2.5 text-sm">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span>{r.level.charAt(0) + r.level.slice(1).toLowerCase()}</span>
                    <span className="text-muted">{r.status === "PENDING_REVIEW" ? "Waiting for a mentor" : r.status.charAt(0) + r.status.slice(1).toLowerCase()}</span>
                  </div>
                  {r.latestReview && <p className="mt-1 text-muted">“{r.latestReview.feedback}”</p>}
                </li>
              ))}
            </ul>
          </section>
        )}
        {status === "anonymous" && (
          <p className="text-sm text-muted">
            <Link to={`/signin?next=/skills/${skill.code}`} className="text-foreground underline underline-offset-4">
              Sign in
            </Link>{" "}
            to take this skill&apos;s assessments.
          </p>
        )}
      </div>
    </main>
  );
}
