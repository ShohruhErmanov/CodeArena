import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";
import { SOURCE_MAX } from "../model";
import { FILE_NAMES, type EditorFile, type PracticeEditorProps, type SourceFile } from "./types";

const LANGUAGE: Record<SourceFile, string> = { html: "HTML", css: "CSS", js: "JavaScript", jsx: "React", node: "Node.js" };

/**
 * Plain textareas: the fallback when the Monaco chunk cannot load (offline, blocked
 * worker), so the learner can always finish and submit a challenge.
 */
export function PlainEditor({ files, onChange, onReset }: PracticeEditorProps) {
  const { t } = useI18n();
  return (
    <div className="grid gap-3">
      {files.map((file) => (
        <CodeField key={file.file} {...file} onChange={onChange} />
      ))}
      <div>
        <Button variant="ghost" size="sm" onClick={onReset}>
          <RotateCcw /> {t("practice.reset")}
        </Button>
      </div>
    </div>
  );
}

function CodeField({ file, value, readOnly = false, name, onChange }: EditorFile & { onChange: PracticeEditorProps["onChange"] }) {
  const { t, number } = useI18n();
  const id = `${file}-source`;
  return (
    <div className="grid gap-1.5">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-sm font-medium">
          {LANGUAGE[file]} ({name ?? FILE_NAMES[file]}){readOnly && ` · ${t("practice.editorUi.readOnly")}`}
        </label>
        <span className={cn("text-xs tabular-nums", value.length > SOURCE_MAX ? "text-danger" : "text-muted")}>
          {number(value.length)} / {number(SOURCE_MAX)}
        </span>
      </div>
      <textarea
        id={id}
        value={value}
        rows={file === "css" ? 10 : 14}
        readOnly={readOnly}
        onChange={(event) => onChange(file, event.target.value)}
        spellCheck={false}
        autoCapitalize="off"
        autoComplete="off"
        className="w-full resize-y rounded-md border border-line bg-surface-raised px-3 py-2 font-mono text-[13px] leading-relaxed"
      />
    </div>
  );
}
