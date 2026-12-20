export type SourceFile = "html" | "css" | "js" | "jsx";

/** The file names the learner sees; the HTML links style.css and app.js. React challenges use App.jsx. */
export const FILE_NAMES: Record<SourceFile, string> = { html: "index.html", css: "style.css", js: "app.js", jsx: "App.jsx" };

export interface EditorFile {
  file: SourceFile;
  value: string;
  /** Part of the challenge, shown for reference (the page of a JavaScript challenge). */
  readOnly?: boolean;
}

/** The practice editor is controlled: the workspace owns the code it submits. */
export interface PracticeEditorProps {
  /** At least one file. The set of files never changes while a challenge is open. */
  files: EditorFile[];
  onChange: (file: SourceFile, value: string) => void;
  /** Asks the workspace to restore the starter code (it confirms first). */
  onReset: () => void;
}
