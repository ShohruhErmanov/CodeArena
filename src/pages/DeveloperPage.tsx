import { refreshWallet } from "@/features/economy/store";
import { Check, Circle, Hourglass, LogOut } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { OUTFIT_ORDER, OUTFITS, SKIN_TONE_ORDER, SKIN_TONES } from "@/features/avatar/customization/appearance";
import { PLAYER_LOOK } from "@/features/avatar/assets";
import { useAvatarStore } from "@/features/avatar/stores/avatarStore";
import { developerApi, type Career, type CareerEvent, type DeveloperProfile, type LadderRank, type RequirementCheck } from "@/features/developer/api";
import { PROPERTY_PATH } from "@/features/ownership/paths";
import { useSessionStore } from "@/features/session/sessionStore";
import { skillsApi, type RankAssessment } from "@/features/skills/api";
import { describeApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { useI18n, useT, type TFunction } from "@/i18n";
import { assessmentTitle, rankDescription, rankTitle, requirementText } from "@/i18n/content";

function formatProgress(t: TFunction, check: RequirementCheck): string {
  if (typeof check.required === "boolean") return check.met ? t("developer.done") : t("developer.notYet");
  if (check.current === null) return t("developer.noReviewsYet", { required: check.required });
  return t("developer.progress", { current: Number(check.current), required: check.required });
}

/** Joining and promotions are worded here; an administrator's adjustment shows its own note. */
function careerEventText(t: TFunction, event: CareerEvent): string {
  if (event.eventType === "JOINED") return t("developer.joinedAs", { rank: event.toRank ? rankTitle(t, event.toRank) : t("content.ranks.INTERN.title") });
  if (event.eventType === "PROMOTED" && event.toRank) return t("developer.promotedEvent", { rank: rankTitle(t, event.toRank) });
  return event.note ?? event.eventType;
}

function RankLadder({ ranks, currentLevel }: { ranks: LadderRank[]; currentLevel: number }) {
  const t = useT();
  return (
    <ol aria-label={t("developer.ladder")} className="flex gap-1 overflow-x-auto pb-1">
      {ranks.map((rank) => {
        const reached = rank.level <= currentLevel;
        const current = rank.level === currentLevel;
        return (
          <li
            key={rank.code}
            aria-current={current ? "step" : undefined}
            className={cn(
              "min-w-[7.5rem] flex-1 rounded-md border px-3 py-2",
              current ? "border-primary bg-primary/15" : reached ? "border-primary/30 bg-primary/5" : "border-line",
            )}
          >
            <span className={cn("block h-1 rounded-full", reached ? "bg-primary" : "bg-line")} aria-hidden="true" />
            <span className={cn("mt-2 block text-sm leading-tight", current ? "font-semibold" : reached ? "" : "text-muted")}>{rankTitle(t, rank)}</span>
          </li>
        );
      })}
    </ol>
  );
}

function CheckRow({ check, pending, action }: { check: RequirementCheck; pending: boolean; action?: ReactNode }) {
  const t = useT();
  return (
    <li className="flex items-start gap-3 py-2.5">
      {check.met ? (
        <Check aria-label={t("developer.met")} className="mt-0.5 size-4 shrink-0 text-success" />
      ) : pending ? (
        <Hourglass aria-label={t("developer.notAvailable")} className="mt-0.5 size-4 shrink-0 text-accent" />
      ) : (
        <Circle aria-label={t("developer.notMet")} className="mt-0.5 size-4 shrink-0 text-muted" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm">{requirementText(t, check)}</p>
        {pending && !check.met && <p className="text-xs text-muted">{t("developer.trackingSoon")}</p>}
        {!check.met && action}
      </div>
      <span className="shrink-0 text-sm text-muted tabular-nums">{formatProgress(t, check)}</span>
    </li>
  );
}

/** Clothes and skin of the city's figure, for a character that can be dressed. */
function Look() {
  const t = useT();
  const appearance = useAvatarStore((s) => s.appearance);
  const setOutfit = useAvatarStore((s) => s.setOutfit);
  const setSkinTone = useAvatarStore((s) => s.setSkinTone);
  return (
    <>
      <fieldset className="mt-6">
        <legend className="text-sm font-medium">{t("developer.outfit")}</legend>
        <p className="mt-0.5 text-xs text-muted">{t("developer.outfitHint")}</p>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {OUTFIT_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={appearance.outfit === id}
              onClick={() => setOutfit(id)}
              className={cn(
                "flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                appearance.outfit === id ? "border-primary bg-primary/15" : "border-line hover:border-line-strong",
              )}
            >
              <span aria-hidden="true" className="size-3.5 rounded-full border border-white/20" style={{ background: OUTFITS[id].colors.hoodie }} />
              {t(`world.outfits.${id}`)}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-4">
        <legend className="mb-2 text-sm font-medium">{t("developer.skinTone")}</legend>
        <div className="flex gap-2">
          {SKIN_TONE_ORDER.map((id, index) => (
            <button
              key={id}
              type="button"
              aria-pressed={appearance.skinTone === id}
              aria-label={t("developer.skinToneN", { n: index + 1 })}
              onClick={() => setSkinTone(id)}
              className={cn("size-9 rounded-full border-2", appearance.skinTone === id ? "border-primary" : "border-transparent hover:border-line-strong")}
              style={{ background: SKIN_TONES[id] }}
            />
          ))}
        </div>
      </fieldset>
    </>
  );
}

function ProfileEditor({ profile, onSaved }: { profile: DeveloperProfile; onSaved: (profile: DeveloperProfile) => void }) {
  const t = useT();
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      const saved = await developerApi.updateProfile({
        displayName: String(form.get("displayName") ?? "").trim(),
        headline: String(form.get("headline") ?? "").trim(),
      });
      onSaved(saved);
      setMessage({ tone: "ok", text: t("developer.saved") });
    } catch (error) {
      setMessage({ tone: "error", text: describeApiError(error) });
    }
  }

  return (
    <section aria-labelledby="edit-heading" className="rounded-xl border border-line bg-surface-solid p-5">
      <h2 id="edit-heading" className="font-display text-lg font-semibold tracking-wide">
        {t("developer.profile")}
      </h2>
      <form onSubmit={onSubmit} className="mt-4 grid gap-4">
        <div className="grid gap-1.5">
          <label htmlFor="displayName" className="text-sm font-medium">
            {t("developer.displayName")}
          </label>
          <input id="displayName" name="displayName" defaultValue={profile.displayName} required minLength={3} maxLength={32} className="h-10 rounded-md border border-line bg-surface-raised px-3 text-sm" />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="headline" className="text-sm font-medium">
            {t("developer.headline")}
          </label>
          <input id="headline" name="headline" defaultValue={profile.headline ?? ""} maxLength={120} placeholder={t("developer.headlinePlaceholder")} className="h-10 rounded-md border border-line bg-surface-raised px-3 text-sm" />
        </div>
        <div className="flex items-center gap-3">
          <Button type="submit" size="sm">
            {t("developer.saveProfile")}
          </Button>
          {message && (
            <p role="status" className={cn("text-sm", message.tone === "ok" ? "text-success" : "text-danger")}>
              {message.text}
            </p>
          )}
        </div>
      </form>

      {PLAYER_LOOK.customizable && <Look />}
      <div className="mt-6 grid gap-1.5">
        <LanguageSwitcher showLabel className="flex-wrap" />
        <p className="text-xs text-muted">{t("common.language.profileHint")}</p>
      </div>
    </section>
  );
}

/** Developer Life: profile, career ladder, next-rank checklist (server-evaluated), history. */
export default function DeveloperPage() {
  const { t, number, date } = useI18n();
  const [profile, setProfile] = useState<DeveloperProfile | null>(null);
  const [career, setCareer] = useState<Career | null>(null);
  const [ranks, setRanks] = useState<LadderRank[]>([]);
  const [rankAssessments, setRankAssessments] = useState<RankAssessment[]>([]);
  const [startError, setStartError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [promotion, setPromotion] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [requesting, setRequesting] = useState(false);
  const signOut = useSessionStore((s) => s.signOut);
  const refreshSession = useSessionStore((s) => s.refresh);
  const navigate = useNavigate();

  // Bumped after actions that change server data; the effect below refetches.
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([developerApi.profile(), developerApi.career(), developerApi.ranks(), skillsApi.rankAssessments()])
      .then(([p, c, r, ra]) => {
        if (!active) return;
        setProfile(p);
        setCareer(c);
        setRanks(r);
        setRankAssessments(ra);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (active) setLoadError(describeApiError(error));
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function requestPromotion() {
    setRequesting(true);
    setPromotion(null);
    try {
      const result = await developerApi.requestPromotion();
      setPromotion({ tone: "ok", text: t("developer.promotedTo", { rank: rankTitle(t, result.rank) }) });
      void refreshSession();
      refreshWallet();
    } catch (error) {
      setPromotion({ tone: "error", text: describeApiError(error) });
    } finally {
      setReloadKey((key) => key + 1);
      setRequesting(false);
    }
  }

  if (loadError) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <p role="alert" className="max-w-md rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
          {loadError}
        </p>
      </main>
    );
  }
  if (!profile || !career) {
    return (
      <main className="flex flex-1 items-center justify-center text-sm text-muted" role="status">
        {t("developer.loading")}
      </main>
    );
  }

  const pending = new Set(career.evaluation?.pendingCapabilities ?? []);
  const openAssessment = rankAssessments.find((a) => a.open);

  async function startRankAssessment(id: number) {
    setStartError(null);
    try {
      const attempt = await skillsApi.startAttempt(id);
      navigate(`/assessments/attempts/${attempt.id}`);
    } catch (error) {
      setStartError(describeApiError(error));
    }
  }

  const actions: Partial<Record<RequirementCheck["kind"], ReactNode>> = {
    VERIFIED_SKILLS: (
      <Link to="/skills" className="mt-1 inline-block text-xs text-blue-200 underline underline-offset-4">
        {t("developer.verifySkills")}
      </Link>
    ),
    TECHNICAL_ASSESSMENT: openAssessment ? (
      <button type="button" onClick={() => void startRankAssessment(openAssessment.id)} className="mt-1 text-xs text-blue-200 underline underline-offset-4">
        {t("developer.takeAssessment", {
          title: assessmentTitle(t, openAssessment.title, { rank: openAssessment.targetRank }),
          minutes: Math.round((openAssessment.timeLimitSeconds ?? 0) / 60),
        })}
      </button>
    ) : undefined,
  };

  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-muted">{rankTitle(t, career.rank)}</p>
            <h1 className="font-display text-3xl font-semibold tracking-wide sm:text-4xl">{profile.displayName}</h1>
            {profile.headline && <p className="mt-1 text-foreground/85">{profile.headline}</p>}
            <p className="mt-2 text-sm text-muted">
              {t("developer.stats", { xp: number(profile.xp), balance: number(profile.xpBalance), rep: number(profile.rep), date: date(profile.memberSince) })}
              {profile.role !== "STUDENT" && (
                <Badge tone="info" className="ml-2">
                  {t(`developer.roles.${profile.role}`)}
                </Badge>
              )}
            </p>
            <Link to={PROPERTY_PATH} className="mt-2 inline-block text-blue-200 underline-offset-4 hover:underline">{t("ownership.open")}</Link>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => {
              await signOut();
              navigate("/", { replace: true });
            }}
          >
            <LogOut /> {t("auth.signOut")}
          </Button>
        </header>

        <section aria-labelledby="ladder-heading">
          <h2 id="ladder-heading" className="sr-only">
            {t("developer.ladder")}
          </h2>
          <RankLadder ranks={ranks} currentLevel={career.rank.level} />
        </section>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
          <section aria-labelledby="next-heading" className="rounded-xl border border-line bg-surface-solid p-5">
            {career.nextRank && career.evaluation ? (
              <>
                <h2 id="next-heading" className="font-display text-lg font-semibold tracking-wide">
                  {t("developer.toward", { rank: rankTitle(t, career.nextRank) })}
                </h2>
                <p className="mt-1 text-sm text-muted">{rankDescription(t, career.nextRank)}</p>
                <ul className="mt-3 divide-y divide-line/70 border-y border-line/70">
                  {career.evaluation.checks.map((check) => (
                    <CheckRow key={check.kind} check={check} pending={pending.has(check.kind)} action={actions[check.kind]} />
                  ))}
                </ul>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <Button onClick={requestPromotion} disabled={!career.evaluation.eligible || requesting}>
                    {requesting ? t("developer.checking") : t("developer.requestPromotion")}
                  </Button>
                  {!career.evaluation.eligible && <span className="text-sm text-muted">{t("developer.everyRequirement")}</span>}
                </div>
                {startError && (
                  <p role="alert" className="mt-3 text-sm text-danger">
                    {startError}
                  </p>
                )}
                {promotion && (
                  <p role="status" className={cn("mt-3 text-sm", promotion.tone === "ok" ? "text-success" : "text-danger")}>
                    {promotion.text}
                  </p>
                )}
              </>
            ) : (
              <h2 id="next-heading" className="font-display text-lg font-semibold tracking-wide">
                {t("developer.highestRank")}
              </h2>
            )}
          </section>

          <ProfileEditor profile={profile} onSaved={(saved) => {
            setProfile(saved);
            void refreshSession();
          }} />
        </div>

        <section aria-labelledby="history-heading" className="rounded-xl border border-line bg-surface-solid p-5">
          <h2 id="history-heading" className="font-display text-lg font-semibold tracking-wide">
            {t("developer.history")}
          </h2>
          <ol className="mt-3 grid gap-2">
            {career.history.map((event) => (
              <li key={event.id} className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span>
                  {careerEventText(t, event)}
                </span>
                <time dateTime={event.createdAt} className="text-muted">
                  {date(event.createdAt)}
                </time>
              </li>
            ))}
          </ol>
        </section>

        <p className="text-xs text-muted">{t("developer.disclaimer")}</p>
      </div>
    </main>
  );
}
