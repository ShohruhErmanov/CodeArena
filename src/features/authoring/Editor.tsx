import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import type { LadderRank, RankCode } from "@/features/developer/api";
import type { CategoryTree, SkillLevel } from "@/features/skills/api";
import { ApiRequestError, describeApiError } from "@/lib/api/client";
import { authoring, kinds, newPractical, root, toDraft, type Draft, type Detail } from "./model";
import { field, LevelOptions, panel, PracticalEditor, QuestionEditor } from "./ContentEditor";

export function Editor({ initial, tree, ranks }: { initial?: Detail; tree: CategoryTree[]; ranks: LadderRank[] }) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(() => toDraft(initial));
  const [dirty, setDirty] = useState(!initial);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  const navigate = useNavigate();
  if (saved && saved.status !== "DRAFT") return <p>This version is read-only. Start a revision from the assessment list.</p>;
  function update(patch: Partial<Draft>) {
    setDraft({ ...draft, ...patch });
    setDirty(true);
    setErrors([]);
    setNotice("");
  }

  async function submit(action: "save" | "validate" | "preview" | "publish") {
    if (busy) return;
    if (action === "publish" && !window.confirm("Publish this version? This retires any previous version in this series.")) return;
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
        setNotice("Draft saved.");
      } else {
        const result = await authoring.validate(row.id);
        if (!result.valid) setErrors(result.errors);
        else if (action === "publish") {
          await authoring.action(row, "publish");
          void navigate(root);
        } else setNotice("Ready to publish.");
      }
    } catch (e) {
      setErrors([e instanceof ApiRequestError ? describeApiError(e) : (e as Error).message]);
    } finally {
      setBusy(false);
    }
  }

  return <form className="grid min-w-0 gap-5 text-sm" onSubmit={(event) => { event.preventDefault(); void submit("save"); }}>
    <h1 className="font-display text-2xl">{saved ? "Edit draft · v" + saved.version : "New assessment"}</h1>
    <fieldset disabled={busy} className="grid min-w-0 gap-5">
      <section className={panel}>
        <label>Title<input className={field} maxLength={120} value={draft.title} onChange={(e) => update({ title: e.target.value })} /></label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label>Target<select className={field} disabled={(saved?.version ?? 1) > 1}
            value={draft.rankCode ? "rank:" + draft.rankCode : draft.skillCode}
            onChange={(e) => update(e.target.value.startsWith("rank:")
              ? { rankCode: e.target.value.slice(5) as RankCode, skillCode: undefined, level: undefined }
              : { skillCode: e.target.value, rankCode: undefined, level: draft.level ?? "BEGINNER" })}>
            <option value="">Choose skill or rank</option>
            {tree.map((c) => <optgroup label={c.name} key={c.code}>{c.skills.map((s) => <option value={s.code} key={s.code}>{s.name}</option>)}</optgroup>)}
            <optgroup label="Technical assessment">{ranks.filter((r) => r.level > 1).map((r) => <option key={r.code} value={"rank:" + r.code}>{r.title}</option>)}</optgroup>
          </select></label>
          {!draft.rankCode && <label>Skill level<select className={field} disabled={(saved?.version ?? 1) > 1} value={draft.level}
            onChange={(e) => update({ level: e.target.value as SkillLevel })}><LevelOptions /></select></label>}
          <label>Assessment type<select className={field} value={draft.kind} onChange={(e) => {
            if ((draft.questions.length || draft.practical) && !window.confirm("Replace the current questions or tests?")) return;
            update(e.target.value === "PRACTICAL_CODE"
              ? { kind: "PRACTICAL_CODE", questions: [], practical: newPractical() }
              : { kind: "MULTIPLE_CHOICE", practical: undefined, questions: [] });
          }}>{Object.entries(kinds).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
        </div>
        <label>Instructions<textarea className={field} rows={4} maxLength={4000} value={draft.instructions} onChange={(e) => update({ instructions: e.target.value })} /></label>
        <div className="grid gap-3 sm:grid-cols-3">
          <label>Time limit (seconds)<input className={field} type="number" min={1} max={86400} placeholder="Untimed"
            value={draft.timeLimitSeconds ?? ""} onChange={(e) => update({ timeLimitSeconds: e.target.value ? +e.target.value : null })} /></label>
          <label>Passing score (%)<input className={field} type="number" min={1} max={100} value={draft.passingScore} onChange={(e) => update({ passingScore: +e.target.value })} /></label>
          <label>Attempts per 24 hours<input className={field} type="number" min={1} max={100} value={draft.maxAttemptsPerDay} onChange={(e) => update({ maxAttemptsPerDay: +e.target.value })} /></label>
        </div>
      </section>
      {draft.practical
        ? <PracticalEditor value={draft.practical} onChange={(practical) => update({ practical })} />
        : <QuestionEditor questions={draft.questions} onChange={(questions) => update({ questions })} />}
    </fieldset>
    <footer className="sticky bottom-0 grid gap-2 border-t border-line bg-background py-3">
      {errors.length > 0 && <ul role="alert" className="max-h-32 overflow-auto text-danger">{errors.map((error, i) => <li key={i}>{error}</li>)}</ul>}
      <span role="status" className="text-muted">{busy ? "Working…" : notice || (dirty ? "Unsaved changes" : "Draft saved")}</span>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="secondary" disabled={busy}>Save draft</Button>
        <Button variant="outline" disabled={busy} onClick={() => void submit("validate")}>Validate</Button>
        <Button variant="outline" disabled={busy} onClick={() => void submit("preview")}>Preview</Button>
        <Button disabled={busy} onClick={() => void submit("publish")}>Publish</Button>
        {saved && <Link className="underline" to={root + "/" + saved.id + "/history"}>History</Link>}
      </div>
    </footer>
  </form>;
}
