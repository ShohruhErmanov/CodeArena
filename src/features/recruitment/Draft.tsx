import { Check, CircleAlert } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { Section } from "@/features/companies/parts";
import { useT } from "@/i18n";
import type { Application } from "./api";
import { SkillEvidence } from "./parts";
import { RESUME_PATH } from "./paths";

const LETTER_MAX = 1500;

/** An application that is not sent yet: the CV, the evidence, a letter, and why it can or cannot go. */
export function Draft({ application: { standing, letter: stored, aiRule, company }, busy, onLetter, onSend }: {
  application: Application;
  busy: boolean;
  onLetter: (letter: string) => Promise<boolean>;
  onSend: (letter: string | null) => void;
}) {
  const t = useT();
  const [letter, setLetter] = useState(stored);
  const [saved, setSaved] = useState(false);
  if (!standing) return null;
  const { missing, eligibility, open } = standing;
  const ready = missing.length === 0;
  const changed = letter.trim() !== stored;
  return (
    <div className="grid gap-8">
      <Section title={t("recruitment.draft.title")}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="grid gap-1.5">
            <p className="flex items-center gap-2 font-medium">
              {ready ? <Check aria-hidden="true" className="size-4 text-success" /> : <CircleAlert aria-hidden="true" className="size-4 text-accent" />}
              {t(ready ? "recruitment.draft.cvReady" : "recruitment.draft.cvMissing")}
            </p>
            {!ready && <ul className="grid list-disc gap-1 pl-10 text-sm text-foreground/85">{missing.map((gap) => <li key={gap}>{t(`recruitment.cv.missing.${gap}`)}</li>)}</ul>}
          </div>
          <Link to={RESUME_PATH} className={buttonVariants({ variant: "secondary" })}>{t("recruitment.draft.openCv")}</Link>
        </div>
      </Section>
      <Section title={t("recruitment.draft.skills")}><SkillEvidence eligibility={eligibility} /></Section>
      <Field id="letter" label={t("recruitment.draft.letter")} hint={t("recruitment.draft.letterHint")} count={`${letter.length}/${LETTER_MAX}`}>
        <textarea id="letter" rows={7} maxLength={LETTER_MAX} value={letter} aria-describedby="letter-hint" className={inputClass} onChange={(e) => { setLetter(e.target.value); setSaved(false); }} />
        <div className="flex items-center gap-3">
          <Button size="sm" variant="secondary" disabled={busy || !changed} onClick={() => void onLetter(letter).then(setSaved)}>{t("recruitment.draft.saveLetter")}</Button>
          <span role="status" className="text-sm text-muted">{saved && !changed && t("recruitment.draft.letterSaved")}</span>
        </div>
      </Field>
      <Section title={t("recruitment.draft.ai", { company: company.name })}><p className="max-w-[70ch] text-foreground/85">{aiRule}</p></Section>
      <div className="grid justify-items-start gap-2 border-t border-line pt-6">
        <Button disabled={busy || !ready || !eligibility.eligible || !open} onClick={() => onSend(changed ? letter : null)}>{t("recruitment.draft.send")}</Button>
        <p className="text-sm text-muted">{open ? t("recruitment.draft.sendNote") : t("recruitment.draft.closed")}</p>
      </div>
    </div>
  );
}
