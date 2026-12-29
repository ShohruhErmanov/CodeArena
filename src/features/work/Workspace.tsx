import { GitPullRequestArrow, Play } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { PracticeEditor } from "@/features/practice/editor/PracticeEditor";
import type { EditorFile } from "@/features/practice/editor/types";
import { ScriptPreview, type ScriptRun } from "@/features/practice/script/ScriptPreview";
import { keep, kept } from "@/features/recruitment/keep";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { LIMITS, type PullRequest, type Ticket, type WorkFile } from "./api";

const editorFiles = ({ file: name, environment, page, css }: WorkFile, code: string): EditorFile[] =>
  environment === "EXPRESS" ? [{ file: "node", name, value: code }] : [{ file: "js", name, value: code }, ...(environment === "DOM" ? [{ file: "html" as const, value: page, readOnly: true }, { file: "css" as const, value: css, readOnly: true }] : [])];

/** The code of a ticket and its pull request. What is not sent yet stays in this browser. */
export function Workspace({ ticket: { files, latest, branch, submissions }, keepAs, busy, onSubmit }: { ticket: Ticket; keepAs: string; busy: boolean; onSubmit: (request: PullRequest) => void }) {
  const t = useT();
  const [draft, setDraft] = useState<PullRequest>(() => {
    const own = kept<PullRequest>(keepAs);
    if (own?.files?.length === files.length) return own;
    const { title = "", description = "" } = submissions[0] ?? {};
    return { title, description, files: files.map((f) => latest?.find((l) => l.file === f.file)?.code ?? f.starter) };
  });
  const [at, setAt] = useState(0);
  const [run, setRun] = useState<(ScriptRun & { at: number }) | null>(null);
  const change = (part: Partial<PullRequest>) => {
    const next = { ...draft, ...part };
    setDraft(next);
    keep(keepAs, next);
  };
  const file = files[at]!;
  const code = draft.files[at]!;
  const write = (value: string) => change({ files: draft.files.map((f, i) => (i === at ? value : f)) });
  const server = file.environment === "EXPRESS";
  const tooLong = files.filter((_, i) => draft.files[i]!.length > LIMITS.code);
  const ready = draft.title.trim() !== "" && draft.files.every((f) => f.trim() !== "") && tooLong.length === 0;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
      <section className="grid grid-cols-[minmax(0,1fr)] gap-3">
        <h2 className="font-display text-xl font-semibold tracking-wide">{t("work.code.title")}</h2>
        {files.length > 1 && (
          <div className="flex flex-wrap gap-1 border-b border-line">
            {files.map((f, i) => <button key={f.file} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={cn("-mb-px border-b-2 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-primary", i === at ? "border-primary font-medium" : "border-transparent text-muted hover:text-foreground")}>{f.file}</button>)}
          </div>
        )}
        <p className="max-w-[75ch] text-sm">{file.about}</p>
        <PracticeEditor key={file.file} files={editorFiles(file, code)} onChange={(f, value) => (f === "js" || f === "node") && write(value)} onReset={() => window.confirm(t("work.code.resetSure")) && write(file.starter)} />
        {server ? <p className="text-sm text-muted">{t("work.code.serverOnly")}</p> : (
          <>
            <Button variant="secondary" className="justify-self-start" onClick={() => setRun({ id: (run?.id ?? 0) + 1, at, html: file.page, css: file.css, js: code })}><Play /> {t("work.code.run")}</Button>
            {run?.at === at && <ScriptPreview environment={file.environment === "DOM" ? "JS_DOM" : "JS_CONSOLE"} run={run} width={null} />}
          </>
        )}
      </section>

      <form
        className="grid gap-4 rounded-xl border border-line bg-surface-solid p-4 sm:p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (ready && !busy) onSubmit(draft);
        }}
      >
        <div>
          <h2 className="font-display text-xl font-semibold tracking-wide">{t("work.pull.title")}</h2>
          <p className="text-sm text-muted">{t("work.pull.branch", { branch })}</p>
        </div>
        <Field id="pull-title" label={t("work.pull.name")} hint={t("work.pull.nameHint")}>
          <input id="pull-title" className={inputClass} aria-describedby="pull-title-hint" required maxLength={LIMITS.title} value={draft.title} onChange={(e) => change({ title: e.target.value })} />
        </Field>
        <Field id="pull-description" label={t("work.pull.description")} hint={t("work.pull.descriptionHint")}>
          <textarea id="pull-description" className={inputClass} aria-describedby="pull-description-hint" rows={4} maxLength={LIMITS.description} value={draft.description} onChange={(e) => change({ description: e.target.value })} />
        </Field>
        {tooLong.map((f) => <p key={f.file} role="alert" className="text-sm text-danger">{t("work.code.tooLong", { file: f.file })}</p>)}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Button type="submit" disabled={busy || !ready}><GitPullRequestArrow /> {t(submissions.length > 0 ? "work.pull.again" : "work.pull.send")}</Button>
          <p className="text-sm text-muted">{t("work.pull.free")}</p>
        </div>
      </form>
    </div>
  );
}
