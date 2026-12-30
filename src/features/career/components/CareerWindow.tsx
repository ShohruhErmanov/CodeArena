import { useInteractionStore } from "@/features/locations/interactions/interactionStore";
import { useSessionStore } from "@/features/session/sessionStore";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { useCareerStore, type CareerView } from "../store";
import { GUIDE } from "../guidePlace";
import { Briefing } from "./Briefing";
import { CareerPath } from "./CareerPath";
import { Dialog } from "./Dialog";
import { GuideTalk } from "./GuideTalk";
import { Messages } from "./Messages";
import { Missions } from "./Missions";

const TABS = ["missions", "path"] as const;

/** The guide's words, the missions with the career path, or the messages. The player stands still meanwhile (career store). */
export default function CareerWindow({ view }: { view: CareerView }) {
  const t = useT();
  const { open, close } = useCareerStore.getState();
  const signedIn = useSessionStore((s) => s.status === "authenticated");
  // Whoever stands beside the guide needs no phone.
  const beside = useInteractionStore((s) => s.nearbyId === GUIDE.id);
  if (view === "briefing") return <Dialog kind="talk" firm title={t(beside ? "career.guide.name" : "career.brief.phone")} onClose={close}><Briefing /></Dialog>;
  if (view === "guide") return <Dialog kind="talk" title={t("career.guide.name")} onClose={close}><GuideTalk /></Dialog>;
  if (view === "messages") return <Dialog title={t("career.messages.title")} onClose={close}><Messages /></Dialog>;
  return (
    <Dialog
      title={t("career.tutorial.title")}
      onClose={close}
      tabs={
        <nav aria-label={t("career.tutorial.sections")} className="flex shrink-0 gap-1 border-b border-line px-3 pt-2 sm:px-4">
          {TABS.map((id) => (
            <button key={id} type="button" aria-current={id === view ? "page" : undefined} onClick={() => open(id)} className={cn("border-b-2 px-2.5 py-2 text-sm whitespace-nowrap", id === view ? "border-primary font-semibold" : "border-transparent text-muted hover:text-foreground")}>
              {t(`career.tutorial.tabs.${id}`)}
            </button>
          ))}
        </nav>
      }
    >
      {view === "path" ? <CareerPath /> : signedIn ? <Missions /> : <p className="text-sm">{t("career.tutorial.signIn")}</p>}
    </Dialog>
  );
}
