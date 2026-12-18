export type SourceFile = "html" | "css";

export const SOURCE_FILES: readonly SourceFile[] = ["html", "css"];

/** The file names the learner sees; the HTML links style.css. */
export const FILE_NAMES: Record<SourceFile, string> = { html: "index.html", css: "style.css" };

/** The practice editor is controlled: the workspace owns the HTML and CSS it submits. */
export interface PracticeEditorProps {
  html: string;
  css: string;
  onChange: (file: SourceFile, value: string) => void;
  /** Asks the workspace to restore the starter code (it confirms first). */
  onReset: () => void;
}
