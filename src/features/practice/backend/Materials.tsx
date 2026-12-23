import { ClipboardList } from "lucide-react";
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import { describeApiError } from "@/lib/api/client";
import { practiceApi, type CatalogLesson, type MaterialTrack, type StudyMaterial } from "../api";
import { Checklist } from "./Checklist";
import { Prose } from "./Prose";

type Load = { kind: "loading" } | { kind: "ready"; materials: StudyMaterial[] } | { kind: "error"; message: string };

/** Course-level study materials of a server-side building: overview, teacher guide and student checklist. */
export function Materials({ track, lessons }: { track: MaterialTrack; lessons: CatalogLesson[] }) {
  const { t, locale } = useI18n();
  const [load, setLoad] = useState<Load>({ kind: "loading" });

  useEffect(() => {
    let active = true;
    practiceApi
      .materials(track)
      .then((materials) => active && setLoad({ kind: "ready", materials }))
      .catch((e: unknown) => active && setLoad({ kind: "error", message: describeApiError(e) }));
    return () => {
      active = false;
    };
  }, [locale, track]);

  return (
    <section aria-labelledby="materials-heading" className="grid gap-3">
      <h2 id="materials-heading" className="area-accent flex items-center gap-2 font-display text-xl font-semibold">
        <ClipboardList aria-hidden="true" className="size-5" /> {t("practice.materials.title")}
      </h2>
      {load.kind === "loading" && <p role="status" className="text-sm text-muted">{t("practice.materials.loading")}</p>}
      {load.kind === "error" && (
        <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-sm">
          {t("practice.materials.failed")} {load.message}
        </p>
      )}
      {load.kind === "ready" && (
        <div className="grid gap-3">
          {load.materials.map((material) => (
            <details key={material.code} className="group rounded-xl border border-line bg-surface-solid p-4 text-sm">
              <summary className="cursor-pointer font-semibold">
                <span className="text-muted">{t(`practice.materials.kinds.${material.kind}`)} · </span>
                {material.title}
              </summary>
              <div className="mt-3 grid gap-4">
                <Prose text={material.intro} />
                {material.marked ? (
                  <Checklist track={track} material={material} lessons={lessons} />
                ) : (
                  material.sections.map((section, i) => (
                    <div key={i} className="grid gap-1.5">
                      <h3 className="font-display font-semibold">{section.heading}</h3>
                      <ul className="grid list-disc gap-1 pl-5">
                        {section.items.map((item, j) => (
                          <li key={j}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  ))
                )}
              </div>
            </details>
          ))}
        </div>
      )}
    </section>
  );
}
