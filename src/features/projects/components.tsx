import { ExternalLink, ShieldCheck } from "lucide-react";
import { useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ProjectCategory, ProjectContent, Review, Tag, VerificationState } from "./api";
import { categoryLabel, coverPlan, CRITERION_NAMES, formatDateTime, isHttpsLink, RATING_LABEL, VERIFICATION } from "./model";
import { useT } from "@/i18n";
import { skillName } from "@/i18n/content";

/**
 * Generated cover: a block plan of the project, drawn from its id. There is no
 * upload system yet, so the cover is never a photo and never pretends to be one.
 */
export function ProjectCover({ seed, category, className }: { seed: string; category: ProjectCategory | null; className?: string }) {
  const cells = useMemo(() => coverPlan(seed), [seed]);

  return (
    <div className={cn("relative overflow-hidden bg-surface-raised", className)} aria-hidden="true">
      <svg viewBox="0 0 120 40" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <rect width="120" height="40" fill={`hsl(${cells.hue} 40% 12%)`} />
        {cells.blocks.map((b, i) => (
          <rect key={i} x={b.x * 10 + 1} y={b.y * 10 + 1} width={b.w * 10 - 2} height={b.h * 10 - 2} rx="1.5" fill={`hsl(${cells.hue} 70% 62%)`} fillOpacity={b.o} />
        ))}
      </svg>
      {category && <span className="absolute bottom-2 left-2 rounded bg-black/45 px-1.5 py-0.5 text-[11px] text-white/85">{categoryLabel(category)}</span>}
    </div>
  );
}

export function VerificationBadge({ state }: { state: VerificationState }) {
  const v = VERIFICATION[state];
  return (
    <Badge tone={v.tone} className="justify-self-start">
      {state === "VERIFIED" && <ShieldCheck aria-hidden="true" className="size-3.5" />}
      {v.label}
    </Badge>
  );
}

export function Tags({ items, label }: { items: Tag[]; label: string }) {
  if (items.length === 0) return null;
  return (
    <ul aria-label={label} className="flex flex-wrap gap-1.5">
      {items.map((t) => (
        <li key={t.code} className="rounded-md border border-line bg-surface-raised px-2 py-0.5 text-xs text-muted">
          {t.name}
        </li>
      ))}
    </ul>
  );
}

/** Renders a link only if it is https; anything else is shown as text, never as an href. */
export function SafeLink({ href, label }: { href: string | null; label: string }) {
  const t = useT();
  if (!href) return null;
  if (!isHttpsLink(href)) return <span className="text-sm text-muted">{t("projects.linkUnavailable", { label })}</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow ugc" className="inline-flex items-center gap-1.5 text-sm text-blue-200 underline underline-offset-4 hover:text-blue-100">
      {label}
      <ExternalLink aria-hidden="true" className="size-3.5" />
      <span className="sr-only">{t("projects.newTab")}</span>
    </a>
  );
}

export function Pager({ page, total, pageSize, onPage, label }: { page: number; total: number; pageSize: number; onPage: (page: number) => void; label: string }) {
  const t = useT();
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav aria-label={label} className="flex items-center gap-3 text-sm">
      <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        {t("projects.previous")}
      </Button>
      <span className="text-muted">{t("projects.pageOf", { page, pages })}</span>
      <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        {t("projects.next")}
      </Button>
    </nav>
  );
}

export function ErrorNote({ children }: { children: string | null }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm">
      {children}
    </p>
  );
}

export function Loading({ label }: { label?: string }) {
  const t = useT();
  return (
    <p role="status" className="py-10 text-center text-sm text-muted">
      {label ?? t("common.loading")}
    </p>
  );
}

const RATING_TONE = { MEETS: "text-success", PARTIALLY_MEETS: "text-violet-200", DOES_NOT_MEET: "text-danger", NOT_ASSESSED: "text-muted" } as const;

/** A mentor review as the developer reads it: decision, feedback, then each criterion. */
export function ReviewResult({ review }: { review: Review }) {
  const t = useT();
  return (
    <div className="grid gap-3">
      <p className="text-sm">
        <span className="font-medium">{t(`projects.result.${review.decision}`)}</span>
        <span className="text-muted"> {t("projects.byOn", { reviewer: review.reviewer, date: formatDateTime(review.createdAt) })}</span>
      </p>
      {review.feedback && <p className="whitespace-pre-line rounded-lg border border-line bg-surface-raised px-3 py-2 text-sm">{review.feedback}</p>}
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{t("projects.criteriaCaption")}</caption>
        <thead className="text-xs text-muted">
          <tr>
            <th scope="col" className="py-1 pr-3 font-normal">{t("projects.criterion")}</th>
            <th scope="col" className="py-1 pr-3 font-normal">{t("projects.ratingHeader")}</th>
            <th scope="col" className="py-1 font-normal">{t("projects.note")}</th>
          </tr>
        </thead>
        <tbody>
          {review.criteria.map((c) => (
            <tr key={c.criterion} className="border-t border-line align-top">
              <th scope="row" className="py-1.5 pr-3 font-normal">{CRITERION_NAMES[c.criterion] ?? c.criterion}</th>
              <td className={cn("py-1.5 pr-3 whitespace-nowrap", RATING_TONE[c.rating])}>{RATING_LABEL[c.rating] ?? c.rating}</td>
              <td className="py-1.5 text-muted">{c.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}


/** Project content (live or a submitted snapshot), rendered as escaped text. */
export function ProjectBody({ content }: { content: ProjectContent }) {
  const t = useT();
  return (
    <div className="grid gap-4">
      <p className="whitespace-pre-line text-sm leading-relaxed">{content.description}</p>
      <div className="grid gap-1.5">
        <h3 className="text-xs text-muted">{t("projects.technologies")}</h3>
        <Tags items={content.technologies} label={t("projects.technologies")} />
      </div>
      <div className="grid gap-1.5">
        <h3 className="text-xs text-muted">{t("projects.skillsItShows")}</h3>
        <Tags items={content.skills.map((s) => ({ ...s, name: skillName(t, s) }))} label={t("projects.skills")} />
      </div>
      {(content.repositoryUrl || content.demoUrl) && (
        <div className="flex flex-wrap gap-4">
          <SafeLink href={content.repositoryUrl} label={t("projects.repository")} />
          <SafeLink href={content.demoUrl} label={t("projects.liveDemo")} />
        </div>
      )}
    </div>
  );
}
