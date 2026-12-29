import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { WORK_PATH } from "@/features/work/paths";
import { useT } from "@/i18n";
import { Lines, Topics } from "./parts";
import { JOB_PATH } from "./paths";
import { isAwaited, type Workplace } from "./workplace";

/** Where to go next, for the card that says where one is. `floorOf`: the storey on which somebody can be talked to. */
export function NextOnFirstDay({ workplace: { now }, floorOf }: { workplace: Workplace; floorOf: (staffId: string) => number | null }) {
  const t = useT();
  if (!now || now.code === "enter-building") return null;
  const reachable = now.talk.flatMap(({ person }) => {
    const floor = person.staffId === null ? null : floorOf(person.staffId);
    return floor === null ? [] : [{ name: person.name, floor }];
  })[0];
  const meeting = now.code.startsWith("meet-");
  return (
    <div className="mt-2 max-w-60 border-t border-line pt-2 text-sm" role="status">
      <p>{!meeting ? t("employment.day.hud.desk") : reachable ? t("employment.day.hud.floor", reachable) : t("employment.day.hud.call", { name: now.talk[0]!.person.name })}</p>
      {(!meeting || !reachable) && <Link to={JOB_PATH} className="pointer-events-auto mt-1 inline-block underline underline-offset-4">{t("employment.day.hud.open")}</Link>}
    </div>
  );
}

/** At any computer of one's own company: the board, or on the first day the desk where the rest of it is done. */
export function MyDesk({ workplace: { now } }: { workplace: Workplace }) {
  const t = useT();
  return <Link to={now ? JOB_PATH : WORK_PATH} className={buttonVariants({ className: "mt-4" })}>{t(now ? "employment.day.hud.open" : "employment.job.board")}</Link>;
}

/** What a colleague says on the first day; afterwards one's own team speaks about the work, and the mentor answers questions too. Null for everybody else. */
export function ColleagueTalk({ workplace, staffId, onEnd }: { workplace: Workplace; staffId: string; onEnd: () => void }) {
  const t = useT();
  const { job, now, busy, problem, done } = workplace;
  if (now && isAwaited(workplace, staffId)) {
    const joining = [...new Set(now.talk.filter((l) => l.person.staffId !== staffId).map((l) => l.person.name))];
    return (
      <div className="mt-4 grid justify-items-start gap-4 text-sm">
        {joining.map((name) => <p key={name} className="text-muted">{t("employment.day.joined", { name })}</p>)}
        <Lines talk={now.talk} named={staffId} />
        {problem && <p role="alert">{problem}</p>}
        <Button disabled={busy} onClick={() => void done(now.code).then((ok) => ok && onEnd())}>{t("employment.day.met")}</Button>
      </div>
    );
  }
  // One person of the rooms can stand for two of the team.
  const says = now ? [] : job.team.filter((p) => p.staffId === staffId).map((person) => ({ person, text: person.says }));
  const mentor = job.mentor?.staffId === staffId ? job.mentor : null;
  if (says.length === 0 && !mentor) return null;
  return (
    <div className="mt-4 grid gap-4 text-sm">
      {says.length > 0 && <Lines talk={says} named={staffId} />}
      {mentor && <section className="grid gap-2"><h3 className="font-semibold">{t("employment.mentor.ask", { name: mentor.name })}</h3><Topics topics={mentor.topics} /></section>}
    </div>
  );
}
