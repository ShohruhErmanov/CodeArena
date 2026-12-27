import { LoaderCircle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";
import { useCareerStore } from "../store";

export function Problem() {
  const problem = useCareerStore((s) => s.problem);
  return problem && <p role="alert" className="rounded-lg border border-danger/50 bg-danger/10 px-3 py-2 text-sm">{problem}</p>;
}

/** Until the server has answered: a spinner, or the reason and another try. */
export function Waiting() {
  const t = useT();
  const failed = useCareerStore((s) => s.problem !== null);
  const load = useCareerStore((s) => s.load);
  if (!failed) return <p role="status" className="flex items-center justify-center gap-2 p-6 text-sm text-muted"><LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> {t("career.loading")}</p>;
  return (
    <div className="grid justify-items-start gap-3">
      <Problem />
      <Button variant="secondary" onClick={() => void load()}><RotateCcw /> {t("career.retry")}</Button>
    </div>
  );
}
