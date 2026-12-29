import { Check } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { GROWTH_PATH, JOB_PATH } from "@/features/employment/paths";
import { PAY_PATH } from "@/features/payroll/paths";
import { applicationPath } from "@/features/recruitment/paths";
import { WORK_PATH } from "@/features/work/paths";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { useCareerStore } from "../store";
import { messageText } from "../words";
import { Problem, Waiting } from "./Status";

const REVIEWS = ["REVIEW_DONE", "TAKEN_ON", "PROMOTED", "PAY_RAISED"];

/** Everything the city has told the player, newest first, until it is read and after. */
export function Messages() {
  const { t, locale, number, dateTime } = useI18n();
  const inbox = useCareerStore((s) => s.inbox);
  const { read, readAll, moreMessages } = useCareerStore.getState();
  if (!inbox) return <Waiting />;
  if (inbox.items.length === 0) return <p className="py-6 text-center text-sm text-muted">{t("career.messages.none")}</p>;
  return (
    <div className="grid gap-3">
      <Problem />
      {inbox.unread > 0 && <Button size="sm" variant="secondary" className="justify-self-end" onClick={() => void readAll()}><Check /> {t("career.messages.readAll")}</Button>}
      <ul className="grid gap-2">
        {inbox.items.map((message) => {
          const { title, text } = messageText(t, number, locale, message);
          const unread = message.readAt === null;
          const body = (
            <>
              <span className="flex items-baseline justify-between gap-3">
                <span className={cn("min-w-0", unread && "font-semibold")}>{title}</span>
                {unread && <span className="shrink-0 rounded-full bg-primary/25 px-2 py-0.5 text-xs">{t("career.messages.unread")}</span>}
              </span>
              <span className="mt-1 block text-sm leading-relaxed text-foreground/85">{text}</span>
              <time dateTime={message.createdAt} className="mt-1.5 block text-xs text-muted">{dateTime(message.createdAt)}</time>
            </>
          );
          return (
            <li key={message.id}>
              {unread ? (
                <button type="button" onClick={() => void read(message.id)} className="block w-full rounded-lg border border-primary/50 bg-primary/10 px-3 py-2.5 text-left hover:border-primary">{body}</button>
              ) : (
                <div className="rounded-lg border border-line px-3 py-2.5">{body}</div>
              )}
              {typeof message.params.application === "string" && (
                <Link to={applicationPath(message.params.application)} onClick={() => void read(message.id)} className="mt-1 inline-block px-3 text-sm underline underline-offset-4">{t("career.messages.application")}</Link>
              )}
              {message.type === "SALARY_PAID" && <Link to={PAY_PATH} onClick={() => void read(message.id)} className="mt-1 inline-block px-3 text-sm underline underline-offset-4">{t("payroll.open")}</Link>}
              {REVIEWS.includes(message.type) && <Link to={GROWTH_PATH} onClick={() => void read(message.id)} className="mt-1 inline-block px-3 text-sm underline underline-offset-4">{t("growth.open")}</Link>}
              {typeof message.params.contract === "string" && (
                <Link to={message.type === "SPRINT_CLOSED" ? WORK_PATH : JOB_PATH} onClick={() => void read(message.id)} className="mt-1 inline-block px-3 text-sm underline underline-offset-4">{t(message.type === "SPRINT_CLOSED" ? "employment.job.board" : "career.messages.job")}</Link>
              )}
            </li>
          );
        })}
      </ul>
      {inbox.items.length < inbox.total && <Button variant="secondary" className="justify-self-center" onClick={() => void moreMessages()}>{t("career.messages.more")}</Button>}
    </div>
  );
}
