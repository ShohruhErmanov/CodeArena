import { useEffect, useReducer, useRef, useState } from "react";
import { useT } from "@/i18n";
import { ConsolePanel, type ScriptRun } from "../script/ScriptPreview";
import { EMPTY_OUTPUT, readPreviewMessage, reduceOutput } from "../script/sandboxDocument";
import { compileInWorker } from "./compiler";
import { loadLibraries, usesRouter } from "./libraries";
import { buildReactDocument, readTitle } from "./reactDocument";

interface ReactPreviewProps {
  run: ScriptRun;
  /** Frame width in px, or null for the full width. */
  width: number | null;
}

/** Compiles App.jsx, runs it in an isolated iframe and shows its page, tab title and console. */
export function ReactPreview({ run, width }: ReactPreviewProps) {
  // localStorage survives a new run, as it survives a page refresh in a real browser.
  const storage = useRef<Record<string, string>>({});
  return <Run key={run.id} run={run} width={width} storage={storage} />;
}

function Run({ run, width, storage }: ReactPreviewProps & { storage: { current: Record<string, string> } }) {
  const t = useT();
  const frame = useRef<HTMLIFrameElement>(null);
  const [output, dispatch] = useReducer(reduceOutput, EMPTY_OUTPUT);
  const [doc, setDoc] = useState<string | null>(null);
  const [title, setTitle] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const receive = (event: MessageEvent) => {
      if (!frame.current || event.source !== frame.current.contentWindow) return;
      const nextTitle = readTitle(event.data, run.id);
      if (nextTitle !== null) return setTitle(nextTitle);
      const message = readPreviewMessage(event.data, run.id);
      if (message?.kind === "storage") storage.current = message.items;
      else if (message) dispatch(message);
    };
    window.addEventListener("message", receive);

    const fail = (text: string, line: number | null) => {
      dispatch({ kind: "entry", entry: { level: "uncaught", text, line } });
      dispatch({ kind: "done" });
    };
    Promise.all([compileInWorker(run.js), loadLibraries(usesRouter(run.js))])
      .then(([compiled, libraries]) => {
        if (!active) return;
        if (!compiled.ok) return fail(`SyntaxError: ${compiled.message}`, compiled.line);
        setDoc(buildReactDocument({ html: run.html, css: run.css, compiled, libraries, run: run.id, storage: storage.current }));
      })
      .catch((error: unknown) => {
        console.error("The React preview could not start", error);
        if (active) fail(t("practice.previewFailed"), null);
      });
    return () => {
      active = false;
      window.removeEventListener("message", receive);
    };
  }, [run, storage, t]);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <div className="overflow-hidden rounded-xl border border-line bg-white">
        {title !== null && title !== "" && <p className="truncate border-b border-line bg-surface-solid px-3 py-1.5 text-xs text-muted">{t("practice.tabTitle", { title })}</p>}
        <div className="h-[28rem] overflow-x-auto">
          {doc !== null && (
            // allow-scripts only: opaque origin, no access to CodeArena, forms, popups or navigation of this page.
            <iframe
              ref={frame}
              title={t("practice.previewTitle")}
              sandbox="allow-scripts"
              srcDoc={doc}
              className="mx-auto block h-full bg-white"
              style={{ width: width === null ? "100%" : `${width}px` }}
            />
          )}
        </div>
      </div>
      <ConsolePanel output={output} tall={false} />
    </div>
  );
}
