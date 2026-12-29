import { Badge, type BadgeProps } from "@/components/ui/badge";
import { skillOf } from "@/features/recruitment/words";
import { useT } from "@/i18n";
import type { TicketState, TicketSummary } from "./api";

const TONE: Record<TicketState, BadgeProps["tone"]> = { ASSIGNED: "neutral", IN_PROGRESS: "info", CHANGES_REQUESTED: "warning", QA_FAILED: "warning", APPROVED: "success", COMPLETED: "success", BACKLOG: "neutral", CANCELLED: "neutral" };
export const TicketBadge = ({ state }: { state: TicketState }) => <Badge tone={TONE[state]}>{useT()(`work.state.${state}`)}</Badge>;

const SIZE = { 1: "small", 2: "medium", 3: "large" } as const;

/** How hard it is, for which level it was written, what it exercises and brings, in one quiet line. */
export function About({ ticket: { difficulty, level, xp, skills } }: { ticket: TicketSummary }) {
  const t = useT();
  return <>{t(`work.difficulty.${SIZE[difficulty]}`)}. {t(`career.level.${level}`)}. {skills.map((s) => skillOf(t, s)).join(", ")}. {t("work.xp", { xp })}</>;
}

export const Alert = ({ children }: { children: string | null }) => children && <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">{children}</p>;

/** Said wherever work is shown: what is real here and what is not. */
export const Simulated = () => <p className="max-w-[75ch] text-sm text-muted">{useT()("work.simulated")}</p>;
