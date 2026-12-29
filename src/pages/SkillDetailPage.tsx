import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { useSessionStore } from "@/features/session/sessionStore";
import { skillsApi, type AttemptSummary, type MySkills, type SkillLevelView, type SkillView } from "@/features/skills/api";
import { LevelStatusBadge, LevelTrack } from "@/features/skills/components/LevelTrack";
import { describeApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useI18n, useT, type TFunction } from "@/i18n";
import { assessmentTitle, categoryName, eligibilityReason, levelName, levelRule, skillDescription, skillName, skillObjectives } from "@/i18n/content";

function minutes(t: TFunction, seconds: number | null): string {
  if (!seconds) return t("skills.noTimeLimit");
  return t("skills.minutes", { count: Math.round(seconds / 60) });
}

function verificationText(t: TFunction, level: SkillLevelView): string {
  if (!level.requiresMentorReview && !level.requiresEvidence) return t("skills.verifyAuto");
  if (level.requiresEvidence) return t("skills.verifyEvidence");
  return t("skills.verifyMentor");
}

function LevelCard({
  level,
  signedIn,
  passedAttempt,
  onStart,
  starting,
  skill,
}: {
  skill: SkillView;
  level: SkillLevelView;
  signedIn: boolean;
  passedAttempt: AttemptSummary | undefined;
  onStart: (assessmentId: number) => void;
  starting: boolean;
}) {
  const t = useT();
  const reasons = level.eligibility?.reasons ?? [];
  const prerequisiteNames = new Map(skill.prerequisites.map((p) => [p.skillName, skillName(t, { code: p.skillCode, name: p.skillName })]));
  return (
    <li className={cn("rounded-xl border bg-surface-solid p-5", level.status === "AVAILABLE" ? "border-primary/50" : "border-line")}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="font-display text-lg font-semibold tracking-wide">
          <span className="mr-2 text-muted tabular-nums">{level.number}</span>
          {levelName(t, level.level, level.name)}
        </h3>
        <LevelStatusBadge status={level.status} />
      </div>
      <p className="mt-1 text-sm text-foreground/85">{levelRule(t, level.level, level.description)}</p>
      <p className="mt-2 text-xs text-muted">{verificationText(t, level)}</p>

      {level.assessment ? (
        <p className="mt-3 text-sm">
          {assessmentTitle(t, level.assessment.title, { skill })}{" "}
          <span className="text-muted">
            {t("skills.assessmentMeta", {
              kind: level.assessment.kind === "PRACTICAL_CODE" ? t("skills.kindPractical") : t("skills.kindChoice"),
              time: minutes(t, level.assessment.timeLimitSeconds),
              score: level.assessment.passingScore,
            })}
          </span>
        </p>
      ) : (
        level.status !== "VERIFIED" && <p className="mt-3 text-sm text-muted">{t("skills.noAssessment")}</p>
      )}

      {signedIn && level.status === "AVAILABLE" && level.assessment && !passedAttempt && (
        <Button className="mt-4" size="sm" disabled={starting} onClick={() => onStart(level.assessment!.id)}>
          {starting ? t("skills.starting") : t("skills.start")}
        </Button>
      )}
      {signedIn && passedAttempt && level.status === "AVAILABLE" && (
        <p className="mt-4 text-sm">
          {t("skills.passedThis")}{" "}
          <Link to={`/assessments/attempts/${passedAttempt.id}`} className="text-blue-200 underline underline-offset-4">
            {t("skills.submitForReview")}
          </Link>
        </p>
      )}
      {signedIn && level.status === "LOCKED" && reasons.length > 0 && (
        <ul className="mt-3 grid gap-1 text-xs text-muted">
          {reasons.map((r) => (
            <li key={r.code}>{eligibilityReason(t, { ...r, params: r.params && typeof r.params.skill === "string" ? { ...r.params, skill: prerequisiteNames.get(r.params.skill) ?? r.params.skill } : r.params })}</li>
          ))}
        </ul>
      )}
    </li>
  );
}

/** Skill Detail: objectives, prerequisites, the four levels and what each needs. */
export default function SkillDetailPage() {
  const { t, locale } = useI18n();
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
  }, [code, status, signedIn, locale]);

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
        {t("skills.loadingSkill")}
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
          <ArrowLeft aria-hidden="true" className="size-4" /> {t("skills.allSkills")}
        </Link>
        <header>
          <p className="text-sm text-muted">{categoryName(t, skill.category)}</p>
          <h1 className="font-display text-3xl font-semibold tracking-wide">{skillName(t, skill)}</h1>
          <p className="mt-2 text-foreground/85">{skillDescription(t, skill)}</p>
          {skill.myLevel !== undefined && (
            <p className="mt-2 text-sm text-muted">{skill.myLevel ? t("skills.yourLevel", { level: levelName(t, skill.myLevel.level, skill.myLevel.name) }) : t("skills.noLevel")}</p>
          )}
          <LevelTrack levels={skill.levels} className="mt-5 max-w-md" />
        </header>

        <section aria-labelledby="objectives-heading">
          <h2 id="objectives-heading" className="font-display text-lg font-semibold tracking-wide">
            {t("skills.objectives")}
          </h2>
          <ul className="mt-2 grid list-disc gap-1 pl-5 text-sm text-foreground/85">
            {skillObjectives(t, skill.code, skill.learningObjectives).map((objective) => (
              <li key={objective}>{objective}</li>
            ))}
          </ul>
          {skill.prerequisites.length > 0 && (
            <p className="mt-3 text-sm text-muted">
              {t("skills.beforeStart")}{" "}
              {skill.prerequisites.map((p, i) => (
                <span key={p.skillCode}>
                  {i > 0 && ", "}
                  <Link to={`/skills/${p.skillCode}`} className={cn("underline underline-offset-4", p.met ? "text-success" : "text-foreground")}>
                    {skillName(t, { code: p.skillCode, name: p.skillName })}
                  </Link>{" "}
                  {t("skills.atLevel", { level: levelName(t, p.level) })}
                  {p.met ? ` ${t("skills.done")}` : ""}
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

        <ol className="grid gap-3" aria-label={t("skills.levels")}>
          {skill.levels.map((level) => (
            <LevelCard
              key={level.level}
              skill={skill}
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
              {t("skills.mentorReviews")}
            </h2>
            <ul className="mt-2 divide-y divide-line/70">
              {requests.map((r) => (
                <li key={r.id} className="py-2.5 text-sm">
                  <div className="flex flex-wrap justify-between gap-2">
                    <span>{levelName(t, r.level)}</span>
                    <span className="text-muted">{t(`skills.requestStatus.${r.status}`)}</span>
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
              {t("skills.signInLink")}
            </Link>{" "}
            {t("skills.signInDetailRest")}
          </p>
        )}
      </div>
    </main>
  );
}
