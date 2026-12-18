import { useEffect, useReducer, useRef, useState } from "react";
import { useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { appendEntry, buildScriptDocument, readPreviewMessage, type ConsoleEntry, type PreviewMessage, type ScriptEnvironment } from "./sandboxDocument";

/** One run of the learner's code. A new object (even with the same code) starts a new run. */
export interface ScriptRun {
  id: number;
  html: string;
  css: string;
  js: string;
}

interface ScriptPreviewProps {
  environment: ScriptEnvironment;
  run: ScriptRun;
  /** Frame width in px, or null for the full width (page challenges only). */
  width: number | null;
}

interface Output {
  entries: readonly ConsoleEntry[];
  done: boolean;
}

const EMPTY: Output = { entries: [], done: false };

function reduceOutput(output: Output, message: PreviewMessage): Output {
  if (message.kind === "entry") return { ...output, entries: appendEntry(output.entries, message.entry) };
  if (message.kind === "clear") return { ...output, entries: [] };
  if (message.kind === "done") return { ...output, done: true };
  return output;
}

/** Runs the learner's JavaScript in an isolated iframe and shows its page and console. */
export function ScriptPreview({ environment, run, width }: ScriptPreviewProps) {
  // localStorage survives a new run, as it survives a page refresh in a real browser.
  const storage = useRef<Record<string, string>>({});
  return <Run key={run.id} environment={environment} run={run} width={width} storage={storage} />;
}

function Run({ environment, run, width, storage }: ScriptPreviewProps & { storage: { current: Record<string, string> } }) {
  const t = useT();
  const frame = useRef<HTMLIFrameElement>(null);
  const [output, dispatch] = useReducer(reduceOutput, EMPTY);
  const [doc, setDoc] = useState<string | null>(null);

  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (!frame.current || event.source !== frame.current.contentWindow) return;
      const message = readPreviewMessage(event.data, run.id);
      if (message?.kind === "storage") storage.current = message.items;
      else if (message) dispatch(message);
    };
    window.addEventListener("message", receive);
    // The frame starts only once its messages can be received.
    setDoc(buildScriptDocument({ environment, html: run.html, css: run.css, js: run.js, run: run.id, storage: storage.current }));
    return () => window.removeEventListener("message", receive);
  }, [environment, run, storage]);

  const page = environment === "JS_DOM";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className={page ? "overflow-x-auto rounded-xl border border-line bg-white" : "hidden"}>
        {doc !== null && (
          // allow-scripts only: opaque origin, no access to CodeArena, forms, popups or navigation of this page.
          <iframe
            ref={frame}
            title={t("practice.previewTitle")}
            sandbox="allow-scripts"
            srcDoc={doc}
            className="mx-auto block h-[28rem] bg-white"
            style={{ width: width === null ? "100%" : `${width}px` }}
          />
        )}
      </div>
      <ConsolePanel output={output} tall={!page} />
    </div>
  );
}

const ENTRY_STYLE: Record<ConsoleEntry["level"], string> = {
  log: "text-foreground",
  info: "text-blue-200",
  warn: "bg-accent/10 text-amber-100",
  error: "bg-danger/10 text-red-200",
  uncaught: "bg-danger/15 text-red-200",
  timeout: "bg-danger/15 text-red-200",
  truncated: "text-muted",
};

function ConsolePanel({ output, tall }: { output: Output; tall: boolean }) {
  const t = useT();
  return (
    <section aria-labelledby="console-heading" className="overflow-hidden rounded-xl border border-line bg-[#0a0f1c]">
      <h3 id="console-heading" className="border-b border-line bg-surface-solid px-3 py-2 text-xs font-medium">
        {t("practice.console.title")}
      </h3>
      {/* tabIndex: a scrollable region must be reachable by keyboard. */}
      <div role="log" tabIndex={0} aria-labelledby="console-heading" className={cn("overflow-auto font-mono text-[13px] leading-relaxed focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary", tall ? "h-72" : "h-40")}>
        {output.entries.length === 0 ? (
          <p className="px-3 py-2 font-sans text-sm text-muted">{t(output.done ? "practice.console.empty" : "practice.console.running")}</p>
        ) : (
          <ol>
            {output.entries.map((entry, index) => (
              <li key={index} className={cn("flex justify-between gap-3 border-b border-line/50 px-3 py-1", ENTRY_STYLE[entry.level])}>
                <span className="min-w-0 whitespace-pre-wrap break-words">
                  {entry.level === "timeout" ? t("practice.console.timeout") : entry.level === "truncated" ? t("practice.console.truncated") : entry.text}
                </span>
                {entry.line !== null && <span className="shrink-0 text-xs text-muted">{t("practice.console.line", { line: entry.line })}</span>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}
