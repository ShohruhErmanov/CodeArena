import { Plus, X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { Section } from "@/features/companies/parts";
import { LANGUAGE_LEVELS, recruitmentApi, useResume, type LanguageLevel, type Period, type Resume, type ResumeContent } from "@/features/recruitment/api";
import { Facts } from "@/features/recruitment/parts";
import { useT } from "@/i18n";
import { skillName } from "@/i18n/content";
import { describeApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";

/** Limits of backend/src/modules/recruitment/dto/recruitment.dto.ts. */
const MAX = { objective: 600, skills: 12, education: 5, experience: 5, languages: 6 } as const;
const THIS_YEAR = new Date().getFullYear();
const EMPTY: ResumeContent = { objective: "", skills: [], education: [], experience: [], languages: [], githubUrl: null, portfolioUrl: null };
const NEW = {
  education: { place: "", subject: "", from: THIS_YEAR, to: null },
  experience: { place: "", role: "", about: "", from: THIS_YEAR, to: null },
  languages: { name: "", level: "B1" as LanguageLevel },
};
type ListKey = keyof typeof NEW;

function Years({ id, value, onChange }: { id: string; value: Period; onChange: (change: Partial<Period>) => void }) {
  const t = useT();
  return (
    <>
      <Field id={`${id}-from`} label={t("recruitment.cv.from")}>
        <input id={`${id}-from`} type="number" required min={1950} max={THIS_YEAR + 1} value={value.from || ""} onChange={(e) => onChange({ from: Number(e.target.value) })} className={inputClass} />
      </Field>
      <Field id={`${id}-to`} label={t("recruitment.cv.to")} hint={t("recruitment.cv.now")}>
        <input id={`${id}-to`} type="number" min={value.from || 1950} max={THIS_YEAR + 10} value={value.to ?? ""} aria-describedby={`${id}-to-hint`} onChange={(e) => onChange({ to: e.target.value === "" ? null : Number(e.target.value) })} className={inputClass} />
      </Field>
    </>
  );
}

/** Entries that can be added and taken away. */
function Entries<T>({ title, hint, items, max, onAdd, onRemove, children }: { title: string; hint?: string; items: readonly T[]; max: number; onAdd: () => void; onRemove: (index: number) => void; children: (item: T, index: number) => ReactNode }) {
  const t = useT();
  return (
    <Section title={title}>
      {hint && <p className="max-w-[70ch] text-sm text-muted">{hint}</p>}
      {items.map((item, i) => (
        <fieldset key={i} className="relative grid gap-3 rounded-xl border border-line p-4 pr-14 sm:grid-cols-2">
          <legend className="sr-only">{t("recruitment.cv.entry", { number: i + 1 })}</legend>
          {children(item, i)}
          <Button size="icon" variant="ghost" className="absolute top-2 right-2" onClick={() => onRemove(i)} aria-label={t("recruitment.cv.remove", { name: t("recruitment.cv.entry", { number: i + 1 }) })}><X /></Button>
        </fieldset>
      ))}
      {items.length < max && <Button variant="secondary" className="justify-self-start" aria-label={`${t("recruitment.cv.add")}: ${title}`} onClick={onAdd}><Plus /> {t("recruitment.cv.add")}</Button>}
    </Section>
  );
}

function ResumeForm({ resume, onSaved }: { resume: Resume; onSaved: (resume: Resume) => void }) {
  const t = useT();
  const [values, setValues] = useState<ResumeContent>(resume.content ?? EMPTY);
  const [state, setState] = useState<"same" | "changed" | "saving" | "saved">("same");
  const [problem, setProblem] = useState<string | null>(null);
  const set = (change: Partial<ResumeContent>) => {
    setValues((v) => ({ ...v, ...change }));
    setState("changed");
  };
  const list = <K extends ListKey>(key: K) => {
    const items = values[key] as (typeof NEW)[K][];
    const put = (next: unknown[]) => set({ [key]: next } as Partial<ResumeContent>);
    return {
      add: () => put([...items, NEW[key]]),
      remove: (index: number) => put(items.filter((_, i) => i !== index)),
      change: (index: number, change: object) => put(items.map((item, i) => (i === index ? { ...item, ...change } : item))),
    };
  };
  const [education, experience, languages] = [list("education"), list("experience"), list("languages")];
  const toggle = (code: string) => set({ skills: values.skills.includes(code) ? values.skills.filter((c) => c !== code) : [...values.skills, code] });

  async function save(event: FormEvent) {
    event.preventDefault();
    setState("saving");
    setProblem(null);
    try {
      onSaved(await recruitmentApi.saveResume(values));
      setState("saved");
    } catch (e) {
      setProblem(describeApiError(e));
      setState("changed");
    }
  }

  return (
    <form onSubmit={save} className="grid content-start gap-8">
      <Field id="objective" label={t("recruitment.cv.objective")} hint={t("recruitment.cv.objectiveHint")} count={`${values.objective.length}/${MAX.objective}`}>
        <textarea id="objective" rows={4} maxLength={MAX.objective} value={values.objective} aria-describedby="objective-hint" onChange={(e) => set({ objective: e.target.value })} className={inputClass} />
      </Field>

      <fieldset className="grid gap-3">
        <legend className="flex w-full items-baseline justify-between text-sm font-medium">{t("recruitment.cv.skills")}<span className="text-xs font-normal text-muted tabular-nums">{values.skills.length}/{MAX.skills}</span></legend>
        <p className="text-xs text-muted">{t("recruitment.cv.skillsHint", { max: MAX.skills })}</p>
        <div className="flex flex-wrap gap-1.5">
          {resume.skillOptions.map((s) => {
            const on = values.skills.includes(s.code);
            return <button key={s.code} type="button" aria-pressed={on} disabled={!on && values.skills.length >= MAX.skills} onClick={() => toggle(s.code)} className={cn("rounded-md border px-2.5 py-1 text-sm disabled:opacity-40", on ? "border-primary bg-primary/15" : "border-line text-muted hover:border-line-strong hover:text-foreground")}>{skillName(t, s)}</button>;
          })}
        </div>
      </fieldset>

      <Entries title={t("recruitment.cv.education")} items={values.education} max={MAX.education} onAdd={education.add} onRemove={education.remove}>
        {(e, i) => (
          <>
            <Field id={`education-${i}-place`} label={t("recruitment.cv.place")}><input id={`education-${i}-place`} required minLength={2} maxLength={100} value={e.place} onChange={(x) => education.change(i, { place: x.target.value })} className={inputClass} /></Field>
            <Field id={`education-${i}-subject`} label={t("recruitment.cv.subject")}><input id={`education-${i}-subject`} maxLength={100} value={e.subject} onChange={(x) => education.change(i, { subject: x.target.value })} className={inputClass} /></Field>
            <Years id={`education-${i}`} value={e} onChange={(change) => education.change(i, change)} />
          </>
        )}
      </Entries>

      <Entries title={t("recruitment.cv.experience")} hint={t("recruitment.cv.experienceHint")} items={values.experience} max={MAX.experience} onAdd={experience.add} onRemove={experience.remove}>
        {(e, i) => (
          <>
            <Field id={`experience-${i}-place`} label={t("recruitment.cv.company")}><input id={`experience-${i}-place`} required minLength={2} maxLength={100} value={e.place} onChange={(x) => experience.change(i, { place: x.target.value })} className={inputClass} /></Field>
            <Field id={`experience-${i}-role`} label={t("recruitment.cv.role")}><input id={`experience-${i}-role`} required minLength={2} maxLength={100} value={e.role} onChange={(x) => experience.change(i, { role: x.target.value })} className={inputClass} /></Field>
            <Years id={`experience-${i}`} value={e} onChange={(change) => experience.change(i, change)} />
            <div className="sm:col-span-2"><Field id={`experience-${i}-about`} label={t("recruitment.cv.about")}><textarea id={`experience-${i}-about`} rows={3} maxLength={400} value={e.about} onChange={(x) => experience.change(i, { about: x.target.value })} className={inputClass} /></Field></div>
          </>
        )}
      </Entries>

      <Entries title={t("recruitment.cv.languages")} items={values.languages} max={MAX.languages} onAdd={languages.add} onRemove={languages.remove}>
        {(l, i) => (
          <>
            <Field id={`language-${i}-name`} label={t("recruitment.cv.language")}><input id={`language-${i}-name`} required minLength={2} maxLength={40} value={l.name} onChange={(x) => languages.change(i, { name: x.target.value })} className={inputClass} /></Field>
            <Field id={`language-${i}-level`} label={t("recruitment.cv.languageLevel")}>
              <select id={`language-${i}-level`} value={l.level} onChange={(x) => languages.change(i, { level: x.target.value })} className={inputClass}>
                {LANGUAGE_LEVELS.map((level) => <option key={level} value={level}>{t(`recruitment.cv.levels.${level}`)}</option>)}
              </select>
            </Field>
          </>
        )}
      </Entries>

      <Section title={t("recruitment.cv.links")}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="github" label={t("recruitment.cv.github")}><input id="github" type="url" pattern="https://(www\.)?[gG]it[hH]ub\.com/.*" placeholder="https://github.com/you" maxLength={300} value={values.githubUrl ?? ""} onChange={(e) => set({ githubUrl: e.target.value || null })} className={inputClass} /></Field>
          <Field id="portfolio" label={t("recruitment.cv.portfolio")}><input id="portfolio" type="url" pattern="https://.*" placeholder="https://" maxLength={300} value={values.portfolioUrl ?? ""} onChange={(e) => set({ portfolioUrl: e.target.value || null })} className={inputClass} /></Field>
        </div>
      </Section>

      <div className="sticky bottom-0 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line bg-background py-4">
        <Button type="submit" disabled={state === "saving" || state === "same" || state === "saved"}>{t("recruitment.cv.save")}</Button>
        {problem ? <p role="alert" className="text-sm text-danger">{problem}</p> : <p role="status" className="text-sm text-muted">{state === "changed" ? t("recruitment.cv.unsaved") : state === "saved" ? t("recruitment.cv.saved") : null}</p>}
      </div>
    </form>
  );
}

/** The CV: what the player writes, beside what the records show. */
export default function ResumePage() {
  const t = useT();
  const { data, error, accept, reload } = useResume();
  return (
    <main className="flex-1 overflow-y-auto">
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 sm:px-6">
        <header>
          <h1 className="font-display text-3xl font-semibold tracking-wide sm:text-4xl">{t("recruitment.cv.title")}</h1>
          <p className="mt-2 max-w-2xl text-foreground/85">{t("recruitment.cv.lead")}</p>
        </header>
        {!data ? (error ? (
          <div className="grid justify-items-start gap-3"><p role="alert">{error}</p><Button variant="secondary" onClick={reload}>{t("recruitment.retry")}</Button></div>
        ) : <p role="status" className="text-sm text-muted">{t("recruitment.loading")}</p>) : (
          <>
            <section className={cn("rounded-xl border px-4 py-3 text-sm sm:px-5", data.missing.length > 0 ? "border-accent/40 bg-accent/10" : "border-success/40 bg-success/10")}>
              {data.missing.length > 0 ? (
                <>
                  <p className="font-medium">{t("recruitment.cv.missingTitle")}</p>
                  <ul className="mt-1.5 grid list-disc gap-1 pl-5">{data.missing.map((gap) => <li key={gap}>{t(`recruitment.cv.missing.${gap}`)}</li>)}</ul>
                </>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p>{t("recruitment.cv.complete")} {t("recruitment.cv.applied")}</p>
                  <Link to="/career/vacancies" className={buttonVariants({ variant: "secondary", size: "sm" })}>{t("recruitment.cv.findJob")}</Link>
                </div>
              )}
            </section>
            <div className="grid gap-10 md:grid-cols-[minmax(0,1fr)_18rem]">
              <ResumeForm resume={data} onSaved={accept} />
              <aside className="grid content-start gap-5 rounded-xl border border-line bg-surface-solid p-5">
                <div>
                  <h2 className="font-display text-lg font-semibold tracking-wide">{t("recruitment.cv.facts.title")}</h2>
                  <p className="text-sm text-muted">{t("recruitment.cv.facts.note")}</p>
                </div>
                <Facts facts={data.facts} />
              </aside>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
