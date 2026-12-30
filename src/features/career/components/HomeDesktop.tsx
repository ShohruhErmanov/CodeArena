import { ArrowDownLeft, ArrowUpRight, BriefcaseBusiness, ExternalLink, FileText, House, IdCard, Mail, Package, Route, UserRound, Wallet, type LucideIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { buttonVariants } from "@/components/ui/button";
import { OpenVacancies } from "@/features/companies/parts";
import { Coins } from "@/features/economy/components/Coins";
import { useEconomyStore } from "@/features/economy/store";
import { clock, useNow } from "@/features/economy/useNow";
import { productName, signed, transactionText } from "@/features/economy/words";
import { Experience, MyJob } from "@/features/employment/parts";
import { useGarageStore } from "@/features/garage/store";
import HomeApp from "@/features/housing/components/HomeApp";
import { useHousingStore } from "@/features/housing/store";
import { MyApplications } from "@/features/recruitment/parts";
import { useSessionStore } from "@/features/session/sessionStore";
import { useI18n, useT } from "@/i18n";
import { cn } from "@/lib/utils";
import type { StepCode } from "../api";
import { currentStep, useCareerStore } from "../store";
import { CareerPath } from "./CareerPath";
import { Messages } from "./Messages";
import { Waiting } from "./Status";

type App = "profile" | "wallet" | "inventory" | "home" | "path" | "job" | "vacancies" | "applications" | "messages";
const APPS: readonly { id: App; icon: LucideIcon; step?: StepCode }[] = [
  { id: "profile", icon: UserRound, step: "open-profile" },
  { id: "wallet", icon: Wallet, step: "open-wallet" },
  { id: "inventory", icon: Package, step: "open-inventory" },
  { id: "home", icon: House },
  { id: "path", icon: Route },
  { id: "job", icon: IdCard },
  { id: "vacancies", icon: BriefcaseBusiness },
  { id: "applications", icon: FileText },
  { id: "messages", icon: Mail },
];

/** The program the current step asks for. */
const wanted = (step: StepCode | null): App | null => (step === "read-path" || step === "quiz" ? "path" : ((step && APPS.find((a) => a.step === step)?.id) ?? null));

const HEADING = "text-sm font-semibold";

function Profile() {
  const { t, date } = useI18n();
  const identity = useCareerStore((s) => s.identity);
  const name = useSessionStore((s) => s.user?.profile?.displayName);
  if (!identity) return <Waiting />;
  const rows = [
    [t("career.home.profile.level"), t(`career.level.${identity.level}`)],
    [t("career.home.profile.status"), t(`career.status.${identity.status}`)],
    [t("career.home.profile.experience"), <Experience key="experience" none={t("career.home.profile.noExperience")} />],
    [t("career.home.profile.home"), t(`housing.homes.${identity.home.code}.name`)],
    [t("career.home.profile.since"), date(identity.since)],
  ] as const;
  return (
    <div className="grid justify-items-start gap-4">
      <h3 className="font-display text-2xl font-semibold tracking-wide">{name}</h3>
      <dl className="grid w-full grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="text-muted">{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <Link to="/developer" className={buttonVariants({ variant: "secondary" })}><ExternalLink /> {t("career.home.profile.full")}</Link>
    </div>
  );
}

function WalletApp() {
  const { t, number, dateTime } = useI18n();
  const wallet = useEconomyStore((s) => s.wallet);
  if (!wallet) return <Waiting />;
  return (
    <div className="grid gap-4">
      <p className="text-sm text-muted">{t("economy.wallet.balance")}<br /><Coins value={wallet.balance} className="mt-1 font-display text-4xl font-semibold text-foreground" /></p>
      <h3 className={HEADING}>{t("career.home.wallet.recent")}</h3>
      <ul className="grid gap-1.5">
        {wallet.recent.map((x) => {
          const Icon = x.amount < 0 ? ArrowUpRight : ArrowDownLeft;
          return (
            <li key={x.id} className="flex items-center gap-3 rounded-lg border border-line px-3 py-2 text-sm">
              <Icon aria-hidden="true" className={cn("size-4 shrink-0", x.amount < 0 ? "text-accent" : "text-success")} />
              <span className="min-w-0 flex-1"><span className="block truncate">{transactionText(t, x)}</span><time dateTime={x.createdAt} className="text-xs text-muted">{dateTime(x.createdAt)}</time></span>
              <span className={cn("font-semibold tabular-nums", x.amount < 0 ? "text-accent" : "text-success")}>{signed(number, x.amount)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** What the player has: the things of the home, what was bought and still works, and the cars. All of it from the server. */
function Inventory() {
  const { t } = useI18n();
  const identity = useCareerStore((s) => s.identity);
  const effects = useEconomyStore((s) => s.wallet?.effects ?? null);
  const ahead = useEconomyStore((s) => s.serverAhead);
  const vehicles = useGarageStore((s) => s.garage?.vehicles);
  const furniture = useHousingStore((s) => s.housing?.furniture)?.filter((f) => f.owned) ?? [];
  const now = useNow() + ahead;
  if (!identity || !effects) return <Waiting />;
  const kept = effects.filter((e) => e.activeUntil === null || Date.parse(e.activeUntil) > now);
  return (
    <div className="grid gap-5">
      <section className="grid gap-2">
        <h3 className={HEADING}>{t("career.home.inventory.equipment")}</h3>
        <ul className="flex flex-wrap gap-2 text-sm">
          {identity.home.equipment.map((code) => <li key={code} className="rounded-lg border border-line px-3 py-1.5">{t(`career.home.inventory.items.${code}`)}</li>)}
        </ul>
        <p className="text-sm text-muted">{t("career.home.inventory.equipmentNote")}</p>
      </section>
      {furniture.length > 0 && (
        <section className="grid gap-2">
          <h3 className={HEADING}>{t("career.home.inventory.furniture")}</h3>
          <ul className="flex flex-wrap gap-2 text-sm">{furniture.map(({ code }) => <li key={code} className="rounded-lg border border-line px-3 py-1.5">{t(`housing.items.${code}`)}</li>)}</ul>
        </section>
      )}
      <section className="grid gap-2">
        <h3 className={HEADING}>{t("career.home.inventory.bought")}</h3>
        {kept.length === 0 ? <p className="text-sm text-muted">{t("career.home.inventory.noneBought")}</p> : (
          <ul className="grid gap-1.5 text-sm">
            {kept.map((e) => (
              <li key={`${e.productCode}:${e.activeUntil}`} className="flex justify-between gap-3 rounded-lg border border-line px-3 py-2">
                <span>{productName(t, e.productCode)}</span>
                <span className="text-muted tabular-nums">{e.activeUntil === null ? t("career.home.inventory.permanent") : clock(Date.parse(e.activeUntil) - now)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
      {vehicles && vehicles.length > 0 && (
        <section className="grid gap-2">
          <h3 className={HEADING}>{t("career.home.inventory.cars")}</h3>
          <ul className="grid gap-1.5 text-sm">
            {vehicles.map((v) => <li key={v.id} className="flex justify-between gap-3 rounded-lg border border-line px-3 py-2"><span>{v.model.name}</span><span className="font-mono text-muted">{v.plate}</span></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}

/** What the current mission asks for, on the screen of the computer as well. */
function NextStep({ step }: { step: StepCode }) {
  const t = useT();
  return (
    <div aria-live="polite" className="shrink-0 border-b border-line bg-primary/15 px-4 py-2 text-sm sm:px-5">
      <p className="font-semibold">{t(`career.steps.${step}`)}</p>
      <p className="text-foreground/80">{t(`career.hints.${step}`)}</p>
    </div>
  );
}

const VIEWS: Record<App, () => React.ReactNode> = { profile: Profile, wallet: WalletApp, inventory: Inventory, home: HomeApp, path: CareerPath, job: MyJob, vacancies: OpenVacancies, applications: MyApplications, messages: Messages };

/** The programs of the computer at home, in front of its wallpaper. */
export default function HomeDesktop() {
  const t = useT();
  const signedIn = useSessionStore((s) => s.status === "authenticated");
  const unread = useCareerStore((s) => s.inbox?.unread ?? 0);
  const step = useCareerStore((s) => currentStep(s.tutorial));
  const [app, setApp] = useState<App | null>(null);
  useEffect(() => useCareerStore.getState().note("use-computer"), []);
  const open = ({ id, step }: (typeof APPS)[number]) => {
    setApp(id);
    if (step) useCareerStore.getState().note(step);
  };
  const View = app && VIEWS[app];
  return (
    <div className="absolute inset-x-0 top-0 bottom-20 flex items-center justify-center p-3 sm:p-6">
      <div className="flex max-h-full w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-line bg-surface-solid shadow-[0_30px_80px_-20px_rgb(2_6_18/0.95)]">
        <h2 className="shrink-0 border-b border-line px-4 py-2.5 font-display text-lg font-semibold tracking-wide sm:px-5">{app ? t(`career.home.apps.${app}`) : t("career.home.computer")}</h2>
        {signedIn && step && <NextStep step={step} />}
        {signedIn ? (
          <div className="flex min-h-0 flex-1 flex-col sm:flex-row">
            <nav aria-label={t("career.home.computer")} className={cn("flex shrink-0 gap-1 overflow-x-auto p-2 [scrollbar-width:none] sm:flex-col", app ? "border-b border-line sm:w-44 sm:border-r sm:border-b-0" : "w-full")}>
              {!app && <p className="px-2 py-1.5 text-sm text-muted max-sm:hidden">{t("career.home.welcome")}</p>}
              {APPS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-current={item.id === app ? "page" : undefined}
                  onClick={() => open(item)}
                  className={cn("flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm whitespace-nowrap", item.id === app ? "bg-primary/25 font-semibold" : "hover:bg-white/5", item.id === wanted(step) && "ring-1 ring-primary ring-inset")}
                >
                  <item.icon aria-hidden="true" className="size-4 shrink-0 text-violet-200" />
                  {t(`career.home.apps.${item.id}`)}
                  {item.id === wanted(step) && " "}
                  {item.id === wanted(step) && <span className="ml-auto rounded-full bg-primary px-2 text-xs font-semibold">{t("career.home.now")}</span>}
                  {item.id === "messages" && unread > 0 && <span className="ml-auto rounded-full bg-accent px-1.5 text-xs font-semibold text-background tabular-nums">{unread}</span>}
                </button>
              ))}
            </nav>
            {View && <div key={app} className="min-h-0 flex-1 overflow-y-auto p-4 sm:min-h-80 sm:p-5"><View /></div>}
          </div>
        ) : (
          <div className="grid justify-items-start gap-4 p-5 text-sm">
            <p>{t("career.home.signIn")}</p>
            <Link to={`/signin?next=${encodeURIComponent("/")}`} className={buttonVariants()}>{t("auth.signIn")}</Link>
          </div>
        )}
      </div>
    </div>
  );
}
