import { useI18n } from "@/i18n";
import { distanceText } from "./names";
import { useNavigationStore } from "./store";

/** The state of the navigation in one line; what comes next while on the way. */
export function useStatusText(): string {
  const { t, number } = useI18n();
  const status = useNavigationStore((s) => s.status);
  const failure = useNavigationStore((s) => s.failure);
  const next = useNavigationStore((s) => s.next);
  const remaining = useNavigationStore((s) => s.remaining);
  switch (status) {
    case "idle":
      return "";
    case "planning":
      return t("navigation.planning");
    case "failed":
      return t(`navigation.failure.${failure ?? "no-way"}`);
    case "park":
      return t("navigation.park", { distance: distanceText(t, number, remaining) });
    case "arrived":
      return t("navigation.arrived");
    case "active":
      if (!next) return "";
      return next.metres < 10 ? t(`navigation.steps.${next.kind}`, { exit: next.exit ?? 1 }) : t(`navigation.ahead.${next.kind}`, { distance: distanceText(t, number, next.metres), exit: next.exit ?? 1 });
  }
}
