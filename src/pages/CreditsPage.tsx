import { ExternalLink } from "lucide-react";
import { useT } from "@/i18n";
import birdCredits from "@/three/loaders/birdCredits.json";
import dealershipCredits from "@/three/loaders/dealershipCredits.json";
import openWorldCredits from "@/three/loaders/openWorldCredits.json";
import { shippedExternalAssets, type ExternalAsset } from "@/three/loaders/externalAssets";

const linkClass = "inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline";

/** /credits: every third-party model in use with its author, licence and source, as their licences require. */
export default function CreditsPage({ assets = shippedExternalAssets() }: { assets?: readonly ExternalAsset[] }) {
  const t = useT();
  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="font-display text-3xl font-semibold tracking-wide">{t("credits.title")}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">{t("credits.intro")}</p>
        {assets.length === 0 ? (
          <p className="mt-6 rounded-lg border border-line bg-surface px-4 py-3 text-sm">{t("credits.empty")}</p>
        ) : (
          <ul className="mt-6 grid gap-3">
            {assets.map((a) => (
              <li key={a.id} className="rounded-xl border border-line bg-surface p-4 text-sm">
                <p className="font-semibold">
                  <a href={a.source.url} target="_blank" rel="noopener noreferrer nofollow" className={linkClass}>
                    {a.source.title} <ExternalLink aria-hidden="true" className="size-3.5" />
                  </a>
                </p>
                <p className="mt-1 text-muted">
                  {t("credits.by", { author: "" })}
                  <a href={a.source.author.profileUrl} target="_blank" rel="noopener noreferrer nofollow" className={linkClass}>
                    {a.source.author.displayName}
                  </a>
                </p>
                <p className="mt-1">
                  {t("credits.license")}:{" "}
                  {a.source.license.url ? (
                    <a href={a.source.license.url} target="_blank" rel="noopener noreferrer nofollow" className={linkClass}>
                      {a.source.license.label}
                    </a>
                  ) : (
                    a.source.license.label
                  )}
                </p>
                {a.modified && <p className="mt-1 text-xs text-muted">{t("credits.modified")}</p>}
              </li>
            ))}
          </ul>
        )}
        <h2 className="mt-10 font-display text-xl font-semibold tracking-wide">{t("credits.openWorldTitle")}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{t("credits.openWorldIntro")}</p>
        <ul className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {[...openWorldCredits, ...dealershipCredits, ...birdCredits].map((c) => (
            <li key={`${c.source} ${c.title}`}>
              <a href={c.source} target="_blank" rel="noopener noreferrer nofollow" className={linkClass}>
                {c.title}
              </a>{" "}
              <span className="text-muted">{t("credits.by", { author: c.author })}, </span>
              <a href={c.licenceUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-muted underline underline-offset-2 hover:text-foreground">
                {c.licence}
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm leading-relaxed text-muted">{t("credits.trademarks")}</p>
      </div>
    </main>
  );
}
