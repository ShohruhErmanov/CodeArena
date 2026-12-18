import { loader } from "@monaco-editor/react";
import { emmetCSS, emmetHTML } from "emmet-monaco-es";
import * as monaco from "monaco-editor";
import EditorWorker from "monaco-editor/editor/editor.worker?worker";
import CssWorker from "monaco-editor/language/css/css.worker?worker";
import HtmlWorker from "monaco-editor/language/html/html.worker?worker";
import TsWorker from "monaco-editor/language/typescript/ts.worker?worker";
import { translate, useLocaleStore } from "@/i18n";
import { htmlProblems } from "./htmlTools";

/**
 * One-time Monaco setup for the practice editor. This module is only reached through a
 * lazy import, so Monaco (a few MB) never loads outside the practice workspace.
 *
 * - Monaco is served from our own bundle, not the CDN @monaco-editor/react defaults to.
 * - Only the editor, HTML, CSS and JavaScript workers exist (each starts when its file is
 *   first opened); other languages are never opened here.
 * - Emmet expands abbreviations through the suggest widget (Tab or Enter accepts), so a
 *   plain Tab still indents when no abbreviation is offered.
 */

export const THEME = "codearena-dark";
/** Models of the files a challenge gives for reference: the practice rules are not checked there. */
export const GIVEN_FOLDER = "given/";
const HTML_MARKER_OWNER = "codearena-html";

self.MonacoEnvironment = {
  getWorker(_workerId: string, label: string) {
    if (label === "html") return new HtmlWorker();
    if (label === "css") return new CssWorker();
    if (label === "javascript" || label === "typescript") return new TsWorker();
    return new EditorWorker();
  },
};

loader.config({ monaco });

// app.js is a classic browser script: modern syntax, and completions for the DOM.
monaco.typescript.javascriptDefaults.setCompilerOptions({
  target: monaco.typescript.ScriptTarget.ESNext,
  lib: ["esnext", "dom", "dom.iterable"],
  allowNonTsExtensions: true,
  allowJs: true,
  checkJs: false,
});

monaco.editor.defineTheme(THEME, {
  base: "vs-dark",
  inherit: true,
  rules: [
    { token: "comment", foreground: "6b7894", fontStyle: "italic" },
    { token: "tag", foreground: "5fa8ff" },
    { token: "metatag", foreground: "c39bff" },
    { token: "attribute.name", foreground: "9cdcfe" },
    { token: "attribute.value", foreground: "f2b179" },
    { token: "attribute.value.html", foreground: "f2b179" },
    { token: "delimiter", foreground: "8a96b3" },
    { token: "string", foreground: "f2b179" },
    { token: "number", foreground: "b5e3a1" },
    { token: "keyword", foreground: "c39bff" },
    { token: "tag.css", foreground: "e6c07b" },
    { token: "attribute.name.css", foreground: "9cdcfe" },
    { token: "attribute.value.css", foreground: "f2b179" },
    { token: "attribute.value.number.css", foreground: "b5e3a1" },
    { token: "attribute.value.unit.css", foreground: "b5e3a1" },
    { token: "attribute.value.hex.css", foreground: "f2b179" },
  ],
  colors: {
    "editor.background": "#0a0f1c",
    "editor.foreground": "#e6ecfa",
    "editorLineNumber.foreground": "#4a5878",
    "editorLineNumber.activeForeground": "#c9d4ee",
    "editorCursor.foreground": "#6fb0ff",
    "editor.selectionBackground": "#2b4f8a",
    "editor.inactiveSelectionBackground": "#22385f",
    "editor.lineHighlightBackground": "#131b2e",
    "editorIndentGuide.background1": "#1d2740",
    "editorIndentGuide.activeBackground1": "#3a4d75",
    "editorBracketMatch.background": "#2b4f8a55",
    "editorBracketMatch.border": "#3d8bff",
    "editorGutter.background": "#0a0f1c",
    "editorWidget.background": "#131b2e",
    "editorWidget.border": "#31446a",
    "editorSuggestWidget.background": "#131b2e",
    "editorSuggestWidget.border": "#31446a",
    "editorSuggestWidget.selectedBackground": "#22385f",
    "scrollbarSlider.background": "#31446a80",
    "scrollbarSlider.hoverBackground": "#31446acc",
    "scrollbarSlider.activeBackground": "#3d8bffaa",
  },
});

/**
 * emmet-monaco-es reads Monaco's tokenizer state for the cursor line. Right after an edit
 * that state is only recomputed by an idle background pass, so a fast keystroke (or the
 * first one after a paste or reset) found none and the provider threw. Tokenizing up to the
 * cursor line first (internal Monaco API, which Emmet itself already relies on) makes the
 * state available; the try/catch keeps any future internal change from surfacing as an
 * uncaught error: that keystroke then simply offers no abbreviation.
 */
type InternalTokenization = { tokenization?: { forceTokenization?: (lineNumber: number) => void } };

const emmetMonaco: typeof monaco = {
  ...monaco,
  languages: {
    ...monaco.languages,
    registerCompletionItemProvider: (language, provider) =>
      monaco.languages.registerCompletionItemProvider(language, {
        ...provider,
        provideCompletionItems: (model, position, context, token) => {
          try {
            (model as unknown as InternalTokenization).tokenization?.forceTokenization?.(position.lineNumber);
            return provider.provideCompletionItems(model, position, context, token);
          } catch {
            return undefined;
          }
        },
      }),
  },
};
emmetHTML(emmetMonaco, ["html"]);
emmetCSS(emmetMonaco, ["css"]);

/** Puts the HTML problems on a model as editor markers (squiggles and hover messages). */
function updateHtmlMarkers(model: monaco.editor.ITextModel) {
  if (model.isDisposed() || model.getLanguageId() !== "html" || model.uri.path.startsWith(`/${GIVEN_FOLDER}`)) return;
  const markers = htmlProblems(model.getValue()).map((problem): monaco.editor.IMarkerData => {
    const start = model.getPositionAt(problem.start);
    const end = model.getPositionAt(problem.end);
    return {
      severity: problem.severity === "error" ? monaco.MarkerSeverity.Error : monaco.MarkerSeverity.Warning,
      message: translate(`practice.editorUi.problems.${problem.code}`, problem.params),
      startLineNumber: start.lineNumber,
      startColumn: start.column,
      endLineNumber: end.lineNumber,
      endColumn: end.column,
    };
  });
  monaco.editor.setModelMarkers(model, HTML_MARKER_OWNER, markers);
}

monaco.editor.onDidCreateModel((model) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  updateHtmlMarkers(model);
  const changes = model.onDidChangeContent(() => {
    clearTimeout(timer);
    timer = setTimeout(() => updateHtmlMarkers(model), 250);
  });
  model.onWillDispose(() => {
    clearTimeout(timer);
    changes.dispose();
  });
});

// Messages are built with translate(), so a language switch re-renders them.
useLocaleStore.subscribe(() => monaco.editor.getModels().forEach(updateHtmlMarkers));

export { monaco };
