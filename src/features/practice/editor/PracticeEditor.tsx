import { Component, lazy, Suspense, type ReactNode } from "react";
import { useT } from "@/i18n";
import { PlainEditor } from "./PlainEditor";
import type { PracticeEditorProps } from "./types";

// Monaco is several MB: it loads only when a challenge workspace opens.
const MonacoPracticeEditor = lazy(() => import("./MonacoPracticeEditor"));

/** The practice code editor: Monaco when it loads, plain textareas when it cannot. */
export function PracticeEditor(props: PracticeEditorProps) {
  return (
    <EditorBoundary fallback={<FallbackEditor {...props} />}>
      <Suspense fallback={<EditorLoading />}>
        <MonacoPracticeEditor {...props} />
      </Suspense>
    </EditorBoundary>
  );
}

function EditorLoading() {
  const t = useT();
  return (
    <div role="status" className="flex h-[min(60vh,34rem)] min-h-72 items-center justify-center rounded-xl border border-line bg-[#0a0f1c] text-sm text-muted">
      {t("practice.editorUi.loading")}
    </div>
  );
}

function FallbackEditor(props: PracticeEditorProps) {
  const t = useT();
  return (
    <div className="grid gap-3">
      <p role="status" className="rounded-lg border border-accent/40 bg-accent/10 px-3 py-2 text-sm">
        {t("practice.editorUi.failed")}
      </p>
      <PlainEditor {...props} />
    </div>
  );
}

class EditorBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override componentDidCatch(error: unknown) {
    console.error("Practice editor failed to load", error);
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
