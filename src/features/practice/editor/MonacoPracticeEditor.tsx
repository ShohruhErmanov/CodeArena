import Editor, { type OnMount } from "@monaco-editor/react";
import { AArrowDown, AArrowUp, CircleAlert, Keyboard, Lock, Redo2, Replace, RotateCcw, Search, TriangleAlert, Undo2, WandSparkles, WrapText, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useI18n, useT } from "@/i18n";
import { cn } from "@/lib/utils";
import { SOURCE_MAX } from "../model";
import { clampFontSize, readPrefs, writePrefs, type EditorPrefs } from "./editorPrefs";
import { closingTagFor } from "./htmlTools";
import { jsxClosingTag } from "./jsxTools";
import { GIVEN_FOLDER, monaco, THEME } from "./monacoSetup";
import { enterReactMode, highlightJsx } from "./reactMode";
import { FILE_NAMES, type PracticeEditorProps, type SourceFile } from "./types";

type CodeEditor = monaco.editor.IStandaloneCodeEditor;
type ProblemCount = { errors: number; warnings: number };

const noProblems = (): Record<SourceFile, ProblemCount> => ({ html: { errors: 0, warnings: 0 }, css: { errors: 0, warnings: 0 }, js: { errors: 0, warnings: 0 }, jsx: { errors: 0, warnings: 0 }, node: { errors: 0, warnings: 0 } });
const LANGUAGES: Record<SourceFile, string> = { html: "html", css: "css", js: "javascript", jsx: "javascript", node: "javascript" };
const TAB_LABELS = { html: "practice.editorUi.htmlTab", css: "practice.editorUi.cssTab", js: "practice.editorUi.jsTab", jsx: "practice.editorUi.jsxTab", node: "practice.editorUi.nodeTab" } as const;
const TAB_BADGES: Record<SourceFile, { text: string; style: string }> = {
  html: { text: "<>", style: "bg-[#e5704b]/20 text-[#ff9a76]" },
  css: { text: "#", style: "bg-primary/20 text-[#7fb6ff]" },
  js: { text: "JS", style: "bg-accent/20 text-[#f7d774]" },
  jsx: { text: "JSX", style: "bg-[#61dafb]/15 text-[#8be4fc]" },
  node: { text: "JS", style: "bg-[#7fe07f]/15 text-[#9be89b]" },
};
const prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/**
 * Monaco (the VS Code editor engine) for the practice workspace: one editor per file, all
 * kept mounted so switching tabs keeps each file's undo history, cursor and scroll position.
 * The workspace stays the single owner of the code; Monaco only reports edits.
 */
export default function MonacoPracticeEditor({ files, onChange, onReset }: PracticeEditorProps) {
  const { t, number } = useI18n();
  const [active, setActive] = useState<SourceFile>(() => (files.find((f) => !f.readOnly) ?? files[0]!).file);
  const [prefs, setPrefs] = useState<EditorPrefs>(readPrefs);
  const [showKeys, setShowKeys] = useState(false);
  const [problems, setProblems] = useState(noProblems);
  const editors = useRef<Partial<Record<SourceFile, CodeEditor>>>({});
  const names = files.map((f) => f.file);

  const baseOptions = useMemo((): monaco.editor.IStandaloneEditorConstructionOptions => {
    const reduced = prefersReducedMotion();
    return {
      automaticLayout: true,
      fontFamily: "'JetBrains Mono', 'Cascadia Code', 'Fira Code', 'SF Mono', Menlo, Consolas, monospace",
      lineHeight: 1.6,
      minimap: { enabled: false },
      tabSize: 2,
      insertSpaces: true,
      detectIndentation: false,
      autoClosingBrackets: "always",
      autoClosingQuotes: "always",
      autoIndent: "full",
      formatOnPaste: true,
      bracketPairColorization: { enabled: true },
      guides: { indentation: true, bracketPairs: "active" },
      renderLineHighlight: "line",
      scrollBeyondLastLine: false,
      smoothScrolling: !reduced,
      cursorBlinking: reduced ? "solid" : "smooth",
      cursorSmoothCaretAnimation: reduced ? "off" : "on",
      padding: { top: 12, bottom: 12 },
      quickSuggestions: { other: true, comments: false, strings: true },
      suggestOnTriggerCharacters: true,
      fixedOverflowWidgets: true,
      stickyScroll: { enabled: false },
      // Learners write Uzbek and Russian text in their pages: do not flag Cyrillic or ʻ as confusable.
      unicodeHighlight: { ambiguousCharacters: false, invisibleCharacters: true },
      scrollbar: { verticalScrollbarSize: 12, horizontalScrollbarSize: 12 },
    };
  }, []);

  // Options without the aria label; it is set per editor below.
  const viewOptions = useMemo(() => ({ ...baseOptions, fontSize: prefs.fontSize, wordWrap: prefs.wordWrap ? ("on" as const) : ("off" as const) }), [baseOptions, prefs]);

  const handlers = useMemo(
    () => ({
      html: (value: string | undefined) => onChange("html", value ?? ""),
      css: (value: string | undefined) => onChange("css", value ?? ""),
      js: (value: string | undefined) => onChange("js", value ?? ""),
      jsx: (value: string | undefined) => onChange("jsx", value ?? ""),
      node: (value: string | undefined) => onChange("node", value ?? ""),
    }),
    [onChange],
  );

  useEffect(() => writePrefs(prefs), [prefs]);

  // React knowledge (JSX, types) only while a React challenge is open: JavaScript challenges keep theirs.
  const react = names.includes("jsx");
  useEffect(() => (react ? enterReactMode() : undefined), [react]);

  // Problem counts for the status bar, from Monaco's markers (CSS and JavaScript services + our HTML checks).
  useEffect(() => {
    const count = () => {
      const next = noProblems();
      for (const [file, editor] of Object.entries(editors.current) as Array<[SourceFile, CodeEditor]>) {
        const model = editor.getModel();
        if (!model) continue;
        for (const marker of monaco.editor.getModelMarkers({ resource: model.uri })) {
          if (marker.severity === monaco.MarkerSeverity.Error) next[file].errors++;
          else if (marker.severity === monaco.MarkerSeverity.Warning) next[file].warnings++;
        }
      }
      setProblems(next);
    };
    const subscription = monaco.editor.onDidChangeMarkers(count);
    return () => subscription.dispose();
  }, []);

  const mount = (file: SourceFile): OnMount => (editor) => {
    editors.current[file] = editor;
    if (file === "html") autoCloseTags(editor, closingTagFor);
    if (file === "jsx") {
      autoCloseTags(editor, jsxClosingTag);
      highlightJsx(editor);
    }
    editor.onDidDispose(() => {
      if (editors.current[file] === editor) delete editors.current[file];
    });
  };

  function command(run: (editor: CodeEditor) => void) {
    const editor = editors.current[active];
    if (!editor) return;
    editor.focus();
    run(editor);
  }
  const action = (id: string) => command((editor) => void editor.getAction(id)?.run());

  function selectTab(file: SourceFile) {
    setActive(file);
    // The editor was hidden, so it is laid out again before it takes focus.
    requestAnimationFrame(() => editors.current[file]?.focus());
  }

  function onTabKey(event: KeyboardEvent) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const step = event.key === "ArrowRight" ? 1 : -1;
    const next = names[(names.indexOf(active) + step + names.length) % names.length]!;
    selectTab(next);
    document.getElementById(`editor-tab-${next}`)?.focus();
  }

  const activeFile = files.find((f) => f.file === active)!;
  const length = activeFile.value.length;
  const current = problems[active];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] overflow-hidden rounded-xl border border-line bg-[#0a0f1c] shadow-[0_0_0_1px_rgb(0_0_0/0.2)]">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line bg-surface-solid px-2">
        <div role="tablist" aria-label={t("practice.editorUi.files")} className="flex max-w-full overflow-x-auto" onKeyDown={onTabKey}>
          {files.map(({ file, readOnly, name }) => (
            <button
              key={file}
              id={`editor-tab-${file}`}
              type="button"
              role="tab"
              aria-selected={active === file}
              aria-controls={`editor-panel-${file}`}
              aria-label={readOnly ? `${t(TAB_LABELS[file])} (${t("practice.editorUi.readOnly")})` : t(TAB_LABELS[file])}
              tabIndex={active === file ? 0 : -1}
              onClick={() => selectTab(file)}
              className={cn(
                "flex items-center gap-2 border-b-2 px-2 py-2.5 font-mono sm:px-3 text-[13px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary",
                active === file ? "border-primary text-foreground" : "border-transparent text-muted hover:text-foreground",
              )}
            >
              <span aria-hidden="true" className={cn("rounded px-1 text-[10px] font-bold", TAB_BADGES[file].style)}>
                {TAB_BADGES[file].text}
              </span>
              {name ?? FILE_NAMES[file]}
              {readOnly && <Lock aria-hidden="true" className="hidden size-3 opacity-70 sm:block" />}
              {problems[file].errors > 0 && <span aria-hidden="true" className="size-1.5 rounded-full bg-danger" />}
            </button>
          ))}
        </div>

        <div role="toolbar" aria-label={t("practice.editorUi.toolbar")} className="flex flex-wrap items-center gap-x-1 py-1">
          <ToolGroup>
            <ToolButton label={t("practice.editorUi.undo")} onClick={() => command((editor) => editor.trigger("toolbar", "undo", null))}>
              <Undo2 />
            </ToolButton>
            <ToolButton label={t("practice.editorUi.redo")} onClick={() => command((editor) => editor.trigger("toolbar", "redo", null))}>
              <Redo2 />
            </ToolButton>
          </ToolGroup>
          <ToolGroup>
            <ToolButton label={t("practice.editorUi.find")} onClick={() => action("actions.find")}>
              <Search />
            </ToolButton>
            <ToolButton label={t("practice.editorUi.replace")} onClick={() => action("editor.action.startFindReplaceAction")}>
              <Replace />
            </ToolButton>
            <ToolButton label={t("practice.editorUi.format")} onClick={() => action("editor.action.formatDocument")}>
              <WandSparkles />
            </ToolButton>
          </ToolGroup>
          <ToolGroup>
            <ToolButton label={t("practice.editorUi.wordWrap")} pressed={prefs.wordWrap} onClick={() => setPrefs((p) => ({ ...p, wordWrap: !p.wordWrap }))}>
              <WrapText />
            </ToolButton>
            <ToolButton label={t("practice.editorUi.fontSmaller")} onClick={() => setPrefs((p) => ({ ...p, fontSize: clampFontSize(p.fontSize - 1) }))}>
              <AArrowDown />
            </ToolButton>
            <span className="min-w-7 text-center text-xs tabular-nums text-muted" title={t("practice.editorUi.fontSize", { size: prefs.fontSize })}>
              {prefs.fontSize}
            </span>
            <ToolButton label={t("practice.editorUi.fontLarger")} onClick={() => setPrefs((p) => ({ ...p, fontSize: clampFontSize(p.fontSize + 1) }))}>
              <AArrowUp />
            </ToolButton>
          </ToolGroup>
          <ToolGroup>
            <ToolButton label={t("practice.editorUi.shortcuts")} pressed={showKeys} onClick={() => setShowKeys((v) => !v)}>
              <Keyboard />
            </ToolButton>
            <ToolButton label={t("practice.reset")} onClick={onReset}>
              <RotateCcw />
            </ToolButton>
          </ToolGroup>
        </div>
      </div>

      {showKeys && <ShortcutList emmet={active === "html" || active === "css"} onClose={() => setShowKeys(false)} />}

      {files.map(({ file, value, readOnly, name }) => (
        <div key={file} id={`editor-panel-${file}`} role="tabpanel" aria-labelledby={`editor-tab-${file}`} hidden={active !== file} className="h-[min(60vh,34rem)] min-h-72">
          <Editor
            height="100%"
            language={LANGUAGES[file]}
            path={readOnly ? `${GIVEN_FOLDER}${FILE_NAMES[file]}` : FILE_NAMES[file]}
            value={value}
            theme={THEME}
            options={{ ...viewOptions, readOnly, ariaLabel: t("practice.editorUi.editorAria", { file: name ?? FILE_NAMES[file] }) }}
            onChange={handlers[file]}
            onMount={mount(file)}
            loading={t("practice.editorUi.loading")}
          />
        </div>
      ))}

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-line bg-surface-solid px-3 py-1.5 text-xs text-muted">
        <button
          type="button"
          onClick={() => action("editor.action.marker.next")}
          title={t("practice.editorUi.nextProblem")}
          className="flex items-center gap-3 rounded px-1 hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
        >
          {current.errors + current.warnings === 0 ? (
            <span>{t("practice.editorUi.noProblems")}</span>
          ) : (
            <>
              <span className="flex items-center gap-1">
                <CircleAlert aria-hidden="true" className="size-3.5 text-danger" /> {t("practice.editorUi.errors", { count: current.errors })}
              </span>
              <span className="flex items-center gap-1">
                <TriangleAlert aria-hidden="true" className="size-3.5 text-accent" /> {t("practice.editorUi.warnings", { count: current.warnings })}
              </span>
            </>
          )}
        </button>
        <span className="flex items-center gap-3">
          <span className={cn("tabular-nums", length > SOURCE_MAX && "text-danger")}>
            {t("practice.editorUi.characters", { used: number(length), max: number(SOURCE_MAX) })}
          </span>
          {activeFile.readOnly && <span>{t("practice.editorUi.readOnly")}</span>}
          <span>{active.toUpperCase()}</span>
        </span>
      </div>
    </div>
  );
}

/** Closes an opening tag as soon as its ">" is typed, like VS Code's auto-close tag. */
function autoCloseTags(editor: CodeEditor, closingFor: typeof closingTagFor) {
  editor.onDidChangeModelContent((event) => {
    if (event.isUndoing || event.isRedoing || event.isFlush || event.changes.length !== 1) return;
    const change = event.changes[0];
    const model = editor.getModel();
    if (!change || change.text !== ">" || !model) return;
    const line = change.range.startLineNumber;
    const column = change.range.startColumn + 1;
    const text = model.getLineContent(line);
    const closing = closingFor(text.slice(0, column - 1), text.slice(column - 1));
    if (!closing) return;
    // Edit after Monaco has finished applying the keystroke, and only if nothing else was
    // typed meanwhile (fast input or another cursor would make the position stale).
    const version = model.getVersionId();
    queueMicrotask(() => {
      const position = editor.getPosition();
      if (model.isDisposed() || model.getVersionId() !== version || position?.lineNumber !== line || position.column !== column) return;
      const cursor = new monaco.Selection(line, column, line, column);
      editor.executeEdits("codearena.closeTag", [{ range: new monaco.Range(line, column, line, column), text: closing }], [cursor]);
    });
  });
}

function ToolButton({ label, onClick, pressed, children }: { label: string; onClick: () => void; pressed?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-white/5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary [&_svg]:size-4",
        pressed && "bg-primary/15 text-foreground",
      )}
    >
      {children}
    </button>
  );
}

/** Related tools stay together when the toolbar wraps on narrow screens. */
function ToolGroup({ children }: { children: ReactNode }) {
  return <span className="flex items-center gap-0.5 border-line not-last:border-r not-last:pr-1">{children}</span>;
}

type ShortcutKey = "suggest" | "emmet" | "indent" | "find" | "replace" | "format" | "comment" | "nextMatch" | "addCursor" | "cursorAbove" | "moveLine" | "copyLine" | "deleteLine" | "fold" | "undo" | "redo" | "nextProblem";

/** Monaco's default key bindings, written for the learner's platform. */
function shortcuts(mac: boolean): Array<[ShortcutKey, string]> {
  const mod = mac ? "⌘" : "Ctrl";
  const alt = mac ? "⌥" : "Alt";
  const shift = mac ? "⇧" : "Shift";
  return [
    ["suggest", "Ctrl+Space"],
    ["emmet", "Tab"],
    ["indent", `Tab / ${shift}+Tab`],
    ["find", `${mod}+F`],
    ["replace", mac ? "⌥⌘F" : "Ctrl+H"],
    ["format", `${shift}+${alt}+F`],
    ["comment", `${mod}+/`],
    ["nextMatch", `${mod}+D`],
    ["addCursor", `${alt}+Click`],
    ["cursorAbove", mac ? "⌥⌘↑ / ⌥⌘↓" : "Ctrl+Alt+↑ / ↓"],
    ["moveLine", `${alt}+↑ / ↓`],
    ["copyLine", `${shift}+${alt}+↑ / ↓`],
    ["deleteLine", `${mod}+${shift}+K`],
    ["fold", mac ? "⌥⌘[ / ⌥⌘]" : "Ctrl+Shift+[ / ]"],
    ["undo", `${mod}+Z`],
    ["redo", mac ? "⇧⌘Z" : "Ctrl+Y"],
    ["nextProblem", "F8"],
  ];
}

function ShortcutList({ emmet, onClose }: { emmet: boolean; onClose: () => void }) {
  const t = useT();
  const mac = /Mac|iPhone|iPad/.test(navigator.userAgent);
  return (
    <section aria-labelledby="editor-shortcuts-heading" className="border-b border-line bg-surface-raised px-4 py-3 text-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 id="editor-shortcuts-heading" className="font-medium">
          {t("practice.editorUi.shortcuts")}
        </h3>
        <ToolButton label={t("practice.editorUi.closeShortcuts")} onClick={onClose}>
          <X />
        </ToolButton>
      </div>
      <dl className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {shortcuts(mac).filter(([key]) => emmet || key !== "emmet").map(([key, keys]) => (
          <div key={key} className="flex items-baseline justify-between gap-3">
            <dt className="text-foreground/85">{t(`practice.editorUi.keys.${key}`)}</dt>
            <dd>
              <kbd className="whitespace-nowrap rounded border border-line-strong bg-surface-solid px-1.5 py-0.5 font-mono text-[11px]">{keys}</kbd>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
