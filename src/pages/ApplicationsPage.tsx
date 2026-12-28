import { MyApplications } from "@/features/recruitment/parts";
import { useT } from "@/i18n";

/** Every job application of the player. */
export default function ApplicationsPage() {
  const t = useT();
  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-8 sm:px-6">
        <header>
          <h1 className="font-display text-3xl font-semibold tracking-wide sm:text-4xl">{t("recruitment.list.title")}</h1>
          <p className="mt-2 text-foreground/85">{t("recruitment.list.lead")}</p>
        </header>
        <MyApplications />
      </div>
    </main>
  );
}
