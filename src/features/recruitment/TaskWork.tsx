import { Check, Circle, MessageCircleQuestion, Play, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Prose } from "@/features/practice/backend/Prose";
import { PracticeEditor } from "@/features/practice/editor/PracticeEditor";
import type { EditorFile } from "@/features/practice/editor/types";
import { ScriptPreview, type ScriptRun } from "@/features/practice/script/ScriptPreview";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import type { CurrentTask } from "./api";
import { keep, kept } from "./keep";

/** One part of a task: what is asked, the editor, a run in the browser, and handing in. Only the server says what is met. */
export function TaskWork({ keepAs, person, task, busy, codeError, onHand, onHint, onNext }: {
  keepAs: string;
  person: string;
  task: CurrentTask;
  busy: boolean;
  codeError: string | null;
  onHand: (code: string) => void;
  onHint: () => void;
  onNext: () => void;
}) {
  const t = useT();
  const { current, submissions, part, parts, left } = task;
  const [code, setCode] = useState(() => kept<string>(keepAs) ?? submissions.at(-1)?.code ?? current.starter);
  const [run, setRun] = useState<ScriptRun | null>(null);
  const write = (next: string) => {
    setCode(next);
    keep(keepAs, next);
  };
  const server = current.environment === "EXPRESS";
  const files: EditorFile[] = server
    ? [{ file: "node", value: code }]
    : [{ file: "js", value: code }, ...(current.environment === "DOM" ? [{ file: "html" as const, value: current.page, readOnly: true }, { file: "css" as const, value: current.css, readOnly: true }] : [])];
  const latest = submissions.at(-1);
  const best = submissions.length > 0 ? Math.max(...submissions.map((s) => s.score)) : null;
  const last = part === parts.length - 1;
  return (
    <section className="grid grid-cols-[minmax(0,1fr)] gap-6">
      <header className="grid gap-2">
        <h2 className="font-display text-2xl font-semibold tracking-wide">{task.title}</h2>
        <div className="grid max-w-[70ch] gap-2 text-foreground/85"><Prose text={task.intro} /></div>
      </header>
      <div className="grid gap-3">
        <h3 className="text-lg font-medium">{t("recruitment.task.part", { number: part + 1, of: parts.length, title: current.title })}</h3>
        <div className="grid max-w-[70ch] gap-2"><Prose text={current.instructions} /></div>
      </div>

      {task.hintCost !== null && (task.hint ? (
        <p className="max-w-[70ch] rounded-lg border border-line bg-surface-raised px-4 py-3 text-sm"><span className="font-semibold">{t("recruitment.task.hintFrom", { name: person })}</span> {task.hint}</p>
      ) : (
        <p className="flex flex-wrap items-center gap-3 text-sm text-muted">
          <Button variant="secondary" disabled={busy} onClick={onHint}><MessageCircleQuestion /> {t("recruitment.task.hint")}</Button>
          {t("recruitment.task.hintCost", { cost: task.hintCost })}
        </p>
      ))}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-2">
        <h3 className="text-sm font-semibold">{t("recruitment.task.code")}</h3>
        <PracticeEditor files={files} onChange={(file, value) => (file === "js" || file === "node") && write(value)} onReset={() => window.confirm(t("recruitment.task.starterSure")) && write(current.starter)} />
        {server && <p className="text-sm text-muted">{t("recruitment.task.serverOnly")}</p>}
      </div>

      {!server && (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
          <Button variant="secondary" className="justify-self-start" onClick={() => setRun({ id: (run?.id ?? 0) + 1, html: current.page, css: current.css, js: code })}><Play /> {t("recruitment.task.run")}</Button>
          {run && <ScriptPreview environment={current.environment === "DOM" ? "JS_DOM" : "JS_CONSOLE"} run={run} width={null} />}
        </div>
      )}

      <div className="grid gap-3 rounded-xl border border-line bg-surface-solid p-4 sm:p-5">
        <h3 className="font-medium">{t("recruitment.task.requirements")}</h3>
        <ul className="grid gap-2 text-sm">
          {current.requirements.map(({ id, label }) => {
            const met = latest?.passed.includes(id);
            const Icon = met === undefined ? Circle : met ? Check : X;
            return (
              <li key={id} className="flex gap-2.5">
                <Icon aria-hidden="true" className={cn("mt-0.5 size-4 shrink-0", met === undefined ? "text-muted" : met ? "text-success" : "text-danger")} />
                <span>{met !== undefined && <span className="sr-only">{t(met ? "recruitment.task.met" : "recruitment.task.notMet")}: </span>}{label}</span>
              </li>
            );
          })}
        </ul>
        {codeError && <p role="alert" className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 font-mono text-[13px] break-words">{t("recruitment.task.stopped", { error: codeError })}</p>}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4">
          <Button variant={best === 100 || left === 0 ? "secondary" : "default"} disabled={busy || left === 0 || code.trim() === ""} onClick={() => onHand(code)}>{t(busy ? "recruitment.task.checking" : "recruitment.task.hand")}</Button>
          <p role="status" className="text-sm text-muted">
            {t("recruitment.task.left", { count: left })}{best !== null && <>. {t("recruitment.task.best", { score: best })}</>}
          </p>
        </div>
        {best !== null && (
          <div className="grid justify-items-start gap-2">
            <Button variant={best === 100 || left === 0 ? "default" : "secondary"} disabled={busy} onClick={onNext}>{t(last ? "recruitment.task.finish" : "recruitment.task.nextPart")}</Button>
            <p className="text-sm text-muted">{t("recruitment.task.finishNote")}</p>
          </div>
        )}
      </div>
    </section>
  );
}
