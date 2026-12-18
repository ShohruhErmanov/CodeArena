import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import type { LadderRank, RankCode } from "@/features/developer/api";
import type { CategoryTree, SkillLevel } from "@/features/skills/api";
import { ApiRequestError, describeApiError } from "@/lib/api/client";
import { authoring, kinds, newPractical, root, toDraft, type Draft, type Detail } from "./model";
import { field, LevelOptions, panel, PracticalEditor, QuestionEditor } from "./ContentEditor";
import { useT } from "@/i18n";
import { categoryName, rankTitle, skillName } from "@/i18n/content";

export function Editor({ initial, tree, ranks }: { initial?: Detail; tree: CategoryTree[]; ranks: LadderRank[] }) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(() => toDraft(initial));
  const [dirty, setDirty] = useState(!initial);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const navigate = useNavigate();
  const t = useT();
  if (saved && saved.status !== "DRAFT") return <p>{t("authoring.readOnly")}</p>;
  function update(patch: Partial<Draft>) {
    setDraft({ ...draft, ...patch });
    setDirty(true);
    setErrors([]);
    setNotice("");
  }

  async function submit(action: "save" | "validate" | "preview" | "publish") {
    if (busy) return;
    if (action === "publish" && !window.confirm(t("authoring.confirmPublish"))) return;
    setBusy(true);
    setNotice("");
    setErrors([]);
    try {
      const row = dirty || !saved ? await authoring.save(draft, saved) : saved;
      setSaved(row);
      setDirty(false);
      if (!initial && action === "save") void navigate(root + "/" + row.id + "/edit", { replace: true });
      if (action === "preview") {
        void navigate(root + "/" + row.id + "/preview");
      } else if (action === "save") {
        setNotice(t("authoring.draftSaved"));
      } else {
        const result = await authoring.validate(row.id);
        if (!result.valid) setErrors(result.errors);
        else if (action === "publish") {
          await authoring.action(row, "publish");
          void navigate(root);
        } else setNotice(t("authoring.ready"));
      }
    } catch (e) {
      setErrors([e instanceof ApiRequestError ? describeApiError(e) : (e as Error).message]);
    } finally {
      setBusy(false);
    }
  }

  return <form className="grid min-w-0 gap-5 text-sm" onSubmit={(event) => { event.preventDefault(); void submit("save"); }}>
    <h1 className="font-display text-2xl">{saved ? t("authoring.editHeading", { version: saved.version }) : t("authoring.newAssessment")}</h1>
    <fieldset disabled={busy} className="grid min-w-0 gap-5">
      <section className={panel}>
        <label>{t("authoring.titleLabel")}<input className={field} maxLength={120} value={draft.title} onChange={(e) => update({ title: e.target.value })} /></label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label>{t("authoring.target")}<select className={field} disabled={(saved?.version ?? 1) > 1}
            value={draft.rankCode ? "rank:" + draft.rankCode : draft.skillCode}
            onChange={(e) => update(e.target.value.startsWith("rank:")
              ? { rankCode: e.target.value.slice(5) as RankCode, skillCode: undefined, level: undefined }
              : { skillCode: e.target.value, rankCode: undefined, level: draft.level ?? "BEGINNER" })}>
            <option value="">{t("authoring.chooseTarget")}</option>
            {tree.map((c) => <optgroup label={categoryName(t, c)} key={c.code}>{c.skills.map((s) => <option value={s.code} key={s.code}>{skillName(t, s)}</option>)}</optgroup>)}
            <optgroup label={t("authoring.technicalAssessment")}>{ranks.filter((r) => r.level > 1).map((r) => <option key={r.code} value={"rank:" + r.code}>{rankTitle(t, r)}</option>)}</optgroup>
          </select></label>
          {!draft.rankCode && <label>{t("authoring.skillLevel")}<select className={field} disabled={(saved?.version ?? 1) > 1} value={draft.level}
            onChange={(e) => update({ level: e.target.value as SkillLevel })}><LevelOptions /></select></label>}
          <label>{t("authoring.type")}<select className={field} value={draft.kind} onChange={(e) => {
            if ((draft.questions.length || draft.practical) && !window.confirm(t("authoring.confirmReplace"))) return;
            update(e.target.value === "PRACTICAL_CODE"
              ? { kind: "PRACTICAL_CODE", questions: [], practical: newPractical() }
              : { kind: "MULTIPLE_CHOICE", practical: undefined, questions: [] });
          }}>{Object.entries(kinds).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        </div>
        <label>{t("authoring.instructions")}<textarea className={field} rows={4} maxLength={4000} value={draft.instructions} onChange={(e) => update({ instructions: e.target.value })} /></label>
        <div className="grid gap-3 sm:grid-cols-3">
          <label>{t("authoring.timeLimit")}<input className={field} type="number" min={1} max={86400} placeholder={t("authoring.untimed")}
            value={draft.timeLimitSeconds ?? ""} onChange={(e) => update({ timeLimitSeconds: e.target.value ? +e.target.value : null })} /></label>
          <label>{t("authoring.passingScore")}<input className={field} type="number" min={1} max={100} value={draft.passingScore} onChange={(e) => update({ passingScore: +e.target.value })} /></label>
          <label>{t("authoring.attemptsPerDay")}<input className={field} type="number" min={1} max={100} value={draft.maxAttemptsPerDay} onChange={(e) => update({ maxAttemptsPerDay: +e.target.value })} /></label>
        </div>
      </section>
      {draft.practical
        ? <PracticalEditor value={draft.practical} onChange={(practical) => update({ practical })} />
        : <QuestionEditor questions={draft.questions} onChange={(questions) => update({ questions })} />}
    </fieldset>
    <footer className="sticky bottom-0 grid gap-2 border-t border-line bg-background py-3">
      {errors.length > 0 && <ul role="alert" className="max-h-32 overflow-auto text-danger">{errors.map((error, i) => <li key={i}>{error}</li>)}</ul>}
      <span role="status" className="text-muted">{busy ? t("authoring.working") : notice || (dirty ? t("authoring.unsaved") : t("authoring.saved"))}</span>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="secondary" disabled={busy}>{t("authoring.saveDraft")}</Button>
        <Button variant="outline" disabled={busy} onClick={() => void submit("validate")}>{t("authoring.validate")}</Button>
        <Button variant="outline" disabled={busy} onClick={() => void submit("preview")}>{t("authoring.preview")}</Button>
        <Button disabled={busy} onClick={() => void submit("publish")}>{t("authoring.publish")}</Button>
        {saved && <Link className="underline" to={root + "/" + saved.id + "/history"}>{t("authoring.history")}</Link>}
      </div>
    </footer>
  </form>;
}
